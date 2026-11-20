// --- START OF FILE: pol-script.js (UNIFIED 5-LANGUAGE SUPPORT) ---
document.addEventListener('DOMContentLoaded', function () {
    if (!window.CloudflareDB || !window.CloudflareAuth) {
        console.error("CloudflareDB is not initialized!");
        return;
    }
    const db = window.CloudflareDB;
    const auth = window.CloudflareAuth;
    const configDocRef = db.collection('pageContent').doc('polPage');

    const P_UI = {
        ku_ba: {
            heading: 'قۆناغێن خواندنێ و بابەت',
            subtitle: 'وانە و کەرەستەیێن فێرکاری بۆ هەموو پۆلێن خواندنێ',
            adminTitle: 'پانێلێ ئەدمین (Admin Panel)',
            adminDesc: 'ڕێڤەبرنا بەکارهێنەران، مامۆستایان و ناڤەرۆکی',
            wenaTitle: 'سیستەمێ بەلاڤکرنا پەرتووکێ',
            wenaDesc: 'ڕێڤەبرن و بلندکرنا پۆست و لاپەڕێن پەرتووکان',
            g10Title: 'پۆلا ١٠ (دەهێ) - بابەت و مامۆستایان',
            g10Desc: 'کیمیا، فیزیا، زیندەوەر، بیرکاری، مەلزەمە و پسیار',
            g11Title: 'پۆلا ١١ (یازدێ) - بابەت و مامۆستایان',
            g11Desc: 'کیمیا، فیزیا، زیندەوەر، بیرکاری، مەلزەمە و پسیار',
            g12Title: 'پۆلا ١٢ (دوازدێ) - بابەت و مامۆستایان',
            g12Desc: 'بابەتێن وزاری، مامۆستایان، مەلزەمە، ڤیدیۆ و پسیارێن هەلبژارتن',
            postsTitle: 'پۆستێن گشتی',
            postsDesc: 'بابەت و ئاگەهداريێن گشتی',
            chatTitle: 'پشتەڤانی',
            chatDesc: 'ل گەل ماموستایێ خۆ باخڤە',
            noPerm: 'دەستوور نینە!',
            saving: '...چاڤەڕێ بە',
            saveBtn: 'پاشکەفتن',
            saveErr: 'کێشە د پاشکەفتنا زانیاریان دا چێبوو.',
            loginErr: 'ئیمەیل یان تێپەڕەوشە خەلەتە.'
        },
        ku_so: {
            heading: 'قۆناغەکانی خوێندن و بابەتەکان',
            subtitle: 'وانە و کەرەستەکانی فێرکاری بۆ گشت پۆلەکان',
            adminTitle: 'پەناڵی ئەدمین (Admin Panel)',
            adminDesc: 'بەڕێوەبردنی بەکارهێنەران، مامۆستایان و ناوەڕۆک',
            wenaTitle: 'سیستەمی بڵاوکردنەوەی پەرتووک',
            wenaDesc: 'بەڕێوەبردن و بارکردنی پەڕەکانی پەرتووک',
            g10Title: 'پۆلی ١٠ (دەیەم) - بابەت و مامۆستایان',
            g10Desc: 'کیمیا، فیزیا، زیندەزانی، بیرکاری، مەلزەمە و پرسیار',
            g11Title: 'پۆلی ١١ (یازدەیەم) - بابەت و مامۆستایان',
            g11Desc: 'کیمیا، فیزیا، زیندەزانی، بیرکاری، مەلزەمە و پرسیار',
            g12Title: 'پۆلی ١٢ (دوازدەیەم) - بابەت و مامۆستایان',
            g12Desc: 'بابەتە وزارییەکان، مامۆستایان، مەلزەمە، ڤیدیۆ و کویز',
            postsTitle: 'پۆستە گشتییەکان',
            postsDesc: 'بابەت و ئاگادارییە گشتییەکان',
            chatTitle: 'پشتگیری',
            chatDesc: 'گفتوگۆ لەگەڵ مامۆستا و ئەدمین',
            noPerm: 'مۆڵەت نییە!',
            saving: '...چاوەڕێ بە',
            saveBtn: 'پاشەکەوتکردن',
            saveErr: 'هەڵەیەک لە پاشەکەوتکردنی زانیارییەکاندا ڕوویدا.',
            loginErr: 'ئیمەیڵ یان وشەی نهێنی هەڵەیە.'
        },
        ar: {
            heading: 'المراحل الدراسية والمواد',
            subtitle: 'دروس ومواد تعليمية لجميع الصفوف',
            adminTitle: 'لوحة تحكم المشرف',
            adminDesc: 'إدارة المستخدمين والمعلمين والمحتوى',
            wenaTitle: 'نظام نشر الكتب المدرسية',
            wenaDesc: 'إدارة ورفع صفحات الكتب المدرسية',
            g10Title: 'الصف العاشر - المواد والمعلمون',
            g10Desc: 'الكيمياء، الفيزياء، الأحياء، الرياضيات، الملازم والأسئلة',
            g11Title: 'الصف الحادي عشر - المواد والمعلمون',
            g11Desc: 'الكيمياء، الفيزياء، الأحياء، الرياضيات، الملازم والأسئلة',
            g12Title: 'الصف الثاني عشر - المواد والمعلمون',
            g12Desc: 'المواد الوزارية، المعلمون، الملازم، الفيديو والاختبارات',
            postsTitle: 'المنشورات العامة',
            postsDesc: 'المواضيع والإعلانات العامة',
            chatTitle: 'الدعم والمساعدة',
            chatDesc: 'تحدث مع الدعم الفني',
            noPerm: 'لا توجد صلاحية!',
            saving: 'جاري الحفظ...',
            saveBtn: 'حفظ',
            saveErr: 'حدث خطأ أثناء حفظ البيانات.',
            loginErr: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.'
        },
        en: {
            heading: 'Study Grades & Subjects',
            subtitle: 'Lessons and study materials for all grades',
            adminTitle: 'Admin Panel',
            adminDesc: 'Manage users, teachers, and platform content',
            wenaTitle: 'Book Publishing System',
            wenaDesc: 'Manage and upload textbook pages',
            g10Title: 'Grade 10 - Subjects & Teachers',
            g10Desc: 'Chemistry, Physics, Biology, Math, Handouts & Quizzes',
            g11Title: 'Grade 11 - Subjects & Teachers',
            g11Desc: 'Chemistry, Physics, Biology, Math, Handouts & Quizzes',
            g12Title: 'Grade 12 - Subjects & Teachers',
            g12Desc: 'Ministerial subjects, Teachers, Handouts, Videos & Quizzes',
            postsTitle: 'Community Posts',
            postsDesc: 'General topics and announcements',
            chatTitle: 'Support Chat',
            chatDesc: 'Chat with support & teachers',
            noPerm: 'Permission denied!',
            saving: 'Saving...',
            saveBtn: 'Save',
            saveErr: 'Failed to save changes.',
            loginErr: 'Invalid email or password.'
        },
        syr: {
            heading: 'ܡܫܟܠܢܐ ܕܣܕܪܐ ܘܡܠܦܢܘܬܐ',
            subtitle: 'ܝܘܠܦܢܐ ܘܡܐܢܐ ܠܟܠܗܘܢ ܣܕܪܐ',
            adminTitle: 'ܦܢܠܐ ܕܡܕܒܪܢܐ',
            adminDesc: 'ܕܘܒܪܐ ܕܡܦܠܚܢܐ ܘܡܠܦܢܐ',
            wenaTitle: 'ܛܟܣܐ ܕܦܪܣܬܐ ܕܟܬܒܐ',
            wenaDesc: 'ܕܘܒܪܐ ܘܐܣܩܬܐ ܕܦܐܬܐ ܕܟܬܒܐ',
            g10Title: 'ܣܕܪܐ 10 - ܝܘܠܦܢܐ ܘܡܠܦܢܐ',
            g10Desc: 'ܟܝܡܝܐ، ܦܝܙܝܐ، ܚܝܘܬܐ، ܡܢܝܢܐ، ܡܠܙܡܐ ܘܒܘܚܢܐ',
            g11Title: 'ܣܕܪܐ 11 - ܝܘܠܦܢܐ ܘܡܠܦܢܐ',
            g11Desc: 'ܟܝܡܝܐ، ܦܝܙܝܐ، ܚܝܘܬܐ، ܡܢܝܢܐ، ܡܠܙܡܐ ܘܒܘܚܢܐ',
            g12Title: 'ܣܕܪܐ 12 - ܝܘܠܦܢܐ ܘܡܠܦܢܐ',
            g12Desc: 'ܝܘܠܦܢܐ ܘܙܝܪܝܐ، ܡܠܦܢܐ، ܡܠܙܡܐ، ܒܝܕܝܘ ܘܒܘܚܢܐ',
            postsTitle: 'ܦܪܣܐ ܓܘܢܝܐ',
            postsDesc: 'ܫܪܒܐ ܘܡܘܕܥܢܘܬܐ ܓܘܢܝܬܐ',
            chatTitle: 'ܣܡܟܐ',
            chatDesc: 'ܡܠܠ ܥܡ ܡܠܦܢܟ',
            noPerm: 'ܠܝܬ ܦܣܣܐ!',
            saving: 'ܒܢܛܪܐ...',
            saveBtn: 'ܢܛܪ',
            saveErr: 'ܦܘܕܐ ܒܢܛܪܬܐ ܕܓܠܝܬܐ.',
            loginErr: 'ܒܝܠܕܪܐ ܐܘ ܡܠܬܐ ܕܥܠܠܐ ܦܘܕܐ ܝܠܗ.'
        }
    };

    function getActiveLang() {
        const raw = localStorage.getItem('userLanguage') || localStorage.getItem('app_active_language') || 'ku_ba';
        return window.normalizeLangCode ? window.normalizeLangCode(raw, 'ku_ba') : raw;
    }
    function pT(key) {
        const l = getActiveLang();
        return (P_UI[l] && P_UI[l][key]) || P_UI.ku_ba[key] || key;
    }

    const elements = {
        pageHeading: document.getElementById('pol-page-heading'),
        pageSubtitle: document.getElementById('pol-page-subtitle'),
        adminTitle: document.getElementById('pol-admin-title'),
        adminDesc: document.getElementById('pol-admin-desc'),
        wenaTitle: document.getElementById('pol-wena-title'),
        wenaDesc: document.getElementById('pol-wena-desc'),
        grade10Title: document.getElementById('grade10-title'),
        grade10Desc: document.getElementById('grade10-desc'),
        grade11Title: document.getElementById('grade11-title'),
        grade11Desc: document.getElementById('grade11-desc'),
        grade12Title: document.getElementById('grade12-title'),
        grade12Desc: document.getElementById('grade12-desc'),
        postsTitle: document.getElementById('pol-posts-title'),
        postsDesc: document.getElementById('pol-posts-desc'),
        chatTitle: document.getElementById('pol-chat-title'),
        chatDesc: document.getElementById('pol-chat-desc'),
        footerTitle: document.getElementById('footer-title'),
        footerDescription: document.getElementById('footer-description'),
        socialIconsContainer: document.getElementById('social-icons'),
    };

    let cachedPageDoc = null;

    function applyPolTranslations() {
        if (elements.pageHeading) elements.pageHeading.textContent = pT('heading');
        if (elements.pageSubtitle) elements.pageSubtitle.textContent = pT('subtitle');
        if (elements.adminTitle) elements.adminTitle.textContent = pT('adminTitle');
        if (elements.adminDesc) elements.adminDesc.textContent = pT('adminDesc');
        if (elements.wenaTitle) elements.wenaTitle.textContent = pT('wenaTitle');
        if (elements.wenaDesc) elements.wenaDesc.textContent = pT('wenaDesc');
        if (elements.postsTitle) elements.postsTitle.textContent = pT('postsTitle');
        if (elements.postsDesc) elements.postsDesc.textContent = pT('postsDesc');
        if (elements.chatTitle) elements.chatTitle.textContent = pT('chatTitle');
        if (elements.chatDesc) elements.chatDesc.textContent = pT('chatDesc');

        const lang = getActiveLang();
        const customForLang = cachedPageDoc && cachedPageDoc.i18n && cachedPageDoc.i18n[lang]
            ? cachedPageDoc.i18n[lang]
            : (lang === 'ku_ba' ? cachedPageDoc : null);

        if (elements.grade10Title) elements.grade10Title.textContent = (customForLang && customForLang.grade10Title) || pT('g10Title');
        if (elements.grade10Desc) elements.grade10Desc.textContent = (customForLang && customForLang.grade10Desc) || pT('g10Desc');
        if (elements.grade11Title) elements.grade11Title.textContent = (customForLang && customForLang.grade11Title) || pT('g11Title');
        if (elements.grade11Desc) elements.grade11Desc.textContent = (customForLang && customForLang.grade11Desc) || pT('g11Desc');
        if (elements.grade12Title) elements.grade12Title.textContent = (customForLang && customForLang.grade12Title) || pT('g12Title');
        if (elements.grade12Desc) elements.grade12Desc.textContent = (customForLang && customForLang.grade12Desc) || pT('g12Desc');

        if (customForLang && customForLang.footerTitle && elements.footerTitle) elements.footerTitle.textContent = customForLang.footerTitle;
        if (customForLang && customForLang.footerDesc && elements.footerDescription) elements.footerDescription.textContent = customForLang.footerDesc;
    }

    const editModal = document.getElementById('edit-modal');
    const editForm = document.getElementById('edit-form');
    const openModalBtn = document.getElementById('edit-main-btn');
    const closeModalBtn = document.getElementById('modalCloseBtn');

    const loginModal = document.getElementById('login-modal');
    const loginForm = document.getElementById('login-form');
    const loginCancelBtn = document.getElementById('login-cancel-btn');
    const loginError = document.getElementById('login-error');

    const adminLoginTrigger = document.getElementById('admin-login-trigger');

    async function checkIsAdmin(user) {
        if (window.isAdminSessionUnlocked && window.isAdminSessionUnlocked()) return true;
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
    });

    async function loadPageData() {
        applyPolTranslations();
        try {
            const doc = await configDocRef.get();
            if (doc.exists) {
                cachedPageDoc = doc.data();
                applyPolTranslations();
                if (elements.socialIconsContainer) {
                    elements.socialIconsContainer.innerHTML = '';
                    if (cachedPageDoc.socialLinks) {
                        if (cachedPageDoc.socialLinks.facebook) elements.socialIconsContainer.innerHTML += `<a href="${cachedPageDoc.socialLinks.facebook}" target="_blank" rel="noopener noreferrer" aria-label="Facebook"><i class="fab fa-facebook"></i></a>`;
                        if (cachedPageDoc.socialLinks.instagram) elements.socialIconsContainer.innerHTML += `<a href="${cachedPageDoc.socialLinks.instagram}" target="_blank" rel="noopener noreferrer" aria-label="Instagram"><i class="fab fa-instagram"></i></a>`;
                        if (cachedPageDoc.socialLinks.telegram) elements.socialIconsContainer.innerHTML += `<a href="${cachedPageDoc.socialLinks.telegram}" target="_blank" rel="noopener noreferrer" aria-label="Telegram"><i class="fab fa-telegram"></i></a>`;
                    }
                }
            }
        } catch (error) {
            console.error("Error getting document:", error);
        }
    }

    function openEditModal() {
        const lang = getActiveLang();
        configDocRef.get().then(doc => {
            if (doc.exists) {
                const data = doc.data();
                const localized = (data.i18n && data.i18n[lang]) || (lang === 'ku_ba' ? data : {});
                document.getElementById('edit-profile-name').value = localized.profileName || '';
                document.getElementById('edit-profile-title').value = localized.profileTitle || '';
                document.getElementById('edit-profile-username').value = localized.profileUsername || '';
                document.getElementById('edit-grade10-title').value = localized.grade10Title || pT('g10Title');
                document.getElementById('edit-grade10-desc').value = localized.grade10Desc || pT('g10Desc');
                document.getElementById('edit-grade11-title').value = localized.grade11Title || pT('g11Title');
                document.getElementById('edit-grade11-desc').value = localized.grade11Desc || pT('g11Desc');
                document.getElementById('edit-grade12-title').value = localized.grade12Title || pT('g12Title');
                document.getElementById('edit-grade12-desc').value = localized.grade12Desc || pT('g12Desc');
                document.getElementById('edit-footer-title').value = localized.footerTitle || '';
                document.getElementById('edit-footer-desc').value = localized.footerDesc || '';
                document.getElementById('social-facebook').value = data.socialLinks?.facebook || '';
                document.getElementById('social-instagram').value = data.socialLinks?.instagram || '';
                document.getElementById('social-telegram').value = data.socialLinks?.telegram || '';
            }
        });
        editModal.style.display = 'flex';
    }

    if (editForm) {
        editForm.addEventListener('submit', async function (e) {
            e.preventDefault();
            if (!document.body.classList.contains('admin-mode')) {
                if (window.showAppToast) window.showAppToast(pT('noPerm'), 'error');
                return;
            }

            const saveButton = editForm.querySelector('.btn-save');
            saveButton.textContent = pT('saving');
            saveButton.disabled = true;

            const lang = getActiveLang();
            const localizedPayload = {
                profileName: document.getElementById('edit-profile-name').value,
                profileTitle: document.getElementById('edit-profile-title').value,
                profileUsername: document.getElementById('edit-profile-username').value,
                grade10Title: document.getElementById('edit-grade10-title').value,
                grade10Desc: document.getElementById('edit-grade10-desc').value,
                grade11Title: document.getElementById('edit-grade11-title').value,
                grade11Desc: document.getElementById('edit-grade11-desc').value,
                grade12Title: document.getElementById('edit-grade12-title').value,
                grade12Desc: document.getElementById('edit-grade12-desc').value,
                footerTitle: document.getElementById('edit-footer-title').value,
                footerDesc: document.getElementById('edit-footer-desc').value
            };

            const updatedData = {
                i18n: { [lang]: localizedPayload },
                socialLinks: {
                    facebook: document.getElementById('social-facebook').value,
                    instagram: document.getElementById('social-instagram').value,
                    telegram: document.getElementById('social-telegram').value,
                }
            };
            if (lang === 'ku_ba') {
                Object.assign(updatedData, localizedPayload);
            }

            try {
                await configDocRef.set(updatedData, { merge: true });
                editModal.style.display = 'none';
                loadPageData();
            } catch (error) {
                console.error("Error updating document:", error);
                if (window.showAppToast) window.showAppToast(pT('saveErr'), 'error');
            } finally {
                saveButton.textContent = pT('saveBtn');
                saveButton.disabled = false;
            }
        });
    }

    if (adminLoginTrigger) {
        adminLoginTrigger.addEventListener('click', () => {
            if (!auth.currentUser && loginModal) loginModal.style.display = 'flex';
        });
    }

    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const usernameVal = document.getElementById('email').value;
            const passwordVal = document.getElementById('password').value;
            loginError.style.display = 'none';
            auth.login(usernameVal, passwordVal)
                .then(() => {
                    loginModal.style.display = 'none';
                    loginForm.reset();
                })
                .catch(() => {
                    const lang = getActiveLang();
                    const dictMsg = (window.translations && window.translations[lang] && window.translations[lang].login_error_message) || pT('loginErr');
                    loginError.innerText = dictMsg;
                    loginError.style.display = 'block';
                });
        });
    }

    if (openModalBtn) {
        openModalBtn.addEventListener('click', () => { if (document.body.classList.contains('admin-mode')) openEditModal(); });
    }

    if (closeModalBtn) closeModalBtn.addEventListener('click', () => { editModal.style.display = 'none'; });
    if (editModal) editModal.addEventListener('click', (e) => { if (e.target === editModal) editModal.style.display = 'none'; });

    if (loginCancelBtn) loginCancelBtn.addEventListener('click', () => { loginModal.style.display = 'none'; });
    if (loginModal) loginModal.addEventListener('click', (e) => { if (e.target === loginModal) loginModal.style.display = 'none'; });

    window.addEventListener('languageChanged', applyPolTranslations);
    loadPageData();
});
// --- END OF FILE: pol-script.js ---
