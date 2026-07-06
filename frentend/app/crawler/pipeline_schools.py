"""
pipeline_schools.py
School pipeline: primary (ecoleprimaire.tn) + secondary (ecoles.com.tn)
Called by main.py
"""
import os, re
import requests
from dotenv import load_dotenv

load_dotenv(override=True)

SERP_KEY = os.getenv("SERP_KEY")
HEADERS  = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"}

EMAIL_RE = re.compile(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}")
PHONE_RE = re.compile(r"(?:\+216[\s.\-]?)?\d{2}[\s.\-]?\d{3}[\s.\-]?\d{3}")


def serper_search(query):
    r = requests.post(
        "https://google.serper.dev/search",
        headers={"X-API-KEY": SERP_KEY, "Content-Type": "application/json"},
        json={"q": query, "num": 5},
        timeout=15,
    )
    return r.json().get("organic", [])


def find_page_url(name, domain):
    for r in serper_search(f"site:{domain} {name}"):
        link = r.get("link")
        if domain in link:
            return link
    return None


def parse_ecoleprimaire(html):
    phone, email = "", ""
    for block in re.findall(r'<p class="wp-block-paragraph">(.*?)</p>', html, re.S):
        if "Tél" in block or "Tel" in block:
            nums = PHONE_RE.findall(block)
            if nums:
                phone = " / ".join(n.strip() for n in nums)
        if "@" in block:
            m = EMAIL_RE.search(block)
            if m:
                email = m.group().strip()
    if phone=="":
        phone=None
    if email == "":
        email=None
    return phone, email


def parse_ecoles_comtn(html):
    def meta(prop):
        m = re.search(r'<meta property="%s" content="([^"]+)"' % re.escape(prop), html)
        return m.group(1).strip() if m else ""
    phone    = meta("og:phone_number")
    email    = meta("og:email")
    facebook = meta("fb:pages")
    parts    = [meta("og:street_address"), meta("og:locality"),
                meta("og:postal_code"), meta("og:country_name")]
    address  = ", ".join(p for p in parts if p)
    return phone, email, facebook, address


def find_website(row):
    """Find the school page URL and set website field."""
    name = row["business_name"]
    url = find_page_url(name, "ecoleprimaire.tn")
    if url:
        row["website"] = url
        #print(f"  primary -> {url}")
        return row
    url = find_page_url(name, "ecoles.com.tn")
    if url:
        row["website"] = url
        #print(f"  secondary -> {url}")
        return row
    #print(f"  no website found")
    return row


def get_contacts(row):
    """Scrape contacts from the school website."""
    url = row.get("website") or ""
    if not url.startswith("http"):
        return row
    try:
        html = requests.get(url, headers=HEADERS, timeout=15).text
    except Exception as e:
        #print(f"  fetch error: {e}")
        return row

    if "ecoleprimaire.tn" in url:
        phone, email = parse_ecoleprimaire(html)
        facebook, address = "", ""
    elif "ecoles.com.tn" in url:
        phone, email, facebook, address = parse_ecoles_comtn(html)
    else:
        return row

    row["phone"] = phone
    row["email"] = email
    if facebook:
        row["facebook"] = facebook
    if address:
        row["full_address"] = address
    
    return row


def get_social(row):
    """Fallback: search facebook + instagram if still no contact."""
    if row.get("phone") or row.get("email"):
        return row
    name = row["business_name"]
    if not row.get("facebook"):
        for r in serper_search(f"{name} Tunisie facebook"):
            if "facebook.com" in r.get("link", ""):
                row["facebook"] = r["link"]
                break
    if not row.get("instagram"):
        for r in serper_search(f"{name} Tunisie instagram"):
            if "instagram.com" in r.get("link", ""):
                row["instagram"] = r["link"]
                break
    
    #print(f"  fb={row.get('facebook','') or '-'} | ig={row.get('instagram','') or '-'}")
    return row


def run(row):
    """Full school pipeline for one row."""
    #print(f"\n[school] {row['business_name']}")
    row = find_website(row)
    row = get_contacts(row)
    row = get_social(row)
    return row
