import json
import os
import subprocess
import datetime

SHEET_ID = "1hIutaDKB2wJbdBxU8IW_AH0YiIvyF1_lM1jbI0HqDmM"
TAB_RANGE = "'📋 단지별_제품_스펙_매칭'!A1:J100"
DETAIL_LIB_PATH = r"c:\dev\전단지이벤트\data\detail_master_library.json"
OUT_PATH = r"c:\dev\전단지이벤트\landing\public\data\apt_spec_master.json"

def main():
    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    # 1. gsheets CLI로 최신 시트 데이터 읽기
    res = subprocess.run(
        ["gsheets", "readonly", "read", SHEET_ID, TAB_RANGE, "--json"],
        capture_output=True, text=True, encoding="utf-8", check=True, shell=True
    )
    raw = json.loads(res.stdout)
    rows = raw.get("values", []) if isinstance(raw, dict) else raw
    if not rows or len(rows) < 2:
        raise RuntimeError("시트 데이터가 비어 있습니다.")

    headers = rows[0]
    apartments = []
    for r in rows[1:]:
        if not r or not any(str(c).strip() for c in r):
            continue
        padded = r + [""] * (len(headers) - len(r))
        item = {
            "region": padded[0].strip(),
            "apt_name": padded[1].strip(),
            "scale_year": padded[2].strip(),
            "rec_hood": padded[3].strip(),
            "rec_sink": padded[4].strip(),
            "rec_vent": padded[5].strip(),
            "notes": padded[6].strip(),
            "evidence": padded[7].strip(),
            "ref_link": padded[8].strip(),
            "priority": padded[9].strip(),
        }
        apartments.append(item)

    # 2. 스탠다드 상세페이지 라이브러리에서 B/A 슬라이드 & db_id 추출
    std_products = {}
    if os.path.exists(DETAIL_LIB_PATH):
        with open(DETAIL_LIB_PATH, "r", encoding="utf-8") as f:
            lib = json.load(f)
        for db_id, prod in lib.get("products", {}).items():
            ver = (prod.get("versions") or [{}])[0]
            slides = [s for s in ver.get("slides", []) if s.get("visible", True) and s.get("before_url") and s.get("after_url")]
            std_products[prod.get("key", db_id)] = {
                "db_id": db_id,
                "key": prod.get("key", ""),
                "title": ver.get("title", ""),
                "hero_url": ver.get("hero_url", ""),
                "slides": slides
            }

    output = {
        "updated_at": datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "source_sheet_id": SHEET_ID,
        "count": len(apartments),
        "apartments": apartments,
        "std_products": std_products
    }
    with open(OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(output, f, ensure_ascii=False, indent=2)

    print(f"SYNC_OK: {len(apartments)} apartments, {len(std_products)} standard products -> {OUT_PATH}")

if __name__ == "__main__":
    main()
