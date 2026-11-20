/* Service Worker: PWA Offline Engine & Admin Lock-Screen Web Push Notifications */

const APP_SHELL_CACHE = 'tp-app-shell-v4';
const OFFLINE_API_CACHE = 'tp-offline-api-v1';
const OFFLINE_MEDIA_CACHE = 'tp-offline-stage-files-v1';

const APP_SHELL_URLS = [
  '/',
  '/index.html',
  '/grade.html',
  '/login.html',
  '/register.html',
  '/university.html',
  '/teacher-dashboard.html',
  '/admin-panel.html',
  '/admin.html',
  '/posts.html',
  '/book.html',
  '/calculated.html',
  '/board.html',
  '/chat.html',
  '/pol.html',
  '/quiz.html',
  '/quiz-chapters.html',
  '/pending.html',
  '/pola-10.html',
  '/pola-11.html',
  '/pola-12.html',
  '/pola-10-quiz.html',
  '/pola-11-quiz.html',
  '/pola-12-quiz.html',
  '/wena.html',
  '/videos.html',
  '/videos-teachers.html',
  '/style.css',
  '/board.css',
  '/chat.css',
  '/posts.css',
  '/quiz.css',
  '/quiz-style.css',
  '/style_calculate.css',
  '/wenastyle.css',
  '/videos.css',
  '/user-key-bridge.js',
  '/cloudflare-db.js',
  '/translations.js',
  '/university-catalog.js',
  '/educational-data.js',
  '/avatar-presets.js',
  '/cloudflare-lessons.js',
  '/google-drive-integration.js',
  '/auth-guard.js',
  '/main-script.js',
  '/index-script.js',
  '/grade.js',
  '/university.js',
  '/teacher-dashboard.js',
  '/admin-panel-script.js',
  '/multi-lang-study-studio.js',
  '/ai-multi-media-helper.js',
  '/slide-template-engine.js',
  '/login-script.js',
  '/register-script.js',
  '/posts-script.js',
  '/book.js',
  '/board.js',
  '/chat-script.js',
  '/pol-script.js',
  '/quiz-script.js',
  '/quiz-chapters-script.js',
  '/pending-script.js',
  '/script_calculated.js',
  '/script.js',
  '/app.js',
  '/videos-script.js',
  '/broadcast-receiver.js',
  '/pwa-offline-manager.js',
  '/manifest.json',
  '/ai-template.json',
  '/icon.svg',
  '/icon-logo.svg',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-maskable-512.png',
  '/apple-touch-icon.png'
];

function isVideoUrl(urlStr) {
  const low = String(urlStr || '').toLowerCase();
  if (!low) return false;
  if (
    low.includes('youtube.com') ||
    low.includes('youtu.be') ||
    low.includes('youtube-nocookie.com') ||
    low.includes('googlevideo.com') ||
    low.includes('img.youtube.com') ||
    low.includes('vimeo.com') ||
    low.includes('dailymotion.com')
  ) {
    return true;
  }
  const cleanPath = low.split('?')[0].split('#')[0];
  return /\.(mp4|webm|mkv|mov|avi|m3u8|flv|wmv|m4v|ts)$/i.test(cleanPath);
}

const CORE_ENTRY_URLS = [
  '/',
  '/index.html',
  '/grade.html',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png'
];

function fetchWithTimeout(request, timeoutMs = 2800, fetchOpts = undefined) {
  const fetchPromise = (typeof request === 'string' && fetchOpts)
    ? fetch(request, fetchOpts)
    : fetch(request);

  // Prevent unhandled rejection when timeout wins the race
  fetchPromise.catch(() => {});

  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error('Fetch timeout'));
    }, timeoutMs);
  });

  return Promise.race([fetchPromise, timeoutPromise]).finally(() => {
    clearTimeout(timer);
  });
}

