const ADMIN_PWD = "2896";
const ADMIN_PERSIST_DAYS = 30;

function hasValidAdminAuth() {
    if (sessionStorage.getItem("adminAuth") === "true") return true;
    try {
        const raw = localStorage.getItem("adminAuthPersist");
        if (!raw) return false;
        const parsed = JSON.parse(raw);
        if (parsed && parsed.ok === true && parsed.exp && Date.now() < parsed.exp) {
            sessionStorage.setItem("adminAuth", "true");
            return true;
        }
        localStorage.removeItem("adminAuthPersist");
    } catch (e) {
        localStorage.removeItem("adminAuthPersist");
    }
    return false;
}

window.logoutAdminAuth = function() {
    sessionStorage.removeItem("adminAuth");
    localStorage.removeItem("adminAuthPersist");
    location.reload();
};

function initAdminAuth(onSuccess) {
    if (hasValidAdminAuth()) {
        if (onSuccess) onSuccess();
        return;
    }

    const overlay = document.createElement("div");
    overlay.id = "auth-login-overlay";
    overlay.style.cssText = "position:fixed; top:0; left:0; width:100%; height:100%; background:#f3f4f6; display:flex; justify-content:center; align-items:center; z-index:2147483647;";
    
    const box = document.createElement("div");
    box.style.cssText = "background:white; padding:36px 28px; border-radius:12px; box-shadow:0 10px 25px rgba(0,0,0,0.1); text-align:center; max-width: 90%; width: 320px;";
    
    const h2 = document.createElement("h2");
    h2.textContent = "🔒 통합 관리자 로그인";
    h2.style.cssText = "margin-top:0; color:#111827; margin-bottom:20px; font-size: 20px;";
    
    const input = document.createElement("input");
    input.type = "text";
    input.inputMode = "numeric";
    input.autocomplete = "off";
    input.name = "admin_pin_" + Date.now();
    input.placeholder = "PIN 번호 입력";
    input.style.cssText = "padding:12px; font-size:18px; text-align:center; border:2px solid #d1d5db; border-radius:8px; width:100%; box-sizing: border-box; margin-bottom:14px; outline:none; -webkit-text-security: disc; letter-spacing: 4px;";
    input.onkeypress = (e) => { if (e.key === 'Enter') checkPwd(); };

    const keepLabel = document.createElement("label");
    keepLabel.style.cssText = "display:flex; align-items:center; justify-content:center; gap:6px; font-size:13px; color:#374151; margin-bottom:18px; cursor:pointer; user-select:none;";
    const keepChk = document.createElement("input");
    keepChk.type = "checkbox";
    keepChk.checked = true;
    keepChk.style.cssText = "width:16px; height:16px; cursor:pointer;";
    const keepText = document.createElement("span");
    keepText.textContent = `이 기기에서 ${ADMIN_PERSIST_DAYS}일간 로그인 유지`;
    keepLabel.appendChild(keepChk);
    keepLabel.appendChild(keepText);
    
    const btn = document.createElement("button");
    btn.textContent = "접속하기";
    btn.style.cssText = "padding:12px 24px; font-size:16px; width:100%; background-color:#10b981; color:white; border:none; border-radius:6px; cursor:pointer; font-weight:600; transition: background 0.2s;";
    btn.onclick = checkPwd;
    
    function checkPwd() {
        if (input.value === ADMIN_PWD) {
            sessionStorage.setItem("adminAuth", "true");
            if (keepChk.checked) {
                localStorage.setItem("adminAuthPersist", JSON.stringify({
                    ok: true,
                    exp: Date.now() + ADMIN_PERSIST_DAYS * 24 * 60 * 60 * 1000
                }));
            } else {
                localStorage.removeItem("adminAuthPersist");
            }
            overlay.style.opacity = '0';
            setTimeout(() => {
                overlay.remove();
                if (onSuccess) onSuccess();
            }, 200);
        } else {
            alert("비밀번호가 일치하지 않습니다.");
            input.value = "";
            input.focus();
        }
    }
    
    const cancelBtn = document.createElement("button");
    cancelBtn.textContent = "돌아가기(취소)";
    cancelBtn.style.cssText = "margin-top:10px; padding:12px 24px; font-size:16px; width:100%; background-color:#e5e7eb; color:#4b5563; border:none; border-radius:6px; cursor:pointer; font-weight:600;";
    cancelBtn.onclick = () => {
        overlay.remove();
        if (window.location.pathname.includes('admin') || window.location.pathname.includes('erp') || window.location.pathname.includes('product_master') || window.location.pathname.includes('manual') || window.location.pathname.includes('price_calculator')) {
            window.location.href = './index.html';
        }
    };
    
    box.appendChild(h2);
    box.appendChild(input);
    box.appendChild(keepLabel);
    box.appendChild(btn);
    box.appendChild(cancelBtn);
    overlay.appendChild(box);
    document.body.appendChild(overlay);
    
    setTimeout(() => input.focus(), 100);
}

