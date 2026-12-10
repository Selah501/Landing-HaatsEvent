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

    groups.forEach(g => {
        navHTML += `<div style="display: flex; align-items: center; gap: 5px; flex-wrap: wrap; background: rgba(255,255,255,0.04); border: 1px solid #333; border-radius: 8px; padding: 4px 8px;">`;
        navHTML += `<span style="font-size: 11px; font-weight: 700; color: #9ca3af; margin-right: 4px; white-space: nowrap;">${g.label}</span>`;
        g.pages.forEach(p => {
            const isActive = activePageId === p.id;
            const bgColor = isActive ? p.color : '#2c2c2e';
            const textColor = isActive ? ((p.id === 'price_calculator' || p.id === 'always_on') ? '#000' : 'white') : '#d1d5db';
            const shadow = isActive ? 'box-shadow: 0 2px 6px rgba(0,0,0,0.35);' : '';
            navHTML += `<a href="${p.url}" style="text-decoration: none; padding: 5px 9px; border-radius: 6px; font-weight: 600; font-size: 12px; background-color: ${bgColor}; color: ${textColor}; transition: 0.2s; white-space: nowrap; ${shadow}">${p.name}</a>`;
        });
        navHTML += `</div>`;
    });

    navHTML += `</div>`;

    const dbStatusId = (activePageId === 'admin') ? 'db-status' : 'header-db-status';

    return `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; flex-wrap: wrap; gap: 12px; padding: 12px 18px; background-color: #1c1c1e; border-bottom: 1px solid #333; border-radius: 8px;">
            <div style="display: flex; align-items: center; gap: 14px;">
                <span id="${dbStatusId}" style="color:#10b981; font-weight:bold; font-size:13px; white-space:nowrap;">🟢 실시간 연동 중</span>
                <h1 style="margin:0; font-size: 19px; color: #fff; white-space:nowrap;">${pageTitle}</h1>
            </div>
            <div style="display: flex; align-items: center; gap: 12px; flex-wrap: wrap;">
                ${navHTML}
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
