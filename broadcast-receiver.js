// =========================================================================
// Universal Admin Broadcasts & Lock-Screen Push Notification Receiver
// Supports 5 Languages (ku_ba, ku_so, ar, en, syr) + Logical RTL/LTR Layout
// =========================================================================
(function () {
  if (typeof window === 'undefined' || window.__adminBroadcastReceiverLoaded) return;
  window.__adminBroadcastReceiverLoaded = true;

  const SEEN_STORAGE_KEY = 'parwarda_seen_admin_broadcasts_v1';
  const BROADCASTS_CACHE_KEY = 'parwarda_cached_broadcasts_v1';
  const PROMPT_DISMISS_KEY = 'parwarda_push_prompt_dismissed_at';
  const isAdminPanelPage = /admin-panel\.html/i.test(window.location.pathname || '');
  const isAuthPage = /(login|register)\.html/i.test(window.location.pathname || '');

  function loadCachedBroadcasts() {
    try {
      const raw = localStorage.getItem(BROADCASTS_CACHE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function saveCachedBroadcasts(list) {
    try {
      const safe = Array.isArray(list) ? list.slice(0, 60) : [];
      localStorage.setItem(BROADCASTS_CACHE_KEY, JSON.stringify(safe));
    } catch (e) {}
  }

  let swRegistration = null;
  let ws = null;
  let wsReconnectTimer = null;
  let wsPingTimer = null;
  let wsRetryAttempt = 0;
  let broadcastsList = loadCachedBroadcasts();
  let activeBroadcastId = null;
  let deferredOnVisitShow = false;

  function normLang(raw, fb = 'ku_ba') {
    if (typeof window.normalizeLangCode === 'function') return window.normalizeLangCode(raw, fb);
    const s = String(raw || '').trim().toLowerCase();
    if (s === 'ku_ba' || s === 'ku_so' || s === 'ar' || s === 'en' || s === 'syr') return s;
    return fb;
  }

  function getActiveLang() {
    try {
      const stored = localStorage.getItem('userLanguage') || localStorage.getItem('app_active_language');
      if (stored) return normLang(stored, 'ku_ba');
    } catch (e) {}
    return 'ku_ba';
  }

  function getLocale() {
    const map = { ku_ba: 'ku-Arab-IQ', ku_so: 'ckb-IQ', ar: 'ar-IQ', en: 'en-US', syr: 'ar-IQ' };
    return map[getActiveLang()] || 'ku-Arab-IQ';
  }

  const BR_UI = {
    ku_ba: {
      modalTitle: 'پەیام ژ ئەدمینی',
      senderDefault: 'ئەدمین',
      allMsgs: 'هەمی پەیام',
      pushBanner: 'بۆ وەرگرتنا ریسالێن ئێکسەر لسەر شاشەیا موبایلێ (ئەگەر شاشە قفل ژی بیت)، ئاگەهداریان چالاک بکە:',
      enablePush: 'چالاککرنا ئاگەهداریان',
      modeImmediate: 'ئێکسەر / سەرشاشە ⚡',
      modeInSite: 'پەیامێ ناڤ سایتی 📩',
      ytLabel: 'ڤیدیۆیا یوتیوب',
      openYt: 'ڤەکرن ل YouTube',
      linkAtt: 'لینکێ هاوپێچ:',
      openLink: 'ڤەکرنا لینکی',
      pdfPreview: 'پێشبینینا PDF ل ڤێرە',
      fileDefault: 'فایل',
      openBtn: 'ڤەکرن',
      saveBtn: 'داگرتن / هەلگرتن',
      noContent: 'ناڤەرۆکەک تۆمارکری نینە.',
      inboxTitle: 'سندووقا ریسالێن ئەدمینی',
      inboxSub: 'هەمی پەیام، لینک، ڤیدیۆ، دەنگ و فایلێن ژ لایێ ئەدمینی ڤە هاتینە هنارتن',
      inboxEmpty: 'هێشتا چ ریسال ژ ئەدمینی نەهاتینە.',
      newBadge: 'نوو',
      floatingTitle: 'ریسالێن ئەدمینی',
      optInText: 'ئاگەهداریێن سەرشاشەی چالاک بکە دا ریسالێن ئەدمینی ئێکسەر بگەهنە سەر موبایلا تە (ئەگەر شاشە قفل ژی بیت)!',
      optInBtn: 'چالاککرن ئێکسەر 🔔',
      kindVideo: 'ڤیدیۆ',
      kindAudio: 'دەنگ',
      kindImage: 'وێنە',
      kindFile: 'فایل',
      notifFallbackTitle: 'ئاگەهداری ژ ئەدمینی 🔔',
      notifFallbackFile: 'فایل هاتە هنارتن: ',
      notifFallbackBody: 'پەیامەکێ نوو ژ ئەدمینی گەهشت.'
    },
    ku_so: {
      modalTitle: 'پەیام لە ئەدمینەوە',
      senderDefault: 'ئەدمین',
      allMsgs: 'هەموو پەیامەکان',
      pushBanner: 'بۆ وەرگرتنی ئاگادارکردنەوە لەسەر شاشەی مۆبایل (تەنانەت لە کاتی قوفڵبوونیشدا)، ئاگادارکردنەوە چالاک بکە:',
      enablePush: 'چالاککردنی ئاگادارکردنەوە',
      modeImmediate: 'دەستبەجێ / سەرشاشە ⚡',
      modeInSite: 'پەیامی ناو سایت 📩',
      ytLabel: 'ڤیدیۆی یوتیوب',
      openYt: 'کردنەوە لە YouTube',
      linkAtt: 'لینکی هاوپێچ:',
      openLink: 'کردنەوەی لینک',
      pdfPreview: 'پێشبینینی PDF لێرەدا',
      fileDefault: 'فایل',
      openBtn: 'کردنەوە',
      saveBtn: 'داگرتن / پاشەکەوت',
      noContent: 'هیچ ناوەڕۆکێک تۆمار نەکراوە.',
      inboxTitle: 'سندووقی پەیامەکانی ئەدمین',
      inboxSub: 'هەموو پەیام، لینک، ڤیدیۆ، دەنگ و فایلەکانی لەلایەن ئەدمینەوە نێردراون',
      inboxEmpty: 'هێشتا هیچ پەیامێک لە ئەدمینەوە نەهاتووە.',
      newBadge: 'نوێ',
      floatingTitle: 'پەیامەکانی ئەدمین',
      optInText: 'ئاگادارکردنەوەکان چالاک بکە بۆ ئەوەی پەیامەکانی ئەدمین دەستبەجێ بگەنە مۆبایلەکەت!',
      optInBtn: 'چالاککردن دەستبەجێ 🔔',
      kindVideo: 'ڤیدیۆ',
      kindAudio: 'دەنگ',
      kindImage: 'وێنە',
      kindFile: 'فایل',
      notifFallbackTitle: 'ئاگاداری لە ئەدمینەوە 🔔',
      notifFallbackFile: 'فایل نێردرا: ',
      notifFallbackBody: 'پەیامێکی نوێ لە ئەدمینەوە گەیشت.'
    },
    ar: {
      modalTitle: 'رسالة من الإدارة',
      senderDefault: 'الإدارة',
      allMsgs: 'جميع الرسائل',
      pushBanner: 'لتلقي إشعارات الإدارة فوراً على شاشة الهاتف (حتى عند القفل)، قم بتفعيل الإشعارات:',
      enablePush: 'تفعيل الإشعارات',
      modeImmediate: 'فوري / على الشاشة ⚡',
      modeInSite: 'رسالة داخل الموقع 📩',
      ytLabel: 'فيديو يوتيوب',
      openYt: 'فتح في YouTube',
      linkAtt: 'الرابط المرفق:',
      openLink: 'فتح الرابط',
      pdfPreview: 'معاينة PDF هنا',
      fileDefault: 'ملف',
      openBtn: 'فتح',
      saveBtn: 'تحميل / حفظ',
      noContent: 'لا يوجد محتوى مسجل.',
      inboxTitle: 'صندوق رسائل الإدارة',
      inboxSub: 'جميع الرسائل والروابط والفيديوهات والملفات المرسلة من الإدارة',
      inboxEmpty: 'لم تصل أي رسائل من الإدارة بعد.',
      newBadge: 'جديد',
      floatingTitle: 'رسائل الإدارة',
      optInText: 'فعّل إشعارات الشاشة لتصلك تنبيهات الإدارة فوراً على هاتفك حتى عند قفل الشاشة!',
      optInBtn: 'تفعيل الآن 🔔',
      kindVideo: 'فيديو',
      kindAudio: 'صوت',
      kindImage: 'صورة',
      kindFile: 'ملف',
      notifFallbackTitle: 'إشعار من الإدارة 🔔',
      notifFallbackFile: 'تم إرسال ملف: ',
      notifFallbackBody: 'وصلت رسالة جديدة من الإدارة.'
    },
    en: {
      modalTitle: 'Admin Message',
      senderDefault: 'Admin',
      allMsgs: 'All Messages',
      pushBanner: 'Enable notifications to receive instant admin alerts even when your screen is locked:',
      enablePush: 'Enable Notifications',
      modeImmediate: 'Instant / Popup ⚡',
      modeInSite: 'In-App Message 📩',
      ytLabel: 'YouTube Video',
      openYt: 'Open on YouTube',
      linkAtt: 'Attached Link:',
      openLink: 'Open Link',
      pdfPreview: 'PDF Preview Here',
      fileDefault: 'File',
      openBtn: 'Open',
      saveBtn: 'Download / Save',
      noContent: 'No content recorded.',
      inboxTitle: 'Admin Broadcast Inbox',
      inboxSub: 'All messages, links, videos, audio and files sent by the admin',
      inboxEmpty: 'No admin broadcasts yet.',
      newBadge: 'NEW',
      floatingTitle: 'Admin Broadcasts',
      optInText: 'Enable push notifications so admin broadcasts reach your device immediately!',
      optInBtn: 'Enable Now 🔔',
      kindVideo: 'Video',
      kindAudio: 'Audio',
      kindImage: 'Image',
      kindFile: 'File',
      notifFallbackTitle: 'Admin Notification 🔔',
      notifFallbackFile: 'File sent: ',
      notifFallbackBody: 'A new message arrived from the admin.'
    },
    syr: {
      modalTitle: 'ܐܓܪܬܐ ܡܢ ܡܕܒܪܢܐ',
      senderDefault: 'ܡܕܒܪܢܐ',
      allMsgs: 'ܟܠܗܝܢ ܐܓܪ̈ܬܐ',
      pushBanner: 'ܠܩܒܠܬܐ ܕܡܘܕܥܢܘ̈ܬܐ ܡܚܕܐ ܥܠ ܡܘܒܝܠܟ، ܦܥܠ ܡܘܕܥܢܘ̈ܬܐ:',
      enablePush: 'ܦܥܠ ܡܘܕܥܢܘ̈ܬܐ',
      modeImmediate: 'ܡܚܕܐ ⚡',
      modeInSite: 'ܐܓܪܬܐ ܓܘ ܕܘܟܬܐ 📩',
      ytLabel: 'ܚܙܘܝܐ ܕܝܘܬܝܘܒ',
      openYt: 'ܦܬܚ ܒ YouTube',
      linkAtt: 'ܐܣܘܪܐ ܠܘܝܬܢܝܐ:',
      openLink: 'ܦܬܚ ܐܣܘܪܐ',
      pdfPreview: 'ܚܙܝܬܐ ܕ PDF ܗܪܟܐ',
      fileDefault: 'ܦܝܠܐ',
      openBtn: 'ܦܬܚ',
      saveBtn: 'ܢܚܬ / ܢܛܘܪ',
      noContent: 'ܠܝܬ ܚܒܝܫܘܬܐ ܟܬܝܒܬܐ.',
      inboxTitle: 'ܣܢܕܘܩܐ ܕܐܓܪ̈ܬܐ ܕܡܕܒܪܢܐ',
      inboxSub: 'ܟܠܗܝܢ ܐܓܪ̈ܬܐ ܘܐܣܘܪ̈ܐ ܘܦܝܠ̈ܐ ܡܢ ܡܕܒܪܢܐ',
      inboxEmpty: 'ܗܫܐ ܠܝܬ ܐܓܪ̈ܬܐ ܡܢ ܡܕܒܪܢܐ.',
      newBadge: 'ܚܕܬܐ',
      floatingTitle: 'ܐܓܪ̈ܬܐ ܕܡܕܒܪܢܐ',
      optInText: 'ܦܥܠ ܡܘܕܥܢܘ̈ܬܐ ܕܐܓܪ̈ܬܐ ܕܡܕܒܪܢܐ ܢܡܛܝܢ ܠܡܘܒܝܠܟ ܡܚܕܐ!',
      optInBtn: 'ܦܥܠ ܗܫܐ 🔔',
      kindVideo: 'ܚܙܘܝܐ',
      kindAudio: 'ܩܠܐ',
      kindImage: 'ܨܘܪܬܐ',
      kindFile: 'ܦܝܠܐ',
      notifFallbackTitle: 'ܡܘܕܥܢܘܬܐ ܡܢ ܡܕܒܪܢܐ 🔔',
      notifFallbackFile: 'ܦܝܠܐ ܫܕܝܪܐ: ',
      notifFallbackBody: 'ܐܓܪܬܐ ܚܕܬܐ ܡܛܬ ܡܢ ܡܕܒܪܢܐ.'
    }
  };

  function bt(key) {
    const lang = getActiveLang();
    const dict = BR_UI[lang] || BR_UI.ku_ba;
    return dict[key] !== undefined ? dict[key] : BR_UI.ku_ba[key];
  }

  function matchesBroadcastLang(b) {
    if (!b) return false;
    const rawLang = String(b.targetLang || b.lang || b.dialect || '').trim().toLowerCase();
    if (!rawLang || rawLang === 'all' || rawLang === 'any' || rawLang === '*') return true;
    return normLang(rawLang, 'ku_ba') === getActiveLang();
  }

  function getScopedBroadcasts() {
    return broadcastsList.filter(matchesBroadcastLang);
  }

  function escHtml(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function safeUrl(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    if (s.startsWith('/') || /^https?:\/\//i.test(s)) return s;
    if (/^[a-z0-9.-]+\.[a-z]{2,}(\/|$)/i.test(s)) return 'https://' + s;
    return '';
  }

  function formatBytes(bytes) {
    const n = Number(bytes || 0);
    if (!n || n <= 0) return '';
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
    return (n / (1024 * 1024)).toFixed(1) + ' MB';
  }

  function formatDateTime(ts) {
    if (!ts) return '';
    try {
      return new Date(Number(ts)).toLocaleString(getLocale(), {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      try {
        return new Date(Number(ts)).toLocaleString();
      } catch (e2) {
        return '';
      }
    }
  }

  function extractYouTubeId(url) {
    const m = String(url || '').match(
      /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/
    );
    return m ? m[1] : null;
  }

  function getIdentity() {
    let user = null;
    try {
      if (window.CloudflareLessons && typeof window.CloudflareLessons.getCurrentUser === 'function') {
        user = window.CloudflareLessons.getCurrentUser();
      }
    } catch (e) {}
    if (!user) {
      const keys = ['parwarda_cf_user', 'parwarda_user', 'app_user_profile', 'app_logged_in_user'];
      for (let i = 0; i < keys.length; i++) {
        try {
          const parsed = JSON.parse(localStorage.getItem(keys[i]) || 'null');
          if (parsed && (parsed.id || parsed.uid || parsed.username || parsed.role)) {
            user = parsed;
            break;
          }
        } catch (e) {}
      }
    }
    const role = (user && user.role)
      ? String(user.role)
      : (localStorage.getItem('app_learn_user_role') || 'student');
    return {
      userId: user ? String(user.id || user.uid || '') : '',
      username: user ? String(user.username || user.email || '') : '',
      role: role || 'student'
    };
  }

  function getSeenIds() {
    try {
      const arr = JSON.parse(localStorage.getItem(SEEN_STORAGE_KEY) || '[]');
      return new Set(Array.isArray(arr) ? arr.map(String) : []);
    } catch (e) {
      return new Set();
    }
  }

  function markSeen(id) {
    if (!id) return;
    const set = getSeenIds();
    set.add(String(id));
    try {
      localStorage.setItem(SEEN_STORAGE_KEY, JSON.stringify(Array.from(set).slice(-300)));
    } catch (e) {}
    updateFloatingBadge();
  }

  function getUnseenCount() {
    const seen = getSeenIds();
    return getScopedBroadcasts().filter(b => !seen.has(String(b.id))).length;
  }

  function isBlockedByHomeAuthGate() {
    const installModal = document.getElementById('tp-pwa-install-modal');
    if (installModal && window.getComputedStyle(installModal).display !== 'none') {
      return true;
    }
    const gate = document.getElementById('auth-gate-screen');
    const mainApp = document.getElementById('main-app-container');
    if (gate && mainApp) {
      const gateShown = window.getComputedStyle(gate).display !== 'none';
      const mainHidden = window.getComputedStyle(mainApp).display === 'none';
      return gateShown && mainHidden;
    }
    return false;
  }

  function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  function playAlertChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      [587.33, 880].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.11);
        gain.gain.setValueAtTime(0.001, now + idx * 0.11);
        gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.11 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.11 + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.11);
        osc.stop(now + idx * 0.11 + 0.27);
      });
    } catch (e) {}
  }

  function injectStyles() {
    if (document.getElementById('ab-receiver-styles')) return;
    const style = document.createElement('style');
    style.id = 'ab-receiver-styles';
    style.textContent = `
      #ab-floating-inbox-btn {
        position: fixed;
        inset-inline-end: 16px;
        bottom: 18px;
        z-index: 99980;
        width: 52px;
        height: 52px;
        border-radius: 50%;
        border: 2px solid rgba(255,255,255,0.22);
        background: linear-gradient(135deg, #2563eb, #7c3aed);
        color: #ffffff;
        box-shadow: 0 10px 26px rgba(37, 99, 235, 0.38);
        cursor: pointer;
        display: none;
        align-items: center;
        justify-content: center;
        font-size: 1.25rem;
        transition: transform 0.2s ease, box-shadow 0.2s ease;
      }
      #ab-floating-inbox-btn:hover {
        transform: translateY(-2px) scale(1.05);
        box-shadow: 0 14px 32px rgba(37, 99, 235, 0.48);
      }
      #ab-floating-badge {
        position: absolute;
        top: -5px;
        inset-inline-start: -5px;
        min-width: 21px;
        height: 21px;
        padding: 0 5px;
        border-radius: 99px;
        background: #ef4444;
        color: #ffffff;
        font-size: 0.72rem;
        font-weight: 800;
        display: none;
        align-items: center;
        justify-content: center;
        border: 2px solid #ffffff;
        box-sizing: border-box;
      }
      #ab-push-optin-bar {
        position: fixed;
        inset-inline-end: 16px;
        bottom: 80px;
        z-index: 99979;
        max-width: 340px;
        width: calc(100vw - 32px);
        background: var(--surface-color, #ffffff);
        color: var(--primary-text, #0f172a);
        border: 1.5px solid rgba(37, 99, 235, 0.35);
        border-radius: 16px;
        padding: 12px 14px;
        box-shadow: 0 16px 38px rgba(0, 0, 0, 0.22);
        text-align: start;
        font-family: inherit;
        display: none;
        flex-direction: column;
        gap: 8px;
      }
      #admin-broadcast-modal {
        position: fixed;
        inset: 0;
        z-index: 100020;
        background: rgba(2, 6, 23, 0.72);
        backdrop-filter: blur(5px);
        display: none;
        align-items: center;
        justify-content: center;
        padding: 14px;
      }
      .ab-modal-card {
        width: 100%;
        max-width: 680px;
        max-height: 90vh;
        background: var(--surface-color, #ffffff);
        color: var(--primary-text, #0f172a);
        border: 1px solid var(--border-color, #e2e8f0);
        border-radius: 22px;
        box-shadow: 0 26px 70px rgba(0, 0, 0, 0.45);
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }
      .ab-modal-header {
        padding: 14px 18px;
        background: linear-gradient(135deg, #1e40af, #6d28d9);
        color: #ffffff;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }
      .ab-modal-body {
        padding: 16px 18px;
        overflow-y: auto;
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 12px;
        text-align: start;
      }
      .ab-message-text {
        white-space: pre-wrap;
        word-break: break-word;
        line-height: 1.8;
        font-size: 0.98rem;
        margin: 0;
        background: rgba(37, 99, 235, 0.05);
        border: 1px solid var(--border-color, #e2e8f0);
        border-radius: 14px;
        padding: 13px 15px;
      }
      .ab-attachment-card {
        border: 1px solid var(--border-color, #e2e8f0);
        border-radius: 14px;
        padding: 12px;
        background: var(--background-color, #f8fafc);
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .ab-attachment-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
      }
      .ab-file-badge {
        width: 42px;
        height: 42px;
        border-radius: 12px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 1.25rem;
        color: #ffffff;
        flex-shrink: 0;
      }
      .ab-action-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        padding: 8px 14px;
        border-radius: 10px;
        border: none;
        font-family: inherit;
        font-size: 0.84rem;
        font-weight: 700;
        cursor: pointer;
        text-decoration: none;
      }
      .ab-inbox-item {
        border: 1px solid var(--border-color, #e2e8f0);
        border-radius: 14px;
        padding: 12px 14px;
        cursor: pointer;
        transition: border-color 0.2s, transform 0.15s;
        background: var(--background-color, #f8fafc);
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
      }
      .ab-inbox-item:hover {
        border-color: #2563eb;
        transform: translateY(-1px);
      }
      .ab-inbox-item.unread {
        border-inline-start: 5px solid #ef4444;
        background: rgba(37, 99, 235, 0.06);
      }
    `;
    document.head.appendChild(style);
  }

  function triggerProgrammaticSave(url, filename) {
    if (!url) return;
    fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.blob();
      })
      .then((blob) => {
        const objUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = objUrl;
        link.download = filename || 'file';
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        setTimeout(() => {
          URL.revokeObjectURL(objUrl);
          link.remove();
        }, 1200);
      })
      .catch(() => {
        window.location.href = url;
      });
  }

  function getKindMeta(kind) {
    switch (kind) {
      case 'pdf': return { icon: 'fa-file-pdf', color: '#dc2626', label: 'PDF' };
      case 'word': return { icon: 'fa-file-word', color: '#2b579a', label: 'Word' };
      case 'excel': return { icon: 'fa-file-excel', color: '#217346', label: 'Excel' };
      case 'ppt': return { icon: 'fa-file-powerpoint', color: '#d24726', label: 'PowerPoint' };
      case 'video': return { icon: 'fa-file-video', color: '#7c3aed', label: bt('kindVideo') };
      case 'audio': return { icon: 'fa-file-audio', color: '#0284c7', label: bt('kindAudio') };
      case 'image': return { icon: 'fa-file-image', color: '#059669', label: bt('kindImage') };
      case 'archive': return { icon: 'fa-file-archive', color: '#d97706', label: 'Archive' };
      default: return { icon: 'fa-file-alt', color: '#475569', label: bt('kindFile') };
    }
  }

  function linkifyText(raw) {
    const escaped = escHtml(raw);
    return escaped.replace(/(https?:\/\/[^\s<]+)/gi, function (match) {
      return '<a href="' + match + '" target="_blank" rel="noopener noreferrer" style="color:#2563eb; text-decoration:underline; word-break:break-all;">' + match + '</a>';
    });
  }

  function syncModalDirAndLabels(modal) {
    if (!modal) return;
    const dir = (document.documentElement.getAttribute('dir') || 'rtl');
    modal.setAttribute('dir', dir);
    const inboxBackLabel = modal.querySelector('#ab-modal-inbox-label');
    if (inboxBackLabel) inboxBackLabel.textContent = bt('allMsgs');
    const bannerTxt = modal.querySelector('#ab-banner-text');
    if (bannerTxt) bannerTxt.textContent = bt('pushBanner');
    const bannerBtnTxt = modal.querySelector('#ab-banner-btn-text');
    if (bannerBtnTxt) bannerBtnTxt.textContent = bt('enablePush');
  }

  function ensureModal() {
    injectStyles();
    let modal = document.getElementById('admin-broadcast-modal');
    if (modal) {
      syncModalDirAndLabels(modal);
      return modal;
    }

    modal = document.createElement('div');
    modal.id = 'admin-broadcast-modal';
    modal.innerHTML = `
      <div class="ab-modal-card" role="dialog" aria-modal="true">
        <div class="ab-modal-header">
          <div style="display:flex; align-items:center; gap:10px; min-width:0;">
            <span style="width:38px; height:38px; border-radius:11px; background:rgba(255,255,255,0.18); display:inline-flex; align-items:center; justify-content:center; font-size:1.15rem; flex-shrink:0;">
              <i class="fas fa-bullhorn"></i>
            </span>
            <div style="min-width:0;">
              <div id="ab-modal-title" style="font-weight:800; font-size:1.05rem; line-height:1.3;">${escHtml(bt('modalTitle'))}</div>
              <div id="ab-modal-meta" style="font-size:0.76rem; opacity:0.88;"></div>
            </div>
          </div>
          <div style="display:flex; align-items:center; gap:8px; flex-shrink:0;">
            <button type="button" id="ab-modal-inbox-back-btn" class="ab-action-btn" style="background:rgba(255,255,255,0.2); color:#fff; padding:6px 11px; font-size:0.78rem;">
              <i class="fas fa-inbox"></i> <span id="ab-modal-inbox-label">${escHtml(bt('allMsgs'))}</span> (<span id="ab-modal-total-count">0</span>)
            </button>
            <button type="button" id="ab-modal-close-btn" style="width:34px; height:34px; border-radius:50%; border:none; background:rgba(255,255,255,0.22); color:#fff; font-size:1.25rem; cursor:pointer; line-height:1;">&times;</button>
          </div>
        </div>
        <div id="ab-modal-push-banner" style="display:none; padding:10px 16px; background:rgba(245,158,11,0.12); border-bottom:1px solid rgba(245,158,11,0.3); align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
          <span style="font-size:0.82rem; font-weight:700; color:#b45309;">
            <i class="fas fa-bell"></i> <span id="ab-banner-text">${escHtml(bt('pushBanner'))}</span>
          </span>
          <button type="button" id="ab-banner-enable-push-btn" class="ab-action-btn" style="background:#f59e0b; color:#fff; padding:6px 12px; font-size:0.78rem;">
            <i class="fas fa-bell"></i> <span id="ab-banner-btn-text">${escHtml(bt('enablePush'))}</span>
          </button>
        </div>
        <div id="ab-modal-body" class="ab-modal-body"></div>
      </div>
    `;
    document.body.appendChild(modal);
    syncModalDirAndLabels(modal);

    modal.querySelector('#ab-modal-close-btn').addEventListener('click', closeBroadcastModal);
    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeBroadcastModal();
    });
    modal.querySelector('#ab-modal-inbox-back-btn').addEventListener('click', function () {
      openInboxListModal();
    });
    modal.querySelector('#ab-banner-enable-push-btn').addEventListener('click', function () {
      requestAndSubscribePush(true);
    });
    return modal;
  }

  function closeBroadcastModal() {
    const modal = document.getElementById('admin-broadcast-modal');
    if (!modal) return;
    modal.querySelectorAll('video, audio').forEach(function (el) {
      try { el.pause(); } catch (e) {}
    });
    modal.style.display = 'none';
    if (activeBroadcastId) {
      markSeen(activeBroadcastId);
      activeBroadcastId = null;
    }
  }

  function updatePushBannerInsideModal(modal) {
    const banner = modal.querySelector('#ab-modal-push-banner');
    if (!banner) return;
    const canNotify = 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window;
    banner.style.display = (canNotify && Notification.permission === 'default') ? 'flex' : 'none';
  }

  function openBroadcastModal(broadcast) {
    if (!broadcast) return;
    const modal = ensureModal();
    activeBroadcastId = String(broadcast.id);
    markSeen(activeBroadcastId);

    const titleEl = modal.querySelector('#ab-modal-title');
    const metaEl = modal.querySelector('#ab-modal-meta');
    const bodyEl = modal.querySelector('#ab-modal-body');
    const totalEl = modal.querySelector('#ab-modal-total-count');

    const scoped = getScopedBroadcasts();
    if (totalEl) totalEl.textContent = String(scoped.length || 1);
    if (titleEl) titleEl.textContent = broadcast.title || bt('modalTitle');
    if (metaEl) {
      const modeLabel = broadcast.deliveryMode === 'immediate' ? bt('modeImmediate') : bt('modeInSite');
      metaEl.textContent = (broadcast.senderName || bt('senderDefault')) + ' • ' + formatDateTime(broadcast.createdAt) + ' • ' + modeLabel;
    }
    updatePushBannerInsideModal(modal);

    const parts = [];
    if (broadcast.text) {
      parts.push(`<div class="ab-message-text">${linkifyText(broadcast.text)}</div>`);
    }

    const linkUrl = safeUrl(broadcast.link);
    if (linkUrl) {
      const ytId = extractYouTubeId(linkUrl);
      if (ytId) {
        parts.push(`
          <div class="ab-attachment-card">
            <div style="font-weight:700; font-size:0.86rem; color:#dc2626;"><i class="fab fa-youtube"></i> ${escHtml(bt('ytLabel'))}</div>
            <div style="position:relative; width:100%; padding-top:56.25%; border-radius:12px; overflow:hidden; background:#000;">
              <iframe src="https://www.youtube.com/embed/${escHtml(ytId)}" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" style="position:absolute; inset:0; width:100%; height:100%; border:0;"></iframe>
            </div>
            <a href="${escHtml(linkUrl)}" target="_blank" rel="noopener noreferrer" class="ab-action-btn" style="background:#dc2626; color:#fff;">
              <i class="fas fa-external-link-alt"></i> ${escHtml(bt('openYt'))}
            </a>
          </div>
        `);
      } else {
        parts.push(`
          <div class="ab-attachment-card" style="background:rgba(37,99,235,0.06); border-color:rgba(37,99,235,0.28);">
            <div class="ab-attachment-row">
              <div style="min-width:0; flex:1;">
                <div style="font-weight:700; font-size:0.84rem; color:#2563eb;"><i class="fas fa-link"></i> ${escHtml(bt('linkAtt'))}</div>
                <div style="font-size:0.8rem; color:var(--secondary-text,#64748b); direction:ltr; text-align:start; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escHtml(linkUrl)}</div>
              </div>
              <a href="${escHtml(linkUrl)}" target="_blank" rel="noopener noreferrer" class="ab-action-btn" style="background:#2563eb; color:#fff;">
                <i class="fas fa-external-link-alt"></i> ${escHtml(bt('openLink'))}
              </a>
            </div>
          </div>
        `);
      }
    }

    const attachments = Array.isArray(broadcast.attachments) ? broadcast.attachments : [];
    attachments.forEach((att, idx) => {
      const attUrl = safeUrl(att.url);
      if (!attUrl) return;
      const meta = getKindMeta(att.kind);
      const sizeStr = formatBytes(att.size);
      const fileName = att.name || (bt('fileDefault') + ' ' + (idx + 1));

      let mediaPreview = '';
      if (att.kind === 'video') {
        mediaPreview = `<video controls playsinline preload="metadata" src="${escHtml(attUrl)}" style="width:100%; max-height:360px; border-radius:12px; background:#000;"></video>`;
      } else if (att.kind === 'audio') {
        mediaPreview = `<audio controls preload="metadata" src="${escHtml(attUrl)}" style="width:100%;"></audio>`;
      } else if (att.kind === 'image') {
        mediaPreview = `<a href="${escHtml(attUrl)}" target="_blank" rel="noopener noreferrer"><img src="${escHtml(attUrl)}" alt="${escHtml(fileName)}" style="width:100%; max-height:380px; object-fit:contain; border-radius:12px; background:rgba(0,0,0,0.04);"></a>`;
      } else if (att.kind === 'pdf') {
        mediaPreview = `
          <details open style="width:100%;">
            <summary style="cursor:pointer; font-size:0.82rem; font-weight:700; color:#dc2626; margin-bottom:8px;">${escHtml(bt('pdfPreview'))}</summary>
            <div class="ab-pdf-viewer-host fvt-viewport" data-pdf-url="${escHtml(attUrl)}" style="width:100%; border:1px solid var(--border-color,#cbd5e1); border-radius:10px; overflow:hidden;">
              <iframe src="${escHtml(attUrl)}" style="width:100%; height:340px; border:none; background:#fff;"></iframe>
            </div>
          </details>
        `;
      }

      parts.push(`
        <div class="ab-attachment-card">
          <div class="ab-attachment-row">
            <div style="display:flex; align-items:center; gap:10px; min-width:0; flex:1;">
              <span class="ab-file-badge" style="background:${meta.color};">
                <i class="fas ${meta.icon}"></i>
              </span>
              <div style="min-width:0;">
                <div style="font-weight:700; font-size:0.9rem; word-break:break-word;">${escHtml(fileName)}</div>
                <div style="font-size:0.75rem; color:var(--secondary-text,#64748b);">${escHtml(meta.label)}${sizeStr ? ' • ' + escHtml(sizeStr) : ''}</div>
              </div>
            </div>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <a href="${escHtml(attUrl)}" target="_blank" rel="noopener noreferrer" class="ab-action-btn" style="background:rgba(37,99,235,0.12); color:#2563eb;">
                <i class="fas fa-external-link-alt"></i> ${escHtml(bt('openBtn'))}
              </a>
              <button type="button" class="ab-action-btn ab-save-file-btn" data-url="${escHtml(attUrl)}" data-name="${escHtml(fileName)}" style="background:${meta.color}; color:#fff;">
                <i class="fas fa-file-export"></i> ${escHtml(bt('saveBtn'))}
              </button>
            </div>
          </div>
          ${mediaPreview}
        </div>
      `);
    });

    if (parts.length === 0) {
      parts.push(`<div style="text-align:center; padding:18px; color:var(--secondary-text,#64748b);">${escHtml(bt('noContent'))}</div>`);
    }

    bodyEl.innerHTML = parts.join('');
    if (window.FileViewerTools && typeof window.FileViewerTools.renderPdfViewer === 'function') {
      bodyEl.querySelectorAll('.ab-pdf-viewer-host[data-pdf-url]').forEach(function (host) {
        const pdfUrl = host.getAttribute('data-pdf-url');
        if (pdfUrl) {
          window.FileViewerTools.renderPdfViewer(host, { url: pdfUrl, canDownload: true });
        }
      });
    }
    bodyEl.querySelectorAll('.ab-save-file-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        triggerProgrammaticSave(btn.getAttribute('data-url'), btn.getAttribute('data-name'));
      });
    });

    modal.style.display = 'flex';
  }

  function openInboxListModal() {
    const modal = ensureModal();
    activeBroadcastId = null;
    const titleEl = modal.querySelector('#ab-modal-title');
    const metaEl = modal.querySelector('#ab-modal-meta');
    const bodyEl = modal.querySelector('#ab-modal-body');
    const totalEl = modal.querySelector('#ab-modal-total-count');

    const scoped = getScopedBroadcasts();
    if (totalEl) totalEl.textContent = String(scoped.length);
    if (titleEl) titleEl.textContent = bt('inboxTitle');
    if (metaEl) metaEl.textContent = bt('inboxSub');
    updatePushBannerInsideModal(modal);

    if (!scoped.length) {
      bodyEl.innerHTML = `<div style="text-align:center; padding:34px; color:var(--secondary-text,#64748b);"><i class="fas fa-inbox fa-2x" style="opacity:0.45; margin-bottom:10px; display:block;"></i>${escHtml(bt('inboxEmpty'))}</div>`;
      modal.style.display = 'flex';
      return;
    }

    const seen = getSeenIds();
    const chevronDir = (document.documentElement.getAttribute('dir') === 'ltr') ? 'fa-chevron-right' : 'fa-chevron-left';
    bodyEl.innerHTML = scoped.map(function (b) {
      const isUnread = !seen.has(String(b.id));
      const attCount = Array.isArray(b.attachments) ? b.attachments.length : 0;
      const previewText = b.text ? (b.text.length > 90 ? b.text.slice(0, 87) + '...' : b.text) : (b.link || '');
      return `
        <div class="ab-inbox-item ${isUnread ? 'unread' : ''}" data-bc-id="${escHtml(b.id)}">
          <div style="min-width:0; flex:1;">
            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:4px;">
              <strong style="font-size:0.96rem;">${escHtml(b.title || bt('modalTitle'))}</strong>
              ${isUnread ? `<span style="background:#ef4444; color:#fff; font-size:0.68rem; font-weight:800; padding:2px 7px; border-radius:99px;">${escHtml(bt('newBadge'))}</span>` : ''}
              ${b.deliveryMode === 'immediate' ? `<span style="background:rgba(236,72,153,0.12); color:#db2777; font-size:0.7rem; font-weight:700; padding:2px 7px; border-radius:99px;">${escHtml(bt('modeImmediate'))}</span>` : ''}
              ${attCount > 0 ? `<span style="background:rgba(37,99,235,0.12); color:#2563eb; font-size:0.7rem; font-weight:700; padding:2px 7px; border-radius:99px;"><i class="fas fa-paperclip"></i> ${attCount}</span>` : ''}
            </div>
            ${previewText ? `<div style="font-size:0.82rem; color:var(--secondary-text,#64748b); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escHtml(previewText)}</div>` : ''}
            <div style="font-size:0.72rem; color:var(--secondary-text,#94a3b8); margin-top:4px;">${escHtml(formatDateTime(b.createdAt))}</div>
          </div>
          <i class="fas ${chevronDir}" style="color:#2563eb; flex-shrink:0;"></i>
        </div>
      `;
    }).join('');

    bodyEl.querySelectorAll('.ab-inbox-item').forEach(function (el) {
      el.addEventListener('click', function () {
        const id = el.getAttribute('data-bc-id');
        const found = broadcastsList.find(item => String(item.id) === String(id));
        if (found) openBroadcastModal(found);
      });
    });

    modal.style.display = 'flex';
  }

  function ensureFloatingInboxButton() {
    if (isAdminPanelPage || isAuthPage) return;
    injectStyles();
    let btn = document.getElementById('ab-floating-inbox-btn');
    if (!btn) {
      btn = document.createElement('button');
      btn.id = 'ab-floating-inbox-btn';
      btn.type = 'button';
      btn.innerHTML = '<i class="fas fa-bullhorn"></i><span id="ab-floating-badge">0</span>';
      btn.addEventListener('click', openInboxListModal);
      document.body.appendChild(btn);
    }
    btn.title = bt('floatingTitle');
    updateFloatingBadge();
  }

  function updateFloatingBadge() {
    const btn = document.getElementById('ab-floating-inbox-btn');
    const badge = document.getElementById('ab-floating-badge');
    const count = getUnseenCount();
    const blocked = isAdminPanelPage || isAuthPage || isBlockedByHomeAuthGate();
    if (btn) {
      btn.style.display = (!blocked && count > 0) ? 'flex' : 'none';
    }
    if (!badge) return;
    if (count > 0) {
      badge.textContent = count > 99 ? '99+' : String(count);
      badge.style.display = 'flex';
    } else {
      badge.style.display = 'none';
    }
  }

  function maybeShowPushOptInBar() {
    if (isAdminPanelPage || isAuthPage) return;
    if (!('Notification' in window) || !('serviceWorker' in navigator) || !('PushManager' in window)) return;
    if (Notification.permission !== 'default') return;
    if (isBlockedByHomeAuthGate()) return;

    const dismissedAt = Number(localStorage.getItem(PROMPT_DISMISS_KEY) || 0);
    if (dismissedAt && Date.now() - dismissedAt < 12 * 60 * 60 * 1000) return;

    injectStyles();
    let bar = document.getElementById('ab-push-optin-bar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'ab-push-optin-bar';
      bar.innerHTML = `
        <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:8px;">
          <div style="font-size:0.84rem; font-weight:700; line-height:1.5;">
            <i class="fas fa-bell" style="color:#2563eb;"></i> <span id="ab-optin-msg"></span>
          </div>
          <button type="button" id="ab-push-dismiss-btn" style="border:none; background:transparent; color:var(--secondary-text,#64748b); font-size:1.1rem; cursor:pointer; padding:0 4px;">&times;</button>
        </div>
        <div style="display:flex; gap:8px;">
          <button type="button" id="ab-push-accept-btn" class="ab-action-btn" style="flex:1; background:linear-gradient(135deg,#2563eb,#7c3aed); color:#fff;">
            <i class="fas fa-check-circle"></i> <span id="ab-optin-btn-txt"></span>
          </button>
        </div>
      `;
      document.body.appendChild(bar);
      bar.querySelector('#ab-push-dismiss-btn').addEventListener('click', function () {
        localStorage.setItem(PROMPT_DISMISS_KEY, String(Date.now()));
        bar.style.display = 'none';
      });
      bar.querySelector('#ab-push-accept-btn').addEventListener('click', function () {
        requestAndSubscribePush(true);
      });
    }
    const msgEl = bar.querySelector('#ab-optin-msg');
    if (msgEl) msgEl.textContent = bt('optInText');
    const btnTxt = bar.querySelector('#ab-optin-btn-txt');
    if (btnTxt) btnTxt.textContent = bt('optInBtn');
    bar.style.display = 'flex';
  }

  async function registerServiceWorkerAndSyncPush() {
    if (!('serviceWorker' in navigator)) return null;
    try {
      const reg = await navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' });
      swRegistration = reg;
      if ('Notification' in window && Notification.permission === 'granted' && 'PushManager' in window) {
        await subscribePushWithRegistration(reg);
      }
      return reg;
    } catch (e) {
      return null;
    }
  }

  async function subscribePushWithRegistration(reg) {
    if (!reg || !reg.pushManager) return false;
    try {
      const keyRes = await fetch('/api/push/vapid-public-key');
      if (!keyRes.ok) return false;
      const keyData = await keyRes.json();
      if (!keyData || !keyData.publicKey) return false;

      let subscription = await reg.pushManager.getSubscription();
      if (!subscription) {
        subscription = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(keyData.publicKey)
        });
      }
      const identity = getIdentity();
      await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subscription,
          userId: identity.userId,
          username: identity.username,
          role: identity.role
        })
      });
      const bar = document.getElementById('ab-push-optin-bar');
      if (bar) bar.style.display = 'none';
      const modal = document.getElementById('admin-broadcast-modal');
      if (modal) updatePushBannerInsideModal(modal);
      return true;
    } catch (e) {
      return false;
    }
  }

  async function requestAndSubscribePush(interactive) {
    if (!('Notification' in window) || !('serviceWorker' in navigator)) return false;
    try {
      const perm = Notification.permission === 'granted'
        ? 'granted'
        : (interactive ? await Notification.requestPermission() : Notification.permission);
      try {
        window.dispatchEvent(new CustomEvent('tpNotificationPermissionChanged', { detail: { permission: perm } }));
      } catch (e) {}
      if (perm !== 'granted') {
        const bar = document.getElementById('ab-push-optin-bar');
        if (bar) bar.style.display = 'none';
        return false;
      }
      const reg = swRegistration || (await registerServiceWorkerAndSyncPush());
      if (!reg) return false;
      const subscribed = await subscribePushWithRegistration(reg);
      try {
        window.dispatchEvent(new CustomEvent('tpNotificationPermissionChanged', { detail: { permission: 'granted', subscribed } }));
      } catch (e) {}
      return subscribed;
    } catch (e) {
      return false;
    }
  }

  function triggerLocalLockscreenFallback(broadcast) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const summary = (broadcast.text && broadcast.text.trim())
      ? broadcast.text.trim().slice(0, 140)
      : (Array.isArray(broadcast.attachments) && broadcast.attachments.length > 0
        ? (bt('notifFallbackFile') + broadcast.attachments[0].name)
        : (broadcast.link || bt('notifFallbackBody')));

    const payload = {
      type: 'admin_broadcast',
      broadcastId: broadcast.id,
      title: broadcast.title || bt('notifFallbackTitle'),
      body: summary,
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      url: '/index.html?broadcast=' + encodeURIComponent(broadcast.id),
      createdAt: broadcast.createdAt
    };

    if (swRegistration && swRegistration.active) {
      try {
        swRegistration.active.postMessage({ type: 'SHOW_BROADCAST_NOTIFICATION', payload });
        return;
      } catch (e) {}
    }
    if (swRegistration && typeof swRegistration.showNotification === 'function') {
      try {
        swRegistration.showNotification(payload.title, {
          body: payload.body,
          icon: payload.icon,
          badge: payload.badge,
          tag: 'admin-broadcast-' + broadcast.id,
          renotify: true,
          requireInteraction: true,
          vibrate: [250, 100, 250],
          data: { url: payload.url, broadcastId: broadcast.id }
        });
      } catch (e) {}
    }
  }

  function connectBroadcastWebSocket() {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) return;
    const identity = getIdentity();
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const qs = new URLSearchParams({
      userId: identity.userId,
      username: identity.username,
      role: identity.role
    }).toString();

    try {
      ws = new WebSocket(`${proto}//${window.location.host}/api/broadcasts/live?${qs}`);
    } catch (e) {
      return;
    }

    ws.addEventListener('open', function () {
      wsRetryAttempt = 0;
      clearInterval(wsPingTimer);
      wsPingTimer = setInterval(function () {
        if (ws && ws.readyState === WebSocket.OPEN) {
          try { ws.send(JSON.stringify({ type: 'ping' })); } catch (e) {}
        }
      }, 25000);
    });

    ws.addEventListener('message', function (ev) {
      let msg = null;
      try { msg = JSON.parse(String(ev.data || '{}')); } catch (e) {}
      if (!msg) return;

      if (msg.type === 'broadcast:new' && msg.broadcast) {
        const b = msg.broadcast;
        if (!broadcastsList.some(item => String(item.id) === String(b.id))) {
          broadcastsList.unshift(b);
          saveCachedBroadcasts(broadcastsList);
        }
        updateFloatingBadge();
        if (!isAdminPanelPage && !isAuthPage && matchesBroadcastLang(b)) {
          if (isBlockedByHomeAuthGate()) {
            deferredOnVisitShow = true;
          } else {
            playAlertChime();
            openBroadcastModal(b);
          }
          if (document.hidden) {
            triggerLocalLockscreenFallback(b);
          }
        }
      } else if (msg.type === 'broadcast:deleted' && msg.id) {
        broadcastsList = broadcastsList.filter(item => String(item.id) !== String(msg.id));
        saveCachedBroadcasts(broadcastsList);
        updateFloatingBadge();
      }
    });

    ws.addEventListener('close', function () {
      clearInterval(wsPingTimer);
      ws = null;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      const delay = Math.min(30000, 1500 * Math.pow(2, wsRetryAttempt));
      wsRetryAttempt++;
      clearTimeout(wsReconnectTimer);
      wsReconnectTimer = setTimeout(connectBroadcastWebSocket, delay);
    });
  }

  async function fetchBroadcastsAndShowUnseen() {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      broadcastsList = loadCachedBroadcasts();
      updateFloatingBadge();
      return;
    }
    let timer = null;
    try {
      const identity = getIdentity();
      const qs = new URLSearchParams({
        userId: identity.userId,
        username: identity.username,
        role: identity.role
      }).toString();
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      if (ctrl) timer = setTimeout(() => { try { ctrl.abort(); } catch (e) {} }, 5000);
      const res = await fetch('/api/broadcasts?' + qs, { signal: ctrl ? ctrl.signal : undefined });
      if (timer) clearTimeout(timer);
      if (!res.ok) return;
      const data = await res.json();
      broadcastsList = Array.isArray(data.broadcasts) ? data.broadcasts : [];
      saveCachedBroadcasts(broadcastsList);
      updateFloatingBadge();

      if (isAdminPanelPage || isAuthPage) return;

      const scoped = getScopedBroadcasts();
      const urlParams = new URLSearchParams(window.location.search || '');
      const requestedId = urlParams.get('broadcast');
      if (requestedId) {
        const requested = broadcastsList.find(b => String(b.id) === String(requestedId));
        if (requested) {
          openBroadcastModal(requested);
          return;
        }
      }

      const seen = getSeenIds();
      const unseen = scoped.filter(b => !seen.has(String(b.id)));
      if (unseen.length === 0) return;

      const immediateUnseen = unseen.find(b => b.deliveryMode === 'immediate');
      if (immediateUnseen) {
        openBroadcastModal(immediateUnseen);
        return;
      }

      if (isBlockedByHomeAuthGate()) {
        deferredOnVisitShow = true;
      } else {
        openBroadcastModal(unseen[0]);
      }
    } catch (e) {
      if (timer) clearTimeout(timer);
    }
  }

  function flushDeferredOnVisit() {
    updateFloatingBadge();
    if (!deferredOnVisitShow || isBlockedByHomeAuthGate()) return;
    deferredOnVisitShow = false;
    const seen = getSeenIds();
    const unseen = getScopedBroadcasts().filter(b => !seen.has(String(b.id)));
    if (unseen.length > 0) {
      openBroadcastModal(unseen[0]);
    }
    maybeShowPushOptInBar();
  }

  function refreshLanguageUI() {
    const btn = document.getElementById('ab-floating-inbox-btn');
    if (btn) btn.title = bt('floatingTitle');
    updateFloatingBadge();

    const bar = document.getElementById('ab-push-optin-bar');
    if (bar) {
      const msgEl = bar.querySelector('#ab-optin-msg');
      if (msgEl) msgEl.textContent = bt('optInText');
      const btnTxt = bar.querySelector('#ab-optin-btn-txt');
      if (btnTxt) btnTxt.textContent = bt('optInBtn');
    }

    const modal = document.getElementById('admin-broadcast-modal');
    if (modal && modal.style.display === 'flex') {
      syncModalDirAndLabels(modal);
      if (activeBroadcastId) {
        const current = broadcastsList.find(item => String(item.id) === String(activeBroadcastId));
        if (current) openBroadcastModal(current);
      } else {
        openInboxListModal();
      }
    }
  }

  function init() {
    ensureFloatingInboxButton();
    registerServiceWorkerAndSyncPush();
    connectBroadcastWebSocket();
    fetchBroadcastsAndShowUnseen();
    setTimeout(maybeShowPushOptInBar, 1800);

    window.addEventListener('languageChanged', refreshLanguageUI);
    window.addEventListener('online', function () {
      connectBroadcastWebSocket();
      fetchBroadcastsAndShowUnseen();
    });
    updateFloatingBadge();

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', function (ev) {
        const msg = ev.data || {};
        if (msg.type === 'OPEN_BROADCAST' && msg.broadcastId) {
          const found = broadcastsList.find(b => String(b.id) === String(msg.broadcastId));
          if (found) {
            openBroadcastModal(found);
          } else {
            fetchBroadcastsAndShowUnseen().then(() => {
              const target = broadcastsList.find(b => String(b.id) === String(msg.broadcastId));
              if (target) openBroadcastModal(target);
            });
          }
        }
      });
    }

    window.addEventListener('parwardaAuthChanged', function () {
      if (ws && ws.readyState === WebSocket.OPEN) {
        const identity = getIdentity();
        try {
          ws.send(JSON.stringify({ type: 'hello', ...identity }));
        } catch (e) {}
      }
      if ('Notification' in window && Notification.permission === 'granted' && swRegistration) {
        subscribePushWithRegistration(swRegistration);
      }
      fetchBroadcastsAndShowUnseen();
      setTimeout(flushDeferredOnVisit, 400);
    });

    window.addEventListener('tpInstallGateClosed', function () {
      updateFloatingBadge();
      setTimeout(flushDeferredOnVisit, 250);
    });

    const mainApp = document.getElementById('main-app-container');
    if (mainApp) {
      const obs = new MutationObserver(function () {
        updateFloatingBadge();
        if (!isBlockedByHomeAuthGate()) {
          flushDeferredOnVisit();
        }
      });
      obs.observe(mainApp, { attributes: true, attributeFilter: ['style', 'class'] });
    }
  }

  window.AdminBroadcastReceiver = {
    openInbox: openInboxListModal,
    openBroadcast: openBroadcastModal,
    enablePushNotifications: function () { return requestAndSubscribePush(true); },
    refresh: fetchBroadcastsAndShowUnseen
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
