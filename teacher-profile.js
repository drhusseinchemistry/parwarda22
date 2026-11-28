// --- START OF FILE teacher-profile.js ---
(function () {
    'use strict';

    const dataStore = window.EducationalData;
    const cfApiBase = window.API_BASE_URL || window.CLOUDFLARE_WORKER_URL || 'https://parwarda-api.hussein-zebary-chemistry96.workers.dev';

    const TP_UI = {
        ku_ba: {
            pageTitle: 'پڕۆفایلێ مامۆستای',
            home: 'سەرەکی',
            allTeachers: 'هەموو مامۆستایان',
            loading: 'بارکرنا پڕۆفایلێ مامۆستای...',
            copyLink: 'کۆپیکرنا لینکێ پڕۆفایلی',
            copied: 'لینک هاتە کۆپیکرن ✓',
            share: 'بەلاڤکرن',
            editProfile: 'دەستکاریکرن',
            statViews: 'بینین',
            statVideos: 'ڤیدیۆ',
            statDocs: 'مەلزەمە و HTML',
            statPractice: 'پرسیار و فلاش کارت',
            worksHeading: 'بەرهەمێن بەلاڤکری',
            searchPh: 'لێگەڕیان د ناڤ بەرهەمان دا...',
            dirSearchPh: 'لێگەڕیان ل مامۆستای...',
            allSubjects: 'هەموو بابەت',
            allTypes: 'هەموو',
            typeVideo: 'ڤیدیۆ',
            typeMalzama: 'مەلزەمە و PDF / PPTX',
            typeAiHtml: 'شەرحێ AI / HTML',
            typeQuiz: 'پرسیارێن هەلبژارتن',
            typeFlashcard: 'فلاش کارت',
            emptyWorks: 'هێشتا چ بەرهەم د ڤی بەشی دا نەهاتینە بەلاڤکرن.',
            notFoundMsg: 'ئەڤ مامۆستایە نەهاتە دیتن — هەموو مامۆستایێن پلاتفۆرمێ ل خوارێ نە:',
            dirTitle: 'هەموو مامۆستا و وانەبێژ',
            openWork: 'ڤەکرن',
            watchVideo: 'تەماشەکرن',
            openPractice: 'دەستپێکرن',
            openInGrade: 'ڤەکرن د ناڤ بابەتی دا',
            download: 'داگرتن',
            fullscreen: 'شاشەیا تەواو',
            pendingBadge: 'ل چاڤەڕێی پەسەندکرنێ',
            questionLbl: 'پرسیار',
            explanationLbl: 'ڕوونکردنەوە:',
            prevBtn: 'بەرێ',
            nextBtn: 'پاشتر',
            flipHint: 'کلیک بکە بۆ زڤڕاندنا کارتێ (ڕووێ پێش / پشت)',
            frontSide: 'پرسیار / ڕووێ پێشێ',
            backSide: 'وەڵام / ڕووێ پشتێ',
            scoreLbl: 'نمرە:',
            noPreviewDoc: 'ئەڤ فایلە ب شێوێ ڕاستەوخۆ ناهێتە نیشاندان — دشێی داگری یان ل بابەتی ڤەکەی.',
            teacherRole: 'مامۆستا'
        },
        ku_so: {
            pageTitle: 'پرۆفایلی مامۆستا',
            home: 'سەرەکی',
            allTeachers: 'هەموو مامۆستایان',
            loading: 'بارکردنی پرۆفایلی مامۆستا...',
            copyLink: 'کۆپیکردنی لینکی پرۆفایل',
            copied: 'لینک کۆپی کرا ✓',
            share: 'بڵاوکردنەوە',
            editProfile: 'دەستکاری',
            statViews: 'بینەر',
            statVideos: 'ڤیدیۆ',
            statDocs: 'مەلزەمە و HTML',
            statPractice: 'پرسیار و فلاش کارت',
            worksHeading: 'بەرهەمە بڵاوکراوەکان',
            searchPh: 'گەڕان لەناو بەرهەمەکاندا...',
            dirSearchPh: 'گەڕان بۆ مامۆستا...',
            allSubjects: 'هەموو بابەتەکان',
            allTypes: 'هەموو',
            typeVideo: 'ڤیدیۆ',
            typeMalzama: 'مەلزەمە و PDF / PPTX',
            typeAiHtml: 'شەرحی AI / HTML',
            typeQuiz: 'پرسیاری هەڵبژاردن',
            typeFlashcard: 'فلاش کارت',
            emptyWorks: 'هێشتا هیچ بەرهەمێک لەم بەشەدا بڵاونەکراوەتەوە.',
            notFoundMsg: 'ئەم مامۆستایە نەدۆزرایەوە — هەموو مامۆستاکانی پلاتفۆرم لە خوارەوەن:',
            dirTitle: 'هەموو مامۆستا و وانەبێژەکان',
            openWork: 'کردنەوە',
            watchVideo: 'سەیرکردن',
            openPractice: 'دەستپێکردن',
            openInGrade: 'کردنەوە لەناو بابەتەکەدا',
            download: 'داگرتن',
            fullscreen: 'شاشەی تەواو',
            pendingBadge: 'لە چاوەڕوانی پەسەندکردندایە',
            questionLbl: 'پرسیار',
            explanationLbl: 'ڕوونکردنەوە:',
            prevBtn: 'پێشوو',
            nextBtn: 'دواتر',
            flipHint: 'کرتە بکە بۆ گەڕاندنەوەی کارتەکە',
            frontSide: 'ڕووی پێشەوە',
            backSide: 'ڕووی پشتەوە',
            scoreLbl: 'ئەنجام:',
            noPreviewDoc: 'ئەم فایلە ڕاستەوخۆ پیشان نادرێت — دەتوانیت دایبگریت یان لە بابەتەکەدا بیکەیتەوە.',
            teacherRole: 'مامۆستا'
        },
        ar: {
            pageTitle: 'ملف المعلم',
            home: 'الرئيسية',
            allTeachers: 'جميع المعلمين',
            loading: 'جاري تحميل ملف المعلم...',
            copyLink: 'نسخ رابط الملف',
            copied: 'تم نسخ الرابط ✓',
            share: 'مشاركة',
            editProfile: 'تعديل الملف',
            statViews: 'المشاهدات',
            statVideos: 'فيديوهات',
            statDocs: 'ملازم و HTML',
            statPractice: 'أسئلة وبطاقات',
            worksHeading: 'الأعمال والمنشورات',
            searchPh: 'ابحث في منشورات المعلم...',
            dirSearchPh: 'ابحث عن معلم...',
            allSubjects: 'جميع المواد',
            allTypes: 'الكل',
            typeVideo: 'فيديو',
            typeMalzama: 'ملازم / PDF / PPTX',
            typeAiHtml: 'شروحات AI / HTML',
            typeQuiz: 'أسئلة اختيار',
            typeFlashcard: 'بطاقات تعليمية',
            emptyWorks: 'لا توجد منشورات في هذا القسم بعد.',
            notFoundMsg: 'لم يتم العثور على هذا المعلم — إليك قائمة المعلمين في المنصة:',
            dirTitle: 'جميع المعلمين والمحاضرين',
            openWork: 'فتح',
            watchVideo: 'مشاهدة',
            openPractice: 'بدء التدريب',
            openInGrade: 'فتح داخل المادة',
            download: 'تنزيل',
            fullscreen: 'ملء الشاشة',
            pendingBadge: 'قيد المراجعة',
            questionLbl: 'سؤال',
            explanationLbl: 'التوضيح:',
            prevBtn: 'السابق',
            nextBtn: 'التالي',
            flipHint: 'انقر لقلب البطاقة',
            frontSide: 'الوجه الأمامي',
            backSide: 'الوجه الخلفي',
            scoreLbl: 'النتيجة:',
            noPreviewDoc: 'لا يمكن معاينة هذا الملف مباشرة — يمكنك تنزيله أو فتحه داخل المادة.',
            teacherRole: 'معلم'
        },
        en: {
            pageTitle: 'Teacher Profile',
            home: 'Home',
            allTeachers: 'All Teachers',
            loading: 'Loading teacher profile...',
            copyLink: 'Copy Profile Link',
            copied: 'Link Copied ✓',
            share: 'Share',
            editProfile: 'Edit Profile',
            statViews: 'Views',
            statVideos: 'Videos',
            statDocs: 'Handouts & HTML',
            statPractice: 'Quizzes & Cards',
            worksHeading: 'Published Works',
            searchPh: 'Search published works...',
            dirSearchPh: 'Search teachers...',
            allSubjects: 'All Subjects',
            allTypes: 'All',
            typeVideo: 'Videos',
            typeMalzama: 'Handouts / PDF / PPTX',
            typeAiHtml: 'AI / HTML Explanations',
            typeQuiz: 'Quizzes',
            typeFlashcard: 'Flashcards',
            emptyWorks: 'No published works in this category yet.',
            notFoundMsg: 'Teacher not found — browse all teachers below:',
            dirTitle: 'All Teachers & Instructors',
            openWork: 'Open',
            watchVideo: 'Watch',
            openPractice: 'Practice',
            openInGrade: 'Open in Subject',
            download: 'Download',
            fullscreen: 'Fullscreen',
            pendingBadge: 'Pending Review',
            questionLbl: 'Question',
            explanationLbl: 'Explanation:',
            prevBtn: 'Previous',
            nextBtn: 'Next',
            flipHint: 'Tap card to flip',
            frontSide: 'Front',
            backSide: 'Back',
            scoreLbl: 'Score:',
            noPreviewDoc: 'Direct preview is unavailable for this file — download it or open in the subject page.',
            teacherRole: 'Teacher'
        },
        syr: {
            pageTitle: 'ܦܐܬܐ ܕܡܠܦܢܐ',
            home: 'ܪܫܝܬܐ',
            allTeachers: 'ܟܠܗܘܢ ܡܠܦܢ̈ܐ',
            loading: 'ܛܥܢܬܐ ܕܦܐܬܐ ܕܡܠܦܢܐ...',
            copyLink: 'ܢܣܟ ܐܣܪܐ ܕܦܐܬܐ',
            copied: 'ܐܣܪܐ ܐܬܢܣܟ ✓',
            share: 'ܦܪܣܐ',
            editProfile: 'ܫܘܚܠܦܐ',
            statViews: 'ܚܙܬ̈ܐ',
            statVideos: 'ܚܙܘܢ̈ܐ',
            statDocs: 'ܡܠܙܡ̈ܐ ܘ HTML',
            statPractice: 'ܫܘܐܠ̈ܐ ܘܦܬܩ̈ܐ',
            worksHeading: 'ܥܒܕ̈ܐ ܦܪ̈ܝܣܐ',
            searchPh: 'ܒܨܝ ܒܥܒܕ̈ܐ...',
            dirSearchPh: 'ܒܨܝ ܡܠܦܢܐ...',
            allSubjects: 'ܟܠܗܘܢ ܡܠܘܐ̈ܐ',
            allTypes: 'ܟܠ',
            typeVideo: 'ܚܙܘܢ̈ܐ',
            typeMalzama: 'ܡܠܙܡ̈ܐ / PDF',
            typeAiHtml: 'ܫܘܪ̈ܚܐ AI / HTML',
            typeQuiz: 'ܫܘܐܠ̈ܐ',
            typeFlashcard: 'ܦܬܩ̈ܐ ܕܝܘܠܦܢܐ',
            emptyWorks: 'ܠܝܬ ܥܒܕ̈ܐ ܒܗܢܐ ܦܣܘܩܐ ܥܕܟܝܠ.',
            notFoundMsg: 'ܡܠܦܢܐ ܠܐ ܐܫܬܟܚ — ܟܠܗܘܢ ܡܠܦܢ̈ܐ ܠܬܚܬ:',
            dirTitle: 'ܟܠܗܘܢ ܡܠܦܢ̈ܐ',
            openWork: 'ܦܬܘܚ',
            watchVideo: 'ܚܙܝ',
            openPractice: 'ܫܪܝ',
            openInGrade: 'ܦܬܘܚ ܒܡܠܘܐܐ',
            download: 'ܢܚܬ',
            fullscreen: 'ܫܫܬܐ ܡܫܠܡܬܐ',
            pendingBadge: 'ܒܣܒܪܐ ܕܩܒܠܬܐ',
            questionLbl: 'ܫܘܐܠܐ',
            explanationLbl: 'ܦܘܫܩܐ:',
            prevBtn: 'ܩܕܡܝܐ',
            nextBtn: 'ܒܬܪܝܐ',
            flipHint: 'ܢܩܘܫ ܥܠ ܦܬܩܐ ܠܗܦܟܘܬܗ',
            frontSide: 'ܦܐܬܐ ܩܕܡܝܬܐ',
            backSide: 'ܦܐܬܐ ܒܬܪܝܬܐ',
            scoreLbl: 'ܡܢܝܢܐ:',
            noPreviewDoc: 'ܠܐ ܡܨܝܐ ܚܙܝܬܐ ܬܪܝܨܬܐ ܠܗܢܐ ܦܝܠܐ.',
            teacherRole: 'ܡܠܦܢܐ'
        }
    };

    function normLang(val, fb = 'ku_ba') {
        if (typeof window.normalizeLangCode === 'function') return window.normalizeLangCode(val, fb);
        if (dataStore && typeof dataStore.normalizeLangCode === 'function') return dataStore.normalizeLangCode(val, fb);
        return val || fb;
    }

    function getActiveLang() {
        const raw = localStorage.getItem('userLanguage') || localStorage.getItem('app_active_language') || 'ku_ba';
        return normLang(raw, 'ku_ba');
    }

    function t(key) {
        const lang = getActiveLang();
        const dict = TP_UI[lang] || TP_UI.ku_ba;
        return dict[key] !== undefined ? dict[key] : (TP_UI.ku_ba[key] || key);
    }

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function locSys(val) {
        return typeof window.localizeSystemValue === 'function' ? window.localizeSystemValue(val, getActiveLang()) : String(val || '');
    }

    function locSub(val) {
        return typeof window.localizeSubjectName === 'function' ? window.localizeSubjectName(val, getActiveLang()) : String(val || '');
    }

    function locUniv(val) {
        return typeof window.localizeUniversityText === 'function' ? window.localizeUniversityText(val, getActiveLang()) : String(val || '');
    }

    function getLangLabel(code) {
        const c = normLang(code, 'ku_ba');
        if (typeof window.getLanguageLabelText === 'function') return window.getLanguageLabelText(c, getActiveLang());
        if (dataStore && typeof dataStore.getLanguageLabel === 'function') return dataStore.getLanguageLabel(c);
        return c;
    }

    function getFallbackAvatar() {
        return (window.AvatarPresets && typeof window.AvatarPresets.getDefaultAvatar === 'function')
            ? window.AvatarPresets.getDefaultAvatar('teacher')
            : 'data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20120%20120%22%3E%3Ccircle%20cx%3D%2260%22%20cy%3D%2260%22%20r%3D%2260%22%20fill%3D%22%232563eb%22%2F%3E%3Ccircle%20cx%3D%2260%22%20cy%3D%2245%22%20r%3D%2220%22%20fill%3D%22%23fff%22%2F%3E%3Cpath%20d%3D%22M26%20104c5-20%2022-30%2034-30s29%2010%2034%2030%22%20fill%3D%22%23dbeafe%22%2F%3E%3C%2Fsvg%3E';
    }

    // Theme & Language Initialization
    const savedTheme = localStorage.getItem('userTheme') || localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);

    const themeToggleBtn = document.getElementById('tp-theme-toggle-btn');
    function syncThemeIcon() {
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        if (themeToggleBtn) {
            themeToggleBtn.innerHTML = isDark ? '<i class="fas fa-sun" style="color:#f59e0b;"></i>' : '<i class="fas fa-moon"></i>';
        }
    }
    syncThemeIcon();
    if (themeToggleBtn) {
        themeToggleBtn.addEventListener('click', () => {
            const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
            document.documentElement.setAttribute('data-theme', next);
            localStorage.setItem('userTheme', next);
            localStorage.setItem('theme', next);
            syncThemeIcon();
        });
    }

    const langSelect = document.getElementById('tp-lang-select');
    function applyDirectionAndLangChrome() {
        const lang = getActiveLang();
        document.documentElement.lang = lang === 'en' ? 'en' : (lang === 'ar' ? 'ar' : (lang === 'syr' ? 'syr' : 'ku'));
        document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl';
        if (langSelect) langSelect.value = lang;

        const map = {
            'tp-home-text': 'home',
            'tp-all-teachers-text': 'allTeachers',
            'tp-loading-text': 'loading',
            'tp-copy-link-text': 'copyLink',
            'tp-share-text': 'share',
            'tp-owner-edit-text': 'editProfile',
            'tp-stat-views-lbl': 'statViews',
            'tp-stat-videos-lbl': 'statVideos',
            'tp-stat-docs-lbl': 'statDocs',
            'tp-stat-practice-lbl': 'statPractice',
            'tp-works-heading': 'worksHeading',
            'tp-works-empty-text': 'emptyWorks',
            'tp-not-found-text': 'notFoundMsg',
            'tp-dir-title': 'dirTitle',
            'tp-modal-open-grade-text': 'openInGrade',
            'tp-modal-download-text': 'download'
        };
        Object.keys(map).forEach((id) => {
            const el = document.getElementById(id);
            if (el) el.textContent = t(map[id]);
        });
        const searchIn = document.getElementById('tp-search-input');
        if (searchIn) searchIn.placeholder = t('searchPh');
        const dirSearchIn = document.getElementById('tp-dir-search');
        if (dirSearchIn) dirSearchIn.placeholder = t('dirSearchPh');
    }

    if (langSelect) {
        langSelect.addEventListener('change', () => {
            const nextLang = normLang(langSelect.value, 'ku_ba');
            if (typeof window.switchAppLanguage === 'function') {
                window.switchAppLanguage(nextLang);
            } else {
                localStorage.setItem('userLanguage', nextLang);
                localStorage.setItem('app_active_language', nextLang);
                window.dispatchEvent(new CustomEvent('languageChanged', { detail: { lang: nextLang } }));
            }
        });
    }

    // State
    const urlParams = new URLSearchParams(window.location.search);
    const requestedTeacherParam = (urlParams.get('teacher') || urlParams.get('u') || urlParams.get('id') || '').trim();

    let activeTeacher = null;
    let allTeacherWorks = [];
    let activeTypeFilter = 'all';
    let activeSubjectFilter = 'all';
    let searchQuery = '';
    let extraCloudQuizzes = [];
    let extraCloudFlashcards = [];

    function getCurrentViewerContext() {
        const isAdmin = (dataStore && typeof dataStore.isCurrentUserSuperAdmin === 'function' && dataStore.isCurrentUserSuperAdmin()) || false;
        const cfUser = (window.CloudflareLessons && typeof window.CloudflareLessons.getCurrentUser === 'function')
            ? window.CloudflareLessons.getCurrentUser()
            : null;
        return { isAdmin, cfUser };
    }

    function isViewerProfileOwnerOrAdmin(teacher) {
        if (!teacher) return false;
        const { isAdmin, cfUser } = getCurrentViewerContext();
        if (isAdmin) return true;
        if (cfUser && cfUser.id) {
            if (String(teacher.id) === String(cfUser.id) || (teacher.cfUserId && String(teacher.cfUserId) === String(cfUser.id))) {
                return true;
            }
            if (cfUser.username && teacher.username && String(cfUser.username).toLowerCase() === String(teacher.username).toLowerCase()) {
                return true;
            }
        }
        return false;
    }

    function buildTeacherAliasSet(teacher) {
        const ids = new Set();
        const names = new Set();
        if (!teacher) return { ids, names };
        if (teacher.id) ids.add(String(teacher.id));
        if (teacher.cfUserId) ids.add(String(teacher.cfUserId));
        if (teacher.username) {
            ids.add(String(teacher.username).trim().toLowerCase());
            names.add(String(teacher.username).trim().toLowerCase());
        }
        if (teacher.name) {
            names.add(String(teacher.name).trim().toLowerCase());
        }
        return { ids, names };
    }

    function itemBelongsToTeacher(item, aliasSet, teacher) {
        if (!item || !teacher) return false;
        const tid = item.teacherId !== undefined && item.teacherId !== null ? String(item.teacherId).trim() : '';
        const uid = item.user_id !== undefined && item.user_id !== null ? String(item.user_id).trim() : '';
        if (tid && aliasSet.ids.has(tid)) return true;
        if (uid && aliasSet.ids.has(uid)) return true;
        if (tid && aliasSet.ids.has(tid.toLowerCase())) return true;
        if (uid && aliasSet.ids.has(uid.toLowerCase())) return true;

        // Name match fallback only when item doesn't belong to a different known teacher ID
        const authorRaw = String(item.author_name || item.teacherName || '').trim().toLowerCase();
        if (authorRaw && aliasSet.names.has(authorRaw)) {
            if (!tid && !uid) return true;
            // For Super Admin default teacher ('t_hussein'), items uploaded under their CF numeric ID also match name
            if (teacher.id === 't_hussein' && (tid === 't_hussein' || !tid)) return true;
        }
        return false;
    }

    function getShareUrl(teacher) {
        if (dataStore && typeof dataStore.getTeacherProfileUrl === 'function') {
            return dataStore.getTeacherProfileUrl(teacher);
        }
        const key = (teacher && (teacher.id || teacher.cfUserId || teacher.username)) || requestedTeacherParam || '';
        return new URL(key ? `teacher-profile.html?teacher=${encodeURIComponent(key)}` : 'teacher-profile.html', window.location.href).toString();
    }

    async function copyToClipboard(text) {
        let ok = false;
        try {
            if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                await navigator.clipboard.writeText(text);
                ok = true;
            }
        } catch (e) {}
        if (!ok) {
            try {
                const ta = document.createElement('textarea');
                ta.value = text;
                ta.setAttribute('readonly', '');
                ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
                document.body.appendChild(ta);
                ta.select();
                ok = document.execCommand('copy');
                document.body.removeChild(ta);
            } catch (e2) {}
        }
        return ok;
    }

    function parseCloudStructuredItem(row, kindFallback) {
        if (!row || typeof row !== 'object') return null;
        const candidates = [row.contentData, row.content_data, row.cards_code, row.quiz_code, row.content, row.description, row.meta];
        let parsed = null;
        for (let i = 0; i < candidates.length; i++) {
            const c = candidates[i];
            if (typeof c === 'string' && c.indexOf('"__kind"') > -1 && c.trim().charAt(0) === '{') {
                try {
                    const obj = JSON.parse(c);
                    if (obj && (obj.__kind === 'quiz' || obj.__kind === 'flashcard')) {
                        parsed = obj;
                        break;
                    }
                } catch (e) {}
            } else if (c && typeof c === 'object' && (c.__kind === 'quiz' || c.__kind === 'flashcard')) {
                parsed = c;
                break;
            }
        }
        if (!parsed) return null;
        // Skip internal CloudflareDB cf_doc wrapper rows
        if (parsed.__kind === 'cf_doc') return null;
        return Object.assign({}, parsed, {
            id: parsed.id || `cf_${kindFallback}_${row.id}`,
            teacherId: parsed.teacherId || row.teacher_id || row.user_id || '',
            user_id: row.user_id || parsed.user_id || parsed.teacherId || '',
            teacherName: parsed.teacherName || row.author_name || '',
            author_name: row.author_name || parsed.teacherName || '',
            grade: String(parsed.grade || row.grade || '12'),
            subject: parsed.subject || row.subject || 'کیمیا',
            lang: normLang(parsed.lang || row.lang || row.dialect, 'ku_ba'),
            status: parsed.status || row.status || 'approved',
            createdAt: parsed.createdAt || (row.created_at ? new Date(row.created_at).getTime() : Date.now())
        });
    }

    async function fetchPublicQuizzesAndFlashcards() {
        if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
        const fetchKind = async (kind) => {
            try {
                const res = await fetch(`${cfApiBase}/api/items?type=${encodeURIComponent(kind)}`, {
                    method: 'GET',
                    cache: 'no-store',
                    headers: { 'Accept': 'application/json' }
                });
                if (!res.ok) return [];
                const json = await res.json();
                const rows = Array.isArray(json) ? json : (json.items || json.data || json.results || []);
                if (!Array.isArray(rows)) return [];
                return rows.map(r => parseCloudStructuredItem(r, kind)).filter(Boolean);
            } catch (e) {
                return [];
            }
        };
        const [qList, fcList] = await Promise.all([fetchKind('quiz'), fetchKind('flashcard')]);
        extraCloudQuizzes = qList;
        extraCloudFlashcards = fcList;
    }

    function resolveWorkGradeUrl(work) {
        const gradeId = String(work.grade || '12');
        let tab = 'teachers';
        if (work._kind === 'video') tab = 'teachers';
        else if (work._kind === 'ai_html') tab = 'ai-explain';
        else if (work._kind === 'malzama') tab = 'malzama';
        else if (work._kind === 'quiz') tab = 'quizzes';
        else if (work._kind === 'flashcard') tab = 'flashcards';

        const p = new URLSearchParams();
        p.set('pola', gradeId);
        if (gradeId === 'univ' && work.departmentId) {
            if (work.universityId) p.set('uni', String(work.universityId));
            p.set('dept', String(work.departmentId));
            if (work.stage) p.set('stage', String(work.stage));
        } else if (['10', '11', '12'].includes(gradeId) && (work.branch === 'scientific' || work.branch === 'literary')) {
            p.set('branch', work.branch);
        }
        if (work.subject) p.set('subject', String(work.subject));
        p.set('tab', tab);
        if (activeTeacher && activeTeacher.id && (tab === 'teachers' || tab === 'quizzes' || tab === 'flashcards')) {
            p.set('teacher', String(activeTeacher.id));
        }
        return `grade.html?${p.toString()}`;
    }

    function formatScopeLabel(teacher) {
        const parts = [];
        const lang = getActiveLang();
        const sep = lang === 'en' ? ', ' : '، ';
        const grades = Array.isArray(teacher.grades) ? teacher.grades.filter(g => g && g !== 'univ') : [];
        if (grades.length > 0) {
            const gNames = grades.slice(0, 4).map(gid =>
                (dataStore && typeof dataStore.getLocalizedGradeName === 'function')
                    ? dataStore.getLocalizedGradeName(gid, lang)
                    : gid
            );
            parts.push(gNames.join(sep) + (grades.length > 4 ? '…' : ''));
        }
        const depts = Array.isArray(teacher.departments) ? teacher.departments.filter(Boolean) : [];
        if (depts.length > 0) {
            const allDepts = (dataStore && typeof dataStore.getUniversityDepartments === 'function')
                ? dataStore.getUniversityDepartments()
                : (window.UNIVERSITY_DEPARTMENTS || []);
            const dNames = depts.slice(0, 2).map(did => {
                const found = allDepts.find(d => String(d.id) === String(did));
                return found ? locUniv(found.nameKu || found.name) : did;
            });
            parts.push(dNames.join(sep) + (depts.length > 2 ? '…' : ''));
        }
        return parts.join(' · ');
    }

    function getWorkGradeLabel(work) {
        const g = String(work.grade || '12');
        if (g === 'univ' && work.departmentId) {
            const dept = (dataStore && typeof dataStore.getUniversityDepartmentById === 'function')
                ? dataStore.getUniversityDepartmentById(work.departmentId)
                : null;
            const dName = dept ? locUniv(dept.nameKu || dept.name) : work.departmentId;
            return work.stage ? `${dName} · ${work.stage}` : dName;
        }
        if (dataStore && typeof dataStore.getLocalizedGradeName === 'function') {
            return dataStore.getLocalizedGradeName(g, getActiveLang());
        }
        return g;
    }

    function aggregateTeacherWorks(teacher) {
        if (!teacher) return [];
        const aliasSet = buildTeacherAliasSet(teacher);
        const canSeePending = isViewerProfileOwnerOrAdmin(teacher);
        const works = [];
        const seenIds = new Set();
        const seenSigs = new Set();

        const isVisible = (item) => {
            const st = String(item.status || 'approved').toLowerCase();
            if (canSeePending) return st !== 'rejected';
            return st !== 'pending' && st !== 'rejected';
        };

        const addWork = (kind, rawItem) => {
            if (!rawItem || !isVisible(rawItem)) return;
            if (!itemBelongsToTeacher(rawItem, aliasSet, teacher)) return;
            const idStr = String(rawItem.id || '');
            if (idStr && seenIds.has(`${kind}:${idStr}`)) return;
            const sig = `${kind}|${String(rawItem.title || rawItem.question || rawItem.front || '').trim().toLowerCase()}|${String(rawItem.fileUrl || rawItem.youtubeUrl || '').trim()}`;
            if (sig && seenSigs.has(sig)) return;
            if (idStr) seenIds.add(`${kind}:${idStr}`);
            if (sig) seenSigs.add(sig);

            works.push(Object.assign({}, rawItem, {
                _kind: kind,
                _createdAtMs: Number(rawItem.createdAt) || (rawItem.createdAt ? new Date(rawItem.createdAt).getTime() : 0) || 0
            }));
        };

        // 1. Local / Synced EducationalData
        if (dataStore) {
            (dataStore.getAllVideos(false) || []).forEach(v => addWork('video', v));
            (dataStore.getAllMalzamas(false) || []).forEach(m => {
                const isHtml = String(m.fileType || '').toLowerCase() === 'html' || Boolean(m.htmlContent);
                addWork(isHtml ? 'ai_html' : 'malzama', m);
            });
            (dataStore.getAllQuizzes(false) || []).forEach(q => addWork('quiz', q));
            (typeof dataStore.getAllFlashcards === 'function' ? (dataStore.getAllFlashcards(false) || []) : [])
                .forEach(fc => addWork('flashcard', fc));
        }

        // 2. Cloudflare Lessons (videos, malzamas, exam_question, ai_explanation)
        const cfLessons = (window.CloudflareLessons && Array.isArray(window.CloudflareLessons.cachedLessons))
            ? window.CloudflareLessons.cachedLessons
            : [];
        cfLessons.forEach((l) => {
            const cfType = String(l.cfType || '').toLowerCase();
            const fType = String(l.fileType || '').toLowerCase();
            const url = String(l.fileUrl || '');
            const isYt = (dataStore && typeof dataStore.getYoutubeId === 'function' && Boolean(dataStore.getYoutubeId(url)));
            if (cfType === 'video' || isYt) {
                addWork('video', Object.assign({}, l, { youtubeUrl: url || l.youtubeUrl || '' }));
            } else if (cfType === 'ai_explanation' || fType === 'html') {
                addWork('ai_html', Object.assign({}, l, { fileType: 'html' }));
            } else {
                addWork('malzama', l);
            }
        });

        // 3. Direct Cloudflare Quizzes & Flashcards
        extraCloudQuizzes.forEach(q => addWork('quiz', q));
        extraCloudFlashcards.forEach(fc => addWork('flashcard', fc));

        works.sort((a, b) => (b._createdAtMs || 0) - (a._createdAtMs || 0));
        return works;
    }

    function renderTeacherProfile(teacher) {
        activeTeacher = teacher;
        document.getElementById('tp-loading-state').style.display = 'none';
        document.getElementById('tp-directory-section').style.display = 'none';
        document.getElementById('tp-profile-hero').style.display = 'block';
        document.getElementById('tp-works-section').style.display = 'block';

        const allTeachersBtn = document.getElementById('tp-all-teachers-link');
        if (allTeachersBtn) allTeachersBtn.style.display = 'inline-flex';

        const displayName = locSys(teacher.name || t('teacherRole'));
        document.title = `${displayName} | ${t('pageTitle')}`;

        const avatarEl = document.getElementById('tp-avatar-img');
        if (avatarEl) {
            avatarEl.src = teacher.avatar || getFallbackAvatar();
            avatarEl.alt = displayName;
            avatarEl.onerror = () => { avatarEl.src = getFallbackAvatar(); };
        }

        const verifiedBadge = document.getElementById('tp-verified-badge');
        if (verifiedBadge) {
            verifiedBadge.style.display = (teacher.status === 'approved' || teacher.id === 't_hussein') ? 'flex' : 'none';
        }

        const ownerEditBtn = document.getElementById('tp-owner-edit-btn');
        if (ownerEditBtn) {
            ownerEditBtn.style.display = isViewerProfileOwnerOrAdmin(teacher) ? 'inline-flex' : 'none';
        }

        document.getElementById('tp-teacher-name').textContent = displayName;

        const subLabel = locSub(teacher.subject || '');
        const langLabel = getLangLabel(teacher.lang || teacher.dialect || 'ku_ba');
        const scopeLabel = formatScopeLabel(teacher);
        const metaEl = document.getElementById('tp-teacher-meta');
        if (metaEl) {
            const segs = [];
            if (subLabel) segs.push(`<span class="tp-meta-subject">${escapeHtml(subLabel)}</span>`);
            if (langLabel) segs.push(escapeHtml(langLabel));
            if (scopeLabel) segs.push(escapeHtml(scopeLabel));
            metaEl.innerHTML = segs.join(' · ');
        }

        const bioEl = document.getElementById('tp-teacher-bio');
        if (bioEl) {
            const bioTxt = String(teacher.bio || '').trim();
            bioEl.textContent = bioTxt;
            bioEl.style.display = bioTxt ? 'block' : 'none';
        }

        // Social Links (STRICTLY ICON-ONLY)
        const socialRow = document.getElementById('tp-social-row');
        if (socialRow) {
            const socialHtml = (dataStore && typeof dataStore.renderTeacherSocialIconsHtml === 'function')
                ? dataStore.renderTeacherSocialIconsHtml(teacher, 44)
                : '';
            socialRow.innerHTML = socialHtml;
            socialRow.style.display = socialHtml ? 'flex' : 'none';
        }

        // Aggregate Published Works
        allTeacherWorks = aggregateTeacherWorks(teacher);
        const videoCount = allTeacherWorks.filter(w => w._kind === 'video').length;
        const docCount = allTeacherWorks.filter(w => w._kind === 'malzama' || w._kind === 'ai_html').length;
        const practiceCount = allTeacherWorks.filter(w => w._kind === 'quiz' || w._kind === 'flashcard').length;

        document.getElementById('tp-stat-views').textContent = (Number(teacher.viewsCount) || 0).toLocaleString();
        document.getElementById('tp-stat-videos').textContent = videoCount.toLocaleString();
        document.getElementById('tp-stat-docs').textContent = docCount.toLocaleString();
        document.getElementById('tp-stat-practice').textContent = practiceCount.toLocaleString();

        // Populate Subject Filter
        const subFilterEl = document.getElementById('tp-subject-filter');
        if (subFilterEl) {
            const subs = Array.from(new Set(allTeacherWorks.map(w => String(w.subject || '').trim()).filter(Boolean)));
            if (subs.length > 1) {
                subFilterEl.style.display = '';
                subFilterEl.innerHTML = `<option value="all">${escapeHtml(t('allSubjects'))}</option>` +
                    subs.map(s => `<option value="${escapeHtml(s)}">${escapeHtml(locSub(s))}</option>`).join('');
                if (subs.includes(activeSubjectFilter)) subFilterEl.value = activeSubjectFilter;
                else { activeSubjectFilter = 'all'; subFilterEl.value = 'all'; }
            } else {
                subFilterEl.style.display = 'none';
                activeSubjectFilter = 'all';
            }
        }

        renderTypeTabs();
        renderWorksGrid();
    }

    function renderTypeTabs() {
        const tabsContainer = document.getElementById('tp-type-tabs');
        if (!tabsContainer) return;
        const counts = {
            all: allTeacherWorks.length,
            video: allTeacherWorks.filter(w => w._kind === 'video').length,
            malzama: allTeacherWorks.filter(w => w._kind === 'malzama').length,
            ai_html: allTeacherWorks.filter(w => w._kind === 'ai_html').length,
            quiz: allTeacherWorks.filter(w => w._kind === 'quiz').length,
            flashcard: allTeacherWorks.filter(w => w._kind === 'flashcard').length
        };
        const defs = [
            { id: 'all', icon: 'fas fa-th-large', label: t('allTypes') },
            { id: 'video', icon: 'fab fa-youtube', label: t('typeVideo') },
            { id: 'malzama', icon: 'fas fa-file-pdf', label: t('typeMalzama') },
            { id: 'ai_html', icon: 'fas fa-code', label: t('typeAiHtml') },
            { id: 'quiz', icon: 'fas fa-check-double', label: t('typeQuiz') },
            { id: 'flashcard', icon: 'fas fa-clone', label: t('typeFlashcard') }
        ];
        tabsContainer.innerHTML = defs.map(d => `
            <button type="button" class="tp-type-tab ${activeTypeFilter === d.id ? 'active' : ''}" data-type="${d.id}">
                <i class="${d.icon}"></i>
                <span>${escapeHtml(d.label)}</span>
                <span style="opacity:0.78;">(${counts[d.id]})</span>
            </button>
        `).join('');

        tabsContainer.querySelectorAll('.tp-type-tab').forEach(btn => {
            btn.addEventListener('click', () => {
                activeTypeFilter = btn.getAttribute('data-type') || 'all';
                renderTypeTabs();
                renderWorksGrid();
            });
        });
    }

    function getFilteredWorks() {
        const q = searchQuery.trim().toLowerCase();
        return allTeacherWorks.filter((w) => {
            if (activeTypeFilter !== 'all' && w._kind !== activeTypeFilter) return false;
            if (activeSubjectFilter !== 'all' && String(w.subject || '').trim() !== activeSubjectFilter) return false;
            if (q) {
                const hay = [
                    w.title, w.question, w.front, w.back, w.chapter, w.description, w.content, w.subject, locSub(w.subject)
                ].filter(Boolean).join(' ').toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });
    }

    function renderWorksGrid() {
        const gridEl = document.getElementById('tp-works-grid');
        const emptyEl = document.getElementById('tp-works-empty');
        const badgeEl = document.getElementById('tp-works-total-badge');
        if (!gridEl) return;

        const list = getFilteredWorks();
        if (badgeEl) badgeEl.textContent = `(${list.length})`;

        if (list.length === 0) {
            gridEl.innerHTML = '';
            if (emptyEl) emptyEl.style.display = 'block';
            return;
        }
        if (emptyEl) emptyEl.style.display = 'none';

        gridEl.innerHTML = list.map((w, idx) => {
            const gradeUrl = resolveWorkGradeUrl(w);
            const subText = locSub(w.subject || '');
            const gradeText = getWorkGradeLabel(w);
            const isPending = String(w.status || '').toLowerCase() === 'pending';
            const metaParts = [gradeText, subText, w.chapter ? String(w.chapter) : ''].filter(Boolean);
            if (isPending) metaParts.push(t('pendingBadge'));
            const metaHtml = metaParts.map(p => escapeHtml(p)).join(' · ');

            if (w._kind === 'video') {
                const yId = (dataStore && typeof dataStore.getYoutubeId === 'function')
                    ? dataStore.getYoutubeId(w.youtubeUrl || w.fileUrl || '')
                    : '';
                const thumb = yId ? `https://img.youtube.com/vi/${yId}/hqdefault.jpg` : '';
                return `
                    <article class="tp-work-card" data-work-idx="${idx}">
                        ${thumb ? `
                            <div class="tp-work-media">
                                <img src="${escapeHtml(thumb)}" alt="${escapeHtml(w.title || '')}" loading="lazy">
                                <span class="tp-play-badge"><i class="fas fa-play"></i></span>
                            </div>
                        ` : `
                            <div class="tp-work-icon-banner" style="background:rgba(220,38,38,0.06);">
                                <span class="tp-work-icon-sq" style="background:#dc2626;"><i class="fab fa-youtube"></i></span>
                                <span class="tp-work-format-tag">VIDEO</span>
                            </div>
                        `}
                        <div class="tp-work-body">
                            <h3 class="tp-work-title">${escapeHtml(w.title || '')}</h3>
                            <p class="tp-work-meta">${metaHtml}</p>
                            <div class="tp-work-footer">
                                <span><i class="fas fa-play-circle"></i> ${escapeHtml(t('watchVideo'))}</span>
                                <a href="${escapeHtml(gradeUrl)}" class="tp-work-jump-link" title="${escapeHtml(t('openInGrade'))}" onclick="event.stopPropagation();"><i class="fas fa-external-link-alt"></i></a>
                            </div>
                        </div>
                    </article>
                `;
            }

            let iconClass = 'fas fa-file-pdf';
            let iconBg = '#059669';
            let fmtLabel = String(w.fileType || 'PDF').toUpperCase();
            let cardTitle = w.title || w.question || w.front || '';
            let cardDesc = w.description || w.content || '';
            let actionLbl = t('openWork');

            if (w._kind === 'ai_html') {
                iconClass = 'fas fa-code';
                iconBg = '#0284c7';
                fmtLabel = 'HTML / AI';
            } else if (w._kind === 'malzama') {
                const ft = String(w.fileType || 'pdf').toLowerCase();
                if (ft === 'pptx' || ft === 'ppt') { iconClass = 'fas fa-file-powerpoint'; iconBg = '#d97706'; fmtLabel = 'PPTX'; }
                else if (ft === 'image') { iconClass = 'fas fa-file-image'; iconBg = '#7c3aed'; fmtLabel = 'IMAGE'; }
                else if (w.cfType === 'exam_question') { iconClass = 'fas fa-file-signature'; iconBg = '#db2777'; fmtLabel = 'EXAM'; }
            } else if (w._kind === 'quiz') {
                iconClass = 'fas fa-check-double';
                iconBg = '#7c3aed';
                fmtLabel = 'QUIZ';
                cardTitle = w.question || w.title || '';
                cardDesc = Array.isArray(w.options) ? w.options.slice(0, 2).join(' · ') : '';
                actionLbl = t('openPractice');
            } else if (w._kind === 'flashcard') {
                iconClass = 'fas fa-clone';
                iconBg = '#0ea5e9';
                fmtLabel = 'FLASHCARD';
                cardTitle = w.front || w.title || '';
                cardDesc = w.hint || '';
                actionLbl = t('openPractice');
            }

            return `
                <article class="tp-work-card" data-work-idx="${idx}">
                    <div class="tp-work-icon-banner">
                        <span class="tp-work-icon-sq" style="background:${iconBg};"><i class="${iconClass}"></i></span>
                        <span class="tp-work-format-tag">${escapeHtml(fmtLabel)}</span>
                    </div>
                    <div class="tp-work-body">
                        <h3 class="tp-work-title">${escapeHtml(cardTitle)}</h3>
                        <p class="tp-work-meta">${metaHtml}</p>
                        ${cardDesc ? `<p class="tp-work-desc">${escapeHtml(cardDesc)}</p>` : ''}
                        <div class="tp-work-footer">
                            <span><i class="${iconClass}"></i> ${escapeHtml(actionLbl)}</span>
                            <a href="${escapeHtml(gradeUrl)}" class="tp-work-jump-link" title="${escapeHtml(t('openInGrade'))}" onclick="event.stopPropagation();"><i class="fas fa-external-link-alt"></i></a>
                        </div>
                    </div>
                </article>
            `;
        }).join('');

        gridEl.querySelectorAll('.tp-work-card').forEach(card => {
            card.addEventListener('click', () => {
                const idx = Number(card.getAttribute('data-work-idx'));
                const item = list[idx];
                if (item) openWorkViewer(item);
            });
        });
    }

    // ==========================================
    // INTERACTIVE VIEWER MODAL FOR ANY WORK
    // ==========================================
    const viewerModal = document.getElementById('tp-viewer-modal');
    const modalTitle = document.getElementById('tp-modal-title');
    const modalBody = document.getElementById('tp-modal-body');
    const modalGradeBtn = document.getElementById('tp-modal-open-grade-btn');
    const modalDownloadBtn = document.getElementById('tp-modal-download-btn');
    const modalCloseBtn = document.getElementById('tp-modal-close-btn');

    function closeViewerModal() {
        if (viewerModal) viewerModal.classList.remove('open');
        if (modalBody) modalBody.innerHTML = '';
    }
    if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeViewerModal);
    if (viewerModal) {
        viewerModal.addEventListener('click', (e) => {
            if (e.target === viewerModal) closeViewerModal();
        });
    }

    function openWorkViewer(work) {
        if (!viewerModal || !modalBody) return;
        const gradeUrl = resolveWorkGradeUrl(work);
        if (modalGradeBtn) {
            modalGradeBtn.href = gradeUrl;
            modalGradeBtn.style.display = 'inline-flex';
        }
        if (modalDownloadBtn) modalDownloadBtn.style.display = 'none';

        if (work._kind === 'video') {
            if (dataStore && typeof dataStore.incrementViews === 'function' && activeTeacher) {
                dataStore.incrementViews(activeTeacher.id, work.id, 'video');
            }
            const yId = (dataStore && typeof dataStore.getYoutubeId === 'function')
                ? dataStore.getYoutubeId(work.youtubeUrl || work.fileUrl || '')
                : '';
            modalTitle.textContent = work.title || t('typeVideo');
            if (yId) {
                const descHtml = work.description
                    ? `<div style="margin-top:10px; padding:10px 12px; border-radius:10px; background:var(--bg-color); border:1px solid var(--border-color); font-size:0.84rem; color:var(--secondary-text); line-height:1.55; max-height:160px; overflow-y:auto; white-space:pre-line;">${escapeHtml(work.description)}</div>`
                    : '';
                modalBody.innerHTML = `
                    <div style="position:relative; width:100%; padding-bottom:56.25%; border-radius:14px; overflow:hidden; background:#000;">
                        <iframe src="https://www.youtube.com/embed/${encodeURIComponent(yId)}?autoplay=1&rel=0" style="position:absolute; inset:0; width:100%; height:100%; border:none;" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>
                    </div>
                    <p style="margin:12px 0 0; font-size:0.86rem; color:var(--secondary-text);">
                        ${escapeHtml(getWorkGradeLabel(work))} · ${escapeHtml(locSub(work.subject || ''))}${work.chapter ? ' · ' + escapeHtml(work.chapter) : ''}
                    </p>
                    ${descHtml}
                `;
            } else if (work.youtubeUrl || work.fileUrl) {
                const rawUrl = work.youtubeUrl || work.fileUrl;
                modalBody.innerHTML = `
                    <div style="text-align:center; padding:24px;">
                        <a href="${escapeHtml(rawUrl)}" target="_blank" rel="noopener noreferrer" class="tp-btn-primary">${escapeHtml(t('watchVideo'))}</a>
                    </div>
                `;
            }
            viewerModal.classList.add('open');
            return;
        }

        if (work._kind === 'quiz') {
            const subjectQuizzes = allTeacherWorks.filter(w => w._kind === 'quiz' && String(w.subject || '') === String(work.subject || ''));
            const pool = subjectQuizzes.length ? subjectQuizzes : [work];
            let qIdx = Math.max(0, pool.findIndex(item => item.id === work.id));
            let score = 0;
            const answeredMap = new Map();

            const renderQuizRunner = () => {
                const q = pool[qIdx];
                modalTitle.textContent = `${locSub(q.subject || '')} · ${t('typeQuiz')} (${qIdx + 1}/${pool.length})`;
                const chosen = answeredMap.has(qIdx) ? answeredMap.get(qIdx) : null;
                const opts = Array.isArray(q.options) ? q.options : [];
                const letters = ['A', 'B', 'C', 'D'];

                modalBody.innerHTML = `
                    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px; font-size:0.84rem; color:var(--secondary-text); font-variant-numeric:tabular-nums;">
                        <span>${escapeHtml(getWorkGradeLabel(q))}${q.chapter ? ' · ' + escapeHtml(q.chapter) : ''}</span>
                        <strong>${escapeHtml(t('scoreLbl'))} ${score} / ${pool.length}</strong>
                    </div>
                    <h4 style="margin:0 0 14px; font-size:1.05rem; line-height:1.55; color:var(--primary-text);">${escapeHtml(q.question || q.title || '')}</h4>
                    <div style="display:flex; flex-direction:column; gap:10px; margin-bottom:16px;">
                        ${opts.map((opt, oi) => {
                            let cls = 'tp-quiz-opt';
                            if (chosen !== null) {
                                if (oi === Number(q.correctIndex)) cls += ' correct';
                                else if (oi === chosen) cls += ' wrong';
                            }
                            return `
                                <button type="button" class="${cls}" data-opt-idx="${oi}" ${chosen !== null ? 'disabled' : ''}>
                                    <span style="width:28px; height:28px; border-radius:8px; background:rgba(37,99,235,0.12); color:var(--blue-accent); display:inline-flex; align-items:center; justify-content:center; font-weight:800; flex-shrink:0;">${letters[oi] || (oi + 1)}</span>
                                    <span>${escapeHtml(opt)}</span>
                                </button>
                            `;
                        }).join('')}
                    </div>
                    ${chosen !== null && q.explanation ? `
                        <div style="padding:12px 14px; border-radius:12px; background:rgba(37,99,235,0.08); border:1px solid rgba(37,99,235,0.22); margin-bottom:14px; font-size:0.88rem; line-height:1.55;">
                            <strong>${escapeHtml(t('explanationLbl'))}</strong> ${escapeHtml(q.explanation)}
                        </div>
                    ` : ''}
                    <div style="display:flex; justify-content:space-between; gap:10px;">
                        <button type="button" id="tp-q-prev" class="tp-btn-secondary" ${qIdx === 0 ? 'disabled style="opacity:0.45;"' : ''}>${escapeHtml(t('prevBtn'))}</button>
                        <button type="button" id="tp-q-next" class="tp-btn-primary" ${qIdx >= pool.length - 1 ? 'disabled style="opacity:0.45;"' : ''}>${escapeHtml(t('nextBtn'))}</button>
                    </div>
                `;

                modalBody.querySelectorAll('.tp-quiz-opt').forEach(btn => {
                    btn.addEventListener('click', () => {
                        if (answeredMap.has(qIdx)) return;
                        const oi = Number(btn.getAttribute('data-opt-idx'));
                        answeredMap.set(qIdx, oi);
                        if (oi === Number(q.correctIndex)) score++;
                        renderQuizRunner();
                    });
                });
                const prevBtn = document.getElementById('tp-q-prev');
                const nextBtn = document.getElementById('tp-q-next');
                if (prevBtn) prevBtn.addEventListener('click', () => { if (qIdx > 0) { qIdx--; renderQuizRunner(); } });
                if (nextBtn) nextBtn.addEventListener('click', () => { if (qIdx < pool.length - 1) { qIdx++; renderQuizRunner(); } });
            };

            renderQuizRunner();
            viewerModal.classList.add('open');
            return;
        }

        if (work._kind === 'flashcard') {
            const subjectCards = allTeacherWorks.filter(w => w._kind === 'flashcard' && String(w.subject || '') === String(work.subject || ''));
            const pool = subjectCards.length ? subjectCards : [work];
            let cIdx = Math.max(0, pool.findIndex(item => item.id === work.id));
            let flipped = false;

            const renderFcRunner = () => {
                const c = pool[cIdx];
                modalTitle.textContent = `${locSub(c.subject || '')} · ${t('typeFlashcard')} (${cIdx + 1}/${pool.length})`;
                modalBody.innerHTML = `
                    <div style="font-size:0.84rem; color:var(--secondary-text); margin-bottom:8px;">
                        ${escapeHtml(getWorkGradeLabel(c))}${c.chapter ? ' · ' + escapeHtml(c.chapter) : ''}
                    </div>
                    <div class="tp-flashcard-stage">
                        <div id="tp-fc-card" class="tp-flashcard-inner">
                            <span style="font-size:0.76rem; font-weight:700; color:var(--blue-accent); margin-bottom:10px;">
                                ${escapeHtml(flipped ? t('backSide') : t('frontSide'))}
                            </span>
                            <div style="font-size:1.15rem; font-weight:700; line-height:1.6; color:var(--primary-text); white-space:pre-wrap;">
                                ${escapeHtml(flipped ? (c.back || '') : (c.front || ''))}
                            </div>
                            ${!flipped && c.hint ? `<p style="margin:12px 0 0; font-size:0.82rem; color:var(--secondary-text);">${escapeHtml(c.hint)}</p>` : ''}
                        </div>
                    </div>
                    <p style="text-align:center; font-size:0.78rem; color:var(--secondary-text); margin:0 0 14px;">${escapeHtml(t('flipHint'))}</p>
                    <div style="display:flex; justify-content:space-between; gap:10px;">
                        <button type="button" id="tp-fc-prev" class="tp-btn-secondary" ${cIdx === 0 ? 'disabled style="opacity:0.45;"' : ''}>${escapeHtml(t('prevBtn'))}</button>
                        <button type="button" id="tp-fc-next" class="tp-btn-primary" ${cIdx >= pool.length - 1 ? 'disabled style="opacity:0.45;"' : ''}>${escapeHtml(t('nextBtn'))}</button>
                    </div>
                `;
                const cardEl = document.getElementById('tp-fc-card');
                if (cardEl) cardEl.addEventListener('click', () => { flipped = !flipped; renderFcRunner(); });
                const prevBtn = document.getElementById('tp-fc-prev');
                const nextBtn = document.getElementById('tp-fc-next');
                if (prevBtn) prevBtn.addEventListener('click', () => { if (cIdx > 0) { cIdx--; flipped = false; renderFcRunner(); } });
                if (nextBtn) nextBtn.addEventListener('click', () => { if (cIdx < pool.length - 1) { cIdx++; flipped = false; renderFcRunner(); } });
            };

            renderFcRunner();
            viewerModal.classList.add('open');
            return;
        }

        // Malzama / HTML / PDF / Image / PPTX Viewer
        modalTitle.textContent = work.title || t('typeMalzama');
        const srcUrl = work.fileUrl || work.fileData || '';
        const ft = String(work.fileType || (work._kind === 'ai_html' ? 'html' : 'pdf')).toLowerCase();
        const htmlStr = (dataStore && typeof dataStore.getHtmlContentFromItem === 'function')
            ? dataStore.getHtmlContentFromItem(work)
            : (work.htmlContent || '');

        if (srcUrl && !srcUrl.startsWith('javascript:') && modalDownloadBtn) {
            modalDownloadBtn.href = srcUrl;
            modalDownloadBtn.style.display = 'inline-flex';
        }

        if (ft === 'html' || work._kind === 'ai_html') {
            if (htmlStr && htmlStr.trim()) {
                modalBody.innerHTML = `
                    <iframe id="tp-doc-iframe" sandbox="allow-scripts allow-same-origin" style="width:100%; height:70vh; border:1px solid var(--border-color); border-radius:12px; background:#fff;"></iframe>
                `;
                const ifr = document.getElementById('tp-doc-iframe');
                if (ifr) ifr.srcdoc = htmlStr;
            } else if (srcUrl) {
                modalBody.innerHTML = `<iframe src="${escapeHtml(srcUrl)}" style="width:100%; height:70vh; border:1px solid var(--border-color); border-radius:12px; background:#fff;"></iframe>`;
            } else {
                modalBody.innerHTML = `<p style="text-align:center; color:var(--secondary-text); padding:28px;">${escapeHtml(t('noPreviewDoc'))}</p>`;
            }
        } else if (ft === 'image' && srcUrl) {
            modalBody.innerHTML = `
                <div style="text-align:center;">
                    <img src="${escapeHtml(srcUrl)}" alt="${escapeHtml(work.title || '')}" style="max-width:100%; max-height:70vh; border-radius:12px; object-fit:contain;">
                </div>
            `;
        } else if (srcUrl) {
            const driveMatch = srcUrl.match(/drive\.google\.com\/file\/d\/([^/]+)/i);
            const isPpt = (ft === 'pptx' || ft === 'ppt' || /\.pptx?(\?|$)/i.test(srcUrl));
            if (!driveMatch && !isPpt && window.FileViewerTools && typeof window.FileViewerTools.renderPdfViewer === 'function') {
                modalBody.innerHTML = `
                    <div id="tp-pdf-viewport" class="fvt-viewport" style="width:100%; border:1px solid var(--border-color); border-radius:12px; overflow:hidden;"></div>
                    ${work.description || work.content ? `<p style="margin:12px 0 0; font-size:0.88rem; color:var(--secondary-text); line-height:1.55;">${escapeHtml(work.description || work.content)}</p>` : ''}
                `;
                const pdfHost = document.getElementById('tp-pdf-viewport');
                window.FileViewerTools.renderPdfViewer(pdfHost, {
                    url: work.fileUrl || '',
                    fileData: work.fileData || '',
                    title: work.title || 'PDF',
                    canDownload: true
                });
            } else {
                let embedUrl = srcUrl;
                if (driveMatch && driveMatch[1]) {
                    embedUrl = `https://drive.google.com/file/d/${driveMatch[1]}/preview`;
                } else if (isPpt && /^https?:\/\//i.test(srcUrl)) {
                    embedUrl = `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(srcUrl)}`;
                }
                modalBody.innerHTML = `
                    <iframe src="${escapeHtml(embedUrl)}" style="width:100%; height:70vh; border:1px solid var(--border-color); border-radius:12px; background:#fff;"></iframe>
                    ${work.description || work.content ? `<p style="margin:12px 0 0; font-size:0.88rem; color:var(--secondary-text); line-height:1.55;">${escapeHtml(work.description || work.content)}</p>` : ''}
                `;
            }
        } else {
            modalBody.innerHTML = `
                <div style="padding:22px; text-align:center;">
                    <p style="margin:0 0 14px; font-size:0.95rem; line-height:1.6;">${escapeHtml(work.description || work.content || t('noPreviewDoc'))}</p>
                    <a href="${escapeHtml(gradeUrl)}" class="tp-btn-primary">${escapeHtml(t('openInGrade'))}</a>
                </div>
            `;
        }
        viewerModal.classList.add('open');
    }

    // ==========================================
    // DIRECTORY MODE (when no ?teacher= param)
    // ==========================================
    let directoryQuery = '';
    function renderTeachersDirectory(showNotFoundBanner) {
        document.getElementById('tp-loading-state').style.display = 'none';
        document.getElementById('tp-profile-hero').style.display = 'none';
        document.getElementById('tp-works-section').style.display = 'none';
        document.getElementById('tp-directory-section').style.display = 'block';
        const nfBanner = document.getElementById('tp-not-found-banner');
        if (nfBanner) nfBanner.style.display = showNotFoundBanner ? 'block' : 'none';
        const allBtn = document.getElementById('tp-all-teachers-link');
        if (allBtn) allBtn.style.display = 'none';

        document.title = `${t('dirTitle')} | ${t('pageTitle')}`;

        const allTeachers = (dataStore && typeof dataStore.getAllTeachers === 'function')
            ? dataStore.getAllTeachers().filter(item => item.status !== 'pending' && item.status !== 'rejected')
            : [];

        const q = directoryQuery.trim().toLowerCase();
        const list = q
            ? allTeachers.filter(item => {
                const hay = [item.name, item.subject, item.bio, locSys(item.name), locSub(item.subject)].filter(Boolean).join(' ').toLowerCase();
                return hay.includes(q);
            })
            : allTeachers;

        const grid = document.getElementById('tp-directory-grid');
        if (!grid) return;
        grid.innerHTML = list.map((tr) => {
            const href = getShareUrl(tr);
            const iconsHtml = (dataStore && typeof dataStore.renderTeacherSocialIconsHtml === 'function')
                ? dataStore.renderTeacherSocialIconsHtml(tr, 32)
                : '';
            return `
                <a href="${escapeHtml(href)}" class="tp-dir-card">
                    <div style="display:flex; align-items:center; gap:12px;">
                        <img src="${escapeHtml(tr.avatar || getFallbackAvatar())}" onerror="this.src='${getFallbackAvatar()}'" alt="${escapeHtml(locSys(tr.name))}" style="width:56px; height:56px; border-radius:50%; object-fit:cover; border:2px solid var(--blue-accent); flex-shrink:0;">
                        <div style="min-width:0;">
                            <h3 style="margin:0 0 3px; font-size:1.02rem; color:var(--primary-text);">${escapeHtml(locSys(tr.name))}</h3>
                            <p style="margin:0; font-size:0.8rem; color:var(--secondary-text);">
                                <span style="color:var(--blue-accent); font-weight:700;">${escapeHtml(locSub(tr.subject || ''))}</span> · ${escapeHtml(getLangLabel(tr.lang || tr.dialect))}
                            </p>
                        </div>
                    </div>
                    ${tr.bio ? `<p style="margin:0; font-size:0.82rem; color:var(--secondary-text); line-height:1.45;">${escapeHtml(tr.bio)}</p>` : ''}
                    ${iconsHtml ? `<div style="display:flex; flex-wrap:wrap; gap:6px;">${iconsHtml}</div>` : ''}
                    <div style="margin-top:auto; padding-top:8px; border-top:1px solid var(--border-color); display:flex; justify-content:space-between; font-size:0.8rem; color:var(--secondary-text); font-variant-numeric:tabular-nums;">
                        <span>${(Number(tr.viewsCount) || 0).toLocaleString()} ${escapeHtml(t('statViews'))}</span>
                        <span style="color:var(--blue-accent); font-weight:700;">${escapeHtml(t('openWork'))}</span>
                    </div>
                </a>
            `;
        }).join('');
    }

    // Bind Controls
    const copyLinkBtn = document.getElementById('tp-copy-link-btn');
    if (copyLinkBtn) {
        copyLinkBtn.addEventListener('click', async () => {
            if (!activeTeacher) return;
            const url = getShareUrl(activeTeacher);
            const ok = await copyToClipboard(url);
            const textEl = document.getElementById('tp-copy-link-text');
            if (ok && textEl) {
                textEl.textContent = t('copied');
                setTimeout(() => { textEl.textContent = t('copyLink'); }, 2200);
            }
        });
    }

    const nativeShareBtn = document.getElementById('tp-native-share-btn');
    if (nativeShareBtn) {
        nativeShareBtn.addEventListener('click', async () => {
            if (!activeTeacher) return;
            const url = getShareUrl(activeTeacher);
            const name = locSys(activeTeacher.name || '');
            if (navigator.share) {
                try {
                    await navigator.share({ title: name, text: `${name} — ${locSub(activeTeacher.subject || '')}`, url });
                    return;
                } catch (e) {}
            }
            const ok = await copyToClipboard(url);
            const textEl = document.getElementById('tp-copy-link-text');
            if (ok && textEl) {
                textEl.textContent = t('copied');
                setTimeout(() => { textEl.textContent = t('copyLink'); }, 2200);
            }
        });
    }

    const searchInputEl = document.getElementById('tp-search-input');
    if (searchInputEl) {
        searchInputEl.addEventListener('input', () => {
            searchQuery = searchInputEl.value || '';
            renderWorksGrid();
        });
    }
    const subFilterEl = document.getElementById('tp-subject-filter');
    if (subFilterEl) {
        subFilterEl.addEventListener('change', () => {
            activeSubjectFilter = subFilterEl.value || 'all';
            renderWorksGrid();
        });
    }
    const dirSearchEl = document.getElementById('tp-dir-search');
    if (dirSearchEl) {
        dirSearchEl.addEventListener('input', () => {
            directoryQuery = dirSearchEl.value || '';
            renderTeachersDirectory(!activeTeacher && Boolean(requestedTeacherParam));
        });
    }

    function resolveRequestedTeacher() {
        if (!requestedTeacherParam || !dataStore) return null;
        return dataStore.getTeacherById(requestedTeacherParam);
    }

    function refreshCurrentView() {
        applyDirectionAndLangChrome();
        if (!requestedTeacherParam) {
            renderTeachersDirectory(false);
            return;
        }
        const found = resolveRequestedTeacher();
        if (found) {
            renderTeacherProfile(found);
        } else {
            renderTeachersDirectory(true);
        }
    }

    // Boot Sequence
    applyDirectionAndLangChrome();
    const initialFound = resolveRequestedTeacher();
    if (initialFound) {
        renderTeacherProfile(initialFound);
    } else if (!requestedTeacherParam) {
        renderTeachersDirectory(false);
    }

    // Hydrate live public data from Cloudflare Worker
    Promise.all([
        (window.CloudflareDB && typeof window.CloudflareDB.syncFromCloudflare === 'function')
            ? window.CloudflareDB.syncFromCloudflare(true).catch(() => {})
            : Promise.resolve(),
        (window.CloudflareLessons && typeof window.CloudflareLessons.fetchLessons === 'function')
            ? window.CloudflareLessons.fetchLessons().catch(() => {})
            : Promise.resolve(),
        fetchPublicQuizzesAndFlashcards().catch(() => {})
    ]).then(() => {
        refreshCurrentView();
    });

    window.addEventListener('languageChanged', refreshCurrentView);
    window.addEventListener('teachersUpdated', refreshCurrentView);
    window.addEventListener('cloudflareLessonsUpdated', refreshCurrentView);
})();
