import sys
import pandas as pd
from main import crawl

city     = sys.argv[1] if len(sys.argv) > 1 else "gabes"
category = sys.argv[2] if len(sys.argv) > 2 else "all"

df = crawl(city, category)
df.to_json("results.json", orient="records")
print("done")