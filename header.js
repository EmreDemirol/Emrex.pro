(function () {
    "use strict";

    if (window.__emrexAppBootstrapped) {
        return;
    }
    window.__emrexAppBootstrapped = true;

    const pageCache = new Map();
    let navSeq = 0;
    let touchNavTimer = null;
    let lastTouchWing = null;
    let lastTouchSoundAt = 0;

    function normalizePathname(pathname) {
        return pathname.replace(/\/index\.html$/i, "/");
    }

    function isSameRoute(urlA, urlB) {
        return (
            urlA.origin === urlB.origin &&
            normalizePathname(urlA.pathname) === normalizePathname(urlB.pathname) &&
            urlA.search === urlB.search
        );
    }

    function canHoverWithMouse() {
        return window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    }

    function mountSharedChrome() {
        let headerBar = document.querySelector(".site-header");
        if (!headerBar) {
            headerBar = document.createElement("header");
            headerBar.className = "site-header";
            document.body.prepend(headerBar);
        }

        // 1. Sol Üst Marka Bileşeni ([İkon Link] + EmreX.pro Metni)
        if (!headerBar.querySelector(".brand-logo")) {
            const wrapper = document.createElement("div");
            wrapper.className = "brand-logo";

            const iconLink = document.createElement("a");
            iconLink.href = "./";
            iconLink.className = "brand-icon-link";
            iconLink.setAttribute("aria-label", "EmreX.pro Ana Sayfa");

            const icon = document.createElement("img");
            icon.src = "assets/emre-ikon.webp";
            icon.alt = "EmreX.pro";
            icon.className = "brand-icon";
            icon.width = 133;
            icon.height = 192;
            icon.decoding = "async";
            icon.setAttribute("fetchpriority", "high");
            icon.setAttribute("draggable", "false");
            iconLink.appendChild(icon);

            const wordmark = document.createElement("span");
            wordmark.className = "brand-wordmark";
            wordmark.setAttribute("role", "img");
            wordmark.setAttribute("aria-label", "EmreX.pro");

            const glyphs = [
                { src: "assets/e.png", className: "brand-glyph brand-glyph--major brand-glyph--e-first" },
                { src: "assets/m.png", className: "brand-glyph brand-glyph--mid brand-glyph--m" },
                { src: "assets/r.png", className: "brand-glyph brand-glyph--mid brand-glyph--r" },
                { src: "assets/e.png", className: "brand-glyph brand-glyph--mid brand-glyph--e-second" },
                { src: "assets/x.png", className: "brand-glyph brand-glyph--major brand-glyph--x" },
                { src: "assets/nokta.png", className: "brand-glyph brand-glyph--dot" },
                { src: "assets/p.png", className: "brand-glyph brand-glyph--pro brand-glyph--p" },
                { src: "assets/r.png", className: "brand-glyph brand-glyph--pro brand-glyph--r-pro" },
                { src: "assets/o.png", className: "brand-glyph brand-glyph--pro brand-glyph--o" }
            ];

            glyphs.forEach(function (item) {
                const glyphImg = document.createElement("img");
                glyphImg.src = item.src;
                glyphImg.alt = "";
                glyphImg.className = item.className;
                glyphImg.setAttribute("draggable", "false");
                glyphImg.decoding = "async";
                wordmark.appendChild(glyphImg);
            });

            wrapper.appendChild(iconLink);
            wrapper.appendChild(wordmark);
            headerBar.appendChild(wrapper);
        }

        // 2. Sağ Üst AYARLAR Bağlantısı (SPA Uyumlu, i18n Hazır)
        if (!headerBar.querySelector(".header-settings-btn")) {
            const settingsLink = document.createElement("a");
            settingsLink.href = "ayarlar.html";
            settingsLink.className = "header-settings-btn";
            settingsLink.setAttribute("aria-label", "Ayarlar");

            settingsLink.innerHTML =
                '<svg class="header-settings-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
                    '<circle cx="12" cy="12" r="3"></circle>' +
                    '<path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path>' +
                '</svg>' +
                '<span data-i18n="nav.settings">AYARLAR</span>';

            headerBar.appendChild(settingsLink);
        }
    }

    function syncActiveHeaderState() {
        const settingsLink = document.querySelector(".header-settings-btn");
        if (!settingsLink) return;
        const path = normalizePathname(window.location.pathname);
        const isSettingsArea = /\/(ayarlar|ses-modu)\.html$/i.test(path);
        settingsLink.classList.toggle("is-active", isSettingsArea);
    }

    function syncDebugMode() {
        const params = new URLSearchParams(window.location.search);
        document.documentElement.classList.toggle("debug-mode", params.get("debug") === "1");
    }

    function resetPalaceLighting() {
        if (touchNavTimer) {
            clearTimeout(touchNavTimer);
            touchNavTimer = null;
        }
        lastTouchWing = null;
        const lockWrap = document.getElementById("palaceAspectLock");
        const palaceSvg = document.getElementById("palaceSvg");
        if (lockWrap) {
            lockWrap.classList.remove("is-dimmed");
            lockWrap.dataset.litWing = "";
        }
        if (palaceSvg) {
            palaceSvg.classList.remove("is-dimmed");
        }
    }

    function setPalaceWingLit(wingIndex, active) {
        const lockWrap = document.getElementById("palaceAspectLock");
        const palaceSvg = document.getElementById("palaceSvg");
        if (!lockWrap || !palaceSvg) return;
        lockWrap.classList.toggle("is-dimmed", active);
        palaceSvg.classList.toggle("is-dimmed", active);
        lockWrap.dataset.litWing = active ? String(wingIndex) : "";
    }

    function initPalace() {
        const palaceSvg = document.getElementById("palaceSvg");
        if (!palaceSvg) {
            return;
        }
        resetPalaceLighting();

        if (palaceSvg.dataset.initialized === "1") {
            return;
        }
        palaceSvg.dataset.initialized = "1";

        const triggerTouchHighlight = function (wingIndex, e) {
            lastTouchWing = wingIndex;
            setPalaceWingLit(wingIndex, true);
            if (window.EmreXSound) {
                window.EmreXSound.unlockFromGesture(e);
                window.EmreXSound.playLayer1Wing(wingIndex, true);
                lastTouchSoundAt = Date.now();
            }
        };

        const wings = palaceSvg.querySelectorAll(".wing-link");
        wings.forEach(function (wing) {
            const wingIndex = parseInt(wing.dataset.wing || "0", 10);

            wing.addEventListener("pointerenter", function (e) {
                if (e.pointerType === "touch" || !canHoverWithMouse()) {
                    return;
                }
                setPalaceWingLit(wingIndex, true);
                if (window.EmreXSound) {
                    window.EmreXSound.playLayer1Wing(wingIndex, false);
                }
            });

            wing.addEventListener("pointerleave", function (e) {
                if (e.pointerType === "touch" || !canHoverWithMouse()) {
                    return;
                }
                setPalaceWingLit(wingIndex, false);
            });

            wing.addEventListener("pointerdown", function (e) {
                if (e.pointerType !== "touch" && e.pointerType !== "pen" && canHoverWithMouse()) {
                    return;
                }
                triggerTouchHighlight(wingIndex, e);
            });

            if (!window.PointerEvent) {
                wing.addEventListener("touchstart", function (e) {
                    triggerTouchHighlight(wingIndex, e);
                }, { passive: true });
            }

            wing.addEventListener("pointercancel", function () {
                if (!touchNavTimer) {
                    resetPalaceLighting();
                }
            });
        });
    }

    function mountActiveView() {
        syncDebugMode();
        syncActiveHeaderState();
        initPalace();
        if (window.EmreXSound) {
            if (document.getElementById("smPageRoot")) {
                window.EmreXSound.mountSoundModePage();
            } else {
                window.EmreXSound.unmountSoundModePage();
            }
        }
    }

    async function navigateTo(targetHref, options) {
        resetPalaceLighting();
        const shouldPush = options && options.pushState !== false;
        const seq = ++navSeq;
        const targetUrl = new URL(targetHref, window.location.href);
        const cacheKey = normalizePathname(targetUrl.pathname);

        try {
            let html = pageCache.get(cacheKey);
            if (typeof html !== "string") {
                const response = await fetch(targetUrl.href, { credentials: "same-origin" });
                if (!response.ok) {
                    throw new Error("HTTP " + response.status);
                }
                html = await response.text();
                pageCache.set(cacheKey, html);
            }

            if (seq !== navSeq) {
                return;
            }

            const parser = new DOMParser();
            const nextDoc = parser.parseFromString(html, "text/html");
            const nextMain = nextDoc.getElementById("app-main");
            const currentMain = document.getElementById("app-main");

            if (!nextMain || !currentMain) {
                window.location.href = targetUrl.href;
                return;
            }

            // Mevcut sayfa ses-modu.html ise rAF döngüsünü ve dinleyicileri DOM değişmeden önce sıfırla
            if (window.EmreXSound) {
                window.EmreXSound.unmountSoundModePage();
            }

            const importedMain = document.importNode(nextMain, true);
            currentMain.replaceWith(importedMain);

            if (nextDoc.title) {
                document.title = nextDoc.title;
            }

            if (shouldPush) {
                window.history.pushState({ url: targetUrl.href }, "", targetUrl.href);
            }

            window.scrollTo(0, 0);
            mountActiveView();
        } catch (err) {
            console.error("SPA navigation failed, falling back to full load:", err);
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

        const link = event.target && event.target.closest ? event.target.closest("a[href]") : null;
        if (!link) {
            return;
        }

        const targetAttr = link.getAttribute("target");
        if ((targetAttr && targetAttr !== "_self") || link.hasAttribute("download")) {
            return;
        }

        const attrHref = link.getAttribute("href");
        if (!attrHref || attrHref.startsWith("#") || attrHref.startsWith("mailto:") || attrHref.startsWith("tel:")) {
            return;
        }

        const targetUrl = new URL(attrHref, window.location.href);
        if (targetUrl.origin !== window.location.origin) {
            return;
        }

        if (
            targetUrl.pathname === window.location.pathname &&
            targetUrl.search === window.location.search &&
            targetUrl.hash
        ) {
            return;
        }

        event.preventDefault();

        const isWingLink = link.classList.contains("wing-link");
        const wingIndex = isWingLink ? parseInt(link.dataset.wing || "0", 10) : -1;
        const isTouchHighlight = isWingLink && (lastTouchWing === wingIndex || !canHoverWithMouse());

        // KRİTİK: Tekil AudioContext kilidini fetch öncesinde senkron user-gesture içinde aç
        // ve tıklama anında saray kanadı ise Katman 1 sesini gecikmesiz çal (pointerdown'da çalındıysa tekrar etme)
        if (window.EmreXSound) {
            window.EmreXSound.unlockFromGesture(event);
            if (isWingLink && (!isTouchHighlight || (Date.now() - lastTouchSoundAt) > 400)) {
                window.EmreXSound.playLayer1Wing(wingIndex, true);
            }
        }

        const currentUrl = new URL(window.location.href);
        if (isSameRoute(targetUrl, currentUrl)) {
            resetPalaceLighting();
            return;
        }

        if (isTouchHighlight) {
            if (touchNavTimer) {
                clearTimeout(touchNavTimer);
            }
            setPalaceWingLit(wingIndex, true);
            touchNavTimer = setTimeout(function () {
                touchNavTimer = null;
                resetPalaceLighting();
                navigateTo(targetUrl.href, { pushState: true });
            }, 220);
            return;
        }

        resetPalaceLighting();
        navigateTo(targetUrl.href, { pushState: true });
    }

    function registerServiceWorker() {
        if ("serviceWorker" in navigator) {
            navigator.serviceWorker.register("/sw.js").catch(function (err) {
                console.error("Service Worker registration failed:", err);
            });
        }
    }

    function bootstrap() {
        // İlk yüklenen sayfanın temiz HTML şablonunu mount öncesi önbelleğe al
        pageCache.set(normalizePathname(window.location.pathname), document.documentElement.outerHTML);
        mountSharedChrome();
        mountActiveView();
        registerServiceWorker();

        document.addEventListener("click", handleLinkClick);
        window.addEventListener("pageshow", resetPalaceLighting);
        window.addEventListener("popstate", function () {
            resetPalaceLighting();
            navigateTo(window.location.href, { pushState: false });
        });
    }

    window.__emrexApp = {
        getAudioState: function () {
            return window.EmreXSound ? window.EmreXSound.getAudioState() : "uninitialized";
        }
    };

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", bootstrap, { once: true });
    } else {
        bootstrap();
    }
})();
