// =========================================================================
// Educational Data Engine & Synchronization (UPDATED)
// Manages: 
// 1. Grades (KG to 12) & Student Chosen Grades Filter
// 2. Comprehensive Curriculum Subjects (Chemistry, Physics, Biology, Math, etc.)
// 3. Multi-Format Malzama Uploads & Viewing (PowerPoint, HTML, Image, PDF)
// 4. Strict Language-Based Filtering (Badini, Sorani, Arabic, English)
// 5. Teachers Registry sorted by Views & Admin Approval Workflow
// =========================================================================

var SUPER_ADMIN_EMAIL = window.SUPER_ADMIN_EMAIL || "hussein.zebary.chemistry96@gmail.com";

const GRADES_CONFIG = [
    { id: 'kg', name: 'باخچەی ساوایان', shortName: 'باخچە', nameKuSo: 'باخچەی ساوایان', shortKuSo: 'باخچە', nameAr: 'روضة الأطفال', shortAr: 'الروضة', nameEn: 'Kindergarten', shortEn: 'KG', nameSyr: 'ܓܢܬ ܝܠܕ̈ܐ (باخچە)', shortSyr: 'ܓܢܬܐ', level: 'kindergarten', icon: 'fa-shapes', color: '#ff7b54' },
    { id: '1', name: 'پۆلا ١ (ئێکێ)', shortName: 'پۆلا ١', nameKuSo: 'پۆلی ١ (یەکەم)', shortKuSo: 'پۆلی ١', nameAr: 'الصف الأول الابتدائي', shortAr: 'الأول', nameEn: 'Grade 1', shortEn: 'Grade 1', nameSyr: 'ܣܕܪܐ ܩܕܡܝܐ (١)', shortSyr: 'ܣܕܪܐ ١', level: 'primary', icon: 'fa-child', color: '#4d96ff' },
    { id: '2', name: 'پۆلا ٢ (دووێ)', shortName: 'پۆلا ٢', nameKuSo: 'پۆلی ٢ (دووەم)', shortKuSo: 'پۆلی ٢', nameAr: 'الصف الثاني الابتدائي', shortAr: 'الثاني', nameEn: 'Grade 2', shortEn: 'Grade 2', nameSyr: 'ܣܕܪܐ ܬܪܝܢܐ (٢)', shortSyr: 'ܣܕܪܐ ٢', level: 'primary', icon: 'fa-pencil-alt', color: '#6bc670' },
    { id: '3', name: 'پۆلا ٣ (سێیێ)', shortName: 'پۆلا ٣', nameKuSo: 'پۆلی ٣ (سێیەم)', shortKuSo: 'پۆلی ٣', nameAr: 'الصف الثالث الابتدائي', shortAr: 'الثالث', nameEn: 'Grade 3', shortEn: 'Grade 3', nameSyr: 'ܣܕܪܐ ܬܠܝܬܝܐ (٣)', shortSyr: 'ܣܕܪܐ ٣', level: 'primary', icon: 'fa-book-reader', color: '#ffb26b' },
    { id: '4', name: 'پۆلا ٤ (چارێ)', shortName: 'پۆلا ٤', nameKuSo: 'پۆلی ٤ (چوارەم)', shortKuSo: 'پۆلی ٤', nameAr: 'الصف الرابع الابتدائي', shortAr: 'الرابع', nameEn: 'Grade 4', shortEn: 'Grade 4', nameSyr: 'ܣܕܪܐ ܪܒܝܥܝܐ (٤)', shortSyr: 'ܣܕܪܐ ٤', level: 'primary', icon: 'fa-lightbulb', color: '#9d4edd' },
    { id: '5', name: 'پۆلا ٥ (پێنجێ)', shortName: 'پۆلا ٥', nameKuSo: 'پۆلی ٥ (پێنجەم)', shortKuSo: 'پۆلی ٥', nameAr: 'الصف الخامس الابتدائي', shortAr: 'الخامس', nameEn: 'Grade 5', shortEn: 'Grade 5', nameSyr: 'ܣܕܪܐ ܚܡܝܫܝܐ (٥)', shortSyr: 'ܣܕܪܐ ٥', level: 'primary', icon: 'fa-atom', color: '#00b4d8' },
    { id: '6', name: 'پۆلا ٦ (شەشێ)', shortName: 'پۆلا ٦', nameKuSo: 'پۆلی ٦ (شەشەم)', shortKuSo: 'پۆلی ٦', nameAr: 'الصف السادس الابتدائي', shortAr: 'السادس', nameEn: 'Grade 6', shortEn: 'Grade 6', nameSyr: 'ܣܕܪܐ ܫܬܝܬܝܐ (٦)', shortSyr: 'ܣܕܪܐ ٦', level: 'primary', icon: 'fa-calculator', color: '#e76f51' },
    { id: '7', name: 'پۆلا ٧ (حەفتێ)', shortName: 'پۆلا ٧', nameKuSo: 'پۆلی ٧ (حەوتەم)', shortKuSo: 'پۆلی ٧', nameAr: 'الصف السابع الأساسي', shortAr: 'السابع', nameEn: 'Grade 7', shortEn: 'Grade 7', nameSyr: 'ܣܕܪܐ ܫܒܝܥܝܐ (٧)', shortSyr: 'ܣܕܪܐ ٧', level: 'middle', icon: 'fa-compass', color: '#2a9d8f' },
    { id: '8', name: 'پۆلا ٨ (هەشتێ)', shortName: 'پۆلا ٨', nameKuSo: 'پۆلی ٨ (هەشتەم)', shortKuSo: 'پۆلی ٨', nameAr: 'الصف الثامن الأساسي', shortAr: 'الثامن', nameEn: 'Grade 8', shortEn: 'Grade 8', nameSyr: 'ܣܕܪܐ ܬܡܝܢܝܐ (٨)', shortSyr: 'ܣܕܪܐ ٨', level: 'middle', icon: 'fa-microscope', color: '#e63946' },
    { id: '9', name: 'پۆلا ٩ (نەهێ)', shortName: 'پۆلا ٩', nameKuSo: 'پۆلی ٩ (نۆیەم)', shortKuSo: 'پۆلی ٩', nameAr: 'الصف التاسع الأساسي', shortAr: 'التاسع', nameEn: 'Grade 9', shortEn: 'Grade 9', nameSyr: 'ܣܕܪܐ ܬܫܝܥܝܐ (٩)', shortSyr: 'ܣܕܪܐ ٩', level: 'middle', icon: 'fa-graduation-cap', color: '#457b9d' },
    { id: '10', name: 'پۆلا ١٠ (دەهێ)', shortName: 'پۆلا ١٠', nameKuSo: 'پۆلی ١٠ (دەیەم)', shortKuSo: 'پۆلی ١٠', nameAr: 'الصف العاشر الإعدادي', shortAr: 'العاشر', nameEn: 'Grade 10', shortEn: 'Grade 10', nameSyr: 'ܣܕܪܐ ܥܣܝܪܝܐ (١٠)', shortSyr: 'ܣܕܪܐ ١٠', level: 'high', icon: 'fa-school', color: '#8A2BE2' },
    { id: '11', name: 'پۆلا ١١ (یازدێ)', shortName: 'پۆلا ١١', nameKuSo: 'پۆلی ١١ (یازدەیەم)', shortKuSo: 'پۆلی ١١', nameAr: 'الصف الحادي عشر الإعدادي', shortAr: 'الحادي عشر', nameEn: 'Grade 11', shortEn: 'Grade 11', nameSyr: 'ܣܕܪܐ ܚܕܥܣܝܪܝܐ (١١)', shortSyr: 'ܣܕܪܐ ١١', level: 'high', icon: 'fa-flask', color: '#007BFF' },
    { id: '12', name: 'پۆلا ١٢ (دوازدێ)', shortName: 'پۆلا ١٢', nameKuSo: 'پۆلی ١٢ (دوازدەیەم)', shortKuSo: 'پۆلی ١٢', nameAr: 'الصف الثاني عشر الإعدادي', shortAr: 'الثاني عشر', nameEn: 'Grade 12', shortEn: 'Grade 12', nameSyr: 'ܣܕܪܐ ܬܪܥܣܝܪܝܐ (١٢)', shortSyr: 'ܣܕܪܐ ١٢', level: 'high', icon: 'fa-award', color: '#28a745' },
    { id: 'univ', name: 'قۆناغا زانکۆیێ و پەیمانگەکان', shortName: 'زانکۆ', nameKuSo: 'قۆناغی زانکۆ و پەیمانگەکان', shortKuSo: 'زانکۆ', nameAr: 'الجامعات والمعاهد', shortAr: 'الجامعة', nameEn: 'Universities & Institutes', shortEn: 'University', nameSyr: 'ܒܝܬ ܨܘܒܐ ܘܡܕܪܫܬܐ ܥܠܝܬܐ', shortSyr: 'ܒܝܬ ܨܘܒܐ', level: 'university', icon: 'fa-university', color: '#7209b7' }
];

// =========================================================================
// UNIVERSITY COLLEGES & DEPARTMENTS DATASET (کۆلێژ و بەشەکانی زانکۆ و پەیمانگەکان)
// =========================================================================
const LEGACY_UNIVERSITY_DEPARTMENTS = [
    // 1. کۆمەڵەی پزیشکی (Medical & Healthcare)
    {
        id: 'med_general',
        nameKu: 'پزیشکیی گشتی (کۆلێژی پزیشکی)',
        nameEn: 'General Medicine (M.B.Ch.B)',
        category: 'medical',
        categoryKu: 'کۆلێژێن پزیشکی',
        branch: 'scientific',
        minScoreGeneral: 97.4,
        minScoreParallel: 95.8,
        minScorePrivate: 85.0,
        durationYears: 6,
        icon: 'fa-user-md',
        color: '#e63946',
        universities: ['زانکۆی دهۆک', 'زانکۆی زاخۆ', 'زانکۆی هەولێری پزیشکی', 'زانکۆی سلێمانی', 'زانکۆی سەلاحەدین'],
        description: 'بەرزترین بەشی زانستی بۆ پێگەیاندنی پزیشکانی گشتی، نەشتەرگەری و چارەسەرکردنی نەخۆشییەکان.',
        careerFields: 'نەخۆشخانەکانی کەرتی گشتی و تایبەت، کلینیک، سەنتەرەکانی توێژینەوەی پزیشکی'
    },
    {
        id: 'med_dentistry',
        nameKu: 'پزیشکیی ددان',
        nameEn: 'Dentistry (B.D.S)',
        category: 'medical',
        categoryKu: 'کۆلێژێن پزیشکی',
        branch: 'scientific',
        minScoreGeneral: 95.8,
        minScoreParallel: 94.2,
        minScorePrivate: 82.0,
        durationYears: 5,
        icon: 'fa-tooth',
        color: '#00b4d8',
        universities: ['زانکۆی دهۆک', 'زانکۆی هەولێری پزیشکی', 'زانکۆی سلێمانی'],
        description: 'چارەسەرکردن و جوانکاری و نەشتەرگەریی ددان و پووک و دەم و چەناگە.',
        careerFields: 'کلینیکی تایبەت، نەخۆشخانەکان، سەنتەرەکانی چاندن و جوانکاریی ددان'
    },
    {
        id: 'med_pharmacy',
        nameKu: 'دەرمانسازی',
        nameEn: 'Pharmacy (B.Pharm)',
        category: 'medical',
        categoryKu: 'کۆلێژێن پزیشکی',
        branch: 'scientific',
        minScoreGeneral: 94.6,
        minScoreParallel: 93.0,
        minScorePrivate: 80.0,
        durationYears: 5,
        icon: 'fa-pills',
        color: '#2a9d8f',
        universities: ['زانکۆی دهۆک', 'زانکۆی هەولێری پزیشکی', 'زانکۆی سلێمانی'],
        description: 'زانستی ئامادەکردن، پشکنین و شیکاریی پێکهاتەی دەرمانەکان و ڕێنمایی چارەسەری.',
        careerFields: 'دەرمانخانە، کۆمپانیاکانی دەرمان، کۆگاکانی دەرمان، تاقیگەی پیشەسازیی دەرمان'
    },
    {
        id: 'med_anesthesia',
        nameKu: 'بێهۆشکاری و سڕکردن (تەخدیر)',
        nameEn: 'Anesthesia Technology',
        category: 'medical',
        categoryKu: 'کۆلێژێن پزیشکی و تەندروستی',
        branch: 'scientific',
        minScoreGeneral: 87.4,
        minScoreParallel: 85.0,
        minScorePrivate: 68.0,
        durationYears: 4,
        icon: 'fa-syringe',
        color: '#7209b7',
        universities: ['زانکۆی دهۆک', 'زانکۆی پۆلیتەکنیکی دهۆک', 'زانکۆی هەولێری پزیشکی', 'زانکۆی پۆلیتەکنیکی سلێمانی'],
        description: 'بەڕێوەبردنی سڕکردنی نەخۆش لە هۆڵەکانی نەشتەرگەری و چاودێریی ورد (ICU).',
        careerFields: 'هۆڵەکانی نەشتەرگەری، سەنتەری چاودێری چڕ، نەخۆشخانەکانی فریاکەوتن'
    },
    {
        id: 'med_analysis',
        nameKu: 'شیکاریی نەخۆشییەکان (تاقیگە)',
        nameEn: 'Medical Laboratory Analysis',
        category: 'medical',
        categoryKu: 'کۆلێژێن پزیشکی و تەندروستی',
        branch: 'scientific',
        minScoreGeneral: 86.0,
        minScoreParallel: 83.5,
        minScorePrivate: 65.0,
        durationYears: 4,
        icon: 'fa-microscope',
        color: '#f77f00',
        universities: ['زانکۆی دهۆک', 'زانکۆی زاخۆ', 'زانکۆی پۆلیتەکنیکی دهۆک', 'زانکۆی سەلاحەدین', 'زانکۆی سلێمانی'],
        description: 'ئەنجامدانی پشکنینی کیمیایی، مۆلیکولەر، باکتریۆلۆجی و خوێن بۆ دەستنیشانکردنی نەخۆشییەکان.',
        careerFields: 'تاقیگەکانی نەخۆشخانە، تاقیگەی تایبەت، بانکی خوێن، سەنتەری توێژینەوە'
    },
    {
        id: 'med_nursing',
        nameKu: 'پەرستاریی گشتی',
        nameEn: 'General Nursing',
        category: 'medical',
        categoryKu: 'کۆلێژێن پزیشکی و تەندروستی',
        branch: 'scientific',
        minScoreGeneral: 85.2,
        minScoreParallel: 82.0,
        minScorePrivate: 65.0,
        durationYears: 4,
        icon: 'fa-heartbeat',
        color: '#e63946',
        universities: ['زانکۆی دهۆک', 'زانکۆی هەولێری پزیشکی', 'زانکۆی سلێمانی', 'زانکۆی زاخۆ'],
        description: 'چاودێریکردنی تەندروستیی نەخۆش و دابینکردنی خزمەتگوزارییە تەندروستییە سەرەکییەکان.',
        careerFields: 'نەخۆشخانەکان، نۆڕینگەکان، بنکە تەندروستییەکان، سەنتەرەکانی فریاکەوتن'
    },
    {
        id: 'med_radiology',
        nameKu: 'تیشک و سۆنار (تەکنەلۆژیای تیشک)',
        nameEn: 'Radiology & Medical Imaging',
        category: 'medical',
        categoryKu: 'کۆلێژێن پزیشکی و تەندروستی',
        branch: 'scientific',
        minScoreGeneral: 84.8,
        minScoreParallel: 82.0,
        minScorePrivate: 66.0,
        durationYears: 4,
        icon: 'fa-x-ray',
        color: '#4361ee',
        universities: ['زانکۆی دهۆک', 'زانکۆی پۆلیتەکنیکی دهۆک', 'زانکۆی هەولێری پزیشکی', 'زانکۆی پۆلیتەکنیکی سلێمانی'],
        description: 'وێنەگرتنی تیشکی (X-ray, MRI, CT Scan, Ultrasound) بۆ پشکنینی ناوەوەی لەش.',
        careerFields: 'بەشەکانی تیشک لە نەخۆشخانە و سەنتەرە تایبەتەکان'
    },
    {
        id: 'med_physiotherapy',
        nameKu: 'چارەسەری سروشتی (فیزۆتێراپی)',
        nameEn: 'Physiotherapy',
        category: 'medical',
        categoryKu: 'کۆلێژێن پزیشکی و تەندروستی',
        branch: 'scientific',
        minScoreGeneral: 83.5,
        minScoreParallel: 80.5,
        minScorePrivate: 65.0,
        durationYears: 4,
        icon: 'fa-running',
        color: '#2ec4b6',
        universities: ['زانکۆی دهۆک', 'زانکۆی هەولێری پزیشکی', 'زانکۆی پۆلیتەکنیکی سلێمانی'],
        description: 'شیاندنەوە و چارەسەرکردنی نەخۆشییەکانی جومگە و دەمار و ماسولکە بەبێ دەرمان.',
        careerFields: 'سەنتەری چارەسەری سروشتی، یانە وەرزشییەکان، نەخۆشخانەکان'
    },

    // 2. ئەندازیاری (Engineering)
    {
        id: 'eng_software',
        nameKu: 'ئەندازیاری پرۆگرامسازی و کۆمپیوتەر',
        nameEn: 'Software & Computer Engineering',
        category: 'engineering',
        categoryKu: 'کۆلێژێن ئەندازیاری',
        branch: 'scientific',
        minScoreGeneral: 88.5,
        minScoreParallel: 85.0,
        minScorePrivate: 68.0,
        durationYears: 4,
        icon: 'fa-laptop-code',
        color: '#3a0ca3',
        universities: ['زانکۆی دهۆک', 'زانکۆی سەلاحەدین', 'زانکۆی سلێمانی', 'زانکۆی زاخۆ', 'زانکۆی پۆلیتەکنیکی دهۆک'],
        description: 'دیزاین و پەرەپێدانی سیستمە زیرەکەکان، نەرمەواڵە، ئەپڵیکەیشن و تۆڕەکانی کۆمپیوتەر.',
        careerFields: 'کۆمپانیاکانی تەکنەلۆژیا، بانکەکان، کۆمپانیاکانی نەوت، پەرەپێدەری سەربەخۆ'
    },
    {
        id: 'eng_architecture',
        nameKu: 'ئەندازیاریی تەلارسازی (دیزاین و تەلار)',
        nameEn: 'Architectural Engineering',
        category: 'engineering',
        categoryKu: 'کۆلێژێن ئەندازیاری',
        branch: 'scientific',
        minScoreGeneral: 86.0,
        minScoreParallel: 82.5,
        minScorePrivate: 65.0,
        durationYears: 5,
        icon: 'fa-drafting-compass',
        color: '#e76f51',
        universities: ['زانکۆی دهۆک', 'زانکۆی سەلاحەدین', 'زانکۆی سلێمانی'],
        description: 'دیزاینکردنی باڵەخانە، پڕۆژە نیشتەجێبوونەکان و پلانە ئەندازیارییە مۆدێرنەکان.',
        careerFields: 'نووسینگەی ئەندازیاری، کۆمپانیاکانی بەڵێندەرایەتی و وەبەرهێنان'
    },
    {
        id: 'eng_petroleum',
        nameKu: 'ئەندازیاریی نەوت و سامانە سروشتییەکان',
        nameEn: 'Petroleum & Natural Gas Engineering',
        category: 'engineering',
        categoryKu: 'کۆلێژێن ئەندازیاری',
        branch: 'scientific',
        minScoreGeneral: 82.5,
        minScoreParallel: 79.0,
        minScorePrivate: 65.0,
        durationYears: 4,
        icon: 'fa-oil-well',
        color: '#264653',
        universities: ['زانکۆی دهۆک', 'زانکۆی زاخۆ', 'زانکۆی سەلاحەدین', 'زانکۆی پۆلیتەکنیکی دهۆک'],
        description: 'هەڵکەندن، دەرهێنان و بەرهەمهێنانی نەوتی خاو و گازی سروشتی بە شێوازی سەردەمیانە.',
        careerFields: 'کۆمپانیا جیهانی و خۆماڵییەکانی نەوت، کێڵگە نەوتییەکان، پاڵاوگەکان'
    },
    {
        id: 'eng_civil',
        nameKu: 'ئەندازیاریی شارستانی (مەدەنی)',
        nameEn: 'Civil & Structural Engineering',
        category: 'engineering',
        categoryKu: 'کۆلێژێن ئەندازیاری',
        branch: 'scientific',
        minScoreGeneral: 81.0,
        minScoreParallel: 77.0,
        minScorePrivate: 62.0,
        durationYears: 4,
        icon: 'fa-building',
        color: '#457b9d',
        universities: ['زانکۆی دهۆک', 'زانکۆی زاخۆ', 'زانکۆی سەلاحەدین', 'زانکۆی سلێمانی'],
        description: 'دروستکردنی پرد، ڕێگاوبان، بەنداو، باڵەخانە و سەرپەرشتیکردنی پڕۆژە بیناسازییەکان.',
        careerFields: 'کەرتی بیناسازی، فەرمانگەکانی شارەوانی، کۆمپانیاکانی پرۆژەی گشتی'
    },
    {
        id: 'eng_electrical',
        nameKu: 'ئەندازیاریی کارەبا و ئەلیکترۆنیک',
        nameEn: 'Electrical & Electronic Engineering',
        category: 'engineering',
        categoryKu: 'کۆلێژێن ئەندازیاری',
        branch: 'scientific',
        minScoreGeneral: 77.0,
        minScoreParallel: 73.0,
        minScorePrivate: 60.0,
        durationYears: 4,
        icon: 'fa-bolt',
        color: '#e63946',
        universities: ['زانکۆی دهۆک', 'زانکۆی سەلاحەدین', 'زانکۆی سلێمانی'],
        description: 'سیستمەکانی بەرهەمهێنان، گواستنەوە و دابەشکردنی وزەی کارەبا و کۆنترۆڵ.',
        careerFields: 'وێستگەکانی کارەبا، کۆمپانیاکانی پەیوەندی، فەرمانگەی وزە'
    },
    {
        id: 'eng_mechanical',
        nameKu: 'ئەندازیاریی میکانیک',
        nameEn: 'Mechanical Engineering',
        category: 'engineering',
        categoryKu: 'کۆلێژێن ئەندازیاری',
        branch: 'scientific',
        minScoreGeneral: 75.5,
        minScoreParallel: 71.0,
        minScorePrivate: 60.0,
        durationYears: 4,
        icon: 'fa-cogs',
        color: '#6c757d',
        universities: ['زانکۆی دهۆک', 'زانکۆی سەلاحەدین', 'زانکۆی سلێمانی'],
        description: 'دیزاین و بەرهەمهێنانی ئامێر، ماتۆڕ، سیستمەکانی ساردکەرەوە و گەرمکەرەوە.',
        careerFields: 'کارگەکان، کارگەی ئۆتۆمبێل، فڕۆکەوانی، بەرهەمهێنانی پیشەسازی'
    },

    // 3. زانست و کۆمپیوتەر (Science & IT)
    {
        id: 'sci_cs',
        nameKu: 'زانستی کۆمپیوتەر (Computer Science)',
        nameEn: 'Computer Science (B.Sc)',
        category: 'science',
        categoryKu: 'کۆلێژێن زانست و کۆمپیوتەر',
        branch: 'scientific',
        minScoreGeneral: 76.0,
        minScoreParallel: 72.0,
        minScorePrivate: 60.0,
        durationYears: 4,
        icon: 'fa-code',
        color: '#0077b6',
        universities: ['زانکۆی دهۆک', 'زانکۆی زاخۆ', 'زانکۆی سەلاحەدین', 'زانکۆی سلێمانی', 'زانکۆی پۆلیتەکنیکی دهۆک'],
        description: 'فێربوونی ئەلگۆریزم، زیرەکیی دەستکرد (AI)، داتابەیس و پەرەپێدانی سیستم و وێب.',
        careerFields: 'پرۆگرامەر، ئەندازیاری داتا، بەرپرسی پاراستنی زانیاری (Cybersecurity)'
    },
    {
        id: 'sci_chemistry',
        nameKu: 'کیمیای گشتی و پزیشکی',
        nameEn: 'Pure & Applied Chemistry',
        category: 'science',
        categoryKu: 'کۆلێژێن زانست',
        branch: 'scientific',
        minScoreGeneral: 72.0,
        minScoreParallel: 68.0,
        minScorePrivate: 58.0,
        durationYears: 4,
        icon: 'fa-flask',
        color: '#00b4d8',
        universities: ['زانکۆی دهۆک', 'زانکۆی زاخۆ', 'زانکۆی سەلاحەدین', 'زانکۆی سلێمانی'],
        description: 'لێکۆڵینەوە لە پێکهاتە، کارلێک و تایبەتمەندییە کیمیاییەکانی ماددە و تێکەڵەکان.',
        careerFields: 'کۆمپانیاکانی نەوت، پشکنینی کۆنتڕۆڵی جۆری، تاقیگە، مامۆستایی زانکۆ و قوتابخانە'
    },
    {
        id: 'sci_biology',
        nameKu: 'زیندەوەرزانی و بایۆلۆجی',
        nameEn: 'Biology & Biotechnology',
        category: 'science',
        categoryKu: 'کۆلێژێن زانست',
        branch: 'scientific',
        minScoreGeneral: 73.0,
        minScoreParallel: 69.0,
        minScorePrivate: 58.0,
        durationYears: 4,
        icon: 'fa-dna',
        color: '#2a9d8f',
        universities: ['زانکۆی دهۆک', 'زانکۆی زاخۆ', 'زانکۆی سەلاحەدین', 'زانکۆی سلێمانی'],
        description: 'لێکۆڵینەوە لە زیندەوەران، مایکڕۆب، بۆماوەزانی (Genetics) و ژینگەزانی.',
        careerFields: 'تاقیگە، سەنتەری توێژینەوەی کشتوکاڵ، وەزارەتی تەندروستی و ژینگە'
    },
    {
        id: 'sci_physics',
        nameKu: 'فیزیا و فیزیای پزیشکی',
        nameEn: 'Physics & Medical Physics',
        category: 'science',
        categoryKu: 'کۆلێژێن زانست',
        branch: 'scientific',
        minScoreGeneral: 68.0,
        minScoreParallel: 65.0,
        minScorePrivate: 55.0,
        durationYears: 4,
        icon: 'fa-atom',
        color: '#7209b7',
        universities: ['زانکۆی دهۆک', 'زانکۆی زاخۆ', 'زانکۆی سەلاحەدین', 'زانکۆی سلێمانی'],
        description: 'یاساکانی گەردوون، کارەبا، جوولە، کوانتەم و فیزیای تیشکی پزیشکی.',
        careerFields: 'مامۆستایی، سەنتەرەکانی تیشک، دەزگاکانی پێوانەسازی و پیشەسازی'
    },
    {
        id: 'sci_math',
        nameKu: 'بیرکاری و ئامار (Data Science)',
        nameEn: 'Mathematics & Statistics',
        category: 'science',
        categoryKu: 'کۆلێژێن زانست',
        branch: 'scientific',
        minScoreGeneral: 66.0,
        minScoreParallel: 63.0,
        minScorePrivate: 55.0,
        durationYears: 4,
        icon: 'fa-square-root-alt',
        color: '#f77f00',
        universities: ['زانکۆی دهۆک', 'زانکۆی زاخۆ', 'زانکۆی سەلاحەدین', 'زانکۆی سلێمانی'],
        description: 'شیکاریی ژمارەیی، ئەگەرزانی، داتا و مۆدێلسازیی بیرکارییانە.',
        careerFields: 'شیکەرەوەی داتا، کۆمپانیاکانی بیمە، بانکەکان، مامۆستایی'
    },

    // 4. کارگێڕی، ئابووری و یاسا (Business, Economics & Law)
    {
        id: 'law',
        nameKu: 'یاسا (کۆلێژی یاسا)',
        nameEn: 'Law & Jurisprudence (LL.B)',
        category: 'business',
        categoryKu: 'کۆلێژێن یاسا و کارگێڕی',
        branch: 'both',
        minScoreGeneral: 78.0,
        minScoreParallel: 74.0,
        minScorePrivate: 60.0,
        durationYears: 4,
        icon: 'fa-balance-scale',
        color: '#8b5cf6',
        universities: ['زانکۆی دهۆک', 'زانکۆی زاخۆ', 'زانکۆی سەلاحەدین', 'زانکۆی سلێمانی'],
        description: 'یاسای مەدەنی، سزایی، نێودەوڵەتی، دەستوور و بەڕێوەبردنی دادپەروەری.',
        careerFields: 'پارێزەر، دادوەر، لێکۆڵەری دادوەری، ڕاوێژکاری یاسایی لە کۆمپانیاکان'
    },
    {
        id: 'bus_accounting',
        nameKu: 'ژمێریاری (Accounting)',
        nameEn: 'Accounting & Auditing',
        category: 'business',
        categoryKu: 'کۆلێژێن کارگێڕی و ئابووری',
        branch: 'both',
        minScoreGeneral: 68.0,
        minScoreParallel: 64.0,
        minScorePrivate: 55.0,
        durationYears: 4,
        icon: 'fa-file-invoice-dollar',
        color: '#10b981',
        universities: ['زانکۆی دهۆک', 'زانکۆی زاخۆ', 'زانکۆی سەلاحەدین', 'زانکۆی سلێمانی', 'زانکۆی پۆلیتەکنیکی دهۆک'],
        description: 'بەڕێوەبردنی تۆمارە داراییەکان، باج، ووردبینی (Auditing) و شیکاریی داهات.',
        careerFields: 'ژمێریاری بانک، کۆمپانیاکان، وەزارەتی دارایی، وردبینیکاری سەربەخۆ'
    },
    {
        id: 'bus_finance',
        nameKu: 'دارایی و بانک (Finance & Banking)',
        nameEn: 'Finance & Banking',
        category: 'business',
        categoryKu: 'کۆلێژێن کارگێڕی و ئابووری',
        branch: 'both',
        minScoreGeneral: 68.5,
        minScoreParallel: 65.0,
        minScorePrivate: 55.0,
        durationYears: 4,
        icon: 'fa-university',
        color: '#0ea5e9',
        universities: ['زانکۆی دهۆک', 'زانکۆی سەلاحەدین', 'زانکۆی سلێمانی'],
        description: 'بەڕێوەبردنی سەرمایە، بازاڕی دارایی (Stock Market) و کارووباری بانکی سەردەمیانە.',
        careerFields: 'بانکە بازرگانی و ئەهلییەکان، کۆمپانیاکانی وەبەرهێنان، بۆرسە'
    },
    {
        id: 'bus_admin',
        nameKu: 'کارگێڕیی کار (Business Administration)',
        nameEn: 'Business Administration (BBA)',
        category: 'business',
        categoryKu: 'کۆلێژێن کارگێڕی و ئابووری',
        branch: 'both',
        minScoreGeneral: 65.0,
        minScoreParallel: 62.0,
        minScorePrivate: 55.0,
        durationYears: 4,
        icon: 'fa-briefcase',
        color: '#f59e0b',
        universities: ['زانکۆی دهۆک', 'زانکۆی زاخۆ', 'زانکۆی سەلاحەدین', 'زانکۆی سلێمانی', 'زانکۆی پۆلیتەکنیکی دهۆک'],
        description: 'ستراتیژی بازرگانی، سەرکردایەتی، بەبازاڕکردن (Marketing) و سەرچاوە مرۆییەکان (HR).',
        careerFields: 'بەڕێوەبەری کۆمپانیا، بەشی سەرچاوە مرۆییەکان، کۆمپانیاکانی بەبازاڕکردن'
    },
    {
        id: 'bus_international',
        nameKu: 'پەیوەندییە نێودەوڵەتییەکان و زانستە سیاسییەکان',
        nameEn: 'International Relations & Diplomacy',
        category: 'business',
        categoryKu: 'کۆلێژێن زانستی سیاسی',
        branch: 'both',
        minScoreGeneral: 67.0,
        minScoreParallel: 63.0,
        minScorePrivate: 55.0,
        durationYears: 4,
        icon: 'fa-globe-americas',
        color: '#6366f1',
        universities: ['زانکۆی دهۆک', 'زانکۆی سەلاحەدین', 'زانکۆی سلێمانی'],
        description: 'دیپلۆماسی، سیاسەتی دەرەوە، پەیوەندی نێوان دەوڵەتان و ڕێکخراوە جیهانییەکان.',
        careerFields: 'کونسوڵخانە، وەزارەتی دەرەوە، ڕێکخراوە ناحکومییەکان (NGO)، میدیا'
    },

    // 5. زمان، پەروەردە و ئاداب (Languages & Education)
    {
        id: 'lang_english',
        nameKu: 'زمانی ئینگلیزی (وەرگێڕان و ئەدەب)',
        nameEn: 'English Language & Translation',
        category: 'arts',
        categoryKu: 'کۆلێژێن زمان و پەروەردە',
        branch: 'both',
        minScoreGeneral: 75.0,
        minScoreParallel: 71.0,
        minScorePrivate: 58.0,
        durationYears: 4,
        icon: 'fa-language',
        color: '#ec4899',
        universities: ['زانکۆی دهۆک', 'زانکۆی زاخۆ', 'زانکۆی سەلاحەدین', 'زانکۆی سلێمانی'],
        description: 'فێربوونی پرۆفیشناڵی زمانی ئینگلیزی، ئەدەب، زمانەوانی و تەکنیکەکانی وەرگێڕانی هاوکات.',
        careerFields: 'وەرگێڕی کۆمپانیا و ڕێکخراوەکان، مامۆستای زمانی ئینگلیزی، میدیا'
    },
    {
        id: 'edu_basic',
        nameKu: 'کۆلێژی پەروەردەی بنەڕەت',
        nameEn: 'College of Basic Education',
        category: 'arts',
        categoryKu: 'کۆلێژێن پەروەردە',
        branch: 'both',
        minScoreGeneral: 70.0,
        minScoreParallel: 66.0,
        minScorePrivate: 55.0,
        durationYears: 4,
        icon: 'fa-chalkboard-teacher',
        color: '#14b8a6',
        universities: ['زانکۆی دهۆک', 'زانکۆی زاخۆ', 'زانکۆی سەلاحەدین', 'زانکۆی سلێمانی'],
        description: 'پەروەردەکردن و ئامادەکردنی مامۆستایانی پسپۆڕ بۆ فێرکردنی قۆناغەکانی بنەڕەتی.',
        careerFields: 'مامۆستای قوتابخانە حکومی و ئەهلییەکان، بەڕێوەبەرایەتی پەروەردە'
    },
    {
        id: 'lang_kurdish',
        nameKu: 'زمان و ئەدەبی کوردی',
        nameEn: 'Kurdish Language & Literature',
        category: 'arts',
        categoryKu: 'کۆلێژێن زمان و ئاداب',
        branch: 'both',
        minScoreGeneral: 64.0,
        minScoreParallel: 60.0,
        minScorePrivate: 50.0,
        durationYears: 4,
        icon: 'fa-feather-alt',
        color: '#f97316',
        universities: ['زانکۆی دهۆک', 'زانکۆی زاخۆ', 'زانکۆی سەلاحەدین', 'زانکۆی سلێمانی'],
        description: 'ڕێزمان، ئەدەب، فۆلکلۆر و زمانەوانی کوردی (کرمانجی و سۆرانی).',
        careerFields: 'مامۆستایی، دامەزراوە ڕۆشنبیرییەکان، دەزگاکانی چاپ و بڵاوکردنەوە'
    },
    {
        id: 'lang_arabic',
        nameKu: 'زمان و ئەدەبی عەرەبی',
        nameEn: 'Arabic Language & Literature',
        category: 'arts',
        categoryKu: 'کۆلێژێن زمان و ئاداب',
        branch: 'both',
        minScoreGeneral: 64.0,
        minScoreParallel: 60.0,
        minScorePrivate: 50.0,
        durationYears: 4,
        icon: 'fa-book-open',
        color: '#0284c7',
        universities: ['زانکۆی دهۆک', 'زانکۆی زاخۆ', 'زانکۆی سەلاحەدین', 'زانکۆی سلێمانی'],
        description: 'زانستی بەلاغە، ڕێزمان، زمانەوانی و مێژووی ئەدەبی عەرەبی.',
        careerFields: 'مامۆستای زمانی عەرەبی، وەرگێڕان، ناوەندە ئەکادیمییەکان'
    },
    {
        id: 'arts_media',
        nameKu: 'ڕاگەیاندن و ڕۆژنامەوانی (Media)',
        nameEn: 'Media & Digital Journalism',
        category: 'arts',
        categoryKu: 'کۆلێژێن ئاداب و ڕاگەیاندن',
        branch: 'both',
        minScoreGeneral: 65.0,
        minScoreParallel: 61.0,
        minScorePrivate: 55.0,
        durationYears: 4,
        icon: 'fa-video',
        color: '#d946ef',
        universities: ['زانکۆی دهۆک', 'زانکۆی سەلاحەدین', 'زانکۆی سلێمانی'],
        description: 'میدیای دیجیتاڵ، کاری ڕۆژنامەوانی، بەرهەمهێنانی تەلەفزیۆنی و پێوەندییە گشتییەکان.',
        careerFields: 'کەناڵەکانی تەلەفزیۆن، دەزگاکانی هەواڵ، بەشی ڕاگەیاندنی کۆمپانیا و وەزارەتەکان'
    },

    // 6. پەیمانگە تەکنیکییەکان و پۆلیتەکنیک (Polytechnic & Technical Institutes)
    {
        id: 'inst_medical_tech',
        nameKu: 'پەیمانگەی تەکنیکی - تاقیگەی پزیشکی',
        nameEn: 'Technical Institute - Medical Lab',
        category: 'polytechnic',
        categoryKu: 'پەیمانگە تەکنیکییەکان',
        branch: 'scientific',
        minScoreGeneral: 78.0,
        minScoreParallel: 74.0,
        minScorePrivate: 58.0,
        durationYears: 4,
        icon: 'fa-vial',
        color: '#059669',
        universities: ['زانکۆی پۆلیتەکنیکی دهۆک', 'زانکۆی پۆلیتەکنیکی هەولێر', 'زانکۆی پۆلیتەکنیکی سلێمانی'],
        description: 'خوێندنی کرداری بۆ فێربوونی تەکنیک و ئامێرەکانی پشکنینی تاقیگەیی لە ماوەی ٤ ساڵدا.',
        careerFields: 'یاریدەدەری تاقیگە لە نەخۆشخانە و تاقیگە تەندروستییەکان'
    },
    {
        id: 'inst_it',
        nameKu: 'پەیمانگەی تەکنیکی - تەکنەلۆژیای زانیاری (IT)',
        nameEn: 'Technical Institute - Information Technology',
        category: 'polytechnic',
        categoryKu: 'پەیمانگە تەکنیکییەکان',
        branch: 'both',
        minScoreGeneral: 66.0,
        minScoreParallel: 62.0,
        minScorePrivate: 55.0,
        durationYears: 4,
        icon: 'fa-desktop',
        color: '#2563eb',
        universities: ['زانکۆی پۆلیتەکنیکی دهۆک', 'زانکۆی پۆلیتەکنیکی هەولێر', 'زانکۆی پۆلیتەکنیکی سلێمانی'],
        description: 'چاودێریکردنی تۆڕ، چاککردنەوەی کۆمپیوتەر و ئەپلیکەیشنە پراکتیکییەکان.',
        careerFields: 'پشتیوانی تەکنیکی (IT Support)، بەڕێوەبەری تۆڕ لە کۆمپانیاکان'
    },
    {
        id: 'inst_petroleum',
        nameKu: 'پەیمانگەی تەکنیکی - تەکنەلۆژیای نەوت و وزە',
        nameEn: 'Technical Institute - Petroleum Technology',
        category: 'polytechnic',
        categoryKu: 'پەیمانگە تەکنیکییەکان',
        branch: 'scientific',
        minScoreGeneral: 67.0,
        minScoreParallel: 63.0,
        minScorePrivate: 55.0,
        durationYears: 4,
        icon: 'fa-gas-pump',
        color: '#d97706',
        universities: ['زانکۆی پۆلیتەکنیکی دهۆک', 'زانکۆی پۆلیتەکنیکی هەولێر', 'زانکۆی پۆلیتەکنیکی سلێمانی'],
        description: 'تەکنیکی کرداری کێڵگە نەوتییەکان، کارپێکردنی پاڵاوگە و ئامێرە نەوتییەکان.',
        careerFields: 'تەکنیکاری نەوت لە کێڵگە نەوتییەکان و کۆمپانیاکانی وزە'
    },
    {
        id: 'inst_admin',
        nameKu: 'پەیمانگەی تەکنیکی - ژمێریاری و کارگێڕی',
        nameEn: 'Technical Institute - Accounting & Admin',
        category: 'polytechnic',
        categoryKu: 'پەیمانگە تەکنیکییەکان',
        branch: 'both',
        minScoreGeneral: 60.0,
        minScoreParallel: 57.0,
        minScorePrivate: 50.0,
        durationYears: 4,
        icon: 'fa-clipboard-list',
        color: '#4b5563',
        universities: ['زانکۆی پۆلیتەکنیکی دهۆک', 'زانکۆی پۆلیتەکنیکی هەولێر', 'زانکۆی پۆلیتەکنیکی سلێمانی'],
        description: 'کارگێڕیی نووسینگە، ژمێریاری بازرگانی و بەڕێوەبردنی بەڵگەنامەکان.',
        careerFields: 'کارمەندی ئیداری و ژمێریاری لە کەرتی تایبەت و حکومی'
    }
];

