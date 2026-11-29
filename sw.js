/* Service Worker: PWA Offline Engine & Admin Lock-Screen Web Push Notifications */

const APP_SHELL_CACHE = 'tp-app-shell-v24';
const OFFLINE_API_CACHE = 'tp-offline-api-v1';
const OFFLINE_MEDIA_CACHE = 'tp-offline-stage-files-v1';

const APP_SHELL_URLS = [
  '/',
  '/index.html',
  '/tool-viewer.html',
  '/grade.html',
  '/login.html',
  '/register.html',
  '/university.html',
  '/teacher-dashboard.html',
  '/teacher-profile.html',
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
  '/file-viewer-tools.js',
  '/google-drive-integration.js',
  '/auth-guard.js',
  '/main-script.js',
  '/index-script.js',
  '/grade.js',
  '/university.js',
  '/teacher-dashboard.js',
  '/teacher-profile.js',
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

// Populated automatically into dist/sw.js during Vite production build
const BUILT_ASSETS = [];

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
  '/style.css',
  '/user-key-bridge.js',
  '/cloudflare-db.js',
  '/translations.js',
  '/university-catalog.js',
  '/educational-data.js',
  '/avatar-presets.js',
  '/auth-guard.js',
  '/google-drive-integration.js',
  '/main-script.js',
  '/cloudflare-lessons.js',
  '/file-viewer-tools.js',
  '/index-script.js',
  '/broadcast-receiver.js',
  '/pwa-offline-manager.js',
  '/tool-viewer.html',
  '/grade.html',
  '/manifest.json',
  '/icon.svg',
  '/icon-logo.svg',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-maskable-512.png',
  '/apple-touch-icon.png'
];

const CORE_EXTERNAL_ASSETS = [
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.1.1/css/all.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.1.1/webfonts/fa-solid-900.woff2',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.1.1/webfonts/fa-regular-400.woff2',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.1.1/webfonts/fa-brands-400.woff2',
  'https://fonts.googleapis.com/css2?family=Noto+Kufi+Arabic:wght@400;700&family=Noto+Sans+Syriac:wght@400;700&display=swap'
];

