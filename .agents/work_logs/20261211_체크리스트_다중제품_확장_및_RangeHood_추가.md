# ✅ 체크리스트 다중 제품 운영 확장 (Range Hood · 욕실 환풍기 · 빨래 건조대 신설)

- **작업 일자:** 2026-12-11
- **대상 UI:** `✅ 체크리스트` (`landing/public/checklist.html`), `📋 작업지시서` (`landing/public/admin_v2.html`)
- **호스팅 배포:** `https://flyer-event-page-2026.web.app` (`deploy_safe.ps1` 정상 완료)

---

## 1. 작업 배경
- 기존 `✅ 체크리스트`는 `사각 싱크볼` 단일 템플릿만 하드코딩되어 있어 제품별(싱크볼, 레인지후드, 욕실 환풍기, 빨래 건조대 등) 체크리스트를 독립·병행 운영할 수 없었음.
- 향후 품목 확장을 수용할 수 있는 다중 제품 체크리스트 엔진을 구축하고, **`Range Hood` (허리케인 · 테라 공용)**, **`욕실 환풍기` (힘펠 · 하츠 공용)**, **`빨래 건조대` (전동 · 수동 공용)** 템플릿을 싱크볼과 동일한 6단계 형식으로 추가하며, `📋 작업지시서` 카드 및 보고서 모달에 제품별 진행 상태와 메모·사진이 온전히 담기도록 연동함.

---

## 2. 구현 내용

### 1) `✅ 체크리스트` 다중 제품 템플릿 엔진 & 3종 추가
- **템플릿 레지스트리(`CHECKLIST_TEMPLATES`):**
  - `sinkbowl`: `🚰 사각 싱크볼` (기존 6단계 26항목 유지)
  - `range_hood`: `💨 Range Hood` (`허리케인 · 테라 공용`, 6단계 20항목 신설 — 현장안내 → Before 점검 → 검수/보양 → 철거/타공정리 → 본체·전동댐퍼·덕트 체결 → 풍량/조명/기밀/After/사용법 안내)
  - `bath_fan`: `🌀 욕실 환풍기` (`힘펠 · 하츠 공용`, 6단계 19항목 신설 — 현장안내 → 돔/평천장·스위치·자바라 Before 점검 → 검수/보양 → 철거·타공정리 → 댐퍼·자바라·결선·고정 → 풍량·부가기능·After/필터 안내)
  - `drying_rack`: `👕 빨래 건조대` (`전동 · 수동 공용`, 6단계 19항목 신설 — 현장안내 → 천장재질·간섭 Before 점검 → 검수/보양 → 철거·타공마킹 → 앙카고정·결선·건조봉/리미트 → 승강/하중·부가기능·After/사용법 안내)
  - 앞으로 식기세척기·인덕션·수전 등 신규 품목 추가 시 `CHECKLIST_TEMPLATES` 배열에 항목 추가만으로 즉시 UI·저장·보고서 연동 확장 가능.
- **상단 제품별 전환 바(`#tpl-tabs-bar`):**
  - 심플모드/상세모드 모두에서 노출되어 장갑 낀 현장 손으로도 1탭으로 `사각 싱크볼 ↔ Range Hood` 전환 및 진행률(`done / active`) 실시간 확인 가능.
  - 한 현장(예약 건)에서 1개 제품만 단독 작성하거나, 2개 이상(싱크볼 + Range Hood 동시 시공)을 한 예약 건 아래 동시에 작성 가능.
  - 예약 품목/메모 키워드(`후드`, `허리케인`, `테라`, `Range Hood`)를 자동 감지해 초기 탭 자동 선택(`detectTemplateKeyFromTask`).
- **데이터 호환 & ES5 엄격 준수:**
  - `checklists.{templateKey}` 맵에 활동이 있는 시트와 현재 활성 시트를 저장하면서 최상위 `phases`도 유지해 기존 구버전 데이터 및 타 기기 바톤터치(`syncLightweightCheckState`, `syncAllPendingToServer`)와 100% 호환.
  - 구형 태블릿 호환을 위해 `checklist.html` 스크립트 전체 ES5(`var`, `function()`) 문법 유지.
  - `buildCustomerSmsText()` 및 `createTestReservation()`도 현재 활성/작성 제품(`Range Hood` vs `사각 싱크볼`)을 반영하도록 개선.

### 2) `📋 작업지시서` (`admin_v2.html`) 다중 체크리스트 통합
- **`extractChecklistEntries(chk)` & `formatChecklistButtonText(chk)`:**
  - 작업 카드 버튼에 작성 중인 제품별 진행률 실시간 표시: 예) `📋 체크리스트 (싱크볼 1/26 · Range Hood 2/20)`
  - `✅ 보고서작성` 모달 오픈 시 작성된 모든 제품 시트의 완료율, 단계 메모, 항목 메모, 사진(대표 사진 우선)을 `[체크리스트 연동 · 사각 싱크볼]`, `[체크리스트 연동 · Range Hood]` 섹션별로 합산해 자동 반영.

---

## 3. 검증 및 배포 결과
- **문법/무결성 검사:** `health_check.py` (`JS=0, DB=0, LIVE=0`) + `checklist.html` `node --check` & ES5 검사 PASS.
- **안전 배포:** `pwsh -ExecutionPolicy Bypass -File "landing/deploy_safe.ps1"` -> `Deploy complete!`.
- **실서버 `ego-browser` Sandbox(`?test=1`) E2E 검증:**
  - `Range Hood` 탭 진입(`0 / 20`) → 테스트 연습 예약(`Range Hood (허리케인/테라)`) 생성 → `Range Hood` 2항목 체크·메모 + `사각 싱크볼` 1항목 체크·메모 동시 작성 → 탭 전환 시 상태 보존 확인 → `/sandbox/reservations/.../checklist` RTDB 저장 및 실 운영 DB 미오염(`liveSlotClean: true`) 확인 → `📋 작업지시서` 카드 버튼(`📋 체크리스트 (싱크볼 1/26 · Range Hood 2/20)`) 및 보고서 모달(`#modal-notes`) 자동 통합 반영 확인 후 Sandbox 초기화 완료.

### 4) 추가 UX 보완 & 2차 검증 (작업지시서 연동·해당없음·뷰어·자동 테스트)
- **품목 연동 & 맨 앞줄 배치:** `customerInfo.items`와 `items`를 통합 읽기로 통일, 심플/상세 공통 최상단 `#task-items-banner` 및 매칭 제품 탭 맨 앞줄(`🎯 현장 품목`) 우선 배치.
- **심플모드 `해당없음` 노출:** `body.mode-simple .na-btn` 숨김 해제로 공용 양식 예외 항목 즉시 생략 가능.
- **완료 보고서 상세 뷰어 (`admin_v2.html`):** `[작업완료 보고서]` 카드 및 보고서 모달 내 **`📋 체크리스트 보기`** 버튼 → `#checklist-viewer-modal`에서 저장된 체크·해당없음·시각·단계 메모·사진 열람.
- **테스트 모드 자동 샘플:** `🧪 테스트 모드`에서 작업 0건 시 복합 샘플(`싱크볼·Range Hood·환풍기`) 자동 생성.
- **2차 E2E 검증 PASS:** 심플모드 자동 샘플·배너·맨 앞줄 정렬·`해당없음` 클릭 → 작업지시서 보고서 모달 내 `📋 체크리스트 보기` 상세 뷰어 렌더링 확인 완료.
