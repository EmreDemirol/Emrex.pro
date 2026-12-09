const CACHE_NAME = 'emrex-pro-v4';

const CORE_ASSETS = [
    '/',
    '/index.html',
    '/algoritmik-finans.html',
    '/ayarlar.html',
    '/otomasyon.html',
    '/ses-modu.html',
    '/ustel-buyume.html',
    '/shared.css',
    '/sound-mode.js',
    '/header.js',
    '/manifest.webmanifest',
    '/favicon.ico?v=emre1',
    '/favicon.jpg?v=emre1',
    '/favicon.png?v=emre1',
    '/favicon.svg?v=emre1',
    '/icon-512.png?v=emre1',
    '/assets/ana-sayfa.webp',
    '/assets/emre-ikon.webp',
    '/assets/ikon.webp',
    '/assets/ses-modu.webp'
];

function isNetworkFirstRequest(request, url) {
    if (request.mode === 'navigate') {
        return true;
    }
    const dest = request.destination;
    if (dest === 'document' || dest === 'style' || dest === 'script') {
        return true;
    }
    const path = url.pathname;
    return (
        path === '/' ||
        path.endsWith('.html') ||
        path.endsWith('.css') ||
        path.endsWith('.js')
    );
}

async function networkFirst(request) {
    try {
        const response = await fetch(request);
        if (response && response.ok && response.type === 'basic') {
            const cache = await caches.open(CACHE_NAME);
            await cache.put(request, response.clone());
        }
        return response;
    } catch (err) {
        const cached = await caches.match(request);
        if (cached) {
            return cached;
        }
        if (request.mode === 'navigate') {
            const fallback = await caches.match('/index.html');
            if (fallback) {
                return fallback;
            }
        }
        throw err;
    }
}

async function cacheFirst(request) {
    const cached =
        (await caches.match(request)) ||
        (await caches.match(request, { ignoreSearch: true }));
    if (cached) {
        return cached;
    }

    const response = await fetch(request);
    if (response && response.ok && response.type === 'basic') {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, response.clone());
    }
    return response;
}

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches
            .open(CACHE_NAME)
            .then((cache) => cache.addAll(CORE_ASSETS))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches
            .keys()
            .then((keys) =>
                Promise.all(
                    keys
                        .filter((key) => key !== CACHE_NAME)
                        .map((key) => caches.delete(key))
                )
            )
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const { request } = event;
    if (request.method !== 'GET') {
        return;
    }

    const url = new URL(request.url);
    if (url.origin !== self.location.origin) {
        return;
    }

    if (isNetworkFirstRequest(request, url)) {
        event.respondWith(networkFirst(request));
        return;
    }

    event.respondWith(cacheFirst(request));
});
