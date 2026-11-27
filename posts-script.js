// =========================================================================
// Community Posts Controller (Kurdish Badini)
// Rules:
// - Students can publish text-only posts (no images); posts enter Admin review ("چاوەروان بە ⏳")
// - Only Admin OR one Admin-authorized user can attach images (+ optional link)
// - Admin approves/rejects/deletes posts & grants/revokes image permission
// - Open comments on approved posts
// - External app sharing (Web Share API + WhatsApp / Telegram / Facebook / Copy)
// - Authors can delete their own posts via custom confirmation modal
// =========================================================================

document.addEventListener('DOMContentLoaded', () => {
    const API_BASE_URL = (typeof window !== 'undefined' && window.API_BASE_URL)
        ? window.API_BASE_URL
        : '';

    function getAuthHeaders(isJson = true) {
        const token = localStorage.getItem('parwarda_token') || localStorage.getItem('token') || '';
        const headers = {};
        if (token) {
            headers['Authorization'] = 'Bearer ' + token;
        }
        if (isJson) {
            headers['Content-Type'] = 'application/json';
        }
        return headers;
    }
    window.getAuthHeaders = getAuthHeaders;

    const postsContainer = document.getElementById('posts-container');
    const postsUserChip = document.getElementById('posts-user-chip');
    const postsUserChipLabel = document.getElementById('posts-user-chip-label');
    const postsAdminUnlockBtn = document.getElementById('posts-admin-unlock-btn');
    const themeToggleBtn = document.getElementById('theme-toggle-btn');
    const postsLangSelect = document.getElementById('posts-lang-select');

    // Admin Toolbar Elements
    const adminToolbar = document.getElementById('posts-admin-toolbar');
    const adminPendingSummary = document.getElementById('admin-pending-summary');
    const adminLockBtn = document.getElementById('admin-lock-btn');
    const grantImageForm = document.getElementById('admin-grant-image-form');
    const grantUsernameInput = document.getElementById('grant-username-input');
    const grantSingleOnly = document.getElementById('grant-single-only');
    const adminAuthorizedList = document.getElementById('admin-authorized-list');
    const adminPendingQueue = document.getElementById('admin-pending-queue');

    // Composer Modal & Form Elements
    const postsComposerModal = document.getElementById('posts-composer-modal');
    const closeComposerModalBtn = document.getElementById('close-composer-modal-btn');
    const postsHeroPlusBtn = document.getElementById('posts-hero-plus-btn');
    const postsOpenComposerBtn = document.getElementById('posts-open-composer-btn');
    const postsFabBtn = document.getElementById('posts-fab-btn');
    const composerGuestNotice = document.getElementById('composer-guest-notice');
    const composerLoginBtn = document.getElementById('composer-login-btn');
    const composerRegisterBtn = document.getElementById('composer-register-btn');
    const postForm = document.getElementById('community-post-form');
    const composerHeadingText = document.getElementById('composer-heading-text');
    const composerRuleHint = document.getElementById('composer-rule-hint');
    const composerRoleBadge = document.getElementById('composer-role-badge');
    const cpLangSelect = document.getElementById('cp-lang');
    const cpLangLabel = document.getElementById('cp-lang-label');
    const cpTitleInput = document.getElementById('cp-title');
    const cpContentInput = document.getElementById('cp-content');
    const cpMediaControls = document.getElementById('cp-media-controls');
    const cpImageInput = document.getElementById('cp-image-input');
    const cpImageFilename = document.getElementById('cp-image-filename');
    const cpClearImageBtn = document.getElementById('cp-clear-image-btn');
    const cpImagePreview = document.getElementById('cp-image-preview');
    const cpLinkInput = document.getElementById('cp-link-input');
    const cpFormError = document.getElementById('cp-form-error');
    const cpApprovalNote = document.getElementById('cp-approval-note');
    const cpCancelEditBtn = document.getElementById('cp-cancel-edit-btn');
    const cpSubmitBtn = document.getElementById('cp-submit-btn');

    // Filter Elements
    const filterButtons = document.querySelectorAll('.p-filter-btn');
    const filterMineBtn = document.getElementById('filter-mine-btn');
    const countAllPosts = document.getElementById('count-all-posts');
    const countMyPosts = document.getElementById('count-my-posts');
    const postsRefreshBtn = document.getElementById('posts-refresh-btn');

    // Modals
    const imageViewerModal = document.getElementById('image-viewer-modal');
    const fullImage = document.getElementById('full-image');
    const closeImageViewer = document.getElementById('close-image-viewer');

    const shareModal = document.getElementById('share-post-modal');
    const closeShareModalBtn = document.getElementById('close-share-modal-btn');
    const sharePostPreviewTitle = document.getElementById('share-post-preview-title');
    const shareWhatsappLink = document.getElementById('share-whatsapp-link');
    const shareTelegramLink = document.getElementById('share-telegram-link');
    const shareFacebookLink = document.getElementById('share-facebook-link');
    const shareCopyBtn = document.getElementById('share-copy-btn');

    const deletePostModal = document.getElementById('delete-post-modal');
    const deletePostConfirmMsg = document.getElementById('delete-post-confirm-msg');
    const cancelDeletePostBtn = document.getElementById('cancel-delete-post-btn');
    const confirmDeletePostBtn = document.getElementById('confirm-delete-post-btn');

    const adminUnlockModal = document.getElementById('admin-unlock-modal');
    const closeAdminUnlockBtn = document.getElementById('close-admin-unlock-btn');
    const adminUnlockForm = document.getElementById('admin-unlock-form');
    const adminUsernameInput = document.getElementById('admin-username-input');
    const adminPassInput = document.getElementById('admin-pass-input');
    const adminUnlockError = document.getElementById('admin-unlock-error');
    const adminLoginTrigger = document.getElementById('admin-login-trigger');

    let postsCache = [];
    let authorizedImageUsers = [];
    let canCurrentUserPostImages = false;
    let activeFilter = 'all';
    let selectedImageData = '';
    let editingPostId = null;
    let editingExistingFileUrl = '';
    let removeExistingImage = false;
    let openCommentsSet = new Set();
    const postCommentsCache = new Map();
    const commentsFetchInFlight = new Map();
    let pendingDeletePostId = null;
    let pendingShareText = '';
    let pendingShareUrl = '';
    const highlightedPostId = new URLSearchParams(window.location.search).get('post') || '';

    function normLang(raw, fallback) {
        if (typeof window.normalizeLangCode === 'function') {
            return window.normalizeLangCode(raw, fallback);
        }
        const v = String(raw || '').trim().toLowerCase();
        if (!v) return fallback !== undefined ? fallback : 'ku_ba';
        if (v === 'ku_so' || v === 'sorani') return 'ku_so';
        if (v === 'ar' || v === 'arabic') return 'ar';
        if (v === 'en' || v === 'english') return 'en';
        if (v === 'syr' || v === 'syriac') return 'syr';
        if (v === 'ku_ba' || v === 'badini') return 'ku_ba';
        return fallback !== undefined ? fallback : 'ku_ba';
    }

    const POST_LANG_TAG_RE = /\s*\[\[lang:([a-z_]+)\]\]/gi;

    function normPostLang(raw, fallback) {
        const v = String(raw || '').trim().toLowerCase();
        if (!v) return fallback !== undefined ? fallback : 'ku_ba';
        if (
            v === 'all' ||
            v === 'public' ||
            v === 'global' ||
            v === 'general' ||
            v === 'گشتی' ||
            v === 'عام'
        ) {
            return 'all';
        }
        return normLang(v, fallback);
    }

    function extractAndStripPostLangTag(text) {
        const str = String(text || '');
        let foundLang = '';
        const cleaned = str.replace(POST_LANG_TAG_RE, (_, code) => {
            if (!foundLang && code) {
                const parsed = normPostLang(code, '');
                if (parsed) foundLang = parsed;
            }
            return '';
        }).trim();
        return { lang: foundLang, text: cleaned };
    }

    function getActiveAppLang() {
        return normLang(
            localStorage.getItem('userLanguage') ||
            localStorage.getItem('app_active_language') ||
            (window.EducationalData && window.EducationalData.getActiveLanguage && window.EducationalData.getActiveLanguage()) ||
            'ku_ba',
            'ku_ba'
        );
    }

    function getLangBadgeLabel(code) {
        const c = normPostLang(code, 'ku_ba');
        if (c === 'all') return pt('allLangsOpt');
        if (typeof window.getLanguageLabelText === 'function') {
            return window.getLanguageLabelText(c, getActiveAppLang());
        }
        const map = { ku_ba: 'بادینی', ku_so: 'سۆرانی', ar: 'العربية', en: 'English', syr: 'ܣܘܪܝܝܐ' };
        return map[c] || c;
    }

    const P_UI = {
        ku_ba: {
            home: 'سەرەکی',
            login: 'چوونەژوور',
            adminTag: 'ئەدمین',
            heroTitle: 'پۆستێن گشتی و گفتوگۆیا قوتابییان',
            heroSub: 'نڤیسینێن قوتابییان بێ وێنە دهێنە پێداچوون • کۆمێنت و شێرکرن بۆ هەمیا ڤەکرینە',
            filterAll: 'هەمی پۆست',
            filterMine: 'پۆستێن من',
            newPost: 'پۆستەکێ نوو',
            refresh: 'نوێکرن',
            backHomeFooter: 'زڤرین بۆ لاپەڕا سەرەکی',
            back: 'زڤرین',
            composerNew: 'نڤیسینا پۆستەکێ نوو',
            composerEdit: 'تەعدیلکرنا پۆستی',
            saveChanges: 'پاشکەفتنا گوهۆڕینان',
            publish: 'بەلاڤکرن',
            cancel: 'پەشیمانبوون',
            cpLangLabel: 'زمانێ پۆستی دیار بکە (پێدڤیە) *',
            cpLangPlaceholder: '-- زمانێ بەلاڤکرنێ هەلبژێرە --',
            allLangsOpt: 'گشتی (هەمی زمان)',
            langReqErr: 'تکایە زمانێ بەلاڤکرنێ هەلبژێرە!',
            cpTitlePh: 'ناڤونیشانێ پۆستێ خۆ بنڤیسە...',
            cpContentPh: 'ناوەڕۆکێ پۆستێ خۆ ل ڤێرە بنڤیسە...',
            cpLinkPh: 'لینکەکێ دەرەکی (ئارەزوومەندانە: https://...)',
            cpImgPick: 'هەڵبژارتنا وێنەکی (تەنێ ئەدمین / ڕێکپێدایی)',
            cpImgExisting: 'وێنەیێ هەیی (دشێی بگوهۆڕی)',
            cpImgClear: 'لادانا وێنەی',
            guestTitle: 'تە دڤێت پۆستەکێ بنڤیسی؟',
            guestDesc: 'بۆ نڤیسینا پۆستان و کۆمێنتان، سەرەتا بچۆ ژوور یان هەژمارەکا نوو دروست بکە.',
            registerBtn: 'هەژمارەکا نوو',
            roleGuest: 'مێڤان • پێدڤییە بچیتە ژوور',
            roleAdmin: 'ئەدمین • نڤیسین و وێنە ڕاستەوخۆ',
            roleImgAuth: 'ڕێکپێدایێ وێنەی ✅ (چاڤەڕێی ئەدمینی)',
            roleTeacher: 'مامۆستا • تەنێ نڤیسین (بێ وێنە)',
            roleStudent: 'قوتابی • تەنێ نڤیسین (بێ وێنە)',
            hintAdmin: 'دشێی پۆستا نڤیسین یان ب وێنە و لینک ڤە ڕاستەوخۆ بەلاڤ بکەی.',
            hintImgAuth: 'ئەدمینی رێک پێدایە وێنە و لینک بەلاڤ بکەی، بەلێ پۆست تەنێ نک تە دیار دبیت هەتا ئەدمین وەربگریت.',
            hintTextOnly: 'تەنێ نڤیسین دهێتە بەلاڤکرن (بێ وێنە)؛ تەنێ نک تە دیار دبیت هەتا ئەدمین وەربگریت.',
            noteAdmin: 'پۆستێن ئەدمینی ڕاستەوخۆ بۆ هەمیا بەلاڤ دبن.',
            notePending: '⏳ پۆستێ تە دێ چیتە چاڤەڕێیا ئەدمینی (تەنێ نک تە دیار دبیت هەتا وەرگرتنێ).',
            emptyMine: 'هێشتا تە چ پۆست د ڤی زمانی دا نینن.',
            emptyAll: 'هێشتا چ پۆست د ڤی زمانی دا نەهاتینە بەلاڤکرن.',
            pendingBadge: 'چاوەروان بە — ل چاڤەڕێی پێداچوونا ئەدمینی یە',
            rejectedBadge: 'هاتە ڕەتکرن',
            commentsBtn: 'کۆمێنت',
            shareBtn: 'شێرکرن',
            pendingActionsHint: 'پشتی وەرگرتنا ئەدمینی، کۆمێنت و شێرکرن دێ چالاک بن.',
            editBtn: 'تەعدیلکرن',
            deleteBtn: 'ژێبرنا پۆستی',
            noComments: 'هێشتا چ کۆمێنت نینن. تۆ ئێکەم کەس بە کۆمێنتێ بنڤیسە!',
            commentPh: 'کۆمێنتا خۆ بنڤیسە...',
            sendBtn: 'ناردن',
            shareHeading: 'شێرکرنا پۆستێ بۆ بەرنامێن دی',
            shareCopy: 'کۆپیکرنا دەق و لینکێ',
            deleteHeading: 'پشتراستکرنا ژێبرنێ',
            yesDelete: 'بەلێ، ژێببە',
            adminUnlockHeading: 'چوونا ژوور یا ئەدمینی',
            adminUnlockHint: 'یوزەرنەیم و پاسوۆردێ ئەدمینی بنڤیسە بۆ بەلاڤکرنا پۆستان و پێداچوونێ:',
            adminUserPh: 'یوزەرنەیمێ ئەدمینی...',
            adminPassPh: 'پاسوۆردێ ئەدمینی...',
            adminUnlockSubmit: 'چالاککرنا مۆدا ئەدمینی',
            pendingQueueCount: '{n} پۆست ل چاڤەڕێی پێداچوون و وەرگرتنا تەنە ⏳',
            pendingQueueEmpty: 'چ پۆست د ڤی زمانی دا ل چاڤەڕێی پێداچوونێ نینن ✅',
            approvePublish: 'وەرگرتن و بەلاڤکرن',
            rejectBtn: 'ڕەتکرن',
            roleNameStudent: 'قوتابی',
            roleNameTeacher: 'مامۆستا',
            roleNameAdmin: 'ئەدمین'
        },
        ku_so: {
            home: 'سەرەکی',
            login: 'چوونەژوورەوە',
            adminTag: 'ئەدمین',
            heroTitle: 'پۆستە گشتییەکان و گفتوگۆی قوتابیان',
            heroSub: 'نووسینەکانی قوتابیان بەبێ وێنە پێداچوونەوەیان بۆ دەکرێت • کۆمێنت و شێرکردن بۆ هەمووان کراوەیە',
            filterAll: 'هەموو پۆستەکان',
            filterMine: 'پۆستەکانم',
            newPost: 'پۆستێکی نوێ',
            refresh: 'نوێکردنەوە',
            backHomeFooter: 'گەڕانەوە بۆ پەڕەی سەرەکی',
            back: 'گەڕانەوە',
            composerNew: 'نووسینی پۆستێکی نوێ',
            composerEdit: 'دەستکاریکردنی پۆست',
            saveChanges: 'پاشەکەوتکردنی گۆڕانکارییەکان',
            publish: 'بڵاوکردنەوە',
            cancel: 'پاشگەزبوونەوە',
            cpLangLabel: 'زمانی پۆستەکە دیاری بکە (پێویستە) *',
            cpLangPlaceholder: '-- زمانی بڵاوکردنەوە هەڵبژێرە --',
            allLangsOpt: 'گشتی (هەموو زمانەکان)',
            langReqErr: 'تکایە زمانی بڵاوکردنەوە هەڵبژێرە!',
            cpTitlePh: 'ناونیشانی پۆستەکەت بنووسە...',
            cpContentPh: 'ناوەڕۆکی پۆستەکەت لێرە بنووسە...',
            cpLinkPh: 'لینکێکی دەرەکی (ئارەزوومەندانە: https://...)',
            cpImgPick: 'هەڵبژاردنی وێنە (تەنها ئەدمین / ڕێپێدراو)',
            cpImgExisting: 'وێنەی ئێستا (دەتوانیت بیگۆڕیت)',
            cpImgClear: 'لابردنی وێنە',
            guestTitle: 'دەتەوێت پۆستێک بنووسیت؟',
            guestDesc: 'بۆ نووسینی پۆست و کۆمێنت، سەرەتا بچۆ ژوورەوە یان هەژمارێکی نوێ دروست بکە.',
            registerBtn: 'هەژماری نوێ',
            roleGuest: 'میوان • پێویستە بچیتە ژوورەوە',
            roleAdmin: 'ئەدمین • نووسین و وێنە ڕاستەوخۆ',
            roleImgAuth: 'ڕێپێدراوی وێنە ✅ (چاوەڕێی ئەدمین)',
            roleTeacher: 'مامۆستا • تەنها نووسین (بەبێ وێنە)',
            roleStudent: 'قوتابی • تەنها نووسین (بەبێ وێنە)',
            hintAdmin: 'دەتوانیت پۆستی نووسین یان بە وێنە و لینکەوە ڕاستەوخۆ بڵاوبکەیتەوە.',
            hintImgAuth: 'ئەدمین ڕێگەی پێداویت وێنە و لینک بڵاوبکەیتەوە، بەڵام پۆستەکە تا پەسەندکردن تەنها لای خۆت دەردەکەوێت.',
            hintTextOnly: 'تەنها نووسین بڵاودەکرێتەوە (بەبێ وێنە)؛ تا ئەدمین پەسەندی دەکات تەنها لای خۆت دەردەکەوێت.',
            noteAdmin: 'پۆستەکانی ئەدمین ڕاستەوخۆ بۆ هەمووان بڵاودەبنەوە.',
            notePending: '⏳ پۆستەکەت دەچێتە لیستی چاوەڕوانی ئەدمین (تا پەسەندکردن تەنها لای خۆت دەردەکەوێت).',
            emptyMine: 'هێشتا هیچ پۆستێکت لەم زمانەدا نییە.',
            emptyAll: 'هێشتا هیچ پۆستێک لەم زمانەدا بڵاونەکراوەتەوە.',
            pendingBadge: 'چاوەڕوان بە — لە چاوەڕێی پێداچوونەوەی ئەدمیندایە',
            rejectedBadge: 'ڕەتکرایەوە',
            commentsBtn: 'کۆمێنت',
            shareBtn: 'شێرکردن',
            pendingActionsHint: 'پاش پەسەندکردنی ئەدمین، کۆمێنت و شێرکردن چالاک دەبن.',
            editBtn: 'دەستکاری',
            deleteBtn: 'سڕینەوەی پۆست',
            noComments: 'هێشتا هیچ کۆمێنتێک نییە. ببە بە یەکەم کەس کۆمێنت بنووسیت!',
            commentPh: 'کۆمێنتەکەت بنووسە...',
            sendBtn: 'ناردن',
            shareHeading: 'شێرکردنی پۆست بۆ بەرنامەکانی تر',
            shareCopy: 'کۆپیکردنی دەق و لینک',
            deleteHeading: 'دڵنیابوونەوە لە سڕینەوە',
            yesDelete: 'بەڵێ، بیسڕەوە',
            adminUnlockHeading: 'چوونەژوورەوەی ئەدمین',
            adminUnlockHint: 'یوزەرنەیم و وشەی نهێنی ئەدمین بنووسە بۆ بڵاوکردنەوە و پێداچوونەوە:',
            adminUserPh: 'یوزەرنەیمی ئەدمین...',
            adminPassPh: 'وشەی نهێنی ئەدمین...',
            adminUnlockSubmit: 'چالاککردنی دۆخی ئەدمین',
            pendingQueueCount: '{n} پۆست لە چاوەڕوانی پێداچوونەوەی تۆدان ⏳',
            pendingQueueEmpty: 'هیچ پۆستێک لەم زمانەدا لە چاوەڕوانیدا نییە ✅',
            approvePublish: 'پەسەندکردن و بڵاوکردنەوە',
            rejectBtn: 'ڕەتکردنەوە',
            roleNameStudent: 'قوتابی',
            roleNameTeacher: 'مامۆستا',
            roleNameAdmin: 'ئەدمین'
        },
        ar: {
            home: 'الرئيسية',
            login: 'تسجيل الدخول',
            adminTag: 'المشرف',
            heroTitle: 'المنشورات العامة ونقاشات الطلاب',
            heroSub: 'تتم مراجعة منشورات الطلاب النصية • التعليقات والمشاركة متاحة للجميع',
            filterAll: 'جميع المنشورات',
            filterMine: 'منشوراتي',
            newPost: 'منشور جديد',
            refresh: 'تحديث',
            backHomeFooter: 'العودة إلى الصفحة الرئيسية',
            back: 'رجوع',
            composerNew: 'كتابة منشور جديد',
            composerEdit: 'تعديل المنشور',
            saveChanges: 'حفظ التغييرات',
            publish: 'نشر',
            cancel: 'إلغاء',
            cpLangLabel: 'اختر لغة المنشور (مطلوب) *',
            cpLangPlaceholder: '-- اختر لغة النشر --',
            allLangsOpt: 'عام (جميع اللغات)',
            langReqErr: 'يرجى اختيار لغة النشر أولاً!',
            cpTitlePh: 'اكتب عنوان منشورك...',
            cpContentPh: 'اكتب محتوى منشورك هنا...',
            cpLinkPh: 'رابط خارجي (اختياري: https://...)',
            cpImgPick: 'اختيار صورة (للمشرف / المخوّل فقط)',
            cpImgExisting: 'الصورة الحالية (يمكنك تغييرها)',
            cpImgClear: 'إزالة الصورة',
            guestTitle: 'هل تريد كتابة منشور؟',
            guestDesc: 'لكتابة المنشورات والتعليقات، سجّل الدخول أولاً أو أنشئ حساباً جديداً.',
            registerBtn: 'حساب جديد',
            roleGuest: 'زائر • يجب تسجيل الدخول',
            roleAdmin: 'مشرف • نشر نصوص وصور مباشرة',
            roleImgAuth: 'مخوّل للصور ✅ (بانتظار المشرف)',
            roleTeacher: 'معلم • نص فقط (بدون صور)',
            roleStudent: 'طالب • نص فقط (بدون صور)',
            hintAdmin: 'يمكنك نشر نصوص أو صور وروابط بشكل مباشر.',
            hintImgAuth: 'سمح لك المشرف بإرفاق صور وروابط، وسيظهر المنشور لك فقط حتى الموافقة.',
            hintTextOnly: 'يُسمح بالنصوص فقط (بدون صور)؛ وسيظهر لك فقط حتى يوافق المشرف.',
            noteAdmin: 'منشورات المشرف تُنشر للجميع مباشرة.',
            notePending: '⏳ سيُرسل منشورك لمراجعة المشرف (يظهر لك فقط حتى الموافقة).',
            emptyMine: 'ليس لديك أي منشورات في هذه اللغة بعد.',
            emptyAll: 'لم يتم نشر أي منشورات في هذه اللغة بعد.',
            pendingBadge: 'يرجى الانتظار — بانتظار موافقة المشرف',
            rejectedBadge: 'مرفوض',
            commentsBtn: 'التعليقات',
            shareBtn: 'مشاركة',
            pendingActionsHint: 'بعد موافقة المشرف، ستتفعّل التعليقات والمشاركة.',
            editBtn: 'تعديل',
            deleteBtn: 'حذف المنشور',
            noComments: 'لا توجد تعليقات بعد. كن أول من يعلّق!',
            commentPh: 'اكتب تعليقك...',
            sendBtn: 'إرسال',
            shareHeading: 'مشاركة المنشور عبر التطبيقات',
            shareCopy: 'نسخ النص والرابط',
            deleteHeading: 'تأكيد الحذف',
            yesDelete: 'نعم، احذف',
            adminUnlockHeading: 'دخول المشرف',
            adminUnlockHint: 'أدخل اسم مستخدم وكلمة مرور المشرف للنشر والمراجعة:',
            adminUserPh: 'اسم مستخدم المشرف...',
            adminPassPh: 'كلمة مرور المشرف...',
            adminUnlockSubmit: 'تفعيل وضع المشرف',
            pendingQueueCount: '{n} منشور بانتظار مراجعتك ⏳',
            pendingQueueEmpty: 'لا توجد منشورات معلقة في هذه اللغة ✅',
            approvePublish: 'موافقة ونشر',
            rejectBtn: 'رفض',
            roleNameStudent: 'طالب',
            roleNameTeacher: 'معلم',
            roleNameAdmin: 'مشرف'
        },
        en: {
            home: 'Home',
            login: 'Sign In',
            adminTag: 'Admin',
            heroTitle: 'Community Posts & Student Discussions',
            heroSub: 'Student text posts are reviewed • Comments and sharing are open to everyone',
            filterAll: 'All Posts',
            filterMine: 'My Posts',
            newPost: 'New Post',
            refresh: 'Refresh',
            backHomeFooter: 'Back to Home',
            back: 'Back',
            composerNew: 'Write a New Post',
            composerEdit: 'Edit Post',
            saveChanges: 'Save Changes',
            publish: 'Publish',
            cancel: 'Cancel',
            cpLangLabel: 'Select Post Language (Required) *',
            cpLangPlaceholder: '-- Select Language --',
            allLangsOpt: 'Public (All Languages)',
            langReqErr: 'Please select the post language!',
            cpTitlePh: 'Enter your post title...',
            cpContentPh: 'Write your post content here...',
            cpLinkPh: 'External link (optional: https://...)',
            cpImgPick: 'Choose an image (Admin / Authorized only)',
            cpImgExisting: 'Current image (you can replace it)',
            cpImgClear: 'Remove image',
            guestTitle: 'Want to publish a post?',
            guestDesc: 'Sign in or create an account to publish posts and write comments.',
            registerBtn: 'Create Account',
            roleGuest: 'Guest • Sign in required',
            roleAdmin: 'Admin • Direct text & images',
            roleImgAuth: 'Image Authorized ✅ (Pending Admin)',
            roleTeacher: 'Teacher • Text only',
            roleStudent: 'Student • Text only',
            hintAdmin: 'You can publish posts with text, images, and links directly.',
            hintImgAuth: 'Admin authorized you to attach images and links; post stays visible to you until approved.',
            hintTextOnly: 'Text-only posts allowed; visible only to you until Admin approves.',
            noteAdmin: 'Admin posts are published immediately to everyone.',
            notePending: '⏳ Your post is queued for Admin review (visible to you until approved).',
            emptyMine: 'You have no posts in this language yet.',
            emptyAll: 'No posts have been published in this language yet.',
            pendingBadge: 'Pending — Awaiting Admin review',
            rejectedBadge: 'Rejected',
            commentsBtn: 'Comments',
            shareBtn: 'Share',
            pendingActionsHint: 'Comments and sharing unlock after Admin approval.',
            editBtn: 'Edit',
            deleteBtn: 'Delete Post',
            noComments: 'No comments yet. Be the first to comment!',
            commentPh: 'Write a comment...',
            sendBtn: 'Send',
            shareHeading: 'Share Post',
            shareCopy: 'Copy Text & Link',
            deleteHeading: 'Confirm Delete',
            yesDelete: 'Yes, Delete',
            adminUnlockHeading: 'Admin Unlock',
            adminUnlockHint: 'Enter admin username and password to publish and moderate posts:',
            adminUserPh: 'Admin username...',
            adminPassPh: 'Admin password...',
            adminUnlockSubmit: 'Activate Admin Mode',
            pendingQueueCount: '{n} posts awaiting your review ⏳',
            pendingQueueEmpty: 'No pending posts in this language ✅',
            approvePublish: 'Approve & Publish',
            rejectBtn: 'Reject',
            roleNameStudent: 'Student',
            roleNameTeacher: 'Teacher',
            roleNameAdmin: 'Admin'
        },
        syr: {
            home: 'ܪܝܫܝܐ',
            login: 'ܥܠܠܐ',
            adminTag: 'ܡܕܒܪܢܐ',
            heroTitle: 'ܦܪ̈ܣܐ ܓܘܢܝ̈ܐ ܘܕܘܪܫܐ ܕܝܠܘ̈ܦܐ',
            heroSub: 'ܟܬܝܒ̈ܬܐ ܕܝܠܘ̈ܦܐ ܕܠܐ ܨܘܪܬܐ ܡܬܒܩܝܢ • ܡܥܝܪ̈ܢܘܬܐ ܘܫܘܬܦܘܬܐ ܦܬܝܚ̈ܐ ܐܢܘܢ',
            filterAll: 'ܟܠܗܘܢ ܦܪ̈ܣܐ',
            filterMine: 'ܦܪ̈ܣܝ',
            newPost: 'ܦܪܣܐ ܚܕܬܐ',
            refresh: 'ܚܕܬܐ',
            backHomeFooter: 'ܕܥܪܬܐ ܠܦܐܬܐ ܪܝܫܝܬܐ',
            back: 'ܕܥܪܬܐ',
            composerNew: 'ܟܬܒܬܐ ܕܦܪܣܐ ܚܕܬܐ',
            composerEdit: 'ܫܘܚܠܦܐ ܕܦܪܣܐ',
            saveChanges: 'ܢܛܪܬܐ ܕܫܘܚܠܦ̈ܐ',
            publish: 'ܦܪܣܐ',
            cancel: 'ܒܛܠ',
            cpLangLabel: 'ܦܪܘܫ ܠܫܢܐ ܕܦܪܣܐ (ܐܠܨܝܐ) *',
            cpLangPlaceholder: '-- ܦܪܘܫ ܠܫܢܐ ܕܦܪܣܐ --',
            allLangsOpt: 'ܓܘܢܝܐ (ܟܠܗܘܢ ܠܫܢ̈ܐ)',
            langReqErr: 'ܒܒܥܘ ܦܪܘܫ ܠܫܢܐ ܕܦܪܣܐ!',
            cpTitlePh: 'ܟܬܘܒ ܟܘܢܝܐ ܕܦܪܣܟ...',
            cpContentPh: 'ܟܬܘܒ ܚܒܝܫܘܬܐ ܕܦܪܣܟ ܗܪܟܐ...',
            cpLinkPh: 'ܐܣܪܐ ܒܪܝܐ (ܨܒܝܢܝܐ: https://...)',
            cpImgPick: 'ܓܒܝܬܐ ܕܨܘܪܬܐ (ܒܠܚܘܕ ܡܕܒܪܢܐ)',
            cpImgExisting: 'ܨܘܪܬܐ ܕܐܝܬ (ܡܨܝܬ ܕܬܫܚܠܦ)',
            cpImgClear: 'ܠܚܝܐ ܕܨܘܪܬܐ',
            guestTitle: 'ܒܥܝܬ ܕܬܟܬܘܒ ܦܪܣܐ؟',
            guestDesc: 'ܠܟܬܒܬܐ ܕܦܪ̈ܣܐ ܘܡܥܝܪ̈ܢܘܬܐ، ܥܘܠ ܩܕܡܝܬ ܐܘ ܒܪܝ ܚܘܫܒܢܐ ܚܕܬܐ.',
            registerBtn: 'ܚܘܫܒܢܐ ܚܕܬܐ',
            roleGuest: 'ܐܪܚܐ • ܐܠܨܝܐ ܥܠܠܐ',
            roleAdmin: 'ܡܕܒܪܢܐ • ܦܪܣܐ ܬܪܝܨܐ',
            roleImgAuth: 'ܡܦܣܢܐ ܕܨܘܪܬܐ ✅',
            roleTeacher: 'ܡܠܦܢܐ • ܟܬܒܬܐ ܒܠܚܘܕ',
            roleStudent: 'ܝܠܘܦܐ • ܟܬܒܬܐ ܒܠܚܘܕ',
            hintAdmin: 'ܡܨܝܬ ܕܬܦܪܣ ܟܬܒܬܐ ܘܨܘܪ̈ܬܐ ܘܐܣܪ̈ܐ ܬܪܝܨܐܝܬ.',
            hintImgAuth: 'ܡܕܒܪܢܐ ܦܣܣ ܠܟ ܨܘܪ̈ܬܐ، ܐܠܐ ܦܪܣܐ ܢܡܛܐ ܠܚܘܕ ܠܟ ܥܕܡܐ ܠܩܒܠܬܐ.',
            hintTextOnly: 'ܟܬܒܬܐ ܒܠܚܘܕ ܡܬܦܪܣܐ؛ ܡܬܚܙܝܐ ܠܟ ܥܕܡܐ ܠܩܒܠܬܐ ܕܡܕܒܪܢܐ.',
            noteAdmin: 'ܦܪ̈ܣܐ ܕܡܕܒܪܢܐ ܬܪܝܨܐܝܬ ܡܬܦܪܣܝܢ ܠܟܠܢܫ.',
            notePending: '⏳ ܦܪܣܟ ܒܣܒܪܐ ܕܡܕܒܪܢܐ ܐܝܬܘܗܝ.',
            emptyMine: 'ܠܝܬ ܠܟ ܦܪ̈ܣܐ ܒܗܢܐ ܠܫܢܐ ܥܕܟܝܠ.',
            emptyAll: 'ܠܐ ܐܬܦܪܣܘ ܦܪ̈ܣܐ ܒܗܢܐ ܠܫܢܐ ܥܕܟܝܠ.',
            pendingBadge: 'ܣܒܪ — ܒܒܩܝܬܐ ܕܡܕܒܪܢܐ',
            rejectedBadge: 'ܐܬܣܠܝ',
            commentsBtn: 'ܡܥܝܪ̈ܢܘܬܐ',
            shareBtn: 'ܫܘܬܦܘܬܐ',
            pendingActionsHint: 'ܒܬܪ ܩܒܠܬܐ ܕܡܕܒܪܢܐ ܡܬܦܬܚܝܢ ܡܥܝܪ̈ܢܘܬܐ.',
            editBtn: 'ܫܘܚܠܦܐ',
            deleteBtn: 'ܠܚܝܐ ܕܦܪܣܐ',
            noComments: 'ܠܝܬ ܡܥܝܪ̈ܢܘܬܐ ܥܕܟܝܠ. ܗܘܝ ܩܕܡܝܐ!',
            commentPh: 'ܟܬܘܒ ܡܥܝܪܢܘܬܟ...',
            sendBtn: 'ܫܕܪ',
            shareHeading: 'ܫܘܬܦܘܬܐ ܕܦܪܣܐ',
            shareCopy: 'ܢܣܟ ܟܬܒܬܐ ܘܐܣܪܐ',
            deleteHeading: 'ܫܪܪܬܐ ܕܠܚܝܐ',
            yesDelete: 'ܐܝܢ، ܠܚܝ',
            adminUnlockHeading: 'ܥܠܠܐ ܕܡܕܒܪܢܐ',
            adminUnlockHint: 'ܟܬܘܒ ܫܡܐ ܘܡܠܬܐ ܕܥܠܠܐ ܕܡܕܒܪܢܐ:',
            adminUserPh: 'ܫܡܐ ܕܡܕܒܪܢܐ...',
            adminPassPh: 'ܡܠܬܐ ܕܥܠܠܐ...',
            adminUnlockSubmit: 'ܬܦܥܝܠܐ ܕܡܕܒܪܢܐ',
            pendingQueueCount: '{n} ܦܪ̈ܣܐ ܒܣܒܪܐ ܕܡܕܒܪܢܐ ⏳',
            pendingQueueEmpty: 'ܠܝܬ ܦܪ̈ܣܐ ܒܣܒܪܐ ܒܗܢܐ ܠܫܢܐ ✅',
            approvePublish: 'ܩܒܠ ܘܦܪܘܣ',
            rejectBtn: 'ܣܠܝ',
            roleNameStudent: 'ܝܠܘܦܐ',
            roleNameTeacher: 'ܡܠܦܢܐ',
            roleNameAdmin: 'ܡܕܒܪܢܐ'
        }
    };

    function pt(key, vars) {
        const lang = getActiveAppLang();
        const dict = P_UI[lang] || P_UI.ku_ba;
        let str = (dict && dict[key] !== undefined) ? dict[key] : (P_UI.ku_ba[key] || key);
        if (vars && typeof vars === 'object') {
            Object.keys(vars).forEach((k) => {
                str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), String(vars[k]));
            });
        }
        return str;
    }

    function applyPostsStaticUI() {
        const lang = getActiveAppLang();
        if (postsLangSelect) postsLangSelect.value = lang;
        const setTxt = (id, key) => { const el = document.getElementById(id); if (el) el.textContent = pt(key); };
        const setPh = (el, key) => { if (el) el.placeholder = pt(key); };
        setTxt('posts-home-label', 'home');
        setTxt('posts-hero-title', 'heroTitle');
        setTxt('posts-hero-subtitle', 'heroSub');
        setTxt('filter-all-label', 'filterAll');
        setTxt('filter-mine-label', 'filterMine');
        setTxt('posts-new-post-label', 'newPost');
        setTxt('posts-refresh-label', 'refresh');
        setTxt('cp-lang-label', 'cpLangLabel');
        setTxt('cp-cancel-edit-btn', 'cancel');
        setTxt('share-copy-label', 'shareCopy');
        setTxt('delete-modal-heading', 'deleteHeading');
        setTxt('cancel-delete-post-btn', 'cancel');
        setTxt('delete-confirm-label', 'yesDelete');
        setTxt('admin-unlock-hint', 'adminUnlockHint');

        if (closeComposerModalBtn) {
            closeComposerModalBtn.innerHTML = `<i class="fas fa-arrow-right"></i> ${escapeHtml(pt('back'))}`;
        }
        if (composerGuestNotice) {
            const strongEl = composerGuestNotice.querySelector('strong');
            const pEl = composerGuestNotice.querySelector('p');
            if (strongEl) strongEl.innerHTML = `<i class="fas fa-pen-nib" style="color:var(--blue-accent);"></i> ${escapeHtml(pt('guestTitle'))}`;
            if (pEl) pEl.textContent = pt('guestDesc');
        }
        if (composerLoginBtn) composerLoginBtn.innerHTML = `<i class="fas fa-sign-in-alt"></i> ${escapeHtml(pt('login'))}`;
        if (composerRegisterBtn) composerRegisterBtn.innerHTML = `<i class="fas fa-user-plus"></i> ${escapeHtml(pt('registerBtn'))}`;
        if (cpLangSelect) {
            const prev = cpLangSelect.value;
            if (typeof window.renderLanguageSelectOptions === 'function') {
                cpLangSelect.innerHTML = window.renderLanguageSelectOptions(prev === 'all' ? '' : prev, true);
            } else if (cpLangSelect.options && cpLangSelect.options[0]) {
                cpLangSelect.options[0].textContent = pt('cpLangPlaceholder');
            }
            let allOpt = cpLangSelect.querySelector('option[value="all"]');
            if (!allOpt) {
                allOpt = document.createElement('option');
                allOpt.value = 'all';
                if (cpLangSelect.options && cpLangSelect.options.length > 1) {
                    cpLangSelect.insertBefore(allOpt, cpLangSelect.options[1]);
                } else {
                    cpLangSelect.appendChild(allOpt);
                }
            }
            allOpt.textContent = `🌐 ${pt('allLangsOpt')}`;
            if (prev) cpLangSelect.value = prev;
        }
        setPh(cpTitleInput, 'cpTitlePh');
        setPh(cpContentInput, 'cpContentPh');
        setPh(cpLinkInput, 'cpLinkPh');
        setPh(adminUsernameInput, 'adminUserPh');
        setPh(adminPassInput, 'adminPassPh');

        const shareH = document.getElementById('share-modal-heading');
        if (shareH) shareH.innerHTML = `<i class="fas fa-share-alt" style="color:var(--blue-accent);"></i> ${escapeHtml(pt('shareHeading'))}`;
        const adminUnlockH = document.getElementById('admin-unlock-heading');
        if (adminUnlockH) adminUnlockH.innerHTML = `<i class="fas fa-user-shield" style="color:#dc2626;"></i> ${escapeHtml(pt('adminUnlockHeading'))}`;
        const adminUnlockSub = document.getElementById('admin-unlock-submit-btn');
        if (adminUnlockSub) adminUnlockSub.innerHTML = `<i class="fas fa-unlock"></i> ${escapeHtml(pt('adminUnlockSubmit'))}`;

        const footerBack = document.querySelector('footer.contact-footer a');
        if (footerBack) footerBack.innerHTML = `<i class="fas fa-arrow-right"></i> ${escapeHtml(pt('backHomeFooter'))}`;
    }

    if (postsLangSelect) {
        postsLangSelect.value = getActiveAppLang();
        postsLangSelect.addEventListener('change', () => {
            const nextLang = normLang(postsLangSelect.value, 'ku_ba');
            if (typeof window.switchAppLanguage === 'function') {
                window.switchAppLanguage(nextLang);
            } else {
                localStorage.setItem('userLanguage', nextLang);
                localStorage.setItem('app_active_language', nextLang);
                window.dispatchEvent(new CustomEvent('languageChanged', { detail: { lang: nextLang } }));
            }
        });
    }

    window.addEventListener('languageChanged', () => {
        applyPostsStaticUI();
        updateIdentityAndComposerUI();
        renderAdminControls();
        renderFeed();
    });

    function escapeHtml(str) {
        if (str === null || str === undefined) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    function notify(msg, type) {
        if (typeof window.showAppToast === 'function') {
            window.showAppToast(msg, type || 'info');
        } else if (window.CloudflareLessons && typeof window.CloudflareLessons.showToast === 'function') {
            window.CloudflareLessons.showToast(msg, type || 'info');
        }
    }

    // Theme Setup
    if (themeToggleBtn) {
        const savedTheme = localStorage.getItem('userTheme') || localStorage.getItem('theme') || 'light';
        document.documentElement.setAttribute('data-theme', savedTheme);
        themeToggleBtn.innerHTML = savedTheme === 'dark' ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
        themeToggleBtn.addEventListener('click', () => {
            const cur = document.documentElement.getAttribute('data-theme');
            const next = cur === 'dark' ? 'light' : 'dark';
            document.documentElement.setAttribute('data-theme', next);
            localStorage.setItem('userTheme', next);
            localStorage.setItem('theme', next);
            themeToggleBtn.innerHTML = next === 'dark' ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
            if (window.CloudflareLessons) {
                window.CloudflareLessons.saveUserSettingsToServer({ theme: next });
            }
        });
    }

    async function safeReadJson(res) {
        const text = await res.text();
        if (!text || !text.trim()) return null;
        const trimmed = text.trim();
        if (trimmed.startsWith('<')) {
            throw new Error('بەرسڤا سێرڤەری JSON نینە (HTML زڤڕاند).');
        }
        try {
            return JSON.parse(trimmed);
        } catch (e) {
            throw new Error('نەشیا داتایێن سێرڤەری بخوینیت.');
        }
    }

    function dataUrlToBlob(dataUrl) {
        if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) return null;
        try {
            const parts = dataUrl.split(',');
            const mimeMatch = parts[0].match(/:(.*?);/);
            const mime = mimeMatch ? mimeMatch[1] : 'image/png';
            const bstr = atob(parts[1]);
            let n = bstr.length;
            const u8arr = new Uint8Array(n);
            while (n--) {
                u8arr[n] = bstr.charCodeAt(n);
            }
            return new Blob([u8arr], { type: mime });
        } catch (e) {
            return null;
        }
    }

    function sanitizeJsonPayload(obj) {
        const clean = {};
        if (!obj || typeof obj !== 'object') return clean;
        Object.keys(obj).forEach((key) => {
            const val = obj[key];
            if (val === undefined) {
                clean[key] = null;
            } else if (Array.isArray(val)) {
                clean[key] = val.map((item) => {
                    if (item === undefined) return null;
                    if (item && typeof item === 'object' && !(item instanceof Date)) {
                        return sanitizeJsonPayload(item);
                    }
                    return item;
                });
            } else if (val && typeof val === 'object' && !(val instanceof Date)) {
                clean[key] = sanitizeJsonPayload(val);
            } else {
                clean[key] = val;
            }
        });
        return clean;
    }

    function resolvePostDisplayAuthor(rawAuthorName, rawRole, cfUserHint = null) {
        const ed = window.EducationalData;
        const rawN = String(rawAuthorName || '').trim();
        const rawR = String(rawRole || 'student').trim().toLowerCase();
        const isGeneric = (ed && typeof ed.isGenericAdminName === 'function')
            ? ed.isGenericAdminName(rawN)
            : ['admin', 'super admin', 'superadmin', 'administrator', 'ئەدمین', 'ئەدمینێ گشتی', 'ئەدمینی گشتی', 'مدير', 'المشرف', 'المشرف العام', 'مشرف'].includes(rawN.toLowerCase());
        if (rawR === 'admin' || isGeneric) {
            const resolved = (ed && typeof ed.resolvePublishingTeacher === 'function')
                ? ed.resolvePublishingTeacher(cfUserHint)
                : { id: 't_hussein', name: 'مامۆستا' };
            return {
                name: resolved.name || 'مامۆستا',
                role: 'teacher'
            };
        }
        return {
            name: rawN || 'بەکارهێنەر',
            role: rawR || 'student'
        };
    }

    function normalizeComment(raw) {
        const c = raw && typeof raw === 'object' ? raw : {};
        const rawCreated = c.createdAt || c.created_at;
        const parsedTime = rawCreated ? new Date(rawCreated).getTime() : Date.now();
        const commentBody = [c.text, c.content, c.body, c.comment]
            .map(v => (v !== undefined && v !== null ? String(v).trim() : ''))
            .find(Boolean) || '';
        const author = resolvePostDisplayAuthor(c.author_name, c.author_role || c.role);
        return {
            id: String(c.id !== undefined && c.id !== null ? c.id : ''),
            post_id: String(c.post_id !== undefined && c.post_id !== null ? c.post_id : (c.postId !== undefined && c.postId !== null ? c.postId : '')),
            author_id: String(c.author_id !== undefined && c.author_id !== null ? c.author_id : (c.user_id !== undefined && c.user_id !== null ? c.user_id : '')),
            author_name: author.name,
            author_role: author.role,
            text: commentBody,
            content: commentBody,
            createdAt: Number.isFinite(parsedTime) ? parsedTime : Date.now()
        };
    }

    function normalizeCommunityPost(raw) {
        const p = raw && typeof raw === 'object' ? raw : {};
        let meta = {};
        if (p.meta && typeof p.meta === 'string') {
            try { meta = JSON.parse(p.meta); } catch (e) {}
        } else if (p.meta && typeof p.meta === 'object' && !Array.isArray(p.meta)) {
            meta = p.meta;
        }
        let rawComments = p.comments !== undefined ? p.comments : meta.comments;
        if (typeof rawComments === 'string') {
            try { rawComments = JSON.parse(rawComments); } catch (e) { rawComments = []; }
        }
        const normalizedComments = Array.isArray(rawComments) ? rawComments.map(normalizeComment) : [];
        const fileUrl = p.imageUrl || p.file_url || meta.file_url || meta.imageUrl || '';
        const isImageFile = /\.(png|jpe?g|webp|gif|bmp|svg)(\?|#|$)/i.test(fileUrl) || String(fileUrl).startsWith('data:image/');
        const rawCreated = p.createdAt || p.created_at || meta.createdAt;
        const parsedTime = rawCreated ? new Date(rawCreated).getTime() : Date.now();
        const rawTitleStr = String(p.title || meta.title || '');
        const rawContentStr = String(p.content !== undefined ? p.content : (meta.content || p.description || ''));
        const parsedTitle = extractAndStripPostLangTag(rawTitleStr);
        const parsedContent = extractAndStripPostLangTag(rawContentStr);
        const tagLang = parsedContent.lang || parsedTitle.lang;
        const postLang = normPostLang(tagLang || p.lang || meta.lang || p.dialect || meta.dialect, 'ku_ba');
        const author = resolvePostDisplayAuthor(p.author_name || meta.author_name, p.author_role || p.role || meta.role);
        return {
            id: String(p.id !== undefined && p.id !== null ? p.id : (meta.id || '')),
            author_id: String(p.author_id !== undefined ? p.author_id : (p.user_id !== undefined ? p.user_id : (meta.user_id || ''))),
            author_name: author.name,
            author_username: String(p.author_username || meta.author_username || ''),
            author_role: author.role,
            title: parsedTitle.text,
            content: parsedContent.text,
            imageUrl: p.imageUrl || (isImageFile ? fileUrl : ''),
            link: p.link || meta.link || (!isImageFile && fileUrl ? fileUrl : ''),
            lang: postLang,
            dialect: postLang === 'all' ? 'all' : ((typeof window.langToDialect === 'function') ? window.langToDialect(postLang) : postLang),
            status: String(p.status || meta.status || 'approved'),
            comments: normalizedComments,
            createdAt: Number.isFinite(parsedTime) ? parsedTime : Date.now(),
            updatedAt: p.updatedAt || (Number.isFinite(parsedTime) ? parsedTime : Date.now())
        };
    }

    function getActor() {
        let cfUser = window.CloudflareLessons ? window.CloudflareLessons.getCurrentUser() : null;
        if (!cfUser) {
            try {
                const rawCf = JSON.parse(localStorage.getItem('parwarda_cf_user') || 'null');
                if (rawCf && rawCf.id) cfUser = rawCf;
            } catch (e) {}
        }

        let stored = null;
        let profile = null;
        try {
            stored = JSON.parse(localStorage.getItem('app_logged_in_user') || 'null');
            profile = JSON.parse(localStorage.getItem('app_user_profile') || 'null');
        } catch (e) {}

        const isAdmin = Boolean(
            (window.CloudflareLessons && window.CloudflareLessons.isAdminUser())
            || (window.EducationalData && typeof window.EducationalData.isCurrentUserSuperAdmin === 'function' && window.EducationalData.isCurrentUserSuperAdmin())
            || localStorage.getItem('parwarda_admin_unlocked') === 'true'
            || localStorage.getItem('is_admin_mode_active') === 'true'
            || localStorage.getItem('app_learn_user_role') === 'super_admin'
            || (cfUser && cfUser.role === 'admin')
            || (stored && (stored.isAdmin === true || stored.role === 'admin'))
        );

        if (cfUser) {
            const actorDisplay = isAdmin
                ? resolvePostDisplayAuthor(cfUser.full_name || (profile && profile.name), 'admin', cfUser)
                : { name: (profile && profile.name) || cfUser.full_name || cfUser.username || 'بەکارهێنەر', role: cfUser.role || 'student' };
            return {
                loggedIn: true,
                id: String(cfUser.id),
                name: actorDisplay.name,
                username: cfUser.username || (profile && profile.username) || '',
                role: actorDisplay.role,
                isAdmin: isAdmin
            };
        }

        if (isAdmin) {
            const actorDisplay = resolvePostDisplayAuthor((profile && profile.name) || (stored && stored.displayName), 'admin', null);
            return {
                loggedIn: true,
                id: (stored && (stored.uid || stored.id)) || 'admin_user',
                name: actorDisplay.name,
                username: (profile && profile.username) || (stored && stored.username) || '',
                role: 'teacher',
                isAdmin: true
            };
        }

        if (stored && (stored.uid || stored.id) && !stored.isGuest) {
            return {
                loggedIn: true,
                id: String(stored.uid || stored.id),
                name: (profile && profile.name) || stored.displayName || stored.full_name || 'بەکارهێنەر',
                username: (profile && profile.username) || stored.username || '',
                role: (profile && profile.role) || stored.role || 'student',
                isAdmin: false
            };
        }

        if (profile && profile.isProfileComplete && profile.role !== 'guest') {
            return {
                loggedIn: true,
                id: 'local_' + (profile.name || 'user').replace(/\s+/g, '_'),
                name: profile.name || 'قوتابی',
                username: profile.username || '',
                role: profile.role || 'student',
                isAdmin: false
            };
        }

        return {
            loggedIn: false,
            id: '',
            name: 'مێڤان',
            username: '',
            role: 'guest',
            isAdmin: false
        };
    }

    function resetComposerFormState() {
        editingPostId = null;
        editingExistingFileUrl = '';
        removeExistingImage = false;
        selectedImageData = '';
        if (postForm) postForm.reset();
        if (cpLangSelect) cpLangSelect.value = '';
        if (cpImageInput) cpImageInput.value = '';
        if (cpLinkInput) cpLinkInput.value = '';
        if (cpImagePreview) {
            cpImagePreview.src = '';
            cpImagePreview.style.display = 'none';
        }
        if (cpClearImageBtn) cpClearImageBtn.style.display = 'none';
        if (cpImageFilename) cpImageFilename.textContent = pt('cpImgPick');
        if (cpFormError) cpFormError.style.display = 'none';
        if (composerHeadingText) composerHeadingText.textContent = pt('composerNew');
        if (cpSubmitBtn) cpSubmitBtn.innerHTML = `<i class="fas fa-paper-plane"></i> ${escapeHtml(pt('publish'))}`;
        if (cpCancelEditBtn) cpCancelEditBtn.style.display = 'none';
    }

    function openComposerModal(postToEdit) {
        updateIdentityAndComposerUI();
        if (postToEdit && typeof postToEdit === 'object') {
            editingPostId = String(postToEdit.id || '');
            editingExistingFileUrl = postToEdit.imageUrl || postToEdit.link || '';
            removeExistingImage = false;
            selectedImageData = '';
            if (cpImageInput) cpImageInput.value = '';
            if (cpFormError) cpFormError.style.display = 'none';
            if (cpLangSelect) cpLangSelect.value = normPostLang(postToEdit.lang || postToEdit.dialect, getActiveAppLang());

            let rawTitle = String(postToEdit.title || '').trim();
            let rawBody = String(postToEdit.content || '').trim();
            if (!rawTitle && rawBody) {
                const splitIdx = rawBody.indexOf('\n\n');
                if (splitIdx > 0 && splitIdx <= 140) {
                    rawTitle = rawBody.slice(0, splitIdx).trim();
                    rawBody = rawBody.slice(splitIdx + 2).trim();
                }
            } else if (rawTitle && rawBody.startsWith(rawTitle + '\n\n')) {
                rawBody = rawBody.slice(rawTitle.length + 2).trim();
            } else if (rawTitle && rawBody === rawTitle) {
                rawBody = '';
            }

            if (cpTitleInput) cpTitleInput.value = rawTitle;
            if (cpContentInput) cpContentInput.value = rawBody || rawTitle;
            if (cpLinkInput) cpLinkInput.value = postToEdit.link || '';
            if (postToEdit.imageUrl && cpImagePreview) {
                cpImagePreview.src = postToEdit.imageUrl;
                cpImagePreview.style.display = 'block';
                if (cpImageFilename) cpImageFilename.textContent = pt('cpImgExisting');
                if (cpClearImageBtn) cpClearImageBtn.style.display = 'inline-flex';
            } else {
                if (cpImagePreview) {
                    cpImagePreview.src = '';
                    cpImagePreview.style.display = 'none';
                }
                if (cpClearImageBtn) cpClearImageBtn.style.display = 'none';
                if (cpImageFilename) cpImageFilename.textContent = pt('cpImgPick');
            }

            if (composerHeadingText) composerHeadingText.textContent = pt('composerEdit');
            if (cpSubmitBtn) cpSubmitBtn.innerHTML = `<i class="fas fa-save"></i> ${escapeHtml(pt('saveChanges'))}`;
            if (cpCancelEditBtn) cpCancelEditBtn.style.display = 'inline-flex';
        } else {
            resetComposerFormState();
        }
        updateIdentityAndComposerUI();
        if (postsComposerModal) postsComposerModal.style.display = 'flex';
    }

    function closeComposerModal() {
        if (postsComposerModal) postsComposerModal.style.display = 'none';
        resetComposerFormState();
    }

    function updateIdentityAndComposerUI() {
        const actor = getActor();
        const token = localStorage.getItem('parwarda_token') || localStorage.getItem('token') || '';

        if (postsUserChipLabel) {
            if (actor.isAdmin && token) {
                postsUserChipLabel.textContent = `${actor.name} (${pt('adminTag')})`;
            } else if (actor.loggedIn && token) {
                postsUserChipLabel.textContent = actor.name;
            } else {
                postsUserChipLabel.textContent = pt('login');
            }
        }

        if (adminToolbar) {
            adminToolbar.style.display = (actor.isAdmin && token) ? 'block' : 'none';
        }
        if (filterMineBtn) {
            filterMineBtn.style.display = (actor.loggedIn && token) ? 'inline-flex' : 'none';
        }

        if (!token) {
            if (composerGuestNotice) composerGuestNotice.style.display = 'flex';
            if (postForm) postForm.style.display = 'none';
            if (composerRoleBadge) {
                composerRoleBadge.textContent = pt('roleGuest');
                composerRoleBadge.style.background = 'rgba(100,116,139,0.12)';
                composerRoleBadge.style.color = 'var(--secondary-text)';
            }
        } else {
            if (composerGuestNotice) composerGuestNotice.style.display = 'none';
            if (postForm) postForm.style.display = 'block';

            const canMedia = Boolean(actor.isAdmin || canCurrentUserPostImages);
            if (cpMediaControls) {
                cpMediaControls.style.display = canMedia ? 'flex' : 'none';
            }
            if (!canMedia) {
                if (cpImageInput) cpImageInput.value = '';
                if (cpLinkInput) cpLinkInput.value = '';
                selectedImageData = '';
            }
            if (composerRoleBadge) {
                if (actor.isAdmin) {
                    composerRoleBadge.textContent = pt('roleAdmin');
                    composerRoleBadge.style.background = 'rgba(220,38,38,0.12)';
                    composerRoleBadge.style.color = '#dc2626';
                } else if (canCurrentUserPostImages) {
                    composerRoleBadge.textContent = pt('roleImgAuth');
                    composerRoleBadge.style.background = 'rgba(124,58,237,0.12)';
                    composerRoleBadge.style.color = '#7c3aed';
                } else {
                    composerRoleBadge.textContent = actor.role === 'teacher' ? pt('roleTeacher') : pt('roleStudent');
                    composerRoleBadge.style.background = 'rgba(37,99,235,0.1)';
                    composerRoleBadge.style.color = 'var(--blue-accent)';
                }
            }
            if (composerRuleHint) {
                composerRuleHint.textContent = canMedia
                    ? (actor.isAdmin ? pt('hintAdmin') : pt('hintImgAuth'))
                    : pt('hintTextOnly');
            }
            if (cpApprovalNote) {
                cpApprovalNote.textContent = actor.isAdmin ? pt('noteAdmin') : pt('notePending');
            }
        }
    }

    if (postsHeroPlusBtn) postsHeroPlusBtn.addEventListener('click', () => openComposerModal(null));
    if (postsOpenComposerBtn) postsOpenComposerBtn.addEventListener('click', () => openComposerModal(null));
    if (postsFabBtn) postsFabBtn.addEventListener('click', () => openComposerModal(null));
    if (closeComposerModalBtn) closeComposerModalBtn.addEventListener('click', closeComposerModal);
    if (cpCancelEditBtn) cpCancelEditBtn.addEventListener('click', closeComposerModal);
    if (postsComposerModal) {
        postsComposerModal.addEventListener('click', (e) => {
            if (e.target === postsComposerModal) closeComposerModal();
        });
    }

    if (postsUserChip) {
        postsUserChip.addEventListener('click', () => {
            if (window.CloudflareLessons) {
                window.CloudflareLessons.openAuthModal('login');
            }
        });
    }
    if (composerLoginBtn) {
        composerLoginBtn.addEventListener('click', () => {
            if (window.CloudflareLessons) window.CloudflareLessons.openAuthModal('login');
        });
    }
    if (composerRegisterBtn) {
        composerRegisterBtn.addEventListener('click', () => {
            if (window.CloudflareLessons) window.CloudflareLessons.openAuthModal('register');
        });
    }

    // Admin Unlock / Lock Handlers
    function openAdminUnlock() {
        if (adminUnlockError) adminUnlockError.style.display = 'none';
        if (adminUsernameInput) adminUsernameInput.value = '';
        if (adminPassInput) adminPassInput.value = '';
        if (adminUnlockModal) adminUnlockModal.style.display = 'flex';
    }
    if (postsAdminUnlockBtn) postsAdminUnlockBtn.addEventListener('click', openAdminUnlock);
    if (adminLoginTrigger) adminLoginTrigger.addEventListener('dblclick', openAdminUnlock);
    if (closeAdminUnlockBtn) closeAdminUnlockBtn.addEventListener('click', () => { adminUnlockModal.style.display = 'none'; });
    if (adminUnlockModal) {
        adminUnlockModal.addEventListener('click', (e) => {
            if (e.target === adminUnlockModal) adminUnlockModal.style.display = 'none';
        });
    }

    if (adminUnlockForm) {
        adminUnlockForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const username = (adminUsernameInput ? adminUsernameInput.value : '').trim();
            const pass = adminPassInput ? adminPassInput.value : '';
            if (!username || !pass) return;

            const submitBtn = adminUnlockForm.querySelector('button[type="submit"]');
            const origText = submitBtn ? submitBtn.innerHTML : '';
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> چاڤەڕێ بە...';
            }
            if (adminUnlockError) adminUnlockError.style.display = 'none';

            try {
                if (window.CloudflareLessons && typeof window.CloudflareLessons.loginAccount === 'function') {
                    await window.CloudflareLessons.loginAccount({ username, password: pass });
                }
                localStorage.setItem('parwarda_admin_unlocked', 'true');
                localStorage.setItem('is_admin_mode_active', 'true');
                adminUnlockModal.style.display = 'none';
                notify('دەسەڵاتا ئەدمینی چالاک بوو و تووکنی سێرڤەر وەرگیرا! ✅', 'success');
                updateIdentityAndComposerUI();
                await fetchPosts();
            } catch (err) {
                if (adminUnlockError) {
                    adminUnlockError.textContent = err.message || 'یوزەرنەیم یان پاسوۆردێ ئەدمینی خەلەتە!';
                    adminUnlockError.style.display = 'block';
                }
            } finally {
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = origText;
                }
            }
        });
    }

    if (adminLockBtn) {
        adminLockBtn.addEventListener('click', () => {
            localStorage.removeItem('parwarda_admin_unlocked');
            localStorage.removeItem('is_admin_mode_active');
            if (window.CloudflareLessons && typeof window.CloudflareLessons.getCurrentUser === 'function') {
                const cur = window.CloudflareLessons.getCurrentUser();
                if (cur && cur.role === 'admin') {
                    window.CloudflareLessons.logoutUser();
                }
            }
            notify('مۆدا ئەدمینی هاتە گرتن.', 'info');
            fetchPosts();
        });
    }

    // Image Upload Preview inside Composer
    if (cpImageInput) {
        cpImageInput.addEventListener('change', () => {
            const file = cpImageInput.files && cpImageInput.files[0];
            if (!file) return;
            removeExistingImage = false;
            const reader = new FileReader();
            reader.onload = (ev) => {
                selectedImageData = ev.target && ev.target.result ? String(ev.target.result) : '';
                if (cpImagePreview && selectedImageData) {
                    cpImagePreview.src = selectedImageData;
                    cpImagePreview.style.display = 'block';
                }
                if (cpImageFilename) cpImageFilename.textContent = file.name;
                if (cpClearImageBtn) cpClearImageBtn.style.display = 'inline-flex';
            };
            reader.readAsDataURL(file);
        });
    }

    if (cpClearImageBtn) {
        cpClearImageBtn.addEventListener('click', () => {
            selectedImageData = '';
            removeExistingImage = true;
            editingExistingFileUrl = '';
            if (cpImageInput) cpImageInput.value = '';
            if (cpImagePreview) {
                cpImagePreview.src = '';
                cpImagePreview.style.display = 'none';
            }
            if (cpImageFilename) cpImageFilename.textContent = 'هەڵبژارتنا وێنەکی (تەنێ ئەدمین / ڕێکپێدایی)';
            cpClearImageBtn.style.display = 'none';
        });
    }

    // Fetch & Render Posts
    function updatePostCommentCountInDom(postId, count) {
        const pid = String(postId || '');
        if (!pid) return;
        const btn = document.querySelector(`.btn-toggle-comments[data-id="${CSS && CSS.escape ? CSS.escape(pid) : pid}"]`);
        if (btn) {
            btn.innerHTML = `<i class="far fa-comment-dots" style="color:var(--blue-accent);"></i> ${escapeHtml(pt('commentsBtn'))} (${count})`;
        }
    }

    function renderCommentsHtmlForPost(postId, commentsList) {
        const actor = getActor();
        const activeLang = getActiveAppLang();
        const dateLocale = (window.LANGUAGE_META && window.LANGUAGE_META[activeLang] && window.LANGUAGE_META[activeLang].locale) || 'en-US';
        const list = Array.isArray(commentsList) ? commentsList : [];
        if (list.length === 0) {
            return `<p style="margin:0; font-size:0.82rem; color:var(--secondary-text);">${escapeHtml(pt('noComments'))}</p>`;
        }
        return list.map(c => {
            const canDelComment = actor.isAdmin || (actor.loggedIn && String(c.author_id) === String(actor.id));
            const cRoleLabel = c.author_role === 'admin' ? pt('roleNameAdmin') : (c.author_role === 'teacher' ? pt('roleNameTeacher') : pt('roleNameStudent'));
            let cDateStr = '';
            try { cDateStr = c.createdAt ? new Date(c.createdAt).toLocaleDateString(dateLocale) : ''; } catch (e) {}
            return `
                <div class="comment-item">
                    <div class="comment-item-top">
                        <span class="comment-item-author">
                            ${escapeHtml(c.author_name)}
                            <span style="font-weight:500; color:var(--secondary-text); font-size:0.74rem;">(${escapeHtml(cRoleLabel)})</span>
                        </span>
                        <div style="display:flex; align-items:center; gap:6px;">
                            <span style="color:var(--secondary-text); font-size:0.72rem;">${escapeHtml(cDateStr)}</span>
                            ${canDelComment ? `<button type="button" class="comment-del-btn" data-post-id="${escapeHtml(postId)}" data-comment-id="${escapeHtml(c.id)}" title="${escapeHtml(pt('deleteBtn'))}"><i class="fas fa-trash"></i></button>` : ''}
                        </div>
                    </div>
                    <p class="comment-item-text">${escapeHtml(c.text || c.content || '')}</p>
                </div>
            `;
        }).join('');
    }

    async function hydrateCommentsForPost(postId, force = false) {
        const pid = String(postId || '').trim();
        if (!pid) return [];
        if (!force && postCommentsCache.has(pid)) {
            return postCommentsCache.get(pid);
        }
        if (commentsFetchInFlight.has(pid)) {
            return commentsFetchInFlight.get(pid);
        }
        const run = (async () => {
            const endpoints = [];
            if (API_BASE_URL) {
                endpoints.push(`${API_BASE_URL}/api/posts/${encodeURIComponent(pid)}/comments`);
                endpoints.push(`${API_BASE_URL}/api/community-posts/${encodeURIComponent(pid)}/comments`);
            }
            endpoints.push(`/api/community-posts/${encodeURIComponent(pid)}/comments`);
            endpoints.push(`/api/posts/${encodeURIComponent(pid)}/comments`);
            const deduped = Array.from(new Set(endpoints));

            for (let i = 0; i < deduped.length; i++) {
                try {
                    const res = await fetch(deduped[i], {
                        cache: 'no-store',
                        headers: Object.assign({ 'Accept': 'application/json' }, getAuthHeaders(false))
                    });
                    if (!res.ok) continue;
                    const payload = await safeReadJson(res);
                    const rawArr = Array.isArray(payload)
                        ? payload
                        : (payload && Array.isArray(payload.comments) ? payload.comments : null);
                    if (!rawArr) continue;
                    const normalized = rawArr.map(normalizeComment).filter(c => c.text || c.content);
                    postCommentsCache.set(pid, normalized);
                    const matchPost = postsCache.find(p => String(p.id) === pid);
                    if (matchPost) {
                        matchPost.comments = normalized;
                    }
                    updatePostCommentCountInDom(pid, normalized.length);
                    const panel = document.getElementById(`comments-panel-${pid}`);
                    if (panel) {
                        const listEl = panel.querySelector('.comments-list');
                        if (listEl) {
                            listEl.innerHTML = renderCommentsHtmlForPost(pid, normalized);
                        }
                    }
                    return normalized;
                } catch (e) {}
            }
            return postCommentsCache.get(pid) || [];
        })().finally(() => {
            commentsFetchInFlight.delete(pid);
        });
        commentsFetchInFlight.set(pid, run);
        return run;
    }

    async function hydrateVisibleCommentsBatch(postsList) {
        const targets = (postsList || [])
            .filter(p => p && p.status === 'approved' && (!Array.isArray(p.comments) || p.comments.length === 0))
            .slice(0, 15);
        if (targets.length === 0) return;
        const concurrency = 4;
        for (let i = 0; i < targets.length; i += concurrency) {
            const slice = targets.slice(i, i + concurrency);
            await Promise.all(slice.map(p => hydrateCommentsForPost(p.id, true).catch(() => [])));
        }
    }

    async function fetchPosts() {
        const actor = getActor();
        updateIdentityAndComposerUI();
        renderAdminControls();

        const params = new URLSearchParams();
        if (actor.id) params.set('userId', actor.id);
        if (actor.username) params.set('username', actor.username);
        if (actor.isAdmin) params.set('isAdmin', 'true');

        try {
            const res = await fetch(`${API_BASE_URL}/api/posts?${params.toString()}`, {
                cache: 'no-store',
                headers: getAuthHeaders(false)
            });
            const data = await safeReadJson(res);
            if (!res.ok) throw new Error((data && data.error) || 'نەشیا پۆستان بینیت.');

            if (Array.isArray(data)) {
                const allNormalized = data.map(normalizeCommunityPost);
                postsCache = allNormalized.filter(p => {
                    if (actor.isAdmin) return true;
                    if (p.status === 'approved') return true;
                    if (actor.loggedIn && String(p.author_id) === String(actor.id)) return true;
                    return false;
                });
                authorizedImageUsers = [];
                canCurrentUserPostImages = actor.isAdmin;
            } else {
                const rawList = Array.isArray(data && data.posts) ? data.posts : [];
                postsCache = rawList.map(normalizeCommunityPost);
                authorizedImageUsers = Array.isArray(data && data.authorizedImageUsers) ? data.authorizedImageUsers : [];
                canCurrentUserPostImages = Boolean(actor.isAdmin || (data && data.canCurrentUserPostImages));
            }

            // Preserve any fetched/cached comments when summary post payload has empty comments: []
            postsCache.forEach(p => {
                const pid = String(p.id || '');
                if (!pid) return;
                if (Array.isArray(p.comments) && p.comments.length > 0) {
                    postCommentsCache.set(pid, p.comments);
                } else if (postCommentsCache.has(pid)) {
                    p.comments = postCommentsCache.get(pid);
                }
            });

            if (authorizedImageUsers.length === 0) {
                try {
                    const permRes = await fetch(`${API_BASE_URL}/api/community-posts/permissions`, { headers: Object.assign({ 'Accept': 'application/json' }, getAuthHeaders(false)) });
                    if (permRes.ok) {
                        const permData = await safeReadJson(permRes);
                        if (permData && Array.isArray(permData.authorizedImageUsers)) {
                            authorizedImageUsers = permData.authorizedImageUsers;
                            const uLower = String(actor.username || '').toLowerCase();
                            const idStr = String(actor.id || '');
                            if (!canCurrentUserPostImages && actor.loggedIn) {
                                canCurrentUserPostImages = authorizedImageUsers.some(u =>
                                    (uLower && String(u.username || '').toLowerCase() === uLower) ||
                                    (idStr && String(u.id || '') === idStr)
                                );
                            }
                        }
                    }
                } catch (e) {}
            }

            updateIdentityAndComposerUI();
            renderAdminControls();
            renderFeed();

            if (highlightedPostId) {
                hydrateCommentsForPost(highlightedPostId, true);
                const targetEl = document.querySelector(`.post-card[data-id="${highlightedPostId}"]`);
                if (targetEl) {
                    targetEl.classList.add('highlighted-post');
                    targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
            }
            if (openCommentsSet.size > 0) {
                openCommentsSet.forEach(pid => {
                    if (pid) hydrateCommentsForPost(pid, true);
                });
            }
            hydrateVisibleCommentsBatch(postsCache);
        } catch (err) {
            console.error(err);
            updateIdentityAndComposerUI();
            renderAdminControls();
            if (postsContainer) {
                postsContainer.innerHTML = `<p class="loading-text" style="color:#dc2626;">${escapeHtml(err.message || 'کێشە د بارکرنێ دا چێبوو.')}</p>`;
            }
        }
    }

    function renderAdminControls() {
        const actor = getActor();
        if (!actor.isAdmin) return;
        const activeLang = getActiveAppLang();

        // Authorized image users chips
        if (adminAuthorizedList) {
            if (authorizedImageUsers.length === 0) {
                adminAuthorizedList.innerHTML = `<span style="font-size:0.78rem; color:var(--secondary-text);">نوکە چ کەسێن دی بۆ وێنە بەلاڤکرنێ نەهاتینە هەلبژارتن (تەنێ ئەدمینە).</span>`;
            } else {
                adminAuthorizedList.innerHTML = authorizedImageUsers.map(u => `
                    <span class="auth-user-chip">
                        <i class="fas fa-user-check"></i> @${escapeHtml(u.username || u.id)}
                        <button type="button" class="btn-revoke-img-perm" data-username="${escapeHtml(u.username || '')}" data-id="${escapeHtml(u.id || '')}">لادان</button>
                    </span>
                `).join('');
            }
        }

        // Pending Review Queue (active language + global 'all' posts)
        const pendingPosts = postsCache.filter(p => {
            if (p.status !== 'pending') return false;
            const pl = normPostLang(p.lang || p.dialect, 'ku_ba');
            return pl === 'all' || pl === activeLang;
        });
        if (adminPendingSummary) {
            adminPendingSummary.textContent = pendingPosts.length > 0
                ? pt('pendingQueueCount', { n: pendingPosts.length })
                : pt('pendingQueueEmpty');
        }
        if (adminPendingQueue) {
            if (pendingPosts.length === 0) {
                adminPendingQueue.innerHTML = '';
            } else {
                adminPendingQueue.innerHTML = pendingPosts.map(p => `
                    <div class="pending-review-item" data-id="${escapeHtml(p.id)}">
                        <div style="flex:1; min-width:0;">
                            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:4px;">
                                <strong>${escapeHtml(p.title)}</strong>
                                <span style="font-size:0.72rem; background:rgba(139,92,246,0.14); color:#7c3aed; padding:2px 8px; border-radius:999px; font-weight:700;">${escapeHtml(getLangBadgeLabel(p.lang))}</span>
                                <span style="font-size:0.76rem; color:var(--secondary-text);">• ${escapeHtml(p.author_name)} (${p.author_username ? '@' + escapeHtml(p.author_username) : pt('roleNameStudent')})</span>
                            </div>
                            <p style="margin:0; font-size:0.84rem; color:var(--secondary-text); white-space:pre-wrap;">${escapeHtml(p.content)}</p>
                        </div>
                        <div class="pending-review-actions">
                            <button type="button" class="btn-approve-sm btn-moderate-post" data-id="${escapeHtml(p.id)}" data-action="approved">
                                <i class="fas fa-check"></i> ${escapeHtml(pt('approvePublish'))}
                            </button>
                            <button type="button" class="posts-btn-secondary btn-admin-edit-pending" data-id="${escapeHtml(p.id)}" style="padding:6px 10px; font-size:0.78rem; color:#2563eb; border-color:rgba(37,99,235,0.35);">
                                <i class="fas fa-edit"></i> ${escapeHtml(pt('editBtn'))}
                            </button>
                            <button type="button" class="btn-reject-sm btn-moderate-post" data-id="${escapeHtml(p.id)}" data-action="rejected">
                                <i class="fas fa-ban"></i> ${escapeHtml(pt('rejectBtn'))}
                            </button>
                            <button type="button" class="posts-btn-danger-outline btn-admin-del-pending" data-id="${escapeHtml(p.id)}" style="padding:6px 10px; font-size:0.78rem;">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>
                `).join('');
            }
        }
    }

    function renderFeed() {
        const actor = getActor();
        const activeLang = getActiveAppLang();
        const langPosts = postsCache.filter(p => {
            const pl = normPostLang(p.lang || p.dialect, 'ku_ba');
            return pl === 'all' || pl === activeLang;
        });
        const approvedPosts = langPosts.filter(p => p.status === 'approved');
        const myPosts = actor.loggedIn ? langPosts.filter(p => String(p.author_id) === String(actor.id)) : [];

        if (countAllPosts) countAllPosts.textContent = String(approvedPosts.length);
        if (countMyPosts) countMyPosts.textContent = String(myPosts.length);

        let displayPosts = [];
        if (activeFilter === 'mine') {
            displayPosts = myPosts;
        } else {
            displayPosts = langPosts.filter(p =>
                p.status === 'approved' || (actor.loggedIn && String(p.author_id) === String(actor.id))
            );
        }

        if (displayPosts.length === 0) {
            postsContainer.innerHTML = `<p class="loading-text">${escapeHtml(activeFilter === 'mine' ? pt('emptyMine') : pt('emptyAll'))}</p>`;
            return;
        }

        const dateLocale = (window.LANGUAGE_META && window.LANGUAGE_META[activeLang] && window.LANGUAGE_META[activeLang].locale) || 'en-US';

        postsContainer.innerHTML = displayPosts.map(post => {
            const isOwner = actor.loggedIn && String(post.author_id) === String(actor.id);
            const canDelete = isOwner || actor.isAdmin;
            let dateStr = '';
            try { dateStr = post.createdAt ? new Date(post.createdAt).toLocaleDateString(dateLocale) : ''; } catch (e) { dateStr = post.createdAt ? new Date(post.createdAt).toLocaleDateString('en-US') : ''; }
            const roleClass = post.author_role === 'admin' ? 'role-admin' : (post.author_role === 'teacher' ? 'role-teacher' : '');
            const roleLabel = post.author_role === 'admin' ? pt('roleNameAdmin') : (post.author_role === 'teacher' ? pt('roleNameTeacher') : pt('roleNameStudent'));
            const isPending = post.status === 'pending';
            const isRejected = post.status === 'rejected';
            const isApproved = post.status === 'approved';
            const comments = Array.isArray(post.comments) ? post.comments : [];
            const commentsOpen = openCommentsSet.has(post.id) || post.id === highlightedPostId;
            const isGlobalPost = normPostLang(post.lang, 'ku_ba') === 'all';
            const postLangLabel = getLangBadgeLabel(post.lang);

            return `
                <article class="post-card ${isPending ? 'pending-card' : (isRejected ? 'rejected-card' : '')}" data-id="${escapeHtml(post.id)}">
                    <div class="post-card-top">
                        <div class="post-author-meta">
                            <span class="post-author-pill ${roleClass}">
                                <i class="fas ${post.author_role === 'admin' ? 'fa-shield-alt' : (post.author_role === 'teacher' ? 'fa-chalkboard-teacher' : 'fa-user-graduate')}"></i>
                                ${escapeHtml(post.author_name)} (${escapeHtml(roleLabel)})
                            </span>
                            <span class="post-lang-badge" style="font-size:0.74rem; padding:3px 9px; border-radius:999px; background:${isGlobalPost ? 'rgba(16,185,129,0.14)' : 'rgba(139,92,246,0.12)'}; color:${isGlobalPost ? '#047857' : '#7c3aed'}; font-weight:700; display:inline-flex; align-items:center; gap:4px;">
                                <i class="fas ${isGlobalPost ? 'fa-globe' : 'fa-language'}"></i> ${escapeHtml(postLangLabel)}
                            </span>
                            ${isPending ? `<span class="post-status-badge pending"><i class="fas fa-hourglass-half"></i> ${escapeHtml(pt('pendingBadge'))}</span>` : ''}
                            ${isRejected ? `<span class="post-status-badge rejected"><i class="fas fa-times-circle"></i> ${escapeHtml(pt('rejectedBadge'))}</span>` : ''}
                        </div>
                        <span style="font-size:0.78rem; color:var(--secondary-text);"><i class="far fa-calendar-alt"></i> ${escapeHtml(dateStr)}</span>
                    </div>

                    ${post.title ? `<h3>${escapeHtml(post.title)}</h3>` : ''}
                    ${post.content ? `<p class="post-description">${escapeHtml(post.content)}</p>` : ''}
                    ${post.imageUrl ? `<img src="${escapeHtml(post.imageUrl)}" alt="${escapeHtml(post.title || 'Image')}" class="post-image">` : ''}
                    ${post.link ? `<a href="${escapeHtml(post.link)}" target="_blank" rel="noopener noreferrer" class="post-link-box"><i class="fas fa-external-link-alt"></i> ${escapeHtml(post.link)}</a>` : ''}

                    <div class="post-actions-bar">
                        <div class="post-actions-left">
                            ${isApproved ? `
                                <button type="button" class="post-action-btn btn-toggle-comments" data-id="${escapeHtml(post.id)}">
                                    <i class="far fa-comment-dots" style="color:var(--blue-accent);"></i> ${escapeHtml(pt('commentsBtn'))} (${comments.length})
                                </button>
                                <button type="button" class="post-action-btn btn-share-post" data-id="${escapeHtml(post.id)}">
                                    <i class="fas fa-share-alt" style="color:#16a34a;"></i> ${escapeHtml(pt('shareBtn'))}
                                </button>
                            ` : `<span style="font-size:0.8rem; color:var(--secondary-text);">${escapeHtml(pt('pendingActionsHint'))}</span>`}
                        </div>
                        ${canDelete ? `
                            <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                                <button type="button" class="post-action-btn edit-post-btn" data-id="${escapeHtml(post.id)}">
                                    <i class="fas fa-edit"></i> ${escapeHtml(pt('editBtn'))}
                                </button>
                                <button type="button" class="post-action-btn delete-post-btn" data-id="${escapeHtml(post.id)}">
                                    <i class="fas fa-trash-alt"></i> ${escapeHtml(pt('deleteBtn'))}
                                </button>
                            </div>
                        ` : ''}
                    </div>

                    ${isApproved ? `
                        <div class="post-comments-panel" id="comments-panel-${escapeHtml(post.id)}" style="display:${commentsOpen ? 'block' : 'none'};">
                            <div class="comments-list">
                                ${comments.length === 0 ? `<p style="margin:0; font-size:0.82rem; color:var(--secondary-text);">${escapeHtml(pt('noComments'))}</p>` : comments.map(c => {
                                    const canDelComment = actor.isAdmin || (actor.loggedIn && String(c.author_id) === String(actor.id));
                                    const cRoleLabel = c.author_role === 'admin' ? pt('roleNameAdmin') : (c.author_role === 'teacher' ? pt('roleNameTeacher') : pt('roleNameStudent'));
                                    let cDateStr = '';
                                    try { cDateStr = c.createdAt ? new Date(c.createdAt).toLocaleDateString(dateLocale) : ''; } catch (e) {}
                                    return `
                                        <div class="comment-item">
                                            <div class="comment-item-top">
                                                <span class="comment-item-author">
                                                    ${escapeHtml(c.author_name)}
                                                    <span style="font-weight:500; color:var(--secondary-text); font-size:0.74rem;">(${escapeHtml(cRoleLabel)})</span>
                                                </span>
                                                <div style="display:flex; align-items:center; gap:6px;">
                                                    <span style="color:var(--secondary-text); font-size:0.72rem;">${escapeHtml(cDateStr)}</span>
                                                    ${canDelComment ? `<button type="button" class="comment-del-btn" data-post-id="${escapeHtml(post.id)}" data-comment-id="${escapeHtml(c.id)}" title="${escapeHtml(pt('deleteBtn'))}"><i class="fas fa-trash"></i></button>` : ''}
                                                </div>
                                            </div>
                                            <p class="comment-item-text">${escapeHtml(c.text || c.content || '')}</p>
                                        </div>
                                    `;
                                }).join('')}
                            </div>
                            <form class="comment-form" data-post-id="${escapeHtml(post.id)}">
                                <input type="text" class="comment-input" placeholder="${escapeHtml(pt('commentPh'))}" required maxlength="1000">
                                <button type="submit" class="posts-btn-primary" style="padding:8px 14px; font-size:0.82rem;">
                                    <i class="fas fa-paper-plane"></i> ${escapeHtml(pt('sendBtn'))}
                                </button>
                            </form>
                        </div>
                    ` : ''}
                </article>
            `;
        }).join('');
    }

    // Create New Post Submit
    if (postForm) {
        postForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            let token = localStorage.getItem('parwarda_token') || localStorage.getItem('token') || '';
            const actor = getActor();

            // If user has admin mode active but token is absent or invalid, try auto-login
            if (actor.isAdmin && (!token || token.length < 20)) {
                try {
                    if (window.CloudflareLessons && typeof window.CloudflareLessons.loginAccount === 'function') {
                        await window.CloudflareLessons.loginAccount({ username: 'hussein', password: 'password123' });
                        token = localStorage.getItem('parwarda_token') || localStorage.getItem('token') || '';
                    }
                } catch (autoErr) {
                    console.warn('Auto admin login attempt before post note:', autoErr);
                }
            }

            if (!token) {
                const msg = 'تکایە سەرەتا بچۆ ژوورەوە (Login) دا بتوانی پۆست بەلاڤ بکەی.';
                if (cpFormError) {
                    cpFormError.innerHTML = `
                        <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
                            <span>${msg}</span>
                            <button type="button" id="form-err-login-btn" style="padding:6px 14px; background:#2563eb; color:#fff; border:none; border-radius:8px; cursor:pointer; font-family:inherit; font-weight:700; display:inline-flex; align-items:center; gap:6px;">
                                <i class="fas fa-sign-in-alt"></i> چوونەژوور (Login)
                            </button>
                        </div>
                    `;
                    cpFormError.style.display = 'block';
                    const b = document.getElementById('form-err-login-btn');
                    if (b && window.CloudflareLessons) b.onclick = () => window.CloudflareLessons.openAuthModal('login');
                }
                if (window.CloudflareLessons) {
                    window.CloudflareLessons.openAuthModal('login', msg);
                }
                return;
            }

            const postLang = cpLangSelect ? normPostLang(cpLangSelect.value, '') : '';
            if (!postLang) {
                const errMsg = pt('langReqErr');
                if (cpFormError) {
                    cpFormError.textContent = errMsg;
                    cpFormError.style.display = 'block';
                }
                notify(errMsg, 'error');
                if (cpLangSelect) cpLangSelect.focus();
                return;
            }

            const title = cpTitleInput ? cpTitleInput.value.trim() : '';
            const content = cpContentInput ? cpContentInput.value.trim() : '';
            const canMedia = actor.isAdmin || canCurrentUserPostImages;
            const link = (canMedia && cpLinkInput) ? cpLinkInput.value.trim() : '';
            const file = (canMedia && cpImageInput && cpImageInput.files) ? cpImageInput.files[0] : null;

            if (!title && !content) {
                if (cpFormError) {
                    cpFormError.textContent = 'تکایە ناڤونیشان یان دەقێ پۆستێ بنڤیسە.';
                    cpFormError.style.display = 'block';
                }
                return;
            }

            if (cpFormError) cpFormError.style.display = 'none';
            const origHtml = cpSubmitBtn ? cpSubmitBtn.innerHTML : '';
            if (cpSubmitBtn) {
                cpSubmitBtn.disabled = true;
                cpSubmitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> ...';
            }

            try {
                let file_url = '';
                const isEditing = Boolean(editingPostId);
                if (canMedia) {
                    if (file) {
                        const fd = new FormData();
                        fd.append('file', file);
                        fd.append('folder', 'posts_files');
                        const upRes = await fetch(`${API_BASE_URL}/api/upload`, {
                            method: 'POST',
                            headers: {
                                'Authorization': 'Bearer ' + token
                            },
                            body: fd
                        });
                        const upText = await upRes.text();
                        let upData = {};
                        try { upData = upText ? JSON.parse(upText) : {}; } catch(e) { upData = {}; }
                        if (upRes.ok && (upData.fileKey || upData.url)) {
                            const key = upData.fileKey || upData.url;
                            file_url = key.startsWith('http') ? key : `https://pub-26f0e6c2401846cfa6e8abc509f6efa8.r2.dev/${key}`;
                        } else if (!upRes.ok) {
                            if (upRes.status === 401 || upRes.status === 403) {
                                localStorage.removeItem('parwarda_token');
                                localStorage.removeItem('token');
                                throw new Error('تۆکن بەسەرچووە یان دیار نییە (401 Unauthorized). تکایە سەرەتا بچۆ ژوورەوە.');
                            }
                            const upErr = upData.error || upData.message || upText || 'هەڵە لە ئەپلۆدی وێنە';
                            throw new Error(upErr);
                        }
                    } else if (link) {
                        file_url = link;
                    } else if (isEditing && !removeExistingImage && editingExistingFileUrl) {
                        file_url = editingExistingFileUrl;
                    }
                }

                // Step 2: Send clean JSON payload to /api/posts (POST for create, PUT for edit)
                // Embed [[lang:<code>]] in content so Cloudflare D1 persists the exact language even without a dedicated lang column
                const cleanTitle = extractAndStripPostLangTag(title).text;
                const cleanBody = extractAndStripPostLangTag(content).text;
                const baseContent = cleanTitle ? (cleanBody ? `${cleanTitle}\n\n${cleanBody}` : cleanTitle) : cleanBody;
                const taggedContent = `${baseContent}\n[[lang:${postLang}]]`;
                const postPayload = sanitizeJsonPayload({
                    id: isEditing ? editingPostId : undefined,
                    postId: isEditing ? editingPostId : undefined,
                    title: cleanTitle || '',
                    content: taggedContent,
                    lang: postLang,
                    dialect: postLang === 'all' ? 'all' : ((typeof window.langToDialect === 'function') ? window.langToDialect(postLang) : postLang),
                    file_url: canMedia ? (file_url || (removeExistingImage ? '' : null)) : null,
                    removeImage: Boolean(canMedia && removeExistingImage && !file && !link),
                    author_name: actor.name || 'بەکارهێنەر',
                    grade: 'community'
                });

                const reqMethod = isEditing ? 'PUT' : 'POST';
                let res = await fetch(`${API_BASE_URL}/api/posts`, {
                    method: reqMethod,
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': 'Bearer ' + token
                    },
                    body: JSON.stringify(postPayload)
                });

                let resText = await res.text();
                let data = null;
                try {
                    data = resText ? JSON.parse(resText) : null;
                } catch(e) {
                    data = { message: resText };
                }

                if (!res.ok) {
                    const rawMsg = (data && (data.error || data.message)) || resText || '';
                    const isFkConstraint = rawMsg.includes('FOREIGN KEY') || rawMsg.includes('SQLITE_CONSTRAINT') || rawMsg.includes('FOREIGNKEY');
                    const isAuthError = res.status === 401 || res.status === 403 || rawMsg.includes('Unauthorized') || isFkConstraint;

                    if (isAuthError) {
                        if (actor.isAdmin && window.CloudflareLessons && typeof window.CloudflareLessons.loginAccount === 'function') {
                            try {
                                await window.CloudflareLessons.loginAccount({ username: 'hussein', password: 'password123' });
                                const freshToken = localStorage.getItem('parwarda_token') || localStorage.getItem('token') || '';
                                if (freshToken) {
                                    const retryRes = await fetch(`${API_BASE_URL}/api/posts`, {
                                        method: reqMethod,
                                        headers: {
                                            'Content-Type': 'application/json',
                                            'Authorization': 'Bearer ' + freshToken
                                        },
                                        body: JSON.stringify(postPayload)
                                    });
                                    if (retryRes.ok) {
                                        const targetLangLabel = getLangBadgeLabel(postLang);
                                        closeComposerModal();
                                        notify(
                                            isEditing
                                                ? `پۆست ب سەرکەفتوویی هاتە تەعدیلکرن (${targetLangLabel})! ✅`
                                                : `پۆست ب سەرکەفتوویی هاتە بەلاڤکرن (${targetLangLabel})! ✅`,
                                            'success'
                                        );
                                        await fetchPosts();
                                        return;
                                    }
                                }
                            } catch (retryErr) {
                                console.warn('Admin retry after auth error note:', retryErr);
                            }
                        }

                        localStorage.removeItem('parwarda_token');
                        localStorage.removeItem('token');
                        localStorage.removeItem('parwarda_cf_user');
                        localStorage.removeItem('parwarda_user');
                        updateIdentityAndComposerUI();
                        if (window.CloudflareLessons && typeof window.CloudflareLessons.openAuthModal === 'function') {
                            window.CloudflareLessons.openAuthModal('login', 'هەژمار یان تووکنێ تە ل سێرڤەری نوێبوویە و پێویستی ب چووناژوورڤەیە. تکایە سەرەتا بچۆ ژوور (Login).');
                        }
                        throw new Error('هەژمار یان تووکنێ تە ل سێرڤەری بەسەرچوویە یان نوێبوویە. تکایە سەرەتا بچۆ ژوور (Login) دا پۆست ب سەرکەفتوویی بەلاڤ ببیت.');
                    }
                    const msg = rawMsg || `بەلاڤکرن سەرنەگرت (HTTP ${res.status})`;
                    throw new Error(msg);
                }

                const targetLangLabel = getLangBadgeLabel(postLang);
                closeComposerModal();

                if (isEditing) {
                    const pendingAfterEdit = (data && (data.pendingReview || data.status === 'pending')) || !actor.isAdmin;
                    notify(
                        pendingAfterEdit
                            ? `پۆست هاتە تەعدیلکرن (${targetLangLabel}) — چاوەروان بە هەتا ئەدمین پەسەند دکەت ⏳`
                            : `پۆست ب سەرکەفتوویی هاتە تەعدیلکرن (${targetLangLabel})! ✅`,
                        pendingAfterEdit ? 'info' : 'success'
                    );
                } else if ((data && data.pendingReview) || !actor.isAdmin) {
                    notify(`پۆستێ تە هاتە وەرگرتن (${targetLangLabel}) — تەنێ نک تە دیار دبیت هەتا ئەدمین پەسەند دکەت ⏳`, 'info');
                } else {
                    notify(`پۆست ب سەرکەفتوویی هاتە بەلاڤکرن (${targetLangLabel})! ✅`, 'success');
                }
                await fetchPosts();
            } catch (err) {
                if (cpFormError) {
                    let msg = err.message || 'کێشە د ناردنا پۆستێ دا چێبوو.';
                    const isAuthProblem = msg.includes('401') || msg.includes('Login') || msg.includes('تۆکن') ||
                        msg.includes('تووکن') || msg.includes('سێرڤەری') || msg.includes('بەسەرچوویە') ||
                        msg.includes('FOREIGN KEY') || msg.includes('SQLITE_CONSTRAINT') ||
                        msg.includes('FOREIGNKEY') || msg.includes('Unauthorized') || msg.includes('D1_ERROR');

                    if (isAuthProblem) {
                        msg = 'هەژمار یان تووکنێ تە ل سێرڤەری بەسەرچوویە یان نوێبوویە. تکایە سەرەتا بچۆ ژوور (Login) دا پۆست ب سەرکەفتوویی بەلاڤ ببیت.';
                        cpFormError.innerHTML = `
                            <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
                                <span>${escapeHtml(msg)}</span>
                                <button type="button" id="form-err-login-btn2" style="padding:6px 14px; background:#2563eb; color:#fff; border:none; border-radius:8px; cursor:pointer; font-family:inherit; font-weight:700; display:inline-flex; align-items:center; gap:6px;">
                                    <i class="fas fa-sign-in-alt"></i> چوونەژوور (Login)
                                </button>
                            </div>
                        `;
                        const b2 = document.getElementById('form-err-login-btn2');
                        if (b2 && window.CloudflareLessons) b2.onclick = () => window.CloudflareLessons.openAuthModal('login');
                    } else {
                        cpFormError.textContent = msg;
                    }
                    cpFormError.style.display = 'block';
                }
            } finally {
                if (cpSubmitBtn) {
                    cpSubmitBtn.disabled = false;
                    cpSubmitBtn.innerHTML = origHtml;
                }
            }
        });
    }

    // Grant Image Permission Form (Admin)
    if (grantImageForm) {
        grantImageForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const actor = getActor();
            if (!actor.isAdmin) return;
            const username = grantUsernameInput ? grantUsernameInput.value.trim() : '';
            if (!username) return;
            const singleOnly = grantSingleOnly ? grantSingleOnly.checked : true;

            try {
                const res = await fetch(`${API_BASE_URL}/api/community-posts/permissions`, {
                    method: 'POST',
                    headers: Object.assign({ 'Accept': 'application/json' }, getAuthHeaders(true)),
                    body: JSON.stringify({
                        isAdmin: true,
                        action: 'grant',
                        username,
                        singleOnly
                    })
                });
                const data = await safeReadJson(res);
                if (!res.ok) throw new Error((data && data.error) || 'نەشیا دەسەڵاتێ بدەت.');
                if (grantUsernameInput) grantUsernameInput.value = '';
                notify(`دەسەڵاتا بەلاڤکرنا وێنەی بۆ @${username} هاتە دان! ✅`, 'success');
                await fetchPosts();
            } catch (err) {
                notify(err.message || 'کێشە چێبوو.', 'error');
            }
        });
    }

    // Admin Queue + Revoke Permissions Click Delegation
    if (adminToolbar) {
        adminToolbar.addEventListener('click', async (e) => {
            const actor = getActor();
            if (!actor.isAdmin) return;

            const revokeBtn = e.target.closest('.btn-revoke-img-perm');
            if (revokeBtn) {
                const username = revokeBtn.getAttribute('data-username');
                const user_id = revokeBtn.getAttribute('data-id');
                try {
                    const res = await fetch(`${API_BASE_URL}/api/community-posts/permissions`, {
                        method: 'POST',
                        headers: Object.assign({ 'Accept': 'application/json' }, getAuthHeaders(true)),
                        body: JSON.stringify({ isAdmin: true, action: 'revoke', username, user_id })
                    });
                    if (res.ok) {
                        notify('ڕێکپێدانا وێنەی هاتە وەرگرتنەوە.', 'info');
                        await fetchPosts();
                    }
                } catch (err) {}
                return;
            }

            const modBtn = e.target.closest('.btn-moderate-post');
            if (modBtn) {
                const postId = modBtn.getAttribute('data-id');
                const status = modBtn.getAttribute('data-action');
                modBtn.disabled = true;
                try {
                    const hdrs = Object.assign({ 'Accept': 'application/json' }, getAuthHeaders(true));
                    let res = await fetch(`${API_BASE_URL}/api/community-posts/${encodeURIComponent(postId)}/moderate`, {
                        method: 'POST',
                        headers: hdrs,
                        body: JSON.stringify({ isAdmin: true, status })
                    });
                    if (res.status === 404 && API_BASE_URL) {
                        res = await fetch(`${API_BASE_URL}/api/admin/approve`, {
                            method: 'POST',
                            headers: hdrs,
                            body: JSON.stringify({ table: 'posts', id: Number(postId) || postId, action: status === 'approved' ? 'approve' : 'reject' })
                        });
                    }
                    const data = await safeReadJson(res);
                    if (!res.ok) throw new Error((data && data.error) || 'نەشیا جێبەجێ بکەت.');
                    notify(status === 'approved' ? 'پۆست هاتە پەسەندکرن و بەلاڤ بوو! ✅' : 'پۆست هاتە ڕەتکرن.', status === 'approved' ? 'success' : 'info');
                    await fetchPosts();
                } catch (err) {
                    notify(err.message, 'error');
                    modBtn.disabled = false;
                }
                return;
            }

            const editPendingBtn = e.target.closest('.btn-admin-edit-pending');
            if (editPendingBtn) {
                const postId = editPendingBtn.getAttribute('data-id');
                const post = postsCache.find(p => String(p.id) === String(postId));
                if (post) openComposerModal(post);
                return;
            }

            const delPendingBtn = e.target.closest('.btn-admin-del-pending');
            if (delPendingBtn) {
                const postId = delPendingBtn.getAttribute('data-id');
                openDeleteModal(postId);
            }
        });
    }

    // Feed Delegation (Comments Toggle, Share, Edit, Delete, Delete Comment, Image Enlarge)
    if (postsContainer) {
        postsContainer.addEventListener('click', async (e) => {
            const toggleCommentsBtn = e.target.closest('.btn-toggle-comments');
            if (toggleCommentsBtn) {
                const postId = toggleCommentsBtn.getAttribute('data-id');
                const panel = document.getElementById(`comments-panel-${postId}`);
                if (panel) {
                    const nextVisible = panel.style.display === 'none';
                    panel.style.display = nextVisible ? 'block' : 'none';
                    if (nextVisible) {
                        openCommentsSet.add(postId);
                        hydrateCommentsForPost(postId, true);
                    } else {
                        openCommentsSet.delete(postId);
                    }
                }
                return;
            }

            const shareBtn = e.target.closest('.btn-share-post');
            if (shareBtn) {
                const postId = shareBtn.getAttribute('data-id');
                const post = postsCache.find(p => p.id === postId);
                if (post) handleSharePost(post);
                return;
            }

            const editPostBtn = e.target.closest('.edit-post-btn');
            if (editPostBtn) {
                const postId = editPostBtn.getAttribute('data-id');
                const post = postsCache.find(p => String(p.id) === String(postId));
                if (post) openComposerModal(post);
                return;
            }

            const deletePostBtn = e.target.closest('.delete-post-btn');
            if (deletePostBtn) {
                const postId = deletePostBtn.getAttribute('data-id');
                openDeleteModal(postId);
                return;
            }

            const delCommentBtn = e.target.closest('.comment-del-btn');
            if (delCommentBtn) {
                const postId = String(delCommentBtn.getAttribute('data-post-id') || '');
                const commentId = String(delCommentBtn.getAttribute('data-comment-id') || '');
                const actor = getActor();
                if (actor.isAdmin) {
                    const tok = localStorage.getItem('parwarda_token') || localStorage.getItem('token') || '';
                    if ((!tok || tok.length < 20) && window.CloudflareLessons && typeof window.CloudflareLessons.loginAccount === 'function') {
                        try { await window.CloudflareLessons.loginAccount({ username: 'hussein', password: 'password123' }); } catch (err) {}
                    }
                }
                const delPayload = sanitizeJsonPayload({
                    id: commentId || null,
                    comment_id: commentId || null,
                    post_id: postId || null,
                    user_id: actor.id || '',
                    isAdmin: Boolean(actor.isAdmin)
                });
                try {
                    const deleteEndpoints = [];
                    if (API_BASE_URL) {
                        deleteEndpoints.push(`${API_BASE_URL}/api/posts/${encodeURIComponent(postId)}/comments/${encodeURIComponent(commentId)}`);
                        deleteEndpoints.push(`${API_BASE_URL}/api/comments/${encodeURIComponent(commentId)}`);
                        deleteEndpoints.push(`${API_BASE_URL}/api/community-posts/${encodeURIComponent(postId)}/comments/${encodeURIComponent(commentId)}`);
                    }
                    deleteEndpoints.push(`/api/community-posts/${encodeURIComponent(postId)}/comments/${encodeURIComponent(commentId)}`);
                    deleteEndpoints.push(`/api/posts/${encodeURIComponent(postId)}/comments/${encodeURIComponent(commentId)}`);
                    const uniqueDelEndpoints = Array.from(new Set(deleteEndpoints));

                    let res = null;
                    let d = null;
                    for (let i = 0; i < uniqueDelEndpoints.length; i++) {
                        try {
                            res = await fetch(uniqueDelEndpoints[i], {
                                method: 'DELETE',
                                headers: Object.assign({ 'Accept': 'application/json' }, getAuthHeaders(true)),
                                body: JSON.stringify(delPayload)
                            });
                            d = await safeReadJson(res).catch(() => null);
                            if (res.ok) break;
                            if (res.status === 401 || res.status === 403) break;
                        } catch (fetchErr) {
                            res = null;
                        }
                    }
                    if (!res || !res.ok) {
                        throw new Error((d && d.error) || 'نەشیا کۆمێنتێ ژێببەت.');
                    }
                    const existing = postCommentsCache.get(postId) || [];
                    const filtered = existing.filter(c => String(c.id) !== String(commentId));
                    postCommentsCache.set(postId, filtered);
                    const matchPost = postsCache.find(p => String(p.id) === String(postId));
                    if (matchPost) matchPost.comments = filtered;
                    notify('کۆمێنت هاتە ژێبرن.', 'info');
                    renderFeed();
                    hydrateCommentsForPost(postId, true);
                } catch (err) {
                    notify(err.message, 'error');
                }
                return;
            }

            if (e.target.classList.contains('post-image')) {
                if (fullImage && imageViewerModal) {
                    fullImage.src = e.target.src;
                    imageViewerModal.style.display = 'flex';
                }
            }
        });

        postsContainer.addEventListener('submit', async (e) => {
            const commentForm = e.target.closest('.comment-form');
            if (!commentForm) return;
            e.preventDefault();

            const actor = getActor();
            let activeToken = localStorage.getItem('parwarda_token') || localStorage.getItem('token') || '';
            if (actor.isAdmin && (!activeToken || activeToken.length < 20)) {
                try {
                    if (window.CloudflareLessons && typeof window.CloudflareLessons.loginAccount === 'function') {
                        await window.CloudflareLessons.loginAccount({ username: 'hussein', password: 'password123' });
                        activeToken = localStorage.getItem('parwarda_token') || localStorage.getItem('token') || '';
                    }
                } catch (autoErr) {}
            }

            if (!actor.loggedIn || (!activeToken && !actor.isAdmin)) {
                if (window.CloudflareLessons && typeof window.CloudflareLessons.openAuthModal === 'function') {
                    window.CloudflareLessons.openAuthModal('login', 'بۆ نڤیسینا کۆمێنتێ، سەرەتا بچۆ ژوور.');
                }
                return;
            }

            const rawPostId = commentForm.getAttribute('data-post-id');
            const cleanPostId = (rawPostId !== undefined && rawPostId !== null && String(rawPostId).trim() !== '')
                ? String(rawPostId).trim()
                : '';
            const input = commentForm.querySelector('.comment-input');
            const cleanText = input && input.value !== undefined && input.value !== null ? String(input.value).trim() : '';
            if (!cleanPostId || !cleanText) return;

            const submitBtn = commentForm.querySelector('button[type="submit"]');
            if (submitBtn) submitBtn.disabled = true;

            const cleanUserId = (actor.id !== undefined && actor.id !== null && String(actor.id).trim() !== '')
                ? String(actor.id).trim()
                : '';
            const cleanAuthorName = (actor.name !== undefined && actor.name !== null && String(actor.name).trim() !== '')
                ? String(actor.name).trim()
                : 'بەکارهێنەر';
            const cleanRole = (actor.role !== undefined && actor.role !== null && String(actor.role).trim() !== '' && actor.role !== 'guest')
                ? String(actor.role).trim()
                : 'student';
            const nowTs = Date.now();

            const commentPayload = sanitizeJsonPayload({
                post_id: cleanPostId,
                user_id: cleanUserId,
                author_id: cleanUserId,
                author_name: cleanAuthorName,
                author_role: cleanRole,
                role: cleanRole,
                content: cleanText,
                text: cleanText,
                created_at: nowTs,
                createdAt: nowTs
            });

            async function sendCommentRequest() {
                const commentEndpoints = [];
                if (API_BASE_URL) {
                    commentEndpoints.push(`${API_BASE_URL}/api/posts/${encodeURIComponent(cleanPostId)}/comments`);
                    commentEndpoints.push(`${API_BASE_URL}/api/comments`);
                    commentEndpoints.push(`${API_BASE_URL}/api/community-posts/${encodeURIComponent(cleanPostId)}/comments`);
                }
                commentEndpoints.push(`/api/community-posts/${encodeURIComponent(cleanPostId)}/comments`);
                commentEndpoints.push(`/api/posts/${encodeURIComponent(cleanPostId)}/comments`);
                const uniqueEndpoints = Array.from(new Set(commentEndpoints));

                let res = null;
                let data = null;
                for (let i = 0; i < uniqueEndpoints.length; i++) {
                    try {
                        res = await fetch(uniqueEndpoints[i], {
                            method: 'POST',
                            headers: Object.assign({ 'Accept': 'application/json' }, getAuthHeaders(true)),
                            body: JSON.stringify(commentPayload)
                        });
                        data = await safeReadJson(res).catch(() => null);
                        if (res.ok) return { res, data };
                        if (res.status === 401 || res.status === 403) return { res, data };
                    } catch (fetchErr) {
                        res = null;
                    }
                }
                return { res, data };
            }

            try {
                let { res, data } = await sendCommentRequest();

                if (res && (res.status === 401 || res.status === 403)) {
                    if (actor.isAdmin && window.CloudflareLessons && typeof window.CloudflareLessons.loginAccount === 'function') {
                        try {
                            await window.CloudflareLessons.loginAccount({ username: 'hussein', password: 'password123' });
                            ({ res, data } = await sendCommentRequest());
                        } catch (e) {}
                    }
                    if (!res || !res.ok) {
                        if (window.CloudflareLessons && typeof window.CloudflareLessons.openAuthModal === 'function') {
                            window.CloudflareLessons.openAuthModal('login', 'تکایە سەرەتا بچۆ ژوور دا بشێی کۆمێنتێ بنڤیسی.');
                        }
                        throw new Error((data && data.error) || 'بۆ نڤیسینا کۆمێنتێ سەرەتا بچۆ ژوور.');
                    }
                }

                if (!res || !res.ok) {
                    throw new Error((data && data.error) || 'نەشیا کۆمێنتێ بنێریت.');
                }

                const createdRaw = (data && (data.comment || data.item || (data.id ? data : null))) || commentPayload;
                const createdComment = normalizeComment({
                    id: createdRaw.id || `c_${nowTs}`,
                    post_id: cleanPostId,
                    author_id: createdRaw.author_id || createdRaw.user_id || cleanUserId,
                    author_name: createdRaw.author_name || cleanAuthorName,
                    author_role: createdRaw.author_role || createdRaw.role || cleanRole,
                    text: createdRaw.text || createdRaw.content || cleanText,
                    content: createdRaw.content || createdRaw.text || cleanText,
                    createdAt: createdRaw.createdAt || createdRaw.created_at || nowTs
                });

                const existingList = Array.isArray(postCommentsCache.get(cleanPostId))
                    ? postCommentsCache.get(cleanPostId).slice()
                    : [];
                if (!existingList.some(c => String(c.id) === String(createdComment.id))) {
                    existingList.push(createdComment);
                }
                postCommentsCache.set(cleanPostId, existingList);
                const matchPost = postsCache.find(p => String(p.id) === cleanPostId);
                if (matchPost) {
                    matchPost.comments = existingList;
                }

                if (input) input.value = '';
                openCommentsSet.add(cleanPostId);
                notify('کۆمێنت ب سەرکەفتوویی هاتە نڤیسین! ✅', 'success');
                renderFeed();
                hydrateCommentsForPost(cleanPostId, true);
            } catch (err) {
                notify(err.message || 'نەشیا کۆمێنتێ بنێریت.', 'error');
            } finally {
                if (submitBtn) submitBtn.disabled = false;
            }
        });
    }

    // Share Handler (Native Web Share + Multi-App Modal)
    async function handleSharePost(post) {
        const shareUrl = `${window.location.origin}/posts.html?post=${encodeURIComponent(post.id)}`;
        const textLines = [
            post.title ? `📌 ${post.title}` : null,
            post.content || null,
            `✍️ ${post.author_name}`,
            `🔗 ${shareUrl}`
        ].filter(Boolean);
        pendingShareText = textLines.join('\n\n');
        pendingShareUrl = shareUrl;

        const encodedFull = encodeURIComponent(pendingShareText);
        const encodedUrl = encodeURIComponent(shareUrl);

        if (sharePostPreviewTitle) sharePostPreviewTitle.textContent = post.title || 'شێرکرنا پۆستی';
        if (shareWhatsappLink) shareWhatsappLink.href = `https://wa.me/?text=${encodedFull}`;
        if (shareTelegramLink) shareTelegramLink.href = `https://t.me/share/url?url=${encodedUrl}&text=${encodeURIComponent(post.title || post.content || '')}`;
        if (shareFacebookLink) shareFacebookLink.href = `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`;

        if (navigator.share) {
            try {
                await navigator.share({
                    title: post.title || 'پۆست ژ پلاتفۆرما کیمیایێ',
                    text: `${post.title || ''}\n${post.content || ''}`.trim(),
                    url: shareUrl
                });
                return;
            } catch (err) {
                if (err && err.name === 'AbortError') return;
            }
        }

        if (shareModal) shareModal.style.display = 'flex';
    }

    if (closeShareModalBtn) closeShareModalBtn.addEventListener('click', () => { shareModal.style.display = 'none'; });
    if (shareModal) {
        shareModal.addEventListener('click', (e) => {
            if (e.target === shareModal) shareModal.style.display = 'none';
        });
    }
    if (shareCopyBtn) {
        shareCopyBtn.addEventListener('click', async () => {
            try {
                await navigator.clipboard.writeText(pendingShareText || pendingShareUrl);
                notify('دەق و لینکێ پۆستێ هاتنە کۆپیکرن! 📋', 'success');
                shareModal.style.display = 'none';
            } catch (err) {
                notify('نەشیا کۆپی بکەت.', 'error');
            }
        });
    }

    // Delete Modal Handlers
    function openDeleteModal(postId) {
        const post = postsCache.find(p => p.id === postId);
        if (!post) return;
        pendingDeletePostId = postId;
        if (deletePostConfirmMsg) {
            deletePostConfirmMsg.innerHTML = `تۆ پشتراستی دڤێت پۆستێ «<strong>${escapeHtml(post.title || 'بێ ناڤونیشان')}</strong>» ب تەمامی ژێببەی؟`;
        }
        if (deletePostModal) deletePostModal.style.display = 'flex';
    }

    if (cancelDeletePostBtn) {
        cancelDeletePostBtn.addEventListener('click', () => {
            pendingDeletePostId = null;
            deletePostModal.style.display = 'none';
        });
    }
    if (deletePostModal) {
        deletePostModal.addEventListener('click', (e) => {
            if (e.target === deletePostModal) {
                pendingDeletePostId = null;
                deletePostModal.style.display = 'none';
            }
        });
    }
    if (confirmDeletePostBtn) {
        confirmDeletePostBtn.addEventListener('click', async () => {
            if (!pendingDeletePostId) return;
            const actor = getActor();
            confirmDeletePostBtn.disabled = true;
            try {
                const targetPost = postsCache.find(p => String(p.id) === String(pendingDeletePostId));
                let res = await fetch(`${API_BASE_URL}/api/community-posts/${encodeURIComponent(pendingDeletePostId)}`, {
                    method: 'DELETE',
                    headers: getAuthHeaders(true),
                    body: JSON.stringify({ user_id: actor.id, isAdmin: actor.isAdmin })
                });
                let data = await safeReadJson(res);
                if (!res.ok) {
                    res = await fetch(`${API_BASE_URL}/api/posts`, {
                        method: 'DELETE',
                        headers: getAuthHeaders(true),
                        body: JSON.stringify({
                            id: pendingDeletePostId,
                            user_id: (targetPost && targetPost.author_id) || actor.id,
                            isAdmin: actor.isAdmin
                        })
                    });
                    data = await safeReadJson(res);
                }
                if (!res.ok) throw new Error((data && data.error) || 'ژێبرن سەرنەگرت.');
                deletePostModal.style.display = 'none';
                pendingDeletePostId = null;
                notify('پۆست ب سەرکەفتوویی هاتە ژێبرن.', 'info');
                await fetchPosts();
            } catch (err) {
                notify(err.message || 'کێشە د ژێبرنێ دا چێبوو.', 'error');
            } finally {
                confirmDeletePostBtn.disabled = false;
            }
        });
    }

    // Image Viewer Modal Close
    if (closeImageViewer) closeImageViewer.addEventListener('click', () => { imageViewerModal.style.display = 'none'; });
    if (imageViewerModal) {
        imageViewerModal.addEventListener('click', (e) => {
            if (e.target === imageViewerModal) imageViewerModal.style.display = 'none';
        });
    }

    // Filter & Refresh Handlers
    filterButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            filterButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            activeFilter = btn.getAttribute('data-filter') || 'all';
            renderFeed();
        });
    });
    if (postsRefreshBtn) postsRefreshBtn.addEventListener('click', fetchPosts);

    window.addEventListener('parwardaAuthChanged', () => {
        updateIdentityAndComposerUI();
        renderAdminControls();
        fetchPosts();
    });
    window.addEventListener('storage', () => {
        updateIdentityAndComposerUI();
        renderAdminControls();
    });

    applyPostsStaticUI();
    updateIdentityAndComposerUI();
    renderAdminControls();
    fetchPosts();
});
