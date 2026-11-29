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
    let quizTeacherFilter = 'all';
    let examsTeacherFilter = 'all';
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
    let askAiPendingAttachments = [];
    let aiPracticeFlashcards = {};
    let aiPracticeQuizzes = {};
    let aiExplainOutputs = {};
    let aiSummaryOutputs = {};
    let customSectionsList = [];
    let customSectionItemsMap = {};
    let customSectionUiState = {};
    let subjectSummariesExtra = [];
    let currentViewingDocItem = null;
    let currentViewingDocTeacher = null;
    let contentSortPrefs = {};
    try {
        const rawSortPrefs = localStorage.getItem('tp_content_sort_prefs_v1');
        const parsedSortPrefs = rawSortPrefs ? JSON.parse(rawSortPrefs) : {};
        if (parsedSortPrefs && typeof parsedSortPrefs === 'object' && !Array.isArray(parsedSortPrefs)) {
            contentSortPrefs = parsedSortPrefs;
        }
    } catch (e) {}
    let reorderSession = null;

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
            tabTeachers: 'ڤیدیویێن مامۆستایێن بابەتی', tabMalzama: 'مەلزەمە', tabAiExplain: 'شەرحکرن ب AI', tabSummary: 'کورتیا بابەتی', tabExams: 'پرسیار و ئەزموونێن گشتی', tabFlashcards: 'فلاش کارت', tabQuizzes: 'بەشێ هەلبژارتن', tabAskAi: 'پرسیارکرن ژ AI',
            summaryDesc: 'پوختە، کورتیا گرنگ و خالێن سەرەکیێن ڤی بابەتی',
            examsDesc: 'پرسیارێن وەزاری، نموونێن ئەزموونان و تاقیکرنێن گشتی',
            noSummarySection: 'نوکە چ کورتی بۆ ڤی بابەتی د ڤی زمانی دا نینن. تۆ دشێی ب AI کورتیا وی چێبکەی!',
            noExamsSection: 'نوکە چ پرسیار و ئەزموونێن گشتی بۆ ڤی بابەتی د ڤی زمانی دا نینن.',
            aiSummaryBtn: 'کورتکرن ب AI', aiSummaryBoxTitle: 'چێکرنا کورتیا بابەتی ب AI', aiSummaryTopicPh: 'ناڤێ بەشی یان بابەتی بۆ کورتکرنێ...',
            addSummaryBtn: 'زێدەکرنا کورتیێ', addExamBtn: 'زێدەکرنا پرسیار / ئەزموونێ',
            adminCustomBarLabel: 'رێڤەبرنا بەشێن زێدەکری (بتنێ ئەدمین)', addCustomSectionBtn: 'زێدەکرنا بەشەکی نوو', editCustomSectionBtn: 'گۆڕینا بەشی',
            modeFlashcards: 'وەکی فلاش کارتان (Flashcards 3D)', modeQuizzes: 'وەکی بەشێ هەلبژارتن (Quizzes)', modeSummary: 'وەکی کورتیا بابەتی (Summary)', modeMalzama: 'وەکی مەلزەمە و فایلان (Files)',
            sectionNameLabel: 'ناڤێ بەشی', sectionModeLabel: 'شێوازێ کارکرنا بەشی (وەکی کیش بەشی بیت؟)', sectionScopeLabel: 'کێڤە دیار ببیت؟',
            scopeSubject: 'بتنێ د ڤی بابەتی دا', scopeGrade: 'د هەموو بابەتێن ڤێ پۆلێ دا', scopeGlobal: 'د هەموو بابەت و پۆلان دا',
            sectionIconLabel: 'ئایکۆن', sectionColorLabel: 'ڕەنگ', saveSectionBtn: 'تۆمارکرن', deleteSectionConfirm: 'تۆ پشتراستی دێ ڤی بەشی ژێبەی؟',
            noCustomItems: 'هێشتا چ ناڤەرۆک د ڤی بەشی دا نەهاتیە زێدەکرن.', addItemBtn: 'زێدەکرنا ناڤەرۆکێ',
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
            noSubjectsYet: 'هێشتا چ بابەت نەهاتینە زێدەکرن.',
            profileBtn: 'پڕۆفایل',
            copyProfileLinkTitle: 'کۆپیکرنا لینکێ پڕۆفایلی مامۆستای',
            profileLinkCopied: 'لینکێ پڕۆفایلێ مامۆستای هاتە کۆپیکرن! 🔗',
            teacherSearchPh: 'ل ناڤێ مامۆستای بگەڕە داکو ئێکسەر بهێت و پین بکەی...',
            teacherSearchEmpty: 'چ مامۆستا ب ڤی ناڤی نەهاتنە دیتن',
            clearSearchBtn: 'پاقژکرن',
            sortBookShort: 'دیڤ کتێبێ (بەش بەشە)',
            sortNewest: 'دوماهیک ل سەری',
            sortOldest: 'دوماهیک ل بنی',
            pinItem: 'پین',
            pinnedItem: 'پین کریە',
            pinItemOn: 'هاتە پین کرن ل سەری! 📌',
            pinItemOff: 'پین هاتە لادان.',
            pinnedGroupTitle: 'تشتێن پین کری یێن من',
            reorderStart: 'ڕێکخستن (کتێب)',
            reorderSave: 'خەزنکرن',
            reorderCancel: 'لادان',
            reorderHint: 'کلیکێ ل سەر دوگمەیان بکە یان کارتێ بڕاکێشە (سەری / نیڤەکێ / بنی / ژمارە) و پاش خەزن بکە داکو دەڤ هەمییان وەسا بیت.',
            reorderSaved: 'ڕێزبەندیا کتێبێ بۆ هەموو قوتابی و مامۆستایان هاتە خەزنکرن! ✅',
            moveTop: 'سەری',
            moveMid: 'نیڤەکێ',
            moveBot: 'بنی',
            moveUp: 'سەرڤە',
            moveDown: 'خارڤە',
            movePosTitle: 'ژمارا ڕێزبەندیێ',
            chapterOther: 'بابەتێن گشتی',
            lockedOtherTeacher: 'یێ مامۆستایەکی دیە'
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
            tabTeachers: 'ڤیدیۆکانی مامۆستایانی وانە', tabMalzama: 'مەلزەمە', tabAiExplain: 'شیکردنەوە بە AI', tabSummary: 'کورتەی وانە', tabExams: 'پرسیار و ئەزموونە گشتییەکان', tabFlashcards: 'فلاش کارت', tabQuizzes: 'بەشی هەڵبژاردن', tabAskAi: 'پرسیارکردن لە AI',
            summaryDesc: 'پوختە و خاڵە سەرەکییەکانی ئەم وانەیە',
            examsDesc: 'پرسیارە وزارییەکان و نموونەی تاقیکردنەوە گشتییەکان',
            noSummarySection: 'لە ئێستادا هیچ کورتەیەک بۆ ئەم وانەیە بەم زمانە نییە. دەتوانیت بە AI دروستی بکەیت!',
            noExamsSection: 'لە ئێستادا هیچ پرسیار و ئەزموونێکی گشتی بۆ ئەم وانەیە بەم زمانە نییە.',
            aiSummaryBtn: 'کورتکردنەوە بە AI', aiSummaryBoxTitle: 'دروستکردنی کورتەی وانە بە AI', aiSummaryTopicPh: 'ناوی بەش یان بابەت بنووسە بۆ کورتکردنەوە...',
            addSummaryBtn: 'زیادکردنی کورتە', addExamBtn: 'زیادکردنی پرسیار / ئەزموون',
            adminCustomBarLabel: 'بەڕێوەبردنی بەشە زیادکراوەکان (تەنها ئەدمین)', addCustomSectionBtn: 'زیادکردنی بەشێکی نوێ', editCustomSectionBtn: 'گۆڕینی بەش',
            modeFlashcards: 'وەک فلاش کارت (Flashcards 3D)', modeQuizzes: 'وەک بەشی هەڵبژاردن (Quizzes)', modeSummary: 'وەک کورتەی وانە (Summary)', modeMalzama: 'وەک مەلزەمە و فایل (Files)',
            sectionNameLabel: 'ناوی بەش', sectionModeLabel: 'شێوازی کارکردنی بەش (وەک کام بەشە بێت؟)', sectionScopeLabel: 'لە کوێ دەربکەوێت؟',
            scopeSubject: 'تەنها لەم وانەیەدا', scopeGrade: 'لە هەموو وانەکانی ئەم پۆلەدا', scopeGlobal: 'لە هەموو وانە و پۆلەکاندا',
            sectionIconLabel: 'ئایکۆن', sectionColorLabel: 'ڕەنگ', saveSectionBtn: 'تۆمارکردن', deleteSectionConfirm: 'دڵنیایت دەتەوێت ئەم بەشە بسڕیتەوە؟',
            noCustomItems: 'هێشتا هیچ ناوەڕۆکێک بۆ ئەم بەشە زیاد نەکراوە.', addItemBtn: 'زیادکردنی ناوەڕۆک',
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
            noSubjectsYet: 'هێشتا هیچ وانەیەک زیاد نەکراوە.',
            profileBtn: 'پرۆفایل',
            copyProfileLinkTitle: 'کۆپیکردنی لینکی پرۆفایلی مامۆستا',
            profileLinkCopied: 'لینکی پرۆفایلی مامۆستا کۆپی کرا! 🔗',
            teacherSearchPh: 'بەدوای ناوی مامۆستادا بگەڕێ تا یەکسەر دەربکەوێت و پینی بکەیت...',
            teacherSearchEmpty: 'هیچ مامۆستایەک بەم ناوە نەدۆزرایەوە',
            clearSearchBtn: 'سڕینەوە',
            sortBookShort: 'بەپێی کتێب (بەش بەش)',
            sortNewest: 'نوێترین لە سەرەوە',
            sortOldest: 'نوێترین لە خوارەوە',
            pinItem: 'پین',
            pinnedItem: 'پین کراوە',
            pinItemOn: 'لە سەرەوە پین کرا! 📌',
            pinItemOff: 'پین لابرا.',
            pinnedGroupTitle: 'بابەتە پینکراوەکانی من',
            reorderStart: 'ڕێکخستن (کتێب)',
            reorderSave: 'پاشەکەوتکردن',
            reorderCancel: 'پاشگەزبوونەوە',
            reorderHint: 'بە دوگمەکان یان ڕاکێشان شوێنی بابەتەکان بگۆڕە (سەرەوە / ناوەڕاست / خوارەوە / ژمارە) و پاشان پاشەکەوتی بکە بۆ هەمووان.',
            reorderSaved: 'ڕێزبەندیی کتێب بۆ هەموو قوتابی و مامۆستایان پاشەکەوت کرا! ✅',
            moveTop: 'سەرەوە',
            moveMid: 'ناوەڕاست',
            moveBot: 'خوارەوە',
            moveUp: 'بۆ سەرەوە',
            moveDown: 'بۆ خوارەوە',
            movePosTitle: 'ژمارەی ڕێزبەندی',
            chapterOther: 'بابەتە گشتییەکان',
            lockedOtherTeacher: 'هی مامۆستایەکی ترە'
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
            tabTeachers: 'فيديوهات معلمي المادة', tabMalzama: 'الملازم', tabAiExplain: 'الشرح بالذكاء الاصطناعي', tabSummary: 'ملخص المادة', tabExams: 'الأسئلة والامتحانات العامة', tabFlashcards: 'البطاقات', tabQuizzes: 'الاختبارات', tabAskAi: 'اسأل AI',
            summaryDesc: 'أهم الملخصات والنقاط الجوهرية لهذه المادة',
            examsDesc: 'الأسئلة الوزارية ونماذج الامتحانات العامة',
            noSummarySection: 'لا توجد ملخصات لهذه المادة بهذه اللغة حالياً. يمكنك التلخيص بالذكاء الاصطناعي!',
            noExamsSection: 'لا توجد أسئلة أو امتحانات عامة لهذه المادة بهذه اللغة حالياً.',
            aiSummaryBtn: 'تلخيص بالذكاء الاصطناعي', aiSummaryBoxTitle: 'إنشاء ملخص للمادة بالذكاء الاصطناعي', aiSummaryTopicPh: 'اكتب اسم الفصل أو الموضوع لتلخيصه...',
            addSummaryBtn: 'إضافة ملخص', addExamBtn: 'إضافة سؤال / امتحان',
            adminCustomBarLabel: 'إدارة الأقسام المضافة (للمشرف فقط)', addCustomSectionBtn: 'إضافة قسم جديد', editCustomSectionBtn: 'تعديل القسم',
            modeFlashcards: 'بنفس نظام البطاقات (Flashcards 3D)', modeQuizzes: 'بنفس نظام الاختبارات (Quizzes)', modeSummary: 'بنفس نظام الملخصات (Summary)', modeMalzama: 'بنفس نظام الملازم والملفات (Files)',
            sectionNameLabel: 'اسم القسم', sectionModeLabel: 'نمط عمل القسم (يشبه أي قسم؟)', sectionScopeLabel: 'أين يظهر؟',
            scopeSubject: 'في هذه المادة فقط', scopeGrade: 'في جميع مواد هذا الصف', scopeGlobal: 'في جميع المواد والصفوف',
            sectionIconLabel: 'الأيقونة', sectionColorLabel: 'اللون', saveSectionBtn: 'حفظ', deleteSectionConfirm: 'هل أنت متأكد من حذف هذا القسم؟',
            noCustomItems: 'لم تتم إضافة محتوى لهذا القسم بعد.', addItemBtn: 'إضافة محتوى',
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
            noSubjectsYet: 'لم يتم إضافة أي مواد بعد.',
            profileBtn: 'الملف الشخصي',
            copyProfileLinkTitle: 'نسخ رابط ملف المعلم',
            profileLinkCopied: 'تم نسخ رابط ملف المعلم! 🔗',
            teacherSearchPh: 'ابحث عن اسم المعلم ليظهر فوراً وتتمكن من تثبيته...',
            teacherSearchEmpty: 'لم يتم العثور على معلم بهذا الاسم',
            clearSearchBtn: 'مسح',
            sortBookShort: 'حسب الكتاب (فصول)',
            sortNewest: 'الأحدث أولاً',
            sortOldest: 'الأحدث في الأسفل',
            pinItem: 'تثبيت',
            pinnedItem: 'مثبّت',
            pinItemOn: 'تم التثبيت في الأعلى! 📌',
            pinItemOff: 'تم إلغاء التثبيت.',
            pinnedGroupTitle: 'عناصرى المثبّتة',
            reorderStart: 'ترتيب (الكتاب)',
            reorderSave: 'حفظ الترتيب',
            reorderCancel: 'إلغاء',
            reorderHint: 'حرّك العناصر للأعلى أو المنتصف أو الأسفل أو أدخل الرقم، ثم احفظ ليظهر للجميع بنفس الترتيب.',
            reorderSaved: 'تم حفظ ترتيب المنهج لجميع الطلاب والمعلمين! ✅',
            moveTop: 'الأعلى',
            moveMid: 'المنتصف',
            moveBot: 'الأسفل',
            moveUp: 'فوق',
            moveDown: 'تحت',
            movePosTitle: 'رقم الترتيب',
            chapterOther: 'مواضيع عامة',
            lockedOtherTeacher: 'لمعلم آخر'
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
            tabTeachers: 'Subject Teacher Videos', tabMalzama: 'Study Notes', tabAiExplain: 'AI Explain', tabSummary: 'Subject Summary', tabExams: 'Past Exams & Questions', tabFlashcards: 'Flashcards', tabQuizzes: 'Quizzes', tabAskAi: 'Ask AI',
            summaryDesc: 'Concise summaries and core revision highlights for this subject',
            examsDesc: 'Ministerial questions, sample papers, and general exam archives',
            noSummarySection: 'No summaries available for this subject in English yet. Generate one with AI!',
            noExamsSection: 'No past exams or general question sets available in English yet.',
            aiSummaryBtn: 'Summarize with AI', aiSummaryBoxTitle: 'Generate Subject Summary with AI', aiSummaryTopicPh: 'Enter chapter or topic to summarize...',
            addSummaryBtn: 'Add Summary', addExamBtn: 'Add Exam / Question',
            adminCustomBarLabel: 'Manage Custom Sections (Admin Only)', addCustomSectionBtn: 'Add New Section', editCustomSectionBtn: 'Edit Section',
            modeFlashcards: 'Flashcards Style (3D Cards)', modeQuizzes: 'Quizzes Style (Multiple Choice)', modeSummary: 'Summary Style (Key Notes)', modeMalzama: 'Study Notes / Files Style',
            sectionNameLabel: 'Section Title', sectionModeLabel: 'Section Behavior Mode', sectionScopeLabel: 'Visibility Scope',
            scopeSubject: 'This Subject Only', scopeGrade: 'All Subjects in This Grade', scopeGlobal: 'All Subjects & Grades',
            sectionIconLabel: 'Icon', sectionColorLabel: 'Color', saveSectionBtn: 'Save Section', deleteSectionConfirm: 'Are you sure you want to delete this section?',
            noCustomItems: 'No items added to this section yet.', addItemBtn: 'Add Content',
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
            noSubjectsYet: 'No subjects added yet.',
            profileBtn: 'Profile',
            copyProfileLinkTitle: 'Copy teacher profile link',
            profileLinkCopied: 'Teacher profile link copied! 🔗',
            teacherSearchPh: 'Search teacher name to find & pin immediately...',
            teacherSearchEmpty: 'No matching teacher found',
            clearSearchBtn: 'Clear',
            sortBookShort: 'Book Order (Chapters)',
            sortNewest: 'Newest First',
            sortOldest: 'Newest at Bottom',
            pinItem: 'Pin',
            pinnedItem: 'Pinned',
            pinItemOn: 'Pinned to top! 📌',
            pinItemOff: 'Unpinned.',
            pinnedGroupTitle: 'My Pinned Items',
            reorderStart: 'Arrange Order',
            reorderSave: 'Save Order',
            reorderCancel: 'Cancel',
            reorderHint: 'Move items to Top, Middle, Bottom, enter a position number, or drag cards, then Save to publish this order for everyone.',
            reorderSaved: 'Curriculum order saved globally for all students and teachers! ✅',
            moveTop: 'Top',
            moveMid: 'Middle',
            moveBot: 'Bottom',
            moveUp: 'Up',
            moveDown: 'Down',
            movePosTitle: 'Position #',
            chapterOther: 'General Topics',
            lockedOtherTeacher: 'Another teacher'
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
            tabTeachers: 'ܦܝܕܝܘ̈ܗܬ ܕܡܠܦܢ̈ܐ ܕܡܠܘܐܐ', tabMalzama: 'ܡܙܡܘ̈ܪܐ', tabAiExplain: 'ܦܫܩܐ ܒAI', tabSummary: 'ܟܪܝܘܬܐ ܕܡܠܘܐܐ', tabExams: 'ܫܘܐܠ̈ܐ ܘܒܘܚܢ̈ܐ ܓܘܢܝ̈ܐ', tabFlashcards: 'ܦܬܩ̈ܐ', tabQuizzes: 'ܒܘܚܢ̈ܐ', tabAskAi: 'ܫܐܠ ܠAI',
            summaryDesc: 'ܟܪܝܘܬܐ ܘܢܘܩܙ̈ܐ ܪ̈ܝܫܝܐ ܕܗܢܐ ܡܠܘܐܐ',
            examsDesc: 'ܫܘܐܠ̈ܐ ܘܕܡܘ̈ܝܬܐ ܕܒܘܚܢ̈ܐ ܓܘܢܝ̈ܐ',
            noSummarySection: 'ܠܝܬ ܟܪܝܘܬܐ ܠܗܢܐ ܡܠܘܐܐ ܒܠܫܢܐ ܣܘܪܝܝܐ.',
            noExamsSection: 'ܠܝܬ ܒܘܚܢ̈ܐ ܓܘܢܝ̈ܐ ܠܗܢܐ ܡܠܘܐܐ ܒܠܫܢܐ ܣܘܪܝܝܐ.',
            aiSummaryBtn: 'ܟܪܝܘܬܐ ܒAI', aiSummaryBoxTitle: 'ܥܒܕ ܟܪܝܘܬܐ ܒAI', aiSummaryTopicPh: 'ܟܬܘܒ ܫܡܐ ܕܦܣܘܩܐ...',
            addSummaryBtn: 'ܐܘܣܦ ܟܪܝܘܬܐ', addExamBtn: 'ܐܘܣܦ ܒܘܚܢܐ',
            adminCustomBarLabel: 'ܡܕܒܪܢܘܬܐ ܕܦܣܘܩ̈ܐ ܚܕ̈ܬܐ (ܡܕܒܪܢܐ)', addCustomSectionBtn: 'ܐܘܣܦ ܦܣܘܩܐ ܚܕܬܐ', editCustomSectionBtn: 'ܫܚܠܦ ܦܣܘܩܐ',
            modeFlashcards: 'ܐܝܟ ܦܬܩ̈ܐ (Flashcards 3D)', modeQuizzes: 'ܐܝܟ ܒܘܚܢ̈ܐ (Quizzes)', modeSummary: 'ܐܝܟ ܟܪܝܘܬܐ (Summary)', modeMalzama: 'ܐܝܟ ܡܙܡܘ̈ܪܐ ܘܦܝܠ̈ܐ (Files)',
            sectionNameLabel: 'ܫܡܐ ܕܦܣܘܩܐ', sectionModeLabel: 'ܙܢܐ ܕܦܣܘܩܐ', sectionScopeLabel: 'ܐܝܟܐ ܢܬܚܙܐ؟',
            scopeSubject: 'ܒܗܢܐ ܡܠܘܐܐ ܒܠܚܘܕ', scopeGrade: 'ܒܟܠ ܡܠܘ̈ܐܐ ܕܗܢܐ ܣܕܪܐ', scopeGlobal: 'ܒܟܠ ܡܠܘ̈ܐܐ ܘܣܕܪ̈ܐ',
            sectionIconLabel: 'ܨܘܪܬܐ', sectionColorLabel: 'ܓܘܢܐ', saveSectionBtn: 'ܢܛܘܪ', deleteSectionConfirm: 'ܒܥܝܬ ܠܡܠܚܝܐ ܗܢܐ ܦܣܘܩܐ؟',
            noCustomItems: 'ܥܕܟܝܠ ܠܝܬ ܡܠܘܐܐ ܒܗܢܐ ܦܣܘܩܐ.', addItemBtn: 'ܐܘܣܦ ܡܠܘܐܐ',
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
            noSubjectsYet: 'ܠܝܬ ܡܠܘ̈ܐܐ ܥܕܟܝܠ.',
            profileBtn: 'ܦܪܘܦܝܠ',
            copyProfileLinkTitle: 'ܢܣܟ ܐܣܘܪܐ ܕܦܪܘܦܝܠ',
            profileLinkCopied: 'ܐܣܘܪܐ ܕܦܪܘܦܝܠ ܐܬܢܣܟ! 🔗',
            teacherSearchPh: 'ܒܨܝ ܥܠ ܫܡܐ ܕܡܠܦܢܐ ܕܢܬܚܙܐ ܘܬܣܝܡܝܘܗܝ...',
            teacherSearchEmpty: 'ܠܝܬ ܡܠܦܢܐ ܒܗܢܐ ܫܡܐ',
            clearSearchBtn: 'ܕܟܝ',
            sortBookShort: 'ܐܝܟ ܟܬܒܐ (ܦܣܘܩ̈ܐ)',
            sortNewest: 'ܚܕܬܐ ܒܪܝܫܐ',
            sortOldest: 'ܚܕܬܐ ܒܬܚܬ',
            pinItem: 'ܣܝܡ',
            pinnedItem: 'ܣܝܡܐ',
            pinItemOn: 'ܐܬܬܣܝܡ ܒܪܝܫܐ! 📌',
            pinItemOff: 'ܐܫܬܩܠ ܣܝܡܐ.',
            pinnedGroupTitle: 'ܡܠܘ̈ܐܝ ܣܝܡ̈ܐ',
            reorderStart: 'ܛܟܣ (ܟܬܒܐ)',
            reorderSave: 'ܢܛܘܪ ܛܟܣܐ',
            reorderCancel: 'ܒܛܠ',
            reorderHint: 'ܫܢܝ ܡܠܘ̈ܐܐ ܠܪܝܫܐ ܐܘ ܡܨܥܐ ܐܘ ܬܚܬ ܘܢܛܘܪ ܕܢܬܚܙܐ ܠܟܠܢܫ.',
            reorderSaved: 'ܛܟܣܐ ܕܟܬܒܐ ܐܬܢܛܪ ܠܟܠ ܝܠܘܦ̈ܐ ܘܡܠܦܢ̈ܐ! ✅',
            moveTop: 'ܪܝܫܐ',
            moveMid: 'ܡܨܥܐ',
            moveBot: 'ܬܚܬ',
            moveUp: 'ܠܥܠ',
            moveDown: 'ܠܬܚܬ',
            movePosTitle: 'ܡܢܝܢܐ',
            chapterOther: 'ܡܠܘ̈ܐܐ ܓܘܢܝ̈ܐ',
            lockedOtherTeacher: 'ܕܡܠܦܢܐ ܐܚܪܢܐ'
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
        if (String(tabName || '').startsWith('custom:')) {
            const secId = String(tabName).slice(7);
            const found = customSectionsList.find(s => String(s.id) === secId);
            if (found) {
                return {
                    title: found.title,
                    icon: found.icon || 'fa-layer-group',
                    color: found.color || '#2563eb',
                    customSection: found
                };
            }
        }
        const icons = {
            teachers: { title: gt('tabTeachers'), icon: 'fa-chalkboard-teacher', color: '#2563eb' },
            malzama: { title: gt('tabMalzama'), icon: 'fa-file-alt', color: '#059669' },
            'ai-explain': { title: gt('tabAiExplain'), icon: 'fa-code', color: '#0284c7' },
            summary: { title: gt('tabSummary'), icon: 'fa-book-open', color: '#d97706' },
            exams: { title: gt('tabExams'), icon: 'fa-file-signature', color: '#0d9488' },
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
    const customSubjectTabsSlot = document.getElementById('custom-subject-tabs-slot');
    const adminCustomSectionBar = document.getElementById('admin-custom-section-bar');
    const adminCustomBarLabel = document.getElementById('admin-custom-bar-label');
    const btnOpenAddCustomSection = document.getElementById('btn-open-add-custom-section');
    const btnOpenAddCustomSectionLabel = document.getElementById('btn-open-add-custom-section-label');

    const countTeachersEl = document.getElementById('count-teachers');
    const countMalzamaEl = document.getElementById('count-malzama');
    const countAiExplainEl = document.getElementById('count-ai-explain');
    const countSummaryEl = document.getElementById('count-summary');
    const countExamsEl = document.getElementById('count-exams');
    const countFlashcardsEl = document.getElementById('count-flashcards');
    const countQuizzesEl = document.getElementById('count-quizzes');

    const panelTeachers = document.getElementById('panel-teachers');
    const panelMalzama = document.getElementById('panel-malzama');
    const panelAiExplain = document.getElementById('panel-ai-explain');
    const panelSummary = document.getElementById('panel-summary');
    const panelExams = document.getElementById('panel-exams');
    const panelFlashcards = document.getElementById('panel-flashcards');
    const panelQuizzes = document.getElementById('panel-quizzes');
    const panelAskAi = document.getElementById('panel-ask-ai');
    const panelCustomSection = document.getElementById('panel-custom-section');
    const customSectionPanelInner = document.getElementById('custom-section-panel-inner');

    const teachersListView = document.getElementById('teachers-list-view');
    const teacherSearchBar = document.getElementById('teacher-search-bar');
    const teacherSearchInput = document.getElementById('teacher-search-input');
    const teacherSearchClearBtn = document.getElementById('teacher-search-clear-btn');
    const teachersListContainer = document.getElementById('grade-teachers-list');
    const toggleAllLangsBtn = document.getElementById('toggle-all-langs-teachers-btn');
    let teacherSearchQuery = '';
    const teacherDetailView = document.getElementById('teacher-detail-view');
    const detailTeacherAvatar = document.getElementById('detail-teacher-avatar');
    const detailTeacherName = document.getElementById('detail-teacher-name');
    const detailTeacherBio = document.getElementById('detail-teacher-bio');
    const detailTeacherSocials = document.getElementById('detail-teacher-socials');
    const detailTeacherProfileLink = document.getElementById('detail-teacher-profile-link');
    const detailTeacherCopyLinkBtn = document.getElementById('detail-teacher-copy-link-btn');
    const detailTeacherPinBtn = document.getElementById('detail-teacher-pin-btn');
    const closeTeacherDetailBtn = document.getElementById('close-teacher-detail-btn');
    const teacherDetailSections = document.getElementById('teacher-detail-sections');

    const malzamaTeacherFilterEl = document.getElementById('malzama-teacher-filter');
    const malzamaOrderToolbarEl = document.getElementById('malzama-order-toolbar');
    const malzamaContainer = document.getElementById('malzama-container');

    const aiExplainContainer = document.getElementById('ai-explain-container');
    const aiExplainOrderToolbarEl = document.getElementById('ai-explain-order-toolbar');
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
    const flashcardsOrderToolbarEl = document.getElementById('flashcards-order-toolbar');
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
    const quizTeacherFilterEl = document.getElementById('quiz-teacher-filter');
    const quizzesOrderToolbarEl = document.getElementById('quizzes-order-toolbar');
    const quizStudentAiToggleBtn = document.getElementById('quiz-student-ai-toggle-btn');
    const quizStudentAiBox = document.getElementById('quiz-student-ai-box');
    const quizStudentAiForm = document.getElementById('quiz-student-ai-form');
    const quizStudentAiTopic = document.getElementById('quiz-student-ai-topic');
    const quizStudentAiCount = document.getElementById('quiz-student-ai-count');
    const quizStudentAiGenBtn = document.getElementById('quiz-student-ai-gen-btn');
    const resetQuizzesBtn = document.getElementById('reset-quizzes-btn');
    const quizzesContainer = document.getElementById('quizzes-container');

    const summaryContainer = document.getElementById('summary-container');
    const summaryOrderToolbarEl = document.getElementById('summary-order-toolbar');
    const summaryStudentAiToggleBtn = document.getElementById('summary-student-ai-toggle-btn');
    const summaryStudentAiBox = document.getElementById('summary-student-ai-box');
    const summaryStudentAiForm = document.getElementById('summary-student-ai-form');
    const summaryStudentAiTopic = document.getElementById('summary-student-ai-topic');
    const summaryStudentAiGenBtn = document.getElementById('summary-student-ai-gen-btn');
    const summaryStudentAiResult = document.getElementById('summary-student-ai-result');
    const summaryTeacherAddToggleBtn = document.getElementById('summary-teacher-add-toggle-btn');
    const summaryTeacherAddBox = document.getElementById('summary-teacher-add-box');
    const summaryTeacherAddForm = document.getElementById('summary-teacher-add-form');
    const summaryAddCancelBtn = document.getElementById('summary-add-cancel-btn');

    const examsContainer = document.getElementById('exams-container');
    const examsTeacherFilterEl = document.getElementById('exams-teacher-filter');
    const examsOrderToolbarEl = document.getElementById('exams-order-toolbar');
    const examsTeacherAddToggleBtn = document.getElementById('exams-teacher-add-toggle-btn');
    const examsTeacherAddBox = document.getElementById('exams-teacher-add-box');
    const examsTeacherAddForm = document.getElementById('exams-teacher-add-form');
    const examsAddCancelBtn = document.getElementById('exams-add-cancel-btn');

    const customSectionModal = document.getElementById('custom-section-modal');
    const closeCustomSectionModalBtn = document.getElementById('close-custom-section-modal-btn');
    const cancelCustomSectionBtn = document.getElementById('cancel-custom-section-btn');
    const customSectionForm = document.getElementById('custom-section-form');
    const customSectionEditIdInput = document.getElementById('custom-section-edit-id');
    const customSectionModalTitle = document.getElementById('custom-section-modal-title');
    const customSectionNameInput = document.getElementById('custom-section-name-input');
    const customSectionModeSelect = document.getElementById('custom-section-mode-select');
    const customSectionScopeSelect = document.getElementById('custom-section-scope-select');
    const customSectionIconGrid = document.getElementById('custom-section-icon-grid');
    const customSectionColorGrid = document.getElementById('custom-section-color-grid');
    const saveCustomSectionLabel = document.getElementById('save-custom-section-label');

    const askAiToolsToggleBtn = document.getElementById('ask-ai-tools-toggle-btn');
    const askAiToolsDrawer = document.getElementById('ask-ai-tools-drawer');
    const askAiToolsChevron = document.getElementById('ask-ai-tools-chevron');
    const askAiContextLabel = document.getElementById('ask-ai-context-label');
    const askAiStarterChips = document.getElementById('ask-ai-starter-chips');
    const askAiMessagesEl = document.getElementById('ask-ai-messages');
    const askAiAttachmentBar = document.getElementById('ask-ai-attachment-bar');
    const askAiForm = document.getElementById('ask-ai-form');
    const askAiFileInput = document.getElementById('ask-ai-file-input');
    const askAiAttachBtn = document.getElementById('ask-ai-attach-btn');
    const askAiCameraBtn = document.getElementById('ask-ai-camera-btn');
    const askAiInput = document.getElementById('ask-ai-input');
    const askAiSendBtn = document.getElementById('ask-ai-send-btn');
    const askAiClearBtn = document.getElementById('ask-ai-clear-btn');

    // Modals
    const videoModal = document.getElementById('video-modal');
    const closePlayerBtn = document.getElementById('close-player-btn');
    const youtubeIframe = document.getElementById('youtube-iframe');
    const modalVideoTitle = document.getElementById('modal-video-title');
    const modalVideoChapter = document.getElementById('modal-video-chapter');
    const modalVideoDescription = document.getElementById('modal-video-description');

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
            : (localStorage.getItem('custom_gemini_model') || 'gemini-2.5-flash');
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
        const lang = (window.normalizeLangCode ? window.normalizeLangCode(currentLanguage, 'ku_ba') : currentLanguage) || 'ku_ba';
        const isBusy = /high demand|spikes in demand|overload|temporarily unavailable|try again later|503|429|rate limit|resource_exhausted/i.test(clean);
        const isAuth = /api_key|api key|key not valid|GEMINI_API_KEY|401|403|unauthorized|permission/i.test(clean);

        if (isBusy) {
            const busyMsgs = {
                ku_ba: 'ل ڤێ دەقیقێ لۆدەکا زۆر ل سەر سێرڤەرێ AI هەیە. دووبارە کلیک بکە یان د پڕۆفایلێ خۆ دا مۆدێلەکێ دی هەلبژێرە.',
                ku_so: 'لەم کاتەدا لۆدێکی زۆر لەسەر سێرڤەری AI هەیە. دووبارە هەوڵ بدەرەوە یان لە پڕۆفایلەکەتدا مۆدێلێکی تر هەڵبژێرە.',
                ar: 'يوجد ضغط مرتفع حالياً على خادم الذكاء الاصطناعي. حاول مجدداً بعد لحظات أو غيّر النموذج من ملفك الشخصي.',
                en: 'AI servers are experiencing temporary high demand. Please retry in a moment or switch models in your profile settings.',
                syr: 'ܐܝܬ ܚܠܨܐ ܥܠ ܣܪܒܪܐ ܕAI ܗܫܐ. ܢܣܝ ܙܒܢܬܐ ܐܚܪܬܐ ܐܘ ܫܚܠܦ ܡܘܕܝܠܐ ܒܦܪܘܦܝܠܟ.'
            };
            return busyMsgs[lang] || busyMsgs.ku_ba;
        }
        if (isAuth) {
            const authMsgs = {
                ku_ba: 'کلیلێ Gemini API نەهاتیە دیتن یان دروست نینە. تکایە د بەشێ (پڕۆفایلی من ← ڕێکخستنێن Gemini) دا کلیلێ خۆ بنڤیسە.',
                ku_so: 'کلیلی Gemini API نەدۆزرایەوە یان دروست نییە. تکایە لە (پڕۆفایل ← ڕێکخستنەکانی Gemini) کلیلەکەت دابنێ.',
                ar: 'مفتاح Gemini API غير موجود أو غير صالح. يرجى إدخال مفتاحك في (الملف الشخصي ← إعدادات Gemini).',
                en: 'Gemini API key is missing or invalid. Please add your key under (My Profile -> Gemini Settings).',
                syr: 'ܩܠܝܕܐ ܕGemini API ܠܐ ܐܫܬܟܚ ܐܘ ܠܐ ܬܪܝܨܐ ܝܠܗ.'
            };
            return authMsgs[lang] || authMsgs.ku_ba;
        }
        const errPrefix = {
            ku_ba: 'کێشەیەک چێبوو د پەیوەندیکرنێ دا ل گەل AI:',
            ku_so: 'کێشەیەک لە پەیوەندیکردن لەگەڵ AI ڕوویدا:',
            ar: 'حدث خطأ أثناء الاتصال بالذكاء الاصطناعي:',
            en: 'Could not reach AI service:',
            syr: 'ܦܘܕܐ ܗܘܐ ܒܐܣܪܐ ܥܡ AI:'
        };
        return `${errPrefix[lang] || errPrefix.ku_ba} ${clean || 'Try again.'}`;
    }

    function isContentAdminMode() {
        if (localStorage.getItem('parwarda_admin_unlocked') === 'true') return true;
        if (dataStore && typeof dataStore.isCurrentUserSuperAdmin === 'function' && dataStore.isCurrentUserSuperAdmin()) return true;
        if (window.CloudflareLessons && typeof window.CloudflareLessons.isAdminUser === 'function' && window.CloudflareLessons.isAdminUser()) return true;
        return false;
    }

    function isGuestSession() {
        if (isContentAdminMode()) return false;
        if (window.CloudflareLessons && typeof window.CloudflareLessons.isGuestUser === 'function') {
            return Boolean(window.CloudflareLessons.isGuestUser());
        }
        try {
            const cfUser = window.CloudflareLessons && window.CloudflareLessons.getCurrentUser ? window.CloudflareLessons.getCurrentUser() : null;
            if (cfUser && cfUser.role && cfUser.role !== 'guest') return false;
            const prof = JSON.parse(localStorage.getItem('app_user_profile') || 'null');
            const stored = JSON.parse(localStorage.getItem('app_logged_in_user') || 'null');
            const localRole = dataStore && typeof dataStore.getUserRole === 'function' ? dataStore.getUserRole() : '';
            if (localRole === 'guest' || (prof && (prof.role === 'guest' || prof.isGuest === true)) || (stored && stored.isGuest === true)) {
                return true;
            }
            return !cfUser;
        } catch (e) {
            return true;
        }
    }

    function isApprovedTeacherOrAdmin() {
        if (isGuestSession()) return false;
        if (isContentAdminMode()) return true;
        if (window.CloudflareLessons && typeof window.CloudflareLessons.isApprovedTeacherOrAdmin === 'function') {
            return Boolean(window.CloudflareLessons.isApprovedTeacherOrAdmin());
        }
        return false;
    }

    function canManageOrDownload() {
        return isApprovedTeacherOrAdmin();
    }

    function canEditContentItem(item) {
        if (!item || isGuestSession()) return false;
        if (isContentAdminMode()) return true;
        if (!isApprovedTeacherOrAdmin()) return false;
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

    function isSummaryTaggedItem(item) {
        if (!item) return false;
        if (item.section === 'summary') return true;
        return /\[\[section:summary\]\]/i.test(`${item.description || ''} ${item.chapter || ''}`);
    }

    function isExamTaggedItem(item) {
        if (!item) return false;
        if (item.section === 'exams' || item.cfType === 'exam_question' || item.type === 'exam_question') return true;
        return /\[\[section:exams\]\]/i.test(`${item.description || ''} ${item.chapter || ''}`);
    }

    function stripSectionMarkerTags(text) {
        return String(text || '').replace(/\s*\[\[(section|branch):[^\]]*\]\]/gi, '').trim();
    }

    function cleanDisplayChapter(text) {
        return stripSectionMarkerTags(text).replace(/\s+/g, ' ').trim();
    }

    function isGenericAdminLabel(name) {
        if (dataStore && typeof dataStore.isGenericAdminName === 'function') {
            return dataStore.isGenericAdminName(name);
        }
        const s = String(name || '').trim().toLowerCase();
        return !s || ['admin', 'super admin', 'superadmin', 'administrator', 'ئەدمین', 'ئەدمینێ گشتی', 'ئەدمینی گشتی', 'مدير', 'المشرف', 'المشرف العام', 'مشرف'].includes(s);
    }

    function resolveTeacherInfoForItem(rawId, rawName) {
        const rid = String(rawId || '').trim();
        const rname = String(rawName || '').trim();
        const allTeachers = (dataStore && typeof dataStore.getAllTeachers === 'function') ? (dataStore.getAllTeachers() || []) : [];
        let matched = null;
        if (rid && rid !== 'admin' && rid !== '0') {
            matched = allTeachers.find(t => String(t.id || '') === rid || String(t.cfUserId || '') === rid) || null;
        }
        if (!matched && (isGenericAdminLabel(rname) || rid === 'admin' || rid === '0' || !rid)) {
            matched = (dataStore && typeof dataStore.getTeacherById === 'function' ? dataStore.getTeacherById('t_hussein') : null)
                || allTeachers.find(t => String(t.id || '') === 't_hussein')
                || allTeachers[0]
                || null;
        }
        const defaultTeacherLabel = gt('roleTeacher') || 'مامۆستا';
        if (matched) {
            const safeName = !isGenericAdminLabel(matched.name) ? matched.name : (!isGenericAdminLabel(rname) ? rname : defaultTeacherLabel);
            return { id: String(matched.id || rid || 't_hussein'), name: safeName };
        }
        if (isGenericAdminLabel(rname)) {
            const resolved = (dataStore && typeof dataStore.resolvePublishingTeacher === 'function')
                ? dataStore.resolvePublishingTeacher(null)
                : { id: rid || 't_hussein', name: defaultTeacherLabel };
            return { id: String(resolved.id || rid || 't_hussein'), name: resolved.name || defaultTeacherLabel };
        }
        return { id: rid || 't_hussein', name: rname || defaultTeacherLabel };
    }

    function itemBelongsToTeacher(item, teacher) {
        if (!item || !teacher) return false;
        const tid = String(teacher.id || '');
        const tcf = teacher.cfUserId ? String(teacher.cfUserId) : '';
        const itemIds = [item.teacherId, item.user_id].filter(v => v !== undefined && v !== null && String(v).trim() !== '').map(String);
        if (itemIds.some(id => id === tid || (tcf && id === tcf))) return true;
        if (tid === 't_hussein') {
            if (itemIds.some(id => ['admin', '0'].includes(id.toLowerCase()))) return true;
            if (isGenericAdminLabel(item.teacherName || item.author_name)) return true;
        }
        return false;
    }

    function deduplicateMaterialList(list) {
        const normUrl = (u) => {
            const s = String(u || '').trim();
            if (!s || s === '#' || s.startsWith('data:')) return '';
            return s.split('?')[0].toLowerCase();
        };
        const normSig = (it) => {
            const t = String(it.title || '').trim().toLowerCase();
            if (!t) return '';
            const ft = String(it.fileType || 'pdf').trim().toLowerCase();
            const sec = String(it.section || '').trim().toLowerCase();
            const ch = String(it.chapter || '').trim().toLowerCase();
            return `${sec}|${ft}|${ch}|${t}`;
        };
        const seenIds = new Map();
        const seenUrls = new Map();
        const seenSigs = new Map();
        const merged = [];
        const defaultTeacherLabel = gt('roleTeacher') || 'مامۆستا';

        (list || []).forEach(it => {
            if (!it) return;
            const idKey = it.id ? String(it.id) : '';
            const urlKey = normUrl(it.fileUrl);
            const sigKey = normSig(it);
            const existing = (idKey && seenIds.get(idKey))
                || (urlKey && seenUrls.get(urlKey))
                || (sigKey && seenSigs.get(sigKey))
                || null;

            if (existing) {
                if (!existing.fileSize && it.fileSize) existing.fileSize = it.fileSize;
                if (!existing.chapter && it.chapter) existing.chapter = it.chapter;
                if (!existing.description && it.description) existing.description = it.description;
                if (!existing.htmlContent && it.htmlContent) existing.htmlContent = it.htmlContent;
                if (!existing.fileData && it.fileData) existing.fileData = it.fileData;
                if ((!existing.fileUrl || existing.fileUrl === '#') && it.fileUrl && it.fileUrl !== '#') existing.fileUrl = it.fileUrl;
                if ((isGenericAdminLabel(existing.teacherName) || existing.teacherName === defaultTeacherLabel) && it.teacherName && !isGenericAdminLabel(it.teacherName) && it.teacherName !== defaultTeacherLabel) {
                    existing.teacherName = it.teacherName;
                }
                if (it.source === 'local' && it.id && String(it.id) !== String(existing.id)) {
                    existing._mergedLocalIds = existing._mergedLocalIds || [];
                    existing._mergedLocalIds.push(it.id);
                }
                return;
            }
            const copy = { ...it };
            merged.push(copy);
            if (idKey) seenIds.set(idKey, copy);
            if (urlKey) seenUrls.set(urlKey, copy);
            if (sigKey) seenSigs.set(sigKey, copy);
        });
        return merged;
    }

    function getAllScopedSubjectMaterials() {
        if (!currentSelectedSubject) return [];
        const pinnedIds = dataStore.getPinnedTeacherIds();
        const activeDept = getActiveDeptParam();
        const activeStage = getActiveStageParam();
        const normActive = window.normalizeLangCode ? window.normalizeLangCode(currentLanguage, 'ku_ba') : (currentLanguage || 'ku_ba');

        // 1. Local / Firestore EducationalData items (strictly filtered by active language)
        const localAll = dataStore.getAllMalzamas(true, null, false, normActive)
            .filter(m => itemMatchesCurrentScope(m) && dataStore.matchesSubject(m.subject, currentSelectedSubject, activeDept))
            .map(m => {
                const resolvedT = resolveTeacherInfoForItem(m.teacherId || m.user_id, m.teacherName || m.author_name);
                return {
                    ...m,
                    teacherId: resolvedT.id,
                    teacherName: resolvedT.name,
                    description: stripSectionMarkerTags(m.description || m.content || ''),
                    section: isSummaryTaggedItem(m) ? 'summary' : (isExamTaggedItem(m) ? 'exams' : (m.section || '')),
                    lang: window.normalizeLangCode ? window.normalizeLangCode(m.lang || m.dialect, 'ku_ba') : (m.lang || 'ku_ba'),
                    source: 'local'
                };
            });

        // 2. Cloudflare Server items (strictly filtered by active language)
        const cfAll = (window.CloudflareLessons ? window.CloudflareLessons.getCachedLessons() : [])
            .filter(item => {
                const isExamType = item.cfType === 'exam_question' || item.type === 'exam_question';
                const isStudyFile = Boolean(isExamType || item.fileUrl || item.htmlContent || (item.fileType && item.fileType !== 'post'));
                if (!isStudyFile) return false;
                const itemLang = window.normalizeLangCode ? window.normalizeLangCode(item.lang || item.dialect || (item.raw && (item.raw.lang || item.raw.dialect)), 'ku_ba') : 'ku_ba';
                if (itemLang !== normActive && itemLang !== 'all') return false;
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
                const rawDesc = item.description || item.content || '';
                const sec = isSummaryTaggedItem(item) ? 'summary' : (isExamTaggedItem(item) ? 'exams' : '');
                const resolvedT = resolveTeacherInfoForItem(item.teacherId || item.user_id, item.author_name || item.teacherName);
                return {
                    id: item.id,
                    teacherId: resolvedT.id,
                    teacherName: resolvedT.name,
                    user_id: item.user_id || '',
                    grade: item.grade || pola,
                    departmentId: item.departmentId || '',
                    stage: item.stage || '',
                    subject: item.subject || '',
                    chapter: stripSectionMarkerTags(item.chapter || ''),
                    lang: normItemLang,
                    dialect: window.langToDialect ? window.langToDialect(normItemLang) : (item.dialect || ''),
                    title: item.title,
                    fileType: isHtmlLesson(item) ? 'html' : (item.fileType || (item.cfType === 'exam_question' ? 'exam' : 'pdf')),
                    cfType: item.cfType || '',
                    section: sec,
                    fileUrl: item.fileUrl || '',
                    fileName: item.fileName || '',
                    fileSize: item.fileSize || '',
                    htmlContent: item.htmlContent || (item.raw && item.raw.htmlContent) || '',
                    description: stripSectionMarkerTags(rawDesc),
                    views: item.views || 0,
                    createdAt: item.createdAt ? (typeof item.createdAt === 'number' ? item.createdAt : Date.parse(item.createdAt) || 0) : 0,
                    source: 'cloudflare'
                };
            });

        // 3. Dedicated CloudflareDB extra summaries
        const extraSummaries = (subjectSummariesExtra || [])
            .filter(s => {
                const sLang = window.normalizeLangCode ? window.normalizeLangCode(s.lang || 'ku_ba', 'ku_ba') : (s.lang || 'ku_ba');
                if (sLang !== normActive && sLang !== 'all') return false;
                if (!itemMatchesCurrentScope(s)) return false;
                return dataStore.matchesSubject(s.subject, currentSelectedSubject, activeDept);
            })
            .map(s => {
                const resolvedT = resolveTeacherInfoForItem(s.teacherId || s.user_id, s.teacherName || s.author_name);
                return { ...s, teacherId: resolvedT.id, teacherName: resolvedT.name, section: 'summary', source: 'cloudflaredb' };
            });

        const merged = deduplicateMaterialList([...extraSummaries, ...cfAll, ...localAll]);

        return merged.sort((a, b) => {
            const aPin = pinnedIds.includes(String(a.teacherId));
            const bPin = pinnedIds.includes(String(b.teacherId));
            if (aPin && !bPin) return -1;
            if (!aPin && bPin) return 1;
            return (b.createdAt || b.views || 0) - (a.createdAt || a.views || 0);
        });
    }

    function getSubjectMalzamas() {
        const combined = getAllScopedSubjectMaterials();
        const htmlItems = combined.filter(isHtmlLesson);
        const nonHtml = combined.filter(item => !isHtmlLesson(item) && item.section !== 'summary' && item.section !== 'exams');
        return { nonHtml, htmlItems };
    }

    function getSubjectSummaries() {
        return getAllScopedSubjectMaterials().filter(item => item.section === 'summary');
    }

    function getSubjectExams() {
        return getAllScopedSubjectMaterials().filter(item => item.section === 'exams');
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
        document.querySelectorAll('a[href="index.html"].nav-chip-btn span').forEach(el => {
            el.textContent = gt('myGrades');
        });
        setSpan('#teacher-panel-link span', gt('teacherPanel'));
        setSpan('#btn-back-to-subjects span', gt('backSubjects'));
        setSpan('[data-translate-key="choose_section_prompt"]', gt('chooseSection'));
        setSpan('#btn-back-to-section-menu span', gt('backSections'));
        setSpan('[data-translate-key="pin_teacher_hint"]', gt('pinHint'));
        if (teacherSearchInput) teacherSearchInput.placeholder = gt('teacherSearchPh');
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
        setSpan('[data-tab="summary"] .subject-tab-btn-main span:last-child', gt('tabSummary'));
        setSpan('[data-tab="exams"] .subject-tab-btn-main span:last-child', gt('tabExams'));
        setSpan('[data-tab="flashcards"] .subject-tab-btn-main span:last-child', gt('tabFlashcards'));
        setSpan('[data-tab="quizzes"] .subject-tab-btn-main span:last-child', gt('tabQuizzes'));
        setSpan('[data-tab="ask-ai"] .subject-tab-btn-main span:last-child', gt('tabAskAi'));
        setSpan('[data-translate-key="summary_sub_desc"]', gt('summaryDesc'));
        setSpan('[data-translate-key="exams_sub_desc"]', gt('examsDesc'));
        setSpan('#summary-student-ai-toggle-btn span', gt('aiSummaryBtn'));
        setSpan('[data-translate-key="ai_summary_box_title"]', gt('aiSummaryBoxTitle'));
        setSpan('#summary-teacher-add-toggle-btn span', gt('addSummaryBtn'));
        setSpan('#exams-teacher-add-toggle-btn span', gt('addExamBtn'));
        if (adminCustomBarLabel) adminCustomBarLabel.textContent = gt('adminCustomBarLabel');
        if (btnOpenAddCustomSectionLabel) btnOpenAddCustomSectionLabel.textContent = gt('addCustomSectionBtn');
        setSpan('#custom-section-name-label', gt('sectionNameLabel'));
        setSpan('#custom-section-mode-label', gt('sectionModeLabel'));
        setSpan('#custom-section-scope-label', gt('sectionScopeLabel'));
        setSpan('#custom-section-icon-label', gt('sectionIconLabel'));
        setSpan('#custom-section-color-label', gt('sectionColorLabel'));
        setSpan('#save-custom-section-label', gt('saveSectionBtn'));
        if (customSectionModeSelect) {
            setSpan('#custom-section-mode-select option[value="flashcards"]', gt('modeFlashcards'));
            setSpan('#custom-section-mode-select option[value="quizzes"]', gt('modeQuizzes'));
            setSpan('#custom-section-mode-select option[value="summary"]', gt('modeSummary'));
            setSpan('#custom-section-mode-select option[value="malzama"]', gt('modeMalzama'));
        }
        if (customSectionScopeSelect) {
            setSpan('#custom-section-scope-select option[value="subject"]', gt('scopeSubject'));
            setSpan('#custom-section-scope-select option[value="grade"]', gt('scopeGrade'));
            setSpan('#custom-section-scope-select option[value="global"]', gt('scopeGlobal'));
        }
        const sumPh = document.getElementById('summary-student-ai-topic');
        if (sumPh) sumPh.placeholder = gt('aiSummaryTopicPh');
        const htmlLangSel = document.getElementById('cf-html-lang');
        if (htmlLangSel && typeof window.renderLanguageSelectOptions === 'function') {
            const prev = htmlLangSel.value;
            htmlLangSel.innerHTML = window.renderLanguageSelectOptions(prev, true, true);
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

        const guestNow = isGuestSession();
        const isAdm = isContentAdminMode() || (cfUser && cfUser.role === 'admin');
        const userRole = guestNow ? 'guest' : ((cfUser && cfUser.role) || (profile && profile.role) || dataStore.getUserRole());
        const displayName = guestNow ? '' : ((cfUser && cfUser.full_name) || (profile && !profile.isGuest && profile.name) || (stored && !stored.isGuest && stored.displayName) || '');
        const canManage = isApprovedTeacherOrAdmin();
        const roleText = isAdm
            ? gt('roleAdmin')
            : (guestNow
                ? gt('roleGuest')
                : (userRole === 'teacher'
                    ? (canManage ? gt('roleTeacher') : `${gt('roleTeacher')} (⏳)`)
                    : gt('roleStudent')));

        if (roleLabelEl) {
            roleLabelEl.textContent = displayName ? `${displayName} (${roleText})` : roleText;
        }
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
                if (window.TPPwaManager && typeof window.TPPwaManager.evaluateGradeStagePrompt === 'function') {
                    setTimeout(() => window.TPPwaManager.evaluateGradeStagePrompt(), 90);
                }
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
                        if (window.TPPwaManager && typeof window.TPPwaManager.evaluateGradeStagePrompt === 'function') {
                            setTimeout(() => window.TPPwaManager.evaluateGradeStagePrompt(), 90);
                        }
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
        if (window.TPPwaManager && typeof window.TPPwaManager.evaluateGradeStagePrompt === 'function') {
            setTimeout(() => window.TPPwaManager.evaluateGradeStagePrompt(), 90);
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
        const guestNow = isGuestSession();
        const isSuperAdm = !guestNow && isContentAdminMode();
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
                stageAddSubjectForm.style.display = (!guestNow && isApprovedTeacherOrAdmin() && dataStore.canCurrentUserManageDeptSubjects(deptObj.id, st)) ? 'flex' : 'none';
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
        const canManageSubs = Boolean(!guestNow && isApprovedTeacherOrAdmin() && isUnivMode() && activeDept && activeStage && dataStore.canCurrentUserManageDeptSubjects(activeDept, activeStage));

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
            const isPinned = !guestNow && typeof dataStore.isSubjectPinned === 'function' && dataStore.isSubjectPinned(sub.id, pinScope);
            const canRemoveThis = isUnivMode()
                ? (canManageSubs && (isSuperAdm || sub.isStageSubject))
                : isSuperAdm;
            return `
                <div class="subject-card-wrap">
                    ${!guestNow ? `<button type="button" class="subject-pin-mini-btn ${isPinned ? 'pinned' : ''}" data-pin-sub-id="${escapeHtml(sub.id)}" data-pin-sub-name="${escapeHtml(localizedName)}" title="${escapeHtml(isPinned ? gt('pinSubDone') : gt('pinSubDo'))}" aria-pressed="${isPinned ? 'true' : 'false'}">
                        <i class="fas fa-thumbtack"></i>
                    </button>` : ''}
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
                if (isGuestSession() || typeof dataStore.togglePinSubject !== 'function') return;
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
        reorderSession = null;
        if (gradeBannerBox) gradeBannerBox.style.display = 'none';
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
        if (gradeBannerBox) gradeBannerBox.style.display = 'none';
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
            reorderSession = null;
            selectedDetailTeacher = null;
            teacherSearchQuery = '';
            if (teacherSearchInput) teacherSearchInput.value = '';
            if (teacherSearchClearBtn) teacherSearchClearBtn.style.display = 'none';
            malzamaTeacherFilter = 'all';
            flashcardTeacherFilter = 'all';
            flashcardIndex = 0;
            flashcardFlipped = false;
            flashcardHintShown = false;
            flashcardGridMode = false;
            flashcardShuffledIds = null;
            quizAnswersState = {};
            malzamaTeacherFilter = 'all';
            flashcardTeacherFilter = 'all';
            quizTeacherFilter = 'all';
            examsTeacherFilter = 'all';
            flashcardIndex = 0;
            flashcardFlipped = false;
            flashcardHintShown = false;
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
            if (gradeBannerBox) gradeBannerBox.style.display = 'none';
            if (subjectsView) subjectsView.style.display = 'none';
            if (workspaceView) workspaceView.style.display = 'block';
            if (sectionPageView) sectionPageView.style.display = 'none';
            document.querySelectorAll('#subject-tabs-bar .subject-tab-btn').forEach(btn => btn.classList.remove('active'));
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
        const validTabs = ['teachers', 'malzama', 'ai-explain', 'summary', 'exams', 'flashcards', 'quizzes', 'ask-ai'];
        const isCustomTab = String(tabName || '').startsWith('custom:');
        currentActiveTab = (isCustomTab || validTabs.includes(tabName)) ? tabName : 'teachers';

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

        document.querySelectorAll('#subject-tabs-bar .subject-tab-btn').forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('data-tab') === currentActiveTab);
        });

        if (panelTeachers) panelTeachers.style.display = currentActiveTab === 'teachers' ? 'block' : 'none';
        if (panelMalzama) panelMalzama.style.display = currentActiveTab === 'malzama' ? 'block' : 'none';
        if (panelAiExplain) panelAiExplain.style.display = currentActiveTab === 'ai-explain' ? 'block' : 'none';
        if (panelSummary) panelSummary.style.display = currentActiveTab === 'summary' ? 'block' : 'none';
        if (panelExams) panelExams.style.display = currentActiveTab === 'exams' ? 'block' : 'none';
        if (panelFlashcards) panelFlashcards.style.display = currentActiveTab === 'flashcards' ? 'block' : 'none';
        if (panelQuizzes) panelQuizzes.style.display = currentActiveTab === 'quizzes' ? 'block' : 'none';
        if (panelAskAi) panelAskAi.style.display = currentActiveTab === 'ask-ai' ? 'block' : 'none';
        if (panelCustomSection) {
            if (isCustomTab) {
                panelCustomSection.style.display = 'block';
                renderCustomSectionPanel(currentActiveTab.slice(7));
            } else {
                panelCustomSection.style.display = 'none';
            }
        }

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
            reorderSession = null;
            if (target === 'teachers' && selectedDetailTeacher) {
                selectedDetailTeacher = null;
                renderTeachersSection();
            }
            switchSubjectTab(target, true);
        });
    });

    // ==========================================
    // UNIVERSAL SORTING, PERSONAL PINNING & CURRICULUM REORDERING
    // ==========================================
    function getSectionSortMode(sectionKey) {
        const key = String(sectionKey || 'default');
        const mode = contentSortPrefs[key];
        return ['book', 'newest', 'oldest'].includes(mode) ? mode : 'book';
    }

    function setSectionSortMode(sectionKey, mode) {
        const cleanMode = ['book', 'newest', 'oldest'].includes(mode) ? mode : 'book';
        contentSortPrefs[String(sectionKey || 'default')] = cleanMode;
        try {
            localStorage.setItem('tp_content_sort_prefs_v1', JSON.stringify(contentSortPrefs));
        } catch (e) {}
        return cleanMode;
    }

    function hashScopeStr36(input) {
        let h = 2166136261;
        const s = String(input || '');
        for (let i = 0; i < s.length; i++) {
            h ^= s.charCodeAt(i);
            h = Math.imul(h, 16777619);
        }
        return (h >>> 0).toString(36);
    }

    function buildSafeOrderKey(parts) {
        const rawParts = (parts || []).map(p => String(p || '').trim());
        const asciiSlug = rawParts
            .map(p => p.replace(/[^a-zA-Z0-9-]/g, ''))
            .filter(Boolean)
            .join('_')
            .slice(0, 52);
        return `ord_${asciiSlug || 'scope'}_${hashScopeStr36(rawParts.join('|'))}`;
    }

    function getSectionOrderScope(sectionKey, teacherFilterVal = 'all', items = []) {
        const normLang = window.normalizeLangCode ? window.normalizeLangCode(currentLanguage, 'ku_ba') : (currentLanguage || 'ku_ba');
        const branchPart = isTrackGrade() ? getActiveBranchParam() : '';
        const deptPart = getActiveDeptParam() || '';
        const stagePart = getActiveStageParam() || '';
        const subPart = currentSelectedSubject || 'sub';
        const tfPart = String(teacherFilterVal || 'all');
        const secPart = String(sectionKey || 'sec');

        const baseParts = [String(pola), branchPart, deptPart, stagePart, subPart, secPart, tfPart];
        const scopeKey = buildSafeOrderKey([...baseParts, normLang]);
        const allLangKey = buildSafeOrderKey([...baseParts, 'all']);

        const fallbackScopeKeys = allLangKey !== scopeKey ? [allLangKey] : [];
        const isSharedSub = ['arabic', 'english'].includes(String(subPart).toLowerCase());
        const hasAllLangItem = Array.isArray(items) && items.length > 0 && items.every(it => {
            const il = window.normalizeLangCode ? window.normalizeLangCode(it.lang || it.dialect, normLang) : (it.lang || normLang);
            return il === 'all';
        });
        const alsoSaveKeys = (isSharedSub || hasAllLangItem) && allLangKey !== scopeKey ? [allLangKey] : [];

        return { scopeKey, fallbackScopeKeys, alsoSaveKeys, normLang };
    }

    function canSectionBeReorderedByUser(items) {
        if (isGuestSession() || !Array.isArray(items) || items.length <= 1) return false;
        if (isContentAdminMode()) return true;
        if (!isApprovedTeacherOrAdmin()) return false;
        return items.some(it => canEditContentItem(it));
    }

    function canUserMoveReorderItem(item) {
        if (!item || isGuestSession()) return false;
        if (isContentAdminMode()) return true;
        return canEditContentItem(item);
    }

    function applySectionOrderAndPins(items, opts = {}) {
        const list = Array.isArray(items) ? [...items] : [];
        const sectionKey = String(opts.sectionKey || 'default');
        const teacherFilterVal = String(opts.teacherFilterVal || 'all');
        const scope = getSectionOrderScope(sectionKey, teacherFilterVal, list);
        const sortMode = getSectionSortMode(sectionKey);
        const isReorderActive = Boolean(
            reorderSession &&
            reorderSession.sectionKey === sectionKey &&
            reorderSession.scopeKey === scope.scopeKey
        );

        let sortedItems = [];
        if (isReorderActive && Array.isArray(reorderSession.draftIds)) {
            const draftMap = new Map(reorderSession.draftIds.map((id, idx) => [String(id), idx]));
            const baseBook = typeof dataStore.sortContentItems === 'function'
                ? dataStore.sortContentItems(list, {
                    sortMode: 'book',
                    scopeKey: scope.scopeKey,
                    fallbackScopeKeys: scope.fallbackScopeKeys,
                    ignorePins: true
                })
                : list;
            sortedItems = [...baseBook].sort((a, b) => {
                const ia = draftMap.has(String(a.id)) ? draftMap.get(String(a.id)) : 999999;
                const ib = draftMap.has(String(b.id)) ? draftMap.get(String(b.id)) : 999999;
                return ia - ib;
            });
            reorderSession.draftIds = sortedItems.map(it => String(it.id));
        } else if (typeof dataStore.sortContentItems === 'function') {
            sortedItems = dataStore.sortContentItems(list, {
                sortMode,
                scopeKey: scope.scopeKey,
                fallbackScopeKeys: scope.fallbackScopeKeys,
                ignorePins: false
            });
        } else {
            sortedItems = list;
        }

        return { sortedItems, isReorderActive, sortMode, scope };
    }

    function renderSectionOrderToolbarHtml({ sectionKey, itemCount, canReorder, isReorderActive, sortMode }) {
        if (!itemCount || itemCount <= 0) return '';
        return `
            <div class="section-order-toolbar" data-order-section="${escapeHtml(sectionKey)}">
                <div class="order-mode-pills" role="group">
                    <button type="button" class="order-mode-pill ${sortMode === 'book' && !isReorderActive ? 'active' : ''}" data-sort-mode="book">
                        <i class="fas fa-book-open"></i> <span>${escapeHtml(gt('sortBookShort'))}</span>
                    </button>
                    <button type="button" class="order-mode-pill ${sortMode === 'newest' && !isReorderActive ? 'active' : ''}" data-sort-mode="newest">
                        <i class="fas fa-arrow-up"></i> <span>${escapeHtml(gt('sortNewest'))}</span>
                    </button>
                    <button type="button" class="order-mode-pill ${sortMode === 'oldest' && !isReorderActive ? 'active' : ''}" data-sort-mode="oldest">
                        <i class="fas fa-arrow-down"></i> <span>${escapeHtml(gt('sortOldest'))}</span>
                    </button>
                </div>
                ${canReorder ? `
                    <div class="order-toolbar-actions">
                        ${isReorderActive ? `
                            <button type="button" class="btn-action-primary btn-reorder-save" style="min-height:34px; padding:5px 13px; font-size:0.8rem; background:#10b981;">
                                <i class="fas fa-save"></i> <span>${escapeHtml(gt('reorderSave'))}</span>
                            </button>
                            <button type="button" class="btn-action-secondary btn-reorder-cancel" style="min-height:34px; padding:5px 11px; font-size:0.8rem;">
                                <i class="fas fa-times"></i> <span>${escapeHtml(gt('reorderCancel'))}</span>
                            </button>
                        ` : `
                            <button type="button" class="btn-action-secondary btn-reorder-start" style="min-height:34px; padding:5px 12px; font-size:0.8rem; color:var(--blue-accent); border-color:rgba(37,99,235,0.4);">
                                <i class="fas fa-arrows-alt"></i> <span>${escapeHtml(gt('reorderStart'))}</span>
                            </button>
                        `}
                    </div>
                ` : ''}
                ${isReorderActive ? `
                    <div class="reorder-hint-banner">
                        <i class="fas fa-info-circle"></i> ${escapeHtml(gt('reorderHint'))}
                    </div>
                ` : ''}
            </div>
        `;
    }

    function bindSectionOrderToolbarEvents(toolbarEl, { sectionKey, scope, itemsForReorder, onReRender, onSortChanged }) {
        if (!toolbarEl) return;
        toolbarEl.querySelectorAll('.order-mode-pill[data-sort-mode]').forEach(btn => {
            btn.addEventListener('click', () => {
                const mode = btn.getAttribute('data-sort-mode') || 'book';
                reorderSession = null;
                setSectionSortMode(sectionKey, mode);
                if (typeof onSortChanged === 'function') onSortChanged(mode);
                if (typeof onReRender === 'function') onReRender();
            });
        });

        const startBtn = toolbarEl.querySelector('.btn-reorder-start');
        if (startBtn) {
            startBtn.addEventListener('click', () => {
                const ordered = typeof dataStore.sortContentItems === 'function'
                    ? dataStore.sortContentItems(itemsForReorder, {
                        sortMode: 'book',
                        scopeKey: scope.scopeKey,
                        fallbackScopeKeys: scope.fallbackScopeKeys,
                        ignorePins: true
                    })
                    : itemsForReorder;
                reorderSession = {
                    sectionKey,
                    scopeKey: scope.scopeKey,
                    fallbackScopeKeys: scope.fallbackScopeKeys,
                    alsoSaveKeys: scope.alsoSaveKeys,
                    draftIds: ordered.map(it => String(it.id))
                };
                if (typeof onReRender === 'function') onReRender();
            });
        }

        const cancelBtn = toolbarEl.querySelector('.btn-reorder-cancel');
        if (cancelBtn) {
            cancelBtn.addEventListener('click', () => {
                reorderSession = null;
                if (typeof onReRender === 'function') onReRender();
            });
        }

        const saveBtn = toolbarEl.querySelector('.btn-reorder-save');
        if (saveBtn) {
            saveBtn.addEventListener('click', async () => {
                if (!reorderSession || reorderSession.sectionKey !== sectionKey) return;
                saveBtn.disabled = true;
                const actor = typeof getCurrentActorInfo === 'function' ? getCurrentActorInfo() : { name: '' };
                if (typeof dataStore.saveCurriculumOrder === 'function') {
                    await dataStore.saveCurriculumOrder(reorderSession.scopeKey, reorderSession.draftIds, {
                        alsoSaveKeys: reorderSession.alsoSaveKeys || [],
                        section: sectionKey,
                        subject: currentSelectedSubject || '',
                        grade: String(pola),
                        updatedBy: actor.name || ''
                    });
                }
                setSectionSortMode(sectionKey, 'book');
                reorderSession = null;
                if (sectionKey === 'flashcards') flashcardShuffledIds = null;
                notifyUser(gt('reorderSaved'), 'success');
                if (typeof onSortChanged === 'function') onSortChanged('book');
                if (typeof onReRender === 'function') onReRender();
            });
        }
    }

    function renderItemPinButtonHtml(itemId, isCompact = false) {
        if (!itemId) return '';
        const isPinned = typeof dataStore.isContentItemPinned === 'function' && dataStore.isContentItemPinned(itemId);
        return `
            <button type="button" class="btn-pin-content ${isPinned ? 'pinned' : ''}" data-pin-content-id="${escapeHtml(itemId)}" title="${escapeHtml(isPinned ? gt('pinnedItem') : gt('pinItem'))}">
                <i class="fas fa-thumbtack"></i>${isCompact ? '' : ` <span>${escapeHtml(isPinned ? gt('pinnedItem') : gt('pinItem'))}</span>`}
            </button>
        `;
    }

    function renderReorderBarHtml(item, idx, total, canMove) {
        if (!canMove) {
            return `
                <div class="reorder-item-bar" style="opacity:0.75; background:rgba(148,163,184,0.1); border-color:var(--border-color);">
                    <span style="font-size:0.76rem; font-weight:800; color:var(--secondary-text);">
                        <i class="fas fa-lock"></i> #${idx + 1} • ${escapeHtml(gt('lockedOtherTeacher'))}
                    </span>
                </div>
            `;
        }
        const isFirst = idx === 0;
        const isLast = idx === total - 1;
        return `
            <div class="reorder-item-bar">
                <span class="reorder-drag-handle" title="${escapeHtml(gt('movePosTitle'))}">
                    <i class="fas fa-grip-vertical"></i> #${idx + 1}
                </span>
                <div class="reorder-move-group">
                    <button type="button" class="reorder-move-btn btn-reorder-top" data-reorder-id="${escapeHtml(item.id)}" ${isFirst ? 'disabled' : ''} title="${escapeHtml(gt('moveTop'))}">
                        <i class="fas fa-angle-double-up"></i> <span>${escapeHtml(gt('moveTop'))}</span>
                    </button>
                    <button type="button" class="reorder-move-btn btn-reorder-up" data-reorder-id="${escapeHtml(item.id)}" ${isFirst ? 'disabled' : ''} title="${escapeHtml(gt('moveUp'))}">
                        <i class="fas fa-chevron-up"></i>
                    </button>
                    <button type="button" class="reorder-move-btn btn-reorder-mid" data-reorder-id="${escapeHtml(item.id)}" ${total < 3 ? 'disabled' : ''} title="${escapeHtml(gt('moveMid'))}">
                        <i class="fas fa-dot-circle"></i> <span>${escapeHtml(gt('moveMid'))}</span>
                    </button>
                    <input type="number" min="1" max="${total}" value="${idx + 1}" class="reorder-pos-input input-reorder-pos" data-reorder-id="${escapeHtml(item.id)}" title="${escapeHtml(gt('movePosTitle'))}">
                    <button type="button" class="reorder-move-btn btn-reorder-down" data-reorder-id="${escapeHtml(item.id)}" ${isLast ? 'disabled' : ''} title="${escapeHtml(gt('moveDown'))}">
                        <i class="fas fa-chevron-down"></i>
                    </button>
                    <button type="button" class="reorder-move-btn btn-reorder-bot" data-reorder-id="${escapeHtml(item.id)}" ${isLast ? 'disabled' : ''} title="${escapeHtml(gt('moveBot'))}">
                        <i class="fas fa-angle-double-down"></i> <span>${escapeHtml(gt('moveBot'))}</span>
                    </button>
                </div>
            </div>
        `;
    }

    function moveReorderDraftItem(sectionKey, itemId, targetIdx) {
        if (!reorderSession || reorderSession.sectionKey !== sectionKey || !Array.isArray(reorderSession.draftIds)) return false;
        const arr = [...reorderSession.draftIds];
        const fromIdx = arr.indexOf(String(itemId));
        if (fromIdx === -1) return false;
        const clamped = Math.max(0, Math.min(arr.length - 1, Number(targetIdx)));
        if (clamped === fromIdx) return false;
        const [moved] = arr.splice(fromIdx, 1);
        arr.splice(clamped, 0, moved);
        reorderSession.draftIds = arr;
        return true;
    }

    function buildGroupedCardsHtml(items, renderCardFn, { sortMode, isReorderActive }) {
        if (!Array.isArray(items) || items.length === 0) return '';
        if (isReorderActive || sortMode !== 'book') {
            return items.map((item, idx) => renderCardFn(item, idx, items.length)).join('');
        }

        const pinnedSet = new Set(typeof dataStore.getPinnedContentIds === 'function' ? dataStore.getPinnedContentIds() : []);
        const hasAnyChapter = items.some(it => cleanDisplayChapter(it.chapter || '') !== '');
        const hasAnyPin = items.some(it => pinnedSet.has(String(it.id)));
        if (!hasAnyChapter && !hasAnyPin) {
            return items.map((item, idx) => renderCardFn(item, idx, items.length)).join('');
        }

        const groups = [];
        const groupMap = new Map();
        items.forEach((item, idx) => {
            const isPinned = pinnedSet.has(String(item.id));
            const chLabel = cleanDisplayChapter(item.chapter || '');
            const gKey = isPinned ? '__pinned__' : (chLabel ? `ch:${chLabel}` : '__other__');
            if (!groupMap.has(gKey)) {
                const grp = {
                    key: gKey,
                    isPinned,
                    label: isPinned ? gt('pinnedGroupTitle') : (chLabel || gt('chapterOther')),
                    entries: []
                };
                groupMap.set(gKey, grp);
                groups.push(grp);
            }
            groupMap.get(gKey).entries.push({ item, idx });
        });

        if (groups.length === 1 && groups[0].key === '__other__') {
            return items.map((item, idx) => renderCardFn(item, idx, items.length)).join('');
        }

        return groups.map(grp => `
            <div class="chapter-group-divider ${grp.isPinned ? 'pinned-divider' : ''}">
                <span><i class="fas ${grp.isPinned ? 'fa-thumbtack' : 'fa-book-open'}"></i> ${escapeHtml(grp.label)}</span>
                <span class="chapter-group-count">${grp.entries.length}</span>
            </div>
            ${grp.entries.map(e => renderCardFn(e.item, e.idx, items.length)).join('')}
        `).join('');
    }

    function bindCommonCardOrderAndPinEvents(containerEl, sectionKey, onReRender) {
        if (!containerEl) return;
        containerEl.querySelectorAll('.btn-pin-content[data-pin-content-id]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const id = btn.getAttribute('data-pin-content-id');
                if (!id || typeof dataStore.togglePinContentItem !== 'function') return;
                const res = dataStore.togglePinContentItem(id);
                notifyUser(res.pinned ? gt('pinItemOn') : gt('pinItemOff'), res.pinned ? 'success' : 'info');
                if (typeof onReRender === 'function') onReRender();
            });
        });

        if (!reorderSession || reorderSession.sectionKey !== sectionKey) return;

        containerEl.querySelectorAll('.btn-reorder-top').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (moveReorderDraftItem(sectionKey, btn.getAttribute('data-reorder-id'), 0) && onReRender) onReRender();
            });
        });
        containerEl.querySelectorAll('.btn-reorder-up').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const id = btn.getAttribute('data-reorder-id');
                const idx = reorderSession.draftIds.indexOf(String(id));
                if (idx > 0 && moveReorderDraftItem(sectionKey, id, idx - 1) && onReRender) onReRender();
            });
        });
        containerEl.querySelectorAll('.btn-reorder-mid').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const id = btn.getAttribute('data-reorder-id');
                const mid = Math.floor((reorderSession.draftIds.length - 1) / 2);
                if (moveReorderDraftItem(sectionKey, id, mid) && onReRender) onReRender();
            });
        });
        containerEl.querySelectorAll('.btn-reorder-down').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const id = btn.getAttribute('data-reorder-id');
                const idx = reorderSession.draftIds.indexOf(String(id));
                if (idx !== -1 && idx < reorderSession.draftIds.length - 1 && moveReorderDraftItem(sectionKey, id, idx + 1) && onReRender) onReRender();
            });
        });
        containerEl.querySelectorAll('.btn-reorder-bot').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const id = btn.getAttribute('data-reorder-id');
                if (moveReorderDraftItem(sectionKey, id, reorderSession.draftIds.length - 1) && onReRender) onReRender();
            });
        });
        containerEl.querySelectorAll('.input-reorder-pos').forEach(inp => {
            inp.addEventListener('click', (e) => e.stopPropagation());
            inp.addEventListener('change', (e) => {
                e.stopPropagation();
                const id = inp.getAttribute('data-reorder-id');
                const pos = parseInt(inp.value, 10);
                if (!Number.isNaN(pos) && moveReorderDraftItem(sectionKey, id, pos - 1) && onReRender) onReRender();
            });
        });

        let draggedId = null;
        containerEl.querySelectorAll('[data-reorder-card-id]').forEach(cardEl => {
            const canDrag = cardEl.getAttribute('data-can-drag') === '1';
            if (canDrag) {
                cardEl.setAttribute('draggable', 'true');
                cardEl.addEventListener('dragstart', (e) => {
                    draggedId = cardEl.getAttribute('data-reorder-card-id');
                    cardEl.classList.add('reorder-dragging');
                    try { e.dataTransfer.setData('text/plain', draggedId); e.dataTransfer.effectAllowed = 'move'; } catch (err) {}
                });
                cardEl.addEventListener('dragend', () => {
                    draggedId = null;
                    cardEl.classList.remove('reorder-dragging');
                    containerEl.querySelectorAll('.reorder-drag-over').forEach(el => el.classList.remove('reorder-drag-over'));
                });
            }
            cardEl.addEventListener('dragover', (e) => {
                if (!draggedId) return;
                e.preventDefault();
                cardEl.classList.add('reorder-drag-over');
            });
            cardEl.addEventListener('dragleave', () => {
                cardEl.classList.remove('reorder-drag-over');
            });
            cardEl.addEventListener('drop', (e) => {
                e.preventDefault();
                cardEl.classList.remove('reorder-drag-over');
                const targetId = cardEl.getAttribute('data-reorder-card-id');
                if (!draggedId || !targetId || draggedId === targetId || !reorderSession) return;
                const toIdx = reorderSession.draftIds.indexOf(String(targetId));
                if (toIdx !== -1 && moveReorderDraftItem(sectionKey, draggedId, toIdx) && onReRender) {
                    onReRender();
                }
            });
        });
    }

    function refreshAllSubjectPanels() {
        if (!currentSelectedSubject) return;
        renderCustomSectionTabs();
        renderTeachersSection();
        renderMalzamaSection();
        renderAiExplainSection();
        renderSummarySection();
        renderExamsSection();
        renderFlashcardsSection();
        renderQuizzesSection();
        renderAskAiSection();
        if (currentActiveTab && String(currentActiveTab).startsWith('custom:')) {
            renderCustomSectionPanel(currentActiveTab.slice(7));
        }
    }

    // ==========================================
    // SECTION 1: TEACHERS (Immediate List + Pinning)
    // ==========================================
    function normalizeTeacherSearchText(raw) {
        return String(raw || '')
            .trim()
            .toLowerCase()
            .replace(/[\u064B-\u065F\u0670]/g, '')
            .replace(/[يئى]/g, 'ی')
            .replace(/ك/g, 'ک')
            .replace(/[أإآ]/g, 'ا')
            .replace(/ة/g, 'ه');
    }

    function renderTeachersSection() {
        const teachers = getSubjectTeachers();
        if (countTeachersEl) countTeachersEl.textContent = teachers.length;
        if (toggleAllLangsBtn) toggleAllLangsBtn.style.display = 'none';

        if (selectedDetailTeacher) {
            const tLang = window.normalizeLangCode ? window.normalizeLangCode(selectedDetailTeacher.lang || selectedDetailTeacher.dialect, 'ku_ba') : 'ku_ba';
            const normAct = window.normalizeLangCode ? window.normalizeLangCode(currentLanguage, 'ku_ba') : currentLanguage;
            const hasScopedVideosNow = dataStore.getAllVideos(true, null, false, currentLanguage)
                .some(v => itemBelongsToTeacher(v, selectedDetailTeacher) && itemMatchesCurrentScope(v));
            if (tLang === normAct || tLang === 'all' || hasScopedVideosNow) {
                renderTeacherDetail(selectedDetailTeacher);
                return;
            }
            selectedDetailTeacher = null;
        }

        if (teachersListView) teachersListView.style.display = 'block';
        if (teacherDetailView) teacherDetailView.style.display = 'none';

        if (!teachersListContainer) return;

        const activeSearchNorm = normalizeTeacherSearchText(teacherSearchQuery);
        if (teacherSearchBar) {
            teacherSearchBar.style.display = 'block';
        }
        if (teacherSearchClearBtn) {
            teacherSearchClearBtn.style.display = activeSearchNorm.length > 0 ? 'inline-flex' : 'none';
        }

        let visibleTeachers = teachers;
        if (activeSearchNorm) {
            const subjectMatched = teachers.filter(t => {
                const hay = normalizeTeacherSearchText(`${t.name || ''} ${t.username || ''} ${t.bio || ''} ${t.subject || ''}`);
                return hay.includes(activeSearchNorm);
            });
            const seenIds = new Set(subjectMatched.map(t => String(t.id)));
            const normLangNow = window.normalizeLangCode ? window.normalizeLangCode(currentLanguage, 'ku_ba') : currentLanguage;
            const allLangTeachers = (typeof dataStore.getAllTeachers === 'function' ? dataStore.getAllTeachers() : [])
                .filter(t => {
                    if (!t || seenIds.has(String(t.id))) return false;
                    if (t.status === 'pending' || t.status === 'rejected') return false;
                    const tLang = window.normalizeLangCode ? window.normalizeLangCode(t.lang || t.dialect, 'ku_ba') : 'ku_ba';
                    if (tLang !== normLangNow && tLang !== 'all') return false;
                    const hay = normalizeTeacherSearchText(`${t.name || ''} ${t.username || ''} ${t.subject || ''}`);
                    return hay.includes(activeSearchNorm);
                });
            const extraSorted = typeof dataStore.sortTeachersWithPins === 'function'
                ? dataStore.sortTeachersWithPins(allLangTeachers)
                : allLangTeachers;
            visibleTeachers = [...subjectMatched, ...extraSorted];
        }

        if (visibleTeachers.length === 0) {
            if (activeSearchNorm) {
                teachersListContainer.innerHTML = `
                    <div style="grid-column:1 / -1; text-align:center; padding:28px 18px; border:1px dashed var(--border-color); border-radius:14px; color:var(--secondary-text);">
                        <i class="fas fa-search" style="font-size:1.8rem; opacity:0.5; margin-bottom:8px;"></i>
                        <h3 style="margin:0 0 8px; font-size:1rem; color:var(--primary-text);">${escapeHtml(gt('teacherSearchEmpty'))}</h3>
                        <button type="button" id="teacher-search-reset-empty-btn" class="btn-action-secondary" style="margin:0 auto;">
                            <i class="fas fa-times"></i> ${escapeHtml(gt('clearSearchBtn'))}
                        </button>
                    </div>
                `;
                const resetEmptyBtn = document.getElementById('teacher-search-reset-empty-btn');
                if (resetEmptyBtn) {
                    resetEmptyBtn.addEventListener('click', () => {
                        teacherSearchQuery = '';
                        if (teacherSearchInput) {
                            teacherSearchInput.value = '';
                            teacherSearchInput.focus();
                        }
                        renderTeachersSection();
                    });
                }
                return;
            }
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

        const guestNow = isGuestSession();
        const pinHintEl = document.querySelector('[data-translate-key="pin_teacher_hint"]');
        if (pinHintEl) pinHintEl.style.display = guestNow ? 'none' : '';

        teachersListContainer.innerHTML = visibleTeachers.map((teacher, idx) => {
            const isPinned = !guestNow && dataStore.isTeacherPinned(teacher.id);
            const tLangCode = window.normalizeLangCode ? window.normalizeLangCode(teacher.lang || teacher.dialect, 'ku_ba') : 'ku_ba';
            const tLangLabel = getLangLabelSafe(tLangCode);
            const vCount = dataStore.getAllVideos(true, null, false, currentLanguage).filter(v => itemBelongsToTeacher(v, teacher) && itemMatchesCurrentScope(v)).length;
            const socialIconsHtml = (typeof dataStore.renderTeacherSocialIconsHtml === 'function')
                ? dataStore.renderTeacherSocialIconsHtml(teacher, 28)
                : '';
            const profileUrl = (typeof dataStore.getTeacherProfileUrl === 'function')
                ? dataStore.getTeacherProfileUrl(teacher)
                : `teacher-profile.html?teacher=${encodeURIComponent(teacher.id)}`;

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
                            ${!guestNow ? `<button type="button" class="btn-pin-teacher ${isPinned ? 'pinned' : ''}" data-pin-teacher-id="${escapeHtml(teacher.id)}" title="${escapeHtml(isPinned ? gt('pinDone') : gt('pinDo'))}">
                                <i class="fas fa-thumbtack"></i>
                                <span>${escapeHtml(isPinned ? gt('pinDone') : gt('pinDo'))}</span>
                            </button>` : ''}
                        </div>
                        <p style="margin:0; font-size:0.82rem; color:var(--secondary-text); line-height:1.5;">
                            ${escapeHtml(teacher.bio || gt('roleTeacher'))}
                        </p>
                        ${socialIconsHtml ? `<div style="display:flex; flex-wrap:wrap; align-items:center; gap:6px; margin-top:9px;">${socialIconsHtml}</div>` : ''}
                    </div>
                    <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; padding-top:8px; border-top:1px solid var(--border-color); font-size:0.78rem; color:var(--secondary-text);">
                        <span><i class="fas fa-play-circle" style="color:#e63946;"></i> ${vCount} ${escapeHtml(gt('videosWord'))}</span>
                        <div style="display:flex; align-items:center; gap:8px;">
                            <a href="${escapeHtml(profileUrl)}" onclick="event.stopPropagation();" class="btn-action-secondary" style="padding:3px 9px; min-height:26px; font-size:0.74rem; text-decoration:none;">
                                <i class="fas fa-id-card" style="color:var(--blue-accent);"></i> ${escapeHtml(gt('profileBtn'))}
                            </a>
                            <span style="color:var(--blue-accent); font-weight:700;">${escapeHtml(gt('openBtn'))} <i class="fas fa-chevron-left"></i></span>
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        teachersListContainer.querySelectorAll('.btn-pin-teacher').forEach(pinBtn => {
            pinBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (isGuestSession()) return;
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

    if (teacherSearchInput) {
        teacherSearchInput.addEventListener('input', () => {
            teacherSearchQuery = teacherSearchInput.value || '';
            renderTeachersSection();
        });
    }
    if (teacherSearchClearBtn) {
        teacherSearchClearBtn.addEventListener('click', () => {
            teacherSearchQuery = '';
            if (teacherSearchInput) {
                teacherSearchInput.value = '';
                teacherSearchInput.focus();
            }
            renderTeachersSection();
        });
    }

    function renderTeacherDetail(teacher) {
        if (!teacher) return;
        if (teachersListView) teachersListView.style.display = 'none';
        if (teacherDetailView) teacherDetailView.style.display = 'block';

        const guestNow = isGuestSession();
        const isPinned = !guestNow && dataStore.isTeacherPinned(teacher.id);
        if (detailTeacherAvatar) detailTeacherAvatar.src = teacher.avatar || getFallbackAvatar();
        if (detailTeacherName) detailTeacherName.textContent = teacher.name;
        if (detailTeacherBio) detailTeacherBio.textContent = `${getLocalizedSubjectObjName({ id: teacher.subject, name: teacher.subject })} • ${getLangLabelSafe(teacher.lang || teacher.dialect)} • ${(teacher.viewsCount || 0).toLocaleString()}`;
        if (detailTeacherSocials) {
            const detailSocialHtml = (typeof dataStore.renderTeacherSocialIconsHtml === 'function')
                ? dataStore.renderTeacherSocialIconsHtml(teacher, 32)
                : '';
            detailTeacherSocials.innerHTML = detailSocialHtml;
            detailTeacherSocials.style.display = detailSocialHtml ? 'flex' : 'none';
        }
        if (detailTeacherProfileLink) {
            detailTeacherProfileLink.href = (typeof dataStore.getTeacherProfileUrl === 'function')
                ? dataStore.getTeacherProfileUrl(teacher)
                : `teacher-profile.html?teacher=${encodeURIComponent(teacher.id)}`;
            const lblSpan = detailTeacherProfileLink.querySelector('span');
            if (lblSpan) lblSpan.textContent = gt('profileBtn');
        }
        if (detailTeacherCopyLinkBtn) {
            detailTeacherCopyLinkBtn.title = gt('copyProfileLinkTitle');
        }
        if (detailTeacherPinBtn) {
            detailTeacherPinBtn.style.display = guestNow ? 'none' : 'inline-flex';
            detailTeacherPinBtn.className = `btn-pin-teacher ${isPinned ? 'pinned' : ''}`;
            detailTeacherPinBtn.innerHTML = `<i class="fas fa-thumbtack"></i> <span>${escapeHtml(isPinned ? gt('pinDone') : gt('pinDo'))}</span>`;
        }

        const rawVideos = dataStore.getAllVideos(true, null, false, currentLanguage).filter(v => itemBelongsToTeacher(v, teacher) && itemMatchesCurrentScope(v));

        if (!teacherDetailSections) return;

        const secKey = 'videos';
        const tfVal = `t_${teacher.id}`;
        const orderInfo = applySectionOrderAndPins(rawVideos, { sectionKey: secKey, teacherFilterVal: tfVal });
        const tVideos = orderInfo.sortedItems;
        const canReorder = canSectionBeReorderedByUser(tVideos);
        const toolbarHtml = renderSectionOrderToolbarHtml({
            sectionKey: secKey,
            itemCount: tVideos.length,
            canReorder,
            isReorderActive: orderInfo.isReorderActive,
            sortMode: orderInfo.sortMode
        });

        const gridHtml = tVideos.length === 0
            ? `<p style="color:var(--secondary-text); font-size:0.85rem; margin:0;">${escapeHtml(gt('noVideos'))}</p>`
            : `<div class="portal-items-grid" id="teacher-videos-grid">${buildGroupedCardsHtml(tVideos, (v, idx, total) => {
                const yId = dataStore.getYoutubeId(v.youtubeUrl);
                const thumb = yId ? `https://img.youtube.com/vi/${yId}/hqdefault.jpg` : '';
                const isPinnedItem = !orderInfo.isReorderActive && typeof dataStore.isContentItemPinned === 'function' && dataStore.isContentItemPinned(v.id);
                const canMove = orderInfo.isReorderActive && canUserMoveReorderItem(v);
                const cleanCh = cleanDisplayChapter(v.chapter || '');
                return `
                    <div class="content-card-box ${isPinnedItem ? 'pinned-content-card' : ''}" ${orderInfo.isReorderActive ? `data-reorder-card-id="${escapeHtml(v.id)}" data-can-drag="${canMove ? '1' : '0'}"` : ''}>
                        ${orderInfo.isReorderActive ? renderReorderBarHtml(v, idx, total, canMove) : ''}
                        ${thumb ? `
                            <div style="position:relative; width:100%; padding-bottom:56.25%; border-radius:10px; overflow:hidden; background:#000;">
                                <img src="${thumb}" alt="${escapeHtml(v.title)}" style="position:absolute; inset:0; width:100%; height:100%; object-fit:cover;">
                                <button type="button" class="btn-play-video" data-video-id="${escapeHtml(v.id)}" style="position:absolute; top:50%; left:50%; transform:translate(-50%,-50%); width:46px; height:46px; border-radius:50%; background:rgba(220,38,38,0.9); border:none; color:#fff; font-size:1.1rem; cursor:pointer;">
                                    <i class="fas fa-play"></i>
                                </button>
                            </div>
                        ` : ''}
                        <div>
                            <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
                                <h4 style="margin:0 0 4px; font-size:0.96rem; flex:1;">${escapeHtml(v.title)}</h4>
                                ${!orderInfo.isReorderActive ? renderItemPinButtonHtml(v.id, true) : ''}
                            </div>
                            ${cleanCh ? `<p style="margin:0; font-size:0.78rem; color:var(--blue-accent); font-weight:700;"><i class="fas fa-book-open"></i> ${escapeHtml(cleanCh)}</p>` : ''}
                            ${v.description ? `<p style="margin:5px 0 0; font-size:0.78rem; color:var(--secondary-text); opacity:0.9; line-height:1.45; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden;">${escapeHtml(stripSectionMarkerTags(v.description))}</p>` : ''}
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
            }, { sortMode: orderInfo.sortMode, isReorderActive: orderInfo.isReorderActive })}</div>`;

        teacherDetailSections.innerHTML = `
            <div>
                <h4 style="margin:0 0 10px; font-size:1.05rem;"><i class="fas fa-play-circle" style="color:#e63946;"></i> ${escapeHtml(gt('videosWord'))} (${tVideos.length})</h4>
                <div id="teacher-videos-order-toolbar">${toolbarHtml}</div>
                ${gridHtml}
            </div>
        `;

        const tvToolbar = document.getElementById('teacher-videos-order-toolbar');
        bindSectionOrderToolbarEvents(tvToolbar, {
            sectionKey: secKey,
            scope: orderInfo.scope,
            itemsForReorder: tVideos,
            onReRender: () => renderTeacherDetail(teacher)
        });
        bindCommonCardOrderAndPinEvents(teacherDetailSections, secKey, () => renderTeacherDetail(teacher));

        teacherDetailSections.querySelectorAll('.btn-play-video').forEach(btn => {
            btn.addEventListener('click', () => {
                const vid = tVideos.find(v => v.id === btn.getAttribute('data-video-id'));
                if (vid) openVideoModal(vid);
            });
        });

        teacherDetailSections.querySelectorAll('.btn-edit-content-item').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const id = btn.getAttribute('data-item-id');
                const type = btn.getAttribute('data-item-type') || 'video';
                const found = tVideos.find(item => String(item.id) === String(id));
                if (found && window.CloudflareLessons && typeof window.CloudflareLessons.openUniversalEditModal === 'function') {
                    window.CloudflareLessons.openUniversalEditModal({
                        item: found,
                        type: type,
                        source: found.source === 'cloudflare' ? 'cloudflare' : 'local',
                        isAdmin: isContentAdminMode(),
                        onSaved: () => refreshAllSubjectPanels()
                    });
                }
            });
        });
    }

    if (detailTeacherCopyLinkBtn) {
        detailTeacherCopyLinkBtn.addEventListener('click', async () => {
            if (!selectedDetailTeacher) return;
            const relUrl = (typeof dataStore.getTeacherProfileUrl === 'function')
                ? dataStore.getTeacherProfileUrl(selectedDetailTeacher)
                : `teacher-profile.html?teacher=${encodeURIComponent(selectedDetailTeacher.id)}`;
            let fullUrl = relUrl;
            try { fullUrl = new URL(relUrl, window.location.href).href; } catch (e) {}
            try {
                if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                    await navigator.clipboard.writeText(fullUrl);
                } else {
                    const ta = document.createElement('textarea');
                    ta.value = fullUrl;
                    ta.style.position = 'fixed';
                    ta.style.opacity = '0';
                    document.body.appendChild(ta);
                    ta.select();
                    document.execCommand('copy');
                    document.body.removeChild(ta);
                }
            } catch (e) {
                const ta = document.createElement('textarea');
                ta.value = fullUrl;
                ta.style.position = 'fixed';
                ta.style.opacity = '0';
                document.body.appendChild(ta);
                ta.select();
                try { document.execCommand('copy'); } catch (ex) {}
                document.body.removeChild(ta);
            }
            notifyUser(gt('profileLinkCopied'), 'success');
        });
    }

    if (detailTeacherPinBtn) {
        detailTeacherPinBtn.addEventListener('click', () => {
            if (isGuestSession() || !selectedDetailTeacher) return;
            const res = dataStore.togglePinTeacher(selectedDetailTeacher.id);
            notifyUser(res.pinned ? gt('pinNotifyOn') : gt('pinNotifyOff'), 'success');
            refreshAllSubjectPanels();
        });
    }

    if (closeTeacherDetailBtn) {
        closeTeacherDetailBtn.addEventListener('click', () => {
            reorderSession = null;
            selectedDetailTeacher = null;
            renderTeachersSection();
        });
    }

    // ==========================================
    // SECTION 2 & 3: MALZAMA & AI EXPLANATIONS (HTML)
    // ==========================================
    function renderDocCardMarkup(item, isHtmlMode = false, extraOpts = {}) {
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
        const isReorderActive = Boolean(extraOpts && extraOpts.isReorderActive);
        const isPinnedItem = !isReorderActive && typeof dataStore.isContentItemPinned === 'function' && dataStore.isContentItemPinned(item.id);
        const canMove = isReorderActive && Boolean(extraOpts.canMove);
        const cleanCh = cleanDisplayChapter(item.chapter || '');

        return `
            <div class="content-card-box ${isPinnedItem ? 'pinned-content-card' : ''}" ${isReorderActive ? `data-reorder-card-id="${escapeHtml(item.id)}" data-can-drag="${canMove ? '1' : '0'}"` : ''}>
                ${isReorderActive ? renderReorderBarHtml(item, extraOpts.idx || 0, extraOpts.total || 1, canMove) : ''}
                <div>
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:8px; flex-wrap:wrap;">
                        <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                            <span class="format-tag ${ft}"><i class="fas ${typeIcon}"></i> ${ft.toUpperCase()}</span>
                            <span style="font-size:0.7rem; padding:2px 7px; border-radius:6px; background:rgba(37,99,235,0.12); color:var(--blue-accent); font-weight:700;">${escapeHtml(langBadge)}</span>
                        </div>
                        <div style="display:flex; align-items:center; gap:6px;">
                            ${item.fileSize ? `<span style="font-size:0.75rem; color:var(--secondary-text);">${escapeHtml(item.fileSize)}</span>` : ''}
                            ${!isReorderActive ? renderItemPinButtonHtml(item.id, true) : ''}
                        </div>
                    </div>
                    <h4 style="margin:0 0 5px; font-size:1.02rem; color:var(--primary-text);">${escapeHtml(item.title)}</h4>
                    <div style="font-size:0.78rem; color:var(--blue-accent); font-weight:600; margin-bottom:6px;">
                        <i class="fas fa-chalkboard-teacher"></i> ${escapeHtml(item.teacherName || gt('roleTeacher'))}
                    </div>
                    ${cleanCh ? `<div style="font-size:0.76rem; color:var(--blue-accent); font-weight:700; margin-bottom:4px;"><i class="fas fa-book-open"></i> ${escapeHtml(cleanCh)}</div>` : ''}
                    <p style="margin:0; font-size:0.8rem; color:var(--secondary-text); line-height:1.45;">
                        ${escapeHtml(stripSectionMarkerTags(item.description || '') || cleanCh)}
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

        const rawFiltered = malzamaTeacherFilter === 'all'
            ? nonHtml
            : nonHtml.filter(m => String(m.teacherId) === String(malzamaTeacherFilter));

        const secKey = 'malzama';
        const orderInfo = applySectionOrderAndPins(rawFiltered, { sectionKey: secKey, teacherFilterVal: malzamaTeacherFilter });
        const filtered = orderInfo.sortedItems;

        if (malzamaOrderToolbarEl) {
            malzamaOrderToolbarEl.innerHTML = renderSectionOrderToolbarHtml({
                sectionKey: secKey,
                itemCount: filtered.length,
                canReorder: canSectionBeReorderedByUser(filtered),
                isReorderActive: orderInfo.isReorderActive,
                sortMode: orderInfo.sortMode
            });
            bindSectionOrderToolbarEvents(malzamaOrderToolbarEl, {
                sectionKey: secKey,
                scope: orderInfo.scope,
                itemsForReorder: filtered,
                onReRender: renderMalzamaSection
            });
        }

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

        malzamaContainer.innerHTML = buildGroupedCardsHtml(filtered, (m, idx, total) => renderDocCardMarkup(m, false, {
            isReorderActive: orderInfo.isReorderActive,
            idx,
            total,
            canMove: canUserMoveReorderItem(m)
        }), { sortMode: orderInfo.sortMode, isReorderActive: orderInfo.isReorderActive });

        bindCommonCardOrderAndPinEvents(malzamaContainer, secKey, renderMalzamaSection);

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
            reorderSession = null;
            malzamaTeacherFilter = malzamaTeacherFilterEl.value;
            renderMalzamaSection();
        });
    }

    function renderAiExplainSection() {
        const { htmlItems: rawHtmlItems } = getSubjectMalzamas();
        if (countAiExplainEl) countAiExplainEl.textContent = rawHtmlItems.length;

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

        const secKey = 'ai-explain';
        const orderInfo = applySectionOrderAndPins(rawHtmlItems, { sectionKey: secKey, teacherFilterVal: 'all' });
        const htmlItems = orderInfo.sortedItems;

        if (aiExplainOrderToolbarEl) {
            aiExplainOrderToolbarEl.innerHTML = renderSectionOrderToolbarHtml({
                sectionKey: secKey,
                itemCount: htmlItems.length,
                canReorder: canSectionBeReorderedByUser(htmlItems),
                isReorderActive: orderInfo.isReorderActive,
                sortMode: orderInfo.sortMode
            });
            bindSectionOrderToolbarEvents(aiExplainOrderToolbarEl, {
                sectionKey: secKey,
                scope: orderInfo.scope,
                itemsForReorder: htmlItems,
                onReRender: renderAiExplainSection
            });
        }

        if (!aiExplainContainer) return;

        if (htmlItems.length === 0) {
            aiExplainContainer.innerHTML = `
                <div style="grid-column:1 / -1; text-align:center; padding:32px 18px; color:var(--secondary-text); border:1px dashed var(--border-color); border-radius:14px;">
                    <i class="fas fa-code" style="font-size:2.2rem; opacity:0.45; margin-bottom:8px; color:#0284c7;"></i>
                    <p style="margin:0 0 12px;">${escapeHtml(gt('noHtmlSection'))}</p>
                    <div style="display:flex; justify-content:center; gap:8px; flex-wrap:wrap;">
                        <button type="button" id="ai-explain-jump-ask-btn" class="btn-action-secondary">
                            <i class="fas fa-robot"></i> ${escapeHtml(gt('askAiAction'))}
                        </button>
                    </div>
                </div>
            `;
            const jumpBtn = document.getElementById('ai-explain-jump-ask-btn');
            if (jumpBtn) jumpBtn.addEventListener('click', () => switchSubjectTab('ask-ai'));
            return;
        }

        aiExplainContainer.innerHTML = buildGroupedCardsHtml(htmlItems, (m, idx, total) => renderDocCardMarkup(m, true, {
            isReorderActive: orderInfo.isReorderActive,
            idx,
            total,
            canMove: canUserMoveReorderItem(m)
        }), { sortMode: orderInfo.sortMode, isReorderActive: orderInfo.isReorderActive });

        bindCommonCardOrderAndPinEvents(aiExplainContainer, secKey, renderAiExplainSection);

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

            const aiCtrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
            const aiTimer = aiCtrl ? setTimeout(() => { try { aiCtrl.abort(); } catch (err) {} }, 35000) : null;
            try {
                const promptText = `Explain the topic "${topic}" from the subject "${subName}" (${getGradeContextLabel()}) clearly and accurately in ${langTarget}. Include key points and a clear example.`;
                const resp = await fetch(`/api/gemini/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
                    method: 'POST',
                    headers,
                    signal: aiCtrl ? aiCtrl.signal : undefined,
                    body: JSON.stringify({
                        contents: [{ role: 'user', parts: [{ text: promptText }] }],
                        generationConfig: { maxOutputTokens: 1600, thinkingConfig: { thinkingBudget: 0 } }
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
                    const errMsg = err && err.name === 'AbortError' ? 'Request timed out. Please try again.' : (err && err.message ? err.message : '');
                    aiExplainLiveResult.textContent = formatAiError(errMsg);
                    aiExplainLiveResult.style.display = 'block';
                }
            } finally {
                if (aiTimer) clearTimeout(aiTimer);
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
                const actor = getCurrentActorInfo();
                await window.CloudflareLessons.uploadLesson({
                    file,
                    meta: {
                        user_id: user.id,
                        author_name: actor.name,
                        role: 'teacher',
                        teacherName: actor.name,
                        teacherId: actor.id,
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

        // Show studio shortcut ONLY for Admin or Admin-Approved Teacher
        if (flashcardStudioLink) {
            const isAdmin = !isGuestSession() && isContentAdminMode();
            if (isAdmin) {
                flashcardStudioLink.style.display = 'inline-flex';
                flashcardStudioLink.href = 'admin-panel.html';
            } else if (isApprovedTeacherOrAdmin()) {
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

        const rawDeck = flashcardTeacherFilter === 'all'
            ? allCards
            : allCards.filter(c => String(c.teacherId) === String(flashcardTeacherFilter));

        const secKey = 'flashcards';
        const orderInfo = applySectionOrderAndPins(rawDeck, { sectionKey: secKey, teacherFilterVal: flashcardTeacherFilter });
        const deck = (Array.isArray(flashcardShuffledIds) && flashcardShuffledIds.length > 0 && !orderInfo.isReorderActive)
            ? rawDeck
            : orderInfo.sortedItems;

        if (flashcardsOrderToolbarEl) {
            flashcardsOrderToolbarEl.innerHTML = renderSectionOrderToolbarHtml({
                sectionKey: secKey,
                itemCount: deck.length,
                canReorder: canSectionBeReorderedByUser(deck),
                isReorderActive: orderInfo.isReorderActive,
                sortMode: orderInfo.sortMode
            });
            bindSectionOrderToolbarEvents(flashcardsOrderToolbarEl, {
                sectionKey: secKey,
                scope: orderInfo.scope,
                itemsForReorder: orderInfo.sortedItems,
                onSortChanged: () => {
                    flashcardShuffledIds = null;
                    flashcardIndex = 0;
                    flashcardFlipped = false;
                    flashcardHintShown = false;
                },
                onReRender: renderFlashcardsSection
            });
        }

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
                        <button type="button" id="fc-empty-ask-ai-btn" class="btn-action-secondary">
                            <i class="fas fa-robot"></i> ${escapeHtml(gt('askAiAction'))}
                        </button>
                    </div>
                </div>
            `;
            const emptyAiBtn = document.getElementById('fc-empty-ask-ai-btn');
            if (emptyAiBtn) emptyAiBtn.addEventListener('click', () => switchSubjectTab('ask-ai'));
            return;
        }

        if (orderInfo.isReorderActive) {
            flashcardGridView.style.display = 'none';
            flashcardStageWrap.style.display = 'block';
            flashcardStageWrap.innerHTML = `
                <div class="reorder-list-wrap">
                    ${deck.map((card, idx) => {
                        const canMove = canUserMoveReorderItem(card);
                        const cleanCh = cleanDisplayChapter(card.chapter || '');
                        return `
                            <div class="reorder-row-card" data-reorder-card-id="${escapeHtml(card.id)}" data-can-drag="${canMove ? '1' : '0'}">
                                ${renderReorderBarHtml(card, idx, total, canMove)}
                                <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px; flex-wrap:wrap;">
                                    <div style="flex:1; min-width:200px;">
                                        <div style="font-weight:800; font-size:0.95rem; color:var(--primary-text);">${escapeHtml(card.front)}</div>
                                        <div style="font-size:0.82rem; color:var(--secondary-text); margin-top:4px;">${escapeHtml(card.back)}</div>
                                    </div>
                                    <div style="display:flex; flex-direction:column; align-items:flex-end; gap:4px; font-size:0.75rem; color:var(--secondary-text);">
                                        ${cleanCh ? `<span style="color:var(--blue-accent); font-weight:700;"><i class="fas fa-book-open"></i> ${escapeHtml(cleanCh)}</span>` : ''}
                                        <span>${escapeHtml(card.teacherName || '')}</span>
                                    </div>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            `;
            bindCommonCardOrderAndPinEvents(flashcardStageWrap, secKey, renderFlashcardsSection);
            return;
        }

        if (flashcardIndex >= total) flashcardIndex = 0;
        if (flashcardIndex < 0) flashcardIndex = total - 1;

        if (flashcardGridMode) {
            flashcardStageWrap.style.display = 'none';
            flashcardGridView.style.display = 'grid';
            flashcardGridView.innerHTML = buildGroupedCardsHtml(deck, (card, idx) => {
                const isKnown = flashcardKnownIds.has(card.id);
                const isPinnedItem = typeof dataStore.isContentItemPinned === 'function' && dataStore.isContentItemPinned(card.id);
                const cleanCh = cleanDisplayChapter(card.chapter || '');
                return `
                    <div class="content-card-box ${isPinnedItem ? 'pinned-content-card' : ''}" style="${isKnown ? 'border-color:rgba(16,185,129,0.55);' : ''}">
                        <div>
                            <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:8px; font-size:0.75rem; color:var(--secondary-text);">
                                <span>#${idx + 1} • ${escapeHtml(cleanCh || gt('flashcardsWord'))}</span>
                                <div style="display:flex; align-items:center; gap:6px;">
                                    <span>${isKnown ? `✅ ${escapeHtml(gt('fcKnownBadge'))}` : escapeHtml(card.teacherName || '')}</span>
                                    ${renderItemPinButtonHtml(card.id, true)}
                                </div>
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
            }, { sortMode: orderInfo.sortMode, isReorderActive: false });

            bindCommonCardOrderAndPinEvents(flashcardGridView, secKey, renderFlashcardsSection);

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
        const isPinnedCard = typeof dataStore.isContentItemPinned === 'function' && dataStore.isContentItemPinned(card.id);
        const cleanCh = cleanDisplayChapter(card.chapter || '');

        flashcardStageWrap.innerHTML = `
            <div class="flashcard-scene">
                <div id="flashcard-active-card" class="flashcard-card-3d ${flashcardFlipped ? 'is-flipped' : ''}">
                    <div class="flashcard-face flashcard-face-front" ${isPinnedCard ? 'style="border-color:rgba(245,158,11,0.75);"' : ''}>
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; font-size:0.78rem; color:var(--secondary-text);">
                            <span style="padding:3px 10px; border-radius:999px; background:rgba(37,99,235,0.12); color:var(--blue-accent); font-weight:700;">
                                ${isPinnedCard ? '📌 ' : ''}${escapeHtml(gt('fcFrontLabel'))}
                            </span>
                            <span>${escapeHtml(cleanCh || card.subject || '')} • ${escapeHtml(card.teacherName || '')}</span>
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
                            <span>${isKnown ? `✅ ${escapeHtml(gt('fcKnownBadge'))}` : escapeHtml(cleanCh)}</span>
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
                ${renderItemPinButtonHtml(card.id, false)}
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

        bindCommonCardOrderAndPinEvents(flashcardStageWrap, secKey, renderFlashcardsSection);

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
            reorderSession = null;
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
        const allQuizzes = getSubjectQuizzes();
        if (countQuizzesEl) countQuizzesEl.textContent = allQuizzes.length;

        if (quizTeacherFilterEl) {
            const seenTeachers = new Map();
            allQuizzes.forEach(q => {
                if (!q.teacherId) return;
                const key = String(q.teacherId);
                const prev = seenTeachers.get(key) || { name: q.teacherName || gt('roleTeacher'), count: 0 };
                prev.count += 1;
                seenTeachers.set(key, prev);
            });
            const prevVal = String(quizTeacherFilter || 'all');
            quizTeacherFilterEl.innerHTML = `<option value="all">${escapeHtml(gt('allTeachers'))} (${allQuizzes.length})</option>` +
                Array.from(seenTeachers.entries()).map(([tid, info]) => `<option value="${escapeHtml(tid)}">${escapeHtml(info.name)} (${info.count})</option>`).join('');
            if (prevVal !== 'all' && seenTeachers.has(prevVal)) {
                quizTeacherFilterEl.value = prevVal;
            } else {
                quizTeacherFilter = 'all';
                quizTeacherFilterEl.value = 'all';
            }
        }

        const rawQuizzes = quizTeacherFilter === 'all'
            ? allQuizzes
            : allQuizzes.filter(q => String(q.teacherId) === String(quizTeacherFilter));

        const secKey = 'quizzes';
        const orderInfo = applySectionOrderAndPins(rawQuizzes, { sectionKey: secKey, teacherFilterVal: quizTeacherFilter });
        const quizzes = orderInfo.sortedItems;

        if (quizzesOrderToolbarEl) {
            quizzesOrderToolbarEl.innerHTML = renderSectionOrderToolbarHtml({
                sectionKey: secKey,
                itemCount: quizzes.length,
                canReorder: canSectionBeReorderedByUser(quizzes),
                isReorderActive: orderInfo.isReorderActive,
                sortMode: orderInfo.sortMode
            });
            bindSectionOrderToolbarEvents(quizzesOrderToolbarEl, {
                sectionKey: secKey,
                scope: orderInfo.scope,
                itemsForReorder: quizzes,
                onSortChanged: () => {
                    quizCurrentIndex = 0;
                    quizShowResult = false;
                },
                onReRender: renderQuizzesSection
            });
        }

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
                        <button type="button" id="quiz-empty-ask-ai-btn" class="btn-action-secondary">
                            <i class="fas fa-robot"></i> ${escapeHtml(gt('askAiAction'))}
                        </button>
                    </div>
                </div>
            `;
            const b = document.getElementById('quiz-empty-ask-ai-btn');
            if (b) b.addEventListener('click', () => switchSubjectTab('ask-ai'));
            return;
        }

        if (orderInfo.isReorderActive) {
            updateQuizScoreUI(quizzes);
            quizzesContainer.innerHTML = `
                <div class="reorder-list-wrap">
                    ${quizzes.map((qItem, idx) => {
                        const canMove = canUserMoveReorderItem(qItem);
                        const cleanCh = cleanDisplayChapter(qItem.chapter || '');
                        return `
                            <div class="reorder-row-card" data-reorder-card-id="${escapeHtml(qItem.id)}" data-can-drag="${canMove ? '1' : '0'}">
                                ${renderReorderBarHtml(qItem, idx, quizzes.length, canMove)}
                                <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px; flex-wrap:wrap;">
                                    <div style="flex:1; min-width:200px; font-weight:800; font-size:0.95rem; color:var(--primary-text);">
                                        ${escapeHtml(qItem.question)}
                                    </div>
                                    <div style="display:flex; flex-direction:column; align-items:flex-end; gap:4px; font-size:0.75rem; color:var(--secondary-text);">
                                        ${cleanCh ? `<span style="color:var(--blue-accent); font-weight:700;"><i class="fas fa-book-open"></i> ${escapeHtml(cleanCh)}</span>` : ''}
                                        <span>${escapeHtml(qItem.teacherName || '')}</span>
                                    </div>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            `;
            bindCommonCardOrderAndPinEvents(quizzesContainer, secKey, renderQuizzesSection);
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
        const isPinnedQ = typeof dataStore.isContentItemPinned === 'function' && dataStore.isContentItemPinned(q.id);
        const cleanQCh = cleanDisplayChapter(q.chapter || '');

        quizzesContainer.innerHTML = `
            <div class="content-card-box ${isPinnedQ ? 'pinned-content-card' : ''}" style="padding:20px 18px;">
                <div>
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px; font-size:0.8rem; color:var(--secondary-text); flex-wrap:wrap;">
                        <span style="padding:3px 10px; border-radius:999px; background:rgba(37,99,235,0.12); color:var(--blue-accent); font-weight:700;">
                            ${quizCurrentIndex + 1} / ${quizzes.length} ${cleanQCh ? `• ${escapeHtml(cleanQCh)}` : ''}
                        </span>
                        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                            <span>${escapeHtml(q.teacherName || '')}</span>
                            ${renderItemPinButtonHtml(q.id, true)}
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

        bindCommonCardOrderAndPinEvents(quizzesContainer, secKey, renderQuizzesSection);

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

    if (quizTeacherFilterEl) {
        quizTeacherFilterEl.addEventListener('change', () => {
            reorderSession = null;
            quizTeacherFilter = quizTeacherFilterEl.value || 'all';
            quizCurrentIndex = 0;
            quizShowResult = false;
            renderQuizzesSection();
        });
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
    // SECTION 7: SUBJECT SUMMARY (کورتیا بابەتی)
    // ==========================================
    function readFileAsDataUrlSafe(file) {
        return new Promise((resolve, reject) => {
            try {
                const reader = new FileReader();
                reader.onload = () => resolve(String(reader.result || ''));
                reader.onerror = () => reject(new Error('File read error'));
                reader.readAsDataURL(file);
            } catch (err) {
                reject(err);
            }
        });
    }

    function detectDocFileType(file) {
        if (!file) return 'pdf';
        const name = String(file.name || '').toLowerCase();
        const mime = String(file.type || '').toLowerCase();
        if (name.endsWith('.html') || name.endsWith('.htm') || mime.includes('html')) return 'html';
        if (mime.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/i.test(name)) return 'image';
        if (name.endsWith('.pptx') || name.endsWith('.ppt') || mime.includes('presentation')) return 'pptx';
        return 'pdf';
    }

    function getCurrentActorInfo() {
        const cfUser = (window.CloudflareLessons && typeof window.CloudflareLessons.getCurrentUser === 'function')
            ? window.CloudflareLessons.getCurrentUser()
            : null;
        if (dataStore && typeof dataStore.resolvePublishingTeacher === 'function') {
            const resolved = dataStore.resolvePublishingTeacher(cfUser);
            return { id: String(resolved.id), name: String(resolved.name), cfUser };
        }
        const curTeacher = dataStore && typeof dataStore.getCurrentTeacher === 'function' ? dataStore.getCurrentTeacher() : null;
        const baseHussein = dataStore && typeof dataStore.getTeacherById === 'function' ? dataStore.getTeacherById('t_hussein') : null;
        const id = (curTeacher && curTeacher.id && curTeacher.id !== 'admin')
            ? curTeacher.id
            : ((baseHussein && baseHussein.id) || (cfUser && cfUser.id) || 't_hussein');
        const candName = (curTeacher && curTeacher.name) || (baseHussein && baseHussein.name) || (cfUser && (cfUser.full_name || cfUser.username));
        const name = (!isGenericAdminLabel(candName) && candName) ? candName : (gt('roleTeacher') || 'مامۆستا');
        return { id: String(id), name: String(name), cfUser };
    }

    function renderSummarySection() {
        const rawItems = getSubjectSummaries();
        if (countSummaryEl) countSummaryEl.textContent = rawItems.length;

        const canAdd = canManageOrDownload();
        if (summaryTeacherAddToggleBtn) summaryTeacherAddToggleBtn.style.display = canAdd ? 'inline-flex' : 'none';
        if (!canAdd && summaryTeacherAddBox) summaryTeacherAddBox.style.display = 'none';

        const savedAiSummary = aiSummaryOutputs[getAiSubjectKey()] || '';
        if (summaryStudentAiResult) {
            if (savedAiSummary) {
                summaryStudentAiResult.textContent = savedAiSummary;
                summaryStudentAiResult.style.display = 'block';
            } else {
                summaryStudentAiResult.style.display = 'none';
                summaryStudentAiResult.textContent = '';
            }
        }

        const secKey = 'summary';
        const orderInfo = applySectionOrderAndPins(rawItems, { sectionKey: secKey, teacherFilterVal: 'all' });
        const items = orderInfo.sortedItems;

        if (summaryOrderToolbarEl) {
            summaryOrderToolbarEl.innerHTML = renderSectionOrderToolbarHtml({
                sectionKey: secKey,
                itemCount: items.length,
                canReorder: canSectionBeReorderedByUser(items),
                isReorderActive: orderInfo.isReorderActive,
                sortMode: orderInfo.sortMode
            });
            bindSectionOrderToolbarEvents(summaryOrderToolbarEl, {
                sectionKey: secKey,
                scope: orderInfo.scope,
                itemsForReorder: items,
                onReRender: renderSummarySection
            });
        }

        if (!summaryContainer) return;

        if (items.length === 0) {
            summaryContainer.innerHTML = `
                <div style="grid-column:1 / -1; text-align:center; padding:32px 18px; color:var(--secondary-text); border:1px dashed var(--border-color); border-radius:14px;">
                    <i class="fas fa-book-open" style="font-size:2.2rem; opacity:0.45; margin-bottom:8px; color:#d97706;"></i>
                    <p style="margin:0 0 12px;">${escapeHtml(gt('noSummarySection'))}</p>
                    <div style="display:flex; justify-content:center; gap:8px; flex-wrap:wrap;">
                        <button type="button" id="summary-empty-ask-btn" class="btn-action-secondary">
                            <i class="fas fa-robot"></i> ${escapeHtml(gt('askAiAction'))}
                        </button>
                    </div>
                </div>
            `;
            const emptyAskBtn = document.getElementById('summary-empty-ask-btn');
            if (emptyAskBtn) emptyAskBtn.addEventListener('click', () => switchSubjectTab('ask-ai'));
            return;
        }

        summaryContainer.innerHTML = buildGroupedCardsHtml(items, (item, idx, total) => {
            const hasDoc = Boolean(item.fileUrl || item.fileData || item.htmlContent);
            const isHtml = isHtmlLesson(item);
            const canEdit = canEditContentItem(item) || (isContentAdminMode() && !isGuestSession());
            const canMove = orderInfo.isReorderActive && canUserMoveReorderItem(item);
            if (hasDoc) {
                return renderDocCardMarkup(item, isHtml, {
                    isReorderActive: orderInfo.isReorderActive,
                    idx,
                    total,
                    canMove
                });
            }
            const isPinnedItem = !orderInfo.isReorderActive && typeof dataStore.isContentItemPinned === 'function' && dataStore.isContentItemPinned(item.id);
            const cleanCh = cleanDisplayChapter(item.chapter || '');
            return `
                <div class="content-card-box ${isPinnedItem ? 'pinned-content-card' : ''}" ${orderInfo.isReorderActive ? `data-reorder-card-id="${escapeHtml(item.id)}" data-can-drag="${canMove ? '1' : '0'}"` : ''}>
                    ${orderInfo.isReorderActive ? renderReorderBarHtml(item, idx, total, canMove) : ''}
                    <div>
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:8px; flex-wrap:wrap;">
                            <span class="format-tag" style="background:rgba(217,119,6,0.14); color:#d97706;"><i class="fas fa-book-open"></i> ${escapeHtml(gt('tabSummary'))}</span>
                            <div style="display:flex; align-items:center; gap:6px;">
                                <span style="font-size:0.74rem; color:var(--secondary-text);">${escapeHtml(item.teacherName || gt('roleTeacher'))}</span>
                                ${!orderInfo.isReorderActive ? renderItemPinButtonHtml(item.id, true) : ''}
                            </div>
                        </div>
                        <h4 style="margin:0 0 6px; font-size:1.02rem; color:var(--primary-text);">${escapeHtml(item.title)}</h4>
                        ${cleanCh ? `<div style="font-size:0.76rem; color:var(--blue-accent); font-weight:700; margin-bottom:6px;"><i class="fas fa-book-open"></i> ${escapeHtml(cleanCh)}</div>` : ''}
                        <div style="font-size:0.86rem; line-height:1.7; color:var(--primary-text); white-space:pre-line; background:var(--surface-alt); padding:10px 12px; border-radius:10px; border:1px solid var(--border-color);">
                            ${escapeHtml(stripSectionMarkerTags(item.description || item.content || ''))}
                        </div>
                    </div>
                    ${canEdit ? `
                        <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:8px;">
                            <button type="button" class="btn-action-secondary btn-del-summary-item" data-summary-id="${escapeHtml(item.id)}" data-summary-source="${escapeHtml(item.source || 'local')}" style="min-height:34px; padding:4px 10px; font-size:0.78rem; color:#ef4444; border-color:rgba(239,68,68,0.4);">
                                <i class="fas fa-trash-alt"></i>
                            </button>
                        </div>
                    ` : ''}
                </div>
            `;
        }, { sortMode: orderInfo.sortMode, isReorderActive: orderInfo.isReorderActive });

        bindCommonCardOrderAndPinEvents(summaryContainer, secKey, renderSummarySection);

        summaryContainer.querySelectorAll('.btn-open-doc').forEach(btn => {
            btn.addEventListener('click', () => {
                const docId = btn.getAttribute('data-doc-id');
                const found = items.find(i => String(i.id) === String(docId));
                if (found) openDocumentModal(found, { id: found.teacherId, name: found.teacherName || gt('roleTeacher') });
            });
        });

        summaryContainer.querySelectorAll('.btn-edit-content-item').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const docId = btn.getAttribute('data-item-id');
                const found = items.find(i => String(i.id) === String(docId));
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

        summaryContainer.querySelectorAll('.btn-del-summary-item').forEach(btn => {
            btn.addEventListener('click', async () => {
                const sid = btn.getAttribute('data-summary-id');
                const src = btn.getAttribute('data-summary-source');
                if (src === 'cloudflaredb') {
                    subjectSummariesExtra = subjectSummariesExtra.filter(s => String(s.id) !== String(sid));
                    try { localStorage.setItem('tp_subject_summaries_v1', JSON.stringify(subjectSummariesExtra)); } catch (e) {}
                    if (window.CloudflareDB) {
                        window.CloudflareDB.collection('subject_summaries').doc(sid).delete().catch(() => {});
                    }
                } else if (dataStore && typeof dataStore.deleteContent === 'function') {
                    dataStore.deleteContent(sid, 'malzama');
                }
                renderSummarySection();
            });
        });
    }

    if (summaryStudentAiToggleBtn && summaryStudentAiBox) {
        summaryStudentAiToggleBtn.addEventListener('click', () => {
            const isHidden = summaryStudentAiBox.style.display === 'none' || !summaryStudentAiBox.style.display;
            summaryStudentAiBox.style.display = isHidden ? 'block' : 'none';
            if (isHidden && summaryStudentAiTopic) summaryStudentAiTopic.focus();
        });
    }

    if (summaryStudentAiForm) {
        summaryStudentAiForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const topic = summaryStudentAiTopic ? summaryStudentAiTopic.value.trim() : '';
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

            if (summaryStudentAiGenBtn) {
                summaryStudentAiGenBtn.disabled = true;
                summaryStudentAiGenBtn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> ${escapeHtml(gt('waitMsg'))}`;
            }
            if (summaryStudentAiResult) {
                summaryStudentAiResult.style.display = 'block';
                summaryStudentAiResult.textContent = `⏳ ${modelLabel} ...`;
            }

            const aiCtrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
            const aiTimer = aiCtrl ? setTimeout(() => { try { aiCtrl.abort(); } catch (err) {} }, 35000) : null;
            try {
                const promptText = `Create a concise, crystal-clear study summary (كورتیا بابەتی) with bulleted key concepts, definitions, and formulas (if any) for "${topic}" in subject "${subName}" (${getGradeContextLabel()}). Write strictly in ${langTarget}.`;
                const resp = await fetch(`/api/gemini/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
                    method: 'POST',
                    headers,
                    signal: aiCtrl ? aiCtrl.signal : undefined,
                    body: JSON.stringify({
                        contents: [{ role: 'user', parts: [{ text: promptText }] }],
                        generationConfig: { maxOutputTokens: 1600, thinkingConfig: { thinkingBudget: 0 } }
                    })
                });
                const data = await resp.json().catch(() => ({}));
                if (!resp.ok) {
                    throw new Error((data && data.error && data.error.message) || `HTTP ${resp.status}`);
                }
                const text = (data?.candidates?.[0]?.content?.parts || []).map(p => p?.text || '').join('').trim();
                if (!text) throw new Error('Empty AI response.');
                aiSummaryOutputs[getAiSubjectKey()] = text;
                if (summaryStudentAiResult) {
                    summaryStudentAiResult.textContent = text;
                    summaryStudentAiResult.style.display = 'block';
                }
            } catch (err) {
                if (summaryStudentAiResult) {
                    const errMsg = err && err.name === 'AbortError' ? 'Request timed out. Please try again.' : (err && err.message ? err.message : '');
                    summaryStudentAiResult.textContent = formatAiError(errMsg);
                    summaryStudentAiResult.style.display = 'block';
                }
            } finally {
                if (aiTimer) clearTimeout(aiTimer);
                if (summaryStudentAiGenBtn) {
                    summaryStudentAiGenBtn.disabled = false;
                    summaryStudentAiGenBtn.innerHTML = `<i class="fas fa-bolt"></i> ${escapeHtml(gt('generateBtn'))}`;
                }
            }
        });
    }

    if (summaryTeacherAddToggleBtn && summaryTeacherAddBox) {
        summaryTeacherAddToggleBtn.addEventListener('click', () => {
            if (!canManageOrDownload()) return;
            const isHidden = summaryTeacherAddBox.style.display === 'none' || !summaryTeacherAddBox.style.display;
            summaryTeacherAddBox.style.display = isHidden ? 'block' : 'none';
        });
    }
    if (summaryAddCancelBtn && summaryTeacherAddBox) {
        summaryAddCancelBtn.addEventListener('click', () => { summaryTeacherAddBox.style.display = 'none'; });
    }
    if (summaryTeacherAddForm) {
        summaryTeacherAddForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!canManageOrDownload()) return;
            const titleEl = document.getElementById('summary-add-title');
            const textEl = document.getElementById('summary-add-text');
            const fileEl = document.getElementById('summary-add-file');
            const submitBtn = document.getElementById('summary-add-submit-btn');

            const title = titleEl ? titleEl.value.trim() : '';
            const bodyText = textEl ? textEl.value.trim() : '';
            const file = fileEl && fileEl.files ? fileEl.files[0] : null;
            if (!title || (!bodyText && !file)) return;

            const actor = getCurrentActorInfo();
            const subObj = dataStore.getSubjectById(currentSelectedSubject, getActiveDeptParam(), getActiveStageParam());
            const subVal = subObj ? (subObj.id || subObj.name) : currentSelectedSubject;
            const normLang = window.normalizeLangCode ? window.normalizeLangCode(currentLanguage, 'ku_ba') : currentLanguage;

            if (submitBtn) submitBtn.disabled = true;
            try {
                if (file && window.CloudflareLessons && actor.cfUser && typeof window.CloudflareLessons.uploadLesson === 'function') {
                    await window.CloudflareLessons.uploadLesson({
                        file,
                        meta: {
                            user_id: actor.cfUser.id,
                            author_name: actor.name,
                            role: 'teacher',
                            teacherName: actor.name,
                            teacherId: actor.id,
                            title,
                            description: `${bodyText}\n[[section:summary]]`.trim(),
                            subject: subVal,
                            grade: String(pola),
                            branch: isTrackGrade() ? getActiveBranchParam() : '',
                            departmentId: getActiveDeptParam() || '',
                            stage: getActiveStageParam() || '',
                            lang: normLang,
                            dialect: window.langToDialect ? window.langToDialect(normLang) : normLang,
                            fileType: detectDocFileType(file),
                            fileName: file.name,
                            createdAt: new Date().toISOString()
                        }
                    });
                } else if (file) {
                    const dataUrl = await readFileAsDataUrlSafe(file);
                    dataStore.saveMalzama({
                        teacherId: actor.id,
                        teacherName: actor.name,
                        grade: String(pola),
                        branch: isTrackGrade() ? getActiveBranchParam() : '',
                        departmentId: getActiveDeptParam() || '',
                        stage: getActiveStageParam() || '',
                        subject: subVal,
                        chapter: '[[section:summary]]',
                        title,
                        fileType: detectDocFileType(file),
                        fileUrl: dataUrl,
                        fileData: dataUrl,
                        fileName: file.name,
                        fileSize: `${Math.max(1, Math.round(file.size / 1024))} KB`,
                        description: `${bodyText} [[section:summary]]`.trim(),
                        lang: normLang
                    });
                } else {
                    const summaryObj = {
                        id: 'sum_' + Date.now(),
                        teacherId: actor.id,
                        teacherName: actor.name,
                        grade: String(pola),
                        branch: isTrackGrade() ? getActiveBranchParam() : '',
                        departmentId: getActiveDeptParam() || '',
                        stage: getActiveStageParam() || '',
                        subject: subVal,
                        title,
                        description: bodyText,
                        section: 'summary',
                        lang: normLang,
                        createdAt: Date.now()
                    };
                    subjectSummariesExtra.unshift(summaryObj);
                    try { localStorage.setItem('tp_subject_summaries_v1', JSON.stringify(subjectSummariesExtra)); } catch (err) {}
                    if (window.CloudflareDB) {
                        window.CloudflareDB.collection('subject_summaries').doc(summaryObj.id).set(summaryObj, { merge: true }).catch(() => {});
                    }
                    if (dataStore && typeof dataStore.saveMalzama === 'function') {
                        dataStore.saveMalzama({
                            id: summaryObj.id,
                            teacherId: actor.id,
                            teacherName: actor.name,
                            grade: String(pola),
                            branch: isTrackGrade() ? getActiveBranchParam() : '',
                            departmentId: getActiveDeptParam() || '',
                            stage: getActiveStageParam() || '',
                            subject: subVal,
                            chapter: '[[section:summary]]',
                            title,
                            fileType: 'text',
                            description: `${bodyText} [[section:summary]]`.trim(),
                            lang: normLang
                        });
                    }
                }
                summaryTeacherAddForm.reset();
                if (summaryTeacherAddBox) summaryTeacherAddBox.style.display = 'none';
                notifyUser(gt('htmlPublished').replace('HTML ', ''), 'success');
                refreshAllSubjectPanels();
            } catch (err) {
                notifyUser(err?.message || 'Error saving summary.', 'error');
            } finally {
                if (submitBtn) submitBtn.disabled = false;
            }
        });
    }

    // ==========================================
    // SECTION 8: EXAMS & GENERAL QUESTIONS (پرسیار و ئەزموونێن گشتی)
    // ==========================================
    function renderExamsSection() {
        const allExams = getSubjectExams();
        if (countExamsEl) countExamsEl.textContent = allExams.length;

        const canAdd = canManageOrDownload();
        if (examsTeacherAddToggleBtn) examsTeacherAddToggleBtn.style.display = canAdd ? 'inline-flex' : 'none';
        if (!canAdd && examsTeacherAddBox) examsTeacherAddBox.style.display = 'none';

        if (examsTeacherFilterEl) {
            const seenTeachers = new Map();
            allExams.forEach(ex => {
                if (!ex.teacherId) return;
                const key = String(ex.teacherId);
                const prev = seenTeachers.get(key) || { name: ex.teacherName || gt('roleTeacher'), count: 0 };
                prev.count += 1;
                seenTeachers.set(key, prev);
            });
            const prevVal = String(examsTeacherFilter || 'all');
            examsTeacherFilterEl.innerHTML = `<option value="all">${escapeHtml(gt('allTeachers'))} (${allExams.length})</option>` +
                Array.from(seenTeachers.entries()).map(([tid, info]) => `<option value="${escapeHtml(tid)}">${escapeHtml(info.name)} (${info.count})</option>`).join('');
            if (prevVal !== 'all' && seenTeachers.has(prevVal)) {
                examsTeacherFilterEl.value = prevVal;
            } else {
                examsTeacherFilter = 'all';
                examsTeacherFilterEl.value = 'all';
            }
        }

        const rawFiltered = examsTeacherFilter === 'all'
            ? allExams
            : allExams.filter(ex => String(ex.teacherId) === String(examsTeacherFilter));

        const secKey = 'exams';
        const orderInfo = applySectionOrderAndPins(rawFiltered, { sectionKey: secKey, teacherFilterVal: examsTeacherFilter });
        const filtered = orderInfo.sortedItems;

        if (examsOrderToolbarEl) {
            examsOrderToolbarEl.innerHTML = renderSectionOrderToolbarHtml({
                sectionKey: secKey,
                itemCount: filtered.length,
                canReorder: canSectionBeReorderedByUser(filtered),
                isReorderActive: orderInfo.isReorderActive,
                sortMode: orderInfo.sortMode
            });
            bindSectionOrderToolbarEvents(examsOrderToolbarEl, {
                sectionKey: secKey,
                scope: orderInfo.scope,
                itemsForReorder: filtered,
                onReRender: renderExamsSection
            });
        }

        if (!examsContainer) return;

        if (filtered.length === 0) {
            examsContainer.innerHTML = `
                <div style="grid-column:1 / -1; text-align:center; padding:32px 18px; color:var(--secondary-text); border:1px dashed var(--border-color); border-radius:14px;">
                    <i class="fas fa-file-signature" style="font-size:2.2rem; opacity:0.45; margin-bottom:8px; color:#0d9488;"></i>
                    <p style="margin:0;">${escapeHtml(gt('noExamsSection'))}</p>
                </div>
            `;
            return;
        }

        examsContainer.innerHTML = buildGroupedCardsHtml(filtered, (ex, idx, total) => {
            const hasDoc = Boolean(ex.fileUrl || ex.fileData || ex.htmlContent);
            const canMove = orderInfo.isReorderActive && canUserMoveReorderItem(ex);
            if (hasDoc) {
                return renderDocCardMarkup(ex, isHtmlLesson(ex), {
                    isReorderActive: orderInfo.isReorderActive,
                    idx,
                    total,
                    canMove
                });
            }
            const canEdit = canEditContentItem(ex) || (isContentAdminMode() && !isGuestSession());
            const isPinnedItem = !orderInfo.isReorderActive && typeof dataStore.isContentItemPinned === 'function' && dataStore.isContentItemPinned(ex.id);
            const cleanCh = cleanDisplayChapter(ex.chapter || '');
            return `
                <div class="content-card-box ${isPinnedItem ? 'pinned-content-card' : ''}" ${orderInfo.isReorderActive ? `data-reorder-card-id="${escapeHtml(ex.id)}" data-can-drag="${canMove ? '1' : '0'}"` : ''}>
                    ${orderInfo.isReorderActive ? renderReorderBarHtml(ex, idx, total, canMove) : ''}
                    <div>
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:8px; flex-wrap:wrap;">
                            <span class="format-tag" style="background:rgba(13,148,136,0.14); color:#0d9488;"><i class="fas fa-file-signature"></i> ${escapeHtml(gt('tabExams'))}</span>
                            <div style="display:flex; align-items:center; gap:6px;">
                                <span style="font-size:0.74rem; color:var(--secondary-text);">${escapeHtml(ex.teacherName || gt('roleTeacher'))}</span>
                                ${!orderInfo.isReorderActive ? renderItemPinButtonHtml(ex.id, true) : ''}
                            </div>
                        </div>
                        <h4 style="margin:0 0 6px; font-size:1.02rem; color:var(--primary-text);">${escapeHtml(ex.title)}</h4>
                        ${cleanCh ? `<div style="font-size:0.76rem; color:var(--blue-accent); font-weight:700; margin-bottom:6px;"><i class="fas fa-book-open"></i> ${escapeHtml(cleanCh)}</div>` : ''}
                        <div style="font-size:0.86rem; line-height:1.7; color:var(--primary-text); white-space:pre-line; background:var(--surface-alt); padding:10px 12px; border-radius:10px; border:1px solid var(--border-color);">
                            ${escapeHtml(stripSectionMarkerTags(ex.description || ex.content || ''))}
                        </div>
                    </div>
                    ${canEdit ? `
                        <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:8px;">
                            <button type="button" class="btn-action-secondary btn-del-exam-item" data-exam-id="${escapeHtml(ex.id)}" style="min-height:34px; padding:4px 10px; font-size:0.78rem; color:#ef4444; border-color:rgba(239,68,68,0.4);">
                                <i class="fas fa-trash-alt"></i>
                            </button>
                        </div>
                    ` : ''}
                </div>
            `;
        }, { sortMode: orderInfo.sortMode, isReorderActive: orderInfo.isReorderActive });

        bindCommonCardOrderAndPinEvents(examsContainer, secKey, renderExamsSection);

        examsContainer.querySelectorAll('.btn-open-doc').forEach(btn => {
            btn.addEventListener('click', () => {
                const docId = btn.getAttribute('data-doc-id');
                const found = filtered.find(i => String(i.id) === String(docId));
                if (found) openDocumentModal(found, { id: found.teacherId, name: found.teacherName || gt('roleTeacher') });
            });
        });

        examsContainer.querySelectorAll('.btn-edit-content-item').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const docId = btn.getAttribute('data-item-id');
                const found = filtered.find(i => String(i.id) === String(docId));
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

        examsContainer.querySelectorAll('.btn-del-exam-item').forEach(btn => {
            btn.addEventListener('click', () => {
                const eid = btn.getAttribute('data-exam-id');
                if (dataStore && typeof dataStore.deleteContent === 'function') {
                    dataStore.deleteContent(eid, 'malzama');
                }
                renderExamsSection();
            });
        });
    }

    if (examsTeacherFilterEl) {
        examsTeacherFilterEl.addEventListener('change', () => {
            reorderSession = null;
            examsTeacherFilter = examsTeacherFilterEl.value || 'all';
            renderExamsSection();
        });
    }
    if (examsTeacherAddToggleBtn && examsTeacherAddBox) {
        examsTeacherAddToggleBtn.addEventListener('click', () => {
            if (!canManageOrDownload()) return;
            const isHidden = examsTeacherAddBox.style.display === 'none' || !examsTeacherAddBox.style.display;
            examsTeacherAddBox.style.display = isHidden ? 'block' : 'none';
        });
    }
    if (examsAddCancelBtn && examsTeacherAddBox) {
        examsAddCancelBtn.addEventListener('click', () => { examsTeacherAddBox.style.display = 'none'; });
    }
    if (examsTeacherAddForm) {
        examsTeacherAddForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!canManageOrDownload()) return;
            const titleEl = document.getElementById('exams-add-title');
            const textEl = document.getElementById('exams-add-text');
            const fileEl = document.getElementById('exams-add-file');
            const submitBtn = document.getElementById('exams-add-submit-btn');

            const title = titleEl ? titleEl.value.trim() : '';
            const bodyText = textEl ? textEl.value.trim() : '';
            const file = fileEl && fileEl.files ? fileEl.files[0] : null;
            if (!title || (!bodyText && !file)) return;

            const actor = getCurrentActorInfo();
            const subObj = dataStore.getSubjectById(currentSelectedSubject, getActiveDeptParam(), getActiveStageParam());
            const subVal = subObj ? (subObj.id || subObj.name) : currentSelectedSubject;
            const normLang = window.normalizeLangCode ? window.normalizeLangCode(currentLanguage, 'ku_ba') : currentLanguage;

            if (submitBtn) submitBtn.disabled = true;
            try {
                if (file && window.CloudflareLessons && actor.cfUser && typeof window.CloudflareLessons.uploadLesson === 'function') {
                    await window.CloudflareLessons.uploadLesson({
                        file,
                        meta: {
                            user_id: actor.cfUser.id,
                            author_name: actor.name,
                            role: 'teacher',
                            teacherName: actor.name,
                            teacherId: actor.id,
                            type: 'exam_question',
                            cfType: 'exam_question',
                            title,
                            description: `${bodyText}\n[[section:exams]]`.trim(),
                            subject: subVal,
                            grade: String(pola),
                            branch: isTrackGrade() ? getActiveBranchParam() : '',
                            departmentId: getActiveDeptParam() || '',
                            stage: getActiveStageParam() || '',
                            lang: normLang,
                            dialect: window.langToDialect ? window.langToDialect(normLang) : normLang,
                            fileType: detectDocFileType(file),
                            fileName: file.name,
                            createdAt: new Date().toISOString()
                        }
                    });
                } else {
                    const dataUrl = file ? await readFileAsDataUrlSafe(file) : '';
                    dataStore.saveMalzama({
                        teacherId: actor.id,
                        teacherName: actor.name,
                        grade: String(pola),
                        branch: isTrackGrade() ? getActiveBranchParam() : '',
                        departmentId: getActiveDeptParam() || '',
                        stage: getActiveStageParam() || '',
                        subject: subVal,
                        chapter: '[[section:exams]]',
                        title,
                        fileType: file ? detectDocFileType(file) : 'text',
                        fileUrl: dataUrl,
                        fileData: dataUrl,
                        fileName: file ? file.name : '',
                        fileSize: file ? `${Math.max(1, Math.round(file.size / 1024))} KB` : '',
                        description: `${bodyText} [[section:exams]]`.trim(),
                        lang: normLang
                    });
                }
                examsTeacherAddForm.reset();
                if (examsTeacherAddBox) examsTeacherAddBox.style.display = 'none';
                notifyUser(gt('htmlPublished').replace('HTML ', ''), 'success');
                refreshAllSubjectPanels();
            } catch (err) {
                notifyUser(err?.message || 'Error saving exam item.', 'error');
            } finally {
                if (submitBtn) submitBtn.disabled = false;
            }
        });
    }

    // ==========================================
    // ADMIN DYNAMIC CUSTOM SUBJECT SECTIONS ENGINE
    // ==========================================
    function persistCustomSectionsLocal() {
        try {
            localStorage.setItem('tp_custom_sections_v1', JSON.stringify(customSectionsList));
            localStorage.setItem('tp_custom_section_items_v1', JSON.stringify(customSectionItemsMap));
        } catch (e) {}
    }

    function readCustomSectionsLocal() {
        try {
            const secs = JSON.parse(localStorage.getItem('tp_custom_sections_v1') || '[]');
            if (Array.isArray(secs)) customSectionsList = secs;
            const itemsMap = JSON.parse(localStorage.getItem('tp_custom_section_items_v1') || '{}');
            if (itemsMap && typeof itemsMap === 'object') customSectionItemsMap = itemsMap;
            const sums = JSON.parse(localStorage.getItem('tp_subject_summaries_v1') || '[]');
            if (Array.isArray(sums)) subjectSummariesExtra = sums;
        } catch (e) {}
    }

    async function loadCustomSectionsAndItems() {
        readCustomSectionsLocal();
        const sectionById = new Map(customSectionsList.map(s => [String(s.id), s]));
        const itemMapBySec = new Map();
        Object.keys(customSectionItemsMap || {}).forEach(sid => {
            const m = new Map();
            (customSectionItemsMap[sid] || []).forEach(it => m.set(String(it.id), it));
            itemMapBySec.set(String(sid), m);
        });

        try {
            const [sRes, iRes] = await Promise.all([
                fetch('/api/custom-sections').then(r => r.ok ? r.json() : null).catch(() => null),
                fetch('/api/custom-sections/all/items').then(r => r.ok ? r.json() : null).catch(() => null)
            ]);
            if (sRes && Array.isArray(sRes.sections)) {
                sRes.sections.forEach(s => {
                    const prev = sectionById.get(String(s.id));
                    if (!prev || Number(s.updatedAt || s.createdAt || 0) >= Number(prev.updatedAt || prev.createdAt || 0)) {
                        sectionById.set(String(s.id), s);
                    }
                });
            }
            if (iRes && Array.isArray(iRes.items)) {
                iRes.items.forEach(it => {
                    const sid = String(it.sectionId || '');
                    if (!sid) return;
                    if (!itemMapBySec.has(sid)) itemMapBySec.set(sid, new Map());
                    const m = itemMapBySec.get(sid);
                    const prev = m.get(String(it.id));
                    if (!prev || Number(it.updatedAt || it.createdAt || 0) >= Number(prev.updatedAt || prev.createdAt || 0)) {
                        m.set(String(it.id), it);
                    }
                });
            }
        } catch (e) {}

        if (window.CloudflareDB) {
            try {
                const [cfSecs, cfItems, cfSums] = await Promise.all([
                    window.CloudflareDB.collection('custom_sections').get().catch(() => null),
                    window.CloudflareDB.collection('custom_section_items').get().catch(() => null),
                    window.CloudflareDB.collection('subject_summaries').get().catch(() => null)
                ]);
                if (cfSecs && Array.isArray(cfSecs.docs)) {
                    cfSecs.docs.forEach(d => {
                        const s = d.data();
                        if (!s || !s.id) return;
                        const prev = sectionById.get(String(s.id));
                        if (!prev || Number(s.updatedAt || s.createdAt || 0) >= Number(prev.updatedAt || prev.createdAt || 0)) {
                            sectionById.set(String(s.id), s);
                        }
                    });
                }
                if (cfItems && Array.isArray(cfItems.docs)) {
                    cfItems.docs.forEach(d => {
                        const it = d.data();
                        if (!it || !it.id || !it.sectionId) return;
                        const sid = String(it.sectionId);
                        if (!itemMapBySec.has(sid)) itemMapBySec.set(sid, new Map());
                        const m = itemMapBySec.get(sid);
                        const prev = m.get(String(it.id));
                        if (!prev || Number(it.updatedAt || it.createdAt || 0) >= Number(prev.updatedAt || prev.createdAt || 0)) {
                            m.set(String(it.id), it);
                        }
                    });
                }
                if (cfSums && Array.isArray(cfSums.docs)) {
                    const sumMap = new Map(subjectSummariesExtra.map(s => [String(s.id), s]));
                    cfSums.docs.forEach(d => {
                        const s = d.data();
                        if (s && s.id) sumMap.set(String(s.id), s);
                    });
                    subjectSummariesExtra = Array.from(sumMap.values()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
                    try { localStorage.setItem('tp_subject_summaries_v1', JSON.stringify(subjectSummariesExtra)); } catch (e) {}
                }
            } catch (e) {}
        }

        customSectionsList = Array.from(sectionById.values()).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
        const nextItemsMap = {};
        itemMapBySec.forEach((m, sid) => {
            nextItemsMap[sid] = Array.from(m.values()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        });
        customSectionItemsMap = nextItemsMap;
        persistCustomSectionsLocal();

        if (currentSelectedSubject) {
            renderCustomSectionTabs();
            renderSummarySection();
            if (currentActiveTab && String(currentActiveTab).startsWith('custom:')) {
                renderCustomSectionPanel(currentActiveTab.slice(7));
            }
        }
    }

    function getMatchingCustomSectionsForSubject() {
        if (!currentSelectedSubject) return [];
        const activeDept = getActiveDeptParam();
        return (customSectionsList || []).filter(sec => {
            const scope = String(sec.scope || 'subject');
            if (scope === 'global') return true;
            if (sec.grade && String(sec.grade) !== String(pola)) return false;
            if (sec.departmentId && activeDept && String(sec.departmentId) !== String(activeDept)) return false;
            if (scope === 'grade') return true;
            return dataStore.matchesSubject(sec.subjectId || sec.subjectName, currentSelectedSubject, activeDept);
        });
    }

    function getCustomSectionItemsForCurrentSubject(sectionId) {
        const list = customSectionItemsMap[String(sectionId)] || [];
        const activeDept = getActiveDeptParam();
        const normActive = window.normalizeLangCode ? window.normalizeLangCode(currentLanguage, 'ku_ba') : (currentLanguage || 'ku_ba');
        return list.filter(it => {
            if (it.lang && it.lang !== 'all') {
                const itLang = window.normalizeLangCode ? window.normalizeLangCode(it.lang, 'ku_ba') : it.lang;
                if (itLang !== normActive) return false;
            }
            if (it.grade && String(it.grade) !== String(pola)) return false;
            if (it.subjectId && currentSelectedSubject && !dataStore.matchesSubject(it.subjectId, currentSelectedSubject, activeDept)) return false;
            return true;
        });
    }

    function getModeBadgeLabel(mode) {
        const m = String(mode || 'flashcards');
        if (m === 'flashcards') return gt('tabFlashcards');
        if (m === 'quizzes') return gt('tabQuizzes');
        if (m === 'summary') return gt('tabSummary');
        return gt('tabMalzama');
    }

    function hexToRgba(hex, alpha) {
        const h = String(hex || '#2563eb').replace('#', '');
        const full = h.length === 3 ? h.split('').map(c => c + c).join('') : h.padEnd(6, '0');
        const r = parseInt(full.slice(0, 2), 16) || 37;
        const g = parseInt(full.slice(2, 4), 16) || 99;
        const b = parseInt(full.slice(4, 6), 16) || 235;
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }

    function renderCustomSectionTabs() {
        const isAdmin = !isGuestSession() && isContentAdminMode();
        if (adminCustomSectionBar) {
            adminCustomSectionBar.style.display = isAdmin ? 'flex' : 'none';
        }
        if (!customSubjectTabsSlot) return;

        const secs = getMatchingCustomSectionsForSubject();
        if (secs.length === 0) {
            customSubjectTabsSlot.innerHTML = '';
            return;
        }

        customSubjectTabsSlot.innerHTML = secs.map(sec => {
            const tabKey = `custom:${sec.id}`;
            const isActive = currentActiveTab === tabKey;
            const itemsCount = getCustomSectionItemsForCurrentSubject(sec.id).length;
            const color = sec.color || '#2563eb';
            const icon = sec.icon || 'fa-layer-group';
            return `
                <div class="custom-tab-card-wrap">
                    <button type="button" class="subject-tab-btn ${isActive ? 'active' : ''}" data-tab="${escapeHtml(tabKey)}" style="width:100%;">
                        <span class="subject-tab-btn-main">
                            <span class="subject-tab-btn-icon" style="background:${hexToRgba(color, 0.14)}; color:${escapeHtml(color)};">
                                <i class="fas ${escapeHtml(icon)}"></i>
                            </span>
                            <span style="display:flex; flex-direction:column; align-items:flex-start; gap:2px; min-width:0;">
                                <span>${escapeHtml(sec.title)}</span>
                                <span class="custom-mode-badge">${escapeHtml(getModeBadgeLabel(sec.mode))}</span>
                            </span>
                        </span>
                        <span class="subject-tab-count">${itemsCount}</span>
                    </button>
                    ${isAdmin ? `
                        <div class="custom-tab-admin-actions">
                            <button type="button" class="custom-tab-mini-btn btn-edit-custom-sec" data-sec-id="${escapeHtml(sec.id)}" title="${escapeHtml(gt('editCustomSectionBtn'))}">
                                <i class="fas fa-pen"></i>
                            </button>
                            <button type="button" class="custom-tab-mini-btn del btn-del-custom-sec" data-sec-id="${escapeHtml(sec.id)}" title="Delete">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    ` : ''}
                </div>
            `;
        }).join('');

        customSubjectTabsSlot.querySelectorAll('.subject-tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const t = btn.getAttribute('data-tab');
                if (t) switchSubjectTab(t, true);
            });
        });

        customSubjectTabsSlot.querySelectorAll('.btn-edit-custom-sec').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (isGuestSession() || !isContentAdminMode()) return;
                const sid = btn.getAttribute('data-sec-id');
                const found = customSectionsList.find(s => String(s.id) === String(sid));
                if (found) openCustomSectionModal(found);
            });
        });

        customSubjectTabsSlot.querySelectorAll('.btn-del-custom-sec').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                e.stopPropagation();
                if (isGuestSession() || !isContentAdminMode()) return;
                const sid = btn.getAttribute('data-sec-id');
                await deleteCustomSectionRecord(sid);
            });
        });
    }

    function openCustomSectionModal(editSec = null) {
        if (isGuestSession() || !isContentAdminMode() || !customSectionModal) return;
        const iconVal = (editSec && editSec.icon) || 'fa-layer-group';
        const colorVal = (editSec && editSec.color) || '#2563eb';
        if (customSectionEditIdInput) customSectionEditIdInput.value = editSec ? editSec.id : '';
        if (customSectionNameInput) customSectionNameInput.value = editSec ? (editSec.title || '') : '';
        if (customSectionModeSelect) customSectionModeSelect.value = editSec ? (editSec.mode || 'flashcards') : 'flashcards';
        if (customSectionScopeSelect) customSectionScopeSelect.value = editSec ? (editSec.scope || 'subject') : 'subject';
        if (customSectionModalTitle) {
            customSectionModalTitle.innerHTML = `<i class="fas fa-layer-group" style="color:var(--blue-accent);"></i> ${escapeHtml(editSec ? gt('editCustomSectionBtn') : gt('addCustomSectionBtn'))}`;
        }
        if (customSectionIconGrid) {
            customSectionIconGrid.querySelectorAll('.custom-icon-opt').forEach(b => {
                b.classList.toggle('active', b.getAttribute('data-icon') === iconVal);
            });
        }
        if (customSectionColorGrid) {
            customSectionColorGrid.querySelectorAll('.custom-color-opt').forEach(b => {
                b.classList.toggle('active', b.getAttribute('data-color') === colorVal);
            });
        }
        customSectionModal.classList.add('open');
        if (customSectionNameInput) customSectionNameInput.focus();
    }

    function closeCustomSectionModal() {
        if (customSectionModal) customSectionModal.classList.remove('open');
    }

    if (btnOpenAddCustomSection) {
        btnOpenAddCustomSection.addEventListener('click', () => openCustomSectionModal(null));
    }
    if (closeCustomSectionModalBtn) {
        closeCustomSectionModalBtn.addEventListener('click', closeCustomSectionModal);
    }
    if (cancelCustomSectionBtn) {
        cancelCustomSectionBtn.addEventListener('click', closeCustomSectionModal);
    }
    if (customSectionModal) {
        customSectionModal.addEventListener('click', (e) => {
            if (e.target === customSectionModal) closeCustomSectionModal();
        });
    }
    if (customSectionIconGrid) {
        customSectionIconGrid.querySelectorAll('.custom-icon-opt').forEach(btn => {
            btn.addEventListener('click', () => {
                customSectionIconGrid.querySelectorAll('.custom-icon-opt').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
            });
        });
    }
    if (customSectionColorGrid) {
        customSectionColorGrid.querySelectorAll('.custom-color-opt').forEach(btn => {
            btn.addEventListener('click', () => {
                customSectionColorGrid.querySelectorAll('.custom-color-opt').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
            });
        });
    }

    async function saveCustomSectionRecord(sectionObj) {
        if (isGuestSession() || !isContentAdminMode()) return;
        const idx = customSectionsList.findIndex(s => String(s.id) === String(sectionObj.id));
        if (idx >= 0) customSectionsList[idx] = sectionObj;
        else customSectionsList.push(sectionObj);
        persistCustomSectionsLocal();

        try {
            await fetch('/api/custom-sections', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ isAdmin: true, section: sectionObj })
            });
        } catch (e) {}

        if (window.CloudflareDB) {
            window.CloudflareDB.collection('custom_sections').doc(sectionObj.id).set(sectionObj, { merge: true }).catch(() => {});
        }
        renderCustomSectionTabs();
    }

    async function deleteCustomSectionRecord(sectionId) {
        if (isGuestSession() || !isContentAdminMode()) return;
        customSectionsList = customSectionsList.filter(s => String(s.id) !== String(sectionId));
        delete customSectionItemsMap[String(sectionId)];
        persistCustomSectionsLocal();

        try {
            await fetch(`/api/custom-sections/${encodeURIComponent(sectionId)}?isAdmin=true`, {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ isAdmin: true })
            });
        } catch (e) {}

        if (window.CloudflareDB) {
            window.CloudflareDB.collection('custom_sections').doc(sectionId).delete().catch(() => {});
        }
        if (currentActiveTab === `custom:${sectionId}`) {
            showSubjectSectionMenu(false);
        } else {
            renderCustomSectionTabs();
        }
    }

    async function saveCustomSectionItemRecord(sectionId, itemObj) {
        const sid = String(sectionId);
        if (!Array.isArray(customSectionItemsMap[sid])) customSectionItemsMap[sid] = [];
        customSectionItemsMap[sid].unshift(itemObj);
        persistCustomSectionsLocal();

        try {
            await fetch(`/api/custom-sections/${encodeURIComponent(sid)}/items`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ item: itemObj })
            });
        } catch (e) {}

        if (window.CloudflareDB) {
            window.CloudflareDB.collection('custom_section_items').doc(itemObj.id).set(itemObj, { merge: true }).catch(() => {});
        }
        renderCustomSectionTabs();
        renderCustomSectionPanel(sid);
    }

    async function deleteCustomSectionItemRecord(sectionId, itemId) {
        const sid = String(sectionId);
        if (Array.isArray(customSectionItemsMap[sid])) {
            customSectionItemsMap[sid] = customSectionItemsMap[sid].filter(it => String(it.id) !== String(itemId));
        }
        persistCustomSectionsLocal();

        try {
            await fetch(`/api/custom-sections/${encodeURIComponent(sid)}/items/${encodeURIComponent(itemId)}`, {
                method: 'DELETE'
            });
        } catch (e) {}

        if (window.CloudflareDB) {
            window.CloudflareDB.collection('custom_section_items').doc(itemId).delete().catch(() => {});
        }
        renderCustomSectionTabs();
        renderCustomSectionPanel(sid);
    }

    if (customSectionForm) {
        customSectionForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (isGuestSession() || !isContentAdminMode()) return;
            const title = customSectionNameInput ? customSectionNameInput.value.trim() : '';
            if (!title) return;

            const editId = customSectionEditIdInput ? customSectionEditIdInput.value.trim() : '';
            const existing = editId ? customSectionsList.find(s => String(s.id) === editId) : null;
            const activeIconBtn = customSectionIconGrid ? customSectionIconGrid.querySelector('.custom-icon-opt.active') : null;
            const activeColorBtn = customSectionColorGrid ? customSectionColorGrid.querySelector('.custom-color-opt.active') : null;
            const subObj = dataStore.getSubjectById(currentSelectedSubject, getActiveDeptParam(), getActiveStageParam());

            const sectionObj = {
                id: editId || `csec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                title,
                mode: customSectionModeSelect ? customSectionModeSelect.value : 'flashcards',
                scope: customSectionScopeSelect ? customSectionScopeSelect.value : 'subject',
                icon: activeIconBtn ? activeIconBtn.getAttribute('data-icon') : 'fa-layer-group',
                color: activeColorBtn ? activeColorBtn.getAttribute('data-color') : '#2563eb',
                grade: String(pola),
                departmentId: getActiveDeptParam() || '',
                subjectId: currentSelectedSubject || '',
                subjectName: subObj ? (subObj.name || '') : '',
                lang: 'all',
                createdAt: existing ? (existing.createdAt || Date.now()) : Date.now(),
                updatedAt: Date.now()
            };

            await saveCustomSectionRecord(sectionObj);
            closeCustomSectionModal();
            notifyUser(`${title} ✅`, 'success');
        });
    }

    function renderCustomSectionPanel(sectionId) {
        if (!customSectionPanelInner) return;
        const sec = customSectionsList.find(s => String(s.id) === String(sectionId));
        if (!sec) {
            customSectionPanelInner.innerHTML = `<div style="text-align:center; padding:30px; color:var(--secondary-text);">${escapeHtml(gt('noCustomItems'))}</div>`;
            return;
        }

        const sid = String(sec.id);
        if (!customSectionUiState[sid]) {
            customSectionUiState[sid] = {
                fcIdx: 0, fcFlipped: false, fcHint: false, fcGrid: false, fcKnown: new Set(),
                qIdx: 0, qAnswers: {}, qShowResult: false, addOpen: false
            };
        }
        const st = customSectionUiState[sid];
        const rawItems = getCustomSectionItemsForCurrentSubject(sid);
        const secKey = `custom:${sid}`;
        const orderInfo = applySectionOrderAndPins(rawItems, { sectionKey: secKey, teacherFilterVal: 'all' });
        const items = orderInfo.sortedItems;
        const canAdd = canManageOrDownload();
        const mode = String(sec.mode || 'flashcards');
        const csToolbarHtml = renderSectionOrderToolbarHtml({
            sectionKey: secKey,
            itemCount: items.length,
            canReorder: canSectionBeReorderedByUser(items),
            isReorderActive: orderInfo.isReorderActive,
            sortMode: orderInfo.sortMode
        });

        let addFormMarkup = '';
        if (canAdd) {
            if (mode === 'flashcards') {
                addFormMarkup = `
                    <form id="cs-add-form-${sid}" class="inline-admin-add-box" style="display:${st.addOpen ? 'flex' : 'none'}; flex-direction:column; gap:9px;">
                        <input type="text" id="cs-fc-front-${sid}" placeholder="${escapeHtml(gt('fcFrontLabel'))}" required style="padding:9px 12px; border-radius:10px; border:1px solid var(--border-color); background:var(--surface-color); color:var(--primary-text); font-family:inherit;">
                        <textarea id="cs-fc-back-${sid}" rows="2" placeholder="${escapeHtml(gt('fcBackLabel'))}" required style="padding:9px 12px; border-radius:10px; border:1px solid var(--border-color); background:var(--surface-color); color:var(--primary-text); font-family:inherit;"></textarea>
                        <input type="text" id="cs-fc-hint-${sid}" placeholder="${escapeHtml(gt('fcHintLabel'))}" style="padding:9px 12px; border-radius:10px; border:1px solid var(--border-color); background:var(--surface-color); color:var(--primary-text); font-family:inherit;">
                        <div style="display:flex; justify-content:flex-end; gap:8px;">
                            <button type="submit" class="btn-action-primary" style="min-height:38px; padding:6px 16px;">${escapeHtml(gt('saveSectionBtn'))}</button>
                        </div>
                    </form>
                `;
            } else if (mode === 'quizzes') {
                addFormMarkup = `
                    <form id="cs-add-form-${sid}" class="inline-admin-add-box" style="display:${st.addOpen ? 'flex' : 'none'}; flex-direction:column; gap:9px;">
                        <input type="text" id="cs-q-text-${sid}" placeholder="Question / پرسیار..." required style="padding:9px 12px; border-radius:10px; border:1px solid var(--border-color); background:var(--surface-color); color:var(--primary-text); font-family:inherit;">
                        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:8px;">
                            <input type="text" id="cs-q-opt0-${sid}" placeholder="Option 1" required style="padding:8px 10px; border-radius:9px; border:1px solid var(--border-color); background:var(--surface-color); color:var(--primary-text); font-family:inherit;">
                            <input type="text" id="cs-q-opt1-${sid}" placeholder="Option 2" required style="padding:8px 10px; border-radius:9px; border:1px solid var(--border-color); background:var(--surface-color); color:var(--primary-text); font-family:inherit;">
                            <input type="text" id="cs-q-opt2-${sid}" placeholder="Option 3" style="padding:8px 10px; border-radius:9px; border:1px solid var(--border-color); background:var(--surface-color); color:var(--primary-text); font-family:inherit;">
                            <input type="text" id="cs-q-opt3-${sid}" placeholder="Option 4" style="padding:8px 10px; border-radius:9px; border:1px solid var(--border-color); background:var(--surface-color); color:var(--primary-text); font-family:inherit;">
                        </div>
                        <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                            <select id="cs-q-correct-${sid}" style="padding:8px 10px; border-radius:9px; border:1px solid var(--border-color); background:var(--surface-color); color:var(--primary-text); font-family:inherit;">
                                <option value="0">1 ✓</option>
                                <option value="1">2 ✓</option>
                                <option value="2">3 ✓</option>
                                <option value="3">4 ✓</option>
                            </select>
                            <input type="text" id="cs-q-exp-${sid}" placeholder="Explanation (optional)..." style="flex:1; min-width:160px; padding:8px 10px; border-radius:9px; border:1px solid var(--border-color); background:var(--surface-color); color:var(--primary-text); font-family:inherit;">
                            <button type="submit" class="btn-action-primary" style="min-height:38px; padding:6px 16px;">${escapeHtml(gt('saveSectionBtn'))}</button>
                        </div>
                    </form>
                `;
            } else if (mode === 'summary') {
                addFormMarkup = `
                    <form id="cs-add-form-${sid}" class="inline-admin-add-box" style="display:${st.addOpen ? 'flex' : 'none'}; flex-direction:column; gap:9px;">
                        <input type="text" id="cs-sum-title-${sid}" placeholder="Title / ناڤونیشان..." required style="padding:9px 12px; border-radius:10px; border:1px solid var(--border-color); background:var(--surface-color); color:var(--primary-text); font-family:inherit;">
                        <textarea id="cs-sum-body-${sid}" rows="4" placeholder="Summary notes..." required style="padding:9px 12px; border-radius:10px; border:1px solid var(--border-color); background:var(--surface-color); color:var(--primary-text); font-family:inherit;"></textarea>
                        <div style="display:flex; justify-content:flex-end;">
                            <button type="submit" class="btn-action-primary" style="min-height:38px; padding:6px 16px;">${escapeHtml(gt('saveSectionBtn'))}</button>
                        </div>
                    </form>
                `;
            } else {
                addFormMarkup = `
                    <form id="cs-add-form-${sid}" class="inline-admin-add-box" style="display:${st.addOpen ? 'flex' : 'none'}; flex-direction:column; gap:9px;">
                        <input type="text" id="cs-file-title-${sid}" placeholder="File / Resource Title..." required style="padding:9px 12px; border-radius:10px; border:1px solid var(--border-color); background:var(--surface-color); color:var(--primary-text); font-family:inherit;">
                        <input type="text" id="cs-file-desc-${sid}" placeholder="Description..." style="padding:9px 12px; border-radius:10px; border:1px solid var(--border-color); background:var(--surface-color); color:var(--primary-text); font-family:inherit;">
                        <input type="file" id="cs-file-input-${sid}" accept=".pdf,.png,.jpg,.jpeg,.webp,.pptx,.html,.htm,.txt" required style="font-size:0.82rem;">
                        <div style="display:flex; justify-content:flex-end;">
                            <button type="submit" class="btn-action-primary" style="min-height:38px; padding:6px 16px;">${escapeHtml(gt('saveSectionBtn'))}</button>
                        </div>
                    </form>
                `;
            }
        }

        let bodyHtml = '';
        if (items.length === 0) {
            bodyHtml = `
                <div style="text-align:center; padding:34px 18px; color:var(--secondary-text); border:1px dashed var(--border-color); border-radius:14px;">
                    <i class="fas ${escapeHtml(sec.icon || 'fa-layer-group')}" style="font-size:2.2rem; opacity:0.45; margin-bottom:8px; color:${escapeHtml(sec.color || '#2563eb')};"></i>
                    <p style="margin:0;">${escapeHtml(gt('noCustomItems'))}</p>
                </div>
            `;
        } else if (orderInfo.isReorderActive && (mode === 'flashcards' || mode === 'quizzes')) {
            bodyHtml = `
                <div class="reorder-list-wrap">
                    ${items.map((it, idx) => {
                        const canMove = canUserMoveReorderItem(it);
                        return `
                            <div class="reorder-row-card" data-reorder-card-id="${escapeHtml(it.id)}" data-can-drag="${canMove ? '1' : '0'}">
                                ${renderReorderBarHtml(it, idx, items.length, canMove)}
                                <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px; flex-wrap:wrap;">
                                    <div style="flex:1; min-width:200px;">
                                        <div style="font-weight:800; font-size:0.95rem; color:var(--primary-text);">${escapeHtml(it.front || it.question || it.title || '')}</div>
                                        ${(it.back || it.description) ? `<div style="font-size:0.82rem; color:var(--secondary-text); margin-top:4px;">${escapeHtml(it.back || it.description)}</div>` : ''}
                                    </div>
                                    <span style="font-size:0.75rem; color:var(--secondary-text);">${escapeHtml(it.teacherName || '')}</span>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            `;
        } else if (mode === 'flashcards') {
            if (st.fcIdx >= items.length) st.fcIdx = 0;
            if (st.fcIdx < 0) st.fcIdx = items.length - 1;
            if (st.fcGrid) {
                bodyHtml = `<div class="portal-items-grid">${buildGroupedCardsHtml(items, (card, idx) => {
                    const canDel = canEditContentItem(card) || (isContentAdminMode() && !isGuestSession());
                    const isPinnedItem = typeof dataStore.isContentItemPinned === 'function' && dataStore.isContentItemPinned(card.id);
                    return `
                        <div class="content-card-box ${isPinnedItem ? 'pinned-content-card' : ''}">
                            <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.75rem; color:var(--secondary-text); margin-bottom:6px;">
                                <span>#${idx + 1}</span>
                                <div style="display:flex; align-items:center; gap:6px;">
                                    <span>${escapeHtml(card.teacherName || '')}</span>
                                    ${renderItemPinButtonHtml(card.id, true)}
                                </div>
                            </div>
                            <h4 style="margin:0 0 8px; font-size:0.98rem;">${escapeHtml(card.front || card.title)}</h4>
                            <div style="padding:10px 12px; border-radius:10px; background:rgba(37,99,235,0.08); font-size:0.86rem; white-space:pre-line;">${escapeHtml(card.back || card.description || '')}</div>
                            <div style="display:flex; gap:8px; margin-top:8px;">
                                <button type="button" class="btn-action-secondary cs-fc-open-idx" data-idx="${idx}" style="flex:1; min-height:34px; font-size:0.78rem;">${escapeHtml(gt('fcOpen3D'))}</button>
                                ${canDel ? `<button type="button" class="btn-action-secondary cs-del-item" data-item-id="${escapeHtml(card.id)}" style="min-height:34px; color:#ef4444;"><i class="fas fa-trash"></i></button>` : ''}
                            </div>
                        </div>
                    `;
                }, { sortMode: orderInfo.sortMode, isReorderActive: false })}</div>`;
            } else {
                const card = items[st.fcIdx];
                const isKnown = st.fcKnown.has(card.id);
                const canDel = canEditContentItem(card) || (isContentAdminMode() && !isGuestSession());
                const isPinnedCard = typeof dataStore.isContentItemPinned === 'function' && dataStore.isContentItemPinned(card.id);
                bodyHtml = `
                    <div class="flashcard-scene">
                        <div id="cs-active-fc-${sid}" class="flashcard-card-3d ${st.fcFlipped ? 'is-flipped' : ''}">
                            <div class="flashcard-face flashcard-face-front" ${isPinnedCard ? 'style="border-color:rgba(245,158,11,0.75);"' : ''}>
                                <div style="display:flex; justify-content:space-between; font-size:0.78rem; color:var(--secondary-text);">
                                    <span style="padding:3px 10px; border-radius:999px; background:rgba(37,99,235,0.12); color:var(--blue-accent); font-weight:700;">${isPinnedCard ? '📌 ' : ''}${st.fcIdx + 1} / ${items.length}</span>
                                    <span>${escapeHtml(card.teacherName || '')}</span>
                                </div>
                                <div style="text-align:center; padding:18px 8px; font-size:1.15rem; font-weight:800; line-height:1.65; white-space:pre-line;">${escapeHtml(card.front || card.title)}</div>
                                <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.78rem; color:var(--secondary-text);">
                                    ${card.hint ? `<button type="button" id="cs-fc-hint-${sid}" class="btn-action-secondary" style="min-height:30px; padding:3px 10px; font-size:0.76rem;"><i class="fas fa-lightbulb" style="color:#f59e0b;"></i> ${st.fcHint ? escapeHtml(card.hint) : escapeHtml(gt('fcHintLabel'))}</button>` : '<span></span>'}
                                    <span><i class="fas fa-sync-alt"></i> ${escapeHtml(gt('fcFlipPrompt'))}</span>
                                </div>
                            </div>
                            <div class="flashcard-face flashcard-face-back">
                                <div style="display:flex; justify-content:space-between; font-size:0.78rem; color:var(--secondary-text);">
                                    <span style="padding:3px 10px; border-radius:999px; background:rgba(16,185,129,0.16); color:#10b981; font-weight:700;">${escapeHtml(gt('fcBackLabel'))}</span>
                                    <span>${isKnown ? `✅ ${escapeHtml(gt('fcKnownBadge'))}` : ''}</span>
                                </div>
                                <div style="text-align:center; padding:18px 8px; font-size:1.06rem; font-weight:700; line-height:1.7; white-space:pre-line;">${escapeHtml(card.back || card.description || '')}</div>
                                <div style="text-align:center; font-size:0.78rem; color:var(--secondary-text);"><i class="fas fa-sync-alt"></i> ${escapeHtml(gt('fcFlipBack'))}</div>
                            </div>
                        </div>
                    </div>
                    <div style="display:flex; justify-content:center; align-items:center; gap:10px; flex-wrap:wrap; margin-top:10px;">
                        <button type="button" id="cs-fc-prev-${sid}" class="btn-action-secondary" style="min-height:40px;"><i class="fas fa-arrow-right"></i> ${escapeHtml(gt('fcPrev'))}</button>
                        <button type="button" id="cs-fc-flip-${sid}" class="btn-action-primary" style="min-height:40px;"><i class="fas fa-sync-alt"></i> ${escapeHtml(gt('fcFlip'))}</button>
                        <button type="button" id="cs-fc-know-${sid}" class="btn-action-secondary" style="min-height:40px; ${isKnown ? 'background:rgba(16,185,129,0.15); border-color:#10b981; color:#10b981;' : ''}"><i class="fas fa-check-circle"></i> ${escapeHtml(isKnown ? gt('fcKnownDone') : gt('fcKnow'))}</button>
                        ${renderItemPinButtonHtml(card.id, false)}
                        ${canDel ? `<button type="button" class="btn-action-secondary cs-del-item" data-item-id="${escapeHtml(card.id)}" style="min-height:40px; color:#ef4444;"><i class="fas fa-trash"></i></button>` : ''}
                        <button type="button" id="cs-fc-next-${sid}" class="btn-action-secondary" style="min-height:40px;">${escapeHtml(gt('fcNext'))} <i class="fas fa-arrow-left"></i></button>
                    </div>
                `;
            }
        } else if (mode === 'quizzes') {
            if (st.qIdx >= items.length) st.qIdx = items.length - 1;
            if (st.qIdx < 0) st.qIdx = 0;
            if (st.qShowResult) {
                let correct = 0;
                items.forEach(q => { if (st.qAnswers[q.id] === q.correctIndex) correct += 1; });
                const pct = Math.round((correct / items.length) * 100);
                bodyHtml = `
                    <div class="content-card-box" style="max-width:620px; margin:0 auto; padding:24px; text-align:center;">
                        <div style="font-size:2.3rem; font-weight:900; color:#10b981; margin-bottom:6px; direction:ltr;">${pct}%</div>
                        <p style="margin:0 0 16px;">${correct} / ${items.length}</p>
                        <button type="button" id="cs-q-restart-${sid}" class="btn-action-primary"><i class="fas fa-redo"></i> ${escapeHtml(gt('quizRestartBtn'))}</button>
                    </div>
                `;
            } else {
                const q = items[st.qIdx];
                const picked = st.qAnswers[q.id];
                const answered = picked !== undefined;
                const isCorrect = answered && picked === q.correctIndex;
                const isFirst = st.qIdx === 0;
                const isLast = st.qIdx === items.length - 1;
                const canDel = canEditContentItem(q) || (isContentAdminMode() && !isGuestSession());
                const isPinnedQ = typeof dataStore.isContentItemPinned === 'function' && dataStore.isContentItemPinned(q.id);
                bodyHtml = `
                    <div class="content-card-box ${isPinnedQ ? 'pinned-content-card' : ''}" style="max-width:680px; margin:0 auto; padding:20px;">
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px; font-size:0.8rem; color:var(--secondary-text);">
                            <span style="padding:3px 10px; border-radius:999px; background:rgba(37,99,235,0.12); color:var(--blue-accent); font-weight:700;">${st.qIdx + 1} / ${items.length}</span>
                            <div style="display:flex; align-items:center; gap:8px;">
                                <span>${escapeHtml(q.teacherName || '')}</span>
                                ${renderItemPinButtonHtml(q.id, true)}
                                ${canDel ? `<button type="button" class="btn-action-secondary cs-del-item" data-item-id="${escapeHtml(q.id)}" style="min-height:28px; padding:2px 8px; color:#ef4444;"><i class="fas fa-trash"></i></button>` : ''}
                            </div>
                        </div>
                        <h4 style="margin:0 0 14px; font-size:1.06rem;">${escapeHtml(q.question)}</h4>
                        <div style="display:flex; flex-direction:column; gap:8px;">
                            ${(q.options || []).map((opt, idx) => {
                                let style = 'background:var(--surface-alt); border-color:var(--border-color); color:var(--primary-text);';
                                let iconClass = 'far fa-circle';
                                if (answered) {
                                    if (idx === q.correctIndex) { style = 'background:rgba(16,185,129,0.15); border-color:#10b981; color:#10b981; font-weight:700;'; iconClass = 'fas fa-check-circle'; }
                                    else if (idx === picked) { style = 'background:rgba(239,68,68,0.15); border-color:#ef4444; color:#ef4444;'; iconClass = 'fas fa-times-circle'; }
                                }
                                return `<button type="button" class="cs-q-opt-btn" data-qid="${escapeHtml(q.id)}" data-opt-idx="${idx}" ${answered ? 'disabled' : ''} style="text-align:start; padding:11px 14px; border-radius:11px; border:1.5px solid; font-family:inherit; display:flex; justify-content:space-between; align-items:center; cursor:${answered ? 'default' : 'pointer'}; ${style}"><span>${escapeHtml(opt)}</span><i class="${iconClass}"></i></button>`;
                            }).join('')}
                        </div>
                        ${answered ? `<div style="margin-top:12px; padding:10px 12px; border-radius:10px; background:${isCorrect ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.12)'}; color:${isCorrect ? '#10b981' : '#ef4444'}; font-size:0.86rem;"><strong>${escapeHtml(isCorrect ? gt('quizCorrectMsg') : gt('quizWrongMsg'))}</strong>${q.explanation ? `<div style="margin-top:4px; color:var(--primary-text);">${escapeHtml(q.explanation)}</div>` : ''}</div>` : ''}
                        <div style="display:flex; justify-content:space-between; gap:10px; margin-top:14px;">
                            <button type="button" id="cs-q-prev-${sid}" class="btn-action-secondary" ${isFirst ? 'disabled style="opacity:0.45;"' : ''}><i class="fas fa-arrow-right"></i> ${escapeHtml(gt('quizPrevBtn'))}</button>
                            <button type="button" id="cs-q-next-${sid}" class="btn-action-primary">${isLast ? escapeHtml(gt('quizFinalBtn')) : escapeHtml(gt('quizNextBtn'))} <i class="fas fa-arrow-left"></i></button>
                        </div>
                    </div>
                `;
            }
        } else if (mode === 'summary') {
            bodyHtml = `<div class="portal-items-grid">${buildGroupedCardsHtml(items, (it, idx, total) => {
                const canDel = canEditContentItem(it) || (isContentAdminMode() && !isGuestSession());
                const canMove = orderInfo.isReorderActive && canUserMoveReorderItem(it);
                const isPinnedItem = !orderInfo.isReorderActive && typeof dataStore.isContentItemPinned === 'function' && dataStore.isContentItemPinned(it.id);
                return `
                    <div class="content-card-box ${isPinnedItem ? 'pinned-content-card' : ''}" ${orderInfo.isReorderActive ? `data-reorder-card-id="${escapeHtml(it.id)}" data-can-drag="${canMove ? '1' : '0'}"` : ''}>
                        ${orderInfo.isReorderActive ? renderReorderBarHtml(it, idx, total, canMove) : ''}
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:8px;">
                            <span class="format-tag" style="background:${hexToRgba(sec.color, 0.14)}; color:${escapeHtml(sec.color)};"><i class="fas ${escapeHtml(sec.icon)}"></i> ${escapeHtml(sec.title)}</span>
                            <div style="display:flex; align-items:center; gap:6px;">
                                <span style="font-size:0.75rem; color:var(--secondary-text);">${escapeHtml(it.teacherName || '')}</span>
                                ${!orderInfo.isReorderActive ? renderItemPinButtonHtml(it.id, true) : ''}
                            </div>
                        </div>
                        <h4 style="margin:0 0 8px;">${escapeHtml(it.title)}</h4>
                        <div style="font-size:0.86rem; line-height:1.7; white-space:pre-line; background:var(--surface-alt); padding:10px 12px; border-radius:10px; border:1px solid var(--border-color);">${escapeHtml(it.description || it.content || '')}</div>
                        ${canDel ? `<div style="display:flex; justify-content:flex-end; margin-top:8px;"><button type="button" class="btn-action-secondary cs-del-item" data-item-id="${escapeHtml(it.id)}" style="min-height:32px; color:#ef4444;"><i class="fas fa-trash"></i></button></div>` : ''}
                    </div>
                `;
            }, { sortMode: orderInfo.sortMode, isReorderActive: orderInfo.isReorderActive })}</div>`;
        } else {
            bodyHtml = `<div class="portal-items-grid">${buildGroupedCardsHtml(items, (it, idx, total) => {
                const ft = (it.fileType || (isHtmlLesson(it) ? 'html' : 'pdf')).toLowerCase();
                const typeIcon = { pptx: 'fa-file-powerpoint', html: 'fa-code', image: 'fa-file-image', pdf: 'fa-file-pdf' }[ft] || 'fa-file-alt';
                const canDl = canManageOrDownload();
                const canDel = canEditContentItem(it) || (isContentAdminMode() && !isGuestSession());
                const canMove = orderInfo.isReorderActive && canUserMoveReorderItem(it);
                const isPinnedItem = !orderInfo.isReorderActive && typeof dataStore.isContentItemPinned === 'function' && dataStore.isContentItemPinned(it.id);
                return `
                    <div class="content-card-box ${isPinnedItem ? 'pinned-content-card' : ''}" ${orderInfo.isReorderActive ? `data-reorder-card-id="${escapeHtml(it.id)}" data-can-drag="${canMove ? '1' : '0'}"` : ''}>
                        ${orderInfo.isReorderActive ? renderReorderBarHtml(it, idx, total, canMove) : ''}
                        <div>
                            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:8px; flex-wrap:wrap;">
                                <span class="format-tag ${ft}"><i class="fas ${typeIcon}"></i> ${ft.toUpperCase()}</span>
                                <div style="display:flex; align-items:center; gap:6px;">
                                    <span style="font-size:0.75rem; color:var(--secondary-text);">${escapeHtml(it.fileSize || '')}</span>
                                    ${!orderInfo.isReorderActive ? renderItemPinButtonHtml(it.id, true) : ''}
                                </div>
                            </div>
                            <h4 style="margin:0 0 5px; font-size:1.02rem; color:var(--primary-text);">${escapeHtml(it.title)}</h4>
                            <div style="font-size:0.78rem; color:var(--blue-accent); font-weight:600; margin-bottom:6px;">
                                <i class="fas fa-chalkboard-teacher"></i> ${escapeHtml(it.teacherName || gt('roleTeacher'))}
                            </div>
                            <p style="margin:0; font-size:0.8rem; color:var(--secondary-text); line-height:1.45;">
                                ${escapeHtml(it.description || '')}
                            </p>
                        </div>
                        <div style="display:flex; gap:8px; margin-top:8px; flex-wrap:wrap;">
                            <button type="button" class="btn-action-primary btn-open-doc" data-doc-id="${escapeHtml(it.id)}" style="flex:1;">
                                <i class="fas ${isHtmlLesson(it) ? 'fa-play-circle' : 'fa-eye'}"></i>
                                ${escapeHtml(isHtmlLesson(it) ? gt('openHtml') : gt('viewDoc'))}
                            </button>
                            ${canDl && it.fileUrl ? `<a href="${escapeHtml(it.fileUrl)}" download target="_blank" class="btn-action-secondary" title="${escapeHtml(gt('downloadBtn'))}"><i class="fas fa-download"></i></a>` : ''}
                            ${canDel ? `<button type="button" class="btn-action-secondary cs-del-item" data-item-id="${escapeHtml(it.id)}" style="color:#ef4444; border-color:rgba(239,68,68,0.4);"><i class="fas fa-trash"></i></button>` : ''}
                        </div>
                    </div>
                `;
            }, { sortMode: orderInfo.sortMode, isReorderActive: orderInfo.isReorderActive })}</div>`;
        }

        customSectionPanelInner.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px; padding:10px 14px; border-radius:12px; background:var(--surface-alt); border:1px solid var(--border-color);">
                <div style="display:flex; align-items:center; gap:8px;">
                    <span class="custom-mode-badge" style="margin:0; font-size:0.78rem; padding:4px 10px;">${escapeHtml(getModeBadgeLabel(mode))}</span>
                    <span style="font-size:0.84rem; font-weight:700;">${items.length}</span>
                </div>
                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                    ${mode === 'flashcards' ? `<button type="button" id="cs-fc-toggle-grid-${sid}" class="btn-action-secondary" style="min-height:36px; padding:5px 11px; font-size:0.8rem;"><i class="fas fa-th-large"></i> ${escapeHtml(st.fcGrid ? gt('singleCardBtn') : gt('allCardsBtn'))}</button>` : ''}
                    ${canAdd ? `<button type="button" id="cs-add-toggle-${sid}" class="btn-action-primary" style="min-height:36px; padding:5px 12px; font-size:0.8rem;"><i class="fas fa-plus"></i> ${escapeHtml(gt('addItemBtn'))}</button>` : ''}
                </div>
            </div>
            ${addFormMarkup}
            <div id="cs-order-toolbar-${sid}">${csToolbarHtml}</div>
            ${bodyHtml}
        `;

        const csToolbarEl = document.getElementById(`cs-order-toolbar-${sid}`);
        bindSectionOrderToolbarEvents(csToolbarEl, {
            sectionKey: secKey,
            scope: orderInfo.scope,
            itemsForReorder: items,
            onSortChanged: () => {
                st.fcIdx = 0;
                st.fcFlipped = false;
                st.fcHint = false;
                st.qIdx = 0;
                st.qShowResult = false;
            },
            onReRender: () => renderCustomSectionPanel(sid)
        });
        bindCommonCardOrderAndPinEvents(customSectionPanelInner, secKey, () => renderCustomSectionPanel(sid));

        const addToggle = document.getElementById(`cs-add-toggle-${sid}`);
        if (addToggle) addToggle.addEventListener('click', () => { st.addOpen = !st.addOpen; renderCustomSectionPanel(sid); });

        const gridToggle = document.getElementById(`cs-fc-toggle-grid-${sid}`);
        if (gridToggle) gridToggle.addEventListener('click', () => { st.fcGrid = !st.fcGrid; renderCustomSectionPanel(sid); });

        const addForm = document.getElementById(`cs-add-form-${sid}`);
        if (addForm) {
            addForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                if (!canManageOrDownload()) return;
                const actor = getCurrentActorInfo();
                const subObj = dataStore.getSubjectById(currentSelectedSubject, getActiveDeptParam(), getActiveStageParam());
                const normLang = window.normalizeLangCode ? window.normalizeLangCode(currentLanguage, 'ku_ba') : currentLanguage;
                const baseItem = {
                    id: `csi_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                    sectionId: sid,
                    teacherId: actor.id,
                    teacherName: actor.name,
                    grade: String(pola),
                    subjectId: subObj ? (subObj.id || subObj.name) : currentSelectedSubject,
                    lang: normLang,
                    createdAt: Date.now()
                };
                if (mode === 'flashcards') {
                    const front = (document.getElementById(`cs-fc-front-${sid}`) || {}).value?.trim();
                    const back = (document.getElementById(`cs-fc-back-${sid}`) || {}).value?.trim();
                    const hint = (document.getElementById(`cs-fc-hint-${sid}`) || {}).value?.trim() || '';
                    if (!front || !back) return;
                    st.addOpen = false;
                    await saveCustomSectionItemRecord(sid, { ...baseItem, front, back, hint });
                } else if (mode === 'quizzes') {
                    const question = (document.getElementById(`cs-q-text-${sid}`) || {}).value?.trim();
                    const opts = [0, 1, 2, 3].map(i => ((document.getElementById(`cs-q-opt${i}-${sid}`) || {}).value || '').trim()).filter(Boolean);
                    const correctIndex = parseInt((document.getElementById(`cs-q-correct-${sid}`) || {}).value || '0', 10) || 0;
                    const explanation = (document.getElementById(`cs-q-exp-${sid}`) || {}).value?.trim() || '';
                    if (!question || opts.length < 2) return;
                    st.addOpen = false;
                    await saveCustomSectionItemRecord(sid, { ...baseItem, question, options: opts, correctIndex: Math.min(correctIndex, opts.length - 1), explanation });
                } else if (mode === 'summary') {
                    const title = (document.getElementById(`cs-sum-title-${sid}`) || {}).value?.trim();
                    const description = (document.getElementById(`cs-sum-body-${sid}`) || {}).value?.trim();
                    if (!title || !description) return;
                    st.addOpen = false;
                    await saveCustomSectionItemRecord(sid, { ...baseItem, title, description });
                } else {
                    const title = (document.getElementById(`cs-file-title-${sid}`) || {}).value?.trim();
                    const description = (document.getElementById(`cs-file-desc-${sid}`) || {}).value?.trim() || '';
                    const fInput = document.getElementById(`cs-file-input-${sid}`);
                    const file = fInput && fInput.files ? fInput.files[0] : null;
                    if (!title || !file) return;
                    const dataUrl = await readFileAsDataUrlSafe(file);
                    st.addOpen = false;
                    await saveCustomSectionItemRecord(sid, {
                        ...baseItem,
                        title,
                        description,
                        fileType: detectDocFileType(file),
                        fileName: file.name,
                        fileSize: `${Math.max(1, Math.round(file.size / 1024))} KB`,
                        fileUrl: dataUrl,
                        fileData: dataUrl
                    });
                }
            });
        }

        // Flashcard interactive bindings
        const activeFc = document.getElementById(`cs-active-fc-${sid}`);
        if (activeFc) activeFc.addEventListener('click', (e) => {
            if (e.target && e.target.closest && e.target.closest(`#cs-fc-hint-${sid}`)) return;
            st.fcFlipped = !st.fcFlipped;
            activeFc.classList.toggle('is-flipped', st.fcFlipped);
        });
        const hintBtn = document.getElementById(`cs-fc-hint-${sid}`);
        if (hintBtn) hintBtn.addEventListener('click', (e) => { e.stopPropagation(); st.fcHint = !st.fcHint; renderCustomSectionPanel(sid); });
        const flipBtn = document.getElementById(`cs-fc-flip-${sid}`);
        if (flipBtn) flipBtn.addEventListener('click', () => { st.fcFlipped = !st.fcFlipped; if (activeFc) activeFc.classList.toggle('is-flipped', st.fcFlipped); });
        const prevFcBtn = document.getElementById(`cs-fc-prev-${sid}`);
        if (prevFcBtn) prevFcBtn.addEventListener('click', () => { st.fcIdx = (st.fcIdx - 1 + items.length) % items.length; st.fcFlipped = false; st.fcHint = false; renderCustomSectionPanel(sid); });
        const nextFcBtn = document.getElementById(`cs-fc-next-${sid}`);
        if (nextFcBtn) nextFcBtn.addEventListener('click', () => { st.fcIdx = (st.fcIdx + 1) % items.length; st.fcFlipped = false; st.fcHint = false; renderCustomSectionPanel(sid); });
        const knowFcBtn = document.getElementById(`cs-fc-know-${sid}`);
        if (knowFcBtn) knowFcBtn.addEventListener('click', () => {
            const c = items[st.fcIdx];
            if (!c) return;
            if (st.fcKnown.has(c.id)) st.fcKnown.delete(c.id);
            else { st.fcKnown.add(c.id); if (items.length > 1) { st.fcIdx = (st.fcIdx + 1) % items.length; st.fcFlipped = false; } }
            renderCustomSectionPanel(sid);
        });
        customSectionPanelInner.querySelectorAll('.cs-fc-open-idx').forEach(btn => {
            btn.addEventListener('click', () => { st.fcIdx = parseInt(btn.getAttribute('data-idx'), 10) || 0; st.fcGrid = false; st.fcFlipped = false; renderCustomSectionPanel(sid); });
        });

        // Quiz interactive bindings
        customSectionPanelInner.querySelectorAll('.cs-q-opt-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const qid = btn.getAttribute('data-qid');
                const optIdx = parseInt(btn.getAttribute('data-opt-idx'), 10);
                if (st.qAnswers[qid] !== undefined) return;
                st.qAnswers[qid] = optIdx;
                renderCustomSectionPanel(sid);
            });
        });
        const prevQBtn = document.getElementById(`cs-q-prev-${sid}`);
        if (prevQBtn) prevQBtn.addEventListener('click', () => { st.qIdx = Math.max(0, st.qIdx - 1); renderCustomSectionPanel(sid); });
        const nextQBtn = document.getElementById(`cs-q-next-${sid}`);
        if (nextQBtn) nextQBtn.addEventListener('click', () => {
            if (st.qIdx >= items.length - 1) st.qShowResult = true;
            else st.qIdx += 1;
            renderCustomSectionPanel(sid);
        });
        const restartQBtn = document.getElementById(`cs-q-restart-${sid}`);
        if (restartQBtn) restartQBtn.addEventListener('click', () => { st.qAnswers = {}; st.qIdx = 0; st.qShowResult = false; renderCustomSectionPanel(sid); });

        // Malzama & delete bindings
        customSectionPanelInner.querySelectorAll('.btn-open-doc').forEach(btn => {
            btn.addEventListener('click', () => {
                const docId = btn.getAttribute('data-doc-id');
                const found = items.find(i => String(i.id) === String(docId));
                if (found) openDocumentModal(found, { id: found.teacherId, name: found.teacherName || gt('roleTeacher') });
            });
        });
        customSectionPanelInner.querySelectorAll('.cs-del-item').forEach(btn => {
            btn.addEventListener('click', async () => {
                const iid = btn.getAttribute('data-item-id');
                await deleteCustomSectionItemRecord(sid, iid);
            });
        });
    }

    // ==========================================
    // SECTION 6: ASK AI (بەشێ پرسیارکرن ژ AI)
    // ==========================================
    const ASK_AI_UI = {
        ku_ba: {
            attachTitle: 'بارکرنا چەند فایل یان وێنەیان پێکڤە',
            cameraTitle: 'کامێرا (گرتنا چەند وێنەیان پێکڤە)',
            askPh: 'پرسیارا خۆ ل ڤێرە بنڤیسە یان چەند فایل/وێنەیان ئەپلۆد بکە...',
            defaultFilePrompt: 'ڤان فایل و وێنەیان هەمیان بخوینە و ب ڕێکوپێکی بۆ من شەرح بکە دگەل خالێن گرنگ.',
            quickVariedQuestionsLabel: 'پرسیارێن جۆراوجۆر',
            quickExplainTopicLabel: 'شەرحکرنا ڤی بابەتی',
            quickVariedQuestionsPrompt: 'ژ ڤان فایل و وێنەیێن هاوپێچکری ٥ پرسیارێن جۆراوجۆر (فلاش کارت، هەلبژارتن، راست و خەلەت، بۆشایی) چێبکە و بەرسڤ دیار نەبن هەتا کلیک دکەم.',
            quickExplainTopicPrompt: 'ڤی بابەتی د ناڤ ڤان فایل و وێنەیێن هاوپێچکری دا ب کورتی و ڕێکوپێکی و ڕوونی بۆ من شەرح بکە دگەل خالێن گرنگ و نموونان.',
            extractingFile: 'خوێندنا فایلان...',
            fileTooBig: 'قەبارێ فایلێ مەزنە (زۆرترین ١٨ MB رێپێدایە).',
            fileReady: 'ئامادەیە بۆ هنارتنێ',
            interactiveTitle: 'تاقیکرنا ئینتەرئەکتیڤ (کلیک بکە بۆ دیتنا بەرسڤێ)',
            showAll: 'نیشاندانا هەموو بەرسڤان',
            hideAll: 'ڤەشارتنا هەموو بەرسڤان',
            showAnswer: 'نیشاندانا بەرسڤێ',
            hideAnswer: 'ڤەشارتنا بەرسڤێ',
            flipCard: 'زڤراندن / بەرسڤ',
            fcBadge: 'فلاش کارت',
            mcqBadge: 'هەلبژارتن',
            tfBadge: 'راست و خەلەت',
            fillBadge: 'بۆشایی',
            shortBadge: 'پرسیار و بەرسڤ',
            trueLabel: '✓ راستە',
            falseLabel: '✕ خەلەتە',
            fillPh: 'بەرسڤا خۆ بنڤیسە...',
            checkAns: 'پشکنین و بەرسڤ',
            answerLabel: 'بەرسڤا درست:',
            explanationLabel: 'ڕوونکرن:',
            correctTag: 'درستە! 👏',
            wrongTag: 'خەلەتە، سەحکە بەرسڤا درست:'
        },
        ku_so: {
            attachTitle: 'بارکردنی چەند فایل یان وێنەیەک پێکەوە',
            cameraTitle: 'کامێرا (گرتنی چەند وێنەیەک پێکەوە)',
            askPh: 'پرسیارەکەت لێرە بنووسە یان چەند فایل/وێنەیەک باربکە...',
            defaultFilePrompt: 'ئەم فایل و وێنانە بخوێنەرەوە و بە وردی بۆم شیکاربکە لەگەڵ خاڵە گرنگەکان.',
            quickVariedQuestionsLabel: 'پرسیاری جۆراوجۆر',
            quickExplainTopicLabel: 'شیکردنەوەی ئەم بابەتە',
            quickVariedQuestionsPrompt: 'لەم فایل و وێنانەی هاوپێچکراون ٥ پرسیاری جۆراوجۆر (فلاش کارت، هەڵبژاردن، ڕاست و هەڵە، بۆشایی) دروست بکە و وەڵامەکان بشارەوە تا کلیک دەکەم.',
            quickExplainTopicPrompt: 'ئەم بابەتەی ناو ئەم فایل و وێنانە بە وردی و ڕێکوپێکی بۆم شیکار بکەرەوە لەگەڵ خاڵە گرنگەکان و نموونەکان.',
            extractingFile: 'خوێندنەوەی فایلەکان...',
            fileTooBig: 'قەبارەی فایلەکە زۆر گەورەیە (زۆرترین ١٨ MB).',
            fileReady: 'ئامادەیە بۆ ناردن',
            interactiveTitle: 'ڕاهێنانی کارلێککار (کلیک بکە بۆ بینینی وەڵام)',
            showAll: 'پیشاندانی هەموو وەڵامەکان',
            hideAll: 'شاردنەوەی هەموو وەڵامەکان',
            showAnswer: 'پیشاندانی وەڵام',
            hideAnswer: 'شاردنەوەی وەڵام',
            flipCard: 'سوڕاندن / وەڵام',
            fcBadge: 'فلاش کارت',
            mcqBadge: 'هەڵبژاردن',
            tfBadge: 'ڕاست و هەڵە',
            fillBadge: 'بۆشایی',
            shortBadge: 'پرسیار و وەڵام',
            trueLabel: '✓ ڕاستە',
            falseLabel: '✕ هەڵەیە',
            fillPh: 'وەڵامەکەت بنووسە...',
            checkAns: 'پشکنین و وەڵام',
            answerLabel: 'وەڵامی ڕاست:',
            explanationLabel: 'شیکردنەوە:',
            correctTag: 'ڕاستە! 👏',
            wrongTag: 'هەڵەیە، سەیری وەڵامی ڕاست بکە:'
        },
        ar: {
            attachTitle: 'رفع عدة ملفات أو صور معاً',
            cameraTitle: 'الكاميرا (التقاط عدة صور معاً)',
            askPh: 'اكتب سؤالك هنا أو ارفع عدة ملفات / صور...',
            defaultFilePrompt: 'اقرأ هذه الملفات / الصور واشرحها بوضوح مع أبرز النقاط.',
            quickVariedQuestionsLabel: 'أسئلة متنوعة',
            quickExplainTopicLabel: 'شرح هذا الموضوع',
            quickVariedQuestionsPrompt: 'أنشئ من هذه الملفات / الصور المرفقة ٥ أسئلة متنوعة (بطاقة، اختيار من متعدد، صح وخطأ، أكمل الفراغ) واجعل الإجابات مخفية حتى أضغط عليها.',
            quickExplainTopicPrompt: 'اشرح لي هذا الموضوع الموجود في الملفات / الصور المرفقة بأسلوب واضح ومنظم مع أبرز النقاط والأمثلة.',
            extractingFile: 'جاري قراءة الملفات...',
            fileTooBig: 'حجم الملف كبير جداً (الحد الأقصى 18 MB).',
            fileReady: 'جاهز للإرسال',
            interactiveTitle: 'أسئلة تفاعلية (اضغط لإظهار الإجابة)',
            showAll: 'إظهار جميع الإجابات',
            hideAll: 'إخفاء جميع الإجابات',
            showAnswer: 'إظهار الإجابة',
            hideAnswer: 'إخفاء الإجابة',
            flipCard: 'اقلب البطاقة / الإجابة',
            fcBadge: 'بطاقة تعليمية',
            mcqBadge: 'اختيار من متعدد',
            tfBadge: 'صح وخطأ',
            fillBadge: 'أكمل الفراغ',
            shortBadge: 'سؤال مقالي',
            trueLabel: '✓ صح',
            falseLabel: '✕ خطأ',
            fillPh: 'اكتب إجابتك هنا...',
            checkAns: 'تحقق وأظهر الإجابة',
            answerLabel: 'الإجابة الصحيحة:',
            explanationLabel: 'الشرح:',
            correctTag: 'إجابة صحيحة! 👏',
            wrongTag: 'إجابة غير صحيحة، راجع الحل:'
        },
        en: {
            attachTitle: 'Upload multiple files or images',
            cameraTitle: 'Camera (Capture multiple photos)',
            askPh: 'Type your question here or attach multiple files / photos...',
            defaultFilePrompt: 'Analyze all uploaded files / photos and explain their key points clearly.',
            quickVariedQuestionsLabel: 'Varied Questions',
            quickExplainTopicLabel: 'Explain This Topic',
            quickVariedQuestionsPrompt: 'Create 5 varied interactive questions (flashcards, multiple-choice, true/false, fill-in-the-blank) from the attached files/photos with answers hidden until clicked.',
            quickExplainTopicPrompt: 'Explain the topic in the attached files/photos clearly and step by step with key highlights and examples.',
            extractingFile: 'Reading files...',
            fileTooBig: 'File is too large (maximum 18 MB).',
            fileReady: 'Ready to send',
            interactiveTitle: 'Interactive Practice Cards (Click to reveal answer)',
            showAll: 'Show All Answers',
            hideAll: 'Hide All Answers',
            showAnswer: 'Show Answer',
            hideAnswer: 'Hide Answer',
            flipCard: 'Flip / Reveal Answer',
            fcBadge: 'Flashcard',
            mcqBadge: 'Multiple Choice',
            tfBadge: 'True / False',
            fillBadge: 'Fill in Blank',
            shortBadge: 'Short Answer',
            trueLabel: '✓ True',
            falseLabel: '✕ False',
            fillPh: 'Type your answer...',
            checkAns: 'Check & Reveal',
            answerLabel: 'Correct Answer:',
            explanationLabel: 'Explanation:',
            correctTag: 'Correct! 👏',
            wrongTag: 'Not quite — check the answer below:'
        },
        syr: {
            attachTitle: 'ܐܣܩ ܣܓܝܐܐ ܦܝܠ̈ܐ ܐܘ ܨܘܪ̈ܬܐ',
            cameraTitle: 'ܟܐܡܝܪܐ (ܫܩܠܬܐ ܕܣܓܝܐܐ ܨܘܪ̈ܬܐ)',
            askPh: 'ܟܬܘܒ ܫܘܐܠܟ ܗܪܟܐ ܐܘ ܐܣܩ ܣܓܝܐܐ ܦܝܠ̈ܐ / ܨܘܪ̈ܬܐ...',
            defaultFilePrompt: 'ܩܪܝ ܗܠܝܢ ܦܝܠ̈ܐ / ܨܘܪ̈ܬܐ ܘܦܫܩ ܐܢܘܢ ܒܢܗܝܪܘܬܐ.',
            quickVariedQuestionsLabel: 'ܫܘܐܠ̈ܐ ܡܫܚܠܦ̈ܐ',
            quickExplainTopicLabel: 'ܦܫܩܐ ܕܗܢܐ ܡܠܘܐܐ',
            quickVariedQuestionsPrompt: 'ܥܒܕ ܡܢ ܗܠܝܢ ܦܝܠ̈ܐ / ܨܘܪ̈ܬܐ ٥ ܫܘܐܠ̈ܐ ܡܫܚܠܦ̈ܐ (ܦܬܩܐ، ܓܘܒܝܐ، ܬܪܝܨܐ/ܛܥܝܐ، ܣܦܝܩܘܬܐ) ܕܦܘܢܝ̈ܐ ܢܬܛܫܘܢ ܥܕܡܐ ܠܢܩܫܐ.',
            quickExplainTopicPrompt: 'ܦܫܩ ܠܝ ܗܢܐ ܡܠܘܐܐ ܕܒܓܘ ܦܝܠ̈ܐ / ܨܘܪ̈ܬܐ ܒܢܗܝܪܘܬܐ ܘܢܘܩ̈ܙܐ ܪ̈ܝܫܝܐ.',
            extractingFile: 'ܩܪܝܬܐ ܕܦܝܠ̈ܐ...',
            fileTooBig: 'ܦܝܠܐ ܪܒܐ ܝܠܗ ܣܓܝ (ܡܬܚܐ 18 MB).',
            fileReady: 'ܡܛܝܒܐ ܠܫܕܪܐ',
            interactiveTitle: 'ܫܘܐܠ̈ܐ ܡܫܚܠܦ̈ܐ (ܢܩܘܫ ܠܚܙܝܬܐ ܕܦܘܢܝܐ)',
            showAll: 'ܚܘܝ ܟܠ ܦܘܢܝ̈ܐ',
            hideAll: 'ܛܫܝ ܟܠ ܦܘܢܝ̈ܐ',
            showAnswer: 'ܚܘܝ ܦܘܢܝܐ',
            hideAnswer: 'ܛܫܝ ܦܘܢܝܐ',
            flipCard: 'ܗܦܟ / ܚܘܝ ܦܘܢܝܐ',
            fcBadge: 'ܦܬܩܐ',
            mcqBadge: 'ܓܘܒܝܐ',
            tfBadge: 'ܬܪܝܨܐ / ܛܥܝܐ',
            fillBadge: 'ܡܠܝ ܣܦܝܩܘܬܐ',
            shortBadge: 'ܫܘܐܠܐ ܘܦܘܢܝܐ',
            trueLabel: '✓ ܬܪܝܨܐ',
            falseLabel: '✕ ܛܥܝܐ',
            fillPh: 'ܟܬܘܒ ܦܘܢܝܟ...',
            checkAns: 'ܒܚܘܪ ܘܚܘܝ',
            answerLabel: 'ܦܘܢܝܐ ܬܪܝܨܐ:',
            explanationLabel: 'ܦܫܩܐ:',
            correctTag: 'ܬܪܝܨܐ! 👏',
            wrongTag: 'ܛܥܝܐ ܝܠܗ، ܚܙܝ ܦܘܢܝܐ:'
        }
    };

    function askUi(key) {
        const lang = (window.normalizeLangCode ? window.normalizeLangCode(currentLanguage, 'ku_ba') : currentLanguage) || 'ku_ba';
        const d = ASK_AI_UI[lang] || ASK_AI_UI.ku_ba;
        return d[key] !== undefined ? d[key] : (ASK_AI_UI.ku_ba[key] || key);
    }

    function renderAskAiAttachmentBar() {
        if (!askAiAttachmentBar) return;
        if (window.AiMultiMediaHelper) {
            const quickActions = askAiPendingAttachments.length > 0
                ? [
                    {
                        id: 'varied-questions',
                        label: askUi('quickVariedQuestionsLabel'),
                        icon: 'fa-layer-group',
                        variant: 'primary',
                        onClick: () => {
                            if (isAskAiSending) return;
                            sendAskAiQuestion(askUi('quickVariedQuestionsPrompt'));
                        }
                    },
                    {
                        id: 'explain-topic',
                        label: askUi('quickExplainTopicLabel'),
                        icon: 'fa-chalkboard-teacher',
                        variant: 'secondary',
                        onClick: () => {
                            if (isAskAiSending) return;
                            sendAskAiQuestion(askUi('quickExplainTopicPrompt'));
                        }
                    }
                ]
                : [];
            window.AiMultiMediaHelper.renderAttachmentTray(askAiAttachmentBar, askAiPendingAttachments, {
                lang: currentLanguage,
                quickActions,
                onRemove: (idx) => {
                    askAiPendingAttachments.splice(idx, 1);
                    renderAskAiAttachmentBar();
                },
                onClearAll: () => {
                    askAiPendingAttachments = [];
                    if (askAiFileInput) askAiFileInput.value = '';
                    renderAskAiAttachmentBar();
                }
            });
            return;
        }
        if (askAiPendingAttachments.length === 0) {
            askAiAttachmentBar.classList.remove('visible');
            askAiAttachmentBar.style.display = 'none';
            askAiAttachmentBar.innerHTML = '';
        }
    }

    // =====================================================
    // SAFE MATH / FRACTION / SVG / GRAPH / QUESTION PARSER
    // =====================================================
    function readBracedGroup(str, startIdx) {
        if (!str || startIdx >= str.length || str[startIdx] !== '{') return null;
        let depth = 0;
        for (let i = startIdx; i < str.length; i++) {
            if (str[i] === '{') depth++;
            else if (str[i] === '}') {
                depth--;
                if (depth === 0) {
                    return { content: str.slice(startIdx + 1, i), endIdx: i + 1 };
                }
            }
        }
        return null;
    }

    function replaceMathSymbolsAndScripts(text) {
        let out = String(text || '');
        const symMap = [
            [/\\pm/g, '±'], [/\\mp/g, '∓'], [/\\times/g, '×'], [/\\cdot/g, '·'], [/\\div/g, '÷'],
            [/\\leq/g, '≤'], [/\\le(?![a-zA-Z])/g, '≤'], [/\\geq/g, '≥'], [/\\ge(?![a-zA-Z])/g, '≥'],
            [/\\neq/g, '≠'], [/\\approx/g, '≈'], [/\\equiv/g, '≡'], [/\\infty/g, '∞'],
            [/\\pi(?![a-zA-Z])/g, 'π'], [/\\theta(?![a-zA-Z])/g, 'θ'], [/\\alpha(?![a-zA-Z])/g, 'α'],
            [/\\beta(?![a-zA-Z])/g, 'β'], [/\\gamma(?![a-zA-Z])/g, 'γ'], [/\\Delta(?![a-zA-Z])/g, 'Δ'],
            [/\\delta(?![a-zA-Z])/g, 'δ'], [/\\lambda(?![a-zA-Z])/g, 'λ'], [/\\mu(?![a-zA-Z])/g, 'μ'],
            [/\\sigma(?![a-zA-Z])/g, 'σ'], [/\\Sigma(?![a-zA-Z])/g, 'Σ'], [/\\Omega(?![a-zA-Z])/g, 'Ω'],
            [/\\rightarrow|\\to(?![a-zA-Z])/g, '→'], [/\\leftarrow/g, '←'], [/\\Rightarrow/g, '⇒'],
            [/\\leftrightarrow/g, '↔'], [/\\degree/g, '°'], [/\^\\circ|\^\{\\circ\}/g, '°'],
            [/\\sin(?![a-zA-Z])/g, 'sin'], [/\\cos(?![a-zA-Z])/g, 'cos'], [/\\tan(?![a-zA-Z])/g, 'tan'],
            [/\\log(?![a-zA-Z])/g, 'log'], [/\\ln(?![a-zA-Z])/g, 'ln'],
            [/\\left\(/g, '('], [/\\right\)/g, ')'], [/\\left\[/g, '['], [/\\right\]/g, ']'],
            [/\\left\|/g, '|'], [/\\right\|/g, '|'], [/\\,|\\;|\\:/g, ' '], [/\\quad/g, '  ']
        ];
        for (const [rx, rep] of symMap) out = out.replace(rx, rep);
        out = out.replace(/\\(?:text|mathrm|mathbf|operatorname)\{([^{}]+)\}/g, '$1');
        return out;
    }

    function formatLatexInnerToHtml(expr) {
        let s = replaceMathSymbolsAndScripts(String(expr || '').trim());
        let html = '';
        let i = 0;

        while (i < s.length) {
            // Fractions: \frac{a}{b}, \dfrac{a}{b}, \tfrac{a}{b}
            if (s.startsWith('\\frac', i) || s.startsWith('\\dfrac', i) || s.startsWith('\\tfrac', i)) {
                const cmdLen = s.startsWith('\\frac', i) ? 5 : 6;
                let j = i + cmdLen;
                while (j < s.length && s[j] === ' ') j++;
                const num = readBracedGroup(s, j);
                if (num) {
                    let k = num.endIdx;
                    while (k < s.length && s[k] === ' ') k++;
                    const den = readBracedGroup(s, k);
                    if (den) {
                        html += `<span class="math-frac" dir="ltr"><span class="math-frac-num">${formatLatexInnerToHtml(num.content)}</span><span class="math-frac-den">${formatLatexInnerToHtml(den.content)}</span></span>`;
                        i = den.endIdx;
                        continue;
                    }
                }
            }

            // Square root: \sqrt{...} or \sqrt[n]{...}
            if (s.startsWith('\\sqrt', i)) {
                let j = i + 5;
                let rootIndexHtml = '';
                while (j < s.length && s[j] === ' ') j++;
                if (s[j] === '[') {
                    const closeBracket = s.indexOf(']', j + 1);
                    if (closeBracket !== -1) {
                        rootIndexHtml = `<sup style="font-size:0.72em; margin-inline-end:1px;">${escapeHtml(s.slice(j + 1, closeBracket))}</sup>`;
                        j = closeBracket + 1;
                    }
                }
                while (j < s.length && s[j] === ' ') j++;
                const body = readBracedGroup(s, j);
                if (body) {
                    html += `<span class="math-sqrt" dir="ltr">${rootIndexHtml}<span class="math-sqrt-sign">√</span><span class="math-sqrt-body">${formatLatexInnerToHtml(body.content)}</span></span>`;
                    i = body.endIdx;
                    continue;
                }
            }

            // Vectors: \vec{v} or \overrightarrow{AB}
            if (s.startsWith('\\vec', i) || s.startsWith('\\overrightarrow', i)) {
                const cmdLen = s.startsWith('\\overrightarrow', i) ? 15 : 4;
                let j = i + cmdLen;
                while (j < s.length && s[j] === ' ') j++;
                const grp = readBracedGroup(s, j);
                if (grp) {
                    html += `<span class="math-vec">${formatLatexInnerToHtml(grp.content)}</span>`;
                    i = grp.endIdx;
                    continue;
                }
            }

            // Superscript ^{...} or ^x
            if (s[i] === '^') {
                if (s[i + 1] === '{') {
                    const grp = readBracedGroup(s, i + 1);
                    if (grp) {
                        html += `<sup>${formatLatexInnerToHtml(grp.content)}</sup>`;
                        i = grp.endIdx;
                        continue;
                    }
                } else if (i + 1 < s.length && !/\s/.test(s[i + 1])) {
                    html += `<sup>${escapeHtml(s[i + 1])}</sup>`;
                    i += 2;
                    continue;
                }
            }

            // Subscript _{...} or _x
            if (s[i] === '_') {
                if (s[i + 1] === '{') {
                    const grp = readBracedGroup(s, i + 1);
                    if (grp) {
                        html += `<sub>${formatLatexInnerToHtml(grp.content)}</sub>`;
                        i = grp.endIdx;
                        continue;
                    }
                } else if (i + 1 < s.length && /[a-zA-Z0-9]/.test(s[i + 1])) {
                    html += `<sub>${escapeHtml(s[i + 1])}</sub>`;
                    i += 2;
                    continue;
                }
            }

            html += escapeHtml(s[i]);
            i++;
        }
        return html;
    }

    function sanitizeSvgHtml(rawSvg) {
        try {
            const parser = new DOMParser();
            const doc = parser.parseFromString(String(rawSvg || ''), 'image/svg+xml');
            const root = doc.documentElement;
            if (!root || root.tagName.toLowerCase() !== 'svg' || doc.querySelector('parsererror')) {
                return '';
            }
            const allowedTags = new Set([
                'svg', 'g', 'path', 'circle', 'ellipse', 'rect', 'line',
                'polyline', 'polygon', 'text', 'tspan', 'defs', 'marker',
                'lineargradient', 'radialgradient', 'stop', 'clippath', 'title'
            ]);
            const walkClean = (el) => {
                const tag = (el.tagName || '').toLowerCase();
                if (!allowedTags.has(tag)) {
                    el.remove();
                    return;
                }
                const attrs = Array.from(el.attributes || []);
                for (const attr of attrs) {
                    const name = attr.name.toLowerCase();
                    const val = String(attr.value || '').trim();
                    if (name.startsWith('on') || /javascript:/i.test(val) || name === 'href' || name === 'xlink:href') {
                        el.removeAttribute(attr.name);
                    }
                }
                Array.from(el.children || []).forEach(walkClean);
            };
            walkClean(root);
            if (!root.getAttribute('viewBox')) {
                const w = parseFloat(root.getAttribute('width') || '420') || 420;
                const h = parseFloat(root.getAttribute('height') || '280') || 280;
                root.setAttribute('viewBox', `0 0 ${w} ${h}`);
            }
            if (!root.getAttribute('style')) {
                root.setAttribute('style', 'max-width:100%;height:auto;background:#0f172a;border-radius:10px;');
            }
            return root.outerHTML;
        } catch (e) {
            return '';
        }
    }

    // Safe mathematical expression evaluator for declarative ```graph``` JSON plots (no eval / no Function)
    function evaluateSafeMathExpr(exprStr, xVal) {
        const cleaned = String(exprStr || '')
            .replace(/\s+/g, '')
            .replace(/π|pi/gi, String(Math.PI));
        if (!cleaned) return NaN;

        const tokens = [];
        let i = 0;
        while (i < cleaned.length) {
            const ch = cleaned[i];
            if (/[0-9.]/.test(ch)) {
                let num = ch;
                i++;
                while (i < cleaned.length && /[0-9.]/.test(cleaned[i])) {
                    num += cleaned[i++];
                }
                tokens.push({ type: 'num', val: parseFloat(num) });
                continue;
            }
            if (/[a-zA-Z]/.test(ch)) {
                let id = ch;
                i++;
                while (i < cleaned.length && /[a-zA-Z]/.test(cleaned[i])) {
                    id += cleaned[i++];
                }
                if (id.toLowerCase() === 'x') tokens.push({ type: 'num', val: xVal });
                else if (id.toLowerCase() === 'e') tokens.push({ type: 'num', val: Math.E });
                else tokens.push({ type: 'fn', val: id.toLowerCase() });
                continue;
            }
            if ('+-*/^()'.includes(ch)) {
                // Handle implicit multiplication e.g. 2x or 2(x+1) or )(
                const prev = tokens[tokens.length - 1];
                if (prev && (prev.type === 'num' || prev.val === ')') && ch === '(') {
                    tokens.push({ type: 'op', val: '*' });
                }
                tokens.push({ type: 'op', val: ch });
                i++;
                continue;
            }
            return NaN;
        }
        // Insert implicit * between number and variable/fn if any were adjacent e.g. 2sin(x) or 2x
        const normalized = [];
        for (let t = 0; t < tokens.length; t++) {
            const cur = tokens[t];
            const prev = normalized[normalized.length - 1];
            if (prev && (prev.type === 'num' || prev.val === ')') && (cur.type === 'num' || cur.type === 'fn')) {
                normalized.push({ type: 'op', val: '*' });
            }
            normalized.push(cur);
        }

        let pos = 0;
        const peek = () => normalized[pos];
        const next = () => normalized[pos++];

        function parseExpr() {
            let left = parseTerm();
            while (peek() && peek().type === 'op' && (peek().val === '+' || peek().val === '-')) {
                const op = next().val;
                const right = parseTerm();
                left = op === '+' ? left + right : left - right;
            }
            return left;
        }
        function parseTerm() {
            let left = parsePower();
            while (peek() && peek().type === 'op' && (peek().val === '*' || peek().val === '/')) {
                const op = next().val;
                const right = parsePower();
                left = op === '*' ? left * right : (right === 0 ? NaN : left / right);
            }
            return left;
        }
        function parsePower() {
            let base = parseUnary();
            if (peek() && peek().type === 'op' && peek().val === '^') {
                next();
                const exp = parsePower();
                return Math.pow(base, exp);
            }
            return base;
        }
        function parseUnary() {
            if (peek() && peek().type === 'op' && peek().val === '-') {
                next();
                return -parseUnary();
            }
            if (peek() && peek().type === 'op' && peek().val === '+') {
                next();
                return parseUnary();
            }
            return parsePrimary();
        }
        function parsePrimary() {
            const tok = peek();
            if (!tok) return NaN;
            if (tok.type === 'num') {
                next();
                return tok.val;
            }
            if (tok.type === 'fn') {
                next();
                if (peek() && peek().val === '(') {
                    next();
                    const arg = parseExpr();
                    if (peek() && peek().val === ')') next();
                    if (tok.val === 'sin') return Math.sin(arg);
                    if (tok.val === 'cos') return Math.cos(arg);
                    if (tok.val === 'tan') return Math.tan(arg);
                    if (tok.val === 'sqrt') return Math.sqrt(arg);
                    if (tok.val === 'abs') return Math.abs(arg);
                    if (tok.val === 'ln' || tok.val === 'log') return Math.log(arg);
                    if (tok.val === 'exp') return Math.exp(arg);
                }
                return NaN;
            }
            if (tok.type === 'op' && tok.val === '(') {
                next();
                const v = parseExpr();
                if (peek() && peek().val === ')') next();
                return v;
            }
            return NaN;
        }
        try {
            return parseExpr();
        } catch (e) {
            return NaN;
        }
    }

    function buildDeclarativeGraphSvg(rawJson) {
        let cfg = null;
        try {
            cfg = JSON.parse(String(rawJson || '').trim());
        } catch (e) {
            return '';
        }
        if (!cfg || typeof cfg !== 'object') return '';

        const xRange = Array.isArray(cfg.xRange) && cfg.xRange.length === 2 ? cfg.xRange.map(Number) : [-5, 5];
        const yRange = Array.isArray(cfg.yRange) && cfg.yRange.length === 2 ? cfg.yRange.map(Number) : [-5, 5];
        const xMin = Number.isFinite(xRange[0]) ? xRange[0] : -5;
        const xMax = Number.isFinite(xRange[1]) && xRange[1] > xMin ? xRange[1] : xMin + 10;
        const yMin = Number.isFinite(yRange[0]) ? yRange[0] : -5;
        const yMax = Number.isFinite(yRange[1]) && yRange[1] > yMin ? yRange[1] : yMin + 10;

        const W = 460;
        const H = 310;
        const pad = 34;
        const toPxX = (x) => pad + ((x - xMin) / (xMax - xMin)) * (W - pad * 2);
        const toPxY = (y) => (H - pad) - ((y - yMin) / (yMax - yMin)) * (H - pad * 2);

        const parts = [];
        parts.push(`<rect x="0" y="0" width="${W}" height="${H}" rx="12" fill="#0f172a"/>`);

        // Gridlines & ticks
        const xSpan = xMax - xMin;
        const ySpan = yMax - yMin;
        const xStep = xSpan <= 12 ? 1 : (xSpan <= 30 ? 2 : Math.ceil(xSpan / 10));
        const yStep = ySpan <= 12 ? 1 : (ySpan <= 30 ? 2 : Math.ceil(ySpan / 10));

        const zeroY = toPxY(Math.max(yMin, Math.min(yMax, 0)));
        const zeroX = toPxX(Math.max(xMin, Math.min(xMax, 0)));

        for (let gx = Math.ceil(xMin); gx <= Math.floor(xMax); gx += xStep) {
            const px = toPxX(gx);
            parts.push(`<line x1="${px.toFixed(1)}" y1="${pad}" x2="${px.toFixed(1)}" y2="${H - pad}" stroke="#1e293b" stroke-width="1"/>`);
            if (gx !== 0) {
                parts.push(`<text x="${px.toFixed(1)}" y="${Math.min(H - 12, zeroY + 14).toFixed(1)}" fill="#94a3b8" font-size="10" text-anchor="middle">${gx}</text>`);
            }
        }
        for (let gy = Math.ceil(yMin); gy <= Math.floor(yMax); gy += yStep) {
            const py = toPxY(gy);
            parts.push(`<line x1="${pad}" y1="${py.toFixed(1)}" x2="${W - pad}" y2="${py.toFixed(1)}" stroke="#1e293b" stroke-width="1"/>`);
            if (gy !== 0) {
                parts.push(`<text x="${Math.max(18, zeroX - 8).toFixed(1)}" y="${(py + 3).toFixed(1)}" fill="#94a3b8" font-size="10" text-anchor="end">${gy}</text>`);
            }
        }

        // Axes
        parts.push(`<line x1="${pad}" y1="${zeroY.toFixed(1)}" x2="${W - pad}" y2="${zeroY.toFixed(1)}" stroke="#64748b" stroke-width="1.8"/>`);
        parts.push(`<line x1="${zeroX.toFixed(1)}" y1="${pad}" x2="${zeroX.toFixed(1)}" y2="${H - pad}" stroke="#64748b" stroke-width="1.8"/>`);
        parts.push(`<text x="${W - pad + 10}" y="${zeroY + 4}" fill="#cbd5e1" font-size="11" font-weight="700">x</text>`);
        parts.push(`<text x="${zeroX + 8}" y="${pad - 8}" fill="#cbd5e1" font-size="11" font-weight="700">y</text>`);

        const palette = ['#38bdf8', '#34d399', '#f472b6', '#facc15', '#a78bfa'];

        // Functions
        const funcs = Array.isArray(cfg.functions) ? cfg.functions : (cfg.expr ? [{ expr: cfg.expr, label: cfg.label }] : []);
        funcs.forEach((fnItem, idx) => {
            const expr = typeof fnItem === 'string' ? fnItem : (fnItem?.expr || '');
            const color = (fnItem && fnItem.color) || palette[idx % palette.length];
            const samples = 140;
            let d = '';
            let drawing = false;
            for (let s = 0; s <= samples; s++) {
                const x = xMin + (s / samples) * (xMax - xMin);
                const y = evaluateSafeMathExpr(expr, x);
                if (!Number.isFinite(y) || y < yMin - (yMax - yMin) * 0.5 || y > yMax + (yMax - yMin) * 0.5) {
                    drawing = false;
                    continue;
                }
                const px = toPxX(x);
                const py = toPxY(y);
                d += `${drawing ? 'L' : 'M'}${px.toFixed(1)},${py.toFixed(1)} `;
                drawing = true;
            }
            if (d) {
                parts.push(`<path d="${d}" fill="none" stroke="${escapeHtml(color)}" stroke-width="2.6" stroke-linecap="round"/>`);
            }
        });

        // Vectors
        const vectors = Array.isArray(cfg.vectors) ? cfg.vectors : [];
        if (vectors.length > 0) {
            parts.push('<defs>');
            vectors.forEach((v, idx) => {
                const color = v.color || palette[(idx + 1) % palette.length];
                parts.push(`<marker id="vec-arrow-${idx}" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3 z" fill="${escapeHtml(color)}"/></marker>`);
            });
            parts.push('</defs>');
            vectors.forEach((v, idx) => {
                const from = Array.isArray(v.from) ? v.from : [0, 0];
                const to = Array.isArray(v.to) ? v.to : [1, 1];
                const color = v.color || palette[(idx + 1) % palette.length];
                const x1 = toPxX(Number(from[0]) || 0);
                const y1 = toPxY(Number(from[1]) || 0);
                const x2 = toPxX(Number(to[0]) || 0);
                const y2 = toPxY(Number(to[1]) || 0);
                parts.push(`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${escapeHtml(color)}" stroke-width="2.6" marker-end="url(#vec-arrow-${idx})"/>`);
                if (v.label) {
                    parts.push(`<text x="${((x1 + x2) / 2 + 8).toFixed(1)}" y="${((y1 + y2) / 2 - 6).toFixed(1)}" fill="${escapeHtml(color)}" font-size="11" font-weight="800">${escapeHtml(v.label)}</text>`);
                }
            });
        }

        // Points
        const pts = Array.isArray(cfg.points) ? cfg.points : [];
        pts.forEach((pt, idx) => {
            const px = toPxX(Number(pt.x) || 0);
            const py = toPxY(Number(pt.y) || 0);
            const color = pt.color || '#facc15';
            parts.push(`<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="4.8" fill="${escapeHtml(color)}" stroke="#0f172a" stroke-width="1.5"/>`);
            if (pt.label) {
                parts.push(`<text x="${(px + 7).toFixed(1)}" y="${(py - 7).toFixed(1)}" fill="${escapeHtml(color)}" font-size="11" font-weight="700">${escapeHtml(pt.label)}</text>`);
            }
        });

        const caption = cfg.title ? `<div class="ai-svg-caption">📐 ${escapeHtml(cfg.title)}</div>` : '';
        return `<div class="ai-svg-wrap"><svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">${parts.join('')}</svg>${caption}</div>`;
    }

    function formatInlineRichText(raw) {
        // Tokenize math spans & inline code before escaping/formatting markdown
        const tokens = [];
        const stash = (html) => {
            const idx = tokens.length;
            tokens.push(html);
            return `\u0000T${idx}\u0000`;
        };

        let s = String(raw || '');
        // Fix stray unclosed trailing $$ or $ around LaTeX formulas so equations render cleanly
        s = s.replace(/\\\[([\s\S]*?)\\\]/g, (_, expr) => stash(`<div class="ai-math-block">${formatLatexInnerToHtml(expr)}</div>`));
        s = s.replace(/\$\$([\s\S]*?)\$\$/g, (_, expr) => stash(`<div class="ai-math-block">${formatLatexInnerToHtml(expr)}</div>`));
        s = s.replace(/\\\(([\s\S]*?)\\\)/g, (_, expr) => stash(`<span class="ai-math-inline">${formatLatexInnerToHtml(expr)}</span>`));
        s = s.replace(/\$([^$\n]{1,280}?)\$/g, (_, expr) => stash(`<span class="ai-math-inline">${formatLatexInnerToHtml(expr)}</span>`));
        // Fallback: lines ending in stray $$ (like "y = x^2 - 4x + 3$$") or lone $\frac{...}
        s = s.replace(/(^|\s)([a-zA-Z0-9_()+\-*/^=.\s\\{}]{3,140})\$\$/gm, (_, pre, expr) => `${pre}${stash(`<div class="ai-math-block">${formatLatexInnerToHtml(expr)}</div>`)}`);
        s = s.replace(/\$(\\(?:frac|dfrac|tfrac|sqrt|vec|overrightarrow)\b[^\s,;،.!?$]*)/g, (_, expr) => stash(`<span class="ai-math-inline">${formatLatexInnerToHtml(expr)}</span>`));
        s = s.replace(/(\\(?:frac|dfrac|tfrac)\{[^{}]*\}\{[^{}]*\}|\\(?:sqrt|vec|overrightarrow)\{[^{}]*\})/g, (_, expr) => stash(`<span class="ai-math-inline">${formatLatexInnerToHtml(expr)}</span>`));

        // Inline code
        s = s.replace(/`([^`\n]+)`/g, (_, code) => stash(`<code class="ai-inline-code">${escapeHtml(code)}</code>`));

        let escaped = escapeHtml(s);
        // Clean stray leftover lone $ symbols used right next to variables if unpaired
        escaped = escaped.replace(/\$([a-zA-Z0-9])\$/g, '$1');
        // Bold & Italic
        escaped = escaped.replace(/\*\*([^*\n]+?)\*\*/g, '<strong>$1</strong>');
        escaped = escaped.replace(/(^|[\s(>])\*([^*\n]+?)\*(?=[\s).,!?:؛،<]|$)/g, '$1<em>$2</em>');
        escaped = escaped.replace(/\u0000T(\d+)\u0000/g, (_, idx) => tokens[Number(idx)] || '');
        return escaped;
    }

    function formatMultilineRichText(raw) {
        return String(raw || '')
            .replace(/\r\n/g, '\n')
            .split('\n')
            .map(line => formatInlineRichText(line))
            .join('<br>');
    }

    function restoreLatexControlChars(val) {
        if (typeof val !== 'string') return val;
        return val
            .replace(/\u000c(?=rac\b)/g, '\\f')
            .replace(/\t(?=imes\b|heta\b|ext\b|au\b|an\b|frac\b)/g, '\\t')
            .replace(/\r(?=ightarrow\b|ho\b)/g, '\\r')
            .replace(/\u0008(?=eta\b|ar\b|inom\b)/g, '\\b');
    }

    function sanitizeQuestionItemFields(q) {
        if (!q || typeof q !== 'object') return q;
        const copy = { ...q };
        ['question', 'front', 'prompt', 'answer', 'back', 'explanation', 'type'].forEach((k) => {
            if (typeof copy[k] === 'string') {
                copy[k] = restoreLatexControlChars(copy[k]);
            }
        });
        if (Array.isArray(copy.options)) {
            copy.options = copy.options.map((o) => restoreLatexControlChars(String(o ?? '')));
        }
        return copy;
    }

    function repairJsonStringForQuestions(rawStr) {
        let s = String(rawStr || '')
            .replace(/^\s*(?:```[a-zA-Z0-9_-]*\s*)?/i, '')
            .replace(/```\s*$/, '')
            .trim();
        // Escape invalid backslash sequences and raw control chars inside JSON strings
        let out = '';
        let inStr = false;
        let esc = false;
        for (let i = 0; i < s.length; i++) {
            const ch = s[i];
            if (!inStr) {
                if (ch === '"') inStr = true;
                out += ch;
                continue;
            }
            if (esc) {
                const nextTwo = s.slice(i, i + 6);
                if (ch === 'f' && /^frac/i.test(s.slice(i - 0, i + 4))) {
                    out += '\\f';
                } else if (ch === 't' && /^(?:times|theta|text|tau|tan|tfrac)/i.test(nextTwo)) {
                    out += '\\t';
                } else if (ch === 'r' && /^(?:rightarrow|rho)/i.test(nextTwo)) {
                    out += '\\r';
                } else if (ch === 'b' && /^(?:beta|bar|binom)/i.test(nextTwo)) {
                    out += '\\b';
                } else if ('"\\/bfnrtu'.includes(ch)) {
                    out += ch;
                } else {
                    out += '\\' + ch;
                }
                esc = false;
                continue;
            }
            if (ch === '\\') {
                out += ch;
                esc = true;
            } else if (ch === '"') {
                inStr = false;
                out += ch;
            } else if (ch === '\n') {
                out += '\\n';
            } else if (ch === '\r') {
                out += '\\r';
            } else if (ch === '\t') {
                out += '\\t';
            } else {
                out += ch;
            }
        }
        // Remove trailing commas before } or ] outside strings
        return out.replace(/,\s*([}\]])/g, '$1');
    }

    function extractJsonQuestionObjects(rawStr) {
        const s = String(rawStr || '');
        const items = [];
        let depth = 0;
        let start = -1;
        let inStr = false;
        let esc = false;
        for (let i = 0; i < s.length; i++) {
            const ch = s[i];
            if (inStr) {
                if (esc) {
                    esc = false;
                } else if (ch === '\\') {
                    esc = true;
                } else if (ch === '"') {
                    inStr = false;
                }
                continue;
            }
            if (ch === '"') {
                inStr = true;
            } else if (ch === '{') {
                if (depth === 0) start = i;
                depth++;
            } else if (ch === '}') {
                if (depth > 0) {
                    depth--;
                    if (depth === 0 && start !== -1) {
                        const objStr = s.slice(start, i + 1);
                        start = -1;
                        try {
                            const obj = JSON.parse(objStr);
                            if (obj && typeof obj === 'object' && (obj.question || obj.front || obj.prompt || Array.isArray(obj.options))) {
                                items.push(obj);
                            }
                        } catch (e) {
                            try {
                                const obj = JSON.parse(repairJsonStringForQuestions(objStr));
                                if (obj && typeof obj === 'object' && (obj.question || obj.front || obj.prompt || Array.isArray(obj.options))) {
                                    items.push(obj);
                                }
                            } catch (e2) {}
                        }
                    }
                }
            }
        }
        return items;
    }

    function parseQuestionsJsonSafe(rawJson) {
        const clean = String(rawJson || '').trim();
        if (!clean) return null;
        const candidates = [clean, repairJsonStringForQuestions(clean)];
        const arrStart = clean.indexOf('[');
        const arrEnd = clean.lastIndexOf(']');
        if (arrStart !== -1 && arrEnd > arrStart) {
            const sub = clean.slice(arrStart, arrEnd + 1);
            candidates.push(sub, repairJsonStringForQuestions(sub));
        }
        for (const cand of candidates) {
            try {
                const parsed = JSON.parse(cand);
                const list = Array.isArray(parsed)
                    ? parsed
                    : (Array.isArray(parsed?.questions) ? parsed.questions : (Array.isArray(parsed?.items) ? parsed.items : null));
                if (Array.isArray(list) && list.length > 0) {
                    return list.map(sanitizeQuestionItemFields);
                }
            } catch (e) {}
        }
        const extracted = extractJsonQuestionObjects(clean);
        if (extracted.length > 0) {
            return extracted.map(sanitizeQuestionItemFields);
        }
        return null;
    }

    function renderInteractiveQuestionsPack(rawJson, msgIndex, packIdx) {
        const items = parseQuestionsJsonSafe(rawJson);
        if (!Array.isArray(items) || items.length === 0) return '';

        const msgObj = askAiHistory[msgIndex] || {};
        if (!msgObj.qState) msgObj.qState = {};

        const normalizeType = (t) => {
            const v = String(t || '').toLowerCase().trim();
            if (v === 'flashcard' || v === 'card') return 'flashcard';
            if (v === 'true_false' || v === 'tf' || v === 'boolean' || v === 'truefalse') return 'true_false';
            if (v === 'fill_blank' || v === 'fill' || v === 'blank' || v === 'fill_in_blank') return 'fill_blank';
            if (v === 'short' || v === 'open' || v === 'essay') return 'short';
            return 'mcq';
        };

        const typeMeta = {
            flashcard: { icon: 'fa-clone', label: askUi('fcBadge'), color: '#38bdf8' },
            mcq: { icon: 'fa-list-ul', label: askUi('mcqBadge'), color: '#818cf8' },
            true_false: { icon: 'fa-check-double', label: askUi('tfBadge'), color: '#34d399' },
            fill_blank: { icon: 'fa-pen', label: askUi('fillBadge'), color: '#fbbf24' },
            short: { icon: 'fa-comment-dots', label: askUi('shortBadge'), color: '#f472b6' }
        };

        const allRevealed = items.every((_, idx) => {
            const st = msgObj.qState[`${packIdx}_${idx}`];
            return st && st.revealed;
        });

        const cardsHtml = items.map((q, qIdx) => {
            const key = `${packIdx}_${qIdx}`;
            const st = msgObj.qState[key] || {};
            const type = normalizeType(q.type);
            const meta = typeMeta[type] || typeMeta.mcq;
            const promptText = q.question || q.front || q.prompt || '';
            const explanationHtml = q.explanation
                ? `<div style="margin-top:6px; font-size:0.83rem; color:var(--secondary-text);"><strong>💡 ${escapeHtml(askUi('explanationLabel'))}</strong> ${formatMultilineRichText(q.explanation)}</div>`
                : '';

            let bodyHtml = '';
            if (type === 'mcq' && Array.isArray(q.options) && q.options.length > 0) {
                const corrIdx = typeof q.correctIndex === 'number' ? q.correctIndex : (Number.isInteger(Number(q.correctIndex)) ? Number(q.correctIndex) : 0);
                const answered = st.selectedIdx !== undefined && st.selectedIdx !== null;
                const cleanOptDisplay = (txt) => String(txt || '').trim().replace(/\s+([.!?؟،])$/u, '$1');
                const optsHtml = q.options.map((opt, oIdx) => {
                    let cls = 'ai-q-opt';
                    if (answered || st.revealed) {
                        if (oIdx === corrIdx) cls += ' correct';
                        else if (answered && oIdx === st.selectedIdx) cls += ' wrong';
                    }
                    const letter = ['A', 'B', 'C', 'D', 'E'][oIdx] || String(oIdx + 1);
                    return `<button type="button" class="${cls}" data-q-action="mcq" data-msg="${msgIndex}" data-pack="${packIdx}" data-q="${qIdx}" data-opt="${oIdx}"><span class="ai-q-opt-letter" dir="ltr">${letter}.</span><span class="ai-q-opt-text" dir="auto">${formatInlineRichText(cleanOptDisplay(opt))}</span></button>`;
                }).join('');

                const answerBox = (answered || st.revealed)
                    ? `<div class="ai-q-answer-box"><strong>${answered && st.selectedIdx === corrIdx ? escapeHtml(askUi('correctTag')) : escapeHtml(askUi('wrongTag'))}</strong> ${formatInlineRichText(cleanOptDisplay(q.options[corrIdx] || q.answer || ''))}${explanationHtml}</div>`
                    : `<button type="button" class="ai-q-reveal-btn" data-q-action="toggle" data-msg="${msgIndex}" data-pack="${packIdx}" data-q="${qIdx}"><i class="fas fa-eye"></i> ${escapeHtml(askUi('showAnswer'))}</button>`;
                bodyHtml = `<div class="ai-q-opts">${optsHtml}</div>${answerBox}`;
            } else if (type === 'true_false') {
                const corrBool = typeof q.correctBool === 'boolean'
                    ? q.correctBool
                    : (/^(true|1|yes|راست|ڕاست|راستە|ڕاستە|صح)$/i.test(String(q.answer || '').trim()));
                const answered = typeof st.chosenBool === 'boolean';
                const trueCls = `ai-q-tf-btn${(answered || st.revealed) ? (corrBool ? ' correct' : (st.chosenBool === true ? ' wrong' : '')) : ''}`;
                const falseCls = `ai-q-tf-btn${(answered || st.revealed) ? (!corrBool ? ' correct' : (st.chosenBool === false ? ' wrong' : '')) : ''}`;
                const tfAnswerText = corrBool ? askUi('trueLabel') : askUi('falseLabel');
                const answerBox = (answered || st.revealed)
                    ? `<div class="ai-q-answer-box"><strong>${answered && st.chosenBool === corrBool ? escapeHtml(askUi('correctTag')) : escapeHtml(askUi('wrongTag'))}</strong> ${escapeHtml(tfAnswerText)}${explanationHtml}</div>`
                    : `<button type="button" class="ai-q-reveal-btn" data-q-action="toggle" data-msg="${msgIndex}" data-pack="${packIdx}" data-q="${qIdx}"><i class="fas fa-eye"></i> ${escapeHtml(askUi('showAnswer'))}</button>`;
                bodyHtml = `
                    <div class="ai-q-tf-row">
                        <button type="button" class="${trueCls}" data-q-action="tf" data-val="true" data-msg="${msgIndex}" data-pack="${packIdx}" data-q="${qIdx}">${escapeHtml(askUi('trueLabel'))}</button>
                        <button type="button" class="${falseCls}" data-q-action="tf" data-val="false" data-msg="${msgIndex}" data-pack="${packIdx}" data-q="${qIdx}">${escapeHtml(askUi('falseLabel'))}</button>
                    </div>
                    ${answerBox}
                `;
            } else if (type === 'fill_blank') {
                const ansText = q.answer || q.back || '';
                const userGuess = st.fillText || '';
                const answerBox = st.revealed
                    ? `<div class="ai-q-answer-box"><strong>${escapeHtml(askUi('answerLabel'))}</strong> ${formatMultilineRichText(ansText)}${explanationHtml}</div>`
                    : '';
                bodyHtml = `
                    <div class="ai-q-fill-row">
                        <input type="text" class="ai-q-fill-input" value="${escapeHtml(userGuess)}" placeholder="${escapeHtml(askUi('fillPh'))}" data-q-fill-input="1" data-msg="${msgIndex}" data-pack="${packIdx}" data-q="${qIdx}" />
                        <button type="button" class="ai-q-reveal-btn" data-q-action="toggle" data-msg="${msgIndex}" data-pack="${packIdx}" data-q="${qIdx}">
                            <i class="fas ${st.revealed ? 'fa-eye-slash' : 'fa-eye'}"></i> ${escapeHtml(st.revealed ? askUi('hideAnswer') : askUi('checkAns'))}
                        </button>
                    </div>
                    ${answerBox}
                `;
            } else {
                // flashcard or short open question
                const ansText = q.back || q.answer || '';
                const btnLabel = type === 'flashcard' ? askUi('flipCard') : (st.revealed ? askUi('hideAnswer') : askUi('showAnswer'));
                const answerBox = st.revealed
                    ? `<div class="ai-q-answer-box"><strong>${escapeHtml(askUi('answerLabel'))}</strong> ${formatMultilineRichText(ansText)}${explanationHtml}</div>`
                    : '';
                bodyHtml = `
                    <button type="button" class="ai-q-reveal-btn" data-q-action="toggle" data-msg="${msgIndex}" data-pack="${packIdx}" data-q="${qIdx}">
                        <i class="fas ${st.revealed ? 'fa-eye-slash' : (type === 'flashcard' ? 'fa-sync-alt' : 'fa-eye')}"></i> ${escapeHtml(btnLabel)}
                    </button>
                    ${answerBox}
                `;
            }

            return `
                <div class="ai-q-card">
                    <div class="ai-q-card-top">
                        <span class="ai-q-badge" style="color:${meta.color};"><i class="fas ${meta.icon}"></i> ${escapeHtml(meta.label)} #${qIdx + 1}</span>
                    </div>
                    <div class="ai-q-prompt" dir="auto">${formatMultilineRichText(promptText)}</div>
                    ${bodyHtml}
                </div>
            `;
        }).join('');

        return `
            <div class="ai-q-pack">
                <div class="ai-q-pack-header">
                    <span class="ai-q-pack-title"><i class="fas fa-layer-group"></i> ${escapeHtml(askUi('interactiveTitle'))} (${items.length})</span>
                    <button type="button" class="ai-q-reveal-btn" data-q-action="toggle-all" data-msg="${msgIndex}" data-pack="${packIdx}" data-count="${items.length}">
                        <i class="fas ${allRevealed ? 'fa-eye-slash' : 'fa-eye'}"></i> ${escapeHtml(allRevealed ? askUi('hideAll') : askUi('showAll'))}
                    </button>
                </div>
                ${cardsHtml}
            </div>
        `;
    }

    function renderAiRichContent(rawText, msgIndex) {
        const blocks = [];
        let packCounter = 0;
        const stashBlock = (html) => {
            const idx = blocks.length;
            blocks.push(html);
            return `\n\n\u0001B${idx}\u0001\n\n`;
        };

        let text = String(rawText || '').replace(/\r\n/g, '\n');

        // 1. Extract ```questions ... ``` interactive cards (also handle unclosed trailing block)
        text = text.replace(/```questions(?:\s*\n|\s+)([\s\S]*?)```/gi, (_, jsonBody) => {
            const rendered = renderInteractiveQuestionsPack(jsonBody, msgIndex, packCounter++);
            return rendered ? stashBlock(rendered) : stashBlock(`<pre class="ai-code-block">${escapeHtml(jsonBody)}</pre>`);
        });
        text = text.replace(/```questions\s*\n([\s\S]+)$/i, (full, jsonBody) => {
            const rendered = renderInteractiveQuestionsPack(jsonBody, msgIndex, packCounter++);
            return rendered ? stashBlock(rendered) : full;
        });

        // 2. Extract ```graph ... ``` declarative coordinate/vector plots
        text = text.replace(/```graph(?:\s*\n|\s+)([\s\S]*?)```/gi, (_, jsonBody) => {
            const svgHtml = buildDeclarativeGraphSvg(jsonBody);
            return svgHtml ? stashBlock(svgHtml) : stashBlock(`<pre class="ai-code-block">${escapeHtml(jsonBody)}</pre>`);
        });

        // 3. Extract ```svg ... ``` or raw inline <svg>...</svg>
        text = text.replace(/```(?:svg|xml)\s*\n([\s\S]*?<svg[\s\S]*?<\/svg>[\s\S]*?)```/gi, (_, svgBody) => {
            const cleanSvg = sanitizeSvgHtml(svgBody);
            return cleanSvg ? stashBlock(`<div class="ai-svg-wrap">${cleanSvg}</div>`) : '';
        });
        text = text.replace(/<svg\b[\s\S]*?<\/svg>/gi, (svgBody) => {
            const cleanSvg = sanitizeSvgHtml(svgBody);
            return cleanSvg ? stashBlock(`<div class="ai-svg-wrap">${cleanSvg}</div>`) : '';
        });

        // 4. Extract $$...$$ multi-line display equations
        text = text.replace(/\$\$([\s\S]*?)\$\$/g, (_, expr) => {
            return stashBlock(`<div class="ai-math-block">${formatLatexInnerToHtml(expr)}</div>`);
        });

        // 5. Extract remaining generic fenced code blocks (converting any embedded question JSON regardless of fence tag)
        text = text.replace(/```([a-zA-Z0-9_-]*)\s*\n?([\s\S]*?)```/g, (full, lang, codeBody) => {
            const langLower = String(lang || '').toLowerCase();
            const trimmed = String(codeBody || '').trim();
            if (!langLower || langLower === 'json' || langLower === 'javascript' || langLower === 'js' || langLower === 'questions' || langLower === 'quiz') {
                if (/"(?:question|front|options|correctIndex|type)"\s*:/.test(trimmed)) {
                    const renderedQ = renderInteractiveQuestionsPack(trimmed, msgIndex, packCounter++);
                    if (renderedQ) return stashBlock(renderedQ);
                }
                if (trimmed.includes('"functions"') || trimmed.includes('"vectors"')) {
                    const renderedG = buildDeclarativeGraphSvg(trimmed);
                    if (renderedG) return stashBlock(renderedG);
                }
            }
            return stashBlock(`<pre class="ai-code-block">${escapeHtml(codeBody)}</pre>`);
        });

        // 5b. Fallback for unfenced raw JSON question arrays directly in text
        text = text.replace(/(^|\n)\s*(\[\s*\{[\s\S]*?"(?:question|front|options|correctIndex|type)"\s*:[\s\S]*?\}\s*\])(?=\s*(?:\n|$))/g, (full, prefix, rawArr) => {
            const renderedQ = renderInteractiveQuestionsPack(rawArr, msgIndex, packCounter++);
            return renderedQ ? `${prefix}${stashBlock(renderedQ)}` : full;
        });

        // 6. Line-by-line Markdown block rendering (headings, dividers, tables, callouts, lists, paragraphs)
        const lines = text.split('\n');
        const out = [];
        let i = 0;

        while (i < lines.length) {
            const line = lines[i];
            const trimmed = line.trim();
            if (!trimmed) {
                i++;
                continue;
            }

            const blockMatch = trimmed.match(/^\u0001B(\d+)\u0001$/);
            if (blockMatch) {
                out.push(blocks[Number(blockMatch[1])] || '');
                i++;
                continue;
            }

            if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
                out.push('<hr class="ai-divider" />');
                i++;
                continue;
            }

            const hMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
            if (hMatch) {
                const lvl = Math.min(3, hMatch[1].length);
                out.push(`<div class="ai-heading h${lvl}" dir="auto">${formatInlineRichText(hMatch[2])}</div>`);
                i++;
                continue;
            }

            // Markdown table
            if (trimmed.includes('|') && i + 1 < lines.length && /^\s*\|?[:\s-|]+\|\s*$/.test(lines[i + 1])) {
                const parseCells = (row) => row.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
                const headers = parseCells(trimmed);
                i += 2;
                const rows = [];
                while (i < lines.length && lines[i].trim().includes('|')) {
                    rows.push(parseCells(lines[i]));
                    i++;
                }
                const ths = headers.map(h => `<th>${formatInlineRichText(h)}</th>`).join('');
                const trs = rows.map(r => `<tr>${headers.map((_, ci) => `<td>${formatInlineRichText(r[ci] || '')}</td>`).join('')}</tr>`).join('');
                out.push(`<div class="ai-table-wrap"><table class="ai-table"><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table></div>`);
                continue;
            }

            // Blockquote / Callout
            if (/^>\s*/.test(trimmed)) {
                const qLines = [];
                while (i < lines.length && /^>\s*/.test(lines[i].trim())) {
                    qLines.push(lines[i].trim().replace(/^>\s*/, ''));
                    i++;
                }
                out.push(`<div class="ai-callout" dir="auto">${qLines.map(formatInlineRichText).join('<br>')}</div>`);
                continue;
            }

            // Unordered list (* or -)
            if (/^[-*•]\s+/.test(trimmed)) {
                const items = [];
                while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
                    items.push(`<li>${formatInlineRichText(lines[i].trim().replace(/^[-*•]\s+/, ''))}</li>`);
                    i++;
                }
                out.push(`<ul class="ai-list" dir="auto">${items.join('')}</ul>`);
                continue;
            }

            // Ordered list (1. 2. ...)
            if (/^\d+[.)]\s+/.test(trimmed)) {
                const items = [];
                while (i < lines.length && /^\d+[.)]\s+/.test(lines[i].trim())) {
                    items.push(`<li>${formatInlineRichText(lines[i].trim().replace(/^\d+[.)]\s+/, ''))}</li>`);
                    i++;
                }
                out.push(`<ol class="ai-list" dir="auto">${items.join('')}</ol>`);
                continue;
            }

            // Standard paragraph (collect contiguous plain lines)
            const pLines = [];
            while (i < lines.length) {
                const cur = lines[i].trim();
                if (!cur || /^\u0001B\d+\u0001$/.test(cur) || /^(#{1,4}\s+|[-*•]\s+|\d+[.)]\s+|>\s*|(-{3,}|\*{3,})$)/.test(cur)) {
                    break;
                }
                pLines.push(formatInlineRichText(cur));
                i++;
            }
            if (pLines.length > 0) {
                out.push(`<p class="ai-p" dir="auto">${pLines.join('<br>')}</p>`);
            }
        }

        let finalHtml = out.join('');
        finalHtml = finalHtml.replace(/\u0001B(\d+)\u0001/g, (_, idx) => blocks[Number(idx)] || '');
        return `<div class="ai-rich-body">${finalHtml}</div>`;
    }

    function bindInteractiveQuestionEvents() {
        if (!askAiMessagesEl) return;
        askAiMessagesEl.querySelectorAll('[data-q-action]').forEach(btn => {
            btn.addEventListener('click', () => {
                const action = btn.getAttribute('data-q-action');
                const msgIdx = Number(btn.getAttribute('data-msg'));
                const packIdx = Number(btn.getAttribute('data-pack'));
                const qIdx = Number(btn.getAttribute('data-q'));
                const msgObj = askAiHistory[msgIdx];
                if (!msgObj) return;
                if (!msgObj.qState) msgObj.qState = {};

                if (action === 'toggle-all') {
                    const count = Number(btn.getAttribute('data-count') || 0);
                    let allOpen = true;
                    for (let k = 0; k < count; k++) {
                        if (!(msgObj.qState[`${packIdx}_${k}`]?.revealed)) {
                            allOpen = false;
                            break;
                        }
                    }
                    for (let k = 0; k < count; k++) {
                        const key = `${packIdx}_${k}`;
                        msgObj.qState[key] = { ...(msgObj.qState[key] || {}), revealed: !allOpen };
                    }
                } else {
                    const key = `${packIdx}_${qIdx}`;
                    const cur = msgObj.qState[key] || {};
                    if (action === 'mcq') {
                        const optIdx = Number(btn.getAttribute('data-opt'));
                        msgObj.qState[key] = { ...cur, selectedIdx: optIdx, revealed: true };
                    } else if (action === 'tf') {
                        const val = btn.getAttribute('data-val') === 'true';
                        msgObj.qState[key] = { ...cur, chosenBool: val, revealed: true };
                    } else if (action === 'toggle') {
                        msgObj.qState[key] = { ...cur, revealed: !cur.revealed };
                    }
                }

                const prevScroll = askAiMessagesEl.scrollTop;
                renderAskAiMessages(true);
                askAiMessagesEl.scrollTop = prevScroll;
            });
        });

        askAiMessagesEl.querySelectorAll('[data-q-fill-input]').forEach(inp => {
            inp.addEventListener('input', () => {
                const msgIdx = Number(inp.getAttribute('data-msg'));
                const packIdx = Number(inp.getAttribute('data-pack'));
                const qIdx = Number(inp.getAttribute('data-q'));
                const msgObj = askAiHistory[msgIdx];
                if (!msgObj) return;
                if (!msgObj.qState) msgObj.qState = {};
                const key = `${packIdx}_${qIdx}`;
                msgObj.qState[key] = { ...(msgObj.qState[key] || {}), fillText: inp.value };
            });
        });
    }

    function getStarterPromptsForSubject(subName) {
        const ctx = getGradeContextLabel();
        if (currentLanguage === 'en') {
            return [
                `Summarize the key concepts of ${subName} for ${ctx} with clear diagrams and formulas.`,
                `Create 5 mixed questions (flashcard, multiple-choice, true/false, fill-in-the-blank) about ${subName} with answers hidden until clicked.`,
                `Explain a practical example or visual graph in ${subName} step-by-step.`
            ];
        }
        if (currentLanguage === 'ar') {
            return [
                `اشرح أهم نقاط مادة ${subName} للصف ${ctx} مع رسوم توضيحية ومعادلات مرتبة.`,
                `أنشئ 5 أسئلة متنوعة (بطاقة، اختيار من متعدد، صح وخطأ، أكمل الفراغ) في ${subName} بحيث تبقى الإجابات مخفية حتى أضغط عليها.`,
                `ارسم مخططاً أو مثالاً عملياً مبسطاً في مادة ${subName} خطوة بخطوة.`
            ];
        }
        if (currentLanguage === 'syr') {
            return [
                `ܦܫܩ ܢܘܩ̈ܙܐ ܪ̈ܝܫܝܐ ܕ${subName} ܠ${ctx} ܒܢܗܝܪܘܬܐ.`,
                `ܥܒܕ ٥ ܫܘܐܠ̈ܐ ܡܫܚܠܦ̈ܐ (ܦܬܩܐ، ܓܘܒܝܐ، ܬܪܝܨܐ/ܛܥܝܐ، ܣܦܝܩܘܬܐ) ܡܢ ${subName} ܕܦܘܢܝ̈ܐ ܢܬܛܫܘܢ ܥܕܡܐ ܠܢܩܫܐ.`,
                `ܗܒ ܛܘܦܣܐ ܘܨܘܪܬܐ ܡܢ ${subName}.`
            ];
        }
        if (currentLanguage === 'ku_so') {
            return [
                `گرنگترین خاڵەکانی ${subName} بۆ ${ctx} بە شێوەیەکی ڕێکوپێک و وێنەیی ڕوون بکەرەوە.`,
                `٥ پرسیاری جۆراوجۆر (فلاش کارت، هەڵبژاردن، ڕاست و هەڵە، بۆشایی) لە ${subName} دروست بکە و وەڵامەکان بشارەوە تا کلیک دەکەم.`,
                `نموونەیەکی کرداری یان گراف و ڤێکتەر لە ${subName} بە ئاسانی شیکار بکە.`
            ];
        }
        return [
            `گرنگترین خالێن ${subName} بۆ ${ctx} ب کورتی و ڕێکوپێکی شەرح بکە.`,
            `٥ پرسیارێن جۆراوجۆر (فلاش کارت، هەلبژارتن، راست و خەلەت، بۆشایی) ژ ${subName} چێبکە و بەرسڤ دیار نەبن هەتا کلیک دکەم.`,
            `نموونەیەکا کرداری یان گراف و فێکتەر ژ ${subName} ب شێوازەکێ سادە و وێنەیی ڕوون بکە.`
        ];
    }

    function renderAskAiMessages(preserveScroll = false) {
        if (!askAiMessagesEl) return;
        const subObj = dataStore.getSubjectById(currentSelectedSubject, getActiveDeptParam(), getActiveStageParam());
        const subName = getLocalizedSubjectObjName(subObj);

        if (askAiHistory.length === 0) {
            const welcomeByLang = {
                en: `Hello! 👋 I am your AI Tutor for <strong>${escapeHtml(subName)}</strong> (${escapeHtml(getGradeContextLabel())}).<br>Ask any question, upload any image or file below, or request interactive flashcards & quizzes with hidden answers!`,
                ar: `مرحباً! 👋 أنا المعلم الذكي لمادة <strong>${escapeHtml(subName)}</strong> (${escapeHtml(getGradeContextLabel())}).<br>اسأل أي سؤال، أو ارفع صورة أو ملفاً بالأسفل، أو اطلب أسئلة تفاعلية متدرجة تبقى إجاباتها مخفية حتى تضغط عليها!`,
                syr: `ܫܠܡܐ! 👋 ܐܢܐ ܡܠܦܢܐ ܕAI ܕ<strong>${escapeHtml(subName)}</strong> (${escapeHtml(getGradeContextLabel())}).<br>ܫܐܠ ܟܠ ܫܘܐܠܐ ܐܘ ܐܣܩ ܦܝܠܐ / ܨܘܪܬܐ ܠܬܚܬ.`,
                ku_so: `سڵاو! 👋 من مامۆستای AI ی بابەتی <strong>${escapeHtml(subName)}</strong> م بۆ <strong>${escapeHtml(getGradeContextLabel())}</strong>.<br>هەر پرسیارێکت هەیە بینووسە، یان وێنە و فایل باربکە و داوای پرسیاری جۆراوجۆر بکە!`
            };
            askAiMessagesEl.innerHTML = `
                <div class="ai-msg assistant">
                    <div class="ai-rich-body">${welcomeByLang[currentLanguage] || `سڵاڤ! 👋 ئەز مامۆستایێ AI یێ بابەتێ <strong>${escapeHtml(subName)}</strong> مە بۆ <strong>${escapeHtml(getGradeContextLabel())}</strong>.<br>هەر پرسیارەک تە هەبیت بنڤیسە، یان هەر فایل و وێنەیەکێ ئەپلۆد بکە و داخوازیا شەرحکرن یان پرسیارێن جۆراوجۆر ژێ بکە!`}</div>
                </div>
            `;
            return;
        }

        askAiMessagesEl.innerHTML = askAiHistory.map((m, idx) => {
            if (m.role === 'user') {
                const metas = Array.isArray(m.attachmentsMeta)
                    ? m.attachmentsMeta
                    : (m.attachmentMeta ? [m.attachmentMeta] : []);
                let attHtml = '';
                if (metas.length > 0) {
                    const cards = metas.map(att => {
                        if (att.previewUrl) {
                            return `<img src="${escapeHtml(att.previewUrl)}" alt="${escapeHtml(att.name || '')}" class="ai-msg-attach-thumb" />`;
                        }
                        return `<div class="ai-msg-attach-preview"><i class="fas fa-paperclip"></i> <span>${escapeHtml(att.name)}</span></div>`;
                    }).join('');
                    attHtml = `<div class="ai-msg-attachments-grid">${cards}</div>`;
                }
                return `<div class="ai-msg user" dir="auto">${escapeHtml(m.text)}${attHtml}</div>`;
            }
            if (m.role === 'error') {
                return `<div class="ai-msg error">${escapeHtml(m.text)}</div>`;
            }
            return `<div class="ai-msg assistant">${renderAiRichContent(m.text, idx)}</div>`;
        }).join('');

        bindInteractiveQuestionEvents();
        if (!preserveScroll) {
            askAiMessagesEl.scrollTop = askAiMessagesEl.scrollHeight;
        }
    }

    function renderAskAiSection() {
        const subObj = dataStore.getSubjectById(currentSelectedSubject, getActiveDeptParam(), getActiveStageParam());
        const subName = getLocalizedSubjectObjName(subObj);
        const { modelLabel } = getActiveAiConfig();
        if (askAiContextLabel) {
            askAiContextLabel.textContent = `${gt('aiTutorPrefix')} (${subName}) • ${gt('modelLabel')}: ${modelLabel}`;
        }
        if (askAiAttachBtn) {
            askAiAttachBtn.title = askUi('attachTitle');
        }
        if (askAiCameraBtn) {
            askAiCameraBtn.title = askUi('cameraTitle');
        }
        if (askAiInput) {
            askAiInput.placeholder = askUi('askPh');
        }
        if (askAiStarterChips) {
            const starters = getStarterPromptsForSubject(subName);
            askAiStarterChips.innerHTML = starters.map(txt => `
                <button type="button" class="ai-chip-btn">${escapeHtml(txt)}</button>
            `).join('');
            askAiStarterChips.querySelectorAll('.ai-chip-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    if (askAiInput) askAiInput.value = btn.textContent;
                    setAskAiToolsOpen(false);
                    sendAskAiQuestion(btn.textContent);
                });
            });
        }
        renderAskAiAttachmentBar();
        renderAskAiMessages();
    }

    function setAskAiToolsOpen(open) {
        if (!askAiToolsDrawer || !askAiToolsToggleBtn) return;
        const nextOpen = Boolean(open);
        askAiToolsDrawer.classList.toggle('open', nextOpen);
        askAiToolsToggleBtn.classList.toggle('active', nextOpen);
        askAiToolsToggleBtn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
        if (askAiToolsChevron) {
            askAiToolsChevron.className = nextOpen ? 'fas fa-chevron-up' : 'fas fa-chevron-down';
        }
    }

    if (askAiToolsToggleBtn && askAiToolsDrawer) {
        askAiToolsToggleBtn.addEventListener('click', () => {
            const isOpen = askAiToolsDrawer.classList.contains('open');
            setAskAiToolsOpen(!isOpen);
        });
    }

    async function sendAskAiQuestion(rawQuestion) {
        const typedQuestion = String(rawQuestion || '').trim();
        const pendingAtts = askAiPendingAttachments.slice();
        if ((!typedQuestion && pendingAtts.length === 0) || isAskAiSending) return;

        const question = typedQuestion || askUi('defaultFilePrompt');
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

        // Build parts for this user turn (all attached files & camera photos)
        const turnParts = [{ text: question }];
        const contextBlocks = [];
        pendingAtts.forEach((att, idx) => {
            if (att.base64Data && att.inlineMime) {
                turnParts.push({
                    inlineData: {
                        mimeType: att.inlineMime,
                        data: att.base64Data
                    }
                });
            }
            if (att.extractedText) {
                const clipped = att.extractedText.slice(0, 45000);
                contextBlocks.push(`\n\n[Attached File #${idx + 1}: "${att.name}" (${att.mimeType})]\n${clipped}`);
            } else {
                contextBlocks.push(`\n[Attached Media #${idx + 1}: ${att.name}, type: ${att.mimeType}]`);
            }
        });
        const apiContextSuffix = contextBlocks.join('').slice(0, 90000);
        if (apiContextSuffix) {
            turnParts[0] = { text: `${question}${apiContextSuffix}` };
        }

        askAiHistory.push({
            role: 'user',
            text: question,
            apiText: `${question}${apiContextSuffix}`,
            attachmentsMeta: pendingAtts.map(att => ({
                name: att.name,
                mimeType: att.mimeType,
                size: att.size,
                previewUrl: att.previewUrl || '',
                kind: att.kind
            }))
        });

        askAiPendingAttachments = [];
        if (askAiFileInput) askAiFileInput.value = '';
        renderAskAiAttachmentBar();
        if (askAiInput) askAiInput.value = '';
        renderAskAiMessages();

        isAskAiSending = true;
        if (askAiSendBtn) {
            askAiSendBtn.disabled = true;
            askAiSendBtn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> ${escapeHtml(gt('waitMsg'))}`;
        }

        askAiHistory.push({ role: 'model', text: '⏳ ...', qState: {} });
        const assistantIdx = askAiHistory.length - 1;
        let lastRenderAt = 0;
        const streamController = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const streamTimeout = streamController ? setTimeout(() => { try { streamController.abort(); } catch (e) {} }, 42000) : null;

        try {
            const systemInstructionText = [
                `You are an expert, visually clear, supportive curriculum tutor teaching "${subName}" for "${getGradeContextLabel()}".`,
                `Reply clearly, accurately, and neatly in ${langName}.`,
                `Use tasteful emojis/icons (like 📌, 📐, 💡, ✅, 🔬) and clean Markdown headings, bullet points, or tables so students understand easily.`,
                `For math/physics/chemistry formulas, wrap inline math cleanly in $...$ and display equations in $$...$$ using standard LaTeX such as \\frac{a}{b}, \\sqrt{x}, \\vec{v}, x^{2}, x_{1}. Never leave unclosed $ signs.`,
                `When a coordinate graph, function plot, or vector diagram helps explain the concept, include EITHER a \`\`\`graph JSON block like {"title":"y = x^2 - 4x + 3","xRange":[-1,5],"yRange":[-2,5],"functions":[{"expr":"x^2 - 4*x + 3","color":"#38bdf8"}],"points":[{"x":2,"y":-1,"label":"Vertex (2,-1)"}],"vectors":[{"from":[0,0],"to":[3,2],"label":"v"}]} OR a clean responsive \`\`\`svg diagram block (viewBox="0 0 460 280", dark #0f172a background, bright readable labels).`,
                `Whenever the student asks for practice questions, flashcards, multiple-choice, true/false, fill-in-the-blank, or mixed questions (including from an uploaded file or image), NEVER reveal answers in plain text; ALWAYS put them inside a valid \`\`\`questions JSON array block (escape any LaTeX backslashes as \\\\ inside JSON strings) using this exact schema:`,
                `[{"type":"flashcard"|"mcq"|"true_false"|"fill_blank"|"short","question":"...","options":["A","B","C","D"],"correctIndex":0,"correctBool":true,"answer":"...","explanation":"..."}].`
            ].join(' ');

            const priorHistory = askAiHistory
                .slice(0, assistantIdx)
                .filter(m => m.role === 'user' || m.role === 'model')
                .slice(-10);

            const conversationContents = priorHistory.map((m, idx) => {
                if (idx === priorHistory.length - 1 && m.role === 'user') {
                    return { role: 'user', parts: turnParts };
                }
                return {
                    role: m.role === 'user' ? 'user' : 'model',
                    parts: [{ text: m.apiText || m.text }]
                };
            });

            const resp = await fetch(`/api/gemini/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`, {
                method: 'POST',
                headers,
                signal: streamController ? streamController.signal : undefined,
                body: JSON.stringify({
                    systemInstruction: { parts: [{ text: systemInstructionText }] },
                    contents: conversationContents,
                    generationConfig: {
                        maxOutputTokens: 4096,
                        thinkingConfig: { thinkingBudget: 0 }
                    }
                })
            });

            if (!resp.ok) {
                const errData = await resp.json().catch(() => ({}));
                const serverErr = (errData && errData.error && errData.error.message) || `HTTP ${resp.status}`;
                throw new Error(serverErr);
            }

            const cType = String(resp.headers.get('content-type') || '').toLowerCase();
            let accumulatedText = '';

            if (resp.body && typeof resp.body.getReader === 'function' && !cType.includes('application/json')) {
                const reader = resp.body.getReader();
                const decoder = new TextDecoder('utf-8');
                let buffer = '';
                while (true) {
                    const { value, done } = await reader.read();
                    if (done) break;
                    buffer += decoder.decode(value, { stream: true });
                    const lines = buffer.split(/\r?\n/);
                    buffer = lines.pop() || '';
                    let updated = false;
                    for (let i = 0; i < lines.length; i++) {
                        const line = lines[i].trim();
                        if (!line.startsWith('data:')) continue;
                        const payloadStr = line.slice(5).trim();
                        if (!payloadStr || payloadStr === '[DONE]') continue;
                        try {
                            const chunk = JSON.parse(payloadStr);
                            if (chunk && chunk.error && chunk.error.message) {
                                throw new Error(chunk.error.message);
                            }
                            const partText = (chunk?.candidates?.[0]?.content?.parts || []).map(p => p?.text || '').join('');
                            if (partText) {
                                accumulatedText += partText;
                                updated = true;
                            }
                        } catch (parseErr) {
                            if (parseErr && parseErr.message && !/JSON/i.test(parseErr.message)) throw parseErr;
                        }
                    }
                    if (updated) {
                        askAiHistory[assistantIdx].text = accumulatedText;
                        const now = Date.now();
                        if (now - lastRenderAt > 105) {
                            lastRenderAt = now;
                            renderAskAiMessages();
                        }
                    }
                }
            } else {
                const data = await resp.json().catch(() => ({}));
                accumulatedText = (data?.candidates?.[0]?.content?.parts || []).map(p => p?.text || '').join('').trim();
            }

            const finalAnswer = accumulatedText.trim();
            if (!finalAnswer) {
                throw new Error('Empty AI response.');
            }
            askAiHistory[assistantIdx].text = finalAnswer;
        } catch (err) {
            const msg = err && err.name === 'AbortError'
                ? 'Request timed out. Please try again.'
                : (err?.message || '');
            askAiHistory[assistantIdx] = { role: 'error', text: formatAiError(msg) };
        } finally {
            if (streamTimeout) clearTimeout(streamTimeout);
            isAskAiSending = false;
            if (askAiSendBtn) {
                askAiSendBtn.disabled = false;
                askAiSendBtn.innerHTML = `<i class="fas fa-paper-plane"></i> ${escapeHtml(gt('sendBtn'))}`;
            }
            renderAskAiMessages();
        }
    }

    if (askAiAttachBtn && askAiFileInput) {
        askAiAttachBtn.addEventListener('click', () => {
            if (!isAskAiSending) askAiFileInput.click();
        });
        askAiFileInput.addEventListener('change', async () => {
            const files = askAiFileInput.files;
            if (!files || !files.length) return;
            try {
                if (askAiAttachmentBar) {
                    askAiAttachmentBar.classList.add('visible');
                    askAiAttachmentBar.style.display = 'flex';
                    askAiAttachmentBar.innerHTML = `<div class="ai-attach-info"><i class="fas fa-spinner fa-spin"></i> <span>${escapeHtml(askUi('extractingFile'))} (${files.length})</span></div>`;
                }
                const { headers } = getActiveAiConfig();
                if (window.AiMultiMediaHelper) {
                    const res = await window.AiMultiMediaHelper.processSelectedFiles(files, { lang: currentLanguage, headers });
                    if (res.items && res.items.length) {
                        res.items.forEach(item => askAiPendingAttachments.push(item));
                    }
                    if (res.errors && res.errors.length) {
                        notifyUser(res.errors.join(' | '), 'error');
                    }
                }
                askAiFileInput.value = '';
                renderAskAiAttachmentBar();
            } catch (err) {
                askAiFileInput.value = '';
                renderAskAiAttachmentBar();
                notifyUser(err?.message || 'Failed to read files', 'error');
            }
        });
    }

    if (askAiCameraBtn) {
        askAiCameraBtn.addEventListener('click', () => {
            if (isAskAiSending || !window.AiMultiMediaHelper) return;
            window.AiMultiMediaHelper.openMultiCameraModal({
                lang: currentLanguage,
                onDone: (photos) => {
                    if (Array.isArray(photos) && photos.length) {
                        photos.forEach(p => askAiPendingAttachments.push(p));
                        renderAskAiAttachmentBar();
                    }
                }
            });
        });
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
            askAiPendingAttachments = [];
            if (askAiFileInput) askAiFileInput.value = '';
            renderAskAiAttachmentBar();
            renderAskAiMessages();
        });
    }

    // ==========================================
    // DOCUMENT VIEWER & VIDEO PLAYER MODALS
    // ==========================================
    let activeDocBlobUrl = null;
    function revokeActiveDocBlob() {
        if (activeDocBlobUrl) {
            try { URL.revokeObjectURL(activeDocBlobUrl); } catch (e) {}
            activeDocBlobUrl = null;
        }
    }

    async function matchGradeOfflineCache(url) {
        if (!url || url === '#' || typeof caches === 'undefined') return null;
        try {
            const stageCache = await caches.open('tp-offline-stage-files-v1');
            let resp = await stageCache.match(url, { ignoreVary: true });
            if (!resp) {
                resp = await caches.match(url, { ignoreVary: true });
            }
            if (!resp || !resp.ok || resp.type === 'opaque') return null;
            return resp;
        } catch (e) {
            return null;
        }
    }

    function buildOfflineDocMissingHtml(title, fileLabel) {
        return `
            <div style="padding:36px 22px; color:#f9fafb; text-align:center; max-width:480px; margin:auto;">
                <i class="fas fa-wifi" style="font-size:2.8rem; color:#f59e0b; margin-bottom:14px;"></i>
                <h3 style="margin:0 0 10px;">${escapeHtml(title || 'پەڕاو')}</h3>
                <p style="margin:0; color:#d1d5db; font-size:0.92rem; line-height:1.7;">
                    ئەڤ ${escapeHtml(fileLabel || 'فایلە')} د دۆخێ ئوفلاین دا نەهاتیە پاشەکەفتکرن یان لینکێ دەرەکی یە. دەمێ ئینتەرنێت هەبیت قوناغێ دووبارە داگرە یان ڤەکە.
                </p>
            </div>
        `;
    }

    function openDocumentModal(item, teacher) {
        currentViewingDocItem = item;
        currentViewingDocTeacher = teacher || { name: item.teacherName || 'مامۆستا' };
        const canDownload = canManageOrDownload();
        const isOfflineNow = typeof navigator !== 'undefined' && navigator.onLine === false;
        revokeActiveDocBlob();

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
            iframe.setAttribute('allow', 'fullscreen; autoplay; microphone *; camera *; display-capture *; clipboard-read *; clipboard-write *; encrypted-media *');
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
                if (!isOfflineNow) iframe.src = item.fileUrl;
                docViewport.appendChild(iframe);
                (async () => {
                    let fetchedHtml = '';
                    const cachedResp = await matchGradeOfflineCache(item.fileUrl);
                    if (cachedResp) {
                        try { fetchedHtml = await cachedResp.text(); } catch (e) {}
                    }
                    if (!fetchedHtml) {
                        let shouldFetch = isOfflineNow;
                        if (!shouldFetch && window.CloudflareLessons && typeof window.CloudflareLessons.checkServerGeminiProxy === 'function') {
                            shouldFetch = await window.CloudflareLessons.checkServerGeminiProxy();
                        }
                        if (shouldFetch) {
                            try {
                                const r = await fetch(item.fileUrl, { mode: 'cors' });
                                if (r.ok) fetchedHtml = await r.text();
                            } catch (e) {}
                        }
                    }
                    if (currentViewingDocItem !== item) return;
                    if (fetchedHtml) {
                        iframe.removeAttribute('src');
                        iframe.srcdoc = (window.CloudflareLessons && typeof window.CloudflareLessons.prepareHtmlForPreview === 'function')
                            ? window.CloudflareLessons.prepareHtmlForPreview(fetchedHtml, item.fileUrl)
                            : fetchedHtml;
                    } else if (isOfflineNow) {
                        docViewport.innerHTML = buildOfflineDocMissingHtml(item.title, 'وانەیا HTML');
                    }
                })();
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
            if (isOfflineNow) {
                docViewport.innerHTML = `
                    <div style="padding:36px 22px; color:#f9fafb; text-align:center; max-width:500px; margin:auto;">
                        <i class="fas fa-file-powerpoint" style="font-size:3.2rem; color:#d83b01; margin-bottom:14px;"></i>
                        <h3 style="margin:0 0 10px;">${escapeHtml(item.title)}</h3>
                        <p style="margin:0; color:#d1d5db; font-size:0.92rem; line-height:1.7;">
                            فایلێن پاوەرپۆینت (PPTX) بۆ پێشبینیا ڕاستەوخۆ پێدڤی ب ئینتەرنێتێ هەیە. دەمێ ئینتەرنێت هەبیت دشێی دابگری یان ل Office Viewer ڤەکەی.
                        </p>
                    </div>
                `;
            } else if (item.fileUrl && /^https?:\/\//i.test(item.fileUrl)) {
                const embedUrl = `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(item.fileUrl)}`;
                docViewport.innerHTML = `<iframe src="${embedUrl}" style="width:100%; height:640px; border:none; background:#ffffff;" allowfullscreen></iframe>`;
            } else {
                docViewport.innerHTML = `<div style="padding:32px; color:#fff; text-align:center;"><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.description || '')}</p></div>`;
            }
        } else if (type === 'image') {
            const imgSrc = item.fileData || item.fileUrl || '';
            docViewport.innerHTML = `<div style="padding:18px; text-align:center;"><img id="grade-doc-preview-img" src="${escapeHtml(imgSrc)}" alt="${escapeHtml(item.title)}" style="max-width:100%; max-height:75vh; border-radius:10px;"></div>`;
            const imgEl = docViewport.querySelector('#grade-doc-preview-img');
            if (imgEl) {
                imgEl.addEventListener('error', () => {
                    if (currentViewingDocItem === item && typeof navigator !== 'undefined' && navigator.onLine === false) {
                        docViewport.innerHTML = buildOfflineDocMissingHtml(item.title, 'وێنە');
                    }
                });
                if (!item.fileData && item.fileUrl) {
                    matchGradeOfflineCache(item.fileUrl).then(async (cachedResp) => {
                        if (!cachedResp || currentViewingDocItem !== item) return;
                        try {
                            const blob = await cachedResp.blob();
                            if (!blob || currentViewingDocItem !== item) return;
                            revokeActiveDocBlob();
                            activeDocBlobUrl = URL.createObjectURL(blob);
                            imgEl.src = activeDocBlobUrl;
                        } catch (e) {}
                    });
                }
            }
        } else {
            const rawPdfUrl = item.fileUrl || '';
            const pdfData = item.fileData || '';
            if (window.FileViewerTools && typeof window.FileViewerTools.renderPdfViewer === 'function') {
                window.FileViewerTools.renderPdfViewer(docViewport, {
                    url: rawPdfUrl || (isOfflineNow ? '' : 'https://raw.githubusercontent.com/mozilla/pdf.js/ba2edeae/examples/learning/helloworld.pdf'),
                    fileData: pdfData,
                    title: item.title || 'PDF',
                    canDownload: canDownload,
                    offline: isOfflineNow,
                    matchOfflineCache: matchGradeOfflineCache,
                    onMissingOffline: () => {
                        if (currentViewingDocItem === item) {
                            docViewport.innerHTML = buildOfflineDocMissingHtml(item.title, 'مەلزەما PDF');
                        }
                    }
                });
            } else {
                const fallbackUrl = pdfData || rawPdfUrl || (isOfflineNow ? '' : 'https://raw.githubusercontent.com/mozilla/pdf.js/ba2edeae/examples/learning/helloworld.pdf');
                const pdfParams = canDownload ? '#toolbar=1' : '#toolbar=0&navpanes=0&scrollbar=1';
                docViewport.innerHTML = `<iframe id="grade-doc-pdf-iframe" src="${isOfflineNow && !pdfData ? '' : `${escapeHtml(fallbackUrl)}${pdfParams}`}" style="width:100%; height:600px; border:none; background:#ffffff;" allowfullscreen></iframe>`;
                const pdfFrame = docViewport.querySelector('#grade-doc-pdf-iframe');
                if (!pdfData && rawPdfUrl) {
                    matchGradeOfflineCache(rawPdfUrl).then(async (cachedResp) => {
                        if (currentViewingDocItem !== item || !pdfFrame) return;
                        if (cachedResp) {
                            try {
                                const blob = await cachedResp.blob();
                                if (!blob || currentViewingDocItem !== item) return;
                                revokeActiveDocBlob();
                                activeDocBlobUrl = URL.createObjectURL(blob);
                                pdfFrame.src = `${activeDocBlobUrl}${pdfParams}`;
                                return;
                            } catch (e) {}
                        }
                        if (isOfflineNow) {
                            docViewport.innerHTML = buildOfflineDocMissingHtml(item.title, 'مەلزەما PDF');
                        }
                    });
                } else if (isOfflineNow && !fallbackUrl) {
                    docViewport.innerHTML = buildOfflineDocMissingHtml(item.title, 'مەلزەما PDF');
                }
            }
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
            docViewport._fvtPdfToken = (docViewport._fvtPdfToken || 0) + 1;
            docViewport.innerHTML = '';
            currentViewingDocItem = null;
            revokeActiveDocBlob();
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
        if (modalVideoDescription) {
            const descText = String(video.description || '').trim();
            modalVideoDescription.textContent = descText;
            modalVideoDescription.style.display = descText ? 'block' : 'none';
        }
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
                    if (docViewport && modal === docModal) {
                        docViewport.innerHTML = '';
                        currentViewingDocItem = null;
                        revokeActiveDocBlob();
                    }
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
        syncGradeAuthUI();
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
        syncGradeAuthUI();
        if (currentSelectedSubject) refreshAllSubjectPanels();
        else renderSubjectsGrid();
    });
    window.addEventListener('teachersPinChanged', () => {
        if (currentSelectedSubject && !reorderSession) refreshAllSubjectPanels();
    });
    window.addEventListener('contentPinChanged', () => {
        if (currentSelectedSubject && !reorderSession) refreshAllSubjectPanels();
    });
    window.addEventListener('subjectsPinChanged', () => {
        if (!currentSelectedSubject) renderSubjectsGrid();
    });
    window.addEventListener('educational-content-changed', () => {
        if (currentSelectedSubject) {
            if (!reorderSession) refreshAllSubjectPanels();
        } else {
            renderSubjectsGrid();
        }
    });
    window.addEventListener('cloudflareLessonsUpdated', () => {
        if (currentSelectedSubject && !reorderSession) {
            renderMalzamaSection();
            renderAiExplainSection();
            renderSummarySection();
            renderExamsSection();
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
    if (window.TPPwaManager && typeof window.TPPwaManager.hydrateCurrentStage === 'function') {
        try { window.TPPwaManager.hydrateCurrentStage(); } catch (e) {}
    }

    readCustomSectionsLocal();
    loadCustomSectionsAndItems().catch(() => {});

    if (window.CloudflareDB) {
        try {
            window.CloudflareDB.collection('custom_sections').onSnapshot(() => {
                loadCustomSectionsAndItems().catch(() => {});
            });
            window.CloudflareDB.collection('custom_section_items').onSnapshot(() => {
                loadCustomSectionsAndItems().catch(() => {});
            });
            window.CloudflareDB.collection('subject_summaries').onSnapshot(() => {
                loadCustomSectionsAndItems().catch(() => {});
            });
        } catch (e) {}
    }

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
