// --- START OF FILE: auth-guard.js (100% CLOUDFLARE AUTH) ---
(function() {
    const SUPER_ADMIN_EMAILS = [
        "hussein.zebary.chemistry96@gmail.com",
        "drlo96chemistry@gmail.com",
        "dr.chemistry.vip@gmail.com"
    ];
    const SUPER_ADMIN_EMAIL = "hussein.zebary.chemistry96@gmail.com";

    function isSuperAdminEmail(email) {
        if (!email) return false;
        const lower = email.trim().toLowerCase();
        return SUPER_ADMIN_EMAILS.some(e => lower === e.toLowerCase());
    }

    function isAdminSessionUnlocked() {
        try {
            if (localStorage.getItem('parwarda_admin_unlocked') === 'true') return true;
            const cfUser = JSON.parse(localStorage.getItem('parwarda_cf_user') || localStorage.getItem('parwarda_user') || 'null');
            if (cfUser && cfUser.role === 'admin') return true;
            const stored = JSON.parse(localStorage.getItem('app_logged_in_user') || 'null');
            if (stored && stored.isAdmin === true) return true;
        } catch (e) {}
        return false;
    }

    function isSuperAdmin(user) {
        if (isAdminSessionUnlocked()) return true;
        if (!user) {
            if (typeof window !== 'undefined' && window.EducationalData && window.EducationalData.isCurrentUserSuperAdmin()) {
                return true;
            }
            return false;
        }
        if (user.role === 'admin' || user.isAdmin === true) return true;
        return isSuperAdminEmail(user.email);
    }

    async function checkIsAdmin(user) {
        if (isAdminSessionUnlocked()) return true;
        const target = user || (typeof window !== 'undefined' && window.CloudflareAuth ? window.CloudflareAuth.currentUser : null);
        if (!target) return isSuperAdmin(null);
        return isSuperAdmin(target);
    }

    window.SUPER_ADMIN_EMAILS = SUPER_ADMIN_EMAILS;
    window.SUPER_ADMIN_EMAIL = SUPER_ADMIN_EMAIL;
    window.isSuperAdminEmail = isSuperAdminEmail;
    window.isAdminSessionUnlocked = isAdminSessionUnlocked;
    window.isSuperAdmin = isSuperAdmin;
    window.checkIsAdmin = checkIsAdmin;

    async function checkUserStatus(user) {
        const target = user || (typeof window !== 'undefined' && window.CloudflareAuth ? window.CloudflareAuth.currentUser : null);
        if (!target) return { status: 'guest', isAdmin: false };
        if (isSuperAdmin(target)) {
            localStorage.setItem('is_admin_mode_active', 'true');
            return { status: 'granted', isAdmin: true };
        }
        return { status: target.status === 'pending' ? 'pending' : 'granted', isAdmin: false };
    }

    window.checkUserStatus = checkUserStatus;

    // Autonomous Route Guard (Cloudflare Session)
    const protectedAdminPages = ['admin-panel.html', 'wena.html'];
    const protectedTeacherPages = ['teacher-dashboard.html'];
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';

    if (protectedAdminPages.includes(currentPage)) {
        const content = document.querySelector('body');
        if (isAdminSessionUnlocked() || (window.EducationalData && window.EducationalData.isCurrentUserSuperAdmin())) {
            document.body.classList.add('admin-mode');
            localStorage.setItem('is_admin_mode_active', 'true');
            if (content) content.style.visibility = 'visible';
        } else if (currentPage === 'admin-panel.html') {
            if (content) content.style.visibility = 'visible';
        } else {
            if (content) content.style.visibility = 'hidden';
            const checkAndReveal = async () => {
                if (window.CloudflareAuth && typeof window.CloudflareAuth.refreshMe === 'function') {
                    await window.CloudflareAuth.refreshMe();
                }
                const ok = await checkIsAdmin(window.CloudflareAuth ? window.CloudflareAuth.currentUser : null);
                if (ok) {
                    document.body.classList.add('admin-mode');
                    if (content) content.style.visibility = 'visible';
                } else {
                    window.location.replace('login.html');
                }
            };
            checkAndReveal();
        }
    } else if (protectedTeacherPages.includes(currentPage)) {
        const isAdmin = isAdminSessionUnlocked() || localStorage.getItem('is_admin_mode_active') === 'true';
        if (!isAdmin) {
            const role = localStorage.getItem('app_learn_user_role') || '';
            let cfUser = null;
            let profile = null;
            let stored = null;
            try {
                cfUser = JSON.parse(localStorage.getItem('parwarda_cf_user') || localStorage.getItem('parwarda_user') || 'null');
                profile = JSON.parse(localStorage.getItem('app_user_profile') || 'null');
                stored = JSON.parse(localStorage.getItem('app_logged_in_user') || 'null');
            } catch (e) {}

            const isGuest = role === 'guest' ||
                (profile && (profile.role === 'guest' || profile.isGuest === true)) ||
                (stored && stored.isGuest === true);
            const hasCfTeacherOrAdmin = Boolean(cfUser && (cfUser.role === 'admin' || (cfUser.role === 'teacher' && cfUser.status !== 'rejected')));
            const hasLocalTeacher = !cfUser && role === 'teacher' && Boolean(localStorage.getItem('app_learn_current_teacher'));

            if (isGuest || (!hasCfTeacherOrAdmin && !hasLocalTeacher)) {
                window.location.replace('index.html?needRole=teacher');
            }
        }
    }

    function syncAdminBodyClass() {
        if (isAdminSessionUnlocked()) {
            document.body.classList.add('admin-mode');
            localStorage.setItem('is_admin_mode_active', 'true');
        } else {
            document.body.classList.remove('admin-mode');
            localStorage.removeItem('is_admin_mode_active');
        }
    }

    syncAdminBodyClass();
    window.addEventListener('parwardaAuthChanged', syncAdminBodyClass);
})();
