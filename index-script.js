// =========================================================================
// Homepage Controller (UPDATED)
// Manages:
// 1. All 13 Grades (KG to 12) & Student Chosen Grades Filter
// 2. Student Grade Onboarding Modal (Automatic on first entry)
// 3. Settings Modal (بەشێ ڕێکخستن) for changing followed grades & language
// 4. Role Selection (Student vs Teacher vs Super Admin)
// 5. Strict Language Matching for Content and Teachers
// =========================================================================

document.addEventListener('DOMContentLoaded', () => {
    const dataStore = window.EducationalData;
    const gradesConfig = window.GRADES_CONFIG;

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
    window.getAuthHeaders = getAuthHeaders;

    const tr = (key, fallback) => (typeof window.t === 'function' ? window.t(key) : (fallback || key));
    const normLang = (val, fb = 'ku_ba') => {
        if (typeof window.normalizeLangCode === 'function') return window.normalizeLangCode(val, fb);
        if (dataStore && typeof dataStore.normalizeLangCode === 'function') return dataStore.normalizeLangCode(val, fb);
        return val || fb;
    };
    const activeLangCode = () => normLang(dataStore.getActiveLanguage(), 'ku_ba');
    const msg5 = (map) => {
        const l = activeLangCode();
        return (map && (map[l] || map.ku_ba)) || '';
    };
    const locSys = (val) => (typeof window.localizeSystemValue === 'function' ? window.localizeSystemValue(val, activeLangCode()) : String(val || ''));
    const locSubj = (val) => (typeof window.localizeSubjectName === 'function' ? window.localizeSubjectName(val, activeLangCode()) : String(val || ''));
    const locUniv = (val) => (typeof window.localizeUniversityText === 'function' ? window.localizeUniversityText(val, activeLangCode()) : String(val || ''));
    const langText = (code) => {
        if (typeof window.getLanguageLabelText === 'function') return window.getLanguageLabelText(code);
        if (dataStore && typeof dataStore.getLanguageLabel === 'function') return dataStore.getLanguageLabel(code);
        return code;
    };
    const localGradeName = (gradeId, fallbackName) => {
        const lang = dataStore.getActiveLanguage();
        if (dataStore && typeof dataStore.getLocalizedGradeName === 'function') {
            return dataStore.getLocalizedGradeName(gradeId, lang);
        }
        return fallbackName || String(gradeId);
    };

    // Elements
    const gradesContainer = document.getElementById('grades-grid-container');
    const filterButtons = document.querySelectorAll('.g-filter-btn');
    const totalVisibleGradesCount = document.getElementById('total-visible-grades-count');

    // Followed Grades Banner
    const followedBanner = document.getElementById('followed-grades-banner');
    const followedGradesNames = document.getElementById('followed-grades-names');
    const editFollowedBtn = document.getElementById('edit-followed-grades-btn');
    const showAllGradesToggle = document.getElementById('show-all-grades-toggle');

    // Container and Auth Gate
    const authGateScreen = document.getElementById('auth-gate-screen');
    const mainAppContainer = document.getElementById('main-app-container');
    const profileSetupModal = document.getElementById('profile-setup-modal');

    // Role Indicator & Personalized Profile Elements
    const homeRoleBadge = document.getElementById('home-role-badge');
    const homeRoleText = document.getElementById('home-role-text');
    const homeTeacherLink = document.getElementById('home-teacher-link');
    const homeTopbarTeacherBtn = document.getElementById('home-topbar-teacher-btn');
    const homeAdminLink = document.getElementById('home-admin-link');
    const homeLangIndicator = document.getElementById('home-lang-indicator');
    const openRoleSelectorBtn = document.getElementById('open-role-selector-btn');
    const topUserAvatar = document.getElementById('top-user-avatar');
    const topUserName = document.getElementById('top-user-name');
    const topUserBio = document.getElementById('top-user-bio');
    const topUserSocialIcons = document.getElementById('top-user-social-icons');
    const personalizedUserCard = document.getElementById('personalized-user-card');
    const editMyProfileBtn = document.getElementById('edit-my-profile-btn');
    const homePublicProfileLink = document.getElementById('home-public-profile-link');
    const homeCopyProfileLinkBtn = document.getElementById('home-copy-profile-link-btn');
    const btnTopSignout = document.getElementById('btn-top-signout');
    const pendingTeacherVerifyBtn = document.getElementById('pending-teacher-verify-btn');

    // Cloudflare Quick Compose & Feed Elements (declared early to prevent TDZ ReferenceErrors)
    const cfHomeGrid = document.getElementById('cf-home-lessons-grid');
    const cfHomeStatus = document.getElementById('cf-home-lessons-status');
    const cfHomeGradeFilter = document.getElementById('cf-home-grade-filter');
    const cfHomeSearch = document.getElementById('cf-home-search');
    const cfHomeRefreshBtn = document.getElementById('cf-home-refresh-btn');
    const cfTypeFilterBtns = document.querySelectorAll('#cf-home-type-filters .g-filter-btn');
    const cfBookmarksCountEl = document.getElementById('cf-bookmarks-count');
    const cfComposeGuestBanner = document.getElementById('cf-compose-guest-banner');
    const cfQuickComposeBox = document.getElementById('cf-quick-compose-box');
    const cfComposeSummaryLabel = document.getElementById('cf-compose-summary-label');
    const cfQuickComposeForm = document.getElementById('cf-quick-compose-form');
    const cfPostTitleInput = document.getElementById('cf-post-title');
    const cfPostGradeSelect = document.getElementById('cf-post-grade');
    const cfPostContentInput = document.getElementById('cf-post-content');
    const cfPostFileInput = document.getElementById('cf-post-file');
    const cfPostFileLabel = document.getElementById('cf-post-file-label');
    const cfPostSubmitBtn = document.getElementById('cf-post-submit-btn');
    const cfQuickPostError = document.getElementById('cf-quick-post-error');
    const cfBannerLoginBtn = document.getElementById('cf-banner-login-btn');
    const cfBannerRegisterBtn = document.getElementById('cf-banner-register-btn');
    const cfStudentPostsBanner = document.getElementById('cf-student-posts-banner');
    const cfFilterMineBtn = document.getElementById('cf-filter-mine-btn');

    // Modals
    const roleModal = document.getElementById('role-selection-modal');
    const closeRoleModalBtn = document.getElementById('close-role-modal-btn');
    const chooseStudentBtn = document.getElementById('choose-student-btn');
    const chooseTeacherBtn = document.getElementById('choose-teacher-btn');
    const chooseAdminBtn = document.getElementById('choose-admin-btn');

    // Student Onboarding Modal
    const studentGradesModal = document.getElementById('student-grades-modal');
    const onboardGradesGrid = document.getElementById('onboard-grades-grid');
    const saveStudentGradesBtn = document.getElementById('save-student-grades-btn');
    const presetGradesBtns = document.querySelectorAll('.preset-grades-btn');

    // Settings Modal (بەشێ ڕێکخستن)
    const settingsModal = document.getElementById('settings-modal');
    const settingsToggleBtn = document.getElementById('settings-toggle-btn');
    const openSettingsBtn = document.getElementById('open-settings-btn');
    const closeSettingsBtn = document.getElementById('close-settings-btn');
    const settingsGradesGrid = document.getElementById('settings-grades-grid');
    const saveAllSettingsBtn = document.getElementById('save-all-settings-btn');
    const settingsCheckAllBtn = document.getElementById('settings-check-all-btn');
    const settingsCheckHighBtn = document.getElementById('settings-check-high-btn');
    const setLightThemeBtn = document.getElementById('set-light-theme-btn');
    const setDarkThemeBtn = document.getElementById('set-dark-theme-btn');

    // Teacher Register Modal
    const teacherRegModal = document.getElementById('teacher-register-modal');
    const closeTeacherRegBtn = document.getElementById('close-teacher-reg-btn');
    const teacherRegForm = document.getElementById('teacher-register-form');

    // Admin Fast Login
    const loginModal = document.getElementById('login-modal');
    const adminLoginTrigger = document.getElementById('admin-login-trigger');
    const fastAdminAuthBtn = document.getElementById('fast-admin-auth-btn');

    let currentLevelFilter = 'all';
    let isShowingAllTemporarily = false;

    const homeMenuToggleBtn = document.getElementById('home-menu-toggle-btn');
    const homeActionsDrawer = document.getElementById('home-actions-drawer');
    const roleStatusBarEl = document.getElementById('role-status-bar');

    function setHomeDrawerOpen(isOpen) {
        if (!homeActionsDrawer || !homeMenuToggleBtn) return;
        homeActionsDrawer.style.display = isOpen ? 'flex' : 'none';
        homeMenuToggleBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        homeMenuToggleBtn.innerHTML = isOpen
            ? '<i class="fas fa-times"></i>'
            : '<i class="fas fa-bars"></i>';
    }

    if (homeMenuToggleBtn && homeActionsDrawer) {
        homeMenuToggleBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const isOpen = homeActionsDrawer.style.display === 'flex';
            setHomeDrawerOpen(!isOpen);
        });

        document.addEventListener('click', (e) => {
            if (homeActionsDrawer.style.display === 'flex' && roleStatusBarEl && !roleStatusBarEl.contains(e.target)) {
                setHomeDrawerOpen(false);
            }
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && homeActionsDrawer.style.display === 'flex') {
                setHomeDrawerOpen(false);
            }
        });

        [editMyProfileBtn, openSettingsBtn, editFollowedBtn, btnTopSignout].forEach(btn => {
            if (btn) btn.addEventListener('click', () => setHomeDrawerOpen(false));
        });
    }

    // ==========================================
    // 1. POPULATE ONBOARDING & SETTINGS CHECKBOXES
    // ==========================================
    // ==========================================
    // بەشێ خواندنا زانکۆیێ (My Department) — هەمان کلیل د university.html دا
    // ==========================================
    const DEPT_KEY = 'app_learn_student_departments';
    function getMyDepts() {
        try {
            const a = JSON.parse(localStorage.getItem(DEPT_KEY) || '[]');
            return Array.isArray(a) ? a : [];
        } catch (e) { return []; }
    }
    function setMyDepts(arr) {
        try { localStorage.setItem(DEPT_KEY, JSON.stringify(arr)); } catch (e) {}
        try {
            if (window.CloudflareLessons && window.CloudflareLessons.getCurrentUser && window.CloudflareLessons.getCurrentUser()) {
                window.CloudflareLessons.saveUserSettingsToServer({ departments: arr });
            }
        } catch (e) {}
    }
    function deptBlockPrefixFor(containerEl) {
        return containerEl && containerEl.id === 'settings-grades-grid' ? 'settings' : 'onboard';
    }
    const SUDP_UI = {
        ku_ba: {
            selectedDept: 'بەشێ هەلبژارتی:', change: 'گۆڕین', univFallback: 'زانکۆ',
            backToUnis: 'زڤڕین بۆ ١٦ زانکۆیان', deptCount: (n) => `(${n} بەش)`,
            searchDept: 'ل ناڤێ بەشی یان کۆلێژێ بگەڕە...', noDept: 'چ بەش نەهاتنە دیتن.',
            stageUnit: 'مەرحەلە', all: (n) => `هەموو (${n})`, genUnis: 'زانکۆ گشتییەکان',
            polyUnis: 'پۆلیتەکنیک / پەیمانگا', searchUni: 'ل ناڤێ زانکۆ یان بەشەکی بگەڕە (نموونە: دهۆک، پزیشکی)...',
            noUni: 'چ زانکۆ نەهاتنە دیتن.', pubUni: 'زانکۆیا گشتی', polyLabel: 'پۆلیتەکنیک',
            deptsCount: (n) => `${n} بەش و کۆلێژ`, viewDepts: 'بینینا بەشان',
            matchingDepts: (n) => `بەشێن گونجای (${n}):`,
            otherDepts: 'بەشێن دی', pickPlaceholder: '— بەشێ خۆ هەلبژێرە —',
            errPickDept: 'تکایە ئێکەم جار زانکۆیەکێ هەلبژێرە و پاش بەشێ خواندنا خۆ دیار بکە.'
        },
        ku_so: {
            selectedDept: 'بەشی هەڵبژێردراو:', change: 'گۆڕین', univFallback: 'زانکۆ',
            backToUnis: 'گەڕانەوە بۆ ١٦ زانکۆکە', deptCount: (n) => `(${n} بەش)`,
            searchDept: 'بۆ ناوی بەش یان کۆلێژ بگەڕێ...', noDept: 'هیچ بەشێک نەدۆزرایەوە.',
            stageUnit: 'قۆناغ', all: (n) => `هەموو (${n})`, genUnis: 'زانکۆ گشتییەکان',
            polyUnis: 'پۆلیتەکنیک / پەیمانگا', searchUni: 'بۆ ناوی زانکۆ یان بەشێک بگەڕێ (نموونە: دهۆک، پزیشکی)...',
            noUni: 'هیچ زانکۆیەک نەدۆزرایەوە.', pubUni: 'زانکۆی گشتی', polyLabel: 'پۆلیتەکنیک',
            deptsCount: (n) => `${n} بەش و کۆلێژ`, viewDepts: 'بینینی بەشەکان',
            matchingDepts: (n) => `بەشە گونجاوەکان (${n}):`,
            otherDepts: 'بەشەکانی تر', pickPlaceholder: '— بەشەکەت هەڵبژێرە —',
            errPickDept: 'تکایە سەرەتا زانکۆیەک هەڵبژێرە و پاشان بەشی خوێندنەکەت دیاری بکە.'
        },
        ar: {
            selectedDept: 'القسم المختار:', change: 'تغيير', univFallback: 'جامعة',
            backToUnis: 'العودة إلى 16 جامعة', deptCount: (n) => `(${n} قسم)`,
            searchDept: 'ابحث عن اسم القسم أو الكلية...', noDept: 'لم يتم العثور على أقسام.',
            stageUnit: 'مرحلة', all: (n) => `الكل (${n})`, genUnis: 'الجامعات العامة',
            polyUnis: 'التقنية / المعاهد', searchUni: 'ابحث عن جامعة أو قسم (مثال: دهوك، طب)...',
            noUni: 'لم يتم العثور على جامعات.', pubUni: 'جامعة عامة', polyLabel: 'تقنية',
            deptsCount: (n) => `${n} قسم وكلية`, viewDepts: 'عرض الأقسام',
            matchingDepts: (n) => `الأقسام المطابقة (${n}):`,
            otherDepts: 'أقسام أخرى', pickPlaceholder: '— اختر قسمك —',
            errPickDept: 'يرجى اختيار الجامعة أولاً ثم تحديد قسمك الدراسي.'
        },
        en: {
            selectedDept: 'Selected Dept:', change: 'Change', univFallback: 'University',
            backToUnis: 'Back to 16 Universities', deptCount: (n) => `(${n} depts)`,
            searchDept: 'Search department or college...', noDept: 'No departments found.',
            stageUnit: 'stages', all: (n) => `All (${n})`, genUnis: 'Public Universities',
            polyUnis: 'Polytechnic / Institutes', searchUni: 'Search university or department...',
            noUni: 'No universities found.', pubUni: 'Public University', polyLabel: 'Polytechnic',
            deptsCount: (n) => `${n} departments`, viewDepts: 'View Depts',
            matchingDepts: (n) => `Matching Departments (${n}):`,
            otherDepts: 'Other Departments', pickPlaceholder: '— Select your department —',
            errPickDept: 'Please select a university first, then choose your department.'
        },
        syr: {
            selectedDept: 'ܦܠܓܐ ܓܒܝܐ:', change: 'ܫܘܚܠܦܐ', univFallback: 'ܒܝܬ ܨܘܒܐ',
            backToUnis: 'ܕܥܪܐ ܠـ 16 ܒܝܬ ܨܘܒ̈ܐ', deptCount: (n) => `(${n} ܦܠܓ̈ܐ)`,
            searchDept: 'ܒܨܝ ܥܠ ܫܡܐ ܕܦܠܓܐ ܐܘ ܟܘܠܝܓܝܐ...', noDept: 'ܠܐ ܐܫܬܟܚܘ ܦܠܓ̈ܐ.',
            stageUnit: 'ܡܪ̈ܚܠܐ', all: (n) => `ܟܠ (${n})`, genUnis: 'ܒܝܬ ܨܘܒ̈ܐ ܓܘܢܝ̈ܐ',
            polyUnis: 'ܦܘܠܝܬܟܢܝܟ / ܡܥܗܕ̈ܐ', searchUni: 'ܒܨܝ ܥܠ ܒܝܬ ܨܘܒܐ ܐܘ ܦܠܓܐ...',
            noUni: 'ܠܐ ܐܫܬܟܚܘ ܒܝܬ ܨܘܒ̈ܐ.', pubUni: 'ܒܝܬ ܨܘܒܐ ܓܘܢܝܐ', polyLabel: 'ܦܘܠܝܬܟܢܝܟ',
            deptsCount: (n) => `${n} ܦܠܓ̈ܐ ܘܟܘܠܝܓܝ̈ܐ`, viewDepts: 'ܚܙܝܐ ܕܦܠܓ̈ܐ',
            matchingDepts: (n) => `ܦܠܓ̈ܐ ܠܚܝܡ̈ܐ (${n}):`,
            otherDepts: 'ܦܠܓ̈ܐ ܐܚܪ̈ܢܐ', pickPlaceholder: '— ܓܒܝ ܦܠܓܟ —',
            errPickDept: 'ܒܒܥܘ ܓܒܝ ܒܝܬ ܨܘܒܐ ܩܕܡܐܝܬ ܘܒܬܪܟܢ ܦܠܓܐ ܕܝܘܠܦܢܟ.'
        }
    };
    const studentDeptPickerState = {};
    function renderStudentUnivDeptPicker(prefix) {
        const host = document.getElementById(prefix + '-univ-dept-picker');
        const sel = document.getElementById(prefix + '-dept-select');
        if (!host) return;
        const lang = activeLangCode();
        const ui = SUDP_UI[lang] || SUDP_UI.ku_ba;

        const allUnis = (typeof dataStore.getUniversities === 'function')
            ? dataStore.getUniversities('all')
            : (Array.isArray(window.UNIVERSITY_INSTITUTIONS) ? window.UNIVERSITY_INSTITUTIONS : []);
        const allDepts = (typeof dataStore.getUniversityDepartments === 'function')
            ? dataStore.getUniversityDepartments()
            : (Array.isArray(window.UNIVERSITY_DEPARTMENTS) ? window.UNIVERSITY_DEPARTMENTS : []);

        const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const currentSelectedId = (sel && sel.value) || (studentDeptPickerState[prefix] && studentDeptPickerState[prefix].selectedDeptId) || '';
        const savedUnivGlobal = (typeof dataStore.getStudentUnivSelection === 'function') ? (dataStore.getStudentUnivSelection() || {}) : {};
        const initialStage = (savedUnivGlobal && savedUnivGlobal.deptId === currentSelectedId) ? (savedUnivGlobal.stage || '') : '';
        const st = studentDeptPickerState[prefix] || (studentDeptPickerState[prefix] = {
            step: 'universities',
            uniId: '',
            catFilter: 'all',
            search: '',
            selectedDeptId: currentSelectedId,
            selectedStage: initialStage
        });
        if (currentSelectedId && !st.selectedDeptId) st.selectedDeptId = currentSelectedId;
        if (st.selectedStage === undefined) st.selectedStage = initialStage;

        const selectedDeptObj = st.selectedDeptId
            ? ((typeof dataStore.getUniversityDepartmentById === 'function'
                ? dataStore.getUniversityDepartmentById(st.selectedDeptId)
                : null) || allDepts.find(d => String(d.id) === String(st.selectedDeptId)))
            : null;

        const stagePickWord = lang === 'en' ? 'Stage' : (lang === 'ku_so' ? 'قۆناغی' : (lang === 'ar' ? 'المرحلة' : (lang === 'syr' ? 'ܡܪܚܠܐ' : 'مەرحەلا')));
        const allStagesWord = lang === 'en' ? 'All Stages' : (lang === 'ku_so' ? 'هەموو قۆناغەکان' : (lang === 'ar' ? 'كل المراحل' : (lang === 'syr' ? 'ܟܠ ܡܪ̈ܚܠܐ' : 'هەمی مەرحەلە')));
        const univStageCount = selectedDeptObj
            ? ((typeof dataStore.getDepartmentStageCount === 'function')
                ? dataStore.getDepartmentStageCount(selectedDeptObj.id)
                : Number(selectedDeptObj.durationYears || 4))
            : 0;
        const univStageBarHtml = (selectedDeptObj && univStageCount > 0)
            ? `<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:6px;padding-top:6px;border-top:1px dashed rgba(16,185,129,0.28);width:100%;">
                    <button type="button" class="sudp-stage-pill" data-stage="" style="padding:4px 9px;border-radius:8px;border:1px solid ${!st.selectedStage ? '#10b981' : 'var(--border-color)'};background:${!st.selectedStage ? '#10b981' : 'var(--surface-color)'};color:${!st.selectedStage ? '#fff' : 'var(--primary-text)'};font-family:inherit;font-size:0.72rem;font-weight:800;cursor:pointer;">${esc(allStagesWord)}</button>
                    ${Array.from({ length: univStageCount }, (_, idx) => {
                        const sNum = String(idx + 1);
                        const active = String(st.selectedStage || '') === sNum;
                        return `<button type="button" class="sudp-stage-pill" data-stage="${sNum}" style="padding:4px 9px;border-radius:8px;border:1px solid ${active ? '#2563eb' : 'var(--border-color)'};background:${active ? '#2563eb' : 'var(--surface-color)'};color:${active ? '#fff' : 'var(--primary-text)'};font-family:inherit;font-size:0.72rem;font-weight:800;cursor:pointer;">${esc(stagePickWord)} ${sNum}</button>`;
                    }).join('')}
               </div>`
            : '';

        const selectedPillHtml = selectedDeptObj
            ? `<div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; padding:8px 10px; border-radius:10px; background:rgba(16,185,129,0.12); border:1px solid rgba(16,185,129,0.4); margin-bottom:10px; font-size:0.8rem;">
                    <span style="font-weight:800; color:#10b981;">
                        <i class="fas fa-check-circle"></i> ${esc(ui.selectedDept)} ${esc((selectedDeptObj.universityName ? locUniv(selectedDeptObj.universityName) + ' • ' : '') + locUniv(selectedDeptObj.deptName || selectedDeptObj.nameKu))}
                    </span>
                    ${st.step === 'universities' && selectedDeptObj.universityId ? `<button type="button" class="sudp-jump-uni-btn" data-uni="${esc(selectedDeptObj.universityId)}" style="background:none; border:1px solid rgba(16,185,129,0.45); color:#10b981; border-radius:8px; padding:3px 8px; font-family:inherit; font-size:0.74rem; font-weight:700; cursor:pointer;">${esc(ui.change)}</button>` : ''}
                    ${univStageBarHtml}
               </div>`
            : '';

        if (st.step === 'departments' && st.uniId) {
            const activeUni = allUnis.find(u => String(u.id) === String(st.uniId)) || { id: st.uniId, nameKu: ui.univFallback, color: '#7c3aed' };
            const uniDepts = allDepts.filter(d => String(d.universityId) === String(activeUni.id));
            const q = st.search.trim().toLowerCase();
            const filteredDepts = q
                ? uniDepts.filter(d =>
                    String(d.deptName || '').toLowerCase().includes(q) ||
                    String(d.nameKu || '').toLowerCase().includes(q) ||
                    locUniv(d.deptName || d.nameKu || '').toLowerCase().includes(q) ||
                    String(d.collegeName || '').toLowerCase().includes(q) ||
                    String(d.code || '').includes(q)
                )
                : uniDepts;

            host.innerHTML = `
                ${selectedPillHtml}
                <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
                    <button type="button" class="sudp-back-unis" style="display:inline-flex; align-items:center; gap:6px; padding:6px 11px; border-radius:9px; border:1px solid var(--border-color); background:var(--surface-color); color:var(--primary-text); font-family:inherit; font-size:0.78rem; font-weight:800; cursor:pointer;">
                        <i class="fas fa-arrow-right"></i> ${esc(ui.backToUnis)}
                    </button>
                    <span style="font-size:0.8rem; font-weight:800; color:#7c3aed;">
                        ${esc(locUniv(activeUni.nameKu))} ${esc(ui.deptCount(uniDepts.length))}
                    </span>
                </div>
                <input type="search" class="sudp-search-input" value="${esc(st.search)}" placeholder="${esc(ui.searchDept)}" style="width:100%; padding:8px 11px; border-radius:10px; border:1px solid var(--border-color); background:var(--surface-color); color:var(--primary-text); font-family:inherit; font-size:0.82rem; margin-bottom:8px; box-sizing:border-box;">
                <div style="max-height:270px; overflow-y:auto; display:grid; grid-template-columns:repeat(auto-fill, minmax(185px, 1fr)); gap:8px; padding:2px;">
                    ${filteredDepts.length === 0
                        ? `<div style="grid-column:1 / -1; text-align:center; padding:18px; font-size:0.82rem; color:var(--secondary-text);">${esc(ui.noDept)}</div>`
                        : filteredDepts.map(d => {
                            const isSelected = String(st.selectedDeptId) === String(d.id);
                            const stCount = (typeof dataStore.getDepartmentStageCount === 'function')
                                ? dataStore.getDepartmentStageCount(d.id)
                                : Number(d.durationYears || 4);
                            return `
                                <button type="button" class="sudp-dept-card" data-dept-id="${esc(d.id)}" style="text-align:start; padding:10px 11px; border-radius:12px; border:1.5px solid ${isSelected ? '#10b981' : 'var(--border-color)'}; background:${isSelected ? 'rgba(16,185,129,0.12)' : 'var(--surface-color)'}; color:var(--primary-text); font-family:inherit; cursor:pointer; display:flex; flex-direction:column; gap:4px; transition:all 0.15s;">
                                    <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:6px;">
                                        <span style="font-weight:800; font-size:0.83rem; line-height:1.35;">${esc(locUniv(d.deptName || d.nameKu))}</span>
                                        ${isSelected ? '<i class="fas fa-check-circle" style="color:#10b981; flex-shrink:0;"></i>' : ''}
                                    </div>
                                    ${d.collegeName ? `<span style="font-size:0.72rem; color:var(--secondary-text);">${esc(locUniv(d.collegeName))}</span>` : ''}
                                    <div style="display:flex; justify-content:space-between; align-items:center; margin-top:2px; font-size:0.7rem; color:#7c3aed; font-weight:700;">
                                        <span>${stCount} ${esc(ui.stageUnit)}</span>
                                        <span>${d.code ? '#' + esc(d.code) : ''}</span>
                                    </div>
                                </button>
                            `;
                        }).join('')}
                </div>
            `;
        } else {
            const q = st.search.trim().toLowerCase();
            let filteredUnis = allUnis;
            if (st.catFilter === 'university') filteredUnis = filteredUnis.filter(u => u.category !== 'polytechnic');
            else if (st.catFilter === 'polytechnic') filteredUnis = filteredUnis.filter(u => u.category === 'polytechnic');

            if (q) {
                const matchingUniIds = new Set(
                    allDepts
                        .filter(d =>
                            String(d.deptName || '').toLowerCase().includes(q) ||
                            String(d.nameKu || '').toLowerCase().includes(q) ||
                            locUniv(d.deptName || d.nameKu || '').toLowerCase().includes(q) ||
                            String(d.collegeName || '').toLowerCase().includes(q) ||
                            String(d.universityName || '').toLowerCase().includes(q)
                        )
                        .map(d => String(d.universityId))
                );
                filteredUnis = filteredUnis.filter(u =>
                    String(u.nameKu || '').toLowerCase().includes(q) ||
                    locUniv(u.nameKu || '').toLowerCase().includes(q) ||
                    String(u.cityKu || '').toLowerCase().includes(q) ||
                    matchingUniIds.has(String(u.id))
                );
            }

            const matchingDirectDepts = q.length >= 2
                ? allDepts.filter(d =>
                    String(d.deptName || '').toLowerCase().includes(q) ||
                    String(d.nameKu || '').toLowerCase().includes(q) ||
                    locUniv(d.deptName || d.nameKu || '').toLowerCase().includes(q) ||
                    String(d.collegeName || '').toLowerCase().includes(q)
                ).slice(0, 18)
                : [];

            host.innerHTML = `
                ${selectedPillHtml}
                <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:8px;">
                    <button type="button" class="sudp-cat-btn" data-cat="all" style="padding:5px 10px; border-radius:9px; border:1px solid ${st.catFilter === 'all' ? '#2563eb' : 'var(--border-color)'}; background:${st.catFilter === 'all' ? '#2563eb' : 'var(--surface-color)'}; color:${st.catFilter === 'all' ? '#fff' : 'var(--primary-text)'}; font-family:inherit; font-size:0.75rem; font-weight:700; cursor:pointer;">${esc(ui.all(allUnis.length))}</button>
                    <button type="button" class="sudp-cat-btn" data-cat="university" style="padding:5px 10px; border-radius:9px; border:1px solid ${st.catFilter === 'university' ? '#2563eb' : 'var(--border-color)'}; background:${st.catFilter === 'university' ? '#2563eb' : 'var(--surface-color)'}; color:${st.catFilter === 'university' ? '#fff' : 'var(--primary-text)'}; font-family:inherit; font-size:0.75rem; font-weight:700; cursor:pointer;">${esc(ui.genUnis)}</button>
                    <button type="button" class="sudp-cat-btn" data-cat="polytechnic" style="padding:5px 10px; border-radius:9px; border:1px solid ${st.catFilter === 'polytechnic' ? '#2563eb' : 'var(--border-color)'}; background:${st.catFilter === 'polytechnic' ? '#2563eb' : 'var(--surface-color)'}; color:${st.catFilter === 'polytechnic' ? '#fff' : 'var(--primary-text)'}; font-family:inherit; font-size:0.75rem; font-weight:700; cursor:pointer;">${esc(ui.polyUnis)}</button>
                </div>
                <input type="search" class="sudp-search-input" value="${esc(st.search)}" placeholder="${esc(ui.searchUni)}" style="width:100%; padding:8px 11px; border-radius:10px; border:1px solid var(--border-color); background:var(--surface-color); color:var(--primary-text); font-family:inherit; font-size:0.82rem; margin-bottom:8px; box-sizing:border-box;">
                <div style="max-height:290px; overflow-y:auto; display:grid; grid-template-columns:repeat(auto-fill, minmax(175px, 1fr)); gap:8px; padding:2px;">
                    ${filteredUnis.length === 0
                        ? `<div style="grid-column:1 / -1; text-align:center; padding:18px; font-size:0.82rem; color:var(--secondary-text);">${esc(ui.noUni)}</div>`
                        : filteredUnis.map(u => {
                            const isCurrentUni = selectedDeptObj && String(selectedDeptObj.universityId) === String(u.id);
                            const uColor = u.color || '#2563eb';
                            return `
                                <button type="button" class="sudp-uni-card" data-uni-id="${esc(u.id)}" style="text-align:start; padding:10px 11px; border-radius:13px; border:1.5px solid ${isCurrentUni ? '#7c3aed' : 'var(--border-color)'}; background:${isCurrentUni ? 'rgba(124,58,237,0.1)' : 'var(--surface-color)'}; color:var(--primary-text); font-family:inherit; cursor:pointer; display:flex; flex-direction:column; gap:7px; transition:transform 0.14s, border-color 0.14s;">
                                    <div style="display:flex; align-items:flex-start; gap:8px;">
                                        <span style="width:34px; height:34px; border-radius:10px; background:${esc(uColor)}22; color:${esc(uColor)}; display:inline-flex; align-items:center; justify-content:center; flex-shrink:0; font-size:1rem;">
                                            <i class="fas ${u.isPolytechnic ? 'fa-cogs' : 'fa-university'}"></i>
                                        </span>
                                        <div style="min-width:0; flex:1;">
                                            <div style="font-weight:800; font-size:0.82rem; line-height:1.35;">${esc(locUniv(u.nameKu))}</div>
                                            <span style="display:inline-block; margin-top:3px; padding:2px 7px; border-radius:7px; background:rgba(100,116,139,0.14); color:var(--secondary-text); font-size:0.68rem; font-weight:700;">
                                                ${esc(u.categoryKu ? locUniv(u.categoryKu) : (u.isPolytechnic ? ui.polyLabel : ui.pubUni))}${u.cityKu ? ' • ' + esc(locUniv(u.cityKu)) : ''}
                                            </span>
                                        </div>
                                    </div>
                                    <div style="display:flex; justify-content:space-between; align-items:center; border-top:1px dashed var(--border-color); padding-top:6px; font-size:0.72rem;">
                                        <span style="color:var(--secondary-text);">${esc(ui.deptsCount(u.deptCount || 0))}</span>
                                        <span style="color:#3b82f6; font-weight:800;">${esc(ui.viewDepts)} <i class="fas fa-chevron-left" style="font-size:0.65rem;"></i></span>
                                    </div>
                                </button>
                            `;
                        }).join('')}
                </div>
                ${matchingDirectDepts.length > 0 ? `
                    <div style="margin-top:8px; padding-top:8px; border-top:1px dashed var(--border-color);">
                        <div style="font-size:0.75rem; font-weight:800; color:#7c3aed; margin-bottom:6px;">${esc(ui.matchingDepts(matchingDirectDepts.length))}</div>
                        <div style="display:flex; flex-wrap:wrap; gap:5px; max-height:110px; overflow-y:auto;">
                            ${matchingDirectDepts.map(d => `
                                <button type="button" class="sudp-dept-card" data-dept-id="${esc(d.id)}" style="padding:5px 9px; border-radius:8px; border:1px solid rgba(124,58,237,0.35); background:var(--surface-color); color:var(--primary-text); font-family:inherit; font-size:0.74rem; font-weight:700; cursor:pointer;">
                                    ${esc(d.universityName ? locUniv(d.universityName) + ' • ' : '')}${esc(locUniv(d.deptName || d.nameKu))}
                                </button>
                            `).join('')}
                        </div>
                    </div>
                ` : ''}
            `;
        }

        // Bind events cleanly
        const searchInput = host.querySelector('.sudp-search-input');
        if (searchInput) {
            searchInput.addEventListener('input', () => {
                const pos = searchInput.selectionStart;
                st.search = searchInput.value;
                renderStudentUnivDeptPicker(prefix);
                const nextInput = host.querySelector('.sudp-search-input');
                if (nextInput) {
                    nextInput.focus();
                    try { nextInput.setSelectionRange(pos, pos); } catch (e) {}
                }
            });
        }
        host.querySelectorAll('.sudp-cat-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                st.catFilter = btn.getAttribute('data-cat') || 'all';
                renderStudentUnivDeptPicker(prefix);
            });
        });
        host.querySelectorAll('.sudp-uni-card, .sudp-jump-uni-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                st.uniId = btn.getAttribute('data-uni-id') || btn.getAttribute('data-uni') || '';
                st.step = 'departments';
                st.search = '';
                renderStudentUnivDeptPicker(prefix);
            });
        });
        host.querySelectorAll('.sudp-back-unis').forEach(btn => {
            btn.addEventListener('click', () => {
                st.step = 'universities';
                st.search = '';
                renderStudentUnivDeptPicker(prefix);
            });
        });
        host.querySelectorAll('.sudp-dept-card').forEach(btn => {
            btn.addEventListener('click', () => {
                const did = btn.getAttribute('data-dept-id') || '';
                if (!did) return;
                if (st.selectedDeptId !== did) st.selectedStage = '';
                st.selectedDeptId = did;
                if (sel) sel.value = did;
                renderStudentUnivDeptPicker(prefix);
            });
        });
        host.querySelectorAll('.sudp-stage-pill').forEach(btn => {
            btn.addEventListener('click', () => {
                st.selectedStage = btn.getAttribute('data-stage') || '';
                renderStudentUnivDeptPicker(prefix);
            });
        });
    }

    function populateDeptSelect(prefix) {
        const sel = document.getElementById(prefix + '-dept-select');
        if (!sel) return;
        const ui = SUDP_UI[activeLangCode()] || SUDP_UI.ku_ba;
        const list = (typeof dataStore.getUniversityDepartments === 'function')
            ? dataStore.getUniversityDepartments()
            : ((typeof UNIVERSITY_DEPARTMENTS !== 'undefined' && Array.isArray(UNIVERSITY_DEPARTMENTS)) ? UNIVERSITY_DEPARTMENTS : []);
        const mine = getMyDepts();
        const resolvedMine = (mine[0] && typeof dataStore.getUniversityDepartmentById === 'function')
            ? (dataStore.getUniversityDepartmentById(mine[0])?.id || mine[0])
            : mine[0];
        const groups = {};
        list.forEach(d => {
            const k = locUniv(d.universityName || d.categoryKu) || ui.otherDepts;
            (groups[k] = groups[k] || []).push(d);
        });
        const escAttr = s => String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        sel.innerHTML = `<option value="">${escAttr(ui.pickPlaceholder)}</option>` + Object.keys(groups).map(g =>
            `<optgroup label="${escAttr(g)}">` + groups[g].map(d => `<option value="${escAttr(d.id)}" ${resolvedMine === d.id ? 'selected' : ''}>${escAttr(locUniv(d.deptName || d.nameKu))}</option>`).join('') + `</optgroup>`
        ).join('');
        const savedUnivGlobal = (typeof dataStore.getStudentUnivSelection === 'function') ? (dataStore.getStudentUnivSelection() || {}) : {};
        studentDeptPickerState[prefix] = {
            step: 'universities',
            uniId: '',
            catFilter: 'all',
            search: '',
            selectedDeptId: resolvedMine || '',
            selectedStage: (savedUnivGlobal && savedUnivGlobal.deptId === resolvedMine) ? (savedUnivGlobal.stage || '') : ''
        };
        renderStudentUnivDeptPicker(prefix);
    }
    function syncDeptBlock(containerEl) {
        const prefix = deptBlockPrefixFor(containerEl);
        const block = document.getElementById(prefix + '-dept-block');
        if (!block || !containerEl) return;
        const univChecked = !!containerEl.querySelector('input[type="checkbox"][value="univ"]:checked');
        block.style.display = univChecked ? 'block' : 'none';
    }
    function validateAndSaveDept(selectedGrades, prefix) {
        if (!selectedGrades.includes('univ')) return true;
        const ui = SUDP_UI[activeLangCode()] || SUDP_UI.ku_ba;
        const sel = document.getElementById(prefix + '-dept-select');
        const picked = studentDeptPickerState[prefix] && studentDeptPickerState[prefix].selectedDeptId;
        const val = picked || (sel ? sel.value : '');
        const existing = getMyDepts();
        if (!val && existing.length === 0) {
            showAppToast(ui.errPickDept, 'error');
            const picker = document.getElementById(prefix + '-univ-dept-picker');
            if (picker) picker.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return false;
        }
        if (val) {
            setMyDepts([val].concat(existing.filter(id => id !== val)));
            if (typeof dataStore.setStudentUnivSelection === 'function') {
                const prevSel = dataStore.getStudentUnivSelection();
                const pickedStage = (studentDeptPickerState[prefix] && typeof studentDeptPickerState[prefix].selectedStage === 'string')
                    ? studentDeptPickerState[prefix].selectedStage
                    : ((prevSel && prevSel.deptId === val) ? (prevSel.stage || '') : '');
                const resolvedD = (typeof dataStore.getUniversityDepartmentById === 'function')
                    ? dataStore.getUniversityDepartmentById(val)
                    : null;
                dataStore.setStudentUnivSelection({
                    uniId: (resolvedD && resolvedD.universityId) || '',
                    deptId: val,
                    stage: pickedStage
                }, { syncServer: false, updateDepartments: false });
            }
        }
        return true;
    }

    // ==========================================
    // HIGH SCHOOL BRANCH PICKER (پۆلا ١٠، ١١، ١٢: زانستی یان وێژەیی سەربەخۆ بۆ هەر پۆلەکێ)
    // ==========================================
    const HIGH_TRACK_GRADES = ['10', '11', '12'];
    const highBranchDraftState = {};
    const BRANCH_UI = {
        ku_ba: {
            question: 'تە بەشێ زانستی دڤێت یان وێژەیی؟',
            questionMulti: 'بۆ هەر پۆلەکێ ب جودا هەلبژێرە (علمی یان وێژەیی):',
            scientific: 'بەشێ زانستی (علمی)',
            scientificShort: 'علمی (١٤)',
            scientificSub: '١٤ بابەت',
            literary: 'بەشێ وێژەیی',
            literaryShort: 'وێژەیی (١٥)',
            literarySub: '١٥ بابەت',
            quickLabel: 'هەلبژارتنا بلەز:',
            allSci: 'هەمی علمی',
            allLit: 'هەمی وێژەیی',
            syncNote: 'دشێی بۆ نموونە پۆلا ١٠ علمی و پۆلا ١١ وێژەیی هەلبژێری؛ لسەر هەژمارا تە دێ هێتە پاراستن.',
            errPickBranch: 'تکایە بۆ هەر پۆلەکا ئامادەیی (١٠ - ١٢) هەلبژێرە علمی یان وێژەیی!',
            badgeSci: 'بەشێ زانستی',
            badgeLit: 'بەشێ وێژەیی'
        },
        ku_so: {
            question: 'بەشی زانستیت دەوێت یان وێژەیی؟',
            questionMulti: 'بۆ هەر پۆلێک بە جیا هەڵبژێرە (زانستی یان وێژەیی):',
            scientific: 'بەشی زانستی',
            scientificShort: 'زانستی (١٤)',
            scientificSub: '١٤ وانە',
            literary: 'بەشی وێژەیی',
            literaryShort: 'وێژەیی (١٥)',
            literarySub: '١٥ وانە',
            quickLabel: 'هەڵبژاردنی خێرا:',
            allSci: 'هەمووی زانستی',
            allLit: 'هەمووی وێژەیی',
            syncNote: 'دەتوانیت بۆ نموونە پۆلی ١٠ زانستی و پۆلی ١١ وێژەیی هەڵبژێریت؛ لەسەر هەژمارەکەت پاشەکەوت دەکرێت.',
            errPickBranch: 'تکایە بۆ هەر پۆلێکی ئامادەیی (١٠ - ١٢) زانستی یان وێژەیی هەڵبژێرە!',
            badgeSci: 'بەشی زانستی',
            badgeLit: 'بەشی وێژەیی'
        },
        ar: {
            question: 'هل تريد الفرع العلمي أم الأدبي؟',
            questionMulti: 'اختر الفرع لكل صف بشكل مستقل (علمي أو أدبي):',
            scientific: 'الفرع العلمي',
            scientificShort: 'علمي (14)',
            scientificSub: '14 مادة',
            literary: 'الفرع الأدبي',
            literaryShort: 'أدبي (15)',
            literarySub: '15 مادة',
            quickLabel: 'اختيار سريع:',
            allSci: 'الكل علمي',
            allLit: 'الكل أدبي',
            syncNote: 'يمكنك اختيار الصف 10 علمي والصف 11 أدبي بشكل مستقل وسيتم حفظها على حسابك.',
            errPickBranch: 'يرجى اختيار الفرع (علمي أو أدبي) لكل صف ثانوي محدد!',
            badgeSci: 'الفرع العلمي',
            badgeLit: 'الفرع الأدبي'
        },
        en: {
            question: 'Scientific or Literary branch?',
            questionMulti: 'Choose Scientific or Literary independently for each grade:',
            scientific: 'Scientific Branch',
            scientificShort: 'Scientific (14)',
            scientificSub: '14 Subjects',
            literary: 'Literary Branch',
            literaryShort: 'Literary (15)',
            literarySub: '15 Subjects',
            quickLabel: 'Quick set:',
            allSci: 'All Scientific',
            allLit: 'All Literary',
            syncNote: 'You can mix freely (e.g. Grade 10 Scientific & Grade 11 Literary) — synced to your account.',
            errPickBranch: 'Please choose Scientific or Literary for every selected grade (10–12)!',
            badgeSci: 'Scientific',
            badgeLit: 'Literary'
        },
        syr: {
            question: 'ܒܥܝܬ ܦܣܘܩܐ ܕܝܘܠܦܢܐ ܐܘ ܕܣܦܪܝܘܬܐ؟',
            questionMulti: 'ܓܒܝ ܦܣܘܩܐ ܠܟܠ ܣܕܪܐ ܒܠܚܘܕ (علمي ܐܘ وێژەیی):',
            scientific: 'ܦܣܘܩܐ ܕܝܘܠܦܢܐ (علمي)',
            scientificShort: 'علمي (14)',
            scientificSub: '14 ܡܠܘ̈ܐܐ',
            literary: 'ܦܣܘܩܐ ܕܣܦܪܝܘܬܐ (وێژەیی)',
            literaryShort: 'وێژەیی (15)',
            literarySub: '15 ܡܠܘ̈ܐܐ',
            quickLabel: 'ܓܒܝܬܐ ܩܠܝܠܬܐ:',
            allSci: 'ܟܠܗܘܢ علمي',
            allLit: 'ܟܠܗܘܢ وێژەیی',
            syncNote: 'ܡܨܝܬ ܓܒܝܬ ܠܟܠ ܣܕܪܐ ܒܠܚܘܕ؛ ܢܬܢܛܪ ܥܠ ܚܘܫܒܢܟ.',
            errPickBranch: 'ܒܒܥܘ ܓܒܝ ܦܣܘܩܐ ܠܟܠ ܣܕܪܐ (10 - 12)!',
            badgeSci: 'ܦܣܘܩܐ ܕܝܘܠܦܢܐ',
            badgeLit: 'ܦܣܘܩܐ ܕܣܦܪܝܘܬܐ'
        }
    };
    function getBranchUi() {
        return BRANCH_UI[activeLangCode()] || BRANCH_UI.ku_ba;
    }
    function ensureBranchDraftMap(prefix, resetDraft = false) {
        if (resetDraft || !highBranchDraftState[prefix] || typeof highBranchDraftState[prefix] !== 'object') {
            const savedMap = (typeof dataStore.getStudentGradeBranches === 'function')
                ? dataStore.getStudentGradeBranches()
                : {};
            const initMap = {};
            HIGH_TRACK_GRADES.forEach(g => {
                const v = savedMap[g] || (typeof dataStore.getStudentHighBranch === 'function' ? dataStore.getStudentHighBranch(g) : '');
                if (v === 'scientific' || v === 'literary') initMap[g] = v;
            });
            highBranchDraftState[prefix] = initMap;
        }
        return highBranchDraftState[prefix];
    }
    function getGradeDisplayTitle(gId) {
        const lang = activeLangCode();
        if (dataStore && typeof dataStore.getLocalizedGradeName === 'function') {
            return dataStore.getLocalizedGradeName(gId, lang);
        }
        const found = gradesConfig.find(x => String(x.id) === String(gId));
        return found ? found.name : `پۆلا ${gId}`;
    }
    function renderHighBranchBlock(prefix, checkedTrackGrades) {
        const block = document.getElementById(prefix + '-branch-block');
        if (!block) return;
        const ui = getBranchUi();
        const draftMap = ensureBranchDraftMap(prefix, false);
        const gradesList = Array.isArray(checkedTrackGrades) && checkedTrackGrades.length
            ? HIGH_TRACK_GRADES.filter(g => checkedTrackGrades.map(String).includes(g))
            : HIGH_TRACK_GRADES.slice();

        if (gradesList.length === 1) {
            const singleGrade = gradesList[0];
            const activeVal = draftMap[singleGrade] || '';
            const gradeTitle = getGradeDisplayTitle(singleGrade);
            block.innerHTML = `
                <div class="high-branch-picker-title">
                    <i class="fas fa-code-branch" style="color:var(--blue-accent);"></i>
                    <span>${ui.question} — <strong style="color:var(--blue-accent);">${gradeTitle}</strong></span>
                </div>
                <div class="high-branch-options-grid" role="radiogroup">
                    <button type="button" class="high-branch-option-card ${activeVal === 'scientific' ? 'active' : ''}" data-grade-id="${singleGrade}" data-branch-choice="scientific" aria-pressed="${activeVal === 'scientific' ? 'true' : 'false'}">
                        <i class="fas fa-check-circle hb-check"></i>
                        <span class="hb-icon" style="background:rgba(37,99,235,0.14); color:#2563eb;"><i class="fas fa-atom"></i></span>
                        <span class="hb-label">${ui.scientific}</span>
                        <span class="hb-sub">${ui.scientificSub}</span>
                    </button>
                    <button type="button" class="high-branch-option-card ${activeVal === 'literary' ? 'active' : ''}" data-grade-id="${singleGrade}" data-branch-choice="literary" aria-pressed="${activeVal === 'literary' ? 'true' : 'false'}">
                        <i class="fas fa-check-circle hb-check"></i>
                        <span class="hb-icon" style="background:rgba(217,119,6,0.14); color:#d97706;"><i class="fas fa-book-open"></i></span>
                        <span class="hb-label">${ui.literary}</span>
                        <span class="hb-sub">${ui.literarySub}</span>
                    </button>
                </div>
                <p class="high-branch-picker-note">
                    <i class="fas fa-cloud-upload-alt" style="color:var(--blue-accent); margin-inline-end:4px;"></i>${ui.syncNote}
                </p>
            `;
            block.querySelectorAll('.high-branch-option-card').forEach(btn => {
                btn.addEventListener('click', () => {
                    const gId = btn.getAttribute('data-grade-id');
                    const choice = btn.getAttribute('data-branch-choice');
                    if (!gId || (choice !== 'scientific' && choice !== 'literary')) return;
                    draftMap[gId] = choice;
                    block.querySelectorAll('.high-branch-option-card').forEach(c => {
                        const isAct = c.getAttribute('data-branch-choice') === choice;
                        c.classList.toggle('active', isAct);
                        c.setAttribute('aria-pressed', isAct ? 'true' : 'false');
                    });
                });
            });
            return;
        }

        const rowsHtml = gradesList.map(gId => {
            const val = draftMap[gId] || '';
            const gradeTitle = getGradeDisplayTitle(gId);
            return `
                <div class="high-branch-grade-row" data-branch-row="${gId}">
                    <span class="high-branch-grade-name">
                        <i class="fas fa-graduation-cap" style="color:var(--blue-accent); font-size:0.85rem;"></i>
                        ${gradeTitle}
                    </span>
                    <div class="high-branch-row-btns" role="radiogroup" aria-label="${gradeTitle}">
                        <button type="button" class="high-branch-row-btn sci ${val === 'scientific' ? 'active' : ''}" data-grade-id="${gId}" data-branch-choice="scientific" aria-pressed="${val === 'scientific' ? 'true' : 'false'}">
                            <i class="fas fa-atom"></i>
                            <span>${ui.scientificShort}</span>
                        </button>
                        <button type="button" class="high-branch-row-btn lit ${val === 'literary' ? 'active' : ''}" data-grade-id="${gId}" data-branch-choice="literary" aria-pressed="${val === 'literary' ? 'true' : 'false'}">
                            <i class="fas fa-book-open"></i>
                            <span>${ui.literaryShort}</span>
                        </button>
                    </div>
                </div>
            `;
        }).join('');

        block.innerHTML = `
            <div class="high-branch-picker-title">
                <i class="fas fa-code-branch" style="color:var(--blue-accent);"></i>
                <span>${ui.questionMulti}</span>
            </div>
            <div class="high-branch-quick-bar">
                <span class="high-branch-quick-label">${ui.quickLabel}</span>
                <div class="high-branch-quick-btns">
                    <button type="button" class="high-branch-quick-btn" data-quick-all="scientific"><i class="fas fa-atom" style="color:#2563eb; margin-inline-end:4px;"></i>${ui.allSci}</button>
                    <button type="button" class="high-branch-quick-btn" data-quick-all="literary"><i class="fas fa-book-open" style="color:#d97706; margin-inline-end:4px;"></i>${ui.allLit}</button>
                </div>
            </div>
            <div class="high-branch-grade-rows">${rowsHtml}</div>
            <p class="high-branch-picker-note">
                <i class="fas fa-cloud-upload-alt" style="color:var(--blue-accent); margin-inline-end:4px;"></i>${ui.syncNote}
            </p>
        `;

        block.querySelectorAll('.high-branch-row-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const gId = btn.getAttribute('data-grade-id');
                const choice = btn.getAttribute('data-branch-choice');
                if (!gId || (choice !== 'scientific' && choice !== 'literary')) return;
                draftMap[gId] = choice;
                const row = block.querySelector(`.high-branch-grade-row[data-branch-row="${gId}"]`);
                if (row) {
                    row.classList.remove('missing');
                    row.querySelectorAll('.high-branch-row-btn').forEach(b => {
                        const isAct = b.getAttribute('data-branch-choice') === choice;
                        b.classList.toggle('active', isAct);
                        b.setAttribute('aria-pressed', isAct ? 'true' : 'false');
                    });
                }
            });
        });

        block.querySelectorAll('.high-branch-quick-btn').forEach(qBtn => {
            qBtn.addEventListener('click', () => {
                const choice = qBtn.getAttribute('data-quick-all');
                if (choice !== 'scientific' && choice !== 'literary') return;
                gradesList.forEach(gId => { draftMap[gId] = choice; });
                renderHighBranchBlock(prefix, gradesList);
            });
        });
    }
    function syncHighBranchBlock(containerEl, shouldScroll = false) {
        const prefix = deptBlockPrefixFor(containerEl);
        const block = document.getElementById(prefix + '-branch-block');
        if (!block || !containerEl) return;
        const checkedTrackGrades = HIGH_TRACK_GRADES.filter(g => !!containerEl.querySelector(`input[type="checkbox"][value="${g}"]:checked`));
        const wasHidden = block.style.display === 'none' || !block.style.display;
        if (checkedTrackGrades.length > 0) {
            renderHighBranchBlock(prefix, checkedTrackGrades);
            block.style.display = 'block';
            if (shouldScroll && wasHidden) {
                try { block.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {}
            }
        } else {
            block.style.display = 'none';
        }
    }
    function validateAndSaveHighBranch(selectedGrades, prefix) {
        const checkedTrackGrades = HIGH_TRACK_GRADES.filter(g => (selectedGrades || []).map(String).includes(g));
        if (checkedTrackGrades.length === 0) return true;
        const draftMap = ensureBranchDraftMap(prefix, false);
        const missingGrades = [];
        const mapToSave = {};
        checkedTrackGrades.forEach(g => {
            const val = draftMap[g] || (typeof dataStore.getStudentHighBranch === 'function' ? dataStore.getStudentHighBranch(g) : '');
            if (val !== 'scientific' && val !== 'literary') {
                missingGrades.push(g);
            } else {
                mapToSave[g] = val;
            }
        });
        if (missingGrades.length > 0) {
            const ui = getBranchUi();
            const missingNames = missingGrades.map(g => getGradeDisplayTitle(g)).join('، ');
            showAppToast(`${ui.errPickBranch} (${missingNames})`, 'error');
            const block = document.getElementById(prefix + '-branch-block');
            if (block) {
                renderHighBranchBlock(prefix, checkedTrackGrades);
                block.style.display = 'block';
                missingGrades.forEach(g => {
                    const row = block.querySelector(`.high-branch-grade-row[data-branch-row="${g}"]`);
                    if (row) row.classList.add('missing');
                });
                try { block.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
            }
            return false;
        }
        if (typeof dataStore.setStudentGradeBranchesMap === 'function') {
            dataStore.setStudentGradeBranchesMap(mapToSave, { merge: true, syncServer: false });
        } else if (typeof dataStore.setStudentHighBranch === 'function') {
            Object.keys(mapToSave).forEach(g => {
                dataStore.setStudentHighBranch(mapToSave[g], { gradeId: g, applyAll: false, syncServer: false });
            });
        }
        return true;
    }

    function createGradeCheckboxes(containerEl, preSelectedIds = [], options = {}) {
        if (!containerEl) return;
        const activeLang = dataStore.getActiveLanguage();
        const prefix = deptBlockPrefixFor(containerEl);
        ensureBranchDraftMap(prefix, Boolean(options.resetDraft));
        containerEl.innerHTML = gradesConfig.map(g => {
            const isChecked = preSelectedIds.includes(g.id);
            const gTitle = (dataStore && typeof dataStore.getLocalizedGradeName === 'function')
                ? dataStore.getLocalizedGradeName(g.id, activeLang)
                : g.name;
            return `
                <label class="grade-check-item">
                    <input type="checkbox" value="${g.id}" ${isChecked ? 'checked' : ''} class="grade-check-box">
                    <span>${gTitle}</span>
                </label>
            `;
        }).join('');
        populateDeptSelect(prefix);
        syncDeptBlock(containerEl);
        syncHighBranchBlock(containerEl, Boolean(options.scrollToBranch));
        containerEl.onchange = (ev) => {
            syncDeptBlock(containerEl);
            const targetVal = ev && ev.target ? String(ev.target.value || '') : '';
            const justCheckedTrack = Boolean(ev && ev.target && ev.target.checked && HIGH_TRACK_GRADES.includes(targetVal));
            syncHighBranchBlock(containerEl, justCheckedTrack);
        };
    }

    // ==========================================
    // 2. RENDER HOMEPAGE GRADES GRID
    // (Followed Grades Filter + Level Filter)
    // ==========================================
    const gradeLevelFilters = document.getElementById('grade-level-filters');
    const gradesSectionTitle = document.getElementById('grades-section-title');
    const gradesSectionSubtitle = document.getElementById('grades-section-subtitle');

    function renderGrades() {
        const userRole = dataStore.getUserRole();
        const cfUser = window.CloudflareLessons ? window.CloudflareLessons.getCurrentUser() : null;
        const isAdminOrTeacher = userRole === 'admin' || userRole === 'super_admin' || userRole === 'teacher' || (cfUser && (cfUser.role === 'admin' || cfUser.role === 'teacher'));

        const studentFollowed = dataStore.getStudentGrades();
        const currentLang = normLang(dataStore.getActiveLanguage(), 'ku_ba');
        const isFilteredToFollowed = Boolean(studentFollowed && studentFollowed.length > 0 && !isShowingAllTemporarily);

        const localeCopy = {
            ku_ba: {
                myGrades: 'پۆلێن من یێن هەلبژارتی',
                mySub: 'پۆلا خۆ ڤەکە داکو بابەت و مامۆستا و وانەیێن وێ ببینی',
                allTitle: 'قۆناغ و پۆلێن خواندنێ',
                allSub: 'ژ باخچەی ساوایان هەتا پۆلا دوازدێ و زانکۆ و پەیمانگەکان',
                showAll: 'نیشاندانی هەموو پۆلەکان',
                backMine: 'گەڕانەوە بۆ پۆلەکانی من',
                showingAll: 'هەموو پۆلەکان پیشان دەدرێن',
                pickedCount: (n) => `${n} پۆل هاتینە هەلبژارتن`,
                allCount: (n, tot) => `${n} ژ ${tot} پۆل`,
                subjects: 'بابەت',
                teachers: 'مامۆستا',
                myDept: 'بەشێ من: ',
                allUnis: 'هەمی زانکۆ و پەیمانگەهێن کوردستانێ (٦٩٨ بەش)',
                stage: 'مەرحەلا',
                emptyTitle: 'هیچ پۆلێک لەم بەشەدا نییە بەپێی هەڵبژاردنی ئێوە'
            },
            ku_so: {
                myGrades: 'پۆلە هەڵبژێردراوەکانم',
                mySub: 'پۆلەکەت بکەرەوە بۆ بینینی بابەت و مامۆستا و وانەکان',
                allTitle: 'قۆناغ و پۆلەکانی خوێندن',
                allSub: 'لە باخچەی ساوایانەوە هەتا پۆلی دوازدە و زانکۆ و پەیمانگاکان',
                showAll: 'پیشاندانی هەموو پۆلەکان',
                backMine: 'گەڕانەوە بۆ پۆلەکانم',
                showingAll: 'هەموو پۆلەکان پیشان دەدرێن',
                pickedCount: (n) => `${n} پۆل هەڵبژێردراوە`,
                allCount: (n, tot) => `${n} لە ${tot} پۆل`,
                subjects: 'بابەت',
                teachers: 'مامۆستا',
                myDept: 'بەشەکەم: ',
                allUnis: 'هەموو زانکۆ و پەیمانگاکانی کوردستان (٦٩٨ بەش)',
                stage: 'قۆناغی',
                emptyTitle: 'هیچ پۆلێک لەم بەشەدا نەدۆزرایەوە'
            },
            ar: {
                myGrades: 'صفوفي المختارة',
                mySub: 'افتح صفك لعرض المواد والمعلمين والدروس',
                allTitle: 'المراحل والصفوف الدراسية',
                allSub: 'من رياض الأطفال حتى الصف الثاني عشر والجامعات والمعاهد',
                showAll: 'عرض جميع الصفوف',
                backMine: 'العودة إلى صفوفي',
                showingAll: 'يتم عرض جميع الصفوف حالياً',
                pickedCount: (n) => `${n} صف مختار`,
                allCount: (n, tot) => `${n} من ${tot} صف`,
                subjects: 'مادة',
                teachers: 'معلم',
                myDept: 'قسمي: ',
                allUnis: 'جميع جامعات ومعاهد إقليم كردستان (698 قسماً)',
                stage: 'المرحلة',
                emptyTitle: 'لا توجد صفوف مطابقة لهذا الفلتر'
            },
            en: {
                myGrades: 'My Selected Grades',
                mySub: 'Open your grade to browse subjects, teachers, and lessons',
                allTitle: 'Grades & Educational Stages',
                allSub: 'From Kindergarten through Grade 12, Universities & Institutes',
                showAll: 'Show All Grades',
                backMine: 'Back to My Grades',
                showingAll: 'Showing all grades',
                pickedCount: (n) => `${n} grade(s) selected`,
                allCount: (n, tot) => `${n} of ${tot} grades`,
                subjects: 'Subjects',
                teachers: 'Teachers',
                myDept: 'My Dept: ',
                allUnis: 'All Kurdistan Universities & Institutes (698 Depts)',
                stage: 'Stage',
                emptyTitle: 'No grades found for this filter'
            },
            syr: {
                myGrades: 'ܣܕܪ̈ܝ ܓܒܝ̈ܐ',
                mySub: 'ܦܬܘܚ ܣܕܪܟ ܠܚܙܝܐ ܕܡܠܦܢ̈ܐ ܘܕܪ̈ܫܐ',
                allTitle: 'ܣܕܪ̈ܐ ܘܡܪ̈ܚܠܐ ܕܝܘܠܦܢܐ',
                allSub: 'ܡܢ ܓܢܬܐ ܕܫܒܪ̈ܐ ܥܕܡܐ ܠܣܕܪܐ ܬܪܥܣܪ ܘܒܝܬ ܨܘܒ̈ܐ',
                showAll: 'ܚܘܝܐ ܕܟܠܗܘܢ ܣܕܪ̈ܐ',
                backMine: 'ܕܥܪܐ ܠܣܕܪ̈ܝ',
                showingAll: 'ܟܠܗܘܢ ܣܕܪ̈ܐ ܡܬܚܙܝܢ',
                pickedCount: (n) => `${n} ܣܕܪ̈ܐ ܓܒܝ̈ܐ`,
                allCount: (n, tot) => `${n} ܡܢ ${tot} ܣܕܪ̈ܐ`,
                subjects: 'ܡܠܘܐ̈ܐ',
                teachers: 'ܡܠܦܢ̈ܐ',
                myDept: 'ܦܠܓܝ: ',
                allUnis: 'ܟܠܗܘܢ ܒܝܬ ܨܘܒ̈ܐ ܘܡܥܗܕ̈ܐ (698 ܦܠܓ̈ܐ)',
                stage: 'ܡܪܚܠܐ',
                emptyTitle: 'ܠܝܬ ܣܕܪ̈ܐ ܒܗܢܐ ܓܒܝܐ'
            }
        }[currentLang] || {};

        // Update banner & section headers
        if (isFilteredToFollowed) {
            if (followedBanner) followedBanner.style.display = 'flex';
            const namesList = studentFollowed.map(id => localGradeName(id, id)).join('، ');
            if (followedGradesNames) followedGradesNames.textContent = namesList;
            if (showAllGradesToggle) showAllGradesToggle.textContent = localeCopy.showAll || 'نیشاندانی هەموو پۆلەکان';
            if (gradeLevelFilters) gradeLevelFilters.style.display = 'none';
            if (gradesSectionTitle) gradesSectionTitle.innerHTML = `<i class="fas fa-layer-group" style="color:var(--blue-accent);"></i> ${localeCopy.myGrades}`;
            if (gradesSectionSubtitle) gradesSectionSubtitle.textContent = localeCopy.mySub;
        } else {
            if (gradeLevelFilters) gradeLevelFilters.style.display = 'flex';
            if (gradesSectionTitle) gradesSectionTitle.innerHTML = `<i class="fas fa-layer-group" style="color:var(--blue-accent);"></i> ${localeCopy.allTitle}`;
            if (gradesSectionSubtitle) gradesSectionSubtitle.textContent = localeCopy.allSub;
            if (studentFollowed && studentFollowed.length > 0 && isShowingAllTemporarily) {
                if (followedBanner) followedBanner.style.display = 'flex';
                if (followedGradesNames) followedGradesNames.textContent = localeCopy.showingAll;
                if (showAllGradesToggle) showAllGradesToggle.textContent = localeCopy.backMine;
            } else {
                if (followedBanner) followedBanner.style.display = 'none';
            }
        }

        // Filter strictly by student preference unless showing all temporarily
        let activeGrades = gradesConfig || [];
        if (isFilteredToFollowed && Array.isArray(studentFollowed) && studentFollowed.length > 0) {
            const subset = activeGrades.filter(g => studentFollowed.includes(g.id));
            if (subset.length > 0) activeGrades = subset;
        }

        // Filter by educational level when browsing all
        let filtered = activeGrades;
        if (!isFilteredToFollowed && currentLevelFilter !== 'all') {
            const levelSubset = activeGrades.filter(g => g.level === currentLevelFilter);
            if (levelSubset.length > 0) filtered = levelSubset;
        }

        // Failsafe: if filtered somehow became empty, show all grades
        if (!filtered || filtered.length === 0) {
            filtered = gradesConfig || [];
        }

        if (totalVisibleGradesCount) {
            totalVisibleGradesCount.textContent = isFilteredToFollowed
                ? localeCopy.pickedCount(filtered.length)
                : localeCopy.allCount(filtered.length, (gradesConfig || []).length);
        }

        if (filtered.length === 0) {
            gradesContainer.innerHTML = `
                <div style="grid-column: 1 / -1; text-align: center; padding: 40px; background: var(--surface-color); border-radius: 14px; border: 1px solid var(--border-color); color: var(--secondary-text);">
                    <i class="fas fa-filter" style="font-size: 2.5rem; margin-bottom: 10px; opacity: 0.5;"></i>
                    <h3>${localeCopy.emptyTitle}</h3>
                    <button class="btn-save" id="reset-grade-view-btn" style="margin-top:10px; padding:8px 18px; font-size:0.85rem;">
                        ${localeCopy.showAll}
                    </button>
                </div>
            `;
            const resetBtn = document.getElementById('reset-grade-view-btn');
            if (resetBtn) {
                resetBtn.addEventListener('click', () => {
                    isShowingAllTemporarily = true;
                    currentLevelFilter = 'all';
                    filterButtons.forEach(b => b.classList.toggle('active', b.dataset.filter === 'all'));
                    renderGrades();
                });
            }
            return;
        }

        gradesContainer.innerHTML = filtered.map(g => {
            const teachersInGrade = dataStore.getTeachersForGrade(g.id, currentLang);
            const teacherCount = teachersInGrade.length;
            const isUniv = g.id === 'univ';
            const isTrackG = HIGH_TRACK_GRADES.includes(String(g.id));
            const savedBranchForG = (isTrackG && typeof dataStore.getStudentHighBranch === 'function')
                ? dataStore.getStudentHighBranch(g.id)
                : '';
            const subjects = dataStore.getSubjectsForGrade
                ? dataStore.getSubjectsForGrade(g.id, null, null, savedBranchForG || null)
                : [];
            const myDepts = isUniv ? getMyDepts() : [];
            const savedUnivSel = (isUniv && typeof dataStore.getStudentUnivSelection === 'function')
                ? dataStore.getStudentUnivSelection()
                : { uniId: '', deptId: '', stage: '' };
            const activeDeptId = myDepts[0] || savedUnivSel.deptId || '';
            const activeStage = (savedUnivSel.stage && (!activeDeptId || !savedUnivSel.deptId || String(savedUnivSel.deptId) === String(activeDeptId)))
                ? savedUnivSel.stage
                : '';
            let targetUrl = g.customUrl || `grade.html?pola=${g.id}`;
            if (isUniv) {
                if (activeDeptId) {
                    const resolvedDept = (typeof dataStore.getUniversityDepartmentById === 'function')
                        ? dataStore.getUniversityDepartmentById(activeDeptId)
                        : ((typeof UNIVERSITY_DEPARTMENTS !== 'undefined' ? UNIVERSITY_DEPARTMENTS : []).find(x => x.id === activeDeptId));
                    const deptIdParam = (resolvedDept && resolvedDept.id) || activeDeptId;
                    const uniIdParam = (resolvedDept && resolvedDept.universityId) || savedUnivSel.uniId || '';
                    targetUrl = `grade.html?pola=univ${uniIdParam ? '&uni=' + encodeURIComponent(uniIdParam) : ''}&dept=${encodeURIComponent(deptIdParam)}${activeStage ? '&stage=' + encodeURIComponent(activeStage) : ''}`;
                } else if (savedUnivSel.uniId) {
                    targetUrl = `grade.html?pola=univ&uni=${encodeURIComponent(savedUnivSel.uniId)}`;
                } else {
                    targetUrl = 'grade.html?pola=univ';
                }
            } else if (isTrackG && (savedBranchForG === 'scientific' || savedBranchForG === 'literary')) {
                targetUrl = `grade.html?pola=${encodeURIComponent(g.id)}&branch=${encodeURIComponent(savedBranchForG)}`;
            }

            const displayDeptIds = myDepts.length ? myDepts : (activeDeptId ? [activeDeptId] : []);
            const localizedGName = localGradeName(g.id, g.name);
            const brUi = getBranchUi();
            const branchBadgeText = isTrackG && savedBranchForG
                ? (savedBranchForG === 'literary' ? brUi.badgeLit : brUi.badgeSci)
                : '';

            return `
                <a href="${targetUrl}" class="grade-card-item" style="border-inline-start-color: ${g.color || '#2563eb'};">
                    <div class="grade-card-icon" style="background: ${g.color}18; color: ${g.color || '#2563eb'};">
                        <i class="fas ${g.icon || 'fa-school'}"></i>
                    </div>
                    <div class="grade-card-body">
                        <h3 style="margin: 0 0 4px; font-size: 1.05rem; color: var(--primary-text); display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                            <span>${localizedGName}</span>
                            ${branchBadgeText ? `<span style="font-size:0.7rem; font-weight:800; padding:2px 8px; border-radius:999px; background:${savedBranchForG === 'literary' ? 'rgba(217,119,6,0.14)' : 'rgba(37,99,235,0.14)'}; color:${savedBranchForG === 'literary' ? '#d97706' : '#2563eb'};">${branchBadgeText}</span>` : ''}
                        </h3>
                        <p style="margin: 0; color: var(--secondary-text); font-size: 0.8rem;">
                            ${isUniv
                                ? (displayDeptIds.length
                                    ? localeCopy.myDept + displayDeptIds.map(id => {
                                        const d = (typeof dataStore.getUniversityDepartmentById === 'function')
                                            ? dataStore.getUniversityDepartmentById(id)
                                            : ((typeof UNIVERSITY_DEPARTMENTS !== 'undefined' ? UNIVERSITY_DEPARTMENTS : []).find(x => x.id === id));
                                        return d ? locUniv(d.deptName || d.nameKu) : '';
                                    }).filter(Boolean).join('، ') + (activeStage ? ` • ${localeCopy.stage} ${activeStage}` : '')
                                    : localeCopy.allUnis)
                                : `${subjects.length} ${localeCopy.subjects} • ${teacherCount} ${localeCopy.teachers} (${langText(currentLang)})`}
                        </p>
                    </div>
                    <i class="fas fa-chevron-left grade-card-chevron" style="color: var(--secondary-text); font-size: 0.9rem; margin-inline-start:6px;"></i>
                </a>
            `;
        }).join('');
    }

    // Level Filter Pills
    filterButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            filterButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentLevelFilter = btn.getAttribute('data-filter');
            renderGrades();
        });
    });

    // Toggle Show All Grades vs Followed
    if (showAllGradesToggle) {
        showAllGradesToggle.addEventListener('click', () => {
            isShowingAllTemporarily = !isShowingAllTemporarily;
            renderGrades();
        });
    }

    function isGuestSession() {
        if (dataStore && typeof dataStore.isCurrentUserSuperAdmin === 'function' && dataStore.isCurrentUserSuperAdmin()) {
            return false;
        }
        if (window.CloudflareLessons && typeof window.CloudflareLessons.isGuestUser === 'function') {
            return Boolean(window.CloudflareLessons.isGuestUser());
        }
        const cfUser = window.CloudflareLessons ? window.CloudflareLessons.getCurrentUser() : null;
        if (cfUser && cfUser.role && cfUser.role !== 'guest') return false;
        const profile = getUserProfile();
        const stored = getStoredUser();
        const localRole = dataStore.getUserRole();
        if (localRole === 'guest' || (profile && (profile.role === 'guest' || profile.isGuest === true)) || (stored && stored.isGuest === true)) {
            return true;
        }
        return !cfUser;
    }

    function promptGuestAuthRequired() {
        showAppToast(msg5({
            ku_ba: 'تۆ وەک مێڤان هاتیە ژوور؛ بۆ ڕێکخستن، پرۆفایل و پەناڵی مامۆستایان پێدڤیە هەژمارەکێ دروست بکەی یان بچییە ژوور.',
            ku_so: 'وەک میوان هاتوویتەتە ژوورەوە؛ بۆ ڕێکخستن، پرۆفایل و پانێڵی مامۆستا پێویستە هەژمارێک دروست بکەیت یان بچیتە ژوورەوە.',
            ar: 'أنت تتصفح كضيف؛ لتعديل الإعدادات أو الملف الشخصي أو لوحة المعلم يرجى تسجيل الدخول أو إنشاء حساب.',
            en: 'You are browsing as a Guest. Please sign in or create an account to edit settings, profile, or access Teacher Panel.',
            syr: 'ܐܢܬ ܥܠܬ ܐܝܟ ܐܪܚܐ؛ ܠܛܘܟܣܐ ܐܘ ܦܪܘܦܝܠܐ ܐܘ ܠܘܚܐ ܕܡܠܦܢܐ ܐܠܨܐ ܕܬܥܘܠ ܒܚܘܫܒܢܐ.'
        }), 'info');
    }

    // ==========================================
    // 3. ROLE MANAGEMENT & INITIAL LAUNCH
    // ==========================================
    function updateRoleUI() {
        const cfUser = window.CloudflareLessons ? window.CloudflareLessons.getCurrentUser() : null;
        const profile = getUserProfile();
        const guestNow = isGuestSession();
        const role = guestNow ? 'guest' : ((cfUser && cfUser.role) || (profile && profile.role) || dataStore.getUserRole() || 'student');
        const isSuperAdmin = !guestNow && dataStore.isCurrentUserSuperAdmin();
        const currentLang = normLang(dataStore.getActiveLanguage(), 'ku_ba');
        const guestDisplayWord = msg5({ ku_ba: 'مێڤان', ku_so: 'میوان', ar: 'ضيف', en: 'Guest', syr: 'ܐܪܚܐ' });

        if (homeLangIndicator) {
            homeLangIndicator.textContent = langText(currentLang);
        }

        // Personalized Profile Info
        if (guestNow) {
            if (topUserName) topUserName.textContent = guestDisplayWord;
            if (topUserAvatar) {
                topUserAvatar.src = (profile && profile.avatar) || RANDOM_AVATARS[0];
            }
            if (topUserBio) topUserBio.style.display = 'none';
        } else if (cfUser) {
            if (topUserName) topUserName.textContent = locSys(cfUser.full_name) || tr('student_role', 'بەکارهێنەر');
            if (topUserAvatar) {
                topUserAvatar.src = (profile && profile.avatar) || (cfUser.role === 'teacher' ? RANDOM_AVATARS[2] : RANDOM_AVATARS[0]);
            }
            if (topUserBio) {
                const subText = (profile && profile.bio && profile.bio !== 'مامۆستا' && profile.bio !== 'قوتابی')
                    ? locSys(profile.bio)
                    : (cfUser.username ? `@${cfUser.username}` : '');
                if (subText) {
                    topUserBio.textContent = subText;
                    topUserBio.style.display = 'block';
                } else {
                    topUserBio.style.display = 'none';
                }
            }
        } else if (profile) {
            if (topUserName) topUserName.textContent = locSys(profile.name) || tr('student_role', 'بەکارهێنەر');
            if (topUserAvatar) {
                topUserAvatar.src = profile.avatar || RANDOM_AVATARS[0];
            }
            if (topUserBio) {
                if (profile.bio && profile.bio.trim()) {
                    topUserBio.textContent = locSys(profile.bio);
                    topUserBio.style.display = 'block';
                } else {
                    topUserBio.style.display = 'none';
                }
            }
        }

        // Guest vs Authenticated action visibility
        if (editMyProfileBtn) editMyProfileBtn.style.display = guestNow ? 'none' : 'inline-flex';
        if (openSettingsBtn) openSettingsBtn.style.display = guestNow ? 'none' : 'inline-flex';
        if (settingsToggleBtn) settingsToggleBtn.style.display = guestNow ? 'none' : '';
        if (editFollowedBtn) editFollowedBtn.style.display = guestNow ? 'none' : 'inline-flex';
        if (personalizedUserCard) {
            personalizedUserCard.style.cursor = guestNow ? 'default' : 'pointer';
            if (guestNow) {
                personalizedUserCard.removeAttribute('title');
            } else {
                personalizedUserCard.setAttribute('title', tr('edit_profile_title', 'کلیک بکە بۆ دەستکاریکردنی پرۆفایل'));
            }
        }

        // Default signout button appearance
        if (btnTopSignout) {
            if (guestNow) {
                btnTopSignout.innerHTML = `<i class="fas fa-sign-in-alt"></i> ${tr('login', 'چوونا ژوور')} / ${tr('register', 'تۆمارکرن')}`;
                btnTopSignout.style.background = 'rgba(37, 99, 235, 0.12)';
                btnTopSignout.style.color = 'var(--blue-accent)';
                btnTopSignout.style.borderColor = 'rgba(37, 99, 235, 0.3)';
            } else {
                btnTopSignout.innerHTML = `<i class="fas fa-sign-out-alt"></i> ${tr('logout', 'دەرکەفتن')}`;
                btnTopSignout.style.background = 'rgba(220,53,69,0.1)';
                btnTopSignout.style.color = '#dc3545';
                btnTopSignout.style.borderColor = 'rgba(220,53,69,0.25)';
            }
        }

        const resolveProfileTeacherObj = () => {
            const pTid = profile && profile.teacherId ? String(profile.teacherId) : '';
            const cfUid = cfUser && cfUser.id ? String(cfUser.id) : '';
            const cfUname = cfUser && cfUser.username ? String(cfUser.username) : '';
            const found = (pTid && dataStore.getTeacherById(pTid))
                || (cfUid && dataStore.getTeacherById(cfUid))
                || (cfUname && dataStore.getTeacherById(cfUname))
                || (isSuperAdmin && dataStore.getTeacherById('t_hussein'))
                || dataStore.getCurrentTeacher();
            if (found) return found;
            if (cfUser && (cfUser.role === 'teacher' || cfUser.role === 'admin')) {
                return {
                    id: isSuperAdmin ? 't_hussein' : (cfUid || cfUname),
                    cfUserId: cfUid,
                    username: cfUname,
                    name: cfUser.full_name || cfUname,
                    socialLinks: (cfUser.settings && cfUser.settings.socialLinks) || (profile && profile.socialLinks) || {}
                };
            }
            if (profile && (profile.role === 'teacher' || profile.role === 'admin') && (pTid || profile.username)) {
                return {
                    id: pTid || profile.username,
                    username: profile.username || '',
                    socialLinks: profile.socialLinks || {}
                };
            }
            return null;
        };
        const activeHomeTeacher = (!guestNow && (isSuperAdmin || role === 'teacher')) ? resolveProfileTeacherObj() : null;
        let activeTeacherUrl = (activeHomeTeacher && typeof dataStore.getTeacherProfileUrl === 'function')
            ? dataStore.getTeacherProfileUrl(activeHomeTeacher)
            : '';
        if (!activeTeacherUrl && activeHomeTeacher) {
            const tKey = activeHomeTeacher.username || activeHomeTeacher.id || activeHomeTeacher.cfUserId || '';
            if (tKey) activeTeacherUrl = `teacher-profile.html?teacher=${encodeURIComponent(String(tKey))}`;
        }

        if (personalizedUserCard && !guestNow) {
            personalizedUserCard.dataset.profileUrl = activeTeacherUrl || '';
            if (activeTeacherUrl) {
                personalizedUserCard.setAttribute('title', tr('nav_public_profile', 'پڕۆفایلێ من یێ گشتی'));
            }
        } else if (personalizedUserCard) {
            personalizedUserCard.dataset.profileUrl = '';
        }

        if (topUserSocialIcons) {
            const iconsHtml = (!guestNow && activeHomeTeacher && typeof dataStore.renderTeacherSocialIconsHtml === 'function')
                ? dataStore.renderTeacherSocialIconsHtml(activeHomeTeacher, 22)
                : '';
            topUserSocialIcons.innerHTML = iconsHtml;
            topUserSocialIcons.style.display = iconsHtml ? 'flex' : 'none';
        }

        if (isSuperAdmin) {
            if (homeRoleBadge) {
                homeRoleBadge.className = 'role-badge-pill admin';
                homeRoleBadge.style.background = '';
                homeRoleBadge.style.color = '';
                homeRoleText.innerHTML = `<i class="fas fa-shield-alt"></i> ${tr('admin_role', 'ئەدمین')}`;
            }
            if (homeAdminLink) homeAdminLink.style.display = 'inline-flex';
            if (homeTeacherLink) homeTeacherLink.style.display = 'inline-flex';
            if (homeTopbarTeacherBtn) homeTopbarTeacherBtn.style.display = 'inline-flex';
            if (homePublicProfileLink) {
                homePublicProfileLink.style.display = activeTeacherUrl ? 'inline-flex' : 'none';
                if (activeTeacherUrl) homePublicProfileLink.href = activeTeacherUrl;
            }
            if (homeCopyProfileLinkBtn) homeCopyProfileLinkBtn.style.display = activeTeacherUrl ? 'inline-flex' : 'none';
            if (pendingTeacherVerifyBtn) pendingTeacherVerifyBtn.style.display = 'none';
        } else if (role === 'teacher') {
            const teacherRec = activeHomeTeacher || dataStore.getCurrentTeacher();
            const isVerifiedCfTeacher = Boolean(cfUser && cfUser.role === 'teacher' && cfUser.status === 'approved');
            const teacherStatus = isVerifiedCfTeacher
                ? 'approved'
                : ((cfUser && cfUser.status === 'rejected') || (teacherRec && teacherRec.status === 'rejected')
                    ? 'rejected'
                    : ((teacherRec && teacherRec.status) || (profile && profile.teacherStatus) || 'pending'));

            if (teacherStatus === 'approved') {
                if (homeRoleBadge) {
                    homeRoleBadge.className = 'role-badge-pill teacher';
                    homeRoleBadge.style.background = '';
                    homeRoleBadge.style.color = '';
                    homeRoleText.innerHTML = `<i class="fas fa-chalkboard-teacher"></i> ${tr('teacher_role', 'مامۆستا')}`;
                }
                if (homeTeacherLink) homeTeacherLink.style.display = 'inline-flex';
                if (homeTopbarTeacherBtn) homeTopbarTeacherBtn.style.display = 'inline-flex';
                if (homePublicProfileLink) {
                    homePublicProfileLink.style.display = activeTeacherUrl ? 'inline-flex' : 'none';
                    if (activeTeacherUrl) homePublicProfileLink.href = activeTeacherUrl;
                }
                if (homeCopyProfileLinkBtn) homeCopyProfileLinkBtn.style.display = activeTeacherUrl ? 'inline-flex' : 'none';
                if (pendingTeacherVerifyBtn) pendingTeacherVerifyBtn.style.display = 'none';
            } else {
                if (homeRoleBadge) {
                    homeRoleBadge.className = 'role-badge-pill';
                    homeRoleBadge.style.background = 'rgba(245, 158, 11, 0.15)';
                    homeRoleBadge.style.color = '#d97706';
                    homeRoleText.innerHTML = teacherStatus === 'rejected'
                        ? `<i class="fas fa-ban"></i> ${tr('teacher_role', 'مامۆستا')} (✕)`
                        : `<i class="fas fa-clock"></i> ${tr('teacher_role', 'مامۆستا')} (⏳)`;
                }
                if (homeTeacherLink) homeTeacherLink.style.display = 'none';
                if (homeTopbarTeacherBtn) homeTopbarTeacherBtn.style.display = 'none';
                if (homePublicProfileLink) homePublicProfileLink.style.display = 'none';
                if (homeCopyProfileLinkBtn) homeCopyProfileLinkBtn.style.display = 'none';
                if (pendingTeacherVerifyBtn) pendingTeacherVerifyBtn.style.display = 'inline-flex';
            }
            if (homeAdminLink) homeAdminLink.style.display = 'none';
        } else if (role === 'guest') {
            if (homeRoleBadge) {
                homeRoleBadge.className = 'role-badge-pill';
                homeRoleBadge.style.background = 'rgba(100, 116, 139, 0.15)';
                homeRoleBadge.style.color = 'var(--secondary-text)';
                homeRoleText.innerHTML = `<i class="fas fa-user-clock"></i> ${guestDisplayWord}`;
            }
            if (homeTeacherLink) homeTeacherLink.style.display = 'none';
            if (homeTopbarTeacherBtn) homeTopbarTeacherBtn.style.display = 'none';
            if (homePublicProfileLink) homePublicProfileLink.style.display = 'none';
            if (homeCopyProfileLinkBtn) homeCopyProfileLinkBtn.style.display = 'none';
            if (homeAdminLink) homeAdminLink.style.display = 'none';
            if (pendingTeacherVerifyBtn) pendingTeacherVerifyBtn.style.display = 'none';
        } else {
            if (homeRoleBadge) {
                homeRoleBadge.className = 'role-badge-pill';
                homeRoleBadge.style.background = '';
                homeRoleBadge.style.color = '';
                homeRoleText.innerHTML = `<i class="fas fa-user-graduate"></i> ${tr('student_role', 'قوتابی')}`;
            }
            if (homeTeacherLink) homeTeacherLink.style.display = 'none';
            if (homeTopbarTeacherBtn) homeTopbarTeacherBtn.style.display = 'none';
            if (homePublicProfileLink) homePublicProfileLink.style.display = 'none';
            if (homeCopyProfileLinkBtn) homeCopyProfileLinkBtn.style.display = 'none';
            if (homeAdminLink) homeAdminLink.style.display = 'none';
            if (pendingTeacherVerifyBtn) pendingTeacherVerifyBtn.style.display = 'none';
        }

        try {
            if (typeof updateCfQuickComposeUI === 'function') {
                updateCfQuickComposeUI();
            }
        } catch (e) {
            console.warn('updateCfQuickComposeUI notice:', e);
        }

        try {
            renderGrades();
        } catch (e) {
            console.error('renderGrades error:', e);
        }

        try {
            if (typeof renderLearningTools === 'function') {
                renderLearningTools();
            }
        } catch (e) {
            console.error('renderLearningTools error:', e);
        }
    }

    // Open Role Selector Modal (blocked for Guests)
    if (openRoleSelectorBtn) {
        openRoleSelectorBtn.addEventListener('click', () => {
            if (isGuestSession()) {
                promptGuestAuthRequired();
                return;
            }
            if (roleModal) roleModal.style.display = 'flex';
        });
    }

    if (closeRoleModalBtn) {
        closeRoleModalBtn.addEventListener('click', () => {
            if (roleModal) roleModal.style.display = 'none';
        });
    }

    // Option 1: Choose Student -> Trigger Onboarding if no grades chosen
    if (chooseStudentBtn) {
        chooseStudentBtn.addEventListener('click', () => {
            if (isGuestSession()) {
                if (roleModal) roleModal.style.display = 'none';
                promptGuestAuthRequired();
                return;
            }
            dataStore.setUserRole('student');
            if (roleModal) roleModal.style.display = 'none';

            // Check if student has chosen grades
            if (!dataStore.hasStudentChosenGrades()) {
                openStudentOnboardingModal();
            } else {
                updateRoleUI();
            }
        });
    }

    // Option 2: Choose Teacher -> Register or Dashboard (never allow Guest)
    if (chooseTeacherBtn) {
        chooseTeacherBtn.addEventListener('click', () => {
            if (roleModal) roleModal.style.display = 'none';
            if (isGuestSession()) {
                promptGuestAuthRequired();
                return;
            }
            const cfNow = window.CloudflareLessons ? window.CloudflareLessons.getCurrentUser() : null;
            const currentTeacher = dataStore.getCurrentTeacher();
            if (dataStore.isCurrentUserSuperAdmin() || (cfNow && cfNow.role === 'teacher' && cfNow.status === 'approved') || (currentTeacher && currentTeacher.status === 'approved')) {
                dataStore.setUserRole('teacher');
                window.location.href = 'teacher-dashboard.html';
            } else if (teacherRegModal) {
                teacherRegModal.style.display = 'flex';
            }
        });
    }

    // Option 3: Super Admin Fast Track (Only if element exists)
    if (chooseAdminBtn) {
        chooseAdminBtn.addEventListener('click', () => {
            roleModal.style.display = 'none';
            activateSuperAdminMode();
        });
    }

    function activateSuperAdminMode() {
        localStorage.setItem('parwarda_admin_unlocked', 'true');
        localStorage.setItem('is_admin_mode_active', 'true');
        dataStore.setUserRole('super_admin');
        const cfNow = window.CloudflareLessons ? window.CloudflareLessons.getCurrentUser() : null;
        const profNow = getUserProfile();
        const resolvedT = (typeof dataStore.resolvePublishingTeacher === 'function')
            ? dataStore.resolvePublishingTeacher(cfNow)
            : { id: 't_hussein', name: (dataStore.getTeacherById('t_hussein') || {}).name || 'مامۆستا' };
        const resolvedAdminName = resolvedT.name || 'مامۆستا';
        const resolvedAdminId = resolvedT.id || 't_hussein';
        const adminTeacher = (resolvedAdminId === 't_hussein' ? dataStore.getTeacherById('t_hussein') : dataStore.getTeacherById(resolvedAdminId)) || {
            id: resolvedAdminId,
            name: resolvedAdminName,
            username: (cfNow && cfNow.username) || '',
            avatar: (profNow && profNow.avatar) || '',
            subject: 'کیمیا (Chemistry)',
            viewsCount: resolvedAdminId === 't_hussein' ? 4250 : 0,
            grades: ['10', '11', '12', '9'],
            lang: 'ku_ba',
            status: 'approved'
        };
        dataStore.setCurrentTeacher(adminTeacher);
        updateRoleUI();
        showAppToast(msg5({
            ku_ba: `بەخێربێیت ${locSys(resolvedAdminName)}! دەسەڵاتی ئەدمینی گشتی چالاک کرا.`,
            ku_so: `بەخێربێیت ${locSys(resolvedAdminName)}! دەسەڵاتی ئەدمینی گشتی چالاک کرا.`,
            ar: `مرحباً ${locSys(resolvedAdminName)}! تم تفعيل صلاحيات المشرف العام.`,
            en: `Welcome ${locSys(resolvedAdminName)}! Super Admin mode activated.`,
            syr: `ܒܫܝܢܐ ${locSys(resolvedAdminName)}! ܫܘܠܛܢܐ ܕܡܕܒܪܢܐ ܓܘܢܝܐ ܐܬܬܥܝܪ.`
        }), 'success');
        window.location.href = 'admin-panel.html';
    }

    // ==========================================
    // 4. STUDENT ONBOARDING MODAL
    // ==========================================
    const onboardOpenAuthBtn = document.getElementById('onboard-open-auth-btn');
    const onboardAvatarPreview = document.getElementById('onboard-avatar-preview');
    const onboardAvatarGallery = document.getElementById('onboard-student-avatar-gallery');
    let onboardSelectedAvatar = (window.AvatarPresets && window.AvatarPresets.getDefaultAvatar('student')) || '';

    function openStudentOnboardingModal() {
        const existingFollowed = dataStore.getStudentGrades() || [];
        createGradeCheckboxes(onboardGradesGrid, existingFollowed);

        const storedProfile = getUserProfile();
        const storedUser = getStoredUser();
        onboardSelectedAvatar = (storedProfile && storedProfile.avatar)
            || (storedUser && storedUser.photoURL)
            || (window.AvatarPresets && window.AvatarPresets.getDefaultAvatar('student'))
            || '';
        if (onboardAvatarPreview && onboardSelectedAvatar) {
            onboardAvatarPreview.src = onboardSelectedAvatar;
        }
        if (onboardAvatarGallery && window.AvatarPresets) {
            window.AvatarPresets.renderAvatarPicker(onboardAvatarGallery, {
                role: 'student',
                selectedUrl: onboardSelectedAvatar,
                compact: true,
                showHeader: false,
                onSelect: (url) => {
                    onboardSelectedAvatar = url;
                    if (onboardAvatarPreview) onboardAvatarPreview.src = url;
                }
            });
        }

        if (studentGradesModal) studentGradesModal.style.display = 'flex';
    }

    if (onboardOpenAuthBtn) {
        onboardOpenAuthBtn.addEventListener('click', () => {
            if (studentGradesModal) studentGradesModal.style.display = 'none';
            if (mainAppContainer) mainAppContainer.style.display = 'none';
            if (authGateScreen) authGateScreen.style.display = 'flex';
        });
    }

    presetGradesBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const preset = btn.getAttribute('data-preset');
            let ids = [];
            if (preset === 'high') ids = ['10', '11', '12'];
            else if (preset === 'middle') ids = ['7', '8', '9'];
            else if (preset === 'primary') ids = ['1', '2', '3', '4', '5', '6'];
            else if (preset === 'all') ids = gradesConfig.map(g => g.id);

            createGradeCheckboxes(onboardGradesGrid, ids, { scrollToBranch: preset === 'high' || preset === 'all' });
        });
    });

    if (saveStudentGradesBtn) {
        saveStudentGradesBtn.addEventListener('click', () => {
            const checkedBoxes = onboardGradesGrid ? onboardGradesGrid.querySelectorAll('input[type="checkbox"]:checked') : [];
            const selected = Array.from(checkedBoxes).map(cb => cb.value);

            if (selected.length === 0) {
                showAppToast(msg5({
                    ku_ba: 'تکایە بەلایەنی کەمەوە پۆلێک هەڵبژێرە.',
                    ku_so: 'تکایە بەلایەنی کەمەوە پۆلێک هەڵبژێرە.',
                    ar: 'يرجى اختيار صف واحد على الأقل.',
                    en: 'Please select at least one grade.',
                    syr: 'ܒܒܥܘ ܓܒܝ ܚܕ ܣܕܪܐ ܡܝܬܪܐܝܬ.'
                }), 'error');
                return;
            }
            if (!validateAndSaveHighBranch(selected, 'onboard')) return;
            if (!validateAndSaveDept(selected, 'onboard')) return;

            const chosenAvatar = onboardSelectedAvatar || (window.AvatarPresets ? window.AvatarPresets.getDefaultAvatar('student') : RANDOM_AVATARS[0]);

            // Ensure a local student session exists if user jumped straight into onboarding, or update chosen avatar
            const currentStoredUser = getStoredUser();
            const currentStoredProfile = getUserProfile();
            if (!currentStoredUser && !(window.CloudflareLessons && window.CloudflareLessons.getCurrentUser())) {
                const localStudent = {
                    uid: 'student_' + Date.now(),
                    displayName: 'قوتابی',
                    email: '',
                    photoURL: chosenAvatar,
                    isGuest: true
                };
                saveUserSession(localStudent);
                saveUserProfile({
                    name: 'قوتابی',
                    role: 'student',
                    avatar: chosenAvatar,
                    bio: 'پۆلێن هەلبژارتی',
                    isProfileComplete: true,
                    isGuest: true,
                    updatedAt: Date.now()
                });
                dataStore.setUserRole('student');
            } else if (chosenAvatar) {
                if (currentStoredUser) {
                    currentStoredUser.photoURL = chosenAvatar;
                    saveUserSession(currentStoredUser);
                }
                if (currentStoredProfile) {
                    currentStoredProfile.avatar = chosenAvatar;
                    saveUserProfile(currentStoredProfile);
                }
            }

            dataStore.setStudentGrades(selected);
            const curSel = (typeof dataStore.getStudentUnivSelection === 'function') ? dataStore.getStudentUnivSelection() : { uniId: '', deptId: '', stage: '' };
            const onboardBranch = typeof dataStore.getStudentHighBranch === 'function' ? dataStore.getStudentHighBranch() : '';
            const onboardGradeBranches = typeof dataStore.getStudentGradeBranches === 'function' ? dataStore.getStudentGradeBranches() : {};
            const onboardingSyncPayload = {
                grades: selected,
                highSchoolBranch: onboardBranch,
                gradeBranches: onboardGradeBranches,
                departments: getMyDepts(),
                selectedUniversityId: curSel.uniId || '',
                selectedDepartmentId: curSel.deptId || '',
                selectedStage: curSel.stage || '',
                pinnedTeachers: dataStore.getPinnedTeacherIds ? dataStore.getPinnedTeacherIds() : [],
                avatar: chosenAvatar
            };
            if (typeof dataStore.syncUserPreferencesToCloud === 'function') {
                dataStore.syncUserPreferencesToCloud(onboardingSyncPayload);
            } else if (window.CloudflareLessons && window.CloudflareLessons.getCurrentUser()) {
                window.CloudflareLessons.saveUserSettingsToServer(onboardingSyncPayload);
            }
            if (studentGradesModal) studentGradesModal.style.display = 'none';
            if (authGateScreen) authGateScreen.style.display = 'none';
            if (mainAppContainer) mainAppContainer.style.display = 'block';
            isShowingAllTemporarily = false;
            updateRoleUI();
            try { window.dispatchEvent(new CustomEvent('tpEnterMainHome')); } catch (e) {}
            showAppToast(msg5({
                ku_ba: 'پۆلێن تە هاتنە پاراستن! هەرگاڤ دشێی د زەبتێ دا پۆلێن دی زێدە بکەی.',
                ku_so: 'پۆلەکانت پاشەکەوتکران! هەمیشە دەتوانیت لە ڕێکخستنەکاندا پۆلی تر زیاد بکەیت.',
                ar: 'تم حفظ صفوفك! يمكنك إضافة المزيد في أي وقت من الإعدادات.',
                en: 'Your grades are saved! You can add more anytime in Settings.',
                syr: 'ܣܕܪ̈ܝܟ ܐܬܢܛܪܘ! ܟܠܙܒܢ ܡܨܝܬ ܬܘܣܦ ܣܕܪ̈ܐ ܐܚܪ̈ܢܐ ܡܢ ܛܘܟܣ̈ܐ.'
            }), 'success');
            if (window.TPPwaManager && typeof window.TPPwaManager.promptDownloadForSettings === 'function') {
                setTimeout(() => {
                    window.TPPwaManager.promptDownloadForSettings({ source: 'onboarding', forcePrompt: true });
                }, 180);
            }
        });
    }

    // ==========================================
    // 5. SETTINGS MODAL (بەشێ ڕێکخستن)
    // ==========================================
    function openSettingsModal() {
        if (isGuestSession()) {
            promptGuestAuthRequired();
            return;
        }
        const currentFollowed = dataStore.getStudentGrades() || ['10', '11', '12'];
        createGradeCheckboxes(settingsGradesGrid, currentFollowed);

        // Language Radios
        const currentLang = dataStore.getActiveLanguage();
        document.querySelectorAll('#settings-lang-grid .lang-radio-box').forEach(box => {
            const radio = box.querySelector('input[type="radio"]');
            if (box.getAttribute('data-lang') === currentLang) {
                box.classList.add('active');
                if (radio) radio.checked = true;
            } else {
                box.classList.remove('active');
                if (radio) radio.checked = false;
            }
        });

        if (settingsModal) settingsModal.style.display = 'flex';
    }

    if (settingsToggleBtn) settingsToggleBtn.addEventListener('click', openSettingsModal);
    if (openSettingsBtn) openSettingsBtn.addEventListener('click', openSettingsModal);
    if (editFollowedBtn) editFollowedBtn.addEventListener('click', openSettingsModal);

    if (closeSettingsBtn) {
        closeSettingsBtn.addEventListener('click', () => {
            if (settingsModal) settingsModal.style.display = 'none';
        });
    }

    // Language radio clicks inside settings
    document.querySelectorAll('#settings-lang-grid .lang-radio-box').forEach(box => {
        box.addEventListener('click', () => {
            document.querySelectorAll('#settings-lang-grid .lang-radio-box').forEach(b => b.classList.remove('active'));
            box.classList.add('active');
            const radio = box.querySelector('input[type="radio"]');
            if (radio) radio.checked = true;
        });
    });

    if (settingsCheckAllBtn) {
        settingsCheckAllBtn.addEventListener('click', () => {
            createGradeCheckboxes(settingsGradesGrid, gradesConfig.map(g => g.id), { scrollToBranch: true });
        });
    }

    if (settingsCheckHighBtn) {
        settingsCheckHighBtn.addEventListener('click', () => {
            createGradeCheckboxes(settingsGradesGrid, ['10', '11', '12'], { scrollToBranch: true });
        });
    }

    // Theme buttons inside settings
    if (setLightThemeBtn) {
        setLightThemeBtn.addEventListener('click', () => {
            document.documentElement.setAttribute('data-theme', 'light');
            localStorage.setItem('userTheme', 'light');
            if (window.CloudflareLessons) {
                window.CloudflareLessons.saveUserSettingsToServer({ theme: 'light' });
            }
        });
    }

    if (setDarkThemeBtn) {
        setDarkThemeBtn.addEventListener('click', () => {
            document.documentElement.setAttribute('data-theme', 'dark');
            localStorage.setItem('userTheme', 'dark');
            if (window.CloudflareLessons) {
                window.CloudflareLessons.saveUserSettingsToServer({ theme: 'dark' });
            }
        });
    }

    // Save All Settings (also syncs to Cloudflare /settings)
    if (saveAllSettingsBtn) {
        saveAllSettingsBtn.addEventListener('click', async () => {
            if (isGuestSession()) {
                if (settingsModal) settingsModal.style.display = 'none';
                promptGuestAuthRequired();
                return;
            }
            const checkedBoxes = settingsGradesGrid ? settingsGradesGrid.querySelectorAll('input[type="checkbox"]:checked') : [];
            const selected = Array.from(checkedBoxes).map(cb => cb.value);

            if (selected.length > 0 && !validateAndSaveHighBranch(selected, 'settings')) return;
            if (selected.length > 0 && !validateAndSaveDept(selected, 'settings')) return;
            if (selected.length > 0) {
                dataStore.setStudentGrades(selected);
            }

            const pickedLangRadio = document.querySelector('#settings-lang-grid input[type="radio"]:checked');
            const pickedLang = (pickedLangRadio && pickedLangRadio.value) || dataStore.getActiveLanguage();
            if (pickedLangRadio && pickedLangRadio.value) {
                dataStore.setActiveLanguage(pickedLangRadio.value);
            }

            const activeTheme = document.documentElement.getAttribute('data-theme') || localStorage.getItem('userTheme') || 'light';

            if (settingsModal) settingsModal.style.display = 'none';
            isShowingAllTemporarily = false;
            updateRoleUI();

            const settingsUnivSel = (typeof dataStore.getStudentUnivSelection === 'function') ? dataStore.getStudentUnivSelection() : { uniId: '', deptId: '', stage: '' };
            const settingsBranch = typeof dataStore.getStudentHighBranch === 'function' ? dataStore.getStudentHighBranch() : '';
            const settingsGradeBranches = typeof dataStore.getStudentGradeBranches === 'function' ? dataStore.getStudentGradeBranches() : {};
            const settingsSyncPayload = {
                grades: selected.length > 0 ? selected : dataStore.getStudentGrades(),
                highSchoolBranch: settingsBranch,
                gradeBranches: settingsGradeBranches,
                departments: getMyDepts(),
                selectedUniversityId: settingsUnivSel.uniId || '',
                selectedDepartmentId: settingsUnivSel.deptId || '',
                selectedStage: settingsUnivSel.stage || '',
                pinnedTeachers: dataStore.getPinnedTeacherIds ? dataStore.getPinnedTeacherIds() : [],
                lang: pickedLang,
                theme: activeTheme
            };

            if (window.CloudflareLessons && window.CloudflareLessons.getCurrentUser()) {
                try {
                    await window.CloudflareLessons.saveUserSettingsToServer(settingsSyncPayload);
                } catch (e) {}
                showAppToast(msg5({
                    ku_ba: 'ڕێکخستنەکان لسەر هەژمارا تە ل سێرڤەری هاتنە پاراستن. ✅',
                    ku_so: 'ڕێکخستنەکان لەسەر هەژمارەکەت لە سێرڤەر پارێزران. ✅',
                    ar: 'تم حفظ الإعدادات على حسابك في الخادم. ✅',
                    en: 'Settings saved to your server account. ✅',
                    syr: 'ܛܘܟܣ̈ܐ ܐܬܢܛܪܘ ܥܠ ܚܘܫܒܢܟ ܒܣܪܒܪ. ✅'
                }), 'success');
            } else {
                if (typeof dataStore.syncUserPreferencesToCloud === 'function') {
                    dataStore.syncUserPreferencesToCloud(settingsSyncPayload);
                }
                showAppToast(tr('saved_success', 'ڕێکخستنەکان بە سەرکەوتوویی پاشەکەوت کران.'), 'success');
            }

            if (window.TPPwaManager && typeof window.TPPwaManager.promptDownloadForSettings === 'function') {
                setTimeout(() => {
                    window.TPPwaManager.promptDownloadForSettings({ source: 'settings', forcePrompt: true });
                }, 120);
            }
        });
    }

    // ==========================================
    // 6. TEACHER ONBOARDING FORM
    // ==========================================
    if (closeTeacherRegBtn) {
        closeTeacherRegBtn.addEventListener('click', () => {
            if (teacherRegModal) teacherRegModal.style.display = 'none';
        });
    }

    if (teacherRegForm) {
        teacherRegForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('reg-teacher-name').value.trim();
            const subject = document.getElementById('reg-teacher-subject').value.trim();
            const contact = document.getElementById('reg-teacher-contact').value.trim();
            const langEl = document.getElementById('reg-teacher-lang');
            const rawLang = langEl ? langEl.value.trim() : '';
            if (!rawLang) {
                showAppToast(tr('lang_required_error', 'تکایە زمانێ بەلاڤکرنێ هەلبژێرە!'), 'error');
                if (langEl) langEl.focus();
                return;
            }
            const lang = normLang(rawLang, 'ku_ba');
            const select = document.getElementById('reg-teacher-grades');
            const selectedGrades = Array.from(select.selectedOptions).map(opt => opt.value);

            const isAdminUser = dataStore.isCurrentUserSuperAdmin();
            const newTeacher = dataStore.saveTeacher({
                name: name,
                subject: subject,
                email: contact.includes('@') ? contact : '',
                phone: !contact.includes('@') ? contact : '',
                grades: selectedGrades.length ? selectedGrades : ['10', '11', '12'],
                lang: lang,
                dialect: typeof window.langToDialect === 'function' ? window.langToDialect(lang) : lang,
                status: isAdminUser ? 'approved' : 'pending',
                viewsCount: 15
            });

            dataStore.setUserRole('teacher');
            teacherRegModal.style.display = 'none';
            if (isAdminUser) {
                window.location.href = 'teacher-dashboard.html';
            } else {
                openTeacherVerifyModal(newTeacher);
            }
        });
    }

    // ==========================================
    // 7. ADMIN FAST AUTH MODAL
    // ==========================================
    if (fastAdminAuthBtn) {
        fastAdminAuthBtn.addEventListener('click', () => {
            if (loginModal) loginModal.style.display = 'none';
            activateSuperAdminMode();
        });
    }

    // ==========================================
    // 8. RANDOM AVATARS & PROFILE MANAGEMENT
    // ==========================================
    const RANDOM_AVATARS = (window.AvatarPresets && window.AvatarPresets.ALL_AVATARS.length)
        ? window.AvatarPresets.ALL_AVATARS.map(a => a.url)
        : [
            'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="%230ea5e9"/><polygon points="20,45 50,30 80,45 50,60" fill="%231e293b"/></svg>'
        ];

    function getRandomAvatar(role = 'student') {
        if (window.AvatarPresets) {
            return window.AvatarPresets.getRandomAvatar(role);
        }
        const idx = Math.floor(Math.random() * RANDOM_AVATARS.length);
        return RANDOM_AVATARS[idx];
    }

    function getUserProfile() {
        try {
            const raw = localStorage.getItem('app_user_profile');
            return raw ? JSON.parse(raw) : null;
        } catch (e) {
            return null;
        }
    }

    function saveUserProfile(profileData) {
        if (!profileData) {
            try { localStorage.removeItem('app_user_profile'); } catch (e) {}
        } else {
            const safeVal = JSON.stringify(profileData);
            if (typeof window.safeLocalStorageSet === 'function') {
                window.safeLocalStorageSet('app_user_profile', safeVal);
            } else {
                try { localStorage.setItem('app_user_profile', safeVal); } catch (e) {}
            }
        }
    }

    // Toast Notification helper
    function showAppToast(message, type = 'info') {
        const container = document.getElementById('app-toast-container');
        if (!container) return;
        const toast = document.createElement('div');
        toast.className = `app-toast ${type}`;
        const iconClass = type === 'success' ? 'fa-check-circle' : (type === 'error' ? 'fa-exclamation-circle' : 'fa-info-circle');
        const color = type === 'success' ? '#28a745' : (type === 'error' ? '#dc3545' : '#4285F4');
        toast.innerHTML = `<i class="fas ${iconClass}" style="font-size:1.25rem; color:${color}; flex-shrink:0;"></i><span>${message}</span>`;
        container.appendChild(toast);
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(15px)';
            toast.style.transition = 'all 0.3s ease';
            setTimeout(() => toast.remove(), 300);
        }, 4000);
    }

    // Load initial user state (Firebase or Local Session)
    function getStoredUser() {
        try {
            const raw = localStorage.getItem('app_logged_in_user');
            return raw ? JSON.parse(raw) : null;
        } catch (e) {
            return null;
        }
    }

    function saveUserSession(user) {
        if (!user) {
            try { localStorage.removeItem('app_logged_in_user'); } catch (e) {}
        } else {
            const userData = {
                displayName: user.displayName || user.fullName || 'بەکارهێنەر',
                email: user.email || '',
                photoURL: user.photoURL || '',
                uid: user.uid || 'user-' + Date.now(),
                isGuest: Boolean(user.isGuest)
            };
            const safeVal = JSON.stringify(userData);
            if (typeof window.safeLocalStorageSet === 'function') {
                window.safeLocalStorageSet('app_logged_in_user', safeVal);
            } else {
                try { localStorage.setItem('app_logged_in_user', safeVal); } catch (e) {}
            }
        }
    }

    // ==========================================
    // 9. PROFILE SETUP MODAL CONTROLLER
    // (داخازا پرۆفایلی: مامۆستا یان قوتابی، وێنەی عەشوایی یان ئەپلۆد، تێبینی)
    // ==========================================
    const profileRoleStudentCard = document.getElementById('profile-role-student-card');
    const profileRoleTeacherCard = document.getElementById('profile-role-teacher-card');
    const profileTeacherFields = document.getElementById('profile-teacher-fields');
    const profileTeacherSubject = document.getElementById('profile-teacher-subject');
    const profileTeacherPhone = document.getElementById('profile-teacher-phone');
    const profileTeacherLang = document.getElementById('profile-teacher-lang');
    const profileInstSchool = document.getElementById('profile-inst-school');
    const profileInstUniv = document.getElementById('profile-inst-university');
    const profileInstInst = document.getElementById('profile-inst-institute');
    const profileSchoolGradesList = document.getElementById('profile-school-grades-list');
    const profileUnivDeptsWrap = document.getElementById('profile-univ-depts-wrap');
    const profileInstDeptsWrap = document.getElementById('profile-inst-depts-wrap');

    let profUnivPicker = null;
    let profInstPicker = null;

    function populateProfileTeacherScopeOptions(existingTeacher) {
        const gradesCfg = (window.GRADES_CONFIG || []).filter(g => g.id !== 'univ');
        const curGrades = (existingTeacher && Array.isArray(existingTeacher.grades)) ? existingTeacher.grades.map(String) : ['10', '11', '12'];
        const curDepts = (existingTeacher && Array.isArray(existingTeacher.departments)) ? existingTeacher.departments.map(String) : [];
        const allDepts = (typeof dataStore.getUniversityDepartments === 'function')
            ? dataStore.getUniversityDepartments()
            : (Array.isArray(window.UNIVERSITY_DEPARTMENTS) ? window.UNIVERSITY_DEPARTMENTS : []);
        const uDepts = allDepts.filter(d => d.category !== 'polytechnic');
        const pDepts = allDepts.filter(d => d.category === 'polytechnic');

        const hasSchool = curGrades.some(g => g !== 'univ');
        const hasUniv = curDepts.some(id => uDepts.some(d => d.id === id));
        const hasInst = curDepts.some(id => pDepts.some(d => d.id === id));

        if (profileInstSchool) profileInstSchool.checked = existingTeacher ? hasSchool : true;
        if (profileInstUniv) profileInstUniv.checked = hasUniv;
        if (profileInstInst) profileInstInst.checked = hasInst;

        if (profileSchoolGradesList) {
            profileSchoolGradesList.innerHTML = gradesCfg.map(g => `
                <label style="display:inline-flex; align-items:center; gap:4px; padding:4px 8px; border-radius:7px; border:1px solid var(--border-color); background:var(--surface-color); font-size:0.75rem; cursor:pointer;">
                    <input type="checkbox" class="prof-grade-cb" value="${g.id}" ${curGrades.includes(String(g.id)) ? 'checked' : ''}>
                    <span>${localGradeName(g.id, g.shortName || g.name)}</span>
                </label>
            `).join('');
        }
        if (profileUnivDeptsWrap) {
            const univHeader = msg5({
                ku_ba: 'بەشێن زانکۆیێ (ئێکەم جار زانکۆ پاش بەش):',
                ku_so: 'بەشەکانی زانکۆ (سەرەتا زانکۆ پاشان بەش):',
                ar: 'أقسام الجامعة (الجامعة أولاً ثم القسم):',
                en: 'University Departments (University first, then Dept):',
                syr: 'ܦܠܓ̈ܐ ܕܒܝܬ ܨܘܒܐ (ܩܕܡܐܝܬ ܒܝܬ ܨܘܒܐ ܘܒܬܪܟܢ ܦܠܓܐ):'
            });
            profileUnivDeptsWrap.innerHTML = `<div style="font-size:0.75rem; font-weight:700; color:#7209b7; margin-bottom:6px;">${univHeader}</div><div id="prof-univ-picker-box"></div>`;
            const uBox = document.getElementById('prof-univ-picker-box');
            if (uBox && typeof dataStore.mountDepartmentPicker === 'function') {
                profUnivPicker = dataStore.mountDepartmentPicker(uBox, {
                    mode: 'multi',
                    categoryFilter: 'university',
                    selectedDeptIds: curDepts.filter(id => uDepts.some(d => d.id === id))
                });
            }
        }
        if (profileInstDeptsWrap) {
            const instHeader = msg5({
                ku_ba: 'بەشێن پەیمانگایان (ئێکەم جار پەیمانگا پاش بەش):',
                ku_so: 'بەشەکانی پەیمانگاکان (سەرەتا پەیمانگا پاشان بەش):',
                ar: 'أقسام المعاهد (المعهد أولاً ثم القسم):',
                en: 'Institute Departments (Institute first, then Dept):',
                syr: 'ܦܠܓ̈ܐ ܕܡܥܗܕ̈ܐ (ܩܕܡܐܝܬ ܡܥܗܕܐ ܘܒܬܪܟܢ ܦܠܓܐ):'
            });
            profileInstDeptsWrap.innerHTML = `<div style="font-size:0.75rem; font-weight:700; color:#0284c7; margin-bottom:6px;">${instHeader}</div><div id="prof-inst-picker-box"></div>`;
            const iBox = document.getElementById('prof-inst-picker-box');
            if (iBox && typeof dataStore.mountDepartmentPicker === 'function') {
                profInstPicker = dataStore.mountDepartmentPicker(iBox, {
                    mode: 'multi',
                    categoryFilter: 'institute',
                    selectedDeptIds: curDepts.filter(id => pDepts.some(d => d.id === id))
                });
            }
        }
        const syncTeacherBranchBlock = () => {
            const profBranchBlock = document.getElementById('profile-teacher-branch-block');
            if (!profBranchBlock || !profileSchoolGradesList) return;
            const showSchool = !profileInstSchool || profileInstSchool.checked;
            const checkedTrack = showSchool
                ? HIGH_TRACK_GRADES.filter(g => !!profileSchoolGradesList.querySelector(`.prof-grade-cb[value="${g}"]:checked`))
                : [];
            if (checkedTrack.length > 0) {
                renderHighBranchBlock('profile-teacher', checkedTrack);
                profBranchBlock.style.display = 'block';
            } else {
                profBranchBlock.style.display = 'none';
            }
        };
        if (profileSchoolGradesList) {
            profileSchoolGradesList.onchange = syncTeacherBranchBlock;
        }
        const syncVis = () => {
            if (profileSchoolGradesList && profileInstSchool) profileSchoolGradesList.style.display = profileInstSchool.checked ? 'flex' : 'none';
            if (profileUnivDeptsWrap && profileInstUniv) profileUnivDeptsWrap.style.display = profileInstUniv.checked ? 'block' : 'none';
            if (profileInstDeptsWrap && profileInstInst) profileInstDeptsWrap.style.display = profileInstInst.checked ? 'block' : 'none';
            syncTeacherBranchBlock();
        };
        [profileInstSchool, profileInstUniv, profileInstInst].forEach(el => {
            if (el && !el._boundProfScope) {
                el._boundProfScope = true;
                el.addEventListener('change', syncVis);
            }
        });
        syncVis();
    }
    const profilePreviewAvatar = document.getElementById('profile-preview-avatar');
    const profileAvatarGallery = document.getElementById('profile-avatar-gallery');
    const btnRandomAvatar = document.getElementById('btn-random-avatar');
    const profileAvatarUpload = document.getElementById('profile-avatar-upload');
    const avatarUploadProgress = document.getElementById('avatar-upload-progress');
    const avatarUploadPercent = document.getElementById('avatar-upload-percent');
    const avatarUploadBar = document.getElementById('avatar-upload-bar');
    const profileInputName = document.getElementById('profile-input-name');
    const profileInputBio = document.getElementById('profile-input-bio');
    const profileFormError = document.getElementById('profile-form-error');
    const btnSaveProfile = document.getElementById('btn-save-profile');
    const profileGuestSkipBtn = document.getElementById('profile-guest-skip-btn');
    const closeProfileSetupBtn = document.getElementById('close-profile-setup-btn');
    const profileAiSettingsCard = document.getElementById('profile-ai-settings-card');
    const profileGeminiKeyInput = document.getElementById('profile-gemini-key-input');
    const profileGeminiKeyToggle = document.getElementById('profile-gemini-key-toggle');
    const profileGeminiModelSelect = document.getElementById('profile-gemini-model-select');
    const profileGeminiStatus = document.getElementById('profile-gemini-status');
    const btnSaveProfileAiOnly = document.getElementById('btn-save-profile-ai-only');
    const profileSocialShareSection = document.getElementById('profile-social-share-section');
    const profSetupShareBox = document.getElementById('prof-setup-share-box');
    const profSetupShareUrl = document.getElementById('prof-setup-share-url');
    const profSetupCopyLinkBtn = document.getElementById('prof-setup-copy-link-btn');
    const profSetupOpenProfileLink = document.getElementById('prof-setup-open-profile-link');
    const PROFILE_SOCIAL_INPUT_IDS = {
        facebook: 'prof-setup-social-facebook',
        instagram: 'prof-setup-social-instagram',
        snapchat: 'prof-setup-social-snapchat',
        whatsapp: 'prof-setup-social-whatsapp',
        viber: 'prof-setup-social-viber',
        tiktok: 'prof-setup-social-tiktok',
        twitter: 'prof-setup-social-twitter',
        telegram: 'prof-setup-social-telegram',
        youtube: 'prof-setup-social-youtube',
        website: 'prof-setup-social-website'
    };

    // Teacher WhatsApp / Telegram Verification Modal Elements
    const teacherVerifyModal = document.getElementById('teacher-whatsapp-verify-modal');
    const teacherVerifyMsgPreview = document.getElementById('teacher-verify-msg-preview');
    const teacherSendWhatsappLink = document.getElementById('teacher-send-whatsapp-link');
    const teacherSendTelegramLink = document.getElementById('teacher-send-telegram-link');
    const copyAdminPhoneBtn = document.getElementById('copy-admin-phone-btn');
    const copyTeacherVerifyMsgBtn = document.getElementById('copy-teacher-verify-msg-btn');
    const teacherVerifyBrowseHomeBtn = document.getElementById('teacher-verify-browse-home-btn');

    const ADMIN_CONTACT_LOCAL = '07501990353';
    const ADMIN_CONTACT_INTL = '9647501990353';

    let currentSetupRole = 'student';
    let currentSetupAvatar = (window.AvatarPresets && window.AvatarPresets.getDefaultAvatar('student')) || RANDOM_AVATARS[0];
    let hasCustomSetupUpload = false;

    function buildTeacherVerificationMessage(teacherObj) {
        const t = teacherObj || {};
        const l = activeLangCode();
        if (l === 'en') {
            return [
                'Hello Admin, I am applying for a Teacher account:',
                `• Name: ${t.name || locSys('مامۆستایێ نوو')}`,
                `• Subject: ${locSubj(t.subject || 'کیمیا')}`,
                t.phone ? `• Phone: ${t.phone}` : null,
                t.email && !t.email.endsWith('@chem.vip') ? `• Email: ${t.email}` : null,
                t.id ? `• Request ID: ${t.id}` : null,
                'Please approve my teacher account. Thank you!'
            ].filter(Boolean).join('\n');
        }
        if (l === 'ar') {
            return [
                'مرحباً أستاذ حسين، أطلب الموافقة على حسابي كمعلم:',
                `• الاسم: ${t.name || locSys('مامۆستایێ نوو')}`,
                `• المادة: ${locSubj(t.subject || 'کیمیا')}`,
                t.phone ? `• الهاتف: ${t.phone}` : null,
                t.email && !t.email.endsWith('@chem.vip') ? `• البريد: ${t.email}` : null,
                t.id ? `• رمز الطلب: ${t.id}` : null,
                'يرجى تفعيل حسابي كمعلم. شكراً!'
            ].filter(Boolean).join('\n');
        }
        if (l === 'syr') {
            return [
                'ܫܠܡܐ ܡܠܦܢܐ ܚܘܣܝܢ، ܒܥܐ ܐܢܐ ܫܪܪܐ ܕܚܘܫܒܢܐ ܕܡܠܦܢܐ:',
                `• ܫܡܐ: ${t.name || locSys('مامۆستایێ نوو')}`,
                `• ܡܠܘܐܐ: ${locSubj(t.subject || 'کیمیا')}`,
                t.phone ? `• ܬܝܠܝܦܘܢ: ${t.phone}` : null,
                t.email && !t.email.endsWith('@chem.vip') ? `• ܒܝܠܕܪܐ: ${t.email}` : null,
                t.id ? `• ܟܘܕܐ ܕܫܐܠܬܐ: ${t.id}` : null,
                'ܒܒܥܘ ܩܒܘܠ ܚܘܫܒܢܝ ܐܝܟ ܡܠܦܢܐ. ܬܘܕܝ!'
            ].filter(Boolean).join('\n');
        }
        const lines = [
            'سڵاڤ مامۆستا حوسێن، ئەز داخوازیا بوونە مامۆستا ل ماڵپەڕێ فێرکاری دکەم:',
            `• ناڤ: ${t.name || locSys('مامۆستایێ نوو')}`,
            `• وانە / بابەت: ${t.subject || 'کیمیا (Chemistry)'}`,
            t.phone ? `• ژمارا مۆبایلێ: ${t.phone}` : null,
            t.email && !t.email.endsWith('@chem.vip') ? `• ئیمەیل: ${t.email}` : null,
            t.id ? `• کۆدێ داخوازیێ: ${t.id}` : null,
            'تکایە هەژمارا من وەک مامۆستا وەربگرە. سوپاس!'
        ].filter(Boolean);
        return lines.join('\n');
    }

    function openTeacherVerifyModal(teacherObj) {
        const storedProfile = getUserProfile();
        const storedUser = getStoredUser();
        const resolvedTeacher = teacherObj
            || (storedProfile && storedProfile.teacherId ? dataStore.getTeacherById(storedProfile.teacherId) : null)
            || dataStore.getCurrentTeacher()
            || {
                id: (storedProfile && storedProfile.teacherId) || '',
                name: (storedProfile && storedProfile.name) || (storedUser && storedUser.displayName) || locSys('مامۆستایێ نوو'),
                subject: (storedProfile && storedProfile.subject) || locSubj('کیمیا'),
                phone: (storedProfile && storedProfile.phone) || '',
                email: (storedUser && storedUser.email) || ''
            };

        const msgText = buildTeacherVerificationMessage(resolvedTeacher);
        const encodedMsg = encodeURIComponent(msgText);

        if (teacherVerifyMsgPreview) {
            teacherVerifyMsgPreview.textContent = msgText;
        }
        if (teacherSendWhatsappLink) {
            teacherSendWhatsappLink.href = `https://wa.me/${ADMIN_CONTACT_INTL}?text=${encodedMsg}`;
        }
        if (teacherSendTelegramLink) {
            teacherSendTelegramLink.href = `https://t.me/+${ADMIN_CONTACT_INTL}?text=${encodedMsg}`;
        }
        if (teacherVerifyModal) {
            teacherVerifyModal.style.display = 'flex';
        }
    }

    function copyTextQuietly(text, toastMsg) {
        const done = () => { if (toastMsg) showAppToast(toastMsg, 'success'); };
        const fallback = () => {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            try { document.execCommand('copy'); } catch (e) {}
            document.body.removeChild(ta);
            done();
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(done).catch(fallback);
        } else {
            fallback();
        }
    }

    function readProfileSetupSocialLinks() {
        const raw = {};
        Object.keys(PROFILE_SOCIAL_INPUT_IDS).forEach((key) => {
            const el = document.getElementById(PROFILE_SOCIAL_INPUT_IDS[key]);
            if (el) raw[key] = el.value.trim();
        });
        return (typeof dataStore.normalizeSocialLinks === 'function')
            ? dataStore.normalizeSocialLinks(raw)
            : raw;
    }

    function getAbsoluteTeacherProfileUrl(teacherObj) {
        if (!teacherObj || typeof dataStore.getTeacherProfileUrl !== 'function') return '';
        const rel = dataStore.getTeacherProfileUrl(teacherObj);
        if (!rel) return '';
        try { return new URL(rel, window.location.href).href; } catch (e) { return rel; }
    }

    if (homeCopyProfileLinkBtn) {
        homeCopyProfileLinkBtn.addEventListener('click', () => {
            const cfUserNow = window.CloudflareLessons ? window.CloudflareLessons.getCurrentUser() : null;
            const prof = getUserProfile();
            const isAdmin = dataStore.isCurrentUserSuperAdmin() || (cfUserNow && cfUserNow.role === 'admin');
            const teacherObj = (prof && prof.teacherId && dataStore.getTeacherById(prof.teacherId))
                || (cfUserNow && cfUserNow.id && dataStore.getTeacherById(String(cfUserNow.id)))
                || (cfUserNow && cfUserNow.username && dataStore.getTeacherById(String(cfUserNow.username)))
                || (isAdmin && dataStore.getTeacherById('t_hussein'))
                || dataStore.getCurrentTeacher()
                || (cfUserNow ? { id: isAdmin ? 't_hussein' : String(cfUserNow.id || ''), username: cfUserNow.username || '' } : null);
            const url = getAbsoluteTeacherProfileUrl(teacherObj);
            if (!url) return;
            copyTextQuietly(url, msg5({
                ku_ba: 'لینکێ پڕۆفایلێ تە هاتە کۆپیکرن! 🔗',
                ku_so: 'لینکی پرۆفایلەکەت کۆپی کرا! 🔗',
                ar: 'تم نسخ رابط ملفك الشخصي! 🔗',
                en: 'Your public profile link has been copied! 🔗',
                syr: 'ܐܣܘܪܐ ܕܦܪܘܦܝܠܟ ܐܬܢܣܟ! 🔗'
            }));
        });
    }

    if (profSetupCopyLinkBtn) {
        profSetupCopyLinkBtn.addEventListener('click', () => {
            const url = profSetupShareUrl ? profSetupShareUrl.value.trim() : '';
            if (!url) return;
            copyTextQuietly(url, msg5({
                ku_ba: 'لینکێ پڕۆفایلێ تە هاتە کۆپیکرن! 🔗',
                ku_so: 'لینکی پرۆفایلەکەت کۆپی کرا! 🔗',
                ar: 'تم نسخ رابط ملفك الشخصي! 🔗',
                en: 'Your public profile link has been copied! 🔗',
                syr: 'ܐܣܘܪܐ ܕܦܪܘܦܝܠܟ ܐܬܢܣܟ! 🔗'
            }));
        });
    }

    if (copyAdminPhoneBtn) {
        copyAdminPhoneBtn.addEventListener('click', () => {
            copyTextQuietly(ADMIN_CONTACT_LOCAL, msg5({
                ku_ba: `ژمارا (${ADMIN_CONTACT_LOCAL}) هاتە کۆپیکرن!`,
                ku_so: `ژمارەی (${ADMIN_CONTACT_LOCAL}) کۆپی کرا!`,
                ar: `تم نسخ الرقم (${ADMIN_CONTACT_LOCAL})!`,
                en: `Number (${ADMIN_CONTACT_LOCAL}) copied!`,
                syr: `ܡܢܝܢܐ (${ADMIN_CONTACT_LOCAL}) ܐܬܢܣܟ!`
            }));
        });
    }

    if (copyTeacherVerifyMsgBtn) {
        copyTeacherVerifyMsgBtn.addEventListener('click', () => {
            const msg = teacherVerifyMsgPreview ? teacherVerifyMsgPreview.textContent : '';
            if (msg) copyTextQuietly(msg, msg5({
                ku_ba: 'دەقێ نامەیێ هاتە کۆپیکرن!',
                ku_so: 'دەقی نامەکە کۆپی کرا!',
                ar: 'تم نسخ نص الرسالة!',
                en: 'Message text copied!',
                syr: 'ܟܬܝܒܬܐ ܕܐܓܪܬܐ ܐܬܢܣܟܬ!'
            }));
        });
    }

    if (teacherSendTelegramLink) {
        teacherSendTelegramLink.addEventListener('click', () => {
            const msg = teacherVerifyMsgPreview ? teacherVerifyMsgPreview.textContent : '';
            if (msg) copyTextQuietly(msg, msg5({
                ku_ba: 'دەقێ نامەیێ کۆپی بوو — د تلگرامێ دا Paste بکە و بنێرە.',
                ku_so: 'دەقی نامەکە کۆپی بوو — لە تێلێگرام Paste بکە و بینێرە.',
                ar: 'تم نسخ الرسالة — الصقها في تيليجرام وأرسلها.',
                en: 'Message copied — paste and send in Telegram.',
                syr: 'ܐܓܪܬܐ ܐܬܢܣܟܬ — ܕܒܘܩ ܒܛܠܝܓܪܐܡ ܘܫܕܪ.'
            }));
        });
    }

    if (teacherVerifyBrowseHomeBtn) {
        teacherVerifyBrowseHomeBtn.addEventListener('click', () => {
            if (teacherVerifyModal) teacherVerifyModal.style.display = 'none';
            if (authGateScreen) authGateScreen.style.display = 'none';
            if (profileSetupModal) profileSetupModal.style.display = 'none';
            if (mainAppContainer) mainAppContainer.style.display = 'block';
            isShowingAllTemporarily = true;
            updateRoleUI();
            try { window.dispatchEvent(new CustomEvent('tpEnterMainHome')); } catch (e) {}
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }

    if (pendingTeacherVerifyBtn) {
        pendingTeacherVerifyBtn.addEventListener('click', () => {
            openTeacherVerifyModal();
        });
    }

    function renderProfileSetupGallery(role) {
        if (!profileAvatarGallery || !window.AvatarPresets) return;
        window.AvatarPresets.renderAvatarPicker(profileAvatarGallery, {
            role: role,
            selectedUrl: currentSetupAvatar,
            onSelect: (url) => {
                hasCustomSetupUpload = false;
                currentSetupAvatar = url;
                if (profilePreviewAvatar) {
                    profilePreviewAvatar.src = url;
                }
            }
        });
    }

    function updateProfileAiStatusBadge() {
        if (!profileGeminiStatus) return;
        const hasKey = Boolean(typeof window.getUserApiKey === 'function' ? window.getUserApiKey() : localStorage.getItem('user_gemini_api_key'));
        profileGeminiStatus.textContent = hasKey
            ? msg5({ ku_ba: 'کلیلێ تایبەت چالاکە ✓', ku_so: 'کلیلی تایبەت چالاکە ✓', ar: 'المفتاح الخاص مفعّل ✓', en: 'Custom Key Active ✓', syr: 'ܩܠܝܕܐ ܕܝܠܢܝܐ ܡܬܬܥܝܪ ✓' })
            : msg5({ ku_ba: 'کلیلێ گشتیێ سێرڤەری', ku_so: 'کلیلی گشتی سێرڤەر', ar: 'مفتاح الخادم العام', en: 'Shared Server Key', syr: 'ܩܠܝܕܐ ܓܘܢܝܐ ܕܣܪܒܪ' });
    }

    if (profileGeminiKeyToggle && profileGeminiKeyInput) {
        profileGeminiKeyToggle.addEventListener('click', () => {
            const isHidden = profileGeminiKeyInput.type === 'password';
            profileGeminiKeyInput.type = isHidden ? 'text' : 'password';
            profileGeminiKeyToggle.innerHTML = isHidden ? '<i class="fas fa-eye-slash"></i>' : '<i class="fas fa-eye"></i>';
        });
    }

    if (btnSaveProfileAiOnly) {
        btnSaveProfileAiOnly.addEventListener('click', () => {
            const nextKey = profileGeminiKeyInput ? profileGeminiKeyInput.value.trim() : '';
            const nextModel = profileGeminiModelSelect ? profileGeminiModelSelect.value : 'gemini-2.5-flash';
            if (typeof window.saveUserAiConfig === 'function') {
                window.saveUserAiConfig({ apiKey: nextKey, model: nextModel, userExplicit: true });
            } else {
                if (nextKey) {
                    localStorage.setItem('user_gemini_api_key', nextKey);
                    localStorage.setItem('custom_gemini_api_key', nextKey);
                } else {
                    localStorage.removeItem('user_gemini_api_key');
                    localStorage.removeItem('custom_gemini_api_key');
                }
                localStorage.setItem('custom_gemini_model', nextModel);
            }
            updateProfileAiStatusBadge();
            showAppToast(tr('saved_success', 'ڕێکخستنێن ژیرییا دەستکرد پاشەکەوت بوون ✅'), 'success');
        });
    }

    if (closeProfileSetupBtn) {
        closeProfileSetupBtn.addEventListener('click', () => {
            if (profileSetupModal) profileSetupModal.style.display = 'none';
        });
    }

    function openProfileSetupModal(prefillUser = null, focusAi = false) {
        if (isGuestSession()) {
            promptGuestAuthRequired();
            return;
        }
        const storedProfile = getUserProfile();
        const storedUser = prefillUser || getStoredUser();
        const cfUserOpen = window.CloudflareLessons ? window.CloudflareLessons.getCurrentUser() : null;
        const cfSettingsOpen = (cfUserOpen && cfUserOpen.settings && typeof cfUserOpen.settings === 'object') ? cfUserOpen.settings : {};
        const isSuperAdminOpen = dataStore.isCurrentUserSuperAdmin() || (cfUserOpen && cfUserOpen.role === 'admin');
        const isTeacherRoleOpen = isSuperAdminOpen
            || (cfUserOpen && cfUserOpen.role === 'teacher')
            || (storedProfile && (storedProfile.role === 'teacher' || storedProfile.role === 'admin'));

        currentSetupRole = isTeacherRoleOpen ? 'teacher' : 'student';
        const defaultRoleAvatar = (window.AvatarPresets && window.AvatarPresets.getDefaultAvatar(currentSetupRole)) || RANDOM_AVATARS[0];
        currentSetupAvatar = (storedProfile && storedProfile.avatar) || cfSettingsOpen.avatar || (storedUser && storedUser.photoURL) || defaultRoleAvatar;
        hasCustomSetupUpload = Boolean(currentSetupAvatar && window.AvatarPresets && !window.AvatarPresets.isPresetAvatar(currentSetupAvatar) && !currentSetupAvatar.includes('googleusercontent.com'));

        if (profileFormError) {
            profileFormError.style.display = 'none';
            profileFormError.textContent = '';
        }

        // Show close button when user already has an active home workspace
        if (closeProfileSetupBtn) {
            const canDismiss = Boolean((storedProfile && storedProfile.isProfileComplete) || cfUserOpen);
            closeProfileSetupBtn.style.display = canDismiss ? 'inline-flex' : 'none';
        }

        // Select role visually & render matching avatar gallery
        setProfileSetupRole(currentSetupRole);

        // Preview avatar
        if (profilePreviewAvatar) {
            profilePreviewAvatar.src = currentSetupAvatar;
        }

        const existingTRec = (storedProfile && storedProfile.teacherId ? dataStore.getTeacherById(storedProfile.teacherId) : null)
            || (cfUserOpen && cfUserOpen.id ? dataStore.getTeacherById(String(cfUserOpen.id)) : null)
            || (cfUserOpen && cfUserOpen.username ? dataStore.getTeacherById(String(cfUserOpen.username)) : null)
            || (isSuperAdminOpen ? dataStore.getTeacherById('t_hussein') : null)
            || dataStore.getCurrentTeacher();

        // Fill Name
        if (profileInputName) {
            const rawName = (storedProfile && !storedProfile.isGuest && storedProfile.name)
                || (cfUserOpen && cfUserOpen.full_name)
                || (existingTRec && existingTRec.name)
                || (storedUser && !storedUser.isGuest && (storedUser.displayName || storedUser.fullName))
                || '';
            profileInputName.value = rawName;
        }

        // Fill Bio / Note
        if (profileInputBio) {
            const rawBio = (storedProfile && !storedProfile.isGuest && storedProfile.bio)
                || (existingTRec && existingTRec.bio)
                || cfSettingsOpen.bio
                || '';
            profileInputBio.value = rawBio;
        }

        // Fill Teacher Extra Fields
        if (profileTeacherSubject) {
            profileTeacherSubject.value = (storedProfile && storedProfile.subject)
                || (existingTRec && existingTRec.subject)
                || cfSettingsOpen.subject
                || 'کیمیا (Chemistry)';
        }
        if (profileTeacherPhone) {
            profileTeacherPhone.value = (storedProfile && storedProfile.phone)
                || (existingTRec && existingTRec.phone)
                || cfSettingsOpen.phone
                || '';
        }
        if (profileTeacherLang) {
            const presetLang = (existingTRec && (existingTRec.lang || existingTRec.dialect))
                || (storedProfile && (storedProfile.lang || storedProfile.dialect))
                || cfSettingsOpen.lang
                || '';
            profileTeacherLang.value = presetLang ? normLang(presetLang, '') : '';
        }
        populateProfileTeacherScopeOptions(existingTRec);

        // Fill Social Links & Public Profile Share Link
        const existingSocial = (existingTRec && existingTRec.socialLinks && Object.keys(existingTRec.socialLinks).length > 0)
            ? existingTRec.socialLinks
            : ((storedProfile && storedProfile.socialLinks && Object.keys(storedProfile.socialLinks).length > 0)
                ? storedProfile.socialLinks
                : ((cfSettingsOpen.socialLinks && typeof cfSettingsOpen.socialLinks === 'object') ? cfSettingsOpen.socialLinks : {}));
        Object.keys(PROFILE_SOCIAL_INPUT_IDS).forEach((key) => {
            const el = document.getElementById(PROFILE_SOCIAL_INPUT_IDS[key]);
            if (el) el.value = existingSocial[key] || '';
        });

        const shareTargetTeacher = existingTRec || (cfUserOpen ? {
            id: isSuperAdminOpen ? 't_hussein' : String(cfUserOpen.id || cfUserOpen.username || ''),
            username: cfUserOpen.username || ''
        } : null);
        const shareFullUrl = getAbsoluteTeacherProfileUrl(shareTargetTeacher);
        if (profSetupShareBox) {
            profSetupShareBox.style.display = shareFullUrl ? 'block' : 'none';
            if (shareFullUrl && profSetupShareUrl) profSetupShareUrl.value = shareFullUrl;
            if (shareFullUrl && profSetupOpenProfileLink) profSetupOpenProfileLink.href = shareFullUrl;
        }

        // Fill Custom Gemini API Key & Model
        if (profileGeminiKeyInput) {
            profileGeminiKeyInput.value = typeof window.getUserApiKey === 'function'
                ? window.getUserApiKey()
                : (localStorage.getItem('user_gemini_api_key') || localStorage.getItem('custom_gemini_api_key') || '');
        }
        if (profileGeminiModelSelect) {
            profileGeminiModelSelect.value = typeof window.getUserGeminiModel === 'function'
                ? window.getUserGeminiModel()
                : (localStorage.getItem('custom_gemini_model') || 'gemini-2.5-flash');
        }
        updateProfileAiStatusBadge();

        if (avatarUploadProgress) avatarUploadProgress.style.display = 'none';
        if (profileSetupModal) profileSetupModal.style.display = 'flex';
        if (focusAi && profileAiSettingsCard) {
            setTimeout(() => {
                profileAiSettingsCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
                if (profileGeminiKeyInput) profileGeminiKeyInput.focus();
            }, 120);
        }
    }

    function setProfileSetupRole(role) {
        currentSetupRole = role;
        if (role === 'teacher') {
            if (profileRoleTeacherCard) {
                profileRoleTeacherCard.classList.add('active');
                profileRoleTeacherCard.style.borderColor = '#8A2BE2';
                profileRoleTeacherCard.style.background = 'rgba(138, 43, 226, 0.08)';
            }
            if (profileRoleStudentCard) {
                profileRoleStudentCard.classList.remove('active');
                profileRoleStudentCard.style.borderColor = 'var(--border-color)';
                profileRoleStudentCard.style.background = 'var(--surface-color)';
            }
            if (profileTeacherFields) profileTeacherFields.style.display = 'block';
            if (profileSocialShareSection) profileSocialShareSection.style.display = 'block';
        } else {
            if (profileRoleStudentCard) {
                profileRoleStudentCard.classList.add('active');
                profileRoleStudentCard.style.borderColor = '#28a745';
                profileRoleStudentCard.style.background = 'rgba(40, 167, 69, 0.08)';
            }
            if (profileRoleTeacherCard) {
                profileRoleTeacherCard.classList.remove('active');
                profileRoleTeacherCard.style.borderColor = 'var(--border-color)';
                profileRoleTeacherCard.style.background = 'var(--surface-color)';
            }
            if (profileTeacherFields) profileTeacherFields.style.display = 'none';
            if (profileSocialShareSection) profileSocialShareSection.style.display = 'none';
        }

        if (window.AvatarPresets && !hasCustomSetupUpload) {
            if (!currentSetupAvatar || !window.AvatarPresets.isRolePreset(currentSetupAvatar, role)) {
                currentSetupAvatar = window.AvatarPresets.getDefaultAvatar(role);
                if (profilePreviewAvatar) profilePreviewAvatar.src = currentSetupAvatar;
            }
        }
        renderProfileSetupGallery(role);
    }

    if (profileRoleStudentCard) {
        profileRoleStudentCard.addEventListener('click', () => setProfileSetupRole('student'));
    }
    if (profileRoleTeacherCard) {
        profileRoleTeacherCard.addEventListener('click', () => setProfileSetupRole('teacher'));
    }

    // Random Avatar Button click: Picks a random stylized avatar from current role
    if (btnRandomAvatar) {
        btnRandomAvatar.addEventListener('click', () => {
            hasCustomSetupUpload = false;
            currentSetupAvatar = window.AvatarPresets
                ? window.AvatarPresets.getRandomAvatar(currentSetupRole, currentSetupAvatar)
                : getRandomAvatar(currentSetupRole);
            if (profilePreviewAvatar) {
                profilePreviewAvatar.src = currentSetupAvatar;
                profilePreviewAvatar.style.transform = 'scale(1.08)';
                profilePreviewAvatar.style.transition = 'transform 0.2s';
                setTimeout(() => { profilePreviewAvatar.style.transform = 'scale(1)'; }, 200);
            }
            renderProfileSetupGallery(currentSetupRole);
        });
    }

    // Profile Avatar File Upload with real-time percentage
    if (profileAvatarUpload) {
        profileAvatarUpload.addEventListener('change', (e) => {
            const file = e.target.files && e.target.files[0];
            if (!file) return;

            if (avatarUploadProgress) avatarUploadProgress.style.display = 'block';
            if (avatarUploadPercent) avatarUploadPercent.textContent = '0%';
            if (avatarUploadBar) avatarUploadBar.style.width = '0%';

            const reader = new FileReader();

            reader.onprogress = function(ev) {
                if (ev.lengthComputable && ev.total > 0) {
                    const pct = Math.min(100, Math.round((ev.loaded / ev.total) * 100));
                    if (avatarUploadPercent) avatarUploadPercent.textContent = `${pct}%`;
                    if (avatarUploadBar) avatarUploadBar.style.width = `${pct}%`;
                }
            };

            reader.onload = function(event) {
                if (avatarUploadPercent) avatarUploadPercent.textContent = '100%';
                if (avatarUploadBar) avatarUploadBar.style.width = '100%';

                hasCustomSetupUpload = true;
                currentSetupAvatar = event.target.result;
                if (profilePreviewAvatar) profilePreviewAvatar.src = currentSetupAvatar;
                renderProfileSetupGallery(currentSetupRole);

                showAppToast(msg5({
                    ku_ba: 'وێنەکە بە سەرکەوتوویی بارکرا: ١٠٠٪ ✅',
                    ku_so: 'وێنەکە بە سەرکەوتوویی بارکرا: ١٠٠٪ ✅',
                    ar: 'تم تحميل الصورة بنجاح: 100% ✅',
                    en: 'Image uploaded successfully: 100% ✅',
                    syr: 'ܨܘܪܬܐ ܐܣܩܬ ܒܟܘܫܪܐ: 100% ✅'
                }), 'success');
                setTimeout(() => {
                    if (avatarUploadProgress) avatarUploadProgress.style.display = 'none';
                }, 1200);
            };

            reader.onerror = function() {
                if (profileFormError) {
                    profileFormError.textContent = tr('error_occurred', 'کێشەیەک لە خوێندنەوەی وێنەکە ڕوویدا.');
                    profileFormError.style.display = 'block';
                }
                if (avatarUploadProgress) avatarUploadProgress.style.display = 'none';
            };

            reader.readAsDataURL(file);
        });
    }

    function enterMainHomePageImmediately() {
        if (window.history && window.history.replaceState) {
            window.history.replaceState({}, document.title, window.location.pathname);
        }
        if (profileSetupModal) profileSetupModal.style.display = 'none';
        if (studentGradesModal) studentGradesModal.style.display = 'none';
        if (roleModal) roleModal.style.display = 'none';
        if (teacherVerifyModal) teacherVerifyModal.style.display = 'none';
        if (authGateScreen) authGateScreen.style.display = 'none';
        if (mainAppContainer) mainAppContainer.style.display = 'block';

        updateRoleUI();
        try { window.dispatchEvent(new CustomEvent('tpEnterMainHome')); } catch (e) {}
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // Save Profile button click (Zero blocking async for immediate transition)
    if (btnSaveProfile) {
        btnSaveProfile.addEventListener('click', () => {
            const name = profileInputName ? profileInputName.value.trim() : '';
            const bio = profileInputBio ? profileInputBio.value.trim() : '';

            if (!name) {
                if (profileFormError) {
                    profileFormError.textContent = msg5({
                        ku_ba: 'تکایە ناوی خۆت بنووسە بۆ تەواوکردنی پرۆفایل.',
                        ku_so: 'تکایە ناوەکەت بنووسە بۆ تەواوکردنی پرۆفایل.',
                        ar: 'يرجى كتابة اسمك لإكمال الملف الشخصي.',
                        en: 'Please enter your name to complete your profile.',
                        syr: 'ܒܒܥܘ ܟܬܘܒ ܫܡܟ ܠܫܘܡܠܝܐ ܕܦܪܘܦܝܠܐ.'
                    });
                    profileFormError.style.display = 'block';
                }
                if (profileInputName) profileInputName.focus();
                return;
            }
            if (profileFormError) profileFormError.style.display = 'none';

            const existingProfile = getUserProfile();
            const existingUser = getStoredUser();
            if (!existingProfile || !existingProfile.isProfileComplete || existingProfile.isGuest) {
                try { localStorage.setItem('tp_pwa_post_auth_guide', '1'); } catch (e) {}
            }
            const cfUserNow = window.CloudflareLessons ? window.CloudflareLessons.getCurrentUser() : null;
            const isAdminAccount = dataStore.isCurrentUserSuperAdmin() || (cfUserNow && cfUserNow.role === 'admin') || (existingProfile && existingProfile.role === 'admin');
            const effectiveProfileRole = isAdminAccount ? 'admin' : currentSetupRole;

            const currentUser = (existingUser && !existingUser.isGuest) ? existingUser : {
                uid: 'user_' + Date.now(),
                displayName: name,
                email: (existingUser && existingUser.email) || 'student@chem.vip'
            };

            const subjectVal = profileTeacherSubject ? profileTeacherSubject.value.trim() : 'کیمیا (Chemistry)';
            const phoneVal = profileTeacherPhone ? profileTeacherPhone.value.trim() : '';
            const rawTeacherLang = profileTeacherLang ? profileTeacherLang.value.trim() : '';

            if (currentSetupRole === 'teacher' && !rawTeacherLang) {
                const msg = tr('lang_required_error', 'تکایە زمانێ بەلاڤکرنێ هەلبژێرە!');
                if (profileFormError) {
                    profileFormError.textContent = msg;
                    profileFormError.style.display = 'block';
                }
                showAppToast(msg, 'error');
                if (profileTeacherLang) profileTeacherLang.focus();
                return;
            }
            const resolvedTeacherLang = rawTeacherLang ? normLang(rawTeacherLang, 'ku_ba') : normLang(dataStore.getActiveLanguage(), 'ku_ba');
            const resolvedTeacherDialect = typeof window.langToDialect === 'function' ? window.langToDialect(resolvedTeacherLang) : resolvedTeacherLang;
            const cleanSocialLinks = (currentSetupRole === 'teacher') ? readProfileSetupSocialLinks() : {};

            const profileData = {
                ownerUid: (cfUserNow && cfUserNow.id) || currentUser.uid || '',
                name: name,
                username: (cfUserNow && cfUserNow.username) || (existingProfile && existingProfile.username) || '',
                role: effectiveProfileRole,
                avatar: currentSetupAvatar || RANDOM_AVATARS[0],
                bio: bio,
                subject: subjectVal,
                phone: phoneVal,
                lang: resolvedTeacherLang,
                dialect: resolvedTeacherDialect,
                socialLinks: cleanSocialLinks,
                teacherId: (existingProfile && existingProfile.teacherId) || '',
                teacherStatus: (existingProfile && existingProfile.teacherStatus) || '',
                isProfileComplete: true,
                isGuest: false,
                updatedAt: Date.now()
            };

            // Save Custom Gemini API Key & Model
            const nextGeminiKey = profileGeminiKeyInput ? profileGeminiKeyInput.value.trim() : '';
            const nextGeminiModel = profileGeminiModelSelect ? profileGeminiModelSelect.value : 'gemini-2.5-flash';
            if (typeof window.saveUserAiConfig === 'function') {
                window.saveUserAiConfig({
                    apiKey: nextGeminiKey,
                    model: nextGeminiModel,
                    syncServer: false,
                    userExplicit: nextGeminiModel !== 'gemini-2.5-flash'
                });
            }

            // Update session & role immediately
            currentUser.displayName = name;
            currentUser.photoURL = profileData.avatar;
            currentUser.isGuest = false;
            saveUserSession(currentUser);
            dataStore.setUserRole(isAdminAccount ? 'super_admin' : currentSetupRole);

            // Sync name, avatar, socialLinks, and Gemini AI settings across Cloudflare mirrors + server
            if (cfUserNow) {
                cfUserNow.full_name = name;
                cfUserNow.settings = Object.assign({}, cfUserNow.settings || {}, {
                    geminiApiKey: nextGeminiKey,
                    geminiModel: nextGeminiModel,
                    bio: bio
                });
                if (currentSetupRole === 'teacher') {
                    cfUserNow.settings.socialLinks = cleanSocialLinks;
                    cfUserNow.settings.subject = subjectVal;
                    cfUserNow.settings.phone = phoneVal;
                    cfUserNow.settings.lang = resolvedTeacherLang;
                }
                if (profileData.avatar && profileData.avatar.length <= 180000) {
                    cfUserNow.settings.avatar = profileData.avatar;
                }
                const serializedCf = JSON.stringify(cfUserNow);
                if (typeof window.safeLocalStorageSet === 'function') {
                    window.safeLocalStorageSet('parwarda_cf_user', serializedCf);
                    window.safeLocalStorageSet('parwarda_user', serializedCf);
                } else {
                    try {
                        localStorage.setItem('parwarda_cf_user', serializedCf);
                        localStorage.setItem('parwarda_user', serializedCf);
                    } catch (e) {}
                }
                if (isAdminAccount || effectiveProfileRole === 'teacher') {
                    const existingTeacherMir = dataStore.getCurrentTeacher() || {};
                    dataStore.setCurrentTeacher(Object.assign({}, existingTeacherMir, {
                        id: existingTeacherMir.id || profileData.teacherId || (isAdminAccount ? 't_hussein' : String(cfUserNow.id)),
                        cfUserId: String(cfUserNow.id || existingTeacherMir.cfUserId || ''),
                        name: name,
                        username: cfUserNow.username || existingTeacherMir.username || '',
                        subject: subjectVal || existingTeacherMir.subject || 'کیمیا (Chemistry)',
                        bio: bio || existingTeacherMir.bio || '',
                        phone: phoneVal || existingTeacherMir.phone || '',
                        lang: resolvedTeacherLang,
                        dialect: resolvedTeacherDialect,
                        socialLinks: cleanSocialLinks,
                        avatar: profileData.avatar
                    }));
                }

                const profDraftMap = (highBranchDraftState['profile-teacher'] && typeof highBranchDraftState['profile-teacher'] === 'object')
                    ? highBranchDraftState['profile-teacher']
                    : {};
                const cleanProfMap = {};
                HIGH_TRACK_GRADES.forEach(g => {
                    if (profDraftMap[g] === 'scientific' || profDraftMap[g] === 'literary') {
                        cleanProfMap[g] = profDraftMap[g];
                    }
                });
                const hasProfBranches = Object.keys(cleanProfMap).length > 0;
                if (currentSetupRole === 'teacher' && hasProfBranches) {
                    if (typeof dataStore.setStudentGradeBranchesMap === 'function') {
                        dataStore.setStudentGradeBranchesMap(cleanProfMap, { merge: true, syncServer: false });
                    }
                }
                const cfSettingsPayload = {
                    geminiApiKey: nextGeminiKey,
                    geminiModel: nextGeminiModel,
                    bio: bio
                };
                if (currentSetupRole === 'teacher') {
                    cfSettingsPayload.socialLinks = cleanSocialLinks;
                    cfSettingsPayload.subject = subjectVal;
                    cfSettingsPayload.phone = phoneVal;
                    cfSettingsPayload.lang = resolvedTeacherLang;
                }
                if (hasProfBranches) {
                    const finalBrMap = typeof dataStore.getStudentGradeBranches === 'function' ? dataStore.getStudentGradeBranches() : cleanProfMap;
                    cfSettingsPayload.gradeBranches = finalBrMap;
                    cfSettingsPayload.highSchoolBranch = finalBrMap['12'] || finalBrMap['11'] || finalBrMap['10'] || '';
                }
                if (profileData.avatar && profileData.avatar.length <= 180000) {
                    cfSettingsPayload.avatar = profileData.avatar;
                }
                window.CloudflareLessons.saveUserSettingsToServer(cfSettingsPayload);
            }

            if (currentSetupRole === 'teacher') {
                const isSuperAdmin = dataStore.isCurrentUserSuperAdmin();
                const realEmail = (currentUser.email && currentUser.email !== 'user@chem.vip' && currentUser.email !== 'student@chem.vip') ? currentUser.email : '';
                const existingTeacher = (profileData.teacherId ? dataStore.getTeacherById(profileData.teacherId) : null)
                    || (cfUserNow && cfUserNow.id ? dataStore.getTeacherById(String(cfUserNow.id)) : null)
                    || (cfUserNow && cfUserNow.username ? dataStore.getTeacherById(String(cfUserNow.username)) : null)
                    || (isSuperAdmin ? dataStore.getTeacherById('t_hussein') : null)
                    || (realEmail ? dataStore.getAllTeachers().find(t => t.email && t.email.toLowerCase() === realEmail.toLowerCase()) : null);

                const isAlreadyApproved = isAdminAccount || isSuperAdmin || (cfUserNow && cfUserNow.role === 'teacher' && cfUserNow.status === 'approved') || (existingTeacher && existingTeacher.status !== 'pending' && existingTeacher.status !== 'rejected');

                // Collect requested teacher scope
                let chosenGrades = [];
                let chosenDepts = [];
                if (profileInstSchool && profileInstSchool.checked && profileSchoolGradesList) {
                    chosenGrades = Array.from(profileSchoolGradesList.querySelectorAll('.prof-grade-cb:checked')).map(c => c.value);
                }
                if (profileInstUniv && profileInstUniv.checked && profUnivPicker) {
                    chosenDepts.push(...profUnivPicker.getSelected());
                }
                if (profileInstInst && profileInstInst.checked && profInstPicker) {
                    chosenDepts.push(...profInstPicker.getSelected());
                }
                chosenDepts = Array.from(new Set(chosenDepts));
                if (chosenDepts.length > 0 && !chosenGrades.includes('univ')) chosenGrades.push('univ');
                if (chosenGrades.length === 0 && chosenDepts.length === 0) {
                    chosenGrades = (existingTeacher && Array.isArray(existingTeacher.grades) && existingTeacher.grades.length) ? existingTeacher.grades : ['10', '11', '12'];
                }
                const instTypes = [];
                if (profileInstSchool && profileInstSchool.checked) instTypes.push('school');
                if (profileInstUniv && profileInstUniv.checked) instTypes.push('university');
                if (profileInstInst && profileInstInst.checked) instTypes.push('institute');
                const chosenInstType = instTypes.length > 1 ? 'mixed' : (instTypes[0] || 'school');

                if (isAlreadyApproved) {
                    const resolvedTeacherId = (existingTeacher && existingTeacher.id)
                        || (isSuperAdmin ? 't_hussein' : ((cfUserNow && cfUserNow.id) ? String(cfUserNow.id) : ('t_' + Date.now())));
                    const savedTeacher = dataStore.saveTeacher({
                        id: resolvedTeacherId,
                        cfUserId: (cfUserNow && cfUserNow.id) ? String(cfUserNow.id) : (existingTeacher && existingTeacher.cfUserId ? String(existingTeacher.cfUserId) : ''),
                        username: (cfUserNow && cfUserNow.username) || (existingTeacher && existingTeacher.username) || profileData.username || '',
                        name: name,
                        subject: subjectVal || 'کیمیا (Chemistry)',
                        email: realEmail,
                        phone: phoneVal,
                        bio: bio || (existingTeacher && existingTeacher.bio) || 'مامۆستایێ شارەزا',
                        avatar: profileData.avatar,
                        institutionType: isSuperAdmin ? 'all' : ((existingTeacher && existingTeacher.institutionType) || chosenInstType),
                        grades: isSuperAdmin ? ['kg', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', 'univ'] : ((existingTeacher && existingTeacher.grades) || chosenGrades),
                        departments: isSuperAdmin ? (window.UNIVERSITY_DEPARTMENTS || []).map(d => d.id) : ((existingTeacher && existingTeacher.departments) || chosenDepts),
                        canAddDeptSubjects: isSuperAdmin ? true : (existingTeacher && existingTeacher.canAddDeptSubjects !== undefined ? existingTeacher.canAddDeptSubjects : true),
                        lang: resolvedTeacherLang,
                        dialect: resolvedTeacherDialect,
                        socialLinks: cleanSocialLinks,
                        status: 'approved',
                        viewsCount: (existingTeacher && existingTeacher.viewsCount) || 10
                    });
                    profileData.teacherId = savedTeacher.id;
                    profileData.teacherStatus = 'approved';
                    saveUserProfile(profileData);
                    isShowingAllTemporarily = true;
                    enterMainHomePageImmediately();
                    showAppToast(msg5({
                        ku_ba: `بەخێربێیت مامۆستا ${name}! پەناڵی مامۆستایان چالاکە.`,
                        ku_so: `بەخێربێیت مامۆستا ${name}! پانێڵی مامۆستایان چالاکە.`,
                        ar: `مرحباً أستاذ ${name}! لوحة المعلم مفعلة.`,
                        en: `Welcome Teacher ${name}! Teacher Dashboard is active.`,
                        syr: `ܒܫܝܢܐ ܡܠܦܢܐ ${name}! ܠܘܚܐ ܕܡܠܦܢܐ ܡܬܬܥܝܪ.`
                    }), 'success');
                } else {
                    const pendingTeacherId = (existingTeacher && existingTeacher.id)
                        || profileData.teacherId
                        || ((cfUserNow && cfUserNow.id) ? String(cfUserNow.id) : ('t_' + Date.now()));
                    const pendingTeacher = dataStore.saveTeacher({
                        id: pendingTeacherId,
                        cfUserId: (cfUserNow && cfUserNow.id) ? String(cfUserNow.id) : '',
                        username: (cfUserNow && cfUserNow.username) || profileData.username || '',
                        name: name,
                        subject: subjectVal || 'کیمیا (Chemistry)',
                        email: realEmail,
                        phone: phoneVal,
                        bio: bio || 'مامۆستایێ نوو',
                        avatar: profileData.avatar,
                        institutionType: chosenInstType,
                        grades: chosenGrades,
                        departments: chosenDepts,
                        canAddDeptSubjects: true,
                        lang: resolvedTeacherLang,
                        dialect: resolvedTeacherDialect,
                        socialLinks: cleanSocialLinks,
                        status: 'pending',
                        viewsCount: 10
                    });
                    profileData.teacherId = pendingTeacher.id;
                    profileData.teacherStatus = 'pending';
                    profileData.institutionType = chosenInstType;
                    profileData.grades = chosenGrades;
                    profileData.departments = chosenDepts;
                    saveUserProfile(profileData);

                    if (cfUserNow && window.CloudflareLessons) {
                        window.CloudflareLessons.saveUserSettingsToServer({
                            institutionType: chosenInstType,
                            grades: chosenGrades,
                            departments: chosenDepts,
                            subject: subjectVal || 'کیمیا (Chemistry)',
                            lang: resolvedTeacherLang,
                            bio: bio,
                            socialLinks: cleanSocialLinks
                        }).catch(() => {});
                    }

                    if (profileSetupModal) profileSetupModal.style.display = 'none';
                    openTeacherVerifyModal(pendingTeacher);
                    showAppToast(msg5({
                        ku_ba: 'داخوازییا تە هاتە تۆمارکرن! ئەدمین دێ پۆل و بەشێن تە پەسەند کەت.',
                        ku_so: 'داواکارییەکەت تۆمارکرا! ئەدمین پۆل و بەشەکانت پەسەند دەکات.',
                        ar: 'تم تسجيل طلبك! سيقوم المشرف بالموافقة على صفوفك وأقسامك.',
                        en: 'Request submitted! The admin will approve your grades and departments.',
                        syr: 'ܫܐܠܬܟ ܐܬܟܬܒܬ! ܡܕܒܪܢܐ ܢܩܒܠ ܣܕܪ̈ܝܟ ܘܦܠܓ̈ܝܟ.'
                    }), 'info');
                }
                return;
            }

            // STUDENT FLOW: Save and open grade picker if student hasn't chosen grades yet!
            saveUserProfile(profileData);
            if (!dataStore.hasStudentChosenGrades()) {
                if (profileSetupModal) profileSetupModal.style.display = 'none';
                openStudentOnboardingModal();
                showAppToast(msg5({
                    ku_ba: `بەخێربێیت ${name}! نوکە پۆلێن خۆ هەلبژێرە.`,
                    ku_so: `بەخێربێیت ${name}! ئێستا پۆلەکانت هەڵبژێرە.`,
                    ar: `مرحباً ${name}! اختر صفوفك الآن.`,
                    en: `Welcome ${name}! Now select your grades.`,
                    syr: `ܒܫܝܢܐ ${name}! ܗܫܐ ܓܒܝ ܣܕܪ̈ܝܟ.`
                }), 'success');
                return;
            }
            isShowingAllTemporarily = false;
            enterMainHomePageImmediately();
            showAppToast(tr('saved_success', `بەخێربێیت ${name}!`), 'success');
        });
    }

    // Edit Profile Trigger (From Header button or profile card click - blocked for Guests)
    if (editMyProfileBtn) {
        editMyProfileBtn.addEventListener('click', () => {
            if (isGuestSession()) {
                promptGuestAuthRequired();
                return;
            }
            openProfileSetupModal();
        });
    }
    if (personalizedUserCard) {
        personalizedUserCard.addEventListener('click', (e) => {
            if (isGuestSession()) return;
            if (e && e.target && e.target.closest('a')) return;
            const profileUrl = personalizedUserCard.dataset.profileUrl || '';
            if (profileUrl) {
                window.location.href = profileUrl;
                return;
            }
            openProfileSetupModal();
        });
    }

    // ==========================================
    // 10. AUTH GATE, GUEST ENTRY & ROUTING CONTROLLER
    // ==========================================
    const gateGoogleSigninBtn = document.getElementById('gate-google-signin-btn');
    const gateCfLoginBtn = document.getElementById('gate-cf-login-btn');
    const gateCfRegisterBtn = document.getElementById('gate-cf-register-btn');
    const gateGuestLoginBtn = document.getElementById('gate-guest-login-btn');
    const gateFastLoginBtn = document.getElementById('gate-fast-login-btn');
    const gateFastName = document.getElementById('gate-fast-name');
    const gateFastEmail = document.getElementById('gate-fast-email');

    if (gateCfLoginBtn) {
        gateCfLoginBtn.addEventListener('click', () => {
            window.location.href = 'login.html';
        });
    }

    if (gateCfRegisterBtn) {
        gateCfRegisterBtn.addEventListener('click', () => {
            window.location.href = 'register.html';
        });
    }

    const gateAdminLoginBtn = document.getElementById('gate-admin-login-btn');
    const homeAdminLoginModal = document.getElementById('home-admin-login-modal');
    const closeHomeAdminModalBtn = document.getElementById('close-home-admin-modal-btn');
    const homeAdminLoginForm = document.getElementById('home-admin-login-form');
    const homeAdminUsername = document.getElementById('home-admin-username');
    const homeAdminPassword = document.getElementById('home-admin-password');
    const homeAdminError = document.getElementById('home-admin-error');
    const homeAdminSubmitBtn = document.getElementById('home-admin-submit-btn');

    if (gateAdminLoginBtn) {
        gateAdminLoginBtn.addEventListener('click', () => {
            if (dataStore.isCurrentUserSuperAdmin()) {
                window.location.href = 'admin-panel.html';
                return;
            }
            if (homeAdminError) homeAdminError.style.display = 'none';
            if (homeAdminUsername) homeAdminUsername.value = '';
            if (homeAdminPassword) homeAdminPassword.value = '';
            if (homeAdminLoginModal) homeAdminLoginModal.style.display = 'flex';
        });
    }

    if (closeHomeAdminModalBtn && homeAdminLoginModal) {
        closeHomeAdminModalBtn.addEventListener('click', () => {
            homeAdminLoginModal.style.display = 'none';
        });
        homeAdminLoginModal.addEventListener('click', (e) => {
            if (e.target === homeAdminLoginModal) homeAdminLoginModal.style.display = 'none';
        });
    }

    if (homeAdminLoginForm) {
        homeAdminLoginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const username = homeAdminUsername ? homeAdminUsername.value.trim() : '';
            const password = homeAdminPassword ? homeAdminPassword.value : '';
            if (homeAdminError) homeAdminError.style.display = 'none';
            if (homeAdminSubmitBtn) {
                homeAdminSubmitBtn.disabled = true;
                homeAdminSubmitBtn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> ${tr('loading', 'چاڤەڕێ بە...')}`;
            }
            try {
                if (window.CloudflareLessons && typeof window.CloudflareLessons.loginAccount === 'function') {
                    const user = await window.CloudflareLessons.loginAccount({ username, password });
                    if (!user || user.role !== 'admin') {
                        throw new Error(msg5({
                            ku_ba: 'تەنێ ئەدمین دشێت بچیتە د ڤی بەشی دا.',
                            ku_so: 'تەنها ئەدمین دەتوانێت بچێتە ناو ئەم بەشە.',
                            ar: 'يمكن للمشرف فقط الدخول إلى هذا القسم.',
                            en: 'Only administrators can access this section.',
                            syr: 'ܒܠܚܘܕ ܡܕܒܪܢܐ ܡܨܐ ܢܥܘܠ ܠܗܢܐ ܡܢܬܐ.'
                        }));
                    }
                } else {
                    throw new Error(tr('login_error_message', 'یوزەرنەیم یان پاسوۆرد خەلەتە.'));
                }
                if (homeAdminLoginModal) homeAdminLoginModal.style.display = 'none';
                window.location.href = 'admin-panel.html';
            } catch (err) {
                if (homeAdminError) {
                    homeAdminError.textContent = err.message || tr('login_error_message', 'یوزەرنەیم یان پاسوۆرد خەلەتە.');
                    homeAdminError.style.display = 'block';
                }
            } finally {
                if (homeAdminSubmitBtn) {
                    homeAdminSubmitBtn.disabled = false;
                    homeAdminSubmitBtn.innerHTML = `<i class="fas fa-unlock"></i> ${tr('home_admin_submit', 'چوونا ژوور بۆ بەشێ ئەدمینی')}`;
                }
            }
        });
    }

    function enterAsGuest() {
        const guestName = msg5({ ku_ba: 'مێڤان', ku_so: 'میوان', ar: 'ضيف', en: 'Guest', syr: 'ܐܪܚܐ' });
        const guestUser = {
            uid: 'guest_' + Date.now(),
            displayName: guestName,
            email: '',
            photoURL: RANDOM_AVATARS[0],
            isGuest: true
        };
        const guestProfile = {
            name: guestName,
            role: 'guest',
            avatar: RANDOM_AVATARS[0],
            bio: '',
            isProfileComplete: true,
            isGuest: true,
            updatedAt: Date.now()
        };

        localStorage.removeItem('is_admin_mode_active');
        localStorage.removeItem('parwarda_admin_unlocked');
        if (window.CloudflareLessons) {
            localStorage.removeItem('parwarda_cf_user');
        }
        saveUserSession(guestUser);
        saveUserProfile(guestProfile);
        dataStore.setUserRole('guest');

        // Guests enter read-only browse mode directly with zero settings/panel authority
        isShowingAllTemporarily = true;
        enterMainHomePageImmediately();
    }

    if (gateGuestLoginBtn) {
        gateGuestLoginBtn.addEventListener('click', enterAsGuest);
    }
    if (profileGuestSkipBtn) {
        profileGuestSkipBtn.addEventListener('click', enterAsGuest);
    }

    function checkAuthStateAndDisplay() {
        const cfUser = window.CloudflareLessons ? window.CloudflareLessons.getCurrentUser() : null;
        const storedUser = getStoredUser();
        const profile = getUserProfile();
        const urlNeedsSetup = window.location.search.includes('setupProfile=true');

        const urlOpenProfile = window.location.search.includes('openProfile=');
        const urlOpenAiFocus = window.location.search.includes('openProfile=ai');

        if (cfUser) {
            if (authGateScreen) authGateScreen.style.display = 'none';
            if (profileSetupModal) profileSetupModal.style.display = 'none';
            if (
                !dataStore.hasStudentChosenGrades() &&
                cfUser.settings &&
                Array.isArray(cfUser.settings.grades) &&
                cfUser.settings.grades.length > 0 &&
                typeof dataStore.restoreUserPreferencesFromObject === 'function'
            ) {
                dataStore.restoreUserPreferencesFromObject(cfUser.settings);
            }
            if (!dataStore.hasStudentChosenGrades() && cfUser.role !== 'teacher' && cfUser.role !== 'admin') {
                if (mainAppContainer) mainAppContainer.style.display = 'block';
                updateRoleUI();
                openStudentOnboardingModal();
                return;
            }
            if (mainAppContainer) mainAppContainer.style.display = 'block';
            isShowingAllTemporarily = false;
            updateRoleUI();
            if (urlOpenProfile) {
                if (window.history && window.history.replaceState) {
                    window.history.replaceState({}, document.title, window.location.pathname);
                }
                openProfileSetupModal(null, urlOpenAiFocus);
            }
            return;
        }

        // Brand-new visitor or not logged in: immediately show the login gate wall
        if (!cfUser && !storedUser) {
            if (authGateScreen) authGateScreen.style.display = 'flex';
            if (mainAppContainer) mainAppContainer.style.display = 'none';
            if (profileSetupModal) profileSetupModal.style.display = 'none';
            return;
        }

        if (authGateScreen) authGateScreen.style.display = 'none';

        const isGuestLocal = Boolean(
            (storedUser && storedUser.isGuest) ||
            (profile && (profile.isGuest || profile.role === 'guest')) ||
            dataStore.getUserRole() === 'guest'
        );

        if (isGuestLocal) {
            isShowingAllTemporarily = true;
            if (profileSetupModal) profileSetupModal.style.display = 'none';
            if (studentGradesModal) studentGradesModal.style.display = 'none';
            if (mainAppContainer) mainAppContainer.style.display = 'block';
            updateRoleUI();
            return;
        }

        if ((!profile || !profile.isProfileComplete || urlNeedsSetup) && !storedUser.isGuest) {
            if (mainAppContainer) mainAppContainer.style.display = 'none';
            openProfileSetupModal(storedUser, urlOpenAiFocus);
        } else if (!dataStore.hasStudentChosenGrades()) {
            if (mainAppContainer) mainAppContainer.style.display = 'block';
            updateRoleUI();
            openStudentOnboardingModal();
        } else {
            isShowingAllTemporarily = false;
            if (profileSetupModal) profileSetupModal.style.display = 'none';
            if (mainAppContainer) mainAppContainer.style.display = 'block';
            updateRoleUI();
            if (urlOpenProfile && !storedUser.isGuest) {
                if (window.history && window.history.replaceState) {
                    window.history.replaceState({}, document.title, window.location.pathname);
                }
                openProfileSetupModal(storedUser, urlOpenAiFocus);
            }
        }
    }

    // Cloudflare Auth redirect if any legacy login button exists
    if (gateGoogleSigninBtn) {
        gateGoogleSigninBtn.addEventListener('click', () => {
            window.location.href = 'login.html';
        });
    }

    // Fast Direct Sign-in Handler
    if (gateFastLoginBtn) {
        gateFastLoginBtn.addEventListener('click', () => {
            const name = (gateFastName && gateFastName.value.trim()) || locSys('بەکارهێنەر');
            const email = (gateFastEmail && gateFastEmail.value.trim()) || 'student@chem.vip';

            const userObj = {
                uid: 'user_' + Date.now(),
                displayName: name,
                email: email,
                photoURL: RANDOM_AVATARS[0]
            };

            saveUserSession(userObj);
            try { localStorage.setItem('tp_pwa_post_auth_guide', '1'); } catch (e) {}
            if (authGateScreen) authGateScreen.style.display = 'none';
            openProfileSetupModal(userObj);
        });
    }

    // Sign Out Handler — always clears session and shows the Auth Gate (Guest / Create Account / Login)
    async function handleSignOut() {
        try {
            if (window.GoogleDriveService && typeof window.GoogleDriveService.signOut === 'function') {
                await window.GoogleDriveService.signOut();
            }
            if (window.CloudflareAuth && typeof window.CloudflareAuth.signOut === 'function') {
                await window.CloudflareAuth.signOut();
            }
        } catch (err) {
            console.error("Sign out error:", err);
        }

        if (window.CloudflareLessons && typeof window.CloudflareLessons.logoutUser === 'function') {
            window.CloudflareLessons.logoutUser({ skipRedirect: true });
        }
        saveUserSession(null);
        saveUserProfile(null);
        localStorage.removeItem('parwarda_token');
        localStorage.removeItem('token');
        localStorage.removeItem('parwarda_user');
        localStorage.removeItem('parwarda_cf_user');
        localStorage.removeItem('app_learn_current_teacher');
        localStorage.removeItem('app_learn_user_role');
        localStorage.removeItem('parwarda_admin_unlocked');
        localStorage.removeItem('is_admin_mode_active');
        if (typeof dataStore.clearUserPreferences === 'function') {
            dataStore.clearUserPreferences();
        }
        dataStore.setUserRole('student');

        setHomeDrawerOpen(false);
        if (authGateScreen) authGateScreen.style.display = 'flex';
        if (mainAppContainer) mainAppContainer.style.display = 'none';
        if (profileSetupModal) profileSetupModal.style.display = 'none';
        if (teacherVerifyModal) teacherVerifyModal.style.display = 'none';
        window.scrollTo({ top: 0, behavior: 'smooth' });

        showAppToast(tr('logout', 'بە سەرکەوتوویی دەرچوویت.'), 'info');
    }

    if (btnTopSignout) {
        btnTopSignout.addEventListener('click', handleSignOut);
    }

    // Sync top bar theme icon & language changes to Cloudflare /settings
    const topThemeBtn = document.getElementById('theme-toggle-btn');
    if (topThemeBtn) {
        topThemeBtn.addEventListener('click', () => {
            setTimeout(() => {
                const activeTheme = document.documentElement.getAttribute('data-theme') || 'light';
                if (typeof dataStore.syncUserPreferencesToCloud === 'function') {
                    dataStore.syncUserPreferencesToCloud({ theme: activeTheme });
                } else if (window.CloudflareLessons && window.CloudflareLessons.getCurrentUser()) {
                    window.CloudflareLessons.saveUserSettingsToServer({ theme: activeTheme });
                }
            }, 50);
        });
    }

    // Initialize UI state from Cloudflare Auth
    checkAuthStateAndDisplay();
    if (window.CloudflareAuth && typeof window.CloudflareAuth.refreshMe === 'function') {
        window.CloudflareAuth.refreshMe().then(() => {
            checkAuthStateAndDisplay();
        }).catch(() => {});
    }

    // Cloudflare Auth & Settings Sync Listeners
    window.addEventListener('parwardaAuthChanged', () => {
        checkAuthStateAndDisplay();
        if (typeof renderHomeCloudflareLessons === 'function') {
            renderHomeCloudflareLessons();
        }
        if (typeof renderLearningTools === 'function') {
            renderLearningTools();
        }
    });

    window.addEventListener('parwardaSettingsApplied', () => {
        updateRoleUI();
        if (typeof renderHomeCloudflareLessons === 'function') {
            renderHomeCloudflareLessons();
        }
    });

    window.addEventListener('studentUnivSelectionChanged', () => {
        renderGrades();
    });

    window.addEventListener('highSchoolBranchChanged', () => {
        renderGrades();
    });

    // Real-time teacher approval sync listener
    window.addEventListener('teachersUpdated', () => {
        const profile = getUserProfile();
        if (profile && profile.role === 'teacher' && profile.teacherId) {
            const updatedTeacher = dataStore.getTeacherById(profile.teacherId);
            if (updatedTeacher && updatedTeacher.status && updatedTeacher.status !== profile.teacherStatus) {
                const prevStatus = profile.teacherStatus;
                profile.teacherStatus = updatedTeacher.status;
                saveUserProfile(profile);
                if (updatedTeacher.status === 'approved' && prevStatus !== 'approved') {
                    if (teacherVerifyModal) teacherVerifyModal.style.display = 'none';
                    showAppToast(msg5({
                        ku_ba: 'پیرۆزە! ئەدمین داخوازییا تە وەک مامۆستا وەرگرت. پەناڵی مامۆستایان چالاک بوو! ✅',
                        ku_so: 'پیرۆزە! ئەدمین داواکارییەکەت وەک مامۆستا پەسەند کرد. پانێڵی مامۆستایان چالاک بوو! ✅',
                        ar: 'تهانينا! تمت الموافقة على طلبك كمعلم. لوحة المعلم فعّالة الآن! ✅',
                        en: 'Congratulations! Your teacher request was approved. Teacher Dashboard is active! ✅',
                        syr: 'ܒܪܝܟܐ! ܡܕܒܪܢܐ ܩܒܠ ܫܐܠܬܟ ܐܝܟ ܡܠܦܢܐ. ܠܘܚܐ ܕܡܠܦܢܐ ܐܬܬܥܝܪ! ✅'
                    }), 'success');
                }
            }
        }
        updateRoleUI();
    });

    function refreshGradeDropdowns() {
        if (cfHomeGradeFilter && gradesConfig) {
            const cur = cfHomeGradeFilter.value || 'all';
            cfHomeGradeFilter.innerHTML = `<option value="all">${tr('posts_filter_all', 'هەموو')}</option>` +
                gradesConfig.map(g => `<option value="${g.id}">${localGradeName(g.id, g.name)}</option>`).join('');
            cfHomeGradeFilter.value = cur;
        }
        if (cfPostGradeSelect && gradesConfig) {
            const cur = cfPostGradeSelect.value || '12';
            cfPostGradeSelect.innerHTML = `<option value="all">${tr('posts_filter_all', 'هەموو')}</option>` +
                gradesConfig.map(g => `<option value="${g.id}">${localGradeName(g.id, g.name)}</option>`).join('');
            cfPostGradeSelect.value = cur;
        }
        const regTeacherGrades = document.getElementById('reg-teacher-grades');
        if (regTeacherGrades) {
            Array.from(regTeacherGrades.options).forEach(opt => {
                opt.textContent = localGradeName(opt.value, opt.textContent);
            });
        }
    }

    // Language Change Listener (also syncs to Cloudflare /settings & Firestore)
    window.addEventListener('languageChanged', (ev) => {
        refreshGradeDropdowns();
        updateRoleUI();
        updateProfileAiStatusBadge();
        if (typeof renderHomeCloudflareLessons === 'function') {
            renderHomeCloudflareLessons();
        }
        if (typeof refreshLearningToolLabels === 'function') {
            refreshLearningToolLabels();
        }
        if (typeof renderLearningTools === 'function') {
            renderLearningTools();
        }
        if (onboardGradesGrid && studentGradesModal && studentGradesModal.style.display === 'flex') {
            createGradeCheckboxes(onboardGradesGrid, dataStore.getStudentGrades() || []);
        }
        if (settingsGradesGrid && settingsModal && settingsModal.style.display === 'flex') {
            createGradeCheckboxes(settingsGradesGrid, dataStore.getStudentGrades() || ['10', '11', '12']);
        }
        if (profileSetupModal && profileSetupModal.style.display === 'flex') {
            const storedProf = getUserProfile();
            const exT = (storedProf && storedProf.teacherId ? dataStore.getTeacherById(storedProf.teacherId) : null) || dataStore.getCurrentTeacher();
            populateProfileTeacherScopeOptions(exT);
        }
        if (ev && ev.detail && ev.detail.silent) return;
        const lang = (ev && ev.detail && ev.detail.lang) || dataStore.getActiveLanguage();
        if (lang && typeof dataStore.syncUserPreferencesToCloud === 'function') {
            dataStore.syncUserPreferencesToCloud({ lang: lang });
        } else if (window.CloudflareLessons && window.CloudflareLessons.getCurrentUser() && lang) {
            window.CloudflareLessons.saveUserSettingsToServer({ lang: lang });
        }
    });

    // ==========================================
    // 11. CLOUDFLARE WORKER LESSONS, POSTS & QUESTIONS CONTROLLER
    // ==========================================
    let currentCfTypeFilter = 'all';

    if (cfBannerLoginBtn) {
        cfBannerLoginBtn.addEventListener('click', () => {
            if (window.CloudflareLessons) window.CloudflareLessons.openAuthModal('login');
        });
    }
    if (cfBannerRegisterBtn) {
        cfBannerRegisterBtn.addEventListener('click', () => {
            if (window.CloudflareLessons) window.CloudflareLessons.openAuthModal('register');
        });
    }

    function updateCfQuickComposeUI() {
        const cfUser = window.CloudflareLessons ? window.CloudflareLessons.getCurrentUser() : null;
        const guestNow = isGuestSession();
        const canManage = !guestNow && window.CloudflareLessons ? window.CloudflareLessons.canManageOrDownload() : false;

        if (canManage) {
            if (cfComposeGuestBanner) cfComposeGuestBanner.style.display = 'none';
            if (cfStudentPostsBanner) cfStudentPostsBanner.style.display = 'none';
            if (cfQuickComposeBox) cfQuickComposeBox.style.display = 'block';
            if (cfFilterMineBtn) cfFilterMineBtn.style.display = 'inline-flex';
            if (cfComposeSummaryLabel) {
                const authorTitle = cfUser ? locSys(cfUser.full_name) : tr('teacher_role', 'مامۆستا / ئەدمین');
                cfComposeSummaryLabel.textContent = `${tr('quick_compose_title', 'بەلاڤکرنا بابەتەکێ نوو')} (${authorTitle})`;
            }
        } else if (!guestNow && (cfUser || getStoredUser())) {
            if (cfComposeGuestBanner) cfComposeGuestBanner.style.display = 'none';
            if (cfQuickComposeBox) cfQuickComposeBox.style.display = 'none';
            if (cfStudentPostsBanner) cfStudentPostsBanner.style.display = 'flex';
            if (cfFilterMineBtn) cfFilterMineBtn.style.display = 'none';
        } else {
            if (cfComposeGuestBanner) cfComposeGuestBanner.style.display = 'flex';
            if (cfQuickComposeBox) cfQuickComposeBox.style.display = 'none';
            if (cfStudentPostsBanner) cfStudentPostsBanner.style.display = 'none';
            if (cfFilterMineBtn) cfFilterMineBtn.style.display = 'none';
        }
    }

    refreshGradeDropdowns();

    if (cfPostFileInput && cfPostFileLabel) {
        cfPostFileInput.addEventListener('change', () => {
            const f = cfPostFileInput.files && cfPostFileInput.files[0];
            cfPostFileLabel.textContent = f
                ? `${f.name}`
                : tr('compose_file_label', 'فایل (PDF / HTML / وێنە / ڤیدیۆ)');
        });
    }

    if (cfQuickComposeForm) {
        cfQuickComposeForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!window.CloudflareLessons) return;

            if (!window.CloudflareLessons.canManageOrDownload()) {
                if (cfQuickPostError) {
                    cfQuickPostError.textContent = tr('error_occurred', 'تەنێ مامۆستا و ئەدمین دشێن ل ڤێرە بەلاڤ بکەن.');
                    cfQuickPostError.style.display = 'block';
                }
                return;
            }

            const cfUser = window.CloudflareLessons.getCurrentUser();
            if (!cfUser) {
                window.CloudflareLessons.openAuthModal('login');
                return;
            }

            const title = cfPostTitleInput ? cfPostTitleInput.value.trim() : '';
            const grade = cfPostGradeSelect ? cfPostGradeSelect.value : 'all';
            const content = cfPostContentInput ? cfPostContentInput.value.trim() : '';
            const file = (cfPostFileInput && cfPostFileInput.files && cfPostFileInput.files[0]) || null;

            if (!title && !content && !file) {
                if (cfQuickPostError) {
                    cfQuickPostError.textContent = tr('compose_title_ph', 'تکایە ناڤونیشان و ناوەڕۆکی بنڤیسە.');
                    cfQuickPostError.style.display = 'block';
                }
                return;
            }

            if (cfQuickPostError) cfQuickPostError.style.display = 'none';
            const origHtml = cfPostSubmitBtn ? cfPostSubmitBtn.innerHTML : '';
            if (cfPostSubmitBtn) {
                cfPostSubmitBtn.disabled = true;
                cfPostSubmitBtn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> ${tr('quick_compose_btn', 'بەلاڤکرن...')}`;
            }

            try {
                const resolvedT = (typeof dataStore.resolvePublishingTeacher === 'function')
                    ? dataStore.resolvePublishingTeacher(cfUser)
                    : { id: (cfUser && cfUser.id) || 't_hussein', name: (cfUser && cfUser.full_name) || 'مامۆستا' };
                await window.CloudflareLessons.uploadLesson({
                    file: file,
                    meta: {
                        user_id: cfUser.id,
                        author_name: resolvedT.name,
                        role: 'teacher',
                        teacherName: resolvedT.name,
                        teacherId: resolvedT.id,
                        title: title,
                        content: content,
                        description: content,
                        grade: grade,
                        fileName: file ? file.name : '',
                        createdAt: new Date().toISOString()
                    }
                });

                cfQuickComposeForm.reset();
                if (cfPostGradeSelect) cfPostGradeSelect.value = '12';
                if (cfPostFileLabel) {
                    cfPostFileLabel.textContent = tr('compose_file_label', 'فایل (PDF / HTML / وێنە / ڤیدیۆ)');
                }
                showAppToast(tr('saved_success', 'ب سەرکەفتی هاتە بەلاڤکرن ✅'), 'success');
            } catch (err) {
                if (cfQuickPostError) {
                    cfQuickPostError.textContent = err.message || tr('error_occurred', 'هەڵەیەک چێبوو');
                    cfQuickPostError.style.display = 'block';
                }
            } finally {
                if (cfPostSubmitBtn) {
                    cfPostSubmitBtn.disabled = false;
                    cfPostSubmitBtn.innerHTML = origHtml;
                }
            }
        });
    }

    cfTypeFilterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            cfTypeFilterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentCfTypeFilter = btn.getAttribute('data-cf-type') || 'all';
            renderHomeCloudflareLessons();
        });
    });

    function renderHomeCloudflareLessons() {
        if (!window.CloudflareLessons || !cfHomeGrid) return;
        const allLessons = window.CloudflareLessons.getCachedLessons();
        const activeLang = normLang(dataStore.getActiveLanguage(), 'ku_ba');
        const langScopedLessons = allLessons.filter(item => normLang(item.lang || item.dialect, 'ku_ba') === activeLang);
        const cfUser = window.CloudflareLessons.getCurrentUser();
        const bookmarks = window.CloudflareLessons.getBookmarkedIds();
        const pickedGrade = cfHomeGradeFilter ? cfHomeGradeFilter.value : 'all';
        const q = cfHomeSearch ? cfHomeSearch.value.trim().toLowerCase() : '';

        if (cfBookmarksCountEl) {
            cfBookmarksCountEl.textContent = bookmarks.length;
        }

        const filtered = langScopedLessons.filter(item => {
            if (currentCfTypeFilter === 'teacher' && item.role !== 'teacher') return false;
            if (currentCfTypeFilter === 'student' && item.role !== 'student') return false;
            if (currentCfTypeFilter === 'bookmarks' && !bookmarks.includes(String(item.id))) return false;
            if (currentCfTypeFilter === 'mine' && (!cfUser || String(item.user_id) !== String(cfUser.id))) return false;

            if (pickedGrade !== 'all' && String(item.grade) !== String(pickedGrade)) {
                return false;
            }
            if (q) {
                const hay = [item.title, item.content, item.description, item.subject, item.chapter, item.author_name, item.fileName]
                    .filter(Boolean).join(' ').toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });

        let emptyMsg = tr('no_lessons_in_lang', 'هێشتا چ وانە بۆ ڤی زمانی نەهاتینە بەلاڤکرن.');
        if (currentCfTypeFilter === 'bookmarks') {
            emptyMsg = tr('no_items_found', 'هێشتا تە چ وانە نیشان نەکرینە (Bookmarks).');
        } else if (currentCfTypeFilter === 'mine') {
            emptyMsg = tr('no_items_found', 'هێشتا تە چ وانە یان پسیار بەلاڤ نەکرینە.');
        } else if (langScopedLessons.length > 0) {
            emptyMsg = tr('no_items_found', 'چ وانە ب ڤی فلتەرێ لێگەریانێ نەهاتنە دیتن.');
        }

        window.CloudflareLessons.renderLessonsGrid(cfHomeGrid, filtered, {
            emptyText: emptyMsg
        });

        if (cfHomeStatus) {
            cfHomeStatus.textContent = langScopedLessons.length > 0
                ? `${filtered.length} / ${langScopedLessons.length} (${langText(activeLang)})`
                : tr('no_lessons_in_lang', 'هێشتا چ وانە بۆ ڤی زمانی نەهاتینە بەلاڤکرن.');
        }
    }

    async function loadHomeCloudflareLessons() {
        if (!window.CloudflareLessons || !cfHomeGrid) return;
        const preCached = window.CloudflareLessons.getCachedLessons();
        if (preCached.length > 0) {
            renderHomeCloudflareLessons();
        }
        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
            if (preCached.length === 0) renderHomeCloudflareLessons();
            return;
        }
        if (cfHomeStatus && preCached.length === 0) {
            cfHomeStatus.innerHTML = '<i class="fas fa-spinner fa-spin"></i> بارکرنا وانەیان ژ سێرڤەرێ Cloudflare...';
        }
        try {
            await window.CloudflareLessons.fetchLessons();
            renderHomeCloudflareLessons();
        } catch (err) {
            const fallbackCached = window.CloudflareLessons.getCachedLessons();
            if (fallbackCached.length > 0 || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
                renderHomeCloudflareLessons();
                return;
            }
            if (cfHomeStatus) {
                cfHomeStatus.innerHTML = `<span style="color:#dc2626;"><i class="fas fa-exclamation-triangle"></i> ${err.message}</span>`;
            }
            window.CloudflareLessons.renderLessonsGrid(cfHomeGrid, [], {
                emptyText: 'نەشیا پەیوەندیێ ب سێرڤەرێ وانەیان بکەت.'
            });
        }
    }

    if (cfHomeGradeFilter) cfHomeGradeFilter.addEventListener('change', renderHomeCloudflareLessons);
    if (cfHomeSearch) cfHomeSearch.addEventListener('input', renderHomeCloudflareLessons);
    if (cfHomeRefreshBtn) cfHomeRefreshBtn.addEventListener('click', loadHomeCloudflareLessons);
    window.addEventListener('cloudflareLessonsUpdated', renderHomeCloudflareLessons);
    window.addEventListener('offline', renderHomeCloudflareLessons);
    window.addEventListener('online', loadHomeCloudflareLessons);

    // ==========================================
    // 12. SECONDARY LEARNING TOOLS CONTROLLER (CLOUDFLARE R2 + D1 GLOBAL SYNC + IN-APP VIEWER)
    // ==========================================
    const LT_CACHE_KEY = 'tp_learning_tools_v1';
    const LT_CF_COL = 'learning_tools';
    const CF_LT_WORKER_URL = (typeof window !== 'undefined' && (window.CLOUDFLARE_WORKER_URL || window.API_BASE_URL))
        ? String(window.CLOUDFLARE_WORKER_URL || window.API_BASE_URL).replace(/\/+$/, '')
        : 'https://parwarda-api.hussein-zebary-chemistry96.workers.dev';

    const DEFAULT_LEARNING_TOOLS_SEED = [
        {
            id: 'tool_peyvin_alfa',
            title: 'پەیڤین - زیرەکێ کورد',
            description: 'زیرەکێ کورد یێ دەنگی و وێنەیی ب AI، مامۆستایێ زیرەک، فێربوونا زمانان و تەجوید',
            icon: 'fa-robot',
            color: '#7c3aed',
            fileUrl: '/assets/aistudio/alfa_44d4d18f.html',
            fileName: 'alfa_44d4d18f.html',
            createdAt: 1700000000000,
            updatedAt: 1700000000000
        }
    ];
    const LT_ICON_OPTIONS = [
        'fa-robot', 'fa-brain', 'fa-microphone', 'fa-wand-magic-sparkles',
        'fa-flask', 'fa-atom', 'fa-book-open', 'fa-graduation-cap',
        'fa-language', 'fa-calculator', 'fa-laptop-code', 'fa-globe',
        'fa-lightbulb', 'fa-compass', 'fa-puzzle-piece', 'fa-gamepad',
        'fa-headphones', 'fa-video', 'fa-star', 'fa-rocket',
        'fa-shapes', 'fa-microscope', 'fa-dna', 'fa-music'
    ];
    const LT_COLOR_OPTIONS = [
        '#7c3aed', '#0ea5e9', '#2563eb', '#10b981',
        '#f59e0b', '#ec4899', '#e63946', '#6366f1'
    ];

    const secondaryToolsAccordion = document.getElementById('secondary-tools-accordion');
    const dynamicToolsSlot = document.getElementById('dynamic-learning-tools-slot');
    const addLearningToolBtn = document.getElementById('btn-add-learning-tool');
    const addLearningToolLabel = document.getElementById('btn-add-learning-tool-label');

    const ltModal = document.getElementById('learning-tool-modal');
    const ltCloseModalBtn = document.getElementById('lt-close-modal-btn');
    const ltModalTitleText = document.getElementById('lt-modal-title-text');
    const ltForm = document.getElementById('learning-tool-form');
    const ltFileInput = document.getElementById('lt-file-input');
    const ltFileLabelHeading = document.getElementById('lt-file-label-heading');
    const ltFileNameDisplay = document.getElementById('lt-file-name-display');
    const ltFileHintDisplay = document.getElementById('lt-file-hint-display');
    const ltTitleLabel = document.getElementById('lt-title-label');
    const ltTitleInput = document.getElementById('lt-title-input');
    const ltDescLabel = document.getElementById('lt-desc-label');
    const ltDescInput = document.getElementById('lt-desc-input');
    const ltIconLabel = document.getElementById('lt-icon-label');
    const ltIconGrid = document.getElementById('lt-icon-grid');
    const ltColorLabel = document.getElementById('lt-color-label');
    const ltColorGrid = document.getElementById('lt-color-grid');
    const ltFormError = document.getElementById('lt-form-error');
    const ltSaveBtn = document.getElementById('lt-save-btn');
    const ltSaveBtnText = document.getElementById('lt-save-btn-text');
    const ltCancelBtn = document.getElementById('lt-cancel-btn');

    const ltPreviewBox = document.getElementById('lt-preview-box');
    const ltPreviewIconBadge = document.getElementById('lt-preview-icon-badge');
    const ltPreviewIcon = document.getElementById('lt-preview-icon');
    const ltPreviewTitle = document.getElementById('lt-preview-title');
    const ltPreviewDesc = document.getElementById('lt-preview-desc');

    const ltDeleteModal = document.getElementById('learning-tool-delete-modal');
    const ltDeleteModalTitle = document.getElementById('lt-delete-modal-title');
    const ltDeleteModalMsg = document.getElementById('lt-delete-modal-msg');
    const ltConfirmDeleteBtn = document.getElementById('lt-confirm-delete-btn');
    const ltCancelDeleteBtn = document.getElementById('lt-cancel-delete-btn');

    let learningToolsList = [];
    let ltEditingToolId = null;
    let ltExistingFileUrl = '';
    let ltExistingFileName = '';
    let ltSelectedIcon = 'fa-robot';
    let ltSelectedColor = '#7c3aed';
    let ltPendingDeleteTool = null;
    let ltSyncInFlight = false;
    let ltWorkerToolsSupported = null;

    function isLearningToolAdmin() {
        if (isGuestSession()) return false;
        const cfUser = window.CloudflareLessons ? window.CloudflareLessons.getCurrentUser() : null;
        return Boolean(
            dataStore.isCurrentUserSuperAdmin() ||
            (cfUser && (cfUser.role === 'admin' || cfUser.isAdmin === true))
        );
    }

    function getCfBearerToken() {
        try {
            return localStorage.getItem('parwarda_token') || localStorage.getItem('token') || '';
        } catch (e) {
            return '';
        }
    }

    function safeToolIcon(rawIcon) {
        const s = String(rawIcon || '').trim();
        return /^fa-[a-z0-9-]+$/i.test(s) ? s : 'fa-robot';
    }

    function safeToolColor(rawColor) {
        const s = String(rawColor || '').trim();
        return /^#[0-9a-f]{3,8}$/i.test(s) ? s : '#7c3aed';
    }

    function safeToolFileUrl(rawUrl) {
        const s = String(rawUrl || '').trim();
        if (!s || s.includes('..')) return '';
        if (s.startsWith('/learning-tools-uploads/') || s.startsWith('/assets/aistudio/') || /^https?:\/\//i.test(s)) {
            return s;
        }
        return '';
    }

    function hexToRgba(hex, alpha) {
        const clean = safeToolColor(hex).replace('#', '');
        let r = 124, g = 58, b = 237;
        if (clean.length === 3) {
            r = parseInt(clean[0] + clean[0], 16);
            g = parseInt(clean[1] + clean[1], 16);
            b = parseInt(clean[2] + clean[2], 16);
        } else if (clean.length >= 6) {
            r = parseInt(clean.slice(0, 2), 16);
            g = parseInt(clean.slice(2, 4), 16);
            b = parseInt(clean.slice(4, 6), 16);
        }
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }

    function readCachedLearningTools() {
        try {
            const raw = localStorage.getItem(LT_CACHE_KEY);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) return parsed;
        } catch (e) {}
        return null;
    }

    function writeCachedLearningTools(list) {
        try {
            localStorage.setItem(LT_CACHE_KEY, JSON.stringify(Array.isArray(list) ? list : []));
        } catch (e) {}
    }

    function buildToolViewerHref(tool, safeUrl) {
        const id = encodeURIComponent(String((tool && tool.id) || ''));
        const u = encodeURIComponent(String(safeUrl || ''));
        const t = encodeURIComponent(String((tool && tool.title) || ''));
        return `tool-viewer.html?id=${id}&u=${u}&t=${t}`;
    }

    async function uploadLearningToolFileToR2(file) {
        const token = getCfBearerToken();
        if (!token) {
            throw new Error('Missing Cloudflare auth token');
        }
        if (window.CloudflareStorage && typeof window.CloudflareStorage.uploadFile === 'function') {
            const uploaded = await window.CloudflareStorage.uploadFile(file, 'html_files');
            if (uploaded && uploaded.url) {
                return { fileUrl: uploaded.url, fileName: file.name };
            }
        }
        const fd = new FormData();
        fd.append('file', file);
        fd.append('folder', 'html_files');
        const res = await fetch(`${CF_LT_WORKER_URL}/api/upload`, {
            method: 'POST',
            headers: { 'Authorization': 'Bearer ' + token },
            body: fd
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            throw new Error(data.error || `Cloudflare R2 Upload HTTP ${res.status}`);
        }
        const rawKeyOrUrl = data.url || data.fileKey || data.key || '';
        const cleanUrl = /^https?:\/\//i.test(rawKeyOrUrl)
            ? rawKeyOrUrl
            : `${CF_LT_WORKER_URL}/${encodeURIComponent(String(rawKeyOrUrl).replace(/^\/+/, '')).replace(/%2F/g, '/')}`;
        if (!cleanUrl || cleanUrl === `${CF_LT_WORKER_URL}/`) {
            throw new Error('Invalid Cloudflare R2 response URL');
        }
        return { fileUrl: cleanUrl, fileName: file.name };
    }

    async function saveLearningToolToCloudflareD1(toolRecord) {
        const token = getCfBearerToken();
        if (!token || !toolRecord || !toolRecord.id) return false;
        const headers = {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'Authorization': 'Bearer ' + token
        };
        const updatedAt = Number(toolRecord.updatedAt) || Date.now();
        const res = await fetch(`${CF_LT_WORKER_URL}/api/docs`, {
            method: 'PUT',
            headers,
            body: JSON.stringify({
                col: LT_CF_COL,
                docId: String(toolRecord.id),
                data: toolRecord,
                updatedAt
            })
        });
        if (ltWorkerToolsSupported !== false) {
            fetch(`${CF_LT_WORKER_URL}/api/learning-tools`, {
                method: 'POST',
                headers,
                body: JSON.stringify(toolRecord)
            }).then(r => {
                if (r.status === 404) ltWorkerToolsSupported = false;
                else if (r.ok) ltWorkerToolsSupported = true;
            }).catch(() => {});
        }
        if (!res.ok) {
            const errJson = await res.json().catch(() => ({}));
            throw new Error(errJson.error || `Cloudflare D1 HTTP ${res.status}`);
        }
        return true;
    }

    async function deleteLearningToolFromCloudflareD1(toolId) {
        const token = getCfBearerToken();
        if (!token || !toolId) return false;
        const headers = {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'Authorization': 'Bearer ' + token
        };
        let deleted = false;
        try {
            const res = await fetch(`${CF_LT_WORKER_URL}/api/docs`, {
                method: 'DELETE',
                headers,
                body: JSON.stringify({
                    col: LT_CF_COL,
                    docId: String(toolId)
                })
            });
            deleted = res.ok;
        } catch (e) {}

        // Also write a soft tombstone in D1 so older/local caches never resurrect the deleted tool
        try {
            const tombRes = await fetch(`${CF_LT_WORKER_URL}/api/docs`, {
                method: 'PUT',
                headers,
                body: JSON.stringify({
                    col: LT_CF_COL,
                    docId: String(toolId),
                    data: { __deleted: true, updatedAt: Date.now() },
                    updatedAt: Date.now()
                })
            });
            if (tombRes.ok) deleted = true;
        } catch (e) {}

        if (ltWorkerToolsSupported !== false) {
            fetch(`${CF_LT_WORKER_URL}/api/learning-tools/${encodeURIComponent(String(toolId))}`, {
                method: 'DELETE',
                headers
            }).then(r => {
                if (r.status === 404) ltWorkerToolsSupported = false;
                else if (r.ok) ltWorkerToolsSupported = true;
            }).catch(() => {});
        }
        return deleted;
    }

    async function fetchCloudflareLearningToolsState() {
        const activeMap = new Map();
        const tombstoneMap = new Map();
        let supported = false;

        try {
            const res = await fetch(`${CF_LT_WORKER_URL}/api/docs?col=${encodeURIComponent(LT_CF_COL)}`, {
                method: 'GET',
                cache: 'no-store',
                headers: { 'Accept': 'application/json' }
            });
            if (res.ok) {
                supported = true;
                const payload = await res.json().catch(() => ({}));
                const docs = Array.isArray(payload && payload.docs) ? payload.docs : [];
                docs.forEach(d => {
                    if (!d || String(d.col || '') !== LT_CF_COL || !d.docId) return;
                    const id = String(d.docId);
                    const rowData = (d.data && typeof d.data === 'object') ? d.data : {};
                    const updatedAt = Number(d.updatedAt || rowData.updatedAt) || 0;
                    if (rowData.__deleted) {
                        const prevTomb = tombstoneMap.get(id) || 0;
                        if (updatedAt >= prevTomb) tombstoneMap.set(id, updatedAt);
                        return;
                    }
                    const normalized = {
                        id,
                        title: String(rowData.title || ''),
                        description: String(rowData.description || ''),
                        icon: safeToolIcon(rowData.icon),
                        color: safeToolColor(rowData.color),
                        fileUrl: safeToolFileUrl(rowData.fileUrl),
                        fileName: String(rowData.fileName || ''),
                        createdAt: Number(rowData.createdAt) || updatedAt || Date.now(),
                        updatedAt: updatedAt || Number(rowData.createdAt) || Date.now()
                    };
                    if (normalized.title && normalized.fileUrl) {
                        activeMap.set(id, normalized);
                    }
                });
            }
        } catch (err) {
            console.warn('Cloudflare /api/docs learning_tools fetch warning:', err);
        }

        if (ltWorkerToolsSupported !== false) {
            try {
                const wRes = await fetch(`${CF_LT_WORKER_URL}/api/learning-tools`, {
                    method: 'GET',
                    cache: 'no-store',
                    headers: { 'Accept': 'application/json' }
                });
                if (wRes.status === 404) {
                    ltWorkerToolsSupported = false;
                } else if (wRes.ok) {
                    ltWorkerToolsSupported = true;
                    supported = true;
                    const wData = await wRes.json().catch(() => ({}));
                    const wTools = Array.isArray(wData && wData.tools) ? wData.tools : [];
                    wTools.forEach(t => {
                        if (!t || !t.id || t.__deleted) return;
                        const id = String(t.id);
                        const tombAt = tombstoneMap.get(id) || 0;
                        const upd = Number(t.updatedAt || t.createdAt) || 0;
                        if (tombAt > upd) return;
                        if (!activeMap.has(id)) {
                            const url = safeToolFileUrl(t.fileUrl);
                            if (t.title && url) {
                                activeMap.set(id, {
                                    id,
                                    title: String(t.title),
                                    description: String(t.description || ''),
                                    icon: safeToolIcon(t.icon),
                                    color: safeToolColor(t.color),
                                    fileUrl: url,
                                    fileName: String(t.fileName || ''),
                                    createdAt: Number(t.createdAt) || Date.now(),
                                    updatedAt: upd || Date.now()
                                });
                            }
                        }
                    });
                }
            } catch (e) {}
        }

        return { activeMap, tombstoneMap, supported };
    }

    function mergeLearningToolsSources(cfState, localTools) {
        const mergedMap = new Map();
        const cfActive = (cfState && cfState.activeMap) ? cfState.activeMap : new Map();
        const cfTombs = (cfState && cfState.tombstoneMap) ? cfState.tombstoneMap : new Map();

        cfActive.forEach((item, id) => {
            const tombAt = cfTombs.get(id) || 0;
            if (tombAt > (item.updatedAt || 0)) return;
            mergedMap.set(id, item);
        });

        (Array.isArray(localTools) ? localTools : []).forEach(t => {
            if (!t || !t.id) return;
            const id = String(t.id);
            const url = safeToolFileUrl(t.fileUrl);
            if (!t.title || !url) return;
            const localUpd = Number(t.updatedAt || t.createdAt) || 0;
            const tombAt = cfTombs.get(id) || 0;
            if (tombAt >= localUpd && tombAt > 0) return;

            const existing = mergedMap.get(id);
            const candidate = {
                id,
                title: String(t.title),
                description: String(t.description || ''),
                icon: safeToolIcon(t.icon),
                color: safeToolColor(t.color),
                fileUrl: url,
                fileName: String(t.fileName || ''),
                createdAt: Number(t.createdAt) || Date.now(),
                updatedAt: localUpd || Date.now()
            };

            if (!existing) {
                mergedMap.set(id, candidate);
            } else {
                const existingIsRemote = /^https?:\/\//i.test(existing.fileUrl);
                const candidateIsRemote = /^https?:\/\//i.test(candidate.fileUrl);
                if (candidateIsRemote && !existingIsRemote) {
                    mergedMap.set(id, candidate);
                } else if (!existingIsRemote && candidateIsRemote) {
                    // keep existing? wait: prefer whichever has global R2 URL
                } else if (candidate.updatedAt > existing.updatedAt) {
                    mergedMap.set(id, candidate);
                }
            }
        });

        return Array.from(mergedMap.values()).sort((a, b) => {
            const ca = Number(a.createdAt) || 0;
            const cb = Number(b.createdAt) || 0;
            return ca - cb;
        });
    }

    async function syncLocalLearningToolsToCloudflare(cfState, toolsList) {
        if (ltSyncInFlight || !isLearningToolAdmin()) return;
        const token = getCfBearerToken();
        if (!token || !cfState || !cfState.supported) return;
        if (typeof navigator !== 'undefined' && navigator.onLine === false) return;

        ltSyncInFlight = true;
        let changed = false;
        try {
            const updatedList = toolsList.slice();
            for (let i = 0; i < updatedList.length; i++) {
                const tool = updatedList[i];
                if (!tool || !tool.id) continue;
                const inCloud = cfState.activeMap.has(tool.id);
                const isLocalUpload = String(tool.fileUrl || '').startsWith('/learning-tools-uploads/');
                if (inCloud && !isLocalUpload) continue;

                const nextTool = Object.assign({}, tool);
                if (isLocalUpload) {
                    try {
                        const fileResp = await fetch(tool.fileUrl, { cache: 'no-store' });
                        if (fileResp.ok) {
                            const blob = await fileResp.blob();
                            const safeName = tool.fileName || (tool.id + '.html');
                            const mime = blob.type || (/\.html?$/i.test(safeName) ? 'text/html' : 'application/octet-stream');
                            const fileObj = new File([blob], safeName, { type: mime });
                            const r2Res = await uploadLearningToolFileToR2(fileObj);
                            if (r2Res && r2Res.fileUrl) {
                                nextTool.fileUrl = r2Res.fileUrl;
                                nextTool.updatedAt = Date.now();
                            }
                        }
                    } catch (upErr) {
                        console.warn('Could not migrate local tool file to R2:', tool.id, upErr);
                    }
                }

                try {
                    await saveLearningToolToCloudflareD1(nextTool);
                    updatedList[i] = nextTool;
                    changed = true;
                    if (nextTool.fileUrl !== tool.fileUrl) {
                        fetch(`/api/learning-tools/${encodeURIComponent(nextTool.id)}`, {
                            method: 'PUT',
                            headers: getAuthHeaders(true),
                            body: JSON.stringify(nextTool)
                        }).catch(() => {});
                    }
                } catch (syncErr) {
                    console.warn('Could not sync learning tool to D1:', tool.id, syncErr);
                }
            }

            if (changed) {
                learningToolsList = updatedList;
                writeCachedLearningTools(learningToolsList);
                renderLearningTools();
            }
        } finally {
            ltSyncInFlight = false;
        }
    }

    function refreshLearningToolLabels() {
        if (addLearningToolLabel) {
            addLearningToolLabel.textContent = msg5({
                ku_ba: 'زێدەکرنا بەشەکێ نوو',
                ku_so: 'زیادکردنی بەشێکی نوێ',
                ar: 'إضافة قسم جديد',
                en: 'Add New Tool',
                syr: 'ܐܘܣܦ ܡܢܬܐ ܚܕܬܐ'
            });
        }
        if (ltFileLabelHeading) {
            ltFileLabelHeading.textContent = msg5({
                ku_ba: 'فایلا HTML یان فایلەکا دی ئەپلۆد بکە',
                ku_so: 'فایلی HTML یان فایلێکی تر ئەپلۆد بکە',
                ar: 'ارفع ملف HTML أو أي ملف آخر',
                en: 'Upload HTML or Document File',
                syr: 'ܐܣܩ ܦܝܠܐ ܕ HTML ܐܘ ܐܚܪܢܐ'
            });
        }
        if (ltFileHintDisplay) {
            ltFileHintDisplay.textContent = msg5({
                ku_ba: 'دەمێ کلیک لسەر هاتە کرن د بەرنامەی دا ب هەموو تایبەتمەندیێن دەنگ و کامێرایێ ڤەدبیتن',
                ku_so: 'کە کلیک کرا لەناو بەرنامەکەدا بە هەموو تایبەتمەندی دەنگ و کامێرا دەکرێتەوە',
                ar: 'عند النقر يفتح داخل التطبيق بكامل صلاحيات الصوت والكاميرا والذكاء الاصطناعي',
                en: 'Opens directly inside the app with AI, microphone & camera connected',
                syr: 'ܟܕ ܬܢܩܫ ܥܠܘܗܝ ܦܬܚ ܒܓܘ ܬܘܟܢܝܬܐ'
            });
        }
        if (ltTitleLabel) {
            ltTitleLabel.textContent = msg5({
                ku_ba: 'ناڤێ بەشی (Title)',
                ku_so: 'ناوی بەش (Title)',
                ar: 'اسم القسم (العنوان)',
                en: 'Section Title',
                syr: 'ܫܡܐ ܕܡܢܬܐ'
            });
        }
        if (ltDescLabel) {
            ltDescLabel.textContent = msg5({
                ku_ba: 'نڤیسینا لسەر کارتێ (Description)',
                ku_so: 'نووسینی سەر کارت (Description)',
                ar: 'الوصف الظاهر على البطاقة',
                en: 'Card Description Text',
                syr: 'ܢܘܗܪܐ ܥܠ ܟܪܛܝܣܐ'
            });
        }
        if (ltIconLabel) {
            ltIconLabel.textContent = msg5({
                ku_ba: 'ئایکونەکێ جوان هەلبژێرە',
                ku_so: 'ئایکۆنێکی جوان هەڵبژێرە',
                ar: 'اختر أيقونة جميلة',
                en: 'Choose an Icon',
                syr: 'ܓܒܝ ܨܘܪܬܐ ܫܦܝܪܬܐ'
            });
        }
        if (ltColorLabel) {
            ltColorLabel.textContent = msg5({
                ku_ba: 'ڕەنگێ کارتێ هەلبژێرە',
                ku_so: 'ڕەنگی کارت هەڵبژێرە',
                ar: 'اختر لون البطاقة',
                en: 'Choose Card Color',
                syr: 'ܓܒܝ ܓܘܢܐ ܕܟܪܛܝܣܐ'
            });
        }
        if (ltCancelBtn) {
            ltCancelBtn.textContent = msg5({
                ku_ba: 'پاشگەزبوون',
                ku_so: 'پاشگەزبوونەوە',
                ar: 'إلغاء',
                en: 'Cancel',
                syr: 'ܒܛܠ'
            });
        }
        if (ltCancelDeleteBtn) {
            ltCancelDeleteBtn.textContent = msg5({
                ku_ba: 'نەخێر',
                ku_so: 'نەخێر',
                ar: 'لا',
                en: 'No',
                syr: 'ܠܐ'
            });
        }
    }

    function updateLearningToolPreview() {
        const color = safeToolColor(ltSelectedColor);
        const icon = safeToolIcon(ltSelectedIcon);
        const titleVal = (ltTitleInput && ltTitleInput.value.trim()) || msg5({
            ku_ba: 'ناڤێ بەشی...',
            ku_so: 'ناوی بەش...',
            ar: 'اسم القسم...',
            en: 'Section Title...',
            syr: 'ܫܡܐ ܕܡܢܬܐ...'
        });
        const descVal = (ltDescInput && ltDescInput.value.trim()) || msg5({
            ku_ba: 'نڤیسینا لسەر کارتێ ل ڤێرە دهێتە دیتن...',
            ku_so: 'نووسینی سەر کارت لێرە دەردەکەوێت...',
            ar: 'سيظهر نص الوصف هنا...',
            en: 'Card description preview appears here...',
            syr: 'ܢܘܗܪܐ ܕܟܪܛܝܣܐ ܢܬܚܙܐ ܗܪܟܐ...'
        });

        if (ltPreviewBox) {
            ltPreviewBox.style.borderInlineStartColor = color;
            ltPreviewBox.style.background = `linear-gradient(135deg, var(--background-color), ${hexToRgba(color, 0.07)})`;
        }
        if (ltPreviewIconBadge) {
            ltPreviewIconBadge.style.background = hexToRgba(color, 0.14);
            ltPreviewIconBadge.style.color = color;
        }
        if (ltPreviewIcon) {
            ltPreviewIcon.className = `fas ${icon}`;
        }
        if (ltPreviewTitle) {
            ltPreviewTitle.textContent = titleVal;
            ltPreviewTitle.style.color = color;
        }
        if (ltPreviewDesc) {
            ltPreviewDesc.textContent = descVal;
        }
    }

    function renderLtPickers() {
        if (ltIconGrid) {
            ltIconGrid.innerHTML = '';
            LT_ICON_OPTIONS.forEach(iconCls => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'lt-icon-opt' + (iconCls === ltSelectedIcon ? ' active' : '');
                btn.title = iconCls;
                const ic = document.createElement('i');
                ic.className = `fas ${iconCls}`;
                btn.appendChild(ic);
                btn.addEventListener('click', () => {
                    ltSelectedIcon = iconCls;
                    renderLtPickers();
                    updateLearningToolPreview();
                });
                ltIconGrid.appendChild(btn);
            });
        }
        if (ltColorGrid) {
            ltColorGrid.innerHTML = '';
            LT_COLOR_OPTIONS.forEach(hex => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'lt-color-opt' + (hex.toLowerCase() === ltSelectedColor.toLowerCase() ? ' active' : '');
                btn.style.background = hex;
                btn.style.color = hex;
                btn.title = hex;
                if (hex.toLowerCase() === ltSelectedColor.toLowerCase()) {
                    const chk = document.createElement('i');
                    chk.className = 'fas fa-check';
                    chk.style.color = '#ffffff';
                    btn.appendChild(chk);
                }
                btn.addEventListener('click', () => {
                    ltSelectedColor = hex;
                    renderLtPickers();
                    updateLearningToolPreview();
                });
                ltColorGrid.appendChild(btn);
            });
        }
    }

    function renderLearningTools() {
        const isAdmin = isLearningToolAdmin();
        if (addLearningToolBtn) {
            addLearningToolBtn.style.display = isAdmin ? 'inline-flex' : 'none';
        }
        if (!dynamicToolsSlot) return;
        dynamicToolsSlot.innerHTML = '';

        const openHintText = msg5({
            ku_ba: 'ڤەکرن د ناڤ بەرنامەی دا',
            ku_so: 'کردنەوە لەناو بەرنامەکەدا',
            ar: 'فتح داخل التطبيق',
            en: 'Open in App',
            syr: 'ܦܬܘܚ ܒܓܘ ܬܘܟܢܝܬܐ'
        });
        const editLabel = msg5({
            ku_ba: 'تەعدیلکرن',
            ku_so: 'دەستکاریکردن',
            ar: 'تعديل',
            en: 'Edit',
            syr: 'ܫܚܠܦ'
        });
        const deleteLabel = msg5({
            ku_ba: 'ژێبرن',
            ku_so: 'سڕینەوە',
            ar: 'حذف',
            en: 'Delete',
            syr: 'ܫܝܦ'
        });

        const list = Array.isArray(learningToolsList) ? learningToolsList : [];
        list.forEach(tool => {
            const safeUrl = safeToolFileUrl(tool && tool.fileUrl);
            if (!safeUrl) return;
            const icon = safeToolIcon(tool.icon);
            const color = safeToolColor(tool.color);

            const wrap = document.createElement('div');
            wrap.className = 'learning-tool-card-wrap';

            const link = document.createElement('a');
            link.href = buildToolViewerHref(tool, safeUrl);
            link.className = 'action-card learning-tool-card';
            link.style.borderInlineStartColor = color;
            link.style.background = `linear-gradient(135deg, var(--surface-color), ${hexToRgba(color, 0.07)})`;

            const badge = document.createElement('div');
            badge.className = 'lt-icon-badge';
            badge.style.background = hexToRgba(color, 0.14);
            badge.style.color = color;
            const iconEl = document.createElement('i');
            iconEl.className = `fas ${icon}`;
            badge.appendChild(iconEl);

            const h3 = document.createElement('h3');
            h3.style.color = color;
            h3.textContent = String(tool.title || '');

            const p = document.createElement('p');
            p.textContent = String(tool.description || '');

            const hint = document.createElement('span');
            hint.className = 'lt-open-hint';
            hint.style.color = color;
            const extIcon = document.createElement('i');
            extIcon.className = 'fas fa-play-circle';
            const hintSpan = document.createElement('span');
            hintSpan.textContent = openHintText;
            hint.appendChild(extIcon);
            hint.appendChild(hintSpan);

            link.appendChild(badge);
            link.appendChild(h3);
            if (tool.description) link.appendChild(p);
            link.appendChild(hint);
            wrap.appendChild(link);

            if (isAdmin) {
                const actions = document.createElement('div');
                actions.className = 'lt-admin-actions';

                const editBtn = document.createElement('button');
                editBtn.type = 'button';
                editBtn.className = 'lt-admin-btn lt-edit-btn';
                editBtn.title = editLabel;
                editBtn.setAttribute('aria-label', editLabel);
                const editIc = document.createElement('i');
                editIc.className = 'fas fa-pen';
                editBtn.appendChild(editIc);
                editBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    openLearningToolModal(tool);
                });

                const delBtn = document.createElement('button');
                delBtn.type = 'button';
                delBtn.className = 'lt-admin-btn lt-delete-btn';
                delBtn.title = deleteLabel;
                delBtn.setAttribute('aria-label', deleteLabel);
                const delIc = document.createElement('i');
                delIc.className = 'fas fa-trash-alt';
                delBtn.appendChild(delIc);
                delBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    openDeleteLearningToolModal(tool);
                });

                actions.appendChild(editBtn);
                actions.appendChild(delBtn);
                wrap.appendChild(actions);
            }

            dynamicToolsSlot.appendChild(wrap);
        });
    }

    async function loadLearningTools() {
        const cached = readCachedLearningTools();
        if (cached && cached.length > 0) {
            learningToolsList = cached;
            renderLearningTools();
        } else if (!cached) {
            learningToolsList = DEFAULT_LEARNING_TOOLS_SEED.slice();
            renderLearningTools();
        }

        if (typeof navigator !== 'undefined' && navigator.onLine === false) return;

        try {
            const [cfState, localResp] = await Promise.all([
                fetchCloudflareLearningToolsState(),
                fetch('/api/learning-tools', { cache: 'no-store' }).catch(() => null)
            ]);

            let localTools = [];
            if (localResp && localResp.ok) {
                const ct = (localResp.headers.get('content-type') || '').toLowerCase();
                if (ct.includes('application/json')) {
                    const localData = await localResp.json().catch(() => null);
                    if (localData && Array.isArray(localData.tools)) {
                        localTools = localData.tools;
                    }
                }
            }

            const merged = mergeLearningToolsSources(
                cfState,
                localTools.length > 0 ? localTools : (cached && cached.length > 0 ? cached : DEFAULT_LEARNING_TOOLS_SEED)
            );
            if (merged.length > 0 || cfState.supported || localTools.length > 0) {
                learningToolsList = merged;
                writeCachedLearningTools(learningToolsList);
                renderLearningTools();
            }

            // If logged in as Admin, transparently migrate any local-only tools & files to Cloudflare R2 + D1
            if (isLearningToolAdmin() && getCfBearerToken()) {
                syncLocalLearningToolsToCloudflare(cfState, learningToolsList);
            }
        } catch (err) {
            console.warn('Could not load learning tools:', err);
        }
    }

    function openLearningToolModal(toolToEdit = null) {
        if (!isLearningToolAdmin() || !ltModal) return;
        refreshLearningToolLabels();
        ltEditingToolId = toolToEdit ? String(toolToEdit.id) : null;
        ltExistingFileUrl = toolToEdit ? String(toolToEdit.fileUrl || '') : '';
        ltExistingFileName = toolToEdit ? String(toolToEdit.fileName || '') : '';
        ltSelectedIcon = safeToolIcon(toolToEdit ? toolToEdit.icon : 'fa-robot');
        ltSelectedColor = safeToolColor(toolToEdit ? toolToEdit.color : '#7c3aed');

        if (ltFormError) ltFormError.style.display = 'none';
        if (ltFileInput) ltFileInput.value = '';
        if (ltTitleInput) ltTitleInput.value = toolToEdit ? String(toolToEdit.title || '') : '';
        if (ltDescInput) ltDescInput.value = toolToEdit ? String(toolToEdit.description || '') : '';

        if (ltModalTitleText) {
            ltModalTitleText.textContent = toolToEdit
                ? msg5({
                    ku_ba: 'تەعدیلکرنا بەشێ فێربوونێ',
                    ku_so: 'دەستکاریکردنی بەشی فێربوون',
                    ar: 'تعديل قسم التعلم',
                    en: 'Edit Learning Section',
                    syr: 'ܫܚܠܦ ܡܢܬܐ ܕܝܘܠܦܢܐ'
                })
                : msg5({
                    ku_ba: 'زێدەکرنا بەشێ فێربوونێ یێ نوو',
                    ku_so: 'زیادکردنی بەشێکی فێربوونی نوێ',
                    ar: 'إضافة قسم تعليمي جديد',
                    en: 'Add New Learning Section',
                    syr: 'ܐܘܣܦ ܡܢܬܐ ܚܕܬܐ ܕܝܘܠܦܢܐ'
                });
        }
        if (ltSaveBtnText) {
            ltSaveBtnText.textContent = toolToEdit
                ? msg5({
                    ku_ba: 'تۆمارکرنا گۆڕانکاریان',
                    ku_so: 'پاشەکەوتکردنی گۆڕانکارییەکان',
                    ar: 'حفظ التعديلات',
                    en: 'Save Changes',
                    syr: 'ܢܛܘܪ ܫܘܚܠܦ̈ܐ'
                })
                : msg5({
                    ku_ba: 'خەزنکرن و بەلاڤکرن',
                    ku_so: 'پاشەکەوتکردن و بڵاوکردنەوە',
                    ar: 'حفظ ونشر',
                    en: 'Save & Publish',
                    syr: 'ܢܛܘܪ ܘܦܪܘܣ'
                });
        }
        if (ltFileNameDisplay) {
            ltFileNameDisplay.textContent = (toolToEdit && (toolToEdit.fileName || toolToEdit.fileUrl))
                ? `${msg5({ ku_ba: 'فایلا نها:', ku_so: 'فایلی ئێستا:', ar: 'الملف الحالي:', en: 'Current file:', syr: 'ܦܝܠܐ ܗܫܝܐ:' })} ${toolToEdit.fileName || toolToEdit.fileUrl}`
                : msg5({
                    ku_ba: 'فایلەکێ هەلبژێرە (HTML, PDF, وێنە...)',
                    ku_so: 'فایلێک هەڵبژێرە (HTML, PDF, وێنە...)',
                    ar: 'اختر ملفاً (HTML، PDF، صورة...)',
                    en: 'Select a file (HTML, PDF, Image...)',
                    syr: 'ܓܒܝ ܦܝܠܐ (HTML، PDF...)'
                });
        }

        renderLtPickers();
        updateLearningToolPreview();
        ltModal.style.display = 'flex';
    }

    function closeLearningToolModal() {
        if (ltModal) ltModal.style.display = 'none';
    }

    function openDeleteLearningToolModal(tool) {
        if (!isLearningToolAdmin() || !ltDeleteModal || !tool) return;
        refreshLearningToolLabels();
        ltPendingDeleteTool = tool;
        if (ltDeleteModalTitle) {
            ltDeleteModalTitle.textContent = msg5({
                ku_ba: 'ژێبرنا بەشی',
                ku_so: 'سڕینەوەی بەش',
                ar: 'حذف القسم',
                en: 'Delete Section',
                syr: 'ܫܝܦܐ ܕܡܢܬܐ'
            });
        }
        if (ltDeleteModalMsg) {
            const titleText = String(tool.title || '');
            ltDeleteModalMsg.textContent = msg5({
                ku_ba: `ئایا تۆ پشتراستی کو دڤێت «${titleText}» ژێببەی؟`,
                ku_so: `ئایا دڵنیایت دەتەوێت «${titleText}» بسڕیتەوە؟`,
                ar: `هل أنت متأكد من حذف «${titleText}»؟`,
                en: `Are you sure you want to delete "${titleText}"?`,
                syr: `ܫܪܝܪܐܝܬ ܒܥܝܬ ܬܫܝܦ «${titleText}»؟`
            });
        }
        if (ltConfirmDeleteBtn) {
            ltConfirmDeleteBtn.disabled = false;
            ltConfirmDeleteBtn.textContent = msg5({
                ku_ba: 'بەلێ، ژێببە',
                ku_so: 'بەڵێ، بیسڕەوە',
                ar: 'نعم، احذف',
                en: 'Yes, Delete',
                syr: 'ܐܝܢ، ܫܝܦ'
            });
        }
        ltDeleteModal.style.display = 'flex';
    }

    if (addLearningToolBtn) {
        addLearningToolBtn.addEventListener('click', () => openLearningToolModal(null));
    }
    if (ltCloseModalBtn) {
        ltCloseModalBtn.addEventListener('click', closeLearningToolModal);
    }
    if (ltCancelBtn) {
        ltCancelBtn.addEventListener('click', closeLearningToolModal);
    }
    if (ltModal) {
        ltModal.addEventListener('click', (e) => {
            if (e.target === ltModal) closeLearningToolModal();
        });
    }
    if (ltTitleInput) ltTitleInput.addEventListener('input', updateLearningToolPreview);
    if (ltDescInput) ltDescInput.addEventListener('input', updateLearningToolPreview);

    if (ltFileInput) {
        ltFileInput.addEventListener('change', async () => {
            const file = ltFileInput.files && ltFileInput.files[0];
            if (!file) return;
            if (ltFileNameDisplay) {
                ltFileNameDisplay.textContent = file.name;
            }
            if (ltTitleInput && !ltTitleInput.value.trim()) {
                const lower = file.name.toLowerCase();
                if (lower.endsWith('.html') || lower.endsWith('.htm')) {
                    try {
                        const snippet = await file.slice(0, 32768).text();
                        const match = snippet.match(/<title[^>]*>([^<]+)<\/title>/i);
                        if (match && match[1] && match[1].trim()) {
                            ltTitleInput.value = match[1].trim().slice(0, 150);
                        }
                    } catch (e) {}
                }
                if (!ltTitleInput.value.trim()) {
                    ltTitleInput.value = file.name.replace(/\.[^.]+$/, '').slice(0, 150);
                }
                updateLearningToolPreview();
            }
        });
    }

    if (ltForm) {
        ltForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!isLearningToolAdmin()) return;

            const showLtErr = (msg) => {
                if (ltFormError) {
                    ltFormError.textContent = msg;
                    ltFormError.style.display = 'block';
                }
            };
            if (ltFormError) ltFormError.style.display = 'none';

            const token = getCfBearerToken();
            if (!token) {
                showLtErr(msg5({
                    ku_ba: 'تکایە جارەکێ دی وەک ئەدمین بچۆ ژوور دا بشێی گۆڕانکاریان تۆمار بکەی.',
                    ku_so: 'تکایە دووبارە وەک ئەدمین بچۆ ژوورەوە بۆ پاشەکەوتکردن.',
                    ar: 'يرجى تسجيل الدخول كمشرف مجدداً لحفظ التغييرات.',
                    en: 'Please sign in as Admin again to save changes.',
                    syr: 'ܒܒܥܘ ܥܘܠ ܬܢܝܢܘܬ ܐܝܟ ܡܕܒܪܢܐ.'
                }));
                return;
            }

            const title = ltTitleInput ? ltTitleInput.value.trim() : '';
            const description = ltDescInput ? ltDescInput.value.trim() : '';
            const selectedFile = (ltFileInput && ltFileInput.files && ltFileInput.files[0]) || null;

            if (!title) {
                showLtErr(msg5({
                    ku_ba: 'تکایە ناڤێ بەشی بنڤیسە.',
                    ku_so: 'تکایە ناوی بەش بنووسە.',
                    ar: 'يرجى كتابة اسم القسم.',
                    en: 'Please enter a section title.',
                    syr: 'ܒܒܥܘ ܟܬܘܒ ܫܡܐ ܕܡܢܬܐ.'
                }));
                return;
            }
            if (!selectedFile && !ltExistingFileUrl) {
                showLtErr(msg5({
                    ku_ba: 'تکایە فایلەکێ (HTML یان فایلەکا دی) هەلبژێرە.',
                    ku_so: 'تکایە فایلێک (HTML یان فایلێکی تر) هەڵبژێرە.',
                    ar: 'يرجى اختيار ملف (HTML أو غيره).',
                    en: 'Please select a file to upload.',
                    syr: 'ܒܒܥܘ ܓܒܝ ܦܝܠܐ ܠܡܣܩ.'
                }));
                return;
            }

            if (ltSaveBtn) ltSaveBtn.disabled = true;

            try {
                let fileUrl = ltExistingFileUrl;
                let fileName = ltExistingFileName;

                if (selectedFile) {
                    let uploadedOk = false;
                    try {
                        const r2Res = await uploadLearningToolFileToR2(selectedFile);
                        if (r2Res && r2Res.fileUrl) {
                            fileUrl = r2Res.fileUrl;
                            fileName = r2Res.fileName || selectedFile.name;
                            uploadedOk = true;
                        }
                    } catch (r2Err) {
                        console.warn('R2 upload fallback to local Express:', r2Err);
                    }

                    if (!uploadedOk) {
                        const fd = new FormData();
                        fd.append('file', selectedFile);
                        const upResp = await fetch('/api/learning-tools/upload', {
                            method: 'POST',
                            headers: getAuthHeaders(false),
                            body: fd
                        });
                        const upData = await upResp.json().catch(() => ({}));
                        if (!upResp.ok || !upData.fileUrl) {
                            throw new Error(upData.error || 'نەشیا فایلی ئەپلۆد بکەت.');
                        }
                        fileUrl = upData.fileUrl;
                        fileName = upData.fileName || selectedFile.name;
                    }
                }

                const now = Date.now();
                const prevTool = ltEditingToolId
                    ? learningToolsList.find(t => t && String(t.id) === String(ltEditingToolId))
                    : null;
                const savedId = ltEditingToolId || (`tool_${now}_${Math.random().toString(36).slice(2, 10)}`);
                const toolRecord = {
                    id: savedId,
                    title,
                    description,
                    icon: safeToolIcon(ltSelectedIcon),
                    color: safeToolColor(ltSelectedColor),
                    fileUrl,
                    fileName,
                    createdAt: (prevTool && Number(prevTool.createdAt)) || now,
                    updatedAt: now
                };

                let cfSaved = false;
                let cfError = null;
                try {
                    cfSaved = await saveLearningToolToCloudflareD1(toolRecord);
                } catch (err) {
                    cfError = err;
                }

                let localSavedTools = null;
                try {
                    const endpoint = ltEditingToolId
                        ? `/api/learning-tools/${encodeURIComponent(ltEditingToolId)}`
                        : '/api/learning-tools';
                    const method = ltEditingToolId ? 'PUT' : 'POST';
                    const saveResp = await fetch(endpoint, {
                        method,
                        headers: getAuthHeaders(true),
                        body: JSON.stringify(toolRecord)
                    });
                    const saveData = await saveResp.json().catch(() => ({}));
                    if (saveResp.ok && Array.isArray(saveData.tools)) {
                        localSavedTools = saveData.tools;
                    }
                } catch (e) {}

                if (!cfSaved && !localSavedTools) {
                    throw (cfError || new Error('نەشیا بەشی تۆمار بکەت.'));
                }

                if (ltEditingToolId) {
                    const idx = learningToolsList.findIndex(t => t && String(t.id) === String(savedId));
                    if (idx !== -1) learningToolsList[idx] = toolRecord;
                    else learningToolsList.push(toolRecord);
                } else {
                    learningToolsList.push(toolRecord);
                }
                learningToolsList.sort((a, b) => (Number(a.createdAt) || 0) - (Number(b.createdAt) || 0));
                writeCachedLearningTools(learningToolsList);
                renderLearningTools();
                if (secondaryToolsAccordion) secondaryToolsAccordion.open = true;
                closeLearningToolModal();
                showAppToast(msg5({
                    ku_ba: ltEditingToolId ? 'ب سەرکەفتی هاتە تەعدیلکرن ✅' : 'بەشێ نوو ب سەرکەفتی هاتە زێدەکرن ✅',
                    ku_so: ltEditingToolId ? 'بە سەرکەوتوویی دەستکاری کرا ✅' : 'بەشی نوێ بە سەرکەوتوویی زیادکرا ✅',
                    ar: ltEditingToolId ? 'تم التعديل بنجاح ✅' : 'تمت إضافة القسم بنجاح ✅',
                    en: ltEditingToolId ? 'Updated successfully ✅' : 'New section added successfully ✅',
                    syr: ltEditingToolId ? 'ܐܬܫܚܠܦ ܒܟܫܝܪܘܬܐ ✅' : 'ܡܢܬܐ ܚܕܬܐ ܐܬܬܘܣܦܬ ✅'
                }), 'success');
            } catch (err) {
                showLtErr(err.message || tr('error_occurred', 'هەڵەیەک چێبوو'));
            } finally {
                if (ltSaveBtn) ltSaveBtn.disabled = false;
            }
        });
    }

    if (ltCancelDeleteBtn) {
        ltCancelDeleteBtn.addEventListener('click', () => {
            if (ltDeleteModal) ltDeleteModal.style.display = 'none';
            ltPendingDeleteTool = null;
        });
    }
    if (ltDeleteModal) {
        ltDeleteModal.addEventListener('click', (e) => {
            if (e.target === ltDeleteModal) {
                ltDeleteModal.style.display = 'none';
                ltPendingDeleteTool = null;
            }
        });
    }
    if (ltConfirmDeleteBtn) {
        ltConfirmDeleteBtn.addEventListener('click', async () => {
            if (!isLearningToolAdmin() || !ltPendingDeleteTool) return;
            const targetId = String(ltPendingDeleteTool.id || '');
            if (!targetId) return;
            const token = getCfBearerToken();
            if (!token) {
                if (ltDeleteModal) ltDeleteModal.style.display = 'none';
                showAppToast(msg5({
                    ku_ba: 'تکایە جارەکێ دی وەک ئەدمین بچۆ ژوور.',
                    ku_so: 'تکایە دووبارە وەک ئەدمین بچۆ ژوورەوە.',
                    ar: 'يرجى تسجيل الدخول كمشرف مجدداً.',
                    en: 'Please sign in as Admin again.',
                    syr: 'ܒܒܥܘ ܥܘܠ ܬܢܝܢܘܬ ܐܝܟ ܡܕܒܪܢܐ.'
                }), 'error');
                return;
            }

            ltConfirmDeleteBtn.disabled = true;
            try {
                const cfDeleted = await deleteLearningToolFromCloudflareD1(targetId);
                let localDeleted = false;
                try {
                    const resp = await fetch(`/api/learning-tools/${encodeURIComponent(targetId)}`, {
                        method: 'DELETE',
                        headers: getAuthHeaders(true)
                    });
                    if (resp.ok) localDeleted = true;
                } catch (e) {}

                if (!cfDeleted && !localDeleted) {
                    throw new Error('نەشیا بەشی ژێببەت.');
                }
                learningToolsList = learningToolsList.filter(t => t && String(t.id) !== targetId);
                writeCachedLearningTools(learningToolsList);
                renderLearningTools();
                if (ltDeleteModal) ltDeleteModal.style.display = 'none';
                ltPendingDeleteTool = null;
                showAppToast(msg5({
                    ku_ba: 'ب سەرکەفتی هاتە ژێبرن 🗑️',
                    ku_so: 'بە سەرکەوتوویی سڕایەوە 🗑️',
                    ar: 'تم الحذف بنجاح 🗑️',
                    en: 'Deleted successfully 🗑️',
                    syr: 'ܐܬܫܝܦ ܒܟܫܝܪܘܬܐ 🗑️'
                }), 'success');
            } catch (err) {
                showAppToast(err.message || tr('error_occurred', 'هەڵەیەک چێبوو'), 'error');
            } finally {
                ltConfirmDeleteBtn.disabled = false;
            }
        });
    }

    window.addEventListener('parwardaAuthChanged', () => {
        renderLearningTools();
        loadLearningTools();
    });

    // Run initial state check & fetch Cloudflare lessons immediately on page load
    refreshLearningToolLabels();
    loadLearningTools();
    updateCfQuickComposeUI();
    checkAuthStateAndDisplay();
    loadHomeCloudflareLessons();
});