function renderUnifiedHeader(activePageId, pageTitle) {
    const groups = [
        {
            label: '현장·현업',
            pages: [
                { id: 'admin_v2', name: '📋 작업지시', url: './admin_v2.html', color: '#8b5cf6' },
                { id: 'checklist', name: '✅ 체크리스트', url: './checklist.html', color: '#14b8a6' },
                { id: 'reservation', name: '📅 예약시스템', url: './reservation_v2.html?admin=true', color: '#6366f1' },
                { id: 'reservation_guide', name: '📘 예약가이드', url: './reservation_guide.html', color: '#0ea5e9' },
                { id: 'search', name: '🔎 시공 검색', url: './admin_v2.html?tab=search', color: '#f59e0b' },
                { id: 'erp', name: '📊 재무장부', url: './erp.html', color: '#10b981' }
            ]
        },
        {
            label: '상품·자료',
            pages: [
                { id: 'product_master', name: '📦 상품 마스터', url: './product_master.html', color: '#f97316' },
                { id: 'detail_hub', name: '🎨 상세스튜디오', url: './detail_hub.html', color: '#ec4899' },
                { id: 'detail_guide', name: '📘 상세 가이드', url: './detail_guide.html', color: '#a855f7' },
                { id: 'price_calculator', name: '💰 판매가계산', url: './price_calculator.html', color: '#c9ff00' },
                { id: 'apt_db', name: '🏢 아파트 DB', url: './apt_db.html', color: '#0ea5e9' },
                { id: 'quick_lookup', name: '📞 스펙조회기', url: './quick_lookup.html', color: '#2563eb' },
                { id: 'photo_gallery', name: '📸 시공사진', url: './photo_gallery.html', color: '#06b6d4' }
            ]
        },
        {
            label: '통제·고객',
            pages: [
                { id: 'admin', name: '⚙️ 관리자메인', url: './admin.html', color: '#2563eb' },
                { id: 'manual', name: '📖 매뉴얼', url: './manual.html', color: '#ec4899' },
                { id: 'landing', name: '🏠 랜딩', url: './index.html', color: '#4b5563' },
                { id: 'always_on', name: '🛍️ 상시페이지', url: './catalog.html', color: '#84cc16' }
            ]
        }
    ];

    let navHTML = `<div style="display: flex; gap: 10px; flex-wrap: wrap; align-items: center;" id="admin-unified-nav">`;

    const sbOn = window.isSandboxMode && window.isSandboxMode();
    groups.forEach(g => {
        navHTML += `<div style="display: flex; align-items: center; gap: 5px; flex-wrap: wrap; background: rgba(255,255,255,0.04); border: 1px solid #333; border-radius: 8px; padding: 4px 8px;">`;
        navHTML += `<span style="font-size: 11px; font-weight: 700; color: #9ca3af; margin-right: 4px; white-space: nowrap;">${g.label}</span>`;
        g.pages.forEach(p => {
            const isActive = activePageId === p.id;
            const bgColor = isActive ? p.color : '#2c2c2e';
            const textColor = isActive ? ((p.id === 'price_calculator' || p.id === 'always_on') ? '#000' : 'white') : '#d1d5db';
            const shadow = isActive ? 'box-shadow: 0 2px 6px rgba(0,0,0,0.35);' : '';
            const hrefUrl = sbOn && window.sbUrl ? window.sbUrl(p.url) : p.url;
            navHTML += `<a href="${hrefUrl}" style="text-decoration: none; padding: 5px 9px; border-radius: 6px; font-weight: 600; font-size: 12px; background-color: ${bgColor}; color: ${textColor}; transition: 0.2s; white-space: nowrap; ${shadow}">${p.name}</a>`;
        });
        navHTML += `</div>`;
    });

    navHTML += `</div>`;

    const dbStatusId = (activePageId === 'admin') ? 'db-status' : 'header-db-status';
    const testBtnHtml = sbOn
        ? `<button type="button" onclick="window.toggleSandboxMode(false)" title="테스트(Sandbox) 모드를 종료하고 실 운영 모드로 돌아갑니다." style="background:#f59e0b; color:#111827; border:1px solid #fbbf24; border-radius:6px; padding:5px 9px; font-size:11px; font-weight:800; cursor:pointer; white-space:nowrap;">🧪 테스트 ON</button>
           <button type="button" onclick="window.resetSandboxAll()" title="sandbox/ 테스트 데이터만 0.5초 만에 비웁니다." style="background:#7f1d1d; color:#fecaca; border:1px solid #ef4444; border-radius:6px; padding:5px 9px; font-size:11px; font-weight:800; cursor:pointer; white-space:nowrap;">🧹 초기화</button>`
        : `<button type="button" onclick="window.toggleSandboxMode(true)" title="실 DB를 건드리지 않는 테스트(Sandbox) 모드로 전환합니다." style="background:#27272a; color:#fbbf24; border:1px solid #52525b; border-radius:6px; padding:5px 9px; font-size:11px; font-weight:700; cursor:pointer; white-space:nowrap;">🧪 테스트 OFF</button>`;

    return `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; flex-wrap: wrap; gap: 12px; padding: 12px 18px; background-color: #1c1c1e; border-bottom: 1px solid #333; border-radius: 8px;">
            <div style="display: flex; align-items: center; gap: 14px;">
                <span id="${dbStatusId}" style="color:${sbOn ? '#fbbf24' : '#10b981'}; font-weight:bold; font-size:13px; white-space:nowrap;">${sbOn ? '🧪 샌드박스 격리 중' : '🟢 실시간 연동 중'}</span>
                <h1 style="margin:0; font-size: 19px; color: #fff; white-space:nowrap;">${pageTitle}</h1>
            </div>
            <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                ${navHTML}
                ${testBtnHtml}
                <button onclick="window.logoutAdminAuth()" title="이 기기의 자동 로그인을 해제하고 잠급니다." style="background:#374151; color:#e5e7eb; border:1px solid #4b5563; border-radius:6px; padding:5px 9px; font-size:11px; font-weight:600; cursor:pointer; white-space:nowrap;">🚪 잠금</button>
            </div>
        </div>
    `;
}