async function makeCleanResponse(res) {
  if (!res || res.type === 'opaque' || res.type === 'opaqueredirect') return res;
  if (!res.redirected) return res;
  try {
    const body = [204, 205, 304].includes(res.status) ? null : await res.arrayBuffer();
    return new Response(body, {
      status: res.status,
      statusText: res.statusText,
      headers: new Headers(res.headers)
    });
  } catch (e) {
    return res;
  }
}

function isOfflineNavigator() {
  try {
    return typeof self !== 'undefined' && self.navigator && self.navigator.onLine === false;
  } catch (e) {
    return false;
  }
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(APP_SHELL_CACHE).then(async (cache) => {
      await Promise.all(
        CORE_ENTRY_URLS.map(async (url) => {
          try {
            const rawRes = await fetchWithTimeout(url, 4000, { cache: 'no-cache' });
            if (rawRes && rawRes.ok) {
              const cleanRes = await makeCleanResponse(rawRes);
              await cache.put(url, cleanRes);
            }
          } catch (e) {}
        })
      );
      // Warm remaining app shell assets asynchronously without delaying SW activation
      Promise.all(
        APP_SHELL_URLS.filter(u => !CORE_ENTRY_URLS.includes(u)).map(async (url) => {
          try {
            const existing = await cache.match(url);
            if (existing) return;
            const rawRes = await fetchWithTimeout(url, 5000);
            if (rawRes && rawRes.ok) {
              const cleanRes = await makeCleanResponse(rawRes);
              await cache.put(url, cleanRes);
            }
          } catch (e) {}
        })
      ).catch(() => {});
    }).catch(() => {})
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key.startsWith('tp-app-shell-') && key !== APP_SHELL_CACHE) {
            return caches.delete(key);
          }
          return Promise.resolve();
        })
      );
    }).catch(() => {}).then(() => self.clients.claim())
  );
});

function buildNotificationOptions(payload) {
  const broadcastId = payload && payload.broadcastId ? String(payload.broadcastId) : 'general';
  const targetUrl = (payload && payload.url)
    ? String(payload.url)
    : ('/index.html?broadcast=' + encodeURIComponent(broadcastId));

  return {
    title: (payload && payload.title) ? String(payload.title) : 'ئاگەهداری ژ ئەدمینی 🔔',
    options: {
      body: (payload && payload.body) ? String(payload.body) : 'پەیامەکێ نوو ژ ئەدمینی گەهشت.',
      icon: (payload && payload.icon) || '/icon-192.png',
      badge: (payload && payload.badge) || '/icon-192.png',
      tag: 'admin-broadcast-' + broadcastId,
      renotify: true,
      requireInteraction: true,
      vibrate: [250, 100, 250, 100, 250],
      timestamp: (payload && payload.createdAt) ? Number(payload.createdAt) : Date.now(),
      data: {
        url: targetUrl,
        broadcastId: broadcastId
      }
    }
  };
}

self.addEventListener('push', (event) => {
  let payload = {};
  try {
    if (event.data) {
      try {
        payload = event.data.json();
      } catch (e) {
        payload = { body: event.data.text() };
      }
    }
  } catch (e) {
    payload = {};
  }

  const built = buildNotificationOptions(payload);
  event.waitUntil(self.registration.showNotification(built.title, built.options));
});

self.addEventListener('message', (event) => {
  const msg = event.data || {};
  if (msg.type === 'SHOW_BROADCAST_NOTIFICATION' && msg.payload) {
    const built = buildNotificationOptions(msg.payload);
    event.waitUntil(self.registration.showNotification(built.title, built.options));
    return;
  }
  if (msg.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const broadcastId = data.broadcastId ? String(data.broadcastId) : '';
  const targetPath = data.url || (broadcastId ? ('/index.html?broadcast=' + encodeURIComponent(broadcastId)) : '/index.html');

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (let i = 0; i < windowClients.length; i++) {
        const client = windowClients[i];
        if (client && 'focus' in client) {
          return client.focus().then((focused) => {
            try {
              (focused || client).postMessage({
                type: 'OPEN_BROADCAST',
                broadcastId: broadcastId
              });
            } catch (e) {}
            return focused;
          });
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetPath);
      }
      return undefined;
    })
  );
});

