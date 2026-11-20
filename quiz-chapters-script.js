// --- START OF FILE: quiz-chapters-script.js (GUHERTÎ) ---
document.addEventListener('DOMContentLoaded', function() {
    
    if (!window.CloudflareDB || !window.CloudflareAuth) {
        console.error("CloudflareDB is not initialized!");
        return;
    }
    const db = window.CloudflareDB;
    const auth = window.CloudflareAuth;

    const QC_UI = {
        ku_ba: {
            pageTitle: 'پسیارێن هەلبژارتن - بەش',
            missingInfo: 'کێشە: پول یان وانا نەهاتیە دیارکرن. تکایە بزڤرە و جارەکا دی هەول بدە.',
            backHome: 'زڤرین بۆ لاپەڕێ سەرەکی',
            loading: 'بارکرن...',
            unitTests: (t) => `تاقیکرنێن: ${t}`,
            unitNotFound: 'وانە نەهاتە دیتن',
            backGrade: (p) => `زڤرین بۆ بەندێن پولا ${p}`,
            subtitle: 'تاقیکرنەکێ هەلبژێرە دا دەست ب پسیاران بکەی',
            emptyChapters: 'هێشتا چ تاقیکرن ب ڤی زمانی بۆ ڤی بەندی نەهاتینە زێدەکرن.',
            loadError: 'کێشەیەک د بارکرنا داتایان دا چێبوو',
            addBtn: 'تاقیکرنەکا نوو زێدەبکە',
            addModalTitle: 'زێدەکرنا تاقیکرنەکا نوو',
            editModalTitle: 'گوهۆرینا تاقیکرنێ',
            lblLang: 'زمانێ بەلاڤکرنێ (پێدڤیە)',
            langPh: 'زمانێ بەلاڤکرنێ هەلبژێرە...',
            langReq: 'تکایە زمانێ بەلاڤکرنێ هەلبژێرە!',
            lblTitle: 'ناڤونیشان',
            titlePh: 'بۆ نموونە: تاقیکرنا بەشێ ئێکێ',
            lblColor: 'ڕەنگ',
            lblSize: 'قەبارە (حەجم)',
            cBlue: 'شین',
            cPurple: 'بنەفشی',
            cGreen: 'کەسک',
            cOrange: 'پرتەقاڵی',
            sNormal: 'نورمال',
            sLarge: 'مەزن',
            sSmall: 'بچووک',
            save: 'پاشکەفتن',
            close: 'داخستن',
            orderErr: 'کێشەیەک د پاشکەفتنا ڕیزبەندیێ دا چێبوو',
            saveErr: 'کێشەیەک د زێدەکرنێ/پاشکەفتنێ دا چێبوو.',
            delErr: 'کێشەیەک د ژێبرنێ دا چێبوو.',
            confirmDel: (t) => `تو پشتراستی دڤێی تاقیکرنا "${t}" ژێببەی؟ (هەمی پسیارێن وێ دێ ژێچن!)`
        },
        ku_so: {
            pageTitle: 'پرسیارەکانی هەڵبژاردن - بەش',
            missingInfo: 'کێشە: پۆل یان وانە دیاری نەکراوە. تکایە بگەڕێوە و دووبارە هەوڵ بدە.',
            backHome: 'گەڕانەوە بۆ پەڕەی سەرەکی',
            loading: 'باردەکرێت...',
            unitTests: (t) => `تاقیکردنەوەکانی: ${t}`,
            unitNotFound: 'وانەکە نەدۆزرایەوە',
            backGrade: (p) => `گەڕانەوە بۆ بەشەکانی پۆلی ${p}`,
            subtitle: 'تاقیکردنەوەیەک هەڵبژێرە بۆ دەستپێکردنی پرسیارەکان',
            emptyChapters: 'هێشتا هیچ تاقیکردنەوەیەک بەم زمانە بۆ ئەم بەشە زیادنەکراوە.',
            loadError: 'کێشەیەک لە بارکردنی داتاکاندا ڕوویدا',
            addBtn: 'تاقیکردنەوەیەکی نوێ زیاد بکە',
            addModalTitle: 'زیادکردنی تاقیکردنەوەیەکی نوێ',
            editModalTitle: 'دەستکاریکردنی تاقیکردنەوە',
            lblLang: 'زمانی بڵاوکردنەوە (پێویستە)',
            langPh: 'زمانی بڵاوکردنەوە هەڵبژێرە...',
            langReq: 'تکایە زمانی بڵاوکردنەوە هەڵبژێرە!',
            lblTitle: 'ناونیشان',
            titlePh: 'بۆ نموونە: تاقیکردنەوەی بەشی یەکەم',
            lblColor: 'ڕەنگ',
            lblSize: 'قەبارە',
            cBlue: 'شین',
            cPurple: 'مۆر',
            cGreen: 'سەوز',
            cOrange: 'پرتەقاڵی',
            sNormal: 'ئاسایی',
            sLarge: 'گەورە',
            sSmall: 'بچووک',
            save: 'پاشەکەوتکردن',
            close: 'داخستن',
            orderErr: 'کێشەیەک لە پاشەکەوتکردنی ڕیزبەندیدا ڕوویدا',
            saveErr: 'کێشەیەک لە زیادکردن/پاشەکەوتکردندا ڕوویدا.',
            delErr: 'کێشەیەک لە سڕینەوەدا ڕوویدا.',
            confirmDel: (t) => `دڵنیایت دەتەوێت تاقیکردنەوەی "${t}" بسڕیتەوە؟ (هەموو پرسیارەکانی دەسڕێنەوە!)`
        },
        ar: {
            pageTitle: 'أسئلة الاختيارات - الفصول',
            missingInfo: 'خطأ: الصف أو الوحدة غير محددة. يرجى العودة والمحاولة مرة أخرى.',
            backHome: 'العودة للصفحة الرئيسية',
            loading: 'جاري التحميل...',
            unitTests: (t) => `اختبارات: ${t}`,
            unitNotFound: 'الوحدة غير موجودة',
            backGrade: (p) => `العودة لفصول الصف ${p}`,
            subtitle: 'اختر اختبارًا لبدء الأسئلة',
            emptyChapters: 'لا توجد اختبارات بهذه اللغة لهذا الفصل بعد.',
            loadError: 'حدث خطأ أثناء تحميل البيانات',
            addBtn: 'إضافة اختبار جديد',
            addModalTitle: 'إضافة اختبار جديد',
            editModalTitle: 'تعديل الاختبار',
            lblLang: 'لغة النشر (إلزامي)',
            langPh: 'اختر لغة النشر...',
            langReq: 'يرجى اختيار لغة النشر!',
            lblTitle: 'العنوان',
            titlePh: 'مثال: اختبار الفصل الأول',
            lblColor: 'اللون',
            lblSize: 'الحجم',
            cBlue: 'أزرق',
            cPurple: 'بنفسجي',
            cGreen: 'أخضر',
            cOrange: 'برتقالي',
            sNormal: 'عادي',
            sLarge: 'كبير',
            sSmall: 'صغير',
            save: 'حفظ',
            close: 'إغلاق',
            orderErr: 'حدث خطأ أثناء حفظ الترتيب',
            saveErr: 'حدث خطأ أثناء الإضافة أو الحفظ.',
            delErr: 'حدث خطأ أثناء الحذف.',
            confirmDel: (t) => `هل أنت متأكد من حذف اختبار "${t}"؟ (سيتم حذف جميع أسئلته!)`
        },
        en: {
            pageTitle: 'Multiple Choice Quiz - Chapters',
            missingInfo: 'Error: Grade or unit not specified. Please go back and try again.',
            backHome: 'Back to Home',
            loading: 'Loading...',
            unitTests: (t) => `Quizzes: ${t}`,
            unitNotFound: 'Unit not found',
            backGrade: (p) => `Back to Grade ${p} Units`,
            subtitle: 'Select a quiz to start answering questions',
            emptyChapters: 'No quizzes available in this language for this unit yet.',
            loadError: 'Error loading data',
            addBtn: 'Add New Quiz',
            addModalTitle: 'Add New Quiz',
            editModalTitle: 'Edit Quiz',
            lblLang: 'Publishing Language (Required)',
            langPh: 'Select publishing language...',
            langReq: 'Please select a publishing language!',
            lblTitle: 'Title',
            titlePh: 'e.g. Chapter 1 Quiz',
            lblColor: 'Color',
            lblSize: 'Size',
            cBlue: 'Blue',
            cPurple: 'Purple',
            cGreen: 'Green',
            cOrange: 'Orange',
            sNormal: 'Normal',
            sLarge: 'Large',
            sSmall: 'Small',
            save: 'Save',
            close: 'Close',
            orderErr: 'Error saving order',
            saveErr: 'Error saving quiz.',
            delErr: 'Error deleting quiz.',
            confirmDel: (t) => `Are you sure you want to delete quiz "${t}"? (All its questions will be deleted!)`
        },
        syr: {
            pageTitle: 'ܫܘܐܠ̈ܐ ܕܓܘܒܝܐ - ܦܣܘܩ̈ܐ',
            missingInfo: 'ܦܘܕܐ: ܣܕܪܐ ܐܘ ܚܕܝܘܬܐ ܠܐ ܡܬܝܕܥ. ܗܦܘܟ ܘܢܣܝ ܡܢ ܕܪܝܫ.',
            backHome: 'ܗܦܘܟ ܠܦܐܬܐ ܪܫܝܬܐ',
            loading: 'ܡܛܥܢ...',
            unitTests: (t) => `ܒܘܚܢ̈ܐ: ${t}`,
            unitNotFound: 'ܚܕܝܘܬܐ ܠܐ ܐܫܬܟܚܬ',
            backGrade: (p) => `ܗܦܘܟ ܠܚܕܝ̈ܬܐ ܕܣܕܪܐ ${p}`,
            subtitle: 'ܓܒܝ ܒܘܚܢܐ ܠܫܘܪܝܐ ܕܫܘܐܠ̈ܐ',
            emptyChapters: 'ܠܝܬ ܒܘܚܢ̈ܐ ܒܗܢܐ ܠܫܢܐ ܗܫܐ.',
            loadError: 'ܦܘܕܐ ܒܛܥܢܬܐ ܕܝܕܥܬ̈ܐ',
            addBtn: 'ܐܘܣܦ ܒܘܚܢܐ ܚܕܬܐ',
            addModalTitle: 'ܐܘܣܦ ܒܘܚܢܐ ܚܕܬܐ',
            editModalTitle: 'ܫܚܠܦ ܒܘܚܢܐ',
            lblLang: 'ܠܫܢܐ ܕܦܪܣܬܐ (ܐܠܨܝܐ)',
            langPh: 'ܓܒܝ ܠܫܢܐ ܕܦܪܣܬܐ...',
            langReq: 'ܒܒܥܘ ܓܒܝ ܠܫܢܐ ܕܦܪܣܬܐ!',
            lblTitle: 'ܟܘܢܝܐ',
            titlePh: 'ܐܝܟ: ܒܘܚܢܐ ܕܦܣܘܩܐ ܩܕܡܝܐ',
            lblColor: 'ܓܘܢܐ',
            lblSize: 'ܡܫܘܚܬܐ',
            cBlue: 'ܙܪܩܐ',
            cPurple: 'ܐܪܓܘܢܐ',
            cGreen: 'ܝܪܘܩܐ',
            cOrange: 'ܢܐܪܢܓܝܐ',
            sNormal: 'ܟܝܢܝܐ',
            sLarge: 'ܪܒܐ',
            sSmall: 'ܙܥܘܪܐ',
            save: 'ܢܛܘܪ',
            close: 'ܐܚܘܕ',
            orderErr: 'ܦܘܕܐ ܒܢܛܪܬܐ ܕܛܟܣܐ',
            saveErr: 'ܦܘܕܐ ܒܢܛܪܬܐ.',
            delErr: 'ܦܘܕܐ ܒܫܘܦܢܐ.',
            confirmDel: (t) => `ܫܪܝܪܐܝܬ ܒܥܝܬ ܕܬܫܘܦ ܒܘܚܢܐ "${t}"؟ (ܟܠܗܘܢ ܫܘܐܠ̈ܐ ܢܬܫܦܘܢ!)`
        }
    };

    function normLang(raw, fb) {
        if (typeof window.normalizeLangCode === 'function') return window.normalizeLangCode(raw, fb);
        return raw || fb || 'ku_ba';
    }
    function getActiveLang() {
        return normLang(localStorage.getItem('userLanguage') || localStorage.getItem('app_active_language'), 'ku_ba');
    }
    function ct(key, ...args) {
        const lang = getActiveLang();
        const dict = QC_UI[lang] || QC_UI.ku_ba;
        const val = dict[key] !== undefined ? dict[key] : QC_UI.ku_ba[key];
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

    if (!pola || !unitId) {
        document.body.innerHTML = `<h1>${escapeHtml(ct('missingInfo'))}</h1><a href="pol.html">${escapeHtml(ct('backHome'))}</a>`;
        return;
    }
    
    const unitDocRef = db.collection(`pola${pola}_cards`).doc(unitId);
    const chaptersCollection = unitDocRef.collection('chapters');

    const chaptersGrid = document.getElementById('chapters-grid');
    const modal = document.getElementById('add-modal');
    const modalTitle = document.getElementById('modal-title');
    const closeModalBtn = document.getElementById('modalCloseBtn');
    const addForm = document.getElementById('add-form');
    const pageTitle = document.getElementById('page-title');
    
    let sortableInstance = null;
    let localChaptersCache = [];
    let loadedUnitTitle = null;

    function applyChaptersTranslations() {
        document.title = ct('pageTitle');
        const setText = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
        setText('qc-subtitle', ct('subtitle'));
        setText('lbl-chapter-lang', ct('lblLang'));
        setText('opt-chapter-lang-ph', ct('langPh'));
        setText('lbl-chapter-title', ct('lblTitle'));
        const chTitle = document.getElementById('chapter-title');
        if (chTitle) chTitle.placeholder = ct('titlePh');
        setText('lbl-chapter-color', ct('lblColor'));
        setText('opt-cc-blue', ct('cBlue'));
        setText('opt-cc-purple', ct('cPurple'));
        setText('opt-cc-green', ct('cGreen'));
        setText('opt-cc-orange', ct('cOrange'));
        setText('lbl-chapter-size', ct('lblSize'));
        setText('opt-cs-normal', ct('sNormal'));
        setText('opt-cs-large', ct('sLarge'));
        setText('opt-cs-small', ct('sSmall'));
        setText('chapter-save-btn', ct('save'));
        setText('modalCloseBtn', ct('close'));

        if (loadedUnitTitle !== null) {
            pageTitle.textContent = loadedUnitTitle ? ct('unitTests', loadedUnitTitle) : ct('unitNotFound');
        }
        const backLink = document.getElementById('back-link');
        if (backLink) {
            backLink.href = `pola-${pola}-quiz.html`;
            backLink.textContent = ct('backGrade', pola);
        }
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
        renderChapters(getScopedChapters());
    });

    function getScopedChapters() {
        const activeLang = getActiveLang();
        return localChaptersCache.filter(c => normLang(c.lang || c.dialect, 'ku_ba') === activeLang);
    }

    function loadUnitAndChapters() {
        applyChaptersTranslations();
        chaptersGrid.innerHTML = `<p style="color:var(--primary-text); text-align:center;">${escapeHtml(ct('loading'))}</p>`;
        
        unitDocRef.get().then(unitDoc => {
            loadedUnitTitle = unitDoc.exists ? (unitDoc.data().title || '') : '';
            applyChaptersTranslations();
        });
        
        chaptersCollection.orderBy('order').onSnapshot(snapshot => {
            localChaptersCache = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            renderChapters(getScopedChapters());
        }, error => {
            console.error("Error loading chapters: ", error);
            chaptersGrid.innerHTML = `<h2 style="color:red; text-align:center;">${escapeHtml(ct('loadError'))}</h2>`;
        });
    }

    function renderChapters(chapters) {
        const isAdmin = document.body.classList.contains('admin-mode');
        chaptersGrid.innerHTML = '';
        if (chapters.length === 0 && !isAdmin) {
             chaptersGrid.innerHTML = `<p style="color:var(--primary-text); text-align:center;">${escapeHtml(ct('emptyChapters'))}</p>`;
        }

        chapters.forEach(chapter => {
            const chapterElement = document.createElement('a');
            const dynamicLink = `quiz.html?pola=${encodeURIComponent(pola)}&unit=${encodeURIComponent(unitId)}&chapter=${encodeURIComponent(chapter.id)}`;
            chapterElement.href = dynamicLink;
            
            chapterElement.className = `chapter-card color-${chapter.color || 'blue'} size-${chapter.size || 'normal'}`;
            chapterElement.dataset.id = chapter.id;

            const cLang = normLang(chapter.lang || chapter.dialect, 'ku_ba');
            const langLabel = typeof window.getLanguageLabelText === 'function' ? window.getLanguageLabelText(cLang) : cLang;

            let adminControls = '';
            if (isAdmin) {
                adminControls = `
                    <div class="admin-controls">
                        <i class="fas fa-edit edit-icon"></i>
                        <i class="fas fa-trash delete-icon"></i>
                    </div>
                `;
            }
            chapterElement.innerHTML = `<span>${escapeHtml(chapter.title)}</span><span class="chapter-lang-badge">${escapeHtml(langLabel)}</span>${adminControls}`;
            chaptersGrid.appendChild(chapterElement);
        });

        if (isAdmin) {
            const addButtonElement = document.createElement('div');
            addButtonElement.className = "chapter-card add-item-card";
            addButtonElement.innerHTML = `<span><i class="fas fa-plus"></i> ${escapeHtml(ct('addBtn'))}</span>`;
            addButtonElement.addEventListener('click', () => {
                addForm.reset();
                document.getElementById('chapter-id').value = '';
                const langSel = document.getElementById('chapter-lang');
                if (langSel) langSel.value = '';
                modalTitle.innerText = ct('addModalTitle');
                modal.style.display = 'flex';
            });
            chaptersGrid.appendChild(addButtonElement);
            initSortable();
        } else {
            if (sortableInstance) {
                sortableInstance.destroy();
                sortableInstance = null;
            }
        }
    }
    
    function initSortable() {
        if (sortableInstance) sortableInstance.destroy();
        sortableInstance = new Sortable(chaptersGrid, {
            animation: 150, ghostClass: 'sortable-ghost', filter: '.add-item-card',
            onEnd: async function(evt) {
                const orderedIds = Array.from(chaptersGrid.querySelectorAll('.chapter-card:not(.add-item-card)')).map(el => el.dataset.id);
                const batch = db.batch();
                orderedIds.forEach((docId, index) => {
                    batch.update(chaptersCollection.doc(docId), { order: index });
                });
                try { await batch.commit(); } catch (error) { notify(ct('orderErr'), 'error'); }
            },
        });
    }

    closeModalBtn.addEventListener('click', () => { modal.style.display = 'none'; });
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.style.display = 'none'; });

    addForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        if(!document.body.classList.contains('admin-mode')) return;

        const langVal = document.getElementById('chapter-lang') ? normLang(document.getElementById('chapter-lang').value, '') : '';
        if (!langVal) {
            notify(ct('langReq'), 'warning');
            return;
        }

        const chapterId = document.getElementById('chapter-id').value;
        const chapterData = {
            lang: langVal,
            dialect: typeof window.langToDialect === 'function' ? window.langToDialect(langVal) : langVal,
            title: document.getElementById('chapter-title').value,
            color: document.getElementById('chapter-color').value,
            size: document.getElementById('chapter-size').value,
        };
        try {
            if (chapterId) {
                await chaptersCollection.doc(chapterId).update(chapterData);
            } else {
                chapterData.order = localChaptersCache.length;
                await chaptersCollection.add(chapterData);
            }
            modal.style.display = 'none';
        } catch (error) { notify(ct('saveErr'), 'error'); }
    });

    chaptersGrid.addEventListener('click', async function(e) {
        if (!document.body.classList.contains('admin-mode')) return;

        const icon = e.target;
        const chapterCard = icon.closest('.chapter-card');
        if (!chapterCard) return;

        const chapterId = chapterCard.dataset.id;
        const chapter = localChaptersCache.find(c => c.id === chapterId);
        if (!chapter) return;

        if (icon.classList.contains('edit-icon') || icon.classList.contains('delete-icon')) {
            e.preventDefault();
            e.stopPropagation();
        }

        if (icon.classList.contains('edit-icon')) {
            document.getElementById('chapter-id').value = chapter.id;
            const langSel = document.getElementById('chapter-lang');
            if (langSel) langSel.value = normLang(chapter.lang || chapter.dialect, 'ku_ba');
            document.getElementById('chapter-title').value = chapter.title;
            document.getElementById('chapter-color').value = chapter.color || 'blue';
            document.getElementById('chapter-size').value = chapter.size || 'normal';
            modalTitle.innerText = ct('editModalTitle');
            modal.style.display = 'flex';
        }
        if (icon.classList.contains('delete-icon')) {
            confirmAction(ct('confirmDel', chapter.title), async () => {
                try { 
                    await chaptersCollection.doc(chapterId).delete(); 
                } catch (error) { notify(ct('delErr'), 'error'); }
            });
        }
    });

    window.addEventListener('languageChanged', () => {
        applyChaptersTranslations();
        renderChapters(getScopedChapters());
    });

    loadUnitAndChapters();
});