const UNIVERSITY_INSTITUTIONS = (typeof window !== 'undefined' && Array.isArray(window.UNIVERSITY_INSTITUTIONS))
    ? window.UNIVERSITY_INSTITUTIONS
    : [];

const LEGACY_DEPT_ALIAS = {
    med_general: 'u_500',
    med_dentistry: 'u_501',
    med_pharmacy: 'u_502',
    med_anesthesia: 'u_815',
    med_analysis: 'u_814',
    med_nursing: 'u_503',
    med_radiology: 'u_816',
    med_physiotherapy: 'u_725',
    eng_software: 'u_204',
    eng_architecture: 'u_200',
    eng_petroleum: 'u_622',
    eng_civil: 'u_511',
    eng_electrical: 'u_512',
    eng_mechanical: 'u_513',
    sci_cs: 'u_535',
    sci_chemistry: 'u_531',
    sci_biology: 'u_530',
    sci_physics: 'u_533',
    sci_math: 'u_534',
    law: 'u_520',
    bus_accounting: 'u_576',
    bus_finance: 'u_344',
    bus_admin: 'u_575',
    bus_international: 'u_521',
    lang_english: 'u_560',
    edu_basic: 'u_550',
    lang_kurdish: 'u_561',
    lang_arabic: 'u_562',
    arts_media: 'u_366',
    inst_medical_tech: 'u_853',
    inst_it: 'u_857',
    inst_petroleum: 'u_864',
    inst_admin: 'u_859'
};

const CATEGORY_DEFAULT_SCORES = {
    medical: { minScoreGeneral: 86.0, minScoreParallel: 82.0, minScorePrivate: 68.0, desc: 'بەشەکا زانستی و پراکتیکی د بوارێ پزیشکی و تەندروستییێ دا.', career: 'نەخۆشخانە، تاقیگەهـ، بنکەهێن تەندروستی و سەنتەرێن پزیشکی' },
    engineering: { minScoreGeneral: 78.0, minScoreParallel: 74.0, minScorePrivate: 60.0, desc: 'بەشەکا ئەندازیاری و تەکنیکی بۆ دیزاین، جێبەجێکرن و گەشەپێدانا پڕۆژەیان.', career: 'کۆمپانیێن ئەندازیاری، وەزارەتێن ئاڤادانکرن و نەوتێ و کەرتێ تایبەت' },
    science: { minScoreGeneral: 70.0, minScoreParallel: 66.0, minScorePrivate: 56.0, desc: 'بەشەکا ئەکادیمی د بوارێ زانستێن بنەڕەتی و کۆمپیوتەر و شیکاریێ دا.', career: 'تاقیگەهـ، فێرکرن، تەکنەلۆژیا زانیاری و سەنتەرێن توێژینەوێ' },
    business_law: { minScoreGeneral: 66.0, minScoreParallel: 62.0, minScorePrivate: 55.0, desc: 'بەشەکا پسپۆڕ د بوارێ یاسا، کارگێڕی، ژمێریاری، ئابووری و سیاسەتێ دا.', career: 'دادگەهـ، بانک، کۆمپانی و دامەزراوێن گشتی و تایبەت' },
    business: { minScoreGeneral: 66.0, minScoreParallel: 62.0, minScorePrivate: 55.0, desc: 'بەشەکا پسپۆڕ د بوارێ یاسا، کارگێڕی، ژمێریاری و ئابووریێ دا.', career: 'بانک، کۆمپانی و دامەزراوێن گشتی و تایبەت' },
    arts: { minScoreGeneral: 64.0, minScoreParallel: 60.0, minScorePrivate: 52.0, desc: 'بەشەکا پەروەردەیی، زمان و زانستێن مرۆڤایەتی.', career: 'قوتابخانە، دەزگەهێن ڕاگەیاندنێ، وەرگێڕان و پەروەردە' },
    polytechnic: { minScoreGeneral: 62.0, minScoreParallel: 58.0, minScorePrivate: 50.0, desc: 'خوێندنا پراکتیکی و تەکنیکی د زانکۆ پۆلیتەکنیکی و پەیمانگەهان دا.', career: 'تەکنیکار و پسپۆڕێ پراکتیکی ل کەرتێ حکومی و تایبەت' }
};

const UNIVERSITY_DEPARTMENTS = (typeof window !== 'undefined' && Array.isArray(window.CSV_UNIVERSITY_DEPARTMENTS) && window.CSV_UNIVERSITY_DEPARTMENTS.length > 0)
    ? window.CSV_UNIVERSITY_DEPARTMENTS.map(d => {
        const defaults = CATEGORY_DEFAULT_SCORES[d.cat || d.category] || CATEGORY_DEFAULT_SCORES.science;
        return {
            ...d,
            durationYears: Number(d.durationYears) || 4,
            minScoreGeneral: (typeof d.minScoreGeneral === 'number') ? d.minScoreGeneral : defaults.minScoreGeneral,
            minScoreParallel: (typeof d.minScoreParallel === 'number') ? d.minScoreParallel : defaults.minScoreParallel,
            minScorePrivate: (typeof d.minScorePrivate === 'number') ? d.minScorePrivate : defaults.minScorePrivate,
            description: d.description || `${d.universityName || ''} — ${d.collegeName || ''} (${d.deptName || d.nameKu}). ${defaults.desc}`,
            careerFields: d.careerFields || defaults.career,
            universities: Array.isArray(d.universities) && d.universities.length > 0 ? d.universities : (d.universityName ? [d.universityName] : [])
        };
    })
    : LEGACY_UNIVERSITY_DEPARTMENTS;

// Language configurations mapping
const SUPPORTED_LANGS = {
    ku_ba: { id: 'ku_ba', name: 'باهدینی', native: 'کوردی بادینی', flag: 'badge-ba' },
    ku_so: { id: 'ku_so', name: 'سۆرانی', native: 'کوردی سۆرانی', flag: 'badge-so' },
    ar: { id: 'ar', name: 'عەرەبی', native: 'العربية', flag: 'badge-ar' },
    en: { id: 'en', name: 'ئینگلیزی', native: 'English', flag: 'badge-en' },
    syr: { id: 'syr', name: 'سریانی', native: 'ܣܘܪܝܝܐ', flag: 'badge-syr' }
};

// =========================================================================
// CURRICULUM SUBJECTS (پۆلا ١ هەتا ٩ + پۆلا ١٠ و ١١ و ١٢ بەشێ علمی و وێژەیی)
// =========================================================================
const GRADES_1_TO_9 = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
const GRADES_10_TO_12 = ['10', '11', '12'];
const GRADES_1_TO_12 = [...GRADES_1_TO_9, ...GRADES_10_TO_12];

const GRADE_1_9_SUBJECT_ORDER = [
    'ku', 'en', 'ar', 'math', 'sci', 'phys', 'chem', 'bio',
    'social', 'history', 'geo', 'econ', 'phil', 'socio',
    'islam', 'comp', 'rights', 'art', 'sport'
];

const GRADE_10_12_SCIENTIFIC_ORDER = [
    'ku', 'en', 'ar', 'math', 'sci', 'phys', 'chem', 'bio',
    'islam', 'comp', 'art', 'sport', 'law', 'genocide'
];

const GRADE_10_12_LITERARY_ORDER = [
    'ku', 'en', 'ar', 'math', 'social', 'history', 'geo',
    'econ', 'phil', 'socio', 'rights', 'islam', 'comp', 'art', 'sport'
];

const CURRICULUM_SUBJECTS = [
    {
        id: 'ku',
        name: 'زمانێ کوردی',
        nameKuSo: 'زمانی کوردی',
        nameEn: 'Kurdish Language',
        nameAr: 'اللغة الكردية',
        nameSyr: 'ܠܫܢܐ ܟܘܪܕܝܐ (کوردی)',
        icon: 'fa-feather-alt',
        color: '#e63946',
        gradient: 'linear-gradient(135deg, #b5179e, #e63946)',
        keywords: ['کوردی', 'زمانێ کوردی', 'زمانی کوردی', 'kurdish', 'کوردی (kurdish)', 'الكردية', 'ܟܘܪܕܝܐ'],
        grades: ['kg', ...GRADES_1_TO_12],
        branches: ['scientific', 'literary']
    },
    {
        id: 'en',
        name: 'زمانێ ئینگلیزی',
        nameKuSo: 'زمانی ئینگلیزی',
        nameEn: 'English Language',
        nameAr: 'اللغة الإنجليزية',
        nameSyr: 'ܠܫܢܐ ܐܢܓܠܝܙܝܐ (ئینگلیزی)',
        icon: 'fa-globe',
        color: '#4361ee',
        gradient: 'linear-gradient(135deg, #3f37c9, #4895ef)',
        keywords: ['ئینگلێزی', 'ئینگلیزی', 'زمانێ ئینگلیزی', 'زمانی ئینگلیزی', 'english', 'english sunrise', 'إنجليزية', 'انجليزية', 'ܐܢܓܠܝܙܝܐ'],
        grades: ['kg', ...GRADES_1_TO_12],
        branches: ['scientific', 'literary']
    },
    {
        id: 'ar',
        name: 'زمانێ عەرەبی',
        nameKuSo: 'زمانی عەرەبی',
        nameEn: 'Arabic Language',
        nameAr: 'اللغة العربية',
        nameSyr: 'ܠܫܢܐ ܥܪܒܝܐ (عەرەبی)',
        icon: 'fa-book-open',
        color: '#023e8a',
        gradient: 'linear-gradient(135deg, #03045e, #0077b6)',
        keywords: ['عەرەبی', 'عربی', 'زمانێ عەرەبی', 'زمانی عەرەبی', 'arabic', 'عربية', 'اللغة العربية', 'ܥܪܒܝܐ'],
        grades: [...GRADES_1_TO_12],
        branches: ['scientific', 'literary']
    },
    {
        id: 'math',
        name: 'بیرکاری',
        nameKuSo: 'بیرکاری',
        nameEn: 'Mathematics',
        nameAr: 'الرياضيات',
        nameSyr: 'ܡܢܝܘܬܐ (بیرکاری)',
        icon: 'fa-calculator',
        color: '#f77f00',
        gradient: 'linear-gradient(135deg, #d62828, #f77f00)',
        keywords: ['بیرکاری', 'mathematics', 'math', 'رياضيات', 'بيركاري', 'ܡܢܝܘܬܐ'],
        grades: ['kg', ...GRADES_1_TO_12],
        branches: ['scientific', 'literary']
    },
    {
        id: 'sci',
        name: 'زانست',
        nameKuSo: 'زانست',
        nameEn: 'General Science',
        nameAr: 'العلوم العامة',
        nameSyr: 'ܝܕܥܬܐ (زانست)',
        icon: 'fa-microscope',
        color: '#38b000',
        gradient: 'linear-gradient(135deg, #007200, #70e000)',
        keywords: ['زانست', 'science', 'علوم', 'العلوم العامة', 'ܝܕܥܬܐ'],
        grades: ['kg', ...GRADES_1_TO_12],
        branches: ['scientific']
    },
    {
        id: 'phys',
        name: 'فیزیا',
        nameKuSo: 'فیزیا',
        nameEn: 'Physics',
        nameAr: 'الفيزياء',
        nameSyr: 'ܦܝܙܝܩܐ (فیزیا)',
        icon: 'fa-atom',
        color: '#7209b7',
        gradient: 'linear-gradient(135deg, #560bad, #b5179e)',
        keywords: ['فیزیا', 'physics', 'فيزياء', 'فیزیا (physics)', 'phys', 'ܦܝܙܝܩܐ'],
        grades: [...GRADES_1_TO_12],
        branches: ['scientific']
    },
    {
        id: 'chem',
        name: 'کیمیا',
        nameKuSo: 'کیمیا',
        nameEn: 'Chemistry',
        nameAr: 'الكيمياء',
        nameSyr: 'ܟܝܡܝܐ (کیمیا)',
        icon: 'fa-flask',
        color: '#00b4d8',
        gradient: 'linear-gradient(135deg, #0077b6, #00b4d8)',
        keywords: ['کیمیا', 'chemistry', 'كيمياء', 'کیمیا (chemistry)', 'chem', 'ܟܝܡܝܐ'],
        grades: [...GRADES_1_TO_12],
        branches: ['scientific']
    },
    {
        id: 'bio',
        name: 'زیندەوەرزانی',
        nameKuSo: 'زیندەوەرزانی',
        nameEn: 'Biology',
        nameAr: 'الأحياء',
        nameSyr: 'ܒܝܘܠܘܓܝܐ (زیندەوەرزانی)',
        icon: 'fa-dna',
        color: '#2a9d8f',
        gradient: 'linear-gradient(135deg, #264653, #2a9d8f)',
        keywords: ['زیندەوەر', 'زیندەوەرزانی', 'biology', 'أحياء', 'احياء', 'bio', 'ܒܝܘܠܘܓܝܐ'],
        grades: [...GRADES_1_TO_12],
        branches: ['scientific']
    },
    {
        id: 'social',
        name: 'بابەتێن کۆمەلایەتی',
        nameKuSo: 'بابەتە کۆمەڵایەتییەکان',
        nameEn: 'Social Studies',
        nameAr: 'المواد الاجتماعية',
        nameSyr: 'ܟܢܘܫܝܝܐ (کۆمەلایەتی)',
        icon: 'fa-landmark',
        color: '#bc6c25',
        gradient: 'linear-gradient(135deg, #dda15e, #bc6c25)',
        keywords: ['کۆمەڵایەتی', 'بابەتێن کۆمەلایەتی', 'بابەتە کۆمەڵایەتییەکان', 'social', 'اجتماعيات', 'المواد الاجتماعية', 'ܟܢܘܫܝܝܐ'],
        grades: [...GRADES_1_TO_12],
        branches: ['literary']
    },
    {
        id: 'history',
        name: 'مێژوو',
        nameKuSo: 'مێژوو',
        nameEn: 'History',
        nameAr: 'التاريخ',
        nameSyr: 'ܬܫܥܝܬܐ (مێژوو)',
        icon: 'fa-monument',
        color: '#9c6644',
        gradient: 'linear-gradient(135deg, #7f5539, #b08968)',
        keywords: ['مێژوو', 'ميژوو', 'history', 'تاريخ', 'التاريخ', 'ܬܫܥܝܬܐ'],
        grades: [...GRADES_1_TO_12],
        branches: ['literary']
    },
    {
        id: 'geo',
        name: 'جوگرافیا',
        nameKuSo: 'جوگرافیا',
        nameEn: 'Geography',
        nameAr: 'الجغرافيا',
        nameSyr: 'ܓܘܓܪܦܝܐ (جوگرافیا)',
        icon: 'fa-globe-asia',
        color: '#0f766e',
        gradient: 'linear-gradient(135deg, #115e59, #14b8a6)',
        keywords: ['جوگرافیا', 'جۆگرافیا', 'geography', 'جغرافيا', 'الجغرافيا', 'ܓܘܓܪܦܝܐ'],
        grades: [...GRADES_1_TO_12],
        branches: ['literary']
    },
    {
        id: 'econ',
        name: 'ئابووری',
        nameKuSo: 'ئابووری',
        nameEn: 'Economics',
        nameAr: 'الاقتصاد',
        nameSyr: 'ܡܡܘܢܝܘܬܐ (ئابووری)',
        icon: 'fa-chart-line',
        color: '#d97706',
        gradient: 'linear-gradient(135deg, #b45309, #f59e0b)',
        keywords: ['ئابووری', 'ئابوری', 'economics', 'economy', 'اقتصاد', 'الاقتصاد', 'ܡܡܘܢܝܘܬܐ'],
        grades: [...GRADES_1_TO_12],
        branches: ['literary']
    },
    {
        id: 'phil',
        name: 'فەلسەفە و دەروونزانی',
        nameKuSo: 'فەلسەفە و دەروونزانی',
        nameEn: 'Philosophy & Psychology',
        nameAr: 'الفلسفة وعلم النفس',
        nameSyr: 'ܦܝܠܣܘܦܝܐ ܘܢܦܫܢܝܘܬܐ',
        icon: 'fa-brain',
        color: '#6d28d9',
        gradient: 'linear-gradient(135deg, #4c1d95, #8b5cf6)',
        keywords: ['فەلسەفە', 'دەروونزانی', 'فەلسەفە و دەروونزانی', 'philosophy', 'psychology', 'فلسفة', 'علم النفس'],
        grades: [...GRADES_1_TO_12],
        branches: ['literary']
    },
    {
        id: 'socio',
        name: 'کۆمەلناسی',
        nameKuSo: 'کۆمەڵناسی',
        nameEn: 'Sociology',
        nameAr: 'علم الاجتماع',
        nameSyr: 'ܝܘܠܦܢ ܟܢܘܫܝܐ (کۆمەلناسی)',
        icon: 'fa-users',
        color: '#0369a1',
        gradient: 'linear-gradient(135deg, #075985, #0ea5e9)',
        keywords: ['کۆمەلناسی', 'کۆمەڵناسی', 'sociology', 'علم الاجتماع'],
        grades: [...GRADES_1_TO_12],
        branches: ['literary']
    },
    {
        id: 'islam',
        name: 'پەروەردا ئیسلامی',
        nameKuSo: 'پەروەردەی ئیسلامی',
        nameEn: 'Islamic Education',
        nameAr: 'التربية الإسلامية',
        nameSyr: 'ܝܘܠܦܢܐ ܕܬܘܕܝܬܐ (پەروەردا ئیسلامی)',
        icon: 'fa-quran',
        color: '#1b4332',
        gradient: 'linear-gradient(135deg, #2d6a4f, #52b788)',
        keywords: ['ئاین', 'ئیسلامی', 'پەروەردا ئیسلامی', 'پەروەردەی ئیسلامی', 'پەروەردەی ئایینی', 'islamic', 'دين', 'التربية الإسلامية', 'اسلامی', 'ܝܘܠܦܢܐ'],
        grades: ['kg', ...GRADES_1_TO_12],
        branches: ['scientific', 'literary']
    },
    {
        id: 'comp',
        name: 'کۆمپیوتەر',
        nameKuSo: 'کۆمپیوتەر',
        nameEn: 'Computer Science',
        nameAr: 'الحاسوب',
        nameSyr: 'ܚܫܘܒܐ (کۆمپیوتەر)',
        icon: 'fa-laptop-code',
        color: '#3a0ca3',
        gradient: 'linear-gradient(135deg, #3a0ca3, #4cc9f0)',
        keywords: ['کۆمپیوتەر', 'کومپیوتەر', 'computer', 'حاسوب', 'it', 'تەکنەلۆژیا', 'برمجة', 'ܚܫܘܒܐ'],
        grades: [...GRADES_1_TO_12],
        branches: ['scientific', 'literary']
    },
    {
        id: 'rights',
        name: 'مافێن مرۆڤی',
        nameKuSo: 'مافەکانی مرۆڤ',
        nameEn: 'Human Rights',
        nameAr: 'حقوق الإنسان',
        nameSyr: 'ܙܕܩ̈ܐ ܕܒܪܢܫܐ (مافێن مرۆڤی)',
        icon: 'fa-balance-scale',
        color: '#be123c',
        gradient: 'linear-gradient(135deg, #9f1239, #f43f5e)',
        keywords: ['مافێن مرۆڤی', 'مافەکانی مرۆڤ', 'human rights', 'حقوق الإنسان', 'حقوق الانسان'],
        grades: [...GRADES_1_TO_12],
        branches: ['literary']
    },
    {
        id: 'art',
        name: 'هونەر',
        nameKuSo: 'هونەر',
        nameEn: 'Art',
        nameAr: 'التربية الفنية',
        nameSyr: 'ܐܘܡܢܘܬܐ (هونەر)',
        icon: 'fa-palette',
        color: '#db2777',
        gradient: 'linear-gradient(135deg, #9d174d, #ec4899)',
        keywords: ['هونەر', 'art', 'فنية', 'التربية الفنية', 'رسم', 'ܐܘܡܢܘܬܐ'],
        grades: ['kg', ...GRADES_1_TO_12],
        branches: ['scientific', 'literary']
    },
    {
        id: 'sport',
        name: 'وەرزش',
        nameKuSo: 'وەرزش',
        nameEn: 'Physical Education',
        nameAr: 'التربية الرياضية',
        nameSyr: 'ܣܦܘܪܛ (وەرزش)',
        icon: 'fa-running',
        color: '#16a34a',
        gradient: 'linear-gradient(135deg, #15803d, #22c55e)',
        keywords: ['وەرزش', 'sport', 'physical education', 'رياضة', 'التربية الرياضية'],
        grades: ['kg', ...GRADES_1_TO_12],
        branches: ['scientific', 'literary']
    },
    {
        id: 'law',
        name: 'ماف',
        nameKuSo: 'ماف',
        nameEn: 'Civic Rights & Law',
        nameAr: 'الحقوق والقانون',
        nameSyr: 'ܙܕܩܐ (ماف)',
        icon: 'fa-gavel',
        color: '#b91c1c',
        gradient: 'linear-gradient(135deg, #991b1b, #ef4444)',
        keywords: ['ماف', 'یاسا', 'law', 'rights', 'حقوق', 'قانون'],
        grades: [...GRADES_10_TO_12],
        branches: ['scientific']
    },
    {
        id: 'genocide',
        name: 'جینۆساید',
        nameKuSo: 'جینۆساید',
        nameEn: 'Genocide Studies',
        nameAr: 'دراسات الإبادة الجماعية (الجينوسايد)',
        nameSyr: 'ܓܝܢܘܣܐܝܕ (جینۆساید)',
        icon: 'fa-ribbon',
        color: '#475569',
        gradient: 'linear-gradient(135deg, #334155, #64748b)',
        keywords: ['جینۆساید', 'جینوساید', 'genocide', 'جينوسايد', 'الإبادة الجماعية'],
        grades: [...GRADES_10_TO_12],
        branches: ['scientific']
    },
    {
        id: 'syr',
        name: 'سریانی',
        nameKuSo: 'زمانی سریانی',
        nameEn: 'Syriac Language',
        nameAr: 'اللغة السريانية',
        nameSyr: 'ܠܫܢܐ ܣܘܪܝܝܐ (سریانی)',
        icon: 'fa-scroll',
        color: '#8b5cf6',
        gradient: 'linear-gradient(135deg, #6d28d9, #8b5cf6)',
        keywords: ['سریانی', 'سرياني', 'ܣܘܪܝܝܐ', 'syriac', 'sureth', 'syr', 'اللغة السريانية', 'ܠܫܢܐ ܣܘܪܝܝܐ'],
        grades: ['kg'],
        branches: []
    }
];

// =========================================================================
// UNIVERSITY & INSTITUTE DEPARTMENT SUBJECTS CATALOG
// =========================================================================
const makeUnivSubject = (id, name, nameEn, icon, color, gradEnd, extraKeywords = []) => ({
    id,
    name,
    nameEn,
    nameAr: name,
    icon: icon || 'fa-book-open',
    color: color || '#4361ee',
    gradient: `linear-gradient(135deg, ${color || '#4361ee'}, ${gradEnd || '#00b4d8'})`,
    keywords: [id, name.toLowerCase(), nameEn.toLowerCase(), ...extraKeywords.map(k => String(k).toLowerCase())],
    grades: ['univ']
});

