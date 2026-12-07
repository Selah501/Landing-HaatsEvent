/**
 * 하츠 충남대리점 공통 폰 주소록(.vcf) 표준화 및 중복 저장 방지 모듈
 * - 동·호수 유무에 따른 표준 이름 생성 ([동-호수] [아파트명(6자)][지역] / [상담] [아파트명(6자)][지역])
 * - RTDB `phone_contacts_saved/{digits}` 이력 추적으로 스마트폰 중복 연락처 생성 방지
 */
(function (global) {
    'use strict';

    global.phoneSavedMap = global.phoneSavedMap || {};
    let _fbAdapter = null;
    let _onMapUpdateCallbacks = [];

    function getAdapter() {
        if (_fbAdapter) return _fbAdapter;
        if (global.firebaseDb && global.firebaseRef && global.firebaseGet && global.firebaseSet) {
            return {
                db: global.firebaseDb,
                ref: global.firebaseRef,
                get: global.firebaseGet,
                set: global.firebaseSet,
                onValue: global.firebaseOnValue || null
            };
        }
        return null;
    }

    global.registerContactSyncFirebase = function (adapter) {
        _fbAdapter = adapter;
        if (adapter && adapter.db && adapter.ref && adapter.onValue) {
            try {
                adapter.onValue(adapter.ref(adapter.db, 'phone_contacts_saved'), (snap) => {
                    global.phoneSavedMap = snap.val() || {};
                    _onMapUpdateCallbacks.forEach(cb => {
                        try { cb(global.phoneSavedMap); } catch (e) { console.error(e); }
                    });
                });
            } catch (e) {
                console.warn('phone_contacts_saved listener init failed:', e);
            }
        }
    };

    global.onPhoneSavedMapUpdated = function (cb) {
        if (typeof cb === 'function') {
            _onMapUpdateCallbacks.push(cb);
        }
    };

    global.normalizePhoneDigits = function (rawPhone) {
        return String(rawPhone || '').replace(/\D/g, '');
    };

    global.isValidMobilePhone = function (rawPhone) {
        const digits = global.normalizePhoneDigits(rawPhone);
        return /^01[016789]\d{7,8}$/.test(digits) && !/^0100000/.test(digits) && digits !== '01020082993';
    };

    global.formatPhoneContactLabel = function (rawApt, options) {
        const opts = options || {};
        const isConsult = Boolean(opts.isConsult);
        const s = String(rawApt || '').trim();

        let region = '';
        const regMatch = s.match(/\[([^\]]+)\]/);
        if (regMatch) {
            region = `[${regMatch[1].trim()}]`;
        } else if (opts.regionHint) {
            region = `[${String(opts.regionHint).trim()}]`;
        }

        let unit = '';
        const unitMatch = s.match(/(\d{2,4})\s*(?:동|-)\s*(\d{2,4})\s*호?/);
        if (unitMatch) {
            unit = `${Number(unitMatch[1])}-${Number(unitMatch[2])}`;
        }

        const rawWords = s
            .replace(/\[[^\]]*\]/g, ' ')
            .replace(/\d{2,4}\s*(?:동|-)\s*\d{2,4}\s*호?/g, ' ')
            .replace(/(추석세일|겨울감성|핫써머|핫썸머|기름받이|배송|문의|시공|기타\(추정:|추정:|아파트\))/g, ' ')
            .replace(/[()]/g, ' ')
            .split(/\s+/)
            .map(w => w.trim())
            .filter(Boolean);

        const uniqueWords = [];
        for (const w of rawWords) {
            const dup = uniqueWords.some(u => u === w || u.includes(w) || w.includes(u));
            if (!dup) {
                uniqueWords.push(w);
            } else {
                const idx = uniqueWords.findIndex(u => w.includes(u) && w.length > u.length);
                if (idx !== -1) uniqueWords[idx] = w;
            }
        }

        let aptClean = uniqueWords.join('').trim();
        if (aptClean.length > 6) {
            aptClean = aptClean.slice(0, 6);
        }

        const baseName = [unit, aptClean].filter(Boolean).join(' ').trim();
        const labeledBase = (baseName || (isConsult ? '고객' : (s || '고객'))) + (region || '');

        // 상담 고객은 동·호수 유무와 무관하게 [상담] 머리말을 붙여 수신 시 즉시 구분 (시공 전환 시 [상담] 제거)
        if (isConsult && !labeledBase.startsWith('[상담]')) {
            return `[상담] ${labeledBase}`;
        }
        return labeledBase;
    };

    global.getPhoneSavedInfo = function (rawPhone) {
        const digits = global.normalizePhoneDigits(rawPhone);
        if (!digits) return null;
        return (global.phoneSavedMap && global.phoneSavedMap[digits]) || null;
    };

    global.getPhoneSavedBadgeHtml = function (rawPhone) {
        const info = global.getPhoneSavedInfo(rawPhone);
        if (!info || !info.label) return '';
        const safeLabel = String(info.label).replace(/</g, '&lt;').replace(/>/g, '&gt;');
        return `<span title="폰 주소록 저장 이력 (${safeLabel})" style="display:inline-block; background:#ecfdf5; color:#047857; border:1px solid #a7f3d0; padding:2px 6px; border-radius:4px; font-size:11px; font-weight:bold; margin-left:4px;">📱 저장됨: ${safeLabel}</span>`;
    };

    function downloadVcfFile(contactLabel, digits, rawApt, items, notes) {
        const noteParts = [];
        if (rawApt) noteParts.push(`원본주소: ${rawApt}`);
        if (items) noteParts.push(`신청상품: ${items}`);
        if (notes) noteParts.push(`메모: ${String(notes).replace(/\r?\n/g, ' ')}`);

        const vcard = [
            'BEGIN:VCARD',
            'VERSION:3.0',
            `FN:${contactLabel}`,
            `TEL;TYPE=CELL:${digits}`,
            `NOTE:${noteParts.join(' / ')}`,
            'END:VCARD'
        ].join('\r\n');

        const blob = new Blob([vcard], { type: 'text/vcard;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.setAttribute('download', `${contactLabel}.vcf`);
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    async function copyTextToClipboard(text) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(text);
            return true;
        }
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        return ok;
    }

    async function recordPhoneSaved(digits, contactLabel, rawApt, sourceLabel) {
        const entry = {
            label: contactLabel,
            rawApt: rawApt || '',
            source: sourceLabel || '',
            updatedAt: Date.now()
        };
        global.phoneSavedMap[digits] = entry;
        const adapter = getAdapter();
        if (adapter && adapter.db && adapter.ref && adapter.set) {
            try {
                await adapter.set(adapter.ref(adapter.db, `phone_contacts_saved/${digits}`), entry);
            } catch (e) {
                console.warn('Failed to record phone_contacts_saved:', e);
            }
        }
        _onMapUpdateCallbacks.forEach(cb => {
            try { cb(global.phoneSavedMap); } catch (e) { /* ignore */ }
        });
    }

    global.savePhoneContactSmart = async function (params) {
        const p = params || {};
        const rawPhone = p.phone || '';
        const digits = global.normalizePhoneDigits(rawPhone);
        if (!global.isValidMobilePhone(digits)) {
            const msg = `⚠️ 연락처(${rawPhone || '없음'})가 비정상 또는 누락 상태입니다.\n먼저 올바른 010 번호를 입력·확인한 뒤 저장하세요!`;
            if (typeof global.Swal !== 'undefined') {
                await global.Swal.fire({ icon: 'warning', title: '연락처 확인 필요', text: msg });
            } else {
                alert(msg);
            }
            return { saved: false, reason: 'invalid_phone' };
        }

        const rawApt = String(p.rawApt || '').trim();
        const contactLabel = global.formatPhoneContactLabel(rawApt, {
            isConsult: Boolean(p.isConsult),
            regionHint: p.regionHint || ''
        });

        let existing = global.getPhoneSavedInfo(digits);
        if (!existing) {
            const adapter = getAdapter();
            if (adapter && adapter.db && adapter.ref && adapter.get) {
                try {
                    const snap = await adapter.get(adapter.ref(adapter.db, `phone_contacts_saved/${digits}`));
                    if (snap && snap.exists && snap.exists()) {
                        existing = snap.val();
                        global.phoneSavedMap[digits] = existing;
                    } else if (snap && snap.val && snap.val()) {
                        existing = snap.val();
                        global.phoneSavedMap[digits] = existing;
                    }
                } catch (e) { /* ignore */ }
            }
        }

        if (existing && existing.label) {
            const savedDate = existing.updatedAt ? new Date(existing.updatedAt).toLocaleDateString('ko-KR') : '이전';
            if (typeof global.Swal !== 'undefined') {
                const res = await global.Swal.fire({
                    icon: 'info',
                    title: '📱 이미 폰에 저장된 번호입니다',
                    html: `
                        <div style="text-align:left; font-size:13px; line-height:1.6;">
                            <div style="background:#f8fafc; padding:10px; border-radius:6px; border:1px solid #e2e8f0; margin-bottom:10px;">
                                <div><b>기존 저장 이름:</b> <span style="color:#0f766e;">${existing.label}</span> (${savedDate})</div>
                                <div><b>새 표준 이름:</b> <span style="color:#2563eb;">${contactLabel}</span></div>
                            </div>
                            <div style="color:#b45309; font-size:12px;">
                                ⚠️ 스마트폰은 같은 번호라도 <code>.vcf</code>를 다시 저장하면 연락처가 <b>2개(중복)</b>로 생성됩니다.<br>
                                기존 연락처 이름만 바꾸려면 <b>[📋 이름만 복사]</b>를 누르세요.
                            </div>
                        </div>
                    `,
                    showCancelButton: true,
                    showDenyButton: true,
                    confirmButtonText: '📋 표준이름만 복사',
                    denyButtonText: '📥 그래도 .vcf 저장',
                    cancelButtonText: '닫기',
                    confirmButtonColor: '#2563eb',
                    denyButtonColor: '#7c3aed'
                });

                if (res.isConfirmed) {
                    await copyTextToClipboard(contactLabel);
                    await recordPhoneSaved(digits, contactLabel, rawApt, p.sourceLabel || '이름복사');
                    await global.Swal.fire({
                        icon: 'success',
                        title: '표준이름 복사 완료!',
                        text: `'${contactLabel}' 이(가) 복사되었습니다. 폰 연락처에서 기존 이름만 수정해 주세요.`,
                        timer: 2200,
                        showConfirmButton: false
                    });
                    return { saved: true, mode: 'copied', label: contactLabel };
                } else if (res.isDenied) {
                    downloadVcfFile(contactLabel, digits, rawApt, p.items, p.notes);
                    await recordPhoneSaved(digits, contactLabel, rawApt, p.sourceLabel || '중복저장');
                    return { saved: true, mode: 'vcf', label: contactLabel };
                }
                return { saved: false, reason: 'cancelled' };
            } else {
                const ok = confirm(
                    `📱 이미 폰에 저장된 번호입니다.\n` +
                    `- 기존 저장: ${existing.label} (${savedDate})\n` +
                    `- 새 표준명: ${contactLabel}\n\n` +
                    `⚠️ .vcf를 다시 저장하면 폰에 연락처가 중복 생성됩니다.\n` +
                    `[확인] = 표준이름만 복사 / [취소] = .vcf 다운로드 취소`
                );
                if (ok) {
                    await copyTextToClipboard(contactLabel);
                    await recordPhoneSaved(digits, contactLabel, rawApt, p.sourceLabel || '이름복사');
                    alert(`✅ '${contactLabel}' 복사 완료! 폰 연락처에서 이름만 수정하세요.`);
                    return { saved: true, mode: 'copied', label: contactLabel };
                }
                return { saved: false, reason: 'cancelled' };
            }
        }

        // 최초 저장: 바로 .vcf 다운로드 + DB 이력 기록
        downloadVcfFile(contactLabel, digits, rawApt, p.items, p.notes);
        await recordPhoneSaved(digits, contactLabel, rawApt, p.sourceLabel || '최초저장');
        if (typeof global.Swal !== 'undefined') {
            global.Swal.fire({
                icon: 'success',
                title: '폰 주소록 파일 저장 완료',
                text: `저장 이름: ${contactLabel}`,
                timer: 1800,
                showConfirmButton: false
            });
        }
        return { saved: true, mode: 'vcf', label: contactLabel };
    };
})(window);
