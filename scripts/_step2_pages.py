import os, json, requests, datetime
from PIL import Image
from dotenv import load_dotenv
load_dotenv(r"c:\dev\전단지이벤트\landing\functions\.env")
U="https://belchthacupzpgxevecx.supabase.co"; K=os.getenv("SUPABASE_SERVICE_KEY")
H={"apikey":K,"Authorization":"Bearer "+K,"Content-Type":"application/json","Prefer":"return=minimal"}
BASE="https://flyer-event-page-2026.web.app/images/"
now=datetime.datetime.now().astimezone().isoformat(timespec="seconds")

# 0) 백업
rows=requests.get(U+"/rest/v1/products?select=id,name,detail_pages&is_active=eq.true",headers=H).json()
json.dump(rows,open(r"c:\dev\전단지이벤트\temp\backup_products_20261208_step2.json","w",encoding="utf-8"),ensure_ascii=False)
print("backup",len(rows))
byname={r["name"]:r for r in rows}

# 1) 플렉스 대표컷 (카탈로그 66쪽 제품 사진 크롭)
im=Image.open(r"c:\dev\전단지이벤트\landing\public\images\catalog\himpel\himpel_page_65.jpg").convert("RGB").crop((110,150,380,360))
im=im.resize((im.width*3,im.height*3),Image.LANCZOS); im.save(r"c:\dev\전단지이벤트\landing\public\images\flex_c2100_hero.jpg",quality=92)

def lego(title,hook,hero,spec_rows,checks):
    spec="".join(f"<tr><th>{a}</th><td>{b}</td></tr>" for a,b in spec_rows)
    chk="".join(f"<li>{c}</li>" for c in checks)
    return f'''<div class="dp-lego-wrap dp-theme-light" data-dp-theme="light" style="--dp-accent:#c9ff00; --dp-title-sz:22px; --dp-hook-sz:12px; --dp-body-sz:13.5px; --dp-hero-h:180px;">
  <section class="dp-sec dp-sec-a">
    <div class="dp-a1">
      <span class="dp-pill dp-pill-lime">하츠 정품 • 시공</span>
      <h1 class="dp-title">{title}</h1>
      <p class="dp-hook">{hook}</p>
    </div>
    <div class="dp-a2">
      <div class="dp-hero-frame" data-zoom-src="{BASE}{hero}" data-zoom-title="{title}">
        <img src="{BASE}{hero}" alt="{title}" class="dp-hero-img">
        <button type="button" class="dp-zoom-btn" aria-label="제품 사진 확대">🔍 크게 보기</button>
      </div>
    </div>
  </section>
  <section class="dp-sec dp-sec-b">
    <details class="dp-b1-acc">
      <summary class="dp-b1-sum">📋 핵심 스펙 &amp; 시공 범위 보기</summary>
      <div class="dp-b1-body"><table class="dp-spec-tbl">{spec}</table></div>
    </details>
    <div class="dp-b2">
      <h3 class="dp-b2-title">✅ 체크 포인트 &amp; 현장 안내</h3>
      <ul class="dp-b2-list">{chk}</ul>
    </div>
  </section>
  <footer class="dp-ci-footer">
    <strong>하츠 충남대리점 -  내포 · 아산 담당 </strong>
    <span>[올집] 후드 · 환풍기 · 씽크볼  ·  가스/전기레인지 전문</span>
  </footer>
</div>'''

def std(pid,title,html,comment):
    return {"id":"v2_20261130_lego","type":"standard","title":title,"html":html,"createdAt":now,"admin_status":"active","admin_comment":comment,
            "history":[{"date":"2026-12-08","summary":comment}]}

HOOD_SPEC=[("모델명","하츠 허리케인 주방후드 (HDH-90S)"),("가로 규격","900mm"),("시공 범위","기존 제품 철거 + 자바라/배기 점검 + 교체제품 설치 + 폐기 수거")]
HOOD_CHK=["🌀 <b>강력한 흡입력</b>으로 조리 시 기름때·냄새를 신속 배출","💨 <b>전동댐퍼</b> 추가 시공 시 윗집 냄새·역류 차단 (추가옵션)","🔧 <b>기존 후드 철거 + 무료 폐기 수거</b> + 자바라/배기 점검 + 신품 설치","📞 후드 외관 구성(문짝 등)은 상담 시 선택·안내해 드립니다"]
HOOD_HOOK="강력한 흡입력, 철거부터 설치·폐기까지 한 번에"
hood_html=lego("허리케인 주방후드 (HDH-90S)",HOOD_HOOK,"hood-hdh90s.png",HOOD_SPEC,HOOD_CHK)

