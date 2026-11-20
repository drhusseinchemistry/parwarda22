// =========================================================================
// University Portal & Admission Average Controller (university.js)
// Handles 5-language instant switching (ku_ba, ku_so, ar, en, syr)
// =========================================================================

document.addEventListener('DOMContentLoaded', () => {
    const dataStore = window.EducationalData;
    const departments = (window.UNIVERSITY_DEPARTMENTS && window.UNIVERSITY_DEPARTMENTS.length > 0)
        ? window.UNIVERSITY_DEPARTMENTS
        : (dataStore && dataStore.getAllUniversityDepartments ? dataStore.getAllUniversityDepartments() : []);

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

    const U_UI = {
        ku_ba: {
            pageTitle: 'ڕێبەری زانکۆ و وەرگرتن | قۆناغا زانکۆیێ و معەدل',
            headerTitle: 'ڕێبەری زانکۆ و وەرگرتن',
            headerSub: 'کۆنمرە (معەدل) و سەرجەم بەشەکانی زانکۆ',
            navMaterials: 'مەلزەمە و موحازەراتێن زانکۆ',
            navHome: 'سەرەکی',
            calcHeading: 'پشکنینی ڕاستەوخۆی نمرەی پۆلا ١٢ (معەدل)',
            calcDesc: 'نمرەیا خۆ یان معەدلی پێشبینیکراو بنڤیسە دا ئێکسەر بەشێن گونجای بۆ خۆ ببینی:',
            yearBadge: 'ساڵا نوو یا خواندنێ',
            lblScore: 'نمرە / معەدل (وەک: 87.5):',
            phScore: 'بۆ نموونە: 86.4',
            lblBranch: 'لقێ خواندنێ:',
            branchAll: 'گشت لقەکان (زانستی و وێژەیی)',
            branchSci: 'زانستی (Scientific)',
            branchLit: 'وێژەیی (Literary)',
            lblCity: 'زانکۆ یان پارێزگا:',
            allUnivsOpt: 'گشت زانکۆکانی هەرێما کوردستانێ (١٦ زانکۆ)',
            optGroupUnis: 'هەلبژاردن ب پێی زانکۆ / پۆلیتەکنیک',
            optGroupCities: 'ب پێی باژێڕ / دەڤەر',
            btnApply: 'پیشاندان',
            btnResetTitle: 'پاککرنەوە',
            summaryPrefix: 'ئەنجامێ شایستەبوونێ بۆ معەدلی',
            badgeAccepted: 'حکومی گشتی',
            badgeParallel: 'پارالێل',
            badgePrivate: 'ئەهلی و تایبەت',
            summaryNote: 'نمرە نزیکەیین ب پێی ساڵنامەیا فەرمی یا وەرگرتنێ',
            searchPh: 'لێگەڕیان بۆ بەشەکی... (وەک: پزیشکی، دەرمانسازی، ئەندازیاری، IT، یاسا...)',
            catAll: 'هەموو بەش',
            catMedical: 'کۆلێژێن پزیشکی',
            catEngineering: 'ئەندازیاری',
            catScience: 'زانست و کۆمپیوتەر',
            catBusinessLaw: 'کارگێڕی و یاسا',
            catArts: 'زمان و پەروەردە',
            catPolytechnic: 'پەیمانگە تەکنیکی',
            resHeading: 'مەلزەمە و کەرەستێن خواندنا زانکۆیێ',
            resSub: 'سەرچاوە، موحازەرات و فایلێن PDF و پاوەرپۆینت بۆ قۆناغێن زانکۆیێ',
            resCta: 'چوون بۆ کتێبخانەیا زانکۆیێ',
            resQ: 'ئەرێ تۆ مامۆستایێ زانکۆیێ یان قوتابی؟',
            resDesc: 'تۆ دشێی مەلزەمە و وانێن خۆ ئەپلۆد بکەی دا هەمی قوتابی مفای ژێ وەرگرن.',
            statusAccepted: 'وەردەگیرێت (حکومی)',
            statusParallel: 'پارالێل / ئێواران',
            statusPrivate: 'زانکۆیا ئەهلی',
            statusLow: (d) => `کێمترە ب ${d} نمرە`,
            emptyTitle: 'چ بەش ب ڤان مەرجان نەهاتنە دیتن',
            emptyDesc: 'تکایە فلتەران پاک بکە یان پەیڤا گەڕانێ بگۆڕە.',
            showAllBtn: 'نیشاندانا هەموو بەشان',
            branchBadgeSci: 'زانستی',
            branchBadgeLit: 'وێژەیی',
            branchBadgeBoth: 'زانستی و وێژەیی',
            moreUnivs: (n) => `(+${n} زانکۆ یێن دی)`,
            generalLabel: 'گشتی (حکومی)',
            parallelLabel: 'پارالێل',
            privateLabel: 'ئەهلی / تایبەت',
            stageWord: 'مەرحەلە',
            collegeDefault: 'کۆلێژ',
            uniCollegeLabel: 'زانکۆ و کۆلێژ:',
            detailsBtn: 'هەموو زانیاری',
            materialsBtn: 'کەرەستە و وانە',
            loadMoreBtn: (n) => `نیشاندانا پتر (${n} بەش ماینە)`,
            modalScoresTitle: 'نمرەیا وەرگرتنێ (معەدل):',
            modalAboutTitle: 'دەربارەی بەشی:',
            modalCareersTitle: 'بوارێن کارکرنێ د پاشەڕۆژێ دا:',
            modalUnisTitle: 'زانکۆیێن هەرێمێ یێن ئەڤ بەشە تێدا:',
            modalCta: 'سەرچاوە و وانێن ڤی بەشی'
        },
        ku_so: {
            pageTitle: 'ڕێبەری زانکۆ و وەرگرتن | قۆناغی زانکۆ و کۆنمرە',
            headerTitle: 'ڕێبەری زانکۆ و وەرگرتن',
            headerSub: 'کۆنمرە (معەدل) و سەرجەم بەشەکانی زانکۆ',
            navMaterials: 'مەلزەمە و موحازەرەکانی زانکۆ',
            navHome: 'سەرەکی',
            calcHeading: 'پشکنینی ڕاستەوخۆی نمرەی پۆلی ١٢ (معەدل)',
            calcDesc: 'نمرەی خۆت یان معەدلی پێشبینیکراو بنووسە تا دەستبەجێ بەشە شایستەکانی خۆت ببینی:',
            yearBadge: 'ساڵی نوێی خوێندن',
            lblScore: 'نمرە / معەدل (وەک: 87.5):',
            phScore: 'بۆ نموونە: 86.4',
            lblBranch: 'لقی خوێندن:',
            branchAll: 'گشت لقەکان (زانستی و وێژەیی)',
            branchSci: 'زانستی (Scientific)',
            branchLit: 'وێژەیی (Literary)',
            lblCity: 'زانکۆ یان پارێزگا:',
            allUnivsOpt: 'گشت زانکۆکانی هەرێمی کوردستان (١٦ زانکۆ)',
            optGroupUnis: 'هەڵبژاردن بەپێی زانکۆ / پۆلیتەکنیک',
            optGroupCities: 'بەپێی شار / دەڤەر',
            btnApply: 'پیشاندان',
            btnResetTitle: 'پاککردنەوە',
            summaryPrefix: 'ئەنجامی شایستەبوون بۆ معەدلی',
            badgeAccepted: 'حکومی گشتی',
            badgeParallel: 'پارالێل',
            badgePrivate: 'ئەهلی و تایبەت',
            summaryNote: 'نمرەکان نزیکەیین بەپێی ڕێبەری فەرمی وەرگرتن',
            searchPh: 'گەڕان بەدوای بەشێکدا... (وەک: پزیشکی، دەرمانسازی، ئەندازیاری، IT، یاسا...)',
            catAll: 'هەموو بەشەکان',
            catMedical: 'کۆلێژە پزیشکییەکان',
            catEngineering: 'ئەندازیاری',
            catScience: 'زانست و کۆمپیوتەر',
            catBusinessLaw: 'کارگێڕی و یاسا',
            catArts: 'زمان و پەروەردە',
            catPolytechnic: 'پەیمانگە تەکنیکییەکان',
            resHeading: 'مەلزەمە و کەرەستەکانی خوێندنی زانکۆ',
            resSub: 'سەرچاوەکان، موحازەرات و فایلی PDF و پاوەرپۆینت بۆ قۆناغەکانی زانکۆ',
            resCta: 'چوون بۆ کتێبخانەی زانکۆ',
            resQ: 'ئایا مامۆستای زانکۆیت یان قوتابی؟',
            resDesc: 'دەتوانیت مەلزەمە و وانەکانی خۆت باربکەیت تا لەلایەن هەمووانەوە سوودی لێ وەربگیرێت.',
            statusAccepted: 'وەردەگیرێت (حکومی)',
            statusParallel: 'پارالێل / ئێواران',
            statusPrivate: 'زانکۆی ئەهلی',
            statusLow: (d) => `کەمتری بە ${d} نمرە`,
            emptyTitle: 'هیچ بەشێک نەدۆزرایەوە بەپێی ئەم مەرجانە',
            emptyDesc: 'تکایە فلتەرەکان پاک بکەرەوە یان وشەی گەڕان بگۆڕە.',
            showAllBtn: 'نیشاندانی هەموو بەشەکان',
            branchBadgeSci: 'زانستی',
            branchBadgeLit: 'وێژەیی',
            branchBadgeBoth: 'زانستی و وێژەیی',
            moreUnivs: (n) => `(+${n} زانکۆی تر)`,
            generalLabel: 'گشتی (حکومی)',
            parallelLabel: 'پارالێل',
            privateLabel: 'ئەهلی / تایبەت',
            stageWord: 'قۆناغ',
            collegeDefault: 'کۆلێژ',
            uniCollegeLabel: 'زانکۆ و کۆلێژ:',
            detailsBtn: 'هەموو زانیارییەکان',
            materialsBtn: 'کەرەستە و وانەکان',
            loadMoreBtn: (n) => `نیشاندانی زیاتر (${n} بەش ماوە)`,
            modalScoresTitle: 'نمرەی وەرگرتن (معەدل):',
            modalAboutTitle: 'دەربارەی بەش:',
            modalCareersTitle: 'بوارەکانی کارکردن لە داهاتوودا:',
            modalUnisTitle: 'زانکۆکانی هەرێم کە ئەم بەشەیان تێدایە:',
            modalCta: 'سەرچاوە و وانەکانی ئەم بەشە'
        },
        ar: {
            pageTitle: 'دليل الجامعات والقبول المركزي',
            headerTitle: 'دليل الجامعات والقبول',
            headerSub: 'المعدلات التنافسية وجميع الأقسام والكليات',
            navMaterials: 'ملازم ومحاضرات الجامعة',
            navHome: 'الرئيسية',
            calcHeading: 'حاسبة معدل الصف الثاني عشر والقبول الفوري',
            calcDesc: 'أدخل معدلك أو الدرجة المتوقعة لعرض الكليات والأقسام المؤهلة فوراً:',
            yearBadge: 'العام الدراسي الجديد',
            lblScore: 'المعدل / الدرجة (مثال: 87.5):',
            phScore: 'مثال: 86.4',
            lblBranch: 'الفرع الدراسي:',
            branchAll: 'جميع الفروع (العلمي والأدبي)',
            branchSci: 'العلمي (Scientific)',
            branchLit: 'الأدبي (Literary)',
            lblCity: 'الجامعة أو المحافظة:',
            allUnivsOpt: 'جميع جامعات إقليم كوردستان (16 جامعة)',
            optGroupUnis: 'حسب الجامعة / التقنية',
            optGroupCities: 'حسب المدينة / المنطقة',
            btnApply: 'عرض النتائج',
            btnResetTitle: 'إعادة ضبط',
            summaryPrefix: 'نتائج القبول لمعدل',
            badgeAccepted: 'حكومي عام',
            badgeParallel: 'موازي (باراليل)',
            badgePrivate: 'جامعات أهلية',
            summaryNote: 'الحدود الدنيا تقريبية وفق دليل القبول الرسمي',
            searchPh: 'ابحث عن قسم أو كلية... (الطب، الصيدلة، الهندسة، IT، القانون...)',
            catAll: 'كل الأقسام',
            catMedical: 'الكليات الطبية',
            catEngineering: 'الهندسة',
            catScience: 'العلوم والحاسوب',
            catBusinessLaw: 'الإدارة والقانون',
            catArts: 'اللغات والتربية',
            catPolytechnic: 'المعاهد التقنية',
            resHeading: 'ملازم ومصادر الدراسة الجامعية',
            resSub: 'المحاضرات، ملفات PDF، والعروض التقديمية لمراحل الجامعة',
            resCta: 'الانتقال لمكتبة الجامعة',
            resQ: 'هل أنت أستاذ جامعي أم طالب؟',
            resDesc: 'يمكنك رفع الملازم والمحاضرات ليتم اعتمادها واستفادة جميع الطلبة منها.',
            statusAccepted: 'مقبول (حكومي)',
            statusParallel: 'موازي / مسائي',
            statusPrivate: 'جامعة أهلية',
            statusLow: (d) => `ينقصك ${d} درجة`,
            emptyTitle: 'لم يتم العثور على أقسام مطابقة',
            emptyDesc: 'يرجى مسح الفلاتر أو تغيير كلمة البحث.',
            showAllBtn: 'عرض جميع الأقسام',
            branchBadgeSci: 'علمي',
            branchBadgeLit: 'أدبي',
            branchBadgeBoth: 'علمي وأدبي',
            moreUnivs: (n) => `(+${n} جامعات أخرى)`,
            generalLabel: 'القبول العام',
            parallelLabel: 'الموازي',
            privateLabel: 'الأهلي',
            stageWord: 'مراحل',
            collegeDefault: 'كلية',
            uniCollegeLabel: 'الجامعة والكلية:',
            detailsBtn: 'كافة التفاصيل',
            materialsBtn: 'المواد والدروس',
            loadMoreBtn: (n) => `عرض المزيد (${n} قسم متبقٍ)`,
            modalScoresTitle: 'معدلات القبول:',
            modalAboutTitle: 'نبذة عن القسم:',
            modalCareersTitle: 'فرص العمل المستقبلية:',
            modalUnisTitle: 'الجامعات التي يتوفر فيها القسم:',
            modalCta: 'مواد ومحاضرات هذا القسم'
        },
        en: {
            pageTitle: 'University & Admissions Guide',
            headerTitle: 'University & Admissions Guide',
            headerSub: 'Admission scores (GPA) and all university departments',
            navMaterials: 'University Notes & Lectures',
            navHome: 'Home',
            calcHeading: 'Instant 12th Grade Admission Score Checker',
            calcDesc: 'Enter your GPA or expected average to immediately view eligible departments:',
            yearBadge: 'New Academic Year',
            lblScore: 'Score / Average (e.g. 87.5):',
            phScore: 'e.g. 86.4',
            lblBranch: 'Study Branch:',
            branchAll: 'All Branches (Scientific & Literary)',
            branchSci: 'Scientific',
            branchLit: 'Literary',
            lblCity: 'University or City:',
            allUnivsOpt: 'All Kurdistan Universities (16 Institutions)',
            optGroupUnis: 'Filter by University / Polytechnic',
            optGroupCities: 'Filter by City / Region',
            btnApply: 'Show Results',
            btnResetTitle: 'Reset Filters',
            summaryPrefix: 'Eligibility results for score',
            badgeAccepted: 'Public General',
            badgeParallel: 'Parallel',
            badgePrivate: 'Private',
            summaryNote: 'Minimum scores are approximate based on official admissions',
            searchPh: 'Search departments... (Medicine, Pharmacy, Engineering, IT, Law...)',
            catAll: 'All Departments',
            catMedical: 'Medical Colleges',
            catEngineering: 'Engineering',
            catScience: 'Science & Computing',
            catBusinessLaw: 'Business & Law',
            catArts: 'Languages & Education',
            catPolytechnic: 'Polytechnic Institutes',
            resHeading: 'University Study Materials & Lectures',
            resSub: 'Resources, lectures, PDFs and slides for university stages',
            resCta: 'Open University Library',
            resQ: 'Are you a university lecturer or student?',
            resDesc: 'You can upload your lecture notes and slides so students across departments can benefit.',
            statusAccepted: 'Eligible (Public)',
            statusParallel: 'Parallel / Evening',
            statusPrivate: 'Private University',
            statusLow: (d) => `${d} pts below cutoff`,
            emptyTitle: 'No matching departments found',
            emptyDesc: 'Please reset your filters or adjust your search query.',
            showAllBtn: 'Show All Departments',
            branchBadgeSci: 'Scientific',
            branchBadgeLit: 'Literary',
            branchBadgeBoth: 'Scientific & Literary',
            moreUnivs: (n) => `(+${n} more)`,
            generalLabel: 'Public General',
            parallelLabel: 'Parallel',
            privateLabel: 'Private',
            stageWord: 'Stages',
            collegeDefault: 'College',
            uniCollegeLabel: 'University & College:',
            detailsBtn: 'Full Details',
            materialsBtn: 'Course Materials',
            loadMoreBtn: (n) => `Load More (${n} remaining)`,
            modalScoresTitle: 'Admission Minimum Scores:',
            modalAboutTitle: 'About This Department:',
            modalCareersTitle: 'Future Career Fields:',
            modalUnisTitle: 'Universities Offering This Department:',
            modalCta: 'Materials & Courses for This Department'
        },
        syr: {
            pageTitle: 'ܗܕܝܐ ܕܒܝܬ ܨܘܒ̈ܐ ܘܩܒܠܬܐ',
            headerTitle: 'ܗܕܝܐ ܕܒܝܬ ܨܘܒ̈ܐ ܘܩܒܠܬܐ',
            headerSub: 'ܢܡܪ̈ܐ ܕܩܒܠܬܐ ܘܟܠܗܘܢ ܦܣܘܩ̈ܐ ܕܒܝܬ ܨܘܒܐ',
            navMaterials: 'ܟܪ̈ܣܐ ܘܗܪ̈ܓܐ ܕܒܝܬ ܨܘܒܐ',
            navHome: 'ܪܝܫܝܬܐ',
            calcHeading: 'ܒܘܨܝܐ ܚܝܐ ܕܢܡܪܐ ܕܣܕܪܐ ١٢',
            calcDesc: 'ܟܬܘܒ ܢܡܪܟ ܠܚܙܝܐ ܕܦܣܘܩ̈ܐ ܕܡܨܝܬ ܕܥܐܠܬ ܒܗܘܢ:',
            yearBadge: 'ܫܢܬܐ ܚܕܬܐ ܕܝܘܠܦܢܐ',
            lblScore: 'ܢܡܪܐ / ܡܨܥܝܐ (ܐܝܟ: 87.5):',
            phScore: 'ܐܝܟ: 86.4',
            lblBranch: 'ܦܪܥܐ ܕܝܘܠܦܢܐ:',
            branchAll: 'ܟܠܗܘܢ ܦܪ̈ܥܐ (ܝܕܥܬܢܝܐ ܘܣܦܪܝܐ)',
            branchSci: 'ܝܕܥܬܢܝܐ (Scientific)',
            branchLit: 'ܣܦܪܝܐ (Literary)',
            lblCity: 'ܒܝܬ ܨܘܒܐ ܐܘ ܡܕܝܢܬܐ:',
            allUnivsOpt: 'ܟܠܗܘܢ ܒܝܬ ܨܘܒ̈ܐ (١٦)',
            optGroupUnis: 'ܐܝܟ ܒܝܬ ܨܘܒܐ',
            optGroupCities: 'ܐܝܟ ܡܕܝܢܬܐ',
            btnApply: 'ܚܘܝ',
            btnResetTitle: 'ܡܣܦܩܬܐ',
            summaryPrefix: 'ܦܠܛ̈ܐ ܕܩܒܠܬܐ ܠܢܡܪܐ',
            badgeAccepted: 'ܫܘܠܛܢܝܐ',
            badgeParallel: 'ܦܪܠܝܠ',
            badgePrivate: 'ܦܪܨܘܦܝܐ',
            summaryNote: 'ܢܡܪ̈ܐ ܩܪ̈ܝܒܝܐ ܐܢܘܢ ܐܝܟ ܗܕܝܐ ܪܘܫܡܝܐ',
            searchPh: 'ܒܨܝ ܥܠ ܦܣܘܩܐ... (ܐܣܝܘܬܐ، ܐܪܕܝܟܠܘܬܐ، IT، ܢܡܘܣܐ...)',
            catAll: 'ܟܠܗܘܢ ܦܣܘܩ̈ܐ',
            catMedical: 'ܒܝܬ ܝܘܠܦܢ̈ܐ ܐܣܝ̈ܝܐ',
            catEngineering: 'ܐܪܕܝܟܠܘܬܐ',
            catScience: 'ܝܕܥܬܐ ܘܚܫܘܒܐ',
            catBusinessLaw: 'ܡܕܒܪܢܘܬܐ ܘܢܡܘܣܐ',
            catArts: 'ܠܫܢ̈ܐ ܘܬܪܒܝܬܐ',
            catPolytechnic: 'ܡܕܪ̈ܫܬܐ ܬܟܢܝܩ̈ܝܬܐ',
            resHeading: 'ܟܪ̈ܣܐ ܘܡܠܘܐ̈ܐ ܕܒܝܬ ܨܘܒܐ',
            resSub: 'ܡܒܘܥ̈ܐ ܘܦܝܠ̈ܐ PDF ܘܦܘܝܪܦܘܝܢܬ ܠܫܘܝ̈ܐ ܕܒܝܬ ܨܘܒܐ',
            resCta: 'ܙܠ ܠܒܝܬ ܐܪܟܐ ܕܒܝܬ ܨܘܒܐ',
            resQ: 'ܡܠܦܢܐ ܝܘܬ ܐܘ ܝܠܘܦܐ؟',
            resDesc: 'ܡܨܝܬ ܕܡܣܩܬ ܟܪ̈ܣܝܟ ܘܗܪ̈ܓܝܟ ܕܝܠܘ̈ܦܐ ܢܬܝܬܪܘܢ ܡܢܗܘܢ.',
            statusAccepted: 'ܡܩܒܠܐ (ܫܘܠܛܢܝܐ)',
            statusParallel: 'ܦܪܠܝܠ / ܪܡܫܝܐ',
            statusPrivate: 'ܒܝܬ ܨܘܒܐ ܦܪܨܘܦܝܐ',
            statusLow: (d) => `ܒܨܝܪ ܒ ${d} ܢܡܪ̈ܐ`,
            emptyTitle: 'ܠܝܬ ܦܣܘܩܐ ܒܗܠܝܢ ܬܢܘܝ̈ܐ',
            emptyDesc: 'ܒܒܥܘ ܫܚܠܦ ܒܨܝܬܐ ܐܘ ܡܠܬܐ ܕܒܘܨܝܐ.',
            showAllBtn: 'ܚܘܝ ܟܠܗܘܢ ܦܣܘܩ̈ܐ',
            branchBadgeSci: 'ܝܕܥܬܢܝܐ',
            branchBadgeLit: 'ܣܦܪܝܐ',
            branchBadgeBoth: 'ܝܕܥܬܢܝܐ ܘܣܦܪܝܐ',
            moreUnivs: (n) => `(+${n} ܐܚܪ̈ܢܐ)`,
            generalLabel: 'ܫܘܠܛܢܝܐ',
            parallelLabel: 'ܦܪܠܝܠ',
            privateLabel: 'ܦܪܨܘܦܝܐ',
            stageWord: 'ܫܘܝ̈ܐ',
            collegeDefault: 'ܟܘܠܝܓ',
            uniCollegeLabel: 'ܒܝܬ ܨܘܒܐ ܘܟܘܠܝܓ:',
            detailsBtn: 'ܟܠ ܝܕܥܬ̈ܐ',
            materialsBtn: 'ܡܠܘܐ̈ܐ ܘܗܪ̈ܓܐ',
            loadMoreBtn: (n) => `ܚܘܝ ܝܬܝܪ (${n} ܦܝܫܝܢ)`,
            modalScoresTitle: 'ܢܡܪ̈ܐ ܕܩܒܠܬܐ:',
            modalAboutTitle: 'ܥܠ ܦܣܘܩܐ:',
            modalCareersTitle: 'ܦܘܠܚܢ̈ܐ ܕܥܬܝܕܐ:',
            modalUnisTitle: 'ܒܝܬ ܨܘܒ̈ܐ ܕܐܝܬ ܒܗܘܢ ܗܢܐ ܦܣܘܩܐ:',
            modalCta: 'ܡܒܘܥ̈ܐ ܘܗܪ̈ܓܐ ܕܗܢܐ ܦܣܘܩܐ'
        }
    };

    function ut(key, ...args) {
        const lang = getActiveLang();
        const dict = U_UI[lang] || U_UI.ku_ba;
        const val = dict[key] !== undefined ? dict[key] : U_UI.ku_ba[key];
        return typeof val === 'function' ? val(...args) : val;
    }

    // DOM Elements
    const gridEl = document.getElementById('departments-grid');
    const scoreInput = document.getElementById('student-score-input');
    const branchSelect = document.getElementById('student-branch-select');
    const citySelect = document.getElementById('student-city-select');
    const applyBtn = document.getElementById('calc-apply-btn');
    const resetBtn = document.getElementById('calc-reset-btn');
    const searchInput = document.getElementById('dept-search-input');
    const categoryPills = document.querySelectorAll('.cat-btn');
    const totalDeptCountEl = document.getElementById('total-dept-count');
    const langSelect = document.getElementById('univ-lang-select');

    const summaryStrip = document.getElementById('score-summary-strip');
    const summaryScoreValue = document.getElementById('summary-score-value');
    const countAcceptedEl = document.getElementById('count-accepted');
    const countParallelEl = document.getElementById('count-parallel');
    const countPrivateEl = document.getElementById('count-private');

    const modalBackdrop = document.getElementById('dept-modal-backdrop');
    const modalClose = document.getElementById('dept-modal-close');
    const modalBody = document.getElementById('dept-modal-body');

    const themeToggleBtn = document.getElementById('univ-theme-toggle');

    let currentScore = null;
    let currentBranch = 'all';
    let currentCity = 'all';
    let currentCategory = 'all';
    let searchQuery = '';
    let visibleLimit = 60;
    let openDeptId = null;

    if (totalDeptCountEl) {
        totalDeptCountEl.textContent = departments.length;
    }

    function populateCitySelect() {
        if (!citySelect) return;
        const prevVal = citySelect.value || 'all';
        const lang = getActiveLang();
        const institutions = (window.UNIVERSITY_INSTITUTIONS && window.UNIVERSITY_INSTITUTIONS.length > 0)
            ? window.UNIVERSITY_INSTITUTIONS
            : (dataStore && dataStore.getUniversities ? dataStore.getUniversities('all') : []);
        const cities = [
            { ku: 'دهۆک', en: 'Duhok' },
            { ku: 'هەولێر', en: 'Erbil' },
            { ku: 'سلێمانی', en: 'Sulaymaniyah' },
            { ku: 'هەڵەبجە', en: 'Halabja' },
            { ku: 'زاخۆ', en: 'Zakho' },
            { ku: 'سۆران', en: 'Soran' },
            { ku: 'گەرمیان', en: 'Garmian' },
            { ku: 'ڕاپەڕین', en: 'Raparin' },
            { ku: 'ئاکرێ', en: 'Akre' }
        ];
        let opts = `<option value="all">${ut('allUnivsOpt')}</option>`;
        if (institutions.length > 0) {
            opts += `<optgroup label="${ut('optGroupUnis')}">`;
            institutions.forEach(u => {
                const uName = (lang === 'en' && u.nameEn) ? u.nameEn : (u.nameKu || u.nameEn || u.id);
                opts += `<option value="uni:${u.id}">${uName} (${u.deptCount || ''})</option>`;
            });
            opts += '</optgroup>';
        }
        opts += `<optgroup label="${ut('optGroupCities')}">`;
        cities.forEach(c => {
            const label = lang === 'en' ? c.en : c.ku;
            opts += `<option value="${c.ku}">${label}</option>`;
        });
        opts += '</optgroup>';
        citySelect.innerHTML = opts;
        citySelect.value = Array.from(citySelect.options).some(o => o.value === prevVal) ? prevVal : 'all';
    }

    function applyUniversityTranslations() {
        const lang = getActiveLang();
        document.title = ut('pageTitle');
        if (langSelect) langSelect.value = lang;

        const setText = (id, key) => {
            const el = document.getElementById(id);
            if (el) el.textContent = ut(key);
        };
        setText('univ-header-title', 'headerTitle');
        setText('univ-header-subtitle', 'headerSub');
        setText('univ-nav-materials', 'navMaterials');
        setText('univ-nav-home', 'navHome');
        setText('univ-calc-heading', 'calcHeading');
        setText('univ-calc-desc', 'calcDesc');
        setText('univ-calc-year-badge', 'yearBadge');
        setText('univ-lbl-score', 'lblScore');
        setText('univ-lbl-branch', 'lblBranch');
        setText('univ-opt-branch-all', 'branchAll');
        setText('univ-opt-branch-sci', 'branchSci');
        setText('univ-opt-branch-lit', 'branchLit');
        setText('univ-lbl-city', 'lblCity');
        setText('univ-btn-apply', 'btnApply');
        setText('univ-summary-prefix', 'summaryPrefix');
        setText('univ-badge-accepted-lbl', 'badgeAccepted');
        setText('univ-badge-parallel-lbl', 'badgeParallel');
        setText('univ-badge-private-lbl', 'badgePrivate');
        setText('univ-cat-all', 'catAll');
        setText('univ-cat-medical', 'catMedical');
        setText('univ-cat-engineering', 'catEngineering');
        setText('univ-cat-science', 'catScience');
        setText('univ-cat-business_law', 'catBusinessLaw');
        setText('univ-cat-arts', 'catArts');
        setText('univ-cat-polytechnic', 'catPolytechnic');
        setText('univ-res-heading', 'resHeading');
        setText('univ-res-sub', 'resSub');
        setText('univ-res-cta', 'resCta');
        setText('univ-res-q', 'resQ');
        setText('univ-res-desc', 'resDesc');

        const noteEl = document.getElementById('univ-summary-note');
        if (noteEl) noteEl.innerHTML = `<i class="fas fa-info-circle"></i> ${ut('summaryNote')}`;
        if (scoreInput) scoreInput.placeholder = ut('phScore');
        if (resetBtn) resetBtn.title = ut('btnResetTitle');
        if (searchInput) searchInput.placeholder = ut('searchPh');

        populateCitySelect();
        renderDepartments();
        if (openDeptId && modalBackdrop && modalBackdrop.style.display === 'flex') {
            openDepartmentModal(openDeptId);
        }
    }

    if (langSelect) {
        langSelect.value = getActiveLang();
        langSelect.addEventListener('change', (e) => {
            const val = normLang(e.target.value, 'ku_ba');
            if (typeof window.switchAppLanguage === 'function') {
                window.switchAppLanguage(val);
            } else {
                localStorage.setItem('userLanguage', val);
                localStorage.setItem('app_active_language', val);
                applyUniversityTranslations();
            }
        });
    }

    window.addEventListener('languageChanged', () => {
        applyUniversityTranslations();
    });

    function initTheme() {
        const savedTheme = localStorage.getItem('theme') || 'light';
        document.documentElement.setAttribute('data-theme', savedTheme);
        if (themeToggleBtn) {
            const icon = themeToggleBtn.querySelector('i');
            if (icon) icon.className = savedTheme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
            themeToggleBtn.addEventListener('click', () => {
                const cur = document.documentElement.getAttribute('data-theme') || 'light';
                const next = cur === 'dark' ? 'light' : 'dark';
                document.documentElement.setAttribute('data-theme', next);
                localStorage.setItem('theme', next);
                if (icon) icon.className = next === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
            });
        }
    }
    initTheme();

    function getQualificationStatus(dept, score) {
        if (score === null || isNaN(score) || score <= 0) return null;
        if (score >= dept.minScoreGeneral) {
            return { type: 'accepted', label: ut('statusAccepted'), color: '#10b981', bg: 'rgba(16, 185, 129, 0.15)', border: '#10b981', icon: 'fa-check-circle' };
        } else if (score >= dept.minScoreParallel) {
            return { type: 'parallel', label: ut('statusParallel'), color: '#d97706', bg: 'rgba(245, 158, 11, 0.15)', border: '#f59e0b', icon: 'fa-adjust' };
        } else if (score >= dept.minScorePrivate) {
            return { type: 'private', label: ut('statusPrivate'), color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.15)', border: '#3b82f6', icon: 'fa-building-columns' };
        } else {
            const diff = (dept.minScoreGeneral - score).toFixed(1);
            return { type: 'not_eligible', label: ut('statusLow', diff), color: '#ef4444', bg: 'rgba(239, 68, 68, 0.1)', border: 'rgba(239, 68, 68, 0.3)', icon: 'fa-exclamation-circle' };
        }
    }

    function getDeptDisplayName(dept) {
        const lang = getActiveLang();
        if (lang === 'en' && dept.nameEn) return dept.nameEn;
        return dept.deptName || dept.nameKu || dept.nameEn || '';
    }

    function renderDepartments() {
        if (!gridEl) return;

        const lang = getActiveLang();
        let filtered = departments.filter(dept => {
            if (currentCategory !== 'all') {
                if (currentCategory === 'polytechnic') {
                    if (dept.category !== 'polytechnic' && !dept.isPolytechnic && !dept.isInstitute) return false;
                } else if (dept.category !== currentCategory) {
                    return false;
                }
            }
            if (currentBranch !== 'all') {
                if (dept.branch !== 'both' && dept.branch !== currentBranch) return false;
            }
            if (currentCity !== 'all') {
                if (currentCity.startsWith('uni:')) {
                    const targetUid = currentCity.slice(4);
                    if (String(dept.universityId || '') !== targetUid) return false;
                } else {
                    const uniList = Array.isArray(dept.universities) ? dept.universities : [];
                    const matchesUniv = uniList.some(u => u.includes(currentCity)) ||
                        String(dept.universityName || '').includes(currentCity);
                    if (!matchesUniv) return false;
                }
            }
            if (searchQuery.trim() !== '') {
                const q = searchQuery.toLowerCase().trim();
                const matchNameKu = String(dept.nameKu || '').toLowerCase().includes(q);
                const matchDeptName = String(dept.deptName || '').toLowerCase().includes(q);
                const matchCollege = String(dept.collegeName || '').toLowerCase().includes(q);
                const matchNameEn = dept.nameEn ? dept.nameEn.toLowerCase().includes(q) : false;
                const matchDesc = dept.description ? dept.description.toLowerCase().includes(q) : false;
                const matchCode = dept.code ? String(dept.code).includes(q) : false;
                const matchUniv = (dept.universities || []).some(u => u.toLowerCase().includes(q)) ||
                    String(dept.universityName || '').toLowerCase().includes(q);
                if (!matchNameKu && !matchDeptName && !matchCollege && !matchNameEn && !matchDesc && !matchUniv && !matchCode) {
                    return false;
                }
            }
            return true;
        });

        if (currentScore !== null && !isNaN(currentScore) && currentScore > 0) {
            let acceptedCount = 0;
            let parallelCount = 0;
            let privateCount = 0;

            filtered.forEach(dept => {
                if (currentScore >= dept.minScoreGeneral) acceptedCount++;
                else if (currentScore >= dept.minScoreParallel) parallelCount++;
                else if (currentScore >= dept.minScorePrivate) privateCount++;
            });

            if (summaryStrip) {
                summaryStrip.style.display = 'flex';
                if (summaryScoreValue) summaryScoreValue.textContent = currentScore;
                if (countAcceptedEl) countAcceptedEl.textContent = acceptedCount;
                if (countParallelEl) countParallelEl.textContent = parallelCount;
                if (countPrivateEl) countPrivateEl.textContent = privateCount;
            }

            filtered.sort((a, b) => {
                const statusA = currentScore >= a.minScoreGeneral ? 3 : (currentScore >= a.minScoreParallel ? 2 : (currentScore >= a.minScorePrivate ? 1 : 0));
                const statusB = currentScore >= b.minScoreGeneral ? 3 : (currentScore >= b.minScoreParallel ? 2 : (currentScore >= b.minScorePrivate ? 1 : 0));
                if (statusA !== statusB) return statusB - statusA;
                return b.minScoreGeneral - a.minScoreGeneral;
            });
        } else {
            if (summaryStrip) summaryStrip.style.display = 'none';
        }

        if (filtered.length === 0) {
            gridEl.innerHTML = `
                <div style="grid-column: 1 / -1; text-align: center; padding: 48px 20px; background: var(--surface-color); border-radius: 16px; border: 1px solid var(--border-color); color: var(--secondary-text);">
                    <i class="fas fa-search" style="font-size: 2.8rem; margin-bottom: 14px; opacity: 0.4;"></i>
                    <h3 style="margin: 0 0 8px; font-size: 1.2rem; color: var(--primary-text);">${ut('emptyTitle')}</h3>
                    <p style="margin: 0 0 16px; font-size: 0.88rem;">${ut('emptyDesc')}</p>
                    <button type="button" id="grid-reset-search-btn" class="calc-btn-primary" style="margin: 0 auto; padding: 8px 18px; font-size: 0.85rem;">
                        ${ut('showAllBtn')}
                    </button>
                </div>
            `;
            const rBtn = document.getElementById('grid-reset-search-btn');
            if (rBtn) rBtn.addEventListener('click', resetFilters);
            return;
        }

        const visibleDepts = filtered.slice(0, visibleLimit);
        const remaining = filtered.length - visibleDepts.length;

        gridEl.innerHTML = visibleDepts.map(dept => {
            const status = getQualificationStatus(dept, currentScore);
            const stageCount = (dataStore && typeof dataStore.getDepartmentStageCount === 'function')
                ? dataStore.getDepartmentStageCount(dept.id)
                : (dept.durationYears || 4);
            const branchBadge = dept.branch === 'scientific'
                ? `<span class="meta-tag" style="background:rgba(0,123,255,0.1); color:#007bff;"><i class="fas fa-flask"></i> ${ut('branchBadgeSci')}</span>`
                : (dept.branch === 'literary'
                    ? `<span class="meta-tag" style="background:rgba(230,57,70,0.1); color:#e63946;"><i class="fas fa-feather-alt"></i> ${ut('branchBadgeLit')}</span>`
                    : `<span class="meta-tag" style="background:rgba(40,167,69,0.1); color:#28a745;"><i class="fas fa-check-double"></i> ${ut('branchBadgeBoth')}</span>`);

            const statusMarkup = status ? `
                <span class="admission-status-pill" style="background:${status.bg}; color:${status.color}; border:1px solid ${status.border};">
                    <i class="fas ${status.icon}"></i> ${status.label}
                </span>
            ` : '';

            const univList = Array.isArray(dept.universities) ? dept.universities : [];
            const univSample = dept.universityName
                ? `${dept.universityName}${dept.collegeName ? ` • ${dept.collegeName}` : ''}`
                : (univList.slice(0, 3).join('، ') + (univList.length > 3 ? ` ${ut('moreUnivs', univList.length - 3)}` : ''));

            const gradeHref = `grade.html?pola=univ&uni=${encodeURIComponent(dept.universityId || '')}&dept=${encodeURIComponent(dept.id)}`;
            const titleText = getDeptDisplayName(dept);
            const subText = (lang === 'en' ? (dept.nameKu || dept.universityName || '') : (dept.universityName || dept.nameEn || '')) + (dept.code ? ` • #${dept.code}` : '');

            return `
                <article class="dept-card" style="border-top-color: ${dept.color || '#7209b7'};" data-dept-id="${dept.id}">
                    ${statusMarkup}
                    <div>
                        <div class="dept-header" style="${status ? 'margin-top: 22px;' : ''}">
                            <div class="dept-icon" style="background: ${dept.color || '#7209b7'}18; color: ${dept.color || '#7209b7'};">
                                <i class="fas ${dept.icon || 'fa-graduation-cap'}"></i>
                            </div>
                            <div class="dept-title-group" style="flex:1;">
                                <h3>${titleText}</h3>
                                <span class="dept-sub">${subText}</span>
                            </div>
                        </div>

                        <div class="dept-score-matrix">
                            <div class="score-col">
                                <span class="score-label">${ut('generalLabel')}</span>
                                <span class="score-val general">${Number(dept.minScoreGeneral || 60).toFixed(1)}</span>
                            </div>
                            <div class="score-col" style="border-inline-start: 1px solid var(--border-color); border-inline-end: 1px solid var(--border-color);">
                                <span class="score-label">${ut('parallelLabel')}</span>
                                <span class="score-val parallel">${Number(dept.minScoreParallel || 55).toFixed(1)}</span>
                            </div>
                            <div class="score-col">
                                <span class="score-label">${ut('privateLabel')}</span>
                                <span class="score-val private">${Number(dept.minScorePrivate || 50).toFixed(1)}</span>
                            </div>
                        </div>

                        <div class="dept-meta-tags">
                            ${branchBadge}
                            <span class="meta-tag"><i class="fas fa-calendar-alt"></i> ${stageCount} ${ut('stageWord')}</span>
                            <span class="meta-tag"><i class="fas fa-tag"></i> ${dept.collegeName || dept.categoryKu || ut('collegeDefault')}</span>
                        </div>

                        <p class="dept-desc">${dept.description || ''}</p>

                        <div class="dept-univs-box">
                            <strong><i class="fas fa-map-marker-alt"></i> ${ut('uniCollegeLabel')}</strong> ${univSample}
                        </div>
                    </div>

                    <div class="dept-footer-actions">
                        <button type="button" class="dept-btn dept-btn-outline open-dept-detail" data-dept-id="${dept.id}">
                            <i class="fas fa-info-circle"></i> ${ut('detailsBtn')}
                        </button>
                        <a href="${gradeHref}" class="dept-btn dept-btn-primary">
                            <i class="fas fa-book-open"></i> ${ut('materialsBtn')}
                        </a>
                    </div>
                </article>
            `;
        }).join('') + (remaining > 0 ? `
            <div style="grid-column: 1 / -1; text-align:center; padding: 14px 0;">
                <button type="button" id="univ-load-more-btn" class="calc-btn-primary" style="margin:0 auto; padding:10px 24px;">
                    <i class="fas fa-plus-circle"></i> ${ut('loadMoreBtn', remaining)}
                </button>
            </div>
        ` : '');

        document.querySelectorAll('.open-dept-detail').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.currentTarget.getAttribute('data-dept-id');
                openDepartmentModal(id);
            });
        });

        const loadMoreBtn = document.getElementById('univ-load-more-btn');
        if (loadMoreBtn) {
            loadMoreBtn.addEventListener('click', () => {
                visibleLimit += 60;
                renderDepartments();
            });
        }
    }

    function openDepartmentModal(deptId) {
        const dept = departments.find(d => d.id === deptId);
        if (!dept || !modalBody || !modalBackdrop) return;
        openDeptId = deptId;

        const univList = Array.isArray(dept.universities) ? dept.universities : [];
        const univListHtml = univList.map(u => `
            <li style="margin-bottom:6px; display:flex; align-items:center; gap:8px;">
                <i class="fas fa-university" style="color:var(--univ-primary);"></i>
                <span>${u}</span>
            </li>
        `).join('');
        const gradeHref = `grade.html?pola=univ&uni=${encodeURIComponent(dept.universityId || '')}&dept=${encodeURIComponent(dept.id)}`;

        modalBody.innerHTML = `
            <div style="display:flex; align-items:center; gap:14px; margin-bottom:16px;">
                <div style="width:54px; height:54px; border-radius:14px; background:${dept.color || '#7209b7'}18; color:${dept.color || '#7209b7'}; display:flex; align-items:center; justify-content:center; font-size:1.6rem;">
                    <i class="fas ${dept.icon || 'fa-university'}"></i>
                </div>
                <div>
                    <h2 style="margin:0 0 4px; font-size:1.35rem; color:var(--primary-text);">${getDeptDisplayName(dept)}</h2>
                    <span style="font-size:0.85rem; color:var(--secondary-text);">${dept.universityName || dept.nameEn || ''}${dept.collegeName ? ` • ${dept.collegeName}` : ''}</span>
                </div>
            </div>

            <div style="background:var(--background-color); border:1px solid var(--border-color); border-radius:14px; padding:14px; margin-bottom:18px;">
                <h4 style="margin:0 0 8px; font-size:0.9rem;"><i class="fas fa-chart-line" style="color:var(--univ-primary);"></i> ${ut('modalScoresTitle')}</h4>
                <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:10px; text-align:center;">
                    <div style="padding:8px; background:var(--surface-color); border-radius:10px; border:1px solid var(--border-color);">
                        <div style="font-size:0.75rem; color:var(--secondary-text);">${ut('badgeAccepted')}</div>
                        <div style="font-size:1.2rem; font-weight:800; color:#10b981;">${Number(dept.minScoreGeneral || 60).toFixed(1)}</div>
                    </div>
                    <div style="padding:8px; background:var(--surface-color); border-radius:10px; border:1px solid var(--border-color);">
                        <div style="font-size:0.75rem; color:var(--secondary-text);">${ut('statusParallel')}</div>
                        <div style="font-size:1.2rem; font-weight:800; color:#f59e0b;">${Number(dept.minScoreParallel || 55).toFixed(1)}</div>
                    </div>
                    <div style="padding:8px; background:var(--surface-color); border-radius:10px; border:1px solid var(--border-color);">
                        <div style="font-size:0.75rem; color:var(--secondary-text);">${ut('badgePrivate')}</div>
                        <div style="font-size:1.2rem; font-weight:800; color:#3b82f6;">${Number(dept.minScorePrivate || 50).toFixed(1)}</div>
                    </div>
                </div>
            </div>

            <div style="margin-bottom:16px;">
                <h4 style="margin:0 0 6px; font-size:0.95rem;"><i class="fas fa-align-justify" style="color:var(--univ-primary);"></i> ${ut('modalAboutTitle')}</h4>
                <p style="margin:0; font-size:0.9rem; color:var(--secondary-text); line-height:1.6;">${dept.description || ''}</p>
            </div>

            <div style="margin-bottom:16px;">
                <h4 style="margin:0 0 6px; font-size:0.95rem;"><i class="fas fa-briefcase" style="color:var(--univ-primary);"></i> ${ut('modalCareersTitle')}</h4>
                <div style="background:rgba(16,185,129,0.08); border:1px solid rgba(16,185,129,0.25); border-radius:10px; padding:12px; font-size:0.88rem; color:var(--primary-text); line-height:1.5;">
                    ${dept.careerFields || ''}
                </div>
            </div>

            <div style="margin-bottom:20px;">
                <h4 style="margin:0 0 8px; font-size:0.95rem;"><i class="fas fa-map-marker-alt" style="color:var(--univ-primary);"></i> ${ut('modalUnisTitle')}</h4>
                <ul style="list-style:none; padding:0; margin:0; font-size:0.88rem;">
                    ${univListHtml}
                </ul>
            </div>

            <div style="display:flex; gap:10px; justify-content:flex-end;">
                <a href="${gradeHref}" class="calc-btn-primary" style="text-decoration:none; padding:10px 20px; font-size:0.88rem;">
                    <i class="fas fa-book-reader"></i> ${ut('modalCta')}
                </a>
            </div>
        `;

        modalBackdrop.style.display = 'flex';
    }

    if (modalClose) {
        modalClose.addEventListener('click', () => {
            openDeptId = null;
            modalBackdrop.style.display = 'none';
        });
    }
    if (modalBackdrop) {
        modalBackdrop.addEventListener('click', (e) => {
            if (e.target === modalBackdrop) {
                openDeptId = null;
                modalBackdrop.style.display = 'none';
            }
        });
    }

    function resetFilters() {
        if (scoreInput) scoreInput.value = '';
        if (branchSelect) branchSelect.value = 'all';
        if (citySelect) citySelect.value = 'all';
        if (searchInput) searchInput.value = '';
        currentScore = null;
        currentBranch = 'all';
        currentCity = 'all';
        currentCategory = 'all';
        searchQuery = '';
        visibleLimit = 60;
        categoryPills.forEach(p => p.classList.toggle('active', p.getAttribute('data-cat') === 'all'));
        renderDepartments();
    }

    if (applyBtn) {
        applyBtn.addEventListener('click', () => {
            const rawVal = scoreInput ? parseFloat(scoreInput.value) : NaN;
            currentScore = !isNaN(rawVal) ? rawVal : null;
            if (branchSelect) currentBranch = branchSelect.value;
            if (citySelect) currentCity = citySelect.value;
            visibleLimit = 60;
            renderDepartments();
        });
    }

    if (resetBtn) {
        resetBtn.addEventListener('click', resetFilters);
    }

    if (scoreInput) {
        scoreInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                if (applyBtn) applyBtn.click();
            }
        });
    }

    if (branchSelect) {
        branchSelect.addEventListener('change', () => {
            currentBranch = branchSelect.value;
            visibleLimit = 60;
            renderDepartments();
        });
    }

    if (citySelect) {
        citySelect.addEventListener('change', () => {
            currentCity = citySelect.value;
            visibleLimit = 60;
            renderDepartments();
        });
    }

    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            searchQuery = e.target.value;
            visibleLimit = 60;
            renderDepartments();
        });
    }

    categoryPills.forEach(pill => {
        pill.addEventListener('click', () => {
            categoryPills.forEach(p => p.classList.remove('active'));
            pill.classList.add('active');
            currentCategory = pill.getAttribute('data-cat') || 'all';
            visibleLimit = 60;
            renderDepartments();
        });
    });

    document.addEventListener('click', (e) => {
        const link = e.target && e.target.closest ? e.target.closest('a[href*="grade.html?pola=univ"]') : null;
        if (!link || !dataStore || typeof dataStore.setStudentUnivSelection !== 'function') return;
        try {
            const url = new URL(link.getAttribute('href'), window.location.origin);
            const deptId = url.searchParams.get('dept') || '';
            const uniId = url.searchParams.get('uni') || '';
            if (deptId) {
                dataStore.setStudentUnivSelection({ uniId, deptId, stage: '' });
            }
        } catch (err) {}
    });

    applyUniversityTranslations();
});
