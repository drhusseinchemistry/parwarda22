/**
 * Universal 5-Icon File Viewer Toolbar (Dark PDF, Monochrome B&W, Eye Care Filter, Fullscreen, Install App)
 * Mirrors book.html (#more-options-btn / #more-options-menu) across all file viewers:
 * Images, PDFs, HTML lessons, PowerPoint previews, Teacher Profiles, Community Posts, Chat Lightbox.
 */
(function (global) {
    'use strict';

    if (typeof document === 'undefined') return;

    const THEME_STORAGE_KEY = 'activeTheme';
    const EYE_STORAGE_KEY = 'eyeCareActive';

    const ICONS = {
        dots: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/></svg>',
        pdfTheme: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm0 18a8 8 0 1 1 8-8 8 8 0 0 1-8 8zM12 4a8 8 0 0 0 0 16V4z"/></svg>',
        monochrome: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z"/></svg>',
        eyeCare: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5C21.27 7.61 17 4.5 12 4.5zm0 13a5.5 5.5 0 1 1 0-11 5.5 5.5 0 0 1 0 11zm0-8a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z"/></svg>',
        expand: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 2h-2v3h-3v2h5v-5zm-3-4V5h-3v2h3v3z"/></svg>',
        collapse: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 16h3v3h2v-5H5v2zm3-8H5v2h5V5H8v3zm6 11h2v-3h3v-2h-5v5zm2-11V5h-2v5h5V8h-3z"/></svg>',
        installApp: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3L1 9l11 6 9-4.91V17h2V9L12 3zm0 8.48L5.53 8.35 12 5l6.47 3.35L12 11.48zM17 15.32V12l-5 2.73L7 12v3.32L12 18l5-2.68z"/></svg>'
    };

    const LABELS = {
        ku_ba: {
            moreTitle: 'بژاردەیێن زێدەتر',
            pdfTheme: 'دۆخێ تاریک یێ PDF / فایلان',
            monoTheme: 'ڕەش و سپی',
            eyeCare: 'فلتەرێ پاراستنا چاڤان',
            fullscreen: 'شاشا تەمام',
            installApp: 'دابەزاندنا ئەپی',
            alreadyInstalled: 'ئەپ ب خۆی لسەر ئامێرێ تە هاتیە دابەزاندن.',
            installHint: 'بۆ دابەزاندنا ئەپی ژ مینیویا براوزەری "Install app" یان "Add to Home Screen" هەلبژێرە.',
            pdfLoading: 'فایلێ PDF دهێتە ڤەکرن...',
            pdfPageOf: 'لاپەڕە',
            pdfFitWidth: 'پڕکرنا شاشێ',
            pdfZoomIn: 'مەزنکرن',
            pdfZoomOut: 'بچووککرن',
            pdfOpenExternal: 'ڤەکرنا دەرەکی',
            pdfFallbackHint: 'ئەگەر فایل نەهێتە نیشاندان، دشێی ب ڕاستەوخۆ ڤەکەی:'
        },
        ku_so: {
            moreTitle: 'بژاردە زیاترەکان',
            pdfTheme: 'دۆخی تاریکی PDF / فایل',
            monoTheme: 'ڕەش و سپی',
            eyeCare: 'فلتەری پاراستنی چاو',
            fullscreen: 'شاشەی تەواو',
            installApp: 'دابەزاندنی ئەپ',
            alreadyInstalled: 'ئەپەکە پێشتر لەسەر ئامێرەکەت دابەزێنراوە.',
            installHint: 'بۆ دابەزاندنی ئەپ لە مێنووی براوزەر "Install app" یان "Add to Home Screen" هەڵبژێرە.',
            pdfLoading: 'فایلی PDF دەکرێتەوە...',
            pdfPageOf: 'لاپەڕە',
            pdfFitWidth: 'پڕکردنەوەی شاشە',
            pdfZoomIn: 'گەورەکردن',
            pdfZoomOut: 'بچووککردنەوە',
            pdfOpenExternal: 'کردنەوەی دەرەکی',
            pdfFallbackHint: 'ئەگەر فایلەکە پیشان نەدرا، دەتوانیت ڕاستەوخۆ بیکەیتەوە:'
        },
        ar: {
            moreTitle: 'خيارات إضافية',
            pdfTheme: 'الوضع الداكن للملفات و PDF',
            monoTheme: 'أبيض وأسود',
            eyeCare: 'فلتر راحة وحماية العين',
            fullscreen: 'ملء الشاشة',
            installApp: 'تثبيت التطبيق',
            alreadyInstalled: 'التطبيق مثبت بالفعل على جهازك.',
            installHint: 'لتثبيت التطبيق، اختر "تثبيت التطبيق" أو "إضافة إلى الشاشة الرئيسية" من قائمة المتصفح.',
            pdfLoading: 'جاري فتح ملف PDF...',
            pdfPageOf: 'صفحة',
            pdfFitWidth: 'ملاءمة العرض',
            pdfZoomIn: 'تكبير',
            pdfZoomOut: 'تصغير',
            pdfOpenExternal: 'فتح خارجياً',
            pdfFallbackHint: 'إذا تعذر العرض المباشر، يمكنك فتحه مباشرة:'
        },
        en: {
            moreTitle: 'More options',
            pdfTheme: 'Dark File / PDF Mode',
            monoTheme: 'Black & White',
            eyeCare: 'Eye Comfort Filter',
            fullscreen: 'Fullscreen',
            installApp: 'Install App',
            alreadyInstalled: 'The app is already installed on your device.',
            installHint: 'To install the app, choose "Install app" or "Add to Home Screen" from your browser menu.',
            pdfLoading: 'Opening PDF document...',
            pdfPageOf: 'Page',
            pdfFitWidth: 'Fit width',
            pdfZoomIn: 'Zoom in',
            pdfZoomOut: 'Zoom out',
            pdfOpenExternal: 'Open externally',
            pdfFallbackHint: 'If the preview is unavailable, you can open it directly:'
        },
        syr: {
            moreTitle: 'ܓܒܝܬܐ ܝܬܝܪܬܐ',
            pdfTheme: 'ܐܝܟܢܝܘܬܐ ܚܫܘܟܬܐ PDF',
            monoTheme: 'ܐܘܟܡܐ ܘܚܘܪܐ',
            eyeCare: 'ܢܛܝܪܘܬܐ ܕܥܝܢܐ',
            fullscreen: 'ܡܠܝܐ ܕܫܐܫܬܐ',
            installApp: 'ܡܬܒܬܐ ܕܬܛܒܝܩܐ',
            alreadyInstalled: 'ܬܛܒܝܩܐ ܡܬܝܒܐ ܝܠܗ ܟܒܪ.',
            installHint: 'ܠܡܬܒܬܐ ܕܬܛܒܝܩܐ ܓܒܝ "Install app" ܡܢ ܡܝܢܘ ܕܡܦܬܚܢܐ.',
            pdfLoading: 'ܦܬܚܐ ܕ PDF...',
            pdfPageOf: 'ܦܐܬܐ',
            pdfFitWidth: 'ܡܠܝܐ ܕܦܬܝܘܬܐ',
            pdfZoomIn: 'ܪܒܝܘܬܐ',
            pdfZoomOut: 'ܙܥܘܪܘܬܐ',
            pdfOpenExternal: 'ܦܬܚܐ ܒܪܝܐ',
            pdfFallbackHint: 'ܐܢ ܠܐ ܡܬܚܙܐ، ܡܨܝܬ ܕܬܦܬܚ ܝܬܗ:'
        }
    };

    function getLang() {
        try {
            const raw = localStorage.getItem('userLanguage') || localStorage.getItem('app_active_language') || 'ku_ba';
            if (typeof global.normalizeLangCode === 'function') {
                return global.normalizeLangCode(raw, 'ku_ba');
            }
            if (LABELS[raw]) return raw;
        } catch (e) {}
        return 'ku_ba';
    }

    function t(key) {
        const lang = getLang();
        return (LABELS[lang] && LABELS[lang][key]) || LABELS.ku_ba[key] || key;
    }

    let localDeferredPrompt = global.__tpDeferredInstallPrompt || null;
    global.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        localDeferredPrompt = e;
        global.__tpDeferredInstallPrompt = e;
    });
    global.addEventListener('appinstalled', () => {
        localDeferredPrompt = null;
        global.__tpDeferredInstallPrompt = null;
    });

    function getSavedTheme() {
        try {
            const val = localStorage.getItem(THEME_STORAGE_KEY) || '';
            if (val === 'pdf-theme' || val === 'monochrome-theme') return val;
        } catch (e) {}
        return '';
    }

    function isEyeCareSaved() {
        try {
            return localStorage.getItem(EYE_STORAGE_KEY) === 'true';
        } catch (e) {}
        return false;
    }

    function setSavedTheme(themeName) {
        try {
            localStorage.setItem(THEME_STORAGE_KEY, themeName || '');
        } catch (e) {}
        syncAllInstances();
    }

    function setEyeCareSaved(active) {
        try {
            localStorage.setItem(EYE_STORAGE_KEY, active ? 'true' : 'false');
        } catch (e) {}
        syncAllInstances();
    }

    function injectStyles() {
        if (document.getElementById('fvt-global-styles')) return;
        const style = document.createElement('style');
        style.id = 'fvt-global-styles';
        style.textContent = `
            .fvt-root {
                position: relative;
            }
            .fvt-header-elevated {
                position: relative;
                z-index: 60 !important;
            }
            .fvt-eye-overlay {
                position: absolute;
                inset: 0;
                background-color: #f7dca9;
                opacity: 0;
                mix-blend-mode: multiply;
                pointer-events: none;
                z-index: 45;
                transition: opacity 0.25s ease;
                border-radius: inherit;
            }
            .fvt-root.fvt-eye-care-active > .fvt-eye-overlay {
                opacity: 0.28;
            }
            .fvt-root.fvt-pdf-theme .fvt-viewport {
                background-color: #000000 !important;
            }
            .fvt-root.fvt-pdf-theme .fvt-viewport img,
            .fvt-root.fvt-pdf-theme .fvt-viewport iframe,
            .fvt-root.fvt-pdf-theme .fvt-viewport embed,
            .fvt-root.fvt-pdf-theme .fvt-viewport object,
            .fvt-root.fvt-pdf-theme .fvt-viewport canvas,
            .fvt-root.fvt-pdf-theme .fvt-media {
                filter: invert(1) hue-rotate(180deg) !important;
                transition: filter 0.25s ease;
            }
            .fvt-root.fvt-monochrome-theme .fvt-viewport {
                background-color: #000000 !important;
            }
            .fvt-root.fvt-monochrome-theme .fvt-viewport img,
            .fvt-root.fvt-monochrome-theme .fvt-viewport iframe,
            .fvt-root.fvt-monochrome-theme .fvt-viewport embed,
            .fvt-root.fvt-monochrome-theme .fvt-viewport object,
            .fvt-root.fvt-monochrome-theme .fvt-viewport canvas,
            .fvt-root.fvt-monochrome-theme .fvt-media {
                filter: grayscale(1) invert(1) !important;
                transition: filter 0.25s ease;
            }
            .fvt-widget {
                position: relative;
                display: inline-flex;
                align-items: center;
                flex-shrink: 0;
                z-index: 80;
            }
            .fvt-widget.fvt-floating {
                position: fixed;
                top: 18px;
                left: 24px;
                right: auto;
                z-index: 100020;
            }
            .fvt-more-btn {
                width: 34px;
                height: 34px;
                border-radius: 50%;
                border: 1px solid rgba(148, 163, 184, 0.38);
                background: rgba(148, 163, 184, 0.16);
                color: var(--primary-text, #1f2937);
                display: inline-flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                padding: 0;
                transition: background-color 0.2s, border-color 0.2s, transform 0.15s;
            }
            .fvt-more-btn:hover {
                background: rgba(148, 163, 184, 0.28);
            }
            .fvt-more-btn svg {
                width: 19px;
                height: 19px;
                display: block;
            }
            .fvt-widget.fvt-floating .fvt-more-btn {
                width: 38px;
                height: 38px;
                background: rgba(255, 255, 255, 0.92);
                color: #1e293b;
                border: 1px solid rgba(255, 255, 255, 0.7);
                box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35);
            }
            .fvt-more-menu {
                position: absolute;
                top: calc(100% + 7px);
                inset-inline-end: 0;
                background-color: rgba(255, 255, 255, 0.96);
                backdrop-filter: blur(10px);
                -webkit-backdrop-filter: blur(10px);
                border-radius: 14px;
                border: 1px solid rgba(148, 163, 184, 0.3);
                box-shadow: 0 8px 24px rgba(0, 0, 0, 0.22);
                display: flex;
                flex-direction: column;
                gap: 6px;
                padding: 8px;
                transform-origin: top;
                transform: scale(0.95);
                opacity: 0;
                pointer-events: none;
                transition: transform 0.18s ease, opacity 0.18s ease;
                z-index: 100050;
            }
            .fvt-widget.fvt-floating .fvt-more-menu {
                left: 0;
                right: auto;
            }
            .fvt-more-menu.visible {
                transform: scale(1);
                opacity: 1;
                pointer-events: auto;
            }
            .fvt-opt-btn {
                width: 36px;
                height: 36px;
                border-radius: 50%;
                border: none;
                background: transparent;
                color: #333333;
                display: flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                padding: 0;
                transition: background-color 0.18s, color 0.18s, box-shadow 0.18s, transform 0.12s;
            }
            .fvt-opt-btn:hover {
                background-color: rgba(0, 0, 0, 0.08);
            }
            .fvt-opt-btn.active {
                background-color: rgba(37, 99, 235, 0.14);
                color: #1d4ed8;
                box-shadow: inset 0 0 0 1.5px rgba(37, 99, 235, 0.45);
            }
            .fvt-opt-btn svg {
                width: 21px;
                height: 21px;
                display: block;
            }
            .fvt-root:fullscreen,
            .fvt-root.fvt-pseudo-fullscreen {
                position: fixed !important;
                inset: 0 !important;
                width: 100vw !important;
                height: 100vh !important;
                max-width: 100vw !important;
                max-height: 100vh !important;
                margin: 0 !important;
                border-radius: 0 !important;
                z-index: 9999999 !important;
            }
            .fvt-root:fullscreen .fvt-viewport,
            .fvt-root.fvt-pseudo-fullscreen .fvt-viewport {
                max-height: none !important;
                height: calc(100vh - 66px) !important;
                flex: 1 1 auto !important;
            }
            .fvt-pdf-shell {
                width: 100%;
                height: min(74vh, 680px);
                min-height: 440px;
                align-self: stretch;
                display: flex;
                flex-direction: column;
                background: #0f172a;
                color: #f8fafc;
                overflow: hidden;
            }
            .fvt-root:fullscreen .fvt-pdf-shell,
            .fvt-root.fvt-pseudo-fullscreen .fvt-pdf-shell {
                height: 100%;
                max-height: none;
            }
            .fvt-pdf-bar {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                padding: 8px 12px;
                background: #0b1220;
                border-bottom: 1px solid rgba(148, 163, 184, 0.22);
                font-size: 0.82rem;
                flex-wrap: wrap;
                flex-shrink: 0;
            }
            .fvt-pdf-controls {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                flex-wrap: wrap;
            }
            .fvt-pdf-btn {
                border: 1px solid rgba(148, 163, 184, 0.35);
                background: rgba(30, 41, 59, 0.9);
                color: #f8fafc;
                border-radius: 8px;
                padding: 5px 10px;
                min-height: 30px;
                font-size: 0.78rem;
                font-weight: 700;
                font-family: inherit;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                gap: 5px;
                text-decoration: none;
                -webkit-tap-highlight-color: transparent !important;
                outline: none !important;
            }
            .fvt-pdf-btn:hover {
                background: rgba(37, 99, 235, 0.25);
                border-color: #3b82f6;
            }
            .fvt-pdf-scroll {
                flex: 1;
                width: 100%;
                overflow-y: auto;
                overflow-x: auto;
                -webkit-overflow-scrolling: touch;
                padding: 12px 8px 24px;
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 12px;
                background: #1e293b;
            }
            .fvt-pdf-page-wrap {
                position: relative;
                background: #ffffff;
                border-radius: 6px;
                box-shadow: 0 6px 20px rgba(0, 0, 0, 0.35);
                overflow: hidden;
                max-width: 100%;
                display: flex;
                align-items: center;
                justify-content: center;
                min-height: 220px;
                width: fit-content;
            }
            .fvt-pdf-page-wrap canvas {
                display: block;
                max-width: none;
                height: auto;
            }
            .fvt-pdf-page-num {
                position: absolute;
                bottom: 8px;
                inset-inline-end: 8px;
                background: rgba(15, 23, 42, 0.72);
                color: #f8fafc;
                font-size: 0.7rem;
                font-weight: 700;
                padding: 2px 8px;
                border-radius: 999px;
                pointer-events: none;
            }
            .fvt-pdf-status {
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                gap: 12px;
                padding: 40px 20px;
                text-align: center;
                color: #e2e8f0;
                margin: auto;
            }
            .fvt-pdf-spinner {
                width: 36px;
                height: 36px;
                border: 3px solid rgba(59, 130, 246, 0.25);
                border-top-color: #3b82f6;
                border-radius: 50%;
                animation: fvtSpin 0.8s linear infinite;
            }
            @keyframes fvtSpin {
                to { transform: rotate(360deg); }
            }
            .fvt-root:fullscreen .fvt-viewport iframe,
            .fvt-root.fvt-pseudo-fullscreen .fvt-viewport iframe {
                height: 100% !important;
                max-height: none !important;
            }
            .fvt-root:fullscreen .fvt-viewport img,
            .fvt-root.fvt-pseudo-fullscreen .fvt-viewport img,
            .fvt-root:fullscreen .fvt-media,
            .fvt-root.fvt-pseudo-fullscreen .fvt-media {
                max-height: 92vh !important;
            }
        `;
        document.head.appendChild(style);
    }

    const instances = new Set();

    function applyStateToInstance(inst) {
        const { rootEl, btnPdf, btnMono, btnEye, btnFs, fullscreenEl } = inst;
        if (!rootEl || !rootEl.isConnected) return;
        const theme = getSavedTheme();
        const eyeOn = isEyeCareSaved();

        rootEl.classList.remove('fvt-pdf-theme', 'fvt-monochrome-theme', 'fvt-eye-care-active');
        if (theme === 'pdf-theme') rootEl.classList.add('fvt-pdf-theme');
        if (theme === 'monochrome-theme') rootEl.classList.add('fvt-monochrome-theme');
        if (eyeOn) rootEl.classList.add('fvt-eye-care-active');

        if (btnPdf) btnPdf.classList.toggle('active', theme === 'pdf-theme');
        if (btnMono) btnMono.classList.toggle('active', theme === 'monochrome-theme');
        if (btnEye) btnEye.classList.toggle('active', eyeOn);

        const targetFs = fullscreenEl || rootEl;
        const isFs = (document.fullscreenElement === targetFs) || targetFs.classList.contains('fvt-pseudo-fullscreen');
        if (btnFs) {
            btnFs.classList.toggle('active', isFs);
            btnFs.innerHTML = isFs ? ICONS.collapse : ICONS.expand;
        }
    }

    function updateInstanceTitles(inst) {
        if (inst.moreBtn) inst.moreBtn.title = t('moreTitle');
        if (inst.btnPdf) inst.btnPdf.title = t('pdfTheme');
        if (inst.btnMono) inst.btnMono.title = t('monoTheme');
        if (inst.btnEye) inst.btnEye.title = t('eyeCare');
        if (inst.btnFs) inst.btnFs.title = t('fullscreen');
        if (inst.btnInstall) inst.btnInstall.title = t('installApp');
    }

    function syncAllInstances() {
        instances.forEach((inst) => {
            if (!inst.rootEl || !inst.rootEl.isConnected) {
                instances.delete(inst);
                return;
            }
            applyStateToInstance(inst);
            updateInstanceTitles(inst);
        });
    }

    function closeAllMenus(exceptMenu) {
        document.querySelectorAll('.fvt-more-menu.visible').forEach((m) => {
            if (m !== exceptMenu) m.classList.remove('visible');
        });
    }

    function triggerInstallAction() {
        const promptEv = localDeferredPrompt || global.__tpDeferredInstallPrompt;
        if (promptEv && typeof promptEv.prompt === 'function') {
            promptEv.prompt();
            if (promptEv.userChoice && typeof promptEv.userChoice.then === 'function') {
                promptEv.userChoice.then(() => {
                    localDeferredPrompt = null;
                    global.__tpDeferredInstallPrompt = null;
                }).catch(() => {});
            }
            return;
        }
        if (global.TPPwaManager && typeof global.TPPwaManager.openInstallModal === 'function') {
            global.TPPwaManager.openInstallModal(true);
            return;
        }
        const isStandalone = (global.matchMedia && global.matchMedia('(display-mode: standalone)').matches) ||
            (global.navigator && global.navigator.standalone === true);
        const msg = isStandalone ? t('alreadyInstalled') : t('installHint');
        if (typeof global.showAppToast === 'function') {
            global.showAppToast(msg, isStandalone ? 'success' : 'info');
        }
    }

    function toggleFullscreen(inst) {
        const target = inst.fullscreenEl || inst.rootEl;
        if (!target) return;
        if (document.fullscreenElement === target) {
            if (document.exitFullscreen) {
                document.exitFullscreen().catch(() => {
                    target.classList.remove('fvt-pseudo-fullscreen');
                    applyStateToInstance(inst);
                });
            }
            return;
        }
        if (target.classList.contains('fvt-pseudo-fullscreen')) {
            target.classList.remove('fvt-pseudo-fullscreen');
            applyStateToInstance(inst);
            return;
        }
        if (target.requestFullscreen) {
            target.requestFullscreen().then(() => {
                applyStateToInstance(inst);
            }).catch(() => {
                target.classList.add('fvt-pseudo-fullscreen');
                applyStateToInstance(inst);
            });
        } else {
            target.classList.add('fvt-pseudo-fullscreen');
            applyStateToInstance(inst);
        }
    }

    function attachToolbar(opts) {
        if (!opts || !opts.rootEl) return null;
        const rootEl = opts.rootEl;
        if (rootEl.dataset.fvtAttached === '1') {
            syncAllInstances();
            return null;
        }
        injectStyles();

        rootEl.dataset.fvtAttached = '1';
        rootEl.classList.add('fvt-root');

        const headerEl = opts.headerEl || null;
        if (headerEl) headerEl.classList.add('fvt-header-elevated');

        const viewportEl = opts.viewportEl || null;
        if (viewportEl && viewportEl !== rootEl) {
            viewportEl.classList.add('fvt-viewport');
        }

        if (opts.mediaSelector) {
            rootEl.querySelectorAll(opts.mediaSelector).forEach((m) => m.classList.add('fvt-media'));
        }

        // Ensure Eye Protection overlay exists inside rootEl
        if (!rootEl.querySelector(':scope > .fvt-eye-overlay')) {
            const eyeOverlay = document.createElement('div');
            eyeOverlay.className = 'fvt-eye-overlay';
            rootEl.appendChild(eyeOverlay);
        }

        const widget = document.createElement('div');
        widget.className = 'fvt-widget' + (opts.floating ? ' fvt-floating' : '');

        const moreBtn = document.createElement('button');
        moreBtn.type = 'button';
        moreBtn.className = 'fvt-more-btn';
        moreBtn.innerHTML = ICONS.dots;

        const menu = document.createElement('div');
        menu.className = 'fvt-more-menu';

        const btnPdf = document.createElement('button');
        btnPdf.type = 'button';
        btnPdf.className = 'fvt-opt-btn';
        btnPdf.innerHTML = ICONS.pdfTheme;

        const btnMono = document.createElement('button');
        btnMono.type = 'button';
        btnMono.className = 'fvt-opt-btn';
        btnMono.innerHTML = ICONS.monochrome;

        const btnEye = document.createElement('button');
        btnEye.type = 'button';
        btnEye.className = 'fvt-opt-btn';
        btnEye.innerHTML = ICONS.eyeCare;

        const btnFs = document.createElement('button');
        btnFs.type = 'button';
        btnFs.className = 'fvt-opt-btn';
        btnFs.innerHTML = ICONS.expand;

        const btnInstall = document.createElement('button');
        btnInstall.type = 'button';
        btnInstall.className = 'fvt-opt-btn';
        btnInstall.innerHTML = ICONS.installApp;

        menu.appendChild(btnPdf);
        menu.appendChild(btnMono);
        menu.appendChild(btnEye);
        menu.appendChild(btnFs);
        menu.appendChild(btnInstall);

        widget.appendChild(moreBtn);
        widget.appendChild(menu);

        const inst = {
            rootEl,
            fullscreenEl: opts.fullscreenEl || rootEl,
            viewportEl,
            widget,
            moreBtn,
            menu,
            btnPdf,
            btnMono,
            btnEye,
            btnFs,
            btnInstall
        };

        // Insert into target actions bar
        const mountEl = opts.actionsEl || rootEl;
        if (opts.insertBeforeEl && opts.insertBeforeEl.parentElement === mountEl) {
            mountEl.insertBefore(widget, opts.insertBeforeEl);
        } else {
            mountEl.appendChild(widget);
        }

        // Prevent bubbling inside overlay lightboxes
        widget.addEventListener('click', (e) => e.stopPropagation());

        moreBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const willShow = !menu.classList.contains('visible');
            closeAllMenus(menu);
            menu.classList.toggle('visible', willShow);
        });

        btnPdf.addEventListener('click', (e) => {
            e.stopPropagation();
            const current = getSavedTheme();
            setSavedTheme(current === 'pdf-theme' ? '' : 'pdf-theme');
        });

        btnMono.addEventListener('click', (e) => {
            e.stopPropagation();
            const current = getSavedTheme();
            setSavedTheme(current === 'monochrome-theme' ? '' : 'monochrome-theme');
        });

        btnEye.addEventListener('click', (e) => {
            e.stopPropagation();
            setEyeCareSaved(!isEyeCareSaved());
        });

        btnFs.addEventListener('click', (e) => {
            e.stopPropagation();
            menu.classList.remove('visible');
            toggleFullscreen(inst);
        });

        btnInstall.addEventListener('click', (e) => {
            e.stopPropagation();
            menu.classList.remove('visible');
            triggerInstallAction();
        });

        instances.add(inst);
        applyStateToInstance(inst);
        updateInstanceTitles(inst);
        return inst;
    }

    function scanAndAttachAll() {
        // 1. Standard Doc Viewer Modal (grade.html, teacher-dashboard.html, admin-panel.html)
        const docModal = document.getElementById('doc-viewer-modal');
        if (docModal) {
            const box = docModal.querySelector('.doc-content-box') || docModal.firstElementChild;
            const viewport = document.getElementById('doc-viewer-viewport');
            const closeBtn = document.getElementById('close-doc-btn');
            const actionsEl = closeBtn ? closeBtn.parentElement : null;
            const headerEl = actionsEl ? actionsEl.parentElement : null;
            if (box && actionsEl) {
                attachToolbar({
                    rootEl: box,
                    fullscreenEl: box,
                    headerEl,
                    viewportEl: viewport,
                    actionsEl,
                    insertBeforeEl: closeBtn
                });
            }
        }

        // 2. Cloudflare Universal File Preview Modal (cloudflare-lessons.js)
        const cfModal = document.getElementById('cf-universal-preview-modal');
        if (cfModal) {
            const box = cfModal.firstElementChild;
            const viewport = document.getElementById('cf-modal-viewport');
            const closeBtn = document.getElementById('cf-modal-close');
            const actionsEl = closeBtn ? closeBtn.parentElement : null;
            const headerEl = actionsEl ? actionsEl.parentElement : null;
            if (box && actionsEl) {
                attachToolbar({
                    rootEl: box,
                    fullscreenEl: box,
                    headerEl,
                    viewportEl: viewport,
                    actionsEl,
                    insertBeforeEl: closeBtn
                });
            }
        }

        // 3. Teacher Profile Viewer Modal (teacher-profile.html)
        const tpModal = document.getElementById('tp-viewer-modal');
        if (tpModal) {
            const box = tpModal.querySelector('.tp-modal-box') || tpModal.firstElementChild;
            const viewport = document.getElementById('tp-modal-body');
            const closeBtn = document.getElementById('tp-modal-close-btn');
            const actionsEl = tpModal.querySelector('.tp-modal-head-actions') || (closeBtn ? closeBtn.parentElement : null);
            const headerEl = tpModal.querySelector('.tp-modal-head') || (actionsEl ? actionsEl.parentElement : null);
            if (box && actionsEl) {
                attachToolbar({
                    rootEl: box,
                    fullscreenEl: box,
                    headerEl,
                    viewportEl: viewport,
                    actionsEl,
                    insertBeforeEl: closeBtn
                });
            }
        }

        // 4. Community Posts Image Lightbox (posts.html)
        const postsImgModal = document.getElementById('image-viewer-modal');
        if (postsImgModal) {
            attachToolbar({
                rootEl: postsImgModal,
                fullscreenEl: postsImgModal,
                actionsEl: postsImgModal,
                mediaSelector: '#full-image',
                floating: true
            });
        }

        // 5. Chat Image Lightbox (chat-script.js)
        const chatLightbox = document.getElementById('chat-image-lightbox');
        if (chatLightbox) {
            attachToolbar({
                rootEl: chatLightbox,
                fullscreenEl: chatLightbox,
                actionsEl: chatLightbox,
                mediaSelector: 'img',
                floating: true
            });
        }

        // 6. Teacher Dashboard Inline AI Presentation Preview (teacher-dashboard.html)
        const aiFrame = document.getElementById('ai-presentation-iframe');
        const aiFullscreenBtn = document.getElementById('btn-fullscreen-ppt');
        if (aiFrame && aiFrame.parentElement && aiFullscreenBtn && aiFullscreenBtn.parentElement) {
            const frameWrap = aiFrame.parentElement;
            frameWrap.classList.add('fvt-viewport');
            attachToolbar({
                rootEl: frameWrap,
                fullscreenEl: frameWrap,
                viewportEl: frameWrap,
                actionsEl: aiFullscreenBtn.parentElement
            });
        }

        // 7. Admin Panel Inline AI Template Live Preview (admin-panel.html)
        const tplFrame = document.getElementById('template-live-preview-frame');
        if (tplFrame && tplFrame.parentElement && tplFrame.parentElement.parentElement) {
            const frameWrap = tplFrame.parentElement;
            const cardCol = frameWrap.parentElement;
            const headerRow = cardCol.firstElementChild;
            if (headerRow) {
                frameWrap.classList.add('fvt-viewport');
                attachToolbar({
                    rootEl: frameWrap,
                    fullscreenEl: frameWrap,
                    viewportEl: frameWrap,
                    actionsEl: headerRow
                });
            }
        }
    }

    document.addEventListener('click', () => closeAllMenus(null));
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeAllMenus(null);
            document.querySelectorAll('.fvt-pseudo-fullscreen').forEach((el) => {
                el.classList.remove('fvt-pseudo-fullscreen');
            });
            syncAllInstances();
        }
    });
    document.addEventListener('fullscreenchange', syncAllInstances);
    global.addEventListener('languageChanged', syncAllInstances);
    global.addEventListener('storage', (e) => {
        if (!e || e.key === THEME_STORAGE_KEY || e.key === EYE_STORAGE_KEY || e.key === 'userLanguage') {
            syncAllInstances();
        }
    });

    function initObserver() {
        scanAndAttachAll();
        if (!document.body || typeof MutationObserver === 'undefined') return;
        const obs = new MutationObserver((mutations) => {
            let needsScan = false;
            for (let i = 0; i < mutations.length; i++) {
                const added = mutations[i].addedNodes;
                for (let j = 0; j < added.length; j++) {
                    const node = added[j];
                    if (node && node.nodeType === 1) {
                        if (
                            node.id === 'cf-universal-preview-modal' ||
                            node.id === 'chat-image-lightbox' ||
                            node.id === 'doc-viewer-modal' ||
                            node.id === 'tp-viewer-modal' ||
                            node.id === 'image-viewer-modal' ||
                            (node.querySelector && node.querySelector('#cf-universal-preview-modal, #doc-viewer-modal, #tp-viewer-modal, #image-viewer-modal, #chat-image-lightbox'))
                        ) {
                            needsScan = true;
                            break;
                        }
                    }
                }
                if (needsScan) break;
            }
            if (needsScan) scanAndAttachAll();
        });
        obs.observe(document.body, { childList: true, subtree: true });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initObserver);
    } else {
        initObserver();
    }

    let pdfJsLoadPromise = null;
    const PDFJS_VERSION = '3.11.174';
    const PDFJS_SOURCES = [
        {
            lib: `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_VERSION}/pdf.min.js`,
            worker: `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_VERSION}/pdf.worker.min.js`,
            cmap: `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_VERSION}/cmaps/`
        },
        {
            lib: `https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}/build/pdf.min.js`,
            worker: `https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}/build/pdf.worker.min.js`,
            cmap: `https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}/cmaps/`
        }
    ];

    function loadScriptWithTimeout(src, timeoutMs = 12000) {
        return new Promise((resolve, reject) => {
            const existing = document.querySelector(`script[src="${src}"]`);
            if (existing && global.pdfjsLib) {
                resolve(global.pdfjsLib);
                return;
            }
            const s = document.createElement('script');
            s.src = src;
            s.async = true;
            let done = false;
            const timer = setTimeout(() => {
                if (done) return;
                done = true;
                s.remove();
                reject(new Error('Timeout loading PDF engine'));
            }, timeoutMs);
            s.onload = () => {
                if (done) return;
                done = true;
                clearTimeout(timer);
                if (global.pdfjsLib) resolve(global.pdfjsLib);
                else reject(new Error('pdfjsLib unavailable'));
            };
            s.onerror = () => {
                if (done) return;
                done = true;
                clearTimeout(timer);
                s.remove();
                reject(new Error('Failed loading PDF engine'));
            };
            document.head.appendChild(s);
        });
    }

    async function ensurePdfJs() {
        if (global.pdfjsLib) {
            return { lib: global.pdfjsLib, cmap: PDFJS_SOURCES[0].cmap };
        }
        if (pdfJsLoadPromise) return pdfJsLoadPromise;
        pdfJsLoadPromise = (async () => {
            for (let i = 0; i < PDFJS_SOURCES.length; i++) {
                const srcObj = PDFJS_SOURCES[i];
                try {
                    const lib = await loadScriptWithTimeout(srcObj.lib);
                    if (lib && lib.GlobalWorkerOptions) {
                        lib.GlobalWorkerOptions.workerSrc = srcObj.worker;
                    }
                    return { lib, cmap: srcObj.cmap };
                } catch (err) {}
            }
            pdfJsLoadPromise = null;
            throw new Error('Could not load PDF.js engine');
        })();
        return pdfJsLoadPromise;
    }

    function decodeDataUrlToBytes(dataUrl) {
        const s = String(dataUrl || '');
        const commaIdx = s.indexOf(',');
        if (commaIdx === -1) return null;
        const header = s.slice(0, commaIdx).toLowerCase();
        const body = s.slice(commaIdx + 1);
        if (header.includes(';base64')) {
            const bin = atob(body.replace(/\s+/g, ''));
            const bytes = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
            return bytes;
        }
        const decoded = decodeURIComponent(body);
        return new TextEncoder().encode(decoded);
    }

    async function resolvePdfBytes(rawUrl, options) {
        const fileData = options && options.fileData ? String(options.fileData) : '';
        if (fileData && fileData.startsWith('data:')) {
            const b = decodeDataUrlToBytes(fileData);
            if (b && b.byteLength > 0) return b;
        }
        const url = String(rawUrl || '').trim();
        if (!url || url === '#') return null;
        if (url.startsWith('data:')) {
            const b = decodeDataUrlToBytes(url);
            if (b && b.byteLength > 0) return b;
        }

        // 1. Offline / PWA cache match
        if (options && typeof options.matchOfflineCache === 'function') {
            try {
                const cached = await options.matchOfflineCache(url);
                if (cached) {
                    const buf = await cached.arrayBuffer();
                    if (buf && buf.byteLength > 0) return new Uint8Array(buf);
                }
            } catch (e) {}
        }
        if (typeof caches !== 'undefined') {
            try {
                const cResp = await caches.match(url);
                if (cResp) {
                    const buf = await cResp.arrayBuffer();
                    if (buf && buf.byteLength > 0) return new Uint8Array(buf);
                }
            } catch (e) {}
        }

        const isOffline = Boolean(options && options.offline) || (typeof navigator !== 'undefined' && navigator.onLine === false);
        if (isOffline && !url.startsWith('blob:')) {
            return null;
        }

        // 2. Direct fetch (works for same-origin, blob:, and CORS-enabled R2/Cloudflare files)
        try {
            const resp = await fetch(url, { mode: url.startsWith('blob:') || url.startsWith('/') ? 'same-origin' : 'cors' });
            if (resp && resp.ok) {
                const buf = await resp.arrayBuffer();
                if (buf && buf.byteLength > 0) return new Uint8Array(buf);
            }
        } catch (e) {}

        // 3. Server proxy fallback for external cross-origin PDFs without CORS headers
        if (/^https?:\/\//i.test(url)) {
            try {
                const proxyResp = await fetch(`/api/proxy-pdf?url=${encodeURIComponent(url)}`);
                if (proxyResp && proxyResp.ok) {
                    const buf = await proxyResp.arrayBuffer();
                    if (buf && buf.byteLength > 0) return new Uint8Array(buf);
                }
            } catch (e) {}
        }

        return null;
    }

    function escapeAttr(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    async function renderPdfViewer(viewportEl, options) {
        if (!viewportEl) return;
        injectStyles();

        const opts = options || {};
        const rawUrl = String(opts.url || opts.fileUrl || '').trim();
        const fileData = String(opts.fileData || '').trim();
        const canDownload = Boolean(opts.canDownload);
        const isOffline = Boolean(opts.offline) || (typeof navigator !== 'undefined' && navigator.onLine === false);
        const effectiveUrl = fileData || rawUrl;

        const token = (viewportEl._fvtPdfToken || 0) + 1;
        viewportEl._fvtPdfToken = token;
        const isCancelled = () => viewportEl._fvtPdfToken !== token || !viewportEl.isConnected;

        // Google Drive PDF links work best in their native /preview embed
        const driveMatch = rawUrl.match(/drive\.google\.com\/file\/d\/([^/]+)/i);
        if (driveMatch && driveMatch[1]) {
            const driveEmbed = `https://drive.google.com/file/d/${driveMatch[1]}/preview`;
            viewportEl.innerHTML = `<iframe src="${escapeAttr(driveEmbed)}" style="width:100%; height:100%; min-height:540px; border:none; background:#ffffff;" allowfullscreen></iframe>`;
            return;
        }

        viewportEl.innerHTML = `
            <div class="fvt-pdf-shell">
                <div class="fvt-pdf-bar">
                    <div class="fvt-pdf-controls">
                        <span id="fvt-pdf-page-ind" style="font-weight:700; color:#e2e8f0;">${escapeAttr(t('pdfPageOf'))} 1 / -</span>
                    </div>
                    <div class="fvt-pdf-controls">
                        <button type="button" class="fvt-pdf-btn" data-pdf-act="zoom-out" title="${escapeAttr(t('pdfZoomOut'))}">−</button>
                        <span data-pdf-role="zoom-pct" style="min-width:44px; text-align:center; font-weight:700;">100%</span>
                        <button type="button" class="fvt-pdf-btn" data-pdf-act="zoom-in" title="${escapeAttr(t('pdfZoomIn'))}">+</button>
                        <button type="button" class="fvt-pdf-btn" data-pdf-act="fit" title="${escapeAttr(t('pdfFitWidth'))}">⤢</button>
                        ${(canDownload && rawUrl && rawUrl !== '#' && !rawUrl.startsWith('data:')) ? `
                            <a class="fvt-pdf-btn" href="${escapeAttr(rawUrl)}" target="_blank" rel="noopener noreferrer" style="background:#2563eb; border-color:#2563eb;">
                                ${escapeAttr(t('pdfOpenExternal'))}
                            </a>
                        ` : ''}
                    </div>
                </div>
                <div class="fvt-pdf-scroll" data-pdf-role="scroll">
                    <div class="fvt-pdf-status">
                        <div class="fvt-pdf-spinner"></div>
                        <div style="font-size:0.9rem; font-weight:600;">${escapeAttr(t('pdfLoading'))}</div>
                    </div>
                </div>
            </div>
        `;

        const scrollEl = viewportEl.querySelector('[data-pdf-role="scroll"]');
        const pageIndEl = viewportEl.querySelector('#fvt-pdf-page-ind');
        const zoomPctEl = viewportEl.querySelector('[data-pdf-role="zoom-pct"]');
        const isStillActive = () => !isCancelled() && Boolean(scrollEl && scrollEl.isConnected);

        try {
            const [pdfBytes, engine] = await Promise.all([
                resolvePdfBytes(rawUrl, opts),
                ensurePdfJs()
            ]);
            if (!isStillActive()) return;

            if (!pdfBytes || pdfBytes.byteLength === 0) {
                throw new Error(isOffline ? 'OFFLINE_UNAVAILABLE' : 'PDF_BYTES_EMPTY');
            }

            let pdfDoc = null;
            try {
                const task = engine.lib.getDocument({
                    data: pdfBytes.slice(0),
                    cMapUrl: engine.cmap,
                    cMapPacked: true
                });
                pdfDoc = await task.promise;
            } catch (workerErr) {
                // Retry with disableWorker in case worker CDN was blocked
                const fallbackTask = engine.lib.getDocument({
                    data: pdfBytes.slice(0),
                    cMapUrl: engine.cmap,
                    cMapPacked: true,
                    disableWorker: true
                });
                pdfDoc = await fallbackTask.promise;
            }

            if (!isStillActive()) {
                try { pdfDoc.destroy(); } catch (e) {}
                return;
            }

            const totalPages = pdfDoc.numPages || 1;
            let zoomFactor = 1.0;
            const pageWraps = [];
            const renderedScale = new Map();
            let renderEpoch = 0;

            if (pageIndEl) pageIndEl.textContent = `${t('pdfPageOf')} 1 / ${totalPages}`;
            scrollEl.innerHTML = '';

            for (let p = 1; p <= totalPages; p++) {
                const wrap = document.createElement('div');
                wrap.className = 'fvt-pdf-page-wrap';
                wrap.dataset.page = String(p);
                wrap.innerHTML = `<span class="fvt-pdf-page-num">${p} / ${totalPages}</span>`;
                scrollEl.appendChild(wrap);
                pageWraps.push(wrap);
            }

            async function renderPageCanvas(pageNum, epoch) {
                if (!isStillActive() || epoch !== renderEpoch) return;
                const wrap = pageWraps[pageNum - 1];
                if (!wrap) return;
                const key = `${epoch}:${pageNum}`;
                if (renderedScale.get(pageNum) === key) return;
                renderedScale.set(pageNum, key);

                try {
                    const page = await pdfDoc.getPage(pageNum);
                    if (!isStillActive() || epoch !== renderEpoch) return;

                    const baseViewport = page.getViewport({ scale: 1 });
                    const rawWidth = scrollEl.clientWidth || viewportEl.clientWidth || Math.min((global.innerWidth || 400) - 36, 780);
                    const availWidth = Math.max(240, rawWidth - 20);
                    const fitScale = availWidth / baseViewport.width;
                    const cssScale = Math.max(0.35, fitScale * zoomFactor);
                    const dpr = Math.min(window.devicePixelRatio || 1, 2);

                    const renderViewport = page.getViewport({ scale: cssScale * dpr });
                    const cssWidth = Math.round(baseViewport.width * cssScale);
                    const cssHeight = Math.round(baseViewport.height * cssScale);

                    wrap.style.width = `${cssWidth}px`;
                    wrap.style.minHeight = `${cssHeight}px`;

                    let canvas = wrap.querySelector('canvas');
                    if (!canvas) {
                        canvas = document.createElement('canvas');
                        wrap.insertBefore(canvas, wrap.firstChild);
                    }
                    canvas.width = Math.max(1, Math.floor(renderViewport.width));
                    canvas.height = Math.max(1, Math.floor(renderViewport.height));
                    canvas.style.width = `${cssWidth}px`;
                    canvas.style.height = `${cssHeight}px`;

                    const ctx = canvas.getContext('2d', { alpha: false });
                    if (!ctx) return;
                    await page.render({ canvasContext: ctx, viewport: renderViewport }).promise;
                } catch (e) {}
            }

            // Render visible pages lazily + pre-render first 3 pages immediately
            let observer = null;
            function setupLazyObserver() {
                if (observer) {
                    try { observer.disconnect(); } catch (e) {}
                }
                const currentEpoch = renderEpoch;
                if (typeof IntersectionObserver !== 'undefined') {
                    observer = new IntersectionObserver((entries) => {
                        entries.forEach((entry) => {
                            if (entry.isIntersecting) {
                                const pNum = Number(entry.target.dataset.page || 1);
                                renderPageCanvas(pNum, currentEpoch);
                                if (pNum + 1 <= totalPages) renderPageCanvas(pNum + 1, currentEpoch);
                            }
                        });
                    }, { root: scrollEl, rootMargin: '400px 0px' });
                    pageWraps.forEach((w) => observer.observe(w));
                } else {
                    for (let p = 1; p <= totalPages; p++) renderPageCanvas(p, currentEpoch);
                }
                for (let p = 1; p <= Math.min(3, totalPages); p++) {
                    renderPageCanvas(p, currentEpoch);
                }
            }

            setupLazyObserver();

            // Track active page while scrolling
            scrollEl.addEventListener('scroll', () => {
                if (!pageIndEl) return;
                const scrollTop = scrollEl.scrollTop + 40;
                let activePage = 1;
                for (let i = 0; i < pageWraps.length; i++) {
                    if (pageWraps[i].offsetTop <= scrollTop) {
                        activePage = i + 1;
                    } else {
                        break;
                    }
                }
                pageIndEl.textContent = `${t('pdfPageOf')} ${activePage} / ${totalPages}`;
            }, { passive: true });

            function updateZoom(nextZoom) {
                zoomFactor = Math.max(0.6, Math.min(2.6, nextZoom));
                if (zoomPctEl) zoomPctEl.textContent = `${Math.round(zoomFactor * 100)}%`;
                renderEpoch += 1;
                renderedScale.clear();
                setupLazyObserver();
            }

            const btnIn = viewportEl.querySelector('[data-pdf-act="zoom-in"]');
            const btnOut = viewportEl.querySelector('[data-pdf-act="zoom-out"]');
            const btnFit = viewportEl.querySelector('[data-pdf-act="fit"]');
            if (btnIn) btnIn.addEventListener('click', () => updateZoom(zoomFactor + 0.2));
            if (btnOut) btnOut.addEventListener('click', () => updateZoom(zoomFactor - 0.2));
            if (btnFit) btnFit.addEventListener('click', () => updateZoom(1.0));
        } catch (err) {
            if (isCancelled()) return;
            if (isOffline && typeof opts.onMissingOffline === 'function') {
                opts.onMissingOffline();
                return;
            }
            if (!isOffline && effectiveUrl && /^https?:\/\//i.test(effectiveUrl)) {
                const gviewUrl = `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(effectiveUrl)}`;
                scrollEl.style.padding = '0';
                scrollEl.innerHTML = `
                    <iframe src="${escapeAttr(gviewUrl)}" style="width:100%; flex:1; min-height:480px; border:none; background:#ffffff;" allowfullscreen></iframe>
                    ${canDownload ? `
                        <div style="width:100%; padding:8px 12px; background:#0b1220; display:flex; align-items:center; justify-content:center; gap:10px; flex-wrap:wrap; font-size:0.8rem;">
                            <span style="color:#cbd5e1;">${escapeAttr(t('pdfFallbackHint'))}</span>
                            <a class="fvt-pdf-btn" href="${escapeAttr(effectiveUrl)}" target="_blank" rel="noopener noreferrer" style="background:#2563eb; border-color:#2563eb;">
                                ${escapeAttr(t('pdfOpenExternal'))}
                            </a>
                        </div>
                    ` : ''}
                `;
            } else {
                scrollEl.innerHTML = `
                    <div class="fvt-pdf-status">
                        <div style="font-size:1rem; font-weight:700; color:#f87171;">${escapeAttr(t('pdfFallbackHint'))}</div>
                        ${(canDownload && effectiveUrl && effectiveUrl !== '#') ? `
                            <a class="fvt-pdf-btn" href="${escapeAttr(effectiveUrl)}" target="_blank" rel="noopener noreferrer" style="background:#2563eb; border-color:#2563eb; padding:9px 16px;">
                                ${escapeAttr(t('pdfOpenExternal'))}
                            </a>
                        ` : ''}
                    </div>
                `;
            }
        }
    }

    global.FileViewerTools = {
        attachToolbar,
        scanAndAttachAll,
        syncAllInstances,
        getSavedTheme,
        isEyeCareSaved,
        renderPdfViewer
    };
})(typeof window !== 'undefined' ? window : globalThis);