const UNIVERSITY_DEPARTMENT_SUBJECTS = {
    // --- MEDICAL ---
    med_medicine: [
        makeUnivSubject('u_anatomy', 'توێکاری (Anatomy)', 'Human Anatomy', 'fa-bone', '#e63946', '#ff758f', ['anatomy', 'توێکاری', 'تشريح']),
        makeUnivSubject('u_physiology', 'فسیۆلۆجی (Physiology)', 'Medical Physiology', 'fa-heartbeat', '#d90429', '#ef233c', ['physiology', 'فسیۆلۆجی', 'فسلجة']),
        makeUnivSubject('u_biochem', 'کیمیای ژیانی (Biochemistry)', 'Medical Biochemistry', 'fa-flask', '#0077b6', '#00b4d8', ['biochemistry', 'کیمیا', 'کیمیای ژیانی']),
        makeUnivSubject('u_pathology', 'نەخۆشییەکان (Pathology)', 'Pathology', 'fa-microscope', '#7209b7', '#b5179e', ['pathology', 'نەخۆشی']),
        makeUnivSubject('u_pharma', 'دەرمانزانی (Pharmacology)', 'Pharmacology', 'fa-pills', '#2a9d8f', '#52b788', ['pharmacology', 'دەرمانزانی']),
        makeUnivSubject('u_micro', 'مایکرۆبایۆلۆجی (Microbiology)', 'Microbiology', 'fa-bacterium', '#3a0ca3', '#4cc9f0', ['microbiology', 'مایکرۆبایۆلۆجی'])
    ],
    med_dentistry: [
        makeUnivSubject('u_dental_anat', 'توێکاری ددان (Dental Anatomy)', 'Dental Anatomy', 'fa-tooth', '#00b4d8', '#48cae4', ['dental anatomy', 'ددان']),
        makeUnivSubject('u_oral_path', 'نەخۆشییەکانی دەم و ددان', 'Oral Pathology', 'fa-microscope', '#e63946', '#f77f00', ['oral pathology']),
        makeUnivSubject('u_dental_mat', 'کەرەستەکانی ددانسازی', 'Dental Materials', 'fa-flask', '#4361ee', '#4cc9f0', ['dental materials']),
        makeUnivSubject('u_prostho', 'ددانسازی و تاقمی ددان', 'Prosthodontics', 'fa-teeth', '#2a9d8f', '#52b788', ['prosthodontics']),
        makeUnivSubject('u_anatomy', 'توێکاری گشتی (Anatomy)', 'General Anatomy', 'fa-bone', '#d90429', '#ef233c', ['anatomy'])
    ],
    med_pharmacy: [
        makeUnivSubject('u_pharm_chem', 'کیمیای دەرمانسازی', 'Pharmaceutical Chemistry', 'fa-flask', '#2a9d8f', '#00b4d8', ['pharmaceutical chemistry', 'کیمیای دەرمانسازی', 'chemistry']),
        makeUnivSubject('u_pharma', 'دەرمانزانی (Pharmacology)', 'Pharmacology', 'fa-pills', '#0077b6', '#4cc9f0', ['pharmacology', 'دەرمانزانی']),
        makeUnivSubject('u_pharmaceutics', 'ئامادەکرنا دەرمانان (Pharmaceutics)', 'Pharmaceutics', 'fa-mortar-pestle', '#7209b7', '#b5179e', ['pharmaceutics']),
        makeUnivSubject('u_pharmacognosy', 'دەرمانە سروشتییەکان (Pharmacognosy)', 'Pharmacognosy', 'fa-leaf', '#38b000', '#70e000', ['pharmacognosy']),
        makeUnivSubject('u_analyt_chem', 'کیمیای شیکاری (Analytical Chem)', 'Analytical Chemistry', 'fa-vial', '#4361ee', '#4895ef', ['analytical chemistry', 'کیمیای شیکاری']),
        makeUnivSubject('u_biochem', 'کیمیای ژیانی (Biochemistry)', 'Biochemistry', 'fa-dna', '#f77f00', '#fcbf49', ['biochemistry'])
    ],
    med_nursing: [
        makeUnivSubject('u_fund_nursing', 'بنەماکانی پەرستاری', 'Fundamentals of Nursing', 'fa-user-nurse', '#0077b6', '#00b4d8', ['nursing', 'پەرستاری']),
        makeUnivSubject('u_anatomy', 'توێکاری و فسیۆلۆجی', 'Anatomy & Physiology', 'fa-heartbeat', '#e63946', '#ff758f', ['anatomy', 'physiology']),
        makeUnivSubject('u_pharma', 'دەرمانزانی کلینیکی', 'Clinical Pharmacology', 'fa-pills', '#2a9d8f', '#52b788', ['pharmacology']),
        makeUnivSubject('u_med_surg', 'پەرستاری نەشتەرگەری و هەناوی', 'Medical-Surgical Nursing', 'fa-notes-medical', '#7209b7', '#b5179e', ['medical surgical']),
        makeUnivSubject('u_micro', 'مایکرۆبایۆلۆجی و پاکژکردن', 'Microbiology', 'fa-bacterium', '#3a0ca3', '#4cc9f0', ['microbiology'])
    ],
    med_analysis: [
        makeUnivSubject('u_hematology', 'زانستی خوێن (Hematology)', 'Hematology', 'fa-tint', '#d90429', '#ef233c', ['hematology', 'خوێن']),
        makeUnivSubject('u_clin_chem', 'کیمیای کلینیکی (Clinical Chem)', 'Clinical Chemistry', 'fa-flask', '#0077b6', '#00b4d8', ['clinical chemistry', 'کیمیای کلینیکی']),
        makeUnivSubject('u_micro', 'بەکتریازانی و مایکرۆبایۆلۆجی', 'Medical Microbiology', 'fa-microscope', '#7209b7', '#b5179e', ['microbiology', 'bacteriology']),
        makeUnivSubject('u_immunology', 'بەرگریزانی (Immunology)', 'Immunology', 'fa-shield-virus', '#2a9d8f', '#52b788', ['immunology']),
        makeUnivSubject('u_parasitology', 'مشەخۆرزانی (Parasitology)', 'Parasitology', 'fa-bug', '#f77f00', '#fcbf49', ['parasitology'])
    ],
    med_anesthesia: [
        makeUnivSubject('u_anesth_tech', 'تەکنیکەکانی سڕکردن', 'Anesthesia Techniques', 'fa-lungs', '#3a0ca3', '#4cc9f0', ['anesthesia', 'سڕکردن']),
        makeUnivSubject('u_icu', 'چاودێری چڕ (ICU)', 'Intensive Care', 'fa-procedures', '#e63946', '#ff758f', ['icu', 'intensive care']),
        makeUnivSubject('u_pharma', 'دەرمانەکانی سڕکردن', 'Anesthetic Pharmacology', 'fa-syringe', '#2a9d8f', '#52b788', ['pharmacology']),
        makeUnivSubject('u_physiology', 'فسیۆلۆجی هەناسە و دڵ', 'Cardiopulmonary Physiology', 'fa-heartbeat', '#0077b6', '#00b4d8', ['physiology'])
    ],
    med_radiology: [
        makeUnivSubject('u_rad_phys', 'فیزیای تیشک (Radiological Physics)', 'Radiological Physics', 'fa-radiation', '#4361ee', '#4cc9f0', ['physics', 'radiology', 'تیشک']),
        makeUnivSubject('u_imaging_anat', 'توێکاری وێنەگرتنا تیشکی', 'Imaging Anatomy', 'fa-x-ray', '#023e8a', '#0077b6', ['imaging', 'anatomy']),
        makeUnivSubject('u_ct_mri', 'تەکنیکا CT Scan و MRI', 'CT & MRI Techniques', 'fa-laptop-medical', '#7209b7', '#b5179e', ['ct', 'mri', 'sonar'])
    ],
    med_physio: [
        makeUnivSubject('u_kinesiology', 'زانستی جوولە (Kinesiology)', 'Kinesiology', 'fa-walking', '#2b9348', '#55a630', ['kinesiology']),
        makeUnivSubject('u_anatomy', 'توێکاری ماسوولکە و ئێسک', 'Musculoskeletal Anatomy', 'fa-bone', '#e63946', '#ff758f', ['anatomy']),
        makeUnivSubject('u_electrotherapy', 'چارەسەریا کارەبایی و مەشق', 'Electrotherapy & Rehab', 'fa-bolt', '#f77f00', '#fcbf49', ['electrotherapy'])
    ],

    // --- ENGINEERING ---
    eng_civil: [
        makeUnivSubject('u_statics', 'ستاتیک و میکانیکی ئەندازیاری', 'Engineering Mechanics', 'fa-drafting-compass', '#f77f00', '#fcbf49', ['statics', 'mechanics']),
        makeUnivSubject('u_materials', 'مقاوەمەی کەرەستەکان (Strength)', 'Strength of Materials', 'fa-cubes', '#bc6c25', '#dda15e', ['strength of materials']),
        makeUnivSubject('u_concrete', 'دیزاینی کۆنکرێت (Concrete Design)', 'Concrete Design', 'fa-building', '#495057', '#6c757d', ['concrete']),
        makeUnivSubject('u_surveying', 'ڕووپێوی (Surveying)', 'Surveying', 'fa-map-marked-alt', '#2a9d8f', '#52b788', ['surveying']),
        makeUnivSubject('u_eng_math', 'بیرکاری ئەندازیاری', 'Engineering Mathematics', 'fa-calculator', '#4361ee', '#4895ef', ['math', 'mathematics'])
    ],
    eng_arch: [
        makeUnivSubject('u_arch_design', 'دیزاینی تەلارسازی', 'Architectural Design', 'fa-drafting-compass', '#bc6c25', '#dda15e', ['design', 'architecture']),
        makeUnivSubject('u_arch_history', 'مێژووی تەلارسازی', 'History of Architecture', 'fa-landmark', '#6f4e37', '#a67b5b', ['history']),
        makeUnivSubject('u_cad_3d', 'وێنەکێشانی AutoCAD & 3D', 'CAD & 3D Modeling', 'fa-cube', '#4361ee', '#4cc9f0', ['autocad', '3d']),
        makeUnivSubject('u_urban', 'پلانسازی شار (Urban Planning)', 'Urban Planning', 'fa-city', '#2a9d8f', '#52b788', ['urban'])
    ],
    eng_software: [
        makeUnivSubject('u_programming', 'پرۆگرامسازی (C++ / Python / Java)', 'Programming', 'fa-code', '#4361ee', '#4cc9f0', ['programming', 'python', 'java', 'c++']),
        makeUnivSubject('u_dsa', 'داتا سترەکچەر و ئەلگۆریزم', 'Data Structures & Algorithms', 'fa-project-diagram', '#7209b7', '#b5179e', ['data structure', 'algorithms']),
        makeUnivSubject('u_databases', 'داتابەیس (SQL & NoSQL)', 'Database Systems', 'fa-database', '#0077b6', '#00b4d8', ['database', 'sql']),
        makeUnivSubject('u_web_dev', 'گەشەپێدانا وێب و ئەپان', 'Web & App Development', 'fa-globe', '#2a9d8f', '#52b788', ['web', 'html', 'js']),
        makeUnivSubject('u_ai_ml', 'ژیریا دەستکرد (AI & ML)', 'Artificial Intelligence', 'fa-brain', '#e63946', '#ff758f', ['ai', 'machine learning'])
    ],
    eng_electrical: [
        makeUnivSubject('u_circuits', 'سێرکتی کارەبایی (Electric Circuits)', 'Electric Circuits', 'fa-bolt', '#ffb703', '#fb8500', ['circuits', 'electrical']),
        makeUnivSubject('u_electronics', 'ئەلیکترۆنیک و ترانزیستەر', 'Electronics', 'fa-microchip', '#4361ee', '#4cc9f0', ['electronics']),
        makeUnivSubject('u_power', 'سیستەمێن هێزێ (Power Systems)', 'Power Systems', 'fa-plug', '#d90429', '#ef233c', ['power']),
        makeUnivSubject('u_control', 'کۆنترۆڵ سیستەم (Control Systems)', 'Control Systems', 'fa-sliders-h', '#7209b7', '#b5179e', ['control']),
        makeUnivSubject('u_eng_math', 'بیرکاری ئەندازیاری', 'Engineering Mathematics', 'fa-calculator', '#0077b6', '#00b4d8', ['math'])
    ],
    eng_petroleum: [
        makeUnivSubject('u_drilling', 'ئەندازیاری هەڵکۆڵین (Drilling Eng)', 'Drilling Engineering', 'fa-oil-can', '#2b2d42', '#4a4e69', ['drilling', 'نەوت']),
        makeUnivSubject('u_reservoir', 'ئەندازیاری کۆگای نەوت (Reservoir)', 'Reservoir Engineering', 'fa-layer-group', '#bc6c25', '#dda15e', ['reservoir']),
        makeUnivSubject('u_petro_geology', 'جیۆلۆجیای نەوت', 'Petroleum Geology', 'fa-mountain', '#2a9d8f', '#52b788', ['geology']),
        makeUnivSubject('u_thermo', 'سێرمۆداینامیک و کیمیای نەوت', 'Thermodynamics & Fluid', 'fa-flask', '#0077b6', '#00b4d8', ['thermodynamics', 'chemistry'])
    ],
    eng_mechanical: [
        makeUnivSubject('u_thermo', 'سێرمۆداینامیک (Thermodynamics)', 'Thermodynamics', 'fa-fire', '#e63946', '#f77f00', ['thermodynamics']),
        makeUnivSubject('u_fluid', 'میکانیکی شلەمەنی (Fluid Mechanics)', 'Fluid Mechanics', 'fa-water', '#0077b6', '#00b4d8', ['fluid']),
        makeUnivSubject('u_machine_design', 'دیزاینی مەکینە (Machine Design)', 'Machine Design', 'fa-cogs', '#495057', '#6c757d', ['machine design']),
        makeUnivSubject('u_statics', 'دینامیک و ستاتیک', 'Statics & Dynamics', 'fa-wrench', '#7209b7', '#b5179e', ['dynamics', 'statics'])
    ],

    // --- SCIENCE ---
    sci_computer: [
        makeUnivSubject('u_programming', 'پرۆگرامسازی (Python / C++ / Java)', 'Programming', 'fa-laptop-code', '#3a0ca3', '#4cc9f0', ['programming', 'python']),
        makeUnivSubject('u_dsa', 'ئەلگۆریزم و داتا سترەکچەر', 'Algorithms & DSA', 'fa-sitemap', '#7209b7', '#b5179e', ['algorithms']),
        makeUnivSubject('u_os_net', 'سیستەمێن کارپێکرنێ و نێتۆرک', 'OS & Networks', 'fa-network-wired', '#0077b6', '#00b4d8', ['networks', 'os']),
        makeUnivSubject('u_databases', 'داتابەیس و وێب', 'Databases & Web', 'fa-database', '#2a9d8f', '#52b788', ['database']),
        makeUnivSubject('u_ai_ml', 'ژیریا دەستکرد (AI)', 'Artificial Intelligence', 'fa-robot', '#e63946', '#ff758f', ['ai'])
    ],
    sci_chemistry: [
        makeUnivSubject('u_organic_chem', 'کیمیای ئەندامی (Organic Chem)', 'Organic Chemistry', 'fa-flask', '#0077b6', '#00b4d8', ['organic', 'کیمیای ئەندامی']),
        makeUnivSubject('u_inorganic_chem', 'کیمیای ناەندامی (Inorganic)', 'Inorganic Chemistry', 'fa-atom', '#7209b7', '#b5179e', ['inorganic', 'ناەندامی']),
        makeUnivSubject('u_analyt_chem', 'کیمیای شیکاری (Analytical)', 'Analytical Chemistry', 'fa-vial', '#2a9d8f', '#52b788', ['analytical', 'شیکاری']),
        makeUnivSubject('u_phys_chem', 'کیمیای فیزیایی (Physical Chem)', 'Physical Chemistry', 'fa-bolt', '#f77f00', '#fcbf49', ['physical chemistry']),
        makeUnivSubject('u_biochem', 'کیمیای ژیانی (Biochemistry)', 'Biochemistry', 'fa-dna', '#e63946', '#ff758f', ['biochemistry']),
        makeUnivSubject('u_quantum_chem', 'کیمیای کوانتەم و سپێکترۆسکۆپی', 'Quantum & Spectroscopy', 'fa-wave-square', '#3a0ca3', '#4cc9f0', ['quantum'])
    ],
    sci_biology: [
        makeUnivSubject('u_cell_bio', 'بایۆلۆجی خانە (Cell Biology)', 'Cell Biology', 'fa-microscope', '#2a9d8f', '#52b788', ['cell', 'خانە']),
        makeUnivSubject('u_genetics', 'بۆماوەزانی (Genetics & Molecular)', 'Genetics', 'fa-dna', '#7209b7', '#b5179e', ['genetics', 'dna']),
        makeUnivSubject('u_micro', 'مایکرۆبایۆلۆجی (Microbiology)', 'Microbiology', 'fa-bacterium', '#0077b6', '#00b4d8', ['microbiology']),
        makeUnivSubject('u_ecology', 'ژینگەزانی و ڕووەک (Ecology)', 'Ecology & Botany', 'fa-leaf', '#38b000', '#70e000', ['ecology', 'botany'])
    ],
    sci_physics: [
        makeUnivSubject('u_class_mech', 'میکانیکی کلاسیک', 'Classical Mechanics', 'fa-atom', '#7209b7', '#b5179e', ['mechanics']),
        makeUnivSubject('u_electromag', 'کارۆموگناتیسی (Electromagnetism)', 'Electromagnetism', 'fa-magnet', '#4361ee', '#4cc9f0', ['electromagnetism']),
        makeUnivSubject('u_quantum_phys', 'میکانیکی کوانتەم (Quantum)', 'Quantum Mechanics', 'fa-wave-square', '#3a0ca3', '#7209b7', ['quantum']),
        makeUnivSubject('u_nuclear_phys', 'فیزیای ناوکی و تەرمۆداینامیک', 'Nuclear & Thermal Physics', 'fa-radiation', '#e63946', '#f77f00', ['nuclear', 'thermal'])
    ],
    sci_mathematics: [
        makeUnivSubject('u_calculus', 'کالکولاس (Calculus)', 'Calculus', 'fa-infinity', '#f77f00', '#fcbf49', ['calculus']),
        makeUnivSubject('u_linear_alg', 'ئەلجەبرا هێڵی (Linear Algebra)', 'Linear Algebra', 'fa-square-root-alt', '#4361ee', '#4895ef', ['linear algebra', 'algebra']),
        makeUnivSubject('u_diff_eq', 'هاوکێشە جیاکارییەکان (Diff Eq)', 'Differential Equations', 'fa-superscript', '#7209b7', '#b5179e', ['differential equations']),
        makeUnivSubject('u_stats', 'ئامار و ئەگەر (Statistics)', 'Probability & Statistics', 'fa-chart-bar', '#2a9d8f', '#52b788', ['statistics', 'probability'])
    ],

    // --- BUSINESS & LAW ---
    bus_law: [
        makeUnivSubject('u_const_law', 'یاسای دەستووری و ئیداری', 'Constitutional Law', 'fa-balance-scale', '#1b263b', '#415a77', ['constitutional', 'دەستوور']),
        makeUnivSubject('u_civil_law', 'یاسای مەدەنی (Civil Law)', 'Civil Law', 'fa-gavel', '#bc6c25', '#dda15e', ['civil law', 'مەدەنی']),
        makeUnivSubject('u_criminal_law', 'یاسای سزادان (Criminal Law)', 'Criminal Law', 'fa-shield-alt', '#d90429', '#ef233c', ['criminal']),
        makeUnivSubject('u_intl_law', 'یاسای نێودەوڵەتی گشتی', 'International Law', 'fa-globe', '#0077b6', '#00b4d8', ['international law'])
    ],
    bus_admin: [
        makeUnivSubject('u_mgmt', 'بنەماکانی کارگێڕی (Management)', 'Principles of Management', 'fa-briefcase', '#023e8a', '#0077b6', ['management']),
        makeUnivSubject('u_hr', 'کارگێڕی سەرچاوە مرۆییەکان (HR)', 'Human Resources', 'fa-users-cog', '#2a9d8f', '#52b788', ['hr']),
        makeUnivSubject('u_marketing', 'بازاڕگەری (Marketing)', 'Marketing', 'fa-bullhorn', '#f77f00', '#fcbf49', ['marketing']),
        makeUnivSubject('u_finance', 'کارگێڕی دارایی (Finance)', 'Financial Management', 'fa-coins', '#7209b7', '#b5179e', ['finance'])
    ],
    bus_accounting: [
        makeUnivSubject('u_fin_acc', 'ژمێریاری دارایی', 'Financial Accounting', 'fa-file-invoice-dollar', '#0f4c5c', '#2a9d8f', ['financial accounting', 'ژمێریاری']),
        makeUnivSubject('u_cost_acc', 'ژمێریاری تێچوو (Cost Accounting)', 'Cost Accounting', 'fa-calculator', '#4361ee', '#4895ef', ['cost accounting']),
        makeUnivSubject('u_auditing', 'وردبینی و باج (Auditing & Tax)', 'Auditing & Taxation', 'fa-search-dollar', '#bc6c25', '#dda15e', ['auditing', 'tax'])
    ],
    bus_economics: [
        makeUnivSubject('u_micro_econ', 'ئابووری بچووک (Microeconomics)', 'Microeconomics', 'fa-chart-line', '#2a9d8f', '#52b788', ['microeconomics']),
        makeUnivSubject('u_macro_econ', 'ئابووری گشتی (Macroeconomics)', 'Macroeconomics', 'fa-chart-area', '#0077b6', '#00b4d8', ['macroeconomics']),
        makeUnivSubject('u_econometrics', 'ئابووری پێوانەیی و دارایی', 'Econometrics & Finance', 'fa-percentage', '#7209b7', '#b5179e', ['econometrics'])
    ],
    bus_political: [
        makeUnivSubject('u_pol_theory', 'بیردۆزا سیاسی (Political Theory)', 'Political Theory', 'fa-landmark', '#3c096c', '#7b2cbf', ['political theory']),
        makeUnivSubject('u_intl_rel', 'پەیوەندییە نێودەوڵەتییەکان', 'International Relations', 'fa-globe-americas', '#0077b6', '#00b4d8', ['international relations']),
        makeUnivSubject('u_diplomacy', 'دیپلۆماسیەت و سیستەمی سیاسی', 'Diplomacy & Systems', 'fa-handshake', '#2a9d8f', '#52b788', ['diplomacy'])
    ],

    // --- ARTS & LANGUAGES ---
    art_english: [
        makeUnivSubject('u_en_grammar', 'ڕێزمان و سینتاکس (Grammar)', 'English Grammar & Syntax', 'fa-spell-check', '#4361ee', '#4895ef', ['grammar', 'syntax']),
        makeUnivSubject('u_linguistics', 'زمانەوانی و فۆنێتیکس (Linguistics)', 'Linguistics & Phonetics', 'fa-volume-up', '#7209b7', '#b5179e', ['linguistics', 'phonetics']),
        makeUnivSubject('u_en_lit', 'ئەدەب و ڕۆمانا ئینگلیزی', 'English Literature', 'fa-book-reader', '#e63946', '#ff758f', ['literature', 'drama', 'novel']),
        makeUnivSubject('u_translation', 'وەرگێڕان و نووسینی ئەکادیمی', 'Translation & Writing', 'fa-language', '#2a9d8f', '#52b788', ['translation', 'writing'])
    ],
    art_kurdish: [
        makeUnivSubject('u_ku_grammar', 'ڕێزمان و زانستێ زمانی کوردی', 'Kurdish Grammar', 'fa-feather-alt', '#d90429', '#ef233c', ['kurdish grammar', 'ڕێزمان']),
        makeUnivSubject('u_ku_lit', 'ئەدەبیاتی کوردی کلاسیک و نوێ', 'Kurdish Literature', 'fa-book-open', '#bc6c25', '#dda15e', ['literature', 'ئەدەب']),
        makeUnivSubject('u_ku_folklore', 'فۆلکلۆر و ڕەخنەی ئەدەبی', 'Criticism & Folklore', 'fa-scroll', '#7209b7', '#b5179e', ['folklore', 'criticism'])
    ],
    art_arabic: [
        makeUnivSubject('u_ar_nahw', 'نەحو و سەرف (النحو والصرف)', 'Arabic Grammar', 'fa-pen-nib', '#2d6a4f', '#52b788', ['نحو', 'صرف', 'grammar']),
        makeUnivSubject('u_ar_balagha', 'بەلاغە و عەرووز (البلاغة)', 'Arabic Rhetoric', 'fa-book-open', '#023e8a', '#0077b6', ['بلاغة', 'rhetoric']),
        makeUnivSubject('u_ar_lit', 'ئەدەبیاتی عەرەبی و نوسین', 'Arabic Literature', 'fa-feather', '#bc6c25', '#dda15e', ['literature', 'أدب'])
    ],
    art_history: [
        makeUnivSubject('u_kurd_hist', 'مێژوویا کوردستانێ', 'History of Kurdistan', 'fa-flag', '#7f4f24', '#b08968', ['kurdistan history', 'مێژوو']),
        makeUnivSubject('u_ancient_hist', 'مێژوویا کەڤن و شارستانییەتان', 'Ancient Civilizations', 'fa-monument', '#bc6c25', '#dda15e', ['ancient history']),
        makeUnivSubject('u_modern_hist', 'مێژوویا نوێ و هاوچەرخ', 'Modern History', 'fa-landmark', '#4361ee', '#4895ef', ['modern history'])
    ],
    art_psychology: [
        makeUnivSubject('u_gen_psych', 'دەروونزانی گشتی (General Psych)', 'General Psychology', 'fa-brain', '#9d4edd', '#c77dff', ['psychology', 'دەروونزانی']),
        makeUnivSubject('u_edu_psych', 'دەروونزانی پەروەردەیی و گەشە', 'Educational Psychology', 'fa-child', '#2a9d8f', '#52b788', ['educational psychology']),
        makeUnivSubject('u_clin_psych', 'دەروونزانی کلینیکی و ڕاوێژکاری', 'Clinical & Counseling', 'fa-hands-helping', '#0077b6', '#00b4d8', ['clinical psychology'])
    ],

    // --- POLYTECHNIC INSTITUTES (پەیمانگە تەکنیکییەکان) ---
    inst_medical_tech: [
        makeUnivSubject('u_clin_lab', 'تەکنیکێن تاقیگەها کلینیکی', 'Clinical Lab Techniques', 'fa-microscope', '#e11d48', '#fb7185', ['lab', 'analysis', 'تاقیگە']),
        makeUnivSubject('u_nursing_prac', 'پەرستاری پراکتیکی و دەرمان', 'Practical Nursing & Pharma', 'fa-user-nurse', '#0077b6', '#00b4d8', ['nursing', 'pharma']),
        makeUnivSubject('u_anatomy', 'توێکاری و فسیۆلۆجی', 'Anatomy & Physiology', 'fa-heartbeat', '#2a9d8f', '#52b788', ['anatomy', 'physiology']),
        makeUnivSubject('u_micro', 'مایکرۆبایۆلۆجی پزیشکی', 'Medical Microbiology', 'fa-bacterium', '#7209b7', '#b5179e', ['microbiology'])
    ],
    inst_it: [
        makeUnivSubject('u_it_net', 'نێتۆرک و سێرڤەر (Networking)', 'Networking & CCNA', 'fa-network-wired', '#2563eb', '#60a5fa', ['network', 'cisco']),
        makeUnivSubject('u_web_dev', 'دیزاینا وێب و داتابەیس', 'Web Design & SQL', 'fa-code', '#7209b7', '#b5179e', ['web', 'html', 'sql']),
        makeUnivSubject('u_hardware', 'چاککرنا کۆمپیوتەری و سیستەم', 'IT Hardware & OS', 'fa-laptop', '#2a9d8f', '#52b788', ['hardware', 'os']),
        makeUnivSubject('u_cyber', 'پاراستنا زانیاریان (Cybersecurity)', 'Cybersecurity', 'fa-shield-alt', '#d90429', '#ef233c', ['security'])
    ],
    inst_petroleum: [
        makeUnivSubject('u_petrol_tech', 'تەکنەلۆژیا نەوت و پشکنینا خاو', 'Petroleum & Crude Testing', 'fa-oil-can', '#374151', '#6b7280', ['petroleum', 'نەوت']),
        makeUnivSubject('u_refining', 'پالافتنا نەوتێ و گاز (Refining)', 'Oil & Gas Refining', 'fa-industry', '#bc6c25', '#dda15e', ['refining', 'chemistry']),
        makeUnivSubject('u_hse', 'سەلامەتی پیشەیی (HSE)', 'Health Safety & Environment', 'fa-hard-hat', '#f77f00', '#fcbf49', ['safety', 'hse'])
    ],
    inst_admin: [
        makeUnivSubject('u_office_acc', 'ژمێریاری پراکتیکی و Excel', 'Practical Accounting & Excel', 'fa-file-excel', '#1b4332', '#40916c', ['accounting', 'excel']),
        makeUnivSubject('u_office_mgmt', 'کارگێڕیا ئۆفیس و ئەرشیف', 'Office Administration', 'fa-clipboard-list', '#4b5563', '#6b7280', ['admin', 'office']),
        makeUnivSubject('u_business_comm', 'پەیوەندیێن بازرگانی و ئینگلیزی', 'Business Communication', 'fa-briefcase', '#0077b6', '#00b4d8', ['business', 'english'])
    ],
    med_vet: [
        makeUnivSubject('u_vet_anat', 'توێکاری ئاژەڵ (Vet Anatomy)', 'Veterinary Anatomy', 'fa-paw', '#e63946', '#ff758f', ['anatomy', 'vet', 'ئاژەڵ']),
        makeUnivSubject('u_vet_phys', 'فسیۆلۆجی و نەشتەرگەری ئاژەڵ', 'Veterinary Physiology', 'fa-heartbeat', '#d90429', '#ef233c', ['physiology', 'vet']),
        makeUnivSubject('u_vet_micro', 'مایکرۆبایۆلۆجی و نەخۆشیێن ئاژەڵان', 'Vet Microbiology', 'fa-bacterium', '#0077b6', '#00b4d8', ['microbiology']),
        makeUnivSubject('u_vet_pharma', 'دەرمانزانی فێتێرنەری', 'Vet Pharmacology', 'fa-pills', '#2a9d8f', '#52b788', ['pharmacology'])
    ],
    arts_islamic: [
        makeUnivSubject('u_quran_tafsir', 'تەفسیر و زانستێن قورئانێ', 'Quran & Tafsir', 'fa-quran', '#1b4332', '#40916c', ['تەفسیر', 'قورئان', 'tafsir']),
        makeUnivSubject('u_hadith', 'فەرموودە و زانستێن حەدیسێ', 'Hadith Sciences', 'fa-book-open', '#023e8a', '#0077b6', ['فەرموودە', 'hadith']),
        makeUnivSubject('u_fiqh', 'فیقهـ و ئوسوڵا فیقهێ', 'Fiqh & Usul al-Fiqh', 'fa-balance-scale', '#bc6c25', '#dda15e', ['فیقهـ', 'شەریعە', 'fiqh']),
        makeUnivSubject('u_aqidah', 'عەقیدە و بانگەواز', 'Aqidah & Dawah', 'fa-mosque', '#2d6a4f', '#52b788', ['عەقیدە', 'aqidah'])
    ]
};

// Map catalog subjectPackKey aliases to UNIVERSITY_DEPARTMENT_SUBJECTS keys
const SUBJECT_PACK_ALIASES = {
    eng_elec: 'eng_electrical',
    eng_mech: 'eng_mechanical',
    eng_petrol: 'eng_petroleum',
    bl_law: 'bus_law',
    bl_politics: 'bus_political',
    bl_admin: 'bus_admin',
    bl_accounting: 'bus_accounting',
    sci_chem: 'sci_chemistry',
    sci_phys: 'sci_physics',
    sci_math: 'sci_mathematics',
    sci_bio: 'sci_biology',
    arts_english: 'art_english',
    arts_kurdish: 'art_kurdish',
    arts_arabic: 'art_arabic',
    arts_psych: 'art_psychology',
    arts_history: 'art_history'
};
Object.keys(SUBJECT_PACK_ALIASES).forEach(aliasKey => {
    const targetKey = SUBJECT_PACK_ALIASES[aliasKey];
    if (!UNIVERSITY_DEPARTMENT_SUBJECTS[aliasKey] && UNIVERSITY_DEPARTMENT_SUBJECTS[targetKey]) {
        UNIVERSITY_DEPARTMENT_SUBJECTS[aliasKey] = UNIVERSITY_DEPARTMENT_SUBJECTS[targetKey];
    }
});

const DEMO_TEACHER_IDS = new Set([
    't_sidad', 't_dilshad', 't_newzad_phys', 't_dilvin_bio', 't_rebwar_ku',
    't_salah_ar', 't_mala_ahmad', 't_rebin_comp', 't_hevi_ba', 't_kawa_social',
    't_aras', 't_karwan', 't_sozan', 't_bryar_math', 't_pakhshan_ku',
    't_shaho_comp', 't_ahmad_islam', 't_rebaz_social', 't_tara_en', 't_dara_ar',
    't_ahmed', 't_omar', 't_tariq_math', 't_marwan_bio', 't_haider_comp',
    't_zeid_islam', 't_samira_en', 't_falah_social',
    't_hevi', 't_david', 't_john_phys', 't_alex_comp', 't_sarah_bio', 't_robert_math',
    't_yousif_syr', 't_mariam_syr_chem', 't_emmanuel_syr_math'
]);

const DEMO_VIDEO_IDS = new Set([
    'v_101', 'v_102', 'v_103', 'v_104', 'v_105', 'v_106', 'v_107', 'v_108', 'v_109', 'v_110',
    'v_201', 'v_202', 'v_203', 'v_204', 'v_301', 'v_302', 'v_303', 'v_401', 'v_402', 'v_403', 'v_404'
]);

// Only keep the primary admin teacher profile by default; all other teachers come from real accounts
const DEFAULT_TEACHERS = [
    {
        id: 't_hussein',
        name: 'م. حسێن ئەکرەم زێباری',
        subject: 'کیمیا (Chemistry)',
        email: 'Hussein.zebary.chemistry96@gmail.com',
        phone: '0750 000 0000',
        bio: 'مامۆستایێ شارەزا یێ بابەتا کیمیایێ بۆ قۆناغێن ئامادەیی و بنەڕەتی ب شێوەزاری باهدینی',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
        viewsCount: 4250,
        grades: ['10', '11', '12', '9'],
        lang: 'ku_ba',
        status: 'approved',
        createdAt: 1700000000000
    }
];

// Initial Videos (real user-uploaded videos only)
const DEFAULT_VIDEOS = [];

// Initial Quizzes with Subject & Language property
const DEFAULT_QUIZZES = [];

// Initial Multi-Format Malzamas (PowerPoint, HTML, Image, PDF)
const DEFAULT_MALZAMAS = [];

// Default Sample Flashcards across subjects & languages
const DEFAULT_FLASHCARDS = [];

// Master Storage Class
class EducationalDataStore {
    constructor() {
        this.STORAGE_KEY_TEACHERS = 'app_learn_teachers_v5';
        this.STORAGE_KEY_VIDEOS = 'app_learn_videos_v5';
        this.STORAGE_KEY_QUIZZES = 'app_learn_quizzes_v5';
        this.STORAGE_KEY_MALZAMAS = 'app_learn_malzamas_v5';
        this.STORAGE_KEY_FLASHCARDS = 'app_learn_flashcards_v5';
        this.STORAGE_KEY_CURRENT_ROLE = 'app_learn_user_role';
        this.STORAGE_KEY_CURRENT_TEACHER = 'app_learn_current_teacher';
        this.STORAGE_KEY_STUDENT_GRADES = 'app_learn_student_grades';
        this.STORAGE_KEY_HIGH_BRANCH = 'app_learn_high_school_branch';
        this.STORAGE_KEY_GRADE_BRANCHES = 'app_learn_grade_branches';
        this.STORAGE_KEY_STUDENT_DEPTS = 'app_learn_student_departments';
        this.STORAGE_KEY_UNIV_SELECTION = 'app_learn_student_univ_selection';
        this.STORAGE_KEY_PINNED_TEACHERS = 'app_learn_pinned_teachers';
        this.STORAGE_KEY_PINNED_SUBJECTS = 'app_learn_pinned_subjects';
        this.STORAGE_KEY_PINNED_CONTENT = 'app_learn_pinned_content';
        this.STORAGE_KEY_SUBJECT_ORDERS = 'tp_subject_orders_v1';
        this.STORAGE_KEY_SCHOOL_SUBJECTS = 'app_school_custom_subjects_v1';
        this.STORAGE_KEY_HIDDEN_SCHOOL_SUBJECTS = 'app_school_hidden_subjects_v1';
        this.STORAGE_KEY_UNIV_STAGES = 'app_univ_dept_stages_v1';
        this.STORAGE_KEY_STAGE_SUBJECTS = 'app_univ_stage_subjects_v1';
        this.STORAGE_KEY_HIDDEN_STARTERS = 'app_univ_hidden_starters_v1';
        this.STORAGE_KEY_DELETED_TEACHERS = 'app_learn_deleted_teachers_v1';

        this.initLocalData();
        this.applyStoredStageCountsToDepartments();
        this.initCloudflareSync();
        this.syncServerData();
    }

    getDeletedTeacherIds() {
        try {
            const raw = JSON.parse(localStorage.getItem(this.STORAGE_KEY_DELETED_TEACHERS) || '[]');
            return new Set(Array.isArray(raw) ? raw.map(x => String(x).trim()).filter(Boolean) : []);
        } catch (e) {
            return new Set();
        }
    }

    markTeacherDeleted(teacherOrId) {
        try {
            const set = this.getDeletedTeacherIds();
            if (teacherOrId && typeof teacherOrId === 'object') {
                if (teacherOrId.id) set.add(String(teacherOrId.id).trim());
                if (teacherOrId.cfUserId) {
                    const cleanCf = String(teacherOrId.cfUserId).replace(/^cf_/, '').trim();
                    if (cleanCf) {
                        set.add(cleanCf);
                        set.add(`cf_${cleanCf}`);
                    }
                }
            } else {
                const sid = String(teacherOrId || '').trim();
                if (sid && sid !== 't_hussein') {
                    set.add(sid);
                    if (sid.startsWith('cf_')) set.add(sid.slice(3));
                }
            }
            set.delete('t_hussein');
            localStorage.setItem(this.STORAGE_KEY_DELETED_TEACHERS, JSON.stringify(Array.from(set)));
        } catch (e) {}
    }

    isPurgedDemoOrDeletedTeacher(teacher) {
        if (!teacher || typeof teacher !== 'object') return false;
        const id = String(teacher.id || '').trim();
        if (id === 't_hussein') return false;
        if (DEMO_TEACHER_IDS.has(id)) return true;
        const deleted = this.getDeletedTeacherIds();
        if (id && deleted.has(id)) return true;
        if (teacher.cfUserId) {
            const cfClean = String(teacher.cfUserId).replace(/^cf_/, '').trim();
            if (deleted.has(cfClean) || deleted.has(`cf_${cfClean}`)) return true;
        }
        return false;
    }

    safeSetItem(key, value) {
        const strVal = typeof value === 'string' ? value : String(value);
        if (typeof window !== 'undefined' && typeof window.safeLocalStorageSet === 'function') {
            return window.safeLocalStorageSet(key, strVal);
        }
        try {
            localStorage.setItem(key, strVal);
            return true;
        } catch (err) {
            try {
                localStorage.removeItem('cf_db_cache_v1');
                localStorage.removeItem('tp_offline_cf_lessons_v1');
                localStorage.setItem(key, strVal);
                return true;
            } catch (err2) {
                return false;
            }
        }
    }

    // ===== Cloudflare Worker (D1) sync بۆ فلاش کارت و پسیارێن هەلبژارتن =====
    cloudBase() {
        return (typeof window !== 'undefined' && window.API_BASE_URL)
            ? window.API_BASE_URL
            : 'https://parwarda-api.hussein-zebary-chemistry96.workers.dev';
    }

    cloudToken() {
        try { return localStorage.getItem('parwarda_token') || localStorage.getItem('token') || ''; } catch (e) { return ''; }
    }

    cloudQueueRead() {
        try { return JSON.parse(localStorage.getItem('app_cloud_push_queue') || '[]') || []; } catch (e) { return []; }
    }

    cloudQueueWrite(list) {
        try { localStorage.setItem('app_cloud_push_queue', JSON.stringify(list.slice(-300))); } catch (e) {}
    }

    cloudQueueAdd(kind, item) {
        const q = this.cloudQueueRead().filter(x => !(x.kind === kind && x.item && x.item.id === item.id));
        q.push({ kind, item });
        this.cloudQueueWrite(q);
    }

    cloudTombstones() {
        try { return new Set(JSON.parse(localStorage.getItem('app_cloud_tombstones') || '[]')); } catch (e) { return new Set(); }
    }

    cloudAddTombstone(id) {
        const t = this.cloudTombstones();
        t.add(String(id));
        try { localStorage.setItem('app_cloud_tombstones', JSON.stringify(Array.from(t).slice(-500))); } catch (e) {}
    }

