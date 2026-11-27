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
            tabApprovals: 'جهێ وەرگرتنێ (بابەت)',
            tabCommunity: 'بەشێ پۆستان',
            tabTeachers: 'بەشێ مامۆستایان',
            tabUsers: 'بەشێ قوتابیان',
            tabCredentials: 'یوزەر و پاسوۆرد',
            tabAiTemplate: 'قالبی پاوەرپۆینت و AI',
            tabChat: 'چات و پشتەڤانی',
            tabDrive: 'کۆگای Google Drive',
            tabStudio: 'فلاش کارت و پرسیار',
            tabBroadcasts: 'هنارتنا ریسالان',
            v1Title: 'جهێ وەرگرتنا بابەتێن مامۆستایان',
            v1Sub: 'لسەر ناڤێ هەر مامۆستایەکی کلیک بکە دا بابەتێن وی ب بەش بەش ببینی (ڤیدیۆ، هەلبژارتن، فلاش کارت، مەلزەمە...).',
            v2Title: 'بەشێ مامۆستایان (وەرگرتن و تەعدیلکرنا پرۆفایلی)',
            v2Sub: 'مامۆستایێن نوو وەربگرە و پرۆفایل، وێنە، لینکێن سوشیال میدیایێ، پۆل و بەشێن وانا دیڤ دلێ خۆ تەعدیل بکە.',
            v3Title: 'بەشێ قوتابیان و تەعدیلکرنا پرۆفایلان',
            v3Sub: 'هەمی قوتابیێن تۆمارکری ببینە و پرۆفایل، وێنە، پۆل/زانکۆ و دەسەڵاتێن وانا تەعدیل بکە.',
            vCredTitle: 'بەشێ یوزەرنەیم و پاسوۆردان (هەژمار)',
            vCredSub: 'مامۆستا و قوتابی ب تەمامی ژێک جودانە — لسەر هەر هەژمارەکی کلیک بکە دا یوزەرنەیم و پاسوۆردێ وی ببینی یان بگوھۆڕی.',
            credTeachersTab: 'مامۆستا',
            credStudentsTab: 'قوتابی',
            searchTeacherPh: 'لێگەڕان ل ناڤێ مامۆستای...',
            searchStudentPh: 'گەڕان ب ناڤ یان @یوزەرنەیم...',
            searchCredPh: 'لێگەڕان ب ناڤ یان یوزەرنەیم...',
            searchPostsPh: 'گەڕان د ناڤ پۆستان دا...',
            backToTeachers: 'زڤڕین بۆ ناڤێن مامۆستایان',
            approveAllBtn: 'پەسەندکرنا هەمیێن ل چاڤەڕێیێ ✅',
            catAll: 'هەمی بەش',
            catVideos: 'ڤیدیۆ',
            catQuizzes: 'هەلبژارتن',
            catFlashcards: 'فلاش کارت',
            catMalzamas: 'مەلزەمە و فایل',
            catCustom: 'بەشێن دی و کورتی',
            itemsWord: 'بابەت',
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
            confirmDeleteStudent: 'ئایا دڵنیایت لە سڕینەوەی ئەم هەژمارە قوتابییە؟',
            confirmResetTpl: 'ئایا دڵنیایت لە گەڕاندنەوەی قالبی سەرەکی بۆ ڕەنگ و شێوازی بنەڕەت؟',
            confirmDriveLogin: 'بۆ پاشەکەوتکردن لە Google Drive پێویستە ب هەژماری Google بچیە ژوورەوە. دەتەوێت پەیوەست بیت؟',
            driveNotReady: 'سیستەمی Google Drive ئامادە نییە.',
            stageWord: 'مەرحەلا',
            allStages: 'هەموو مەرحەلە',
            customSubjectOpt: '+ بابەتەکێ دی بنڤیسە...',
            tSubProfiles: 'پڕۆفایل و مامۆستایان',
            tSubAccounts: 'ئەکاونت (یوزەر و پاسوۆرد)',
            tSubRequests: 'داخوازیێن نوو',
            tSubPermissions: 'دەسەڵات و بەلاڤکرنا ڕاستەوخۆ',
            tAccHint: 'هەمی ئەکاونتێن مامۆستایان (یوزەرنەیم و پاسوۆرد) — کلیک بکە دا ببینی یان بگوھۆڕی.',
            tReqEmptyTitle: 'چ داخوازیێن نوو یێن مامۆستایان نینن',
            tPermHint: 'کۆنترۆڵکرنا بەلاڤکرنا ڕاستەوخۆ (⚡)، زێدەکرنا بابەتان، و پۆل و بەشێن ڕێپێدای بۆ هەر مامۆستایەکی.',
            permTabBasic: 'زانیاری و وێنە',
            permTabSocial: 'سۆشیال میدیا',
            permTabScope: 'پۆل، بەش و دەسەڵات',
            permTabSocialHead: 'لینکێن سوشیال میدیایێ (Facebook, Instagram, TikTok, WhatsApp...)'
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
            tabApprovals: 'پێداچوونەوە و وەرگرتن',
            tabCommunity: 'بەشی پۆستەکان',
            tabTeachers: 'بەشی مامۆستایان',
            tabUsers: 'بەشی خوێندکاران',
            tabCredentials: 'یوزەر و پاسۆرد',
            tabAiTemplate: 'قاڵبی پاوەرپۆینت و AI',
            tabChat: 'چات و پشتگیری',
            tabDrive: 'کۆگای Google Drive',
            tabStudio: 'فلاش کارت و پرسیار',
            tabBroadcasts: 'ناردنی ڕاگەیاندنەکان',
            v1Title: 'شوێنی وەرگرتنی بابەتەکانی مامۆستایان',
            v1Sub: 'کلیک لەسەر ناوی هەر مامۆستایەک بکە بۆ بینینی بابەتەکانی بە بەش بەش (ڤیدیۆ، پرسیار، فلاش کارت، مەلزەمە...).',
            v2Title: 'بەشی مامۆستایان (وەرگرتن و دەستکاریکردنی پڕۆفایل)',
            v2Sub: 'مامۆستا نوێیەکان وەربگرە و پڕۆفایل و وێنە و سۆشیال میدیا و پۆلەکانیان بە دڵی خۆت دەستکاری بکە.',
            v3Title: 'بەشی خوێندکاران و دەستکاریکردنی پڕۆفایل',
            v3Sub: 'هەموو خوێندکارە تۆمارکراوەکان ببینە و پڕۆفایل و پۆل/زانکۆیان دەستکاری بکە.',
            vCredTitle: 'بەشی یوزەرنەیم و پاسۆردەکان (هەژمارەکان)',
            vCredSub: 'مامۆستا و خوێندکار بە تەواوی جیاکراونەتەوە — کلیک لەسەر هەر هەژمارێک بکە بۆ بینین یان گۆڕینی یوزەر و پاسۆرد.',
            credTeachersTab: 'مامۆستا',
            credStudentsTab: 'خوێندکار',
            searchTeacherPh: 'گەڕان بەدوای ناوی مامۆستا...',
            searchStudentPh: 'گەڕان بە ناو یان @یوزەر...',
            searchCredPh: 'گەڕان بە ناو یان یوزەرنەیم...',
            searchPostsPh: 'گەڕان لە ناو پۆستەکاندا...',
            backToTeachers: 'گەڕانەوە بۆ لیستی مامۆستایان',
            approveAllBtn: 'پەسەندکردنی هەموو چاوەڕوانەکان ✅',
            catAll: 'هەموو بەشەکان',
            catVideos: 'ڤیدیۆ',
            catQuizzes: 'هەڵبژاردن',
            catFlashcards: 'فلاش کارت',
            catMalzamas: 'مەلزەمە و فایل',
            catCustom: 'بەشەکانی تر و کورتە',
            itemsWord: 'بابەت',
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
            confirmDeleteStudent: 'ئایا دڵنیایت لە سڕینەوەی ئەم هەژمارە؟',
            confirmResetTpl: 'ئایا دڵنیایت لە گەڕاندنەوەی قاڵبی سەرەکی بۆ دۆخی بنەڕەت؟',
            confirmDriveLogin: 'بۆ پاشەکەوتکردن لە Google Drive پێویستە بە هەژماری Google بچیتە ژوورەوە. دەتەوێت پەیوەست ببیت؟',
            driveNotReady: 'سیستەمی Google Drive ئامادە نییە.',
            stageWord: 'قۆناغی',
            allStages: 'هەموو قۆناغەکان',
            customSubjectOpt: '+ بابەتێکی تر بنووسە...',
            tSubProfiles: 'پڕۆفایل و مامۆستایان',
            tSubAccounts: 'ئەکاونت (یوزەر و پاسۆرد)',
            tSubRequests: 'داواکارییە نوێیەکان',
            tSubPermissions: 'دەسەڵات و بڵاوکردنەوەی ڕاستەوخۆ',
            tAccHint: 'هەموو هەژمارەکانی مامۆستایان (یوزەرنەیم و پاسۆرد) — کلیک بکە بۆ بینین یان گۆڕین.',
            tReqEmptyTitle: 'هیچ داواکارییەکی نوێی مامۆستایان نییە',
            tPermHint: 'کۆنترۆڵکردنی بڵاوکردنەوەی ڕاستەوخۆ (⚡) و پۆل و بەشە ڕێپێدراوەکان بۆ هەر مامۆستایەک.',
            permTabBasic: 'زانیاری و وێنە',
            permTabSocial: 'سۆشیال میدیا',
            permTabScope: 'پۆل، بەش و دەسەڵات',
            permTabSocialHead: 'لینکەکانی سۆشیال میدیا (Facebook, Instagram, TikTok, WhatsApp...)'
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
            tabApprovals: 'الاعتماد والمراجعة',
            tabCommunity: 'قسم المنشورات',
            tabTeachers: 'قسم المعلمين',
            tabUsers: 'قسم الطلاب',
            tabCredentials: 'الحسابات وكلمات المرور',
            tabAiTemplate: 'قالب البوربوينت والذكاء الاصطناعي',
            tabChat: 'الدردشة والدعم',
            tabDrive: 'نسخ Google Drive الاحتياطية',
            tabStudio: 'البطاقات والاختبارات',
            tabBroadcasts: 'إرسال الإشعارات والرسائل',
            v1Title: 'مركز اعتماد محتوى المعلمين',
            v1Sub: 'اضغط على اسم المعلم لعرض محتوياته مصنفة حسب النوع (فيديو، اختبارات، بطاقات، ملازم...).',
            v2Title: 'قسم المعلمين (القبول وتعديل الملفات)',
            v2Sub: 'اقبل طلبات المعلمين الجدد وعدّل الصور وروابط التواصل والصفوف والأقسام بحرية.',
            v3Title: 'قسم الطلاب وتعديل الملفات الشخصية',
            v3Sub: 'استعرض جميع الطلاب المسجلين وعدّل ملفاتهم وصفوفهم وصلاحياتهم.',
            vCredTitle: 'قسم أسماء المستخدمين وكلمات المرور',
            vCredSub: 'حسابات المعلمين مفصولة تماماً عن حسابات الطلاب — اضغط على أي حساب لعرض أو تغيير اسم المستخدم وكلمة المرور.',
            credTeachersTab: 'المعلمون',
            credStudentsTab: 'الطلاب',
            searchTeacherPh: 'بحث عن اسم المعلم...',
            searchStudentPh: 'بحث بالاسم أو @اسم_المستخدم...',
            searchCredPh: 'بحث بالاسم أو اسم المستخدم...',
            searchPostsPh: 'بحث داخل المنشورات...',
            backToTeachers: 'العودة إلى قائمة المعلمين',
            approveAllBtn: 'اعتماد جميع المعلقات ✅',
            catAll: 'الكل',
            catVideos: 'فيديو',
            catQuizzes: 'اختبارات',
            catFlashcards: 'فلاش كارد',
            catMalzamas: 'ملازم وملفات',
            catCustom: 'أقسام أخرى وملخصات',
            itemsWord: 'مادة',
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
            confirmDeleteStudent: 'هل أنت متأكد من حذف حساب هذا الطالب؟',
            confirmResetTpl: 'هل أنت متأكد من إعادة القالب الرئيسي إلى الإعدادات الافتراضية؟',
            confirmDriveLogin: 'للحفظ في Google Drive يلزم تسجيل الدخول بحساب Google. هل تريد المتابعة؟',
            driveNotReady: 'خدمة Google Drive غير جاهزة حالياً.',
            stageWord: 'المرحلة',
            allStages: 'جميع المراحل',
            customSubjectOpt: '+ كتابة مادة أخرى...',
            tSubProfiles: 'ملفات المعلمين',
            tSubAccounts: 'الحسابات (يوزر وباسورد)',
            tSubRequests: 'الطلبات الجديدة',
            tSubPermissions: 'الصلاحيات والنشر المباشر',
            tAccHint: 'جميع حسابات المعلمين (اسم المستخدم وكلمة المرور) — اضغط للعرض أو التعديل.',
            tReqEmptyTitle: 'لا توجد طلبات معلمين جديدة قيد الانتظار',
            tPermHint: 'التحكم في النشر المباشر (⚡)، إضافة المواد، والصفوف والأقسام المسموحة لكل معلم.',
            permTabBasic: 'المعلومات والصورة',
            permTabSocial: 'التواصل الاجتماعي',
            permTabScope: 'الصفوف والأقسام والصلاحيات',
            permTabSocialHead: 'روابط التواصل الاجتماعي (Facebook, Instagram, TikTok, WhatsApp...)'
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
            tabApprovals: 'Content Approvals',
            tabCommunity: 'Community Posts',
            tabTeachers: 'Teachers Directory',
            tabUsers: 'Students Profiles',
            tabCredentials: 'Usernames & Passwords',
            tabAiTemplate: 'PowerPoint & AI Template',
            tabChat: 'Chat & Support',
            tabDrive: 'Google Drive Backups',
            tabStudio: 'Flashcards & Quizzes',
            tabBroadcasts: 'Broadcasts & Alerts',
            v1Title: 'Teacher Submissions & Approvals',
            v1Sub: 'Click any teacher card to browse their uploads organized by category (Videos, Quizzes, Flashcards, Files...).',
            v2Title: 'Teachers Section (Approvals & Full Profile Editor)',
            v2Sub: 'Approve new teacher applications and customize profiles, avatars, social links, grades & departments.',
            v3Title: 'Students Section & Profile Editor',
            v3Sub: 'Browse all registered students and edit their profiles, avatars, grades/universities, and permissions.',
            vCredTitle: 'Accounts Credentials (Teachers vs Students)',
            vCredSub: 'Teachers and Students are separated into dedicated tabs — click any account to view or change username & password.',
            credTeachersTab: 'Teachers',
            credStudentsTab: 'Students',
            searchTeacherPh: 'Search teacher name...',
            searchStudentPh: 'Search student name or @username...',
            searchCredPh: 'Search name or username...',
            searchPostsPh: 'Search posts...',
            backToTeachers: 'Back to Teachers List',
            approveAllBtn: 'Approve All Pending ✅',
            catAll: 'All Categories',
            catVideos: 'Videos',
            catQuizzes: 'Quizzes',
            catFlashcards: 'Flashcards',
            catMalzamas: 'Handouts & Files',
            catCustom: 'Custom & Summaries',
            itemsWord: 'items',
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
            confirmDeleteStudent: 'Are you sure you want to remove this student account?',
            confirmResetTpl: 'Reset the master PowerPoint & AI template to defaults?',
            confirmDriveLogin: 'Sign in with Google to save templates to Google Drive. Continue?',
            driveNotReady: 'Google Drive service is not ready.',
            stageWord: 'Stage',
            allStages: 'All Stages',
            customSubjectOpt: '+ Enter another subject...',
            tSubProfiles: 'Teacher Profiles',
            tSubAccounts: 'Accounts (Login)',
            tSubRequests: 'New Requests',
            tSubPermissions: 'Permissions & Auto-Publish',
            tAccHint: 'All teacher login accounts (username & password) — click any card to view or update credentials.',
            tReqEmptyTitle: 'No pending new teacher applications',
            tPermHint: 'Manage instant auto-publish (⚡), subject creation, and allowed grades/departments per teacher.',
            permTabBasic: 'Profile & Avatar',
            permTabSocial: 'Social Links',
            permTabScope: 'Scope & Permissions',
            permTabSocialHead: 'Social Media Links (Facebook, Instagram, TikTok, WhatsApp...)'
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
            tabApprovals: 'ܒܘܩܪܐ ܘܩܒܠܬܐ',
            tabCommunity: 'ܦܣܘܩܐ ܕܦܘܣܬ̈ܐ',
            tabTeachers: 'ܦܣܘܩܐ ܕܡܠܦܢ̈ܐ',
            tabUsers: 'ܦܣܘܩܐ ܕܝܠܘܦ̈ܐ',
            tabCredentials: 'ܫܡ̈ܐ ܘܡܠ̈ܐ ܕܥܠܠܐ',
            tabAiTemplate: 'ܩܠܒܐ ܕܦܐܘܪܦܘܝܢܬ ܘ AI',
            tabChat: 'ܡܡܠܠܐ ܘܣܢܝܩܘܬܐ',
            tabDrive: 'ܢܛܝܪܘܬܐ ܕ Google Drive',
            tabStudio: 'ܦܠܫ ܟܪܬ ܘܫܘܐܠ̈ܐ',
            tabBroadcasts: 'ܫܕܪܬܐ ܕܐܓܪ̈ܬܐ',
            v1Title: 'ܕܘܟܬܐ ܕܩܒܠܬܐ ܕܡܠܘ̈ܐܐ ܕܡܠܦܢ̈ܐ',
            v1Sub: 'ܢܩܘܫ ܥܠ ܫܡܐ ܕܡܠܦܢܐ ܠܡܚܙܐ ܡܠܘ̈ܐܐ ܕܝܠܗ ܒܦܣܘܩ̈ܐ.',
            v2Title: 'ܦܣܘܩܐ ܕܡܠܦܢ̈ܐ (ܩܒܠܬܐ ܘܫܘܚܠܦܐ)',
            v2Sub: 'ܩܒܠ ܡܠܦܢ̈ܐ ܚܕ̈ܬܐ ܘܫܚܠܦ ܦܪܘܦܝܠܐ ܘܐܝܩܘܢ̈ܐ ܕܝܠܗܘܢ.',
            v3Title: 'ܦܣܘܩܐ ܕܝܠܘܦ̈ܐ ܘܦܪܘܦܝܠ̈ܐ',
            v3Sub: 'ܚܙܝ ܟܠܗܘܢ ܝܠܘܦ̈ܐ ܘܫܚܠܦ ܦܪܘܦܝܠܐ ܕܝܠܗܘܢ.',
            vCredTitle: 'ܫܡ̈ܐ ܕܡܦܠܚܢܐ ܘܡܠ̈ܐ ܕܟܣܝܘܬܐ',
            vCredSub: 'ܡܠܦܢ̈ܐ ܘܝܠܘܦ̈ܐ ܦܪܝܫܝܢ ܐܢܘܢ — ܢܩܘܫ ܥܠ ܚܘܫܒܢܐ ܠܡܚܙܐ ܐܘ ܫܘܚܠܦܐ.',
            credTeachersTab: 'ܡܠܦܢ̈ܐ',
            credStudentsTab: 'ܝܠܘܦ̈ܐ',
            searchTeacherPh: 'ܒܨܝܐ ܒܫܡܐ ܕܡܠܦܢܐ...',
            searchStudentPh: 'ܒܨܝܐ ܒܫܡܐ ܐܘ @ܡܦܠܚܢܐ...',
            searchCredPh: 'ܒܨܝܐ ܒܫܡܐ ܐܘ ܫܡܐ ܕܥܠܠܐ...',
            searchPostsPh: 'ܒܨܝܐ ܒܦܘܣܬ̈ܐ...',
            backToTeachers: 'ܕܥܪܬܐ ܠܡܠܦܢ̈ܐ',
            approveAllBtn: 'ܩܒܠܬܐ ܕܟܠܗܘܢ ✅',
            catAll: 'ܟܠܗܘܢ',
            catVideos: 'ܦܝܕܝܘ',
            catQuizzes: 'ܫܘܐܠ̈ܐ',
            catFlashcards: 'ܦܠܫ ܟܪܬ',
            catMalzamas: 'ܡܠܙܡ̈ܐ ܘܦܝܠ̈ܐ',
            catCustom: 'ܦܣܘܩ̈ܐ ܐܚܪ̈ܢܐ',
            itemsWord: 'ܡܠܘ̈ܐܐ',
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
            confirmDeleteStudent: 'ܫܪܝܪܐܝܬ ܒܥܝܬ ܠܡܫܝܓ ܠܗܢܐ ܝܠܘܦܐ؟',
            confirmResetTpl: 'ܫܪܝܪܐܝܬ ܒܥܝܬ ܠܡܗܦܟܘ ܩܠܒܐ ܠܫܪܫܐ؟',
            confirmDriveLogin: 'ܠܢܛܪܘܬܐ ܒ Google Drive ܘܠܐ ܕܬܥܘܠ ܒܚܘܫܒܢܐ ܕ Google. ܢܡܫܟ؟',
            driveNotReady: 'Google Drive ܠܐ ܡܛܝܒܐ ܗܫܐ.',
            stageWord: 'ܫܟܒܬܐ',
            allStages: 'ܟܠܗܝܢ ܫܟܒ̈ܬܐ',
            customSubjectOpt: '+ ܟܬܘܒ ܡܠܘܐܐ ܐܚܪܢܐ...',
            tSubProfiles: 'ܦܪܘܦܝܠ̈ܐ ܕܡܠܦܢ̈ܐ',
            tSubAccounts: 'ܚܘܫܒܢ̈ܐ (ܫܡܐ ܘܡܠܬܐ)',
            tSubRequests: 'ܒܥܘܬ̈ܐ ܚܕ̈ܬܐ',
            tSubPermissions: 'ܫܘܠܛܢܐ ܘܦܪܣܬܐ',
            tAccHint: 'ܟܠܗܘܢ ܚܘܫܒܢ̈ܐ ܕܡܠܦܢ̈ܐ — ܢܩܘܫ ܠܡܚܙܐ ܐܘ ܫܘܚܠܦܐ.',
            tReqEmptyTitle: 'ܠܝܬ ܒܥܘܬ̈ܐ ܚܕ̈ܬܐ ܕܡܠܦܢ̈ܐ',
            tPermHint: 'ܕܒܪ ܦܪܣܬܐ ܚܝܬܐ (⚡) ܘܣܕܪ̈ܐ ܘܦܣܘܩ̈ܐ ܕܟܠ ܡܠܦܢܐ.',
            permTabBasic: 'ܡܘܕܥܢܘܬܐ ܘܨܘܪܬܐ',
            permTabSocial: 'ܐܣܪ̈ܐ ܚܒܪ̈ܝܐ',
            permTabScope: 'ܣܕܪ̈ܐ ܘܫܘܠܛܢܐ',
            permTabSocialHead: 'ܐܣܪ̈ܐ ܕܣܘܫܝܐܠ ܡܝܕܝܐ'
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
            'community-posts-view': ['<i class="fas fa-newspaper" style="color:#ea580c;"></i>', 'tabCommunity', 'community-pending-badge'],
            'teachers-mgmt-view': ['<i class="fas fa-chalkboard-teacher"></i>', 'tabTeachers', 'teachers-pending-badge'],
            'user-management-view': ['<i class="fas fa-user-graduate" style="color:#16a34a;"></i>', 'tabUsers', 'students-count-badge'],
            'accounts-credentials-view': ['<i class="fas fa-key" style="color:#7c3aed;"></i>', 'tabCredentials', null],
            'ai-template-view': ['<i class="fas fa-magic" style="color:#00b4d8;"></i>', 'tabAiTemplate', null],
            'study-studio-view': ['<i class="fas fa-clone"></i>', 'tabStudio', null],
            'admin-chat-view': ['<i class="fas fa-comments"></i>', 'tabChat', null],
            'admin-broadcasts-view': ['<i class="fas fa-bullhorn"></i>', 'tabBroadcasts', 'broadcasts-count-badge'],
            'drive-backups-view': ['<i class="fab fa-google-drive"></i>', 'tabDrive', null]
        };
        Object.keys(tabMap).forEach(view => {
            const btn = document.querySelector(`.admin-tab[data-view="${view}"]`);
            if (!btn) return;
            const [iconHtml, key, pillId] = tabMap[view];
            const pill = pillId ? document.getElementById(pillId) : null;
            const pillHtml = pill ? pill.outerHTML : '';
            btn.innerHTML = `${iconHtml} ${apt(key)} ${pillHtml}`;
        });

        document.querySelectorAll('[data-ap-i18n]').forEach(el => {
            const key = el.getAttribute('data-ap-i18n');
            if (key && AP_UI[active] && AP_UI[active][key]) {
                el.textContent = AP_UI[active][key];
            }
        });
        document.querySelectorAll('[data-ap-ph]').forEach(el => {
            const key = el.getAttribute('data-ap-ph');
            if (key && AP_UI[active] && AP_UI[active][key]) {
                el.setAttribute('placeholder', AP_UI[active][key]);
            }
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
        if (typeof renderAccountsCredentials === 'function') renderAccountsCredentials();
        if (typeof loadCfUsers === 'function') loadCfUsers(true);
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
            if (typeof renderAccountsCredentials === 'function') renderAccountsCredentials();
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

            if (targetViewId === 'approvals-view') {
                renderApprovals();
            } else if (targetViewId === 'teachers-mgmt-view') {
                if (!cfUsersCache.length) loadCfUsers(false);
                renderTeachersManagement();
            } else if (targetViewId === 'user-management-view') {
                if (!cfUsersCache.length) loadCfUsers(false);
                renderUserAccounts();
            } else if (targetViewId === 'accounts-credentials-view') {
                if (!cfUsersCache.length) loadCfUsers(false);
                if (typeof renderAccountsCredentials === 'function') renderAccountsCredentials();
            }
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
    // SHARED ADMIN HELPERS (XSS, AVATAR, CF WORKER SYNC)
    // ==========================================
    const CF_WORKER_URL = 'https://parwarda-api.hussein-zebary-chemistry96.workers.dev';
    const SOCIAL_KEYS = ['facebook', 'instagram', 'snapchat', 'whatsapp', 'viber', 'tiktok', 'twitter', 'telegram', 'youtube', 'website'];
    const DEFAULT_AVATAR_PLACEHOLDER = (window.AvatarPresets && typeof window.AvatarPresets.getDefaultAvatar === 'function')
        ? window.AvatarPresets.getDefaultAvatar('teacher')
        : 'data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20120%20120%22%3E%3Ccircle%20cx%3D%2260%22%20cy%3D%2260%22%20r%3D%2260%22%20fill%3D%22%232563eb%22%2F%3E%3Ccircle%20cx%3D%2260%22%20cy%3D%2246%22%20r%3D%2220%22%20fill%3D%22%23fff%22%2F%3E%3Cpath%20d%3D%22M26%20102c4-20%2022-30%2034-30s30%2010%2034%2030z%22%20fill%3D%22%23dbeafe%22%2F%3E%3C%2Fsvg%3E';

    function escapeApHtml(str) {
        return String(str == null ? '' : str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    function sanitizeApUrl(raw) {
        const s = String(raw || '').trim();
        if (!s) return '';
        if (/^(javascript|vbscript|data:text\/html):/i.test(s)) return '';
        if (s.startsWith('data:image/') || s.startsWith('http://') || s.startsWith('https://') || s.startsWith('/')) {
            return s;
        }
        if (/^[a-z0-9._/-]+$/i.test(s)) return s;
        return '';
    }

    function compressAvatarFile(file, maxDim = 240, maxLen = 85000) {
        return new Promise((resolve, reject) => {
            if (!file) return reject(new Error('No file'));
            const reader = new FileReader();
            reader.onerror = () => reject(new Error('Failed to read image'));
            reader.onload = () => {
                const img = new Image();
                img.onerror = () => reject(new Error('Invalid image'));
                img.onload = () => {
                    try {
                        let w = img.width || maxDim;
                        let h = img.height || maxDim;
                        if (w > h && w > maxDim) {
                            h = Math.round((h * maxDim) / w);
                            w = maxDim;
                        } else if (h >= w && h > maxDim) {
                            w = Math.round((w * maxDim) / h);
                            h = maxDim;
                        }
                        const canvas = document.createElement('canvas');
                        canvas.width = w;
                        canvas.height = h;
                        const ctx = canvas.getContext('2d');
                        ctx.drawImage(img, 0, 0, w, h);
                        let q = 0.85;
                        let out = canvas.toDataURL('image/jpeg', q);
                        while (out.length > maxLen && q > 0.35) {
                            q -= 0.12;
                            out = canvas.toDataURL('image/jpeg', q);
                        }
                        resolve(out);
                    } catch (e) {
                        reject(e);
                    }
                };
                img.src = reader.result;
            };
            reader.readAsDataURL(file);
        });
    }

    let cfUsersCache = [];
    let cfUsersLoadingPromise = null;
    const recentlyDeletedUserKeys = new Set();

    function markUserDeletedKeys({ cfUserId, teacherId, username }) {
        if (cfUserId) {
            const clean = String(cfUserId).replace(/^cf_/, '').trim();
            if (clean) {
                recentlyDeletedUserKeys.add(`id:${clean}`);
                recentlyDeletedUserKeys.add(`id:cf_${clean}`);
            }
        }
        if (teacherId) {
            const cleanT = String(teacherId).trim();
            if (cleanT) {
                recentlyDeletedUserKeys.add(`tid:${cleanT}`);
                if (cleanT.startsWith('cf_')) {
                    recentlyDeletedUserKeys.add(`id:${cleanT.slice(3)}`);
                }
            }
        }
        if (username) {
            const cleanU = String(username).trim().toLowerCase();
            if (cleanU) recentlyDeletedUserKeys.add(`u:${cleanU}`);
        }
    }

    function isUserMarkedDeleted(u) {
        if (!u) return false;
        const id = String(u.id || u.cfUserId || '').replace(/^cf_/, '').trim();
        const uname = String(u.username || '').trim().toLowerCase();
        if (id && (recentlyDeletedUserKeys.has(`id:${id}`) || recentlyDeletedUserKeys.has(`tid:cf_${id}`))) return true;
        if (uname && recentlyDeletedUserKeys.has(`u:${uname}`)) return true;
        return false;
    }

    function mergeCfAndDbUsers(cfList, dbDocs) {
        const map = new Map();
        const upsert = (u) => {
            if (!u || isUserMarkedDeleted(u)) return;
            const id = String(u.id || u.cfUserId || '');
            const uname = String(u.username || '').trim().toLowerCase();
            const key = id ? `id:${id}` : (uname ? `u:${uname}` : '');
            if (!key) return;
            const prev = map.get(key) || (uname ? Array.from(map.values()).find(x => String(x.username || '').toLowerCase() === uname) : null);
            const merged = Object.assign({}, prev || {}, u);
            if (prev && prev.settings && u.settings) {
                merged.settings = Object.assign({}, prev.settings, u.settings);
            }
            if (id) merged.id = id;
            if (!merged.full_name) merged.full_name = merged.name || merged.username || '';
            if (!merged.adminSavedPassword && merged.settings && merged.settings.adminSavedPassword) {
                merged.adminSavedPassword = merged.settings.adminSavedPassword;
            }
            if (merged.autoPublish === undefined && merged.settings && merged.settings.autoPublish !== undefined) {
                merged.autoPublish = Boolean(merged.settings.autoPublish);
            }
            map.set(id ? `id:${id}` : key, merged);
        };
        (Array.isArray(dbDocs) ? dbDocs : []).forEach(upsert);
        (Array.isArray(cfList) ? cfList : []).forEach(upsert);
        return Array.from(map.values());
    }

    function syncCfTeachersToStore(usersList) {
        if (!dataStore || typeof dataStore.getAllTeachers !== 'function') return;
        const cfTeachers = (Array.isArray(usersList) ? usersList : []).filter(u => u && u.role === 'teacher' && !isUserMarkedDeleted(u));
        if (!cfTeachers.length) return;
        const localTeachers = dataStore.getAllTeachers();
        let changed = false;

        cfTeachers.forEach(u => {
            const uname = String(u.username || '').trim().toLowerCase();
            const uid = String(u.id || '');
            const s = (u.settings && typeof u.settings === 'object') ? u.settings : {};
            const rawGrades = Array.isArray(s.grades) ? s.grades : (Array.isArray(u.grades) ? u.grades : []);
            const rawDepts = Array.isArray(s.departments) ? s.departments : (Array.isArray(u.departments) ? u.departments : []);
            const rawStages = Array.isArray(s.stages) ? s.stages : (Array.isArray(u.stages) ? u.stages : []);
            const normalizedLang = normLang(u.dialect || u.lang || s.lang || s.language || 'ku_ba', 'ku_ba');
            const normalizedSocial = (typeof dataStore.normalizeSocialLinks === 'function')
                ? dataStore.normalizeSocialLinks(s.socialLinks || u.socialLinks || {})
                : (s.socialLinks || u.socialLinks || {});
            const resolvedAutoPublish = s.autoPublish !== undefined
                ? Boolean(s.autoPublish)
                : (u.autoPublish !== undefined ? Boolean(u.autoPublish) : undefined);

            const idx = localTeachers.findIndex(t =>
                (uid && String(t.cfUserId || t.id) === uid) ||
                (uname && String(t.username || '').trim().toLowerCase() === uname)
            );
            if (idx >= 0) {
                const cur = localTeachers[idx];
                const merged = Object.assign({}, cur, {
                    cfUserId: uid || cur.cfUserId,
                    username: u.username || cur.username,
                    name: u.full_name || cur.name,
                    subject: u.subject || cur.subject || 'کیمیا',
                    lang: normalizedLang || cur.lang,
                    status: u.status || cur.status || 'approved',
                    avatar: s.avatar || u.avatar || cur.avatar || DEFAULT_AVATAR_PLACEHOLDER,
                    bio: (s.bio !== undefined ? s.bio : (u.bio !== undefined ? u.bio : cur.bio)) || '',
                    phone: (s.phone !== undefined ? s.phone : (u.phone !== undefined ? u.phone : cur.phone)) || '',
                    email: (s.email !== undefined ? s.email : (u.email !== undefined ? u.email : cur.email)) || '',
                    socialLinks: Object.keys(normalizedSocial).length ? normalizedSocial : (cur.socialLinks || {}),
                    grades: rawGrades.length ? rawGrades.map(String) : (cur.grades || []),
                    departments: rawDepts.length ? rawDepts.map(String) : (cur.departments || []),
                    stages: rawStages.length ? rawStages.map(String) : (cur.stages || []),
                    canAddDeptSubjects: s.canAddDeptSubjects !== undefined ? Boolean(s.canAddDeptSubjects) : (cur.canAddDeptSubjects !== false),
                    autoPublish: resolvedAutoPublish !== undefined ? resolvedAutoPublish : Boolean(cur.autoPublish)
                });
                if (JSON.stringify(merged) !== JSON.stringify(cur)) {
                    localTeachers[idx] = merged;
                    changed = true;
                }
            } else {
                localTeachers.push({
                    id: uid ? `cf_${uid}` : ('t_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6)),
                    cfUserId: uid,
                    username: u.username || '',
                    name: u.full_name || u.username || 'مامۆستا',
                    subject: u.subject || 'کیمیا',
                    lang: normalizedLang,
                    status: u.status || 'pending',
                    avatar: s.avatar || u.avatar || DEFAULT_AVATAR_PLACEHOLDER,
                    bio: s.bio || u.bio || '',
                    phone: s.phone || u.phone || '',
                    email: s.email || u.email || '',
                    socialLinks: normalizedSocial,
                    grades: rawGrades.map(String),
                    departments: rawDepts.map(String),
                    stages: rawStages.map(String),
                    institutionType: s.institutionType || (rawDepts.length ? 'university' : 'school'),
                    canAddDeptSubjects: s.canAddDeptSubjects !== undefined ? Boolean(s.canAddDeptSubjects) : true,
                    autoPublish: Boolean(resolvedAutoPublish),
                    viewsCount: 10,
                    createdAt: Date.now()
                });
                changed = true;
            }
        });

        if (changed && dataStore.STORAGE_KEY_TEACHERS) {
            try { localStorage.setItem(dataStore.STORAGE_KEY_TEACHERS, JSON.stringify(localTeachers)); } catch (e) {}
        }
    }

    async function loadCfUsers(force = false) {
        if (cfUsersLoadingPromise && !force) return cfUsersLoadingPromise;
        const token = localStorage.getItem('parwarda_token') || localStorage.getItem('token') || '';
        cfUsersLoadingPromise = (async () => {
            let apiUsers = [];
            let dbDocs = [];
            if (token) {
                try {
                    const r = await fetch(`${CF_WORKER_URL}/api/admin/users`, {
                        cache: 'no-store',
                        headers: { 'Authorization': 'Bearer ' + token, 'Accept': 'application/json' }
                    });
                    if (r.ok) {
                        const d = await r.json();
                        if (Array.isArray(d && d.users)) apiUsers = d.users;
                    }
                } catch (e) {}
            }
            if (window.CloudflareDB) {
                try {
                    const snap = await window.CloudflareDB.collection('users').get();
                    if (snap && Array.isArray(snap.docs)) {
                        dbDocs = snap.docs.map(doc => Object.assign({ id: doc.id }, doc.data()));
                    }
                } catch (e) {}
            }
            cfUsersCache = mergeCfAndDbUsers(apiUsers, dbDocs);
            syncCfTeachersToStore(cfUsersCache);

            const studentsCount = cfUsersCache.filter(u => u && u.role === 'student').length;
            const stuBadge = document.getElementById('students-count-badge');
            if (stuBadge) {
                stuBadge.textContent = studentsCount;
                stuBadge.style.display = studentsCount > 0 ? 'inline-block' : 'none';
            }

            renderTeachersManagement();
            renderUserAccounts();
            if (typeof renderAccountsCredentials === 'function') renderAccountsCredentials();
            renderApprovals();
            return cfUsersCache;
        })().finally(() => {
            cfUsersLoadingPromise = null;
        });
        return cfUsersLoadingPromise;
    }
    window.apReloadCfUsers = loadCfUsers;

    async function deleteAccountEverywhere({ cfUserId = '', teacherId = '', username = '', role = '' } = {}) {
        let resolvedTeacherId = String(teacherId || '').trim();
        let resolvedCfId = String(cfUserId || '').trim().replace(/^cf_/, '');
        let resolvedUsername = String(username || '').trim();

        const localTeachers = (dataStore && typeof dataStore.getAllTeachers === 'function') ? dataStore.getAllTeachers() : [];
        const matchedLocalTeacher = localTeachers.find(t =>
            (resolvedTeacherId && String(t.id) === resolvedTeacherId) ||
            (resolvedCfId && (String(t.cfUserId || '').replace(/^cf_/, '') === resolvedCfId || String(t.id) === `cf_${resolvedCfId}`)) ||
            (resolvedUsername && String(t.username || '').trim().toLowerCase() === resolvedUsername.toLowerCase())
        );
        if (matchedLocalTeacher) {
            if (!resolvedTeacherId) resolvedTeacherId = String(matchedLocalTeacher.id || '');
            if (!resolvedCfId && matchedLocalTeacher.cfUserId) resolvedCfId = String(matchedLocalTeacher.cfUserId).replace(/^cf_/, '');
            if (!resolvedUsername && matchedLocalTeacher.username) resolvedUsername = String(matchedLocalTeacher.username).trim();
        }
        if (!resolvedCfId && resolvedTeacherId.startsWith('cf_')) {
            resolvedCfId = resolvedTeacherId.slice(3);
        }

        const matchedCfUser = cfUsersCache.find(u =>
            (resolvedCfId && String(u.id || '').replace(/^cf_/, '') === resolvedCfId) ||
            (resolvedUsername && String(u.username || '').trim().toLowerCase() === resolvedUsername.toLowerCase())
        );
        if (matchedCfUser) {
            if (!resolvedCfId && matchedCfUser.id) resolvedCfId = String(matchedCfUser.id).replace(/^cf_/, '');
            if (!resolvedUsername && matchedCfUser.username) resolvedUsername = String(matchedCfUser.username).trim();
            if (String(matchedCfUser.role || role).toLowerCase() === 'admin') {
                throw new Error(apt('cantDeleteAdmin'));
            }
        }
        if (resolvedTeacherId === 't_hussein' || String(role || '').toLowerCase() === 'admin') {
            throw new Error(apt('cantDeleteAdmin'));
        }

        const token = localStorage.getItem('parwarda_token') || localStorage.getItem('token') || '';
        const callWorkerDelete = async () => {
            const payload = { table: 'users', action: 'delete' };
            if (resolvedCfId) payload.id = Number(resolvedCfId) || resolvedCfId;
            if (resolvedUsername) payload.username = resolvedUsername;
            const res = await fetch(`${CF_WORKER_URL}/api/admin/approve`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token, 'Accept': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await res.json().catch(() => ({}));
            return { ok: res.ok, status: res.status, data };
        };

        if (resolvedCfId || resolvedUsername) {
            if (!token) {
                throw new Error('بۆ ژێبرنا هەژماران ل سێرڤەری، پێدڤییە ئێکەم جار وەک ئەدمین ب سێرڤەری بچیتە ژوورەوە.');
            }
            let delRes = await callWorkerDelete();
            if (!delRes.ok) {
                const errText = String(delRes.data?.error || '');
                // Workaround for legacy deployed worker hitting D1 FOREIGN KEY constraint before re-deploy
                if (delRes.status === 500 && /FOREIGN KEY/i.test(errText) && resolvedCfId) {
                    try {
                        const postsRes = await fetch(`${CF_WORKER_URL}/api/posts?isAdmin=true`, {
                            headers: { 'Authorization': 'Bearer ' + token, 'Accept': 'application/json' }
                        });
                        if (postsRes.ok) {
                            const pData = await postsRes.json().catch(() => ({}));
                            const posts = Array.isArray(pData) ? pData : (pData.posts || []);
                            const userPosts = posts.filter(p => String(p.user_id || '') === resolvedCfId);
                            for (const up of userPosts) {
                                await fetch(`${CF_WORKER_URL}/api/posts`, {
                                    method: 'DELETE',
                                    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
                                    body: JSON.stringify({ id: up.id, isAdmin: true })
                                }).catch(() => {});
                            }
                        }
                        delRes = await callWorkerDelete();
                    } catch (e) {}
                }

                if (!delRes.ok) {
                    if (delRes.status === 401 || delRes.status === 403) {
                        throw new Error('دەسەڵاتا ئەدمینی ل سێرڤەری پێتڤیە — تکایە دووبارە وەک ئەدمین بچۆ ژوورەوە.');
                    }
                    const serverMsg = String(delRes.data?.error || `HTTP ${delRes.status}`);
                    if (/FOREIGN KEY/i.test(serverMsg)) {
                        throw new Error('نەشیا هەژماری ژ سێرڤەرێ D1 ژێ ببەتن ژ بەر پەیوەندیا داتایان (Foreign Key). پێدڤییە کۆدێ نوو یێ worker.js د Cloudflare دا بهێتە Deploy کرن.');
                    }
                    throw new Error(`نەشیا هەژماری ژ سێرڤەری ژێ ببەتن: ${serverMsg}`);
                }
            }
        }

        // Purge from all local caches & CloudflareDB docs so it cannot resurrect
        markUserDeletedKeys({ cfUserId: resolvedCfId, teacherId: resolvedTeacherId, username: resolvedUsername });
        if (dataStore && typeof dataStore.markTeacherDeleted === 'function') {
            if (resolvedTeacherId) dataStore.markTeacherDeleted(resolvedTeacherId);
            if (resolvedCfId) dataStore.markTeacherDeleted({ cfUserId: resolvedCfId });
        }

        if (dataStore && dataStore.STORAGE_KEY_TEACHERS) {
            const nextTeachers = dataStore.getAllTeachers().filter(t => {
                if (!t) return false;
                if (resolvedTeacherId && String(t.id) === resolvedTeacherId) return false;
                if (resolvedCfId && (String(t.cfUserId || '').replace(/^cf_/, '') === resolvedCfId || String(t.id) === `cf_${resolvedCfId}`)) return false;
                if (resolvedUsername && t.username && String(t.username).trim().toLowerCase() === resolvedUsername.toLowerCase()) return false;
                return true;
            });
            try { localStorage.setItem(dataStore.STORAGE_KEY_TEACHERS, JSON.stringify(nextTeachers)); } catch (e) {}
        }

        cfUsersCache = cfUsersCache.filter(u => {
            if (!u) return false;
            if (resolvedCfId && String(u.id || '').replace(/^cf_/, '') === resolvedCfId) return false;
            if (resolvedUsername && u.username && String(u.username).trim().toLowerCase() === resolvedUsername.toLowerCase()) return false;
            return true;
        });

        if (window.CloudflareDB) {
            const userDocIds = Array.from(new Set([resolvedCfId, resolvedTeacherId, resolvedCfId ? `cf_${resolvedCfId}` : ''].filter(Boolean)));
            const teacherDocIds = Array.from(new Set([resolvedTeacherId, resolvedCfId, resolvedCfId ? `cf_${resolvedCfId}` : ''].filter(Boolean)));
            await Promise.all([
                ...userDocIds.map(id => {
                    if (typeof window.CloudflareDB.purgeLocalDoc === 'function') window.CloudflareDB.purgeLocalDoc('users', id);
                    return window.CloudflareDB.collection('users').doc(id).delete().catch(() => {});
                }),
                ...teacherDocIds.map(id => {
                    if (typeof window.CloudflareDB.purgeLocalDoc === 'function') window.CloudflareDB.purgeLocalDoc('teachers', id);
                    return window.CloudflareDB.collection('teachers').doc(id).delete().catch(() => {});
                })
            ]);
        }
    }

    async function updateCfAccountViaAdmin(payload) {
        const token = localStorage.getItem('parwarda_token') || localStorage.getItem('token') || '';
        const headers = { 'Content-Type': 'application/json', 'Accept': 'application/json' };
        if (token) headers['Authorization'] = 'Bearer ' + token;
        let serverSupported = true;
        let resData = null;

        if (token && payload && (payload.id || payload.username)) {
            try {
                const res = await fetch(`${CF_WORKER_URL}/api/admin/update-user`, {
                    method: 'POST',
                    headers,
                    body: JSON.stringify(payload)
                });
                if (res.status === 404) {
                    serverSupported = false;
                } else {
                    resData = await res.json().catch(() => ({}));
                    if (!res.ok) {
                        throw new Error((resData && resData.error) || 'سەرنەکەفت د نویکرنا داتایێن سێرڤەری دا.');
                    }
                }
            } catch (err) {
                if (err && err.message && !/Failed to fetch/i.test(err.message)) {
                    throw err;
                }
                serverSupported = false;
            }
        } else {
            serverSupported = false;
        }

        if (!serverSupported && token && payload.id) {
            if (payload.newPassword || payload.usernameChanged) {
                throw new Error('بۆ گوهۆڕینا یوزەرنەیم و پاسوۆردی ل سێرڤەری، پێدڤییە کۆدێ نوو یێ worker.js د ناڤ Cloudflare Worker دا بهێتە چالاککرن (Deploy).');
            }
            if (payload.status) {
                const act = payload.status === 'approved' ? 'approve' : (payload.status === 'rejected' ? 'revoke' : '');
                if (act) {
                    await fetch(`${CF_WORKER_URL}/api/admin/approve`, {
                        method: 'POST',
                        headers,
                        body: JSON.stringify({ table: 'users', id: Number(payload.id) || payload.id, action: act })
                    }).catch(() => {});
                }
            }
            const permPayload = {
                userId: Number(payload.id) || payload.id,
                username: payload.username,
                name: payload.name,
                full_name: payload.name,
                subject: payload.subject,
                dialect: payload.lang || payload.dialect,
                status: payload.status,
                settings: payload.settings || {}
            };
            await fetch(`${CF_WORKER_URL}/api/admin/set-user`, {
                method: 'POST',
                headers,
                body: JSON.stringify(permPayload)
            }).catch(() => {});
        }

        if (window.CloudflareDB && payload.id) {
            try {
                const dbDoc = {
                    full_name: payload.name,
                    name: payload.name,
                    username: payload.username,
                    role: payload.role,
                    status: payload.status,
                    dialect: payload.lang || payload.dialect,
                    lang: payload.lang || payload.dialect,
                    subject: payload.subject,
                    settings: payload.settings || {},
                    updatedAt: Date.now()
                };
                if (payload.newPassword) {
                    dbDoc.adminSavedPassword = payload.newPassword;
                }
                await window.CloudflareDB.collection('users').doc(String(payload.id)).set(dbDoc, { merge: true }).catch(() => {});
            } catch (e) {}
        }
        return resData;
    }

    // ==========================================
    // 1. APPROVALS WORKFLOW (TEACHER FOLDERS -> CATEGORY TABS DRILL-DOWN)
    // ==========================================
    const approvalsListContainer = document.getElementById('approvals-list-container');
    const pendingBadgeCount = document.getElementById('pending-badge-count');
    const filterApprovalButtons = document.querySelectorAll('.filter-approval-btn');
    const approvalsTeacherSearchInput = document.getElementById('ap-approvals-teacher-search');
    let currentApprovalFilter = 'pending';
    let selectedApprovalTeacherKey = '';
    let selectedApprovalCategory = 'all';
    let approvalTeacherSearchQuery = '';
    let extraCustomSectionsCache = [];
    let extraCustomItemsCache = [];
    let extraSummariesCache = [];
    let extraCfPendingCache = [];
    let extraApprovalsFetched = false;
    let extraApprovalsFetching = false;

    if (approvalsTeacherSearchInput) {
        approvalsTeacherSearchInput.addEventListener('input', () => {
            approvalTeacherSearchQuery = approvalsTeacherSearchInput.value.trim().toLowerCase();
            renderApprovals();
        });
    }

    filterApprovalButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            filterApprovalButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentApprovalFilter = btn.getAttribute('data-filter') || 'pending';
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
            chips.push(`<span style="background:rgba(37,99,235,0.1); color:#2563eb; padding:2px 8px; border-radius:8px; font-size:0.74rem; font-weight:700;"><i class="fas fa-school"></i> قوتابخانە: ${escapeApHtml(labels.join('، '))}</span>`);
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
            chips.push(`<span style="background:rgba(124,58,237,0.12); color:#7c3aed; padding:2px 8px; border-radius:8px; font-size:0.74rem; font-weight:700;"><i class="fas fa-university"></i> بەش: ${escapeApHtml(labels.join('، '))}</span>`);
        }
        if (tStages.length > 0 && tDepts.length > 0) {
            chips.push(`<span style="background:rgba(14,165,233,0.12); color:#0284c7; padding:2px 8px; border-radius:8px; font-size:0.74rem; font-weight:700;"><i class="fas fa-layer-group"></i> مەرحەلە: ${escapeApHtml(tStages.join('، '))}</span>`);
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

    function syncTeacherWithCloudflare(teacherObj, action, overrides) {
        if (!teacherObj) return Promise.resolve();
        const token = localStorage.getItem('parwarda_token') || localStorage.getItem('token') || '';
        if (!token || !teacherObj.cfUserId) return Promise.resolve();
        const headers = { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token };
        const reqs = [
            fetch(`${CF_WORKER_URL}/api/admin/approve`, {
                method: 'POST',
                headers,
                body: JSON.stringify({ table: 'users', id: Number(teacherObj.cfUserId), action: action })
            }).catch(() => {})
        ];
        if (overrides) {
            reqs.push(fetch(`${CF_WORKER_URL}/api/admin/set-user`, {
                method: 'POST',
                headers,
                body: JSON.stringify({
                    userId: Number(teacherObj.cfUserId),
                    autoPublish: overrides.autoPublish !== undefined ? Boolean(overrides.autoPublish) : undefined,
                    settings: overrides
                })
            }).catch(() => {}));
        }
        return Promise.all(reqs).then(() => {
            if (typeof window.apReloadCfUsers === 'function') window.apReloadCfUsers();
        }).catch(() => {});
    }

    function renderPendingTeacherRequestsBox() {
        const activeLang = getActiveAppLang();
        const allPendingTeachers = dataStore.getPendingTeachers ? dataStore.getPendingTeachers() : [];
        const pendingTeachers = allPendingTeachers.filter(t => normLang(t.lang || t.dialect, 'ku_ba') === activeLang);
        const reqCountPill = document.getElementById('ap-teachers-req-count');
        const reqEmptyBox = document.getElementById('ap-teachers-requests-empty');
        if (teachersPendingBadge) {
            if (pendingTeachers.length > 0) {
                teachersPendingBadge.textContent = pendingTeachers.length;
                teachersPendingBadge.style.display = 'inline-block';
            } else {
                teachersPendingBadge.style.display = 'none';
            }
        }
        if (reqCountPill) {
            if (pendingTeachers.length > 0) {
                reqCountPill.textContent = pendingTeachers.length;
                reqCountPill.style.display = 'inline-block';
            } else {
                reqCountPill.style.display = 'none';
            }
        }
        if (reqEmptyBox) {
            reqEmptyBox.style.display = pendingTeachers.length === 0 ? 'block' : 'none';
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
                <h3 style="margin:0 0 12px; font-size:1.12rem; color:#d97706; display:flex; align-items:center; gap:8px;">
                    <i class="fas fa-user-plus"></i> ${escapeApHtml(apt('pendingTeachersHead'))} (${pendingTeachers.length})
                </h3>
                ${pendingTeachers.map(t => {
                    const tLang = normLang(t.lang || t.dialect, 'ku_ba');
                    const reqGrades = Array.isArray(t.grades) ? t.grades.map(String) : [];
                    const reqStages = Array.isArray(t.stages) ? t.stages.map(String) : [];
                    const reqCanAddSub = t.canAddDeptSubjects !== false;
                    return `
                    <div class="approval-card" data-pending-teacher-id="${escapeApHtml(t.id)}" style="margin-bottom:12px; border-inline-start-color:#f59e0b; padding:14px 16px;">
                        <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px;">
                            <div style="flex:1; min-width:240px;">
                                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:4px;">
                                    <strong style="font-size:1.05rem;">${escapeApHtml(t.name)}</strong>
                                    <span style="background:rgba(138,43,226,0.12); color:#7209b7; font-size:0.78rem; padding:2px 8px; border-radius:8px; font-weight:bold;">
                                        ${escapeApHtml(t.subject || 'کیمیا')}
                                    </span>
                                    <span style="background:rgba(14,165,233,0.14); color:#0369a1; font-size:0.76rem; padding:2px 8px; border-radius:8px; font-weight:bold;">
                                        ${escapeApHtml(getLangBadgeText(tLang))}
                                    </span>
                                    <span style="background:rgba(245,158,11,0.15); color:#d97706; font-size:0.75rem; padding:2px 8px; border-radius:8px; font-weight:bold;">
                                        ⏳
                                    </span>
                                </div>
                                <div style="font-size:0.84rem; color:var(--secondary-text);">
                                    ${t.username ? `<span style="margin-left:10px; direction:ltr; display:inline-block;">@${escapeApHtml(t.username)}</span>` : ''}
                                    ${t.phone ? `<span style="margin-left:10px;"><i class="fas fa-phone"></i> <span style="direction:ltr; display:inline-block;">${escapeApHtml(t.phone)}</span></span>` : ''}
                                    ${t.email ? `<span style="margin-left:10px;"><i class="fas fa-envelope"></i> ${escapeApHtml(t.email)}</span>` : ''}
                                    ${t.bio ? `<span><i class="fas fa-info-circle"></i> ${escapeApHtml(t.bio)}</span>` : ''}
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
                                                        <input type="checkbox" class="pend-grade-cb" value="${escapeApHtml(g.id)}" ${reqGrades.includes(String(g.id)) ? 'checked' : ''}>
                                                        <span>${escapeApHtml(g.name)}</span>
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
                                        <label style="display:flex; align-items:center; gap:7px; padding:6px 8px; border-radius:8px; background:rgba(16,185,129,0.08); border:1px solid rgba(16,185,129,0.3); font-weight:700; color:#047857; cursor:pointer;">
                                            <input type="checkbox" class="pend-auto-publish-cb" ${t.autoPublish ? 'checked' : ''}>
                                            <span>⚡ ڕێپێدانا بەلاڤکرنا ڕاستەوخۆ (ئێکسەر بەلاڤ ببیت بێ پێداچوون)</span>
                                        </label>
                                    </div>
                                </details>
                            </div>
                            <div class="action-btn-group">
                                <button type="button" class="btn-approve-action btn-approve-teacher-req" data-id="${escapeApHtml(t.id)}">
                                    <i class="fas fa-check-circle"></i> وەربگرە وەک مامۆستا ✅
                                </button>
                                <button type="button" class="btn-reject-action btn-reject-teacher-req" data-id="${escapeApHtml(t.id)}">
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
                    const autoPubCb = cardEl.querySelector('.pend-auto-publish-cb');
                    const autoPublish = autoPubCb ? Boolean(autoPubCb.checked) : false;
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
                        canAddDeptSubjects,
                        autoPublish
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

    async function ensureExtraApprovalsDataLoaded() {
        if (extraApprovalsFetched || extraApprovalsFetching) return;
        extraApprovalsFetching = true;
        try {
            const [sRes, iRes] = await Promise.all([
                fetch('/api/custom-sections').then(r => r.ok ? r.json() : null).catch(() => null),
                fetch('/api/custom-sections/all/items').then(r => r.ok ? r.json() : null).catch(() => null)
            ]);
            if (sRes && Array.isArray(sRes.sections)) extraCustomSectionsCache = sRes.sections;
            if (iRes && Array.isArray(iRes.items)) extraCustomItemsCache = iRes.items;

            if (window.CloudflareDB) {
                const [cfSecs, cfItems, cfSums] = await Promise.all([
                    window.CloudflareDB.collection('custom_sections').get().catch(() => null),
                    window.CloudflareDB.collection('custom_section_items').get().catch(() => null),
                    window.CloudflareDB.collection('subject_summaries').get().catch(() => null)
                ]);
                if (cfSecs && Array.isArray(cfSecs.docs)) {
                    cfSecs.docs.forEach(d => {
                        const obj = d.data();
                        if (obj && obj.id && !extraCustomSectionsCache.some(x => String(x.id) === String(obj.id))) {
                            extraCustomSectionsCache.push(obj);
                        }
                    });
                }
                if (cfItems && Array.isArray(cfItems.docs)) {
                    cfItems.docs.forEach(d => {
                        const obj = d.data();
                        if (obj && obj.id && !extraCustomItemsCache.some(x => String(x.id) === String(obj.id))) {
                            extraCustomItemsCache.push(obj);
                        }
                    });
                }
                if (cfSums && Array.isArray(cfSums.docs)) {
                    extraSummariesCache = cfSums.docs.map(d => d.data()).filter(Boolean);
                }
            }

            const token = localStorage.getItem('parwarda_token') || localStorage.getItem('token') || '';
            if (token) {
                const pRes = await fetch(`${CF_WORKER_URL}/api/admin/pending`, {
                    headers: { 'Authorization': 'Bearer ' + token, 'Accept': 'application/json' }
                }).then(r => r.ok ? r.json() : null).catch(() => null);
                if (pRes) {
                    const nextCf = [];
                    (pRes.pendingVideos || []).forEach(v => nextCf.push(Object.assign({}, v, { type: 'video', cfTable: 'videos', status: 'pending' })));
                    (pRes.pendingQuizzes || []).forEach(q => nextCf.push(Object.assign({}, q, { type: 'quiz', cfTable: 'quizzes', status: 'pending' })));
                    (pRes.pendingFlashcards || []).forEach(f => nextCf.push(Object.assign({}, f, { type: 'flashcard', cfTable: 'flashcards', status: 'pending' })));
                    (pRes.pendingMalzamat || []).forEach(m => nextCf.push(Object.assign({}, m, { type: 'malzama', cfTable: 'malzamat', status: 'pending' })));
                    (pRes.pendingAiExplanations || []).forEach(a => nextCf.push(Object.assign({}, a, { type: 'malzama', fileType: 'html', cfTable: 'ai_explanations', status: 'pending' })));
                    (pRes.pendingExamQuestions || []).forEach(eq => nextCf.push(Object.assign({}, eq, { type: 'malzama', fileType: 'image', cfTable: 'exam_questions', status: 'pending' })));
                    extraCfPendingCache = nextCf;
                }
            }
            extraApprovalsFetched = true;
            renderApprovals();
        } catch (e) {
        } finally {
            extraApprovalsFetching = false;
        }
    }

    function buildUnifiedApprovalItems(activeLang) {
        const teachers = dataStore.getAllTeachers ? dataStore.getAllTeachers() : [];
        const resolveTeacherMeta = (rawItem) => {
            const tid = String(rawItem.teacherId || rawItem.teacher_id || rawItem.authorId || '').trim();
            const rawName = String(rawItem.teacherName || rawItem.teacher_name || rawItem.authorName || rawItem.author_name || '').trim();
            const uname = String(rawItem.authorUsername || rawItem.username || '').trim().toLowerCase();
            const matched = teachers.find(t =>
                (tid && (String(t.id) === tid || String(t.cfUserId) === tid)) ||
                (uname && t.username && String(t.username).toLowerCase() === uname) ||
                (rawName && t.name && String(t.name).trim().toLowerCase() === rawName.toLowerCase())
            );
            const canonicalKey = matched
                ? String(matched.id)
                : (tid ? `id:${tid}` : (rawName ? `name:${rawName.toLowerCase()}` : 'unknown'));
            const displayName = (matched && matched.name) || rawName || 'مامۆستا';
            return { teacherKey: canonicalKey, teacherName: displayName };
        };

        const vids = (dataStore.getAllVideos(false, null, true) || []).map(v => Object.assign({}, v, { type: 'video', cat: 'video' }));
        const qzs = (dataStore.getAllQuizzes(false, null, true) || []).map(q => Object.assign({}, q, { type: 'quiz', cat: 'quiz' }));
        const mlzs = (dataStore.getAllMalzamas(false, null, true) || []).map(m => Object.assign({}, m, { type: 'malzama', cat: 'malzama' }));
        const fcs = (typeof dataStore.getAllFlashcards === 'function' ? (dataStore.getAllFlashcards(false, null, true) || []) : []).map(c => Object.assign({}, c, { type: 'flashcard', cat: 'flashcard' }));

        const localSecs = (() => { try { return JSON.parse(localStorage.getItem('tp_custom_sections_v1') || '[]') || []; } catch (e) { return []; } })();
        const localSecItemsMap = (() => { try { return JSON.parse(localStorage.getItem('tp_custom_section_items_v1') || '{}') || {}; } catch (e) { return {}; } })();
        const localSums = (() => { try { return JSON.parse(localStorage.getItem('tp_subject_summaries_v1') || '[]') || []; } catch (e) { return []; } })();

        const secMetaMap = new Map();
        [...localSecs, ...extraCustomSectionsCache].forEach(s => { if (s && s.id) secMetaMap.set(String(s.id), s); });

        const customList = [];
        const seenCustom = new Set();
        Object.keys(localSecItemsMap).forEach(sid => {
            (localSecItemsMap[sid] || []).forEach(it => {
                if (!it || !it.id) return;
                const k = `${sid}::${it.id}`;
                if (seenCustom.has(k)) return;
                seenCustom.add(k);
                const sec = secMetaMap.get(String(sid)) || {};
                customList.push(Object.assign({}, it, {
                    sectionId: String(sid),
                    sectionTitle: sec.title || 'بەشێ دی',
                    type: 'custom_item',
                    cat: 'custom',
                    status: it.status || 'approved'
                }));
            });
        });
        extraCustomItemsCache.forEach(it => {
            if (!it || !it.id) return;
            const sid = String(it.sectionId || '');
            const k = `${sid}::${it.id}`;
            if (seenCustom.has(k)) return;
            seenCustom.add(k);
            const sec = secMetaMap.get(sid) || {};
            customList.push(Object.assign({}, it, {
                sectionId: sid,
                sectionTitle: sec.title || 'بەشێ دی',
                type: 'custom_item',
                cat: 'custom',
                status: it.status || 'approved'
            }));
        });

        const sumList = [];
        const seenSums = new Set();
        [...localSums, ...extraSummariesCache].forEach(s => {
            if (!s || !s.id || seenSums.has(String(s.id))) return;
            seenSums.add(String(s.id));
            sumList.push(Object.assign({}, s, {
                type: 'summary',
                cat: 'custom',
                status: s.status || 'approved'
            }));
        });

        const baseAll = [...vids, ...qzs, ...mlzs, ...fcs, ...customList, ...sumList];
        const existingIds = new Set(baseAll.map(x => `${x.type}:${x.id}`));
        extraCfPendingCache.forEach(cfIt => {
            const key = `${cfIt.type}:${cfIt.id}`;
            if (!existingIds.has(key)) {
                baseAll.push(Object.assign({}, cfIt, {
                    cat: ['video', 'quiz', 'flashcard', 'malzama'].includes(cfIt.type) ? cfIt.type : 'malzama'
                }));
            }
        });

        return baseAll
            .filter(it => {
                const l = normLang(it.lang || it.dialect, 'ku_ba');
                return !it.lang && !it.dialect ? true : (l === activeLang);
            })
            .map(it => {
                const meta = resolveTeacherMeta(it);
                return Object.assign({}, it, meta);
            })
            .sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
    }

    function renderApprovalCardHtml(item, activeLang) {
        const gradeName = (dataStore && typeof dataStore.getLocalizedGradeName === 'function')
            ? dataStore.getLocalizedGradeName(item.grade, activeLang)
            : ((gradesConfig.find(g => g.id === String(item.grade)) || {}).name || String(item.grade || ''));
        const itemLang = normLang(item.lang || item.dialect, activeLang);
        const langLabel = getLangBadgeText(itemLang);
        let typeBadge = '';
        let contentDetailHtml = '';

        if (item.type === 'video') {
            const vidId = dataStore.getYoutubeId(item.youtubeUrl || item.url);
            typeBadge = '<span style="color:#ff0000; font-weight:bold;"><i class="fab fa-youtube"></i> وانەی ڤیدیۆیی</span>';
            contentDetailHtml = `
                <h3 style="margin:5px 0 8px; font-size:1.1rem;">${escapeApHtml(item.title)}</h3>
                ${item.chapter ? `<div style="font-size:0.86rem; color:var(--secondary-text); margin-bottom:8px;"><strong>بەند:</strong> ${escapeApHtml(item.chapter)}</div>` : ''}
                ${vidId ? `
                    <div style="margin: 10px 0; max-width: 440px; border-radius: 12px; overflow: hidden; border: 1px solid var(--border-color); background: #000;">
                        <div style="position:relative; width:100%; height:220px;">
                            <iframe src="https://www.youtube.com/embed/${escapeApHtml(vidId)}" style="width:100%; height:100%; border:none;" allowfullscreen></iframe>
                        </div>
                    </div>
                ` : ''}
                ${sanitizeApUrl(item.youtubeUrl || item.url) ? `
                    <div style="margin: 6px 0;">
                        <a href="${escapeApHtml(sanitizeApUrl(item.youtubeUrl || item.url))}" target="_blank" rel="noopener noreferrer" style="color:var(--blue-accent); font-size:0.84rem; text-decoration:none;">
                            <i class="fas fa-external-link-alt"></i> ${escapeApHtml(item.youtubeUrl || item.url)}
                        </a>
                    </div>
                ` : ''}
            `;
        } else if (item.type === 'quiz') {
            typeBadge = '<span style="color:#007bff; font-weight:bold;"><i class="fas fa-question-circle"></i> پرسیارا هەلبژارتن</span>';
            const optionsHtml = (item.options || []).map((opt, i) => `
                <div style="padding: 6px 12px; border-radius: 6px; margin: 4px 0; font-size:0.88rem; background: ${i === Number(item.correctIndex) ? 'rgba(40,167,69,0.15); border: 1px solid #28a745; font-weight:bold;' : 'rgba(0,0,0,0.03);'}">
                    ${i === Number(item.correctIndex) ? '<i class="fas fa-check" style="color:#28a745;"></i> ' : ''}
                    ${escapeApHtml(opt)} ${i === Number(item.correctIndex) ? '<span style="color:#28a745; font-size:0.78rem;">(بەرسڤا دروست)</span>' : ''}
                </div>
            `).join('');
            contentDetailHtml = `
                ${item.chapter ? `<div style="font-size:0.84rem; color:#8a2be2; font-weight:bold; margin-bottom:5px;"><i class="fas fa-book"></i> ${escapeApHtml(item.chapter)}</div>` : ''}
                <h3 style="margin: 0 0 10px; font-size: 1.08rem; line-height: 1.6;">${escapeApHtml(item.question)}</h3>
                <div style="margin-bottom: 10px;">${optionsHtml}</div>
                ${item.explanation ? `<div style="font-size:0.84rem; color:var(--secondary-text); background:rgba(0,123,255,0.05); padding:8px 12px; border-radius:6px;"><strong>تێبینی شیکار:</strong> ${escapeApHtml(item.explanation)}</div>` : ''}
            `;
        } else if (item.type === 'flashcard') {
            typeBadge = '<span style="color:#0ea5e9; font-weight:bold;"><i class="fas fa-clone"></i> فلاش کارت</span>';
            contentDetailHtml = `
                <div style="font-size:0.84rem; color:#0ea5e9; font-weight:bold; margin-bottom:6px;">
                    <i class="fas fa-bookmark"></i> ${escapeApHtml(item.chapter || 'فلاش کارت')}
                </div>
                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:10px;">
                    <div style="padding:10px 12px; border-radius:10px; background:rgba(14,165,233,0.08); border:1px solid rgba(14,165,233,0.25);">
                        <div style="font-size:0.74rem; color:#0ea5e9; font-weight:700; margin-bottom:4px;">ڕووێ پێشێ:</div>
                        <div style="font-weight:700; line-height:1.5;">${escapeApHtml(item.front || '')}</div>
                    </div>
                    <div style="padding:10px 12px; border-radius:10px; background:rgba(16,185,129,0.08); border:1px solid rgba(16,185,129,0.25);">
                        <div style="font-size:0.74rem; color:#10b981; font-weight:700; margin-bottom:4px;">ڕووێ پشتێ:</div>
                        <div style="line-height:1.5;">${escapeApHtml(item.back || '')}</div>
                    </div>
                </div>
                ${item.hint ? `<div style="margin-top:8px; font-size:0.82rem; color:var(--secondary-text);"><strong>تێبینی:</strong> ${escapeApHtml(item.hint)}</div>` : ''}
            `;
        } else if (item.type === 'custom_item' || item.type === 'summary') {
            const label = item.type === 'summary' ? 'کورتییا بابەتی' : (item.sectionTitle || 'بەشێ تایبەت');
            typeBadge = `<span style="color:#7c3aed; font-weight:bold;"><i class="fas fa-layer-group"></i> ${escapeApHtml(label)}</span>`;
            const bodyPreview = item.content || item.description || item.summary || item.front || item.question || '';
            const safeLink = sanitizeApUrl(item.fileUrl || item.url || item.youtubeUrl || '');
            contentDetailHtml = `
                <h3 style="margin:5px 0 8px; font-size:1.08rem;">${escapeApHtml(item.title || label)}</h3>
                ${item.chapter ? `<div style="font-size:0.84rem; color:#7c3aed; font-weight:700; margin-bottom:6px;">${escapeApHtml(item.chapter)}</div>` : ''}
                ${bodyPreview ? `<p style="margin:0 0 8px; color:var(--primary-text); font-size:0.9rem; white-space:pre-line; line-height:1.6;">${escapeApHtml(String(bodyPreview).slice(0, 420))}</p>` : ''}
                ${safeLink ? `<a href="${escapeApHtml(safeLink)}" target="_blank" rel="noopener noreferrer" style="color:var(--blue-accent); font-size:0.84rem; text-decoration:none;"><i class="fas fa-external-link-alt"></i> ڤەکرنا بەستەر / فایلی</a>` : ''}
            `;
        } else {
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
            const safeFileUrl = sanitizeApUrl(item.fileUrl);
            typeBadge = `<span style="color:${formatColor}; font-weight:bold;"><i class="fas ${formatIcon}"></i> ${formatText}</span>`;
            contentDetailHtml = `
                ${item.chapter ? `<div style="font-size:0.84rem; color:${formatColor}; font-weight:bold; margin-bottom:5px;"><i class="fas fa-bookmark"></i> ${escapeApHtml(item.chapter)}</div>` : ''}
                <h3 style="margin: 5px 0 8px; font-size: 1.1rem;">${escapeApHtml(item.title)}</h3>
                <p style="margin: 0 0 10px; color: var(--secondary-text); font-size: 0.9rem;">${escapeApHtml(item.description || '')}</p>
                <div style="display:flex; gap:12px; align-items:center; flex-wrap:wrap; margin-top:8px;">
                    ${!item.cfTable ? `
                        <button type="button" class="btn-cancel admin-preview-doc-btn" data-id="${escapeApHtml(item.id)}" style="padding:6px 14px; font-size:0.84rem; color:var(--blue-accent); border-color:var(--blue-accent);">
                            <i class="fas fa-eye"></i> پێشبینین (Preview)
                        </button>
                    ` : ''}
                    ${item.fileSize ? `<span style="font-size:0.8rem; color:var(--secondary-text);"><i class="fas fa-hdd"></i> ${escapeApHtml(item.fileSize)}</span>` : ''}
                    ${safeFileUrl && safeFileUrl !== '#' ? `
                        <a href="${escapeApHtml(safeFileUrl)}" target="_blank" rel="noopener noreferrer" style="color:var(--blue-accent); font-size:0.84rem; text-decoration:none;"><i class="fas fa-download"></i> داگرتن</a>
                    ` : ''}
                </div>
            `;
        }

        const isApproved = item.status === 'approved';
        const isLocalCore = ['video', 'quiz', 'flashcard', 'malzama'].includes(item.type) && !item.cfTable;
        const canApprove = !isApproved && (isLocalCore || !!item.cfTable || item.type === 'custom_item' || item.type === 'summary');
        const aiMeta = item.aiModeration || (item.cfTable ? cfAiModerationMap.get(`${item.cfTable}:${item.id}`) : null);
        const aiCategoryLabels = {
            incomplete: 'کێماسی / ناتەمام',
            inaccurate: 'شاشییا زانستی یان بەرسڤێ',
            inappropriate: 'ناڤەڕۆکێ نەگونجای',
            spam: 'سپام یان تێکستێ بێ واتە',
            broken_link: 'لینکێ نەدروست',
            clean: 'دروستە'
        };
        let aiBannerHtml = '';
        if (aiMeta && aiMeta.decision === 'flagged') {
            const catText = aiCategoryLabels[aiMeta.category] || 'پێتڤی ب پشکنینێ';
            aiBannerHtml = `
                <div style="margin-bottom:12px; padding:10px 13px; border-radius:10px; border:1px solid rgba(234,88,12,0.45); background:rgba(234,88,12,0.1); color:#c2410c; font-size:0.84rem; line-height:1.55;">
                    <div style="font-weight:800; display:flex; align-items:center; gap:6px; margin-bottom:2px;">
                        <i class="fas fa-robot"></i>
                        <span>ڕۆبۆتێ AI کێشە د ڤی بابەتی دا دیت (${escapeApHtml(catText)}) — نەهاتە وەرگرتن هەتا ئەدمین سەحکەتێ:</span>
                    </div>
                    <div style="font-weight:600;">${escapeApHtml(aiMeta.reasonKu || 'پێدڤییە ئەدمین پێداچوونێ بۆ بکەتن.')}</div>
                </div>
            `;
        } else if (aiMeta && aiMeta.decision === 'approved') {
            aiBannerHtml = `
                <div style="margin-bottom:10px; display:inline-flex; align-items:center; gap:6px; padding:4px 10px; border-radius:8px; background:rgba(16,185,129,0.12); color:#047857; font-size:0.78rem; font-weight:700;">
                    <i class="fas fa-robot"></i> ب ڕۆبۆتێ AI هاتە پشکنین و پەسەندکرن ✅
                </div>
            `;
        }

        return `
            <div class="approval-card ${isApproved ? 'approved-border' : ''}" id="card-${escapeApHtml(item.id)}" style="${aiMeta && aiMeta.decision === 'flagged' ? 'border-inline-start-color:#ea580c;' : ''}">
                <div class="approval-header">
                    <div class="teacher-meta">
                        <i class="fas fa-user-circle" style="font-size:1.45rem; color:var(--blue-accent);"></i>
                        <div>
                            <strong style="font-size:0.98rem;">${escapeApHtml(item.teacherName || 'مامۆستا')}</strong>
                            ${gradeName ? `<span style="background:rgba(0,123,255,0.1); color:var(--blue-accent); font-size:0.74rem; padding:2px 8px; border-radius:6px; margin-inline-start:6px;">${escapeApHtml(gradeName)}</span>` : ''}
                            <span style="background:rgba(138,43,226,0.1); color:#8a2be2; font-size:0.74rem; padding:2px 8px; border-radius:6px; margin-inline-start:4px;">${escapeApHtml(langLabel)}</span>
                            ${item.subject ? `<span style="background:rgba(0,180,216,0.12); color:#0077b6; font-size:0.74rem; padding:2px 8px; border-radius:6px; margin-inline-start:4px; font-weight:bold;"><i class="fas fa-book"></i> ${escapeApHtml(item.subject)}</span>` : ''}
                        </div>
                    </div>
                    <div style="display:flex; align-items:center; gap:8px;">
                        ${typeBadge}
                        <span style="font-size:0.74rem; color:var(--secondary-text);">
                            ${new Date(item.createdAt || Date.now()).toLocaleDateString(getLocaleForLang(activeLang))}
                        </span>
                    </div>
                </div>
                <div style="margin-bottom: 12px;">${contentDetailHtml}</div>
                ${aiBannerHtml}
                <div class="action-btn-group">
                    ${canApprove ? `
                        <button type="button" class="btn-approve-action" data-id="${escapeApHtml(item.id)}" data-type="${escapeApHtml(item.type)}" data-section-id="${escapeApHtml(item.sectionId || '')}" data-cf-table="${escapeApHtml(item.cfTable || '')}">
                            <i class="fas fa-check-circle"></i> پەسەند بکە ✅
                        </button>
                    ` : `
                        <span style="color:#16a34a; font-size:0.84rem; font-weight:bold; display:inline-flex; align-items:center; gap:4px;">
                            <i class="fas fa-check-double"></i> پەسەندکری
                        </span>
                    `}
                    ${isLocalCore ? `
                        <button type="button" class="btn-cancel btn-edit-action" data-id="${escapeApHtml(item.id)}" data-type="${escapeApHtml(item.type)}" style="padding:8px 14px; font-size:0.84rem; color:#2563eb; border-color:rgba(37,99,235,0.4);">
                            <i class="fas fa-edit"></i> تەعدیلکرن
                        </button>
                        <button type="button" class="btn-reject-action" data-id="${escapeApHtml(item.id)}" data-type="${escapeApHtml(item.type)}">
                            <i class="fas fa-ban"></i> ڕەت بکە
                        </button>
                    ` : ''}
                    <button type="button" class="btn-delete-action" data-id="${escapeApHtml(item.id)}" data-type="${escapeApHtml(item.type)}" data-section-id="${escapeApHtml(item.sectionId || '')}" data-cf-table="${escapeApHtml(item.cfTable || '')}">
                        <i class="fas fa-trash-alt"></i> بسڕەوە
                    </button>
                </div>
            </div>
        `;
    }

    const AP_AI_ROBOT_AUTO_KEY = 'ap_ai_robot_auto_v1';
    const aiRobotAutoToggleEl = document.getElementById('ap-ai-robot-auto-toggle');
    const aiRobotScanBtnEl = document.getElementById('ap-ai-robot-scan-btn');
    const aiRobotRescanBtnEl = document.getElementById('ap-ai-robot-rescan-btn');
    const aiRobotStatusEl = document.getElementById('ap-ai-robot-status');
    const cfAiModerationMap = new Map();
    const aiRobotAttemptedKeys = new Set();
    let aiRobotRunning = false;

    if (aiRobotAutoToggleEl) {
        try {
            const savedPref = localStorage.getItem(AP_AI_ROBOT_AUTO_KEY);
            aiRobotAutoToggleEl.checked = savedPref !== 'false';
        } catch (e) {}
        aiRobotAutoToggleEl.addEventListener('change', () => {
            try { localStorage.setItem(AP_AI_ROBOT_AUTO_KEY, aiRobotAutoToggleEl.checked ? 'true' : 'false'); } catch (e) {}
            if (aiRobotAutoToggleEl.checked) {
                runAiRobotModeration(false);
            }
        });
    }

    async function approveSingleSubmissionEverywhere(item, approverLabel = null, aiMeta = null) {
        if (!item) return false;
        const token = localStorage.getItem('parwarda_token') || localStorage.getItem('token') || '';
        if (item.cfTable) {
            if (!token) return false;
            const res = await fetch(`${CF_WORKER_URL}/api/admin/approve`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
                body: JSON.stringify({ table: item.cfTable, id: Number(item.id) || item.id, action: 'approve' })
            });
            if (!res.ok) return false;
            extraCfPendingCache = extraCfPendingCache.filter(x => !(String(x.id) === String(item.id) && x.cfTable === item.cfTable));
            cfAiModerationMap.delete(`${item.cfTable}:${item.id}`);
            return true;
        }
        if (item.type === 'custom_item') {
            const secId = String(item.sectionId || '');
            const map = (() => { try { return JSON.parse(localStorage.getItem('tp_custom_section_items_v1') || '{}') || {}; } catch (e) { return {}; } })();
            let updatedObj = Object.assign({}, item, {
                status: 'approved',
                approvedAt: Date.now(),
                updatedAt: Date.now()
            });
            if (approverLabel) updatedObj.approvedBy = approverLabel;
            if (aiMeta) updatedObj.aiModeration = aiMeta;
            if (secId && Array.isArray(map[secId])) {
                map[secId] = map[secId].map(it => String(it.id) === String(item.id) ? Object.assign({}, it, updatedObj) : it);
                localStorage.setItem('tp_custom_section_items_v1', JSON.stringify(map));
            }
            extraCustomItemsCache = extraCustomItemsCache.map(it => String(it.id) === String(item.id) ? Object.assign({}, it, updatedObj) : it);
            if (secId) {
                await fetch(`/api/custom-sections/${encodeURIComponent(secId)}/items`, {
                    method: 'POST',
                    headers: Object.assign({ 'Accept': 'application/json' }, getAuthHeaders(true)),
                    body: JSON.stringify({ item: updatedObj })
                }).catch(() => {});
            }
            if (window.CloudflareDB) {
                await window.CloudflareDB.collection('custom_section_items').doc(String(item.id)).set(updatedObj, { merge: true }).catch(() => {});
            }
            return true;
        }
        if (item.type === 'summary') {
            let updatedObj = Object.assign({}, item, {
                status: 'approved',
                approvedAt: Date.now(),
                updatedAt: Date.now()
            });
            if (approverLabel) updatedObj.approvedBy = approverLabel;
            if (aiMeta) updatedObj.aiModeration = aiMeta;
            const sums = (() => { try { return JSON.parse(localStorage.getItem('tp_subject_summaries_v1') || '[]') || []; } catch (e) { return []; } })();
            const nextSums = sums.map(s => String(s.id) === String(item.id) ? Object.assign({}, s, updatedObj) : s);
            localStorage.setItem('tp_subject_summaries_v1', JSON.stringify(nextSums));
            extraSummariesCache = extraSummariesCache.map(s => String(s.id) === String(item.id) ? Object.assign({}, s, updatedObj) : s);
            if (window.CloudflareDB) {
                await window.CloudflareDB.collection('subject_summaries').doc(String(item.id)).set(updatedObj, { merge: true }).catch(() => {});
            }
            return true;
        }
        if (typeof dataStore.approveItem === 'function') {
            dataStore.approveItem(item.id, item.type, approverLabel, aiMeta);
            return true;
        }
        return false;
    }

    async function persistFlaggedAiModeration(item, aiMeta) {
        if (!item || !aiMeta) return;
        if (item.cfTable) {
            cfAiModerationMap.set(`${item.cfTable}:${item.id}`, aiMeta);
            return;
        }
        if (item.type === 'custom_item') {
            const secId = String(item.sectionId || '');
            const map = (() => { try { return JSON.parse(localStorage.getItem('tp_custom_section_items_v1') || '{}') || {}; } catch (e) { return {}; } })();
            const updatedObj = Object.assign({}, item, { aiModeration: aiMeta, updatedAt: Date.now() });
            if (secId && Array.isArray(map[secId])) {
                map[secId] = map[secId].map(it => String(it.id) === String(item.id) ? Object.assign({}, it, { aiModeration: aiMeta }) : it);
                localStorage.setItem('tp_custom_section_items_v1', JSON.stringify(map));
            }
            extraCustomItemsCache = extraCustomItemsCache.map(it => String(it.id) === String(item.id) ? Object.assign({}, it, { aiModeration: aiMeta }) : it);
            if (secId) {
                await fetch(`/api/custom-sections/${encodeURIComponent(secId)}/items`, {
                    method: 'POST',
                    headers: Object.assign({ 'Accept': 'application/json' }, getAuthHeaders(true)),
                    body: JSON.stringify({ item: updatedObj })
                }).catch(() => {});
            }
            if (window.CloudflareDB) {
                await window.CloudflareDB.collection('custom_section_items').doc(String(item.id)).set({ aiModeration: aiMeta, updatedAt: Date.now() }, { merge: true }).catch(() => {});
            }
            return;
        }
        if (item.type === 'summary') {
            const sums = (() => { try { return JSON.parse(localStorage.getItem('tp_subject_summaries_v1') || '[]') || []; } catch (e) { return []; } })();
            const nextSums = sums.map(s => String(s.id) === String(item.id) ? Object.assign({}, s, { aiModeration: aiMeta }) : s);
            localStorage.setItem('tp_subject_summaries_v1', JSON.stringify(nextSums));
            extraSummariesCache = extraSummariesCache.map(s => String(s.id) === String(item.id) ? Object.assign({}, s, { aiModeration: aiMeta }) : s);
            if (window.CloudflareDB) {
                await window.CloudflareDB.collection('subject_summaries').doc(String(item.id)).set({ aiModeration: aiMeta, updatedAt: Date.now() }, { merge: true }).catch(() => {});
            }
            return;
        }
        if (typeof dataStore.updateSubmissionAiModeration === 'function') {
            dataStore.updateSubmissionAiModeration(item.id, item.type, aiMeta);
        }
    }

    async function moderateSingleItemWithAiRobot(item) {
        const res = await fetch('/api/ai/moderate-submission', {
            method: 'POST',
            headers: Object.assign({ 'Accept': 'application/json' }, getAuthHeaders(true)),
            body: JSON.stringify({ item })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.success) {
            throw new Error(data.error || 'AI moderation failed');
        }
        return {
            approved: Boolean(data.approved),
            category: String(data.category || (data.approved ? 'clean' : 'incomplete')),
            reasonKu: String(data.reasonKu || '').trim()
        };
    }

    async function runAiRobotModeration(forceRescan = false) {
        if (aiRobotRunning) return;
        const activeLang = getActiveAppLang();
        const allPending = buildUnifiedApprovalItems(activeLang).filter(it => it.status === 'pending');
        const toCheck = allPending.filter(it => {
            const key = `${it.cfTable || it.type}:${it.id}`;
            if (forceRescan) return true;
            const existingFlag = it.aiModeration || (it.cfTable ? cfAiModerationMap.get(key) : null);
            return !existingFlag && !aiRobotAttemptedKeys.has(key);
        });

        if (toCheck.length === 0) {
            if (forceRescan && aiRobotStatusEl) {
                aiRobotStatusEl.textContent = allPending.length === 0
                    ? 'چ بابەتێن چاڤەڕێ نینن بۆ پشکنینێ ✅'
                    : `هەمی (${allPending.length}) بابەتێن چاڤەڕێ بەری نوکە هاتینە پشکنین.`;
            }
            return;
        }

        aiRobotRunning = true;
        if (aiRobotScanBtnEl) aiRobotScanBtnEl.disabled = true;
        if (aiRobotRescanBtnEl) aiRobotRescanBtnEl.disabled = true;
        let approvedCount = 0;
        let flaggedCount = 0;
        let errorCount = 0;

        try {
            for (let i = 0; i < toCheck.length; i++) {
                const it = toCheck[i];
                const key = `${it.cfTable || it.type}:${it.id}`;
                aiRobotAttemptedKeys.add(key);
                if (aiRobotStatusEl) {
                    aiRobotStatusEl.innerHTML = `<i class="fas fa-spinner fa-spin"></i> ڕۆبۆت یێ پێداچوونێ دکەتن (${i + 1} / ${toCheck.length})...`;
                }
                try {
                    const verdict = await moderateSingleItemWithAiRobot(it);
                    const meta = {
                        decision: verdict.approved ? 'approved' : 'flagged',
                        category: verdict.category,
                        reasonKu: verdict.reasonKu,
                        checkedAt: Date.now()
                    };
                    if (verdict.approved) {
                        const ok = await approveSingleSubmissionEverywhere(it, '🤖 AI Moderation Robot', meta);
                        if (ok) approvedCount++;
                        else errorCount++;
                    } else {
                        await persistFlaggedAiModeration(it, meta);
                        flaggedCount++;
                    }
                } catch (err) {
                    errorCount++;
                }
            }
        } finally {
            aiRobotRunning = false;
            if (aiRobotScanBtnEl) aiRobotScanBtnEl.disabled = false;
            if (aiRobotRescanBtnEl) aiRobotRescanBtnEl.disabled = false;
            if (aiRobotStatusEl) {
                const parts = [];
                if (approvedCount > 0) parts.push(`✅ ${approvedCount} بابەت ژ لایێ ڕۆبۆتی ڤە هاتنە وەرگرتن و بەلاڤکرن`);
                if (flaggedCount > 0) parts.push(`⚠️ ${flaggedCount} بابەت کێشە تێدا بوو و هاتنە هێلان بۆ ئەدمینی`);
                if (errorCount > 0) parts.push(`⏳ ${errorCount} نەهاتنە پشکنین`);
                aiRobotStatusEl.textContent = parts.length ? parts.join(' • ') : 'پشکنینا ڕۆبۆتی ب دوماهی هات.';
            }
            if (approvedCount > 0 && window.CloudflareLessons && typeof window.CloudflareLessons.showToast === 'function') {
                window.CloudflareLessons.showToast(`🤖 ڕۆبۆتێ AI (${approvedCount}) بابەتێن دروست وەرگرتن و بەلاڤکرن ✅`, 'success');
            }
            renderApprovals();
        }
    }

    if (aiRobotScanBtnEl) {
        aiRobotScanBtnEl.addEventListener('click', () => runAiRobotModeration(false));
    }
    if (aiRobotRescanBtnEl) {
        aiRobotRescanBtnEl.addEventListener('click', () => runAiRobotModeration(true));
    }

    function renderApprovals() {
        renderPendingTeacherRequestsBox();
        if (!extraApprovalsFetched) ensureExtraApprovalsDataLoaded();
        if (!approvalsListContainer) return;

        const activeLang = getActiveAppLang();
        const allItems = buildUnifiedApprovalItems(activeLang);
        const pendingAllItems = allItems.filter(it => it.status === 'pending');
        if (pendingBadgeCount) {
            pendingBadgeCount.textContent = pendingAllItems.length;
        }

        if (aiRobotAutoToggleEl && aiRobotAutoToggleEl.checked && !aiRobotRunning && pendingAllItems.length > 0) {
            const hasUncheckedPending = pendingAllItems.some(it => {
                const key = `${it.cfTable || it.type}:${it.id}`;
                const existingFlag = it.aiModeration || (it.cfTable ? cfAiModerationMap.get(key) : null);
                return !existingFlag && !aiRobotAttemptedKeys.has(key);
            });
            if (hasUncheckedPending) {
                setTimeout(() => runAiRobotModeration(false), 120);
            }
        }

        const visibleItems = currentApprovalFilter === 'pending' ? pendingAllItems : allItems;

        // Group items by canonical teacher
        const teacherGroupsMap = new Map();
        visibleItems.forEach(item => {
            if (!teacherGroupsMap.has(item.teacherKey)) {
                teacherGroupsMap.set(item.teacherKey, {
                    key: item.teacherKey,
                    name: item.teacherName,
                    items: []
                });
            }
            teacherGroupsMap.get(item.teacherKey).items.push(item);
        });

        let teacherGroups = Array.from(teacherGroupsMap.values())
            .sort((a, b) => b.items.length - a.items.length || a.name.localeCompare(b.name));

        // LEVEL 1: CLEAN TEACHER FOLDERS (ONLY TEACHER NAME + NUMERIC COUNT)
        if (!selectedApprovalTeacherKey) {
            if (approvalTeacherSearchQuery) {
                teacherGroups = teacherGroups.filter(g => g.name.toLowerCase().includes(approvalTeacherSearchQuery));
            }
            if (teacherGroups.length === 0) {
                approvalsListContainer.innerHTML = `
                    <div style="text-align:center; padding: 50px; background:var(--surface-color); border-radius:14px; border:1px solid var(--border-color); color:var(--secondary-text);">
                        <i class="fas fa-check-double" style="font-size: 3rem; color: #28a745; margin-bottom: 15px;"></i>
                        <h3>${escapeApHtml(apt('noPendingTitle'))}</h3>
                        <p>${escapeApHtml(apt('noPendingSub'))}</p>
                    </div>
                `;
                return;
            }

            approvalsListContainer.innerHTML = `
                <div class="ap-teacher-folder-grid">
                    ${teacherGroups.map(g => {
                        const hasPending = g.items.some(it => it.status === 'pending');
                        const hasFlagged = g.items.some(it => {
                            const m = it.aiModeration || (it.cfTable ? cfAiModerationMap.get(`${it.cfTable}:${it.id}`) : null);
                            return m && m.decision === 'flagged';
                        });
                        return `
                            <button type="button" class="ap-teacher-folder-card ${hasPending ? 'has-pending' : ''}" data-teacher-key="${escapeApHtml(g.key)}">
                                <span class="ap-teacher-folder-name">${hasFlagged ? '⚠️ ' : ''}${escapeApHtml(g.name)}</span>
                                <span class="ap-teacher-folder-count">${g.items.length}</span>
                            </button>
                        `;
                    }).join('')}
                </div>
            `;

            approvalsListContainer.querySelectorAll('.ap-teacher-folder-card').forEach(card => {
                card.addEventListener('click', () => {
                    selectedApprovalTeacherKey = card.getAttribute('data-teacher-key') || '';
                    selectedApprovalCategory = 'all';
                    renderApprovals();
                });
            });
            return;
        }

        // LEVEL 2: DRILL-DOWN INTO SELECTED TEACHER BY CATEGORY
        const selectedGroup = teacherGroupsMap.get(selectedApprovalTeacherKey);
        if (!selectedGroup) {
            approvalsListContainer.innerHTML = `
                <div class="ap-drill-header">
                    <button type="button" id="ap-drill-back-btn" class="btn-cancel" style="padding:8px 14px;">
                        <i class="fas fa-arrow-${activeLang === 'en' ? 'left' : 'right'}"></i> ${escapeApHtml(apt('backToTeachers'))}
                    </button>
                </div>
                <div style="text-align:center; padding:45px; background:var(--surface-color); border-radius:14px; border:1px solid var(--border-color); color:var(--secondary-text);">
                    <i class="fas fa-check-double" style="font-size:2.8rem; color:#28a745; margin-bottom:12px;"></i>
                    <h3>${escapeApHtml(apt('noPendingTitle'))}</h3>
                </div>
            `;
            const backBtnEmpty = document.getElementById('ap-drill-back-btn');
            if (backBtnEmpty) {
                backBtnEmpty.addEventListener('click', () => {
                    selectedApprovalTeacherKey = '';
                    renderApprovals();
                });
            }
            return;
        }

        const tItems = selectedGroup.items;
        const catCounts = {
            all: tItems.length,
            video: tItems.filter(i => i.cat === 'video').length,
            quiz: tItems.filter(i => i.cat === 'quiz').length,
            flashcard: tItems.filter(i => i.cat === 'flashcard').length,
            malzama: tItems.filter(i => i.cat === 'malzama').length,
            custom: tItems.filter(i => i.cat === 'custom').length
        };
        const tPendingItems = tItems.filter(i => i.status === 'pending');

        const categories = [
            { id: 'all', icon: 'fa-th-large', label: apt('catAll'), count: catCounts.all },
            { id: 'video', icon: 'fa-video', label: apt('catVideos'), count: catCounts.video },
            { id: 'quiz', icon: 'fa-question-circle', label: apt('catQuizzes'), count: catCounts.quiz },
            { id: 'flashcard', icon: 'fa-clone', label: apt('catFlashcards'), count: catCounts.flashcard },
            { id: 'malzama', icon: 'fa-file-alt', label: apt('catMalzamas'), count: catCounts.malzama },
            { id: 'custom', icon: 'fa-layer-group', label: apt('catCustom'), count: catCounts.custom }
        ];

        const filteredCatItems = selectedApprovalCategory === 'all'
            ? tItems
            : tItems.filter(i => i.cat === selectedApprovalCategory);

        approvalsListContainer.innerHTML = `
            <div class="ap-drill-header">
                <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                    <button type="button" id="ap-drill-back-btn" class="btn-cancel" style="padding:7px 13px; font-size:0.84rem;">
                        <i class="fas fa-arrow-${activeLang === 'en' ? 'left' : 'right'}"></i> ${escapeApHtml(apt('backToTeachers'))}
                    </button>
                    <strong style="font-size:1.12rem;">${escapeApHtml(selectedGroup.name)}</strong>
                    <span class="ap-teacher-folder-count" style="height:30px; min-width:30px; font-size:0.86rem;">${tItems.length}</span>
                </div>
                ${tPendingItems.length > 0 ? `
                    <button type="button" id="ap-drill-approve-all-btn" class="btn-approve-action">
                        <i class="fas fa-check-double"></i> ${escapeApHtml(apt('approveAllBtn'))} (${tPendingItems.length})
                    </button>
                ` : ''}
            </div>

            <div class="ap-cat-tabs-bar">
                ${categories.map(c => `
                    <button type="button" class="ap-cat-tab ${selectedApprovalCategory === c.id ? 'active' : ''}" data-cat="${c.id}">
                        <i class="fas ${c.icon}"></i>
                        <span>${escapeApHtml(c.label)}</span>
                        <span class="ap-cat-num">${c.count}</span>
                    </button>
                `).join('')}
            </div>

            ${filteredCatItems.length === 0 ? `
                <div style="text-align:center; padding:36px; background:var(--surface-color); border-radius:14px; border:1px solid var(--border-color); color:var(--secondary-text);">
                    چ بابەت د ڤی بەشی دا نینن.
                </div>
            ` : filteredCatItems.map(item => renderApprovalCardHtml(item, activeLang)).join('')}
        `;

        const backBtn = document.getElementById('ap-drill-back-btn');
        if (backBtn) {
            backBtn.addEventListener('click', () => {
                selectedApprovalTeacherKey = '';
                selectedApprovalCategory = 'all';
                renderApprovals();
            });
        }

        const approveAllBtn = document.getElementById('ap-drill-approve-all-btn');
        if (approveAllBtn) {
            approveAllBtn.addEventListener('click', async () => {
                for (const it of tPendingItems) {
                    await approveSingleSubmissionEverywhere(it);
                }
                if (window.CloudflareLessons && typeof window.CloudflareLessons.showToast === 'function') {
                    window.CloudflareLessons.showToast('هەمی بابەتێن مامۆستای هاتنە پەسەندکرن ✅', 'success');
                }
                renderApprovals();
            });
        }

        approvalsListContainer.querySelectorAll('.ap-cat-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                selectedApprovalCategory = tab.getAttribute('data-cat') || 'all';
                renderApprovals();
            });
        });

        approvalsListContainer.querySelectorAll('.btn-edit-action').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-id');
                const type = btn.getAttribute('data-type');
                const targetItem = filteredCatItems.find(i => String(i.id) === String(id) && i.type === type);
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

        approvalsListContainer.querySelectorAll('.btn-approve-action').forEach(btn => {
            btn.addEventListener('click', async () => {
                const id = btn.getAttribute('data-id');
                const type = btn.getAttribute('data-type');
                const cfTable = btn.getAttribute('data-cf-table');
                const targetItem = filteredCatItems.find(i => String(i.id) === String(id) && String(i.type) === String(type) && String(i.cfTable || '') === String(cfTable || '')) || { id, type, cfTable, sectionId: btn.getAttribute('data-section-id') || '' };
                await approveSingleSubmissionEverywhere(targetItem);
                if (window.CloudflareLessons && typeof window.CloudflareLessons.showToast === 'function') {
                    window.CloudflareLessons.showToast('سەرکەفتی بوو! بابەت پەسەندکرا ✅', 'success');
                }
                renderApprovals();
            });
        });

        approvalsListContainer.querySelectorAll('.btn-reject-action').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-id');
                const type = btn.getAttribute('data-type');
                openApConfirm('ئایا دڵنیایت لە ڕەتکردنەوەی ئەم داخوازییە؟', () => {
                    dataStore.rejectItem(id, type);
                    renderApprovals();
                });
            });
        });

        approvalsListContainer.querySelectorAll('.btn-delete-action').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-id');
                const type = btn.getAttribute('data-type');
                const secId = btn.getAttribute('data-section-id');
                const cfTable = btn.getAttribute('data-cf-table');
                openApConfirm('ئایا دڵنیایت لە سڕینەوەی ئەم بابەتە؟', async () => {
                    if (cfTable) {
                        const token = localStorage.getItem('parwarda_token') || localStorage.getItem('token') || '';
                        if (token) {
                            await fetch(`${CF_WORKER_URL}/api/admin/approve`, {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
                                body: JSON.stringify({ table: cfTable, id: Number(id) || id, action: 'delete' })
                            }).catch(() => {});
                            extraCfPendingCache = extraCfPendingCache.filter(x => !(String(x.id) === String(id) && x.cfTable === cfTable));
                        }
                    } else if (type === 'custom_item') {
                        try {
                            const map = JSON.parse(localStorage.getItem('tp_custom_section_items_v1') || '{}') || {};
                            if (secId && Array.isArray(map[secId])) {
                                map[secId] = map[secId].filter(it => String(it.id) !== String(id));
                                localStorage.setItem('tp_custom_section_items_v1', JSON.stringify(map));
                            }
                            extraCustomItemsCache = extraCustomItemsCache.filter(it => String(it.id) !== String(id));
                            if (secId) {
                                await fetch(`/api/custom-sections/${encodeURIComponent(secId)}/items/${encodeURIComponent(id)}?isAdmin=true`, {
                                    method: 'DELETE',
                                    headers: getAuthHeaders(false)
                                }).catch(() => {});
                            }
                            if (window.CloudflareDB) {
                                await window.CloudflareDB.collection('custom_section_items').doc(String(id)).delete().catch(() => {});
                            }
                        } catch (e) {}
                    } else if (type === 'summary') {
                        try {
                            const sums = (JSON.parse(localStorage.getItem('tp_subject_summaries_v1') || '[]') || []).filter(s => String(s.id) !== String(id));
                            localStorage.setItem('tp_subject_summaries_v1', JSON.stringify(sums));
                            extraSummariesCache = extraSummariesCache.filter(s => String(s.id) !== String(id));
                            if (window.CloudflareDB) {
                                await window.CloudflareDB.collection('subject_summaries').doc(String(id)).delete().catch(() => {});
                            }
                        } catch (e) {}
                    } else {
                        dataStore.deleteItem(id, type, null, true);
                    }
                    renderApprovals();
                });
            });
        });

        approvalsListContainer.querySelectorAll('.admin-preview-doc-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-id');
                const mlzList = dataStore.getAllMalzamas(false, null, true);
                const item = mlzList.find(m => String(m.id) === String(id));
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
            if (window.FileViewerTools && typeof window.FileViewerTools.renderPdfViewer === 'function') {
                window.FileViewerTools.renderPdfViewer(docViewport, {
                    url: item.fileUrl || (item.fileData ? '' : 'https://raw.githubusercontent.com/mozilla/pdf.js/ba2edeae/examples/learning/helloworld.pdf'),
                    fileData: item.fileData || '',
                    title: item.title || 'PDF',
                    canDownload: true
                });
            } else {
                const pdfSrc = item.fileData || item.fileUrl || 'https://raw.githubusercontent.com/mozilla/pdf.js/ba2edeae/examples/learning/helloworld.pdf';
                docViewport.innerHTML = `<iframe src="${pdfSrc}#toolbar=1" width="100%" height="100%" style="border:none; background:#ffffff; border-radius:10px;"></iframe>`;
            }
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
            docViewport._fvtPdfToken = (docViewport._fvtPdfToken || 0) + 1;
            docViewport.innerHTML = '';
        });
    }

    // ==========================================
    // 2. TEACHERS MANAGEMENT VIEW (APPROVALS + FULL PROFILE EDITOR)
    // ==========================================
    const teachersMgmtList = document.getElementById('teachers-mgmt-list');
    const addNewTeacherBtn = document.getElementById('add-new-teacher-btn');
    const teacherFilterBtns = document.querySelectorAll('.ap-teacher-filter-btn');
    const teachersSearchInput = document.getElementById('ap-teachers-search');
    const teachersBulkBar = document.getElementById('ap-teachers-bulk-bar');
    const teachersSelectAllCb = document.getElementById('ap-teachers-select-all');
    const teachersSelectedCountEl = document.getElementById('ap-teachers-selected-count');
    const teachersBulkDelNumEl = document.getElementById('ap-teachers-bulk-del-num');
    const teachersBulkDeleteBtn = document.getElementById('ap-teachers-bulk-delete-btn');
    const permModal = document.getElementById('ap-teacher-perm-modal');
    const permForm = document.getElementById('ap-teacher-perm-form');
    const permCloseBtn = document.getElementById('ap-perm-close-btn');
    const permCancelBtn = document.getElementById('ap-perm-cancel-btn');

    let currentTeacherFilter = 'all';
    let teacherSearchQuery = '';
    let teacherAccSearchQuery = '';
    let teacherPermSearchQuery = '';
    let currentTeacherSubSection = 'profiles';
    const selectedTeacherIds = new Set();
    let lastRenderedTeacherIds = [];
    let permUnivPicker = null;
    let permInstPicker = null;

    const teacherSubTabs = document.querySelectorAll('#ap-teachers-sub-nav .ap-sub-tab');
    const teacherSubPanels = document.querySelectorAll('#teachers-mgmt-view .ap-sub-panel');
    const teachersProfCountEl = document.getElementById('ap-teachers-prof-count');
    const teachersAccCountEl = document.getElementById('ap-teachers-acc-count');
    const teachersAccListEl = document.getElementById('ap-teachers-accounts-list');
    const teachersAccSearchInput = document.getElementById('ap-teachers-acc-search');
    const teachersAccRefreshBtn = document.getElementById('ap-teachers-acc-refresh-btn');
    const teachersPermListEl = document.getElementById('ap-teachers-perm-list');
    const teachersPermSearchInput = document.getElementById('ap-teachers-perm-search');
    const permModalTabBtns = document.querySelectorAll('#ap-perm-modal-tabs .ap-perm-tab-btn');
    const permModalPanels = document.querySelectorAll('#ap-teacher-perm-form .ap-perm-panel');

    function switchTeacherSubSection(secName) {
        currentTeacherSubSection = secName || 'profiles';
        teacherSubTabs.forEach(b => b.classList.toggle('active', b.getAttribute('data-tsection') === currentTeacherSubSection));
        teacherSubPanels.forEach(p => p.classList.toggle('active', p.id === `ap-tsec-${currentTeacherSubSection}`));
        if (currentTeacherSubSection === 'accounts') {
            if (!cfUsersCache.length) loadCfUsers(false);
            renderTeachersAccountsSubView();
        } else if (currentTeacherSubSection === 'permissions') {
            renderTeachersPermissionsSubView();
        } else if (currentTeacherSubSection === 'requests') {
            renderPendingTeacherRequestsBox();
        }
    }

    teacherSubTabs.forEach(btn => {
        btn.addEventListener('click', () => {
            switchTeacherSubSection(btn.getAttribute('data-tsection') || 'profiles');
        });
    });

    function switchPermModalTab(tabKey) {
        const activeKey = tabKey || 'basic';
        permModalTabBtns.forEach(b => b.classList.toggle('active', b.getAttribute('data-permtab') === activeKey));
        permModalPanels.forEach(p => p.classList.toggle('active', p.id === `ap-perm-panel-${activeKey}`));
    }
    permModalTabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            switchPermModalTab(btn.getAttribute('data-permtab') || 'basic');
        });
    });

    if (teachersAccSearchInput) {
        teachersAccSearchInput.addEventListener('input', () => {
            teacherAccSearchQuery = teachersAccSearchInput.value.trim().toLowerCase();
            renderTeachersAccountsSubView();
        });
    }
    if (teachersAccRefreshBtn) {
        teachersAccRefreshBtn.addEventListener('click', () => {
            loadCfUsers(true);
        });
    }
    if (teachersPermSearchInput) {
        teachersPermSearchInput.addEventListener('input', () => {
            teacherPermSearchQuery = teachersPermSearchInput.value.trim().toLowerCase();
            renderTeachersPermissionsSubView();
        });
    }

    function updateTeachersBulkBar() {
        const deletableCount = lastRenderedTeacherIds.length;
        if (teachersBulkBar) {
            teachersBulkBar.style.display = deletableCount > 0 ? 'flex' : 'none';
        }
        const selectedCount = lastRenderedTeacherIds.filter(id => selectedTeacherIds.has(id)).length;
        if (teachersSelectedCountEl) teachersSelectedCountEl.textContent = `${selectedCount} دیارکری`;
        if (teachersBulkDelNumEl) teachersBulkDelNumEl.textContent = String(selectedCount);
        if (teachersBulkDeleteBtn) teachersBulkDeleteBtn.disabled = selectedCount === 0;
        if (teachersSelectAllCb) {
            teachersSelectAllCb.checked = deletableCount > 0 && selectedCount === deletableCount;
            teachersSelectAllCb.indeterminate = selectedCount > 0 && selectedCount < deletableCount;
        }
    }

    if (teachersSelectAllCb) {
        teachersSelectAllCb.addEventListener('change', () => {
            const checked = Boolean(teachersSelectAllCb.checked);
            if (checked) {
                lastRenderedTeacherIds.forEach(id => selectedTeacherIds.add(id));
            } else {
                lastRenderedTeacherIds.forEach(id => selectedTeacherIds.delete(id));
            }
            if (teachersMgmtList) {
                teachersMgmtList.querySelectorAll('.ap-teacher-select-cb').forEach(cb => {
                    cb.checked = checked;
                    const card = cb.closest('.teacher-item-card');
                    if (card) card.classList.toggle('ap-card-selected', checked);
                });
            }
            updateTeachersBulkBar();
        });
    }

    if (teachersBulkDeleteBtn) {
        teachersBulkDeleteBtn.addEventListener('click', () => {
            const idsToDelete = lastRenderedTeacherIds.filter(id => selectedTeacherIds.has(id) && id !== 't_hussein');
            if (idsToDelete.length === 0) return;
            openApConfirm(`ئایا پشتڕاستی کو دەتەوێت (${idsToDelete.length}) مامۆستایێن دیارکری هەمیا پێکڤە ژێ ببەی؟`, async () => {
                teachersBulkDeleteBtn.disabled = true;
                let deletedCount = 0;
                const failures = [];
                try {
                    const targets = idsToDelete.map(id => {
                        const lt = dataStore.getTeacherById(id);
                        return {
                            teacherId: String(id),
                            cfUserId: lt && lt.cfUserId ? String(lt.cfUserId) : '',
                            username: lt && lt.username ? String(lt.username) : '',
                            role: 'teacher',
                            displayName: (lt && lt.name) || id
                        };
                    });
                    for (const target of targets) {
                        try {
                            await deleteAccountEverywhere(target);
                            selectedTeacherIds.delete(target.teacherId);
                            deletedCount++;
                        } catch (delErr) {
                            failures.push(`${target.displayName}: ${delErr.message || 'هەڵە'}`);
                        }
                    }

                    if (typeof window.apReloadCfUsers === 'function') await window.apReloadCfUsers(true);
                    if (deletedCount > 0 && typeof window.showAppToast === 'function') {
                        window.showAppToast(`(${deletedCount}) مامۆستا ب سەرکەفتی هاتنە ژێبرن ✅`, 'success');
                    }
                    if (failures.length > 0 && typeof window.showAppToast === 'function') {
                        window.showAppToast(failures[0], 'error');
                    }
                    renderApprovals();
                    renderTeachersManagement();
                } finally {
                    updateTeachersBulkBar();
                }
            });
        });
    }

    teacherFilterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            teacherFilterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentTeacherFilter = btn.getAttribute('data-filter') || 'all';
            renderTeachersManagement();
        });
    });

    if (teachersSearchInput) {
        teachersSearchInput.addEventListener('input', () => {
            teacherSearchQuery = teachersSearchInput.value.trim().toLowerCase();
            renderTeachersManagement();
        });
    }

    function closeTeacherPermModal() {
        if (permModal) permModal.style.display = 'none';
    }
    if (permCloseBtn) permCloseBtn.addEventListener('click', closeTeacherPermModal);
    if (permCancelBtn) permCancelBtn.addEventListener('click', closeTeacherPermModal);

    // Wire Teacher Avatar upload + URL + presets inside modal
    const permAvatarPreview = document.getElementById('ap-perm-avatar-preview');
    const permAvatarFile = document.getElementById('ap-perm-avatar-file');
    const permAvatarUrl = document.getElementById('ap-perm-avatar-url');
    const permAvatarPresetsToggle = document.getElementById('ap-perm-avatar-presets-toggle');
    const permAvatarPresetsBox = document.getElementById('ap-perm-avatar-presets');

    if (permAvatarFile) {
        permAvatarFile.addEventListener('change', async () => {
            const f = permAvatarFile.files && permAvatarFile.files[0];
            if (!f) return;
            try {
                const compressed = await compressAvatarFile(f, 240, 85000);
                if (permAvatarUrl) permAvatarUrl.value = compressed;
                if (permAvatarPreview) permAvatarPreview.src = compressed;
            } catch (e) {
                if (typeof window.showAppToast === 'function') window.showAppToast('نەشیا وێنەی بخوینیت', 'error');
            } finally {
                permAvatarFile.value = '';
            }
        });
    }

    if (permAvatarUrl) {
        permAvatarUrl.addEventListener('input', () => {
            const safe = sanitizeApUrl(permAvatarUrl.value) || DEFAULT_AVATAR_PLACEHOLDER;
            if (permAvatarPreview) permAvatarPreview.src = safe;
        });
    }

    if (permAvatarPresetsToggle && permAvatarPresetsBox) {
        permAvatarPresetsToggle.addEventListener('click', () => {
            const open = permAvatarPresetsBox.style.display === 'block';
            permAvatarPresetsBox.style.display = open ? 'none' : 'block';
            if (!open && window.AvatarPresets && typeof window.AvatarPresets.renderAvatarPicker === 'function') {
                window.AvatarPresets.renderAvatarPicker(permAvatarPresetsBox, {
                    role: 'teacher',
                    compact: true,
                    showHeader: false,
                    selectedUrl: (permAvatarUrl && permAvatarUrl.value) || '',
                    onSelect: (url) => {
                        if (permAvatarUrl) permAvatarUrl.value = url;
                        if (permAvatarPreview) permAvatarPreview.src = url;
                    }
                });
            }
        });
    }

    function openTeacherPermModal(teacher, initialTab) {
        if (!permModal) return;
        switchPermModalTab(initialTab || 'basic');
        const isEdit = !!(teacher && teacher.id);
        const modalTitleEl = document.getElementById('ap-perm-modal-title');
        if (modalTitleEl) {
            modalTitleEl.innerHTML = isEdit
                ? '<i class="fas fa-user-edit"></i> تەعدیلکرنا پرۆفایل و دەسەڵاتێن مامۆستای'
                : '<i class="fas fa-user-plus"></i> زیادکرنا مامۆستایێ نوو و دیارکرنا دەسەڵاتان';
        }
        document.getElementById('ap-perm-teacher-id').value = isEdit ? teacher.id : '';
        document.getElementById('ap-perm-name').value = isEdit ? (teacher.name || '') : '';
        document.getElementById('ap-perm-subject').value = isEdit ? (teacher.subject || 'کیمیا') : 'کیمیا';

        const pubLink = document.getElementById('ap-perm-public-link');
        if (pubLink) {
            if (isEdit) {
                pubLink.href = `teacher-profile.html?teacher=${encodeURIComponent(teacher.id)}`;
                pubLink.style.display = 'inline-flex';
            } else {
                pubLink.style.display = 'none';
            }
        }

        const curAvatar = (isEdit && sanitizeApUrl(teacher.avatar)) || DEFAULT_AVATAR_PLACEHOLDER;
        if (permAvatarPreview) permAvatarPreview.src = curAvatar;
        if (permAvatarUrl) permAvatarUrl.value = (isEdit && teacher.avatar) ? teacher.avatar : '';
        if (permAvatarPresetsBox) permAvatarPresetsBox.style.display = 'none';

        const statusSel = document.getElementById('ap-perm-status');
        if (statusSel) statusSel.value = (isEdit && teacher.status) ? teacher.status : 'approved';
        const phoneInp = document.getElementById('ap-perm-phone');
        if (phoneInp) phoneInp.value = isEdit ? (teacher.phone || '') : '';
        const emailInp = document.getElementById('ap-perm-email');
        if (emailInp) emailInp.value = isEdit ? (teacher.email || '') : '';
        const bioInp = document.getElementById('ap-perm-bio');
        if (bioInp) bioInp.value = isEdit ? (teacher.bio || '') : '';

        const social = (isEdit && teacher.socialLinks && typeof teacher.socialLinks === 'object') ? teacher.socialLinks : {};
        SOCIAL_KEYS.forEach(k => {
            const el = document.getElementById(`ap-perm-soc-${k}`);
            if (el) el.value = social[k] || '';
        });

        const permLangSel = document.getElementById('ap-perm-lang');
        if (permLangSel) {
            if (typeof window.renderLanguageSelectOptions === 'function') {
                permLangSel.innerHTML = window.renderLanguageSelectOptions(isEdit ? normLang(teacher.lang || teacher.dialect, '') : '', true);
            }
            permLangSel.value = isEdit ? normLang(teacher.lang || teacher.dialect, '') : getActiveAppLang();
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
                    <input type="checkbox" class="ap-perm-grade-cb" value="${escapeApHtml(g.id)}" ${selGrades.includes(String(g.id)) || selGrades.includes('all') ? 'checked' : ''}>
                    <span>${escapeApHtml(gLabel)}</span>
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
        const autoPubCb = document.getElementById('ap-perm-auto-publish');
        if (autoPubCb) {
            autoPubCb.checked = isEdit ? Boolean(teacher.autoPublish) : false;
        }
        permModal.style.display = 'flex';
    }

    if (permForm) {
        permForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const submitBtn = document.getElementById('ap-perm-submit-btn');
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
            const statusSel = document.getElementById('ap-perm-status');
            const status = (statusSel && statusSel.value) || 'approved';
            const phone = (document.getElementById('ap-perm-phone')?.value || '').trim();
            const email = (document.getElementById('ap-perm-email')?.value || '').trim();
            const bio = (document.getElementById('ap-perm-bio')?.value || '').trim();
            const avatarInput = sanitizeApUrl(document.getElementById('ap-perm-avatar-url')?.value || '');
            const rawSocial = {};
            SOCIAL_KEYS.forEach(k => {
                const v = (document.getElementById(`ap-perm-soc-${k}`)?.value || '').trim();
                if (v) rawSocial[k] = v;
            });
            const socialLinks = (typeof dataStore.normalizeSocialLinks === 'function')
                ? dataStore.normalizeSocialLinks(rawSocial)
                : rawSocial;

            const canAddSubCb = document.getElementById('ap-perm-can-add-subjects');
            const canAddDeptSubjects = canAddSubCb ? Boolean(canAddSubCb.checked) : true;
            const autoPubCb = document.getElementById('ap-perm-auto-publish');
            const autoPublish = autoPubCb ? Boolean(autoPubCb.checked) : false;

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

            if (submitBtn) submitBtn.disabled = true;
            try {
                let savedTeacher = null;
                if (tid) {
                    const existing = dataStore.getTeacherById(tid) || {};
                    savedTeacher = dataStore.saveTeacher({
                        ...existing,
                        id: tid,
                        name,
                        subject,
                        lang,
                        status,
                        phone,
                        email,
                        bio,
                        avatar: avatarInput || existing.avatar || DEFAULT_AVATAR_PLACEHOLDER,
                        socialLinks,
                        institutionType,
                        grades: finalGrades,
                        departments: depts,
                        stages,
                        canAddDeptSubjects,
                        autoPublish
                    });
                } else {
                    savedTeacher = dataStore.saveTeacher({
                        name,
                        subject,
                        lang,
                        status,
                        phone,
                        email,
                        bio,
                        avatar: avatarInput || DEFAULT_AVATAR_PLACEHOLDER,
                        socialLinks,
                        institutionType,
                        grades: finalGrades,
                        departments: depts,
                        stages,
                        canAddDeptSubjects,
                        autoPublish,
                        viewsCount: 20
                    });
                }

                if (savedTeacher && savedTeacher.cfUserId) {
                    const cfMatch = cfUsersCache.find(u => String(u.id) === String(savedTeacher.cfUserId)) || {};
                    const prevSettings = (cfMatch.settings && typeof cfMatch.settings === 'object') ? cfMatch.settings : {};
                    await updateCfAccountViaAdmin({
                        id: savedTeacher.cfUserId,
                        name,
                        username: savedTeacher.username || cfMatch.username || '',
                        role: 'teacher',
                        status,
                        subject,
                        lang,
                        dialect: lang,
                        autoPublish,
                        settings: Object.assign({}, prevSettings, {
                            avatar: savedTeacher.avatar || '',
                            bio,
                            phone,
                            email,
                            socialLinks,
                            institutionType,
                            grades: finalGrades,
                            departments: depts,
                            stages,
                            canAddDeptSubjects,
                            autoPublish
                        })
                    }).catch(() => {});
                    loadCfUsers(true);
                }

                if (typeof window.showAppToast === 'function') {
                    window.showAppToast('پرۆفایلێ مامۆستای ب سەرکەفتی هاتە پاشەکەوتکرن ✅', 'success');
                }
                closeTeacherPermModal();
                renderApprovals();
                renderTeachersManagement();
            } finally {
                if (submitBtn) submitBtn.disabled = false;
            }
        });
    }

    function renderTeachersAccountsSubView() {
        const { teacherEntries } = getSeparatedCredentialLists();
        const activeLang = getActiveAppLang();
        const scopedEntries = teacherEntries.filter(item => normLang(item.lang, 'ku_ba') === activeLang);
        const listToUse = scopedEntries.length > 0 ? scopedEntries : teacherEntries;
        if (teachersAccCountEl) teachersAccCountEl.textContent = listToUse.length;
        if (!teachersAccListEl) return;

        const filtered = listToUse.filter(item => {
            if (!teacherAccSearchQuery) return true;
            const hay = `${item.fullName} ${item.username} ${item.subject}`.toLowerCase();
            return hay.includes(teacherAccSearchQuery);
        });

        if (filtered.length === 0) {
            teachersAccListEl.innerHTML = `
                <div style="grid-column:1 / -1; text-align:center; padding:34px; background:var(--surface-color); border-radius:14px; border:1px solid var(--border-color); color:var(--secondary-text);">
                    <i class="fas fa-key fa-2x" style="opacity:0.45; margin-bottom:10px;"></i>
                    <div style="font-weight:700;">هیچ ئەکاونتەکێ مامۆستایان د ڤی بەشی دا نەهاتە دیتن.</div>
                </div>
            `;
            return;
        }

        teachersAccListEl.innerHTML = filtered.map(entry => {
            const avatarSrc = sanitizeApUrl(entry.avatar) || DEFAULT_AVATAR_PLACEHOLDER;
            const hasSavedPass = Boolean(entry.savedPassword);
            const statusText = entry.status === 'approved' ? 'چالاک ✅' : (entry.status === 'pending' ? 'ل چاڤەڕێیێ ⏳' : 'ڕەتکری ❌');
            return `
                <div class="ap-account-card ap-cred-click-card ap-tacc-card" data-entry-key="${escapeApHtml(entry.entryKey)}" role="button" tabindex="0">
                    <div style="display:flex; align-items:center; gap:12px;">
                        <img class="ap-teacher-card-avatar" src="${escapeApHtml(avatarSrc)}" alt="${escapeApHtml(entry.fullName)}" style="width:48px; height:48px; border-radius:13px;">
                        <div style="flex:1; min-width:0;">
                            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                                <strong style="font-size:0.98rem;">${escapeApHtml(entry.fullName)}</strong>
                                <span style="font-size:0.7rem; padding:2px 8px; border-radius:99px; font-weight:700; background:rgba(37,99,235,0.1); color:#2563eb;">${escapeApHtml(statusText)}</span>
                            </div>
                            ${entry.subject ? `<div style="font-size:0.78rem; color:var(--secondary-text); margin-top:2px;">${escapeApHtml(entry.subject)}</div>` : ''}
                        </div>
                        <i class="fas fa-chevron-left" style="opacity:0.45; font-size:0.85rem;"></i>
                    </div>
                    <div style="display:flex; flex-direction:column; gap:5px; padding:9px 11px; border-radius:10px; background:var(--background-color); border:1px solid var(--border-color); font-size:0.82rem;">
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                            <span style="color:var(--secondary-text);">یوزەرنەیم:</span>
                            <code dir="ltr" style="font-weight:800; color:var(--primary-text);">@${escapeApHtml(entry.username || '---')}</code>
                        </div>
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                            <span style="color:var(--secondary-text);">پاسوۆرد:</span>
                            <span dir="ltr" style="font-family:monospace; font-weight:700; color:${hasSavedPass ? '#7c3aed' : 'var(--secondary-text)'};">
                                ${hasSavedPass ? '•••••••• 👁️' : 'بگوھۆڕە / ببینە'}
                            </span>
                        </div>
                    </div>
                    <div style="display:flex; justify-content:flex-end;">
                        <span style="font-size:0.78rem; font-weight:700; color:#7c3aed;">
                            <i class="fas fa-edit"></i> کلیک بکە بۆ بینین و گوهۆڕینێ
                        </span>
                    </div>
                </div>
            `;
        }).join('');

        teachersAccListEl.querySelectorAll('.ap-tacc-card').forEach(card => {
            const key = card.getAttribute('data-entry-key');
            const openFn = () => {
                const match = filtered.find(x => x.entryKey === key);
                if (match) openCredentialsModal(match);
            };
            card.addEventListener('click', openFn);
            card.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openFn();
                }
            });
        });
    }

    function renderTeachersPermissionsSubView() {
        if (!teachersPermListEl) return;
        const activeLang = getActiveAppLang();
        let teachers = dataStore.getAllTeachers().filter(t => normLang(t.lang || t.dialect, 'ku_ba') === activeLang);
        if (teacherPermSearchQuery) {
            teachers = teachers.filter(t =>
                String(t.name || '').toLowerCase().includes(teacherPermSearchQuery) ||
                String(t.subject || '').toLowerCase().includes(teacherPermSearchQuery) ||
                String(t.username || '').toLowerCase().includes(teacherPermSearchQuery)
            );
        }
        if (teachers.length === 0) {
            teachersPermListEl.innerHTML = `<div style="grid-column:1 / -1; text-align:center; padding:34px; background:var(--surface-color); border:1px solid var(--border-color); border-radius:14px; color:var(--secondary-text);">${escapeApHtml(apt('noPendingSub'))}</div>`;
            return;
        }
        teachersPermListEl.innerHTML = teachers.map(teacher => {
            const isProtected = String(teacher.id) === 't_hussein';
            const avatarSrc = sanitizeApUrl(teacher.avatar) || DEFAULT_AVATAR_PLACEHOLDER;
            const canAddSub = teacher.canAddDeptSubjects !== false;
            return `
                <div class="ap-perm-row-card">
                    <div style="display:flex; align-items:center; gap:11px;">
                        <img class="ap-teacher-card-avatar" src="${escapeApHtml(avatarSrc)}" alt="${escapeApHtml(teacher.name)}" style="width:46px; height:46px; border-radius:12px;">
                        <div style="flex:1; min-width:0;">
                            <strong style="font-size:0.98rem; display:block;">${escapeApHtml(teacher.name)}</strong>
                            <span style="font-size:0.78rem; color:var(--blue-accent); font-weight:700;">${escapeApHtml(teacher.subject || 'کیمیا')}</span>
                        </div>
                        <button type="button" class="btn-save ap-perm-quick-edit" data-id="${escapeApHtml(teacher.id)}" style="padding:6px 11px; font-size:0.78rem;">
                            <i class="fas fa-sliders-h"></i> پۆل و بەش
                        </button>
                    </div>
                    ${formatTeacherScopeHtml(teacher)}
                    ${!isProtected ? `
                        <div style="display:flex; gap:8px; flex-wrap:wrap; padding-top:8px; border-top:1px dashed var(--border-color);">
                            <button type="button" class="btn-cancel ap-perm-toggle-autopub" data-id="${escapeApHtml(teacher.id)}" style="flex:1; padding:6px 10px; font-size:0.78rem; font-weight:700; ${teacher.autoPublish ? 'background:rgba(16,185,129,0.12); color:#047857; border-color:rgba(16,185,129,0.45);' : ''}">
                                <i class="fas fa-bolt"></i> بەلاڤکرنا ڕاستەوخۆ: ${teacher.autoPublish ? 'چالاک ✓' : 'نەخێر'}
                            </button>
                            <button type="button" class="btn-cancel ap-perm-toggle-addsub" data-id="${escapeApHtml(teacher.id)}" style="flex:1; padding:6px 10px; font-size:0.78rem; font-weight:700; ${canAddSub ? 'background:rgba(14,165,233,0.1); color:#0284c7; border-color:rgba(14,165,233,0.4);' : ''}">
                                <i class="fas fa-plus-circle"></i> زێدەکرنا بابەتان: ${canAddSub ? 'بەلێ ✓' : 'نەخێر'}
                            </button>
                        </div>
                    ` : ''}
                </div>
            `;
        }).join('');

        teachersPermListEl.querySelectorAll('.ap-perm-quick-edit').forEach(btn => {
            btn.addEventListener('click', () => {
                const t = dataStore.getTeacherById(btn.getAttribute('data-id'));
                if (t) openTeacherPermModal(t, 'scope');
            });
        });
        teachersPermListEl.querySelectorAll('.ap-perm-toggle-autopub').forEach(btn => {
            btn.addEventListener('click', async () => {
                const t = dataStore.getTeacherById(btn.getAttribute('data-id'));
                if (!t) return;
                const nextAuto = !Boolean(t.autoPublish);
                btn.disabled = true;
                try {
                    const updated = dataStore.saveTeacher(Object.assign({}, t, { autoPublish: nextAuto }));
                    if (updated && updated.cfUserId) {
                        const cfMatch = cfUsersCache.find(u => String(u.id) === String(updated.cfUserId)) || {};
                        const prevSettings = (cfMatch.settings && typeof cfMatch.settings === 'object') ? cfMatch.settings : {};
                        await updateCfAccountViaAdmin({
                            id: updated.cfUserId,
                            name: updated.name,
                            username: updated.username || cfMatch.username || '',
                            role: 'teacher',
                            status: updated.status || 'approved',
                            subject: updated.subject || 'کیمیا',
                            lang: updated.lang || 'ku_ba',
                            dialect: updated.lang || 'ku_ba',
                            autoPublish: nextAuto,
                            settings: Object.assign({}, prevSettings, { autoPublish: nextAuto })
                        }).catch(() => {});
                        await loadCfUsers(true);
                    }
                    renderTeachersManagement();
                } finally {
                    btn.disabled = false;
                }
            });
        });
        teachersPermListEl.querySelectorAll('.ap-perm-toggle-addsub').forEach(btn => {
            btn.addEventListener('click', async () => {
                const t = dataStore.getTeacherById(btn.getAttribute('data-id'));
                if (!t) return;
                const nextCan = !(t.canAddDeptSubjects !== false);
                btn.disabled = true;
                try {
                    const updated = dataStore.saveTeacher(Object.assign({}, t, { canAddDeptSubjects: nextCan }));
                    if (updated && updated.cfUserId) {
                        const cfMatch = cfUsersCache.find(u => String(u.id) === String(updated.cfUserId)) || {};
                        const prevSettings = (cfMatch.settings && typeof cfMatch.settings === 'object') ? cfMatch.settings : {};
                        await updateCfAccountViaAdmin({
                            id: updated.cfUserId,
                            name: updated.name,
                            username: updated.username || cfMatch.username || '',
                            role: 'teacher',
                            status: updated.status || 'approved',
                            subject: updated.subject || 'کیمیا',
                            lang: updated.lang || 'ku_ba',
                            dialect: updated.lang || 'ku_ba',
                            settings: Object.assign({}, prevSettings, { canAddDeptSubjects: nextCan })
                        }).catch(() => {});
                        await loadCfUsers(true);
                    }
                    renderTeachersManagement();
                } finally {
                    btn.disabled = false;
                }
            });
        });
    }

    function renderTeachersManagement() {
        if (!teachersMgmtList) return;
        const activeLang = getActiveAppLang();
        const allLangTeachers = dataStore.getAllTeachers().filter(t => normLang(t.lang || t.dialect, 'ku_ba') === activeLang);
        if (teachersProfCountEl) teachersProfCountEl.textContent = allLangTeachers.length;
        renderTeachersAccountsSubView();
        renderTeachersPermissionsSubView();
        renderPendingTeacherRequestsBox();

        let teachers = allLangTeachers.slice();

        if (currentTeacherFilter !== 'all') {
            teachers = teachers.filter(t => (t.status || 'approved') === currentTeacherFilter);
        }
        if (teacherSearchQuery) {
            teachers = teachers.filter(t =>
                String(t.name || '').toLowerCase().includes(teacherSearchQuery) ||
                String(t.subject || '').toLowerCase().includes(teacherSearchQuery) ||
                String(t.username || '').toLowerCase().includes(teacherSearchQuery)
            );
        }

        if (teachers.length === 0) {
            lastRenderedTeacherIds = [];
            selectedTeacherIds.clear();
            updateTeachersBulkBar();
            teachersMgmtList.innerHTML = `<div style="grid-column:1 / -1; text-align:center; padding:34px; background:var(--surface-color); border:1px solid var(--border-color); border-radius:14px; color:var(--secondary-text);">${escapeApHtml(apt('noPendingSub'))}</div>`;
            return;
        }

        lastRenderedTeacherIds = teachers.filter(t => String(t.id) !== 't_hussein').map(t => String(t.id));
        const validTeacherSet = new Set(lastRenderedTeacherIds);
        Array.from(selectedTeacherIds).forEach(id => {
            if (!validTeacherSet.has(id)) selectedTeacherIds.delete(id);
        });
        updateTeachersBulkBar();

        teachersMgmtList.innerHTML = teachers.map((teacher, index) => {
            const isTop1 = index === 0 && teacher.status === 'approved' && currentTeacherFilter === 'all' && !teacherSearchQuery;
            const tLang = normLang(teacher.lang || teacher.dialect, 'ku_ba');
            const langLabel = getLangBadgeText(tLang);
            const isPending = teacher.status === 'pending';
            const isRejected = teacher.status === 'rejected';
            const isProtected = String(teacher.id) === 't_hussein';
            const isSelected = !isProtected && selectedTeacherIds.has(String(teacher.id));
            const socialCount = teacher.socialLinks ? Object.values(teacher.socialLinks).filter(Boolean).length : 0;
            const avatarSrc = sanitizeApUrl(teacher.avatar) || DEFAULT_AVATAR_PLACEHOLDER;

            return `
                <div class="teacher-item-card ${isSelected ? 'ap-card-selected' : ''}" style="flex-direction:column; align-items:stretch; gap:12px; ${isPending ? 'border:1.5px solid #f59e0b; background:rgba(245,158,11,0.04);' : ''}">
                    <div class="teacher-avatar-and-info" style="display:flex; gap:12px; align-items:flex-start;">
                        ${isProtected
                            ? '<span title="ئەدمینێ سەرەکی" style="width:18px; text-align:center; color:#f59e0b; flex-shrink:0; margin-top:4px;"><i class="fas fa-shield-alt"></i></span>'
                            : `<input type="checkbox" class="ap-bulk-checkbox ap-teacher-select-cb" data-id="${escapeApHtml(teacher.id)}" ${isSelected ? 'checked' : ''} aria-label="${escapeApHtml(teacher.name)}" style="margin-top:4px;">`
                        }
                        <img class="ap-teacher-card-avatar" src="${escapeApHtml(avatarSrc)}" alt="${escapeApHtml(teacher.name)}">
                        <div style="flex:1; min-width:0;">
                            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                                <h3 style="margin:0; font-size:1.06rem;">${escapeApHtml(teacher.name)}</h3>
                                ${isPending ? '<span style="background:#f59e0b; color:#fff; font-size:0.72rem; padding:2px 8px; border-radius:10px; font-weight:bold;">⏳</span>' : ''}
                                ${isRejected ? '<span style="background:#dc3545; color:#fff; font-size:0.72rem; padding:2px 8px; border-radius:10px; font-weight:bold;">❌</span>' : ''}
                                ${isTop1 ? `<span style="background:linear-gradient(135deg, #f5af19, #e65c00); color:#fff; font-size:0.72rem; padding:2px 8px; border-radius:10px; font-weight:bold;"><i class="fas fa-fire"></i> #1</span>` : ''}
                                ${teacher.autoPublish ? `<span style="background:rgba(16,185,129,0.14); color:#047857; font-size:0.72rem; padding:2px 8px; border-radius:10px; font-weight:800;">⚡ بەلاڤکرنا ڕاستەوخۆ</span>` : ''}
                                <span style="background:rgba(138,43,226,0.12); color:#8a2be2; font-size:0.72rem; padding:2px 8px; border-radius:10px; font-weight:700;">${escapeApHtml(langLabel)}</span>
                            </div>
                            <div style="color:var(--blue-accent); font-size:0.86rem; font-weight:700; margin:3px 0;">${escapeApHtml(teacher.subject || 'کیمیا')}</div>
                            <div style="color:var(--secondary-text); font-size:0.78rem; display:flex; gap:8px; flex-wrap:wrap;">
                                ${teacher.username ? `<span dir="ltr">@${escapeApHtml(teacher.username)}</span>` : ''}
                                ${teacher.phone ? `<span dir="ltr"><i class="fas fa-phone"></i> ${escapeApHtml(teacher.phone)}</span>` : ''}
                                ${socialCount > 0 ? `<span style="color:#0284c7; font-weight:700;"><i class="fas fa-share-alt"></i> ${socialCount} سوشیال</span>` : ''}
                            </div>
                        </div>
                    </div>
                    ${formatTeacherScopeHtml(teacher)}
                    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; padding-top:8px; border-top:1px dashed var(--border-color);">
                        <div style="display:flex; gap:6px; flex-wrap:wrap;">
                            <button type="button" class="btn-save mgmt-edit-perm-btn" data-id="${escapeApHtml(teacher.id)}" style="padding:5px 11px; font-size:0.8rem;">
                                <i class="fas fa-user-edit"></i> تەعدیلکرنا پرۆفایلی
                            </button>
                            ${!isProtected ? `
                                <button type="button" class="btn-cancel mgmt-toggle-autopub-btn" data-id="${escapeApHtml(teacher.id)}" style="padding:5px 10px; font-size:0.78rem; font-weight:700; ${teacher.autoPublish ? 'background:rgba(16,185,129,0.14); color:#047857; border-color:rgba(16,185,129,0.45);' : 'color:var(--secondary-text);'}" title="ڕێپێدان یان ڕاگرتنا بەلاڤکرنا ڕاستەوخۆ بێ پێداچوونا ئەدمینی">
                                    <i class="fas fa-bolt"></i> ${teacher.autoPublish ? 'ڕاستەوخۆ: چالاک ✓' : 'ڕاستەوخۆ: نەخێر'}
                                </button>
                            ` : ''}
                            <a href="teacher-profile.html?teacher=${encodeURIComponent(teacher.id)}" target="_blank" rel="noopener noreferrer" class="btn-cancel" style="padding:5px 10px; font-size:0.78rem; text-decoration:none;">
                                <i class="fas fa-external-link-alt"></i> پرۆفایل
                            </a>
                            ${(isPending || isRejected) ? `
                                <button type="button" class="btn-approve-action mgmt-approve-teacher-btn" data-id="${escapeApHtml(teacher.id)}" style="padding:5px 10px; font-size:0.8rem;">
                                    <i class="fas fa-check"></i> وەربگرە
                                </button>
                            ` : ''}
                            ${isPending ? `
                                <button type="button" class="btn-reject-action mgmt-reject-teacher-btn" data-id="${escapeApHtml(teacher.id)}" style="padding:5px 10px; font-size:0.8rem;">
                                    <i class="fas fa-ban"></i> ڕەتکردنەوە
                                </button>
                            ` : ''}
                        </div>
                        <button type="button" class="btn-cancel delete-teacher-btn" data-id="${escapeApHtml(teacher.id)}" style="padding:5px 10px; font-size:0.8rem; color:#dc3545; border-color:rgba(220,53,69,0.3);">
                            <i class="fas fa-trash-alt"></i>
                        </button>
                    </div>
                </div>
            `;
        }).join('');

        teachersMgmtList.querySelectorAll('.ap-teacher-select-cb').forEach(cb => {
            cb.addEventListener('change', () => {
                const tid = String(cb.getAttribute('data-id') || '');
                if (!tid || tid === 't_hussein') return;
                if (cb.checked) selectedTeacherIds.add(tid);
                else selectedTeacherIds.delete(tid);
                const card = cb.closest('.teacher-item-card');
                if (card) card.classList.toggle('ap-card-selected', cb.checked);
                updateTeachersBulkBar();
            });
        });

        teachersMgmtList.querySelectorAll('.mgmt-edit-perm-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const t = dataStore.getTeacherById(btn.getAttribute('data-id'));
                if (t) openTeacherPermModal(t);
            });
        });

        teachersMgmtList.querySelectorAll('.mgmt-toggle-autopub-btn').forEach(btn => {
            btn.addEventListener('click', async () => {
                const tid = btn.getAttribute('data-id');
                const t = dataStore.getTeacherById(tid);
                if (!t) return;
                const nextAuto = !Boolean(t.autoPublish);
                btn.disabled = true;
                try {
                    const updated = dataStore.saveTeacher(Object.assign({}, t, { autoPublish: nextAuto }));
                    if (updated && updated.cfUserId) {
                        const cfMatch = cfUsersCache.find(u => String(u.id) === String(updated.cfUserId)) || {};
                        const prevSettings = (cfMatch.settings && typeof cfMatch.settings === 'object') ? cfMatch.settings : {};
                        await updateCfAccountViaAdmin({
                            id: updated.cfUserId,
                            name: updated.name,
                            username: updated.username || cfMatch.username || '',
                            role: 'teacher',
                            status: updated.status || 'approved',
                            subject: updated.subject || 'کیمیا',
                            lang: updated.lang || 'ku_ba',
                            dialect: updated.lang || 'ku_ba',
                            autoPublish: nextAuto,
                            settings: Object.assign({}, prevSettings, { autoPublish: nextAuto })
                        }).catch(() => {});
                        await loadCfUsers(true);
                    }
                    if (typeof window.showAppToast === 'function') {
                        window.showAppToast(
                            nextAuto
                                ? `ڕێپێدانا بەلاڤکرنا ڕاستەوخۆ بۆ (${t.name}) هاتە چالاککرن ⚡`
                                : `بەلاڤکرنا ڕاستەوخۆ بۆ (${t.name}) هاتە ڕاگرتن.`,
                            'success'
                        );
                    }
                    renderTeachersManagement();
                } finally {
                    btn.disabled = false;
                }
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

        teachersMgmtList.querySelectorAll('.delete-teacher-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-id');
                if (id === 't_hussein') {
                    if (typeof window.showAppToast === 'function') window.showAppToast(apt('cantDeleteAdmin'), 'error');
                    return;
                }
                const targetTeacher = dataStore.getTeacherById(id);
                openApConfirm(apt('confirmDeleteTeacher'), async () => {
                    try {
                        await deleteAccountEverywhere({
                            teacherId: String(id),
                            cfUserId: targetTeacher && targetTeacher.cfUserId ? String(targetTeacher.cfUserId) : '',
                            username: targetTeacher && targetTeacher.username ? String(targetTeacher.username) : '',
                            role: 'teacher'
                        });
                        selectedTeacherIds.delete(String(id));
                        if (typeof window.showAppToast === 'function') {
                            window.showAppToast('هەژمارێ مامۆستای ب سەرکەفتی هاتە ژێبرن ✅', 'success');
                        }
                        await loadCfUsers(true);
                    } catch (err) {
                        if (typeof window.showAppToast === 'function') {
                            window.showAppToast(err.message || 'نەشیا مامۆستای ژێ ببەتن.', 'error');
                        }
                    }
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
    // 3. DEDICATED STUDENTS MANAGEMENT & PROFILE EDITOR
    // ==========================================
    const userListUl = document.getElementById('admin-user-list');
    const studentFilterBtns = document.querySelectorAll('.ap-student-filter-btn');
    const studentsSearchInput = document.getElementById('ap-students-search');
    const studentsRefreshBtn = document.getElementById('ap-students-refresh-btn');
    const studentsStatusMsg = document.getElementById('ap-students-status-msg');
    const studentsBulkBar = document.getElementById('ap-students-bulk-bar');
    const studentsSelectAllCb = document.getElementById('ap-students-select-all');
    const studentsSelectedCountEl = document.getElementById('ap-students-selected-count');
    const studentsBulkDelNumEl = document.getElementById('ap-students-bulk-del-num');
    const studentsBulkDeleteBtn = document.getElementById('ap-students-bulk-delete-btn');
    let currentStudentFilter = 'all';
    let studentSearchQuery = '';
    const selectedStudentIds = new Set();
    let lastRenderedStudentIds = [];

    function updateStudentsBulkBar() {
        const totalCount = lastRenderedStudentIds.length;
        if (studentsBulkBar) {
            studentsBulkBar.style.display = totalCount > 0 ? 'flex' : 'none';
        }
        const selectedCount = lastRenderedStudentIds.filter(id => selectedStudentIds.has(id)).length;
        if (studentsSelectedCountEl) studentsSelectedCountEl.textContent = `${selectedCount} دیارکری`;
        if (studentsBulkDelNumEl) studentsBulkDelNumEl.textContent = String(selectedCount);
        if (studentsBulkDeleteBtn) studentsBulkDeleteBtn.disabled = selectedCount === 0;
        if (studentsSelectAllCb) {
            studentsSelectAllCb.checked = totalCount > 0 && selectedCount === totalCount;
            studentsSelectAllCb.indeterminate = selectedCount > 0 && selectedCount < totalCount;
        }
    }

    if (studentsSelectAllCb) {
        studentsSelectAllCb.addEventListener('change', () => {
            const checked = Boolean(studentsSelectAllCb.checked);
            if (checked) {
                lastRenderedStudentIds.forEach(id => selectedStudentIds.add(id));
            } else {
                lastRenderedStudentIds.forEach(id => selectedStudentIds.delete(id));
            }
            if (userListUl) {
                userListUl.querySelectorAll('.ap-student-select-cb').forEach(cb => {
                    cb.checked = checked;
                    const card = cb.closest('.ap-account-card');
                    if (card) card.classList.toggle('ap-card-selected', checked);
                });
            }
            updateStudentsBulkBar();
        });
    }

    if (studentsBulkDeleteBtn) {
        studentsBulkDeleteBtn.addEventListener('click', () => {
            const idsToDelete = lastRenderedStudentIds.filter(id => selectedStudentIds.has(id));
            if (idsToDelete.length === 0) return;
            openApConfirm(`ئایا پشتڕاستی کو دەتەوێت (${idsToDelete.length}) قوتابیێن دیارکری هەمیا پێکڤە ژێ ببەی؟`, async () => {
                studentsBulkDeleteBtn.disabled = true;
                let deletedCount = 0;
                const failures = [];
                try {
                    for (const id of idsToDelete) {
                        const stu = cfUsersCache.find(u => String(u.id) === String(id)) || {};
                        try {
                            await deleteAccountEverywhere({
                                cfUserId: String(id),
                                username: stu.username || '',
                                role: 'student'
                            });
                            selectedStudentIds.delete(String(id));
                            deletedCount++;
                        } catch (delErr) {
                            failures.push(`@${stu.username || id}: ${delErr.message || 'هەڵە'}`);
                        }
                    }
                    if (deletedCount > 0) {
                        showStudentsStatus(`(${deletedCount}) قوتابی ب سەرکەفتی هاتنە ژێبرن ✅`);
                    }
                    if (failures.length > 0) {
                        showStudentsStatus(failures[0], 'error');
                    }
                    await loadCfUsers(true);
                } finally {
                    updateStudentsBulkBar();
                }
            });
        });
    }

    function showStudentsStatus(msg, type = 'success') {
        if (!studentsStatusMsg) return;
        studentsStatusMsg.textContent = msg;
        studentsStatusMsg.style.display = 'block';
        studentsStatusMsg.style.background = type === 'success' ? 'rgba(22,163,74,0.14)' : 'rgba(220,38,38,0.14)';
        studentsStatusMsg.style.color = type === 'success' ? '#15803d' : '#b91c1c';
        studentsStatusMsg.style.border = `1px solid ${type === 'success' ? '#22c55e' : '#ef4444'}`;
        setTimeout(() => { if (studentsStatusMsg) studentsStatusMsg.style.display = 'none'; }, 5000);
    }

    studentFilterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            studentFilterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentStudentFilter = btn.getAttribute('data-filter') || 'all';
            renderUserAccounts();
        });
    });

    if (studentsSearchInput) {
        studentsSearchInput.addEventListener('input', () => {
            studentSearchQuery = studentsSearchInput.value.trim().toLowerCase();
            renderUserAccounts();
        });
    }

    if (studentsRefreshBtn) {
        studentsRefreshBtn.addEventListener('click', async () => {
            studentsRefreshBtn.disabled = true;
            try {
                await loadCfUsers(true);
                showStudentsStatus('لیستا قوتابیان هاتە نوێکرن ✅');
            } finally {
                studentsRefreshBtn.disabled = false;
            }
        });
    }

    const stuModal = document.getElementById('ap-student-edit-modal');
    const stuForm = document.getElementById('ap-student-edit-form');
    const stuCloseBtn = document.getElementById('ap-stu-close-btn');
    const stuCancelBtn = document.getElementById('ap-stu-cancel-btn');
    const stuAvatarPreview = document.getElementById('ap-stu-avatar-preview');
    const stuAvatarFile = document.getElementById('ap-stu-avatar-file');
    const stuAvatarUrl = document.getElementById('ap-stu-avatar-url');
    const stuAvatarPresetsToggle = document.getElementById('ap-stu-avatar-presets-toggle');
    const stuAvatarPresetsBox = document.getElementById('ap-stu-avatar-presets');
    const stuGradesBox = document.getElementById('ap-stu-grades-list');
    const stuBranchWrap = document.getElementById('ap-stu-branch-wrap');
    const stuUnivWrap = document.getElementById('ap-stu-univ-wrap');
    const stuUniSel = document.getElementById('ap-stu-uni-sel');
    const stuDeptSel = document.getElementById('ap-stu-dept-sel');
    const stuStageSel = document.getElementById('ap-stu-stage-sel');

    function closeStudentEditModal() {
        if (stuModal) stuModal.style.display = 'none';
    }
    if (stuCloseBtn) stuCloseBtn.addEventListener('click', closeStudentEditModal);
    if (stuCancelBtn) stuCancelBtn.addEventListener('click', closeStudentEditModal);
    if (stuModal) stuModal.addEventListener('click', (e) => { if (e.target === stuModal) closeStudentEditModal(); });

    if (stuAvatarFile) {
        stuAvatarFile.addEventListener('change', async () => {
            const f = stuAvatarFile.files && stuAvatarFile.files[0];
            if (!f) return;
            try {
                const compressed = await compressAvatarFile(f, 240, 85000);
                if (stuAvatarUrl) stuAvatarUrl.value = compressed;
                if (stuAvatarPreview) stuAvatarPreview.src = compressed;
            } catch (e) {
                if (typeof window.showAppToast === 'function') window.showAppToast('نەشیا وێنەی بخوینیت', 'error');
            } finally {
                stuAvatarFile.value = '';
            }
        });
    }

    if (stuAvatarUrl) {
        stuAvatarUrl.addEventListener('input', () => {
            const safe = sanitizeApUrl(stuAvatarUrl.value) || DEFAULT_AVATAR_PLACEHOLDER;
            if (stuAvatarPreview) stuAvatarPreview.src = safe;
        });
    }

    if (stuAvatarPresetsToggle && stuAvatarPresetsBox) {
        stuAvatarPresetsToggle.addEventListener('click', () => {
            const open = stuAvatarPresetsBox.style.display === 'block';
            stuAvatarPresetsBox.style.display = open ? 'none' : 'block';
            if (!open && window.AvatarPresets && typeof window.AvatarPresets.renderAvatarPicker === 'function') {
                window.AvatarPresets.renderAvatarPicker(stuAvatarPresetsBox, {
                    role: 'student',
                    compact: true,
                    showHeader: false,
                    selectedUrl: (stuAvatarUrl && stuAvatarUrl.value) || '',
                    onSelect: (url) => {
                        if (stuAvatarUrl) stuAvatarUrl.value = url;
                        if (stuAvatarPreview) stuAvatarPreview.src = url;
                    }
                });
            }
        });
    }

    function populateStudentDeptOptions(uniId, preselectDeptId, preselectStage) {
        if (!stuDeptSel || !stuStageSel) return;
        const allDepts = (typeof dataStore.getUniversityDepartments === 'function')
            ? dataStore.getUniversityDepartments()
            : (window.UNIVERSITY_DEPARTMENTS || []);
        const filteredDepts = uniId ? allDepts.filter(d => String(d.universityId || '') === String(uniId)) : allDepts;
        const deptList = filteredDepts.length ? filteredDepts : allDepts;
        stuDeptSel.innerHTML = `<option value="">-- بەش هەلبژێرە --</option>` + deptList.map(d =>
            `<option value="${escapeApHtml(d.id)}">${escapeApHtml(d.nameKu || d.name || d.id)}</option>`
        ).join('');
        if (preselectDeptId && deptList.some(d => String(d.id) === String(preselectDeptId))) {
            stuDeptSel.value = String(preselectDeptId);
        }
        const activeDept = allDepts.find(d => String(d.id) === String(stuDeptSel.value));
        const maxStages = Number(activeDept && activeDept.durationYears) || 6;
        let stageHtml = `<option value="">-- مەرحەلە --</option>`;
        for (let i = 1; i <= maxStages; i++) {
            stageHtml += `<option value="${i}">مەرحەلا ${i}</option>`;
        }
        stuStageSel.innerHTML = stageHtml;
        if (preselectStage) stuStageSel.value = String(preselectStage);
    }

    if (stuUniSel) {
        stuUniSel.addEventListener('change', () => {
            populateStudentDeptOptions(stuUniSel.value, '', '');
        });
    }
    if (stuDeptSel) {
        stuDeptSel.addEventListener('change', () => {
            const curStage = stuStageSel ? stuStageSel.value : '';
            const allDepts = (typeof dataStore.getUniversityDepartments === 'function')
                ? dataStore.getUniversityDepartments()
                : (window.UNIVERSITY_DEPARTMENTS || []);
            const activeDept = allDepts.find(d => String(d.id) === String(stuDeptSel.value));
            const maxStages = Number(activeDept && activeDept.durationYears) || 6;
            if (stuStageSel) {
                let stageHtml = `<option value="">-- مەرحەلە --</option>`;
                for (let i = 1; i <= maxStages; i++) {
                    stageHtml += `<option value="${i}">مەرحەلا ${i}</option>`;
                }
                stuStageSel.innerHTML = stageHtml;
                if (curStage && Number(curStage) <= maxStages) stuStageSel.value = curStage;
            }
        });
    }

    function updateStudentGradeDependentSections(existingBranchMap, existingHighBranch) {
        if (!stuGradesBox) return;
        const checked = Array.from(stuGradesBox.querySelectorAll('.ap-stu-grade-cb:checked')).map(cb => String(cb.value));
        const hasUniv = checked.includes('univ');
        const hsGrades = checked.filter(g => g === '10' || g === '11' || g === '12');

        if (stuUnivWrap) stuUnivWrap.style.display = hasUniv ? 'block' : 'none';
        if (stuBranchWrap) {
            if (hsGrades.length > 0) {
                stuBranchWrap.style.display = 'block';
                const branchVal = (stuBranchWrap.querySelector('input[name="ap-stu-hs-branch"]:checked')?.value) || existingHighBranch || (existingBranchMap && (existingBranchMap['12'] || existingBranchMap['11'] || existingBranchMap['10'])) || 'scientific';
                stuBranchWrap.innerHTML = `
                    <div style="font-size:0.82rem; font-weight:700; margin-bottom:6px; color:var(--primary-text);">لقی ئامادەیی (بۆ پۆلا ١٠-١٢):</div>
                    <div style="display:flex; gap:10px; flex-wrap:wrap;">
                        <label style="display:inline-flex; align-items:center; gap:6px; font-size:0.82rem; cursor:pointer;">
                            <input type="radio" name="ap-stu-hs-branch" value="scientific" ${branchVal === 'scientific' ? 'checked' : ''}>
                            <span>زانستی (Scientific)</span>
                        </label>
                        <label style="display:inline-flex; align-items:center; gap:6px; font-size:0.82rem; cursor:pointer;">
                            <input type="radio" name="ap-stu-hs-branch" value="literary" ${branchVal === 'literary' ? 'checked' : ''}>
                            <span>وێژەیی (Literary)</span>
                        </label>
                    </div>
                `;
            } else {
                stuBranchWrap.style.display = 'none';
                stuBranchWrap.innerHTML = '';
            }
        }
    }

    function openStudentEditModal(student) {
        if (!stuModal || !student) return;
        const s = (student.settings && typeof student.settings === 'object') ? student.settings : {};
        const stuIdEl = document.getElementById('ap-stu-id');
        const stuUnameEl = document.getElementById('ap-stu-username-val');
        const stuUnameBadge = document.getElementById('ap-stu-username-badge');
        const stuErrEl = document.getElementById('ap-stu-err');

        if (stuIdEl) stuIdEl.value = String(student.id || '');
        if (stuUnameEl) stuUnameEl.value = student.username || '';
        if (stuUnameBadge) stuUnameBadge.textContent = `@${student.username || 'student'}`;
        if (stuErrEl) stuErrEl.style.display = 'none';

        const stuDefaultAvatar = (window.AvatarPresets && typeof window.AvatarPresets.getDefaultAvatar === 'function')
            ? window.AvatarPresets.getDefaultAvatar('student')
            : DEFAULT_AVATAR_PLACEHOLDER;
        const avatarRaw = s.avatar || student.avatar || '';
        const avatarSafe = sanitizeApUrl(avatarRaw) || stuDefaultAvatar;
        if (stuAvatarPreview) stuAvatarPreview.src = avatarSafe;
        if (stuAvatarUrl) stuAvatarUrl.value = avatarRaw;
        if (stuAvatarPresetsBox) stuAvatarPresetsBox.style.display = 'none';

        document.getElementById('ap-stu-name').value = student.full_name || student.name || student.username || '';
        const langSel = document.getElementById('ap-stu-lang');
        if (langSel) {
            if (typeof window.renderLanguageSelectOptions === 'function') {
                langSel.innerHTML = window.renderLanguageSelectOptions(normLang(student.dialect || student.lang || s.lang, 'ku_ba'), true);
            }
            langSel.value = normLang(student.dialect || student.lang || s.lang, 'ku_ba');
        }
        document.getElementById('ap-stu-status').value = student.status || 'approved';
        document.getElementById('ap-stu-phone').value = s.phone || student.phone || '';
        document.getElementById('ap-stu-email').value = s.email || student.email || '';
        document.getElementById('ap-stu-bio').value = s.bio || student.bio || '';
        document.getElementById('ap-stu-can-post-images').checked = Boolean(s.canPostImages || student.canPostImages);

        const selGrades = Array.isArray(s.grades) ? s.grades.map(String)
            : (Array.isArray(student.grades) ? student.grades.map(String) : []);
        const activeLang = getActiveAppLang();
        if (stuGradesBox) {
            stuGradesBox.innerHTML = (gradesConfig || []).map(g => {
                const gLabel = (dataStore && typeof dataStore.getLocalizedGradeName === 'function')
                    ? dataStore.getLocalizedGradeName(g.id, activeLang)
                    : g.name;
                return `
                    <label style="display:flex; align-items:center; gap:6px; font-size:0.82rem; padding:4px 7px; border-radius:7px; border:1px solid var(--border-color); cursor:pointer;">
                        <input type="checkbox" class="ap-stu-grade-cb" value="${escapeApHtml(g.id)}" ${selGrades.includes(String(g.id)) ? 'checked' : ''}>
                        <span>${escapeApHtml(gLabel)}</span>
                    </label>
                `;
            }).join('');

            const gradeBranches = (s.gradeBranches && typeof s.gradeBranches === 'object') ? s.gradeBranches : {};
            const highBranch = s.highSchoolBranch || student.highSchoolBranch || '';
            stuGradesBox.querySelectorAll('.ap-stu-grade-cb').forEach(cb => {
                cb.addEventListener('change', () => updateStudentGradeDependentSections(gradeBranches, highBranch));
            });
            updateStudentGradeDependentSections(gradeBranches, highBranch);
        }

        if (stuUniSel) {
            const insts = window.UNIVERSITY_INSTITUTIONS || [];
            const selUni = s.selectedUniversityId || student.selectedUniversityId || '';
            stuUniSel.innerHTML = `<option value="">-- زانکۆ / پەیمانگا --</option>` + insts.map(u =>
                `<option value="${escapeApHtml(u.id)}">${escapeApHtml(u.nameKu || u.name || u.id)}</option>`
            ).join('');
            stuUniSel.value = selUni;
            populateStudentDeptOptions(
                selUni,
                s.selectedDepartmentId || student.selectedDepartmentId || '',
                s.selectedStage || student.selectedStage || ''
            );
        }

        stuModal.style.display = 'flex';
    }

    if (stuForm) {
        stuForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const stuId = document.getElementById('ap-stu-id').value.trim();
            const stuUsername = document.getElementById('ap-stu-username-val').value.trim();
            const saveBtn = document.getElementById('ap-stu-save-btn');
            const errEl = document.getElementById('ap-stu-err');
            const name = document.getElementById('ap-stu-name').value.trim();
            const lang = normLang(document.getElementById('ap-stu-lang').value, 'ku_ba');
            const status = document.getElementById('ap-stu-status').value || 'approved';
            const phone = document.getElementById('ap-stu-phone').value.trim();
            const email = document.getElementById('ap-stu-email').value.trim();
            const bio = document.getElementById('ap-stu-bio').value.trim();
            const avatarVal = sanitizeApUrl(stuAvatarUrl ? stuAvatarUrl.value : '');
            const canPostImages = Boolean(document.getElementById('ap-stu-can-post-images').checked);

            if (!name) {
                if (errEl) {
                    errEl.textContent = 'تکایە ناڤێ قوتابی بنڤیسە.';
                    errEl.style.display = 'block';
                }
                return;
            }
            if (errEl) errEl.style.display = 'none';

            const grades = stuGradesBox
                ? Array.from(stuGradesBox.querySelectorAll('.ap-stu-grade-cb:checked')).map(cb => String(cb.value))
                : [];
            const hsRadio = stuBranchWrap ? stuBranchWrap.querySelector('input[name="ap-stu-hs-branch"]:checked') : null;
            const highSchoolBranch = hsRadio ? hsRadio.value : '';
            const gradeBranches = {};
            if (highSchoolBranch) {
                grades.filter(g => g === '10' || g === '11' || g === '12').forEach(g => {
                    gradeBranches[g] = highSchoolBranch;
                });
            }
            const selectedUniversityId = grades.includes('univ') && stuUniSel ? stuUniSel.value : '';
            const selectedDepartmentId = grades.includes('univ') && stuDeptSel ? stuDeptSel.value : '';
            const selectedStage = grades.includes('univ') && stuStageSel ? stuStageSel.value : '';

            const existing = cfUsersCache.find(u => String(u.id) === String(stuId)) || {};
            const prevSettings = (existing.settings && typeof existing.settings === 'object') ? existing.settings : {};
            const nextSettings = Object.assign({}, prevSettings, {
                avatar: avatarVal || prevSettings.avatar || '',
                phone,
                email,
                bio,
                lang,
                grades,
                highSchoolBranch,
                gradeBranches,
                selectedUniversityId,
                selectedDepartmentId,
                selectedStage,
                canPostImages
            });

            if (saveBtn) saveBtn.disabled = true;
            try {
                await updateCfAccountViaAdmin({
                    id: stuId,
                    username: stuUsername,
                    role: 'student',
                    name,
                    status,
                    lang,
                    grades,
                    settings: nextSettings
                });

                if (stuUsername) {
                    await fetch('/api/community-posts/permissions', {
                        method: 'POST',
                        headers: Object.assign({ 'Accept': 'application/json' }, getAuthHeaders(true)),
                        body: JSON.stringify({
                            action: canPostImages ? 'grant' : 'revoke',
                            username: stuUsername,
                            user_id: stuId,
                            singleOnly: false,
                            isAdmin: true
                        })
                    }).catch(() => {});
                }

                closeStudentEditModal();
                showStudentsStatus(`پرۆفایلێ قوتابی (${name}) ب سەرکەفتی هاتە نوێکرن ✅`);
                await loadCfUsers(true);
            } catch (err) {
                if (errEl) {
                    errEl.textContent = err.message || 'هەڵەیەک چێبوو د پاشەکەوتکرنێ دا.';
                    errEl.style.display = 'block';
                }
            } finally {
                if (saveBtn) saveBtn.disabled = false;
            }
        });
    }

    function formatStudentGradesSummary(u) {
        const s = (u && u.settings && typeof u.settings === 'object') ? u.settings : {};
        const grades = Array.isArray(s.grades) ? s.grades : (Array.isArray(u && u.grades) ? u.grades : []);
        const activeLang = getActiveAppLang();
        const chips = grades.map(gid => {
            const lbl = (dataStore && typeof dataStore.getLocalizedGradeName === 'function')
                ? dataStore.getLocalizedGradeName(String(gid), activeLang)
                : String(gid);
            return `<span style="background:rgba(22,163,74,0.1); color:#15803d; padding:2px 8px; border-radius:8px; font-size:0.74rem; font-weight:700;">${escapeApHtml(lbl)}</span>`;
        });
        const deptId = s.selectedDepartmentId || u.selectedDepartmentId || '';
        const stage = s.selectedStage || u.selectedStage || '';
        if (deptId) {
            const allDepts = (typeof dataStore.getUniversityDepartments === 'function') ? dataStore.getUniversityDepartments() : (window.UNIVERSITY_DEPARTMENTS || []);
            const dept = allDepts.find(d => String(d.id) === String(deptId));
            const deptName = (dept && (dept.nameKu || dept.name)) || deptId;
            chips.push(`<span style="background:rgba(124,58,237,0.1); color:#6d28d9; padding:2px 8px; border-radius:8px; font-size:0.74rem; font-weight:700;"><i class="fas fa-university"></i> ${escapeApHtml(deptName)}${stage ? ` (م.${escapeApHtml(stage)})` : ''}</span>`);
        }
        return chips.length
            ? `<div style="display:flex; flex-wrap:wrap; gap:5px; margin-top:6px;">${chips.join('')}</div>`
            : `<div style="font-size:0.78rem; color:var(--secondary-text); margin-top:4px;">هێشتا پۆل نەهاتینە دیارکرن</div>`;
    }

    function renderUserAccounts() {
        if (!userListUl) return;
        const students = cfUsersCache.filter(u => u && u.role === 'student');
        const filtered = students.filter(u => {
            const st = String(u.status || 'approved').toLowerCase();
            if (currentStudentFilter === 'approved' && st !== 'approved') return false;
            if (currentStudentFilter === 'pending' && st !== 'pending') return false;
            if (studentSearchQuery) {
                const hay = `${u.full_name || u.name || ''} ${u.username || ''} ${(u.settings && u.settings.phone) || u.phone || ''}`.toLowerCase();
                if (!hay.includes(studentSearchQuery)) return false;
            }
            return true;
        });

        if (filtered.length === 0) {
            lastRenderedStudentIds = [];
            selectedStudentIds.clear();
            updateStudentsBulkBar();
            userListUl.innerHTML = `
                <div style="grid-column:1 / -1; text-align:center; padding:38px; background:var(--surface-color); border-radius:14px; border:1px solid var(--border-color); color:var(--secondary-text);">
                    <i class="fas fa-user-graduate fa-2x" style="opacity:0.45; margin-bottom:10px;"></i>
                    <div style="font-weight:700;">هیچ قوتابییەک نەهاتە دیتن.</div>
                </div>
            `;
            return;
        }

        lastRenderedStudentIds = filtered.map(u => String(u.id));
        const validStudentSet = new Set(lastRenderedStudentIds);
        Array.from(selectedStudentIds).forEach(id => {
            if (!validStudentSet.has(id)) selectedStudentIds.delete(id);
        });
        updateStudentsBulkBar();

        const stuDefaultAvatar = (window.AvatarPresets && typeof window.AvatarPresets.getDefaultAvatar === 'function')
            ? window.AvatarPresets.getDefaultAvatar('student')
            : DEFAULT_AVATAR_PLACEHOLDER;

        userListUl.innerHTML = filtered.map(u => {
            const s = (u.settings && typeof u.settings === 'object') ? u.settings : {};
            const st = String(u.status || 'approved').toLowerCase();
            const isApproved = st === 'approved';
            const isPending = st === 'pending';
            const isSelected = selectedStudentIds.has(String(u.id));
            const avatarSrc = sanitizeApUrl(s.avatar || u.avatar) || stuDefaultAvatar;
            const fullName = u.full_name || u.name || u.username || 'قوتابی';
            const langLabel = getLangBadgeText(normLang(u.dialect || u.lang || s.lang || 'ku_ba', 'ku_ba'));
            const canPostImg = Boolean(s.canPostImages || u.canPostImages);

            return `
                <div class="ap-account-card ${isSelected ? 'ap-card-selected' : ''}" style="${isPending ? 'border-color:#f59e0b; background:rgba(245,158,11,0.04);' : ''}">
                    <div style="display:flex; align-items:flex-start; gap:12px;">
                        <input type="checkbox" class="ap-bulk-checkbox ap-student-select-cb" data-id="${escapeApHtml(u.id)}" ${isSelected ? 'checked' : ''} aria-label="${escapeApHtml(fullName)}" style="margin-top:4px;">
                        <img class="ap-teacher-card-avatar" src="${escapeApHtml(avatarSrc)}" alt="${escapeApHtml(fullName)}" style="width:52px; height:52px; border-radius:14px;">
                        <div style="flex:1; min-width:0;">
                            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                                <strong style="font-size:1rem;">${escapeApHtml(fullName)}</strong>
                                <span style="font-size:0.72rem; padding:2px 8px; border-radius:10px; font-weight:700; background:${isApproved ? 'rgba(22,163,74,0.12)' : (isPending ? 'rgba(245,158,11,0.15)' : 'rgba(220,38,38,0.12)')}; color:${isApproved ? '#15803d' : (isPending ? '#b45309' : '#dc2626')};">
                                    ${isApproved ? '✅ چالاک' : (isPending ? '⏳ ل چاڤەڕێیێ' : '❌ ڕاگرتی')}
                                </span>
                                <span style="font-size:0.72rem; padding:2px 7px; border-radius:8px; background:rgba(14,165,233,0.12); color:#0369a1; font-weight:700;">${escapeApHtml(langLabel)}</span>
                            </div>
                            <div style="font-size:0.8rem; color:var(--secondary-text); display:flex; gap:10px; flex-wrap:wrap; margin-top:3px;">
                                <span dir="ltr">@${escapeApHtml(u.username || '')}</span>
                                ${(s.phone || u.phone) ? `<span dir="ltr"><i class="fas fa-phone"></i> ${escapeApHtml(s.phone || u.phone)}</span>` : ''}
                                ${canPostImg ? `<span style="color:#c2410c; font-weight:700;"><i class="fas fa-image"></i> وێنە</span>` : ''}
                            </div>
                            ${formatStudentGradesSummary(u)}
                        </div>
                    </div>
                    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; padding-top:8px; border-top:1px dashed var(--border-color);">
                        <div style="display:flex; gap:6px; flex-wrap:wrap;">
                            <button type="button" class="btn-save ap-stu-edit-btn" data-id="${escapeApHtml(u.id)}" style="padding:5px 11px; font-size:0.79rem; background:#16a34a; border-color:#16a34a;">
                                <i class="fas fa-user-edit"></i> تەعدیلکرنا پرۆفایلی
                            </button>
                            ${!isApproved ? `
                                <button type="button" class="btn-approve-action ap-stu-approve-btn" data-id="${escapeApHtml(u.id)}" style="padding:5px 10px; font-size:0.79rem;">
                                    <i class="fas fa-check"></i> پەسەندکرن
                                </button>
                            ` : `
                                <button type="button" class="btn-cancel ap-stu-suspend-btn" data-id="${escapeApHtml(u.id)}" style="padding:5px 10px; font-size:0.79rem; color:#d97706;">
                                    <i class="fas fa-pause"></i> ڕاگرتن
                                </button>
                            `}
                        </div>
                        <button type="button" class="btn-cancel ap-stu-delete-btn" data-id="${escapeApHtml(u.id)}" style="padding:5px 10px; font-size:0.79rem; color:#dc2626; border-color:rgba(220,38,38,0.3);">
                            <i class="fas fa-trash-alt"></i>
                        </button>
                    </div>
                </div>
            `;
        }).join('');

        userListUl.querySelectorAll('.ap-student-select-cb').forEach(cb => {
            cb.addEventListener('change', () => {
                const sid = String(cb.getAttribute('data-id') || '');
                if (!sid) return;
                if (cb.checked) selectedStudentIds.add(sid);
                else selectedStudentIds.delete(sid);
                const card = cb.closest('.ap-account-card');
                if (card) card.classList.toggle('ap-card-selected', cb.checked);
                updateStudentsBulkBar();
            });
        });

        userListUl.querySelectorAll('.ap-stu-edit-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const u = cfUsersCache.find(x => String(x.id) === String(btn.getAttribute('data-id')));
                if (u) openStudentEditModal(u);
            });
        });

        userListUl.querySelectorAll('.ap-stu-approve-btn').forEach(btn => {
            btn.addEventListener('click', async () => {
                const u = cfUsersCache.find(x => String(x.id) === String(btn.getAttribute('data-id')));
                if (!u) return;
                try {
                    await updateCfAccountViaAdmin({ id: u.id, username: u.username, role: 'student', name: u.full_name || u.name, status: 'approved', lang: u.dialect || u.lang, settings: u.settings || {} });
                    showStudentsStatus(`قوتابی (${u.full_name || u.username}) هاتە چالاککرن ✅`);
                    await loadCfUsers(true);
                } catch (e) {
                    showStudentsStatus(e.message || 'هەڵە', 'error');
                }
            });
        });

        userListUl.querySelectorAll('.ap-stu-suspend-btn').forEach(btn => {
            btn.addEventListener('click', async () => {
                const u = cfUsersCache.find(x => String(x.id) === String(btn.getAttribute('data-id')));
                if (!u) return;
                try {
                    await updateCfAccountViaAdmin({ id: u.id, username: u.username, role: 'student', name: u.full_name || u.name, status: 'rejected', lang: u.dialect || u.lang, settings: u.settings || {} });
                    showStudentsStatus(`هەژمارێ (${u.full_name || u.username}) هاتە ڕاگرتن.`);
                    await loadCfUsers(true);
                } catch (e) {
                    showStudentsStatus(e.message || 'هەڵە', 'error');
                }
            });
        });

        userListUl.querySelectorAll('.ap-stu-delete-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const u = cfUsersCache.find(x => String(x.id) === String(btn.getAttribute('data-id')));
                if (!u) return;
                openApConfirm(`ئایا پشتڕاستی کو دەتەوێت هەژمارێ قوتابی (@${u.username}) ژێ ببەی؟`, async () => {
                    try {
                        await deleteAccountEverywhere({
                            cfUserId: String(u.id || ''),
                            username: String(u.username || ''),
                            role: 'student'
                        });
                        selectedStudentIds.delete(String(u.id));
                        showStudentsStatus(`هەژمارێ (@${u.username}) هاتە ژێبرن ✅`);
                        await loadCfUsers(true);
                    } catch (err) {
                        showStudentsStatus(err.message || 'نەشیا هەژماری ژێ ببەتن.', 'error');
                    }
                });
            });
        });
    }

    // ==========================================
    // 3B. DEDICATED ACCOUNTS & CREDENTIALS (TEACHERS vs STUDENTS SEPARATED)
    // ==========================================
    const credTabTeacher = document.getElementById('ap-cred-tab-teacher');
    const credTabStudent = document.getElementById('ap-cred-tab-student');
    const credTeacherCountEl = document.getElementById('ap-cred-teacher-count');
    const credStudentCountEl = document.getElementById('ap-cred-student-count');
    const credSearchInput = document.getElementById('ap-cred-search');
    const credRefreshBtn = document.getElementById('ap-cred-refresh-btn');
    const credStatusMsg = document.getElementById('ap-cred-status-msg');
    const credListEl = document.getElementById('ap-cred-list');

    const credModal = document.getElementById('ap-cred-edit-modal');
    const credForm = document.getElementById('ap-cred-edit-form');
    const credCloseBtn = document.getElementById('ap-cred-close-btn');
    const credCancelBtn = document.getElementById('ap-cred-cancel-btn');
    const credToggleSavedBtn = document.getElementById('ap-cred-toggle-saved');
    const credToggleNewBtn = document.getElementById('ap-cred-toggle-new');

    let credRoleFilter = 'teacher'; // 'teacher' | 'student'
    let credSearchQuery = '';
    let activeCredEntry = null;

    function showCredStatus(msg, type = 'success') {
        if (!credStatusMsg) return;
        credStatusMsg.textContent = msg;
        credStatusMsg.style.display = 'block';
        credStatusMsg.style.background = type === 'success' ? 'rgba(124,58,237,0.12)' : 'rgba(220,38,38,0.14)';
        credStatusMsg.style.color = type === 'success' ? '#6d28d9' : '#b91c1c';
        credStatusMsg.style.border = `1px solid ${type === 'success' ? '#8b5cf6' : '#ef4444'}`;
        setTimeout(() => { if (credStatusMsg) credStatusMsg.style.display = 'none'; }, 5500);
    }

    function wirePassEyeToggle(btn, inputId) {
        if (!btn) return;
        btn.addEventListener('click', () => {
            const inp = document.getElementById(inputId);
            if (!inp) return;
            const nextType = inp.type === 'password' ? 'text' : 'password';
            inp.type = nextType;
            const icon = btn.querySelector('i');
            if (icon) {
                icon.className = nextType === 'text' ? 'fas fa-eye-slash' : 'fas fa-eye';
            }
        });
    }
    wirePassEyeToggle(credToggleSavedBtn, 'ap-cred-saved-pass');
    wirePassEyeToggle(credToggleNewBtn, 'ap-cred-new-pass');

    function closeCredentialsModal() {
        if (credModal) credModal.style.display = 'none';
        activeCredEntry = null;
    }
    if (credCloseBtn) credCloseBtn.addEventListener('click', closeCredentialsModal);
    if (credCancelBtn) credCancelBtn.addEventListener('click', closeCredentialsModal);
    if (credModal) credModal.addEventListener('click', (e) => { if (e.target === credModal) closeCredentialsModal(); });

    if (credTabTeacher) {
        credTabTeacher.addEventListener('click', () => {
            credRoleFilter = 'teacher';
            renderAccountsCredentials();
        });
    }
    if (credTabStudent) {
        credTabStudent.addEventListener('click', () => {
            credRoleFilter = 'student';
            renderAccountsCredentials();
        });
    }
    if (credSearchInput) {
        credSearchInput.addEventListener('input', () => {
            credSearchQuery = credSearchInput.value.trim().toLowerCase();
            renderAccountsCredentials();
        });
    }
    if (credRefreshBtn) {
        credRefreshBtn.addEventListener('click', async () => {
            credRefreshBtn.disabled = true;
            try {
                await loadCfUsers(true);
                showCredStatus('داتایێن هەژماران هاتنە نوێکرن ✅');
            } finally {
                credRefreshBtn.disabled = false;
            }
        });
    }

    function getSeparatedCredentialLists() {
        const cfTeachers = cfUsersCache.filter(u => u && u.role === 'teacher');
        const cfStudents = cfUsersCache.filter(u => u && u.role === 'student');
        const localTeachers = (dataStore && typeof dataStore.getAllTeachers === 'function')
            ? dataStore.getAllTeachers()
            : [];

        const teacherEntries = [];
        const seenKeys = new Set();

        cfTeachers.forEach(u => {
            const s = (u.settings && typeof u.settings === 'object') ? u.settings : {};
            const uid = String(u.id || '');
            const uname = String(u.username || '').trim();
            const localMatch = localTeachers.find(t =>
                (uid && String(t.cfUserId || t.id) === uid) ||
                (uname && String(t.username || '').trim().toLowerCase() === uname.toLowerCase())
            );
            if (uid) seenKeys.add(`id:${uid}`);
            if (uname) seenKeys.add(`u:${uname.toLowerCase()}`);
            if (localMatch && localMatch.id) seenKeys.add(`tid:${localMatch.id}`);

            teacherEntries.push({
                entryKey: `cf:${uid || uname}`,
                cfUserId: uid,
                localTeacherId: localMatch ? String(localMatch.id) : '',
                role: 'teacher',
                fullName: u.full_name || u.name || (localMatch && localMatch.name) || uname || 'مامۆستا',
                username: uname,
                savedPassword: u.adminSavedPassword || s.adminSavedPassword || '',
                avatar: s.avatar || u.avatar || (localMatch && localMatch.avatar) || DEFAULT_AVATAR_PLACEHOLDER,
                status: u.status || (localMatch && localMatch.status) || 'approved',
                subject: u.subject || (localMatch && localMatch.subject) || '',
                lang: normLang(u.dialect || u.lang || s.lang || (localMatch && localMatch.lang) || 'ku_ba', 'ku_ba'),
                settings: s
            });
        });

        localTeachers.forEach(t => {
            if (!t || (!t.username && !t.cfUserId)) return;
            const cid = String(t.cfUserId || '');
            const uname = String(t.username || '').trim();
            if ((cid && seenKeys.has(`id:${cid}`)) || (uname && seenKeys.has(`u:${uname.toLowerCase()}`)) || seenKeys.has(`tid:${t.id}`)) {
                return;
            }
            teacherEntries.push({
                entryKey: `loc:${t.id}`,
                cfUserId: cid,
                localTeacherId: String(t.id),
                role: 'teacher',
                fullName: t.name || uname || 'مامۆستا',
                username: uname,
                savedPassword: '',
                avatar: t.avatar || DEFAULT_AVATAR_PLACEHOLDER,
                status: t.status || 'approved',
                subject: t.subject || '',
                lang: normLang(t.lang || 'ku_ba', 'ku_ba'),
                settings: {}
            });
        });

        const stuDefaultAvatar = (window.AvatarPresets && typeof window.AvatarPresets.getDefaultAvatar === 'function')
            ? window.AvatarPresets.getDefaultAvatar('student')
            : DEFAULT_AVATAR_PLACEHOLDER;

        const studentEntries = cfStudents.map(u => {
            const s = (u.settings && typeof u.settings === 'object') ? u.settings : {};
            return {
                entryKey: `cf:${u.id || u.username}`,
                cfUserId: String(u.id || ''),
                localTeacherId: '',
                role: 'student',
                fullName: u.full_name || u.name || u.username || 'قوتابی',
                username: String(u.username || '').trim(),
                savedPassword: u.adminSavedPassword || s.adminSavedPassword || '',
                avatar: s.avatar || u.avatar || stuDefaultAvatar,
                status: u.status || 'approved',
                subject: '',
                lang: normLang(u.dialect || u.lang || s.lang || 'ku_ba', 'ku_ba'),
                settings: s
            };
        });

        return { teacherEntries, studentEntries };
    }

    function openCredentialsModal(entry) {
        if (!credModal || !entry) return;
        activeCredEntry = entry;
        const avatarEl = document.getElementById('ap-cred-avatar');
        const fullEl = document.getElementById('ap-cred-fullname');
        const badgeEl = document.getElementById('ap-cred-role-badge');
        const uidEl = document.getElementById('ap-cred-user-id');
        const roleEl = document.getElementById('ap-cred-role-val');
        const unameEl = document.getElementById('ap-cred-username');
        const savedPassEl = document.getElementById('ap-cred-saved-pass');
        const noteEl = document.getElementById('ap-cred-pass-note');
        const newPassEl = document.getElementById('ap-cred-new-pass');
        const errEl = document.getElementById('ap-cred-modal-err');

        if (uidEl) uidEl.value = entry.cfUserId || entry.localTeacherId || '';
        if (roleEl) roleEl.value = entry.role;
        if (avatarEl) avatarEl.src = sanitizeApUrl(entry.avatar) || DEFAULT_AVATAR_PLACEHOLDER;
        if (fullEl) fullEl.textContent = entry.fullName;
        if (badgeEl) {
            const roleTxt = entry.role === 'teacher' ? 'مامۆستا' : 'قوتابی';
            badgeEl.textContent = `${roleTxt}${entry.subject ? ' • ' + entry.subject : ''} • ${entry.status === 'approved' ? 'چالاک ✅' : entry.status}`;
        }
        if (unameEl) unameEl.value = entry.username || '';
        if (savedPassEl) {
            savedPassEl.value = entry.savedPassword || '';
            savedPassEl.type = 'password';
        }
        if (credToggleSavedBtn) {
            const ic = credToggleSavedBtn.querySelector('i');
            if (ic) ic.className = 'fas fa-eye';
        }
        if (newPassEl) {
            newPassEl.value = '';
            newPassEl.type = 'password';
        }
        if (credToggleNewBtn) {
            const ic = credToggleNewBtn.querySelector('i');
            if (ic) ic.className = 'fas fa-eye';
        }
        if (noteEl) {
            if (entry.savedPassword) {
                noteEl.textContent = 'بۆ بینینا پاسوۆردێ نوکە کلیک لسەر ئایکۆنێ چاڤی بکە.';
                noteEl.style.color = '#15803d';
            } else {
                noteEl.textContent = 'ئەڤ هەژمارە بەری نوکە هاتییە چێکرن (پاسوۆرد ب تنێ وەک Hash هەڵگرتییە). ل خوارێ پاسوۆردەکێ نوو بنڤیسە دا بهێتە گوهۆڕین و هەڵگرتن.';
                noteEl.style.color = 'var(--secondary-text)';
            }
        }
        if (errEl) errEl.style.display = 'none';
        credModal.style.display = 'flex';
    }

    if (credForm) {
        credForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!activeCredEntry) return;
            const errEl = document.getElementById('ap-cred-modal-err');
            const saveBtn = document.getElementById('ap-cred-save-btn');
            const nextUsername = (document.getElementById('ap-cred-username')?.value || '').trim();
            const newPassword = (document.getElementById('ap-cred-new-pass')?.value || '').trim();
            const oldUsername = activeCredEntry.username || '';
            const usernameChanged = nextUsername.toLowerCase() !== oldUsername.toLowerCase();

            if (!nextUsername || nextUsername.length < 3 || /\s/.test(nextUsername)) {
                if (errEl) {
                    errEl.textContent = 'تکایە یوزەرنەیمەکێ دروست بنڤیسە (کێمتر نەبیت ژ ٣ پیتان و بێ بۆشایی).';
                    errEl.style.display = 'block';
                }
                return;
            }
            if (newPassword && newPassword.length < 4) {
                if (errEl) {
                    errEl.textContent = 'پاسوۆردێ نوو دڤێت کێمتر نەبیت ژ ٤ پیت/ژمارەیان.';
                    errEl.style.display = 'block';
                }
                return;
            }
            if (!usernameChanged && !newPassword) {
                if (errEl) {
                    errEl.textContent = 'هیچ گوهۆڕینەک د یوزەرنەیم یان پاسوۆردی دا نەهاتییە کرن.';
                    errEl.style.display = 'block';
                }
                return;
            }
            if (!activeCredEntry.cfUserId) {
                if (errEl) {
                    errEl.textContent = 'ئەڤ هەژمارە هێشتا د سێرڤەری (Cloudflare) دا نەهاتییە تۆمارکرن؛ یوزەرنەیم د ناوخۆ دا هاتە نویکرن.';
                    errEl.style.display = 'block';
                }
                if (activeCredEntry.localTeacherId && dataStore) {
                    const lt = dataStore.getTeacherById(activeCredEntry.localTeacherId);
                    if (lt) dataStore.saveTeacher(Object.assign({}, lt, { username: nextUsername }));
                }
                await loadCfUsers(true);
                return;
            }

            if (errEl) errEl.style.display = 'none';
            if (saveBtn) saveBtn.disabled = true;

            try {
                const prevSettings = (activeCredEntry.settings && typeof activeCredEntry.settings === 'object') ? activeCredEntry.settings : {};
                const nextSettings = Object.assign({}, prevSettings);
                if (newPassword) nextSettings.adminSavedPassword = newPassword;

                await updateCfAccountViaAdmin({
                    id: activeCredEntry.cfUserId,
                    username: nextUsername,
                    oldUsername,
                    usernameChanged,
                    newPassword: newPassword || undefined,
                    role: activeCredEntry.role,
                    name: activeCredEntry.fullName,
                    status: activeCredEntry.status,
                    subject: activeCredEntry.subject,
                    lang: activeCredEntry.lang,
                    settings: nextSettings
                });

                if (activeCredEntry.role === 'teacher' && activeCredEntry.localTeacherId && dataStore) {
                    const lt = dataStore.getTeacherById(activeCredEntry.localTeacherId);
                    if (lt) {
                        dataStore.saveTeacher(Object.assign({}, lt, { username: nextUsername }));
                    }
                }

                const updatedName = activeCredEntry.fullName;
                closeCredentialsModal();
                showCredStatus(`یوزەرنەیم و پاسوۆردێ (${updatedName}) ب سەرکەفتی هاتنە گوهۆڕین ✅`);
                await loadCfUsers(true);
            } catch (err) {
                if (errEl) {
                    errEl.textContent = err.message || 'نەشیا یوزەر یان پاسوۆردی بگوھۆڕیت.';
                    errEl.style.display = 'block';
                }
            } finally {
                if (saveBtn) saveBtn.disabled = false;
            }
        });
    }

    function renderAccountsCredentials() {
        const { teacherEntries, studentEntries } = getSeparatedCredentialLists();
        if (credTeacherCountEl) credTeacherCountEl.textContent = teacherEntries.length;
        if (credStudentCountEl) credStudentCountEl.textContent = studentEntries.length;
        if (typeof renderTeachersAccountsSubView === 'function') renderTeachersAccountsSubView();

        if (credTabTeacher) credTabTeacher.classList.toggle('active', credRoleFilter === 'teacher');
        if (credTabStudent) credTabStudent.classList.toggle('active', credRoleFilter === 'student');

        if (!credListEl) return;
        const sourceList = credRoleFilter === 'teacher' ? teacherEntries : studentEntries;
        const filtered = sourceList.filter(item => {
            if (!credSearchQuery) return true;
            const hay = `${item.fullName} ${item.username} ${item.subject}`.toLowerCase();
            return hay.includes(credSearchQuery);
        });

        if (filtered.length === 0) {
            credListEl.innerHTML = `
                <div style="grid-column:1 / -1; text-align:center; padding:38px; background:var(--surface-color); border-radius:14px; border:1px solid var(--border-color); color:var(--secondary-text);">
                    <i class="fas fa-key fa-2x" style="opacity:0.45; margin-bottom:10px;"></i>
                    <div style="font-weight:700;">هیچ هەژمارەک د ڤی بەشی دا نەهاتە دیتن.</div>
                </div>
            `;
            return;
        }

        credListEl.innerHTML = filtered.map(entry => {
            const avatarSrc = sanitizeApUrl(entry.avatar) || DEFAULT_AVATAR_PLACEHOLDER;
            const hasSavedPass = Boolean(entry.savedPassword);
            const isTeacher = entry.role === 'teacher';
            const roleColor = isTeacher ? '#2563eb' : '#16a34a';
            const roleLabel = isTeacher ? 'مامۆستا' : 'قوتابی';

            return `
                <div class="ap-account-card ap-cred-click-card" data-entry-key="${escapeApHtml(entry.entryKey)}" role="button" tabindex="0">
                    <div style="display:flex; align-items:center; gap:12px;">
                        <img class="ap-teacher-card-avatar" src="${escapeApHtml(avatarSrc)}" alt="${escapeApHtml(entry.fullName)}" style="width:48px; height:48px; border-radius:13px;">
                        <div style="flex:1; min-width:0;">
                            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                                <strong style="font-size:0.98rem;">${escapeApHtml(entry.fullName)}</strong>
                                <span style="font-size:0.7rem; padding:2px 8px; border-radius:99px; font-weight:700; background:${isTeacher ? 'rgba(37,99,235,0.1)' : 'rgba(22,163,74,0.1)'}; color:${roleColor};">
                                    ${roleLabel}
                                </span>
                            </div>
                            ${entry.subject ? `<div style="font-size:0.78rem; color:var(--secondary-text); margin-top:2px;">${escapeApHtml(entry.subject)}</div>` : ''}
                        </div>
                        <i class="fas fa-chevron-left" style="opacity:0.45; font-size:0.85rem;"></i>
                    </div>
                    <div style="display:flex; flex-direction:column; gap:5px; padding:9px 11px; border-radius:10px; background:var(--background-color); border:1px solid var(--border-color); font-size:0.82rem;">
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                            <span style="color:var(--secondary-text);">یوزەرنەیم:</span>
                            <code dir="ltr" style="font-weight:800; color:var(--primary-text);">@${escapeApHtml(entry.username || '---')}</code>
                        </div>
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                            <span style="color:var(--secondary-text);">پاسوۆرد:</span>
                            <span dir="ltr" style="font-family:monospace; font-weight:700; color:${hasSavedPass ? '#7c3aed' : 'var(--secondary-text)'};">
                                ${hasSavedPass ? '••••••••  👁️' : 'نەهاتییە هەڵگرتن (بگوھۆڕە)'}
                            </span>
                        </div>
                    </div>
                    <div style="display:flex; justify-content:flex-end;">
                        <span style="font-size:0.78rem; font-weight:700; color:#7c3aed;">
                            <i class="fas fa-edit"></i> کلیک بکە بۆ بینین و گوهۆڕینێ
                        </span>
                    </div>
                </div>
            `;
        }).join('');

        credListEl.querySelectorAll('.ap-cred-click-card').forEach(card => {
            const key = card.getAttribute('data-entry-key');
            const openFn = () => {
                const match = filtered.find(x => x.entryKey === key);
                if (match) openCredentialsModal(match);
            };
            card.addEventListener('click', openFn);
            card.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openFn();
                }
            });
        });
    }

    // ==========================================
    // 4. CHAT SUPPORT
    // ==========================================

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
    const postsSearchInput = document.getElementById('ap-posts-search');
    const apConfirmModal = document.getElementById('ap-confirm-modal');
    const apConfirmText = document.getElementById('ap-confirm-text');
    const apConfirmOkBtn = document.getElementById('ap-confirm-ok-btn');
    const apConfirmCancelBtn = document.getElementById('ap-confirm-cancel-btn');

    let currentCommunityFilter = 'pending';
    let postsSearchQuery = '';
    let cachedCommunityPosts = [];
    let pendingConfirmCallback = null;

    if (postsSearchInput) {
        postsSearchInput.addEventListener('input', () => {
            postsSearchQuery = postsSearchInput.value.trim().toLowerCase();
            if (typeof renderFilteredCommunityPosts === 'function') renderFilteredCommunityPosts();
        });
    }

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

            cachedCommunityPosts = allPosts;
            renderFilteredCommunityPosts();
        } catch (err) {
            console.error(err);
            if (communityPostsList) {
                communityPostsList.innerHTML = `<div style="color:#dc3545; text-align:center; padding:25px;">${escapeApHtml(err.message)}</div>`;
            }
        }
    }

    function renderFilteredCommunityPosts() {
        if (!communityPostsList) return;
        const activeLang = getActiveAppLang();
        const statusFiltered = currentCommunityFilter === 'pending'
            ? cachedCommunityPosts.filter(p => p.status === 'pending')
            : cachedCommunityPosts;
        const filtered = statusFiltered.filter(p => {
            if (!postsSearchQuery) return true;
            const hay = `${p.title || ''} ${p.content || ''} ${p.author_name || ''} ${p.author_username || ''}`.toLowerCase();
            return hay.includes(postsSearchQuery);
        });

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
            const safeImgUrl = sanitizeApUrl(post.imageUrl);
            const safeLinkUrl = sanitizeApUrl(post.link);
            const statusBadge = isPending
                ? '<span style="background:#fef3c7; color:#b45309; padding:3px 10px; border-radius:999px; font-size:0.78rem; font-weight:bold;">⏳</span>'
                : isApproved
                    ? '<span style="background:#dcfce7; color:#15803d; padding:3px 10px; border-radius:999px; font-size:0.78rem; font-weight:bold;">✅</span>'
                    : '<span style="background:#fee2e2; color:#b91c1c; padding:3px 10px; border-radius:999px; font-size:0.78rem; font-weight:bold;">❌</span>';

            const commFlag = commAiFlagsMap.get(String(post.id));
            return `
                <div class="approval-card ${isApproved ? 'approved-border' : ''}" style="border-inline-start-color:${commFlag ? '#ea580c' : (isPending ? '#f59e0b' : isApproved ? '#28a745' : '#dc3545')};">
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
                        <h3 style="margin:0 0 8px; font-size:1.08rem;">${escapeApHtml(post.title)}</h3>
                        <p style="margin:0 0 10px; color:var(--primary-text); white-space:pre-line; line-height:1.7;">${escapeApHtml(post.content)}</p>
                        ${safeImgUrl ? `<img src="${escapeApHtml(safeImgUrl)}" alt="وێنێ پۆستی" style="max-width:340px; max-height:240px; border-radius:10px; border:1px solid var(--border-color); display:block; margin-top:8px;">` : ''}
                        ${safeLinkUrl ? `<div style="margin-top:8px; font-size:0.84rem;"><i class="fas fa-link"></i> <a href="${escapeApHtml(safeLinkUrl)}" target="_blank" rel="noopener noreferrer" style="color:var(--blue-accent);">${escapeApHtml(safeLinkUrl)}</a></div>` : ''}
                        <div style="margin-top:8px; font-size:0.8rem; color:var(--secondary-text);">
                            <i class="far fa-comments"></i> ${(post.comments || []).length} کۆمێنت
                        </div>
                    </div>
                    ${commFlag ? `
                        <div style="margin-bottom:12px; padding:9px 12px; border-radius:10px; border:1px solid rgba(234,88,12,0.45); background:rgba(234,88,12,0.1); color:#c2410c; font-size:0.83rem;">
                            <strong><i class="fas fa-robot"></i> ڕۆبۆتێ AI کێشە تێدا دیت (${escapeApHtml(commFlag.category)}):</strong> ${escapeApHtml(commFlag.reasonKu)}
                        </div>
                    ` : ''}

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

    const commAiFlagsMap = new Map();
    const commAiRobotBtn = document.getElementById('ap-comm-ai-robot-btn');
    const commAiRobotStatusEl = document.getElementById('ap-comm-ai-robot-status');
    let commAiRunning = false;

    async function runAiRobotForCommunityPosts() {
        if (commAiRunning) return;
        const pendingPosts = cachedCommunityPosts.filter(p => p && p.status === 'pending');
        if (pendingPosts.length === 0) {
            if (commAiRobotStatusEl) {
                commAiRobotStatusEl.style.display = 'block';
                commAiRobotStatusEl.style.background = 'rgba(16,185,129,0.12)';
                commAiRobotStatusEl.style.color = '#047857';
                commAiRobotStatusEl.textContent = 'چ پۆستێن چاڤەڕێ نینن بۆ پشکنینێ ✅';
            }
            return;
        }
        commAiRunning = true;
        if (commAiRobotBtn) commAiRobotBtn.disabled = true;
        let approvedCount = 0;
        let flaggedCount = 0;
        let errCount = 0;
        try {
            for (let i = 0; i < pendingPosts.length; i++) {
                const post = pendingPosts[i];
                if (commAiRobotStatusEl) {
                    commAiRobotStatusEl.style.display = 'block';
                    commAiRobotStatusEl.style.background = 'rgba(14,165,233,0.12)';
                    commAiRobotStatusEl.style.color = '#0369a1';
                    commAiRobotStatusEl.innerHTML = `<i class="fas fa-spinner fa-spin"></i> ڕۆبۆت یێ پۆستان دپشکنیت (${i + 1} / ${pendingPosts.length})...`;
                }
                try {
                    const verdict = await moderateSingleItemWithAiRobot({
                        type: 'post',
                        title: post.title || '',
                        content: post.content || '',
                        url: post.link || post.imageUrl || '',
                        lang: post.lang || 'ku_ba'
                    });
                    if (verdict.approved) {
                        await moderateCommunityPost(post.id, 'approved');
                        commAiFlagsMap.delete(String(post.id));
                        approvedCount++;
                    } else {
                        commAiFlagsMap.set(String(post.id), verdict);
                        flaggedCount++;
                    }
                } catch (e) {
                    errCount++;
                }
            }
        } finally {
            commAiRunning = false;
            if (commAiRobotBtn) commAiRobotBtn.disabled = false;
            if (commAiRobotStatusEl) {
                commAiRobotStatusEl.style.display = 'block';
                commAiRobotStatusEl.style.background = flaggedCount > 0 ? 'rgba(234,88,12,0.12)' : 'rgba(16,185,129,0.12)';
                commAiRobotStatusEl.style.color = flaggedCount > 0 ? '#c2410c' : '#047857';
                commAiRobotStatusEl.textContent = `🤖 پشکنینا پۆستان: ✅ ${approvedCount} وەرگرتن و بەلاڤکرن • ⚠️ ${flaggedCount} کێشە تێدا بوو و مانە بۆ ئەدمینی${errCount ? ` • ⏳ ${errCount} هەڵە` : ''}`;
            }
            renderFilteredCommunityPosts();
        }
    }

    if (commAiRobotBtn) {
        commAiRobotBtn.addEventListener('click', runAiRobotForCommunityPosts);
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
        let studioAiAttachments = [];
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
        const aiAttachBtn = document.getElementById('ap-studio-ai-attach-btn');
        const aiCameraBtn = document.getElementById('ap-studio-ai-camera-btn');
        const aiAttachmentsBar = document.getElementById('ap-studio-ai-attachments-bar');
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

        function getApStudioLangSelection() {
            if (!langSel) return '';
            const raw = String(langSel.value || '').trim().toLowerCase();
            if (!raw) return '';
            if (raw === 'all') return 'all';
            return normLang(raw, '');
        }

        if (window.MultiLangStudyStudio && langSel) {
            window.MultiLangStudyStudio.ensureAllOptionOnSelect(langSel, getActiveAppLang());
            window.addEventListener('languageChanged', () => {
                const prevVal = langSel.value;
                window.MultiLangStudyStudio.ensureAllOptionOnSelect(langSel, getActiveAppLang());
                if (prevVal) langSel.value = prevVal;
                if (apStudioCtrl) apStudioCtrl.render();
            });
        }

        function getApStudioAiHeaders() {
            const activeKey = typeof window.getUserApiKey === 'function' ? window.getUserApiKey() : (localStorage.getItem('user_gemini_api_key') || localStorage.getItem('custom_gemini_api_key') || '');
            const activeModel = typeof window.getUserGeminiModel === 'function' ? window.getUserGeminiModel() : (localStorage.getItem('custom_gemini_model') || 'gemini-2.5-flash');
            const headers = { 'Content-Type': 'application/json', 'x-gemini-model': activeModel };
            if (activeKey) headers['x-custom-key'] = activeKey;
            return { headers, model: activeModel };
        }

        if (publishBtn) publishBtn.style.display = 'none';

        const apStudioCtrl = window.MultiLangStudyStudio
            ? window.MultiLangStudyStudio.createController({
                instanceId: 'ap_studio',
                getMode: () => studioMode,
                containerEl: previewListEl,
                hideWrapperWhenEmpty: false,
                emptyHtml: `
                    <div style="text-align:center; padding:26px; color:var(--secondary-text); font-size:0.9rem;">
                        چ کارت یان پرسیار نەهاتینە ئامادەکرن. ب AI چێبکە، فایلێ کۆدێ ئەپلود بکە، یان ب دەستی زێدە بکە.
                    </div>
                `,
                getActiveUiLang: () => getActiveAppLang(),
                getScopeMeta: () => ({
                    grade: gradeSel.value || '12',
                    branch: (['10', '11', '12'].includes(String(gradeSel.value || '12')) && branchSel) ? (branchSel.value || '') : '',
                    departmentId: gradeSel.value === 'univ' && deptSel ? deptSel.value : '',
                    stage: gradeSel.value === 'univ' && stageSel ? stageSel.value : '',
                    subject: getResolvedStudioSubject(),
                    chapter: chapterInput ? chapterInput.value.trim() : ''
                }),
                getAiHeadersAndModel: getApStudioAiHeaders,
                onStatus: (msg, kind) => showStudioStatus(msg, kind),
                onCountChange: (activeCount, totalCount) => {
                    if (!previewTitleEl) return;
                    const modeLabel = studioMode === 'flashcards' ? 'فلاش کارت' : 'پرسیارێن هەلبژارتن';
                    previewTitleEl.textContent = `پێشبینین و دەستکاریکرن — ${modeLabel} (${totalCount || activeCount} دانە)`;
                },
                onPublish: (langBatches, excludedLangs) => {
                    const grade = gradeSel.value || '12';
                    const branch = (['10', '11', '12'].includes(String(grade)) && branchSel) ? (branchSel.value || '') : '';
                    if (['10', '11', '12'].includes(String(grade)) && !branch) {
                        showStudioStatus(apt('branchReqErr'), 'error');
                        if (branchSel) branchSel.focus();
                        return false;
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
                    const fallbackTeacher = (typeof dataStore.resolvePublishingTeacher === 'function')
                        ? dataStore.resolvePublishingTeacher(activeCf)
                        : {
                            id: (activeProfile && activeProfile.teacherId) || 't_hussein',
                            name: (activeProfile && activeProfile.name) || 'مامۆستا'
                        };

                    let totalSaved = 0;
                    const langSummary = [];
                    langBatches.forEach(({ lang, items }) => {
                        const matchedTeacher = teachers.find(t => normLang(t.lang || t.dialect, 'ku_ba') === lang && dataStore.matchesSubject(t.subject, subject, departmentId)) || fallbackTeacher;
                        if (studioMode === 'flashcards') {
                            const validCards = items.map(c => ({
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
                            if (validCards.length > 0) {
                                const saved = dataStore.saveFlashcardsBatch(validCards);
                                totalSaved += saved.length;
                                langSummary.push(`${lang} (${saved.length})`);
                            }
                        } else {
                            const validQuizzes = items.map(q => ({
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
                            if (validQuizzes.length > 0) {
                                const saved = dataStore.saveQuizzesBatch(validQuizzes);
                                totalSaved += saved.length;
                                langSummary.push(`${lang} (${saved.length})`);
                            }
                        }
                    });

                    if (totalSaved === 0) {
                        showStudioStatus('تکایە ناڤەرۆکێ پرسیار یان فلاش کارتان تژی بکە.', 'error');
                        return false;
                    }
                    const excludedNote = excludedLangs.length ? ` | Excluded: ${excludedLangs.join(', ')}` : '';
                    showStudioStatus(`${totalSaved} دانە ب سەرکەفتوویی د بابەتێ (${subject}) دا هاتنە بەلاڤکرن! (${langSummary.join(' • ')}${excludedNote}) ✅`, 'success');
                    renderApprovals();
                    return true;
                }
            })
            : null;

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
                if (apStudioCtrl) apStudioCtrl.clear();
                updateModeButtons();
            });
        }
        if (modeQuizBtn) {
            modeQuizBtn.addEventListener('click', () => {
                if (studioMode === 'quizzes') return;
                studioMode = 'quizzes';
                if (apStudioCtrl) apStudioCtrl.clear();
                updateModeButtons();
            });
        }

        function renderStudioAiAttachments() {
            if (!window.AiMultiMediaHelper || !aiAttachmentsBar) return;
            window.AiMultiMediaHelper.renderAttachmentTray(aiAttachmentsBar, studioAiAttachments, {
                lang: getActiveAppLang(),
                onRemove: (idx) => {
                    studioAiAttachments.splice(idx, 1);
                    renderStudioAiAttachments();
                },
                onClearAll: () => {
                    studioAiAttachments = [];
                    if (aiFileInput) aiFileInput.value = '';
                    renderStudioAiAttachments();
                }
            });
        }

        if (aiAttachBtn && aiFileInput) {
            aiAttachBtn.addEventListener('click', () => aiFileInput.click());
            aiFileInput.addEventListener('change', async () => {
                if (!aiFileInput.files || !aiFileInput.files.length || !window.AiMultiMediaHelper) return;
                showStudioStatus(`(${aiFileInput.files.length}) ...`, 'info');
                const { headers } = getApStudioAiHeaders();
                const res = await window.AiMultiMediaHelper.processSelectedFiles(aiFileInput.files, {
                    lang: getActiveAppLang(),
                    headers
                });
                if (res.items && res.items.length) {
                    res.items.forEach(item => studioAiAttachments.push(item));
                }
                if (res.errors && res.errors.length) {
                    showStudioStatus(res.errors.join(' | '), 'error');
                } else if (res.items && res.items.length) {
                    showStudioStatus(`${res.items.length} فایل هاتنە زێدەکرن ✅`, 'info');
                }
                aiFileInput.value = '';
                renderStudioAiAttachments();
            });
        }

        if (aiCameraBtn) {
            aiCameraBtn.addEventListener('click', () => {
                if (!window.AiMultiMediaHelper) return;
                window.AiMultiMediaHelper.openMultiCameraModal({
                    lang: getActiveAppLang(),
                    onDone: (photos) => {
                        if (Array.isArray(photos) && photos.length) {
                            photos.forEach(p => studioAiAttachments.push(p));
                            renderStudioAiAttachments();
                        }
                    }
                });
            });
        }

        if (codeFileInput) {
            codeFileInput.addEventListener('change', async () => {
                const files = codeFileInput.files ? Array.from(codeFileInput.files) : [];
                if (!files.length) return;
                uploadedCodeFileName = files.map(f => f.name).join(', ');
                if (codeFilenameEl) codeFilenameEl.textContent = uploadedCodeFileName;
                const texts = await Promise.all(files.map(f => f.text().then(t => files.length > 1 ? `/* === ${f.name} === */\n${t}` : t)));
                if (codeInput) codeInput.value = texts.join('\n\n');
                showStudioStatus(`فایلێ (${uploadedCodeFileName}) هاتە خوێندن. نوکە کلیک لسەر "گۆڕینا ڕاستەوخۆ" یان "گۆڕین ب AI" بکە.`, 'info');
            });
        }

        function renderStudioPreview() {
            if (apStudioCtrl) {
                apStudioCtrl.render();
            }
        }
        renderStudioPreview();

        async function runStudioAiRequest(actionType) {
            const selectedLang = getApStudioLangSelection();
            if (!selectedLang) {
                showStudioStatus(apt('langReqErr'), 'error');
                if (langSel) langSel.focus();
                return;
            }
            const isAllMode = selectedLang === 'all';
            const genLang = isAllMode ? getActiveAppLang() : selectedLang;

            const btn = actionType === 'convert_code' ? codeAiBtn : aiGenBtn;
            const origHtml = btn ? btn.innerHTML : '';
            if (btn) {
                btn.disabled = true;
                btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> ...';
            }
            try {
                showStudioStatus('AI...', 'info');
                const { headers: studioHeaders, model: activeModel } = getApStudioAiHeaders();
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
                        lang: genLang,
                        count: countSel ? Number(countSel.value) : 10,
                        topicNotes: notesInput ? notesInput.value.trim() : '',
                        sourceCode: actionType === 'convert_code' && codeInput ? codeInput.value : '',
                        fileName: uploadedCodeFileName,
                        attachments: actionType === 'generate' && window.AiMultiMediaHelper
                            ? window.AiMultiMediaHelper.buildApiAttachmentsPayload(studioAiAttachments)
                            : []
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
                if (apStudioCtrl) {
                    apStudioCtrl.addItems(newItems, genLang);
                    if (isAllMode) {
                        await apStudioCtrl.translateAll(btn);
                    } else {
                        showStudioStatus(`${newItems.length} دانە ب سەرکەفتوویی هاتنە ئامادەکرن! دشێی وەرگێرانی بۆ زمانێن دی بکەی یان بەلاڤ بکەی ✅`, 'success');
                    }
                }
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
            codeParseBtn.addEventListener('click', async () => {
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
                const selLang = getApStudioLangSelection();
                const seedLang = (selLang && selLang !== 'all') ? selLang : getActiveAppLang();
                if (apStudioCtrl) {
                    apStudioCtrl.addItems(parsed, seedLang);
                    if (selLang === 'all') {
                        await apStudioCtrl.translateAll(codeParseBtn);
                    } else {
                        showStudioStatus(`${parsed.length} دانە ڕاستەوخۆ ژ کۆدێ هاتنە گۆڕین! ✅`, 'success');
                    }
                }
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
                const selLang = getApStudioLangSelection();
                const seedLang = (selLang && selLang !== 'all') ? selLang : getActiveAppLang();
                const item = studioMode === 'flashcards'
                    ? { front: '', back: '', hint: '', chapter: ch }
                    : {
                        question: '',
                        options: ['بژاردە A', 'بژاردە B', 'بژاردە C', 'بژاردە D'],
                        correctIndex: 0,
                        explanation: '',
                        chapter: ch,
                        difficulty: 'ناوەند'
                    };
                if (apStudioCtrl) {
                    apStudioCtrl.addItems([item], seedLang);
                }
            });
        }

        if (clearBtn) {
            clearBtn.addEventListener('click', () => {
                if (apStudioCtrl) apStudioCtrl.clear();
                if (statusEl) statusEl.style.display = 'none';
            });
        }

        if (publishBtn) {
            publishBtn.addEventListener('click', () => {
                if (apStudioCtrl) apStudioCtrl.publishSelected();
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


