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
from langgraph.checkpoint.memory import MemorySaver
import requests
import gradio as gr
import pandas as pd

load_dotenv(override=True)
SERP_KEY = os.getenv("SERP_KEY")

playwright_instance = sync_playwright().start()
browser = playwright_instance.chromium.launch(headless=True)
browser_page = browser.new_page()

# ─────────────────────────────────────────────
# RAW FETCH FUNCTIONS (not tools)
# ─────────────────────────────────────────────

def fetch_restaurants(): return requests.get("http://localhost:3001/restaurant/all").json().get("data", [])
def fetch_deliveries():  return requests.get("http://localhost:3001/delivery/all").json().get("data", [])
def fetch_hotels():      return requests.get("http://localhost:3001/hotel/all").json().get("data", [])
def fetch_magazins():    return requests.get("http://localhost:3001/magazin/all").json().get("data", [])
def fetch_schools():     return requests.get("http://localhost:3001/school/all").json().get("data", [])

# ─────────────────────────────────────────────
# DATA TOOLS — one per category
# ─────────────────────────────────────────────

@tool
def get_restaurants() -> str:
    """Get the list of all restaurants from the database."""
    data = fetch_restaurants()
    return "\n".join(f"Name: {r.get('business_name')} | Phone: {r.get('phone') or 'missing'} | Email: {r.get('email') or 'missing'} | Website: {r.get('website') or 'missing'}" for r in data) or "no data"

@tool
def count_restaurants() -> str:
    """Get the total number of restaurants in the database."""
    return f"Total restaurants: {len(fetch_restaurants())}"

@tool
def get_hotels() -> str:
    """Get the list of all hotels from the database."""
    data = fetch_hotels()
    return "\n".join(f"Name: {r.get('business_name')} | Phone: {r.get('phone') or 'missing'} | Email: {r.get('email') or 'missing'} | Website: {r.get('website') or 'missing'}" for r in data) or "no data"

@tool
def count_hotels() -> str:
    """Get the total number of hotels in the database."""
    return f"Total hotels: {len(fetch_hotels())}"

@tool
def get_magazins() -> str:
    """Get the list of all magazins from the database."""
    data = fetch_magazins()
    return "\n".join(f"Name: {r.get('business_name')} | Phone: {r.get('phone') or 'missing'} | Email: {r.get('email') or 'missing'} | Website: {r.get('website') or 'missing'}" for r in data) or "no data"

@tool
def count_magazins() -> str:
    """Get the total number of magazins in the database."""
    return f"Total magazins: {len(fetch_magazins())}"

@tool
def get_deliveries() -> str:
    """Get the list of all delivery companies from the database."""
    data = fetch_deliveries()
    return "\n".join(f"Name: {r.get('business_name')} | Phone: {r.get('phone') or 'missing'} | Email: {r.get('email') or 'missing'} | Website: {r.get('website') or 'missing'}" for r in data) or "no data"

@tool
def count_deliveries() -> str:
    """Get the total number of delivery companies in the database."""
    return f"Total deliveries: {len(fetch_deliveries())}"

@tool
def get_schools() -> str:
    """Get the list of all schools from the database."""
    data = fetch_schools()
    return "\n".join(f"Name: {r.get('business_name')} | Phone: {r.get('phone') or 'missing'} | Email: {r.get('email') or 'missing'} | Website: {r.get('website') or 'missing'}" for r in data) or "no data"

@tool
def count_schools() -> str:
    """Get the total number of schools in the database."""
    return f"Total schools: {len(fetch_schools())}"

@tool
def count_all() -> str:
    """Get the total number of ALL companies across all categories."""
    r = len(fetch_restaurants())
    h = len(fetch_hotels())
    m = len(fetch_magazins())
    d = len(fetch_deliveries())
    s = len(fetch_schools())
    return f"Total: {r+h+m+d+s} (restaurants: {r}, hotels: {h}, magazins: {m}, deliveries: {d}, schools: {s})"

