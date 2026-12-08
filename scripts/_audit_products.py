import os, json, requests
from dotenv import load_dotenv
for p in (r"c:\dev\전단지이벤트\.env", r"c:\dev\전단지이벤트\scripts\.env", r"c:\dev\전단지이벤트\landing\functions\.env"):
    load_dotenv(p)
U="https://belchthacupzpgxevecx.supabase.co"; K=os.getenv("SUPABASE_SERVICE_KEY")
r=requests.get(U+"/rest/v1/products?select=id,name,model,is_active,prices,detail_pages&is_active=eq.true&order=name",headers={"apikey":K,"Authorization":"Bearer "+K})
rows=r.json()
print(len(rows))
for x in rows:
    dp=x.get("detail_pages") or []
    pr=x.get("prices") or {}
    print(x["id"][:8], x["name"], "|", x.get("model"), "| sell:", pr.get("sell_total"), "| pages:", [(p.get("id"),p.get("type"),p.get("admin_status")) for p in dp])
