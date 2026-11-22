(function (global) {
  const GEMINI_MODEL_OPTIONS = [
    { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash (Fast & Default)', shortLabel: 'Gemini 2.5 Flash' },
    { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash (Latest Flash)', shortLabel: 'Gemini 3.8 Flash' },
    { id: 'gemini-3-flash-preview', label: 'Gemini 3 Flash Preview (Fast)', shortLabel: 'Gemini 3 Flash' },
    { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen (Smart Fallback)', shortLabel: 'Gemini 4 Hydrogen' },
    { id: 'gemini-3.1-flash-lite', label: 'Gemini 3.1 Flash Lite (Ultra Fast)', shortLabel: 'Gemini 3.1 Flash Lite' },
    { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro (Advanced Reasoning)', shortLabel: 'Gemini 2.5 Pro' },
    { id: 'gemini-4-argon', label: 'Gemini 4 Argon (Deep Analysis)', shortLabel: 'Gemini 4 Argon' }
  ];

  const DEFAULT_MODEL = 'gemini-2.5-flash';
  const LEGACY_MODEL_MAP = {
    'gemini-2.0-flash': 'gemini-2.5-flash',
    'gemini-2.0-flash-lite': 'gemini-2.5-flash',
    'gemini-1.5-flash': 'gemini-2.5-flash',
    'gemini-1.5-pro': 'gemini-2.5-pro',
    'gemini-2.0-pro': 'gemini-2.5-pro',
    'gemini-pro': 'gemini-2.5-pro'
  };

  let serverProxyUnavailable = false;
  const sessionUnavailableModels = new Set();

  // Upgrade previously auto-persisted default ('gemini-4-hydrogen') to 'gemini-2.5-flash'
  // unless the user explicitly chose a model themselves.
  try {
    if (localStorage.getItem('parwarda_default_v25_migrated') !== '1') {
      const explicitPick = localStorage.getItem('parwarda_user_picked_model') === '1';
      const curStored = (localStorage.getItem('custom_gemini_model') || localStorage.getItem('user_gemini_model') || '').trim();
      if (!explicitPick && (!curStored || curStored === 'gemini-4-hydrogen')) {
        localStorage.setItem('custom_gemini_model', DEFAULT_MODEL);
        localStorage.setItem('user_gemini_model', DEFAULT_MODEL);
      }
      localStorage.setItem('parwarda_default_v25_migrated', '1');
    }
  } catch (e) {}

  function cleanKey(val) {
    const str = String(val || '').trim();
    return str && str !== 'server-proxy' && str !== 'undefined' && str !== 'null' ? str : '';
  }

  function normalizeGeminiModel(modelId) {
    const raw = String(modelId || '').replace(/^models\//, '').trim();
    if (!raw || raw === 'undefined' || raw === 'null') return DEFAULT_MODEL;
    if (LEGACY_MODEL_MAP[raw]) return LEGACY_MODEL_MAP[raw];
    return raw;
  }

  function getUserApiKey() {
    return (
      cleanKey(localStorage.getItem('user_gemini_api_key')) ||
      cleanKey(localStorage.getItem('custom_gemini_api_key')) ||
      cleanKey(localStorage.getItem('gk')) ||
      cleanKey(localStorage.getItem('gk2')) ||
      ''
    );
  }

  function getUserGeminiModel() {
    const stored = String(
      localStorage.getItem('custom_gemini_model') ||
      localStorage.getItem('user_gemini_model') ||
      DEFAULT_MODEL
    ).trim();
    return normalizeGeminiModel(stored);
  }

  function getGeminiModelDisplayName(modelId) {
    const id = normalizeGeminiModel(modelId || getUserGeminiModel());
    const found = GEMINI_MODEL_OPTIONS.find((m) => m.id === id);
    return found ? found.shortLabel : (id || 'Gemini 2.5 Flash');
  }

  function syncKeyToStorage(key) {
    const cleaned = cleanKey(key);
    if (cleaned) {
      localStorage.setItem('user_gemini_api_key', cleaned);
      localStorage.setItem('custom_gemini_api_key', cleaned);
      localStorage.setItem('gk', cleaned);
      localStorage.setItem('gk2', cleaned);
    } else {
      localStorage.removeItem('user_gemini_api_key');
      localStorage.removeItem('custom_gemini_api_key');
      localStorage.removeItem('gk');
      localStorage.removeItem('gk2');
    }
  }

  function syncModelToStorage(model) {
    const cleanModel = normalizeGeminiModel(model);
    localStorage.setItem('custom_gemini_model', cleanModel);
    localStorage.setItem('user_gemini_model', cleanModel);
    return cleanModel;
  }

  function saveUserAiConfig(opts = {}) {
    if (Object.prototype.hasOwnProperty.call(opts, 'apiKey')) {
      syncKeyToStorage(opts.apiKey);
      sessionUnavailableModels.clear();
    }
    if (Object.prototype.hasOwnProperty.call(opts, 'model')) {
      syncModelToStorage(opts.model);
      if (opts.userExplicit !== false) {
        try { localStorage.setItem('parwarda_user_picked_model', '1'); } catch (e) {}
      }
    }

    const activeKey = getUserApiKey();
    const activeModel = getUserGeminiModel();

    if (opts.syncServer !== false && global.CloudflareLessons && typeof global.CloudflareLessons.getCurrentUser === 'function') {
      const cfUser = global.CloudflareLessons.getCurrentUser();
      if (cfUser && typeof global.CloudflareLessons.saveUserSettingsToServer === 'function') {
        global.CloudflareLessons.saveUserSettingsToServer({
          geminiApiKey: activeKey,
          geminiModel: activeModel
        }).catch(() => {});
      }
    }

    try {
      global.dispatchEvent(new CustomEvent('parwardaAiConfigChanged', {
        detail: { apiKey: activeKey, model: activeModel }
      }));
    } catch (e) {}

    return { apiKey: activeKey, model: activeModel };
  }

  global.GEMINI_MODEL_OPTIONS = GEMINI_MODEL_OPTIONS;
  global.normalizeGeminiModel = normalizeGeminiModel;
  global.getUserApiKey = getUserApiKey;
  global.getUserGeminiModel = getUserGeminiModel;
  global.getGeminiModelDisplayName = getGeminiModelDisplayName;
  global.saveUserAiConfig = saveUserAiConfig;

  function getAuthHeaders(isJson = true) {
    const token = localStorage.getItem('parwarda_token') || localStorage.getItem('token') || '';
    const headers = {};
    if (token) {
      headers['Authorization'] = 'Bearer ' + token;
    }
    if (isJson) {
      headers['Content-Type'] = 'application/json';
    }
    return headers;
  }
  global.getAuthHeaders = getAuthHeaders;

  const originalFetch = global.fetch;

  function jsonResponse(payload, status = 200) {
    return new Response(JSON.stringify(payload), {
      status,
      headers: { 'Content-Type': 'application/json; charset=utf-8' }
    });
  }

  function getHeaderValue(headers, targetName) {
    if (!headers) return '';
    const lowerTarget = String(targetName).toLowerCase();
    if (typeof Headers !== 'undefined' && headers instanceof Headers) {
      return headers.get(targetName) || headers.get(lowerTarget) || '';
    }
    if (Array.isArray(headers)) {
      const found = headers.find((pair) => Array.isArray(pair) && String(pair[0]).toLowerCase() === lowerTarget);
      return found ? String(found[1] || '') : '';
    }
    if (typeof headers === 'object') {
      const key = Object.keys(headers).find((k) => k.toLowerCase() === lowerTarget);
      return key ? String(headers[key] || '') : '';
    }
    return '';
  }

  function parseRequestJsonBody(config) {
    try {
      if (!config || !config.body) return {};
      if (typeof config.body === 'string') return JSON.parse(config.body);
      if (typeof config.body === 'object') return config.body;
    } catch (e) {}
    return {};
  }

  function extractJsonFromText(rawText) {
    const cleaned = String(rawText || '')
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```\s*$/i, '')
      .trim();
    if (!cleaned) throw new Error('وەڵامێ ژ Gemini یێ بەتاڵ بوو.');
    try {
      return JSON.parse(cleaned);
    } catch (e) {
      const firstBrace = cleaned.indexOf('{');
      const lastBrace = cleaned.lastIndexOf('}');
      if (firstBrace !== -1 && lastBrace > firstBrace) {
        return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
      }
      const firstBracket = cleaned.indexOf('[');
      const lastBracket = cleaned.lastIndexOf(']');
      if (firstBracket !== -1 && lastBracket > firstBracket) {
        return JSON.parse(cleaned.slice(firstBracket, lastBracket + 1));
      }
      throw e;
    }
  }

  function getModelFallbackChain(primaryModel) {
    const m = normalizeGeminiModel(primaryModel);
    const list = [
      m,
      'gemini-3.8-flash',
      'gemini-3-flash-preview',
      'gemini-4-hydrogen',
      'gemini-3.1-flash-lite',
      'gemini-2.5-flash',
      'gemini-2.5-pro'
    ];
    const deduped = Array.from(new Set(list));
    const filtered = deduped.filter((id) => !sessionUnavailableModels.has(id));
    return filtered.length > 0 ? filtered : deduped;
  }

  function isRetriableModelError(status, msg) {
    const text = String(msg || '');
    if (status === 404 || status === 429 || status === 503 || status === 500) {
      if (status === 404 || status === 503) return true;
      if (/high demand|spikes in demand|overload|temporarily unavailable|try again later|no longer available|not found|not supported|deprecated|unavailable for new users|resource_exhausted|quota|rate limit/i.test(text)) {
        return true;
      }
    }
    return /no longer available|not found|not supported|deprecated|unavailable for new users|high demand|spikes in demand|overload|temporarily unavailable|try again later/i.test(text);
  }

  async function callGeminiRestDirect({ model, action = 'generateContent', queryString = '', payload, apiKey }) {
    const candidates = getModelFallbackChain(model);
    let lastStatus = 500;
    let lastErrorText = '';
    let lastErrorJson = null;

    for (let i = 0; i < candidates.length; i++) {
      const candidateModel = candidates[i];
      const endpoint = new URL(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(candidateModel)}:${action}`
      );
      if (queryString) {
        const extraParams = new URLSearchParams(queryString);
        extraParams.forEach((v, k) => {
          if (k.toLowerCase() !== 'key') endpoint.searchParams.set(k, v);
        });
      }
      endpoint.searchParams.set('key', apiKey);

      let requestPayload = payload;
      for (let attempt = 0; attempt < 2; attempt++) {
        const abortCtrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timer = abortCtrl ? setTimeout(() => abortCtrl.abort(), 40000) : null;
        let resp;
        try {
          resp = await originalFetch(endpoint.toString(), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestPayload),
            signal: abortCtrl ? abortCtrl.signal : undefined
          });
        } catch (netErr) {
          if (timer) clearTimeout(timer);
          lastStatus = 504;
          lastErrorText = (netErr && netErr.name === 'AbortError')
            ? 'Request timed out while waiting for AI'
            : ((netErr && netErr.message) || 'Network error');
          lastErrorJson = null;
          break;
        }
        if (timer) clearTimeout(timer);

        if (resp.ok) {
          return { resp, modelUsed: candidateModel };
        }

        lastStatus = resp.status;
        lastErrorText = await resp.text().catch(() => '');
        try {
          lastErrorJson = JSON.parse(lastErrorText);
        } catch (e) {
          lastErrorJson = null;
        }

        const msg = (lastErrorJson && lastErrorJson.error && lastErrorJson.error.message) || lastErrorText || '';
        if (
          attempt === 0 &&
          resp.status === 400 &&
          requestPayload &&
          requestPayload.generationConfig &&
          requestPayload.generationConfig.thinkingConfig &&
          /thinking/i.test(msg)
        ) {
          const nextGc = { ...requestPayload.generationConfig };
          delete nextGc.thinkingConfig;
          requestPayload = { ...requestPayload, generationConfig: nextGc };
          continue;
        }

        if (/no longer available|not found|not supported|deprecated|unavailable for new users/i.test(msg) || resp.status === 404) {
          sessionUnavailableModels.add(candidateModel);
        }
        break;
      }

      const msg = (lastErrorJson && lastErrorJson.error && lastErrorJson.error.message) || lastErrorText || '';
      const canRetryNext = lastStatus === 504 || isRetriableModelError(lastStatus, msg);
      if (!canRetryNext || i === candidates.length - 1) {
        break;
      }
    }

    const errMsg =
      (lastErrorJson && lastErrorJson.error && lastErrorJson.error.message) ||
      lastErrorText ||
      `Gemini API HTTP ${lastStatus}`;
    const err = new Error(errMsg);
    err.status = lastStatus;
    err.errorJson = lastErrorJson;
    throw err;
  }

  function formatDirectGeminiError(err) {
    const msg = String((err && err.message) || '');
    const status = err && err.status ? Number(err.status) : 500;
    if (status === 400 && /api_key|api key|invalid/i.test(msg)) {
      return 'کلیلێ Gemini API یێ تە دروست نینە. تکایە د پڕۆفایلێ خۆ دا کلیلێ خۆ ب دروستی بنڤیسە.';
    }
    if (status === 401 || status === 403 || /permission|unauthorized|api key not valid/i.test(msg)) {
      return 'کلیلێ Gemini API یێ تە ڕێپێدانێ نادەت یان بەسەرچوویە. تکایە کلیلەکێ نوو ژ Google AI Studio بنڤیسە.';
    }
    if (status === 429 || /quota|rate limit|resource_exhausted/i.test(msg)) {
      return 'سنوورێ بکارئینانا کلیلێ Gemini API یێ تە تەمام بوو (Quota). کێمەکێ چاڤەڕێ بە یان مۆدێلی بگۆڕە.';
    }
    return msg || 'پەیوەندی دگەل Gemini API سەرنەکەفت.';
  }

  async function handleDirectV1BetaProxy(url, config, effectiveKey, effectiveModel) {
    const match = url.match(/\/api\/gemini\/v1beta\/models\/([^/?#]+)(\?.*)?$/i);
    const rawParam = match ? decodeURIComponent(match[1]) : `${effectiveModel}:generateContent`;
    const queryStr = match && match[2] ? match[2].slice(1) : '';
    const colonIdx = rawParam.indexOf(':');
    const requestedModel = colonIdx >= 0 ? rawParam.slice(0, colonIdx) : rawParam;
    const action = colonIdx >= 0 ? rawParam.slice(colonIdx + 1) : 'generateContent';

    const body = parseRequestJsonBody(config);
    const payload = {
      contents: body.contents || [{ role: 'user', parts: [{ text: '' }] }]
    };

    if (body.systemInstruction) {
      if (typeof body.systemInstruction === 'string') {
        payload.systemInstruction = { parts: [{ text: body.systemInstruction }] };
      } else {
        payload.systemInstruction = body.systemInstruction;
      }
    }
    if (body.generationConfig && typeof body.generationConfig === 'object') {
      payload.generationConfig = body.generationConfig;
    }

    try {
      const { resp } = await callGeminiRestDirect({
        model: normalizeGeminiModel(requestedModel || effectiveModel),
        action,
        queryString: queryStr,
        payload,
        apiKey: effectiveKey
      });
      return resp;
    } catch (err) {
      return jsonResponse(
        { error: { message: formatDirectGeminiError(err), rawMessage: err.message } },
        err.status >= 400 && err.status < 600 ? err.status : 500
      );
    }
  }

  async function handleDirectStudyItems(config, effectiveKey, effectiveModel) {
    const reqBody = parseRequestJsonBody(config);
    const {
      mode = 'flashcards',
      action = 'generate',
      subject = 'کیمیا',
      grade = '12',
      chapter = 'بەشی ١',
      lang = 'ku_ba',
      count = 10,
      topicNotes = '',
      sourceCode = '',
      fileData = '',
      fileType = '',
      fileName = '',
      model = effectiveModel
    } = reqBody || {};

    const targetMode = mode === 'quizzes' ? 'quizzes' : 'flashcards';
    const targetAction = action === 'convert_code' ? 'convert_code' : 'generate';
    const numItems = Math.min(Math.max(Number(count) || 10, 1), 60);
    const dialectName =
      lang === 'ku_so'
        ? 'Kurdish Sorani (کوردی سۆرانی)'
        : lang === 'ar'
        ? 'Arabic (العربية)'
        : lang === 'en'
        ? 'English'
        : lang === 'syr'
        ? 'Syriac (ܣܘܪܝܝܐ / السريانية / سریانی)'
        : 'Kurdish Badini (کوردی بادینی / بهديني)';

    const parts = [];
    if (fileData && typeof fileData === 'string') {
      const detectedMime = fileType || (fileData.match(/^data:([^;]+);base64,/)?.[1] || '');
      if (detectedMime && (detectedMime.startsWith('image/') || detectedMime === 'application/pdf')) {
        const cleanBase64 = fileData.replace(/^data:[^;]+;base64,/, '');
        if (cleanBase64) {
          parts.push({
            inlineData: {
              mimeType: detectedMime,
              data: cleanBase64
            }
          });
        }
      }
    }

    const trimmedCode = String(sourceCode || '').slice(0, 120000);
    if (targetAction === 'convert_code' && !trimmedCode && parts.length === 0) {
      return jsonResponse({ success: false, error: 'تکایە کۆد یان فایلێ بنڤیسە بۆ گۆڕینێ' }, 400);
    }

    const taskInstruction =
      targetAction === 'convert_code'
        ? `Analyze and extract/convert ALL educational items found inside the provided code/file (${fileName || 'uploaded code'}) into clean ${
            targetMode === 'flashcards'
              ? 'flashcards (front, back, hint, chapter)'
              : 'multiple-choice questions (4 options, correctIndex, explanation, chapter, difficulty)'
          }. Preserve the exact scientific/educational accuracy and convert into ${dialectName} if text is mixed or preserve the original ${dialectName} terms cleanly. If the code contains an interactive quiz/flashcard script, HTML DOM cards, JS arrays, JSON objects, or notes, extract every item (up to ${Math.max(numItems, 50)} items).`
        : `Create ${numItems} high-yield, exam-focused ${
            targetMode === 'flashcards'
              ? 'study flashcards (front question/term/concept, back concise accurate answer/formula/definition, optional short memory hint, chapter)'
              : 'multiple-choice questions with 4 distinct choices, 0-based correctIndex (0..3), and a clear explanation'
          } for Kurdistan KRG curriculum in ${dialectName}.`;

    const promptText = `
You are an expert curriculum designer for Kurdistan schools.
Context:
- Grade: ${grade}
- Subject: ${subject}
- Chapter: ${chapter || 'وانەیا سەرەکی'}
- Target Language: ${dialectName}
- Requested Output Mode: ${targetMode}

${topicNotes ? `Teacher/Admin Notes or Study Content:\n"""\n${String(topicNotes).slice(0, 30000)}\n"""\n` : ''}
${trimmedCode ? `Source Code / File Content to Convert (${fileName || 'code'}):\n\`\`\`\n${trimmedCode}\n\`\`\`\n` : ''}

Task:
${taskInstruction}

Return STRICT JSON matching the schema. Do not include markdown fences.
`;

    parts.push({ text: promptText });

    const responseSchema =
      targetMode === 'flashcards'
        ? {
            type: 'OBJECT',
            properties: {
              items: {
                type: 'ARRAY',
                items: {
                  type: 'OBJECT',
                  properties: {
                    front: { type: 'STRING' },
                    back: { type: 'STRING' },
                    hint: { type: 'STRING' },
                    chapter: { type: 'STRING' }
                  },
                  required: ['front', 'back']
                }
              }
            },
            required: ['items']
          }
        : {
            type: 'OBJECT',
            properties: {
              items: {
                type: 'ARRAY',
                items: {
                  type: 'OBJECT',
                  properties: {
                    question: { type: 'STRING' },
                    options: {
                      type: 'ARRAY',
                      items: { type: 'STRING' }
                    },
                    correctIndex: { type: 'INTEGER' },
                    explanation: { type: 'STRING' },
                    chapter: { type: 'STRING' },
                    difficulty: { type: 'STRING' }
                  },
                  required: ['question', 'options', 'correctIndex', 'explanation']
                }
              }
            },
            required: ['items']
          };

    const geminiPayload = {
      systemInstruction: {
        parts: [
          {
            text:
              targetMode === 'flashcards'
                ? 'You extract and create accurate, concise study flashcards as strict JSON.'
                : 'You extract and create accurate 4-option multiple-choice questions as strict JSON.'
          }
        ]
      },
      contents: [{ role: 'user', parts }],
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema
      }
    };

    try {
      const { resp, modelUsed } = await callGeminiRestDirect({
        model: normalizeGeminiModel(model || effectiveModel),
        action: 'generateContent',
        payload: geminiPayload,
        apiKey: effectiveKey
      });

      const data = await resp.json();
      const rawText = (data?.candidates?.[0]?.content?.parts || [])
        .map((p) => p?.text || '')
        .join('')
        .trim();

      const parsed = extractJsonFromText(rawText);
      const rawItems = Array.isArray(parsed?.items) ? parsed.items : (Array.isArray(parsed) ? parsed : []);

      const items =
        targetMode === 'flashcards'
          ? rawItems
              .map((it) => ({
                front: String(it?.front || '').trim(),
                back: String(it?.back || '').trim(),
                hint: String(it?.hint || '').trim(),
                chapter: String(it?.chapter || chapter || '').trim()
              }))
              .filter((it) => it.front && it.back)
          : rawItems
              .map((it) => {
                const opts = Array.isArray(it?.options)
                  ? it.options.map((o) => String(o ?? '').trim()).filter(Boolean).slice(0, 4)
                  : [];
                while (opts.length < 4) opts.push(`بژاردە ${opts.length + 1}`);
                const idxRaw = Number(it?.correctIndex);
                const correctIndex = Number.isInteger(idxRaw) && idxRaw >= 0 && idxRaw < 4 ? idxRaw : 0;
                return {
                  question: String(it?.question || '').trim(),
                  options: opts,
                  correctIndex,
                  explanation: String(it?.explanation || '').trim(),
                  chapter: String(it?.chapter || chapter || '').trim(),
                  difficulty: String(it?.difficulty || 'ناوەند').trim()
                };
              })
              .filter((it) => it.question && it.options.length >= 2);

      return jsonResponse({
        success: true,
        mode: targetMode,
        action: targetAction,
        items,
        modelUsed,
        directClientFallback: true
      });
    } catch (err) {
      return jsonResponse(
        {
          success: false,
          error: formatDirectGeminiError(err),
          rawError: err.message
        },
        err.status >= 400 && err.status < 600 ? err.status : 500
      );
    }
  }

  function buildFallbackPresentationHtml(payload) {
    if (global.SlideEngine && typeof global.SlideEngine.generatePowerPointHtml === 'function') {
      return global.SlideEngine.generatePowerPointHtml(payload);
    }
    if (typeof global.generatePowerPointHtml === 'function') {
      return global.generatePowerPointHtml(payload);
    }
    const langCode = payload.lang || 'ku_ba';
    const isLtr = langCode === 'en';
    const slideWord = langCode === 'en' ? 'Slide' : (langCode === 'ar' ? 'الشريحة' : (langCode === 'syr' ? 'ܫܩܝܦܬܐ' : 'سلاید'));
    const slidesHtml = (payload.slides || [])
      .map(
        (s, idx) => `
      <section style="background:#131b2e;border:1px solid rgba(255,255,255,0.12);border-radius:16px;padding:24px;margin-bottom:18px;">
        <div style="font-size:12px;color:#00b4d8;margin-bottom:6px;">${slideWord} ${idx + 1} • ${s.badge || ''}</div>
        <h2 style="margin:0 0 10px;color:#f8fafc;">${s.title || ''}</h2>
        ${s.summary ? `<p style="color:#cbd5e1;margin:0 0 12px;">${s.summary}</p>` : ''}
        <ul style="${isLtr ? 'padding-left:20px;' : 'padding-right:20px;'}color:#e2e8f0;line-height:1.8;">
          ${(s.bullets || []).map((b) => `<li>${b}</li>`).join('')}
        </ul>
        ${s.formulaBox ? `<div style="margin-top:12px;padding:12px;border-radius:10px;background:rgba(0,180,216,0.12);color:#38bdf8;font-family:monospace;direction:ltr;text-align:center;">${s.formulaBox}</div>` : ''}
        ${s.keyTakeaway ? `<div style="margin-top:12px;padding:10px 14px;border-radius:10px;background:rgba(245,158,11,0.12);color:#fde68a;">${s.keyTakeaway}</div>` : ''}
      </section>`
      )
      .join('');
    return `<!DOCTYPE html><html lang="${langCode === 'en' ? 'en' : (langCode === 'ar' ? 'ar' : (langCode === 'syr' ? 'syr' : 'ku'))}" dir="${isLtr ? 'ltr' : 'rtl'}"><head><meta charset="UTF-8"><title>${payload.presentationTitle || 'Lesson'}</title></head><body style="background:#0a0f1d;color:#f8fafc;font-family:system-ui,sans-serif;padding:24px;max-width:920px;margin:0 auto;direction:${isLtr ? 'ltr' : 'rtl'};"><h1 style="margin:0 0 6px;color:#00b4d8;">${payload.presentationTitle || ''}</h1><p style="margin:0 0 22px;color:#94a3b8;">${payload.presentationSubtitle || ''} • ${payload.teacherName || ''}</p>${slidesHtml}</body></html>`;
  }

  async function handleDirectTeacherContent(config, effectiveKey, effectiveModel) {
    const reqBody = parseRequestJsonBody(config);
    const {
      subject = 'کیمیا',
      grade = '12',
      chapter = 'بەشی ١',
      title = '',
      lang = 'ku_ba',
      questionsCount = 5,
      teacherIdeas = '',
      sourceText = '',
      fileData = '',
      fileType = '',
      teacherName = 'م. حسێن ئەکرەم زێباری',
      model = effectiveModel
    } = reqBody || {};

    let templateConfig = {
      version: 1,
      themeName: 'Royal Dark Presentation',
      primaryColor: '#00b4d8',
      accentColor: '#7209b7',
      backgroundColor: '#0a0f1d',
      slideBackground: '#131b2e',
      textColor: '#f8fafc',
      fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
      brandingText: 'ماڵپەرێ فەرمی یێ مامۆستایان - وانە و پوختەیا پاوەرپۆینت',
      systemPromptInstructions:
        'تۆ مامۆستایەکی شارەزای پرۆگرامی پەروەردەی هەرێمی کوردستانی. وانەکان بە شێوازی سلایدی پاوەرپۆینتی پێشکەوتوو بە زمانی کوردی بە ڕوونی، خاڵبەندی جوان، پێناسە، یاسا و نموونە ئامادە بکە.'
    };
    try {
      const tplResp = await originalFetch('/api/admin/template', { headers: { Accept: 'application/json' } });
      if (tplResp.ok && (tplResp.headers.get('content-type') || '').includes('application/json')) {
        templateConfig = { ...templateConfig, ...(await tplResp.json()) };
      }
    } catch (e) {}

    const numQuestions = Math.min(Math.max(Number(questionsCount) || 5, 1), 100);
    const dialectName =
      lang === 'ku_so'
        ? 'Kurdish Sorani (کوردی سۆرانی)'
        : lang === 'ar'
        ? 'Arabic (العربية)'
        : lang === 'en'
        ? 'English'
        : lang === 'syr'
        ? 'Syriac (ܣܘܪܝܝܐ / السريانية / سریانی)'
        : 'Kurdish Badini (کوردی بادینی / بهديني)';

    const parts = [];
    if (fileData && typeof fileData === 'string') {
      const detectedMime = fileType || (fileData.match(/^data:([^;]+);base64,/)?.[1] || '');
      if (detectedMime && (detectedMime.startsWith('image/') || detectedMime === 'application/pdf')) {
        const cleanBase64 = fileData.replace(/^data:[^;]+;base64,/, '');
        if (cleanBase64) {
          parts.push({
            inlineData: {
              mimeType: detectedMime,
              data: cleanBase64
            }
          });
        }
      }
    }

    const promptText = `
You are an expert curriculum educator and master presentation designer for Kurdistan schools (KRG Ministry of Education).
Generate educational content for the following context:

- Subject: ${subject}
- Grade: Grade ${grade} (پۆلی ${grade})
- Chapter / Topic: ${chapter || 'بابەتی سەرەکی'}
- Title: ${title || `${subject} - وانە و پوختە`}
- Teacher Name: ${teacherName}
- Target Language: ${dialectName} (Please use authentic educational terminology in ${dialectName})
- Number of Multiple-Choice Questions: ${numQuestions}

${teacherIdeas ? `Teacher's specific ideas & directions: "${teacherIdeas}"` : 'Teacher requests automatic curriculum-aligned presentation and high-yield questions.'}
${sourceText ? `Provided study text / notes / document content:\n"""\n${String(sourceText).slice(0, 35000)}\n"""` : ''}

Admin System Guidelines:
${templateConfig.systemPromptInstructions}

Requirements:
1. Create a 5 to 7 slide PowerPoint-style presentation structure.
   - Slide 1 must be the Title/Intro slide with layout "intro".
   - Following slides must cover: Core definitions, Key laws or scientific principles, Practical examples or formulas, and Key Summary & Review.
   - Each slide must have a clear title, a badge tag (e.g., پێناسە, یاسا, نموونە, گرنگ), a short summary banner, and 3-4 bullet points.
   - If applicable to the subject, include "formulaBox" with mathematical/chemical equation (e.g. C = n/V, F = m*a, etc.).
   - Include a golden tip / key takeaway in "keyTakeaway".
   - Suggest a FontAwesome icon name (e.g. "fa-flask", "fa-atom", "fa-calculator", "fa-dna", "fa-lightbulb", "fa-graduation-cap").

2. Create exactly ${numQuestions} modern interactive multiple-choice questions (پرسیارێن هەڵبژارتن) in ${dialectName}:
   - 4 choices per question (A, B, C, D).
   - "correctIndex" (0, 1, 2, or 3).
   - Detailed "explanation" clarifying why that answer is correct and reinforcing the learning point.
   - "difficulty" level: "ئاسان" | "ناوەند" | "پێشکەوتوو".

Return STRICT JSON complying with the requested schema. No markdown formatting outside of JSON.
`;

    parts.push({ text: promptText });

    const geminiPayload = {
      systemInstruction: {
        parts: [
          {
            text: 'You are an educational AI assistant generating structured Kurdish curriculum PowerPoint slides and multiple choice questions.'
          }
        ]
      },
      contents: [{ role: 'user', parts }],
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            presentationTitle: { type: 'STRING' },
            presentationSubtitle: { type: 'STRING' },
            chapter: { type: 'STRING' },
            slides: {
              type: 'ARRAY',
              items: {
                type: 'OBJECT',
                properties: {
                  id: { type: 'INTEGER' },
                  title: { type: 'STRING' },
                  badge: { type: 'STRING' },
                  layout: { type: 'STRING' },
                  summary: { type: 'STRING' },
                  bullets: {
                    type: 'ARRAY',
                    items: { type: 'STRING' }
                  },
                  formulaBox: { type: 'STRING' },
                  keyTakeaway: { type: 'STRING' },
                  icon: { type: 'STRING' }
                },
                required: ['id', 'title', 'bullets']
              }
            },
            quizzes: {
              type: 'ARRAY',
              items: {
                type: 'OBJECT',
                properties: {
                  question: { type: 'STRING' },
                  options: {
                    type: 'ARRAY',
                    items: { type: 'STRING' }
                  },
                  correctIndex: { type: 'INTEGER' },
                  explanation: { type: 'STRING' },
                  chapter: { type: 'STRING' },
                  difficulty: { type: 'STRING' }
                },
                required: ['question', 'options', 'correctIndex', 'explanation']
              }
            }
          },
          required: ['presentationTitle', 'slides', 'quizzes']
        }
      }
    };

    try {
      const { resp, modelUsed } = await callGeminiRestDirect({
        model: normalizeGeminiModel(model || effectiveModel),
        action: 'generateContent',
        payload: geminiPayload,
        apiKey: effectiveKey
      });
      const data = await resp.json();
      const rawText = (data?.candidates?.[0]?.content?.parts || [])
        .map((p) => p?.text || '')
        .join('')
        .trim();
      const parsedData = extractJsonFromText(rawText);

      const presentationPayload = {
        presentationTitle: parsedData.presentationTitle || title || `${subject} - وانە و پوختە`,
        presentationSubtitle: parsedData.presentationSubtitle || chapter,
        grade: String(grade),
        subject,
        teacherName,
        chapter: parsedData.chapter || chapter,
        lang,
        themeConfig: templateConfig,
        slides: Array.isArray(parsedData.slides) ? parsedData.slides : []
      };
      const fullHtmlPresentation = buildFallbackPresentationHtml(presentationPayload);

      return jsonResponse({
        success: true,
        presentationTitle: presentationPayload.presentationTitle,
        presentationSubtitle: presentationPayload.presentationSubtitle,
        chapter: presentationPayload.chapter,
        slides: presentationPayload.slides,
        quizzes: Array.isArray(parsedData.quizzes) ? parsedData.quizzes : [],
        htmlContent: fullHtmlPresentation,
        templateConfig,
        modelUsed,
        directClientFallback: true
      });
    } catch (err) {
      return jsonResponse(
        {
          success: false,
          error: formatDirectGeminiError(err),
          rawError: err.message
        },
        err.status >= 400 && err.status < 600 ? err.status : 500
      );
    }
  }

  async function handleDirectGeminiFallback(url, config, effectiveKey, effectiveModel) {
    if (!effectiveKey) {
      return jsonResponse(
        {
          success: false,
          error: 'کلیلێ تایبەتێ Gemini API نەهاتیە دانان. تکایە د پڕۆفایلێ خۆ دا (ڕێکخستنێن تایبەت) کلیلێ خۆ بنڤیسە.'
        },
        401
      );
    }
    if (url.includes('/api/gemini/generate-study-items')) {
      return handleDirectStudyItems(config, effectiveKey, effectiveModel);
    }
    if (url.includes('/api/gemini/generate-teacher-content')) {
      return handleDirectTeacherContent(config, effectiveKey, effectiveModel);
    }
    if (/\/api\/gemini\/v1beta\/models\//i.test(url)) {
      return handleDirectV1BetaProxy(url, config, effectiveKey, effectiveModel);
    }
    return jsonResponse({ success: false, error: 'Unsupported Gemini endpoint.' }, 404);
  }

  global.fetch = async function (resource, config = {}) {
    let url = typeof resource === 'string' ? resource : (resource && resource.url ? resource.url : '');
    const userKey = getUserApiKey();
    const userModel = getUserGeminiModel();

    if (url.includes('/api/gemini/')) {
      const headerKey = cleanKey(getHeaderValue(config && config.headers, 'x-custom-key'));
      const headerModel = getHeaderValue(config && config.headers, 'x-gemini-model');
      const effectiveKey = headerKey || userKey;
      const effectiveModel = normalizeGeminiModel(headerModel || userModel);

      // Handle /api/gemini/status with server detection
      if (url.includes('/api/gemini/status')) {
        if (!serverProxyUnavailable) {
          try {
            const statusResp = await originalFetch(resource, config);
            const ct = (statusResp.headers.get('content-type') || '').toLowerCase();
            if (statusResp.ok && ct.includes('application/json')) {
              const statusJson = await statusResp.clone().json().catch(() => null);
              if (statusJson && typeof statusJson.ready === 'boolean') {
                return statusResp;
              }
            }
          } catch (e) {}
          serverProxyUnavailable = true;
        }
        return jsonResponse({
          success: Boolean(effectiveKey),
          ready: Boolean(effectiveKey),
          serverProxy: false,
          directClientFallback: true,
          model: effectiveModel
        });
      }

      // If we already know Express /api/gemini/* backend is absent (e.g. static Cloudflare Pages) and user has a custom key, execute direct Gemini call immediately
      if (serverProxyUnavailable && effectiveKey) {
        return handleDirectGeminiFallback(url, config, effectiveKey, effectiveModel);
      }

      const extraHeaders = { 'x-gemini-model': effectiveModel };
      if (effectiveKey) {
        extraHeaders['x-custom-key'] = effectiveKey;
      }

      if (/\/api\/gemini\/v1beta\/models\/[^:/?]+/.test(url)) {
        url = url.replace(/(\/api\/gemini\/v1beta\/models\/)[^:/?]+/, '$1' + encodeURIComponent(effectiveModel));
        if (typeof resource === 'string') {
          resource = url;
        }
      }

      let serverConfig;
      if (config && config.headers instanceof Headers) {
        const merged = new Headers(config.headers);
        Object.keys(extraHeaders).forEach((k) => {
          if (!merged.has(k)) merged.set(k, extraHeaders[k]);
        });
        serverConfig = { ...config, headers: merged };
      } else {
        serverConfig = {
          ...config,
          headers: {
            ...extraHeaders,
            ...(config.headers || {})
          }
        };
      }

      try {
        const resp = await originalFetch(resource, serverConfig);
        const contentType = (resp.headers.get('content-type') || '').toLowerCase();
        const isJsonOrStream = contentType.includes('application/json') || contentType.includes('text/event-stream');
        const isBackendMissing =
          resp.status === 405 ||
          !isJsonOrStream ||
          (resp.status === 404 && !isJsonOrStream);

        if (isBackendMissing) {
          serverProxyUnavailable = true;
          return handleDirectGeminiFallback(url, config, effectiveKey, effectiveModel);
        }

        // Also handle Express returning 500 "GEMINI_API_KEY is not configured" if user actually has a custom key
        if (!resp.ok && effectiveKey && contentType.includes('application/json')) {
          const errClone = await resp.clone().json().catch(() => null);
          const errMsg = String((errClone && (errClone.error?.message || errClone.error)) || '');
          if (resp.status === 500 && /GEMINI_API_KEY is not configured/i.test(errMsg)) {
            return handleDirectGeminiFallback(url, config, effectiveKey, effectiveModel);
          }
        }

        return resp;
      } catch (networkErr) {
        serverProxyUnavailable = true;
        return handleDirectGeminiFallback(url, config, effectiveKey, effectiveModel);
      }
    }

    if (url.includes('generativelanguage.googleapis.com')) {
      const effectiveDirectKey = cleanKey(getHeaderValue(config && config.headers, 'x-custom-key')) || userKey;
      try {
        const newUrl = new URL(url);
        if (effectiveDirectKey && !newUrl.searchParams.get('key')) {
          newUrl.searchParams.set('key', effectiveDirectKey);
        }
        // Strip custom proxy headers that break Google API CORS preflight
        let cleanedConfig = config;
        if (config && config.headers) {
          const cleanHeaders = {};
          if (typeof Headers !== 'undefined' && config.headers instanceof Headers) {
            config.headers.forEach((v, k) => {
              const lk = k.toLowerCase();
              if (lk !== 'x-custom-key' && lk !== 'x-gemini-model') cleanHeaders[k] = v;
            });
          } else if (typeof config.headers === 'object') {
            Object.keys(config.headers).forEach((k) => {
              const lk = k.toLowerCase();
              if (lk !== 'x-custom-key' && lk !== 'x-gemini-model') cleanHeaders[k] = config.headers[k];
            });
          }
          cleanedConfig = { ...config, headers: cleanHeaders };
        }
        return originalFetch(newUrl.toString(), cleanedConfig);
      } catch (e) {}
    }

    return originalFetch(resource, config);
  };

  document.addEventListener('DOMContentLoaded', () => {
    const existingKey = getUserApiKey();
    if (existingKey) syncKeyToStorage(existingKey);
    const existingModel = getUserGeminiModel();
    if (existingModel) syncModelToStorage(existingModel);
  });

  setInterval(() => {
    const userKey = getUserApiKey();
    if (!userKey) return;

    document.querySelectorAll('iframe').forEach((iframe) => {
      try {
        if (iframe.contentWindow) {
          iframe.contentWindow.postMessage({ type: 'SET_API_KEY', apiKey: userKey }, '*');
        }
        const doc = iframe.contentDocument || (iframe.contentWindow && iframe.contentWindow.document);
        if (doc) {
          ['ak', 'cbk', 'gk', 'gk2'].forEach((id) => {
            const el = doc.getElementById(id);
            if (el && !el.value) {
              el.value = userKey;
              el.dispatchEvent(new Event('input', { bubbles: true }));
              el.dispatchEvent(new Event('change', { bubbles: true }));
            }
          });
          doc.querySelectorAll('input').forEach((inp) => {
            if (inp.placeholder && inp.placeholder.includes('AIza') && !inp.value) {
              inp.value = userKey;
              inp.dispatchEvent(new Event('input', { bubbles: true }));
              inp.dispatchEvent(new Event('change', { bubbles: true }));
            }
          });
        }
      } catch (e) {}
    });
  }, 600);
})(window);
