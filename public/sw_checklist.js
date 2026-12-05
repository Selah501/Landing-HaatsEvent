const CACHE_NAME = "haatz-checklist-offline-v1";
const PRECACHE_URLS = [
    "./checklist.html",
    "./auth.js",
    "./manifest_checklist.json"
];

self.addEventListener("install", function(event) {
    event.waitUntil(
        caches.open(CACHE_NAME).then(function(cache) {
            return cache.addAll(PRECACHE_URLS);
        }).then(function() {
            return self.skipWaiting();
        })
    );
});

self.addEventListener("activate", function(event) {
    event.waitUntil(
        caches.keys().then(function(keys) {
            return Promise.all(
                keys.filter(function(k) { return k !== CACHE_NAME; })
                    .map(function(k) { return caches.delete(k); })
            );
        }).then(function() {
            return self.clients.claim();
        })
    );
});

self.addEventListener("fetch", function(event) {
    var req = event.request;
    if (req.method !== "GET") return;

    var url = new URL(req.url);
    if (url.origin !== self.location.origin) return;

    var isChecklistAsset =
        url.pathname.endsWith("/checklist.html") ||
        url.pathname.endsWith("/auth.js") ||
        url.pathname.endsWith("/manifest_checklist.json");

    if (!isChecklistAsset) return;

    event.respondWith(
        fetch(req).then(function(networkRes) {
            if (networkRes && networkRes.ok) {
                var clone = networkRes.clone();
                caches.open(CACHE_NAME).then(function(cache) {
                    cache.put(req, clone);
                });
            }
            return networkRes;
        }).catch(function() {
            return caches.match(req, { ignoreSearch: true }).then(function(cached) {
                return cached || caches.match("./checklist.html");
            });
        })
    );
});
