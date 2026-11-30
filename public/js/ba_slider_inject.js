(function () {
    const scriptEl = document.currentScript;
    const productId = scriptEl && scriptEl.getAttribute('data-product-id');
    if (!productId) return;

    const SUPABASE_URL = 'https://belchthacupzpgxevecx.supabase.co';
    const SUPABASE_ANON_KEY = 'sb_publishable_weMvIv-69PgtXwzGlgweLg_NEJfOACN';

    function injectStyles() {
        if (document.getElementById('ba-inject-styles')) return;
        const style = document.createElement('style');
        style.id = 'ba-inject-styles';
        style.textContent = `
            .ba-inject-section {
                background: #1a1a1d;
                border: 1px solid #333;
                border-radius: 12px;
                padding: 18px 16px;
                margin: 20px 0;
                color: #f4f4f5;
            }
            .ba-inject-section .dp-c-main {
                font-size: 18px;
                font-weight: 800;
                color: #c9ff00;
                margin: 0 0 4px 0;
            }
            .ba-inject-section .dp-c-hook {
                font-size: 13px;
                color: #a1a1aa;
                margin: 0 0 14px 0;
            }
            .ba-inject-section .dp-slide-block {
                margin-bottom: 16px;
            }
            .ba-inject-section .dp-slide-block:last-child {
                margin-bottom: 0;
            }
            .ba-inject-section .dp-slide-label {
                font-size: 13px;
                font-weight: 700;
                color: #e4e4e7;
                margin-bottom: 8px;
            }
            .ba-inject-section .ba-wrap {
                position: relative;
                width: 100%;
                aspect-ratio: 4 / 3;
                overflow: hidden;
                border-radius: 10px;
                border: 1px solid #3f3f46;
                user-select: none;
                -webkit-user-select: none;
                background: #09090b;
                touch-action: pan-y;
                cursor: ew-resize;
            }
            .ba-inject-section .ba-layer {
                position: absolute;
                inset: 0;
                overflow: hidden;
                background: #09090b;
            }
            .ba-inject-section .ba-wrap img {
                position: absolute;
                top: 50%;
                left: 50%;
                width: 100%;
                height: 100%;
                pointer-events: none;
                transform-origin: center center;
            }
            .ba-inject-section .ba-handle {
                position: absolute;
                top: 0;
                bottom: 0;
                width: 3px;
                background: #ffffff;
                box-shadow: 0 0 8px rgba(0, 0, 0, 0.75);
                z-index: 6;
                pointer-events: none;
            }
            .ba-inject-section .ba-knob {
                position: absolute;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                width: 36px;
                height: 36px;
                border-radius: 50%;
                background: #2563eb;
                color: #ffffff;
                border: 2px solid #ffffff;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 14px;
                font-weight: 800;
                box-shadow: 0 2px 8px rgba(0, 0, 0, 0.45);
            }
            .ba-inject-section .ba-tag {
                position: absolute;
                top: 10px;
                padding: 4px 10px;
                border-radius: 6px;
                font-size: 11px;
                font-weight: 800;
                letter-spacing: 0.5px;
                color: #ffffff;
                z-index: 5;
                pointer-events: none;
            }
            .ba-inject-section .ba-tag-b { left: 10px; background: rgba(245, 158, 11, 0.92); }
            .ba-inject-section .ba-tag-a { right: 10px; background: rgba(37, 99, 235, 0.92); }
            .ba-inject-section .ba-hint {
                text-align: center;
                font-size: 12px;
                color: #a1a1aa;
                margin-top: 8px;
            }
        `;
        document.head.appendChild(style);
    }

    function initBaSliders(root) {
        const wraps = root.querySelectorAll('.ba-wrap');
        wraps.forEach((wrap) => {
            const beforeClip = wrap.querySelector('.ba-before');
            const afterClip = wrap.querySelector('.ba-after');
            const handle = wrap.querySelector('.ba-handle');
            if (!beforeClip || !afterClip || !handle) return;

            let dragging = false;
            const move = (clientX) => {
                const r = wrap.getBoundingClientRect();
                if (!r.width) return;
                let pct = ((clientX - r.left) / r.width) * 100;
                pct = Math.max(0, Math.min(100, pct));
                beforeClip.style.clipPath = `inset(0 ${100 - pct}% 0 0)`;
                afterClip.style.clipPath = `inset(0 0 0 ${pct}%)`;
                handle.style.left = pct + '%';
            };

            wrap.addEventListener('mousedown', (e) => {
                dragging = true;
                move(e.clientX);
            });
            window.addEventListener('mousemove', (e) => {
                if (dragging) move(e.clientX);
            });
            window.addEventListener('mouseup', () => {
                dragging = false;
            });

            wrap.addEventListener('touchstart', (e) => {
                if (!e.touches || !e.touches.length) return;
                dragging = true;
                move(e.touches[0].clientX);
            }, { passive: true });
            window.addEventListener('touchmove', (e) => {
                if (dragging && e.touches && e.touches.length) {
                    move(e.touches[0].clientX);
                }
            }, { passive: true });
            window.addEventListener('touchend', () => {
                dragging = false;
            });
        });
    }

    async function loadAndInject() {
        try {
            const url = `${SUPABASE_URL}/rest/v1/products?select=detail_pages&id=eq.${encodeURIComponent(productId)}`;
            const res = await fetch(url, {
                headers: {
                    apikey: SUPABASE_ANON_KEY,
                    Authorization: `Bearer ${SUPABASE_ANON_KEY}`
                }
            });
            if (!res.ok) return;
            const rows = await res.json();
            if (!rows || !rows.length || !Array.isArray(rows[0].detail_pages) || !rows[0].detail_pages.length) return;

            const firstPage = rows[0].detail_pages[0];
            const html = typeof firstPage === 'string' ? firstPage : (firstPage && firstPage.html) || '';
            if (!html.trim()) return;

            const parser = document.createElement('div');
            parser.innerHTML = html;
            const cCard = parser.querySelector('.dp-sec-c, .dp-c-card');
            if (!cCard || !cCard.querySelector('.ba-wrap')) return;

            cCard.querySelectorAll('img').forEach((img) => {
                const src = img.getAttribute('src') || '';
                if (src.startsWith('./images/')) {
                    img.setAttribute('src', '../' + src.slice(2));
                } else if (src.startsWith('images/')) {
                    img.setAttribute('src', '../' + src);
                }
            });

            injectStyles();

            const wrapper = document.createElement('div');
            wrapper.className = 'ba-inject-section';
            wrapper.innerHTML = cCard.innerHTML;

            const container = document.querySelector('.container, .detail-content, .content') || document.body;
            const installH = Array.from(container.querySelectorAll('h2, h3')).find(h => (h.textContent || '').includes('카드 무이자'));
            if (installH && installH.parentElement && installH.parentElement.parentNode) {
                installH.parentElement.parentNode.insertBefore(wrapper, installH.parentElement);
            } else {
                const anchor = container.querySelector('.bottom-fixed-buttons');
                if (anchor) {
                    container.insertBefore(wrapper, anchor);
                } else {
                    container.appendChild(wrapper);
                }
            }

            initBaSliders(wrapper);
        } catch (err) {
            console.warn('[ba_slider_inject] skipped:', err);
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', loadAndInject);
    } else {
        loadAndInject();
    }
})();