    async cloudPush(kind, item) {
        const token = this.cloudToken();
        if (!token) { this.cloudQueueAdd(kind, item); return false; }
        const normLang = this.normalizeLangCode(item.lang || item.dialect || this.getActiveLanguage(), 'ku_ba');
        const dialects = { ku_ba: 'بادینی', ku_so: 'سۆرانی', ar: 'عەرەبی', en: 'English', syr: 'سریانی' };
        const normBr = this.normalizeBranchValue(item.branch);
        const itemGradeStr = String(item.grade || '12');
        let pushChapter = String(item.chapter || '').trim();
        if (['10', '11', '12'].includes(itemGradeStr) && normBr && pushChapter.indexOf('[[branch:') === -1) {
            pushChapter = `${pushChapter}${pushChapter ? ' ' : ''}[[branch:${normBr}]]`;
        }
        const base = {
            grade: itemGradeStr,
            branch: ['10', '11', '12'].includes(itemGradeStr) ? normBr : '',
            subject: item.subject || 'کیمیا',
            dialect: dialects[normLang] || 'بادینی',
            title: String(item.title || item.question || item.front || kind).slice(0, 250),
            contentData: JSON.stringify(Object.assign({ __kind: kind }, item, { branch: ['10', '11', '12'].includes(itemGradeStr) ? normBr : '', lang: normLang, status: (item.status === 'rejected') ? 'rejected' : (this.canAutoApprove() ? 'approved' : item.status) })),
            chapter: pushChapter,
            lang: normLang,
            teacher_id: item.teacherId || '',
            user_id: item.teacherId || ''
        };
        const send = (type) => fetch(this.cloudBase() + '/api/add-item', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
            body: JSON.stringify(Object.assign({ type }, base))
        });
        try {
            let r = await send(kind);
            if (r.ok) return true;
            if (r.status === 401 || r.status === 403) { this.cloudQueueAdd(kind, item); return false; }
            r = await send('video');
            if (r.ok) return true;
            this.cloudQueueAdd(kind, item);
            return false;
        } catch (e) {
            this.cloudQueueAdd(kind, item);
            return false;
        }
    }

    async cloudUpdate(kind, item) {
        const token = this.cloudToken();
        if (!token || !item || !item.id) return false;
        const rows = this._cloudRowIds || {};
        const rowId = rows[String(item.id)];
        if (rowId === undefined || rowId === null || rowId === '') {
            if (kind === 'quiz' || kind === 'flashcard') {
                return this.cloudPush(kind, item);
            }
            return false;
        }
        const normLang = this.normalizeLangCode(item.lang || item.dialect || this.getActiveLanguage(), 'ku_ba');
        const dialects = { ku_ba: 'بادینی', ku_so: 'سۆرانی', ar: 'عەرەبی', en: 'English', syr: 'سریانی' };
        let contentData = '';
        if (kind === 'video') {
            contentData = item.youtubeUrl || '';
        } else if (kind === 'malzama' || kind === 'exam_question' || kind === 'ai_explanation') {
            contentData = (item.fileType === 'html' && item.htmlContent) ? item.htmlContent : (item.fileUrl || '');
        } else {
            contentData = JSON.stringify(Object.assign({ __kind: kind }, item, { lang: normLang }));
        }
        const normBr = this.normalizeBranchValue(item.branch);
        const updGradeStr = String(item.grade || '12');
        let updChapter = String(item.chapter || '').trim();
        if (['10', '11', '12'].includes(updGradeStr) && normBr && updChapter.indexOf('[[branch:') === -1) {
            updChapter = `${updChapter}${updChapter ? ' ' : ''}[[branch:${normBr}]]`;
        }
        try {
            const r = await fetch(this.cloudBase() + '/api/items', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
                body: JSON.stringify({
                    id: rowId,
                    type: kind,
                    grade: updGradeStr,
                    branch: ['10', '11', '12'].includes(updGradeStr) ? normBr : '',
                    chapter: updChapter,
                    subject: item.subject || 'کیمیا',
                    dialect: dialects[normLang] || 'بادینی',
                    lang: normLang,
                    title: String(item.title || item.question || item.front || kind).slice(0, 250),
                    contentData: contentData
                })
            });
            return r.ok;
        } catch (e) {
            return false;
        }
    }

    async cloudFlushQueue() {
        if (!this.cloudToken()) return;
        const q = this.cloudQueueRead();
        if (!q.length) return;
        this.cloudQueueWrite([]);
        for (const entry of q) {
            await this.cloudPush(entry.kind, entry.item);
        }
    }

    cloudDelete(id, kind) {
        this.cloudAddTombstone(id);
        const token = this.cloudToken();
        if (!token) return;
        try {
            const rows = this._cloudRowIds || {};
            const rowId = rows[String(id)];
            if (rowId === undefined) return;
            const cfUser = JSON.parse(localStorage.getItem('parwarda_cf_user') || localStorage.getItem('parwarda_user') || '{}') || {};
            fetch(this.cloudBase() + '/api/items', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
                body: JSON.stringify({ id: rowId, type: kind, user_id: cfUser.id })
            }).catch(() => {});
        } catch (e) {}
    }

    async cloudPull() {
        const base = this.cloudBase();
        const tomb = this.cloudTombstones();
        const out = {
            flashcard: new Map(),
            quiz: new Map(),
            univ_dept_stages: null,
            univ_stage_subject: new Map(),
            univ_hidden_starter: new Map()
        };
        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
            return out;
        }
        this._cloudRowIds = this._cloudRowIds || {};
        const seenRows = new Set();
        const types = ['flashcard', 'quiz', 'video', 'malzama', 'exam_question', 'ai_explanation', 'univ_dept_stages', 'univ_stage_subject', 'univ_hidden_starter'];
        await Promise.all(types.map(async (t) => {
            let timer = null;
            try {
                const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
                if (ctrl) timer = setTimeout(() => { try { ctrl.abort(); } catch (e) {} }, 6000);
                const r = await fetch(`${base}/api/items?type=${t}`, {
                    cache: 'no-store',
                    headers: { 'Accept': 'application/json' },
                    signal: ctrl ? ctrl.signal : undefined
                });
                if (timer) clearTimeout(timer);
                if (!r.ok) return;
                const txt = await r.text();
                if (!txt || txt.trim().charAt(0) === '<') return;
                const j = JSON.parse(txt);
                const arr = Array.isArray(j) ? j : (j.items || j.data || j.results || j.lessons || j.files || j.objects || []);
                if (!Array.isArray(arr)) return;
                arr.forEach(row => {
                    if (!row || typeof row !== 'object') return;
                    const sig = JSON.stringify([row.id, row.title, row.created_at || row.createdAt || '']);
                    if (seenRows.has(sig)) return;
                    seenRows.add(sig);
                    const cands = [row.cards_code, row.quiz_code, row.content, row.contentData, row.content_data, row.data, row.file_url, row.url, row.description, row.meta];
                    for (const c of cands) {
                        let obj = null;
                        if (typeof c === 'string' && c.trim().charAt(0) === '{' && c.indexOf('"__kind"') > -1) {
                            try { obj = JSON.parse(c); } catch (e) { obj = null; }
                        } else if (c && typeof c === 'object' && c.__kind) {
                            obj = c;
                        }
                        if (!obj || !obj.__kind) continue;
                        const kind = obj.__kind;
                        const rowNum = Number(row.id) || 0;
                        if ((kind === 'flashcard' || kind === 'quiz') && obj.id) {
                            delete obj.__kind;
                            if (tomb.has(String(obj.id))) return;
                            const prev = out[kind].get(obj.id);
                            if (!prev || rowNum >= prev.__row) {
                                out[kind].set(obj.id, Object.assign({}, obj, { __row: rowNum }));
                            }
                            this._cloudRowIds[String(obj.id)] = row.id;
                            return;
                        }
                        if (kind === 'univ_dept_stages' && obj.map && typeof obj.map === 'object') {
                            if (!out.univ_dept_stages || Number(obj.updatedAt || 0) >= Number(out.univ_dept_stages.updatedAt || 0)) {
                                out.univ_dept_stages = { map: obj.map, updatedAt: Number(obj.updatedAt || rowNum || 0) };
                            }
                            return;
                        }
                        if (kind === 'univ_stage_subject' && obj.id) {
                            delete obj.__kind;
                            if (tomb.has(String(obj.id))) return;
                            const prev = out.univ_stage_subject.get(obj.id);
                            if (!prev || rowNum >= prev.__row) {
                                out.univ_stage_subject.set(obj.id, Object.assign({}, obj, { __row: rowNum }));
                            }
                            this._cloudRowIds[String(obj.id)] = row.id;
                            return;
                        }
                        if (kind === 'univ_hidden_starter' && obj.id) {
                            delete obj.__kind;
                            if (tomb.has(String(obj.id))) return;
                            out.univ_hidden_starter.set(obj.id, Object.assign({}, obj, { __row: rowNum }));
                            this._cloudRowIds[String(obj.id)] = row.id;
                            return;
                        }
                    }
                });
            } catch (e) {
                if (timer) clearTimeout(timer);
            }
        }));
        return out;
    }

    async syncServerData() {
        if (!this._pollHooked) {
            this._pollHooked = true;
            const again = () => { try { this.syncServerData(); } catch (e) {} };
            setInterval(again, 60000);
            window.addEventListener('online', again);
            window.addEventListener('focus', again);
            document.addEventListener('visibilitychange', () => { if (!document.hidden) again(); });
        }
        if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
        if (this._syncing) return;
        this._syncing = true;
        try {
            await this.cloudFlushQueue();
            const pulled = await this.cloudPull();
            let changed = false;
            const mergeInto = (key, map) => {
                if (!map || map.size === 0) return;
                let local = [];
                try { local = JSON.parse(localStorage.getItem(key) || '[]') || []; } catch (e) { local = []; }
                const haveMap = new Map(local.map(x => [x.id, x]));
                map.forEach((item) => {
                    if (item.status !== 'rejected') item.status = 'approved';
                    const ex = haveMap.get(item.id);
                    if (ex) {
                        if (ex.status !== 'approved' && ex.status !== 'rejected' && item.status === 'approved') {
                            ex.status = 'approved';
                            changed = true;
                        }
                        return;
                    }
                    delete item.__row;
                    local.push(item);
                    haveMap.set(item.id, item);
                    changed = true;
                });
                localStorage.setItem(key, JSON.stringify(local));
            };
            mergeInto(this.STORAGE_KEY_FLASHCARDS, pulled.flashcard);
            mergeInto(this.STORAGE_KEY_QUIZZES, pulled.quiz);

            if (pulled.univ_dept_stages && pulled.univ_dept_stages.map) {
                try {
                    const localObj = JSON.parse(localStorage.getItem(this.STORAGE_KEY_UNIV_STAGES) || '{}') || {};
                    const merged = Object.assign({}, localObj, pulled.univ_dept_stages.map);
                    if (JSON.stringify(merged) !== JSON.stringify(localObj)) {
                        localStorage.setItem(this.STORAGE_KEY_UNIV_STAGES, JSON.stringify(merged));
                        this.applyStoredStageCountsToDepartments();
                        changed = true;
                    }
                } catch (e) {}
            }
            if (pulled.univ_stage_subject && pulled.univ_stage_subject.size > 0) {
                mergeInto(this.STORAGE_KEY_STAGE_SUBJECTS, pulled.univ_stage_subject);
            }
            if (pulled.univ_hidden_starter && pulled.univ_hidden_starter.size > 0) {
                mergeInto(this.STORAGE_KEY_HIDDEN_STARTERS, pulled.univ_hidden_starter);
            }

            if (changed) {
                try { window.dispatchEvent(new CustomEvent('educational-content-changed', { detail: { type: 'sync' } })); } catch (e) {}
            }
            if (!this._flushHooked) {
                this._flushHooked = true;
                window.addEventListener('cloudflareLessonsUpdated', () => { this.cloudFlushQueue(); });
            }
        } catch (e) {} finally { this._syncing = false; }
    }

    initLocalData() {
        // Purge legacy hardcoded demo/design teachers and placeholder videos from localStorage
        try {
            const rawTeachers = localStorage.getItem(this.STORAGE_KEY_TEACHERS);
            if (rawTeachers !== null) {
                let parsedTeachers = [];
                try { parsedTeachers = JSON.parse(rawTeachers); } catch (e) { parsedTeachers = []; }
                if (Array.isArray(parsedTeachers)) {
                    const cleanedTeachers = parsedTeachers.filter(t => !this.isPurgedDemoOrDeletedTeacher(t));
                    if (!cleanedTeachers.some(t => t && t.id === 't_hussein')) {
                        cleanedTeachers.unshift(DEFAULT_TEACHERS[0]);
                    }
                    if (cleanedTeachers.length !== parsedTeachers.length) {
                        this.safeSetItem(this.STORAGE_KEY_TEACHERS, JSON.stringify(cleanedTeachers));
                    }
                }
            } else {
                this.safeSetItem(this.STORAGE_KEY_TEACHERS, JSON.stringify(DEFAULT_TEACHERS));
            }
        } catch (e) {}

        try {
            const rawVideos = localStorage.getItem(this.STORAGE_KEY_VIDEOS);
            if (rawVideos !== null) {
                let parsedVideos = [];
                try { parsedVideos = JSON.parse(rawVideos); } catch (e) { parsedVideos = []; }
                if (Array.isArray(parsedVideos)) {
                    const cleanedVideos = parsedVideos.filter(v => v && !DEMO_VIDEO_IDS.has(String(v.id || '')) && !DEMO_TEACHER_IDS.has(String(v.teacherId || '')));
                    if (cleanedVideos.length !== parsedVideos.length) {
                        this.safeSetItem(this.STORAGE_KEY_VIDEOS, JSON.stringify(cleanedVideos));
                    }
                }
            } else {
                this.safeSetItem(this.STORAGE_KEY_VIDEOS, JSON.stringify([]));
            }
        } catch (e) {}

        const ensureArrayKey = (key, defaultArray) => {
            try {
                const stored = localStorage.getItem(key);
                if (stored === null) {
                    localStorage.setItem(key, JSON.stringify(defaultArray));
                }
            } catch (e) {}
        };

        ensureArrayKey(this.STORAGE_KEY_QUIZZES, DEFAULT_QUIZZES);
        ensureArrayKey(this.STORAGE_KEY_MALZAMAS, DEFAULT_MALZAMAS);
        ensureArrayKey(this.STORAGE_KEY_FLASHCARDS, DEFAULT_FLASHCARDS);
    }

    async initCloudflareSync() {
        const cfDb = (typeof window !== 'undefined' && window.CloudflareDB) ? window.CloudflareDB : null;
        if (!cfDb) return;
        try {
            // Sync Teachers from Cloudflare D1 (filtering out purged demo/deleted accounts)
            cfDb.collection('teachers').onSnapshot(snap => {
                if (snap && !snap.empty) {
                    const rawDocs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
                    const demoDocs = rawDocs.filter(t => DEMO_TEACHER_IDS.has(String(t.id || '')));
                    if (demoDocs.length > 0 && this.cloudToken()) {
                        try {
                            const cfUser = JSON.parse(localStorage.getItem('parwarda_cf_user') || localStorage.getItem('parwarda_user') || '{}') || {};
                            if (cfUser && cfUser.role === 'admin') {
                                demoDocs.forEach(d => {
                                    cfDb.collection('teachers').doc(String(d.id)).delete().catch(() => {});
                                });
                            }
                        } catch (e) {}
                    }
                    const cfTeachers = rawDocs.filter(t => !this.isPurgedDemoOrDeletedTeacher(t));
                    this.mergeLocalWithRemote(this.STORAGE_KEY_TEACHERS, cfTeachers);
                    window.dispatchEvent(new CustomEvent('teachersUpdated', { detail: { teachers: cfTeachers } }));
                }
            }, err => console.log('Cloudflare teachers sync note:', err && err.message ? err.message : err));

            // Sync Content from Cloudflare D1
            cfDb.collection('educational_content').onSnapshot(snap => {
                if (snap && !snap.empty) {
                    const items = snap.docs.map(d => ({ id: d.id, ...d.data() }));
                    const videos = items.filter(i => i.type === 'video');
                    const quizzes = items.filter(i => i.type === 'quiz');
                    const malzamas = items.filter(i => i.type === 'malzama');
                    const flashcards = items.filter(i => i.type === 'flashcard');
                    if (videos.length) this.mergeLocalWithRemote(this.STORAGE_KEY_VIDEOS, videos);
                    if (quizzes.length) this.mergeLocalWithRemote(this.STORAGE_KEY_QUIZZES, quizzes);
                    if (malzamas.length) this.mergeLocalWithRemote(this.STORAGE_KEY_MALZAMAS, malzamas);
                    if (flashcards.length) this.mergeLocalWithRemote(this.STORAGE_KEY_FLASHCARDS, flashcards);
                    try { window.dispatchEvent(new CustomEvent('educational-content-changed', { detail: { type: 'cloudflare_sync' } })); } catch (e) {}
                }
            }, err => console.log('Cloudflare content sync note:', err && err.message ? err.message : err));

            // Sync School Custom & Hidden Subjects (Admin changes) from Cloudflare D1
            cfDb.collection('siteConfig').doc('schoolSubjectsConfig').onSnapshot(snap => {
                if (snap && snap.exists) {
                    const cfg = snap.data() || {};
                    let changed = false;
                    if (Array.isArray(cfg.customSubjects)) {
                        const prevStr = localStorage.getItem(this.STORAGE_KEY_SCHOOL_SUBJECTS) || '[]';
                        const nextStr = JSON.stringify(cfg.customSubjects);
                        if (prevStr !== nextStr) {
                            localStorage.setItem(this.STORAGE_KEY_SCHOOL_SUBJECTS, nextStr);
                            changed = true;
                        }
                    }
                    if (Array.isArray(cfg.hiddenSubjects)) {
                        const prevStr = localStorage.getItem(this.STORAGE_KEY_HIDDEN_SCHOOL_SUBJECTS) || '[]';
                        const nextStr = JSON.stringify(cfg.hiddenSubjects);
                        if (prevStr !== nextStr) {
                            localStorage.setItem(this.STORAGE_KEY_HIDDEN_SCHOOL_SUBJECTS, nextStr);
                            changed = true;
                        }
                    }
                    if (changed) {
                        try { window.dispatchEvent(new CustomEvent('educational-content-changed', { detail: { type: 'school-subjects-sync' } })); } catch (e) {}
                    }
                }
            }, err => console.log('Cloudflare school subjects sync note:', err && err.message ? err.message : err));

            // Sync Global Curriculum / Book Sequence Orders from Cloudflare D1 (public read for all students)
            cfDb.collection('subject_orders').onSnapshot(snap => {
                if (snap && Array.isArray(snap.docs)) {
                    try {
                        const localOrders = this.getAllCurriculumOrders();
                        let changed = false;
                        snap.docs.forEach(d => {
                            const data = d.data();
                            const key = String((data && data.scopeKey) || d.id || '').trim();
                            if (!key || !data || !Array.isArray(data.orderedIds)) return;
                            const prev = localOrders[key];
                            const remTs = Number(data.updatedAt) || 0;
                            const locTs = prev ? (Number(prev.updatedAt) || 0) : -1;
                            if (!prev || remTs >= locTs) {
                                const prevSig = prev && Array.isArray(prev.orderedIds) ? prev.orderedIds.join(',') : '';
                                const nextIds = Array.from(new Set(data.orderedIds.map(String).filter(Boolean)));
                                if (prevSig !== nextIds.join(',') || remTs > locTs) {
                                    localOrders[key] = {
                                        scopeKey: key,
                                        orderedIds: nextIds,
                                        updatedAt: remTs || Date.now(),
                                        updatedBy: data.updatedBy || ''
                                    };
                                    changed = true;
                                }
                            }
                        });
                        if (changed) {
                            this.safeSetItem(this.STORAGE_KEY_SUBJECT_ORDERS, JSON.stringify(localOrders));
                            try {
                                window.dispatchEvent(new CustomEvent('educational-content-changed', {
                                    detail: { type: 'subject-orders-sync' }
                                }));
                            } catch (e) {}
                        }
                    } catch (e) {}
                }
            }, err => console.log('Cloudflare subject_orders sync note:', err && err.message ? err.message : err));
        } catch (e) {
            console.log('Cloudflare sync init note:', e && e.message ? e.message : e);
        }
    }

    mergeLocalWithRemote(storageKey, remoteItems) {
        try {
            const local = JSON.parse(localStorage.getItem(storageKey) || '[]');
            const map = new Map();
            const isValid = (item) => {
                if (!item || typeof item !== 'object') return false;
                if (storageKey === this.STORAGE_KEY_TEACHERS && this.isPurgedDemoOrDeletedTeacher(item)) return false;
                if (storageKey === this.STORAGE_KEY_VIDEOS && (DEMO_VIDEO_IDS.has(String(item.id || '')) || DEMO_TEACHER_IDS.has(String(item.teacherId || '')))) return false;
                return true;
            };
            (Array.isArray(local) ? local : []).forEach(i => { if (isValid(i)) map.set(i.id, i); });
            (Array.isArray(remoteItems) ? remoteItems : []).forEach(i => { if (isValid(i)) map.set(i.id, i); });
            localStorage.setItem(storageKey, JSON.stringify(Array.from(map.values())));
        } catch (e) {}
    }

    // ==========================================
    // LANGUAGE SETTINGS & DISPATCH (5 LANGUAGES)
    // ==========================================
    normalizeLangCode(raw, fallback = 'ku_ba') {
        if (typeof window !== 'undefined' && typeof window.normalizeLangCode === 'function') {
            return window.normalizeLangCode(raw, fallback);
        }
        const val = String(raw || '').trim();
        if (!val) return fallback;
        const low = val.toLowerCase();
        if (low === 'all' || val.includes('هەموو زمان') || val.includes('هەمی زمان') || val.includes('جميع اللغات') || low === 'all languages' || val.includes('ܟܠܗܘܢ ܠܫܢ̈ܐ')) return 'all';
        if (low === 'ku_ba' || low === 'ku-ba' || low === 'badini' || val.includes('بادینی')) return 'ku_ba';
        if (low === 'ku_so' || low === 'ku-so' || low === 'sorani' || low === 'ckb' || val.includes('سۆرانی') || val.includes('سورانی')) return 'ku_so';
        if (low === 'ar' || low.startsWith('ar-') || low === 'arabic' || val.includes('عەرەب') || val.includes('عرب')) return 'ar';
        if (low === 'en' || low.startsWith('en-') || low === 'english' || val === 'ئینگلیزی') return 'en';
        if (low === 'syr' || low.startsWith('syr-') || low === 'syc' || low === 'syriac' || val.includes('ܣܘܪܝܝܐ') || val.includes('سریان') || val.includes('سريان')) return 'syr';
        if (['ku_ba', 'ku_so', 'ar', 'en', 'syr', 'all'].includes(low)) return low;
        return fallback;
    }

    matchesLangFilter(rawLang, filterLang) {
        if (!filterLang) return true;
        const targetLang = this.normalizeLangCode(filterLang, 'ku_ba');
        if (targetLang === 'all') return true;
        const itemLang = this.normalizeLangCode(rawLang, 'ku_ba');
        return itemLang === 'all' || itemLang === targetLang;
    }

    getActiveLanguage() {
        const c = this.normalizeLangCode(localStorage.getItem('userLanguage') || 'ku_ba', 'ku_ba');
        return ['ku_ba', 'ku_so', 'ar', 'en', 'syr'].includes(c) ? c : 'ku_ba';
    }

    setActiveLanguage(lang, options = {}) {
        const normed = this.normalizeLangCode(lang, 'ku_ba');
        const validLang = ['ku_ba', 'ku_so', 'ar', 'en', 'syr'].includes(normed) ? normed : 'ku_ba';
        localStorage.setItem('userLanguage', validLang);
        localStorage.setItem('app_active_language', validLang);
        if (typeof window !== 'undefined' && typeof window.applyGlobalTranslations === 'function') {
            window.applyGlobalTranslations(validLang);
        }
        if (!(options && options.silent)) {
            window.dispatchEvent(new CustomEvent('languageChanged', {
                detail: { lang: validLang, language: validLang, silent: false }
            }));
        }
        return validLang;
    }

    getLanguageLabel(langCode) {
        const code = this.normalizeLangCode(langCode, 'ku_ba');
        if (typeof window !== 'undefined' && typeof window.getLanguageLabelText === 'function') {
            return window.getLanguageLabelText(code);
        }
        switch (code) {
            case 'all': return '🌐 هەمی زمان';
            case 'ku_ba': return 'باهدینی';
            case 'ku_so': return 'سۆرانی';
            case 'ar': return 'عەرەبی';
            case 'en': return 'English';
            case 'syr': return 'ܣܘܪܝܝܐ (سریانی)';
            default: return 'باهدینی';
        }
    }

    getLocalizedGradeName(gradeIdOrObj, lang = null, shortForm = false) {
        const activeLang = this.normalizeLangCode(lang || this.getActiveLanguage(), 'ku_ba');
        let g = (gradeIdOrObj && typeof gradeIdOrObj === 'object') ? gradeIdOrObj : null;
        if (!g) {
            const gid = String(gradeIdOrObj || '').trim().toLowerCase();
            g = GRADES_CONFIG.find(x => String(x.id).toLowerCase() === gid) || null;
        }
        if (!g) return String(gradeIdOrObj || '');
        if (shortForm) {
            if (activeLang === 'ku_so') return g.shortKuSo || g.shortName || g.nameKuSo || g.name;
            if (activeLang === 'ar') return g.shortAr || g.nameAr || g.shortName;
            if (activeLang === 'en') return g.shortEn || g.nameEn || g.shortName;
            if (activeLang === 'syr') return g.shortSyr || g.nameSyr || g.shortName;
            return g.shortName || g.name;
        }
        if (activeLang === 'ku_so') return g.nameKuSo || g.name;
        if (activeLang === 'ar') return g.nameAr || g.name;
        if (activeLang === 'en') return g.nameEn || g.name;
        if (activeLang === 'syr') return g.nameSyr || g.name;
        return g.name;
    }

    getLocalizedSubjectName(subjOrId, lang = null) {
        const activeLang = this.normalizeLangCode(lang || this.getActiveLanguage(), 'ku_ba');
        let s = (subjOrId && typeof subjOrId === 'object') ? subjOrId : null;
        if (!s && subjOrId) {
            s = this.getSubjectById(subjOrId) || CURRICULUM_SUBJECTS.find(x => x.name === subjOrId || x.id === subjOrId);
        }
        if (!s) return String(subjOrId || '');
        if (activeLang === 'ku_so') return s.nameKuSo || s.name || s.nameEn || '';
        if (activeLang === 'ar') return s.nameAr || s.name || s.nameEn || '';
        if (activeLang === 'en') return s.nameEn || s.name || '';
        if (activeLang === 'syr') return s.nameSyr || s.name || s.nameEn || '';
        return s.name || s.nameEn || '';
    }

    // ==========================================
    // UNIVERSITIES, DEPARTMENTS, STAGE COUNTS & STAGE SUBJECTS
    // ==========================================
    getUniversities(filterType = 'all') {
        const list = UNIVERSITY_INSTITUTIONS || [];
        if (!filterType || filterType === 'all') return list;
        if (filterType === 'university' || filterType === 'general') return list.filter(u => !u.isPolytechnic);
        if (filterType === 'polytechnic' || filterType === 'institute') return list.filter(u => Boolean(u.isPolytechnic));
        return list;
    }

    getUniversityById(uniId) {
        if (!uniId) return null;
        return (UNIVERSITY_INSTITUTIONS || []).find(u => u.id === String(uniId)) || null;
    }

    getDepartmentsByUniversity(uniId, filterCategory = 'all') {
        const base = this.getUniversityDepartments(filterCategory);
        if (!uniId || uniId === 'all') return base;
        return base.filter(d => String(d.universityId || '') === String(uniId));
    }

    getUniversityDepartments(filterCategory = null) {
        if (!filterCategory || filterCategory === 'all') return UNIVERSITY_DEPARTMENTS;
        if (filterCategory === 'university') return UNIVERSITY_DEPARTMENTS.filter(d => d.category !== 'polytechnic' && !d.isPolytechnic);
        if (filterCategory === 'institute' || filterCategory === 'polytechnic') return UNIVERSITY_DEPARTMENTS.filter(d => d.category === 'polytechnic' || Boolean(d.isPolytechnic) || Boolean(d.isInstitute));
        return UNIVERSITY_DEPARTMENTS.filter(d => d.category === filterCategory);
    }

    getDepartmentById(id) {
        return this.getUniversityDepartmentById(id);
    }

    getDepartmentStageOverrides() {
        try {
            const parsed = JSON.parse(localStorage.getItem(this.STORAGE_KEY_UNIV_STAGES) || '{}');
            return (parsed && typeof parsed === 'object') ? parsed : {};
        } catch (e) { return {}; }
    }

    applyStoredStageCountsToDepartments() {
        try {
            const map = this.getDepartmentStageOverrides();
            UNIVERSITY_DEPARTMENTS.forEach(d => {
                if (map[d.id] !== undefined) {
                    const n = Math.max(1, Math.min(6, Number(map[d.id]) || 4));
                    d.durationYears = n;
                }
            });
        } catch (e) {}
    }

    getDepartmentStageCount(deptId) {
        const dept = this.getUniversityDepartmentById(deptId);
        const targetId = dept ? dept.id : String(deptId || '');
        const overrides = this.getDepartmentStageOverrides();
        if (targetId && overrides[targetId] !== undefined) {
            return Math.max(1, Math.min(6, Number(overrides[targetId]) || 4));
        }
        if (dept && dept.durationYears) {
            return Math.max(1, Math.min(6, Number(dept.durationYears) || 4));
        }
        return 4;
    }

    setDepartmentStageCount(deptId, count) {
        if (!this.isCurrentUserSuperAdmin()) return null;
        const dept = this.getUniversityDepartmentById(deptId);
        const targetId = dept ? dept.id : String(deptId || '').trim();
        if (!targetId) return null;
        const clamped = Math.max(1, Math.min(6, Number(count) || 4));
        const map = this.getDepartmentStageOverrides();
        map[targetId] = clamped;
        try {
            localStorage.setItem(this.STORAGE_KEY_UNIV_STAGES, JSON.stringify(map));
        } catch (e) {}
        if (dept) dept.durationYears = clamped;
        this.cloudPush('univ_dept_stages', {
            id: 'univ_dept_stages_map',
            grade: 'univ',
            subject: 'system',
            title: 'University Stage Counts',
            map,
            updatedAt: Date.now()
        });
        try {
            window.dispatchEvent(new CustomEvent('educational-content-changed', {
                detail: { type: 'univ-stages', deptId: targetId, stageCount: clamped }
            }));
        } catch (e) {}
        return clamped;
    }

    getCustomStageSubjectsRaw() {
        try {
            const arr = JSON.parse(localStorage.getItem(this.STORAGE_KEY_STAGE_SUBJECTS) || '[]');
            return Array.isArray(arr) ? arr : [];
        } catch (e) { return []; }
    }

    getHiddenStageStartersRaw() {
        try {
            const arr = JSON.parse(localStorage.getItem(this.STORAGE_KEY_HIDDEN_STARTERS) || '[]');
            return Array.isArray(arr) ? arr : [];
        } catch (e) { return []; }
    }

    canCurrentUserManageDeptSubjects(deptId, stage = null) {
        if (this.isCurrentUserSuperAdmin()) return true;
        const targetDept = this.getUniversityDepartmentById(deptId);
        const resolvedId = targetDept ? targetDept.id : String(deptId || '');
        if (!resolvedId) return false;
        let activeTeacher = null;
        try {
            const cfUser = (typeof window !== 'undefined' && window.CloudflareLessons && typeof window.CloudflareLessons.getCurrentUser === 'function')
                ? window.CloudflareLessons.getCurrentUser()
                : null;
            if (cfUser && cfUser.role === 'teacher') {
                activeTeacher = this.getAllTeachers().find(t =>
                    (cfUser.id && (String(t.cfUserId || '') === String(cfUser.id) || String(t.id || '') === String(cfUser.id))) ||
                    (cfUser.username && t.username && String(t.username).toLowerCase() === String(cfUser.username).toLowerCase())
                ) || this.getCurrentTeacher();
            } else {
                activeTeacher = this.getCurrentTeacher();
            }
        } catch (e) {
            activeTeacher = this.getCurrentTeacher();
        }
        if (!activeTeacher || activeTeacher.status !== 'approved') return false;
        if (activeTeacher.canAddDeptSubjects === false) return false;
        const depts = Array.isArray(activeTeacher.departments) ? activeTeacher.departments.map(String) : [];
        if (!depts.includes(resolvedId) && !depts.includes(String(deptId)) && !depts.includes('all')) return false;
        if (stage && stage !== 'all') {
            const stages = Array.isArray(activeTeacher.stages) ? activeTeacher.stages.map(String) : [];
            if (stages.length > 0 && !stages.includes('all') && !stages.includes(String(stage))) {
                return false;
            }
        }
        return true;
    }

    addStageSubject({ deptId, stage = '', name, icon = 'fa-book-open', color = '#4361ee' }) {
        const cleanName = String(name || '').trim();
        const dept = this.getUniversityDepartmentById(deptId);
        const resolvedDeptId = dept ? dept.id : String(deptId || '').trim();
        const resolvedStage = (stage && stage !== 'all') ? String(stage).trim() : '';
        if (!cleanName || !resolvedDeptId) return null;
        if (!this.canCurrentUserManageDeptSubjects(resolvedDeptId, resolvedStage || null)) return null;

        const cur = this.getCustomStageSubjectsRaw();
        const existing = cur.find(x =>
            String(x.deptId) === resolvedDeptId &&
            String(x.stage || '') === resolvedStage &&
            String(x.name || '').toLowerCase() === cleanName.toLowerCase()
        );
        if (existing) return existing;

        const cfUser = (typeof window !== 'undefined' && window.CloudflareLessons && typeof window.CloudflareLessons.getCurrentUser === 'function')
            ? window.CloudflareLessons.getCurrentUser()
            : null;
        const curTeacher = this.getCurrentTeacher();
        const creatorId = (cfUser && cfUser.id) ? String(cfUser.id) : ((curTeacher && curTeacher.id) ? String(curTeacher.id) : 'admin');

        const newItem = {
            id: 'usub_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
            deptId: resolvedDeptId,
            stage: resolvedStage,
            name: cleanName,
            nameEn: cleanName,
            icon: icon || 'fa-book-open',
            color: color || (dept && dept.color) || '#4361ee',
            gradient: `linear-gradient(135deg, ${color || (dept && dept.color) || '#4361ee'}, #00b4d8)`,
            grade: 'univ',
            subject: cleanName,
            teacherId: creatorId,
            createdBy: creatorId,
            createdAt: Date.now()
        };

        cur.push(newItem);
        try { localStorage.setItem(this.STORAGE_KEY_STAGE_SUBJECTS, JSON.stringify(cur)); } catch (e) {}
        this.cloudPush('univ_stage_subject', newItem);
        try {
            window.dispatchEvent(new CustomEvent('educational-content-changed', {
                detail: { type: 'stage-subject-added', item: newItem }
            }));
        } catch (e) {}
        return newItem;
    }

    removeStageSubject(deptId, stage, subjectIdOrName) {
        const dept = this.getUniversityDepartmentById(deptId);
        const resolvedDeptId = dept ? dept.id : String(deptId || '').trim();
        const resolvedStage = (stage && stage !== 'all') ? String(stage).trim() : '';
        if (!this.canCurrentUserManageDeptSubjects(resolvedDeptId, resolvedStage || null)) return false;

        const cur = this.getCustomStageSubjectsRaw();
        const target = cur.find(x =>
            String(x.deptId) === resolvedDeptId &&
            (x.id === subjectIdOrName || String(x.name || '') === String(subjectIdOrName)) &&
            (!resolvedStage || !x.stage || String(x.stage) === resolvedStage)
        );
        if (target) {
            const next = cur.filter(x => x.id !== target.id);
            try { localStorage.setItem(this.STORAGE_KEY_STAGE_SUBJECTS, JSON.stringify(next)); } catch (e) {}
            this.cloudDelete(target.id, 'univ_stage_subject');
            try {
                window.dispatchEvent(new CustomEvent('educational-content-changed', {
                    detail: { type: 'stage-subject-removed', id: target.id }
                }));
            } catch (e) {}
            return true;
        }

        // If Super Admin deletes a built-in starter subject for this dept/stage, hide it persistently
        if (this.isCurrentUserSuperAdmin()) {
            const hidden = this.getHiddenStageStartersRaw();
            const hideId = `hide_${resolvedDeptId}_${resolvedStage || 'all'}_${subjectIdOrName}`;
            if (!hidden.some(h => h.id === hideId)) {
                const entry = {
                    id: hideId,
                    deptId: resolvedDeptId,
                    stage: resolvedStage,
                    subjectId: String(subjectIdOrName),
                    grade: 'univ',
                    subject: 'system',
                    createdAt: Date.now()
                };
                hidden.push(entry);
                try { localStorage.setItem(this.STORAGE_KEY_HIDDEN_STARTERS, JSON.stringify(hidden)); } catch (e) {}
                this.cloudPush('univ_hidden_starter', entry);
                try {
                    window.dispatchEvent(new CustomEvent('educational-content-changed', {
                        detail: { type: 'stage-subject-removed', id: hideId }
                    }));
                } catch (e) {}
            }
            return true;
        }
        return false;
    }

    buildDynamicSubjectDescriptor(subjectNameOrId, extra = {}) {
        const raw = String(subjectNameOrId || '').trim();
        if (!raw) return null;
        let displayName = raw;
        let id = extra.id || raw;
        if (!extra.id) {
            if (raw.startsWith('custom_')) {
                try { displayName = decodeURIComponent(raw.slice(7)); } catch (e) { displayName = raw.slice(7); }
            } else {
                id = 'custom_' + encodeURIComponent(raw.toLowerCase());
            }
        }
        const col = extra.color || '#4361ee';
        return {
            id,
            name: displayName,
            nameEn: extra.nameEn || displayName,
            nameAr: displayName,
            icon: extra.icon || 'fa-book-open',
            color: col,
            gradient: extra.gradient || `linear-gradient(135deg, ${col}, #00b4d8)`,
            keywords: [displayName.toLowerCase(), raw.toLowerCase(), id.toLowerCase()],
            grades: ['univ'],
            isCustom: true,
            isStageSubject: Boolean(extra.isStageSubject),
            stage: extra.stage || '',
            deptId: extra.deptId || '',
            createdBy: extra.createdBy || ''
        };
    }

    getSubjectsForDepartmentStage(deptId, stage = null, includeCustomFromContent = true) {
        return this.getSubjectsForDepartment(deptId, includeCustomFromContent, stage);
    }

    getSubjectsForDepartment(deptId, includeCustomFromContent = true, stage = null) {
        const deptObj = this.getUniversityDepartmentById(deptId);
        const did = deptObj ? deptObj.id : String(deptId || '').trim();
        const stStr = (stage && stage !== 'all') ? String(stage).trim() : '';
        const packKey = (deptObj && deptObj.subjectPackKey) ? deptObj.subjectPackKey : '';

        const rawStarter = (did && UNIVERSITY_DEPARTMENT_SUBJECTS[did])
            ? UNIVERSITY_DEPARTMENT_SUBJECTS[did]
            : ((packKey && UNIVERSITY_DEPARTMENT_SUBJECTS[packKey]) ? UNIVERSITY_DEPARTMENT_SUBJECTS[packKey] : []);

        const hiddenSet = new Set();
        try {
            this.getHiddenStageStartersRaw().forEach(h => {
                if (String(h.deptId) !== did) return;
                if (!h.stage || !stStr || String(h.stage) === stStr) {
                    hiddenSet.add(String(h.subjectId));
                }
            });
        } catch (e) {}

        const baseList = rawStarter
            .filter(s => !hiddenSet.has(String(s.id)))
            .map(s => ({ ...s, isStarter: true }));

        if (!did) return baseList;

        const seenNames = new Set(baseList.map(s => String(s.name || '').toLowerCase().trim()));
        const seenIds = new Set(baseList.map(s => String(s.id || '').toLowerCase().trim()));

        // 1. Custom stage-specific subjects added by Admin or authorized Teachers
        try {
            this.getCustomStageSubjectsRaw().forEach(cs => {
                if (String(cs.deptId) !== did && String(cs.deptId) !== String(deptId)) return;
                const csStage = String(cs.stage || '').trim();
                if (stStr && csStage && csStage !== stStr) return;
                const nmLower = String(cs.name || '').toLowerCase().trim();
                if (!nmLower || seenNames.has(nmLower) || seenIds.has(String(cs.id).toLowerCase())) return;
                seenNames.add(nmLower);
                seenIds.add(String(cs.id).toLowerCase());
                baseList.push(this.buildDynamicSubjectDescriptor(cs.name, {
                    id: cs.id,
                    icon: cs.icon,
                    color: cs.color,
                    gradient: cs.gradient,
                    isStageSubject: true,
                    stage: csStage,
                    deptId: did,
                    createdBy: cs.createdBy || ''
                }));
            });
        } catch (e) {}

        if (!includeCustomFromContent) return baseList;

        const matchDeptItem = (item) => {
            if (!item || String(item.grade) !== 'univ') return false;
            const iDept = String(item.departmentId || item.dept || '').trim();
            if (iDept !== did && iDept !== String(deptId)) return false;
            if (stStr) {
                const iSt = String(item.stage || '').trim();
                if (iSt && iSt !== 'all' && iSt !== stStr) return false;
            }
            return true;
        };

        const addCustomSubject = (rawSubject) => {
            const subStr = String(rawSubject || '').trim();
            if (!subStr) return;
            const subLower = subStr.toLowerCase();
            const already = baseList.some(s =>
                s.id.toLowerCase() === subLower ||
                s.name.toLowerCase() === subLower ||
                (s.nameEn && s.nameEn.toLowerCase() === subLower) ||
                (s.keywords && s.keywords.some(kw => subLower === kw.toLowerCase() || subLower.includes(kw.toLowerCase())))
            );
            if (already || seenNames.has(subLower)) return;
            seenNames.add(subLower);
            const desc = this.buildDynamicSubjectDescriptor(subStr);
            if (desc) baseList.push(desc);
        };

        try {
            const items = [
                ...this.getAllVideos(true),
                ...this.getAllMalzamas(true),
                ...this.getAllQuizzes(true),
                ...this.getAllFlashcards(true)
            ];
            items.forEach(item => {
                if (matchDeptItem(item) && item.subject) addCustomSubject(item.subject);
            });
            if (typeof window !== 'undefined' && window.CloudflareLessons && Array.isArray(window.CloudflareLessons.cachedLessons)) {
                window.CloudflareLessons.cachedLessons.forEach(l => {
                    if (matchDeptItem(l) && l.subject) addCustomSubject(l.subject);
                });
            }
            this.getAllTeachers().forEach(t => {
                if (t.status === 'pending' || t.status === 'rejected') return;
                const depts = Array.isArray(t.departments) ? t.departments.map(String) : [];
                if ((depts.includes(did) || depts.includes(String(deptId))) && t.subject) {
                    if (stStr && Array.isArray(t.stages) && t.stages.length > 0 && !t.stages.includes('all') && !t.stages.map(String).includes(stStr)) {
                        return;
                    }
                    addCustomSubject(t.subject);
                }
            });
        } catch (e) {}

        return baseList;
    }

    // ==========================================
    // ADMIN SCHOOL SUBJECT MANAGEMENT (Grades KG, 1-9, 10-12 Scientific & Literary)
    // ==========================================
    getCustomSchoolSubjectsRaw() {
        try {
            const arr = JSON.parse(localStorage.getItem(this.STORAGE_KEY_SCHOOL_SUBJECTS) || '[]');
            return Array.isArray(arr) ? arr : [];
        } catch (e) { return []; }
    }

    getHiddenSchoolSubjectsRaw() {
        try {
            const arr = JSON.parse(localStorage.getItem(this.STORAGE_KEY_HIDDEN_SCHOOL_SUBJECTS) || '[]');
            return Array.isArray(arr) ? arr : [];
        } catch (e) { return []; }
    }

    persistSchoolSubjectsConfigToCloud() {
        try {
            const cfDb = (typeof window !== 'undefined' && window.CloudflareDB) ? window.CloudflareDB : null;
            if (!cfDb) return;
            cfDb.collection('siteConfig').doc('schoolSubjectsConfig').set({
                customSubjects: this.getCustomSchoolSubjectsRaw(),
                hiddenSubjects: this.getHiddenSchoolSubjectsRaw(),
                updatedAt: Date.now()
            }, { merge: true }).catch(err => console.warn('Cloudflare school subjects save note:', err));
        } catch (e) {}
    }

    addSchoolSubject({ grade, branch = '', name, icon = 'fa-book-open', color = '#2563eb' }) {
        if (!this.isCurrentUserSuperAdmin()) return null;
        const cleanName = String(name || '').trim();
        const gid = String(grade || '').trim();
        const br = (['10', '11', '12'].includes(gid) && (branch === 'scientific' || branch === 'literary')) ? branch : '';
        if (!cleanName || !gid || gid === 'univ') return null;

        // If a hidden built-in subject with the same name exists in this grade/branch, unhide it instead of duplicating
        const builtInMatch = CURRICULUM_SUBJECTS.find(s =>
            String(s.name || '').toLowerCase() === cleanName.toLowerCase() ||
            String(s.nameKuSo || '').toLowerCase() === cleanName.toLowerCase() ||
            String(s.nameEn || '').toLowerCase() === cleanName.toLowerCase()
        );
        if (builtInMatch) {
            const hidden = this.getHiddenSchoolSubjectsRaw();
            const filteredHidden = hidden.filter(h => !(String(h.grade) === gid && String(h.branch || '') === br && String(h.subjectId) === String(builtInMatch.id)));
            if (filteredHidden.length !== hidden.length) {
                try { localStorage.setItem(this.STORAGE_KEY_HIDDEN_SCHOOL_SUBJECTS, JSON.stringify(filteredHidden)); } catch (e) {}
                this.persistSchoolSubjectsConfigToCloud();
                try { window.dispatchEvent(new CustomEvent('educational-content-changed', { detail: { type: 'school-subject-restored', id: builtInMatch.id } })); } catch (e) {}
                return builtInMatch;
            }
        }

        const cur = this.getCustomSchoolSubjectsRaw();
        const existing = cur.find(x =>
            String(x.grade) === gid &&
            String(x.branch || '') === br &&
            String(x.name || '').toLowerCase() === cleanName.toLowerCase()
        );
        if (existing) return existing;

        const palette = ['#2563eb', '#7c3aed', '#059669', '#d97706', '#dc2626', '#0891b2', '#be185d'];
        const chosenColor = color || palette[cur.length % palette.length];
        const newItem = {
            id: 'ssub_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
            grade: gid,
            branch: br,
            name: cleanName,
            nameKuSo: cleanName,
            nameAr: cleanName,
            nameEn: cleanName,
            nameSyr: cleanName,
            icon: icon || 'fa-book-open',
            color: chosenColor,
            gradient: `linear-gradient(135deg, ${chosenColor}, #00b4d8)`,
            keywords: [cleanName.toLowerCase()],
            grades: [gid],
            branches: br ? [br] : [],
            isCustomSchoolSubject: true,
            createdAt: Date.now()
        };

        cur.push(newItem);
        try { localStorage.setItem(this.STORAGE_KEY_SCHOOL_SUBJECTS, JSON.stringify(cur)); } catch (e) {}
        this.persistSchoolSubjectsConfigToCloud();
        try {
            window.dispatchEvent(new CustomEvent('educational-content-changed', {
                detail: { type: 'school-subject-added', item: newItem }
            }));
        } catch (e) {}
        return newItem;
    }

    removeSchoolSubject(grade, branch = '', subjectIdOrName) {
        if (!this.isCurrentUserSuperAdmin()) return false;
        const gid = String(grade || '').trim();
        const br = (['10', '11', '12'].includes(gid) && (branch === 'scientific' || branch === 'literary')) ? branch : '';
        if (!gid || gid === 'univ') return false;

        const cur = this.getCustomSchoolSubjectsRaw();
        const targetCustom = cur.find(x =>
            String(x.grade) === gid &&
            String(x.branch || '') === br &&
            (String(x.id) === String(subjectIdOrName) || String(x.name || '') === String(subjectIdOrName))
        );
        if (targetCustom) {
            const next = cur.filter(x => x.id !== targetCustom.id);
            try { localStorage.setItem(this.STORAGE_KEY_SCHOOL_SUBJECTS, JSON.stringify(next)); } catch (e) {}
            this.persistSchoolSubjectsConfigToCloud();
            try {
                window.dispatchEvent(new CustomEvent('educational-content-changed', {
                    detail: { type: 'school-subject-removed', id: targetCustom.id }
                }));
            } catch (e) {}
            return true;
        }

        // Hide built-in subject for this specific grade + branch
        const hidden = this.getHiddenSchoolSubjectsRaw();
        const hideId = `hsub_${gid}_${br || 'all'}_${subjectIdOrName}`;
        if (!hidden.some(h => h.id === hideId)) {
            hidden.push({
                id: hideId,
                grade: gid,
                branch: br,
                subjectId: String(subjectIdOrName),
                createdAt: Date.now()
            });
            try { localStorage.setItem(this.STORAGE_KEY_HIDDEN_SCHOOL_SUBJECTS, JSON.stringify(hidden)); } catch (e) {}
            this.persistSchoolSubjectsConfigToCloud();
            try {
                window.dispatchEvent(new CustomEvent('educational-content-changed', {
                    detail: { type: 'school-subject-removed', id: hideId }
                }));
            } catch (e) {}
        }
        return true;
    }

    hasHiddenSchoolSubjects(grade, branch = '') {
        const gid = String(grade || '').trim();
        const br = (['10', '11', '12'].includes(gid) && (branch === 'scientific' || branch === 'literary')) ? branch : '';
        return this.getHiddenSchoolSubjectsRaw().some(h => String(h.grade) === gid && String(h.branch || '') === br);
    }

    restoreDefaultSchoolSubjects(grade, branch = '') {
        if (!this.isCurrentUserSuperAdmin()) return false;
        const gid = String(grade || '').trim();
        const br = (['10', '11', '12'].includes(gid) && (branch === 'scientific' || branch === 'literary')) ? branch : '';
        const hidden = this.getHiddenSchoolSubjectsRaw();
        const next = hidden.filter(h => !(String(h.grade) === gid && String(h.branch || '') === br));
        try { localStorage.setItem(this.STORAGE_KEY_HIDDEN_SCHOOL_SUBJECTS, JSON.stringify(next)); } catch (e) {}
        this.persistSchoolSubjectsConfigToCloud();
        try {
            window.dispatchEvent(new CustomEvent('educational-content-changed', {
                detail: { type: 'school-subjects-restored', grade: gid, branch: br }
            }));
        } catch (e) {}
        return true;
    }

    getSubjectsForGrade(gradeId, deptId = null, stage = null, branch = null) {
        const gid = String(gradeId || '12');
        if (gid === 'univ') {
            if (deptId && deptId !== 'all') {
                return this.getSubjectsForDepartment(deptId, true, stage);
            }
            const seen = new Set();
            const merged = [...CURRICULUM_SUBJECTS];
            merged.forEach(s => seen.add(s.id));
            Object.values(UNIVERSITY_DEPARTMENT_SUBJECTS).forEach(arr => {
                arr.forEach(s => {
                    if (!seen.has(s.id)) {
                        seen.add(s.id);
                        merged.push(s);
                    }
                });
            });
            return merged;
        }

        const isTrackGrade = ['10', '11', '12'].includes(gid);
        const normBranch = (isTrackGrade && (branch === 'scientific' || branch === 'literary')) ? branch : '';

        // Resolve exact curriculum ordering for 1-9 and 10-12 Scientific/Literary
        let baseList = [];
        if (GRADES_1_TO_9.includes(gid)) {
            const byId = new Map(CURRICULUM_SUBJECTS.map(s => [s.id, s]));
            baseList = GRADE_1_9_SUBJECT_ORDER.map(id => byId.get(id)).filter(Boolean);
        } else if (isTrackGrade && normBranch === 'scientific') {
            const byId = new Map(CURRICULUM_SUBJECTS.map(s => [s.id, s]));
            baseList = GRADE_10_12_SCIENTIFIC_ORDER.map(id => byId.get(id)).filter(Boolean);
        } else if (isTrackGrade && normBranch === 'literary') {
            const byId = new Map(CURRICULUM_SUBJECTS.map(s => [s.id, s]));
            baseList = GRADE_10_12_LITERARY_ORDER.map(id => byId.get(id)).filter(Boolean);
        } else if (isTrackGrade) {
            // Union of Scientific + Literary when no specific track is passed (e.g. Teacher Dashboard / Home badge)
            const byId = new Map(CURRICULUM_SUBJECTS.map(s => [s.id, s]));
            const unionOrder = Array.from(new Set([...GRADE_10_12_SCIENTIFIC_ORDER, ...GRADE_10_12_LITERARY_ORDER]));
            baseList = unionOrder.map(id => byId.get(id)).filter(Boolean);
        } else {
            baseList = CURRICULUM_SUBJECTS.filter(s => s.grades.includes(gid) || s.grades.includes('all'));
        }

        // Apply admin hidden subjects for this grade + branch
        const hiddenSet = new Set();
        try {
            const hiddenRaw = this.getHiddenSchoolSubjectsRaw();
            hiddenRaw.forEach(h => {
                if (String(h.grade) !== gid) return;
                if (normBranch) {
                    if (String(h.branch || '') === normBranch) hiddenSet.add(String(h.subjectId));
                } else if (!isTrackGrade) {
                    if (!h.branch) hiddenSet.add(String(h.subjectId));
                }
            });
        } catch (e) {}

        const visibleBase = baseList.filter(s => !hiddenSet.has(String(s.id)));
        const seenIds = new Set(visibleBase.map(s => String(s.id).toLowerCase()));
        const seenNames = new Set(visibleBase.map(s => String(s.name || '').toLowerCase().trim()));

        // Append admin custom subjects for this grade + branch
        try {
            const customs = this.getCustomSchoolSubjectsRaw();
            customs.forEach(cs => {
                if (String(cs.grade) !== gid) return;
                if (normBranch && String(cs.branch || '') !== normBranch) return;
                if (!isTrackGrade && cs.branch) return;
                const cid = String(cs.id || '').toLowerCase();
                const cname = String(cs.name || '').toLowerCase().trim();
                if (!cname || seenIds.has(cid) || seenNames.has(cname)) return;
                seenIds.add(cid);
                seenNames.add(cname);
                visibleBase.push({
                    ...cs,
                    isCustomSchoolSubject: true,
                    keywords: Array.isArray(cs.keywords) && cs.keywords.length ? cs.keywords : [cname]
                });
            });
        } catch (e) {}

        return visibleBase;
    }

    getAllSubjects() {
        const merged = [...CURRICULUM_SUBJECTS];
        const seenIds = new Set(merged.map(s => String(s.id)));
        const seenNames = new Set(merged.map(s => String(s.name || '').toLowerCase().trim()));
        try {
            this.getCustomSchoolSubjectsRaw().forEach(cs => {
                const nm = String(cs.name || '').toLowerCase().trim();
                if (!nm || seenIds.has(String(cs.id)) || seenNames.has(nm)) return;
                seenIds.add(String(cs.id));
                seenNames.add(nm);
                merged.push(cs);
            });
        } catch (e) {}
        return merged;
    }

    getSubjectById(subjectId, deptId = null, stage = null) {
        if (!subjectId) return null;
        const sid = String(subjectId);
        const fromCurric = CURRICULUM_SUBJECTS.find(s => s.id === sid || s.key === sid);
        if (fromCurric) return fromCurric;

        const customSchool = this.getCustomSchoolSubjectsRaw().find(cs => cs.id === sid || cs.name === sid);
        if (customSchool) return customSchool;

        if (deptId) {
            const deptSubs = this.getSubjectsForDepartment(deptId, true, stage);
            const fromDept = deptSubs.find(s => s.id === sid || s.name === sid);
            if (fromDept) return fromDept;
        }

        const customAll = this.getCustomStageSubjectsRaw();
        const foundCustom = customAll.find(cs => cs.id === sid || cs.name === sid);
        if (foundCustom) {
            return this.buildDynamicSubjectDescriptor(foundCustom.name, {
                id: foundCustom.id,
                icon: foundCustom.icon,
                color: foundCustom.color,
                gradient: foundCustom.gradient,
                isStageSubject: true,
                stage: foundCustom.stage,
                deptId: foundCustom.deptId,
                createdBy: foundCustom.createdBy
            });
        }

        for (const arr of Object.values(UNIVERSITY_DEPARTMENT_SUBJECTS)) {
            const found = arr.find(s => s.id === sid || s.name === sid);
            if (found) return found;
        }

        if (sid.startsWith('custom_')) {
            return this.buildDynamicSubjectDescriptor(sid);
        }
        return null;
    }

    // Smart matching between a teacher/content subject string and a subject definition
    matchesSubject(subjectString, targetSubjectIdOrKey, deptId = null) {
        if (!subjectString || !targetSubjectIdOrKey) return true;
        if (targetSubjectIdOrKey === 'all') return true;

        const targetSubject = this.getSubjectById(targetSubjectIdOrKey, deptId);
        const subLower = String(subjectString).toLowerCase().trim();

        if (targetSubject) {
            if (subLower === targetSubject.id.toLowerCase() || subLower === String(targetSubject.name || '').toLowerCase()) return true;
            if (targetSubject.nameEn && subLower === targetSubject.nameEn.toLowerCase()) return true;
            if (Array.isArray(targetSubject.keywords) && targetSubject.keywords.some(kw => {
                const k = String(kw || '').toLowerCase().trim();
                return k && (subLower === k || subLower.includes(k) || k.includes(subLower));
            })) return true;
        }

        const targetLower = String(targetSubjectIdOrKey).toLowerCase();
        if (targetLower.startsWith('custom_')) {
            try {
                const decoded = decodeURIComponent(targetLower.slice(7)).toLowerCase().trim();
                if (decoded && (subLower === decoded || subLower.includes(decoded) || decoded.includes(subLower))) return true;
            } catch (e) {}
        }

        return subLower.includes(targetLower);
    }

    matchesDepartmentAndStage(item, deptId = null, stage = null) {
        if (!item) return false;
        if (deptId && deptId !== 'all') {
            const iDept = String(item.departmentId || item.dept || '').trim();
            const resolvedTarget = this.getUniversityDepartmentById(deptId);
            const resolvedItemDept = this.getUniversityDepartmentById(iDept);
            const idMatches = (iDept === String(deptId)) ||
                (resolvedTarget && iDept === resolvedTarget.id) ||
                (resolvedTarget && resolvedItemDept && resolvedItemDept.id === resolvedTarget.id);
            if (!idMatches && iDept !== 'all') return false;
        }
        if (stage && stage !== 'all') {
            const iStage = String(item.stage || '').trim();
            if (iStage && iStage !== 'all' && iStage !== String(stage)) return false;
        }
        return true;
    }

    // Reusable UI helper: University -> Searchable Department Checklist + Selected Chips
    mountDepartmentPicker(containerEl, options = {}) {
        if (!containerEl) return null;
        const mode = options.mode === 'single' ? 'single' : 'multi';
        const catFilter = options.categoryFilter || 'all'; // 'all' | 'university' | 'institute'
        const selectedSet = new Set((options.selectedDeptIds || []).map(String).filter(Boolean));
        const allUnis = this.getUniversities(catFilter);
        const allDepts = this.getUniversityDepartments(catFilter);
        let activeUniId = options.initialUniId || (allUnis[0] ? allUnis[0].id : '');
        if (selectedSet.size > 0) {
            const firstSelected = allDepts.find(d => selectedSet.has(String(d.id)));
            if (firstSelected && firstSelected.universityId) activeUniId = firstSelected.universityId;
        }
        let searchQuery = '';

        const esc = (s) => String(s || '')
            .replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;');

        containerEl.innerHTML = `
            <div class="univ-picker-shell" style="display:flex; flex-direction:column; gap:8px; text-align:right;">
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                    <select class="upk-uni-select" style="width:100%; padding:8px 10px; border-radius:9px; border:1px solid var(--border-color,#d1d5db); background:var(--surface-color,#fff); color:var(--primary-text,#111); font-family:inherit; font-size:0.8rem; font-weight:700;">
                        <option value="all">— هەموو زانکۆ و پەیمانگە (${allUnis.length}) —</option>
                        ${allUnis.map(u => `<option value="${esc(u.id)}" ${u.id === activeUniId ? 'selected' : ''}>${esc(u.nameKu)}</option>`).join('')}
                    </select>
                    <input type="search" class="upk-search-input" placeholder="گەڕان ل ناڤێ بەش یان کۆلێژێ..." style="width:100%; padding:8px 10px; border-radius:9px; border:1px solid var(--border-color,#d1d5db); background:var(--surface-color,#fff); color:var(--primary-text,#111); font-family:inherit; font-size:0.8rem; box-sizing:border-box;">
                </div>
                <div class="upk-selected-chips" style="display:flex; flex-wrap:wrap; gap:5px;"></div>
                <div class="upk-dept-list" style="max-height:175px; overflow-y:auto; display:flex; flex-direction:column; gap:4px; padding:6px; border-radius:9px; border:1px solid var(--border-color,#d1d5db); background:var(--surface-color,#fff);"></div>
            </div>
        `;

        const uniSel = containerEl.querySelector('.upk-uni-select');
        const searchEl = containerEl.querySelector('.upk-search-input');
        const chipsBox = containerEl.querySelector('.upk-selected-chips');
        const listBox = containerEl.querySelector('.upk-dept-list');

        const notify = () => {
            if (typeof options.onChange === 'function') {
                options.onChange(Array.from(selectedSet));
            }
        };

        const renderChips = () => {
            if (!chipsBox) return;
            if (selectedSet.size === 0) {
                chipsBox.innerHTML = `<span style="font-size:0.75rem; color:var(--secondary-text,#64748b);">چ بەش نەهاتینە هەلبژارتن (ئێکەم جار زانکۆیێ هەلبژێرە پاش بەشی)</span>`;
                return;
            }
            const arr = Array.from(selectedSet);
            chipsBox.innerHTML = arr.map(id => {
                const d = this.getUniversityDepartmentById(id);
                const lbl = d ? `${d.universityName ? d.universityName + ' • ' : ''}${d.deptName || d.nameKu}` : id;
                return `
                    <span style="display:inline-flex; align-items:center; gap:5px; padding:3px 8px; border-radius:8px; background:rgba(124,58,237,0.12); color:#6d28d9; font-size:0.74rem; font-weight:700;">
                        <span>${esc(lbl)}</span>
                        <button type="button" class="upk-remove-chip" data-dept-id="${esc(id)}" style="background:none; border:none; color:#dc2626; cursor:pointer; font-weight:900; padding:0 2px; font-size:0.85rem;">&times;</button>
                    </span>
                `;
            }).join('');
            chipsBox.querySelectorAll('.upk-remove-chip').forEach(btn => {
                btn.addEventListener('click', () => {
                    selectedSet.delete(btn.getAttribute('data-dept-id'));
                    renderChips();
                    renderList();
                    notify();
                });
            });
        };

        const renderList = () => {
            if (!listBox) return;
            const q = searchQuery.trim().toLowerCase();
            let items = allDepts;
            if (activeUniId && activeUniId !== 'all') {
                items = items.filter(d => String(d.universityId) === activeUniId);
            }
            if (q) {
                items = items.filter(d =>
                    String(d.nameKu || '').toLowerCase().includes(q) ||
                    String(d.deptName || '').toLowerCase().includes(q) ||
                    String(d.collegeName || '').toLowerCase().includes(q) ||
                    String(d.universityName || '').toLowerCase().includes(q) ||
                    String(d.code || '').includes(q)
                );
            }
            const limited = items.slice(0, 120);
            if (limited.length === 0) {
                listBox.innerHTML = `<div style="padding:12px; text-align:center; font-size:0.78rem; color:var(--secondary-text,#64748b);">چ بەش نەهاتنە دیتن.</div>`;
                return;
            }
            listBox.innerHTML = limited.map(d => {
                const checked = selectedSet.has(String(d.id));
                const showUni = (activeUniId === 'all') && d.universityName;
                return `
                    <label style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:5px 8px; border-radius:7px; border:1px solid ${checked ? 'rgba(124,58,237,0.45)' : 'var(--border-color,#e5e7eb)'}; background:${checked ? 'rgba(124,58,237,0.06)' : 'transparent'}; font-size:0.76rem; cursor:pointer;">
                        <span style="display:flex; align-items:center; gap:6px; min-width:0;">
                            <input type="${mode === 'single' ? 'radio' : 'checkbox'}" name="upk_dept_${esc(containerEl.id || 'picker')}" class="upk-dept-input" value="${esc(d.id)}" ${checked ? 'checked' : ''}>
                            <span style="font-weight:${checked ? '700' : '600'}; color:var(--primary-text,#111);">
                                ${showUni ? `<span style="color:#7c3aed;">${esc(d.universityName)}</span> — ` : ''}${esc(d.nameKu)}
                            </span>
                        </span>
                        <span style="font-size:0.7rem; color:var(--secondary-text,#64748b); flex-shrink:0;">${d.code ? '#' + esc(d.code) : ''}</span>
                    </label>
                `;
            }).join('') + (items.length > 120 ? `<div style="text-align:center; font-size:0.72rem; color:var(--secondary-text,#64748b); padding:4px;">${items.length - 120} بەشێن دی هەنە — ب گەڕانێ دیار بکە</div>` : '');

            listBox.querySelectorAll('.upk-dept-input').forEach(inp => {
                inp.addEventListener('change', () => {
                    const id = String(inp.value);
                    if (mode === 'single') {
                        selectedSet.clear();
                        if (inp.checked) selectedSet.add(id);
                    } else {
                        if (inp.checked) selectedSet.add(id);
                        else selectedSet.delete(id);
                    }
                    renderChips();
                    renderList();
                    notify();
                });
            });
        };

        if (uniSel) {
            uniSel.addEventListener('change', () => {
                activeUniId = uniSel.value || 'all';
                renderList();
            });
        }
        if (searchEl) {
            searchEl.addEventListener('input', () => {
                searchQuery = searchEl.value || '';
                if (searchQuery.trim().length > 0 && uniSel && activeUniId !== 'all') {
                    // Keep active uni unless empty match; user can switch to all if desired
                }
                renderList();
            });
        }

        renderChips();
        renderList();

        return {
            getSelected: () => Array.from(selectedSet),
            setSelected: (ids) => {
                selectedSet.clear();
                (ids || []).forEach(x => selectedSet.add(String(x)));
                renderChips();
                renderList();
            }
        };
    }

    // ==========================================
    // STUDENT GRADE PREFERENCES (FOLLOWED GRADES)
    // ==========================================
    getStudentGrades() {
        try {
            const raw = localStorage.getItem(this.STORAGE_KEY_STUDENT_GRADES);
            if (!raw) return ['10', '11', '12', '9', '8', '7', '6', '5', '4', '3', '2', '1', 'kg', 'univ'];
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed) && parsed.length > 0) return parsed;
            return ['10', '11', '12', '9', '8', '7', '6', '5', '4', '3', '2', '1', 'kg', 'univ'];
        } catch (e) {
            return ['10', '11', '12', '9', '8', '7', '6', '5', '4', '3', '2', '1', 'kg', 'univ'];
        }
    }

    setStudentGrades(gradesArray) {
        if (!Array.isArray(gradesArray) || gradesArray.length === 0) {
            gradesArray = ['10', '11', '12'];
        }
        this.safeSetItem(this.STORAGE_KEY_STUDENT_GRADES, JSON.stringify(gradesArray));
        window.dispatchEvent(new CustomEvent('studentGradesChanged', { detail: { grades: gradesArray } }));
    }

    clearStudentGrades() {
        localStorage.removeItem(this.STORAGE_KEY_STUDENT_GRADES);
        window.dispatchEvent(new CustomEvent('studentGradesChanged', { detail: { grades: null } }));
    }

    hasStudentChosenGrades() {
        return !!localStorage.getItem(this.STORAGE_KEY_STUDENT_GRADES);
    }

    // ==========================================
    // ROLE & TEACHER MANAGEMENT
    // ==========================================
    getUserRole() {
        return localStorage.getItem(this.STORAGE_KEY_CURRENT_ROLE) || null;
    }

    getCurrentUserRole() {
        return this.getUserRole();
    }

    setUserRole(role) {
        this.safeSetItem(this.STORAGE_KEY_CURRENT_ROLE, role);
        window.dispatchEvent(new CustomEvent('userRoleChanged', { detail: { role } }));
    }

    getCurrentTeacher() {
        try {
            return JSON.parse(localStorage.getItem(this.STORAGE_KEY_CURRENT_TEACHER) || 'null');
        } catch (e) {
            return null;
        }
    }

    setCurrentTeacher(teacher) {
        let safeTeacher = teacher;
        if (safeTeacher && typeof safeTeacher === 'object' && typeof safeTeacher.avatar === 'string' && safeTeacher.avatar.length > 120000) {
            safeTeacher = { ...safeTeacher, avatar: '' };
        }
        this.safeSetItem(this.STORAGE_KEY_CURRENT_TEACHER, JSON.stringify(safeTeacher));
    }

    canAutoApprove() {
        // تەنێ ئەدمین یان ئەو مامۆستایێن کو ئەدمینی ڕێپێدانا بەلاڤکرنا ڕاستەوخۆ (autoPublish) دایێ
        try {
            if (this.isCurrentUserSuperAdmin()) return true;
            const cfUser = JSON.parse(localStorage.getItem('parwarda_user') || localStorage.getItem('parwarda_cf_user') || 'null');
            if (cfUser && cfUser.role === 'admin') return true;
            const cur = (typeof this.getCurrentTeacher === 'function') ? this.getCurrentTeacher() : null;
            const fresh = (cur && cur.id && typeof this.getTeacherById === 'function') ? this.getTeacherById(cur.id) : null;
            const t = fresh || cur;
            if (cfUser && (cfUser.autoPublish === true || (cfUser.settings && cfUser.settings.autoPublish === true))) {
                return true;
            }
            if (t && t.status === 'approved' && t.autoPublish === true) return true;
        } catch (e) {}
        return false;
    }

    isCurrentUserSuperAdmin() {
        const adminEmails = [
            'hussein.zebary.chemistry96@gmail.com',
            'drlo96chemistry@gmail.com',
            'dr.chemistry.vip@gmail.com'
        ];

        try {
            if (localStorage.getItem('parwarda_admin_unlocked') === 'true') {
                return true;
            }
            const cfUser = JSON.parse(localStorage.getItem('parwarda_cf_user') || 'null');
            if (cfUser && (cfUser.role === 'admin' || (cfUser.username && String(cfUser.username).trim().toLowerCase() === 'hussein23' && localStorage.getItem('is_admin_mode_active') === 'true'))) {
                return true;
            }
            const storedUser = JSON.parse(localStorage.getItem('app_logged_in_user') || 'null');
            if (storedUser && storedUser.isAdmin === true) {
                return true;
            }
        } catch (e) {}

        let userEmail = '';
        if (typeof window !== 'undefined' && window.CloudflareAuth && window.CloudflareAuth.currentUser) {
            userEmail = window.CloudflareAuth.currentUser.email || '';
        }
        if (!userEmail) {
            try {
                const storedUser = JSON.parse(localStorage.getItem('app_logged_in_user') || 'null');
                if (storedUser && storedUser.email) userEmail = storedUser.email;
            } catch(e) {}
        }
        if (!userEmail) {
            const currentTeacher = this.getCurrentTeacher();
            if (currentTeacher && currentTeacher.email) userEmail = currentTeacher.email;
        }

        if (userEmail && adminEmails.some(ae => ae.toLowerCase() === userEmail.trim().toLowerCase())) {
            return true;
        }
        
        // Normal registered users or guests are strictly NOT super admins
        return false;
    }

    // ==========================================
    // UNIVERSITY DEPARTMENT & STAGE PREFERENCES + CROSS-DEVICE SYNC
    // ==========================================
    getStudentUnivSelection() {
        try {
            const raw = localStorage.getItem(this.STORAGE_KEY_UNIV_SELECTION);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed === 'object') {
                    let uniId = String(parsed.uniId || '').trim();
                    const deptId = String(parsed.deptId || '').trim();
                    const stage = String(parsed.stage || '').trim();
                    if (deptId && !uniId) {
                        const d = this.getUniversityDepartmentById(deptId);
                        if (d && d.universityId) uniId = String(d.universityId);
                    }
                    return { uniId, deptId, stage };
                }
            }
            const deptsRaw = localStorage.getItem(this.STORAGE_KEY_STUDENT_DEPTS);
            const depts = deptsRaw ? JSON.parse(deptsRaw) : [];
            if (Array.isArray(depts) && depts.length > 0 && depts[0]) {
                const resolved = this.getUniversityDepartmentById(depts[0]);
                return {
                    uniId: (resolved && resolved.universityId) ? String(resolved.universityId) : '',
                    deptId: resolved ? String(resolved.id) : String(depts[0]),
                    stage: ''
                };
            }
        } catch (e) {}
        return { uniId: '', deptId: '', stage: '' };
    }

    syncUserPreferencesToCloud(partialPrefs) {
        if (!partialPrefs || typeof partialPrefs !== 'object') return;
        try {
            if (typeof window !== 'undefined' && window.CloudflareLessons &&
                typeof window.CloudflareLessons.getCurrentUser === 'function' &&
                typeof window.CloudflareLessons.saveUserSettingsToServer === 'function' &&
                window.CloudflareLessons.getCurrentUser()) {
                window.CloudflareLessons.saveUserSettingsToServer(partialPrefs).catch(() => {});
            }
        } catch (e) {}
    }

    setStudentUnivSelection(selection, options = {}) {
        const sel = selection && typeof selection === 'object' ? selection : {};
        let uniId = String(sel.uniId || '').trim();
        let deptId = String(sel.deptId || '').trim();
        let stage = String(sel.stage || '').trim();

        if (deptId) {
            const resolved = this.getUniversityDepartmentById(deptId);
            if (resolved) {
                deptId = String(resolved.id);
                if (!uniId && resolved.universityId) uniId = String(resolved.universityId);
            }
            if (stage) {
                const maxStage = this.getDepartmentStageCount(deptId);
                const n = Number(stage);
                if (!Number.isFinite(n) || n < 1 || n > maxStage) {
                    stage = '';
                } else {
                    stage = String(Math.floor(n));
                }
            }
        } else {
            stage = '';
        }

        const nextObj = { uniId, deptId, stage };
        try {
            if (!uniId && !deptId && !stage) {
                localStorage.removeItem(this.STORAGE_KEY_UNIV_SELECTION);
            } else {
                localStorage.setItem(this.STORAGE_KEY_UNIV_SELECTION, JSON.stringify(nextObj));
            }
        } catch (e) {}

        let nextDepts = null;
        if (options.updateDepartments !== false && deptId) {
            try {
                const prev = JSON.parse(localStorage.getItem(this.STORAGE_KEY_STUDENT_DEPTS) || '[]');
                const cleaned = Array.isArray(prev) ? prev.map(String).filter(id => id && id !== deptId) : [];
                nextDepts = [deptId, ...cleaned];
                localStorage.setItem(this.STORAGE_KEY_STUDENT_DEPTS, JSON.stringify(nextDepts));
            } catch (e) {
                nextDepts = [deptId];
            }
        }

        let nextGrades = null;
        if (deptId && this.hasStudentChosenGrades()) {
            const curGrades = this.getStudentGrades().map(String);
            if (!curGrades.includes('univ')) {
                nextGrades = [...curGrades, 'univ'];
                this.setStudentGrades(nextGrades);
            }
        }

        if (options.syncServer !== false) {
            const cloudPatch = {
                selectedUniversityId: uniId,
                selectedDepartmentId: deptId,
                selectedStage: stage
            };
            if (nextDepts) cloudPatch.departments = nextDepts;
            if (nextGrades) cloudPatch.grades = nextGrades;
            this.syncUserPreferencesToCloud(cloudPatch);
        }

        try {
            window.dispatchEvent(new CustomEvent('studentUnivSelectionChanged', { detail: nextObj }));
        } catch (e) {}
        return nextObj;
    }

    restoreUserPreferencesFromObject(prefs) {
        if (!prefs || typeof prefs !== 'object') return;
        try {
            if (prefs.theme === 'dark' || prefs.theme === 'light') {
                document.documentElement.setAttribute('data-theme', prefs.theme);
                localStorage.setItem('userTheme', prefs.theme);
                localStorage.setItem('theme', prefs.theme);
                const themeBtn = document.getElementById('theme-toggle-btn');
                if (themeBtn) {
                    themeBtn.innerHTML = prefs.theme === 'dark' ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
                }
            }
            if (prefs.lang && ['ku_ba', 'ku_so', 'ar', 'en', 'syr'].includes(this.normalizeLangCode(prefs.lang, ''))) {
                this.setActiveLanguage(this.normalizeLangCode(prefs.lang), { silent: true });
            }
            if (Array.isArray(prefs.grades) && prefs.grades.length > 0) {
                const cleanedGrades = prefs.grades.map(String);
                this.setStudentGrades(cleanedGrades);
                try { localStorage.setItem('student_followed_grades', JSON.stringify(cleanedGrades)); } catch (e) {}
            }
            if (Array.isArray(prefs.pinnedTeachers)) {
                this.setPinnedTeacherIds(prefs.pinnedTeachers, { syncServer: false });
            }
            if (Array.isArray(prefs.pinnedSubjects)) {
                this.setPinnedSubjectKeys(prefs.pinnedSubjects, { syncServer: false });
            }
            const hasBranchFields = (prefs.highSchoolBranch !== undefined) ||
                (prefs.gradeBranches && typeof prefs.gradeBranches === 'object');
            if (hasBranchFields) {
                const gb = (prefs.gradeBranches && typeof prefs.gradeBranches === 'object') ? prefs.gradeBranches : {};
                const cleanedMap = {};
                ['10', '11', '12'].forEach(g => {
                    if (gb[g] === 'scientific' || gb[g] === 'literary') {
                        cleanedMap[g] = gb[g];
                        try { localStorage.setItem(`grade_branch_${g}`, gb[g]); } catch (e) {}
                    }
                });
                const hasExplicitPerGrade = Object.keys(cleanedMap).length > 0;
                const primaryBr = (prefs.highSchoolBranch === 'scientific' || prefs.highSchoolBranch === 'literary')
                    ? prefs.highSchoolBranch
                    : (cleanedMap['12'] || cleanedMap['11'] || cleanedMap['10'] || '');
                if (primaryBr) {
                    try { localStorage.setItem(this.STORAGE_KEY_HIGH_BRANCH, primaryBr); } catch (e) {}
                    if (!hasExplicitPerGrade) {
                        ['10', '11', '12'].forEach(g => {
                            cleanedMap[g] = primaryBr;
                            try { localStorage.setItem(`grade_branch_${g}`, primaryBr); } catch (e) {}
                        });
                    }
                }
                if (hasExplicitPerGrade) {
                    ['10', '11', '12'].forEach(g => {
                        if (!cleanedMap[g]) {
                            try { localStorage.removeItem(`grade_branch_${g}`); } catch (e) {}
                        }
                    });
                }
                if (Object.keys(cleanedMap).length > 0) {
                    try { localStorage.setItem(this.STORAGE_KEY_GRADE_BRANCHES, JSON.stringify(cleanedMap)); } catch (e) {}
                }
                try {
                    window.dispatchEvent(new CustomEvent('highSchoolBranchChanged', {
                        detail: { branch: primaryBr, gradeBranches: cleanedMap }
                    }));
                } catch (e) {}
            }
            if (Array.isArray(prefs.departments)) {
                try {
                    localStorage.setItem(this.STORAGE_KEY_STUDENT_DEPTS, JSON.stringify(prefs.departments.map(String)));
                } catch (e) {}
            }
            const hasUnivFields = (prefs.selectedUniversityId !== undefined) ||
                (prefs.selectedDepartmentId !== undefined) ||
                (prefs.selectedStage !== undefined) ||
                (Array.isArray(prefs.departments) && prefs.departments.length > 0);
            if (hasUnivFields) {
                const fallbackDept = Array.isArray(prefs.departments) && prefs.departments.length > 0
                    ? String(prefs.departments[0] || '')
                    : '';
                const nextDeptId = prefs.selectedDepartmentId !== undefined
                    ? String(prefs.selectedDepartmentId || '')
                    : fallbackDept;
                this.setStudentUnivSelection({
                    uniId: String(prefs.selectedUniversityId || ''),
                    deptId: nextDeptId,
                    stage: String(prefs.selectedStage || '')
                }, { syncServer: false, updateDepartments: false });
            }
        } catch (e) {
            console.warn('Restore user preferences note:', e);
        }
    }

    // ==========================================
    // HIGH SCHOOL BRANCH (بەشێ زانستی / وێژەیی بۆ پۆلا ١٠ - ١٢)
    // Synced across devices via Cloudflare /api/settings
    // ==========================================
    getStudentGradeBranches() {
        const out = {};
        try {
            const parsed = JSON.parse(localStorage.getItem(this.STORAGE_KEY_GRADE_BRANCHES) || '{}');
            if (parsed && typeof parsed === 'object') {
                ['10', '11', '12'].forEach(g => {
                    if (parsed[g] === 'scientific' || parsed[g] === 'literary') out[g] = parsed[g];
                });
            }
        } catch (e) {}
        ['10', '11', '12'].forEach(g => {
            if (!out[g]) {
                try {
                    const legacy = localStorage.getItem(`grade_branch_${g}`);
                    if (legacy === 'scientific' || legacy === 'literary') out[g] = legacy;
                } catch (e) {}
            }
        });
        return out;
    }

    getStudentHighBranch(gradeId = null) {
        const gid = gradeId ? String(gradeId) : '';
        const map = this.getStudentGradeBranches();
        if (gid && ['10', '11', '12'].includes(gid) && map[gid]) {
            return map[gid];
        }
        try {
            const primary = localStorage.getItem(this.STORAGE_KEY_HIGH_BRANCH) || '';
            if (primary === 'scientific' || primary === 'literary') return primary;
        } catch (e) {}
        return map['12'] || map['11'] || map['10'] || '';
    }

    setStudentHighBranch(branch, options = {}) {
        const norm = (branch === 'scientific' || branch === 'literary') ? branch : '';
        const gid = options.gradeId ? String(options.gradeId) : '';
        const applyAll = options.applyAll !== false;
        const map = this.getStudentGradeBranches();

        if (!norm) {
            if (gid && ['10', '11', '12'].includes(gid) && !applyAll) {
                delete map[gid];
                try { localStorage.removeItem(`grade_branch_${gid}`); } catch (e) {}
            } else {
                try { localStorage.removeItem(this.STORAGE_KEY_HIGH_BRANCH); } catch (e) {}
                ['10', '11', '12'].forEach(g => {
                    delete map[g];
                    try { localStorage.removeItem(`grade_branch_${g}`); } catch (e) {}
                });
            }
        } else if (gid && ['10', '11', '12'].includes(gid) && !applyAll) {
            map[gid] = norm;
            try { localStorage.setItem(`grade_branch_${gid}`, norm); } catch (e) {}
            try {
                const existingPrimary = localStorage.getItem(this.STORAGE_KEY_HIGH_BRANCH) || '';
                if (existingPrimary !== 'scientific' && existingPrimary !== 'literary') {
                    localStorage.setItem(this.STORAGE_KEY_HIGH_BRANCH, norm);
                }
            } catch (e) {}
        } else {
            try { localStorage.setItem(this.STORAGE_KEY_HIGH_BRANCH, norm); } catch (e) {}
            ['10', '11', '12'].forEach(g => {
                map[g] = norm;
                try { localStorage.setItem(`grade_branch_${g}`, norm); } catch (e) {}
            });
        }

        try {
            if (Object.keys(map).length > 0) {
                localStorage.setItem(this.STORAGE_KEY_GRADE_BRANCHES, JSON.stringify(map));
            } else {
                localStorage.removeItem(this.STORAGE_KEY_GRADE_BRANCHES);
            }
        } catch (e) {}

        const primaryNow = (() => {
            try { return localStorage.getItem(this.STORAGE_KEY_HIGH_BRANCH) || norm || ''; } catch (e) { return norm || ''; }
        })();

        if (options.syncServer !== false) {
            this.syncUserPreferencesToCloud({
                highSchoolBranch: primaryNow,
                gradeBranches: map
            });
        }

        try {
            window.dispatchEvent(new CustomEvent('highSchoolBranchChanged', {
                detail: { branch: primaryNow, gradeBranches: map, gradeId: gid }
            }));
        } catch (e) {}

        return { branch: primaryNow, gradeBranches: map };
    }

    setStudentGradeBranchesMap(branchMap = {}, options = {}) {
        const existing = options.merge !== false ? this.getStudentGradeBranches() : {};
        const nextMap = Object.assign({}, existing);
        ['10', '11', '12'].forEach(g => {
            if (Object.prototype.hasOwnProperty.call(branchMap, g)) {
                const v = branchMap[g];
                if (v === 'scientific' || v === 'literary') {
                    nextMap[g] = v;
                    try { localStorage.setItem(`grade_branch_${g}`, v); } catch (e) {}
                } else {
                    delete nextMap[g];
                    try { localStorage.removeItem(`grade_branch_${g}`); } catch (e) {}
                }
            }
        });
        try {
            if (Object.keys(nextMap).length > 0) {
                localStorage.setItem(this.STORAGE_KEY_GRADE_BRANCHES, JSON.stringify(nextMap));
            } else {
                localStorage.removeItem(this.STORAGE_KEY_GRADE_BRANCHES);
            }
        } catch (e) {}

        const primaryNow = nextMap['12'] || nextMap['11'] || nextMap['10'] || '';
        try {
            if (primaryNow) localStorage.setItem(this.STORAGE_KEY_HIGH_BRANCH, primaryNow);
            else localStorage.removeItem(this.STORAGE_KEY_HIGH_BRANCH);
        } catch (e) {}

        if (options.syncServer !== false) {
            this.syncUserPreferencesToCloud({
                highSchoolBranch: primaryNow,
                gradeBranches: nextMap
            });
        }
        try {
            window.dispatchEvent(new CustomEvent('highSchoolBranchChanged', {
                detail: { branch: primaryNow, gradeBranches: nextMap }
            }));
        } catch (e) {}
        return { branch: primaryNow, gradeBranches: nextMap };
    }

    normalizeBranchValue(raw) {
        const v = String(raw || '').trim().toLowerCase();
        if (!v) return '';
        if (v === 'scientific' || v === 'sci' || v === 'علمي' || v === 'علمی' || v === 'زانستی' || v === 'زانستى') return 'scientific';
        if (v === 'literary' || v === 'lit' || v === 'وێژەیی' || v === 'ویژەیی' || v === 'أدبي' || v === 'ادبي' || v === 'ئەدەبی') return 'literary';
        if (v === 'both' || v === 'all' || v === 'shared' || v === 'هەردووک' || v === 'هەردوو') return 'both';
        return '';
    }

    matchesBranch(item, activeBranch, gradeId = null) {
        if (!item) return false;
        const g = String(gradeId || item.grade || '');
        if (!['10', '11', '12'].includes(g)) return true;
        const target = this.normalizeBranchValue(activeBranch);
        if (target !== 'scientific' && target !== 'literary') return true;
        const itemBr = this.normalizeBranchValue(item.branch);
        if (!itemBr || itemBr === 'both') return true;
        return itemBr === target;
    }

    clearUserPreferences() {
        try {
            [
                this.STORAGE_KEY_PINNED_TEACHERS,
                this.STORAGE_KEY_PINNED_SUBJECTS,
                this.STORAGE_KEY_HIGH_BRANCH,
                this.STORAGE_KEY_GRADE_BRANCHES,
                'grade_branch_10',
                'grade_branch_11',
                'grade_branch_12',
                this.STORAGE_KEY_STUDENT_DEPTS,
                this.STORAGE_KEY_UNIV_SELECTION,
                this.STORAGE_KEY_STUDENT_GRADES,
                'student_followed_grades'
            ].forEach(k => localStorage.removeItem(k));
        } catch (e) {}
    }

    // ==========================================
    // SUBJECT PINNING (پینکرنا بابەتان بۆ قوتابی و مامۆستایان دا بهێنە ئەولی)
    // ==========================================
    makeSubjectPinKey(subjectId, scopeKey = '') {
        const sid = String(subjectId || '').trim();
        const sc = String(scopeKey || '').trim();
        return sc ? `${sc}::${sid}` : sid;
    }

    getPinnedSubjectKeys() {
        try {
            const raw = localStorage.getItem(this.STORAGE_KEY_PINNED_SUBJECTS);
            const parsed = raw ? JSON.parse(raw) : [];
            return Array.isArray(parsed) ? parsed.map(String) : [];
        } catch (e) {
            return [];
        }
    }

    setPinnedSubjectKeys(keysArray, options = {}) {
        const normalized = Array.isArray(keysArray)
            ? Array.from(new Set(keysArray.map(String).filter(Boolean)))
            : [];
        try {
            localStorage.setItem(this.STORAGE_KEY_PINNED_SUBJECTS, JSON.stringify(normalized));
        } catch (e) {}
        if (options.syncServer !== false) {
            this.syncUserPreferencesToCloud({ pinnedSubjects: normalized });
        }
        try {
            window.dispatchEvent(new CustomEvent('subjectsPinChanged', {
                detail: { pinnedKeys: normalized }
            }));
        } catch (e) {}
        return normalized;
    }

    isSubjectPinned(subjectId, scopeKey = '') {
        if (!subjectId) return false;
        const key = this.makeSubjectPinKey(subjectId, scopeKey);
        return this.getPinnedSubjectKeys().includes(key);
    }

    togglePinSubject(subjectId, scopeKey = '') {
        if (!subjectId) return { pinned: false, pinnedKeys: [] };
        const key = this.makeSubjectPinKey(subjectId, scopeKey);
        const prev = this.getPinnedSubjectKeys();
        const already = prev.includes(key);
        const pinnedKeys = already
            ? prev.filter(k => k !== key)
            : [key, ...prev.filter(k => k !== key)];
        const pinned = !already;
        this.setPinnedSubjectKeys(pinnedKeys, { syncServer: true });
        return { pinned, pinnedKeys };
    }

    sortSubjectsWithPins(subjectsList, scopeKey = '') {
        const pinnedKeys = this.getPinnedSubjectKeys();
        const list = Array.isArray(subjectsList) ? subjectsList.slice() : [];
        const indexed = list.map((sub, origIdx) => {
            const key = this.makeSubjectPinKey(sub.id, scopeKey);
            const pinIdx = pinnedKeys.indexOf(key);
            return { sub, origIdx, pinIdx };
        });
        indexed.sort((a, b) => {
            const aPinned = a.pinIdx !== -1;
            const bPinned = b.pinIdx !== -1;
            if (aPinned && bPinned) return a.pinIdx - b.pinIdx;
            if (aPinned) return -1;
            if (bPinned) return 1;
            return a.origIdx - b.origIdx;
        });
        return indexed.map(x => x.sub);
    }

    // ==========================================
    // TEACHER PINNING (پین کرن داکو بهێتە ئەولی)
    // ==========================================
    getPinnedTeacherIds() {
        try {
            const raw = localStorage.getItem(this.STORAGE_KEY_PINNED_TEACHERS);
            const parsed = raw ? JSON.parse(raw) : [];
            return Array.isArray(parsed) ? parsed.map(String) : [];
        } catch (e) {
            return [];
        }
    }

    setPinnedTeacherIds(idsArray, options = {}) {
        const normalized = Array.isArray(idsArray)
            ? Array.from(new Set(idsArray.map(String).filter(Boolean)))
            : [];
        try {
            localStorage.setItem(this.STORAGE_KEY_PINNED_TEACHERS, JSON.stringify(normalized));
        } catch (e) {}
        if (options.syncServer !== false) {
            this.syncUserPreferencesToCloud({ pinnedTeachers: normalized });
        }
        try {
            window.dispatchEvent(new CustomEvent('teachersPinChanged', {
                detail: { pinnedIds: normalized }
            }));
        } catch (e) {}
        return normalized;
    }

    isTeacherPinned(teacherId) {
        if (!teacherId) return false;
        return this.getPinnedTeacherIds().includes(String(teacherId));
    }

    togglePinTeacher(teacherId) {
        if (!teacherId) return { pinned: false, pinnedIds: [] };
        const idStr = String(teacherId);
        const prev = this.getPinnedTeacherIds();
        const already = prev.includes(idStr);
        const pinnedIds = already
            ? prev.filter(id => id !== idStr)
            : [idStr, ...prev.filter(id => id !== idStr)];
        const pinned = !already;
        this.setPinnedTeacherIds(pinnedIds, { syncServer: true });
        return { pinned, pinnedIds };
    }

    sortTeachersWithPins(teachersList) {
        const pinnedIds = this.getPinnedTeacherIds();
        return [...(teachersList || [])].sort((a, b) => {
            const aIdx = pinnedIds.indexOf(String(a.id));
            const bIdx = pinnedIds.indexOf(String(b.id));
            const aPinned = aIdx !== -1;
            const bPinned = bIdx !== -1;
            if (aPinned && !bPinned) return -1;
            if (!aPinned && bPinned) return 1;
            if (aPinned && bPinned) return aIdx - bIdx;
            return (b.viewsCount || 0) - (a.viewsCount || 0);
        });
    }

    // ==========================================
    // PERSONAL CONTENT PINNING & GLOBAL BOOK ORDERING
    // ==========================================
    _getContentPinStorageKey() {
        try {
            const rawUser = localStorage.getItem('parwarda_cf_user') || localStorage.getItem('parwarda_user');
            if (rawUser) {
                const u = JSON.parse(rawUser);
                if (u && u.id !== undefined && u.id !== null && String(u.id).trim()) {
                    return `${this.STORAGE_KEY_PINNED_CONTENT}_${String(u.id).trim()}`;
                }
            }
        } catch (e) {}
        return `${this.STORAGE_KEY_PINNED_CONTENT}_guest`;
    }

    getPinnedContentIds() {
        try {
            const scopedKey = this._getContentPinStorageKey();
            const raw = localStorage.getItem(scopedKey);
            if (raw !== null) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) return parsed.map(String).filter(Boolean);
            }
            const fallbackRaw = localStorage.getItem(this.STORAGE_KEY_PINNED_CONTENT);
            const fallbackParsed = fallbackRaw ? JSON.parse(fallbackRaw) : [];
            return Array.isArray(fallbackParsed) ? fallbackParsed.map(String).filter(Boolean) : [];
        } catch (e) {
            return [];
        }
    }

    setPinnedContentIds(idsArray, options = {}) {
        const normalized = Array.isArray(idsArray)
            ? Array.from(new Set(idsArray.map(String).filter(Boolean)))
            : [];
        const scopedKey = this._getContentPinStorageKey();
        try {
            localStorage.setItem(scopedKey, JSON.stringify(normalized));
            localStorage.setItem(this.STORAGE_KEY_PINNED_CONTENT, JSON.stringify(normalized));
        } catch (e) {}
        if (options.syncServer !== false) {
            this.syncUserPreferencesToCloud({ pinnedContentIds: normalized });
        }
        try {
            window.dispatchEvent(new CustomEvent('contentPinChanged', {
                detail: { pinnedIds: normalized }
            }));
        } catch (e) {}
        return normalized;
    }

    isContentItemPinned(itemId) {
        if (!itemId) return false;
        return this.getPinnedContentIds().includes(String(itemId));
    }

    togglePinContentItem(itemId) {
        if (!itemId) return { pinned: false, pinnedIds: [] };
        const idStr = String(itemId);
        const prev = this.getPinnedContentIds();
        const already = prev.includes(idStr);
        const pinnedIds = already
            ? prev.filter(id => id !== idStr)
            : [idStr, ...prev.filter(id => id !== idStr)];
        const pinned = !already;
        this.setPinnedContentIds(pinnedIds, { syncServer: true });
        return { pinned, pinnedIds };
    }

    getAllCurriculumOrders() {
        try {
            const raw = localStorage.getItem(this.STORAGE_KEY_SUBJECT_ORDERS);
            const parsed = raw ? JSON.parse(raw) : {};
            return (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? parsed : {};
        } catch (e) {
            return {};
        }
    }

    getCurriculumOrder(scopeKey, fallbackKeys = []) {
        const all = this.getAllCurriculumOrders();
        const candidates = [scopeKey, ...(Array.isArray(fallbackKeys) ? fallbackKeys : [])].filter(Boolean).map(String);
        for (const k of candidates) {
            const entry = all[k];
            if (entry && Array.isArray(entry.orderedIds) && entry.orderedIds.length > 0) {
                return entry;
            }
        }
        return { scopeKey: String(scopeKey || ''), orderedIds: [], updatedAt: 0, updatedBy: '' };
    }

    async saveCurriculumOrder(scopeKey, orderedIds, meta = {}) {
        const cleanKey = String(scopeKey || '').trim();
        if (!cleanKey) return false;
        const cleanIds = Array.isArray(orderedIds)
            ? Array.from(new Set(orderedIds.map(String).filter(Boolean)))
            : [];
        const now = Date.now();
        const record = {
            scopeKey: cleanKey,
            orderedIds: cleanIds,
            updatedAt: now,
            updatedBy: String(meta.updatedBy || ''),
            section: String(meta.section || ''),
            subject: String(meta.subject || ''),
            grade: String(meta.grade || '')
        };

        const all = this.getAllCurriculumOrders();
        all[cleanKey] = record;
        const extraKeys = Array.isArray(meta.alsoSaveKeys) ? meta.alsoSaveKeys.filter(Boolean).map(String) : [];
        extraKeys.forEach(ek => {
            all[ek] = Object.assign({}, record, { scopeKey: ek });
        });
        this.safeSetItem(this.STORAGE_KEY_SUBJECT_ORDERS, JSON.stringify(all));

        // Stamp sortOrder onto matching local items for consistency across views
        const idxMap = new Map(cleanIds.map((id, i) => [id, i]));
        [
            this.STORAGE_KEY_VIDEOS,
            this.STORAGE_KEY_MALZAMAS,
            this.STORAGE_KEY_QUIZZES,
            this.STORAGE_KEY_FLASHCARDS,
            'tp_subject_summaries_v1'
        ].forEach(storageKey => {
            try {
                const raw = localStorage.getItem(storageKey);
                if (!raw) return;
                const arr = JSON.parse(raw);
                if (!Array.isArray(arr)) return;
                let touched = false;
                const next = arr.map(it => {
                    if (it && idxMap.has(String(it.id))) {
                        touched = true;
                        return Object.assign({}, it, { sortOrder: idxMap.get(String(it.id)) });
                    }
                    return it;
                });
                if (touched) this.safeSetItem(storageKey, JSON.stringify(next));
            } catch (e) {}
        });

        try {
            const rawCs = localStorage.getItem('tp_custom_section_items_v1');
            if (rawCs) {
                const csMap = JSON.parse(rawCs);
                if (csMap && typeof csMap === 'object') {
                    let csTouched = false;
                    Object.keys(csMap).forEach(sid => {
                        if (!Array.isArray(csMap[sid])) return;
                        csMap[sid] = csMap[sid].map(it => {
                            if (it && idxMap.has(String(it.id))) {
                                csTouched = true;
                                return Object.assign({}, it, { sortOrder: idxMap.get(String(it.id)) });
                            }
                            return it;
                        });
                    });
                    if (csTouched) this.safeSetItem('tp_custom_section_items_v1', JSON.stringify(csMap));
                }
            }
        } catch (e) {}

        // Push globally to CloudflareDB (publicly readable by all students & teachers)
        if (typeof window !== 'undefined' && window.CloudflareDB) {
            try {
                await window.CloudflareDB.collection('subject_orders').doc(cleanKey).set(record, { merge: true }).catch(() => {});
                for (const ek of extraKeys) {
                    await window.CloudflareDB.collection('subject_orders').doc(ek).set(
                        Object.assign({}, record, { scopeKey: ek }),
                        { merge: true }
                    ).catch(() => {});
                }
            } catch (e) {}
        }

        try {
            window.dispatchEvent(new CustomEvent('educational-content-changed', {
                detail: { type: 'subject-order-saved', scopeKey: cleanKey }
            }));
        } catch (e) {}
        return true;
    }

    normalizeDigitsForSort(str) {
        return String(str || '')
            .replace(/[\u0660-\u0669]/g, ch => String(ch.charCodeAt(0) - 0x0660))
            .replace(/[\u06F0-\u06F9]/g, ch => String(ch.charCodeAt(0) - 0x06F0))
            .replace(/\s+/g, ' ')
            .trim();
    }

    cleanOrderChapterText(str) {
        return this.normalizeDigitsForSort(
            String(str || '').replace(/\[\[(section|branch):[^\]]*\]\]/gi, '')
        );
    }

    naturalCompareStrings(a, b) {
        const sa = this.normalizeDigitsForSort(a).toLowerCase();
        const sb = this.normalizeDigitsForSort(b).toLowerCase();
        if (sa === sb) return 0;
        const pa = sa.match(/(\d+|\D+)/g) || [];
        const pb = sb.match(/(\d+|\D+)/g) || [];
        const len = Math.min(pa.length, pb.length);
        for (let i = 0; i < len; i++) {
            const xa = pa[i];
            const xb = pb[i];
            if (xa === xb) continue;
            const na = /^\d+$/.test(xa) ? Number(xa) : NaN;
            const nb = /^\d+$/.test(xb) ? Number(xb) : NaN;
            if (!Number.isNaN(na) && !Number.isNaN(nb)) {
                if (na !== nb) return na - nb;
            } else {
                const cmp = xa.localeCompare(xb);
                if (cmp !== 0) return cmp;
            }
        }
        return pa.length - pb.length;
    }

    getItemSortTimestamp(item) {
        if (!item) return 0;
        const raw = item.createdAt !== undefined ? item.createdAt : (item.created_at !== undefined ? item.created_at : 0);
        if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
        if (raw && typeof raw === 'object' && typeof raw.seconds === 'number') return raw.seconds * 1000;
        if (raw && typeof raw === 'object' && typeof raw.ms === 'number') return raw.ms;
        const parsed = Date.parse(String(raw || ''));
        return Number.isFinite(parsed) ? parsed : 0;
    }

    sortContentItems(items, options = {}) {
        const list = Array.isArray(items) ? [...items] : [];
        if (list.length <= 1) return list;

        const sortMode = ['book', 'newest', 'oldest'].includes(options.sortMode) ? options.sortMode : 'book';
        const ignorePins = Boolean(options.ignorePins);
        const pinnedIds = ignorePins ? [] : (Array.isArray(options.pinnedIds) ? options.pinnedIds.map(String) : this.getPinnedContentIds());
        const pinIndex = new Map(pinnedIds.map((id, i) => [id, i]));

        let savedOrderIds = [];
        if (sortMode === 'book' && options.scopeKey) {
            const entry = this.getCurriculumOrder(options.scopeKey, options.fallbackScopeKeys || []);
            if (entry && Array.isArray(entry.orderedIds)) {
                savedOrderIds = entry.orderedIds.map(String);
            }
        }
        const savedIndex = new Map(savedOrderIds.map((id, i) => [id, i]));

        return list.sort((a, b) => {
            if (!ignorePins) {
                const aPin = pinIndex.has(String(a.id)) ? pinIndex.get(String(a.id)) : -1;
                const bPin = pinIndex.has(String(b.id)) ? pinIndex.get(String(b.id)) : -1;
                if (aPin !== -1 && bPin === -1) return -1;
                if (aPin === -1 && bPin !== -1) return 1;
                if (aPin !== -1 && bPin !== -1 && aPin !== bPin) return aPin - bPin;
            }

            if (sortMode === 'newest') {
                const ta = this.getItemSortTimestamp(a);
                const tb = this.getItemSortTimestamp(b);
                if (tb !== ta) return tb - ta;
                return this.naturalCompareStrings(a.title || a.front || a.question || '', b.title || b.front || b.question || '');
            }

            if (sortMode === 'oldest') {
                const ta = this.getItemSortTimestamp(a);
                const tb = this.getItemSortTimestamp(b);
                if (ta !== tb) return ta - tb;
                return this.naturalCompareStrings(a.title || a.front || a.question || '', b.title || b.front || b.question || '');
            }

            // 'book' mode: Teacher/Admin saved curriculum order first, then chapter-by-chapter natural sequence
            const aIdx = savedIndex.has(String(a.id)) ? savedIndex.get(String(a.id)) : -1;
            const bIdx = savedIndex.has(String(b.id)) ? savedIndex.get(String(b.id)) : -1;
            if (aIdx !== -1 && bIdx !== -1) return aIdx - bIdx;
            if (aIdx !== -1 && bIdx === -1) return -1;
            if (aIdx === -1 && bIdx !== -1) return 1;

            const chA = this.cleanOrderChapterText(a.chapter || '');
            const chB = this.cleanOrderChapterText(b.chapter || '');
            if (chA && !chB) return -1;
            if (!chA && chB) return 1;
            if (chA && chB && chA !== chB) {
                const chCmp = this.naturalCompareStrings(chA, chB);
                if (chCmp !== 0) return chCmp;
            }

            const titleA = a.title || a.front || a.question || '';
            const titleB = b.title || b.front || b.question || '';
            const titleCmp = this.naturalCompareStrings(titleA, titleB);
            if (titleCmp !== 0) return titleCmp;

            return this.getItemSortTimestamp(a) - this.getItemSortTimestamp(b);
        });
    }

    // Teacher Management
    normalizeSocialLinks(raw) {
        const src = (raw && typeof raw === 'object' && !Array.isArray(raw)) ? raw : {};
        const keys = ['facebook', 'instagram', 'snapchat', 'whatsapp', 'viber', 'tiktok', 'twitter', 'telegram', 'youtube', 'website'];
        const out = {};
        keys.forEach((k) => {
            const val = String(src[k] || '').trim();
            if (!val) return;
            if (/^(javascript|data|vbscript):/i.test(val)) return;
            out[k] = val.slice(0, 300);
        });
        return out;
    }

    resolveSocialHref(platform, rawVal) {
        const val = String(rawVal || '').trim();
        if (!val || /^(javascript|data|vbscript):/i.test(val)) return '';
        const cleanHandle = (s) => s.replace(/^@+/, '').replace(/^\/+|\/+$/g, '').trim();
        if (platform === 'whatsapp') {
            if (/^https?:\/\//i.test(val)) return val;
            if (/^whatsapp:\/\//i.test(val)) return val;
            let digits = val.replace(/[^\d+]/g, '');
            if (!digits) return '';
            if (digits.startsWith('00')) digits = digits.slice(2);
            else if (digits.startsWith('+')) digits = digits.slice(1);
            else if (digits.startsWith('07') && digits.length === 11) digits = '964' + digits.slice(1);
            else if (digits.startsWith('0') && digits.length >= 10) digits = '964' + digits.slice(1);
            return digits ? `https://wa.me/${digits}` : '';
        }
        if (platform === 'viber') {
            if (/^(viber:|https?:\/\/)/i.test(val)) return val;
            let digits = val.replace(/[^\d+]/g, '');
            if (!digits) return '';
            if (digits.startsWith('00')) digits = '+' + digits.slice(2);
            else if (digits.startsWith('07') && digits.length === 11) digits = '+964' + digits.slice(1);
            else if (digits.startsWith('0') && digits.length >= 10) digits = '+964' + digits.slice(1);
            else if (!digits.startsWith('+')) digits = '+' + digits;
            return digits.length > 4 ? `viber://chat?number=${encodeURIComponent(digits)}` : '';
        }
        if (/^https?:\/\//i.test(val)) return val;
        if (/^[a-z0-9.-]+\.[a-z]{2,}(\/|$)/i.test(val)) return `https://${val}`;
        const h = cleanHandle(val);
        if (!h) return '';
        switch (platform) {
            case 'facebook': return `https://www.facebook.com/${encodeURIComponent(h)}`;
            case 'instagram': return `https://www.instagram.com/${encodeURIComponent(h)}/`;
            case 'snapchat': return `https://www.snapchat.com/add/${encodeURIComponent(h)}`;
            case 'tiktok': return `https://www.tiktok.com/@${encodeURIComponent(h)}`;
            case 'twitter': return `https://x.com/${encodeURIComponent(h)}`;
            case 'telegram': return `https://t.me/${encodeURIComponent(h)}`;
            case 'youtube': return val.startsWith('@') ? `https://www.youtube.com/@${encodeURIComponent(h)}` : `https://www.youtube.com/@${encodeURIComponent(h)}`;
            case 'website': return `https://${val}`;
            default: return '';
        }
    }

    getSocialPlatformsMeta() {
        return [
            { key: 'facebook', label: 'Facebook', icon: 'fab fa-facebook-f', bg: '#1877F2', fg: '#ffffff' },
            { key: 'instagram', label: 'Instagram', icon: 'fab fa-instagram', bg: 'linear-gradient(135deg, #f58529, #dd2a7b, #8134af)', fg: '#ffffff' },
            { key: 'snapchat', label: 'Snapchat', icon: 'fab fa-snapchat', bg: '#FFFC00', fg: '#111827' },
            { key: 'whatsapp', label: 'WhatsApp', icon: 'fab fa-whatsapp', bg: '#25D366', fg: '#ffffff' },
            { key: 'viber', label: 'Viber', icon: 'fab fa-viber', bg: '#7360F2', fg: '#ffffff' },
            { key: 'tiktok', label: 'TikTok', icon: 'fab fa-tiktok', bg: '#0f172a', fg: '#ffffff' },
            { key: 'twitter', label: 'X / Twitter', icon: 'fab fa-twitter', bg: '#1DA1F2', fg: '#ffffff' },
            { key: 'telegram', label: 'Telegram', icon: 'fab fa-telegram-plane', bg: '#26A5E4', fg: '#ffffff' },
            { key: 'youtube', label: 'YouTube', icon: 'fab fa-youtube', bg: '#FF0000', fg: '#ffffff' },
            { key: 'website', label: 'Website', icon: 'fas fa-globe', bg: '#2563eb', fg: '#ffffff' }
        ];
    }

    renderTeacherSocialIconsHtml(teacherOrLinks, size = 40) {
        const rawLinks = (teacherOrLinks && teacherOrLinks.socialLinks) ? teacherOrLinks.socialLinks : (teacherOrLinks || {});
        const links = this.normalizeSocialLinks(rawLinks);
        const metas = this.getSocialPlatformsMeta();
        const px = Math.max(32, Number(size) || 40);
        const iconFs = Math.round(px * 0.44);
        const buttons = [];
        metas.forEach((m) => {
            const rawVal = links[m.key];
            if (!rawVal) return;
            const href = this.resolveSocialHref(m.key, rawVal);
            if (!href) return;
            const safeHref = href.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
            buttons.push(
                `<a href="${safeHref}" target="_blank" rel="noopener noreferrer" class="teacher-social-icon-link" data-platform="${m.key}" title="${m.label}" aria-label="${m.label}" onclick="event.stopPropagation();" style="width:${px}px;height:${px}px;border-radius:12px;background:${m.bg};color:${m.fg};display:inline-flex;align-items:center;justify-content:center;font-size:${iconFs}px;text-decoration:none;flex-shrink:0;box-shadow:0 3px 10px rgba(15,23,42,0.14);transition:transform 0.18s ease, box-shadow 0.18s ease;"><i class="${m.icon}"></i></a>`
            );
        });
        return buttons.join('');
    }

    getTeacherProfileUrl(teacherOrId) {
        let key = '';
        if (teacherOrId && typeof teacherOrId === 'object') {
            key = teacherOrId.id || teacherOrId.cfUserId || teacherOrId.username || '';
        } else {
            key = String(teacherOrId || '').trim();
        }
        const rel = key ? `teacher-profile.html?teacher=${encodeURIComponent(String(key))}` : 'teacher-profile.html';
        try {
            if (typeof window !== 'undefined' && window.location && window.location.href && !window.location.href.startsWith('about:')) {
                return new URL(rel, window.location.href).toString();
            }
        } catch (e) {}
        return rel;
    }

    mergeTeacherAliases(list) {
        if (!Array.isArray(list)) return [];
        const mainMap = new Map();
        const aliasEntries = [];
        list.forEach((t) => {
            if (!t || typeof t !== 'object') return;
            if (t.aliasForTeacherId) {
                aliasEntries.push(t);
            } else {
                mainMap.set(String(t.id), { ...t });
            }
        });
        aliasEntries.forEach((al) => {
            const targetId = String(al.aliasForTeacherId);
            const target = mainMap.get(targetId);
            if (!target) {
                const clean = { ...al };
                delete clean.aliasForTeacherId;
                mainMap.set(String(clean.id), clean);
                return;
            }
            const alTs = Number(al.updatedAt) || 0;
            const tgTs = Number(target.updatedAt) || 0;
            if (alTs >= tgTs) {
                if (al.name) target.name = al.name;
                if (al.subject) target.subject = al.subject;
                if (al.phone !== undefined) target.phone = al.phone;
                if (al.bio !== undefined) target.bio = al.bio;
                if (al.lang) target.lang = al.lang;
                if (al.avatar) target.avatar = al.avatar;
                if (al.socialLinks && typeof al.socialLinks === 'object') {
                    target.socialLinks = this.normalizeSocialLinks(al.socialLinks);
                }
                target.updatedAt = alTs;
            } else if ((!target.socialLinks || Object.keys(target.socialLinks).length === 0) && al.socialLinks) {
                target.socialLinks = this.normalizeSocialLinks(al.socialLinks);
            }
        });
        return Array.from(mainMap.values());
    }

    getAllTeachers(filterLang = null) {
        try {
            let list = JSON.parse(localStorage.getItem(this.STORAGE_KEY_TEACHERS) || '[]');
            if (!Array.isArray(list) || list.length === 0) {
                list = DEFAULT_TEACHERS.slice();
            }
            list = list.filter(t => !this.isPurgedDemoOrDeletedTeacher(t));
            list = this.mergeTeacherAliases(list);
            if (filterLang) {
                const targetLang = this.normalizeLangCode(filterLang, 'ku_ba');
                list = list.filter(t => this.normalizeLangCode(t.lang || t.dialect, 'ku_ba') === targetLang);
            }
            return this.sortTeachersWithPins(list);
        } catch (e) {
            return DEFAULT_TEACHERS.slice();
        }
    }

    getTeacherById(id) {
        const key = String(id || '').trim();
        if (!key) return null;
        const teachers = this.getAllTeachers();
        return teachers.find(t =>
            String(t.id) === key ||
            (t.cfUserId && String(t.cfUserId) === key) ||
            (t.username && String(t.username).toLowerCase() === key.toLowerCase())
        ) || null;
    }

    getPendingTeachers() {
        return this.getAllTeachers().filter(t => t.status === 'pending');
    }

    approveTeacher(teacherId, overrides = null) {
        const teachers = this.getAllTeachers();
        const idx = teachers.findIndex(t => t.id === teacherId);
        if (idx >= 0) {
            teachers[idx].status = 'approved';
            teachers[idx].approvedAt = Date.now();
            if (overrides && typeof overrides === 'object') {
                if (overrides.institutionType !== undefined) teachers[idx].institutionType = overrides.institutionType;
                if (Array.isArray(overrides.grades)) teachers[idx].grades = overrides.grades.map(String);
                if (Array.isArray(overrides.departments)) teachers[idx].departments = overrides.departments.map(String);
                if (Array.isArray(overrides.stages)) teachers[idx].stages = overrides.stages.map(String);
                if (overrides.canAddDeptSubjects !== undefined) teachers[idx].canAddDeptSubjects = Boolean(overrides.canAddDeptSubjects);
                if (overrides.autoPublish !== undefined) teachers[idx].autoPublish = Boolean(overrides.autoPublish);
            }
            if (teachers[idx].canAddDeptSubjects === undefined) {
                teachers[idx].canAddDeptSubjects = true;
            }
            if (teachers[idx].autoPublish === undefined) {
                teachers[idx].autoPublish = false;
            }
            this.safeSetItem(this.STORAGE_KEY_TEACHERS, JSON.stringify(teachers));
            const cur = this.getCurrentTeacher();
            if (cur && cur.id === teacherId) {
                this.setCurrentTeacher(teachers[idx]);
            }
            if (typeof window !== 'undefined' && window.CloudflareDB && this.cloudToken()) {
                try {
                    const patch = {
                        status: 'approved',
                        approvedAt: Date.now(),
                        institutionType: teachers[idx].institutionType || 'school',
                        grades: teachers[idx].grades || [],
                        departments: teachers[idx].departments || [],
                        stages: teachers[idx].stages || [],
                        canAddDeptSubjects: teachers[idx].canAddDeptSubjects !== false,
                        autoPublish: Boolean(teachers[idx].autoPublish)
                    };
                    window.CloudflareDB.collection('teachers').doc(teacherId).set(patch, { merge: true }).catch(() => {});
                } catch (e) {}
            }
            window.dispatchEvent(new CustomEvent('teachersUpdated', { detail: { teachers, updatedTeacher: teachers[idx] } }));
            return teachers[idx];
        }
        return null;
    }

    updateTeacherPermissions(teacherId, permData = {}) {
        const teachers = this.getAllTeachers();
        const idx = teachers.findIndex(t => t.id === teacherId);
        if (idx >= 0) {
            if (permData.institutionType !== undefined) teachers[idx].institutionType = permData.institutionType;
            if (Array.isArray(permData.grades)) teachers[idx].grades = permData.grades.map(String);
            if (Array.isArray(permData.departments)) teachers[idx].departments = permData.departments.map(String);
            if (Array.isArray(permData.stages)) teachers[idx].stages = permData.stages.map(String);
            if (permData.canAddDeptSubjects !== undefined) teachers[idx].canAddDeptSubjects = Boolean(permData.canAddDeptSubjects);
            if (permData.autoPublish !== undefined) teachers[idx].autoPublish = Boolean(permData.autoPublish);
            if (permData.status) teachers[idx].status = permData.status;
            if (permData.subject !== undefined) teachers[idx].subject = permData.subject;
            teachers[idx].updatedAt = Date.now();
            this.safeSetItem(this.STORAGE_KEY_TEACHERS, JSON.stringify(teachers));
            const cur = this.getCurrentTeacher();
            if (cur && cur.id === teacherId) {
                this.setCurrentTeacher(teachers[idx]);
            }
            if (typeof window !== 'undefined' && window.CloudflareDB && this.cloudToken()) {
                try {
                    window.CloudflareDB.collection('teachers').doc(teacherId).set({
                        institutionType: teachers[idx].institutionType || 'school',
                        grades: teachers[idx].grades || [],
                        departments: teachers[idx].departments || [],
                        stages: teachers[idx].stages || [],
                        canAddDeptSubjects: teachers[idx].canAddDeptSubjects !== false,
                        autoPublish: Boolean(teachers[idx].autoPublish),
                        status: teachers[idx].status || 'approved',
                        subject: teachers[idx].subject || '',
                        updatedAt: Date.now()
                    }, { merge: true }).catch(() => {});
                } catch (e) {}
            }
            window.dispatchEvent(new CustomEvent('teachersUpdated', { detail: { teachers, updatedTeacher: teachers[idx] } }));
            return teachers[idx];
        }
        return null;
    }

    rejectTeacher(teacherId) {
        const teachers = this.getAllTeachers();
        const idx = teachers.findIndex(t => t.id === teacherId);
        if (idx >= 0) {
            teachers[idx].status = 'rejected';
            this.safeSetItem(this.STORAGE_KEY_TEACHERS, JSON.stringify(teachers));
            const cur = this.getCurrentTeacher();
            if (cur && cur.id === teacherId) {
                this.setCurrentTeacher(teachers[idx]);
            }
            if (typeof window !== 'undefined' && window.CloudflareDB && this.cloudToken()) {
                try {
                    window.CloudflareDB.collection('teachers').doc(teacherId).set({ status: 'rejected' }, { merge: true }).catch(() => {});
                } catch (e) {}
            }
            window.dispatchEvent(new CustomEvent('teachersUpdated', { detail: { teachers } }));
            return teachers[idx];
        }
        return null;
    }

    saveTeacher(teacherData) {
        const teachers = this.getAllTeachers();
        const existingIndex = teachers.findIndex(t =>
            t.id === teacherData.id ||
            (teacherData.cfUserId && t.cfUserId && String(t.cfUserId) === String(teacherData.cfUserId)) ||
            (teacherData.username && t.username && String(t.username).toLowerCase() === String(teacherData.username).toLowerCase()) ||
            (teacherData.email && t.email && t.email.toLowerCase() === teacherData.email.toLowerCase())
        );

        const cfNow = (typeof window !== 'undefined' && window.CloudflareLessons && typeof window.CloudflareLessons.getCurrentUser === 'function')
            ? window.CloudflareLessons.getCurrentUser()
            : null;
        const normArr = (v, fallback) => Array.isArray(v) ? v.map(String).filter(Boolean) : fallback;
        let savedTeacher;
        if (existingIndex >= 0) {
            savedTeacher = { ...teachers[existingIndex], ...teacherData };
            savedTeacher.grades = normArr(teacherData.grades, teachers[existingIndex].grades || []);
            savedTeacher.departments = normArr(teacherData.departments, teachers[existingIndex].departments || []);
            savedTeacher.stages = normArr(teacherData.stages, teachers[existingIndex].stages || []);
            savedTeacher.institutionType = teacherData.institutionType || teachers[existingIndex].institutionType || (savedTeacher.departments.length > 0 && savedTeacher.grades.filter(g => g !== 'univ').length === 0 ? 'university' : 'school');
            if (teacherData.socialLinks !== undefined) {
                savedTeacher.socialLinks = this.normalizeSocialLinks(teacherData.socialLinks);
            } else {
                savedTeacher.socialLinks = this.normalizeSocialLinks(teachers[existingIndex].socialLinks);
            }
            savedTeacher.autoPublish = teacherData.autoPublish !== undefined ? Boolean(teacherData.autoPublish) : Boolean(teachers[existingIndex].autoPublish);
            const isSelfCfMatch = cfNow && cfNow.id && cfNow.role === 'teacher' && (!savedTeacher.username || !cfNow.username || String(savedTeacher.username).toLowerCase() === String(cfNow.username).toLowerCase());
            if (!savedTeacher.cfUserId && isSelfCfMatch) {
                savedTeacher.cfUserId = String(cfNow.id);
            }
            savedTeacher.updatedAt = Date.now();
            teachers[existingIndex] = savedTeacher;
        } else {
            const fallbackTeacherAvatar = (typeof window !== 'undefined' && window.AvatarPresets)
                ? window.AvatarPresets.getDefaultAvatar('teacher')
                : 'data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20120%20120%22%3E%3Ccircle%20cx%3D%2260%22%20cy%3D%2260%22%20r%3D%2260%22%20fill%3D%22%234338ca%22%2F%3E%3Cpolygon%20points%3D%2230%2C48%2060%2C34%2090%2C48%2060%2C62%22%20fill%3D%22%23ffffff%22%2F%3E%3Cpath%20d%3D%22M42%2056v16c0%207%2036%207%2036%200V56L60%2065z%22%20fill%3D%22%23e0e7ff%22%2F%3E%3C%2Fsvg%3E';
            const initDepts = normArr(teacherData.departments, []);
            const initGrades = normArr(teacherData.grades, initDepts.length > 0 ? ['univ'] : ['10', '11', '12']);
            const attachOwnCf = Boolean(cfNow && cfNow.role === 'teacher' && cfNow.id && !teacherData.id);
            savedTeacher = {
                id: teacherData.id || (attachOwnCf ? String(cfNow.id) : ('t_' + Date.now())),
                cfUserId: teacherData.cfUserId || (attachOwnCf ? String(cfNow.id) : ''),
                username: teacherData.username || (attachOwnCf && cfNow.username ? String(cfNow.username) : ''),
                name: teacherData.name,
                subject: teacherData.subject || 'کیمیا',
                email: teacherData.email || '',
                phone: teacherData.phone || '',
                bio: teacherData.bio || 'مامۆستایێ شارەزا',
                avatar: teacherData.avatar || fallbackTeacherAvatar,
                socialLinks: this.normalizeSocialLinks(teacherData.socialLinks),
                viewsCount: teacherData.viewsCount || 10,
                institutionType: teacherData.institutionType || (initDepts.length > 0 ? 'university' : 'school'),
                grades: initGrades,
                departments: initDepts,
                stages: normArr(teacherData.stages, []),
                canAddDeptSubjects: teacherData.canAddDeptSubjects !== undefined ? Boolean(teacherData.canAddDeptSubjects) : true,
                autoPublish: Boolean(teacherData.autoPublish),
                lang: teacherData.lang || this.getActiveLanguage(),
                status: teacherData.status || 'approved',
                createdAt: Date.now(),
                updatedAt: Date.now()
            };
            teachers.push(savedTeacher);
        }

        this.safeSetItem(this.STORAGE_KEY_TEACHERS, JSON.stringify(teachers));
        const activeCur = this.getCurrentTeacher();
        if (!cfNow || cfNow.role !== 'admin' || savedTeacher.id === 't_hussein' || (activeCur && activeCur.id === savedTeacher.id)) {
            this.setCurrentTeacher(savedTeacher);
        }

        if (typeof window !== 'undefined' && window.CloudflareDB && this.cloudToken()) {
            try {
                const remoteDoc = { ...savedTeacher };
                if (remoteDoc.avatar && remoteDoc.avatar.length > 200000) {
                    remoteDoc.avatar = '';
                }
                window.CloudflareDB.collection('teachers').doc(savedTeacher.id).set(remoteDoc, { merge: true }).catch(() => {
                    const cfUid = savedTeacher.cfUserId || (cfNow && cfNow.id ? String(cfNow.id) : '');
                    if (cfUid && String(cfUid) !== String(savedTeacher.id)) {
                        window.CloudflareDB.collection('teachers').doc(String(cfUid)).set({
                            ...remoteDoc,
                            id: String(cfUid),
                            aliasForTeacherId: savedTeacher.id
                        }, { merge: true }).catch(() => {});
                    }
                });
            } catch (e) {}
        }
        window.dispatchEvent(new CustomEvent('teachersUpdated', { detail: { teachers, updatedTeacher: savedTeacher } }));
        return savedTeacher;
    }

    isGenericAdminName(name) {
        const s = String(name || '').trim().toLowerCase();
        if (!s) return true;
        return [
            'admin',
            'super admin',
            'superadmin',
            'administrator',
            'ئەدمین',
            'ئەدمینێ گشتی',
            'ئەدمینی گشتی',
            'مدير',
            'المشرف',
            'المشرف العام',
            'مشرف',
            'ܡܕܒܪܢܐ',
            'ܡܕܒܪܢܐ ܓܘܢܝܐ'
        ].includes(s);
    }

    resolvePublishingTeacher(cfUserInput = null) {
        let cfUser = cfUserInput;
        if (!cfUser && typeof localStorage !== 'undefined') {
            try {
                cfUser = JSON.parse(localStorage.getItem('parwarda_cf_user') || localStorage.getItem('parwarda_user') || 'null');
            } catch (e) { cfUser = null; }
        }
        const teachers = this.getAllTeachers ? (this.getAllTeachers() || []) : [];
        const curTeacher = this.getCurrentTeacher ? this.getCurrentTeacher() : null;
        const primaryTeacher = (this.getTeacherById && this.getTeacherById('t_hussein')) || teachers.find(t => t && t.id === 't_hussein') || null;

        let matched = null;
        if (cfUser && typeof cfUser === 'object') {
            const uid = cfUser.id !== undefined && cfUser.id !== null ? String(cfUser.id) : '';
            const uname = cfUser.username ? String(cfUser.username).trim().toLowerCase() : '';
            matched = teachers.find(t =>
                (uid && (String(t.id || '') === uid || String(t.cfUserId || '') === uid)) ||
                (uname && ((t.username && String(t.username).trim().toLowerCase() === uname) || (t.email && String(t.email).trim().toLowerCase() === uname)))
            ) || null;
            if (!matched && (cfUser.role === 'admin' || uname === 'hussein' || uname === 'hussein23' || uname === 'admin')) {
                matched = primaryTeacher;
            }
        }
        if (!matched && curTeacher && curTeacher.id && curTeacher.id !== 'admin') {
            matched = this.getTeacherById(curTeacher.id) || curTeacher;
        }
        if (!matched && this.isCurrentUserSuperAdmin && this.isCurrentUserSuperAdmin()) {
            matched = primaryTeacher;
        }

        let storedProfile = null;
        try {
            storedProfile = JSON.parse(localStorage.getItem('app_user_profile') || 'null');
        } catch (e) {}

        const cfSettingsName = cfUser && cfUser.settings && cfUser.settings.teacherDisplayName ? cfUser.settings.teacherDisplayName : '';
        const candidates = [
            matched && matched.name,
            cfSettingsName,
            curTeacher && curTeacher.name,
            cfUser && cfUser.full_name,
            storedProfile && storedProfile.name,
            primaryTeacher && primaryTeacher.name
        ];
        let resolvedName = '';
        for (let i = 0; i < candidates.length; i++) {
            const c = String(candidates[i] || '').trim();
            if (c && !this.isGenericAdminName(c)) {
                resolvedName = c;
                break;
            }
        }
        if (!resolvedName) resolvedName = 'مامۆستا';

        const resolvedId = (matched && matched.id)
            || (curTeacher && curTeacher.id && String(curTeacher.id) !== 'admin' ? String(curTeacher.id) : '')
            || (primaryTeacher && primaryTeacher.id)
            || (cfUser && cfUser.id ? String(cfUser.id) : 't_hussein');

        return {
            id: String(resolvedId),
            name: resolvedName,
            teacher: matched || curTeacher || primaryTeacher || null
        };
    }

    normalizeContentTeacherFields(item) {
        if (!item || typeof item !== 'object') return item;
        const rawTid = item.teacherId !== undefined && item.teacherId !== null ? String(item.teacherId).trim() : '';
        const rawName = String(item.teacherName || item.author_name || '').trim();
        if (!this.isGenericAdminName(rawName) && rawTid && rawTid !== 'admin' && rawTid !== '0') {
            return item;
        }
        const teachers = this.getAllTeachers ? (this.getAllTeachers() || []) : [];
        let matched = null;
        if (rawTid && rawTid !== 'admin' && rawTid !== '0') {
            matched = teachers.find(t => String(t.id || '') === rawTid || String(t.cfUserId || '') === rawTid) || null;
        }
        if (!matched && (this.isGenericAdminName(rawName) || rawTid === 'admin' || rawTid === '0' || rawTid === 't_hussein')) {
            matched = (this.getTeacherById && this.getTeacherById('t_hussein')) || null;
        }
        const resolvedName = (!this.isGenericAdminName(rawName))
            ? rawName
            : ((matched && matched.name && !this.isGenericAdminName(matched.name)) ? matched.name : 'مامۆستا');
        const resolvedId = (matched && matched.id) ? matched.id : ((rawTid && rawTid !== 'admin' && rawTid !== '0') ? rawTid : 't_hussein');
        if (resolvedName === item.teacherName && resolvedId === item.teacherId) return item;
        return Object.assign({}, item, {
            teacherId: resolvedId,
            teacherName: resolvedName
        });
    }

    // Increment Teacher and Content View Count
    incrementViews(teacherId, contentId = null, contentType = null) {
        const teachers = this.getAllTeachers();
        const tIndex = teachers.findIndex(t => t.id === teacherId);
        if (tIndex >= 0) {
            teachers[tIndex].viewsCount = (teachers[tIndex].viewsCount || 0) + 1;
            this.safeSetItem(this.STORAGE_KEY_TEACHERS, JSON.stringify(teachers));

            if (typeof window !== 'undefined' && window.CloudflareDB && this.cloudToken()) {
                try {
                    window.CloudflareDB.collection('teachers').doc(teacherId).update({
                        viewsCount: window.CloudflareDB.FieldValue.increment(1)
                    }).catch(() => {});
                } catch(e) {}
            }
        }

        if (contentId && contentType) {
            let key = null;
            if (contentType === 'video') key = this.STORAGE_KEY_VIDEOS;
            else if (contentType === 'malzama') key = this.STORAGE_KEY_MALZAMAS;

            if (key) {
                try {
                    const items = JSON.parse(localStorage.getItem(key) || '[]');
                    const idx = items.findIndex(i => i.id === contentId);
                    if (idx >= 0) {
                        items[idx].views = (items[idx].views || 0) + 1;
                        localStorage.setItem(key, JSON.stringify(items));
                    }
                } catch (e) {}
            }
        }
    }

    // Get Teachers for Grade STRICTLY filtered by selected Language, Optional Subject, and Optional Dept/Stage
    // Pinned teachers always come FIRST, then sorted by views descending!
    getTeachersForGrade(gradeId, customLang = null, subjectKey = null, deptId = null, stage = null) {
        const targetLang = this.normalizeLangCode(customLang || this.getActiveLanguage(), 'ku_ba');
        let allTeachers = this.getAllTeachers().filter(t => this.matchesLangFilter(t.lang || t.dialect, targetLang) && t.status !== 'pending' && t.status !== 'rejected');

        const videos = this.getAllVideos(true, null, false, targetLang);
        const quizzes = this.getAllQuizzes(true, null, false, targetLang);
        const malzamas = this.getAllMalzamas(true, null, false, targetLang);
        const flashcards = this.getAllFlashcards(true, null, false, targetLang);

        const gradeTeachersMap = new Map();
        const isUnivDeptMode = String(gradeId) === 'univ' && deptId && deptId !== 'all';

        // 1. Teachers explicitly mapped to this grade (or department when in univ dept mode)
        allTeachers.forEach(t => {
            const tGrades = Array.isArray(t.grades) ? t.grades.map(String) : [];
            const tDepts = Array.isArray(t.departments) ? t.departments.map(String) : [];
            const tStages = Array.isArray(t.stages) ? t.stages.map(String) : [];

            let gradeMatches = false;
            if (isUnivDeptMode) {
                gradeMatches = tDepts.includes(String(deptId)) || tDepts.includes('all') || tGrades.includes('all');
                if (gradeMatches && stage && stage !== 'all' && tStages.length > 0 && !tStages.includes('all')) {
                    if (!tStages.includes(String(stage))) gradeMatches = false;
                }
            } else {
                gradeMatches = tGrades.includes(String(gradeId)) || tGrades.includes('all') || (String(gradeId) === 'univ' && tDepts.length > 0);
            }

            if (gradeMatches) {
                if (!subjectKey || subjectKey === 'all' || this.matchesSubject(t.subject, subjectKey, deptId)) {
                    gradeTeachersMap.set(t.id, t);
                }
            }
        });

        // 2. Teachers who published approved content (including lang === 'all') in this grade (+ dept/stage/subject)
        const checkContent = (item) => {
            if (String(item.grade) !== String(gradeId)) return;
            if (isUnivDeptMode && !this.matchesDepartmentAndStage(item, deptId, stage)) return;
            if (!subjectKey || subjectKey === 'all' || this.matchesSubject(item.subject, subjectKey, deptId)) {
                const teacher = this.getTeacherById(item.teacherId);
                if (teacher && teacher.status !== 'pending' && teacher.status !== 'rejected') {
                    gradeTeachersMap.set(teacher.id, teacher);
                } else if (!teacher && item.teacherId && item.teacherName) {
                    const fallbackTid = String(item.teacherId);
                    if (!gradeTeachersMap.has(fallbackTid)) {
                        gradeTeachersMap.set(fallbackTid, {
                            id: fallbackTid,
                            name: String(item.teacherName),
                            subject: item.subject || '',
                            lang: this.normalizeLangCode(item.lang || item.dialect, targetLang),
                            grades: [String(gradeId)],
                            status: 'approved',
                            viewsCount: 0
                        });
                    }
                }
            }
        };
        videos.forEach(checkContent);
        quizzes.forEach(checkContent);
        malzamas.forEach(checkContent);
        flashcards.forEach(checkContent);

        // Fallback: Only for non-university-dept views (never leak unrelated school teachers into specific univ depts)
        if (!isUnivDeptMode && gradeTeachersMap.size === 0 && subjectKey && subjectKey !== 'all') {
            allTeachers.forEach(t => {
                if (this.matchesSubject(t.subject, subjectKey, deptId)) {
                    gradeTeachersMap.set(t.id, t);
                }
            });
        }

        if (!isUnivDeptMode && gradeTeachersMap.size === 0 && (!subjectKey || subjectKey === 'all') && allTeachers.length > 0) {
            allTeachers.slice(0, 3).forEach(t => gradeTeachersMap.set(t.id, t));
        }

        // Return pinned teachers first, then sorted by student views descending
        return this.sortTeachersWithPins(Array.from(gradeTeachersMap.values()));
    }

    // ==========================================
    // CONTENT CRUD (VIDEOS, QUIZZES, MALZAMAS)
    // ==========================================
    getAllVideos(onlyApproved = false, teacherId = null, includeAdminPending = false, filterLang = null) {
        try {
            let videos = JSON.parse(localStorage.getItem(this.STORAGE_KEY_VIDEOS) || '[]');
            if (filterLang) {
                videos = videos.filter(v => this.matchesLangFilter(v.lang || v.dialect, filterLang));
            }
            if (onlyApproved) {
                videos = videos.filter(v => v.status === 'approved');
            } else if (teacherId) {
                videos = videos.filter(v => v.teacherId === teacherId);
            }
            return videos.map(v => this.normalizeContentTeacherFields(v)).sort((a, b) => (b.views || 0) - (a.views || 0));
        } catch (e) {
            return DEFAULT_VIDEOS;
        }
    }

    saveVideo(videoData) {
        const videos = JSON.parse(localStorage.getItem(this.STORAGE_KEY_VIDEOS) || '[]');
        const isSuperAdmin = this.isCurrentUserSuperAdmin();
        const activeLang = videoData.lang || this.getActiveLanguage();

        const existingIdx = videos.findIndex(v => v.id === videoData.id);
        const existing = existingIdx >= 0 ? videos[existingIdx] : null;
        const pubTeacher = this.resolvePublishingTeacher();
        const rawVideoTeacherId = (existing && existing.teacherId && existing.teacherId !== 'admin') ? existing.teacherId : videoData.teacherId;
        const rawVideoTeacherName = (existing && existing.teacherName && !this.isGenericAdminName(existing.teacherName))
            ? existing.teacherName
            : (!this.isGenericAdminName(videoData.teacherName) ? videoData.teacherName : pubTeacher.name);

        const newVideo = {
            id: videoData.id || ('v_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7)),
            teacherId: (rawVideoTeacherId && rawVideoTeacherId !== 'admin' && rawVideoTeacherId !== '0') ? String(rawVideoTeacherId) : pubTeacher.id,
            teacherName: rawVideoTeacherName,
            grade: String(videoData.grade),
            branch: ['10', '11', '12'].includes(String(videoData.grade)) ? this.normalizeBranchValue(videoData.branch) : '',
            departmentId: String(videoData.departmentId || videoData.dept || ''),
            stage: videoData.stage ? String(videoData.stage) : '',
            subject: videoData.subject || 'کیمیا',
            chapter: videoData.chapter || '',
            title: videoData.title,
            description: videoData.description !== undefined ? String(videoData.description) : (existing && existing.description ? String(existing.description) : ''),
            youtubeUrl: videoData.youtubeUrl,
            views: existing ? (existing.views || 0) : (videoData.views || 0),
            lang: activeLang,
            type: 'video',
            status: (isSuperAdmin || this.canAutoApprove()) ? 'approved' : (videoData.status || 'pending'),
            createdAt: existing ? (existing.createdAt || Date.now()) : (videoData.createdAt || Date.now()),
            updatedAt: Date.now()
        };

        if (existingIdx >= 0) {
            videos[existingIdx] = newVideo;
        } else {
            videos.unshift(newVideo);
        }

        localStorage.setItem(this.STORAGE_KEY_VIDEOS, JSON.stringify(videos));

        // Sync to Cloudflare D1
        if (typeof window !== 'undefined' && window.CloudflareDB && this.cloudToken()) {
            try {
                window.CloudflareDB.collection('educational_content').doc(newVideo.id).set({
                    ...newVideo,
                    type: 'video'
                }, { merge: true }).catch(err => console.warn('Cloudflare video sync:', err));
            } catch (e) {}
        }

        return newVideo;
    }

    getAllQuizzes(onlyApproved = false, teacherId = null, includeAdminPending = false, filterLang = null) {
        try {
            let quizzes = JSON.parse(localStorage.getItem(this.STORAGE_KEY_QUIZZES) || '[]');
            if (filterLang) {
                quizzes = quizzes.filter(q => this.matchesLangFilter(q.lang || q.dialect, filterLang));
            }
            if (onlyApproved) {
                quizzes = quizzes.filter(q => q.status === 'approved');
            } else if (teacherId) {
                quizzes = quizzes.filter(q => q.teacherId === teacherId);
            }
            return quizzes.map(q => this.normalizeContentTeacherFields(q)).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        } catch (e) {
            return DEFAULT_QUIZZES;
        }
    }

    saveQuiz(quizData) {
        const quizzes = JSON.parse(localStorage.getItem(this.STORAGE_KEY_QUIZZES) || '[]');
        const isSuperAdmin = this.isCurrentUserSuperAdmin();
        const activeLang = quizData.lang || this.getActiveLanguage();
        const pubTeacher = this.resolvePublishingTeacher();
        const resolvedQuizTid = (quizData.teacherId && quizData.teacherId !== 'admin' && quizData.teacherId !== '0') ? String(quizData.teacherId) : pubTeacher.id;
        const resolvedQuizTname = !this.isGenericAdminName(quizData.teacherName) ? String(quizData.teacherName).trim() : pubTeacher.name;

        const newQuiz = {
            id: quizData.id || ('q_' + Date.now() + '_' + Math.floor(Math.random() * 10000)),
            teacherId: resolvedQuizTid,
            teacherName: resolvedQuizTname,
            grade: String(quizData.grade || '12'),
            branch: ['10', '11', '12'].includes(String(quizData.grade || '12')) ? this.normalizeBranchValue(quizData.branch) : '',
            departmentId: String(quizData.departmentId || quizData.dept || ''),
            stage: quizData.stage ? String(quizData.stage) : '',
            subject: quizData.subject || 'کیمیا',
            chapter: quizData.chapter || '',
            title: String(quizData.title || quizData.question || 'پرسیار').slice(0, 250),
            question: quizData.question,
            options: quizData.options,
            correctIndex: quizData.correctIndex,
            explanation: quizData.explanation || '',
            difficulty: quizData.difficulty || 'ناوەند',
            lang: activeLang,
            type: 'quiz',
            status: (isSuperAdmin || this.canAutoApprove()) ? 'approved' : (quizData.status || 'pending'),
            createdAt: quizData.createdAt || Date.now()
        };

        const existingIdx = quizzes.findIndex(q => q.id === newQuiz.id);
        if (existingIdx >= 0) {
            quizzes[existingIdx] = newQuiz;
        } else {
            quizzes.unshift(newQuiz);
        }

        localStorage.setItem(this.STORAGE_KEY_QUIZZES, JSON.stringify(quizzes));

        // Sync to Cloudflare Worker (D1)
        this.cloudPush('quiz', newQuiz);

        // Sync to Cloudflare D1 collection
        if (typeof window !== 'undefined' && window.CloudflareDB && this.cloudToken()) {
            try {
                window.CloudflareDB.collection('educational_content').doc(newQuiz.id).set({
                    ...newQuiz,
                    title: String(newQuiz.title || newQuiz.question || 'Quiz').slice(0, 250),
                    type: 'quiz'
                }, { merge: true }).catch(err => console.warn('Cloudflare quiz sync:', err));
            } catch (e) {}
        }

        try {
            window.dispatchEvent(new CustomEvent('educational-content-changed', {
                detail: { id: newQuiz.id, type: 'quiz', status: newQuiz.status }
            }));
        } catch (e) {}

        return newQuiz;
    }

    saveQuizzesBatch(quizzesArray) {
        if (!Array.isArray(quizzesArray) || quizzesArray.length === 0) return [];
        const saved = [];
        const baseTs = Date.now();
        quizzesArray.forEach((item, idx) => {
            if (!item || !item.question) return;
            const res = this.saveQuiz({
                ...item,
                id: item.id || `q_${baseTs}_${idx}_${Math.floor(Math.random() * 1000)}`,
                createdAt: baseTs + idx
            });
            saved.push(res);
        });
        return saved;
    }

    // ==========================================
    // FLASHCARDS CRUD & BATCH SAVE
    // ==========================================
    getAllFlashcards(onlyApproved = false, teacherId = null, includeAdminPending = false, filterLang = null) {
        try {
            let cards = JSON.parse(localStorage.getItem(this.STORAGE_KEY_FLASHCARDS) || '[]');
            if (filterLang) {
                cards = cards.filter(c => this.matchesLangFilter(c.lang || c.dialect, filterLang));
            }
            if (onlyApproved) {
                cards = cards.filter(c => c.status === 'approved');
            } else if (teacherId) {
                cards = cards.filter(c => c.teacherId === teacherId);
            }
            return cards.map(c => this.normalizeContentTeacherFields(c)).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        } catch (e) {
            return DEFAULT_FLASHCARDS;
        }
    }

    saveFlashcard(cardData) {
        const cards = JSON.parse(localStorage.getItem(this.STORAGE_KEY_FLASHCARDS) || '[]');
        const isSuperAdmin = this.isCurrentUserSuperAdmin();
        const activeLang = cardData.lang || this.getActiveLanguage();
        const frontText = String(cardData.front || '').trim();
        const backText = String(cardData.back || '').trim();
        const pubTeacher = this.resolvePublishingTeacher();
        const resolvedCardTid = (cardData.teacherId && cardData.teacherId !== 'admin' && cardData.teacherId !== '0') ? String(cardData.teacherId) : pubTeacher.id;
        const resolvedCardTname = !this.isGenericAdminName(cardData.teacherName) ? String(cardData.teacherName).trim() : pubTeacher.name;

        const newCard = {
            id: cardData.id || ('fc_' + Date.now() + '_' + Math.floor(Math.random() * 10000)),
            teacherId: resolvedCardTid,
            teacherName: resolvedCardTname,
            grade: String(cardData.grade || '12'),
            branch: ['10', '11', '12'].includes(String(cardData.grade || '12')) ? this.normalizeBranchValue(cardData.branch) : '',
            departmentId: String(cardData.departmentId || cardData.dept || ''),
            stage: cardData.stage ? String(cardData.stage) : '',
            subject: cardData.subject || 'کیمیا',
            chapter: cardData.chapter || '',
            title: String(cardData.title || frontText || 'فلاش کارت').slice(0, 250),
            front: frontText,
            back: backText,
            hint: String(cardData.hint || '').trim(),
            lang: activeLang,
            type: 'flashcard',
            status: (isSuperAdmin || this.canAutoApprove()) ? 'approved' : (cardData.status || 'pending'),
            createdAt: cardData.createdAt || Date.now()
        };

        const existingIdx = cards.findIndex(c => c.id === newCard.id);
        if (existingIdx >= 0) {
            cards[existingIdx] = newCard;
        } else {
            cards.unshift(newCard);
        }

        localStorage.setItem(this.STORAGE_KEY_FLASHCARDS, JSON.stringify(cards));

        // Sync to Cloudflare Worker (D1)
        this.cloudPush('flashcard', newCard);

        if (typeof window !== 'undefined' && window.CloudflareDB && this.cloudToken()) {
            try {
                window.CloudflareDB.collection('educational_content').doc(newCard.id).set({
                    ...newCard,
                    title: String(newCard.title || newCard.front || 'Flashcard').slice(0, 250),
                    type: 'flashcard'
                }, { merge: true }).catch(err => console.warn('Cloudflare flashcard sync:', err));
            } catch (e) {}
        }

        try {
            window.dispatchEvent(new CustomEvent('educational-content-changed', {
                detail: { id: newCard.id, type: 'flashcard', status: newCard.status }
            }));
        } catch (e) {}

        return newCard;
    }

    saveFlashcardsBatch(cardsArray) {
        if (!Array.isArray(cardsArray) || cardsArray.length === 0) return [];
        const saved = [];
        const baseTs = Date.now();
        cardsArray.forEach((item, idx) => {
            if (!item || !item.front || !item.back) return;
            const res = this.saveFlashcard({
                ...item,
                id: item.id || `fc_${baseTs}_${idx}_${Math.floor(Math.random() * 1000)}`,
                createdAt: baseTs + idx
            });
            saved.push(res);
        });
        return saved;
    }

    getAllMalzamas(onlyApproved = false, teacherId = null, includeAdminPending = false, filterLang = null) {
        try {
            let malzamas = JSON.parse(localStorage.getItem(this.STORAGE_KEY_MALZAMAS) || '[]');
            if (filterLang) {
                malzamas = malzamas.filter(m => this.matchesLangFilter(m.lang || m.dialect, filterLang));
            }
            if (onlyApproved) {
                malzamas = malzamas.filter(m => m.status === 'approved');
            } else if (teacherId) {
                malzamas = malzamas.filter(m => m.teacherId === teacherId);
            }
            return malzamas.map(m => this.normalizeContentTeacherFields(m)).sort((a, b) => (b.views || 0) - (a.views || 0));
        } catch (e) {
            return DEFAULT_MALZAMAS;
        }
    }

    saveMalzama(malzamaData) {
        const malzamas = JSON.parse(localStorage.getItem(this.STORAGE_KEY_MALZAMAS) || '[]');
        const isSuperAdmin = this.isCurrentUserSuperAdmin();
        const activeLang = malzamaData.lang || this.getActiveLanguage();

        const existingIdx = malzamas.findIndex(m => m.id === malzamaData.id);
        const existing = existingIdx >= 0 ? malzamas[existingIdx] : null;
        const resolvedHtml = malzamaData.htmlContent || (malzamaData.fileType === 'html' ? (malzamaData.fileData || '') : (existing ? existing.htmlContent : ''));
        const pubTeacher = this.resolvePublishingTeacher();
        const rawMalzamaTid = (existing && existing.teacherId && existing.teacherId !== 'admin' && existing.teacherId !== '0')
            ? existing.teacherId
            : malzamaData.teacherId;
        const resolvedMalzamaTid = (rawMalzamaTid && rawMalzamaTid !== 'admin' && rawMalzamaTid !== '0')
            ? String(rawMalzamaTid)
            : pubTeacher.id;
        const resolvedMalzamaTname = (existing && existing.teacherName && !this.isGenericAdminName(existing.teacherName))
            ? existing.teacherName
            : (!this.isGenericAdminName(malzamaData.teacherName) ? String(malzamaData.teacherName).trim() : pubTeacher.name);
        const newMalzama = {
            id: malzamaData.id || 'm_' + Date.now(),
            teacherId: resolvedMalzamaTid,
            teacherName: resolvedMalzamaTname,
            grade: String(malzamaData.grade),
            branch: ['10', '11', '12'].includes(String(malzamaData.grade)) ? this.normalizeBranchValue(malzamaData.branch) : '',
            departmentId: String(malzamaData.departmentId || malzamaData.dept || ''),
            stage: malzamaData.stage ? String(malzamaData.stage) : '',
            subject: malzamaData.subject || 'کیمیا',
            chapter: malzamaData.chapter || '',
            title: malzamaData.title,
            fileType: malzamaData.fileType || (existing && existing.fileType) || 'pdf', // 'pptx', 'html', 'image', 'pdf'
            fileUrl: malzamaData.fileUrl !== undefined ? malzamaData.fileUrl : (existing ? existing.fileUrl : ''),
            fileName: malzamaData.fileName || (existing && existing.fileName) || 'file',
            fileSize: malzamaData.fileSize || (existing && existing.fileSize) || 'N/A',
            fileData: malzamaData.fileData !== undefined ? malzamaData.fileData : (existing ? existing.fileData : ''),
            htmlContent: resolvedHtml || '',
            description: malzamaData.description !== undefined ? malzamaData.description : (existing ? existing.description : ''),
            views: existing ? (existing.views || 0) : (malzamaData.views || 0),
            lang: activeLang,
            type: 'malzama',
            status: (isSuperAdmin || this.canAutoApprove()) ? 'approved' : (malzamaData.status || 'pending'),
            createdAt: existing ? (existing.createdAt || Date.now()) : (malzamaData.createdAt || Date.now()),
            updatedAt: Date.now()
        };

        if (existingIdx >= 0) {
            malzamas[existingIdx] = newMalzama;
        } else {
            malzamas.unshift(newMalzama);
        }

        try {
            localStorage.setItem(this.STORAGE_KEY_MALZAMAS, JSON.stringify(malzamas));
        } catch (storageErr) {
            console.warn('localStorage quota handling for malzama:', storageErr);
            // In case of quota error with large files, ensure essential htmlContent is kept
            try {
                const slimMalzamas = malzamas.map(m => {
                    if (m.fileData && m.fileData.length > 500000 && m.fileType !== 'html') {
                        return { ...m, fileData: '' };
                    }
                    return m;
                });
                localStorage.setItem(this.STORAGE_KEY_MALZAMAS, JSON.stringify(slimMalzamas));
            } catch (e) {}
        }

        // Sync to Cloudflare D1
        if (typeof window !== 'undefined' && window.CloudflareDB && this.cloudToken()) {
            try {
                const cfData = { ...newMalzama, type: 'malzama' };
                if (cfData.fileData && cfData.fileData.length > 200000) {
                    delete cfData.fileData;
                }
                window.CloudflareDB.collection('educational_content').doc(newMalzama.id).set(cfData, { merge: true }).catch(err => console.warn('Cloudflare malzama sync:', err));
            } catch (e) {}
        }

        return newMalzama;
    }

    // Resolves and decodes HTML content from an educational item with 100% fidelity and instant speed
    getHtmlContentFromItem(item) {
        if (!item) return '';
        // 1. Direct clean HTML string
        if (item.htmlContent && typeof item.htmlContent === 'string' && item.htmlContent.trim().length > 0) {
            if (item.htmlContent.includes('<') || item.htmlContent.includes('<!DOCTYPE') || item.htmlContent.includes('<html')) {
                return item.htmlContent;
            }
        }
        // 2. Check fileData (may be raw HTML or Base64 Data URL)
        const source = item.fileData || item.fileUrl || '';
        if (typeof source === 'string' && source.length > 0) {
            if (source.startsWith('data:') && source.includes(';base64,')) {
                try {
                    const b64 = source.split(';base64,')[1];
                    const binary = atob(b64);
                    const bytes = new Uint8Array(binary.length);
                    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
                    const decoded = new TextDecoder('utf-8').decode(bytes);
                    if (decoded && decoded.trim().length > 0) return decoded;
                } catch (e) {
                    console.warn('Base64 HTML decode fallback error:', e);
                }
            } else if (source.includes('<html') || source.includes('<!DOCTYPE') || source.includes('<body') || source.includes('<head') || source.includes('<div')) {
                return source;
            }
        }
        return item.htmlContent || '';
    }

    deleteContent(id, type) {
        let storageKey = null;
        if (type === 'video') storageKey = this.STORAGE_KEY_VIDEOS;
        else if (type === 'quiz') storageKey = this.STORAGE_KEY_QUIZZES;
        else if (type === 'malzama') storageKey = this.STORAGE_KEY_MALZAMAS;
        else if (type === 'flashcard') storageKey = this.STORAGE_KEY_FLASHCARDS;

        if (!storageKey) return false;

        try {
            const list = JSON.parse(localStorage.getItem(storageKey) || '[]');
            const filtered = list.filter(item => item.id !== id);
            localStorage.setItem(storageKey, JSON.stringify(filtered));
            if (type === 'quiz' || type === 'flashcard') this.cloudDelete(id, type);

            if (typeof window !== 'undefined' && window.CloudflareDB && this.cloudToken()) {
                window.CloudflareDB.collection('educational_content').doc(id).delete().catch(() => {});
            }
            try {
                window.dispatchEvent(new CustomEvent('educational-content-changed', {
                    detail: { id, type, status: 'deleted' }
                }));
            } catch (e) {}
            return true;
        } catch (e) {
            return false;
        }
    }

    // Google Drive Bulk Sync & Restore Helpers
    async backupAllToGoogleDrive() {
        if (!window.GoogleDriveService || !window.GoogleDriveService.getAccessToken()) {
            throw new Error('NOT_AUTHENTICATED');
        }
        const vids = this.getAllVideos(false, null, true);
        const qzs = this.getAllQuizzes(false, null, true);
        const mlzs = this.getAllMalzamas(false, null, true);
        const fcs = this.getAllFlashcards(false, null, true);
        let count = 0;
        for (const v of vids) {
            try {
                await window.GoogleDriveService.backupEducationalItem(v);
                count++;
            } catch (e) { console.warn(e); }
        }
        for (const q of qzs) {
            try {
                await window.GoogleDriveService.backupEducationalItem(q);
                count++;
            } catch (e) { console.warn(e); }
        }
        for (const m of mlzs) {
            try {
                await window.GoogleDriveService.backupEducationalItem(m);
                count++;
            } catch (e) { console.warn(e); }
        }
        for (const fc of fcs) {
            try {
                await window.GoogleDriveService.backupEducationalItem(fc);
                count++;
            } catch (e) { console.warn(e); }
        }
        return count;
    }

    // ==========================================
    // ADMIN APPROVAL WORKFLOW
    // ==========================================
    getPendingSubmissions() {
        const videos = JSON.parse(localStorage.getItem(this.STORAGE_KEY_VIDEOS) || '[]')
            .filter(v => v.status === 'pending')
            .map(v => ({ ...v, type: 'video' }));
        const quizzes = JSON.parse(localStorage.getItem(this.STORAGE_KEY_QUIZZES) || '[]')
            .filter(q => q.status === 'pending')
            .map(q => ({ ...q, type: 'quiz' }));
        const malzamas = JSON.parse(localStorage.getItem(this.STORAGE_KEY_MALZAMAS) || '[]')
            .filter(m => m.status === 'pending')
            .map(m => ({ ...m, type: 'malzama' }));
        const flashcards = JSON.parse(localStorage.getItem(this.STORAGE_KEY_FLASHCARDS) || '[]')
            .filter(c => c.status === 'pending')
            .map(c => ({ ...c, type: 'flashcard' }));

        const allPending = [...videos, ...quizzes, ...malzamas, ...flashcards].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        allPending.videos = videos;
        allPending.quizzes = quizzes;
        allPending.malzamas = malzamas;
        allPending.flashcards = flashcards;
        allPending.totalPending = allPending.length;
        return allPending;
    }

    getPendingSubmissionsCount() {
        const p = this.getPendingSubmissions();
        return p.length;
    }

    approveSubmission(id, type, approverLabel = null, aiModeration = null) {
        let storageKey = null;
        if (type === 'video') storageKey = this.STORAGE_KEY_VIDEOS;
        else if (type === 'quiz') storageKey = this.STORAGE_KEY_QUIZZES;
        else if (type === 'malzama') storageKey = this.STORAGE_KEY_MALZAMAS;
        else if (type === 'flashcard') storageKey = this.STORAGE_KEY_FLASHCARDS;

        if (!storageKey) return false;

        const list = JSON.parse(localStorage.getItem(storageKey) || '[]');
        const idx = list.findIndex(item => item.id === id);
        if (idx >= 0) {
            list[idx].status = 'approved';
            list[idx].approvedAt = Date.now();
            list[idx].approvedBy = approverLabel || SUPER_ADMIN_EMAIL;
            if (aiModeration && typeof aiModeration === 'object') {
                list[idx].aiModeration = aiModeration;
            }
            localStorage.setItem(storageKey, JSON.stringify(list));

            if (typeof window !== 'undefined' && window.CloudflareDB && this.cloudToken()) {
                try {
                    const patch = {
                        status: 'approved',
                        approvedAt: Date.now(),
                        approvedBy: list[idx].approvedBy
                    };
                    if (aiModeration && typeof aiModeration === 'object') patch.aiModeration = aiModeration;
                    window.CloudflareDB.collection('educational_content').doc(id).set(patch, { merge: true }).catch(() => {});
                } catch (e) {}
            }

            try {
                window.dispatchEvent(new CustomEvent('educational-content-changed', {
                    detail: { id, type, status: 'approved' }
                }));
            } catch (e) {}

            return true;
        }
        return false;
    }

    updateSubmissionAiModeration(id, type, aiModeration) {
        let storageKey = null;
        if (type === 'video') storageKey = this.STORAGE_KEY_VIDEOS;
        else if (type === 'quiz') storageKey = this.STORAGE_KEY_QUIZZES;
        else if (type === 'malzama') storageKey = this.STORAGE_KEY_MALZAMAS;
        else if (type === 'flashcard') storageKey = this.STORAGE_KEY_FLASHCARDS;

        if (!storageKey || !aiModeration) return false;
        const list = JSON.parse(localStorage.getItem(storageKey) || '[]');
        const idx = list.findIndex(item => item.id === id);
        if (idx >= 0) {
            list[idx].aiModeration = aiModeration;
            localStorage.setItem(storageKey, JSON.stringify(list));
            if (typeof window !== 'undefined' && window.CloudflareDB && this.cloudToken()) {
                try {
                    window.CloudflareDB.collection('educational_content').doc(id).set({ aiModeration }, { merge: true }).catch(() => {});
                } catch (e) {}
            }
            return true;
        }
        return false;
    }

    approveItem(id, type, approverLabel = null, aiModeration = null) {
        return this.approveSubmission(id, type, approverLabel, aiModeration);
    }

    rejectSubmission(id, type) {
        let storageKey = null;
        if (type === 'video') storageKey = this.STORAGE_KEY_VIDEOS;
        else if (type === 'quiz') storageKey = this.STORAGE_KEY_QUIZZES;
        else if (type === 'malzama') storageKey = this.STORAGE_KEY_MALZAMAS;
        else if (type === 'flashcard') storageKey = this.STORAGE_KEY_FLASHCARDS;

        if (!storageKey) return false;

        const list = JSON.parse(localStorage.getItem(storageKey) || '[]');
        const idx = list.findIndex(item => item.id === id);
        if (idx >= 0) {
            list[idx].status = 'rejected';
            list[idx].rejectedAt = Date.now();
            localStorage.setItem(storageKey, JSON.stringify(list));

            if (typeof window !== 'undefined' && window.CloudflareDB && this.cloudToken()) {
                try {
                    window.CloudflareDB.collection('educational_content').doc(id).set({
                        status: 'rejected',
                        rejectedAt: Date.now()
                    }, { merge: true }).catch(() => {});
                } catch (e) {}
            }

            try {
                window.dispatchEvent(new CustomEvent('educational-content-changed', {
                    detail: { id, type, status: 'rejected' }
                }));
            } catch (e) {}

            return true;
        }
        return false;
    }

    rejectItem(id, type) {
        return this.rejectSubmission(id, type);
    }

    deleteItem(id, type) {
        return this.deleteContent(id, type);
    }

    updateContent(type, id, updates = {}) {
        const normType = (type === 'ai_explanation' || type === 'ai_html' || type === 'exam_question') ? 'malzama' : String(type || '').toLowerCase();
        let storageKey = null;
        if (normType === 'video') storageKey = this.STORAGE_KEY_VIDEOS;
        else if (normType === 'quiz') storageKey = this.STORAGE_KEY_QUIZZES;
        else if (normType === 'malzama') storageKey = this.STORAGE_KEY_MALZAMAS;
        else if (normType === 'flashcard') storageKey = this.STORAGE_KEY_FLASHCARDS;

        if (!storageKey || !id) return null;

        let list = [];
        try { list = JSON.parse(localStorage.getItem(storageKey) || '[]') || []; } catch (e) { list = []; }
        const idx = list.findIndex(item => String(item.id) === String(id));
        if (idx < 0) return null;

        const existing = list[idx];
        const isSuperAdmin = this.isCurrentUserSuperAdmin() || Boolean(updates && updates.__isAdmin);
        const keepApproved = isSuperAdmin || this.canAutoApprove();
        const merged = {
            ...existing,
            ...updates,
            id: existing.id,
            teacherId: existing.teacherId,
            teacherName: existing.teacherName,
            views: existing.views || 0,
            createdAt: existing.createdAt || Date.now(),
            type: normType,
            status: keepApproved ? (updates.status || existing.status || 'approved') : 'pending',
            updatedAt: Date.now()
        };
        delete merged.__isAdmin;
        merged.branch = ['10', '11', '12'].includes(String(merged.grade || ''))
            ? this.normalizeBranchValue(merged.branch)
            : '';

        if (normType === 'quiz') {
            merged.title = String(merged.title || merged.question || 'پرسیار').slice(0, 250);
        } else if (normType === 'flashcard') {
            merged.title = String(merged.title || merged.front || 'فلاش کارت').slice(0, 250);
        } else if (normType === 'malzama') {
            merged.htmlContent = merged.htmlContent || (merged.fileType === 'html' ? (merged.fileData || '') : '');
        }

        list[idx] = merged;
        try {
            localStorage.setItem(storageKey, JSON.stringify(list));
        } catch (storageErr) {
            if (normType === 'malzama') {
                try {
                    const slim = list.map(m => (m.fileData && m.fileData.length > 500000 && m.fileType !== 'html') ? { ...m, fileData: '' } : m);
                    localStorage.setItem(storageKey, JSON.stringify(slim));
                } catch (e) {}
            }
        }

        // Cloud D1 sync
        if (normType === 'quiz' || normType === 'flashcard') {
            this.cloudUpdate(normType, merged);
        } else {
            this.cloudUpdate(normType, merged);
        }

        // Cloudflare D1 collection sync
        if (typeof window !== 'undefined' && window.CloudflareDB && this.cloudToken()) {
            try {
                const cfData = { ...merged, type: normType };
                if (cfData.fileData && cfData.fileData.length > 200000) delete cfData.fileData;
                window.CloudflareDB.collection('educational_content').doc(merged.id).set(cfData, { merge: true }).catch(() => {});
            } catch (e) {}
        }

        try {
            window.dispatchEvent(new CustomEvent('educational-content-changed', {
                detail: { id: merged.id, type: normType, status: merged.status, action: 'updated' }
            }));
        } catch (e) {}

        return merged;
    }

    updateItem(id, type, updates = {}) {
        return this.updateContent(type, id, updates);
    }

    submitVideo(videoData) {
        return this.saveVideo(videoData);
    }

    submitQuiz(quizData) {
        return this.saveQuiz(quizData);
    }

    submitMalzama(malzamaData) {
        return this.saveMalzama(malzamaData);
    }

    submitFlashcard(cardData) {
        return this.saveFlashcard(cardData);
    }

    getYoutubeId(url) {
        if (!url) return '';
        const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
        const match = url.match(regExp);
        return (match && match[2].length === 11) ? match[2] : '';
    }

    getAllUniversityDepartments() {
        return UNIVERSITY_DEPARTMENTS;
    }

    getUniversityDepartmentById(id) {
        if (!id) return null;
        const sid = String(id).trim();
        let found = UNIVERSITY_DEPARTMENTS.find(d => d.id === sid || (d.code && String(d.code) === sid));
        if (found) return found;
        const aliasTarget = LEGACY_DEPT_ALIAS[sid];
        if (aliasTarget) {
            found = UNIVERSITY_DEPARTMENTS.find(d => d.id === aliasTarget);
            if (found) return found;
        }
        return LEGACY_UNIVERSITY_DEPARTMENTS.find(d => d.id === sid) || null;
    }

    getDepartmentsByScore(studentScore, branch = 'all', category = 'all', university = 'all') {
        const score = parseFloat(studentScore) || 0;
        return UNIVERSITY_DEPARTMENTS.filter(dept => {
            if (branch && branch !== 'all') {
                if (dept.branch !== 'both' && dept.branch !== branch) return false;
            }
            if (category && category !== 'all' && dept.category !== category) return false;
            if (university && university !== 'all' && !(dept.universities || []).some(u => u.includes(university)) && dept.universityId !== university) return false;
            return true;
        }).map(dept => {
            let status = 'accepted';
            const minG = Number(dept.minScoreGeneral) || 65;
            const minP = Number(dept.minScoreParallel) || 60;
            const diff = score - minG;
            if (score >= minG) {
                status = 'accepted';
            } else if (score >= minP) {
                status = 'parallel';
            } else if (diff >= -3.0) {
                status = 'borderline';
            } else {
                status = 'low';
            }
            return {
                ...dept,
                status,
                scoreDiff: diff.toFixed(1)
            };
        }).sort((a, b) => (Number(b.minScoreGeneral) || 0) - (Number(a.minScoreGeneral) || 0));
    }
}

// =========================================================================
// CODE / FILE CONVERTER FOR FLASHCARDS & QUIZZES (JSON / JS / HTML / CSV / TXT)
// =========================================================================
window.StudyCodeParser = {
    extractBalancedJsonBlocks(text) {
        const blocks = [];
        const src = String(text || '');
        for (let i = 0; i < src.length; i++) {
            const ch = src[i];
            if (ch !== '[' && ch !== '{') continue;
            const closeCh = ch === '[' ? ']' : '}';
            let depth = 0;
            let inStr = false;
            let quote = '';
            let escaped = false;
            for (let j = i; j < src.length; j++) {
                const c = src[j];
                if (inStr) {
                    if (escaped) escaped = false;
                    else if (c === '\\') escaped = true;
                    else if (c === quote) inStr = false;
                } else {
                    if (c === '"' || c === "'" || c === '`') {
                        inStr = true;
                        quote = c;
                    } else if (c === ch) {
                        depth++;
                    } else if (c === closeCh) {
                        depth--;
                        if (depth === 0) {
                            const candidate = src.slice(i, j + 1);
                            if (candidate.length >= 12) blocks.push(candidate);
                            i = j;
                            break;
                        }
                    }
                }
            }
        }
        return blocks;
    },

    tryEvalOrJsonParse(block) {
        try {
            return JSON.parse(block);
        } catch (_) {}
        try {
            const cleaned = block
                .replace(/\/\/[^\n\r]*/g, '')
                .replace(/\/\*[\s\S]*?\*\//g, '');
            const fn = new Function('"use strict"; return (' + cleaned + ');');
            return fn();
        } catch (_) {
            return null;
        }
    },

    collectCandidateArrays(root) {
        const arrays = [];
        if (!root) return arrays;
        if (Array.isArray(root)) arrays.push(root);
        else if (typeof root === 'object') {
            ['flashcards', 'cards', 'items', 'questions', 'quizzes', 'quiz', 'data', 'deck', 'list'].forEach(k => {
                if (Array.isArray(root[k])) arrays.push(root[k]);
            });
            Object.values(root).forEach(v => {
                if (Array.isArray(v)) arrays.push(v);
            });
        }
        return arrays;
    },

    normalizeFlashcardObj(obj, defaultChapter = '') {
        if (!obj || typeof obj !== 'object') return null;
        const front = String(
            obj.front ?? obj.question ?? obj.term ?? obj.q ?? obj.prompt ?? obj.title ?? obj.word ?? obj.concept ?? ''
        ).trim();
        const back = String(
            obj.back ?? obj.answer ?? obj.definition ?? obj.a ?? obj.meaning ?? obj.explanation ?? obj.translation ?? obj.solution ?? ''
        ).trim();
        if (!front || !back) return null;
        const hint = String(obj.hint ?? obj.clue ?? obj.tip ?? obj.note ?? '').trim();
        const chapter = String(obj.chapter ?? obj.unit ?? obj.topic ?? defaultChapter ?? '').trim();
        return { front, back, hint, chapter };
    },

    normalizeQuizObj(obj, defaultChapter = '') {
        if (!obj || typeof obj !== 'object') return null;
        const question = String(obj.question ?? obj.q ?? obj.prompt ?? obj.title ?? obj.text ?? '').trim();
        let options = obj.options ?? obj.choices ?? obj.answers ?? obj.variants ?? obj.opts;
        if (!Array.isArray(options) && (obj.a || obj.A || obj.optionA)) {
            options = [obj.a ?? obj.A ?? obj.optionA, obj.b ?? obj.B ?? obj.optionB, obj.c ?? obj.C ?? obj.optionC, obj.d ?? obj.D ?? obj.optionD].filter(Boolean);
        }
        if (!question || !Array.isArray(options) || options.length < 2) return null;
        const cleanOpts = options.map(o => String(o ?? '').trim()).filter(Boolean).slice(0, 4);
        if (cleanOpts.length < 2) return null;
        while (cleanOpts.length < 4) cleanOpts.push(`بژاردە ${cleanOpts.length + 1}`);

        let correctIndex = 0;
        if (typeof obj.correctIndex === 'number') correctIndex = obj.correctIndex;
        else if (typeof obj.correct_index === 'number') correctIndex = obj.correct_index;
        else if (typeof obj.answerIndex === 'number') correctIndex = obj.answerIndex;
        else if (typeof obj.correct === 'number') correctIndex = obj.correct;
        else if (typeof obj.answer === 'number') correctIndex = obj.answer;
        else {
            const ansStr = String(obj.correct ?? obj.answer ?? obj.correctAnswer ?? '').trim();
            const upper = ansStr.toUpperCase();
            if (['A', 'B', 'C', 'D'].includes(upper)) correctIndex = ['A', 'B', 'C', 'D'].indexOf(upper);
            else if (['1', '2', '3', '4'].includes(ansStr)) correctIndex = Number(ansStr) - 1;
            else if (ansStr) {
                const matchIdx = cleanOpts.findIndex(o => o.toLowerCase() === ansStr.toLowerCase());
                if (matchIdx >= 0) correctIndex = matchIdx;
            }
        }
        if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex >= cleanOpts.length) correctIndex = 0;

        return {
            question,
            options: cleanOpts,
            correctIndex,
            explanation: String(obj.explanation ?? obj.reason ?? obj.hint ?? obj.feedback ?? '').trim(),
            chapter: String(obj.chapter ?? obj.unit ?? obj.topic ?? defaultChapter ?? '').trim(),
            difficulty: String(obj.difficulty ?? 'ناوەند').trim()
        };
    },

    parseHtmlDomFlashcards(rawHtml, defaultChapter = '') {
        if (!rawHtml || !rawHtml.includes('<')) return [];
        try {
            const doc = new DOMParser().parseFromString(rawHtml, 'text/html');
            const out = [];

            // 1. Definition lists <dt> / <dd>
            const dts = doc.querySelectorAll('dt');
            dts.forEach(dt => {
                const dd = dt.nextElementSibling;
                if (dd && dd.tagName.toLowerCase() === 'dd') {
                    const front = dt.textContent.trim();
                    const back = dd.textContent.trim();
                    if (front && back) out.push({ front, back, hint: '', chapter: defaultChapter });
                }
            });

            // 2. Cards with data-front / data-back or .flashcard / .card
            doc.querySelectorAll('[data-front][data-back]').forEach(el => {
                const front = el.getAttribute('data-front')?.trim() || '';
                const back = el.getAttribute('data-back')?.trim() || '';
                const hint = el.getAttribute('data-hint')?.trim() || '';
                if (front && back) out.push({ front, back, hint, chapter: defaultChapter });
            });

            if (out.length === 0) {
                doc.querySelectorAll('.flashcard, .flip-card, .card, .study-card').forEach(card => {
                    const fEl = card.querySelector('.front, .flashcard-front, .card-front, .question, .term, h3, h4');
                    const bEl = card.querySelector('.back, .flashcard-back, .card-back, .answer, .definition, p');
                    const front = fEl ? fEl.textContent.trim() : '';
                    const back = bEl && bEl !== fEl ? bEl.textContent.trim() : '';
                    if (front && back) out.push({ front, back, hint: '', chapter: defaultChapter });
                });
            }

            // 3. Table rows <tr><td>front</td><td>back</td></tr>
            if (out.length === 0) {
                doc.querySelectorAll('tr').forEach(tr => {
                    const cells = tr.querySelectorAll('td');
                    if (cells.length >= 2) {
                        const front = cells[0].textContent.trim();
                        const back = cells[1].textContent.trim();
                        const hint = cells[2] ? cells[2].textContent.trim() : '';
                        if (front && back) out.push({ front, back, hint, chapter: defaultChapter });
                    }
                });
            }
            return out;
        } catch (_) {
            return [];
        }
    },

    parseCodeToFlashcards(rawText, defaultChapter = '') {
        const text = String(rawText || '').trim();
        if (!text) return [];
        const results = [];
        const seen = new Set();
        const pushCard = (c) => {
            if (!c || !c.front || !c.back) return;
            const key = c.front + '||' + c.back;
            if (seen.has(key)) return;
            seen.add(key);
            results.push(c);
        };

        // 1. JSON / JS object or array extraction
        const trimmed = text.replace(/^```[a-zA-Z]*\s*/m, '').replace(/```\s*$/m, '').trim();
        const directParsed = this.tryEvalOrJsonParse(trimmed);
        if (directParsed) {
            this.collectCandidateArrays(directParsed).forEach(arr => {
                arr.forEach(item => pushCard(this.normalizeFlashcardObj(item, defaultChapter)));
            });
        }

        if (results.length === 0) {
            const blocks = this.extractBalancedJsonBlocks(text);
            blocks.forEach(b => {
                const parsed = this.tryEvalOrJsonParse(b);
                if (parsed) {
                    this.collectCandidateArrays(parsed).forEach(arr => {
                        arr.forEach(item => pushCard(this.normalizeFlashcardObj(item, defaultChapter)));
                    });
                }
            });
        }

        // 2. HTML DOM parsing
        if (results.length === 0 && text.includes('<')) {
            this.parseHtmlDomFlashcards(text, defaultChapter).forEach(pushCard);
        }

        // 3. Q: / A: blocks
        if (results.length === 0) {
            const qaBlocks = text.split(/\n\s*\n/);
            qaBlocks.forEach(blk => {
                const qMatch = blk.match(/^(?:Q|پ|پرسیار|Front|Term)\s*[:：\-]\s*(.+)$/im);
                const aMatch = blk.match(/^(?:A|و|وەڵام|بەرسڤ|Back|Def(?:inition)?)\s*[:：\-]\s*(.+)$/im);
                if (qMatch && aMatch) {
                    const hMatch = blk.match(/^(?:Hint|تێبینی|Clue)\s*[:：\-]\s*(.+)$/im);
                    pushCard({
                        front: qMatch[1].trim(),
                        back: aMatch[1].trim(),
                        hint: hMatch ? hMatch[1].trim() : '',
                        chapter: defaultChapter
                    });
                }
            });
        }

        // 4. CSV / TSV / Pipe / Double-colon delimited lines
        if (results.length === 0) {
            const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
            lines.forEach((line, idx) => {
                if (line.startsWith('<') || line.startsWith('//') || line.startsWith('#')) return;
                let parts = null;
                if (line.includes('::')) parts = line.split('::');
                else if (line.includes('|')) parts = line.split('|');
                else if (line.includes('->')) parts = line.split('->');
                else if (line.includes('\t')) parts = line.split('\t');
                else if (line.includes(',') && line.split(',').length <= 4) parts = line.split(',');
                if (parts && parts.length >= 2) {
                    const f = parts[0].replace(/^["']|["']$/g, '').trim();
                    const b = parts[1].replace(/^["']|["']$/g, '').trim();
                    const h = (parts[2] || '').replace(/^["']|["']$/g, '').trim();
                    if (idx === 0 && /^(front|question|term|پرسیار)$/i.test(f)) return;
                    if (f && b) pushCard({ front: f, back: b, hint: h, chapter: defaultChapter });
                }
            });
        }

        return results;
    },

    parseCodeToQuizzes(rawText, defaultChapter = '') {
        const text = String(rawText || '').trim();
        if (!text) return [];
        const results = [];
        const seen = new Set();
        const pushQuiz = (q) => {
            if (!q || !q.question || !Array.isArray(q.options) || q.options.length < 2) return;
            if (seen.has(q.question)) return;
            seen.add(q.question);
            results.push(q);
        };

        // 1. JSON / JS array extraction
        const trimmed = text.replace(/^```[a-zA-Z]*\s*/m, '').replace(/```\s*$/m, '').trim();
        const directParsed = this.tryEvalOrJsonParse(trimmed);
        if (directParsed) {
            this.collectCandidateArrays(directParsed).forEach(arr => {
                arr.forEach(item => pushQuiz(this.normalizeQuizObj(item, defaultChapter)));
            });
        }

        if (results.length === 0) {
            const blocks = this.extractBalancedJsonBlocks(text);
            blocks.forEach(b => {
                const parsed = this.tryEvalOrJsonParse(b);
                if (parsed) {
                    this.collectCandidateArrays(parsed).forEach(arr => {
                        arr.forEach(item => pushQuiz(this.normalizeQuizObj(item, defaultChapter)));
                    });
                }
            });
        }

        // 2. HTML DOM quizzes (.quiz-item / .question-block / [data-question])
        if (results.length === 0 && text.includes('<')) {
            try {
                const doc = new DOMParser().parseFromString(text, 'text/html');
                doc.querySelectorAll('.quiz-item, .question-card, .question-block, [data-question]').forEach(el => {
                    const qText =
                        el.getAttribute('data-question') ||
                        (el.querySelector('.question-text, .question, h3, h4, p')?.textContent || '');
                    const optEls = el.querySelectorAll('.option, .choice, li, button[data-option]');
                    const opts = Array.from(optEls).map(o => o.textContent.trim()).filter(Boolean).slice(0, 4);
                    if (qText.trim() && opts.length >= 2) {
                        const ansAttr = el.getAttribute('data-correct') ?? el.getAttribute('data-answer') ?? '0';
                        let idx = Number(ansAttr);
                        if (!Number.isInteger(idx) || idx < 0 || idx >= opts.length) idx = 0;
                        while (opts.length < 4) opts.push(`بژاردە ${opts.length + 1}`);
                        pushQuiz({
                            question: qText.trim(),
                            options: opts,
                            correctIndex: idx,
                            explanation: el.getAttribute('data-explanation') || '',
                            chapter: defaultChapter,
                            difficulty: 'ناوەند'
                        });
                    }
                });
            } catch (_) {}
        }

        // 3. Text quiz blocks (1. Question \n A) ... B) ... C) ... D) ... Answer: B)
        if (results.length === 0) {
            const chunks = text.split(/(?=^\s*(?:\d+[\.\)]|Q\d*[:\.]))/m).filter(c => c.trim());
            chunks.forEach(chunk => {
                const lines = chunk.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
                if (lines.length < 3) return;
                const qLine = lines[0].replace(/^\s*(?:\d+[\.\)]|Q\d*[:\.])\s*/i, '').trim();
                const opts = [];
                let correctIndex = 0;
                let explanation = '';
                lines.slice(1).forEach(line => {
                    const optMatch = line.match(/^([A-Da-d1-4أ-د])[\)\.\:\-]\s*(.+)$/);
                    if (optMatch && opts.length < 4) {
                        let optText = optMatch[2].trim();
                        if (optText.includes('*') || optText.includes('✓')) {
                            correctIndex = opts.length;
                            optText = optText.replace(/[\*✓]/g, '').trim();
                        }
                        opts.push(optText);
                    } else {
                        const ansMatch = line.match(/^(?:Answer|Correct|Ans|وەڵام|بەرسڤ)\s*[:：\-]\s*([A-Da-d1-4])/i);
                        if (ansMatch) {
                            const tok = ansMatch[1].toUpperCase();
                            if (['A', 'B', 'C', 'D'].includes(tok)) correctIndex = ['A', 'B', 'C', 'D'].indexOf(tok);
                            else if (['1', '2', '3', '4'].includes(tok)) correctIndex = Number(tok) - 1;
                        }
                        const expMatch = line.match(/^(?:Explanation|ڕوونکردنەوە|شەرح)\s*[:：\-]\s*(.+)$/i);
                        if (expMatch) explanation = expMatch[1].trim();
                    }
                });
                if (qLine && opts.length >= 2) {
                    while (opts.length < 4) opts.push(`بژاردە ${opts.length + 1}`);
                    if (correctIndex < 0 || correctIndex >= 4) correctIndex = 0;
                    pushQuiz({
                        question: qLine,
                        options: opts,
                        correctIndex,
                        explanation,
                        chapter: defaultChapter,
                        difficulty: 'ناوەند'
                    });
                }
            });
        }

        return results;
    }
};

// Global Singleton Export
window.CURRICULUM_SUBJECTS = CURRICULUM_SUBJECTS;
window.UNIVERSITY_DEPARTMENT_SUBJECTS = UNIVERSITY_DEPARTMENT_SUBJECTS;
window.GRADES_CONFIG = GRADES_CONFIG;
window.UNIVERSITY_INSTITUTIONS = UNIVERSITY_INSTITUTIONS;
window.UNIVERSITY_DEPARTMENTS = UNIVERSITY_DEPARTMENTS;
window.LEGACY_UNIVERSITY_DEPARTMENTS = LEGACY_UNIVERSITY_DEPARTMENTS;
window.SUPPORTED_LANGS = SUPPORTED_LANGS;
window.EducationalData = new EducationalDataStore();
window.SUPER_ADMIN_EMAIL = SUPER_ADMIN_EMAIL;
