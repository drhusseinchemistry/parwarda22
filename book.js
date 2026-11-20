document.addEventListener('DOMContentLoaded', () => {

    // ========== KODA PARASTINÊ Û PWA (WEK BERÊ) ==========
    const overlay = document.getElementById('screenshot-overlay');
    window.addEventListener('blur', () => { overlay.style.display = 'flex'; });
    window.addEventListener('focus', () => { overlay.style.display = 'none'; });
    document.addEventListener('contextmenu', event => event.preventDefault());
    document.addEventListener('dragstart', event => {
        if (event.target.tagName === 'IMG') event.preventDefault();
    });
    let deferredPrompt;
    const installPwaBtn = document.getElementById('install-pwa-btn');
    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredPrompt = e;
        installPwaBtn.style.display = 'flex';
    });
    installPwaBtn.addEventListener('click', async () => {
        if (deferredPrompt) { deferredPrompt.prompt(); await deferredPrompt.userChoice; deferredPrompt = null; installPwaBtn.style.display = 'none'; }
    });
    window.addEventListener('appinstalled', () => { installPwaBtn.style.display = 'none'; deferredPrompt = null; });

    // ========== KODA GUHERTINA TEMAYAN Û PARASTINA ÇAVAN (WEK BERÊ) ==========
    const pdfThemeBtn = document.getElementById('pdf-theme-btn');
    const monochromeThemeBtn = document.getElementById('monochrome-theme-btn');
    const eyeCareBtn = document.getElementById('eye-care-btn');
    const bookBody = document.querySelector('.book-body');
    function applyTheme(themeName) {
        bookBody.classList.remove('pdf-theme', 'monochrome-theme');
        if (themeName) bookBody.classList.add(themeName);
        localStorage.setItem('activeTheme', themeName || '');
    }
    const savedTheme = localStorage.getItem('activeTheme');
    if (savedTheme) applyTheme(savedTheme);
    if (localStorage.getItem('eyeCareActive') === 'true') bookBody.classList.add('eye-care-active');
    pdfThemeBtn.addEventListener('click', () => {
        const isCurrentlyActive = bookBody.classList.contains('pdf-theme');
        applyTheme(isCurrentlyActive ? '' : 'pdf-theme');
    });
    monochromeThemeBtn.addEventListener('click', () => {
        const isCurrentlyActive = bookBody.classList.contains('monochrome-theme');
        applyTheme(isCurrentlyActive ? '' : 'monochrome-theme');
    });
    eyeCareBtn.addEventListener('click', () => {
        bookBody.classList.toggle('eye-care-active');
        localStorage.setItem('eyeCareActive', bookBody.classList.contains('eye-care-active'));
    });

    // ========== 5-LANGUAGE UI DICTIONARY & HELPERS ==========
    const B_UI = {
        ku_ba: {
            pageTitle: 'پەرتووک',
            protectedText: 'بۆ پاراستنێ، ناڤەرۆک ڤەشارتی یە.',
            prevTitle: 'پەرێ بەری نوکە',
            nextTitle: 'پەرێ دیڤدا',
            moreTitle: 'بژاردەیێن زێدەتر',
            pdfTheme: 'دۆخێ تاریک یێ PDF',
            monoTheme: 'ڕەش و سپی',
            eyeCare: 'پاراستنا چاڤان',
            fullscreen: 'شاشا تەمام',
            installApp: 'دابەزاندنا ئەپی',
            searchPlaceholder: 'لێگەڕیان ب ژمارە یان نڤیسینێ...',
            searchBtn: 'بگەڕێ',
            loadingWait: 'ل هیڤییا بارکرنا پەڕان بە...',
            loadingImages: 'وێنە دهێنە بارکرن، تکایە چاڤەڕێ بە...',
            invalidGrade: 'پۆل نەهاتیە دیارکرن یان خەلەتە. تکایە ژ لاپەڕێ سەرەکی ڤەگەڕە.',
            noPostsForLang: 'چ لاپەڕێن پەرتووکێ د ڤی زمانی دا بۆ پۆلا {pola} نەهاتینە دیتن.',
            noSearchResult: 'چ ئەنجام بۆ "{q}" نەهاتنە دیتن.',
            postAlt: 'لاپەڕ #'
        },
        ku_so: {
            pageTitle: 'پەرتووک',
            protectedText: 'بۆ پاراستن، ناوەڕۆک شاراوەیە.',
            prevTitle: 'لاپەڕەی پێشوو',
            nextTitle: 'لاپەڕەی دواتر',
            moreTitle: 'بژاردە زیاترەکان',
            pdfTheme: 'دۆخی تاریکی PDF',
            monoTheme: 'ڕەش و سپی',
            eyeCare: 'پاراستنی چاو',
            fullscreen: 'شاشەی تەواو',
            installApp: 'دابەزاندنی ئەپ',
            searchPlaceholder: 'گەڕان بە ژمارە یان نووسین...',
            searchBtn: 'بگەڕێ',
            loadingWait: 'تکایە چاوەڕێی باربوونی پەڕەکان بە...',
            loadingImages: 'وێنەکان باردەکرێن، تکایە چاوەڕێ بە...',
            invalidGrade: 'پۆل دیاری نەکراوە یان هەڵەیە. تکایە لە پەڕەی سەرەکییەوە بگەڕێوە.',
            noPostsForLang: 'هیچ پەڕەیەکی پەرتووک بەم زمانە بۆ پۆلی {pola} نەدۆزرایەوە.',
            noSearchResult: 'هیچ ئەنجامێک بۆ "{q}" نەدۆزرایەوە.',
            postAlt: 'پەڕە #'
        },
        ar: {
            pageTitle: 'الكتاب المدرسي',
            protectedText: 'لحماية المحتوى، الشاشة مخفية مؤقتاً.',
            prevTitle: 'الصفحة السابقة',
            nextTitle: 'الصفحة التالية',
            moreTitle: 'خيارات إضافية',
            pdfTheme: 'وضع PDF الداكن',
            monoTheme: 'أبيض وأسود',
            eyeCare: 'حماية العين',
            fullscreen: 'ملء الشاشة',
            installApp: 'تثبيت التطبيق',
            searchPlaceholder: 'ابحث برقم الصفحة أو النص...',
            searchBtn: 'بحث',
            loadingWait: 'يرجى الانتظار لتحميل الصفحات...',
            loadingImages: 'جاري تحميل الصور، يرجى الانتظار...',
            invalidGrade: 'الصف غير محدد أو غير صحيح. يرجى العودة للصفحة الرئيسية.',
            noPostsForLang: 'لا توجد صفحات كتاب متاحة بهذه اللغة للصف {pola}.',
            noSearchResult: 'لم يتم العثور على نتائج لـ "{q}".',
            postAlt: 'صفحة #'
        },
        en: {
            pageTitle: 'Textbook Viewer',
            protectedText: 'Content is hidden for protection.',
            prevTitle: 'Previous page',
            nextTitle: 'Next page',
            moreTitle: 'More options',
            pdfTheme: 'Dark PDF Mode',
            monoTheme: 'Black & White',
            eyeCare: 'Eye Care Mode',
            fullscreen: 'Fullscreen',
            installApp: 'Install App',
            searchPlaceholder: 'Search by page number or text...',
            searchBtn: 'Search',
            loadingWait: 'Loading textbook pages...',
            loadingImages: 'Downloading pages, please wait...',
            invalidGrade: 'Grade not specified or invalid. Please return to home.',
            noPostsForLang: 'No textbook pages available in this language for grade {pola}.',
            noSearchResult: 'No results found for "{q}".',
            postAlt: 'Page #'
        },
        syr: {
            pageTitle: 'ܟܬܒܐ ܕܝܘܠܦܢܐ',
            protectedText: 'ܠܢܛܝܪܘܬܐ ܕܬܚܘܝܬܐ، ܚܒܝܫܘܬܐ ܡܛܫܝܬܐ ܝܠܗ.',
            prevTitle: 'ܦܐܬܐ ܩܕܡܝܬܐ',
            nextTitle: 'ܦܐܬܐ ܐܚܪܝܬܐ',
            moreTitle: 'ܓܒܝܬܐ ܝܬܝܪܬܐ',
            pdfTheme: 'ܐܝܟܢܝܘܬܐ ܚܫܘܟܬܐ PDF',
            monoTheme: 'ܐܘܟܡܐ ܘܚܘܪܐ',
            eyeCare: 'ܢܛܝܪܘܬܐ ܕܥܝܢܐ',
            fullscreen: 'ܡܠܝܐ ܕܫܐܫܬܐ',
            installApp: 'ܡܬܒܬܐ ܕܬܛܒܝܩܐ',
            searchPlaceholder: 'ܒܨܝܐ ܒܡܢܝܢܐ ܐܘ ܟܬܒܬܐ...',
            searchBtn: 'ܒܨܝ',
            loadingWait: 'ܒܫܪܝܐ ܛܥܢܬܐ ܕܦܐܬܐ...',
            loadingImages: 'ܨܘܪܬܐ ܡܛܥܢܝܢ، ܒܦܪܩܐ ܣܒܪ...',
            invalidGrade: 'ܣܕܪܐ ܠܐ ܝܠܗ ܡܬܚܡܐ. ܕܥܘܪ ܠܦܐܬܐ ܪܫܝܬܐ.',
            noPostsForLang: 'ܠܝܬ ܦܐܬܐ ܕܟܬܒܐ ܒܗܢܐ ܠܫܢܐ ܠܣܕܪܐ {pola}.',
            noSearchResult: 'ܠܐ ܐܫܬܟܚ ܦܠܛܐ ܠـ "{q}".',
            postAlt: 'ܦܐܬܐ #'
        }
    };

    function getLang() {
        const raw = localStorage.getItem('userLanguage') || localStorage.getItem('app_active_language') || 'ku_ba';
        return window.normalizeLangCode ? window.normalizeLangCode(raw, 'ku_ba') : raw;
    }
    function bT(key) {
        const l = getLang();
        return (B_UI[l] && B_UI[l][key]) || B_UI.ku_ba[key] || key;
    }

    // ========== KODA PIRTÛKÊ Û ZOOMA NÛ (WEK BERÊ) ==========
    let rawPosts = [];
    let allPosts = [];
    let currentPageIndex = 0;
    let postsPerPage = 1;
    let isDragging = false;
    const bookView = document.getElementById('book-view');
    const bookContainer = document.getElementById('book-container');
    const prevBtn = document.getElementById('prev-page-btn');
    const nextBtn = document.getElementById('next-page-btn');
    const fullscreenBtn = document.getElementById('fullscreen-btn');
    const searchForm = document.getElementById('search-form');
    const searchInput = document.getElementById('search-input');
    const searchSubmitBtn = document.getElementById('search-submit-btn');
    
    const topControls = document.getElementById('top-controls');
    const moreOptionsBtn = document.getElementById('more-options-btn');
    const moreOptionsMenu = document.getElementById('more-options-menu');
    let controlsTimeout;

    function applyBookTranslations() {
        document.title = bT('pageTitle');
        const shotEl = document.getElementById('screenshot-overlay-text');
        if (shotEl) shotEl.textContent = bT('protectedText');
        if (prevBtn) prevBtn.title = bT('prevTitle');
        if (nextBtn) nextBtn.title = bT('nextTitle');
        if (moreOptionsBtn) moreOptionsBtn.title = bT('moreTitle');
        if (pdfThemeBtn) pdfThemeBtn.title = bT('pdfTheme');
        if (monochromeThemeBtn) monochromeThemeBtn.title = bT('monoTheme');
        if (eyeCareBtn) eyeCareBtn.title = bT('eyeCare');
        if (fullscreenBtn) fullscreenBtn.title = bT('fullscreen');
        if (installPwaBtn) installPwaBtn.title = bT('installApp');
        if (searchInput) searchInput.placeholder = bT('searchPlaceholder');
        if (searchSubmitBtn) searchSubmitBtn.textContent = bT('searchBtn');
    }

    function showControls() { clearTimeout(controlsTimeout); topControls.classList.add('controls-visible'); controlsTimeout = setTimeout(hideControls, 4000); }
    function hideControls() { topControls.classList.remove('controls-visible'); moreOptionsMenu.classList.remove('visible'); }
    bookContainer.addEventListener('click', showControls);
    bookContainer.addEventListener('mousemove', showControls);
    bookContainer.addEventListener('touchstart', showControls, { passive: true });
    moreOptionsBtn.addEventListener('click', (e) => { e.stopPropagation(); moreOptionsMenu.classList.toggle('visible'); showControls(); });
    
    const urlParams = new URLSearchParams(window.location.search);
    const pola = urlParams.get('pola');
    
    const savedPageIndex = sessionStorage.getItem(`lastPageIndex_pola${pola}`);
    if (savedPageIndex) {
        currentPageIndex = parseInt(savedPageIndex, 10);
    }

    applyBookTranslations();

    if (!pola || !['10', '11', '12'].includes(pola)) {
        bookView.innerHTML = `<p class="loading-text">${bT('invalidGrade')}</p>`;
        document.getElementById('top-controls').style.display = 'none';
        return;
    }
    
    const dbPath = `pola${pola}_imagesData`;
    const cfDb = (typeof window !== 'undefined' && (window.CloudflareDB || window.db)) ? (window.CloudflareDB || window.db) : null;

    function filterPostsByActiveLanguage() {
        const activeLang = getLang();
        allPosts = rawPosts.filter(p => {
            const pLang = window.normalizeLangCode
                ? window.normalizeLangCode(p.lang || p.language || p.dialect, 'ku_ba')
                : (p.lang || 'ku_ba');
            return pLang === activeLang;
        });
    }

    function updatePostsPerPage() {
        const isLandscape = window.matchMedia("(orientation: landscape)").matches;
        const isWideScreen = window.innerWidth >= 768;
        const newPostsPerPage = (isLandscape || isWideScreen) ? 2 : 1;
        if (postsPerPage !== newPostsPerPage) {
            postsPerPage = newPostsPerPage;
            if (currentPageIndex % postsPerPage !== 0) {
                currentPageIndex = Math.floor(currentPageIndex / postsPerPage) * postsPerPage;
            }
            renderBookView();
        }
    }

    function renderBookView() {
        if (!bookView) return;
        if (allPosts.length === 0) {
            bookView.innerHTML = `<p class="loading-text">${bT('noPostsForLang').replace('{pola}', pola)}</p>`;
            if (prevBtn) prevBtn.disabled = true;
            if (nextBtn) nextBtn.disabled = true;
            return;
        }
        bookView.innerHTML = '';
        if (currentPageIndex < 0) currentPageIndex = 0;
        if (currentPageIndex >= allPosts.length) currentPageIndex = Math.floor((allPosts.length - 1) / postsPerPage) * postsPerPage;
        
        const pagePosts = allPosts.slice(currentPageIndex, Math.min(currentPageIndex + postsPerPage, allPosts.length));
        pagePosts.forEach((post) => {
            const img = document.createElement('img');
            img.alt = `${bT('postAlt')}${post.id}`;
            img.draggable = false;
            img.addEventListener('click', (e) => {
                e.stopPropagation();
                if (isDragging) return;
                createZoomOverlay(img.src);
            });
            bookView.appendChild(img);
            img.src = post.imageUrl;
        });
        prevBtn.disabled = (currentPageIndex === 0);
        nextBtn.disabled = (currentPageIndex + postsPerPage >= allPosts.length);
        preloadAdjacentImages(currentPageIndex);

        sessionStorage.setItem(`lastPageIndex_pola${pola}`, currentPageIndex);
    }
    
    function createZoomOverlay(src) {
        const zoomOverlay = document.createElement('div');
        zoomOverlay.classList.add('zoom-overlay');
        const panzoomWrapper = document.createElement('div');
        panzoomWrapper.classList.add('panzoom-wrapper');
        const zoomedImg = document.createElement('img');
        zoomedImg.src = src;
        panzoomWrapper.appendChild(zoomedImg);
        zoomOverlay.appendChild(panzoomWrapper);
        document.body.appendChild(zoomOverlay);
        const panzoom = Panzoom(zoomedImg, { maxScale: 10, minScale: 1, contain: 'outside' });
        panzoomWrapper.addEventListener('wheel', panzoom.zoomWithWheel, { passive: false });
        zoomOverlay.addEventListener('click', () => { document.body.removeChild(zoomOverlay); });
    }

    function preloadAdjacentImages(currentIndex) {
        const preloadCount = postsPerPage * 2;
        for (let i = 1; i <= preloadCount; i++) {
            const nextIndex = currentIndex + i;
            if (nextIndex < allPosts.length) {
                const post = allPosts[nextIndex];
                if (post && post.imageUrl) { (new Image()).src = post.imageUrl; }
            }
        }
    }

    if (!cfDb) {
        rawPosts = [];
        allPosts = [];
        bookView.innerHTML = `<p class="loading-text">${bT('noPostsForLang').replace('{pola}', pola)}</p>`;
    } else {
        cfDb.collection(dbPath).onSnapshot(snapshot => {
            if (snapshot && !snapshot.empty) {
                bookView.innerHTML = `<p class="loading-text">${bT('loadingImages')}</p>`;
                rawPosts = snapshot.docs
                    .map(doc => ({ id: doc.id, ...doc.data() }))
                    .sort((a, b) => (parseInt(a.id, 10) || 0) - (parseInt(b.id, 10) || 0));
                filterPostsByActiveLanguage();
                updatePostsPerPage();
                renderBookView();
                setTimeout(showControls, 500);
            } else {
                rawPosts = [];
                allPosts = [];
                bookView.innerHTML = `<p class="loading-text">${bT('noPostsForLang').replace('{pola}', pola)}</p>`;
            }
        }, error => {
            console.error('Error loading textbook pages from Cloudflare:', error);
            rawPosts = [];
            allPosts = [];
            bookView.innerHTML = `<p class="loading-text">${bT('noPostsForLang').replace('{pola}', pola)}</p>`;
        });
    }

    window.addEventListener('languageChanged', () => {
        applyBookTranslations();
        filterPostsByActiveLanguage();
        currentPageIndex = 0;
        renderBookView();
    });

    prevBtn.addEventListener('click', () => { if (currentPageIndex > 0) { currentPageIndex -= postsPerPage; renderBookView(); } });
    nextBtn.addEventListener('click', () => { if (currentPageIndex + postsPerPage < allPosts.length) { currentPageIndex += postsPerPage; renderBookView(); } });
    window.addEventListener('resize', updatePostsPerPage);
    window.matchMedia("(orientation: landscape)").addEventListener("change", updatePostsPerPage);

    function toggleFullScreen() {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(err => {});
        } else if (document.exitFullscreen) { document.exitFullscreen(); }
    }
    fullscreenBtn.addEventListener('click', toggleFullScreen);
    
    if (urlParams.get('fullscreen') === 'true') {
        document.body.addEventListener('click', toggleFullScreen, { once: true });
        document.body.addEventListener('touchend', toggleFullScreen, { once: true });
    }

    searchForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const rawQ = searchInput.value.trim();
        const searchQuery = rawQ.toLowerCase();
        if (!searchQuery || allPosts.length === 0) return;
        const postIndex = allPosts.findIndex(post => post.id.toString().toLowerCase() === searchQuery || (post.nivisin && post.nivisin.toLowerCase().includes(searchQuery)));
        if (postIndex !== -1) { currentPageIndex = postIndex - (postIndex % postsPerPage); renderBookView(); searchInput.value = ''; searchInput.blur(); } 
        else {
            const msg = bT('noSearchResult').replace('{q}', rawQ);
            if (window.showAppToast) window.showAppToast(msg, 'warning');
        }
    });
    
    const externalLinkOverlay = document.getElementById('external-link-overlay');
    const externalLinkContent = document.querySelector('.external-link-content');
    const leftTapArea = document.getElementById('left-tap-area');
    let lastTap = 0; const doubleTapDelay = 300; let overlayTouchStartX = 0; let overlayTouchMoveX = 0;
    
    const iframeOverlay = document.getElementById('iframe-overlay-container');
    const toolIframe = document.getElementById('tool-iframe');
    const closeIframeBtn = document.querySelector('.close-iframe-btn');

    function toggleExternalOverlay(forceHide = false) { if (forceHide || externalLinkOverlay.classList.contains('visible')) { externalLinkOverlay.classList.remove('visible'); externalLinkContent.style.transform = 'translateX(0)'; } else { externalLinkOverlay.classList.add('visible'); } }
    
    leftTapArea.addEventListener('touchstart', (e) => { const currentTime = new Date().getTime(); const tapLength = currentTime - lastTap; if (tapLength < doubleTapDelay && tapLength > 0) { e.preventDefault(); } lastTap = currentTime; }, { passive: false });
    
    externalLinkOverlay.addEventListener('click', (e) => { if (e.target === externalLinkOverlay) { toggleExternalOverlay(true); } });
    externalLinkOverlay.addEventListener('touchstart', (e) => { overlayTouchStartX = e.touches[0].clientX; overlayTouchMoveX = overlayTouchStartX; externalLinkContent.style.transition = 'none'; }, { passive: true });
    externalLinkOverlay.addEventListener('touchmove', (e) => { overlayTouchMoveX = e.touches[0].clientX; const diff = overlayTouchMoveX - overlayTouchStartX; if (diff < 0) { externalLinkContent.style.transform = `translateX(${diff}px)`; } }, { passive: true });
    externalLinkOverlay.addEventListener('touchend', (e) => { const diff = overlayTouchMoveX - overlayTouchStartX; externalLinkContent.style.transition = 'transform 0.3s ease-out'; if (diff < -80) { toggleExternalOverlay(true); } else { externalLinkContent.style.transform = 'translateX(0)'; } });

    let touchStartCoords = { x: 0, y: 0 };
    let touchEndCoords = { x: 0, y: 0 };
    let touchStartTime = 0;
    let initialTouches = 0;
    const swipeThreshold = 60; 

    function showTool(tool) {
        let src = '';
        if (tool === 'calculator') {
            src = 'calculated.html';
        } else if (tool === 'board') {
            src = 'board.html';
        }

        if (src) {
            if (toolIframe.dataset.currentTool !== tool) {
                 toolIframe.src = src;
                 toolIframe.dataset.currentTool = tool;
            }
            iframeOverlay.style.display = 'flex';
        }
    }

    function hideTool() {
        iframeOverlay.style.display = 'none';
    }
    closeIframeBtn.addEventListener('click', hideTool);

    bookContainer.addEventListener('touchstart', e => {
        initialTouches = e.touches.length;
        touchStartTime = new Date().getTime();
        touchStartCoords = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        touchEndCoords = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        isDragging = false;
    }, { passive: true });

    bookContainer.addEventListener('touchmove', e => {
        if (e.touches.length > 0) {
            touchEndCoords = { x: e.touches[0].clientX, y: e.touches[0].clientY };
            if (Math.abs(touchEndCoords.x - touchStartCoords.x) > 10 || Math.abs(touchEndCoords.y - touchStartCoords.y) > 10) {
                isDragging = true;
            }
        }
    }, { passive: true });

    bookContainer.addEventListener('touchend', e => {
        const touchEndTime = new Date().getTime();
        const duration = touchEndTime - touchStartTime;

        if (duration < 600) { 
            const deltaX = touchEndCoords.x - touchStartCoords.x;
            const deltaY = touchEndCoords.y - touchStartCoords.y;

            if (initialTouches === 1) {
                if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > swipeThreshold) {
                    if (deltaX < 0) nextBtn.click();
                    else prevBtn.click();
                } else if (Math.abs(deltaY) > Math.abs(deltaX) && Math.abs(deltaY) > swipeThreshold) {
                    if (deltaY > 0) {
                        window.location.href = `pola-${pola}.html`;
                    }
                }
            } else if (initialTouches === 2) {
                if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > swipeThreshold) {
                    if (deltaX < 0) {
                        showTool('calculator');
                    } else {
                        showTool('board');
                    }
                } else if (Math.abs(deltaY) > Math.abs(deltaX) && Math.abs(deltaY) > swipeThreshold) {
                    if (deltaY > 0) {
                        window.location.href = `pola-${pola}-quiz.html`;
                    }
                }
            }
        }
        initialTouches = 0;
        isDragging = false; 
    });

});
