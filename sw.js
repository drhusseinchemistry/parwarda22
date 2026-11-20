/* Service Worker: PWA Offline Engine & Admin Lock-Screen Web Push Notifications */

const APP_SHELL_CACHE = 'tp-app-shell-v1';
const OFFLINE_API_CACHE = 'tp-offline-api-v1';
const OFFLINE_MEDIA_CACHE = 'tp-offline-stage-files-v1';

const APP_SHELL_URLS = [
  '/',
  '/index.html',
  '/grade.html',
  '/login.html',
  '/register.html',
  '/style.css',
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
  '/login-script.js',
  '/register-script.js',
  '/broadcast-receiver.js',
  '/pwa-offline-manager.js',
  '/manifest.json',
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
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(APP_SHELL_CACHE).then(async (cache) => {
      await Promise.all(
        CORE_ENTRY_URLS.map(async (url) => {
          try {
            const res = await fetch(url, { cache: 'no-cache' });
            if (res && res.ok) await cache.put(url, res);
          } catch (e) {}
        })
      );
      // Warm remaining app shell assets asynchronously without delaying SW activation
      Promise.all(
        APP_SHELL_URLS.filter(u => !CORE_ENTRY_URLS.includes(u)).map(async (url) => {
          try {
            const res = await fetch(url);
            if (res && res.ok) await cache.put(url, res);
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
  if (exact) return exact;

  if (sameOrigin) {
    const byPathname = await caches.match(urlObj.pathname, { ignoreVary: true });
    if (byPathname) return byPathname;
    if (urlObj.pathname === '/' || urlObj.pathname === '') {
      const idx = await caches.match('/index.html', { ignoreVary: true });
      if (idx) return idx;
    }
  }

  return caches.match(request.url, { ignoreVary: true });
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

  // Cloudflare Worker /api/items?type=... (exclude type=video from caching)
  if (urlObj.pathname === '/api/items') {
    const itemType = urlObj.searchParams.get('type') || '';
    if (itemType === 'video') return;
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(OFFLINE_API_CACHE).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return res;
        })
        .catch(async () => {
          const cached = await caches.match(request, { ignoreVary: true });
          if (cached) return cached;
          return new Response(JSON.stringify({ items: [], offline: true }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
          });
        })
    );
    return;
  }

  // HTML Navigation (supports /grade.html?pola=12, /index.html, etc. when offline)
  if (request.mode === 'navigate' || (sameOrigin && urlObj.pathname.endsWith('.html'))) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res && res.ok && sameOrigin) {
            const copy = res.clone();
            caches.open(APP_SHELL_CACHE).then((cache) => cache.put(urlObj.pathname || '/', copy)).catch(() => {});
          }
          return res;
        })
        .catch(async () => {
          const cached = await matchFromAllCaches(request, urlObj, sameOrigin);
          if (cached) return cached;
          const fallback = await caches.match('/index.html');
          return fallback || new Response('Offline', { status: 503, statusText: 'Offline' });
        })
    );
    return;
  }

  // Pre-downloaded stage study files (PDF, HTML, images) or CDN assets -> Cache-first if saved in offline cache, else Network-first + fallback
  if (!sameOrigin) {
    event.respondWith(
      caches.open(OFFLINE_MEDIA_CACHE).then(async (mediaCache) => {
        const saved = await mediaCache.match(request, { ignoreVary: true }) || await caches.match(request, { ignoreVary: true });
        if (saved) {
          // Revalidate silently in background if online
          fetch(request).then((netRes) => {
            if (netRes && (netRes.ok || netRes.type === 'opaque')) {
              mediaCache.put(request, netRes.clone()).catch(() => {});
            }
          }).catch(() => {});
          return saved;
        }
        try {
          const netRes = await fetch(request);
          if (netRes && (netRes.ok || netRes.type === 'opaque')) {
            if (
              urlObj.hostname.includes('cdnjs.cloudflare.com') ||
              urlObj.hostname.includes('fonts.googleapis.com') ||
              urlObj.hostname.includes('fonts.gstatic.com')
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

  // Same-origin static assets (.js, .css, .svg, .png, .json): Network-first with immediate cache fallback
  event.respondWith(
    fetch(request)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(APP_SHELL_CACHE).then((cache) => cache.put(request, copy)).catch(() => {});
        }
        return res;
      })
      .catch(async () => {
        const cached = await matchFromAllCaches(request, urlObj, sameOrigin);
        if (cached) return cached;
        return new Response('Offline', { status: 503 });
      })
  );
});
