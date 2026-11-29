// =========================================================================
// API Client (Cloudflare/Backend bindings cleared)
// =========================================================================

(function (global) {
    'use strict';

    const API_BASE_URL = 'https://parwarda-api.hussein-zebary-chemistry96.workers.dev';
    const CLOUDFLARE_WORKER_URL = API_BASE_URL;
    global.API_BASE_URL = API_BASE_URL;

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

    const CF_USER_STORAGE_KEY = 'parwarda_cf_user';
    const ADMIN_USERNAME = 'hussein';
    const ADMIN_PASSWORD = 'password123';

    function safeSetLS(key, val) {
        if (!key) return false;
        if (typeof global.safeLocalStorageSet === 'function') {
            return global.safeLocalStorageSet(key, val);
        }
        const strVal = typeof val === 'string' ? val : String(val);
        try {
            localStorage.setItem(key, strVal);
            return true;
        } catch (err) {
            try {
                localStorage.removeItem('cf_db_cache_v1');
                localStorage.removeItem('tp_offline_cf_lessons_v1');
                localStorage.setItem(key, strVal);
                return true;
            } catch (err2) {
                return false;
            }
        }
    }

    function isAdminCredentials(username, password) {
        return username && username.toLowerCase() === ADMIN_USERNAME.toLowerCase();
    }

    let cachedLessons = [];
    let isLoadingLessons = false;
    let lastFetchError = null;
    const OFFLINE_CF_LESSONS_KEY = 'tp_offline_cf_lessons_v1';

    function saveOfflineCfSnapshot(lessons) {
        try {
            const list = Array.isArray(lessons) ? lessons : [];
            const nonVideo = list.filter(it => {
                if (!it) return false;
                const ct = String(it.cfType || it.fileType || '').toLowerCase();
                return ct !== 'video' && !it.youtubeUrl;
            }).map(it => {
                const copy = Object.assign({}, it);
                delete copy.raw;
                return copy;
            });
            localStorage.setItem(OFFLINE_CF_LESSONS_KEY, JSON.stringify(nonVideo));
        } catch (e) {
            try {
                const list = Array.isArray(lessons) ? lessons : [];
                const ultraSlim = list.filter(it => it && String(it.cfType || it.fileType || '').toLowerCase() !== 'video' && !it.youtubeUrl).map(it => {
                    const copy = Object.assign({}, it);
                    delete copy.raw;
                    if (copy.htmlContent && copy.htmlContent.length > 60000) copy.htmlContent = '';
                    return copy;
                });
                localStorage.setItem(OFFLINE_CF_LESSONS_KEY, JSON.stringify(ultraSlim));
            } catch (e2) {}
        }
    }

    function loadOfflineCfSnapshot() {
        try {
            const raw = localStorage.getItem(OFFLINE_CF_LESSONS_KEY);
            if (!raw) return [];
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [];
        } catch (e) {
            return [];
        }
    }

    try {
        const snap = loadOfflineCfSnapshot();
        if (snap.length > 0) {
            cachedLessons = snap;
        }
    } catch (e) {}

    async function fetchWithTimeout(url, options, timeoutMs) {
        const ms = Number(timeoutMs) > 0 ? Number(timeoutMs) : 6500;
        if (typeof AbortController === 'undefined') {
            return fetch(url, options);
        }
        const ctrl = new AbortController();
        const opts = Object.assign({}, options || {});
        if (!opts.signal) opts.signal = ctrl.signal;
        const timer = setTimeout(() => {
            try { ctrl.abort(); } catch (e) {}
        }, ms);
        try {
            return await fetch(url, opts);
        } finally {
            clearTimeout(timer);
        }
    }

    function escapeHtml(str) {
        if (str === null || str === undefined) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    function safeParseMeta(rawMeta) {
        if (!rawMeta) return {};
        if (typeof rawMeta === 'object' && !Array.isArray(rawMeta)) {
            return rawMeta;
        }
        if (typeof rawMeta === 'string') {
            try {
                const parsed = JSON.parse(rawMeta);
                return parsed && typeof parsed === 'object' ? parsed : {};
            } catch (e) {
                return {};
            }
        }
        return {};
    }

    function showCfToast(message, type) {
        const container = document.getElementById('app-toast-container');
        if (container) {
            const toast = document.createElement('div');
            toast.className = `app-toast ${type || 'info'}`;
            const iconClass = type === 'success' ? 'fa-check-circle' : (type === 'error' ? 'fa-exclamation-circle' : 'fa-info-circle');
            const color = type === 'success' ? '#28a745' : (type === 'error' ? '#dc3545' : '#2563eb');
            toast.innerHTML = `<i class="fas ${iconClass}" style="font-size:1.2rem; color:${color}; flex-shrink:0;"></i><span>${escapeHtml(message)}</span>`;
            container.appendChild(toast);
            setTimeout(() => {
                toast.style.opacity = '0';
                toast.style.transform = 'translateY(14px)';
                toast.style.transition = 'all 0.25s ease';
                setTimeout(() => toast.remove(), 260);
            }, 3800);
            return;
        }

        let fbToast = document.getElementById('cf-floating-toast');
        if (!fbToast) {
            fbToast = document.createElement('div');
            fbToast.id = 'cf-floating-toast';
            fbToast.style.cssText = 'position:fixed; bottom:22px; left:50%; transform:translateX(-50%); z-index:9999999; padding:12px 20px; border-radius:12px; font-family:inherit; font-size:0.9rem; font-weight:600; color:#fff; box-shadow:0 10px 30px rgba(0,0,0,0.3); display:flex; align-items:center; gap:10px; max-width:90%; transition:opacity 0.25s ease;';
            document.body.appendChild(fbToast);
        }
        fbToast.style.background = type === 'error' ? '#b91c1c' : (type === 'success' ? '#15803d' : '#1e40af');
        fbToast.innerHTML = `<i class="fas ${type === 'error' ? 'fa-exclamation-circle' : (type === 'success' ? 'fa-check-circle' : 'fa-info-circle')}"></i><span>${escapeHtml(message)}</span>`;
        fbToast.style.opacity = '1';
        clearTimeout(fbToast._timer);
        fbToast._timer = setTimeout(() => {
            fbToast.style.opacity = '0';
        }, 3800);
    }

    // =========================================================================
    // 1. USER SESSION & SETTINGS SYNC (/register, /login, /settings)
    // =========================================================================
    function normalizeUser(rawPayload, fallback) {
        const fb = fallback || {};
        const root = rawPayload && typeof rawPayload === 'object' ? rawPayload : {};
        const src = (root.user && typeof root.user === 'object')
            ? root.user
            : ((root.data && typeof root.data === 'object' && !Array.isArray(root.data)) ? root.data : root);

        const rawSettings = safeParseMeta(src.settings || root.settings);
        const bookmarks = Array.isArray(rawSettings.bookmarks) ? rawSettings.bookmarks.map(String) : [];
        const idVal = src.id ?? src.user_id ?? src.uid ?? fb.id ?? '';
        const usernameVal = String(src.username || fb.username || '').trim();
        const rawRole = (src.role === 'teacher' || src.role === 'student' || src.role === 'admin')
            ? src.role
            : ((fb.role === 'teacher' || fb.role === 'student' || fb.role === 'admin') ? fb.role : 'student');
        const isOfficialAdminUser = rawRole === 'admin' || (usernameVal && (usernameVal.toLowerCase() === ADMIN_USERNAME || usernameVal.toLowerCase() === 'hussein23') && localStorage.getItem('parwarda_admin_unlocked') === 'true');
        const roleVal = isOfficialAdminUser ? 'admin' : rawRole;
        const fullNameVal = src.full_name || src.fullName || src.name || fb.full_name || usernameVal || 'بەکارهێنەر';

        const normalizedSettings = Object.assign({}, rawSettings, {
            bookmarks: bookmarks
        });

        return {
            id: idVal !== undefined && idVal !== null ? String(idVal) : '',
            full_name: String(fullNameVal),
            username: usernameVal,
            role: roleVal,
            status: String(src.status || fb.status || ''),
            settings: normalizedSettings
        };
    }

    function getCurrentUser() {
        try {
            const raw = localStorage.getItem(CF_USER_STORAGE_KEY) || localStorage.getItem('parwarda_user');
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed === 'object' && (parsed.id || parsed.user_id || parsed.uid || parsed.username)) {
                    return normalizeUser(parsed);
                }
            }
            const storedAppUser = JSON.parse(localStorage.getItem('app_logged_in_user') || 'null');
            if (storedAppUser && storedAppUser.cfAuth && (storedAppUser.id || storedAppUser.uid)) {
                return normalizeUser(storedAppUser);
            }
            const token = localStorage.getItem('parwarda_token') || localStorage.getItem('token');
            if (token && storedAppUser && (storedAppUser.id || storedAppUser.uid)) {
                return normalizeUser(storedAppUser);
            }
            return null;
        } catch (e) {
            return null;
        }
    }

    function findTeacherRecordForUser(user) {
        if (!user) return null;
        let list = [];
        try {
            if (global.EducationalData && typeof global.EducationalData.getAllTeachers === 'function') {
                list = global.EducationalData.getAllTeachers();
            } else {
                list = JSON.parse(localStorage.getItem('app_learn_teachers') || '[]');
            }
        } catch (e) { list = []; }
        if (!Array.isArray(list)) return null;
        const uid = String(user.id || '').trim();
        const uname = String(user.username || '').trim().toLowerCase();
        return list.find(t =>
            (uid && (String(t.id || '') === uid || String(t.cfUserId || '') === uid)) ||
            (uname && ((t.username && String(t.username).trim().toLowerCase() === uname) || (t.email && String(t.email).trim().toLowerCase() === uname)))
        ) || null;
    }

    function isGenericAdminLabel(name) {
        if (global.EducationalData && typeof global.EducationalData.isGenericAdminName === 'function') {
            return global.EducationalData.isGenericAdminName(name);
        }
        const s = String(name || '').trim().toLowerCase();
        if (!s) return true;
        return [
            'admin', 'super admin', 'superadmin', 'administrator',
            'ئەدمین', 'ئەدمینێ گشتی', 'ئەدمینی گشتی',
            'مدير', 'المشرف', 'المشرف العام', 'مشرف',
            'ܡܕܒܪܢܐ', 'ܡܕܒܪܢܐ ܓܘܢܝܐ'
        ].includes(s);
    }

    function resolveTeacherForCloudUser(user, rawUserId, rawNameHint) {
        const teachers = (global.EducationalData && typeof global.EducationalData.getAllTeachers === 'function')
            ? (global.EducationalData.getAllTeachers() || [])
            : [];
        const uid = String((user && user.id) || rawUserId || '').trim();
        const uname = String((user && user.username) || '').trim().toLowerCase();
        let rec = null;
        if (uid && uid !== '0' && uid !== 'admin') {
            rec = teachers.find(t => String(t.id || '') === uid || String(t.cfUserId || '') === uid) || null;
        }
        if (!rec && uname) {
            rec = teachers.find(t =>
                (t.username && String(t.username).trim().toLowerCase() === uname) ||
                (t.email && String(t.email).trim().toLowerCase() === uname)
            ) || null;
        }
        const isAdminCtx = Boolean(
            (user && user.role === 'admin') ||
            uid === '0' ||
            uid === 'admin' ||
            uid === 't_hussein' ||
            uname === 'hussein' ||
            uname === 'hussein23' ||
            uname === 'admin' ||
            isGenericAdminLabel(rawNameHint)
        );
        if (!rec && isAdminCtx && global.EducationalData && typeof global.EducationalData.getTeacherById === 'function') {
            rec = global.EducationalData.getTeacherById('t_hussein') || null;
        }
        return rec;
    }

    function syncUserToAppMirrors(user) {
        if (!user || !user.id) {
            localStorage.removeItem('parwarda_user');
            localStorage.removeItem('app_logged_in_user');
            localStorage.removeItem('app_user_profile');
            localStorage.removeItem('app_learn_current_teacher');
            localStorage.removeItem('app_learn_user_role');
            localStorage.removeItem('is_admin_mode_active');
            localStorage.removeItem('parwarda_admin_unlocked');
            return;
        }

        const isAdminRole = user.role === 'admin';
        const lowerUsername = String(user.username || '').trim().toLowerCase();
        const isPrimaryHusseinAdmin = lowerUsername === 'hussein' || lowerUsername === 'hussein23' || isAdminRole;
        let teacherRec = (user.role === 'teacher' || isAdminRole) ? findTeacherRecordForUser(user) : null;
        if (!teacherRec && isAdminRole && global.EducationalData && typeof global.EducationalData.getTeacherById === 'function') {
            teacherRec = global.EducationalData.getTeacherById('t_hussein');
        }

        let existingProfile = null;
        try {
            const parsedProf = JSON.parse(localStorage.getItem('app_user_profile') || 'null');
            if (parsedProf && (!parsedProf.ownerUid || String(parsedProf.ownerUid) === String(user.id))) {
                if (!parsedProf.username || !user.username || parsedProf.username === user.username) {
                    existingProfile = parsedProf;
                }
            }
        } catch (e) {}

        const fallbackAvatar = (global.AvatarPresets && typeof global.AvatarPresets.getDefaultAvatar === 'function')
            ? global.AvatarPresets.getDefaultAvatar(isAdminRole ? 'teacher' : user.role)
            : '';
        const resolvedAvatar = (user.settings && user.settings.avatar)
            || (teacherRec && teacherRec.avatar)
            || (existingProfile && existingProfile.avatar)
            || fallbackAvatar;
        const nameCandidates = [
            teacherRec && teacherRec.name,
            user.settings && user.settings.teacherDisplayName,
            existingProfile && existingProfile.name,
            user.full_name,
            user.username
        ];
        let resolvedName = '';
        for (let i = 0; i < nameCandidates.length; i++) {
            const c = String(nameCandidates[i] || '').trim();
            if (c && (!isAdminRole || !isGenericAdminLabel(c))) {
                resolvedName = c;
                break;
            }
        }
        if (!resolvedName) {
            resolvedName = isAdminRole ? 'مامۆستا' : (user.full_name || user.username || 'بەکارهێنەر');
        }
        const resolvedTeacherId = isAdminRole
            ? ((teacherRec && teacherRec.id) || (isPrimaryHusseinAdmin ? 't_hussein' : String(user.id)))
            : (user.role === 'teacher' ? ((teacherRec && teacherRec.id) || String(user.id)) : '');

        // Resolve authoritative approval status (never bypass pending teachers!)
        const workerStatus = String(user.status || '').trim().toLowerCase();
        const recStatus = teacherRec ? String(teacherRec.status || '').trim().toLowerCase() : '';
        let resolvedTeacherStatus = '';
        if (isAdminRole) {
            resolvedTeacherStatus = 'approved';
        } else if (user.role === 'teacher') {
            if (workerStatus === 'rejected' || recStatus === 'rejected') {
                resolvedTeacherStatus = 'rejected';
            } else if (workerStatus === 'approved' || recStatus === 'approved') {
                resolvedTeacherStatus = 'approved';
            } else {
                resolvedTeacherStatus = 'pending';
            }
        }

        // Resolve teacher institution/grade/department permissions
        const allGradeIds = ['kg', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', 'univ'];
        const allDeptIds = Array.isArray(global.UNIVERSITY_DEPARTMENTS) ? global.UNIVERSITY_DEPARTMENTS.map(d => d.id) : [];

        const settingsDepts = (user.settings && Array.isArray(user.settings.departments)) ? user.settings.departments.map(String) : null;
        const recDepts = (teacherRec && Array.isArray(teacherRec.departments)) ? teacherRec.departments.map(String) : null;
        const resolvedDepts = isAdminRole ? allDeptIds : (recDepts || settingsDepts || []);

        const settingsGrades = (user.settings && Array.isArray(user.settings.grades)) ? user.settings.grades.map(String) : null;
        const recGrades = (teacherRec && Array.isArray(teacherRec.grades)) ? teacherRec.grades.map(String) : null;
        let resolvedGrades = isAdminRole
            ? allGradeIds
            : (recGrades || settingsGrades || (resolvedDepts.length > 0 ? ['univ'] : ['10', '11', '12']));
        if (!isAdminRole && resolvedDepts.length > 0 && !resolvedGrades.includes('univ')) {
            resolvedGrades = [...resolvedGrades, 'univ'];
        }

        const resolvedStages = isAdminRole
            ? ['1', '2', '3', '4', '5', '6']
            : ((teacherRec && Array.isArray(teacherRec.stages) ? teacherRec.stages : null) || (user.settings && Array.isArray(user.settings.stages) ? user.settings.stages : []) || []);

        const resolvedCanAddDeptSubjects = isAdminRole
            ? true
            : ((teacherRec && teacherRec.canAddDeptSubjects !== undefined)
                ? Boolean(teacherRec.canAddDeptSubjects)
                : ((user.settings && user.settings.canAddDeptSubjects !== undefined) ? Boolean(user.settings.canAddDeptSubjects) : true));

        const resolvedInstitutionType = isAdminRole
            ? 'all'
            : ((teacherRec && teacherRec.institutionType) || (user.settings && user.settings.institutionType) || (resolvedDepts.length > 0 && resolvedGrades.filter(g => g !== 'univ').length === 0 ? 'university' : 'school'));

        const resolvedSubject = (teacherRec && teacherRec.subject)
            || (user.settings && user.settings.subject)
            || (existingProfile && existingProfile.subject)
            || 'کیمیا (Chemistry)';

        safeSetLS('parwarda_user', JSON.stringify(user));

        safeSetLS('app_logged_in_user', JSON.stringify({
            uid: String(user.id),
            id: String(user.id),
            displayName: resolvedName,
            full_name: resolvedName,
            username: user.username,
            email: isPrimaryHusseinAdmin ? 'Hussein.zebary.chemistry96@gmail.com' : '',
            photoURL: resolvedAvatar,
            role: user.role,
            isAdmin: isAdminRole,
            cfAuth: true
        }));

        const resolvedBio = (teacherRec && teacherRec.bio)
            || (user.settings && user.settings.bio)
            || (existingProfile && existingProfile.bio)
            || ((isAdminRole || user.role === 'teacher') ? 'مامۆستا' : 'قوتابی');
        const resolvedPhone = (teacherRec && teacherRec.phone) || (user.settings && user.settings.phone) || (existingProfile && existingProfile.phone) || '';
        const resolvedEmail = (teacherRec && teacherRec.email) || (user.settings && user.settings.email) || (existingProfile && existingProfile.email) || '';
        const resolvedSocialLinks = (teacherRec && teacherRec.socialLinks) || (user.settings && user.settings.socialLinks) || (existingProfile && existingProfile.socialLinks) || {};
        const resolvedHighBranch = (user.settings && (user.settings.highSchoolBranch || user.settings.branch)) || (existingProfile && existingProfile.highSchoolBranch) || '';
        const resolvedGradeBranches = (user.settings && user.settings.gradeBranches && typeof user.settings.gradeBranches === 'object')
            ? user.settings.gradeBranches
            : ((existingProfile && existingProfile.gradeBranches) || {});
        const resolvedSelUni = (user.settings && user.settings.selectedUniversityId) || (existingProfile && existingProfile.selectedUniversityId) || '';
        const resolvedSelDept = (user.settings && user.settings.selectedDepartmentId) || (existingProfile && existingProfile.selectedDepartmentId) || '';
        const resolvedSelStage = (user.settings && user.settings.selectedStage) || (existingProfile && existingProfile.selectedStage) || '';

        safeSetLS('app_user_profile', JSON.stringify({
            ownerUid: String(user.id),
            name: resolvedName,
            username: user.username,
            role: user.role,
            avatar: resolvedAvatar,
            bio: resolvedBio,
            phone: resolvedPhone,
            email: resolvedEmail,
            socialLinks: resolvedSocialLinks,
            subject: resolvedSubject,
            teacherId: resolvedTeacherId,
            teacherStatus: resolvedTeacherStatus,
            institutionType: resolvedInstitutionType,
            grades: resolvedGrades,
            departments: resolvedDepts,
            stages: resolvedStages,
            highSchoolBranch: resolvedHighBranch,
            gradeBranches: resolvedGradeBranches,
            selectedUniversityId: resolvedSelUni,
            selectedDepartmentId: resolvedSelDept,
            selectedStage: resolvedSelStage,
            canAddDeptSubjects: resolvedCanAddDeptSubjects,
            canPostImages: Boolean(user.canPostImages || (user.settings && user.settings.canPostImages)),
            isProfileComplete: true,
            isGuest: false,
            cfAuth: true,
            updatedAt: Date.now()
        }));

        safeSetLS('app_learn_user_role', isAdminRole ? 'super_admin' : user.role);
        if (isAdminRole) {
            safeSetLS('parwarda_admin_unlocked', 'true');
            safeSetLS('is_admin_mode_active', 'true');
        } else {
            try {
                localStorage.removeItem('parwarda_admin_unlocked');
                localStorage.removeItem('is_admin_mode_active');
            } catch (e) {}
        }

        if (user.role === 'teacher' || isAdminRole) {
            const teacherObj = {
                id: resolvedTeacherId,
                cfUserId: String(user.id),
                name: resolvedName,
                username: user.username,
                avatar: resolvedAvatar,
                bio: resolvedBio,
                phone: resolvedPhone,
                email: resolvedEmail,
                socialLinks: resolvedSocialLinks,
                subject: resolvedSubject,
                institutionType: resolvedInstitutionType,
                grades: resolvedGrades,
                departments: resolvedDepts,
                stages: resolvedStages,
                canAddDeptSubjects: resolvedCanAddDeptSubjects,
                lang: (teacherRec && teacherRec.lang) || (user.settings && user.settings.lang) || 'ku_ba',
                status: resolvedTeacherStatus,
                viewsCount: isPrimaryHusseinAdmin ? 4250 : ((teacherRec && teacherRec.viewsCount) || 0)
            };
            if (global.EducationalData && typeof global.EducationalData.setCurrentTeacher === 'function') {
                global.EducationalData.setCurrentTeacher(teacherObj);
            } else {
                safeSetLS('app_learn_current_teacher', JSON.stringify(teacherObj));
            }
        } else {
            try { localStorage.removeItem('app_learn_current_teacher'); } catch (e) {}
        }
    }

    function setCurrentUser(user) {
        if (!user) {
            try { localStorage.removeItem(CF_USER_STORAGE_KEY); } catch (e) {}
            syncUserToAppMirrors(null);
            global.dispatchEvent(new CustomEvent('parwardaAuthChanged', { detail: null }));
            return null;
        }
        const normalized = normalizeUser(user);
        safeSetLS(CF_USER_STORAGE_KEY, JSON.stringify(normalized));
        syncUserToAppMirrors(normalized);
        global.dispatchEvent(new CustomEvent('parwardaAuthChanged', { detail: normalized }));
        return normalized;
    }

    function logoutUser(options) {
        const opts = options || {};
        [
            'parwarda_token',
            'token',
            'parwarda_user',
            CF_USER_STORAGE_KEY,
            'app_logged_in_user',
            'app_user_profile',
            'app_learn_current_teacher',
            'app_learn_user_role',
            'parwarda_admin_unlocked',
            'is_admin_mode_active',
            'app_learn_pinned_teachers',
            'app_learn_pinned_subjects',
            'app_learn_high_school_branch',
            'app_learn_grade_branches',
            'grade_branch_10',
            'grade_branch_11',
            'grade_branch_12',
            'app_learn_student_departments',
            'app_learn_student_univ_selection',
            'app_learn_student_grades',
            'student_followed_grades'
        ].forEach(k => {
            try { localStorage.removeItem(k); } catch (e) {}
        });

        global.dispatchEvent(new CustomEvent('parwardaAuthChanged', { detail: null }));

        if (!opts.skipRedirect) {
            const file = (window.location.pathname.split('/').pop() || '').toLowerCase();
            if (file && file !== 'index.html') {
                window.location.href = 'index.html';
            }
        }
    }

    function handleUnauthorized401() {
        logoutUser();
    }

    function isAdminUser() {
        if (localStorage.getItem('is_admin_mode_active') === 'true') return true;
        if (localStorage.getItem('parwarda_admin_unlocked') === 'true') return true;
        if (global.EducationalData && typeof global.EducationalData.isCurrentUserSuperAdmin === 'function') {
            if (global.EducationalData.isCurrentUserSuperAdmin()) return true;
        }
        const cfUser = getCurrentUser();
        if (cfUser && cfUser.role === 'admin') return true;
        return false;
    }

    function isGuestUser() {
        if (isAdminUser()) return false;
        const cfUser = getCurrentUser();
        if (cfUser && cfUser.role && cfUser.role !== 'guest') return false;
        try {
            const prof = JSON.parse(localStorage.getItem('app_user_profile') || 'null');
            const stored = JSON.parse(localStorage.getItem('app_logged_in_user') || 'null');
            const localRole = (global.EducationalData && typeof global.EducationalData.getUserRole === 'function')
                ? global.EducationalData.getUserRole()
                : (localStorage.getItem('app_learn_user_role') || '');
            if (localRole === 'guest') return true;
            if (prof && (prof.role === 'guest' || prof.isGuest === true)) return true;
            if (stored && stored.isGuest === true) return true;
        } catch (e) {}
        return !cfUser;
    }

    function isApprovedTeacherOrAdmin() {
        if (isAdminUser()) return true;
        if (isGuestUser()) return false;
        const cfUser = getCurrentUser();
        if (cfUser) {
            if (cfUser.role === 'admin') return true;
            if (cfUser.role !== 'teacher') return false;
            const st = String(cfUser.status || '').trim().toLowerCase();
            if (st === 'rejected') return false;
            if (st === 'approved') return true;
            const rec = findTeacherRecordForUser(cfUser);
            if (rec && String(rec.status || '').trim().toLowerCase() === 'approved') return true;
            try {
                const prof = JSON.parse(localStorage.getItem('app_user_profile') || 'null');
                if (prof && prof.role === 'teacher' && prof.teacherStatus === 'approved' && String(prof.ownerUid || '') === String(cfUser.id || '')) {
                    return true;
                }
            } catch (e) {}
            return false;
        }
        if (global.EducationalData && typeof global.EducationalData.getUserRole === 'function') {
            const localRole = global.EducationalData.getUserRole();
            if (localRole === 'super_admin') return true;
            if (localRole === 'teacher' && typeof global.EducationalData.getCurrentTeacher === 'function') {
                const t = global.EducationalData.getCurrentTeacher();
                return Boolean(t && String(t.status || '').trim().toLowerCase() === 'approved');
            }
        }
        return false;
    }

    function canManageOrDownload() {
        return isApprovedTeacherOrAdmin();
    }

    let _settingsSaveDepth = 0;
    let _lastSettingsSaveAt = 0;

    function applyUserSettings(settings) {
        if (!settings || typeof settings !== 'object') return;

        if (global.EducationalData && typeof global.EducationalData.restoreUserPreferencesFromObject === 'function') {
            global.EducationalData.restoreUserPreferencesFromObject(settings);
        } else {
            if (settings.theme === 'dark' || settings.theme === 'light') {
                document.documentElement.setAttribute('data-theme', settings.theme);
                safeSetLS('userTheme', settings.theme);
                safeSetLS('theme', settings.theme);
                const themeBtn = document.getElementById('theme-toggle-btn');
                if (themeBtn) {
                    themeBtn.innerHTML = settings.theme === 'dark' ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
                }
            }

            if (settings.lang) {
                const normSettingsLang = (typeof global.normalizeLangCode === 'function')
                    ? global.normalizeLangCode(settings.lang, '')
                    : (['ku_ba', 'ku_so', 'ar', 'en', 'syr'].includes(settings.lang) ? settings.lang : '');
                if (normSettingsLang) {
                    safeSetLS('userLanguage', normSettingsLang);
                    safeSetLS('app_active_language', normSettingsLang);
                    if (typeof global.applyGlobalTranslations === 'function') {
                        global.applyGlobalTranslations(normSettingsLang);
                    }
                    global.dispatchEvent(new CustomEvent('languageChanged', { detail: { lang: normSettingsLang, silent: true } }));
                }
            }

            if (Array.isArray(settings.grades) && settings.grades.length > 0) {
                const cleanedGrades = settings.grades.map(String);
                safeSetLS('app_learn_student_grades', JSON.stringify(cleanedGrades));
                safeSetLS('student_followed_grades', JSON.stringify(cleanedGrades));
            }

            if (Array.isArray(settings.pinnedTeachers)) {
                try {
                    const cleanedPins = Array.from(new Set(settings.pinnedTeachers.map(String).filter(Boolean)));
                    safeSetLS('app_learn_pinned_teachers', JSON.stringify(cleanedPins));
                    global.dispatchEvent(new CustomEvent('teachersPinChanged', { detail: { pinnedIds: cleanedPins } }));
                } catch (e) {}
            }

            if (Array.isArray(settings.pinnedSubjects)) {
                try {
                    const cleanedSubPins = Array.from(new Set(settings.pinnedSubjects.map(String).filter(Boolean)));
                    safeSetLS('app_learn_pinned_subjects', JSON.stringify(cleanedSubPins));
                    global.dispatchEvent(new CustomEvent('subjectsPinChanged', { detail: { pinnedKeys: cleanedSubPins } }));
                } catch (e) {}
            }

            if (Array.isArray(settings.pinnedContentIds)) {
                try {
                    const cleanedItemPins = Array.from(new Set(settings.pinnedContentIds.map(String).filter(Boolean)));
                    const curU = getCurrentUser();
                    const pinKey = (curU && curU.id !== undefined && curU.id !== null)
                        ? `app_learn_pinned_content_${curU.id}`
                        : 'app_learn_pinned_content_guest';
                    safeSetLS(pinKey, JSON.stringify(cleanedItemPins));
                    safeSetLS('app_learn_pinned_content', JSON.stringify(cleanedItemPins));
                    global.dispatchEvent(new CustomEvent('contentPinChanged', { detail: { pinnedIds: cleanedItemPins } }));
                } catch (e) {}
            }

            if (settings.highSchoolBranch === 'scientific' || settings.highSchoolBranch === 'literary' || (settings.gradeBranches && typeof settings.gradeBranches === 'object')) {
                try {
                    const gb = (settings.gradeBranches && typeof settings.gradeBranches === 'object') ? settings.gradeBranches : {};
                    const cleanedMap = {};
                    ['10', '11', '12'].forEach(g => {
                        if (gb[g] === 'scientific' || gb[g] === 'literary') {
                            cleanedMap[g] = gb[g];
                            safeSetLS(`grade_branch_${g}`, gb[g]);
                        }
                    });
                    const hasExplicitPerGrade = Object.keys(cleanedMap).length > 0;
                    const primaryBr = (settings.highSchoolBranch === 'scientific' || settings.highSchoolBranch === 'literary')
                        ? settings.highSchoolBranch
                        : (cleanedMap['12'] || cleanedMap['11'] || cleanedMap['10'] || '');
                    if (primaryBr) {
                        safeSetLS('app_learn_high_school_branch', primaryBr);
                        if (!hasExplicitPerGrade) {
                            ['10', '11', '12'].forEach(g => {
                                cleanedMap[g] = primaryBr;
                                safeSetLS(`grade_branch_${g}`, primaryBr);
                            });
                        }
                    }
                    if (hasExplicitPerGrade) {
                        ['10', '11', '12'].forEach(g => {
                            if (!cleanedMap[g]) {
                                try { localStorage.removeItem(`grade_branch_${g}`); } catch (e) {}
                            }
                        });
                    }
                    if (Object.keys(cleanedMap).length > 0) {
                        safeSetLS('app_learn_grade_branches', JSON.stringify(cleanedMap));
                    }
                    global.dispatchEvent(new CustomEvent('highSchoolBranchChanged', {
                        detail: { branch: primaryBr, gradeBranches: cleanedMap }
                    }));
                } catch (e) {}
            }

            if (Array.isArray(settings.departments)) {
                try {
                    safeSetLS('app_learn_student_departments', JSON.stringify(settings.departments.map(String)));
                } catch (e) {}
            }

            const hasUnivSel = settings.selectedUniversityId !== undefined ||
                settings.selectedDepartmentId !== undefined ||
                settings.selectedStage !== undefined;
            if (hasUnivSel) {
                try {
                    const fallbackDept = (Array.isArray(settings.departments) && settings.departments[0]) ? String(settings.departments[0]) : '';
                    safeSetLS('app_learn_student_univ_selection', JSON.stringify({
                        uniId: String(settings.selectedUniversityId || ''),
                        deptId: String(settings.selectedDepartmentId !== undefined ? settings.selectedDepartmentId : fallbackDept),
                        stage: String(settings.selectedStage || '')
                    }));
                } catch (e) {}
            }
        }

        if (typeof settings.geminiApiKey === 'string' && settings.geminiApiKey.trim()) {
            const k = settings.geminiApiKey.trim();
            if (typeof global.saveUserAiConfig === 'function') {
                global.saveUserAiConfig({ apiKey: k, syncServer: false });
            } else {
                safeSetLS('user_gemini_api_key', k);
                safeSetLS('custom_gemini_api_key', k);
                safeSetLS('gk', k);
                safeSetLS('gk2', k);
            }
        }
        if (typeof settings.geminiModel === 'string' && settings.geminiModel.trim()) {
            const m = settings.geminiModel.trim();
            const explicitPick = localStorage.getItem('parwarda_user_picked_model') === '1';
            if (explicitPick || m !== 'gemini-4-hydrogen') {
                if (typeof global.saveUserAiConfig === 'function') {
                    global.saveUserAiConfig({ model: m, syncServer: false, userExplicit: false });
                } else {
                    safeSetLS('custom_gemini_model', m);
                    safeSetLS('user_gemini_model', m);
                }
            }
        }

        global.dispatchEvent(new CustomEvent('parwardaSettingsApplied', { detail: settings }));
    }

    async function saveUserSettingsToServer(partialSettings) {
        const user = getCurrentUser();
        if (!user) return { ok: false, skipped: true };

        const currentSettings = user.settings || {};
        const nextSettings = Object.assign({}, currentSettings, partialSettings || {});
        if (Array.isArray(nextSettings.bookmarks)) {
            nextSettings.bookmarks = Array.from(new Set(nextSettings.bookmarks.map(String)));
        } else {
            nextSettings.bookmarks = [];
        }
        if (Array.isArray(nextSettings.pinnedTeachers)) {
            nextSettings.pinnedTeachers = Array.from(new Set(nextSettings.pinnedTeachers.map(String).filter(Boolean)));
        }
        if (Array.isArray(nextSettings.pinnedSubjects)) {
            nextSettings.pinnedSubjects = Array.from(new Set(nextSettings.pinnedSubjects.map(String).filter(Boolean)));
        }
        if (Array.isArray(nextSettings.pinnedContentIds)) {
            nextSettings.pinnedContentIds = Array.from(new Set(nextSettings.pinnedContentIds.map(String).filter(Boolean)));
        }
        if (Array.isArray(nextSettings.departments)) {
            nextSettings.departments = Array.from(new Set(nextSettings.departments.map(String).filter(Boolean)));
        }

        user.settings = nextSettings;
        safeSetLS(CF_USER_STORAGE_KEY, JSON.stringify(user));
        safeSetLS('parwarda_user', JSON.stringify(user));

        _settingsSaveDepth++;
        _lastSettingsSaveAt = Date.now();
        try {
            const res = await fetch(`${CLOUDFLARE_WORKER_URL}/api/settings`, {
                method: 'POST',
                headers: Object.assign({ 'Accept': 'application/json' }, getAuthHeaders(true)),
                body: JSON.stringify({
                    user_id: user.id,
                    settings: nextSettings
                })
            });

            if (!res.ok) {
                return { ok: false, status: res.status, settings: nextSettings };
            }
            _lastSettingsSaveAt = Date.now();
            global.dispatchEvent(new CustomEvent('parwardaSettingsSaved', { detail: nextSettings }));
            return { ok: true, settings: nextSettings };
        } catch (err) {
            console.warn('Settings sync note:', err);
            return { ok: false, error: err.message, settings: nextSettings };
        } finally {
            _settingsSaveDepth = Math.max(0, _settingsSaveDepth - 1);
        }
    }

    let _refreshPromise = null;
    async function refreshCurrentUserSettings() {
        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
            return getCurrentUser();
        }
        const tok = localStorage.getItem('parwarda_token') || localStorage.getItem('token');
        if (!tok) return null;
        if (_refreshPromise) return _refreshPromise;

        _refreshPromise = (async () => {
            try {
                const res = await fetchWithTimeout(`${CLOUDFLARE_WORKER_URL}/api/me`, {
                    headers: { 'Authorization': 'Bearer ' + tok }
                }, 5000);
                if (res.status === 401) {
                    logoutUser({ skipRedirect: true });
                    return null;
                }
                if (!res.ok) return null;
                const d = await res.json();
                if (!d || !d.user) return null;

                // Skip overwriting if a local save occurred while /api/me was in flight
                if (_settingsSaveDepth > 0 || (Date.now() - _lastSettingsSaveAt) < 2500) {
                    return getCurrentUser();
                }

                const old = getCurrentUser() || {};
                const remoteUser = normalizeUser(d, old);
                const mergedSettings = Object.assign({}, old.settings || {}, remoteUser.settings || {});
                const merged = Object.assign({}, old, remoteUser, { settings: mergedSettings });

                const oldSettingsStr = JSON.stringify(old.settings || {});
                const newSettingsStr = JSON.stringify(merged.settings || {});
                const profileChanged = String(old.id || '') !== String(merged.id || '') ||
                    old.username !== merged.username ||
                    old.full_name !== merged.full_name ||
                    old.status !== merged.status ||
                    old.role !== merged.role;

                if (profileChanged || oldSettingsStr !== newSettingsStr) {
                    setCurrentUser(merged);
                    applyUserSettings(merged.settings);
                } else if (merged.settings && Object.keys(merged.settings).length > 0) {
                    applyUserSettings(merged.settings);
                }
                return merged;
            } catch (e) {
                return null;
            } finally {
                _refreshPromise = null;
            }
        })();
        return _refreshPromise;
    }

    function getBookmarkedIds() {
        const user = getCurrentUser();
        if (!user || !user.settings || !Array.isArray(user.settings.bookmarks)) return [];
        return user.settings.bookmarks.map(String);
    }

    function isBookmarked(postId) {
        if (!postId) return false;
        return getBookmarkedIds().includes(String(postId));
    }

    async function toggleBookmark(postId) {
        const user = getCurrentUser();
        if (!user) {
            openAuthModal('login', 'بۆ نیشانکرنا وانەیان (Bookmarks)، تکایە سەرەتا بچۆ ژوور یان هەژمارەکێ دروست بکە.');
            return { ok: false, requiresAuth: true };
        }

        const targetId = String(postId);
        const existing = getBookmarkedIds();
        const already = existing.includes(targetId);
        const nextBookmarks = already
            ? existing.filter(id => id !== targetId)
            : [targetId, ...existing];

        const result = await saveUserSettingsToServer({ bookmarks: nextBookmarks });
        showCfToast(
            already ? 'ژ لیستا نیشانکرییان هاتە لادان.' : 'د ناڤ لیستا نیشانکرییان (Bookmarks) دا هاتە پاراستن! 🔖',
            already ? 'info' : 'success'
        );
        global.dispatchEvent(new CustomEvent('cloudflareLessonsUpdated', { detail: cachedLessons }));
        return Object.assign({}, result, { bookmarked: !already });
    }

    function getActiveUiLangSafe() {
        try {
            const raw = localStorage.getItem('userLanguage') || localStorage.getItem('app_active_language') || 'ku_ba';
            if (typeof global.normalizeLangCode === 'function') return global.normalizeLangCode(raw, 'ku_ba');
            if (['ku_ba', 'ku_so', 'ar', 'en', 'syr'].includes(raw)) return raw;
        } catch (e) {}
        return 'ku_ba';
    }

    function getAuthErrorCopy(kind) {
        const l = getActiveUiLangSafe();
        const map = {
            usernameExists: {
                ku_ba: 'ئەڤ یوزەرنەیمە بەری نوکە هاتیە تۆمارکرن! تکایە یوزەرنەیمەکێ دی بنڤیسە یان ب ڤی ناڤی بچۆ ژوور.',
                ku_so: 'ئەم ناوی بەکارهێنەرە پێشتر تۆمارکراوە! تکایە ناوێکی تر بنووسە یان بەم ناوە بچۆ ژوورەوە.',
                ar: 'اسم المستخدم هذا مستخدم بالفعل! يرجى اختيار اسم مستخدم آخر أو تسجيل الدخول.',
                en: 'This username is already taken! Please choose another username or sign in.',
                syr: 'ܗܢܐ ܫܡܐ ܕܡܦܠܚܢܐ ܡܬܦܠܚ ܡܢ ܩܕܝܡ! ܒܒܥܘ ܓܒܝ ܫܡܐ ܐܚܪܢܐ.'
            },
            missingFields: {
                ku_ba: 'تکایە ناڤێ تەمام، یوزەرنەیم و پاسوۆردی بنڤیسە.',
                ku_so: 'تکایە ناوی تەواو، ناوی بەکارهێنەر و وشەی نهێنی بنووسە.',
                ar: 'يرجى إدخال الاسم الكامل واسم المستخدم وكلمة المرور.',
                en: 'Please enter full name, username, and password.',
                syr: 'ܒܒܥܘ ܟܬܘܒ ܫܡܐ ܡܫܠܡܢܐ، ܫܡܐ ܕܡܦܠܚܢܐ ܘܡܠܬܐ ܕܥܒܪܐ.'
            },
            dbGeneric: {
                ku_ba: 'خەلەتییەک د تۆمارکرنێ دا چێبوو. تکایە زانیارییان پشکنین بکە و دووبارە هەول بدە.',
                ku_so: 'هەڵەیەک لە تۆمارکردندا ڕوویدا. تکایە زانیارییەکان بپشکنە و دووبارە هەوڵ بدەوە.',
                ar: 'حدث خطأ أثناء التسجيل. يرجى التحقق من البيانات والمحاولة مرة أخرى.',
                en: 'Registration could not be completed. Please check your details and try again.',
                syr: 'ܦܘܕܐ ܓܕܫ ܒܟܬܒܬܐ. ܒܒܥܘ ܢܣܝ ܡܢ ܕܪܝܫ.'
            },
            invalidLogin: {
                ku_ba: 'یوزەرنەیم یان پاسوۆرد خەلەتە.',
                ku_so: 'ناوی بەکارهێنەر یان وشەی نهێنی هەڵەیە.',
                ar: 'اسم المستخدم أو كلمة المرور غير صحيحة.',
                en: 'Invalid username or password.',
                syr: 'ܫܡܐ ܕܡܦܠܚܢܐ ܐܘ ܡܠܬܐ ܕܥܒܪܐ ܠܐ ܬܪܝܨܐ.'
            }
        };
        const bucket = map[kind] || map.dbGeneric;
        return bucket[l] || bucket.ku_ba;
    }

    function isDuplicateUsernameErrorText(raw) {
        const s = String(raw || '');
        return /unique\s*constraint|users\.username|sqlite_constraint|username\s*(?:already\s*)?exists|already\s*(?:exists|taken|registered)|duplicate/i.test(s);
    }

    function isRawDbErrorText(raw) {
        const s = String(raw || '');
        return /d1_error|sqlite_|sql\s*error|constraint\s*failed|no\s*such\s*column/i.test(s);
    }

    async function registerAccount(payload) {
        const opts = payload || {};
        const full_name = String(opts.full_name || opts.name || '').trim();
        const username = String(opts.username || '').trim().replace(/\s+/g, '_');
        const password = String(opts.password || '');
        const role = opts.role === 'teacher' ? 'teacher' : 'student';
        const subject = String(opts.subject || 'کیمیا').trim();
        const dialect = String(opts.dialect || 'بادینی').trim();
        const chosenAvatar = String(opts.avatar || '').trim() || (
            (global.AvatarPresets && typeof global.AvatarPresets.getDefaultAvatar === 'function')
                ? global.AvatarPresets.getDefaultAvatar(role)
                : ''
        );

        if (!full_name || !username || !password) {
            throw new Error(getAuthErrorCopy('missingFields'));
        }

        const scopePayload = {
            institutionType: opts.institutionType || 'school',
            grades: Array.isArray(opts.grades) ? opts.grades.map(String).filter(Boolean) : [],
            departments: Array.isArray(opts.departments) ? opts.departments.map(String).filter(Boolean) : [],
            stages: Array.isArray(opts.stages) ? opts.stages.map(String).filter(Boolean) : [],
            subject: subject,
            dialect: dialect
        };
        if (scopePayload.departments.length > 0 && !scopePayload.grades.includes('univ')) {
            scopePayload.grades.push('univ');
        }

        const cleanGradeBranches = {};
        if (opts.gradeBranches && typeof opts.gradeBranches === 'object') {
            ['10', '11', '12'].forEach(g => {
                const b = opts.gradeBranches[g];
                if (b === 'scientific' || b === 'literary') cleanGradeBranches[g] = b;
            });
        }
        const primaryBranch = (opts.highSchoolBranch === 'scientific' || opts.highSchoolBranch === 'literary')
            ? opts.highSchoolBranch
            : (cleanGradeBranches['12'] || cleanGradeBranches['11'] || cleanGradeBranches['10'] || '');

        const resolvedRegLang = (typeof global.normalizeLangCode === 'function')
            ? global.normalizeLangCode(opts.lang || dialect, '')
            : '';

        const primaryDeptId = opts.selectedDepartmentId || scopePayload.departments[0] || '';
        let primaryUniId = opts.selectedUniversityId || '';
        if (!primaryUniId && primaryDeptId && global.EducationalData && typeof global.EducationalData.getUniversityDepartmentById === 'function') {
            const deptMeta = global.EducationalData.getUniversityDepartmentById(primaryDeptId);
            if (deptMeta && deptMeta.universityId) primaryUniId = String(deptMeta.universityId);
        }
        const primaryStage = opts.selectedStage || scopePayload.stages[0] || '';
        const canAddDeptSubjects = opts.canAddDeptSubjects !== undefined ? Boolean(opts.canAddDeptSubjects) : true;
        const safeAvatarForServer = (chosenAvatar && chosenAvatar.length <= 150000) ? chosenAvatar : '';

        const bodyObj = {
            name: full_name,
            username: username,
            password: password,
            role: role,
            subject: subject,
            dialect: dialect,
            lang: resolvedRegLang || 'ku_ba',
            language: resolvedRegLang || 'ku_ba',
            grades: scopePayload.grades,
            departments: scopePayload.departments,
            stages: scopePayload.stages,
            institutionType: scopePayload.institutionType,
            canAddDeptSubjects: canAddDeptSubjects,
            branch: primaryBranch,
            highSchoolBranch: primaryBranch,
            gradeBranches: cleanGradeBranches,
            selectedUniversityId: primaryUniId,
            selectedDepartmentId: primaryDeptId,
            selectedStage: primaryStage,
            avatar: safeAvatarForServer
        };

        const res = await fetch(`${CLOUDFLARE_WORKER_URL}/api/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify(bodyObj)
        });

        const text = await res.text();
        let data = null;
        try {
            data = text ? JSON.parse(text) : null;
        } catch (e) {
            data = { message: text };
        }

        if (!res.ok) {
            const rawErr = String((data && (data.error || data.message)) || text || '');
            if (res.status === 409 || (data && data.code === 'USERNAME_EXISTS') || isDuplicateUsernameErrorText(rawErr)) {
                const dupErr = new Error(getAuthErrorCopy('usernameExists'));
                dupErr.code = 'USERNAME_EXISTS';
                dupErr.username = username;
                throw dupErr;
            }
            if (isRawDbErrorText(rawErr)) {
                const dbErr = new Error(getAuthErrorCopy('dbGeneric'));
                dbErr.code = 'DB_ERROR';
                throw dbErr;
            }
            throw new Error(rawErr || getAuthErrorCopy('dbGeneric'));
        }

        if (data && data.token) {
            safeSetLS('parwarda_token', data.token);
            safeSetLS('token', data.token);
        }
        if (data && data.user) {
            safeSetLS('parwarda_user', JSON.stringify(data.user));
        } else if (data) {
            safeSetLS('parwarda_user', JSON.stringify(data));
        }

        // Auto-login to obtain real Cloudflare D1 JWT token immediately
        let finalUser = null;
        if (!data || !data.token) {
            try {
                finalUser = await loginAccount({ username, password });
            } catch (autoErr) {
                console.warn('Auto-login after register note:', autoErr);
            }
        }

        if (!finalUser) {
            finalUser = normalizeUser(data, { full_name, username, role });
        }

        const settingsPatch = {};
        if (safeAvatarForServer) settingsPatch.avatar = safeAvatarForServer;
        if (resolvedRegLang) settingsPatch.lang = resolvedRegLang;
        if (scopePayload.grades.length > 0) settingsPatch.grades = scopePayload.grades;
        if (scopePayload.departments.length > 0) settingsPatch.departments = scopePayload.departments;
        if (scopePayload.stages.length > 0) settingsPatch.stages = scopePayload.stages;
        if (scopePayload.institutionType) settingsPatch.institutionType = scopePayload.institutionType;
        if (primaryUniId) settingsPatch.selectedUniversityId = primaryUniId;
        if (primaryDeptId) settingsPatch.selectedDepartmentId = primaryDeptId;
        if (primaryStage) settingsPatch.selectedStage = primaryStage;
        if (Object.keys(cleanGradeBranches).length > 0) settingsPatch.gradeBranches = cleanGradeBranches;
        if (primaryBranch) settingsPatch.highSchoolBranch = primaryBranch;
        if (password) settingsPatch.adminSavedPassword = password;

        if (role === 'teacher') {
            settingsPatch.canAddDeptSubjects = canAddDeptSubjects;
            settingsPatch.subject = subject;
        }

        if (Object.keys(settingsPatch).length > 0) {
            finalUser.settings = Object.assign({}, finalUser.settings || {}, settingsPatch);
        }

        // Persist pending teacher scoping record into EducationalData so Admin sees requested grades/departments
        if (role === 'teacher' && global.EducationalData && typeof global.EducationalData.saveTeacher === 'function') {
            const resolvedTeacherLang = (typeof global.normalizeLangCode === 'function')
                ? global.normalizeLangCode(opts.lang || dialect, 'ku_ba')
                : ({ 'بادینی': 'ku_ba', 'سۆرانی': 'ku_so', 'عەرەبی': 'ar', 'ئینگلیزی': 'en', 'English': 'en', 'سریانی': 'syr', 'سرياني': 'syr', 'ܣܘܪܝܝܐ': 'syr' }[dialect] || 'ku_ba');
            const tStatus = (finalUser.status === 'approved') ? 'approved' : 'pending';
            try {
                global.EducationalData.saveTeacher({
                    id: String(finalUser.id || ('t_' + Date.now())),
                    cfUserId: String(finalUser.id || ''),
                    username: finalUser.username || username,
                    name: finalUser.full_name || full_name,
                    subject: subject,
                    avatar: safeAvatarForServer || (global.AvatarPresets ? global.AvatarPresets.getDefaultAvatar('teacher') : ''),
                    institutionType: scopePayload.institutionType,
                    grades: scopePayload.grades.length > 0 ? scopePayload.grades : ['10', '11', '12'],
                    departments: scopePayload.departments,
                    stages: scopePayload.stages,
                    canAddDeptSubjects,
                    lang: resolvedTeacherLang,
                    status: tStatus
                });
            } catch (e) {}
        }

        finalUser = setCurrentUser(finalUser);
        if (Object.keys(settingsPatch).length > 0) {
            try {
                await Promise.race([
                    saveUserSettingsToServer(settingsPatch).catch(() => {}),
                    new Promise(resolve => setTimeout(resolve, 2500))
                ]);
            } catch (e) {}
        }

        if (finalUser && finalUser.settings) {
            applyUserSettings(finalUser.settings);
        }
        return finalUser;
    }

    async function loginAccount(payload) {
        const opts = payload || {};
        const username = String(opts.username || '').trim();
        const password = String(opts.password || '');

        if (!username || !password) {
            throw new Error(getAuthErrorCopy('missingFields'));
        }

        const res = await fetch(`${CLOUDFLARE_WORKER_URL}/api/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify({
                username: username,
                password: password
            })
        });

        const text = await res.text();
        let data = null;
        try {
            data = text ? JSON.parse(text) : null;
        } catch (e) {
            data = { message: text };
        }

        if (!res.ok) {
            const rawErr = String((data && (data.error || data.message)) || '');
            if (res.status === 401 || res.status === 403 || res.status === 404) {
                throw new Error((!isRawDbErrorText(rawErr) && rawErr) || getAuthErrorCopy('invalidLogin'));
            }
            if (isRawDbErrorText(rawErr)) {
                throw new Error(getAuthErrorCopy('dbGeneric'));
            }
            throw new Error(rawErr || getAuthErrorCopy('invalidLogin'));
        }

        if (data && data.token) {
            safeSetLS('parwarda_token', data.token);
            safeSetLS('token', data.token);
        }
        if (data && data.user) {
            safeSetLS('parwarda_user', JSON.stringify(data.user));
            if (data.user.role === 'admin' || username.toLowerCase() === ADMIN_USERNAME.toLowerCase()) {
                safeSetLS('parwarda_admin_unlocked', 'true');
                safeSetLS('is_admin_mode_active', 'true');
            }
        } else if (data) {
            safeSetLS('parwarda_user', JSON.stringify(data));
            if (username.toLowerCase() === ADMIN_USERNAME.toLowerCase()) {
                safeSetLS('parwarda_admin_unlocked', 'true');
                safeSetLS('is_admin_mode_active', 'true');
            }
        }

        const user = setCurrentUser(normalizeUser(data, { username }));
        if (user && user.settings) {
            applyUserSettings(user.settings);
        }
        return user;
    }

    // =========================================================================
    // 2. LESSONS & POSTS CRUD (GET /, POST /, PUT /, DELETE /)
    // =========================================================================
    function detectFileType(fileTypeHint, fileName, contentType, url) {
        const hasUrl = Boolean(url && String(url).trim() && String(url).trim() !== '#');
        const hint = String(fileTypeHint || '').toLowerCase().trim();
        if (['pdf', 'pptx', 'html', 'image'].includes(hint)) return hint;
        if (hint === 'ppt') return 'pptx';
        if (hint === 'htm') return 'html';
        if (['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(hint)) return 'image';

        const mime = String(contentType || '').toLowerCase();
        if (mime.includes('pdf')) return 'pdf';
        if (mime.startsWith('image/')) return 'image';
        if (mime.includes('html')) return 'html';
        if (mime.includes('presentation') || mime.includes('powerpoint')) return 'pptx';

        const cleanName = String(fileName || '').toLowerCase().split('?')[0].split('#')[0];
        const cleanUrl = String(url || '').toLowerCase().split('?')[0].split('#')[0];
        const candidates = [cleanName, cleanUrl];
        for (const target of candidates) {
            if (!target) continue;
            if (target.endsWith('.pdf')) return 'pdf';
            if (target.endsWith('.pptx') || target.endsWith('.ppt')) return 'pptx';
            if (target.endsWith('.html') || target.endsWith('.htm')) return 'html';
            if (/\.(png|jpe?g|webp|gif|svg|bmp)$/.test(target)) return 'image';
        }

        if (hint === 'post' && !hasUrl) return 'post';
        return hasUrl ? 'other' : 'post';
    }

    function resolveFileUrl(item, meta) {
        const direct = item.file_url || item.url || item.fileUrl || item.download_url || item.downloadUrl || item.r2_url || item.r2Url || item.href
            || meta.file_url || meta.url || meta.fileUrl || meta.download_url || meta.downloadUrl;
        if (direct && typeof direct === 'string' && direct.trim()) {
            const trimmed = direct.trim();
            if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('data:') || trimmed.startsWith('blob:')) {
                return trimmed;
            }
            const cleaned = trimmed.replace(/^\/+/, '');
            return `${CLOUDFLARE_WORKER_URL}/${cleaned}`;
        }

        const key = item.key || item.file_key || item.fileKey || item.object_key || item.objectKey || item.path || meta.file_key || meta.fileKey || meta.key;
        if (key && typeof key === 'string' && key.trim()) {
            const cleanedKey = key.trim().replace(/^\/+/, '');
            return `${CLOUDFLARE_WORKER_URL}/${encodeURIComponent(cleanedKey).replace(/%2F/g, '/')}`;
        }
        // فایل ژ بەر هندێ نەدیار بوو کو کلیلا فایلی د contentData / content_data دا هاتبوو پاشەکەفتکرن
        const altCandidates = [item.html_code, item.youtube_url, item.contentData, item.content_data, meta.contentData, meta.content_data, item.content, item.data];
        for (const alt of altCandidates) {
            if (typeof alt !== 'string') continue;
            if (alt === item.youtube_url && /^https?:/i.test(alt.trim())) continue;
            const a = alt.trim();
            if (!a || a.charAt(0) === '{' || /\s/.test(a)) continue;
            if (/^(https?:\/\/|data:|blob:)/i.test(a)) return a;
            if (/^(malzamat|html_files|exam_questions|uploads|files|videos|images)\//i.test(a) || /\.(pdf|pptx?|html?|png|jpe?g|webp|gif|svg|docx?)$/i.test(a)) {
                return `${CLOUDFLARE_WORKER_URL}/${encodeURIComponent(a.replace(/^\/+/, '')).replace(/%2F/g, '/')}`;
            }
        }
        return '';
    }

    function formatFileSize(bytesOrStr) {
        if (!bytesOrStr) return '';
        if (typeof bytesOrStr === 'string' && /[a-zA-Z]/.test(bytesOrStr)) {
            return bytesOrStr;
        }
        const num = Number(bytesOrStr);
        if (!Number.isFinite(num) || num <= 0) return '';
        if (num >= 1024 * 1024) return `${(num / (1024 * 1024)).toFixed(1)} MB`;
        if (num >= 1024) return `${Math.round(num / 1024)} KB`;
        return `${num} B`;
    }

    function getGradeDisplayName(gradeId) {
        if (!gradeId || String(gradeId) === 'all') return 'پۆلا ١٢';
        const cleanId = String(gradeId).toLowerCase().trim();
        const grades = global.GRADES_CONFIG || [
            { id: '10', name: 'پۆلا ١٠', shortName: 'پۆلا ١٠' },
            { id: '11', name: 'پۆلا ١١', shortName: 'پۆلا ١١' },
            { id: '12', name: 'پۆلا ١٢', shortName: 'پۆلا ١٢' },
            { id: 'univ', name: 'زانکۆ', shortName: 'زانکۆ' }
        ];
        const match = grades.find(g => String(g.id).toLowerCase() === cleanId) || grades.find(g => String(g.id).length > 1 && cleanId.includes(String(g.id).toLowerCase()));
        if (match) return match.shortName || match.name;
        if (/univ/i.test(gradeId)) return 'زانکۆ و پەیمانگە';
        if (/kg/i.test(gradeId)) return 'باخچەی ساوایان';
        if (/10/.test(gradeId)) return 'پۆلا ١٠';
        if (/11/.test(gradeId)) return 'پۆلا ١١';
        if (/12/.test(gradeId)) return 'پۆلا ١٢';
        return `پۆلا ${gradeId}`;
    }

    function normalizeLesson(rawItem, index) {
        const item = rawItem && typeof rawItem === 'object' ? rawItem : {};
        const meta = safeParseMeta(item.meta || item.metadata);

        const fileUrl = resolveFileUrl(item, meta);
        let urlBaseName = '';
        if (fileUrl && !fileUrl.startsWith('data:') && !fileUrl.startsWith('blob:')) {
            try {
                urlBaseName = decodeURIComponent(fileUrl.split('?')[0].split('/').pop() || '');
            } catch (e) {
                urlBaseName = fileUrl.split('?')[0].split('/').pop() || '';
            }
        }

        const title = item.title || meta.title || meta.name || item.name || item.file_name || item.fileName || urlBaseName || `وانە #${index + 1}`;
        const content = item.content !== undefined ? item.content
            : (meta.content !== undefined ? meta.content
                : (meta.description || item.description || meta.desc || item.desc || ''));
        const fileName = meta.fileName || meta.file_name || item.fileName || item.file_name || item.filename || item.originalName || item.key || urlBaseName || (fileUrl ? title : '');
        const contentType = item.contentType || item.content_type || item.mimeType || item.mime_type || meta.contentType || meta.content_type || meta.mimeType || '';
        const fileType = detectFileType(meta.fileType || meta.file_type || item.fileType || item.file_type || meta.format || item.format, fileName, contentType, fileUrl);

        const rawUserId = item.user_id !== undefined && item.user_id !== null && item.user_id !== ''
            ? item.user_id
            : (meta.user_id !== undefined && meta.user_id !== null && meta.user_id !== ''
                ? meta.user_id
                : (item.teacherId || meta.teacherId || ''));

        const rawRole = String(item.role || meta.role || 'teacher').toLowerCase();
        const role = rawRole === 'student' ? 'student' : 'teacher';
        const rawAuthorCandidate = String(item.author_name || meta.author_name || meta.teacherName || item.teacherName || meta.author || item.author || '').trim();
        let authorName = rawAuthorCandidate;
        if (role !== 'student' && (!authorName || authorName === 'مامۆستا' || isGenericAdminLabel(authorName))) {
            const matchedTeacher = resolveTeacherForCloudUser(null, rawUserId, rawAuthorCandidate);
            if (matchedTeacher && matchedTeacher.name && !isGenericAdminLabel(matchedTeacher.name)) {
                authorName = matchedTeacher.name;
            } else if (!authorName || isGenericAdminLabel(authorName)) {
                authorName = 'مامۆستا';
            }
        } else if (!authorName) {
            authorName = role === 'student' ? 'قوتابی' : 'مامۆستا';
        }

        const rawId = item.id !== undefined && item.id !== null ? item.id
            : (meta.id !== undefined && meta.id !== null ? meta.id
                : (item.key || `cf_${index}_${Date.now()}`));

        const rawChapter = String(meta.chapter || item.chapter || '');
        const scopeTagMatch = rawChapter.match(/\[\[dept:([^|\]]*)(?:\|stage:([^\]]*))?\]\]/i);
        const branchTagMatch = rawChapter.match(/\[\[branch:([^\]]*)\]\]/i);
        let cleanChapter = rawChapter;
        if (scopeTagMatch) cleanChapter = cleanChapter.replace(scopeTagMatch[0], '');
        if (branchTagMatch) cleanChapter = cleanChapter.replace(branchTagMatch[0], '');
        cleanChapter = cleanChapter.trim();
        const resolvedDeptId = String(
            meta.departmentId || meta.dept || item.departmentId || item.dept || (scopeTagMatch ? scopeTagMatch[1] : '') || ''
        ).trim();
        const resolvedStage = String(
            meta.stage || item.stage || (scopeTagMatch ? scopeTagMatch[2] : '') || ''
        ).trim();
        const rawBranch = String(
            meta.branch || item.branch || (branchTagMatch ? branchTagMatch[1] : '') || ''
        ).trim().toLowerCase();
        const resolvedBranch = (global.EducationalData && typeof global.EducationalData.normalizeBranchValue === 'function')
            ? global.EducationalData.normalizeBranchValue(rawBranch)
            : (['scientific', 'literary', 'both'].includes(rawBranch) ? rawBranch : '');

        const resolvedGrade = item.grade !== undefined && item.grade !== null && item.grade !== ''
            ? String(item.grade)
            : (meta.grade !== undefined && meta.grade !== null && meta.grade !== ''
                ? String(meta.grade)
                : (item.gradeId !== undefined && item.gradeId !== null && item.gradeId !== ''
                    ? String(item.gradeId)
                    : (meta.gradeId !== undefined && meta.gradeId !== null && meta.gradeId !== ''
                        ? String(meta.gradeId)
                        : (item.pola !== undefined && item.pola !== null && item.pola !== ''
                            ? String(item.pola)
                            : (meta.pola !== undefined && meta.pola !== null && meta.pola !== '' ? String(meta.pola) : '12')))));

        return {
            id: String(rawId),
            user_id: rawUserId !== '' ? String(rawUserId) : '',
            author_name: String(authorName),
            teacherName: String(authorName),
            role: role === 'student' ? 'student' : 'teacher',
            key: item.key || item.file_key || item.fileKey || '',
            title: String(title),
            content: String(content || ''),
            description: String(content || ''),
            grade: resolvedGrade,
            branch: ['10', '11', '12'].includes(resolvedGrade) ? resolvedBranch : '',
            departmentId: resolvedDeptId,
            stage: resolvedStage,
            subject: meta.subject || item.subject || 'کیمیا',
            dialect: meta.dialect || item.dialect || 'بادینی',
            chapter: cleanChapter,
            lang: (typeof global.normalizeLangCode === 'function')
                ? global.normalizeLangCode(meta.lang || item.lang || meta.dialect || item.dialect, 'ku_ba')
                : (meta.lang || item.lang || 'ku_ba'),
            fileName: String(fileName),
            fileSize: formatFileSize(meta.fileSize || meta.file_size || item.fileSize || item.file_size || item.size || meta.size),
            fileType: fileType,
            contentType: contentType,
            fileUrl: fileUrl,
            createdAt: item.created_at || item.createdAt || meta.createdAt || item.uploadedAt || item.uploaded || '',
            raw: item
        };
    }

    function extractArrayFromPayload(payload) {
        if (Array.isArray(payload)) return payload;
        if (payload && typeof payload === 'object') {
            const candidate = payload.lessons || payload.posts || payload.files || payload.items || payload.data || payload.objects || payload.results;
            if (Array.isArray(candidate)) return candidate;
        }
        return [];
    }

    async function fetchLessons() {
        isLoadingLessons = true;
        lastFetchError = null;
        try {
            if (typeof navigator !== 'undefined' && navigator.onLine === false) {
                const offlineSnapshot = loadOfflineCfSnapshot();
                if (offlineSnapshot.length > 0 || cachedLessons.length === 0) {
                    cachedLessons = offlineSnapshot;
                }
                global.dispatchEvent(new CustomEvent('cloudflareLessonsUpdated', { detail: cachedLessons }));
                return cachedLessons;
            }
            // نوکە هەر جۆرەک ژ جەدوەلێ خۆ دهێتە خواندن: video / malzama / exam_question / ai_explanation
            const LESSON_TYPES = ['video', 'malzama', 'exam_question', 'ai_explanation'];
            const fetchOneType = async (t) => {
                const res = await fetchWithTimeout(`${CLOUDFLARE_WORKER_URL}/api/items?type=${t}`, {
                    method: 'GET',
                    cache: 'no-store',
                    headers: { 'Accept': 'application/json' }
                }, 6500);
                if (res.status === 401 || res.status === 403) {
                    if (t === 'video') {
                        handleUnauthorized401();
                        throw new Error(`HTTP ${res.status}: Unauthorized`);
                    }
                    return [];
                }
                if (!res.ok) {
                    if (t === 'video') throw new Error(`HTTP ${res.status}: نەشیا لیستا وانەیان ژ سێرڤەری بینیت.`);
                    return [];
                }
                const text = await res.text();
                let parsed = [];
                if (text && text.trim()) {
                    try {
                        parsed = JSON.parse(text);
                    } catch (parseErr) {
                        if (t === 'video') throw new Error('بەرسڤا سێرڤەری JSON یێ دروست نەبوو.');
                        return [];
                    }
                }
                return extractArrayFromPayload(parsed).map(it => ({ it, t }));
            };

            const groups = await Promise.all(LESSON_TYPES.map(t => fetchOneType(t).catch(e => {
                if (t === 'video') throw e;
                return [];
            })));

            const seenSig = new Set();
            const merged = [];
            groups.forEach(list => list.forEach(({ it, t }) => {
                if (!it || typeof it !== 'object') return;
                // فلاش کارت و پسیارێن هەلبژارتن ب JSON هاتینە پاشەکەفتکرن، نابیت وەک وانە دیار ببن
                const probe = [it.cards_code, it.quiz_code, it.youtube_url, it.content, it.contentData, it.content_data, it.file_url, it.url, it.description, it.data, it.meta, it.metadata, it.body, it.text, it.payload]
                    .map(v => (v && typeof v === 'object') ? (v.__kind ? '{"__kind":1}' : '') : v)
                    .find(v => typeof v === 'string' && v.indexOf('"__kind"') > -1 && v.trim().charAt(0) === '{');
                if (probe) return;
                const sig = JSON.stringify([it.id, it.title, it.file_url || it.key || it.url || it.content || '', it.created_at || it.createdAt || '']);
                if (seenSig.has(sig)) return;
                seenSig.add(sig);
                const knownTypes = ['video', 'malzama', 'exam_question', 'ai_explanation'];
                const ownType = String(it.type || '').toLowerCase();
                merged.push({ it, t: knownTypes.includes(ownType) ? ownType : t });
            }));

            cachedLessons = merged.map(({ it, t }, idx) => {
                const n = normalizeLesson(it, idx);
                n.cfType = t;
                n.cfRawId = n.id;
                if (t !== 'video') n.id = `${t}-${n.id}`;
                return n;
            });

            cachedLessons.sort((a, b) => {
                const da = a.createdAt ? new Date(a.createdAt).getTime() : 0;
                const db = b.createdAt ? new Date(b.createdAt).getTime() : 0;
                return (Number.isFinite(db) ? db : 0) - (Number.isFinite(da) ? da : 0);
            });

            saveOfflineCfSnapshot(cachedLessons);
            global.dispatchEvent(new CustomEvent('cloudflareLessonsUpdated', { detail: cachedLessons }));
            return cachedLessons;
        } catch (err) {
            const offlineSnapshot = loadOfflineCfSnapshot();
            if (offlineSnapshot.length > 0 || cachedLessons.length > 0 || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
                if (offlineSnapshot.length > 0) cachedLessons = offlineSnapshot;
                lastFetchError = null;
                global.dispatchEvent(new CustomEvent('cloudflareLessonsUpdated', { detail: cachedLessons }));
                return cachedLessons;
            }
            lastFetchError = err;
            throw err;
        } finally {
            isLoadingLessons = false;
        }
    }

    async function uploadLesson(options) {
        const opts = options || {};
        const file = opts.file || null;
        const incomingMeta = opts.meta || {};
        const password = typeof opts.password === 'string' ? opts.password.trim() : '';
        const onProgress = typeof opts.onProgress === 'function' ? opts.onProgress : null;
        const currentUser = getCurrentUser();

        const finalMeta = Object.assign({}, incomingMeta);

        if (currentUser) {
            if (finalMeta.user_id === undefined || finalMeta.user_id === '') {
                finalMeta.user_id = currentUser.id;
            }
            const pubTeacher = (global.EducationalData && typeof global.EducationalData.resolvePublishingTeacher === 'function')
                ? global.EducationalData.resolvePublishingTeacher(currentUser)
                : null;
            const fallbackTeacherName = (pubTeacher && pubTeacher.name)
                || (!isGenericAdminLabel(currentUser.full_name) ? currentUser.full_name : 'مامۆستا');
            if (!finalMeta.author_name || isGenericAdminLabel(finalMeta.author_name)) {
                finalMeta.author_name = fallbackTeacherName;
            }
            if (!finalMeta.teacherName || isGenericAdminLabel(finalMeta.teacherName)) {
                finalMeta.teacherName = finalMeta.author_name || fallbackTeacherName;
            }
            if (!finalMeta.role || String(finalMeta.role).toLowerCase() === 'admin') {
                finalMeta.role = currentUser.role === 'student' ? 'student' : 'teacher';
            }
        }

        if (finalMeta.content === undefined && finalMeta.description !== undefined) {
            finalMeta.content = finalMeta.description;
        }
        if (finalMeta.description === undefined && finalMeta.content !== undefined) {
            finalMeta.description = finalMeta.content;
        }

        if (currentUser && currentUser.role === 'student' && !isAdminUser() && !password) {
            const err = new Error('قوتابی نەشێت وانە یان فایلان بەلاڤ بکەت. بۆ نڤیسینا پۆستان بچۆ بەشێ پۆستێن گشتی.');
            err.code = 'FORBIDDEN_STUDENT';
            throw err;
        }

        if (!canManageOrDownload() && !password) {
            const err = new Error('تەنێ مامۆستا و ئەدمین دشێن وانە و فایلان بار بکەن.');
            err.code = 'MISSING_AUTH';
            throw err;
        }

        if (!file && !finalMeta.title && !finalMeta.content) {
            const err = new Error('تکایە ناڤونیشان، ناوەڕۆک یان فایلەکی بنڤیسە بۆ بەلاڤکرنێ.');
            err.code = 'MISSING_CONTENT';
            throw err;
        }

        const authToken = password || localStorage.getItem('parwarda_token') || localStorage.getItem('token') || '';
        if (!authToken) {
            throw new Error('تکایە سەرەتا بچۆ ژوورەوە (Login)');
        }

        let contentData = finalMeta.contentData || finalMeta.content || finalMeta.youtube_url || '';

        // Step 1: Upload file if present to /api/upload
        if (file) {
            const folder = finalMeta.folder || (finalMeta.type === 'malzama' ? 'malzamat' : (finalMeta.type === 'exam_question' ? 'exam_questions' : 'html_files'));
            const formData = new FormData();
            formData.append('file', file);
            formData.append('folder', folder);

            const uploadRes = await fetch(`${CLOUDFLARE_WORKER_URL}/api/upload`, {
                method: 'POST',
                headers: {
                    'Authorization': 'Bearer ' + authToken
                },
                body: formData
            });

            const uploadText = await uploadRes.text();
            let uploadData = {};
            try {
                uploadData = uploadText && uploadText.trim() ? JSON.parse(uploadText) : {};
            } catch (e) {
                uploadData = { error: uploadText || uploadRes.statusText };
            }

            if (!uploadRes.ok) {
                if (uploadRes.status === 401) {
                    handleUnauthorized401();
                }
                const serverMsg = uploadData.error || uploadData.message || uploadText || uploadRes.statusText || 'هەڵە لە ئەپلۆدکردنا فایلێ بۆ R2';
                throw new Error(`${serverMsg} (HTTP ${uploadRes.status})`);
            }

            contentData = uploadData.fileKey || uploadData.url || contentData;
            if (onProgress) {
                onProgress(50, file.size / 2, file.size);
            }
        }

        // Step 2: Send JSON to /api/add-item
        const KNOWN_UPLOAD_TYPES = ['video', 'malzama', 'exam_question', 'ai_explanation', 'quiz', 'flashcard'];
        const wantedType = String(finalMeta.type || '').toLowerCase();
        const resolvedType = KNOWN_UPLOAD_TYPES.includes(wantedType) ? wantedType : 'video';
        const deptIdVal = String(finalMeta.departmentId || finalMeta.dept || '').trim();
        const stageVal = String(finalMeta.stage || '').trim();
        const uploadGradeStr = String(finalMeta.grade || '12');
        const rawBranchVal = String(finalMeta.branch || '').trim().toLowerCase();
        const branchVal = ['10', '11', '12'].includes(uploadGradeStr)
            ? ((global.EducationalData && typeof global.EducationalData.normalizeBranchValue === 'function')
                ? global.EducationalData.normalizeBranchValue(rawBranchVal)
                : (['scientific', 'literary', 'both'].includes(rawBranchVal) ? rawBranchVal : ''))
            : '';
        let encodedChapter = String(finalMeta.chapter || '').trim();
        if (uploadGradeStr === 'univ' && (deptIdVal || stageVal) && encodedChapter.indexOf('[[dept:') === -1) {
            encodedChapter = `${encodedChapter}${encodedChapter ? ' ' : ''}[[dept:${deptIdVal}|stage:${stageVal}]]`;
        }
        if (branchVal && encodedChapter.indexOf('[[branch:') === -1) {
            encodedChapter = `${encodedChapter}${encodedChapter ? ' ' : ''}[[branch:${branchVal}]]`;
        }
        const resolvedUploadLang = (typeof global.normalizeLangCode === 'function')
            ? global.normalizeLangCode(finalMeta.lang || finalMeta.dialect || localStorage.getItem('userLanguage'), 'ku_ba')
            : (finalMeta.lang || 'ku_ba');
        const resolvedUploadDialect = (typeof global.langToDialect === 'function')
            ? global.langToDialect(resolvedUploadLang)
            : (finalMeta.dialect || 'بادینی');
        const payloadObj = {
            type: resolvedType,
            grade: uploadGradeStr,
            branch: branchVal,
            departmentId: deptIdVal,
            stage: stageVal,
            subject: finalMeta.subject || 'کیمیا',
            dialect: finalMeta.dialect || resolvedUploadDialect,
            title: finalMeta.title || 'وانە',
            contentData: contentData,
            content: finalMeta.content || '',
            chapter: encodedChapter,
            lang: resolvedUploadLang,
            fileType: finalMeta.fileType || '',
            fileName: finalMeta.fileName || '',
            fileSize: finalMeta.fileSize || '',
            author_name: finalMeta.author_name || '',
            user_id: finalMeta.user_id || '',
            role: finalMeta.role || ''
        };

        const postItem = async (p) => {
            const r = await fetch(`${CLOUDFLARE_WORKER_URL}/api/add-item`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': 'Bearer ' + authToken
                },
                body: JSON.stringify(p)
            });
            const t = await r.text();
            return { r, t };
        };
        let { r: itemRes, t: itemText } = await postItem(payloadObj);
        // ئەگەر Worker جۆرێ نوی نەناسیت، فایل نابیت ژ دەست بچیت: وەک video دپارێزین
        if (!itemRes.ok && payloadObj.type !== 'video' && itemRes.status !== 401 && itemRes.status !== 403) {
            const fb = await postItem(Object.assign({}, payloadObj, { type: 'video' }));
            if (fb.r.ok) { itemRes = fb.r; itemText = fb.t; }
        }
        let itemData = {};
        try {
            itemData = itemText && itemText.trim() ? JSON.parse(itemText) : {};
        } catch (e) {
            itemData = { error: itemText || itemRes.statusText };
        }

        if (!itemRes.ok) {
            if (itemRes.status === 401 || itemRes.status === 403) {
                handleUnauthorized401();
            }
            const serverMsg = itemData.error || itemData.message || itemText || itemRes.statusText || 'هەڵە لە زیادکردنا وانێ';
            throw new Error(`${serverMsg} (HTTP ${itemRes.status})`);
        }

        if (onProgress) {
            const sz = (file && file.size) || 1;
            onProgress(100, sz, sz);
        }

        let refreshed = cachedLessons;
        try {
            refreshed = await fetchLessons();
        } catch (refreshErr) {
            console.warn('Cloudflare refresh after upload note:', refreshErr);
        }

        return {
            ok: true,
            status: itemRes.status,
            data: itemData,
            lessons: refreshed
        };
    }

    async function updateLesson(payload) {
        const opts = payload || {};
        const user = getCurrentUser();
        const id = opts.id;
        const user_id = opts.user_id || (user && user.id) || (isAdminUser() ? '0' : '');

        if (!id && id !== 0) {
            throw new Error('ناسنامەیا بابەتی دیار نینە.');
        }

        const idm = String(id).match(/^(video|malzama|exam_question|ai_explanation|ai_html|quiz|flashcard)-(.+)$/);
        const resolvedType = opts.type || (idm ? idm[1] : 'video');
        const resolvedId = idm ? idm[2] : id;

        let nextContentData = opts.contentData !== undefined ? opts.contentData : opts.content;
        if (opts.file) {
            const authToken = localStorage.getItem('parwarda_token') || localStorage.getItem('token') || '';
            if (authToken) {
                const fd = new FormData();
                fd.append('file', opts.file);
                fd.append('folder', resolvedType === 'ai_explanation' ? 'html_lessons' : 'educational_files');
                const upRes = await fetch(`${CLOUDFLARE_WORKER_URL}/api/upload`, {
                    method: 'POST',
                    headers: { 'Authorization': 'Bearer ' + authToken },
                    body: fd
                });
                const upTxt = await upRes.text();
                let upJson = {};
                try { upJson = upTxt ? JSON.parse(upTxt) : {}; } catch (e) {}
                if (!upRes.ok) {
                    throw new Error((upJson && upJson.error) || 'ئەپلۆدا فایلێ سەرنەگرت.');
                }
                const fk = upJson.fileKey || upJson.url || '';
                if (fk) {
                    nextContentData = fk;
                }
            }
        }

        const updGradeStr = opts.grade !== undefined ? String(opts.grade) : undefined;
        const updBranch = (updGradeStr && ['10', '11', '12'].includes(updGradeStr) && opts.branch !== undefined)
            ? String(opts.branch || '').trim().toLowerCase()
            : '';
        let updChapter = opts.chapter !== undefined ? String(opts.chapter).trim() : undefined;
        if (updBranch && updChapter !== undefined && updChapter.indexOf('[[branch:') === -1) {
            updChapter = `${updChapter}${updChapter ? ' ' : ''}[[branch:${updBranch}]]`;
        }
        const body = {
            id: resolvedId,
            type: resolvedType,
            user_id: user_id,
            title: opts.title !== undefined ? String(opts.title).trim() : undefined,
            contentData: nextContentData !== undefined ? String(nextContentData) : undefined,
            content: opts.content !== undefined ? String(opts.content).trim() : undefined,
            grade: updGradeStr,
            branch: opts.branch !== undefined ? updBranch : undefined,
            chapter: updChapter,
            subject: opts.subject !== undefined ? String(opts.subject) : undefined,
            dialect: opts.dialect !== undefined ? String(opts.dialect) : undefined,
            lang: opts.lang !== undefined ? String(opts.lang) : undefined
        };

        const res = await fetch(`${CLOUDFLARE_WORKER_URL}/api/items`, {
            method: 'PUT',
            headers: Object.assign({ 'Accept': 'application/json' }, getAuthHeaders(true)),
            body: JSON.stringify(body)
        });

        const text = await res.text();
        let data = null;
        try {
            data = text ? JSON.parse(text) : null;
        } catch (e) {
            data = { message: text };
        }

        if (!res.ok) {
            const msg = (data && (data.error || data.message)) || `HTTP ${res.status}`;
            throw new Error(`نەشیا تەعدیل بکەت (${msg})`);
        }

        await fetchLessons();
        return data;
    }

    async function deleteLesson(payload) {
        const opts = payload || {};
        const user = getCurrentUser();
        const id = opts.id;
        const user_id = opts.user_id || (user && user.id);

        if (!id || !user_id) {
            throw new Error('ناسنامەیا بابەتی یان بەکارهێنەری دیار نینە.');
        }

        const res = await fetch(`${CLOUDFLARE_WORKER_URL}/api/items`, {
            method: 'DELETE',
            headers: Object.assign({ 'Accept': 'application/json' }, getAuthHeaders(true)),
            body: JSON.stringify((function () {
                const idm = String(id).match(/^(malzama|exam_question|ai_explanation)-(.+)$/);
                return { id: idm ? idm[2] : id, type: idm ? idm[1] : 'video', user_id: user_id };
            })())
        });

        const text = await res.text();
        let data = null;
        try {
            data = text ? JSON.parse(text) : null;
        } catch (e) {
            data = { message: text };
        }

        if (!res.ok) {
            const msg = (data && (data.error || data.message)) || `HTTP ${res.status}`;
            throw new Error(`نەشیا ژێببەت (${msg})`);
        }

        await fetchLessons();
        return data;
    }

    // =========================================================================
    // 3. FORMAT HELPERS & IN-APP MODALS (PREVIEW, EDIT, DELETE, AUTH)
    // =========================================================================
    function getFormatVisuals(fileType, role) {
        switch (fileType) {
            case 'pdf':
                return { icon: 'fa-file-pdf', color: '#dc2626', bg: 'rgba(220,38,38,0.12)', label: 'PDF' };
            case 'image':
                return { icon: 'fa-file-image', color: '#7c3aed', bg: 'rgba(124,58,237,0.12)', label: 'وێنە' };
            case 'pptx':
                return { icon: 'fa-file-powerpoint', color: '#d83b01', bg: 'rgba(216,59,1,0.12)', label: 'PPTX' };
            case 'html':
                return { icon: 'fa-file-code', color: '#0284c7', bg: 'rgba(2,132,199,0.12)', label: 'HTML' };
            case 'post':
                return role === 'student'
                    ? { icon: 'fa-comment-dots', color: '#059669', bg: 'rgba(5,150,105,0.12)', label: 'پۆست / پرسیار' }
                    : { icon: 'fa-align-right', color: '#2563eb', bg: 'rgba(37,99,235,0.12)', label: 'تێبینی / وانە' };
            default:
                return { icon: 'fa-file-alt', color: '#2563eb', bg: 'rgba(37,99,235,0.12)', label: 'فایل' };
        }
    }

    let activePreviewBlobUrl = null;
    function revokeActivePreviewBlob() {
        if (activePreviewBlobUrl) {
            try { URL.revokeObjectURL(activePreviewBlobUrl); } catch (e) {}
            activePreviewBlobUrl = null;
        }
    }

    async function matchOfflineCachedFile(url) {
        if (!url || url === '#' || typeof caches === 'undefined') return null;
        try {
            const stageCache = await caches.open('tp-offline-stage-files-v1');
            let resp = await stageCache.match(url, { ignoreVary: true });
            if (!resp) {
                resp = await caches.match(url, { ignoreVary: true });
            }
            if (!resp || !resp.ok || resp.type === 'opaque') return null;
            return resp;
        } catch (e) {
            return null;
        }
    }

    function buildOfflineUnavailableHtml(title, fileTypeLabel) {
        return `
            <div style="text-align:center; padding:34px 22px; color:#f9fafb; max-width:500px; margin:auto; font-family:inherit;">
                <i class="fas fa-wifi" style="font-size:3rem; color:#f59e0b; margin-bottom:14px;"></i>
                <h3 style="margin:0 0 10px;">${escapeHtml(title || 'پەڕاو')}</h3>
                <p style="margin:0; color:#d1d5db; font-size:0.92rem; line-height:1.7;">
                    ئەڤ ${escapeHtml(fileTypeLabel || 'فایلە')} د دۆخێ ئوفلاین دا نەهاتیە پاشەکەفتکرن یان لینکێ دەرەکی یە. دەمێ ئینتەرنێت هەبیت قوناغێ دووبارە داگرە یان ڤەکە.
                </p>
            </div>
        `;
    }

    function ensurePreviewModal() {
        let modal = document.getElementById('cf-universal-preview-modal');
        if (modal) return modal;

        modal = document.createElement('div');
        modal.id = 'cf-universal-preview-modal';
        modal.style.cssText = 'display:none; position:fixed; inset:0; z-index:999998; background:rgba(15,23,42,0.82); backdrop-filter:blur(4px); align-items:center; justify-content:center; padding:14px; box-sizing:border-box;';
        modal.innerHTML = `
            <div style="width:100%; max-width:960px; max-height:92vh; background:var(--surface-color, #ffffff); color:var(--primary-text, #111827); border-radius:18px; border:1px solid var(--border-color, #e5e7eb); box-shadow:0 24px 70px rgba(0,0,0,0.45); display:flex; flex-direction:column; overflow:hidden;">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:12px; padding:14px 18px; border-bottom:1px solid var(--border-color, #e5e7eb); flex-wrap:wrap;">
                    <div style="display:flex; align-items:center; gap:10px; text-align:right;">
                        <span id="cf-modal-badge" style="padding:4px 10px; border-radius:8px; font-size:0.78rem; font-weight:700;">PDF</span>
                        <div>
                            <h4 id="cf-modal-title" style="margin:0; font-size:1.05rem;">ناڤونیشانێ وانێ</h4>
                            <div id="cf-modal-meta" style="font-size:0.8rem; color:var(--secondary-text, #6b7280); margin-top:2px;"></div>
                        </div>
                    </div>
                    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                        <a id="cf-modal-open-tab" href="#" target="_blank" rel="noopener noreferrer" style="padding:7px 13px; border-radius:9px; font-size:0.82rem; font-weight:600; text-decoration:none; border:1px solid var(--border-color, #d1d5db); color:var(--primary-text, #111827); display:inline-flex; align-items:center; gap:6px;">
                            <i class="fas fa-external-link-alt"></i> ڤەکرن ل پەڕێ نوو
                        </a>
                        <a id="cf-modal-download" href="#" download target="_blank" rel="noopener noreferrer" style="padding:7px 14px; border-radius:9px; font-size:0.82rem; font-weight:700; text-decoration:none; background:#2563eb; color:#ffffff; display:inline-flex; align-items:center; gap:6px;">
                            <i class="fas fa-download"></i> داگرتن
                        </a>
                        <button type="button" id="cf-modal-close" style="background:rgba(220,38,38,0.1); color:#dc2626; border:none; width:34px; height:34px; border-radius:50%; font-size:1.2rem; cursor:pointer; display:inline-flex; align-items:center; justify-content:center;" title="داخستن">
                            &times;
                        </button>
                    </div>
                </div>
                <div id="cf-modal-viewport" style="flex:1; min-height:360px; max-height:76vh; overflow:auto; background:#111827; display:flex; align-items:center; justify-content:center; padding:14px;"></div>
            </div>
        `;

        document.body.appendChild(modal);

        const closeBtn = modal.querySelector('#cf-modal-close');
        const viewport = modal.querySelector('#cf-modal-viewport');
        function closeModal() {
            modal.style.display = 'none';
            if (viewport) viewport.innerHTML = '';
            revokeActivePreviewBlob();
        }
        if (closeBtn) closeBtn.addEventListener('click', closeModal);
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeModal();
        });

        if (global.FileViewerTools && typeof global.FileViewerTools.scanAndAttachAll === 'function') {
            global.FileViewerTools.scanAndAttachAll();
        }

        return modal;
    }

    let serverProxyStatusPromise = null;
    let serverProxyReady = false;

    async function checkServerGeminiProxy() {
        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
            serverProxyReady = false;
            return false;
        }
        if (serverProxyStatusPromise) return serverProxyStatusPromise;
        serverProxyStatusPromise = (async () => {
            try {
                const res = await fetchWithTimeout('/api/gemini/status', {
                    method: 'GET',
                    headers: { 'Accept': 'application/json' },
                    cache: 'no-store'
                }, 3500);
                const ct = res.headers.get('content-type') || '';
                if (!res.ok || !ct.includes('application/json')) {
                    serverProxyReady = false;
                    serverProxyStatusPromise = null;
                    return false;
                }
                const data = await res.json();
                serverProxyReady = Boolean(data && data.ready === true && data.serverProxy !== false);
                return serverProxyReady;
            } catch (e) {
                serverProxyReady = false;
                serverProxyStatusPromise = null;
                return false;
            }
        })();
        return serverProxyStatusPromise;
    }

    function getStoredUserGeminiKey() {
      if (typeof global.getUserApiKey === 'function') return global.getUserApiKey();
      const k = localStorage.getItem('user_gemini_api_key') || localStorage.getItem('custom_gemini_api_key') || localStorage.getItem('gk') || '';
      return k && k !== 'server-proxy' ? k : '';
    }

    function getActiveUserOrProxyToken() {
      return getStoredUserGeminiKey() || 'server-proxy';
    }

    function emitProxyTokenPostMessage(targetWin) {
      if (!targetWin || typeof targetWin.postMessage !== 'function') return;
      var activeToken = getActiveUserOrProxyToken();
      var payload = { type: 'SET_API_KEY', apiKey: activeToken };
      try {
        targetWin.postMessage(payload, window.location.origin);
      } catch (e) {
        try {
          targetWin.postMessage(payload, '*');
        } catch (err) {}
      }
    }

    function attachProxyLoadBridge(iframeEl) {
      if (!iframeEl || iframeEl.dataset.parwardaProxyLoadBound === '1') return;
      iframeEl.dataset.parwardaProxyLoadBound = '1';
      iframeEl.addEventListener('load', async function () {
        const hasUserKey = Boolean(getStoredUserGeminiKey());
        const proxyOk = hasUserKey || serverProxyReady || await checkServerGeminiProxy();
        if (!proxyOk) return;
        emitProxyTokenPostMessage(iframeEl.contentWindow);
      });
    }

    function buildHtmlProxyBridgeScript(originUrl) {
        const safeOrigin = JSON.stringify(String(originUrl || window.location.origin));
        const wsOrigin = JSON.stringify(String(originUrl || window.location.origin).replace(/^http:/i, 'ws:').replace(/^https:/i, 'wss:'));
        const userKeyVal = getStoredUserGeminiKey();
        const userModelVal = (typeof global.getUserGeminiModel === 'function' ? global.getUserGeminiModel() : '') || localStorage.getItem('custom_gemini_model') || 'gemini-2.5-flash';
        const safeToken = JSON.stringify(userKeyVal || 'server-proxy');
        const safeModel = JSON.stringify(userModelVal);
        const useDirectUserKey = Boolean(userKeyVal && !serverProxyReady);
        return `<script data-parwarda-gemini-bridge="1">
(function(){
  try {
    var ORIGIN = ${safeOrigin};
    var WS_ORIGIN = ${wsOrigin};
    var PROXY_TOKEN = ${safeToken};
    var USER_MODEL = ${safeModel};
    var USE_DIRECT = ${useDirectUserKey ? 'true' : 'false'};
    function dispatchProxyToken() {
      try {
        var targetOrigin = (window.location.origin && window.location.origin !== 'null') ? window.location.origin : '*';
        window.postMessage({ type: 'SET_API_KEY', apiKey: PROXY_TOKEN }, targetOrigin);
      } catch (e) {
        try {
          window.postMessage({ type: 'SET_API_KEY', apiKey: PROXY_TOKEN }, '*');
        } catch (err) {}
      }
    }
    var origGetItem = Storage.prototype.getItem;
    Storage.prototype.getItem = function(key) {
      var val = origGetItem.call(this, key);
      if (!val && (key === 'gk' || key === 'gk2' || key === 'user_gemini_api_key' || key === 'custom_gemini_api_key' || key === 'gemini_api_key' || key === 'GEMINI_API_KEY' || key === 'API_KEY')) return PROXY_TOKEN;
      return val;
    };
    var origFetch = window.fetch;
    if (typeof origFetch === 'function' && !USE_DIRECT) {
      window.fetch = function(input, init) {
        var urlStr = typeof input === 'string' ? input : (input && input.url ? input.url : '');
        if (/^https:\\/\\/generativelanguage\\.googleapis\\.com\\/v1beta\\/models\\//i.test(urlStr)) {
          var rest = urlStr.replace(/^https:\\/\\/generativelanguage\\.googleapis\\.com\\/v1beta\\//i, '');
          var nextUrl = ORIGIN + '/api/gemini/v1beta/' + rest;
          var nextInit = Object.assign({}, init || {});
          var cleaned = {};
          if (nextInit.headers) {
            if (typeof Headers !== 'undefined' && nextInit.headers instanceof Headers) {
              nextInit.headers.forEach(function(v, k){ if (k.toLowerCase() !== 'x-goog-api-key') cleaned[k] = v; });
            } else {
              Object.keys(nextInit.headers).forEach(function(k){ if (k.toLowerCase() !== 'x-goog-api-key') cleaned[k] = nextInit.headers[k]; });
            }
          }
          if (PROXY_TOKEN && PROXY_TOKEN !== 'server-proxy') cleaned['x-custom-key'] = PROXY_TOKEN;
          if (USER_MODEL) cleaned['x-gemini-model'] = USER_MODEL;
          nextInit.headers = cleaned;
          return origFetch.call(window, nextUrl, nextInit);
        }
        return origFetch.apply(window, arguments);
      };
    }
    var OrigWS = window.WebSocket;
    if (typeof OrigWS === 'function' && !USE_DIRECT) {
      var WrappedWS = function(url, protocols) {
        var urlStr = String(url || '');
        if (/^wss:\\/\\/generativelanguage\\.googleapis\\.com\\/ws\\//i.test(urlStr)) {
          var proxiedWsUrl = WS_ORIGIN + '/api/gemini/live' + (PROXY_TOKEN && PROXY_TOKEN !== 'server-proxy' ? ('?customKey=' + encodeURIComponent(PROXY_TOKEN)) : '');
          return protocols ? new OrigWS(proxiedWsUrl, protocols) : new OrigWS(proxiedWsUrl);
        }
        return protocols ? new OrigWS(url, protocols) : new OrigWS(url);
      };
      WrappedWS.prototype = OrigWS.prototype;
      WrappedWS.CONNECTING = OrigWS.CONNECTING;
      WrappedWS.OPEN = OrigWS.OPEN;
      WrappedWS.CLOSING = OrigWS.CLOSING;
      WrappedWS.CLOSED = OrigWS.CLOSED;
      window.WebSocket = WrappedWS;
    }
    document.addEventListener('DOMContentLoaded', function() {
      ['ak', 'cbk'].forEach(function(id) {
        var el = document.getElementById(id);
        if (el && !el.value) el.value = PROXY_TOKEN;
      });
      dispatchProxyToken();
    });
    window.addEventListener('load', dispatchProxyToken);
  } catch (e) {}
})();
</script>`;
    }

    function prepareHtmlForPreview(rawHtml, sourceUrl) {
        if (!rawHtml || typeof rawHtml !== 'string') return rawHtml;
        const hasUserKey = Boolean(getStoredUserGeminiKey());
        if (!serverProxyReady && !hasUserKey) return rawHtml;
        if (rawHtml.indexOf('data-parwarda-gemini-bridge') !== -1) return rawHtml;

        const baseTag = (sourceUrl && /^https?:\/\//i.test(sourceUrl) && !/<base\b/i.test(rawHtml))
            ? `<base href="${escapeHtml(sourceUrl)}">`
            : '';
        const injection = baseTag + buildHtmlProxyBridgeScript(window.location.origin);

        if (/<head[^>]*>/i.test(rawHtml)) {
            return rawHtml.replace(/<head[^>]*>/i, (m) => `${m}\n${injection}`);
        }
        if (/<html[^>]*>/i.test(rawHtml)) {
            return rawHtml.replace(/<html[^>]*>/i, (m) => `${m}\n<head>${injection}</head>`);
        }
        return `${injection}\n${rawHtml}`;
    }

    function openLessonPreview(lesson) {
        if (!lesson) return;
        const modal = ensurePreviewModal();
        const badgeEl = modal.querySelector('#cf-modal-badge');
        const titleEl = modal.querySelector('#cf-modal-title');
        const metaEl = modal.querySelector('#cf-modal-meta');
        const openTabEl = modal.querySelector('#cf-modal-open-tab');
        const downloadEl = modal.querySelector('#cf-modal-download');
        const viewportEl = modal.querySelector('#cf-modal-viewport');

        const vis = getFormatVisuals(lesson.fileType, lesson.role);
        if (badgeEl) {
            badgeEl.textContent = vis.label;
            badgeEl.style.background = vis.bg;
            badgeEl.style.color = vis.color;
        }
        if (titleEl) titleEl.textContent = lesson.title;
        if (metaEl) {
            const roleLabel = lesson.role === 'student' ? 'قوتابی' : 'مامۆستا';
            const parts = [
                getGradeDisplayName(lesson.grade),
                lesson.subject || null,
                `${lesson.author_name} (${roleLabel})`,
                lesson.fileSize || null
            ].filter(Boolean);
            metaEl.textContent = parts.join(' • ');
        }

        const hasFileUrl = Boolean(lesson.fileUrl && lesson.fileUrl !== '#');
        const safeUrl = lesson.fileUrl || '#';
        const canDownload = canManageOrDownload();

        if (openTabEl) {
            openTabEl.href = canDownload ? safeUrl : '#';
            openTabEl.style.display = (hasFileUrl && canDownload) ? 'inline-flex' : 'none';
        }
        if (downloadEl) {
            downloadEl.href = canDownload ? safeUrl : '#';
            downloadEl.download = lesson.fileName || lesson.title || 'lesson';
            downloadEl.style.display = (hasFileUrl && canDownload) ? 'inline-flex' : 'none';
        }

        if (viewportEl) {
            if (!canDownload) {
                viewportEl.oncontextmenu = function () { return false; };
                viewportEl.style.userSelect = 'none';
                viewportEl.style.webkitUserSelect = 'none';
            } else {
                viewportEl.oncontextmenu = null;
                viewportEl.style.userSelect = '';
                viewportEl.style.webkitUserSelect = '';
            }

            if (!hasFileUrl) {
                viewportEl.style.background = 'var(--surface-color, #ffffff)';
                viewportEl.innerHTML = `
                    <div style="width:100%; max-width:680px; padding:24px; text-align:right; color:var(--primary-text, #111827); line-height:1.8;">
                        <div style="display:inline-flex; align-items:center; gap:8px; padding:6px 12px; border-radius:10px; background:${vis.bg}; color:${vis.color}; font-weight:700; font-size:0.85rem; margin-bottom:14px;">
                            <i class="fas ${vis.icon}"></i> ${escapeHtml(lesson.author_name)} • ${lesson.role === 'student' ? 'قوتابی' : 'مامۆستا'}
                        </div>
                        <h3 style="margin:0 0 12px; font-size:1.25rem;">${escapeHtml(lesson.title)}</h3>
                        <p style="margin:0; white-space:pre-wrap; font-size:0.98rem; color:var(--primary-text, #111827); background:rgba(0,0,0,0.03); padding:16px; border-radius:12px; border:1px solid var(--border-color, #e5e7eb);">${escapeHtml(lesson.content || 'چ تێبینییێن زێدە نینن.')}</p>
                    </div>
                `;
            } else {
                viewportEl.style.background = '#111827';
                viewportEl.style.padding = (lesson.fileType === 'html' || lesson.fileType === 'pdf' || lesson.fileType === 'pptx') ? '0' : '14px';
                revokeActivePreviewBlob();
                const isOfflineNow = typeof navigator !== 'undefined' && navigator.onLine === false;

                if (lesson.fileType === 'image') {
                    viewportEl.innerHTML = `<img id="cf-preview-img" src="${escapeHtml(safeUrl)}" alt="${escapeHtml(lesson.title)}" ${!canDownload ? 'draggable="false" oncontextmenu="return false;"' : ''} style="max-width:100%; max-height:74vh; object-fit:contain; border-radius:10px; box-shadow:0 8px 30px rgba(0,0,0,0.45); ${!canDownload ? 'pointer-events:none; user-select:none;' : ''}">`;
                    const imgEl = viewportEl.querySelector('#cf-preview-img');
                    if (imgEl) {
                        imgEl.addEventListener('error', () => {
                            if (modal.style.display !== 'none' && typeof navigator !== 'undefined' && navigator.onLine === false) {
                                viewportEl.innerHTML = buildOfflineUnavailableHtml(lesson.title, 'وێنە');
                            }
                        });
                        matchOfflineCachedFile(safeUrl).then(async (cachedResp) => {
                            if (!cachedResp || modal.style.display === 'none') return;
                            try {
                                const blob = await cachedResp.blob();
                                if (!blob || modal.style.display === 'none') return;
                                revokeActivePreviewBlob();
                                activePreviewBlobUrl = URL.createObjectURL(blob);
                                imgEl.src = activePreviewBlobUrl;
                            } catch (e) {}
                        });
                    }
                } else if (lesson.fileType === 'html') {
                    const inlineHtml = lesson.htmlContent || (lesson.raw && (lesson.raw.htmlContent || lesson.raw.html_content || lesson.raw.htmlCode || lesson.raw.html)) || '';
                    viewportEl.innerHTML = `<iframe id="cf-html-preview-iframe" ${inlineHtml ? '' : `src="${escapeHtml(safeUrl)}"`} ${!canDownload ? 'sandbox="allow-scripts allow-same-origin allow-forms"' : ''} style="width:100%; height:74vh; min-height:420px; border:none; background:#ffffff; display:block;" allowfullscreen allow="fullscreen; autoplay; microphone *; camera *; display-capture *; clipboard-read *; clipboard-write *; encrypted-media *"></iframe>`;
                    const initialFrame = viewportEl.querySelector('#cf-html-preview-iframe');
                    if (initialFrame) attachProxyLoadBridge(initialFrame);
                    if (inlineHtml && initialFrame) {
                        initialFrame.srcdoc = prepareHtmlForPreview(String(inlineHtml), safeUrl);
                    } else {
                        (async function () {
                            let rawHtml = '';
                            const cachedResp = await matchOfflineCachedFile(safeUrl);
                            if (cachedResp) {
                                try { rawHtml = await cachedResp.text(); } catch (e) {}
                            }
                            if (!rawHtml && /^https?:\/\//i.test(safeUrl)) {
                                const hasUserKey = Boolean(getStoredUserGeminiKey());
                                const proxyOk = !isOfflineNow ? (hasUserKey || await checkServerGeminiProxy()) : true;
                                if (proxyOk || isOfflineNow) {
                                    try {
                                        const htmlResp = await fetchWithTimeout(safeUrl, { mode: 'cors' }, 6000);
                                        if (htmlResp && htmlResp.ok) {
                                            rawHtml = await htmlResp.text();
                                        }
                                    } catch (e) {}
                                }
                            }
                            if (modal.style.display === 'none') return;
                            const frame = viewportEl.querySelector('#cf-html-preview-iframe');
                            if (rawHtml && frame) {
                                attachProxyLoadBridge(frame);
                                frame.removeAttribute('src');
                                frame.srcdoc = prepareHtmlForPreview(rawHtml, safeUrl);
                            } else if (!rawHtml && isOfflineNow) {
                                viewportEl.innerHTML = buildOfflineUnavailableHtml(lesson.title, 'وانەیا HTML');
                            }
                        })();
                    }
                } else if (lesson.fileType === 'pdf') {
                    if (window.FileViewerTools && typeof window.FileViewerTools.renderPdfViewer === 'function') {
                        window.FileViewerTools.renderPdfViewer(viewportEl, {
                            url: safeUrl,
                            fileData: lesson.fileData || '',
                            title: lesson.title || 'PDF',
                            canDownload: canDownload,
                            offline: isOfflineNow,
                            matchOfflineCache: matchOfflineCachedFile,
                            onMissingOffline: () => {
                                if (modal.style.display !== 'none') {
                                    viewportEl.innerHTML = buildOfflineUnavailableHtml(lesson.title, 'مەلزەما PDF');
                                }
                            }
                        });
                    } else {
                        const gviewUrl = `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(safeUrl)}`;
                        const pdfEmbedParams = canDownload ? '#toolbar=1' : '#toolbar=0&navpanes=0&scrollbar=1';
                        viewportEl.innerHTML = `
                            <div style="width:100%; height:74vh; min-height:420px; display:flex; flex-direction:column; background:#1f2937;">
                                <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:8px 12px; background:#0f172a; color:#e5e7eb; font-size:0.8rem; flex-wrap:wrap;">
                                    <span><i class="fas fa-file-pdf" style="color:#f87171;"></i> پێشبینینا PDF ${!canDownload ? '• تەنێ بۆ تەماشەکرنێ' : ''}</span>
                                    <div style="display:flex; gap:6px;">
                                        <button type="button" id="cf-pdf-fallback-btn" style="padding:4px 10px; border-radius:7px; border:1px solid #475569; background:#1e293b; color:#fff; cursor:pointer; font-family:inherit; font-size:0.78rem;">
                                            <i class="fas fa-sync-alt"></i> شێوازێ پێشبینینێ بگۆهۆڕە
                                        </button>
                                        ${canDownload ? `
                                        <a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer" style="padding:4px 10px; border-radius:7px; background:#2563eb; color:#fff; text-decoration:none; font-weight:700; font-size:0.78rem;">
                                            <i class="fas fa-external-link-alt"></i> ڤەکرنا ڕاستەوخۆ
                                        </a>
                                        ` : ''}
                                    </div>
                                </div>
                                <iframe id="cf-pdf-iframe" src="${isOfflineNow ? '' : `${escapeHtml(safeUrl)}${pdfEmbedParams}`}" style="flex:1; width:100%; border:none; background:#ffffff;"></iframe>
                            </div>
                        `;
                        const toggleBtn = viewportEl.querySelector('#cf-pdf-fallback-btn');
                        const pdfFrame = viewportEl.querySelector('#cf-pdf-iframe');
                        if (toggleBtn && pdfFrame) {
                            let usingGview = false;
                            toggleBtn.addEventListener('click', () => {
                                if (typeof navigator !== 'undefined' && navigator.onLine === false && activePreviewBlobUrl) {
                                    pdfFrame.src = `${activePreviewBlobUrl}${pdfEmbedParams}`;
                                    return;
                                }
                                usingGview = !usingGview;
                                pdfFrame.src = usingGview ? gviewUrl : `${activePreviewBlobUrl || safeUrl}${pdfEmbedParams}`;
                            });
                        }
                        matchOfflineCachedFile(safeUrl).then(async (cachedResp) => {
                            if (modal.style.display === 'none' || !pdfFrame) return;
                            if (cachedResp) {
                                try {
                                    const blob = await cachedResp.blob();
                                    if (!blob || modal.style.display === 'none') return;
                                    revokeActivePreviewBlob();
                                    activePreviewBlobUrl = URL.createObjectURL(blob);
                                    pdfFrame.src = `${activePreviewBlobUrl}${pdfEmbedParams}`;
                                    return;
                                } catch (e) {}
                            }
                            if (isOfflineNow) {
                                viewportEl.innerHTML = buildOfflineUnavailableHtml(lesson.title, 'مەلزەما PDF');
                            }
                        });
                    }
                } else if (lesson.fileType === 'pptx') {
                    if (isOfflineNow) {
                        viewportEl.innerHTML = `
                            <div style="text-align:center; padding:32px 22px; color:#f9fafb; max-width:520px; margin:auto;">
                                <i class="fas fa-file-powerpoint" style="font-size:3.4rem; color:#d83b01; margin-bottom:14px;"></i>
                                <h3 style="margin:0 0 10px;">${escapeHtml(lesson.fileName || lesson.title)}</h3>
                                <p style="margin:0; color:#d1d5db; font-size:0.92rem; line-height:1.7;">
                                    فایلێن پاوەرپۆینت (PPTX) بۆ پێشبینیا ڕاستەوخۆ پێدڤی ب ئینتەرنێتێ هەیە. دەمێ ئینتەرنێت هەبیت دشێی دابگری یان ب Office Viewer ڤەکەی.
                                </p>
                            </div>
                        `;
                    } else {
                        const officeEmbedUrl = `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(safeUrl)}`;
                        const officeUrl = `https://view.officeapps.live.com/op/view.aspx?src=${encodeURIComponent(safeUrl)}`;
                        if (!canDownload) {
                            viewportEl.innerHTML = `
                                <div style="width:100%; height:74vh; min-height:420px; display:flex; flex-direction:column; background:#1f2937;">
                                    <div style="display:flex; align-items:center; justify-content:space-between; padding:8px 12px; background:#0f172a; color:#e5e7eb; font-size:0.8rem;">
                                        <span><i class="fas fa-file-powerpoint" style="color:#fb923c;"></i> تەماشاکرنا سلایدان (View Only)</span>
                                    </div>
                                    <iframe src="${escapeHtml(officeEmbedUrl)}" style="flex:1; width:100%; border:none; background:#ffffff;" allowfullscreen></iframe>
                                </div>
                            `;
                        } else {
                            viewportEl.innerHTML = `
                                <div style="text-align:center; padding:30px; color:#f9fafb; max-width:520px; margin:auto;">
                                    <i class="fas fa-file-powerpoint" style="font-size:3.5rem; color:#d83b01; margin-bottom:14px;"></i>
                                    <h3 style="margin:0 0 10px;">فایلێ پاوەرپۆینت (${escapeHtml(lesson.fileName)})</h3>
                                    <p style="margin:0 0 18px; color:#d1d5db; font-size:0.9rem;">دشێی فایلێ دابگری یان ب ڕێکا Microsoft Office Viewer ڤەکەی.</p>
                                    <div style="display:flex; justify-content:center; gap:10px; flex-wrap:wrap;">
                                        <a href="${escapeHtml(safeUrl)}" download target="_blank" rel="noopener noreferrer" style="padding:10px 18px; border-radius:10px; background:#d83b01; color:#fff; text-decoration:none; font-weight:700;">
                                            <i class="fas fa-download"></i> داگرتنا PPTX
                                        </a>
                                        <a href="${escapeHtml(officeUrl)}" target="_blank" rel="noopener noreferrer" style="padding:10px 18px; border-radius:10px; border:1px solid #6b7280; color:#fff; text-decoration:none; font-weight:600;">
                                            <i class="fas fa-external-link-alt"></i> ڤەکرن ل Office Viewer
                                        </a>
                                    </div>
                                </div>
                            `;
                        }
                    }
                } else {
                    if (isOfflineNow) {
                        viewportEl.innerHTML = buildOfflineUnavailableHtml(lesson.title, 'فایل');
                    } else if (!canDownload) {
                        viewportEl.innerHTML = `<iframe src="${escapeHtml(safeUrl)}" style="width:100%; height:74vh; min-height:420px; border:none; background:#ffffff; display:block;" allowfullscreen></iframe>`;
                    } else {
                        viewportEl.innerHTML = `
                            <div style="text-align:center; padding:30px; color:#f9fafb; max-width:480px;">
                                <i class="fas fa-file-alt" style="font-size:3.5rem; color:#60a5fa; margin-bottom:14px;"></i>
                                <h3 style="margin:0 0 10px;">${escapeHtml(lesson.title)}</h3>
                                <p style="margin:0 0 18px; color:#d1d5db; font-size:0.9rem;">${escapeHtml(lesson.content || 'فایل ئامادەیە بۆ داگرتن یان ڤەکرن.')}</p>
                                <div style="display:flex; justify-content:center; gap:10px; flex-wrap:wrap;">
                                    <a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer" style="padding:10px 20px; border-radius:10px; background:#059669; color:#fff; text-decoration:none; font-weight:700; display:inline-flex; align-items:center; gap:8px;">
                                        <i class="fas fa-external-link-alt"></i> ڤەکرنا فایلێ
                                    </a>
                                    <a href="${escapeHtml(safeUrl)}" download target="_blank" rel="noopener noreferrer" style="padding:10px 20px; border-radius:10px; background:#2563eb; color:#fff; text-decoration:none; font-weight:700; display:inline-flex; align-items:center; gap:8px;">
                                        <i class="fas fa-download"></i> داگرتنا فایلێ
                                    </a>
                                </div>
                            </div>
                        `;
                    }
                }
            }
        }

        modal.style.display = 'flex';
    }

    function buildGradeOptionsHtml(selectedVal) {
        const grades = (global.GRADES_CONFIG && global.GRADES_CONFIG.length)
            ? global.GRADES_CONFIG
            : [
                { id: '12', name: 'پۆلا ١٢ (دوازدێ)' },
                { id: '11', name: 'پۆلا ١١ (یازدێ)' },
                { id: '10', name: 'پۆلا ١٠ (دەهێ)' },
                { id: 'univ', name: 'زانکۆ و پەیمانگەکان' }
            ];
        return `<option value="all" ${!selectedVal || selectedVal === 'all' ? 'selected' : ''}>گشتی (هەمی پۆل)</option>` +
            grades.map(g => `<option value="${escapeHtml(g.id)}" ${String(selectedVal) === String(g.id) ? 'selected' : ''}>${escapeHtml(g.name)}</option>`).join('');
    }

    function openUniversalEditModal(opts) {
        const config = opts || {};
        const item = config.item;
        if (!item) return;

        const inferredMatch = String(item.id || '').match(/^(video|malzama|exam_question|ai_explanation|ai_html|quiz|flashcard)-/);
        const rawType = String(config.type || item.type || (inferredMatch ? inferredMatch[1] : 'malzama')).toLowerCase();
        const normType = (rawType === 'ai_explanation' || rawType === 'ai_html' || rawType === 'exam_question') ? 'malzama' : rawType;
        const source = config.source || (inferredMatch ? 'cloudflare' : 'local');
        const onSaved = typeof config.onSaved === 'function' ? config.onSaved : null;
        const isAdmin = Boolean(config.isAdmin || isAdminUser() || (global.EducationalData && typeof global.EducationalData.isCurrentUserSuperAdmin === 'function' && global.EducationalData.isCurrentUserSuperAdmin()));

        let modal = document.getElementById('cf-universal-edit-modal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'cf-universal-edit-modal';
            modal.style.cssText = 'display:none; position:fixed; inset:0; z-index:999999; background:rgba(15,23,42,0.8); backdrop-filter:blur(5px); align-items:center; justify-content:center; padding:14px; box-sizing:border-box; overflow-y:auto;';
            modal.innerHTML = `
                <div style="width:100%; max-width:620px; background:var(--surface-color, #ffffff); color:var(--primary-text, #111827); border-radius:20px; border:1px solid var(--border-color, #e5e7eb); box-shadow:0 24px 65px rgba(0,0,0,0.45); padding:22px; text-align:right; direction:rtl; margin:auto; max-height:92vh; overflow-y:auto;">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; border-bottom:1px solid var(--border-color, #e5e7eb); padding-bottom:10px;">
                        <h3 id="ue-modal-heading" style="margin:0; font-size:1.15rem; display:flex; align-items:center; gap:8px;">
                            <i class="fas fa-edit" style="color:var(--blue-accent, #2563eb);"></i>
                            <span>تەعدیلکرنا بابەتی</span>
                        </h3>
                        <button type="button" id="ue-close-btn" style="background:rgba(100,116,139,0.12); border:none; width:34px; height:34px; border-radius:50%; font-size:1.3rem; color:var(--primary-text, #111827); cursor:pointer;">&times;</button>
                    </div>
                    <form id="ue-edit-form" style="display:flex; flex-direction:column; gap:12px;">
                        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:10px;">
                            <div>
                                <label style="display:block; font-weight:700; margin-bottom:4px; font-size:0.82rem;">پۆل / قۆناغ</label>
                                <select id="ue-grade" style="width:100%; padding:9px 11px; border-radius:10px; border:1px solid var(--border-color, #d1d5db); background:var(--surface-color, #fff); color:var(--primary-text, #111827); font-family:inherit; box-sizing:border-box;"></select>
                            </div>
                            <div id="ue-branch-wrap" style="display:none;">
                                <label style="display:block; font-weight:700; margin-bottom:4px; font-size:0.82rem; color:#2563eb;">بەش (علمی / وێژەیی)</label>
                                <select id="ue-branch" style="width:100%; padding:9px 11px; border-radius:10px; border:1.5px solid rgba(37,99,235,0.45); background:var(--surface-color, #fff); color:var(--primary-text, #111827); font-family:inherit; box-sizing:border-box;">
                                    <option value="">-- هەلبژێرە --</option>
                                    <option value="scientific">بەشێ زانستی (علمی)</option>
                                    <option value="literary">بەشێ وێژەیی</option>
                                    <option value="both">هەردووک (علمی و وێژەیی)</option>
                                </select>
                            </div>
                            <div>
                                <label style="display:block; font-weight:700; margin-bottom:4px; font-size:0.82rem;">زمان / شێوەزار</label>
                                <select id="ue-lang" style="width:100%; padding:9px 11px; border-radius:10px; border:1px solid var(--border-color, #d1d5db); background:var(--surface-color, #fff); color:var(--primary-text, #111827); font-family:inherit; box-sizing:border-box;">
                                    <option value="all">🌐 هەمی زمان پێکڤە (هەموو زمانەکان)</option>
                                    <option value="ku_ba">کوردی (بادینی)</option>
                                    <option value="ku_so">کوردی (سۆرانی)</option>
                                    <option value="ar">العربية (عەرەبی)</option>
                                    <option value="en">English</option>
                                    <option value="syr">ܣܘܪܝܝܐ (سریانی)</option>
                                </select>
                            </div>
                        </div>

                        <div id="ue-univ-row" style="display:none; grid-template-columns:repeat(auto-fit, minmax(160px, 1fr)); gap:10px; padding:10px; border-radius:12px; background:rgba(124,58,237,0.06); border:1px solid rgba(124,58,237,0.22);">
                            <div>
                                <label style="display:block; font-weight:700; margin-bottom:4px; font-size:0.8rem;">بەشێ زانکۆیێ</label>
                                <select id="ue-dept" style="width:100%; padding:8px 10px; border-radius:9px; border:1px solid var(--border-color, #d1d5db); background:var(--surface-color, #fff); color:var(--primary-text, #111827); font-family:inherit; box-sizing:border-box;"></select>
                            </div>
                            <div>
                                <label style="display:block; font-weight:700; margin-bottom:4px; font-size:0.8rem;">مەرحەلە</label>
                                <select id="ue-stage" style="width:100%; padding:8px 10px; border-radius:9px; border:1px solid var(--border-color, #d1d5db); background:var(--surface-color, #fff); color:var(--primary-text, #111827); font-family:inherit; box-sizing:border-box;"></select>
                            </div>
                        </div>

                        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(160px, 1fr)); gap:10px;">
                            <div>
                                <label style="display:block; font-weight:700; margin-bottom:4px; font-size:0.82rem;">بابەت (Subject)</label>
                                <input type="text" id="ue-subject" style="width:100%; padding:9px 11px; border-radius:10px; border:1px solid var(--border-color, #d1d5db); background:var(--surface-color, #fff); color:var(--primary-text, #111827); font-family:inherit; box-sizing:border-box;">
                            </div>
                            <div>
                                <label style="display:block; font-weight:700; margin-bottom:4px; font-size:0.82rem;">بەند / تەوەر (Chapter)</label>
                                <input type="text" id="ue-chapter" placeholder="بۆ نموونە: بەندێ ١" style="width:100%; padding:9px 11px; border-radius:10px; border:1px solid var(--border-color, #d1d5db); background:var(--surface-color, #fff); color:var(--primary-text, #111827); font-family:inherit; box-sizing:border-box;">
                            </div>
                        </div>

                        <div id="ue-title-wrap">
                            <label style="display:block; font-weight:700; margin-bottom:4px; font-size:0.82rem;">ناڤونیشان</label>
                            <input type="text" id="ue-title" style="width:100%; padding:9px 11px; border-radius:10px; border:1px solid var(--border-color, #d1d5db); background:var(--surface-color, #fff); color:var(--primary-text, #111827); font-family:inherit; box-sizing:border-box;">
                        </div>

                        <!-- VIDEO FIELDS -->
                        <div id="ue-video-fields" style="display:none;">
                            <label style="display:block; font-weight:700; margin-bottom:4px; font-size:0.82rem;">لینکێ یوتیوبێ (YouTube URL)</label>
                            <input type="url" id="ue-youtube-url" dir="ltr" placeholder="https://www.youtube.com/watch?v=..." style="width:100%; padding:9px 11px; border-radius:10px; border:1px solid var(--border-color, #d1d5db); background:var(--surface-color, #fff); color:var(--primary-text, #111827); font-family:inherit; box-sizing:border-box; text-align:left;">
                            <label style="display:block; font-weight:700; margin:10px 0 4px; font-size:0.82rem;">دیسکریپشن / تێبینیا ڤیدیۆیێ</label>
                            <textarea id="ue-video-desc" rows="3" placeholder="کورتەیەک یان دیسکریپشن ل سەر ڤیدیۆیێ..." style="width:100%; padding:9px 11px; border-radius:10px; border:1px solid var(--border-color, #d1d5db); background:var(--surface-color, #fff); color:var(--primary-text, #111827); font-family:inherit; box-sizing:border-box;"></textarea>
                        </div>

                        <!-- QUIZ FIELDS -->
                        <div id="ue-quiz-fields" style="display:none; flex-direction:column; gap:10px;">
                            <div>
                                <label style="display:block; font-weight:700; margin-bottom:4px; font-size:0.82rem;">دەقێ پرسیارێ</label>
                                <textarea id="ue-quiz-question" rows="3" style="width:100%; padding:9px 11px; border-radius:10px; border:1px solid var(--border-color, #d1d5db); background:var(--surface-color, #fff); color:var(--primary-text, #111827); font-family:inherit; box-sizing:border-box;"></textarea>
                            </div>
                            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                                <input type="text" id="ue-quiz-opt-0" placeholder="هەلبژارتنا ١" style="padding:8px 10px; border-radius:9px; border:1px solid var(--border-color, #d1d5db); background:var(--surface-color, #fff); color:var(--primary-text, #111827); font-family:inherit; box-sizing:border-box;">
                                <input type="text" id="ue-quiz-opt-1" placeholder="هەلبژارتنا ٢" style="padding:8px 10px; border-radius:9px; border:1px solid var(--border-color, #d1d5db); background:var(--surface-color, #fff); color:var(--primary-text, #111827); font-family:inherit; box-sizing:border-box;">
                                <input type="text" id="ue-quiz-opt-2" placeholder="هەلبژارتنا ٣" style="padding:8px 10px; border-radius:9px; border:1px solid var(--border-color, #d1d5db); background:var(--surface-color, #fff); color:var(--primary-text, #111827); font-family:inherit; box-sizing:border-box;">
                                <input type="text" id="ue-quiz-opt-3" placeholder="هەلبژارتنا ٤" style="padding:8px 10px; border-radius:9px; border:1px solid var(--border-color, #d1d5db); background:var(--surface-color, #fff); color:var(--primary-text, #111827); font-family:inherit; box-sizing:border-box;">
                            </div>
                            <div>
                                <label style="display:block; font-weight:700; margin-bottom:4px; font-size:0.82rem;">بەرسڤا دروست</label>
                                <select id="ue-quiz-correct" style="width:100%; padding:9px 11px; border-radius:10px; border:1px solid var(--border-color, #d1d5db); background:var(--surface-color, #fff); color:var(--primary-text, #111827); font-family:inherit; box-sizing:border-box;">
                                    <option value="0">هەلبژارتنا ١</option>
                                    <option value="1">هەلبژارتنا ٢</option>
                                    <option value="2">هەلبژارتنا ٣</option>
                                    <option value="3">هەلبژارتنا ٤</option>
                                </select>
                            </div>
                            <div>
                                <label style="display:block; font-weight:700; margin-bottom:4px; font-size:0.82rem;">تێبینی / شیکار (ئارەزوومەندانە)</label>
                                <textarea id="ue-quiz-exp" rows="2" style="width:100%; padding:9px 11px; border-radius:10px; border:1px solid var(--border-color, #d1d5db); background:var(--surface-color, #fff); color:var(--primary-text, #111827); font-family:inherit; box-sizing:border-box;"></textarea>
                            </div>
                        </div>

                        <!-- FLASHCARD FIELDS -->
                        <div id="ue-flashcard-fields" style="display:none; flex-direction:column; gap:10px;">
                            <div>
                                <label style="display:block; font-weight:700; margin-bottom:4px; font-size:0.82rem;">ڕووێ پێشێ (پرسیار / زاراڤ)</label>
                                <textarea id="ue-fc-front" rows="3" style="width:100%; padding:9px 11px; border-radius:10px; border:1px solid var(--border-color, #d1d5db); background:var(--surface-color, #fff); color:var(--primary-text, #111827); font-family:inherit; box-sizing:border-box;"></textarea>
                            </div>
                            <div>
                                <label style="display:block; font-weight:700; margin-bottom:4px; font-size:0.82rem;">ڕووێ پشتێ (بەرسڤ / شەرح)</label>
                                <textarea id="ue-fc-back" rows="3" style="width:100%; padding:9px 11px; border-radius:10px; border:1px solid var(--border-color, #d1d5db); background:var(--surface-color, #fff); color:var(--primary-text, #111827); font-family:inherit; box-sizing:border-box;"></textarea>
                            </div>
                            <div>
                                <label style="display:block; font-weight:700; margin-bottom:4px; font-size:0.82rem;">تێبینی (Hint)</label>
                                <input type="text" id="ue-fc-hint" style="width:100%; padding:9px 11px; border-radius:10px; border:1px solid var(--border-color, #d1d5db); background:var(--surface-color, #fff); color:var(--primary-text, #111827); font-family:inherit; box-sizing:border-box;">
                            </div>
                        </div>

                        <!-- FILE / MALZAMA / HTML FIELDS -->
                        <div id="ue-file-fields" style="display:none; flex-direction:column; gap:10px;">
                            <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
                                <div>
                                    <label style="display:block; font-weight:700; margin-bottom:4px; font-size:0.82rem;">جۆرێ فایلێ</label>
                                    <select id="ue-file-format" style="width:100%; padding:9px 11px; border-radius:10px; border:1px solid var(--border-color, #d1d5db); background:var(--surface-color, #fff); color:var(--primary-text, #111827); font-family:inherit; box-sizing:border-box;">
                                        <option value="pdf">PDF</option>
                                        <option value="pptx">PowerPoint (PPTX)</option>
                                        <option value="image">Image (وێنە)</option>
                                        <option value="html">HTML (شەرحا ئینتەرئەکتیڤ)</option>
                                    </select>
                                </div>
                                <div>
                                    <label style="display:block; font-weight:700; margin-bottom:4px; font-size:0.82rem;">گوهۆڕینا فایلێ (ئارەزوومەندانە)</label>
                                    <input type="file" id="ue-file-input" style="width:100%; font-size:0.8rem;">
                                </div>
                            </div>
                            <div>
                                <label style="display:block; font-weight:700; margin-bottom:4px; font-size:0.82rem;">لینکێ فایلێ (URL)</label>
                                <input type="text" id="ue-file-url" dir="ltr" placeholder="https://..." style="width:100%; padding:9px 11px; border-radius:10px; border:1px solid var(--border-color, #d1d5db); background:var(--surface-color, #fff); color:var(--primary-text, #111827); font-family:inherit; box-sizing:border-box; text-align:left;">
                            </div>
                            <div id="ue-html-wrap" style="display:none;">
                                <label style="display:block; font-weight:700; margin-bottom:4px; font-size:0.82rem;">کۆدێ HTML</label>
                                <textarea id="ue-html-code" rows="6" dir="ltr" style="width:100%; padding:9px 11px; border-radius:10px; border:1px solid var(--border-color, #d1d5db); background:var(--surface-color, #fff); color:var(--primary-text, #111827); font-family:monospace; font-size:0.82rem; box-sizing:border-box; text-align:left;"></textarea>
                            </div>
                            <div>
                                <label style="display:block; font-weight:700; margin-bottom:4px; font-size:0.82rem;">وەسف / تێبینی</label>
                                <textarea id="ue-file-desc" rows="3" style="width:100%; padding:9px 11px; border-radius:10px; border:1px solid var(--border-color, #d1d5db); background:var(--surface-color, #fff); color:var(--primary-text, #111827); font-family:inherit; box-sizing:border-box;"></textarea>
                            </div>
                        </div>

                        <div id="ue-error" style="display:none; color:#dc2626; font-size:0.85rem; font-weight:700; padding:8px 12px; background:rgba(220,38,38,0.08); border-radius:8px;"></div>
                        <div style="display:flex; gap:10px; justify-content:flex-end; margin-top:4px;">
                            <button type="button" id="ue-cancel-btn" class="btn-cancel" style="padding:10px 18px; border-radius:10px; cursor:pointer;">پەشیمانبوون</button>
                            <button type="submit" id="ue-save-btn" class="btn-save" style="padding:10px 22px; border-radius:10px; background:#2563eb; color:#fff; border:none; cursor:pointer; font-weight:700;">
                                <i class="fas fa-save"></i> پاشکەفتنا گوهۆڕینان
                            </button>
                        </div>
                    </form>
                </div>
            `;
            document.body.appendChild(modal);

            const closeUniversal = () => { modal.style.display = 'none'; };
            modal.querySelector('#ue-close-btn').addEventListener('click', closeUniversal);
            modal.querySelector('#ue-cancel-btn').addEventListener('click', closeUniversal);
            modal.addEventListener('click', (e) => { if (e.target === modal) closeUniversal(); });

            const gradeEl = modal.querySelector('#ue-grade');
            const deptEl = modal.querySelector('#ue-dept');
            const stageEl = modal.querySelector('#ue-stage');
            const univRow = modal.querySelector('#ue-univ-row');
            const fmtEl = modal.querySelector('#ue-file-format');
            const htmlWrap = modal.querySelector('#ue-html-wrap');

            const syncUnivUi = () => {
                const gStr = String(gradeEl.value);
                const isUniv = gStr === 'univ';
                const brWrap = modal.querySelector('#ue-branch-wrap');
                if (brWrap) brWrap.style.display = ['10', '11', '12'].includes(gStr) ? 'block' : 'none';
                univRow.style.display = isUniv ? 'grid' : 'none';
                if (isUniv && deptEl && !deptEl.options.length && global.EducationalData && typeof global.EducationalData.getUniversityDepartments === 'function') {
                    const depts = global.EducationalData.getUniversityDepartments('all') || [];
                    deptEl.innerHTML = '<option value="">-- هەموو بەش --</option>' + depts.map(d => `<option value="${escapeHtml(d.id)}">${escapeHtml(d.nameKu || d.nameEn || d.id)}</option>`).join('');
                }
                if (isUniv && stageEl) {
                    const stCount = (global.EducationalData && deptEl.value && typeof global.EducationalData.getDepartmentStageCount === 'function')
                        ? global.EducationalData.getDepartmentStageCount(deptEl.value)
                        : 6;
                    const curSt = stageEl.value;
                    stageEl.innerHTML = '<option value="">-- هەموو مەرحەلە --</option>' + Array.from({ length: stCount }, (_, i) => `<option value="${i + 1}">مەرحەلا ${i + 1}</option>`).join('');
                    if (curSt) stageEl.value = curSt;
                }
            };
            gradeEl.addEventListener('change', syncUnivUi);
            deptEl.addEventListener('change', syncUnivUi);
            fmtEl.addEventListener('change', () => {
                htmlWrap.style.display = fmtEl.value === 'html' ? 'block' : 'none';
            });
            modal._syncUnivUi = syncUnivUi;
        }

        const headingMap = {
            video: 'تەعدیلکرنا ڤیدیۆیێ',
            quiz: 'تەعدیلکرنا پرسیارا هەلبژارتنێ',
            flashcard: 'تەعدیلکرنا فلاش کارتێ',
            malzama: 'تەعدیلکرنا فایل / مەلزەمێ'
        };
        modal.querySelector('#ue-modal-heading span').textContent = headingMap[normType] || 'تەعدیلکرنا بابەتی';

        const gradeEl = modal.querySelector('#ue-grade');
        const langEl = modal.querySelector('#ue-lang');
        const deptEl = modal.querySelector('#ue-dept');
        const stageEl = modal.querySelector('#ue-stage');
        const subjectEl = modal.querySelector('#ue-subject');
        const chapterEl = modal.querySelector('#ue-chapter');
        const titleWrap = modal.querySelector('#ue-title-wrap');
        const titleEl = modal.querySelector('#ue-title');

        const videoFields = modal.querySelector('#ue-video-fields');
        const quizFields = modal.querySelector('#ue-quiz-fields');
        const flashFields = modal.querySelector('#ue-flashcard-fields');
        const fileFields = modal.querySelector('#ue-file-fields');
        const errEl = modal.querySelector('#ue-error');

        gradeEl.innerHTML = buildGradeOptionsHtml(item.grade || '12');
        gradeEl.value = String(item.grade || '12');

        const langVal = (typeof global.normalizeLangCode === 'function')
            ? global.normalizeLangCode(item.lang || item.dialect, 'ku_ba')
            : (item.lang || (item.dialect === 'سۆرانی' ? 'ku_so' : (item.dialect === 'عەرەبی' ? 'ar' : (item.dialect === 'English' ? 'en' : (item.dialect === 'سریانی' ? 'syr' : 'ku_ba')))));
        langEl.value = ['all', 'ku_ba', 'ku_so', 'ar', 'en', 'syr'].includes(langVal) ? langVal : 'ku_ba';

        modal._syncUnivUi();
        const branchEl = modal.querySelector('#ue-branch');
        if (branchEl) branchEl.value = ['scientific', 'literary', 'both'].includes(String(item.branch || '').toLowerCase()) ? String(item.branch).toLowerCase() : '';
        if (item.departmentId) deptEl.value = String(item.departmentId);
        modal._syncUnivUi();
        if (item.stage) stageEl.value = String(item.stage);

        subjectEl.value = item.subject || '';
        chapterEl.value = item.chapter || '';
        titleEl.value = item.title || item.question || item.front || '';
        errEl.style.display = 'none';

        videoFields.style.display = normType === 'video' ? 'block' : 'none';
        quizFields.style.display = normType === 'quiz' ? 'flex' : 'none';
        flashFields.style.display = normType === 'flashcard' ? 'flex' : 'none';
        fileFields.style.display = normType === 'malzama' ? 'flex' : 'none';
        titleWrap.style.display = (normType === 'quiz' || normType === 'flashcard') ? 'none' : 'block';

        if (normType === 'video') {
            modal.querySelector('#ue-youtube-url').value = item.youtubeUrl || item.fileUrl || item.contentData || '';
            const vDescEl = modal.querySelector('#ue-video-desc');
            if (vDescEl) vDescEl.value = item.description || '';
        } else if (normType === 'quiz') {
            modal.querySelector('#ue-quiz-question').value = item.question || item.title || '';
            const optsArr = Array.isArray(item.options) ? item.options : [];
            for (let i = 0; i < 4; i++) {
                modal.querySelector('#ue-quiz-opt-' + i).value = optsArr[i] || '';
            }
            modal.querySelector('#ue-quiz-correct').value = String(item.correctIndex !== undefined ? item.correctIndex : 0);
            modal.querySelector('#ue-quiz-exp').value = item.explanation || '';
        } else if (normType === 'flashcard') {
            modal.querySelector('#ue-fc-front').value = item.front || item.title || '';
            modal.querySelector('#ue-fc-back').value = item.back || '';
            modal.querySelector('#ue-fc-hint').value = item.hint || '';
        } else if (normType === 'malzama') {
            const fmtVal = (item.fileType || (rawType === 'ai_explanation' ? 'html' : 'pdf')).toLowerCase();
            modal.querySelector('#ue-file-format').value = ['pdf', 'pptx', 'image', 'html'].includes(fmtVal) ? fmtVal : 'pdf';
            modal.querySelector('#ue-file-input').value = '';
            modal.querySelector('#ue-file-url').value = item.fileUrl || '';
            modal.querySelector('#ue-html-wrap').style.display = fmtVal === 'html' ? 'block' : 'none';
            modal.querySelector('#ue-html-code').value = item.htmlContent || (fmtVal === 'html' ? (item.fileData || item.content || '') : '');
            modal.querySelector('#ue-file-desc').value = item.description || item.content || '';
        }

        const formEl = modal.querySelector('#ue-edit-form');
        const freshForm = formEl.cloneNode(true);
        formEl.parentNode.replaceChild(freshForm, formEl);

        const fGrade = freshForm.querySelector('#ue-grade');
        const fBranchWrap = freshForm.querySelector('#ue-branch-wrap');
        const fBranch = freshForm.querySelector('#ue-branch');
        const fDept = freshForm.querySelector('#ue-dept');
        const fStage = freshForm.querySelector('#ue-stage');
        const fUnivRow = freshForm.querySelector('#ue-univ-row');
        const fFmt = freshForm.querySelector('#ue-file-format');
        const fHtmlWrap = freshForm.querySelector('#ue-html-wrap');
        const syncFreshUniv = () => {
            const gStr = String(fGrade.value);
            const isUniv = gStr === 'univ';
            if (fBranchWrap) fBranchWrap.style.display = ['10', '11', '12'].includes(gStr) ? 'block' : 'none';
            fUnivRow.style.display = isUniv ? 'grid' : 'none';
            if (isUniv && fStage && global.EducationalData && typeof global.EducationalData.getDepartmentStageCount === 'function') {
                const sc = fDept.value ? global.EducationalData.getDepartmentStageCount(fDept.value) : 6;
                const old = fStage.value;
                fStage.innerHTML = '<option value="">-- هەموو مەرحەلە --</option>' + Array.from({ length: sc }, (_, i) => `<option value="${i + 1}">مەرحەلا ${i + 1}</option>`).join('');
                if (old) fStage.value = old;
            }
        };
        fGrade.addEventListener('change', syncFreshUniv);
        fDept.addEventListener('change', syncFreshUniv);
        syncFreshUniv();
        if (fFmt) {
            fFmt.addEventListener('change', () => {
                fHtmlWrap.style.display = fFmt.value === 'html' ? 'block' : 'none';
            });
        }

        freshForm.querySelector('#ue-cancel-btn').addEventListener('click', () => { modal.style.display = 'none'; });

        freshForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const fErr = freshForm.querySelector('#ue-error');
            const fSave = freshForm.querySelector('#ue-save-btn');
            fErr.style.display = 'none';

            const dialectsMap = { all: 'هەمی زمان', ku_ba: 'بادینی', ku_so: 'سۆرانی', ar: 'عەرەبی', en: 'English', syr: 'سریانی' };
            const pickedGrade = fGrade.value || '12';
            const pickedBranch = ['10', '11', '12'].includes(String(pickedGrade)) && fBranch ? (fBranch.value || '') : '';
            const pickedLang = freshForm.querySelector('#ue-lang').value || 'ku_ba';
            const pickedDept = pickedGrade === 'univ' ? (fDept.value || '') : '';
            const pickedStage = pickedGrade === 'univ' ? (fStage.value || '') : '';
            const pickedSubject = freshForm.querySelector('#ue-subject').value.trim() || item.subject || 'کیمیا';
            const pickedChapter = freshForm.querySelector('#ue-chapter').value.trim();

            fSave.disabled = true;
            fSave.innerHTML = '<i class="fas fa-spinner fa-spin"></i> پاشکەفتکرن...';

            try {
                let updatedResult = null;

                if (source === 'cloudflare') {
                    let contentVal = freshForm.querySelector('#ue-file-desc') ? freshForm.querySelector('#ue-file-desc').value.trim() : '';
                    let titleVal = freshForm.querySelector('#ue-title').value.trim();
                    let extraFile = null;
                    if (normType === 'video') {
                        contentVal = freshForm.querySelector('#ue-youtube-url').value.trim();
                        if (!titleVal) throw new Error('تکایە ناڤونیشانێ ڤیدیۆیێ بنڤیسە.');
                    } else if (normType === 'malzama') {
                        const fmt = fFmt.value;
                        const fileInp = freshForm.querySelector('#ue-file-input');
                        extraFile = (fileInp && fileInp.files && fileInp.files[0]) ? fileInp.files[0] : null;
                        if (fmt === 'html') {
                            const code = freshForm.querySelector('#ue-html-code').value.trim();
                            if (code) contentVal = code;
                        } else if (!extraFile) {
                            const u = freshForm.querySelector('#ue-file-url').value.trim();
                            if (u) contentVal = u;
                        }
                        if (!titleVal) throw new Error('تکایە ناڤونیشانێ فایلێ بنڤیسە.');
                    }

                    updatedResult = await updateLesson({
                        id: item.id,
                        type: rawType === 'malzama' ? (item.type || 'malzama') : rawType,
                        user_id: (getCurrentUser() && getCurrentUser().id) || item.user_id || '0',
                        title: titleVal,
                        contentData: contentVal,
                        content: contentVal,
                        grade: pickedGrade,
                        branch: pickedBranch,
                        chapter: pickedChapter,
                        subject: pickedSubject,
                        dialect: dialectsMap[pickedLang] || 'بادینی',
                        lang: pickedLang,
                        file: extraFile
                    });
                } else {
                    if (!global.EducationalData || typeof global.EducationalData.updateContent !== 'function') {
                        throw new Error('سیستەمێ داتایان ئامادە نینە.');
                    }
                    const updates = {
                        grade: pickedGrade,
                        branch: pickedBranch,
                        lang: pickedLang,
                        departmentId: pickedDept,
                        stage: pickedStage,
                        subject: pickedSubject,
                        chapter: pickedChapter,
                        __isAdmin: isAdmin
                    };

                    if (normType === 'video') {
                        const t = freshForm.querySelector('#ue-title').value.trim();
                        const yt = freshForm.querySelector('#ue-youtube-url').value.trim();
                        const vDescEl = freshForm.querySelector('#ue-video-desc');
                        if (!t || !yt) throw new Error('ناڤونیشان و لینکێ یوتیوبێ پێدڤینە.');
                        updates.title = t;
                        updates.youtubeUrl = yt;
                        updates.description = vDescEl ? vDescEl.value.trim() : '';
                    } else if (normType === 'quiz') {
                        const qText = freshForm.querySelector('#ue-quiz-question').value.trim();
                        const optsList = [0, 1, 2, 3].map(i => freshForm.querySelector('#ue-quiz-opt-' + i).value.trim());
                        const correctIdx = parseInt(freshForm.querySelector('#ue-quiz-correct').value, 10) || 0;
                        const exp = freshForm.querySelector('#ue-quiz-exp').value.trim();
                        if (!qText || optsList.some(o => !o)) throw new Error('پرسیار و هەر ٤ هەلبژارتن پێدڤینە.');
                        updates.question = qText;
                        updates.title = qText.slice(0, 250);
                        updates.options = optsList;
                        updates.correctIndex = correctIdx;
                        updates.explanation = exp;
                    } else if (normType === 'flashcard') {
                        const front = freshForm.querySelector('#ue-fc-front').value.trim();
                        const back = freshForm.querySelector('#ue-fc-back').value.trim();
                        const hint = freshForm.querySelector('#ue-fc-hint').value.trim();
                        if (!front || !back) throw new Error('ڕووێ پێشێ و ڕووێ پشتێ پێدڤینە.');
                        updates.front = front;
                        updates.back = back;
                        updates.hint = hint;
                        updates.title = front.slice(0, 250);
                    } else if (normType === 'malzama') {
                        const t = freshForm.querySelector('#ue-title').value.trim();
                        if (!t) throw new Error('تکایە ناڤونیشانێ فایلێ بنڤیسە.');
                        const fmt = fFmt.value;
                        const fileInp = freshForm.querySelector('#ue-file-input');
                        const newFile = (fileInp && fileInp.files && fileInp.files[0]) ? fileInp.files[0] : null;
                        updates.title = t;
                        updates.fileType = fmt;
                        updates.description = freshForm.querySelector('#ue-file-desc').value.trim();
                        const urlVal = freshForm.querySelector('#ue-file-url').value.trim();
                        if (urlVal) updates.fileUrl = urlVal;
                        if (fmt === 'html') {
                            updates.htmlContent = freshForm.querySelector('#ue-html-code').value;
                            updates.fileData = updates.htmlContent;
                        }
                        if (newFile) {
                            updates.fileName = newFile.name;
                            updates.fileSize = (newFile.size / (1024 * 1024) >= 1)
                                ? (newFile.size / (1024 * 1024)).toFixed(2) + ' MB'
                                : Math.max(1, Math.round(newFile.size / 1024)) + ' KB';
                            const authToken = localStorage.getItem('parwarda_token') || localStorage.getItem('token') || '';
                            if (fmt === 'html') {
                                updates.htmlContent = await newFile.text();
                                updates.fileData = updates.htmlContent;
                            } else if (authToken) {
                                const fd = new FormData();
                                fd.append('file', newFile);
                                fd.append('folder', 'educational_files');
                                const upRes = await fetch(`${CLOUDFLARE_WORKER_URL}/api/upload`, {
                                    method: 'POST',
                                    headers: { 'Authorization': 'Bearer ' + authToken },
                                    body: fd
                                });
                                const upData = await upRes.json().catch(() => ({}));
                                if (upRes.ok && (upData.fileKey || upData.url)) {
                                    const key = upData.fileKey || upData.url;
                                    updates.fileUrl = key.startsWith('http') ? key : `https://pub-26f0e6c2401846cfa6e8abc509f6efa8.r2.dev/${key}`;
                                }
                            } else {
                                updates.fileData = await new Promise((res, rej) => {
                                    const r = new FileReader();
                                    r.onload = () => res(r.result);
                                    r.onerror = rej;
                                    r.readAsDataURL(newFile);
                                });
                            }
                        }
                    }

                    updatedResult = global.EducationalData.updateContent(normType, item.id, updates);
                    if (!updatedResult) throw new Error('بابەت نەهاتە دیتن.');
                }

                modal.style.display = 'none';
                showCfToast(
                    isAdmin
                        ? 'گوهۆڕین ب سەرکەفتوویی هاتنە پاشکەفتکرن! ✅'
                        : 'گوهۆڕین هاتنە پاشکەفتکرن و هاتنە ناردن بۆ پەسەندکرنا ئەدمینی ⏳',
                    'success'
                );
                if (onSaved) onSaved(updatedResult);
            } catch (err) {
                fErr.textContent = err.message || 'تەعدیلکرن سەرنەگرت.';
                fErr.style.display = 'block';
            } finally {
                fSave.disabled = false;
                fSave.innerHTML = '<i class="fas fa-save"></i> پاشکەفتنا گوهۆڕینان';
            }
        });

        modal.style.display = 'flex';
    }

    function openEditModal(lesson) {
        if (!lesson) return;
        openUniversalEditModal({
            item: lesson,
            type: lesson.type || 'malzama',
            source: 'cloudflare'
        });
    }

    function openDeleteConfirmModal(lesson) {
        if (!lesson) return;
        let modal = document.getElementById('cf-delete-confirm-modal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'cf-delete-confirm-modal';
            modal.style.cssText = 'display:none; position:fixed; inset:0; z-index:999999; background:rgba(15,23,42,0.78); backdrop-filter:blur(4px); align-items:center; justify-content:center; padding:14px; box-sizing:border-box;';
            modal.innerHTML = `
                <div style="width:100%; max-width:420px; background:var(--surface-color, #ffffff); color:var(--primary-text, #111827); border-radius:20px; border:1px solid rgba(220,38,38,0.35); box-shadow:0 24px 65px rgba(0,0,0,0.4); padding:24px; text-align:center; direction:rtl;">
                    <div style="width:58px; height:58px; border-radius:50%; background:rgba(220,38,38,0.12); color:#dc2626; display:inline-flex; align-items:center; justify-content:center; font-size:1.6rem; margin-bottom:12px;">
                        <i class="fas fa-trash-alt"></i>
                    </div>
                    <h3 style="margin:0 0 8px; font-size:1.15rem;">پشتراستکرنا ژێبرنێ (Delete)</h3>
                    <p id="cf-del-msg" style="margin:0 0 14px; font-size:0.9rem; color:var(--secondary-text, #6b7280); line-height:1.5;"></p>
                    <div id="cf-del-error" style="display:none; color:#dc2626; font-size:0.84rem; font-weight:700; margin-bottom:12px;"></div>
                    <div style="display:flex; gap:10px; justify-content:center;">
                        <button type="button" id="cf-del-cancel-btn" class="btn-cancel" style="flex:1; padding:10px; border-radius:10px; cursor:pointer;">پەشیمانبوون</button>
                        <button type="button" id="cf-del-confirm-btn" class="btn-save" style="flex:1; padding:10px; border-radius:10px; background:#dc2626; color:#fff; cursor:pointer;">
                            <i class="fas fa-trash"></i> بەلێ، ژێببە
                        </button>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);

            modal.querySelector('#cf-del-cancel-btn').addEventListener('click', () => {
                modal.style.display = 'none';
            });
            modal.addEventListener('click', (e) => {
                if (e.target === modal) modal.style.display = 'none';
            });
        }

        const msgEl = modal.querySelector('#cf-del-msg');
        const errEl = modal.querySelector('#cf-del-error');
        const confirmBtn = modal.querySelector('#cf-del-confirm-btn');

        msgEl.innerHTML = `تۆ پشتراستی دڤێت «<strong>${escapeHtml(lesson.title)}</strong>» ژ سێرڤەری ژێببەی؟`;
        errEl.style.display = 'none';

        const freshConfirmBtn = confirmBtn.cloneNode(true);
        confirmBtn.parentNode.replaceChild(freshConfirmBtn, confirmBtn);

        freshConfirmBtn.addEventListener('click', async () => {
            const user = getCurrentUser();
            freshConfirmBtn.disabled = true;
            freshConfirmBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> ژێبرن...';
            errEl.style.display = 'none';
            try {
                await deleteLesson({
                    id: lesson.id,
                    user_id: user ? user.id : lesson.user_id
                });
                modal.style.display = 'none';
                showCfToast('بابەت ب سەرکەفتوویی هاتە ژێبرن.', 'info');
            } catch (err) {
                errEl.textContent = err.message || 'ژێبرن سەرنەگرت.';
                errEl.style.display = 'block';
            } finally {
                freshConfirmBtn.disabled = false;
                freshConfirmBtn.innerHTML = '<i class="fas fa-trash"></i> بەلێ، ژێببە';
            }
        });

        modal.style.display = 'flex';
    }

    function openAuthModal(initialMode, customNotice) {
        let modal = document.getElementById('cf-auth-modal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'cf-auth-modal';
            modal.style.cssText = 'display:none; position:fixed; inset:0; z-index:999999; background:rgba(15,23,42,0.8); backdrop-filter:blur(5px); align-items:center; justify-content:center; padding:14px; box-sizing:border-box; overflow-y:auto;';
            modal.innerHTML = `
                <div style="width:100%; max-width:480px; background:var(--surface-color, #ffffff); color:var(--primary-text, #111827); border-radius:22px; border:1px solid var(--border-color, #e5e7eb); box-shadow:0 25px 70px rgba(0,0,0,0.45); padding:26px 22px; text-align:right; direction:rtl; position:relative; margin:auto;">
                    <button type="button" id="cf-auth-close-btn" style="position:absolute; top:14px; left:14px; background:rgba(0,0,0,0.06); border:none; width:34px; height:34px; border-radius:50%; font-size:1.25rem; color:var(--secondary-text, #6b7280); cursor:pointer; display:flex; align-items:center; justify-content:center;">&times;</button>

                    <div style="text-align:center; margin-bottom:18px;">
                        <div style="width:58px; height:58px; border-radius:16px; background:linear-gradient(135deg, rgba(37,99,235,0.14), rgba(5,150,105,0.14)); color:var(--blue-accent, #2563eb); display:inline-flex; align-items:center; justify-content:center; font-size:1.6rem; margin-bottom:10px;">
                            <i class="fas fa-user-shield"></i>
                        </div>
                        <h3 style="margin:0 0 4px; font-size:1.3rem; font-weight:800;">سیستەمێ هەژماران (Cloudflare)</h3>
                        <p id="cf-auth-notice" style="margin:0; font-size:0.84rem; color:var(--secondary-text, #6b7280);">هەموو پۆست و ڕێکخستنێن تە لسەر هەر ئامێرەکێ دێ پاراستی بن</p>
                    </div>

                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; background:rgba(100,116,139,0.08); padding:5px; border-radius:12px; margin-bottom:18px;">
                        <button type="button" id="cf-tab-login-btn" style="padding:10px; border:none; border-radius:9px; font-family:inherit; font-weight:700; font-size:0.9rem; cursor:pointer; transition:all 0.2s;">
                            <i class="fas fa-sign-in-alt"></i> چوونەژوور (Login)
                        </button>
                        <button type="button" id="cf-tab-register-btn" style="padding:10px; border:none; border-radius:9px; font-family:inherit; font-weight:700; font-size:0.9rem; cursor:pointer; transition:all 0.2s;">
                            <i class="fas fa-user-plus"></i> دروستکرنا هەژمارێ
                        </button>
                    </div>

                    <!-- LOGIN FORM -->
                    <form id="cf-modal-login-form">
                        <div class="form-group" style="margin-bottom:12px;">
                            <label style="display:block; font-weight:700; font-size:0.86rem; margin-bottom:5px;">یوزەرنەیم (Username)</label>
                            <input type="text" id="cf-login-username" required placeholder="بۆ نموونە: ahmed_99" style="width:100%; padding:10px 12px; border-radius:10px; border:1px solid var(--border-color, #d1d5db); background:var(--surface-color, #fff); color:var(--primary-text, #111827); font-family:inherit; box-sizing:border-box;">
                        </div>
                        <div class="form-group" style="margin-bottom:14px;">
                            <label style="display:block; font-weight:700; font-size:0.86rem; margin-bottom:5px;">پاسوۆرد (Password)</label>
                            <input type="password" id="cf-login-password" required placeholder="••••••••" style="width:100%; padding:10px 12px; border-radius:10px; border:1px solid var(--border-color, #d1d5db); background:var(--surface-color, #fff); color:var(--primary-text, #111827); font-family:inherit; box-sizing:border-box;">
                        </div>
                        <div id="cf-login-err" style="display:none; color:#dc2626; font-size:0.85rem; font-weight:700; margin-bottom:12px; padding:8px 12px; background:rgba(220,38,38,0.08); border-radius:8px;"></div>
                        <button type="submit" id="cf-login-submit-btn" class="btn-save" style="width:100%; padding:12px; border-radius:12px; font-size:0.98rem; font-weight:700; background:linear-gradient(135deg, #2563eb, #1d4ed8); color:#fff; justify-content:center; cursor:pointer;">
                            <i class="fas fa-sign-in-alt"></i> چوونەژوور (Login)
                        </button>
                    </form>

                    <!-- REGISTER FORM -->
                    <form id="cf-modal-register-form" autocomplete="off" style="display:none;">
                        <div class="form-group" style="margin-bottom:10px;">
                            <label style="display:block; font-weight:700; font-size:0.86rem; margin-bottom:5px;">ناڤێ تەمام (Full Name)</label>
                            <input type="text" id="cf-reg-fullname" autocomplete="off" required placeholder="بۆ نموونە: ئەحمەد حسێن عەلی" style="width:100%; padding:10px 12px; border-radius:10px; border:1px solid var(--border-color, #d1d5db); background:var(--surface-color, #fff); color:var(--primary-text, #111827); font-family:inherit; box-sizing:border-box;">
                        </div>
                        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:10px;">
                            <div class="form-group" style="margin:0;">
                                <label style="display:block; font-weight:700; font-size:0.86rem; margin-bottom:5px;">یوزەرنەیم (Username)</label>
                                <input type="text" id="cf-reg-username" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" data-lpignore="true" data-1p-ignore="true" data-form-type="other" required placeholder="ahmed_99" style="width:100%; padding:10px 12px; border-radius:10px; border:1px solid var(--border-color, #d1d5db); background:var(--surface-color, #fff); color:var(--primary-text, #111827); font-family:inherit; box-sizing:border-box; direction:ltr; text-align:right;">
                            </div>
                            <div class="form-group" style="margin:0;">
                                <label style="display:block; font-weight:700; font-size:0.86rem; margin-bottom:5px;">پاسوۆرد (Password)</label>
                                <input type="text" id="cf-reg-password" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" data-lpignore="true" data-1p-ignore="true" data-form-type="other" required placeholder="••••••••" style="width:100%; padding:10px 12px; border-radius:10px; border:1px solid var(--border-color, #d1d5db); background:var(--surface-color, #fff); color:var(--primary-text, #111827); font-family:inherit; box-sizing:border-box; direction:ltr; text-align:start; -webkit-text-security:disc; text-security:disc;">
                            </div>
                        </div>

                        <div style="margin-bottom:12px;">
                            <label style="display:block; font-weight:700; font-size:0.86rem; margin-bottom:6px;">جۆرێ هەژمارێ:</label>
                            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                                <label id="cf-role-card-student" style="display:flex; align-items:center; justify-content:center; gap:8px; padding:10px; border-radius:10px; border:2px solid #16a34a; background:rgba(22,163,74,0.1); cursor:pointer; font-weight:700; font-size:0.9rem;">
                                    <input type="radio" name="cf_reg_role" value="student" checked style="display:none;">
                                    <i class="fas fa-user-graduate" style="color:#16a34a;"></i> قوتابی
                                </label>
                                <label id="cf-role-card-teacher" style="display:flex; align-items:center; justify-content:center; gap:8px; padding:10px; border-radius:10px; border:2px solid var(--border-color, #d1d5db); background:transparent; cursor:pointer; font-weight:700; font-size:0.9rem;">
                                    <input type="radio" name="cf_reg_role" value="teacher" style="display:none;">
                                    <i class="fas fa-chalkboard-teacher" style="color:#7c3aed;"></i> مامۆستا
                                </label>
                            </div>
                        </div>

                        <div id="cf-reg-student-scope-wrap" style="background:rgba(22,163,74,0.06); border:1.5px solid rgba(22,163,74,0.28); border-radius:12px; padding:10px; margin-bottom:12px;">
                            <div style="font-weight:700; font-size:0.84rem; color:#15803d; margin-bottom:6px;">
                                <i class="fas fa-graduation-cap"></i> پۆلا خۆ یا خواندنێ هەلبژێرە:
                            </div>
                            <div id="cf-reg-student-grades" style="display:flex; flex-wrap:wrap; gap:5px; margin-bottom:6px;"></div>
                            <div id="cf-reg-student-univ-scope" style="display:none; margin-top:8px; padding-top:8px; border-top:1px dashed rgba(22,163,74,0.3);">
                                <div style="font-size:0.8rem; font-weight:800; color:#15803d; margin-bottom:6px;">
                                    <i class="fas fa-university"></i> تە چ زانکۆ یان پەیمانگا، چ بەش، و چەند مەرحەلە دڤێن؟
                                </div>
                                <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:8px;">
                                    <label style="display:inline-flex; align-items:center; gap:5px; font-size:0.78rem; font-weight:700; cursor:pointer; background:var(--surface-color,#fff); padding:4px 9px; border-radius:8px; border:1px solid var(--border-color,#d1d5db);">
                                        <input type="checkbox" id="cf-reg-stu-inst-university" checked> زانکۆ
                                    </label>
                                    <label style="display:inline-flex; align-items:center; gap:5px; font-size:0.78rem; font-weight:700; cursor:pointer; background:var(--surface-color,#fff); padding:4px 9px; border-radius:8px; border:1px solid var(--border-color,#d1d5db);">
                                        <input type="checkbox" id="cf-reg-stu-inst-institute"> پەیمانگا
                                    </label>
                                </div>
                                <div id="cf-reg-stu-univ-depts" style="display:block; background:var(--surface-color,#fff); border:1px solid var(--border-color,#d1d5db); border-radius:9px; padding:7px; margin-bottom:6px;"></div>
                                <div id="cf-reg-stu-inst-depts" style="display:none; background:var(--surface-color,#fff); border:1px solid var(--border-color,#d1d5db); border-radius:9px; padding:7px; margin-bottom:6px;"></div>
                                <div id="cf-reg-stu-stages-wrap" style="display:block; background:var(--surface-color,#fff); border:1px solid var(--border-color,#d1d5db); border-radius:9px; padding:7px;"></div>
                            </div>
                            <div id="cf-reg-high-branch-wrap" style="display:none; margin-top:8px; padding:9px; border-radius:10px; background:rgba(37,99,235,0.07); border:1.5px solid rgba(37,99,235,0.3);"></div>
                        </div>

                        <div id="cf-reg-teacher-code-wrap" style="display:none; background:rgba(124,58,237,0.08); border:1.5px solid rgba(124,58,237,0.3); border-radius:12px; padding:12px; margin-bottom:12px;">
                            <div style="margin-bottom:10px;">
                                <label style="display:block; font-weight:700; font-size:0.84rem; color:#6d28d9; margin-bottom:4px;">
                                    <i class="fas fa-book"></i> پسپۆریا تە (Specialty):
                                </label>
                                <input type="text" id="cf-reg-teacher-subject" placeholder="بۆ نموونە: کیمیا، دەرمانزانی، ئینگلیزی..." style="width:100%; padding:8px 10px; border-radius:9px; border:1px solid rgba(124,58,237,0.35); background:var(--surface-color, #fff); color:var(--primary-text, #111827); font-family:inherit; box-sizing:border-box; font-size:0.86rem;">
                            </div>
                            <div style="margin-bottom:10px;">
                                <label style="display:block; font-weight:700; font-size:0.84rem; color:#6d28d9; margin-bottom:4px;">
                                    <i class="fas fa-globe"></i> زمانێ وانەگۆتنێ (پێدڤیە):
                                </label>
                                <select id="cf-reg-teacher-lang" style="width:100%; padding:8px 10px; border-radius:9px; border:1px solid rgba(124,58,237,0.35); background:var(--surface-color, #fff); color:var(--primary-text, #111827); font-family:inherit; box-sizing:border-box; font-size:0.86rem;">
                                    <option value="">-- زمانێ خۆ هەلبژێرە --</option>
                                    <option value="ku_ba">کوردی (بادینی)</option>
                                    <option value="ku_so">کوردی (سۆرانی)</option>
                                    <option value="ar">العربية (عەرەبی)</option>
                                    <option value="en">English</option>
                                    <option value="syr">ܣܘܪܝܝܐ (سریانی)</option>
                                </select>
                            </div>
                            <div style="margin-bottom:10px;">
                                <label style="display:block; font-weight:700; font-size:0.84rem; color:#6d28d9; margin-bottom:5px;">
                                    <i class="fas fa-school"></i> قۆناغ و بەشێ خواندنێ (یێ ئەدمین دێ پەسەند کەت):
                                </label>
                                <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:8px;">
                                    <label style="display:inline-flex; align-items:center; gap:5px; font-size:0.8rem; font-weight:700; cursor:pointer; background:var(--surface-color,#fff); padding:5px 9px; border-radius:8px; border:1px solid var(--border-color,#d1d5db);">
                                        <input type="checkbox" id="cf-reg-inst-school" checked> قوتابخانە
                                    </label>
                                    <label style="display:inline-flex; align-items:center; gap:5px; font-size:0.8rem; font-weight:700; cursor:pointer; background:var(--surface-color,#fff); padding:5px 9px; border-radius:8px; border:1px solid var(--border-color,#d1d5db);">
                                        <input type="checkbox" id="cf-reg-inst-university"> زانکۆ
                                    </label>
                                    <label style="display:inline-flex; align-items:center; gap:5px; font-size:0.8rem; font-weight:700; cursor:pointer; background:var(--surface-color,#fff); padding:5px 9px; border-radius:8px; border:1px solid var(--border-color,#d1d5db);">
                                        <input type="checkbox" id="cf-reg-inst-institute"> پەیمانگا
                                    </label>
                                </div>
                                <div id="cf-reg-school-grades" style="display:flex; flex-wrap:wrap; gap:5px; margin-bottom:6px;"></div>
                                <div id="cf-reg-teacher-branch-wrap" style="display:none; margin-top:6px; margin-bottom:6px; padding:8px; border-radius:9px; background:rgba(37,99,235,0.07); border:1px solid rgba(37,99,235,0.3);"></div>
                                <div id="cf-reg-univ-depts" style="display:none; background:var(--surface-color,#fff); border:1px solid var(--border-color,#d1d5db); border-radius:9px; padding:7px; margin-bottom:6px;"></div>
                                <div id="cf-reg-inst-depts" style="display:none; background:var(--surface-color,#fff); border:1px solid var(--border-color,#d1d5db); border-radius:9px; padding:7px; margin-bottom:6px;"></div>
                                <div id="cf-reg-stages-wrap" style="display:none; background:var(--surface-color,#fff); border:1px solid var(--border-color,#d1d5db); border-radius:9px; padding:7px; margin-bottom:6px;"></div>
                            </div>
                            <label style="display:block; font-weight:700; font-size:0.82rem; color:#6d28d9; margin-bottom:4px;">
                                <i class="fas fa-key"></i> کۆدێ نهێنی یێ مامۆستایان (ئەگەر هەبیت):
                            </label>
                            <input type="text" id="cf-reg-teacher-code" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" data-lpignore="true" data-1p-ignore="true" data-form-type="other" placeholder="دشیێ بەتال بهێلی، ئەدمین دێ پەسەند کەت..." style="width:100%; padding:8px 10px; border-radius:9px; border:1px solid rgba(124,58,237,0.35); background:var(--surface-color, #fff); color:var(--primary-text, #111827); font-family:inherit; box-sizing:border-box; font-size:0.84rem; -webkit-text-security:disc; text-security:disc;">
                        </div>

                        <div id="cf-reg-avatar-box" style="background:var(--background-color, #f8fafc); border:1px solid var(--border-color, #e5e7eb); border-radius:12px; padding:10px; margin-bottom:12px;">
                            <div style="display:flex; align-items:center; gap:10px; margin-bottom:8px;">
                                <img id="cf-reg-avatar-preview" src="" alt="Avatar" style="width:42px; height:42px; border-radius:50%; object-fit:cover; border:2px solid var(--blue-accent, #2563eb); background:#fff; flex-shrink:0;">
                                <div style="font-size:0.8rem; font-weight:700; color:var(--primary-text, #111827);">وێنێ پرۆفایلێ خۆ هەلبژێرە</div>
                            </div>
                            <div id="cf-reg-avatar-gallery"></div>
                        </div>

                        <div id="cf-reg-err" style="display:none; color:#dc2626; font-size:0.85rem; font-weight:700; margin-bottom:12px; padding:8px 12px; background:rgba(220,38,38,0.08); border-radius:8px;"></div>

                        <button type="submit" id="cf-reg-submit-btn" class="btn-save" style="width:100%; padding:12px; border-radius:12px; font-size:0.98rem; font-weight:700; background:linear-gradient(135deg, #16a34a, #15803d); color:#fff; justify-content:center; cursor:pointer;">
                            <i class="fas fa-user-plus"></i> دروستکرنا هەژمارێ (Register)
                        </button>
                    </form>
                </div>
            `;
            document.body.appendChild(modal);

            const closeAuth = () => { modal.style.display = 'none'; };
            modal.querySelector('#cf-auth-close-btn').addEventListener('click', closeAuth);
            modal.addEventListener('click', (e) => { if (e.target === modal) closeAuth(); });

            const tabLoginBtn = modal.querySelector('#cf-tab-login-btn');
            const tabRegBtn = modal.querySelector('#cf-tab-register-btn');
            const loginForm = modal.querySelector('#cf-modal-login-form');
            const regForm = modal.querySelector('#cf-modal-register-form');

            function switchAuthMode(mode) {
                const isReg = mode === 'register';
                loginForm.style.display = isReg ? 'none' : 'block';
                regForm.style.display = isReg ? 'block' : 'none';
                tabLoginBtn.style.background = !isReg ? 'var(--surface-color, #ffffff)' : 'transparent';
                tabLoginBtn.style.color = !isReg ? 'var(--blue-accent, #2563eb)' : 'var(--secondary-text, #6b7280)';
                tabLoginBtn.style.boxShadow = !isReg ? '0 2px 8px rgba(0,0,0,0.08)' : 'none';

                tabRegBtn.style.background = isReg ? 'var(--surface-color, #ffffff)' : 'transparent';
                tabRegBtn.style.color = isReg ? '#16a34a' : 'var(--secondary-text, #6b7280)';
                tabRegBtn.style.boxShadow = isReg ? '0 2px 8px rgba(0,0,0,0.08)' : 'none';
            }
            modal._switchAuthMode = switchAuthMode;

            tabLoginBtn.addEventListener('click', () => switchAuthMode('login'));
            tabRegBtn.addEventListener('click', () => switchAuthMode('register'));

            const roleCardStudent = modal.querySelector('#cf-role-card-student');
            const roleCardTeacher = modal.querySelector('#cf-role-card-teacher');
            const studentScopeWrap = modal.querySelector('#cf-reg-student-scope-wrap');
            const studentGradesBox = modal.querySelector('#cf-reg-student-grades');
            const studentHighBranchWrap = modal.querySelector('#cf-reg-high-branch-wrap');
            const teacherCodeWrap = modal.querySelector('#cf-reg-teacher-code-wrap');
            const teacherCodeInput = modal.querySelector('#cf-reg-teacher-code');
            const teacherSubjectModalInput = modal.querySelector('#cf-reg-teacher-subject');
            const instSchoolChk = modal.querySelector('#cf-reg-inst-school');
            const instUnivChk = modal.querySelector('#cf-reg-inst-university');
            const instInstChk = modal.querySelector('#cf-reg-inst-institute');
            const schoolGradesBox = modal.querySelector('#cf-reg-school-grades');
            const teacherHighBranchWrap = modal.querySelector('#cf-reg-teacher-branch-wrap');
            const univDeptsBox = modal.querySelector('#cf-reg-univ-depts');
            const instDeptsBox = modal.querySelector('#cf-reg-inst-depts');
            const stagesBoxWrap = modal.querySelector('#cf-reg-stages-wrap');
            const cfAvatarPreview = modal.querySelector('#cf-reg-avatar-preview');
            const cfAvatarGallery = modal.querySelector('#cf-reg-avatar-gallery');
            const cfAvatarBox = modal.querySelector('#cf-reg-avatar-box');
            let cfRegAvatarUrl = (global.AvatarPresets && global.AvatarPresets.getDefaultAvatar('student')) || '';
            let cfRegUnivPicker = null;
            let cfRegInstPicker = null;
            const cfModalBranchDraft = {};

            function renderCfHighBranchPrompt(targetWrap, selectedTrackGrades) {
                if (!targetWrap) return;
                const list = ['10', '11', '12'].filter(g => selectedTrackGrades.includes(g));
                if (list.length === 0) {
                    targetWrap.style.display = 'none';
                    targetWrap.innerHTML = '';
                    return;
                }
                const l = getActiveUiLangSafe();
                const qTxt = l === 'en' ? 'Scientific or Literary branch?' : (l === 'ar' ? 'هل تريد الفرع العلمي أم الأدبي؟' : (l === 'ku_so' ? 'بەشی زانستیت دەوێت یان وێژەیی؟' : 'تە بەشێ زانستی (علمی) دڤێت یان وێژەیی؟'));
                const sciTxt = l === 'en' ? 'Scientific' : (l === 'ar' ? 'علمي' : (l === 'ku_so' ? 'زانستی' : 'علمی (زانستی)'));
                const litTxt = l === 'en' ? 'Literary' : (l === 'ar' ? 'أدبي' : 'وێژەیی');
                targetWrap.style.display = 'block';
                targetWrap.innerHTML = `<div style="font-size:0.8rem; font-weight:800; color:#1d4ed8; margin-bottom:6px;"><i class="fas fa-code-branch"></i> ${escapeHtml(qTxt)}</div>` +
                    list.map(gId => {
                        const cur = cfModalBranchDraft[gId] || '';
                        const gName = getGradeDisplayName(gId);
                        return `<div style="display:flex; align-items:center; justify-content:space-between; gap:6px; flex-wrap:wrap; padding:4px 0;">
                            <span style="font-size:0.78rem; font-weight:700;">${escapeHtml(gName)}</span>
                            <div style="display:flex; gap:6px;">
                                <button type="button" class="cf-modal-br-btn" data-g="${gId}" data-br="scientific" style="padding:4px 10px; border-radius:8px; border:1.5px solid ${cur === 'scientific' ? '#2563eb' : 'var(--border-color,#d1d5db)'}; background:${cur === 'scientific' ? '#2563eb' : 'var(--surface-color,#fff)'}; color:${cur === 'scientific' ? '#fff' : 'var(--primary-text,#111827)'}; font-family:inherit; font-size:0.76rem; font-weight:700; cursor:pointer;">${escapeHtml(sciTxt)}</button>
                                <button type="button" class="cf-modal-br-btn" data-g="${gId}" data-br="literary" style="padding:4px 10px; border-radius:8px; border:1.5px solid ${cur === 'literary' ? '#d97706' : 'var(--border-color,#d1d5db)'}; background:${cur === 'literary' ? '#d97706' : 'var(--surface-color,#fff)'}; color:${cur === 'literary' ? '#fff' : 'var(--primary-text,#111827)'}; font-family:inherit; font-size:0.76rem; font-weight:700; cursor:pointer;">${escapeHtml(litTxt)}</button>
                            </div>
                        </div>`;
                    }).join('');
                targetWrap.querySelectorAll('.cf-modal-br-btn').forEach(b => {
                    b.addEventListener('click', () => {
                        cfModalBranchDraft[b.getAttribute('data-g')] = b.getAttribute('data-br');
                        renderCfHighBranchPrompt(targetWrap, selectedTrackGrades);
                    });
                });
            }

            const studentUnivScopeWrap = modal.querySelector('#cf-reg-student-univ-scope');
            const stuInstUnivChk = modal.querySelector('#cf-reg-stu-inst-university');
            const stuInstInstChk = modal.querySelector('#cf-reg-stu-inst-institute');
            const stuUnivDeptsBox = modal.querySelector('#cf-reg-stu-univ-depts');
            const stuInstDeptsBox = modal.querySelector('#cf-reg-stu-inst-depts');
            const stuStagesBoxWrap = modal.querySelector('#cf-reg-stu-stages-wrap');
            let cfRegStuUnivPicker = null;
            let cfRegStuInstPicker = null;

            function renderCfStuStages() {
                if (!stuStagesBoxWrap) return;
                const prevChecked = new Set(Array.from(stuStagesBoxWrap.querySelectorAll('.cf-reg-stu-stage-cb:checked')).map(c => c.value));
                const hasPrev = stuStagesBoxWrap.querySelectorAll('.cf-reg-stu-stage-cb').length > 0;
                const selDepts = [
                    ...(stuInstUnivChk && stuInstUnivChk.checked && cfRegStuUnivPicker ? cfRegStuUnivPicker.getSelected() : []),
                    ...(stuInstInstChk && stuInstInstChk.checked && cfRegStuInstPicker ? cfRegStuInstPicker.getSelected() : [])
                ];
                let maxStages = 4;
                if (selDepts.length > 0 && global.EducationalData && typeof global.EducationalData.getDepartmentStageCount === 'function') {
                    maxStages = Math.max(...selDepts.map(id => global.EducationalData.getDepartmentStageCount(id)));
                    if (!maxStages || maxStages < 1) maxStages = 4;
                }
                const nums = Array.from({ length: maxStages }, (_, idx) => String(idx + 1));
                stuStagesBoxWrap.innerHTML = '<div style="font-size:0.76rem; font-weight:700; margin-bottom:5px; color:var(--secondary-text,#64748b);">مەرحەلە (قۆناغێن زانکۆ/پەیمانگا):</div><div style="display:flex; flex-wrap:wrap; gap:5px;">' +
                    nums.map(st => {
                        const checked = hasPrev ? prevChecked.has(st) : st === '1';
                        return `<label style="display:inline-flex; align-items:center; gap:4px; padding:4px 8px; border-radius:7px; border:1px solid var(--border-color,#d1d5db); font-size:0.74rem; cursor:pointer;">
                            <input type="checkbox" class="cf-reg-stu-stage-cb" value="${st}" ${checked ? 'checked' : ''}>
                            <span>مەرحەلا ${st}</span>
                        </label>`;
                    }).join('') + '</div>';
            }

            if (stuUnivDeptsBox && global.EducationalData && typeof global.EducationalData.mountDepartmentPicker === 'function') {
                stuUnivDeptsBox.innerHTML = '<div style="font-size:0.76rem; font-weight:700; margin-bottom:5px; color:#15803d;">زانکۆ و بەشێ خۆ هەلبژێرە:</div><div class="cf-reg-stu-univ-picker-host"></div>';
                cfRegStuUnivPicker = global.EducationalData.mountDepartmentPicker(stuUnivDeptsBox.querySelector('.cf-reg-stu-univ-picker-host'), {
                    mode: 'multi',
                    categoryFilter: 'university',
                    onChange: () => renderCfStuStages()
                });
            }
            if (stuInstDeptsBox && global.EducationalData && typeof global.EducationalData.mountDepartmentPicker === 'function') {
                stuInstDeptsBox.innerHTML = '<div style="font-size:0.76rem; font-weight:700; margin-bottom:5px; color:#0284c7;">پەیمانگا و بەشێ خۆ هەلبژێرە:</div><div class="cf-reg-stu-inst-picker-host"></div>';
                cfRegStuInstPicker = global.EducationalData.mountDepartmentPicker(stuInstDeptsBox.querySelector('.cf-reg-stu-inst-picker-host'), {
                    mode: 'multi',
                    categoryFilter: 'institute',
                    onChange: () => renderCfStuStages()
                });
            }
            renderCfStuStages();

            function syncCfStudentUnivVisibility() {
                const checked = studentGradesBox
                    ? Array.from(studentGradesBox.querySelectorAll('.cf-reg-student-grade-cb:checked')).map(c => String(c.value))
                    : [];
                const hasUniv = checked.includes('univ');
                if (studentUnivScopeWrap) studentUnivScopeWrap.style.display = hasUniv ? 'block' : 'none';
                const showU = Boolean(stuInstUnivChk && stuInstUnivChk.checked);
                const showI = Boolean(stuInstInstChk && stuInstInstChk.checked);
                if (stuUnivDeptsBox) stuUnivDeptsBox.style.display = showU ? 'block' : 'none';
                if (stuInstDeptsBox) stuInstDeptsBox.style.display = showI ? 'block' : 'none';
                if (stuStagesBoxWrap) stuStagesBoxWrap.style.display = (hasUniv && (showU || showI)) ? 'block' : 'none';
            }
            [stuInstUnivChk, stuInstInstChk].forEach(cb => cb && cb.addEventListener('change', () => {
                syncCfStudentUnivVisibility();
                renderCfStuStages();
            }));

            if (studentGradesBox) {
                const allGrades = global.GRADES_CONFIG || [];
                studentGradesBox.innerHTML = allGrades.map(g => `
                    <label style="display:inline-flex; align-items:center; gap:4px; padding:4px 8px; border-radius:7px; border:1px solid var(--border-color,#d1d5db); background:var(--surface-color,#fff); font-size:0.75rem; cursor:pointer;">
                        <input type="checkbox" class="cf-reg-student-grade-cb" value="${escapeHtml(g.id)}">
                        <span>${escapeHtml(g.shortName || g.name)}</span>
                    </label>
                `).join('');
                studentGradesBox.addEventListener('change', () => {
                    const checked = Array.from(studentGradesBox.querySelectorAll('.cf-reg-student-grade-cb:checked')).map(c => String(c.value));
                    renderCfHighBranchPrompt(studentHighBranchWrap, checked);
                    syncCfStudentUnivVisibility();
                });
            }
            syncCfStudentUnivVisibility();

            // Populate Teacher Institution / Grade / Department selectors inside CF Register Modal
            if (schoolGradesBox) {
                const schoolGrades = (global.GRADES_CONFIG || []).filter(g => g.id !== 'univ');
                schoolGradesBox.innerHTML = schoolGrades.map(g => `
                    <label style="display:inline-flex; align-items:center; gap:4px; padding:4px 8px; border-radius:7px; border:1px solid var(--border-color,#d1d5db); background:var(--surface-color,#fff); font-size:0.76rem; cursor:pointer;">
                        <input type="checkbox" class="cf-reg-grade-cb" value="${escapeHtml(g.id)}" ${['10', '11', '12'].includes(String(g.id)) ? 'checked' : ''}>
                        <span>${escapeHtml(g.shortName || g.name)}</span>
                    </label>
                `).join('');
                schoolGradesBox.addEventListener('change', () => {
                    const checked = Array.from(schoolGradesBox.querySelectorAll('.cf-reg-grade-cb:checked')).map(c => String(c.value));
                    renderCfHighBranchPrompt(teacherHighBranchWrap, checked);
                });
            }
            if (univDeptsBox && global.EducationalData && typeof global.EducationalData.mountDepartmentPicker === 'function') {
                univDeptsBox.innerHTML = '<div style="font-size:0.76rem; font-weight:700; margin-bottom:5px; color:#6d28d9;">بەشێن زانکۆیێ (ئێکەم جار زانکۆ پاش بەش):</div><div class="cf-reg-univ-picker-host"></div>';
                cfRegUnivPicker = global.EducationalData.mountDepartmentPicker(univDeptsBox.querySelector('.cf-reg-univ-picker-host'), {
                    mode: 'multi',
                    categoryFilter: 'university'
                });
            }
            if (instDeptsBox && global.EducationalData && typeof global.EducationalData.mountDepartmentPicker === 'function') {
                instDeptsBox.innerHTML = '<div style="font-size:0.76rem; font-weight:700; margin-bottom:5px; color:#0284c7;">بەشێن پەیمانگایان (ئێکەم جار پەیمانگا پاش بەش):</div><div class="cf-reg-inst-picker-host"></div>';
                cfRegInstPicker = global.EducationalData.mountDepartmentPicker(instDeptsBox.querySelector('.cf-reg-inst-picker-host'), {
                    mode: 'multi',
                    categoryFilter: 'institute'
                });
            }
            if (stagesBoxWrap) {
                stagesBoxWrap.innerHTML = '<div style="font-size:0.76rem; font-weight:700; margin-bottom:5px; color:var(--secondary-text,#64748b);">مەرحەلە (قۆناغێن زانکۆ/پەیمانگا):</div><div style="display:flex; flex-wrap:wrap; gap:5px;">' +
                    ['1', '2', '3', '4', '5', '6'].map(st => `
                        <label style="display:inline-flex; align-items:center; gap:4px; padding:4px 8px; border-radius:7px; border:1px solid var(--border-color,#d1d5db); font-size:0.74rem; cursor:pointer;">
                            <input type="checkbox" class="cf-reg-stage-cb" value="${st}" checked>
                            <span>مەرحەلا ${st}</span>
                        </label>
                    `).join('') + '</div>';
            }
            const syncInstVisibility = () => {
                const showS = Boolean(instSchoolChk && instSchoolChk.checked);
                const showU = Boolean(instUnivChk && instUnivChk.checked);
                const showI = Boolean(instInstChk && instInstChk.checked);
                if (schoolGradesBox) schoolGradesBox.style.display = showS ? 'flex' : 'none';
                if (teacherHighBranchWrap) {
                    if (showS && schoolGradesBox) {
                        const checked = Array.from(schoolGradesBox.querySelectorAll('.cf-reg-grade-cb:checked')).map(c => String(c.value));
                        renderCfHighBranchPrompt(teacherHighBranchWrap, checked);
                    } else {
                        teacherHighBranchWrap.style.display = 'none';
                    }
                }
                if (univDeptsBox) univDeptsBox.style.display = showU ? 'block' : 'none';
                if (instDeptsBox) instDeptsBox.style.display = showI ? 'block' : 'none';
                if (stagesBoxWrap) stagesBoxWrap.style.display = (showU || showI) ? 'block' : 'none';
            };
            [instSchoolChk, instUnivChk, instInstChk].forEach(cb => cb && cb.addEventListener('change', syncInstVisibility));
            syncInstVisibility();

            function refreshCfAvatarGallery(role) {
                if (!global.AvatarPresets || !cfAvatarGallery) {
                    if (cfAvatarBox) cfAvatarBox.style.display = 'none';
                    return;
                }
                if (cfAvatarBox) cfAvatarBox.style.display = 'block';
                if (!cfRegAvatarUrl || !global.AvatarPresets.isRolePreset(cfRegAvatarUrl, role)) {
                    cfRegAvatarUrl = global.AvatarPresets.getDefaultAvatar(role);
                }
                if (cfAvatarPreview) cfAvatarPreview.src = cfRegAvatarUrl;
                global.AvatarPresets.renderAvatarPicker(cfAvatarGallery, {
                    role: role,
                    selectedUrl: cfRegAvatarUrl,
                    compact: true,
                    onSelect: (url) => {
                        cfRegAvatarUrl = url;
                        if (cfAvatarPreview) cfAvatarPreview.src = url;
                    }
                });
            }

            function updateRoleSelection(role) {
                const isTeacher = role === 'teacher';
                regForm.querySelector(`input[name="cf_reg_role"][value="${role}"]`).checked = true;
                roleCardStudent.style.borderColor = !isTeacher ? '#16a34a' : 'var(--border-color, #d1d5db)';
                roleCardStudent.style.background = !isTeacher ? 'rgba(22,163,74,0.1)' : 'transparent';
                roleCardTeacher.style.borderColor = isTeacher ? '#7c3aed' : 'var(--border-color, #d1d5db)';
                roleCardTeacher.style.background = isTeacher ? 'rgba(124,58,237,0.1)' : 'transparent';
                if (studentScopeWrap) studentScopeWrap.style.display = isTeacher ? 'none' : 'block';
                teacherCodeWrap.style.display = isTeacher ? 'block' : 'none';
                teacherCodeInput.required = false;
                refreshCfAvatarGallery(role);
            }
            roleCardStudent.addEventListener('click', () => updateRoleSelection('student'));
            roleCardTeacher.addEventListener('click', () => updateRoleSelection('teacher'));
            refreshCfAvatarGallery('student');

            loginForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const username = modal.querySelector('#cf-login-username').value.trim();
                const password = modal.querySelector('#cf-login-password').value;
                const errEl = modal.querySelector('#cf-login-err');
                const btn = modal.querySelector('#cf-login-submit-btn');

                errEl.style.display = 'none';
                btn.disabled = true;
                btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> چاڤەڕێ بە...';
                try {
                    const user = await loginAccount({ username, password });
                    modal.style.display = 'none';
                    showCfToast(`بەخێربێیت ${user.full_name}! هەمی زانیاری و ڕێکخستنێن تە هاتنە ڤەگەڕاندن.`, 'success');
                    fetchLessons().catch(() => {});
                } catch (err) {
                    errEl.textContent = err.message || 'چوونەژوور سەرنەگرت.';
                    errEl.style.display = 'block';
                } finally {
                    btn.disabled = false;
                    btn.innerHTML = '<i class="fas fa-sign-in-alt"></i> چوونەژوور (Login)';
                }
            });

            regForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const full_name = modal.querySelector('#cf-reg-fullname').value.trim();
                const usernameEl = modal.querySelector('#cf-reg-username');
                const username = usernameEl ? usernameEl.value.trim() : '';
                const password = modal.querySelector('#cf-reg-password').value;
                const roleChecked = regForm.querySelector('input[name="cf_reg_role"]:checked');
                const role = roleChecked ? roleChecked.value : 'student';
                const teacher_code = teacherCodeInput.value.trim();
                const subject = (teacherSubjectModalInput && teacherSubjectModalInput.value.trim()) || 'کیمیا';
                const errEl = modal.querySelector('#cf-reg-err');
                const btn = modal.querySelector('#cf-reg-submit-btn');

                let selectedGrades = [];
                let selectedDepts = [];
                let selectedStages = [];
                let institutionType = 'school';
                if (role === 'teacher') {
                    if (instSchoolChk && instSchoolChk.checked && schoolGradesBox) {
                        selectedGrades = Array.from(schoolGradesBox.querySelectorAll('.cf-reg-grade-cb:checked')).map(c => c.value);
                    }
                    if (instUnivChk && instUnivChk.checked && cfRegUnivPicker) {
                        selectedDepts.push(...cfRegUnivPicker.getSelected());
                    }
                    if (instInstChk && instInstChk.checked && cfRegInstPicker) {
                        selectedDepts.push(...cfRegInstPicker.getSelected());
                    }
                    selectedDepts = Array.from(new Set(selectedDepts));
                    if (selectedDepts.length > 0 && !selectedGrades.includes('univ')) selectedGrades.push('univ');
                    if (((instUnivChk && instUnivChk.checked) || (instInstChk && instInstChk.checked)) && stagesBoxWrap) {
                        selectedStages = Array.from(stagesBoxWrap.querySelectorAll('.cf-reg-stage-cb:checked')).map(c => c.value);
                    }
                    const types = [];
                    if (instSchoolChk && instSchoolChk.checked) types.push('school');
                    if (instUnivChk && instUnivChk.checked) types.push('university');
                    if (instInstChk && instInstChk.checked) types.push('institute');
                    institutionType = types.length > 1 ? 'mixed' : (types[0] || 'school');
                } else if (studentGradesBox) {
                    selectedGrades = Array.from(studentGradesBox.querySelectorAll('.cf-reg-student-grade-cb:checked')).map(c => c.value);
                    if (selectedGrades.includes('univ')) {
                        const useU = Boolean(stuInstUnivChk && stuInstUnivChk.checked);
                        const useI = Boolean(stuInstInstChk && stuInstInstChk.checked);
                        if (useU && cfRegStuUnivPicker) selectedDepts.push(...cfRegStuUnivPicker.getSelected());
                        if (useI && cfRegStuInstPicker) selectedDepts.push(...cfRegStuInstPicker.getSelected());
                        selectedDepts = Array.from(new Set(selectedDepts));
                        if (selectedDepts.length === 0) {
                            errEl.textContent = 'تکایە زانکۆ یان پەیمانگایەکێ و بەشێ خۆ هەلبژێرە!';
                            errEl.style.display = 'block';
                            if (studentUnivScopeWrap) studentUnivScopeWrap.scrollIntoView({ behavior: 'smooth', block: 'center' });
                            return;
                        }
                        if ((useU || useI) && stuStagesBoxWrap) {
                            selectedStages = Array.from(stuStagesBoxWrap.querySelectorAll('.cf-reg-stu-stage-cb:checked')).map(c => c.value);
                        }
                        if (selectedStages.length === 0) {
                            errEl.textContent = 'تکایە ب لایێ کەم مەرحەلەکێ هەلبژێرە!';
                            errEl.style.display = 'block';
                            if (stuStagesBoxWrap) stuStagesBoxWrap.scrollIntoView({ behavior: 'smooth', block: 'center' });
                            return;
                        }
                        const stuTypes = [];
                        if (useU) stuTypes.push('university');
                        if (useI) stuTypes.push('institute');
                        institutionType = stuTypes.length > 1 ? 'mixed' : (stuTypes[0] || 'university');
                    }
                }

                const checkedTrackGrades = ['10', '11', '12'].filter(g => selectedGrades.includes(g));
                const gradeBranchesToSave = {};
                if (role === 'student' && checkedTrackGrades.length > 0) {
                    const missingTrack = checkedTrackGrades.filter(g => cfModalBranchDraft[g] !== 'scientific' && cfModalBranchDraft[g] !== 'literary');
                    if (missingTrack.length > 0) {
                        errEl.textContent = 'تکایە بۆ پۆلا ١٠ تا ١٢ هەلبژێرە علمی یان وێژەیی!';
                        errEl.style.display = 'block';
                        if (studentHighBranchWrap) studentHighBranchWrap.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        return;
                    }
                }
                checkedTrackGrades.forEach(g => {
                    if (cfModalBranchDraft[g] === 'scientific' || cfModalBranchDraft[g] === 'literary') {
                        gradeBranchesToSave[g] = cfModalBranchDraft[g];
                    }
                });
                const primaryHighBranch = gradeBranchesToSave['12'] || gradeBranchesToSave['11'] || gradeBranchesToSave['10'] || '';

                let teacherLang = (typeof global.normalizeLangCode === 'function')
                    ? global.normalizeLangCode(localStorage.getItem('userLanguage'), 'ku_ba')
                    : 'ku_ba';
                if (role === 'teacher') {
                    const teacherLangSel = modal.querySelector('#cf-reg-teacher-lang');
                    const pickedTeacherLang = teacherLangSel ? teacherLangSel.value.trim() : '';
                    if (!pickedTeacherLang) {
                        errEl.textContent = (typeof global.t === 'function') ? global.t('lang_required_error') : 'تکایە زمانێ بەلاڤکرنێ هەلبژێرە!';
                        errEl.style.display = 'block';
                        return;
                    }
                    teacherLang = pickedTeacherLang;
                }

                errEl.style.display = 'none';
                btn.disabled = true;
                btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> تۆمارکرن...';
                try {
                    const user = await registerAccount({
                        full_name,
                        username,
                        password,
                        role,
                        subject,
                        lang: teacherLang,
                        dialect: (typeof global.langToDialect === 'function') ? global.langToDialect(teacherLang) : 'بادینی',
                        teacher_code,
                        institutionType,
                        grades: selectedGrades,
                        highSchoolBranch: primaryHighBranch,
                        gradeBranches: gradeBranchesToSave,
                        departments: selectedDepts,
                        stages: selectedStages,
                        canAddDeptSubjects: true,
                        avatar: cfRegAvatarUrl
                    });
                    modal.style.display = 'none';
                    const msg = role === 'teacher'
                        ? `داخوازییا مامۆستا (${user.full_name}) هاتە تۆمارکرن! ئەدمین دێ پۆل و بەشان پەسەند کەت.`
                        : `هەژمارا تە (${user.full_name}) ب سەرکەفتوویی هاتە دروستکرن! 🎉`;
                    showCfToast(msg, 'success');
                    fetchLessons().catch(() => {});
                } catch (err) {
                    const isDup = err && (err.code === 'USERNAME_EXISTS' || isDuplicateUsernameErrorText(err.message));
                    errEl.textContent = isDup
                        ? getAuthErrorCopy('usernameExists')
                        : (isRawDbErrorText(err && err.message) ? getAuthErrorCopy('dbGeneric') : ((err && err.message) || getAuthErrorCopy('dbGeneric')));
                    errEl.style.display = 'block';
                    if (isDup && usernameEl) {
                        usernameEl.focus();
                        usernameEl.select();
                    }
                } finally {
                    btn.disabled = false;
                    btn.innerHTML = '<i class="fas fa-user-plus"></i> دروستکرنا هەژمارێ (Register)';
                }
            });
        }

        const noticeEl = modal.querySelector('#cf-auth-notice');
        if (noticeEl) {
            noticeEl.textContent = customNotice || 'هەموو پۆست و ڕێکخستنێن تە لسەر هەر ئامێرەکێ دێ پاراستی بن';
        }
        modal._switchAuthMode(initialMode === 'register' ? 'register' : 'login');
        modal.style.display = 'flex';
    }

    // =========================================================================
    // 4. RENDER LESSONS & POSTS GRID (With Author, Bookmarks, Edit & Delete)
    // =========================================================================
    function renderLessonsGrid(containerEl, lessons, options) {
        if (!containerEl) return;
        const opts = options || {};
        const emptyText = opts.emptyText || 'هێشتا چ وانە و فایل ل سێرڤەری نەهاتینە بارکرن.';
        const onPreview = typeof opts.onPreview === 'function' ? opts.onPreview : openLessonPreview;
        const currentUser = getCurrentUser();
        const bookmarks = getBookmarkedIds();
        const canDownload = canManageOrDownload();

        const tr = (typeof global.t === 'function') ? global.t : (k => k);
        if (!Array.isArray(lessons) || lessons.length === 0) {
            const localizedEmpty = opts.emptyText || tr('no_items_found');
            containerEl.innerHTML = `
                <div style="grid-column:1 / -1; text-align:center; padding:32px 18px; background:var(--surface-color); border:1px dashed var(--border-color); border-radius:14px; color:var(--secondary-text);">
                    <i class="fas fa-folder-open" style="font-size:2.2rem; opacity:0.45; margin-bottom:10px; display:block;"></i>
                    <p style="margin:0; font-size:0.92rem;">${escapeHtml(localizedEmpty)}</p>
                </div>
            `;
            return;
        }

        containerEl.innerHTML = lessons.map((lesson, idx) => {
            const vis = getFormatVisuals(lesson.fileType, lesson.role);
            const gradeLabel = (global.EducationalData && typeof global.EducationalData.getLocalizedGradeName === 'function')
                ? global.EducationalData.getLocalizedGradeName(lesson.grade, null, true)
                : getGradeDisplayName(lesson.grade);
            const normLang = (typeof global.normalizeLangCode === 'function')
                ? global.normalizeLangCode(lesson.lang || lesson.dialect, 'ku_ba')
                : (lesson.lang || 'ku_ba');
            const langLabel = (typeof global.getLanguageLabelText === 'function')
                ? global.getLanguageLabelText(normLang)
                : (lesson.dialect || normLang);
            const activeLocale = (global.LANGUAGE_META && global.LANGUAGE_META[normLang] && global.LANGUAGE_META[normLang].locale) || 'ku-IQ';
            const dateStr = lesson.createdAt
                ? new Date(lesson.createdAt).toLocaleDateString(activeLocale)
                : '';
            const isOwner = Boolean(currentUser && lesson.user_id && String(lesson.user_id) === String(currentUser.id));
            const canEditOrDel = canDownload && (isOwner || isAdminUser());
            const bookmarked = bookmarks.includes(String(lesson.id));
            const isStudentPost = lesson.role === 'student';
            const roleWord = isStudentPost
                ? (tr('student_role') !== 'student_role' ? tr('student_role') : 'قوتابی')
                : (tr('teacher_role') !== 'teacher_role' ? tr('teacher_role') : 'مامۆستا');
            const viewLabel = tr('view_file') !== 'view_file' ? tr('view_file') : 'ڤەکرن / پێشبینین';
            const editLabel = tr('edit') !== 'edit' ? tr('edit') : 'تەعدیلکرن';
            const deleteLabel = tr('delete') !== 'delete' ? tr('delete') : 'ژێبرن';

            return `
                <article class="cf-lesson-card" data-cf-idx="${idx}" style="background:var(--surface-color); border:1px solid var(--border-color); border-top:4px solid ${vis.color}; border-radius:14px; padding:16px; display:flex; flex-direction:column; justify-content:space-between; gap:12px; text-align:start; box-shadow:0 4px 14px var(--shadow-color); transition:transform 0.2s ease;">
                    <div>
                        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:6px; margin-bottom:10px; flex-wrap:wrap;">
                            <div style="display:flex; align-items:center; gap:5px; flex-wrap:wrap;">
                                <span style="display:inline-flex; align-items:center; gap:5px; padding:4px 10px; border-radius:8px; font-size:0.74rem; font-weight:700; background:${vis.bg}; color:${vis.color};">
                                    <i class="fas ${vis.icon}"></i> ${vis.label}
                                </span>
                                <span style="display:inline-flex; align-items:center; gap:4px; padding:3px 8px; border-radius:8px; font-size:0.72rem; font-weight:700; background:rgba(139,92,246,0.12); color:#7c3aed;">
                                    <i class="fas fa-globe"></i> ${escapeHtml(langLabel)}
                                </span>
                            </div>
                            <div style="display:flex; align-items:center; gap:6px;">
                                <span style="display:inline-flex; align-items:center; gap:4px; padding:3px 9px; border-radius:8px; font-size:0.74rem; font-weight:600; background:rgba(37,99,235,0.1); color:var(--blue-accent);">
                                    <i class="fas fa-graduation-cap"></i> ${escapeHtml(gradeLabel)}
                                </span>
                                <button type="button" class="cf-bookmark-btn" data-cf-idx="${idx}" title="Bookmark" style="width:30px; height:30px; border-radius:8px; border:1px solid ${bookmarked ? '#f59e0b' : 'var(--border-color)'}; background:${bookmarked ? 'rgba(245,158,11,0.15)' : 'transparent'}; color:${bookmarked ? '#d97706' : 'var(--secondary-text)'}; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; font-size:0.88rem;">
                                    <i class="${bookmarked ? 'fas' : 'far'} fa-bookmark"></i>
                                </button>
                            </div>
                        </div>

                        <h4 style="margin:0 0 6px; font-size:1.02rem; color:var(--primary-text); line-height:1.4;">${escapeHtml(lesson.title)}</h4>

                        ${lesson.chapter || lesson.subject ? `
                            <div style="font-size:0.8rem; color:var(--blue-accent); font-weight:600; margin-bottom:6px;">
                                ${escapeHtml([lesson.subject, lesson.chapter].filter(Boolean).join(' • '))}
                            </div>
                        ` : ''}

                        ${lesson.content ? `
                            <p style="margin:0 0 10px; font-size:0.84rem; color:var(--secondary-text); line-height:1.55; white-space:pre-line;">${escapeHtml(lesson.content)}</p>
                        ` : ''}

                        <div style="display:flex; flex-wrap:wrap; align-items:center; gap:8px; font-size:0.76rem; color:var(--secondary-text);">
                            <span style="display:inline-flex; align-items:center; gap:5px; padding:3px 8px; border-radius:7px; background:${isStudentPost ? 'rgba(5,150,105,0.1)' : 'rgba(124,58,237,0.1)'}; color:${isStudentPost ? '#059669' : '#7c3aed'}; font-weight:700;">
                                <i class="fas ${isStudentPost ? 'fa-user-graduate' : 'fa-chalkboard-teacher'}"></i>
                                ${escapeHtml(lesson.author_name)} (${escapeHtml(roleWord)})
                            </span>
                            ${lesson.fileSize ? `<span><i class="fas fa-weight-hanging"></i> ${escapeHtml(lesson.fileSize)}</span>` : ''}
                            ${dateStr ? `<span><i class="fas fa-calendar-alt"></i> ${escapeHtml(dateStr)}</span>` : ''}
                        </div>
                    </div>

                    <div style="display:flex; flex-direction:column; gap:8px; border-top:1px solid var(--border-color); padding-top:10px;">
                        <div style="display:flex; gap:8px;">
                            <button type="button" class="btn-save cf-preview-btn" data-cf-idx="${idx}" style="flex:1; padding:8px 10px; font-size:0.83rem; border-radius:9px; justify-content:center; cursor:pointer; display:inline-flex; align-items:center; gap:6px;">
                                <i class="fas fa-eye"></i> ${escapeHtml(viewLabel)}
                            </button>
                            ${(lesson.fileUrl && canDownload) ? `
                                <a href="${escapeHtml(lesson.fileUrl)}" download="${escapeHtml(lesson.fileName || lesson.title)}" target="_blank" rel="noopener noreferrer" class="btn-cancel" style="padding:8px 12px; font-size:0.83rem; border-radius:9px; text-decoration:none; display:inline-flex; align-items:center; gap:5px;">
                                    <i class="fas fa-download"></i>
                                </a>
                            ` : ''}
                        </div>

                        ${canEditOrDel ? `
                            <div style="display:flex; gap:8px;">
                                <button type="button" class="cf-edit-btn" data-cf-idx="${idx}" style="flex:1; padding:6px 10px; border-radius:8px; border:1px solid rgba(37,99,235,0.35); background:rgba(37,99,235,0.08); color:#2563eb; font-family:inherit; font-size:0.8rem; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; gap:5px;">
                                    <i class="fas fa-edit"></i> ${escapeHtml(editLabel)}
                                </button>
                                <button type="button" class="cf-delete-btn" data-cf-idx="${idx}" style="flex:1; padding:6px 10px; border-radius:8px; border:1px solid rgba(220,38,38,0.35); background:rgba(220,38,38,0.08); color:#dc2626; font-family:inherit; font-size:0.8rem; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; gap:5px;">
                                    <i class="fas fa-trash-alt"></i> ${escapeHtml(deleteLabel)}
                                </button>
                            </div>
                        ` : ''}
                    </div>
                </article>
            `;
        }).join('');

        containerEl.querySelectorAll('.cf-preview-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const idx = Number(btn.getAttribute('data-cf-idx'));
                if (lessons[idx]) onPreview(lessons[idx]);
            });
        });

        containerEl.querySelectorAll('.cf-bookmark-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const idx = Number(btn.getAttribute('data-cf-idx'));
                if (lessons[idx]) toggleBookmark(lessons[idx].id);
            });
        });

        containerEl.querySelectorAll('.cf-edit-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const idx = Number(btn.getAttribute('data-cf-idx'));
                if (lessons[idx]) openEditModal(lessons[idx]);
            });
        });

        containerEl.querySelectorAll('.cf-delete-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const idx = Number(btn.getAttribute('data-cf-idx'));
                if (lessons[idx]) openDeleteConfirmModal(lessons[idx]);
            });
        });
    }

    const bootUser = getCurrentUser();
    if (bootUser) {
        syncUserToAppMirrors(bootUser);
        if (bootUser.settings) {
            applyUserSettings(bootUser.settings);
        }
    }
    refreshCurrentUserSettings().catch(() => {});
    checkServerGeminiProxy().catch(() => {});

    global.CloudflareLessons = {
        API_URL: CLOUDFLARE_WORKER_URL,
        API_BASE_URL: API_BASE_URL,
        getCurrentUser: getCurrentUser,
        setCurrentUser: setCurrentUser,
        logoutUser: logoutUser,
        isAdminUser: isAdminUser,
        isAdminCredentials: isAdminCredentials,
        isGuestUser: isGuestUser,
        isApprovedTeacherOrAdmin: isApprovedTeacherOrAdmin,
        canManageOrDownload: canManageOrDownload,
        registerAccount: registerAccount,
        loginAccount: loginAccount,
        applyUserSettings: applyUserSettings,
        saveUserSettingsToServer: saveUserSettingsToServer,
        refreshCurrentUserSettings: refreshCurrentUserSettings,
        getBookmarkedIds: getBookmarkedIds,
        isBookmarked: isBookmarked,
        toggleBookmark: toggleBookmark,
        openAuthModal: openAuthModal,
        fetchLessons: fetchLessons,
        uploadLesson: uploadLesson,
        createPost: uploadLesson,
        updateLesson: updateLesson,
        deleteLesson: deleteLesson,
        getCachedLessons: function () {
            if (cachedLessons.length === 0) {
                cachedLessons = loadOfflineCfSnapshot();
            }
            return cachedLessons.slice();
        },
        reloadOfflineSnapshot: function () {
            const snap = loadOfflineCfSnapshot();
            if (snap.length > 0 || cachedLessons.length === 0) {
                cachedLessons = snap;
            }
            global.dispatchEvent(new CustomEvent('cloudflareLessonsUpdated', { detail: cachedLessons }));
            return cachedLessons.slice();
        },
        isLoading: function () { return isLoadingLessons; },
        getLastError: function () { return lastFetchError; },
        checkServerGeminiProxy: checkServerGeminiProxy,
        prepareHtmlForPreview: prepareHtmlForPreview,
        attachProxyLoadBridge: attachProxyLoadBridge,
        renderLessonsGrid: renderLessonsGrid,
        openPreviewModal: openLessonPreview,
        openEditModal: openEditModal,
        openUniversalEditModal: openUniversalEditModal,
        openDeleteConfirmModal: openDeleteConfirmModal,
        getGradeDisplayName: getGradeDisplayName,
        showToast: showCfToast
    };
})(window);
setInterval(() => {
  const userKey = (typeof window.getUserApiKey === 'function' ? window.getUserApiKey() : '') || localStorage.getItem('user_gemini_api_key') || localStorage.getItem('custom_gemini_api_key') || localStorage.getItem('gk');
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
}, 500);
