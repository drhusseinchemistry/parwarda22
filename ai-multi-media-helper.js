/**
 * Shared Multi-File Upload & Multi-Shot Camera Capture Helper
 * Used in: Subject Ask AI Chat, Teacher Flashcards/Quizzes Creation, Admin Study Studio
 */
(function (global) {
    'use strict';

    const UI_TEXT = {
        ku_ba: {
            camTitle: 'کامێرا (گرتنا چەند وێنەیان پێکڤە)',
            camHint: 'دشێی چەند وێنەیەکێ ل دووڤ یەک بگری، پاش هەمیا پێکڤە ئەپلۆد بکەی.',
            captureBtn: 'گرتنا وێنەکی',
            switchCamBtn: 'گوهۆڕینا کامێرێ',
            attachPhotosBtn: 'زێدەکرنا وێنەیان',
            nativeCamBtn: 'کامێرا مۆبایلێ / گەلەری',
            camUnsupported: 'کامێرا ڕاستەوخۆ د ڤێ پەنجەرێ دا بەردەست نینە یان ڕێپێدان نەهاتیە دان. تۆ دشێی ب ئێک کلیک کامێرا مۆبایلێ یان وێنەیان بگری:',
            clearAll: 'پاقژکرنا هەمییان',
            filesCount: 'فایل / وێنە ئامادەنە',
            noPhotosYet: 'هێشتا چ وێنە نەهاتینە گرتن — کلیک لسەر "گرتنا وێنەکی" بکە.',
            fileTooBig: 'قەبارێ هندەک فایلان مەزنە (زۆرترین ١٨ MB بۆ هەر فایلەکێ).',
            extracting: 'خوێندنا فایلان...'
        },
        ku_so: {
            camTitle: 'کامێرا (گرتنی چەند وێنەیەک پێکەوە)',
            camHint: 'دەتوانیت چەند وێنەیەک بە دوای یەکدا بگریت، پاشان هەموویان پێکەوە باربکەیت.',
            captureBtn: 'گرتنی وێنە',
            switchCamBtn: 'گۆڕینی کامێرا',
            attachPhotosBtn: 'زیادکردنی وێنەکان',
            nativeCamBtn: 'کامێرای مۆبایل / گەلەری',
            camUnsupported: 'کامێرای ڕاستەوخۆ لەم پەنجەرەیەدا بەردەست نییە یان ڕێگەپێدان نەدراوە. دەتوانیت کامێرای مۆبایل یان گەلەری بەکاربهێنیت:',
            clearAll: 'پاککردنەوەی هەمووان',
            filesCount: 'فایل / وێنە ئامادەن',
            noPhotosYet: 'هێشتا هیچ وێنەیەک نەگیراوە — کلیک لەسەر "گرتنی وێنە" بکە.',
            fileTooBig: 'قەبارەی هەندێک فایل زۆر گەورەیە (زۆرترین ١٨ MB).',
            extracting: 'خوێندنەوەی فایلەکان...'
        },
        ar: {
            camTitle: 'الكاميرا (التقاط عدة صور معاً)',
            camHint: 'يمكنك التقاط عدة صور متتالية ثم إرسالها جميعاً معاً.',
            captureBtn: 'التقاط صورة',
            switchCamBtn: 'تبديل الكاميرا',
            attachPhotosBtn: 'إرفاق الصور',
            nativeCamBtn: 'كاميرا الجهاز / المعرض',
            camUnsupported: 'الكاميرا المباشرة غير متاحة أو لم يتم منح الإذن. يمكنك فتح كاميرا الجهاز أو اختيار الصور من هنا:',
            clearAll: 'مسح الكل',
            filesCount: 'ملفات / صور جاهزة',
            noPhotosYet: 'لم يتم التقاط أي صورة بعد — اضغط على "التقاط صورة".',
            fileTooBig: 'بعض الملفات كبيرة جداً (الحد الأقصى 18 MB لكل ملف).',
            extracting: 'جاري قراءة الملفات...'
        },
        en: {
            camTitle: 'Camera (Capture Multiple Photos)',
            camHint: 'Snap as many photos as you need in a row, then attach them all at once.',
            captureBtn: 'Take Photo',
            switchCamBtn: 'Flip Camera',
            attachPhotosBtn: 'Attach Photos',
            nativeCamBtn: 'Device Camera / Gallery',
            camUnsupported: 'Live camera preview is unavailable or permission was blocked. You can capture or pick photos directly below:',
            clearAll: 'Clear All',
            filesCount: 'files / photos ready',
            noPhotosYet: 'No photos captured yet — press "Take Photo".',
            fileTooBig: 'Some files exceed the 18 MB per-file limit.',
            extracting: 'Reading files...'
        },
        syr: {
            camTitle: 'ܟܐܡܝܪܐ (ܫܩܠܬܐ ܕܣܓܝܐܐ ܨܘܪ̈ܬܐ)',
            camHint: 'ܡܨܝܬ ܕܬܫܩܘܠ ܣܓܝܐܐ ܨܘܪ̈ܬܐ ܒܬܪ ܚܕܕܐ ܘܬܫܕܪ ܐܢܝܢ ܐܟܚܕܐ.',
            captureBtn: 'ܫܩܘܠ ܨܘܪܬܐ',
            switchCamBtn: 'ܫܚܠܦ ܟܐܡܝܪܐ',
            attachPhotosBtn: 'ܐܘܣܦ ܨܘܪ̈ܬܐ',
            nativeCamBtn: 'ܟܐܡܝܪܐ ܕܡܐܢܐ / ܨܘܪ̈ܬܐ',
            camUnsupported: 'ܟܐܡܝܪܐ ܚܝܬܐ ܠܐ ܡܫܟܚܐ ܗܪܟܐ. ܡܨܝܬ ܠܡܫܩܠ ܨܘܪ̈ܬܐ ܡܢ ܬܚܬ:',
            clearAll: 'ܕܟܝ ܟܠ',
            filesCount: 'ܦܝܠ̈ܐ / ܨܘܪ̈ܬܐ ܡܛܝܒ̈ܐ',
            noPhotosYet: 'ܥܕܟܝܠ ܠܝܬ ܨܘܪ̈ܬܐ — ܢܩܘܫ ܥܠ "ܫܩܘܠ ܨܘܪܬܐ".',
            fileTooBig: 'ܡܬܚܐ ܕܦܝܠܐ ܪܒܐ ܝܠܗ (18 MB).',
            extracting: 'ܩܪܝܬܐ ܕܦܝܠ̈ܐ...'
        }
    };

    function getUi(lang, key) {
        const norm = (global.normalizeLangCode ? global.normalizeLangCode(lang, 'ku_ba') : lang) || 'ku_ba';
        const d = UI_TEXT[norm] || UI_TEXT.ku_ba;
        return d[key] !== undefined ? d[key] : (UI_TEXT.ku_ba[key] || key);
    }

    function esc(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function formatSize(bytes) {
        const b = Number(bytes || 0);
        if (b < 1024) return `${b} B`;
        if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
        return `${(b / (1024 * 1024)).toFixed(2)} MB`;
    }

    function readFileAsDataUrl(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ''));
            reader.onerror = () => reject(new Error('Failed to read file'));
            reader.readAsDataURL(file);
        });
    }

    async function compressImageDataUrl(dataUrl, maxDim = 1600, quality = 0.84) {
        return new Promise((resolve) => {
            const img = new Image();
            img.onload = () => {
                let w = img.naturalWidth || img.width || 1280;
                let h = img.naturalHeight || img.height || 960;
                if (w > maxDim || h > maxDim) {
                    const ratio = Math.min(maxDim / w, maxDim / h);
                    w = Math.round(w * ratio);
                    h = Math.round(h * ratio);
                }
                const canvas = document.createElement('canvas');
                canvas.width = w;
                canvas.height = h;
                const ctx = canvas.getContext('2d');
                if (!ctx) return resolve(dataUrl);
                ctx.drawImage(img, 0, 0, w, h);
                try {
                    const out = canvas.toDataURL('image/jpeg', quality);
                    resolve(out || dataUrl);
                } catch (e) {
                    resolve(dataUrl);
                }
            };
            img.onerror = () => resolve(dataUrl);
            img.src = dataUrl;
        });
    }

    async function processSingleFile(file, headers) {
        if (!file) return null;
        if (file.size > 18 * 1024 * 1024) {
            throw new Error(UI_TEXT.ku_ba.fileTooBig);
        }
        const nameLower = String(file.name || '').toLowerCase();
        const mime = String(file.type || '').toLowerCase();
        const isImage = mime.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|heic|heif|svg)$/.test(nameLower);
        const isInlineMedia = isImage || mime === 'application/pdf' || nameLower.endsWith('.pdf') || mime.startsWith('audio/') || mime.startsWith('video/');
        const isPlainText = mime.startsWith('text/') || /\.(txt|md|csv|json|html?|xml|js|ts|jsx|tsx|py|java|c|cpp|css|sql|ya?ml)$/.test(nameLower);
        const id = `att_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

        if (isImage) {
            const rawDataUrl = await readFileAsDataUrl(file);
            const dataUrl = (rawDataUrl.length > 220 * 1024 && !mime.includes('svg'))
                ? await compressImageDataUrl(rawDataUrl, 1080, 0.78)
                : rawDataUrl;
            const outMime = dataUrl.match(/^data:([^;]+);base64,/)?.[1] || mime || 'image/jpeg';
            return {
                id,
                name: file.name || `photo-${Date.now()}.jpg`,
                mimeType: outMime,
                inlineMime: outMime,
                size: file.size,
                kind: 'image',
                previewUrl: dataUrl,
                base64Data: dataUrl.split(',')[1] || '',
                extractedText: ''
            };
        }

        if (isInlineMedia) {
            const dataUrl = await readFileAsDataUrl(file);
            const resolvedMime = mime || (nameLower.endsWith('.pdf') ? 'application/pdf' : 'application/octet-stream');
            return {
                id,
                name: file.name,
                mimeType: resolvedMime,
                inlineMime: resolvedMime,
                size: file.size,
                kind: nameLower.endsWith('.pdf') ? 'pdf' : 'media',
                previewUrl: '',
                base64Data: dataUrl.split(',')[1] || '',
                extractedText: ''
            };
        }

        if (isPlainText) {
            const text = await file.text();
            return {
                id,
                name: file.name,
                mimeType: mime || 'text/plain',
                inlineMime: '',
                size: file.size,
                kind: 'text',
                previewUrl: '',
                base64Data: '',
                extractedText: text
            };
        }

        const dataUrl = await readFileAsDataUrl(file);
        const base64Data = dataUrl.split(',')[1] || '';
        const extAbort = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const extTimer = extAbort ? setTimeout(() => extAbort.abort(), 18000) : null;
        let extData = {};
        try {
            const extResp = await fetch('/api/gemini/extract-file-text', {
                method: 'POST',
                headers: headers || { 'Content-Type': 'application/json' },
                body: JSON.stringify({ fileName: file.name, mimeType: mime, base64Data }),
                signal: extAbort ? extAbort.signal : undefined
            });
            extData = await extResp.json().catch(() => ({}));
        } catch (e) {
            extData = {};
        } finally {
            if (extTimer) clearTimeout(extTimer);
        }
        return {
            id,
            name: file.name,
            mimeType: mime || 'application/octet-stream',
            inlineMime: '',
            size: file.size,
            kind: 'office',
            previewUrl: '',
            base64Data: '',
            extractedText: (extData && extData.text) ? extData.text : `[Uploaded binary file: ${file.name}]`
        };
    }

    async function processSelectedFiles(fileList, opts = {}) {
        const files = Array.from(fileList || []);
        const results = [];
        const errors = [];
        for (const f of files) {
            try {
                if (f.size > 18 * 1024 * 1024) {
                    errors.push(`${f.name}: ${getUi(opts.lang, 'fileTooBig')}`);
                    continue;
                }
                const processed = await processSingleFile(f, opts.headers);
                if (processed) results.push(processed);
            } catch (err) {
                errors.push(`${f.name}: ${err?.message || 'Error'}`);
            }
        }
        return { items: results, errors };
    }

    function renderAttachmentTray(containerEl, items, opts = {}) {
        if (!containerEl) return;
        const list = Array.isArray(items) ? items : [];
        if (list.length === 0) {
            containerEl.style.display = 'none';
            containerEl.classList && containerEl.classList.remove('visible');
            containerEl.innerHTML = '';
            return;
        }
        const lang = opts.lang || 'ku_ba';
        const chipsHtml = list.map((att, idx) => {
            const thumb = att.previewUrl
                ? `<img src="${esc(att.previewUrl)}" alt="" style="width:42px; height:42px; border-radius:8px; object-fit:cover; border:1px solid rgba(148,163,184,0.3); flex-shrink:0;" />`
                : `<span style="width:36px; height:36px; border-radius:8px; background:rgba(37,99,235,0.14); color:#60a5fa; display:inline-flex; align-items:center; justify-content:center; flex-shrink:0;"><i class="fas ${att.kind === 'pdf' ? 'fa-file-pdf' : (att.kind === 'office' ? 'fa-file-word' : 'fa-file-alt')}"></i></span>`;

            return `
                <div style="display:inline-flex; align-items:center; gap:8px; padding:5px 8px; border-radius:10px; background:var(--surface-color, #1e293b); border:1px solid var(--border-color, rgba(148,163,184,0.28)); max-width:240px;">
                    ${thumb}
                    <div style="min-width:0; text-align:start;">
                        <div style="font-size:0.77rem; font-weight:800; color:var(--primary-text, #f8fafc); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:135px;" title="${esc(att.name)}">${esc(att.name)}</div>
                        <div style="font-size:0.7rem; color:var(--secondary-text, #94a3b8);">${esc(formatSize(att.size))}</div>
                    </div>
                    <button type="button" data-att-remove="${idx}" style="width:24px; height:24px; border-radius:6px; border:1px solid rgba(239,68,68,0.35); background:rgba(239,68,68,0.12); color:#ef4444; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; font-size:0.75rem; flex-shrink:0;">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            `;
        }).join('');

        const quickActions = Array.isArray(opts.quickActions) ? opts.quickActions.filter(Boolean) : [];
        const quickActionsHtml = quickActions.length > 0
            ? `
                <div style="display:grid; grid-template-columns:repeat(${quickActions.length === 1 ? 1 : 2}, minmax(0, 1fr)); gap:8px; width:100%; margin-top:2px;">
                    ${quickActions.map((act, aIdx) => {
                        const isPrimary = act.variant === 'primary';
                        const bg = isPrimary
                            ? 'linear-gradient(135deg, #2563eb, #1d4ed8)'
                            : 'linear-gradient(135deg, #0ea5e9, #0284c7)';
                        return `
                            <button type="button" data-att-quick-act="${aIdx}" style="width:100%; min-height:44px; padding:8px 10px; border-radius:11px; border:1px solid rgba(255,255,255,0.22); background:${bg}; color:#ffffff; font-family:inherit; font-size:0.82rem; font-weight:800; line-height:1.3; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; gap:7px; text-align:center; box-shadow:0 4px 12px rgba(2,132,199,0.22);">
                                ${act.icon ? `<i class="fas ${esc(act.icon)}"></i>` : ''}
                                <span>${esc(act.label || '')}</span>
                            </button>
                        `;
                    }).join('')}
                </div>
            `
            : '';

        containerEl.style.display = 'flex';
        containerEl.classList && containerEl.classList.add('visible');
        containerEl.style.flexDirection = 'column';
        containerEl.style.alignItems = 'stretch';
        containerEl.style.gap = '8px';
        containerEl.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
                <span style="font-size:0.78rem; font-weight:800; color:#38bdf8; display:inline-flex; align-items:center; gap:6px;">
                    <i class="fas fa-paperclip"></i> ${list.length} ${esc(getUi(lang, 'filesCount'))}
                </span>
                <button type="button" data-att-clear="1" style="padding:3px 9px; border-radius:7px; border:1px solid rgba(239,68,68,0.35); background:rgba(239,68,68,0.1); color:#ef4444; font-family:inherit; font-size:0.74rem; font-weight:700; cursor:pointer;">
                    <i class="fas fa-trash-alt"></i> ${esc(getUi(lang, 'clearAll'))}
                </button>
            </div>
            <div style="display:flex; flex-wrap:wrap; gap:7px; align-items:center;">
                ${chipsHtml}
            </div>
            ${quickActionsHtml}
        `;

        containerEl.querySelectorAll('[data-att-remove]').forEach(btn => {
            btn.addEventListener('click', () => {
                const idx = Number(btn.getAttribute('data-att-remove'));
                if (typeof opts.onRemove === 'function') opts.onRemove(idx);
            });
        });
        const clearBtn = containerEl.querySelector('[data-att-clear]');
        if (clearBtn && typeof opts.onClearAll === 'function') {
            clearBtn.addEventListener('click', opts.onClearAll);
        }
        containerEl.querySelectorAll('[data-att-quick-act]').forEach(btn => {
            btn.addEventListener('click', () => {
                const aIdx = Number(btn.getAttribute('data-att-quick-act'));
                const act = quickActions[aIdx];
                if (act && typeof act.onClick === 'function') {
                    act.onClick();
                }
            });
        });
    }

    function openMultiCameraModal(opts = {}) {
        const lang = opts.lang || 'ku_ba';
        const onDone = typeof opts.onDone === 'function' ? opts.onDone : () => {};

        let modal = document.getElementById('ai-multi-camera-modal');
        if (modal) modal.remove();

        modal = document.createElement('div');
        modal.id = 'ai-multi-camera-modal';
        modal.style.cssText = 'position:fixed; inset:0; z-index:9999999; background:rgba(2,6,23,0.92); backdrop-filter:blur(6px); display:flex; align-items:center; justify-content:center; padding:12px;';
        modal.innerHTML = `
            <div style="width:100%; max-width:640px; max-height:94vh; overflow-y:auto; background:#0f172a; color:#f8fafc; border:1px solid rgba(56,189,248,0.35); border-radius:18px; padding:16px; display:flex; flex-direction:column; gap:12px; box-shadow:0 24px 60px rgba(0,0,0,0.65);">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                    <div>
                        <h3 style="margin:0; font-size:1.05rem; color:#38bdf8; display:flex; align-items:center; gap:8px;">
                            <i class="fas fa-camera"></i> <span>${esc(getUi(lang, 'camTitle'))}</span>
                        </h3>
                        <p style="margin:3px 0 0; font-size:0.78rem; color:#94a3b8;">${esc(getUi(lang, 'camHint'))}</p>
                    </div>
                    <button type="button" id="ai-cam-close-btn" style="width:34px; height:34px; border-radius:50%; border:1px solid rgba(255,255,255,0.2); background:rgba(239,68,68,0.16); color:#f87171; cursor:pointer; font-size:1rem;">
                        <i class="fas fa-times"></i>
                    </button>
                </div>

                <div id="ai-cam-stage" style="position:relative; width:100%; background:#020617; border-radius:14px; overflow:hidden; border:1px solid rgba(148,163,184,0.25); min-height:240px; display:flex; align-items:center; justify-content:center;">
                    <video id="ai-cam-video" autoplay playsinline muted style="width:100%; max-height:46vh; object-fit:contain; display:block;"></video>
                    <div id="ai-cam-flash" style="position:absolute; inset:0; background:#ffffff; opacity:0; pointer-events:none; transition:opacity 0.14s;"></div>
                    <div id="ai-cam-fallback" style="display:none; padding:22px; text-align:center; max-width:440px;">
                        <i class="fas fa-camera-retro" style="font-size:2.2rem; color:#38bdf8; margin-bottom:10px;"></i>
                        <p style="margin:0 0 14px; font-size:0.86rem; color:#cbd5e1; line-height:1.6;">${esc(getUi(lang, 'camUnsupported'))}</p>
                        <button type="button" id="ai-cam-native-btn" style="padding:10px 18px; border-radius:10px; border:none; background:#2563eb; color:#fff; font-family:inherit; font-weight:800; cursor:pointer; display:inline-flex; align-items:center; gap:8px;">
                            <i class="fas fa-camera"></i> ${esc(getUi(lang, 'nativeCamBtn'))}
                        </button>
                    </div>
                </div>

                <input type="file" id="ai-cam-native-input" accept="image/*" capture="environment" multiple style="display:none;" />

                <div style="display:flex; gap:8px; flex-wrap:wrap; justify-content:center; align-items:center;">
                    <button type="button" id="ai-cam-flip-btn" style="padding:10px 14px; border-radius:11px; border:1px solid rgba(148,163,184,0.35); background:#1e293b; color:#e2e8f0; font-family:inherit; font-size:0.85rem; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:6px;">
                        <i class="fas fa-sync-alt"></i> ${esc(getUi(lang, 'switchCamBtn'))}
                    </button>
                    <button type="button" id="ai-cam-shutter-btn" style="padding:11px 22px; border-radius:999px; border:2px solid #bae6fd; background:linear-gradient(135deg,#0284c7,#2563eb); color:#ffffff; font-family:inherit; font-size:0.95rem; font-weight:900; cursor:pointer; display:inline-flex; align-items:center; gap:8px; box-shadow:0 6px 20px rgba(37,99,235,0.4);">
                        <i class="fas fa-camera"></i> ${esc(getUi(lang, 'captureBtn'))}
                    </button>
                    <button type="button" id="ai-cam-alt-native-btn" style="padding:10px 13px; border-radius:11px; border:1px solid rgba(56,189,248,0.35); background:rgba(56,189,248,0.12); color:#38bdf8; font-family:inherit; font-size:0.82rem; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:6px;">
                        <i class="fas fa-mobile-alt"></i> ${esc(getUi(lang, 'nativeCamBtn'))}
                    </button>
                </div>

                <div id="ai-cam-strip" style="display:flex; gap:8px; overflow-x:auto; padding:8px; border-radius:12px; background:#020617; border:1px solid rgba(148,163,184,0.2); min-height:76px; align-items:center;">
                    <span style="font-size:0.8rem; color:#64748b; margin:0 auto;">${esc(getUi(lang, 'noPhotosYet'))}</span>
                </div>

                <div style="display:flex; justify-content:flex-end; gap:8px;">
                    <button type="button" id="ai-cam-confirm-btn" disabled style="width:100%; padding:12px 16px; border-radius:12px; border:none; background:#10b981; color:#ffffff; font-family:inherit; font-size:0.95rem; font-weight:800; cursor:pointer; opacity:0.5;">
                        <i class="fas fa-check-double"></i> <span id="ai-cam-confirm-lbl">${esc(getUi(lang, 'attachPhotosBtn'))} (0)</span>
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);

        const videoEl = modal.querySelector('#ai-cam-video');
        const flashEl = modal.querySelector('#ai-cam-flash');
        const fallbackEl = modal.querySelector('#ai-cam-fallback');
        const shutterBtn = modal.querySelector('#ai-cam-shutter-btn');
        const flipBtn = modal.querySelector('#ai-cam-flip-btn');
        const nativeBtn = modal.querySelector('#ai-cam-native-btn');
        const altNativeBtn = modal.querySelector('#ai-cam-alt-native-btn');
        const nativeInput = modal.querySelector('#ai-cam-native-input');
        const stripEl = modal.querySelector('#ai-cam-strip');
        const confirmBtn = modal.querySelector('#ai-cam-confirm-btn');
        const confirmLbl = modal.querySelector('#ai-cam-confirm-lbl');
        const closeBtn = modal.querySelector('#ai-cam-close-btn');

        let stream = null;
        let facingMode = 'environment';
        const captured = [];

        function stopStream() {
            if (stream) {
                try { stream.getTracks().forEach(t => t.stop()); } catch (e) {}
                stream = null;
            }
        }

        function closeModal() {
            stopStream();
            modal.remove();
        }

        function renderStrip() {
            if (captured.length === 0) {
                stripEl.innerHTML = `<span style="font-size:0.8rem; color:#64748b; margin:0 auto;">${esc(getUi(lang, 'noPhotosYet'))}</span>`;
                confirmBtn.disabled = true;
                confirmBtn.style.opacity = '0.5';
                confirmLbl.textContent = `${getUi(lang, 'attachPhotosBtn')} (0)`;
                return;
            }
            stripEl.innerHTML = captured.map((p, idx) => `
                <div style="position:relative; flex-shrink:0; width:74px; height:64px; border-radius:9px; overflow:hidden; border:2px solid #38bdf8;">
                    <img src="${esc(p.previewUrl)}" alt="" style="width:100%; height:100%; object-fit:cover; display:block;" />
                    <span style="position:absolute; bottom:2px; left:3px; background:rgba(15,23,42,0.85); color:#fff; font-size:0.65rem; font-weight:800; padding:1px 5px; border-radius:5px;">#${idx + 1}</span>
                    <button type="button" data-shot-rm="${idx}" style="position:absolute; top:2px; right:2px; width:20px; height:20px; border-radius:50%; border:none; background:rgba(220,38,38,0.9); color:#fff; font-size:0.7rem; cursor:pointer; display:flex; align-items:center; justify-content:center;">&times;</button>
                </div>
            `).join('');
            stripEl.querySelectorAll('[data-shot-rm]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const idx = Number(btn.getAttribute('data-shot-rm'));
                    if (Number.isInteger(idx) && idx >= 0) {
                        captured.splice(idx, 1);
                        renderStrip();
                    }
                });
            });
            confirmBtn.disabled = false;
            confirmBtn.style.opacity = '1';
            confirmLbl.textContent = `${getUi(lang, 'attachPhotosBtn')} (${captured.length})`;
            stripEl.scrollLeft = stripEl.scrollWidth;
        }

        async function startStream() {
            stopStream();
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                if (videoEl) videoEl.style.display = 'none';
                if (fallbackEl) fallbackEl.style.display = 'block';
                if (shutterBtn) shutterBtn.style.display = 'none';
                if (flipBtn) flipBtn.style.display = 'none';
                return;
            }
            try {
                stream = await navigator.mediaDevices.getUserMedia({
                    video: { facingMode: { ideal: facingMode }, width: { ideal: 1600 }, height: { ideal: 1200 } },
                    audio: false
                });
                if (videoEl) {
                    videoEl.srcObject = stream;
                    videoEl.style.display = 'block';
                }
                if (fallbackEl) fallbackEl.style.display = 'none';
                if (shutterBtn) shutterBtn.style.display = 'inline-flex';
                if (flipBtn) flipBtn.style.display = 'inline-flex';
            } catch (err) {
                if (videoEl) videoEl.style.display = 'none';
                if (fallbackEl) fallbackEl.style.display = 'block';
                if (shutterBtn) shutterBtn.style.display = 'none';
                if (flipBtn) flipBtn.style.display = 'none';
            }
        }

        if (shutterBtn) {
            shutterBtn.addEventListener('click', () => {
                if (!videoEl || !videoEl.videoWidth) return;
                const canvas = document.createElement('canvas');
                let w = videoEl.videoWidth;
                let h = videoEl.videoHeight;
                const maxDim = 1600;
                if (w > maxDim || h > maxDim) {
                    const ratio = Math.min(maxDim / w, maxDim / h);
                    w = Math.round(w * ratio);
                    h = Math.round(h * ratio);
                }
                canvas.width = w;
                canvas.height = h;
                const ctx = canvas.getContext('2d');
                if (!ctx) return;
                ctx.drawImage(videoEl, 0, 0, w, h);
                const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
                const b64 = dataUrl.split(',')[1] || '';
                const approxBytes = Math.round((b64.length * 3) / 4);
                captured.push({
                    id: `cam_${Date.now()}_${captured.length + 1}`,
                    name: `camera-photo-${captured.length + 1}.jpg`,
                    mimeType: 'image/jpeg',
                    inlineMime: 'image/jpeg',
                    size: approxBytes,
                    kind: 'image',
                    previewUrl: dataUrl,
                    base64Data: b64,
                    extractedText: ''
                });
                if (flashEl) {
                    flashEl.style.opacity = '0.65';
                    setTimeout(() => { flashEl.style.opacity = '0'; }, 120);
                }
                renderStrip();
            });
        }

        if (flipBtn) {
            flipBtn.addEventListener('click', () => {
                facingMode = facingMode === 'environment' ? 'user' : 'environment';
                startStream();
            });
        }

        const triggerNativePick = () => {
            if (nativeInput) nativeInput.click();
        };
        if (nativeBtn) nativeBtn.addEventListener('click', triggerNativePick);
        if (altNativeBtn) altNativeBtn.addEventListener('click', triggerNativePick);

        if (nativeInput) {
            nativeInput.addEventListener('change', async () => {
                if (!nativeInput.files || !nativeInput.files.length) return;
                const res = await processSelectedFiles(nativeInput.files, { lang });
                res.items.forEach(item => captured.push(item));
                nativeInput.value = '';
                renderStrip();
            });
        }

        if (confirmBtn) {
            confirmBtn.addEventListener('click', () => {
                if (!captured.length) return;
                const copy = captured.slice();
                closeModal();
                onDone(copy);
            });
        }

        if (closeBtn) closeBtn.addEventListener('click', closeModal);
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeModal();
        });

        startStream();
    }

    function buildApiAttachmentsPayload(items) {
        return (Array.isArray(items) ? items : []).map(att => ({
            name: att.name,
            mimeType: att.mimeType || att.inlineMime || '',
            inlineMime: att.inlineMime || '',
            base64Data: att.base64Data || '',
            extractedText: att.extractedText || ''
        }));
    }

    global.AiMultiMediaHelper = {
        processSelectedFiles,
        renderAttachmentTray,
        openMultiCameraModal,
        buildApiAttachmentsPayload,
        formatSize
    };
})(window);
