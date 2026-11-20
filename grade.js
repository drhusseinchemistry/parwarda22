// =========================================================================
// Grade & Subject Focused 5-Section Controller
// 1. Opening a Grade shows Subjects (بابەتێن ڤێ پۆلێ).
// 2. Clicking a Subject opens a clean workspace containing ONLY 5 sections:
//    - بەشێ مامۆستایان (Teachers list immediately visible + Pin to top)
//    - مەلزەمە (Non-HTML PDF/PPTX/Image files)
//    - شەرحکرن ب AI (HTML interactive lesson/presentation files)
//    - بەشێ هەلبژارتن (Multiple-choice quizzes)
//    - بەشێ پرسیارکرن ژ AI (Subject-aware Gemini Q&A chat)
// =========================================================================

document.addEventListener('DOMContentLoaded', function () {
    const dataStore = window.EducationalData;
    const gradesConfig = window.GRADES_CONFIG || [];

    const urlParams = new URLSearchParams(window.location.search);
    const pola = urlParams.get('pola') || '12';
    const initialUniParam = urlParams.get('uni') || '';
    const initialDeptParam = urlParams.get('dept') || '';
    const initialStageParam = urlParams.get('stage') || '';
    const initialBranchParam = urlParams.get('branch') || '';
    const initialSubjectParam = urlParams.get('subject');
    const initialTeacherParam = urlParams.get('teacher');
    const initialTabParam = urlParams.get('tab');

    const currentGradeConfig = gradesConfig.find(g => g.id === String(pola)) || {
        id: pola,
        name: String(pola) === 'univ' ? 'زانکۆ و پەیمانگا' : `پۆلا ${pola}`,
        shortName: String(pola) === 'univ' ? 'زانکۆ و پەیمانگا' : `پۆلا ${pola}`,
        icon: String(pola) === 'univ' ? 'fa-university' : 'fa-school',
        color: '#2563eb'
    };

    // State
    const isExplicitReset = urlParams.get('reset') === '1';
    let userInteractedUniv = false;
    let currentLanguage = (window.normalizeLangCode ? window.normalizeLangCode(dataStore.getActiveLanguage(), 'ku_ba') : dataStore.getActiveLanguage());
    let currentDeptId = String(pola) === 'univ' ? initialDeptParam : '';
    let currentUniId = String(pola) === 'univ' ? initialUniParam : '';
    if (String(pola) === 'univ' && currentDeptId && !currentUniId && typeof dataStore.getUniversityDepartmentById === 'function') {
        const inferredDept = dataStore.getUniversityDepartmentById(currentDeptId);
        if (inferredDept && inferredDept.universityId) currentUniId = inferredDept.universityId;
    }
    let currentStage = String(pola) === 'univ' ? initialStageParam : '';
    const isTrackGradeFlag = ['10', '11', '12'].includes(String(pola));
    let currentBranch = '';
    let hasExplicitBranchChoice = false;
    let userInteractedBranch = false;
    if (isTrackGradeFlag) {
        const accountBranch = (typeof dataStore.getStudentHighBranch === 'function')
            ? dataStore.getStudentHighBranch(pola)
            : '';
        const storedBranch = accountBranch || (() => {
            try { return localStorage.getItem(`grade_branch_${pola}`) || ''; } catch (e) { return ''; }
        })();
        if (initialBranchParam === 'scientific' || initialBranchParam === 'literary') {
            currentBranch = initialBranchParam;
            hasExplicitBranchChoice = true;
        } else if (storedBranch === 'scientific' || storedBranch === 'literary') {
            currentBranch = storedBranch;
            hasExplicitBranchChoice = true;
        } else {
            currentBranch = 'scientific';
            hasExplicitBranchChoice = false;
        }
    }

    if (String(pola) === 'univ' && !initialUniParam && !initialDeptParam && !isExplicitReset && typeof dataStore.getStudentUnivSelection === 'function') {
        const savedSel = dataStore.getStudentUnivSelection();
        if (savedSel && (savedSel.deptId || savedSel.uniId)) {
            currentDeptId = savedSel.deptId || '';
            currentUniId = savedSel.uniId || '';
            if (currentDeptId && !currentUniId && typeof dataStore.getUniversityDepartmentById === 'function') {
                const inferred = dataStore.getUniversityDepartmentById(currentDeptId);
                if (inferred && inferred.universityId) currentUniId = inferred.universityId;
            }
            currentStage = currentDeptId ? (savedSel.stage || '') : '';
            if (currentDeptId && currentStage) {
                const maxSt = dataStore.getDepartmentStageCount(currentDeptId);
                if (Number(currentStage) < 1 || Number(currentStage) > maxSt) currentStage = '';
            }
        }
    }

    function persistActiveUnivSelection() {
        if (String(pola) !== 'univ' || typeof dataStore.setStudentUnivSelection !== 'function') return;
        dataStore.setStudentUnivSelection({
            uniId: currentUniId,
            deptId: currentDeptId,
            stage: currentStage
        });
    }
    let univInstCategoryFilter = 'all';
    let univInstSearchQuery = '';
    let univSearchQuery = '';
    let currentSelectedSubject = (initialSubjectParam && initialSubjectParam !== 'all') ? initialSubjectParam : null;
    let currentActiveTab = initialTabParam || (initialTeacherParam ? 'teachers' : null);
    let selectedDetailTeacher = null;
    let malzamaTeacherFilter = 'all';
    let flashcardTeacherFilter = 'all';
    let flashcardIndex = 0;
    let flashcardFlipped = false;
    let flashcardHintShown = false;
    let flashcardGridMode = false;
    let flashcardShuffledIds = null;
    let flashcardKnownIds = new Set();
    let quizAnswersState = {};
    let quizCurrentIndex = 0;
    let quizShowResult = false;
    let askAiHistory = [];
    let isAskAiSending = false;
    let aiPracticeFlashcards = {};
    let aiPracticeQuizzes = {};
    let aiExplainOutputs = {};
    let currentViewingDocItem = null;
    let currentViewingDocTeacher = null;

    const G_UI = {
        ku_ba: {
            myGrades: 'پۆلێن من', teacherPanel: 'پەناڵی مامۆستا',
            gradeWord: 'پۆلا', univTitle: 'زانکۆ و پەیمانگا', stageWord: 'مەرحەلا',
            titleSuffix: 'بابەت، مامۆستا، مەلزەمە و AI',
            subSchool: 'بابەتێ خۆ هەلبژێرە داکو مامۆستا، مەلزەمە، شەرحکرنا AI، فلاش کارت، هەلبژارتن و پرسیارکرنا ژ AI ببینی',
            subUniv1: 'ئێکەم جار زانکۆ یان پەیمانگەها خۆ هەلبژێرە، پاش بەشی و مەرحەلێ هەلبژێرە',
            subUniv2: 'بەشێ خۆ ژ لیستا بەشێن ڤێ زانکۆیێ هەلبژێرە',
            subUniv3: 'مەرحەلا خۆ هەلبژێرە داکو بابەتێن وێ مەرحەلێ ببینی',
            subjectsHeading: 'بابەتێن ڤێ پۆلێ',
            subjectsSubtitle: 'ل سەر هەر بابەتەکی داگرە داکو ٦ بەشێن فێربوونێ بۆ تە ڤەبن',
            chooseSection: 'بەشەکێ هەلبژێرە داکو لاپەڕێ تایبەت یێ وێ بۆ تە ڤەبیت:',
            backSubjects: 'زڤرین بۆ بابەتان', backSections: 'زڤرین بۆ بەشێن بابەتی',
            pinHint: 'مامۆستایێن بدلێ خۆ پین بکە (📌) داکو هەموو گاڤ ل پێشیا هەمییان بهێن.',
            backTeachers: 'زڤرین بۆ لیستا مامۆستایان',
            malzamaDesc: 'پەڕاو، PDF، پاوەرپۆینت و وێنەیێن ڤی بابەتی',
            aiExplainDesc: 'فایلێن HTML یێن ئینتەرئەکتیڤ و شەرحکرن ب AI',
            uploadHtml: 'بارکرنا فایلێ HTML', publishHtml: 'بەلاڤکرنا فایلێ HTML',
            aiExplainTitle: 'شەرحکرنا هەر بەشەکی ب AI', explainBtn: 'شەرح بکە',
            genAiBtn: 'ب AI چێبکە', shuffleBtn: 'تێکەلکرن', allCardsBtn: 'هەموو کارت', singleCardBtn: 'شێوازێ کارتێ تاک', resetBtn: 'سفرکرن',
            createFcBtn: 'چێکرنا فلاش کارتان', aiFcTitle: 'دروستکرنا فلاش کارتان ب AI بۆ ڕاهێنانا خۆ',
            quizAiBtn: 'پرسیار ب AI', restartQuizBtn: 'دووبارە دەستپێبکە', aiQuizTitle: 'دانانا پرسیارێن هەلبژارتن ب AI',
            clearBtn: 'پاقژکرن', sendBtn: 'هنارتن', fullscreenBtn: 'شاشەیا تەواو', downloadBtn: 'داگرتن',
            apiProfileLink: 'کلیلێ API و مۆدێل (پڕۆفایل)',
            allTeachers: 'هەموو مامۆستایان', teacherCount: 'مامۆستا', openBtn: 'ڤەکرن',
            pinDo: 'پین کرن', pinDone: 'پین کریە',
            pinNotifyOn: 'مامۆستا هاتە پین کرن و چوو ئەولی! 📌', pinNotifyOff: 'پین لسەر مامۆستایی هاتە لادان.',
            noTeachers: 'چ مامۆستا بۆ ڤی بابەتی و ڤی زمانی نەهاتنە دیتن',
            noTeachersHint: 'مامۆستا و بابەتێن هەر زمانەکی ب تەنێ د زمانێ خۆ دا دیار دبن.',
            videosWord: 'ڤیدیۆ', malzamasWord: 'مەلزەمە', quizzesWord: 'پرسیار', flashcardsWord: 'فلاش کارت',
            watchVideo: 'تەماشاکرن', viewDoc: 'تەماشاکرن', openHtml: 'ڤەکرنا شەرحا HTML', editBtn: 'تەعدیل',
            noVideos: 'چ ڤیدیۆ نینن.', noMalzamas: 'چ مەلزەمە نینن.', noHtmls: 'چ فایلێن HTML نینن.', noFlashcards: 'چ فلاش کارت نینن.', noQuizzes: 'چ پرسیار نینن.',
            noMalzamasSection: 'نوکە چ مەلزەمە بۆ ڤی بابەتی د ڤی زمانی دا نینن.',
            noHtmlSection: 'هێشتا چ فایلێن HTML بۆ ڤی بابەتی د ڤی زمانی دا نینن. تۆ دشێی ڕاستەوخۆ ب AI شەرح بکەی!',
            noFcSection: 'نوکە چ فلاش کارت بۆ ڤی بابەتی د ڤی زمانی دا نینن.',
            noQuizSection: 'نوکە چ پرسیارێن هەلبژارتن بۆ ڤی بابەتی د ڤی زمانی دا نینن.',
            explainAiAction: 'شەرحکرن ب AI ل ڤێرە', askAiAction: 'پرسیار ژ AI بکە',
            genFcAction: 'فلاش کارتان ب AI چێبکە', genQuizAction: 'پرسیار ب AI چێبکە',
            waitMsg: 'چاڤەڕێ بە...', generateBtn: 'چێبکە',
            roleAdmin: 'ئەدمین', roleTeacher: 'مامۆستا', roleGuest: 'مێڤان', roleStudent: 'قوتابی',
            fcProgressEmpty: 'چ فلاش کارت بۆ ڤی بابەتی نینن',
            fcFrontLabel: 'پرسیار / ڕووێ پێشێ', fcBackLabel: 'بەرسڤ / ڕووێ پشتێ',
            fcHintLabel: 'نیشاندانا تێبینیێ (Hint)', fcFlipPrompt: 'کلیک بکە بۆ زڤراندنێ',
            fcFlipBack: 'کلیک بکە دا بزڤریتە ڕووێ پێشێ', fcKnownBadge: 'هاتیە زانین',
            fcPrev: 'یێ بەرێ', fcFlip: 'زڤراندنا کارتێ', fcKnow: 'من ئەڤە زانی', fcKnownDone: 'من زانی ✓', fcNext: 'یێ دی',
            fcOpen3D: 'ڤەکرن د کارتا ٣D دا',
            quizEmptySummary: 'چ پرسیار بۆ ڤی بابەتی نینن',
            quizCorrectLabel: 'درست', quizWrongLabel: 'خەڵەت', quizTotalLabel: 'کۆیێ پرسیاران',
            quizFinalBtn: 'ئەنجامێ دوماهیێ', quizNextBtn: 'یێ دی', quizPrevBtn: 'یێ بەرێ',
            quizCorrectMsg: 'بەرسڤا تە درستە!', quizWrongMsg: 'بەرسڤ خەڵەتە!',
            quizReviewBtn: 'پێداچوونا پرسیاران', quizRestartBtn: 'دووبارە دەستپێبکە',
            quizLevelLabel: 'ئاستێ تە',
            quizLvlEx: 'نایاب (زۆر باشە)', quizLvlExDesc: 'ئاستێ تە گەلەک باشە! تۆ ب شێوەیەکێ نایاب د ڤی بابەتی گەهشتی.',
            quizLvlGood: 'باشە', quizLvlGoodDesc: 'ئاستێ تە باشە! ب پێداچوونەکا بچووک دێ گەهیە نایابێ.',
            quizLvlMid: 'ناوەند', quizLvlMidDesc: 'ئاستێ تە ناوەندە. پێدڤیە پتر پێداچوونێ ل بابەتی بکەی.',
            quizLvlWeak: 'خراب (لاوازە)', quizLvlWeakDesc: 'ئاستێ تە نوکە لاوازە. باشترە جارەکا دی وانێ بخوینی و تاقیکرنێ دووبارە بکەی.',
            aiTutorPrefix: 'مامۆستایێ AI', modelLabel: 'مۆدێل',
            tabTeachers: 'مامۆستایێن بابەتی', tabMalzama: 'مەلزەمە', tabAiExplain: 'شەرحکرن ب AI', tabFlashcards: 'فلاش کارت', tabQuizzes: 'بەشێ هەلبژارتن', tabAskAi: 'پرسیارکرن ژ AI',
            langReqErr: 'تکایە زمانێ بابەتی هەلبژێرە!',
            htmlPublished: 'فایلێ HTML ب سەرکەفتوویی هاتە بەلاڤکرن! ✅',
            branchScientific: 'بەشێ علمی',
            branchLiterary: 'بەشێ وێژەیی',
            pinSubDo: 'پینکرنا بابەتی بۆ ئەولی',
            pinSubDone: 'لادانا پینێ لسەر بابەتی',
            pinSubOn: 'بابەت هاتە پین کرن و چوو ئەولی! 📌',
            pinSubOff: 'پین لسەر بابەتی هاتە لادان.',
            addSubPlaceholder: 'ناڤێ بابەتێ نوێ بنڤیسە...',
            addSubBtn: 'زێدەکرنا بابەتی',
            restoreDefaultSubs: 'ڤەگەڕاندنا بابەتێن سەرەکی',
            subAddedMsg: 'بابەت ب سەرکەفتوویی هاتە زێدەکرن ✅',
            subRemovedMsg: 'بابەت هاتە ژێبرن.',
            subsRestoredMsg: 'هەموو بابەتێن سەرەکی هاتنە ڤەگەڕاندن ✅',
            noSubjectsYet: 'هێشتا چ بابەت نەهاتینە زێدەکرن.'
        },
        ku_so: {
            myGrades: 'پۆلەکانم', teacherPanel: 'پانێڵی مامۆستا',
            gradeWord: 'پۆلی', univTitle: 'زانکۆ و پەیمانگا', stageWord: 'قۆناغی',
            titleSuffix: 'وانە، مامۆستا، مەلزەمە و AI',
            subSchool: 'وانەکەت هەڵبژێرە بۆ بینینی مامۆستا، مەلزەمە، شیکردنەوەی AI، فلاش کارت، تاقیکردنەوە و پرسیارکردن لە AI',
            subUniv1: 'سەرەتا زانکۆ یان پەیمانگەکەت هەڵبژێرە، پاشان بەش و قۆناغ هەڵبژێرە',
            subUniv2: 'بەشەکەت لە لیستی بەشەکانی ئەم زانکۆیە هەڵبژێرە',
            subUniv3: 'قۆناغەکەت هەڵبژێرە بۆ بینینی وانەکانی',
            subjectsHeading: 'وانەکانی ئەم پۆلە',
            subjectsSubtitle: 'کلیک لەسەر هەر وانەیەک بکە بۆ کردنەوەی ٦ بەشی فێربوون',
            chooseSection: 'بەشێک هەڵبژێرە بۆ کردنەوەی پەڕەکەی:',
            backSubjects: 'گەڕانەوە بۆ وانەکان', backSections: 'گەڕانەوە بۆ بەشەکان',
            pinHint: 'مامۆستاکانی دڵخوازت پین بکە (📌) بۆ ئەوەی هەمیشە لە سەرەوە بن.',
            backTeachers: 'گەڕانەوە بۆ لیستی مامۆستایان',
            malzamaDesc: 'مەلزەمە، PDF، پاوەرپۆینت و وێنەکانی ئەم وانەیە',
            aiExplainDesc: 'فایلە HTML کارلێککارەکان و شیکردنەوە بە AI',
            uploadHtml: 'بارکردنی فایلی HTML', publishHtml: 'بڵاوکردنەوەی فایلی HTML',
            aiExplainTitle: 'شیکردنەوەی هەر بەشێک بە AI', explainBtn: 'شیکردنەوە',
            genAiBtn: 'بە AI دروست بکە', shuffleBtn: 'تێکەڵکردن', allCardsBtn: 'هەموو کارتەکان', singleCardBtn: 'شێوازی تاکە کارت', resetBtn: 'سفرکردنەوە',
            createFcBtn: 'دروستکردنی فلاش کارت', aiFcTitle: 'دروستکردنی فلاش کارت بە AI بۆ مەشقکردن',
            quizAiBtn: 'پرسیار بە AI', restartQuizBtn: 'دەستپێکردنەوە', aiQuizTitle: 'دروستکردنی پرسیاری هەڵبژاردن بە AI',
            clearBtn: 'پاککردنەوە', sendBtn: 'ناردن', fullscreenBtn: 'شاشەی تەواو', downloadBtn: 'داگرتن',
            apiProfileLink: 'کلیلی API و مۆدێل (پڕۆفایل)',
            allTeachers: 'هەموو مامۆستایان', teacherCount: 'مامۆستا', openBtn: 'کردنەوە',
            pinDo: 'پین کردن', pinDone: 'پین کراوە',
            pinNotifyOn: 'مامۆستا پین کرا و چووە سەرەوە! 📌', pinNotifyOff: 'پین لەسەر مامۆستا لابرا.',
            noTeachers: 'هیچ مامۆستایەک بۆ ئەم وانەیە بەم زمانە نەدۆزرایەوە',
            noTeachersHint: 'مامۆستا و بابەتەکانی هەر زمانێک تەنها لە زمانەکەی خۆیدا پیشان دەدرێن.',
            videosWord: 'ڤیدیۆ', malzamasWord: 'مەلزەمە', quizzesWord: 'پرسیار', flashcardsWord: 'فلاش کارت',
            watchVideo: 'سەیرکردن', viewDoc: 'سەیرکردن', openHtml: 'کردنەوەی شیکردنەوەی HTML', editBtn: 'دەستکاری',
            noVideos: 'هیچ ڤیدیۆیەک نییە.', noMalzamas: 'هیچ مەلزەمەیەک نییە.', noHtmls: 'هیچ فایلی HTML نییە.', noFlashcards: 'هیچ فلاش کارتێک نییە.', noQuizzes: 'هیچ پرسیارێک نییە.',
            noMalzamasSection: 'لە ئێستادا هیچ مەلزەمەیەک بۆ ئەم وانەیە بەم زمانە نییە.',
            noHtmlSection: 'هێشتا هیچ فایلی HTML بۆ ئەم وانەیە بەم زمانە نییە. دەتوانیت ڕاستەوخۆ بە AI شیکردنەوە بکەیت!',
            noFcSection: 'لە ئێستادا هیچ فلاش کارتێک بۆ ئەم وانەیە بەم زمانە نییە.',
            noQuizSection: 'لە ئێستادا هیچ پرسیارێکی هەڵبژاردن بۆ ئەم وانەیە بەم زمانە نییە.',
            explainAiAction: 'شیکردنەوە بە AI لێرە', askAiAction: 'پرسیار لە AI بکە',
            genFcAction: 'فلاش کارت بە AI دروست بکە', genQuizAction: 'پرسیار بە AI دروست بکە',
            waitMsg: 'چاوەڕوان بە...', generateBtn: 'دروست بکە',
            roleAdmin: 'ئەدمین', roleTeacher: 'مامۆستا', roleGuest: 'میوان', roleStudent: 'قوتابی',
            fcProgressEmpty: 'هیچ فلاش کارتێک بۆ ئەم وانەیە نییە',
            fcFrontLabel: 'پرسیار / ڕووی پێشەوە', fcBackLabel: 'وەڵام / ڕووی دواوە',
            fcHintLabel: 'پیشاندانی ئاماژە (Hint)', fcFlipPrompt: 'کلیک بکە بۆ سوڕاندن',
            fcFlipBack: 'کلیک بکە بۆ گەڕانەوە بۆ ڕووی پێشەوە', fcKnownBadge: 'زانراوە',
            fcPrev: 'پێشوو', fcFlip: 'سوڕاندنی کارت', fcKnow: 'ئەمەم زانی', fcKnownDone: 'زانیومە ✓', fcNext: 'دواتر',
            fcOpen3D: 'کردنەوە لە کارتی 3D دا',
            quizEmptySummary: 'هیچ پرسیارێک بۆ ئەم وانەیە نییە',
            quizCorrectLabel: 'ڕاست', quizWrongLabel: 'هەڵە', quizTotalLabel: 'کۆی پرسیارەکان',
            quizFinalBtn: 'ئەنجامی کۆتایی', quizNextBtn: 'دواتر', quizPrevBtn: 'پێشوو',
            quizCorrectMsg: 'وەڵامەکەت ڕاستە!', quizWrongMsg: 'وەڵامەکە هەڵەیە!',
            quizReviewBtn: 'پێداچوونەوەی پرسیارەکان', quizRestartBtn: 'دەستپێکردنەوە',
            quizLevelLabel: 'ئاستت',
            quizLvlEx: 'نایاب (زۆر باشە)', quizLvlExDesc: 'ئاستت زۆر باشە! بە شێوەیەکی نایاب لەم بابەتە تێگەیشتوویت.',
            quizLvlGood: 'باشە', quizLvlGoodDesc: 'ئاستت باشە! بە پێداچوونەوەیەکی کەم دەگەیتە نایاب.',
            quizLvlMid: 'مامناوەند', quizLvlMidDesc: 'ئاستت مامناوەندە. پێویستە زیاتر پێداچوونەوە بکەیت.',
            quizLvlWeak: 'لاواز', quizLvlWeakDesc: 'ئاستت لاوازە. باشترە وانەکە بخوێنیتەوە و تاقیکردنەوەکە دووبارە بکەیتەوە.',
            aiTutorPrefix: 'مامۆستای AI', modelLabel: 'مۆدێل',
            tabTeachers: 'مامۆستایانی وانە', tabMalzama: 'مەلزەمە', tabAiExplain: 'شیکردنەوە بە AI', tabFlashcards: 'فلاش کارت', tabQuizzes: 'بەشی هەڵبژاردن', tabAskAi: 'پرسیارکردن لە AI',
            langReqErr: 'تکایە زمانی بابەتەکە هەڵبژێرە!',
            htmlPublished: 'فایلی HTML بە سەرکەوتوویی بڵاوکرایەوە! ✅',
            branchScientific: 'بەشی زانستی',
            branchLiterary: 'بەشی وێژەیی',
            pinSubDo: 'پینکردنی وانە بۆ سەرەوە',
            pinSubDone: 'لابردنی پین لەسەر وانە',
            pinSubOn: 'وانە پین کرا و چووە سەرەوە! 📌',
            pinSubOff: 'پین لەسەر وانەکە لابرا.',
            addSubPlaceholder: 'ناوی وانەی نوێ بنووسە...',
            addSubBtn: 'زیادکردنی وانە',
            restoreDefaultSubs: 'گەڕاندنەوەی وانە سەرەکییەکان',
            subAddedMsg: 'وانە بە سەرکەوتوویی زیادکرا ✅',
            subRemovedMsg: 'وانەکە سڕایەوە.',
            subsRestoredMsg: 'هەموو وانە سەرەکییەکان گەڕێندرانەوە ✅',
            noSubjectsYet: 'هێشتا هیچ وانەیەک زیاد نەکراوە.'
        },
        ar: {
            myGrades: 'صفوفي', teacherPanel: 'لوحة المعلم',
            gradeWord: 'الصف', univTitle: 'الجامعات والمعاهد', stageWord: 'المرحلة',
            titleSuffix: 'المواد، المعلمون، الملازم والذكاء الاصطناعي',
            subSchool: 'اختر المادة لعرض المعلمين، الملازم، الشرح التفاعلي، البطاقات، الاختبارات والدردشة الذكية',
            subUniv1: 'اختر الجامعة أو المعهد أولاً، ثم القسم والمرحلة الدراسية',
            subUniv2: 'اختر قسمك من قائمة أقسام هذه الجامعة',
            subUniv3: 'اختر مرحلتك الدراسية لعرض موادها',
            subjectsHeading: 'مواد هذا الصف',
            subjectsSubtitle: 'اضغط على أي مادة لفتح أقسام التعلم الستة',
            chooseSection: 'اختر قسماً لفتح صفحته المخصصة:',
            backSubjects: 'العودة للمواد', backSections: 'العودة لأقسام المادة',
            pinHint: 'ثبّت المعلمين المفضلين (📌) ليظهروا دائماً في المقدمة.',
            backTeachers: 'العودة لقائمة المعلمين',
            malzamaDesc: 'الملازم، ملفات PDF، العروض التقديمية والصور لهذه المادة',
            aiExplainDesc: 'شروحات HTML التفاعلية والشرح بالذكاء الاصطناعي',
            uploadHtml: 'رفع ملف HTML', publishHtml: 'نشر ملف HTML',
            aiExplainTitle: 'شرح أي موضوع بالذكاء الاصطناعي', explainBtn: 'اشرح الآن',
            genAiBtn: 'إنشاء بالذكاء الاصطناعي', shuffleBtn: 'خلط', allCardsBtn: 'كل البطاقات', singleCardBtn: 'بطاقة واحدة', resetBtn: 'إعادة ضبط',
            createFcBtn: 'إنشاء بطاقات', aiFcTitle: 'توليد بطاقات استذكار بالذكاء الاصطناعي للتدريب',
            quizAiBtn: 'اختبار بالذكاء الاصطناعي', restartQuizBtn: 'إعادة الاختبار', aiQuizTitle: 'إنشاء أسئلة اختيار من متعدد بالذكاء الاصطناعي',
            clearBtn: 'مسح', sendBtn: 'إرسال', fullscreenBtn: 'ملء الشاشة', downloadBtn: 'تحميل',
            apiProfileLink: 'مفتاح API والنموذج (الملف الشخصي)',
            allTeachers: 'جميع المعلمين', teacherCount: 'معلم', openBtn: 'فتح',
            pinDo: 'تثبيت', pinDone: 'مثبّت',
            pinNotifyOn: 'تم تثبيت المعلم في المقدمة! 📌', pinNotifyOff: 'تم إلغاء تثبيت المعلم.',
            noTeachers: 'لم يتم العثور على معلمين لهذه المادة بهذه اللغة',
            noTeachersHint: 'يتم عزل المعلمين والمحتوى لكل لغة بشكل مستقل.',
            videosWord: 'فيديو', malzamasWord: 'ملزمة', quizzesWord: 'سؤال', flashcardsWord: 'بطاقة',
            watchVideo: 'مشاهدة', viewDoc: 'عرض', openHtml: 'فتح الشرح التفاعلي', editBtn: 'تعديل',
            noVideos: 'لا توجد فيديوهات.', noMalzamas: 'لا توجد ملازم.', noHtmls: 'لا توجد ملفات HTML.', noFlashcards: 'لا توجد بطاقات.', noQuizzes: 'لا توجد أسئلة.',
            noMalzamasSection: 'لا توجد ملازم لهذه المادة بهذه اللغة حالياً.',
            noHtmlSection: 'لا توجد ملفات HTML لهذه المادة بهذه اللغة بعد. يمكنك الشرح مباشرة بالذكاء الاصطناعي!',
            noFcSection: 'لا توجد بطاقات استذكار لهذه المادة بهذه اللغة حالياً.',
            noQuizSection: 'لا توجد أسئلة اختبار لهذه المادة بهذه اللغة حالياً.',
            explainAiAction: 'الشرح بالذكاء الاصطناعي هنا', askAiAction: 'اسأل الذكاء الاصطناعي',
            genFcAction: 'إنشاء بطاقات بالذكاء الاصطناعي', genQuizAction: 'إنشاء أسئلة بالذكاء الاصطناعي',
            waitMsg: 'يرجى الانتظار...', generateBtn: 'توليد',
            roleAdmin: 'مدير', roleTeacher: 'معلم', roleGuest: 'ضيف', roleStudent: 'طالب',
            fcProgressEmpty: 'لا توجد بطاقات لهذه المادة',
            fcFrontLabel: 'السؤال / الوجه الأمامي', fcBackLabel: 'الإجابة / الوجه الخلفي',
            fcHintLabel: 'إظهار التلميح (Hint)', fcFlipPrompt: 'اضغط للقلب',
            fcFlipBack: 'اضغط للعودة للوجه الأمامي', fcKnownBadge: 'تم الحفظ',
            fcPrev: 'السابق', fcFlip: 'قلب البطاقة', fcKnow: 'حفظت هذه', fcKnownDone: 'محفوظة ✓', fcNext: 'التالي',
            fcOpen3D: 'فتح في البطاقة ثلاثية الأبعاد',
            quizEmptySummary: 'لا توجد أسئلة لهذه المادة',
            quizCorrectLabel: 'صحيح', quizWrongLabel: 'خطأ', quizTotalLabel: 'إجمالي الأسئلة',
            quizFinalBtn: 'النتيجة النهائية', quizNextBtn: 'التالي', quizPrevBtn: 'السابق',
            quizCorrectMsg: 'إجابتك صحيحة!', quizWrongMsg: 'إجابة خاطئة!',
            quizReviewBtn: 'مراجعة الأسئلة', quizRestartBtn: 'إعادة المحاولة',
            quizLevelLabel: 'مستواك',
            quizLvlEx: 'ممتاز', quizLvlExDesc: 'أداء رائع! لقد أتقنت هذا الموضوع بشكل ممتاز.',
            quizLvlGood: 'جيد جداً', quizLvlGoodDesc: 'مستواك جيد! بمراجعة بسيطة ستصل للامتياز.',
            quizLvlMid: 'متوسط', quizLvlMidDesc: 'مستواك متوسط. يُنصح بمراجعة الموضوع أكثر.',
            quizLvlWeak: 'ضعيف', quizLvlWeakDesc: 'تحتاج إلى مراجعة الدرس وإعادة الاختبار.',
            aiTutorPrefix: 'المعلم الذكي AI', modelLabel: 'النموذج',
            tabTeachers: 'معلمو المادة', tabMalzama: 'الملازم', tabAiExplain: 'الشرح بالذكاء الاصطناعي', tabFlashcards: 'البطاقات', tabQuizzes: 'الاختبارات', tabAskAi: 'اسأل AI',
            langReqErr: 'يرجى اختيار لغة المادة!',
            htmlPublished: 'تم نشر ملف HTML بنجاح! ✅',
            branchScientific: 'الفرع العلمي',
            branchLiterary: 'الفرع الأدبي',
            pinSubDo: 'تثبيت المادة في المقدمة',
            pinSubDone: 'إلغاء تثبيت المادة',
            pinSubOn: 'تم تثبيت المادة في المقدمة! 📌',
            pinSubOff: 'تم إلغاء تثبيت المادة.',
            addSubPlaceholder: 'اكتب اسم المادة الجديدة...',
            addSubBtn: 'إضافة مادة',
            restoreDefaultSubs: 'استعادة المواد الأساسية',
            subAddedMsg: 'تمت إضافة المادة بنجاح ✅',
            subRemovedMsg: 'تم حذف المادة.',
            subsRestoredMsg: 'تمت استعادة جميع المواد الأساسية ✅',
            noSubjectsYet: 'لم يتم إضافة أي مواد بعد.'
        },
        en: {
            myGrades: 'My Grades', teacherPanel: 'Teacher Panel',
            gradeWord: 'Grade', univTitle: 'Universities & Institutes', stageWord: 'Stage',
            titleSuffix: 'Subjects, Teachers, Notes & AI',
            subSchool: 'Choose your subject to access teachers, study notes, AI lessons, flashcards, quizzes, and AI tutor',
            subUniv1: 'First select your university or institute, then choose department and stage',
            subUniv2: 'Select your department from this university',
            subUniv3: 'Choose your academic stage to view its subjects',
            subjectsHeading: 'Subjects in this Grade',
            subjectsSubtitle: 'Click any subject to open its 6 learning workspaces',
            chooseSection: 'Choose a section to open its workspace:',
            backSubjects: 'Back to Subjects', backSections: 'Back to Sections',
            pinHint: 'Pin your favorite teachers (📌) to keep them at the top.',
            backTeachers: 'Back to Teachers',
            malzamaDesc: 'Study notes, PDFs, presentations, and images for this subject',
            aiExplainDesc: 'Interactive HTML lessons and live AI explanations',
            uploadHtml: 'Upload HTML Lesson', publishHtml: 'Publish HTML File',
            aiExplainTitle: 'Explain Any Topic with AI', explainBtn: 'Explain',
            genAiBtn: 'Generate with AI', shuffleBtn: 'Shuffle', allCardsBtn: 'All Cards', singleCardBtn: 'Single Card', resetBtn: 'Reset',
            createFcBtn: 'Create Flashcards', aiFcTitle: 'Generate Practice Flashcards with AI',
            quizAiBtn: 'Quiz with AI', restartQuizBtn: 'Restart Quiz', aiQuizTitle: 'Generate Multiple-Choice Questions with AI',
            clearBtn: 'Clear', sendBtn: 'Send', fullscreenBtn: 'Fullscreen', downloadBtn: 'Download',
            apiProfileLink: 'API Key & Model (Profile)',
            allTeachers: 'All Teachers', teacherCount: 'Teachers', openBtn: 'Open',
            pinDo: 'Pin', pinDone: 'Pinned',
            pinNotifyOn: 'Teacher pinned to top! 📌', pinNotifyOff: 'Teacher unpinned.',
            noTeachers: 'No teachers found for this subject in English',
            noTeachersHint: 'Teachers and study materials are strictly separated by language.',
            videosWord: 'Videos', malzamasWord: 'Notes', quizzesWord: 'Questions', flashcardsWord: 'Flashcards',
            watchVideo: 'Watch', viewDoc: 'View', openHtml: 'Open Interactive Lesson', editBtn: 'Edit',
            noVideos: 'No videos.', noMalzamas: 'No study notes.', noHtmls: 'No HTML lessons.', noFlashcards: 'No flashcards.', noQuizzes: 'No quizzes.',
            noMalzamasSection: 'No study notes available for this subject in English yet.',
            noHtmlSection: 'No HTML interactive lessons in English yet. You can explain this topic directly with AI!',
            noFcSection: 'No flashcards available for this subject in English yet.',
            noQuizSection: 'No quiz questions available for this subject in English yet.',
            explainAiAction: 'Explain with AI Here', askAiAction: 'Ask AI Tutor',
            genFcAction: 'Generate Flashcards with AI', genQuizAction: 'Generate Questions with AI',
            waitMsg: 'Please wait...', generateBtn: 'Generate',
            roleAdmin: 'Admin', roleTeacher: 'Teacher', roleGuest: 'Guest', roleStudent: 'Student',
            fcProgressEmpty: 'No flashcards for this subject',
            fcFrontLabel: 'Question / Front', fcBackLabel: 'Answer / Back',
            fcHintLabel: 'Show Hint', fcFlipPrompt: 'Click to flip',
            fcFlipBack: 'Click to flip back', fcKnownBadge: 'Mastered',
            fcPrev: 'Previous', fcFlip: 'Flip Card', fcKnow: 'I Know This', fcKnownDone: 'Mastered ✓', fcNext: 'Next',
            fcOpen3D: 'Open in 3D Card View',
            quizEmptySummary: 'No questions for this subject',
            quizCorrectLabel: 'Correct', quizWrongLabel: 'Wrong', quizTotalLabel: 'Total Questions',
            quizFinalBtn: 'Finish & Results', quizNextBtn: 'Next', quizPrevBtn: 'Previous',
            quizCorrectMsg: 'Correct Answer!', quizWrongMsg: 'Incorrect Answer!',
            quizReviewBtn: 'Review Answers', quizRestartBtn: 'Restart Quiz',
            quizLevelLabel: 'Your Score Level',
            quizLvlEx: 'Excellent', quizLvlExDesc: 'Outstanding work! You have mastered this topic.',
            quizLvlGood: 'Good', quizLvlGoodDesc: 'Good job! A quick review will take you to excellent.',
            quizLvlMid: 'Average', quizLvlMidDesc: 'Fair performance. Review the lessons to improve.',
            quizLvlWeak: 'Needs Work', quizLvlWeakDesc: 'Keep studying and retake the quiz to boost your score.',
            aiTutorPrefix: 'AI Tutor', modelLabel: 'Model',
            tabTeachers: 'Teachers', tabMalzama: 'Study Notes', tabAiExplain: 'AI Explain', tabFlashcards: 'Flashcards', tabQuizzes: 'Quizzes', tabAskAi: 'Ask AI',
            langReqErr: 'Please select a language!',
            htmlPublished: 'HTML lesson published successfully! ✅',
            branchScientific: 'Scientific Branch',
            branchLiterary: 'Literary Branch',
            pinSubDo: 'Pin subject to top',
            pinSubDone: 'Unpin subject',
            pinSubOn: 'Subject pinned to top! 📌',
            pinSubOff: 'Subject unpinned.',
            addSubPlaceholder: 'Enter new subject name...',
            addSubBtn: 'Add Subject',
            restoreDefaultSubs: 'Restore Default Subjects',
            subAddedMsg: 'Subject added successfully ✅',
            subRemovedMsg: 'Subject removed.',
            subsRestoredMsg: 'Default subjects restored ✅',
            noSubjectsYet: 'No subjects added yet.'
        },
        syr: {
            myGrades: 'ܣܕܪ̈ܝ', teacherPanel: 'ܠܘܚܐ ܕܡܠܦܢܐ',
            gradeWord: 'ܣܕܪܐ', univTitle: 'ܒܝܬ ܨܘܒܐ ܘܡܕܪ̈ܫܬܐ', stageWord: 'ܫܟܒܬܐ',
            titleSuffix: 'ܡܠܘ̈ܐܐ، ܡܠܦܢ̈ܐ، ܡܙܡܘ̈ܪܐ ܘAI',
            subSchool: 'ܓܒܝ ܡܠܘܐܟ ܕܬܚܙܐ ܡܠܦܢ̈ܐ، ܡܙܡܘ̈ܪܐ، ܦܫܩܐ ܕAI، ܦܬܩ̈ܐ، ܒܘܚܢ̈ܐ ܘܫܐܠܬܐ ܡܢ AI',
            subUniv1: 'ܩܕܡܝܬ ܓܒܝ ܒܝܬ ܨܘܒܐ ܐܘ ܡܕܪܫܬܐ، ܟܢ ܦܣܘܩܐ ܘܫܟܒܬܐ',
            subUniv2: 'ܓܒܝ ܦܣܘܩܟ ܡܢ ܡܟܬܒܢܘܬܐ ܕܗܢܐ ܒܝܬ ܨܘܒܐ',
            subUniv3: 'ܓܒܝ ܫܟܒܬܟ ܕܬܚܙܐ ܡܠܘ̈ܐܐ ܕܝܠܗ',
            subjectsHeading: 'ܡܠܘ̈ܐܐ ܕܗܢܐ ܣܕܪܐ',
            subjectsSubtitle: 'ܢܩܘܫ ܥܠ ܟܠ ܡܠܘܐܐ ܕܢܬܦܬܚܘܢ ٦ ܦܣܘܩ̈ܐ ܕܝܘܠܦܢܐ',
            chooseSection: 'ܓܒܝ ܦܣܘܩܐ ܕܢܬܦܬܚ ܕܦܐ ܕܝܠܗ:',
            backSubjects: 'ܕܥܘܪ ܠܡܠܘ̈ܐܐ', backSections: 'ܕܥܘܪ ܠܦܣܘܩ̈ܐ',
            pinHint: 'ܣܝܡ ܡܠܦܢ̈ܐ ܪܚܝܡ̈ܐ (📌) ܕܗܘܘܢ ܒܪܝܫܐ.',
            backTeachers: 'ܕܥܘܪ ܠܡܠܦܢ̈ܐ',
            malzamaDesc: 'ܡܙܡܘ̈ܪܐ، PDF، ܡܚܘܝܢܘ̈ܬܐ ܘܨܘܪ̈ܬܐ ܕܗܢܐ ܡܠܘܐܐ',
            aiExplainDesc: 'ܦܫܩ̈ܐ ܕHTML ܘܦܫܩܐ ܒAI',
            uploadHtml: 'ܐܣܩ ܦܝܠܐ ܕHTML', publishHtml: 'ܦܪܘܣ ܦܝܠܐ ܕHTML',
            aiExplainTitle: 'ܦܫܩ ܟܠ ܡܠܘܐܐ ܒAI', explainBtn: 'ܦܫܩ',
            genAiBtn: 'ܥܒܕ ܒAI', shuffleBtn: 'ܚܒܘܛ', allCardsBtn: 'ܟܠ ܦܬܩ̈ܐ', singleCardBtn: 'ܦܬܩܐ ܚܕܢܝܐ', resetBtn: 'ܪܝܩܢܘܬܐ',
            createFcBtn: 'ܒܪܝܬܐ ܕܦܬܩ̈ܐ', aiFcTitle: 'ܥܒܕ ܦܬܩ̈ܐ ܕܝܘܠܦܢܐ ܒAI',
            quizAiBtn: 'ܫܘܐܠ̈ܐ ܒAI', restartQuizBtn: 'ܫܪܝ ܡܢ ܕܪܝܫ', aiQuizTitle: 'ܒܪܝܬܐ ܕܫܘܐܠ̈ܐ ܒAI',
            clearBtn: 'ܕܟܝ', sendBtn: 'ܫܕܪ', fullscreenBtn: 'ܡܠܝܐ ܕܫܫܬܐ', downloadBtn: 'ܢܚܬ',
            apiProfileLink: 'ܩܠܝܕܐ ܕAPI ܘܡܘܕܝܠ',
            allTeachers: 'ܟܠ ܡܠܦܢ̈ܐ', teacherCount: 'ܡܠܦܢ̈ܐ', openBtn: 'ܦܬܚ',
            pinDo: 'ܣܝܡ 📌', pinDone: 'ܣܝܡܐ',
            pinNotifyOn: 'ܡܠܦܢܐ ܐܬܬܣܝܡ ܒܪܝܫܐ! 📌', pinNotifyOff: 'ܐܫܬܩܠ ܣܝܡܐ ܡܢ ܡܠܦܢܐ.',
            noTeachers: 'ܠܝܬ ܡܠܦܢ̈ܐ ܠܗܢܐ ܡܠܘܐܐ ܒܠܫܢܐ ܣܘܪܝܝܐ',
            noTeachersHint: 'ܡܠܦܢ̈ܐ ܘܡܠܘ̈ܐܐ ܕܟܠ ܠܫܢܐ ܦܪ̈ܝܫܐ ܐܢܘܢ ܒܠܫܢܗܘܢ.',
            videosWord: 'ܦܝܕܝܘ̈ܗܬ', malzamasWord: 'ܡܙܡܘ̈ܪܐ', quizzesWord: 'ܫܘܐܠ̈ܐ', flashcardsWord: 'ܦܬܩ̈ܐ',
            watchVideo: 'ܚܙܝ', viewDoc: 'ܚܙܝ', openHtml: 'ܦܬܚ ܦܫܩܐ ܕHTML', editBtn: 'ܫܚܠܦ',
            noVideos: 'ܠܝܬ ܦܝܕܝܘ̈ܗܬ.', noMalzamas: 'ܠܝܬ ܡܙܡܘ̈ܪܐ.', noHtmls: 'ܠܝܬ ܦܝܠ̈ܐ ܕHTML.', noFlashcards: 'ܠܝܬ ܦܬܩ̈ܐ.', noQuizzes: 'ܠܝܬ ܫܘܐܠ̈ܐ.',
            noMalzamasSection: 'ܠܝܬ ܡܙܡܘ̈ܪܐ ܠܗܢܐ ܡܠܘܐܐ ܒܠܫܢܐ ܣܘܪܝܝܐ.',
            noHtmlSection: 'ܠܝܬ ܦܝܠ̈ܐ ܕHTML ܒܠܫܢܐ ܣܘܪܝܝܐ. ܡܨܝܬ ܕܬܦܫܩ ܒAI!',
            noFcSection: 'ܠܝܬ ܦܬܩ̈ܐ ܠܗܢܐ ܡܠܘܐܐ ܒܠܫܢܐ ܣܘܪܝܝܐ.',
            noQuizSection: 'ܠܝܬ ܫܘܐܠ̈ܐ ܠܗܢܐ ܡܠܘܐܐ ܒܠܫܢܐ ܣܘܪܝܝܐ.',
            explainAiAction: 'ܦܫܩ ܒAI ܗܪܟܐ', askAiAction: 'ܫܐܠ ܠAI',
            genFcAction: 'ܥܒܕ ܦܬܩ̈ܐ ܒAI', genQuizAction: 'ܥܒܕ ܫܘܐܠ̈ܐ ܒAI',
            waitMsg: 'ܣܟܝ...', generateBtn: 'ܥܒܕ',
            roleAdmin: 'ܡܕܒܪܢܐ', roleTeacher: 'ܡܠܦܢܐ', roleGuest: 'ܐܪܚܐ', roleStudent: 'ܝܠܘܦܐ',
            fcProgressEmpty: 'ܠܝܬ ܦܬܩ̈ܐ ܠܗܢܐ ܡܠܘܐܐ',
            fcFrontLabel: 'ܫܘܐܠܐ / ܐܦܐ ܩܕܡܝܐ', fcBackLabel: 'ܦܘܢܝܐ / ܐܦܐ ܒܬܪܝܐ',
            fcHintLabel: 'ܚܘܝ ܪܡܙܐ (Hint)', fcFlipPrompt: 'ܢܩܘܫ ܠܗܦܟܐ',
            fcFlipBack: 'ܢܩܘܫ ܠܕܥܪܐ', fcKnownBadge: 'ܝܕܝܥܐ',
            fcPrev: 'ܩܕܡܝܐ', fcFlip: 'ܗܦܟ ܦܬܩܐ', fcKnow: 'ܝܕܥܬ ܗܢܐ', fcKnownDone: 'ܝܕܝܥܐ ✓', fcNext: 'ܐܚܪܢܐ',
            fcOpen3D: 'ܦܬܚ ܒܦܬܩܐ 3D',
            quizEmptySummary: 'ܠܝܬ ܫܘܐܠ̈ܐ ܠܗܢܐ ܡܠܘܐܐ',
            quizCorrectLabel: 'ܬܪܝܨܐ', quizWrongLabel: 'ܛܥܝܐ', quizTotalLabel: 'ܡܢܝܢܐ ܕܫܘܐܠ̈ܐ',
            quizFinalBtn: 'ܦܠܛܐ ܐܚܪܝܐ', quizNextBtn: 'ܐܚܪܢܐ', quizPrevBtn: 'ܩܕܡܝܐ',
            quizCorrectMsg: 'ܦܘܢܝܟ ܬܪܝܨܐ ܝܠܗ!', quizWrongMsg: 'ܦܘܢܝܐ ܛܥܝܐ ܝܠܗ!',
            quizReviewBtn: 'ܬܢܝܐ ܕܫܘܐܠ̈ܐ', quizRestartBtn: 'ܫܪܝ ܡܢ ܕܪܝܫ',
            quizLevelLabel: 'ܕܪܓܟ',
            quizLvlEx: 'ܡܝܬܪܐ', quizLvlExDesc: 'ܥܒܕܟ ܣܓܝ ܛܒܐ ܝܠܗ! ܐܬܒܝܢܬ ܒܗܢܐ ܡܠܘܐܐ.',
            quizLvlGood: 'ܛܒܐ', quizLvlGoodDesc: 'ܕܪܓܟ ܛܒܐ ܝܠܗ! ܒܬܢܝܐ ܙܥܘܪܐ ܬܡܛܐ ܠܡܝܬܪܘܬܐ.',
            quizLvlMid: 'ܡܨܥܝܐ', quizLvlMidDesc: 'ܕܪܓܟ ܡܨܥܝܐ ܝܠܗ. ܒܥܐ ܬܢܝܐ ܝܬܝܪܐ.',
            quizLvlWeak: 'ܡܚܝܠܐ', quizLvlWeakDesc: 'ܕܪܓܟ ܡܚܝܠܐ ܝܠܗ. ܩܪܝ ܗܪܓܐ ܘܥܒܕ ܒܘܚܢܐ ܡܢ ܕܪܝܫ.',
            aiTutorPrefix: 'ܡܠܦܢܐ ܕAI', modelLabel: 'ܡܘܕܝܠ',
            tabTeachers: 'ܡܠܦܢ̈ܐ ܕܡܠܘܐܐ', tabMalzama: 'ܡܙܡܘ̈ܪܐ', tabAiExplain: 'ܦܫܩܐ ܒAI', tabFlashcards: 'ܦܬܩ̈ܐ', tabQuizzes: 'ܒܘܚܢ̈ܐ', tabAskAi: 'ܫܐܠ ܠAI',
            langReqErr: 'ܒܒܥܘ ܓܒܝ ܠܫܢܐ ܕܡܠܘܐܐ!',
            htmlPublished: 'ܦܝܠܐ ܕHTML ܐܬܦܪܣ ܒܟܫܝܪܘܬܐ! ✅',
            branchScientific: 'ܦܣܘܩܐ ܕܝܘܠܦܢܐ',
            branchLiterary: 'ܦܣܘܩܐ ܕܣܦܪܝܘܬܐ',
            pinSubDo: 'ܣܝܡ ܡܠܘܐܐ ܒܪܝܫܐ',
            pinSubDone: 'ܫܩܘܠ ܣܝܡܐ ܡܢ ܡܠܘܐܐ',
            pinSubOn: 'ܡܠܘܐܐ ܐܬܬܣܝܡ ܒܪܝܫܐ! 📌',
            pinSubOff: 'ܐܫܬܩܠ ܣܝܡܐ ܡܢ ܡܠܘܐܐ.',
            addSubPlaceholder: 'ܟܬܘܒ ܫܡܐ ܕܡܠܘܐܐ ܚܕܬܐ...',
            addSubBtn: 'ܐܘܣܦ ܡܠܘܐܐ',
            restoreDefaultSubs: 'ܐܗܦܟ ܡܠܘ̈ܐܐ ܫܪ̈ܫܝܐ',
            subAddedMsg: 'ܡܠܘܐܐ ܐܬܬܘܣܦ ܒܟܫܝܪܘܬܐ ✅',
            subRemovedMsg: 'ܡܠܘܐܐ ܐܬܠܚܝ.',
            subsRestoredMsg: 'ܟܠ ܡܠܘ̈ܐܐ ܫܪ̈ܫܝܐ ܐܬܗܦܟܘ ✅',
            noSubjectsYet: 'ܠܝܬ ܡܠܘ̈ܐܐ ܥܕܟܝܠ.'
        }
    };

    function gt(key) {
        const lang = (window.normalizeLangCode ? window.normalizeLangCode(currentLanguage, 'ku_ba') : currentLanguage) || 'ku_ba';
        const d = G_UI[lang] || G_UI.ku_ba;
        if (d[key] !== undefined) return d[key];
        return G_UI.ku_ba[key] !== undefined ? G_UI.ku_ba[key] : key;
    }

    function getLangLabelSafe(code) {
        const norm = window.normalizeLangCode ? window.normalizeLangCode(code, 'ku_ba') : (code || 'ku_ba');
        if (window.getLanguageLabelText) return window.getLanguageLabelText(norm, currentLanguage);
        return dataStore.getLanguageLabel(norm);
    }

    function getLocalizedSubjectObjName(subObj) {
        if (!subObj) return '';
        if (typeof dataStore.getLocalizedSubjectName === 'function' && subObj.id) {
            return dataStore.getLocalizedSubjectName(subObj.id, currentLanguage, subObj.name);
        }
        return subObj.name || '';
    }

    function getLocalizedGradeTitle() {
        if (typeof dataStore.getLocalizedGradeName === 'function') {
            return dataStore.getLocalizedGradeName(pola, currentLanguage);
        }
        return String(pola) === 'univ' ? gt('univTitle') : `${gt('gradeWord')} ${pola}`;
    }

    function getSectionMeta(tabName) {
        const icons = {
            teachers: { title: gt('tabTeachers'), icon: 'fa-chalkboard-teacher', color: '#2563eb' },
            malzama: { title: gt('tabMalzama'), icon: 'fa-file-alt', color: '#059669' },
            'ai-explain': { title: gt('tabAiExplain'), icon: 'fa-code', color: '#0284c7' },
            flashcards: { title: gt('tabFlashcards'), icon: 'fa-clone', color: '#6366f1' },
            quizzes: { title: gt('tabQuizzes'), icon: 'fa-check-double', color: '#7c3aed' },
            'ask-ai': { title: gt('tabAskAi'), icon: 'fa-robot', color: '#e11d48' }
        };
        return icons[tabName] || icons.teachers;
    }

    // DOM References
    const gradeBannerBox = document.getElementById('grade-banner-box');
    const gradeTitleEl = document.getElementById('grade-title');
    const gradeSubtitleEl = document.getElementById('grade-subtitle');
    const gradeIconEl = document.getElementById('grade-icon');
    const gradeIconBubbleEl = document.getElementById('grade-icon-bubble');
    const roleLabelEl = document.getElementById('current-user-role-label');
    const teacherPanelLink = document.getElementById('teacher-panel-link');
    const themeToggleBtn = document.getElementById('theme-toggle-btn');
    const langPills = document.querySelectorAll('#grade-lang-pills .lang-pill');

    const subjectsView = document.getElementById('subjects-view');
    const subjectsViewHeading = document.getElementById('subjects-view-heading');
    const subjectsViewSubtitle = document.getElementById('subjects-view-subtitle');
    const univInstSelectorWrap = document.getElementById('univ-inst-selector-wrap');
    const univInstCategoryPills = document.querySelectorAll('#univ-inst-category-pills .lang-pill');
    const univInstSearchInput = document.getElementById('univ-inst-search');
    const univInstitutionsGrid = document.getElementById('univ-institutions-grid');
    const univGlobalDeptMatchesWrap = document.getElementById('univ-global-dept-matches-wrap');
    const univGlobalDeptMatchesGrid = document.getElementById('univ-global-dept-matches-grid');
    const univDeptSelectorWrap = document.getElementById('univ-dept-selector-wrap');
    const btnBackToUniversities = document.getElementById('btn-back-to-universities');
    const univDeptCountBadge = document.getElementById('univ-dept-count-badge');
    const univDeptSearchInput = document.getElementById('univ-dept-search');
    const univDepartmentsGrid = document.getElementById('univ-departments-grid');
    const univDeptContextBar = document.getElementById('univ-dept-context-bar');
    const univActiveDeptIconBox = document.getElementById('univ-active-dept-icon-box');
    const univActiveDeptIcon = document.getElementById('univ-active-dept-icon');
    const univActiveDeptTitle = document.getElementById('univ-active-dept-title');
    const univActiveDeptMeta = document.getElementById('univ-active-dept-meta');
    const btnBackToStages = document.getElementById('btn-back-to-stages');
    const btnChangeUnivDept = document.getElementById('btn-change-univ-dept');
    const btnChangeUnivRoot = document.getElementById('btn-change-univ-root');
    const univStagePills = document.getElementById('univ-stage-pills');
    const univStagesGridWrap = document.getElementById('univ-stages-grid-wrap');
    const adminStageCountBar = document.getElementById('admin-stage-count-bar');
    const adminStageCountButtons = document.getElementById('admin-stage-count-buttons');
    const univStagesGrid = document.getElementById('univ-stages-grid');
    const gradeBranchSwitcher = document.getElementById('grade-branch-switcher');
    const gradeBranchBtns = document.querySelectorAll('#grade-branch-switcher .grade-branch-btn');
    const branchScientificLabel = document.getElementById('branch-scientific-label');
    const branchLiteraryLabel = document.getElementById('branch-literary-label');
    const branchScientificCount = document.getElementById('branch-scientific-count');
    const branchLiteraryCount = document.getElementById('branch-literary-count');
    const stageAddSubjectForm = document.getElementById('stage-add-subject-form');
    const stageAddSubjectInput = document.getElementById('stage-add-subject-input');
    const stageAddSubjectBtnLabel = document.getElementById('stage-add-subject-btn-label');
    const btnRestoreDefaultSubjects = document.getElementById('btn-restore-default-subjects');
    const restoreDefaultSubjectsLabel = document.getElementById('restore-default-subjects-label');
    const subjectsGrid = document.getElementById('grade-subjects-grid');
    const workspaceView = document.getElementById('subject-workspace-view');
    const btnBackToSubjects = document.getElementById('btn-back-to-subjects');
    const activeSubjectIconBox = document.getElementById('active-subject-icon-box');
    const activeSubjectIcon = document.getElementById('active-subject-icon');
    const activeSubjectTitle = document.getElementById('active-subject-title');
    const activeSubjectSub = document.getElementById('active-subject-sub');

    const sectionPageView = document.getElementById('subject-section-page-view');
    const btnBackToSectionMenu = document.getElementById('btn-back-to-section-menu');
    const sectionPageIconBox = document.getElementById('section-page-icon-box');
    const sectionPageIcon = document.getElementById('section-page-icon');
    const sectionPageTitle = document.getElementById('section-page-title');
    const sectionPageSubtitle = document.getElementById('section-page-subtitle');

    const tabBtns = document.querySelectorAll('#subject-tabs-bar .subject-tab-btn');
    const countTeachersEl = document.getElementById('count-teachers');
    const countMalzamaEl = document.getElementById('count-malzama');
    const countAiExplainEl = document.getElementById('count-ai-explain');
    const countFlashcardsEl = document.getElementById('count-flashcards');
    const countQuizzesEl = document.getElementById('count-quizzes');

    const panelTeachers = document.getElementById('panel-teachers');
    const panelMalzama = document.getElementById('panel-malzama');
    const panelAiExplain = document.getElementById('panel-ai-explain');
    const panelFlashcards = document.getElementById('panel-flashcards');
    const panelQuizzes = document.getElementById('panel-quizzes');
    const panelAskAi = document.getElementById('panel-ask-ai');

    const teachersListView = document.getElementById('teachers-list-view');
    const teachersListContainer = document.getElementById('grade-teachers-list');
    const toggleAllLangsBtn = document.getElementById('toggle-all-langs-teachers-btn');
    const teacherDetailView = document.getElementById('teacher-detail-view');
    const detailTeacherAvatar = document.getElementById('detail-teacher-avatar');
    const detailTeacherName = document.getElementById('detail-teacher-name');
    const detailTeacherBio = document.getElementById('detail-teacher-bio');
    const detailTeacherPinBtn = document.getElementById('detail-teacher-pin-btn');
    const closeTeacherDetailBtn = document.getElementById('close-teacher-detail-btn');
    const teacherDetailSections = document.getElementById('teacher-detail-sections');

    const malzamaTeacherFilterEl = document.getElementById('malzama-teacher-filter');
    const malzamaContainer = document.getElementById('malzama-container');

    const aiExplainContainer = document.getElementById('ai-explain-container');
    const aiExplainGenToggleBtn = document.getElementById('ai-explain-gen-toggle-btn');
    const aiExplainGenBox = document.getElementById('ai-explain-gen-box');
    const aiExplainGenForm = document.getElementById('ai-explain-gen-form');
    const aiExplainTopicInput = document.getElementById('ai-explain-topic-input');
    const aiExplainGenBtn = document.getElementById('ai-explain-gen-btn');
    const aiExplainLiveResult = document.getElementById('ai-explain-live-result');
    const cfHtmlUploadDetails = document.getElementById('cf-html-upload-details');
    const cfHtmlUploadForm = document.getElementById('cf-html-upload-form');

    const flashcardProgressText = document.getElementById('flashcard-progress-text');
    const flashcardProgressFill = document.getElementById('flashcard-progress-fill');
    const flashcardTeacherFilterEl = document.getElementById('flashcard-teacher-filter');
    const fcStudentAiToggleBtn = document.getElementById('fc-student-ai-toggle-btn');
    const fcStudentAiBox = document.getElementById('fc-student-ai-box');
    const fcStudentAiForm = document.getElementById('fc-student-ai-form');
    const fcStudentAiTopic = document.getElementById('fc-student-ai-topic');
    const fcStudentAiCount = document.getElementById('fc-student-ai-count');
    const fcStudentAiGenBtn = document.getElementById('fc-student-ai-gen-btn');
    const flashcardShuffleBtn = document.getElementById('flashcard-shuffle-btn');
    const flashcardViewToggleBtn = document.getElementById('flashcard-view-toggle-btn');
    const flashcardResetBtn = document.getElementById('flashcard-reset-btn');
    const flashcardStudioLink = document.getElementById('flashcard-studio-link');
    const flashcardStageWrap = document.getElementById('flashcard-stage-wrap');
    const flashcardGridView = document.getElementById('flashcard-grid-view');

    const quizScoreSummary = document.getElementById('quiz-score-summary');
    const quizProgressFill = document.getElementById('quiz-progress-fill');
    const quizStudentAiToggleBtn = document.getElementById('quiz-student-ai-toggle-btn');
    const quizStudentAiBox = document.getElementById('quiz-student-ai-box');
    const quizStudentAiForm = document.getElementById('quiz-student-ai-form');
    const quizStudentAiTopic = document.getElementById('quiz-student-ai-topic');
    const quizStudentAiCount = document.getElementById('quiz-student-ai-count');
    const quizStudentAiGenBtn = document.getElementById('quiz-student-ai-gen-btn');
    const resetQuizzesBtn = document.getElementById('reset-quizzes-btn');
    const quizzesContainer = document.getElementById('quizzes-container');

    const askAiContextLabel = document.getElementById('ask-ai-context-label');
    const askAiStarterChips = document.getElementById('ask-ai-starter-chips');
    const askAiMessagesEl = document.getElementById('ask-ai-messages');
    const askAiForm = document.getElementById('ask-ai-form');
    const askAiInput = document.getElementById('ask-ai-input');
    const askAiSendBtn = document.getElementById('ask-ai-send-btn');
    const askAiClearBtn = document.getElementById('ask-ai-clear-btn');

    // Modals
    const videoModal = document.getElementById('video-modal');
    const closePlayerBtn = document.getElementById('close-player-btn');
    const youtubeIframe = document.getElementById('youtube-iframe');
    const modalVideoTitle = document.getElementById('modal-video-title');
    const modalVideoChapter = document.getElementById('modal-video-chapter');

    const docModal = document.getElementById('doc-viewer-modal');
    const closeDocBtn = document.getElementById('close-doc-btn');
    const docViewport = document.getElementById('doc-viewer-viewport');
    const docModalTitle = document.getElementById('doc-modal-title');
    const docModalBadge = document.getElementById('doc-modal-format-badge');
    const docModalDownload = document.getElementById('doc-modal-download-btn');
    const docModalFullscreenBtn = document.getElementById('doc-modal-fullscreen-btn');
    const docModalGdriveSave = document.getElementById('doc-modal-gdrive-save-btn');
    const docModalTeacher = document.getElementById('doc-modal-teacher-info');
    const docModalSize = document.getElementById('doc-modal-size-info');

    // ==========================================
    // HELPERS
    // ==========================================
    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function notifyUser(msg, type) {
        if (window.CloudflareLessons && typeof window.CloudflareLessons.showToast === 'function') {
            window.CloudflareLessons.showToast(msg, type || 'info');
        }
    }

    function getActiveAiConfig() {
        const apiKey = typeof window.getUserApiKey === 'function'
            ? window.getUserApiKey()
            : (localStorage.getItem('user_gemini_api_key') || localStorage.getItem('custom_gemini_api_key') || '').trim();
        const model = typeof window.getUserGeminiModel === 'function'
            ? window.getUserGeminiModel()
            : (localStorage.getItem('custom_gemini_model') || 'gemini-4-hydrogen');
        const modelLabel = typeof window.getGeminiModelDisplayName === 'function'
            ? window.getGeminiModelDisplayName(model)
            : model;
        const headers = { 'Content-Type': 'application/json', 'x-gemini-model': model };
        if (apiKey) headers['x-custom-key'] = apiKey;
        return { apiKey, model, modelLabel, headers };
    }

    function isUnivMode() {
        return String(pola) === 'univ';
    }

    function isTrackGrade() {
        return !isUnivMode() && ['10', '11', '12'].includes(String(pola));
    }

    function getActiveBranchParam() {
        if (!isTrackGrade()) return '';
        return (currentBranch === 'literary') ? 'literary' : 'scientific';
    }

    function getSubjectPinScopeKey() {
        if (isUnivMode()) {
            return `univ:${getActiveDeptParam() || ''}:${getActiveStageParam() || ''}`;
        }
        return `${String(pola)}:${getActiveBranchParam()}`;
    }

    function getCurrentDeptObj() {
        if (!isUnivMode() || !currentDeptId) return null;
        if (typeof dataStore.getUniversityDepartmentById === 'function') {
            return dataStore.getUniversityDepartmentById(currentDeptId);
        }
        return (window.UNIVERSITY_DEPARTMENTS || []).find(d => d.id === currentDeptId) || null;
    }

    function getCurrentUniObj() {
        if (!isUnivMode()) return null;
        const dept = getCurrentDeptObj();
        const uid = currentUniId || (dept && dept.universityId) || '';
        if (!uid) return null;
        return typeof dataStore.getUniversityById === 'function' ? dataStore.getUniversityById(uid) : null;
    }

    function getActiveDeptParam() {
        if (!isUnivMode() || !currentDeptId) return null;
        const dept = getCurrentDeptObj();
        return dept ? dept.id : currentDeptId;
    }

    function getActiveStageParam() {
        return (isUnivMode() && currentStage && currentStage !== 'all') ? currentStage : null;
    }

    function getGradeContextLabel() {
        if (isUnivMode()) {
            const dept = getCurrentDeptObj();
            const uni = getCurrentUniObj();
            if (dept) {
                const st = getActiveStageParam();
                const prefix = dept.universityName || (uni ? uni.nameKu : '');
                const base = prefix ? `${prefix} • ${dept.deptName || dept.nameKu}` : dept.nameKu;
                return st ? `${base} • ${gt('stageWord')} ${st}` : base;
            }
            if (uni) return uni.nameKu;
        }
        const baseGrade = getLocalizedGradeTitle();
        if (isTrackGrade()) {
            const branchLabel = getActiveBranchParam() === 'literary' ? gt('branchLiterary') : gt('branchScientific');
            return `${baseGrade} • ${branchLabel}`;
        }
        return baseGrade;
    }

    function getAiSubjectKey() {
        return `${currentSelectedSubject || 'sub'}__${currentDeptId || 'nodept'}__${currentStage || 'all'}__${currentLanguage || 'ku_ba'}`;
    }

    function formatAiError(msg) {
        const clean = String(msg || '');
        if (/key|401|403|api_key|quota|exceeded/i.test(clean)) {
            return 'کلیلێ Gemini API نەهاتیە دیتن یان دروست نینە. تکایە د بەشێ (پڕۆفایلی من ← ڕێکخستنێن Gemini) دا کلیلێ خۆ بنڤیسە.';
        }
        return `کێشەیەک چێبوو د پەیوەندیکرنێ دا ل گەل AI: ${clean || 'دووبارە هەول بدە.'}`;
    }

    function canManageOrDownload() {
        if (window.CloudflareLessons && typeof window.CloudflareLessons.canManageOrDownload === 'function') {
            return Boolean(window.CloudflareLessons.canManageOrDownload());
        }
        return Boolean(dataStore && dataStore.isCurrentUserSuperAdmin());
    }

    function isContentAdminMode() {
        if (localStorage.getItem('parwarda_admin_unlocked') === 'true') return true;
        if (dataStore && typeof dataStore.isCurrentUserSuperAdmin === 'function' && dataStore.isCurrentUserSuperAdmin()) return true;
        if (window.CloudflareLessons && typeof window.CloudflareLessons.isAdminUser === 'function' && window.CloudflareLessons.isAdminUser()) return true;
        return false;
    }

    function canEditContentItem(item) {
        if (!item) return false;
        if (isContentAdminMode()) return true;
        const ownerIds = new Set();
        const curTeacher = dataStore && typeof dataStore.getCurrentTeacher === 'function' ? dataStore.getCurrentTeacher() : null;
        if (curTeacher) {
            if (curTeacher.id) ownerIds.add(String(curTeacher.id));
            if (curTeacher.cfUserId) ownerIds.add(String(curTeacher.cfUserId));
        }
        const cfUser = (window.CloudflareLessons && typeof window.CloudflareLessons.getCurrentUser === 'function')
            ? window.CloudflareLessons.getCurrentUser()
            : null;
        if (cfUser && cfUser.id !== undefined && cfUser.id !== null) {
            ownerIds.add(String(cfUser.id));
            if (dataStore && typeof dataStore.getAllTeachers === 'function') {
                const allTeachers = dataStore.getAllTeachers() || [];
                allTeachers.forEach(t => {
                    if (
                        (t.cfUserId && String(t.cfUserId) === String(cfUser.id)) ||
                        (t.username && cfUser.username && String(t.username) === String(cfUser.username))
                    ) {
                        if (t.id) ownerIds.add(String(t.id));
                    }
                });
            }
        }
        if (item.teacherId && ownerIds.has(String(item.teacherId))) return true;
        if (item.user_id && ownerIds.has(String(item.user_id))) return true;
        return false;
    }

    function getFallbackAvatar() {
        return 'data:image/svg+xml;utf8,' + encodeURIComponent(
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="#2563eb"/><circle cx="50" cy="38" r="16" fill="#ffffff"/><path d="M22 86c0-16 12-26 28-26s28 10 28 26" fill="#ffffff"/></svg>'
        );
    }

    function isHtmlLesson(item) {
        if (!item) return false;
        const ft = String(item.fileType || '').toLowerCase().trim();
        if (ft === 'html' || ft === 'htm') return true;
        const fn = String(item.fileName || '').toLowerCase();
        const fu = String(item.fileUrl || '').toLowerCase().split('?')[0];
        if (fn.endsWith('.html') || fn.endsWith('.htm') || fu.endsWith('.html') || fu.endsWith('.htm')) return true;
        if (item.htmlContent && String(item.htmlContent).trim().length > 0) return true;
        return false;
    }

    function itemMatchesCurrentScope(item) {
        if (!item) return false;
        if (isUnivMode()) {
            if (String(item.grade) !== 'univ') return false;
            if (currentDeptId) {
                return dataStore.matchesDepartmentAndStage(item, currentDeptId, getActiveStageParam());
            }
            return true;
        }
        const gradeMatch = !item.grade || String(item.grade) === 'all' || String(item.grade) === String(pola);
        if (!gradeMatch) return false;
        if (isTrackGrade() && typeof dataStore.matchesBranch === 'function') {
            if (!dataStore.matchesBranch(item, getActiveBranchParam(), pola)) return false;
        }
        return true;
    }

    function lessonMatchesGradeAndSubject(item, subjectId) {
        if (isUnivMode()) {
            if (String(item.grade) !== 'univ') return false;
            if (currentDeptId && !dataStore.matchesDepartmentAndStage(item, currentDeptId, getActiveStageParam())) {
                return false;
            }
        } else {
            const gradeMatch = !item.grade || String(item.grade) === 'all' || String(item.grade) === String(pola);
            if (!gradeMatch) return false;
            if (isTrackGrade() && typeof dataStore.matchesBranch === 'function') {
                if (!dataStore.matchesBranch(item, getActiveBranchParam(), pola)) return false;
            }
        }

        if (!subjectId) return true;
        const activeDept = getActiveDeptParam();
        if (item.subject && String(item.subject).trim()) {
            return dataStore.matchesSubject(item.subject, subjectId, activeDept);
        }
        // Check title/description/fileName keywords for untagged Cloudflare uploads
        const subObj = dataStore.getSubjectById(subjectId, activeDept, getActiveStageParam());
        if (!subObj) return true;
        const hay = `${item.title || ''} ${item.description || ''} ${item.content || ''} ${item.fileName || ''}`.toLowerCase();
        if ((subObj.keywords || []).some(kw => hay.includes(kw.toLowerCase()))) return true;
        return false;
    }

    function getSubjectTeachers() {
        if (!currentSelectedSubject) return [];
        const activeDept = getActiveDeptParam();
        const activeStage = getActiveStageParam();
        return dataStore.getTeachersForGrade(pola, currentLanguage, currentSelectedSubject, activeDept, activeStage);
    }

    function getSubjectMalzamas() {
        if (!currentSelectedSubject) return { nonHtml: [], htmlItems: [] };
        const pinnedIds = dataStore.getPinnedTeacherIds();
        const activeDept = getActiveDeptParam();
        const activeStage = getActiveStageParam();
        const normActive = window.normalizeLangCode ? window.normalizeLangCode(currentLanguage, 'ku_ba') : (currentLanguage || 'ku_ba');

        // 1. Local / Firestore EducationalData items (strictly filtered by active language)
        const localAll = dataStore.getAllMalzamas(true, null, false, normActive)
            .filter(m => itemMatchesCurrentScope(m) && dataStore.matchesSubject(m.subject, currentSelectedSubject, activeDept))
            .map(m => ({
                ...m,
                lang: window.normalizeLangCode ? window.normalizeLangCode(m.lang || m.dialect, 'ku_ba') : (m.lang || 'ku_ba'),
                source: 'local'
            }));

        // 2. Cloudflare Server items (strictly filtered by active language)
        const cfAll = (window.CloudflareLessons ? window.CloudflareLessons.getCachedLessons() : [])
            .filter(item => {
                const isStudyFile = Boolean(item.fileUrl || item.htmlContent || (item.fileType && item.fileType !== 'post'));
                if (!isStudyFile) return false;
                const itemLang = window.normalizeLangCode ? window.normalizeLangCode(item.lang || item.dialect || (item.raw && (item.raw.lang || item.raw.dialect)), 'ku_ba') : 'ku_ba';
                if (itemLang !== normActive) return false;
                if (lessonMatchesGradeAndSubject(item, currentSelectedSubject)) return true;
                if (isHtmlLesson(item) && (!item.subject || !String(item.subject).trim())) {
                    if (isUnivMode()) {
                        return String(item.grade) === 'univ' && (!activeDept || dataStore.matchesDepartmentAndStage(item, activeDept, activeStage));
                    }
                    if (!item.grade || String(item.grade) === String(pola) || String(item.grade) === 'all') {
                        if (isTrackGrade() && typeof dataStore.matchesBranch === 'function' && !dataStore.matchesBranch(item, getActiveBranchParam(), pola)) {
                            return false;
                        }
                        return true;
                    }
                }
                return false;
            })
            .map(item => {
                const normItemLang = window.normalizeLangCode ? window.normalizeLangCode(item.lang || item.dialect || (item.raw && (item.raw.lang || item.raw.dialect)), 'ku_ba') : 'ku_ba';
                return {
                    id: item.id,
                    teacherId: item.user_id || '',
                    teacherName: item.author_name || item.teacherName || gt('roleTeacher'),
                    grade: item.grade || pola,
                    departmentId: item.departmentId || '',
                    stage: item.stage || '',
                    subject: item.subject || '',
                    chapter: item.chapter || '',
                    lang: normItemLang,
                    dialect: window.langToDialect ? window.langToDialect(normItemLang) : (item.dialect || ''),
                    title: item.title,
                    fileType: isHtmlLesson(item) ? 'html' : (item.fileType || 'pdf'),
                    fileUrl: item.fileUrl || '',
                    fileName: item.fileName || '',
                    fileSize: item.fileSize || '',
                    htmlContent: item.htmlContent || (item.raw && item.raw.htmlContent) || '',
                    description: item.description || item.content || '',
                    views: item.views || 0,
                    source: 'cloudflare'
                };
            });

        const combined = [...localAll, ...cfAll].sort((a, b) => {
            const aPin = pinnedIds.includes(String(a.teacherId));
            const bPin = pinnedIds.includes(String(b.teacherId));
            if (aPin && !bPin) return -1;
            if (!aPin && bPin) return 1;
            return (b.views || 0) - (a.views || 0);
        });

        const htmlItems = combined.filter(isHtmlLesson);
        const nonHtml = combined.filter(item => !isHtmlLesson(item));
        return { nonHtml, htmlItems };
    }

    function getSubjectQuizzes() {
        if (!currentSelectedSubject) return [];
        const pinnedIds = dataStore.getPinnedTeacherIds();
        const activeDept = getActiveDeptParam();
        const all = dataStore.getAllQuizzes(true, null, false, currentLanguage)
            .filter(q => itemMatchesCurrentScope(q) && dataStore.matchesSubject(q.subject, currentSelectedSubject, activeDept));
        const sortedTeacherQuizzes = all.sort((a, b) => {
            const aPin = pinnedIds.includes(String(a.teacherId));
            const bPin = pinnedIds.includes(String(b.teacherId));
            if (aPin && !bPin) return -1;
            if (!aPin && bPin) return 1;
            return (b.createdAt || 0) - (a.createdAt || 0);
        });
        const aiList = aiPracticeQuizzes[getAiSubjectKey()] || [];
        return [...aiList, ...sortedTeacherQuizzes];
    }

    function getSubjectFlashcards() {
        if (!currentSelectedSubject || typeof dataStore.getAllFlashcards !== 'function') return [];
        const pinnedIds = dataStore.getPinnedTeacherIds();
        const activeDept = getActiveDeptParam();
        const all = dataStore.getAllFlashcards(true, null, false, currentLanguage)
            .filter(fc => itemMatchesCurrentScope(fc) && dataStore.matchesSubject(fc.subject, currentSelectedSubject, activeDept));
        const sortedTeacherCards = all.sort((a, b) => {
            const aPin = pinnedIds.includes(String(a.teacherId));
            const bPin = pinnedIds.includes(String(b.teacherId));
            if (aPin && !bPin) return -1;
            if (!aPin && bPin) return 1;
            return (b.createdAt || 0) - (a.createdAt || 0);
        });
        const aiList = aiPracticeFlashcards[getAiSubjectKey()] || [];
        const combined = [...aiList, ...sortedTeacherCards];
        if (Array.isArray(flashcardShuffledIds) && flashcardShuffledIds.length > 0) {
            const orderMap = new Map(flashcardShuffledIds.map((id, i) => [id, i]));
            return [...combined].sort((a, b) => (orderMap.get(a.id) ?? 999999) - (orderMap.get(b.id) ?? 999999));
        }
        return combined;
    }

    // ==========================================
    // INITIAL HEADER, THEME & AUTH SYNC
    // ==========================================
    function applyStaticGradeTranslations() {
        const setSpan = (sel, txt) => {
            const el = document.querySelector(sel);
            if (el) el.textContent = txt;
        };
        setSpan('a[href="index.html"].nav-chip-btn span', gt('myGrades'));
        setSpan('#teacher-panel-link span', gt('teacherPanel'));
        setSpan('#btn-back-to-subjects span', gt('backSubjects'));
        setSpan('[data-translate-key="choose_section_prompt"]', gt('chooseSection'));
        setSpan('#btn-back-to-section-menu span', gt('backSections'));
        setSpan('[data-translate-key="pin_teacher_hint"]', gt('pinHint'));
        setSpan('#close-teacher-detail-btn span', gt('backTeachers'));
        setSpan('[data-translate-key="malzama_sub_desc"]', gt('malzamaDesc'));
        setSpan('[data-translate-key="ai_explain_sub_desc"]', gt('aiExplainDesc'));
        setSpan('[data-translate-key="upload_html_btn"]', gt('uploadHtml'));
        setSpan('#cf-html-submit-btn', gt('publishHtml'));
        setSpan('[data-translate-key="ai_explain_box_title"]', gt('aiExplainTitle'));
        setSpan('#ai-explain-gen-toggle-btn span', gt('tabAiExplain'));
        setSpan('#ai-explain-gen-btn span', gt('explainBtn'));
        setSpan('#fc-student-ai-toggle-btn span', gt('genAiBtn'));
        setSpan('#flashcard-shuffle-btn span', gt('shuffleBtn'));
        setSpan('#flashcard-reset-btn span', gt('resetBtn'));
        setSpan('#flashcard-studio-link span', gt('createFcBtn'));
        setSpan('[data-translate-key="ai_fc_box_title"]', gt('aiFcTitle'));
        setSpan('#quiz-student-ai-toggle-btn span', gt('quizAiBtn'));
        setSpan('#reset-quizzes-btn span', gt('restartQuizBtn'));
        setSpan('[data-translate-key="ai_quiz_box_title"]', gt('aiQuizTitle'));
        setSpan('#ask-ai-clear-btn span', gt('clearBtn'));
        setSpan('#ask-ai-send-btn span', gt('sendBtn'));
        setSpan('#doc-modal-fullscreen-btn span', gt('fullscreenBtn'));
        setSpan('#doc-modal-download-btn span', gt('downloadBtn'));
        document.querySelectorAll('[data-translate-key="api_key_profile_link"]').forEach(el => {
            el.textContent = gt('apiProfileLink');
        });
        setSpan('[data-tab="teachers"] .subject-tab-btn-main span:last-child', gt('tabTeachers'));
        setSpan('[data-tab="malzama"] .subject-tab-btn-main span:last-child', gt('tabMalzama'));
        setSpan('[data-tab="ai-explain"] .subject-tab-btn-main span:last-child', gt('tabAiExplain'));
        setSpan('[data-tab="flashcards"] .subject-tab-btn-main span:last-child', gt('tabFlashcards'));
        setSpan('[data-tab="quizzes"] .subject-tab-btn-main span:last-child', gt('tabQuizzes'));
        setSpan('[data-tab="ask-ai"] .subject-tab-btn-main span:last-child', gt('tabAskAi'));
        const htmlLangSel = document.getElementById('cf-html-lang');
        if (htmlLangSel && typeof window.renderLanguageSelectOptions === 'function') {
            const prev = htmlLangSel.value;
            htmlLangSel.innerHTML = window.renderLanguageSelectOptions(prev, true);
            if (prev) htmlLangSel.value = prev;
        }
    }

    function syncGradeBannerHeader() {
        const deptObj = getCurrentDeptObj();
        const uniObj = getCurrentUniObj();
        const contextLabel = getGradeContextLabel();
        document.title = `${contextLabel} | ${gt('titleSuffix')}`;
        if (gradeTitleEl) gradeTitleEl.textContent = contextLabel;
        if (gradeSubtitleEl) {
            if (isUnivMode() && !deptObj && !uniObj) {
                gradeSubtitleEl.textContent = gt('subUniv1');
            } else if (isUnivMode() && uniObj && !deptObj) {
                gradeSubtitleEl.textContent = gt('subUniv2');
            } else if (isUnivMode() && deptObj && !getActiveStageParam()) {
                gradeSubtitleEl.textContent = gt('subUniv3');
            } else {
                gradeSubtitleEl.textContent = gt('subSchool');
            }
        }
        const iconName = (deptObj && deptObj.icon) || (uniObj && (uniObj.isPolytechnic ? 'fa-cogs' : 'fa-university')) || currentGradeConfig.icon || 'fa-school';
        const colorHex = (deptObj && deptObj.color) || (uniObj && uniObj.color) || currentGradeConfig.color || '#2563eb';
        if (gradeIconEl) gradeIconEl.className = `fas ${iconName}`;
        if (gradeIconBubbleEl) {
            gradeIconBubbleEl.style.color = colorHex;
            gradeIconBubbleEl.style.background = `${colorHex}18`;
        }
        applyStaticGradeTranslations();
    }
    syncGradeBannerHeader();

    const savedTheme = localStorage.getItem('userTheme') || localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    if (themeToggleBtn) {
        const icon = themeToggleBtn.querySelector('i');
        if (icon) icon.className = savedTheme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
        themeToggleBtn.addEventListener('click', () => {
            const current = document.documentElement.getAttribute('data-theme');
            const nextTheme = current === 'dark' ? 'light' : 'dark';
            document.documentElement.setAttribute('data-theme', nextTheme);
            localStorage.setItem('userTheme', nextTheme);
            localStorage.setItem('theme', nextTheme);
            const ic = themeToggleBtn.querySelector('i');
            if (ic) ic.className = nextTheme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
            if (window.CloudflareLessons) {
                window.CloudflareLessons.saveUserSettingsToServer({ theme: nextTheme });
            }
        });
    }

    function syncGradeAuthUI() {
        const cfUser = window.CloudflareLessons ? window.CloudflareLessons.getCurrentUser() : null;
        let profile = null;
        let stored = null;
        try {
            profile = JSON.parse(localStorage.getItem('app_user_profile') || 'null');
            stored = JSON.parse(localStorage.getItem('app_logged_in_user') || 'null');
        } catch (e) {}

        const userRole = (cfUser && cfUser.role) || (profile && profile.role) || dataStore.getUserRole();
        const displayName = (cfUser && cfUser.full_name) || (profile && profile.name) || (stored && stored.displayName) || '';
        const isAdm = dataStore.isCurrentUserSuperAdmin() || userRole === 'admin';
        const roleText = isAdm ? gt('roleAdmin') : (userRole === 'teacher' ? gt('roleTeacher') : (userRole === 'guest' ? gt('roleGuest') : gt('roleStudent')));

        if (roleLabelEl) {
            roleLabelEl.textContent = displayName ? `${displayName} (${roleText})` : roleText;
        }
        const canManage = canManageOrDownload();
        if (teacherPanelLink) teacherPanelLink.style.display = canManage ? 'inline-flex' : 'none';
        if (cfHtmlUploadDetails) cfHtmlUploadDetails.style.display = canManage ? 'block' : 'none';
    }
    syncGradeAuthUI();

    // ==========================================
    // VIEW 1: 5-STEP UNIVERSITY FLOW & SUBJECTS GRID
    // ==========================================
    function renderDeptCardMarkup(dept, includeUniName = false) {
        const stageCount = dataStore.getDepartmentStageCount(dept.id);
        const subCount = dataStore.getSubjectsForDepartmentStage(dept.id, '1', true).length;
        const badgeText = dept.collegeName || dept.categoryKu || (dept.isPolytechnic ? 'پۆلیتەکنیک' : 'زانکۆ');
        return `
            <button type="button" class="univ-dept-card" data-dept-id="${escapeHtml(dept.id)}" data-uni-id="${escapeHtml(dept.universityId || '')}">
                <div style="display:flex; align-items:flex-start; gap:12px;">
                    <div class="subject-icon-circle" style="width:46px; height:46px; margin:0; font-size:1.15rem; background:${escapeHtml(dept.color || '#2563eb')}; flex-shrink:0;">
                        <i class="fas ${escapeHtml(dept.icon || 'fa-university')}"></i>
                    </div>
                    <div style="min-width:0; flex:1;">
                        <h3 style="margin:0 0 4px; font-size:0.97rem; font-weight:800; color:var(--primary-text); line-height:1.4;">${escapeHtml(dept.deptName || dept.nameKu)}</h3>
                        ${includeUniName && dept.universityName ? `<div style="font-size:0.76rem; color:var(--blue-accent); font-weight:700; margin-bottom:4px;">${escapeHtml(dept.universityName)}</div>` : ''}
                        <span style="display:inline-block; font-size:0.73rem; padding:2px 8px; border-radius:7px; background:var(--surface-alt); color:var(--secondary-text); font-weight:600;">
                            ${escapeHtml(badgeText)}${dept.code ? ` • #${escapeHtml(dept.code)}` : ''}
                        </span>
                    </div>
                </div>
                <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding-top:8px; border-top:1px solid var(--border-color); font-size:0.78rem; color:var(--secondary-text);">
                    <span>${stageCount} مەرحەلە • ${subCount} بابەت</span>
                    <span style="color:var(--blue-accent); font-weight:700;">ڤەکرن <i class="fas fa-chevron-left"></i></span>
                </div>
            </button>
        `;
    }

    function renderUniversityInstitutionsGrid() {
        if (!univInstitutionsGrid) return;
        const allUnis = typeof dataStore.getUniversities === 'function'
            ? dataStore.getUniversities(univInstCategoryFilter)
            : [];
        const q = String(univInstSearchQuery || '').trim().toLowerCase();
        const filteredUnis = !q
            ? allUnis
            : allUnis.filter(u =>
                String(u.nameKu || '').toLowerCase().includes(q) ||
                String(u.city || '').toLowerCase().includes(q) ||
                String(u.id || '').toLowerCase().includes(q)
            );

        if (filteredUnis.length === 0) {
            univInstitutionsGrid.innerHTML = `
                <div style="grid-column:1 / -1; text-align:center; padding:24px 16px; border:1px dashed var(--border-color); border-radius:14px; color:var(--secondary-text);">
                    <p style="margin:0;">چ زانکۆ ب ڤی ناڤی نەهاتنە دیتن.</p>
                </div>
            `;
        } else {
            univInstitutionsGrid.innerHTML = filteredUnis.map(uni => {
                const deptCount = typeof dataStore.getDepartmentsByUniversity === 'function'
                    ? dataStore.getDepartmentsByUniversity(uni.id).length
                    : (uni.deptCount || 0);
                return `
                    <button type="button" class="univ-dept-card univ-inst-card" data-uni-id="${escapeHtml(uni.id)}">
                        <div style="display:flex; align-items:flex-start; gap:12px;">
                            <div class="subject-icon-circle" style="width:48px; height:48px; margin:0; font-size:1.2rem; background:${escapeHtml(uni.color || '#2563eb')}; flex-shrink:0;">
                                <i class="fas ${uni.isPolytechnic ? 'fa-cogs' : 'fa-university'}"></i>
                            </div>
                            <div style="min-width:0; flex:1;">
                                <h3 style="margin:0 0 4px; font-size:1rem; font-weight:800; color:var(--primary-text); line-height:1.4;">${escapeHtml(uni.nameKu)}</h3>
                                <span style="display:inline-block; font-size:0.74rem; padding:2px 8px; border-radius:7px; background:var(--surface-alt); color:var(--secondary-text); font-weight:600;">
                                    ${uni.isPolytechnic ? 'زانکۆیا پۆلیتەکنیک / پەیمانگە' : 'زانکۆیا گشتی'}${uni.city ? ` • ${escapeHtml(uni.city)}` : ''}
                                </span>
                            </div>
                        </div>
                        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding-top:8px; border-top:1px solid var(--border-color); font-size:0.78rem; color:var(--secondary-text);">
                            <span>${deptCount} بەش و کۆلێژ</span>
                            <span style="color:var(--blue-accent); font-weight:700;">بینینا بەشان <i class="fas fa-chevron-left"></i></span>
                        </div>
                    </button>
                `;
            }).join('');

            univInstitutionsGrid.querySelectorAll('.univ-inst-card').forEach(card => {
                card.addEventListener('click', () => {
                    const uid = card.getAttribute('data-uni-id');
                    selectUniversityInstitution(uid, true);
                });
            });
        }

        if (univGlobalDeptMatchesWrap && univGlobalDeptMatchesGrid) {
            if (q.length >= 2) {
                const allDepts = dataStore.getUniversityDepartments('all');
                const matchedDepts = allDepts.filter(d =>
                    String(d.nameKu || '').toLowerCase().includes(q) ||
                    String(d.deptName || '').toLowerCase().includes(q) ||
                    String(d.collegeName || '').toLowerCase().includes(q) ||
                    String(d.code || '').includes(q)
                ).slice(0, 48);

                if (matchedDepts.length > 0) {
                    univGlobalDeptMatchesWrap.style.display = 'block';
                    univGlobalDeptMatchesGrid.innerHTML = matchedDepts.map(d => renderDeptCardMarkup(d, true)).join('');
                    univGlobalDeptMatchesGrid.querySelectorAll('.univ-dept-card').forEach(card => {
                        card.addEventListener('click', () => {
                            selectUniversityDepartment(card.getAttribute('data-dept-id'), card.getAttribute('data-uni-id'), true);
                        });
                    });
                } else {
                    univGlobalDeptMatchesWrap.style.display = 'none';
                }
            } else {
                univGlobalDeptMatchesWrap.style.display = 'none';
            }
        }
    }

    function renderUniversityDepartmentsGrid() {
        if (!univDepartmentsGrid) return;
        const baseList = typeof dataStore.getDepartmentsByUniversity === 'function'
            ? dataStore.getDepartmentsByUniversity(currentUniId)
            : (window.UNIVERSITY_DEPARTMENTS || []);
        const q = String(univSearchQuery || '').trim().toLowerCase();
        const filtered = !q
            ? baseList
            : baseList.filter(d =>
                String(d.nameKu || '').toLowerCase().includes(q) ||
                String(d.deptName || '').toLowerCase().includes(q) ||
                String(d.collegeName || '').toLowerCase().includes(q) ||
                String(d.code || '').includes(q)
            );

        if (univDeptCountBadge) {
            univDeptCountBadge.textContent = `${filtered.length} بەش ل ڤێ زانکۆیێ`;
        }

        if (filtered.length === 0) {
            univDepartmentsGrid.innerHTML = `
                <div style="grid-column:1 / -1; text-align:center; padding:30px 16px; border:1px dashed var(--border-color); border-radius:14px; color:var(--secondary-text);">
                    <i class="fas fa-search" style="font-size:1.8rem; opacity:0.5; margin-bottom:8px;"></i>
                    <p style="margin:0;">چ بەش ب ڤی ناڤی نەهاتنە دیتن.</p>
                </div>
            `;
            return;
        }

        univDepartmentsGrid.innerHTML = filtered.map(dept => renderDeptCardMarkup(dept, false)).join('');
        univDepartmentsGrid.querySelectorAll('.univ-dept-card').forEach(card => {
            card.addEventListener('click', () => {
                const did = card.getAttribute('data-dept-id');
                const uid = card.getAttribute('data-uni-id');
                selectUniversityDepartment(did, uid, true);
            });
        });
    }

    function renderDepartmentStagesGrid() {
        const deptObj = getCurrentDeptObj();
        if (!deptObj || !univStagesGrid) return;
        const stageCount = dataStore.getDepartmentStageCount(deptObj.id);
        const isAdmin = dataStore.isCurrentUserSuperAdmin();

        if (adminStageCountBar && adminStageCountButtons) {
            if (isAdmin) {
                adminStageCountBar.style.display = 'flex';
                let btnsHtml = `
                    <button type="button" class="admin-stage-num-btn" id="admin-stage-dec-btn" title="کێمکرنا مەرحەلەکی">−</button>
                `;
                for (let n = 1; n <= 6; n++) {
                    btnsHtml += `<button type="button" class="admin-stage-num-btn ${n === stageCount ? 'active' : ''}" data-stage-count="${n}">${n}</button>`;
                }
                btnsHtml += `<button type="button" class="admin-stage-num-btn" id="admin-stage-inc-btn" title="زێدەکرنا مەرحەلەکی">+</button>`;
                adminStageCountButtons.innerHTML = btnsHtml;

                const applyCount = (nextN) => {
                    const updated = dataStore.setDepartmentStageCount(deptObj.id, nextN);
                    if (updated) {
                        if (currentStage && Number(currentStage) > updated) currentStage = '';
                        renderUniversityContextBar();
                        renderDepartmentStagesGrid();
                        notifyUser(`ژمارەیا مەرحەلان بۆ (${updated}) هاتە گۆهۆڕین ✅`, 'success');
                    }
                };
                adminStageCountButtons.querySelectorAll('[data-stage-count]').forEach(b => {
                    b.addEventListener('click', () => applyCount(Number(b.getAttribute('data-stage-count'))));
                });
                const decBtn = document.getElementById('admin-stage-dec-btn');
                const incBtn = document.getElementById('admin-stage-inc-btn');
                if (decBtn) decBtn.addEventListener('click', () => applyCount(Math.max(1, stageCount - 1)));
                if (incBtn) incBtn.addEventListener('click', () => applyCount(Math.min(6, stageCount + 1)));
            } else {
                adminStageCountBar.style.display = 'none';
            }
        }

        const stageCards = [];
        for (let i = 1; i <= stageCount; i++) {
            const subs = dataStore.getSubjectsForDepartmentStage(deptObj.id, String(i), true);
            stageCards.push(`
                <button type="button" class="univ-stage-card" data-stage-num="${i}">
                    <div style="display:flex; align-items:center; justify-content:space-between; gap:10px;">
                        <div class="subject-icon-circle" style="width:44px; height:44px; margin:0; font-size:1.15rem; background:${escapeHtml(deptObj.color || '#2563eb')};">
                            <span style="font-weight:900;">${i}</span>
                        </div>
                        <span style="font-size:0.76rem; padding:3px 9px; border-radius:8px; background:var(--surface-alt); color:var(--secondary-text); font-weight:700;">
                            ${subs.length} بابەت
                        </span>
                    </div>
                    <div>
                        <h3 style="margin:0 0 3px; font-size:1.06rem; font-weight:800; color:var(--primary-text);">مەرحەلا ${i}</h3>
                        <span style="font-size:0.78rem; color:var(--blue-accent); font-weight:700;">ڤەکرنا بابەتان <i class="fas fa-chevron-left"></i></span>
                    </div>
                </button>
            `);
        }
        univStagesGrid.innerHTML = stageCards.join('');
        univStagesGrid.querySelectorAll('.univ-stage-card').forEach(card => {
            card.addEventListener('click', () => {
                userInteractedUniv = true;
                currentStage = card.getAttribute('data-stage-num') || '1';
                persistActiveUnivSelection();
                showSubjectsView(true);
            });
        });
    }

    function renderUniversityContextBar() {
        const deptObj = getCurrentDeptObj();
        if (!univDeptContextBar) return;
        if (!isUnivMode() || !deptObj) {
            univDeptContextBar.style.display = 'none';
            return;
        }
        const stageCount = dataStore.getDepartmentStageCount(deptObj.id);
        univDeptContextBar.style.display = 'flex';
        if (univActiveDeptTitle) univActiveDeptTitle.textContent = deptObj.deptName || deptObj.nameKu;
        if (univActiveDeptMeta) {
            const parts = [];
            if (deptObj.universityName) parts.push(deptObj.universityName);
            if (deptObj.collegeName) parts.push(deptObj.collegeName);
            parts.push(`${stageCount} مەرحەلە`);
            univActiveDeptMeta.textContent = parts.join(' • ');
        }
        if (univActiveDeptIcon) univActiveDeptIcon.className = `fas ${deptObj.icon || 'fa-university'}`;
        if (univActiveDeptIconBox) univActiveDeptIconBox.style.background = deptObj.color || '#2563eb';
        if (btnBackToStages) btnBackToStages.style.display = getActiveStageParam() ? 'inline-flex' : 'none';

        if (univStagePills) {
            const activeSt = getActiveStageParam() || '';
            if (!activeSt) {
                univStagePills.innerHTML = '';
            } else {
                const pills = [];
                for (let i = 1; i <= stageCount; i++) {
                    pills.push(`
                        <button type="button" class="univ-stage-pill ${activeSt === String(i) ? 'active' : ''}" data-stage-id="${i}">
                            مەرحەلا ${i}
                        </button>
                    `);
                }
                univStagePills.innerHTML = pills.join('');
                univStagePills.querySelectorAll('.univ-stage-pill').forEach(pill => {
                    pill.addEventListener('click', () => {
                        userInteractedUniv = true;
                        currentStage = pill.getAttribute('data-stage-id') || '1';
                        persistActiveUnivSelection();
                        showSubjectsView(true);
                    });
                });
            }
        }
    }

    function selectUniversityInstitution(uniId, pushHistory = true) {
        if (pushHistory) userInteractedUniv = true;
        currentUniId = uniId || '';
        currentDeptId = '';
        currentStage = '';
        currentSelectedSubject = null;
        currentActiveTab = null;
        selectedDetailTeacher = null;
        univSearchQuery = '';
        if (univDeptSearchInput) univDeptSearchInput.value = '';
        if (pushHistory) persistActiveUnivSelection();
        syncGradeBannerHeader();
        showSubjectsView(pushHistory);
    }

    function selectUniversityDepartment(deptId, uniId = '', pushHistory = true) {
        if (pushHistory) userInteractedUniv = true;
        const resolved = typeof dataStore.getUniversityDepartmentById === 'function'
            ? dataStore.getUniversityDepartmentById(deptId)
            : null;
        currentDeptId = resolved ? resolved.id : (deptId || '');
        currentUniId = uniId || (resolved && resolved.universityId) || currentUniId || '';
        currentStage = '';
        currentSelectedSubject = null;
        currentActiveTab = null;
        selectedDetailTeacher = null;
        if (pushHistory) persistActiveUnivSelection();
        syncGradeBannerHeader();
        showSubjectsView(pushHistory);
    }

    univInstCategoryPills.forEach(pill => {
        pill.addEventListener('click', () => {
            univInstCategoryFilter = pill.getAttribute('data-cat') || 'all';
            univInstCategoryPills.forEach(p => p.classList.toggle('active', p === pill));
            renderUniversityInstitutionsGrid();
        });
    });

    if (univInstSearchInput) {
        univInstSearchInput.addEventListener('input', () => {
            univInstSearchQuery = univInstSearchInput.value || '';
            renderUniversityInstitutionsGrid();
        });
    }

    if (univDeptSearchInput) {
        univDeptSearchInput.addEventListener('input', () => {
            univSearchQuery = univDeptSearchInput.value || '';
            renderUniversityDepartmentsGrid();
        });
    }

    if (btnBackToUniversities) {
        btnBackToUniversities.addEventListener('click', () => {
            selectUniversityInstitution('', true);
        });
    }

    if (btnBackToStages) {
        btnBackToStages.addEventListener('click', () => {
            userInteractedUniv = true;
            currentStage = '';
            currentSelectedSubject = null;
            currentActiveTab = null;
            persistActiveUnivSelection();
            showSubjectsView(true);
        });
    }

    if (btnChangeUnivDept) {
        btnChangeUnivDept.addEventListener('click', () => {
            userInteractedUniv = true;
            const dept = getCurrentDeptObj();
            currentUniId = currentUniId || (dept && dept.universityId) || '';
            currentDeptId = '';
            currentStage = '';
            currentSelectedSubject = null;
            currentActiveTab = null;
            selectedDetailTeacher = null;
            persistActiveUnivSelection();
            syncGradeBannerHeader();
            showSubjectsView(true);
        });
    }

    if (btnChangeUnivRoot) {
        btnChangeUnivRoot.addEventListener('click', () => {
            selectUniversityInstitution('', true);
        });
    }

    const branchChoiceModal = document.getElementById('branch-choice-modal');
    const branchChoiceTitleEl = document.getElementById('branch-choice-title');
    const branchChoiceSubtitleEl = document.getElementById('branch-choice-subtitle');
    const modalBranchSciTitle = document.getElementById('modal-branch-sci-title');
    const modalBranchLitTitle = document.getElementById('modal-branch-lit-title');
    const modalBranchSciCount = document.getElementById('modal-branch-sci-count');
    const modalBranchLitCount = document.getElementById('modal-branch-lit-count');
    const modalBranchBtns = document.querySelectorAll('#branch-choice-modal [data-modal-branch]');

    function getBranchModalCopy() {
        const l = (window.normalizeLangCode ? window.normalizeLangCode(currentLanguage, 'ku_ba') : currentLanguage) || 'ku_ba';
        const map = {
            ku_ba: {
                title: 'تە بەشێ زانستی دڤێت یان وێژەیی؟',
                sub: 'بەشێ خۆ هەلبژێرە داکو لسەر هەژمارا تە بهێتە پاراستن؛ هەکە ژ مۆبایلەکا دی ژی بچیە ژوور هەر وەسا دێ هێت.',
                sci: 'بەشێ زانستی (علمی)',
                lit: 'بەشێ وێژەیی',
                unit: 'بابەت',
                savedToast: (lbl) => `بەشێ تە (${lbl}) لسەر هەژمارا تە هاتە پاراستن ✅`
            },
            ku_so: {
                title: 'بەشی زانستیت دەوێت یان وێژەیی؟',
                sub: 'بەشەکەت هەڵبژێرە بۆ ئەوەی لەسەر هەژمارەکەت پاشەکەوت بکرێت؛ لە مۆبایلێکی تریش بچیتە ژوورەوە هەر وەک خۆی دەمێنێتەوە.',
                sci: 'بەشی زانستی',
                lit: 'بەشی وێژەیی',
                unit: 'وانە',
                savedToast: (lbl) => `بەشەکەت (${lbl}) لەسەر هەژمارەکەت پاشەکەوتکرا ✅`
            },
            ar: {
                title: 'هل تريد الفرع العلمي أم الأدبي؟',
                sub: 'اختر فرعك ليُحفظ على حسابك؛ وحتى عند الدخول من هاتف آخر سيبقى كما هو.',
                sci: 'الفرع العلمي',
                lit: 'الفرع الأدبي',
                unit: 'مادة',
                savedToast: (lbl) => `تم حفظ (${lbl}) على حسابك ✅`
            },
            en: {
                title: 'Do you want Scientific or Literary?',
                sub: 'Choose your branch to save it to your account across all devices.',
                sci: 'Scientific Branch',
                lit: 'Literary Branch',
                unit: 'Subjects',
                savedToast: (lbl) => `${lbl} saved to your account ✅`
            },
            syr: {
                title: 'ܒܥܝܬ ܦܣܘܩܐ ܕܝܘܠܦܢܐ ܐܘ ܕܣܦܪܝܘܬܐ؟',
                sub: 'ܓܒܝ ܦܣܘܩܟ ܕܢܬܢܛܪ ܥܠ ܚܘܫܒܢܟ ܒܟܠ ܬܠܝܦܘܢ.',
                sci: 'ܦܣܘܩܐ ܕܝܘܠܦܢܐ',
                lit: 'ܦܣܘܩܐ ܕܣܦܪܝܘܬܐ',
                unit: 'ܡܠܘ̈ܐܐ',
                savedToast: (lbl) => `${lbl} ܐܬܢܛܪ ܥܠ ܚܘܫܒܢܟ ✅`
            }
        };
        return map[l] || map.ku_ba;
    }

    function openBranchChoiceModalIfNeeded() {
        if (!isTrackGrade() || !branchChoiceModal || hasExplicitBranchChoice || currentSelectedSubject) return;
        const copy = getBranchModalCopy();
        const sciLen = dataStore.getSubjectsForGrade(pola, null, null, 'scientific').length;
        const litLen = dataStore.getSubjectsForGrade(pola, null, null, 'literary').length;
        if (branchChoiceTitleEl) branchChoiceTitleEl.textContent = copy.title;
        if (branchChoiceSubtitleEl) branchChoiceSubtitleEl.textContent = copy.sub;
        if (modalBranchSciTitle) modalBranchSciTitle.textContent = copy.sci;
        if (modalBranchLitTitle) modalBranchLitTitle.textContent = copy.lit;
        if (modalBranchSciCount) modalBranchSciCount.textContent = `${sciLen} ${copy.unit}`;
        if (modalBranchLitCount) modalBranchLitCount.textContent = `${litLen} ${copy.unit}`;
        branchChoiceModal.classList.add('open');
    }

    function applyChosenBranch(nextBranch, options = {}) {
        if (!isTrackGrade()) return;
        const norm = nextBranch === 'literary' ? 'literary' : 'scientific';
        currentBranch = norm;
        hasExplicitBranchChoice = true;
        userInteractedBranch = true;
        if (branchChoiceModal) branchChoiceModal.classList.remove('open');
        if (typeof dataStore.setStudentHighBranch === 'function') {
            dataStore.setStudentHighBranch(norm, {
                gradeId: pola,
                applyAll: options.applyAll === true,
                syncServer: true
            });
        } else {
            try { localStorage.setItem(`grade_branch_${pola}`, norm); } catch (e) {}
        }
        try {
            const nextUrl = new URL(window.location.href);
            nextUrl.searchParams.set('branch', norm);
            window.history.replaceState({ view: 'subjects', branch: norm }, '', nextUrl);
        } catch (e) {}
        renderSubjectsGrid();
        if (options.showToast) {
            const copy = getBranchModalCopy();
            notifyUser(copy.savedToast(norm === 'literary' ? copy.lit : copy.sci), 'success');
        }
    }

    if (modalBranchBtns && modalBranchBtns.length) {
        modalBranchBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const chosen = btn.getAttribute('data-modal-branch');
                applyChosenBranch(chosen, { applyAll: false, showToast: true });
            });
        });
    }

    if (gradeBranchBtns && gradeBranchBtns.length) {
        gradeBranchBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                if (!isTrackGrade()) return;
                const nextBranch = btn.getAttribute('data-branch') === 'literary' ? 'literary' : 'scientific';
                if (currentBranch === nextBranch && hasExplicitBranchChoice) return;
                applyChosenBranch(nextBranch, { applyAll: false, showToast: false });
            });
        });
    }

    if (stageAddSubjectForm) {
        stageAddSubjectForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const nameVal = stageAddSubjectInput ? stageAddSubjectInput.value.trim() : '';
            if (!nameVal) return;

            if (isUnivMode()) {
                const deptObj = getCurrentDeptObj();
                const st = getActiveStageParam();
                if (!deptObj || !st) return;
                const added = dataStore.addStageSubject({
                    deptId: deptObj.id,
                    stage: st,
                    name: nameVal,
                    color: deptObj.color || '#2563eb'
                });
                if (!added) {
                    notifyUser('تەنێ ئەدمین یان مامۆستایێ ڕێپێدای دشێن بابەتی زێدە بکەن.', 'error');
                    return;
                }
                if (stageAddSubjectInput) stageAddSubjectInput.value = '';
                notifyUser(`بابەتێ (${added.name}) بۆ مەرحەلا ${st} هاتە زێدەکرن ✅`, 'success');
                renderSubjectsGrid();
                return;
            }

            if (typeof dataStore.addSchoolSubject !== 'function') return;
            const addedSchool = dataStore.addSchoolSubject({
                grade: pola,
                branch: getActiveBranchParam(),
                name: nameVal,
                color: currentGradeConfig.color || '#2563eb'
            });
            if (!addedSchool) {
                notifyUser('تەنێ ئەدمین دشێت بابەتی زێدە بکەت.', 'error');
                return;
            }
            if (stageAddSubjectInput) stageAddSubjectInput.value = '';
            notifyUser(`${gt('subAddedMsg')} (${addedSchool.name})`, 'success');
            renderSubjectsGrid();
        });
    }

    if (btnRestoreDefaultSubjects) {
        btnRestoreDefaultSubjects.addEventListener('click', () => {
            if (isUnivMode() || typeof dataStore.restoreDefaultSchoolSubjects !== 'function') return;
            const ok = dataStore.restoreDefaultSchoolSubjects(pola, getActiveBranchParam());
            if (ok) {
                notifyUser(gt('subsRestoredMsg'), 'success');
                renderSubjectsGrid();
            }
        });
    }

    function renderSubjectsGrid() {
        syncGradeBannerHeader();
        const deptObj = getCurrentDeptObj();
        const uniObj = getCurrentUniObj();

        // Hide all sub-step containers cleanly first
        if (univInstSelectorWrap) univInstSelectorWrap.style.display = 'none';
        if (univDeptSelectorWrap) univDeptSelectorWrap.style.display = 'none';
        if (univStagesGridWrap) univStagesGridWrap.style.display = 'none';
        if (univDeptContextBar) univDeptContextBar.style.display = 'none';
        if (gradeBranchSwitcher) gradeBranchSwitcher.style.display = 'none';
        if (stageAddSubjectForm) stageAddSubjectForm.style.display = 'none';
        if (btnRestoreDefaultSubjects) btnRestoreDefaultSubjects.style.display = 'none';

        if (isUnivMode()) {
            // Step 1: Neither university nor department selected -> Show 16 Universities
            if (!uniObj && !deptObj) {
                if (subjectsViewHeading) {
                    subjectsViewHeading.innerHTML = '<i class="fas fa-university" style="color:var(--blue-accent);"></i> زانکۆ و پەیمانگەهێن کوردستانێ';
                }
                if (subjectsViewSubtitle) {
                    subjectsViewSubtitle.textContent = 'ئێکەم جار زانکۆ یان پەیمانگەها خۆ هەلبژێرە، پاش بەش و مەرحەلان ببینی';
                }
                if (univInstSelectorWrap) univInstSelectorWrap.style.display = 'block';
                if (subjectsGrid) subjectsGrid.style.display = 'none';
                renderUniversityInstitutionsGrid();
                return;
            }

            // Step 2: University selected, no department yet -> Show Departments of that University
            if (uniObj && !deptObj) {
                if (subjectsViewHeading) {
                    subjectsViewHeading.innerHTML = `<i class="fas fa-sitemap" style="color:var(--blue-accent);"></i> بەشێن (${escapeHtml(uniObj.nameKu)})`;
                }
                if (subjectsViewSubtitle) {
                    subjectsViewSubtitle.textContent = 'بەشێ خۆ هەلبژێرە داکو مەرحەلە و بابەتێن وی بۆ تە ڤەبن';
                }
                if (univDeptSelectorWrap) univDeptSelectorWrap.style.display = 'block';
                if (subjectsGrid) subjectsGrid.style.display = 'none';
                renderUniversityDepartmentsGrid();
                return;
            }

            // Step 3: Department selected, no stage yet -> Show Stages 1..6 (+ Admin 1-click stage count)
            if (deptObj && !getActiveStageParam()) {
                if (subjectsViewHeading) {
                    subjectsViewHeading.innerHTML = `<i class="fas fa-layer-group" style="color:var(--blue-accent);"></i> مەرحەلێن (${escapeHtml(deptObj.deptName || deptObj.nameKu)})`;
                }
                if (subjectsViewSubtitle) {
                    subjectsViewSubtitle.textContent = 'مەرحەلا خۆ هەلبژێرە داکو ناڤێن بابەتێن وێ مەرحەلێ ببینی';
                }
                renderUniversityContextBar();
                if (univStagesGridWrap) univStagesGridWrap.style.display = 'block';
                if (subjectsGrid) subjectsGrid.style.display = 'none';
                renderDepartmentStagesGrid();
                return;
            }
        }

        // Step 4: School Grade OR University Dept + Active Stage -> Show Subjects Grid
        if (subjectsGrid) subjectsGrid.style.display = 'grid';
        const isSuperAdm = dataStore.isCurrentUserSuperAdmin();
        const activeBranch = getActiveBranchParam();

        if (isUnivMode() && deptObj) {
            const st = getActiveStageParam();
            if (subjectsViewHeading) {
                subjectsViewHeading.innerHTML = `<i class="fas fa-book-open" style="color:var(--blue-accent);"></i> بابەتێن مەرحەلا ${escapeHtml(st)} (${escapeHtml(deptObj.deptName || deptObj.nameKu)})`;
            }
            if (subjectsViewSubtitle) {
                subjectsViewSubtitle.textContent = 'ل سەر هەر بابەتەکی داگرە داکو ٦ بەشێن فێربوونێ (مامۆستا، مەلزەمە، شەرحکرنا AI، فلاش کارت، هەلبژارتن و AI) بۆ تە ڤەبن';
            }
            renderUniversityContextBar();
            if (stageAddSubjectForm) {
                stageAddSubjectForm.style.display = dataStore.canCurrentUserManageDeptSubjects(deptObj.id, st) ? 'flex' : 'none';
            }
        } else {
            if (subjectsViewHeading) {
                subjectsViewHeading.innerHTML = `<i class="fas fa-layer-group" style="color:var(--blue-accent);"></i> ${escapeHtml(gt('subjectsHeading'))}`;
            }
            if (subjectsViewSubtitle) {
                subjectsViewSubtitle.textContent = gt('subjectsSubtitle');
            }
            if (isTrackGrade() && gradeBranchSwitcher) {
                gradeBranchSwitcher.style.display = 'grid';
                if (branchScientificLabel) branchScientificLabel.textContent = gt('branchScientific');
                if (branchLiteraryLabel) branchLiteraryLabel.textContent = gt('branchLiterary');
                if (branchScientificCount) {
                    branchScientificCount.textContent = String(dataStore.getSubjectsForGrade(pola, null, null, 'scientific').length);
                }
                if (branchLiteraryCount) {
                    branchLiteraryCount.textContent = String(dataStore.getSubjectsForGrade(pola, null, null, 'literary').length);
                }
                gradeBranchBtns.forEach(b => {
                    const isAct = b.getAttribute('data-branch') === activeBranch;
                    b.classList.toggle('active', isAct);
                    b.setAttribute('aria-selected', isAct ? 'true' : 'false');
                });
            }
            if (stageAddSubjectInput) stageAddSubjectInput.placeholder = gt('addSubPlaceholder');
            if (stageAddSubjectBtnLabel) stageAddSubjectBtnLabel.textContent = gt('addSubBtn');
            if (restoreDefaultSubjectsLabel) restoreDefaultSubjectsLabel.textContent = gt('restoreDefaultSubs');
            if (stageAddSubjectForm) {
                stageAddSubjectForm.style.display = isSuperAdm ? 'flex' : 'none';
            }
            if (btnRestoreDefaultSubjects && isSuperAdm && typeof dataStore.hasHiddenSchoolSubjects === 'function') {
                btnRestoreDefaultSubjects.style.display = dataStore.hasHiddenSchoolSubjects(pola, activeBranch) ? 'inline-flex' : 'none';
            }
        }

        if (!subjectsGrid) return;
        const activeDept = getActiveDeptParam();
        const activeStage = getActiveStageParam();
        const pinScope = getSubjectPinScopeKey();
        const rawSubjects = dataStore.getSubjectsForGrade(pola, activeDept, activeStage, activeBranch);
        const gradeSubjects = typeof dataStore.sortSubjectsWithPins === 'function'
            ? dataStore.sortSubjectsWithPins(rawSubjects, pinScope)
            : rawSubjects;
        const canManageSubs = Boolean(isUnivMode() && activeDept && activeStage && dataStore.canCurrentUserManageDeptSubjects(activeDept, activeStage));

        if (gradeSubjects.length === 0) {
            subjectsGrid.innerHTML = `
                <div style="grid-column:1 / -1; text-align:center; padding:32px 18px; border:1px dashed var(--border-color); border-radius:14px; color:var(--secondary-text);">
                    <i class="fas fa-book-open" style="font-size:2rem; opacity:0.5; margin-bottom:8px;"></i>
                    <p style="margin:0;">${escapeHtml(gt('noSubjectsYet'))}</p>
                </div>
            `;
            return;
        }

        subjectsGrid.innerHTML = gradeSubjects.map(sub => {
            const teacherCount = dataStore.getTeachersForGrade(pola, currentLanguage, sub.id, activeDept, activeStage).length;
            const localizedName = getLocalizedSubjectObjName(sub);
            const isPinned = typeof dataStore.isSubjectPinned === 'function' && dataStore.isSubjectPinned(sub.id, pinScope);
            const canRemoveThis = isUnivMode()
                ? (canManageSubs && (isSuperAdm || sub.isStageSubject))
                : isSuperAdm;
            return `
                <div class="subject-card-wrap">
                    <button type="button" class="subject-pin-mini-btn ${isPinned ? 'pinned' : ''}" data-pin-sub-id="${escapeHtml(sub.id)}" data-pin-sub-name="${escapeHtml(localizedName)}" title="${escapeHtml(isPinned ? gt('pinSubDone') : gt('pinSubDo'))}" aria-pressed="${isPinned ? 'true' : 'false'}">
                        <i class="fas fa-thumbtack"></i>
                    </button>
                    ${canRemoveThis ? `<button type="button" class="subject-remove-mini-btn" data-remove-sub-id="${escapeHtml(sub.id)}" data-remove-sub-name="${escapeHtml(localizedName)}" title="ژێبرنا بابەتی"><i class="fas fa-times"></i></button>` : ''}
                    <button type="button" class="subject-card-box ${isPinned ? 'pinned-subject-card' : ''}" style="width:100%;" data-subject-id="${escapeHtml(sub.id)}">
                        <div class="subject-icon-circle" style="background: ${sub.gradient || sub.color || '#2563eb'};">
                            <i class="fas ${sub.icon || 'fa-book'}"></i>
                        </div>
                        <h3 class="subject-card-name">${escapeHtml(localizedName)}</h3>
                        <span class="subject-card-meta">${teacherCount} ${escapeHtml(gt('teacherCount'))}</span>
                    </button>
                </div>
            `;
        }).join('');

        subjectsGrid.querySelectorAll('.subject-card-box').forEach(btn => {
            btn.addEventListener('click', () => {
                const subId = btn.getAttribute('data-subject-id');
                openSubjectWorkspace(subId, null, true);
            });
        });

        subjectsGrid.querySelectorAll('.subject-pin-mini-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (typeof dataStore.togglePinSubject !== 'function') return;
                const sid = btn.getAttribute('data-pin-sub-id');
                const nowPinned = dataStore.togglePinSubject(sid, pinScope);
                notifyUser(nowPinned ? gt('pinSubOn') : gt('pinSubOff'), nowPinned ? 'success' : 'info');
                renderSubjectsGrid();
            });
        });

        subjectsGrid.querySelectorAll('.subject-remove-mini-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const sid = btn.getAttribute('data-remove-sub-id');
                const sname = btn.getAttribute('data-remove-sub-name');
                if (isUnivMode()) {
                    if (activeDept && activeStage) {
                        const ok = dataStore.removeStageSubject(activeDept, activeStage, sid || sname);
                        if (ok) {
                            notifyUser(`بابەتێ (${sname}) هاتە ژێبرن.`, 'info');
                            renderSubjectsGrid();
                        }
                    }
                } else if (typeof dataStore.removeSchoolSubject === 'function') {
                    const ok = dataStore.removeSchoolSubject(pola, activeBranch, sid || sname);
                    if (ok) {
                        notifyUser(`${gt('subRemovedMsg')} (${sname})`, 'info');
                        renderSubjectsGrid();
                    }
                }
            });
        });
    }

    function showSubjectsView(pushHistory = true) {
        currentSelectedSubject = null;
        currentActiveTab = null;
        selectedDetailTeacher = null;
        if (gradeBannerBox) gradeBannerBox.style.display = 'flex';
        if (subjectsView) subjectsView.style.display = 'block';
        if (workspaceView) workspaceView.style.display = 'none';
        if (sectionPageView) sectionPageView.style.display = 'none';
        try {
            const nextUrl = new URL(window.location.href);
            if (isUnivMode()) {
                if (currentUniId) nextUrl.searchParams.set('uni', currentUniId);
                else nextUrl.searchParams.delete('uni');
                if (currentDeptId) {
                    nextUrl.searchParams.set('dept', currentDeptId);
                    if (currentStage) nextUrl.searchParams.set('stage', currentStage);
                    else nextUrl.searchParams.delete('stage');
                } else {
                    nextUrl.searchParams.delete('dept');
                    nextUrl.searchParams.delete('stage');
                }
                nextUrl.searchParams.delete('branch');
            } else {
                nextUrl.searchParams.delete('uni');
                nextUrl.searchParams.delete('dept');
                nextUrl.searchParams.delete('stage');
                if (isTrackGrade()) nextUrl.searchParams.set('branch', getActiveBranchParam());
                else nextUrl.searchParams.delete('branch');
            }
            nextUrl.searchParams.delete('subject');
            nextUrl.searchParams.delete('teacher');
            nextUrl.searchParams.delete('tab');
            const stateObj = { view: 'subjects', uni: currentUniId, dept: currentDeptId, stage: currentStage, branch: getActiveBranchParam() };
            if (pushHistory) window.history.pushState(stateObj, '', nextUrl);
            else window.history.replaceState(stateObj, '', nextUrl);
        } catch (e) {}
        renderSubjectsGrid();
    }

    if (btnBackToSubjects) {
        btnBackToSubjects.addEventListener('click', () => showSubjectsView(true));
    }

    function showSubjectSectionMenu(pushHistory = true) {
        if (!currentSelectedSubject) {
            showSubjectsView(false);
            return;
        }
        currentActiveTab = null;
        selectedDetailTeacher = null;
        if (gradeBannerBox) gradeBannerBox.style.display = 'flex';
        if (subjectsView) subjectsView.style.display = 'none';
        if (workspaceView) workspaceView.style.display = 'block';
        if (sectionPageView) sectionPageView.style.display = 'none';
        tabBtns.forEach(btn => btn.classList.remove('active'));
        try {
            const nextUrl = new URL(window.location.href);
            if (isUnivMode() && currentUniId) nextUrl.searchParams.set('uni', currentUniId);
            if (isUnivMode() && currentDeptId) nextUrl.searchParams.set('dept', currentDeptId);
            if (isUnivMode() && currentStage) nextUrl.searchParams.set('stage', currentStage);
            if (isTrackGrade()) nextUrl.searchParams.set('branch', getActiveBranchParam());
            nextUrl.searchParams.set('subject', currentSelectedSubject);
            nextUrl.searchParams.delete('tab');
            nextUrl.searchParams.delete('teacher');
            const stateObj = { view: 'menu', uni: currentUniId, dept: currentDeptId, stage: currentStage, branch: getActiveBranchParam(), subject: currentSelectedSubject };
            if (pushHistory) window.history.pushState(stateObj, '', nextUrl);
            else window.history.replaceState(stateObj, '', nextUrl);
        } catch (e) {}
        refreshAllSubjectPanels();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    if (btnBackToSectionMenu) {
        btnBackToSectionMenu.addEventListener('click', () => showSubjectSectionMenu(true));
    }

    // ==========================================
    // VIEW 2: SUBJECT SECTIONS MENU & VIEW 3: DEDICATED SECTION PAGE
    // ==========================================
    function openSubjectWorkspace(subjectId, tabName = null, pushHistory = true) {
        const subObj = dataStore.getSubjectById(subjectId, getActiveDeptParam(), getActiveStageParam());
        if (!subObj) {
            showSubjectsView(false);
            return;
        }
        const subjectChanged = currentSelectedSubject !== subjectId;
        currentSelectedSubject = subjectId;
        if (subjectChanged) {
            selectedDetailTeacher = null;
            malzamaTeacherFilter = 'all';
            flashcardTeacherFilter = 'all';
            flashcardIndex = 0;
            flashcardFlipped = false;
            flashcardHintShown = false;
            flashcardGridMode = false;
            flashcardShuffledIds = null;
            quizAnswersState = {};
            quizCurrentIndex = 0;
            quizShowResult = false;
            askAiHistory = [];
        }

        syncGradeBannerHeader();
        if (activeSubjectTitle) activeSubjectTitle.textContent = getLocalizedSubjectObjName(subObj);
        if (activeSubjectSub) activeSubjectSub.textContent = `${getGradeContextLabel()} • ${getLangLabelSafe(currentLanguage)}`;
        if (activeSubjectIcon) activeSubjectIcon.className = `fas ${subObj.icon || 'fa-book'}`;
        if (activeSubjectIconBox) activeSubjectIconBox.style.background = subObj.gradient || subObj.color || '#2563eb';

        refreshAllSubjectPanels();

        if (tabName) {
            switchSubjectTab(tabName, pushHistory);
        } else {
            currentActiveTab = null;
            if (gradeBannerBox) gradeBannerBox.style.display = 'flex';
            if (subjectsView) subjectsView.style.display = 'none';
            if (workspaceView) workspaceView.style.display = 'block';
            if (sectionPageView) sectionPageView.style.display = 'none';
            tabBtns.forEach(btn => btn.classList.remove('active'));
            try {
                const nextUrl = new URL(window.location.href);
                if (isUnivMode() && currentUniId) nextUrl.searchParams.set('uni', currentUniId);
                if (isUnivMode() && currentDeptId) nextUrl.searchParams.set('dept', currentDeptId);
                if (isUnivMode() && currentStage) nextUrl.searchParams.set('stage', currentStage);
                if (isTrackGrade()) nextUrl.searchParams.set('branch', getActiveBranchParam());
                nextUrl.searchParams.set('subject', subjectId);
                nextUrl.searchParams.delete('tab');
                nextUrl.searchParams.delete('teacher');
                const stateObj = { view: 'menu', uni: currentUniId, dept: currentDeptId, stage: currentStage, branch: getActiveBranchParam(), subject: subjectId };
                if (pushHistory) window.history.pushState(stateObj, '', nextUrl);
                else window.history.replaceState(stateObj, '', nextUrl);
            } catch (e) {}
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    }

    function switchSubjectTab(tabName, pushHistory = true) {
        const validTabs = ['teachers', 'malzama', 'ai-explain', 'flashcards', 'quizzes', 'ask-ai'];
        currentActiveTab = validTabs.includes(tabName) ? tabName : 'teachers';

        const meta = getSectionMeta(currentActiveTab);
        const subObj = dataStore.getSubjectById(currentSelectedSubject, getActiveDeptParam(), getActiveStageParam());
        const subName = getLocalizedSubjectObjName(subObj);

        if (gradeBannerBox) gradeBannerBox.style.display = 'none';
        if (subjectsView) subjectsView.style.display = 'none';
        if (workspaceView) workspaceView.style.display = 'none';
        if (sectionPageView) {
            sectionPageView.style.display = 'block';
            sectionPageView.classList.remove('section-page-enter');
            void sectionPageView.offsetWidth;
            sectionPageView.classList.add('section-page-enter');
        }

        if (sectionPageTitle) sectionPageTitle.textContent = meta.title;
        if (sectionPageSubtitle) sectionPageSubtitle.textContent = `${subName} • ${getGradeContextLabel()} • ${getLangLabelSafe(currentLanguage)}`;
        if (sectionPageIcon) sectionPageIcon.className = `fas ${meta.icon}`;
        if (sectionPageIconBox) sectionPageIconBox.style.background = meta.color;

        tabBtns.forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('data-tab') === currentActiveTab);
        });

        if (panelTeachers) panelTeachers.style.display = currentActiveTab === 'teachers' ? 'block' : 'none';
        if (panelMalzama) panelMalzama.style.display = currentActiveTab === 'malzama' ? 'block' : 'none';
        if (panelAiExplain) panelAiExplain.style.display = currentActiveTab === 'ai-explain' ? 'block' : 'none';
        if (panelFlashcards) panelFlashcards.style.display = currentActiveTab === 'flashcards' ? 'block' : 'none';
        if (panelQuizzes) panelQuizzes.style.display = currentActiveTab === 'quizzes' ? 'block' : 'none';
        if (panelAskAi) panelAskAi.style.display = currentActiveTab === 'ask-ai' ? 'block' : 'none';

        try {
            const nextUrl = new URL(window.location.href);
            if (isUnivMode() && currentUniId) nextUrl.searchParams.set('uni', currentUniId);
            if (isUnivMode() && currentDeptId) nextUrl.searchParams.set('dept', currentDeptId);
            if (isUnivMode() && currentStage) nextUrl.searchParams.set('stage', currentStage);
            if (isTrackGrade()) nextUrl.searchParams.set('branch', getActiveBranchParam());
            if (currentSelectedSubject) nextUrl.searchParams.set('subject', currentSelectedSubject);
            nextUrl.searchParams.set('tab', currentActiveTab);
            const stateObj = { view: 'section', uni: currentUniId, dept: currentDeptId, stage: currentStage, branch: getActiveBranchParam(), subject: currentSelectedSubject, tab: currentActiveTab };
            if (pushHistory) window.history.pushState(stateObj, '', nextUrl);
            else window.history.replaceState(stateObj, '', nextUrl);
        } catch (e) {}

        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const target = btn.getAttribute('data-tab');
            if (target === 'teachers' && selectedDetailTeacher) {
                selectedDetailTeacher = null;
                renderTeachersSection();
            }
            switchSubjectTab(target, true);
        });
    });

    function refreshAllSubjectPanels() {
        if (!currentSelectedSubject) return;
        renderTeachersSection();
        renderMalzamaSection();
        renderAiExplainSection();
        renderFlashcardsSection();
        renderQuizzesSection();
        renderAskAiSection();
    }

    // ==========================================
    // SECTION 1: TEACHERS (Immediate List + Pinning)
    // ==========================================
    function renderTeachersSection() {
        const teachers = getSubjectTeachers();
        if (countTeachersEl) countTeachersEl.textContent = teachers.length;
        if (toggleAllLangsBtn) toggleAllLangsBtn.style.display = 'none';

        if (selectedDetailTeacher) {
            const tLang = window.normalizeLangCode ? window.normalizeLangCode(selectedDetailTeacher.lang || selectedDetailTeacher.dialect, 'ku_ba') : 'ku_ba';
            const normAct = window.normalizeLangCode ? window.normalizeLangCode(currentLanguage, 'ku_ba') : currentLanguage;
            if (tLang === normAct) {
                renderTeacherDetail(selectedDetailTeacher);
                return;
            }
            selectedDetailTeacher = null;
        }

        if (teachersListView) teachersListView.style.display = 'block';
        if (teacherDetailView) teacherDetailView.style.display = 'none';

        if (!teachersListContainer) return;

        if (teachers.length === 0) {
            const subObj = dataStore.getSubjectById(currentSelectedSubject, getActiveDeptParam(), getActiveStageParam());
            const subTitle = getLocalizedSubjectObjName(subObj);
            teachersListContainer.innerHTML = `
                <div style="grid-column:1 / -1; text-align:center; padding:32px 18px; border:1px dashed var(--border-color); border-radius:14px; color:var(--secondary-text);">
                    <i class="fas fa-chalkboard-teacher" style="font-size:2.2rem; opacity:0.5; margin-bottom:10px;"></i>
                    <h3 style="margin:0 0 6px; color:var(--primary-text);">${escapeHtml(gt('noTeachers'))}${subTitle ? ` (${escapeHtml(subTitle)} • ${escapeHtml(getLangLabelSafe(currentLanguage))})` : ''}</h3>
                    <p style="margin:0; font-size:0.86rem;">${escapeHtml(gt('noTeachersHint'))}</p>
                </div>
            `;
            return;
        }

        teachersListContainer.innerHTML = teachers.map((teacher, idx) => {
            const isPinned = dataStore.isTeacherPinned(teacher.id);
            const tLangCode = window.normalizeLangCode ? window.normalizeLangCode(teacher.lang || teacher.dialect, 'ku_ba') : 'ku_ba';
            const tLangLabel = getLangLabelSafe(tLangCode);
            const vCount = dataStore.getAllVideos(true, null, false, currentLanguage).filter(v => v.teacherId === teacher.id && itemMatchesCurrentScope(v)).length;
            const mCount = dataStore.getAllMalzamas(true, null, false, currentLanguage).filter(m => m.teacherId === teacher.id && itemMatchesCurrentScope(m)).length;
            const qCount = dataStore.getAllQuizzes(true, null, false, currentLanguage).filter(q => q.teacherId === teacher.id && itemMatchesCurrentScope(q)).length;

            return `
                <div class="teacher-card-interactive ${isPinned ? 'pinned-card' : ''}" data-teacher-id="${escapeHtml(teacher.id)}">
                    <div>
                        <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:10px; margin-bottom:10px;">
                            <div style="display:flex; align-items:center; gap:12px; min-width:0;">
                                <img class="t-avatar" src="${escapeHtml(teacher.avatar || getFallbackAvatar())}" onerror="this.src='${getFallbackAvatar()}'" alt="${escapeHtml(teacher.name)}">
                                <div style="min-width:0;">
                                    <h3 style="margin:0 0 3px; font-size:1.03rem; color:var(--primary-text);">${escapeHtml(teacher.name)}</h3>
                                    <div style="display:flex; flex-wrap:wrap; align-items:center; gap:6px;">
                                        <span style="font-size:0.82rem; color:var(--blue-accent); font-weight:600;">${escapeHtml(getLocalizedSubjectObjName({ id: teacher.subject, name: teacher.subject }))}</span>
                                        <span style="font-size:0.7rem; padding:2px 7px; border-radius:6px; background:rgba(37,99,235,0.12); color:var(--blue-accent); font-weight:700;">${escapeHtml(tLangLabel)}</span>
                                    </div>
                                    <div style="font-size:0.76rem; color:var(--secondary-text); margin-top:2px;">
                                        #${idx + 1} • ${(teacher.viewsCount || 0).toLocaleString()}
                                    </div>
                                </div>
                            </div>
                            <button type="button" class="btn-pin-teacher ${isPinned ? 'pinned' : ''}" data-pin-teacher-id="${escapeHtml(teacher.id)}" title="${escapeHtml(isPinned ? gt('pinDone') : gt('pinDo'))}">
                                <i class="fas fa-thumbtack"></i>
                                <span>${escapeHtml(isPinned ? gt('pinDone') : gt('pinDo'))}</span>
                            </button>
                        </div>
                        <p style="margin:0; font-size:0.82rem; color:var(--secondary-text); line-height:1.5;">
                            ${escapeHtml(teacher.bio || gt('roleTeacher'))}
                        </p>
                    </div>
                    <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding-top:8px; border-top:1px solid var(--border-color); font-size:0.78rem; color:var(--secondary-text);">
                        <span>${vCount} ${escapeHtml(gt('videosWord'))} • ${mCount} ${escapeHtml(gt('malzamasWord'))} • ${qCount} ${escapeHtml(gt('quizzesWord'))}</span>
                        <span style="color:var(--blue-accent); font-weight:700;">${escapeHtml(gt('openBtn'))} <i class="fas fa-chevron-left"></i></span>
                    </div>
                </div>
            `;
        }).join('');

        teachersListContainer.querySelectorAll('.btn-pin-teacher').forEach(pinBtn => {
            pinBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                const tid = pinBtn.getAttribute('data-pin-teacher-id');
                const res = dataStore.togglePinTeacher(tid);
                notifyUser(res.pinned ? gt('pinNotifyOn') : gt('pinNotifyOff'), 'success');
                refreshAllSubjectPanels();
            });
        });

        teachersListContainer.querySelectorAll('.teacher-card-interactive').forEach(card => {
            card.addEventListener('click', () => {
                const tid = card.getAttribute('data-teacher-id');
                const t = dataStore.getTeacherById(tid);
                if (t) {
                    selectedDetailTeacher = t;
                    dataStore.incrementViews(t.id);
                    renderTeachersSection();
                }
            });
        });
    }

    function renderTeacherDetail(teacher) {
        if (!teacher) return;
        if (teachersListView) teachersListView.style.display = 'none';
        if (teacherDetailView) teacherDetailView.style.display = 'block';

        const isPinned = dataStore.isTeacherPinned(teacher.id);
        if (detailTeacherAvatar) detailTeacherAvatar.src = teacher.avatar || getFallbackAvatar();
        if (detailTeacherName) detailTeacherName.textContent = teacher.name;
        if (detailTeacherBio) detailTeacherBio.textContent = `${getLocalizedSubjectObjName({ id: teacher.subject, name: teacher.subject })} • ${getLangLabelSafe(teacher.lang || teacher.dialect)} • ${(teacher.viewsCount || 0).toLocaleString()}`;
        if (detailTeacherPinBtn) {
            detailTeacherPinBtn.className = `btn-pin-teacher ${isPinned ? 'pinned' : ''}`;
            detailTeacherPinBtn.innerHTML = `<i class="fas fa-thumbtack"></i> <span>${escapeHtml(isPinned ? gt('pinDone') : gt('pinDo'))}</span>`;
        }

        const tVideos = dataStore.getAllVideos(true, null, false, currentLanguage).filter(v => v.teacherId === teacher.id && itemMatchesCurrentScope(v));
        const tMalzamas = dataStore.getAllMalzamas(true, null, false, currentLanguage).filter(m => m.teacherId === teacher.id && itemMatchesCurrentScope(m));
        const tHtmls = tMalzamas.filter(isHtmlLesson);
        const tDocs = tMalzamas.filter(m => !isHtmlLesson(m));
        const tQuizzes = dataStore.getAllQuizzes(true, null, false, currentLanguage).filter(q => q.teacherId === teacher.id && itemMatchesCurrentScope(q));
        const tFlashcards = typeof dataStore.getAllFlashcards === 'function'
            ? dataStore.getAllFlashcards(true, null, false, currentLanguage).filter(fc => fc.teacherId === teacher.id && itemMatchesCurrentScope(fc))
            : [];

        if (!teacherDetailSections) return;

        let html = '';

        // Teacher Videos
        html += `
            <div>
                <h4 style="margin:0 0 10px; font-size:1.05rem;"><i class="fas fa-play-circle" style="color:#e63946;"></i> ${escapeHtml(gt('videosWord'))} (${tVideos.length})</h4>
                ${tVideos.length === 0 ? `<p style="color:var(--secondary-text); font-size:0.85rem; margin:0;">${escapeHtml(gt('noVideos'))}</p>` : `
                    <div class="portal-items-grid">
                        ${tVideos.map(v => {
                            const yId = dataStore.getYoutubeId(v.youtubeUrl);
                            const thumb = yId ? `https://img.youtube.com/vi/${yId}/hqdefault.jpg` : '';
                            return `
                                <div class="content-card-box">
                                    ${thumb ? `
                                        <div style="position:relative; width:100%; padding-bottom:56.25%; border-radius:10px; overflow:hidden; background:#000;">
                                            <img src="${thumb}" alt="${escapeHtml(v.title)}" style="position:absolute; inset:0; width:100%; height:100%; object-fit:cover;">
                                            <button type="button" class="btn-play-video" data-video-id="${escapeHtml(v.id)}" style="position:absolute; top:50%; left:50%; transform:translate(-50%,-50%); width:46px; height:46px; border-radius:50%; background:rgba(220,38,38,0.9); border:none; color:#fff; font-size:1.1rem; cursor:pointer;">
                                                <i class="fas fa-play"></i>
                                            </button>
                                        </div>
                                    ` : ''}
                                    <div>
                                        <h4 style="margin:0 0 4px; font-size:0.96rem;">${escapeHtml(v.title)}</h4>
                                        <p style="margin:0; font-size:0.78rem; color:var(--secondary-text);">${escapeHtml(v.chapter || '')}</p>
                                    </div>
                                    <div style="display:flex; gap:8px; align-items:center;">
                                        <button type="button" class="btn-action-primary btn-play-video" data-video-id="${escapeHtml(v.id)}" style="background:#dc2626; flex:1;">
                                            <i class="fas fa-play"></i> ${escapeHtml(gt('watchVideo'))}
                                        </button>
                                        ${canEditContentItem(v) ? `
                                            <button type="button" class="btn-action-secondary btn-edit-content-item" data-item-id="${escapeHtml(v.id)}" data-item-type="video" title="${escapeHtml(gt('editBtn'))}" style="color:#2563eb; border-color:rgba(37,99,235,0.4);">
                                                <i class="fas fa-edit"></i> ${escapeHtml(gt('editBtn'))}
                                            </button>
                                        ` : ''}
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                `}
            </div>
        `;

        // Teacher Malzamas
        html += `
            <div>
                <h4 style="margin:0 0 10px; font-size:1.05rem;"><i class="fas fa-file-alt" style="color:#059669;"></i> ${escapeHtml(gt('malzamasWord'))} (${tDocs.length})</h4>
                ${tDocs.length === 0 ? `<p style="color:var(--secondary-text); font-size:0.85rem; margin:0;">${escapeHtml(gt('noMalzamas'))}</p>` : `
                    <div class="portal-items-grid">
                        ${tDocs.map(m => renderDocCardMarkup(m)).join('')}
                    </div>
                `}
            </div>
        `;

        // Teacher HTML AI Explanations
        html += `
            <div>
                <h4 style="margin:0 0 10px; font-size:1.05rem;"><i class="fas fa-code" style="color:#0284c7;"></i> ${escapeHtml(gt('tabAiExplain'))} / HTML (${tHtmls.length})</h4>
                ${tHtmls.length === 0 ? `<p style="color:var(--secondary-text); font-size:0.85rem; margin:0;">${escapeHtml(gt('noHtmls'))}</p>` : `
                    <div class="portal-items-grid">
                        ${tHtmls.map(m => renderDocCardMarkup(m, true)).join('')}
                    </div>
                `}
            </div>
        `;

        // Teacher Flashcards
        html += `
            <div>
                <h4 style="margin:0 0 10px; font-size:1.05rem;"><i class="fas fa-clone" style="color:#0ea5e9;"></i> ${escapeHtml(gt('flashcardsWord'))} (${tFlashcards.length})</h4>
                ${tFlashcards.length === 0 ? `<p style="color:var(--secondary-text); font-size:0.85rem; margin:0;">${escapeHtml(gt('noFlashcards'))}</p>` : `
                    <button type="button" id="jump-teacher-flashcards-btn" class="btn-action-secondary">
                        <i class="fas fa-arrow-left"></i> ${escapeHtml(gt('tabFlashcards'))} (${tFlashcards.length})
                    </button>
                `}
            </div>
        `;

        // Teacher Quizzes
        html += `
            <div>
                <h4 style="margin:0 0 10px; font-size:1.05rem;"><i class="fas fa-check-double" style="color:#7c3aed;"></i> ${escapeHtml(gt('tabQuizzes'))} (${tQuizzes.length})</h4>
                ${tQuizzes.length === 0 ? `<p style="color:var(--secondary-text); font-size:0.85rem; margin:0;">${escapeHtml(gt('noQuizzes'))}</p>` : `
                    <button type="button" id="jump-teacher-quizzes-btn" class="btn-action-secondary">
                        <i class="fas fa-arrow-left"></i> ${escapeHtml(gt('tabQuizzes'))} (${tQuizzes.length})
                    </button>
                `}
            </div>
        `;

        teacherDetailSections.innerHTML = html;

        teacherDetailSections.querySelectorAll('.btn-play-video').forEach(btn => {
            btn.addEventListener('click', () => {
                const vid = tVideos.find(v => v.id === btn.getAttribute('data-video-id'));
                if (vid) openVideoModal(vid);
            });
        });

        teacherDetailSections.querySelectorAll('.btn-open-doc').forEach(btn => {
            btn.addEventListener('click', () => {
                const docId = btn.getAttribute('data-doc-id');
                const found = tMalzamas.find(m => m.id === docId);
                if (found) openDocumentModal(found, teacher);
            });
        });

        teacherDetailSections.querySelectorAll('.btn-edit-content-item').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const id = btn.getAttribute('data-item-id');
                const type = btn.getAttribute('data-item-type') || 'malzama';
                const pool = type === 'video' ? tVideos : tMalzamas;
                const found = pool.find(item => String(item.id) === String(id));
                if (found && window.CloudflareLessons && typeof window.CloudflareLessons.openUniversalEditModal === 'function') {
                    window.CloudflareLessons.openUniversalEditModal({
                        item: found,
                        type: type,
                        source: 'local',
                        isAdmin: isContentAdminMode(),
                        onSaved: () => refreshAllSubjectPanels()
                    });
                }
            });
        });

        const jumpFc = document.getElementById('jump-teacher-flashcards-btn');
        if (jumpFc) jumpFc.addEventListener('click', () => {
            flashcardTeacherFilter = teacher.id;
            flashcardIndex = 0;
            renderFlashcardsSection();
            switchSubjectTab('flashcards');
        });

        const jumpQ = document.getElementById('jump-teacher-quizzes-btn');
        if (jumpQ) jumpQ.addEventListener('click', () => switchSubjectTab('quizzes'));
    }

    if (detailTeacherPinBtn) {
        detailTeacherPinBtn.addEventListener('click', () => {
            if (!selectedDetailTeacher) return;
            const res = dataStore.togglePinTeacher(selectedDetailTeacher.id);
            notifyUser(res.pinned ? gt('pinNotifyOn') : gt('pinNotifyOff'), 'success');
            refreshAllSubjectPanels();
        });
    }

    if (closeTeacherDetailBtn) {
        closeTeacherDetailBtn.addEventListener('click', () => {
            selectedDetailTeacher = null;
            renderTeachersSection();
        });
    }

    // ==========================================
    // SECTION 2 & 3: MALZAMA & AI EXPLANATIONS (HTML)
    // ==========================================
    function renderDocCardMarkup(item, isHtmlMode = false) {
        const ft = (item.fileType || (isHtmlMode ? 'html' : 'pdf')).toLowerCase();
        const typeIcon = {
            pptx: 'fa-file-powerpoint',
            html: 'fa-code',
            image: 'fa-file-image',
            pdf: 'fa-file-pdf'
        }[ft] || 'fa-file-alt';
        const canDl = canManageOrDownload();
        const itemLang = window.normalizeLangCode ? window.normalizeLangCode(item.lang || item.dialect, currentLanguage || 'ku_ba') : (item.lang || currentLanguage || 'ku_ba');
        const langBadge = getLangLabelSafe(itemLang);

        return `
            <div class="content-card-box">
                <div>
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:8px; flex-wrap:wrap;">
                        <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                            <span class="format-tag ${ft}"><i class="fas ${typeIcon}"></i> ${ft.toUpperCase()}</span>
                            <span style="font-size:0.7rem; padding:2px 7px; border-radius:6px; background:rgba(37,99,235,0.12); color:var(--blue-accent); font-weight:700;">${escapeHtml(langBadge)}</span>
                        </div>
                        <span style="font-size:0.75rem; color:var(--secondary-text);">${escapeHtml(item.fileSize || '')}</span>
                    </div>
                    <h4 style="margin:0 0 5px; font-size:1.02rem; color:var(--primary-text);">${escapeHtml(item.title)}</h4>
                    <div style="font-size:0.78rem; color:var(--blue-accent); font-weight:600; margin-bottom:6px;">
                        <i class="fas fa-chalkboard-teacher"></i> ${escapeHtml(item.teacherName || gt('roleTeacher'))}
                    </div>
                    <p style="margin:0; font-size:0.8rem; color:var(--secondary-text); line-height:1.45;">
                        ${escapeHtml(item.description || item.chapter || '')}
                    </p>
                </div>
                <div style="display:flex; gap:8px; margin-top:6px; flex-wrap:wrap;">
                    <button type="button" class="btn-action-primary btn-open-doc" data-doc-id="${escapeHtml(item.id)}" style="flex:1;">
                        <i class="fas ${isHtmlMode ? 'fa-play-circle' : 'fa-eye'}"></i>
                        ${escapeHtml(isHtmlMode ? gt('openHtml') : gt('viewDoc'))}
                    </button>
                    ${canDl && item.fileUrl ? `
                        <a href="${escapeHtml(item.fileUrl)}" download target="_blank" class="btn-action-secondary" title="${escapeHtml(gt('downloadBtn'))}">
                            <i class="fas fa-download"></i>
                        </a>
                    ` : ''}
                    ${canEditContentItem(item) ? `
                        <button type="button" class="btn-action-secondary btn-edit-content-item" data-item-id="${escapeHtml(item.id)}" data-item-type="malzama" data-item-source="${escapeHtml(item.source || 'local')}" title="${escapeHtml(gt('editBtn'))}" style="color:#2563eb; border-color:rgba(37,99,235,0.4);">
                            <i class="fas fa-edit"></i> ${escapeHtml(gt('editBtn'))}
                        </button>
                    ` : ''}
                </div>
            </div>
        `;
    }

    function renderMalzamaSection() {
        const { nonHtml } = getSubjectMalzamas();
        if (countMalzamaEl) countMalzamaEl.textContent = nonHtml.length;

        if (malzamaTeacherFilterEl) {
            const teachers = getSubjectTeachers();
            const currentVal = malzamaTeacherFilter;
            malzamaTeacherFilterEl.innerHTML = `<option value="all">${escapeHtml(gt('allTeachers'))}</option>` +
                teachers.map(t => `<option value="${escapeHtml(t.id)}">${dataStore.isTeacherPinned(t.id) ? '📌 ' : ''}${escapeHtml(t.name)}</option>`).join('');
            malzamaTeacherFilterEl.value = teachers.some(t => t.id === currentVal) ? currentVal : 'all';
        }

        const filtered = malzamaTeacherFilter === 'all'
            ? nonHtml
            : nonHtml.filter(m => String(m.teacherId) === String(malzamaTeacherFilter));

        if (!malzamaContainer) return;

        if (filtered.length === 0) {
            malzamaContainer.innerHTML = `
                <div style="grid-column:1 / -1; text-align:center; padding:32px 18px; color:var(--secondary-text); border:1px dashed var(--border-color); border-radius:14px;">
                    <i class="fas fa-folder-open" style="font-size:2.2rem; opacity:0.45; margin-bottom:8px;"></i>
                    <p style="margin:0;">${escapeHtml(gt('noMalzamasSection'))}</p>
                </div>
            `;
            return;
        }

        malzamaContainer.innerHTML = filtered.map(m => renderDocCardMarkup(m, false)).join('');
        malzamaContainer.querySelectorAll('.btn-open-doc').forEach(btn => {
            btn.addEventListener('click', () => {
                const docId = btn.getAttribute('data-doc-id');
                const found = filtered.find(item => String(item.id) === String(docId));
                if (found) openDocumentModal(found, { id: found.teacherId, name: found.teacherName || gt('roleTeacher') });
            });
        });
        malzamaContainer.querySelectorAll('.btn-edit-content-item').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const docId = btn.getAttribute('data-item-id');
                const found = filtered.find(item => String(item.id) === String(docId));
                if (found && window.CloudflareLessons && typeof window.CloudflareLessons.openUniversalEditModal === 'function') {
                    window.CloudflareLessons.openUniversalEditModal({
                        item: found,
                        type: 'malzama',
                        source: found.source === 'cloudflare' ? 'cloudflare' : 'local',
                        isAdmin: isContentAdminMode(),
                        onSaved: () => refreshAllSubjectPanels()
                    });
                }
            });
        });
    }

    if (malzamaTeacherFilterEl) {
        malzamaTeacherFilterEl.addEventListener('change', () => {
            malzamaTeacherFilter = malzamaTeacherFilterEl.value;
            renderMalzamaSection();
        });
    }

    function renderAiExplainSection() {
        const { htmlItems } = getSubjectMalzamas();
        if (countAiExplainEl) countAiExplainEl.textContent = htmlItems.length;

        const savedExplanation = aiExplainOutputs[getAiSubjectKey()] || '';
        if (aiExplainLiveResult) {
            if (savedExplanation) {
                aiExplainLiveResult.textContent = savedExplanation;
                aiExplainLiveResult.style.display = 'block';
            } else {
                aiExplainLiveResult.style.display = 'none';
                aiExplainLiveResult.textContent = '';
            }
        }

        if (!aiExplainContainer) return;

        if (htmlItems.length === 0) {
            aiExplainContainer.innerHTML = `
                <div style="grid-column:1 / -1; text-align:center; padding:32px 18px; color:var(--secondary-text); border:1px dashed var(--border-color); border-radius:14px;">
                    <i class="fas fa-code" style="font-size:2.2rem; opacity:0.45; margin-bottom:8px; color:#0284c7;"></i>
                    <p style="margin:0 0 12px;">${escapeHtml(gt('noHtmlSection'))}</p>
                    <div style="display:flex; justify-content:center; gap:8px; flex-wrap:wrap;">
                        <button type="button" id="ai-explain-empty-gen-btn" class="btn-action-primary">
                            <i class="fas fa-wand-magic-sparkles"></i> ${escapeHtml(gt('explainAiAction'))}
                        </button>
                        <button type="button" id="ai-explain-jump-ask-btn" class="btn-action-secondary">
                            <i class="fas fa-robot"></i> ${escapeHtml(gt('askAiAction'))}
                        </button>
                    </div>
                </div>
            `;
            const genOpenBtn = document.getElementById('ai-explain-empty-gen-btn');
            if (genOpenBtn) genOpenBtn.addEventListener('click', () => {
                if (aiExplainGenBox) aiExplainGenBox.style.display = 'block';
                if (aiExplainTopicInput) aiExplainTopicInput.focus();
            });
            const jumpBtn = document.getElementById('ai-explain-jump-ask-btn');
            if (jumpBtn) jumpBtn.addEventListener('click', () => switchSubjectTab('ask-ai'));
            return;
        }

        aiExplainContainer.innerHTML = htmlItems.map(m => renderDocCardMarkup(m, true)).join('');
        aiExplainContainer.querySelectorAll('.btn-open-doc').forEach(btn => {
            btn.addEventListener('click', () => {
                const docId = btn.getAttribute('data-doc-id');
                const found = htmlItems.find(item => String(item.id) === String(docId));
                if (found) openDocumentModal(found, { id: found.teacherId, name: found.teacherName || gt('roleTeacher') });
            });
        });
        aiExplainContainer.querySelectorAll('.btn-edit-content-item').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const docId = btn.getAttribute('data-item-id');
                const found = htmlItems.find(item => String(item.id) === String(docId));
                if (found && window.CloudflareLessons && typeof window.CloudflareLessons.openUniversalEditModal === 'function') {
                    window.CloudflareLessons.openUniversalEditModal({
                        item: found,
                        type: 'malzama',
                        source: found.source === 'cloudflare' ? 'cloudflare' : 'local',
                        isAdmin: isContentAdminMode(),
                        onSaved: () => refreshAllSubjectPanels()
                    });
                }
            });
        });
    }

    if (aiExplainGenToggleBtn && aiExplainGenBox) {
        aiExplainGenToggleBtn.addEventListener('click', () => {
            const isHidden = aiExplainGenBox.style.display === 'none' || !aiExplainGenBox.style.display;
            aiExplainGenBox.style.display = isHidden ? 'block' : 'none';
            if (isHidden && aiExplainTopicInput) aiExplainTopicInput.focus();
        });
    }

    if (aiExplainGenForm) {
        aiExplainGenForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const topic = aiExplainTopicInput ? aiExplainTopicInput.value.trim() : '';
            if (!topic) return;
            const subObj = dataStore.getSubjectById(currentSelectedSubject, getActiveDeptParam(), getActiveStageParam());
            const subName = getLocalizedSubjectObjName(subObj);
            const langInstructionMap = {
                ku_ba: 'Badini Kurdish (کوردی بادینی in Arabic script)',
                ku_so: 'Sorani Kurdish (کوردی سۆرانی in Arabic script)',
                ar: 'Arabic (العربية)',
                en: 'English',
                syr: 'Syriac / Sureth (ܣܘܪܝܝܐ)'
            };
            const langTarget = langInstructionMap[currentLanguage] || getLangLabelSafe(currentLanguage);
            const { model, modelLabel, headers } = getActiveAiConfig();

            if (aiExplainGenBtn) {
                aiExplainGenBtn.disabled = true;
                aiExplainGenBtn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> ${escapeHtml(gt('waitMsg'))}`;
            }
            if (aiExplainLiveResult) {
                aiExplainLiveResult.style.display = 'block';
                aiExplainLiveResult.textContent = `⏳ ${modelLabel} ...`;
            }

            try {
                const promptText = `Explain the topic "${topic}" from the subject "${subName}" (${getGradeContextLabel()}) clearly and accurately in ${langTarget}. Include key points and a clear example.`;
                const resp = await fetch(`/api/gemini/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
                    method: 'POST',
                    headers,
                    body: JSON.stringify({
                        contents: [{ role: 'user', parts: [{ text: promptText }] }],
                        generationConfig: { maxOutputTokens: 1600 }
                    })
                });
                const data = await resp.json().catch(() => ({}));
                if (!resp.ok) {
                    throw new Error((data && data.error && data.error.message) || `HTTP ${resp.status}`);
                }
                const text = (data?.candidates?.[0]?.content?.parts || []).map(p => p?.text || '').join('').trim();
                if (!text) throw new Error('Empty AI response.');
                aiExplainOutputs[getAiSubjectKey()] = text;
                if (aiExplainLiveResult) {
                    aiExplainLiveResult.textContent = text;
                    aiExplainLiveResult.style.display = 'block';
                }
            } catch (err) {
                if (aiExplainLiveResult) {
                    aiExplainLiveResult.textContent = formatAiError(err.message);
                    aiExplainLiveResult.style.display = 'block';
                }
            } finally {
                if (aiExplainGenBtn) {
                    aiExplainGenBtn.disabled = false;
                    aiExplainGenBtn.innerHTML = `<i class="fas fa-magic"></i> ${escapeHtml(gt('explainBtn'))}`;
                }
            }
        });
    }

    // Teacher/Admin direct HTML upload inside AI Explanation section (requires explicit language)
    if (cfHtmlUploadForm) {
        cfHtmlUploadForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!window.CloudflareLessons || !canManageOrDownload()) {
                notifyUser(gt('langReqErr'), 'error');
                return;
            }
            const user = window.CloudflareLessons.getCurrentUser();
            if (!user) {
                window.CloudflareLessons.openAuthModal('login');
                return;
            }
            const title = (document.getElementById('cf-html-title') || {}).value.trim();
            const langSelectEl = document.getElementById('cf-html-lang');
            const selectedLang = window.normalizeLangCode ? window.normalizeLangCode(langSelectEl ? langSelectEl.value : '', '') : (langSelectEl ? langSelectEl.value : '');
            if (!selectedLang) {
                notifyUser(gt('langReqErr'), 'error');
                if (langSelectEl) langSelectEl.focus();
                return;
            }
            const fileInput = document.getElementById('cf-html-file');
            const file = fileInput && fileInput.files ? fileInput.files[0] : null;
            const subObj = dataStore.getSubjectById(currentSelectedSubject, getActiveDeptParam(), getActiveStageParam());
            if (!title || !file) return;

            const submitBtn = document.getElementById('cf-html-submit-btn');
            if (submitBtn) submitBtn.disabled = true;
            try {
                await window.CloudflareLessons.uploadLesson({
                    file,
                    meta: {
                        user_id: user.id,
                        author_name: user.full_name,
                        role: user.role,
                        title,
                        subject: subObj ? (subObj.id || subObj.name) : '',
                        grade: String(pola),
                        branch: isTrackGrade() ? getActiveBranchParam() : '',
                        departmentId: getActiveDeptParam() || '',
                        stage: getActiveStageParam() || '',
                        lang: selectedLang,
                        dialect: window.langToDialect ? window.langToDialect(selectedLang) : selectedLang,
                        fileType: 'html',
                        fileName: file.name,
                        createdAt: new Date().toISOString()
                    }
                });
                cfHtmlUploadForm.reset();
                if (cfHtmlUploadDetails) cfHtmlUploadDetails.open = false;
                notifyUser(gt('htmlPublished'), 'success');
                renderAiExplainSection();
            } catch (err) {
                notifyUser(err.message || 'Error uploading file.', 'error');
            } finally {
                if (submitBtn) submitBtn.disabled = false;
            }
        });
    }

    // ==========================================
    // SECTION 4: FLASHCARDS (بەشێ فلاش کارتان)
    // ==========================================
    function renderFlashcardsSection() {
        const allCards = getSubjectFlashcards();
        if (countFlashcardsEl) countFlashcardsEl.textContent = allCards.length;

        // Show studio shortcut for Admin / Teacher
        if (flashcardStudioLink) {
            const role = dataStore.getCurrentUserRole();
            const isAdmin = dataStore.isCurrentUserSuperAdmin();
            if (isAdmin) {
                flashcardStudioLink.style.display = 'inline-flex';
                flashcardStudioLink.href = 'admin-panel.html';
            } else if (role === 'teacher') {
                flashcardStudioLink.style.display = 'inline-flex';
                flashcardStudioLink.href = 'teacher-dashboard.html';
            } else {
                flashcardStudioLink.style.display = 'none';
            }
        }

        if (flashcardTeacherFilterEl) {
            const seenTeachers = new Map();
            allCards.forEach(c => {
                if (c.teacherId && !seenTeachers.has(c.teacherId)) {
                    seenTeachers.set(c.teacherId, c.teacherName || gt('roleTeacher'));
                }
            });
            const prevVal = flashcardTeacherFilter;
            flashcardTeacherFilterEl.innerHTML = `<option value="all">${escapeHtml(gt('allTeachers'))} (${allCards.length})</option>` +
                Array.from(seenTeachers.entries()).map(([tid, tname]) => `<option value="${escapeHtml(tid)}">${escapeHtml(tname)}</option>`).join('');
            if (prevVal !== 'all' && seenTeachers.has(prevVal)) {
                flashcardTeacherFilterEl.value = prevVal;
            } else {
                flashcardTeacherFilter = 'all';
                flashcardTeacherFilterEl.value = 'all';
            }
        }

        const deck = flashcardTeacherFilter === 'all'
            ? allCards
            : allCards.filter(c => String(c.teacherId) === String(flashcardTeacherFilter));

        const total = deck.length;
        const knownCount = deck.filter(c => flashcardKnownIds.has(c.id)).length;
        if (flashcardProgressText) {
            flashcardProgressText.textContent = total === 0
                ? gt('fcProgressEmpty')
                : `${gt('flashcardsWord')}: ${Math.min(flashcardIndex + 1, total)} / ${total} • ${gt('fcKnownBadge')}: ${knownCount} / ${total}`;
        }
        if (flashcardProgressFill) {
            const pct = total > 0 ? Math.round((knownCount / total) * 100) : 0;
            flashcardProgressFill.style.width = `${pct}%`;
        }

        if (flashcardViewToggleBtn) {
            flashcardViewToggleBtn.innerHTML = flashcardGridMode
                ? `<i class="fas fa-clone"></i> ${escapeHtml(gt('singleCardBtn'))}`
                : `<i class="fas fa-th-large"></i> ${escapeHtml(gt('allCardsBtn'))}`;
        }

        if (!flashcardStageWrap || !flashcardGridView) return;

        if (total === 0) {
            flashcardStageWrap.style.display = 'block';
            flashcardGridView.style.display = 'none';
            flashcardStageWrap.innerHTML = `
                <div style="text-align:center; padding:34px 18px; color:var(--secondary-text); border:1px dashed var(--border-color); border-radius:16px;">
                    <i class="fas fa-clone" style="font-size:2.3rem; opacity:0.45; margin-bottom:10px;"></i>
                    <p style="margin:0 0 12px;">${escapeHtml(gt('noFcSection'))}</p>
                    <div style="display:flex; justify-content:center; gap:8px; flex-wrap:wrap;">
                        <button type="button" id="fc-empty-gen-ai-btn" class="btn-action-primary">
                            <i class="fas fa-wand-magic-sparkles"></i> ${escapeHtml(gt('genFcAction'))}
                        </button>
                        <button type="button" id="fc-empty-ask-ai-btn" class="btn-action-secondary">
                            <i class="fas fa-robot"></i> ${escapeHtml(gt('askAiAction'))}
                        </button>
                    </div>
                </div>
            `;
            const emptyGenBtn = document.getElementById('fc-empty-gen-ai-btn');
            if (emptyGenBtn) emptyGenBtn.addEventListener('click', () => {
                if (fcStudentAiBox) fcStudentAiBox.style.display = 'block';
                if (fcStudentAiTopic) fcStudentAiTopic.focus();
            });
            const emptyAiBtn = document.getElementById('fc-empty-ask-ai-btn');
            if (emptyAiBtn) emptyAiBtn.addEventListener('click', () => switchSubjectTab('ask-ai'));
            return;
        }

        if (flashcardIndex >= total) flashcardIndex = 0;
        if (flashcardIndex < 0) flashcardIndex = total - 1;

        if (flashcardGridMode) {
            flashcardStageWrap.style.display = 'none';
            flashcardGridView.style.display = 'grid';
            flashcardGridView.innerHTML = deck.map((card, idx) => {
                const isKnown = flashcardKnownIds.has(card.id);
                return `
                    <div class="content-card-box" style="${isKnown ? 'border-color:rgba(16,185,129,0.55);' : ''}">
                        <div>
                            <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:8px; font-size:0.75rem; color:var(--secondary-text);">
                                <span>#${idx + 1} • ${escapeHtml(card.chapter || gt('flashcardsWord'))}</span>
                                <span>${isKnown ? `✅ ${escapeHtml(gt('fcKnownBadge'))}` : escapeHtml(card.teacherName || '')}</span>
                            </div>
                            <h4 style="margin:0 0 8px; font-size:0.98rem; line-height:1.5; color:var(--primary-text);">${escapeHtml(card.front)}</h4>
                            <div style="padding:10px 12px; border-radius:10px; background:rgba(37,99,235,0.08); border:1px solid rgba(37,99,235,0.2); font-size:0.86rem; line-height:1.55; color:var(--primary-text); white-space:pre-line;">
                                ${escapeHtml(card.back)}
                            </div>
                        </div>
                        <div style="display:flex; gap:8px;">
                            <button type="button" class="btn-action-secondary btn-fc-open-idx" data-fc-idx="${idx}" style="min-height:36px; font-size:0.8rem; flex:1;">
                                <i class="fas fa-clone"></i> ${escapeHtml(gt('fcOpen3D'))}
                            </button>
                            ${(!String(card.id).startsWith('ai_') && canEditContentItem(card)) ? `
                                <button type="button" class="btn-action-secondary btn-edit-flashcard-grid" data-fc-id="${escapeHtml(card.id)}" style="min-height:36px; font-size:0.8rem; color:#2563eb; border-color:rgba(37,99,235,0.4);">
                                    <i class="fas fa-edit"></i> ${escapeHtml(gt('editBtn'))}
                                </button>
                            ` : ''}
                        </div>
                    </div>
                `;
            }).join('');

            flashcardGridView.querySelectorAll('.btn-fc-open-idx').forEach(btn => {
                btn.addEventListener('click', () => {
                    flashcardIndex = parseInt(btn.getAttribute('data-fc-idx'), 10) || 0;
                    flashcardFlipped = false;
                    flashcardHintShown = false;
                    flashcardGridMode = false;
                    renderFlashcardsSection();
                });
            });
            flashcardGridView.querySelectorAll('.btn-edit-flashcard-grid').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const fcId = btn.getAttribute('data-fc-id');
                    const found = deck.find(c => String(c.id) === String(fcId));
                    if (found && window.CloudflareLessons && typeof window.CloudflareLessons.openUniversalEditModal === 'function') {
                        window.CloudflareLessons.openUniversalEditModal({
                            item: found,
                            type: 'flashcard',
                            source: 'local',
                            isAdmin: isContentAdminMode(),
                            onSaved: () => refreshAllSubjectPanels()
                        });
                    }
                });
            });
            return;
        }

        flashcardGridView.style.display = 'none';
        flashcardStageWrap.style.display = 'block';
        const card = deck[flashcardIndex];
        const isKnown = flashcardKnownIds.has(card.id);

        flashcardStageWrap.innerHTML = `
            <div class="flashcard-scene">
                <div id="flashcard-active-card" class="flashcard-card-3d ${flashcardFlipped ? 'is-flipped' : ''}">
                    <div class="flashcard-face flashcard-face-front">
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; font-size:0.78rem; color:var(--secondary-text);">
                            <span style="padding:3px 10px; border-radius:999px; background:rgba(37,99,235,0.12); color:var(--blue-accent); font-weight:700;">
                                ${escapeHtml(gt('fcFrontLabel'))}
                            </span>
                            <span>${escapeHtml(card.chapter || card.subject || '')} • ${escapeHtml(card.teacherName || '')}</span>
                        </div>
                        <div style="text-align:center; padding:18px 8px; font-size:1.18rem; font-weight:800; line-height:1.65; color:var(--primary-text); white-space:pre-line;">
                            ${escapeHtml(card.front)}
                        </div>
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                            ${card.hint ? `
                                <button type="button" id="fc-hint-btn" class="btn-action-secondary" style="min-height:32px; padding:4px 10px; font-size:0.78rem;">
                                    <i class="fas fa-lightbulb" style="color:#f59e0b;"></i> ${flashcardHintShown ? escapeHtml(card.hint) : escapeHtml(gt('fcHintLabel'))}
                                </button>
                            ` : '<span></span>'}
                            <span style="font-size:0.78rem; color:var(--secondary-text);"><i class="fas fa-sync-alt"></i> ${escapeHtml(gt('fcFlipPrompt'))}</span>
                        </div>
                    </div>

                    <div class="flashcard-face flashcard-face-back">
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; font-size:0.78rem; color:var(--secondary-text);">
                            <span style="padding:3px 10px; border-radius:999px; background:rgba(16,185,129,0.16); color:#10b981; font-weight:700;">
                                ${escapeHtml(gt('fcBackLabel'))}
                            </span>
                            <span>${isKnown ? `✅ ${escapeHtml(gt('fcKnownBadge'))}` : escapeHtml(card.chapter || '')}</span>
                        </div>
                        <div style="text-align:center; padding:18px 8px; font-size:1.08rem; font-weight:700; line-height:1.7; color:var(--primary-text); white-space:pre-line;">
                            ${escapeHtml(card.back)}
                        </div>
                        <div style="text-align:center; font-size:0.78rem; color:var(--secondary-text);">
                            <i class="fas fa-sync-alt"></i> ${escapeHtml(gt('fcFlipBack'))}
                        </div>
                    </div>
                </div>
            </div>

            <div style="display:flex; justify-content:center; align-items:center; gap:10px; flex-wrap:wrap; margin-top:8px;">
                <button type="button" id="fc-prev-btn" class="btn-action-secondary" style="min-height:42px; padding:8px 16px;">
                    <i class="fas fa-arrow-right"></i> ${escapeHtml(gt('fcPrev'))}
                </button>
                <button type="button" id="fc-flip-btn" class="btn-action-primary" style="min-height:42px; padding:8px 18px;">
                    <i class="fas fa-sync-alt"></i> ${escapeHtml(gt('fcFlip'))}
                </button>
                <button type="button" id="fc-know-btn" class="btn-action-secondary" style="min-height:42px; padding:8px 16px; ${isKnown ? 'background:rgba(16,185,129,0.16); border-color:#10b981; color:#10b981;' : ''}">
                    <i class="fas fa-check-circle"></i> ${escapeHtml(isKnown ? gt('fcKnownDone') : gt('fcKnow'))}
                </button>
                ${(!String(card.id).startsWith('ai_') && canEditContentItem(card)) ? `
                    <button type="button" id="fc-edit-active-btn" class="btn-action-secondary" style="min-height:42px; padding:8px 16px; color:#2563eb; border-color:rgba(37,99,235,0.4);">
                        <i class="fas fa-edit"></i> ${escapeHtml(gt('editBtn'))}
                    </button>
                ` : ''}
                <button type="button" id="fc-next-btn" class="btn-action-secondary" style="min-height:42px; padding:8px 16px;">
                    ${escapeHtml(gt('fcNext'))} <i class="fas fa-arrow-left"></i>
                </button>
            </div>
        `;

        const activeCardEl = document.getElementById('flashcard-active-card');
        if (activeCardEl) {
            activeCardEl.addEventListener('click', (e) => {
                if (e.target && e.target.closest && e.target.closest('#fc-hint-btn')) return;
                flashcardFlipped = !flashcardFlipped;
                activeCardEl.classList.toggle('is-flipped', flashcardFlipped);
            });
        }
        const fcEditActiveBtn = document.getElementById('fc-edit-active-btn');
        if (fcEditActiveBtn) {
            fcEditActiveBtn.addEventListener('click', () => {
                if (window.CloudflareLessons && typeof window.CloudflareLessons.openUniversalEditModal === 'function') {
                    window.CloudflareLessons.openUniversalEditModal({
                        item: card,
                        type: 'flashcard',
                        source: 'local',
                        isAdmin: isContentAdminMode(),
                        onSaved: () => refreshAllSubjectPanels()
                    });
                }
            });
        }
        const hintBtn = document.getElementById('fc-hint-btn');
        if (hintBtn) {
            hintBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                flashcardHintShown = !flashcardHintShown;
                renderFlashcardsSection();
            });
        }
        const flipBtn = document.getElementById('fc-flip-btn');
        if (flipBtn) {
            flipBtn.addEventListener('click', () => {
                flashcardFlipped = !flashcardFlipped;
                if (activeCardEl) activeCardEl.classList.toggle('is-flipped', flashcardFlipped);
            });
        }
        const prevBtn = document.getElementById('fc-prev-btn');
        if (prevBtn) {
            prevBtn.addEventListener('click', () => {
                flashcardIndex = (flashcardIndex - 1 + total) % total;
                flashcardFlipped = false;
                flashcardHintShown = false;
                renderFlashcardsSection();
            });
        }
        const nextBtn = document.getElementById('fc-next-btn');
        if (nextBtn) {
            nextBtn.addEventListener('click', () => {
                flashcardIndex = (flashcardIndex + 1) % total;
                flashcardFlipped = false;
                flashcardHintShown = false;
                renderFlashcardsSection();
            });
        }
        const knowBtn = document.getElementById('fc-know-btn');
        if (knowBtn) {
            knowBtn.addEventListener('click', () => {
                if (flashcardKnownIds.has(card.id)) {
                    flashcardKnownIds.delete(card.id);
                } else {
                    flashcardKnownIds.add(card.id);
                    if (total > 1) {
                        flashcardIndex = (flashcardIndex + 1) % total;
                        flashcardFlipped = false;
                        flashcardHintShown = false;
                    }
                }
                renderFlashcardsSection();
            });
        }
    }

    if (flashcardTeacherFilterEl) {
        flashcardTeacherFilterEl.addEventListener('change', () => {
            flashcardTeacherFilter = flashcardTeacherFilterEl.value;
            flashcardIndex = 0;
            flashcardFlipped = false;
            flashcardHintShown = false;
            renderFlashcardsSection();
        });
    }
    if (flashcardShuffleBtn) {
        flashcardShuffleBtn.addEventListener('click', () => {
            const list = getSubjectFlashcards().map(c => c.id);
            for (let i = list.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [list[i], list[j]] = [list[j], list[i]];
            }
            flashcardShuffledIds = list;
            flashcardIndex = 0;
            flashcardFlipped = false;
            flashcardHintShown = false;
            renderFlashcardsSection();
        });
    }
    if (flashcardViewToggleBtn) {
        flashcardViewToggleBtn.addEventListener('click', () => {
            flashcardGridMode = !flashcardGridMode;
            renderFlashcardsSection();
        });
    }
    if (flashcardResetBtn) {
        flashcardResetBtn.addEventListener('click', () => {
            flashcardKnownIds.clear();
            flashcardShuffledIds = null;
            flashcardIndex = 0;
            flashcardFlipped = false;
            flashcardHintShown = false;
            renderFlashcardsSection();
        });
    }

    if (fcStudentAiToggleBtn && fcStudentAiBox) {
        fcStudentAiToggleBtn.addEventListener('click', () => {
            const isHidden = fcStudentAiBox.style.display === 'none' || !fcStudentAiBox.style.display;
            fcStudentAiBox.style.display = isHidden ? 'block' : 'none';
            if (isHidden && fcStudentAiTopic) fcStudentAiTopic.focus();
        });
    }

    if (fcStudentAiForm) {
        fcStudentAiForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const topic = fcStudentAiTopic ? fcStudentAiTopic.value.trim() : '';
            if (!topic) return;
            const count = parseInt(fcStudentAiCount ? fcStudentAiCount.value : '10', 10) || 10;
            const subObj = dataStore.getSubjectById(currentSelectedSubject, getActiveDeptParam(), getActiveStageParam());
            const subName = subObj ? subObj.name : '';
            const { model, headers } = getActiveAiConfig();

            if (fcStudentAiGenBtn) {
                fcStudentAiGenBtn.disabled = true;
                fcStudentAiGenBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> چاڤەڕێ بە...';
            }

            try {
                const resp = await fetch('/api/gemini/generate-study-items', {
                    method: 'POST',
                    headers,
                    body: JSON.stringify({
                        mode: 'flashcards',
                        action: 'generate',
                        subject: subName,
                        grade: String(pola),
                        departmentId: getActiveDeptParam() || '',
                        stage: getActiveStageParam() || '',
                        chapter: topic,
                        lang: currentLanguage,
                        count,
                        topicNotes: topic,
                        model
                    })
                });
                const data = await resp.json().catch(() => ({}));
                if (!resp.ok || !data.success || !Array.isArray(data.items) || data.items.length === 0) {
                    throw new Error(data.error || `HTTP ${resp.status}`);
                }

                const aiKey = getAiSubjectKey();
                const batchId = 'ai_fc_' + Date.now();
                const createdCards = data.items.map((item, idx) => ({
                    id: `${batchId}_${idx}`,
                    teacherId: 'ai_practice',
                    teacherName: 'AI ڕاهێنان ✨',
                    grade: String(pola),
                    departmentId: getActiveDeptParam() || '',
                    stage: getActiveStageParam() || '',
                    subject: currentSelectedSubject,
                    chapter: item.chapter || topic,
                    front: item.front || '',
                    back: item.back || '',
                    hint: item.hint || '',
                    lang: currentLanguage,
                    createdAt: Date.now()
                })).filter(c => c.front && c.back);

                aiPracticeFlashcards[aiKey] = [...createdCards, ...(aiPracticeFlashcards[aiKey] || [])];
                flashcardTeacherFilter = 'all';
                flashcardShuffledIds = null;
                flashcardIndex = 0;
                flashcardFlipped = false;
                flashcardHintShown = false;
                flashcardGridMode = false;
                if (fcStudentAiBox) fcStudentAiBox.style.display = 'none';
                renderFlashcardsSection();
                notifyUser(`${createdCards.length} فلاش کارت ب AI هاتنە دروستکرن! ✨`, 'success');
            } catch (err) {
                notifyUser(formatAiError(err.message), 'error');
            } finally {
                if (fcStudentAiGenBtn) {
                    fcStudentAiGenBtn.disabled = false;
                    fcStudentAiGenBtn.innerHTML = '<i class="fas fa-bolt"></i> چێبکە';
                }
            }
        });
    }

    // ==========================================
    // SECTION 5: QUIZZES (بەشێ هەلبژارتن - ئێک پرسیار ل دویڤ ئێک + ئەنجامێ سەدی)
    // ==========================================
    function getQuizStats(quizzes) {
        const total = quizzes.length;
        let answered = 0;
        let correct = 0;
        quizzes.forEach(q => {
            if (quizAnswersState[q.id] !== undefined) {
                answered++;
                if (quizAnswersState[q.id] === q.correctIndex) correct++;
            }
        });
        const wrong = answered - correct;
        const unanswered = total - answered;
        const percent = total > 0 ? Math.round((correct / total) * 100) : 0;
        return { total, answered, correct, wrong, unanswered, percent };
    }

    function getQuizLevelInfo(percent) {
        if (percent >= 90) {
            return {
                label: gt('quizLvlEx'),
                desc: gt('quizLvlExDesc'),
                color: '#10b981',
                bg: 'rgba(16, 185, 129, 0.14)',
                icon: 'fa-trophy'
            };
        }
        if (percent >= 75) {
            return {
                label: gt('quizLvlGood'),
                desc: gt('quizLvlGoodDesc'),
                color: '#2563eb',
                bg: 'rgba(37, 99, 235, 0.14)',
                icon: 'fa-thumbs-up'
            };
        }
        if (percent >= 50) {
            return {
                label: gt('quizLvlMid'),
                desc: gt('quizLvlMidDesc'),
                color: '#f59e0b',
                bg: 'rgba(245, 158, 11, 0.14)',
                icon: 'fa-star-half-alt'
            };
        }
        return {
            label: gt('quizLvlWeak'),
            desc: gt('quizLvlWeakDesc'),
            color: '#ef4444',
            bg: 'rgba(239, 68, 68, 0.14)',
            icon: 'fa-exclamation-triangle'
        };
    }

    function updateQuizScoreUI(quizzes) {
        const stats = getQuizStats(quizzes);
        if (quizScoreSummary) {
            if (stats.total === 0) {
                quizScoreSummary.textContent = gt('quizEmptySummary');
            } else if (quizShowResult) {
                quizScoreSummary.textContent = `${gt('quizFinalBtn')}: ${stats.percent}% (${stats.correct} / ${stats.total})`;
            } else {
                const displayIdx = Math.min(quizCurrentIndex + 1, stats.total);
                quizScoreSummary.textContent = `${gt('quizzesWord')}: ${displayIdx} / ${stats.total} • ${gt('quizCorrectLabel')}: ${stats.correct}`;
            }
        }
        if (quizProgressFill) {
            const pct = stats.total === 0
                ? 0
                : (quizShowResult ? 100 : Math.round(((Math.min(quizCurrentIndex + 1, stats.total)) / stats.total) * 100));
            quizProgressFill.style.width = `${pct}%`;
        }
    }

    function renderQuizzesSection() {
        const quizzes = getSubjectQuizzes();
        if (countQuizzesEl) countQuizzesEl.textContent = quizzes.length;
        if (!quizzesContainer) return;

        if (quizzes.length === 0) {
            quizCurrentIndex = 0;
            quizShowResult = false;
            updateQuizScoreUI(quizzes);
            quizzesContainer.innerHTML = `
                <div style="text-align:center; padding:32px 18px; color:var(--secondary-text); border:1px dashed var(--border-color); border-radius:14px;">
                    <i class="fas fa-question-circle" style="font-size:2.2rem; opacity:0.45; margin-bottom:8px;"></i>
                    <p style="margin:0 0 12px;">${escapeHtml(gt('noQuizSection'))}</p>
                    <div style="display:flex; justify-content:center; gap:8px; flex-wrap:wrap;">
                        <button type="button" id="quiz-empty-gen-ai-btn" class="btn-action-primary">
                            <i class="fas fa-wand-magic-sparkles"></i> ${escapeHtml(gt('genQuizAction'))}
                        </button>
                        <button type="button" id="quiz-empty-ask-ai-btn" class="btn-action-secondary">
                            <i class="fas fa-robot"></i> ${escapeHtml(gt('askAiAction'))}
                        </button>
                    </div>
                </div>
            `;
            const genBtn = document.getElementById('quiz-empty-gen-ai-btn');
            if (genBtn) genBtn.addEventListener('click', () => {
                if (quizStudentAiBox) quizStudentAiBox.style.display = 'block';
                if (quizStudentAiTopic) quizStudentAiTopic.focus();
            });
            const b = document.getElementById('quiz-empty-ask-ai-btn');
            if (b) b.addEventListener('click', () => switchSubjectTab('ask-ai'));
            return;
        }

        if (quizCurrentIndex >= quizzes.length) quizCurrentIndex = quizzes.length - 1;
        if (quizCurrentIndex < 0) quizCurrentIndex = 0;
        updateQuizScoreUI(quizzes);

        if (quizShowResult) {
            const stats = getQuizStats(quizzes);
            const level = getQuizLevelInfo(stats.percent);

            quizzesContainer.innerHTML = `
                <div class="content-card-box" style="padding:26px 22px; text-align:center; border-color:${level.color}55;">
                    <div style="width:82px; height:82px; margin:0 auto 14px; border-radius:50%; background:${level.bg}; color:${level.color}; display:flex; align-items:center; justify-content:center; font-size:2.1rem; border:2px solid ${level.color}55;">
                        <i class="fas ${level.icon}"></i>
                    </div>
                    <div style="font-size:2.4rem; font-weight:900; color:${level.color}; line-height:1.1; margin-bottom:6px; direction:ltr;">
                        ${stats.percent}%
                    </div>
                    <div style="display:inline-flex; align-items:center; gap:6px; padding:5px 14px; border-radius:999px; background:${level.bg}; color:${level.color}; font-size:0.95rem; font-weight:800; margin-bottom:10px;">
                        ${escapeHtml(gt('quizLevelLabel'))}: ${escapeHtml(level.label)}
                    </div>
                    <p style="margin:0 auto 18px; max-width:460px; font-size:0.9rem; line-height:1.6; color:var(--primary-text);">
                        ${escapeHtml(level.desc)}
                    </p>

                    <div style="display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:10px; margin-bottom:20px;">
                        <div style="padding:12px 8px; border-radius:12px; background:rgba(16,185,129,0.1); border:1px solid rgba(16,185,129,0.3);">
                            <div style="font-size:1.3rem; font-weight:800; color:#10b981;">${stats.correct}</div>
                            <div style="font-size:0.78rem; color:var(--secondary-text);">${escapeHtml(gt('quizCorrectLabel'))}</div>
                        </div>
                        <div style="padding:12px 8px; border-radius:12px; background:rgba(239,68,68,0.1); border:1px solid rgba(239,68,68,0.3);">
                            <div style="font-size:1.3rem; font-weight:800; color:#ef4444;">${stats.wrong}</div>
                            <div style="font-size:0.78rem; color:var(--secondary-text);">${escapeHtml(gt('quizWrongLabel'))}</div>
                        </div>
                        <div style="padding:12px 8px; border-radius:12px; background:var(--surface-alt); border:1px solid var(--border-color);">
                            <div style="font-size:1.3rem; font-weight:800; color:var(--primary-text);">${stats.total}</div>
                            <div style="font-size:0.78rem; color:var(--secondary-text);">${escapeHtml(gt('quizTotalLabel'))}</div>
                        </div>
                    </div>

                    <div style="display:flex; justify-content:center; align-items:center; gap:10px; flex-wrap:wrap;">
                        <button type="button" id="quiz-review-btn" class="btn-action-secondary" style="min-height:42px; padding:8px 18px;">
                            <i class="fas fa-eye"></i> ${escapeHtml(gt('quizReviewBtn'))}
                        </button>
                        <button type="button" id="quiz-restart-btn" class="btn-action-primary" style="min-height:42px; padding:8px 20px;">
                            <i class="fas fa-redo"></i> ${escapeHtml(gt('quizRestartBtn'))}
                        </button>
                    </div>
                </div>
            `;

            const reviewBtn = document.getElementById('quiz-review-btn');
            if (reviewBtn) {
                reviewBtn.addEventListener('click', () => {
                    quizShowResult = false;
                    quizCurrentIndex = 0;
                    renderQuizzesSection();
                });
            }
            const restartBtn = document.getElementById('quiz-restart-btn');
            if (restartBtn) {
                restartBtn.addEventListener('click', () => {
                    quizAnswersState = {};
                    quizCurrentIndex = 0;
                    quizShowResult = false;
                    renderQuizzesSection();
                });
            }
            return;
        }

        const q = quizzes[quizCurrentIndex];
        const pickedIdx = quizAnswersState[q.id];
        const isAnswered = pickedIdx !== undefined;
        const isCorrect = isAnswered && pickedIdx === q.correctIndex;
        const isFirst = quizCurrentIndex === 0;
        const isLast = quizCurrentIndex === quizzes.length - 1;

        quizzesContainer.innerHTML = `
            <div class="content-card-box" style="padding:20px 18px;">
                <div>
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px; font-size:0.8rem; color:var(--secondary-text); flex-wrap:wrap;">
                        <span style="padding:3px 10px; border-radius:999px; background:rgba(37,99,235,0.12); color:var(--blue-accent); font-weight:700;">
                            ${quizCurrentIndex + 1} / ${quizzes.length} ${q.chapter ? `• ${escapeHtml(q.chapter)}` : ''}
                        </span>
                        <div style="display:flex; align-items:center; gap:8px;">
                            <span>${escapeHtml(q.teacherName || '')}</span>
                            ${(!String(q.id).startsWith('ai_') && canEditContentItem(q)) ? `
                                <button type="button" id="quiz-edit-current-btn" class="btn-action-secondary" style="min-height:30px; padding:4px 10px; font-size:0.78rem; color:#2563eb; border-color:rgba(37,99,235,0.4);">
                                    <i class="fas fa-edit"></i> ${escapeHtml(gt('editBtn'))}
                                </button>
                            ` : ''}
                        </div>
                    </div>
                    <h4 style="margin:0 0 14px; font-size:1.08rem; line-height:1.6; color:var(--primary-text);">
                        ${escapeHtml(q.question)}
                    </h4>
                    <div style="display:flex; flex-direction:column; gap:9px;">
                        ${(q.options || []).map((opt, optIdx) => {
                            let style = 'background:var(--surface-alt); border-color:var(--border-color); color:var(--primary-text);';
                            let iconClass = 'far fa-circle';
                            if (isAnswered) {
                                if (optIdx === q.correctIndex) {
                                    style = 'background:rgba(16,185,129,0.15); border-color:#10b981; color:#10b981; font-weight:700;';
                                    iconClass = 'fas fa-check-circle';
                                } else if (optIdx === pickedIdx) {
                                    style = 'background:rgba(239,68,68,0.15); border-color:#ef4444; color:#ef4444;';
                                    iconClass = 'fas fa-times-circle';
                                }
                            }
                            return `
                                <button type="button" class="btn-quiz-option" data-quiz-id="${escapeHtml(q.id)}" data-opt-idx="${optIdx}" ${isAnswered ? 'disabled' : ''} style="text-align:start; padding:12px 14px; border-radius:12px; border:1.5px solid; font-family:inherit; font-size:0.92rem; cursor:${isAnswered ? 'default' : 'pointer'}; display:flex; align-items:center; justify-content:space-between; gap:10px; transition:all 0.15s; ${style}">
                                    <span>${escapeHtml(opt)}</span>
                                    <i class="${iconClass}"></i>
                                </button>
                            `;
                        }).join('')}
                    </div>
                    ${isAnswered ? `
                        <div style="margin-top:14px; padding:12px 14px; border-radius:12px; font-size:0.86rem; line-height:1.55; background:${isCorrect ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.12)'}; color:${isCorrect ? '#10b981' : '#ef4444'};">
                            <strong>${escapeHtml(isCorrect ? gt('quizCorrectMsg') : gt('quizWrongMsg'))}</strong>
                            ${q.explanation ? `<div style="margin-top:5px; color:var(--primary-text);">${escapeHtml(q.explanation)}</div>` : ''}
                        </div>
                    ` : ''}
                </div>
            </div>

            <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin-top:14px;">
                <button type="button" id="quiz-prev-btn" class="btn-action-secondary" ${isFirst ? 'disabled style="min-height:44px; padding:8px 18px; opacity:0.45; cursor:not-allowed;"' : 'style="min-height:44px; padding:8px 18px;"'}>
                    <i class="fas fa-arrow-right"></i> ${escapeHtml(gt('quizPrevBtn'))}
                </button>
                <button type="button" id="quiz-next-btn" class="btn-action-primary" style="min-height:44px; padding:8px 22px; ${isLast ? 'background:#10b981;' : ''}">
                    ${isLast
                        ? `${escapeHtml(gt('quizFinalBtn'))} <i class="fas fa-flag-checkered"></i>`
                        : `${escapeHtml(gt('quizNextBtn'))} <i class="fas fa-arrow-left"></i>`}
                </button>
            </div>
        `;

        const quizEditBtn = document.getElementById('quiz-edit-current-btn');
        if (quizEditBtn) {
            quizEditBtn.addEventListener('click', () => {
                if (window.CloudflareLessons && typeof window.CloudflareLessons.openUniversalEditModal === 'function') {
                    window.CloudflareLessons.openUniversalEditModal({
                        item: q,
                        type: 'quiz',
                        source: 'local',
                        isAdmin: isContentAdminMode(),
                        onSaved: () => refreshAllSubjectPanels()
                    });
                }
            });
        }

        quizzesContainer.querySelectorAll('.btn-quiz-option').forEach(btn => {
            btn.addEventListener('click', () => {
                const qId = btn.getAttribute('data-quiz-id');
                const optIdx = parseInt(btn.getAttribute('data-opt-idx'), 10);
                if (quizAnswersState[qId] !== undefined) return;
                quizAnswersState[qId] = optIdx;
                renderQuizzesSection();
            });
        });

        const prevBtn = document.getElementById('quiz-prev-btn');
        if (prevBtn && !isFirst) {
            prevBtn.addEventListener('click', () => {
                quizCurrentIndex = Math.max(0, quizCurrentIndex - 1);
                renderQuizzesSection();
            });
        }

        const nextBtn = document.getElementById('quiz-next-btn');
        if (nextBtn) {
            nextBtn.addEventListener('click', () => {
                if (isLast) {
                    quizShowResult = true;
                } else {
                    quizCurrentIndex = Math.min(quizzes.length - 1, quizCurrentIndex + 1);
                }
                renderQuizzesSection();
            });
        }
    }

    if (resetQuizzesBtn) {
        resetQuizzesBtn.addEventListener('click', () => {
            quizAnswersState = {};
            quizCurrentIndex = 0;
            quizShowResult = false;
            renderQuizzesSection();
        });
    }

    if (quizStudentAiToggleBtn && quizStudentAiBox) {
        quizStudentAiToggleBtn.addEventListener('click', () => {
            const isHidden = quizStudentAiBox.style.display === 'none' || !quizStudentAiBox.style.display;
            quizStudentAiBox.style.display = isHidden ? 'block' : 'none';
            if (isHidden && quizStudentAiTopic) quizStudentAiTopic.focus();
        });
    }

    if (quizStudentAiForm) {
        quizStudentAiForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const topic = quizStudentAiTopic ? quizStudentAiTopic.value.trim() : '';
            if (!topic) return;
            const count = parseInt(quizStudentAiCount ? quizStudentAiCount.value : '10', 10) || 10;
            const subObj = dataStore.getSubjectById(currentSelectedSubject, getActiveDeptParam(), getActiveStageParam());
            const subName = subObj ? subObj.name : '';
            const { model, headers } = getActiveAiConfig();

            if (quizStudentAiGenBtn) {
                quizStudentAiGenBtn.disabled = true;
                quizStudentAiGenBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> چاڤەڕێ بە...';
            }

            try {
                const resp = await fetch('/api/gemini/generate-study-items', {
                    method: 'POST',
                    headers,
                    body: JSON.stringify({
                        mode: 'quizzes',
                        action: 'generate',
                        subject: subName,
                        grade: String(pola),
                        departmentId: getActiveDeptParam() || '',
                        stage: getActiveStageParam() || '',
                        chapter: topic,
                        lang: currentLanguage,
                        count,
                        topicNotes: topic,
                        model
                    })
                });
                const data = await resp.json().catch(() => ({}));
                if (!resp.ok || !data.success || !Array.isArray(data.items) || data.items.length === 0) {
                    throw new Error(data.error || `HTTP ${resp.status}`);
                }

                const aiKey = getAiSubjectKey();
                const batchId = 'ai_quiz_' + Date.now();
                const createdQuizzes = data.items.map((item, idx) => ({
                    id: `${batchId}_${idx}`,
                    teacherId: 'ai_practice',
                    teacherName: 'AI تاقیکرن ✨',
                    grade: String(pola),
                    departmentId: getActiveDeptParam() || '',
                    stage: getActiveStageParam() || '',
                    subject: currentSelectedSubject,
                    chapter: item.chapter || topic,
                    question: item.question || '',
                    options: Array.isArray(item.options) ? item.options.slice(0, 4) : [],
                    correctIndex: typeof item.correctIndex === 'number' ? item.correctIndex : 0,
                    explanation: item.explanation || '',
                    lang: currentLanguage,
                    createdAt: Date.now()
                })).filter(q => q.question && q.options.length >= 2);

                aiPracticeQuizzes[aiKey] = [...createdQuizzes, ...(aiPracticeQuizzes[aiKey] || [])];
                quizCurrentIndex = 0;
                quizShowResult = false;
                if (quizStudentAiBox) quizStudentAiBox.style.display = 'none';
                renderQuizzesSection();
                notifyUser(`${createdQuizzes.length} پرسیارێن هەلبژارتن ب AI هاتنە دانان! ✨`, 'success');
            } catch (err) {
                notifyUser(formatAiError(err.message), 'error');
            } finally {
                if (quizStudentAiGenBtn) {
                    quizStudentAiGenBtn.disabled = false;
                    quizStudentAiGenBtn.innerHTML = '<i class="fas fa-bolt"></i> چێبکە';
                }
            }
        });
    }

    // ==========================================
    // SECTION 6: ASK AI (بەشێ پرسیارکرن ژ AI)
    // ==========================================
    function getStarterPromptsForSubject(subName) {
        const ctx = getGradeContextLabel();
        if (currentLanguage === 'en') {
            return [
                `Summarize the key concepts of ${subName} for ${ctx}.`,
                `Create 3 multiple-choice questions with answers about ${subName}.`,
                `Give a clear practical example for ${subName}.`
            ];
        }
        if (currentLanguage === 'ar') {
            return [
                `اشرح أهم نقاط مادة ${subName} للصف ${ctx} بإيجاز.`,
                `أنشئ 3 أسئلة اختيار من متعدد مع الإجابات في مادة ${subName}.`,
                `أعطِ مثالاً عملياً مبسطاً في مادة ${subName}.`
            ];
        }
        if (currentLanguage === 'syr') {
            return [
                `ܦܫܩ ܢܘܩ̈ܙܐ ܪ̈ܝܫܝܐ ܕ${subName} ܠ${ctx}.`,
                `ܥܒܕ ٣ ܫܘܐܠ̈ܐ ܥܡ ܦܘܢܝ̈ܐ ܡܢ ${subName}.`,
                `ܗܒ ܛܘܦܣܐ ܦܫܝܛܐ ܡܢ ${subName}.`
            ];
        }
        return [
            `گرنگترین خالێن ${subName} بۆ ${ctx} ب کورتی شەرح بکە.`,
            `٣ پرسیارێن هەلبژارتن دگەل بەرسڤان ژ بابەتێ ${subName} چێبکە.`,
            `نموونەیەکا کرداری یا ${subName} ب شێوازەکێ سادە ڕوون بکە.`
        ];
    }

    function renderAskAiMessages() {
        if (!askAiMessagesEl) return;
        const subObj = dataStore.getSubjectById(currentSelectedSubject, getActiveDeptParam(), getActiveStageParam());
        const subName = getLocalizedSubjectObjName(subObj);

        if (askAiHistory.length === 0) {
            const welcomeByLang = {
                en: `Hello! I am your AI Tutor for <strong>${escapeHtml(subName)}</strong> (${escapeHtml(getGradeContextLabel())}). Ask any question below.`,
                ar: `مرحباً! أنا المعلم الذكي لمادة <strong>${escapeHtml(subName)}</strong> (${escapeHtml(getGradeContextLabel())}). اكتب سؤالك بالأسفل وسأشرحه لك ببساطة.`,
                syr: `ܫܠܡܐ! ܐܢܐ ܡܠܦܢܐ ܕAI ܕ${escapeHtml(subName)} (${escapeHtml(getGradeContextLabel())}). ܟܬܘܒ ܫܘܐܠܟ ܠܬܚܬ.`,
                ku_so: `سڵاو! من مامۆستای AI ی بابەتی <strong>${escapeHtml(subName)}</strong> م بۆ <strong>${escapeHtml(getGradeContextLabel())}</strong>. هەر پرسیارێکت هەیە لێرە بینووسە.`
            };
            askAiMessagesEl.innerHTML = `
                <div class="ai-msg assistant">
${welcomeByLang[currentLanguage] || `سڵاڤ! ئەز مامۆستایێ AI یێ بابەتێ <strong>${escapeHtml(subName)}</strong> مە بۆ <strong>${escapeHtml(getGradeContextLabel())}</strong>.\nهەر پرسیارەک یان بابەتەکێ ب زەحمەت تە هەبیت، ل خوارێ بنڤیسە داکو ب ساناهی بۆ تە شەرح بکەم.`}
                </div>
            `;
            return;
        }

        askAiMessagesEl.innerHTML = askAiHistory.map(m => {
            const cls = m.role === 'user' ? 'user' : (m.role === 'error' ? 'error' : 'assistant');
            return `<div class="ai-msg ${cls}">${escapeHtml(m.text)}</div>`;
        }).join('');
        askAiMessagesEl.scrollTop = askAiMessagesEl.scrollHeight;
    }

    function renderAskAiSection() {
        const subObj = dataStore.getSubjectById(currentSelectedSubject, getActiveDeptParam(), getActiveStageParam());
        const subName = getLocalizedSubjectObjName(subObj);
        const { modelLabel } = getActiveAiConfig();
        if (askAiContextLabel) {
            askAiContextLabel.textContent = `${gt('aiTutorPrefix')} (${subName}) • ${gt('modelLabel')}: ${modelLabel}`;
        }
        if (askAiStarterChips) {
            const starters = getStarterPromptsForSubject(subName);
            askAiStarterChips.innerHTML = starters.map(txt => `
                <button type="button" class="ai-chip-btn">${escapeHtml(txt)}</button>
            `).join('');
            askAiStarterChips.querySelectorAll('.ai-chip-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    if (askAiInput) askAiInput.value = btn.textContent;
                    sendAskAiQuestion(btn.textContent);
                });
            });
        }
        renderAskAiMessages();
    }

    async function sendAskAiQuestion(rawQuestion) {
        const question = String(rawQuestion || '').trim();
        if (!question || isAskAiSending) return;

        const subObj = dataStore.getSubjectById(currentSelectedSubject, getActiveDeptParam(), getActiveStageParam());
        const subName = getLocalizedSubjectObjName(subObj);
        const langDescMap = {
            ku_ba: 'Badini Kurdish in Arabic script',
            ku_so: 'Sorani Kurdish in Arabic script',
            ar: 'Modern Standard Arabic',
            en: 'English',
            syr: 'Syriac / Sureth (ܣܘܪܝܝܐ)'
        };
        const langName = langDescMap[currentLanguage] || getLangLabelSafe(currentLanguage);
        const { model, headers } = getActiveAiConfig();

        askAiHistory.push({ role: 'user', text: question });
        if (askAiInput) askAiInput.value = '';
        renderAskAiMessages();

        isAskAiSending = true;
        if (askAiSendBtn) {
            askAiSendBtn.disabled = true;
            askAiSendBtn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> ${escapeHtml(gt('waitMsg'))}`;
        }

        try {
            const systemInstructionText = [
                `You are an expert, supportive curriculum tutor teaching "${subName}" for "${getGradeContextLabel()}".`,
                `Reply clearly, accurately, and concisely in ${langName}.`,
                `Explain step-by-step for students, using clear bullet points or simple formulas when helpful.`
            ].join(' ');

            const conversationContents = askAiHistory
                .filter(m => m.role === 'user' || m.role === 'model')
                .slice(-10)
                .map(m => ({
                    role: m.role === 'user' ? 'user' : 'model',
                    parts: [{ text: m.text }]
                }));

            const resp = await fetch(`/api/gemini/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
                method: 'POST',
                headers,
                body: JSON.stringify({
                    systemInstruction: { parts: [{ text: systemInstructionText }] },
                    contents: conversationContents,
                    generationConfig: { maxOutputTokens: 1400 }
                })
            });

            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                const serverErr = (data && data.error && data.error.message) || `HTTP ${resp.status}`;
                throw new Error(serverErr);
            }

            const answerText = data?.candidates?.[0]?.content?.parts
                ?.map(p => p?.text || '')
                .join('')
                .trim();

            if (!answerText) {
                throw new Error('Empty AI response.');
            }

            askAiHistory.push({ role: 'model', text: answerText });
        } catch (err) {
            askAiHistory.push({ role: 'error', text: formatAiError(err?.message || '') });
        } finally {
            isAskAiSending = false;
            if (askAiSendBtn) {
                askAiSendBtn.disabled = false;
                askAiSendBtn.innerHTML = `<i class="fas fa-paper-plane"></i> ${escapeHtml(gt('sendBtn'))}`;
            }
            renderAskAiMessages();
        }
    }

    if (askAiForm) {
        askAiForm.addEventListener('submit', (e) => {
            e.preventDefault();
            sendAskAiQuestion(askAiInput ? askAiInput.value : '');
        });
    }

    if (askAiInput) {
        askAiInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendAskAiQuestion(askAiInput.value);
            }
        });
    }

    if (askAiClearBtn) {
        askAiClearBtn.addEventListener('click', () => {
            askAiHistory = [];
            renderAskAiMessages();
        });
    }

    // ==========================================
    // DOCUMENT VIEWER & VIDEO PLAYER MODALS
    // ==========================================
    function openDocumentModal(item, teacher) {
        currentViewingDocItem = item;
        currentViewingDocTeacher = teacher || { name: item.teacherName || 'مامۆستا' };
        const canDownload = canManageOrDownload();

        if (docModalTitle) docModalTitle.textContent = item.title || 'پەڕاو';
        if (docModalTeacher) docModalTeacher.innerHTML = `<i class="fas fa-chalkboard-teacher"></i> ${escapeHtml(currentViewingDocTeacher.name)}`;
        if (docModalSize) docModalSize.innerHTML = item.fileSize ? `<i class="fas fa-weight-hanging"></i> ${escapeHtml(item.fileSize)}` : '';
        if (docModalDownload) {
            docModalDownload.href = canDownload ? (item.fileUrl || '#') : '#';
            docModalDownload.style.display = canDownload ? 'inline-flex' : 'none';
        }
        if (docModalFullscreenBtn) docModalFullscreenBtn.style.display = canDownload ? 'inline-flex' : 'none';
        if (docModalGdriveSave) docModalGdriveSave.style.display = canDownload ? 'inline-flex' : 'none';

        const type = (item.fileType || (isHtmlLesson(item) ? 'html' : 'pdf')).toLowerCase();
        if (docModalBadge) {
            docModalBadge.className = `format-tag ${type}`;
            docModalBadge.textContent = type.toUpperCase();
        }

        if (!canDownload) {
            docViewport.oncontextmenu = () => false;
            docViewport.style.userSelect = 'none';
        } else {
            docViewport.oncontextmenu = null;
            docViewport.style.userSelect = '';
        }

        if (type === 'html') {
            docViewport.innerHTML = '';
            const rawHtml = dataStore.getHtmlContentFromItem(item);
            const iframe = document.createElement('iframe');
            iframe.style.width = '100%';
            iframe.style.height = '640px';
            iframe.style.border = 'none';
            iframe.style.background = '#ffffff';
            iframe.setAttribute('allowfullscreen', 'true');
            iframe.setAttribute('allow', 'fullscreen; autoplay; microphone; clipboard-write; encrypted-media');
            if (!canDownload) {
                iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms');
            }
            if (window.CloudflareLessons && typeof window.CloudflareLessons.attachProxyLoadBridge === 'function') {
                window.CloudflareLessons.attachProxyLoadBridge(iframe);
            }
            if (rawHtml) {
                iframe.srcdoc = (window.CloudflareLessons && typeof window.CloudflareLessons.prepareHtmlForPreview === 'function')
                    ? window.CloudflareLessons.prepareHtmlForPreview(rawHtml, item.fileUrl)
                    : rawHtml;
                docViewport.appendChild(iframe);
            } else if (item.fileUrl && /^https?:\/\//i.test(item.fileUrl)) {
                iframe.src = item.fileUrl;
                docViewport.appendChild(iframe);
                const loadHtmlIntoSrcdoc = async () => {
                    try {
                        const r = await fetch(item.fileUrl, { mode: 'cors' });
                        if (!r.ok) return;
                        const fetchedHtml = await r.text();
                        if (!fetchedHtml) return;
                        iframe.removeAttribute('src');
                        iframe.srcdoc = (window.CloudflareLessons && typeof window.CloudflareLessons.prepareHtmlForPreview === 'function')
                            ? window.CloudflareLessons.prepareHtmlForPreview(fetchedHtml, item.fileUrl)
                            : fetchedHtml;
                    } catch (e) {}
                };
                if (navigator.onLine === false) {
                    loadHtmlIntoSrcdoc();
                } else if (window.CloudflareLessons && typeof window.CloudflareLessons.checkServerGeminiProxy === 'function') {
                    window.CloudflareLessons.checkServerGeminiProxy().then(async (proxyOk) => {
                        if (!proxyOk) return;
                        await loadHtmlIntoSrcdoc();
                    });
                }
            } else {
                iframe.srcdoc = `<div style="padding:36px; text-align:center; font-family:sans-serif;"><h2>${escapeHtml(item.title)}</h2><p>${escapeHtml(item.description || '')}</p></div>`;
                docViewport.appendChild(iframe);
            }

            if (canDownload && docModalFullscreenBtn) {
                docModalFullscreenBtn.onclick = () => {
                    const box = docModal ? docModal.querySelector('.doc-content-box') : null;
                    if (document.fullscreenElement) {
                        document.exitFullscreen().catch(() => {});
                    } else if (box && box.requestFullscreen) {
                        box.requestFullscreen().catch(() => {});
                    }
                };
            }
        } else if (type === 'pptx') {
            if (item.fileUrl && /^https?:\/\//i.test(item.fileUrl)) {
                const embedUrl = `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(item.fileUrl)}`;
                docViewport.innerHTML = `<iframe src="${embedUrl}" style="width:100%; height:640px; border:none; background:#ffffff;" allowfullscreen></iframe>`;
            } else {
                docViewport.innerHTML = `<div style="padding:32px; color:#fff; text-align:center;"><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.description || '')}</p></div>`;
            }
        } else if (type === 'image') {
            const imgSrc = item.fileData || item.fileUrl || '';
            docViewport.innerHTML = `<div style="padding:18px; text-align:center;"><img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(item.title)}" style="max-width:100%; max-height:75vh; border-radius:10px;"></div>`;
        } else {
            const pdfSrc = item.fileData || item.fileUrl || 'https://raw.githubusercontent.com/mozilla/pdf.js/ba2edeae/examples/learning/helloworld.pdf';
            const pdfParams = canDownload ? '#toolbar=1' : '#toolbar=0&navpanes=0&scrollbar=1';
            docViewport.innerHTML = `<iframe src="${escapeHtml(pdfSrc)}${pdfParams}" style="width:100%; height:600px; border:none; background:#ffffff;" allowfullscreen></iframe>`;
            if (docModalFullscreenBtn && canDownload) {
                docModalFullscreenBtn.onclick = () => {
                    const box = docModal ? docModal.querySelector('.doc-content-box') : null;
                    if (document.fullscreenElement) {
                        document.exitFullscreen().catch(() => {});
                    } else if (box && box.requestFullscreen) {
                        box.requestFullscreen().catch(() => {});
                    }
                };
            }
        }

        docModal.classList.add('open');
        if (currentViewingDocTeacher.id) {
            dataStore.incrementViews(currentViewingDocTeacher.id, item.id, 'malzama');
        }
    }

    if (closeDocBtn) {
        closeDocBtn.addEventListener('click', () => {
            docModal.classList.remove('open');
            docViewport.innerHTML = '';
        });
    }

    if (docModalGdriveSave) {
        docModalGdriveSave.addEventListener('click', async () => {
            if (!currentViewingDocItem) return;
            if (!window.GoogleDriveService) {
                notifyUser('گووگڵ درایڤ ئامادە نییە.', 'error');
                return;
            }
            if (!window.GoogleDriveService.getAccessToken()) {
                try {
                    await window.GoogleDriveService.signInWithGoogle();
                } catch (e) {
                    notifyUser('پەیوەستبوون ب Google Drive سەرکەوتوو نەبوو.', 'error');
                    return;
                }
            }
            const item = currentViewingDocItem;
            const teacher = currentViewingDocTeacher || { name: 'مامۆستا' };
            try {
                const html = item.htmlContent || `<h1>${escapeHtml(item.title)}</h1><p>${escapeHtml(item.description || '')}</p>`;
                await window.GoogleDriveService.uploadFile({
                    name: `${item.title}.html`,
                    content: html,
                    mimeType: 'text/html'
                });
                notifyUser(`(${item.title}) ل Google Drive هاتە پاراستن!`, 'success');
            } catch (err) {
                notifyUser('هەڵە د پاراستنێ دا ل Drive: ' + err.message, 'error');
            }
        });
    }

    function openVideoModal(video) {
        if (navigator.onLine === false) {
            const offlineMsg = (window.TPPwaManager && typeof window.TPPwaManager.getVideoOfflineNotice === 'function')
                ? window.TPPwaManager.getVideoOfflineNotice()
                : 'ڤیدیۆ ژ دابەزاندنا ئوفلاین هاتینە لادان. بۆ تەماشاکرنا ڤیدیۆیان پێدڤی ب ئینتەرنێتێ هەیە.';
            notifyUser(offlineMsg, 'info');
            return;
        }
        const yId = dataStore.getYoutubeId(video.youtubeUrl);
        if (!yId) return;
        if (modalVideoTitle) modalVideoTitle.textContent = video.title;
        if (modalVideoChapter) modalVideoChapter.textContent = video.chapter || '';
        if (youtubeIframe) youtubeIframe.src = `https://www.youtube.com/embed/${yId}?autoplay=1&enablejsapi=1`;
        if (videoModal) videoModal.classList.add('open');
        dataStore.incrementViews(video.teacherId, video.id, 'video');
    }

    if (closePlayerBtn) {
        closePlayerBtn.addEventListener('click', () => {
            videoModal.classList.remove('open');
            if (youtubeIframe) youtubeIframe.src = '';
        });
    }

    [docModal, videoModal].forEach(modal => {
        if (modal) {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    modal.classList.remove('open');
                    if (docViewport && modal === docModal) docViewport.innerHTML = '';
                    if (youtubeIframe && modal === videoModal) youtubeIframe.src = '';
                }
            });
        }
    });

    // ==========================================
    // LANGUAGE FILTERING & LIVE LISTENERS
    // ==========================================
    function updateLanguageUI(lang) {
        currentLanguage = window.normalizeLangCode ? window.normalizeLangCode(lang, 'ku_ba') : (lang || 'ku_ba');
        langPills.forEach(p => p.classList.toggle('active', p.getAttribute('data-lang') === currentLanguage));
        syncGradeBannerHeader();
        syncGradeAuthUI();
        if (currentSelectedSubject) {
            const subObj = dataStore.getSubjectById(currentSelectedSubject, getActiveDeptParam(), getActiveStageParam());
            const subName = getLocalizedSubjectObjName(subObj);
            if (activeSubjectTitle && subObj) activeSubjectTitle.textContent = subName;
            if (activeSubjectSub && subObj) {
                activeSubjectSub.textContent = `${getGradeContextLabel()} • ${getLangLabelSafe(currentLanguage)}`;
            }
            if (currentActiveTab && sectionPageTitle) {
                sectionPageTitle.textContent = getSectionMeta(currentActiveTab).title;
            }
            if (sectionPageSubtitle && subObj) {
                sectionPageSubtitle.textContent = `${subName} • ${getGradeContextLabel()} • ${getLangLabelSafe(currentLanguage)}`;
            }
            refreshAllSubjectPanels();
        } else {
            renderSubjectsGrid();
        }
    }

    langPills.forEach(pill => {
        pill.addEventListener('click', () => {
            const lang = pill.getAttribute('data-lang');
            if (typeof window.switchAppLanguage === 'function') {
                window.switchAppLanguage(lang);
            } else {
                dataStore.setActiveLanguage(lang);
                updateLanguageUI(lang);
            }
            if (window.CloudflareLessons) {
                window.CloudflareLessons.saveUserSettingsToServer({ lang });
            }
        });
    });

    window.addEventListener('languageChanged', (e) => {
        if (e.detail && e.detail.lang) updateLanguageUI(e.detail.lang);
    });
    window.addEventListener('parwardaAuthChanged', () => {
        syncGradeAuthUI();
        if (!currentSelectedSubject) renderSubjectsGrid();
    });
    function syncSyncedBranchFromAccount() {
        if (!isTrackGrade() || userInteractedBranch) return;
        const syncedBr = (typeof dataStore.getStudentHighBranch === 'function')
            ? dataStore.getStudentHighBranch(pola)
            : '';
        if (syncedBr === 'scientific' || syncedBr === 'literary') {
            currentBranch = syncedBr;
            hasExplicitBranchChoice = true;
            if (branchChoiceModal) branchChoiceModal.classList.remove('open');
        }
    }

    window.addEventListener('parwardaSettingsApplied', () => {
        syncSyncedBranchFromAccount();
        if (isUnivMode() && !initialUniParam && !initialDeptParam && !isExplicitReset && !userInteractedUniv && !currentSelectedSubject) {
            if (typeof dataStore.getStudentUnivSelection === 'function') {
                const savedSel = dataStore.getStudentUnivSelection();
                if (savedSel && (savedSel.deptId || savedSel.uniId)) {
                    currentDeptId = savedSel.deptId || '';
                    currentUniId = savedSel.uniId || '';
                    currentStage = currentDeptId ? (savedSel.stage || '') : '';
                    showSubjectsView(false);
                }
            }
        } else if (currentSelectedSubject) {
            refreshAllSubjectPanels();
        } else {
            renderSubjectsGrid();
        }
    });
    window.addEventListener('highSchoolBranchChanged', () => {
        syncSyncedBranchFromAccount();
        if (!currentSelectedSubject) renderSubjectsGrid();
    });
    window.addEventListener('teachersUpdated', () => {
        if (currentSelectedSubject) refreshAllSubjectPanels();
        else renderSubjectsGrid();
    });
    window.addEventListener('teachersPinChanged', () => {
        if (currentSelectedSubject) refreshAllSubjectPanels();
    });
    window.addEventListener('subjectsPinChanged', () => {
        if (!currentSelectedSubject) renderSubjectsGrid();
    });
    window.addEventListener('educational-content-changed', () => {
        if (currentSelectedSubject) refreshAllSubjectPanels();
        else renderSubjectsGrid();
    });
    window.addEventListener('cloudflareLessonsUpdated', () => {
        if (currentSelectedSubject) {
            renderMalzamaSection();
            renderAiExplainSection();
        } else if (isUnivMode() && currentDeptId) {
            renderSubjectsGrid();
        }
    });

    window.addEventListener('popstate', () => {
        const params = new URLSearchParams(window.location.search);
        if (isUnivMode()) {
            currentDeptId = params.get('dept') || '';
            currentUniId = params.get('uni') || '';
            if (currentDeptId && !currentUniId && typeof dataStore.getUniversityDepartmentById === 'function') {
                const inferred = dataStore.getUniversityDepartmentById(currentDeptId);
                if (inferred && inferred.universityId) currentUniId = inferred.universityId;
            }
            currentStage = params.get('stage') || '';
        } else if (isTrackGrade()) {
            const br = params.get('branch');
            if (br === 'scientific' || br === 'literary') {
                currentBranch = br;
                hasExplicitBranchChoice = true;
            }
        }
        syncGradeBannerHeader();
        const sub = params.get('subject');
        const tab = params.get('tab');
        const teacherId = params.get('teacher');
        if (sub && sub !== 'all') {
            openSubjectWorkspace(sub, tab || (teacherId ? 'teachers' : null), false);
            if (teacherId) {
                const t = dataStore.getTeacherById(teacherId);
                if (t) {
                    selectedDetailTeacher = t;
                    renderTeachersSection();
                }
            }
        } else {
            showSubjectsView(false);
        }
    });

    // ==========================================
    // INITIAL BOOTSTRAP
    // ==========================================
    langPills.forEach(p => p.classList.toggle('active', p.getAttribute('data-lang') === currentLanguage));

    if (currentSelectedSubject) {
        const bootTab = initialTabParam || (initialTeacherParam ? 'teachers' : null);
        openSubjectWorkspace(currentSelectedSubject, bootTab, false);
        if (initialTeacherParam) {
            const t = dataStore.getTeacherById(initialTeacherParam);
            if (t) {
                selectedDetailTeacher = t;
                renderTeachersSection();
            }
        }
    } else {
        showSubjectsView(false);
        openBranchChoiceModalIfNeeded();
    }

    if (window.CloudflareLessons && typeof window.CloudflareLessons.fetchLessons === 'function') {
        window.CloudflareLessons.fetchLessons().catch(() => {});
    }
});
