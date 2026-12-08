import os, json, requests
from dotenv import load_dotenv
load_dotenv(r"c:\dev\전단지이벤트\landing\functions\.env")
U="https://belchthacupzpgxevecx.supabase.co"; K=os.getenv("SUPABASE_SERVICE_KEY")
H={"apikey":K,"Authorization":"Bearer "+K,"Content-Type":"application/json","Prefer":"return=minimal"}
for pid in ("3b7b8c08-8991-812a-b2c9-cb8e3a56d33c","118e014b-10dd-44e3-81a5-48e26eec3e20"):
    r=requests.get(U+f"/rest/v1/products?select=name,detail_pages&id=eq.{pid}",headers=H).json()[0]
    for p in r["detail_pages"]:
        if p.get("id")=="v2_20261130_lego" and "html" in p:
            p["html"]=p["html"].replace("후드 외관 구성(문짝 등)은","후드 외관 구성은")
    x=requests.patch(U+f"/rest/v1/products?id=eq.{pid}",headers=H,data=json.dumps({"detail_pages":r["detail_pages"]},ensure_ascii=False).encode("utf-8"))
    print(r["name"],x.status_code, any("문짝" in (p.get("html") or "") for p in r["detail_pages"]))
