// =========================================================================
// Multi-Language Study Studio (Flashcards & Quizzes)
// Supports:
//  - "All Languages Together" option in language selectors
//  - Create in 1 language -> 1-click AI translation to all other languages
//  - Inspect & edit every language tab before publishing
//  - Per-language Include / Exclude toggle ("publish all except this one")
//  - 1-click Publish where every language routes strictly to its own section
// =========================================================================

(function (globalScope) {
    'use strict';

    const LANG_ORDER = ['ku_ba', 'ku_so', 'ar', 'en', 'syr'];

    const LANG_LABELS = {
        ku_ba: { ku_ba: 'کوردی (بادینی)', ku_so: 'کوردی (بادینی)', ar: 'الكردية (باديني)', en: 'Kurdish (Badini)', syr: 'ܟܘܪܕܝܐ (ܒܐܕܝܢܝ)' },
        ku_so: { ku_ba: 'کوردی (سۆرانی)', ku_so: 'کوردی (سۆرانی)', ar: 'الكردية (سوراني)', en: 'Kurdish (Sorani)', syr: 'ܟܘܪܕܝܐ (ܣܘܪܐܢܝ)' },
        ar:    { ku_ba: 'العربية', ku_so: 'العربية', ar: 'العربية', en: 'Arabic', syr: 'ܥܪܒܝܐ' },
        en:    { ku_ba: 'English', ku_so: 'English', ar: 'English', en: 'English', syr: 'English' },
        syr:   { ku_ba: 'ܣܘܪܝܝܐ (سریانی)', ku_so: 'ܣܘܪܝܝܐ (سریانی)', ar: 'السريانية (ܣܘܪܝܝܐ)', en: 'Syriac (ܣܘܪܝܝܐ)', syr: 'ܣܘܪܝܝܐ (سریانی)' }
    };

    const STUDIO_I18N = {
        ku_ba: {
            allLangsOpt: '🌐 هەمی زمان پێکڤە (هەموو زمانەکان)',
            translateAllBtn: 'وەرگێران بۆ هەمی زمانێن دی ب ئێک کلیک',
            translatingBtn: 'وەرگێران دکەت...',
            publishSelectedBtn: 'بەڵاڤکرنا زمانێن هەلبژارتی',
            retranslateTabBtn: 'دووبارە وەرگێرانا ڤی زمانی',
            addManualItemBtn: '+ زێدەکرنا دانەیەکێ',
            includeLangChk: 'ئەڤ زمانە بهێتە بەڵاڤکرن',
            excludedBadge: 'بەڵاڤ نابیت ✗',
            includedBadge: 'بەڵاڤ دبیت ✓',
            emptyLangHint: 'هێشتا چ دانە بۆ ڤی زمانی نینن. کلیک لسەر "وەرگێران بۆ هەمی زمانێن دی" بکە.',
            translatingStatus: 'AI خەریکێ وەرگێرانێ یە بۆ زمانێن دی... چاڤەڕێ بە ⏳',
            translatedOkStatus: 'ب سەرکەفتوویی بۆ زمانێن دی هاتە وەرگێران! پێداچوونێ ل هەمیان بکە و ب ئێک کلیک بەڵاڤ بکە ✅',
            noSourceErr: 'بەراهیێ ل کێمترین زمانەکێ دا پرسیار یان فلاش کارتان چێبکە.',
            noSelectedPublishErr: 'چ زمان بۆ بەڵاڤکرنێ نەهاتینە هەلبژارتن (لانیکەم زمانەکی تیک بکە).',
            frontLbl: 'ڕووێ پێشێ (پرسیار / زاراوە)',
            backLbl: 'ڕووێ پشتێ (بەرسڤ / پێناسە)',
            hintLbl: 'تێبینی / Hint (ئیختیاری)',
            questionLbl: 'دەقێ پرسیارێ',
            expLbl: 'شیکار و ڕوونکردنەوە (ئیختیاری)',
            correctChoiceTitle: 'بەرسڤا درست',
            delBtn: 'ژێبرن',
            reviewHeader: 'پێداچوون و دەستکاریکرنا:',
            itemsUnit: 'دانە',
            selectedSummary: '{0} زمان دێ هێنە بەڵاڤکرن ({1} دانە پێکڤە)',
            skippedSummary: '• {0} زمان هاتنە فەشارتن/بەڵاڤ نەکرن'
        },
        ku_so: {
            allLangsOpt: '🌐 هەموو زمانەکان پێکەوە',
            translateAllBtn: 'وەرگێڕان بۆ هەموو زمانەکانی تر بە یەک کلیک',
            translatingBtn: 'وەرگێڕان دەکات...',
            publishSelectedBtn: 'بڵاوکردنەوەی زمانە هەڵبژێردراوەکان',
            retranslateTabBtn: 'دووبارە وەرگێڕانی ئەم زمانە',
            addManualItemBtn: '+ زیادکردنی دانەیەک',
            includeLangChk: 'ئەم زمانە بڵاو بکرێتەوە',
            excludedBadge: 'بڵاو ناکرێتەوە ✗',
            includedBadge: 'بڵاو دەبێتەوە ✓',
            emptyLangHint: 'هێشتا هیچ دانەیەک بۆ ئەم زمانە نییە. کلیک لە "وەرگێڕان بۆ هەموو زمانەکانی تر" بکە.',
            translatingStatus: 'AI خەریکی وەرگێڕانە بۆ زمانەکانی تر... چاوەڕوان بە ⏳',
            translatedOkStatus: 'بە سەرکەوتوویی بۆ زمانەکانی تر وەرگێڕدرا! پێداچوونەوەیان بکە و بە یەک کلیک بڵاوی بکەرەوە ✅',
            noSourceErr: 'سەرەتا لانیکەم بە یەک زمان پرسیار یان فلاش کارت دروست بکە.',
            noSelectedPublishErr: 'هیچ زمانێک بۆ بڵاوکردنەوە دیاری نەکراوە.',
            frontLbl: 'ڕووی پێشەوە (پرسیار / زاراوە)',
            backLbl: 'ڕووی دواوە (وەڵام / پێناسە)',
            hintLbl: 'ئاماژە / Hint (ئارەزوومەندانە)',
            questionLbl: 'دەقی پرسیار',
            expLbl: 'شیکار و ڕوونکردنەوە (ئارەزوومەندانە)',
            correctChoiceTitle: 'وەڵامی ڕاست',
            delBtn: 'سڕینەوە',
            reviewHeader: 'پێداچوونەوە و دەستکاریکردنی:',
            itemsUnit: 'دانە',
            selectedSummary: '{0} زمان بڵاو دەکرێنەوە ({1} دانە پێکەوە)',
            skippedSummary: '• {0} زمان هەڵنەبژێردران'
        },
        ar: {
            allLangsOpt: '🌐 جميع اللغات معاً',
            translateAllBtn: 'ترجمة إلى جميع اللغات الأخرى بنقرة واحدة',
            translatingBtn: 'جارٍ الترجمة...',
            publishSelectedBtn: 'نشر اللغات المحددة',
            retranslateTabBtn: 'إعادة ترجمة هذه اللغة',
            addManualItemBtn: '+ إضافة عنصر',
            includeLangChk: 'نشر هذه اللغة',
            excludedBadge: 'مستثنى من النشر ✗',
            includedBadge: 'سيتم النشر ✓',
            emptyLangHint: 'لا توجد عناصر لهذه اللغة بعد. اضغط على زر الترجمة بنقرة واحدة.',
            translatingStatus: 'يقوم الذكاء الاصطناعي بالترجمة إلى باقي اللغات... يرجى الانتظار ⏳',
            translatedOkStatus: 'تمت الترجمة بنجاح! راجع كل لغة واضغط نشر بنقرة واحدة ✅',
            noSourceErr: 'يرجى إنشاء أسئلة أو بطاقات بلغة واحدة على الأقل أولاً.',
            noSelectedPublishErr: 'لم يتم تحديد أي لغة للنشر.',
            frontLbl: 'الوجه الأمامي (السؤال / المصطلح)',
            backLbl: 'الوجه الخلفي (الإجابة / التعريف)',
            hintLbl: 'تلميح / Hint (اختياري)',
            questionLbl: 'نص السؤال',
            expLbl: 'التوضيح والشرح (اختياري)',
            correctChoiceTitle: 'الإجابة الصحيحة',
            delBtn: 'حذف',
            reviewHeader: 'مراجعة وتعديل:',
            itemsUnit: 'عنصر',
            selectedSummary: 'سيتم نشر {0} لغات ({1} عنصر إجمالاً)',
            skippedSummary: '• تم استثناء {0} لغة'
        },
        en: {
            allLangsOpt: '🌐 All Languages Together',
            translateAllBtn: '1-Click Translate to All Languages',
            translatingBtn: 'Translating...',
            publishSelectedBtn: 'Publish Selected Languages',
            retranslateTabBtn: 'Retranslate This Language',
            addManualItemBtn: '+ Add Item',
            includeLangChk: 'Include this language in publish',
            excludedBadge: 'Excluded ✗',
            includedBadge: 'Included ✓',
            emptyLangHint: 'No items in this language yet. Click "1-Click Translate to All Languages".',
            translatingStatus: 'AI is translating into all target languages... please wait ⏳',
            translatedOkStatus: 'Translated across languages! Review each tab, exclude any if needed, and publish in 1 click ✅',
            noSourceErr: 'Create at least one item in one language first.',
            noSelectedPublishErr: 'No included languages selected for publishing.',
            frontLbl: 'Front (Question / Term)',
            backLbl: 'Back (Answer / Definition)',
            hintLbl: 'Hint (Optional)',
            questionLbl: 'Question Text',
            expLbl: 'Explanation (Optional)',
            correctChoiceTitle: 'Correct Answer',
            delBtn: 'Delete',
            reviewHeader: 'Review & Edit:',
            itemsUnit: 'items',
            selectedSummary: 'Publishing {0} language(s) ({1} total items)',
            skippedSummary: '• {0} language(s) excluded'
        },
        syr: {
            allLangsOpt: '🌐 ܟܠܗܘܢ ܠܫܢ̈ܐ ܐܟܚܕܐ',
            translateAllBtn: 'ܬܘܪܓܡܐ ܠܟܠܗܘܢ ܠܫܢ̈ܐ ܒܚܕܐ ܢܩܫܬܐ',
            translatingBtn: 'ܡܬܪܓܡ...',
            publishSelectedBtn: 'ܦܪܣܐ ܕܠܫܢ̈ܐ ܦܪܝܫ̈ܐ',
            retranslateTabBtn: 'ܬܘܪܓܡܐ ܬܢܝܢܐ ܠܗܢܐ ܠܫܢܐ',
            addManualItemBtn: '+ ܬܘܣܦܬܐ',
            includeLangChk: 'ܦܪܘܣ ܠܗܢܐ ܠܫܢܐ',
            excludedBadge: 'ܠܐ ܡܬܦܪܣ ✗',
            includedBadge: 'ܡܬܦܪܣ ✓',
            emptyLangHint: 'ܠܝܬ ܡܕܡ ܒܗܢܐ ܠܫܢܐ ܥܕܟܝܠ.',
            translatingStatus: 'AI ܡܬܪܓܡ ܠܠܫܢ̈ܐ ܐܚܪ̈ܢܐ... ⏳',
            translatedOkStatus: 'ܐܬܬܪܓܡ ܒܟܫܝܪܘܬܐ! ✅',
            noSourceErr: 'ܒܪܝ ܩܕܡܝܬ ܒܚܕ ܠܫܢܐ.',
            noSelectedPublishErr: 'ܠܝܬ ܠܫܢܐ ܦܪܝܫܐ.',
            frontLbl: 'ܦܐܬܐ ܩܕܡܝܬܐ',
            backLbl: 'ܦܐܬܐ ܒܬܪܝܬܐ',
            hintLbl: 'ܪܡܙܐ',
            questionLbl: 'ܫܘܐܠܐ',
            expLbl: 'ܦܫܩܐ',
            correctChoiceTitle: 'ܦܘܢܝܐ ܬܪܝܨܐ',
            delBtn: 'ܠܚܝ',
            reviewHeader: 'ܚܙܝܬܐ ܘܫܘܚܠܦܐ:',
            itemsUnit: 'ܡܢ̈ܬܐ',
            selectedSummary: '{0} ܠܫܢ̈ܐ ({1})',
            skippedSummary: '• {0} ܠܐ ܡܬܦܪܣܝܢ'
        }
    };

    function esc(s) {
        return String(s ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function normalizeLang(raw, fallback) {
        if (typeof globalScope.normalizeLangCode === 'function') {
            return globalScope.normalizeLangCode(raw, fallback);
        }
        const v = String(raw || '').trim().toLowerCase();
        if (!v) return fallback;
        if (v === 'ku_ba' || v === 'ku_so' || v === 'ar' || v === 'en' || v === 'syr') return v;
        return fallback;
    }

    function getAllLangsOptionLabel(uiLang) {
        const l = normalizeLang(uiLang, 'ku_ba');
        const dict = STUDIO_I18N[l] || STUDIO_I18N.ku_ba;
        return dict.allLangsOpt;
    }

    function ensureAllOptionOnSelect(sel, uiLang) {
        if (!sel) return;
        const label = getAllLangsOptionLabel(uiLang);
        let allOpt = sel.querySelector('option[value="all"]');
        if (!allOpt) {
            allOpt = document.createElement('option');
            allOpt.value = 'all';
            const firstNonEmpty = sel.querySelector('option:not([value=""])');
            if (firstNonEmpty) {
                sel.insertBefore(allOpt, firstNonEmpty);
            } else {
                sel.appendChild(allOpt);
            }
        }
        allOpt.textContent = label;
    }

    function createController(cfg) {
        const draftsByLang = { ku_ba: [], ku_so: [], ar: [], en: [], syr: [] };
        const includedLangs = { ku_ba: true, ku_so: true, ar: true, en: true, syr: true };
        let activeViewLang = 'ku_ba';
        let sourceLang = 'ku_ba';
        let isTranslating = false;

        function getUiLang() {
            const raw = typeof cfg.getActiveUiLang === 'function'
                ? cfg.getActiveUiLang()
                : (localStorage.getItem('userLanguage') || 'ku_ba');
            return normalizeLang(raw, 'ku_ba');
        }

        function st(key, ...args) {
            const l = getUiLang();
            const dict = STUDIO_I18N[l] || STUDIO_I18N.ku_ba;
            let txt = dict[key] !== undefined ? dict[key] : (STUDIO_I18N.ku_ba[key] || key);
            args.forEach((a, i) => {
                txt = txt.split('{' + i + '}').join(String(a ?? ''));
            });
            return txt;
        }

        function getMode() {
            return typeof cfg.getMode === 'function' ? cfg.getMode() : (cfg.mode || 'flashcards');
        }

        function getLangLabel(code) {
            const ui = getUiLang();
            return (LANG_LABELS[code] && LANG_LABELS[code][ui]) || code;
        }

        function sanitizeItem(item, mode) {
            if (!item || typeof item !== 'object') return null;
            if (mode === 'quizzes') {
                const opts = Array.isArray(item.options)
                    ? item.options.map(o => String(o ?? '').trim())
                    : ['', '', '', ''];
                while (opts.length < 4) opts.push('');
                const idx = Number(item.correctIndex);
                return {
                    question: String(item.question || '').trim(),
                    options: opts.slice(0, 4),
                    correctIndex: Number.isInteger(idx) && idx >= 0 && idx < 4 ? idx : 0,
                    explanation: String(item.explanation || '').trim(),
                    chapter: String(item.chapter || '').trim(),
                    difficulty: String(item.difficulty || 'ناوەند').trim()
                };
            }
            return {
                front: String(item.front || '').trim(),
                back: String(item.back || '').trim(),
                hint: String(item.hint || '').trim(),
                chapter: String(item.chapter || '').trim()
            };
        }

        function getPopulatedLangs() {
            return LANG_ORDER.filter(l => Array.isArray(draftsByLang[l]) && draftsByLang[l].length > 0);
        }

        function getTotalCount() {
            return LANG_ORDER.reduce((sum, l) => sum + (draftsByLang[l] ? draftsByLang[l].length : 0), 0);
        }

        function findBestSourceLang() {
            if (draftsByLang[activeViewLang] && draftsByLang[activeViewLang].length > 0) return activeViewLang;
            if (draftsByLang[sourceLang] && draftsByLang[sourceLang].length > 0) return sourceLang;
            return LANG_ORDER.find(l => draftsByLang[l] && draftsByLang[l].length > 0) || getUiLang();
        }

        function notifyStatus(msg, kind) {
            if (typeof cfg.onStatus === 'function') {
                cfg.onStatus(msg, kind || 'info');
            }
        }

        function addItems(items, langCode) {
            if (!Array.isArray(items) || items.length === 0) return;
            const mode = getMode();
            const targetLang = (langCode && langCode !== 'all')
                ? normalizeLang(langCode, getUiLang())
                : getUiLang();
            const cleaned = items.map(it => sanitizeItem(it, mode)).filter(Boolean);
            if (!cleaned.length) return;
            draftsByLang[targetLang] = [...draftsByLang[targetLang], ...cleaned];
            includedLangs[targetLang] = true;
            sourceLang = targetLang;
            activeViewLang = targetLang;
            render();
        }

        function setItemsForLang(langCode, items) {
            const mode = getMode();
            const targetLang = normalizeLang(langCode, 'ku_ba');
            draftsByLang[targetLang] = (Array.isArray(items) ? items : [])
                .map(it => sanitizeItem(it, mode))
                .filter(Boolean);
            render();
        }

        function clear() {
            LANG_ORDER.forEach(l => {
                draftsByLang[l] = [];
                includedLangs[l] = true;
            });
            activeViewLang = getUiLang();
            render();
        }

        async function translateTargets(targetLangsList, triggerBtn) {
            const srcLang = findBestSourceLang();
            const srcItems = draftsByLang[srcLang] || [];
            if (!srcItems.length) {
                notifyStatus(st('noSourceErr'), 'error');
                return false;
            }
            if (isTranslating) return false;

            const targets = (Array.isArray(targetLangsList) && targetLangsList.length > 0
                ? targetLangsList
                : LANG_ORDER.filter(l => l !== srcLang)
            ).filter(l => LANG_ORDER.includes(l));

            if (targets.length === 0) return true;

            isTranslating = true;
            const origHtml = triggerBtn ? triggerBtn.innerHTML : '';
            if (triggerBtn) {
                triggerBtn.disabled = true;
                triggerBtn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> ${esc(st('translatingBtn'))}`;
            }
            notifyStatus(st('translatingStatus'), 'info');

            try {
                const { headers, model } = typeof cfg.getAiHeadersAndModel === 'function'
                    ? cfg.getAiHeadersAndModel()
                    : { headers: { 'Content-Type': 'application/json' }, model: 'gemini-4-hydrogen' };
                const scope = typeof cfg.getScopeMeta === 'function' ? cfg.getScopeMeta() : {};
                const resp = await fetch('/api/gemini/translate-study-items', {
                    method: 'POST',
                    headers,
                    body: JSON.stringify({
                        mode: getMode(),
                        model,
                        sourceLang: srcLang,
                        targetLangs: targets,
                        items: srcItems,
                        subject: scope.subject || '',
                        grade: scope.grade || '',
                        chapter: scope.chapter || ''
                    })
                });
                const data = await resp.json().catch(() => ({}));
                if (!resp.ok || !data.success) {
                    throw new Error(data.error || 'Translation failed');
                }
                const mode = getMode();
                const trMap = data.translations || {};
                targets.forEach(l => {
                    if (Array.isArray(trMap[l]) && trMap[l].length > 0) {
                        draftsByLang[l] = trMap[l].map(it => sanitizeItem(it, mode)).filter(Boolean);
                        includedLangs[l] = true;
                    }
                });
                const failedKeys = data.failedLangs ? Object.keys(data.failedLangs) : [];
                if (failedKeys.length > 0) {
                    notifyStatus(`${st('translatedOkStatus')} (${failedKeys.join(', ')} ⚠)`, 'info');
                } else {
                    notifyStatus(st('translatedOkStatus'), 'success');
                }
                render();
                return true;
            } catch (err) {
                notifyStatus(err?.message || 'Translation failed', 'error');
                return false;
            } finally {
                isTranslating = false;
                if (triggerBtn) {
                    triggerBtn.disabled = false;
                    triggerBtn.innerHTML = origHtml;
                }
                render();
            }
        }

        function handlePublishClick() {
            const mode = getMode();
            const batches = [];
            const excluded = [];

            LANG_ORDER.forEach(l => {
                const rawList = draftsByLang[l] || [];
                const validList = mode === 'quizzes'
                    ? rawList.filter(q => String(q.question || '').trim() && Array.isArray(q.options) && q.options.filter(o => String(o || '').trim()).length >= 2)
                    : rawList.filter(c => String(c.front || '').trim() && String(c.back || '').trim());

                if (validList.length > 0) {
                    if (includedLangs[l]) {
                        batches.push({ lang: l, items: validList });
                    } else {
                        excluded.push(l);
                    }
                }
            });

            if (batches.length === 0) {
                notifyStatus(st('noSelectedPublishErr'), 'error');
                return;
            }

            if (typeof cfg.onPublish === 'function') {
                const ok = cfg.onPublish(batches, excluded);
                if (ok !== false) {
                    clear();
                }
            }
        }

        function render() {
            const container = typeof cfg.getContainer === 'function' ? cfg.getContainer() : cfg.containerEl;
            if (!container) return;

            const total = getTotalCount();
            const wrapperEl = typeof cfg.getWrapper === 'function' ? cfg.getWrapper() : cfg.wrapperEl;
            if (wrapperEl && cfg.hideWrapperWhenEmpty !== false) {
                wrapperEl.style.display = total > 0 ? 'block' : 'none';
            }

            const mode = getMode();
            if (typeof cfg.onCountChange === 'function') {
                cfg.onCountChange(draftsByLang[activeViewLang]?.length || 0, total, draftsByLang, includedLangs);
            }

            if (total === 0) {
                container.innerHTML = cfg.emptyHtml || '';
                return;
            }

            const populatedLangs = getPopulatedLangs();
            if (populatedLangs.length > 0 && (!draftsByLang[activeViewLang] || draftsByLang[activeViewLang].length === 0) && populatedLangs.length === 1) {
                activeViewLang = populatedLangs[0];
            }

            const activeItems = draftsByLang[activeViewLang] || [];
            const activeIncluded = Boolean(includedLangs[activeViewLang]);

            const publishableLangs = LANG_ORDER.filter(l => (draftsByLang[l] || []).length > 0 && includedLangs[l]);
            const excludedPopulatedLangs = LANG_ORDER.filter(l => (draftsByLang[l] || []).length > 0 && !includedLangs[l]);
            const publishTotalItems = publishableLangs.reduce((s, l) => s + draftsByLang[l].length, 0);

            const summaryText = st('selectedSummary', publishableLangs.length, publishTotalItems)
                + (excludedPopulatedLangs.length > 0 ? ' ' + st('skippedSummary', excludedPopulatedLangs.length) : '');

            const tabsHtml = LANG_ORDER.map(l => {
                const count = (draftsByLang[l] || []).length;
                const isActive = l === activeViewLang;
                const isInc = Boolean(includedLangs[l]);
                const borderCol = isActive
                    ? '#0ea5e9'
                    : (count > 0 && !isInc ? 'rgba(239,68,68,0.45)' : 'var(--border-color)');
                const bgCol = isActive
                    ? 'rgba(14,165,233,0.14)'
                    : (count > 0 && !isInc ? 'rgba(239,68,68,0.06)' : 'var(--surface-color)');
                const opacity = count > 0 && !isInc ? 'opacity:0.76;' : '';

                return `
                    <div class="ml-lang-chip" style="display:flex; align-items:center; gap:6px; padding:6px 10px; border-radius:10px; border:1.5px solid ${borderCol}; background:${bgCol}; ${opacity} transition:all 0.15s;">
                        <button type="button" class="ml-tab-btn" data-ml-lang="${l}" style="background:none; border:none; padding:0; cursor:pointer; font-family:inherit; font-size:0.82rem; font-weight:${isActive ? '800' : '700'}; color:${isActive ? '#0ea5e9' : 'var(--primary-text)'}; display:inline-flex; align-items:center; gap:6px;">
                            <span>${esc(getLangLabel(l))}</span>
                            <span style="font-size:0.74rem; padding:1px 7px; border-radius:99px; background:${count > 0 ? (isInc ? 'rgba(16,185,129,0.16)' : 'rgba(239,68,68,0.16)') : 'rgba(148,163,184,0.18)'}; color:${count > 0 ? (isInc ? '#10b981' : '#ef4444') : 'var(--secondary-text)'};">${count}</span>
                        </button>
                        ${count > 0 ? `
                            <label title="${esc(st('includeLangChk'))}" style="display:inline-flex; align-items:center; cursor:pointer; margin:0;">
                                <input type="checkbox" class="ml-include-chk" data-ml-lang="${l}" ${isInc ? 'checked' : ''} style="width:16px; height:16px; accent-color:#10b981; cursor:pointer;">
                            </label>
                        ` : ''}
                    </div>
                `;
            }).join('');

            const itemsHtml = activeItems.length === 0
                ? `<div style="text-align:center; padding:22px 14px; border:1px dashed var(--border-color); border-radius:12px; color:var(--secondary-text); font-size:0.88rem;">
                        ${esc(st('emptyLangHint'))}
                   </div>`
                : activeItems.map((item, idx) => {
                    if (mode === 'quizzes') {
                        const opts = Array.isArray(item.options) ? item.options : ['', '', '', ''];
                        return `
                            <div style="padding:11px; border:1px solid var(--border-color); border-radius:11px; background:var(--bg-color); display:flex; flex-direction:column; gap:7px;">
                                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                                    <strong style="font-size:0.82rem; color:#7c3aed;">#${idx + 1} (${esc(getLangLabel(activeViewLang))})</strong>
                                    <button type="button" class="btn-cancel ml-item-del-btn" data-idx="${idx}" style="padding:3px 10px; font-size:0.75rem; color:#ef4444;">
                                        <i class="fas fa-trash"></i> ${esc(st('delBtn'))}
                                    </button>
                                </div>
                                <textarea class="ml-qz-q" data-idx="${idx}" rows="2" placeholder="${esc(st('questionLbl'))}" style="width:100%; padding:8px; border-radius:8px; border:1px solid var(--border-color); background:var(--surface-color); color:var(--primary-text); font-family:inherit; font-size:0.88rem; box-sizing:border-box;">${esc(item.question)}</textarea>
                                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:6px;">
                                    ${[0, 1, 2, 3].map(oi => `
                                        <div style="display:flex; align-items:center; gap:6px;">
                                            <input type="radio" name="ml-qz-c-${cfg.instanceId || mode}-${activeViewLang}-${idx}" class="ml-qz-correct" data-idx="${idx}" value="${oi}" ${Number(item.correctIndex) === oi ? 'checked' : ''} title="${esc(st('correctChoiceTitle'))}" style="accent-color:#10b981; cursor:pointer;">
                                            <input type="text" class="ml-qz-opt" data-idx="${idx}" data-opt="${oi}" value="${esc(opts[oi] || '')}" style="flex:1; padding:6px 8px; border-radius:8px; border:1px solid ${Number(item.correctIndex) === oi ? '#10b981' : 'var(--border-color)'}; background:var(--surface-color); color:var(--primary-text); font-family:inherit; font-size:0.83rem;">
                                        </div>
                                    `).join('')}
                                </div>
                                <input type="text" class="ml-qz-exp" data-idx="${idx}" value="${esc(item.explanation || '')}" placeholder="${esc(st('expLbl'))}" style="width:100%; padding:7px 9px; border-radius:8px; border:1px solid var(--border-color); background:var(--surface-color); color:var(--primary-text); font-family:inherit; font-size:0.82rem; box-sizing:border-box;">
                            </div>
                        `;
                    }
                    return `
                        <div style="padding:11px; border:1px solid var(--border-color); border-radius:11px; background:var(--bg-color); display:flex; flex-direction:column; gap:7px;">
                            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                                <strong style="font-size:0.82rem; color:#0ea5e9;">#${idx + 1} (${esc(getLangLabel(activeViewLang))})</strong>
                                <button type="button" class="btn-cancel ml-item-del-btn" data-idx="${idx}" style="padding:3px 10px; font-size:0.75rem; color:#ef4444;">
                                    <i class="fas fa-trash"></i> ${esc(st('delBtn'))}
                                </button>
                            </div>
                            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:7px;">
                                <textarea class="ml-fc-front" data-idx="${idx}" rows="2" placeholder="${esc(st('frontLbl'))}" style="width:100%; padding:8px; border-radius:8px; border:1px solid var(--border-color); background:var(--surface-color); color:var(--primary-text); font-family:inherit; font-size:0.87rem; box-sizing:border-box;">${esc(item.front)}</textarea>
                                <textarea class="ml-fc-back" data-idx="${idx}" rows="2" placeholder="${esc(st('backLbl'))}" style="width:100%; padding:8px; border-radius:8px; border:1px solid var(--border-color); background:var(--surface-color); color:var(--primary-text); font-family:inherit; font-size:0.87rem; box-sizing:border-box;">${esc(item.back)}</textarea>
                            </div>
                            <input type="text" class="ml-fc-hint" data-idx="${idx}" value="${esc(item.hint || '')}" placeholder="${esc(st('hintLbl'))}" style="width:100%; padding:6px 9px; border-radius:8px; border:1px solid var(--border-color); background:var(--surface-color); color:var(--primary-text); font-family:inherit; font-size:0.82rem; box-sizing:border-box;">
                        </div>
                    `;
                }).join('');

            container.innerHTML = `
                <div style="display:flex; flex-direction:column; gap:10px; margin-bottom:10px;">
                    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; padding:10px 12px; border-radius:11px; background:rgba(14,165,233,0.08); border:1px solid rgba(14,165,233,0.25);">
                        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                            <button type="button" class="btn-save ml-translate-all-btn" style="padding:7px 14px; font-size:0.84rem; background:linear-gradient(135deg,#0ea5e9,#7c3aed); border:none;">
                                <i class="fas fa-language"></i> ${esc(st('translateAllBtn'))}
                            </button>
                            <button type="button" class="btn-save ml-publish-selected-btn" style="padding:7px 15px; font-size:0.84rem; background:#10b981; border-color:#10b981;">
                                <i class="fas fa-check-double"></i> ${esc(st('publishSelectedBtn'))}
                            </button>
                        </div>
                        <span style="font-size:0.8rem; font-weight:700; color:var(--primary-text);">
                            ${esc(summaryText)}
                        </span>
                    </div>

                    <div style="display:flex; flex-wrap:wrap; gap:6px; align-items:center;">
                        ${tabsHtml}
                    </div>

                    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; padding:8px 12px; border-radius:10px; background:var(--surface-color); border:1px solid ${activeIncluded ? 'rgba(16,185,129,0.35)' : 'rgba(239,68,68,0.4)'};">
                        <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                            <span style="font-size:0.84rem; font-weight:800;">
                                ${esc(st('reviewHeader'))} <span style="color:#0ea5e9;">${esc(getLangLabel(activeViewLang))}</span>
                            </span>
                            <label style="display:inline-flex; align-items:center; gap:6px; font-size:0.82rem; font-weight:700; cursor:pointer; color:${activeIncluded ? '#10b981' : '#ef4444'}; margin:0;">
                                <input type="checkbox" class="ml-active-include-chk" ${activeIncluded ? 'checked' : ''} style="width:16px; height:16px; accent-color:#10b981; cursor:pointer;">
                                <span>${esc(st('includeLangChk'))} (${esc(activeIncluded ? st('includedBadge') : st('excludedBadge'))})</span>
                            </label>
                        </div>
                        <div style="display:flex; gap:6px; flex-wrap:wrap;">
                            <button type="button" class="btn-cancel ml-retranslate-one-btn" style="padding:4px 10px; font-size:0.78rem; border-color:#0ea5e9; color:#0ea5e9;">
                                <i class="fas fa-sync-alt"></i> ${esc(st('retranslateTabBtn'))}
                            </button>
                            <button type="button" class="btn-cancel ml-add-item-btn" style="padding:4px 10px; font-size:0.78rem;">
                                ${esc(st('addManualItemBtn'))}
                            </button>
                        </div>
                    </div>
                </div>
                <div style="display:flex; flex-direction:column; gap:8px; max-height:420px; overflow-y:auto; padding-inline-end:2px;">
                    ${itemsHtml}
                </div>
            `;

            // Bind toolbar events
            const trAllBtn = container.querySelector('.ml-translate-all-btn');
            if (trAllBtn) {
                trAllBtn.addEventListener('click', () => translateTargets(null, trAllBtn));
            }
            const pubBtn = container.querySelector('.ml-publish-selected-btn');
            if (pubBtn) {
                pubBtn.addEventListener('click', handlePublishClick);
            }
            const reTrBtn = container.querySelector('.ml-retranslate-one-btn');
            if (reTrBtn) {
                reTrBtn.addEventListener('click', () => {
                    const fallbackSrc = LANG_ORDER.find(l => l !== activeViewLang && (draftsByLang[l] || []).length > 0);
                    if (fallbackSrc) sourceLang = fallbackSrc;
                    translateTargets([activeViewLang], reTrBtn);
                });
            }
            const addBtn = container.querySelector('.ml-add-item-btn');
            if (addBtn) {
                addBtn.addEventListener('click', () => {
                    const ch = (typeof cfg.getScopeMeta === 'function' ? cfg.getScopeMeta().chapter : '') || '';
                    if (mode === 'quizzes') {
                        draftsByLang[activeViewLang].push({
                            question: '',
                            options: ['', '', '', ''],
                            correctIndex: 0,
                            explanation: '',
                            chapter: ch,
                            difficulty: 'ناوەند'
                        });
                    } else {
                        draftsByLang[activeViewLang].push({ front: '', back: '', hint: '', chapter: ch });
                    }
                    includedLangs[activeViewLang] = true;
                    render();
                });
            }

            // Tab switching & include toggles
            container.querySelectorAll('.ml-tab-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    const nextL = btn.getAttribute('data-ml-lang');
                    if (nextL && LANG_ORDER.includes(nextL)) {
                        activeViewLang = nextL;
                        render();
                    }
                });
            });
            container.querySelectorAll('.ml-include-chk').forEach(chk => {
                chk.addEventListener('change', () => {
                    const l = chk.getAttribute('data-ml-lang');
                    if (l) {
                        includedLangs[l] = chk.checked;
                        render();
                    }
                });
            });
            const activeIncChk = container.querySelector('.ml-active-include-chk');
            if (activeIncChk) {
                activeIncChk.addEventListener('change', () => {
                    includedLangs[activeViewLang] = activeIncChk.checked;
                    render();
                });
            }

            // Item editors
            container.querySelectorAll('.ml-item-del-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    const i = Number(btn.getAttribute('data-idx'));
                    draftsByLang[activeViewLang].splice(i, 1);
                    render();
                });
            });

            if (mode === 'quizzes') {
                container.querySelectorAll('.ml-qz-q').forEach(el => {
                    el.addEventListener('input', () => {
                        const i = Number(el.getAttribute('data-idx'));
                        if (draftsByLang[activeViewLang][i]) draftsByLang[activeViewLang][i].question = el.value;
                    });
                });
                container.querySelectorAll('.ml-qz-opt').forEach(el => {
                    el.addEventListener('input', () => {
                        const i = Number(el.getAttribute('data-idx'));
                        const oi = Number(el.getAttribute('data-opt'));
                        if (draftsByLang[activeViewLang][i] && Array.isArray(draftsByLang[activeViewLang][i].options)) {
                            draftsByLang[activeViewLang][i].options[oi] = el.value;
                        }
                    });
                });
                container.querySelectorAll('.ml-qz-correct').forEach(el => {
                    el.addEventListener('change', () => {
                        const i = Number(el.getAttribute('data-idx'));
                        if (draftsByLang[activeViewLang][i]) {
                            draftsByLang[activeViewLang][i].correctIndex = Number(el.value) || 0;
                            render();
                        }
                    });
                });
                container.querySelectorAll('.ml-qz-exp').forEach(el => {
                    el.addEventListener('input', () => {
                        const i = Number(el.getAttribute('data-idx'));
                        if (draftsByLang[activeViewLang][i]) draftsByLang[activeViewLang][i].explanation = el.value;
                    });
                });
            } else {
                container.querySelectorAll('.ml-fc-front').forEach(el => {
                    el.addEventListener('input', () => {
                        const i = Number(el.getAttribute('data-idx'));
                        if (draftsByLang[activeViewLang][i]) draftsByLang[activeViewLang][i].front = el.value;
                    });
                });
                container.querySelectorAll('.ml-fc-back').forEach(el => {
                    el.addEventListener('input', () => {
                        const i = Number(el.getAttribute('data-idx'));
                        if (draftsByLang[activeViewLang][i]) draftsByLang[activeViewLang][i].back = el.value;
                    });
                });
                container.querySelectorAll('.ml-fc-hint').forEach(el => {
                    el.addEventListener('input', () => {
                        const i = Number(el.getAttribute('data-idx'));
                        if (draftsByLang[activeViewLang][i]) draftsByLang[activeViewLang][i].hint = el.value;
                    });
                });
            }
        }

        return {
            addItems,
            setItemsForLang,
            translateAll: (btn) => translateTargets(null, btn),
            clear,
            render,
            getTotalCount,
            getDraftsByLang: () => draftsByLang,
            getIncludedLangs: () => includedLangs,
            publishSelected: handlePublishClick
        };
    }

    globalScope.MultiLangStudyStudio = {
        LANG_ORDER,
        ensureAllOptionOnSelect,
        getAllLangsOptionLabel,
        createController
    };
})(typeof window !== 'undefined' ? window : globalThis);
