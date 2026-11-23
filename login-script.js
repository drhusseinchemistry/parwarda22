// =========================================================================
// Login Page Controller — Connected to Cloudflare Worker POST /login
// Supports 5 languages (ku_ba, ku_so, ar, en, syr)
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

    function getActiveLang() {
        try {
            const stored = localStorage.getItem('userLanguage') || localStorage.getItem('app_active_language');
            if (stored) return normLang(stored, 'ku_ba');
        } catch (e) {}
        return 'ku_ba';
    }

    const L_UI = {
        ku_ba: {
            pageTitle: 'چوونەژوور (Login) | پەروەردە و فێربوون',
            title: 'چوونەژوور (Login)',
            subtitle: 'بچۆ ناڤ هەژمارا خۆ دا هەموو پۆست و زەبتێن تە لسەر هەر ئامێرەکێ بهێنەڤە',
            lblUsername: 'یوزەرنەیم (Username)',
            phUsername: 'بۆ نموونە: ahmed_99',
            lblPassword: 'پاسوۆرد (Password)',
            submitText: 'چوونەژوور (Login)',
            submitting: 'چاڤەڕێ بە...',
            noAccount: 'هەژمارا تە نینە؟',
            registerLink: 'دروستکرنا هەژمارەکا نوو',
            backHome: 'زڤرین بۆ لاپەڕێ سەرەکی',
            errServerDown: 'سیستەمێ سێرڤەری ئامادە نینە.',
            errBadCreds: 'یوزەرنەیم یان پاسوۆرد خەلەتە.'
        },
        ku_so: {
            pageTitle: 'چوونەژوورەوە (Login) | پەروەردە و فێربوون',
            title: 'چوونەژوورەوە (Login)',
            subtitle: 'بچۆ ناو هەژمارەکەت تا هەموو پۆست و ڕێکخستنەکانت لەسەر هەر ئامێرێک بگەڕێنەوە',
            lblUsername: 'ناوی بەکارهێنەر (Username)',
            phUsername: 'بۆ نموونە: ahmed_99',
            lblPassword: 'وشەی نهێنی (Password)',
            submitText: 'چوونەژوورەوە (Login)',
            submitting: 'چاوەڕێ بە...',
            noAccount: 'هەژمارت نییە؟',
            registerLink: 'دروستکردنی هەژمارێکی نوێ',
            backHome: 'گەڕانەوە بۆ پەڕەی سەرەکی',
            errServerDown: 'سیستەمی سێرڤەر ئامادە نییە.',
            errBadCreds: 'ناوی بەکارهێنەر یان وشەی نهێنی هەڵەیە.'
        },
        ar: {
            pageTitle: 'تسجيل الدخول (Login) | منصة التعليم',
            title: 'تسجيل الدخول (Login)',
            subtitle: 'سجّل الدخول إلى حسابك لاستعادة جميع منشوراتك وإعداداتك على أي جهاز',
            lblUsername: 'اسم المستخدم (Username)',
            phUsername: 'مثال: ahmed_99',
            lblPassword: 'كلمة المرور (Password)',
            submitText: 'تسجيل الدخول (Login)',
            submitting: 'يرجى الانتظار...',
            noAccount: 'ليس لديك حساب؟',
            registerLink: 'إنشاء حساب جديد',
            backHome: 'العودة إلى الصفحة الرئيسية',
            errServerDown: 'نظام الخادم غير جاهز حالياً.',
            errBadCreds: 'اسم المستخدم أو كلمة المرور غير صحيحة.'
        },
        en: {
            pageTitle: 'Sign In (Login) | Education & Learning',
            title: 'Sign In (Login)',
            subtitle: 'Sign in to your account to sync all your posts and preferences across devices',
            lblUsername: 'Username',
            phUsername: 'e.g. ahmed_99',
            lblPassword: 'Password',
            submitText: 'Sign In (Login)',
            submitting: 'Please wait...',
            noAccount: "Don't have an account?",
            registerLink: 'Create a new account',
            backHome: 'Back to Home Page',
            errServerDown: 'Server system is unavailable.',
            errBadCreds: 'Incorrect username or password.'
        },
        syr: {
            pageTitle: 'ܡܥܠܢܐ (Login) | ܬܪܒܝܬܐ ܘܝܘܠܦܢܐ',
            title: 'ܡܥܠܢܐ (Login)',
            subtitle: 'ܥܘܠ ܠܚܫܒܘܢܟ ܠܡܦܠܚܘ ܟܠ ܡܠܘܐ̈ܐ ܕܝܠܟ ܥܠ ܟܠ ܬܘܩܢܐ',
            lblUsername: 'ܫܡܐ ܕܡܦܠܚܢܐ (Username)',
            phUsername: 'ܐܝܟ: ahmed_99',
            lblPassword: 'ܡܠܬܐ ܕܥܒܪܐ (Password)',
            submitText: 'ܥܘܠ (Login)',
            submitting: 'ܣܟܝ...',
            noAccount: 'ܠܝܬ ܠܟ ܚܫܒܘܢܐ؟',
            registerLink: 'ܒܪܝ ܚܫܒܘܢܐ ܚܕܬܐ',
            backHome: 'ܗܦܘܟ ܠܦܐܬܐ ܪܝܫܝܬܐ',
            errServerDown: 'ܣܝܪܒܪ ܠܐ ܡܛܝܒܐ ܝܠܗ.',
            errBadCreds: 'ܫܡܐ ܕܡܦܠܚܢܐ ܐܘ ܡܠܬܐ ܕܥܒܪܐ ܠܐ ܬܪܝܨܐ ܝܠܗ.'
        }
    };

    function lt(key) {
        const lang = getActiveLang();
        const dict = L_UI[lang] || L_UI.ku_ba;
        return dict[key] !== undefined ? dict[key] : L_UI.ku_ba[key];
    }

    const loginForm = document.getElementById('login-form');
    const loginError = document.getElementById('login-error');
    const langSelect = document.getElementById('login-lang-select');

    function applyLoginTranslations() {
        const lang = getActiveLang();
        document.title = lt('pageTitle');
        if (langSelect) langSelect.value = lang;

        const setText = (id, key) => {
            const el = document.getElementById(id);
            if (el) el.textContent = lt(key);
        };
        setText('login-title', 'title');
        setText('login-subtitle', 'subtitle');
        setText('login-lbl-username', 'lblUsername');
        setText('login-lbl-password', 'lblPassword');
        setText('login-submit-text', 'submitText');
        setText('login-no-account', 'noAccount');
        setText('login-register-link', 'registerLink');
        setText('login-back-home', 'backHome');

        const usernameInput = document.getElementById('username');
        if (usernameInput) usernameInput.placeholder = lt('phUsername');

        const arrow = document.getElementById('login-back-arrow');
        if (arrow) arrow.className = lang === 'en' ? 'fas fa-arrow-left' : 'fas fa-arrow-right';
    }

    if (langSelect) {
        langSelect.value = getActiveLang();
        langSelect.addEventListener('change', (e) => {
            const val = normLang(e.target.value, 'ku_ba');
            if (typeof window.switchAppLanguage === 'function') {
                window.switchAppLanguage(val);
            } else {
                if (typeof window.safeLocalStorageSet === 'function') {
                    window.safeLocalStorageSet('userLanguage', val);
                    window.safeLocalStorageSet('app_active_language', val);
                } else {
                    try {
                        localStorage.setItem('userLanguage', val);
                        localStorage.setItem('app_active_language', val);
                    } catch (err) {}
                }
                applyLoginTranslations();
            }
        });
    }
    window.addEventListener('languageChanged', applyLoginTranslations);
    applyLoginTranslations();

    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const username = document.getElementById('username').value.trim();
            const password = document.getElementById('password').value;

            const submitButton = loginForm.querySelector('button[type="submit"]');
            submitButton.disabled = true;
            submitButton.innerHTML = `<i class="fas fa-spinner fa-spin"></i> ${lt('submitting')}`;
            loginError.style.display = 'none';

            try {
                if (!window.CloudflareLessons) {
                    throw new Error(lt('errServerDown'));
                }

                await window.CloudflareLessons.loginAccount({
                    username: username,
                    password: password
                });

                try { localStorage.setItem('tp_pwa_post_auth_guide', '1'); } catch (e) {}
                window.location.href = 'index.html';
            } catch (error) {
                console.error('Login Error:', error);
                loginError.textContent = error.message || lt('errBadCreds');
                loginError.style.display = 'block';
                submitButton.disabled = false;
                submitButton.innerHTML = `<i class="fas fa-sign-in-alt"></i> <span id="login-submit-text">${lt('submitText')}</span>`;
            }
        });
    }
});