/**
 * RTDB /reservations 데이터에서 30분 단위 중복 슬롯을 제거한 순수 완료 시공 목록을 반환한다.
 * 동일 날짜에 동일 고객(전화번호 또는 동·호수)이 여러 시간대에 복제 저장되어 실적이 2~5배 부풀려지는 현상을 방지한다.
 */
window.extractUniqueCompletedJobs = function(resvObj) {
    const jobMap = new Map();
    if (!resvObj || typeof resvObj !== 'object') return [];
    for (const dateKey of Object.keys(resvObj)) {
        const dayObj = resvObj[dateKey];
        if (!dayObj || typeof dayObj !== 'object') continue;
        for (const timeKey of Object.keys(dayObj)) {
            const item = dayObj[timeKey];
            if (!item || typeof item !== 'object') continue;
            const hasUsed = item.report && Array.isArray(item.report.usedProducts);
            if (item.status !== 'completed' && !hasUsed) continue;

            const c = item.customerInfo || {};
            const phone = (c.phone || '').replace(/\D/g, '');
            const aptRaw = (c.apt || '').trim();
            const addrRaw = (c.address || '').trim();
            const detailRaw = (c.detailAddress || '').trim();
            const dongHoMatch = `${aptRaw} ${detailRaw} ${addrRaw}`.match(/\d{2,4}\s*-\s*\d{2,4}/);
            const dongHo = dongHoMatch ? dongHoMatch[0].replace(/\s+/g, '') : '';
            const custName = (c.name || '').trim();

            const dedupId = phone || dongHo || custName || aptRaw || timeKey;
            const key = `${dateKey}__${dedupId}`;
            const used = hasUsed ? item.report.usedProducts : [];
            const addrText = `${aptRaw} ${addrRaw} ${detailRaw}`.trim();

            const existing = jobMap.get(key);
            // 같은 건이면 usedProducts 개수가 많거나 단지명이 더 구체적인 슬롯을 유지한다
            if (!existing || used.length > existing.used.length || (used.length === existing.used.length && aptRaw.length > existing.aptRaw.length)) {
                jobMap.set(key, { dateKey, timeKey, aptRaw, addrText, used });
            }
        }
    }
    return Array.from(jobMap.values());
};

