"""
main.py
Router: for each row in SEED, call the right pipeline based on category.
Run: python main.py
"""
import numpy as np
import os,time
import pandas as pd
from dotenv import load_dotenv
import requests
import pipeline_business
import pipeline_schools
from pymongo import MongoClient

load_dotenv(override=True)
SERP_KEY = os.getenv("SERP_KEY")

BUSINESS_CATEGORIES = {"deliveries", "hotels", "restaurants", "magazins"}

COLUMNS = ["business_name", "category", "full_address","ville", "phone", "email",
           "website", "facebook", "instagram","rating","userRatingCount"]


PLACES_KEY = os.getenv("PLACES_API_KEY")
def serper_search(query):
    r = requests.post(
        "https://google.serper.dev/search",
        headers={"X-API-KEY": SERP_KEY, "Content-Type": "application/json"},
        json={"q": query, "num": 5},
        timeout=15,
    )
    return r.json().get("organic", [])
def search_places(city, category):
    rows = []
    url = "https://places.googleapis.com/v1/places:searchText" 
    query = f"{category} services  in {city} ,Tunisia"
    # print("query",query)

    headers = {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": PLACES_KEY,
        "X-Goog-FieldMask": "places.displayName,places.formattedAddress,places.nationalPhoneNumber,places.websiteUri,places.googleMapsUri,places.servesBeer,places.servesWine,places.servesCocktails,places.rating,places.userRatingCount",
    }
    body = {"textQuery": query}
    while True:
        data = requests.post(url, json=body, headers=headers, timeout=15).json()
        if "places" not in data:
            #print(f"Error: {data.get('error', data)}")
            break
        for p in data["places"]:
            rows.append({
                "business_name": p.get("displayName", {}).get("text", ""),
                "full_address":  p.get("formattedAddress", ""),
                "phone":         p.get("nationalPhoneNumber", ""),
                "website":       p.get("websiteUri", ""),
                "maps_link":     p.get("googleMapsUri", ""),
                "userRatingCount": p.get("userRatingCount", ""),
                "rating":        p.get("rating", ""),
            })
        token = data.get("nextPageToken")
        if not token:
            break
        import time; time.sleep(2)
        body = {"textQuery": query, "pageToken": token}

    return pd.DataFrame(rows)




def already_exists(name, coll):
    try:
        if coll == "restaurants":
            url = f"http://localhost:3001/restaurant/exists/{name}"
        elif coll == "deliveries":
            url = f"http://localhost:3001/delivery/exists/{name}"
        elif coll == "magazins":
            url = f"http://localhost:3001/magazin/exists/{name}"
        elif coll == "hotels":
            url = f"http://localhost:3001/hotel/exists/{name}"
        elif coll == "schools":
            url = f"http://localhost:3001/school/exists/{name}"
        else:
            return False

        response = requests.get(url)
        data = response.json()

        return data.get("exists", False)

    except Exception as e:
        #print(f"mongo check error: {e}")
        return False


def crawl(city="gabes", category="all"):
    results = []
    seen = set()
    filtered_seed = []
    categories = ["deliveries", "hotels", "restaurants", "magazins", "schools"]

    if category == "all":
        dfs = []

        for cat in categories:
            # print("cat",cat)
            df = search_places(city, cat)
            df["category"] = cat
            # print("cat+df ",df)
            dfs.append(df)
        df_places = pd.concat(dfs, ignore_index=True)
        # print("df_places",df_places)

    else:
        df_places = search_places(city, category)
        df_places["category"] = category
  
    for _, item in df_places.iterrows():
        name = item["business_name"]
        if name in seen:
            continue
        seen.add(name)
        filtered_seed.append(item)

    for item in filtered_seed:                          # ← removed the _
        name = item["business_name"]                   # ← added this
        row = {col: item.get(col, None) for col in COLUMNS}
        row["ville"]    = city

        if already_exists(name, coll=category):
            continue
        results.append(row)

    pipeline_business.close()
    
    df = pd.DataFrame(results, columns=COLUMNS)
    df = pd.DataFrame(results)
    df = df.replace({"": None, "nan": None, "None": None})
    df = df.where(pd.notnull(df), None)
    df = df.replace({np.nan: None})

    return df

def more_details(data):
    results=[]
    for  row in data:

        if row["category"] in BUSINESS_CATEGORIES:
            row = pipeline_business.run(row)
        else:
            row = pipeline_schools.run(row)
        results.append(row)

    df = pd.DataFrame(results)
    df = df.replace({"": None, "nan": None, "None": None})
    df = df.where(pd.notnull(df), None)
    df = df.replace({np.nan: None})
    return df
    