// --- START OF FILE: script.js ---
document.addEventListener('DOMContentLoaded', function() {
    if (!window.CloudflareDB || !window.CloudflareAuth) {
        console.error("CloudflareDB is not initialized! Ensure cloudflare-db.js is loaded.");
        return;
    }
    const db = window.CloudflareDB;
    const auth = window.CloudflareAuth;

    const grade = document.body.dataset.grade;
    if (!grade) {
        console.error("Grade dataset attribute missing on body.");
        return;
    }
    const collectionName = `pola${grade}_cards`;
    const cardsCollection = db.collection(collectionName);

    const linksContainer = document.getElementById('links-container');
    const modal = document.getElementById('add-modal');
    const closeModalBtn = document.getElementById('modalCloseBtn');
    const addForm = document.getElementById('add-form');

    let sortableInstance = null;
    let localCardsCache = [];
    let isLoadingData = true;
    let loadFailed = false;

    const SQ_UI = {
        ku_ba: {
            loading: '...بارکرن',
            loadError: 'کێشەیەک د بارکرنا داتایان دا چێبوو.',
            emptyState: 'هێشتا هیچ بەشەک بۆ ڤی زمانی و ڤێ پۆلێ نینە.',
            addNewSection: 'زێدەکرنا بەشەکێ نوو یێ پسیاران',
            langLabel: 'زمانێ بەشی',
            selectLangPlaceholder: '-- زمانێ بەشی هەلبژێرە --',
            selectLangRequired: 'هیڤیدارین دیار بکەی ئەڤ بەشە بۆ کیش زمانی یە!',
            titleLabel: 'ناڤونیشان',
            descLabel: 'کورتە',
            colorLabel: 'ڕەنگ',
            colorBlue: 'شین',
            colorPurple: 'بنەفشی',
            colorGreen: 'کەسک',
            reorderError: 'کێشەیەک د پاشکەفتنا ڕیزبەندیێ دا چێبوو.',
            addError: 'کێشەیەک د زێدەکرنێ دا چێبوو.',
            addedSuccess: 'بەشێ نوو ب سەرکەفتی هاتە زێدەکرن.',
            deleteConfirm: (t) => `تو پشتراستی دڤێی بەشێ "${t}" ژێببەی؟`,
            deleteError: 'کێشەیەک د ژێبرنێ دا چێبوو.',
            deletedSuccess: 'بەش ب سەرکەفتی هاتە ژێبرن.',
            authBtnTitle: 'چوونا ژوور / دەرکەفتن'
        },
        ku_so: {
            loading: '...بارکردن',
            loadError: 'کێشەیەک لە بارکردنی زانیارییەکاندا ڕوویدا.',
            emptyState: 'هێشتا هیچ بەشێک بۆ ئەم زمانە و ئەم پۆلە نییە.',
            addNewSection: 'زیادکردنی بەشێکی نوێی پرسیارەکان',
            langLabel: 'زمانی بەش',
            selectLangPlaceholder: '-- زمانی بەش هەڵبژێرە --',
            selectLangRequired: 'تکایە دیاری بکە ئەم بەشە بۆ کام زمانەیە!',
            titleLabel: 'ناونیشان',
            descLabel: 'کورتە',
            colorLabel: 'ڕەنگ',
            colorBlue: 'شین',
            colorPurple: 'مۆر',
            colorGreen: 'سەوز',
            reorderError: 'کێشەیەک لە پاشەکەوتکردنی ڕیزبەندیدا ڕوویدا.',
            addError: 'کێشەیەک لە زیادکردندا ڕوویدا.',
            addedSuccess: 'بەشە نوێیەکە بە سەرکەوتوویی زیادکرا.',
            deleteConfirm: (t) => `دڵنیایت دەتەوێت بەشی "${t}" بسڕیتەوە؟`,
            deleteError: 'کێشەیەک لە سڕینەوەدا ڕوویدا.',
            deletedSuccess: 'بەشەکە بە سەرکەوتوویی سڕایەوە.',
            authBtnTitle: 'چوونەژوورەوە / چوونەدەرەوە'
        },
        ar: {
            loading: '...جارٍ التحميل',
            loadError: 'حدث خطأ أثناء تحميل البيانات.',
            emptyState: 'لا يوجد أي قسم لهذه المرحلة وهذه اللغة حتى الآن.',
            addNewSection: 'إضافة قسم أسئلة جديد',
            langLabel: 'لغة القسم',
            selectLangPlaceholder: '-- اختر لغة القسم --',
            selectLangRequired: 'يرجى تحديد اللغة التي ينتمي إليها هذا القسم!',
            titleLabel: 'العنوان',
            descLabel: 'الوصف المختصر',
            colorLabel: 'اللون',
            colorBlue: 'أزرق',
            colorPurple: 'بنفسجي',
            colorGreen: 'أخضر',
            reorderError: 'حدث خطأ أثناء حفظ الترتيب.',
            addError: 'حدث خطأ أثناء الإضافة.',
            addedSuccess: 'تمت إضافة القسم الجديد بنجاح.',
            deleteConfirm: (t) => `هل أنت متأكد من حذف قسم "${t}"؟`,
            deleteError: 'حدث خطأ أثناء الحذف.',
            deletedSuccess: 'تم حذف القسم بنجاح.',
            authBtnTitle: 'تسجيل الدخول / الخروج'
        },
        en: {
            loading: 'Loading...',
            loadError: 'An error occurred while loading data.',
            emptyState: 'No sections are available for this grade and language yet.',
            addNewSection: 'Add New Question Section',
            langLabel: 'Section Language',
            selectLangPlaceholder: '-- Select section language --',
            selectLangRequired: 'Please select which language this section belongs to!',
            titleLabel: 'Title',
            descLabel: 'Short Description',
            colorLabel: 'Color',
            colorBlue: 'Blue',
            colorPurple: 'Purple',
            colorGreen: 'Green',
            reorderError: 'An error occurred while saving the order.',
            addError: 'An error occurred while adding the section.',
            addedSuccess: 'New section added successfully.',
            deleteConfirm: (t) => `Are you sure you want to delete section "${t}"?`,
            deleteError: 'An error occurred while deleting.',
            deletedSuccess: 'Section deleted successfully.',
            authBtnTitle: 'Sign In / Sign Out'
        },
        syr: {
            loading: '...ܡܛܥܢܐ',
            loadError: 'ܦܘܕܐ ܗܘܐ ܒܡܛܥܢܐ ܕܝܕܥܬ̈ܐ.',
            emptyState: 'ܠܝܬ ܦܣܘܩ̈ܐ ܠܗܢܐ ܠܫܢܐ ܘܗܢܐ ܣܕܪܐ ܥܕܟܝܠ.',
            addNewSection: 'ܐܘܣܦ ܦܣܘܩܐ ܚܕܬܐ ܕܫܘܐܠ̈ܐ',
            langLabel: 'ܠܫܢܐ ܕܦܣܘܩܐ',
            selectLangPlaceholder: '-- ܓܒܝ ܠܫܢܐ ܕܦܣܘܩܐ --',
            selectLangRequired: 'ܒܒܥܘ ܓܒܝ ܠܫܢܐ ܕܦܣܘܩܐ ܗܢܐ!',
            titleLabel: 'ܟܘܬܪܐ',
            descLabel: 'ܫܘܪܪܐ ܟܪܝܐ',
            colorLabel: 'ܓܘܢܐ',
            colorBlue: 'ܙܪܩܐ',
            colorPurple: 'ܐܪܓܘܢܐ',
            colorGreen: 'ܝܪܘܩܐ',
            reorderError: 'ܦܘܕܐ ܗܘܐ ܒܢܛܪܬܐ ܕܛܟܣܐ.',
            addError: 'ܦܘܕܐ ܗܘܐ ܒܐܘܣܦܬܐ.',
            addedSuccess: 'ܦܣܘܩܐ ܚܕܬܐ ܐܬܬܘܣܦ ܒܡܟܫܪܘܬܐ.',
            deleteConfirm: (t) => `ܫܪܝܪܐܝܬ ܒܥܝܬ ܠܫܝܦܘ ܦܣܘܩܐ "${t}"؟`,
            deleteError: 'ܦܘܕܐ ܗܘܐ ܒܫܝܦܬܐ.',
            deletedSuccess: 'ܦܣܘܩܐ ܐܬܬܫܝܦ ܒܡܟܫܪܘܬܐ.',
            authBtnTitle: 'ܥܠܠܐ / ܢܦܩܬܐ'
        }
    };

    function getCurrentLang() {
        const stored = localStorage.getItem('userLanguage') || localStorage.getItem('app_active_language') || document.documentElement.lang || 'ku_ba';
        return window.normalizeLangCode ? window.normalizeLangCode(stored, 'ku_ba') : (SQ_UI[stored] ? stored : 'ku_ba');
    }

    function ui() {
        return SQ_UI[getCurrentLang()] || SQ_UI.ku_ba;
    }

    function notify(msg, type) {
        if (typeof window.showAppToast === 'function') {
            window.showAppToast(msg, type || 'info');
        } else {
            console.warn(msg);
        }
    }

    function askConfirm(msg, onYes) {
        if (typeof window.showAppConfirm === 'function') {
            window.showAppConfirm(msg, onYes);
        } else if (typeof onYes === 'function') {
            onYes();
        }
    }

    function getCardLang(card) {
        const raw = card && (card.lang || card.language || card.dialect) ? (card.lang || card.language || card.dialect) : 'ku_ba';
        return window.normalizeLangCode ? window.normalizeLangCode(raw, 'ku_ba') : raw;
    }

    function getScopedCards(cards) {
        const activeLang = getCurrentLang();
        return (cards || []).filter(card => getCardLang(card) === activeLang);
    }

    function populateCardLangSelect(selectedValue) {
        const langSelect = document.getElementById('card-lang');
        if (!langSelect) return;
        const tObj = ui();
        const curVal = selectedValue !== undefined ? selectedValue : langSelect.value;
        if (typeof window.renderLanguageSelectOptions === 'function') {
            langSelect.innerHTML = window.renderLanguageSelectOptions(curVal, true);
            const firstOpt = langSelect.querySelector('option[value=""]');
            if (firstOpt && tObj.selectLangPlaceholder) {
                firstOpt.textContent = tObj.selectLangPlaceholder;
            }
            langSelect.value = curVal || '';
        } else {
            const opts = langSelect.querySelectorAll('option');
            if (opts.length && opts[0].value === '') opts[0].textContent = tObj.selectLangPlaceholder;
            langSelect.value = curVal || '';
        }
    }

    function applyScriptTranslations() {
        const tObj = ui();
        const langLabel = document.getElementById('card-lang-label');
        const titleLabel = document.getElementById('card-title-label');
        const descLabel = document.getElementById('card-desc-label');
        const colorLabel = document.getElementById('card-color-label');
        const colorSelect = document.getElementById('card-color');
        const authBtn = document.getElementById('auth-action-btn');

        if (langLabel) langLabel.textContent = tObj.langLabel;
        if (titleLabel) titleLabel.textContent = tObj.titleLabel;
        if (descLabel) descLabel.textContent = tObj.descLabel;
        if (colorLabel) colorLabel.textContent = tObj.colorLabel;
        if (authBtn) authBtn.title = tObj.authBtnTitle;

        if (colorSelect) {
            const blueOpt = colorSelect.querySelector('option[value="blue"]');
            const purpleOpt = colorSelect.querySelector('option[value="purple"]');
            const greenOpt = colorSelect.querySelector('option[value="green"]');
            if (blueOpt) blueOpt.textContent = tObj.colorBlue;
            if (purpleOpt) purpleOpt.textContent = tObj.colorPurple;
            if (greenOpt) greenOpt.textContent = tObj.colorGreen;
        }

        populateCardLangSelect();

        if (!isLoadingData && !loadFailed) {
            renderCards(localCardsCache);
        } else if (isLoadingData && linksContainer) {
            linksContainer.innerHTML = `<p style="color:var(--primary-text);">${tObj.loading}</p>`;
        } else if (loadFailed && linksContainer) {
            linksContainer.innerHTML = `<p style="color:var(--red-accent, #ef4444);">${tObj.loadError}</p>`;
        }
    }

    async function checkIsAdmin(user) {
        if (typeof window.isAdminSessionUnlocked === 'function' && window.isAdminSessionUnlocked()) {
            return true;
        }
        if (auth && typeof auth.isAdmin === 'function' && auth.isAdmin(user)) return true;
        if (!user) return false;
        try {
            const userDoc = await db.collection('users').doc(user.uid).get();
            return userDoc.exists && userDoc.data().isAdmin === true;
        } catch (error) {
            console.error("Error verifying admin role:", error);
            return false;
        }
    }

    auth.onAuthStateChanged(async (user) => {
        const isAdmin = await checkIsAdmin(user);
        document.body.classList.toggle('admin-mode', isAdmin);

        if (!isLoadingData && !loadFailed) {
            renderCards(localCardsCache);
        }

        if (isAdmin) {
            if (!sortableInstance) initSortable();
        } else {
            if (sortableInstance) {
                sortableInstance.destroy();
                sortableInstance = null;
            }
        }
    });

    function loadAndRenderCards() {
        const tObj = ui();
        isLoadingData = true;
        loadFailed = false;
        linksContainer.innerHTML = `<p style="color:var(--primary-text);">${tObj.loading}</p>`;
        cardsCollection.orderBy('order').onSnapshot(snapshot => {
            isLoadingData = false;
            loadFailed = false;
            localCardsCache = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            renderCards(localCardsCache);
        }, error => {
            isLoadingData = false;
            loadFailed = true;
            console.error(`Error loading cards from ${collectionName}:`, error);
            linksContainer.innerHTML = `<p style="color:var(--red-accent, #ef4444);">${ui().loadError}</p>`;
        });
    }

    function escapeHtml(str) {
        return String(str || '').replace(/[&<>"']/g, s => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[s]));
    }

    function renderCards(cards) {
        const isAdmin = document.body.classList.contains('admin-mode');
        const tObj = ui();
        const activeLang = getCurrentLang();
        const scopedCards = getScopedCards(cards);
        linksContainer.innerHTML = '';

        if (scopedCards.length === 0 && !isAdmin) {
            linksContainer.innerHTML = `<p style="color:var(--secondary-text);">${tObj.emptyState}</p>`;
        }

        scopedCards.forEach(card => {
            const cardLang = getCardLang(card);
            const langLabelText = window.getLanguageLabelText ? window.getLanguageLabelText(cardLang, activeLang) : cardLang;
            const cardElement = document.createElement('a');
            cardElement.href = card.href || `quiz-chapters.html?pola=${grade}&unit=${card.id}`;
            cardElement.classList.add('action-card', card.color || 'blue');
            cardElement.dataset.id = card.id;

            cardElement.innerHTML = `
                <i class="fas fa-trash delete-icon"></i>
                <i class="fas ${escapeHtml(card.icon || 'fa-question-circle')}"></i>
                <h3>${escapeHtml(card.title)}</h3>
                <p>${escapeHtml(card.description)}</p>
                <span class="lang-badge-pill" style="display:inline-block;margin-top:8px;padding:2px 10px;border-radius:999px;font-size:0.75rem;font-weight:700;background:rgba(59,130,246,0.12);color:var(--blue-accent,#2563eb);">${escapeHtml(langLabelText)}</span>
            `;
            linksContainer.appendChild(cardElement);
        });

        if (isAdmin) {
            const addButtonElement = document.createElement('div');
            addButtonElement.className = "action-card add-item-card";
            addButtonElement.id = "addNewCardBtn";
            addButtonElement.innerHTML = `<i class="fas fa-plus"></i><h3>${escapeHtml(tObj.addNewSection)}</h3>`;
            linksContainer.appendChild(addButtonElement);

            addButtonElement.addEventListener('click', () => {
                addForm.reset();
                populateCardLangSelect('');
                modal.style.display = 'flex';
            });
            initSortable();
        }
    }

    function initSortable() {
        if (sortableInstance) sortableInstance.destroy();
        if (typeof Sortable === 'undefined') return;

        sortableInstance = new Sortable(linksContainer, {
            animation: 150,
            ghostClass: 'sortable-ghost',
            filter: '.add-item-card',
            onEnd: async function() {
                const updatedOrder = Array.from(linksContainer.querySelectorAll('.action-card:not(.add-item-card)'))
                                        .map(el => el.dataset.id);
                const batch = db.batch();
                updatedOrder.forEach((docId, index) => {
                    const docRef = cardsCollection.doc(docId);
                    batch.update(docRef, { order: index });
                });

                try {
                    await batch.commit();
                } catch (error) {
                    notify(ui().reorderError, 'error');
                    loadAndRenderCards();
                }
            },
        });
    }

    if (closeModalBtn) closeModalBtn.addEventListener('click', () => { modal.style.display = 'none'; });
    if (modal) modal.addEventListener('click', (e) => { if (e.target === modal) modal.style.display = 'none'; });

    if (addForm) {
        addForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            if (!document.body.classList.contains('admin-mode')) return;

            const selectedLangRaw = (document.getElementById('card-lang') && document.getElementById('card-lang').value || '').trim();
            if (!selectedLangRaw) {
                notify(ui().selectLangRequired, 'warning');
                return;
            }
            const cardLang = window.normalizeLangCode ? window.normalizeLangCode(selectedLangRaw, 'ku_ba') : selectedLangRaw;
            const dialect = window.langToDialect ? window.langToDialect(cardLang) : cardLang;

            const newCardData = {
                title: document.getElementById('card-title').value.trim(),
                description: document.getElementById('card-desc').value.trim(),
                color: document.getElementById('card-color').value,
                lang: cardLang,
                language: cardLang,
                dialect: dialect,
                icon: 'fa-question-circle',
                order: localCardsCache.length
            };

            try {
                const newDocRef = await cardsCollection.add(newCardData);
                const newHref = `quiz-chapters.html?pola=${grade}&unit=${newDocRef.id}`;
                await newDocRef.update({ href: newHref });
                modal.style.display = 'none';
                notify(ui().addedSuccess, 'success');
            } catch (error) {
                console.error("Error adding card:", error);
                notify(ui().addError, 'error');
            }
        });
    }

    linksContainer.addEventListener('click', function(e) {
        if (e.target.classList.contains('delete-icon')) {
            e.preventDefault();
            e.stopPropagation();
            if (!document.body.classList.contains('admin-mode')) return;
            const cardElement = e.target.closest('.action-card');
            if (!cardElement) return;
            const cardId = cardElement.dataset.id;
            const card = localCardsCache.find(c => c.id === cardId);
            const title = card ? card.title : '';
            askConfirm(ui().deleteConfirm(title), async () => {
                try {
                    await cardsCollection.doc(cardId).delete();
                    notify(ui().deletedSuccess, 'success');
                } catch (error) {
                    notify(ui().deleteError, 'error');
                }
            });
        }
    });

    window.addEventListener('languageChanged', applyScriptTranslations);

    applyScriptTranslations();
    loadAndRenderCards();
});
