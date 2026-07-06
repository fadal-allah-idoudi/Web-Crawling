"""
pipeline_business.py
Business pipeline: delivery / hotel / restaurant / magazin
Called by main.py
"""

import math
import os, json, time
import requests
from dotenv import load_dotenv
from langchain_core.tools import tool
from langchain_core.messages import HumanMessage, SystemMessage
from langgraph.graph import START, MessagesState, StateGraph
from langgraph.prebuilt import ToolNode, tools_condition
from playwright.sync_api import sync_playwright
from langchain_openai import ChatOpenAI
from langchain_ollama import ChatOllama

load_dotenv(override=True)

SERP_KEY = os.getenv("SERP_KEY")

# =========================
# SAFETY LIMITS
# =========================
MAX_TOOL_CALLS = 9
tool_calls = 0

MAX_TIME = 60 # seconds per row
START_TIME = None

# =========================
# PLAYWRIGHT INIT
# =========================
playwright_instance = sync_playwright().start()
browser = playwright_instance.chromium.launch(headless=True)
browser_page = browser.new_page()

# =========================
# TOOLS
# =========================
@tool
def scrape_url(url: str) -> str:
    """Open a URL and return the page text."""
    global tool_calls
    tool_calls += 1

    if tool_calls > MAX_TOOL_CALLS:
        return "TOOL LIMIT REACHED"

    try:
        browser_page.goto(url, timeout=20000, wait_until="domcontentloaded")
        time.sleep(2)
        return browser_page.inner_text("body")[:1500]
    except Exception as e:
        return f"failed to scrape: {e}"


@tool
def search(query: str) -> str:
    """Search Google for a query."""
    global tool_calls
    tool_calls += 1

    if tool_calls > MAX_TOOL_CALLS:
        return "TOOL LIMIT REACHED"

    r = requests.post(
        "https://google.serper.dev/search",
        headers={"X-API-KEY": SERP_KEY, "Content-Type": "application/json"},
        json={"q": query, "num": 5},
        timeout=15,
    )

    results = r.json().get("organic", [])
    return "\n".join(
        f"{x.get('title')} | {x.get('link')} | {x.get('snippet','')}"
        for x in results
    ) or "no results"


tools = [scrape_url, search]

# =========================
# LLM
# =========================
llm = ChatOpenAI(
    model="gpt-4o-mini",
    api_key=os.getenv("OPENAI_API_KEY"),
    max_tokens=800,   # IMPORTANT: output cap per call
    temperature=0.0
)
# llm = ChatOllama(
#     model="qwen3:8b",
#     base_url="http://localhost:11434",
#     temperature=0.0,
# )
llm_with_tools = llm.bind_tools(tools)

# =========================
# STATE
# =========================
class AgentState(MessagesState):
    pass


def llm_node(state: AgentState):
    return {"messages": [llm_with_tools.invoke(state["messages"])]}


# =========================
# GRAPH
# =========================
graph = StateGraph(AgentState)
graph.add_node("llm", llm_node)
graph.add_node("tools", ToolNode(tools))

graph.add_edge(START, "llm")
graph.add_conditional_edges("llm", tools_condition)
graph.add_edge("tools", "llm")

agent = graph.compile().with_config({
     "recursion_limit": 15   # 🔥 STOPS INFINITE LOOPS
 })

# =========================
# SERPER SEARCH
# =========================
def serper_search(query):
    r = requests.post(
        "https://google.serper.dev/search",
        headers={"X-API-KEY": SERP_KEY, "Content-Type": "application/json"},
        json={"q": query, "num": 5},
        timeout=15,
    )
    return r.json().get("organic", [])


# =========================
# SYSTEM PROMPT
# =========================
def build_system(row):
    has_website = str(row.get("website", None)).strip().startswith("http")

    base = """You are a B2B lead research agent for Tunisia.

You have two tools:
- scrape_url: opens a URL and returns the page text.
- search: searches Google.

For each business:
1. Scrape the Facebook URL if available.
2. Scrape the Instagram URL if available.
3. Scrape the website URL if available.
4. Extract any phone numbers, email addresses, and website URLs found."""
    if not has_website:
        base += """
6. The website is missing — try to find it in the Facebook or Instagram content and scrape it too."""
    base += """

Rules:
- Only return info explicitly found in scraped or searched content.
- Do not invent or infer contact details.
- If a value cannot be found, return "".
- Return ONLY valid JSON, no explanation, no backticks.
- If the tool limit is reached, STOP calling tools and immediately return the data collected so far.

Output format:
{"phone": "", "email": "", "website": ""}
"""

    if not has_website:
        base += "\nTry Facebook/Instagram to discover website."

    return base



# =========================
# ENRICHMENT (AGENT CALL)
# =========================
def enrich(row):
    global START_TIME, tool_calls

    START_TIME = time.time()
    tool_calls = 0  # reset per row

    user_msg = f"""
Business : {row['business_name']}
Category : {row['category']}
Address  : {row['full_address']}
Facebook : {row.get('facebook','') or 'none'}
Instagram: {row.get('instagram','') or 'none'}
Website  : {row.get('website','') or 'none'}

Return JSON only.
"""

    try:
        # ⛔ TIME GUARD
        if time.time() - START_TIME > MAX_TIME:
            return row

        result = agent.invoke({
            "messages": [
                SystemMessage(content=build_system(row)),
                HumanMessage(content=user_msg),
            ]
        })

        raw = result["messages"][-1].content.strip().strip("`")

        if raw.lower().startswith("json"):
            raw = raw[4:].strip()

        out = json.loads(raw)

        if out.get("phone") and not row.get("phone"):
            row["phone"] = out["phone"]

        if out.get("email") and not row.get("email"):
            row["email"] = out["email"]

        if out.get("website") and not row.get("website"):
            row["website"] = out["website"]

    except Exception as e:
        print(f"[enrich error] {e}")

    return row


# =========================
# CLEANER
# =========================
def clean_row(row):
    for k, v in row.items():
        if v is None:
            continue
        if isinstance(v, float) and math.isnan(v):
            row[k] = None
        elif str(v).strip().lower() in ("", "none", "null", "nan", "n/a"):
            row[k] = None
    return row

def find_social(row):
    name = row["business_name"]
    city= row["ville"]
    if not row.get("facebook"):
        for r in serper_search(f"{name} {city} Tunisia facebook"):
            if "facebook.com" in r.get("link", ""):
                row["facebook"] = r["link"]
                break
        time.sleep(1)

    if not row.get("instagram"):
        for r in serper_search(f"{name} {city} Tunisia instagram"):
            if "instagram.com" in r.get("link", ""):
                row["instagram"] = r["link"]
                break
        time.sleep(1)

    return row
# =========================
# MAIN PIPELINE
# =========================
def run(row):
    row = find_social(row)   
    row = enrich(row)
    row = clean_row(row)
    return row


# =========================
# CLOSE RESOURCES
# =========================
def close():
    try:
        browser.close()
        playwright_instance.stop()
    except Exception:
        pass