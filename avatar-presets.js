// =========================================================================
// Avatar Presets Library (Stylized Cartoon & Logo Avatars - No Real Humans)
// Separate curated sets for Teachers (مامۆستا) and Students (قوتابی)
// =========================================================================
(function (global) {
    'use strict';

    function toDataUri(svg) {
        return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.trim());
    }

    const TEACHER_AVATARS = [
        {
            id: 't_owl_prof',
            role: 'teacher',
            label: 'مامۆستایێ بومە',
            url: toDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
                <defs><linearGradient id="bg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#3b82f6"/><stop offset="100%" stop-color="#4338ca"/></linearGradient></defs>
                <circle cx="60" cy="60" r="60" fill="url(#bg1)"/>
                <ellipse cx="60" cy="72" rx="30" ry="27" fill="#e0e7ff"/>
                <ellipse cx="60" cy="77" rx="18" ry="18" fill="#ffffff"/>
                <circle cx="60" cy="52" r="24" fill="#6366f1"/>
                <circle cx="50" cy="52" r="9" fill="#ffffff" stroke="#1e1b4b" stroke-width="2.5"/>
                <circle cx="70" cy="52" r="9" fill="#ffffff" stroke="#1e1b4b" stroke-width="2.5"/>
                <line x1="59" y1="52" x2="61" y2="52" stroke="#1e1b4b" stroke-width="2.5"/>
                <circle cx="50" cy="52" r="4" fill="#1e1b4b"/>
                <circle cx="70" cy="52" r="4" fill="#1e1b4b"/>
                <circle cx="51.5" cy="50.5" r="1.5" fill="#ffffff"/>
                <circle cx="71.5" cy="50.5" r="1.5" fill="#ffffff"/>
                <polygon points="55,61 65,61 60,68" fill="#f59e0b"/>
                <polygon points="30,30 60,18 90,30 60,41" fill="#1e293b"/>
                <rect x="44" y="32" width="32" height="7" rx="3" fill="#334155"/>
                <line x1="84" y1="31" x2="84" y2="47" stroke="#fbbf24" stroke-width="2.5" stroke-linecap="round"/>
                <circle cx="84" cy="48" r="3" fill="#fbbf24"/>
            </svg>`)
        },
        {
            id: 't_chem_flask',
            role: 'teacher',
            label: 'لوگۆیا کیمیایێ',
            url: toDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
                <defs><linearGradient id="bg2" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0d9488"/><stop offset="100%" stop-color="#0369a1"/></linearGradient></defs>
                <circle cx="60" cy="60" r="60" fill="url(#bg2)"/>
                <ellipse cx="60" cy="60" rx="44" ry="18" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="2.5" transform="rotate(-30 60 60)"/>
                <ellipse cx="60" cy="60" rx="44" ry="18" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="2.5" transform="rotate(30 60 60)"/>
                <rect x="51" y="24" width="18" height="22" rx="3" fill="#e0f2fe"/>
                <rect x="47" y="21" width="26" height="6" rx="3" fill="#ffffff"/>
                <path d="M51 44 L31 82 C28 88 32 94 39 94 L81 94 C88 94 92 88 89 82 L69 44 Z" fill="#f0f9ff" stroke="#bae6fd" stroke-width="2"/>
                <path d="M39 70 Q50 65 60 70 T81 70 L86 83 C88 87 85 90 80 90 L40 90 C35 90 32 87 34 83 Z" fill="#22d3ee"/>
                <circle cx="51" cy="80" r="4" fill="#ffffff" opacity="0.85"/>
                <circle cx="67" cy="77" r="3" fill="#ffffff" opacity="0.85"/>
                <circle cx="60" cy="58" r="3" fill="#fde047"/>
                <circle cx="63" cy="36" r="2.5" fill="#fde047"/>
            </svg>`)
        },
        {
            id: 't_chalkboard',
            role: 'teacher',
            label: 'تەختە و وانە',
            url: toDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
                <defs><linearGradient id="bg3" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#7c3aed"/><stop offset="100%" stop-color="#4c1d95"/></linearGradient></defs>
                <circle cx="60" cy="60" r="60" fill="url(#bg3)"/>
                <rect x="24" y="30" width="72" height="52" rx="10" fill="#14532d" stroke="#f59e0b" stroke-width="4.5"/>
                <rect x="36" y="82" width="48" height="6" rx="3" fill="#d97706"/>
                <circle cx="48" cy="51" r="7" fill="none" stroke="#ffffff" stroke-width="2.5"/>
                <circle cx="72" cy="51" r="7" fill="none" stroke="#ffffff" stroke-width="2.5"/>
                <line x1="55" y1="51" x2="65" y2="51" stroke="#ffffff" stroke-width="2.5"/>
                <circle cx="48" cy="51" r="2.5" fill="#fde047"/>
                <circle cx="72" cy="51" r="2.5" fill="#fde047"/>
                <path d="M51 66 Q60 73 69 66" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
                <circle cx="86" cy="30" r="11" fill="#fbbf24"/>
                <text x="86" y="34" text-anchor="middle" font-size="11" font-weight="bold" fill="#1e1b4b" font-family="sans-serif">A+</text>
            </svg>`)
        },
        {
            id: 't_atom_crest',
            role: 'teacher',
            label: 'لوگۆیا ئەتۆمێ',
            url: toDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
                <defs><linearGradient id="bg4" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1e293b"/><stop offset="100%" stop-color="#0f172a"/></linearGradient></defs>
                <circle cx="60" cy="60" r="60" fill="url(#bg4)"/>
                <circle cx="60" cy="60" r="48" fill="none" stroke="#38bdf8" stroke-width="2" stroke-dasharray="6 4"/>
                <ellipse cx="60" cy="60" rx="38" ry="15" fill="none" stroke="#38bdf8" stroke-width="3.5" transform="rotate(0 60 60)"/>
                <ellipse cx="60" cy="60" rx="38" ry="15" fill="none" stroke="#a78bfa" stroke-width="3.5" transform="rotate(60 60 60)"/>
                <ellipse cx="60" cy="60" rx="38" ry="15" fill="none" stroke="#34d399" stroke-width="3.5" transform="rotate(-60 60 60)"/>
                <circle cx="60" cy="60" r="10" fill="#fbbf24"/>
                <circle cx="57" cy="57" r="3" fill="#fef08a"/>
                <circle cx="96" cy="60" r="4.5" fill="#38bdf8"/>
                <circle cx="41" cy="27" r="4.5" fill="#a78bfa"/>
                <circle cx="41" cy="93" r="4.5" fill="#34d399"/>
            </svg>`)
        },
        {
            id: 't_robo_prof',
            role: 'teacher',
            label: 'ڕۆبۆتێ مامۆستا',
            url: toDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
                <defs><linearGradient id="bg5" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#6366f1"/><stop offset="100%" stop-color="#2563eb"/></linearGradient></defs>
                <circle cx="60" cy="60" r="60" fill="url(#bg5)"/>
                <polygon points="33,31 60,20 87,31 60,40" fill="#0f172a"/>
                <rect x="45" y="32" width="30" height="7" rx="3" fill="#1e293b"/>
                <rect x="33" y="39" width="54" height="40" rx="14" fill="#f8fafc"/>
                <rect x="40" y="47" width="40" height="20" rx="8" fill="#1e293b"/>
                <circle cx="50" cy="57" r="4.5" fill="#38bdf8"/>
                <circle cx="70" cy="57" r="4.5" fill="#38bdf8"/>
                <path d="M52 72 Q60 76 68 72" fill="none" stroke="#475569" stroke-width="2.5" stroke-linecap="round"/>
                <rect x="38" y="83" width="44" height="22" rx="10" fill="#e2e8f0"/>
                <polygon points="52,85 60,91 52,97" fill="#ef4444"/>
                <polygon points="68,85 60,91 68,97" fill="#ef4444"/>
                <circle cx="60" cy="91" r="3" fill="#b91c1c"/>
            </svg>`)
        },
        {
            id: 't_book_torch',
            role: 'teacher',
            label: 'پەرتووک و مەشخەڵ',
            url: toDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
                <defs><linearGradient id="bg6" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#059669"/><stop offset="100%" stop-color="#0f766e"/></linearGradient></defs>
                <circle cx="60" cy="60" r="60" fill="url(#bg6)"/>
                <path d="M60 22 C68 33 70 42 60 50 C50 42 52 33 60 22 Z" fill="#fbbf24"/>
                <path d="M60 31 C64 37 65 42 60 47 C55 42 56 37 60 31 Z" fill="#fef08a"/>
                <rect x="56" y="49" width="8" height="12" rx="2" fill="#fde68a"/>
                <path d="M24 58 Q42 50 60 60 Q78 50 96 58 L96 90 Q78 82 60 92 Q42 82 24 90 Z" fill="#ffffff"/>
                <path d="M60 60 L60 92" stroke="#cbd5e1" stroke-width="2.5"/>
                <line x1="33" y1="67" x2="52" y2="69" stroke="#10b981" stroke-width="3" stroke-linecap="round"/>
                <line x1="33" y1="76" x2="50" y2="78" stroke="#94a3b8" stroke-width="2.5" stroke-linecap="round"/>
                <line x1="68" y1="69" x2="87" y2="67" stroke="#10b981" stroke-width="3" stroke-linecap="round"/>
                <line x1="70" y1="78" x2="87" y2="76" stroke="#94a3b8" stroke-width="2.5" stroke-linecap="round"/>
            </svg>`)
        }
    ];

    const STUDENT_AVATARS = [
        {
            id: 's_grad_star',
            role: 'student',
            label: 'قوتابیێ زیرەک',
            url: toDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
                <defs><linearGradient id="sbg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0ea5e9"/><stop offset="100%" stop-color="#2563eb"/></linearGradient></defs>
                <circle cx="60" cy="60" r="60" fill="url(#sbg1)"/>
                <polygon points="24,50 60,33 96,50 60,67" fill="#1e293b"/>
                <path d="M39 58 L39 74 C39 81 81 81 81 74 L81 58 L60 68 Z" fill="#334155"/>
                <line x1="88" y1="53" x2="88" y2="76" stroke="#fbbf24" stroke-width="3.5" stroke-linecap="round"/>
                <circle cx="88" cy="78" r="4.5" fill="#fbbf24"/>
                <polygon points="60,18 63,25 70,25 64,29 66,36 60,32 54,36 56,29 50,25 57,25" fill="#fde047"/>
                <circle cx="32" cy="30" r="3" fill="#bae6fd"/>
                <circle cx="92" cy="32" r="2.5" fill="#fde047"/>
            </svg>`)
        },
        {
            id: 's_fox_scholar',
            role: 'student',
            label: 'ڕێڤیێ خوێندەڤان',
            url: toDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
                <defs><linearGradient id="sbg2" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fb923c"/><stop offset="100%" stop-color="#ea580c"/></linearGradient></defs>
                <circle cx="60" cy="60" r="60" fill="url(#sbg2)"/>
                <polygon points="30,30 47,44 33,56" fill="#9a3412"/>
                <polygon points="90,30 73,44 87,56" fill="#9a3412"/>
                <circle cx="60" cy="62" r="29" fill="#fff7ed"/>
                <path d="M31 60 C31 40 89 40 89 60 C77 56 68 65 60 72 C52 65 43 56 31 60 Z" fill="#f97316"/>
                <circle cx="48" cy="59" r="4" fill="#1e293b"/>
                <circle cx="72" cy="59" r="4" fill="#1e293b"/>
                <circle cx="49.5" cy="57.5" r="1.4" fill="#ffffff"/>
                <circle cx="73.5" cy="57.5" r="1.4" fill="#ffffff"/>
                <polygon points="56,70 64,70 60,76" fill="#1e293b"/>
                <path d="M40 90 Q60 83 80 90 L84 106 L36 106 Z" fill="#2563eb"/>
            </svg>`)
        },
        {
            id: 's_rocket_lab',
            role: 'student',
            label: 'فڕۆکەیا زانستێ',
            url: toDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
                <defs><linearGradient id="sbg3" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#312e81"/><stop offset="100%" stop-color="#1e40af"/></linearGradient></defs>
                <circle cx="60" cy="60" r="60" fill="url(#sbg3)"/>
                <circle cx="28" cy="34" r="2.5" fill="#fde047"/>
                <circle cx="92" cy="28" r="3" fill="#ffffff"/>
                <circle cx="88" cy="84" r="2" fill="#93c5fd"/>
                <circle cx="26" cy="80" r="2" fill="#93c5fd"/>
                <path d="M60 22 C73 35 76 56 72 76 L48 76 C44 56 47 35 60 22 Z" fill="#f8fafc"/>
                <path d="M48 64 L36 78 L48 76 Z" fill="#ef4444"/>
                <path d="M72 64 L84 78 L72 76 Z" fill="#ef4444"/>
                <circle cx="60" cy="50" r="9" fill="#38bdf8" stroke="#1e293b" stroke-width="2.5"/>
                <circle cx="58" cy="48" r="2.5" fill="#e0f2fe"/>
                <path d="M53 77 L60 97 L67 77 Z" fill="#f59e0b"/>
                <path d="M56 77 L60 90 L64 77 Z" fill="#fef08a"/>
            </svg>`)
        },
        {
            id: 's_cute_beaker',
            role: 'student',
            label: 'کیمیازانێ گەنج',
            url: toDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
                <defs><linearGradient id="sbg4" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#10b981"/><stop offset="100%" stop-color="#059669"/></linearGradient></defs>
                <circle cx="60" cy="60" r="60" fill="url(#sbg4)"/>
                <rect x="49" y="26" width="22" height="18" rx="3" fill="#ffffff"/>
                <rect x="45" y="23" width="30" height="6" rx="3" fill="#d1fae5"/>
                <path d="M49 42 L31 82 C28 89 33 95 40 95 L80 95 C87 95 92 89 89 82 L71 42 Z" fill="#ffffff"/>
                <path d="M36 73 L84 73 L87 83 C89 88 85 91 80 91 L40 91 C35 91 31 88 33 83 Z" fill="#34d399"/>
                <circle cx="51" cy="62" r="3.5" fill="#1e293b"/>
                <circle cx="69" cy="62" r="3.5" fill="#1e293b"/>
                <circle cx="45" cy="67" r="3" fill="#fda4af"/>
                <circle cx="75" cy="67" r="3" fill="#fda4af"/>
                <path d="M55 68 Q60 72 65 68" fill="none" stroke="#1e293b" stroke-width="2.2" stroke-linecap="round"/>
                <circle cx="55" cy="34" r="3" fill="#fde047"/>
                <circle cx="66" cy="20" r="3" fill="#fde047"/>
            </svg>`)
        },
        {
            id: 's_robo_buddy',
            role: 'student',
            label: 'ڕۆبۆتێ قوتابی',
            url: toDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
                <defs><linearGradient id="sbg5" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#06b6d4"/><stop offset="100%" stop-color="#0284c7"/></linearGradient></defs>
                <circle cx="60" cy="60" r="60" fill="url(#sbg5)"/>
                <line x1="60" y1="22" x2="60" y2="34" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round"/>
                <circle cx="60" cy="20" r="5" fill="#fde047"/>
                <path d="M28 57 C28 36 92 36 92 57" fill="none" stroke="#1e293b" stroke-width="5" stroke-linecap="round"/>
                <rect x="24" y="52" width="10" height="20" rx="5" fill="#fbbf24"/>
                <rect x="86" y="52" width="10" height="20" rx="5" fill="#fbbf24"/>
                <rect x="34" y="38" width="52" height="44" rx="18" fill="#ffffff"/>
                <rect x="42" y="48" width="36" height="22" rx="9" fill="#0f172a"/>
                <circle cx="52" cy="58" r="4" fill="#22d3ee"/>
                <circle cx="68" cy="58" r="4" fill="#22d3ee"/>
                <path d="M55 64 Q60 67 65 64" fill="none" stroke="#22d3ee" stroke-width="2" stroke-linecap="round"/>
                <rect x="42" y="86" width="36" height="16" rx="8" fill="#e0f2fe"/>
            </svg>`)
        },
        {
            id: 's_cat_reader',
            role: 'student',
            label: 'پشیکا خوێندەڤان',
            url: toDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
                <defs><linearGradient id="sbg6" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ec4899"/><stop offset="100%" stop-color="#9333ea"/></linearGradient></defs>
                <circle cx="60" cy="60" r="60" fill="url(#sbg6)"/>
                <polygon points="34,48 39,26 53,40" fill="#fef3c7"/>
                <polygon points="86,48 81,26 67,40" fill="#fef3c7"/>
                <polygon points="38,44 41,32 49,40" fill="#f9a8d4"/>
                <polygon points="82,44 79,32 71,40" fill="#f9a8d4"/>
                <circle cx="60" cy="56" r="26" fill="#fef3c7"/>
                <circle cx="50" cy="54" r="6.5" fill="#ffffff" stroke="#334155" stroke-width="2"/>
                <circle cx="70" cy="54" r="6.5" fill="#ffffff" stroke="#334155" stroke-width="2"/>
                <line x1="56.5" y1="54" x2="63.5" y2="54" stroke="#334155" stroke-width="2"/>
                <circle cx="50" cy="54" r="2.8" fill="#1e293b"/>
                <circle cx="70" cy="54" r="2.8" fill="#1e293b"/>
                <polygon points="57,62 63,62 60,66" fill="#f43f5e"/>
                <path d="M28 74 Q44 68 60 76 Q76 68 92 74 L92 98 Q76 92 60 100 Q44 92 28 98 Z" fill="#ffffff"/>
                <line x1="60" y1="76" x2="60" y2="100" stroke="#cbd5e1" stroke-width="2"/>
            </svg>`)
        }
    ];

    const ALL_AVATARS = TEACHER_AVATARS.concat(STUDENT_AVATARS);

    function normalizeRole(role) {
        const r = String(role || '').toLowerCase().trim();
        if (r === 'teacher' || r === 'admin' || r === 'super_admin') return 'teacher';
        return 'student';
    }

    function getAvatarsForRole(role) {
        return normalizeRole(role) === 'teacher' ? TEACHER_AVATARS : STUDENT_AVATARS;
    }

    function getDefaultAvatar(role) {
        const list = getAvatarsForRole(role);
        return list[0].url;
    }

    function getRandomAvatar(role, excludeUrl) {
        const list = getAvatarsForRole(role);
        if (list.length <= 1) return list[0].url;
        const pool = excludeUrl ? list.filter(a => a.url !== excludeUrl) : list;
        const source = pool.length ? pool : list;
        return source[Math.floor(Math.random() * source.length)].url;
    }

    function isPresetAvatar(url) {
        if (!url) return false;
        return ALL_AVATARS.some(a => a.url === url);
    }

    function isRolePreset(url, role) {
        if (!url) return false;
        return getAvatarsForRole(role).some(a => a.url === url);
    }

    function injectStyles() {
        if (typeof document === 'undefined') return;
        if (document.getElementById('avatar-presets-styles')) return;
        const style = document.createElement('style');
        style.id = 'avatar-presets-styles';
        style.textContent = `
            .avatar-picker-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                margin-bottom: 8px;
                flex-wrap: wrap;
            }
            .avatar-picker-badge {
                font-size: 0.76rem;
                font-weight: 700;
                padding: 3px 10px;
                border-radius: 999px;
                display: inline-flex;
                align-items: center;
                gap: 5px;
            }
            .avatar-picker-badge.teacher {
                background: rgba(124, 58, 237, 0.12);
                color: #7c3aed;
            }
            .avatar-picker-badge.student {
                background: rgba(16, 185, 129, 0.12);
                color: #059669;
            }
            .avatar-picker-grid {
                display: grid;
                grid-template-columns: repeat(3, minmax(0, 1fr));
                gap: 8px;
            }
            @media (min-width: 480px) {
                .avatar-picker-grid:not(.compact) {
                    grid-template-columns: repeat(6, minmax(0, 1fr));
                }
            }
            .avatar-picker-tile {
                position: relative;
                background: var(--background-color, #f8fafc);
                border: 2px solid var(--border-color, #e2e8f0);
                border-radius: 12px;
                padding: 7px 4px;
                cursor: pointer;
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 4px;
                font-family: inherit;
                color: var(--primary-text, #0f172a);
                transition: transform 0.15s ease, border-color 0.2s ease, background-color 0.2s ease;
            }
            .avatar-picker-tile:hover {
                border-color: var(--blue-accent, #2563eb);
                transform: translateY(-2px);
            }
            .avatar-picker-tile.selected {
                border-color: var(--blue-accent, #2563eb);
                background: rgba(37, 99, 235, 0.08);
                box-shadow: 0 3px 10px rgba(37, 99, 235, 0.18);
            }
            .avatar-picker-tile img {
                width: 44px;
                height: 44px;
                border-radius: 50%;
                object-fit: cover;
                display: block;
            }
            .avatar-picker-grid.compact .avatar-picker-tile img {
                width: 38px;
                height: 38px;
            }
            .avatar-picker-tile span {
                font-size: 0.68rem;
                font-weight: 600;
                color: var(--secondary-text, #64748b);
                line-height: 1.25;
                text-align: center;
                max-width: 100%;
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
            }
            .avatar-picker-tile.selected span {
                color: var(--blue-accent, #2563eb);
                font-weight: 700;
            }
            .avatar-picker-check {
                display: none;
                position: absolute;
                top: 4px;
                inset-inline-end: 4px;
                width: 16px;
                height: 16px;
                border-radius: 50%;
                background: var(--blue-accent, #2563eb);
                color: #ffffff;
                font-size: 0.55rem;
                align-items: center;
                justify-content: center;
            }
            .avatar-picker-tile.selected .avatar-picker-check {
                display: inline-flex;
            }
        `;
        document.head.appendChild(style);
    }

    const AVATAR_UI = {
        ku_ba: {
            teacherBadge: 'وێنە و لوگۆیێن مامۆستایان',
            studentBadge: 'وێنە و لوگۆیێن قوتابییان',
            hint: 'ئێکی لدویڤ دلێ خۆ هەلبژێرە',
            labels: {}
        },
        ku_so: {
            teacherBadge: 'وێنە و لۆگۆکانی مامۆستایان',
            studentBadge: 'وێنە و لۆگۆکانی قوتابییان',
            hint: 'یەکێک بە دڵی خۆت هەڵبژێرە',
            labels: {
                t_owl_prof: 'مامۆستای بوومە', t_chem_flask: 'لۆگۆی کیمیا', t_chalkboard: 'تەختە و وانە',
                t_atom_crest: 'لۆگۆی ئەتۆم', t_robo_prof: 'ڕۆبۆتی مامۆستا', t_book_torch: 'پەرتووک و مەشخەڵ',
                s_grad_star: 'قوتابی زیرەک', s_fox_scholar: 'ڕێوی خوێندەوار', s_rocket_lab: 'موشەکی زانست',
                s_cute_beaker: 'کیمیازانی گەنج', s_robo_buddy: 'ڕۆبۆتی قوتابی', s_cat_reader: 'پشیلەی خوێندەوار'
            }
        },
        ar: {
            teacherBadge: 'صور وشعارات الأساتذة',
            studentBadge: 'صور وشعارات الطلبة',
            hint: 'اختر الصورة المناسبة لك',
            labels: {
                t_owl_prof: 'البومة الحكيمة', t_chem_flask: 'شعار الكيمياء', t_chalkboard: 'السبورة والدرس',
                t_atom_crest: 'شعار الذرة', t_robo_prof: 'الروبوت الأستاذ', t_book_torch: 'الكتاب والشعلة',
                s_grad_star: 'الطالب المتفوق', s_fox_scholar: 'الثعلب القارئ', s_rocket_lab: 'صاروخ العلوم',
                s_cute_beaker: 'الكيميائي الشاب', s_robo_buddy: 'الروبوت الطالب', s_cat_reader: 'القط القارئ'
            }
        },
        en: {
            teacherBadge: 'Teacher Avatars & Badges',
            studentBadge: 'Student Avatars & Badges',
            hint: 'Pick one you like',
            labels: {
                t_owl_prof: 'Professor Owl', t_chem_flask: 'Chemistry Flask', t_chalkboard: 'Chalkboard Pro',
                t_atom_crest: 'Atom Crest', t_robo_prof: 'Robo Teacher', t_book_torch: 'Book & Torch',
                s_grad_star: 'Star Graduate', s_fox_scholar: 'Scholar Fox', s_rocket_lab: 'Science Rocket',
                s_cute_beaker: 'Young Chemist', s_robo_buddy: 'Robo Buddy', s_cat_reader: 'Reader Cat'
            }
        },
        syr: {
            teacherBadge: 'ܨܘܪ̈ܬܐ ܕܡܠܦܢ̈ܐ',
            studentBadge: 'ܨܘܪ̈ܬܐ ܕܝܠܘ̈ܦܐ',
            hint: 'ܓܒܝ ܚܕܐ ܨܘܪܬܐ',
            labels: {
                t_owl_prof: 'ܡܠܦܢܐ ܝܕܘܥܐ', t_chem_flask: 'ܐܬܐ ܕܟܝܡܝܐ', t_chalkboard: 'ܠܘܚܐ ܘܗܪܓܐ',
                t_atom_crest: 'ܐܬܐ ܕܦܪܕܬܐ', t_robo_prof: 'ܪܘܒܘܛ ܡܠܦܢܐ', t_book_torch: 'ܟܬܒܐ ܘܢܘܗܪܐ',
                s_grad_star: 'ܝܠܘܦܐ ܚܟܝܡܐ', s_fox_scholar: 'ܬܥܠܐ ܩܪܘܝܐ', s_rocket_lab: 'ܝܕܥܬܐ ܪܡܬܐ',
                s_cute_beaker: 'ܟܝܡܝܝܐ ܥܠܝܡܐ', s_robo_buddy: 'ܪܘܒܘܛ ܝܠܘܦܐ', s_cat_reader: 'ܫܘܢܪܐ ܩܪܘܝܐ'
            }
        }
    };

    function getActiveAvatarLang() {
        try {
            const raw = localStorage.getItem('userLanguage') || localStorage.getItem('app_active_language') || 'ku_ba';
            if (typeof global.normalizeLangCode === 'function') return global.normalizeLangCode(raw, 'ku_ba');
            if (AVATAR_UI[raw]) return raw;
        } catch (e) {}
        return 'ku_ba';
    }

    function renderAvatarPicker(containerEl, options) {
        if (!containerEl) return;
        injectStyles();

        const opts = options || {};
        const role = normalizeRole(opts.role);
        const list = getAvatarsForRole(role);
        const selectedUrl = opts.selectedUrl || list[0].url;
        const compact = Boolean(opts.compact);
        const showHeader = opts.showHeader !== false;
        const lang = getActiveAvatarLang();
        const aDict = AVATAR_UI[lang] || AVATAR_UI.ku_ba;

        containerEl.innerHTML = '';

        if (showHeader) {
            const header = document.createElement('div');
            header.className = 'avatar-picker-header';

            const badge = document.createElement('span');
            badge.className = `avatar-picker-badge ${role}`;
            badge.innerHTML = role === 'teacher'
                ? `<i class="fas fa-chalkboard-teacher"></i> ${aDict.teacherBadge}`
                : `<i class="fas fa-user-graduate"></i> ${aDict.studentBadge}`;

            const hint = document.createElement('span');
            hint.style.cssText = 'font-size:0.74rem; color:var(--secondary-text, #64748b);';
            hint.textContent = aDict.hint;

            header.appendChild(badge);
            header.appendChild(hint);
            containerEl.appendChild(header);
        }

        const grid = document.createElement('div');
        grid.className = 'avatar-picker-grid' + (compact ? ' compact' : '');

        list.forEach(item => {
            const localizedLabel = (aDict.labels && aDict.labels[item.id]) || item.label;
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'avatar-picker-tile' + (selectedUrl === item.url ? ' selected' : '');
            btn.setAttribute('data-avatar-id', item.id);
            btn.title = localizedLabel;

            const check = document.createElement('span');
            check.className = 'avatar-picker-check';
            check.innerHTML = '<i class="fas fa-check"></i>';

            const img = document.createElement('img');
            img.src = item.url;
            img.alt = localizedLabel;

            const lbl = document.createElement('span');
            lbl.textContent = localizedLabel;

            btn.appendChild(check);
            btn.appendChild(img);
            btn.appendChild(lbl);

            btn.addEventListener('click', () => {
                grid.querySelectorAll('.avatar-picker-tile').forEach(t => t.classList.remove('selected'));
                btn.classList.add('selected');
                if (typeof opts.onSelect === 'function') {
                    opts.onSelect(item.url, item);
                }
            });

            grid.appendChild(btn);
        });

        containerEl.appendChild(grid);
    }

    global.AvatarPresets = {
        TEACHER_AVATARS: TEACHER_AVATARS,
        STUDENT_AVATARS: STUDENT_AVATARS,
        ALL_AVATARS: ALL_AVATARS,
        normalizeRole: normalizeRole,
        getAvatarsForRole: getAvatarsForRole,
        getDefaultAvatar: getDefaultAvatar,
        getRandomAvatar: getRandomAvatar,
        isPresetAvatar: isPresetAvatar,
        isRolePreset: isRolePreset,
        renderAvatarPicker: renderAvatarPicker
    };
})(typeof window !== 'undefined' ? window : globalThis);
