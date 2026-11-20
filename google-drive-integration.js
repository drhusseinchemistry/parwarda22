/**
 * Cloudflare Cloud Storage & Backup Service (R2 + D1)
 * Replaces legacy Firebase + Google Drive backup/file integration while keeping
 * full API compatibility on window.GoogleDriveService and window.CloudflareBackupService.
 */

(function (window) {
    'use strict';

    const APP_BACKUP_FOLDER_NAME = 'cf_backups';
    const LOCAL_BACKUPS_INDEX_KEY = 'app_cf_backups_index_v1';
    const authListeners = [];

    function getAuth() {
        return window.CloudflareAuth || null;
    }

    function getDb() {
        return window.CloudflareDB || null;
    }

    function getStorage() {
        return window.CloudflareStorage || null;
    }

    function getCurrentUser() {
        const auth = getAuth();
        return auth ? auth.currentUser : null;
    }

    function getAccessToken() {
        const auth = getAuth();
        if (auth && typeof auth.getToken === 'function') {
            return auth.getToken() || null;
        }
        try {
            return localStorage.getItem('parwarda_token') || localStorage.getItem('token') || null;
        } catch (e) {
            return null;
        }
    }

    function notifyAuthListeners() {
        const payload = { user: getCurrentUser(), token: getAccessToken() };
        authListeners.forEach((fn) => {
            try { fn(payload); } catch (e) { console.error(e); }
        });
    }

    function initAuth() {
        const auth = getAuth();
        if (auth && typeof auth.onAuthStateChanged === 'function') {
            auth.onAuthStateChanged(() => {
                notifyAuthListeners();
            });
        }
        window.addEventListener('parwardaAuthChanged', notifyAuthListeners);
    }

    async function signInWithGoogle() {
        const user = getCurrentUser();
        const token = getAccessToken();
        if (user && token) {
            notifyAuthListeners();
            return { user, accessToken: token };
        }
        if (typeof window.showAppToast === 'function') {
            window.showAppToast('تکایە سەرەتا ب هەژمارا Cloudflare بچۆ ژوور.', 'warning');
        }
        window.location.href = 'login.html';
        throw new Error('NOT_AUTHENTICATED');
    }

    async function signOut() {
        const auth = getAuth();
        if (auth && typeof auth.signOut === 'function') {
            await auth.signOut();
        }
        notifyAuthListeners();
    }

    function onAuthStateChanged(callback) {
        authListeners.push(callback);
        try {
            callback({ user: getCurrentUser(), token: getAccessToken() });
        } catch (e) {}
        return () => {
            const idx = authListeners.indexOf(callback);
            if (idx > -1) authListeners.splice(idx, 1);
        };
    }

    function readLocalBackupIndex() {
        try {
            const parsed = JSON.parse(localStorage.getItem(LOCAL_BACKUPS_INDEX_KEY) || '[]');
            return Array.isArray(parsed) ? parsed : [];
        } catch (e) {
            return [];
        }
    }

    function writeLocalBackupIndex(list) {
        try {
            localStorage.setItem(LOCAL_BACKUPS_INDEX_KEY, JSON.stringify(list || []));
        } catch (e) {}
    }

    function dataURLtoBlob(dataurl) {
        if (!dataurl || typeof dataurl !== 'string' || !dataurl.includes(',')) return null;
        try {
            const arr = dataurl.split(',');
            const mimeMatch = arr[0].match(/:(.*?);/);
            const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
            const bstr = atob(arr[1]);
            let n = bstr.length;
            const u8arr = new Uint8Array(n);
            while (n--) {
                u8arr[n] = bstr.charCodeAt(n);
            }
            return new Blob([u8arr], { type: mime });
        } catch (e) {
            console.warn('Error converting dataURL to Blob:', e);
            return null;
        }
    }

    async function getOrCreateAppFolder() {
        return APP_BACKUP_FOLDER_NAME;
    }

    async function uploadFile({ name, content, mimeType = 'text/html', folderId = null, description = '' }) {
        const token = getAccessToken();
        if (!token) throw new Error('تکایە سەرەتا ب هەژمارا Cloudflare بچۆ ژوور.');

        const storage = getStorage();
        const db = getDb();
        const folder = folderId || APP_BACKUP_FOLDER_NAME;

        const blob = content instanceof Blob
            ? content
            : new Blob([typeof content === 'string' ? content : JSON.stringify(content, null, 2)], { type: mimeType });
        const fileObj = new File([blob], name || `file_${Date.now()}.dat`, { type: mimeType });

        let uploadedUrl = '';
        let uploadedKey = '';
        if (storage && typeof storage.uploadFile === 'function') {
            const uploaded = await storage.uploadFile(fileObj, folder);
            uploadedUrl = uploaded.url;
            uploadedKey = uploaded.key;
        }

        const recordId = 'cf_file_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
        const nowIso = new Date().toISOString();
        const fileRecord = {
            id: recordId,
            name: fileObj.name,
            mimeType: mimeType,
            size: blob.size,
            description: description || 'Cloudflare R2 File',
            modifiedTime: nowIso,
            fileKey: uploadedKey,
            webViewLink: uploadedUrl,
            webContentLink: uploadedUrl,
            userEmail: (getCurrentUser() && (getCurrentUser().username || getCurrentUser().email)) || ''
        };

        if (db) {
            await db.collection('cf_backups').doc(recordId).set(fileRecord, { merge: true });
        }

        const localList = readLocalBackupIndex().filter((f) => f.id !== recordId);
        localList.unshift(fileRecord);
        writeLocalBackupIndex(localList.slice(0, 150));

        return fileRecord;
    }

    async function listFiles(options = {}) {
        const files = await listAppBackups();
        let filtered = files.slice();

        if (options.search && options.search.trim()) {
            const q = options.search.trim().toLowerCase();
            filtered = filtered.filter((f) => String(f.name || '').toLowerCase().includes(q));
        }

        if (options.filterType && options.filterType !== 'all') {
            filtered = filtered.filter((f) => {
                const m = String(f.mimeType || '').toLowerCase();
                if (options.filterType === 'pdf') return m.includes('pdf');
                if (options.filterType === 'slide') return m.includes('presentation') || m.includes('powerpoint') || m.includes('html');
                if (options.filterType === 'doc') return m.includes('document') || m.includes('word') || m.includes('text') || m.includes('json');
                if (options.filterType === 'image') return m.startsWith('image/');
                return true;
            });
        }

        const pageSize = Number(options.pageSize) || 50;
        return { files: filtered.slice(0, pageSize) };
    }

    async function getFileContent(fileId) {
        const db = getDb();
        let rec = null;
        if (db) {
            try {
                const snap = await db.collection('cf_backups').doc(String(fileId)).get();
                if (snap.exists) rec = snap.data();
            } catch (e) {}
        }
        if (!rec) {
            rec = readLocalBackupIndex().find((f) => String(f.id) === String(fileId));
        }
        if (!rec) throw new Error('فایل نەهاتە دیتن.');

        if (rec.webContentLink || rec.webViewLink) {
            const res = await fetch(rec.webContentLink || rec.webViewLink);
            if (res.ok) return await res.blob();
        }
        if (rec.backupJson) {
            return new Blob([rec.backupJson], { type: 'application/json' });
        }
        throw new Error('ناڤەرۆکا فایلی نەهاتە بارکرن.');
    }

    async function deleteFile(fileId) {
        const db = getDb();
        if (db) {
            await db.collection('cf_backups').doc(String(fileId)).delete();
        }
        const remaining = readLocalBackupIndex().filter((f) => String(f.id) !== String(fileId));
        writeLocalBackupIndex(remaining);
        return true;
    }

    function showDestructiveConfirmDialog({ title, message, itemName, onConfirm, onCancel }) {
        let existing = document.getElementById('gdrive-confirm-modal');
        if (existing) existing.remove();

        const lang = (function () {
            try {
                const raw = localStorage.getItem('userLanguage') || localStorage.getItem('app_active_language') || 'ku_ba';
                return typeof window.normalizeLangCode === 'function' ? window.normalizeLangCode(raw, 'ku_ba') : raw;
            } catch (e) { return 'ku_ba'; }
        })();

        const labels = {
            ku_ba: { title: 'پشتڕاستکرنا ژێبرنێ ژ Cloudflare', msg: 'تۆ پشتڕاستی کو دڤێی ڤی فایلی ژ Cloudflare ژێببەی؟ ئەڤ کارە نا زڤریت.', cancel: 'پەشیمانبوون', del: 'بەلێ، ژێببە', deleting: 'دهێتە ژێبرن...' },
            ku_so: { title: 'دڵنیابوونەوە لە سڕینەوە لە Cloudflare', msg: 'ئایا دڵنیایت دەتەوێت ئەم فایلە لە Cloudflare بسڕیتەوە؟', cancel: 'پاشگەزبوونەوە', del: 'بەڵێ، بسڕەوە', deleting: 'دەسڕێتەوە...' },
            ar: { title: 'تأكيد الحذف من Cloudflare', msg: 'هل أنت متأكد من حذف هذا الملف من Cloudflare؟ لا يمكن التراجع.', cancel: 'إلغاء', del: 'نعم، احذف', deleting: 'جاري الحذف...' },
            en: { title: 'Confirm Cloudflare Delete', msg: 'Are you sure you want to delete this file from Cloudflare? This action cannot be undone.', cancel: 'Cancel', del: 'Yes, Delete', deleting: 'Deleting...' },
            syr: { title: 'ܫܪܪܐ ܕܠܚܝܐ ܡܢ Cloudflare', msg: 'ܫܪܝܪܐ ܝܘܬ ܕܒܥܝܬ ܠܠܚܝܐ ܕܗܢܐ ܦܝܠܐ ܡܢ Cloudflare؟', cancel: 'ܒܛܠ', del: 'ܐܝܢ، ܠܚܝ', deleting: 'ܡܠܚܐ...' }
        }[lang] || { title: 'پشتڕاستکرنا ژێبرنێ ژ Cloudflare', msg: 'تۆ پشتڕاستی کو دڤێی ڤی فایلی ژێببەی؟', cancel: 'پەشیمانبوون', del: 'بەلێ، ژێببە', deleting: 'دهێتە ژێبرن...' };

        const dir = document.documentElement.getAttribute('dir') || (lang === 'en' ? 'ltr' : 'rtl');
        const modal = document.createElement('div');
        modal.id = 'gdrive-confirm-modal';
        modal.setAttribute('dir', dir);
        modal.style.cssText = `
            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(0, 0, 0, 0.75); backdrop-filter: blur(4px);
            display: flex; align-items: center; justify-content: center;
            z-index: 99999; font-family: inherit; padding: 15px;
        `;

        modal.innerHTML = `
            <div style="background: var(--surface-color, #1e293b); color: var(--primary-text, #f8fafc); border: 1px solid var(--border-color, #334155); border-radius: 16px; max-width: 440px; width: 100%; padding: 24px; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.5); text-align: start;">
                <div style="width: 50px; height: 50px; border-radius: 50%; background: rgba(239, 68, 68, 0.15); color: #ef4444; display: flex; align-items: center; justify-content: center; font-size: 1.5rem; margin-bottom: 16px;">
                    <i class="fas fa-exclamation-triangle"></i>
                </div>
                <h3 style="margin: 0 0 10px; font-size: 1.25rem; font-weight: 700; color: #ef4444;">
                    ${title || labels.title}
                </h3>
                <p style="margin: 0 0 14px; color: var(--secondary-text, #94a3b8); font-size: 0.95rem; line-height: 1.6;">
                    ${message || labels.msg}
                </p>
                ${itemName ? `<div style="background: rgba(0,0,0,0.25); border: 1px solid rgba(255,255,255,0.08); padding: 10px 14px; border-radius: 8px; margin-bottom: 20px; font-size: 0.88rem; color: #38bdf8; word-break: break-all;"><i class="fas fa-file"></i> ${itemName}</div>` : ''}
                <div style="display: flex; gap: 12px; justify-content: flex-end;">
                    <button id="gdrive-confirm-cancel-btn" style="padding: 10px 18px; border-radius: 10px; border: 1px solid var(--border-color, #475569); background: transparent; color: var(--primary-text, #f8fafc); cursor: pointer; font-family: inherit; font-size: 0.9rem;">
                        ${labels.cancel}
                    </button>
                    <button id="gdrive-confirm-delete-btn" style="padding: 10px 20px; border-radius: 10px; border: none; background: #dc2626; color: #ffffff; cursor: pointer; font-weight: 600; font-family: inherit; font-size: 0.9rem; display: flex; align-items: center; gap: 8px;">
                        <i class="fas fa-trash-alt"></i> ${labels.del}
                    </button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        const cancelBtn = modal.querySelector('#gdrive-confirm-cancel-btn');
        const deleteBtn = modal.querySelector('#gdrive-confirm-delete-btn');

        cancelBtn.addEventListener('click', () => {
            modal.remove();
            if (onCancel) onCancel();
        });

        deleteBtn.addEventListener('click', async () => {
            deleteBtn.disabled = true;
            deleteBtn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> ${labels.deleting}`;
            try {
                if (onConfirm) await onConfirm();
            } finally {
                modal.remove();
            }
        });
    }

    async function backupEducationalItem(item, rawFileBlobOrData = null) {
        const token = getAccessToken();
        if (!token) {
            console.warn('Cloudflare session not active, backup skipped for item:', item && item.id);
            return null;
        }

        const storage = getStorage();
        const db = getDb();
        const user = getCurrentUser();
        const typeLabel = item.type ? String(item.type).toUpperCase() : 'MALZAMA';
        const gradeName = item.grade ? `پۆلا ${item.grade}` : 'گشتی';
        const cleanTitle = (item.title || item.name || 'وانە').replace(/[\\/:*?"<>|]/g, '-');
        const fileName = `[${typeLabel}] [${gradeName}] ${cleanTitle}.json`;

        const backupPayload = {
            version: '3.0-cloudflare',
            app: 'chemistry-educational-platform',
            backupAt: new Date().toISOString(),
            item: {
                ...item,
                backedUpBy: user ? (user.username || user.email || user.id) : 'user'
            }
        };

        const contentStr = JSON.stringify(backupPayload, null, 2);
        const jsonFile = new File([new Blob([contentStr], { type: 'application/json' })], fileName, { type: 'application/json' });

        let uploadedUrl = '';
        let uploadedKey = '';
        if (storage && typeof storage.uploadFile === 'function') {
            const uploaded = await storage.uploadFile(jsonFile, APP_BACKUP_FOLDER_NAME);
            uploadedUrl = uploaded.url;
            uploadedKey = uploaded.key;
        }

        let companionUrl = null;
        if (rawFileBlobOrData || (item.fileData && typeof item.fileData === 'string' && item.fileData.startsWith('data:'))) {
            try {
                const blob = rawFileBlobOrData instanceof Blob ? rawFileBlobOrData : dataURLtoBlob(item.fileData);
                if (blob && storage && typeof storage.uploadFile === 'function') {
                    const rawExt = item.fileType || 'pdf';
                    const rawFile = new File([blob], `[FILE]_${cleanTitle}.${rawExt}`, { type: blob.type || 'application/octet-stream' });
                    const rawUp = await storage.uploadFile(rawFile, APP_BACKUP_FOLDER_NAME);
                    companionUrl = rawUp.url;
                }
            } catch (e) {
                console.warn('Companion Cloudflare R2 upload notice:', e);
            }
        }

        const backupId = 'bkp_' + String(item.id);
        const nowIso = new Date().toISOString();
        const backupDoc = {
            id: backupId,
            itemId: String(item.id),
            name: fileName,
            mimeType: 'application/json',
            itemType: item.type || 'malzama',
            title: item.title || item.name || 'وانە',
            grade: String(item.grade || '12'),
            subject: item.subject || 'کیمیا',
            chapter: item.chapter || '',
            description: `پاشکەفتنا Cloudflare: ${item.title || item.name} | ${gradeName}`,
            fileKey: uploadedKey,
            webViewLink: uploadedUrl,
            webContentLink: uploadedUrl,
            companionUrl: companionUrl,
            userEmail: user ? (user.username || user.email || '') : '',
            modifiedTime: nowIso,
            backupAt: nowIso,
            backupJson: contentStr.length <= 45000 ? contentStr : null
        };

        if (db) {
            await db.collection('cf_backups').doc(backupId).set(backupDoc, { merge: true });
            await db.collection('educational_content').doc(String(item.id)).set({
                cloudflareBackup: {
                    synced: true,
                    fileId: backupId,
                    url: uploadedUrl,
                    backupAt: nowIso
                }
            }, { merge: true }).catch(() => {});
        }

        const localBackups = readLocalBackupIndex().filter((b) => b.id !== backupId);
        localBackups.unshift(backupDoc);
        writeLocalBackupIndex(localBackups.slice(0, 150));

        return backupDoc;
    }

    async function listAppBackups() {
        const db = getDb();
        if (db) {
            try {
                const snap = await db.collection('cf_backups').orderBy('modifiedTime', 'desc').limit(100).get();
                if (snap && !snap.empty) {
                    const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
                    writeLocalBackupIndex(docs);
                    return docs;
                }
            } catch (e) {
                console.warn('Error listing Cloudflare backups:', e);
            }
        }
        return readLocalBackupIndex();
    }

    async function restoreItemFromDrive(backupFileId) {
        const db = getDb();
        let rec = null;
        if (db) {
            try {
                const snap = await db.collection('cf_backups').doc(String(backupFileId)).get();
                if (snap.exists) rec = snap.data();
            } catch (e) {}
        }
        if (!rec) {
            rec = readLocalBackupIndex().find((f) => String(f.id) === String(backupFileId));
        }
        if (!rec) {
            throw new Error('فایلا پاشکەفتێ د Cloudflare دا نەهاتە دیتن.');
        }

        let text = rec.backupJson || '';
        if (!text && (rec.webContentLink || rec.webViewLink)) {
            const res = await fetch(rec.webContentLink || rec.webViewLink);
            if (!res.ok) throw new Error(`Failed to download backup from Cloudflare R2 (${res.status})`);
            text = await res.text();
        }

        let parsed = null;
        try {
            parsed = JSON.parse(text);
        } catch (e) {
            throw new Error('فایلا پاشکەفتێ شێوازێ JSON نینە یان تێکچوویە.');
        }

        const item = parsed.item || parsed;
        if (!item || !item.id) {
            throw new Error('داتایا وانێ د ڤێ فایلێ دا نەهاتە دیتن.');
        }

        if (window.EducationalData) {
            const store = window.EducationalData;
            if (item.type === 'video' || item.youtubeUrl) {
                store.saveVideo({ ...item, status: 'approved' });
            } else if (item.type === 'quiz' || item.options) {
                store.saveQuiz({ ...item, status: 'approved' });
            } else {
                store.saveMalzama({ ...item, status: 'approved' });
            }
        }

        if (db) {
            await db.collection('educational_content').doc(String(item.id)).set({
                ...item,
                status: 'approved',
                restoredFromCloudflareAt: new Date().toISOString()
            }, { merge: true }).catch(() => {});
        }

        window.dispatchEvent(new CustomEvent('educationalItemRestored', { detail: { item } }));
        return item;
    }

    async function restoreAllDeletedItems() {
        const files = await listAppBackups();
        if (!files || files.length === 0) return 0;

        const store = window.EducationalData;
        const currentVids = store ? store.getAllVideos(false, null, true) : [];
        const currentQzs = store ? store.getAllQuizzes(false, null, true) : [];
        const currentMlzs = store ? store.getAllMalzamas(false, null, true) : [];
        const activeIds = new Set([
            ...currentVids.map((v) => v.id),
            ...currentQzs.map((q) => q.id),
            ...currentMlzs.map((m) => m.id)
        ]);

        let restoredCount = 0;
        for (const f of files) {
            if (f.name && f.name.endsWith('.json')) {
                try {
                    const restoredItem = await restoreItemFromDrive(f.id);
                    if (!activeIds.has(restoredItem.id)) {
                        restoredCount++;
                    }
                } catch (e) {
                    console.warn('Skipped non-restorable Cloudflare backup:', f.name);
                }
            }
        }
        return restoredCount;
    }

    if (typeof window !== 'undefined') {
        window.addEventListener('DOMContentLoaded', () => {
            initAuth();
        });
    }

    const serviceApi = {
        initAuth,
        signInWithGoogle,
        signOut,
        getAccessToken,
        getCurrentUser,
        onAuthStateChanged,
        listFiles,
        getFileContent,
        uploadFile,
        deleteFile,
        showDestructiveConfirmDialog,
        getOrCreateAppFolder,
        backupEducationalItem,
        listAppBackups,
        restoreItemFromDrive,
        restoreAllDeletedItems,
        APP_BACKUP_FOLDER_NAME
    };

    window.CloudflareBackupService = serviceApi;
    window.GoogleDriveService = serviceApi;
})(window);
