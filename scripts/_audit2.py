import os, json, requests
from dotenv import load_dotenv
load_dotenv(r"c:\dev\전단지이벤트\landing\functions\.env")
U="https://belchthacupzpgxevecx.supabase.co"; K=os.getenv("SUPABASE_SERVICE_KEY")
H={"apikey":K,"Authorization":"Bearer "+K}
rows=requests.get(U+"/rest/v1/products?select=*&is_active=eq.true&name=in.(%22사각씽크볼 8502/8503 세트%22,%22티오람 미니%22,%22허리케인 무도어%22,%22허리케인 도어%22,%22힘펠 중형 플렉스 댐퍼%22,%22허리케인 스노우%22,%22허리케인%22)",headers=H).json()
for x in rows:
    print("=====",x["id"],x["name"],"| cols:",[k for k in x.keys()])
    print(" prices:",x.get("prices"))
    for p in (x.get("detail_pages") or []):
        q={k:(v if not isinstance(v,str) or len(v)<120 else v[:60]+"...(len %d)"%len(v)) for k,v in p.items()}
        if p.get("type") in("standard","event","base_price") and p.get("admin_status")!="paused": print("  PAGE",json.dumps(q,ensure_ascii=False)[:900])
