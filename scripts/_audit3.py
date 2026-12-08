import os, json, requests
from dotenv import load_dotenv
load_dotenv(r"c:\dev\전단지이벤트\landing\functions\.env")
U="https://belchthacupzpgxevecx.supabase.co"; K=os.getenv("SUPABASE_SERVICE_KEY")
H={"apikey":K,"Authorization":"Bearer "+K}
for pid in ("118e014b-10dd-44e3-81a5-48e26eec3e20","3b2b8c08-8991-81d8-8edc-faf02acddde4"):
    r=requests.get(U+"/rest/v1/products?select=name,features,detail_urls,marketing_memo,detail_pages&id=eq."+pid,headers=H).json()[0]
    print("#####",r["name"],r["features"],r["detail_urls"],r["marketing_memo"])
    for p in r["detail_pages"]:
        if p["id"]=="v2_20261130_lego": print(p["html"]); print({k:v for k,v in p.items() if k!="html"})
r=requests.get(U+"/rest/v1/products?select=name,features,details,marketing_memo,price_notes,price_options&id=in.(a4655410-1015-4b74-9c29-42272c4151c5,3b7b8c08-8991-812a-b2c9-cb8e3a56d33c)",headers=H).json()
print(json.dumps(r,ensure_ascii=False)[:2500])
