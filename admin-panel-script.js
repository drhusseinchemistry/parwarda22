// =========================================================================
// Admin Panel Master Controller (UPDATED)
// Powers: 
// 1. Teacher Submission Approvals with Multi-format Preview (PPTX, HTML, Image, PDF)
// 2. Language-aware Teacher & Content Registry
// 3. One-click Approve/Reject/Delete workflow
// 4. User subscriptions and support chat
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

    const dataStore = window.EducationalData;
    const gradesConfig = window.GRADES_CONFIG;

    function normLang(raw, fb) {
        if (typeof window.normalizeLangCode === 'function') {
            return window.normalizeLangCode(raw, fb === undefined ? 'ku_ba' : fb);
        }
        const v = String(raw || '').trim().toLowerCase();
        if (!v) return fb === undefined ? 'ku_ba' : fb;
        if (v === 'syr' || v === 'syriac' || v.includes('سریانی') || v.includes('ܣܘܪܝܝܐ')) return 'syr';
        if (v === 'ku_so' || v === 'sorani' || v === 'ckb' || v.includes('سۆرانی') || v.includes('سورانی')) return 'ku_so';
        if (v === 'ar' || v === 'arabic' || v.includes('عەرەبی') || v.includes('عربي')) return 'ar';
        if (v === 'en' || v === 'english' || v.includes('ئینگلێزی')) return 'en';
        if (v === 'ku_ba' || v === 'badini' || v === 'ku' || v.includes('بادینی')) return 'ku_ba';
        return fb === undefined ? 'ku_ba' : fb;
    }

    function getActiveAppLang() {
        if (dataStore && typeof dataStore.getActiveLanguage === 'function') {
            return normLang(dataStore.getActiveLanguage(), 'ku_ba');
        }
        return normLang(localStorage.getItem('userLanguage') || localStorage.getItem('app_active_language') || 'ku_ba', 'ku_ba');
    }

    function getLocaleForLang(code) {
        const meta = window.LANGUAGE_META && window.LANGUAGE_META[code];
        return (meta && meta.locale) || (code === 'en' ? 'en-US' : (code === 'ar' ? 'ar-IQ' : 'ku-IQ'));
    }

    function getLangBadgeText(code) {
        const active = getActiveAppLang();
        if (typeof window.getLanguageLabelText === 'function') return window.getLanguageLabelText(code, active);
        if (dataStore && typeof dataStore.getLanguageLabel === 'function') return dataStore.getLanguageLabel(code);
        return code;
    }

    const AP_UI = {
        ku_ba: {
            headerTitle: 'بەشێ ئەدمینێ گشتی (Super Admin)',
            adminDefault: 'ئەدمینێ گشتی',
            navPosts: 'پۆستێن گشتی (بەلاڤکرنا پۆستێ)',
            navHome: 'ماڵپەرێ سەرەکی',
            navTeacher: 'پەناڵی مامۆستا',
            logout: 'دەرکەفتن',
            gateTitle: 'چوونا ژوور بۆ بەشێ ئەدمینی',
            gateSub: 'بۆ وەرگرتنا مامۆستایان و پێداچوونا پۆستان، ب یوزەر و پاسوۆردێ ئەدمینی بچۆ ژوور',
            gateLoginBtn: 'چوونا ژوور وەک ئەدمین',
            gateBack: 'زڤرین بۆ ماڵپەرێ سەرەکی',
            tabApprovals: 'پێداچوون و پەسەندکرنا مامۆستایان',
            tabAiTemplate: 'قالبی پاوەرپۆینت و AI',
            tabTeachers: 'بەڕێوەبردنی مامۆستایان',
            tabUsers: 'بەکارهێنەران و بەشداری',
            tabChat: 'چات و پشتەڤانی',
            tabDrive: 'کۆگای Google Drive',
            tabCommunity: 'پێداچوونا پۆستان',
            tabStudio: 'فلاش کارت و پرسیار (AI & کۆد)',
            tabBroadcasts: 'هنارتنا ریسالان',
            pendingFilter: 'ل چاڤەڕێیێ (Pending)',
            allFilter: 'هەمی بابەت',
            noPendingTitle: 'دەستخۆش! هیچ داخوازییەکی وانە/مەلزەمە چاوەڕوان نییە.',
            noPendingSub: 'گشت وانە، پرسیار، مەلزەمە، و سلایدەکان د ڤی زمانیدا پێداچوونەوەیان بۆ کراوە.',
            pendingTeachersHead: 'داخوازیێن مامۆستایێن نوو بۆ وەرگرتنێ',
            noPostsTitle: 'چ پۆست ل چاڤەڕێیێ نینن',
            noPostsSub: 'هەمی پۆستێن قوتابیان د ڤی زمانیدا هاتینە پێداچوون.',
            langReqErr: 'تکایە زمانێ بەلاڤکرنێ هەلبژێرە (کوردی بادینی، سۆرانی، عەرەبی، ئینگلێزی، یان سریانی)!',
            branchReqErr: 'تکایە هەلبژێرە کا ئەڤ بابەتە بۆ بەشێ علمی یە یان وێژەیی!',
            branchPlaceholder: '-- علمی یان وێژەیی هەلبژێرە --',
            branchSci: 'بەشێ زانستی (علمی)',
            branchLit: 'بەشێ وێژەیی',
            branchBoth: 'هەردووک (علمی و وێژەیی)',
            cantDeleteAdmin: 'ناتوانیت هەژماری ئەدمینی سەرەکی بسڕیتەوە.',
            confirmDeleteTeacher: 'ئایا دڵنیایت لە لابردنی ئەم مامۆستایە؟',
            confirmResetTpl: 'ئایا دڵنیایت لە گەڕاندنەوەی قالبی سەرەکی بۆ ڕەنگ و شێوازی بنەڕەت؟',
            confirmDriveLogin: 'بۆ پاشەکەوتکردن لە Google Drive پێویستە ب هەژماری Google بچیە ژوورەوە. دەتەوێت پەیوەست بیت؟',
            driveNotReady: 'سیستەمی Google Drive ئامادە نییە.',
            stageWord: 'مەرحەلا',
            allStages: 'هەموو مەرحەلە',
            customSubjectOpt: '+ بابەتەکێ دی بنڤیسە...'
        },
        ku_so: {
            headerTitle: 'بەشی ئەدمینی گشتی (Super Admin)',
            adminDefault: 'ئەدمینی گشتی',
            navPosts: 'پۆستە گشتییەکان (بڵاوکردنەوە)',
            navHome: 'پەڕەی سەرەکی',
            navTeacher: 'پەناڵی مامۆستا',
            logout: 'چوونەدەرەوە',
            gateTitle: 'چوونەژوورەوە بۆ بەشی ئەدمین',
            gateSub: 'بۆ پەسەندکردنی مامۆستایان و پێداچوونەوەی پۆستەکان بە هەژماری ئەدمین بچۆ ژوورەوە',
            gateLoginBtn: 'چوونەژوورەوە وەک ئەدمین',
            gateBack: 'گەڕانەوە بۆ پەڕەی سەرەکی',
            tabApprovals: 'پێداچوونەوە و پەسەندکردنی مامۆستایان',
            tabAiTemplate: 'قاڵبی پاوەرپۆینت و AI',
            tabTeachers: 'بەڕێوەبردنی مامۆستایان',
            tabUsers: 'بەکارهێنەران و بەشداری',
            tabChat: 'چات و پشتگیری',
            tabDrive: 'کۆگای Google Drive',
            tabCommunity: 'پێداچوونەوەی پۆستەکان',
            tabStudio: 'فلاش کارت و پرسیار (AI & کۆد)',
            tabBroadcasts: 'ناردنی ڕاگەیاندنەکان',
            pendingFilter: 'لە چاوەڕوانیدا (Pending)',
            allFilter: 'هەموو بابەتەکان',
            noPendingTitle: 'دەستخۆش! هیچ داواکارییەکی وانە/مەلزەمە چاوەڕوان نییە.',
            noPendingSub: 'هەموو وانە و پرسیار و مەلزەمەکان لەم زمانەدا پێداچوونەوەیان بۆ کراوە.',
            pendingTeachersHead: 'داواکاری مامۆستا نوێیەکان بۆ وەرگرتن',
            noPostsTitle: 'هیچ پۆستێک لە چاوەڕوانیدا نییە',
            noPostsSub: 'هەموو پۆستەکانی خوێندکاران لەم زمانەدا پێداچوونەوەیان بۆ کراوە.',
            langReqErr: 'تکایە زمانی بڵاوکردنەوە هەڵبژێرە (بادینی، سۆرانی، عەرەبی، ئینگلیزی، یان سریانی)!',
            branchReqErr: 'تکایە هەڵبژێرە ئایا ئەم بابەتە بۆ بەشی زانستییە یان وێژەیی!',
            branchPlaceholder: '-- زانستی یان وێژەیی هەڵبژێرە --',
            branchSci: 'بەشی زانستی (علمی)',
            branchLit: 'بەشی وێژەیی',
            branchBoth: 'هەردووکیان (زانستی و وێژەیی)',
            cantDeleteAdmin: 'ناتوانیت هەژماری ئەدمینی سەرەکی بسڕیتەوە.',
            confirmDeleteTeacher: 'ئایا دڵنیایت لە سڕینەوەی ئەم مامۆستایە؟',
            confirmResetTpl: 'ئایا دڵنیایت لە گەڕاندنەوەی قاڵبی سەرەکی بۆ دۆخی بنەڕەت؟',
            confirmDriveLogin: 'بۆ پاشەکەوتکردن لە Google Drive پێویستە بە هەژماری Google بچیتە ژوورەوە. دەتەوێت پەیوەست ببیت؟',
            driveNotReady: 'سیستەمی Google Drive ئامادە نییە.',
            stageWord: 'قۆناغی',
            allStages: 'هەموو قۆناغەکان',
            customSubjectOpt: '+ بابەتێکی تر بنووسە...'
        },
        ar: {
            headerTitle: 'لوحة تحكم المشرف العام (Super Admin)',
            adminDefault: 'المشرف العام',
            navPosts: 'المنشورات العامة (نشر منشور)',
            navHome: 'الصفحة الرئيسية',
            navTeacher: 'لوحة المعلم',
            logout: 'تسجيل الخروج',
            gateTitle: 'تسجيل الدخول إلى لوحة المشرف',
            gateSub: 'لمراجعة المعلمين والمنشورات، يرجى تسجيل الدخول بحساب المشرف',
            gateLoginBtn: 'دخول كمشرف عام',
            gateBack: 'العودة إلى الرئيسية',
            tabApprovals: 'مراجعة واعتماد المعلمين',
            tabAiTemplate: 'قالب البوربوينت والذكاء الاصطناعي',
            tabTeachers: 'إدارة المعلمين',
            tabUsers: 'المستخدمون والاشتراكات',
            tabChat: 'الدردشة والدعم',
            tabDrive: 'نسخ Google Drive الاحتياطية',
            tabCommunity: 'مراجعة المنشورات',
            tabStudio: 'البطاقات والاختبارات (AI & كود)',
            tabBroadcasts: 'إرسال الإشعارات والرسائل',
            pendingFilter: 'قيد الانتظار (Pending)',
            allFilter: 'كل العناصر',
            noPendingTitle: 'أحسنت! لا توجد طلبات معلقة في هذه اللغة.',
            noPendingSub: 'تمت مراجعة جميع الدروس والملخصات والأسئلة لهذه اللغة.',
            pendingTeachersHead: 'طلبات المعلمين الجدد بانتظار الموافقة',
            noPostsTitle: 'لا توجد منشورات معلقة',
            noPostsSub: 'تمت مراجعة جميع منشورات الطلاب لهذه اللغة.',
            langReqErr: 'يرجى تحديد لغة النشر (باديني، سوراني، العربية، الإنجليزية، أو السريانية)!',
            branchReqErr: 'يرجى تحديد الفرع (علمي أم أدبي) للصفوف ١٠ - ١٢!',
            branchPlaceholder: '-- اختر الفرع (علمي / أدبي) --',
            branchSci: 'الفرع العلمي',
            branchLit: 'الفرع الأدبي',
            branchBoth: 'كلا الفرعين (علمي وأدبي)',
            cantDeleteAdmin: 'لا يمكن حذف حساب المشرف العام الرئيسي.',
            confirmDeleteTeacher: 'هل أنت متأكد من إزالة هذا المعلم؟',
            confirmResetTpl: 'هل أنت متأكد من إعادة القالب الرئيسي إلى الإعدادات الافتراضية؟',
            confirmDriveLogin: 'للحفظ في Google Drive يلزم تسجيل الدخول بحساب Google. هل تريد المتابعة؟',
            driveNotReady: 'خدمة Google Drive غير جاهزة حالياً.',
            stageWord: 'المرحلة',
            allStages: 'جميع المراحل',
            customSubjectOpt: '+ كتابة مادة أخرى...'
        },
        en: {
            headerTitle: 'Super Admin Control Panel',
            adminDefault: 'Super Admin',
            navPosts: 'Community Posts (Publish)',
            navHome: 'Home Page',
            navTeacher: 'Teacher Dashboard',
            logout: 'Log Out',
            gateTitle: 'Admin Panel Sign In',
            gateSub: 'Sign in with your Super Admin credentials to review teachers and submissions',
            gateLoginBtn: 'Sign In as Admin',
            gateBack: 'Back to Home',
            tabApprovals: 'Teacher & Content Approvals',
            tabAiTemplate: 'PowerPoint & AI Template',
            tabTeachers: 'Teachers Management',
            tabUsers: 'Users & Subscriptions',
            tabChat: 'Chat & Support',
            tabDrive: 'Google Drive Backups',
            tabCommunity: 'Community Moderation',
            tabStudio: 'Flashcards & Quizzes Studio',
            tabBroadcasts: 'Broadcasts & Push Alerts',
            pendingFilter: 'Pending Review',
            allFilter: 'All Items',
            noPendingTitle: 'All caught up! No pending requests in this language.',
            noPendingSub: 'All lessons, quizzes, handouts, and slides for this language have been reviewed.',
            pendingTeachersHead: 'New Teacher Applications Pending Approval',
            noPostsTitle: 'No pending community posts',
            noPostsSub: 'All student and user posts for this language have been reviewed.',
            langReqErr: 'Please select a publishing language (Badini, Sorani, Arabic, English, or Syriac)!',
            branchReqErr: 'Please choose Scientific or Literary branch for Grades 10–12!',
            branchPlaceholder: '-- Select Branch (Scientific / Literary) --',
            branchSci: 'Scientific Branch',
            branchLit: 'Literary Branch',
            branchBoth: 'Both (Scientific & Literary)',
            cantDeleteAdmin: 'Cannot delete the primary Super Admin account.',
            confirmDeleteTeacher: 'Are you sure you want to remove this teacher?',
            confirmResetTpl: 'Reset the master PowerPoint & AI template to defaults?',
            confirmDriveLogin: 'Sign in with Google to save templates to Google Drive. Continue?',
            driveNotReady: 'Google Drive service is not ready.',
            stageWord: 'Stage',
            allStages: 'All Stages',
            customSubjectOpt: '+ Enter another subject...'
        },
        syr: {
            headerTitle: 'ܦܢܝܬܐ ܕܡܕܒܪܢܐ ܓܘܢܝܐ (Super Admin)',
            adminDefault: 'ܡܕܒܪܢܐ ܓܘܢܝܐ',
            navPosts: 'ܦܘܣܬ̈ܐ ܓܘܢܝ̈ܐ',
            navHome: 'ܦܐܬܐ ܪܝܫܝܬܐ',
            navTeacher: 'ܠܘܚܐ ܕܡܠܦܢܐ',
            logout: 'ܢܦܩܬܐ',
            gateTitle: 'ܥܠܠܐ ܠܦܢܝܬܐ ܕܡܕܒܪܢܐ',
            gateSub: 'ܥܘܠ ܒܚܘܫܒܢܐ ܕܡܕܒܪܢܐ ܠܡܒܩܪܘ ܡܠܦܢ̈ܐ ܘܦܘܣܬ̈ܐ',
            gateLoginBtn: 'ܥܘܠ ܐܝܟ ܡܕܒܪܢܐ',
            gateBack: 'ܕܥܪܬܐ ܠܦܐܬܐ ܪܝܫܝܬܐ',
            tabApprovals: 'ܒܘܩܪܐ ܘܩܒܠܬܐ ܕܡܠܦܢ̈ܐ',
            tabAiTemplate: 'ܩܠܒܐ ܕܦܐܘܪܦܘܝܢܬ ܘ AI',
            tabTeachers: 'ܡܕܒܪܢܘܬܐ ܕܡܠܦܢ̈ܐ',
            tabUsers: 'ܡܦܠܚܢ̈ܐ ܘܫܘܬܦܘܬܐ',
            tabChat: 'ܡܡܠܠܐ ܘܣܢܝܩܘܬܐ',
            tabDrive: 'ܢܛܝܪܘܬܐ ܕ Google Drive',
            tabCommunity: 'ܒܘܩܪܐ ܕܦܘܣܬ̈ܐ',
            tabStudio: 'ܦܠܫ ܟܪܬ ܘܫܘܐܠ̈ܐ (AI)',
            tabBroadcasts: 'ܫܕܪܬܐ ܕܐܓܪ̈ܬܐ',
            pendingFilter: 'ܒܣܒܪܐ (Pending)',
            allFilter: 'ܟܠܗܘܢ ܡܠܘ̈ܐܐ',
            noPendingTitle: 'ܫܦܝܪ! ܠܝܬ ܒܥܘܬ̈ܐ ܒܣܒܪܐ ܒܗܢܐ ܠܫܢܐ.',
            noPendingSub: 'ܟܠܗܘܢ ܕܪ̈ܫܐ ܘܫܘܐܠ̈ܐ ܕܗܢܐ ܠܫܢܐ ܐܬܒܩܪܘ.',
            pendingTeachersHead: 'ܒܥܘܬ̈ܐ ܕܡܠܦܢ̈ܐ ܚܕ̈ܬܐ ܠܩܒܠܬܐ',
            noPostsTitle: 'ܠܝܬ ܦܘܣܬ̈ܐ ܒܣܒܪܐ',
            noPostsSub: 'ܟܠܗܘܢ ܦܘܣܬ̈ܐ ܕܝܠܘܦ̈ܐ ܒܗܢܐ ܠܫܢܐ ܐܬܒܩܪܘ.',
            langReqErr: 'ܒܒܥܘ ܓܒܝ ܠܫܢܐ ܕܦܪܣܬܐ (ܒܗܕܝܢܝ، ܣܘܪܢܝ، ܥܪܒܝܐ، ܐܢܓܠܝܙܝ، ܐܘ ܣܘܪܝܝܐ)!',
            branchReqErr: 'ܒܒܥܘ ܓܒܝ ܦܣܘܩܐ (علمي ܐܘ وێژەیی)!',
            branchPlaceholder: '-- ܓܒܝ ܦܣܘܩܐ (علمي / وێژەیی) --',
            branchSci: 'ܦܣܘܩܐ ܕܝܘܠܦܢܐ (علمي)',
            branchLit: 'ܦܣܘܩܐ ܕܣܦܪܝܘܬܐ (وێژەیی)',
            branchBoth: 'ܬܪܝܗܘܢ (علمي ܘ وێژەیی)',
            cantDeleteAdmin: 'ܠܐ ܡܨܝܬ ܠܡܫܝܓ ܚܘܫܒܢܐ ܕܡܕܒܪܢܐ ܪܝܫܝܐ.',
            confirmDeleteTeacher: 'ܫܪܝܪܐܝܬ ܒܥܝܬ ܠܡܫܝܓ ܠܗܢܐ ܡܠܦܢܐ؟',
            confirmResetTpl: 'ܫܪܝܪܐܝܬ ܒܥܝܬ ܠܡܗܦܟܘ ܩܠܒܐ ܠܫܪܫܐ؟',
            confirmDriveLogin: 'ܠܢܛܪܘܬܐ ܒ Google Drive ܘܠܐ ܕܬܥܘܠ ܒܚܘܫܒܢܐ ܕ Google. ܢܡܫܟ؟',
            driveNotReady: 'Google Drive ܠܐ ܡܛܝܒܐ ܗܫܐ.',
            stageWord: 'ܫܟܒܬܐ',
            allStages: 'ܟܠܗܝܢ ܫܟܒ̈ܬܐ',
            customSubjectOpt: '+ ܟܬܘܒ ܡܠܘܐܐ ܐܚܪܢܐ...'
        }
    };

    function apt(key, vars) {
        const lang = getActiveAppLang();
        const dict = AP_UI[lang] || AP_UI.ku_ba;
        let s = dict[key] || AP_UI.ku_ba[key] || '';
        if (vars && typeof s === 'string') {
            Object.keys(vars).forEach(k => { s = s.replace(new RegExp(`\\{${k}\\}`, 'g'), String(vars[k])); });
        }
        return s;
    }

    function applyAdminPanelTranslations() {
        const active = getActiveAppLang();
        const langSelHeader = document.getElementById('ap-lang-select');
        if (langSelHeader) langSelHeader.value = active;
        if (typeof window.applyGlobalTranslations === 'function') {
            window.applyGlobalTranslations(active);
        }
        const setHtml = (sel, iconHtml, txt) => {
            const el = document.querySelector(sel);
            if (el) el.innerHTML = `${iconHtml} ${txt}`;
        };
        const ht = document.getElementById('ap-header-title');
        if (ht) ht.textContent = apt('headerTitle');
        const np = document.getElementById('ap-nav-posts');
        if (np) np.innerHTML = `<i class="fas fa-newspaper"></i> ${apt('navPosts')}`;
        const nh = document.getElementById('ap-nav-home');
        if (nh) nh.innerHTML = `<i class="fas fa-home"></i> ${apt('navHome')}`;
        const nt = document.getElementById('ap-nav-teacher');
        if (nt) nt.innerHTML = `<i class="fas fa-chalkboard-teacher"></i> ${apt('navTeacher')}`;
        const lo = document.getElementById('admin-logout-btn');
        if (lo) lo.innerHTML = `<i class="fas fa-sign-out-alt"></i> ${apt('logout')}`;
        const gt = document.getElementById('ap-gate-title');
        if (gt) gt.textContent = apt('gateTitle');
        const gs = document.getElementById('ap-gate-subtitle');
        if (gs) gs.textContent = apt('gateSub');
        const gl = document.getElementById('ap-login-submit-btn');
        if (gl) gl.innerHTML = `<i class="fas fa-unlock"></i> ${apt('gateLoginBtn')}`;
        const gb = document.getElementById('ap-gate-back');
        if (gb) gb.innerHTML = `<i class="fas fa-arrow-${active === 'en' ? 'left' : 'right'}"></i> ${apt('gateBack')}`;

        // Update nav tabs preserving pill badges
        const tabMap = {
            'approvals-view': ['<i class="fas fa-clipboard-check"></i>', 'tabApprovals', 'pending-badge-count'],
            'ai-template-view': ['<i class="fas fa-magic" style="color:#00b4d8;"></i>', 'tabAiTemplate', null],
            'teachers-mgmt-view': ['<i class="fas fa-users-cog"></i>', 'tabTeachers', 'teachers-pending-badge'],
            'user-management-view': ['<i class="fas fa-user-friends"></i>', 'tabUsers', null],
            'admin-chat-view': ['<i class="fas fa-comments"></i>', 'tabChat', null],
            'drive-backups-view': ['<i class="fab fa-google-drive"></i>', 'tabDrive', null],
            'community-posts-view': ['<i class="fas fa-newspaper" style="color:#ea580c;"></i>', 'tabCommunity', 'community-pending-badge'],
            'study-studio-view': ['<i class="fas fa-clone"></i>', 'tabStudio', null],
            'admin-broadcasts-view': ['<i class="fas fa-bullhorn"></i>', 'tabBroadcasts', 'broadcasts-count-badge']
        };
        Object.keys(tabMap).forEach(view => {
            const btn = document.querySelector(`.admin-tab[data-view="${view}"]`);
            if (!btn) return;
            const [iconHtml, key, pillId] = tabMap[view];
            const pill = pillId ? document.getElementById(pillId) : null;
            const pillHtml = pill ? pill.outerHTML : '';
            btn.innerHTML = `${iconHtml} ${apt(key)} ${pillHtml}`;
        });

        const fPending = document.querySelector('.filter-approval-btn[data-filter="pending"]');
        if (fPending) fPending.textContent = apt('pendingFilter');
        const fAll = document.querySelector('.filter-approval-btn[data-filter="all"]');
        if (fAll) fAll.textContent = apt('allFilter');
        const cfPending = document.querySelector('.ap-community-filter-btn[data-filter="pending"]');
        if (cfPending) cfPending.textContent = apt('pendingFilter');
        const cfAll = document.querySelector('.ap-community-filter-btn[data-filter="all"]');
        if (cfAll) cfAll.textContent = apt('allFilter');
    }

    const apLangSelect = document.getElementById('ap-lang-select');
    if (apLangSelect) {
        apLangSelect.value = getActiveAppLang();
        apLangSelect.addEventListener('change', (e) => {
            const nextLang = normLang(e.target.value, 'ku_ba');
            if (typeof window.switchAppLanguage === 'function') {
                window.switchAppLanguage(nextLang);
            } else {
                localStorage.setItem('userLanguage', nextLang);
                window.dispatchEvent(new CustomEvent('languageChanged', { detail: { lang: nextLang } }));
            }
        });
    }

    const loginGate = document.getElementById('ap-admin-login-gate');
    const loginForm = document.getElementById('ap-admin-login-form');
    const loginUsernameInput = document.getElementById('ap-login-username');
    const loginPasswordInput = document.getElementById('ap-login-password');
    const loginErrorEl = document.getElementById('ap-login-error');
    const loginSubmitBtn = document.getElementById('ap-login-submit-btn');

    function updateAdminHeaderAccountUI() {
        const el = document.getElementById('admin-header-user-info');
        if (!el) return;
        const cfUser = (window.CloudflareLessons && typeof window.CloudflareLessons.getCurrentUser === 'function')
            ? window.CloudflareLessons.getCurrentUser()
            : null;
        let profile = null;
        let stored = null;
        try {
            profile = JSON.parse(localStorage.getItem('app_user_profile') || 'null');
            stored = JSON.parse(localStorage.getItem('app_logged_in_user') || 'null');
        } catch (e) {}

        const name = (cfUser && cfUser.full_name) || (profile && profile.name) || (stored && stored.displayName) || apt('adminDefault');
        const username = (cfUser && cfUser.username) || (profile && profile.username) || (stored && stored.username) || '';
        el.textContent = username ? `@${username} • ${name}` : name;
    }

    let isAdminPanelInitialized = false;
    function startAdminPanel() {
        applyAdminPanelTranslations();
        updateAdminHeaderAccountUI();
        if (isAdminPanelInitialized) return;
        isAdminPanelInitialized = true;
        if (loginGate) loginGate.style.display = 'none';
        document.body.classList.add('admin-mode');
        renderApprovals();
        renderTeachersManagement();
        renderUserAccounts();
        loadAiTemplateConfig();
        loadAdminCommunityPosts();
        initStudyStudio();
        initAdminBroadcasts();
        window.dispatchEvent(new CustomEvent('apAdminReady'));
    }
    window.addEventListener('parwardaAuthChanged', updateAdminHeaderAccountUI);
    window.addEventListener('languageChanged', () => {
        applyAdminPanelTranslations();
        updateAdminHeaderAccountUI();
        if (isAdminPanelInitialized) {
            renderApprovals();
            renderTeachersManagement();
            renderUserAccounts();
            loadAdminCommunityPosts();
        }
    });

    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const username = loginUsernameInput ? loginUsernameInput.value.trim() : '';
            const password = loginPasswordInput ? loginPasswordInput.value : '';
            if (loginErrorEl) loginErrorEl.style.display = 'none';
            if (loginSubmitBtn) {
                loginSubmitBtn.disabled = true;
                loginSubmitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> چاڤەڕێ بە...';
            }
            try {
                if (window.CloudflareLessons && typeof window.CloudflareLessons.loginAccount === 'function') {
                    const loggedUser = await window.CloudflareLessons.loginAccount({ username, password });
                    if (!loggedUser || loggedUser.role !== 'admin') {
                        throw new Error('تەنێ ئەدمین دشێت بچیتە د ڤی بەشی دا.');
                    }
                } else {
                    throw new Error('یوزەرنەیم یان پاسوۆرد خەلەتە.');
                }
                startAdminPanel();
            } catch (err) {
                if (loginErrorEl) {
                    loginErrorEl.textContent = err.message || 'یوزەرنەیم یان پاسوۆرد خەلەتە.';
                    loginErrorEl.style.display = 'block';
                }
            } finally {
                if (loginSubmitBtn) {
                    loginSubmitBtn.disabled = false;
                    loginSubmitBtn.innerHTML = '<i class="fas fa-unlock"></i> چوونا ژوور وەک ئەدمین';
                }
            }
        });
    }

    // Navigation Tabs
    const adminTabs = document.querySelectorAll('.admin-tab');
    const contentViews = document.querySelectorAll('.content-view');

    adminTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            adminTabs.forEach(t => t.classList.remove('active'));
            contentViews.forEach(v => v.style.display = 'none');

            tab.classList.add('active');
            const targetViewId = tab.getAttribute('data-view');
            const targetView = document.getElementById(targetViewId);
            if (targetView) targetView.style.display = 'block';
        });
    });

    // Logout — clears full session and returns to Home Auth Gate (Guest / Create Account / Login)
    const logoutBtn = document.getElementById('admin-logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
            try {
                if (window.GoogleDriveService && typeof window.GoogleDriveService.signOut === 'function') {
                    await window.GoogleDriveService.signOut();
                }
                if (window.CloudflareAuth && typeof window.CloudflareAuth.signOut === 'function') {
                    await window.CloudflareAuth.signOut();
                }
            } catch (e) {}

            if (window.CloudflareLessons && typeof window.CloudflareLessons.logoutUser === 'function') {
                window.CloudflareLessons.logoutUser({ skipRedirect: true });
            }
            [
                'parwarda_token',
                'token',
                'parwarda_user',
                'parwarda_cf_user',
                'app_logged_in_user',
                'app_user_profile',
                'app_learn_current_teacher',
                'app_learn_user_role',
                'parwarda_admin_unlocked',
                'is_admin_mode_active'
            ].forEach(k => {
                try { localStorage.removeItem(k); } catch (e) {}
            });
            window.location.href = 'index.html';
        });
    }

    // ==========================================
    // 1. APPROVALS WORKFLOW (SUBMISSIONS REVIEW)
    // ==========================================
    const approvalsListContainer = document.getElementById('approvals-list-container');
    const pendingBadgeCount = document.getElementById('pending-badge-count');
    const filterApprovalButtons = document.querySelectorAll('.filter-approval-btn');
    let currentApprovalFilter = 'pending';

    filterApprovalButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            filterApprovalButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentApprovalFilter = btn.getAttribute('data-filter');
            renderApprovals();
        });
    });

    const pendingTeachersBox = document.getElementById('pending-teachers-requests-box');
    const teachersPendingBadge = document.getElementById('teachers-pending-badge');

    function formatTeacherScopeHtml(t) {
        const allDepts = (typeof dataStore.getUniversityDepartments === 'function')
            ? dataStore.getUniversityDepartments()
            : (window.UNIVERSITY_DEPARTMENTS || []);
        const deptMap = new Map(allDepts.map(d => [String(d.id), (d.universityName ? d.universityName + ' • ' : '') + (d.deptName || d.nameKu || d.name || d.id)]));
        const gradeMap = new Map((gradesConfig || []).map(g => [String(g.id), g.name || g.id]));
        const tGrades = Array.isArray(t.grades) ? t.grades.map(String).filter(g => g && g !== 'univ') : [];
        const tDepts = Array.isArray(t.departments) ? t.departments.map(String).filter(Boolean) : [];
        const tStages = Array.isArray(t.stages) ? t.stages.map(String).filter(Boolean) : [];

        const chips = [];
        if (tGrades.length > 0) {
            const labels = tGrades.includes('all') ? ['هەموو پۆلێن قوتابخانێ'] : tGrades.map(g => gradeMap.get(g) || ('پۆلا ' + g));
            chips.push(`<span style="background:rgba(37,99,235,0.1); color:#2563eb; padding:2px 8px; border-radius:8px; font-size:0.74rem; font-weight:700;"><i class="fas fa-school"></i> قوتابخانە: ${labels.join('، ')}</span>`);
        }
        if (tDepts.length > 0) {
            let labels;
            if (tDepts.includes('all')) {
                labels = ['هەموو بەشێن زانکۆ/پەیمانگەهێ'];
            } else if (tDepts.length > 6) {
                labels = tDepts.slice(0, 6).map(d => deptMap.get(d) || d);
                labels.push(`+ ${tDepts.length - 6} بەشێن دی`);
            } else {
                labels = tDepts.map(d => deptMap.get(d) || d);
            }
            chips.push(`<span style="background:rgba(124,58,237,0.12); color:#7c3aed; padding:2px 8px; border-radius:8px; font-size:0.74rem; font-weight:700;"><i class="fas fa-university"></i> بەش: ${labels.join('، ')}</span>`);
        }
        if (tStages.length > 0 && tDepts.length > 0) {
            chips.push(`<span style="background:rgba(14,165,233,0.12); color:#0284c7; padding:2px 8px; border-radius:8px; font-size:0.74rem; font-weight:700;"><i class="fas fa-layer-group"></i> مەرحەلە: ${tStages.join('، ')}</span>`);
        }
        if (tDepts.length > 0) {
            const canAdd = t.canAddDeptSubjects !== false;
            chips.push(`<span style="background:${canAdd ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.12)'}; color:${canAdd ? '#059669' : '#dc2626'}; padding:2px 8px; border-radius:8px; font-size:0.74rem; font-weight:700;"><i class="fas fa-${canAdd ? 'plus-circle' : 'ban'}"></i> زێدەکرنا بابەتان: ${canAdd ? 'ڕێپێدای ✓' : 'قەدەغە'}</span>`);
        }
        if (chips.length === 0) {
            chips.push(`<span style="background:rgba(245,158,11,0.12); color:#d97706; padding:2px 8px; border-radius:8px; font-size:0.74rem; font-weight:700;">چ پۆل یان بەش نەهاتینە دیارکرن</span>`);
        }
        return `<div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:6px;">${chips.join('')}</div>`;
    }

    function syncTeacherWithCloudflare(teacherObj, action, perms) {
        if (!teacherObj) return Promise.resolve();
        const token = localStorage.getItem('parwarda_token') || localStorage.getItem('token') || '';
        const cfWorkerUrl = 'https://parwarda-api.hussein-zebary-chemistry96.workers.dev';
        if (!token || !teacherObj.cfUserId) return Promise.resolve();
        return fetch(cfWorkerUrl + '/api/admin/approve', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
            body: JSON.stringify({ table: 'users', id: Number(teacherObj.cfUserId), action: action })
        }).then(() => {
            if (typeof window.apReloadCfUsers === 'function') window.apReloadCfUsers();
        }).catch(() => {});
    }

    function renderPendingTeacherRequestsBox() {
        const activeLang = getActiveAppLang();
        const allPendingTeachers = dataStore.getPendingTeachers ? dataStore.getPendingTeachers() : [];
        const pendingTeachers = allPendingTeachers.filter(t => normLang(t.lang || t.dialect, 'ku_ba') === activeLang);
        if (teachersPendingBadge) {
            if (pendingTeachers.length > 0) {
                teachersPendingBadge.textContent = pendingTeachers.length;
                teachersPendingBadge.style.display = 'inline-block';
            } else {
                teachersPendingBadge.style.display = 'none';
            }
        }
        if (!pendingTeachersBox) return;

        if (pendingTeachers.length === 0) {
            pendingTeachersBox.innerHTML = '';
            return;
        }

        const schoolGradesList = (gradesConfig || []).filter(g => g.id !== 'univ');
        const allDepts = (typeof dataStore.getUniversityDepartments === 'function')
            ? dataStore.getUniversityDepartments()
            : (window.UNIVERSITY_DEPARTMENTS || []);
        const univDepts = allDepts.filter(d => d.category !== 'polytechnic');
        const instDepts = allDepts.filter(d => d.category === 'polytechnic');
        const pendUnivPickers = {};
        const pendInstPickers = {};

        pendingTeachersBox.innerHTML = `
            <div style="background:rgba(245,158,11,0.08); border:1.5px solid rgba(245,158,11,0.35); border-radius:16px; padding:18px; text-align:start;">
                <h3 style="margin:0 0 12px; font-size:1.15rem; color:#d97706; display:flex; align-items:center; gap:8px;">
                    <i class="fas fa-user-plus"></i> ${apt('pendingTeachersHead')} (${pendingTeachers.length})
                </h3>
                ${pendingTeachers.map(t => {
                    const tLang = normLang(t.lang || t.dialect, 'ku_ba');
                    const reqGrades = Array.isArray(t.grades) ? t.grades.map(String) : [];
                    const reqStages = Array.isArray(t.stages) ? t.stages.map(String) : [];
                    const reqCanAddSub = t.canAddDeptSubjects !== false;
                    return `
                    <div class="approval-card" data-pending-teacher-id="${t.id}" style="margin-bottom:12px; border-inline-start-color:#f59e0b; padding:14px 16px;">
                        <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px;">
                            <div style="flex:1; min-width:240px;">
                                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:4px;">
                                    <strong style="font-size:1.05rem;">${t.name}</strong>
                                    <span style="background:rgba(138,43,226,0.12); color:#7209b7; font-size:0.78rem; padding:2px 8px; border-radius:8px; font-weight:bold;">
                                        ${t.subject || 'کیمیا'}
                                    </span>
                                    <span style="background:rgba(14,165,233,0.14); color:#0369a1; font-size:0.76rem; padding:2px 8px; border-radius:8px; font-weight:bold;">
                                        ${getLangBadgeText(tLang)}
                                    </span>
                                    <span style="background:rgba(245,158,11,0.15); color:#d97706; font-size:0.75rem; padding:2px 8px; border-radius:8px; font-weight:bold;">
                                        ⏳
                                    </span>
                                </div>
                                <div style="font-size:0.84rem; color:var(--secondary-text);">
                                    ${t.username ? `<span style="margin-left:10px; direction:ltr; display:inline-block;">@${t.username}</span>` : ''}
                                    ${t.phone ? `<span style="margin-left:10px;"><i class="fas fa-phone"></i> <span style="direction:ltr; display:inline-block;">${t.phone}</span></span>` : ''}
                                    ${t.email ? `<span style="margin-left:10px;"><i class="fas fa-envelope"></i> ${t.email}</span>` : ''}
                                    ${t.bio ? `<span><i class="fas fa-info-circle"></i> ${t.bio}</span>` : ''}
                                </div>
                                ${formatTeacherScopeHtml(t)}

                                <details style="margin-top:10px; background:var(--background-color); border:1px solid var(--border-color); border-radius:10px; padding:8px 12px;">
                                    <summary style="cursor:pointer; font-size:0.82rem; font-weight:700; color:var(--blue-accent);">
                                        <i class="fas fa-sliders-h"></i> دیارکرن / دەستکاریا پۆل و بەشێن ڕێپێدای بەری وەرگرتنێ
                                    </summary>
                                    <div style="margin-top:10px; display:flex; flex-direction:column; gap:10px; font-size:0.78rem;">
                                        <div>
                                            <div style="font-weight:700; margin-bottom:4px; color:#2563eb;">پۆلێن قوتابخانێ:</div>
                                            <div style="display:flex; flex-wrap:wrap; gap:6px;">
                                                ${schoolGradesList.map(g => `
                                                    <label style="display:inline-flex; align-items:center; gap:4px; padding:3px 7px; border-radius:7px; border:1px solid var(--border-color); cursor:pointer;">
                                                        <input type="checkbox" class="pend-grade-cb" value="${g.id}" ${reqGrades.includes(String(g.id)) ? 'checked' : ''}>
                                                        <span>${g.name}</span>
                                                    </label>
                                                `).join('')}
                                            </div>
                                        </div>
                                        <div>
                                            <div style="font-weight:700; margin-bottom:4px; color:#7c3aed;">بەشێن زانکۆیێ (ئێکەم جار زانکۆ، پاش بەش):</div>
                                            <div class="pend-univ-picker"></div>
                                        </div>
                                        <div>
                                            <div style="font-weight:700; margin-bottom:4px; color:#0284c7;">بەشێن پەیمانگەها تەکنیکی (ئێکەم جار پەیمانگا، پاش بەش):</div>
                                            <div class="pend-inst-picker"></div>
                                        </div>
                                        <div>
                                            <div style="font-weight:700; margin-bottom:4px;">مەرحەلە (Stages):</div>
                                            <div style="display:flex; flex-wrap:wrap; gap:8px;">
                                                ${['1','2','3','4','5','6'].map(st => `
                                                    <label style="display:inline-flex; align-items:center; gap:4px; padding:3px 8px; border-radius:7px; border:1px solid var(--border-color); cursor:pointer;">
                                                        <input type="checkbox" class="pend-stage-cb" value="${st}" ${reqStages.includes(st) ? 'checked' : ''}>
                                                        <span>مەرحەلا ${st}</span>
                                                    </label>
                                                `).join('')}
                                            </div>
                                        </div>
                                        <label style="display:flex; align-items:center; gap:7px; padding-top:6px; border-top:1px dashed var(--border-color); font-weight:700; color:#0ea5e9; cursor:pointer;">
                                            <input type="checkbox" class="pend-can-add-sub-cb" ${reqCanAddSub ? 'checked' : ''}>
                                            <span>رێپێدانا زێدەکرنا بابەتان دناڤ مەرحەلێن خۆ دا</span>
                                        </label>
                                    </div>
                                </details>
                            </div>
                            <div class="action-btn-group">
                                <button type="button" class="btn-approve-action btn-approve-teacher-req" data-id="${t.id}">
                                    <i class="fas fa-check-circle"></i> وەربگرە وەک مامۆستا ✅
                                </button>
                                <button type="button" class="btn-reject-action btn-reject-teacher-req" data-id="${t.id}">
                                    <i class="fas fa-times-circle"></i> ڕەتکردنەوە
                                </button>
                            </div>
                        </div>
                    </div>
                `;}).join('')}
            </div>
        `;

        pendingTeachers.forEach(t => {
            const cardEl = pendingTeachersBox.querySelector(`[data-pending-teacher-id="${CSS.escape ? CSS.escape(String(t.id)) : String(t.id)}"]`);
            if (!cardEl || typeof dataStore.mountDepartmentPicker !== 'function') return;
            const reqDepts = Array.isArray(t.departments) ? t.departments.map(String) : [];
            const uEl = cardEl.querySelector('.pend-univ-picker');
            const iEl = cardEl.querySelector('.pend-inst-picker');
            if (uEl) {
                pendUnivPickers[t.id] = dataStore.mountDepartmentPicker(uEl, {
                    mode: 'multi',
                    categoryFilter: 'university',
                    selectedDeptIds: reqDepts.filter(id => univDepts.some(d => d.id === id))
                });
            }
            if (iEl) {
                pendInstPickers[t.id] = dataStore.mountDepartmentPicker(iEl, {
                    mode: 'multi',
                    categoryFilter: 'institute',
                    selectedDeptIds: reqDepts.filter(id => instDepts.some(d => d.id === id))
                });
            }
        });

        pendingTeachersBox.querySelectorAll('.btn-approve-teacher-req').forEach(btn => {
            btn.addEventListener('click', () => {
                const tid = btn.getAttribute('data-id');
                const cardEl = btn.closest('[data-pending-teacher-id]');
                let overrides = null;
                if (cardEl) {
                    const checkedGrades = Array.from(cardEl.querySelectorAll('.pend-grade-cb:checked')).map(cb => cb.value);
                    const uSel = pendUnivPickers[tid] ? pendUnivPickers[tid].getSelected() : [];
                    const iSel = pendInstPickers[tid] ? pendInstPickers[tid].getSelected() : [];
                    const checkedDepts = Array.from(new Set([...uSel, ...iSel]));
                    const checkedStages = Array.from(cardEl.querySelectorAll('.pend-stage-cb:checked')).map(cb => cb.value);
                    const canAddSubCb = cardEl.querySelector('.pend-can-add-sub-cb');
                    const canAddDeptSubjects = canAddSubCb ? Boolean(canAddSubCb.checked) : true;
                    const finalGrades = checkedDepts.length > 0 && !checkedGrades.includes('univ')
                        ? [...checkedGrades, 'univ']
                        : checkedGrades;
                    const instTypes = [];
                    if (checkedGrades.filter(g => g !== 'univ').length > 0) instTypes.push('school');
                    if (checkedDepts.some(id => univDepts.some(d => d.id === id))) instTypes.push('university');
                    if (checkedDepts.some(id => instDepts.some(d => d.id === id))) instTypes.push('institute');
                    overrides = {
                        institutionType: instTypes.length > 1 ? 'all' : (instTypes[0] || 'school'),
                        grades: finalGrades,
                        departments: checkedDepts,
                        stages: checkedStages,
                        canAddDeptSubjects
                    };
                }
                const approved = dataStore.approveTeacher(tid, overrides);
                syncTeacherWithCloudflare(approved, 'approve', overrides);
                renderApprovals();
                renderTeachersManagement();
            });
        });

        pendingTeachersBox.querySelectorAll('.btn-reject-teacher-req').forEach(btn => {
            btn.addEventListener('click', () => {
                const tid = btn.getAttribute('data-id');
                const rejected = dataStore.rejectTeacher(tid);
                syncTeacherWithCloudflare(rejected, 'revoke');
                renderApprovals();
                renderTeachersManagement();
            });
        });
    }

    function renderApprovals() {
        renderPendingTeacherRequestsBox();
        const activeLang = getActiveAppLang();

        let allPending = dataStore.getPendingSubmissions().filter(it => normLang(it.lang || it.dialect, 'ku_ba') === activeLang);
        let items = [];
        if (currentApprovalFilter === 'pending') {
            items = allPending;
        } else {
            const vids = dataStore.getAllVideos(false, null, true).map(v => ({ ...v, type: 'video' }));
            const qzs = dataStore.getAllQuizzes(false, null, true).map(q => ({ ...q, type: 'quiz' }));
            const mlzs = dataStore.getAllMalzamas(false, null, true).map(m => ({ ...m, type: 'malzama' }));
            const fcs = (typeof dataStore.getAllFlashcards === 'function' ? dataStore.getAllFlashcards(false, null, true) : []).map(c => ({ ...c, type: 'flashcard' }));
            items = [...vids, ...qzs, ...mlzs, ...fcs]
                .filter(it => normLang(it.lang || it.dialect, 'ku_ba') === activeLang)
                .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        }

        const pendingTeachersCount = (dataStore.getPendingTeachers ? dataStore.getPendingTeachers() : [])
            .filter(t => normLang(t.lang || t.dialect, 'ku_ba') === activeLang).length;
        const pendingOnlyCount = allPending.length;
        pendingBadgeCount.textContent = pendingOnlyCount + pendingTeachersCount;

        if (items.length === 0) {
            approvalsListContainer.innerHTML = `
                <div style="text-align:center; padding: 50px; background:var(--surface-color); border-radius:14px; border:1px solid var(--border-color); color:var(--secondary-text);">
                    <i class="fas fa-check-double" style="font-size: 3rem; color: #28a745; margin-bottom: 15px;"></i>
                    <h3>${apt('noPendingTitle')}</h3>
                    <p>${apt('noPendingSub')}</p>
                </div>
            `;
            return;
        }

        approvalsListContainer.innerHTML = items.map(item => {
            const gradeName = (dataStore && typeof dataStore.getLocalizedGradeName === 'function')
                ? dataStore.getLocalizedGradeName(item.grade, activeLang)
                : ((gradesConfig.find(g => g.id === String(item.grade)) || {}).name || String(item.grade));
            const gradeObj = { name: gradeName };
            const itemLang = normLang(item.lang || item.dialect, 'ku_ba');
            const langLabel = getLangBadgeText(itemLang);
            let typeBadge = '';
            let contentDetailHtml = '';

            if (item.type === 'video') {
                const vidId = dataStore.getYoutubeId(item.youtubeUrl);
                typeBadge = '<span style="color:#ff0000; font-weight:bold;"><i class="fab fa-youtube"></i> وانەی ڤیدیۆیی یوتیوب</span>';
                contentDetailHtml = `
                    <h3 style="margin:5px 0 8px; font-size:1.15rem;">${item.title}</h3>
                    <div style="font-size:0.9rem; color:var(--secondary-text); margin-bottom:8px;">
                        <strong>بەند:</strong> ${item.chapter || ''}
                    </div>
                    ${vidId ? `
                        <div style="margin: 10px 0; max-width: 440px; border-radius: 12px; overflow: hidden; border: 1px solid var(--border-color); background: #000; box-shadow:0 4px 15px rgba(0,0,0,0.15);">
                            <div style="position:relative; width:100%; height:230px;">
                                <iframe src="https://www.youtube.com/embed/${vidId}" style="width:100%; height:100%; border:none;" allowfullscreen></iframe>
                            </div>
                        </div>
                    ` : ''}
                    ${item.youtubeUrl ? `
                        <div style="margin: 8px 0;">
                            <a href="${item.youtubeUrl}" target="_blank" style="color:var(--blue-accent); font-size:0.85rem; text-decoration:none;">
                                <i class="fas fa-external-link-alt"></i> بەستەری یوتیوب: ${item.youtubeUrl}
                            </a>
                        </div>
                    ` : ''}
                `;
            } else if (item.type === 'quiz') {
                typeBadge = '<span style="color:#007bff; font-weight:bold;"><i class="fas fa-question-circle"></i> پرسیاری هەڵبژاردن</span>';
                const optionsHtml = (item.options || []).map((opt, i) => `
                    <div style="padding: 6px 12px; border-radius: 6px; margin: 4px 0; font-size:0.9rem; background: ${i === item.correctIndex ? 'rgba(40,167,69,0.15); border: 1px solid #28a745; font-weight:bold;' : 'rgba(0,0,0,0.03);'}">
                        ${i === item.correctIndex ? '<i class="fas fa-check" style="color:#28a745;"></i> ' : ''}
                        ${opt} ${i === item.correctIndex ? '<span style="color:#28a745; font-size:0.8rem;">(وەڵامی دروست)</span>' : ''}
                    </div>
                `).join('');

                contentDetailHtml = `
                    <div style="font-size:0.85rem; color:#8a2be2; font-weight:bold; margin-bottom:5px;">
                        <i class="fas fa-book"></i> ${item.chapter || ''}
                    </div>
                    <h3 style="margin: 0 0 10px; font-size: 1.15rem; line-height: 1.6;">${item.question}</h3>
                    <div style="margin-bottom: 10px;">${optionsHtml}</div>
                    ${item.explanation ? `<div style="font-size:0.85rem; color:var(--secondary-text); background:rgba(0,123,255,0.05); padding:8px 12px; border-radius:6px;"><strong>تێبینی شیکار:</strong> ${item.explanation}</div>` : ''}
                `;
            } else if (item.type === 'flashcard') {
                typeBadge = '<span style="color:#0ea5e9; font-weight:bold;"><i class="fas fa-clone"></i> فلاش کارت</span>';
                contentDetailHtml = `
                    <div style="font-size:0.85rem; color:#0ea5e9; font-weight:bold; margin-bottom:6px;">
                        <i class="fas fa-bookmark"></i> ${item.chapter || 'فلاش کارت'}
                    </div>
                    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:10px;">
                        <div style="padding:10px 12px; border-radius:10px; background:rgba(14,165,233,0.08); border:1px solid rgba(14,165,233,0.25);">
                            <div style="font-size:0.75rem; color:#0ea5e9; font-weight:700; margin-bottom:4px;">ڕووێ پێشێ (پرسیار):</div>
                            <div style="font-weight:700; line-height:1.5;">${item.front || ''}</div>
                        </div>
                        <div style="padding:10px 12px; border-radius:10px; background:rgba(16,185,129,0.08); border:1px solid rgba(16,185,129,0.25);">
                            <div style="font-size:0.75rem; color:#10b981; font-weight:700; margin-bottom:4px;">ڕووێ پشتێ (بەرسڤ):</div>
                            <div style="line-height:1.5;">${item.back || ''}</div>
                        </div>
                    </div>
                    ${item.hint ? `<div style="margin-top:8px; font-size:0.82rem; color:var(--secondary-text);"><strong>تێبینی:</strong> ${item.hint}</div>` : ''}
                `;
            } else {
                // Multi-format malzama (PowerPoint, HTML, Image, PDF)
                const fType = item.fileType || 'pdf';
                let formatColor = '#28a745';
                let formatIcon = 'fa-file-pdf';
                let formatText = 'پەڕاوی PDF';

                if (fType === 'pptx') {
                    formatColor = '#d83b01';
                    formatIcon = 'fa-file-powerpoint';
                    formatText = 'پاوەرپوینت PowerPoint';
                } else if (fType === 'html') {
                    formatColor = '#0077b6';
                    formatIcon = 'fa-file-code';
                    formatText = 'پەڕەی ئینتەرئەکتیڤ HTML';
                } else if (fType === 'image') {
                    formatColor = '#7b2cbf';
                    formatIcon = 'fa-file-image';
                    formatText = 'وێنە Image';
                }

                typeBadge = `<span style="color:${formatColor}; font-weight:bold;"><i class="fas ${formatIcon}"></i> ${formatText}</span>`;
                contentDetailHtml = `
                    <div style="font-size:0.85rem; color:${formatColor}; font-weight:bold; margin-bottom:5px;">
                        <i class="fas fa-bookmark"></i> ${item.chapter || ''}
                    </div>
                    <h3 style="margin: 5px 0 8px; font-size: 1.15rem;">${item.title}</h3>
                    <p style="margin: 0 0 10px; color: var(--secondary-text); font-size: 0.9rem;">${item.description || ''}</p>
                    <div style="display:flex; gap:12px; align-items:center; flex-wrap:wrap; margin-top:8px;">
                        <button class="btn-cancel admin-preview-doc-btn" data-id="${item.id}" style="padding:6px 14px; font-size:0.85rem; color:var(--blue-accent); border-color:var(--blue-accent);">
                            <i class="fas fa-eye"></i> پێشبینینی ڕاستەوخۆ (Preview)
                        </button>
                        <span style="font-size:0.8rem; color:var(--secondary-text);"><i class="fas fa-hdd"></i> ${item.fileSize || '1.5 MB'}</span>
                        ${item.fileUrl && item.fileUrl !== '#' ? `
                            <a href="${item.fileUrl}" target="_blank" style="color:var(--blue-accent); font-size:0.85rem; text-decoration:none;"><i class="fas fa-download"></i> بەستەری داگرتن</a>
                        ` : ''}
                    </div>
                `;
            }

            const isApproved = item.status === 'approved';
            const cardBorderClass = isApproved ? 'approved-border' : '';

            return `
                <div class="approval-card ${cardBorderClass}" id="card-${item.id}">
                    <div class="approval-header">
                        <div class="teacher-meta">
                            <i class="fas fa-user-circle" style="font-size:1.6rem; color:var(--blue-accent);"></i>
                            <div>
                                <strong style="font-size:1rem;">${item.teacherName || 'مامۆستا'}</strong>
                                <span style="background:rgba(0,123,255,0.1); color:var(--blue-accent); font-size:0.75rem; padding: 2px 8px; border-radius:6px; margin-right:8px;">
                                    ${gradeObj.name}
                                </span>
                                <span style="background:rgba(138,43,226,0.1); color:#8a2be2; font-size:0.75rem; padding: 2px 8px; border-radius:6px; margin-right:4px;">
                                    ${langLabel}
                                </span>
                                ${item.subject ? `
                                <span style="background:rgba(0,180,216,0.12); color:#0077b6; font-size:0.75rem; padding: 2px 8px; border-radius:6px; margin-right:4px; font-weight:bold;">
                                    <i class="fas fa-book"></i> ${item.subject}
                                </span>
                                ` : ''}
                            </div>
                        </div>
                        <div style="display:flex; align-items:center; gap: 8px;">
                            ${typeBadge}
                            <span style="font-size:0.75rem; color:var(--secondary-text);">
                                ${new Date(item.createdAt || Date.now()).toLocaleDateString(getLocaleForLang(activeLang))}
                            </span>
                        </div>
                    </div>

                    <div style="margin-bottom: 18px;">
                        ${contentDetailHtml}
                    </div>

                    <div class="action-btn-group">
                        ${!isApproved ? `
                            <button type="button" class="btn-approve-action" data-id="${item.id}" data-type="${item.type}">
                                <i class="fas fa-check-circle"></i> پەسەند بکە (Approve & Publish)
                            </button>
                        ` : `
                            <span style="color:#28a745; font-size:0.85rem; font-weight:bold; display:inline-flex; align-items:center; gap:4px;">
                                <i class="fas fa-check-double"></i> پەسەندکراوە و بەردەستە لە پۆلدا
                            </span>
                        `}
                        <button type="button" class="btn-cancel btn-edit-action" data-id="${item.id}" data-type="${item.type}" style="padding:8px 14px; font-size:0.86rem; color:#2563eb; border-color:rgba(37,99,235,0.4);">
                            <i class="fas fa-edit"></i> تەعدیلکرن (Edit)
                        </button>
                        <button type="button" class="btn-reject-action" data-id="${item.id}" data-type="${item.type}">
                            <i class="fas fa-ban"></i> ڕەت بکە (Reject)
                        </button>
                        <button type="button" class="btn-delete-action" data-id="${item.id}" data-type="${item.type}">
                            <i class="fas fa-trash-alt"></i> بسڕەوە (Delete)
                        </button>
                    </div>
                </div>
            `;
        }).join('');

        // Action Handlers
        document.querySelectorAll('.btn-edit-action').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-id');
                const type = btn.getAttribute('data-type');
                const targetItem = items.find(i => String(i.id) === String(id) && i.type === type);
                if (targetItem && window.CloudflareLessons && typeof window.CloudflareLessons.openUniversalEditModal === 'function') {
                    window.CloudflareLessons.openUniversalEditModal({
                        item: targetItem,
                        type: type,
                        source: 'local',
                        isAdmin: true,
                        onSaved: () => renderApprovals()
                    });
                }
            });
        });

        document.querySelectorAll('.btn-approve-action').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-id');
                const type = btn.getAttribute('data-type');
                dataStore.approveItem(id, type);
                if (window.CloudflareLessons && typeof window.CloudflareLessons.showToast === 'function') {
                    window.CloudflareLessons.showToast('سەرکەفتی بوو! بابەت پەسەندکرا و ئێکسەر چووە جهێ گشتی بۆ هەموو قوتابیان. ✅', 'success');
                }
                renderApprovals();
            });
        });

        document.querySelectorAll('.btn-reject-action').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-id');
                const type = btn.getAttribute('data-type');
                openApConfirm('ئایا دڵنیایت لە ڕەتکردنەوەی ئەم داخوازییە؟ لە بەشی گشتی پیشان نادرێت.', () => {
                    dataStore.rejectItem(id, type);
                    renderApprovals();
                });
            });
        });

        document.querySelectorAll('.btn-delete-action').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-id');
                const type = btn.getAttribute('data-type');
                openApConfirm('ئایا دڵنیایت لە سڕینەوەی ئەم بابەتە لە سیستەم؟', () => {
                    dataStore.deleteItem(id, type, null, true);
                    renderApprovals();
                });
            });
        });

        // Admin Document Preview
        document.querySelectorAll('.admin-preview-doc-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-id');
                const mlzList = dataStore.getAllMalzamas(false, null, true);
                const item = mlzList.find(m => m.id === id);
                if (item) {
                    openAdminDocViewer(item);
                }
            });
        });
    }

    // Document Viewer Modal Controller
    const docModal = document.getElementById('doc-viewer-modal');
    const closeDocBtn = document.getElementById('close-doc-btn');
    const docViewport = document.getElementById('doc-viewer-viewport');
    const docModalTitle = document.getElementById('doc-modal-title');
    const docModalBadge = document.getElementById('doc-modal-format-badge');
    const docModalDownload = document.getElementById('doc-modal-download-btn');

    function openAdminDocViewer(item) {
        docModalTitle.textContent = item.title;
        const formatType = item.fileType || 'pdf';
        docModalBadge.textContent = formatType.toUpperCase();
        docModalDownload.href = item.fileData || item.fileUrl || '#';
        docModalDownload.download = item.fileName || `${item.title}.${formatType}`;

        docViewport.innerHTML = '';
        if (formatType === 'pdf') {
            const pdfSrc = item.fileData || item.fileUrl || 'https://raw.githubusercontent.com/mozilla/pdf.js/ba2edeae/examples/learning/helloworld.pdf';
            docViewport.innerHTML = `<iframe src="${pdfSrc}#toolbar=1" width="100%" height="100%" style="border:none; background:#ffffff; border-radius:10px;"></iframe>`;
        } else if (formatType === 'image') {
            const imgSrc = item.fileData || item.fileUrl || 'https://images.unsplash.com/photo-1603126857599-f6e157fa2fe6?auto=format&fit=crop&w=1200&q=80';
            docViewport.innerHTML = `<img src="${imgSrc}" style="max-width:100%; max-height:100%; object-fit:contain; border-radius:8px;">`;
        } else if (formatType === 'html') {
            const rawHtml = dataStore.getHtmlContentFromItem(item);
            if (rawHtml) {
                const iframe = document.createElement('iframe');
                iframe.style.width = '100%';
                iframe.style.height = '100%';
                iframe.style.border = 'none';
                iframe.style.background = '#ffffff';
                iframe.setAttribute('allowfullscreen', 'true');
                iframe.setAttribute('allow', 'fullscreen; autoplay; microphone; clipboard-write; encrypted-media');
                if (window.CloudflareLessons && typeof window.CloudflareLessons.attachProxyLoadBridge === 'function') {
                    window.CloudflareLessons.attachProxyLoadBridge(iframe);
                }
                iframe.srcdoc = (window.CloudflareLessons && typeof window.CloudflareLessons.prepareHtmlForPreview === 'function')
                    ? window.CloudflareLessons.prepareHtmlForPreview(rawHtml, item.fileUrl)
                    : rawHtml;
                docViewport.appendChild(iframe);

                const blob = new Blob([rawHtml], { type: 'text/html;charset=utf-8' });
                docModalDownload.href = URL.createObjectURL(blob);
                docModalDownload.download = item.fileName && item.fileName.endsWith('.html') ? item.fileName : `${item.title}.html`;
            } else if (item.fileUrl && item.fileUrl.startsWith('http')) {
                const iframe = document.createElement('iframe');
                iframe.src = item.fileUrl;
                iframe.style.width = '100%';
                iframe.style.height = '100%';
                iframe.style.border = 'none';
                iframe.style.background = '#ffffff';
                iframe.setAttribute('allowfullscreen', 'true');
                iframe.setAttribute('allow', 'fullscreen; autoplay; microphone; clipboard-write; encrypted-media');
                if (window.CloudflareLessons && typeof window.CloudflareLessons.attachProxyLoadBridge === 'function') {
                    window.CloudflareLessons.attachProxyLoadBridge(iframe);
                }
                docViewport.appendChild(iframe);
                if (window.CloudflareLessons && typeof window.CloudflareLessons.checkServerGeminiProxy === 'function') {
                    window.CloudflareLessons.checkServerGeminiProxy().then(async (proxyOk) => {
                        if (!proxyOk) return;
                        try {
                            const r = await fetch(item.fileUrl, { mode: 'cors' });
                            if (!r.ok) return;
                            const fetchedHtml = await r.text();
                            if (!fetchedHtml) return;
                            iframe.removeAttribute('src');
                            iframe.srcdoc = window.CloudflareLessons.prepareHtmlForPreview(fetchedHtml, item.fileUrl);
                        } catch (e) {}
                    });
                }
            } else {
                docViewport.innerHTML = `
                    <div style="text-align:center; padding:35px; color:#fff;">
                        <i class="fas fa-file-code" style="font-size:3rem; color:#00b4d8; margin-bottom:12px;"></i>
                        <h3>پەڕەی HTML (${item.title})</h3>
                        <p style="color:var(--secondary-text);">دەقی فایلی HTML بەتاڵە یان بار نەکراوە.</p>
                    </div>
                `;
            }
        } else if (formatType === 'pptx') {
            if (item.fileUrl && item.fileUrl.startsWith('http')) {
                const officeEmbed = `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(item.fileUrl)}`;
                docViewport.innerHTML = `<iframe src="${officeEmbed}" width="100%" height="100%" style="border:none; background:#ffffff;"></iframe>`;
            } else {
                docViewport.innerHTML = `
                    <div style="text-align:center; padding:30px; color:#fff;">
                        <i class="fas fa-file-powerpoint" style="font-size:3.5rem; color:#d83b01; margin-bottom:12px;"></i>
                        <h3>فایلی پاوەرپوینت (${item.fileName || 'presentation.pptx'})</h3>
                        <p>${item.fileSize || 'PowerPoint Presentation'}</p>
                        <a href="${item.fileData || item.fileUrl}" download="${item.fileName || 'presentation.pptx'}" class="btn-save" style="background:#d83b01; text-decoration:none; padding:8px 22px;">
                            <i class="fas fa-download"></i> تاقیکردنەوەی داگرتن
                        </a>
                    </div>
                `;
            }
        }
        docModal.style.display = 'flex';
    }

    if (closeDocBtn) {
        closeDocBtn.addEventListener('click', () => {
            docModal.style.display = 'none';
            docViewport.innerHTML = '';
        });
    }

    // ==========================================
    // 2. TEACHERS MANAGEMENT VIEW
    // ==========================================
    const teachersMgmtList = document.getElementById('teachers-mgmt-list');
    const addNewTeacherBtn = document.getElementById('add-new-teacher-btn');
    const permModal = document.getElementById('ap-teacher-perm-modal');
    const permForm = document.getElementById('ap-teacher-perm-form');
    const permCloseBtn = document.getElementById('ap-perm-close-btn');
    const permCancelBtn = document.getElementById('ap-perm-cancel-btn');

    function closeTeacherPermModal() {
        if (permModal) permModal.style.display = 'none';
    }
    if (permCloseBtn) permCloseBtn.addEventListener('click', closeTeacherPermModal);
    if (permCancelBtn) permCancelBtn.addEventListener('click', closeTeacherPermModal);

    let permUnivPicker = null;
    let permInstPicker = null;

    function openTeacherPermModal(teacher) {
        if (!permModal) return;
        const isEdit = !!(teacher && teacher.id);
        document.getElementById('ap-perm-modal-title').innerHTML = isEdit
            ? '<i class="fas fa-user-edit"></i> دەستکاریا پۆل و بەشێن ڕێپێدای بۆ مامۆستای'
            : '<i class="fas fa-user-plus"></i> زیادکرنا مامۆستایێ نوو و دیارکرنا دەسەڵاتان';
        document.getElementById('ap-perm-teacher-id').value = isEdit ? teacher.id : '';
        document.getElementById('ap-perm-name').value = isEdit ? (teacher.name || '') : '';
        document.getElementById('ap-perm-subject').value = isEdit ? (teacher.subject || 'کیمیا') : 'کیمیا';
        const permLangSel = document.getElementById('ap-perm-lang');
        if (permLangSel) {
            if (typeof window.renderLanguageSelectOptions === 'function') {
                permLangSel.innerHTML = window.renderLanguageSelectOptions(isEdit ? normLang(teacher.lang || teacher.dialect, '') : '', true);
            }
            permLangSel.value = isEdit ? normLang(teacher.lang || teacher.dialect, '') : '';
        }

        const activeLang = getActiveAppLang();
        const schoolGradesList = (gradesConfig || []).filter(g => g.id !== 'univ');
        const allDepts = (typeof dataStore.getUniversityDepartments === 'function')
            ? dataStore.getUniversityDepartments()
            : (window.UNIVERSITY_DEPARTMENTS || []);
        const univDepts = allDepts.filter(d => d.category !== 'polytechnic');
        const instDepts = allDepts.filter(d => d.category === 'polytechnic');

        const selGrades = isEdit && Array.isArray(teacher.grades) ? teacher.grades.map(String) : (isEdit ? [] : ['10', '11', '12']);
        const rawSelDepts = isEdit && Array.isArray(teacher.departments) ? teacher.departments.map(String) : [];
        const selDepts = rawSelDepts.includes('all') ? allDepts.map(d => String(d.id)) : rawSelDepts;
        const selStages = isEdit && Array.isArray(teacher.stages) ? teacher.stages.map(String) : [];

        const schoolBox = document.getElementById('ap-perm-school-grades');
        const univBox = document.getElementById('ap-perm-univ-depts');
        const instBox = document.getElementById('ap-perm-inst-depts');
        const stagesBox = document.getElementById('ap-perm-stages');
        const canAddSubCb = document.getElementById('ap-perm-can-add-subjects');

        if (schoolBox) {
            schoolBox.innerHTML = schoolGradesList.map(g => {
                const gLabel = (dataStore && typeof dataStore.getLocalizedGradeName === 'function')
                    ? dataStore.getLocalizedGradeName(g.id, activeLang)
                    : g.name;
                return `
                <label style="display:flex; align-items:center; gap:6px; font-size:0.82rem; padding:4px 7px; border-radius:7px; border:1px solid var(--border-color); cursor:pointer;">
                    <input type="checkbox" class="ap-perm-grade-cb" value="${g.id}" ${selGrades.includes(String(g.id)) || selGrades.includes('all') ? 'checked' : ''}>
                    <span>${gLabel}</span>
                </label>
            `;
            }).join('');
        }
        if (univBox && typeof dataStore.mountDepartmentPicker === 'function') {
            permUnivPicker = dataStore.mountDepartmentPicker(univBox, {
                mode: 'multi',
                categoryFilter: 'university',
                selectedDeptIds: selDepts.filter(id => univDepts.some(d => d.id === id))
            });
        }
        if (instBox && typeof dataStore.mountDepartmentPicker === 'function') {
            permInstPicker = dataStore.mountDepartmentPicker(instBox, {
                mode: 'multi',
                categoryFilter: 'institute',
                selectedDeptIds: selDepts.filter(id => instDepts.some(d => d.id === id))
            });
        }
        if (stagesBox) {
            stagesBox.innerHTML = ['1', '2', '3', '4', '5', '6'].map(st => `
                <label style="display:inline-flex; align-items:center; gap:5px; font-size:0.82rem; padding:4px 9px; border-radius:7px; border:1px solid var(--border-color); cursor:pointer;">
                    <input type="checkbox" class="ap-perm-stage-cb" value="${st}" ${selStages.includes(st) || selStages.includes('all') ? 'checked' : ''}>
                    <span>مەرحەلا ${st}</span>
                </label>
            `).join('');
        }
        if (canAddSubCb) {
            canAddSubCb.checked = isEdit ? (teacher.canAddDeptSubjects !== false) : true;
        }
        permModal.style.display = 'flex';
    }

    if (permForm) {
        permForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const tid = document.getElementById('ap-perm-teacher-id').value.trim();
            const name = document.getElementById('ap-perm-name').value.trim();
            const subject = document.getElementById('ap-perm-subject').value.trim() || 'کیمیا';
            const langEl = document.getElementById('ap-perm-lang');
            const lang = normLang(langEl ? langEl.value : '', '');
            if (!lang) {
                if (typeof window.showAppToast === 'function') window.showAppToast(apt('langReqErr'), 'error');
                if (langEl) langEl.focus();
                return;
            }
            const canAddSubCb = document.getElementById('ap-perm-can-add-subjects');
            const canAddDeptSubjects = canAddSubCb ? Boolean(canAddSubCb.checked) : true;

            const grades = Array.from(permForm.querySelectorAll('.ap-perm-grade-cb:checked')).map(cb => cb.value);
            const uDepts = permUnivPicker ? permUnivPicker.getSelected() : [];
            const iDepts = permInstPicker ? permInstPicker.getSelected() : [];
            const depts = Array.from(new Set([...uDepts, ...iDepts]));
            const stages = Array.from(permForm.querySelectorAll('.ap-perm-stage-cb:checked')).map(cb => cb.value);
            const finalGrades = (depts.length > 0 && !grades.includes('univ')) ? [...grades, 'univ'] : grades;

            const allDepts = (typeof dataStore.getUniversityDepartments === 'function')
                ? dataStore.getUniversityDepartments()
                : (window.UNIVERSITY_DEPARTMENTS || []);
            const hasUniv = depts.some(id => allDepts.some(d => d.id === id && d.category !== 'polytechnic'));
            const hasInst = depts.some(id => allDepts.some(d => d.id === id && d.category === 'polytechnic'));
            const hasSchool = grades.filter(g => g !== 'univ').length > 0;
            const sectorsCount = [hasSchool, hasUniv, hasInst].filter(Boolean).length;
            const institutionType = sectorsCount > 1 ? 'all' : (hasUniv ? 'university' : (hasInst ? 'institute' : 'school'));

            if (tid) {
                const existing = dataStore.getTeacherById(tid);
                const updated = dataStore.updateTeacherPermissions(tid, {
                    institutionType,
                    grades: finalGrades,
                    departments: depts,
                    stages,
                    subject,
                    canAddDeptSubjects,
                    status: 'approved'
                });
                if (updated && existing && existing.name !== name) {
                    dataStore.saveTeacher({ ...updated, name, lang });
                }
                syncTeacherWithCloudflare(updated || existing, 'approve');
            } else {
                dataStore.saveTeacher({
                    name,
                    subject,
                    lang,
                    institutionType,
                    grades: finalGrades,
                    departments: depts,
                    stages,
                    canAddDeptSubjects,
                    status: 'approved',
                    viewsCount: 20
                });
            }
            closeTeacherPermModal();
            renderApprovals();
            renderTeachersManagement();
        });
    }

    function renderTeachersManagement() {
        if (!teachersMgmtList) return;
        const activeLang = getActiveAppLang();
        const teachers = dataStore.getAllTeachers().filter(t => normLang(t.lang || t.dialect, 'ku_ba') === activeLang);

        if (teachers.length === 0) {
            teachersMgmtList.innerHTML = `<div style="grid-column:1 / -1; text-align:center; padding:34px; background:var(--surface-color); border:1px solid var(--border-color); border-radius:14px; color:var(--secondary-text);">${apt('noPendingSub')}</div>`;
            return;
        }

        teachersMgmtList.innerHTML = teachers.map((teacher, index) => {
            const isTop1 = index === 0 && teacher.status !== 'pending';
            const tLang = normLang(teacher.lang || teacher.dialect, 'ku_ba');
            const langLabel = getLangBadgeText(tLang);
            const isPending = teacher.status === 'pending';
            const isRejected = teacher.status === 'rejected';

            return `
                <div class="teacher-item-card" style="${isPending ? 'border:1.5px solid #f59e0b; background:rgba(245,158,11,0.04);' : ''}">
                    <div class="teacher-avatar-and-info">
                        <img src="${teacher.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80'}" alt="${teacher.name}">
                        <div>
                            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                                <h3 style="margin:0; font-size:1.15rem;">${teacher.name}</h3>
                                ${isPending ? '<span style="background:#f59e0b; color:#fff; font-size:0.75rem; padding:2px 8px; border-radius:10px; font-weight:bold;">⏳</span>' : ''}
                                ${isRejected ? '<span style="background:#dc3545; color:#fff; font-size:0.75rem; padding:2px 8px; border-radius:10px; font-weight:bold;">❌</span>' : ''}
                                ${isTop1 ? `<span style="background:linear-gradient(135deg, #f5af19, #e65c00); color:#fff; font-size:0.75rem; padding:2px 8px; border-radius:10px; font-weight:bold;"><i class="fas fa-fire"></i> #1</span>` : ''}
                                <span style="background:rgba(138,43,226,0.12); color:#8a2be2; font-size:0.75rem; padding:2px 8px; border-radius:10px; font-weight:700;">${langLabel}</span>
                            </div>
                            <p style="margin:3px 0; color:var(--blue-accent); font-size:0.9rem;">${teacher.subject || 'کیمیا'}</p>
                            <p style="margin:0; color:var(--secondary-text); font-size:0.8rem;">
                                ${teacher.phone || teacher.email || (teacher.username ? '@' + teacher.username : '')}
                            </p>
                            ${formatTeacherScopeHtml(teacher)}
                        </div>
                    </div>
                    <div style="text-align:end; display:flex; flex-direction:column; align-items:flex-end; gap:6px;">
                        <div style="font-size:1.1rem; font-weight:bold; color:var(--blue-accent);">
                            <i class="fas fa-eye"></i> ${(teacher.viewsCount || 0).toLocaleString()}
                        </div>
                        <div style="display:flex; gap:6px; flex-wrap:wrap;">
                            <button class="btn-cancel mgmt-edit-perm-btn" data-id="${teacher.id}" style="padding:4px 10px; font-size:0.8rem; color:var(--blue-accent); border-color:rgba(37,99,235,0.35);">
                                <i class="fas fa-sliders-h"></i> دەستکاریا پۆل و بەشان
                            </button>
                            ${(isPending || isRejected) ? `
                                <button class="btn-approve-action mgmt-approve-teacher-btn" data-id="${teacher.id}" style="padding:4px 10px; font-size:0.8rem;">
                                    <i class="fas fa-check"></i> وەربگرە
                                </button>
                            ` : ''}
                            ${isPending ? `
                                <button class="btn-reject-action mgmt-reject-teacher-btn" data-id="${teacher.id}" style="padding:4px 10px; font-size:0.8rem;">
                                    <i class="fas fa-ban"></i> ڕەتکردنەوە
                                </button>
                            ` : ''}
                            <button class="btn-cancel delete-teacher-btn" data-id="${teacher.id}" style="padding:4px 10px; font-size:0.8rem; color:#dc3545; border-color:rgba(220,53,69,0.3);">
                                <i class="fas fa-trash-alt"></i> لابردن
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        teachersMgmtList.querySelectorAll('.mgmt-edit-perm-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const t = dataStore.getTeacherById(btn.getAttribute('data-id'));
                if (t) openTeacherPermModal(t);
            });
        });

        teachersMgmtList.querySelectorAll('.mgmt-approve-teacher-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const t = dataStore.approveTeacher(btn.getAttribute('data-id'));
                syncTeacherWithCloudflare(t, 'approve');
                renderApprovals();
                renderTeachersManagement();
            });
        });

        teachersMgmtList.querySelectorAll('.mgmt-reject-teacher-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const t = dataStore.rejectTeacher(btn.getAttribute('data-id'));
                syncTeacherWithCloudflare(t, 'revoke');
                renderApprovals();
                renderTeachersManagement();
            });
        });

        document.querySelectorAll('.delete-teacher-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-id');
                if (id === 't_hussein') {
                    if (typeof window.showAppToast === 'function') window.showAppToast(apt('cantDeleteAdmin'), 'error');
                    return;
                }
                openApConfirm(apt('confirmDeleteTeacher'), () => {
                    const remaining = dataStore.getAllTeachers().filter(t => t.id !== id);
                    localStorage.setItem(dataStore.STORAGE_KEY_TEACHERS, JSON.stringify(remaining));
                    renderApprovals();
                    renderTeachersManagement();
                });
            });
        });
    }

    if (addNewTeacherBtn) {
        addNewTeacherBtn.addEventListener('click', () => {
            openTeacherPermModal(null);
        });
    }

    // ==========================================
    // 3. USER MANAGEMENT & 4. CHAT SUPPORT
    // ==========================================
    const userListUl = document.getElementById('admin-user-list');
    function renderUserAccounts() {
        if (!userListUl) return;
        const mockUsers = [
            { email: 'Hussein.zebary.chemistry96@gmail.com', role: 'Super Admin', status: 'چالاک' },
            { email: 'student12@gmail.com', role: 'قوتابی پۆلا ١٢', status: 'چالاک' },
            { email: 'sidad.chemistry@gmail.com', role: 'مامۆستا', status: 'چالاک' }
        ];
        userListUl.innerHTML = mockUsers.map(u => `
            <li style="background:var(--surface-color); border:1px solid var(--border-color); border-radius:10px; padding:12px 16px; margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                <div>
                    <strong>${u.email}</strong>
                    <div style="font-size:0.8rem; color:var(--secondary-text);">${u.role}</div>
                </div>
                <span style="color:#28a745; font-size:0.85rem; font-weight:bold;">${u.status}</span>
            </li>
        `).join('');
    }

    // ==========================================
    // 5. AI & POWERPOINT MASTER TEMPLATE LOGIC
    // ==========================================
    const tplPrimaryColor = document.getElementById('tpl-primary-color');
    const tplPrimaryText = document.getElementById('tpl-primary-text');
    const tplAccentColor = document.getElementById('tpl-accent-color');
    const tplAccentText = document.getElementById('tpl-accent-text');
    const tplSlideBgColor = document.getElementById('tpl-slide-bg-color');
    const tplSlideBgText = document.getElementById('tpl-slide-bg-text');
    const tplPageBgColor = document.getElementById('tpl-page-bg-color');
    const tplPageBgText = document.getElementById('tpl-page-bg-text');
    const tplBrandingText = document.getElementById('tpl-branding-text');
    const tplSystemPrompt = document.getElementById('tpl-system-prompt');
    const btnSaveAiTemplate = document.getElementById('btn-save-ai-template');
    const btnResetAiTemplate = document.getElementById('btn-reset-ai-template');
    const btnUpdatePreview = document.getElementById('btn-update-preview');
    const tplSaveStatus = document.getElementById('tpl-save-status');
    const previewIframe = document.getElementById('template-live-preview-frame');

    // Two-way sync between color picker and hex text inputs
    function setupColorInputSync(colorInput, textInput) {
        if (!colorInput || !textInput) return;
        colorInput.addEventListener('input', () => {
            textInput.value = colorInput.value;
            triggerPreviewUpdate();
        });
        textInput.addEventListener('input', () => {
            if (/^#[0-9A-Fa-f]{6}$/.test(textInput.value)) {
                colorInput.value = textInput.value;
                triggerPreviewUpdate();
            }
        });
    }

    setupColorInputSync(tplPrimaryColor, tplPrimaryText);
    setupColorInputSync(tplAccentColor, tplAccentText);
    setupColorInputSync(tplSlideBgColor, tplSlideBgText);
    setupColorInputSync(tplPageBgColor, tplPageBgText);

    if (tplBrandingText) tplBrandingText.addEventListener('input', triggerPreviewUpdate);

    async function loadAiTemplateConfig() {
        try {
            const res = await fetch('/api/admin/template', { headers: { 'Accept': 'application/json' } });
            const ct = (res.headers.get('content-type') || '').toLowerCase();
            if (res.ok && ct.includes('application/json')) {
                const cfg = await res.json();
                if (cfg && !Array.isArray(cfg) && cfg.primaryColor) {
                    applyConfigToInputs(cfg);
                    localStorage.setItem('admin_master_ai_template', JSON.stringify(cfg));
                    return;
                }
            }
        } catch (e) {
            console.warn('Could not fetch /api/admin/template, checking localStorage');
        }

        const local = localStorage.getItem('admin_master_ai_template');
        if (local) {
            try {
                applyConfigToInputs(JSON.parse(local));
            } catch (e) {}
        }
    }

    function applyConfigToInputs(cfg) {
        if (!cfg) return;
        if (tplPrimaryColor && cfg.primaryColor) {
            tplPrimaryColor.value = cfg.primaryColor;
            if (tplPrimaryText) tplPrimaryText.value = cfg.primaryColor;
        }
        if (tplAccentColor && cfg.accentColor) {
            tplAccentColor.value = cfg.accentColor;
            if (tplAccentText) tplAccentText.value = cfg.accentColor;
        }
        if (tplSlideBgColor && cfg.slideBackground) {
            tplSlideBgColor.value = cfg.slideBackground;
            if (tplSlideBgText) tplSlideBgText.value = cfg.slideBackground;
        }
        if (tplPageBgColor && cfg.backgroundColor) {
            tplPageBgColor.value = cfg.backgroundColor;
            if (tplPageBgText) tplPageBgText.value = cfg.backgroundColor;
        }
        if (tplBrandingText && cfg.brandingText) {
            tplBrandingText.value = cfg.brandingText;
        }
        if (tplSystemPrompt && cfg.systemPromptInstructions) {
            tplSystemPrompt.value = cfg.systemPromptInstructions;
        }
        updateLivePreview();
    }

    function getCurrentTemplateConfig() {
        return {
            version: 1,
            themeName: 'Custom Teacher Master Template',
            primaryColor: tplPrimaryText ? tplPrimaryText.value : '#00b4d8',
            accentColor: tplAccentText ? tplAccentText.value : '#7209b7',
            backgroundColor: tplPageBgText ? tplPageBgText.value : '#0a0f1d',
            slideBackground: tplSlideBgText ? tplSlideBgText.value : '#131b2e',
            textColor: '#f8fafc',
            fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
            brandingText: tplBrandingText ? tplBrandingText.value : 'ماڵپەرێ فەرمی یێ مامۆستایان - وانە و پوختەیا پاوەرپۆینت',
            systemPromptInstructions: tplSystemPrompt ? tplSystemPrompt.value : 'تۆ مامۆستایەکی شارەزای پرۆگرامی پەروەردەی هەرێمی کوردستانی.'
        };
    }

    let previewDebounceTimer = null;
    function triggerPreviewUpdate() {
        clearTimeout(previewDebounceTimer);
        previewDebounceTimer = setTimeout(updateLivePreview, 200);
    }

    function updateLivePreview() {
        if (!previewIframe) return;
        const cfg = getCurrentTemplateConfig();

        const sampleSlides = [
            {
                id: 1,
                title: 'کیمیایا پۆلا ١٢ - خەستییا گیراوەیان',
                layout: 'intro',
                summary: 'پوختەیا بەندێ ئێکێ ب شێوازێ سلایدێن پێشکەفتی یێن پاوەرپۆینت',
                icon: 'fa-flask'
            },
            {
                id: 2,
                title: 'پێناسە و یاسایێن خەستیێ (Molarity)',
                badge: 'یاسا و پێناسە',
                summary: 'خەستییا مۆلاری پێوانەکردنی ژمارەی مۆلەکانی ماددەی توواوەیە لە یەک لیتر گیراوەدا.',
                bullets: [
                    'یاسای گشتی: M = n / V (Litre)',
                    'یەکەی پێوانەی خەستی: mol/L یان M',
                    'کاریگەری پلەی گەرمی لەسەر قەبارەی گیراوە'
                ],
                formulaBox: 'M = \\frac{n}{V} = \\frac{m}{Mw \\times V}',
                keyTakeaway: 'هەردەم قەبارە دەبێت بە یەکەی لیتر (L) بێت پێش بەکارهێنانی یاساکە.',
                icon: 'fa-atom'
            }
        ];

        // Generate preview html string
        const previewHtml = `<!DOCTYPE html>
<html lang="ku" dir="rtl">
<head>
    <meta charset="UTF-8">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <style>
        body { margin:0; padding:15px; background:${cfg.backgroundColor}; color:#fff; font-family:system-ui, sans-serif; direction:rtl; height:100vh; box-sizing:border-box; display:flex; flex-direction:column; justify-content:center; }
        .slide { background:${cfg.slideBackground}; border:1px solid rgba(255,255,255,0.12); border-radius:14px; padding:20px; box-shadow:0 10px 30px rgba(0,0,0,0.5); }
        .badge { background:${cfg.primaryColor}22; color:${cfg.primaryColor}; border:1px solid ${cfg.primaryColor}55; padding:3px 10px; border-radius:10px; font-size:0.75rem; font-weight:bold; }
        .formula { background:linear-gradient(135deg, ${cfg.primaryColor}18, ${cfg.accentColor}18); border:1px solid ${cfg.primaryColor}44; border-radius:8px; padding:10px; text-align:center; font-family:monospace; font-size:1.1rem; direction:ltr; margin:10px 0; color:#fff; }
        .takeaway { background:rgba(255,193,7,0.1); border:1px solid rgba(255,193,7,0.3); border-radius:8px; padding:8px 12px; font-size:0.8rem; color:#fef08a; display:flex; gap:8px; align-items:center; }
        .branding { font-size:0.72rem; color:#94a3b8; margin-top:10px; text-align:center; }
    </style>
</head>
<body>
    <div class="slide">
        <span class="badge">پێناسە و یاسا</span>
        <h3 style="margin:8px 0; font-size:1.2rem; color:#fff;">کیمیایا پۆلا ١٢ - خەستییا گیراوەیان</h3>
        <p style="margin:0 0 10px; font-size:0.85rem; color:#cbd5e1;">خەستییا مۆلاری پێوانەکردنی ژمارەی مۆلەکانی ماددەی توواوەیە لە یەک لیتر گیراوەدا.</p>
        <div class="formula">M = n / V (Litre) = m / (Mw × V)</div>
        <div class="takeaway"><i class="fas fa-lightbulb" style="color:#ffc107;"></i> هەردەم قەبارە دەبێت بە یەکەی لیتر بێت.</div>
    </div>
    <div class="branding"><i class="fas fa-shield-alt" style="color:${cfg.primaryColor};"></i> ${cfg.brandingText}</div>
</body>
</html>`;

        previewIframe.srcdoc = previewHtml;
    }

    if (btnUpdatePreview) btnUpdatePreview.addEventListener('click', updateLivePreview);

    if (btnSaveAiTemplate) {
        btnSaveAiTemplate.addEventListener('click', async () => {
            const config = getCurrentTemplateConfig();
            btnSaveAiTemplate.disabled = true;
            btnSaveAiTemplate.innerHTML = '<i class="fas fa-spinner fa-spin"></i> پاشەکەوت دەکرێت...';

            try {
                const res = await fetch('/api/admin/template', {
                    method: 'POST',
                    headers: Object.assign({ 'Accept': 'application/json' }, getAuthHeaders(true)),
                    body: JSON.stringify(config)
                });
                localStorage.setItem('admin_master_ai_template', JSON.stringify(config));
                if (tplSaveStatus) {
                    tplSaveStatus.style.display = 'inline-flex';
                    setTimeout(() => { tplSaveStatus.style.display = 'none'; }, 3000);
                }
                if (!res.ok) {
                    showCommunityStatus('قالب لە کۆگای ناوخۆیی پاشەکەوتکرا.');
                }
            } catch (err) {
                localStorage.setItem('admin_master_ai_template', JSON.stringify(config));
                if (tplSaveStatus) {
                    tplSaveStatus.style.display = 'inline-flex';
                    setTimeout(() => { tplSaveStatus.style.display = 'none'; }, 3000);
                }
            } finally {
                btnSaveAiTemplate.disabled = false;
                btnSaveAiTemplate.innerHTML = '<i class="fas fa-save"></i> پاشەکەوتکردن بو گشت مامۆستایان';
            }
        });
    }

    if (btnResetAiTemplate) {
        btnResetAiTemplate.addEventListener('click', () => {
            openApConfirm(apt('confirmResetTpl'), () => {
                const defaultConfig = {
                    version: 1,
                    themeName: 'Royal Dark Presentation',
                    primaryColor: '#00b4d8',
                    accentColor: '#7209b7',
                    backgroundColor: '#0a0f1d',
                    slideBackground: '#131b2e',
                    textColor: '#f8fafc',
                    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
                    brandingText: 'ماڵپەرێ فەرمی یێ مامۆستایان - وانە و پوختەیا پاوەرپۆینت',
                    systemPromptInstructions: 'تۆ مامۆستایەکی شارەزای پرۆگرامی پەروەردەی هەرێمی کوردستانی. وانەکان بە شێوازی سلایدی پاوەرپۆینتی پێشکەوتوو بە زمانی کوردی بە ڕوونی، خاڵبەندی جوان، پێناسە، یاسا و نموونە ئامادە بکە.'
                };
                applyConfigToInputs(defaultConfig);
                updateLivePreview();
            });
        });
    }

    const btnBackupTemplateGdrive = document.getElementById('btn-backup-template-gdrive');
    if (btnBackupTemplateGdrive) {
        btnBackupTemplateGdrive.addEventListener('click', async () => {
            if (!window.GoogleDriveService) {
                if (typeof window.showAppToast === 'function') window.showAppToast(apt('driveNotReady'), 'error');
                return;
            }

            const proceedBackup = async () => {
                const config = getCurrentTemplateConfig();
                btnBackupTemplateGdrive.disabled = true;
                btnBackupTemplateGdrive.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Drive...';
                try {
                    const jsonContent = JSON.stringify(config, null, 2);
                    const fileName = `Master_AI_Presentation_Template_${new Date().toISOString().slice(0,10)}.json`;
                    await window.GoogleDriveService.uploadFile({
                        name: fileName,
                        content: jsonContent,
                        mimeType: 'application/json',
                        description: 'Master AI Template Backup'
                    });
                    if (typeof window.showAppToast === 'function') window.showAppToast(`${fileName} ✅`, 'success');
                } catch (err) {
                    if (typeof window.showAppToast === 'function') window.showAppToast(err.message || 'Drive Error', 'error');
                } finally {
                    btnBackupTemplateGdrive.disabled = false;
                    btnBackupTemplateGdrive.innerHTML = '<i class="fab fa-google-drive"></i> Google Drive';
                }
            };

            if (!window.GoogleDriveService.getAccessToken()) {
                openApConfirm(apt('confirmDriveLogin'), async () => {
                    try {
                        await window.GoogleDriveService.signInWithGoogle();
                        await proceedBackup();
                    } catch (e) {
                        if (typeof window.showAppToast === 'function') window.showAppToast(e.message || 'Google sign-in failed', 'error');
                    }
                });
                return;
            }
            await proceedBackup();
        });
    }

    // ==========================================
    // 6. GOOGLE DRIVE BACKUPS & RESTORE CONTROLLER
    // ==========================================
    const adminDriveAuthStatus = document.getElementById('admin-drive-auth-status');
    const adminDriveConnectBtn = document.getElementById('admin-drive-connect-btn');
    const adminBackupAllDriveBtn = document.getElementById('admin-backup-all-drive-btn');
    const adminRestoreAllDriveBtn = document.getElementById('admin-restore-all-drive-btn');
    const adminRefreshDriveBtn = document.getElementById('admin-refresh-drive-btn');
    const adminDriveStatusMsg = document.getElementById('admin-drive-status-msg');
    const adminDriveFilesContainer = document.getElementById('admin-drive-files-container');

    function showAdminDriveStatus(msg, type = 'success') {
        if (!adminDriveStatusMsg) return;
        adminDriveStatusMsg.textContent = msg;
        adminDriveStatusMsg.style.display = 'block';
        adminDriveStatusMsg.style.background = type === 'success' ? 'rgba(40,167,69,0.15)' : 'rgba(239,68,68,0.15)';
        adminDriveStatusMsg.style.color = type === 'success' ? '#28a745' : '#ef4444';
        adminDriveStatusMsg.style.border = `1px solid ${type === 'success' ? '#28a745' : '#ef4444'}`;
        setTimeout(() => { if (adminDriveStatusMsg) adminDriveStatusMsg.style.display = 'none'; }, 6000);
    }

    async function loadAdminDriveBackups() {
        if (!adminDriveFilesContainer) return;
        if (!window.GoogleDriveService || !window.GoogleDriveService.getAccessToken()) {
            adminDriveFilesContainer.innerHTML = `
                <div style="text-align:center; padding:30px; background:rgba(0,0,0,0.02); border:1px dashed var(--border-color); border-radius:12px;">
                    <i class="fab fa-google-drive fa-2x" style="color:#4285F4; margin-bottom:10px;"></i>
                    <p style="margin:0 0 12px; color:var(--secondary-text);">تکایە سەرەتا بە هەژماری Google پەیوەست ببە بۆ بینینی فایلەکانی پاشەکەوت.</p>
                </div>
            `;
            if (adminDriveConnectBtn) adminDriveConnectBtn.style.display = 'inline-flex';
            return;
        }

        if (adminDriveConnectBtn) adminDriveConnectBtn.style.display = 'none';
        adminDriveFilesContainer.innerHTML = `
            <div style="text-align:center; padding:30px; color:var(--secondary-text);">
                <i class="fas fa-spinner fa-spin fa-2x" style="color:#4285F4; margin-bottom:10px;"></i>
                <p style="margin:0;">بارکردنی فایلەکانی پشتیوانی لە Google Drive...</p>
            </div>
        `;

        try {
            const files = await window.GoogleDriveService.listAppBackups();
            if (!files || files.length === 0) {
                adminDriveFilesContainer.innerHTML = `
                    <div style="text-align:center; padding:35px; background:rgba(0,0,0,0.02); border:1px dashed var(--border-color); border-radius:12px; color:var(--secondary-text);">
                        <i class="fas fa-folder-open fa-2x" style="opacity:0.5; margin-bottom:10px;"></i>
                        <p style="margin:0;">هیچ فایلێکی پاشەکەوتکراو نەدۆزرایەوە لە Google Drive.</p>
                        <p style="margin:5px 0 0; font-size:0.85rem;">کلیک لە 'پاشەکەوتکردنی هەموو داتاکان' بکە بۆ دروستکردنی کۆپییەکی پشتیوانی تەواو.</p>
                    </div>
                `;
                return;
            }

            adminDriveFilesContainer.innerHTML = files.map(file => {
                const isJson = file.name && file.name.endsWith('.json');
                return `
                    <div style="background:var(--surface-color); border:1px solid var(--border-color); border-radius:12px; padding:14px 18px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; border-inline-start:4px solid #4285F4;">
                        <div style="text-align:start; flex:1; min-width:200px;">
                            <h4 style="margin:0 0 4px; font-size:1rem; color:var(--primary-text);">${file.name}</h4>
                            <div style="font-size:0.8rem; color:var(--secondary-text); display:flex; gap:12px; flex-wrap:wrap;">
                                <span><i class="far fa-clock"></i> ${file.modifiedTime ? new Date(file.modifiedTime).toLocaleString(getLocaleForLang(getActiveAppLang())) : 'OK'}</span>
                                ${file.description ? `<span><i class="fas fa-info-circle"></i> ${file.description}</span>` : ''}
                            </div>
                        </div>
                        <div style="display:flex; gap:8px; align-items:center;">
                            ${isJson ? `
                                <button class="btn-save admin-btn-restore-single" data-file-id="${file.id}" style="background:#28a745; padding:6px 14px; font-size:0.85rem; display:inline-flex; align-items:center; gap:6px;">
                                    <i class="fas fa-undo"></i> زڤڕاندنەڤە بۆ Cloudflare
                                </button>
                            ` : ''}
                            ${file.webViewLink ? `
                                <a href="${file.webViewLink}" target="_blank" class="btn-cancel" style="padding:6px 12px; font-size:0.85rem; text-decoration:none;">
                                    <i class="fas fa-external-link-alt"></i> Cloudflare R2
                                </a>
                            ` : ''}
                            <button class="btn-cancel admin-btn-delete-drive-file" data-file-id="${file.id}" data-file-name="${encodeURIComponent(file.name)}" style="color:#ef4444; border-color:rgba(239,68,68,0.3); padding:6px 10px; font-size:0.85rem;">
                                <i class="fas fa-trash-alt"></i>
                            </button>
                        </div>
                    </div>
                `;
            }).join('');

            adminDriveFilesContainer.querySelectorAll('.admin-btn-restore-single').forEach(btn => {
                btn.addEventListener('click', async () => {
                    const fId = btn.getAttribute('data-file-id');
                    btn.disabled = true;
                    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>...';
                    try {
                        const item = await window.GoogleDriveService.restoreItemFromDrive(fId);
                        showAdminDriveStatus(`${item.title || 'Item'} ✅`);
                        renderApprovals();
                    } catch(err) {
                        showAdminDriveStatus(err.message || 'Error', 'error');
                    } finally {
                        btn.disabled = false;
                        btn.innerHTML = '<i class="fas fa-undo"></i> زڤڕاندنەڤە بۆ Cloudflare';
                    }
                });
            });

            adminDriveFilesContainer.querySelectorAll('.admin-btn-delete-drive-file').forEach(btn => {
                btn.addEventListener('click', () => {
                    const fId = btn.getAttribute('data-file-id');
                    const fName = decodeURIComponent(btn.getAttribute('data-file-name') || '');
                    window.GoogleDriveService.showDestructiveConfirmDialog({
                        title: 'Google Drive',
                        message: fName,
                        itemName: fName,
                        onConfirm: async () => {
                            try {
                                await window.GoogleDriveService.deleteFile(fId);
                                showAdminDriveStatus(`${fName} ✓`);
                                await loadAdminDriveBackups();
                            } catch(e) {
                                showAdminDriveStatus(e.message || 'Error', 'error');
                            }
                        }
                    });
                });
            });

        } catch(err) {
            console.error(err);
            adminDriveFilesContainer.innerHTML = `<div style="color:#ef4444; text-align:center; padding:20px;">${err.message}</div>`;
        }
    }

    if (adminDriveConnectBtn) {
        adminDriveConnectBtn.addEventListener('click', async () => {
            try {
                await window.GoogleDriveService.signInWithGoogle();
                showAdminDriveStatus('Google Drive ✅');
                await loadAdminDriveBackups();
            } catch(e) {
                showAdminDriveStatus(e.message || 'Error', 'error');
            }
        });
    }

    if (adminBackupAllDriveBtn) {
        adminBackupAllDriveBtn.addEventListener('click', async () => {
            if (!window.GoogleDriveService.getAccessToken()) {
                await window.GoogleDriveService.signInWithGoogle();
            }
            adminBackupAllDriveBtn.disabled = true;
            adminBackupAllDriveBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>...';
            try {
                const count = await dataStore.backupAllToGoogleDrive();
                showAdminDriveStatus(`Cloudflare R2 Backup (${count}) ✅`);
                await loadAdminDriveBackups();
            } catch(e) {
                showAdminDriveStatus(e.message || 'Error', 'error');
            } finally {
                adminBackupAllDriveBtn.disabled = false;
                adminBackupAllDriveBtn.innerHTML = '<i class="fas fa-cloud-upload-alt"></i> Backup All to Cloudflare';
            }
        });
    }

    if (adminRestoreAllDriveBtn) {
        adminRestoreAllDriveBtn.addEventListener('click', async () => {
            if (!window.GoogleDriveService.getAccessToken()) {
                await window.GoogleDriveService.signInWithGoogle();
            }
            adminRestoreAllDriveBtn.disabled = true;
            adminRestoreAllDriveBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>...';
            try {
                const count = await window.GoogleDriveService.restoreAllDeletedItems();
                showAdminDriveStatus(`Restored (${count}) ✅`);
                renderApprovals();
                await loadAdminDriveBackups();
            } catch(e) {
                showAdminDriveStatus(e.message || 'Error', 'error');
            } finally {
                adminRestoreAllDriveBtn.disabled = false;
                adminRestoreAllDriveBtn.innerHTML = '<i class="fas fa-history"></i> Restore All from Cloudflare';
            }
        });
    }

    if (adminRefreshDriveBtn) {
        adminRefreshDriveBtn.addEventListener('click', loadAdminDriveBackups);
    }

    // Tab switch listener to load drive backups when opening the view
    const driveBackupsTab = document.querySelector('.admin-tab[data-view="drive-backups-view"]');
    if (driveBackupsTab) {
        driveBackupsTab.addEventListener('click', () => {
            loadAdminDriveBackups();
        });
    }

    // ==========================================
    // 7. COMMUNITY POSTS MODERATION & PERMISSIONS
    // ==========================================
    const communityPostsList = document.getElementById('ap-community-posts-list');
    const communityPendingBadge = document.getElementById('community-pending-badge');
    const communityStatusMsg = document.getElementById('ap-community-status-msg');
    const communityFilterBtns = document.querySelectorAll('.ap-community-filter-btn');
    const refreshCommunityBtn = document.getElementById('ap-refresh-community-btn');
    const grantImageForm = document.getElementById('ap-grant-image-form');
    const grantUsernameInput = document.getElementById('ap-grant-username');
    const grantSingleOnlyInput = document.getElementById('ap-grant-single-only');
    const authorizedUsersList = document.getElementById('ap-authorized-users-list');
    const apConfirmModal = document.getElementById('ap-confirm-modal');
    const apConfirmText = document.getElementById('ap-confirm-text');
    const apConfirmOkBtn = document.getElementById('ap-confirm-ok-btn');
    const apConfirmCancelBtn = document.getElementById('ap-confirm-cancel-btn');

    let currentCommunityFilter = 'pending';
    let pendingConfirmCallback = null;

    function openApConfirm(message, onOk) {
        if (!apConfirmModal || !apConfirmText) {
            if (typeof onOk === 'function') onOk();
            return;
        }
        apConfirmText.textContent = message;
        pendingConfirmCallback = onOk;
        apConfirmModal.style.display = 'flex';
    }

    if (apConfirmCancelBtn) {
        apConfirmCancelBtn.addEventListener('click', () => {
            if (apConfirmModal) apConfirmModal.style.display = 'none';
            pendingConfirmCallback = null;
        });
    }

    if (apConfirmOkBtn) {
        apConfirmOkBtn.addEventListener('click', () => {
            const cb = pendingConfirmCallback;
            pendingConfirmCallback = null;
            if (apConfirmModal) apConfirmModal.style.display = 'none';
            if (typeof cb === 'function') cb();
        });
    }

    function showCommunityStatus(msg, type = 'success') {
        if (!communityStatusMsg) return;
        communityStatusMsg.textContent = msg;
        communityStatusMsg.style.display = 'block';
        communityStatusMsg.style.background = type === 'success' ? 'rgba(40,167,69,0.14)' : 'rgba(220,53,69,0.14)';
        communityStatusMsg.style.color = type === 'success' ? '#15803d' : '#b91c1c';
        communityStatusMsg.style.border = `1px solid ${type === 'success' ? '#22c55e' : '#ef4444'}`;
        setTimeout(() => {
            if (communityStatusMsg) communityStatusMsg.style.display = 'none';
        }, 5000);
    }

    function escapeApHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    async function safeReadApJson(res) {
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

    const AP_POST_LANG_TAG_RE = /\s*\[\[lang:([a-z_]+)\]\]/gi;

    function normApPostLang(raw, fb) {
        const v = String(raw || '').trim().toLowerCase();
        if (!v) return fb === undefined ? 'ku_ba' : fb;
        if (v === 'all' || v === 'public' || v === 'global' || v === 'general' || v === 'گشتی' || v === 'عام') {
            return 'all';
        }
        return normLang(v, fb);
    }

    function extractApPostLangTag(text) {
        const str = String(text || '');
        let foundLang = '';
        const cleaned = str.replace(AP_POST_LANG_TAG_RE, (_, code) => {
            if (!foundLang && code) {
                const parsed = normApPostLang(code, '');
                if (parsed) foundLang = parsed;
            }
            return '';
        }).trim();
        return { lang: foundLang, text: cleaned };
    }

    function getApAllLangsLabel() {
        const active = getActiveAppLang();
        const labels = {
            ku_ba: 'گشتی (هەمی زمان)',
            ku_so: 'گشتی (هەموو زمانەکان)',
            ar: 'عام (جميع اللغات)',
            en: 'Public (All Languages)',
            syr: 'ܓܘܢܝܐ (ܟܠܗܘܢ ܠܫܢ̈ܐ)'
        };
        return labels[active] || labels.ku_ba;
    }

    function normalizeApPost(raw) {
        const p = raw && typeof raw === 'object' ? raw : {};
        let meta = {};
        if (p.meta && typeof p.meta === 'string') {
            try { meta = JSON.parse(p.meta); } catch (e) {}
        } else if (p.meta && typeof p.meta === 'object' && !Array.isArray(p.meta)) {
            meta = p.meta;
        }
        const fileUrl = p.imageUrl || p.file_url || meta.file_url || meta.imageUrl || '';
        const isImageFile = /\.(png|jpe?g|webp|gif|bmp|svg)(\?|#|$)/i.test(fileUrl) || String(fileUrl).startsWith('data:image/');
        const rawCreated = p.createdAt || p.created_at || meta.createdAt;
        const parsedTime = rawCreated ? new Date(rawCreated).getTime() : Date.now();
        const parsedTitle = extractApPostLangTag(String(p.title || meta.title || ''));
        const parsedContent = extractApPostLangTag(String(p.content !== undefined ? p.content : (meta.content || p.description || '')));
        const tagLang = parsedContent.lang || parsedTitle.lang;
        return {
            id: String(p.id !== undefined && p.id !== null ? p.id : (meta.id || '')),
            author_id: String(p.author_id !== undefined ? p.author_id : (p.user_id !== undefined ? p.user_id : (meta.user_id || ''))),
            author_name: String(p.author_name || meta.author_name || 'بەکارهێنەر'),
            author_username: String(p.author_username || meta.author_username || ''),
            author_role: String(p.author_role || p.role || meta.role || 'student'),
            lang: normApPostLang(tagLang || p.lang || p.dialect || meta.lang || meta.dialect, 'ku_ba'),
            title: parsedTitle.text,
            content: parsedContent.text,
            imageUrl: p.imageUrl || (isImageFile ? fileUrl : ''),
            link: p.link || meta.link || (!isImageFile && fileUrl ? fileUrl : ''),
            status: String(p.status || meta.status || 'approved'),
            comments: Array.isArray(p.comments) ? p.comments : (Array.isArray(meta.comments) ? meta.comments : []),
            createdAt: Number.isFinite(parsedTime) ? parsedTime : Date.now()
        };
    }

    function renderAuthorizedUsersList(users) {
        if (!authorizedUsersList) return;
        const list = Array.isArray(users) ? users : [];
        if (list.length === 0) {
            authorizedUsersList.innerHTML = '<span style="color:var(--secondary-text); font-size:0.84rem;">هەتا نوکە ب تنێ ئەدمین دشێت وێنەیان بەلاڤ بکەت.</span>';
            return;
        }
        authorizedUsersList.innerHTML = list.map(entry => {
            const uname = typeof entry === 'string' ? entry : (entry && (entry.username || entry.id)) || '';
            const uid = typeof entry === 'object' && entry ? (entry.id || '') : '';
            if (!uname) return '';
            return `
                <span style="display:inline-flex; align-items:center; gap:8px; padding:5px 12px; border-radius:999px; background:rgba(234,88,12,0.12); border:1px solid rgba(234,88,12,0.35); color:#c2410c; font-size:0.84rem; font-weight:bold;">
                    <i class="fas fa-user-check"></i> @${escapeApHtml(uname)}
                    <button type="button" class="ap-revoke-img-btn" data-username="${escapeApHtml(uname)}" data-id="${escapeApHtml(uid)}" title="ستەندنا رێکپێدانێ" style="border:none; background:none; color:#dc2626; cursor:pointer; font-size:0.95rem; padding:0;">&times;</button>
                </span>
            `;
        }).join('');

        authorizedUsersList.querySelectorAll('.ap-revoke-img-btn').forEach(btn => {
            btn.addEventListener('click', async () => {
                const username = btn.getAttribute('data-username');
                const user_id = btn.getAttribute('data-id');
                try {
                    const res = await fetch('/api/community-posts/permissions', {
                        method: 'POST',
                        headers: Object.assign({ 'Accept': 'application/json' }, getAuthHeaders(true)),
                        body: JSON.stringify({ action: 'revoke', username, user_id, isAdmin: true })
                    });
                    if (!res.ok) throw new Error('نەشیا رێکپێدانێ بستینیت');
                    showCommunityStatus(`رێکپێدانا وێنەیان ژ (@${username}) هاتە وەرگرتنەوە.`);
                    await loadAdminCommunityPosts();
                } catch (err) {
                    showCommunityStatus(err.message || 'هەڵەیەک چێبوو.', 'error');
                }
            });
        });
    }

    async function loadAdminCommunityPosts() {
        try {
            const activeLang = getActiveAppLang();
            const res = await fetch(`${API_BASE_URL}/api/posts?isAdmin=true`, {
                cache: 'no-store',
                headers: Object.assign({ 'Accept': 'application/json' }, getAuthHeaders(false))
            });
            if (!res.ok) throw new Error('نەشیا داتایێن پۆستان ژ سێرڤەری بینیت');
            const data = await safeReadApJson(res);
            const rawPosts = Array.isArray(data) ? data : (Array.isArray(data && data.posts) ? data.posts : []);
            const allPosts = rawPosts.map(normalizeApPost).filter(p => {
                const pl = normApPostLang(p.lang, 'ku_ba');
                return pl === 'all' || pl === activeLang;
            });
            const pendingPosts = allPosts.filter(p => p.status === 'pending');

            if (communityPendingBadge) {
                communityPendingBadge.textContent = pendingPosts.length;
                communityPendingBadge.style.display = pendingPosts.length > 0 ? 'inline-block' : 'none';
            }

            let authImgUsers = (!Array.isArray(data) && data && Array.isArray(data.authorizedImageUsers)) ? data.authorizedImageUsers : null;
            if (!authImgUsers) {
                try {
                    const permRes = await fetch('/api/community-posts/permissions', { headers: { 'Accept': 'application/json' } });
                    if (permRes.ok) {
                        const permData = await safeReadApJson(permRes);
                        if (permData && Array.isArray(permData.authorizedImageUsers)) {
                            authImgUsers = permData.authorizedImageUsers;
                        }
                    }
                } catch (e) {}
            }
            renderAuthorizedUsersList(authImgUsers || []);

            if (!communityPostsList) return;
            const filtered = currentCommunityFilter === 'pending' ? pendingPosts : allPosts;

            if (filtered.length === 0) {
                communityPostsList.innerHTML = `
                    <div style="text-align:center; padding:45px; background:var(--surface-color); border-radius:14px; border:1px solid var(--border-color); color:var(--secondary-text);">
                        <i class="fas fa-check-double" style="font-size:2.6rem; color:#28a745; margin-bottom:12px;"></i>
                        <h3 style="margin:0 0 6px;">${apt('noPostsTitle')}</h3>
                        <p style="margin:0;">${apt('noPostsSub')}</p>
                    </div>
                `;
                return;
            }

            communityPostsList.innerHTML = filtered.map(post => {
                const isPending = post.status === 'pending';
                const isApproved = post.status === 'approved';
                const isRejected = post.status === 'rejected';
                const authorName = post.author_name || post.authorName || 'بەکارهێنەر';
                const authorUsername = post.author_username || post.authorUsername || '';
                const authorRole = post.author_role || post.authorRole || 'student';
                const postLang = normApPostLang(post.lang, 'ku_ba');
                const isGlobalPost = postLang === 'all';
                const postLangBadgeText = isGlobalPost ? `🌐 ${getApAllLangsLabel()}` : getLangBadgeText(postLang);
                const statusBadge = isPending
                    ? '<span style="background:#fef3c7; color:#b45309; padding:3px 10px; border-radius:999px; font-size:0.78rem; font-weight:bold;">⏳</span>'
                    : isApproved
                        ? '<span style="background:#dcfce7; color:#15803d; padding:3px 10px; border-radius:999px; font-size:0.78rem; font-weight:bold;">✅</span>'
                        : '<span style="background:#fee2e2; color:#b91c1c; padding:3px 10px; border-radius:999px; font-size:0.78rem; font-weight:bold;">❌</span>';

                return `
                    <div class="approval-card ${isApproved ? 'approved-border' : ''}" style="border-inline-start-color:${isPending ? '#f59e0b' : isApproved ? '#28a745' : '#dc3545'};">
                        <div class="approval-header">
                            <div class="teacher-meta">
                                <i class="fas fa-user-circle" style="font-size:1.5rem; color:#ea580c;"></i>
                                <div>
                                    <strong>${escapeApHtml(authorName)}</strong>
                                    ${authorUsername ? `<span style="font-size:0.8rem; color:var(--secondary-text); margin-inline-start:6px;">(@${escapeApHtml(authorUsername)})</span>` : ''}
                                    <span style="background:rgba(234,88,12,0.1); color:#c2410c; font-size:0.76rem; padding:2px 8px; border-radius:6px; margin-inline-start:6px;">
                                        ${authorRole === 'admin' ? 'Admin' : authorRole === 'teacher' ? 'Teacher' : 'Student'}
                                    </span>
                                    <span style="background:${isGlobalPost ? 'rgba(16,185,129,0.15)' : 'rgba(14,165,233,0.14)'}; color:${isGlobalPost ? '#047857' : '#0369a1'}; font-size:0.76rem; padding:2px 8px; border-radius:6px; margin-inline-start:6px; font-weight:700;">
                                        ${escapeApHtml(postLangBadgeText)}
                                    </span>
                                </div>
                            </div>
                            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                                ${statusBadge}
                                <span style="font-size:0.78rem; color:var(--secondary-text);">
                                    ${new Date(post.createdAt || Date.now()).toLocaleString(getLocaleForLang(activeLang))}
                                </span>
                            </div>
                        </div>

                        <div style="margin-bottom:14px;">
                            <h3 style="margin:0 0 8px; font-size:1.12rem;">${escapeApHtml(post.title)}</h3>
                            <p style="margin:0 0 10px; color:var(--primary-text); white-space:pre-line; line-height:1.7;">${escapeApHtml(post.content)}</p>
                            ${post.imageUrl ? `<img src="${escapeApHtml(post.imageUrl)}" alt="وێنێ پۆستی" style="max-width:340px; max-height:240px; border-radius:10px; border:1px solid var(--border-color); display:block; margin-top:8px;">` : ''}
                            ${post.link ? `<div style="margin-top:8px; font-size:0.84rem;"><i class="fas fa-link"></i> <a href="${escapeApHtml(post.link)}" target="_blank" rel="noopener noreferrer" style="color:var(--blue-accent);">${escapeApHtml(post.link)}</a></div>` : ''}
                            <div style="margin-top:8px; font-size:0.8rem; color:var(--secondary-text);">
                                <i class="far fa-comments"></i> ${(post.comments || []).length} کۆمێنت
                            </div>
                        </div>

                        <div class="action-btn-group">
                            ${!isApproved ? `
                                <button type="button" class="btn-approve-action ap-mod-approve-btn" data-id="${escapeApHtml(post.id)}">
                                    <i class="fas fa-check-circle"></i> وەرگرتن و بەلاڤکرن
                                </button>
                            ` : ''}
                            <button type="button" class="btn-cancel ap-mod-edit-btn" data-id="${escapeApHtml(post.id)}" style="padding:8px 14px; font-size:0.86rem; color:#2563eb; border-color:rgba(37,99,235,0.4);">
                                <i class="fas fa-edit"></i> تەعدیلکرن
                            </button>
                            ${!isRejected ? `
                                <button type="button" class="btn-reject-action ap-mod-reject-btn" data-id="${escapeApHtml(post.id)}">
                                    <i class="fas fa-ban"></i> ڕەتکرن
                                </button>
                            ` : ''}
                            <button type="button" class="btn-delete-action ap-mod-delete-btn" data-id="${escapeApHtml(post.id)}">
                                <i class="fas fa-trash-alt"></i> ژێبرن
                            </button>
                        </div>
                    </div>
                `;
            }).join('');

            communityPostsList.querySelectorAll('.ap-mod-approve-btn').forEach(btn => {
                btn.addEventListener('click', () => moderateCommunityPost(btn.getAttribute('data-id'), 'approved'));
            });
            communityPostsList.querySelectorAll('.ap-mod-edit-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    const postId = btn.getAttribute('data-id');
                    const targetPost = filtered.find(p => String(p.id) === String(postId));
                    if (targetPost) openAdminPostEditModal(targetPost);
                });
            });
            communityPostsList.querySelectorAll('.ap-mod-reject-btn').forEach(btn => {
                btn.addEventListener('click', () => moderateCommunityPost(btn.getAttribute('data-id'), 'rejected'));
            });
            communityPostsList.querySelectorAll('.ap-mod-delete-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    const postId = btn.getAttribute('data-id');
                    openApConfirm('ئایا تۆ پشتڕاستی کو دەتەوێت ڤی پۆستی ب تەمامی ژێ ببەی؟', () => deleteAdminCommunityPost(postId));
                });
            });
        } catch (err) {
            console.error(err);
            if (communityPostsList) {
                communityPostsList.innerHTML = `<div style="color:#dc3545; text-align:center; padding:25px;">${escapeApHtml(err.message)}</div>`;
            }
        }
    }

    function openAdminPostEditModal(post) {
        let modal = document.getElementById('ap-edit-post-modal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'ap-edit-post-modal';
            modal.style.cssText = 'display:none; position:fixed; inset:0; z-index:999999; background:rgba(15,23,42,0.8); backdrop-filter:blur(4px); align-items:center; justify-content:center; padding:14px;';
            modal.innerHTML = `
                <div style="width:100%; max-width:560px; background:var(--surface-color, #ffffff); color:var(--primary-text, #111827); border-radius:18px; border:1px solid var(--border-color, #e5e7eb); box-shadow:0 24px 65px rgba(0,0,0,0.45); padding:22px; text-align:start;">
                    <div style="display:flex; justify-content:space-between; align-items:center; padding-bottom:12px; border-bottom:1px solid var(--border-color, #e5e7eb); margin-bottom:14px;">
                        <h3 style="margin:0; font-size:1.12rem;"><i class="fas fa-edit" style="color:#2563eb;"></i> تەعدیلکرنا پۆستی گشتی</h3>
                        <button type="button" id="ap-ep-close-btn" style="background:rgba(220,38,38,0.1); color:#dc2626; border:none; width:34px; height:34px; border-radius:50%; font-size:1.1rem; cursor:pointer;">&times;</button>
                    </div>
                    <form id="ap-ep-form" style="display:flex; flex-direction:column; gap:12px;">
                        <div>
                            <label style="display:block; font-weight:700; margin-bottom:5px; font-size:0.86rem;">ناڤونیشانێ پۆستی</label>
                            <input type="text" id="ap-ep-title" required style="width:100%; padding:10px 12px; border-radius:10px; border:1px solid var(--border-color, #d1d5db); background:var(--surface-color, #fff); color:var(--primary-text, #111827); font-family:inherit; box-sizing:border-box;">
                        </div>
                        <div>
                            <label style="display:block; font-weight:700; margin-bottom:5px; font-size:0.86rem;">زمان <span style="color:#dc2626;">*</span></label>
                            <select id="ap-ep-lang" required data-lang-select="true" style="width:100%; padding:10px 12px; border-radius:10px; border:1px solid var(--border-color, #d1d5db); background:var(--surface-color, #fff); color:var(--primary-text, #111827); font-family:inherit; box-sizing:border-box;"></select>
                        </div>
                        <div>
                            <label style="display:block; font-weight:700; margin-bottom:5px; font-size:0.86rem;">ناڤەڕۆک</label>
                            <textarea id="ap-ep-content" rows="5" required style="width:100%; padding:10px 12px; border-radius:10px; border:1px solid var(--border-color, #d1d5db); background:var(--surface-color, #fff); color:var(--primary-text, #111827); font-family:inherit; box-sizing:border-box; resize:vertical;"></textarea>
                        </div>
                        <div>
                            <label style="display:block; font-weight:700; margin-bottom:5px; font-size:0.86rem;">لینک یان ڕێیا وێنەی (URL)</label>
                            <input type="text" id="ap-ep-file-url" dir="ltr" placeholder="https://..." style="width:100%; padding:10px 12px; border-radius:10px; border:1px solid var(--border-color, #d1d5db); background:var(--surface-color, #fff); color:var(--primary-text, #111827); font-family:inherit; box-sizing:border-box; text-align:start;">
                        </div>
                        <label style="display:inline-flex; align-items:center; gap:8px; font-size:0.85rem; cursor:pointer;">
                            <input type="checkbox" id="ap-ep-remove-img">
                            <span>لابردنا وێنە / لینکێ پێوەبەستراو</span>
                        </label>
                        <div id="ap-ep-err" style="display:none; color:#dc2626; font-size:0.85rem; font-weight:700;"></div>
                        <div style="display:flex; justify-content:flex-end; gap:10px; margin-top:4px;">
                            <button type="button" id="ap-ep-cancel-btn" class="btn-cancel" style="padding:9px 18px; border-radius:10px;">پەشیمانبوون</button>
                            <button type="submit" id="ap-ep-save-btn" class="btn-save" style="padding:9px 20px; border-radius:10px; background:#2563eb; color:#fff; border:none;">
                                <i class="fas fa-save"></i> پاشکەفتنا تەعدیلێ
                            </button>
                        </div>
                    </form>
                </div>
            `;
            document.body.appendChild(modal);
            const closeEp = () => { modal.style.display = 'none'; };
            modal.querySelector('#ap-ep-close-btn').addEventListener('click', closeEp);
            modal.querySelector('#ap-ep-cancel-btn').addEventListener('click', closeEp);
            modal.addEventListener('click', (e) => { if (e.target === modal) closeEp(); });
        }

        const titleEl = modal.querySelector('#ap-ep-title');
        const langEl = modal.querySelector('#ap-ep-lang');
        const contentEl = modal.querySelector('#ap-ep-content');
        const fileUrlEl = modal.querySelector('#ap-ep-file-url');
        const removeImgEl = modal.querySelector('#ap-ep-remove-img');
        const errEl = modal.querySelector('#ap-ep-err');

        const postLang = normApPostLang(post.lang || post.dialect, 'ku_ba');
        if (langEl && typeof window.renderLanguageSelectOptions === 'function') {
            langEl.innerHTML = window.renderLanguageSelectOptions(postLang === 'all' ? '' : postLang, true);
        }
        if (langEl) {
            let allOpt = langEl.querySelector('option[value="all"]');
            if (!allOpt) {
                allOpt = document.createElement('option');
                allOpt.value = 'all';
                if (langEl.options && langEl.options.length > 1) {
                    langEl.insertBefore(allOpt, langEl.options[1]);
                } else {
                    langEl.appendChild(allOpt);
                }
            }
            allOpt.textContent = `🌐 ${getApAllLangsLabel()}`;
            langEl.value = postLang;
        }
        titleEl.value = post.title || '';
        contentEl.value = post.content || '';
        fileUrlEl.value = post.imageUrl || post.link || '';
        removeImgEl.checked = false;
        errEl.style.display = 'none';

        const formEl = modal.querySelector('#ap-ep-form');
        const freshForm = formEl.cloneNode(true);
        formEl.parentNode.replaceChild(freshForm, formEl);
        freshForm.querySelector('#ap-ep-lang').value = postLang;
        freshForm.querySelector('#ap-ep-cancel-btn').addEventListener('click', () => { modal.style.display = 'none'; });

        freshForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const fErr = freshForm.querySelector('#ap-ep-err');
            const fSave = freshForm.querySelector('#ap-ep-save-btn');
            const nextTitle = extractApPostLangTag(freshForm.querySelector('#ap-ep-title').value).text;
            const nextLang = normApPostLang(freshForm.querySelector('#ap-ep-lang').value, '');
            const nextContent = extractApPostLangTag(freshForm.querySelector('#ap-ep-content').value).text;
            const nextUrl = freshForm.querySelector('#ap-ep-file-url').value.trim();
            const removeImage = freshForm.querySelector('#ap-ep-remove-img').checked;
            if (!nextLang) {
                fErr.textContent = apt('langReqErr');
                fErr.style.display = 'block';
                return;
            }
            if (!nextTitle || !nextContent) {
                fErr.textContent = 'تکایە ناڤونیشان و ناڤەڕۆکێ بنڤیسە.';
                fErr.style.display = 'block';
                return;
            }
            fErr.style.display = 'none';
            fSave.disabled = true;
            fSave.innerHTML = '<i class="fas fa-spinner fa-spin"></i>...';
            try {
                const payload = {
                    id: post.id,
                    postId: post.id,
                    title: nextTitle,
                    lang: nextLang,
                    dialect: nextLang === 'all' ? 'all' : nextLang,
                    content: `${nextTitle}\n\n${nextContent}\n[[lang:${nextLang}]]`,
                    file_url: removeImage ? '' : nextUrl,
                    removeImage: removeImage,
                    isAdmin: true
                };
                const token = localStorage.getItem('parwarda_token') || localStorage.getItem('token') || '';
                const headers = { 'Content-Type': 'application/json', 'Accept': 'application/json' };
                if (token) headers['Authorization'] = `Bearer ${token}`;
                const res = await fetch(`${API_BASE_URL}/api/posts`, {
                    method: 'PUT',
                    headers,
                    body: JSON.stringify(payload)
                });
                const resData = await safeReadApJson(res);
                if (!res.ok) throw new Error((resData && resData.error) || 'تەعدیلکرنا پۆستی سەرنەگرت.');
                modal.style.display = 'none';
                showCommunityStatus('پۆست ب سەرکەفتی هاتە تەعدیلکرن ✅');
                await loadAdminCommunityPosts();
            } catch (err) {
                fErr.textContent = err.message || 'هەڵەیەک چێبوو.';
                fErr.style.display = 'block';
            } finally {
                fSave.disabled = false;
                fSave.innerHTML = '<i class="fas fa-save"></i> پاشکەفتنا تەعدیلێ';
            }
        });

        modal.style.display = 'flex';
    }

    async function moderateCommunityPost(postId, status) {
        try {
            const authHdrs = Object.assign({ 'Accept': 'application/json' }, getAuthHeaders(true));
            let res = await fetch(`${API_BASE_URL}/api/community-posts/${encodeURIComponent(postId)}/moderate`, {
                method: 'POST',
                headers: authHdrs,
                body: JSON.stringify({ status, isAdmin: true })
            });
            if (res.status === 404 && API_BASE_URL) {
                res = await fetch(`${API_BASE_URL}/api/admin/approve`, {
                    method: 'POST',
                    headers: authHdrs,
                    body: JSON.stringify({ table: 'posts', id: Number(postId) || postId, action: status === 'approved' ? 'approve' : 'reject' })
                });
            }
            if (!res.ok && res.status === 404) {
                res = await fetch(`/api/community-posts/${encodeURIComponent(postId)}/moderate`, {
                    method: 'POST',
                    headers: authHdrs,
                    body: JSON.stringify({ status, isAdmin: true })
                });
            }
            await safeReadApJson(res);
            if (!res.ok) throw new Error('کردار سەرکەفتی نەبوو');
            showCommunityStatus(status === 'approved' ? 'پۆست ب سەرکەفتی هاتە وەرگرتن و بەلاڤکرن ✅' : 'پۆست هاتە ڕەتکرن.');
            await loadAdminCommunityPosts();
        } catch (err) {
            showCommunityStatus(err.message || 'هەڵەیەک چێبوو.', 'error');
        }
    }

    async function deleteAdminCommunityPost(postId) {
        try {
            const authHdrs = Object.assign({ 'Accept': 'application/json' }, getAuthHeaders(true));
            let res = await fetch(`${API_BASE_URL}/api/community-posts/${encodeURIComponent(postId)}`, {
                method: 'DELETE',
                headers: authHdrs,
                body: JSON.stringify({ isAdmin: true })
            });
            if (!res.ok) {
                const activeCf = (window.CloudflareLessons && typeof window.CloudflareLessons.getCurrentUser === 'function')
                    ? window.CloudflareLessons.getCurrentUser()
                    : null;
                const actorId = (activeCf && activeCf.id) ? String(activeCf.id) : 'admin';
                res = await fetch(`${API_BASE_URL}/api/posts`, {
                    method: 'DELETE',
                    headers: authHdrs,
                    body: JSON.stringify({ id: postId, user_id: actorId, isAdmin: true })
                });
            }
            if (!res.ok) throw new Error('نەشیا پۆستی ژێ ببەت');
            showCommunityStatus('پۆست ب سەرکەفتی هاتە ژێبرن.');
            await loadAdminCommunityPosts();
        } catch (err) {
            showCommunityStatus(err.message || 'هەڵەیەک چێبوو.', 'error');
        }
    }

    if (grantImageForm) {
        grantImageForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const username = grantUsernameInput ? grantUsernameInput.value.trim() : '';
            if (!username) return;
            const singleOnly = grantSingleOnlyInput ? grantSingleOnlyInput.checked : true;
            try {
                const res = await fetch('/api/community-posts/permissions', {
                    method: 'POST',
                    headers: Object.assign({ 'Accept': 'application/json' }, getAuthHeaders(true)),
                    body: JSON.stringify({ action: 'grant', username, singleOnly, isAdmin: true })
                });
                await safeReadApJson(res);
                if (!res.ok) throw new Error('نەشیا رێکپێدانێ تۆمار بکەت');
                if (grantUsernameInput) grantUsernameInput.value = '';
                showCommunityStatus(`رێکپێدانا وێنە بەلاڤکرنێ بۆ (${username}) هاتە دان ✅`);
                await loadAdminCommunityPosts();
            } catch (err) {
                showCommunityStatus(err.message || 'هەڵەیەک چێبوو.', 'error');
            }
        });
    }

    communityFilterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            communityFilterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentCommunityFilter = btn.getAttribute('data-filter') || 'pending';
            loadAdminCommunityPosts();
        });
    });

    if (refreshCommunityBtn) {
        refreshCommunityBtn.addEventListener('click', loadAdminCommunityPosts);
    }

    const communityPostsTab = document.querySelector('.admin-tab[data-view="community-posts-view"]');
    if (communityPostsTab) {
        communityPostsTab.addEventListener('click', loadAdminCommunityPosts);
    }

    // ==========================================
    // 8. ADMIN STUDY STUDIO (FLASHCARDS & MCQS - AI + CODE CONVERTER)
    // ==========================================
    let isStudyStudioInitialized = false;
    function initStudyStudio() {
        if (isStudyStudioInitialized) return;
        const gradeSel = document.getElementById('ap-studio-grade');
        const subjectSel = document.getElementById('ap-studio-subject');
        if (!gradeSel || !subjectSel) return;
        isStudyStudioInitialized = true;

        let studioMode = 'flashcards'; // 'flashcards' | 'quizzes'
        let studioDraftItems = [];
        let uploadedAiFileBase64 = '';
        let uploadedAiFileType = '';
        let uploadedCodeFileName = '';

        const branchWrap = document.getElementById('ap-studio-branch-wrap');
        const branchSel = document.getElementById('ap-studio-branch');
        const uniWrap = document.getElementById('ap-studio-uni-wrap');
        const uniSel = document.getElementById('ap-studio-uni');
        const deptWrap = document.getElementById('ap-studio-dept-wrap');
        const deptSel = document.getElementById('ap-studio-dept');
        const stageWrap = document.getElementById('ap-studio-stage-wrap');
        const stageSel = document.getElementById('ap-studio-stage');
        const stageToolsEl = document.getElementById('ap-studio-stage-tools');
        const stageCountBtnsEl = document.getElementById('ap-studio-stage-count-btns');
        const quickAddSubInput = document.getElementById('ap-studio-quick-add-subject');
        const quickAddSubBtn = document.getElementById('ap-studio-quick-add-subject-btn');
        const customSubWrap = document.getElementById('ap-studio-custom-subject-wrap');
        const customSubInput = document.getElementById('ap-studio-custom-subject');
        const modeFcBtn = document.getElementById('ap-studio-mode-fc');
        const modeQuizBtn = document.getElementById('ap-studio-mode-quiz');
        const langSel = document.getElementById('ap-studio-lang');
        const chapterInput = document.getElementById('ap-studio-chapter');
        const countSel = document.getElementById('ap-studio-count');
        const aiFileInput = document.getElementById('ap-studio-ai-file');
        const notesInput = document.getElementById('ap-studio-notes');
        const aiGenBtn = document.getElementById('ap-studio-ai-generate-btn');
        const codeFileInput = document.getElementById('ap-studio-code-file');
        const codeFilenameEl = document.getElementById('ap-studio-code-filename');
        const codeInput = document.getElementById('ap-studio-code-input');
        const codeParseBtn = document.getElementById('ap-studio-code-parse-btn');
        const codeAiBtn = document.getElementById('ap-studio-code-ai-btn');
        const statusEl = document.getElementById('ap-studio-status');
        const previewTitleEl = document.getElementById('ap-studio-preview-title');
        const previewListEl = document.getElementById('ap-studio-preview-list');
        const addManualBtn = document.getElementById('ap-studio-add-manual-btn');
        const clearBtn = document.getElementById('ap-studio-clear-btn');
        const publishBtn = document.getElementById('ap-studio-publish-btn');

        function showStudioStatus(msg, type = 'info') {
            if (!statusEl) return;
            statusEl.style.display = 'block';
            statusEl.textContent = msg;
            if (type === 'error') {
                statusEl.style.background = 'rgba(239,68,68,0.14)';
                statusEl.style.color = '#ef4444';
                statusEl.style.border = '1px solid rgba(239,68,68,0.35)';
            } else if (type === 'success') {
                statusEl.style.background = 'rgba(16,185,129,0.14)';
                statusEl.style.color = '#10b981';
                statusEl.style.border = '1px solid rgba(16,185,129,0.35)';
            } else {
                statusEl.style.background = 'rgba(14,165,233,0.12)';
                statusEl.style.color = '#0ea5e9';
                statusEl.style.border = '1px solid rgba(14,165,233,0.3)';
            }
        }

        function esc(s) {
            return String(s ?? '')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;');
        }

        // Populate Grades with localized names (Admin sees ALL school grades AND University/Institutes)
        function populateStudioGrades() {
            const activeLang = getActiveAppLang();
            const prev = gradeSel.value || '12';
            const usableGrades = (gradesConfig || []);
            gradeSel.innerHTML = usableGrades.map(g => {
                const label = (dataStore && typeof dataStore.getLocalizedGradeName === 'function')
                    ? dataStore.getLocalizedGradeName(g.id, activeLang)
                    : g.name;
                return `<option value="${esc(g.id)}" ${String(g.id) === String(prev) ? 'selected' : ''}>${esc(label)}</option>`;
            }).join('');
        }
        function populateStudioBranchOptions() {
            if (!branchSel) return;
            const prevBr = branchSel.value || '';
            branchSel.innerHTML = `
                <option value="">${esc(apt('branchPlaceholder'))}</option>
                <option value="scientific">${esc(apt('branchSci'))}</option>
                <option value="literary">${esc(apt('branchLit'))}</option>
                <option value="both">${esc(apt('branchBoth'))}</option>
            `;
            if (prevBr && ['scientific', 'literary', 'both'].includes(prevBr)) {
                branchSel.value = prevBr;
            }
        }
        populateStudioGrades();
        populateStudioBranchOptions();
        window.addEventListener('languageChanged', () => {
            populateStudioGrades();
            populateStudioBranchOptions();
            refreshStudioStagesAndSubjects();
        });

        const allUnis = (typeof dataStore.getUniversities === 'function')
            ? dataStore.getUniversities()
            : (window.UNIVERSITY_INSTITUTIONS || []);
        const allDepts = (typeof dataStore.getUniversityDepartments === 'function')
            ? dataStore.getUniversityDepartments()
            : (window.UNIVERSITY_DEPARTMENTS || []);

        if (uniSel) {
            uniSel.innerHTML = allUnis.map((u, idx) => `<option value="${esc(u.id)}" ${idx === 0 ? 'selected' : ''}>${esc(u.nameKu)}</option>`).join('')
                + `<option value="all">— هەموو زانکۆ و پەیمانگە (${allDepts.length} بەش) —</option>`;
        }

        function repopulateStudioDepts() {
            if (!deptSel) return;
            const prevDept = deptSel.value;
            const chosenUni = uniSel ? uniSel.value : 'all';
            const list = (chosenUni && chosenUni !== 'all')
                ? allDepts.filter(d => String(d.universityId) === String(chosenUni))
                : allDepts;
            deptSel.innerHTML = list.map(d => {
                const label = (chosenUni === 'all' && d.universityName)
                    ? `${d.universityName} — ${d.nameKu}`
                    : d.nameKu;
                return `<option value="${esc(d.id)}">${esc(label)}</option>`;
            }).join('');
            if (prevDept && list.some(d => String(d.id) === String(prevDept))) {
                deptSel.value = prevDept;
            }
        }

        function refreshStudioSubjectsAndTools() {
            const isUniv = gradeSel.value === 'univ';
            const deptObj = isUniv && deptSel ? (allDepts.find(d => d.id === deptSel.value) || allDepts[0]) : null;
            const activeStage = (isUniv && stageSel) ? (stageSel.value || '') : '';

            if (isUniv && deptObj) {
                const deptSubjects = (activeStage && typeof dataStore.getSubjectsForDepartmentStage === 'function')
                    ? dataStore.getSubjectsForDepartmentStage(deptObj.id, activeStage, true)
                    : ((typeof dataStore.getSubjectsForDepartment === 'function') ? dataStore.getSubjectsForDepartment(deptObj.id, true, activeStage) : []);
                const prevSub = subjectSel.value;
                const list = deptSubjects.length > 0 ? deptSubjects : ((dataStore.getAllSubjects ? dataStore.getAllSubjects() : []) || []);
                const activeLang = getActiveAppLang();
                subjectSel.innerHTML = list.map(s => {
                    const sLabel = (dataStore && typeof dataStore.getLocalizedSubjectName === 'function')
                        ? dataStore.getLocalizedSubjectName(s, activeLang)
                        : s.name;
                    return `<option value="${esc(s.name)}">${esc(sLabel)}</option>`;
                }).join('')
                    + `<option value="__custom__">${esc(apt('customSubjectOpt'))}</option>`;
                if (prevSub && Array.from(subjectSel.options).some(o => o.value === prevSub)) {
                    subjectSel.value = prevSub;
                }

                // Render Super Admin 1-click stage count controls & stage subject quick-add
                if (stageToolsEl) {
                    stageToolsEl.style.display = 'flex';
                    const stageCount = (typeof dataStore.getDepartmentStageCount === 'function')
                        ? dataStore.getDepartmentStageCount(deptObj.id)
                        : Number(deptObj.durationYears || 4);
                    if (stageCountBtnsEl) {
                        stageCountBtnsEl.innerHTML = [1, 2, 3, 4, 5, 6].map(n => {
                            const active = n === stageCount;
                            return `<button type="button" class="ap-studio-sc-btn" data-count="${n}" style="padding:4px 10px; border-radius:8px; border:1px solid ${active ? '#7c3aed' : 'var(--border-color)'}; background:${active ? '#7c3aed' : 'var(--surface-color)'}; color:${active ? '#fff' : 'var(--primary-text)'}; font-family:inherit; font-weight:800; font-size:0.78rem; cursor:pointer;">${n}</button>`;
                        }).join('');
                        stageCountBtnsEl.querySelectorAll('.ap-studio-sc-btn').forEach(btn => {
                            btn.addEventListener('click', () => {
                                const c = Number(btn.getAttribute('data-count'));
                                if (typeof dataStore.setDepartmentStageCount === 'function') {
                                    dataStore.setDepartmentStageCount(deptObj.id, c);
                                    refreshStudioStagesAndSubjects();
                                    showStudioStatus(`(${deptObj.nameKu}) -> ${c} ✅`, 'success');
                                }
                            });
                        });
                    }
                    if (quickAddSubInput) {
                        quickAddSubInput.placeholder = activeStage
                            ? `${apt('stageWord')} ${activeStage}...`
                            : '...';
                    }
                }
            } else {
                if (stageToolsEl) stageToolsEl.style.display = 'none';
                const prevSub = subjectSel.value;
                const gVal = String(gradeSel.value || '');
                const brVal = branchSel ? branchSel.value : '';
                let schoolSubs = [];
                if (typeof dataStore.getSubjectsForGrade === 'function') {
                    if (['10', '11', '12'].includes(gVal)) {
                        if (brVal === 'scientific' || brVal === 'literary') {
                            schoolSubs = dataStore.getSubjectsForGrade(gVal, null, null, brVal) || [];
                        } else {
                            const sciList = dataStore.getSubjectsForGrade(gVal, null, null, 'scientific') || [];
                            const litList = dataStore.getSubjectsForGrade(gVal, null, null, 'literary') || [];
                            const seen = new Set();
                            [...sciList, ...litList].forEach(s => {
                                const k = String(s.id || s.name || '').trim().toLowerCase();
                                if (!k || seen.has(k)) return;
                                seen.add(k);
                                schoolSubs.push(s);
                            });
                        }
                    } else {
                        schoolSubs = dataStore.getSubjectsForGrade(gVal) || [];
                    }
                }
                if (!schoolSubs.length) {
                    schoolSubs = (dataStore.getAllSubjects ? dataStore.getAllSubjects() : []) || [];
                }
                const activeLang = getActiveAppLang();
                subjectSel.innerHTML = schoolSubs.map(s => {
                    const sLabel = (dataStore && typeof dataStore.getLocalizedSubjectName === 'function')
                        ? dataStore.getLocalizedSubjectName(s, activeLang)
                        : s.name;
                    return `<option value="${esc(s.name)}">${esc(sLabel)}</option>`;
                }).join('')
                    + `<option value="__custom__">${esc(apt('customSubjectOpt'))}</option>`;
                if (prevSub && Array.from(subjectSel.options).some(o => o.value === prevSub)) {
                    subjectSel.value = prevSub;
                }
            }
            if (customSubWrap) {
                customSubWrap.style.display = subjectSel.value === '__custom__' ? 'block' : 'none';
            }
        }

        function refreshStudioStagesAndSubjects() {
            const gVal = String(gradeSel.value || '');
            const isUniv = gVal === 'univ';
            const isTrackGrade = ['10', '11', '12'].includes(gVal);
            if (branchWrap) branchWrap.style.display = isTrackGrade ? 'block' : 'none';
            if (branchSel && !isTrackGrade) branchSel.value = '';
            if (uniWrap) uniWrap.style.display = isUniv ? 'block' : 'none';
            if (deptWrap) deptWrap.style.display = isUniv ? 'block' : 'none';
            if (stageWrap) stageWrap.style.display = isUniv ? 'block' : 'none';

            if (isUniv) {
                if (deptSel && deptSel.options.length === 0) repopulateStudioDepts();
                const deptObj = deptSel ? (allDepts.find(d => d.id === deptSel.value) || allDepts[0]) : null;
                const maxYears = (deptObj && typeof dataStore.getDepartmentStageCount === 'function')
                    ? dataStore.getDepartmentStageCount(deptObj.id)
                    : Number((deptObj && deptObj.durationYears) || 4);
                if (stageSel) {
                    const prevStage = stageSel.value;
                    let opts = '';
                    for (let i = 1; i <= maxYears; i++) {
                        opts += `<option value="${i}">مەرحەلا ${i}</option>`;
                    }
                    opts += '<option value="">هەموو مەرحەلە</option>';
                    stageSel.innerHTML = opts;
                    if (prevStage && (prevStage === '' || Number(prevStage) <= maxYears)) {
                        stageSel.value = prevStage;
                    } else {
                        stageSel.value = '1';
                    }
                }
            }
            refreshStudioSubjectsAndTools();
        }

        function getResolvedStudioSubject() {
            if (subjectSel.value === '__custom__') {
                return (customSubInput && customSubInput.value.trim()) || 'بابەتێ گشتی';
            }
            return subjectSel.value || 'کیمیا';
        }

        repopulateStudioDepts();
        gradeSel.addEventListener('change', refreshStudioStagesAndSubjects);
        if (branchSel) branchSel.addEventListener('change', refreshStudioSubjectsAndTools);
        if (uniSel) {
            uniSel.addEventListener('change', () => {
                repopulateStudioDepts();
                refreshStudioStagesAndSubjects();
            });
        }
        if (deptSel) deptSel.addEventListener('change', refreshStudioStagesAndSubjects);
        if (stageSel) stageSel.addEventListener('change', refreshStudioSubjectsAndTools);
        subjectSel.addEventListener('change', () => {
            if (customSubWrap) customSubWrap.style.display = subjectSel.value === '__custom__' ? 'block' : 'none';
        });
        if (quickAddSubBtn && quickAddSubInput) {
            quickAddSubBtn.addEventListener('click', () => {
                const subName = quickAddSubInput.value.trim();
                const deptId = deptSel ? deptSel.value : '';
                const st = (stageSel && stageSel.value) ? stageSel.value : '1';
                if (!subName) {
                    showStudioStatus('تکایە ناڤێ بابەتی بنڤیسە.', 'error');
                    return;
                }
                if (deptId && typeof dataStore.addStageSubject === 'function') {
                    const added = dataStore.addStageSubject({ deptId, stage: st, name: subName });
                    if (added) {
                        quickAddSubInput.value = '';
                        if (stageSel && !stageSel.value) stageSel.value = st;
                        refreshStudioSubjectsAndTools();
                        subjectSel.value = added.name;
                        if (customSubWrap) customSubWrap.style.display = 'none';
                        showStudioStatus(`بابەتێ (${added.name}) د مەرحەلا ${st} دا هاتە زێدەکرن ✅`, 'success');
                    }
                }
            });
        }
        refreshStudioStagesAndSubjects();

        function updateModeButtons() {
            if (modeFcBtn && modeQuizBtn) {
                if (studioMode === 'flashcards') {
                    modeFcBtn.className = 'btn-save';
                    modeFcBtn.style.cssText = 'padding:8px 16px; background:#0ea5e9; border-color:#0ea5e9;';
                    modeQuizBtn.className = 'btn-cancel';
                    modeQuizBtn.style.cssText = 'padding:8px 16px;';
                } else {
                    modeQuizBtn.className = 'btn-save';
                    modeQuizBtn.style.cssText = 'padding:8px 16px; background:#7c3aed; border-color:#7c3aed;';
                    modeFcBtn.className = 'btn-cancel';
                    modeFcBtn.style.cssText = 'padding:8px 16px;';
                }
            }
            renderStudioPreview();
        }

        if (modeFcBtn) {
            modeFcBtn.addEventListener('click', () => {
                if (studioMode === 'flashcards') return;
                studioMode = 'flashcards';
                studioDraftItems = [];
                updateModeButtons();
            });
        }
        if (modeQuizBtn) {
            modeQuizBtn.addEventListener('click', () => {
                if (studioMode === 'quizzes') return;
                studioMode = 'quizzes';
                studioDraftItems = [];
                updateModeButtons();
            });
        }

        if (aiFileInput) {
            aiFileInput.addEventListener('change', () => {
                const file = aiFileInput.files && aiFileInput.files[0];
                uploadedAiFileBase64 = '';
                uploadedAiFileType = '';
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                    uploadedAiFileBase64 = String(reader.result || '');
                    uploadedAiFileType = file.type || '';
                };
                reader.readAsDataURL(file);
            });
        }

        if (codeFileInput) {
            codeFileInput.addEventListener('change', () => {
                const file = codeFileInput.files && codeFileInput.files[0];
                if (!file) return;
                uploadedCodeFileName = file.name;
                if (codeFilenameEl) codeFilenameEl.textContent = file.name;
                const reader = new FileReader();
                reader.onload = () => {
                    if (codeInput) codeInput.value = String(reader.result || '');
                    showStudioStatus(`فایلێ (${file.name}) هاتە خوێندن. نوکە کلیک لسەر "گۆڕینا ڕاستەوخۆ" یان "گۆڕین ب AI" بکە.`, 'info');
                };
                reader.readAsText(file, 'utf-8');
            });
        }

        function renderStudioPreview() {
            if (!previewListEl || !previewTitleEl) return;
            const modeLabel = studioMode === 'flashcards' ? 'فلاش کارت' : 'پرسیارێن هەلبژارتن';
            previewTitleEl.textContent = `پێشبینین و دەستکاریکرن — ${modeLabel} (${studioDraftItems.length} دانە)`;

            if (studioDraftItems.length === 0) {
                previewListEl.innerHTML = `
                    <div style="text-align:center; padding:26px; color:var(--secondary-text); font-size:0.9rem;">
                        چ ${modeLabel} نەهاتینە ئامادەکرن. ب AI چێبکە، فایلێ کۆدێ ئەپلود بکە، یان ب دەستی زێدە بکە.
                    </div>
                `;
                return;
            }

            if (studioMode === 'flashcards') {
                previewListEl.innerHTML = studioDraftItems.map((item, idx) => `
                    <div style="padding:12px; border-radius:12px; border:1px solid var(--border-color); background:var(--bg-color); display:flex; flex-direction:column; gap:8px;">
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                            <strong style="font-size:0.86rem; color:#0ea5e9;">فلاش کارت #${idx + 1}</strong>
                            <button type="button" class="btn-delete-action ap-studio-del-btn" data-idx="${idx}" style="padding:4px 10px; font-size:0.78rem;">
                                <i class="fas fa-trash"></i> ژێبرن
                            </button>
                        </div>
                        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:8px;">
                            <div>
                                <label style="font-size:0.75rem; color:var(--secondary-text);">ڕووێ پێشێ (پرسیار / زاراوە):</label>
                                <textarea class="ap-fc-edit-front" data-idx="${idx}" rows="2" style="width:100%; padding:8px; border-radius:8px; border:1px solid var(--border-color); background:var(--surface-color); color:var(--primary-text); font-family:inherit; box-sizing:border-box;">${esc(item.front)}</textarea>
                            </div>
                            <div>
                                <label style="font-size:0.75rem; color:var(--secondary-text);">ڕووێ پشتێ (بەرسڤ / پێناسە):</label>
                                <textarea class="ap-fc-edit-back" data-idx="${idx}" rows="2" style="width:100%; padding:8px; border-radius:8px; border:1px solid var(--border-color); background:var(--surface-color); color:var(--primary-text); font-family:inherit; box-sizing:border-box;">${esc(item.back)}</textarea>
                            </div>
                        </div>
                        <input type="text" class="ap-fc-edit-hint" data-idx="${idx}" value="${esc(item.hint || '')}" placeholder="تێبینی / Hint (ئیختیاری)" style="width:100%; padding:7px 10px; border-radius:8px; border:1px solid var(--border-color); background:var(--surface-color); color:var(--primary-text); font-family:inherit; font-size:0.83rem; box-sizing:border-box;">
                    </div>
                `).join('');

                previewListEl.querySelectorAll('.ap-fc-edit-front').forEach(el => {
                    el.addEventListener('input', () => {
                        const i = Number(el.getAttribute('data-idx'));
                        if (studioDraftItems[i]) studioDraftItems[i].front = el.value;
                    });
                });
                previewListEl.querySelectorAll('.ap-fc-edit-back').forEach(el => {
                    el.addEventListener('input', () => {
                        const i = Number(el.getAttribute('data-idx'));
                        if (studioDraftItems[i]) studioDraftItems[i].back = el.value;
                    });
                });
                previewListEl.querySelectorAll('.ap-fc-edit-hint').forEach(el => {
                    el.addEventListener('input', () => {
                        const i = Number(el.getAttribute('data-idx'));
                        if (studioDraftItems[i]) studioDraftItems[i].hint = el.value;
                    });
                });
            } else {
                previewListEl.innerHTML = studioDraftItems.map((item, idx) => `
                    <div style="padding:12px; border-radius:12px; border:1px solid var(--border-color); background:var(--bg-color); display:flex; flex-direction:column; gap:8px;">
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                            <strong style="font-size:0.86rem; color:#7c3aed;">پرسیار #${idx + 1}</strong>
                            <button type="button" class="btn-delete-action ap-studio-del-btn" data-idx="${idx}" style="padding:4px 10px; font-size:0.78rem;">
                                <i class="fas fa-trash"></i> ژێبرن
                            </button>
                        </div>
                        <textarea class="ap-qz-edit-q" data-idx="${idx}" rows="2" style="width:100%; padding:8px; border-radius:8px; border:1px solid var(--border-color); background:var(--surface-color); color:var(--primary-text); font-family:inherit; box-sizing:border-box;">${esc(item.question)}</textarea>
                        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(190px, 1fr)); gap:6px;">
                            ${(item.options || ['', '', '', '']).map((opt, oIdx) => `
                                <div style="display:flex; align-items:center; gap:6px;">
                                    <input type="radio" name="ap-qz-correct-${idx}" class="ap-qz-edit-correct" data-idx="${idx}" value="${oIdx}" ${Number(item.correctIndex) === oIdx ? 'checked' : ''} title="بەرسڤا درست">
                                    <input type="text" class="ap-qz-edit-opt" data-idx="${idx}" data-opt="${oIdx}" value="${esc(opt)}" style="flex:1; padding:6px 8px; border-radius:8px; border:1px solid var(--border-color); background:var(--surface-color); color:var(--primary-text); font-family:inherit; font-size:0.84rem;">
                                </div>
                            `).join('')}
                        </div>
                        <input type="text" class="ap-qz-edit-exp" data-idx="${idx}" value="${esc(item.explanation || '')}" placeholder="شیکار و ڕوونکردنەوە (ئیختیاری)" style="width:100%; padding:7px 10px; border-radius:8px; border:1px solid var(--border-color); background:var(--surface-color); color:var(--primary-text); font-family:inherit; font-size:0.83rem; box-sizing:border-box;">
                    </div>
                `).join('');

                previewListEl.querySelectorAll('.ap-qz-edit-q').forEach(el => {
                    el.addEventListener('input', () => {
                        const i = Number(el.getAttribute('data-idx'));
                        if (studioDraftItems[i]) studioDraftItems[i].question = el.value;
                    });
                });
                previewListEl.querySelectorAll('.ap-qz-edit-opt').forEach(el => {
                    el.addEventListener('input', () => {
                        const i = Number(el.getAttribute('data-idx'));
                        const o = Number(el.getAttribute('data-opt'));
                        if (studioDraftItems[i] && Array.isArray(studioDraftItems[i].options)) {
                            studioDraftItems[i].options[o] = el.value;
                        }
                    });
                });
                previewListEl.querySelectorAll('.ap-qz-edit-correct').forEach(el => {
                    el.addEventListener('change', () => {
                        const i = Number(el.getAttribute('data-idx'));
                        if (studioDraftItems[i]) studioDraftItems[i].correctIndex = Number(el.value) || 0;
                    });
                });
                previewListEl.querySelectorAll('.ap-qz-edit-exp').forEach(el => {
                    el.addEventListener('input', () => {
                        const i = Number(el.getAttribute('data-idx'));
                        if (studioDraftItems[i]) studioDraftItems[i].explanation = el.value;
                    });
                });
            }

            previewListEl.querySelectorAll('.ap-studio-del-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    const i = Number(btn.getAttribute('data-idx'));
                    studioDraftItems.splice(i, 1);
                    renderStudioPreview();
                });
            });
        }

        async function runStudioAiRequest(actionType) {
            const studioLang = normLang(langSel ? langSel.value : '', '');
            if (!studioLang) {
                showStudioStatus(apt('langReqErr'), 'error');
                if (langSel) langSel.focus();
                return;
            }
            const btn = actionType === 'convert_code' ? codeAiBtn : aiGenBtn;
            const origHtml = btn ? btn.innerHTML : '';
            if (btn) {
                btn.disabled = true;
                btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> ...';
            }
            try {
                showStudioStatus('AI...', 'info');
                const activeKey = typeof window.getUserApiKey === 'function' ? window.getUserApiKey() : (localStorage.getItem('user_gemini_api_key') || localStorage.getItem('custom_gemini_api_key') || '');
                const activeModel = typeof window.getUserGeminiModel === 'function' ? window.getUserGeminiModel() : (localStorage.getItem('custom_gemini_model') || 'gemini-4-hydrogen');
                const studioHeaders = { 'Content-Type': 'application/json', 'x-gemini-model': activeModel };
                if (activeKey) studioHeaders['x-custom-key'] = activeKey;
                const resp = await fetch('/api/gemini/generate-study-items', {
                    method: 'POST',
                    headers: studioHeaders,
                    body: JSON.stringify({
                        mode: studioMode,
                        action: actionType,
                        model: activeModel,
                        grade: gradeSel.value || '12',
                        branch: (['10', '11', '12'].includes(String(gradeSel.value || '12')) && branchSel) ? (branchSel.value || '') : '',
                        departmentId: gradeSel.value === 'univ' && deptSel ? deptSel.value : '',
                        stage: gradeSel.value === 'univ' && stageSel ? stageSel.value : '',
                        subject: getResolvedStudioSubject(),
                        chapter: chapterInput ? chapterInput.value.trim() : '',
                        lang: studioLang,
                        count: countSel ? Number(countSel.value) : 10,
                        topicNotes: notesInput ? notesInput.value.trim() : '',
                        sourceCode: actionType === 'convert_code' && codeInput ? codeInput.value : '',
                        fileData: actionType === 'generate' ? uploadedAiFileBase64 : '',
                        fileType: actionType === 'generate' ? uploadedAiFileType : '',
                        fileName: uploadedCodeFileName
                    })
                });
                const data = await resp.json().catch(() => ({}));
                if (!resp.ok || !data.success) {
                    throw new Error(data.error || 'سەرنەکەفت د چێکرنێ دا');
                }
                const newItems = Array.isArray(data.items) ? data.items : [];
                if (newItems.length === 0) {
                    throw new Error('چ کارت یان پرسیار ژ ڤی کۆد/دەقی نەهاتنە دەرهێنان.');
                }
                studioDraftItems = [...studioDraftItems, ...newItems];
                renderStudioPreview();
                showStudioStatus(`${newItems.length} دانە ب سەرکەفتوویی هاتنە ئامادەکرن! دەستکاریێ بکە یان بەلاڤ بکە. ✅`, 'success');
            } catch (err) {
                showStudioStatus(err.message || 'هەڵەیەک چێبوو د پەیوەندیا AI دا.', 'error');
            } finally {
                if (btn) {
                    btn.disabled = false;
                    btn.innerHTML = origHtml;
                }
            }
        }

        if (aiGenBtn) {
            aiGenBtn.addEventListener('click', () => runStudioAiRequest('generate'));
        }

        if (codeParseBtn) {
            codeParseBtn.addEventListener('click', () => {
                const raw = codeInput ? codeInput.value.trim() : '';
                if (!raw) {
                    showStudioStatus('تکایە بەراهیێ کۆدەکێ بنڤیسە یان فایلەکێ ئەپلود بکە.', 'error');
                    return;
                }
                if (!window.StudyCodeParser) {
                    showStudioStatus('سیستەمێ شیکارکرنا کۆدێ نەهاتیە بارکرن.', 'error');
                    return;
                }
                const ch = chapterInput ? chapterInput.value.trim() : '';
                const parsed = studioMode === 'flashcards'
                    ? window.StudyCodeParser.parseCodeToFlashcards(raw, ch)
                    : window.StudyCodeParser.parseCodeToQuizzes(raw, ch);

                if (!parsed || parsed.length === 0) {
                    showStudioStatus('کۆد ب شێوازێ ڕاستەوخۆ نەهاتە ناسین. کلیک لسەر "گۆڕین ب AI" بکە دا ژیریا دەستکرد بخو بگۆڕیت!', 'error');
                    return;
                }
                studioDraftItems = [...studioDraftItems, ...parsed];
                renderStudioPreview();
                showStudioStatus(`${parsed.length} دانە ڕاستەوخۆ ژ کۆدێ هاتنە گۆڕین! ✅`, 'success');
            });
        }

        if (codeAiBtn) {
            codeAiBtn.addEventListener('click', () => {
                if (!codeInput || !codeInput.value.trim()) {
                    showStudioStatus('تکایە بەراهیێ فایلێ کۆدێ ئەپلود بکە یان کۆدێ بنڤیسە.', 'error');
                    return;
                }
                runStudioAiRequest('convert_code');
            });
        }

        if (addManualBtn) {
            addManualBtn.addEventListener('click', () => {
                const ch = chapterInput ? chapterInput.value.trim() : '';
                if (studioMode === 'flashcards') {
                    studioDraftItems.push({ front: '', back: '', hint: '', chapter: ch });
                } else {
                    studioDraftItems.push({
                        question: '',
                        options: ['بژاردە A', 'بژاردە B', 'بژاردە C', 'بژاردە D'],
                        correctIndex: 0,
                        explanation: '',
                        chapter: ch,
                        difficulty: 'ناوەند'
                    });
                }
                renderStudioPreview();
            });
        }

        if (clearBtn) {
            clearBtn.addEventListener('click', () => {
                studioDraftItems = [];
                renderStudioPreview();
                if (statusEl) statusEl.style.display = 'none';
            });
        }

        if (publishBtn) {
            publishBtn.addEventListener('click', () => {
                const lang = normLang(langSel ? langSel.value : '', '');
                if (!lang) {
                    showStudioStatus(apt('langReqErr'), 'error');
                    if (langSel) langSel.focus();
                    return;
                }
                if (studioDraftItems.length === 0) {
                    showStudioStatus('چ دانە د لیستا پێشبینینێ دا نینن بۆ بەلاڤکرنێ.', 'error');
                    return;
                }
                const grade = gradeSel.value || '12';
                const branch = (['10', '11', '12'].includes(String(grade)) && branchSel) ? (branchSel.value || '') : '';
                if (['10', '11', '12'].includes(String(grade)) && !branch) {
                    showStudioStatus(apt('branchReqErr'), 'error');
                    if (branchSel) branchSel.focus();
                    return;
                }
                const departmentId = (grade === 'univ' && deptSel) ? deptSel.value : '';
                const stage = (grade === 'univ' && stageSel) ? stageSel.value : '';
                const subject = getResolvedStudioSubject();
                if (grade === 'univ' && departmentId && subjectSel.value === '__custom__' && typeof dataStore.addStageSubject === 'function') {
                    dataStore.addStageSubject({ deptId: departmentId, stage: stage || '1', name: subject });
                }
                const defaultChapter = chapterInput ? chapterInput.value.trim() : '';

                const teachers = dataStore.getAllTeachers ? dataStore.getAllTeachers() : [];
                const activeCf = (window.CloudflareLessons && typeof window.CloudflareLessons.getCurrentUser === 'function')
                    ? window.CloudflareLessons.getCurrentUser()
                    : null;
                const activeProfile = (() => { try { return JSON.parse(localStorage.getItem('app_user_profile') || 'null'); } catch (e) { return null; } })();
                const fallbackTeacher = {
                    id: (activeCf && activeCf.id) ? String(activeCf.id) : ((activeProfile && activeProfile.teacherId) || 'admin'),
                    name: (activeCf && activeCf.full_name) || (activeProfile && activeProfile.name) || apt('adminDefault')
                };
                const matchedTeacher = teachers.find(t => normLang(t.lang || t.dialect, 'ku_ba') === lang && dataStore.matchesSubject(t.subject, subject, departmentId)) ||
                    fallbackTeacher;

                if (studioMode === 'flashcards') {
                    const validCards = studioDraftItems
                        .filter(c => String(c.front || '').trim() && String(c.back || '').trim())
                        .map(c => ({
                            teacherId: matchedTeacher.id,
                            teacherName: matchedTeacher.name,
                            grade,
                            branch,
                            departmentId,
                            stage,
                            subject,
                            chapter: c.chapter || defaultChapter,
                            front: String(c.front).trim(),
                            back: String(c.back).trim(),
                            hint: String(c.hint || '').trim(),
                            lang,
                            status: 'approved'
                        }));
                    if (validCards.length === 0) {
                        showStudioStatus('تکایە ڕووێ پێشێ و پشتێ یێ فلاش کارتان تژی بکە.', 'error');
                        return;
                    }
                    const saved = dataStore.saveFlashcardsBatch(validCards);
                    showStudioStatus(`${saved.length} فلاش کارت ب سەرکەفتوویی ل بابەتێ (${subject}) هاتنە بەلاڤکرن! ✅`, 'success');
                    studioDraftItems = [];
                    renderStudioPreview();
                    renderApprovals();
                } else {
                    const validQuizzes = studioDraftItems
                        .filter(q => String(q.question || '').trim() && Array.isArray(q.options) && q.options.length >= 2)
                        .map(q => ({
                            teacherId: matchedTeacher.id,
                            teacherName: matchedTeacher.name,
                            grade,
                            branch,
                            departmentId,
                            stage,
                            subject,
                            chapter: q.chapter || defaultChapter,
                            question: String(q.question).trim(),
                            options: q.options.map(o => String(o).trim()),
                            correctIndex: Number(q.correctIndex) || 0,
                            explanation: String(q.explanation || '').trim(),
                            difficulty: q.difficulty || 'ناوەند',
                            lang,
                            status: 'approved'
                        }));
                    if (validQuizzes.length === 0) {
                        showStudioStatus('تکایە دەقێ پرسیار و بژاردان تژی بکە.', 'error');
                        return;
                    }
                    const saved = dataStore.saveQuizzesBatch(validQuizzes);
                    showStudioStatus(`${saved.length} پرسیارێن هەلبژارتن ب سەرکەفتوویی ل بابەتێ (${subject}) هاتنە بەلاڤکرن! ✅`, 'success');
                    studioDraftItems = [];
                    renderStudioPreview();
                    renderApprovals();
                }
            });
        }
    }

    // ==========================================
    // 9. ADMIN BROADCASTS & LOCK-SCREEN PUSH MESSAGES
    // ==========================================
    function initAdminBroadcasts() {
        const form = document.getElementById('ap-broadcast-form');
        const titleInput = document.getElementById('ap-bc-title');
        const textInput = document.getElementById('ap-bc-text');
        const linkInput = document.getElementById('ap-bc-link');
        const targetTypeSel = document.getElementById('ap-bc-target-type');
        const targetRoleWrap = document.getElementById('ap-bc-target-role-wrap');
        const targetRoleSel = document.getElementById('ap-bc-target-role');
        const targetUserWrap = document.getElementById('ap-bc-target-user-wrap');
        const targetUserInput = document.getElementById('ap-bc-target-username');
        const filesInput = document.getElementById('ap-bc-files-input');
        const recordBtn = document.getElementById('ap-bc-record-btn');
        const uploadStatusEl = document.getElementById('ap-bc-upload-status');
        const attachmentsListEl = document.getElementById('ap-bc-attachments-list');
        const statusMsgEl = document.getElementById('ap-bc-status-msg');
        const clearBtn = document.getElementById('ap-bc-clear-btn');
        const sendBtn = document.getElementById('ap-bc-send-btn');
        const historyListEl = document.getElementById('ap-bc-history-list');
        const refreshBtn = document.getElementById('ap-bc-refresh-btn');
        const statLiveEl = document.getElementById('ap-bc-stat-live');
        const statSubsEl = document.getElementById('ap-bc-stat-subs');
        const countBadgeEl = document.getElementById('broadcasts-count-badge');

        if (!form || form.dataset.initialized === '1') return;
        form.dataset.initialized = '1';

        let pendingAttachments = [];
        let mediaRecorder = null;
        let recordChunks = [];
        let recordStream = null;

        function escBc(str) {
            return String(str == null ? '' : str).replace(/[&<>"']/g, c => ({
                '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
            }[c]));
        }

        function formatBcSize(bytes) {
            const n = Number(bytes || 0);
            if (!n) return '';
            if (n < 1024) return n + ' B';
            if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
            return (n / (1024 * 1024)).toFixed(1) + ' MB';
        }

        function showBcStatus(msg, isError = false) {
            if (!statusMsgEl) return;
            statusMsgEl.textContent = msg;
            statusMsgEl.style.display = msg ? 'block' : 'none';
            statusMsgEl.style.background = isError ? 'rgba(220,38,38,0.12)' : 'rgba(16,185,129,0.12)';
            statusMsgEl.style.color = isError ? '#dc2626' : '#059669';
            statusMsgEl.style.border = `1px solid ${isError ? '#dc2626' : '#10b981'}`;
            if (msg) {
                clearTimeout(statusMsgEl._timer);
                statusMsgEl._timer = setTimeout(() => {
                    statusMsgEl.style.display = 'none';
                }, 6000);
            }
        }

        function setUploadStatus(msg, isError = false) {
            if (!uploadStatusEl) return;
            uploadStatusEl.textContent = msg;
            uploadStatusEl.style.display = msg ? 'block' : 'none';
            uploadStatusEl.style.color = isError ? '#dc2626' : 'var(--blue-accent)';
        }

        function renderPendingAttachments() {
            if (!attachmentsListEl) return;
            if (!pendingAttachments.length) {
                attachmentsListEl.innerHTML = '<span style="font-size:0.78rem; color:var(--secondary-text);">چ فایل نەهاتینە هاوپێچکرن.</span>';
                return;
            }
            const iconMap = {
                pdf: 'fa-file-pdf|#dc2626',
                word: 'fa-file-word|#2b579a',
                excel: 'fa-file-excel|#217346',
                ppt: 'fa-file-powerpoint|#d24726',
                video: 'fa-file-video|#7c3aed',
                audio: 'fa-file-audio|#0284c7',
                image: 'fa-file-image|#059669',
                archive: 'fa-file-archive|#d97706',
                file: 'fa-file-alt|#475569'
            };
            attachmentsListEl.innerHTML = pendingAttachments.map((att, idx) => {
                const pair = (iconMap[att.kind] || iconMap.file).split('|');
                return `
                    <div style="display:inline-flex; align-items:center; gap:8px; padding:7px 11px; border-radius:10px; border:1px solid var(--border-color); background:var(--surface-color); font-size:0.82rem;">
                        <i class="fas ${pair[0]}" style="color:${pair[1]}; font-size:1rem;"></i>
                        <span style="font-weight:700; max-width:190px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escBc(att.name)}</span>
                        <span style="color:var(--secondary-text); font-size:0.74rem;">${escBc(formatBcSize(att.size))}</span>
                        <button type="button" class="ap-bc-remove-att-btn" data-idx="${idx}" style="border:none; background:rgba(220,38,38,0.12); color:#dc2626; width:22px; height:22px; border-radius:50%; cursor:pointer; font-weight:800;">&times;</button>
                    </div>
                `;
            }).join('');

            attachmentsListEl.querySelectorAll('.ap-bc-remove-att-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    const idx = Number(btn.getAttribute('data-idx'));
                    if (Number.isInteger(idx) && idx >= 0) {
                        pendingAttachments.splice(idx, 1);
                        renderPendingAttachments();
                    }
                });
            });
        }

        async function uploadFilesToBroadcastServer(fileList) {
            if (!fileList || !fileList.length) return;
            const fd = new FormData();
            for (let i = 0; i < fileList.length; i++) {
                fd.append('files', fileList[i]);
            }
            setUploadStatus(`دەمی ئەپلودکرنا ${fileList.length} فایلێ(ن)... چاڤەڕێ بە ⏳`);
            try {
                const res = await fetch('/api/broadcasts/upload', {
                    method: 'POST',
                    body: fd
                });
                const data = await res.json();
                if (!res.ok || !data.success) {
                    throw new Error(data.error || 'ئەپلودکرن سەرنەگرت.');
                }
                pendingAttachments = pendingAttachments.concat(data.files || []);
                renderPendingAttachments();
                setUploadStatus(`${(data.files || []).length} فایل ب سەرکەفتوویی هاتنە زێدەکرن ✅`);
                setTimeout(() => setUploadStatus(''), 3500);
            } catch (err) {
                setUploadStatus(err.message || 'هەڵە د ئەپلودکرنێ دا.', true);
            }
        }

        if (filesInput) {
            filesInput.addEventListener('change', async () => {
                if (filesInput.files && filesInput.files.length > 0) {
                    await uploadFilesToBroadcastServer(Array.from(filesInput.files));
                    filesInput.value = '';
                }
            });
        }

        if (recordBtn) {
            recordBtn.addEventListener('click', async () => {
                if (mediaRecorder && mediaRecorder.state === 'recording') {
                    mediaRecorder.stop();
                    return;
                }
                if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
                    showBcStatus('براوزەرێ تە پشتەڤانییا تۆمارکرنا دەنگی ناکەت؛ دشێی فایلێ دەنگی (.mp3 / .ogg) ئەپلود بکەی.', true);
                    return;
                }
                try {
                    recordStream = await navigator.mediaDevices.getUserMedia({ audio: true });
                    recordChunks = [];
                    const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
                        ? 'audio/webm;codecs=opus'
                        : (MediaRecorder.isTypeSupported('audio/ogg;codecs=opus') ? 'audio/ogg;codecs=opus' : '');
                    mediaRecorder = mimeType ? new MediaRecorder(recordStream, { mimeType }) : new MediaRecorder(recordStream);

                    mediaRecorder.ondataavailable = (ev) => {
                        if (ev.data && ev.data.size > 0) recordChunks.push(ev.data);
                    };

                    mediaRecorder.onstop = async () => {
                        recordBtn.innerHTML = '<i class="fas fa-microphone"></i> تۆمارکرنا دەنگی';
                        recordBtn.style.background = '';
                        recordBtn.style.color = '#0284c7';
                        try {
                            if (recordStream) recordStream.getTracks().forEach(t => t.stop());
                        } catch (e) {}
                        if (recordChunks.length > 0) {
                            const recType = (mediaRecorder && mediaRecorder.mimeType) || 'audio/webm';
                            const ext = recType.includes('ogg') ? 'ogg' : 'webm';
                            const blob = new Blob(recordChunks, { type: recType });
                            const file = new File([blob], `voice-note-${Date.now()}.${ext}`, { type: recType });
                            await uploadFilesToBroadcastServer([file]);
                        }
                    };

                    mediaRecorder.start();
                    recordBtn.innerHTML = '<i class="fas fa-stop-circle"></i> ڕاگرتن و هاوپێچکرن';
                    recordBtn.style.background = '#dc2626';
                    recordBtn.style.color = '#ffffff';
                } catch (err) {
                    showBcStatus('نەشیا دەست بگەهینیتە مایکرۆفۆنێ: ' + (err.message || ''), true);
                }
            });
        }

        if (targetTypeSel) {
            targetTypeSel.addEventListener('change', () => {
                const v = targetTypeSel.value;
                if (targetRoleWrap) targetRoleWrap.style.display = v === 'role' ? 'block' : 'none';
                if (targetUserWrap) targetUserWrap.style.display = v === 'user' ? 'block' : 'none';
            });
        }

        document.querySelectorAll('.ap-bc-mode-card').forEach(card => {
            const radio = card.querySelector('input[type="radio"]');
            if (!radio) return;
            radio.addEventListener('change', () => {
                document.querySelectorAll('.ap-bc-mode-card').forEach(c => {
                    const checked = c.querySelector('input[type="radio"]')?.checked;
                    const mode = c.getAttribute('data-mode');
                    c.style.borderColor = checked ? (mode === 'immediate' ? '#ec4899' : 'var(--blue-accent)') : 'var(--border-color)';
                    c.style.background = checked ? (mode === 'immediate' ? 'rgba(236,72,153,0.08)' : 'rgba(37,99,235,0.07)') : 'var(--surface-color)';
                });
            });
        });

        function resetBroadcastForm() {
            if (titleInput) titleInput.value = '';
            if (textInput) textInput.value = '';
            if (linkInput) linkInput.value = '';
            if (targetTypeSel) {
                targetTypeSel.value = 'all';
                targetTypeSel.dispatchEvent(new Event('change'));
            }
            if (targetUserInput) targetUserInput.value = '';
            pendingAttachments = [];
            renderPendingAttachments();
        }

        if (clearBtn) {
            clearBtn.addEventListener('click', () => {
                resetBroadcastForm();
                showBcStatus('');
            });
        }

        async function loadBroadcastsHistory() {
            if (!historyListEl) return;
            try {
                const res = await fetch('/api/broadcasts?isAdmin=true');
                const data = await res.json();
                const list = Array.isArray(data.broadcasts) ? data.broadcasts : [];
                if (countBadgeEl) countBadgeEl.textContent = String(list.length);
                if (data.stats) {
                    if (statLiveEl) statLiveEl.innerHTML = `<i class="fas fa-circle" style="font-size:0.6rem;"></i> سەرهێل (Live): ${data.stats.liveClients || 0}`;
                    if (statSubsEl) statSubsEl.innerHTML = `<i class="fas fa-bell"></i> سەرشاشە (Push): ${data.stats.totalSubscriptions || 0}`;
                }

                if (!list.length) {
                    historyListEl.innerHTML = '<div style="text-align:center; padding:24px; color:var(--secondary-text);">هێشتا چ ریسال نەهاتینە هنارتن.</div>';
                    return;
                }

                historyListEl.innerHTML = list.map(b => {
                    const isImmediate = b.deliveryMode === 'immediate';
                    const targetLabel = b.targetType === 'role'
                        ? (b.targetValue === 'teacher' ? 'تەنێ مامۆستایان' : 'تەنێ قوتابیان')
                        : (b.targetType === 'user' ? ('@' + b.targetValue) : 'هەموو بەکارهێنەران');
                    const atts = Array.isArray(b.attachments) ? b.attachments : [];
                    const attChips = atts.map(a =>
                        `<a href="${escBc(a.url)}" target="_blank" rel="noopener noreferrer" style="display:inline-flex; align-items:center; gap:5px; padding:4px 9px; border-radius:8px; background:rgba(37,99,235,0.1); color:#2563eb; text-decoration:none; font-size:0.76rem; font-weight:700;"><i class="fas fa-paperclip"></i> ${escBc(a.name)}</a>`
                    ).join('');
                    const statsHtml = b.pushStats
                        ? `<span style="font-size:0.74rem; color:var(--secondary-text);">Live: ${b.pushStats.liveClients || 0} • Push: ${b.pushStats.sent || 0}</span>`
                        : '';
                    return `
                        <div style="border:1px solid var(--border-color); border-inline-start:5px solid ${isImmediate ? '#ec4899' : '#2563eb'}; border-radius:14px; padding:14px; display:flex; flex-direction:column; gap:8px; background:var(--background-color);">
                            <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px; flex-wrap:wrap;">
                                <div>
                                    <div style="display:flex; align-items:center; gap:7px; flex-wrap:wrap;">
                                        <strong style="font-size:1rem;">${escBc(b.title || 'پەیام ژ ئەدمینی')}</strong>
                                        <span style="padding:2px 9px; border-radius:99px; font-size:0.72rem; font-weight:700; background:${isImmediate ? 'rgba(236,72,153,0.14)' : 'rgba(37,99,235,0.14)'}; color:${isImmediate ? '#db2777' : '#2563eb'};">
                                            ${isImmediate ? '⚡ Push' : '🚪 On Visit'}
                                        </span>
                                        <span style="padding:2px 9px; border-radius:99px; font-size:0.72rem; font-weight:700; background:rgba(100,116,139,0.14); color:var(--primary-text);">
                                            ${escBc(targetLabel)}
                                        </span>
                                    </div>
                                    <div style="font-size:0.76rem; color:var(--secondary-text); margin-top:4px;">
                                        ${new Date(Number(b.createdAt || Date.now())).toLocaleString(getLocaleForLang(getActiveAppLang()))} ${statsHtml ? '• ' + statsHtml : ''}
                                    </div>
                                </div>
                                <div style="display:flex; gap:6px; flex-wrap:wrap;">
                                    <button type="button" class="btn-save ap-bc-resend-btn" data-id="${escBc(b.id)}" style="padding:6px 11px; font-size:0.78rem; background:#ec4899; border-color:#ec4899;">
                                        <i class="fas fa-bell"></i> دوبارە ئێکسەر بنێرە
                                    </button>
                                    <button type="button" class="btn-delete-action ap-bc-delete-btn" data-id="${escBc(b.id)}" style="padding:6px 11px; font-size:0.78rem;">
                                        <i class="fas fa-trash"></i> ژێبرن
                                    </button>
                                </div>
                            </div>
                            ${b.text ? `<div style="white-space:pre-wrap; font-size:0.9rem; line-height:1.65;">${escBc(b.text)}</div>` : ''}
                            ${b.link ? `<div style="font-size:0.82rem;"><a href="${escBc(b.link)}" target="_blank" rel="noopener noreferrer" style="color:#2563eb; word-break:break-all;"><i class="fas fa-link"></i> ${escBc(b.link)}</a></div>` : ''}
                            ${attChips ? `<div style="display:flex; flex-wrap:wrap; gap:6px;">${attChips}</div>` : ''}
                        </div>
                    `;
                }).join('');

                historyListEl.querySelectorAll('.ap-bc-resend-btn').forEach(btn => {
                    btn.addEventListener('click', async () => {
                        const id = btn.getAttribute('data-id');
                        btn.disabled = true;
                        try {
                            const r = await fetch(`/api/broadcasts/${encodeURIComponent(id)}/resend`, {
                                method: 'POST',
                                headers: getAuthHeaders(true),
                                body: JSON.stringify({ isAdmin: true })
                            });
                            const d = await r.json();
                            if (!r.ok) throw new Error(d.error || 'نەشیا دوبارە بنێریت.');
                            showBcStatus(`ئاگەهداریا ئێکسەر هاتە هنارتن ✅ (Live: ${d.pushStats?.liveClients || 0} • Push: ${d.pushStats?.sent || 0})`);
                            loadBroadcastsHistory();
                        } catch (err) {
                            showBcStatus(err.message || 'هەڵە چێبوو.', true);
                        } finally {
                            btn.disabled = false;
                        }
                    });
                });

                historyListEl.querySelectorAll('.ap-bc-delete-btn').forEach(btn => {
                    btn.addEventListener('click', () => {
                        const id = btn.getAttribute('data-id');
                        openApConfirm('ئایا پشتڕاستی ژ ژێبرنا ڤێ ریسالێ و فایلێن وێ؟', async () => {
                            try {
                                const r = await fetch(`/api/broadcasts/${encodeURIComponent(id)}?isAdmin=true`, {
                                    method: 'DELETE',
                                    headers: getAuthHeaders(true),
                                    body: JSON.stringify({ isAdmin: true })
                                });
                                const d = await r.json();
                                if (!r.ok) throw new Error(d.error || 'ژێبرن سەرنەگرت.');
                                showBcStatus('ریسال هاتە ژێبرن ✅');
                                loadBroadcastsHistory();
                            } catch (err) {
                                showBcStatus(err.message || 'هەڵە د ژێبرنێ دا.', true);
                            }
                        });
                    });
                });
            } catch (err) {
                historyListEl.innerHTML = '<div style="color:#dc2626; text-align:center; padding:18px;">هەڵە د بارکرنا ریسالان دا.</div>';
            }
        }

        if (refreshBtn) {
            refreshBtn.addEventListener('click', loadBroadcastsHistory);
        }

        const broadcastsTabBtn = document.querySelector('.admin-tab[data-view="admin-broadcasts-view"]');
        if (broadcastsTabBtn) {
            broadcastsTabBtn.addEventListener('click', loadBroadcastsHistory);
        }

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const title = titleInput ? titleInput.value.trim() : '';
            const text = textInput ? textInput.value.trim() : '';
            const link = linkInput ? linkInput.value.trim() : '';
            const targetType = targetTypeSel ? targetTypeSel.value : 'all';
            const targetValue = targetType === 'role'
                ? (targetRoleSel ? targetRoleSel.value : 'student')
                : (targetType === 'user' ? (targetUserInput ? targetUserInput.value.trim() : '') : '');
            const modeRadio = form.querySelector('input[name="ap-bc-delivery-mode"]:checked');
            const deliveryMode = modeRadio ? modeRadio.value : 'on_visit';

            if (!title && !text && !link && pendingAttachments.length === 0) {
                showBcStatus('تکایە ناڤونیشان، نڤیسین، لینک، یان فایلەکێ زێدە بکە.', true);
                return;
            }
            if (targetType === 'user' && !targetValue) {
                showBcStatus('تکایە یوزەرنەیم یان ID یا بەکارهێنەری بنڤیسە.', true);
                return;
            }

            if (sendBtn) {
                sendBtn.disabled = true;
                sendBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> دهێتە هنارتن...';
            }
            try {
                const res = await fetch('/api/broadcasts', {
                    method: 'POST',
                    headers: getAuthHeaders(true),
                    body: JSON.stringify({
                        isAdmin: true,
                        title: title || 'پەیام ژ ئەدمینی',
                        text,
                        link,
                        deliveryMode,
                        targetType,
                        targetValue,
                        attachments: pendingAttachments,
                        senderName: 'ئەدمینێ گشتی'
                    })
                });
                const data = await res.json();
                if (!res.ok || !data.success) {
                    throw new Error(data.error || 'نەشیا ریسالێ بنێریت.');
                }
                const statsNote = deliveryMode === 'immediate' && data.broadcast?.pushStats
                    ? ` (سەرهێل: ${data.broadcast.pushStats.liveClients || 0} • سەرشاشە/Push: ${data.broadcast.pushStats.sent || 0})`
                    : '';
                showBcStatus('ریسال ب سەرکەفتوویی هاتە هنارتن! ✅' + statsNote);
                resetBroadcastForm();
                loadBroadcastsHistory();
            } catch (err) {
                showBcStatus(err.message || 'هەڵەیەک چێبوو د هنارتنێ دا.', true);
            } finally {
                if (sendBtn) {
                    sendBtn.disabled = false;
                    sendBtn.innerHTML = '<i class="fas fa-paper-plane"></i> هنارتنا ریسالێ';
                }
            }
        });

        renderPendingAttachments();
        loadBroadcastsHistory();
    }

    // Listen for live teacher requests from Firestore
    window.addEventListener('teachersUpdated', () => {
        renderApprovals();
        renderTeachersManagement();
    });

    // Verify Super Admin Access on load
    if (dataStore.isCurrentUserSuperAdmin() || (window.CloudflareLessons && window.CloudflareLessons.isAdminUser())) {
        startAdminPanel();
    } else if (loginGate) {
        loginGate.style.display = 'flex';
    }
});


