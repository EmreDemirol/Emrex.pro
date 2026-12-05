(function () {
    const supportsHover = window.matchMedia('(hover: hover)').matches;
    const pageCache = new Map();
    let audioCtx = null;
    let navSeq = 0;

    function normalizePathname(pathname) {
        return pathname.replace(/\/index\.html$/i, '/');
    }

    function isSameRoute(urlA, urlB) {
        return (
            urlA.origin === urlB.origin &&
            normalizePathname(urlA.pathname) === normalizePathname(urlB.pathname) &&
            urlA.search === urlB.search
        );
    }

    function syncAudioState() {
        document.documentElement.dataset.audioState = audioCtx ? audioCtx.state : 'uninitialized';
    }

    function unlockAudio() {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) {
            return;
        }
        if (!audioCtx) {
            audioCtx = new AudioContextClass();
            audioCtx.addEventListener('statechange', syncAudioState);
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume().then(syncAudioState).catch(function (err) {
                console.warn('AudioContext resume failed:', err);
            });
        }
        syncAudioState();
    }

    function playHoverTone(freq) {
        if (!audioCtx || audioCtx.state !== 'running') {
            return;
        }

        const now = audioCtx.currentTime;
        const duration = 0.15;

        const masterGain = audioCtx.createGain();
        masterGain.gain.setValueAtTime(0.0001, now);
        masterGain.gain.linearRampToValueAtTime(0.045, now + 0.012);
        masterGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
        masterGain.connect(audioCtx.destination);

        // Temel sıcak harmonik ton
        const osc1 = audioCtx.createOscillator();
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(freq, now);
        osc1.connect(masterGain);

        // İnce metalik/altın üst harmonik
        const osc2 = audioCtx.createOscillator();
        const overtoneGain = audioCtx.createGain();
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(freq * 2.0, now);
        overtoneGain.gain.setValueAtTime(0.22, now);
        osc2.connect(overtoneGain);
        overtoneGain.connect(masterGain);

        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + duration + 0.01);
        osc2.stop(now + duration + 0.01);
    }

    function mountBrandHeader() {
        if (document.querySelector('.brand-logo')) {
            return;
        }

        const link = document.createElement('a');
        link.href = './';
        link.className = 'brand-logo';
        link.setAttribute('aria-label', 'EmreX.pro Ana Sayfa');

        const icon = document.createElement('img');
        icon.src = 'assets/ikon.webp';
        icon.alt = 'EmreX.pro';
        icon.className = 'brand-icon';

        const wordmark = document.createElement('span');
        wordmark.className = 'brand-wordmark';

        const emreSpan = document.createElement('span');
        emreSpan.className = 'silver-text';
        emreSpan.textContent = 'Emre';

        const xSpan = document.createElement('span');
        xSpan.className = 'gold-x';
        xSpan.textContent = 'X';

        const proSpan = document.createElement('span');
        proSpan.className = 'silver-text';
        proSpan.textContent = '.pro';

        wordmark.appendChild(emreSpan);
        wordmark.appendChild(xSpan);
        wordmark.appendChild(proSpan);

        link.appendChild(icon);
        link.appendChild(wordmark);

        document.body.prepend(link);
    }

    function syncDebugMode() {
        const params = new URLSearchParams(window.location.search);
        document.documentElement.classList.toggle('debug-mode', params.get('debug') === '1');
    }

    function initPalace() {
        const palaceSvg = document.getElementById('palaceSvg');
        if (!palaceSvg || palaceSvg.dataset.initialized === '1') {
            return;
        }
        palaceSvg.dataset.initialized = '1';

        const wings = palaceSvg.querySelectorAll('.wing-link');
        wings.forEach(function (wing) {
            wing.addEventListener('mouseenter', function () {
                if (supportsHover) {
                    palaceSvg.classList.add('is-dimmed');
                    const freq = parseFloat(wing.dataset.freq);
                    if (!Number.isNaN(freq)) {
                        playHoverTone(freq);
                    }
                }
            });

            wing.addEventListener('mouseleave', function () {
                if (supportsHover) {
                    palaceSvg.classList.remove('is-dimmed');
                }
            });
        });
    }

    async function navigateTo(targetHref, options) {
        const shouldPush = options && options.pushState !== false;
        const seq = ++navSeq;
        const targetUrl = new URL(targetHref, window.location.href);
        const cacheKey = normalizePathname(targetUrl.pathname);

        try {
            let html = pageCache.get(cacheKey);
            if (typeof html !== 'string') {
                const response = await fetch(targetUrl.href, { credentials: 'same-origin' });
                if (!response.ok) {
                    throw new Error('HTTP ' + response.status);
                }
                html = await response.text();
                pageCache.set(cacheKey, html);
            }

            if (seq !== navSeq) {
                return;
            }

            const parser = new DOMParser();
            const nextDoc = parser.parseFromString(html, 'text/html');
            const nextMain = nextDoc.getElementById('app-main');
            const currentMain = document.getElementById('app-main');

            if (!nextMain || !currentMain) {
                window.location.href = targetUrl.href;
                return;
            }

            const importedMain = document.importNode(nextMain, true);
            currentMain.replaceWith(importedMain);

            if (nextDoc.title) {
                document.title = nextDoc.title;
            }

            if (shouldPush) {
                window.history.pushState({ url: targetUrl.href }, '', targetUrl.href);
            }

            syncDebugMode();
            initPalace();
        } catch (err) {
            console.error('SPA navigation failed, falling back to full load:', err);
            window.location.href = targetUrl.href;
        }
    }

    function handleLinkClick(event) {
        if (
            event.defaultPrevented ||
            event.button !== 0 ||
            event.ctrlKey ||
            event.metaKey ||
            event.shiftKey ||
            event.altKey
        ) {
            return;
        }

        const link = event.target && event.target.closest ? event.target.closest('a[href]') : null;
        if (!link) {
            return;
        }

        const targetAttr = link.getAttribute('target');
        if ((targetAttr && targetAttr !== '_self') || link.hasAttribute('download')) {
            return;
        }

        const attrHref = link.getAttribute('href');
        if (!attrHref || attrHref.startsWith('#') || attrHref.startsWith('mailto:') || attrHref.startsWith('tel:')) {
            return;
        }

        const targetUrl = new URL(attrHref, window.location.href);
        if (targetUrl.origin !== window.location.origin) {
            return;
        }

        // Aynı sayfa içi hash değişikliğinde SPA geçişi yapma
        if (
            targetUrl.pathname === window.location.pathname &&
            targetUrl.search === window.location.search &&
            targetUrl.hash
        ) {
            return;
        }

        event.preventDefault();

        // KRİTİK: AudioContext kilidini fetch öncesinde senkron user-gesture içinde aç
        unlockAudio();

        const currentUrl = new URL(window.location.href);
        if (isSameRoute(targetUrl, currentUrl)) {
            return;
        }

        navigateTo(targetUrl.href, { pushState: true });
    }

    function bootstrap() {
        pageCache.set(normalizePathname(window.location.pathname), document.documentElement.outerHTML);
        mountBrandHeader();
        syncDebugMode();
        initPalace();

        window.addEventListener('pointerdown', unlockAudio, { passive: true });
        window.addEventListener('keydown', unlockAudio, { passive: true });
        document.addEventListener('click', handleLinkClick);
        window.addEventListener('popstate', function () {
            navigateTo(window.location.href, { pushState: false });
        });
    }

    // Salt-okunur teşhis yardımcısı
    window.__emrexApp = {
        getAudioState: function () {
            return audioCtx ? audioCtx.state : 'uninitialized';
        }
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
    } else {
        bootstrap();
    }
})();