function fetchWithTimeout(request, timeoutMs = 4500, fetchOpts = undefined) {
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

async function fetchFreshForShell(url, timeoutMs = 6000) {
  try {
    const res = await fetchWithTimeout(url, timeoutMs, { cache: 'reload' });
    if (res && res.ok) return res;
  } catch (e) {}
  try {
    const resFallback = await fetchWithTimeout(url, timeoutMs, { cache: 'no-cache' });
    if (resFallback && resFallback.ok) return resFallback;
  } catch (e2) {}
  return null;
}

function extractUrlsFromHtml(htmlText) {
  const found = new Set();
  if (!htmlText) return [];
  const attrRegex = /<(?:link|script)\b[^>]*\b(?:href|src)=["']([^"'#]+)["']/gi;
  let m;
  while ((m = attrRegex.exec(htmlText)) !== null) {
    const raw = (m[1] || '').trim();
    if (!raw || raw.startsWith('data:') || raw.startsWith('blob:') || raw.startsWith('javascript:')) continue;
    try {
      const parsed = new URL(raw, self.location.origin);
      if (parsed.origin !== self.location.origin) continue;
      if (parsed.pathname.startsWith('/assets/aistudio/')) continue;
      if (isVideoUrl(parsed.href)) continue;
      found.add(parsed.pathname + parsed.search);
    } catch (e) {}
  }
  return Array.from(found);
}

function extractCssFontUrls(cssText, baseCssUrl) {
  const found = new Set();
  if (!cssText) return [];
  const matches = cssText.match(/url\((['"]?)([^)'"]+)\1\)/g) || [];
  matches.forEach((m) => {
    const inner = m.replace(/^url\((['"]?)/, '').replace(/(['"]?)\)$/, '').trim();
    if (!inner || inner.startsWith('data:') || inner.startsWith('blob:')) return;
    try {
      const absUrl = new URL(inner, baseCssUrl).href;
      if (!isVideoUrl(absUrl)) found.add(absUrl);
    } catch (e) {}
  });
  return Array.from(found);
}

async function warmCssAndFonts(cssUrl, mediaCache) {
  try {
    let res = await fetchWithTimeout(cssUrl, 5500, { mode: 'cors', credentials: 'omit' }).catch(() => null);
    if (!res || (!res.ok && res.type !== 'opaque')) {
      res = await fetchWithTimeout(cssUrl, 5500, { mode: 'no-cors', credentials: 'omit' }).catch(() => null);
    }
    if (!res || (!res.ok && res.type !== 'opaque')) return;

    const fontUrls = res.ok ? extractCssFontUrls(await res.clone().text().catch(() => ''), cssUrl) : [];
    await mediaCache.put(cssUrl, res);

    for (let i = 0; i < fontUrls.length; i += 4) {
      const batch = fontUrls.slice(i, i + 4);
      await Promise.all(batch.map(async (fu) => {
        try {
          let fr = await fetchWithTimeout(fu, 5500, { mode: 'cors', credentials: 'omit' }).catch(() => null);
          if (!fr || (!fr.ok && fr.type !== 'opaque')) {
            fr = await fetchWithTimeout(fu, 5500, { mode: 'no-cors', credentials: 'omit' }).catch(() => null);
          }
          if (fr && (fr.ok || fr.type === 'opaque')) {
            await mediaCache.put(fu, fr);
          }
        } catch (e) {}
      }));
    }
  } catch (e) {}
}

async function warmHtmlLinkedAssets(htmlRes, shellCache, mediaCache) {
  try {
    if (!htmlRes) return;
    const htmlText = await htmlRes.text();
    const linkedPaths = extractUrlsFromHtml(htmlText);
    const cache = shellCache || await caches.open(APP_SHELL_CACHE);

    for (let i = 0; i < linkedPaths.length; i += 6) {
      const slice = linkedPaths.slice(i, i + 6);
      await Promise.all(slice.map(async (path) => {
        try {
          const existing = await cache.match(path, { ignoreVary: true });
          if (existing && path.startsWith('/assets/')) return;
          const rawRes = await fetchFreshForShell(path, 5500);
          if (rawRes && rawRes.ok) {
            const cleanRes = await makeCleanResponse(rawRes);
            if (path.endsWith('.css') && mediaCache) {
              const cssText = await cleanRes.clone().text().catch(() => '');
              const externalUrls = extractCssFontUrls(cssText, self.location.origin + path)
                .filter((u) => !u.startsWith(self.location.origin));
              externalUrls.forEach((extCssUrl) => {
                if (extCssUrl.includes('fonts.googleapis.com')) {
                  warmCssAndFonts(extCssUrl, mediaCache).catch(() => {});
                }
              });
            }
            await cache.put(path, cleanRes);
          }
        } catch (e) {}
      }));
    }
  } catch (e) {}
}

async function warmStartPageAndAppShell(warmAllPages = true) {
  const cache = await caches.open(APP_SHELL_CACHE);
  const mediaCache = await caches.open(OFFLINE_MEDIA_CACHE);

  const coreSet = new Set([...CORE_ENTRY_URLS, ...BUILT_ASSETS]);
  const coreList = Array.from(coreSet).filter((u) => !String(u).startsWith('/assets/aistudio/'));

  // 1. Download all start-page & built Vite assets immediately
  let startHtmlCopy = null;
  for (let i = 0; i < coreList.length; i += 6) {
    const slice = coreList.slice(i, i + 6);
    await Promise.all(slice.map(async (url) => {
      try {
        const rawRes = await fetchFreshForShell(url, 6500);
        if (rawRes && rawRes.ok) {
          const cleanRes = await makeCleanResponse(rawRes);
          if (url === '/' || url === '/index.html') {
            startHtmlCopy = cleanRes.clone();
            await cache.put('/', cleanRes.clone());
            await cache.put('/index.html', cleanRes);
          } else {
            await cache.put(url, cleanRes);
          }
        }
      } catch (e) {}
    }));
  }

  // 2. Discover & cache any Vite-hashed CSS/manifest/icon assets linked from start page HTML
  if (startHtmlCopy) {
    await warmHtmlLinkedAssets(startHtmlCopy, cache, mediaCache);
  }

  // 3. Cache FontAwesome & Google Fonts CSS + .woff2 font binaries for crisp offline UI
  await Promise.all(
    CORE_EXTERNAL_ASSETS.map((extUrl) => warmCssAndFonts(extUrl, mediaCache))
  );

  if (!warmAllPages) return;

  // 4. Download remaining app shell pages & scripts completely inside install/warm lifecycle
  const remaining = APP_SHELL_URLS.filter((u) => !coreSet.has(u));
  for (let i = 0; i < remaining.length; i += 6) {
    const slice = remaining.slice(i, i + 6);
    await Promise.all(slice.map(async (url) => {
      try {
        const rawRes = await fetchFreshForShell(url, 6000);
        if (rawRes && rawRes.ok) {
          const cleanRes = await makeCleanResponse(rawRes);
          if (url.endsWith('.html')) {
            await warmHtmlLinkedAssets(cleanRes.clone(), cache, mediaCache);
          }
          await cache.put(url, cleanRes);
        }
      } catch (e) {}
    }));
  }
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    warmStartPageAndAppShell(true).catch(() => {})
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
  if (msg.type === 'WARM_START_PAGE') {
    event.waitUntil(warmStartPageAndAppShell(true).catch(() => {}));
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
    urlObj.pathname.startsWith('/api/push') ||
    urlObj.pathname.startsWith('/api/learning-tools')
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

  // Skip local screenshot media attachments folder, except interactive HTML tools
  if (sameOrigin && urlObj.pathname.startsWith('/assets/aistudio/') && !/\.html?$/i.test(urlObj.pathname)) {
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
        const res = await fetchWithTimeout(request, 4500);
        if (res && res.type === 'opaqueredirect') {
          return res;
        }
        if (res && res.ok) {
          const cleanRes = await makeCleanResponse(res);
          const copy = cleanRes.clone();
          const linkWarmCopy = cleanRes.clone();
          const pathKey = urlObj.pathname || '/';
          const cacheTask = caches.open(APP_SHELL_CACHE).then(async (cache) => {
            if (pathKey === '/' || pathKey === '/index.html') {
              await cache.put('/', copy.clone());
              await cache.put('/index.html', copy);
            } else {
              await cache.put(pathKey, copy);
            }
            const mediaCache = await caches.open(OFFLINE_MEDIA_CACHE);
            await warmHtmlLinkedAssets(linkWarmCopy, cache, mediaCache);
          }).catch(() => {});
          if (typeof event.waitUntil === 'function') {
            event.waitUntil(cacheTask);
          }
          return cleanRes;
        }
        const cachedBad = await matchFromAllCaches(request, urlObj, true);
        if (cachedBad) return cachedBad;
        return res;
      } catch (e) {
        const cached = await matchFromAllCaches(request, urlObj, true);
        if (cached) return cached;
        const fallback = await caches.match('/index.html', { ignoreVary: true }) || await caches.match('/', { ignoreVary: true });
        if (fallback) return makeCleanResponse(fallback);
        return new Response('Offline', { status: 503, statusText: 'Offline' });
      }
    })());
    return;
  }

  // Same-origin Vite hashed assets (/assets/style-*.css, /assets/manifest-*.json, etc.): Cache-first for instant offline parity
  if (sameOrigin && urlObj.pathname.startsWith('/assets/')) {
    event.respondWith((async () => {
      const cache = await caches.open(APP_SHELL_CACHE);
      const cached = await cache.match(request, { ignoreVary: true }) || await cache.match(urlObj.pathname, { ignoreVary: true });
      if (cached) return makeCleanResponse(cached);
      if (isOfflineNavigator()) {
        return new Response('Offline', { status: 503 });
      }
      try {
        const res = await fetchWithTimeout(request, 5000);
        if (res && res.ok) {
          const cleanRes = await makeCleanResponse(res);
          await cache.put(urlObj.pathname, cleanRes.clone());
          return cleanRes;
        }
        return res;
      } catch (e) {
        return new Response('Offline', { status: 503 });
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

  // Same-origin static assets (.js, .css, .svg, .png, .json): Network-first with 4.5s timeout and immediate cache fallback
  event.respondWith((async () => {
    if (isOfflineNavigator()) {
      const cachedOff = await matchFromAllCaches(request, urlObj, true);
      if (cachedOff) return cachedOff;
    }
    try {
      const res = await fetchWithTimeout(request, 4500);
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(APP_SHELL_CACHE).then((cache) => cache.put(urlObj.pathname, copy)).catch(() => {});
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
