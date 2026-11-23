// =========================================================================
// Pending Subscription Activation Page Controller — 5 Languages Supported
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

    const P_UI = {
        ku_ba: {
            pageTitle: 'چاڤەرێیا چالاککرنێ',
            title: 'هژمارا تە هاتیە تۆمارکرن',
            subtitle: 'لێ هێشتا اشتراکێ تە نەهاتیە چالاککرن.<br><br>بۆ چالاککرنێ، داخازیەکێ ب ڕێکا ئێک ژ ڤان رێکان بۆ مە فرێکە:',
            notesHtml: `<strong style="color: var(--blue-accent);">تێبینیێن گرنگ:</strong><br>- ئشتیراک بۆ ماوێ سالەکێ بتنێ <strong>5000</strong> دینارێ عێراقی یە.<br>- دشێی پارەی ب ڕێکا (<strong>FastPay</strong>) یان (<strong>FIB</strong>) فرێکەی بۆ ژمارا (<strong dir="ltr">+964 750 199 0353</strong>).<br>- پشتی پارەدانێ، وێنەکێ وەسلا خۆ دگەل داخازیا چالاککرنێ ب ڕێکا ئێک ژ ڕێکێن ل سەر فرێکە.`,
            logout: 'چوونا دەر'
        },
        ku_so: {
            pageTitle: 'چاوەڕوانی چالاککردن',
            title: 'هەژمارەکەت تۆمار کراوە',
            subtitle: 'بەڵام هێشتا بەشداربوونەکەت چالاک نەکراوە.<br><br>بۆ چالاککردن داواکاری بنێرە لە ڕێگەی:',
            notesHtml: `<strong style="color: var(--blue-accent);">تێبینییە گرنگەکان:</strong><br>- بەشداربوون بۆ ماوەی یەک ساڵ تەنها <strong>5000</strong> دیناری عێراقییە.<br>- دەتوانیت لە ڕێگەی (<strong>FastPay</strong>) یان (<strong>FIB</strong>) بینێریت بۆ (<strong dir="ltr">+964 750 199 0353</strong>).<br>- دوای پارەدان وێنەی وەسڵەکە لەگەڵ داواکاری چالاککردن بنێرە.`,
            logout: 'چوونە دەرەوە'
        },
        ar: {
            pageTitle: 'بانتظار التفعيل',
            title: 'تم تسجيل حسابك',
            subtitle: 'لكن اشتراكك لم يُفعّل بعد.<br><br>للتفعيل، أرسل طلباً عبر إحدى الوسائل التالية:',
            notesHtml: `<strong style="color: var(--blue-accent);">ملاحظات مهمة:</strong><br>- الاشتراك السنوي هو <strong>5000</strong> دينار عراقي فقط.<br>- يمكنك التحويل عبر (<strong>FastPay</strong>) أو (<strong>FIB</strong>) إلى الرقم (<strong dir="ltr">+964 750 199 0353</strong>).<br>- بعد التحويل أرسل صورة الإيصال مع طلب التفعيل.`,
            logout: 'تسجيل الخروج'
        },
        en: {
            pageTitle: 'Pending Activation',
            title: 'Your Account Is Registered',
            subtitle: 'Your subscription has not been activated yet.<br><br>To activate your account, please contact us via one of the options below:',
            notesHtml: `<strong style="color: var(--blue-accent);">Important Notes:</strong><br>- Annual subscription fee is only <strong>5,000 IQD</strong>.<br>- Transfer via <strong>FastPay</strong> or <strong>FIB</strong> to (<strong dir="ltr">+964 750 199 0353</strong>).<br>- Send a screenshot of your receipt alongside your activation request.`,
            logout: 'Sign Out'
        },
        syr: {
            pageTitle: 'ܒܣܟܝܬܐ ܕܦܥܠܬܐ',
            title: 'ܚܫܒܘܢܟ ܦܝܫ ܟܬܝܒܐ',
            subtitle: 'ܐܠܐ ܗܫܐ ܫܘܬܦܘܬܟ ܠܐ ܦܝܫܬܐ ܡܦܥܠܬܐ.<br><br>ܠܦܥܠܬܐ، ܫܕܪ ܒܥܘܬܐ ܒܚܕ ܡܢ ܗܠܝܢ ܐܘܪ̈ܚܬܐ:',
            notesHtml: `<strong style="color: var(--blue-accent);">ܬܚܫܒܝ̈ܬܐ ܐܠܨܝ̈ܬܐ:</strong><br>- ܫܘܬܦܘܬܐ ܫܢܬܢܝܬܐ <strong>5000</strong> ܕܝܢܪ̈ܐ ܒܠܚܘܕ ܝܠܗ.<br>- ܡܨܝܬ ܕܫܕܪܬ ܒܐܝܕܐ ܕ (<strong>FastPay</strong>) ܐܘ (<strong>FIB</strong>) ܠܡܢܝܢܐ (<strong dir="ltr">+964 750 199 0353</strong>).`,
            logout: 'ܢܦܘܩ'
        }
    };

    function pt(key) {
        const lang = getActiveLang();
        const dict = P_UI[lang] || P_UI.ku_ba;
        return dict[key] !== undefined ? dict[key] : P_UI.ku_ba[key];
    }

    const langSelect = document.getElementById('pending-lang-select');
    function applyPendingTranslations() {
        const lang = getActiveLang();
        document.title = pt('pageTitle');
        if (langSelect) langSelect.value = lang;
        const titleEl = document.getElementById('pending-title');
        if (titleEl) titleEl.textContent = pt('title');
        const subEl = document.getElementById('pending-subtitle');
        if (subEl) subEl.innerHTML = pt('subtitle');
        const notesEl = document.getElementById('pending-notes-body');
        if (notesEl) notesEl.innerHTML = pt('notesHtml');
        const outEl = document.getElementById('logout-btn');
        if (outEl) outEl.textContent = pt('logout');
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
                applyPendingTranslations();
            }
        });
    }
    window.addEventListener('languageChanged', applyPendingTranslations);
    applyPendingTranslations();

    const cfAuth = (typeof window !== 'undefined' && window.CloudflareAuth) ? window.CloudflareAuth : null;
    const logoutBtn = document.getElementById('logout-btn');
    const whatsappBtn = document.getElementById('whatsapp-btn');
    const telegramBtn = document.getElementById('telegram-btn');
    const smsBtn = document.getElementById('sms-btn');

    function setContactLinks(message) {
        const adminPhoneNumber = '9647501990353';
        const encodedMessage = encodeURIComponent(message);

        if (whatsappBtn) whatsappBtn.href = `https://wa.me/${adminPhoneNumber}?text=${encodedMessage}`;
        if (telegramBtn) telegramBtn.href = 'https://t.me/Dr_Hussein_chemistry';
        if (smsBtn) smsBtn.href = `sms:${adminPhoneNumber}?body=${encodedMessage}`;

        [whatsappBtn, telegramBtn, smsBtn].forEach((btn) => {
            if (btn) {
                btn.target = '_blank';
                btn.rel = 'noopener noreferrer';
            }
        });
    }

    async function checkCloudflarePendingState() {
        const user = cfAuth ? (await cfAuth.refreshMe() || cfAuth.currentUser) : null;
        if (!user) {
            window.location.href = 'index.html';
            return;
        }
        if (user.isAdmin || user.role === 'admin' || user.status === 'approved') {
            window.location.href = 'index.html';
            return;
        }

        const fullName = user.full_name || user.displayName || 'N/A';
        const username = user.username || 'N/A';
        const message = `Activation Request:\nName: ${fullName}\nUsername: ${username}\nID: ${user.id}`;
        setContactLinks(message);
    }

    checkCloudflarePendingState();

    if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
            try {
                if (cfAuth) await cfAuth.signOut();
            } catch (error) {
                console.error('Sign out error:', error);
            } finally {
                if (window.CloudflareLessons && typeof window.CloudflareLessons.logoutUser === 'function') {
                    window.CloudflareLessons.logoutUser({ skipRedirect: true });
                }
                window.location.href = 'index.html';
            }
        });
    }
});
