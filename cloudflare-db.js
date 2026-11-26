// =========================================================================
// Unified Cloudflare Backend Client (D1 Database + R2 Storage + Auth)
// Replaces Firebase Auth, Firestore, and Firebase Storage completely.
// =========================================================================
(function (global) {
    'use strict';

    const CLOUDFLARE_WORKER_URL = (typeof global.API_BASE_URL === 'string' && global.API_BASE_URL)
        ? global.API_BASE_URL
        : 'https://parwarda-api.hussein-zebary-chemistry96.workers.dev';

    global.API_BASE_URL = CLOUDFLARE_WORKER_URL;
    global.CLOUDFLARE_WORKER_URL = CLOUDFLARE_WORKER_URL;

    const CACHE_STORAGE_KEY = 'cf_db_cache_v1';
    const DOC_KIND = 'cf_doc';

    function evictHeavyCachesForQuota() {
        const heavyExactKeys = [
            CACHE_STORAGE_KEY,
            'tp_offline_cf_lessons_v1',
            'tp_custom_section_items_v1',
            'tp_subject_summaries_v1'
        ];
        heavyExactKeys.forEach((k) => {
            try { localStorage.removeItem(k); } catch (e) {}
        });
        try {
            const toRemove = [];
            for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i);
                if (k && (k.indexOf('tp_offline_stage_') === 0 || k.indexOf('tp_offline_bundle_') === 0)) {
                    toRemove.push(k);
                }
            }
            toRemove.forEach((k) => {
                try { localStorage.removeItem(k); } catch (e) {}
            });
        } catch (e) {}
        ['app_learn_malzamas_v5', 'edu_malzamas_v1', 'app_learn_malzamas'].forEach((mKey) => {
            try {
                const raw = localStorage.getItem(mKey);
                if (raw && raw.length > 50000) {
                    const arr = JSON.parse(raw);
                    if (Array.isArray(arr)) {
                        const slim = arr.map((item) => {
                            if (item && typeof item.fileData === 'string' && item.fileData.length > 30000) {
                                return Object.assign({}, item, { fileData: '' });
                            }
                            return item;
                        });
                        localStorage.setItem(mKey, JSON.stringify(slim));
                    }
                }
            } catch (e) {
                try { localStorage.removeItem(mKey); } catch (e2) {}
            }
        });
    }

    function safeLocalStorageSet(key, val) {
        if (!key) return false;
        const strVal = typeof val === 'string' ? val : String(val);
        try {
            localStorage.setItem(key, strVal);
            return true;
        } catch (err) {
            evictHeavyCachesForQuota();
            try {
                localStorage.setItem(key, strVal);
                return true;
            } catch (err2) {
                if (strVal.charAt(0) === '{' || strVal.charAt(0) === '[') {
                    try {
                        const parsed = JSON.parse(strVal);
                        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
                            const slimObj = Object.assign({}, parsed);
                            if (typeof slimObj.avatar === 'string' && slimObj.avatar.length > 8000) slimObj.avatar = '';
                            if (typeof slimObj.photoURL === 'string' && slimObj.photoURL.length > 8000) slimObj.photoURL = '';
                            if (slimObj.settings && typeof slimObj.settings.avatar === 'string' && slimObj.settings.avatar.length > 8000) {
                                slimObj.settings = Object.assign({}, slimObj.settings, { avatar: '' });
                            }
                            localStorage.setItem(key, JSON.stringify(slimObj));
                            return true;
                        }
                    } catch (err3) {}
                }
                return false;
            }
        }
    }

    global.safeLocalStorageSet = safeLocalStorageSet;
    global.evictHeavyCachesForQuota = evictHeavyCachesForQuota;

    function getAuthToken() {
        try {
            return localStorage.getItem('parwarda_token') || localStorage.getItem('token') || '';
        } catch (e) {
            return '';
        }
    }

    function buildHeaders(isJson) {
        const headers = { 'Accept': 'application/json' };
        const token = getAuthToken();
        if (token) headers['Authorization'] = 'Bearer ' + token;
        if (isJson) headers['Content-Type'] = 'application/json';
        return headers;
    }

    function deepClone(obj) {
        if (obj === null || obj === undefined || typeof obj !== 'object') return obj;
        try {
            return JSON.parse(JSON.stringify(obj));
        } catch (e) {
            return obj;
        }
    }

    function deepMerge(target, source) {
        const out = Object.assign({}, target || {});
        if (!source || typeof source !== 'object') return out;
        Object.keys(source).forEach((k) => {
            const val = source[k];
            if (val && typeof val === 'object' && val.__cfOp) {
                if (val.__cfOp === 'arrayUnion') {
                    const prev = Array.isArray(out[k]) ? out[k].slice() : [];
                    (val.items || []).forEach((item) => {
                        const sig = JSON.stringify(item);
                        if (!prev.some((p) => JSON.stringify(p) === sig)) {
                            prev.push(item);
                        }
                    });
                    out[k] = prev;
                } else if (val.__cfOp === 'increment') {
                    out[k] = (Number(out[k]) || 0) + (Number(val.value) || 0);
                } else if (val.__cfOp === 'serverTimestamp') {
                    const nowMs = Date.now();
                    out[k] = { seconds: Math.floor(nowMs / 1000), nanoseconds: (nowMs % 1000) * 1e6, ms: nowMs };
                }
            } else if (val && typeof val === 'object' && !Array.isArray(val) && out[k] && typeof out[k] === 'object' && !Array.isArray(out[k])) {
                out[k] = deepMerge(out[k], val);
            } else {
                out[k] = val;
            }
        });
        return out;
    }

    function resolveSentinels(data, existing) {
        return deepMerge(existing || {}, data || {});
    }

    // =========================================================================
    // 1. CLOUDFLARE D1 DOCUMENT ENGINE (window.CloudflareDB)
    // =========================================================================
    // Structure in memory & localStorage:
    // store[colPath][docId] = { data, updatedAt, rowId, deleted }
    let memStore = {};
    let lastSyncAt = 0;
    let inFlightSync = null;
    const listeners = new Set();

    function loadLocalCache() {
        try {
            const raw = localStorage.getItem(CACHE_STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed === 'object') {
                    memStore = parsed;
                }
            }
        } catch (e) {
            memStore = {};
        }
    }

    function saveLocalCache() {
        try {
            localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(memStore));
        } catch (e) {
            // Quota fallback: skip persisting large cache
        }
    }

    loadLocalCache();

    function ensureCol(colPath) {
        if (!memStore[colPath] || typeof memStore[colPath] !== 'object') {
            memStore[colPath] = {};
        }
        return memStore[colPath];
    }

    function extractPayloadFromRow(row) {
        if (!row || typeof row !== 'object') return null;
        const candidates = [
            row.cards_code,
            row.quiz_code,
            row.youtube_url,
            row.content,
            row.contentData,
            row.content_data,
            row.data,
            row.meta
        ];
        for (let i = 0; i < candidates.length; i++) {
            const c = candidates[i];
            if (typeof c === 'string' && c.indexOf('"__kind"') > -1 && c.trim().charAt(0) === '{') {
                try {
                    const obj = JSON.parse(c);
                    if (obj && obj.__kind === DOC_KIND && obj.col && obj.docId) {
                        return obj;
                    }
                } catch (e) {}
            } else if (c && typeof c === 'object' && c.__kind === DOC_KIND && c.col && c.docId) {
                return c;
            }
        }
        return null;
    }

    let docsApiSupported = null; // null = unknown, true = /api/docs available, false = legacy /api/items fallback

    async function fetchWithTimeout(url, options, timeoutMs) {
        const ms = Number(timeoutMs) > 0 ? Number(timeoutMs) : 5500;
        if (typeof AbortController === 'undefined') return fetch(url, options);
        const ctrl = new AbortController();
        const opts = Object.assign({}, options || {});
        if (!opts.signal) opts.signal = ctrl.signal;
        const timer = setTimeout(() => { try { ctrl.abort(); } catch (e) {} }, ms);
        try {
            return await fetch(url, opts);
        } finally {
            clearTimeout(timer);
        }
    }

    async function syncFromCloudflare(force) {
        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
            return memStore;
        }
        const now = Date.now();
        if (!force && inFlightSync) return inFlightSync;
        if (!force && lastSyncAt > 0 && (now - lastSyncAt) < 4000) return memStore;

        inFlightSync = (async () => {
            try {
                // 1. Prefer dedicated Cloudflare D1 /api/docs endpoint
                if (docsApiSupported !== false) {
                    const docsRes = await fetchWithTimeout(`${CLOUDFLARE_WORKER_URL}/api/docs`, {
                        method: 'GET',
                        cache: 'no-store',
                        headers: buildHeaders(false)
                    }, 5500);
                    if (docsRes.ok) {
                        docsApiSupported = true;
                        const docsText = await docsRes.text();
                        if (docsText && docsText.trim().charAt(0) !== '<') {
                            const docsParsed = JSON.parse(docsText);
                            const docRows = Array.isArray(docsParsed && docsParsed.docs) ? docsParsed.docs : [];
                            const remoteCols = {};
                            docRows.forEach((d) => {
                                if (!d || !d.col || !d.docId) return;
                                const col = String(d.col);
                                const docId = String(d.docId);
                                if (!remoteCols[col]) remoteCols[col] = {};
                                remoteCols[col][docId] = {
                                    data: (d.data && typeof d.data === 'object') ? d.data : {},
                                    updatedAt: Number(d.updatedAt) || 0,
                                    rowId: null,
                                    deleted: false
                                };
                            });

                            Object.keys(remoteCols).forEach((col) => {
                                const targetCol = ensureCol(col);
                                Object.keys(remoteCols[col]).forEach((docId) => {
                                    const rem = remoteCols[col][docId];
                                    const loc = targetCol[docId];
                                    if (!loc || rem.updatedAt >= (loc.updatedAt || 0)) {
                                        targetCol[docId] = rem;
                                    }
                                });
                            });

                            // Remove any local non-pending docs that were deleted remotely in collections we fetched
                            Object.keys(memStore).forEach((col) => {
                                const targetCol = memStore[col];
                                if (!targetCol || typeof targetCol !== 'object') return;
                                const remCol = remoteCols[col] || {};
                                Object.keys(targetCol).forEach((docId) => {
                                    const loc = targetCol[docId];
                                    if (loc && !loc.deleted && !remCol[docId] && (now - (loc.updatedAt || 0)) > 15000) {
                                        // Only prune if server didn't return it and it wasn't just written locally
                                        if (!col.startsWith('chats') && col !== 'cf_backups' && (col !== 'users' || CloudflareAuth.isAdmin())) {
                                            delete targetCol[docId];
                                        }
                                    }
                                });
                            });

                            lastSyncAt = Date.now();
                            saveLocalCache();
                            notifyAllListeners();
                            return memStore;
                        }
                    } else if (docsRes.status === 404) {
                        docsApiSupported = false;
                    }
                }

                // 2. Fallback to legacy /api/items?type=flashcard envelope until Worker is updated
                const res = await fetchWithTimeout(`${CLOUDFLARE_WORKER_URL}/api/items?type=flashcard`, {
                    method: 'GET',
                    cache: 'no-store',
                    headers: { 'Accept': 'application/json' }
                }, 5500);
                if (!res.ok) return memStore;
                const text = await res.text();
                if (!text || text.trim().charAt(0) === '<') return memStore;
                const parsed = JSON.parse(text);
                const rows = Array.isArray(parsed)
                    ? parsed
                    : (parsed.items || parsed.data || parsed.results || []);
                if (!Array.isArray(rows)) return memStore;

                const remoteMap = {};
                rows.forEach((row) => {
                    const env = extractPayloadFromRow(row);
                    if (!env) return;
                    const col = String(env.col);
                    const docId = String(env.docId);
                    const rowId = Number(row.id) || 0;
                    const updatedAt = Number(env.updatedAt) || 0;
                    if (!remoteMap[col]) remoteMap[col] = {};
                    const prev = remoteMap[col][docId];
                    if (!prev || updatedAt > prev.updatedAt || (updatedAt === prev.updatedAt && rowId >= prev.rowId)) {
                        remoteMap[col][docId] = {
                            data: env.data || {},
                            updatedAt: updatedAt,
                            rowId: row.id,
                            deleted: Boolean(env.__deleted)
                        };
                    }
                });

                Object.keys(remoteMap).forEach((col) => {
                    const targetCol = ensureCol(col);
                    Object.keys(remoteMap[col]).forEach((docId) => {
                        const rem = remoteMap[col][docId];
                        const loc = targetCol[docId];
                        if (!loc || rem.updatedAt >= (loc.updatedAt || 0)) {
                            targetCol[docId] = rem;
                        }
                    });
                });

                lastSyncAt = Date.now();
                saveLocalCache();
                notifyAllListeners();
            } catch (e) {
                console.warn('CloudflareDB sync notice:', e && e.message ? e.message : e);
            } finally {
                inFlightSync = null;
            }
            return memStore;
        })();

        return inFlightSync;
    }

    async function pushDocToCloudflare(colPath, docId, entry, isViewIncrementOnly) {
        const token = getAuthToken();
        if (!token && !isViewIncrementOnly) {
            throw new Error('تکایە سەرەتا ب هەژمارا Cloudflare بچۆ ژوور (Login).');
        }

        // 1. Prefer dedicated Cloudflare D1 /api/docs endpoint
        if (docsApiSupported !== false) {
            try {
                const res = await fetch(`${CLOUDFLARE_WORKER_URL}/api/docs`, {
                    method: 'PUT',
                    headers: buildHeaders(true),
                    body: JSON.stringify({
                        col: String(colPath),
                        docId: String(docId),
                        data: entry.deleted ? {} : (entry.data || {}),
                        updatedAt: entry.updatedAt,
                        viewIncrement: Boolean(isViewIncrementOnly)
                    })
                });
                if (res.ok) {
                    docsApiSupported = true;
                    return true;
                }
                if (res.status === 404) {
                    docsApiSupported = false;
                } else {
                    const errTxt = await res.text();
                    let errJson = null;
                    try { errJson = errTxt ? JSON.parse(errTxt) : null; } catch (e) {}
                    throw new Error((errJson && (errJson.error || errJson.message)) || `Cloudflare HTTP ${res.status}`);
                }
            } catch (e) {
                if (docsApiSupported === true) throw e;
            }
        }

        if (!token) return false;

        // 2. Legacy fallback via /api/items?type=flashcard
        const user = CloudflareAuth.currentUser;
        const envelope = {
            __kind: DOC_KIND,
            col: String(colPath),
            docId: String(docId),
            data: entry.deleted ? {} : (entry.data || {}),
            __deleted: Boolean(entry.deleted),
            updatedAt: entry.updatedAt
        };
        const contentData = JSON.stringify(envelope);
        const title = `${colPath}/${docId}`.slice(0, 240);

        if (entry.rowId !== undefined && entry.rowId !== null && entry.rowId !== '') {
            try {
                const putRes = await fetch(`${CLOUDFLARE_WORKER_URL}/api/items`, {
                    method: 'PUT',
                    headers: buildHeaders(true),
                    body: JSON.stringify({
                        id: entry.rowId,
                        type: 'flashcard',
                        grade: '0',
                        subject: String(colPath).slice(0, 120),
                        dialect: 'بادینی',
                        title: title,
                        contentData: contentData,
                        user_id: user ? user.id : ''
                    })
                });
                if (putRes.ok) {
                    return true;
                }
            } catch (e) {}
        }

        const postRes = await fetch(`${CLOUDFLARE_WORKER_URL}/api/add-item`, {
            method: 'POST',
            headers: buildHeaders(true),
            body: JSON.stringify({
                type: 'flashcard',
                grade: '0',
                subject: String(colPath).slice(0, 120),
                dialect: 'بادینی',
                title: title,
                contentData: contentData,
                teacher_id: user ? user.id : '',
                user_id: user ? user.id : ''
            })
        });

        const txt = await postRes.text();
        let json = null;
        try { json = txt ? JSON.parse(txt) : null; } catch (e) {}

        if (!postRes.ok) {
            const msg = (json && (json.error || json.message)) || `Cloudflare HTTP ${postRes.status}`;
            throw new Error(msg);
        }

        if (json && (json.id || (json.item && json.item.id))) {
            entry.rowId = json.id || json.item.id;
            saveLocalCache();
        }
        return true;
    }

    async function deleteDocFromCloudflare(colPath, docId, prevEntry) {
        const token = getAuthToken();
        if (!token) {
            throw new Error('تکایە سەرەتا ب هەژمارا Cloudflare بچۆ ژوور (Login).');
        }

        const col = ensureCol(colPath);

        // 1. Prefer dedicated Cloudflare D1 /api/docs endpoint
        if (docsApiSupported !== false) {
            try {
                const res = await fetch(`${CLOUDFLARE_WORKER_URL}/api/docs`, {
                    method: 'DELETE',
                    headers: buildHeaders(true),
                    body: JSON.stringify({
                        col: String(colPath),
                        docId: String(docId)
                    })
                });
                if (res.ok) {
                    docsApiSupported = true;
                    delete col[docId];
                    saveLocalCache();
                    notifyColListeners(colPath);
                    return true;
                }
                if (res.status === 404) {
                    docsApiSupported = false;
                } else {
                    const errTxt = await res.text();
                    let errJson = null;
                    try { errJson = errTxt ? JSON.parse(errTxt) : null; } catch (e) {}
                    throw new Error((errJson && (errJson.error || errJson.message)) || `Cloudflare HTTP ${res.status}`);
                }
            } catch (e) {
                if (docsApiSupported === true) throw e;
            }
        }

        // 2. Legacy fallback
        const user = CloudflareAuth.currentUser;
        let deletedDirectly = false;

        if (prevEntry && prevEntry.rowId !== undefined && prevEntry.rowId !== null && prevEntry.rowId !== '') {
            try {
                const delRes = await fetch(`${CLOUDFLARE_WORKER_URL}/api/items`, {
                    method: 'DELETE',
                    headers: buildHeaders(true),
                    body: JSON.stringify({
                        id: prevEntry.rowId,
                        type: 'flashcard',
                        user_id: user ? user.id : ''
                    })
                });
                if (delRes.ok) deletedDirectly = true;
            } catch (e) {}
        }

        const tombstoneEntry = {
            data: {},
            updatedAt: Date.now(),
            rowId: deletedDirectly ? null : (prevEntry ? prevEntry.rowId : null),
            deleted: true
        };
        col[docId] = tombstoneEntry;
        saveLocalCache();

        if (!deletedDirectly) {
            await pushDocToCloudflare(colPath, docId, tombstoneEntry);
        } else {
            pushDocToCloudflare(colPath, docId, tombstoneEntry).catch(() => {});
        }
        notifyColListeners(colPath);
        return true;
    }

    function makeDocSnapshot(colPath, docId) {
        const col = memStore[colPath] || {};
        const entry = col[docId];
        const exists = Boolean(entry && !entry.deleted);
        const dataCopy = exists ? deepClone(entry.data || {}) : undefined;
        return {
            id: String(docId),
            exists: exists,
            data: function () {
                return exists ? deepClone(dataCopy) : undefined;
            }
        };
    }

    function makeQuerySnapshot(colPath, orderField, orderDir, limitCount) {
        const col = memStore[colPath] || {};
        let docs = Object.keys(col)
            .filter((id) => col[id] && !col[id].deleted)
            .map((id) => makeDocSnapshot(colPath, id));

        if (orderField) {
            const mult = String(orderDir || 'asc').toLowerCase() === 'desc' ? -1 : 1;
            docs.sort((a, b) => {
                const va = a.data()[orderField];
                const vb = b.data()[orderField];
                if (va === undefined && vb === undefined) return 0;
                if (va === undefined) return 1;
                if (vb === undefined) return -1;
                if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * mult;
                return String(va).localeCompare(String(vb)) * mult;
            });
        }

        if (typeof limitCount === 'number' && limitCount > 0) {
            docs = docs.slice(0, limitCount);
        }

        return {
            docs: docs,
            empty: docs.length === 0,
            size: docs.length,
            forEach: function (cb) { docs.forEach(cb); }
        };
    }

    function notifyColListeners(colPath) {
        listeners.forEach((listener) => {
            if (listener.colPath === colPath) {
                try {
                    listener.emit();
                } catch (e) {
                    console.error('CloudflareDB listener error:', e);
                }
            }
        });
    }

    function notifyAllListeners() {
        listeners.forEach((listener) => {
            try {
                listener.emit();
            } catch (e) {
                console.error('CloudflareDB listener error:', e);
            }
        });
    }

    let pollIntervalId = null;
    function ensurePolling() {
        if (pollIntervalId || listeners.size === 0) return;
        pollIntervalId = setInterval(() => {
            if (listeners.size === 0) {
                clearInterval(pollIntervalId);
                pollIntervalId = null;
                return;
            }
            if (typeof document === 'undefined' || !document.hidden) {
                syncFromCloudflare(true);
            }
        }, 15000);
    }

    if (typeof global.addEventListener === 'function') {
        global.addEventListener('storage', (e) => {
            if (e && e.key === CACHE_STORAGE_KEY) {
                loadLocalCache();
                notifyAllListeners();
            }
        });
        global.addEventListener('online', () => {
            if (listeners.size > 0) syncFromCloudflare(true);
        });
    }

    function createDocRef(colPath, docId) {
        const cleanCol = String(colPath).replace(/^\/+|\/+$/g, '');
        const cleanId = String(docId);

        return {
            id: cleanId,
            path: `${cleanCol}/${cleanId}`,
            collection: function (subColName) {
                return createCollectionRef(`${cleanCol}/${cleanId}/${String(subColName).replace(/^\/+|\/+$/g, '')}`);
            },
            get: async function () {
                await syncFromCloudflare(false);
                return makeDocSnapshot(cleanCol, cleanId);
            },
            set: async function (data, opts) {
                const merge = Boolean(opts && opts.merge);
                const col = ensureCol(cleanCol);
                const prev = col[cleanId] && !col[cleanId].deleted ? col[cleanId] : null;
                const nextData = merge
                    ? resolveSentinels(data, prev ? prev.data : {})
                    : resolveSentinels(data, {});
                const entry = {
                    data: nextData,
                    updatedAt: Date.now(),
                    rowId: prev ? prev.rowId : null,
                    deleted: false
                };
                col[cleanId] = entry;
                saveLocalCache();
                notifyColListeners(cleanCol);
                await pushDocToCloudflare(cleanCol, cleanId, entry);
                return true;
            },
            update: async function (data) {
                const col = ensureCol(cleanCol);
                const prev = col[cleanId] && !col[cleanId].deleted ? col[cleanId] : null;
                const keys = data && typeof data === 'object' ? Object.keys(data) : [];
                const isViewIncrementOnly = cleanCol === 'teachers'
                    && keys.length === 1
                    && keys[0] === 'viewsCount'
                    && data.viewsCount
                    && data.viewsCount.__cfOp === 'increment';
                const nextData = resolveSentinels(data, prev ? prev.data : {});
                const entry = {
                    data: nextData,
                    updatedAt: Date.now(),
                    rowId: prev ? prev.rowId : null,
                    deleted: false
                };
                col[cleanId] = entry;
                saveLocalCache();
                notifyColListeners(cleanCol);
                await pushDocToCloudflare(cleanCol, cleanId, entry, isViewIncrementOnly);
                return true;
            },
            delete: async function () {
                const col = ensureCol(cleanCol);
                const prev = col[cleanId] || null;
                await deleteDocFromCloudflare(cleanCol, cleanId, prev);
                return true;
            },
            onSnapshot: function (onNext, onError) {
                let lastSig = null;
                const listener = {
                    colPath: cleanCol,
                    emit: function () {
                        const snap = makeDocSnapshot(cleanCol, cleanId);
                        const sig = JSON.stringify({ exists: snap.exists, data: snap.data() });
                        if (sig !== lastSig) {
                            lastSig = sig;
                            onNext(snap);
                        }
                    }
                };
                listeners.add(listener);
                ensurePolling();

                syncFromCloudflare(true)
                    .then(() => {
                        if (listeners.has(listener)) {
                            const snap = makeDocSnapshot(cleanCol, cleanId);
                            const sig = JSON.stringify({ exists: snap.exists, data: snap.data() });
                            if (sig !== lastSig) {
                                lastSig = sig;
                                onNext(snap);
                            }
                        }
                    })
                    .catch((err) => {
                        if (typeof onError === 'function') onError(err);
                    });

                return function unsubscribe() {
                    listeners.delete(listener);
                };
            }
        };
    }

    function createQueryRef(colPath, orderField, orderDir, limitCount) {
        const cleanCol = String(colPath).replace(/^\/+|\/+$/g, '');
        return {
            path: cleanCol,
            orderBy: function (field, dir) {
                return createQueryRef(cleanCol, field, dir || 'asc', limitCount);
            },
            limit: function (n) {
                return createQueryRef(cleanCol, orderField, orderDir, Number(n));
            },
            get: async function () {
                await syncFromCloudflare(false);
                return makeQuerySnapshot(cleanCol, orderField, orderDir, limitCount);
            },
            onSnapshot: function (onNext, onError) {
                let lastSig = null;
                const listener = {
                    colPath: cleanCol,
                    emit: function () {
                        const snap = makeQuerySnapshot(cleanCol, orderField, orderDir, limitCount);
                        const sig = JSON.stringify(snap.docs.map((d) => [d.id, d.data()]));
                        if (sig !== lastSig) {
                            lastSig = sig;
                            onNext(snap);
                        }
                    }
                };
                listeners.add(listener);
                ensurePolling();

                syncFromCloudflare(true)
                    .then(() => {
                        if (listeners.has(listener)) {
                            const snap = makeQuerySnapshot(cleanCol, orderField, orderDir, limitCount);
                            const sig = JSON.stringify(snap.docs.map((d) => [d.id, d.data()]));
                            if (sig !== lastSig) {
                                lastSig = sig;
                                onNext(snap);
                            }
                        }
                    })
                    .catch((err) => {
                        if (typeof onError === 'function') onError(err);
                    });

                return function unsubscribe() {
                    listeners.delete(listener);
                };
            }
        };
    }

    function createCollectionRef(colPath) {
        const cleanCol = String(colPath).replace(/^\/+|\/+$/g, '');
        const queryBase = createQueryRef(cleanCol, null, 'asc', null);
        return Object.assign(queryBase, {
            doc: function (docId) {
                const id = docId ? String(docId) : ('cf_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8));
                return createDocRef(cleanCol, id);
            },
            add: async function (data) {
                const newId = 'cf_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
                const ref = createDocRef(cleanCol, newId);
                await ref.set(data, { merge: false });
                return ref;
            }
        });
    }

    const CloudflareDB = {
        collection: createCollectionRef,
        batch: function () {
            const ops = [];
            return {
                set: function (docRef, data, opts) {
                    ops.push(() => docRef.set(data, opts));
                    return this;
                },
                update: function (docRef, data) {
                    ops.push(() => docRef.update(data));
                    return this;
                },
                delete: function (docRef) {
                    ops.push(() => docRef.delete());
                    return this;
                },
                commit: async function () {
                    for (let i = 0; i < ops.length; i++) {
                        await ops[i]();
                    }
                }
            };
        },
        sync: function (force) {
            return syncFromCloudflare(Boolean(force));
        },
        purgeLocalDoc: function (colPath, docId) {
            try {
                const cleanCol = String(colPath || '').replace(/^\/+|\/+$/g, '');
                const cleanId = String(docId || '').trim();
                if (!cleanCol || !cleanId || !memStore[cleanCol]) return;
                delete memStore[cleanCol][cleanId];
                saveLocalCache();
                notifyColListeners(cleanCol);
            } catch (e) {}
        },
        FieldValue: {
            arrayUnion: function () {
                return { __cfOp: 'arrayUnion', items: Array.prototype.slice.call(arguments) };
            },
            increment: function (n) {
                return { __cfOp: 'increment', value: Number(n) || 0 };
            },
            serverTimestamp: function () {
                return { __cfOp: 'serverTimestamp' };
            }
        },
        Timestamp: {
            now: function () {
                const ms = Date.now();
                return { seconds: Math.floor(ms / 1000), nanoseconds: (ms % 1000) * 1e6, ms: ms };
            },
            fromMillis: function (ms) {
                const num = Number(ms) || Date.now();
                return { seconds: Math.floor(num / 1000), nanoseconds: (num % 1000) * 1e6, ms: num };
            }
        }
    };

    // =========================================================================
    // 2. CLOUDFLARE AUTH ENGINE (window.CloudflareAuth)
    // =========================================================================
    const authCallbacks = new Set();

    function readCurrentCfUser() {
        try {
            if (global.CloudflareLessons && typeof global.CloudflareLessons.getCurrentUser === 'function') {
                const u = global.CloudflareLessons.getCurrentUser();
                if (u && (u.id || u.username)) {
                    return normalizeAuthUser(u);
                }
            }
            const raw = localStorage.getItem('parwarda_cf_user') || localStorage.getItem('parwarda_user');
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && (parsed.id || parsed.user_id || parsed.uid || parsed.username)) {
                    return normalizeAuthUser(parsed);
                }
            }
            const appUser = JSON.parse(localStorage.getItem('app_logged_in_user') || 'null');
            if (appUser && !appUser.isGuest && (appUser.id || appUser.uid)) {
                return normalizeAuthUser(appUser);
            }
        } catch (e) {}
        return null;
    }

    function normalizeAuthUser(raw) {
        if (!raw || typeof raw !== 'object') return null;
        const uid = String(raw.id || raw.uid || raw.user_id || raw.username || '');
        if (!uid) return null;
        const username = String(raw.username || '').trim();
        const role = String(raw.role || 'student').toLowerCase();
        const isAdmin = role === 'admin'
            || raw.isAdmin === true
            || localStorage.getItem('parwarda_admin_unlocked') === 'true';
        const displayName = raw.full_name || raw.fullName || raw.displayName || raw.name || username || 'بەکارهێنەر';
        return {
            uid: uid,
            id: uid,
            username: username,
            email: raw.email || (username ? `${username}@cloudflare.parwarda` : ''),
            displayName: String(displayName),
            full_name: String(displayName),
            role: isAdmin ? 'admin' : role,
            status: String(raw.status || 'approved'),
            isAdmin: isAdmin,
            isSubscribed: true,
            settings: raw.settings || {}
        };
    }

    function emitAuthChange() {
        const user = readCurrentCfUser();
        authCallbacks.forEach((cb) => {
            try { cb(user); } catch (e) { console.error('CloudflareAuth listener error:', e); }
        });
    }

    if (typeof global.addEventListener === 'function') {
        global.addEventListener('parwardaAuthChanged', emitAuthChange);
        global.addEventListener('storage', (e) => {
            if (!e || ['parwarda_cf_user', 'parwarda_user', 'parwarda_token', 'token', 'parwarda_admin_unlocked', 'app_logged_in_user'].includes(e.key)) {
                emitAuthChange();
            }
        });
    }

    const CloudflareAuth = {
        get currentUser() {
            return readCurrentCfUser();
        },
        getToken: getAuthToken,
        isAdmin: function (user) {
            try {
                if (localStorage.getItem('parwarda_admin_unlocked') === 'true') return true;
                if (localStorage.getItem('is_admin_mode_active') === 'true') return true;
            } catch (e) {}
            const u = user || readCurrentCfUser();
            if (!u) return false;
            return u.role === 'admin' || u.isAdmin === true;
        },
        onAuthStateChanged: function (callback) {
            if (typeof callback !== 'function') return function () {};
            authCallbacks.add(callback);
            Promise.resolve().then(() => {
                if (authCallbacks.has(callback)) {
                    try { callback(readCurrentCfUser()); } catch (e) {}
                }
            });
            return function unsubscribe() {
                authCallbacks.delete(callback);
            };
        },
        login: async function (username, password) {
            const payload = typeof username === 'object' ? username : { username: username, password: password };
            if (global.CloudflareLessons && typeof global.CloudflareLessons.loginAccount === 'function') {
                const u = await global.CloudflareLessons.loginAccount(payload);
                emitAuthChange();
                return normalizeAuthUser(u);
            }
            const res = await fetch(`${CLOUDFLARE_WORKER_URL}/api/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                body: JSON.stringify({
                    username: String(payload.username || '').trim(),
                    password: String(payload.password || '')
                })
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data.error || data.message || 'یوزەرنەیم یان پاسوۆرد خەلەتە.');
            }
            if (data.token) {
                safeLocalStorageSet('parwarda_token', data.token);
                safeLocalStorageSet('token', data.token);
            }
            const userObj = data.user || data;
            safeLocalStorageSet('parwarda_user', JSON.stringify(userObj));
            safeLocalStorageSet('parwarda_cf_user', JSON.stringify(userObj));
            if (userObj && userObj.role === 'admin') {
                safeLocalStorageSet('parwarda_admin_unlocked', 'true');
                safeLocalStorageSet('is_admin_mode_active', 'true');
            }
            global.dispatchEvent(new CustomEvent('parwardaAuthChanged', { detail: userObj }));
            return normalizeAuthUser(userObj);
        },
        refreshMe: async function () {
            const token = getAuthToken();
            if (!token) return null;
            try {
                const res = await fetch(`${CLOUDFLARE_WORKER_URL}/api/me`, {
                    headers: { 'Authorization': 'Bearer ' + token, 'Accept': 'application/json' }
                });
                if (res.status === 401) {
                    await CloudflareAuth.signOut();
                    return null;
                }
                if (!res.ok) return readCurrentCfUser();
                const d = await res.json();
                if (d && d.user) {
                    if (global.CloudflareLessons && typeof global.CloudflareLessons.setCurrentUser === 'function') {
                        global.CloudflareLessons.setCurrentUser(d.user);
                    } else {
                        safeLocalStorageSet('parwarda_user', JSON.stringify(d.user));
                        safeLocalStorageSet('parwarda_cf_user', JSON.stringify(d.user));
                        emitAuthChange();
                    }
                    return normalizeAuthUser(d.user);
                }
            } catch (e) {}
            return readCurrentCfUser();
        },
        signOut: async function () {
            if (global.CloudflareLessons && typeof global.CloudflareLessons.logoutUser === 'function') {
                global.CloudflareLessons.logoutUser({ skipRedirect: true });
            } else {
                [
                    'parwarda_token', 'token', 'parwarda_user', 'parwarda_cf_user',
                    'app_logged_in_user', 'app_user_profile', 'app_learn_current_teacher',
                    'app_learn_user_role', 'parwarda_admin_unlocked', 'is_admin_mode_active'
                ].forEach((k) => {
                    try { localStorage.removeItem(k); } catch (e) {}
                });
                global.dispatchEvent(new CustomEvent('parwardaAuthChanged', { detail: null }));
            }
            emitAuthChange();
        }
    };

    // =========================================================================
    // 3. CLOUDFLARE R2 STORAGE ENGINE (window.CloudflareStorage)
    // =========================================================================
    function resolveR2Url(keyOrUrl) {
        if (!keyOrUrl || typeof keyOrUrl !== 'string') return '';
        const trimmed = keyOrUrl.trim();
        if (!trimmed) return '';
        if (/^(https?:\/\/|data:|blob:)/i.test(trimmed)) return trimmed;
        const cleaned = trimmed.replace(/^\/+/, '');
        return `${CLOUDFLARE_WORKER_URL}/${encodeURIComponent(cleaned).replace(/%2F/g, '/')}`;
    }

    const CloudflareStorage = {
        resolveUrl: resolveR2Url,
        uploadFile: async function (file, folder) {
            const token = getAuthToken();
            if (!token) {
                throw new Error('تکایە سەرەتا ب هەژمارا Cloudflare بچۆ ژوور (Login).');
            }
            const formData = new FormData();
            formData.append('file', file);
            formData.append('folder', folder || 'uploads');

            const res = await fetch(`${CLOUDFLARE_WORKER_URL}/api/upload`, {
                method: 'POST',
                headers: { 'Authorization': 'Bearer ' + token },
                body: formData
            });

            const text = await res.text();
            let data = {};
            try { data = text ? JSON.parse(text) : {}; } catch (e) { data = { error: text }; }

            if (!res.ok) {
                throw new Error(data.error || data.message || `Cloudflare R2 Upload HTTP ${res.status}`);
            }

            const key = data.fileKey || data.key || '';
            const url = resolveR2Url(data.url || key);
            return { key: key, url: url, raw: data };
        },
        findImageUrl: async function (folder, id) {
            const extensions = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
            for (let i = 0; i < extensions.length; i++) {
                const candidate = resolveR2Url(`${folder}/${id}.${extensions[i]}`);
                try {
                    const res = await fetch(candidate, { method: 'HEAD' });
                    if (res.ok) return candidate;
                } catch (e) {}
            }
            return null;
        }
    };

    // Export cleanly to window
    global.CloudflareDB = CloudflareDB;
    global.CloudflareAuth = CloudflareAuth;
    global.CloudflareStorage = CloudflareStorage;
    global.db = CloudflareDB;
    global.auth = CloudflareAuth;
    global.storage = CloudflareStorage;
})(typeof window !== 'undefined' ? window : globalThis);
