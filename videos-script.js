// --- START OF FILE videos-script.js (GUHERTÎ Û TÊKÛZ) ---

document.addEventListener('DOMContentLoaded', function() {
    if (!window.CloudflareDB || !window.CloudflareAuth) {
        console.error("CloudflareDB nehatiye destpêkirin! Piştrast be ku `cloudflare-db.js` hatiye barkirin.");
        return;
    }

    const db = window.CloudflareDB;
    const auth = window.CloudflareAuth;

    const V_UI = {
        ku_ba: {
            pageTitle: 'وانێن ڤیدیۆیی - کیمیا',
            headerTitle: (p, t) => `وانێن پولا ${p} - ${t}`,
            teacherHussein: 'ماموستا حسێن اکرم',
            teacherSidad: 'ماموستا سیداد عبدالقادر',
            pageDesc: 'لێرە دشێی سەیری وانێن تۆمارکری بکەی',
            searchPh: 'لدیڤ وانەیەکێ بگەریێ...',
            backTeachers: 'زڤرین بۆ هەلبژارتنا ماموستایان',
            logout: 'دەرکەفتن',
            missingTitle: 'کێشە!',
            missingMsg: 'پول یان ماموستا نەهاتیە دیارکرن. تکایە بزڤرە و جارەکا دی هەلبژێرە.',
            backBtn: 'زڤرین',
            loadingVideos: '...ڤیدیۆ دهێنە بارکرن',
            loadErr: (c) => `کێشە د بارکرنا ڤیدیۆیان دا! (${c})`,
            noVideos: 'هێشتا چ ڤیدیۆ ب ڤی زمانی بۆ ڤی بەشی نەهاتینە بارکرن.',
            addCard: 'ڤیدیۆیەکا نوو زێدەبکە',
            addModalTitle: 'زێدەکرنا ڤیدیۆیەکا نوو',
            editModalTitle: 'گوهۆرینا ڤیدیۆیێ',
            lblLang: 'زمانێ بەلاڤکرنێ (پێدڤیە)',
            langPh: 'زمانێ بەلاڤکرنێ هەلبژێرە...',
            langReq: 'تکایە زمانێ بەلاڤکرنێ هەلبژێرە!',
            lblSubject: 'بەشێ بابەتی',
            lblInfo: 'زانیاریێن ڤیدیۆیێ',
            lblLink: 'لینکێ ڤیدیۆیا یوتیوبی',
            lblSubjAlign: 'ڕێکخستنا نڤیسینا "بەشێ بابەتی":',
            lblInfoAlign: 'ڕێکخستنا نڤیسینا "زانیاریێن ڤیدیۆیێ":',
            alignRight: 'ڕاست',
            alignCenter: 'ناڤەراست',
            alignLeft: 'چەپ',
            save: 'پاشکەفتن',
            saving: '...چاوەڕێ بە',
            close: 'داخستن',
            editTip: 'گوهۆڕین',
            deleteTip: 'ژێبرن',
            confirmDel: (s) => `تو پشتراستی دڤێی ڤیدیۆیا "${s}" ژێببەی؟`,
            noPerm: 'دەستوور نینە!',
            saveErr: (m) => `کێشەیەک د پرۆسێسێ دا چێبوو: ${m}`,
            pipUnsupported: 'دۆخی وێنە-د-وێنەیدا کارناکەت',
            auto: 'خۆکار',
            off: 'نەکاراکە',
            normal: 'ئاسایی',
            psTitle: 'ڕێکخستنێن پلەیەرێ و دیزاینێ',
            psGeneral: 'ڕێکخستنێن گشتی',
            psFont: 'فۆنتێ گشتی یێ ماڵپەری:',
            psWidth: 'قەبارێ بچووکترینا کارتێ (Width):',
            psPadding: 'قەبارێ بەشێ نڤیسینێ (Padding):',
            psCards: 'ڕێکخستنێن دیزاینا کارتان',
            psBgColor: 'ڕەنگێ پاشبنەمایا ناڤونیشانی:',
            psOpacity: 'شەفافی (Opacity):',
            psTextColor: 'ڕەنگێ نڤیسینا ناڤونیشانی:',
            psAlign: 'ڕێکخستنا نڤیسینێ:',
            psControls: 'ڕێکخستنێن گشتی یێن کۆنترۆلان',
            psIconSize: 'قەبارێ ئایکۆنان:',
            psIconGap: 'ناڤبەرا ئایکۆنان (Gap):',
            psCtrlPos: 'جهێ کۆنترۆلان:',
            psPosOut: 'ل ژێر ڤیدیۆیێ (دەرڤە)',
            psPosIn: 'ل سەر ڤیدیۆیێ (ناڤ)',
            psHide: 'ڤەشارتنا ئایکۆنان',
            cbBack: '10 چرکە پاش',
            cbFwd: '10 چرکە پێش',
            cbVol: 'دەنگ',
            cbCc: 'ژێرنڤیس (CC)',
            cbSpeed: 'خێرایی',
            cbQual: 'کوالێتی',
            cbPip: 'وێنە د وێنەیدا',
            cbFull: 'تەمام شاشە',
            psLayoutSec: 'ڕێکخستنا پێشکەفتی یا شوونان',
            psEditLayout: 'ڕێکخستنا شوونا ئایکۆنان',
            psLayoutHint: 'ئایکۆنان بۆ بەشێن (چەپ، ناڤەراست، ڕاست) ڕابکێشە و پاشان پاشکەفتی بکە.',
            psSaveLayout: 'پاشکەفتنا ڕێکخستنێ',
            psCancelLayout: 'پاشگەزبوونەوە',
            psSaveDefaults: 'پاشکەفتن وەک بنەڕەت',
            defaultsSaved: 'ڕێکخستنە بنەڕەتیەکان بۆ هەمی بەکارهێنەران هاتنە پاشکەفتن.',
            defaultsErr: 'کێشە د پاشکەفتنا ڕێکخستنێن بنەڕەتی دا چێبوو!'
        },
        ku_so: {
            pageTitle: 'وانە ڤیدیۆییەکان - کیمیا',
            headerTitle: (p, t) => `وانەکانی پۆلی ${p} - ${t}`,
            teacherHussein: 'مامۆستا حسێن ئەکرەم',
            teacherSidad: 'مامۆستا سیداد عبدالقادر',
            pageDesc: 'لێرە دەتوانیت سەیری وانە تۆمارکراوەکان بکەیت',
            searchPh: 'بەدوای وانەیەکدا بگەڕێ...',
            backTeachers: 'گەڕانەوە بۆ هەڵبژاردنی مامۆستایان',
            logout: 'چوونەدەرەوە',
            missingTitle: 'کێشە!',
            missingMsg: 'پۆل یان مامۆستا دیاری نەکراوە. تکایە بگەڕێوە و دووبارە هەڵبژێرە.',
            backBtn: 'گەڕانەوە',
            loadingVideos: 'ڤیدیۆکان باردەکرێن...',
            loadErr: (c) => `کێشە لە بارکردنی ڤیدیۆکان! (${c})`,
            noVideos: 'هێشتا هیچ ڤیدیۆیەک بەم زمانە بۆ ئەم بەشە بارنەکراوە.',
            addCard: 'ڤیدیۆیەکی نوێ زیاد بکە',
            addModalTitle: 'زیادکردنی ڤیدیۆیەکی نوێ',
            editModalTitle: 'دەستکاریکردنی ڤیدیۆ',
            lblLang: 'زمانی بڵاوکردنەوە (پێویستە)',
            langPh: 'زمانی بڵاوکردنەوە هەڵبژێرە...',
            langReq: 'تکایە زمانی بڵاوکردنەوە هەڵبژێرە!',
            lblSubject: 'بەشی بابەت',
            lblInfo: 'زانیارییەکانی ڤیدیۆ',
            lblLink: 'لینکی ڤیدیۆی یوتیوب',
            lblSubjAlign: 'ڕێکخستنی نووسینی "بەشی بابەت":',
            lblInfoAlign: 'ڕێکخستنی نووسینی "زانیارییەکانی ڤیدیۆ":',
            alignRight: 'ڕاست',
            alignCenter: 'ناوەڕاست',
            alignLeft: 'چەپ',
            save: 'پاشەکەوتکردن',
            saving: 'چاوەڕوان بە...',
            close: 'داخستن',
            editTip: 'دەستکاریکردن',
            deleteTip: 'سڕینەوە',
            confirmDel: (s) => `دڵنیایت دەتەوێت ڤیدیۆی "${s}" بسڕیتەوە؟`,
            noPerm: 'مۆڵەت نییە!',
            saveErr: (m) => `هەڵەیەک لە پڕۆسەکەدا ڕوویدا: ${m}`,
            pipUnsupported: 'دۆخی وێنە-لە-وێنەدا کارناکات',
            auto: 'خۆکار',
            off: 'ناچالاک',
            normal: 'ئاسایی',
            psTitle: 'ڕێکخستنەکانی پلەیەر و دیزاین',
            psGeneral: 'ڕێکخستنە گشتییەکان',
            psFont: 'فۆنتی گشتی ماڵپەڕ:',
            psWidth: 'کەمترین پانی کارت (Width):',
            psPadding: 'پەراوێزی ناونیشان (Padding):',
            psCards: 'ڕێکخستنەکانی دیزاینی کارتەکان',
            psBgColor: 'ڕەنگی پاشبنەمای ناونیشان:',
            psOpacity: 'ڕوونی (Opacity):',
            psTextColor: 'ڕەنگی نووسینی ناونیشان:',
            psAlign: 'ڕێکخستنی نووسین:',
            psControls: 'ڕێکخستنە گشتییەکانی کۆنترۆڵەکان',
            psIconSize: 'قەبارەی ئایکۆنەکان:',
            psIconGap: 'بۆشایی نێوان ئایکۆنەکان (Gap):',
            psCtrlPos: 'شوێنی کۆنترۆڵەکان:',
            psPosOut: 'لە ژێر ڤیدیۆ (دەرەوە)',
            psPosIn: 'لە سەر ڤیدیۆ (ناوەوە)',
            psHide: 'شاردنەوەی ئایکۆنەکان',
            cbBack: '10 چرکە دواوە',
            cbFwd: '10 چرکە پێشەوە',
            cbVol: 'دەنگ',
            cbCc: 'ژێرنووس (CC)',
            cbSpeed: 'خێرایی',
            cbQual: 'کوالێتی',
            cbPip: 'وێنە لە وێنەدا',
            cbFull: 'پڕ شاشە',
            psLayoutSec: 'ڕێکخستنی پێشکەوتووی شوێنەکان',
            psEditLayout: 'ڕێکخستنی شوێنی ئایکۆنەکان',
            psLayoutHint: 'ئایکۆنەکان ڕابکێشە بۆ بەشەکانی (چەپ، ناوەڕاست، ڕاست) پاشان پاشەکەوتی بکە.',
            psSaveLayout: 'پاشەکەوتکردنی ڕێکخستن',
            psCancelLayout: 'پەشیمانبوونەوە',
            psSaveDefaults: 'پاشەکەوتکردن وەک بنەڕەت',
            defaultsSaved: 'ڕێکخستنە بنەڕەتییەکان بۆ هەموو بەکارهێنەران پاشەکەوتکران.',
            defaultsErr: 'کێشە لە پاشەکەوتکردنی ڕێکخستنە بنەڕەتییەکان ڕوویدا!'
        },
        ar: {
            pageTitle: 'دروس الفيديو - الكيمياء',
            headerTitle: (p, t) => `دروس الصف ${p} - ${t}`,
            teacherHussein: 'الأستاذ حسين أكرم',
            teacherSidad: 'الأستاذ سيداد عبدالقادر',
            pageDesc: 'يمكنك هنا مشاهدة الدروس المسجلة',
            searchPh: 'ابحث عن درس...',
            backTeachers: 'العودة لاختيار المعلمين',
            logout: 'تسجيل الخروج',
            missingTitle: 'خطأ!',
            missingMsg: 'لم يتم تحديد الصف أو المعلم. يرجى العودة والاختيار مرة أخرى.',
            backBtn: 'رجوع',
            loadingVideos: 'جاري تحميل الفيديوهات...',
            loadErr: (c) => `خطأ في تحميل الفيديوهات! (${c})`,
            noVideos: 'لا توجد فيديوهات بهذه اللغة لهذا القسم بعد.',
            addCard: 'إضافة فيديو جديد',
            addModalTitle: 'إضافة فيديو جديد',
            editModalTitle: 'تعديل الفيديو',
            lblLang: 'لغة النشر (إلزامي)',
            langPh: 'اختر لغة النشر...',
            langReq: 'يرجى اختيار لغة النشر!',
            lblSubject: 'قسم المادة',
            lblInfo: 'معلومات الفيديو',
            lblLink: 'رابط فيديو يوتيوب',
            lblSubjAlign: 'محاذاة نص "قسم المادة":',
            lblInfoAlign: 'محاذاة نص "معلومات الفيديو":',
            alignRight: 'يمين',
            alignCenter: 'وسط',
            alignLeft: 'يسار',
            save: 'حفظ',
            saving: 'جاري الحفظ...',
            close: 'إغلاق',
            editTip: 'تعديل',
            deleteTip: 'حذف',
            confirmDel: (s) => `هل أنت متأكد من حذف فيديو "${s}"؟`,
            noPerm: 'لا توجد صلاحية!',
            saveErr: (m) => `حدث خطأ أثناء العملية: ${m}`,
            pipUnsupported: 'وضع صورة داخل صورة غير مدعوم',
            auto: 'تلقائي',
            off: 'إيقاف',
            normal: 'عادي',
            psTitle: 'إعدادات المشغل والتصميم',
            psGeneral: 'الإعدادات العامة',
            psFont: 'الخط العام للموقع:',
            psWidth: 'أدنى عرض للبطاقة (Width):',
            psPadding: 'حاشية العنوان (Padding):',
            psCards: 'إعدادات تصميم البطاقات',
            psBgColor: 'لون خلفية العنوان:',
            psOpacity: 'الشفافية (Opacity):',
            psTextColor: 'لون نص العنوان:',
            psAlign: 'محاذاة النص:',
            psControls: 'الإعدادات العامة لعناصر التحكم',
            psIconSize: 'حجم الأيقونات:',
            psIconGap: 'المسافة بين الأيقونات (Gap):',
            psCtrlPos: 'موقع عناصر التحكم:',
            psPosOut: 'أسفل الفيديو (خارج)',
            psPosIn: 'فوق الفيديو (داخل)',
            psHide: 'إخفاء الأيقونات',
            cbBack: 'رجوع 10 ثوانٍ',
            cbFwd: 'تقديم 10 ثوانٍ',
            cbVol: 'الصوت',
            cbCc: 'الترجمة (CC)',
            cbSpeed: 'السرعة',
            cbQual: 'الجودة',
            cbPip: 'صورة داخل صورة',
            cbFull: 'ملء الشاشة',
            psLayoutSec: 'تخصيص مواضع الأيقونات المتقدم',
            psEditLayout: 'تعديل مواضع الأيقونات',
            psLayoutHint: 'اسحب الأيقونات إلى الأقسام (يسار، وسط، يمين) ثم احفظ.',
            psSaveLayout: 'حفظ التخطيط',
            psCancelLayout: 'إلغاء',
            psSaveDefaults: 'حفظ كإعداد افتراضي',
            defaultsSaved: 'تم حفظ الإعدادات الافتراضية لجميع المستخدمين.',
            defaultsErr: 'حدث خطأ أثناء حفظ الإعدادات الافتراضية!'
        },
        en: {
            pageTitle: 'Video Lessons - Chemistry',
            headerTitle: (p, t) => `Grade ${p} Lessons - ${t}`,
            teacherHussein: 'Prof. Hussein Akram',
            teacherSidad: 'Prof. Sidad Abdulqader',
            pageDesc: 'Watch recorded video lessons here',
            searchPh: 'Search for a lesson...',
            backTeachers: 'Back to Teacher Selection',
            logout: 'Logout',
            missingTitle: 'Error!',
            missingMsg: 'Grade or teacher is missing. Please go back and select again.',
            backBtn: 'Go Back',
            loadingVideos: 'Loading videos...',
            loadErr: (c) => `Error loading videos! (${c})`,
            noVideos: 'No videos available in this language yet.',
            addCard: 'Add New Video',
            addModalTitle: 'Add New Video',
            editModalTitle: 'Edit Video',
            lblLang: 'Publishing Language (Required)',
            langPh: 'Select publishing language...',
            langReq: 'Please select a publishing language!',
            lblSubject: 'Subject Section',
            lblInfo: 'Video Details',
            lblLink: 'YouTube Video URL',
            lblSubjAlign: 'Subject text alignment:',
            lblInfoAlign: 'Details text alignment:',
            alignRight: 'Right',
            alignCenter: 'Center',
            alignLeft: 'Left',
            save: 'Save',
            saving: 'Saving...',
            close: 'Close',
            editTip: 'Edit',
            deleteTip: 'Delete',
            confirmDel: (s) => `Are you sure you want to delete video "${s}"?`,
            noPerm: 'Permission denied!',
            saveErr: (m) => `Operation error: ${m}`,
            pipUnsupported: 'Picture-in-Picture is not supported',
            auto: 'Auto',
            off: 'Off',
            normal: 'Normal',
            psTitle: 'Player & Design Settings',
            psGeneral: 'General Settings',
            psFont: 'Global Font:',
            psWidth: 'Min Card Width:',
            psPadding: 'Card Title Padding:',
            psCards: 'Card Design Settings',
            psBgColor: 'Title Background Color:',
            psOpacity: 'Opacity:',
            psTextColor: 'Title Text Color:',
            psAlign: 'Text Alignment:',
            psControls: 'Player Controls Settings',
            psIconSize: 'Icon Size:',
            psIconGap: 'Icon Spacing (Gap):',
            psCtrlPos: 'Controls Position:',
            psPosOut: 'Below video (Outside)',
            psPosIn: 'Overlay on video (Inside)',
            psHide: 'Hide Control Icons',
            cbBack: '10s Backward',
            cbFwd: '10s Forward',
            cbVol: 'Volume',
            cbCc: 'Subtitles (CC)',
            cbSpeed: 'Speed',
            cbQual: 'Quality',
            cbPip: 'Picture-in-Picture',
            cbFull: 'Fullscreen',
            psLayoutSec: 'Advanced Control Layout',
            psEditLayout: 'Customize Icon Positions',
            psLayoutHint: 'Drag icons between (Left, Center, Right) then save.',
            psSaveLayout: 'Save Layout',
            psCancelLayout: 'Cancel',
            psSaveDefaults: 'Save as Global Defaults',
            defaultsSaved: 'Default settings saved for all users.',
            defaultsErr: 'Failed to save default settings!'
        },
        syr: {
            pageTitle: 'ܕܪ̈ܫܐ ܕܚܙܘܝܐ - ܟܝܡܝܐ',
            headerTitle: (p, t) => `ܕܪ̈ܫܐ ܕܣܕܪܐ ${p} - ${t}`,
            teacherHussein: 'ܡܠܦܢܐ ܚܘܣܝܢ ܐܟܪܡ',
            teacherSidad: 'ܡܠܦܢܐ ܣܝܕܐܕ ܥܒܕܐܠܩܐܕܪ',
            pageDesc: 'ܗܪܟܐ ܡܨܝܬ ܕܬܚܙܐ ܕܪ̈ܫܐ ܟܬܝܒ̈ܐ',
            searchPh: 'ܒܨܝ ܥܠ ܕܪܫܐ...',
            backTeachers: 'ܗܦܘܟ ܠܓܘܒܝܐ ܕܡܠܦܢ̈ܐ',
            logout: 'ܢܦܘܩ',
            missingTitle: 'ܦܘܕܐ!',
            missingMsg: 'ܣܕܪܐ ܐܘ ܡܠܦܢܐ ܠܐ ܡܬܝܕܥ. ܒܒܥܘ ܗܦܘܟ ܘܓܒܝ ܡܢ ܕܪܝܫ.',
            backBtn: 'ܗܦܘܟ',
            loadingVideos: 'ܚܙܘܝ̈ܐ ܡܛܥܢܝܢ...',
            loadErr: (c) => `ܦܘܕܐ ܒܛܥܢܬܐ ܕܚܙܘܝ̈ܐ! (${c})`,
            noVideos: 'ܠܝܬ ܚܙܘܝ̈ܐ ܒܗܢܐ ܠܫܢܐ ܗܫܐ.',
            addCard: 'ܐܘܣܦ ܚܙܘܝܐ ܚܕܬܐ',
            addModalTitle: 'ܐܘܣܦ ܚܙܘܝܐ ܚܕܬܐ',
            editModalTitle: 'ܫܚܠܦ ܚܙܘܝܐ',
            lblLang: 'ܠܫܢܐ ܕܦܪܣܬܐ (ܐܠܨܝܐ)',
            langPh: 'ܓܒܝ ܠܫܢܐ ܕܦܪܣܬܐ...',
            langReq: 'ܒܒܥܘ ܓܒܝ ܠܫܢܐ ܕܦܪܣܬܐ!',
            lblSubject: 'ܦܣܘܩܐ ܕܡܠܘܐܐ',
            lblInfo: 'ܝܕܥܬ̈ܐ ܕܚܙܘܝܐ',
            lblLink: 'ܐܣܘܪܐ ܕܝܘܬܝܘܒ',
            lblSubjAlign: 'ܣܕܪܐ ܕܟܬܒܬܐ ܕܦܣܘܩܐ:',
            lblInfoAlign: 'ܣܕܪܐ ܕܟܬܒܬܐ ܕܝܕܥܬ̈ܐ:',
            alignRight: 'ܝܡܝܢܐ',
            alignCenter: 'ܡܨܥܬܐ',
            alignLeft: 'ܣܡܠܐ',
            save: 'ܢܛܘܪ',
            saving: 'ܡܛܥܢ...',
            close: 'ܐܚܘܕ',
            editTip: 'ܫܚܠܦ',
            deleteTip: 'ܫܘܦ',
            confirmDel: (s) => `ܫܪܝܪܐܝܬ ܒܥܝܬ ܕܬܫܘܦ ܚܙܘܝܐ "${s}"؟`,
            noPerm: 'ܠܝܬ ܦܣܣܐ!',
            saveErr: (m) => `ܦܘܕܐ ܗܘܐ: ${m}`,
            pipUnsupported: 'ܨܘܪܬܐ ܒܓܘ ܨܘܪܬܐ ܠܐ ܡܣܬܝܥܐ',
            auto: 'ܝܬܢܝܐ',
            off: 'ܕܥܟ',
            normal: 'ܟܝܢܝܐ',
            psTitle: 'ܛܟܣ̈ܐ ܕܡܫܥܠܢܐ ܘܨܝܪܘܬܐ',
            psGeneral: 'ܛܟܣ̈ܐ ܓܘܢܝ̈ܐ',
            psFont: 'ܟܬܒܬܐ ܓܘܢܝܬܐ:',
            psWidth: 'ܦܬܝܘܬܐ ܙܥܘܪܬܐ ܕܟܪܬܐ:',
            psPadding: 'ܪܘܚܐ ܕܟܘܢܝܐ (Padding):',
            psCards: 'ܛܟܣ̈ܐ ܕܨܝܪܘܬܐ ܕܟܪ̈ܬܐ',
            psBgColor: 'ܓܘܢܐ ܕܒܣܬܪܐ ܕܟܘܢܝܐ:',
            psOpacity: 'ܫܦܝܘܬܐ (Opacity):',
            psTextColor: 'ܓܘܢܐ ܕܟܬܒܬܐ:',
            psAlign: 'ܣܕܪܐ ܕܟܬܒܬܐ:',
            psControls: 'ܛܟܣ̈ܐ ܕܫܘܠܛܢ̈ܐ',
            psIconSize: 'ܡܫܘܚܬܐ ܕܐܝܩܘܢ̈ܐ:',
            psIconGap: 'ܪܘܚܐ ܒܝܢܬ ܐܝܩܘܢ̈ܐ:',
            psCtrlPos: 'ܕܘܟܬܐ ܕܫܘܠܛܢ̈ܐ:',
            psPosOut: 'ܬܚܬ ܚܙܘܝܐ (ܠܒܪ)',
            psPosIn: 'ܥܠ ܚܙܘܝܐ (ܠܓܘ)',
            psHide: 'ܛܫܝܬܐ ܕܐܝܩܘܢ̈ܐ',
            cbBack: '10 ܪ̈ܦܦܐ ܠܒܣܬܪ',
            cbFwd: '10 ܪ̈ܦܦܐ ܠܩܕܡ',
            cbVol: 'ܩܠܐ',
            cbCc: 'ܬܪܓܡܐ (CC)',
            cbSpeed: 'ܩܠܝܠܘܬܐ',
            cbQual: 'ܐܝܟܢܝܘܬܐ',
            cbPip: 'ܨܘܪܬܐ ܒܨܘܪܬܐ',
            cbFull: 'ܟܠܗ ܦܐܬܐ',
            psLayoutSec: 'ܛܟܣܐ ܡܬܩܕܡܢܐ ܕܕܘܟܝ̈ܬܐ',
            psEditLayout: 'ܫܚܠܦ ܕܘܟܬܐ ܕܐܝܩܘܢ̈ܐ',
            psLayoutHint: 'ܓܪܘܫ ܐܝܩܘܢ̈ܐ ܠܦܣܘܩ̈ܐ (ܣܡܠܐ، ܡܨܥܬܐ، ܝܡܝܢܐ) ܘܢܛܘܪ.',
            psSaveLayout: 'ܢܛܘܪ ܛܟܣܐ',
            psCancelLayout: 'ܒܛܠ',
            psSaveDefaults: 'ܢܛܘܪ ܐܝܟ ܫܪܫܝܐ',
            defaultsSaved: 'ܛܟܣ̈ܐ ܫܪܫܝ̈ܐ ܐܬܢܛܪܘ ܠܟܠܗܘܢ ܡܦܠܚܢ̈ܐ.',
            defaultsErr: 'ܦܘܕܐ ܒܢܛܪܬܐ ܕܛܟܣ̈ܐ ܫܪܫܝ̈ܐ!'
        }
    };

    function normLang(raw, fb) {
        if (typeof window.normalizeLangCode === 'function') return window.normalizeLangCode(raw, fb);
        return raw || fb || 'ku_ba';
    }
    function getActiveLang() {
        return normLang(localStorage.getItem('userLanguage') || localStorage.getItem('app_active_language'), 'ku_ba');
    }
    function vt(key, ...args) {
        const lang = getActiveLang();
        const dict = V_UI[lang] || V_UI.ku_ba;
        const val = dict[key] !== undefined ? dict[key] : V_UI.ku_ba[key];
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

    // --- Get Grade and Teacher from URL ---
    const urlParams = new URLSearchParams(window.location.search);
    const pola = urlParams.get('pola');
    const teacher = urlParams.get('teacher');

    const backLink = document.getElementById('back-to-teachers-link');
    if (backLink && pola) {
        backLink.href = `videos-teachers.html?pola=${encodeURIComponent(pola)}`;
    }

    if (!pola || !teacher) {
        document.body.innerHTML = `<div style="text-align: center; padding: 50px; color: var(--primary-text);"><h1>${escapeHtml(vt('missingTitle'))}</h1><p>${escapeHtml(vt('missingMsg'))}</p><a href="index.html" style="color: var(--blue-accent);">${escapeHtml(vt('backBtn'))}</a></div>`;
        return;
    }
    
    const collectionName = `pola${pola}_videos_${teacher}`;
    const videosCollection = db.collection(collectionName);

    const settingsDocRef = db.collection('siteConfig').doc('playerSettings');
    const videosGrid = document.getElementById('videos-grid');
    const modal = document.getElementById('video-modal');
    const form = document.getElementById('video-form');
    
    const logoutBtn = document.getElementById('logout-btn');
    const searchInput = document.getElementById('search-input');
    const playerSettingsBtn = document.getElementById('player-settings-btn');
    const saveDefaultsBtn = document.getElementById('save-defaults-btn');
    const LOCAL_SETTINGS_KEY = 'kurdishPlayerSettings';

    let sortableInstance = null;
    let localVideosCache = [];
    let globalPlayerSettings = {};

    function applyVideoTranslations() {
        const teacherName = teacher === 'hussein' ? vt('teacherHussein') : vt('teacherSidad');
        document.title = vt('pageTitle');
        const h1 = document.getElementById('videos-page-title') || document.querySelector('.page-header h1');
        if (h1) h1.textContent = vt('headerTitle', pola, teacherName);

        const setText = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
        setText('videos-page-desc', vt('pageDesc'));
        setText('back-to-teachers-link', vt('backTeachers'));
        setText('logout-btn', vt('logout'));
        if (searchInput) searchInput.placeholder = vt('searchPh');

        // Video modal
        setText('lbl-video-lang', vt('lblLang'));
        setText('opt-video-lang-ph', vt('langPh'));
        setText('lbl-video-subject', vt('lblSubject'));
        setText('lbl-video-info', vt('lblInfo'));
        setText('lbl-video-link', vt('lblLink'));
        setText('lbl-subject-align', vt('lblSubjAlign'));
        setText('lbl-info-align', vt('lblInfoAlign'));
        document.querySelectorAll('.align-label-right').forEach(el => el.textContent = vt('alignRight'));
        document.querySelectorAll('.align-label-center').forEach(el => el.textContent = vt('alignCenter'));
        document.querySelectorAll('.align-label-left').forEach(el => el.textContent = vt('alignLeft'));
        setText('video-save-btn', vt('save'));
        setText('video-cancel-btn', vt('close'));

        // Settings modal
        setText('ps-modal-title', vt('psTitle'));
        setText('ps-sec-general', vt('psGeneral'));
        setText('ps-lbl-font', vt('psFont'));
        setText('ps-lbl-width', vt('psWidth'));
        setText('ps-lbl-padding', vt('psPadding'));
        setText('ps-sec-cards', vt('psCards'));
        setText('ps-lbl-bg-color', vt('psBgColor'));
        setText('ps-lbl-opacity', vt('psOpacity'));
        setText('ps-lbl-text-color', vt('psTextColor'));
        setText('ps-lbl-align', vt('psAlign'));
        setText('ps-sec-controls', vt('psControls'));
        setText('ps-lbl-icon-size', vt('psIconSize'));
        setText('ps-lbl-icon-gap', vt('psIconGap'));
        setText('ps-lbl-ctrl-pos', vt('psCtrlPos'));
        setText('ps-lbl-pos-out', vt('psPosOut'));
        setText('ps-lbl-pos-in', vt('psPosIn'));
        setText('ps-sec-hide', vt('psHide'));
        setText('ps-cb-back', vt('cbBack'));
        setText('ps-cb-fwd', vt('cbFwd'));
        setText('ps-cb-vol', vt('cbVol'));
        setText('ps-cb-cc', vt('cbCc'));
        setText('ps-cb-speed', vt('cbSpeed'));
        setText('ps-cb-quality', vt('cbQual'));
        setText('ps-cb-pip', vt('cbPip'));
        setText('ps-cb-full', vt('cbFull'));
        setText('ps-sec-layout', vt('psLayoutSec'));
        setText('edit-layout-btn', vt('psEditLayout'));
        setText('ps-layout-hint', vt('psLayoutHint'));
        setText('save-layout-btn', vt('psSaveLayout'));
        setText('cancel-layout-btn', vt('psCancelLayout'));
        setText('save-defaults-btn', vt('psSaveDefaults'));
        setText('main-close-settings-btn', vt('close'));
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
        renderFilteredVideos();
    });
    
    async function initializePage() {
        applyVideoTranslations();
        await loadAndApplySettings();
        applySavedLayout();
        loadAndRenderVideos();
        window.addEventListener('languageChanged', () => {
            applyVideoTranslations();
            renderFilteredVideos();
        });
    }

    function getScopedVideos(searchTerm) {
        const activeLang = getActiveLang();
        const term = (searchTerm || '').toLowerCase().trim();
        return localVideosCache.filter(v => {
            const vLang = normLang(v.lang || v.dialect, 'ku_ba');
            if (vLang !== activeLang) return false;
            if (!term) return true;
            return (v.subject && v.subject.toLowerCase().includes(term)) ||
                   (v.info && v.info.toLowerCase().includes(term));
        });
    }

    function renderFilteredVideos() {
        const term = searchInput ? searchInput.value : '';
        renderVideos(getScopedVideos(term));
    }

    function loadAndRenderVideos() { 
        videosGrid.innerHTML = `<p style="color:var(--secondary-text); text-align: center; width: 100%;">${escapeHtml(vt('loadingVideos'))}</p>`;
        videosCollection.orderBy('order').onSnapshot(snapshot => {
            localVideosCache = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            renderFilteredVideos();
        }, error => {
            console.error(`Kêşe di standina vîdyoyan ji ${collectionName} da:`, error);
            videosGrid.innerHTML = `<p style="color:red;">${escapeHtml(vt('loadErr', collectionName))}</p>`;
        });
    }

    function getYoutubeId(url) {
        if (!url) return null;
        try {
            const urlObj = new URL(url);
            const host = urlObj.hostname.replace(/^www\./, '');
            if (host === 'youtu.be') return urlObj.pathname.slice(1).split('/')[0] || null;
            if (urlObj.searchParams.get('v')) return urlObj.searchParams.get('v');
            const pathMatch = urlObj.pathname.match(/^\/(?:shorts|embed|live|v)\/([a-zA-Z0-9_-]{6,})/);
            if (pathMatch) return pathMatch[1];
            return null;
        } catch (e) {
            const m = String(url).match(/(?:youtu\.be\/|v=|\/(?:shorts|embed|live)\/)([a-zA-Z0-9_-]{6,})/);
            return m ? m[1] : null;
        }
    }
    const FALLBACK_THUMBNAIL = "data:image/svg+xml;charset=UTF-8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 270"><rect width="480" height="270" fill="#1e293b"/><circle cx="240" cy="135" r="36" fill="#3b82f6"/><polygon points="228,118 228,152 260,135" fill="#ffffff"/></svg>');
    
    function renderVideos(videos) { 
        const isAdmin = document.body.classList.contains('admin-mode');
        videosGrid.innerHTML = ''; 
        if (videos.length === 0 && !isAdmin) {
             videosGrid.innerHTML = `<p style="color:var(--secondary-text); text-align: center; width: 100%;">${escapeHtml(vt('noVideos'))}</p>`;
        }

        videos.forEach(video => { 
            const videoId = getYoutubeId(video.link); 
            const thumbnailUrl = videoId ? `https://img.youtube.com/vi/${videoId}/hqdefault.jpg` : FALLBACK_THUMBNAIL; 
            const subjectAlign = video.subjectAlign || 'start';
            const infoAlign = video.infoAlign || 'center'; 
            const vLang = normLang(video.lang || video.dialect, 'ku_ba');
            const langLabel = typeof window.getLanguageLabelText === 'function' ? window.getLanguageLabelText(vLang) : vLang;

            if (isAdmin) { 
                const itemWrapper = document.createElement('div'); 
                itemWrapper.className = 'admin-video-item'; 
                itemWrapper.dataset.id = video.id; 
                itemWrapper.innerHTML = `
                    <div class="admin-controls-external"><i class="fas fa-edit edit-icon" title="${escapeHtml(vt('editTip'))}"></i><i class="fas fa-trash delete-icon" title="${escapeHtml(vt('deleteTip'))}"></i></div>
                    <div class="video-card">
                        <div class="thumbnail-container"><img src="${thumbnailUrl}" alt="${escapeHtml(video.subject)}" loading="lazy"><i class="fas fa-play play-icon"></i></div>
                        <div class="video-card-text-content">
                            <p class="video-subject" style="text-align: ${subjectAlign};">${escapeHtml(video.subject || '')}</p>
                            <p class="video-info" style="text-align: ${infoAlign};">${escapeHtml(video.info || '')}</p>
                            <span class="video-lang-badge">${escapeHtml(langLabel)}</span>
                        </div>
                        <div class="drag-handle"><i class="fas fa-grip-vertical"></i></div>
                    </div>`; 
                videosGrid.appendChild(itemWrapper); 
            } else { 
                const videoCard = document.createElement('div'); 
                videoCard.className = 'video-card'; 
                if (videoId) videoCard.dataset.videoid = videoId; 
                videoCard.innerHTML = `
                    <div class="thumbnail-container"><img src="${thumbnailUrl}" alt="${escapeHtml(video.subject)}" loading="lazy"><i class="fas fa-play play-icon"></i></div>
                    <div class="video-card-text-content">
                        <p class="video-subject" style="text-align: ${subjectAlign};">${escapeHtml(video.subject || '')}</p>
                        <p class="video-info" style="text-align: ${infoAlign};">${escapeHtml(video.info || '')}</p>
                        <span class="video-lang-badge">${escapeHtml(langLabel)}</span>
                    </div>`; 
                videosGrid.appendChild(videoCard); 
            } 
        }); 
        if (isAdmin) { 
            const addButton = document.createElement('div'); 
            addButton.className = 'add-item-card'; 
            addButton.innerHTML = `<h3><i class="fas fa-plus"></i> ${escapeHtml(vt('addCard'))}</h3>`; 
            addButton.addEventListener('click', () => showModal()); 
            videosGrid.appendChild(addButton); 
            initSortable(); 
        } else {
            if (sortableInstance) {
                sortableInstance.destroy();
                sortableInstance = null;
            }
        }
    }
    
    function initSortable() { if (sortableInstance) sortableInstance.destroy(); sortableInstance = new Sortable(videosGrid, { animation: 150, ghostClass: 'sortable-ghost', filter: '.add-item-card', handle: '.drag-handle', onEnd: async function(evt) { const orderedIds = Array.from(videosGrid.querySelectorAll('.admin-video-item')).map(el => el.dataset.id); const batch = db.batch(); orderedIds.forEach((docId, index) => { batch.update(videosCollection.doc(docId), { order: index }); }); try { await batch.commit(); } catch (error) { console.error(error); } }, }); }
    
    videosGrid.addEventListener('click', e => { 
        const isAdmin = document.body.classList.contains('admin-mode');
        const itemWrapper = e.target.closest('.admin-video-item'); 
        const videoCard = e.target.closest('.video-card'); 
        if (isAdmin && itemWrapper) { 
            const videoId = itemWrapper.dataset.id; 
            const video = localVideosCache.find(v => v.id === videoId); 
            if (!video) return;
            if (e.target.classList.contains('edit-icon')) { 
                showModal(video); 
            } else if (e.target.classList.contains('delete-icon')) { 
                confirmAction(vt('confirmDel', video.subject), () => {
                    videosCollection.doc(videoId).delete().catch(err => notify(vt('saveErr', err.message), 'error'));
                });
            } else if (!e.target.closest('.drag-handle') && !e.target.closest('.admin-controls-external')) { 
                const ytId = getYoutubeId(video.link); 
                if (ytId) playVideo(ytId); 
            } 
        } else if (videoCard && videoCard.dataset.videoid) { 
            playVideo(videoCard.dataset.videoid); 
        } 
    });
    
    function showModal(video = null) { 
        form.reset();
        const editControls = document.getElementById('edit-only-controls');
        const langSelect = document.getElementById('video-lang');
        document.getElementById('video-id').value = video ? video.id : ''; 
        document.getElementById('modal-title').textContent = video ? vt('editModalTitle') : vt('addModalTitle'); 
        if (video) {
            if (langSelect) langSelect.value = normLang(video.lang || video.dialect, 'ku_ba');
            document.getElementById('video-subject').value = video.subject || ''; 
            document.getElementById('video-info').value = video.info || ''; 
            document.getElementById('video-link').value = video.link || '';
            editControls.style.display = 'block';
            const subjRadio = document.querySelector(`input[name="subject-align"][value="${video.subjectAlign || 'right'}"]`);
            if (subjRadio) subjRadio.checked = true;
            const infoRadio = document.querySelector(`input[name="info-align"][value="${video.infoAlign || 'center'}"]`);
            if (infoRadio) infoRadio.checked = true;
        } else {
            if (langSelect) langSelect.value = '';
            editControls.style.display = 'none';
        }
        modal.style.display = 'flex'; 
    }
    
    const pageHeader = document.querySelector('.page-header');
    if (pageHeader) {
        pageHeader.addEventListener('dblclick', () => {
            if (auth.currentUser) return;
            window.location.href = 'login.html';
        });
    }
    
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            auth.signOut().catch((error) => {
                console.error('Sign out error', error);
            }).finally(() => {
                if (window.CloudflareLessons && typeof window.CloudflareLessons.logoutUser === 'function') {
                    window.CloudflareLessons.logoutUser({ skipRedirect: true });
                }
                window.location.href = 'index.html';
            });
        });
    }

    modal.querySelector('.btn-cancel').addEventListener('click', () => modal.style.display = 'none');
    
    form.addEventListener('submit', async e => { 
        e.preventDefault();
        if (!document.body.classList.contains('admin-mode')) {
            notify(vt('noPerm'), 'error');
            return;
        }

        const langVal = document.getElementById('video-lang') ? normLang(document.getElementById('video-lang').value, '') : '';
        if (!langVal) {
            notify(vt('langReq'), 'warning');
            return;
        }

        const saveButton = form.querySelector('.btn-save');
        saveButton.disabled = true;
        saveButton.textContent = vt('saving');

        const id = document.getElementById('video-id').value;

        try {
            const videoData = { 
                lang: langVal,
                dialect: typeof window.langToDialect === 'function' ? window.langToDialect(langVal) : langVal,
                subject: document.getElementById('video-subject').value,
                info: document.getElementById('video-info').value,
                link: document.getElementById('video-link').value 
            };
            
            if (id) { 
                videoData.subjectAlign = document.querySelector('input[name="subject-align"]:checked')?.value || 'start';
                videoData.infoAlign = document.querySelector('input[name="info-align"]:checked')?.value || 'center';
                await videosCollection.doc(id).update(videoData); 
            } else { 
                videoData.order = localVideosCache.length; 
                videoData.subjectAlign = 'start';
                videoData.infoAlign = 'center';
                await videosCollection.add(videoData); 
            } 
            
            modal.style.display = 'none';
        } catch (error) {
            console.error("Kêşe di tomarkirina vîdyoyê da: ", error);
            notify(vt('saveErr', error.message), 'error');
        } finally {
            saveButton.disabled = false;
            saveButton.textContent = vt('save');
        }
    });

    searchInput.addEventListener('input', () => { 
        renderFilteredVideos();
    });
    
    const playerModal = document.getElementById('video-player-modal');
    const closePlayerBtn = document.getElementById('close-player-btn');
    const playerContainer = document.getElementById('player-container');
    const progressBarContainer = document.querySelector('.progress-bar-container');
    const progressBarFilled = document.getElementById('progress-bar-filled');
    const progressBarThumb = document.getElementById('progress-bar-thumb');
    const currentTimeEl = document.getElementById('current-time');
    const totalDurationEl = document.getElementById('total-duration');
    const lockScreenBtn = document.getElementById('lock-screen-btn');
    const gestureOverlay = document.getElementById('gesture-overlay');
    const gestureFeedback = document.getElementById('gesture-feedback');
    const brightnessOverlay = document.getElementById('brightness-overlay');
    let player, progressInterval, controlsTimeout, singleTapTimeout, feedbackTimeout;
    let touchStartX, touchStartY, isDragging = false, gestureAction = null, lastTap = 0;
    const masterControlsMap = {};
    document.querySelectorAll('#video-player-modal .control-item-wrapper').forEach(wrapper => { masterControlsMap[wrapper.dataset.controlId] = wrapper; });
    const qualityMenu = masterControlsMap.quality?.querySelector('.quality-menu');
    const speedMenu = masterControlsMap.speed?.querySelector('.quality-menu');
    const ccMenu = masterControlsMap.cc?.querySelector('.quality-menu');
    function formatTime(seconds) { if (isNaN(seconds)) return '00:00'; const date = new Date(null); date.setSeconds(seconds); return date.toISOString().substr(14, 5); }
    function updateProgressBar() { if (!player || typeof player.getCurrentTime !== 'function') return; const currentTime = player.getCurrentTime(); const duration = player.getDuration(); if (duration > 0) { const progressPercent = (currentTime / duration) * 100; progressBarFilled.style.width = `${progressPercent}%`; progressBarThumb.style.left = `${progressPercent}%`; currentTimeEl.textContent = formatTime(currentTime); totalDurationEl.textContent = formatTime(duration); } }
    function updatePlayPauseIcon(state) { if (masterControlsMap['play-pause']) masterControlsMap['play-pause'].querySelector('i').className = (state === YT.PlayerState.PLAYING) ? 'fas fa-pause' : 'fas fa-play'; }
    function updateVolumeIcon() { if(!player || !masterControlsMap.volume) return; const volume = player.getVolume(); const icon = masterControlsMap.volume.querySelector('#volume-btn i'); if (player.isMuted() || volume === 0) icon.className = 'fas fa-volume-xmark'; else if (volume < 50) icon.className = 'fas fa-volume-low'; else icon.className = 'fas fa-volume-high'; }
    function showControlsTemporarily() { if (playerContainer.classList.contains('locked')) return; playerContainer.classList.add('controls-visible'); clearTimeout(controlsTimeout); if (player && player.getPlayerState() === YT.PlayerState.PLAYING) { controlsTimeout = setTimeout(() => playerContainer.classList.remove('controls-visible'), 5000); } }
    function onPlayerReady(event) { event.target.playVideo(); if (masterControlsMap.volume) { masterControlsMap.volume.querySelector('#volume-slider').value = player.getVolume(); updateVolumeIcon(); } }
    function onPlayerStateChange(event) { updatePlayPauseIcon(event.data); if (event.data === YT.PlayerState.PLAYING) { if (progressInterval) clearInterval(progressInterval); progressInterval = setInterval(updateProgressBar, 250); populateQualityMenu(player); populateSpeedMenu(player); populateCCMenu(player); showControlsTemporarily(); } else { clearInterval(progressInterval); clearTimeout(controlsTimeout); playerContainer.classList.add('controls-visible'); } if (event.data === YT.PlayerState.ENDED) { closePlayer(); } }
    function playVideo(videoId, retryCount = 0) {
        if (!videoId) return;
        playerModal.style.display = 'flex';
        document.body.style.overflow = 'hidden';
        if (player && typeof player.loadVideoById === 'function') {
            player.loadVideoById(videoId);
        } else if (typeof YT !== 'undefined' && typeof YT.Player === 'function') {
            player = new YT.Player('youtube-player', {
                height: '100%',
                width: '100%',
                videoId: videoId,
                playerVars: { 'playsinline': 1, 'controls': 0, 'showinfo': 0, 'rel': 0, 'iv_load_policy': 3, 'modestbranding': 1, 'disablekb': 1 },
                events: { 'onReady': onPlayerReady, 'onStateChange': onPlayerStateChange }
            });
        } else if (retryCount < 25) {
            setTimeout(() => playVideo(videoId, retryCount + 1), 200);
            return;
        }
        showControlsTemporarily();
    }
    function closePlayer() { if (player && typeof player.stopVideo === 'function') player.stopVideo(); if (document.pictureInPictureElement) document.exitPictureInPicture(); playerModal.style.display = 'none'; document.body.style.overflow = 'auto'; clearInterval(progressInterval); playerContainer.classList.remove('locked', 'controls-visible'); lockScreenBtn.querySelector('i').className = 'fas fa-lock'; brightnessOverlay.style.opacity = 0; }
    function togglePlayPause() { if (!player) return; const state = player.getPlayerState(); if (state === YT.PlayerState.PLAYING) player.pauseVideo(); else player.playVideo(); }
    function toggleFullscreen() { const elem = document.getElementById('video-player-modal'); const isFullscreen = document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement; if (isFullscreen) { if (document.exitFullscreen) { document.exitFullscreen(); } else if (document.webkitExitFullscreen) { document.webkitExitFullscreen(); } else if (document.mozCancelFullScreen) { document.mozCancelFullScreen(); } else if (document.msExitFullscreen) { document.msExitFullscreen(); } } else { if (elem.requestFullscreen) { elem.requestFullscreen(); } else if (elem.webkitRequestFullscreen) { elem.webkitRequestFullscreen(); } else if (elem.mozRequestFullScreen) { elem.mozRequestFullScreen(); } else if (elem.msRequestFullscreen) { elem.msRequestFullscreen(); } } }
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) { if(playerContainer.classList.contains('locked')) { playerContainer.classList.remove('locked'); lockScreenBtn.querySelector('i').className = 'fas fa-lock'; } } });
    function togglePip() { if (!document.pictureInPictureEnabled) { notify(vt('pipUnsupported'), 'warning'); return; } if (document.pictureInPictureElement) { document.exitPictureInPicture(); } else { player.getIframe().requestPictureInPicture().catch(error => console.error("PiP Error:", error)); } }
    function toggleMute() { if (!player || !masterControlsMap.volume) return; if (player.isMuted()) player.unMute(); else player.mute(); masterControlsMap.volume.querySelector('#volume-slider').value = player.isMuted() ? 0 : player.getVolume(); updateVolumeIcon(); }
    function populateQualityMenu(p) { if (!masterControlsMap.quality) return; const q = p.getAvailableQualityLevels(); if(!q || q.length === 0) { masterControlsMap.quality.style.display = 'none'; return; } masterControlsMap.quality.style.display = 'flex'; const c = p.getPlaybackQuality(); qualityMenu.innerHTML = ''; const l = { 'highres': '4K+', 'hd2160': '2160p', 'hd1440': '1440p', 'hd1080': '1080p', 'hd720': '720p', 'large': '480p', 'medium': '360p', 'small': '240p', 'tiny': '144p', 'auto': vt('auto') }; [...new Set(['auto',...q])].forEach(v => { const i = document.createElement('div'); i.className = 'quality-item'; i.textContent = l[v] || v; if (v === c) i.classList.add('active'); i.addEventListener('click', e => { e.stopPropagation(); p.setPlaybackQuality(v); qualityMenu.classList.remove('visible'); }); qualityMenu.appendChild(i); }); }
    function populateCCMenu(p) { if (!masterControlsMap.cc) return; p.loadModule('captions'); setTimeout(() => { try { const o = p.getOptions('captions'); const ccBtn = masterControlsMap.cc.querySelector('button'); if (!o || !o.tracklist || o.tracklist.length === 0) { masterControlsMap.cc.style.display = 'none'; return; } masterControlsMap.cc.style.display = 'flex'; const t = o.tracklist, c = o.track || {}; ccMenu.innerHTML = ''; const off = document.createElement('div'); off.className = 'quality-item'; off.textContent = vt('off'); if (Object.keys(c).length === 0) off.classList.add('active'); off.addEventListener('click', e => { e.stopPropagation(); p.setOption('captions', 'track', {}); ccMenu.classList.remove('visible'); ccBtn.classList.remove('active'); }); ccMenu.appendChild(off); t.forEach(tr => { const i = document.createElement('div'); i.className = 'quality-item'; i.textContent = tr.displayName; if (c.languageCode === tr.languageCode) { i.classList.add('active'); ccBtn.classList.add('active'); } i.addEventListener('click', e => { e.stopPropagation(); p.setOption('captions', 'track', { 'languageCode': tr.languageCode }); ccMenu.classList.remove('visible'); setTimeout(() => populateCCMenu(p), 200); }); ccMenu.appendChild(i); }); } catch(e){ masterControlsMap.cc.style.display = 'none'; } }, 1500); }
    function populateSpeedMenu(p) { if (!masterControlsMap.speed) return; const r = p.getAvailablePlaybackRates(); if(!r || r.length <= 1) { masterControlsMap.speed.style.display = 'none'; return; } masterControlsMap.speed.style.display = 'flex'; const c = p.getPlaybackRate(); speedMenu.innerHTML = ''; r.forEach(rate => { const i = document.createElement('div'); i.className = 'quality-item'; i.textContent = rate === 1 ? vt('normal') : `${rate}x`; if (rate === c) i.classList.add('active'); i.addEventListener('click', e => { e.stopPropagation(); p.setPlaybackRate(rate); speedMenu.classList.remove('visible'); }); speedMenu.appendChild(i); }); }
    closePlayerBtn.addEventListener('click', (e) => { e.stopPropagation(); const isFullscreen = document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement; if (isFullscreen) { if (document.exitFullscreen) { document.exitFullscreen(); } else if (document.webkitExitFullscreen) { document.webkitExitFullscreen(); } else if (document.mozCancelFullScreen) { document.mozCancelFullScreen(); } else if (document.msExitFullscreen) { document.msExitFullscreen(); } } else { closePlayer(); } });
    Object.values(masterControlsMap).forEach(wrapper => { const btn = wrapper.querySelector('button'); const slider = wrapper.querySelector('input[type="range"]'); if (btn) { btn.addEventListener('click', (e) => { e.stopPropagation(); switch(wrapper.dataset.controlId) { case 'play-pause': togglePlayPause(); break; case 'skip-forward': if(player) player.seekTo(player.getCurrentTime() + 10, true); break; case 'skip-backward': if(player) player.seekTo(player.getCurrentTime() - 10, true); break; case 'fullscreen': toggleFullscreen(); break; case 'pip': togglePip(); break; case 'volume': toggleMute(); break; case 'quality': case 'cc': case 'speed': const currentMenu = wrapper.querySelector('.quality-menu'); const wasVisible = currentMenu.classList.contains('visible'); [qualityMenu, ccMenu, speedMenu].forEach(menu => menu && menu.classList.remove('visible')); if (!wasVisible) currentMenu.classList.add('visible'); break; } }); } if (slider) { slider.addEventListener('input', (e) => { e.stopPropagation(); if(player) { player.setVolume(e.target.value); if(player.isMuted()) player.unMute(); updateVolumeIcon(); } }); } });
    document.addEventListener('click', () => [qualityMenu, ccMenu, speedMenu].forEach(menu => menu && menu.classList.remove('visible')));
    lockScreenBtn.addEventListener('click', (e) => { e.stopPropagation(); const isLocked = playerContainer.classList.toggle('locked'); lockScreenBtn.querySelector('i').className = isLocked ? 'fas fa-unlock' : 'fas fa-lock'; if (isLocked) { playerContainer.classList.remove('controls-visible'); } else { showControlsTemporarily(); } });
    playerContainer.addEventListener('mousemove', showControlsTemporarily);
    let isSeeking = false;
    const seekOnProgressBar = (e) => { e.stopPropagation(); if (!player || player.getDuration() === 0) return; const rect = progressBarContainer.getBoundingClientRect(); const clientX = e.type.includes('touch') ? e.touches[0].clientX : e.clientX; const newTimeFraction = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)); player.seekTo(newTimeFraction * player.getDuration(), true); updateProgressBar(); };
    const handleSeekMove = (e) => { if(isSeeking) seekOnProgressBar(e); };
    const stopSeeking = () => { isSeeking = false; document.removeEventListener('mousemove', handleSeekMove); document.removeEventListener('mouseup', stopSeeking); document.removeEventListener('touchmove', handleSeekMove); document.removeEventListener('touchend', stopSeeking); };
    progressBarContainer.addEventListener('mousedown', (e) => { isSeeking = true; seekOnProgressBar(e); document.addEventListener('mousemove', handleSeekMove); document.addEventListener('mouseup', stopSeeking); });
    progressBarContainer.addEventListener('touchstart', (e) => { isSeeking = true; seekOnProgressBar(e); document.addEventListener('touchmove', handleSeekMove); document.addEventListener('touchend', stopSeeking); });
    function showGestureFeedback(iconClass, value) { gestureFeedback.querySelector('i').className = `fas ${iconClass}`; gestureFeedback.querySelector('span').textContent = value; gestureFeedback.classList.add('visible'); clearTimeout(feedbackTimeout); }
    function hideGestureFeedback() { feedbackTimeout = setTimeout(() => gestureFeedback.classList.remove('visible'), 500); }
    gestureOverlay.addEventListener('touchstart', (e) => { if (e.touches.length === 1) { touchStartX = e.touches[0].clientX; touchStartY = e.touches[0].clientY; isDragging = false; gestureAction = null; setTimeout(() => { isDragging = true; }, 100); } }, { passive: true });
    gestureOverlay.addEventListener('touchmove', (e) => { if (!isDragging || e.touches.length !== 1 || !player || playerContainer.classList.contains('locked')) return; const touchCurrentX = e.touches[0].clientX; const touchCurrentY = e.touches[0].clientY; const deltaY = touchStartY - touchCurrentY; const deltaX = touchStartX - touchCurrentX; if (!gestureAction && (Math.abs(deltaY) > 10 || Math.abs(deltaX) > 10)) { gestureAction = Math.abs(deltaY) > Math.abs(deltaX) ? (touchCurrentX < window.innerWidth / 2 ? 'brightness' : 'volume') : 'seek'; } if (gestureAction === 'volume' || gestureAction === 'brightness') { e.preventDefault(); if (gestureAction === 'volume') { let newVolume = Math.round(player.getVolume() + (deltaY / 5)); newVolume = Math.max(0, Math.min(100, newVolume)); player.setVolume(newVolume); if(player.isMuted()) player.unMute(); if (masterControlsMap.volume) masterControlsMap.volume.querySelector('#volume-slider').value = newVolume; updateVolumeIcon(); showGestureFeedback('fa-volume-high', `${newVolume}%`); } else { let newOpacity = parseFloat(brightnessOverlay.style.opacity || 0) - (deltaY / 200); newOpacity = Math.max(0, Math.min(0.8, newOpacity)); brightnessOverlay.style.opacity = newOpacity; const brightnessPercent = Math.round((1 - newOpacity / 0.8) * 100); showGestureFeedback('fa-sun', `${brightnessPercent}%`); } touchStartY = touchCurrentY; } }, { passive: false });
    gestureOverlay.addEventListener('touchend', () => { if (isDragging) { setTimeout(() => { isDragging = false }, 100); hideGestureFeedback(); } });
    gestureOverlay.addEventListener('touchend', function(event) { let currentTime = new Date().getTime(); let tapLength = currentTime - lastTap; clearTimeout(singleTapTimeout); if (playerContainer.classList.contains('locked')) { playerContainer.classList.add('controls-visible'); setTimeout(() => playerContainer.classList.remove('controls-visible'), 1000); return; } if (tapLength < 300 && tapLength > 0) { event.preventDefault(); if (!player) return; const rect = gestureOverlay.getBoundingClientRect(); if (event.changedTouches[0].clientX < rect.left + rect.width / 3) { player.seekTo(player.getCurrentTime() - 10, true); showGestureFeedback('fa-backward', '-10s'); } else if (event.changedTouches[0].clientX > rect.left + rect.width * 2 / 3) { player.seekTo(player.getCurrentTime() + 10, true); showGestureFeedback('fa-forward', '+10s'); } else { togglePlayPause(); } hideGestureFeedback(); } else { singleTapTimeout = setTimeout(function() { if (playerContainer.classList.contains('controls-visible')) { playerContainer.classList.remove('controls-visible'); clearTimeout(controlsTimeout); } else { showControlsTemporarily(); } }, 250); } lastTap = currentTime; });
    const playerSettingsModal = document.getElementById('player-settings-modal');
    const iconSizeSlider = document.getElementById('icon-size-slider'); const iconSizeValue = document.getElementById('icon-size-value'); const iconSpacingSlider = document.getElementById('icon-spacing-slider'); const iconSpacingValue = document.getElementById('icon-spacing-value'); const controlsPosRadios = document.querySelectorAll('input[name="controls-position"]'); const hideCheckboxes = document.querySelectorAll('.checkbox-group input[type="checkbox"]'); let dynamicStyles = document.createElement('style'); document.head.appendChild(dynamicStyles);
    const cardTitleBgColor = document.getElementById('card-title-bg-color'); const cardTitleBgText = document.getElementById('card-title-bg-text'); const cardTitleBgOpacitySlider = document.getElementById('card-title-bg-opacity-slider'); const cardTitleBgOpacityValue = document.getElementById('card-title-bg-opacity-value'); const cardTitleTextColor = document.getElementById('card-title-text-color'); const cardTitleTextText = document.getElementById('card-title-text-text'); const cardTitleAlignRadios = document.querySelectorAll('input[name="card-title-align"]'); const fontSelector = document.getElementById('font-selector'); const cardWidthSlider = document.getElementById('card-width-slider'); const cardWidthValue = document.getElementById('card-width-value'); const cardTitlePaddingSlider = document.getElementById('card-title-padding-slider'); const cardTitlePaddingValue = document.getElementById('card-title-padding-value');
    function hexToRgb(hex) { let result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex); return result ? { r: parseInt(result[1], 16), g: parseInt(result[2], 16), b: parseInt(result[3], 16) } : null; }
    function rgbToHex(r, g, b) { return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase(); }
    function applyPlayerSettings() {
        const settings = globalPlayerSettings;
        let css = `.player-controls .control-btn { font-size: ${settings.iconSize}rem !important; } .player-controls .play-pause-main { font-size: ${settings.iconSize * 1.2}rem !important; } .player-controls .controls-left, .player-controls .controls-center, .player-controls .controls-right { gap: ${settings.iconSpacing}px !important; }`;
        if(settings.hiddenControls){ Object.keys(settings.hiddenControls).forEach(selector => { if (settings.hiddenControls[selector]) { css += `.player-controls ${selector} { display: none !important; }`; } else { css += `.player-controls ${selector} { display: flex !important; }`; } }); }
        dynamicStyles.innerHTML = css;
        playerContainer.classList.toggle('controls-inside', settings.position === 'inside');
        document.documentElement.style.setProperty('--main-font-family', settings.mainFont);
        document.documentElement.style.setProperty('--card-min-width', `${settings.cardWidth}px`);
        document.documentElement.style.setProperty('--card-title-padding', `${settings.cardTitlePadding}px`);
        document.documentElement.style.setProperty('--card-title-bg', settings.cardTitleBg);
        document.documentElement.style.setProperty('--card-title-color', settings.cardTitleTextColor);
    }
    function getCurrentSettingsFromUI() {
        const hiddenControls = {};
        hideCheckboxes.forEach(cb => { hiddenControls[cb.dataset.control] = cb.checked; });
        const rgb = hexToRgb(cardTitleBgColor.value);
        const opacity = cardTitleBgOpacitySlider.value;
        const bgColorRgba = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${opacity})`;
        return { iconSize: parseFloat(iconSizeSlider.value), iconSpacing: parseInt(iconSpacingSlider.value), position: document.querySelector('input[name="controls-position"]:checked')?.value || 'outside', hiddenControls: hiddenControls, cardTitleBg: bgColorRgba, cardTitleTextColor: cardTitleTextColor.value, mainFont: fontSelector.value, cardWidth: parseInt(cardWidthSlider.value), cardTitlePadding: parseInt(cardTitlePaddingSlider.value), };
    }
    function saveLocalSettings() { const uiSettings = getCurrentSettingsFromUI(); globalPlayerSettings = { ...globalPlayerSettings, ...uiSettings }; localStorage.setItem(LOCAL_SETTINGS_KEY, JSON.stringify(globalPlayerSettings)); applyPlayerSettings(); }
    async function saveGlobalDefaults() { 
        const isAdmin = document.body.classList.contains('admin-mode');
        if (!isAdmin) return; 
        const currentSettings = { ...globalPlayerSettings, ...getCurrentSettingsFromUI() }; 
        try { 
            await settingsDocRef.set(currentSettings, { merge: true }); 
            notify(vt('defaultsSaved'), 'success'); 
        } catch (error) { 
            console.error("Error saving global defaults:", error); 
            notify(vt('defaultsErr'), 'error'); 
        } 
    }
    function updateUIFromSettings(settings) {
        if(iconSizeSlider) { iconSizeSlider.value = settings.iconSize; iconSizeValue.textContent = settings.iconSize; }
        if(iconSpacingSlider) { iconSpacingSlider.value = settings.iconSpacing; iconSpacingValue.textContent = settings.iconSpacing; }
        const posRadio = document.querySelector(`input[name="controls-position"][value="${settings.position}"]`);
        if(posRadio) posRadio.checked = true;
        hideCheckboxes.forEach(cb => { cb.checked = settings.hiddenControls?.[cb.dataset.control] || false; });
        if(settings.cardTitleBg) {
            const bgMatch = settings.cardTitleBg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
            if (bgMatch) { const [, r, g, b, a = 1] = bgMatch; if(cardTitleBgColor) cardTitleBgColor.value = rgbToHex(parseInt(r), parseInt(g), parseInt(b)); if(cardTitleBgOpacitySlider) cardTitleBgOpacitySlider.value = a; if(cardTitleBgText) cardTitleBgText.value = settings.cardTitleBg; if(cardTitleBgOpacityValue) cardTitleBgOpacityValue.textContent = Math.round(a * 100); }
        }
        if(cardTitleTextColor) { cardTitleTextColor.value = settings.cardTitleTextColor; cardTitleTextText.value = settings.cardTitleTextColor; }
        if(fontSelector) fontSelector.value = settings.mainFont;
        if(cardWidthSlider) { cardWidthSlider.value = settings.cardWidth; cardWidthValue.textContent = settings.cardWidth; }
        if(cardTitlePaddingSlider) { cardTitlePaddingSlider.value = settings.cardTitlePadding; cardTitlePaddingValue.textContent = settings.cardTitlePadding; }
    }
    async function loadAndApplySettings() {
        const defaults = { iconSize: 1.2, iconSpacing: 10, position: 'inside', hiddenControls: {}, cardTitleBg: 'rgba(30, 30, 30, 1)', cardTitleTextColor: '#FFFFFF', mainFont: "'Noto Kufi Arabic', sans-serif", cardWidth: 300, cardTitlePadding: 15, controlsLayout: { left: ['volume'], center: ['skip-forward', 'play-pause', 'skip-backward'], right: ['quality', 'cc', 'pip', 'speed', 'fullscreen'] } };
        let finalSettings;
        const localSettingsJSON = localStorage.getItem(LOCAL_SETTINGS_KEY);
        if (localSettingsJSON) { finalSettings = { ...defaults, ...JSON.parse(localSettingsJSON) }; } else { try { const doc = await settingsDocRef.get(); const cloudDefaults = doc.exists ? doc.data() : {}; finalSettings = { ...defaults, ...cloudDefaults }; } catch (e) { console.error("Error loading settings from Cloudflare, using defaults.", e); finalSettings = defaults; } }
        globalPlayerSettings = finalSettings;
        updateUIFromSettings(finalSettings);
        applyPlayerSettings();
    }
    const editLayoutBtn = document.getElementById('edit-layout-btn');
    const saveLayoutBtn = document.getElementById('save-layout-btn');
    const cancelLayoutBtn = document.getElementById('cancel-layout-btn');
    const layoutEditControls = document.getElementById('layout-edit-controls');
    const layoutPreviewContainer = document.getElementById('layout-editor-preview');
    const mainCloseSettingsBtn = document.getElementById('main-close-settings-btn');
    let layoutSortableInstances = [];
    function enableLayoutEditing() { layoutPreviewContainer.innerHTML = ''; const previewControls = document.querySelector('.player-controls .controls-main').cloneNode(true); previewControls.querySelector('.controls-left').innerHTML = ''; previewControls.querySelector('.controls-center').innerHTML = ''; previewControls.querySelector('.controls-right').innerHTML = ''; const layout = globalPlayerSettings.controlsLayout || { left: ['volume'], center: ['skip-forward', 'play-pause', 'skip-backward'], right: ['speed', 'cc', 'quality', 'pip', 'fullscreen'] }; const allClonedIcons = {}; Object.keys(masterControlsMap).forEach(id => { allClonedIcons[id] = masterControlsMap[id].cloneNode(true); }); const previewLeft = previewControls.querySelector('.controls-left'); layout.left.forEach(id => { if (allClonedIcons[id]) previewLeft.appendChild(allClonedIcons[id]); }); const previewCenter = previewControls.querySelector('.controls-center'); layout.center.forEach(id => { if (allClonedIcons[id]) previewCenter.appendChild(allClonedIcons[id]); }); const previewRight = previewControls.querySelector('.controls-right'); layout.right.forEach(id => { if (allClonedIcons[id]) previewRight.appendChild(allClonedIcons[id]); }); layoutPreviewContainer.appendChild(previewControls); layoutSortableInstances = []; layoutPreviewContainer.querySelectorAll('.controls-left, .controls-center, .controls-right').forEach(container => { layoutSortableInstances.push(new Sortable(container, { group: 'player-controls-editor', animation: 150, ghostClass: 'sortable-ghost' })); }); layoutEditControls.style.display = 'block'; editLayoutBtn.style.display = 'none'; }
    function disableLayoutEditing() { layoutSortableInstances.forEach(instance => instance.destroy()); layoutSortableInstances = []; layoutPreviewContainer.innerHTML = ''; layoutEditControls.style.display = 'none'; editLayoutBtn.style.display = 'block'; }
    async function saveLayout() { const layout = { left: Array.from(layoutSortableInstances[0].el.children).map(item => item.dataset.controlId), center: Array.from(layoutSortableInstances[1].el.children).map(item => item.dataset.controlId), right: Array.from(layoutSortableInstances[2].el.children).map(item => item.dataset.controlId) }; globalPlayerSettings.controlsLayout = layout; saveLocalSettings(); applySavedLayout(); disableLayoutEditing(); }
    function applySavedLayout() { try { const rootElement = document.querySelector('#video-player-modal'); const savedLayout = globalPlayerSettings.controlsLayout || { left: ['volume'], center: ['skip-forward', 'play-pause', 'skip-backward'], right: ['speed', 'cc', 'quality', 'pip', 'fullscreen'] }; const controlsLeft = rootElement.querySelector('.controls-left'); const controlsCenter = rootElement.querySelector('.controls-center'); const controlsRight = rootElement.querySelector('.controls-right'); controlsLeft.innerHTML = ''; controlsCenter.innerHTML = ''; controlsRight.innerHTML = ''; savedLayout.left.forEach(id => { if (masterControlsMap[id]) controlsLeft.appendChild(masterControlsMap[id]); }); savedLayout.center.forEach(id => { if (masterControlsMap[id]) controlsCenter.appendChild(masterControlsMap[id]); }); savedLayout.right.forEach(id => { if (masterControlsMap[id]) controlsRight.appendChild(masterControlsMap[id]); }); } catch (e) { console.error("Failed to apply saved layout:", e); } }
    if(playerSettingsBtn) playerSettingsBtn.addEventListener('click', () => playerSettingsModal.style.display = 'flex');
    if(mainCloseSettingsBtn) mainCloseSettingsBtn.addEventListener('click', () => { disableLayoutEditing(); playerSettingsModal.style.display = 'none'; });
    if(iconSizeSlider) iconSizeSlider.addEventListener('input', e => { iconSizeValue.textContent = e.target.value; saveLocalSettings(); });
    if(iconSpacingSlider) iconSpacingSlider.addEventListener('input', e => { iconSpacingValue.textContent = e.target.value; saveLocalSettings(); });
    controlsPosRadios.forEach(radio => radio.addEventListener('change', saveLocalSettings));
    hideCheckboxes.forEach(cb => cb.addEventListener('change', saveLocalSettings));
    if(fontSelector) fontSelector.addEventListener('change', saveLocalSettings);
    if(cardWidthSlider) cardWidthSlider.addEventListener('input', e => { cardWidthValue.textContent = e.target.value; saveLocalSettings(); });
    if(cardTitlePaddingSlider) cardTitlePaddingSlider.addEventListener('input', e => { cardTitlePaddingValue.textContent = e.target.value; saveLocalSettings(); });
    if(editLayoutBtn) editLayoutBtn.addEventListener('click', enableLayoutEditing);
    if(saveLayoutBtn) saveLayoutBtn.addEventListener('click', saveLayout);
    if(cancelLayoutBtn) cancelLayoutBtn.addEventListener('click', disableLayoutEditing);
    if(saveDefaultsBtn) saveDefaultsBtn.addEventListener('click', saveGlobalDefaults);
    function syncBgColorFromPicker() { const rgb = hexToRgb(cardTitleBgColor.value); if (!rgb) return; const opacity = cardTitleBgOpacitySlider.value; cardTitleBgText.value = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${opacity})`; cardTitleBgOpacityValue.textContent = Math.round(opacity * 100); saveLocalSettings(); }
    function syncBgColorFromText() { const tempDiv = document.createElement('div'); tempDiv.style.color = cardTitleBgText.value; if(tempDiv.style.color !== '') { const computedColor = window.getComputedStyle(tempDiv).color; const match = computedColor.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/); if (match) { const [, r, g, b, a = 1] = match; cardTitleBgColor.value = rgbToHex(parseInt(r), parseInt(g), parseInt(b)); cardTitleBgOpacitySlider.value = a; cardTitleBgOpacityValue.textContent = Math.round(a * 100); saveLocalSettings(); } } }
    function syncTextColorFromPicker() { cardTitleTextText.value = cardTitleTextColor.value; saveLocalSettings(); }
    function syncTextColorFromText() { const tempDiv = document.createElement('div'); tempDiv.style.color = cardTitleTextText.value; if(tempDiv.style.color !== '') { const computedColor = window.getComputedStyle(tempDiv).color; const match = computedColor.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/); if(match) { cardTitleTextColor.value = rgbToHex(parseInt(match[1]), parseInt(match[2]), parseInt(match[3])); saveLocalSettings(); } } }
    if(cardTitleBgColor) cardTitleBgColor.addEventListener('input', syncBgColorFromPicker);
    if(cardTitleBgOpacitySlider) cardTitleBgOpacitySlider.addEventListener('input', syncBgColorFromPicker);
    if(cardTitleBgText) cardTitleBgText.addEventListener('input', syncBgColorFromText);
    if(cardTitleTextColor) cardTitleTextColor.addEventListener('input', syncTextColorFromPicker);
    if(cardTitleTextText) cardTitleTextText.addEventListener('input', syncTextColorFromText);

    initializePage();
});
