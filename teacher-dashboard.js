// =========================================================================
// Teacher Dashboard Client Logic (UPDATED)
// Manages: 
// 1. Multi-format Malzama uploads (PowerPoint, HTML, Image, PDF)
// 2. Language selection for submissions & teacher profile
// 3. YouTube video & Quiz creation with pending approval badges
// 4. In-app document preview
// =========================================================================

document.addEventListener('DOMContentLoaded', function () {
    const dataStore = window.EducationalData;
    const gradesConfig = window.GRADES_CONFIG;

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

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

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

    function getActiveAppLang() {
        return normLang(
            localStorage.getItem('userLanguage') ||
            localStorage.getItem('app_active_language') ||
            (dataStore && dataStore.getActiveLanguage && dataStore.getActiveLanguage()) ||
            'ku_ba',
            'ku_ba'
        );
    }

    const TD_UI = {
        ku_ba: {
            langReqErr: 'تکایە زمانێ بەلاڤکرنێ هەلبژێرە!',
            branchReqErr: 'تکایە هەلبژێرە کا ئەڤ بابەتە بۆ بەشێ علمی یە یان وێژەیی!',
            branchPlaceholder: '-- علمی یان وێژەیی هەلبژێرە --',
            branchSci: 'بەشێ زانستی (علمی)',
            branchLit: 'بەشێ وێژەیی',
            branchBoth: 'هەردووک (علمی و وێژەیی)',
            badgeSci: 'علمی',
            badgeLit: 'وێژەیی',
            badgeBoth: 'علمی + وێژەیی',
            missingInfoTitle: 'زانیاری کێمە',
            errTitle: 'هەڵە',
            successTitle: 'ب سەرکەفتی',
            editProfileBtn: 'گوهۆرینا پڕۆفایل',
            viewProfileBtn: 'ڤەکرنا پڕۆفایلی',
            copyProfileLinkBtn: 'کۆپیکرنا لینکی',
            linkCopiedTitle: 'لینک هاتە کۆپیکرن ✅',
            linkCopiedDesc: 'دشێی نوکە لینکێ پڕۆفایلێ خۆ بۆ قوتابی و خەلکی بنێری.',
            shareBoxTitle: 'لینکێ پڕۆفایلێ تە یێ تایبەت بۆ بەلاڤکرنێ',
            copyShortBtn: 'کۆپی',
            socialHeading: 'لینکێن سۆشیال میدیایێ (تنێ ئایکۆن دیار دبن)',
            socialHint: 'لینک یان ناڤێ هەژمارا خۆ بنڤیسە؛ بۆ خەلکی تنێ ئایکۆنێن سۆشیالێ دیار دبن.',
            statViews: 'تێکڕایا بینینێن قوتابیان',
            statVideos: 'ڤیدیۆیێن یوتیوبێ',
            statQuizzes: 'پرسیارێن هەڵبژارتن',
            statMalzamas: 'مەلزەمە و کورتە',
            tabAi: 'هاریکارێ زیرەکێ Gemini',
            tabMalzama: 'مەلزەمە / PPTX / HTML',
            tabVideo: 'ڤیدیۆیا یوتیوبێ',
            tabQuiz: 'پرسیارێن هەڵبژارتن',
            tabFlashcards: 'فلاش کارت',
            tabMyItems: 'بابەتێن من',
            tabGdrive: 'گووگڵ درایڤ',
            secCreate: 'بەشێ کار و دروستکرنێ',
            secContent: 'بابەت و فایڵێن من',
            secAccount: 'ئەکاونت و پڕۆفایل',
            accCardTitle: 'ڕێکخستنا ئەکاونتی، سۆشیال و Gemini AI',
            accBtnSocial: 'سۆشیال میدیا',
            accBtnAi: 'کلیلێ API و مۆدێل',
            profTabBasic: 'زانیاری و پڕۆفایل',
            profTabSocial: 'سۆشیال میدیا',
            profTabAi: 'ڕێکخستنێن AI',
            noticeStrong: 'سیستەمێ پەسەندکرنا ئەدمینی:',
            noticeBody: 'هەر ڤیدیۆ، پرسیار، یان مەلزەمەیەک کو تۆ ئەپلود دکەی، ل گۆڕەی زمانێ هەلبژارتی د ناڤ بەشێ خۆ دا دهێتە تۆمارکرن.',
            statusApproved: 'پەسەندکراو',
            statusRejected: 'ڕەتکراوە',
            statusPending: 'ل چاڤەڕێی پەسەندکرنێ',
            emptySubmissions: 'چ بابەت د ڤی زمانی دا نەهاتنە دیتن.',
            invalidYoutube: 'تکایە بەستەرێکی ڕاستەقینەی یوتیوب بنووسە.',
            driveAuthConfirm: 'بۆ پاشەکەوتکردن لە Google Drive پێویستە بچیتە ژوورەوە. ئایا دەتەوێت بچیتە ژوورەوە؟',
            scopeDeniedTitle: 'دەسەڵات نینە',
            scopeDeniedMsg: 'تە دەسەڵاتا بەلاڤکرنێ د ڤێ قۆناغێ یان بەشی دا نینە.',
            filterAll: 'هەمی',
            filterPending: 'ل چاڤەڕێیێ',
            filterApproved: 'پەسەندکراو',
            selectPublishLangPh: '-- زمانێ بەلاڤکرنێ هەلبژێرە --',
            cfEmpty: 'هێشتا چ وانە د ڤی زمانی دا لسەر سێرڤەرێ Cloudflare نەهاتینە بارکرن.',
            cfCountSuffix: 'وانە و فایل د ڤی زمانی دا لسەر سێرڤەری هەنە',
            viewBtn: 'بینین',
            editBtn: 'تەعدیلکرن',
            deleteBtn: 'سڕینەوە',
            defaultTeacher: 'مامۆستا',
            defaultAdmin: 'ئەدمینێ گشتی',
            newTeacher: 'مامۆستایێ نوو',
            defaultBioAdmin: 'ئەدمینێ گشتی',
            defaultBioTeacher: 'مامۆستا',
            superAdminScope: 'دەسەڵات: هەموو قۆناغێن قوتابخانێ + هەموو بەشێن زانکۆ و پەیمانگەهان',
            gateRejectedTitle: 'داخوازییا تە هاتە ڕەتکرن',
            gatePendingTitle: 'هەژمارا تە ل چاڤەڕێی وەرگرتنا ئەدمینی یە ⏳',
            gateDescHtml: 'داکو پەناڵی مامۆستایان بۆ تە بهێتە ڤەکرن، تکایە نامەیەکێ ب ڕێکا واتس ئاپ یان تلگرام بۆ ئەدمینی (<strong>07501990353</strong>) بنێرە داکو تە وەربگریت.',
            gateWhatsapp: 'واتس ئاپ',
            gateTelegram: 'تلگرام',
            gateHome: 'گەڕانەوە بۆ لاپەڕێ سەرەکی',
            gateWaLine1: 'سڵاڤ مامۆستا حوسێن، ئەز داخوازیا بوونە مامۆستا ل ماڵپەڕی دکەم:',
            gateWaName: 'ناڤ',
            gateWaSubject: 'وانە / بابەت',
            gateWaPhone: 'ژمارا مۆبایلێ',
            gateWaCode: 'کۆدێ داخوازیێ',
            gateWaFooter: 'تکایە هەژمارا من وەک مامۆستا وەربگرە. سوپاس!',
            noGradesApproved: 'چ قۆناغ یان بەش نەهاتینە پەسەندکرن',
            noUnisApproved: 'چ زانکۆ نەهاتینە پەسەندکرن',
            noDeptsApproved: 'چ بەش نەهاتینە پەسەندکرن',
            noStagesApproved: 'چ مەرحەلە نەهاتینە پەسەندکرن',
            allStagesOpt: 'هەموو مەرحەلە',
            stagePrefix: 'مەرحەلا',
            addCustomSubOpt: '+ بابەتەکێ نوێ زێدە بکە...',
            addOtherSubOpt: '+ بابەتەکێ دی بنڤیسە...',
            addStageSubBtn: 'زێدەکرنا ڤی بابەتی دناڤ مەرحەلێ دا',
            stageSubSavedTitle: 'بابەت هاتە زێدەکرن! ✅',
            stageSubSavedDesc: '({0}) بۆ مەرحەلا {1} هاتە تۆمارکرن.',
            customSubFallback: 'بابەتێ تایبەت',
            allWord: 'هەموو',
            fmtHtml: 'فایلی پەڕەی HTML هەڵبژێرە (.html, .htm)',
            fmtPptx: 'فایلی پاوەرپوینت هەڵبژێرە (.pptx, .ppt)',
            fmtImage: 'فایلی وێنە هەڵبژێرە (.jpg, .png, .webp)',
            fmtPdf: 'فایلی پەڕاوی PDF هەڵبژێرە (.pdf)',
            dropzoneReset: 'کلیک بکە بۆ هەڵبژاردنی فایل (PDF, PPTX, HTML, وێنە)',
            fileSelectedPrefix: 'فایل هەڵبژێردرا:',
            fileStartUpload: 'دەستپێکرنا بارکرنا فایلێ...',
            filePrepPct: 'ئامادەکرنا فایلێ: {0}%',
            fileReadingPct: 'بارکرنا فایلێ: {0}%',
            fileReady: 'فایل ئامادەیە بۆ بارکرنێ: 100% ✅',
            fileReadyAi: 'فایل ب سەرکەفتوویی بار بوو: 100% ✅',
            fileReadErr: 'هەڵەیەک لە خوێندنەوەی فایلەکە ڕوویدا',
            missingFileOrUrl: 'تکایە فایلەکی هەڵبژێرە (PDF، وێنە، PPTX، HTML) یان ناڤونیشان و کورتەیەک بنڤیسە یان لینکی دابنێ.',
            loginRequiredTitle: 'چوونەژوور پێویستە',
            loginRequiredMsg: 'تکایە سەرەتا بچۆ ژوورەوە (Login) دا بتوینی فایل لسەر سێرڤەرێ Cloudflare بار بکەی.',
            cfUploadingBtn: 'بارکرن لسەر Cloudflare...',
            cfUploadingStatus: 'بارکرن بۆ سێرڤەرێ Cloudflare...',
            cfUploadingPct: 'بارکرن لسەر Cloudflare: {0}%',
            cfLinkPrefix: 'لینک:',
            cfUploadErrFallback: 'کێشەیەک ل بارکرنا فایلێ دا چێبوو.',
            cfAuthErrTitle: 'پاسوۆرد یان دەسەڵات خەلەتە (401)',
            cfUploadErrTitle: 'بارکرن سەرنەگرت',
            cfUploadedTitle: 'وانە ب سەرکەفتوویی لسەر Cloudflare هاتە بارکرن و لیست نوێ بوو! ✅',
            cfUploadedDesc: 'وانە و فایل لسەر سێرڤەری هاتنە تۆمارکرن و ناڤێ تە لسەر دەرکەفت.',
            linkSentTitle: 'بەستەر ب سەرکەفتوویی هاتە هنارتن! ✅',
            linkSentDesc: 'بەستەر بۆ ئەدمینی گشتی هاتە هنارتن.',
            vidSentDriveTitle: 'وانە هاتە هنارتن و د Google Drive دا هاتە پاراستن! ☁️✅',
            vidSentDriveDesc: 'وانەی یوتیوب لە Cloudflare و لە کۆگای پاشەکەوت پاشەکەوت کرا.',
            vidSentTitle: 'وانە ب سەرکەفتوویی هاتە هنارتن! ✅',
            vidSentDesc: 'وانەی ڤیدیۆیی هاتە تۆمارکرن د بەشێ دیارکری دا.',
            quizSentDriveTitle: 'پرسیار هاتە هنارتن و د Google Drive دا هاتە پاراستن! ☁️✅',
            quizSentDriveDesc: 'پرسیاری هەڵبژاردن لە ناو فۆڵدەری Google Drive پاشەکەوت کرا.',
            quizSentTitle: 'پرسیار ب سەرکەفتوویی هاتە هنارتن! ✅',
            quizSentDesc: 'پرسیاری هەڵبژاردن ب سەرکەفتوویی هاتە تۆمارکرن.',
            typeVideo: 'ڤیدیۆ',
            typeQuiz: 'پرسیار',
            typeFlashcard: 'فلاش کارت',
            typeDoc: 'دۆکیومێنت',
            delConfirmTitle: 'پشتڕاستکرنا سڕینەوێ',
            delConfirmMsg: 'ئایا دڵنیایت لە سڕینەوەی ئەم بابەتە؟',
            delCancel: 'نەخێر',
            delOk: 'بەلێ، بسڕەوە',
            delSuccess: 'بابەت ب سەرکەفتوویی هاتە سڕینەوە.',
            delFail: 'سڕینەوە ئەنجام نەدرا.',
            htmlEmptyTitle: 'پەڕەی HTML',
            htmlEmptyDesc: 'دەقی فایلی HTML بەتاڵە یان بار نەکراوە.',
            pptxLabel: 'فایلی پاوەرپوینت',
            pptxDownload: 'داگرتن',
            aiModelLabel: 'مۆدێلی ژیریی دەستکرد:',
            aiCustomKeyBadge: 'کلیلێ تایبەت ✓',
            aiCustomKeyActive: 'کلیلێ تایبەت چالاکە ✓',
            aiServerKeyActive: 'کلیلێ گشتیێ سێرڤەری',
            profileSavedTitle: 'پڕۆفایل و ڕێکخستنێن AI هاتنە پاشکەفتن ✅',
            profileSavedDesc: 'کلیلێ API و مۆدێلی تە ل هەمی جهـێن AI دێ هێنە بکارئینان.',
            aiStatus1: 'شیکارکردنی فایل و دەقی وانەکە لەلایەن Gemini (25%)...',
            aiStatus2: 'داڕشتنی پەڕەی HTML بە شێوازی پاوەرپۆینتی ئەنیمەیشنکراو (50%)...',
            aiStatus3: 'ئامادەکردنی {0} پرسیاری مۆدێرنی هەڵبژاردن و ڕوونکردنەوەی وەڵامەکان (75%)...',
            aiStatus4: 'تەواوکردنی ڕێکخستنی کۆتایی بەپێی قالبی ئەدمین (95%)...',
            aiServerErr: 'سێرڤەر هەڵەی ژمارە {0}ی گەڕاندەوە',
            aiMetaLangPrefix: 'زمان:',
            aiErrTitle: 'هەڵە لە دروستکردنی بابەت لەلایەن Gemini',
            aiErrRetry: 'تکایە دووبارە تاقیبکەرەوە',
            aiEmptyQuizzes: 'هیچ پرسیارێک دروستنەکرا.',
            aiCorrectAnswer: 'وەڵامی ڕاست',
            aiQuestionIdx: 'پرسیاری {0}',
            aiDifficultyMed: 'ناوەند',
            aiExplanationLbl: 'ڕوونکردنەوەی وەڵام:',
            aiSavedBothDesc: 'پاوەرپۆینت و {0} پرسیار بە سەرکەفتی بۆ ({1}) هاتنە زێدەکرن ✅',
            aiSavedPptDesc: 'پاوەرپۆینتی وانەکە بە سەرکەوتوویی پاشەکەوتکرا! ✅',
            aiSavedQuizzesDesc: '{0} پرسیاری هەڵبژاردن بە سەرکەفتوویی پاشەکەوتکران! ✅',
            unknownSize: 'نادیار',
            driveTypeFile: 'فایل',
            driveTypeSlide: 'پاوەرپۆینت / سلاید',
            driveTypeDoc: 'دۆکیومێنت',
            driveTypeImage: 'وێنە',
            driveRestoreBtn: 'زڤڕاندنەڤە بۆ Cloudflare',
            driveRestoringBtn: 'دەگەڕێندرێتەوە...',
            driveRestoreDone: 'وانەی ({0}) لە Google Drive گەڕێندرایەوە! ✅',
            driveUseAiBtn: 'بەکارهێنان لە Gemini AI',
            driveDownloadingBtn: 'دابەزاندن...',
            driveAiLoaded: 'فایلی ({0}) لە Google Drive بارکرا بۆ Gemini AI! ✅',
            driveAiIdeaPrefix: 'وانەیەک دروست بکە لەسەر:',
            driveAsMalzamaBtn: 'وەک مەلزەمە',
            driveMalzamaReady: 'فایلی ({0}) ئامادەکرا بۆ پاشەکەوتکردن وەک مەلزەمە!',
            driveOpenBtn: 'کردنەوە لە Drive',
            driveDelTitle: 'پشتڕاستکردنەوەی سڕینەوە لە Google Drive',
            driveDelMsg: 'ئایا دڵنیایت دەتەوێت ئەم فایلە بۆ هەمیشە لە Google Drive بسڕیتەوە؟ ئەم کردارە ناگەڕێتەوە.',
            driveDelSuccess: 'فایلی ({0}) بە سەرکەوتوویی لە Google Drive سڕایەوە.',
            driveLoadErr: 'هەڵە لە بارکردنی فایلەکانی Drive:',
            driveDefaultEmail: 'گووگڵ درایڤ',
            driveNotReady: 'سیستەمی Google Drive ئامادە نییە.',
            driveSignedIn: 'بە سەرکەوتوویی بە هەژماری Google پەیوەست بوویت!',
            driveSignedOut: 'لە Google Drive دەرچوویت.',
            driveBackupBtn: 'پاشەکەوتکردنی هەموو بۆ Drive',
            driveBackupDone: '{0} وانە و کەرەستە لە Google Drive پاشەکەوت کران ✅',
            driveRestoreAllBtn: 'زڤڕاندنەڤەی گشت فایلان لە Drive',
            driveRestoreAllDone: '{0} فایل گەڕێندرانەوە ✅',
            driveNoNewFiles: 'چ فایلێن نوو نەبوون.',
            driveUploadingFile: 'فایلی ({0}) بەرزدەکرێتەوە بۆ Google Drive...',
            driveUploadDesc: 'کەرەستەی خوێندن',
            driveUploadSuccess: 'فایلی ({0}) بە سەرکەوتوویی لە Google Drive پاشەکەوت کرا!',
            driveNoPptReady: 'هیچ پاوەرپۆینتێک ئامادە نییە!',
            driveSavingPpt: 'پاوەرپۆینت لە Google Drive پاشەکەوت کرا ({0}) ✅',
            drivePptDesc: 'پاوەرپۆینتی ئەنیمەیشنکراوی وانە - بابەت: {0} - قۆناغ: {1}',
            driveSendBtn: 'ناردن بۆ Drive',
            driveSaveAiBtn: 'پاشەکەوت لە Google Drive',
            fcReadyCount: '{0} فلاش کارت ئامادە نە',
            fcDelBtn: 'ژێبرن',
            fcFrontPh: 'ڕووێ پێشێ',
            fcBackPh: 'ڕووێ پشتێ',
            fcFileRead: 'فایلێ ({0}) هاتە خوێندن. نوکە بگۆڕە!',
            fcAiWorking: 'AI دکاردا یە بۆ چێکرنا فلاش کارتان...',
            fcAiFail: 'سەرنەکەفت د چێکرنێ دا',
            fcAiEmpty: 'چ فلاش کارت نەهاتنە دەرهێنان.',
            fcAiDone: '{0} فلاش کارت هاتنە ئامادەکرن! ✅',
            fcNoCode: 'بەراهیێ فایلێ کۆدێ ئەپلود بکە یان کۆدێ بنڤیسە.',
            fcParseEmpty: 'تکایە کۆدەکێ بنڤیسە یان فایلەکێ ئەپلود بکە.',
            fcParseFail: 'کۆد ڕاستەوخۆ نەهاتە ناسین — کلیک لسەر "گۆڕین ب AI" بکە!',
            fcParseDone: '{0} فلاش کارت ژ کۆدێ هاتنە گۆڕین! ✅',
            fcNoValid: 'چ فلاش کارتێن دروست نینن.',
            fcSavedTitle: '{0} فلاش کارت هاتنە تۆمارکرن! ✅',
            fcSavedApproved: 'ب سەرکەفتوویی د بابەتی دا هاتنە بەلاڤکرن.',
            fcSavedPending: 'هاتنە هنارتن بۆ ئەدمینی دا پەسەند بکەت.',
            fcSingleSavedTitle: 'فلاش کارت ب سەرکەفتوویی هاتە تۆمارکرن! ✅',
            fcSingleApproved: 'د بابەتی دا هاتە بەلاڤکرن.',
            fcSinglePending: 'نێردرا بۆ پەسەندکرنا ئەدمینی.',
            qzReadyCount: '{0} پرسیار ئامادە نە',
            qzItemPrefix: 'پرسیار #{0}',
            qzFileRead: 'فایلێ ({0}) هاتە خوێندن!',
            qzAiWorking: 'AI دکاردا یە بۆ ئامادەکرنا پرسیاران...',
            qzAiEmpty: 'چ پرسیار نەهاتنە دەرهێنان.',
            qzAiDone: '{0} پرسیار هاتنە ئامادەکرن! ✅',
            qzParseDone: '{0} پرسیار ژ کۆدێ هاتنە گۆڕین! ✅',
            qzNoValid: 'چ پرسیارێن دروست نینن.',
            qzSavedTitle: '{0} پرسیارێن هەلبژارتن هاتنە تۆمارکرن! ✅',
            plHeading: 'ئینانا هەمی ڤیدیۆیێن پلەی لیستێ (YouTube Playlist)',
            plScopeHint: 'پۆل، بابەت و زمان ژ سەری دێ بۆ هەمی ڤیدیۆیان هێنە بکارئینان',
            plFetchBtn: 'ئینانا هەمی ڤیدیۆیان',
            plFetching: 'ل گەڕیانێ دایە و هەمی ڤیدیۆ و دیسکریپشن دهێنە ئینان...',
            plInvalidUrl: 'تکایە لینکەکێ دروست یێ پلەی لیستێ یوتیوبێ (list=...) دابنێ.',
            plEmptyErr: 'چ ڤیدیۆ د ڤێ پلەی لیستێ دا نەهاتنە دیتن یان تایبەتە (Private).',
            plFetchErr: 'کێشەیەک د ئینانا پلەی لیستێ دا چێبوو.',
            plSummary: '{0} ڤیدیۆ ب ناڤ و دیسکریپشنڤە هاتنە ئینان',
            plSelectAll: 'هەلبژارتنا هەمیان',
            plSelectedCount: '{0} / {1} هەلبژارتی',
            plBulkChapterPh: 'بەش یان بەند بۆ هەمی ڤیدیۆیان (بۆ نموونە: بەندێ ١)',
            plApplyChapterBtn: 'دانانا بۆ هەمیان',
            plChapterApplied: 'ناڤێ بەندی ل سەر هەمی ڤیدیۆیان هاتە دانان ✅',
            plCardChapterPh: 'بەش یان بەند...',
            plCardTitleLbl: 'ناڤێ بابەتی / ڤیدیۆیێ',
            plCardChapterLbl: 'بەش / بەند',
            plCardDescLbl: 'دیسکریپشن',
            plCardDescPh: 'دیسکریپشنا ڤیدیۆیێ...',
            plRemoveBtn: 'لادان',
            plPublishAllBtn: 'بەلاڤکرنا هەمی ڤیدیۆیان ب ئێک کلیک',
            plClearBtn: 'پاککرن',
            plNoSelected: 'تکایە ب کێمی ڤیدیۆیەکێ هەلبژێرە کو ناڤ هەبیت.',
            plPublishedTitle: '{0} ڤیدیۆ ب ئێک کلیک هاتنە بەلاڤکرن! ✅',
            plPublishedApproved: 'هەمی ڤیدیۆ ب ناڤ و دیسکریپشنا خۆ د بابەتی دا هاتنە بەلاڤکرن.',
            plPublishedPending: 'هەمی ڤیدیۆ هاتنە هنارتن بۆ ئەدمینی دا پەسەند بکەت.',
            plSingleSubheading: 'یان ئێک ڤیدیۆ ب تەنێ زێدە بکە',
            vidDescLbl: 'دیسکریپشن / تێبینیا ڤیدیۆیێ (ئارەزوومەندانە)',
            vidDescPh: 'کورتەیەک یان تێبینییێن وانێ ل سەر ڤیدیۆیێ بنڤیسە...',
            plDetectedRedirect: 'لینکێ پلەی لیستێ هاتە ناسین — هەمی ڤیدیۆ دهێنە ئینان...'
        },
        ku_so: {
            langReqErr: 'تکایە زمانی بڵاوکردنەوە هەڵبژێرە!',
            branchReqErr: 'تکایە هەڵبژێرە ئایا ئەم بابەتە بۆ بەشی زانستییە یان وێژەیی!',
            branchPlaceholder: '-- زانستی یان وێژەیی هەڵبژێرە --',
            branchSci: 'بەشی زانستی (علمی)',
            branchLit: 'بەشی وێژەیی',
            branchBoth: 'هەردووکیان (زانستی و وێژەیی)',
            badgeSci: 'زانستی',
            badgeLit: 'وێژەیی',
            badgeBoth: 'زانستی + وێژەیی',
            missingInfoTitle: 'زانیاری کەمە',
            errTitle: 'هەڵە',
            successTitle: 'سەرکەوتوو بوو',
            editProfileBtn: 'گۆڕینی پرۆفایل',
            viewProfileBtn: 'کردنەوەی پرۆفایل',
            copyProfileLinkBtn: 'کۆپیکردنی لینک',
            linkCopiedTitle: 'لینک کۆپی کرا ✅',
            linkCopiedDesc: 'ئێستا دەتوانیت لینکی پرۆفایلەکەت بۆ قوتابیان بنێریت.',
            shareBoxTitle: 'لینکی تایبەتی پرۆفایلەکەت بۆ بڵاوکردنەوە',
            copyShortBtn: 'کۆپی',
            socialHeading: 'لینکەکانی سۆشیال میدیا (تەنها ئایکۆن دیار دەبن)',
            socialHint: 'لینک یان ناوی هەژمارەکەت بنووسە؛ بۆ میوانان تەنها ئایکۆنی سۆشیال میدیا دیار دەبێت.',
            statViews: 'کۆی بینەرەکانی قوتابیان',
            statVideos: 'ڤیدیۆکانی یوتیوب',
            statQuizzes: 'پرسیارەکانی هەڵبژاردن',
            statMalzamas: 'مەلزەمە و کورتە',
            tabAi: 'یاریدەدەری زیرەکی Gemini',
            tabMalzama: 'مەلزەمە / PPTX / HTML',
            tabVideo: 'ڤیدیۆی یوتیوب',
            tabQuiz: 'پرسیاری هەڵبژاردن',
            tabFlashcards: 'فلاش کارت',
            tabMyItems: 'بابەتەکانم',
            tabGdrive: 'گووگڵ درایڤ',
            secCreate: 'بەشی کار و دروستکردن',
            secContent: 'بابەت و فایلەکانم',
            secAccount: 'ئەکاونت و پڕۆفایل',
            accCardTitle: 'ڕێکخستنی ئەکاونت، سۆشیال و Gemini AI',
            accBtnSocial: 'سۆشیال میدیا',
            accBtnAi: 'کلیلی API و مۆدێل',
            profTabBasic: 'زانیاری و پڕۆفایل',
            profTabSocial: 'سۆشیال میدیا',
            profTabAi: 'ڕێکخستنەکانی AI',
            noticeStrong: 'سیستەمی پەسەندکردنی ئەدمین:',
            noticeBody: 'هەر ڤیدیۆ، پرسیار، یان مەلزەمەیەک کە ئەپلۆدی دەکەیت بەپێی زمانی دیاریکراو لە بەشی خۆیدا پاشەکەوت دەکرێت.',
            statusApproved: 'پەسەندکراو',
            statusRejected: 'ڕەتکراوە',
            statusPending: 'لە چاوەڕوانی پەسەندکردندایە',
            emptySubmissions: 'هیچ بابەتێک لەم زمانەدا نەدۆزرایەوە.',
            invalidYoutube: 'تکایە بەستەرێکی دروستی یوتیوب بنووسە.',
            driveAuthConfirm: 'بۆ پاشەکەوتکردن لە Google Drive پێویستە بچیتە ژوورەوە. دەتەوێت بچیتە ژوورەوە؟',
            scopeDeniedTitle: 'دەسەڵات نییە',
            scopeDeniedMsg: 'دەسەڵاتی بڵاوکردنەوەت لەم قۆناغە یان بەشەدا نییە.',
            filterAll: 'هەموو',
            filterPending: 'چاوەڕوان',
            filterApproved: 'پەسەندکراو',
            selectPublishLangPh: '-- زمانی بڵاوکردنەوە هەڵبژێرە --',
            cfEmpty: 'هێشتا هیچ وانەیەک لەم زمانەدا لەسەر سێرڤەر بارنەکراوە.',
            cfCountSuffix: 'وانە و فایل لەم زمانەدا لەسەر سێرڤەر هەن',
            viewBtn: 'بینین',
            editBtn: 'دەستکاری',
            deleteBtn: 'سڕینەوە',
            defaultTeacher: 'مامۆستا',
            defaultAdmin: 'ئەدمینی گشتی',
            newTeacher: 'مامۆستای نوێ',
            defaultBioAdmin: 'ئەدمینی گشتی',
            defaultBioTeacher: 'مامۆستا',
            superAdminScope: 'دەسەڵات: هەموو قۆناغەکانی قوتابخانە + هەموو بەشەکانی زانکۆ و پەیمانگەکان',
            gateRejectedTitle: 'داواکارییەکەت ڕەتکرایەوە',
            gatePendingTitle: 'هەژمارەکەت لە چاوەڕوانی پەسەندکردنی ئەدمینە ⏳',
            gateDescHtml: 'بۆ کردنەوەی پەناڵی مامۆستایان، تکایە لە ڕێگەی واتسئەپ یان تێلیگرام پەیام بۆ ئەدمین (<strong>07501990353</strong>) بنێرە.',
            gateWhatsapp: 'واتسئەپ',
            gateTelegram: 'تێلیگرام',
            gateHome: 'گەڕانەوە بۆ پەڕەی سەرەکی',
            gateWaLine1: 'سڵاو مامۆستا حوسێن، من داواکاری بوون بە مامۆستا لە ماڵپەڕ دەکەم:',
            gateWaName: 'ناو',
            gateWaSubject: 'وانە / بابەت',
            gateWaPhone: 'ژمارەی مۆبایل',
            gateWaCode: 'کۆدی داواکاری',
            gateWaFooter: 'تکایە هەژمارەکەم وەک مامۆستا پەسەند بکە. سوپاس!',
            noGradesApproved: 'هیچ قۆناغ یان بەشێک پەسەند نەکراوە',
            noUnisApproved: 'هیچ زانکۆیەک پەسەند نەکراوە',
            noDeptsApproved: 'هیچ بەشێک پەسەند نەکراوە',
            noStagesApproved: 'هیچ قۆناغێکی خوێندن پەسەند نەکراوە',
            allStagesOpt: 'هەموو قۆناغەکان',
            stagePrefix: 'قۆناغی',
            addCustomSubOpt: '+ بابەتێکی نوێ زیاد بکە...',
            addOtherSubOpt: '+ بابەتێکی تر بنووسە...',
            addStageSubBtn: 'زیادکردنی ئەم بابەتە لەناو قۆناغەکەدا',
            stageSubSavedTitle: 'بابەت زیاد کرا! ✅',
            stageSubSavedDesc: '({0}) بۆ قۆناغی {1} تۆمار کرا.',
            customSubFallback: 'بابەتی تایبەت',
            allWord: 'هەموو',
            fmtHtml: 'فایلی پەڕەی HTML هەڵبژێرە (.html, .htm)',
            fmtPptx: 'فایلی پاوەرپۆینت هەڵبژێرە (.pptx, .ppt)',
            fmtImage: 'فایلی وێنە هەڵبژێرە (.jpg, .png, .webp)',
            fmtPdf: 'فایلی پەڕاوی PDF هەڵبژێرە (.pdf)',
            dropzoneReset: 'کرتە بکە بۆ هەڵبژاردنی فایل (PDF, PPTX, HTML, وێنە)',
            fileSelectedPrefix: 'فایل هەڵبژێردرا:',
            fileStartUpload: 'دەستپێکردنی بارکردنی فایل...',
            filePrepPct: 'ئامادەکردنی فایل: {0}%',
            fileReadingPct: 'بارکردنی فایل: {0}%',
            fileReady: 'فایل ئامادەیە بۆ بارکردن: 100% ✅',
            fileReadyAi: 'فایل بە سەرکەوتوویی بار بوو: 100% ✅',
            fileReadErr: 'هەڵەیەک لە خوێندنەوەی فایلەکەدا ڕوویدا',
            missingFileOrUrl: 'تکایە فایلێک هەڵبژێرە (PDF، وێنە، PPTX، HTML) یان ناونیشان و پوختەیەک بنووسە یان بەستەر دابنێ.',
            loginRequiredTitle: 'چوونەژوورەوە پێویستە',
            loginRequiredMsg: 'تکایە سەرەتا بچۆ ژوورەوە (Login) تا بتوانیت فایل لەسەر سێرڤەری Cloudflare بار بکەیت.',
            cfUploadingBtn: 'بارکردن لەسەر Cloudflare...',
            cfUploadingStatus: 'بارکردن بۆ سێرڤەری Cloudflare...',
            cfUploadingPct: 'بارکردن لەسەر Cloudflare: {0}%',
            cfLinkPrefix: 'بەستەر:',
            cfUploadErrFallback: 'کێشەیەک لە بارکردنی فایلەکەدا ڕوویدا.',
            cfAuthErrTitle: 'تێپەڕەوشە یان دەسەڵات هەڵەیە (401)',
            cfUploadErrTitle: 'بارکردن سەرکەوتوو نەبوو',
            cfUploadedTitle: 'وانە بە سەرکەوتوویی لەسەر Cloudflare بار کرا! ✅',
            cfUploadedDesc: 'وانە و فایل لەسەر سێرڤەر تۆمار کران و ناوت لەسەری دەرکەوت.',
            linkSentTitle: 'بەستەر بە سەرکەوتوویی نێردرا! ✅',
            linkSentDesc: 'بەستەر بۆ ئەدمینی گشتی نێردرا.',
            vidSentDriveTitle: 'وانە نێردرا و لە Google Drive پارێزرا! ☁️✅',
            vidSentDriveDesc: 'وانەی یوتیوب لە فۆڵدەری Google Drive پاشەکەوت کرا.',
            vidSentTitle: 'وانە بە سەرکەوتوویی نێردرا! ✅',
            vidSentDesc: 'وانەی ڤیدیۆیی لە بەشی دیاریکراودا تۆمار کرا.',
            quizSentDriveTitle: 'پرسیار نێردرا و لە Google Drive پارێزرا! ☁️✅',
            quizSentDriveDesc: 'پرسیاری هەڵبژاردن لەناو فۆڵدەری Google Drive پاشەکەوت کرا.',
            quizSentTitle: 'پرسیار بە سەرکەوتوویی نێردرا! ✅',
            quizSentDesc: 'پرسیاری هەڵبژاردن بە سەرکەوتوویی تۆمار کرا.',
            typeVideo: 'ڤیدیۆ',
            typeQuiz: 'پرسیار',
            typeFlashcard: 'فلاش کارت',
            typeDoc: 'دۆکیومێنت',
            delConfirmTitle: 'دڵنیابوونەوەی سڕینەوە',
            delConfirmMsg: 'دڵنیایت لە سڕینەوەی ئەم بابەتە؟',
            delCancel: 'نەخێر',
            delOk: 'بەڵێ، بیسڕەوە',
            delSuccess: 'بابەت بە سەرکەوتوویی سڕایەوە.',
            delFail: 'سڕینەوە ئەنجام نەدرا.',
            htmlEmptyTitle: 'پەڕەی HTML',
            htmlEmptyDesc: 'ناوەڕۆکی فایلی HTML بەتاڵە یان بار نەکراوە.',
            pptxLabel: 'فایلی پاوەرپۆینت',
            pptxDownload: 'داگرتن',
            aiModelLabel: 'مۆدێلی زیرەکی دەستکرد:',
            aiCustomKeyBadge: 'کلیلی تایبەت ✓',
            aiCustomKeyActive: 'کلیلی تایبەت چالاکە ✓',
            aiServerKeyActive: 'کلیلی گشتی سێرڤەر',
            profileSavedTitle: 'پرۆفایل و ڕێکخستنەکانی AI پاشەکەوت کران ✅',
            profileSavedDesc: 'کلیلی API و مۆدێلەکەت لە هەموو بەشەکانی AI بەکاردێن.',
            aiStatus1: 'شیکارکردنی فایل و دەقی وانەکە لەلایەن Gemini (25%)...',
            aiStatus2: 'داڕشتنی پەڕەی HTML بە شێوازی سلایدی ئەنیمەیشنکراو (50%)...',
            aiStatus3: 'ئامادەکردنی {0} پرسیاری مۆدێرنی هەڵبژاردن و ڕوونکردنەوەکان (75%)...',
            aiStatus4: 'تەواوکردنی ڕێکخستنی کۆتایی بەپێی قالبی ئەدمین (95%)...',
            aiServerErr: 'سێرڤەر هەڵەی ژمارە {0}ی گەڕاندەوە',
            aiMetaLangPrefix: 'زمانی:',
            aiErrTitle: 'هەڵە لە دروستکردنی بابەت لەلایەن Gemini',
            aiErrRetry: 'تکایە دووبارە تاقی بکەرەوە',
            aiEmptyQuizzes: 'هیچ پرسیارێک دروست نەکرا.',
            aiCorrectAnswer: 'وەڵامی ڕاست',
            aiQuestionIdx: 'پرسیاری {0}',
            aiDifficultyMed: 'ناوەند',
            aiExplanationLbl: 'ڕوونکردنەوەی وەڵام:',
            aiSavedBothDesc: 'پاوەرپۆینت و {0} پرسیار بە سەرکەوتوویی بۆ ({1}) زیاد کران ✅',
            aiSavedPptDesc: 'پاوەرپۆینتی وانەکە بە سەرکەوتوویی پاشەکەوت کرا! ✅',
            aiSavedQuizzesDesc: '{0} پرسیاری هەڵبژاردن بە سەرکەوتوویی پاشەکەوت کران! ✅',
            unknownSize: 'نادیار',
            driveTypeFile: 'فایل',
            driveTypeSlide: 'پاوەرپۆینت / سلاید',
            driveTypeDoc: 'دۆکیومێنت',
            driveTypeImage: 'وێنە',
            driveRestoreBtn: 'گەڕاندنەوە بۆ Cloudflare',
            driveRestoringBtn: 'دەگەڕێندرێتەوە...',
            driveRestoreDone: 'وانەی ({0}) لە Google Drive گەڕێندرایەوە! ✅',
            driveUseAiBtn: 'بەکارهێنان لە Gemini AI',
            driveDownloadingBtn: 'دابەزاندن...',
            driveAiLoaded: 'فایلی ({0}) لە Google Drive بارکرا بۆ Gemini AI! ✅',
            driveAiIdeaPrefix: 'وانەیەک دروست بکە لەسەر:',
            driveAsMalzamaBtn: 'وەک مەلزەمە',
            driveMalzamaReady: 'فایلی ({0}) ئامادە کرا بۆ پاشەکەوتکردن وەک مەلزەمە!',
            driveOpenBtn: 'کردنەوە لە Drive',
            driveDelTitle: 'دڵنیابوونەوەی سڕینەوە لە Google Drive',
            driveDelMsg: 'دڵنیایت دەتەوێت ئەم فایلە بۆ هەمیشە لە Google Drive بسڕیتەوە؟ ئەم کردارە ناگەڕێتەوە.',
            driveDelSuccess: 'فایلی ({0}) بە سەرکەوتوویی لە Google Drive سڕایەوە.',
            driveLoadErr: 'هەڵە لە بارکردنی فایلەکانی Drive:',
            driveDefaultEmail: 'گووگڵ درایڤ',
            driveNotReady: 'سیستەمی Google Drive ئامادە نییە.',
            driveSignedIn: 'بە سەرکەوتوویی بە هەژماری Google پەیوەست بوویت!',
            driveSignedOut: 'لە Google Drive دەرچوویت.',
            driveBackupBtn: 'پاشەکەوتکردنی هەموو بۆ Drive',
            driveBackupDone: '{0} وانە و کەرەستە لە Google Drive پاشەکەوت کران ✅',
            driveRestoreAllBtn: 'گەڕاندنەوەی گشت فایلان لە Drive',
            driveRestoreAllDone: '{0} فایل گەڕێندرانەوە ✅',
            driveNoNewFiles: 'هیچ فایلێکی نوێ نەبوو.',
            driveUploadingFile: 'فایلی ({0}) بەرز دەکرێتەوە بۆ Google Drive...',
            driveUploadDesc: 'کەرەستەی خوێندن',
            driveUploadSuccess: 'فایلی ({0}) بە سەرکەوتوویی لە Google Drive پاشەکەوت کرا!',
            driveNoPptReady: 'هیچ پاوەرپۆینتێک ئامادە نییە!',
            driveSavingPpt: 'پاوەرپۆینت لە Google Drive پاشەکەوت کرا ({0}) ✅',
            drivePptDesc: 'پاوەرپۆینتی ئەنیمەیشنکراوی وانە - بابەت: {0} - قۆناغ: {1}',
            driveSendBtn: 'ناردن بۆ Drive',
            driveSaveAiBtn: 'پاشەکەوت لە Google Drive',
            fcReadyCount: '{0} فلاش کارت ئامادەن',
            fcDelBtn: 'سڕینەوە',
            fcFrontPh: 'ڕووی پێشەوە',
            fcBackPh: 'ڕووی پشتەوە',
            fcFileRead: 'فایلی ({0}) خوێندرایەوە. ئێستا بیگۆڕە!',
            fcAiWorking: 'AI کار دەکات بۆ دروستکردنی فلاش کارتەکان...',
            fcAiFail: 'سەرکەوتوو نەبوو لە دروستکردندا',
            fcAiEmpty: 'هیچ فلاش کارتێک دەرنەهێنرا.',
            fcAiDone: '{0} فلاش کارت ئامادە کران! ✅',
            fcNoCode: 'سەرەتا فایلی کۆد ئەپلۆد بکە یان کۆدەکە بنووسە.',
            fcParseEmpty: 'تکایە کۆدێک بنووسە یان فایلێک ئەپلۆد بکە.',
            fcParseFail: 'کۆد ڕاستەوخۆ نەناسرایەوە — کرتە لەسەر "گۆڕین بە AI" بکە!',
            fcParseDone: '{0} فلاش کارت لە کۆدەوە گۆڕدران! ✅',
            fcNoValid: 'هیچ فلاش کارتێکی دروست نییە.',
            fcSavedTitle: '{0} فلاش کارت تۆمار کران! ✅',
            fcSavedApproved: 'بە سەرکەوتوویی لە بابەتەکەدا بڵاوکرانەوە.',
            fcSavedPending: 'نێردران بۆ ئەدمین تا پەسەندیان بکات.',
            fcSingleSavedTitle: 'فلاش کارت بە سەرکەوتوویی تۆمار کرا! ✅',
            fcSingleApproved: 'لە بابەتەکەدا بڵاوکرایەوە.',
            fcSinglePending: 'نێردرا بۆ پەسەندکردنی ئەدمین.',
            qzReadyCount: '{0} پرسیار ئامادەن',
            qzItemPrefix: 'پرسیار #{0}',
            qzFileRead: 'فایلی ({0}) خوێندرایەوە!',
            qzAiWorking: 'AI کار دەکات بۆ ئامادەکردنی پرسیارەکان...',
            qzAiEmpty: 'هیچ پرسیارێک دەرنەهێنرا.',
            qzAiDone: '{0} پرسیار ئامادە کران! ✅',
            qzParseDone: '{0} پرسیار لە کۆدەوە گۆڕدران! ✅',
            qzNoValid: 'هیچ پرسیارێکی دروست نییە.',
            qzSavedTitle: '{0} پرسیاری هەڵبژاردن تۆمار کران! ✅',
            plHeading: 'هێنانی هەموو ڤیدیۆکانی پلەی لیست (YouTube Playlist)',
            plScopeHint: 'پۆل، بابەت و زمان لە سەرەوە بۆ هەموو ڤیدیۆکان بەکاردێن',
            plFetchBtn: 'هێنانی هەموو ڤیدیۆکان',
            plFetching: 'خەریکی هێنانی هەموو ڤیدیۆ و دیسکریپشنەکانە...',
            plInvalidUrl: 'تکایە بەستەرێکی دروستی پلەی لیستی یوتیوب (list=...) دابنێ.',
            plEmptyErr: 'هیچ ڤیدیۆیەک لەم پلەی لیستەدا نەدۆزرایەوە یان تایبەتە (Private).',
            plFetchErr: 'کێشەیەک لە هێنانی پلەی لیستدا ڕوویدا.',
            plSummary: '{0} ڤیدیۆ بە ناونیشان و دیسکریپشنەوە هێنران',
            plSelectAll: 'هەڵبژاردنی هەموویان',
            plSelectedCount: '{0} / {1} هەڵبژێردراو',
            plBulkChapterPh: 'بەش یان بەند بۆ هەموو ڤیدیۆکان (نموونە: بەندی ١)',
            plApplyChapterBtn: 'دانان بۆ هەموویان',
            plChapterApplied: 'ناوی بەند لەسەر هەموو ڤیدیۆکان دانرا ✅',
            plCardChapterPh: 'بەش یان بەند...',
            plCardTitleLbl: 'ناونیشانی بابەت / ڤیدیۆ',
            plCardChapterLbl: 'بەش / بەند',
            plCardDescLbl: 'دیسکریپشن',
            plCardDescPh: 'دیسکریپشنی ڤیدیۆ...',
            plRemoveBtn: 'لابردن',
            plPublishAllBtn: 'بڵاوکردنەوەی هەموو ڤیدیۆکان بە یەک کلیک',
            plClearBtn: 'پاککردنەوە',
            plNoSelected: 'تکایە بە لایەنی کەمەوە ڤیدیۆیەک هەڵبژێرە کە ناونیشانی هەبێت.',
            plPublishedTitle: '{0} ڤیدیۆ بە یەک کلیک بڵاوکرانەوە! ✅',
            plPublishedApproved: 'هەموو ڤیدیۆکان بە ناونیشان و دیسکریپشنەوە لە بابەتەکەدا بڵاوکرانەوە.',
            plPublishedPending: 'هەموو ڤیدیۆکان نێردران بۆ ئەدمین تا پەسەندیان بکات.',
            plSingleSubheading: 'یان تەنها یەک ڤیدیۆ زیاد بکە',
            vidDescLbl: 'دیسکریپشن / تێبینی ڤیدیۆ (ئارەزوومەندانە)',
            vidDescPh: 'کورتەیەک یان تێبینییەکانی وانە لەسەر ڤیدیۆکە بنووسە...',
            plDetectedRedirect: 'بەستەری پلەی لیست ناسرایەوە — هەموو ڤیدیۆکان دەهێنرێن...'
        },
        ar: {
            langReqErr: 'يرجى اختيار لغة النشر أولاً!',
            branchReqErr: 'يرجى تحديد الفرع (علمي أم أدبي) للصفوف ١٠ - ١٢!',
            branchPlaceholder: '-- اختر الفرع (علمي / أدبي) --',
            branchSci: 'الفرع العلمي',
            branchLit: 'الفرع الأدبي',
            branchBoth: 'كلا الفرعين (علمي وأدبي)',
            badgeSci: 'علمي',
            badgeLit: 'أدبي',
            badgeBoth: 'علمي + أدبي',
            missingInfoTitle: 'بيانات ناقصة',
            errTitle: 'خطأ',
            successTitle: 'تم بنجاح',
            editProfileBtn: 'تعديل الملف الشخصي',
            viewProfileBtn: 'عرض ملفي العام',
            copyProfileLinkBtn: 'نسخ رابط الملف',
            linkCopiedTitle: 'تم نسخ الرابط ✅',
            linkCopiedDesc: 'يمكنك الآن مشاركة رابط ملفك الشخصي مع الطلاب والجميع.',
            shareBoxTitle: 'رابط ملفك الشخصي القابل للمشاركة',
            copyShortBtn: 'نسخ',
            socialHeading: 'روابط التواصل الاجتماعي (تظهر كأيقونات فقط)',
            socialHint: 'أدخل روابطك أو أسماء حساباتك؛ للزوار تظهر الأيقونات فقط.',
            statViews: 'إجمالي مشاهدات الطلاب',
            statVideos: 'فيديوهات يوتيوب',
            statQuizzes: 'أسئلة الاختيار',
            statMalzamas: 'الملازم والملخصات',
            tabAi: 'مساعد Gemini الذكي',
            tabMalzama: 'ملزمة / PPTX / HTML',
            tabVideo: 'فيديو يوتيوب',
            tabQuiz: 'أسئلة اختيار من متعدد',
            tabFlashcards: 'البطاقات التعليمية',
            tabMyItems: 'موادي المنشورة',
            tabGdrive: 'جوجل درايف',
            secCreate: 'قسم العمل والإنشاء',
            secContent: 'محتواي وملفاتي',
            secAccount: 'الحساب والملف الشخصي',
            accCardTitle: 'إعدادات الحساب والتواصل و Gemini AI',
            accBtnSocial: 'التواصل الاجتماعي',
            accBtnAi: 'مفتاح API والنموذج',
            profTabBasic: 'المعلومات والملف',
            profTabSocial: 'التواصل الاجتماعي',
            profTabAi: 'إعدادات الذكاء الاصطناعي',
            noticeStrong: 'نظام مراجعة المشرف:',
            noticeBody: 'كل فيديو أو سؤال أو ملزمة ترفعها يتم حفظها ضمن اللغة المحددة فقط دون خلطها مع اللغات الأخرى.',
            statusApproved: 'مقبول',
            statusRejected: 'مرفوض',
            statusPending: 'بانتظار الموافقة',
            emptySubmissions: 'لا توجد مواد منشورة في هذه اللغة بعد.',
            invalidYoutube: 'يرجى إدخال رابط يوتيوب صحيح.',
            driveAuthConfirm: 'للحفظ في Google Drive يلزم تسجيل الدخول. هل تريد تسجيل الدخول الآن؟',
            scopeDeniedTitle: 'لا توجد صلاحية',
            scopeDeniedMsg: 'ليست لديك صلاحية النشر في هذه المرحلة أو القسم.',
            filterAll: 'الكل',
            filterPending: 'قيد المراجعة',
            filterApproved: 'المقبولة',
            selectPublishLangPh: '-- اختر لغة النشر --',
            cfEmpty: 'لا توجد دروس مرفوعة لهذه اللغة على الخادم بعد.',
            cfCountSuffix: 'دروس وملفات لهذه اللغة على الخادم',
            viewBtn: 'عرض',
            editBtn: 'تعديل',
            deleteBtn: 'حذف',
            defaultTeacher: 'معلم',
            defaultAdmin: 'المشرف العام',
            newTeacher: 'معلم جديد',
            defaultBioAdmin: 'المشرف العام',
            defaultBioTeacher: 'معلم',
            superAdminScope: 'الصلاحية: جميع المراحل الدراسية + جميع أقسام الجامعات والمعاهد',
            gateRejectedTitle: 'تم رفض طلبك',
            gatePendingTitle: 'حسابك بانتظار موافقة المشرف ⏳',
            gateDescHtml: 'لتفعيل لوحة المعلم الخاصة بك، يرجى مراسلة المشرف عبر واتساب أو تيليجرام (<strong>07501990353</strong>) لاعتماد حسابك.',
            gateWhatsapp: 'واتساب',
            gateTelegram: 'تيليجرام',
            gateHome: 'العودة إلى الرئيسية',
            gateWaLine1: 'مرحباً، أطلب الانضمام كمعلم في المنصة:',
            gateWaName: 'الاسم',
            gateWaSubject: 'المادة',
            gateWaPhone: 'رقم الهاتف',
            gateWaCode: 'رمز الطلب',
            gateWaFooter: 'يرجى قبول حسابي كمعلم. شكراً!',
            noGradesApproved: 'لا توجد مراحل أو أقسام معتمدة',
            noUnisApproved: 'لا توجد جامعات معتمدة',
            noDeptsApproved: 'لا توجد أقسام معتمدة',
            noStagesApproved: 'لا توجد مراحل معتمدة',
            allStagesOpt: 'جميع المراحل',
            stagePrefix: 'المرحلة',
            addCustomSubOpt: '+ إضافة مادة جديدة...',
            addOtherSubOpt: '+ كتابة مادة أخرى...',
            addStageSubBtn: 'إضافة هذه المادة ضمن المرحلة',
            stageSubSavedTitle: 'تمت إضافة المادة! ✅',
            stageSubSavedDesc: 'تم تسجيل ({0}) للمرحلة {1}.',
            customSubFallback: 'مادة مخصصة',
            allWord: 'الكل',
            fmtHtml: 'اختر ملف صفحة HTML (.html, .htm)',
            fmtPptx: 'اختر ملف عرض تقديمي (.pptx, .ppt)',
            fmtImage: 'اختر ملف صورة (.jpg, .png, .webp)',
            fmtPdf: 'اختر ملف PDF (.pdf)',
            dropzoneReset: 'انقر لاختيار ملف (PDF, PPTX, HTML, صورة)',
            fileSelectedPrefix: 'تم اختيار الملف:',
            fileStartUpload: 'جاري بدء قراءة الملف...',
            filePrepPct: 'جاري تجهيز الملف: {0}%',
            fileReadingPct: 'قراءة الملف: {0}%',
            fileReady: 'الملف جاهز للرفع: 100% ✅',
            fileReadyAi: 'تم تحميل الملف بنجاح: 100% ✅',
            fileReadErr: 'حدث خطأ أثناء قراءة الملف',
            missingFileOrUrl: 'يرجى اختيار ملف (PDF، صورة، PPTX، HTML) أو كتابة عنوان وملخص أو وضع رابط.',
            loginRequiredTitle: 'يلزم تسجيل الدخول',
            loginRequiredMsg: 'يرجى تسجيل الدخول أولاً لكي تتمكن من رفع الملفات إلى خادم Cloudflare.',
            cfUploadingBtn: 'جاري الرفع إلى Cloudflare...',
            cfUploadingStatus: 'جاري الرفع إلى خادم Cloudflare...',
            cfUploadingPct: 'الرفع إلى Cloudflare: {0}%',
            cfLinkPrefix: 'الرابط:',
            cfUploadErrFallback: 'حدثت مشكلة أثناء رفع الملف.',
            cfAuthErrTitle: 'كلمة المرور أو الصلاحية غير صحيحة (401)',
            cfUploadErrTitle: 'فشل الرفع',
            cfUploadedTitle: 'تم رفع الدرس إلى Cloudflare بنجاح! ✅',
            cfUploadedDesc: 'تم حفظ الدرس والملف على الخادم وظهوره باسمك.',
            linkSentTitle: 'تم إرسال الرابط بنجاح! ✅',
            linkSentDesc: 'تم إرسال الرابط إلى المشرف العام.',
            vidSentDriveTitle: 'تم إرسال الدرس وحفظه في Google Drive! ☁️✅',
            vidSentDriveDesc: 'تم حفظ درس اليوتيوب في مجلد Google Drive.',
            vidSentTitle: 'تم إرسال الدرس بنجاح! ✅',
            vidSentDesc: 'تم حفظ درس الفيديو في القسم المحدد.',
            quizSentDriveTitle: 'تم إرسال السؤال وحفظه في Google Drive! ☁️✅',
            quizSentDriveDesc: 'تم حفظ سؤال الاختيار داخل مجلد Google Drive.',
            quizSentTitle: 'تم إرسال السؤال بنجاح! ✅',
            quizSentDesc: 'تم حفظ سؤال الاختيار من متعدد بنجاح.',
            typeVideo: 'فيديو',
            typeQuiz: 'اختبار',
            typeFlashcard: 'بطاقة تعليمية',
            typeDoc: 'مستند',
            delConfirmTitle: 'تأكيد الحذف',
            delConfirmMsg: 'هل أنت متأكد من حذف هذا العنصر؟',
            delCancel: 'إلغاء',
            delOk: 'نعم، احذف',
            delSuccess: 'تم حذف العنصر بنجاح.',
            delFail: 'تعذر تنفيذ الحذف.',
            htmlEmptyTitle: 'صفحة HTML',
            htmlEmptyDesc: 'محتوى ملف HTML فارغ أو لم يتم تحميله.',
            pptxLabel: 'ملف عرض تقديمي',
            pptxDownload: 'تنزيل',
            aiModelLabel: 'نموذج الذكاء الاصطناعي:',
            aiCustomKeyBadge: 'مفتاح خاص ✓',
            aiCustomKeyActive: 'المفتاح الخاص مفعّل ✓',
            aiServerKeyActive: 'مفتاح الخادم العام',
            profileSavedTitle: 'تم حفظ الملف الشخصي وإعدادات AI ✅',
            profileSavedDesc: 'سيتم استخدام مفتاح API والنموذج الخاص بك في جميع أدوات الذكاء الاصطناعي.',
            aiStatus1: 'تحليل الملف ونص الدرس بواسطة Gemini (25%)...',
            aiStatus2: 'تصميم شرائح HTML تفاعلية مع حركات (50%)...',
            aiStatus3: 'إعداد {0} سؤال اختيار من متعدد مع الشرح (75%)...',
            aiStatus4: 'إتمام التنسيق النهائي وفق قالب المشرف (95%)...',
            aiServerErr: 'أعاد الخادم خطأ برقم {0}',
            aiMetaLangPrefix: 'اللغة:',
            aiErrTitle: 'خطأ في إنشاء المحتوى بواسطة Gemini',
            aiErrRetry: 'يرجى المحاولة مرة أخرى',
            aiEmptyQuizzes: 'لم يتم إنشاء أي أسئلة.',
            aiCorrectAnswer: 'الإجابة الصحيحة',
            aiQuestionIdx: 'سؤال {0}',
            aiDifficultyMed: 'متوسط',
            aiExplanationLbl: 'شرح الإجابة:',
            aiSavedBothDesc: 'تمت إضافة العرض التقديمي و{0} سؤال إلى ({1}) بنجاح ✅',
            aiSavedPptDesc: 'تم حفظ العرض التقديمي للدرس بنجاح! ✅',
            aiSavedQuizzesDesc: 'تم حفظ {0} سؤال اختيار بنجاح! ✅',
            unknownSize: 'غير معروف',
            driveTypeFile: 'ملف',
            driveTypeSlide: 'عرض تقديمي / شرائح',
            driveTypeDoc: 'مستند',
            driveTypeImage: 'صورة',
            driveRestoreBtn: 'استعادة إلى Cloudflare',
            driveRestoringBtn: 'جاري الاستعادة...',
            driveRestoreDone: 'تمت استعادة درس ({0}) من Google Drive! ✅',
            driveUseAiBtn: 'استخدام في Gemini AI',
            driveDownloadingBtn: 'جاري التنزيل...',
            driveAiLoaded: 'تم تحميل ملف ({0}) من Google Drive إلى Gemini AI! ✅',
            driveAiIdeaPrefix: 'أنشئ درساً عن:',
            driveAsMalzamaBtn: 'كملزمة',
            driveMalzamaReady: 'تم تجهيز ملف ({0}) للحفظ كملزمة!',
            driveOpenBtn: 'فتح في Drive',
            driveDelTitle: 'تأكيد الحذف من Google Drive',
            driveDelMsg: 'هل أنت متأكد من حذف هذا الملف نهائياً من Google Drive؟ لا يمكن التراجع عن هذا الإجراء.',
            driveDelSuccess: 'تم حذف ملف ({0}) من Google Drive بنجاح.',
            driveLoadErr: 'خطأ في تحميل ملفات Drive:',
            driveDefaultEmail: 'جوجل درايف',
            driveNotReady: 'خدمة Google Drive غير جاهزة.',
            driveSignedIn: 'تم الاتصال بحساب Google بنجاح!',
            driveSignedOut: 'تم تسجيل الخروج من Google Drive.',
            driveBackupBtn: 'نسخ احتياطي للكل إلى Drive',
            driveBackupDone: 'تم حفظ {0} درس ومادة في Google Drive ✅',
            driveRestoreAllBtn: 'استعادة جميع الملفات من Drive',
            driveRestoreAllDone: 'تمت استعادة {0} ملفات ✅',
            driveNoNewFiles: 'لا توجد ملفات جديدة.',
            driveUploadingFile: 'جاري رفع ملف ({0}) إلى Google Drive...',
            driveUploadDesc: 'مادة دراسية',
            driveUploadSuccess: 'تم حفظ ملف ({0}) في Google Drive بنجاح!',
            driveNoPptReady: 'لا يوجد عرض تقديمي جاهز!',
            driveSavingPpt: 'تم حفظ العرض في Google Drive ({0}) ✅',
            drivePptDesc: 'عرض تقديمي تفاعلي - المادة: {0} - المرحلة: {1}',
            driveSendBtn: 'إرسال إلى Drive',
            driveSaveAiBtn: 'حفظ في Google Drive',
            fcReadyCount: '{0} بطاقة تعليمية جاهزة',
            fcDelBtn: 'حذف',
            fcFrontPh: 'الوجه الأمامي',
            fcBackPh: 'الوجه الخلفي',
            fcFileRead: 'تمت قراءة ملف ({0}). حوّله الآن!',
            fcAiWorking: 'الذكاء الاصطناعي يعمل على إنشاء البطاقات...',
            fcAiFail: 'فشل الإنشاء',
            fcAiEmpty: 'لم يتم استخراج أي بطاقات.',
            fcAiDone: 'تم تجهيز {0} بطاقة تعليمية! ✅',
            fcNoCode: 'يرجى رفع ملف الكود أو كتابته أولاً.',
            fcParseEmpty: 'يرجى كتابة كود أو رفع ملف أولاً.',
            fcParseFail: 'لم يتم التعرف على الكود مباشرة — اضغط "تحويل بالذكاء الاصطناعي"!',
            fcParseDone: 'تم تحويل {0} بطاقة من الكود! ✅',
            fcNoValid: 'لا توجد بطاقات صالحة.',
            fcSavedTitle: 'تم حفظ {0} بطاقة تعليمية! ✅',
            fcSavedApproved: 'تم النشر في المادة بنجاح.',
            fcSavedPending: 'أُرسلت للمشرف للموافقة.',
            fcSingleSavedTitle: 'تم حفظ البطاقة بنجاح! ✅',
            fcSingleApproved: 'تم النشر في المادة.',
            fcSinglePending: 'أُرسلت لموافقة المشرف.',
            qzReadyCount: '{0} سؤال جاهز',
            qzItemPrefix: 'سؤال #{0}',
            qzFileRead: 'تمت قراءة ملف ({0})!',
            qzAiWorking: 'الذكاء الاصطناعي يعمل على إعداد الأسئلة...',
            qzAiEmpty: 'لم يتم استخراج أي أسئلة.',
            qzAiDone: 'تم تجهيز {0} سؤال! ✅',
            qzParseDone: 'تم تحويل {0} سؤال من الكود! ✅',
            qzNoValid: 'لا توجد أسئلة صالحة.',
            qzSavedTitle: 'تم حفظ {0} سؤال اختيار من متعدد! ✅',
            plHeading: 'جلب جميع فيديوهات قائمة التشغيل (YouTube Playlist)',
            plScopeHint: 'سيتم تطبيق الصف والمادة واللغة المحددة أعلاه على جميع الفيديوهات',
            plFetchBtn: 'جلب جميع الفيديوهات',
            plFetching: 'جاري جلب جميع الفيديوهات والعناوين والأوصاف...',
            plInvalidUrl: 'يرجى إدخال رابط قائمة تشغيل يوتيوب صحيح (list=...).',
            plEmptyErr: 'لم يتم العثور على فيديوهات في قائمة التشغيل أو أنها خاصة.',
            plFetchErr: 'حدث خطأ أثناء جلب قائمة التشغيل.',
            plSummary: 'تم جلب {0} فيديو مع العناوين والأوصاف',
            plSelectAll: 'تحديد الكل',
            plSelectedCount: '{0} / {1} محدد',
            plBulkChapterPh: 'الفصل أو الوحدة لجميع الفيديوهات (مثال: الفصل ١)',
            plApplyChapterBtn: 'تطبيق على الكل',
            plChapterApplied: 'تم تطبيق اسم الفصل على جميع الفيديوهات ✅',
            plCardChapterPh: 'الفصل أو الوحدة...',
            plCardTitleLbl: 'عنوان الدرس / الفيديو',
            plCardChapterLbl: 'الفصل / الوحدة',
            plCardDescLbl: 'الوصف',
            plCardDescPh: 'وصف الفيديو...',
            plRemoveBtn: 'إزالة',
            plPublishAllBtn: 'نشر جميع الفيديوهات بنقرة واحدة',
            plClearBtn: 'مسح',
            plNoSelected: 'يرجى تحديد فيديو واحد على الأقل بعنوان صالح.',
            plPublishedTitle: 'تم نشر {0} فيديو بنقرة واحدة! ✅',
            plPublishedApproved: 'تم نشر جميع الفيديوهات بعناوينها وأوصافها في المادة.',
            plPublishedPending: 'تم إرسال جميع الفيديوهات للمشرف للموافقة.',
            plSingleSubheading: 'أو أضف فيديو واحداً فقط',
            vidDescLbl: 'وصف / ملاحظات الفيديو (اختياري)',
            vidDescPh: 'اكتب ملخصاً أو ملاحظات الدرس حول الفيديو...',
            plDetectedRedirect: 'تم التعرف على رابط قائمة تشغيل — جاري جلب الفيديوهات...'
        },
        en: {
            langReqErr: 'Please select the publication language!',
            branchReqErr: 'Please choose Scientific or Literary branch for Grades 10–12!',
            branchPlaceholder: '-- Select Branch (Scientific / Literary) --',
            branchSci: 'Scientific Branch',
            branchLit: 'Literary Branch',
            branchBoth: 'Both (Scientific & Literary)',
            badgeSci: 'Scientific',
            badgeLit: 'Literary',
            badgeBoth: 'Scientific + Literary',
            missingInfoTitle: 'Missing Information',
            errTitle: 'Error',
            successTitle: 'Success',
            editProfileBtn: 'Edit Profile',
            viewProfileBtn: 'View Public Profile',
            copyProfileLinkBtn: 'Copy Profile Link',
            linkCopiedTitle: 'Profile Link Copied ✅',
            linkCopiedDesc: 'You can now share your public profile link anywhere.',
            shareBoxTitle: 'Your Shareable Public Profile Link',
            copyShortBtn: 'Copy',
            socialHeading: 'Social Media Links (Icons Only to Visitors)',
            socialHint: 'Enter your links, handles, or phone numbers; visitors will only see clickable icons.',
            statViews: 'Total Student Views',
            statVideos: 'YouTube Videos',
            statQuizzes: 'Multiple-Choice Quizzes',
            statMalzamas: 'Handouts & Summaries',
            tabAi: 'Gemini AI Studio',
            tabMalzama: 'Handout / PPTX / HTML',
            tabVideo: 'YouTube Video',
            tabQuiz: 'Quiz Questions',
            tabFlashcards: 'Flashcards',
            tabMyItems: 'My Items',
            tabGdrive: 'Google Drive',
            secCreate: 'Create & Tools',
            secContent: 'My Content & Drive',
            secAccount: 'Account & Profile',
            accCardTitle: 'Account, Social Links & Gemini AI Settings',
            accBtnSocial: 'Social Links',
            accBtnAi: 'API Key & Model',
            profTabBasic: 'Profile & Info',
            profTabSocial: 'Social Links',
            profTabAi: 'AI Settings',
            noticeStrong: 'Admin Review System:',
            noticeBody: 'Every video, quiz, or handout you publish is strictly isolated to the selected language.',
            statusApproved: 'Approved',
            statusRejected: 'Rejected',
            statusPending: 'Pending Review',
            emptySubmissions: 'No submissions found for this language.',
            invalidYoutube: 'Please enter a valid YouTube URL.',
            driveAuthConfirm: 'Sign in with Google is required to save to Drive. Sign in now?',
            scopeDeniedTitle: 'Permission Denied',
            scopeDeniedMsg: 'You do not have permission to publish in this grade or department.',
            filterAll: 'All',
            filterPending: 'Pending',
            filterApproved: 'Approved',
            selectPublishLangPh: '-- Select Publication Language --',
            cfEmpty: 'No lessons uploaded to Cloudflare for this language yet.',
            cfCountSuffix: 'lessons/files on server for this language',
            viewBtn: 'View',
            editBtn: 'Edit',
            deleteBtn: 'Delete',
            defaultTeacher: 'Teacher',
            defaultAdmin: 'Super Admin',
            newTeacher: 'New Teacher',
            defaultBioAdmin: 'Super Admin',
            defaultBioTeacher: 'Teacher',
            superAdminScope: 'Scope: All School Grades + All University & Institute Departments',
            gateRejectedTitle: 'Your request was declined',
            gatePendingTitle: 'Your account is pending Admin approval ⏳',
            gateDescHtml: 'To activate your Teacher Dashboard, please message the Admin via WhatsApp or Telegram (<strong>07501990353</strong>).',
            gateWhatsapp: 'WhatsApp',
            gateTelegram: 'Telegram',
            gateHome: 'Back to Home',
            gateWaLine1: 'Hello, I am requesting teacher access on the platform:',
            gateWaName: 'Name',
            gateWaSubject: 'Subject',
            gateWaPhone: 'Phone',
            gateWaCode: 'Request ID',
            gateWaFooter: 'Please approve my teacher account. Thank you!',
            noGradesApproved: 'No grades or departments approved',
            noUnisApproved: 'No universities approved',
            noDeptsApproved: 'No departments approved',
            noStagesApproved: 'No stages approved',
            allStagesOpt: 'All Stages',
            stagePrefix: 'Stage',
            addCustomSubOpt: '+ Add new subject...',
            addOtherSubOpt: '+ Write another subject...',
            addStageSubBtn: 'Save this subject to stage',
            stageSubSavedTitle: 'Subject added! ✅',
            stageSubSavedDesc: '({0}) registered for stage {1}.',
            customSubFallback: 'Custom Subject',
            allWord: 'All',
            fmtHtml: 'Choose an HTML page (.html, .htm)',
            fmtPptx: 'Choose a PowerPoint file (.pptx, .ppt)',
            fmtImage: 'Choose an image (.jpg, .png, .webp)',
            fmtPdf: 'Choose a PDF document (.pdf)',
            dropzoneReset: 'Click to select a file (PDF, PPTX, HTML, Image)',
            fileSelectedPrefix: 'Selected file:',
            fileStartUpload: 'Starting file read...',
            filePrepPct: 'Preparing file: {0}%',
            fileReadingPct: 'Loading file: {0}%',
            fileReady: 'File ready for upload: 100% ✅',
            fileReadyAi: 'File loaded successfully: 100% ✅',
            fileReadErr: 'An error occurred while reading the file',
            missingFileOrUrl: 'Please choose a file (PDF, image, PPTX, HTML), write a title/summary, or provide a link.',
            loginRequiredTitle: 'Sign In Required',
            loginRequiredMsg: 'Please sign in first to upload files to Cloudflare.',
            cfUploadingBtn: 'Uploading to Cloudflare...',
            cfUploadingStatus: 'Uploading to Cloudflare server...',
            cfUploadingPct: 'Uploading to Cloudflare: {0}%',
            cfLinkPrefix: 'Link:',
            cfUploadErrFallback: 'An error occurred while uploading the file.',
            cfAuthErrTitle: 'Invalid password or unauthorized (401)',
            cfUploadErrTitle: 'Upload failed',
            cfUploadedTitle: 'Lesson uploaded to Cloudflare! ✅',
            cfUploadedDesc: 'Lesson and file saved on the server under your profile.',
            linkSentTitle: 'Link submitted successfully! ✅',
            linkSentDesc: 'Submitted to the Admin.',
            vidSentDriveTitle: 'Video submitted and backed up to Google Drive! ☁️✅',
            vidSentDriveDesc: 'YouTube lesson saved in your Google Drive folder.',
            vidSentTitle: 'Video submitted successfully! ✅',
            vidSentDesc: 'Video lesson saved in the selected section.',
            quizSentDriveTitle: 'Question submitted and saved to Google Drive! ☁️✅',
            quizSentDriveDesc: 'Multiple-choice question backed up to Google Drive.',
            quizSentTitle: 'Question submitted successfully! ✅',
            quizSentDesc: 'Multiple-choice question saved successfully.',
            typeVideo: 'Video',
            typeQuiz: 'Quiz',
            typeFlashcard: 'Flashcard',
            typeDoc: 'Document',
            delConfirmTitle: 'Confirm Delete',
            delConfirmMsg: 'Are you sure you want to delete this item?',
            delCancel: 'Cancel',
            delOk: 'Yes, delete',
            delSuccess: 'Item deleted successfully.',
            delFail: 'Could not delete item.',
            htmlEmptyTitle: 'HTML Page',
            htmlEmptyDesc: 'HTML file content is empty or not loaded.',
            pptxLabel: 'PowerPoint File',
            pptxDownload: 'Download',
            aiModelLabel: 'AI Model:',
            aiCustomKeyBadge: 'Custom Key ✓',
            aiCustomKeyActive: 'Custom Key Active ✓',
            aiServerKeyActive: 'Server Shared Key',
            profileSavedTitle: 'Profile & AI Settings Saved ✅',
            profileSavedDesc: 'Your API key and model will be used across all AI tools.',
            aiStatus1: 'Analyzing file and lesson content with Gemini (25%)...',
            aiStatus2: 'Designing animated interactive HTML slides (50%)...',
            aiStatus3: 'Preparing {0} modern multiple-choice questions with explanations (75%)...',
            aiStatus4: 'Finalizing layout using admin template (95%)...',
            aiServerErr: 'Server returned status {0}',
            aiMetaLangPrefix: 'Language:',
            aiErrTitle: 'Gemini Generation Error',
            aiErrRetry: 'Please try again',
            aiEmptyQuizzes: 'No questions were generated.',
            aiCorrectAnswer: 'Correct Answer',
            aiQuestionIdx: 'Question {0}',
            aiDifficultyMed: 'Medium',
            aiExplanationLbl: 'Answer Explanation:',
            aiSavedBothDesc: 'Presentation and {0} questions saved for ({1}) ✅',
            aiSavedPptDesc: 'Lesson presentation saved successfully! ✅',
            aiSavedQuizzesDesc: '{0} quiz questions saved successfully! ✅',
            unknownSize: 'Unknown',
            driveTypeFile: 'File',
            driveTypeSlide: 'PowerPoint / Slides',
            driveTypeDoc: 'Document',
            driveTypeImage: 'Image',
            driveRestoreBtn: 'Restore to Cloudflare',
            driveRestoringBtn: 'Restoring...',
            driveRestoreDone: 'Restored ({0}) from Google Drive! ✅',
            driveUseAiBtn: 'Use in Gemini AI',
            driveDownloadingBtn: 'Downloading...',
            driveAiLoaded: 'Loaded ({0}) from Google Drive into Gemini AI! ✅',
            driveAiIdeaPrefix: 'Create a lesson about:',
            driveAsMalzamaBtn: 'As Handout',
            driveMalzamaReady: 'Prepared ({0}) to save as a handout!',
            driveOpenBtn: 'Open in Drive',
            driveDelTitle: 'Confirm Google Drive Deletion',
            driveDelMsg: 'Are you sure you want to permanently delete this file from Google Drive? This cannot be undone.',
            driveDelSuccess: 'File ({0}) deleted from Google Drive.',
            driveLoadErr: 'Error loading Drive files:',
            driveDefaultEmail: 'Google Drive',
            driveNotReady: 'Google Drive service is not ready.',
            driveSignedIn: 'Connected to Google Drive successfully!',
            driveSignedOut: 'Signed out from Google Drive.',
            driveBackupBtn: 'Backup All to Drive',
            driveBackupDone: 'Backed up {0} lessons and items to Google Drive ✅',
            driveRestoreAllBtn: 'Restore All Files from Drive',
            driveRestoreAllDone: 'Restored {0} files ✅',
            driveNoNewFiles: 'No new files found.',
            driveUploadingFile: 'Uploading ({0}) to Google Drive...',
            driveUploadDesc: 'Study Material',
            driveUploadSuccess: 'Saved ({0}) to Google Drive successfully!',
            driveNoPptReady: 'No presentation is ready yet!',
            driveSavingPpt: 'Presentation saved to Google Drive ({0}) ✅',
            drivePptDesc: 'Animated Presentation - Subject: {0} - Grade: {1}',
            driveSendBtn: 'Send to Drive',
            driveSaveAiBtn: 'Save to Google Drive',
            fcReadyCount: '{0} flashcards ready',
            fcDelBtn: 'Delete',
            fcFrontPh: 'Front side',
            fcBackPh: 'Back side',
            fcFileRead: 'Read file ({0}). Convert it now!',
            fcAiWorking: 'AI is generating flashcards...',
            fcAiFail: 'Generation failed',
            fcAiEmpty: 'No flashcards were extracted.',
            fcAiDone: '{0} flashcards prepared! ✅',
            fcNoCode: 'Please upload a code file or paste code first.',
            fcParseEmpty: 'Please enter code or upload a file.',
            fcParseFail: 'Could not auto-parse code — click "Convert with AI"!',
            fcParseDone: 'Converted {0} flashcards from code! ✅',
            fcNoValid: 'No valid flashcards to save.',
            fcSavedTitle: '{0} flashcards saved! ✅',
            fcSavedApproved: 'Published directly to the subject.',
            fcSavedPending: 'Sent to Admin for approval.',
            fcSingleSavedTitle: 'Flashcard saved successfully! ✅',
            fcSingleApproved: 'Published directly to the subject.',
            fcSinglePending: 'Sent for Admin review.',
            qzReadyCount: '{0} questions ready',
            qzItemPrefix: 'Question #{0}',
            qzFileRead: 'File ({0}) read successfully!',
            qzAiWorking: 'AI is preparing quiz questions...',
            qzAiEmpty: 'No questions were extracted.',
            qzAiDone: '{0} questions prepared! ✅',
            qzParseDone: 'Converted {0} questions from code! ✅',
            qzNoValid: 'No valid questions to save.',
            qzSavedTitle: '{0} quiz questions saved! ✅',
            plHeading: 'Import All Videos from YouTube Playlist',
            plScopeHint: 'Grade, subject, and language selected above apply to all videos',
            plFetchBtn: 'Fetch All Videos',
            plFetching: 'Fetching all playlist videos, titles, and descriptions...',
            plInvalidUrl: 'Please enter a valid YouTube playlist URL (list=...).',
            plEmptyErr: 'No videos were found in this playlist or it is private.',
            plFetchErr: 'Failed to import playlist videos.',
            plSummary: 'Loaded {0} videos with titles and descriptions',
            plSelectAll: 'Select All',
            plSelectedCount: '{0} / {1} selected',
            plBulkChapterPh: 'Chapter for all videos (e.g., Chapter 1)',
            plApplyChapterBtn: 'Apply to All',
            plChapterApplied: 'Chapter applied to all videos ✅',
            plCardChapterPh: 'Chapter...',
            plCardTitleLbl: 'Video / Lesson Title',
            plCardChapterLbl: 'Chapter',
            plCardDescLbl: 'Description',
            plCardDescPh: 'Video description...',
            plRemoveBtn: 'Remove',
            plPublishAllBtn: 'Publish All Videos in One Click',
            plClearBtn: 'Clear',
            plNoSelected: 'Please select at least one video with a title.',
            plPublishedTitle: '{0} videos published in one click! ✅',
            plPublishedApproved: 'All videos with their titles and descriptions are live in the subject.',
            plPublishedPending: 'All videos have been sent to Admin for review.',
            plSingleSubheading: 'Or add a single video manually',
            vidDescLbl: 'Video Description / Notes (Optional)',
            vidDescPh: 'Write lesson notes or a short description...',
            plDetectedRedirect: 'Playlist URL detected — fetching all videos...'
        },
        syr: {
            langReqErr: 'ܒܒܥܘ ܦܪܘܫ ܠܫܢܐ ܕܦܪܣܐ!',
            branchReqErr: 'ܒܒܥܘ ܓܒܝ ܦܣܘܩܐ (علمي ܐܘ وێژەیی)!',
            branchPlaceholder: '-- ܓܒܝ ܦܣܘܩܐ (علمي / وێژەیی) --',
            branchSci: 'ܦܣܘܩܐ ܕܝܘܠܦܢܐ (علمي)',
            branchLit: 'ܦܣܘܩܐ ܕܣܦܪܝܘܬܐ (وێژەیی)',
            branchBoth: 'ܬܪܝܗܘܢ (علمي ܘ وێژەیی)',
            badgeSci: 'علمي',
            badgeLit: 'وێژەیی',
            badgeBoth: 'علمي + وێژەیی',
            missingInfoTitle: 'ܝܕܥܬܐ ܚܣܝܪܬܐ',
            errTitle: 'ܦܘܕܐ',
            successTitle: 'ܒܟܫܝܪܘܬܐ',
            editProfileBtn: 'ܫܘܚܠܦܐ ܕܦܐܬܐ',
            viewProfileBtn: 'ܚܙܝܬܐ ܕܦܐܬܐ ܓܘܢܝܬܐ',
            copyProfileLinkBtn: 'ܢܣܟ ܐܣܪܐ ܕܦܐܬܐ',
            linkCopiedTitle: 'ܐܣܪܐ ܐܬܢܣܟ ✅',
            linkCopiedDesc: 'ܡܨܝܬ ܗܫܐ ܠܫܕܪܘ ܐܣܪܐ ܕܦܐܬܟ ܠܝܠܘܦ̈ܐ.',
            shareBoxTitle: 'ܐܣܪܐ ܕܦܐܬܟ ܓܘܢܝܬܐ ܠܦܪܣܐ',
            copyShortBtn: 'ܢܣܟ',
            socialHeading: 'ܐܣܪ̈ܐ ܕܣܘܫܝܐܠ ܡܝܕܝܐ (ܒܠܚܘܕ ܨܘܪ̈ܬܐ ܡܬܚܙܝܢ)',
            socialHint: 'ܟܬܘܒ ܐܣܪ̈ܝܟ؛ ܠܣܥܘܪ̈ܐ ܒܠܚܘܕ ܨܘܪ̈ܬܐ ܕܣܘܫܝܐܠ ܡܬܚܙܝܢ.',
            statViews: 'ܚܙܝܬ̈ܐ ܕܝܠܘ̈ܦܐ',
            statVideos: 'ܚܙܘܢ̈ܐ ܕܝܘܬܝܘܒ',
            statQuizzes: 'ܫܘܐܠ̈ܐ ܕܓܒܝܬܐ',
            statMalzamas: 'ܟܬܝܒ̈ܬܐ ܘܡܠܙܡ̈ܐ',
            tabAi: 'ܡܥܕܪܢܐ ܕ Gemini AI',
            tabMalzama: 'ܡܠܙܡܬܐ / PPTX / HTML',
            tabVideo: 'ܚܙܘܢܐ ܕܝܘܬܝܘܒ',
            tabQuiz: 'ܫܘܐܠ̈ܐ',
            tabFlashcards: 'ܦܬܩ̈ܐ ܕܝܘܠܦܢܐ',
            tabMyItems: 'ܡܠܘܐ̈ܝ',
            tabGdrive: 'ܓܘܓܠ ܕܪܐܝܒ',
            secCreate: 'ܦܣܘܩܐ ܕܥܒܕܐ',
            secContent: 'ܡܠܘܐ̈ܝ ܘܦܝܠ̈ܐ',
            secAccount: 'ܚܘܫܒܢܐ ܘܦܪܘܦܝܠܐ',
            accCardTitle: 'ܛܟܣܐ ܕܚܘܫܒܢܐ ܘ AI',
            accBtnSocial: 'ܐܣܪ̈ܐ ܚܒܪ̈ܝܐ',
            accBtnAi: 'ܩܠܝܕܐ ܕ API',
            profTabBasic: 'ܡܘܕܥܢܘܬܐ',
            profTabSocial: 'ܐܣܪ̈ܐ ܚܒܪ̈ܝܐ',
            profTabAi: 'ܛܟܣܐ ܕ AI',
            noticeStrong: 'ܛܟܣܐ ܕܩܒܠܬܐ:',
            noticeBody: 'ܟܠ ܚܙܘܢܐ ܐܘ ܫܘܐܠܐ ܐܘ ܡܠܙܡܬܐ ܡܬܢܛܪܐ ܒܠܚܘܕ ܒܠܫܢܐ ܕܐܬܦܪܫ.',
            statusApproved: 'ܡܩܒܠܐ',
            statusRejected: 'ܡܣܠܝܐ',
            statusPending: 'ܒܣܒܪܐ',
            emptySubmissions: 'ܠܝܬ ܡܠܘܐ̈ܐ ܒܗܢܐ ܠܫܢܐ ܥܕܟܝܠ.',
            invalidYoutube: 'ܒܒܥܘ ܟܬܘܒ ܐܣܪܐ ܬܪܝܨܐ ܕܝܘܬܝܘܒ.',
            driveAuthConfirm: 'ܥܠܠܐ ܒܓܘܓܠ ܐܠܨܝܐ ܝܠܗ. ܒܥܝܬ ܕܬܥܘܠ؟',
            scopeDeniedTitle: 'ܠܝܬ ܫܘܠܛܢܐ',
            scopeDeniedMsg: 'ܠܝܬ ܠܟ ܫܘܠܛܢܐ ܠܦܪܣܐ ܒܗܢܐ ܣܕܪܐ.',
            filterAll: 'ܟܠ',
            filterPending: 'ܒܣܒܪܐ',
            filterApproved: 'ܡܩܒܠܐ',
            selectPublishLangPh: '-- ܦܪܘܫ ܠܫܢܐ ܕܦܪܣܐ --',
            cfEmpty: 'ܠܝܬ ܕܪ̈ܫܐ ܒܗܢܐ ܠܫܢܐ ܥܕܟܝܠ.',
            cfCountSuffix: 'ܕܪ̈ܫܐ ܒܗܢܐ ܠܫܢܐ ܒܣܪܒܪ',
            viewBtn: 'ܚܙܝܬܐ',
            editBtn: 'ܫܘܚܠܦܐ',
            deleteBtn: 'ܠܚܝܐ',
            defaultTeacher: 'ܡܠܦܢܐ',
            defaultAdmin: 'ܡܕܒܪܢܐ ܓܘܢܝܐ',
            newTeacher: 'ܡܠܦܢܐ ܚܕܬܐ',
            defaultBioAdmin: 'ܡܕܒܪܢܐ ܓܘܢܝܐ',
            defaultBioTeacher: 'ܡܠܦܢܐ',
            superAdminScope: 'ܫܘܠܛܢܐ: ܟܠܗܘܢ ܣܕܪ̈ܐ ܕܡܕܪܫܬܐ + ܟܠܗܘܢ ܦܣ̈ܝܐ ܕܒܝܬ ܨܘܒܐ',
            gateRejectedTitle: 'ܒܥܘܬܟ ܐܬܕܚܝܬ',
            gatePendingTitle: 'ܚܘܫܒܢܟ ܒܣܒܪܐ ܕܩܒܠܬܐ ܕܡܕܒܪܢܐ ⏳',
            gateDescHtml: 'ܠܦܬܚܐ ܕܦܐܬܐ ܕܡܠܦܢܐ، ܒܒܥܘ ܫܕܪ ܐܓܪܬܐ ܒܘܐܬܣܐܦ ܐܘ ܬܠܝܓܪܐܡ ܠܡܕܒܪܢܐ (<strong>07501990353</strong>).',
            gateWhatsapp: 'ܘܐܬܣܐܦ',
            gateTelegram: 'ܬܠܝܓܪܐܡ',
            gateHome: 'ܕܥܪܬܐ ܠܦܐܬܐ ܪܫܝܬܐ',
            gateWaLine1: 'ܫܠܡܐ، ܒܥܢܐ ܥܠܠܐ ܐܝܟ ܡܠܦܢܐ:',
            gateWaName: 'ܫܡܐ',
            gateWaSubject: 'ܡܠܘܐܐ',
            gateWaPhone: 'ܡܢܝܢܐ ܕܬܠܝܦܘܢ',
            gateWaCode: 'ܪܡܙܐ ܕܒܥܘܬܐ',
            gateWaFooter: 'ܒܒܥܘ ܩܒܘܠ ܚܘܫܒܢܝ ܐܝܟ ܡܠܦܢܐ. ܬܘܕܝ!',
            noGradesApproved: 'ܠܝܬ ܣܕܪ̈ܐ ܡܩܒܠ̈ܐ',
            noUnisApproved: 'ܠܝܬ ܒܝܬ ܨܘܒ̈ܐ ܡܩܒܠ̈ܐ',
            noDeptsApproved: 'ܠܝܬ ܦܣ̈ܝܐ ܡܩܒܠ̈ܐ',
            noStagesApproved: 'ܠܝܬ ܕܪ̈ܓܐ ܡܩܒܠ̈ܐ',
            allStagesOpt: 'ܟܠܗܘܢ ܕܪ̈ܓܐ',
            stagePrefix: 'ܕܪܓܐ',
            addCustomSubOpt: '+ ܬܘܣܦܬܐ ܕܡܠܘܐܐ ܚܕܬܐ...',
            addOtherSubOpt: '+ ܟܬܘܒ ܡܠܘܐܐ ܐܚܪܢܐ...',
            addStageSubBtn: 'ܢܛܪ ܡܠܘܐܐ ܒܗܢܐ ܕܪܓܐ',
            stageSubSavedTitle: 'ܡܠܘܐܐ ܐܬܬܘܣܦ! ✅',
            stageSubSavedDesc: '({0}) ܐܬܟܬܒ ܠܕܪܓܐ {1}.',
            customSubFallback: 'ܡܠܘܐܐ ܕܝܠܢܝܐ',
            allWord: 'ܟܠ',
            fmtHtml: 'ܦܪܘܫ ܠܦܐܬܐ ܕ HTML (.html, .htm)',
            fmtPptx: 'ܦܪܘܫ ܠܦܝܠܐ ܕ PowerPoint (.pptx, .ppt)',
            fmtImage: 'ܦܪܘܫ ܠܨܘܪܬܐ (.jpg, .png, .webp)',
            fmtPdf: 'ܦܪܘܫ ܠܦܝܠܐ ܕ PDF (.pdf)',
            dropzoneReset: 'ܢܩܘܫ ܠܦܪܫܐ ܕܦܝܠܐ (PDF, PPTX, HTML, ܨܘܪܬܐ)',
            fileSelectedPrefix: 'ܦܝܠܐ ܐܬܦܪܫ:',
            fileStartUpload: 'ܫܘܪܝܐ ܕܡܣܩܬܐ ܕܦܝܠܐ...',
            filePrepPct: 'ܛܝܒܘܬܐ ܕܦܝܠܐ: {0}%',
            fileReadingPct: 'ܩܪܝܬܐ ܕܦܝܠܐ: {0}%',
            fileReady: 'ܦܝܠܐ ܛܝܒܐ ܝܠܗ ܠܡܣܩܬܐ: 100% ✅',
            fileReadyAi: 'ܦܝܠܐ ܐܬܡܣܩ ܒܟܫܝܪܘܬܐ: 100% ✅',
            fileReadErr: 'ܦܘܕܐ ܗܘܐ ܒܩܪܝܬܐ ܕܦܝܠܐ',
            missingFileOrUrl: 'ܒܒܥܘ ܦܪܘܫ ܦܝܠܐ ܐܘ ܟܬܘܒ ܫܡܐ ܘܟܪܝܘܬܐ ܐܘ ܐܣܪܐ.',
            loginRequiredTitle: 'ܥܠܠܐ ܐܠܨܝܐ ܝܠܗ',
            loginRequiredMsg: 'ܒܒܥܘ ܥܘܠ ܩܕܡܝܬ ܠܡܣܩܬܐ ܕܦܝܠ̈ܐ ܥܠ Cloudflare.',
            cfUploadingBtn: 'ܡܣܩܬܐ ܥܠ Cloudflare...',
            cfUploadingStatus: 'ܡܣܩܬܐ ܠܣܪܒܪ ܕ Cloudflare...',
            cfUploadingPct: 'ܡܣܩܬܐ ܥܠ Cloudflare: {0}%',
            cfLinkPrefix: 'ܐܣܪܐ:',
            cfUploadErrFallback: 'ܦܘܕܐ ܗܘܐ ܒܡܣܩܬܐ ܕܦܝܠܐ.',
            cfAuthErrTitle: 'ܡܠܬ ܥܒܪܐ ܐܘ ܫܘܠܛܢܐ ܦܘܕܝܐ ܝܠܗ (401)',
            cfUploadErrTitle: 'ܡܣܩܬܐ ܠܐ ܐܬܡܨܝܬ',
            cfUploadedTitle: 'ܕܪܫܐ ܐܬܡܣܩ ܥܠ Cloudflare! ✅',
            cfUploadedDesc: 'ܕܪܫܐ ܘܦܝܠܐ ܐܬܢܛܪܘ ܥܠ ܣܪܒܪ.',
            linkSentTitle: 'ܐܣܪܐ ܐܫܬܕܪ ܒܟܫܝܪܘܬܐ! ✅',
            linkSentDesc: 'ܐܫܬܕܪ ܠܡܕܒܪܢܐ ܓܘܢܝܐ.',
            vidSentDriveTitle: 'ܚܙܘܢܐ ܐܫܬܕܪ ܘܐܬܢܛܪ ܒܓܘܓܠ ܕܪܐܝܒ! ☁️✅',
            vidSentDriveDesc: 'ܕܪܫܐ ܕܝܘܬܝܘܒ ܐܬܢܛܪ ܒܓܘܓܠ ܕܪܐܝܒ.',
            vidSentTitle: 'ܚܙܘܢܐ ܐܫܬܕܪ ܒܟܫܝܪܘܬܐ! ✅',
            vidSentDesc: 'ܕܪܫܐ ܕܚܙܘܢܐ ܐܬܟܬܒ ܒܦܣܝܐ ܦܪܝܫܐ.',
            quizSentDriveTitle: 'ܫܘܐܠܐ ܐܫܬܕܪ ܘܐܬܢܛܪ ܒܓܘܓܠ ܕܪܐܝܒ! ☁️✅',
            quizSentDriveDesc: 'ܫܘܐܠܐ ܐܬܢܛܪ ܒܓܘܓܠ ܕܪܐܝܒ.',
            quizSentTitle: 'ܫܘܐܠܐ ܐܫܬܕܪ ܒܟܫܝܪܘܬܐ! ✅',
            quizSentDesc: 'ܫܘܐܠܐ ܐܬܢܛܪ ܒܟܫܝܪܘܬܐ.',
            typeVideo: 'ܚܙܘܢܐ',
            typeQuiz: 'ܫܘܐܠܐ',
            typeFlashcard: 'ܦܬܩܐ ܕܝܘܠܦܢܐ',
            typeDoc: 'ܟܬܝܒܬܐ',
            delConfirmTitle: 'ܫܪܪܬܐ ܕܠܚܝܐ',
            delConfirmMsg: 'ܫܪܝܪܐ ܝܘܬ ܕܒܥܝܬ ܠܠܚܝܐ ܕܗܢܐ ܡܠܘܐܐ؟',
            delCancel: 'ܠܐ',
            delOk: 'ܐܝܢ، ܠܚܝ',
            delSuccess: 'ܡܠܘܐܐ ܐܬܠܚܝ ܒܟܫܝܪܘܬܐ.',
            delFail: 'ܠܚܝܐ ܠܐ ܐܬܡܨܝ.',
            htmlEmptyTitle: 'ܦܐܬܐ ܕ HTML',
            htmlEmptyDesc: 'ܚܒܝܫܘܬܐ ܕܦܝܠܐ HTML ܣܦܝܩܬܐ ܝܠܗ.',
            pptxLabel: 'ܦܝܠܐ ܕ PowerPoint',
            pptxDownload: 'ܡܚܬܬܐ',
            aiModelLabel: 'ܡܘܕܝܠ ܕܗܘܢܐ ܡܨܢܥܐ:',
            aiCustomKeyBadge: 'ܩܠܝܕܐ ܕܝܠܢܝܐ ✓',
            aiCustomKeyActive: 'ܩܠܝܕܐ ܕܝܠܢܝܐ ܦܥܠܢܐ ✓',
            aiServerKeyActive: 'ܩܠܝܕܐ ܓܘܢܝܐ ܕܣܪܒܪ',
            profileSavedTitle: 'ܦܐܬܐ ܘܛܘܝܒ̈ܐ ܕ AI ܐܬܢܛܪܘ ✅',
            profileSavedDesc: 'ܩܠܝܕܐ ܕ API ܘܡܘܕܝܠܟ ܒܕ ܡܬܦܠܚܝܢ ܒܟܠ ܐܡܪ̈ܐ ܕ AI.',
            aiStatus1: 'ܒܨܝܐ ܕܦܝܠܐ ܘܡܡܠܠܐ ܒܝܕ Gemini (25%)...',
            aiStatus2: 'ܬܪܨܬܐ ܕܦܐܬܐ HTML ܥܡ ܙܘܥ̈ܐ (50%)...',
            aiStatus3: 'ܛܝܒܘܬܐ ܕ {0} ܫܘܐܠ̈ܐ ܚܕ̈ܬܐ ܥܡ ܦܫܩܐ (75%)...',
            aiStatus4: 'ܫܠܡܘܬܐ ܕܣܕܪܬܐ ܐܚܪܝܬܐ (95%)...',
            aiServerErr: 'ܣܪܒܪ ܐܗܦܟ ܦܘܕܐ {0}',
            aiMetaLangPrefix: 'ܠܫܢܐ:',
            aiErrTitle: 'ܦܘܕܐ ܒܒܪܝܬܐ ܕ AI',
            aiErrRetry: 'ܒܒܥܘ ܢܣܝ ܬܢܝܢܘܬ',
            aiEmptyQuizzes: 'ܠܐ ܐܬܒܪܝܘ ܫܘܐܠ̈ܐ.',
            aiCorrectAnswer: 'ܦܘܢܝܐ ܬܪܝܨܐ',
            aiQuestionIdx: 'ܫܘܐܠܐ {0}',
            aiDifficultyMed: 'ܡܨܥܝܐ',
            aiExplanationLbl: 'ܦܫܩܐ ܕܦܘܢܝܐ:',
            aiSavedBothDesc: 'Presentation ܘ {0} ܫܘܐܠ̈ܐ ܐܬܬܘܣܦܘ ܠ ({1}) ✅',
            aiSavedPptDesc: 'Presentation ܐܬܢܛܪ ܒܟܫܝܪܘܬܐ! ✅',
            aiSavedQuizzesDesc: '{0} ܫܘܐܠ̈ܐ ܐܬܢܛܪܘ ܒܟܫܝܪܘܬܐ! ✅',
            unknownSize: 'ܠܐ ܝܕܝܥܐ',
            driveTypeFile: 'ܦܝܠܐ',
            driveTypeSlide: 'PowerPoint / ܫܟ̈ܠܐ',
            driveTypeDoc: 'ܟܬܝܒܬܐ',
            driveTypeImage: 'ܨܘܪܬܐ',
            driveRestoreBtn: 'ܐܗܦܟ ܠ Cloudflare',
            driveRestoringBtn: 'ܡܗܦܟ...',
            driveRestoreDone: 'ܕܪܫܐ ({0}) ܐܬܗܦܟ ܡܢ Google Drive! ✅',
            driveUseAiBtn: 'ܦܠܚ ܒ Gemini AI',
            driveDownloadingBtn: 'ܡܚܬ...',
            driveAiLoaded: 'ܦܝܠܐ ({0}) ܐܬܡܣܩ ܠ Gemini AI! ✅',
            driveAiIdeaPrefix: 'ܒܪܝ ܕܪܫܐ ܥܠ:',
            driveAsMalzamaBtn: 'ܐܝܟ ܡܠܙܡܬܐ',
            driveMalzamaReady: 'ܦܝܠܐ ({0}) ܡܛܝܒ ܠܡܠܙܡܬܐ!',
            driveOpenBtn: 'ܦܬܘܚ ܒ Drive',
            driveDelTitle: 'ܫܪܪܬܐ ܕܠܚܝܐ ܡܢ Google Drive',
            driveDelMsg: 'ܫܪܝܪܐ ܝܘܬ ܕܒܥܝܬ ܠܠܚܝܐ ܕܗܢܐ ܦܝܠܐ ܠܥܠܡ ܡܢ Google Drive؟',
            driveDelSuccess: 'ܦܝܠܐ ({0}) ܐܬܠܚܝ ܡܢ Google Drive.',
            driveLoadErr: 'ܦܘܕܐ ܒܛܥܢܬܐ ܕܦܝܠ̈ܐ ܕ Drive:',
            driveDefaultEmail: 'ܓܘܓܠ ܕܪܐܝܒ',
            driveNotReady: 'ܛܟܣܐ ܕ Google Drive ܠܐ ܝܠܗ ܡܛܝܒܐ.',
            driveSignedIn: 'ܐܬܐܣܪ ܒܓܘܓܠ ܕܪܐܝܒ ܒܟܫܝܪܘܬܐ!',
            driveSignedOut: 'ܢܦܩܬ ܡܢ Google Drive.',
            driveBackupBtn: 'ܢܛܘܪ ܟܠ ܠ Drive',
            driveBackupDone: '{0} ܕܪ̈ܫܐ ܐܬܢܛܪܘ ܒ Google Drive ✅',
            driveRestoreAllBtn: 'ܐܗܦܟ ܟܠ ܦܝܠ̈ܐ ܡܢ Drive',
            driveRestoreAllDone: '{0} ܦܝܠ̈ܐ ܐܬܗܦܟܘ ✅',
            driveNoNewFiles: 'ܠܝܬ ܦܝܠ̈ܐ ܚܕ̈ܬܐ.',
            driveUploadingFile: 'ܡܣܩܬܐ ܕ ({0}) ܠ Google Drive...',
            driveUploadDesc: 'ܡܠܘܐܐ ܕܝܘܠܦܢܐ',
            driveUploadSuccess: 'ܦܝܠܐ ({0}) ܐܬܢܛܪ ܒ Google Drive!',
            driveNoPptReady: 'ܠܝܬ ܡܕܡ ܡܛܝܒܐ!',
            driveSavingPpt: 'ܐܬܢܛܪ ܒ Google Drive ({0}) ✅',
            drivePptDesc: 'Presentation - ܡܠܘܐܐ: {0} - ܣܕܪܐ: {1}',
            driveSendBtn: 'ܫܕܪ ܠ Drive',
            driveSaveAiBtn: 'ܢܛܘܪ ܒ Google Drive',
            fcReadyCount: '{0} ܦܬܩ̈ܐ ܡܛܝܒ̈ܐ',
            fcDelBtn: 'ܠܚܝ',
            fcFrontPh: 'ܦܐܬܐ ܩܕܡܝܬܐ',
            fcBackPh: 'ܦܐܬܐ ܒܬܪܝܬܐ',
            fcFileRead: 'ܦܝܠܐ ({0}) ܐܬܩܪܝ. ܫܚܠܦ ܗܫܐ!',
            fcAiWorking: 'AI ܦܠܚ ܠܒܪܝܬܐ ܕܦܬܩ̈ܐ...',
            fcAiFail: 'ܒܪܝܬܐ ܠܐ ܐܬܡܨܝܬ',
            fcAiEmpty: 'ܠܐ ܐܬܢܦܩܘ ܦܬܩ̈ܐ.',
            fcAiDone: '{0} ܦܬܩ̈ܐ ܐܬܛܝܒܘ! ✅',
            fcNoCode: 'ܒܒܥܘ ܡܣܩ ܦܝܠܐ ܕܪܡܙܐ ܐܘ ܟܬܘܒ ܩܕܡܝܬ.',
            fcParseEmpty: 'ܒܒܥܘ ܟܬܘܒ ܪܡܙܐ ܐܘ ܡܣܩ ܦܝܠܐ.',
            fcParseFail: 'ܪܡܙܐ ܠܐ ܐܬܝܕܥ — ܢܩܘܫ ܥܠ "ܫܚܠܦ ܒ AI"!',
            fcParseDone: '{0} ܦܬܩ̈ܐ ܐܬܫܚܠܦܘ ܡܢ ܪܡܙܐ! ✅',
            fcNoValid: 'ܠܝܬ ܦܬܩ̈ܐ ܬܪܝܨ̈ܐ.',
            fcSavedTitle: '{0} ܦܬܩ̈ܐ ܐܬܢܛܪܘ! ✅',
            fcSavedApproved: 'ܐܬܦܪܣܘ ܒܡܠܘܐܐ ܒܟܫܝܪܘܬܐ.',
            fcSavedPending: 'ܐܫܬܕܪܘ ܠܡܕܒܪܢܐ ܠܩܒܠܬܐ.',
            fcSingleSavedTitle: 'ܦܬܩܐ ܐܬܢܛܪ ܒܟܫܝܪܘܬܐ! ✅',
            fcSingleApproved: 'ܐܬܦܪܣ ܒܡܠܘܐܐ.',
            fcSinglePending: 'ܐܫܬܕܪ ܠܩܒܠܬܐ.',
            qzReadyCount: '{0} ܫܘܐܠ̈ܐ ܡܛܝܒ̈ܐ',
            qzItemPrefix: 'ܫܘܐܠܐ #{0}',
            qzFileRead: 'ܦܝܠܐ ({0}) ܐܬܩܪܝ!',
            qzAiWorking: 'AI ܦܠܚ ܠܛܝܒܘܬܐ ܕܫܘܐܠ̈ܐ...',
            qzAiEmpty: 'ܠܐ ܐܬܢܦܩܘ ܫܘܐܠ̈ܐ.',
            qzAiDone: '{0} ܫܘܐܠ̈ܐ ܐܬܛܝܒܘ! ✅',
            qzParseDone: '{0} ܫܘܐܠ̈ܐ ܐܬܫܚܠܦܘ ܡܢ ܪܡܙܐ! ✅',
            qzNoValid: 'ܠܝܬ ܫܘܐܠ̈ܐ ܬܪܝܨ̈ܐ.',
            qzSavedTitle: '{0} ܫܘܐܠ̈ܐ ܐܬܢܛܪܘ! ✅',
            plHeading: 'ܡܝܬܝܬܐ ܕܟܠܗܘܢ ܚܙܘܢ̈ܐ ܡܢ YouTube Playlist',
            plScopeHint: 'ܣܕܪܐ ܘܡܠܘܐܐ ܘܠܫܢܐ ܡܢ ܠܥܠ ܡܬܦܠܚܝܢ ܠܟܠܗܘܢ',
            plFetchBtn: 'ܐܝܬܝ ܟܠ ܚܙܘܢ̈ܐ',
            plFetching: 'ܡܝܬܐ ܟܠܗܘܢ ܚܙܘܢ̈ܐ ܥܡ ܫܡܗ̈ܐ ܘܦܫܩ̈ܐ...',
            plInvalidUrl: 'ܒܒܥܘ ܟܬܘܒ ܐܣܪܐ ܬܪܝܨܐ ܕ Playlist (list=...).',
            plEmptyErr: 'ܠܐ ܐܫܬܟܚܘ ܚܙܘܢ̈ܐ ܒܗܢܐ Playlist.',
            plFetchErr: 'ܦܘܕܐ ܗܘܐ ܒܡܝܬܝܬܐ ܕ Playlist.',
            plSummary: '{0} ܚܙܘܢ̈ܐ ܐܬܡܝܬܝܘ ܥܡ ܫܡܗ̈ܐ ܘܦܫܩ̈ܐ',
            plSelectAll: 'ܓܒܝ ܟܠܗܘܢ',
            plSelectedCount: '{0} / {1} ܓܒܝ̈ܐ',
            plBulkChapterPh: 'ܦܣܘܩܐ ܠܟܠܗܘܢ ܚܙܘܢ̈ܐ',
            plApplyChapterBtn: 'ܣܝܡ ܠܟܠܗܘܢ',
            plChapterApplied: 'ܫܡܐ ܕܦܣܘܩܐ ܐܬܣܝܡ ܥܠ ܟܠܗܘܢ ✅',
            plCardChapterPh: 'ܦܣܘܩܐ...',
            plCardTitleLbl: 'ܫܡܐ ܕܚܙܘܢܐ',
            plCardChapterLbl: 'ܦܣܘܩܐ',
            plCardDescLbl: 'ܦܫܩܐ / ܪܫܡܐ',
            plCardDescPh: 'ܦܫܩܐ ܕܚܙܘܢܐ...',
            plRemoveBtn: 'ܠܚܝ',
            plPublishAllBtn: 'ܦܪܘܣ ܟܠܗܘܢ ܚܙܘܢ̈ܐ ܒܚܕ ܢܩܫܐ',
            plClearBtn: 'ܣܦܩ',
            plNoSelected: 'ܒܒܥܘ ܓܒܝ ܚܕ ܚܙܘܢܐ ܥܡ ܫܡܐ.',
            plPublishedTitle: '{0} ܚܙܘܢ̈ܐ ܐܬܦܪܣܘ ܒܚܕ ܢܩܫܐ! ✅',
            plPublishedApproved: 'ܟܠܗܘܢ ܚܙܘܢ̈ܐ ܐܬܦܪܣܘ ܒܡܠܘܐܐ.',
            plPublishedPending: 'ܟܠܗܘܢ ܚܙܘܢ̈ܐ ܐܫܬܕܪܘ ܠܡܕܒܪܢܐ.',
            plSingleSubheading: 'ܐܘ ܬܘܣܦ ܚܕ ܚܙܘܢܐ ܒܠܚܘܕ',
            vidDescLbl: 'ܦܫܩܐ ܕܚܙܘܢܐ (ܨܒܝܢܝܐ)',
            vidDescPh: 'ܟܬܘܒ ܟܪܝܘܬܐ ܥܠ ܚܙܘܢܐ...',
            plDetectedRedirect: 'ܐܣܪܐ ܕ Playlist ܐܬܝܕܥ — ܟܠ ܚܙܘܢ̈ܐ ܡܝܬܝܢ...'
        }
    };

    function tdt(key, ...args) {
        const lang = getActiveAppLang();
        const dict = TD_UI[lang] || TD_UI.ku_ba;
        let out = (dict && dict[key] !== undefined) ? dict[key] : (TD_UI.ku_ba[key] || key);
        if (args && args.length > 0) {
            args.forEach((arg, idx) => {
                out = out.split('{' + idx + '}').join(String(arg ?? ''));
            });
        }
        return out;
    }

    function getLocaleTag() {
        const l = getActiveAppLang();
        if (l === 'en') return 'en-US';
        if (l === 'ar' || l === 'syr') return 'ar-IQ';
        if (l === 'ku_so') return 'ckb-IQ';
        return 'ku';
    }

    function locSys(val) {
        return typeof window.localizeSystemValue === 'function'
            ? window.localizeSystemValue(val, getActiveAppLang())
            : val;
    }

    function locSub(val) {
        return typeof window.localizeSubjectName === 'function'
            ? window.localizeSubjectName(val, getActiveAppLang())
            : val;
    }

    function locUniv(val) {
        return typeof window.localizeUniversityText === 'function'
            ? window.localizeUniversityText(val, getActiveAppLang())
            : val;
    }

    // 1. Check or Initialize Current Teacher (Strictly match active logged-in account)
    const cfAuthUser = window.CloudflareLessons ? window.CloudflareLessons.getCurrentUser() : null;
    let storedProfile = null;
    let storedAppUser = null;
    try {
        storedProfile = JSON.parse(localStorage.getItem('app_user_profile') || 'null');
        storedAppUser = JSON.parse(localStorage.getItem('app_logged_in_user') || 'null');
    } catch (e) {}

    let currentTeacher = dataStore.getCurrentTeacher();
    const isSuperAdmin = dataStore.isCurrentUserSuperAdmin();

    const isGuestUserSession = !isSuperAdmin && (
        dataStore.getUserRole() === 'guest' ||
        (storedProfile && (storedProfile.role === 'guest' || storedProfile.isGuest === true)) ||
        (storedAppUser && storedAppUser.isGuest === true) ||
        (!cfAuthUser && dataStore.getUserRole() !== 'teacher' && dataStore.getUserRole() !== 'super_admin')
    );
    const isStudentCfSession = !isSuperAdmin && Boolean(cfAuthUser && cfAuthUser.role === 'student');
    if (isGuestUserSession || isStudentCfSession) {
        window.location.replace('index.html');
        return;
    }

    function findTeacherRecord(cfUser) {
        const all = dataStore.getAllTeachers ? dataStore.getAllTeachers() : [];
        if (!Array.isArray(all)) return null;
        const uid = cfUser && cfUser.id ? String(cfUser.id) : '';
        const uname = cfUser && cfUser.username ? String(cfUser.username).trim().toLowerCase() : '';
        const uemail = (storedAppUser && storedAppUser.email) ? String(storedAppUser.email).trim().toLowerCase() : '';
        return all.find(t =>
            (uid && (String(t.id || '') === uid || String(t.cfUserId || '') === uid)) ||
            (uname && ((t.username && String(t.username).trim().toLowerCase() === uname) || (t.email && String(t.email).trim().toLowerCase() === uname))) ||
            (uemail && t.email && String(t.email).trim().toLowerCase() === uemail)
        ) || null;
    }

    if (cfAuthUser && (cfAuthUser.role === 'teacher' || cfAuthUser.role === 'admin')) {
        const lowerU = String(cfAuthUser.username || '').trim().toLowerCase();
        const isPrimaryHussein = lowerU === 'hussein' || lowerU === 'hussein23' || cfAuthUser.role === 'admin';
        const existingLocal = isPrimaryHussein
            ? (dataStore.getTeacherById('t_hussein') || findTeacherRecord(cfAuthUser))
            : (findTeacherRecord(cfAuthUser) || ((currentTeacher && String(currentTeacher.id) === String(cfAuthUser.id)) ? currentTeacher : null));
        const lookupId = (existingLocal && existingLocal.id) || (isPrimaryHussein ? 't_hussein' : String(cfAuthUser.id || ''));
        const fallbackTeacherLogo = (window.AvatarPresets && window.AvatarPresets.getDefaultAvatar('teacher')) || '';
        const cfSettings = (cfAuthUser.settings && typeof cfAuthUser.settings === 'object') ? cfAuthUser.settings : {};
        const isGenName = (val) => (typeof dataStore.isGenericAdminName === 'function')
            ? dataStore.isGenericAdminName(val)
            : (!val || ['admin', 'super admin', 'superadmin', 'administrator', 'ئەدمین', 'ئەدمینێ گشتی', 'ئەدمینی گشتی', 'مدير', 'المشرف', 'المشرف العام', 'مشرف'].includes(String(val).trim().toLowerCase()));
        const pickTeacherName = (...candidates) => {
            for (const c of candidates) {
                if (c && !isGenName(c)) return String(c).trim();
            }
            return tdt('defaultTeacher');
        };
        const syncedName = pickTeacherName(
            cfSettings.teacherDisplayName,
            storedProfile && storedProfile.name,
            existingLocal && existingLocal.name,
            cfAuthUser.full_name,
            cfAuthUser.username
        );
        const syncedAvatar = (cfAuthUser.settings && cfAuthUser.settings.avatar) || (storedProfile && storedProfile.avatar) || (existingLocal && existingLocal.avatar) || fallbackTeacherLogo;

        const allDeptsList = (typeof dataStore.getUniversityDepartments === 'function')
            ? dataStore.getUniversityDepartments()
            : (window.UNIVERSITY_DEPARTMENTS || []);

        let resolvedDepts = isSuperAdmin
            ? allDeptsList.map(d => d.id)
            : ((existingLocal && Array.isArray(existingLocal.departments))
                ? existingLocal.departments.map(String)
                : (Array.isArray(cfSettings.departments) ? cfSettings.departments.map(String) : []));
        let resolvedGrades = isSuperAdmin
            ? ['kg', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', 'univ']
            : ((existingLocal && Array.isArray(existingLocal.grades))
                ? existingLocal.grades.map(String)
                : (Array.isArray(cfSettings.grades) ? cfSettings.grades.map(String) : (resolvedDepts.length > 0 ? ['univ'] : ['10', '11', '12'])));
        if (!isSuperAdmin && resolvedDepts.length > 0 && !resolvedGrades.includes('univ')) {
            resolvedGrades = [...resolvedGrades, 'univ'];
        }
        const resolvedStages = isSuperAdmin
            ? ['1', '2', '3', '4', '5', '6']
            : ((existingLocal && Array.isArray(existingLocal.stages))
                ? existingLocal.stages.map(String)
                : (Array.isArray(cfSettings.stages) ? cfSettings.stages.map(String) : []));

        const cfStatus = String(cfAuthUser.status || '').toLowerCase();
        const localStatus = existingLocal ? String(existingLocal.status || '').toLowerCase() : '';
        let resolvedStatus = 'pending';
        if (isSuperAdmin || isPrimaryHussein || cfAuthUser.role === 'admin') {
            resolvedStatus = 'approved';
        } else if (cfStatus === 'rejected' || localStatus === 'rejected') {
            resolvedStatus = 'rejected';
        } else if (cfStatus === 'approved' || localStatus === 'approved') {
            resolvedStatus = 'approved';
        }

        currentTeacher = Object.assign({}, existingLocal || {}, {
            id: lookupId,
            cfUserId: String(cfAuthUser.id || (existingLocal && existingLocal.cfUserId) || ''),
            name: syncedName,
            username: cfAuthUser.username,
            avatar: syncedAvatar,
            subject: (existingLocal && existingLocal.subject) || cfSettings.subject || (storedProfile && storedProfile.subject) || 'کیمیا (Chemistry)',
            bio: (storedProfile && !isGenName(storedProfile.bio) && storedProfile.bio) || (existingLocal && !isGenName(existingLocal.bio) && existingLocal.bio) || tdt('defaultBioTeacher'),
            institutionType: isSuperAdmin ? 'all' : ((existingLocal && existingLocal.institutionType) || cfSettings.institutionType || 'school'),
            grades: resolvedGrades,
            departments: resolvedDepts,
            stages: resolvedStages,
            canAddDeptSubjects: isSuperAdmin ? true : (existingLocal && existingLocal.canAddDeptSubjects !== undefined
                ? existingLocal.canAddDeptSubjects
                : (cfSettings.canAddDeptSubjects !== undefined ? cfSettings.canAddDeptSubjects : true)),
            lang: cfSettings.lang || (existingLocal && existingLocal.lang) || dataStore.getActiveLanguage(),
            socialLinks: (existingLocal && existingLocal.socialLinks && Object.keys(existingLocal.socialLinks).length > 0)
                ? existingLocal.socialLinks
                : ((cfSettings.socialLinks && typeof cfSettings.socialLinks === 'object') ? cfSettings.socialLinks : {}),
            autoPublish: isSuperAdmin ? true : (
                cfAuthUser.autoPublish !== undefined
                    ? Boolean(cfAuthUser.autoPublish)
                    : (cfSettings.autoPublish !== undefined
                        ? Boolean(cfSettings.autoPublish)
                        : Boolean(existingLocal && existingLocal.autoPublish))
            ),
            status: resolvedStatus
        });
        dataStore.setCurrentTeacher(currentTeacher);
    } else if (currentTeacher && currentTeacher.id) {
        const latestRec = dataStore.getTeacherById(currentTeacher.id);
        if (latestRec) {
            currentTeacher = Object.assign({}, latestRec, {
                name: (storedProfile && storedProfile.name) || latestRec.name,
                avatar: (storedProfile && storedProfile.avatar) || latestRec.avatar
            });
            dataStore.setCurrentTeacher(currentTeacher);
        }
    }

    function getCanDirectPublish() {
        if (isSuperAdmin) return true;
        if (currentTeacher && currentTeacher.autoPublish === true) return true;
        if (cfAuthUser && (cfAuthUser.autoPublish === true || (cfAuthUser.settings && cfAuthUser.settings.autoPublish === true))) return true;
        return Boolean(dataStore && dataStore.canAutoApprove && dataStore.canAutoApprove());
    }

    async function runTeacherSubmissionAiCheck(item, type, opts = {}) {
        if (!item || item.status === 'approved') return;
        try {
            const res = await fetch('/api/ai/moderate-submission', {
                method: 'POST',
                headers: getAuthHeaders(true),
                body: JSON.stringify({ item: Object.assign({ type }, item) })
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok || !data.success) return;
            const meta = {
                decision: data.approved ? 'approved' : 'flagged',
                category: String(data.category || (data.approved ? 'clean' : 'incomplete')),
                reasonKu: String(data.reasonKu || '').trim(),
                checkedAt: Date.now()
            };
            if (data.approved) {
                if (typeof dataStore.approveItem === 'function') {
                    dataStore.approveItem(item.id, type, '🤖 AI Moderation Robot', meta);
                }
                if (!opts.silent && typeof refreshTeacherProfileUI === 'function') refreshTeacherProfileUI();
                if (!opts.silent && typeof showSubmissionToast === 'function') {
                    showSubmissionToast('🤖 ڕۆبۆتێ پێداچوونێ پەسەند کر ✅', meta.reasonKu || 'بابەت ب سەرکەفتی هاتە بەلاڤکرن.');
                }
            } else {
                if (typeof dataStore.updateSubmissionAiModeration === 'function') {
                    dataStore.updateSubmissionAiModeration(item.id, type, meta);
                }
                if (!opts.silent && typeof refreshTeacherProfileUI === 'function') refreshTeacherProfileUI();
            }
        } catch (e) {}
    }

    if (!currentTeacher) {
        if (isSuperAdmin) {
            const baseHussein = dataStore.getTeacherById('t_hussein');
            const isPrimaryEmail = storedAppUser && storedAppUser.email && storedAppUser.email.toLowerCase() === 'hussein.zebary.chemistry96@gmail.com';
            const adminTid = (baseHussein && baseHussein.id) || (isPrimaryEmail ? 't_hussein' : ((storedAppUser && (storedAppUser.uid || storedAppUser.id)) || 't_hussein'));
            const resolvedT = (typeof dataStore.resolvePublishingTeacher === 'function')
                ? dataStore.resolvePublishingTeacher(cfAuthUser)
                : { id: adminTid, name: (baseHussein && baseHussein.name) || tdt('defaultTeacher') };
            const adminName = (baseHussein && baseHussein.name) || resolvedT.name || tdt('defaultTeacher');
            const adminUsername = (storedProfile && storedProfile.username) || (storedAppUser && storedAppUser.username) || '';
            const allDeptsList = (typeof dataStore.getUniversityDepartments === 'function')
                ? dataStore.getUniversityDepartments()
                : (window.UNIVERSITY_DEPARTMENTS || []);
            currentTeacher = baseHussein || {
                id: adminTid,
                name: adminName,
                username: adminUsername,
                avatar: (storedProfile && storedProfile.avatar) || (storedAppUser && storedAppUser.photoURL) || '',
                subject: (storedProfile && storedProfile.subject) || 'کیمیا (Chemistry)',
                viewsCount: adminTid === 't_hussein' ? 4250 : 0,
                institutionType: 'all',
                grades: ['kg', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', 'univ'],
                departments: allDeptsList.map(d => d.id),
                stages: ['1', '2', '3', '4', '5', '6'],
                lang: 'ku_ba',
                status: 'approved'
            };
            dataStore.setCurrentTeacher(currentTeacher);
        } else {
            currentTeacher = {
                id: (storedProfile && storedProfile.teacherId) || ('t_' + Date.now()),
                name: (storedProfile && storedProfile.name) || tdt('newTeacher'),
                subject: (storedProfile && storedProfile.subject) || 'کیمیا',
                phone: (storedProfile && storedProfile.phone) || '',
                avatar: (storedProfile && storedProfile.avatar) || '',
                viewsCount: 0,
                institutionType: 'school',
                grades: ['12', '11', '10'],
                departments: [],
                stages: [],
                lang: dataStore.getActiveLanguage(),
                status: (storedProfile && storedProfile.teacherStatus) || 'pending'
            };
        }
    }

    // Gate unapproved teachers until Admin approves them (Cloudflare verified teachers are auto-approved)
    if (!isSuperAdmin && currentTeacher.status !== 'approved') {
        const renderPendingGate = () => {
            const dashContainer = document.querySelector('.dashboard-container');
            const msgLines = [
                tdt('gateWaLine1'),
                `• ${tdt('gateWaName')}: ${currentTeacher.name || tdt('newTeacher')}`,
                `• ${tdt('gateWaSubject')}: ${locSub(currentTeacher.subject || 'کیمیا')}`,
                currentTeacher.phone ? `• ${tdt('gateWaPhone')}: ${currentTeacher.phone}` : null,
                currentTeacher.id ? `• ${tdt('gateWaCode')}: ${currentTeacher.id}` : null,
                tdt('gateWaFooter')
            ].filter(Boolean).join('\n');
            const encoded = encodeURIComponent(msgLines);

            if (dashContainer) {
                dashContainer.innerHTML = `
                    <div style="max-width:520px; margin:40px auto; background:var(--surface-color); border:1.5px solid rgba(245,158,11,0.4); border-radius:20px; padding:30px 24px; text-align:center; box-shadow:0 12px 40px var(--shadow-color);">
                        <div style="width:72px; height:72px; border-radius:50%; background:rgba(245,158,11,0.14); color:#f59e0b; display:inline-flex; align-items:center; justify-content:center; font-size:2rem; margin-bottom:14px;">
                            <i class="fas ${currentTeacher.status === 'rejected' ? 'fa-ban' : 'fa-user-clock'}"></i>
                        </div>
                        <h2 style="margin:0 0 8px; font-size:1.4rem; color:var(--primary-text);">
                            ${currentTeacher.status === 'rejected' ? tdt('gateRejectedTitle') : tdt('gatePendingTitle')}
                        </h2>
                        <p style="margin:0 0 18px; color:var(--secondary-text); font-size:0.92rem; line-height:1.6;">
                            ${tdt('gateDescHtml')}
                        </p>
                        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:16px;">
                            <a href="https://wa.me/9647501990353?text=${encoded}" target="_blank" rel="noopener noreferrer" class="btn-save" style="background:#25D366; color:#fff; text-decoration:none; padding:12px 10px; border-radius:12px; font-weight:700; display:flex; align-items:center; justify-content:center; gap:8px;">
                                <i class="fab fa-whatsapp"></i> ${tdt('gateWhatsapp')}
                            </a>
                            <a href="https://t.me/+9647501990353?text=${encoded}" target="_blank" rel="noopener noreferrer" class="btn-save" style="background:#0088cc; color:#fff; text-decoration:none; padding:12px 10px; border-radius:12px; font-weight:700; display:flex; align-items:center; justify-content:center; gap:8px;">
                                <i class="fab fa-telegram-plane"></i> ${tdt('gateTelegram')}
                            </a>
                        </div>
                        <a href="index.html" class="btn-cancel" style="display:inline-flex; align-items:center; gap:8px; padding:10px 20px; border-radius:10px; text-decoration:none;">
                            <i class="fas fa-home"></i> ${tdt('gateHome')}
                        </a>
                    </div>
                `;
            }
        };
        renderPendingGate();
        window.addEventListener('languageChanged', renderPendingGate);

        window.addEventListener('teachersUpdated', () => {
            const refreshed = dataStore.getTeacherById(currentTeacher.id);
            if (refreshed && refreshed.status === 'approved') {
                dataStore.setCurrentTeacher(refreshed);
                window.location.reload();
            }
        });
        return;
    }

    // Elements
    const tDisplayName = document.getElementById('t-display-name');
    const tDisplaySubject = document.getElementById('t-display-subject');
    const tDisplayGrades = document.getElementById('t-display-grades');
    const tAvatarImg = document.getElementById('t-avatar-img');
    const superAdminTag = document.getElementById('super-admin-tag');
    const adminHubLink = document.getElementById('admin-hub-link');
    const tLangTag = document.getElementById('t-lang-tag');

    // Stats Elements
    const statViews = document.getElementById('stat-views');
    const statVideos = document.getElementById('stat-videos');
    const statQuizzes = document.getElementById('stat-quizzes');
    const statMalzamas = document.getElementById('stat-malzamas');
    const totalMyItems = document.getElementById('total-my-items');

    // Populate Grade Selectors
    const videoGradeSelect = document.getElementById('video-grade');
    const quizGradeSelect = document.getElementById('quiz-grade');
    const malzamaGradeSelect = document.getElementById('malzama-grade');

    const fallbackGrades = [
        { id: 'kg', name: 'باخچەی ساوایان', shortName: 'باخچە' },
        { id: '1', name: 'پۆلا ١ (ئێکێ)', shortName: 'پۆلا ١' },
        { id: '2', name: 'پۆلا ٢ (دووێ)', shortName: 'پۆلا ٢' },
        { id: '3', name: 'پۆلا ٣ (سێیێ)', shortName: 'پۆلا ٣' },
        { id: '4', name: 'پۆلا ٤ (چارێ)', shortName: 'پۆلا ٤' },
        { id: '5', name: 'پۆلا ٥ (پێنجێ)', shortName: 'پۆلا ٥' },
        { id: '6', name: 'پۆلا ٦ (شەشێ)', shortName: 'پۆلا ٦' },
        { id: '7', name: 'پۆلا ٧ (حەفتێ)', shortName: 'پۆلا ٧' },
        { id: '8', name: 'پۆلا ٨ (هەشتێ)', shortName: 'پۆلا ٨' },
        { id: '9', name: 'پۆلا ٩ (نەهێ)', shortName: 'پۆلا ٩' },
        { id: '10', name: 'پۆلا ١٠ (دەهێ)', shortName: 'پۆلا ١٠' },
        { id: '11', name: 'پۆلا ١١ (یازدێ)', shortName: 'پۆلا ١١' },
        { id: '12', name: 'پۆلا ١٢ (دوازدێ)', shortName: 'پۆلا ١٢' },
        { id: 'univ', name: 'قۆناغا زانکۆیێ و پەیمانگەکان', shortName: 'زانکۆ' }
    ];
    const resolvedGrades = (Array.isArray(gradesConfig) && gradesConfig.length > 0) ? gradesConfig : fallbackGrades;
    const allDepartments = (typeof dataStore.getUniversityDepartments === 'function')
        ? dataStore.getUniversityDepartments()
        : (window.UNIVERSITY_DEPARTMENTS || []);

    function getAllowedTeacherScope() {
        if (isSuperAdmin) {
            return {
                isAll: true,
                grades: resolvedGrades.map(g => String(g.id)),
                departments: allDepartments.map(d => String(d.id)),
                stages: ['1', '2', '3', '4', '5', '6']
            };
        }
        const tGradesRaw = Array.isArray(currentTeacher.grades) ? currentTeacher.grades.map(String).filter(Boolean) : [];
        const tDeptsRaw = Array.isArray(currentTeacher.departments) ? currentTeacher.departments.map(String).filter(Boolean) : [];
        const tStagesRaw = Array.isArray(currentTeacher.stages) ? currentTeacher.stages.map(String).filter(Boolean) : [];

        const isAllGrades = tGradesRaw.includes('all');
        const isAllDepts = tDeptsRaw.includes('all') || isAllGrades;
        const allowedDepts = isAllDepts ? allDepartments.map(d => String(d.id)) : tDeptsRaw;
        const allowedGradesSet = new Set(isAllGrades ? resolvedGrades.map(g => String(g.id)) : tGradesRaw);
        if (allowedDepts.length > 0) allowedGradesSet.add('univ');
        if (allowedGradesSet.size === 0 && allowedDepts.length === 0) {
            // Safe empty scope if admin cleared all grades
        }
        return {
            isAll: false,
            grades: Array.from(allowedGradesSet),
            departments: allowedDepts,
            stages: tStagesRaw
        };
    }

    function isAuthorizedPublishScope(grade, deptId, stage = '') {
        if (isSuperAdmin) return true;
        const scope = getAllowedTeacherScope();
        const g = String(grade || '');
        if (!scope.grades.includes(g)) return false;
        if (g === 'univ') {
            if (!deptId) return false;
            const resolvedDept = typeof dataStore.getUniversityDepartmentById === 'function'
                ? dataStore.getUniversityDepartmentById(deptId)
                : null;
            const deptMatches = scope.departments.includes(String(deptId)) ||
                (resolvedDept && scope.departments.includes(String(resolvedDept.id)));
            if (!deptMatches) return false;
            if (scope.stages.length > 0 && !scope.stages.includes('all')) {
                const st = String(stage || '').trim();
                if (!st || !scope.stages.includes(st)) return false;
            }
        }
        return true;
    }

    function populateGradeDropdown(selectEl, excludeUniv = false) {
        if (!selectEl) return;
        const prevVal = selectEl.value;
        const activeLang = getActiveAppLang();
        const scope = getAllowedTeacherScope();
        let list = resolvedGrades.filter(g => scope.grades.includes(String(g.id)));
        if (excludeUniv) list = list.filter(g => g.id !== 'univ');
        if (list.length === 0) {
            selectEl.innerHTML = `<option value="">${tdt('noGradesApproved')}</option>`;
            return;
        }
        const preferredDefault = (prevVal && list.some(g => g.id === prevVal))
            ? prevVal
            : (list.some(g => g.id === '12') ? '12' : list[0].id);
        selectEl.innerHTML = list.map(g => {
            const gLabel = typeof dataStore.getLocalizedGradeName === 'function'
                ? dataStore.getLocalizedGradeName(g.id, activeLang)
                : `${g.name} (${g.shortName})`;
            return `<option value="${g.id}" ${g.id === preferredDefault ? 'selected' : ''}>${gLabel}</option>`;
        }).join('');
        selectEl.value = preferredDefault;
    }

    const hierarchyControllers = {};
    function bindScopedHierarchy(prefix) {
        const gradeEl = document.getElementById(`${prefix}-grade`);
        const branchWrap = document.getElementById(`${prefix}-branch-wrap`);
        const branchEl = document.getElementById(`${prefix}-branch`);
        const uniWrap = document.getElementById(`${prefix}-uni-wrap`);
        const uniEl = document.getElementById(`${prefix}-uni`);
        const deptWrap = document.getElementById(`${prefix}-dept-wrap`);
        const deptEl = document.getElementById(`${prefix}-dept`);
        const stageWrap = document.getElementById(`${prefix}-stage-wrap`);
        const stageEl = document.getElementById(`${prefix}-stage`);
        const subjectEl = document.getElementById(`${prefix}-subject`);
        const customWrap = document.getElementById(`${prefix}-custom-subject-wrap`);
        const customInput = document.getElementById(`${prefix}-custom-subject`);

        if (!gradeEl) return null;
        populateGradeDropdown(gradeEl, false);

        const populateBranchOptions = () => {
            if (!branchEl) return;
            const prevBr = branchEl.value || '';
            branchEl.innerHTML = `
                <option value="">${tdt('branchPlaceholder')}</option>
                <option value="scientific">${tdt('branchSci')}</option>
                <option value="literary">${tdt('branchLit')}</option>
                <option value="both">${tdt('branchBoth')}</option>
            `;
            if (prevBr && ['scientific', 'literary', 'both'].includes(prevBr)) {
                branchEl.value = prevBr;
            }
        };
        populateBranchOptions();

        let saveStageSubBtn = null;
        if (customWrap) {
            saveStageSubBtn = customWrap.querySelector('.btn-save-stage-subject-inline');
            if (!saveStageSubBtn) {
                saveStageSubBtn = document.createElement('button');
                saveStageSubBtn.type = 'button';
                saveStageSubBtn.className = 'btn-save-stage-subject-inline';
                saveStageSubBtn.style.cssText = 'margin-top:6px; padding:6px 12px; border-radius:8px; border:1px solid #10b981; background:rgba(16,185,129,0.12); color:#059669; font-family:inherit; font-size:0.78rem; font-weight:700; cursor:pointer; display:none;';
                saveStageSubBtn.innerHTML = `<i class="fas fa-plus-circle"></i> ${tdt('addStageSubBtn')}`;
                customWrap.appendChild(saveStageSubBtn);
            }
        }

        const getAllowedDepartmentsList = () => {
            const scope = getAllowedTeacherScope();
            const allowedSet = new Set(scope.departments);
            return isSuperAdmin
                ? allDepartments
                : allDepartments.filter(d => allowedSet.has(String(d.id)));
        };

        const populateUnis = () => {
            if (!uniEl) return;
            const prevUni = uniEl.value;
            const allowedDepts = getAllowedDepartmentsList();
            const allowedUniIds = new Set(allowedDepts.map(d => String(d.universityId || '')).filter(Boolean));
            const allUnis = typeof dataStore.getUniversities === 'function' ? dataStore.getUniversities('all') : [];
            const visibleUnis = isSuperAdmin ? allUnis : allUnis.filter(u => allowedUniIds.has(String(u.id)));
            uniEl.innerHTML = visibleUnis.map(u => `<option value="${u.id}">${locUniv(u.nameKu)}</option>`).join('') ||
                `<option value="">${tdt('noUnisApproved')}</option>`;
            if (prevUni && Array.from(uniEl.options).some(o => o.value === prevUni)) {
                uniEl.value = prevUni;
            }
        };

        const populateDepts = () => {
            if (!deptEl) return;
            const prevDept = deptEl.value;
            const allowedDepts = getAllowedDepartmentsList();
            const selectedUniId = uniEl ? uniEl.value : '';
            const filtered = selectedUniId
                ? allowedDepts.filter(d => String(d.universityId || '') === String(selectedUniId))
                : allowedDepts;

            deptEl.innerHTML = filtered.map(d => {
                const dName = locUniv(d.deptName || d.nameKu);
                const cName = d.collegeName ? locUniv(d.collegeName) : '';
                const label = cName ? `${dName} — ${cName}` : dName;
                return `<option value="${d.id}">${label}${d.code ? ' #' + d.code : ''}</option>`;
            }).join('') || `<option value="">${tdt('noDeptsApproved')}</option>`;

            if (prevDept && Array.from(deptEl.options).some(o => o.value === prevDept)) {
                deptEl.value = prevDept;
            }
        };

        const formatSubLabel = (s) => {
            const activeLang = getActiveAppLang();
            if (activeLang === 'en') {
                return s.nameEn || locSub(s.name);
            }
            const localized = locSub(s.name);
            return (s.nameEn && s.nameEn !== localized && localized === s.name)
                ? `${localized} (${s.nameEn})`
                : localized;
        };

        const getTrackScopedSchoolSubjects = (gradeVal, branchVal) => {
            if (typeof dataStore.getSubjectsForGrade !== 'function') {
                return (dataStore.getAllSubjects ? dataStore.getAllSubjects() : []) || [];
            }
            if (['10', '11', '12'].includes(String(gradeVal))) {
                if (branchVal === 'scientific' || branchVal === 'literary') {
                    return dataStore.getSubjectsForGrade(gradeVal, null, null, branchVal) || [];
                }
                const sciList = dataStore.getSubjectsForGrade(gradeVal, null, null, 'scientific') || [];
                const litList = dataStore.getSubjectsForGrade(gradeVal, null, null, 'literary') || [];
                const seen = new Set();
                const merged = [];
                [...sciList, ...litList].forEach(s => {
                    const key = String(s.id || s.name || '').trim().toLowerCase();
                    if (!key || seen.has(key)) return;
                    seen.add(key);
                    merged.push(s);
                });
                return merged.length > 0 ? merged : ((dataStore.getAllSubjects ? dataStore.getAllSubjects() : []) || []);
            }
            const byGrade = dataStore.getSubjectsForGrade(gradeVal) || [];
            return byGrade.length > 0 ? byGrade : ((dataStore.getAllSubjects ? dataStore.getAllSubjects() : []) || []);
        };

        const refreshSubjectsOnly = () => {
            if (!subjectEl) return;
            if (saveStageSubBtn) {
                saveStageSubBtn.innerHTML = `<i class="fas fa-plus-circle"></i> ${tdt('addStageSubBtn')}`;
            }
            const isUniv = gradeEl.value === 'univ';
            if (isUniv && deptEl && deptEl.value) {
                const deptObj = (typeof dataStore.getUniversityDepartmentById === 'function'
                    ? dataStore.getUniversityDepartmentById(deptEl.value)
                    : null) || allDepartments.find(d => d.id === deptEl.value);
                const stVal = stageEl ? stageEl.value : '';
                const prevSub = subjectEl.value;
                const deptSubs = (typeof dataStore.getSubjectsForDepartmentStage === 'function' && deptObj)
                    ? dataStore.getSubjectsForDepartmentStage(deptObj.id, stVal, true)
                    : ((typeof dataStore.getSubjectsForDepartment === 'function' && deptObj)
                        ? dataStore.getSubjectsForDepartment(deptObj.id, true)
                        : []);
                const list = deptSubs.length > 0 ? deptSubs : (dataStore.getAllSubjects ? dataStore.getAllSubjects() : []);
                const canAddSub = Boolean(deptObj && dataStore.canCurrentUserManageDeptSubjects && dataStore.canCurrentUserManageDeptSubjects(deptObj.id, stVal));
                subjectEl.innerHTML = list.map(s => `<option value="${s.name}">${formatSubLabel(s)}</option>`).join('')
                    + (canAddSub ? `<option value="__custom__">${tdt('addCustomSubOpt')}</option>` : '');
                if (prevSub && Array.from(subjectEl.options).some(o => o.value === prevSub)) {
                    subjectEl.value = prevSub;
                }
                if (saveStageSubBtn) {
                    saveStageSubBtn.style.display = canAddSub ? 'inline-flex' : 'none';
                }
            } else {
                const prevSub = subjectEl.value;
                const activeBranchVal = branchEl ? branchEl.value : '';
                const schoolSubs = getTrackScopedSchoolSubjects(gradeEl.value, activeBranchVal);
                if (schoolSubs.length > 0) {
                    subjectEl.innerHTML = schoolSubs.map(s => `<option value="${s.name}">${formatSubLabel(s)}</option>`).join('')
                        + `<option value="__custom__">${tdt('addOtherSubOpt')}</option>`;
                }
                const teacherDefaultSub = currentTeacher && currentTeacher.subject ? String(currentTeacher.subject).split('(')[0].trim() : '';
                if (prevSub && Array.from(subjectEl.options).some(o => o.value === prevSub)) {
                    subjectEl.value = prevSub;
                } else if (teacherDefaultSub) {
                    const matchedOpt = Array.from(subjectEl.options).find(o => o.value && teacherDefaultSub.includes(o.value));
                    if (matchedOpt) subjectEl.value = matchedOpt.value;
                }
                if (saveStageSubBtn) saveStageSubBtn.style.display = 'none';
            }
            if (customWrap && subjectEl) {
                customWrap.style.display = subjectEl.value === '__custom__' ? 'block' : 'none';
            }
        };

        const refreshStagesAndSubjects = () => {
            const gVal = String(gradeEl.value || '');
            const isUniv = gVal === 'univ';
            const isTrackGrade = ['10', '11', '12'].includes(gVal);
            if (branchWrap) branchWrap.style.display = isTrackGrade ? 'block' : 'none';
            if (branchEl) {
                branchEl.required = isTrackGrade;
                if (!isTrackGrade) branchEl.value = '';
            }
            if (uniWrap) uniWrap.style.display = isUniv ? 'block' : 'none';
            if (deptWrap) deptWrap.style.display = isUniv ? 'block' : 'none';
            if (stageWrap) stageWrap.style.display = isUniv ? 'block' : 'none';

            if (isUniv && deptEl) {
                if (uniEl && !uniEl.options.length) populateUnis();
                if (!deptEl.options.length) populateDepts();
                const deptObj = (typeof dataStore.getUniversityDepartmentById === 'function'
                    ? dataStore.getUniversityDepartmentById(deptEl.value)
                    : null) || allDepartments.find(d => d.id === deptEl.value);
                const maxYears = (deptObj && typeof dataStore.getDepartmentStageCount === 'function')
                    ? dataStore.getDepartmentStageCount(deptObj.id)
                    : Number((deptObj && deptObj.durationYears) || 4);
                const scope = getAllowedTeacherScope();
                if (stageEl) {
                    const prevStage = stageEl.value;
                    let stageNums = [];
                    for (let i = 1; i <= maxYears; i++) stageNums.push(String(i));
                    if (!isSuperAdmin && scope.stages.length > 0 && !scope.stages.includes('all')) {
                        const restricted = stageNums.filter(s => scope.stages.includes(s));
                        stageNums = restricted;
                    }
                    let sHtml = (isSuperAdmin || scope.stages.length === 0 || scope.stages.includes('all'))
                        ? `<option value="">${tdt('allStagesOpt')}</option>`
                        : '';
                    sHtml += stageNums.map(s => `<option value="${s}">${tdt('stagePrefix')} ${s}</option>`).join('');
                    stageEl.innerHTML = sHtml || `<option value="">${tdt('noStagesApproved')}</option>`;
                    if (prevStage && Array.from(stageEl.options).some(o => o.value === prevStage)) {
                        stageEl.value = prevStage;
                    } else if (!isSuperAdmin && stageNums.length > 0 && !stageEl.value) {
                        stageEl.value = stageNums[0];
                    }
                }
            }
            refreshSubjectsOnly();
        };

        populateUnis();
        populateDepts();
        gradeEl.addEventListener('change', refreshStagesAndSubjects);
        if (branchEl) branchEl.addEventListener('change', refreshSubjectsOnly);
        if (uniEl) {
            uniEl.addEventListener('change', () => {
                populateDepts();
                refreshStagesAndSubjects();
            });
        }
        if (deptEl) deptEl.addEventListener('change', refreshStagesAndSubjects);
        if (stageEl) stageEl.addEventListener('change', refreshSubjectsOnly);
        if (subjectEl) {
            subjectEl.addEventListener('change', () => {
                if (customWrap) customWrap.style.display = subjectEl.value === '__custom__' ? 'block' : 'none';
            });
        }
        if (saveStageSubBtn) {
            saveStageSubBtn.addEventListener('click', () => {
                const subName = customInput ? customInput.value.trim() : '';
                if (!subName || !deptEl || !deptEl.value) return;
                const stVal = stageEl ? stageEl.value : '';
                const added = dataStore.addStageSubject({ deptId: deptEl.value, stage: stVal, name: subName });
                if (added) {
                    if (customInput) customInput.value = '';
                    refreshSubjectsOnly();
                    if (subjectEl) subjectEl.value = added.name;
                    if (customWrap) customWrap.style.display = 'none';
                    showSubmissionToast(tdt('stageSubSavedTitle'), tdt('stageSubSavedDesc', added.name, stVal || tdt('allWord')));
                }
            });
        }
        refreshStagesAndSubjects();

        const controller = {
            refresh: () => {
                populateGradeDropdown(gradeEl, false);
                populateBranchOptions();
                populateUnis();
                populateDepts();
                refreshStagesAndSubjects();
            },
            focusBranch: () => {
                if (branchEl) branchEl.focus();
            },
            getValues: () => {
                const grade = gradeEl.value || '';
                const isUniv = grade === 'univ';
                const isTrackGrade = ['10', '11', '12'].includes(String(grade));
                const branch = (isTrackGrade && branchEl) ? (branchEl.value || '') : '';
                const universityId = (isUniv && uniEl) ? uniEl.value : '';
                const departmentId = (isUniv && deptEl) ? deptEl.value : '';
                const stage = (isUniv && stageEl) ? stageEl.value : '';
                let subject = subjectEl ? subjectEl.value : (currentTeacher.subject || 'کیمیا');
                if (subject === '__custom__') {
                    subject = (customInput && customInput.value.trim()) || (currentTeacher.subject || tdt('customSubFallback'));
                    if (isUniv && departmentId && dataStore.canCurrentUserManageDeptSubjects && dataStore.canCurrentUserManageDeptSubjects(departmentId, stage)) {
                        dataStore.addStageSubject({ deptId: departmentId, stage, name: subject });
                    }
                }
                return { grade, branch, universityId, departmentId, stage, subject };
            }
        };
        hierarchyControllers[prefix] = controller;
        return controller;
    }

    const aiGradeSelect = document.getElementById('ai-grade');
    const fcGradeSelect = document.getElementById('fc-grade');
    bindScopedHierarchy('ai');
    bindScopedHierarchy('malzama');
    bindScopedHierarchy('video');
    bindScopedHierarchy('quiz');
    bindScopedHierarchy('fc');

    // Set initial language in selects (require explicit choice on publish forms, prefill teacher profile)
    const teacherLang = normLang(currentTeacher.lang || getActiveAppLang(), 'ku_ba');
    const aiLangSelect = document.getElementById('ai-lang');
    const malzamaLangSelect = document.getElementById('malzama-lang');
    const videoLangSelect = document.getElementById('video-lang');
    const quizLangSelect = document.getElementById('quiz-lang');
    const fcLangSelect = document.getElementById('fc-lang');
    const tdLangSelect = document.getElementById('td-lang-select');

    function isCurriculumSharedSubject(subVal) {
        const s = String(subVal || '').trim().toLowerCase();
        if (!s) return false;
        return s.includes('arabic') || s.includes('عەرەبی') || s.includes('عربي') || s.includes('العربي')
            || s.includes('english') || s.includes('ئینگلێزی') || s.includes('ئینگلیزی') || s.includes('انكليزي') || s.includes('إنجليز') || s.includes('انجليز');
    }

    function resolveAiLangForAll(subVal) {
        const s = String(subVal || '').trim().toLowerCase();
        if (s.includes('arabic') || s.includes('عەرەبی') || s.includes('عربي') || s.includes('العربي')) return 'ar';
        if (s.includes('english') || s.includes('ئینگلێزی') || s.includes('ئینگلیزی') || s.includes('انكليزي') || s.includes('إنجليز') || s.includes('انجليز')) return 'en';
        return getActiveAppLang();
    }

    function getStudyLangSelection(selEl) {
        if (!selEl) return '';
        const raw = String(selEl.value || '').trim().toLowerCase();
        if (!raw) return '';
        if (raw === 'all') return 'all';
        return normLang(raw, '');
    }

    function syncSharedSubjectLangDefault(prefix, onlyWhenNotManual = true) {
        const subEl = document.getElementById(`${prefix}-subject`);
        const langEl = document.getElementById(`${prefix}-lang`);
        if (!subEl || !langEl) return;
        const hasAll = Array.from(langEl.options || []).some(o => o.value === 'all');
        if (!hasAll) return;
        if (isCurriculumSharedSubject(subEl.value)) {
            if (!langEl.value || (!onlyWhenNotManual && !langEl._manuallyPicked) || (!langEl._manuallyPicked && langEl.value === '')) {
                langEl.value = 'all';
            }
        }
    }

    ['ai', 'malzama', 'video', 'quiz', 'fc'].forEach((prefix) => {
        const subEl = document.getElementById(`${prefix}-subject`);
        const langEl = document.getElementById(`${prefix}-lang`);
        if (langEl && !langEl._manualTrackBound) {
            langEl._manualTrackBound = true;
            langEl.addEventListener('change', () => {
                langEl._manuallyPicked = Boolean(langEl.value);
            });
        }
        if (subEl && !subEl._sharedLangBound) {
            subEl._sharedLangBound = true;
            subEl.addEventListener('change', () => {
                if (isCurriculumSharedSubject(subEl.value) && langEl && !langEl._manuallyPicked) {
                    const hasAll = Array.from(langEl.options || []).some(o => o.value === 'all');
                    if (hasAll) langEl.value = 'all';
                }
            });
        }
    });

    function refreshPublishLangSelectOptions() {
        const activeAppLang = getActiveAppLang();
        const selects = [
            { el: aiLangSelect, includeEmpty: true, includeAll: true },
            { el: malzamaLangSelect, includeEmpty: true, includeAll: true },
            { el: videoLangSelect, includeEmpty: true, includeAll: true },
            { el: quizLangSelect, includeEmpty: true, includeAll: true },
            { el: fcLangSelect, includeEmpty: true, includeAll: true },
            { el: document.getElementById('prof-lang'), includeEmpty: true, includeAll: false }
        ];
        selects.forEach(({ el, includeEmpty, includeAll }) => {
            if (!el) return;
            const prev = el.value;
            if (typeof window.renderLanguageSelectOptions === 'function') {
                el.innerHTML = window.renderLanguageSelectOptions(prev, includeEmpty, includeAll);
            } else if (includeEmpty && el.options && el.options[0]) {
                el.options[0].textContent = tdt('selectPublishLangPh');
            }
            if (includeAll && window.MultiLangStudyStudio && typeof window.MultiLangStudyStudio.ensureAllOptionOnSelect === 'function') {
                window.MultiLangStudyStudio.ensureAllOptionOnSelect(el, activeAppLang);
            }
            if (prev) el.value = prev;
        });
        ['ai', 'malzama', 'video', 'quiz', 'fc'].forEach(p => syncSharedSubjectLangDefault(p, true));
    }
    refreshPublishLangSelectOptions();

    if (tdLangSelect) {
        tdLangSelect.value = getActiveAppLang();
        tdLangSelect.addEventListener('change', () => {
            const nextLang = normLang(tdLangSelect.value, 'ku_ba');
            if (typeof window.switchAppLanguage === 'function') {
                window.switchAppLanguage(nextLang);
            } else {
                localStorage.setItem('userLanguage', nextLang);
                localStorage.setItem('app_active_language', nextLang);
                window.dispatchEvent(new CustomEvent('languageChanged', { detail: { lang: nextLang } }));
            }
        });
    }

    function applyDashboardTranslations() {
        const activeLang = getActiveAppLang();
        if (tdLangSelect) tdLangSelect.value = activeLang;
        refreshPublishLangSelectOptions();
        const editBtnEl = document.getElementById('edit-teacher-profile-btn');
        if (editBtnEl) editBtnEl.innerHTML = `<i class="fas fa-user-edit"></i> ${tdt('editProfileBtn')}`;
        const openPubBtn = document.getElementById('open-public-profile-btn');
        if (openPubBtn) openPubBtn.innerHTML = `<i class="fas fa-id-card" style="color:var(--blue-accent);"></i> <span>${tdt('viewProfileBtn')}</span>`;
        const copyLinkBtn = document.getElementById('copy-teacher-profile-link-btn');
        if (copyLinkBtn) copyLinkBtn.innerHTML = `<i class="fas fa-link" style="color:#10b981;"></i> <span>${tdt('copyProfileLinkBtn')}</span>`;
        const shareBoxTitleSpan = document.querySelector('#prof-share-box-title span');
        if (shareBoxTitleSpan) shareBoxTitleSpan.textContent = tdt('shareBoxTitle');
        const profCopySpan = document.querySelector('#prof-copy-link-btn span');
        if (profCopySpan) profCopySpan.textContent = tdt('copyShortBtn');
        const socialHeadSpan = document.querySelector('#prof-social-heading span');
        if (socialHeadSpan) socialHeadSpan.textContent = tdt('socialHeading');
        const socialHintEl = document.getElementById('prof-social-hint');
        if (socialHintEl) socialHintEl.textContent = tdt('socialHint');
        const statLabels = document.querySelectorAll('.stats-grid .stat-card .label');
        const statKeys = ['statViews', 'statVideos', 'statQuizzes', 'statMalzamas'];
        statLabels.forEach((el, idx) => { if (statKeys[idx]) el.textContent = tdt(statKeys[idx]); });

        const tabMap = {
            'tab-ai-generator': `<i class="fas fa-magic" style="color:#0284c7;"></i> ${tdt('tabAi')}`,
            'tab-add-malzama': `<i class="fas fa-file-upload" style="color:#16a34a;"></i> ${tdt('tabMalzama')}`,
            'tab-add-video': `<i class="fab fa-youtube" style="color:#ef4444;"></i> ${tdt('tabVideo')}`,
            'tab-add-quiz': `<i class="fas fa-question-circle" style="color:#2563eb;"></i> ${tdt('tabQuiz')}`,
            'tab-flashcards': `<i class="fas fa-clone" style="color:#0ea5e9;"></i> ${tdt('tabFlashcards')}`,
            'tab-gdrive': `<i class="fab fa-google-drive" style="color:#4285F4;"></i> ${tdt('tabGdrive')}`
        };
        document.querySelectorAll('.dashboard-tabs .d-tab').forEach(btn => {
            const tid = btn.getAttribute('data-tab');
            if (tid === 'tab-my-items') {
                const countSpan = document.getElementById('total-my-items');
                const cnt = countSpan ? countSpan.textContent : '0';
                btn.innerHTML = `<i class="fas fa-folder-open" style="color:#f97316;"></i> ${tdt('tabMyItems')} (<span id="total-my-items">${cnt}</span>)`;
            } else if (tabMap[tid]) {
                btn.innerHTML = tabMap[tid];
            }
        });
        const secLblCreate = document.getElementById('td-sec-lbl-create');
        if (secLblCreate) secLblCreate.textContent = tdt('secCreate');
        const secLblContent = document.getElementById('td-sec-lbl-content');
        if (secLblContent) secLblContent.textContent = tdt('secContent');
        const secLblAccount = document.getElementById('td-sec-lbl-account');
        if (secLblAccount) secLblAccount.textContent = tdt('secAccount');
        const stripAccLbl = document.getElementById('td-strip-acc-lbl');
        if (stripAccLbl) stripAccLbl.textContent = tdt('secAccount');
        const accCardTitleEl = document.getElementById('td-acc-card-title');
        if (accCardTitleEl) accCardTitleEl.textContent = tdt('accCardTitle');
        const accBtnSocialEl = document.getElementById('td-acc-btn-social');
        if (accBtnSocialEl) accBtnSocialEl.textContent = tdt('accBtnSocial');
        const accBtnAiEl = document.getElementById('td-acc-btn-ai');
        if (accBtnAiEl) accBtnAiEl.textContent = tdt('accBtnAi');
        const profTabBasicEl = document.getElementById('td-prof-tab-basic');
        if (profTabBasicEl) profTabBasicEl.textContent = tdt('profTabBasic');
        const profTabSocialEl = document.getElementById('td-prof-tab-social');
        if (profTabSocialEl) profTabSocialEl.textContent = tdt('profTabSocial');
        const profTabAiEl = document.getElementById('td-prof-tab-ai');
        if (profTabAiEl) profTabAiEl.textContent = tdt('profTabAi');
        const noticeDiv = document.querySelector('.notice-banner > div');
        if (noticeDiv) {
            noticeDiv.innerHTML = `<strong>${tdt('noticeStrong')}</strong> ${tdt('noticeBody')}`;
        }
        document.querySelectorAll('.filter-status-btn').forEach(btn => {
            const f = btn.getAttribute('data-filter');
            if (f === 'all') btn.textContent = tdt('filterAll');
            else if (f === 'pending') btn.textContent = tdt('filterPending');
            else if (f === 'approved') btn.textContent = tdt('filterApproved');
        });
        Object.keys(hierarchyControllers).forEach(k => {
            if (hierarchyControllers[k] && typeof hierarchyControllers[k].refresh === 'function') {
                hierarchyControllers[k].refresh();
            }
        });
        if (typeof updateAiModelBadge === 'function') {
            updateAiModelBadge();
        }
        if (typeof uploadedFileName !== 'undefined' && !uploadedFileName && typeof dropzoneText !== 'undefined' && dropzoneText && typeof selectedFormatInput !== 'undefined' && selectedFormatInput) {
            const curFmt = selectedFormatInput.value || 'pdf';
            dropzoneText.textContent = curFmt === 'html' ? tdt('fmtHtml') : (curFmt === 'pptx' ? tdt('fmtPptx') : (curFmt === 'image' ? tdt('fmtImage') : tdt('dropzoneReset')));
        }
        const plHeadingEl = document.getElementById('td-playlist-heading');
        if (plHeadingEl) plHeadingEl.textContent = tdt('plHeading');
        const plScopeHintEl = document.getElementById('td-playlist-scope-hint');
        if (plScopeHintEl) plScopeHintEl.textContent = tdt('plScopeHint');
        const plFetchLblEl = document.getElementById('td-playlist-fetch-lbl');
        if (plFetchLblEl) plFetchLblEl.textContent = tdt('plFetchBtn');
        const plSelectAllLblEl = document.getElementById('td-playlist-select-all-lbl');
        if (plSelectAllLblEl) plSelectAllLblEl.textContent = tdt('plSelectAll');
        const plBulkChapEl = document.getElementById('td-playlist-bulk-chapter');
        if (plBulkChapEl) plBulkChapEl.placeholder = tdt('plBulkChapterPh');
        const plApplyChapLblEl = document.getElementById('td-playlist-apply-chapter-lbl');
        if (plApplyChapLblEl) plApplyChapLblEl.textContent = tdt('plApplyChapterBtn');
        const plPublishLblEl = document.getElementById('td-playlist-publish-lbl');
        if (plPublishLblEl) plPublishLblEl.textContent = tdt('plPublishAllBtn');
        const plClearLblEl = document.getElementById('td-playlist-clear-lbl');
        if (plClearLblEl) plClearLblEl.textContent = tdt('plClearBtn');
        const singleVidSubEl = document.getElementById('td-single-video-subheading');
        if (singleVidSubEl) singleVidSubEl.textContent = tdt('plSingleSubheading');
        const vidDescLblEl = document.getElementById('td-video-desc-lbl');
        if (vidDescLblEl) vidDescLblEl.textContent = tdt('vidDescLbl');
        const vidDescInputEl = document.getElementById('video-description');
        if (vidDescInputEl) vidDescInputEl.placeholder = tdt('vidDescPh');
        if (typeof window.__tdRenderPlaylistDrafts === 'function') {
            window.__tdRenderPlaylistDrafts();
        }
        if (typeof window.applyGlobalTranslations === 'function') {
            window.applyGlobalTranslations(activeLang);
        }
    }

    window.addEventListener('languageChanged', () => {
        applyDashboardTranslations();
        refreshTeacherProfileUI();
        if (typeof loadTeacherCloudflareLessons === 'function') {
            loadTeacherCloudflareLessons();
        }
        if (typeof loadDriveFiles === 'function' && window.GoogleDriveService && window.GoogleDriveService.getAccessToken()) {
            loadDriveFiles();
        }
        window.dispatchEvent(new Event('tdStudyToolsRefresh'));
    });

    // Theme Toggle (with Cloudflare settings sync)
    const themeToggleBtn = document.getElementById('theme-toggle-btn');
    if (themeToggleBtn) {
        const savedTheme = localStorage.getItem('userTheme') || localStorage.getItem('theme') || 'light';
        document.documentElement.setAttribute('data-theme', savedTheme);
        themeToggleBtn.addEventListener('click', () => {
            const current = document.documentElement.getAttribute('data-theme');
            const newTheme = current === 'dark' ? 'light' : 'dark';
            document.documentElement.setAttribute('data-theme', newTheme);
            localStorage.setItem('userTheme', newTheme);
            localStorage.setItem('theme', newTheme);
            if (window.CloudflareLessons) {
                window.CloudflareLessons.saveUserSettingsToServer({ theme: newTheme });
            }
        });
    }

    // Refresh Teacher Profile Header
    function refreshTeacherProfileUI() {
        const activeLang = getActiveAppLang();
        tDisplayName.textContent = locSys(currentTeacher.name);
        tDisplaySubject.textContent = locSub(currentTeacher.subject || 'کیمیا');
        const resolvedAvatarUrl = currentTeacher.avatar || (window.AvatarPresets ? window.AvatarPresets.getDefaultAvatar('teacher') : '');
        if (tAvatarImg) {
            tAvatarImg.src = resolvedAvatarUrl;
        }
        const stripAvatarEl = document.getElementById('td-strip-avatar');
        const stripNameEl = document.getElementById('td-strip-name');
        const stripSubEl = document.getElementById('td-strip-subject');
        if (stripAvatarEl && resolvedAvatarUrl) stripAvatarEl.src = resolvedAvatarUrl;
        if (stripAvatarEl && !stripAvatarEl._tpBound) {
            stripAvatarEl._tpBound = true;
            stripAvatarEl.style.cursor = 'pointer';
            stripAvatarEl.addEventListener('click', () => {
                const targetUrl = (typeof dataStore.getTeacherProfileUrl === 'function')
                    ? dataStore.getTeacherProfileUrl(currentTeacher)
                    : `teacher-profile.html?teacher=${encodeURIComponent(String(currentTeacher.username || currentTeacher.id || ''))}`;
                if (targetUrl) window.location.href = targetUrl;
            });
        }
        if (stripNameEl) stripNameEl.textContent = locSys(currentTeacher.name);
        if (stripSubEl) stripSubEl.textContent = locSub(currentTeacher.subject || 'کیمیا');
        const tLangCode = normLang(currentTeacher.lang || 'ku_ba', 'ku_ba');
        if (tLangTag) {
            tLangTag.textContent = (typeof window.getLanguageLabelText === 'function')
                ? window.getLanguageLabelText(tLangCode, activeLang)
                : dataStore.getLanguageLabel(tLangCode);
        }

        if (isSuperAdmin) {
            tDisplayGrades.textContent = tdt('superAdminScope');
        } else {
            const scope = getAllowedTeacherScope();
            const schoolNames = scope.grades
                .filter(gid => gid !== 'univ')
                .map(gid => {
                    if (typeof dataStore.getLocalizedGradeName === 'function') {
                        return dataStore.getLocalizedGradeName(gid, activeLang);
                    }
                    const g = resolvedGrades.find(item => String(item.id) === String(gid));
                    return g ? g.shortName : gid;
                });
            const deptNames = scope.departments.map(did => {
                const d = allDepartments.find(item => String(item.id) === String(did));
                return d ? locUniv(d.nameKu) : did;
            });
            const parts = [];
            const sep = (activeLang === 'en') ? ', ' : '، ';
            if (schoolNames.length) parts.push(`${schoolNames.join(sep)}`);
            if (deptNames.length) parts.push(`${deptNames.join(sep)}`);
            tDisplayGrades.textContent = parts.length ? parts.join(' | ') : '-';
        }

        if (isSuperAdmin) {
            if (superAdminTag) superAdminTag.style.display = 'inline-block';
            if (adminHubLink) adminHubLink.style.display = 'inline-flex';
        }

        const openPubProfileBtn = document.getElementById('open-public-profile-btn');
        if (openPubProfileBtn && typeof dataStore.getTeacherProfileUrl === 'function') {
            openPubProfileBtn.href = dataStore.getTeacherProfileUrl(currentTeacher);
        }
        const socialPreviewEl = document.getElementById('t-social-icons-preview');
        if (socialPreviewEl && typeof dataStore.renderTeacherSocialIconsHtml === 'function') {
            const iconsHtml = dataStore.renderTeacherSocialIconsHtml(currentTeacher, 30);
            socialPreviewEl.innerHTML = iconsHtml;
            socialPreviewEl.style.display = iconsHtml ? 'flex' : 'none';
        }

        // Stats calculation (active language + shared 'all' language items)
        const matchesTabLang = (raw) => {
            const c = normLang(raw, 'ku_ba');
            return c === activeLang || c === 'all';
        };
        const allVids = dataStore.getAllVideos(false, currentTeacher.id, isSuperAdmin);
        const myVids = allVids.filter(v => belongsToCurrentTeacher(v) && matchesTabLang(v.lang || v.dialect));

        const allQzs = dataStore.getAllQuizzes(false, currentTeacher.id, isSuperAdmin);
        const myQzs = allQzs.filter(q => belongsToCurrentTeacher(q) && matchesTabLang(q.lang || q.dialect));

        const myMlzs = getMergedTeacherMalzamas(activeLang);

        const allFcs = typeof dataStore.getAllFlashcards === 'function'
            ? dataStore.getAllFlashcards(false, currentTeacher.id, isSuperAdmin)
            : [];
        const myFcs = allFcs.filter(c => belongsToCurrentTeacher(c) && matchesTabLang(c.lang || c.dialect));

        statViews.textContent = (currentTeacher.viewsCount || 0).toLocaleString();
        statVideos.textContent = myVids.length;
        statQuizzes.textContent = myQzs.length;
        statMalzamas.textContent = myMlzs.length;
        const totalItemsCount = myVids.length + myQzs.length + myMlzs.length + myFcs.length;
        const totalElNow = document.getElementById('total-my-items');
        if (totalElNow) totalElNow.textContent = totalItemsCount;
        const secContentCountEl = document.getElementById('td-sec-content-count');
        if (secContentCountEl) secContentCountEl.textContent = totalItemsCount;

        renderMySubmissions();
    }

    function belongsToCurrentTeacher(item) {
        if (!item || !currentTeacher) return false;
        const myIds = new Set([String(currentTeacher.id || '')]);
        if (currentTeacher.cfUserId) myIds.add(String(currentTeacher.cfUserId));
        if (cfAuthUser && cfAuthUser.id !== undefined && cfAuthUser.id !== null) myIds.add(String(cfAuthUser.id));
        const candIds = [item.teacherId, item.user_id].filter(v => v !== undefined && v !== null && String(v).trim() !== '').map(String);
        if (candIds.some(cid => myIds.has(cid))) return true;
        if (currentTeacher.id === 't_hussein' || isSuperAdmin) {
            if (candIds.some(cid => ['admin', '0', 't_hussein'].includes(cid.toLowerCase()))) return true;
            if (typeof dataStore.isGenericAdminName === 'function' && dataStore.isGenericAdminName(item.teacherName || item.author_name)) return true;
        }
        return false;
    }

    function getMergedTeacherMalzamas(activeLang) {
        const matchesTabLang = (raw) => {
            const c = normLang(raw, 'ku_ba');
            return c === activeLang || c === 'all';
        };
        const localAll = dataStore.getAllMalzamas(false, currentTeacher.id, isSuperAdmin)
            .filter(m => belongsToCurrentTeacher(m) && matchesTabLang(m.lang || m.dialect))
            .map(m => ({ ...m, source: m.source || 'local', type: 'malzama' }));

        const cfRaw = (window.CloudflareLessons && typeof window.CloudflareLessons.getCachedLessons === 'function')
            ? window.CloudflareLessons.getCachedLessons()
            : [];
        const cfAll = cfRaw
            .filter(item => {
                if (!item) return false;
                const isStudyFile = Boolean(item.cfType === 'exam_question' || item.type === 'exam_question' || item.fileUrl || item.htmlContent || (item.fileType && item.fileType !== 'post'));
                if (!isStudyFile) return false;
                if (!matchesTabLang(item.lang || item.dialect || (item.raw && (item.raw.lang || item.raw.dialect)))) return false;
                return belongsToCurrentTeacher(item);
            })
            .map(item => ({
                id: item.id,
                teacherId: currentTeacher.id,
                teacherName: currentTeacher.name,
                user_id: item.user_id || '',
                grade: item.grade || '12',
                branch: item.branch || '',
                departmentId: item.departmentId || '',
                stage: item.stage || '',
                subject: item.subject || '',
                chapter: item.chapter || '',
                title: item.title || '',
                fileType: item.fileType || 'pdf',
                fileUrl: item.fileUrl || '',
                fileName: item.fileName || '',
                fileSize: item.fileSize || '',
                htmlContent: item.htmlContent || (item.raw && item.raw.htmlContent) || '',
                description: item.description || item.content || '',
                lang: normLang(item.lang || item.dialect || (item.raw && (item.raw.lang || item.raw.dialect)), 'ku_ba'),
                status: item.status || 'approved',
                createdAt: item.createdAt ? (typeof item.createdAt === 'number' ? item.createdAt : Date.parse(item.createdAt) || Date.now()) : Date.now(),
                source: 'cloudflare',
                type: 'malzama'
            }));

        const normUrl = (u) => {
            const s = String(u || '').trim();
            if (!s || s === '#' || s.startsWith('data:')) return '';
            return s.split('?')[0].toLowerCase();
        };
        const normSig = (it) => {
            const t = String(it.title || '').trim().toLowerCase();
            if (!t) return '';
            const ft = String(it.fileType || 'pdf').trim().toLowerCase();
            const g = String(it.grade || '').trim().toLowerCase();
            const s = String(it.subject || '').trim().toLowerCase();
            return `${g}|${s}|${ft}|${t}`;
        };

        const merged = [];
        const byId = new Map();
        const byUrl = new Map();
        const bySig = new Map();

        [...cfAll, ...localAll].forEach(it => {
            const idKey = String(it.id || '');
            const urlKey = normUrl(it.fileUrl);
            const sigKey = normSig(it);
            let existing = (idKey && byId.get(idKey)) || (urlKey && byUrl.get(urlKey)) || (sigKey && bySig.get(sigKey)) || null;
            if (existing) {
                if (!existing.fileSize && it.fileSize) existing.fileSize = it.fileSize;
                if (!existing.chapter && it.chapter) existing.chapter = it.chapter;
                if (!existing.description && it.description) existing.description = it.description;
                if (!existing.htmlContent && it.htmlContent) existing.htmlContent = it.htmlContent;
                if (it.source === 'local' && it.id && it.id !== existing.id) {
                    existing._mergedLocalIds = existing._mergedLocalIds || [];
                    existing._mergedLocalIds.push(it.id);
                }
                return;
            }
            const copy = { ...it };
            merged.push(copy);
            if (idKey) byId.set(idKey, copy);
            if (urlKey) byUrl.set(urlKey, copy);
            if (sigKey) bySig.set(sigKey, copy);
        });
        return merged;
    }

    // Primary 3-Section Workspace Switcher + Dashboard Tabs
    const tdSecBtns = document.querySelectorAll('#td-section-switcher .td-sec-btn');
    const tdSectionPanes = document.querySelectorAll('.td-section-pane');
    const stripAccBtn = document.getElementById('td-strip-acc-btn');
    const dTabs = document.querySelectorAll('.d-tab');
    const tabPanes = document.querySelectorAll('.tab-pane');

    function getParentSectionForTab(tabId) {
        if (tabId === 'tab-my-items' || tabId === 'tab-gdrive') return 'section-content';
        if (tabId === 'section-account') return 'section-account';
        return 'section-create';
    }

    function switchDashboardSection(sectionKey) {
        const key = sectionKey || 'section-create';
        tdSecBtns.forEach(b => b.classList.toggle('active', b.getAttribute('data-tdsec') === key));
        tdSectionPanes.forEach(p => p.classList.toggle('active', p.id === `td-${key}`));

        // Ensure at least one sub-tab inside the active section is visible
        const activeSecEl = document.getElementById(`td-${key}`);
        if (activeSecEl) {
            const subTabs = activeSecEl.querySelectorAll('.d-tab');
            const subPanes = activeSecEl.querySelectorAll('.tab-pane');
            if (subTabs.length > 0 && !activeSecEl.querySelector('.tab-pane.active')) {
                const firstTabId = subTabs[0].getAttribute('data-tab');
                subTabs.forEach((b, idx) => b.classList.toggle('active', idx === 0));
                subPanes.forEach(p => p.classList.toggle('active', p.id === firstTabId));
            }
        }
    }
    window.switchDashboardSection = switchDashboardSection;

    tdSecBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            switchDashboardSection(btn.getAttribute('data-tdsec') || 'section-create');
        });
    });

    if (stripAccBtn) {
        stripAccBtn.addEventListener('click', () => {
            switchDashboardSection('section-account');
        });
    }

    dTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const targetId = tab.getAttribute('data-tab');
            const parentSecKey = getParentSectionForTab(targetId);
            switchDashboardSection(parentSecKey);
            const parentSecEl = document.getElementById(`td-${parentSecKey}`);
            const scopeTabs = parentSecEl ? parentSecEl.querySelectorAll('.d-tab') : dTabs;
            const scopePanes = parentSecEl ? parentSecEl.querySelectorAll('.tab-pane') : tabPanes;

            scopeTabs.forEach(t => t.classList.remove('active'));
            scopePanes.forEach(p => p.classList.remove('active'));

            tab.classList.add('active');
            const targetPane = document.getElementById(targetId);
            if (targetPane) targetPane.classList.add('active');
        });
    });

    function switchDashboardTab(tabId) {
        if (tabId === 'section-account' || tabId === 'section-create' || tabId === 'section-content') {
            switchDashboardSection(tabId);
            return;
        }
        const parentSecKey = getParentSectionForTab(tabId);
        switchDashboardSection(parentSecKey);
        const parentSecEl = document.getElementById(`td-${parentSecKey}`);
        const scopeTabs = parentSecEl ? parentSecEl.querySelectorAll('.d-tab') : dTabs;
        const scopePanes = parentSecEl ? parentSecEl.querySelectorAll('.tab-pane') : tabPanes;

        scopeTabs.forEach(t => {
            if (t.getAttribute('data-tab') === tabId) t.classList.add('active');
            else t.classList.remove('active');
        });
        scopePanes.forEach(p => {
            if (p.id === tabId) {
                p.classList.add('active');
                p.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            } else {
                p.classList.remove('active');
            }
        });
    }
    window.switchDashboardTab = switchDashboardTab;

    function showSubmissionToast(title, message, isSuccess = true) {
        let toast = document.getElementById('teacher-action-toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'teacher-action-toast';
            toast.style.cssText = 'position:fixed; bottom:18px; left:50%; transform:translateX(-50%); z-index:99999; width:calc(100vw - 24px); max-width:440px; min-width:0; box-sizing:border-box; padding:14px 16px; border-radius:14px; box-shadow:0 10px 30px rgba(0,0,0,0.3); font-family:inherit; text-align:start; transition:all 0.3s ease; display:flex; align-items:center; gap:12px;';
            document.body.appendChild(toast);
        }
        toast.style.direction = document.documentElement.dir || 'rtl';
        toast.style.background = isSuccess ? '#1b4332' : '#721c24';
        toast.style.color = '#ffffff';
        toast.style.border = isSuccess ? '2px solid #2d6a4f' : '2px solid #dc3545';
        toast.innerHTML = `
            <i class="fas ${isSuccess ? 'fa-check-circle' : 'fa-exclamation-circle'}" style="font-size:1.8rem; color:${isSuccess ? '#52b788' : '#f8d7da'};"></i>
            <div>
                <strong style="font-size:1.05rem; display:block; margin-bottom:3px;">${title}</strong>
                <span style="font-size:0.88rem; opacity:0.95; line-height:1.4;">${message}</span>
            </div>
        `;
        toast.style.opacity = '1';
        toast.style.pointerEvents = 'auto';
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.pointerEvents = 'none';
        }, 5500);
    }

    // ==========================================
    // MULTI-FORMAT MALZAMA UPLOAD SYSTEM
    // (PowerPoint, HTML, Image, PDF)
    // ==========================================
    const formatButtons = document.querySelectorAll('.format-card-btn');
    const selectedFormatInput = document.getElementById('selected-malzama-format');
    const fileDropzone = document.getElementById('file-dropzone');
    const malzamaFileInput = document.getElementById('malzama-file-input');
    const fileChosenInfo = document.getElementById('file-chosen-info');
    const chosenFileName = document.getElementById('chosen-file-name');
    const chosenFileSize = document.getElementById('chosen-file-size');
    const dropzoneText = document.getElementById('dropzone-text');
    const htmlCodeGroup = document.getElementById('html-code-group');

    let uploadedFileData = null;
    let uploadedFileObject = null;
    let uploadedHtmlContent = null;
    let uploadedFileName = '';
    let uploadedFileSize = '';

    const teacherPasswordInput = document.getElementById('malzama-teacher-password');
    const toggleTeacherPwBtn = document.getElementById('toggle-malzama-pw-btn');
    const cfUploadErrorBanner = document.getElementById('cf-upload-error-banner');
    const cfUploadErrorText = document.getElementById('cf-upload-error-text');
    const malzamaSubmitBtn = document.getElementById('malzama-submit-btn');
    const cfTeacherLessonsGrid = document.getElementById('cf-teacher-lessons-grid');
    const cfTeacherLessonsStatus = document.getElementById('cf-teacher-lessons-status');
    const cfTeacherRefreshBtn = document.getElementById('cf-teacher-refresh-btn');

    function showCfUploadError(msg) {
        if (cfUploadErrorBanner && cfUploadErrorText) {
            cfUploadErrorText.textContent = msg;
            cfUploadErrorBanner.style.display = 'flex';
        }
    }

    function hideCfUploadError() {
        if (cfUploadErrorBanner) {
            cfUploadErrorBanner.style.display = 'none';
        }
    }

    if (toggleTeacherPwBtn && teacherPasswordInput) {
        toggleTeacherPwBtn.addEventListener('click', () => {
            const isHidden = teacherPasswordInput.type === 'password';
            teacherPasswordInput.type = isHidden ? 'text' : 'password';
            toggleTeacherPwBtn.innerHTML = isHidden
                ? '<i class="fas fa-eye-slash"></i>'
                : '<i class="fas fa-eye"></i>';
        });
    }

    async function loadTeacherCloudflareLessons() {
        if (!window.CloudflareLessons || !cfTeacherLessonsGrid) return;
        const activeLang = getActiveAppLang();
        if (cfTeacherLessonsStatus) {
            cfTeacherLessonsStatus.innerHTML = '<i class="fas fa-spinner fa-spin"></i> ...';
        }
        try {
            const lessons = await window.CloudflareLessons.fetchLessons();
            const langFiltered = (Array.isArray(lessons) ? lessons : []).filter(l => normLang(l && (l.lang || l.dialect), 'ku_ba') === activeLang);
            window.CloudflareLessons.renderLessonsGrid(cfTeacherLessonsGrid, langFiltered, {
                emptyText: tdt('cfEmpty')
            });
            if (cfTeacherLessonsStatus) {
                cfTeacherLessonsStatus.textContent = `${langFiltered.length} ${tdt('cfCountSuffix')}`;
            }
        } catch (err) {
            if (cfTeacherLessonsStatus) {
                cfTeacherLessonsStatus.innerHTML = `<span style="color:#dc2626;"><i class="fas fa-exclamation-circle"></i> ${err.message}</span>`;
            }
        }
    }

    if (cfTeacherRefreshBtn) {
        cfTeacherRefreshBtn.addEventListener('click', loadTeacherCloudflareLessons);
    }

    window.addEventListener('cloudflareLessonsUpdated', (ev) => {
        if (cfTeacherLessonsGrid && window.CloudflareLessons) {
            const activeLang = getActiveAppLang();
            const lessons = Array.isArray(ev.detail) ? ev.detail : window.CloudflareLessons.getCachedLessons();
            const langFiltered = (Array.isArray(lessons) ? lessons : []).filter(l => normLang(l && (l.lang || l.dialect), 'ku_ba') === activeLang);
            window.CloudflareLessons.renderLessonsGrid(cfTeacherLessonsGrid, langFiltered, {
                emptyText: tdt('cfEmpty')
            });
            if (cfTeacherLessonsStatus) {
                cfTeacherLessonsStatus.textContent = `${langFiltered.length} ${tdt('cfCountSuffix')}`;
            }
        }
        if (typeof refreshTeacherProfileUI === 'function') {
            refreshTeacherProfileUI();
        }
    });

    // Fetch lessons automatically when page loads
    loadTeacherCloudflareLessons();

    formatButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            formatButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const format = btn.getAttribute('data-format');
            selectedFormatInput.value = format;

            // Update UI based on format
            if (format === 'html') {
                if (htmlCodeGroup) htmlCodeGroup.style.display = 'block';
                if (dropzoneText) dropzoneText.textContent = tdt('fmtHtml');
                if (malzamaFileInput) malzamaFileInput.accept = '.html,.htm';
            } else if (format === 'pptx') {
                if (htmlCodeGroup) htmlCodeGroup.style.display = 'none';
                if (dropzoneText) dropzoneText.textContent = tdt('fmtPptx');
                if (malzamaFileInput) malzamaFileInput.accept = '.pptx,.ppt';
            } else if (format === 'image') {
                if (htmlCodeGroup) htmlCodeGroup.style.display = 'none';
                if (dropzoneText) dropzoneText.textContent = tdt('fmtImage');
                if (malzamaFileInput) malzamaFileInput.accept = '.png,.jpg,.jpeg,.webp';
            } else {
                if (htmlCodeGroup) htmlCodeGroup.style.display = 'none';
                if (dropzoneText) dropzoneText.textContent = tdt('fmtPdf');
                if (malzamaFileInput) malzamaFileInput.accept = '.pdf';
            }

            // Visual feedback on dropzone
            if (fileDropzone) {
                fileDropzone.style.borderColor = 'var(--blue-accent)';
                setTimeout(() => {
                    if (fileDropzone) fileDropzone.style.borderColor = '';
                }, 600);
            }
        });
    });

    // Dropzone drag and drop support (click is handled natively via <label for="malzama-file-input">)
    if (fileDropzone && malzamaFileInput) {

        // Drag and drop support
        fileDropzone.addEventListener('dragover', (e) => {
            e.preventDefault();
            fileDropzone.style.borderColor = 'var(--blue-accent)';
            fileDropzone.style.background = 'rgba(0,123,255,0.08)';
        });
        fileDropzone.addEventListener('dragleave', (e) => {
            e.preventDefault();
            fileDropzone.style.borderColor = '';
            fileDropzone.style.background = '';
        });
        fileDropzone.addEventListener('drop', (e) => {
            e.preventDefault();
            fileDropzone.style.borderColor = '';
            fileDropzone.style.background = '';
            if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                malzamaFileInput.files = e.dataTransfer.files;
                const changeEvt = new Event('change', { bubbles: true });
                malzamaFileInput.dispatchEvent(changeEvt);
            }
        });
    }

    const malzamaProgressBox = document.getElementById('malzama-upload-progress-box');
    const malzamaProgressBar = document.getElementById('malzama-upload-progress-bar');
    const malzamaPercentage = document.getElementById('malzama-upload-percentage');
    const malzamaDetail = document.getElementById('malzama-upload-detail');
    const malzamaStatusText = document.getElementById('malzama-upload-status-text');
    const malzamaProgressIcon = document.getElementById('malzama-progress-icon');
    malzamaFileInput.addEventListener('change', function (e) {
        const file = e.target.files[0];
        if (!file) return;

        hideCfUploadError();
        uploadedFileObject = file;
        uploadedFileName = file.name;
        const totalBytes = file.size;
        const totalMb = (totalBytes / (1024 * 1024)).toFixed(1);
        const totalFormatted = Number(totalMb) > 0.1 ? `${totalMb} MB` : `${Math.max(1, Math.round(totalBytes / 1024))} KB`;
        uploadedFileSize = totalFormatted;

        // Auto-detect format from extension
        const lowerName = file.name.toLowerCase();
        let detectedFormat = selectedFormatInput.value;
        if (lowerName.endsWith('.pptx') || lowerName.endsWith('.ppt')) {
            detectedFormat = 'pptx';
        } else if (lowerName.endsWith('.html') || lowerName.endsWith('.htm')) {
            detectedFormat = 'html';
        } else if (lowerName.endsWith('.png') || lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg') || lowerName.endsWith('.webp')) {
            detectedFormat = 'image';
        } else if (lowerName.endsWith('.pdf')) {
            detectedFormat = 'pdf';
        }

        // Activate corresponding format button
        formatButtons.forEach(b => {
            if (b.getAttribute('data-format') === detectedFormat) {
                b.classList.add('active');
                selectedFormatInput.value = detectedFormat;
            } else {
                b.classList.remove('active');
            }
        });

        // Initialize progress UI
        if (malzamaProgressBox) {
            malzamaProgressBox.style.display = 'block';
            if (malzamaProgressBar) malzamaProgressBar.style.width = '0%';
            if (malzamaPercentage) malzamaPercentage.textContent = '0%';
            if (malzamaDetail) malzamaDetail.textContent = `0 MB / ${totalFormatted}`;
            if (malzamaStatusText) malzamaStatusText.textContent = tdt('fileStartUpload');
            if (malzamaProgressIcon) {
                malzamaProgressIcon.className = 'fas fa-spinner fa-spin';
                malzamaProgressIcon.style.color = 'var(--blue-accent)';
            }
        }

        const reader = new FileReader();

        reader.onprogress = function (ev) {
            if (ev.lengthComputable && ev.total > 0) {
                const percent = Math.min(100, Math.round((ev.loaded / ev.total) * 100));
                const loadedMb = (ev.loaded / (1024 * 1024)).toFixed(1);
                if (malzamaProgressBar) malzamaProgressBar.style.width = `${percent}%`;
                if (malzamaPercentage) malzamaPercentage.textContent = `${percent}%`;
                if (malzamaDetail) malzamaDetail.textContent = `${loadedMb} MB / ${totalFormatted}`;
                if (malzamaStatusText) malzamaStatusText.textContent = tdt('filePrepPct', percent);
            }
        };

        reader.onload = function (event) {
            if (detectedFormat === 'html') {
                uploadedHtmlContent = event.target.result;
                uploadedFileData = event.target.result;
                if (htmlCodeGroup && document.getElementById('malzama-html-code')) {
                    document.getElementById('malzama-html-code').value = uploadedHtmlContent;
                }
            } else {
                uploadedFileData = event.target.result;
            }

            if (malzamaProgressBar) malzamaProgressBar.style.width = '100%';
            if (malzamaPercentage) malzamaPercentage.textContent = '100%';
            if (malzamaDetail) malzamaDetail.textContent = `${totalFormatted} / ${totalFormatted}`;
            if (malzamaStatusText) malzamaStatusText.textContent = tdt('fileReady');
            if (malzamaProgressIcon) {
                malzamaProgressIcon.className = 'fas fa-check-circle';
                malzamaProgressIcon.style.color = '#28a745';
            }
            fileChosenInfo.style.display = 'block';
            chosenFileName.textContent = uploadedFileName;
            chosenFileSize.textContent = uploadedFileSize;
            dropzoneText.textContent = `${tdt('fileSelectedPrefix')} ${uploadedFileName}`;
        };

        reader.onerror = function () {
            if (malzamaStatusText) malzamaStatusText.textContent = tdt('fileReadErr');
            if (malzamaProgressIcon) {
                malzamaProgressIcon.className = 'fas fa-exclamation-triangle';
                malzamaProgressIcon.style.color = '#dc3545';
            }
        };

        // For HTML files, reading as clean UTF-8 Text gives 0 latency, zero base64 bloat and flawless rendering
        if (detectedFormat === 'html') {
            reader.readAsText(file, 'utf-8');
        } else {
            reader.readAsDataURL(file);
        }
    });

    // Submit Malzama Form (Uploads to Cloudflare Worker API via FormData + Bearer Password)
    const addMalzamaForm = document.getElementById('add-malzama-form');
    let isSubmittingMalzama = false;
    addMalzamaForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (isSubmittingMalzama) return;
        hideCfUploadError();

        const malzamaScope = hierarchyControllers.malzama ? hierarchyControllers.malzama.getValues() : {
            grade: malzamaGradeSelect.value,
            branch: (document.getElementById('malzama-branch') || {}).value || '',
            departmentId: '',
            stage: '',
            subject: (document.getElementById('malzama-subject') || {}).value || (currentTeacher.subject || 'کیمیا')
        };
        const { grade, branch, departmentId, stage, subject } = malzamaScope;
        if (!isAuthorizedPublishScope(grade, departmentId, stage)) {
            const msg = tdt('scopeDeniedMsg');
            showCfUploadError(msg);
            showSubmissionToast(tdt('scopeDeniedTitle'), msg, false);
            return;
        }
        if (['10', '11', '12'].includes(String(grade)) && !branch) {
            const msg = tdt('branchReqErr');
            showCfUploadError(msg);
            showSubmissionToast(tdt('missingInfoTitle'), msg, false);
            if (hierarchyControllers.malzama) hierarchyControllers.malzama.focusBranch();
            return;
        }
        const chapter = document.getElementById('malzama-chapter').value.trim();
        const title = document.getElementById('malzama-title').value.trim();
        const url = document.getElementById('malzama-url').value.trim();
        const desc = document.getElementById('malzama-desc').value.trim();
        const lang = getStudyLangSelection(malzamaLangSelect);
        if (!lang) {
            const msg = tdt('langReqErr');
            showCfUploadError(msg);
            showSubmissionToast(tdt('missingInfoTitle'), msg, false);
            if (malzamaLangSelect) malzamaLangSelect.focus();
            return;
        }
        const format = selectedFormatInput.value;
        const htmlSnippet = document.getElementById('malzama-html-code') ? document.getElementById('malzama-html-code').value.trim() : '';
        const teacherPassword = teacherPasswordInput ? teacherPasswordInput.value.trim() : '';

        const activeCfUser = window.CloudflareLessons ? window.CloudflareLessons.getCurrentUser() : null;
        const resolvedTeacher = (typeof dataStore.resolvePublishingTeacher === 'function')
            ? dataStore.resolvePublishingTeacher(activeCfUser)
            : { id: currentTeacher.id, name: currentTeacher.name };
        const finalHtml = uploadedHtmlContent || htmlSnippet || (format === 'html' && uploadedFileData ? uploadedFileData : null);

        // Build File object if user typed HTML code directly without selecting a local file
        let fileForCloudflare = uploadedFileObject;
        if (!fileForCloudflare && finalHtml) {
            const safeBaseName = (title || 'lesson').replace(/[\\/:*?"<>|]/g, '_');
            fileForCloudflare = new File([finalHtml], `${safeBaseName}.html`, { type: 'text/html;charset=utf-8' });
        }

        if (!fileForCloudflare && !url && !(activeCfUser && (title || desc))) {
            const msg = tdt('missingFileOrUrl');
            showCfUploadError(msg);
            showSubmissionToast(tdt('missingInfoTitle'), msg, false);
            return;
        }

        isSubmittingMalzama = true;
        let cloudflareResultUrl = '';
        let uploadedToCloudflare = false;
        let cloudflareUploadStatus = '';
        let cloudflareUploadResp = null;

        try {
            // Upload to Cloudflare Worker (single canonical store when Cloudflare is active)
            if (window.CloudflareLessons && (fileForCloudflare || activeCfUser)) {
                const token = localStorage.getItem('parwarda_token') || localStorage.getItem('token') || teacherPassword;
                if (!activeCfUser && !token) {
                    const msg = tdt('loginRequiredMsg');
                    showCfUploadError(msg);
                    showSubmissionToast(tdt('loginRequiredTitle'), msg, false);
                    return;
                }

                const origBtnHtml = malzamaSubmitBtn ? malzamaSubmitBtn.innerHTML : '';
                if (malzamaSubmitBtn) {
                    malzamaSubmitBtn.disabled = true;
                    malzamaSubmitBtn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> ${tdt('cfUploadingBtn')}`;
                }
                if (fileForCloudflare && malzamaProgressBox) {
                    malzamaProgressBox.style.display = 'block';
                    if (malzamaProgressBar) malzamaProgressBar.style.width = '0%';
                    if (malzamaPercentage) malzamaPercentage.textContent = '0%';
                    if (malzamaStatusText) malzamaStatusText.textContent = tdt('cfUploadingStatus');
                    if (malzamaProgressIcon) {
                        malzamaProgressIcon.className = 'fas fa-spinner fa-spin';
                        malzamaProgressIcon.style.color = 'var(--blue-accent)';
                    }
                }

                try {
                    const authorId = activeCfUser ? activeCfUser.id : resolvedTeacher.id;
                    const authorName = resolvedTeacher.name || currentTeacher.name || tdt('defaultTeacher');
                    const authorRole = 'teacher';
                    const fullContent = [desc, url ? `${tdt('cfLinkPrefix')} ${url}` : ''].filter(Boolean).join('\n');

                    const lessonMeta = {
                        user_id: authorId,
                        author_name: authorName,
                        role: authorRole,
                        title: title,
                        content: fullContent,
                        description: fullContent,
                        grade: grade,
                        branch: branch,
                        departmentId: departmentId,
                        stage: stage,
                        subject: subject,
                        chapter: chapter,
                        lang: lang,
                        fileType: fileForCloudflare ? format : 'post',
                        fileName: uploadedFileName || (fileForCloudflare ? fileForCloudflare.name : ''),
                        fileSize: uploadedFileSize || '',
                        teacherName: authorName,
                        teacherId: resolvedTeacher.id,
                        createdAt: new Date().toISOString()
                    };

                    const uploadResp = await window.CloudflareLessons.uploadLesson({
                        file: fileForCloudflare,
                        meta: lessonMeta,
                        password: teacherPassword,
                        onProgress: (percent, loaded, total) => {
                            const loadedStr = loaded >= 1024 * 1024
                                ? `${(loaded / (1024 * 1024)).toFixed(1)} MB`
                                : `${Math.round(loaded / 1024)} KB`;
                            const totalStr = total >= 1024 * 1024
                                ? `${(total / (1024 * 1024)).toFixed(1)} MB`
                                : `${Math.round(total / 1024)} KB`;
                            if (malzamaProgressBar) malzamaProgressBar.style.width = `${percent}%`;
                            if (malzamaPercentage) malzamaPercentage.textContent = `${percent}%`;
                            if (malzamaDetail) malzamaDetail.textContent = `${loadedStr} / ${totalStr}`;
                            if (malzamaStatusText) malzamaStatusText.textContent = tdt('cfUploadingPct', percent);
                        }
                    });

                    uploadedToCloudflare = true;
                    cloudflareUploadResp = uploadResp || null;
                    if (uploadResp && uploadResp.data) {
                        cloudflareResultUrl = uploadResp.data.file_url || uploadResp.data.url || uploadResp.data.fileUrl || '';
                        cloudflareUploadStatus = String(uploadResp.data.status || '').toLowerCase();
                    }
                } catch (uploadErr) {
                    const errMsg = uploadErr && uploadErr.message
                        ? uploadErr.message
                        : tdt('cfUploadErrFallback');
                    showCfUploadError(errMsg);
                    showSubmissionToast(
                        uploadErr && uploadErr.status === 401 ? tdt('cfAuthErrTitle') : tdt('cfUploadErrTitle'),
                        errMsg,
                        false
                    );
                    if (malzamaStatusText) malzamaStatusText.textContent = errMsg;
                    if (malzamaProgressIcon) {
                        malzamaProgressIcon.className = 'fas fa-times-circle';
                        malzamaProgressIcon.style.color = '#dc3545';
                    }
                    if (uploadErr && uploadErr.status === 401 && teacherPasswordInput) {
                        teacherPasswordInput.focus();
                        teacherPasswordInput.select();
                    }
                    if (malzamaSubmitBtn) {
                        malzamaSubmitBtn.disabled = false;
                        malzamaSubmitBtn.innerHTML = origBtnHtml;
                    }
                    return;
                }

                if (malzamaSubmitBtn) {
                    malzamaSubmitBtn.disabled = false;
                    malzamaSubmitBtn.innerHTML = origBtnHtml;
                }
            }

            const canDirect = getCanDirectPublish();
            const resolvedMalzamaStatus = (cloudflareUploadStatus === 'approved' || canDirect) ? 'approved' : 'pending';
            let submittedMalzama = null;

            if (uploadedToCloudflare) {
                // Already published to Cloudflare Worker (/api/items); do NOT write a duplicate local record.
                const uploadedDataId = cloudflareUploadResp && cloudflareUploadResp.data && cloudflareUploadResp.data.id;
                const matchedLesson = (cloudflareUploadResp && Array.isArray(cloudflareUploadResp.lessons))
                    ? (cloudflareUploadResp.lessons.find(l => (uploadedDataId && String(l.id) === String(uploadedDataId)) || (cloudflareResultUrl && l.fileUrl === cloudflareResultUrl)) || null)
                    : null;
                submittedMalzama = matchedLesson || {
                    id: uploadedDataId || ('cf_' + Date.now()),
                    teacherId: resolvedTeacher.id,
                    teacherName: resolvedTeacher.name,
                    grade: grade,
                    branch: branch,
                    departmentId: departmentId,
                    stage: stage,
                    chapter: chapter,
                    title: title,
                    subject: subject,
                    fileType: fileForCloudflare ? format : 'post',
                    fileUrl: cloudflareResultUrl || url || '#',
                    htmlContent: finalHtml || null,
                    fileName: uploadedFileName || (fileForCloudflare ? `${title}.${format}` : title),
                    fileSize: uploadedFileSize || '',
                    description: desc,
                    lang: lang,
                    status: resolvedMalzamaStatus,
                    source: 'cloudflare'
                };
            } else {
                submittedMalzama = dataStore.submitMalzama({
                    teacherId: resolvedTeacher.id,
                    teacherName: resolvedTeacher.name,
                    grade: grade,
                    branch: branch,
                    departmentId: departmentId,
                    stage: stage,
                    chapter: chapter,
                    title: title,
                    subject: subject,
                    fileType: fileForCloudflare ? format : 'post',
                    fileUrl: url || '#',
                    fileData: uploadedFileData,
                    htmlContent: finalHtml || null,
                    fileName: uploadedFileName || (fileForCloudflare ? `${title}.${format}` : title),
                    fileSize: uploadedFileSize || (fileForCloudflare ? '1.5 MB' : ''),
                    description: desc,
                    lang: lang,
                    status: resolvedMalzamaStatus
                });
                if (submittedMalzama && submittedMalzama.status === 'pending') {
                    runTeacherSubmissionAiCheck(submittedMalzama, 'malzama');
                }
            }

            // Auto backup to Google Drive if connected
            const hasDrive = window.GoogleDriveService && window.GoogleDriveService.getAccessToken();
            if (hasDrive && submittedMalzama) {
                window.GoogleDriveService.backupEducationalItem(submittedMalzama, uploadedFileData).catch(err => console.warn('Drive backup note:', err));
            }

            showSubmissionToast(
                uploadedToCloudflare ? tdt('cfUploadedTitle') : tdt('linkSentTitle'),
                resolvedMalzamaStatus === 'approved'
                    ? (uploadedToCloudflare ? tdt('cfUploadedDesc') : tdt('fcSingleApproved'))
                    : 'بۆ پێداچوونا ڕۆبۆتی و ئەدمینی هاتە هنارتن ⏳'
            );
            addMalzamaForm.reset();
            if (malzamaGradeSelect) malzamaGradeSelect.value = grade || '12';
            const mbEl = document.getElementById('malzama-branch');
            if (mbEl && branch) mbEl.value = branch;
            if (malzamaLangSelect) {
                malzamaLangSelect.value = lang || teacherLang || 'ku_ba';
                malzamaLangSelect._manuallyPicked = false;
            }
            syncSharedSubjectLangDefault('malzama', true);
            uploadedFileData = null;
            uploadedFileObject = null;
            uploadedHtmlContent = null;
            uploadedFileName = '';
            uploadedFileSize = '';
            fileChosenInfo.style.display = 'none';
            dropzoneText.textContent = tdt('dropzoneReset');
            if (malzamaProgressBox) malzamaProgressBox.style.display = 'none';
            refreshTeacherProfileUI();
        } finally {
            isSubmittingMalzama = false;
        }
    });

    // ==========================================
    // 2. LIVE YOUTUBE URL PREVIEW, PLAYLIST IMPORTER & VIDEO SUBMISSION
    // ==========================================
    const addVideoForm = document.getElementById('add-video-form');
    const videoUrlInput = document.getElementById('video-url');
    const videoDescriptionInput = document.getElementById('video-description');
    const videoPreviewBox = document.getElementById('video-preview-box');
    const previewVideoId = document.getElementById('preview-video-id');
    const videoPreviewIframe = document.getElementById('video-preview-iframe');

    const playlistUrlInput = document.getElementById('td-playlist-url');
    const playlistFetchBtn = document.getElementById('td-playlist-fetch-btn');
    const playlistStatusBox = document.getElementById('td-playlist-status');
    const playlistResultsWrap = document.getElementById('td-playlist-results-wrap');
    const playlistTitleDisplay = document.getElementById('td-playlist-title-display');
    const playlistSummary = document.getElementById('td-playlist-summary');
    const playlistSelectAllCb = document.getElementById('td-playlist-select-all');
    const playlistSelectedCount = document.getElementById('td-playlist-selected-count');
    const playlistBulkChapterInput = document.getElementById('td-playlist-bulk-chapter');
    const playlistApplyChapterBtn = document.getElementById('td-playlist-apply-chapter-btn');
    const playlistItemsList = document.getElementById('td-playlist-items-list');
    const playlistPublishAllBtn = document.getElementById('td-playlist-publish-all-btn');
    const playlistClearBtn = document.getElementById('td-playlist-clear-btn');

    let playlistDraftVideos = [];
    let playlistMetaTitle = '';
    let isFetchingPlaylist = false;

    function extractPlaylistIdFromInput(raw) {
        const str = String(raw || '').trim();
        if (!str) return '';
        if (/^[A-Za-z0-9_-]{10,120}$/.test(str)) return str;
        try {
            const u = new URL(str);
            const listId = u.searchParams.get('list') || '';
            if (/^[A-Za-z0-9_-]{10,120}$/.test(listId)) return listId;
        } catch (e) {}
        const match = str.match(/[?&]list=([A-Za-z0-9_-]{10,120})/);
        return match ? match[1] : '';
    }

    function setPlaylistStatus(msg, kind) {
        if (!playlistStatusBox) return;
        if (!msg) {
            playlistStatusBox.style.display = 'none';
            playlistStatusBox.textContent = '';
            return;
        }
        playlistStatusBox.style.display = 'block';
        if (kind === 'error') {
            playlistStatusBox.style.background = 'rgba(220,38,38,0.12)';
            playlistStatusBox.style.color = '#ef4444';
            playlistStatusBox.style.border = '1px solid rgba(220,38,38,0.3)';
        } else if (kind === 'success') {
            playlistStatusBox.style.background = 'rgba(16,185,129,0.12)';
            playlistStatusBox.style.color = '#10b981';
            playlistStatusBox.style.border = '1px solid rgba(16,185,129,0.3)';
        } else {
            playlistStatusBox.style.background = 'rgba(14,165,233,0.12)';
            playlistStatusBox.style.color = '#0ea5e9';
            playlistStatusBox.style.border = '1px solid rgba(14,165,233,0.3)';
        }
        playlistStatusBox.textContent = msg;
    }

    function updatePlaylistSelectionStats() {
        const total = playlistDraftVideos.length;
        const selected = playlistDraftVideos.filter(v => v.selected).length;
        if (playlistSelectedCount) {
            playlistSelectedCount.textContent = tdt('plSelectedCount', selected, total);
        }
        if (playlistSelectAllCb) {
            playlistSelectAllCb.checked = total > 0 && selected === total;
            playlistSelectAllCb.indeterminate = selected > 0 && selected < total;
        }
        if (playlistPublishAllBtn) {
            playlistPublishAllBtn.disabled = selected === 0;
            playlistPublishAllBtn.style.opacity = selected === 0 ? '0.6' : '1';
        }
    }

    function renderPlaylistDraftCards() {
        if (!playlistItemsList || !playlistResultsWrap) return;
        if (!playlistDraftVideos.length) {
            playlistResultsWrap.style.display = 'none';
            playlistItemsList.innerHTML = '';
            return;
        }
        playlistResultsWrap.style.display = 'block';
        if (playlistTitleDisplay) {
            playlistTitleDisplay.textContent = playlistMetaTitle || 'YouTube Playlist';
        }
        if (playlistSummary) {
            playlistSummary.textContent = tdt('plSummary', playlistDraftVideos.length);
        }
        updatePlaylistSelectionStats();

        playlistItemsList.innerHTML = playlistDraftVideos.map((v, idx) => {
            const thumb = escapeHtml(v.thumbnail || `https://i.ytimg.com/vi/${encodeURIComponent(v.videoId || '')}/hqdefault.jpg`);
            const safeDur = v.duration ? `<span style="position:absolute; bottom:4px; left:4px; background:rgba(0,0,0,0.82); color:#fff; font-size:0.7rem; font-weight:700; padding:1px 5px; border-radius:4px; direction:ltr;">${escapeHtml(v.duration)}</span>` : '';
            return `
                <div class="td-pl-item-card" data-idx="${idx}" style="border:1px solid ${v.selected ? 'rgba(16,185,129,0.4)' : 'var(--border-color)'}; border-radius:12px; padding:10px; background:var(--surface-color); display:flex; flex-direction:column; gap:8px; ${v.selected ? '' : 'opacity:0.65;'}">
                    <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
                        <div style="display:flex; align-items:center; gap:10px; min-width:0;">
                            <input type="checkbox" class="td-pl-item-cb" data-idx="${idx}" ${v.selected ? 'checked' : ''} style="width:17px; height:17px; cursor:pointer; flex-shrink:0;">
                            <span style="font-size:0.78rem; font-weight:800; color:#fff; background:#ef4444; padding:2px 8px; border-radius:6px; flex-shrink:0;">#${idx + 1}</span>
                            <div style="position:relative; width:88px; height:50px; border-radius:7px; overflow:hidden; background:#000; flex-shrink:0;">
                                <img src="${thumb}" alt="" style="width:100%; height:100%; object-fit:cover; display:block;">
                                ${safeDur}
                            </div>
                            <a href="${escapeHtml(v.youtubeUrl)}" target="_blank" rel="noopener noreferrer" style="font-size:0.74rem; color:#0ea5e9; text-decoration:none; font-family:monospace; direction:ltr;">${escapeHtml(v.videoId)} <i class="fas fa-external-link-alt"></i></a>
                        </div>
                        <button type="button" class="btn-cancel td-pl-remove-btn" data-idx="${idx}" style="padding:4px 10px; font-size:0.78rem; color:#dc2626; border-color:rgba(220,38,38,0.35);">
                            <i class="fas fa-trash-alt"></i> ${escapeHtml(tdt('plRemoveBtn'))}
                        </button>
                    </div>

                    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:8px;">
                        <div>
                            <label style="display:block; font-size:0.75rem; font-weight:700; color:var(--secondary-text); margin-bottom:3px;">${escapeHtml(tdt('plCardTitleLbl'))}</label>
                            <input type="text" class="td-pl-title-inp" data-idx="${idx}" value="${escapeHtml(v.title)}" style="width:100%; padding:8px 10px; border-radius:8px; border:1px solid var(--border-color); background:var(--bg-color); color:var(--primary-text); font-family:inherit; font-size:0.86rem; box-sizing:border-box;">
                        </div>
                        <div>
                            <label style="display:block; font-size:0.75rem; font-weight:700; color:var(--secondary-text); margin-bottom:3px;">${escapeHtml(tdt('plCardChapterLbl'))}</label>
                            <input type="text" class="td-pl-chapter-inp" data-idx="${idx}" value="${escapeHtml(v.chapter || '')}" placeholder="${escapeHtml(tdt('plCardChapterPh'))}" style="width:100%; padding:8px 10px; border-radius:8px; border:1px solid var(--border-color); background:var(--bg-color); color:var(--primary-text); font-family:inherit; font-size:0.86rem; box-sizing:border-box;">
                        </div>
                    </div>

                    <div>
                        <label style="display:block; font-size:0.75rem; font-weight:700; color:var(--secondary-text); margin-bottom:3px;">${escapeHtml(tdt('plCardDescLbl'))}</label>
                        <textarea class="td-pl-desc-inp" data-idx="${idx}" rows="2" placeholder="${escapeHtml(tdt('plCardDescPh'))}" style="width:100%; padding:8px 10px; border-radius:8px; border:1px solid var(--border-color); background:var(--bg-color); color:var(--primary-text); font-family:inherit; font-size:0.82rem; box-sizing:border-box; line-height:1.45;">${escapeHtml(v.description || '')}</textarea>
                    </div>
                </div>
            `;
        }).join('');

        playlistItemsList.querySelectorAll('.td-pl-item-cb').forEach(cb => {
            cb.addEventListener('change', () => {
                const i = Number(cb.getAttribute('data-idx'));
                if (!Number.isNaN(i) && playlistDraftVideos[i]) {
                    playlistDraftVideos[i].selected = cb.checked;
                    const card = cb.closest('.td-pl-item-card');
                    if (card) {
                        card.style.borderColor = cb.checked ? 'rgba(16,185,129,0.4)' : 'var(--border-color)';
                        card.style.opacity = cb.checked ? '1' : '0.65';
                    }
                    updatePlaylistSelectionStats();
                }
            });
        });

        playlistItemsList.querySelectorAll('.td-pl-title-inp').forEach(inp => {
            inp.addEventListener('input', () => {
                const i = Number(inp.getAttribute('data-idx'));
                if (!Number.isNaN(i) && playlistDraftVideos[i]) playlistDraftVideos[i].title = inp.value;
            });
            inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') e.preventDefault(); });
        });

        playlistItemsList.querySelectorAll('.td-pl-chapter-inp').forEach(inp => {
            inp.addEventListener('input', () => {
                const i = Number(inp.getAttribute('data-idx'));
                if (!Number.isNaN(i) && playlistDraftVideos[i]) playlistDraftVideos[i].chapter = inp.value;
            });
            inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') e.preventDefault(); });
        });

        playlistItemsList.querySelectorAll('.td-pl-desc-inp').forEach(ta => {
            ta.addEventListener('input', () => {
                const i = Number(ta.getAttribute('data-idx'));
                if (!Number.isNaN(i) && playlistDraftVideos[i]) playlistDraftVideos[i].description = ta.value;
            });
        });

        playlistItemsList.querySelectorAll('.td-pl-remove-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const i = Number(btn.getAttribute('data-idx'));
                if (!Number.isNaN(i)) {
                    playlistDraftVideos.splice(i, 1);
                    renderPlaylistDraftCards();
                }
            });
        });
    }
    window.__tdRenderPlaylistDrafts = renderPlaylistDraftCards;

    async function fetchYoutubePlaylistVideos() {
        if (!playlistUrlInput || isFetchingPlaylist) return;
        const rawUrl = playlistUrlInput.value.trim();
        const listId = extractPlaylistIdFromInput(rawUrl);
        if (!listId) {
            setPlaylistStatus(tdt('plInvalidUrl'), 'error');
            return;
        }
        isFetchingPlaylist = true;
        if (playlistFetchBtn) {
            playlistFetchBtn.disabled = true;
            playlistFetchBtn.style.opacity = '0.7';
        }
        setPlaylistStatus(tdt('plFetching'), 'info');

        try {
            const resp = await fetch('/api/youtube/playlist', {
                method: 'POST',
                headers: getAuthHeaders(true),
                body: JSON.stringify({ url: rawUrl, playlistId: listId })
            });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok || !data.success || !Array.isArray(data.videos) || data.videos.length === 0) {
                setPlaylistStatus(data.error || tdt('plEmptyErr'), 'error');
                return;
            }
            const defaultChap = playlistBulkChapterInput ? playlistBulkChapterInput.value.trim() : '';
            playlistMetaTitle = data.playlistTitle || '';
            playlistDraftVideos = data.videos.map((v) => ({
                videoId: v.videoId,
                youtubeUrl: v.youtubeUrl || `https://www.youtube.com/watch?v=${v.videoId}`,
                title: v.title || '',
                description: v.description || '',
                chapter: defaultChap,
                duration: v.duration || '',
                thumbnail: v.thumbnail || `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`,
                selected: true
            }));
            setPlaylistStatus(tdt('plSummary', playlistDraftVideos.length), 'success');
            renderPlaylistDraftCards();
        } catch (err) {
            setPlaylistStatus(tdt('plFetchErr'), 'error');
        } finally {
            isFetchingPlaylist = false;
            if (playlistFetchBtn) {
                playlistFetchBtn.disabled = false;
                playlistFetchBtn.style.opacity = '1';
            }
        }
    }

    if (playlistFetchBtn) {
        playlistFetchBtn.addEventListener('click', fetchYoutubePlaylistVideos);
    }
    if (playlistUrlInput) {
        playlistUrlInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                fetchYoutubePlaylistVideos();
            }
        });
        playlistUrlInput.addEventListener('paste', () => {
            setTimeout(() => {
                if (extractPlaylistIdFromInput(playlistUrlInput.value)) {
                    fetchYoutubePlaylistVideos();
                }
            }, 60);
        });
    }
    if (playlistSelectAllCb) {
        playlistSelectAllCb.addEventListener('change', () => {
            const checked = playlistSelectAllCb.checked;
            playlistDraftVideos.forEach(v => { v.selected = checked; });
            renderPlaylistDraftCards();
        });
    }
    if (playlistApplyChapterBtn) {
        playlistApplyChapterBtn.addEventListener('click', () => {
            const chap = playlistBulkChapterInput ? playlistBulkChapterInput.value.trim() : '';
            playlistDraftVideos.forEach(v => { v.chapter = chap; });
            if (playlistItemsList) {
                playlistItemsList.querySelectorAll('.td-pl-chapter-inp').forEach(inp => { inp.value = chap; });
            }
            setPlaylistStatus(tdt('plChapterApplied'), 'success');
        });
    }
    if (playlistClearBtn) {
        playlistClearBtn.addEventListener('click', () => {
            playlistDraftVideos = [];
            playlistMetaTitle = '';
            if (playlistUrlInput) playlistUrlInput.value = '';
            setPlaylistStatus('', '');
            renderPlaylistDraftCards();
        });
    }
    if (playlistPublishAllBtn) {
        playlistPublishAllBtn.addEventListener('click', () => {
            const videoScope = hierarchyControllers.video ? hierarchyControllers.video.getValues() : {
                grade: videoGradeSelect.value,
                branch: (document.getElementById('video-branch') || {}).value || '',
                departmentId: '',
                stage: '',
                subject: (document.getElementById('video-subject') || {}).value || (currentTeacher.subject || 'کیمیا')
            };
            const { grade, branch, departmentId, stage, subject } = videoScope;
            if (!isAuthorizedPublishScope(grade, departmentId, stage)) {
                showSubmissionToast(tdt('scopeDeniedTitle'), tdt('scopeDeniedMsg'), false);
                return;
            }
            if (['10', '11', '12'].includes(String(grade)) && !branch) {
                showSubmissionToast(tdt('missingInfoTitle'), tdt('branchReqErr'), false);
                setPlaylistStatus(tdt('branchReqErr'), 'error');
                if (hierarchyControllers.video) hierarchyControllers.video.focusBranch();
                return;
            }
            const lang = getStudyLangSelection(videoLangSelect);
            if (!lang) {
                showSubmissionToast(tdt('missingInfoTitle'), tdt('langReqErr'), false);
                setPlaylistStatus(tdt('langReqErr'), 'error');
                if (videoLangSelect) videoLangSelect.focus();
                return;
            }

            const chosen = playlistDraftVideos
                .map((v) => ({
                    ...v,
                    title: String(v.title || '').trim(),
                    chapter: String(v.chapter || '').trim(),
                    description: String(v.description || '').trim()
                }))
                .filter(v => v.selected && v.title && dataStore.getYoutubeId(v.youtubeUrl));

            if (!chosen.length) {
                showSubmissionToast(tdt('missingInfoTitle'), tdt('plNoSelected'), false);
                setPlaylistStatus(tdt('plNoSelected'), 'error');
                return;
            }

            const canDirect = getCanDirectPublish();
            const batchStatus = canDirect ? 'approved' : 'pending';
            const now = Date.now();
            const savedList = [];

            // Save in reverse order so Lesson #1 sits at index 0 in the subject video list
            for (let i = chosen.length - 1; i >= 0; i--) {
                const item = chosen[i];
                const uniqId = `v_${now}_${i}_${Math.random().toString(36).slice(2, 6)}`;
                const saved = dataStore.submitVideo({
                    id: uniqId,
                    teacherId: currentTeacher.id,
                    teacherName: currentTeacher.name,
                    grade: grade,
                    branch: branch,
                    departmentId: departmentId,
                    stage: stage,
                    chapter: item.chapter,
                    title: item.title,
                    description: item.description,
                    youtubeUrl: item.youtubeUrl,
                    subject: subject,
                    lang: lang,
                    status: batchStatus,
                    createdAt: now + (chosen.length - i)
                });
                if (saved) savedList.push(saved);
            }

            if (batchStatus === 'pending' && savedList.length > 0) {
                savedList.slice(0, 15).forEach((vItem, idx) => {
                    setTimeout(() => runTeacherSubmissionAiCheck(vItem, 'video', { silent: true }), idx * 250);
                });
            }

            showSubmissionToast(
                tdt('plPublishedTitle', savedList.length),
                canDirect ? tdt('plPublishedApproved') : tdt('plPublishedPending')
            );

            playlistDraftVideos = [];
            playlistMetaTitle = '';
            if (playlistUrlInput) playlistUrlInput.value = '';
            if (playlistBulkChapterInput) playlistBulkChapterInput.value = '';
            setPlaylistStatus('', '');
            renderPlaylistDraftCards();
            if (videoLangSelect) {
                videoLangSelect.value = '';
                videoLangSelect._manuallyPicked = false;
            }
            syncSharedSubjectLangDefault('video', true);
            refreshTeacherProfileUI();
            switchDashboardTab('tab-my-items');
        });
    }

    function updateYoutubePreview() {
        if (!videoUrlInput || !videoPreviewBox) return;
        const val = videoUrlInput.value.trim();
        const vidId = dataStore.getYoutubeId(val);
        if (vidId) {
            videoPreviewBox.style.display = 'block';
            if (previewVideoId) previewVideoId.textContent = `ID: ${vidId}`;
            if (videoPreviewIframe) videoPreviewIframe.src = `https://www.youtube.com/embed/${vidId}`;
        } else {
            videoPreviewBox.style.display = 'none';
            if (videoPreviewIframe) videoPreviewIframe.src = '';
            const plId = extractPlaylistIdFromInput(val);
            if (plId && playlistUrlInput && val.toLowerCase().includes('youtube')) {
                playlistUrlInput.value = val;
                videoUrlInput.value = '';
                setPlaylistStatus(tdt('plDetectedRedirect'), 'info');
                const importBox = document.getElementById('td-playlist-import-box');
                if (importBox) importBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
                fetchYoutubePlaylistVideos();
            }
        }
    }

    if (videoUrlInput) {
        videoUrlInput.addEventListener('input', updateYoutubePreview);
        videoUrlInput.addEventListener('paste', () => setTimeout(updateYoutubePreview, 50));
    }

    addVideoForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const videoScope = hierarchyControllers.video ? hierarchyControllers.video.getValues() : {
            grade: videoGradeSelect.value,
            branch: (document.getElementById('video-branch') || {}).value || '',
            departmentId: '',
            stage: '',
            subject: (document.getElementById('video-subject') || {}).value || (currentTeacher.subject || 'کیمیا')
        };
        const { grade, branch, departmentId, stage, subject } = videoScope;
        if (!isAuthorizedPublishScope(grade, departmentId, stage)) {
            showSubmissionToast(tdt('scopeDeniedTitle'), tdt('scopeDeniedMsg'), false);
            return;
        }
        if (['10', '11', '12'].includes(String(grade)) && !branch) {
            showSubmissionToast(tdt('missingInfoTitle'), tdt('branchReqErr'), false);
            if (hierarchyControllers.video) hierarchyControllers.video.focusBranch();
            return;
        }
        const chapter = document.getElementById('video-chapter').value.trim();
        const title = document.getElementById('video-title').value.trim();
        const description = videoDescriptionInput ? videoDescriptionInput.value.trim() : '';
        const url = videoUrlInput.value.trim();
        const lang = getStudyLangSelection(videoLangSelect);
        if (!lang) {
            showSubmissionToast(tdt('missingInfoTitle'), tdt('langReqErr'), false);
            if (videoLangSelect) videoLangSelect.focus();
            return;
        }

        const vidId = dataStore.getYoutubeId(url);
        if (!vidId) {
            showSubmissionToast(tdt('errTitle'), tdt('invalidYoutube'), false);
            return;
        }

        const submittedVideo = dataStore.submitVideo({
            teacherId: currentTeacher.id,
            teacherName: currentTeacher.name,
            grade: grade,
            branch: branch,
            departmentId: departmentId,
            stage: stage,
            chapter: chapter,
            title: title,
            description: description,
            youtubeUrl: url,
            subject: subject,
            lang: lang,
            status: getCanDirectPublish() ? 'approved' : 'pending'
        });
        if (submittedVideo && submittedVideo.status === 'pending') {
            runTeacherSubmissionAiCheck(submittedVideo, 'video');
        }

        // Auto backup to Google Drive if connected
        const hasDrive = window.GoogleDriveService && window.GoogleDriveService.getAccessToken();
        if (hasDrive) {
            window.GoogleDriveService.backupEducationalItem(submittedVideo).catch(err => console.warn('Drive backup note:', err));
        }

        showSubmissionToast(
            hasDrive ? tdt('vidSentDriveTitle') : tdt('vidSentTitle'),
            hasDrive ? tdt('vidSentDriveDesc') : tdt('vidSentDesc')
        );

        addVideoForm.reset();
        if (hierarchyControllers.video) hierarchyControllers.video.refresh();
        if (videoLangSelect) {
            videoLangSelect.value = '';
            videoLangSelect._manuallyPicked = false;
        }
        syncSharedSubjectLangDefault('video', true);
        if (videoPreviewBox) videoPreviewBox.style.display = 'none';
        if (videoPreviewIframe) videoPreviewIframe.src = '';
        refreshTeacherProfileUI();
        switchDashboardTab('tab-my-items');
    });

    // ==========================================
    // 3. ADD QUIZ QUESTION (MCQ)
    // ==========================================
    const addQuizForm = document.getElementById('add-quiz-form');
    const tdQuizManualTranslateBtn = document.getElementById('td-quiz-manual-translate-btn');

    function sendManualQuizToMultiLangStudio(triggerBtn) {
        const quizScope = hierarchyControllers.quiz ? hierarchyControllers.quiz.getValues() : {
            grade: quizGradeSelect.value,
            branch: (document.getElementById('quiz-branch') || {}).value || '',
            departmentId: '',
            stage: '',
            subject: (document.getElementById('quiz-subject') || {}).value || (currentTeacher.subject || 'کیمیا')
        };
        const { grade, branch, departmentId, stage } = quizScope;
        if (!isAuthorizedPublishScope(grade, departmentId, stage)) {
            showSubmissionToast(tdt('scopeDeniedTitle'), tdt('scopeDeniedMsg'), false);
            return;
        }
        if (['10', '11', '12'].includes(String(grade)) && !branch) {
            showSubmissionToast(tdt('missingInfoTitle'), tdt('branchReqErr'), false);
            if (hierarchyControllers.quiz) hierarchyControllers.quiz.focusBranch();
            return;
        }
        const chapter = document.getElementById('quiz-chapter').value.trim();
        const question = document.getElementById('quiz-question').value.trim();
        const opt0 = document.getElementById('quiz-opt-0').value.trim();
        const opt1 = document.getElementById('quiz-opt-1').value.trim();
        const opt2 = document.getElementById('quiz-opt-2').value.trim();
        const opt3 = document.getElementById('quiz-opt-3').value.trim();
        const correctIndex = Number(document.getElementById('quiz-correct-index').value) || 0;
        const explanation = document.getElementById('quiz-explanation') ? document.getElementById('quiz-explanation').value.trim() : '';

        if (!question || !opt0 || !opt1) {
            showSubmissionToast(tdt('missingInfoTitle'), tdt('qzNoValid'), false);
            return;
        }
        const selectedLang = getStudyLangSelection(quizLangSelect);
        const seedLang = (selectedLang && selectedLang !== 'all') ? selectedLang : getActiveAppLang();
        const ctrl = window.__tdQuizStudioController;
        if (!ctrl) return;
        ctrl.addItems([{
            question,
            options: [opt0, opt1, opt2, opt3],
            correctIndex,
            explanation,
            chapter
        }], seedLang);
        const wrap = document.getElementById('td-quiz-studio-preview-wrap');
        if (wrap) wrap.scrollIntoView({ behavior: 'smooth', block: 'center' });
        ctrl.translateAll(triggerBtn);
    }

    if (tdQuizManualTranslateBtn) {
        tdQuizManualTranslateBtn.addEventListener('click', () => {
            sendManualQuizToMultiLangStudio(tdQuizManualTranslateBtn);
        });
    }

    addQuizForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const selectedLang = getStudyLangSelection(quizLangSelect);
        if (!selectedLang) {
            showSubmissionToast(tdt('missingInfoTitle'), tdt('langReqErr'), false);
            if (quizLangSelect) quizLangSelect.focus();
            return;
        }

        const quizScope = hierarchyControllers.quiz ? hierarchyControllers.quiz.getValues() : {
            grade: quizGradeSelect.value,
            branch: (document.getElementById('quiz-branch') || {}).value || '',
            departmentId: '',
            stage: '',
            subject: (document.getElementById('quiz-subject') || {}).value || (currentTeacher.subject || 'کیمیا')
        };
        const { grade, branch, departmentId, stage, subject } = quizScope;
        if (selectedLang === 'all' && !isCurriculumSharedSubject(subject)) {
            sendManualQuizToMultiLangStudio(tdQuizManualTranslateBtn);
            return;
        }
        if (!isAuthorizedPublishScope(grade, departmentId, stage)) {
            showSubmissionToast(tdt('scopeDeniedTitle'), tdt('scopeDeniedMsg'), false);
            return;
        }
        if (['10', '11', '12'].includes(String(grade)) && !branch) {
            showSubmissionToast(tdt('missingInfoTitle'), tdt('branchReqErr'), false);
            if (hierarchyControllers.quiz) hierarchyControllers.quiz.focusBranch();
            return;
        }
        const lang = selectedLang;
        const chapter = document.getElementById('quiz-chapter').value.trim();
        const question = document.getElementById('quiz-question').value.trim();
        const opt0 = document.getElementById('quiz-opt-0').value.trim();
        const opt1 = document.getElementById('quiz-opt-1').value.trim();
        const opt2 = document.getElementById('quiz-opt-2').value.trim();
        const opt3 = document.getElementById('quiz-opt-3').value.trim();
        const correctIndex = document.getElementById('quiz-correct-index').value;
        const explanation = document.getElementById('quiz-explanation') ? document.getElementById('quiz-explanation').value.trim() : '';

        const submittedQuiz = dataStore.submitQuiz({
            teacherId: currentTeacher.id,
            teacherName: currentTeacher.name,
            grade: grade,
            branch: branch,
            departmentId: departmentId,
            stage: stage,
            chapter: chapter,
            question: question,
            options: [opt0, opt1, opt2, opt3],
            correctIndex: correctIndex,
            explanation: explanation,
            subject: subject,
            lang: lang,
            status: getCanDirectPublish() ? 'approved' : 'pending'
        });
        if (submittedQuiz && submittedQuiz.status === 'pending') {
            runTeacherSubmissionAiCheck(submittedQuiz, 'quiz');
        }

        // Auto backup to Google Drive if connected
        const hasDrive = window.GoogleDriveService && window.GoogleDriveService.getAccessToken();
        if (hasDrive) {
            window.GoogleDriveService.backupEducationalItem(submittedQuiz).catch(err => console.warn('Drive backup note:', err));
        }

        showSubmissionToast(
            hasDrive ? tdt('quizSentDriveTitle') : tdt('quizSentTitle'),
            hasDrive ? tdt('quizSentDriveDesc') : tdt('quizSentDesc')
        );
        addQuizForm.reset();
        if (hierarchyControllers.quiz) hierarchyControllers.quiz.refresh();
        if (quizLangSelect) quizLangSelect.value = lang || teacherLang || 'ku_ba';
        refreshTeacherProfileUI();
        switchDashboardTab('tab-my-items');
    });

    // ==========================================
    // 4. MY SUBMISSIONS & STATUS
    // ==========================================
    const mySubmissionsContainer = document.getElementById('my-submissions-list');
    const filterStatusButtons = document.querySelectorAll('.filter-status-btn');
    let currentFilter = 'all';

    filterStatusButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            filterStatusButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.getAttribute('data-filter');
            renderMySubmissions();
        });
    });

    function renderMySubmissions() {
        const isAdmin = isSuperAdmin;
        const activeLang = getActiveAppLang();
        const matchesTabLang = (raw) => {
            const c = normLang(raw, 'ku_ba');
            return c === activeLang || c === 'all';
        };
        const vids = dataStore.getAllVideos(false, currentTeacher.id, isAdmin).filter(v => belongsToCurrentTeacher(v) && matchesTabLang(v.lang || v.dialect)).map(v => ({ ...v, type: 'video', source: v.source || 'local' }));
        const qzs = dataStore.getAllQuizzes(false, currentTeacher.id, isAdmin).filter(q => belongsToCurrentTeacher(q) && matchesTabLang(q.lang || q.dialect)).map(q => ({ ...q, type: 'quiz', source: q.source || 'local' }));
        const mlzs = getMergedTeacherMalzamas(activeLang);
        const fcs = (typeof dataStore.getAllFlashcards === 'function' ? dataStore.getAllFlashcards(false, currentTeacher.id, isAdmin) : [])
            .filter(c => belongsToCurrentTeacher(c) && matchesTabLang(c.lang || c.dialect))
            .map(c => ({ ...c, type: 'flashcard', source: c.source || 'local' }));

        let items = [...vids, ...qzs, ...mlzs, ...fcs].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

        if (currentFilter !== 'all') {
            items = items.filter(i => i.status === currentFilter);
        }

        if (items.length === 0) {
            mySubmissionsContainer.innerHTML = `
                <div style="text-align:center; padding: 40px; color: var(--secondary-text);">
                    <i class="fas fa-folder-open" style="font-size: 2.5rem; margin-bottom: 10px; opacity:0.5;"></i>
                    <p>${tdt('emptySubmissions')}</p>
                </div>
            `;
            return;
        }

        mySubmissionsContainer.innerHTML = items.map(item => {
            const localizedGName = typeof dataStore.getLocalizedGradeName === 'function'
                ? dataStore.getLocalizedGradeName(item.grade, activeLang)
                : ((gradesConfig.find(g => g.id === String(item.grade)) || {}).name || ('پۆلا ' + item.grade));
            const statusClass = item.status === 'approved' ? 'status-approved' : (item.status === 'rejected' ? 'status-rejected' : 'status-pending');
            const statusText = item.status === 'approved' ? tdt('statusApproved') : (item.status === 'rejected' ? tdt('statusRejected') : tdt('statusPending'));
            const statusIcon = item.status === 'approved' ? 'fa-check' : (item.status === 'rejected' ? 'fa-times' : 'fa-clock');

            let typeIcon = 'fa-video';
            let typeName = tdt('typeVideo');
            let itemDetails = '';

            if (item.type === 'video') {
                typeIcon = 'fa-youtube';
                typeName = tdt('typeVideo');
                itemDetails = `<strong>${item.title}</strong> — ${item.chapter || ''}`;
            } else if (item.type === 'quiz') {
                typeIcon = 'fa-question-circle';
                typeName = tdt('typeQuiz');
                itemDetails = `<strong>${item.question}</strong>`;
            } else if (item.type === 'flashcard') {
                typeIcon = 'fa-clone';
                typeName = tdt('typeFlashcard');
                itemDetails = `<strong>${item.front || ''}</strong> — ${item.back || ''}`;
            } else {
                typeName = item.fileType ? item.fileType.toUpperCase() : tdt('typeDoc');
                typeIcon = item.fileType === 'pptx' ? 'fa-file-powerpoint' : (item.fileType === 'html' ? 'fa-file-code' : (item.fileType === 'image' ? 'fa-file-image' : 'fa-file-pdf'));
                itemDetails = `<strong>${item.title}</strong> — ${item.chapter || ''} (${item.fileSize || tdt('driveTypeFile')})`;
            }

            const itemLangCode = normLang(item.lang || item.dialect, 'ku_ba');
            const langLabel = (typeof window.getLanguageLabelText === 'function')
                ? window.getLanguageLabelText(itemLangCode, activeLang)
                : dataStore.getLanguageLabel(itemLangCode);
            const deptBadgeObj = item.departmentId ? allDepartments.find(d => String(d.id) === String(item.departmentId)) : null;
            const normItemBr = (dataStore && typeof dataStore.normalizeBranchValue === 'function')
                ? dataStore.normalizeBranchValue(item.branch)
                : String(item.branch || '').toLowerCase();
            const branchBadgeHtml = ['10', '11', '12'].includes(String(item.grade)) && normItemBr
                ? (normItemBr === 'literary'
                    ? `<span style="font-size:0.75rem; background:rgba(217,119,6,0.14); color:#d97706; padding:2px 8px; border-radius:6px; font-weight:700;"><i class="fas fa-book-open"></i> ${tdt('badgeLit')}</span>`
                    : (normItemBr === 'both'
                        ? `<span style="font-size:0.75rem; background:rgba(16,185,129,0.14); color:#059669; padding:2px 8px; border-radius:6px; font-weight:700;"><i class="fas fa-layer-group"></i> ${tdt('badgeBoth')}</span>`
                        : `<span style="font-size:0.75rem; background:rgba(37,99,235,0.14); color:#2563eb; padding:2px 8px; border-radius:6px; font-weight:700;"><i class="fas fa-atom"></i> ${tdt('badgeSci')}</span>`))
                : '';

            return `
                <div class="submission-card" id="my-card-${item.id}">
                    <div style="flex:1; min-width:250px;">
                        <div style="display:flex; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
                            <span style="font-size:0.8rem; background:rgba(0,123,255,0.1); color:var(--blue-accent); padding:2px 8px; border-radius:6px;">
                                <i class="fas ${typeIcon}"></i> ${typeName}
                            </span>
                            <span style="font-size:0.8rem; color:var(--secondary-text);">
                                <i class="fas fa-graduation-cap"></i> ${localizedGName}
                            </span>
                            ${branchBadgeHtml}
                            ${deptBadgeObj ? `<span style="font-size:0.75rem; background:rgba(124,58,237,0.12); color:#7c3aed; padding:2px 8px; border-radius:6px; font-weight:700;">${locUniv(deptBadgeObj.nameKu)}${item.stage ? ` • ${item.stage}` : ''}</span>` : ''}
                            <span style="font-size:0.75rem; background:rgba(138,43,226,0.12); color:#8a2be2; padding:2px 8px; border-radius:999px; font-weight:700;">
                                <i class="fas fa-language"></i> ${langLabel}
                            </span>
                        </div>
                        <div style="font-size:0.95rem; margin-bottom:5px;">${itemDetails}</div>
                        <span class="status-badge ${statusClass}">
                            <i class="fas ${statusIcon}"></i> ${statusText}
                        </span>
                    </div>
                    <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
                        ${item.type === 'malzama' ? `
                            <button type="button" class="btn-cancel preview-doc-btn" data-id="${item.id}" style="padding:6px 12px; font-size:0.85rem;">
                                <i class="fas fa-eye"></i> ${tdt('viewBtn')}
                            </button>
                        ` : ''}
                        <button type="button" class="btn-cancel edit-my-item-btn" data-id="${item.id}" data-type="${item.type}" style="padding:6px 12px; font-size:0.85rem; color:#2563eb; border-color:rgba(37,99,235,0.35);">
                            <i class="fas fa-edit"></i> ${tdt('editBtn')}
                        </button>
                        <button type="button" class="btn-cancel delete-my-item-btn" data-id="${item.id}" data-type="${item.type}" style="padding:6px 12px; font-size:0.85rem; color:#dc3545; border-color:rgba(220,53,69,0.3);">
                            <i class="fas fa-trash-alt"></i> ${tdt('deleteBtn')}
                        </button>
                    </div>
                </div>
            `;
        }).join('');

        function showTdToast(msg, toastType) {
            if (window.CloudflareLessons && typeof window.CloudflareLessons.showToast === 'function') {
                window.CloudflareLessons.showToast(msg, toastType || 'info');
            }
        }

        function openTdDeleteConfirm(onConfirm) {
            let modal = document.getElementById('td-delete-confirm-modal');
            const curDir = document.documentElement.dir || 'rtl';
            if (!modal) {
                modal = document.createElement('div');
                modal.id = 'td-delete-confirm-modal';
                modal.style.cssText = 'display:none; position:fixed; inset:0; z-index:999999; background:rgba(15,23,42,0.75); backdrop-filter:blur(4px); align-items:center; justify-content:center; padding:14px;';
                modal.innerHTML = `
                    <div id="td-del-box" style="width:100%; max-width:400px; background:var(--surface-color, #ffffff); color:var(--primary-text, #111827); border-radius:18px; border:1px solid var(--border-color, #e5e7eb); box-shadow:0 20px 55px rgba(0,0,0,0.4); padding:22px; text-align:center; direction:${curDir};">
                        <div style="width:52px; height:52px; border-radius:50%; background:rgba(220,38,38,0.12); color:#dc2626; display:inline-flex; align-items:center; justify-content:center; font-size:1.4rem; margin-bottom:10px;">
                            <i class="fas fa-trash-alt"></i>
                        </div>
                        <h3 id="td-del-title" style="margin:0 0 8px; font-size:1.1rem;"></h3>
                        <p id="td-del-msg" style="margin:0 0 16px; font-size:0.9rem; color:var(--secondary-text, #6b7280);"></p>
                        <div style="display:flex; gap:10px; justify-content:center;">
                            <button type="button" id="td-del-cancel-btn" class="btn-cancel" style="flex:1; padding:9px 14px; border-radius:10px;"></button>
                            <button type="button" id="td-del-ok-btn" class="btn-save" style="flex:1; padding:9px 14px; border-radius:10px; background:#dc3545; color:#fff; border:none;"></button>
                        </div>
                    </div>
                `;
                document.body.appendChild(modal);
                modal.addEventListener('click', (e) => {
                    if (e.target === modal) modal.style.display = 'none';
                });
            }
            const box = modal.querySelector('#td-del-box');
            if (box) box.style.direction = curDir;
            const titleEl = modal.querySelector('#td-del-title');
            const msgEl = modal.querySelector('#td-del-msg');
            if (titleEl) titleEl.textContent = tdt('delConfirmTitle');
            if (msgEl) msgEl.textContent = tdt('delConfirmMsg');
            const cancelBtn = modal.querySelector('#td-del-cancel-btn');
            const okBtn = modal.querySelector('#td-del-ok-btn');
            cancelBtn.textContent = tdt('delCancel');
            okBtn.textContent = tdt('delOk');
            const freshOk = okBtn.cloneNode(true);
            okBtn.parentNode.replaceChild(freshOk, okBtn);
            const freshCancel = cancelBtn.cloneNode(true);
            cancelBtn.parentNode.replaceChild(freshCancel, cancelBtn);
            freshCancel.addEventListener('click', () => { modal.style.display = 'none'; });
            freshOk.addEventListener('click', () => {
                modal.style.display = 'none';
                if (typeof onConfirm === 'function') onConfirm();
            });
            modal.style.display = 'flex';
        }

        // Attach Edit
        document.querySelectorAll('.edit-my-item-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-id');
                const type = btn.getAttribute('data-type');
                const targetItem = items.find(i => String(i.id) === String(id) && i.type === type);
                if (!targetItem) return;
                if (window.CloudflareLessons && typeof window.CloudflareLessons.openUniversalEditModal === 'function') {
                    window.CloudflareLessons.openUniversalEditModal({
                        item: targetItem,
                        type: type,
                        source: targetItem.source === 'cloudflare' ? 'cloudflare' : 'local',
                        isAdmin: isSuperAdmin,
                        onSaved: () => refreshTeacherProfileUI()
                    });
                }
            });
        });

        // Attach Delete
        document.querySelectorAll('.delete-my-item-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-id');
                const type = btn.getAttribute('data-type');
                const targetItem = items.find(i => String(i.id) === String(id) && i.type === type);
                openTdDeleteConfirm(async () => {
                    let success = false;
                    if (targetItem && targetItem.source === 'cloudflare' && window.CloudflareLessons && typeof window.CloudflareLessons.deleteLesson === 'function') {
                        try {
                            await window.CloudflareLessons.deleteLesson({ id: id });
                            success = true;
                        } catch (e) {
                            success = false;
                        }
                        if (Array.isArray(targetItem._mergedLocalIds)) {
                            targetItem._mergedLocalIds.forEach(lid => {
                                try { dataStore.deleteItem(lid, type, currentTeacher.id, isSuperAdmin); } catch (e) {}
                            });
                        }
                    } else {
                        success = dataStore.deleteItem(id, type, currentTeacher.id, isSuperAdmin);
                    }
                    if (success) {
                        showTdToast(tdt('delSuccess'), 'info');
                        refreshTeacherProfileUI();
                    } else {
                        showTdToast(tdt('delFail'), 'error');
                    }
                });
            });
        });

        // Attach Document Preview inside Dashboard
        document.querySelectorAll('.preview-doc-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-id');
                const item = items.find(m => String(m.id) === String(id) && m.type === 'malzama')
                    || dataStore.getAllMalzamas(false, null, true).find(m => String(m.id) === String(id));
                if (item) {
                    openDashboardDocViewer(item);
                }
            });
        });
    }

    // Dashboard Document Viewer Modal
    const docModal = document.getElementById('doc-viewer-modal');
    const closeDocBtn = document.getElementById('close-doc-btn');
    const docViewport = document.getElementById('doc-viewer-viewport');
    const docModalTitle = document.getElementById('doc-modal-title');
    const docModalBadge = document.getElementById('doc-modal-format-badge');

    function openDashboardDocViewer(item) {
        docModalTitle.textContent = item.title;
        const formatType = item.fileType || 'pdf';
        docModalBadge.className = `format-badge ${formatType}`;
        docModalBadge.innerHTML = formatType.toUpperCase();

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
            const bindProxyOnLoad = (frameEl) => {
                if (!frameEl) return;
                if (window.CloudflareLessons && typeof window.CloudflareLessons.attachProxyLoadBridge === 'function') {
                    window.CloudflareLessons.attachProxyLoadBridge(frameEl);
                    return;
                }
                if (frameEl.dataset.parwardaProxyLoadBound === '1') return;
                frameEl.dataset.parwardaProxyLoadBound = '1';
                frameEl.addEventListener('load', () => {
                    try {
                        if (frameEl.contentWindow) {
                            frameEl.contentWindow.postMessage({ type: 'SET_API_KEY', apiKey: 'server-proxy' }, window.location.origin);
                        }
                    } catch (e) {}
                });
            };
            const rawHtml = dataStore.getHtmlContentFromItem(item);
            if (rawHtml) {
                const iframe = document.createElement('iframe');
                iframe.style.width = '100%';
                iframe.style.height = '100%';
                iframe.style.border = 'none';
                iframe.style.background = '#ffffff';
                iframe.style.borderRadius = '8px';
                iframe.setAttribute('allowfullscreen', 'true');
                iframe.setAttribute('allow', 'fullscreen; autoplay; microphone; clipboard-write; encrypted-media');
                bindProxyOnLoad(iframe);
                iframe.srcdoc = (window.CloudflareLessons && typeof window.CloudflareLessons.prepareHtmlForPreview === 'function')
                    ? window.CloudflareLessons.prepareHtmlForPreview(rawHtml, item.fileUrl)
                    : rawHtml;
                docViewport.innerHTML = '';
                docViewport.appendChild(iframe);
            } else if (item.fileUrl && item.fileUrl.startsWith('http')) {
                const iframe = document.createElement('iframe');
                iframe.src = item.fileUrl;
                iframe.style.width = '100%';
                iframe.style.height = '100%';
                iframe.style.border = 'none';
                iframe.style.background = '#ffffff';
                iframe.setAttribute('allowfullscreen', 'true');
                iframe.setAttribute('allow', 'fullscreen; autoplay; microphone; clipboard-write; encrypted-media');
                bindProxyOnLoad(iframe);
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
                        <h3>${tdt('htmlEmptyTitle')} (${item.title})</h3>
                        <p style="color:var(--secondary-text);">${tdt('htmlEmptyDesc')}</p>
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
                        <i class="fas fa-file-powerpoint" style="font-size:3rem; color:#d83b01; margin-bottom:12px;"></i>
                        <h3>${tdt('pptxLabel')} (${item.fileName || 'presentation.pptx'})</h3>
                        <p>${item.fileSize || 'PowerPoint Presentation'}</p>
                        <a href="${item.fileData || item.fileUrl}" download="${item.fileName || 'presentation.pptx'}" class="btn-save" style="background:#d83b01; text-decoration:none; padding:8px 20px;">
                            <i class="fas fa-download"></i> ${tdt('pptxDownload')}
                        </a>
                    </div>
                `;
            }
        }

        // Action buttons handling
        const docModalFullscreenBtn = document.getElementById('doc-modal-fullscreen-btn');
        const docModalDownloadBtn = document.getElementById('doc-modal-download-btn');
        if (docModalFullscreenBtn) {
            docModalFullscreenBtn.onclick = () => {
                const box = docModal ? docModal.querySelector('.doc-content-box') : docViewport;
                if (box && box.requestFullscreen) {
                    box.requestFullscreen().catch(() => {});
                } else if (docViewport && docViewport.requestFullscreen) {
                    docViewport.requestFullscreen().catch(() => {});
                }
            };
        }
        if (docModalDownloadBtn) {
            if (formatType === 'html') {
                const rawHtml = dataStore.getHtmlContentFromItem(item);
                if (rawHtml) {
                    const blob = new Blob([rawHtml], { type: 'text/html;charset=utf-8' });
                    docModalDownloadBtn.href = URL.createObjectURL(blob);
                    docModalDownloadBtn.download = item.fileName && item.fileName.endsWith('.html') ? item.fileName : `${item.title}.html`;
                } else {
                    docModalDownloadBtn.href = item.fileUrl || '#';
                    docModalDownloadBtn.download = item.fileName || 'document.html';
                }
            } else {
                docModalDownloadBtn.href = item.fileData || item.fileUrl || '#';
                docModalDownloadBtn.download = item.fileName || `${item.title}.${formatType}`;
            }
        }
        docModal.classList.add('open');
    }

    if (closeDocBtn) {
        closeDocBtn.addEventListener('click', () => {
            docModal.classList.remove('open');
            docViewport._fvtPdfToken = (docViewport._fvtPdfToken || 0) + 1;
            docViewport.innerHTML = '';
        });
    }

    // ==========================================
    // 5. TEACHER PROFILE MODAL
    // ==========================================
    const editProfileBtn = document.getElementById('edit-teacher-profile-btn');
    const profileModal = document.getElementById('teacher-profile-modal');
    const closeProfileModal = document.getElementById('close-profile-modal');
    const profileForm = document.getElementById('teacher-profile-form');

    const profName = document.getElementById('prof-name');
    const profSubject = document.getElementById('prof-subject');
    const profPhone = document.getElementById('prof-phone');
    const profBio = document.getElementById('prof-bio');
    const profLang = document.getElementById('prof-lang');
    const profAvatarPreview = document.getElementById('prof-avatar-preview');
    const profAvatarGallery = document.getElementById('prof-avatar-gallery');
    const profAvatarUpload = document.getElementById('prof-avatar-upload');
    let selectedTeacherAvatar = currentTeacher.avatar || (window.AvatarPresets ? window.AvatarPresets.getDefaultAvatar('teacher') : '');
    const profGeminiKeyInput = document.getElementById('prof-gemini-key-input');
    const profGeminiKeyToggle = document.getElementById('prof-gemini-key-toggle');
    const profGeminiModelSelect = document.getElementById('prof-gemini-model-select');
    const profGeminiStatus = document.getElementById('prof-gemini-status');
    const aiActiveModelBadge = document.getElementById('ai-active-model-badge');
    const aiActiveModelText = document.getElementById('ai-active-model-text');

    const profAiSettingsCard = document.getElementById('prof-ai-settings-card');

    function updateAiModelBadge() {
        const activeModel = typeof window.getUserGeminiModel === 'function'
            ? window.getUserGeminiModel()
            : (localStorage.getItem('custom_gemini_model') || 'gemini-2.5-flash');
        const label = typeof window.getGeminiModelDisplayName === 'function'
            ? window.getGeminiModelDisplayName(activeModel)
            : activeModel;
        const hasKey = Boolean(typeof window.getUserApiKey === 'function' ? window.getUserApiKey() : localStorage.getItem('user_gemini_api_key'));
        const badgeText = `${tdt('aiModelLabel')} ${label}${hasKey ? ' • ' + tdt('aiCustomKeyBadge') : ''}`;

        document.querySelectorAll('.js-ai-model-badge-text, #ai-active-model-text').forEach((el) => {
            el.textContent = badgeText;
        });
        document.querySelectorAll('.js-open-ai-settings-badge').forEach((btn) => {
            if (hasKey) {
                btn.style.background = 'rgba(16,185,129,0.14)';
                btn.style.color = '#059669';
                btn.style.borderColor = 'rgba(16,185,129,0.35)';
            } else {
                btn.style.background = 'rgba(0,180,216,0.15)';
                btn.style.color = '#00b4d8';
                btn.style.borderColor = 'rgba(0,180,216,0.3)';
            }
        });
        if (profGeminiStatus) {
            profGeminiStatus.textContent = hasKey ? tdt('aiCustomKeyActive') : tdt('aiServerKeyActive');
        }
    }
    updateAiModelBadge();
    window.addEventListener('parwardaAiConfigChanged', updateAiModelBadge);
    window.addEventListener('parwardaSettingsApplied', updateAiModelBadge);

    const SOCIAL_INPUT_KEYS = ['facebook', 'instagram', 'snapchat', 'whatsapp', 'viber', 'tiktok', 'twitter', 'telegram', 'youtube', 'website'];
    const profShareUrlPreview = document.getElementById('prof-share-url-preview');
    const profCopyLinkBtn = document.getElementById('prof-copy-link-btn');
    const copyTeacherProfileLinkBtn = document.getElementById('copy-teacher-profile-link-btn');

    function getMyPublicProfileUrl() {
        if (typeof dataStore.getTeacherProfileUrl === 'function') {
            return dataStore.getTeacherProfileUrl(currentTeacher);
        }
        const key = currentTeacher.id || currentTeacher.cfUserId || currentTeacher.username || '';
        return new URL(`teacher-profile.html?teacher=${encodeURIComponent(String(key))}`, window.location.href).toString();
    }

    async function copyPublicProfileLinkToClipboard() {
        const shareUrl = getMyPublicProfileUrl();
        let copied = false;
        try {
            if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                await navigator.clipboard.writeText(shareUrl);
                copied = true;
            }
        } catch (e) {}
        if (!copied) {
            try {
                const ta = document.createElement('textarea');
                ta.value = shareUrl;
                ta.setAttribute('readonly', '');
                ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
                document.body.appendChild(ta);
                ta.select();
                copied = document.execCommand('copy');
                document.body.removeChild(ta);
            } catch (e2) {}
        }
        if (copied) {
            showSubmissionToast(tdt('linkCopiedTitle'), tdt('linkCopiedDesc'), true);
        } else if (profShareUrlPreview) {
            openTeacherProfileModal(false);
            profShareUrlPreview.focus();
            profShareUrlPreview.select();
        }
    }

    if (copyTeacherProfileLinkBtn) {
        copyTeacherProfileLinkBtn.addEventListener('click', copyPublicProfileLinkToClipboard);
    }
    if (profCopyLinkBtn) {
        profCopyLinkBtn.addEventListener('click', copyPublicProfileLinkToClipboard);
    }

    const profModalTabBtns = document.querySelectorAll('#td-prof-modal-tabs .td-prof-tab-btn');
    const profModalPanels = document.querySelectorAll('#teacher-profile-form .td-prof-panel');

    function switchTeacherProfileModalTab(tabKey) {
        const key = tabKey || 'basic';
        profModalTabBtns.forEach(b => b.classList.toggle('active', b.getAttribute('data-proftab') === key));
        profModalPanels.forEach(p => p.classList.toggle('active', p.id === `td-prof-panel-${key}`));
    }

    profModalTabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            switchTeacherProfileModalTab(btn.getAttribute('data-proftab') || 'basic');
        });
    });

    function openTeacherProfileModal(focusAiOrTab = false) {
        const targetTab = (focusAiOrTab === true || focusAiOrTab === 'ai')
            ? 'ai'
            : (focusAiOrTab === 'social' ? 'social' : 'basic');
        switchTeacherProfileModalTab(targetTab);
        profName.value = currentTeacher.name || '';
        profSubject.value = currentTeacher.subject || '';
        profPhone.value = currentTeacher.phone || '';
        profBio.value = currentTeacher.bio || '';
        if (profLang) profLang.value = currentTeacher.lang || 'ku_ba';
        if (profShareUrlPreview) {
            profShareUrlPreview.value = getMyPublicProfileUrl();
        }
        const existingSocial = (currentTeacher.socialLinks && typeof currentTeacher.socialLinks === 'object') ? currentTeacher.socialLinks : {};
        SOCIAL_INPUT_KEYS.forEach((k) => {
            const inp = document.getElementById(`prof-social-${k}`);
            if (inp) inp.value = existingSocial[k] || '';
        });
        if (profGeminiKeyInput) {
            profGeminiKeyInput.value = typeof window.getUserApiKey === 'function'
                ? window.getUserApiKey()
                : (localStorage.getItem('user_gemini_api_key') || localStorage.getItem('custom_gemini_api_key') || '');
        }
        if (profGeminiModelSelect) {
            profGeminiModelSelect.value = typeof window.getUserGeminiModel === 'function'
                ? window.getUserGeminiModel()
                : (localStorage.getItem('custom_gemini_model') || 'gemini-2.5-flash');
        }
        updateAiModelBadge();
        selectedTeacherAvatar = currentTeacher.avatar || (window.AvatarPresets ? window.AvatarPresets.getDefaultAvatar('teacher') : '');
        if (profAvatarPreview && selectedTeacherAvatar) {
            profAvatarPreview.src = selectedTeacherAvatar;
        }
        if (profAvatarGallery && window.AvatarPresets) {
            window.AvatarPresets.renderAvatarPicker(profAvatarGallery, {
                role: 'teacher',
                selectedUrl: selectedTeacherAvatar,
                compact: true,
                onSelect: (url) => {
                    selectedTeacherAvatar = url;
                    if (profAvatarPreview) profAvatarPreview.src = url;
                }
            });
        }
        profileModal.style.display = 'flex';
        if (targetTab === 'ai' && profAiSettingsCard) {
            setTimeout(() => {
                if (profGeminiKeyInput) profGeminiKeyInput.focus();
            }, 120);
        }
    }

    document.querySelectorAll('.js-open-ai-settings-badge').forEach((badge) => {
        badge.addEventListener('click', () => openTeacherProfileModal('ai'));
    });

    document.querySelectorAll('.js-open-prof-tab').forEach((btn) => {
        btn.addEventListener('click', () => openTeacherProfileModal(btn.getAttribute('data-proftab') || 'basic'));
    });

    if (profGeminiKeyToggle && profGeminiKeyInput) {
        profGeminiKeyToggle.addEventListener('click', () => {
            const isHidden = profGeminiKeyInput.type === 'password';
            profGeminiKeyInput.type = isHidden ? 'text' : 'password';
            profGeminiKeyToggle.innerHTML = isHidden ? '<i class="fas fa-eye-slash"></i>' : '<i class="fas fa-eye"></i>';
        });
    }

    if (profAvatarUpload) {
        profAvatarUpload.addEventListener('change', (e) => {
            const file = e.target.files && e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (ev) => {
                selectedTeacherAvatar = ev.target.result;
                if (profAvatarPreview) profAvatarPreview.src = selectedTeacherAvatar;
            };
            reader.readAsDataURL(file);
        });
    }

    editProfileBtn.addEventListener('click', () => openTeacherProfileModal(false));

    closeProfileModal.addEventListener('click', () => {
        profileModal.style.display = 'none';
    });

    profileForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const selectedProfLang = profLang ? normLang(profLang.value, '') : (currentTeacher.lang || 'ku_ba');
        if (profLang && !selectedProfLang) {
            showSubmissionToast(tdt('missingInfoTitle'), tdt('langReqErr'), false);
            profLang.focus();
            return;
        }
        const rawSocial = {};
        SOCIAL_INPUT_KEYS.forEach((k) => {
            const inp = document.getElementById(`prof-social-${k}`);
            if (inp && inp.value.trim()) rawSocial[k] = inp.value.trim();
        });
        const cleanSocial = typeof dataStore.normalizeSocialLinks === 'function'
            ? dataStore.normalizeSocialLinks(rawSocial)
            : rawSocial;
        const finalAvatar = selectedTeacherAvatar || currentTeacher.avatar || (window.AvatarPresets ? window.AvatarPresets.getDefaultAvatar('teacher') : '');
        const updated = dataStore.saveTeacher({
            id: currentTeacher.id,
            cfUserId: currentTeacher.cfUserId || (cfAuthUser && cfAuthUser.id ? String(cfAuthUser.id) : ''),
            username: currentTeacher.username || (cfAuthUser && cfAuthUser.username ? String(cfAuthUser.username) : ''),
            name: profName.value.trim(),
            subject: profSubject.value.trim(),
            phone: profPhone.value.trim(),
            bio: profBio.value.trim(),
            lang: selectedProfLang || currentTeacher.lang || 'ku_ba',
            avatar: finalAvatar,
            socialLinks: cleanSocial
        });
        currentTeacher = updated;

        const nextApiKey = profGeminiKeyInput ? profGeminiKeyInput.value.trim() : '';
        const nextModel = profGeminiModelSelect ? profGeminiModelSelect.value : 'gemini-2.5-flash';
        if (typeof window.saveUserAiConfig === 'function') {
            window.saveUserAiConfig({ apiKey: nextApiKey, model: nextModel, syncServer: false });
        } else {
            if (nextApiKey) {
                localStorage.setItem('user_gemini_api_key', nextApiKey);
                localStorage.setItem('custom_gemini_api_key', nextApiKey);
            } else {
                localStorage.removeItem('user_gemini_api_key');
                localStorage.removeItem('custom_gemini_api_key');
            }
            localStorage.setItem('custom_gemini_model', nextModel);
        }
        updateAiModelBadge();

        try {
            const profNow = JSON.parse(localStorage.getItem('app_user_profile') || 'null');
            if (profNow) {
                profNow.avatar = finalAvatar;
                profNow.name = updated.name;
                profNow.bio = updated.bio;
                profNow.subject = updated.subject;
                profNow.phone = updated.phone;
                profNow.lang = updated.lang;
                profNow.socialLinks = cleanSocial;
                profNow.teacherId = updated.id;
                localStorage.setItem('app_user_profile', JSON.stringify(profNow));
            }
            const loggedNow = JSON.parse(localStorage.getItem('app_logged_in_user') || 'null');
            if (loggedNow) {
                loggedNow.displayName = updated.name;
                loggedNow.full_name = updated.name;
                loggedNow.photoURL = finalAvatar;
                localStorage.setItem('app_logged_in_user', JSON.stringify(loggedNow));
            }
        } catch (err) {}

        if (window.CloudflareLessons && window.CloudflareLessons.getCurrentUser()) {
            const curCf = window.CloudflareLessons.getCurrentUser();
            if (curCf.role !== 'admin') {
                curCf.full_name = updated.name;
            }
            curCf.settings = Object.assign({}, curCf.settings || {}, {
                geminiApiKey: nextApiKey,
                geminiModel: nextModel,
                socialLinks: cleanSocial,
                teacherDisplayName: updated.name,
                bio: updated.bio,
                subject: updated.subject,
                phone: updated.phone,
                lang: updated.lang
            });
            if (finalAvatar && finalAvatar.length <= 180000) curCf.settings.avatar = finalAvatar;
            localStorage.setItem('parwarda_cf_user', JSON.stringify(curCf));
            localStorage.setItem('parwarda_user', JSON.stringify(curCf));

            const serverPayload = {
                geminiApiKey: nextApiKey,
                geminiModel: nextModel,
                socialLinks: cleanSocial,
                teacherDisplayName: updated.name,
                bio: updated.bio,
                subject: updated.subject,
                phone: updated.phone,
                lang: updated.lang
            };
            if (finalAvatar && finalAvatar.length <= 180000) serverPayload.avatar = finalAvatar;
            window.CloudflareLessons.saveUserSettingsToServer(serverPayload);
        }

        profileModal.style.display = 'none';
        refreshTeacherProfileUI();
        showSubmissionToast(tdt('profileSavedTitle'), tdt('profileSavedDesc'));
    });

    // ==========================================
    // 6. GEMINI AI STUDIO (POWERPOINT & QUIZZES)
    // ==========================================
    const aiForm = document.getElementById('ai-generator-form');
    const aiDropzone = document.getElementById('ai-dropzone');
    const aiFileInput = document.getElementById('ai-file-input');
    const aiFileChosenInfo = document.getElementById('ai-file-chosen-info');
    const aiFileName = document.getElementById('ai-file-name');
    const aiFileSize = document.getElementById('ai-file-size');
    const btnRemoveAiFile = document.getElementById('btn-remove-ai-file');
    const aiLoadingBox = document.getElementById('ai-loading-box');
    const aiLoadingStatusText = document.getElementById('ai-loading-status-text');
    const aiResultBox = document.getElementById('ai-result-box');
    const aiPresentationIframe = document.getElementById('ai-presentation-iframe');
    const aiQuizzesCardsContainer = document.getElementById('ai-quizzes-cards-container');
    const aiQuizzesCountBadge = document.getElementById('ai-quizzes-count-badge');
    const aiResultTitle = document.getElementById('ai-result-title');
    const aiResultMeta = document.getElementById('ai-result-meta');

    // Quick question count pills
    const quickQCountBtns = document.querySelectorAll('.btn-quick-qcount');
    const aiQuestionsCountInput = document.getElementById('ai-questions-count');
    quickQCountBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            quickQCountBtns.forEach(b => {
                b.classList.remove('active');
                b.style.background = '';
                b.style.color = '';
            });
            btn.classList.add('active');
            btn.style.background = 'var(--blue-accent)';
            btn.style.color = '#ffffff';
            if (aiQuestionsCountInput) {
                aiQuestionsCountInput.value = btn.getAttribute('data-count');
            }
        });
    });

    // File selection & dropzone
    let aiSelectedFileBase64 = null;
    let aiSelectedFileType = null;

    if (aiDropzone && aiFileInput) {
        // Click is handled natively via <label for="ai-file-input">

        aiDropzone.addEventListener('dragover', (e) => {
            e.preventDefault();
            aiDropzone.style.borderColor = 'var(--blue-accent)';
            aiDropzone.style.background = 'rgba(0,180,216,0.1)';
        });

        aiDropzone.addEventListener('dragleave', () => {
            aiDropzone.style.borderColor = '#00b4d8';
            aiDropzone.style.background = 'rgba(0,180,216,0.03)';
        });

        aiDropzone.addEventListener('drop', (e) => {
            e.preventDefault();
            aiDropzone.style.borderColor = '#00b4d8';
            aiDropzone.style.background = 'rgba(0,180,216,0.03)';
            if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                handleAiFileUpload(e.dataTransfer.files[0]);
            }
        });

        aiFileInput.addEventListener('change', (e) => {
            if (e.target.files && e.target.files[0]) {
                handleAiFileUpload(e.target.files[0]);
            }
        });
    }

    // Progress UI Elements for AI File
    const aiUploadProgressBox = document.getElementById('ai-upload-progress-box');
    const aiUploadProgressBar = document.getElementById('ai-upload-progress-bar');
    const aiUploadPercentage = document.getElementById('ai-upload-percentage');
    const aiUploadDetail = document.getElementById('ai-upload-detail');
    const aiUploadStatusText = document.getElementById('ai-upload-status-text');
    const aiProgressIcon = document.getElementById('ai-progress-icon');

    function handleAiFileUpload(file) {
        if (!file) return;

        aiFileName.textContent = file.name;
        const totalBytes = file.size;
        const totalMb = (totalBytes / (1024 * 1024)).toFixed(1);
        const totalFormatted = totalMb > 0.1 ? `${totalMb} MB` : `${Math.round(totalBytes / 1024)} KB`;
        aiFileSize.textContent = totalFormatted;
        aiSelectedFileType = file.type || 'application/octet-stream';

        // Display progress bar and reset
        if (aiUploadProgressBox) {
            aiUploadProgressBox.style.display = 'block';
            if (aiUploadProgressBar) aiUploadProgressBar.style.width = '0%';
            if (aiUploadPercentage) aiUploadPercentage.textContent = '0%';
            if (aiUploadDetail) aiUploadDetail.textContent = `0 MB / ${totalFormatted}`;
            if (aiUploadStatusText) aiUploadStatusText.textContent = tdt('fileStartUpload');
            if (aiProgressIcon) {
                aiProgressIcon.className = 'fas fa-spinner fa-spin';
                aiProgressIcon.style.color = '#00b4d8';
            }
        }

        const reader = new FileReader();

        reader.onprogress = (e) => {
            if (e.lengthComputable && e.total > 0) {
                const percent = Math.min(100, Math.round((e.loaded / e.total) * 100));
                const loadedMb = (e.loaded / (1024 * 1024)).toFixed(1);
                if (aiUploadProgressBar) aiUploadProgressBar.style.width = `${percent}%`;
                if (aiUploadPercentage) aiUploadPercentage.textContent = `${percent}%`;
                if (aiUploadDetail) aiUploadDetail.textContent = `${loadedMb} MB / ${totalFormatted}`;
                if (aiUploadStatusText) aiUploadStatusText.textContent = tdt('fileReadingPct', percent);
            }
        };

        reader.onload = (e) => {
            aiSelectedFileBase64 = e.target.result;
            if (aiUploadProgressBar) aiUploadProgressBar.style.width = '100%';
            if (aiUploadPercentage) aiUploadPercentage.textContent = '100%';
            if (aiUploadDetail) aiUploadDetail.textContent = `${totalFormatted} / ${totalFormatted}`;
            if (aiUploadStatusText) aiUploadStatusText.textContent = tdt('fileReadyAi');
            if (aiProgressIcon) {
                aiProgressIcon.className = 'fas fa-check-circle';
                aiProgressIcon.style.color = '#28a745';
            }
            if (aiFileChosenInfo) aiFileChosenInfo.style.display = 'block';
        };

        reader.onerror = () => {
            if (aiUploadStatusText) aiUploadStatusText.textContent = tdt('fileReadErr');
            if (aiProgressIcon) {
                aiProgressIcon.className = 'fas fa-exclamation-triangle';
                aiProgressIcon.style.color = '#dc3545';
            }
        };

        reader.readAsDataURL(file);
    }

    if (btnRemoveAiFile) {
        btnRemoveAiFile.addEventListener('click', () => {
            aiSelectedFileBase64 = null;
            aiSelectedFileType = null;
            if (aiFileInput) aiFileInput.value = '';
            if (aiFileChosenInfo) aiFileChosenInfo.style.display = 'none';
            if (aiUploadProgressBox) aiUploadProgressBox.style.display = 'none';
        });
    }

    // Latest Generated AI Output
    let currentAiOutput = null;

    // AI Form Submission Handler (Server-side Gemini API)
    if (aiForm) {
        aiForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const aiScope = hierarchyControllers.ai ? hierarchyControllers.ai.getValues() : {
                grade: document.getElementById('ai-grade').value,
                branch: (document.getElementById('ai-branch') || {}).value || '',
                departmentId: '',
                stage: '',
                subject: document.getElementById('ai-subject').value
            };
            const { grade, branch, departmentId, stage, subject } = aiScope;
            if (!isAuthorizedPublishScope(grade, departmentId, stage)) {
                showSubmissionToast(tdt('scopeDeniedTitle'), tdt('scopeDeniedMsg'), false);
                return;
            }
            if (['10', '11', '12'].includes(String(grade)) && !branch) {
                showSubmissionToast(tdt('missingInfoTitle'), tdt('branchReqErr'), false);
                if (hierarchyControllers.ai) hierarchyControllers.ai.focusBranch();
                return;
            }
            const aiLangSelectEl = document.getElementById('ai-lang');
            const lang = aiLangSelectEl ? normLang(aiLangSelectEl.value, '') : '';
            if (!lang) {
                showSubmissionToast(tdt('missingInfoTitle'), tdt('langReqErr'), false);
                if (aiLangSelectEl) aiLangSelectEl.focus();
                return;
            }
            const chapter = document.getElementById('ai-chapter').value.trim();
            const title = document.getElementById('ai-title').value.trim();
            const notes = document.getElementById('ai-notes-text') ? document.getElementById('ai-notes-text').value.trim() : '';
            const questionsCount = Number(document.getElementById('ai-questions-count').value) || 5;
            const teacherIdeas = document.getElementById('ai-teacher-ideas') ? document.getElementById('ai-teacher-ideas').value.trim() : '';

            // Show loading box and scroll
            aiLoadingBox.style.display = 'block';
            aiResultBox.style.display = 'none';
            aiLoadingBox.scrollIntoView({ behavior: 'smooth' });

            const statusMessages = [
                tdt('aiStatus1'),
                tdt('aiStatus2'),
                tdt('aiStatus3', questionsCount),
                tdt('aiStatus4')
            ];
            let statusIdx = 0;
            if (aiLoadingStatusText) aiLoadingStatusText.textContent = statusMessages[0];
            const statusInterval = setInterval(() => {
                statusIdx = (statusIdx + 1) % statusMessages.length;
                if (aiLoadingStatusText) aiLoadingStatusText.textContent = statusMessages[statusIdx];
            }, 2500);

            try {
                const customApiKey = typeof window.getUserApiKey === 'function'
                    ? window.getUserApiKey()
                    : (localStorage.getItem('user_gemini_api_key') || localStorage.getItem('custom_gemini_api_key') || '');
                const selectedModel = typeof window.getUserGeminiModel === 'function'
                    ? window.getUserGeminiModel()
                    : (localStorage.getItem('custom_gemini_model') || 'gemini-2.5-flash');

                const genLang = (lang === 'all') ? resolveAiLangForAll(subject) : lang;
                const payload = {
                    subject,
                    grade,
                    branch,
                    departmentId,
                    stage,
                    chapter,
                    title,
                    lang: genLang,
                    questionsCount,
                    teacherIdeas,
                    sourceText: notes,
                    fileData: aiSelectedFileBase64,
                    fileType: aiSelectedFileType,
                    teacherName: currentTeacher.name || tdt('defaultTeacher'),
                    model: selectedModel
                };

                const headers = { 'Content-Type': 'application/json' };
                if (customApiKey) {
                    headers['x-custom-key'] = customApiKey;
                }
                headers['x-gemini-model'] = selectedModel;
                const token = localStorage.getItem('parwarda_token') || localStorage.getItem('token');
                if (token) {
                    headers['Authorization'] = 'Bearer ' + token;
                }

                const res = await fetch('/api/gemini/generate-teacher-content', {
                    method: 'POST',
                    headers,
                    body: JSON.stringify(payload)
                });

                const result = await res.json().catch(() => ({}));
                if (!res.ok || !result || !result.success) {
                    throw new Error(result?.error || tdt('aiServerErr', res.status));
                }

                clearInterval(statusInterval);

                currentAiOutput = {
                    ...result,
                    grade,
                    branch,
                    departmentId,
                    stage,
                    subject,
                    lang,
                    chapter: result.chapter || chapter,
                    title: result.presentationTitle || title
                };

                // Display results
                aiLoadingBox.style.display = 'none';
                aiResultBox.style.display = 'block';
                aiResultBox.scrollIntoView({ behavior: 'smooth' });

                if (aiResultTitle) aiResultTitle.textContent = currentAiOutput.title;
                if (aiResultMeta) {
                    const activeLang = getActiveAppLang();
                    const gradeName = typeof dataStore.getLocalizedGradeName === 'function'
                        ? dataStore.getLocalizedGradeName(grade, activeLang)
                        : ((gradesConfig.find(g => g.id === String(grade)) || {}).name || String(grade));
                    const deptObjMeta = departmentId ? allDepartments.find(d => String(d.id) === String(departmentId)) : null;
                    const scopeStr = deptObjMeta ? `${locUniv(deptObjMeta.nameKu)}${stage ? ` (${tdt('stagePrefix')} ${stage})` : ''}` : gradeName;
                    const langText = typeof window.getLanguageLabelText === 'function'
                        ? window.getLanguageLabelText(lang, activeLang)
                        : dataStore.getLanguageLabel(lang);
                    aiResultMeta.textContent = `${scopeStr} • ${locSub(subject)} • ${chapter} • ${tdt('aiMetaLangPrefix')} ${langText}`;
                }
                if (aiQuizzesCountBadge) {
                    aiQuizzesCountBadge.textContent = (result.quizzes || []).length;
                }

                // Render presentation in iframe
                if (aiPresentationIframe && result.htmlContent) {
                    if (window.CloudflareLessons && typeof window.CloudflareLessons.attachProxyLoadBridge === 'function') {
                        window.CloudflareLessons.attachProxyLoadBridge(aiPresentationIframe);
                    }
                    aiPresentationIframe.srcdoc = (window.CloudflareLessons && typeof window.CloudflareLessons.prepareHtmlForPreview === 'function')
                        ? window.CloudflareLessons.prepareHtmlForPreview(result.htmlContent)
                        : result.htmlContent;
                }

                // Render modern interactive quiz cards
                renderGeneratedQuizzes(result.quizzes || []);

            } catch (err) {
                clearInterval(statusInterval);
                aiLoadingBox.style.display = 'none';
                console.error('Gemini generation error:', err);
                showSubmissionToast(
                    tdt('aiErrTitle'),
                    err.message || tdt('aiErrRetry'),
                    false
                );
            }
        });
    }

    // Render Quizzes in Result Box
    function renderGeneratedQuizzes(quizzes) {
        if (!aiQuizzesCardsContainer) return;
        if (!quizzes || quizzes.length === 0) {
            aiQuizzesCardsContainer.innerHTML = `<p style="text-align:center; color:var(--secondary-text); padding:20px;">${tdt('aiEmptyQuizzes')}</p>`;
            return;
        }

        const optionLetters = ['A', 'B', 'C', 'D'];

        aiQuizzesCardsContainer.innerHTML = quizzes.map((q, idx) => {
            const optionsHtml = (q.options || []).map((opt, optIdx) => {
                const isCorrect = optIdx === q.correctIndex;
                return `
                    <div style="display:flex; align-items:center; justify-content:space-between; padding:8px 12px; border-radius:8px; margin-bottom:6px; border:1px solid ${isCorrect ? '#28a745' : 'var(--border-color)'}; background:${isCorrect ? 'rgba(40,167,69,0.1)' : 'var(--surface-color)'}; font-size:0.88rem;">
                        <span><strong style="color:${isCorrect ? '#28a745' : 'var(--blue-accent)'}; margin-inline-end:6px;">${optionLetters[optIdx]}.</strong> ${opt}</span>
                        ${isCorrect ? `<span style="color:#28a745; font-size:0.78rem; font-weight:bold;"><i class="fas fa-check"></i> ${tdt('aiCorrectAnswer')}</span>` : ''}
                    </div>
                `;
            }).join('');

            return `
                <div style="background:var(--surface-color); border:1px solid var(--border-color); border-inline-start:4px solid #8a2be2; border-radius:12px; padding:16px; box-shadow:0 4px 15px var(--shadow-color); text-align:start;">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                        <span style="background:rgba(138,43,226,0.15); color:#8a2be2; font-size:0.75rem; font-weight:bold; padding:2px 8px; border-radius:6px;">
                            <i class="fas fa-question-circle"></i> ${tdt('aiQuestionIdx', idx + 1)}
                        </span>
                        <span style="font-size:0.75rem; color:var(--secondary-text);">${q.difficulty || tdt('aiDifficultyMed')}</span>
                    </div>

                    <h4 style="margin:0 0 12px; font-size:0.98rem; line-height:1.5; color:var(--primary-text);">
                        ${q.question}
                    </h4>

                    <div style="margin-bottom:12px;">
                        ${optionsHtml}
                    </div>

                    ${q.explanation ? `
                        <div style="background:rgba(255,193,7,0.08); border:1px solid rgba(255,193,7,0.25); border-radius:8px; padding:8px 12px; font-size:0.8rem; color:#fef08a;">
                            <strong style="display:block; margin-bottom:2px;"><i class="fas fa-lightbulb" style="color:#ffc107;"></i> ${tdt('aiExplanationLbl')}</strong>
                            ${q.explanation}
                        </div>
                    ` : ''}
                </div>
            `;
        }).join('');
    }

    // Sub-tab toggling (Preview PPT vs Preview Quizzes)
    const aiViewTabs = document.querySelectorAll('.ai-view-tab');
    const aiViewPpt = document.getElementById('ai-view-ppt');
    const aiViewQuizzes = document.getElementById('ai-view-quizzes');

    aiViewTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            aiViewTabs.forEach(t => {
                t.classList.remove('active');
                t.classList.remove('btn-action-primary');
                t.classList.add('btn-action-secondary');
            });
            tab.classList.add('active');
            tab.classList.remove('btn-action-secondary');
            tab.classList.add('btn-action-primary');

            const view = tab.getAttribute('data-view');
            if (view === 'view-ppt') {
                if (aiViewPpt) aiViewPpt.style.display = 'block';
                if (aiViewQuizzes) aiViewQuizzes.style.display = 'none';
            } else {
                if (aiViewPpt) aiViewPpt.style.display = 'none';
                if (aiViewQuizzes) aiViewQuizzes.style.display = 'block';
            }
        });
    });

    // Save Buttons (Both, PPT Only, Quizzes Only)
    const btnSaveAiBoth = document.getElementById('btn-save-ai-both');
    const btnSaveAiPresentationOnly = document.getElementById('btn-save-ai-presentation-only');
    const btnSaveAiQuizzesOnly = document.getElementById('btn-save-ai-quizzes-only');
    const btnDownloadPptHtml = document.getElementById('btn-download-ppt-html');
    const btnFullscreenPpt = document.getElementById('btn-fullscreen-ppt');

    if (btnSaveAiBoth) {
        btnSaveAiBoth.addEventListener('click', () => {
            if (!currentAiOutput) return;
            const status = getCanDirectPublish() ? 'approved' : 'pending';

            // 1. Save HTML Presentation as Malzama
            const savedPpt = dataStore.saveMalzama({
                teacherId: currentTeacher.id,
                teacherName: currentTeacher.name,
                title: currentAiOutput.title,
                chapter: currentAiOutput.chapter,
                grade: currentAiOutput.grade,
                branch: currentAiOutput.branch || '',
                departmentId: currentAiOutput.departmentId || '',
                stage: currentAiOutput.stage || '',
                subject: currentAiOutput.subject,
                lang: currentAiOutput.lang,
                fileType: 'html',
                htmlContent: currentAiOutput.htmlContent,
                description: currentAiOutput.presentationSubtitle || currentAiOutput.title,
                fileSize: 'Interactive HTML',
                status: status
            });
            if (status === 'pending' && savedPpt) runTeacherSubmissionAiCheck(savedPpt, 'malzama');

            // 2. Save all quizzes
            let qCount = 0;
            (currentAiOutput.quizzes || []).forEach(q => {
                const sq = dataStore.saveQuiz({
                    teacherId: currentTeacher.id,
                    teacherName: currentTeacher.name,
                    question: q.question,
                    options: q.options,
                    correctIndex: q.correctIndex,
                    explanation: q.explanation,
                    chapter: q.chapter || currentAiOutput.chapter,
                    grade: currentAiOutput.grade,
                    branch: currentAiOutput.branch || '',
                    departmentId: currentAiOutput.departmentId || '',
                    stage: currentAiOutput.stage || '',
                    subject: currentAiOutput.subject,
                    lang: currentAiOutput.lang,
                    status: status
                });
                if (status === 'pending' && sq) runTeacherSubmissionAiCheck(sq, 'quiz');
                qCount++;
            });

            refreshTeacherProfileUI();
            showSubmissionToast(tdt('successTitle'), tdt('aiSavedBothDesc', qCount, locSub(currentAiOutput.subject)), true);
            
            // Switch to "My Items" tab
            const myItemsTab = document.querySelector('[data-tab="tab-my-items"]');
            if (myItemsTab) myItemsTab.click();
        });
    }

    if (btnSaveAiPresentationOnly) {
        btnSaveAiPresentationOnly.addEventListener('click', () => {
            if (!currentAiOutput) return;
            const status = getCanDirectPublish() ? 'approved' : 'pending';

            const savedPpt = dataStore.saveMalzama({
                teacherId: currentTeacher.id,
                teacherName: currentTeacher.name,
                title: currentAiOutput.title,
                chapter: currentAiOutput.chapter,
                grade: currentAiOutput.grade,
                branch: currentAiOutput.branch || '',
                departmentId: currentAiOutput.departmentId || '',
                stage: currentAiOutput.stage || '',
                subject: currentAiOutput.subject,
                lang: currentAiOutput.lang,
                fileType: 'html',
                htmlContent: currentAiOutput.htmlContent,
                description: currentAiOutput.presentationSubtitle || currentAiOutput.title,
                fileSize: 'Interactive HTML',
                status: status
            });
            if (status === 'pending' && savedPpt) runTeacherSubmissionAiCheck(savedPpt, 'malzama');

            refreshTeacherProfileUI();
            showSubmissionToast(tdt('successTitle'), tdt('aiSavedPptDesc'), true);
        });
    }

    if (btnSaveAiQuizzesOnly) {
        btnSaveAiQuizzesOnly.addEventListener('click', () => {
            if (!currentAiOutput || !currentAiOutput.quizzes) return;
            const status = getCanDirectPublish() ? 'approved' : 'pending';

            let qCount = 0;
            currentAiOutput.quizzes.forEach(q => {
                const sq = dataStore.saveQuiz({
                    teacherId: currentTeacher.id,
                    teacherName: currentTeacher.name,
                    question: q.question,
                    options: q.options,
                    correctIndex: q.correctIndex,
                    explanation: q.explanation,
                    chapter: q.chapter || currentAiOutput.chapter,
                    grade: currentAiOutput.grade,
                    branch: currentAiOutput.branch || '',
                    departmentId: currentAiOutput.departmentId || '',
                    stage: currentAiOutput.stage || '',
                    subject: currentAiOutput.subject,
                    lang: currentAiOutput.lang,
                    status: status
                });
                if (status === 'pending' && sq) runTeacherSubmissionAiCheck(sq, 'quiz');
                qCount++;
            });

            refreshTeacherProfileUI();
            showSubmissionToast(tdt('successTitle'), tdt('aiSavedQuizzesDesc', qCount), true);
        });
    }

    if (btnDownloadPptHtml) {
        btnDownloadPptHtml.addEventListener('click', () => {
            if (!currentAiOutput || !currentAiOutput.htmlContent) return;
            const blob = new Blob([currentAiOutput.htmlContent], { type: 'text/html;charset=utf-8' });
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            link.download = `${currentAiOutput.title || 'presentation'}.html`;
            link.click();
        });
    }

    if (btnFullscreenPpt && aiPresentationIframe) {
        btnFullscreenPpt.addEventListener('click', () => {
            if (aiPresentationIframe.requestFullscreen) {
                aiPresentationIframe.requestFullscreen();
            } else if (aiPresentationIframe.webkitRequestFullscreen) {
                aiPresentationIframe.webkitRequestFullscreen();
            }
        });
    }

    // ==========================================
    // 7. GOOGLE DRIVE INTEGRATION
    // ==========================================
    const gdriveLoginPrompt = document.getElementById('gdrive-login-prompt');
    const gdriveFilesManager = document.getElementById('gdrive-files-manager');
    const gdriveLoginBtn = document.getElementById('gdrive-login-btn');
    const gdriveSignoutBtn = document.getElementById('gdrive-signout-btn');
    const gdriveUserBadge = document.getElementById('gdrive-user-badge');
    const gdriveUserEmail = document.getElementById('gdrive-user-email');
    const gdriveStatusAlert = document.getElementById('gdrive-status-alert');
    const gdriveSearchInput = document.getElementById('gdrive-search-input');
    const gdriveFilterBtns = document.querySelectorAll('.gdrive-filter-btn');
    const gdriveRefreshBtn = document.getElementById('gdrive-refresh-btn');
    const gdriveQuickUploadInput = document.getElementById('gdrive-quick-upload-input');
    const gdriveFilesLoading = document.getElementById('gdrive-files-loading');
    const gdriveFilesEmpty = document.getElementById('gdrive-files-empty');
    const gdriveFilesList = document.getElementById('gdrive-files-list');

    const btnImportFromGdrive = document.getElementById('btn-import-from-gdrive');
    const btnSaveAiGdrive = document.getElementById('btn-save-ai-gdrive');
    const btnSavePptGdriveDirect = document.getElementById('btn-save-ppt-gdrive-direct');

    let currentDriveFilter = 'all';
    let driveSearchDebounceTimer = null;

    function showDriveStatus(message, type = 'success') {
        if (!gdriveStatusAlert) return;
        gdriveStatusAlert.style.display = 'block';
        if (type === 'success') {
            gdriveStatusAlert.style.background = 'rgba(40, 167, 69, 0.15)';
            gdriveStatusAlert.style.border = '1px solid rgba(40, 167, 69, 0.4)';
            gdriveStatusAlert.style.color = '#28a745';
        } else {
            gdriveStatusAlert.style.background = 'rgba(220, 53, 69, 0.15)';
            gdriveStatusAlert.style.border = '1px solid rgba(220, 53, 69, 0.4)';
            gdriveStatusAlert.style.color = '#dc3545';
        }
        gdriveStatusAlert.innerHTML = message;
        setTimeout(() => {
            if (gdriveStatusAlert) gdriveStatusAlert.style.display = 'none';
        }, 6000);
    }

    function formatFileSize(bytes) {
        if (!bytes) return tdt('unknownSize');
        const num = Number(bytes);
        if (isNaN(num)) return tdt('unknownSize');
        if (num < 1024) return num + ' B';
        if (num < 1024 * 1024) return (num / 1024).toFixed(1) + ' KB';
        return (num / (1024 * 1024)).toFixed(1) + ' MB';
    }

    function formatDriveDate(dateStr) {
        if (!dateStr) return '';
        try {
            const d = new Date(dateStr);
            return d.toLocaleDateString(getLocaleTag(), { year: 'numeric', month: 'short', day: 'numeric' });
        } catch (e) {
            return dateStr;
        }
    }

    async function loadDriveFiles() {
        if (!window.GoogleDriveService || !window.GoogleDriveService.getAccessToken()) {
            return;
        }

        if (gdriveFilesLoading) gdriveFilesLoading.style.display = 'block';
        if (gdriveFilesEmpty) gdriveFilesEmpty.style.display = 'none';
        if (gdriveFilesList) gdriveFilesList.innerHTML = '';

        try {
            const query = gdriveSearchInput ? gdriveSearchInput.value.trim() : '';
            const res = await window.GoogleDriveService.listFiles({
                filterType: currentDriveFilter,
                search: query,
                pageSize: 35
            });

            const files = res.files || [];

            if (gdriveFilesLoading) gdriveFilesLoading.style.display = 'none';

            if (files.length === 0) {
                if (gdriveFilesEmpty) gdriveFilesEmpty.style.display = 'block';
                return;
            }

            if (gdriveFilesList) {
                gdriveFilesList.innerHTML = files.map(file => {
                    const mime = (file.mimeType || '').toLowerCase();
                    let iconClass = 'fas fa-file';
                    let badgeClass = 'other';
                    let typeLabel = tdt('driveTypeFile');

                    if (mime.includes('pdf')) {
                        iconClass = 'fas fa-file-pdf';
                        badgeClass = 'pdf';
                        typeLabel = 'PDF';
                    } else if (mime.includes('presentation') || mime.includes('powerpoint')) {
                        iconClass = 'fas fa-file-powerpoint';
                        badgeClass = 'slide';
                        typeLabel = tdt('driveTypeSlide');
                    } else if (mime.includes('document') || mime.includes('word') || mime === 'text/plain') {
                        iconClass = 'fas fa-file-word';
                        badgeClass = 'doc';
                        typeLabel = tdt('driveTypeDoc');
                    } else if (mime.includes('image/')) {
                        iconClass = 'fas fa-file-image';
                        badgeClass = 'image';
                        typeLabel = tdt('driveTypeImage');
                    }

                    return `
                        <div class="gdrive-card-item" data-file-id="${file.id}">
                            <div style="display:flex; align-items:center; gap:12px; min-width:0; flex:1;">
                                <div class="gdrive-icon-badge ${badgeClass}">
                                    <i class="${iconClass}"></i>
                                </div>
                                <div style="min-width:0; text-align:start;">
                                    <h4 style="margin:0 0 4px; font-size:0.95rem; color:var(--primary-text); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${file.name}">
                                        ${file.name}
                                    </h4>
                                    <div style="display:flex; align-items:center; gap:10px; font-size:0.78rem; color:var(--secondary-text); flex-wrap:wrap;">
                                        <span><i class="fas fa-tag"></i> ${typeLabel}</span>
                                        <span><i class="fas fa-database"></i> ${formatFileSize(file.size)}</span>
                                        <span><i class="far fa-clock"></i> ${formatDriveDate(file.modifiedTime)}</span>
                                    </div>
                                </div>
                            </div>

                            <div style="display:flex; gap:6px; flex-shrink:0; flex-wrap:wrap;">
                                ${(file.name && (file.name.endsWith('.json') || file.name.includes('['))) ? `
                                    <button class="btn-action-primary btn-restore-from-drive" data-file-id="${file.id}" data-file-name="${encodeURIComponent(file.name)}" style="padding:6px 12px; font-size:0.8rem; background:#28a745; border:none; display:inline-flex; align-items:center; gap:5px; color:#ffffff; font-weight:600;">
                                        <i class="fas fa-undo"></i> ${tdt('driveRestoreBtn')}
                                    </button>
                                ` : ''}
                                <button class="btn-action-primary btn-use-in-ai" data-file-id="${file.id}" data-file-name="${encodeURIComponent(file.name)}" data-mime="${file.mimeType}" style="padding:6px 12px; font-size:0.8rem; background:linear-gradient(135deg, #00b4d8, #7209b7);">
                                    <i class="fas fa-magic"></i> ${tdt('driveUseAiBtn')}
                                </button>
                                <button class="btn-action-secondary btn-add-as-malzama" data-file-id="${file.id}" data-file-name="${encodeURIComponent(file.name)}" data-web-link="${file.webViewLink || ''}" data-mime="${file.mimeType}" style="padding:6px 10px; font-size:0.8rem;">
                                    <i class="fas fa-plus-circle"></i> ${tdt('driveAsMalzamaBtn')}
                                </button>
                                ${file.webViewLink ? `
                                    <a href="${file.webViewLink}" target="_blank" rel="noopener noreferrer" class="btn-action-secondary" style="padding:6px 10px; font-size:0.8rem; text-decoration:none;">
                                        <i class="fas fa-external-link-alt"></i> ${tdt('driveOpenBtn')}
                                    </a>
                                ` : ''}
                                <button class="btn-action-secondary btn-delete-drive-file" data-file-id="${file.id}" data-file-name="${encodeURIComponent(file.name)}" style="padding:6px 10px; font-size:0.8rem; color:#ef4444; border-color:rgba(239,68,68,0.3);">
                                    <i class="fas fa-trash-alt"></i>
                                </button>
                            </div>
                        </div>
                    `;
                }).join('');

                // Attach handlers to Restore From Drive buttons
                gdriveFilesList.querySelectorAll('.btn-restore-from-drive').forEach(btn => {
                    btn.addEventListener('click', async () => {
                        const fileId = btn.getAttribute('data-file-id');
                        const fileName = decodeURIComponent(btn.getAttribute('data-file-name') || '');
                        btn.disabled = true;
                        btn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> ${tdt('driveRestoringBtn')}`;
                        try {
                            const restoredItem = await window.GoogleDriveService.restoreItemFromDrive(fileId);
                            showSubmissionToast(tdt('successTitle'), tdt('driveRestoreDone', restoredItem.title || fileName), true);
                            refreshTeacherProfileUI();
                            if (typeof renderMySubmissions === 'function') renderMySubmissions();
                            await loadDriveFiles();
                        } catch (err) {
                            showSubmissionToast(tdt('errTitle'), err.message, false);
                        } finally {
                            btn.disabled = false;
                            btn.innerHTML = `<i class="fas fa-undo"></i> ${tdt('driveRestoreBtn')}`;
                        }
                    });
                });

                // Attach handlers to file buttons
                gdriveFilesList.querySelectorAll('.btn-use-in-ai').forEach(btn => {
                    btn.addEventListener('click', async () => {
                        const fileId = btn.getAttribute('data-file-id');
                        const fileName = decodeURIComponent(btn.getAttribute('data-file-name') || '');
                        const mime = btn.getAttribute('data-mime') || '';

                        btn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> ${tdt('driveDownloadingBtn')}`;
                        try {
                            const blob = await window.GoogleDriveService.getFileContent(fileId, mime);
                            
                            const reader = new FileReader();
                            reader.onload = (e) => {
                                aiSelectedFileBase64 = e.target.result;
                                aiSelectedFileType = blob.type || mime;

                                if (aiFileChosenInfo && aiFileName && aiFileSize) {
                                    aiFileName.textContent = `[Google Drive] ${fileName}`;
                                    aiFileSize.textContent = formatFileSize(blob.size);
                                    aiFileChosenInfo.style.display = 'block';
                                }

                                const aiTabBtn = document.querySelector('.d-tab[data-tab="tab-ai-generator"]');
                                if (aiTabBtn) aiTabBtn.click();

                                const ideasInput = document.getElementById('ai-teacher-ideas');
                                if (ideasInput && !ideasInput.value) {
                                    ideasInput.value = `${tdt('driveAiIdeaPrefix')} ${fileName.replace(/\.[^/.]+$/, "")}`;
                                }

                                showSubmissionToast(tdt('successTitle'), tdt('driveAiLoaded', fileName), true);
                            };
                            reader.readAsDataURL(blob);
                        } catch (err) {
                            showSubmissionToast(tdt('errTitle'), err.message, false);
                        } finally {
                            btn.innerHTML = `<i class="fas fa-magic"></i> ${tdt('driveUseAiBtn')}`;
                        }
                    });
                });

                gdriveFilesList.querySelectorAll('.btn-add-as-malzama').forEach(btn => {
                    btn.addEventListener('click', () => {
                        const fileName = decodeURIComponent(btn.getAttribute('data-file-name') || '');
                        const webLink = btn.getAttribute('data-web-link') || '';
                        const mime = btn.getAttribute('data-mime') || '';

                        const malzamaTabBtn = document.querySelector('.d-tab[data-tab="tab-add-malzama"]');
                        if (malzamaTabBtn) malzamaTabBtn.click();

                        const titleInput = document.getElementById('malzama-title');
                        if (titleInput) titleInput.value = fileName.replace(/\.[^/.]+$/, "");

                        let format = 'pdf';
                        if (mime.includes('presentation') || mime.includes('powerpoint')) format = 'pptx';
                        else if (mime.includes('html')) format = 'html';
                        else if (mime.includes('image')) format = 'image';

                        const formatBtn = document.querySelector(`.format-card-btn[data-format="${format}"]`);
                        if (formatBtn) formatBtn.click();

                        showSubmissionToast(tdt('successTitle'), tdt('driveMalzamaReady', fileName), true);
                    });
                });

                // Delete with MANDATORY explicit confirmation dialog
                gdriveFilesList.querySelectorAll('.btn-delete-drive-file').forEach(btn => {
                    btn.addEventListener('click', () => {
                        const fileId = btn.getAttribute('data-file-id');
                        const fileName = decodeURIComponent(btn.getAttribute('data-file-name') || '');

                        window.GoogleDriveService.showDestructiveConfirmDialog({
                            title: tdt('driveDelTitle'),
                            message: tdt('driveDelMsg'),
                            itemName: fileName,
                            onConfirm: async () => {
                                try {
                                    await window.GoogleDriveService.deleteFile(fileId);
                                    showDriveStatus(tdt('driveDelSuccess', fileName));
                                    await loadDriveFiles();
                                } catch (err) {
                                    showSubmissionToast(tdt('errTitle'), err.message, false);
                                }
                            }
                        });
                    });
                });
            }
        } catch (err) {
            console.error('Error loading Google Drive files:', err);
            if (gdriveFilesLoading) gdriveFilesLoading.style.display = 'none';
            if (err.message === 'NOT_AUTHENTICATED') {
                updateDriveAuthUI(null);
            } else {
                showDriveStatus(`${tdt('driveLoadErr')} ${err.message}`, 'error');
            }
        }
    }

    function updateDriveAuthUI(authInfo) {
        const user = authInfo ? authInfo.user : null;
        const token = authInfo ? authInfo.token : null;

        if (token && user) {
            if (gdriveLoginPrompt) gdriveLoginPrompt.style.display = 'none';
            if (gdriveFilesManager) gdriveFilesManager.style.display = 'block';
            if (gdriveUserBadge) gdriveUserBadge.style.display = 'flex';
            if (gdriveUserEmail) gdriveUserEmail.textContent = user.email || user.displayName || tdt('driveDefaultEmail');
            loadDriveFiles();
        } else {
            if (gdriveLoginPrompt) gdriveLoginPrompt.style.display = 'block';
            if (gdriveFilesManager) gdriveFilesManager.style.display = 'none';
            if (gdriveUserBadge) gdriveUserBadge.style.display = 'none';
        }
    }

    // Google Sign-In button click
    if (gdriveLoginBtn) {
        gdriveLoginBtn.addEventListener('click', async () => {
            if (!window.GoogleDriveService) {
                showSubmissionToast(tdt('errTitle'), tdt('driveNotReady'), false);
                return;
            }
            try {
                gdriveLoginBtn.disabled = true;
                const result = await window.GoogleDriveService.signInWithGoogle();
                updateDriveAuthUI({ user: result.user, token: result.accessToken });
                showDriveStatus(tdt('driveSignedIn'));
            } catch (err) {
                console.error(err);
                showSubmissionToast(tdt('errTitle'), err.message || '', false);
            } finally {
                gdriveLoginBtn.disabled = false;
            }
        });
    }

    // Sign out button click
    if (gdriveSignoutBtn) {
        gdriveSignoutBtn.addEventListener('click', async () => {
            if (window.GoogleDriveService) {
                await window.GoogleDriveService.signOut();
                updateDriveAuthUI(null);
                showDriveStatus(tdt('driveSignedOut'));
            }
        });
    }

    // Backup All button click
    const gdriveBackupAllBtn = document.getElementById('gdrive-backup-all-btn');
    if (gdriveBackupAllBtn) {
        gdriveBackupAllBtn.addEventListener('click', async () => {
            gdriveBackupAllBtn.disabled = true;
            gdriveBackupAllBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> ...';
            try {
                const count = await dataStore.backupAllToGoogleDrive();
                showSubmissionToast(tdt('successTitle'), tdt('driveBackupDone', count), true);
                await loadDriveFiles();
            } catch (err) {
                showSubmissionToast(tdt('errTitle'), err.message, false);
            } finally {
                gdriveBackupAllBtn.disabled = false;
                gdriveBackupAllBtn.innerHTML = `<i class="fas fa-cloud-upload-alt"></i> ${tdt('driveBackupBtn')}`;
            }
        });
    }

    // Restore All Deleted Files button click
    const gdriveRestoreAllBtn = document.getElementById('gdrive-restore-all-btn');
    if (gdriveRestoreAllBtn) {
        gdriveRestoreAllBtn.addEventListener('click', async () => {
            gdriveRestoreAllBtn.disabled = true;
            gdriveRestoreAllBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> ...';
            try {
                const count = await window.GoogleDriveService.restoreAllDeletedItems();
                showSubmissionToast(tdt('successTitle'), count > 0 ? tdt('driveRestoreAllDone', count) : tdt('driveNoNewFiles'), true);
                refreshTeacherProfileUI();
                await loadDriveFiles();
            } catch (err) {
                showSubmissionToast(tdt('errTitle'), err.message, false);
            } finally {
                gdriveRestoreAllBtn.disabled = false;
                gdriveRestoreAllBtn.innerHTML = `<i class="fas fa-history"></i> ${tdt('driveRestoreAllBtn')}`;
            }
        });
    }

    // Filter Buttons
    gdriveFilterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            gdriveFilterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentDriveFilter = btn.getAttribute('data-filter') || 'all';
            loadDriveFiles();
        });
    });

    // Search Input debounce
    if (gdriveSearchInput) {
        gdriveSearchInput.addEventListener('input', () => {
            clearTimeout(driveSearchDebounceTimer);
            driveSearchDebounceTimer = setTimeout(() => {
                loadDriveFiles();
            }, 400);
        });
    }

    // Refresh Button
    if (gdriveRefreshBtn) {
        gdriveRefreshBtn.addEventListener('click', () => {
            loadDriveFiles();
        });
    }

    // Quick upload from device directly to Google Drive
    if (gdriveQuickUploadInput) {
        gdriveQuickUploadInput.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            if (!file) return;

            showDriveStatus(tdt('driveUploadingFile', file.name));
            try {
                await window.GoogleDriveService.uploadFile({
                    name: file.name,
                    content: file,
                    mimeType: file.type || 'application/octet-stream',
                    description: tdt('driveUploadDesc')
                });
                showDriveStatus(tdt('driveUploadSuccess', file.name));
                await loadDriveFiles();
            } catch (err) {
                showSubmissionToast(tdt('errTitle'), err.message, false);
            } finally {
                gdriveQuickUploadInput.value = '';
            }
        });
    }

    // Import from Google Drive trigger inside AI Studio form
    if (btnImportFromGdrive) {
        btnImportFromGdrive.addEventListener('click', () => {
            const gdriveTabBtn = document.querySelector('.d-tab[data-tab="tab-gdrive"]');
            if (gdriveTabBtn) {
                gdriveTabBtn.click();
            }
        });
    }

    // Save presentation HTML to Google Drive
    async function saveCurrentPresentationToGoogleDrive() {
        if (!currentAiOutput || !currentAiOutput.htmlContent) {
            showSubmissionToast(tdt('errTitle'), tdt('driveNoPptReady'), false);
            return;
        }

        if (!window.GoogleDriveService || !window.GoogleDriveService.getAccessToken()) {
            const proceed = () => {
                window.GoogleDriveService.signInWithGoogle()
                    .then(() => saveCurrentPresentationToGoogleDrive())
                    .catch(err => showSubmissionToast(tdt('errTitle'), err.message, false));
            };
            if (typeof window.showAppConfirm === 'function') {
                window.showAppConfirm(tdt('driveAuthConfirm'), proceed);
            } else {
                proceed();
            }
            return;
        }

        const fileName = `${currentAiOutput.title || 'presentation'}.html`;
        try {
            const uploadBtn = btnSaveAiGdrive || btnSavePptGdriveDirect;
            if (uploadBtn) uploadBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> ...';

            await window.GoogleDriveService.uploadFile({
                name: fileName,
                content: currentAiOutput.htmlContent,
                mimeType: 'text/html',
                description: tdt('drivePptDesc', currentAiOutput.subject || '', currentAiOutput.grade || '')
            });

            showSubmissionToast(tdt('successTitle'), tdt('driveSavingPpt', fileName), true);
        } catch (err) {
            showSubmissionToast(tdt('errTitle'), err.message, false);
        } finally {
            if (btnSaveAiGdrive) {
                btnSaveAiGdrive.innerHTML = `<i class="fab fa-google-drive"></i> ${tdt('driveSaveAiBtn')}`;
            }
            if (btnSavePptGdriveDirect) {
                btnSavePptGdriveDirect.innerHTML = `<i class="fab fa-google-drive"></i> ${tdt('driveSendBtn')}`;
            }
        }
    }

    if (btnSaveAiGdrive) {
        btnSaveAiGdrive.addEventListener('click', saveCurrentPresentationToGoogleDrive);
    }
    if (btnSavePptGdriveDirect) {
        btnSavePptGdriveDirect.addEventListener('click', saveCurrentPresentationToGoogleDrive);
    }

    // Subscribe to Google Drive Auth state
    if (window.GoogleDriveService) {
        window.GoogleDriveService.onAuthStateChanged((state) => {
            updateDriveAuthUI(state);
        });
    }

    // ==========================================
    // 9. TEACHER FLASHCARDS & SMART QUIZ STUDIO (AI + CODE CONVERTER)
    // ==========================================
    function initTeacherStudyTools() {
        const fcGradeEl = document.getElementById('fc-grade');
        const fcSubjectEl = document.getElementById('fc-subject');
        const fcLangEl = document.getElementById('fc-lang');
        const fcChapterEl = document.getElementById('fc-chapter');
        if (hierarchyControllers.fc) hierarchyControllers.fc.refresh();
        // Keep fcLangEl empty initially so teacher explicitly picks publish language

        function escHtml(s) {
            return String(s ?? '')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;');
        }

        function setInlineStatus(el, msg, kind = 'info') {
            if (!el) return;
            el.style.display = 'block';
            el.textContent = msg;
            if (kind === 'error') {
                el.style.background = 'rgba(239,68,68,0.14)';
                el.style.color = '#ef4444';
                el.style.border = '1px solid rgba(239,68,68,0.35)';
            } else if (kind === 'success') {
                el.style.background = 'rgba(16,185,129,0.14)';
                el.style.color = '#10b981';
                el.style.border = '1px solid rgba(16,185,129,0.35)';
            } else {
                el.style.background = 'rgba(14,165,233,0.12)';
                el.style.color = '#0ea5e9';
                el.style.border = '1px solid rgba(14,165,233,0.3)';
            }
        }

        function getAiReqHeaders() {
            const activeKey = typeof window.getUserApiKey === 'function' ? window.getUserApiKey() : (localStorage.getItem('user_gemini_api_key') || localStorage.getItem('custom_gemini_api_key') || '');
            const activeModel = typeof window.getUserGeminiModel === 'function' ? window.getUserGeminiModel() : (localStorage.getItem('custom_gemini_model') || 'gemini-2.5-flash');
            const headers = { 'Content-Type': 'application/json', 'x-gemini-model': activeModel };
            if (activeKey) headers['x-custom-key'] = activeKey;
            return { headers, model: activeModel };
        }

        // --- A. Teacher Flashcards Studio (Multi-Language + 1-Click Translate + Selective Publish) ---
        let fcCodeFileName = '';
        let fcAiAttachments = [];
        const fcStatusEl = document.getElementById('fc-studio-status');
        const fcPreviewWrap = document.getElementById('fc-studio-preview-wrap');
        const fcPreviewList = document.getElementById('fc-studio-preview');
        const fcCountEl = document.getElementById('fc-studio-count');
        const fcCodeFile = document.getElementById('fc-code-file');
        const fcCodeInput = document.getElementById('fc-code-input');
        const fcAiNotes = document.getElementById('fc-ai-notes');
        const fcAiFilesInput = document.getElementById('fc-ai-files');
        const fcAiAttachBtn = document.getElementById('fc-ai-attach-btn');
        const fcAiCameraBtn = document.getElementById('fc-ai-camera-btn');
        const fcAiAttachmentsBar = document.getElementById('fc-ai-attachments-bar');
        const fcAiCount = document.getElementById('fc-ai-count');
        const fcAiGenBtn = document.getElementById('fc-ai-generate-btn');
        const fcCodeParseBtn = document.getElementById('fc-code-parse-btn');
        const fcCodeAiBtn = document.getElementById('fc-code-ai-btn');
        const fcSubmitBatchBtn = document.getElementById('fc-studio-submit-btn');
        const addFlashcardForm = document.getElementById('add-flashcard-form');
        const fcManualTranslateBtn = document.getElementById('td-fc-manual-translate-btn');

        function renderFcAiAttachments() {
            if (!window.AiMultiMediaHelper || !fcAiAttachmentsBar) return;
            window.AiMultiMediaHelper.renderAttachmentTray(fcAiAttachmentsBar, fcAiAttachments, {
                lang: getActiveAppLang(),
                onRemove: (idx) => {
                    fcAiAttachments.splice(idx, 1);
                    renderFcAiAttachments();
                },
                onClearAll: () => {
                    fcAiAttachments = [];
                    if (fcAiFilesInput) fcAiFilesInput.value = '';
                    renderFcAiAttachments();
                }
            });
        }

        if (fcAiAttachBtn && fcAiFilesInput) {
            fcAiAttachBtn.addEventListener('click', () => fcAiFilesInput.click());
            fcAiFilesInput.addEventListener('change', async () => {
                if (!fcAiFilesInput.files || !fcAiFilesInput.files.length || !window.AiMultiMediaHelper) return;
                setInlineStatus(fcStatusEl, `(${fcAiFilesInput.files.length}) ...`, 'info');
                const { headers } = getAiReqHeaders();
                const res = await window.AiMultiMediaHelper.processSelectedFiles(fcAiFilesInput.files, {
                    lang: getActiveAppLang(),
                    headers
                });
                if (res.items && res.items.length) {
                    res.items.forEach(item => fcAiAttachments.push(item));
                }
                if (res.errors && res.errors.length) {
                    setInlineStatus(fcStatusEl, res.errors.join(' | '), 'error');
                } else if (res.items && res.items.length) {
                    setInlineStatus(fcStatusEl, tdt('fcFileRead', res.items.map(i => i.name).join(', ')), 'info');
                }
                fcAiFilesInput.value = '';
                renderFcAiAttachments();
            });
        }

        if (fcAiCameraBtn) {
            fcAiCameraBtn.addEventListener('click', () => {
                if (!window.AiMultiMediaHelper) return;
                window.AiMultiMediaHelper.openMultiCameraModal({
                    lang: getActiveAppLang(),
                    onDone: (photos) => {
                        if (Array.isArray(photos) && photos.length) {
                            photos.forEach(p => fcAiAttachments.push(p));
                            renderFcAiAttachments();
                        }
                    }
                });
            });
        }

        if (fcSubmitBatchBtn) fcSubmitBatchBtn.style.display = 'none';
        if (fcPreviewList) fcPreviewList.style.maxHeight = 'none';

        const fcController = window.MultiLangStudyStudio
            ? window.MultiLangStudyStudio.createController({
                instanceId: 'td_fc',
                mode: 'flashcards',
                containerEl: fcPreviewList,
                wrapperEl: fcPreviewWrap,
                getActiveUiLang: () => getActiveAppLang(),
                getScopeMeta: () => {
                    const sc = hierarchyControllers.fc ? hierarchyControllers.fc.getValues() : {
                        grade: fcGradeEl ? fcGradeEl.value : '12',
                        branch: (document.getElementById('fc-branch') || {}).value || '',
                        departmentId: '',
                        stage: '',
                        subject: fcSubjectEl ? fcSubjectEl.value : (currentTeacher.subject || 'کیمیا')
                    };
                    return { ...sc, chapter: fcChapterEl ? fcChapterEl.value.trim() : '' };
                },
                getAiHeadersAndModel: getAiReqHeaders,
                onStatus: (msg, kind) => setInlineStatus(fcStatusEl, msg, kind),
                onCountChange: (activeCount, totalCount) => {
                    if (fcCountEl) fcCountEl.textContent = tdt('fcReadyCount', totalCount || activeCount);
                },
                onPublish: (langBatches, excludedLangs) => {
                    const fcScope = hierarchyControllers.fc ? hierarchyControllers.fc.getValues() : {
                        grade: fcGradeEl ? fcGradeEl.value : '12',
                        branch: (document.getElementById('fc-branch') || {}).value || '',
                        departmentId: '',
                        stage: '',
                        subject: fcSubjectEl ? fcSubjectEl.value : (currentTeacher.subject || 'کیمیا')
                    };
                    const { grade, branch, departmentId, stage, subject } = fcScope;
                    if (!isAuthorizedPublishScope(grade, departmentId, stage)) {
                        setInlineStatus(fcStatusEl, tdt('scopeDeniedMsg'), 'error');
                        return false;
                    }
                    if (['10', '11', '12'].includes(String(grade)) && !branch) {
                        setInlineStatus(fcStatusEl, tdt('branchReqErr'), 'error');
                        showSubmissionToast(tdt('missingInfoTitle'), tdt('branchReqErr'), false);
                        if (hierarchyControllers.fc) hierarchyControllers.fc.focusBranch();
                        return false;
                    }
                    const ch = fcChapterEl ? fcChapterEl.value.trim() : '';
                    const finalStatus = getCanDirectPublish() ? 'approved' : 'pending';

                    let totalSaved = 0;
                    const publishedLangs = [];
                    langBatches.forEach(({ lang, items }) => {
                        const valid = items.map(c => ({
                            teacherId: currentTeacher.id,
                            teacherName: currentTeacher.name,
                            grade,
                            branch,
                            departmentId,
                            stage,
                            subject,
                            chapter: c.chapter || ch,
                            front: String(c.front).trim(),
                            back: String(c.back).trim(),
                            hint: String(c.hint || '').trim(),
                            lang,
                            status: finalStatus
                        }));
                        if (valid.length > 0) {
                            const saved = dataStore.saveFlashcardsBatch(valid);
                            totalSaved += saved.length;
                            publishedLangs.push(`${lang} (${saved.length})`);
                            if (finalStatus === 'pending') {
                                saved.forEach(fc => runTeacherSubmissionAiCheck(fc, 'flashcard'));
                            }
                        }
                    });

                    if (!totalSaved) {
                        setInlineStatus(fcStatusEl, tdt('fcNoValid'), 'error');
                        return false;
                    }
                    refreshTeacherProfileUI();
                    const detailNote = `${publishedLangs.join(' • ')}${excludedLangs.length ? ` | Excluded: ${excludedLangs.join(', ')}` : ''}`;
                    setInlineStatus(fcStatusEl, `${tdt('fcSavedTitle', totalSaved)} (${detailNote})`, 'success');
                    showSubmissionToast(
                        tdt('fcSavedTitle', totalSaved),
                        `${finalStatus === 'approved' ? tdt('fcSavedApproved') : tdt('fcSavedPending')} (${publishedLangs.join(', ')})`
                    );
                    return true;
                }
            })
            : null;

        window.__tdFcStudioController = fcController;

        const fcCodeFilenameEl = document.getElementById('fc-code-filename');
        if (fcCodeFile) {
            fcCodeFile.addEventListener('change', async () => {
                const files = fcCodeFile.files ? Array.from(fcCodeFile.files) : [];
                if (!files.length) return;
                fcCodeFileName = files.map(f => f.name).join(', ');
                if (fcCodeFilenameEl) fcCodeFilenameEl.textContent = fcCodeFileName;
                const texts = await Promise.all(files.map(f => f.text().then(t => files.length > 1 ? `/* === ${f.name} === */\n${t}` : t)));
                if (fcCodeInput) fcCodeInput.value = texts.join('\n\n');
                setInlineStatus(fcStatusEl, tdt('fcFileRead', fcCodeFileName), 'info');
            });
        }

        async function runFcAi(actionType, triggerBtn) {
            const selectedLang = getStudyLangSelection(fcLangEl);
            if (!selectedLang) {
                setInlineStatus(fcStatusEl, tdt('langReqErr'), 'error');
                showSubmissionToast(tdt('missingInfoTitle'), tdt('langReqErr'), false);
                if (fcLangEl) fcLangEl.focus();
                return;
            }
            const isAllMode = selectedLang === 'all';
            const genLang = isAllMode ? getActiveAppLang() : selectedLang;

            const orig = triggerBtn ? triggerBtn.innerHTML : '';
            if (triggerBtn) {
                triggerBtn.disabled = true;
                triggerBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> ...';
            }
            try {
                setInlineStatus(fcStatusEl, tdt('fcAiWorking'), 'info');
                const { headers: fcHeaders, model: activeModel } = getAiReqHeaders();
                const fcScope = hierarchyControllers.fc ? hierarchyControllers.fc.getValues() : {
                    grade: fcGradeEl ? fcGradeEl.value : '12',
                    branch: (document.getElementById('fc-branch') || {}).value || '',
                    departmentId: '',
                    stage: '',
                    subject: fcSubjectEl ? fcSubjectEl.value : (currentTeacher.subject || 'کیمیا')
                };
                const attachmentsPayload = (actionType === 'generate' && window.AiMultiMediaHelper)
                    ? window.AiMultiMediaHelper.buildApiAttachmentsPayload(fcAiAttachments)
                    : [];
                const resp = await fetch('/api/gemini/generate-study-items', {
                    method: 'POST',
                    headers: fcHeaders,
                    body: JSON.stringify({
                        mode: 'flashcards',
                        action: actionType,
                        model: activeModel,
                        grade: fcScope.grade,
                        branch: fcScope.branch,
                        departmentId: fcScope.departmentId,
                        stage: fcScope.stage,
                        subject: fcScope.subject,
                        chapter: fcChapterEl ? fcChapterEl.value.trim() : '',
                        lang: genLang,
                        count: fcAiCount ? Number(fcAiCount.value) : 10,
                        topicNotes: fcAiNotes ? fcAiNotes.value.trim() : '',
                        sourceCode: actionType === 'convert_code' && fcCodeInput ? fcCodeInput.value : '',
                        fileName: fcCodeFileName,
                        attachments: attachmentsPayload
                    })
                });
                const data = await resp.json().catch(() => ({}));
                if (!resp.ok || !data.success) throw new Error(data.error || tdt('fcAiFail'));
                const items = Array.isArray(data.items) ? data.items : [];
                if (items.length === 0) throw new Error(tdt('fcAiEmpty'));
                if (fcController) {
                    fcController.addItems(items, genLang);
                    if (isAllMode) {
                        await fcController.translateAll(triggerBtn);
                    } else {
                        setInlineStatus(fcStatusEl, tdt('fcAiDone', items.length), 'success');
                    }
                }
            } catch (err) {
                setInlineStatus(fcStatusEl, err.message || tdt('fcAiFail'), 'error');
            } finally {
                if (triggerBtn) {
                    triggerBtn.disabled = false;
                    triggerBtn.innerHTML = orig;
                }
            }
        }

        if (fcAiGenBtn) fcAiGenBtn.addEventListener('click', () => runFcAi('generate', fcAiGenBtn));
        if (fcCodeAiBtn) {
            fcCodeAiBtn.addEventListener('click', () => {
                if (!fcCodeInput || !fcCodeInput.value.trim()) {
                    setInlineStatus(fcStatusEl, tdt('fcNoCode'), 'error');
                    return;
                }
                runFcAi('convert_code', fcCodeAiBtn);
            });
        }
        if (fcCodeParseBtn) {
            fcCodeParseBtn.addEventListener('click', async () => {
                const raw = fcCodeInput ? fcCodeInput.value.trim() : '';
                if (!raw) {
                    setInlineStatus(fcStatusEl, tdt('fcParseEmpty'), 'error');
                    return;
                }
                const ch = fcChapterEl ? fcChapterEl.value.trim() : '';
                const parsed = window.StudyCodeParser ? window.StudyCodeParser.parseCodeToFlashcards(raw, ch) : [];
                if (!parsed.length) {
                    setInlineStatus(fcStatusEl, tdt('fcParseFail'), 'error');
                    return;
                }
                const selLang = getStudyLangSelection(fcLangEl);
                const seedLang = (selLang && selLang !== 'all') ? selLang : getActiveAppLang();
                if (fcController) {
                    fcController.addItems(parsed, seedLang);
                    if (selLang === 'all') {
                        await fcController.translateAll(fcCodeParseBtn);
                    } else {
                        setInlineStatus(fcStatusEl, tdt('fcParseDone', parsed.length), 'success');
                    }
                }
            });
        }

        function sendManualFcToMultiLangStudio(triggerBtn) {
            const fcScope = hierarchyControllers.fc ? hierarchyControllers.fc.getValues() : {
                grade: fcGradeEl ? fcGradeEl.value : '12',
                branch: (document.getElementById('fc-branch') || {}).value || '',
                departmentId: '',
                stage: '',
                subject: fcSubjectEl ? fcSubjectEl.value : (currentTeacher.subject || 'کیمیا')
            };
            const { grade, branch, departmentId, stage } = fcScope;
            if (!isAuthorizedPublishScope(grade, departmentId, stage)) {
                setInlineStatus(fcStatusEl, tdt('scopeDeniedMsg'), 'error');
                return;
            }
            if (['10', '11', '12'].includes(String(grade)) && !branch) {
                setInlineStatus(fcStatusEl, tdt('branchReqErr'), 'error');
                showSubmissionToast(tdt('missingInfoTitle'), tdt('branchReqErr'), false);
                if (hierarchyControllers.fc) hierarchyControllers.fc.focusBranch();
                return;
            }
            const front = (document.getElementById('fc-front') || {}).value?.trim() || '';
            const back = (document.getElementById('fc-back') || {}).value?.trim() || '';
            const hint = (document.getElementById('fc-hint') || {}).value?.trim() || '';
            if (!front || !back) {
                setInlineStatus(fcStatusEl, tdt('fcNoValid'), 'error');
                return;
            }
            const selLang = getStudyLangSelection(fcLangEl);
            const seedLang = (selLang && selLang !== 'all') ? selLang : getActiveAppLang();
            if (fcController) {
                fcController.addItems([{
                    front,
                    back,
                    hint,
                    chapter: fcChapterEl ? fcChapterEl.value.trim() : ''
                }], seedLang);
                if (fcPreviewWrap) fcPreviewWrap.scrollIntoView({ behavior: 'smooth', block: 'center' });
                fcController.translateAll(triggerBtn);
            }
        }

        if (fcManualTranslateBtn) {
            fcManualTranslateBtn.addEventListener('click', () => sendManualFcToMultiLangStudio(fcManualTranslateBtn));
        }

        if (addFlashcardForm) {
            addFlashcardForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const selectedLang = getStudyLangSelection(fcLangEl);
                if (!selectedLang) {
                    setInlineStatus(fcStatusEl, tdt('langReqErr'), 'error');
                    showSubmissionToast(tdt('missingInfoTitle'), tdt('langReqErr'), false);
                    if (fcLangEl) fcLangEl.focus();
                    return;
                }
                const fcScope = hierarchyControllers.fc ? hierarchyControllers.fc.getValues() : {
                    grade: fcGradeEl ? fcGradeEl.value : '12',
                    branch: (document.getElementById('fc-branch') || {}).value || '',
                    departmentId: '',
                    stage: '',
                    subject: fcSubjectEl ? fcSubjectEl.value : (currentTeacher.subject || 'کیمیا')
                };
                const { grade, branch, departmentId, stage, subject } = fcScope;
                if (selectedLang === 'all' && !isCurriculumSharedSubject(subject)) {
                    sendManualFcToMultiLangStudio(fcManualTranslateBtn);
                    return;
                }
                if (!isAuthorizedPublishScope(grade, departmentId, stage)) {
                    setInlineStatus(fcStatusEl, tdt('scopeDeniedMsg'), 'error');
                    return;
                }
                if (['10', '11', '12'].includes(String(grade)) && !branch) {
                    setInlineStatus(fcStatusEl, tdt('branchReqErr'), 'error');
                    showSubmissionToast(tdt('missingInfoTitle'), tdt('branchReqErr'), false);
                    if (hierarchyControllers.fc) hierarchyControllers.fc.focusBranch();
                    return;
                }
                const front = (document.getElementById('fc-front') || {}).value?.trim() || '';
                const back = (document.getElementById('fc-back') || {}).value?.trim() || '';
                const hint = (document.getElementById('fc-hint') || {}).value?.trim() || '';
                if (!front || !back) return;
                const finalStatus = getCanDirectPublish() ? 'approved' : 'pending';
                const submittedFc = dataStore.submitFlashcard({
                    teacherId: currentTeacher.id,
                    teacherName: currentTeacher.name,
                    grade,
                    branch,
                    departmentId,
                    stage,
                    subject,
                    chapter: fcChapterEl ? fcChapterEl.value.trim() : '',
                    front,
                    back,
                    hint,
                    lang: selectedLang,
                    status: finalStatus
                });
                if (finalStatus === 'pending' && submittedFc) {
                    runTeacherSubmissionAiCheck(submittedFc, 'flashcard');
                }
                addFlashcardForm.reset();
                if (fcLangEl) fcLangEl.value = '';
                if (hierarchyControllers.fc) hierarchyControllers.fc.refresh();
                refreshTeacherProfileUI();
                showSubmissionToast(tdt('fcSingleSavedTitle'), finalStatus === 'approved' ? tdt('fcSingleApproved') : tdt('fcSinglePending'));
            });
        }

        // --- B. Teacher Smart Quiz Converter (Multi-Language + 1-Click Translate + Selective Publish) ---
        let tdQuizCodeFileName = '';
        let quizAiAttachments = [];
        const qStatusEl = document.getElementById('td-quiz-studio-status');
        const qPreviewWrap = document.getElementById('td-quiz-studio-preview-wrap');
        const qPreviewList = document.getElementById('td-quiz-studio-preview');
        const qCountLabel = document.getElementById('td-quiz-studio-count');
        const qAiCount = document.getElementById('td-quiz-ai-count');
        const qAiNotes = document.getElementById('td-quiz-ai-notes');
        const qAiFilesInput = document.getElementById('td-quiz-ai-files');
        const qAiAttachBtn = document.getElementById('td-quiz-ai-attach-btn');
        const qAiCameraBtn = document.getElementById('td-quiz-ai-camera-btn');
        const qAiAttachmentsBar = document.getElementById('td-quiz-ai-attachments-bar');
        const qAiBtn = document.getElementById('td-quiz-ai-gen-btn');
        const qCodeFile = document.getElementById('td-quiz-code-file');
        const qCodeInput = document.getElementById('td-quiz-code-input');
        const qCodeParseBtn = document.getElementById('td-quiz-code-parse-btn');
        const qCodeAiBtn = document.getElementById('td-quiz-code-ai-btn');
        const qSubmitBatchBtn = document.getElementById('td-quiz-studio-submit-btn');

        function renderQuizAiAttachments() {
            if (!window.AiMultiMediaHelper || !qAiAttachmentsBar) return;
            window.AiMultiMediaHelper.renderAttachmentTray(qAiAttachmentsBar, quizAiAttachments, {
                lang: getActiveAppLang(),
                onRemove: (idx) => {
                    quizAiAttachments.splice(idx, 1);
                    renderQuizAiAttachments();
                },
                onClearAll: () => {
                    quizAiAttachments = [];
                    if (qAiFilesInput) qAiFilesInput.value = '';
                    renderQuizAiAttachments();
                }
            });
        }

        if (qAiAttachBtn && qAiFilesInput) {
            qAiAttachBtn.addEventListener('click', () => qAiFilesInput.click());
            qAiFilesInput.addEventListener('change', async () => {
                if (!qAiFilesInput.files || !qAiFilesInput.files.length || !window.AiMultiMediaHelper) return;
                setInlineStatus(qStatusEl, `(${qAiFilesInput.files.length}) ...`, 'info');
                const { headers } = getAiReqHeaders();
                const res = await window.AiMultiMediaHelper.processSelectedFiles(qAiFilesInput.files, {
                    lang: getActiveAppLang(),
                    headers
                });
                if (res.items && res.items.length) {
                    res.items.forEach(item => quizAiAttachments.push(item));
                }
                if (res.errors && res.errors.length) {
                    setInlineStatus(qStatusEl, res.errors.join(' | '), 'error');
                } else if (res.items && res.items.length) {
                    setInlineStatus(qStatusEl, tdt('qzFileRead', res.items.map(i => i.name).join(', ')), 'info');
                }
                qAiFilesInput.value = '';
                renderQuizAiAttachments();
            });
        }

        if (qAiCameraBtn) {
            qAiCameraBtn.addEventListener('click', () => {
                if (!window.AiMultiMediaHelper) return;
                window.AiMultiMediaHelper.openMultiCameraModal({
                    lang: getActiveAppLang(),
                    onDone: (photos) => {
                        if (Array.isArray(photos) && photos.length) {
                            photos.forEach(p => quizAiAttachments.push(p));
                            renderQuizAiAttachments();
                        }
                    }
                });
            });
        }

        if (qSubmitBatchBtn) qSubmitBatchBtn.style.display = 'none';
        if (qPreviewList) qPreviewList.style.maxHeight = 'none';

        const tdQuizController = window.MultiLangStudyStudio
            ? window.MultiLangStudyStudio.createController({
                instanceId: 'td_qz',
                mode: 'quizzes',
                containerEl: qPreviewList,
                wrapperEl: qPreviewWrap,
                getActiveUiLang: () => getActiveAppLang(),
                getScopeMeta: () => {
                    const sc = hierarchyControllers.quiz ? hierarchyControllers.quiz.getValues() : {
                        grade: quizGradeSelect ? quizGradeSelect.value : '12',
                        branch: (document.getElementById('quiz-branch') || {}).value || '',
                        departmentId: '',
                        stage: '',
                        subject: (document.getElementById('quiz-subject') || {}).value || (currentTeacher.subject || 'کیمیا')
                    };
                    return { ...sc, chapter: (document.getElementById('quiz-chapter') || {}).value?.trim() || '' };
                },
                getAiHeadersAndModel: getAiReqHeaders,
                onStatus: (msg, kind) => setInlineStatus(qStatusEl, msg, kind),
                onCountChange: (activeCount, totalCount) => {
                    if (qCountLabel) qCountLabel.textContent = tdt('qzReadyCount', totalCount || activeCount);
                },
                onPublish: (langBatches, excludedLangs) => {
                    const quizScope = hierarchyControllers.quiz ? hierarchyControllers.quiz.getValues() : {
                        grade: quizGradeSelect ? quizGradeSelect.value : '12',
                        branch: (document.getElementById('quiz-branch') || {}).value || '',
                        departmentId: '',
                        stage: '',
                        subject: (document.getElementById('quiz-subject') || {}).value || (currentTeacher.subject || 'کیمیا')
                    };
                    const { grade, branch, departmentId, stage, subject } = quizScope;
                    if (!isAuthorizedPublishScope(grade, departmentId, stage)) {
                        setInlineStatus(qStatusEl, tdt('scopeDeniedMsg'), 'error');
                        return false;
                    }
                    if (['10', '11', '12'].includes(String(grade)) && !branch) {
                        setInlineStatus(qStatusEl, tdt('branchReqErr'), 'error');
                        showSubmissionToast(tdt('missingInfoTitle'), tdt('branchReqErr'), false);
                        if (hierarchyControllers.quiz) hierarchyControllers.quiz.focusBranch();
                        return false;
                    }
                    const ch = (document.getElementById('quiz-chapter') || {}).value?.trim() || '';
                    const finalStatus = getCanDirectPublish() ? 'approved' : 'pending';

                    let totalSaved = 0;
                    const publishedLangs = [];
                    langBatches.forEach(({ lang, items }) => {
                        const valid = items.map(q => ({
                            teacherId: currentTeacher.id,
                            teacherName: currentTeacher.name,
                            grade,
                            branch,
                            departmentId,
                            stage,
                            subject,
                            chapter: q.chapter || ch,
                            question: String(q.question).trim(),
                            options: q.options.map(o => String(o).trim()),
                            correctIndex: Number(q.correctIndex) || 0,
                            explanation: String(q.explanation || '').trim(),
                            difficulty: q.difficulty || tdt('aiDifficultyMed'),
                            lang,
                            status: finalStatus
                        }));
                        if (valid.length > 0) {
                            const saved = dataStore.saveQuizzesBatch(valid);
                            totalSaved += saved.length;
                            publishedLangs.push(`${lang} (${saved.length})`);
                            if (finalStatus === 'pending') {
                                saved.forEach(qz => runTeacherSubmissionAiCheck(qz, 'quiz'));
                            }
                        }
                    });

                    if (!totalSaved) {
                        setInlineStatus(qStatusEl, tdt('qzNoValid'), 'error');
                        return false;
                    }
                    refreshTeacherProfileUI();
                    const detailNote = `${publishedLangs.join(' • ')}${excludedLangs.length ? ` | Excluded: ${excludedLangs.join(', ')}` : ''}`;
                    setInlineStatus(qStatusEl, `${tdt('qzSavedTitle', totalSaved)} (${detailNote})`, 'success');
                    showSubmissionToast(
                        tdt('qzSavedTitle', totalSaved),
                        `${finalStatus === 'approved' ? tdt('fcSavedApproved') : tdt('fcSavedPending')} (${publishedLangs.join(', ')})`
                    );
                    return true;
                }
            })
            : null;

        window.__tdQuizStudioController = tdQuizController;

        const qCodeFilenameEl = document.getElementById('td-quiz-code-filename');
        if (qCodeFile) {
            qCodeFile.addEventListener('change', async () => {
                const files = qCodeFile.files ? Array.from(qCodeFile.files) : [];
                if (!files.length) return;
                tdQuizCodeFileName = files.map(f => f.name).join(', ');
                if (qCodeFilenameEl) qCodeFilenameEl.textContent = tdQuizCodeFileName;
                const texts = await Promise.all(files.map(f => f.text().then(t => files.length > 1 ? `/* === ${f.name} === */\n${t}` : t)));
                if (qCodeInput) qCodeInput.value = texts.join('\n\n');
                setInlineStatus(qStatusEl, tdt('qzFileRead', tdQuizCodeFileName), 'info');
            });
        }

        async function runQuizAi(actionType, triggerBtn) {
            const selectedLang = getStudyLangSelection(quizLangSelect);
            if (!selectedLang) {
                setInlineStatus(qStatusEl, tdt('langReqErr'), 'error');
                showSubmissionToast(tdt('missingInfoTitle'), tdt('langReqErr'), false);
                if (quizLangSelect) quizLangSelect.focus();
                return;
            }
            const isAllMode = selectedLang === 'all';
            const genLang = isAllMode ? getActiveAppLang() : selectedLang;

            const orig = triggerBtn ? triggerBtn.innerHTML : '';
            if (triggerBtn) {
                triggerBtn.disabled = true;
                triggerBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> ...';
            }
            try {
                const quizScope = hierarchyControllers.quiz ? hierarchyControllers.quiz.getValues() : {
                    grade: quizGradeSelect ? quizGradeSelect.value : '12',
                    branch: (document.getElementById('quiz-branch') || {}).value || '',
                    departmentId: '',
                    stage: '',
                    subject: (document.getElementById('quiz-subject') || {}).value || (currentTeacher.subject || 'کیمیا')
                };
                setInlineStatus(qStatusEl, tdt('qzAiWorking'), 'info');
                const { headers: qHeaders, model: activeModel } = getAiReqHeaders();
                const attachmentsPayload = (actionType === 'generate' && window.AiMultiMediaHelper)
                    ? window.AiMultiMediaHelper.buildApiAttachmentsPayload(quizAiAttachments)
                    : [];
                const resp = await fetch('/api/gemini/generate-study-items', {
                    method: 'POST',
                    headers: qHeaders,
                    body: JSON.stringify({
                        mode: 'quizzes',
                        action: actionType,
                        model: activeModel,
                        grade: quizScope.grade,
                        branch: quizScope.branch,
                        departmentId: quizScope.departmentId,
                        stage: quizScope.stage,
                        subject: quizScope.subject,
                        chapter: (document.getElementById('quiz-chapter') || {}).value?.trim() || '',
                        lang: genLang,
                        count: qAiCount ? Number(qAiCount.value) : 10,
                        topicNotes: qAiNotes ? qAiNotes.value.trim() : '',
                        sourceCode: actionType === 'convert_code' && qCodeInput ? qCodeInput.value : '',
                        fileName: tdQuizCodeFileName,
                        attachments: attachmentsPayload
                    })
                });
                const data = await resp.json().catch(() => ({}));
                if (!resp.ok || !data.success) throw new Error(data.error || tdt('fcAiFail'));
                const items = Array.isArray(data.items) ? data.items : [];
                if (!items.length) throw new Error(tdt('qzAiEmpty'));
                if (tdQuizController) {
                    tdQuizController.addItems(items, genLang);
                    if (isAllMode) {
                        await tdQuizController.translateAll(triggerBtn);
                    } else {
                        setInlineStatus(qStatusEl, tdt('qzAiDone', items.length), 'success');
                    }
                }
            } catch (err) {
                setInlineStatus(qStatusEl, err.message || tdt('fcAiFail'), 'error');
            } finally {
                if (triggerBtn) {
                    triggerBtn.disabled = false;
                    triggerBtn.innerHTML = orig;
                }
            }
        }

        if (qAiBtn) qAiBtn.addEventListener('click', () => runQuizAi('generate', qAiBtn));
        if (qCodeAiBtn) {
            qCodeAiBtn.addEventListener('click', () => {
                if (!qCodeInput || !qCodeInput.value.trim()) {
                    setInlineStatus(qStatusEl, tdt('fcNoCode'), 'error');
                    return;
                }
                runQuizAi('convert_code', qCodeAiBtn);
            });
        }
        if (qCodeParseBtn) {
            qCodeParseBtn.addEventListener('click', async () => {
                const raw = qCodeInput ? qCodeInput.value.trim() : '';
                if (!raw) {
                    setInlineStatus(qStatusEl, tdt('fcParseEmpty'), 'error');
                    return;
                }
                const ch = (document.getElementById('quiz-chapter') || {}).value?.trim() || '';
                const parsed = window.StudyCodeParser ? window.StudyCodeParser.parseCodeToQuizzes(raw, ch) : [];
                if (!parsed.length) {
                    setInlineStatus(qStatusEl, tdt('fcParseFail'), 'error');
                    return;
                }
                const selLang = getStudyLangSelection(quizLangSelect);
                const seedLang = (selLang && selLang !== 'all') ? selLang : getActiveAppLang();
                if (tdQuizController) {
                    tdQuizController.addItems(parsed, seedLang);
                    if (selLang === 'all') {
                        await tdQuizController.translateAll(qCodeParseBtn);
                    } else {
                        setInlineStatus(qStatusEl, tdt('qzParseDone', parsed.length), 'success');
                    }
                }
            });
        }

        window.addEventListener('tdStudyToolsRefresh', () => {
            if (fcController) fcController.render();
            if (tdQuizController) tdQuizController.render();
        });
    }

    initTeacherStudyTools();
    applyDashboardTranslations();

    // Initial Load
    refreshTeacherProfileUI();
});