# ─────────────────────────────────────────────
# SCRAPE + SEARCH TOOLS
# ─────────────────────────────────────────────

@tool
def scrape_url(url: str) -> str:
    """Open a URL and return the page text."""
    try:
        browser_page.goto(url, timeout=20000, wait_until="domcontentloaded")
        time.sleep(2)
        return browser_page.inner_text("body")[:1500]
    except Exception as e:
        return f"failed to scrape: {e}"

@tool
def search(query: str) -> str:
    """Search Google for a query."""
    r = requests.post(
        "https://google.serper.dev/search",
        headers={"X-API-KEY": SERP_KEY, "Content-Type": "application/json"},
        json={"q": query, "num": 5},
        timeout=15,
    )
    results = r.json().get("organic", [])
    return "\n".join(f"{x.get('title')} | {x.get('link')} | {x.get('snippet','')}" for x in results) or "no results"

tools = [
    get_restaurants, count_restaurants,
    get_hotels,      count_hotels,
    get_magazins,    count_magazins,
    get_deliveries,  count_deliveries,
    get_schools,     count_schools,
    count_all,
    scrape_url, search,
]

# ─────────────────────────────────────────────
# AGENT
# ─────────────────────────────────────────────
llm = ChatOllama(
    model="qwen3:8b",
    base_url="http://localhost:11434",
    temperature=0.0,
)
# llm = ChatOpenAI(model="gpt-4o-mini", api_key=os.getenv("OPENAI_API_KEY"), max_tokens=7000, temperature=0.0)
llm_recommender = llm.bind_tools(tools)

class AgentState(MessagesState):
    pass

def chatbot(state: AgentState):
    return {"messages": [llm_recommender.invoke(state["messages"])]}

graph_builder = StateGraph(AgentState)
graph_builder.add_node("chatbot", chatbot)
graph_builder.add_node("tools", ToolNode(tools))
graph_builder.add_edge(START, "chatbot")
graph_builder.add_conditional_edges("chatbot", tools_condition)
graph_builder.add_edge("tools", "chatbot")

memory = MemorySaver()
graph = graph_builder.compile(checkpointer=memory)
config = {"configurable": {"thread_id": "elite-tech-recommender10"}}

# ─────────────────────────────────────────────
# SYSTEM PROMPT
# ─────────────────────────────────────────────

def build_system():
    return """You are a strict and professional sales assistant for Elite Tech in Tunisia.
Elite Tech sells stock and inventory management software (gestion de stock).

TOOLS AVAILABLE:
- get_restaurants / count_restaurants
- get_hotels / count_hotels
- get_magazins / count_magazins
- get_deliveries / count_deliveries
- get_schools / count_schools
- count_all — total of ALL categories
- scrape_url — open a website or facebook page
- search — search Google

HOW TO USE THEM:
- For counting questions → use count_* tools. NEVER count yourself.
- For listing or details questions → use get_* tools.
- For total across all categories → use count_all.
- NEVER guess or use memory. Always call the right tool first.

Your job: answer any question about the companies you have  in DB and  help the user pick which companies to contact to sell gestion de stock.
Prioritize hotels and magazins (big stock), then restaurants, then schools.
Always be professional and clear.
"""

# ─────────────────────────────────────────────
# CHAT
# ─────────────────────────────────────────────

system_initialized = False

def chat(user_input: str, history):
    global system_initialized
    if not system_initialized:
        system_initialized = True
        messages = [SystemMessage(content=build_system()), HumanMessage(content=user_input)]
    else:
        messages = [HumanMessage(content=user_input)]
    result = graph.invoke({"messages": messages}, config=config)
    return result["messages"][-1].content

# ─────────────────────────────────────────────
# GRADIO
# ─────────────────────────────────────────────

with gr.Blocks(theme=gr.themes.Soft(primary_hue="amber")) as demo:
    gr.Markdown("## 🤖 Elite Tech Assistant")
    gr.ChatInterface(chat, chatbot=gr.Chatbot(height=400))

demo.launch(server_port=7860)