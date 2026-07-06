import sys
sys.stdout.reconfigure(encoding="utf-8")
sys.stdin.reconfigure(encoding="utf-8")

import json
from main import more_details

raw = sys.stdin.read()
data = json.loads(raw)

print("received rows:", len(data), file=sys.stderr)  # debug goes to stderr, not stdout

result_df = more_details(data)
result = result_df.to_dict(orient="records")

print(json.dumps(result, ensure_ascii=False))  # ONLY this goes to stdout