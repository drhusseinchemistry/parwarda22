// =========================================================================
// T Parwarda PWA Install Guide & Stage Offline Manager (localStorage + Cache)
// - Post-login/register illustrated PWA install guide in user's selected language
// - Immediate per-grade / per-university-stage offline download prompt (excluding videos)
// - Stores structured stage data in browser localStorage + files in Cache Storage
// =========================================================================
(function (global) {
    'use strict';

    const POST_AUTH_FLAG_KEY = 'tp_pwa_post_auth_guide';
    const PWA_INSTALLED_KEY = 'tp_pwa_installed';
    const OFFLINE_INDEX_KEY = 'tp_offline_stage_index_v1';
    const OFFLINE_SHELL_KEY = 'tp_offline_app_shell_v5';
    const OFFLINE_DATA_PREFIX = 'tp_offline_stage_data_';
    const OFFLINE_CF_CACHE_KEY = 'tp_offline_cf_lessons_v1';
    const OFFLINE_FILES_CACHE = 'tp-offline-stage-files-v1';
    const OFFLINE_BLOBS_CACHE = 'tp-offline-blobs-v1';
    const APP_SHELL_CACHE_NAME = 'tp-app-shell-v5';

    let deferredPrompt = global.__tpDeferredInstallPrompt || null;
    let swRegistration = null;
    let currentPromptedStageKey = null;
    let isDownloadingStage = false;
    let lastShownStageModalKey = null;
    let pendingSettingsOfflinePrompt = null;
    let activeShellWarmPromise = null;
    let selectedInstallTab = (function () {
        const ua = (navigator.userAgent || '').toLowerCase();
        if (/iphone|ipad|ipod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
        if (/android/.test(ua)) return 'android';
        if (/windows|macintosh|linux/.test(ua) && !/mobile/.test(ua)) return 'desktop';
        return 'android';
    })();

    // =====================================================================
    // 1. HELPERS & 5-LANGUAGE DICTIONARY
    // =====================================================================
    function getActiveLang() {
        try {
            const raw = localStorage.getItem('userLanguage') || localStorage.getItem('app_active_language') || 'ku_ba';
            if (typeof global.normalizeLangCode === 'function') {
                return global.normalizeLangCode(raw, 'ku_ba');
            }
            const low = String(raw).toLowerCase();
            if (['ku_ba', 'ku_so', 'ar', 'en', 'syr'].includes(low)) return low;
        } catch (e) {}
        return 'ku_ba';
    }

    function isRtlLang(lang) {
        return lang !== 'en';
    }

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function isStandaloneMode() {
        try {
            if (global.matchMedia && global.matchMedia('(display-mode: standalone)').matches) return true;
            if (global.navigator && global.navigator.standalone === true) return true;
        } catch (e) {}
        return false;
    }

    function isIosDevice() {
        const ua = (navigator.userAgent || '').toLowerCase();
        return /iphone|ipad|ipod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    }

    function isVideoAssetOrUrl(itemOrUrl) {
        if (!itemOrUrl) return false;
        if (typeof itemOrUrl === 'object') {
            const tp = String(itemOrUrl.type || itemOrUrl.cfType || itemOrUrl.fileType || '').toLowerCase();
            if (tp === 'video') return true;
            if (itemOrUrl.youtubeUrl) return true;
            return isVideoAssetOrUrl(itemOrUrl.fileUrl || itemOrUrl.url || itemOrUrl.fileName || '');
        }
        const low = String(itemOrUrl).toLowerCase();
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
        const clean = low.split('?')[0].split('#')[0];
        return /\.(mp4|webm|mkv|mov|avi|m3u8|flv|wmv|m4v|ts)$/i.test(clean);
    }

    const UI_TEXT = {
        ku_ba: {
            installHeaderSub: 'بۆ ئەندرۆید، ئایفۆن، ئایپاد و کۆمپیوتەر (Windows / Mac)',
            tabAndroid: 'ئەندرۆید',
            tabIos: 'ئایفۆن / ئایپاد',
            tabDesktop: 'کۆمپیوتەر',
            androidCardTitle: 'داگرتنا T Parwarda بۆ ئەندرۆید',
            androidCardSub: '(Samsung, Xiaomi و هتد)',
            androidCompatBadge: 'گونجایە و ئامادەیە',
            androidCtaBtn: 'داگرتنا بەرنامەی بۆ ئەندرۆید (Install)',
            androidStepsHint: 'ئەگەر ڕاستەوخۆ دانەبەزیت، ئەڤ هەردوو پێنگاڤە د Chrome دا بجهـ بینە:',
            androidStep1Text: 'ل سەرێ براوزەرێ Chrome کرتە ل نیشانا (⋮) بکە.',
            androidStep2Html: 'د ناڤ مێنوویێ دا، کرتە ل «Install app» یان «Add to Home screen» بکە.',
            iosCardTitle: 'داگرتن بۆ ئایفۆن و ئایپاد (iPhone & iPad)',
            iosIntroText: 'د سیستەمێ ئایفۆن و ئایپاد دا ب ڤان ٣ پێنگاڤێن بساناهی بەرنامەی ل سەر شاشا سەرەکی دابمەزرینە:',
            iosStep1Pre: 'ل خوارێ Safari کرتە ل دوگمەیا',
            iosStep1Chip: 'Share',
            iosStep1Post: 'بکە.',
            iosStep2Pre: 'لیستێ بەرەڤ خوارێ ببە و کرتە ل',
            iosStep2Chip: 'Add to Home Screen',
            iosStep2Post: '(زێدەکرن بۆ شاشا سەرەکی) بکە.',
            iosStep3Pre: 'ل سەرێ لايێ راستێ کرتە ل',
            iosStep3Chip: 'Add',
            iosStep3Post: 'بکە و تەمام!',
            desktopCardTitle: 'داگرتن بۆ کۆمپیوتەری T Parwarda',
            desktopCardSub: '(Windows و Mac)',
            desktopIntroText: 'بەرنامەیەک بۆ فێربوون و ڕاهێنان ل سەر شاشەیا کۆمپیوتەری (Desktop). ب ئاسانی دەست ب هەمی تایبەتمەندییان بکە:',
            desktopCtaBtn: 'داگرتنا T Parwarda بۆ کۆمپیوتەری',
            desktopStep1Text: '(Windows, Chrome / Edge): ل سەرێ شریتا ناڤونیشانان کرتە ل Cast, save, and share ← Install page as app بکە.',
            desktopStep2Text: '(Mac, Safari): ل سەرێ شاشێ کرتە ل File ← Add to Dock بکە.',
            footerCopyLink: 'کۆپیکرنا لینکی',
            footerLinkCopied: 'لینک هاتە کۆپیکرن ✓',
            footerContinueWeb: 'نوکە نە، بەردەوام بە ل ناڤ ماڵپەڕی',
            installingWaitBtn: 'چاڤەڕێ بە... ئامادەکرنا ئینستالێ',
            iframeOpenHint: 'ئەگەر د پەنجەرەکا ناڤخۆ دا بی، بۆ ئینستالکرنا ئێکسەر ئەپێ ل دەرڤە ڤەکە:',
            iframeOpenBtn: 'ڤەکرن ل براوزەری بۆ ئینستالێ ↗',
            manualStepsToast: 'پێنگاڤێن ئینستالکرنێ ل خوارێ د دیارن — د براوزەری دا بجهـ بینە.',
            installFloatingBtn: 'ئینستالکرنا ئەپی',
            installSuccess: 'بەرنامێ T Parwarda ب سەرکەفتوویی هاتە ئینستالکرن! 🎉',
            offlineBadge: 'دۆخێ ئوفلاین — فایلێن داگرتی کار دکەن (ژبلی ڤیدیۆیان)',
            videoOfflineNotice: 'ڤیدیۆ ژ دابەزاندنا ئوفلاین هاتینە لادان. بۆ تەماشاکرنا ڤیدیۆیان پێدڤی ب ئینتەرنێتێ هەیە.',
            stagePromptTitle: 'داگرتنا ئوفلاین بۆ {stage}',
            stagePromptBody: 'تە دڤێت هەمی بابەت، مامۆستا، مەلزەمە (PDF/وێنە)، شەرحێن HTML، فلاش کارت و پرسیارێن ڤێ قۆناغێ ل سەر براوزەرێ تە (LocalStorage) بهێنە داگرتن داکو ئوفلاین کار بکەت؟',
            stageExcludesVideos: 'ژبلی ڤیدیۆیان (Videos Excluded)',
            stageBtnDownload: 'بەلێ، هەمیێ دابەزێنە ئوفلاین',
            stageBtnLater: 'پاشی / نەخێر',
            stageReadyBadge: 'ئوفلاین ئامادەیە ✓',
            stageReadyDetails: '{items} تشت و {files} فایل د براوزەری دا هاتنە پاراستن (ژبلی {videos} ڤیدیۆیان)',
            stageBtnRefresh: 'نویکرنەوە',
            stageBtnRemove: 'ژێبرن',
            stageBtnDownloadMini: 'داگرتنا ئوفلاین',
            stageProgressFetching: 'ئامادەکرنا داتایان ژ سێرڤەری...',
            stageProgressSaving: 'پاراستن د ناڤ LocalStorage یا براوزەری دا...',
            stageProgressCaching: 'داگرتنا فایلان ({done}/{total}) ژبلی ڤیدیۆیان...',
            stageDoneToast: '{stage} ب سەرکەفتوویی بۆ ئوفلاین هاتە داگرتن! ✅ ({items} تشت)',
            stageRemovedToast: 'داتایێن ئوفلاین یێن {stage} هاتنە ژێبرن.',
            stageErrToast: 'کێشەیەک د داگرتنا ئوفلاین دا چێبوو: ',
            notifCardTitle: 'نوتیفیکەیشن و ئاگەهداریێن ڕاستەوخۆ',
            notifStatusActive: 'ئەکتیفە — دێ هەمی ئاگەهداری گەهنە تە',
            notifStatusDefault: 'رێگەدانێ بدە داکو ریسالە و ئاگەهداری بێن',
            notifStatusDenied: 'د سێتینگێ براوزەری دا هاتیە گرتن — رێگە بدە',
            notifStatusUnsupported: 'پشتی ئینستالکرنێ ل سەر شاشێ چالاک دبیت',
            notifBtnEnable: 'چالاککرن',
            notifBtnActive: 'ئەکتیفە ✓',
            notifBtnBlocked: 'گرتی یە',
            notifEnabledToast: 'نوتیفیکەیشن هاتنە ئەکتیفکرن! 🔔',
            notifDeniedToast: 'تکایە ل سێتینگێ براوزەری رێگەدانێ بدە نوتیفیکەیشنان.',
            mandatoryLockNote: 'بۆ بکارئینانا بەرنامەی، ئێکسەر ئەپێ ل سەر ئامێرێ خۆ ئینستال بکە',
            skipToAppTitle: 'چوونە ناڤ بەرنامەی',
            batchPromptTitle: 'داگرتنا تەمام بۆ کارکرنێ بێ ئینتەرنێت',
            batchPromptBody: 'تە دڤێت هەمی هەلبژارتن (پرسیار)، فلاش کارت، مەلزەمە، بابەت و مامۆستایێن قۆناغێن خۆ — دگەل دیزاین و فۆنت و هەمی لاپەڕێن بەرنامەی ب تەمامی بهێنە داگرتن داکو ئێکسەر بێ ئینتەرنێت کار بکەت؟',
            batchSelectedLabel: 'قۆناغێن هەلبژارتی:',
            batchIncludesChip: 'هەمی هەلبژارتن، فلاش کارت، مەلزەمە و بابەت',
            batchAppDesignChip: 'دیزاین و فۆنت و هەمی لاپەڕێن بەرنامەی کامل',
            batchBtnDownload: 'بەلێ، هەمیێ دابەزێنە ئوفلاین',
            batchBtnLater: 'پاشی / نەخێر',
            batchProgressTitle: 'داگرتنا ئوفلاین بەردەوامە...',
            batchProgressShell: 'داگرتنا دیزاین، فۆنت و هەمی لاپەڕێن بەرنامەی ({done}/{total})...',
            batchProgressData: 'نویکرنا پرسیار، فلاش کارت و داتایان ژ سێرڤەری...',
            batchProgressStage: 'داگرتنا {stage} ({idx}/{totalStages})...',
            batchDoneToast: 'هەمی قۆناغ، هەلبژارتن، فلاش کارت و دیزاینێ بەرنامەی بۆ ئوفلاین هاتنە داگرتن! ✅ ({stages} قۆناغ • {items} تشت)'
        },
        ku_so: {
            installHeaderSub: 'بۆ ئەندرۆید، ئایفۆن، ئایپاد و کۆمپیوتەر (Windows / Mac)',
            tabAndroid: 'ئەندرۆید',
            tabIos: 'ئایفۆن / ئایپاد',
            tabDesktop: 'کۆمپیوتەر',
            androidCardTitle: 'دابەزاندنی T Parwarda بۆ ئەندرۆید',
            androidCardSub: '(Samsung, Xiaomi و هتد)',
            androidCompatBadge: 'بە باشی کاردەکات',
            androidCtaBtn: 'دابەزاندنی بەرنامە بۆ ئەندرۆید (Install)',
            androidStepsHint: 'ئەگەر ڕاستەوخۆ دانەبەزێت، ئەم ٢ هەنگاوە لە Chrome دا جێبەجێ بکە:',
            androidStep1Text: 'لە سەرەوەی وێبگەڕی Chrome کرتە لە نیشانەی (⋮) بکە.',
            androidStep2Html: 'لە ژێر مینیۆکەدا، کرتە لە «Install app» یان «Add to Home screen» بکە.',
            iosCardTitle: 'دابەزاندن بۆ ئایفۆن و ئایپاد (iPhone & iPad)',
            iosIntroText: 'لە سیستەمی ئایفۆن و ئایپاد بەم ٣ هەنگاوە ئاسانە بەرنامەکە دابەزێنە سەر شاشەی سەرەکی:',
            iosStep1Pre: 'لە خوارەوەی Safari کرتە لە دوگمەی',
            iosStep1Chip: 'Share',
            iosStep1Post: 'بکە.',
            iosStep2Pre: 'لیستەکە بەرە خوارەوە و کرتە لە',
            iosStep2Chip: 'Add to Home Screen',
            iosStep2Post: '(زیادکردن بۆ شاشەی سەرەکی) بکە.',
            iosStep3Pre: 'لە سەرەوە لای ڕاست کرتە لە',
            iosStep3Chip: 'Add',
            iosStep3Post: 'بکە و تەواو!',
            desktopCardTitle: 'دابەزاندن بۆ کۆمپیوتەر T Parwarda',
            desktopCardSub: '(Windows و Mac)',
            desktopIntroText: 'بەرنامەیەک بۆ فێربوون و ڕاهێنان لەسەر شاشەی کۆمپیوتەر (Desktop). بە ئاسانی دەستت بە هەموو تایبەتمەندییەکان بگات:',
            desktopCtaBtn: 'دابەزاندنی T Parwarda بۆ کۆمپیوتەر',
            desktopStep1Text: '(Windows, Chrome / Edge): لە سەرەوەی شریتی ناونیشان کرتە لە Cast, save, and share ← Install page as app بکە.',
            desktopStep2Text: '(Mac, Safari): لە سەرەوەی شاشە کرتە لە File ← Add to Dock بکە.',
            footerCopyLink: 'کۆپیکردنی لینک',
            footerLinkCopied: 'لینک کۆپی کرا ✓',
            footerContinueWeb: 'ئێستا نا، بەردەوام بە لە وێبگەڕ',
            installingWaitBtn: 'چاوەڕێ بکە... ئامادەکردنی دامەزراندن',
            iframeOpenHint: 'لە پەنجەرەی ناوخۆییدا براوزەر ڕێگە بە ئینستال نادات؛ لە تابێکی نوێدا بیکەرەوە:',
            iframeOpenBtn: 'کردنەوە لە وێبگەڕ بۆ دامەزراندن ↗',
            manualStepsToast: 'هەنگاوەکانی دامەزراندن لە خوارەوە دیارن — لە وێبگەڕەکەتدا جێبەجێیان بکە.',
            installFloatingBtn: 'دامەزراندنی ئەپ',
            installSuccess: 'بەرنامەی T Parwarda بە سەرکەوتوویی دامەزرا! 🎉',
            offlineBadge: 'دۆخی ئۆفلاین — فایلە دابەزێنراوەکان کار دەکەن (جگە لە ڤیدیۆ)',
            videoOfflineNotice: 'ڤیدیۆکان لە دابەزاندنی ئۆفلاین لادراون. بۆ سەیرکردنی ڤیدیۆ پێویستت بە ئینتەرنێتە.',
            stagePromptTitle: 'دابەزاندنی ئۆفلاین بۆ {stage}',
            stagePromptBody: 'دەتەوێت هەموو وانە، مامۆستا، مەلزەمە (PDF/وێنە)، شیکردنەوەی HTML، فلاش کارت و پرسیارەکانی ئەم قۆناغە لە ناو براوزەرەکەت (LocalStorage) دابەزێنرێت تا ئۆفلاین کار بکات؟',
            stageExcludesVideos: 'جگە لە ڤیدیۆکان (Videos Excluded)',
            stageBtnDownload: 'بەڵێ، هەمووی دابەزێنە ئۆفلاین',
            stageBtnLater: 'دواتر / نەخێر',
            stageReadyBadge: 'ئۆفلاین ئامادەیە ✓',
            stageReadyDetails: '{items} بڕگە و {files} فایل لە براوزەر پاشەکەوتکران (جگە لە {videos} ڤیدیۆ)',
            stageBtnRefresh: 'نوێکردنەوە',
            stageBtnRemove: 'سڕینەوە',
            stageBtnDownloadMini: 'دابەزاندنی ئۆفلاین',
            stageProgressFetching: 'ئامادەکردنی داتاکان لە سێرڤەرەوە...',
            stageProgressSaving: 'پاشەکەوتکردن لە ناو LocalStorage...',
            stageProgressCaching: 'دابەزاندنی فایلەکان ({done}/{total}) جگە لە ڤیدیۆ...',
            stageDoneToast: '{stage} بە سەرکەوتوویی بۆ ئۆفلاین دابەزێنرا! ✅ ({items} بڕگە)',
            stageRemovedToast: 'داتا ئۆفلاینەکانی {stage} سڕانەوە.',
            stageErrToast: 'هەڵە لە دابەزاندنی ئۆفلاین: ',
            notifCardTitle: 'نوتیفیکەیشن و ئاگادارکردنەوەکان',
            notifStatusActive: 'چالاکە — هەموو ئاگادارییەکان دەتگاتێ',
            notifStatusDefault: 'ڕێگە بدە بۆ گەیشتنی نامە و ئاگادارییەکان',
            notifStatusDenied: 'لە ڕێکخستنی وێبگەڕدا بلۆک کراوە — ڕێگە بدە',
            notifStatusUnsupported: 'دوای دامەزراندن لەسەر شاشە چالاک دەبێت',
            notifBtnEnable: 'چالاککردن',
            notifBtnActive: 'چالاکە ✓',
            notifBtnBlocked: 'بلۆککراوە',
            notifEnabledToast: 'نوتیفیکەیشن چالاک کرا! 🔔',
            notifDeniedToast: 'تکایە لە ڕێکخستنی وێبگەڕ ڕێگە بە نوتیفیکەیشن بدە.',
            mandatoryLockNote: 'بۆ بەکارهێنانی بەرنامەکە، سەرەتا ئەپەکە دابمەزرێنە',
            skipToAppTitle: 'چوونە ناو بەرنامە',
            batchPromptTitle: 'دابەزاندنی تەواو بۆ کارکردن بێ ئینتەرنێت',
            batchPromptBody: 'دەتەوێت هەموو هەڵبژاردن (پرسیار)، فلاش کارت، مەلزەمە، بابەت و مامۆستاکانی قۆناغەکانت — لەگەڵ دیزاین و فۆنت و هەموو لاپەڕەکانی بەرنامەکە بە تەواوی دابەزێنرێن تا ئۆفلاین کار بکات؟',
            batchSelectedLabel: 'قۆناغە هەڵبژێردراوەکان:',
            batchIncludesChip: 'هەموو هەڵبژاردن، فلاش کارت، مەلزەمە و وانە',
            batchAppDesignChip: 'دیزاین و فۆنت و هەموو لاپەڕەکانی بەرنامە بە تەواوی',
            batchBtnDownload: 'بەڵێ، هەمووی دابەزێنە ئۆفلاین',
            batchBtnLater: 'دواتر / نەخێر',
            batchProgressTitle: 'دابەزاندنی ئۆفلاین بەردەوامە...',
            batchProgressShell: 'دابەزاندنی دیزاین، فۆنت و لاپەڕەکانی بەرنامە ({done}/{total})...',
            batchProgressData: 'نوێکردنەوەی پرسیار و فلاش کارت لە سێرڤەرەوە...',
            batchProgressStage: 'دابەزاندنی {stage} ({idx}/{totalStages})...',
            batchDoneToast: 'هەموو قۆناغ، هەڵبژاردن، فلاش کارت و دیزاینی بەرنامە بۆ ئۆفلاین دابەزێنران! ✅ ({stages} قۆناغ • {items} بڕگە)'
        },
        ar: {
            installHeaderSub: 'لأندرويد، آيفون، آيباد والكمبيوتر (Windows / Mac)',
            tabAndroid: 'أندرويد',
            tabIos: 'آيفون / آيباد',
            tabDesktop: 'الكمبيوتر',
            androidCardTitle: 'تنزيل T Parwarda للأندرويد',
            androidCardSub: '(Samsung, Xiaomi وغيرها)',
            androidCompatBadge: 'يعمل بكفاءة',
            androidCtaBtn: 'تثبيت التطبيق للأندرويد (Install)',
            androidStepsHint: 'إذا لم يظهر التثبيت المباشر، اتبع هاتين الخطوتين في Chrome:',
            androidStep1Text: 'في أعلى متصفح Chrome اضغط على القائمة (⋮).',
            androidStep2Html: 'من القائمة الظاهرة، اضغط على «Install app» أو «Add to Home screen».',
            iosCardTitle: 'التثبيت للآيفون والآيباد (iPhone & iPad)',
            iosIntroText: 'على نظام iOS يمكنك تثبيت التطبيق على شاشتك الرئيسية بهذه الخطوات الثلاث البسيطة:',
            iosStep1Pre: 'أسفل متصفح Safari اضغط على زر',
            iosStep1Chip: 'Share',
            iosStep1Post: '.',
            iosStep2Pre: 'مرّر القائمة للأسفل واضغط على',
            iosStep2Chip: 'Add to Home Screen',
            iosStep2Post: '(إضافة إلى الشاشة الرئيسية).',
            iosStep3Pre: 'في الزاوية العلوية اضغط على',
            iosStep3Chip: 'Add',
            iosStep3Post: 'وسيتم التثبيت!',
            desktopCardTitle: 'تنزيل T Parwarda للكمبيوتر',
            desktopCardSub: '(Windows و Mac)',
            desktopIntroText: 'تطبيق للتعلّم والتدريب مباشرة على شاشة الكمبيوتر (Desktop) لتصل لجميع المزايا بسهولة:',
            desktopCtaBtn: 'تثبيت T Parwarda للكمبيوتر',
            desktopStep1Text: '(Windows, Chrome / Edge): في أعلى شريط العنوان اضغط على Cast, save, and share ← Install page as app.',
            desktopStep2Text: '(Mac, Safari): في أعلى الشاشة اضغط على File ← Add to Dock.',
            footerCopyLink: 'نسخ الرابط',
            footerLinkCopied: 'تم نسخ الرابط ✓',
            footerContinueWeb: 'ليس الآن، المتابعة في الموقع',
            installingWaitBtn: 'جاري التجهيز للتثبيت الفوري...',
            iframeOpenHint: 'التثبيت المباشر غير متاح داخل إطار المعاينة؛ افتح الموقع في المتصفح مباشرة:',
            iframeOpenBtn: 'فتح في المتصفح للتثبيت ↗',
            manualStepsToast: 'اتبع الخطوات الموضحة بالأسفل للتثبيت من المتصفح.',
            installFloatingBtn: 'تثبيت التطبيق',
            installSuccess: 'تم تثبيت تطبيق T Parwarda بنجاح! 🎉',
            offlineBadge: 'وضع عدم الاتصال — الملفات المحفوظة تعمل الآن (باستثناء الفيديو)',
            videoOfflineNotice: 'تم استثناء الفيديوهات من الحفظ أوفلاين. يتطلب تشغيل الفيديو اتصالاً بالإنترنت.',
            stagePromptTitle: 'التنزيل للعمل أوفلاين لـ {stage}',
            stagePromptBody: 'هل تريد تنزيل جميع المواد، المعلمين، الملازم (PDF/صور)، شروحات HTML، البطاقات والاختبارات لهذه المرحلة في تخزين المتصفح (LocalStorage) لتعمل بدون إنترنت؟',
            stageExcludesVideos: 'باستثناء الفيديوهات (Videos Excluded)',
            stageBtnDownload: 'نعم، نزّل الكل أوفلاين',
            stageBtnLater: 'لاحقاً / لا',
            stageReadyBadge: 'جاهز أوفلاين ✓',
            stageReadyDetails: 'تم حفظ {items} عنصر و {files} ملف في المتصفح (تم استثناء {videos} فيديو)',
            stageBtnRefresh: 'تحديث',
            stageBtnRemove: 'حذف',
            stageBtnDownloadMini: 'حفظ أوفلاين',
            stageProgressFetching: 'جاري جلب بيانات المرحلة...',
            stageProgressSaving: 'جاري الحفظ في LocalStorage...',
            stageProgressCaching: 'جاري تنزيل الملفات ({done}/{total}) باستثناء الفيديو...',
            stageDoneToast: 'تم تنزيل {stage} للعمل أوفلاين بنجاح! ✅ ({items} عنصر)',
            stageRemovedToast: 'تم حذف بيانات الأوفلاين لـ {stage}.',
            stageErrToast: 'حدث خطأ أثناء التنزيل أوفلاين: ',
            notifCardTitle: 'الإشعارات والتنبيهات الفورية',
            notifStatusActive: 'مُفعّل — ستصلك جميع الإشعارات فوراً',
            notifStatusDefault: 'اسمح بالإشعارات لتصلك الرسائل والتنبيهات',
            notifStatusDenied: 'محظورة من إعدادات المتصفح — قم بالسماح',
            notifStatusUnsupported: 'تُفعّل بعد التثبيت على الشاشة الرئيسية',
            notifBtnEnable: 'تفعيل الآن',
            notifBtnActive: 'مُفعّل ✓',
            notifBtnBlocked: 'محظور',
            notifEnabledToast: 'تم تفعيل الإشعارات بنجاح! 🔔',
            notifDeniedToast: 'يرجى السماح بالإشعارات من إعدادات الموقع في المتصفح.',
            mandatoryLockNote: 'لاستخدام التطبيق، يرجى تثبيته على جهازك أولاً',
            skipToAppTitle: 'الدخول إلى التطبيق',
            batchPromptTitle: 'تنزيل كامل للعمل بدون إنترنت',
            batchPromptBody: 'هل تريد تنزيل جميع الاختبارات، البطاقات التعليمية، الملازم، المواد والمعلمين لمراحلك المختارة — مع كامل تصميم التطبيق والخطوط وجميع الصفحات ليعمل فوراً بدون إنترنت؟',
            batchSelectedLabel: 'المراحل المختارة:',
            batchIncludesChip: 'جميع الاختبارات والبطاقات والملازم والمواد',
            batchAppDesignChip: 'كامل تصميم التطبيق والخطوط وجميع الصفحات',
            batchBtnDownload: 'نعم، نزّل الكل أوفلاين',
            batchBtnLater: 'لاحقاً / لا',
            batchProgressTitle: 'جاري التنزيل للعمل أوفلاين...',
            batchProgressShell: 'تنزيل التصميم والخطوط وصفحات التطبيق ({done}/{total})...',
            batchProgressData: 'جلب أحدث الاختبارات والبطاقات من الخادم...',
            batchProgressStage: 'تنزيل {stage} ({idx}/{totalStages})...',
            batchDoneToast: 'تم تنزيل جميع المراحل والاختبارات والبطاقات وتصميم التطبيق أوفلاين! ✅ ({stages} مرحلة • {items} عنصر)'
        },
        en: {
            installHeaderSub: 'For Android, iPhone, iPad & Desktop (Windows / Mac)',
            tabAndroid: 'Android',
            tabIos: 'iPhone / iPad',
            tabDesktop: 'Desktop',
            androidCardTitle: 'Install T Parwarda for Android',
            androidCardSub: '(Samsung, Xiaomi, Pixel, etc.)',
            androidCompatBadge: 'Ready to Install',
            androidCtaBtn: 'Install App for Android',
            androidStepsHint: 'Or install manually in Chrome with these 2 quick steps:',
            androidStep1Text: 'Tap the three dots (⋮) in the top corner of Chrome.',
            androidStep2Html: 'Tap «Install app» or «Add to Home screen» in the menu.',
            iosCardTitle: 'Install for iPhone & iPad',
            iosIntroText: 'Install T Parwarda onto your iOS home screen in 3 easy steps:',
            iosStep1Pre: 'At the bottom of Safari, tap the',
            iosStep1Chip: 'Share',
            iosStep1Post: 'button.',
            iosStep2Pre: 'Scroll down the sheet and tap',
            iosStep2Chip: 'Add to Home Screen',
            iosStep2Post: '.',
            iosStep3Pre: 'At the top right, tap',
            iosStep3Chip: 'Add',
            iosStep3Post: 'to finish!',
            desktopCardTitle: 'Install T Parwarda for Desktop',
            desktopCardSub: '(Windows & Mac)',
            desktopIntroText: 'Launch as a dedicated desktop app for fast learning and offline stage access:',
            desktopCtaBtn: 'Install T Parwarda for Desktop',
            desktopStep1Text: '(Windows, Chrome / Edge): Click Cast, save, and share → Install page as app in the top toolbar.',
            desktopStep2Text: '(Mac, Safari): Click File → Add to Dock in the top menu bar.',
            footerCopyLink: 'Copy Link',
            footerLinkCopied: 'Link copied ✓',
            footerContinueWeb: 'Not now, continue in browser',
            installingWaitBtn: 'Preparing instant install...',
            iframeOpenHint: 'Direct install is blocked inside an embedded preview; open directly in your browser:',
            iframeOpenBtn: 'Open in Browser to Install ↗',
            manualStepsToast: 'Follow the illustrated steps below in your browser.',
            installFloatingBtn: 'Install App',
            installSuccess: 'T Parwarda App installed successfully! 🎉',
            offlineBadge: 'Offline Mode — Saved stage content active (videos excluded)',
            videoOfflineNotice: 'Videos are excluded from offline downloads. Connect to the internet to watch videos.',
            stagePromptTitle: 'Offline Download for {stage}',
            stagePromptBody: 'Do you want to download all subjects, teachers, study notes (PDF/images), HTML lessons, flashcards & quizzes for this stage into your browser (LocalStorage + Cache) so it works offline?',
            stageExcludesVideos: 'Excluding Videos',
            stageBtnDownload: 'Yes, Download Offline',
            stageBtnLater: 'Not Now',
            stageReadyBadge: 'Offline Ready ✓',
            stageReadyDetails: '{items} items & {files} files saved in browser ({videos} videos excluded)',
            stageBtnRefresh: 'Update',
            stageBtnRemove: 'Remove',
            stageBtnDownloadMini: 'Save Offline',
            stageProgressFetching: 'Fetching stage data from server...',
            stageProgressSaving: 'Saving records to browser LocalStorage...',
            stageProgressCaching: 'Caching study files ({done}/{total}) excluding videos...',
            stageDoneToast: '{stage} downloaded for offline use! ✅ ({items} items)',
            stageRemovedToast: 'Offline data removed for {stage}.',
            stageErrToast: 'Offline download error: ',
            notifCardTitle: 'Push Notifications & Alerts',
            notifStatusActive: 'Active — you will receive all alerts',
            notifStatusDefault: 'Allow notifications to receive announcements',
            notifStatusDenied: 'Blocked in browser settings — allow notifications',
            notifStatusUnsupported: 'Activates after installing to Home Screen',
            notifBtnEnable: 'Allow',
            notifBtnActive: 'Active ✓',
            notifBtnBlocked: 'Blocked',
            notifEnabledToast: 'Notifications are now active! 🔔',
            notifDeniedToast: 'Please allow notifications in your browser site settings.',
            mandatoryLockNote: 'Install T Parwarda on your device to launch the app',
            skipToAppTitle: 'Continue to App',
            batchPromptTitle: 'Download Everything for Offline Use',
            batchPromptBody: 'Do you want to download all quizzes, flashcards, study materials, subjects & teachers for your selected stages — plus the complete app design, fonts & every page so everything works offline immediately?',
            batchSelectedLabel: 'Selected Stages:',
            batchIncludesChip: 'All Quizzes, Flashcards, Notes & Subjects',
            batchAppDesignChip: 'Complete App Design, Fonts & All Pages',
            batchBtnDownload: 'Yes, Download Everything Offline',
            batchBtnLater: 'Not Now',
            batchProgressTitle: 'Downloading Everything Offline...',
            batchProgressShell: 'Caching complete app design, fonts & pages ({done}/{total})...',
            batchProgressData: 'Syncing quizzes, flashcards & lessons from server...',
            batchProgressStage: 'Downloading {stage} ({idx}/{totalStages})...',
            batchDoneToast: 'All stages, quizzes, flashcards & complete app design are ready offline! ✅ ({stages} stages • {items} items)'
        },
        syr: {
            installHeaderSub: 'ܠܐܢܕܪܘܝܕ، ܐܝܦܘܢ، ܐܝܦܐܕ ܘܟܡܦܝܘܬܪ (Windows / Mac)',
            tabAndroid: 'ܐܢܕܪܘܝܕ',
            tabIos: 'ܐܝܦܘܢ / ܐܝܦܐܕ',
            tabDesktop: 'ܟܡܦܝܘܬܪ',
            androidCardTitle: 'ܢܚܬܬܐ ܕ T Parwarda ܠܐܢܕܪܘܝܕ',
            androidCardSub: '(Samsung, Xiaomi ܘܫܪܟܐ)',
            androidCompatBadge: 'ܡܛܝܒܐ ܝܠܗ',
            androidCtaBtn: 'ܡܬܒ ܬܛܒܝܩܐ ܠܐܢܕܪܘܝܕ (Install)',
            androidStepsHint: 'ܐܢ ܠܐ ܢܚܬ ܬܪܝܨܐܝܬ، ܥܒܕ ܗܠܝܢ ܬܪܝܢ ܦܣܘܥܝ̈ܬܐ ܒ Chrome:',
            androidStep1Text: 'ܒܪܝܫܐ ܕ Chrome ܢܩܘܫ ܥܠ ܬܠܬ ܢܘܩ̈ܙܐ (⋮).',
            androidStep2Html: 'ܒܡܟܬܒܢܘܬܐ ܢܩܘܫ ܥܠ «Install app» ܐܘ «Add to Home screen».',
            iosCardTitle: 'ܡܬܒܬܐ ܠܐܝܦܘܢ ܘܐܝܦܐܕ (iPhone & iPad)',
            iosIntroText: 'ܒܛܟܣܐ ܕ iOS ܡܬܒ ܬܛܒܝܩܐ ܥܠ ܫܫܬܐ ܪܫܝܬܐ ܒܗܠܝܢ ٣ ܦܣܘܥܝ̈ܬܐ:',
            iosStep1Pre: 'ܒܬܚܬܝܐ ܕ Safari ܢܩܘܫ ܥܠ',
            iosStep1Chip: 'Share',
            iosStep1Post: '.',
            iosStep2Pre: 'ܨܠܝ ܠܬܚܬ ܘܢܩܘܫ ܥܠ',
            iosStep2Chip: 'Add to Home Screen',
            iosStep2Post: '.',
            iosStep3Pre: 'ܒܩܪܢܐ ܥܠܝܐ ܢܩܘܫ ܥܠ',
            iosStep3Chip: 'Add',
            iosStep3Post: 'ܘܫܠܡ!',
            desktopCardTitle: 'ܢܚܬܬܐ ܕ T Parwarda ܠܟܡܦܝܘܬܪ',
            desktopCardSub: '(Windows ܘ Mac)',
            desktopIntroText: 'ܬܛܒܝܩܐ ܠܝܘܠܦܢܐ ܥܠ ܫܫܬܐ ܕܟܡܦܝܘܬܪ (Desktop) ܕܦܠܚ ܒܦܫܝܛܘܬܐ:',
            desktopCtaBtn: 'ܢܚܬܬܐ ܕ T Parwarda ܠܟܡܦܝܘܬܪ',
            desktopStep1Text: '(Windows, Chrome / Edge): ܢܩܘܫ ܥܠ Cast, save, and share ← Install page as app.',
            desktopStep2Text: '(Mac, Safari): ܢܩܘܫ ܥܠ File ← Add to Dock.',
            footerCopyLink: 'ܢܣܘܟ ܐܣܘܪܐ',
            footerLinkCopied: 'ܐܣܘܪܐ ܐܬܢܣܟ ✓',
            footerContinueWeb: 'ܠܐ ܗܫܐ، ܐܡܢ ܒܕܦܐ',
            installingWaitBtn: 'ܡܛܝܒܬܐ ܕܡܬܒܬܐ...',
            iframeOpenHint: 'ܦܬܚ ܕܦܐ ܒܡܦܬܚܢܐ ܬܪܝܨܐܝܬ ܠܡܬܒܬܐ:',
            iframeOpenBtn: 'ܦܬܚ ܒܡܦܬܚܢܐ ܠܡܬܒܬܐ ↗',
            manualStepsToast: 'ܥܒܕ ܦܣܘܥܝ̈ܬܐ ܕܠܬܚܬ ܒܡܦܬܚܢܐ ܕܝܠܟ.',
            installFloatingBtn: 'ܡܬܒܬܐ ܕܬܛܒܝܩܐ',
            installSuccess: 'ܬܛܒܝܩܐ ܕ T Parwarda ܐܬܬܣܝܡ ܒܟܫܝܪܘܬܐ! 🎉',
            offlineBadge: 'ܐܝܟܢܝܘܬܐ ܕܠܐ ܐܢܬܪܢܝܛ — ܦܝܠ̈ܐ ܢܛܝܪ̈ܐ ܦܠܚܝܢ (ܣܛܪ ܡܢ ܦܝܕܝܘ)',
            videoOfflineNotice: 'ܦܝܕܝܘ̈ܗܬ ܠܐ ܡܬܢܚܬܝܢ ܠܐܘܦܠܝܢ. ܒܥܝܬ ܐܢܬܪܢܝܛ ܠܚܙܝܬܐ ܕܦܝܕܝܘ.',
            stagePromptTitle: 'ܢܚܬܬܐ ܕܐܘܦܠܝܢ ܠـ {stage}',
            stagePromptBody: 'ܒܥܝܬ ܟܠ ܡܠܘ̈ܐܐ، ܡܠܦܢ̈ܐ، ܡܙܡܘ̈ܪܐ (PDF/ܨܘܪ̈ܬܐ)، ܦܫܩ̈ܐ ܕHTML، ܦܬܩ̈ܐ ܘܫܘܐܠ̈ܐ ܕܗܢܐ ܫܟܒܬܐ ܢܬܢܛܪܘܢ ܒLocalStorage ܕܡܦܬܚܢܟ ܕܢܦܠܚ ܕܠܐ ܐܢܬܪܢܝܛ؟',
            stageExcludesVideos: 'ܣܛܪ ܡܢ ܦܝܕܝܘ̈ܗܬ (Videos Excluded)',
            stageBtnDownload: 'ܐܝܢ، ܢܚܬ ܟܠ ܠܐܘܦܠܝܢ',
            stageBtnLater: 'ܒܬܪܟܢ / ܠܐ',
            stageReadyBadge: 'ܡܛܝܒܐ ܠܐܘܦܠܝܢ ✓',
            stageReadyDetails: '{items} ܡܠܘ̈ܐܐ ܘ {files} ܦܝܠ̈ܐ ܐܬܢܛܪܘ (ܣܛܪ ܡܢ {videos} ܦܝܕܝܘ)',
            stageBtnRefresh: 'ܚܕܬ',
            stageBtnRemove: 'ܠܚܝ',
            stageBtnDownloadMini: 'ܢܛܪ ܐܘܦܠܝܢ',
            stageProgressFetching: 'ܛܥܢܬܐ ܕܓܠܝܘ̈ܬܐ ܡܢ ܣܝܪܒܪ...',
            stageProgressSaving: 'ܢܛܪܬܐ ܒLocalStorage ܕܡܦܬܚܢܐ...',
            stageProgressCaching: 'ܢܚܬܬܐ ܕܦܝܠ̈ܐ ({done}/{total}) ܣܛܪ ܡܢ ܦܝܕܝܘ...',
            stageDoneToast: '{stage} ܐܬܢܚܬ ܠܐܘܦܠܝܢ ܒܟܫܝܪܘܬܐ! ✅ ({items} ܡܠܘ̈ܐܐ)',
            stageRemovedToast: 'ܓܠܝܘ̈ܬܐ ܕܐܘܦܠܝܢ ܕ{stage} ܐܬܠܚܝ.',
            stageErrToast: 'ܛܘܥܝܐ ܒܢܚܬܬܐ ܕܐܘܦܠܝܢ: ',
            notifCardTitle: 'ܡܘܕܥܢܘ̈ܬܐ ܘܙܗܪ̈ܐ',
            notifStatusActive: 'ܦܠܝܛܐ ܝܠܗ — ܟܠ ܡܘܕܥܢܘ̈ܬܐ ܡܛܝܢ ܠܟ',
            notifStatusDefault: 'ܗܒ ܦܣܣܐ ܠܩܒܠܬܐ ܕܡܘܕܥܢܘ̈ܬܐ',
            notifStatusDenied: 'ܟܠܝܐ ܝܠܗ ܒܬܘܩܢ̈ܐ — ܗܒ ܦܣܣܐ',
            notifStatusUnsupported: 'ܦܠܚܐ ܒܬܪ ܡܬܒܬܐ ܥܠ ܫܫܬܐ',
            notifBtnEnable: 'ܫܪܝ',
            notifBtnActive: 'ܦܠܝܛܐ ✓',
            notifBtnBlocked: 'ܟܠܝܐ',
            notifEnabledToast: 'ܡܘܕܥܢܘ̈ܬܐ ܐܬܦܠܚܝ! 🔔',
            notifDeniedToast: 'ܦܣܣ ܡܘܕܥܢܘ̈ܬܐ ܡܢ ܬܘܩܢ̈ܐ ܕܡܦܬܚܢܐ.',
            mandatoryLockNote: 'ܠܡܦܠܚܬܐ ܕܬܛܒܝܩܐ، ܡܬܒ ܠܗ ܥܠ ܐܡܪܐ ܕܝܠܟ',
            skipToAppTitle: 'ܥܘܠ ܠܬܛܒܝܩܐ',
            batchPromptTitle: 'ܢܚܬܬܐ ܡܫܡܠܝܬܐ ܕܠܐ ܐܢܬܪܢܝܛ',
            batchPromptBody: 'ܒܥܝܬ ܟܠ ܫܘܐܠ̈ܐ، ܦܬܩ̈ܐ، ܡܙܡܘ̈ܪܐ، ܡܠܘ̈ܐܐ ܘܡܠܦܢ̈ܐ ܕܡܪ̈ܚܠܝܟ ܓܒܝ̈ܐ — ܥܡ ܟܠܗ ܨܘܪܬܐ ܘܕܦ̈ܐ ܕܬܛܒܝܩܐ ܢܬܢܚܬܘܢ ܕܢܦܠܚ ܕܠܐ ܐܢܬܪܢܝܛ؟',
            batchSelectedLabel: 'ܡܪ̈ܚܠܐ ܓܒܝ̈ܐ:',
            batchIncludesChip: 'ܟܠ ܫܘܐܠ̈ܐ، ܦܬܩ̈ܐ ܘܡܙܡܘ̈ܪܐ',
            batchAppDesignChip: 'ܟܠܗ ܨܘܪܬܐ ܘܕܦ̈ܐ ܘܣܦܪ̈ܐ ܕܬܛܒܝܩܐ',
            batchBtnDownload: 'ܐܝܢ، ܢܚܬ ܟܠ ܠܐܘܦܠܝܢ',
            batchBtnLater: 'ܒܬܪܟܢ / ܠܐ',
            batchProgressTitle: 'ܢܚܬܬܐ ܕܐܘܦܠܝܢ ܐܡܝܢܐ ܝܠܗ...',
            batchProgressShell: 'ܢܚܬܬܐ ܕܨܘܪܬܐ ܘܕܦ̈ܐ ܕܬܛܒܝܩܐ ({done}/{total})...',
            batchProgressData: 'ܚܕܬܬܐ ܕܓܠܝܘ̈ܬܐ ܡܢ ܣܝܪܒܪ...',
            batchProgressStage: 'ܢܚܬܬܐ ܕ{stage} ({idx}/{totalStages})...',
            batchDoneToast: 'ܟܠ ܡܪ̈ܚܠܐ، ܫܘܐܠ̈ܐ، ܦܬܩ̈ܐ ܘܨܘܪܬܐ ܕܬܛܒܝܩܐ ܐܬܢܚܬܘ ܠܐܘܦܠܝܢ! ✅ ({stages} ܡܪ̈ܚܠܐ • {items} ܡܠܘ̈ܐܐ)'
        }
    };

    function pt(key, vars) {
        const lang = getActiveLang();
        const dict = UI_TEXT[lang] || UI_TEXT.ku_ba;
        let val = dict[key] !== undefined ? dict[key] : (UI_TEXT.ku_ba[key] || key);
        if (vars && typeof vars === 'object') {
            Object.keys(vars).forEach(k => {
                val = val.replace(new RegExp('\\{' + k + '\\}', 'g'), String(vars[k]));
            });
        }
        return val;
    }

    function showToast(msg, type) {
        if (global.CloudflareLessons && typeof global.CloudflareLessons.showToast === 'function') {
            global.CloudflareLessons.showToast(msg, type || 'info');
            return;
        }
        let el = document.getElementById('tp-pwa-toast');
        if (!el) {
            el = document.createElement('div');
            el.id = 'tp-pwa-toast';
            el.style.cssText = 'position:fixed;bottom:22px;left:50%;transform:translateX(-50%);z-index:2147483000;padding:12px 18px;border-radius:12px;color:#fff;font-family:inherit;font-size:0.88rem;font-weight:700;box-shadow:0 12px 30px rgba(0,0,0,0.35);display:flex;align-items:center;gap:8px;max-width:92vw;transition:opacity 0.25s;';
            document.body.appendChild(el);
        }
        el.style.background = type === 'error' ? '#b91c1c' : (type === 'success' ? '#059669' : '#1d4ed8');
        el.textContent = msg;
        el.style.opacity = '1';
        clearTimeout(el._t);
        el._t = setTimeout(() => { el.style.opacity = '0'; }, 3800);
    }

    // =====================================================================
    // 2. SERVICE WORKER REGISTRATION & OFFLINE INDICATOR
    // =====================================================================
    function registerServiceWorker() {
        if (!('serviceWorker' in navigator)) return;
        navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).then((reg) => {
            swRegistration = reg;
            if (typeof reg.update === 'function') {
                reg.update().catch(() => {});
            }
            if (reg.active) {
                try { reg.active.postMessage({ type: 'WARM_START_PAGE' }); } catch (e) {}
            }
        }).catch(() => {});

        try {
            navigator.serviceWorker.addEventListener('controllerchange', () => {
                if (typeof navigator !== 'undefined' && navigator.onLine !== false) {
                    setTimeout(() => autoDownloadStartPageForOffline(true), 250);
                }
            });
        } catch (e) {}
    }

    function updateOfflineIndicator() {
        let banner = document.getElementById('tp-offline-indicator');
        const offline = navigator.onLine === false;
        if (!offline) {
            if (banner) banner.style.display = 'none';
            return;
        }
        if (!banner) {
            banner = document.createElement('div');
            banner.id = 'tp-offline-indicator';
            banner.style.cssText = 'position:fixed;bottom:14px;right:14px;z-index:2147482000;display:flex;align-items:center;gap:8px;padding:9px 14px;border-radius:12px;background:#0F172A;color:#F8FAFC;border:1px solid rgba(56,189,248,0.45);box-shadow:0 10px 25px rgba(0,0,0,0.35);font-size:0.8rem;font-weight:700;max-width:92vw;';
            document.body.appendChild(banner);
        }
        banner.dir = isRtlLang(getActiveLang()) ? 'rtl' : 'ltr';
        banner.innerHTML = `
            <span style="width:9px;height:9px;border-radius:50%;background:#10B981;flex-shrink:0;box-shadow:0 0 8px #10B981;"></span>
            <span>${escapeHtml(pt('offlineBadge'))}</span>
        `;
        banner.style.display = 'flex';
    }

    // =====================================================================
    // 3. T PARWARDA HERO ICON TILE & PLATFORM SCREENSHOT UI RENDERING
    // =====================================================================
    function formatMixedRtlText(str) {
        const escaped = escapeHtml(str);
        return escaped.replace(/\(([A-Za-z0-9\s\/&amp;,.\-]+)\)/g, function (m) {
            return '<span dir="ltr" style="unicode-bidi:isolate;display:inline-block;">' + m + '</span>';
        });
    }

    function getWhiteSquareLogoTileSvg() {
        return `
<div style="width:62px;height:62px;border-radius:17px;background:linear-gradient(180deg,#FFFFFF 0%,#F8FAFC 100%);box-shadow:0 10px 24px rgba(15,23,42,0.28),inset 0 1px 0 rgba(255,255,255,0.9);border:1px solid rgba(255,255,255,0.75);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:4px;flex-shrink:0;">
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 130 112" width="40" height="34" role="img" aria-label="T Parwarda Logo">
    <defs>
      <linearGradient id="tpTileGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#38BDF8" />
        <stop offset="55%" stop-color="#2563EB" />
        <stop offset="100%" stop-color="#10B981" />
      </linearGradient>
    </defs>
    <ellipse cx="65" cy="56" rx="46" ry="18" transform="rotate(-24 65 56)" fill="none" stroke="#38BDF8" stroke-width="2.6" stroke-dasharray="6 4" opacity="0.65" />
    <path d="M 28 24 H 102 V 42 H 75 V 94 H 55 V 42 H 28 Z" fill="url(#tpTileGrad)" />
    <circle cx="65" cy="14" r="6" fill="#10B981" />
    <circle cx="100" cy="34" r="4.5" fill="#38BDF8" />
    <circle cx="30" cy="82" r="4.5" fill="#34D399" />
  </svg>
  <span style="font-family:'Segoe UI','Poppins',Arial,sans-serif;font-size:8.5px;font-weight:800;color:#0F172A;letter-spacing:-0.2px;line-height:1.1;margin-top:2px;">T Parwarda</span>
</div>`;
    }

    function copyAppUrlToClipboard() {
        const url = window.location.origin || window.location.href;
        const done = () => showToast(pt('footerLinkCopied'), 'success');
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            navigator.clipboard.writeText(url).then(done).catch(() => {
                fallbackCopyText(url);
                done();
            });
        } else {
            fallbackCopyText(url);
            done();
        }
    }

    function fallbackCopyText(txt) {
        try {
            const ta = document.createElement('textarea');
            ta.value = txt;
            ta.style.cssText = 'position:fixed;top:-9999px;left:-9999px;';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            ta.remove();
        } catch (e) {}
    }

    // =====================================================================
    // 4. PWA INSTALL GUIDE MODAL & FLOATING TRIGGER
    // =====================================================================
    async function requestPushPermissionFromModal() {
        if (!('Notification' in window)) {
            showToast(pt('notifStatusUnsupported'), 'info');
            renderInstallModalContent();
            return;
        }
        if (Notification.permission === 'denied') {
            showToast(pt('notifDeniedToast'), 'error');
            renderInstallModalContent();
            return;
        }
        try {
            let ok = false;
            if (global.AdminBroadcastReceiver && typeof global.AdminBroadcastReceiver.enablePushNotifications === 'function') {
                ok = await global.AdminBroadcastReceiver.enablePushNotifications();
            } else {
                const perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
                ok = perm === 'granted';
            }
            if (Notification.permission === 'granted') {
                showToast(pt('notifEnabledToast'), 'success');
            } else if (Notification.permission === 'denied') {
                showToast(pt('notifDeniedToast'), 'error');
            }
            renderInstallModalContent();
            return ok;
        } catch (e) {
            renderInstallModalContent();
            return false;
        }
    }

    function injectInstallModalStyles() {
        if (document.getElementById('tp-pwa-install-styles')) return;
        const st = document.createElement('style');
        st.id = 'tp-pwa-install-styles';
        st.textContent = `
            @keyframes tpPwaModalRise {
                from { opacity: 0; transform: translateY(14px) scale(0.975); }
                to { opacity: 1; transform: translateY(0) scale(1); }
            }
            #tp-pwa-install-modal .tp-pwa-card-shell {
                animation: tpPwaModalRise 0.28s cubic-bezier(0.22, 1, 0.36, 1);
                scrollbar-width: thin;
                scrollbar-color: rgba(148,163,184,0.45) transparent;
            }
            #tp-pwa-install-modal .tp-pwa-card-shell::-webkit-scrollbar {
                width: 4px;
            }
            #tp-pwa-install-modal .tp-pwa-card-shell::-webkit-scrollbar-thumb {
                background: rgba(148,163,184,0.45);
                border-radius: 99px;
            }
            #tp-pwa-install-modal button, #tp-pwa-install-modal a {
                transition: transform 0.16s ease, box-shadow 0.18s ease, background-color 0.18s ease, opacity 0.18s ease;
            }
            #tp-pwa-install-modal button:active, #tp-pwa-install-modal a:active {
                transform: scale(0.98);
            }
            #tp-pwa-close-x:hover {
                background: rgba(255,255,255,0.34) !important;
                transform: scale(1.06);
            }
            #tp-pwa-native-install-btn:hover {
                transform: translateY(-1px);
                box-shadow: 0 12px 26px rgba(37,99,235,0.4) !important;
            }
        `;
        document.head.appendChild(st);
    }

    function ensureInstallModalMarkup() {
        injectInstallModalStyles();
        let modal = document.getElementById('tp-pwa-install-modal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'tp-pwa-install-modal';
            modal.setAttribute('role', 'dialog');
            modal.setAttribute('aria-modal', 'true');
            modal.style.cssText = 'position:fixed;inset:0;z-index:2147482500;display:none;align-items:center;justify-content:center;padding:10px;background:radial-gradient(circle at top,rgba(30,58,138,0.42),rgba(2,6,23,0.92));backdrop-filter:blur(10px);overflow-y:auto;';
            document.body.appendChild(modal);
        }
        renderInstallModalContent();
        return modal;
    }

    function renderInstallModalContent() {
        const modal = document.getElementById('tp-pwa-install-modal');
        if (!modal) return;
        const lang = getActiveLang();
        const dir = isRtlLang(lang) ? 'rtl' : 'ltr';
        const isIos = selectedInstallTab === 'ios';
        const isDesktop = selectedInstallTab === 'desktop';
        const isAndroid = !isIos && !isDesktop;

        const tabBtnStyle = (active) => active
            ? 'min-height:38px;padding:7px 6px;border-radius:11px;border:none;background:linear-gradient(135deg,#2563EB,#1D4ED8);color:#FFFFFF;font-family:inherit;font-size:0.78rem;font-weight:800;white-space:nowrap;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;box-shadow:0 4px 12px rgba(37,99,235,0.32),inset 0 1px 0 rgba(255,255,255,0.22);'
            : 'min-height:38px;padding:7px 6px;border-radius:11px;border:none;background:transparent;color:#334155;font-family:inherit;font-size:0.78rem;font-weight:700;white-space:nowrap;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;';

        const phoneSvg = (stroke) => `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2" width="12" height="20" rx="2.5"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>`;
        const androidIconSvg = (fill) => `<svg width="16" height="16" viewBox="0 0 24 24" fill="${fill}"><path d="M17.6 9.48l1.84-3.18c.16-.31.04-.69-.26-.85-.29-.15-.65-.06-.83.22l-1.88 3.24a11.46 11.46 0 0 0-8.94 0L5.65 5.67c-.19-.28-.54-.37-.83-.22-.3.16-.42.54-.26.85l1.84 3.18C3.89 10.97 2.2 13.56 2 16.5h20c-.2-2.94-1.89-5.53-4.4-7.02zM9 13.75a1 1 0 1 1 0-2 1 1 0 0 1 0 2zm6 0a1 1 0 1 1 0-2 1 1 0 0 1 0 2z"/></svg>`;
        const desktopSvg = (stroke) => `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>`;
        const dlBtnSvg = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`;
        const safariCompassSvg = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" fill="#2563EB"/><circle cx="12" cy="12" r="8.5" fill="#EFF6FF"/><polygon points="15.5,8.5 13.2,13.2 8.5,15.5 10.8,10.8" fill="#EF4444"/><polygon points="13.2,13.2 8.5,15.5 10.8,10.8" fill="#1D4ED8"/></svg>`;
        const globeGreenSvg = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#15803D" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`;

        let cardContentHtml = '';

        if (isAndroid) {
            cardContentHtml = `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:11px;">
                    <div style="display:flex;align-items:center;gap:9px;min-width:0;">
                        <span style="width:36px;height:36px;border-radius:11px;background:linear-gradient(135deg,#ECFDF5,#DCFCE7);border:1px solid #BBF7D0;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">
                            ${androidIconSvg('#16A34A')}
                        </span>
                        <div style="min-width:0;">
                            <div style="font-size:0.93rem;font-weight:800;color:#0F172A;line-height:1.3;">${escapeHtml(pt('androidCardTitle'))}</div>
                            <div style="font-size:0.74rem;color:#64748B;margin-top:1px;font-weight:600;">${formatMixedRtlText(pt('androidCardSub'))}</div>
                        </div>
                    </div>
                    <span style="display:inline-flex;align-items:center;gap:4px;padding:4px 9px;border-radius:999px;background:#ECFDF5;border:1px solid #BBF7D0;color:#15803D;font-size:0.7rem;font-weight:800;white-space:nowrap;flex-shrink:0;">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="#16A34A"><circle cx="12" cy="12" r="10"/><path d="M8.5 12.5l2.5 2.5 5-5.5" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
                        <span>${escapeHtml(pt('androidCompatBadge'))}</span>
                    </span>
                </div>

                <button type="button" id="tp-pwa-native-install-btn" style="width:100%;min-height:44px;padding:10px 15px;border:none;border-radius:13px;background:linear-gradient(135deg,#2563EB 0%,#1D4ED8 60%,#1E40AF 100%);color:#FFFFFF;font-family:inherit;font-size:0.9rem;font-weight:800;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;box-shadow:0 8px 20px rgba(37,99,235,0.32),inset 0 1px 0 rgba(255,255,255,0.24);">
                    ${dlBtnSvg}
                    <span>${escapeHtml(pt('androidCtaBtn'))}</span>
                </button>

                <div style="height:1px;background:#EEF2F7;margin:11px 0 9px;"></div>

                <div style="font-size:0.78rem;font-weight:800;color:#1E3A8A;margin-bottom:8px;">
                    ${escapeHtml(pt('androidStepsHint'))}
                </div>

                <div id="tp-pwa-manual-steps" style="display:flex;flex-direction:column;gap:7px;">
                    <div style="display:flex;align-items:center;gap:10px;padding:8px 11px;border-radius:12px;background:#F8FAFC;border:1px solid #E8EEF5;">
                        <span style="width:24px;height:24px;border-radius:50%;background:linear-gradient(135deg,#3B82F6,#1D4ED8);color:#FFFFFF;font-size:0.76rem;font-weight:800;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;box-shadow:0 2px 6px rgba(37,99,235,0.28);">1</span>
                        <div style="flex:1;font-size:0.79rem;font-weight:600;color:#1E293B;line-height:1.45;">${escapeHtml(pt('androidStep1Text'))}</div>
                        <span style="width:26px;height:26px;border-radius:8px;background:#EFF6FF;color:#2563EB;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="#2563EB"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>
                        </span>
                    </div>
                    <div style="display:flex;align-items:center;gap:10px;padding:8px 11px;border-radius:12px;background:#F8FAFC;border:1px solid #E8EEF5;">
                        <span style="width:24px;height:24px;border-radius:50%;background:linear-gradient(135deg,#3B82F6,#1D4ED8);color:#FFFFFF;font-size:0.76rem;font-weight:800;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;box-shadow:0 2px 6px rgba(37,99,235,0.28);">2</span>
                        <div style="flex:1;font-size:0.79rem;font-weight:600;color:#1E293B;line-height:1.45;">${escapeHtml(pt('androidStep2Html'))}</div>
                        <span style="width:26px;height:26px;border-radius:8px;background:#EFF6FF;color:#2563EB;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#2563EB" stroke-width="2.5" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                        </span>
                    </div>
                </div>
            `;
        } else if (isIos) {
            cardContentHtml = `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">
                    <div style="display:flex;align-items:center;gap:9px;min-width:0;">
                        <span style="width:34px;height:34px;border-radius:10px;background:linear-gradient(135deg,#F1F5F9,#E2E8F0);border:1px solid #CBD5E1;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">
                            ${phoneSvg('#0F172A')}
                        </span>
                        <div style="font-size:0.9rem;font-weight:800;color:#0F172A;line-height:1.35;">${formatMixedRtlText(pt('iosCardTitle'))}</div>
                    </div>
                    <span style="display:inline-flex;align-items:center;gap:5px;padding:4px 9px;border-radius:999px;background:#EFF6FF;border:1px solid #BFDBFE;color:#1D4ED8;font-size:0.72rem;font-weight:800;white-space:nowrap;flex-shrink:0;">
                        ${safariCompassSvg}
                        <span>Safari</span>
                    </span>
                </div>

                <p style="margin:0 0 10px;font-size:0.79rem;color:#475569;line-height:1.5;">
                    ${escapeHtml(pt('iosIntroText'))}
                </p>

                <div style="display:flex;flex-direction:column;gap:7px;">
                    <div style="display:flex;align-items:center;gap:10px;padding:9px 11px;border-radius:12px;background:#F8FAFC;border:1px solid #E8EEF5;">
                        <span style="width:24px;height:24px;border-radius:50%;background:linear-gradient(135deg,#3B82F6,#1D4ED8);color:#FFFFFF;font-size:0.76rem;font-weight:800;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">1</span>
                        <div style="flex:1;font-size:0.8rem;font-weight:600;color:#1E293B;line-height:1.55;">
                            ${escapeHtml(pt('iosStep1Pre'))}
                            <span style="display:inline-flex;align-items:center;gap:4px;padding:2px 8px;margin:0 3px;border-radius:7px;background:#EFF6FF;border:1px solid #BFDBFE;color:#1D4ED8;font-weight:800;font-size:0.76rem;vertical-align:middle;">
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#1D4ED8" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>
                                ${escapeHtml(pt('iosStep1Chip'))}
                            </span>
                            ${escapeHtml(pt('iosStep1Post'))}
                        </div>
                    </div>

                    <div style="display:flex;align-items:center;gap:10px;padding:9px 11px;border-radius:12px;background:#F8FAFC;border:1px solid #E8EEF5;">
                        <span style="width:24px;height:24px;border-radius:50%;background:linear-gradient(135deg,#3B82F6,#1D4ED8);color:#FFFFFF;font-size:0.76rem;font-weight:800;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">2</span>
                        <div style="flex:1;font-size:0.8rem;font-weight:600;color:#1E293B;line-height:1.55;">
                            ${escapeHtml(pt('iosStep2Pre'))}
                            <span style="display:inline-flex;align-items:center;gap:4px;padding:2px 8px;margin:0 3px;border-radius:7px;background:#EFF6FF;border:1px solid #BFDBFE;color:#1D4ED8;font-weight:800;font-size:0.76rem;vertical-align:middle;">
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#1D4ED8" stroke-width="2.3" stroke-linecap="round"><rect x="3" y="3" width="18" height="18" rx="4"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
                                ${escapeHtml(pt('iosStep2Chip'))}
                            </span>
                            ${escapeHtml(pt('iosStep2Post'))}
                        </div>
                    </div>

                    <div style="display:flex;align-items:center;gap:10px;padding:9px 11px;border-radius:12px;background:#F8FAFC;border:1px solid #E8EEF5;">
                        <span style="width:24px;height:24px;border-radius:50%;background:linear-gradient(135deg,#10B981,#059669);color:#FFFFFF;font-size:0.76rem;font-weight:800;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">3</span>
                        <div style="flex:1;font-size:0.8rem;font-weight:600;color:#1E293B;line-height:1.55;">
                            ${escapeHtml(pt('iosStep3Pre'))}
                            <span style="display:inline-flex;align-items:center;gap:4px;padding:2px 8px;margin:0 3px;border-radius:7px;background:#ECFDF5;border:1px solid #A7F3D0;color:#15803D;font-weight:800;font-size:0.76rem;vertical-align:middle;">
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#15803D" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="9 12 11 14 15 10"/></svg>
                                ${escapeHtml(pt('iosStep3Chip'))}
                            </span>
                            ${escapeHtml(pt('iosStep3Post'))}
                        </div>
                    </div>
                </div>
            `;
        } else {
            cardContentHtml = `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">
                    <div style="display:flex;align-items:center;gap:9px;min-width:0;">
                        <span style="width:36px;height:36px;border-radius:11px;background:linear-gradient(135deg,#EFF6FF,#DBEAFE);border:1px solid #BFDBFE;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">
                            ${desktopSvg('#1E3A8A')}
                        </span>
                        <div style="min-width:0;">
                            <div style="font-size:0.92rem;font-weight:800;color:#0F172A;line-height:1.3;">${escapeHtml(pt('desktopCardTitle'))}</div>
                            <div style="font-size:0.74rem;color:#64748B;margin-top:1px;font-weight:600;">${formatMixedRtlText(pt('desktopCardSub'))}</div>
                        </div>
                    </div>
                    <span style="display:inline-flex;align-items:center;gap:4px;padding:4px 9px;border-radius:999px;background:#ECFDF5;border:1px solid #BBF7D0;color:#15803D;font-size:0.69rem;font-weight:800;white-space:nowrap;flex-shrink:0;">
                        ${globeGreenSvg}
                        <span>Chrome / Edge / Safari</span>
                    </span>
                </div>

                <p style="margin:0 0 10px;font-size:0.79rem;color:#475569;line-height:1.5;">
                    ${escapeHtml(pt('desktopIntroText'))}
                </p>

                <button type="button" id="tp-pwa-native-install-btn" style="width:100%;min-height:44px;padding:10px 15px;border:none;border-radius:13px;background:linear-gradient(135deg,#2563EB 0%,#1D4ED8 60%,#1E40AF 100%);color:#FFFFFF;font-family:inherit;font-size:0.9rem;font-weight:800;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;box-shadow:0 8px 20px rgba(37,99,235,0.32),inset 0 1px 0 rgba(255,255,255,0.24);">
                    ${dlBtnSvg}
                    <span>${escapeHtml(pt('desktopCtaBtn'))}</span>
                </button>

                <div style="height:1px;background:#EEF2F7;margin:11px 0 9px;"></div>

                <div id="tp-pwa-manual-steps" style="display:flex;flex-direction:column;gap:7px;">
                    <div style="display:flex;align-items:center;gap:10px;padding:8px 11px;border-radius:12px;background:#F8FAFC;border:1px solid #E8EEF5;">
                        <span style="width:24px;height:24px;border-radius:50%;background:linear-gradient(135deg,#3B82F6,#1D4ED8);color:#FFFFFF;font-size:0.76rem;font-weight:800;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">1</span>
                        <div style="flex:1;font-size:0.78rem;font-weight:600;color:#1E293B;line-height:1.45;">${escapeHtml(pt('desktopStep1Text'))}</div>
                    </div>
                    <div style="display:flex;align-items:center;gap:10px;padding:8px 11px;border-radius:12px;background:#F8FAFC;border:1px solid #E8EEF5;">
                        <span style="width:24px;height:24px;border-radius:50%;background:linear-gradient(135deg,#3B82F6,#1D4ED8);color:#FFFFFF;font-size:0.76rem;font-weight:800;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">2</span>
                        <div style="flex:1;font-size:0.78rem;font-weight:600;color:#1E293B;line-height:1.45;">${escapeHtml(pt('desktopStep2Text'))}</div>
                    </div>
                </div>
            `;
        }

        const notifSupported = ('Notification' in window);
        const notifPerm = notifSupported ? Notification.permission : 'unsupported';
        const isNotifGranted = notifPerm === 'granted';
        const isNotifDenied = notifPerm === 'denied';
        const notifStatusText = !notifSupported
            ? pt('notifStatusUnsupported')
            : (isNotifGranted ? pt('notifStatusActive') : (isNotifDenied ? pt('notifStatusDenied') : pt('notifStatusDefault')));
        const notifBtnLabel = isNotifGranted ? pt('notifBtnActive') : (isNotifDenied ? pt('notifBtnBlocked') : pt('notifBtnEnable'));
        const notifCardBorder = isNotifGranted ? '#A7F3D0' : (isNotifDenied ? '#FDE68A' : '#DCE5F2');
        const notifIconBg = isNotifGranted
            ? 'linear-gradient(135deg,#ECFDF5,#D1FAE5)'
            : (isNotifDenied ? 'linear-gradient(135deg,#FFFBEB,#FEF3C7)' : 'linear-gradient(135deg,#EFF6FF,#DBEAFE)');
        const notifIconColor = isNotifGranted ? '#059669' : (isNotifDenied ? '#D97706' : '#2563EB');
        const notifBtnStyle = isNotifGranted
            ? 'background:linear-gradient(135deg,#10B981,#059669);color:#FFFFFF;border:none;box-shadow:0 4px 12px rgba(16,185,129,0.28);'
            : (isNotifDenied
                ? 'background:#FFFBEB;color:#B45309;border:1px solid #FCD34D;box-shadow:none;'
                : 'background:linear-gradient(135deg,#2563EB,#4F46E5);color:#FFFFFF;border:none;box-shadow:0 4px 12px rgba(37,99,235,0.28);');
        const bellSvg = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="${notifIconColor}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>`;

        modal.innerHTML = `
            <div class="tp-pwa-card-shell" dir="${dir}" style="width:100%;max-width:456px;background:#F3F6FB;color:#0F172A;border-radius:24px;overflow:hidden;box-shadow:0 28px 70px rgba(2,6,23,0.6),0 0 0 1px rgba(255,255,255,0.18);max-height:94vh;overflow-y:auto;font-family:inherit;">
                <!-- Refined Royal Blue Gradient Header Banner -->
                <div style="position:relative;background:linear-gradient(135deg,#1E3A8A 0%,#2563EB 52%,#38BDF8 125%);padding:15px 16px 17px;color:#FFFFFF;display:flex;align-items:center;justify-content:space-between;gap:12px;overflow:hidden;">
                    <div style="position:absolute;top:-34px;${dir === 'rtl' ? 'left:-24px;' : 'right:-24px;'}width:130px;height:130px;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,0.18) 0%,rgba(255,255,255,0) 70%);pointer-events:none;"></div>
                    <div style="position:absolute;bottom:-42px;${dir === 'rtl' ? 'right:42px;' : 'left:42px;'}width:140px;height:140px;border-radius:50%;background:radial-gradient(circle,rgba(56,189,248,0.22) 0%,rgba(56,189,248,0) 70%);pointer-events:none;"></div>

                    <button type="button" id="tp-pwa-close-x" aria-label="${escapeHtml(pt('skipToAppTitle'))}" title="${escapeHtml(pt('skipToAppTitle'))}" style="position:absolute;top:10px;${dir === 'rtl' ? 'left:10px;' : 'right:10px;'}width:29px;height:29px;border-radius:50%;border:1px solid rgba(255,255,255,0.32);background:rgba(15,23,42,0.2);color:#FFFFFF;cursor:pointer;display:flex;align-items:center;justify-content:center;z-index:3;padding:0;backdrop-filter:blur(6px);">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                    </button>

                    ${getWhiteSquareLogoTileSvg()}

                    <div style="flex:1;text-align:center;min-width:0;position:relative;z-index:1;padding-${dir === 'rtl' ? 'left' : 'right'}:26px;">
                        <div style="font-size:1.45rem;font-weight:900;letter-spacing:-0.3px;line-height:1.15;color:#FFFFFF;text-shadow:0 2px 10px rgba(15,23,42,0.18);">T Parwarda</div>
                        <div style="font-size:0.76rem;font-weight:600;color:rgba(255,255,255,0.92);margin-top:4px;line-height:1.45;">${formatMixedRtlText(pt('installHeaderSub'))}</div>
                    </div>
                </div>

                <!-- Body Content Area -->
                <div style="padding:11px 13px 13px;">
                    <!-- Compact Refined Install Notice Strip -->
                    <div style="display:flex;align-items:center;justify-content:center;gap:6px;padding:7px 10px;margin-bottom:10px;border-radius:11px;background:linear-gradient(90deg,rgba(37,99,235,0.08),rgba(14,165,233,0.08));border:1px solid rgba(37,99,235,0.2);color:#1E40AF;font-size:0.75rem;font-weight:800;text-align:center;line-height:1.35;">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#1D4ED8" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                        <span>${escapeHtml(pt('mandatoryLockNote'))}</span>
                    </div>

                    <!-- 3 Platform Segmented Tabs -->
                    <div style="display:grid;grid-template-columns:1fr 1.1fr 1fr;gap:4px;background:#E8EEF7;border:1px solid #DCE5F2;border-radius:14px;padding:4px;margin-bottom:10px;">
                        <button type="button" class="tp-pwa-platform-tab" data-tab="android" style="${tabBtnStyle(isAndroid)}">
                            ${androidIconSvg(isAndroid ? '#FFFFFF' : '#1D4ED8')}
                            <span>${escapeHtml(pt('tabAndroid'))}</span>
                        </button>
                        <button type="button" class="tp-pwa-platform-tab" data-tab="ios" style="${tabBtnStyle(isIos)}">
                            ${phoneSvg(isIos ? '#FFFFFF' : '#1D4ED8')}
                            <span>${escapeHtml(pt('tabIos'))}</span>
                        </button>
                        <button type="button" class="tp-pwa-platform-tab" data-tab="desktop" style="${tabBtnStyle(isDesktop)}">
                            ${desktopSvg(isDesktop ? '#FFFFFF' : '#1D4ED8')}
                            <span>${escapeHtml(pt('tabDesktop'))}</span>
                        </button>
                    </div>

                    <!-- Main White Card -->
                    <div style="background:#FFFFFF;border:1px solid #E5ECF6;border-radius:18px;padding:13px 13px;box-shadow:0 8px 24px rgba(15,23,42,0.05);margin-bottom:10px;">
                        ${cardContentHtml}
                    </div>

                    <!-- Refined Notification Permission Card -->
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:15px;background:#FFFFFF;border:1px solid ${notifCardBorder};margin-bottom:10px;box-shadow:0 4px 14px rgba(15,23,42,0.04);">
                        <div style="display:flex;align-items:center;gap:9px;min-width:0;flex:1;">
                            <span style="width:35px;height:35px;border-radius:10px;background:${notifIconBg};display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">
                                ${bellSvg}
                            </span>
                            <div style="min-width:0;">
                                <div style="font-size:0.82rem;font-weight:800;color:#0F172A;line-height:1.25;">${escapeHtml(pt('notifCardTitle'))}</div>
                                <div style="font-size:0.72rem;font-weight:600;color:#64748B;margin-top:2px;line-height:1.3;">${escapeHtml(notifStatusText)}</div>
                            </div>
                        </div>
                        <button type="button" id="tp-pwa-notif-btn" style="min-height:34px;padding:6px 12px;border-radius:10px;${notifBtnStyle}font-family:inherit;font-size:0.76rem;font-weight:800;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;white-space:nowrap;flex-shrink:0;">
                            <span>${escapeHtml(notifBtnLabel)}</span>
                        </button>
                    </div>

                    <!-- Footer Copy Link Action -->
                    <button type="button" id="tp-pwa-copy-link-btn" style="width:100%;min-height:40px;padding:8px 14px;border-radius:13px;border:1px solid #DCE5F2;background:#FFFFFF;color:#1D4ED8;font-family:inherit;font-size:0.81rem;font-weight:800;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:7px;box-shadow:0 3px 10px rgba(15,23,42,0.03);">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#1D4ED8" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                        <span>${escapeHtml(pt('footerCopyLink'))}</span>
                    </button>
                </div>
            </div>
        `;

        const closeX = document.getElementById('tp-pwa-close-x');
        const copyBtn = document.getElementById('tp-pwa-copy-link-btn');
        const nativeBtn = document.getElementById('tp-pwa-native-install-btn');
        const notifBtn = document.getElementById('tp-pwa-notif-btn');
        if (closeX) closeX.addEventListener('click', () => {
            try { sessionStorage.setItem('tp_install_dismissed_session', '1'); } catch (e) {}
            closeInstallModal(true);
        });
        if (copyBtn) copyBtn.addEventListener('click', copyAppUrlToClipboard);
        if (nativeBtn) nativeBtn.addEventListener('click', triggerNativeInstall);
        if (notifBtn) notifBtn.addEventListener('click', requestPushPermissionFromModal);

        modal.querySelectorAll('.tp-pwa-platform-tab').forEach(btn => {
            btn.addEventListener('click', () => {
                const t = btn.getAttribute('data-tab');
                selectedInstallTab = (t === 'ios' || t === 'desktop') ? t : 'android';
                renderInstallModalContent();
            });
        });
    }

    function openInstallModal(forceFromUser) {
        if (isStandaloneMode()) return;
        if (!forceFromUser && typeof navigator !== 'undefined' && navigator.onLine === false) return;
        const modal = ensureInstallModalMarkup();
        modal.style.display = 'flex';
        try {
            document.documentElement.style.overflow = 'hidden';
            if (document.body) document.body.style.overflow = 'hidden';
        } catch (e) {}
    }

    function closeInstallModal(force) {
        if (!force && !isStandaloneMode()) return;
        const modal = document.getElementById('tp-pwa-install-modal');
        if (modal) modal.style.display = 'none';
        try {
            document.documentElement.style.overflow = '';
            if (document.body) document.body.style.overflow = '';
            localStorage.removeItem(POST_AUTH_FLAG_KEY);
        } catch (e) {}
        try {
            window.dispatchEvent(new CustomEvent('tpInstallGateClosed'));
        } catch (e) {}
    }

    function showIframeOpenFallback() {
        const host = document.getElementById('tp-pwa-manual-steps');
        if (!host) return;
        let box = document.getElementById('tp-pwa-iframe-open-box');
        if (!box) {
            box = document.createElement('div');
            box.id = 'tp-pwa-iframe-open-box';
            box.style.cssText = 'margin-bottom:8px;padding:10px 11px;border-radius:12px;background:linear-gradient(135deg,#EFF6FF,#E0F2FE);border:1px solid #93C5FD;display:flex;flex-direction:column;gap:7px;';
            host.parentNode.insertBefore(box, host);
        }
        const openUrl = window.location.href;
        box.innerHTML = `
            <div style="font-size:0.76rem;font-weight:700;color:#1E3A8A;line-height:1.45;">${escapeHtml(pt('iframeOpenHint'))}</div>
            <a href="${escapeHtml(openUrl)}" target="_blank" rel="noopener noreferrer" style="min-height:36px;padding:7px 11px;border-radius:10px;background:linear-gradient(135deg,#2563EB,#1D4ED8);color:#FFFFFF;font-family:inherit;font-size:0.8rem;font-weight:800;text-decoration:none;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 10px rgba(37,99,235,0.26);">
                ${escapeHtml(pt('iframeOpenBtn'))}
            </a>
        `;
    }

    async function waitForDeferredPrompt(timeoutMs) {
        if (deferredPrompt) return deferredPrompt;
        if (global.__tpDeferredInstallPrompt) {
            deferredPrompt = global.__tpDeferredInstallPrompt;
            return deferredPrompt;
        }
        return new Promise((resolve) => {
            let done = false;
            const finish = (val) => {
                if (done) return;
                done = true;
                window.removeEventListener('beforeinstallprompt', onPrompt);
                resolve(val || null);
            };
            const onPrompt = (e) => {
                e.preventDefault();
                deferredPrompt = e;
                global.__tpDeferredInstallPrompt = e;
                finish(e);
            };
            window.addEventListener('beforeinstallprompt', onPrompt);
            if ('serviceWorker' in navigator) {
                navigator.serviceWorker.ready.then(() => {
                    setTimeout(() => {
                        if (deferredPrompt || global.__tpDeferredInstallPrompt) {
                            finish(deferredPrompt || global.__tpDeferredInstallPrompt);
                        }
                    }, 250);
                }).catch(() => {});
            }
            setTimeout(() => finish(deferredPrompt || global.__tpDeferredInstallPrompt || null), timeoutMs || 1400);
        });
    }

    async function triggerNativeInstall() {
        let promptEvt = deferredPrompt || global.__tpDeferredInstallPrompt || null;
        if (!promptEvt) {
            const btn = document.getElementById('tp-pwa-native-install-btn');
            const origHtml = btn ? btn.innerHTML : '';
            if (btn) {
                btn.disabled = true;
                btn.innerHTML = `<span>${escapeHtml(pt('installingWaitBtn'))}</span>`;
            }
            const isInIframe = (function () {
                try { return window.self !== window.top; } catch (e) { return true; }
            })();
            promptEvt = await waitForDeferredPrompt(isInIframe ? 450 : 1500);
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = origHtml;
            }
        }

        if (promptEvt) {
            try {
                deferredPrompt = promptEvt;
                await promptEvt.prompt();
                const choice = await promptEvt.userChoice;
                deferredPrompt = null;
                global.__tpDeferredInstallPrompt = null;
                if (choice && choice.outcome === 'accepted') {
                    try { localStorage.setItem(PWA_INSTALLED_KEY, '1'); } catch (e) {}
                    closeInstallModal(true);
                    updateFloatingInstallButton();
                    showToast(pt('installSuccess'), 'success');
                } else {
                    renderInstallModalContent();
                }
                return;
            } catch (e) {}
        }

        const isEmbedded = (function () {
            try { return window.self !== window.top; } catch (e) { return true; }
        })();
        if (isEmbedded) {
            showIframeOpenFallback();
        }
        const stepsBox = document.getElementById('tp-pwa-manual-steps');
        if (stepsBox) {
            stepsBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            stepsBox.style.outline = '2px solid #2563EB';
            stepsBox.style.borderRadius = '14px';
            setTimeout(() => { if (stepsBox) stepsBox.style.outline = 'none'; }, 1800);
        }
        showToast(pt('manualStepsToast'), 'info');
    }

    function updateFloatingInstallButton() {
        const btn = document.getElementById('tp-pwa-floating-btn');
        if (btn) btn.remove();
    }

    function isMainAppReadyForGuide() {
        const mainApp = document.getElementById('main-app-container');
        if (!mainApp || getComputedStyle(mainApp).display === 'none') return false;
        const blockingIds = ['auth-gate-screen', 'profile-setup-modal', 'student-grades-modal', 'teacher-verify-modal', 'home-admin-login-modal'];
        for (const id of blockingIds) {
            const el = document.getElementById(id);
            if (el && getComputedStyle(el).display !== 'none') return false;
        }
        return true;
    }

    function checkPostAuthInstallPrompt() {
        if (isStandaloneMode()) {
            try { localStorage.removeItem(POST_AUTH_FLAG_KEY); } catch (e) {}
            return;
        }
        let flagged = false;
        try { flagged = localStorage.getItem(POST_AUTH_FLAG_KEY) === '1'; } catch (e) {}
        if (!flagged) return;

        const path = (window.location.pathname || '').toLowerCase();
        const isHome = path === '/' || path.endsWith('/index.html') || path.endsWith('/');
        if (!isHome) return;

        let attempts = 0;
        const poll = () => {
            attempts++;
            if (isStandaloneMode()) {
                try { localStorage.removeItem(POST_AUTH_FLAG_KEY); } catch (e) {}
                return;
            }
            if (isMainAppReadyForGuide()) {
                try { localStorage.removeItem(POST_AUTH_FLAG_KEY); } catch (e) {}
                openInstallModal();
                return;
            }
            if (attempts < 40) {
                setTimeout(poll, 350);
            }
        };
        setTimeout(poll, 150);
    }

    // =====================================================================
    // 5. GRADE / STAGE OFFLINE STORAGE (localStorage + Cache Storage)
    // =====================================================================
    function readOfflineIndex() {
        try {
            const parsed = JSON.parse(localStorage.getItem(OFFLINE_INDEX_KEY) || '{}');
            return parsed && typeof parsed === 'object' ? parsed : {};
        } catch (e) {
            return {};
        }
    }

    function writeOfflineIndex(idxObj) {
        try {
            localStorage.setItem(OFFLINE_INDEX_KEY, JSON.stringify(idxObj || {}));
        } catch (e) {}
    }

    function detectCurrentGradeStageContext() {
        const path = (window.location.pathname || '').toLowerCase();
        if (!path.endsWith('grade.html')) return null;

        const params = new URLSearchParams(window.location.search);
        const pola = params.get('pola') || '12';
        const ds = global.EducationalData;

        if (String(pola) === 'univ') {
            let deptId = params.get('dept') || '';
            let stage = params.get('stage') || '';
            if ((!deptId || !stage) && ds && typeof ds.getStudentUnivSelection === 'function') {
                const isReset = params.get('reset') === '1';
                if (!isReset) {
                    const saved = ds.getStudentUnivSelection() || {};
                    if (!deptId && saved.deptId) deptId = saved.deptId;
                    if (!stage && saved.stage) stage = saved.stage;
                }
            }
            if (!deptId || !stage) return null;

            const deptObj = (ds && typeof ds.getUniversityDepartmentById === 'function')
                ? ds.getUniversityDepartmentById(deptId)
                : null;
            const deptName = deptObj ? (deptObj.deptName || deptObj.nameKu || deptId) : deptId;
            const uniPrefix = deptObj && deptObj.universityName ? `${deptObj.universityName} • ` : '';
            const stageWord = getActiveLang() === 'en' ? 'Stage' : (getActiveLang() === 'ku_so' ? 'قۆناغی' : (getActiveLang() === 'ar' ? 'المرحلة' : (getActiveLang() === 'syr' ? 'ܫܟܒܬܐ' : 'مەرحەلا')));
            return {
                stageKey: `univ_${deptId}_stage_${stage}`,
                label: `${uniPrefix}${deptName} • ${stageWord} ${stage}`,
                pola: 'univ',
                branch: '',
                deptId: String(deptId),
                stage: String(stage)
            };
        }

        const isTrack = ['10', '11', '12'].includes(String(pola));
        let branch = '';
        if (isTrack) {
            const brParam = params.get('branch');
            if (brParam === 'scientific' || brParam === 'literary') {
                branch = brParam;
            } else if (ds && typeof ds.getStudentHighBranch === 'function') {
                branch = ds.getStudentHighBranch(pola) || '';
            }
            if (!branch) {
                try { branch = localStorage.getItem(`grade_branch_${pola}`) || ''; } catch (e) {}
            }
            if (!branch) {
                const idx = readOfflineIndex();
                if (idx[`school_${pola}_scientific`]) branch = 'scientific';
                else if (idx[`school_${pola}_literary`]) branch = 'literary';
                else branch = 'scientific';
            }
        }

        const gradeLabel = (ds && typeof ds.getLocalizedGradeName === 'function')
            ? ds.getLocalizedGradeName(pola, getActiveLang())
            : `پۆلا ${pola}`;
        const branchLabel = isTrack
            ? (branch === 'literary'
                ? (getActiveLang() === 'en' ? 'Literary' : (getActiveLang() === 'ar' ? 'الأدبي' : 'وێژەیی'))
                : (getActiveLang() === 'en' ? 'Scientific' : (getActiveLang() === 'ar' ? 'العلمي' : 'علمی')))
            : '';

        return {
            stageKey: isTrack ? `school_${pola}_${branch}` : `school_${pola}`,
            label: branchLabel ? `${gradeLabel} • ${branchLabel}` : gradeLabel,
            pola: String(pola),
            branch: branch,
            deptId: '',
            stage: ''
        };
    }

    function itemMatchesStage(item, ctx, ds) {
        if (!item || !ctx) return false;
        if (ctx.pola === 'univ') {
            if (String(item.grade) !== 'univ') return false;
            if (ds && typeof ds.matchesDepartmentAndStage === 'function') {
                return ds.matchesDepartmentAndStage(item, ctx.deptId, ctx.stage);
            }
            return String(item.departmentId || '') === String(ctx.deptId) &&
                (!item.stage || String(item.stage) === String(ctx.stage));
        }
        const gradeMatch = !item.grade || String(item.grade) === 'all' || String(item.grade) === String(ctx.pola);
        if (!gradeMatch) return false;
        if (['10', '11', '12'].includes(ctx.pola) && ds && typeof ds.matchesBranch === 'function') {
            return ds.matchesBranch(item, ctx.branch, ctx.pola);
        }
        return true;
    }

    async function cacheUrlList(urlList, onStepProgress) {
        if (!('caches' in window)) return 0;
        const filesCache = await caches.open(OFFLINE_FILES_CACHE);
        let savedCount = 0;
        for (let i = 0; i < urlList.length; i++) {
            const url = urlList[i];
            if (isVideoAssetOrUrl(url)) continue;
            try {
                let res = null;
                try {
                    res = await fetch(url, { mode: 'cors', credentials: 'omit' });
                } catch (e) {
                    res = null;
                }
                if (!res || (!res.ok && res.type !== 'opaque')) {
                    try {
                        res = await fetch(url, { mode: 'no-cors', credentials: 'omit' });
                    } catch (e2) {
                        res = null;
                    }
                }
                if (res && (res.ok || res.type === 'opaque')) {
                    await filesCache.put(url, res);
                    savedCount++;
                }
            } catch (e) {}
            if (typeof onStepProgress === 'function') {
                onStepProgress(i + 1, urlList.length);
            }
        }
        return savedCount;
    }

    function collectPageAssetUrlsFromDoc() {
        const urls = new Set();
        try {
            const origin = window.location.origin;
            document.querySelectorAll('link[rel="stylesheet"][href], link[rel="manifest"][href], link[rel="icon"][href], link[rel="apple-touch-icon"][href], script[src]').forEach((el) => {
                const raw = el.getAttribute('href') || el.getAttribute('src') || '';
                if (!raw || raw.startsWith('data:') || raw.startsWith('blob:') || raw.startsWith('javascript:')) return;
                try {
                    const parsed = new URL(raw, window.location.href);
                    if (parsed.origin === origin) {
                        if (parsed.pathname.startsWith('/assets/aistudio/')) return;
                        urls.add(parsed.pathname + parsed.search);
                    }
                } catch (e) {}
            });
        } catch (e) {}
        return Array.from(urls);
    }

    function collectAssetUrlsFromHtmlText(htmlText) {
        const urls = new Set();
        if (!htmlText) return [];
        const origin = window.location.origin;
        const attrRegex = /<(?:link|script)\b[^>]*\b(?:href|src)=["']([^"'#]+)["']/gi;
        let match;
        while ((match = attrRegex.exec(htmlText)) !== null) {
            const raw = (match[1] || '').trim();
            if (!raw || raw.startsWith('data:') || raw.startsWith('blob:') || raw.startsWith('javascript:')) continue;
            try {
                const parsed = new URL(raw, origin + '/');
                if (parsed.origin === origin && !parsed.pathname.startsWith('/assets/aistudio/') && !isVideoAssetOrUrl(parsed.href)) {
                    urls.add(parsed.pathname + parsed.search);
                }
            } catch (e) {}
        }
        return Array.from(urls);
    }

    function ensureAppShellCached(onProgress) {
        if (!('caches' in window)) return Promise.resolve(0);
        if (activeShellWarmPromise) return activeShellWarmPromise;

        activeShellWarmPromise = (async () => {
            const startCriticalUrls = [
                '/', '/index.html', '/style.css',
                '/user-key-bridge.js', '/cloudflare-db.js', '/translations.js', '/university-catalog.js',
                '/educational-data.js', '/avatar-presets.js', '/cloudflare-lessons.js',
                '/google-drive-integration.js', '/auth-guard.js', '/main-script.js',
                '/index-script.js', '/broadcast-receiver.js', '/pwa-offline-manager.js',
                '/manifest.json', '/icon.svg', '/icon-logo.svg', '/icon-192.png',
                '/icon-512.png', '/icon-maskable-512.png', '/apple-touch-icon.png'
            ];
            const otherShellUrls = [
                '/grade.html', '/login.html', '/register.html',
                '/university.html', '/teacher-dashboard.html', '/admin-panel.html', '/admin.html',
                '/posts.html', '/book.html', '/calculated.html',
                '/board.html', '/chat.html', '/pol.html', '/quiz.html', '/quiz-chapters.html', '/pending.html',
                '/pola-10.html', '/pola-11.html', '/pola-12.html',
                '/pola-10-quiz.html', '/pola-11-quiz.html', '/pola-12-quiz.html',
                '/wena.html', '/videos.html', '/videos-teachers.html',
                '/board.css', '/chat.css', '/posts.css', '/quiz.css',
                '/quiz-style.css', '/style_calculate.css', '/wenastyle.css', '/videos.css',
                '/grade.js', '/university.js', '/teacher-dashboard.js',
                '/admin-panel-script.js', '/multi-lang-study-studio.js', '/ai-multi-media-helper.js',
                '/slide-template-engine.js', '/login-script.js', '/register-script.js',
                '/posts-script.js', '/book.js', '/board.js', '/chat-script.js', '/pol-script.js',
                '/quiz-script.js', '/quiz-chapters-script.js', '/pending-script.js',
                '/script_calculated.js', '/script.js', '/app.js', '/videos-script.js',
                '/ai-template.json'
            ];
            const googleFontCssUrls = [
                'https://fonts.googleapis.com/css2?family=Noto+Kufi+Arabic:wght@400;700&family=Noto+Sans+Syriac:wght@400;700&display=swap',
                'https://fonts.googleapis.com/css2?family=Noto+Kufi+Arabic:wght@400;700&display=swap',
                'https://fonts.googleapis.com/css2?family=Noto+Sans+Syriac:wght@400;600;700&family=Noto+Naskh+Arabic:wght@400;600;700&display=swap',
                'https://fonts.googleapis.com/css2?family=Cairo:wght@400;700&display=swap',
                'https://fonts.googleapis.com/css2?family=Tajawal:wght@400;700&display=swap'
            ];
            const cdnAssets = [
                'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.1.1/css/all.min.css',
                'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.1.1/webfonts/fa-solid-900.woff2',
                'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.1.1/webfonts/fa-regular-400.woff2',
                'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.1.1/webfonts/fa-brands-400.woff2',
                'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css',
                'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/webfonts/fa-solid-900.woff2',
                'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/webfonts/fa-regular-400.woff2',
                'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/webfonts/fa-brands-400.woff2',
                'https://cdnjs.cloudflare.com/ajax/libs/Sortable/1.15.0/Sortable.min.js',
                'https://cdnjs.cloudflare.com/ajax/libs/fabric.js/4.3.1/fabric.min.js',
                'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.17.0/xlsx.full.min.js',
                'https://cdn.jsdelivr.net/npm/@panzoom/panzoom/dist/panzoom.min.js'
            ];

            const domUrls = collectPageAssetUrlsFromDoc();
            const prioritySet = new Set(startCriticalUrls.concat(domUrls));
            const dynamicDiscovered = new Set();
            const fullUrlSet = new Set(Array.from(prioritySet).concat(otherShellUrls));

            let doneCount = 0;
            let savedAssets = 0;
            const discoveredFontUrls = new Set();

            const reportStep = () => {
                doneCount++;
                if (typeof onProgress === 'function') {
                    const planned = fullUrlSet.size + dynamicDiscovered.size + googleFontCssUrls.length + cdnAssets.length + discoveredFontUrls.size;
                    onProgress(Math.min(doneCount, planned), planned);
                }
            };

            const cleanFetchAndPut = async (cache, u) => {
                try {
                    const r = await fetch(u, { cache: 'no-cache' });
                    if (r && r.ok) {
                        let putRes = r;
                        if (r.redirected) {
                            const buf = await r.arrayBuffer();
                            putRes = new Response(buf, {
                                status: r.status,
                                statusText: r.statusText,
                                headers: new Headers(r.headers)
                            });
                        }
                        if (u.endsWith('.html') || u === '/') {
                            try {
                                const htmlText = await putRes.clone().text();
                                collectAssetUrlsFromHtmlText(htmlText).forEach((discoveredUrl) => {
                                    if (!fullUrlSet.has(discoveredUrl)) {
                                        dynamicDiscovered.add(discoveredUrl);
                                    }
                                });
                            } catch (readHtmlErr) {}
                        }
                        if (u === '/' || u === '/index.html') {
                            await cache.put('/', putRes.clone());
                            await cache.put('/index.html', putRes);
                        } else {
                            await cache.put(u, putRes);
                        }
                        savedAssets++;
                    }
                } catch (e) {}
                reportStep();
            };

            try {
                const cache = await caches.open(APP_SHELL_CACHE_NAME);
                const priorityList = Array.from(prioritySet);
                const batchSize = 8;

                // 1. Download start-page HTML + active Vite /assets/* + core scripts immediately
                for (let i = 0; i < priorityList.length; i += batchSize) {
                    const slice = priorityList.slice(i, i + batchSize);
                    await Promise.all(slice.map((u) => cleanFetchAndPut(cache, u)));
                }

                // 2. Download any Vite-hashed CSS/manifest/icons discovered from fetched HTML
                const discoveredArr = Array.from(dynamicDiscovered);
                for (let i = 0; i < discoveredArr.length; i += batchSize) {
                    const slice = discoveredArr.slice(i, i + batchSize);
                    await Promise.all(slice.map((u) => cleanFetchAndPut(cache, u)));
                }

                // 3. Download remaining app shell pages & scripts
                const remainingList = otherShellUrls.filter((u) => !prioritySet.has(u) && !dynamicDiscovered.has(u));
                for (let i = 0; i < remainingList.length; i += batchSize) {
                    const slice = remainingList.slice(i, i + batchSize);
                    await Promise.all(slice.map((u) => cleanFetchAndPut(cache, u)));
                }

                // Download any new assets discovered in step 3
                const lateDiscovered = Array.from(dynamicDiscovered).filter((u) => !discoveredArr.includes(u) && !prioritySet.has(u));
                for (let i = 0; i < lateDiscovered.length; i += batchSize) {
                    const slice = lateDiscovered.slice(i, i + batchSize);
                    await Promise.all(slice.map((u) => cleanFetchAndPut(cache, u)));
                }

                const mediaCache = await caches.open(OFFLINE_FILES_CACHE);
                const allCdn = cdnAssets.concat(googleFontCssUrls);
                for (let i = 0; i < allCdn.length; i += 6) {
                    const slice = allCdn.slice(i, i + 6);
                    await Promise.all(slice.map(async (u) => {
                        try {
                            let r = await fetch(u, { mode: 'cors', credentials: 'omit' });
                            if (r && r.ok && (u.includes('fonts.googleapis.com') || u.endsWith('.css'))) {
                                try {
                                    const cssText = await r.clone().text();
                                    const matches = cssText.match(/url\((['"]?)([^)'"]+)\1\)/g) || [];
                                    matches.forEach(m => {
                                        const inner = m.replace(/^url\((['"]?)/, '').replace(/(['"]?)\)$/, '').trim();
                                        if (!inner || inner.startsWith('data:')) return;
                                        try {
                                            const absUrl = new URL(inner, u).href;
                                            discoveredFontUrls.add(absUrl);
                                        } catch (urlErr) {}
                                    });
                                } catch (readErr) {}
                            }
                            if (!r || (!r.ok && r.type !== 'opaque')) {
                                r = await fetch(u, { mode: 'no-cors', credentials: 'omit' });
                            }
                            if (r && (r.ok || r.type === 'opaque')) {
                                await mediaCache.put(u, r);
                                savedAssets++;
                            }
                        } catch (e) {}
                        reportStep();
                    }));
                }

                // Cache all font binaries referenced inside Google Fonts & FontAwesome CSS
                const fontArr = Array.from(discoveredFontUrls);
                for (let i = 0; i < fontArr.length; i += 6) {
                    const slice = fontArr.slice(i, i + 6);
                    await Promise.all(slice.map(async (fu) => {
                        try {
                            let r = await fetch(fu, { mode: 'cors', credentials: 'omit' });
                            if (!r || (!r.ok && r.type !== 'opaque')) {
                                r = await fetch(fu, { mode: 'no-cors', credentials: 'omit' });
                            }
                            if (r && (r.ok || r.type === 'opaque')) {
                                await mediaCache.put(fu, r);
                                savedAssets++;
                            }
                        } catch (e) {}
                        reportStep();
                    }));
                }

                // Cache current user profile avatar URL if it is a remote image
                try {
                    const rawProfile = localStorage.getItem('parwarda_cf_user') || localStorage.getItem('app_user_profile');
                    if (rawProfile) {
                        const prof = JSON.parse(rawProfile);
                        const avatarUrl = prof && (prof.avatar || prof.photoURL || prof.avatarUrl);
                        if (avatarUrl && typeof avatarUrl === 'string' && /^https?:\/\//i.test(avatarUrl) && !isVideoAssetOrUrl(avatarUrl)) {
                            const avRes = await fetch(avatarUrl, { mode: 'cors', credentials: 'omit' }).catch(() => fetch(avatarUrl, { mode: 'no-cors', credentials: 'omit' })).catch(() => null);
                            if (avRes && (avRes.ok || avRes.type === 'opaque')) {
                                await mediaCache.put(avatarUrl, avRes);
                            }
                        }
                    }
                } catch (e) {}

                try {
                    localStorage.setItem(OFFLINE_SHELL_KEY, JSON.stringify({
                        version: 'v5',
                        cachedAt: Date.now(),
                        assetCount: savedAssets,
                        fontCount: fontArr.length,
                        discoveredCount: dynamicDiscovered.size
                    }));
                } catch (e) {}
            } catch (e) {}
            return savedAssets;
        })().finally(() => {
            activeShellWarmPromise = null;
        });

        return activeShellWarmPromise;
    }

    function isAppShellFullyCached() {
        try {
            const raw = localStorage.getItem(OFFLINE_SHELL_KEY);
            if (!raw) return false;
            const parsed = JSON.parse(raw);
            return !!(parsed && parsed.version === 'v5' && Number(parsed.assetCount) >= 20);
        } catch (e) {
            return false;
        }
    }

    async function autoDownloadStartPageForOffline(forceRefresh = false) {
        if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
        if (!('caches' in window)) return;
        try {
            if (!forceRefresh && isAppShellFullyCached()) {
                const shellCache = await caches.open(APP_SHELL_CACHE_NAME);
                const pageAssets = collectPageAssetUrlsFromDoc();
                const required = ['/', '/index.html', '/index-script.js'].concat(pageAssets);
                const matches = await Promise.all(
                    required.map((u) => shellCache.match(u, { ignoreVary: true }))
                );
                if (matches.every(Boolean)) {
                    return;
                }
            }
            await ensureAppShellCached();
        } catch (e) {}
    }

    function buildStageContextForSpec(pola, optBranch, optDeptId, optStage) {
        const ds = global.EducationalData;
        const p = String(pola || '').trim();
        if (!p) return null;

        if (p === 'univ') {
            let deptId = optDeptId || '';
            let stage = optStage || '';
            if ((!deptId || !stage) && ds && typeof ds.getStudentUnivSelection === 'function') {
                const saved = ds.getStudentUnivSelection() || {};
                if (!deptId && saved.deptId) deptId = saved.deptId;
                if (!stage && saved.stage && (!deptId || !saved.deptId || String(saved.deptId) === String(deptId))) {
                    stage = saved.stage;
                }
            }
            if (!deptId) {
                try {
                    const depts = JSON.parse(localStorage.getItem('app_learn_student_departments') || '[]');
                    if (Array.isArray(depts) && depts[0]) deptId = depts[0];
                } catch (e) {}
            }
            if (!deptId || !stage) return null;
            const deptObj = (ds && typeof ds.getUniversityDepartmentById === 'function')
                ? ds.getUniversityDepartmentById(deptId)
                : null;
            const deptName = deptObj ? (deptObj.deptName || deptObj.nameKu || deptId) : deptId;
            const uniPrefix = deptObj && deptObj.universityName ? `${deptObj.universityName} • ` : '';
            const stageWord = getActiveLang() === 'en' ? 'Stage' : (getActiveLang() === 'ku_so' ? 'قۆناغی' : (getActiveLang() === 'ar' ? 'المرحلة' : (getActiveLang() === 'syr' ? 'ܫܟܒܬܐ' : 'مەرحەلا')));
            return {
                stageKey: `univ_${deptId}_stage_${stage}`,
                label: `${uniPrefix}${deptName} • ${stageWord} ${stage}`,
                pola: 'univ',
                branch: '',
                deptId: String(deptId),
                stage: String(stage)
            };
        }

        const isTrack = ['10', '11', '12'].includes(p);
        let branch = '';
        if (isTrack) {
            if (optBranch === 'scientific' || optBranch === 'literary') {
                branch = optBranch;
            } else if (ds && typeof ds.getStudentHighBranch === 'function') {
                branch = ds.getStudentHighBranch(p) || '';
            }
            if (!branch) {
                try { branch = localStorage.getItem(`grade_branch_${p}`) || ''; } catch (e) {}
            }
            if (!branch) branch = 'scientific';
        }
        const gradeLabel = (ds && typeof ds.getLocalizedGradeName === 'function')
            ? ds.getLocalizedGradeName(p, getActiveLang())
            : `پۆلا ${p}`;
        const branchLabel = isTrack
            ? (branch === 'literary'
                ? (getActiveLang() === 'en' ? 'Literary' : (getActiveLang() === 'ar' ? 'الأدبي' : 'وێژەیی'))
                : (getActiveLang() === 'en' ? 'Scientific' : (getActiveLang() === 'ar' ? 'العلمي' : 'علمی')))
            : '';

        return {
            stageKey: isTrack ? `school_${p}_${branch}` : `school_${p}`,
            label: branchLabel ? `${gradeLabel} • ${branchLabel}` : gradeLabel,
            pola: p,
            branch: branch,
            deptId: '',
            stage: ''
        };
    }

    function buildStageContextsFromSettings() {
        const ds = global.EducationalData;
        const rawGrades = (ds && typeof ds.getStudentGrades === 'function')
            ? ds.getStudentGrades()
            : (function () {
                try { return JSON.parse(localStorage.getItem('app_learn_student_grades') || '[]'); } catch (e) { return []; }
            })();
        const list = Array.isArray(rawGrades) && rawGrades.length > 0 ? rawGrades : ['12'];
        const contexts = [];
        const seen = new Set();

        list.forEach((gId) => {
            const g = String(gId);
            if (g === 'univ') {
                const univSel = (ds && typeof ds.getStudentUnivSelection === 'function') ? (ds.getStudentUnivSelection() || {}) : {};
                let deptId = univSel.deptId || '';
                if (!deptId) {
                    try {
                        const depts = JSON.parse(localStorage.getItem('app_learn_student_departments') || '[]');
                        if (Array.isArray(depts) && depts[0]) deptId = depts[0];
                    } catch (e) {}
                }
                if (deptId) {
                    const pickedStage = (univSel.stage && (!univSel.deptId || String(univSel.deptId) === String(deptId)))
                        ? String(univSel.stage)
                        : '';
                    if (pickedStage) {
                        const ctx = buildStageContextForSpec('univ', '', deptId, pickedStage);
                        if (ctx && !seen.has(ctx.stageKey)) {
                            seen.add(ctx.stageKey);
                            contexts.push(ctx);
                        }
                    } else {
                        const count = (ds && typeof ds.getDepartmentStageCount === 'function')
                            ? ds.getDepartmentStageCount(deptId)
                            : 4;
                        for (let s = 1; s <= Math.max(1, count); s++) {
                            const ctx = buildStageContextForSpec('univ', '', deptId, String(s));
                            if (ctx && !seen.has(ctx.stageKey)) {
                                seen.add(ctx.stageKey);
                                contexts.push(ctx);
                            }
                        }
                    }
                }
                return;
            }
            const ctx = buildStageContextForSpec(g);
            if (ctx && !seen.has(ctx.stageKey)) {
                seen.add(ctx.stageKey);
                contexts.push(ctx);
            }
        });
        return contexts;
    }

    function mergeArrayIntoLocalStorageKey(storageKey, incomingItems, idField = 'id') {
        try {
            const existing = JSON.parse(localStorage.getItem(storageKey) || '[]');
            const arr = Array.isArray(existing) ? existing : [];
            const map = new Map();
            arr.forEach(item => {
                if (item && item[idField] !== undefined) map.set(String(item[idField]), item);
            });
            incomingItems.forEach(item => {
                if (!item || item[idField] === undefined) return;
                const key = String(item[idField]);
                const slim = Object.assign({}, item);
                // Keep localStorage within quota for binary base64 blobs
                if (slim.fileData && String(slim.fileData).length > 180000 && slim.fileType !== 'html') {
                    slim.fileData = '';
                }
                map.set(key, slim);
            });
            localStorage.setItem(storageKey, JSON.stringify(Array.from(map.values())));
        } catch (e) {}
    }

    function collectUrlsFromQuizOrCard(item, collectUrl) {
        if (!item || typeof item !== 'object') return;
        ['image', 'img', 'imageUrl', 'frontImage', 'backImage', 'questionImage', 'attachmentUrl', 'fileUrl', 'audio', 'audioUrl'].forEach(k => {
            if (item[k] && typeof item[k] === 'string') collectUrl(item[k]);
        });
    }

    async function refreshCloudDataOnce() {
        const ds = global.EducationalData;
        if (navigator.onLine === false) return;
        try {
            if (global.CloudflareLessons && typeof global.CloudflareLessons.fetchLessons === 'function') {
                await global.CloudflareLessons.fetchLessons();
            }
        } catch (e) {}
        try {
            if (ds && typeof ds.syncServerData === 'function') {
                await ds.syncServerData();
            }
        } catch (e) {}
    }

    async function downloadSingleStageBundle(ctx, options = {}) {
        const ds = global.EducationalData;
        if (!options.skipRefresh) {
            await refreshCloudDataOnce();
        }
        if (typeof options.onPhase === 'function') {
            options.onPhase('saving', pt('stageProgressSaving'));
        }

        // Gather subjects, teachers, malzamas/htmls, flashcards, quizzes (STRICTLY EXCLUDING VIDEOS)
        const subjects = (ds && typeof ds.getSubjectsForGrade === 'function')
            ? ds.getSubjectsForGrade(ctx.pola, ctx.deptId || null, ctx.stage || null, ctx.branch || null)
            : [];

        const allTeachers = (ds && typeof ds.getAllTeachers === 'function')
            ? ds.getAllTeachers().filter(t => t.status !== 'pending' && t.status !== 'rejected')
            : [];
        const stageTeachers = allTeachers.filter(t => {
            if (ctx.pola === 'univ') {
                const deptMatch = Array.isArray(t.departments) ? t.departments.includes(ctx.deptId) : false;
                const stageMatch = !Array.isArray(t.stages) || t.stages.length === 0 || t.stages.includes(String(ctx.stage));
                return deptMatch && stageMatch;
            }
            return !Array.isArray(t.grades) || t.grades.length === 0 || t.grades.includes(String(ctx.pola));
        });

        const localMalzamas = (ds && typeof ds.getAllMalzamas === 'function')
            ? ds.getAllMalzamas(true).filter(m => !isVideoAssetOrUrl(m) && itemMatchesStage(m, ctx, ds))
            : [];

        const cfRaw = (global.CloudflareLessons && typeof global.CloudflareLessons.getCachedLessons === 'function')
            ? global.CloudflareLessons.getCachedLessons()
            : [];
        const cfNonVideo = cfRaw.filter(it => !isVideoAssetOrUrl(it) && itemMatchesStage(it, ctx, ds));

        // Count excluded videos so user gets clear transparent feedback
        const localVideos = (ds && typeof ds.getAllVideos === 'function')
            ? ds.getAllVideos(true).filter(v => itemMatchesStage(v, ctx, ds))
            : [];
        const cfVideos = cfRaw.filter(it => isVideoAssetOrUrl(it) && itemMatchesStage(it, ctx, ds));
        const skippedVideosCount = localVideos.length + cfVideos.length;

        const stageFlashcards = (ds && typeof ds.getAllFlashcards === 'function')
            ? ds.getAllFlashcards(true).filter(fc => itemMatchesStage(fc, ctx, ds))
            : [];
        const stageQuizzes = (ds && typeof ds.getAllQuizzes === 'function')
            ? ds.getAllQuizzes(true).filter(q => itemMatchesStage(q, ctx, ds))
            : [];

        let stageSubjectsRaw = [];
        try {
            if (ds && ds.STORAGE_KEY_STAGE_SUBJECTS) {
                stageSubjectsRaw = JSON.parse(localStorage.getItem(ds.STORAGE_KEY_STAGE_SUBJECTS) || '[]') || [];
            }
        } catch (e) {}

        // Prefetch HTML lessons, PDFs, images, teacher avatars, flashcard/quiz media into Cache Storage
        const fileUrlsToCache = new Set();
        const collectUrl = (u) => {
            if (!u || typeof u !== 'string') return;
            if (u.startsWith('data:') || u.startsWith('blob:')) return;
            if (isVideoAssetOrUrl(u)) return;
            fileUrlsToCache.add(u);
        };

        stageTeachers.forEach(t => collectUrl(t.avatar));
        localMalzamas.forEach(m => collectUrl(m.fileUrl));
        cfNonVideo.forEach(it => collectUrl(it.fileUrl));
        stageFlashcards.forEach(fc => collectUrlsFromQuizOrCard(fc, collectUrl));
        stageQuizzes.forEach(q => collectUrlsFromQuizOrCard(q, collectUrl));

        const urlsArr = Array.from(fileUrlsToCache);
        if (!options.skipShell) {
            await ensureAppShellCached();
        }

        let cachedFilesCount = 0;
        if (urlsArr.length > 0) {
            cachedFilesCount = await cacheUrlList(urlsArr, options.onFileProgress);
        }

        // Enrich Cloudflare HTML items with fetched HTML body so they render smoothly in srcdoc offline
        for (const item of cfNonVideo) {
            const ft = String(item.fileType || '').toLowerCase();
            if ((ft === 'html' || String(item.fileUrl || '').toLowerCase().includes('.html')) && !item.htmlContent && item.fileUrl && navigator.onLine !== false) {
                try {
                    const r = await fetch(item.fileUrl, { mode: 'cors' });
                    if (r && r.ok) {
                        const txt = await r.text();
                        if (txt && txt.length < 800000) {
                            item.htmlContent = txt;
                        }
                    }
                } catch (e) {}
            }
        }

        const stageBundle = {
            stageKey: ctx.stageKey,
            label: ctx.label,
            pola: ctx.pola,
            branch: ctx.branch,
            deptId: ctx.deptId,
            stage: ctx.stage,
            lang: getActiveLang(),
            downloadedAt: Date.now(),
            subjects,
            stageSubjects: Array.isArray(stageSubjectsRaw) ? stageSubjectsRaw : [],
            teachers: stageTeachers,
            malzamas: localMalzamas,
            cfLessons: cfNonVideo,
            flashcards: stageFlashcards,
            quizzes: stageQuizzes
        };

        const bundleJson = JSON.stringify(stageBundle);
        if ('caches' in window) {
            try {
                const blobCache = await caches.open(OFFLINE_BLOBS_CACHE);
                await blobCache.put(
                    '/__tp_offline_stage__/' + encodeURIComponent(ctx.stageKey),
                    new Response(bundleJson, { headers: { 'Content-Type': 'application/json' } })
                );
            } catch (e3) {}
        }

        let storedInLocalStorage = false;
        try {
            localStorage.setItem(OFFLINE_DATA_PREFIX + ctx.stageKey, bundleJson);
            storedInLocalStorage = true;
        } catch (quotaErr) {
            try {
                const slimBundle = Object.assign({}, stageBundle, {
                    malzamas: localMalzamas.map(m => Object.assign({}, m, { fileData: '' })),
                    cfLessons: cfNonVideo.map(c => Object.assign({}, c, {
                        htmlContent: (c.htmlContent && c.htmlContent.length > 35000) ? '' : (c.htmlContent || '')
                    }))
                });
                localStorage.setItem(OFFLINE_DATA_PREFIX + ctx.stageKey, JSON.stringify(slimBundle));
                storedInLocalStorage = true;
            } catch (e2) {}
        }

        mergeArrayIntoLocalStorageKey(OFFLINE_CF_CACHE_KEY, cfNonVideo, 'id');
        if (global.CloudflareLessons && typeof global.CloudflareLessons.reloadOfflineSnapshot === 'function') {
            global.CloudflareLessons.reloadOfflineSnapshot();
        }
        if (ds) {
            if (ds.STORAGE_KEY_TEACHERS && stageTeachers.length) {
                mergeArrayIntoLocalStorageKey(ds.STORAGE_KEY_TEACHERS, stageTeachers, 'id');
            }
            if (ds.STORAGE_KEY_MALZAMAS && localMalzamas.length) {
                mergeArrayIntoLocalStorageKey(ds.STORAGE_KEY_MALZAMAS, localMalzamas, 'id');
            }
            if (ds.STORAGE_KEY_FLASHCARDS && stageFlashcards.length) {
                mergeArrayIntoLocalStorageKey(ds.STORAGE_KEY_FLASHCARDS, stageFlashcards, 'id');
            }
            if (ds.STORAGE_KEY_QUIZZES && stageQuizzes.length) {
                mergeArrayIntoLocalStorageKey(ds.STORAGE_KEY_QUIZZES, stageQuizzes, 'id');
            }
        }

        const totalItems = subjects.length + stageTeachers.length + localMalzamas.length + cfNonVideo.length + stageFlashcards.length + stageQuizzes.length;
        const idx = readOfflineIndex();
        idx[ctx.stageKey] = {
            stageKey: ctx.stageKey,
            label: ctx.label,
            pola: ctx.pola,
            branch: ctx.branch,
            deptId: ctx.deptId,
            stage: ctx.stage,
            lang: getActiveLang(),
            downloadedAt: Date.now(),
            itemCount: totalItems,
            fileCount: cachedFilesCount,
            skippedVideosCount: skippedVideosCount,
            storedInLocalStorage
        };
        writeOfflineIndex(idx);

        try { sessionStorage.removeItem('tp_offline_dismissed_' + ctx.stageKey); } catch (e) {}
        return {
            totalItems,
            cachedFilesCount,
            skippedVideosCount
        };
    }

    async function downloadStageOffline(ctx) {
        if (!ctx || isDownloadingStage) return;
        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
            const existing = readOfflineIndex()[ctx.stageKey];
            if (existing) {
                hydrateOfflineBundleIfNeeded(ctx);
                showToast(pt('offlineBadge'), 'info');
            } else {
                showToast(pt('stageErrToast') + pt('offlineBadge'), 'error');
            }
            return;
        }
        isDownloadingStage = true;
        renderGradeOfflineBanner(ctx, { progressPct: 5, progressMsg: pt('stageProgressFetching') });

        try {
            const stats = await downloadSingleStageBundle(ctx, {
                skipRefresh: false,
                skipShell: false,
                onPhase: (_phase, msg) => {
                    renderGradeOfflineBanner(ctx, { progressPct: 25, progressMsg: msg });
                },
                onFileProgress: (done, total) => {
                    const pct = 30 + Math.round((done / total) * 65);
                    renderGradeOfflineBanner(ctx, {
                        progressPct: pct,
                        progressMsg: pt('stageProgressCaching', { done, total })
                    });
                }
            });

            isDownloadingStage = false;
            renderGradeOfflineBanner(ctx);
            showToast(pt('stageDoneToast', { stage: ctx.label, items: stats.totalItems }), 'success');
        } catch (err) {
            isDownloadingStage = false;
            renderGradeOfflineBanner(ctx);
            showToast(pt('stageErrToast') + (err && err.message ? err.message : ''), 'error');
        }
    }

    function ensureBatchProgressModal() {
        let modal = document.getElementById('tp-batch-offline-progress-modal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'tp-batch-offline-progress-modal';
            modal.setAttribute('role', 'dialog');
            modal.setAttribute('aria-modal', 'true');
            modal.style.cssText = 'position:fixed;inset:0;z-index:2147482400;display:none;align-items:center;justify-content:center;padding:16px;background:rgba(2,6,23,0.78);backdrop-filter:blur(7px);';
            document.body.appendChild(modal);
        }
        return modal;
    }

    function renderBatchProgressModal(pct, msg) {
        const modal = ensureBatchProgressModal();
        const lang = getActiveLang();
        const dir = isRtlLang(lang) ? 'rtl' : 'ltr';
        const safePct = Math.max(3, Math.min(100, Math.round(Number(pct) || 0)));
        modal.innerHTML = `
            <div dir="${dir}" style="width:100%;max-width:440px;background:var(--surface-color,#131b2e);color:var(--primary-text,#f1f5f9);border:1px solid rgba(37,99,235,0.45);border-radius:20px;padding:22px 20px;box-shadow:0 24px 60px rgba(0,0,0,0.5);font-family:inherit;">
                <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;">
                    <div style="width:44px;height:44px;border-radius:13px;background:linear-gradient(135deg,#2563EB,#10B981);color:#fff;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                    </div>
                    <div style="min-width:0;flex:1;">
                        <div style="font-size:1rem;font-weight:800;">${escapeHtml(pt('batchProgressTitle'))}</div>
                        <div style="font-size:0.74rem;font-weight:700;color:#f59e0b;margin-top:2px;">${escapeHtml(pt('stageExcludesVideos'))}</div>
                    </div>
                    <div style="font-size:1.05rem;font-weight:900;color:#38bdf8;">${safePct}%</div>
                </div>
                <div style="width:100%;height:10px;border-radius:999px;background:rgba(148,163,184,0.2);overflow:hidden;margin-bottom:10px;">
                    <div style="width:${safePct}%;height:100%;background:linear-gradient(90deg,#2563EB,#10B981);transition:width 0.22s ease;"></div>
                </div>
                <div style="font-size:0.82rem;font-weight:600;color:var(--secondary-text,#94a3b8);line-height:1.5;">${escapeHtml(msg || '')}</div>
            </div>
        `;
        modal.style.display = 'flex';
    }

    async function downloadBatchOffline(contexts) {
        const stageList = Array.isArray(contexts) && contexts.length ? contexts : buildStageContextsFromSettings();
        if (isDownloadingStage) return;
        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
            showToast(pt('stageErrToast') + pt('offlineBadge'), 'error');
            return;
        }
        isDownloadingStage = true;
        renderBatchProgressModal(5, pt('batchProgressData'));

        try {
            await refreshCloudDataOnce();
            renderBatchProgressModal(12, pt('batchProgressShell', { done: 0, total: 80 }));

            await ensureAppShellCached((done, total) => {
                const ratio = total > 0 ? (done / total) : 1;
                renderBatchProgressModal(12 + Math.round(ratio * 36), pt('batchProgressShell', { done, total }));
            });

            let aggItems = 0;
            let aggFiles = 0;
            const totalStages = stageList.length;
            for (let i = 0; i < totalStages; i++) {
                const ctx = stageList[i];
                const basePct = 48 + Math.round((i / Math.max(1, totalStages)) * 50);
                const stageSpan = Math.round(50 / Math.max(1, totalStages));
                const stageLabelMsg = pt('batchProgressStage', { stage: ctx.label, idx: i + 1, totalStages });
                renderBatchProgressModal(basePct, stageLabelMsg);

                const res = await downloadSingleStageBundle(ctx, {
                    skipRefresh: true,
                    skipShell: true,
                    onPhase: () => renderBatchProgressModal(basePct + Math.round(stageSpan * 0.2), stageLabelMsg),
                    onFileProgress: (done, total) => {
                        const fileRatio = total > 0 ? (done / total) : 1;
                        renderBatchProgressModal(basePct + Math.round(stageSpan * (0.25 + fileRatio * 0.7)), stageLabelMsg);
                    }
                });
                aggItems += Number(res.totalItems || 0);
                aggFiles += Number(res.cachedFilesCount || 0);
            }

            // Also ensure non-video Cloudflare home feed snapshot is saved cleanly
            try {
                if (global.CloudflareLessons && typeof global.CloudflareLessons.getCachedLessons === 'function') {
                    const allNonVid = global.CloudflareLessons.getCachedLessons().filter(it => !isVideoAssetOrUrl(it));
                    mergeArrayIntoLocalStorageKey(OFFLINE_CF_CACHE_KEY, allNonVid, 'id');
                    if (typeof global.CloudflareLessons.reloadOfflineSnapshot === 'function') {
                        global.CloudflareLessons.reloadOfflineSnapshot();
                    }
                }
            } catch (e) {}

            renderBatchProgressModal(100, pt('batchDoneToast', { stages: totalStages, items: aggItems }));
            isDownloadingStage = false;
            setTimeout(() => {
                const pModal = document.getElementById('tp-batch-offline-progress-modal');
                if (pModal) pModal.style.display = 'none';
            }, 650);
            showToast(pt('batchDoneToast', { stages: totalStages, items: aggItems }), 'success');
        } catch (err) {
            isDownloadingStage = false;
            const pModal = document.getElementById('tp-batch-offline-progress-modal');
            if (pModal) pModal.style.display = 'none';
            showToast(pt('stageErrToast') + (err && err.message ? err.message : ''), 'error');
        }
    }

    async function removeStageOffline(ctx) {
        if (!ctx) return;
        try { localStorage.removeItem(OFFLINE_DATA_PREFIX + ctx.stageKey); } catch (e) {}
        const idx = readOfflineIndex();
        delete idx[ctx.stageKey];
        writeOfflineIndex(idx);
        if ('caches' in window) {
            try {
                const blobCache = await caches.open(OFFLINE_BLOBS_CACHE);
                await blobCache.delete('/__tp_offline_stage__/' + encodeURIComponent(ctx.stageKey));
            } catch (e) {}
        }
        renderGradeOfflineBanner(ctx);
        showToast(pt('stageRemovedToast', { stage: ctx.label }), 'info');
    }

    function applyOfflineBundleObject(bundle) {
        if (!bundle || typeof bundle !== 'object') return false;
        let touched = false;
        if (Array.isArray(bundle.cfLessons) && bundle.cfLessons.length > 0) {
            mergeArrayIntoLocalStorageKey(OFFLINE_CF_CACHE_KEY, bundle.cfLessons, 'id');
            touched = true;
        }
        const ds = global.EducationalData;
        if (ds) {
            if (Array.isArray(bundle.stageSubjects) && bundle.stageSubjects.length > 0 && ds.STORAGE_KEY_STAGE_SUBJECTS) {
                mergeArrayIntoLocalStorageKey(ds.STORAGE_KEY_STAGE_SUBJECTS, bundle.stageSubjects, 'id');
                touched = true;
            }
            if (Array.isArray(bundle.teachers) && bundle.teachers.length > 0 && ds.STORAGE_KEY_TEACHERS) {
                mergeArrayIntoLocalStorageKey(ds.STORAGE_KEY_TEACHERS, bundle.teachers, 'id');
                touched = true;
            }
            if (Array.isArray(bundle.malzamas) && bundle.malzamas.length > 0 && ds.STORAGE_KEY_MALZAMAS) {
                mergeArrayIntoLocalStorageKey(ds.STORAGE_KEY_MALZAMAS, bundle.malzamas, 'id');
                touched = true;
            }
            if (Array.isArray(bundle.flashcards) && bundle.flashcards.length > 0 && ds.STORAGE_KEY_FLASHCARDS) {
                mergeArrayIntoLocalStorageKey(ds.STORAGE_KEY_FLASHCARDS, bundle.flashcards, 'id');
                touched = true;
            }
            if (Array.isArray(bundle.quizzes) && bundle.quizzes.length > 0 && ds.STORAGE_KEY_QUIZZES) {
                mergeArrayIntoLocalStorageKey(ds.STORAGE_KEY_QUIZZES, bundle.quizzes, 'id');
                touched = true;
            }
        }
        if (touched && global.CloudflareLessons && typeof global.CloudflareLessons.reloadOfflineSnapshot === 'function') {
            global.CloudflareLessons.reloadOfflineSnapshot();
        }
        return touched;
    }

    // Hydrate EducationalData / CloudflareLessons from localStorage + CacheStorage offline bundle
    function hydrateOfflineBundleIfNeeded(ctx) {
        if (!ctx) return;
        try {
            const raw = localStorage.getItem(OFFLINE_DATA_PREFIX + ctx.stageKey);
            if (raw) {
                const bundle = JSON.parse(raw);
                if (applyOfflineBundleObject(bundle) && navigator.onLine === false) {
                    try { window.dispatchEvent(new CustomEvent('educational-content-changed', { detail: { type: 'offline-hydrate' } })); } catch (e) {}
                }
            }
        } catch (e) {}

        // Async restore full CacheStorage bundle (includes large htmlContent/fileData blobs if trimmed in localStorage)
        if ('caches' in window && navigator.onLine === false) {
            caches.open(OFFLINE_BLOBS_CACHE).then(async (blobCache) => {
                const match = await blobCache.match('/__tp_offline_stage__/' + encodeURIComponent(ctx.stageKey));
                if (!match) return;
                const fullBundle = await match.json();
                if (applyOfflineBundleObject(fullBundle)) {
                    try { window.dispatchEvent(new CustomEvent('educational-content-changed', { detail: { type: 'offline-hydrate-cache' } })); } catch (e) {}
                }
            }).catch(() => {});
        }
    }

    // =====================================================================
    // 6. GRADE / STAGE & POST-SETTINGS OFFLINE PROMPT UI
    // =====================================================================
    function ensureGradeOfflineHost() {
        let host = document.getElementById('tp-grade-offline-host');
        if (host) return host;
        const hero = document.getElementById('grade-banner-box');
        if (!hero || !hero.parentNode) return null;
        host = document.createElement('div');
        host.id = 'tp-grade-offline-host';
        host.style.cssText = 'margin-bottom:16px;';
        hero.parentNode.insertBefore(host, hero.nextSibling);
        return host;
    }

    function ensureStagePromptModal() {
        let modal = document.getElementById('tp-stage-offline-modal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'tp-stage-offline-modal';
            modal.setAttribute('role', 'dialog');
            modal.setAttribute('aria-modal', 'true');
            modal.style.cssText = 'position:fixed;inset:0;z-index:2147482000;display:none;align-items:center;justify-content:center;padding:16px;background:rgba(2,6,23,0.72);backdrop-filter:blur(5px);';
            document.body.appendChild(modal);
            modal.addEventListener('click', (e) => {
                if (e.target === modal) modal.style.display = 'none';
            });
        }
        return modal;
    }

    function openBatchOfflinePromptModal(contexts) {
        const list = Array.isArray(contexts) && contexts.length ? contexts : buildStageContextsFromSettings();
        if (!list.length) return;
        const modal = ensureStagePromptModal();
        const lang = getActiveLang();
        const dir = isRtlLang(lang) ? 'rtl' : 'ltr';
        const chipsHtml = list.slice(0, 6).map(c =>
            `<span style="display:inline-flex;align-items:center;gap:4px;padding:4px 9px;border-radius:8px;background:rgba(37,99,235,0.16);border:1px solid rgba(56,189,248,0.3);color:#38bdf8;font-size:0.75rem;font-weight:800;">${escapeHtml(c.label)}</span>`
        ).join('') + (list.length > 6
            ? `<span style="display:inline-flex;align-items:center;padding:4px 9px;border-radius:8px;background:rgba(148,163,184,0.14);color:#cbd5e1;font-size:0.75rem;font-weight:800;">+${list.length - 6}</span>`
            : '');

        modal.innerHTML = `
            <div dir="${dir}" style="width:100%;max-width:485px;background:var(--surface-color,#131b2e);color:var(--primary-text,#f1f5f9);border:1px solid var(--border-color,#243047);border-radius:20px;padding:22px 20px;box-shadow:0 24px 55px rgba(0,0,0,0.48);font-family:inherit;position:relative;">
                <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px;">
                    <div style="width:48px;height:48px;border-radius:14px;background:linear-gradient(135deg,#0EA5E9,#10B981);color:#fff;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                    </div>
                    <div>
                        <h3 style="margin:0 0 4px;font-size:1.05rem;font-weight:800;">${escapeHtml(pt('batchPromptTitle'))}</h3>
                        <span style="display:inline-block;font-size:0.74rem;font-weight:800;padding:2px 8px;border-radius:7px;background:rgba(245,158,11,0.16);color:#f59e0b;">
                            ${escapeHtml(pt('stageExcludesVideos'))}
                        </span>
                    </div>
                </div>
                <p style="margin:0 0 12px;font-size:0.86rem;line-height:1.6;color:var(--secondary-text,#94a3b8);">
                    ${escapeHtml(pt('batchPromptBody'))}
                </p>
                <div style="background:rgba(15,23,42,0.45);border:1px solid var(--border-color,#243047);border-radius:12px;padding:10px 12px;margin-bottom:14px;display:flex;flex-direction:column;gap:8px;">
                    <div style="font-size:0.76rem;font-weight:800;color:var(--primary-text,#e2e8f0);">${escapeHtml(pt('batchSelectedLabel'))}</div>
                    <div style="display:flex;flex-wrap:wrap;gap:6px;">${chipsHtml}</div>
                    <div style="display:flex;flex-direction:column;gap:4px;font-size:0.75rem;color:#34d399;font-weight:700;padding-top:4px;border-top:1px dashed rgba(148,163,184,0.22);">
                        <span>✓ ${escapeHtml(pt('batchIncludesChip'))}</span>
                        <span>✓ ${escapeHtml(pt('batchAppDesignChip'))}</span>
                    </div>
                </div>
                <div style="display:flex;flex-direction:column;gap:8px;">
                    <button type="button" id="tp-batch-offline-confirm-btn" style="width:100%;min-height:44px;padding:10px 14px;border:none;border-radius:12px;background:linear-gradient(135deg,#2563EB,#10B981);color:#fff;font-family:inherit;font-size:0.92rem;font-weight:800;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>
                        <span>${escapeHtml(pt('batchBtnDownload'))}</span>
                    </button>
                    <button type="button" id="tp-batch-offline-later-btn" style="width:100%;min-height:38px;padding:8px 14px;border-radius:11px;border:1px solid var(--border-color,#243047);background:transparent;color:var(--secondary-text,#94a3b8);font-family:inherit;font-size:0.84rem;font-weight:700;cursor:pointer;">
                        ${escapeHtml(pt('batchBtnLater'))}
                    </button>
                </div>
            </div>
        `;
        modal.style.display = 'flex';

        document.getElementById('tp-batch-offline-confirm-btn').addEventListener('click', () => {
            modal.style.display = 'none';
            downloadBatchOffline(list);
        });
        document.getElementById('tp-batch-offline-later-btn').addEventListener('click', () => {
            modal.style.display = 'none';
        });
    }

    function promptDownloadForSettings(options = {}) {
        if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
        const contexts = buildStageContextsFromSettings();
        if (!contexts.length) return false;
        const idx = readOfflineIndex();
        const activeLang = getActiveLang();
        const missingOrStale = contexts.some(c => !idx[c.stageKey] || (idx[c.stageKey].lang && idx[c.stageKey].lang !== activeLang));
        const shellReady = isAppShellFullyCached();

        if (!options.forcePrompt && !missingOrStale && shellReady) {
            return false;
        }

        const installGate = document.getElementById('tp-pwa-install-modal');
        if (!isStandaloneMode() && installGate && getComputedStyle(installGate).display !== 'none') {
            pendingSettingsOfflinePrompt = contexts;
            return true;
        }

        pendingSettingsOfflinePrompt = null;
        openBatchOfflinePromptModal(contexts);
        return true;
    }

    function openStagePromptModal(ctx) {
        const modal = ensureStagePromptModal();
        const lang = getActiveLang();
        const dir = isRtlLang(lang) ? 'rtl' : 'ltr';
        modal.innerHTML = `
            <div dir="${dir}" style="width:100%;max-width:460px;background:var(--surface-color,#131b2e);color:var(--primary-text,#f1f5f9);border:1px solid var(--border-color,#243047);border-radius:20px;padding:22px 20px;box-shadow:0 24px 55px rgba(0,0,0,0.45);font-family:inherit;position:relative;">
                <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px;">
                    <div style="width:48px;height:48px;border-radius:14px;background:linear-gradient(135deg,#0EA5E9,#10B981);color:#fff;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                    </div>
                    <div>
                        <h3 style="margin:0 0 4px;font-size:1.05rem;font-weight:800;">${escapeHtml(pt('stagePromptTitle', { stage: ctx.label }))}</h3>
                        <span style="display:inline-block;font-size:0.74rem;font-weight:800;padding:2px 8px;border-radius:7px;background:rgba(245,158,11,0.16);color:#f59e0b;">
                            ${escapeHtml(pt('stageExcludesVideos'))}
                        </span>
                    </div>
                </div>
                <p style="margin:0 0 16px;font-size:0.86rem;line-height:1.6;color:var(--secondary-text,#94a3b8);">
                    ${escapeHtml(pt('stagePromptBody'))}
                </p>
                <div style="display:flex;flex-direction:column;gap:8px;">
                    <button type="button" id="tp-offline-confirm-btn" style="width:100%;min-height:44px;padding:10px 14px;border:none;border-radius:12px;background:linear-gradient(135deg,#2563EB,#10B981);color:#fff;font-family:inherit;font-size:0.92rem;font-weight:800;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>
                        <span>${escapeHtml(pt('stageBtnDownload'))}</span>
                    </button>
                    <button type="button" id="tp-offline-later-btn" style="width:100%;min-height:38px;padding:8px 14px;border-radius:11px;border:1px solid var(--border-color,#243047);background:transparent;color:var(--secondary-text,#94a3b8);font-family:inherit;font-size:0.84rem;font-weight:700;cursor:pointer;">
                        ${escapeHtml(pt('stageBtnLater'))}
                    </button>
                </div>
            </div>
        `;
        modal.style.display = 'flex';

        document.getElementById('tp-offline-confirm-btn').addEventListener('click', () => {
            modal.style.display = 'none';
            downloadStageOffline(ctx);
        });
        document.getElementById('tp-offline-later-btn').addEventListener('click', () => {
            modal.style.display = 'none';
            try { sessionStorage.setItem('tp_offline_dismissed_' + ctx.stageKey, '1'); } catch (e) {}
        });
    }

    function renderGradeOfflineBanner(ctx, progressState) {
        const host = ensureGradeOfflineHost();
        if (!host) return;
        if (!ctx) {
            host.innerHTML = '';
            host.style.display = 'none';
            return;
        }
        host.style.display = 'block';
        const lang = getActiveLang();
        const dir = isRtlLang(lang) ? 'rtl' : 'ltr';
        const idx = readOfflineIndex();
        const record = idx[ctx.stageKey] || null;

        if (isDownloadingStage && progressState) {
            const pct = Math.max(4, Math.min(100, Number(progressState.progressPct) || 10));
            host.innerHTML = `
                <div dir="${dir}" style="background:var(--surface-color);border:1px solid var(--blue-accent);border-radius:16px;padding:14px 16px;box-shadow:0 4px 16px var(--shadow-color);">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px;">
                        <span style="font-size:0.86rem;font-weight:800;color:var(--primary-text);">${escapeHtml(progressState.progressMsg || '')}</span>
                        <span style="font-size:0.82rem;font-weight:800;color:var(--blue-accent);">${pct}%</span>
                    </div>
                    <div style="width:100%;height:8px;border-radius:99px;background:var(--surface-alt);overflow:hidden;">
                        <div style="width:${pct}%;height:100%;background:linear-gradient(90deg,#2563EB,#10B981);transition:width 0.25s ease;"></div>
                    </div>
                </div>
            `;
            return;
        }

        if (record) {
            host.innerHTML = `
                <div dir="${dir}" style="background:var(--surface-color);border:1.5px solid rgba(16,185,129,0.5);border-radius:16px;padding:12px 16px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;box-shadow:0 2px 10px var(--shadow-color);">
                    <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                        <span style="width:36px;height:36px;border-radius:10px;background:rgba(16,185,129,0.16);color:#10B981;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                        </span>
                        <div style="min-width:0;">
                            <div style="font-size:0.88rem;font-weight:800;color:#10B981;">${escapeHtml(pt('stageReadyBadge'))} • ${escapeHtml(ctx.label)}</div>
                            <div style="font-size:0.76rem;color:var(--secondary-text);">${escapeHtml(pt('stageReadyDetails', { items: record.itemCount || 0, files: record.fileCount || 0, videos: record.skippedVideosCount || 0 }))}</div>
                        </div>
                    </div>
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                        <button type="button" id="tp-stage-refresh-btn" class="nav-chip-btn" style="min-height:36px;font-size:0.78rem;border-color:rgba(37,99,235,0.4);color:var(--blue-accent);">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
                            <span>${escapeHtml(pt('stageBtnRefresh'))}</span>
                        </button>
                        <button type="button" id="tp-stage-remove-btn" class="nav-chip-btn" style="min-height:36px;font-size:0.78rem;border-color:rgba(220,38,38,0.4);color:#ef4444;">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg>
                            <span>${escapeHtml(pt('stageBtnRemove'))}</span>
                        </button>
                    </div>
                </div>
            `;
            document.getElementById('tp-stage-refresh-btn').addEventListener('click', () => downloadStageOffline(ctx));
            document.getElementById('tp-stage-remove-btn').addEventListener('click', () => removeStageOffline(ctx));
            return;
        }

        host.innerHTML = `
            <div dir="${dir}" style="background:var(--surface-color);border:1.5px solid rgba(37,99,235,0.4);border-radius:16px;padding:12px 16px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;box-shadow:0 2px 10px var(--shadow-color);">
                <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1 1 240px;">
                    <span style="width:36px;height:36px;border-radius:10px;background:rgba(37,99,235,0.14);color:var(--blue-accent);display:flex;align-items:center;justify-content:center;flex-shrink:0;">
                        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>
                    </span>
                    <div style="min-width:0;">
                        <div style="font-size:0.86rem;font-weight:800;color:var(--primary-text);">${escapeHtml(pt('stagePromptTitle', { stage: ctx.label }))}</div>
                        <div style="font-size:0.75rem;color:var(--secondary-text);">${escapeHtml(pt('stageExcludesVideos'))}</div>
                    </div>
                </div>
                <button type="button" id="tp-stage-download-inline-btn" class="nav-chip-btn" style="min-height:38px;background:linear-gradient(135deg,#2563EB,#10B981);color:#fff;border:none;font-weight:800;">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                    <span>${escapeHtml(pt('stageBtnDownloadMini'))}</span>
                </button>
            </div>
        `;
        document.getElementById('tp-stage-download-inline-btn').addEventListener('click', () => downloadStageOffline(ctx));
    }

    function evaluateGradeStagePrompt() {
        const ctx = detectCurrentGradeStageContext();
        renderGradeOfflineBanner(ctx);
        if (!ctx) {
            currentPromptedStageKey = null;
            return;
        }
        hydrateOfflineBundleIfNeeded(ctx);
        const installGate = document.getElementById('tp-pwa-install-modal');
        if (!isStandaloneMode() && installGate && getComputedStyle(installGate).display !== 'none') {
            return;
        }
        const idx = readOfflineIndex();
        if (idx[ctx.stageKey]) {
            currentPromptedStageKey = ctx.stageKey;
            return;
        }
        // Never prompt to download a stage while already offline
        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
            return;
        }
        let dismissed = false;
        try { dismissed = sessionStorage.getItem('tp_offline_dismissed_' + ctx.stageKey) === '1'; } catch (e) {}
        if (!dismissed && currentPromptedStageKey !== ctx.stageKey && lastShownStageModalKey !== ctx.stageKey) {
            currentPromptedStageKey = ctx.stageKey;
            lastShownStageModalKey = ctx.stageKey;
            openStagePromptModal(ctx);
        }
    }

    function hookHistoryForGradeStageDetection() {
        const origPush = history.pushState;
        const origReplace = history.replaceState;
        if (typeof origPush === 'function') {
            history.pushState = function () {
                const res = origPush.apply(this, arguments);
                setTimeout(evaluateGradeStagePrompt, 80);
                return res;
            };
        }
        if (typeof origReplace === 'function') {
            history.replaceState = function () {
                const res = origReplace.apply(this, arguments);
                setTimeout(evaluateGradeStagePrompt, 80);
                return res;
            };
        }
        window.addEventListener('popstate', () => setTimeout(evaluateGradeStagePrompt, 80));

        // Watch branch choice modal closing cleanly
        const branchModal = document.getElementById('branch-choice-modal');
        if (branchModal && typeof MutationObserver !== 'undefined') {
            new MutationObserver(() => {
                setTimeout(evaluateGradeStagePrompt, 80);
            }).observe(branchModal, { attributes: true, attributeFilter: ['class', 'style'] });
        }
    }

    // =====================================================================
    // 7. INITIALIZATION & GLOBAL LISTENERS
    // =====================================================================
    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredPrompt = e;
        global.__tpDeferredInstallPrompt = e;
        if (document.getElementById('tp-pwa-install-modal')) {
            renderInstallModalContent();
        }
        updateFloatingInstallButton();
    });

    window.addEventListener('appinstalled', () => {
        deferredPrompt = null;
        global.__tpDeferredInstallPrompt = null;
        try { localStorage.setItem(PWA_INSTALLED_KEY, '1'); } catch (e) {}
        closeInstallModal(true);
        updateFloatingInstallButton();
        showToast(pt('installSuccess'), 'success');
    });

    window.addEventListener('online', () => {
        updateOfflineIndicator();
        evaluateGradeStagePrompt();
        autoDownloadStartPageForOffline(false);
    });
    window.addEventListener('offline', () => {
        updateOfflineIndicator();
        const modal = document.getElementById('tp-pwa-install-modal');
        if (modal && getComputedStyle(modal).display !== 'none') {
            closeInstallModal(true);
        }
        evaluateGradeStagePrompt();
    });

    window.addEventListener('languageChanged', () => {
        updateOfflineIndicator();
        updateFloatingInstallButton();
        if (document.getElementById('tp-pwa-install-modal')) {
            renderInstallModalContent();
        }
        evaluateGradeStagePrompt();
    });

    window.addEventListener('tpNotificationPermissionChanged', () => {
        if (document.getElementById('tp-pwa-install-modal')) {
            renderInstallModalContent();
        }
    });

    window.addEventListener('tpEnterMainHome', () => {
        if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
        if (!isStandaloneMode()) {
            let dismissedInSession = false;
            try { dismissedInSession = sessionStorage.getItem('tp_install_dismissed_session') === '1'; } catch (e) {}
            if (!dismissedInSession) openInstallModal();
        } else {
            setTimeout(checkPostAuthInstallPrompt, 120);
        }
    });

    window.addEventListener('tpInstallGateClosed', () => {
        if (pendingSettingsOfflinePrompt && pendingSettingsOfflinePrompt.length) {
            const list = pendingSettingsOfflinePrompt;
            pendingSettingsOfflinePrompt = null;
            if (typeof navigator === 'undefined' || navigator.onLine !== false) {
                setTimeout(() => openBatchOfflinePromptModal(list), 140);
                return;
            }
        }
        if ((window.location.pathname || '').toLowerCase().endsWith('grade.html')) {
            setTimeout(evaluateGradeStagePrompt, 120);
        }
    });

    function hydrateCurrentStage() {
        const ctx = detectCurrentGradeStageContext();
        if (ctx) {
            hydrateOfflineBundleIfNeeded(ctx);
        }
        return ctx;
    }

    function init() {
        registerServiceWorker();
        updateOfflineIndicator();
        updateFloatingInstallButton();
        autoDownloadStartPageForOffline(false);

        const isGradePage = (window.location.pathname || '').toLowerCase().endsWith('grade.html');
        if (isGradePage) {
            hydrateCurrentStage();
        }

        const isOffline = (typeof navigator !== 'undefined' && navigator.onLine === false);
        let dismissedInSession = false;
        try { dismissedInSession = sessionStorage.getItem('tp_install_dismissed_session') === '1'; } catch (e) {}

        if (!isStandaloneMode() && !isOffline && !(isGradePage && dismissedInSession)) {
            openInstallModal();
            try {
                const mq = global.matchMedia && global.matchMedia('(display-mode: standalone)');
                if (mq && typeof mq.addEventListener === 'function') {
                    mq.addEventListener('change', (ev) => {
                        if (ev.matches) closeInstallModal(true);
                    });
                }
            } catch (e) {}
        }

        if (isGradePage) {
            hookHistoryForGradeStageDetection();
            evaluateGradeStagePrompt();
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    global.TPPwaManager = {
        openInstallModal: (force) => openInstallModal(force !== false),
        closeInstallModal,
        checkPostAuthInstallPrompt,
        evaluateGradeStagePrompt,
        hydrateCurrentStage,
        downloadStageOffline,
        downloadBatchOffline,
        promptDownloadForSettings,
        openBatchOfflinePromptModal,
        buildStageContextsFromSettings,
        ensureAppShellCached,
        isAppShellFullyCached,
        removeStageOffline,
        getOfflineStageIndex: readOfflineIndex,
        isVideoAssetOrUrl,
        getVideoOfflineNotice: () => pt('videoOfflineNotice')
    };
})(window);