/**
 * 🧪 전사 공통 테스트 모드 (Sandbox) 엔진
 * - ?test=1 또는 GNB 토글로 활성화 (sessionStorage 'allzip_test_mode' 유지)
 * - ?view=customer 로 관리자 로그인 상태에서도 순수 고객 동선 체험 가능
 * - 모든 RTDB/Storage 경로를 sandbox/... 로 물리적 격리하고 외부 실무 액션 차단
 */
(function initAllzipSandbox() {
    const RTDB_BASE = "https://flyer-event-page-2026-default-rtdb.firebaseio.com";
    const SANDBOX_STORAGE_KEY = "allzip_test_mode";

    try {
        const sp = new URLSearchParams(window.location.search);
        const testParam = sp.get("test") || sp.get("sandbox");
        if (testParam === "1" || testParam === "true") {
            sessionStorage.setItem(SANDBOX_STORAGE_KEY, "1");
        } else if (testParam === "0" || testParam === "false") {
            sessionStorage.removeItem(SANDBOX_STORAGE_KEY);
        }
    } catch (e) {}

    window.isSandboxMode = function() {
        try {
            const sp = new URLSearchParams(window.location.search);
            const t = sp.get("test") || sp.get("sandbox");
            if (t === "0" || t === "false") return false;
            if (t === "1" || t === "true") return true;
            return sessionStorage.getItem(SANDBOX_STORAGE_KEY) === "1";
        } catch (e) {
            return false;
        }
    };

    window.isPureCustomerView = function() {
        try {
            const sp = new URLSearchParams(window.location.search);
            return sp.get("view") === "customer";
        } catch (e) {
            return false;
        }
    };

    window.sbPath = function(path) {
        const clean = String(path || "").replace(/^\/+/, "");
        if (!window.isSandboxMode()) {
            return clean === "" ? "/" : clean;
        }
        if (clean === "") return "sandbox";
        if (clean === "sandbox" || clean.indexOf("sandbox/") === 0) return clean;
        return "sandbox/" + clean;
    };

    window.sbStoragePath = function(path) {
        const clean = String(path || "").replace(/^\/+/, "");
        if (!window.isSandboxMode()) return clean;
        if (clean === "sandbox" || clean.indexOf("sandbox/") === 0) return clean;
        return "sandbox/" + clean;
    };

    window.sbFilterUpdates = function(updates) {
        if (!updates || typeof updates !== "object") return updates;
        if (!window.isSandboxMode()) return updates;
        const out = {};
        for (const k of Object.keys(updates)) {
            out[window.sbPath(k)] = updates[k];
        }
        return out;
    };

    window.sbUrl = function(url, opts) {
        if (!url || typeof url !== "string") return url;
        if (/^(tel:|sms:|mailto:|javascript:|#)/i.test(url)) return url;
        const options = opts || {};
        const forceTest = options.forceTest;
        const preserveCustomerView = options.preserveCustomerView !== false;
        try {
            const u = new URL(url, window.location.href);
            if (u.origin !== window.location.origin) return url;
            const sbOn = forceTest !== undefined ? forceTest : window.isSandboxMode();
            if (sbOn) {
                u.searchParams.set("test", "1");
                if (preserveCustomerView && window.isPureCustomerView() && !u.searchParams.has("view")) {
                    u.searchParams.set("view", "customer");
                }
            }
            return u.pathname + u.search + u.hash;
        } catch (e) {
            return url;
        }
    };

    window.toggleSandboxMode = function(enable) {
        const next = (typeof enable === "boolean") ? enable : !window.isSandboxMode();
        try {
            if (next) sessionStorage.setItem(SANDBOX_STORAGE_KEY, "1");
            else sessionStorage.removeItem(SANDBOX_STORAGE_KEY);
        } catch (e) {}
        const u = new URL(window.location.href);
        if (next) {
            u.searchParams.set("test", "1");
        } else {
            u.searchParams.delete("test");
            u.searchParams.delete("sandbox");
            u.searchParams.delete("view");
        }
        window.location.href = u.toString();
    };

    window.openCustomerSandboxExperience = function() {
        try { sessionStorage.setItem(SANDBOX_STORAGE_KEY, "1"); } catch (e) {}
        const path = window.location.pathname || "";
        if (path.endsWith("/index.html") || path.endsWith("/reservation_v2.html") || path === "/") {
            const u = new URL(window.location.href);
            u.searchParams.set("test", "1");
            u.searchParams.set("view", "customer");
            u.searchParams.delete("admin");
            window.location.href = u.toString();
        } else {
            window.location.href = "./reservation_v2.html?test=1&view=customer";
        }
    };

    window.exitCustomerSandboxView = function() {
        const u = new URL(window.location.href);
        u.searchParams.delete("view");
        if (window.isSandboxMode()) u.searchParams.set("test", "1");
        window.location.href = u.toString();
    };

    window.ensureSandboxSeed = function() {
        if (!window.isSandboxMode()) return Promise.resolve(false);
        if (window._sbSeedPromise) return window._sbSeedPromise;
        window._sbSeedPromise = (async function() {
            try {
                const checkRes = await fetch(RTDB_BASE + "/sandbox/_meta/seededAt.json");
                const seededAt = checkRes.ok ? await checkRes.json() : null;
                if (seededAt) return true;

                const keys = ["events", "products", "settings", "managers", "optionPolicies"];
                const fetched = await Promise.all(keys.map(function(k) {
                    return fetch(RTDB_BASE + "/" + k + ".json")
                        .then(function(r) { return r.ok ? r.json() : null; })
                        .catch(function() { return null; });
                }));
                const patchBody = { _meta: { seededAt: Date.now() } };
                keys.forEach(function(k, idx) {
                    if (fetched[idx] !== null && fetched[idx] !== undefined) {
                        patchBody[k] = fetched[idx];
                    }
                });
                await fetch(RTDB_BASE + "/sandbox.json", {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(patchBody)
                });
                return true;
            } catch (e) {
                console.warn("Sandbox seed warning:", e);
                return false;
            }
        })();
        return window._sbSeedPromise;
    };

    window.resetSandboxAll = async function(skipConfirm) {
        if (!skipConfirm) {
            const ok = confirm("🧹 테스트(Sandbox) 데이터를 모두 초기화할까요?\n\n- sandbox/ 예약·상담·보고서·임시초안만 0.5초 만에 비워집니다.\n- 실제 운영 DB와 고객 데이터에는 전혀 영향이 없습니다.");
            if (!ok) return false;
        }
        try {
            const res = await fetch(RTDB_BASE + "/sandbox.json", { method: "DELETE" });
            if (!res.ok) throw new Error("HTTP " + res.status);
            window._sbSeedPromise = null;
            try {
                const lsKeys = [];
                for (let i = 0; i < localStorage.length; i++) {
                    const k = localStorage.key(i);
                    if (k && (k.indexOf("haatz_chk_sandbox_") === 0 || k.indexOf("allzip_sandbox_") === 0)) {
                        lsKeys.push(k);
                    }
                }
                lsKeys.forEach(function(k) { localStorage.removeItem(k); });
            } catch (e) {}
            alert("🧹 테스트(Sandbox) 전체 초기화가 완료되었습니다!\n깨끗한 상태에서 다시 테스트를 시작합니다.");
            window.location.reload();
            return true;
        } catch (err) {
            alert("테스트 초기화 중 오류: " + (err && err.message ? err.message : err));
            return false;
        }
    };

    window.sbSimulateExternal = function(actionName, previewText) {
        const msg = "🧪 [테스트 모드 가상 시뮬레이션]\n"
            + "실제 [" + actionName + "]은(는) 안전하게 차단되었습니다.\n\n"
            + (previewText ? String(previewText) : "");
        alert(msg);
    };

    function mountSandboxBanner() {
        if (!window.isSandboxMode()) return;
        if (!document.body || document.getElementById("allzip-sandbox-banner")) return;

        const isCust = window.isPureCustomerView();
        const bar = document.createElement("div");
        bar.id = "allzip-sandbox-banner";
        bar.style.cssText = "position:sticky; top:0; left:0; right:0; z-index:2147483000; background:linear-gradient(90deg,#92400e,#b45309); color:#fff; border-bottom:2px solid #fbbf24; padding:8px 14px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px; font-family:'Pretendard',-apple-system,'Malgun Gothic',sans-serif; font-size:13px; box-shadow:0 4px 12px rgba(0,0,0,0.35);";

        const leftHtml = isCust
            ? '<div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;"><span style="background:#10b981; color:#052e16; font-weight:800; padding:2px 8px; border-radius:999px; font-size:11px;">👤 순수 고객 체험 중</span><span><strong>🧪 테스트 모드(Sandbox)</strong> — 실제 고객과 동일한 화면으로 테스트 중입니다 (실 DB·문자·시트 차단)</span></div>'
            : '<div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;"><span style="background:#fbbf24; color:#111827; font-weight:800; padding:2px 8px; border-radius:999px; font-size:11px;">🧪 SANDBOX ON</span><span><strong>테스트 모드 실행 중</strong> — <code>sandbox/</code> 격리 경로 사용 중 (실 DB·노션·문자·재고 차감 차단)</span></div>';

        const btnCss = "border:none; border-radius:6px; padding:5px 10px; font-size:12px; font-weight:800; cursor:pointer; white-space:nowrap;";
        const rightHtml = isCust
            ? `<div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                 <button type="button" onclick="window.exitCustomerSandboxView()" style="${btnCss} background:#1e293b; color:#f8fafc; border:1px solid #64748b;">👑 관리자 모드로 복귀</button>
                 <button type="button" onclick="window.resetSandboxAll()" style="${btnCss} background:#7f1d1d; color:#fecaca;">🧹 초기화</button>
                 <button type="button" onclick="window.toggleSandboxMode(false)" style="${btnCss} background:#f8fafc; color:#111827;">✖ 테스트 끄기</button>
               </div>`
            : `<div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                 <button type="button" onclick="window.openCustomerSandboxExperience()" style="${btnCss} background:#10b981; color:#052e16;">👤 순수 고객 동선 체험</button>
                 <button type="button" onclick="window.resetSandboxAll()" style="${btnCss} background:#7f1d1d; color:#fecaca;">🧹 테스트 전체 초기화</button>
                 <button type="button" onclick="window.toggleSandboxMode(false)" style="${btnCss} background:#f8fafc; color:#111827;">✖ 테스트 끄기</button>
               </div>`;

        bar.innerHTML = leftHtml + rightHtml;
        document.body.insertBefore(bar, document.body.firstChild);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", mountSandboxBanner);
    } else {
        mountSandboxBanner();
    }
})();
