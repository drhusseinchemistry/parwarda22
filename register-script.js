// =========================================================================
// Register Page Controller — Connected to Cloudflare Worker POST /register
// Supports 5 languages (ku_ba, ku_so, ar, en, syr) + explicit required language
// =========================================================================
document.addEventListener('DOMContentLoaded', () => {
    const savedTheme = localStorage.getItem('userTheme') || localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);

    function normLang(raw, fb = 'ku_ba') {
        if (typeof window.normalizeLangCode === 'function') return window.normalizeLangCode(raw, fb);
        const s = String(raw || '').trim().toLowerCase();
        if (s === 'ku_ba' || s === 'ku_so' || s === 'ar' || s === 'en' || s === 'syr') return s;
        return fb;
    }

    function safeSetLS(key, value) {
        if (typeof window.safeLocalStorageSet === 'function') {
            return window.safeLocalStorageSet(key, value);
        }
        try {
            localStorage.setItem(key, value);
            return true;
        } catch (e) {
            return false;
        }
    }

    function getActiveLang() {
        try {
            const stored = localStorage.getItem('userLanguage') || localStorage.getItem('app_active_language');
            if (stored) return normLang(stored, 'ku_ba');
        } catch (e) {}
        return 'ku_ba';
    }

    const R_UI = {
        ku_ba: {
            pageTitle: 'دروستکرنا هەژمارێ (Register) | پەروەردە و فێربوون',
            title: 'دروستکرنا هەژمارێ (Register)',
            subtitle: 'وەک قوتابی یان مامۆستا خۆ تۆمار بکە دا هەموو تایبەتمەندییان بکاربینی',
            lblFullname: 'ناڤێ تەمام (Full Name)',
            phFullname: 'بۆ نموونە: ئەحمەد حسێن عەلی',
            lblUsername: 'یوزەرنەیم (Username)',
            phUsername: 'بۆ نموونە: ahmed_99',
            lblPassword: 'پاسوۆرد (Password)',
            lblRole: 'جۆرێ هەژمارێ هەلبژێرە:',
            studentTitle: 'قوتابی (Student)',
            studentDesc: 'وانە، پسیار و نیشانکرن',
            teacherTitle: 'مامۆستا (Teacher)',
            teacherDesc: 'بەلاڤکرنا وانە و فایلان',
            lblSpecialty: 'پسپۆریا تە (Specialty)',
            phSpecialty: 'بۆ نموونە: کیمیا، فیزیا، دەرمانزانی...',
            lblScope: 'ل کیژ قۆناغ یان بەشێ دەرسی دبێژی؟ (ئەدمین دێ پەسەند کەت)',
            lblSchool: 'قوتابخانە',
            lblUniversity: 'زانکۆ',
            lblInstitute: 'پەیمانگا',
            lblGrades: 'پۆلێن قوتابخانێ هەلبژێرە:',
            lblUnivDepts: 'بەشێ زانکۆیێ هەلبژێرە (ئێکەم جار زانکۆ پاش بەش):',
            lblInstDepts: 'بەشێ پەیمانگایێ هەلبژێرە (ئێکەم جار پەیمانگا پاش بەش):',
            lblStages: 'مەرحەلە (قۆناغێن زانکۆ/پەیمانگا):',
            stagePrefix: 'مەرحەلا',
            lblLang: 'زمانێ خواندنێ / وانەگۆتنێ (پێدڤیە)',
            langPh: '-- زمانێ خۆ هەلبژێرە --',
            lblAvatarTitle: 'وێنێ پرۆفایلێ هەلبژێرە',
            lblAvatarSub: 'ئاڤاتار و لوگۆیێن تایبەت ب ڕۆڵێ تە',
            avatarRandom: 'عەشوایی',
            avatarUpload: 'ئەپلۆد',
            submitText: 'دروستکرنا هەژمارێ (Register)',
            submitting: 'دروستکرنا هەژمارێ...',
            haveAccount: 'هەژمارا تە یا هەی؟',
            loginLink: 'ل ڤێرە بچۆ ژوور (Login)',
            backHome: 'زڤرین بۆ لاپەڕێ سەرەکی',
            errRequired: 'تکایە ناڤێ تەمام، یوزەرنەیم و پاسوۆردی بنڤیسە.',
            errLangReq: 'تکایە زمانێ خۆ یێ خواندنێ یان وانەگۆتنێ هەلبژێرە!',
            errScopeReq: 'تکایە ب لایێ کەم پۆلەکێ یان بەشەکێ زانکۆ/پەیمانگایێ هەلبژێرە.',
            lblStudentGrades: 'پۆلێن خواندنێ هەلبژێرە (قۆناغا خۆ دیار بکە):',
            studentGradesHint: 'دەمێ قۆناغا ١٠ تا ١٢ هەلبژێری، دیار بکە علمی یان وێژەیی.',
            lblStudentUnivScope: 'تە چ زانکۆ یان پەیمانگا، چ بەش، و چەند مەرحەلە دڤێن؟',
            lblStuUnivDepts: 'زانکۆ و بەشێ خۆ هەلبژێرە (ئێکەم جار زانکۆ پاش بەش):',
            lblStuInstDepts: 'پەیمانگا و بەشێ خۆ هەلبژێرە (ئێکەم جار پەیمانگا پاش بەش):',
            lblStuStages: 'چەند مەرحەلە دڤێن؟ (مەرحەلێن خۆ هەلبژێرە):',
            allStagesBtn: 'هەمی مەرحەلە',
            errStudentUnivDeptReq: 'تکایە زانکۆ یان پەیمانگایەکێ و بەشێ خۆ هەلبژێرە!',
            errStudentStageReq: 'تکایە ب لایێ کەم مەرحەلەکێ هەلبژێرە!',
            branchQuestion: 'تە بەشێ زانستی (علمی) دڤێت یان وێژەیی؟',
            branchSci: 'علمی (زانستی)',
            branchLit: 'وێژەیی',
            branchAllSci: 'هەمی علمی',
            branchAllLit: 'هەمی وێژەیی',
            errBranchReq: 'تکایە بۆ پۆلا ١٠ تا ١٢ هەلبژێرە: علمی یان وێژەیی!',
            errUsernameExists: 'ئەڤ یوزەرنەیمە بەری نوکە هاتیە بکارئینان! تکایە ناڤەکێ دی بنڤیسە یان ئێک ژ پێشنیاران هەلبژێرە.',
            suggestUsernamePrefix: 'پێشنیار بۆ یوزەرنەیمی:',
            errServerDown: 'سیستەمێ سێرڤەری ئامادە نینە.',
            errRegisterFail: 'دروستکرنا هەژمارێ سەرنەگرت.',
            successTeacher: 'هەژمار هاتە دروستکرن! ئەدمین دێ داخوازییا تە و پۆل/بەشێن تە پەسەند کەت دا بشێی بابەتان بەلاڤ بکەی.',
            successStudent: 'هەژمار هاتە دروستکرن! تو دشێی ڕاستەوخۆ هەمی تشتان ببینی.'
        },
        ku_so: {
            pageTitle: 'دروستکردنی هەژمار (Register) | پەروەردە و فێربوون',
            title: 'دروستکردنی هەژمار (Register)',
            subtitle: 'وەک قوتابی یان مامۆستا خۆت تۆمار بکە بۆ بەکارهێنانی هەموو تایبەتمەندییەکان',
            lblFullname: 'ناوی تەواو (Full Name)',
            phFullname: 'بۆ نموونە: ئەحمەد حسێن عەلی',
            lblUsername: 'ناوی بەکارهێنەر (Username)',
            phUsername: 'بۆ نموونە: ahmed_99',
            lblPassword: 'وشەی نهێنی (Password)',
            lblRole: 'جۆری هەژمار هەڵبژێرە:',
            studentTitle: 'قوتابی (Student)',
            studentDesc: 'وانە، پرسیار و نیشانکردن',
            teacherTitle: 'مامۆستا (Teacher)',
            teacherDesc: 'بڵاوکردنەوەی وانە و فایل',
            lblSpecialty: 'پسپۆڕیت (Specialty)',
            phSpecialty: 'بۆ نموونە: کیمیا، فیزیا، دەرمانسازی...',
            lblScope: 'لە کام قۆناغ یان بەش دەرس دەڵێیتەوە؟ (ئەدمین پەسەندی دەکات)',
            lblSchool: 'قوتابخانە',
            lblUniversity: 'زانکۆ',
            lblInstitute: 'پەیمانگا',
            lblGrades: 'پۆلەکانی قوتابخانە هەڵبژێرە:',
            lblUnivDepts: 'بەشی زانکۆ هەڵبژێرە (یەکەم جار زانکۆ پاشان بەش):',
            lblInstDepts: 'بەشی پەیمانگا هەڵبژێرە (یەکەم جار پەیمانگا پاشان بەش):',
            lblStages: 'قۆناغەکان (زانکۆ/پەیمانگا):',
            stagePrefix: 'قۆناغی',
            lblLang: 'زمانی خوێندن / وانەوتنەوە (پێویستە)',
            langPh: '-- زمانەکەت هەڵبژێرە --',
            lblAvatarTitle: 'وێنەی پرۆفایل هەڵبژێرە',
            lblAvatarSub: 'ئاڤاتار و لۆگۆی تایبەت بە ڕۆڵەکەت',
            avatarRandom: 'هەڕەمەکی',
            avatarUpload: 'بارکردن',
            submitText: 'دروستکردنی هەژمار (Register)',
            submitting: 'دروستکردنی هەژمار...',
            haveAccount: 'هەژمارت هەیە؟',
            loginLink: 'لێرەوە بچۆ ژوورەوە (Login)',
            backHome: 'گەڕانەوە بۆ پەڕەی سەرەکی',
            errRequired: 'تکایە ناوی تەواو، ناوی بەکارهێنەر و وشەی نهێنی بنووسە.',
            errLangReq: 'تکایە زمانی خوێندن یان وانەوتنەوە هەڵبژێرە!',
            errScopeReq: 'تکایە لانیکەم پۆلێک یان بەشێکی زانکۆ/پەیمانگا هەڵبژێرە.',
            lblStudentGrades: 'پۆلەکانی خوێندن هەڵبژێرە (قۆناغەکەت دیاری بکە):',
            studentGradesHint: 'کاتێک قۆناغی ١٠ تا ١٢ هەڵدەبژێریت، دیاری بکە زانستی یان وێژەیی.',
            lblStudentUnivScope: 'کام زانکۆ یان پەیمانگا، کام بەش، و چەند قۆناغت دەوێت؟',
            lblStuUnivDepts: 'زانکۆ و بەشەکەت هەڵبژێرە (یەکەم جار زانکۆ پاشان بەش):',
            lblStuInstDepts: 'پەیمانگا و بەشەکەت هەڵبژێرە (یەکەم جار پەیمانگا پاشان بەش):',
            lblStuStages: 'چەند قۆناغت دەوێت؟ (قۆناغەکانت هەڵبژێرە):',
            allStagesBtn: 'هەموو قۆناغەکان',
            errStudentUnivDeptReq: 'تکایە زانکۆ یان پەیمانگایەک و بەشەکەت هەڵبژێرە!',
            errStudentStageReq: 'تکایە لانیکەم قۆناغێک هەڵبژێرە!',
            branchQuestion: 'بەشی زانستی (علمی) دەتەوێت یان وێژەیی؟',
            branchSci: 'زانستی (علمی)',
            branchLit: 'وێژەیی',
            branchAllSci: 'هەمووی زانستی',
            branchAllLit: 'هەمووی وێژەیی',
            errBranchReq: 'تکایە بۆ پۆلی ١٠ تا ١٢ هەڵبژێرە: زانستی یان وێژەیی!',
            errUsernameExists: 'ئەم ناوی بەکارهێنەرە پێشتر بەکارهاتووە! تکایە ناوێکی تر بنووسە یان پێشنیارێک هەڵبژێرە.',
            suggestUsernamePrefix: 'پێشنیار بۆ ناوی بەکارهێنەر:',
            errServerDown: 'سیستەمی سێرڤەر ئامادە نییە.',
            errRegisterFail: 'دروستکردنی هەژمار سەرکەوتوو نەبوو.',
            successTeacher: 'هەژمار دروستکرا! ئەدمین داواکاری و پۆل/بەشەکانت پەسەند دەکات بۆ ئەوەی بتوانیت بابەت بڵاو بکەیتەوە.',
            successStudent: 'هەژمار دروستکرا! دەتوانیت ڕاستەوخۆ هەموو شتەکان ببینیت.'
        },
        ar: {
            pageTitle: 'إنشاء حساب جديد (Register) | منصة التعليم',
            title: 'إنشاء حساب جديد (Register)',
            subtitle: 'سجّل كطالب أو أستاذ للوصول إلى جميع الدروس والميزات',
            lblFullname: 'الاسم الكامل (Full Name)',
            phFullname: 'مثال: أحمد حسين علي',
            lblUsername: 'اسم المستخدم (Username)',
            phUsername: 'مثال: ahmed_99',
            lblPassword: 'كلمة المرور (Password)',
            lblRole: 'اختر نوع الحساب:',
            studentTitle: 'طالب (Student)',
            studentDesc: 'دروس، أسئلة واختبارات',
            teacherTitle: 'أستاذ (Teacher)',
            teacherDesc: 'نشر الدروس والملفات',
            lblSpecialty: 'التخصص (Specialty)',
            phSpecialty: 'مثال: كيمياء، فيزياء، صيدلة...',
            lblScope: 'في أي مرحلة أو قسم تدرّس؟ (يعتمدها المشرف)',
            lblSchool: 'مدرسة',
            lblUniversity: 'جامعة',
            lblInstitute: 'معهد',
            lblGrades: 'اختر الصفوف المدرسية:',
            lblUnivDepts: 'اختر قسم الجامعة (اختر الجامعة ثم القسم):',
            lblInstDepts: 'اختر قسم المعهد (اختر المعهد ثم القسم):',
            lblStages: 'المراحل الدراسية (جامعة/معهد):',
            stagePrefix: 'المرحلة',
            lblLang: 'لغة الدراسة / التدريس (إلزامي)',
            langPh: '-- اختر اللغة --',
            lblAvatarTitle: 'اختر صورة الملف الشخصي',
            lblAvatarSub: 'صور وشعارات مخصصة لدورك',
            avatarRandom: 'عشوائي',
            avatarUpload: 'رفع صورة',
            submitText: 'إنشاء الحساب (Register)',
            submitting: 'جاري إنشاء الحساب...',
            haveAccount: 'لديك حساب بالفعل؟',
            loginLink: 'سجّل الدخول من هنا (Login)',
            backHome: 'العودة إلى الصفحة الرئيسية',
            errRequired: 'يرجى إدخال الاسم الكامل واسم المستخدم وكلمة المرور.',
            errLangReq: 'يرجى اختيار لغة الدراسة أو التدريس!',
            errScopeReq: 'يرجى اختيار صف دراسي واحد أو قسم جامعي على الأقل.',
            lblStudentGrades: 'اختر الصفوف الدراسية (حدد مرحلتك):',
            studentGradesHint: 'عند اختيار الصف 10 إلى 12، حدد العلمي أو الأدبي.',
            lblStudentUnivScope: 'أي جامعة أو معهد، وأي قسم، وكم مرحلة تريد؟',
            lblStuUnivDepts: 'اختر الجامعة والقسم (اختر الجامعة ثم القسم):',
            lblStuInstDepts: 'اختر المعهد والقسم (اختر المعهد ثم القسم):',
            lblStuStages: 'كم مرحلة تريد؟ (اختر المراحل):',
            allStagesBtn: 'كل المراحل',
            errStudentUnivDeptReq: 'يرجى اختيار جامعة أو معهد والقسم الخاص بك!',
            errStudentStageReq: 'يرجى اختيار مرحلة واحدة على الأقل!',
            branchQuestion: 'هل تريد الفرع العلمي أم الأدبي؟',
            branchSci: 'علمي',
            branchLit: 'أدبي',
            branchAllSci: 'الكل علمي',
            branchAllLit: 'الكل أدبي',
            errBranchReq: 'يرجى اختيار العلمي أو الأدبي للصفوف من 10 إلى 12!',
            errUsernameExists: 'اسم المستخدم هذا مستخدم بالفعل! يرجى اختيار اسم آخر أو أحد الاقتراحات.',
            suggestUsernamePrefix: 'اقتراحات لاسم المستخدم:',
            errServerDown: 'نظام الخادم غير جاهز حالياً.',
            errRegisterFail: 'تعذّر إنشاء الحساب.',
            successTeacher: 'تم إنشاء الحساب! سيقوم المشرف بالموافقة على طلبك وصفوفك لتتمكن من النشر.',
            successStudent: 'تم إنشاء الحساب بنجاح! يمكنك الآن تصفح جميع الدروس.'
        },
        en: {
            pageTitle: 'Create Account (Register) | Education & Learning',
            title: 'Create Account (Register)',
            subtitle: 'Register as a student or teacher to access all platform features',
            lblFullname: 'Full Name',
            phFullname: 'e.g. Ahmed Hussein Ali',
            lblUsername: 'Username',
            phUsername: 'e.g. ahmed_99',
            lblPassword: 'Password',
            lblRole: 'Choose account role:',
            studentTitle: 'Student',
            studentDesc: 'Lessons, quizzes & progress',
            teacherTitle: 'Teacher',
            teacherDesc: 'Publish lessons & materials',
            lblSpecialty: 'Your Specialty',
            phSpecialty: 'e.g. Chemistry, Physics, Pharmacy...',
            lblScope: 'Which stages or departments do you teach? (Admin will approve)',
            lblSchool: 'School',
            lblUniversity: 'University',
            lblInstitute: 'Institute',
            lblGrades: 'Select school grades:',
            lblUnivDepts: 'Select university department (pick university then department):',
            lblInstDepts: 'Select institute department (pick institute then department):',
            lblStages: 'University / Institute stages:',
            stagePrefix: 'Stage',
            lblLang: 'Study / Teaching Language (Required)',
            langPh: '-- Choose Language --',
            lblAvatarTitle: 'Choose Profile Avatar',
            lblAvatarSub: 'Avatars & badges tailored to your role',
            avatarRandom: 'Random',
            avatarUpload: 'Upload',
            submitText: 'Create Account (Register)',
            submitting: 'Creating account...',
            haveAccount: 'Already have an account?',
            loginLink: 'Sign in here (Login)',
            backHome: 'Back to Home Page',
            errRequired: 'Please enter full name, username, and password.',
            errLangReq: 'Please select your study or teaching language!',
            errScopeReq: 'Please select at least one grade or university/institute department.',
            lblStudentGrades: 'Select your study grade(s):',
            studentGradesHint: 'When selecting Grades 10–12, choose Scientific or Literary.',
            lblStudentUnivScope: 'Which university or institute, department, and stages do you want?',
            lblStuUnivDepts: 'Select your university & department (university then department):',
            lblStuInstDepts: 'Select your institute & department (institute then department):',
            lblStuStages: 'How many stages do you want? (Select stages):',
            allStagesBtn: 'All Stages',
            errStudentUnivDeptReq: 'Please select a university or institute and department!',
            errStudentStageReq: 'Please select at least one stage!',
            branchQuestion: 'Do you want Scientific or Literary?',
            branchSci: 'Scientific',
            branchLit: 'Literary',
            branchAllSci: 'All Scientific',
            branchAllLit: 'All Literary',
            errBranchReq: 'Please choose Scientific or Literary for Grades 10–12!',
            errUsernameExists: 'This username is already taken! Please enter another or pick a suggestion below.',
            suggestUsernamePrefix: 'Suggested usernames:',
            errServerDown: 'Server system is unavailable.',
            errRegisterFail: 'Account registration failed.',
            successTeacher: 'Account created! The admin will approve your teacher request and assigned grades/departments.',
            successStudent: 'Account created! You can now explore all lessons right away.'
        },
        syr: {
            pageTitle: 'ܒܪܝܬܐ ܕܚܫܒܘܢܐ (Register) | ܬܪܒܝܬܐ ܘܝܘܠܦܢܐ',
            title: 'ܒܪܝܬܐ ܕܚܫܒܘܢܐ (Register)',
            subtitle: 'ܟܬܘܒ ܫܡܟ ܐܝܟ ܝܠܘܦܐ ܐܘ ܡܠܦܢܐ ܠܡܦܠܚܘ ܟܠܗܘܢ ܡܠܘܐ̈ܐ',
            lblFullname: 'ܫܡܐ ܡܫܠܡܢܐ (Full Name)',
            phFullname: 'ܐܝܟ: ܐܚܡܕ ܚܣܝܢ',
            lblUsername: 'ܫܡܐ ܕܡܦܠܚܢܐ (Username)',
            phUsername: 'ܐܝܟ: ahmed_99',
            lblPassword: 'ܡܠܬܐ ܕܥܒܪܐ (Password)',
            lblRole: 'ܓܒܝ ܐܕܫܐ ܕܚܫܒܘܢܐ:',
            studentTitle: 'ܝܠܘܦܐ (Student)',
            studentDesc: 'ܗܪ̈ܓܐ، ܫܘܐܠ̈ܐ ܘܒܘܚܪ̈ܢܐ',
            teacherTitle: 'ܡܠܦܢܐ (Teacher)',
            teacherDesc: 'ܦܪܣܬܐ ܕܗܪ̈ܓܐ ܘܦܝܠ̈ܐ',
            lblSpecialty: 'ܡܬܚܡܢܘܬܟ (Specialty)',
            phSpecialty: 'ܐܝܟ: ܟܝܡܝܐ، ܦܝܙܝܐ...',
            lblScope: 'ܒܐܝܢܐ ܣܕܪܐ ܐܘ ܦܣܘܩܐ ܡܠܦܬ؟ (ܡܕܒܪܢܐ ܒܕ ܡܩܒܠ)',
            lblSchool: 'ܒܝܬ ܣܦܪܐ',
            lblUniversity: 'ܒܝܬ ܨܘܒܐ',
            lblInstitute: 'ܡܕܪܫܬܐ',
            lblGrades: 'ܓܒܝ ܣܕܪ̈ܐ ܕܒܝܬ ܣܦܪܐ:',
            lblUnivDepts: 'ܓܒܝ ܦܣܘܩܐ ܕܒܝܬ ܨܘܒܐ:',
            lblInstDepts: 'ܓܒܝ ܦܣܘܩܐ ܕܡܕܪܫܬܐ:',
            lblStages: 'ܫܘܝ̈ܐ (ܒܝܬ ܨܘܒܐ / ܡܕܪܫܬܐ):',
            stagePrefix: 'ܫܘܝܐ',
            lblLang: 'ܠܫܢܐ ܕܝܘܠܦܢܐ / ܡܠܦܢܘܬܐ (ܐܠܨܝܐ)',
            langPh: '-- ܓܒܝ ܠܫܢܟ --',
            lblAvatarTitle: 'ܓܒܝ ܨܘܪܬܐ ܕܦܪܘܦܝܠ',
            lblAvatarSub: 'ܨܘܪ̈ܬܐ ܕܠܚܡܢ ܠܕܪܓܟ',
            avatarRandom: 'ܒܓܕܫܐ',
            avatarUpload: 'ܐܣܩ',
            submitText: 'ܒܪܝ ܚܫܒܘܢܐ (Register)',
            submitting: 'ܒܪܝܐ ܕܚܫܒܘܢܐ...',
            haveAccount: 'ܐܝܬ ܠܟ ܚܫܒܘܢܐ؟',
            loginLink: 'ܥܘܠ ܡܢ ܗܪܟܐ (Login)',
            backHome: 'ܗܦܘܟ ܠܦܐܬܐ ܪܝܫܝܬܐ',
            errRequired: 'ܒܒܥܘ ܟܬܘܒ ܫܡܐ ܡܫܠܡܢܐ، ܫܡܐ ܕܡܦܠܚܢܐ ܘܡܠܬܐ ܕܥܒܪܐ.',
            errLangReq: 'ܒܒܥܘ ܓܒܝ ܠܫܢܐ ܕܝܘܠܦܢܐ ܐܘ ܡܠܦܢܘܬܐ!',
            errScopeReq: 'ܒܒܥܘ ܓܒܝ ܚܕ ܣܕܪܐ ܐܘ ܦܣܘܩܐ ܒܨܝܪ.',
            lblStudentGrades: 'ܓܒܝ ܣܕܪ̈ܐ ܕܝܘܠܦܢܟ:',
            studentGradesHint: 'ܟܕ ܓܒܝܬ ܣܕܪܐ 10 ܥܕܡܐ 12، ܓܒܝ ܝܘܠܦܢܝܐ (علمي) ܐܘ ܣܦܪܝܐ (وێژەیی).',
            lblStudentUnivScope: 'ܐܝܢܐ ܒܝܬ ܨܘܒܐ ܐܘ ܡܕܪܫܬܐ، ܐܝܢܐ ܦܣܘܩܐ، ܘܟܡܐ ܫܘܝ̈ܐ ܒܥܝܬ؟',
            lblStuUnivDepts: 'ܓܒܝ ܒܝܬ ܨܘܒܐ ܘܦܣܘܩܐ:',
            lblStuInstDepts: 'ܓܒܝ ܡܕܪܫܬܐ ܘܦܣܘܩܐ:',
            lblStuStages: 'ܟܡܐ ܫܘܝ̈ܐ ܒܥܝܬ؟ (ܓܒܝ ܫܘܝ̈ܐ):',
            allStagesBtn: 'ܟܠ ܫܘܝ̈ܐ',
            errStudentUnivDeptReq: 'ܒܒܥܘ ܓܒܝ ܒܝܬ ܨܘܒܐ ܐܘ ܡܕܪܫܬܐ ܘܦܣܘܩܐ!',
            errStudentStageReq: 'ܒܒܥܘ ܓܒܝ ܚܕ ܫܘܝܐ ܒܨܝܪ!',
            branchQuestion: 'ܒܥܝܬ ܝܘܠܦܢܝܐ (علمي) ܐܘ ܣܦܪܝܐ (وێژەیی)؟',
            branchSci: 'ܝܘܠܦܢܝܐ (علمي)',
            branchLit: 'ܣܦܪܝܐ (وێژەیی)',
            branchAllSci: 'ܟܠܗܘܢ علمي',
            branchAllLit: 'ܟܠܗܘܢ وێژەیی',
            errBranchReq: 'ܒܒܥܘ ܓܒܝ علمي ܐܘ وێژەیی ܠܣܕܪ̈ܐ 10–12!',
            errUsernameExists: 'ܗܢܐ ܫܡܐ ܕܡܦܠܚܢܐ ܐܝܬ ܡܢ ܩܕܝܡ! ܒܒܥܘ ܓܒܝ ܫܡܐ ܐܚܪܢܐ.',
            suggestUsernamePrefix: 'ܡܦܠܚܢ̈ܐ ܡܚܫܒ̈ܐ:',
            errServerDown: 'ܣܝܪܒܪ ܠܐ ܡܛܝܒܐ ܝܠܗ.',
            errRegisterFail: 'ܒܪܝܬܐ ܕܚܫܒܘܢܐ ܠܐ ܡܬܡܨܝܬܐ ܝܠܗ.',
            successTeacher: 'ܚܫܒܘܢܐ ܐܬܒܪܝ! ܡܕܒܪܢܐ ܒܕ ܡܩܒܠ ܒܥܘܬܟ ܘܣܕܪ̈ܝܟ.',
            successStudent: 'ܚܫܒܘܢܐ ܐܬܒܪܝ ܒܡܢܬܘܬܐ! ܡܨܝܬ ܕܚܙܝܬ ܟܠ ܗܪ̈ܓܐ.'
        }
    };

    function rt(key) {
        const lang = getActiveLang();
        const dict = R_UI[lang] || R_UI.ku_ba;
        return dict[key] !== undefined ? dict[key] : R_UI.ku_ba[key];
    }

    const registerForm = document.getElementById('register-form');
    const regPasswordInput = document.getElementById('password');
    const regTogglePasswordBtn = document.getElementById('reg-toggle-password');
    if (regPasswordInput && regTogglePasswordBtn) {
        regTogglePasswordBtn.addEventListener('click', () => {
            const revealed = regPasswordInput.classList.toggle('is-revealed');
            const icon = regTogglePasswordBtn.querySelector('i');
            if (icon) {
                icon.className = revealed ? 'fas fa-eye-slash' : 'fas fa-eye';
            }
        });
    }
    const registerError = document.getElementById('register-error');
    const regUsernameSuggest = document.getElementById('reg-username-suggest');
    const registerSuccess = document.getElementById('register-success');
    const cardStudent = document.getElementById('reg-card-student');
    const cardTeacher = document.getElementById('reg-card-teacher');
    const teacherMetaGroup = document.getElementById('teacher-meta-group');
    const subjectFieldWrap = document.getElementById('subject-field-wrap');
    const studentScopeWrap = document.getElementById('student-scope-wrap');
    const regStudentGradesList = document.getElementById('reg-student-grades-list');
    const teacherScopeWrap = document.getElementById('teacher-scope-wrap');
    const regHighBranchWrap = document.getElementById('reg-high-branch-wrap');
    const regInstSchool = document.getElementById('reg-inst-school');
    const regInstUniversity = document.getElementById('reg-inst-university');
    const regInstInstitute = document.getElementById('reg-inst-institute');
    const regSchoolGradesWrap = document.getElementById('reg-school-grades-wrap');
    const regSchoolGradesList = document.getElementById('reg-school-grades-list');
    const regUniversityDeptsWrap = document.getElementById('reg-university-depts-wrap');
    const regUniversityDeptsList = document.getElementById('reg-university-depts-list');
    const regInstituteDeptsWrap = document.getElementById('reg-institute-depts-wrap');
    const regInstituteDeptsList = document.getElementById('reg-institute-depts-list');
    const regStagesWrap = document.getElementById('reg-stages-wrap');
    const regStagesList = document.getElementById('reg-stages-list');
    const regStudentUnivScope = document.getElementById('reg-student-univ-scope');
    const regStuInstUniversity = document.getElementById('reg-stu-inst-university');
    const regStuInstInstitute = document.getElementById('reg-stu-inst-institute');
    const regStuUniversityDeptsWrap = document.getElementById('reg-stu-university-depts-wrap');
    const regStuUniversityDeptsList = document.getElementById('reg-stu-university-depts-list');
    const regStuInstituteDeptsWrap = document.getElementById('reg-stu-institute-depts-wrap');
    const regStuInstituteDeptsList = document.getElementById('reg-stu-institute-depts-list');
    const regStuStagesWrap = document.getElementById('reg-stu-stages-wrap');
    const regStuStagesList = document.getElementById('reg-stu-stages-list');
    const teacherSubjectInput = document.getElementById('teacher_subject');
    const teacherDialectInput = document.getElementById('teacher_dialect');
    const usernameInputEl = document.getElementById('username');
    const regAvatarPreview = document.getElementById('reg-avatar-preview');
    const regAvatarGallery = document.getElementById('reg-avatar-gallery');
    const regAvatarRandomBtn = document.getElementById('reg-avatar-random-btn');
    const regAvatarUpload = document.getElementById('reg-avatar-upload');
    const regLangSelect = document.getElementById('reg-lang-select');

    let selectedAvatarUrl = window.AvatarPresets ? window.AvatarPresets.getDefaultAvatar('student') : '';
    let hasCustomUploadedAvatar = false;
    const regBranchSelections = {};

    let regUnivPicker = null;
    let regInstPicker = null;
    let regStuUnivPicker = null;
    let regStuInstPicker = null;

    function getLocalizedGradeLabel(g) {
        const ds = window.EducationalData;
        const lang = getActiveLang();
        if (ds && typeof ds.getLocalizedGradeName === 'function') {
            return ds.getLocalizedGradeName(g.id, lang);
        }
        return g.shortName || g.name || String(g.id);
    }

    function renderStagesCheckboxes() {
        if (!regStagesList) return;
        const prevChecked = new Set(Array.from(regStagesList.querySelectorAll('.reg-stage-cb:checked')).map(cb => cb.value));
        const hasPrev = regStagesList.querySelectorAll('.reg-stage-cb').length > 0;
        const selDepts = [
            ...(regUnivPicker ? regUnivPicker.getSelected() : []),
            ...(regInstPicker ? regInstPicker.getSelected() : [])
        ];
        const ds = window.EducationalData;
        let maxStages = 4;
        if (selDepts.length > 0 && ds && typeof ds.getDepartmentStageCount === 'function') {
            maxStages = Math.max(...selDepts.map(id => ds.getDepartmentStageCount(id)));
            if (!maxStages || maxStages < 1) maxStages = 4;
        }
        const stageNums = Array.from({ length: maxStages }, (_, idx) => String(idx + 1));
        regStagesList.innerHTML = stageNums.map(st => {
            const isChecked = hasPrev ? prevChecked.has(st) : true;
            return `
                <label style="display:inline-flex; align-items:center; gap:4px; padding:4px 9px; border-radius:7px; border:1px solid var(--border-color); background:var(--surface-color); font-size:0.76rem; cursor:pointer;">
                    <input type="checkbox" class="reg-stage-cb" value="${st}" ${isChecked ? 'checked' : ''}>
                    <span>${rt('stagePrefix')} ${st}</span>
                </label>
            `;
        }).join('');
    }

    function renderStudentStagesCheckboxes() {
        if (!regStuStagesList) return;
        const prevChecked = new Set(Array.from(regStuStagesList.querySelectorAll('.reg-stu-stage-cb:checked')).map(cb => cb.value));
        const hasPrev = regStuStagesList.querySelectorAll('.reg-stu-stage-cb').length > 0;
        const selDepts = [
            ...(regStuInstUniversity && regStuInstUniversity.checked && regStuUnivPicker ? regStuUnivPicker.getSelected() : []),
            ...(regStuInstInstitute && regStuInstInstitute.checked && regStuInstPicker ? regStuInstPicker.getSelected() : [])
        ];
        const ds = window.EducationalData;
        let maxStages = 4;
        if (selDepts.length > 0 && ds && typeof ds.getDepartmentStageCount === 'function') {
            maxStages = Math.max(...selDepts.map(id => ds.getDepartmentStageCount(id)));
            if (!maxStages || maxStages < 1) maxStages = 4;
        }
        const stageNums = Array.from({ length: maxStages }, (_, idx) => String(idx + 1));
        regStuStagesList.innerHTML = stageNums.map(st => {
            const isChecked = hasPrev ? prevChecked.has(st) : st === '1';
            return `
                <label style="display:inline-flex; align-items:center; gap:4px; padding:4px 9px; border-radius:7px; border:1px solid var(--border-color); background:var(--surface-color); font-size:0.76rem; cursor:pointer;">
                    <input type="checkbox" class="reg-stu-stage-cb" value="${st}" ${isChecked ? 'checked' : ''}>
                    <span>${rt('stagePrefix')} ${st}</span>
                </label>
            `;
        }).join('') + `
            <button type="button" id="reg-stu-all-stages-btn" style="padding:4px 10px; border-radius:7px; border:1px solid rgba(22,163,74,0.4); background:rgba(22,163,74,0.1); color:#15803d; font-family:inherit; font-size:0.74rem; font-weight:700; cursor:pointer;">
                ${rt('allStagesBtn')}
            </button>
        `;
        const allBtn = document.getElementById('reg-stu-all-stages-btn');
        if (allBtn) {
            allBtn.addEventListener('click', () => {
                regStuStagesList.querySelectorAll('.reg-stu-stage-cb').forEach(cb => { cb.checked = true; });
            });
        }
    }

    function syncStudentUnivScopeVisibility(scrollIntoViewIfNewlyShown = false) {
        if (!regStudentGradesList || !regStudentUnivScope) return;
        const checkedGrades = Array.from(regStudentGradesList.querySelectorAll('.reg-student-grade-cb:checked')).map(cb => String(cb.value));
        const roleRadio = document.querySelector('input[name="role"]:checked');
        const isStudent = !roleRadio || roleRadio.value === 'student';
        const showScope = isStudent && checkedGrades.includes('univ');
        const wasHidden = regStudentUnivScope.style.display === 'none' || regStudentUnivScope.style.display === '';
        regStudentUnivScope.style.display = showScope ? 'block' : 'none';
        const showU = Boolean(regStuInstUniversity && regStuInstUniversity.checked);
        const showI = Boolean(regStuInstInstitute && regStuInstInstitute.checked);
        if (regStuUniversityDeptsWrap) regStuUniversityDeptsWrap.style.display = showU ? 'block' : 'none';
        if (regStuInstituteDeptsWrap) regStuInstituteDeptsWrap.style.display = showI ? 'block' : 'none';
        if (regStuStagesWrap) regStuStagesWrap.style.display = (showScope && (showU || showI)) ? 'block' : 'none';
        if (showScope && wasHidden && scrollIntoViewIfNewlyShown) {
            try { regStudentUnivScope.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {}
        }
    }

    function mountStudentUnivPickers() {
        const ds = window.EducationalData;
        if (!regStuUnivPicker && regStuUniversityDeptsList && ds && typeof ds.mountDepartmentPicker === 'function') {
            regStuUnivPicker = ds.mountDepartmentPicker(regStuUniversityDeptsList, {
                mode: 'multi',
                categoryFilter: 'university',
                onChange: () => renderStudentStagesCheckboxes()
            });
        }
        if (!regStuInstPicker && regStuInstituteDeptsList && ds && typeof ds.mountDepartmentPicker === 'function') {
            regStuInstPicker = ds.mountDepartmentPicker(regStuInstituteDeptsList, {
                mode: 'multi',
                categoryFilter: 'institute',
                onChange: () => renderStudentStagesCheckboxes()
            });
        }
        renderStudentStagesCheckboxes();
        syncStudentUnivScopeVisibility(false);
    }

    function getActiveTrackGradesForForm() {
        const roleRadio = document.querySelector('input[name="role"]:checked');
        const role = roleRadio ? roleRadio.value : 'student';
        let checkedIds = [];
        if (role === 'student' && regStudentGradesList) {
            checkedIds = Array.from(regStudentGradesList.querySelectorAll('.reg-student-grade-cb:checked')).map(cb => String(cb.value));
        } else if (role === 'teacher' && regInstSchool && regInstSchool.checked && regSchoolGradesList) {
            checkedIds = Array.from(regSchoolGradesList.querySelectorAll('.reg-school-grade-cb:checked')).map(cb => String(cb.value));
        }
        return ['10', '11', '12'].filter(g => checkedIds.includes(g));
    }

    function renderRegHighBranchPrompt() {
        if (!regHighBranchWrap) return;
        const trackGrades = getActiveTrackGradesForForm();
        if (trackGrades.length === 0) {
            regHighBranchWrap.style.display = 'none';
            regHighBranchWrap.textContent = '';
            return;
        }
        regHighBranchWrap.style.display = 'block';
        regHighBranchWrap.textContent = '';

        const header = document.createElement('div');
        header.style.cssText = 'font-weight:800; font-size:0.86rem; color:var(--primary-text); margin-bottom:8px; display:flex; align-items:center; gap:6px; flex-wrap:wrap;';
        const icon = document.createElement('i');
        icon.className = 'fas fa-code-branch';
        icon.style.color = '#2563eb';
        const titleSpan = document.createElement('span');
        titleSpan.textContent = rt('branchQuestion');
        header.appendChild(icon);
        header.appendChild(titleSpan);
        regHighBranchWrap.appendChild(header);

        if (trackGrades.length > 1) {
            const quickBar = document.createElement('div');
            quickBar.style.cssText = 'display:flex; gap:6px; flex-wrap:wrap; margin-bottom:8px;';
            ['scientific', 'literary'].forEach(br => {
                const qBtn = document.createElement('button');
                qBtn.type = 'button';
                qBtn.textContent = br === 'scientific' ? rt('branchAllSci') : rt('branchAllLit');
                qBtn.style.cssText = `padding:4px 10px; border-radius:8px; border:1px solid ${br === 'scientific' ? 'rgba(37,99,235,0.4)' : 'rgba(217,119,6,0.4)'}; background:var(--surface-color); color:${br === 'scientific' ? '#2563eb' : '#d97706'}; font-family:inherit; font-size:0.76rem; font-weight:700; cursor:pointer;`;
                qBtn.addEventListener('click', () => {
                    trackGrades.forEach(g => { regBranchSelections[g] = br; });
                    renderRegHighBranchPrompt();
                });
                quickBar.appendChild(qBtn);
            });
            regHighBranchWrap.appendChild(quickBar);
        }

        const listEl = document.createElement('div');
        listEl.style.cssText = 'display:flex; flex-direction:column; gap:7px;';
        trackGrades.forEach(gId => {
            const row = document.createElement('div');
            row.setAttribute('data-reg-branch-row', gId);
            row.style.cssText = 'display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; padding:8px 10px; border-radius:10px; border:1px solid var(--border-color); background:var(--surface-color);';

            const label = document.createElement('span');
            label.style.cssText = 'font-weight:700; font-size:0.84rem; color:var(--primary-text);';
            label.textContent = getLocalizedGradeLabel({ id: gId, name: gId });

            const btnsWrap = document.createElement('div');
            btnsWrap.style.cssText = 'display:flex; gap:6px;';
            const currentVal = regBranchSelections[gId] || '';

            [
                { val: 'scientific', text: rt('branchSci'), color: '#2563eb', bg: 'rgba(37,99,235,0.12)', ic: 'fa-atom' },
                { val: 'literary', text: rt('branchLit'), color: '#d97706', bg: 'rgba(217,119,6,0.12)', ic: 'fa-book-open' }
            ].forEach(opt => {
                const btn = document.createElement('button');
                btn.type = 'button';
                const isActive = currentVal === opt.val;
                btn.style.cssText = `padding:5px 11px; border-radius:8px; border:1.5px solid ${isActive ? opt.color : 'var(--border-color)'}; background:${isActive ? opt.bg : 'var(--background-color)'}; color:${isActive ? opt.color : 'var(--primary-text)'}; font-family:inherit; font-size:0.78rem; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:5px;`;
                btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
                const bIcon = document.createElement('i');
                bIcon.className = `fas ${opt.ic}`;
                const bSpan = document.createElement('span');
                bSpan.textContent = opt.text;
                btn.appendChild(bIcon);
                btn.appendChild(bSpan);
                btn.addEventListener('click', () => {
                    regBranchSelections[gId] = opt.val;
                    renderRegHighBranchPrompt();
                });
                btnsWrap.appendChild(btn);
            });

            row.appendChild(label);
            row.appendChild(btnsWrap);
            listEl.appendChild(row);
        });
        regHighBranchWrap.appendChild(listEl);
    }

    function renderStudentGradeOptions() {
        if (!regStudentGradesList) return;
        const prevGrades = new Set(Array.from(regStudentGradesList.querySelectorAll('.reg-student-grade-cb:checked')).map(cb => String(cb.value)));
        const gradesCfg = window.GRADES_CONFIG || [
            { id: 'kg' }, { id: '1' }, { id: '2' }, { id: '3' }, { id: '4' },
            { id: '5' }, { id: '6' }, { id: '7' }, { id: '8' }, { id: '9' },
            { id: '10' }, { id: '11' }, { id: '12' }, { id: 'univ' }
        ];
        regStudentGradesList.textContent = '';
        gradesCfg.forEach(g => {
            const lbl = document.createElement('label');
            lbl.style.cssText = 'display:inline-flex; align-items:center; gap:5px; padding:5px 9px; border-radius:8px; border:1px solid var(--border-color); background:var(--surface-color); font-size:0.78rem; cursor:pointer;';
            const cb = document.createElement('input');
            cb.type = 'checkbox';
            cb.className = 'reg-student-grade-cb';
            cb.value = String(g.id);
            cb.checked = prevGrades.has(String(g.id));
            cb.addEventListener('change', () => {
                renderRegHighBranchPrompt();
                syncStudentUnivScopeVisibility(cb.value === 'univ' && cb.checked);
            });
            const sp = document.createElement('span');
            sp.textContent = getLocalizedGradeLabel(g);
            lbl.appendChild(cb);
            lbl.appendChild(sp);
            regStudentGradesList.appendChild(lbl);
        });
        mountStudentUnivPickers();
    }

    function renderTeacherScopeOptions() {
        const prevGrades = new Set(
            regSchoolGradesList
                ? Array.from(regSchoolGradesList.querySelectorAll('.reg-school-grade-cb:checked')).map(cb => cb.value)
                : ['10', '11', '12']
        );
        const hadGrades = regSchoolGradesList && regSchoolGradesList.querySelectorAll('.reg-school-grade-cb').length > 0;
        const gradesCfg = (window.GRADES_CONFIG || []).filter(g => g.id !== 'univ');
        if (regSchoolGradesList) {
            regSchoolGradesList.innerHTML = gradesCfg.map(g => {
                const checked = hadGrades ? prevGrades.has(String(g.id)) : ['10', '11', '12'].includes(String(g.id));
                return `
                    <label style="display:inline-flex; align-items:center; gap:5px; padding:5px 9px; border-radius:8px; border:1px solid var(--border-color); background:var(--surface-color); font-size:0.78rem; cursor:pointer;">
                        <input type="checkbox" class="reg-school-grade-cb" value="${g.id}" ${checked ? 'checked' : ''}>
                        <span>${getLocalizedGradeLabel(g)}</span>
                    </label>
                `;
            }).join('');
            regSchoolGradesList.querySelectorAll('.reg-school-grade-cb').forEach(cb => {
                cb.addEventListener('change', renderRegHighBranchPrompt);
            });
        }
        const ds = window.EducationalData;
        if (!regUnivPicker && regUniversityDeptsList && ds && typeof ds.mountDepartmentPicker === 'function') {
            regUnivPicker = ds.mountDepartmentPicker(regUniversityDeptsList, {
                mode: 'multi',
                categoryFilter: 'university',
                onChange: () => renderStagesCheckboxes()
            });
        }
        if (!regInstPicker && regInstituteDeptsList && ds && typeof ds.mountDepartmentPicker === 'function') {
            regInstPicker = ds.mountDepartmentPicker(regInstituteDeptsList, {
                mode: 'multi',
                categoryFilter: 'institute',
                onChange: () => renderStagesCheckboxes()
            });
        }
        renderStagesCheckboxes();
    }

    function syncTeacherScopeVisibility() {
        const showSchool = Boolean(regInstSchool && regInstSchool.checked);
        const showUniv = Boolean(regInstUniversity && regInstUniversity.checked);
        const showInst = Boolean(regInstInstitute && regInstInstitute.checked);
        if (regSchoolGradesWrap) regSchoolGradesWrap.style.display = showSchool ? 'block' : 'none';
        if (regUniversityDeptsWrap) regUniversityDeptsWrap.style.display = showUniv ? 'block' : 'none';
        if (regInstituteDeptsWrap) regInstituteDeptsWrap.style.display = showInst ? 'block' : 'none';
        if (regStagesWrap) regStagesWrap.style.display = (showUniv || showInst) ? 'block' : 'none';
        renderRegHighBranchPrompt();
    }

    function applyRegisterTranslations() {
        const lang = getActiveLang();
        document.title = rt('pageTitle');
        if (regLangSelect) regLangSelect.value = lang;

        const setText = (id, key) => {
            const el = document.getElementById(id);
            if (el) el.textContent = rt(key);
        };

        setText('reg-title', 'title');
        setText('reg-subtitle', 'subtitle');
        setText('reg-lbl-fullname', 'lblFullname');
        setText('reg-lbl-username', 'lblUsername');
        setText('reg-lbl-password', 'lblPassword');
        setText('reg-lbl-role', 'lblRole');
        setText('reg-role-student-title', 'studentTitle');
        setText('reg-role-student-desc', 'studentDesc');
        setText('reg-role-teacher-title', 'teacherTitle');
        setText('reg-role-teacher-desc', 'teacherDesc');
        setText('reg-lbl-specialty', 'lblSpecialty');
        setText('reg-lbl-student-grades', 'lblStudentGrades');
        setText('reg-student-grades-hint', 'studentGradesHint');
        setText('reg-lbl-student-univ-scope', 'lblStudentUnivScope');
        setText('reg-lbl-stu-university', 'lblUniversity');
        setText('reg-lbl-stu-institute', 'lblInstitute');
        setText('reg-lbl-stu-univ-depts', 'lblStuUnivDepts');
        setText('reg-lbl-stu-inst-depts', 'lblStuInstDepts');
        setText('reg-lbl-stu-stages', 'lblStuStages');
        setText('reg-lbl-scope', 'lblScope');
        setText('reg-lbl-school', 'lblSchool');
        setText('reg-lbl-university', 'lblUniversity');
        setText('reg-lbl-institute', 'lblInstitute');
        setText('reg-lbl-grades', 'lblGrades');
        setText('reg-lbl-univ-depts', 'lblUnivDepts');
        setText('reg-lbl-inst-depts', 'lblInstDepts');
        setText('reg-lbl-stages', 'lblStages');
        setText('reg-lbl-lang', 'lblLang');
        setText('reg-lang-ph', 'langPh');
        setText('reg-lbl-avatar-title', 'lblAvatarTitle');
        setText('reg-lbl-avatar-sub', 'lblAvatarSub');
        setText('reg-avatar-random-label', 'avatarRandom');
        setText('reg-avatar-upload-label', 'avatarUpload');
        setText('reg-submit-text', 'submitText');
        setText('reg-have-account', 'haveAccount');
        setText('reg-login-link', 'loginLink');
        setText('reg-back-home', 'backHome');

        const fullNameInput = document.getElementById('full_name');
        if (fullNameInput) fullNameInput.placeholder = rt('phFullname');
        if (usernameInputEl) usernameInputEl.placeholder = rt('phUsername');
        if (teacherSubjectInput) teacherSubjectInput.placeholder = rt('phSpecialty');

        const arrow = document.getElementById('reg-back-arrow');
        if (arrow) arrow.className = lang === 'en' ? 'fas fa-arrow-left' : 'fas fa-arrow-right';

        renderStudentGradeOptions();
        renderTeacherScopeOptions();
        renderRegHighBranchPrompt();
        const roleRadio = document.querySelector('input[name="role"]:checked');
        syncAvatarPickerForRole(roleRadio ? roleRadio.value : 'student');
    }

    if (regLangSelect) {
        regLangSelect.value = getActiveLang();
        regLangSelect.addEventListener('change', (e) => {
            const val = normLang(e.target.value, 'ku_ba');
            if (typeof window.switchAppLanguage === 'function') {
                window.switchAppLanguage(val);
            } else {
                safeSetLS('userLanguage', val);
                safeSetLS('app_active_language', val);
                applyRegisterTranslations();
            }
        });
    }
    window.addEventListener('languageChanged', applyRegisterTranslations);

    renderStudentGradeOptions();
    renderTeacherScopeOptions();
    [regInstSchool, regInstUniversity, regInstInstitute].forEach(cb => {
        if (cb) cb.addEventListener('change', syncTeacherScopeVisibility);
    });
    [regStuInstUniversity, regStuInstInstitute].forEach(cb => {
        if (cb) cb.addEventListener('change', () => {
            syncStudentUnivScopeVisibility(false);
            renderStudentStagesCheckboxes();
        });
    });
    syncTeacherScopeVisibility();

    if (usernameInputEl) {
        usernameInputEl.addEventListener('input', () => {
            usernameInputEl.style.borderColor = '';
            if (regUsernameSuggest) {
                regUsernameSuggest.style.display = 'none';
                regUsernameSuggest.textContent = '';
            }
            if (registerError && registerError.style.display === 'block') {
                registerError.style.display = 'none';
            }
        });
    }

    function syncAvatarPickerForRole(role) {
        if (!window.AvatarPresets) return;
        if (!hasCustomUploadedAvatar && (!selectedAvatarUrl || !window.AvatarPresets.isRolePreset(selectedAvatarUrl, role))) {
            selectedAvatarUrl = window.AvatarPresets.getDefaultAvatar(role);
        }
        if (regAvatarPreview && selectedAvatarUrl) {
            regAvatarPreview.src = selectedAvatarUrl;
        }
        if (regAvatarGallery) {
            window.AvatarPresets.renderAvatarPicker(regAvatarGallery, {
                role: role,
                selectedUrl: selectedAvatarUrl,
                compact: true,
                onSelect: (url) => {
                    hasCustomUploadedAvatar = false;
                    selectedAvatarUrl = url;
                    if (regAvatarPreview) regAvatarPreview.src = url;
                }
            });
        }
    }

    function setSelectedRole(role) {
        const isTeacher = role === 'teacher';
        const targetRadio = document.querySelector(`input[name="role"][value="${role}"]`);
        if (targetRadio) targetRadio.checked = true;

        if (cardStudent) cardStudent.classList.toggle('active-student', !isTeacher);
        if (cardTeacher) cardTeacher.classList.toggle('active-teacher', isTeacher);
        if (teacherMetaGroup) teacherMetaGroup.style.display = 'block';
        if (subjectFieldWrap) subjectFieldWrap.style.display = isTeacher ? 'block' : 'none';
        if (studentScopeWrap) studentScopeWrap.style.display = isTeacher ? 'none' : 'block';
        if (teacherScopeWrap) teacherScopeWrap.style.display = isTeacher ? 'block' : 'none';
        if (!isTeacher && teacherSubjectInput) teacherSubjectInput.value = '';
        renderRegHighBranchPrompt();
        syncStudentUnivScopeVisibility(false);
        syncAvatarPickerForRole(role);
    }

    const initialRoleRadio = document.querySelector('input[name="role"]:checked');
    setSelectedRole(initialRoleRadio ? initialRoleRadio.value : 'student');
    applyRegisterTranslations();

    if (cardStudent) cardStudent.addEventListener('click', () => setSelectedRole('student'));
    if (cardTeacher) cardTeacher.addEventListener('click', () => setSelectedRole('teacher'));

    if (regAvatarRandomBtn) {
        regAvatarRandomBtn.addEventListener('click', () => {
            if (!window.AvatarPresets) return;
            const roleRadio = document.querySelector('input[name="role"]:checked');
            const role = roleRadio ? roleRadio.value : 'student';
            hasCustomUploadedAvatar = false;
            selectedAvatarUrl = window.AvatarPresets.getRandomAvatar(role, selectedAvatarUrl);
            syncAvatarPickerForRole(role);
        });
    }

    function compressAvatarDataUrl(dataUrl, maxDim = 200, quality = 0.72) {
        return new Promise((resolve) => {
            const img = new Image();
            img.onload = () => {
                try {
                    const canvas = document.createElement('canvas');
                    let w = img.width || maxDim;
                    let h = img.height || maxDim;
                    const scale = Math.min(1, maxDim / Math.max(w, h));
                    w = Math.max(32, Math.round(w * scale));
                    h = Math.max(32, Math.round(h * scale));
                    canvas.width = w;
                    canvas.height = h;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, w, h);
                    resolve(canvas.toDataURL('image/jpeg', quality));
                } catch (err) {
                    resolve(dataUrl);
                }
            };
            img.onerror = () => resolve(dataUrl);
            img.src = dataUrl;
        });
    }

    if (regAvatarUpload) {
        regAvatarUpload.addEventListener('change', (e) => {
            const file = e.target.files && e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = async (ev) => {
                const compressed = await compressAvatarDataUrl(ev.target.result, 200, 0.72);
                hasCustomUploadedAvatar = true;
                selectedAvatarUrl = compressed;
                if (regAvatarPreview) regAvatarPreview.src = selectedAvatarUrl;
            };
            reader.readAsDataURL(file);
        });
    }

    if (registerForm) {
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const full_name = document.getElementById('full_name').value.trim();
            const username = document.getElementById('username').value.trim();
            const password = document.getElementById('password').value;
            const roleRadio = document.querySelector('input[name="role"]:checked');
            const role = roleRadio ? roleRadio.value : 'student';
            const rawSubject = teacherSubjectInput ? teacherSubjectInput.value.trim() : '';
            const subject = role === 'teacher' ? (rawSubject || 'کیمیا') : 'کیمیا';
            const langCode = normLang(teacherDialectInput ? teacherDialectInput.value : '', '');

            if (registerError) registerError.style.display = 'none';
            if (regUsernameSuggest) {
                regUsernameSuggest.style.display = 'none';
                regUsernameSuggest.textContent = '';
            }
            if (usernameInputEl) usernameInputEl.style.borderColor = '';
            if (registerSuccess) registerSuccess.style.display = 'none';

            if (!full_name || !username || !password) {
                if (registerError) {
                    registerError.textContent = rt('errRequired');
                    registerError.style.display = 'block';
                }
                return;
            }

            if (!langCode) {
                if (registerError) {
                    registerError.textContent = rt('errLangReq');
                    registerError.style.display = 'block';
                }
                if (teacherDialectInput) teacherDialectInput.focus();
                return;
            }

            let selectedGrades = [];
            let selectedDepartments = [];
            let selectedStages = [];
            let institutionType = 'school';

            if (role === 'teacher') {
                const useSchool = Boolean(regInstSchool && regInstSchool.checked);
                const useUniv = Boolean(regInstUniversity && regInstUniversity.checked);
                const useInst = Boolean(regInstInstitute && regInstInstitute.checked);

                if (useSchool && regSchoolGradesList) {
                    selectedGrades = Array.from(regSchoolGradesList.querySelectorAll('.reg-school-grade-cb:checked')).map(cb => cb.value);
                }
                if (useUniv && regUnivPicker) {
                    selectedDepartments.push(...regUnivPicker.getSelected());
                }
                if (useInst && regInstPicker) {
                    selectedDepartments.push(...regInstPicker.getSelected());
                }
                selectedDepartments = Array.from(new Set(selectedDepartments));
                if (selectedDepartments.length > 0 && !selectedGrades.includes('univ')) {
                    selectedGrades.push('univ');
                }
                if ((useUniv || useInst) && regStagesList) {
                    selectedStages = Array.from(regStagesList.querySelectorAll('.reg-stage-cb:checked')).map(cb => cb.value);
                }

                const types = [];
                if (useSchool) types.push('school');
                if (useUniv) types.push('university');
                if (useInst) types.push('institute');
                institutionType = types.length > 1 ? 'mixed' : (types[0] || 'school');

                if (selectedGrades.length === 0 && selectedDepartments.length === 0) {
                    if (registerError) {
                        registerError.textContent = rt('errScopeReq');
                        registerError.style.display = 'block';
                    }
                    return;
                }
            } else if (regStudentGradesList) {
                selectedGrades = Array.from(regStudentGradesList.querySelectorAll('.reg-student-grade-cb:checked')).map(cb => String(cb.value));
                if (selectedGrades.includes('univ')) {
                    const useStuUniv = Boolean(regStuInstUniversity && regStuInstUniversity.checked);
                    const useStuInst = Boolean(regStuInstInstitute && regStuInstInstitute.checked);
                    if (useStuUniv && regStuUnivPicker) {
                        selectedDepartments.push(...regStuUnivPicker.getSelected());
                    }
                    if (useStuInst && regStuInstPicker) {
                        selectedDepartments.push(...regStuInstPicker.getSelected());
                    }
                    selectedDepartments = Array.from(new Set(selectedDepartments));
                    if (selectedDepartments.length === 0) {
                        if (registerError) {
                            registerError.textContent = rt('errStudentUnivDeptReq');
                            registerError.style.display = 'block';
                        }
                        if (regStudentUnivScope) {
                            try { regStudentUnivScope.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (err) {}
                        }
                        return;
                    }
                    if ((useStuUniv || useStuInst) && regStuStagesList) {
                        selectedStages = Array.from(regStuStagesList.querySelectorAll('.reg-stu-stage-cb:checked')).map(cb => String(cb.value));
                    }
                    if (selectedStages.length === 0) {
                        if (registerError) {
                            registerError.textContent = rt('errStudentStageReq');
                            registerError.style.display = 'block';
                        }
                        if (regStuStagesWrap) {
                            try { regStuStagesWrap.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (err) {}
                        }
                        return;
                    }
                    const stuTypes = [];
                    if (useStuUniv) stuTypes.push('university');
                    if (useStuInst) stuTypes.push('institute');
                    institutionType = stuTypes.length > 1 ? 'mixed' : (stuTypes[0] || 'university');
                }
            }

            const selectedTrackGrades = ['10', '11', '12'].filter(g => selectedGrades.includes(g));
            const gradeBranches = {};
            if (selectedTrackGrades.length > 0) {
                const missingBranch = selectedTrackGrades.some(g => {
                    const br = regBranchSelections[g];
                    if (br === 'scientific' || br === 'literary') {
                        gradeBranches[g] = br;
                        return false;
                    }
                    return true;
                });
                if (missingBranch) {
                    if (registerError) {
                        registerError.textContent = rt('errBranchReq');
                        registerError.style.display = 'block';
                    }
                    if (regHighBranchWrap) {
                        regHighBranchWrap.style.borderColor = '#dc2626';
                        try { regHighBranchWrap.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (err) {}
                    }
                    return;
                }
            }
            const primaryHighBranch = gradeBranches['12'] || gradeBranches['11'] || gradeBranches['10'] || '';

            const submitButton = registerForm.querySelector('button[type="submit"]');
            if (submitButton) {
                submitButton.disabled = true;
                submitButton.innerHTML = `<i class="fas fa-spinner fa-spin"></i> ${rt('submitting')}`;
            }

            try {
                if (!window.CloudflareLessons) {
                    throw new Error(rt('errServerDown'));
                }

                const firstDeptId = selectedDepartments[0] || '';
                const firstDeptObj = firstDeptId && window.EducationalData && typeof window.EducationalData.getUniversityDepartmentById === 'function'
                    ? window.EducationalData.getUniversityDepartmentById(firstDeptId)
                    : null;

                await window.CloudflareLessons.registerAccount({
                    name: full_name,
                    full_name: full_name,
                    username: username,
                    password: password,
                    role: role,
                    subject: subject,
                    lang: langCode,
                    dialect: langCode,
                    institutionType: institutionType,
                    grades: selectedGrades,
                    highSchoolBranch: primaryHighBranch,
                    gradeBranches: gradeBranches,
                    departments: selectedDepartments,
                    stages: selectedStages,
                    selectedUniversityId: firstDeptObj ? firstDeptObj.universityId : '',
                    selectedDepartmentId: firstDeptId,
                    selectedStage: selectedStages[0] || '',
                    canAddDeptSubjects: true,
                    avatar: selectedAvatarUrl || (window.AvatarPresets ? window.AvatarPresets.getDefaultAvatar(role) : '')
                });

                safeSetLS('tp_pwa_post_auth_guide', '1');

                const successMsg = role === 'teacher' ? rt('successTeacher') : rt('successStudent');
                if (registerSuccess) {
                    registerSuccess.textContent = successMsg;
                    registerSuccess.style.display = 'block';
                }
                if (window.CloudflareLessons && typeof window.CloudflareLessons.showToast === 'function') {
                    window.CloudflareLessons.showToast(successMsg, 'success');
                }
                setTimeout(() => {
                    window.location.href = 'index.html';
                }, 1100);
            } catch (error) {
                console.error('Register Error:', error);
                const rawMsg = String((error && error.message) || '');
                const isDupUsername = (error && error.code === 'USERNAME_EXISTS') ||
                    /unique\s+constraint|d1_error|sqlite_constraint|users\.username|username.*exists|already\s+(?:exists|taken|registered)/i.test(rawMsg);
                const isRawDb = /d1_error|sqlite_|sql\s*error|constraint\s+failed/i.test(rawMsg);

                const displayErr = isDupUsername
                    ? rt('errUsernameExists')
                    : (isRawDb ? rt('errRegisterFail') : (rawMsg || rt('errRegisterFail')));

                if (registerError) {
                    registerError.textContent = displayErr;
                    registerError.style.display = 'block';
                }
                if (isDupUsername) {
                    if (usernameInputEl) {
                        usernameInputEl.style.borderColor = '#dc2626';
                        usernameInputEl.focus();
                        try { usernameInputEl.select(); } catch (err) {}
                    }
                    if (regUsernameSuggest) {
                        const cleanBase = (username.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_.-]/g, '') || 'user').slice(0, 18);
                        const s1 = `${cleanBase}_${Math.floor(10 + Math.random() * 89)}`;
                        const s2 = `${cleanBase}_${new Date().getFullYear().toString().slice(-2)}${Math.floor(1 + Math.random() * 9)}`;
                        regUsernameSuggest.textContent = '';
                        const prefixSpan = document.createElement('span');
                        prefixSpan.style.fontWeight = '700';
                        prefixSpan.textContent = rt('suggestUsernamePrefix');
                        regUsernameSuggest.appendChild(prefixSpan);
                        [s1, s2].forEach(sug => {
                            const chip = document.createElement('button');
                            chip.type = 'button';
                            chip.textContent = sug;
                            chip.style.cssText = 'padding:4px 10px; border-radius:8px; border:1px solid rgba(37,99,235,0.4); background:var(--surface-color); color:#2563eb; font-family:inherit; font-size:0.8rem; font-weight:700; cursor:pointer; direction:ltr;';
                            chip.addEventListener('click', () => {
                                if (usernameInputEl) {
                                    usernameInputEl.value = sug;
                                    usernameInputEl.style.borderColor = '';
                                    usernameInputEl.focus();
                                }
                                if (registerError) registerError.style.display = 'none';
                                regUsernameSuggest.style.display = 'none';
                            });
                            regUsernameSuggest.appendChild(chip);
                        });
                        regUsernameSuggest.style.display = 'flex';
                    }
                }
                if (submitButton) {
                    submitButton.disabled = false;
                    submitButton.innerHTML = `<i class="fas fa-user-plus"></i> <span id="reg-submit-text">${rt('submitText')}</span>`;
                }
            }
        });
    }
});