FLEX_SPEC=[("모델명","힘펠 제로크 플렉스 C2-100LFMD"),("풍량 / 소음","90CMH / 38dB (저소음)"),("소비전력","22W"),("제품 크기","205(W) × 205(D) × 160(H) mm"),("타공 / 덕트","165×165mm(±5mm) / Ø100"),("시공 범위","기존 환풍기 철거 + 교체제품 설치 + 폐기 수거")]
FLEX_CHK=["🔇 <b>저소음</b> 설계로 밤에도 조용한 욕실 환기","🛡️ <b>고기밀 모터댐퍼</b>로 냄새·역류 차단","🏷️ 모델 번호: 힘펠 C2-100LFMD","📞 기존 환풍기 타공·덕트 상태에 따라 현장에서 정확히 안내드립니다"]
flex_html=lego("힘펠 중형 플렉스 욕실환풍기","저소음 · 고기밀 댐퍼로 냄새 걱정 없는 욕실","flex_c2100_hero.jpg",FLEX_SPEC,FLEX_CHK)

def base(pid_title,std_id="v2_20261130_lego"):
    return {"id":"v2_20261208_base","type":"base_price","title":f"[기본가] {pid_title} (상시 시공가)","price_mode":"db_base","admin_status":"active",
            "admin_comment":"표준 본체 자동 상속 + DB 기본 시공가 (상시 페이지용)","is_independent":False,"base_version_id":std_id,"created_at":now,
            "history":[{"date":"2026-12-08","summary":"상시 기본가격형 파생 버전 신규 생성"}]}

def patch(name,pages,log):
    r=byname[name]
    r=requests.patch(U+"/rest/v1/products?id=eq."+byname[name]["id"],headers=H,data=json.dumps({"detail_pages":pages},ensure_ascii=False).encode("utf-8"))
    print(name,r.status_code,log)

def has(name,t): return any(p.get("type")==t and p.get("id","").startswith("v2_2026") for p in byname[name]["detail_pages"] or [])

# 도어: 신규 standard + base
nm="허리케인 도어"
pages=(byname[nm]["detail_pages"] or [])+[std(None,"[표준] 허리케인 주방후드 (HDH-90S · 가격없음·원본)",hood_html,"허리케인 도어 표준 본체 신규(문짝 선택 문구 미노출, 시공사진 없음)"),base("허리케인 주방후드 (HDH-90S)")]
patch(nm,pages,"standard+base")
# 무도어: 표준 본문을 중립 문구로 교체 + base
nm="허리케인 무도어"
pages=[]
for p in byname[nm]["detail_pages"] or []:
    if p["id"]=="v2_20261130_lego":
        p=dict(p); p["html"]=hood_html; p["title"]="[표준] 허리케인 주방후드 (HDH-90S · 가격없음·원본)"
        p["admin_comment"]="2026-12-08 문짝(도어/무도어) 문구 비노출 중립본으로 정리 (원본은 temp/backup_products_20261208_step2.json)"
        p["history"]=[{"date":"2026-12-08","summary":p["admin_comment"]}]
    pages.append(p)
pages.append(base("허리케인 주방후드 (HDH-90S)"))
patch(nm,pages,"neutral+base")
# 플렉스: 신규 standard + base
nm="힘펠 중형 플렉스 댐퍼"
pages=(byname[nm]["detail_pages"] or [])+[std(None,"[표준] 힘펠 중형 플렉스 욕실환풍기 (가격없음·원본)",flex_html,"카탈로그 66쪽 공식 스펙 기반 신규 표준 본체"),base("힘펠 중형 플렉스 욕실환풍기")]
patch(nm,pages,"standard+base")
# 나머지: base만
for nm,label in [("사각씽크볼 8502/8503 세트","사각씽크볼 8502/8503 세트"),("티오람 미니","티오람 미니"),("허리케인","허리케인(스텐)"),("허리케인 스노우","허리케인 스노우")]:
    pg=byname[nm]["detail_pages"] or []
    if any(p.get("type")=="base_price" and p.get("admin_status")!="paused" for p in pg): print(nm,"skip"); continue
    patch(nm,pg+[base(label)],"base")