async function matchFromAllCaches(request, urlObj, sameOrigin) {
  const exact = await caches.match(request, { ignoreVary: true });
  if (exact) return makeCleanResponse(exact);

  if (sameOrigin) {
    const path = urlObj.pathname || '/';
    const byPathname = await caches.match(path, { ignoreVary: true });
    if (byPathname) return makeCleanResponse(byPathname);

    const ignoreSearch = await caches.match(request, { ignoreVary: true, ignoreSearch: true });
    if (ignoreSearch) return makeCleanResponse(ignoreSearch);

    // Support clean URLs (/grade <-> /grade.html) used by edge hosts
    if (path.endsWith('.html')) {
      const cleanPath = path.slice(0, -5) || '/';
      const byClean = await caches.match(cleanPath, { ignoreVary: true });
      if (byClean) return makeCleanResponse(byClean);
    } else if (path !== '/' && !path.includes('.')) {
      const withHtml = await caches.match(path + '.html', { ignoreVary: true });
      if (withHtml) return makeCleanResponse(withHtml);
    }

    if (path === '/' || path === '') {
      const idx = await caches.match('/index.html', { ignoreVary: true });
      if (idx) return makeCleanResponse(idx);
    }
  }

  const byUrl = await caches.match(request.url, { ignoreVary: true });
  return byUrl ? makeCleanResponse(byUrl) : null;
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (!request || request.method !== 'GET') return;

  let urlObj;
  try {
    urlObj = new URL(request.url);
  } catch (e) {
    return;
  }

  if (urlObj.protocol !== 'http:' && urlObj.protocol !== 'https:') return;

  // Strictly exclude videos and YouTube streams from offline caching
  if (isVideoUrl(request.url)) return;

  const sameOrigin = urlObj.origin === self.location.origin;

  // Never cache AI, Auth, Settings, or Push endpoints
  if (
    urlObj.pathname.startsWith('/api/gemini') ||
    urlObj.pathname.startsWith('/api/login') ||
    urlObj.pathname.startsWith('/api/register') ||
    urlObj.pathname.startsWith('/api/me') ||
    urlObj.pathname.startsWith('/api/settings') ||
    urlObj.pathname.startsWith('/api/push')
  ) {
    return;
  }

  // Cloudflare Worker /api/items?type=..., /api/docs, and /api/broadcasts (exclude type=video from caching)
  if (urlObj.pathname === '/api/items' || urlObj.pathname === '/api/docs' || (sameOrigin && urlObj.pathname === '/api/broadcasts')) {
    if (urlObj.pathname === '/api/items' && urlObj.searchParams.get('type') === 'video') return;
    event.respondWith((async () => {
      const apiCache = await caches.open(OFFLINE_API_CACHE);
      if (isOfflineNavigator()) {
        const cachedOff = await apiCache.match(request, { ignoreVary: true });
        if (cachedOff) return cachedOff;
      }
      try {
        const res = await fetchWithTimeout(request, 3800);
        if (res && res.ok) {
          apiCache.put(request, res.clone()).catch(() => {});
          return res;
        }
        const cachedErrFallback = await apiCache.match(request, { ignoreVary: true });
        if (cachedErrFallback) return cachedErrFallback;
        return res;
      } catch (e) {
        const cached = await apiCache.match(request, { ignoreVary: true });
        if (cached) return cached;
        const emptyPayload = urlObj.pathname === '/api/docs'
          ? { docs: [], offline: true }
          : (urlObj.pathname === '/api/broadcasts' ? { broadcasts: [], offline: true } : { items: [], offline: true });
        return new Response(JSON.stringify(emptyPayload), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    })());
    return;
  }

  // Same-origin HTML Navigation (supports /grade.html?pola=12, /grade?pola=12, /index.html, etc. when offline; leaves cross-origin iframes to OFFLINE_MEDIA_CACHE!)
  if (sameOrigin && (request.mode === 'navigate' || urlObj.pathname.endsWith('.html'))) {
    event.respondWith((async () => {
      if (isOfflineNavigator()) {
        const cachedOff = await matchFromAllCaches(request, urlObj, true);
        if (cachedOff) return cachedOff;
      }
      try {
        const res = await fetchWithTimeout(request, 2500);
        if (res && res.type === 'opaqueredirect') {
          return res;
        }
        if (res && res.ok) {
          const cleanRes = await makeCleanResponse(res);
          const copy = cleanRes.clone();
          caches.open(APP_SHELL_CACHE).then((cache) => cache.put(urlObj.pathname || '/', copy)).catch(() => {});
          return cleanRes;
        }
        const cachedBad = await matchFromAllCaches(request, urlObj, true);
        if (cachedBad) return cachedBad;
        return res;
      } catch (e) {
        const cached = await matchFromAllCaches(request, urlObj, true);
        if (cached) return cached;
        const fallback = await caches.match('/index.html', { ignoreVary: true });
        if (fallback) return makeCleanResponse(fallback);
        return new Response('Offline', { status: 503, statusText: 'Offline' });
      }
    })());
    return;
  }

  // Pre-downloaded stage study files (PDF, HTML, images) or CDN assets -> Cache-first if saved in offline cache, else Network-first + fallback
  if (!sameOrigin) {
    event.respondWith(
      caches.open(OFFLINE_MEDIA_CACHE).then(async (mediaCache) => {
        const saved = await mediaCache.match(request, { ignoreVary: true }) ||
          await mediaCache.match(request.url, { ignoreVary: true }) ||
          await caches.match(request, { ignoreVary: true });
        if (saved) {
          if (!isOfflineNavigator()) {
            fetchWithTimeout(request, 4000).then((netRes) => {
              if (netRes && (netRes.ok || netRes.type === 'opaque')) {
                mediaCache.put(request, netRes.clone()).catch(() => {});
              }
            }).catch(() => {});
          }
          return saved;
        }
        if (isOfflineNavigator()) {
          return new Response('Offline resource unavailable', { status: 503 });
        }
        try {
          const netRes = await fetchWithTimeout(request, 4500);
          if (netRes && (netRes.ok || netRes.type === 'opaque')) {
            if (
              urlObj.hostname.includes('cdnjs.cloudflare.com') ||
              urlObj.hostname.includes('cdn.jsdelivr.net') ||
              urlObj.hostname.includes('fonts.googleapis.com') ||
              urlObj.hostname.includes('fonts.gstatic.com') ||
              urlObj.hostname.includes('r2.dev') ||
              urlObj.hostname.includes('parwarda-api')
            ) {
              mediaCache.put(request, netRes.clone()).catch(() => {});
            }
          }
          return netRes;
        } catch (err) {
          return new Response('Offline resource unavailable', { status: 503 });
        }
      })
    );
    return;
  }

  // Same-origin static assets (.js, .css, .svg, .png, .json): Fast Network-first with immediate cache fallback
  event.respondWith((async () => {
    if (isOfflineNavigator()) {
      const cachedOff = await matchFromAllCaches(request, urlObj, true);
      if (cachedOff) return cachedOff;
    }
    try {
      const res = await fetchWithTimeout(request, 2500);
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(APP_SHELL_CACHE).then((cache) => cache.put(request, copy)).catch(() => {});
        return res;
      }
      const cachedBad = await matchFromAllCaches(request, urlObj, true);
      if (cachedBad) return cachedBad;
      return res;
    } catch (e) {
      const cached = await matchFromAllCaches(request, urlObj, true);
      if (cached) return cached;
      return new Response('Offline', { status: 503 });
    }
  })());
});
