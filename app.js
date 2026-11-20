// --- START OF FILE: app.js (UNIFIED 5-LANGUAGE & PER-LANGUAGE BOOK PUBLISHING) ---
document.addEventListener('DOMContentLoaded', () => {
    const storage = window.CloudflareStorage;
    const auth = window.CloudflareAuth;
    const db = window.CloudflareDB;

    const authStatus = document.getElementById('auth-status');
    const appContent = document.getElementById('app-content');

    const W_UI = {
        ku_ba: {
            pageTitle: 'سیستەمێ بەلاڤکرنا پەرتووکان',
            connecting: 'گرێدان...',
            welcomeAdmin: 'بخێرهاتی، ئەدمین',
            noPermission: 'دەستوور نینە',
            noAccessBody: 'دەستوورێ تە نینە ڤێ لاپەڕێ ببینی.',
            viewHint: 'بۆ دیتنا پەرتووکان، ژ لاپەڕێ سەرەکی پۆلا خۆ هەلبژێرە.',
            backHome: 'زڤڕین بۆ لاپەڕێ سەرەکی',
            gradeHeading: 'پۆل و زمانێ بەلاڤکرنێ هەلبژێرە',
            gradeDesc: 'تکایە پۆل و زمانی هەلبژێرە. هەموو کارێن ل خوارێ دێ ب ڤی زمانی هێنە تۆمارکرن.',
            gradeLabel: 'پۆل:',
            g10: 'پۆلا ١٠', g11: 'پۆلا ١١', g12: 'پۆلا ١٢',
            langLabel: 'زمانێ پەرتووکێ (پێدڤیە):',
            langPh: '-- زمانێ بەلاڤکرنێ هەلبژێرە --',
            singleTitle: 'پۆستەکا نوو زێدەبکە / نویکە',
            postIdLabel: 'ژمارا لاپەڕی (ID):',
            postIdPh: 'بۆ نموونە: 101',
            imgLabel: 'وێنەیێ سەرەکی (ئەگەر نەبیت، دڤێت بھێتە زێدەکرن):',
            textLabel: 'نڤیسین:',
            textPh: 'نڤیسینا خۆ ل ڤێرە بنڤیسە...',
            publishBtn: 'بەلاڤ بکە / نویکە',
            excelTitle: 'بلندکرنا گشتی ب ڕێیا ئێکسێلی (Excel)',
            excelGuide: '<b>رێنمایی:</b><br>1. وێنەیان لدیڤ پولا خۆ د ستۆرەیجی دا باربکە (بۆ نموونە: pola10_images).<br>2. فایلا ئێکسێلی ب ستوونێن (id) و (nivisin) دروست بکە.<br>3. زمان و فایلێ ل خوارێ بلند بکە.',
            excelLabel: 'فایلا ئێکسێلی (.xlsx) هەلبژێرە:',
            excelBtn: 'داتایان بلند بکە',
            manageTitle: 'ڕێڤەبرنا پۆستان (دیتن، گوهۆرین، ژێبرن)',
            findLabel: 'ژمارا پۆستی (ID) بنڤیسە:',
            findPh: 'ID-یا پۆستی...',
            fetchBtn: 'دیتنا پۆستی',
            needId: 'ژمارا پۆستی (ID) پێدڤی یە.',
            needLang: 'تکایە زمانێ بەلاڤکرنێ هەلبژێرە!',
            confirmOverwrite: 'پۆست ب ID #{id} ژ بەری نها هەیە. تۆ پشتراستی دخوازی نویکەی؟',
            publishing: 'پۆست دهێتە بەلاڤکرن...',
            publishedOk: 'پۆست ب سەرکەفتی هاتە بەلاڤکرن / نویکرن!',
            publishErr: 'کێشەیەک د بەلاڤکرنێ دا چێبوو:',
            searchingImages: 'دەست ب گەڕیانا {n} وێنەیان بۆ پۆلا {g} بوو...',
            noneFound: 'چ وێنە بۆ ڤان ID-یان نەهاتنە دیتن:',
            updatingDb: 'وێنە بۆ {n} ID-یان هاتنە دیتن. داتابەیس دهێتە نویکرن...',
            bulkSuccess: 'ب سەرکەفتی {n} تۆمار بۆ پۆلا {g} هاتنە نویکرن!',
            missingIds: 'وێنە نەهاتنە دیتن بۆ:',
            enterFindId: 'تکایە ID-یا پۆستی بنڤیسە.',
            searchingPost: 'ل پۆستا #{id} دگەڕیێ...',
            notFoundPost: 'پۆست ب ID #{id} بۆ پۆلا هەلبژارتی نەهاتە دیتن.',
            detailsHeading: 'زانیاریێن پۆستا #{id}',
            currentText: 'نڤیسینا نها:',
            primaryImg: 'وێنەیێ سەرەکی:',
            changeImg: 'گوهۆرینا وێنەیێ سەرەکی:',
            noImgUploaded: 'وێنە نەهاتیە بلندکرن.',
            uploadPrimaryReq: 'وێنەیەکێ سەرەکی بلند بکە (پێدڤی یە):',
            postLangLabel: 'زمانێ پۆستی:',
            updateBtn: 'نویکە',
            deleteBtn: 'پۆستی ژێببە',
            needPrimaryForUpdate: 'بۆ نویکرنێ پێدڤی یە وێنەیەکێ سەرەکی هەلبژێری.',
            updatingPost: 'پۆستا #{id} دهێتە نویکرن...',
            uploadingNewImg: 'وێنەیێ سەرەکی یێ نوو دهێتە بلندکرن...',
            updatedOk: 'پۆستا #{id} ب سەرکەفتی هاتە نویکرن!',
            noChanges: 'چ گوهۆرین نەهاتنە کرن.',
            confirmDelete: 'تۆ پشتراستی دخوازی پۆستا #{id} ب تمامی بۆ پۆلا {g} ژێببەی؟ ئەڤ کارە ناهێتە ڤەگەڕاندن.',
            deletingPost: 'پۆستا #{id} دهێتە ژێبرن...',
            deletedOk: 'پۆستا #{id} ب سەرکەفتی هاتە ژێبرن.'
        },
        ku_so: {
            pageTitle: 'سیستەمی بڵاوکردنەوەی پەرتووک',
            connecting: 'بەستنەوە...',
            welcomeAdmin: 'بەخێربێیت، ئەدمین',
            noPermission: 'مۆڵەت نییە',
            noAccessBody: 'مۆڵەتت نییە بۆ بینینی ئەم پەڕەیە.',
            viewHint: 'بۆ بینینی پەرتووکەکان، لە پەڕەی سەرەکی پۆلەکەت هەڵبژێرە.',
            backHome: 'گەڕانەوە بۆ پەڕەی سەرەکی',
            gradeHeading: 'پۆل و زمانی بڵاوکردنەوە هەڵبژێرە',
            gradeDesc: 'تکایە پۆل و زمان هەڵبژێرە. هەموو کارەکانی خوارەوە بەم زمانە تۆمار دەکرێن.',
            gradeLabel: 'پۆل:',
            g10: 'پۆلی ١٠', g11: 'پۆلی ١١', g12: 'پۆلی ١٢',
            langLabel: 'زمانی پەرتووک (پێویستە):',
            langPh: '-- زمانی بڵاوکردنەوە هەڵبژێرە --',
            singleTitle: 'پۆستێکی نوێ زیاد بکە / نوێی بکەرەوە',
            postIdLabel: 'ژمارەی لاپەڕە (ID):',
            postIdPh: 'بۆ نموونە: 101',
            imgLabel: 'وێنەی سەرەکی (ئەگەر نەبێت دەبێت زیاد بکرێت):',
            textLabel: 'نووسین:',
            textPh: 'نووسینەکەت لێرە بنووسە...',
            publishBtn: 'بڵاوکردنەوە / نوێکردنەوە',
            excelTitle: 'بڵاوکردنەوەی بەکۆمەڵ لە ڕێگەی ئێکسڵ (Excel)',
            excelGuide: '<b>ڕێنمایی:</b><br>1. وێنەکان بەپێی پۆلەکەت لە کۆگادا باربکە (نموونە: pola10_images).<br>2. فایلی ئێکسڵ بە ستوونەکانی (id) و (nivisin) دروست بکە.<br>3. زمان و فایل لە خوارەوە هەڵبژێرە.',
            excelLabel: 'فایلی ئێکسڵ (.xlsx) هەڵبژێرە:',
            excelBtn: 'بارکردنی داتاکان',
            manageTitle: 'بەڕێوەبردنی پۆستەکان (بینین، گۆڕین، سڕینەوە)',
            findLabel: 'ژمارەی پۆست (ID) بنووسە:',
            findPh: 'ID-ی پۆست...',
            fetchBtn: 'دۆزینەوەی پۆست',
            needId: 'ژمارەی پۆست (ID) پێویستە.',
            needLang: 'تکایە زمانی بڵاوکردنەوە هەڵبژێرە!',
            confirmOverwrite: 'پۆستی ID #{id} پێشتر هەیە. دڵنیایت دەتەوێت نوێی بکەیتەوە؟',
            publishing: 'پۆست بڵاودەکرێتەوە...',
            publishedOk: 'پۆست بە سەرکەوتوویی بڵاوکرایەوە / نوێکرایەوە!',
            publishErr: 'هەڵەیەک لە بڵاوکردنەوەدا ڕوویدا:',
            searchingImages: 'گەڕان بۆ {n} وێنە بۆ پۆلی {g}...',
            noneFound: 'هیچ وێنەیەک بۆ ئەم ID-یانە نەدۆزرایەوە:',
            updatingDb: 'وێنە بۆ {n} دانە دۆزرایەوە. داتابەیس نوێ دەکرێتەوە...',
            bulkSuccess: 'بە سەرکەوتوویی {n} دانە بۆ پۆلی {g} نوێکرایەوە!',
            missingIds: 'وێنە نەدۆزرایەوە بۆ:',
            enterFindId: 'تکایە ID-ی پۆست بنووسە.',
            searchingPost: 'گەڕان بۆ پۆستی #{id}...',
            notFoundPost: 'پۆستی ID #{id} بۆ پۆلی هەڵبژێردراو نەدۆزرایەوە.',
            detailsHeading: 'زانیارییەکانی پۆستی #{id}',
            currentText: 'نووسینی ئێستا:',
            primaryImg: 'وێنەی سەرەکی:',
            changeImg: 'گۆڕینی وێنەی سەرەکی:',
            noImgUploaded: 'وێنە بارنەکراوە.',
            uploadPrimaryReq: 'وێنەیەکی سەرەکی باربکە (پێویستە):',
            postLangLabel: 'زمانی پۆست:',
            updateBtn: 'نوێکردنەوە',
            deleteBtn: 'سڕینەوەی پۆست',
            needPrimaryForUpdate: 'بۆ نوێکردنەوە دەبێت وێنەیەکی سەرەکی هەڵبژێریت.',
            updatingPost: 'پۆستی #{id} نوێ دەکرێتەوە...',
            uploadingNewImg: 'وێنە سەرەکییە نوێیەکە باردەکرێت...',
            updatedOk: 'پۆستی #{id} بە سەرکەوتوویی نوێکرایەوە!',
            noChanges: 'هیچ گۆڕانکارییەک نەکرا.',
            confirmDelete: 'دڵنیایت دەتەوێت پۆستی #{id} بە تەواوی بۆ پۆلی {g} بسڕیتەوە؟ ناگەڕێتەوە.',
            deletingPost: 'پۆستی #{id} دەسڕدرێتەوە...',
            deletedOk: 'پۆستی #{id} بە سەرکەوتوویی سڕدرایەوە.'
        },
        ar: {
            pageTitle: 'نظام نشر الكتب المدرسية',
            connecting: 'جاري الاتصال...',
            welcomeAdmin: 'مرحباً، المشرف',
            noPermission: 'لا توجد صلاحية',
            noAccessBody: 'ليس لديك صلاحية لعرض هذه الصفحة.',
            viewHint: 'لعرض الكتب، اختر صفك الدراسي من الصفحة الرئيسية.',
            backHome: 'العودة للرئيسية',
            gradeHeading: 'اختر الصف الدراسي ولغة النشر',
            gradeDesc: 'يرجى تحديد الصف واللغة. سيتم حفظ جميع المنشورات أدناه لهذه اللغة.',
            gradeLabel: 'الصف:',
            g10: 'الصف العاشر', g11: 'الصف الحادي عشر', g12: 'الصف الثاني عشر',
            langLabel: 'لغة الكتاب (إلزامي):',
            langPh: '-- اختر لغة النشر --',
            singleTitle: 'إضافة / تحديث صفحة كتاب',
            postIdLabel: 'رقم الصفحة (ID):',
            postIdPh: 'مثال: 101',
            imgLabel: 'الصورة الرئيسية (مطلوبة إذا لم تكن موجودة):',
            textLabel: 'النص:',
            textPh: 'اكتب النص هنا...',
            publishBtn: 'نشر / تحديث',
            excelTitle: 'الرفع الجماعي عبر ملف إكسل (Excel)',
            excelGuide: '<b>التعليمات:</b><br>1. ارفع الصور في التخزين حسب الصف (مثل: pola10_images).<br>2. أنشئ ملف إكسل بعمودي (id) و (nivisin).<br>3. اختر اللغة وارفع الملف أدناه.',
            excelLabel: 'اختر ملف إكسل (.xlsx):',
            excelBtn: 'رفع البيانات',
            manageTitle: 'إدارة الصفحات (عرض، تعديل، حذف)',
            findLabel: 'أدخل رقم الصفحة (ID):',
            findPh: 'رقم الصفحة...',
            fetchBtn: 'بحث عن الصفحة',
            needId: 'رقم الصفحة (ID) مطلوب.',
            needLang: 'يرجى اختيار لغة النشر أولاً!',
            confirmOverwrite: 'الصفحة #{id} موجودة مسبقاً. هل تريد تحديثها؟',
            publishing: 'جاري النشر...',
            publishedOk: 'تم النشر / التحديث بنجاح!',
            publishErr: 'حدث خطأ أثناء النشر:',
            searchingImages: 'جاري البحث عن {n} صور للصف {g}...',
            noneFound: 'لم يتم العثور على صور للأرقام:',
            updatingDb: 'تم العثور على {n} صور. جاري تحديث قاعدة البيانات...',
            bulkSuccess: 'تم تحديث {n} سجلاً للصف {g} بنجاح!',
            missingIds: 'لم يتم العثور على صور لـ:',
            enterFindId: 'يرجى إدخال رقم الصفحة (ID).',
            searchingPost: 'جاري البحث عن #{id}...',
            notFoundPost: 'لم يتم العثور على #{id} للصف المحدد.',
            detailsHeading: 'تفاصيل الصفحة #{id}',
            currentText: 'النص الحالي:',
            primaryImg: 'الصورة الرئيسية:',
            changeImg: 'تغيير الصورة الرئيسية:',
            noImgUploaded: 'لم يتم رفع صورة.',
            uploadPrimaryReq: 'ارفع صورة رئيسية (مطلوب):',
            postLangLabel: 'لغة الصفحة:',
            updateBtn: 'تحديث',
            deleteBtn: 'حذف الصفحة',
            needPrimaryForUpdate: 'يجب اختيار صورة رئيسية للتحديث.',
            updatingPost: 'جاري تحديث الصفحة #{id}...',
            uploadingNewImg: 'جاري رفع الصورة الجديدة...',
            updatedOk: 'تم تحديث الصفحة #{id} بنجاح!',
            noChanges: 'لم يتم إجراء أي تغييرات.',
            confirmDelete: 'هل أنت متأكد من حذف الصفحة #{id} نهائياً للصف {g}؟ لا يمكن التراجع.',
            deletingPost: 'جاري حذف الصفحة #{id}...',
            deletedOk: 'تم حذف الصفحة #{id} بنجاح.'
        },
        en: {
            pageTitle: 'Book Publishing System',
            connecting: 'Connecting...',
            welcomeAdmin: 'Welcome, Admin',
            noPermission: 'Access Denied',
            noAccessBody: 'You do not have permission to view this page.',
            viewHint: 'To read textbooks, select your grade from the home page.',
            backHome: 'Back to Home',
            gradeHeading: 'Select Grade & Publishing Language',
            gradeDesc: 'Choose the grade and language below. All operations will be tagged to this selection.',
            gradeLabel: 'Grade:',
            g10: 'Grade 10', g11: 'Grade 11', g12: 'Grade 12',
            langLabel: 'Book Language (Required):',
            langPh: '-- Select Publishing Language --',
            singleTitle: 'Add / Update Book Page',
            postIdLabel: 'Page ID:',
            postIdPh: 'e.g. 101',
            imgLabel: 'Primary Image (required if new):',
            textLabel: 'Caption / Search Text:',
            textPh: 'Write text here...',
            publishBtn: 'Publish / Update',
            excelTitle: 'Bulk Upload via Excel',
            excelGuide: '<b>Instructions:</b><br>1. Upload images by grade folder (e.g. pola10_images).<br>2. Create Excel with (id) and (nivisin) columns.<br>3. Select language and upload the file below.',
            excelLabel: 'Choose Excel File (.xlsx):',
            excelBtn: 'Upload Data',
            manageTitle: 'Manage Pages (View, Edit, Delete)',
            findLabel: 'Enter Page ID:',
            findPh: 'Page ID...',
            fetchBtn: 'Find Page',
            needId: 'Page ID is required.',
            needLang: 'Please select a publishing language!',
            confirmOverwrite: 'Page #{id} already exists. Do you want to update it?',
            publishing: 'Publishing page...',
            publishedOk: 'Published / updated successfully!',
            publishErr: 'Error while publishing:',
            searchingImages: 'Searching {n} images for Grade {g}...',
            noneFound: 'No images found for these IDs:',
            updatingDb: 'Found {n} images. Updating database...',
            bulkSuccess: 'Successfully updated {n} records for Grade {g}!',
            missingIds: 'Images not found for:',
            enterFindId: 'Please enter a Page ID.',
            searchingPost: 'Searching for #{id}...',
            notFoundPost: 'Page #{id} was not found for the selected grade.',
            detailsHeading: 'Page #{id} Details',
            currentText: 'Current Text:',
            primaryImg: 'Primary Image:',
            changeImg: 'Replace Primary Image:',
            noImgUploaded: 'No image uploaded.',
            uploadPrimaryReq: 'Upload a primary image (required):',
            postLangLabel: 'Page Language:',
            updateBtn: 'Update',
            deleteBtn: 'Delete Page',
            needPrimaryForUpdate: 'A primary image is required to update.',
            updatingPost: 'Updating page #{id}...',
            uploadingNewImg: 'Uploading new primary image...',
            updatedOk: 'Page #{id} updated successfully!',
            noChanges: 'No changes made.',
            confirmDelete: 'Are you sure you want to permanently delete page #{id} for Grade {g}? This cannot be undone.',
            deletingPost: 'Deleting page #{id}...',
            deletedOk: 'Page #{id} deleted successfully.'
        },
        syr: {
            pageTitle: 'ܛܟܣܐ ܕܦܪܣܬܐ ܕܟܬܒܐ',
            connecting: 'ܒܐܣܪܐ...',
            welcomeAdmin: 'ܒܫܝܢܐ، ܡܕܒܪܢܐ',
            noPermission: 'ܠܝܬ ܦܣܣܐ',
            noAccessBody: 'ܠܝܬ ܠܟ ܦܣܣܐ ܠܚܙܝܬܐ ܕܗܕܐ ܦܐܬܐ.',
            viewHint: 'ܠܚܙܝܬܐ ܕܟܬܒܐ، ܓܒܝ ܣܕܪܟ ܡܢ ܦܐܬܐ ܪܫܝܬܐ.',
            backHome: 'ܕܥܘܪ ܠܦܐܬܐ ܪܫܝܬܐ',
            gradeHeading: 'ܓܒܝ ܣܕܪܐ ܘܠܫܢܐ ܕܦܪܣܬܐ',
            gradeDesc: 'ܒܦܪܩܐ ܓܒܝ ܣܕܪܐ ܘܠܫܢܐ. ܟܠ ܦܘܠܚܢܐ ܬܚܬܝܐ ܒܗܢܐ ܠܫܢܐ ܢܬܟܬܒܘܢ.',
            gradeLabel: 'ܣܕܪܐ:',
            g10: 'ܣܕܪܐ 10', g11: 'ܣܕܪܐ 11', g12: 'ܣܕܪܐ 12',
            langLabel: 'ܠܫܢܐ ܕܟܬܒܐ (ܐܠܨܝܐ):',
            langPh: '-- ܓܒܝ ܠܫܢܐ ܕܦܪܣܬܐ --',
            singleTitle: 'ܐܘܣܦ / ܚܕܬ ܦܐܬܐ ܕܟܬܒܐ',
            postIdLabel: 'ܡܢܝܢܐ ܕܦܐܬܐ (ID):',
            postIdPh: 'ܐܝܟ: 101',
            imgLabel: 'ܨܘܪܬܐ ܪܫܝܬܐ (ܐܢ ܠܝܬ، ܐܠܨܝܐ ܝܠܗ):',
            textLabel: 'ܟܬܒܬܐ:',
            textPh: 'ܟܬܘܒ ܟܬܒܬܟ ܗܪܟܐ...',
            publishBtn: 'ܦܪܘܣ / ܚܕܬ',
            excelTitle: 'ܡܣܩܬܐ ܓܘܢܝܬܐ ܒـ Excel',
            excelGuide: '<b>ܡܗܕܝܢܘܬܐ:</b><br>1. ܐܣܩ ܨܘܪܬܐ ܒـ storage (ܐܝܟ: pola10_images).<br>2. ܥܒܕ ܐܝܙܓܕܐ ܕـ Excel ܒܥܡܘܕܐ (id) ܘ (nivisin).<br>3. ܓܒܝ ܠܫܢܐ ܘܐܣܩ ܠܦܝܠܐ.',
            excelLabel: 'ܓܒܝ ܦܝܠܐ ܕ Excel (.xlsx):',
            excelBtn: 'ܐܣܩ ܓܠܝܬܐ',
            manageTitle: 'ܕܘܒܪܐ ܕܦܐܬܐ (ܚܙܝܬܐ، ܫܘܚܠܦܐ، ܫܝܦܐ)',
            findLabel: 'ܟܬܘܒ ܡܢܝܢܐ ܕܦܐܬܐ (ID):',
            findPh: 'ID ܕܦܐܬܐ...',
            fetchBtn: 'ܐܫܟܚ ܦܐܬܐ',
            needId: 'ܡܢܝܢܐ ܕܦܐܬܐ (ID) ܐܠܨܝܐ ܝܠܗ.',
            needLang: 'ܒܦܪܩܐ ܓܒܝ ܠܫܢܐ ܕܦܪܣܬܐ!',
            confirmOverwrite: 'ܦܐܬܐ #{id} ܐܝܬ ܡܢ ܩܕܡ. ܨܒܝܬ ܕܬܚܕܬ ܠܗ؟',
            publishing: 'ܒܦܪܣܐ...',
            publishedOk: 'ܦܐܬܐ ܐܬܦܪܣܬ / ܐܬܚܕܬܬ ܒܡܢܬܐ!',
            publishErr: 'ܦܘܕܐ ܒܦܪܣܬܐ:',
            searchingImages: 'ܒܨܝܐ ܠـ {n} ܨܘܪܬܐ ܠܣܕܪܐ {g}...',
            noneFound: 'ܠܐ ܐܫܬܟܚܘ ܨܘܪܬܐ ܠـ IDs:',
            updatingDb: 'ܐܫܬܟܚܘ {n} ܨܘܪܬܐ. ܒܚܕܬܐ ܕܕܝܛܒܝܣ...',
            bulkSuccess: 'ܐܬܚܕܬܘ {n} ܦܐܬܐ ܠܣܕܪܐ {g}!',
            missingIds: 'ܨܘܪܬܐ ܠܐ ܐܫܬܟܚܘ ܠـ:',
            enterFindId: 'ܒܦܪܩܐ ܟܬܘܒ ID ܕܦܐܬܐ.',
            searchingPost: 'ܒܨܝܐ ܠܦܐܬܐ #{id}...',
            notFoundPost: 'ܦܐܬܐ #{id} ܠܐ ܐܫܬܟܚܬ ܠܣܕܪܐ ܓܒܝܐ.',
            detailsHeading: 'ܦܪܝܫܘܬܐ ܕܦܐܬܐ #{id}',
            currentText: 'ܟܬܒܬܐ ܕܗܫܐ:',
            primaryImg: 'ܨܘܪܬܐ ܪܫܝܬܐ:',
            changeImg: 'ܫܚܠܦ ܨܘܪܬܐ ܪܫܝܬܐ:',
            noImgUploaded: 'ܨܘܪܬܐ ܠܐ ܡܘܣܩܬܐ.',
            uploadPrimaryReq: 'ܐܣܩ ܨܘܪܬܐ ܪܫܝܬܐ (ܐܠܨܝܐ):',
            postLangLabel: 'ܠܫܢܐ ܕܦܐܬܐ:',
            updateBtn: 'ܚܕܬ',
            deleteBtn: 'ܫܘܦ ܦܐܬܐ',
            needPrimaryForUpdate: 'ܠܚܕܬܐ، ܐܠܨܝܐ ܨܘܪܬܐ ܪܫܝܬܐ.',
            updatingPost: 'ܒܚܕܬܐ ܕܦܐܬܐ #{id}...',
            uploadingNewImg: 'ܒܐܣܩܬܐ ܕܨܘܪܬܐ ܚܕܬܐ...',
            updatedOk: 'ܦܐܬܐ #{id} ܐܬܚܕܬܬ!',
            noChanges: 'ܠܐ ܗܘܐ ܫܘܚܠܦܐ.',
            confirmDelete: 'ܫܪܝܪܐ ܝܬ ܕܬܫܘܦ ܦܐܬܐ #{id} ܠܣܕܪܐ {g}؟',
            deletingPost: 'ܒܫܝܦܐ ܕܦܐܬܐ #{id}...',
            deletedOk: 'ܦܐܬܐ #{id} ܐܬܫܝܦܬ.'
        }
    };

    function getActiveLang() {
        const raw = localStorage.getItem('userLanguage') || localStorage.getItem('app_active_language') || 'ku_ba';
        return window.normalizeLangCode ? window.normalizeLangCode(raw, 'ku_ba') : raw;
    }
    function wT(key) {
        const l = getActiveLang();
        return (W_UI[l] && W_UI[l][key]) || W_UI.ku_ba[key] || key;
    }

    function applyWenaTranslations() {
        document.title = wT('pageTitle');
        const setTxt = (id, key) => { const el = document.getElementById(id); if (el) el.textContent = wT(key); };
        const setHtml = (id, key) => { const el = document.getElementById(id); if (el) el.innerHTML = wT(key); };
        const setPh = (id, key) => { const el = document.getElementById(id); if (el) el.placeholder = wT(key); };

        setTxt('wena-header-title', 'pageTitle');
        setTxt('wena-view-hint', 'viewHint');
        setTxt('wena-back-home-link', 'backHome');
        setTxt('wena-grade-heading', 'gradeHeading');
        setTxt('wena-grade-desc', 'gradeDesc');
        setTxt('wena-grade-label', 'gradeLabel');
        setTxt('wena-opt-g10', 'g10');
        setTxt('wena-opt-g11', 'g11');
        setTxt('wena-opt-g12', 'g12');
        setTxt('wena-lang-label', 'langLabel');
        setTxt('wena-lang-ph', 'langPh');
        setTxt('wena-single-title', 'singleTitle');
        setTxt('wena-postid-label', 'postIdLabel');
        setPh('postId', 'postIdPh');
        setTxt('wena-img-label', 'imgLabel');
        setTxt('wena-text-label', 'textLabel');
        setPh('postText', 'textPh');
        setTxt('wena-publish-btn', 'publishBtn');
        setTxt('wena-excel-title', 'excelTitle');
        setHtml('wena-excel-guide', 'excelGuide');
        setTxt('wena-excel-label', 'excelLabel');
        setTxt('wena-excel-btn', 'excelBtn');
        setTxt('wena-manage-title', 'manageTitle');
        setTxt('wena-find-label', 'findLabel');
        setPh('findPostId', 'findPh');
        setTxt('fetchPostBtn', 'fetchBtn');
    }

    applyWenaTranslations();
    window.addEventListener('languageChanged', applyWenaTranslations);

    async function checkIsAdmin(user) {
        if (window.isAdminSessionUnlocked && window.isAdminSessionUnlocked()) return true;
        if (auth && typeof auth.isAdmin === 'function' && auth.isAdmin(user)) return true;
        if (!user) return false;
        try {
            const userDoc = await db.collection('users').doc(user.uid).get();
            return userDoc.exists && userDoc.data().isAdmin === true;
        } catch (error) {
            console.error("Error verifying admin:", error);
            return false;
        }
    }

    let adminFunctionsInitialized = false;

    auth.onAuthStateChanged(async (user) => {
        const unlocked = window.isAdminSessionUnlocked && window.isAdminSessionUnlocked();
        if (user || unlocked) {
            const isAdmin = await checkIsAdmin(user);
            if (isAdmin) {
                const label = user ? (user.displayName || user.username || user.email || 'Admin') : 'Admin';
                authStatus.textContent = `${wT('welcomeAdmin')} (${label})`;
                authStatus.style.background = "#28a745";
                appContent.style.display = 'block';
                if (!adminFunctionsInitialized) {
                    adminFunctionsInitialized = true;
                    initializeAdminFunctions();
                }
            } else {
                authStatus.textContent = wT('noPermission');
                authStatus.style.background = "#dc3545";
                appContent.innerHTML = `<h1 style='text-align:center; color: red;'>${wT('noAccessBody')}</h1>`;
                appContent.style.display = 'block';
            }
        } else {
            window.location.href = 'login.html';
        }
    });

    function initializeAdminFunctions() {
        const findImageUrl = async (id, grade) => {
            try {
                const existingSnap = await db.collection(`pola${grade}_imagesData`).doc(String(id)).get();
                if (existingSnap.exists && existingSnap.data() && existingSnap.data().imageUrl) {
                    return existingSnap.data().imageUrl;
                }
            } catch (e) {}
            if (storage && typeof storage.findImageUrl === 'function') {
                return await storage.findImageUrl(`pola${grade}_images`, id);
            }
            return null;
        };

        const deletePrimaryImage = async () => {
            // Cloudflare R2 stores versioned keys per upload; no legacy deletion needed.
            return true;
        };

        const singlePostForm = document.getElementById('singlePostForm');
        const excelUploadForm = document.getElementById('excelUploadForm');
        const uploadStatus = document.getElementById('uploadStatus');
        const gradeSelector = document.getElementById('gradeSelector');
        const bookLangSelector = document.getElementById('bookLangSelector');

        function getSelectedPublishLang() {
            const val = bookLangSelector ? bookLangSelector.value : '';
            if (!val) {
                if (window.showAppToast) window.showAppToast(wT('needLang'), 'warning');
                if (bookLangSelector) bookLangSelector.focus();
                return '';
            }
            return window.normalizeLangCode ? window.normalizeLangCode(val, val) : val;
        }

        function getCollectionName() {
            const grade = gradeSelector.value;
            return `pola${grade}_imagesData`;
        }
        function getStoragePath(fileName = '') {
            const grade = gradeSelector.value;
            return `pola${grade}_images/${fileName}`;
        }

        singlePostForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const selectedLang = getSelectedPublishLang();
            if (!selectedLang) return;

            const postId = document.getElementById('postId').value.trim();
            const postText = document.getElementById('postText').value;
            const primaryImageFile = document.getElementById('primaryImageFile').files[0];

            if (!postId) {
                if (window.showAppToast) window.showAppToast(wT('needId'), 'warning');
                return;
            }

            const postRef = db.collection(getCollectionName()).doc(String(postId));
            const existingPost = await postRef.get();

            const performPublish = async () => {
                if (window.showAppToast) window.showAppToast(wT('publishing'), 'info');
                try {
                    const updates = {
                        nivisin: postText,
                        id: String(postId),
                        lang: selectedLang,
                        language: selectedLang,
                        dialect: window.langToDialect ? window.langToDialect(selectedLang) : selectedLang
                    };
                    if (primaryImageFile) {
                        const grade = gradeSelector.value;
                        const uploaded = await storage.uploadFile(primaryImageFile, `pola${grade}_images`);
                        updates.imageUrl = uploaded.url;
                    }
                    await postRef.set(updates, { merge: true });
                    if (window.showAppToast) window.showAppToast(wT('publishedOk'), 'success');
                    singlePostForm.reset();
                } catch (error) {
                    if (window.showAppToast) window.showAppToast(`${wT('publishErr')} ${error.message}`, 'error');
                }
            };

            if (existingPost.exists) {
                window.showAppConfirm(wT('confirmOverwrite').replace('{id}', postId), performPublish);
            } else {
                await performPublish();
            }
        });

        excelUploadForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const selectedLang = getSelectedPublishLang();
            if (!selectedLang) return;

            const excelFile = document.getElementById('excelFile').files[0];
            if (!excelFile) return;
            const grade = gradeSelector.value;

            const reader = new FileReader();
            reader.onload = async function (event) {
                const data = new Uint8Array(event.target.result);
                const workbook = XLSX.read(data, { type: 'array' });
                const worksheet = workbook.Sheets[workbook.SheetNames[0]];
                const jsonData = XLSX.utils.sheet_to_json(worksheet);
                uploadStatus.textContent = wT('searchingImages').replace('{n}', jsonData.length).replace('{g}', grade);

                const docsToWrite = [];
                let foundCount = 0;
                let notFoundIds = [];
                const colName = `pola${grade}_imagesData`;

                await Promise.all(jsonData.map(async (row) => {
                    if (row.id) {
                        const postId = row.id.toString().trim();
                        const imageUrl = await findImageUrl(postId, grade);

                        if (imageUrl) {
                            foundCount++;
                            const docPayload = {
                                id: postId,
                                imageUrl: imageUrl,
                                lang: selectedLang,
                                language: selectedLang,
                                dialect: window.langToDialect ? window.langToDialect(selectedLang) : selectedLang
                            };
                            if (Object.prototype.hasOwnProperty.call(row, 'nivisin')) {
                                docPayload.nivisin = row.nivisin || '';
                            }
                            docsToWrite.push({ postId, docPayload });
                        } else {
                            notFoundIds.push(postId);
                        }
                    }
                }));

                if (docsToWrite.length === 0) {
                    uploadStatus.textContent = `${wT('noneFound')} ${notFoundIds.join(', ')}`;
                    return;
                }
                uploadStatus.textContent = wT('updatingDb').replace('{n}', foundCount);
                for (let i = 0; i < docsToWrite.length; i += 400) {
                    const chunk = docsToWrite.slice(i, i + 400);
                    const batch = db.batch();
                    chunk.forEach(({ postId, docPayload }) => {
                        batch.set(db.collection(colName).doc(postId), docPayload, { merge: true });
                    });
                    await batch.commit();
                }
                let successMessage = wT('bulkSuccess').replace('{n}', foundCount).replace('{g}', grade);
                if (notFoundIds.length > 0) successMessage += `\n${wT('missingIds')} ${notFoundIds.join(', ')}`;
                uploadStatus.textContent = successMessage;
                excelUploadForm.reset();
            };
            reader.readAsArrayBuffer(excelFile);
        });

        const findPostIdInput = document.getElementById('findPostId');
        const fetchPostBtn = document.getElementById('fetchPostBtn');
        const postDetailsContainer = document.getElementById('postDetailsContainer');
        const managementStatus = document.getElementById('managementStatus');

        fetchPostBtn.addEventListener('click', async () => {
            const postId = findPostIdInput.value;
            if (!postId) {
                managementStatus.textContent = wT('enterFindId');
                return;
            }
            managementStatus.textContent = wT('searchingPost').replace('{id}', postId);

            try {
                const docSnap = await db.collection(getCollectionName()).doc(String(postId).trim()).get();
                const postData = docSnap.exists ? docSnap.data() : null;

                if (!postData) {
                    managementStatus.textContent = wT('notFoundPost').replace('{id}', postId);
                    postDetailsContainer.style.display = 'none';
                    return;
                }

                const existingLang = window.normalizeLangCode
                    ? window.normalizeLangCode(postData.lang || postData.language || postData.dialect, 'ku_ba')
                    : (postData.lang || 'ku_ba');
                const badgeText = window.getLanguageLabelText ? window.getLanguageLabelText(existingLang) : existingLang;
                const langOptionsHtml = window.renderLanguageSelectOptions
                    ? window.renderLanguageSelectOptions(existingLang, false)
                    : `<option value="ku_ba">کوردی (بادینی)</option><option value="ku_so">کوردی (سۆرانی)</option><option value="ar">العربية</option><option value="en">English</option><option value="syr">ܣܘܪܝܝܐ (سریانی)</option>`;

                const imageSectionHTML = postData.imageUrl
                    ? `<img src="${postData.imageUrl}" class="img-preview" alt="Primary">
                    <label for="updatePrimaryImageFile">${wT('changeImg')}</label>`
                    : `<p style="color: red;">${wT('noImgUploaded')}</p>
                    <label for="updatePrimaryImageFile">${wT('uploadPrimaryReq')}</label>`;

                postDetailsContainer.innerHTML = `
                    <h3>${wT('detailsHeading').replace('{id}', postId)}</h3>
                    <div><span class="book-lang-badge">${badgeText}</span></div>
                    <div class="post-details">
                        <div class="post-field">
                            <label>${wT('currentText')}</label>
                            <textarea id="updatePostText"></textarea>
                            <label for="updatePostLang">${wT('postLangLabel')}</label>
                            <select id="updatePostLang">${langOptionsHtml}</select>
                        </div>
                        <div class="post-field">
                            <label>${wT('primaryImg')}</label>
                            ${imageSectionHTML}
                            <input type="file" id="updatePrimaryImageFile" accept="image/*">
                        </div>
                    </div>
                    <div class="management-actions">
                        <button id="updatePostBtn" data-post-id="${postId}">${wT('updateBtn')}</button>
                        <button id="deletePostBtn" data-post-id="${postId}" class="delete-btn">${wT('deleteBtn')}</button>
                    </div>
                `;
                document.getElementById('updatePostText').value = postData.nivisin || '';
                document.getElementById('updatePostLang').value = existingLang;
                postDetailsContainer.style.display = 'block';
                managementStatus.textContent = "";

                document.getElementById('updatePostBtn').addEventListener('click', handleUpdatePost);
                document.getElementById('deletePostBtn').addEventListener('click', handleDeletePost);
            } catch (error) {
                managementStatus.textContent = wT('publishErr') + ' ' + error.message;
                console.error(error);
            }
        });

        async function handleUpdatePost(e) {
            const postId = e.target.dataset.postId;
            const grade = gradeSelector.value;
            const newText = document.getElementById('updatePostText').value;
            const newLangRaw = document.getElementById('updatePostLang').value;
            const newLang = window.normalizeLangCode ? window.normalizeLangCode(newLangRaw, 'ku_ba') : newLangRaw;
            const newPrimaryImageFile = document.getElementById('updatePrimaryImageFile').files[0];

            try {
                const docRef = db.collection(getCollectionName()).doc(String(postId).trim());
                const originalDataSnapshot = await docRef.get();
                const originalData = originalDataSnapshot.exists ? originalDataSnapshot.data() : {};

                if (!originalData.imageUrl && !newPrimaryImageFile) {
                    if (window.showAppToast) window.showAppToast(wT('needPrimaryForUpdate'), 'warning');
                    return;
                }

                managementStatus.textContent = wT('updatingPost').replace('{id}', postId);

                const updates = { id: String(postId) };
                const prevLang = window.normalizeLangCode
                    ? window.normalizeLangCode(originalData.lang || originalData.language || originalData.dialect, 'ku_ba')
                    : (originalData.lang || 'ku_ba');

                if (newText !== (originalData.nivisin || '')) {
                    updates.nivisin = newText;
                }
                if (newLang !== prevLang || !originalData.lang) {
                    updates.lang = newLang;
                    updates.language = newLang;
                    updates.dialect = window.langToDialect ? window.langToDialect(newLang) : newLang;
                }

                if (newPrimaryImageFile) {
                    managementStatus.textContent = wT('uploadingNewImg');
                    const uploaded = await storage.uploadFile(newPrimaryImageFile, `pola${grade}_images`);
                    updates.imageUrl = uploaded.url;
                }

                if (Object.keys(updates).length > 1) {
                    await docRef.set(updates, { merge: true });
                    managementStatus.textContent = wT('updatedOk').replace('{id}', postId);
                } else {
                    managementStatus.textContent = wT('noChanges');
                }
                postDetailsContainer.style.display = 'none';
                findPostIdInput.value = '';
            } catch (error) {
                managementStatus.textContent = `${wT('publishErr')} ${error.message}`;
                console.error(error);
            }
        }

        async function handleDeletePost(e) {
            const postId = e.target.dataset.postId;
            const grade = gradeSelector.value;

            window.showAppConfirm(
                wT('confirmDelete').replace('{id}', postId).replace('{g}', grade),
                async () => {
                    managementStatus.textContent = wT('deletingPost').replace('{id}', postId);
                    try {
                        await deletePrimaryImage(postId, grade);
                        await db.collection(getCollectionName()).doc(String(postId).trim()).delete();

                        managementStatus.textContent = wT('deletedOk').replace('{id}', postId);
                        postDetailsContainer.style.display = 'none';
                        findPostIdInput.value = '';
                    } catch (error) {
                        managementStatus.textContent = `${wT('publishErr')} ${error.message}`;
                        console.error(error);
                    }
                }
            );
        }
    }
});
