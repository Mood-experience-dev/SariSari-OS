const CACHE_NAME = "sarisari-os-v14";

// Firebase libraries (loaded from Google) are kept so the app opens offline
const FIREBASE_FILES = [
  "https://www.gstatic.com/firebasejs/11.0.0/firebase-app.js",
  "https://www.gstatic.com/firebasejs/11.0.0/firebase-auth.js",
  "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js"
];

const FILES_TO_CACHE = [
  "./",
  "./index.html",
  "./auth.html",
  "./dashboard.html",
  "./products.html",
  "./sales.html",
  "./sales-history.html",
  "./receipt.html",
  "./customers.html",
  "./debts.html",
  "./expenses.html",
  "./reports.html",
  "./about.html",
  "./contact.html",
  "./terms.html",
  "./privacy.html",
  "./style.css",
  "./app.js",
  "./firebase.js",
  "./currency.js",
  "./i18n.js",
  "./i18n-tl.js",
  "./billing.js",
  "./upgrade.html",
  "./upgrade.js",
  "./ai.html",
  "./ai.js",
  "./auth.js",
  "./dashboard.js",
  "./products.js",
  "./sales.js",
  "./sales-history.js",
  "./receipt.js",
  "./customers.js",
  "./debts.js",
  "./expenses.js",
  "./reports.js",
  "./manifest.json",
  "./assets/icon-192.png"
];

// Install: cache each file separately so one missing file
// does not break the whole installation.
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(
        [...FILES_TO_CACHE, ...FIREBASE_FILES].map((file) =>
          cache.add(file).catch((error) => {
            console.warn("Not cached:", file, error);
          })
        )
      )
    )
  );
  self.skipWaiting();
});

// Activate: remove old caches
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(
        names
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      )
    )
  );
  self.clients.claim();
});

// Fetch: network first (so updates always arrive), cache as offline fallback
self.addEventListener("fetch", (event) => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Firebase libraries: use the saved copy first (they are versioned files)
  if (
    url.hostname === "www.gstatic.com" &&
    url.pathname.startsWith("/firebasejs/")
  ) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            if (response && response.status === 200) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            }
            return response;
          })
      )
    );
    return;
  }

  // Other cross-origin requests (Firestore data, Auth) pass through untouched
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const copy = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return networkResponse;
      })
      .catch(() =>
        caches.match(request).then((cached) => {
          if (cached) return cached;
          if (request.mode === "navigate") {
            return caches.match("./index.html");
          }
          return Response.error();
        })
      )
  );
});
