// --- START OF FILE main-script.js ---
document.addEventListener('DOMContentLoaded', () => {
    // ========== SÎSTEMA GUHERTINA ZIMANAN (I18N) ==========
    const languageModal = document.getElementById('language-modal');
    const langToggleButton = document.getElementById('lang-toggle-btn');
    const langMenu = document.getElementById('lang-menu');
    const supportedLanguages = ['ku_ba', 'ku_so', 'ar', 'en', 'syr'];

    // Ensure Syriac option exists in any static language selector / menu
    [document.getElementById('language-selector'), langMenu].forEach(container => {
        if (!container) return;
        if (!container.querySelector('[data-lang="syr"]')) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = container.id === 'language-selector' ? 'btn-lang' : 'btn-lang-small';
            btn.setAttribute('data-lang', 'syr');
            btn.textContent = container.id === 'language-selector' ? 'ܣܘܪܝܝܐ (سریانی)' : 'ܣܘܪܝܝܐ';
            container.appendChild(btn);
        }
    });

    function applyLanguage(lang) {
        const norm = window.normalizeLangCode ? window.normalizeLangCode(lang, 'ku_ba') : lang;
        if (!translations[norm]) {
            console.error(`Zimanê ${lang} nehatiye dîtin!`);
            return;
        }
        if (typeof window.applyGlobalTranslations === 'function') {
            window.applyGlobalTranslations(norm);
        } else {
            const dict = translations[norm];
            document.documentElement.lang = dict.html_lang;
            document.documentElement.dir = dict.html_dir;
            document.querySelectorAll('[data-translate-key]').forEach(el => {
                const key = el.dataset.translateKey;
                if (dict[key]) {
                    if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
                        el.placeholder = dict[key];
                    } else {
                        el.textContent = dict[key];
                    }
                }
            });
        }
    }

    function setLanguage(lang) {
        const norm = window.normalizeLangCode ? window.normalizeLangCode(lang, 'ku_ba') : lang;
        if (typeof window.switchAppLanguage === 'function') {
            window.switchAppLanguage(norm);
        } else {
            localStorage.setItem('userLanguage', norm);
            localStorage.setItem('app_active_language', norm);
            applyLanguage(norm);
            window.dispatchEvent(new CustomEvent('languageChanged', { detail: { lang: norm } }));
        }
        if (languageModal) languageModal.style.display = 'none';
        if (langMenu) langMenu.classList.remove('visible');
    }

    const savedLangRaw = localStorage.getItem('userLanguage') || localStorage.getItem('app_active_language');
    const savedLang = window.normalizeLangCode ? window.normalizeLangCode(savedLangRaw, '') : savedLangRaw;
    if (savedLang && supportedLanguages.includes(savedLang)) {
        applyLanguage(savedLang);
    } else {
        applyLanguage('ku_ba');
        if (languageModal) languageModal.style.display = 'flex';
    }

    if (document.getElementById('language-selector')) {
        document.getElementById('language-selector').addEventListener('click', (e) => {
            const btn = e.target.closest('button[data-lang]');
            if (btn && btn.dataset.lang) {
                setLanguage(btn.dataset.lang);
            }
        });
    }

    if (langToggleButton && langMenu) {
        langToggleButton.addEventListener('click', (e) => {
            e.stopPropagation();
            langMenu.classList.toggle('visible');
        });

        langMenu.addEventListener('click', (e) => {
            const btn = e.target.closest('button[data-lang]');
            if (btn && btn.dataset.lang) {
                setLanguage(btn.dataset.lang);
            }
        });

        document.addEventListener('click', (e) => {
            if (!langMenu.contains(e.target) && !langToggleButton.contains(e.target)) {
                langMenu.classList.remove('visible');
            }
        });
    }

    // ========== SÎSTEMA GUHERTINA TEMAYAN (RONAHÎ/TARÎ) ==========
    const themeToggleButton = document.getElementById('theme-toggle-btn');

    function applyTheme(theme) {
        if (theme === 'dark') {
            document.documentElement.setAttribute('data-theme', 'dark');
            if (themeToggleButton) themeToggleButton.innerHTML = '<i class="fas fa-sun"></i>';
        } else {
            document.documentElement.setAttribute('data-theme', 'light');
            if (themeToggleButton) themeToggleButton.innerHTML = '<i class="fas fa-moon"></i>';
        }
    }

    function toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        localStorage.setItem('userTheme', newTheme);
        applyTheme(newTheme);
    }

    const savedTheme = localStorage.getItem('userTheme');
    if (savedTheme) {
        applyTheme(savedTheme);
    } else {
        const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
        applyTheme(prefersDark ? 'dark' : 'light');
    }

    if (themeToggleButton) {
        themeToggleButton.addEventListener('click', toggleTheme);
    }

    // ========== SÎSTEMÊ KONTROLKIRINA AUTH (CLOUDFLARE) ==========
    const authActionButton = document.getElementById('auth-action-btn');
    if (authActionButton) {
        const getCurrentCfUser = () => {
            if (window.CloudflareAuth) return window.CloudflareAuth.currentUser;
            if (window.CloudflareLessons && typeof window.CloudflareLessons.getCurrentUser === 'function') {
                return window.CloudflareLessons.getCurrentUser();
            }
            return null;
        };

        const updateAuthBtnTitle = (user) => {
            const tr = window.t ? window.t : (k) => k;
            if (user) {
                authActionButton.innerHTML = '<i class="fas fa-right-from-bracket"></i>';
                authActionButton.title = tr('logout');
            } else {
                authActionButton.innerHTML = '<i class="fas fa-right-to-bracket"></i>';
                authActionButton.title = tr('login');
            }
        };

        if (window.CloudflareAuth && typeof window.CloudflareAuth.onAuthStateChanged === 'function') {
            window.CloudflareAuth.onAuthStateChanged(updateAuthBtnTitle);
        } else {
            updateAuthBtnTitle(getCurrentCfUser());
            window.addEventListener('parwardaAuthChanged', () => updateAuthBtnTitle(getCurrentCfUser()));
        }
        window.addEventListener('languageChanged', () => updateAuthBtnTitle(getCurrentCfUser()));

        authActionButton.addEventListener('click', async () => {
            if (getCurrentCfUser()) {
                if (window.CloudflareAuth && typeof window.CloudflareAuth.signOut === 'function') {
                    await window.CloudflareAuth.signOut();
                } else if (window.CloudflareLessons && typeof window.CloudflareLessons.logoutUser === 'function') {
                    window.CloudflareLessons.logoutUser({ skipRedirect: true });
                }
                window.location.href = 'index.html';
            } else {
                window.location.href = 'login.html';
            }
        });
    }
});
// --- END OF FILE main-script.js ---
