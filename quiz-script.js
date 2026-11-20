// --- START OF FILE: quiz-script.js (GUHERTÎ Û TÊKÛZ) ---
document.addEventListener('DOMContentLoaded', function () {
    if (!window.CloudflareDB || !window.CloudflareAuth) {
        console.error("CloudflareDB nehatiye destpêkirin!");
        return;
    }
    const db = window.CloudflareDB;
    const auth = window.CloudflareAuth;

    const Q_UI = {
        ku_ba: {
            pageTitle: 'تاقیکرنا کیمیایێ',
            missingInfo: 'کێشە: زانیاریێن پێدڤی کێمن!',
            back: 'زڤرین',
            loading: 'چاوەڕوانی...',
            defaultQuizTitle: 'تاقیکرن',
            quizDesc: 'بەرسڤا دروست هەلبژێرە',
            startBtn: 'دەستپێک',
            manageBtn: 'بەڕێوەبرنا پسیارێن ڤی بەشی',
            backChapters: 'زڤرین بۆ هەلبژارتنا تاقیکرنان',
            nextBtn: 'پسیارا دی',
            resultTitle: 'تاقیکرن ب دوماهیک هات!',
            scoreLabel: 'ئەنجامێ تە:',
            restartBtn: 'جارەکا دی',
            qCounter: (i, n) => `پسیارا ${i} / ${n}`,
            fbGreat: 'کارەکێ نایابە!',
            fbGood: 'باشە! دشێی باشتر بی.',
            fbStudy: 'پێدڤیە پتر بخوینی.',
            manageTitle: 'بەڕێوەبرنا پسیاران',
            addOneBtn: 'پسیارەکا نوو (ئێک ب ئێک)',
            bulkBtn: 'بارکرنا پسیاران ب پەیستکرنێ',
            close: 'داخستن',
            cancel: 'ژکارخستن',
            save: 'پاشکەفتن',
            addModalTitle: 'زێدەکرنا پسیارەکا نوو',
            editModalTitle: 'گوهورینا پسیارێ',
            lblLang: 'زمانێ بەلاڤکرنێ (پێدڤیە)',
            langPh: 'زمانێ بەلاڤکرنێ هەلبژێرە...',
            langReq: 'تکایە زمانێ بەلاڤکرنێ هەلبژێرە!',
            lblQText: 'دەقێ پسیارێ',
            lblQOptions: 'بەرسڤ',
            lblQColor: 'ڕەنگ',
            cBlue: 'شین',
            cPurple: 'بنەفشی',
            cGreen: 'کەسک',
            cRed: 'سۆر',
            bulkTitle: 'بارکرنا پسیاران ب کۆم',
            bulkInstr: 'پسیارێن خۆ لدیڤ ڤی شێوازی بنڤیسە:<br>- ب <strong>(➳)</strong> پسیاران جودا بکە.<br>- ب <strong>(✹)</strong> پسیار، هەلبژارتن و بەرسڤێ جودا بکە.<br>- هەلبژارتنان ب <strong>(〇)</strong> جودا بکە.<br>- بەرسڤێ ب پەیڤا <strong>"بەرسڤ"</strong> یان <strong>"Answer"</strong> دەستپێبکە.',
            bulkBtnUpload: 'بارکرن',
            noQuestions: 'هێشتا چ پسیار ب ڤی زمانی بۆ ڤێ تاقیکرنێ نینن!',
            noQuestionsList: 'چ پسیار د ڤی زمانی دا نینن.',
            loadError: 'کێشە د بارکرنا پسیاران دا!',
            confirmDelete: 'تو پشتراستی دڤێی ڤێ پسیارێ ژێببەی؟',
            deleteError: 'کێشە د ژێبرنێ دا!',
            fillAllError: 'تکایە هەمی خانەیان پڕ بکە و بەرسڤا دروست دیاربکە!',
            saveError: 'کێشە د پاشکەفتنێ دا!',
            pasteRequired: 'تکایە پسیاران پەیست بکە!',
            bulkStarted: 'دەستپێکر...',
            bulkDone: (ok, tot) => `تەمام بوو! ${ok} ژ ${tot} پسیار ب سەرکەفتی هاتنە بارکرن.`
        },
        ku_so: {
            pageTitle: 'تاقیکردنەوەی کیمیا',
            missingInfo: 'کێشە: زانیاری پێویست کەمە!',
            back: 'گەڕانەوە',
            loading: 'چاوەڕوانی...',
            defaultQuizTitle: 'تاقیکردنەوە',
            quizDesc: 'وەڵامی دروست هەڵبژێرە',
            startBtn: 'دەستپێکردن',
            manageBtn: 'بەڕێوەبردنی پرسیارەکانی ئەم بەشە',
            backChapters: 'گەڕانەوە بۆ هەڵبژاردنی تاقیکردنەوەکان',
            nextBtn: 'پرسیاری دواتر',
            resultTitle: 'تاقیکردنەوەکە کۆتایی هات!',
            scoreLabel: 'ئەنجامەکەت:',
            restartBtn: 'دووبارەکردنەوە',
            qCounter: (i, n) => `پرسیاری ${i} / ${n}`,
            fbGreat: 'کارێکی نایابە!',
            fbGood: 'باشە! دەتوانیت باشتر بیت.',
            fbStudy: 'پێویستە زیاتر بخوێنیت.',
            manageTitle: 'بەڕێوەبردنی پرسیارەکان',
            addOneBtn: 'پرسیارێکی نوێ (یەک بە یەک)',
            bulkBtn: 'بارکردنی پرسیارەکان بە کۆپیکردن',
            close: 'داخستن',
            cancel: 'هەڵوەشاندنەوە',
            save: 'پاشەکەوتکردن',
            addModalTitle: 'زیادکردنی پرسیارێکی نوێ',
            editModalTitle: 'دەستکاریکردنی پرسیار',
            lblLang: 'زمانی بڵاوکردنەوە (پێویستە)',
            langPh: 'زمانی بڵاوکردنەوە هەڵبژێرە...',
            langReq: 'تکایە زمانی بڵاوکردنەوە هەڵبژێرە!',
            lblQText: 'دەقی پرسیار',
            lblQOptions: 'وەڵامەکان',
            lblQColor: 'ڕەنگ',
            cBlue: 'شین',
            cPurple: 'مۆر',
            cGreen: 'سەوز',
            cRed: 'سوور',
            bulkTitle: 'بارکردنی پرسیارەکان بە کۆمەڵ',
            bulkInstr: 'پرسیارەکانت بەم شێوازە بنووسە:<br>- بە <strong>(➳)</strong> پرسیارەکان جیا بکەرەوە.<br>- بە <strong>(✹)</strong> پرسیار، بژاردەکان و وەڵام جیا بکەرەوە.<br>- بژاردەکان بە <strong>(〇)</strong> جیا بکەرەوە.<br>- وەڵام بە وشەی <strong>"بەرسڤ"</strong> یان <strong>"Answer"</strong> دەستپێبکە.',
            bulkBtnUpload: 'بارکردن',
            noQuestions: 'هێشتا هیچ پرسیارێک بەم زمانە بۆ ئەم تاقیکردنەوەیە نییە!',
            noQuestionsList: 'هیچ پرسیارێک لەم زمانەدا نییە.',
            loadError: 'کێشە لە بارکردنی پرسیارەکان!',
            confirmDelete: 'دڵنیایت دەتەوێت ئەم پرسیارە بسڕیتەوە؟',
            deleteError: 'کێشە لە سڕینەوەدا!',
            fillAllError: 'تکایە هەموو خانەکان پڕ بکەرەوە و وەڵامی دروست دیاری بکە!',
            saveError: 'کێشە لە پاشەکەوتکردندا!',
            pasteRequired: 'تکایە پرسیارەکان پەیست بکە!',
            bulkStarted: 'دەستیپێکرد...',
            bulkDone: (ok, tot) => `تەواو بوو! ${ok} لە ${tot} پرسیار بە سەرکەوتوویی بارکران.`
        },
        ar: {
            pageTitle: 'اختبار الكيمياء',
            missingInfo: 'خطأ: البيانات المطلوبة ناقصة!',
            back: 'رجوع',
            loading: 'جاري التحميل...',
            defaultQuizTitle: 'الاختبار',
            quizDesc: 'اختر الإجابة الصحيحة',
            startBtn: 'ابدأ الاختبار',
            manageBtn: 'إدارة أسئلة هذا القسم',
            backChapters: 'العودة لاختيار الاختبارات',
            nextBtn: 'السؤال التالي',
            resultTitle: 'انتهى الاختبار!',
            scoreLabel: 'نتيجتك:',
            restartBtn: 'إعادة المحاولة',
            qCounter: (i, n) => `السؤال ${i} / ${n}`,
            fbGreat: 'عمل رائع!',
            fbGood: 'جيد! يمكنك تقديم أداء أفضل.',
            fbStudy: 'تحتاج إلى مزيد من المذاكرة.',
            manageTitle: 'إدارة الأسئلة',
            addOneBtn: 'سؤال جديد (واحد تلو الآخر)',
            bulkBtn: 'رفع الأسئلة دفعة واحدة',
            close: 'إغلاق',
            cancel: 'إلغاء',
            save: 'حفظ',
            addModalTitle: 'إضافة سؤال جديد',
            editModalTitle: 'تعديل السؤال',
            lblLang: 'لغة النشر (إلزامي)',
            langPh: 'اختر لغة النشر...',
            langReq: 'يرجى اختيار لغة النشر!',
            lblQText: 'نص السؤال',
            lblQOptions: 'الخيارات والإجابة الصحيحة',
            lblQColor: 'اللون',
            cBlue: 'أزرق',
            cPurple: 'بنفسجي',
            cGreen: 'أخضر',
            cRed: 'أحمر',
            bulkTitle: 'رفع الأسئلة بالجملة',
            bulkInstr: 'اكتب أسئلتك وفق التنسيق التالي:<br>- افصل بين الأسئلة بالرمز <strong>(➳)</strong>.<br>- افصل السؤال والخيارات والإجابة بالرمز <strong>(✹)</strong>.<br>- افصل الخيارات بالرمز <strong>(〇)</strong>.<br>- ابدأ الإجابة بكلمة <strong>"بەرسڤ"</strong> أو <strong>"Answer"</strong>.',
            bulkBtnUpload: 'رفع',
            noQuestions: 'لا توجد أسئلة بهذه اللغة لهذا الاختبار بعد!',
            noQuestionsList: 'لا توجد أسئلة بهذه اللغة.',
            loadError: 'حدث خطأ أثناء تحميل الأسئلة!',
            confirmDelete: 'هل أنت متأكد أنك تريد حذف هذا السؤال؟',
            deleteError: 'حدث خطأ أثناء الحذف!',
            fillAllError: 'يرجى ملء جميع الحقول وتحديد الإجابة الصحيحة!',
            saveError: 'حدث خطأ أثناء الحفظ!',
            pasteRequired: 'يرجى لصق الأسئلة أولاً!',
            bulkStarted: 'بدأ الرفع...',
            bulkDone: (ok, tot) => `اكتمل! تم رفع ${ok} من أصل ${tot} سؤال بنجاح.`
        },
        en: {
            pageTitle: 'Chemistry Quiz',
            missingInfo: 'Error: Required quiz parameters are missing!',
            back: 'Back',
            loading: 'Loading...',
            defaultQuizTitle: 'Quiz',
            quizDesc: 'Choose the correct answer',
            startBtn: 'Start Quiz',
            manageBtn: 'Manage Questions',
            backChapters: 'Back to Quizzes',
            nextBtn: 'Next Question',
            resultTitle: 'Quiz Complete!',
            scoreLabel: 'Your Score:',
            restartBtn: 'Try Again',
            qCounter: (i, n) => `Question ${i} / ${n}`,
            fbGreat: 'Excellent work!',
            fbGood: 'Good! You can do even better.',
            fbStudy: 'Keep studying and try again.',
            manageTitle: 'Manage Questions',
            addOneBtn: 'New Question (One by One)',
            bulkBtn: 'Bulk Paste Questions',
            close: 'Close',
            cancel: 'Cancel',
            save: 'Save',
            addModalTitle: 'Add New Question',
            editModalTitle: 'Edit Question',
            lblLang: 'Publishing Language (Required)',
            langPh: 'Select publishing language...',
            langReq: 'Please select a publishing language!',
            lblQText: 'Question Text',
            lblQOptions: 'Options & Correct Answer',
            lblQColor: 'Color',
            cBlue: 'Blue',
            cPurple: 'Purple',
            cGreen: 'Green',
            cRed: 'Red',
            bulkTitle: 'Bulk Upload Questions',
            bulkInstr: 'Format your questions below:<br>- Separate questions with <strong>(➳)</strong>.<br>- Separate prompt, options, and answer with <strong>(✹)</strong>.<br>- Separate options with <strong>(〇)</strong>.<br>- Prefix answer with <strong>"بەرسڤ"</strong> or <strong>"Answer"</strong>.',
            bulkBtnUpload: 'Upload',
            noQuestions: 'No questions available in this language yet!',
            noQuestionsList: 'No questions in this language.',
            loadError: 'Error loading questions!',
            confirmDelete: 'Are you sure you want to delete this question?',
            deleteError: 'Error deleting question!',
            fillAllError: 'Please fill all options and select the correct answer!',
            saveError: 'Error saving question!',
            pasteRequired: 'Please paste questions first!',
            bulkStarted: 'Starting import...',
            bulkDone: (ok, tot) => `Done! Uploaded ${ok} of ${tot} questions successfully.`
        },
        syr: {
            pageTitle: 'ܒܘܚܢܐ ܕܟܝܡܝܐ',
            missingInfo: 'ܦܘܕܐ: ܝܕܥܬ̈ܐ ܐܠܨܝ̈ܬܐ ܚܣܝܪ̈ܢ!',
            back: 'ܗܦܘܟ',
            loading: 'ܣܟܐ...',
            defaultQuizTitle: 'ܒܘܚܢܐ',
            quizDesc: 'ܓܒܝ ܦܘܢܝܐ ܬܪܝܨܐ',
            startBtn: 'ܫܪܝ',
            manageBtn: 'ܕܘܒܪܐ ܕܫܘܐܠ̈ܐ',
            backChapters: 'ܗܦܘܟ ܠܒܘܚܢ̈ܐ',
            nextBtn: 'ܫܘܐܠܐ ܐܚܪܢܐ',
            resultTitle: 'ܫܠܡ ܒܘܚܢܐ!',
            scoreLabel: 'ܦܠܛܐ ܕܝܠܟ:',
            restartBtn: 'ܡܢ ܕܪܝܫ',
            qCounter: (i, n) => `ܫܘܐܠܐ ${i} / ${n}`,
            fbGreat: 'ܥܒܕܐ ܫܦܝܪܐ!',
            fbGood: 'ܛܒ! ܡܨܝܬ ܛܒ ܡܢ ܗܢܐ.',
            fbStudy: 'ܣܢܝܩ ܐܢܬ ܠܝܘܠܦܢܐ ܝܬܝܪܐ.',
            manageTitle: 'ܕܘܒܪܐ ܕܫܘܐܠ̈ܐ',
            addOneBtn: 'ܫܘܐܠܐ ܚܕܬܐ',
            bulkBtn: 'ܛܥܢܬܐ ܒܟܢܘܫܝܐ',
            close: 'ܐܚܘܕ',
            cancel: 'ܒܛܠ',
            save: 'ܢܛܘܪ',
            addModalTitle: 'ܐܘܣܦ ܫܘܐܠܐ ܚܕܬܐ',
            editModalTitle: 'ܫܚܠܦ ܫܘܐܠܐ',
            lblLang: 'ܠܫܢܐ ܕܦܪܣܬܐ (ܐܠܨܝܐ)',
            langPh: 'ܓܒܝ ܠܫܢܐ ܕܦܪܣܬܐ...',
            langReq: 'ܒܒܥܘ ܓܒܝ ܠܫܢܐ ܕܦܪܣܬܐ!',
            lblQText: 'ܟܬܒܬܐ ܕܫܘܐܠܐ',
            lblQOptions: 'ܓܘܒܝ̈ܐ ܘܦܘܢܝܐ',
            lblQColor: 'ܓܘܢܐ',
            cBlue: 'ܙܪܩܐ',
            cPurple: 'ܐܪܓܘܢܐ',
            cGreen: 'ܝܪܘܩܐ',
            cRed: 'ܣܡܘܩܐ',
            bulkTitle: 'ܛܥܢܬܐ ܕܫܘܐܠ̈ܐ ܒܟܢܘܫܝܐ',
            bulkInstr: 'ܟܬܘܒ ܫܘܐܠ̈ܐ ܐܝܟ ܗܢܐ ܛܟܣܐ:<br>- ܦܪܘܫ ܫܘܐܠ̈ܐ ܒـ <strong>(➳)</strong>.<br>- ܦܪܘܫ ܫܘܐܠܐ ܘܓܘܒܝ̈ܐ ܒـ <strong>(✹)</strong>.<br>- ܦܪܘܫ ܓܘܒܝ̈ܐ ܒـ <strong>(〇)</strong>.',
            bulkBtnUpload: 'ܛܥܢ',
            noQuestions: 'ܠܝܬ ܫܘܐܠ̈ܐ ܒܗܢܐ ܠܫܢܐ ܗܫܐ!',
            noQuestionsList: 'ܠܝܬ ܫܘܐܠ̈ܐ ܒܗܢܐ ܠܫܢܐ.',
            loadError: 'ܦܘܕܐ ܒܛܥܢܬܐ ܕܫܘܐܠ̈ܐ!',
            confirmDelete: 'ܫܪܝܪܐܝܬ ܒܥܝܬ ܕܬܫܘܦ ܫܘܐܠܐ؟',
            deleteError: 'ܦܘܕܐ ܒܫܘܦܢܐ!',
            fillAllError: 'ܒܒܥܘ ܡܠܝ ܟܠ ܚܩܠ̈ܐ ܘܓܒܝ ܦܘܢܝܐ ܬܪܝܨܐ!',
            saveError: 'ܦܘܕܐ ܒܢܛܪܬܐ!',
            pasteRequired: 'ܒܒܥܘ ܐܣܘܩ ܫܘܐܠ̈ܐ!',
            bulkStarted: 'ܫܪܝ...',
            bulkDone: (ok, tot) => `ܫܠܡ! ${ok} ܡܢ ${tot} ܫܘܐܠ̈ܐ ܐܬܛܥܢܘ.`
        }
    };

    function normLang(raw, fb) {
        if (typeof window.normalizeLangCode === 'function') return window.normalizeLangCode(raw, fb);
        return raw || fb || 'ku_ba';
    }
    function getActiveLang() {
        return normLang(localStorage.getItem('userLanguage') || localStorage.getItem('app_active_language'), 'ku_ba');
    }
    function qt(key, ...args) {
        const lang = getActiveLang();
        const dict = Q_UI[lang] || Q_UI.ku_ba;
        const val = dict[key] !== undefined ? dict[key] : Q_UI.ku_ba[key];
        return typeof val === 'function' ? val(...args) : val;
    }
    function notify(msg, type) {
        if (typeof window.showAppToast === 'function') window.showAppToast(msg, type);
    }
    function confirmAction(msg, onConfirm) {
        if (typeof window.showAppConfirm === 'function') window.showAppConfirm(msg, onConfirm);
        else onConfirm();
    }
    function escapeHtml(str) {
        return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    const urlParams = new URLSearchParams(window.location.search);
    const pola = urlParams.get('pola');
    const unitId = urlParams.get('unit');
    const chapterId = urlParams.get('chapter');

    if (!pola || !unitId || !chapterId) {
        document.body.innerHTML = `<h1>${escapeHtml(qt('missingInfo'))}</h1><a href="pol.html">${escapeHtml(qt('back'))}</a>`;
        return;
    }

    const questionsCollection = db.collection(`pola${pola}_cards`).doc(unitId).collection('chapters').doc(chapterId).collection('questions');

    const loadingScreen = document.getElementById('loading-screen');
    const startScreen = document.getElementById('start-screen');
    const quizScreen = document.getElementById('quiz-screen');
    const resultScreen = document.getElementById('result-screen');
    
    const startBtn = document.getElementById('start-btn');
    const nextBtn = document.getElementById('next-btn');
    const restartBtn = document.getElementById('restart-btn');
    
    const quizTitle = document.getElementById('quiz-title');
    const backToChaptersBtn = document.getElementById('back-to-chapters-btn');
    const manageBtn = document.getElementById('manage-btn');
    
    const manageModal = document.getElementById('manage-modal');
    const questionList = document.getElementById('question-list');
    const closeManageModalBtn = document.getElementById('close-manage-modal-btn');
    
    const addNewQuestionBtn = document.getElementById('add-new-question-btn');
    const questionModal = document.getElementById('question-modal');
    const modalTitle = document.getElementById('modal-title');
    const questionForm = document.getElementById('question-form');
    const modalCancelBtn = document.getElementById('modal-cancel-btn');
    
    const bulkPasteBtn = document.getElementById('bulk-paste-btn');
    const bulkPasteModal = document.getElementById('bulk-paste-modal');
    const pasteArea = document.getElementById('paste-area');
    const uploadPastedBtn = document.getElementById('upload-pasted-btn');
    const pasteCancelBtn = document.getElementById('paste-cancel-btn');
    const uploadLog = document.getElementById('upload-log');

    let quizData = [];
    let shuffledQuestions = [];
    let currentQuestionIndex = 0;
    let score = 0;
    let loadedChapterTitle = '';

    backToChaptersBtn.href = `quiz-chapters.html?pola=${encodeURIComponent(pola)}&unit=${encodeURIComponent(unitId)}`;

    function applyQuizTranslations() {
        document.title = qt('pageTitle');
        const setText = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
        const loadingText = document.getElementById('loading-text');
        if (loadingText) loadingText.innerHTML = `<i class="fas fa-spinner fa-spin"></i> ${escapeHtml(qt('loading'))}`;
        quizTitle.innerHTML = `<i class="fas fa-flask-vial"></i> ${escapeHtml(loadedChapterTitle || qt('defaultQuizTitle'))}`;
        setText('quiz-desc', qt('quizDesc'));
        setText('start-btn', qt('startBtn'));
        setText('manage-btn', qt('manageBtn'));
        setText('back-to-chapters-btn', qt('backChapters'));
        setText('next-btn', qt('nextBtn'));
        setText('result-title', qt('resultTitle'));
        setText('result-score-label', qt('scoreLabel'));
        setText('restart-btn', qt('restartBtn'));
        setText('manage-modal-title', qt('manageTitle'));
        setText('add-new-question-btn', qt('addOneBtn'));
        setText('bulk-paste-btn', qt('bulkBtn'));
        setText('close-manage-modal-btn', qt('close'));
        setText('bulk-modal-title', qt('bulkTitle'));
        setText('lbl-bulk-lang', qt('lblLang'));
        setText('opt-bulk-lang-ph', qt('langPh'));
        const bulkInstr = document.getElementById('bulk-instructions');
        if (bulkInstr) bulkInstr.innerHTML = qt('bulkInstr');
        setText('upload-pasted-btn', qt('bulkBtnUpload'));
        setText('paste-cancel-btn', qt('close'));
        setText('lbl-q-lang', qt('lblLang'));
        setText('opt-q-lang-ph', qt('langPh'));
        setText('lbl-q-text', qt('lblQText'));
        setText('lbl-q-options', qt('lblQOptions'));
        setText('lbl-q-color', qt('lblQColor'));
        setText('opt-qc-blue', qt('cBlue'));
        setText('opt-qc-purple', qt('cPurple'));
        setText('opt-qc-green', qt('cGreen'));
        setText('opt-qc-red', qt('cRed'));
        setText('q-save-btn', qt('save'));
        setText('modal-cancel-btn', qt('cancel'));

        if (quizScreen.classList.contains('active') && shuffledQuestions.length > 0 && currentQuestionIndex < shuffledQuestions.length) {
            document.getElementById('question-number').innerText = qt('qCounter', currentQuestionIndex + 1, shuffledQuestions.length);
        }
        if (manageModal.style.display === 'flex') renderManageList();
    }

    function getScopedQuestions() {
        const activeLang = getActiveLang();
        return quizData.filter(q => normLang(q.lang || q.dialect, 'ku_ba') === activeLang);
    }

    async function checkIsAdmin(user) {
        if (window.isAdminSessionUnlocked && window.isAdminSessionUnlocked()) return true;
        if (auth && typeof auth.isAdmin === 'function' && auth.isAdmin(user)) return true;
        if (!user) return false;
        try {
            const userDoc = await db.collection('users').doc(user.uid).get();
            return userDoc.exists && userDoc.data().isAdmin === true;
        } catch (error) {
            console.error("Kêşe di piştrastkirina rola admin da:", error);
            return false;
        }
    }

    auth.onAuthStateChanged(async (user) => {
        const isAdmin = await checkIsAdmin(user);
        document.body.classList.toggle('admin-mode', isAdmin);
    });

    function loadInitialData() {
        applyQuizTranslations();
        showScreen('loading-screen');
        const chapterDocRef = db.collection(`pola${pola}_cards`).doc(unitId).collection('chapters').doc(chapterId);
        
        chapterDocRef.get().then(chapterDoc => {
            if (chapterDoc.exists) {
                loadedChapterTitle = chapterDoc.data().title || '';
                quizTitle.innerHTML = `<i class="fas fa-flask-vial"></i> ${escapeHtml(loadedChapterTitle)}`;
            }
        }).catch(error => {
            console.error("Error loading chapter title: ", error);
            quizTitle.innerHTML = `<i class="fas fa-flask-vial"></i> ${escapeHtml(qt('defaultQuizTitle'))}`;
        });
        
        questionsCollection.onSnapshot(snapshot => {
            quizData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            if (document.getElementById('loading-screen').classList.contains('active')) {
                showScreen('start-screen');
            }
            if (manageModal.style.display === 'flex') {
                renderManageList();
            }
        }, error => {
            console.error("Error loading questions: ", error);
            loadingScreen.innerHTML = `<h1>${escapeHtml(qt('loadError'))}</h1>`;
        });
    }

    function startQuiz() {
        const scoped = getScopedQuestions();
        if (scoped.length === 0) {
            notify(qt('noQuestions'), 'warning');
            return;
        }
        currentQuestionIndex = 0;
        score = 0;
        const scoreEl = document.getElementById('score');
        scoreEl.innerHTML = `<i class="fas fa-star"></i> 0`;
        shuffledQuestions = shuffleArray(scoped);
        showScreen('quiz-screen');
        showNextQuestion();
    }

    function showNextQuestion() {
        resetState();
        if (currentQuestionIndex < shuffledQuestions.length) {
            showQuestion(shuffledQuestions[currentQuestionIndex]);
        } else {
            showResult();
        }
    }

    function showQuestion(question) {
        document.getElementById('question-number').innerText = qt('qCounter', currentQuestionIndex + 1, shuffledQuestions.length);
        document.getElementById('question-text').innerText = question.question;
        
        const optionsContainer = document.getElementById('options-container');
        const shuffledOptions = shuffleArray(question.options || []);
        shuffledOptions.forEach(optionText => {
            const button = document.createElement('button');
            button.innerText = optionText;
            button.classList.add('option');
            button.addEventListener('click', selectAnswer);
            optionsContainer.appendChild(button);
        });
    }

    function resetState() {
        document.getElementById('next-btn').classList.add('hide');
        const optionsContainer = document.getElementById('options-container');
        while (optionsContainer.firstChild) {
            optionsContainer.removeChild(optionsContainer.firstChild);
        }
    }

    function selectAnswer(e) {
        const selectedBtn = e.target;
        const correctAnswer = shuffledQuestions[currentQuestionIndex].answer;
        if (selectedBtn.innerText === correctAnswer) {
            selectedBtn.classList.add('correct');
            score++;
            document.getElementById('score').innerHTML = `<i class="fas fa-star"></i> ${score}`;
        } else {
            selectedBtn.classList.add('wrong');
        }
        
        const optionsContainer = document.getElementById('options-container');
        Array.from(optionsContainer.children).forEach(button => {
            if (button.innerText === correctAnswer) {
                button.classList.add('correct');
            }
            button.disabled = true;
        });
        document.getElementById('next-btn').classList.remove('hide');
    }

    function showResult() {
        showScreen('result-screen');
        const total = shuffledQuestions.length || 0;
        const scorePercent = total > 0 ? Math.round((score / total) * 100) : 0;
        document.getElementById('final-score').innerText = `${scorePercent}%`;
        
        const feedbackTextEl = document.getElementById('feedback-text');
        if (scorePercent >= 80) {
            feedbackTextEl.innerText = qt('fbGreat');
        } else if (scorePercent >= 50) {
            feedbackTextEl.innerText = qt('fbGood');
        } else {
            feedbackTextEl.innerText = qt('fbStudy');
        }
    }
    
    function renderManageList() {
        questionList.innerHTML = '';
        const scoped = getScopedQuestions();
        if (scoped.length === 0) {
            questionList.innerHTML = `<p style="color:var(--secondary-text); text-align:center;">${escapeHtml(qt('noQuestionsList'))}</p>`;
            return;
        }
        const sortedData = [...scoped].sort((a, b) => (a.question || "").localeCompare(b.question || ""));
        sortedData.forEach((q) => {
            const qLang = normLang(q.lang || q.dialect, 'ku_ba');
            const langLabel = typeof window.getLanguageLabelText === 'function' ? window.getLanguageLabelText(qLang) : qLang;
            const item = document.createElement('div');
            item.className = 'question-manage-item';
            item.innerHTML = `
                <div style="flex:1; min-width:0;">
                    <p>${escapeHtml(q.question)}</p>
                    <span style="display:inline-block; margin-top:4px; font-size:0.72rem; font-weight:700; padding:2px 8px; border-radius:999px; background:rgba(0,123,255,0.14); color:var(--accent-color);">${escapeHtml(langLabel)}</span>
                </div>
                <div class="actions"><i class="fas fa-edit edit-icon" data-id="${escapeHtml(q.id)}"></i><i class="fas fa-trash delete-icon" data-id="${escapeHtml(q.id)}"></i></div>`;
            questionList.appendChild(item);
        });
    }
    
    function showQuestionModal(id = null) {
        questionForm.reset();
        document.getElementById('question-id').value = id || '';
        const langSelect = document.getElementById('modal-question-lang');
        if (id) {
            modalTitle.innerText = qt('editModalTitle');
            const q = quizData.find(q => q.id === id);
            if (q) {
                if (langSelect) langSelect.value = normLang(q.lang || q.dialect, 'ku_ba');
                document.getElementById('modal-question-text').value = q.question;
                if (q.color) document.getElementById('modal-question-color').value = q.color;
                const optionInputs = document.querySelectorAll('.option-input');
                const radioButtons = document.querySelectorAll('input[name="correct-answer"]');
                (q.options || []).forEach((opt, i) => {
                    if(optionInputs[i]) optionInputs[i].value = opt;
                });
                const correctIndex = (q.options || []).indexOf(q.answer);
                if (correctIndex > -1 && radioButtons[correctIndex]) {
                    radioButtons[correctIndex].checked = true;
                }
            }
        } else {
            if (langSelect) langSelect.value = '';
            modalTitle.innerText = qt('addModalTitle');
        }
        questionModal.style.display = 'flex';
    }

    function showScreen(screenId) {
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        document.getElementById(screenId).classList.add('active');
    }

    function shuffleArray(array) {
        const newArray = [...array];
        for (let i = newArray.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
        }
        return newArray;
    }

    document.getElementById('start-btn').addEventListener('click', startQuiz);
    document.getElementById('restart-btn').addEventListener('click', () => showScreen('start-screen'));
    document.getElementById('next-btn').addEventListener('click', () => {
        currentQuestionIndex++;
        showNextQuestion();
    });

    manageBtn.addEventListener('click', () => {
        if(!document.body.classList.contains('admin-mode')) return;
        renderManageList();
        manageModal.style.display = 'flex';
    });

    closeManageModalBtn.addEventListener('click', () => manageModal.style.display = 'none');
    
    addNewQuestionBtn.addEventListener('click', () => {
        manageModal.style.display = 'none';
        showQuestionModal();
    });

    modalCancelBtn.addEventListener('click', () => {
        questionModal.style.display = 'none';
        if (document.body.classList.contains('admin-mode')) {
            manageModal.style.display = 'flex';
        }
    });

    bulkPasteBtn.addEventListener('click', () => {
        manageModal.style.display = 'none';
        pasteArea.value = '';
        uploadLog.innerHTML = '';
        uploadLog.style.display = 'none';
        const bulkLang = document.getElementById('bulk-paste-lang');
        if (bulkLang) bulkLang.value = '';
        bulkPasteModal.style.display = 'flex';
    });

    pasteCancelBtn.addEventListener('click', () => {
        bulkPasteModal.style.display = 'none';
        if (document.body.classList.contains('admin-mode')) {
            manageModal.style.display = 'flex';
        }
    });
    
    questionList.addEventListener('click', async (e) => {
        if(!document.body.classList.contains('admin-mode')) return;
        const id = e.target.dataset.id;
        if (!id) return;
        if (e.target.classList.contains('edit-icon')) {
            manageModal.style.display = 'none';
            showQuestionModal(id);
        }
        if (e.target.classList.contains('delete-icon')) {
            confirmAction(qt('confirmDelete'), async () => {
                try {
                    await questionsCollection.doc(id).delete();
                } catch (error) {
                    notify(qt('deleteError'), 'error');
                }
            });
        }
    });

    questionForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if(!document.body.classList.contains('admin-mode')) return;

        const langVal = document.getElementById('modal-question-lang') ? normLang(document.getElementById('modal-question-lang').value, '') : '';
        if (!langVal) {
            notify(qt('langReq'), 'warning');
            return;
        }

        const id = document.getElementById('question-id').value;
        const options = Array.from(document.querySelectorAll('.option-input')).map(input => input.value.trim());
        const correctRadio = document.querySelector('input[name="correct-answer"]:checked');
        
        if (!correctRadio || options.some(opt => opt === '')) {
            notify(qt('fillAllError'), 'warning');
            return;
        }

        const questionData = {
            lang: langVal,
            dialect: typeof window.langToDialect === 'function' ? window.langToDialect(langVal) : langVal,
            question: document.getElementById('modal-question-text').value.trim(),
            options: options,
            answer: options[parseInt(correctRadio.value)],
            color: document.getElementById('modal-question-color').value
        };

        try {
            if (id) {
                await questionsCollection.doc(id).update(questionData);
            } else {
                await questionsCollection.add(questionData);
            }
            questionModal.style.display = 'none';
            manageModal.style.display = 'flex';
            renderManageList();
        } catch (error) {
            console.error("Save Error:", error);
            notify(qt('saveError'), 'error');
        }
    });

    uploadPastedBtn.addEventListener('click', async () => {
        if(!document.body.classList.contains('admin-mode')) return;

        const langVal = document.getElementById('bulk-paste-lang') ? normLang(document.getElementById('bulk-paste-lang').value, '') : '';
        if (!langVal) {
            notify(qt('langReq'), 'warning');
            return;
        }

        const text = pasteArea.value.trim();
        if (!text) {
            notify(qt('pasteRequired'), 'warning');
            return;
        }
        
        uploadLog.style.display = 'block';
        uploadLog.innerHTML = qt('bulkStarted') + '\n';
        uploadPastedBtn.disabled = true;

        const batch = db.batch();
        const questionBlocks = text.split('➳').filter(block => block.trim() !== '');
        let successCount = 0;
        let totalCount = questionBlocks.length;

        for (const block of questionBlocks) {
            const parts = block.trim().split('✹');
            if (parts.length !== 3) {
                uploadLog.innerHTML += `❌ Format error: "${block.slice(0, 20)}..."\n`;
                continue;
            }
            
            const [questionText, optionsString, answerString] = parts.map(p => p.trim());
            const options = optionsString.split('〇').map(opt => opt.trim()).filter(Boolean);
            
            if (options.length < 2) {
                uploadLog.innerHTML += `❌ Too few options: "${questionText}"\n`;
                continue;
            }
            
            if (!/^(بەرسڤ|answer|جواب)/i.test(answerString)) {
                uploadLog.innerHTML += `❌ Missing answer prefix: "${questionText}"\n`;
                continue;
            }
            
            const correctAnswer = answerString.replace(/^(بەرسڤ|answer|جواب)[:\s-]*/i, '').trim();
            
            if (!options.includes(correctAnswer)) {
                uploadLog.innerHTML += `❌ Answer not found in options: "${questionText}"\n`;
                continue;
            }
            
            const newQuestionRef = questionsCollection.doc();
            batch.set(newQuestionRef, {
                lang: langVal,
                dialect: typeof window.langToDialect === 'function' ? window.langToDialect(langVal) : langVal,
                question: questionText,
                options,
                answer: correctAnswer,
                color: 'accent'
            });
            successCount++;
            uploadLog.innerHTML += `✅ "${questionText.slice(0, 20)}..."\n`;
        }
        
        try {
            await batch.commit();
            uploadLog.innerHTML += `\n${qt('bulkDone', successCount, totalCount)}`;
        } catch (error) {
            uploadLog.innerHTML += `\n❌ ${qt('saveError')} ${error.message}`;
        }
        
        uploadPastedBtn.disabled = false;
    });
    
    window.addEventListener('languageChanged', applyQuizTranslations);
    loadInitialData();
});
// --- END OF FILE: quiz-script.js ---
