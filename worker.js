export default {
async fetch(r, e) {
const u = new URL(r.url), p = u.pathname, m = r.method;
const c = {
"Access-Control-Allow-Origin": "*",
"Access-Control-Allow-Methods": "GET,HEAD,POST,PUT,DELETE,OPTIONS",
"Access-Control-Allow-Headers": "Content-Type,Authorization,Accept"
};
if (m === "OPTIONS") return new Response(null, { headers: c });
const j = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { ...c, "Content-Type": "application/json" } });
const h = async w => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(w + e.JWT_SECRET)))).map(b => b.toString(16).padStart(2, "0")).join("");
const enc = s => btoa(unescape(encodeURIComponent(s)));
const dec = s => decodeURIComponent(escape(atob(s)));
const sg = async o => { const d = JSON.stringify(o); return enc(d) + "." + (await h(d)); };
const vf = async q => {
try {
const a = q.headers.get("Authorization");
if (!a || !a.startsWith("Bearer ")) return null;
const [d, s] = a.slice(7).split(".");
if (!d || !s) return null;
const raw = dec(d);
return s === (await h(raw)) ? JSON.parse(raw) : null;
} catch { return null; }
};
const MIME_BY_EXT = {
html: "text/html; charset=utf-8",
htm: "text/html; charset=utf-8",
css: "text/css; charset=utf-8",
js: "application/javascript; charset=utf-8",
mjs: "application/javascript; charset=utf-8",
json: "application/json; charset=utf-8",
svg: "image/svg+xml",
png: "image/png",
jpg: "image/jpeg",
jpeg: "image/jpeg",
webp: "image/webp",
gif: "image/gif",
pdf: "application/pdf",
ppt: "application/vnd.ms-powerpoint",
pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
doc: "application/msword",
docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
mp4: "video/mp4",
webm: "video/webm",
mp3: "audio/mpeg",
wav: "audio/wav",
txt: "text/plain; charset=utf-8"
};
const inferMime = (nameOrKey, suppliedType = "") => {
const s = String(suppliedType || "").trim();
if (s && s !== "application/octet-stream") {
if (/^text\/html/i.test(s) && !/charset=/i.test(s)) return "text/html; charset=utf-8";
return s;
}
const clean = String(nameOrKey || "").split("?")[0].split("#")[0].toLowerCase();
const dot = clean.lastIndexOf(".");
if (dot !== -1) {
const ext = clean.slice(dot + 1);
if (MIME_BY_EXT[ext]) return MIME_BY_EXT[ext];
}
return "application/octet-stream";
};
const sanitizeLearningTool = (raw, fallback = null) => {
const obj = (raw && typeof raw === "object") ? raw : {};
const fb = (fallback && typeof fallback === "object") ? fallback : {};
const iconRaw = String(obj.icon !== undefined ? obj.icon : (fb.icon || "fa-robot")).trim();
const icon = /^fa-[a-z0-9-]+$/i.test(iconRaw) ? iconRaw : "fa-robot";
const colorRaw = String(obj.color !== undefined ? obj.color : (fb.color || "#7c3aed")).trim();
const color = /^#[0-9a-f]{3,8}$/i.test(colorRaw) ? colorRaw : "#7c3aed";
const rawUrl = String((obj.fileUrl !== undefined ? obj.fileUrl : (obj.file_url !== undefined ? obj.file_url : (fb.fileUrl || fb.file_url))) || "").trim();
const fileUrl = (!rawUrl.includes("..") && (rawUrl.startsWith("/") || /^https?:\/\//i.test(rawUrl))) ? rawUrl : "";
const now = Date.now();
const createdAt = Number(obj.createdAt ?? obj.created_at ?? fb.createdAt ?? fb.created_at) || now;
const updatedAt = Number(obj.updatedAt ?? obj.updated_at) || now;
const fileName = String((obj.fileName !== undefined ? obj.fileName : (obj.file_name !== undefined ? obj.file_name : (fb.fileName || fb.file_name))) || "").trim().slice(0, 220);
return {
id: String(obj.id || fb.id || `tool_${now}_${Math.random().toString(36).slice(2, 10)}`),
title: String(obj.title !== undefined ? obj.title : (fb.title || "")).trim().slice(0, 160),
description: String(obj.description !== undefined ? obj.description : (fb.description || "")).trim().slice(0, 600),
icon,
color,
fileUrl,
file_url: fileUrl,
fileName,
file_name: fileName,
createdAt,
created_at: createdAt,
updatedAt,
updated_at: updatedAt
};
};
const POST_LANG_TAG_RE = /\s*\[\[lang:([a-z_]+)\]\]/gi;
const normLangCode = (raw, fallback = "ku_ba", allowAll = false) => {
const v = String(raw || "").trim().toLowerCase();
if (!v) return fallback;
if (allowAll && (v === "all" || v === "public" || v === "global" || v === "general" || v === "گشتی" || v === "عام")) return "all";
if (v === "ku_ba" || v === "badini" || v.includes("بادینی") || v.includes("بهديني")) return "ku_ba";
if (v === "ku_so" || v === "sorani" || v === "ckb" || v.includes("سۆرانی") || v.includes("سورانی")) return "ku_so";
if (v === "ar" || v === "arabic" || v.includes("عەرەبی") || v.includes("عربي") || v.includes("عربى")) return "ar";
if (v === "en" || v === "english" || v.includes("ئینگلێزی") || v.includes("ئینگلیزی")) return "en";
if (v === "syr" || v === "syriac" || v.includes("سریانی") || v.includes("سرياني") || v.includes("ܣܘܪܝܝܐ")) return "syr";
return fallback;
};
const langCodeToDialect = code => {
if (code === "all") return "all";
if (code === "ku_so") return "sorani";
if (code === "ar") return "arabic";
if (code === "en") return "english";
if (code === "syr") return "syriac";
return "badini";
};
const extractPostLangTag = text => {
const str = String(text || "");
let foundLang = "";
const cleaned = str.replace(POST_LANG_TAG_RE, (_, code) => {
if (!foundLang && code) {
const parsed = normLangCode(code, "", true);
if (parsed) foundLang = parsed;
}
return "";
}).trim();
return { lang: foundLang, text: cleaned };
};
const normBranchVal = raw => {
const v = String(raw || "").trim().toLowerCase();
if (v === "scientific" || v === "sci" || v === "علمی" || v === "زانستی") return "scientific";
if (v === "literary" || v === "lit" || v === "وێژەیی" || v === "أدبي") return "literary";
if (v === "both" || v === "all" || v === "هەردووک") return "both";
return "";
};
const tb = {
video: ["videos", "youtube_url"],
flashcard: ["flashcards", "cards_code"],
quiz: ["quizzes", "quiz_code"],
ai_html: ["ai_explanations", "html_code"],
ai_explanation: ["ai_explanations", "html_code"],
malzama: ["malzamat", "file_url"],
exam_question: ["exam_questions", "file_url"],
learning_tool: ["learning_tools", "file_url"]
};
const ITEM_TABLES = ["videos", "flashcards", "quizzes", "ai_explanations", "malzamat", "exam_questions"];
const getTableCols = async tbl => {
try {
const res = await e.DB.prepare(`PRAGMA table_info(${tbl})`).all();
return new Set((res.results || []).map(row => String(row.name || "").toLowerCase()));
} catch {
return new Set();
}
};
const ensureAuxSchema = async () => {
if (e.DB.__pwSchemaReady) return e.DB.__pwSchemaMeta;
await e.DB.prepare("CREATE TABLE IF NOT EXISTS user_settings (user_id INTEGER PRIMARY KEY, settings_json TEXT DEFAULT '{}', updated_at INTEGER DEFAULT 0)").run();
await e.DB.prepare("CREATE TABLE IF NOT EXISTS app_config (key TEXT PRIMARY KEY, value_json TEXT DEFAULT '{}', updated_at INTEGER DEFAULT 0)").run();
await e.DB.prepare("CREATE TABLE IF NOT EXISTS post_comments (id INTEGER PRIMARY KEY AUTOINCREMENT, post_id INTEGER NOT NULL, user_id INTEGER, author_name TEXT, author_role TEXT, content TEXT, text TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP)").run();
await e.DB.prepare("CREATE TABLE IF NOT EXISTS cf_documents (col TEXT NOT NULL, doc_id TEXT NOT NULL, data_json TEXT NOT NULL DEFAULT '{}', owner_id TEXT DEFAULT '', updated_at INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (col, doc_id))").run();
await e.DB.prepare("CREATE TABLE IF NOT EXISTS learning_tools (id TEXT PRIMARY KEY, title TEXT NOT NULL, description TEXT DEFAULT '', icon TEXT DEFAULT 'fa-robot', color TEXT DEFAULT '#7c3aed', file_url TEXT NOT NULL, file_name TEXT DEFAULT '', created_at INTEGER DEFAULT 0, updated_at INTEGER DEFAULT 0)").run();
try { await e.DB.prepare("CREATE INDEX IF NOT EXISTS idx_cf_documents_col ON cf_documents(col)").run(); } catch {}
const tryAddCol = async (tbl, colDef) => {
try { await e.DB.prepare(`ALTER TABLE ${tbl} ADD COLUMN ${colDef}`).run(); } catch {}
};
const userCols = await getTableCols("users");
const postColsBefore = await getTableCols("posts");
for (const def of [
["title", "title TEXT"],
["lang", "lang TEXT"],
["dialect", "dialect TEXT"]
]) {
if (!postColsBefore.has(def[0])) await tryAddCol("posts", def[1]);
}
const postCols = await getTableCols("posts");
const itemTableCols = {};
for (const tbl of ITEM_TABLES) {
const before = await getTableCols(tbl);
if (before.size > 0) {
for (const def of [
["branch", "branch TEXT"],
["chapter", "chapter TEXT"],
["lang", "lang TEXT"]
]) {
if (!before.has(def[0])) await tryAddCol(tbl, def[1]);
}
itemTableCols[tbl] = await getTableCols(tbl);
} else {
itemTableCols[tbl] = before;
}
}
const commentColsBefore = await getTableCols("post_comments");
for (const def of [
["user_id", "user_id INTEGER"],
["author_name", "author_name TEXT"],
["author_role", "author_role TEXT"],
["content", "content TEXT"],
["text", "text TEXT"],
["created_at", "created_at TEXT"]
]) {
if (!commentColsBefore.has(def[0])) await tryAddCol("post_comments", def[1]);
}
const commentCols = await getTableCols("post_comments");
const meta = {
userHasGrades: userCols.has("grades"),
postHasTitle: postCols.has("title"),
postHasLang: postCols.has("lang"),
postHasDialect: postCols.has("dialect"),
itemTableCols,
commentCols
};
e.DB.__pwSchemaReady = true;
e.DB.__pwSchemaMeta = meta;
return meta;
};
const parseJsonObj = raw => {
if (!raw) return {};
if (typeof raw === "object" && !Array.isArray(raw)) return raw;
try { const o = JSON.parse(String(raw)); return (o && typeof o === "object" && !Array.isArray(o)) ? o : {}; } catch { return {}; }
};
const getUserSettings = async uid => {
if (uid === undefined || uid === null) return {};
const row = await e.DB.prepare("SELECT settings_json FROM user_settings WHERE user_id=?").bind(uid).first();
return parseJsonObj(row && row.settings_json);
};
const saveUserSettings = async (uid, patch, replaceAll = false) => {
const cur = replaceAll ? {} : await getUserSettings(uid);
const next = { ...cur, ...patch };
await e.DB.prepare(
"INSERT INTO user_settings (user_id, settings_json, updated_at) VALUES (?,?,?) ON CONFLICT(user_id) DO UPDATE SET settings_json=excluded.settings_json, updated_at=excluded.updated_at"
).bind(uid, JSON.stringify(next), Date.now()).run();
return next;
};
const normalizeGradesVal = val => {
if (Array.isArray(val)) return val.map(x => String(x).trim()).filter(Boolean);
return String(val || "").split(",").map(x => x.trim()).filter(Boolean);
};
const hydrateUserRow = async (row, includeAdminSecrets = false) => {
if (!row) return null;
const meta = await ensureAuxSchema();
const settings = await getUserSettings(row.id);
const gList = settings.grades !== undefined
? normalizeGradesVal(settings.grades)
: (meta.userHasGrades && row.grades ? normalizeGradesVal(row.grades) : []);
const safeSettings = { ...settings, grades: gList };
if (!includeAdminSecrets) {
delete safeSettings.adminSavedPassword;
}
return {
id: row.id,
name: row.name,
username: row.username,
role: row.role,
status: row.status,
subject: row.subject,
dialect: row.dialect,
created_at: row.created_at,
grades: gList.join(","),
canPostImages: Boolean(settings.canPostImages === true),
settings: safeSettings
};
};
const pubInfo = async us => {
if (!us) return { ok: false, all: false, grades: [], settings: {} };
if (us.role === "admin") return { ok: true, all: true, grades: ["all"], settings: { canPostImages: true } };
const meta = await ensureAuxSchema();
const sql = meta.userHasGrades
? "SELECT status,grades FROM users WHERE id=?"
: "SELECT status FROM users WHERE id=?";
const row = await e.DB.prepare(sql).bind(us.id).first();
const settings = await getUserSettings(us.id);
const rawGrades = settings.grades !== undefined ? settings.grades : (row && row.grades ? row.grades : "");
const g = normalizeGradesVal(rawGrades);
return { ok: !!row && row.status === "approved", all: g.includes("all"), grades: g, settings };
};
const canPublish = async us => (await pubInfo(us)).ok;
const normalizeCommentRow = row => {
if (!row) return null;
const bodyText = String(row.content !== undefined && row.content !== null && row.content !== "" ? row.content : (row.text || ""));
return {
id: row.id,
post_id: row.post_id,
user_id: row.user_id,
author_id: row.user_id !== undefined ? row.user_id : row.author_id,
author_name: row.author_name || "بەکارهێنەر",
author_role: row.author_role || "student",
content: bodyText,
text: bodyText,
created_at: row.created_at
};
};
const fetchCommentsForPost = async postId => {
await ensureAuxSchema();
const { results } = await e.DB.prepare("SELECT * FROM post_comments WHERE post_id=? ORDER BY id ASC").bind(postId).all();
return (results || []).map(normalizeCommentRow).filter(Boolean);
};
const isPrivateDocCol = col => {
const s = String(col || "");
return s === "chats" || s.startsWith("chats/") || s === "cf_backups" || s.startsWith("cf_backups/") || s === "users" || s.startsWith("users/");
};
const canReadDocRow = (row, us) => {
const col = String(row.col || "");
const docId = String(row.doc_id || "");
const ownerId = String(row.owner_id || "");
if (!isPrivateDocCol(col)) return true;
if (!us) return false;
if (us.role === "admin") return true;
const uid = String(us.id);
if (col === "chats" || col.startsWith("chats/")) {
return docId === uid || col === `chats/${uid}` || col.startsWith(`chats/${uid}/`) || ownerId === uid;
}
if (col === "users") return docId === uid;
if (col === "cf_backups") return ownerId === uid;
return false;
};
const listAllLearningTools = async () => {
await ensureAuxSchema();
const [tblRes, docRes] = await Promise.all([
e.DB.prepare("SELECT * FROM learning_tools ORDER BY created_at ASC").all().catch(() => ({ results: [] })),
e.DB.prepare("SELECT doc_id,data_json,updated_at FROM cf_documents WHERE col='learning_tools' ORDER BY updated_at ASC").all().catch(() => ({ results: [] }))
]);
const map = new Map();
for (const row of (tblRes.results || [])) {
const item = sanitizeLearningTool(row, row);
if (item.title && item.fileUrl) map.set(item.id, item);
}
for (const d of (docRes.results || [])) {
const parsed = parseJsonObj(d.data_json);
if (parsed.__deleted) {
const tombUpd = Number(d.updated_at || parsed.updatedAt) || 0;
const cur = map.get(String(d.doc_id));
if (cur && tombUpd >= (cur.updatedAt || 0)) {
map.delete(String(d.doc_id));
}
continue;
}
const item = sanitizeLearningTool({ ...parsed, id: d.doc_id, updatedAt: Number(d.updated_at || parsed.updatedAt) || Date.now() });
if (item.title && item.fileUrl) {
const existing = map.get(item.id);
if (!existing || item.updatedAt >= (existing.updatedAt || 0)) {
map.set(item.id, item);
}
}
}
return Array.from(map.values()).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
};
const upsertLearningToolEverywhere = async (item, ownerUid = "0") => {
await ensureAuxSchema();
await e.DB.prepare(
`INSERT INTO learning_tools (id,title,description,icon,color,file_url,file_name,created_at,updated_at)
VALUES (?,?,?,?,?,?,?,?,?)
ON CONFLICT(id) DO UPDATE SET
title=excluded.title,
description=excluded.description,
icon=excluded.icon,
color=excluded.color,
file_url=excluded.file_url,
file_name=excluded.file_name,
updated_at=excluded.updated_at`
).bind(item.id, item.title, item.description, item.icon, item.color, item.fileUrl, item.fileName, item.createdAt, item.updatedAt).run();
await e.DB.prepare(
"INSERT INTO cf_documents (col,doc_id,data_json,owner_id,updated_at) VALUES ('learning_tools',?,?,?,?) ON CONFLICT(col,doc_id) DO UPDATE SET data_json=excluded.data_json, updated_at=excluded.updated_at"
).bind(item.id, JSON.stringify(item), String(ownerUid || "0"), item.updatedAt).run();
};
const listAuthorizedImageUsers = async () => {
const list = [];
const au = await e.DB.prepare("SELECT id,name,username,role FROM users WHERE role IN ('teacher','student') ORDER BY id DESC").all();
for (const row of (au.results || [])) {
const s = await getUserSettings(row.id);
if (s.canPostImages === true) {
list.push({
id: row.id,
name: row.name,
username: row.username,
role: row.role,
singleOnly: Boolean(s.canPostImagesSingleOnly)
});
}
}
return list;
};
const cleanIdVal = rawId => {
if (rawId === undefined || rawId === null || rawId === "") return null;
const str = String(rawId).trim().replace(/^cf_/, "");
if (!str) return null;
const num = Number(str);
return Number.isFinite(num) ? num : str;
};
const getAllUserTables = async () => {
try {
const res = await e.DB.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
return (res.results || [])
.map(row => String(row.name || ""))
.filter(name => /^[a-zA-Z0-9_]+$/.test(name) && !/^(sqlite_|_cf_)/i.test(name));
} catch {
return [];
}
};
const deletePostFully = async postId => {
await ensureAuxSchema();
const pid = cleanIdVal(postId);
if (pid === null) return;
try { await e.DB.prepare("DELETE FROM post_comments WHERE post_id=?").bind(pid).run(); } catch {}
const allTables = await getAllUserTables();
for (const tbl of allTables) {
if (tbl === "posts" || tbl === "post_comments") continue;
try {
const fks = await e.DB.prepare(`PRAGMA foreign_key_list("${tbl}")`).all();
for (const fk of (fks.results || [])) {
if (String(fk.table || "").toLowerCase() === "posts" && /^[a-zA-Z0-9_]+$/.test(String(fk.from || ""))) {
await e.DB.prepare(`DELETE FROM "${tbl}" WHERE "${fk.from}"=?`).bind(pid).run();
}
}
} catch {}
}
await e.DB.prepare("DELETE FROM posts WHERE id=?").bind(pid).run();
};
const resolveTargetUserRow = async (rawId, rawUsername) => {
const cid = cleanIdVal(rawId);
if (cid !== null) {
const byId = await e.DB.prepare("SELECT id,name,username,role,status FROM users WHERE id=?").bind(cid).first();
if (byId) return byId;
}
if (rawUsername !== undefined && rawUsername !== null && String(rawUsername).trim() !== "") {
const uname = String(rawUsername).trim().replace(/^@/, "");
const byName = await e.DB.prepare("SELECT id,name,username,role,status FROM users WHERE lower(username)=lower(?)").bind(uname).first();
if (byName) return byName;
}
return null;
};
const deleteUserFully = async (rawId, rawUsername) => {
await ensureAuxSchema();
const target = await resolveTargetUserRow(rawId, rawUsername);
if (!target) return { ok: true, deleted: false, alreadyMissing: true };
if (String(target.role || "").toLowerCase() === "admin" || Number(target.id) === 0) {
return { ok: false, status: 403, error: "Cannot delete admin account" };
}
const uid = target.id;
const uidStr = String(uid);
const cfUidStr = `cf_${uidStr}`;
let postIds = [];
try {
const pRows = await e.DB.prepare("SELECT id FROM posts WHERE user_id=?").bind(uid).all();
postIds = (pRows.results || []).map(x => x.id).filter(x => x !== undefined && x !== null);
} catch {}
try { await e.DB.prepare("DELETE FROM post_comments WHERE user_id=?").bind(uid).run(); } catch {}
for (let i = 0; i < postIds.length; i += 50) {
const chunk = postIds.slice(i, i + 50);
const ph = chunk.map(() => "?").join(",");
try { await e.DB.prepare(`DELETE FROM post_comments WHERE post_id IN (${ph})`).bind(...chunk).run(); } catch {}
}
const allTables = await getAllUserTables();
for (const tbl of allTables) {
if (tbl === "users" || tbl === "posts" || tbl === "post_comments") continue;
try {
const fks = await e.DB.prepare(`PRAGMA foreign_key_list("${tbl}")`).all();
for (const fk of (fks.results || [])) {
const refTbl = String(fk.table || "").toLowerCase();
const fromCol = String(fk.from || "");
if (!/^[a-zA-Z0-9_]+$/.test(fromCol)) continue;
if (refTbl === "posts" && postIds.length > 0) {
for (let i = 0; i < postIds.length; i += 50) {
const chunk = postIds.slice(i, i + 50);
const ph = chunk.map(() => "?").join(",");
try { await e.DB.prepare(`DELETE FROM "${tbl}" WHERE "${fromCol}" IN (${ph})`).bind(...chunk).run(); } catch {}
}
}
}
} catch {}
}
try { await e.DB.prepare("DELETE FROM posts WHERE user_id=?").bind(uid).run(); } catch {}
for (const tbl of allTables) {
if (tbl === "users") continue;
try {
const fks = await e.DB.prepare(`PRAGMA foreign_key_list("${tbl}")`).all();
for (const fk of (fks.results || [])) {
const refTbl = String(fk.table || "").toLowerCase();
const fromCol = String(fk.from || "");
if (!/^[a-zA-Z0-9_]+$/.test(fromCol)) continue;
if (refTbl === "users") {
try { await e.DB.prepare(`DELETE FROM "${tbl}" WHERE "${fromCol}"=?`).bind(uid).run(); } catch {}
}
}
} catch {}
}
for (const tbl of ITEM_TABLES) {
try { await e.DB.prepare(`DELETE FROM ${tbl} WHERE teacher_id=?`).bind(uid).run(); } catch {}
}
try { await e.DB.prepare("DELETE FROM user_settings WHERE user_id=?").bind(uid).run(); } catch {}
try {
await e.DB.prepare("DELETE FROM cf_documents WHERE owner_id IN (?,?)").bind(uidStr, cfUidStr).run();
await e.DB.prepare("DELETE FROM cf_documents WHERE col IN ('users','teachers','chats') AND doc_id IN (?,?)").bind(uidStr, cfUidStr).run();
await e.DB.prepare("DELETE FROM cf_documents WHERE col LIKE ? OR col LIKE ?").bind(`chats/${uidStr}/%`, `chats/${cfUidStr}/%`).run();
} catch {}
await e.DB.prepare("DELETE FROM users WHERE id=?").bind(uid).run();
return { ok: true, deleted: true, id: uid, username: target.username };
};
try {
// Health Check
if (p === "/api/health" && m === "GET") {
return j({ ok: true, service: "parwarda-cloudflare-worker", docsApi: true, learningToolsApi: true, version: "2.3" });
}
// R2 Public Media Serving (GET & HEAD) with accurate Content-Type for HTML/PDF/media
if ((m === "GET" || m === "HEAD") && !p.startsWith("/api/") && p.length > 1) {
const key = decodeURIComponent(p.slice(1));
if (m === "HEAD") {
const headObj = await e.MY_BUCKET.head(key);
if (!headObj) return new Response(null, { status: 404, headers: c });
const hd = new Headers(c);
headObj.writeHttpMetadata(hd);
hd.set("Content-Type", inferMime(key, hd.get("Content-Type")));
hd.set("Cross-Origin-Resource-Policy", "cross-origin");
hd.set("etag", headObj.httpEtag);
hd.set("Cache-Control", "public, max-age=3600");
return new Response(null, { status: 200, headers: hd });
}
const o = await e.MY_BUCKET.get(key);
if (!o) return j({ error: "Not found" }, 404);
const hd = new Headers(c);
o.writeHttpMetadata(hd);
hd.set("Content-Type", inferMime(key, hd.get("Content-Type")));
hd.set("Cross-Origin-Resource-Policy", "cross-origin");
hd.set("etag", o.httpEtag);
hd.set("Cache-Control", "public, max-age=3600");
return new Response(o.body, { headers: hd });
}
// =========================================================================
// DEDICATED LEARNING TOOLS API (/api/learning-tools)
// =========================================================================
if (p === "/api/learning-tools" && m === "GET") {
const tools = await listAllLearningTools();
return j({ tools });
}
if (p === "/api/learning-tools" && (m === "POST" || m === "PUT")) {
const us = await vf(r);
if (!us || us.role !== "admin") return j({ error: "Forbidden: Admin access required" }, 403);
const b = await r.json().catch(() => ({}));
const item = sanitizeLearningTool(b);
if (!item.title || !item.fileUrl) return j({ error: "Title and fileUrl are required" }, 400);
await upsertLearningToolEverywhere(item, us.id);
const tools = await listAllLearningTools();
return j({ ok: true, tool: item, tools });
}
let ltMatch;
if ((ltMatch = p.match(/^\/api\/learning-tools\/([^/]+)$/))) {
const toolId = decodeURIComponent(ltMatch[1]);
const us = await vf(r);
if (!us || us.role !== "admin") return j({ error: "Forbidden: Admin access required" }, 403);
if (m === "PUT") {
await ensureAuxSchema();
const existing = await e.DB.prepare("SELECT * FROM learning_tools WHERE id=?").bind(toolId).first().catch(() => null);
const b = await r.json().catch(() => ({}));
const item = sanitizeLearningTool({ ...b, id: toolId }, existing);
if (!item.title || !item.fileUrl) return j({ error: "Title and fileUrl are required" }, 400);
await upsertLearningToolEverywhere(item, us.id);
const tools = await listAllLearningTools();
return j({ ok: true, tool: item, tools });
}
if (m === "DELETE") {
await ensureAuxSchema();
await e.DB.prepare("DELETE FROM learning_tools WHERE id=?").bind(toolId).run().catch(() => {});
await e.DB.prepare(
"INSERT INTO cf_documents (col,doc_id,data_json,owner_id,updated_at) VALUES ('learning_tools',?,?,?,?) ON CONFLICT(col,doc_id) DO UPDATE SET data_json=excluded.data_json, updated_at=excluded.updated_at"
).bind(toolId, JSON.stringify({ __deleted: true, updatedAt: Date.now() }), String(us.id || "0"), Date.now()).run();
const tools = await listAllLearningTools();
return j({ ok: true, tools });
}
}
// =========================================================================
// UNIFIED CLOUDFLARE D1 DOCUMENT STORE (/api/docs)
// =========================================================================
if (p === "/api/docs" && m === "GET") {
await ensureAuxSchema();
const us = await vf(r);
const colFilter = u.searchParams.get("col");
const docIdFilter = u.searchParams.get("docId");
let rows = [];
if (colFilter && docIdFilter) {
const one = await e.DB.prepare("SELECT col,doc_id,data_json,owner_id,updated_at FROM cf_documents WHERE col=? AND doc_id=?").bind(colFilter, docIdFilter).first();
if (one) rows = [one];
} else if (colFilter) {
const res = await e.DB.prepare("SELECT col,doc_id,data_json,owner_id,updated_at FROM cf_documents WHERE col=? ORDER BY updated_at DESC").bind(colFilter).all();
rows = res.results || [];
} else {
const res = await e.DB.prepare("SELECT col,doc_id,data_json,owner_id,updated_at FROM cf_documents ORDER BY updated_at DESC").all();
rows = res.results || [];
}
const visible = rows
.filter(row => canReadDocRow(row, us))
.map(row => ({
col: row.col,
docId: row.doc_id,
data: parseJsonObj(row.data_json),
ownerId: row.owner_id || "",
updatedAt: Number(row.updated_at) || 0
}));
return j({ docs: visible });
}
if (p === "/api/docs" && (m === "PUT" || m === "POST")) {
await ensureAuxSchema();
const b = await r.json();
const col = String(b.col || "").replace(/^\/+|\/+$/g, "").trim();
const docId = String(b.docId || b.doc_id || "").trim();
if (!col || !docId || col.length > 180 || docId.length > 180) {
return j({ error: "Invalid col or docId" }, 400);
}
const existing = await e.DB.prepare("SELECT data_json,owner_id,updated_at FROM cf_documents WHERE col=? AND doc_id=?").bind(col, docId).first();
// Allow safe public view counter increment on teachers without requiring login
if (b.viewIncrement === true && col === "teachers") {
const curData = existing ? parseJsonObj(existing.data_json) : {};
const nextViews = (Number(curData.viewsCount) || 0) + 1;
const nextData = { ...curData, viewsCount: nextViews };
const nowTs = Date.now();
if (existing) {
await e.DB.prepare("UPDATE cf_documents SET data_json=?,updated_at=? WHERE col=? AND doc_id=?")
.bind(JSON.stringify(nextData), nowTs, col, docId).run();
} else {
await e.DB.prepare("INSERT INTO cf_documents (col,doc_id,data_json,owner_id,updated_at) VALUES (?,?,?,?,?)")
.bind(col, docId, JSON.stringify({ id: docId, viewsCount: nextViews }), "", nowTs).run();
}
return j({ ok: true, col, docId, viewsCount: nextViews, updatedAt: nowTs });
}
const us = await vf(r);
if (!us) return j({ error: "Unauthorized: Please login again" }, 401);
const isAdm = us.role === "admin";
const uid = String(us.id);
let nextData = (b.data && typeof b.data === "object" && !Array.isArray(b.data)) ? { ...b.data } : {};
if (!isAdm) {
const existingOwner = existing ? String(existing.owner_id || "") : "";
const isOwnChat = (col === "chats" && docId === uid) || col === `chats/${uid}` || col.startsWith(`chats/${uid}/`);
const isOwnUserDoc = col === "users" && docId === uid;
const isOwnTeacherDoc = col === "teachers" && us.role === "teacher" && (docId === uid || existingOwner === uid || (!existing && String(nextData.cfUserId || "") === uid));
if (isOwnChat) {
// Any logged-in student or teacher can use their own support chat
} else if (isOwnUserDoc) {
delete nextData.role;
delete nextData.isAdmin;
delete nextData.status;
delete nextData.canPostImages;
} else if (isOwnTeacherDoc) {
const prevData = existing ? parseJsonObj(existing.data_json) : {};
nextData.status = prevData.status === "approved" ? "approved" : "pending";
} else if (col === "educational_content" || col === "cf_backups") {
const pi = await pubInfo(us);
if (!pi.ok) return j({ error: "Forbidden: Admin approval required" }, 403);
if (existing && existingOwner && existingOwner !== uid) {
return j({ error: "Forbidden: Cannot modify another user's item" }, 403);
}
if (col === "educational_content") {
const prevData = existing ? parseJsonObj(existing.data_json) : {};
if (prevData.status !== "approved") nextData.status = "pending";
}
} else {
return j({ error: "Forbidden: Admin access required" }, 403);
}
}
const nowTs = Number(b.updatedAt) || Date.now();
await e.DB.prepare(
"INSERT INTO cf_documents (col,doc_id,data_json,owner_id,updated_at) VALUES (?,?,?,?,?) ON CONFLICT(col,doc_id) DO UPDATE SET data_json=excluded.data_json, owner_id=CASE WHEN cf_documents.owner_id='' THEN excluded.owner_id ELSE cf_documents.owner_id END, updated_at=excluded.updated_at"
).bind(col, docId, JSON.stringify(nextData), uid, nowTs).run();
if (col === "learning_tools") {
if (nextData.__deleted) {
await e.DB.prepare("DELETE FROM learning_tools WHERE id=?").bind(docId).run().catch(() => {});
} else {
const item = sanitizeLearningTool({ ...nextData, id: docId, updatedAt: nowTs });
if (item.title && item.fileUrl) {
await e.DB.prepare(
`INSERT INTO learning_tools (id,title,description,icon,color,file_url,file_name,created_at,updated_at)
VALUES (?,?,?,?,?,?,?,?,?)
ON CONFLICT(id) DO UPDATE SET
title=excluded.title,description=excluded.description,icon=excluded.icon,
color=excluded.color,file_url=excluded.file_url,file_name=excluded.file_name,updated_at=excluded.updated_at`
).bind(item.id, item.title, item.description, item.icon, item.color, item.fileUrl, item.fileName, item.createdAt, item.updatedAt).run().catch(() => {});
}
}
}
return j({ ok: true, col, docId, updatedAt: nowTs });
}
if (p === "/api/docs" && m === "DELETE") {
await ensureAuxSchema();
const us = await vf(r);
if (!us) return j({ error: "Unauthorized" }, 401);
const b = await r.json();
const col = String(b.col || "").replace(/^\/+|\/+$/g, "").trim();
const docId = String(b.docId || b.doc_id || "").trim();
if (!col || !docId) return j({ error: "Invalid col or docId" }, 400);
const existing = await e.DB.prepare("SELECT owner_id FROM cf_documents WHERE col=? AND doc_id=?").bind(col, docId).first();
if (!existing) {
if (col === "learning_tools" && us.role === "admin") {
await e.DB.prepare("DELETE FROM learning_tools WHERE id=?").bind(docId).run().catch(() => {});
}
return j({ ok: true, deleted: false });
}
const isAdm = us.role === "admin";
const uid = String(us.id);
const isOwner = String(existing.owner_id || "") === uid || (col === "chats" && docId === uid);
if (!isAdm && !isOwner) return j({ error: "Forbidden" }, 403);
await e.DB.prepare("DELETE FROM cf_documents WHERE col=? AND doc_id=?").bind(col, docId).run();
if (col === "learning_tools") {
await e.DB.prepare("DELETE FROM learning_tools WHERE id=?").bind(docId).run().catch(() => {});
}
return j({ ok: true, deleted: true });
}
// =========================================================================
// AUTHENTICATION & USER SETTINGS
// =========================================================================
if (p === "/api/register" && m === "POST") {
await ensureAuxSchema();
const b = await r.json();
const name = String(b.name || b.full_name || "").trim();
const username = String(b.username || "").trim();
const password = String(b.password || "");
if (!name || !username || !password) return j({ error: "Missing fields" }, 400);
if (username.toLowerCase() === String(e.ADMIN_USERNAME || "").toLowerCase()) return j({ error: "Unavailable" }, 400);
const rl = b.role === "teacher" ? "teacher" : "student", st = "pending";
try {
const res = await e.DB.prepare("INSERT INTO users (name,username,password_hash,role,status,subject,dialect) VALUES (?,?,?,?,?,?,?)")
.bind(name, username, await h(password), rl, st, b.subject || null, b.dialect || "badini").run();
const newId = res && res.meta ? res.meta.last_row_id : undefined;
if (newId !== undefined) {
await saveUserSettings(newId, {
grades: normalizeGradesVal(b.grades),
departments: Array.isArray(b.departments) ? b.departments : [],
stages: Array.isArray(b.stages) ? b.stages : [],
institutionType: b.institutionType || "school",
canAddDeptSubjects: b.canAddDeptSubjects !== undefined ? Boolean(b.canAddDeptSubjects) : true,
avatar: b.avatar || "",
bio: b.bio ? String(b.bio) : "",
phone: b.phone ? String(b.phone) : "",
email: b.email ? String(b.email) : "",
socialLinks: (b.socialLinks && typeof b.socialLinks === "object" && !Array.isArray(b.socialLinks)) ? b.socialLinks : {},
branch: b.branch ? normBranchVal(b.branch) : "",
highSchoolBranch: b.highSchoolBranch ? normBranchVal(b.highSchoolBranch) : (b.branch ? normBranchVal(b.branch) : ""),
gradeBranches: (b.gradeBranches && typeof b.gradeBranches === "object" && !Array.isArray(b.gradeBranches)) ? b.gradeBranches : {},
selectedUniversityId: b.selectedUniversityId ? String(b.selectedUniversityId) : "",
selectedDepartmentId: b.selectedDepartmentId ? String(b.selectedDepartmentId) : "",
selectedStage: b.selectedStage ? String(b.selectedStage) : "",
pinnedSubjects: Array.isArray(b.pinnedSubjects) ? b.pinnedSubjects : [],
lang: normLangCode(b.lang || b.language || b.dialect, "ku_ba"),
language: normLangCode(b.language || b.lang || b.dialect, "ku_ba"),
adminSavedPassword: password
});
}
return j({ message: "Registered", status: st, id: newId });
} catch (ex) { return j({ error: "Username exists or DB error: " + ex.message }, 400); }
}
if (p === "/api/login" && m === "POST") {
await ensureAuxSchema();
const { username, password } = await r.json();
if (username === e.ADMIN_USERNAME && password === e.ADMIN_PASSWORD) {
const settings = { ...(await getUserSettings(0)) };
delete settings.adminSavedPassword;
const us = { id: 0, name: "Admin", username, role: "admin", status: "approved", canPostImages: true, settings };
return j({ token: await sg({ id: 0, name: "Admin", username, role: "admin", status: "approved" }), user: us });
}
const row = await e.DB.prepare("SELECT id,name,username,role,status,subject,dialect,created_at FROM users WHERE lower(username)=lower(?) AND password_hash=?").bind(String(username || ""), await h(String(password || ""))).first();
if (!row) return j({ error: "Invalid login" }, 401);
const hydrated = await hydrateUserRow(row, false);
return j({ token: await sg({ id: row.id, name: row.name, username: row.username, role: row.role, status: row.status }), user: hydrated });
}
if (p === "/api/me" && m === "GET") {
const us = await vf(r);
if (!us) return j({ error: "Unauthorized" }, 401);
if (us.role === "admin") {
const settings = { ...(await getUserSettings(0)) };
delete settings.adminSavedPassword;
return j({ user: { ...us, canPostImages: true, settings } });
}
const row = await e.DB.prepare("SELECT id,name,username,role,status,subject,dialect,created_at FROM users WHERE id=?").bind(us.id).first();
return row ? j({ user: await hydrateUserRow(row) }) : j({ error: "Not found" }, 404);
}
if (p === "/api/settings" && m === "GET") {
const us = await vf(r);
if (!us) return j({ error: "Unauthorized" }, 401);
await ensureAuxSchema();
const settings = await getUserSettings(us.id);
return j({ settings });
}
if (p === "/api/settings" && m === "POST") {
const us = await vf(r);
if (!us) return j({ error: "Unauthorized" }, 401);
await ensureAuxSchema();
const b = await r.json();
const incoming = (b && b.settings && typeof b.settings === "object") ? { ...b.settings } : { ...b };
delete incoming.canPostImages;
delete incoming.canPostImagesSingleOnly;
delete incoming.status;
delete incoming.role;
const saved = await saveUserSettings(us.id, incoming);
return j({ settings: saved });
}
// =========================================================================
// CLOUDFLARE R2 FILE UPLOAD & DELETE
// =========================================================================
if (p === "/api/upload" && m === "POST") {
const us = await vf(r);
if (!us) return j({ error: "Unauthorized: Please login again" }, 401);
const fd = await r.formData(), fl = fd.get("file");
const rawFo = String(fd.get("folder") || "general");
const fo = rawFo.replace(/[^a-zA-Z0-9_\-/]/g, "").replace(/\.{2,}/g, "").replace(/^\/+|\/+$/g, "") || "general";
if (!fl) return j({ error: "No file" }, 400);
const cleanName = String(fl.name || "file").replace(/\s+/g, "_").replace(/[^a-zA-Z0-9._\-\u0600-\u06FF]/g, "_");
const fk = `${fo}/${Date.now()}-${cleanName}`;
const resolvedType = inferMime(cleanName, fl.type);
await e.MY_BUCKET.put(fk, fl.stream(), { httpMetadata: { contentType: resolvedType } });
return j({ fileKey: fk, key: fk, url: `${u.origin}/${fk}`, contentType: resolvedType });
}
if (p === "/api/upload" && m === "DELETE") {
const us = await vf(r);
if (!us || us.role !== "admin") return j({ error: "Forbidden" }, 403);
const b = await r.json();
const fk = String(b.fileKey || b.key || "").replace(/^\/+/, "").trim();
if (!fk) return j({ error: "Missing fileKey" }, 400);
await e.MY_BUCKET.delete(fk);
return j({ ok: true, deleted: fk });
}
// =========================================================================
// EDUCATIONAL ITEMS (videos, flashcards, quizzes, ai_explanations, malzamat, exam_questions, learning_tool)
// =========================================================================
if (p === "/api/add-item" && m === "POST") {
const meta = await ensureAuxSchema();
const us = await vf(r);
if (!us) return j({ error: "Unauthorized: Invalid or missing token" }, 401);
const b = await r.json();
const { type, grade, subject, dialect, title, contentData, branch, chapter, lang } = b;
if (type === "learning_tool") {
if (us.role !== "admin") return j({ error: "Forbidden: Admin access required" }, 403);
const item = sanitizeLearningTool({ ...b, fileUrl: b.fileUrl || contentData || b.file_url });
if (!item.title || !item.fileUrl) return j({ error: "Title and fileUrl required" }, 400);
await upsertLearningToolEverywhere(item, us.id);
return j({ message: "Saved", status: "approved", id: item.id, item });
}
const pi = await pubInfo(us);
if (!pi.ok) return j({ error: "Forbidden: Admin has not approved you to publish yet" }, 403);
const t = tb[type];
if (!t) return j({ error: "Invalid type: " + type }, 400);
const gradeStr = String(grade || "12");
if (us.role !== "admin" && !pi.all && !pi.grades.includes(gradeStr)) {
return j({ error: "Forbidden: You are not allowed to publish in this grade" }, 403);
}
const st = us.role === "admin" ? "approved" : "pending";
const resolvedLang = normLangCode(lang || dialect, "ku_ba", false);
const resolvedDialect = dialect || langCodeToDialect(resolvedLang);
const resolvedBranch = ["10", "11", "12"].includes(gradeStr) ? normBranchVal(branch) : "";
const tblCols = (meta.itemTableCols && meta.itemTableCols[t[0]]) || new Set();
const cols = ["teacher_id", "grade", "subject", "dialect", "title", t[1], "status"];
const vals = [us.id, gradeStr, subject || "general", resolvedDialect, title || "Untitled", contentData, st];
if (tblCols.has("branch")) { cols.push("branch"); vals.push(resolvedBranch); }
if (tblCols.has("chapter")) { cols.push("chapter"); vals.push(String(chapter || "")); }
if (tblCols.has("lang")) { cols.push("lang"); vals.push(resolvedLang); }
const placeholders = cols.map(() => "?").join(",");
const info = await e.DB.prepare(`INSERT INTO ${t[0]} (${cols.join(",")}) VALUES (${placeholders})`).bind(...vals).run();
return j({
message: "Saved",
status: st,
branch: resolvedBranch,
lang: resolvedLang,
id: info && info.meta ? info.meta.last_row_id : undefined
});
}
if (p === "/api/items" && m === "GET") {
await ensureAuxSchema();
const ty = u.searchParams.get("type");
if (ty === "learning_tool") {
const tools = await listAllLearningTools();
return j({ items: tools });
}
const t = tb[ty];
if (!t) return j({ error: "Invalid type" }, 400);
let q = `SELECT ${t[0]}.*,users.name as teacher_name,users.name as author_name FROM ${t[0]} LEFT JOIN users ON ${t[0]}.teacher_id=users.id WHERE ${t[0]}.status='approved'`;
const pr = [];
if (u.searchParams.get("grade")) { q += ` AND ${t[0]}.grade=?`; pr.push(u.searchParams.get("grade")); }
if (u.searchParams.get("subject")) { q += ` AND ${t[0]}.subject=?`; pr.push(u.searchParams.get("subject")); }
const dl = u.searchParams.get("dialect");
if (dl && dl !== "all") { q += ` AND ${t[0]}.dialect=?`; pr.push(dl); }
const { results } = await e.DB.prepare(q + ` ORDER BY ${t[0]}.id DESC`).bind(...pr).all();
return j({
items: results.map(x => ({
...x,
lang: x.lang || normLangCode(x.dialect, "ku_ba", false),
branch: x.branch || "",
chapter: x.chapter || "",
type: ty === "ai_html" ? "ai_explanation" : ty
}))
});
}
if (p === "/api/items" && m === "PUT") {
const meta = await ensureAuxSchema();
const us = await vf(r);
if (!us) return j({ error: "Unauthorized" }, 401);
if (!(await canPublish(us))) return j({ error: "Forbidden" }, 403);
const b = await r.json();
const { id, type, title, contentData, grade, subject, dialect, branch, chapter, lang } = b, t = tb[type];
if (!t || id === undefined) return j({ error: "Invalid request" }, 400);
if (type === "learning_tool") {
if (us.role !== "admin") return j({ error: "Forbidden" }, 403);
const existing = await e.DB.prepare("SELECT * FROM learning_tools WHERE id=?").bind(id).first().catch(() => null);
const item = sanitizeLearningTool({ ...b, fileUrl: b.fileUrl || contentData || b.file_url }, existing);
await upsertLearningToolEverywhere(item, us.id);
return j({ message: "Updated", status: "approved", item });
}
const tblCols = (meta.itemTableCols && meta.itemTableCols[t[0]]) || new Set();
const sets = [], vals = [];
if (title !== undefined) { sets.push("title=?"); vals.push(title); }
if (contentData !== undefined) { sets.push(`${t[1]}=?`); vals.push(contentData); }
if (grade !== undefined) { sets.push("grade=?"); vals.push(String(grade)); }
if (subject !== undefined) { sets.push("subject=?"); vals.push(subject); }
if (dialect !== undefined) { sets.push("dialect=?"); vals.push(dialect); }
if (branch !== undefined && tblCols.has("branch")) { sets.push("branch=?"); vals.push(normBranchVal(branch)); }
if (chapter !== undefined && tblCols.has("chapter")) { sets.push("chapter=?"); vals.push(String(chapter || "")); }
if (lang !== undefined && tblCols.has("lang")) { sets.push("lang=?"); vals.push(normLangCode(lang, "ku_ba", false)); }
if (!sets.length) return j({ error: "Nothing to update" }, 400);
if (us.role === "admin") {
const res = await e.DB.prepare(`UPDATE ${t[0]} SET ${sets.join(",")} WHERE id=?`).bind(...vals, id).run();
if (res && res.meta && res.meta.changes === 0) return j({ error: "Item not found" }, 404);
return j({ message: "Updated", status: "approved" });
}
const res = await e.DB.prepare(`UPDATE ${t[0]} SET ${sets.join(",")},status='pending' WHERE id=? AND teacher_id=?`).bind(...vals, id, us.id).run();
if (res && res.meta && res.meta.changes === 0) return j({ error: "Forbidden or not found" }, 403);
return j({ message: "Updated", status: "pending" });
}
if (p === "/api/items" && m === "DELETE") {
const us = await vf(r);
if (!us) return j({ error: "Unauthorized" }, 401);
const { id, type } = await r.json(), t = tb[type];
if (!t || id === undefined) return j({ error: "Invalid request" }, 400);
if (type === "learning_tool") {
if (us.role !== "admin") return j({ error: "Forbidden" }, 403);
await ensureAuxSchema();
await e.DB.prepare("DELETE FROM learning_tools WHERE id=?").bind(id).run().catch(() => {});
await e.DB.prepare("DELETE FROM cf_documents WHERE col='learning_tools' AND doc_id=?").bind(String(id)).run().catch(() => {});
return j({ message: "Deleted" });
}
if (us.role === "admin") await e.DB.prepare(`DELETE FROM ${t[0]} WHERE id=?`).bind(id).run();
else await e.DB.prepare(`DELETE FROM ${t[0]} WHERE id=? AND teacher_id=?`).bind(id, us.id).run();
return j({ message: "Deleted" });
}
// =========================================================================
// COMMUNITY POSTS, COMMENTS & IMAGE PERMISSIONS
// =========================================================================
if (p === "/api/posts" && m === "POST") {
const meta = await ensureAuxSchema();
const us = await vf(r);
if (!us) return j({ error: "Unauthorized" }, 401);
const b = await r.json();
const parsedContent = extractPostLangTag(b.content || "");
const parsedTitle = extractPostLangTag(b.title || "");
const content = parsedContent.text;
const title = parsedTitle.text;
if (!content && !title) return j({ error: "Empty post" }, 400);
const postLang = normLangCode(b.lang || parsedContent.lang || parsedTitle.lang || b.dialect, "ku_ba", true);
const postDialect = langCodeToDialect(postLang);
const storedContent = meta.postHasLang ? (content || title) : `${content || title}\n[[lang:${postLang}]]`;
const isAdm = us.role === "admin";
const settings = isAdm ? { canPostImages: true } : await getUserSettings(us.id);
const canImg = isAdm || Boolean(settings.canPostImages === true);
const suppliedFile = b.file_url ? String(b.file_url).trim() : null;
const storedFile = canImg ? suppliedFile : null;
if (!isAdm && canImg && storedFile && settings.canPostImagesSingleOnly) {
await saveUserSettings(us.id, { canPostImages: false, canPostImagesSingleOnly: false });
}
const st = isAdm ? "approved" : "pending";
const cols = ["user_id", "content", "file_url", "status"];
const vals = [us.id, storedContent, storedFile, st];
if (meta.postHasTitle) { cols.push("title"); vals.push(title || null); }
if (meta.postHasLang) { cols.push("lang"); vals.push(postLang); }
if (meta.postHasDialect) { cols.push("dialect"); vals.push(postDialect); }
const placeholders = cols.map(() => "?").join(",");
const info = await e.DB.prepare(`INSERT INTO posts (${cols.join(",")}) VALUES (${placeholders})`).bind(...vals).run();
return j({
message: "Saved",
status: st,
lang: postLang,
dialect: postDialect,
pendingReview: st === "pending",
id: info && info.meta ? info.meta.last_row_id : undefined
});
}
if (p === "/api/posts" && m === "GET") {
await ensureAuxSchema();
const us = await vf(r);
const uid = us ? us.id : -1;
const isAdm = !!us && us.role === "admin";
const rawLangFilter = String(u.searchParams.get("lang") || "").trim();
const langFilter = rawLangFilter && rawLangFilter !== "all" ? normLangCode(rawLangFilter, "", false) : "";
const sel = "SELECT posts.*,users.name as author_name,users.role as author_role,users.username as author_username FROM posts LEFT JOIN users ON posts.user_id=users.id";
const { results } = isAdm
? await e.DB.prepare(sel + " ORDER BY posts.id DESC").all()
: await e.DB.prepare(sel + " WHERE posts.status='approved' OR (posts.user_id=? AND ?>0) ORDER BY posts.id DESC").bind(uid, uid).all();
const commentsByPost = new Map();
const postIds = results.map(x => x.id).filter(x => x !== undefined && x !== null);
for (let i = 0; i < postIds.length; i += 50) {
const chunk = postIds.slice(i, i + 50);
const ph = chunk.map(() => "?").join(",");
const cRes = await e.DB.prepare(`SELECT * FROM post_comments WHERE post_id IN (${ph}) ORDER BY id ASC`).bind(...chunk).all();
for (const cr of (cRes.results || [])) {
const norm = normalizeCommentRow(cr);
if (!norm) continue;
const k = String(norm.post_id);
if (!commentsByPost.has(k)) commentsByPost.set(k, []);
commentsByPost.get(k).push(norm);
}
}
const withImg = results.map(x => {
const parsedTitle = extractPostLangTag(x.title || "");
const parsedContent = extractPostLangTag(x.content || "");
const resolvedLang = normLangCode(parsedContent.lang || parsedTitle.lang || x.lang || x.dialect, "ku_ba", true);
return {
...x,
title: parsedTitle.text,
content: parsedContent.text,
lang: resolvedLang,
dialect: langCodeToDialect(resolvedLang),
author_name: x.author_name || (String(x.user_id) === "0" ? "Admin" : "بەکارهێنەر"),
author_role: x.author_role || (String(x.user_id) === "0" ? "admin" : "student"),
imageUrl: x.file_url ? (/^(https?:|data:)/i.test(x.file_url) ? x.file_url : `${u.origin}/${x.file_url}`) : "",
comments: commentsByPost.get(String(x.id)) || []
};
}).filter(x => !langFilter || x.lang === "all" || x.lang === langFilter);
const mySettings = (!isAdm && us) ? await getUserSettings(us.id) : {};
const canCurrentUserPostImages = isAdm || Boolean(mySettings.canPostImages === true);
const authorizedImageUsers = isAdm ? await listAuthorizedImageUsers() : [];
return j({ posts: withImg, canCurrentUserPostImages, authorizedImageUsers });
}
if (p === "/api/posts" && (m === "DELETE" || m === "PUT")) {
const meta = await ensureAuxSchema();
const us = await vf(r);
if (!us) return j({ error: "Unauthorized" }, 401);
const b = await r.json(), id = b.id !== undefined ? b.id : b.postId;
if (id === undefined) return j({ error: "Invalid request" }, 400);
const existing = await e.DB.prepare("SELECT * FROM posts WHERE id=?").bind(id).first();
if (!existing) return j({ error: "Post not found" }, 404);
const isAdm = us.role === "admin";
if (!isAdm && String(existing.user_id) !== String(us.id)) return j({ error: "Forbidden" }, 403);
if (m === "DELETE") {
await deletePostFully(id);
return j({ message: "Deleted" });
}
const parsedIncomingContent = b.content !== undefined ? extractPostLangTag(b.content) : extractPostLangTag(existing.content || "");
const parsedIncomingTitle = b.title !== undefined ? extractPostLangTag(b.title) : extractPostLangTag(existing.title || "");
const nextLang = normLangCode(
b.lang || parsedIncomingContent.lang || parsedIncomingTitle.lang || b.dialect || existing.lang || existing.dialect,
"ku_ba",
true
);
const nextDialect = langCodeToDialect(nextLang);
const nextContent = meta.postHasLang
? parsedIncomingContent.text
: `${parsedIncomingContent.text}\n[[lang:${nextLang}]]`;
const nextTitle = parsedIncomingTitle.text;
const settings = isAdm ? { canPostImages: true } : await getUserSettings(us.id);
const canImgEdit = isAdm || Boolean(settings.canPostImages === true);
let nextFileUrl = existing.file_url;
if (b.removeImage === true) {
nextFileUrl = null;
} else if (b.file_url !== undefined) {
const trimmed = b.file_url ? String(b.file_url).trim() : "";
if (trimmed) {
nextFileUrl = canImgEdit ? trimmed : existing.file_url;
} else if (isAdm || canImgEdit) {
nextFileUrl = null;
}
}
const nextStatus = isAdm ? (["approved", "pending", "rejected"].includes(b.status) ? b.status : existing.status) : "pending";
const sets = ["content=?", "file_url=?", "status=?"];
const vals = [nextContent, nextFileUrl, nextStatus];
if (meta.postHasTitle) { sets.push("title=?"); vals.push(nextTitle || null); }
if (meta.postHasLang) { sets.push("lang=?"); vals.push(nextLang); }
if (meta.postHasDialect) { sets.push("dialect=?"); vals.push(nextDialect); }
await e.DB.prepare(`UPDATE posts SET ${sets.join(",")} WHERE id=?`).bind(...vals, id).run();
return j({ message: "Updated", status: nextStatus, lang: nextLang, dialect: nextDialect, pendingReview: nextStatus === "pending" });
}
let mm;
if ((mm = p.match(/^\/api\/community-posts\/([^/]+)\/moderate$/)) && m === "POST") {
const us = await vf(r);
if (!us || us.role !== "admin") return j({ error: "Forbidden" }, 403);
const { status } = await r.json();
if (!["approved", "rejected", "pending"].includes(status)) return j({ error: "Invalid status" }, 400);
await e.DB.prepare("UPDATE posts SET status=? WHERE id=?").bind(status, decodeURIComponent(mm[1])).run();
return j({ message: "Done", status });
}
if ((mm = p.match(/^\/api\/community-posts\/([^/]+)$/)) && m === "DELETE") {
await ensureAuxSchema();
const us = await vf(r);
if (!us) return j({ error: "Unauthorized" }, 401);
const postId = decodeURIComponent(mm[1]);
const existing = await e.DB.prepare("SELECT user_id FROM posts WHERE id=?").bind(postId).first();
if (!existing) return j({ error: "Post not found" }, 404);
if (us.role !== "admin" && String(existing.user_id) !== String(us.id)) return j({ error: "Forbidden" }, 403);
await deletePostFully(postId);
return j({ message: "Deleted" });
}
if (p === "/api/community-posts/permissions" && m === "GET") {
await ensureAuxSchema();
const us = await vf(r);
const isAdm = !!us && us.role === "admin";
const mySettings = (!isAdm && us) ? await getUserSettings(us.id) : {};
const canCurrentUserPostImages = isAdm || Boolean(mySettings.canPostImages === true);
const authorizedImageUsers = isAdm ? await listAuthorizedImageUsers() : [];
return j({ authorizedImageUsers, canCurrentUserPostImages });
}
if (p === "/api/community-posts/permissions" && m === "POST") {
await ensureAuxSchema();
const us = await vf(r);
if (!us || us.role !== "admin") return j({ error: "Forbidden" }, 403);
const { action, username, user_id, singleOnly } = await r.json();
let targetUser = null;
if (username) {
targetUser = await e.DB.prepare("SELECT id,name,username,role FROM users WHERE lower(username)=lower(?)").bind(String(username).replace(/^@/, "").trim()).first();
} else if (user_id !== undefined && user_id !== null) {
targetUser = await e.DB.prepare("SELECT id,name,username,role FROM users WHERE id=?").bind(user_id).first();
} else {
return j({ error: "Missing username" }, 400);
}
if (!targetUser) return j({ error: "User not found" }, 404);
const allowImg = action === "grant";
await saveUserSettings(targetUser.id, {
canPostImages: allowImg,
canPostImagesSingleOnly: allowImg && Boolean(singleOnly)
});
return j({ message: "Saved", canPostImages: allowImg, user: targetUser });
}
if ((mm = p.match(/^\/api\/(?:community-)?posts\/([^/]+)\/comments$/)) && m === "GET") {
const postId = decodeURIComponent(mm[1]);
const comments = await fetchCommentsForPost(postId);
return j({ comments });
}
if (((mm = p.match(/^\/api\/(?:community-)?posts\/([^/]+)\/comments$/)) || p === "/api/comments") && m === "POST") {
const meta = await ensureAuxSchema();
const us = await vf(r);
if (!us) return j({ error: "Unauthorized" }, 401);
const b = await r.json();
const postId = mm ? decodeURIComponent(mm[1]) : (b.post_id !== undefined ? b.post_id : b.postId);
const bodyText = String(b.content !== undefined ? b.content : (b.text !== undefined ? b.text : (b.comment || b.message || ""))).trim();
if (!postId || !bodyText) return j({ error: "Missing post_id or comment text" }, 400);
const postExists = await e.DB.prepare("SELECT id,status,user_id FROM posts WHERE id=?").bind(postId).first();
if (!postExists) return j({ error: "Post not found" }, 404);
if (postExists.status !== "approved" && us.role !== "admin" && String(postExists.user_id) !== String(us.id)) {
return j({ error: "Forbidden" }, 403);
}
const cols = ["post_id"];
const vals = [postId];
const addCol = (colName, val) => {
if (meta.commentCols.has(colName)) {
cols.push(colName);
vals.push(val);
}
};
addCol("user_id", us.id);
addCol("author_name", us.name || us.username || "بەکارهێنەر");
addCol("author_role", us.role || "student");
addCol("content", bodyText);
addCol("text", bodyText);
addCol("created_at", new Date().toISOString());
const placeholders = cols.map(() => "?").join(",");
const ins = await e.DB.prepare(`INSERT INTO post_comments (${cols.join(",")}) VALUES (${placeholders})`).bind(...vals).run();
const newCommentId = ins && ins.meta ? ins.meta.last_row_id : undefined;
const comments = await fetchCommentsForPost(postId);
const createdComment = comments.find(x => String(x.id) === String(newCommentId)) || {
id: newCommentId,
post_id: postId,
user_id: us.id,
author_id: us.id,
author_name: us.name || us.username || "بەکارهێنەر",
author_role: us.role || "student",
content: bodyText,
text: bodyText,
created_at: new Date().toISOString()
};
return j({ message: "Comment added", comment: createdComment, comments });
}
let cmDelMatch;
if (
(
(cmDelMatch = p.match(/^\/api\/(?:community-)?posts\/([^/]+)\/comments\/([^/]+)$/)) ||
(cmDelMatch = p.match(/^\/api\/comments\/([^/]+)$/))
) && m === "DELETE"
) {
await ensureAuxSchema();
const us = await vf(r);
if (!us) return j({ error: "Unauthorized" }, 401);
const commentId = decodeURIComponent(cmDelMatch[2] || cmDelMatch[1]);
const row = await e.DB.prepare("SELECT * FROM post_comments WHERE id=?").bind(commentId).first();
if (!row) return j({ error: "Comment not found" }, 404);
const parentPost = await e.DB.prepare("SELECT user_id FROM posts WHERE id=?").bind(row.post_id).first();
const isAllowed = us.role === "admin" ||
String(row.user_id) === String(us.id) ||
(parentPost && String(parentPost.user_id) === String(us.id));
if (!isAllowed) return j({ error: "Forbidden" }, 403);
await e.DB.prepare("DELETE FROM post_comments WHERE id=?").bind(commentId).run();
return j({ message: "Comment deleted" });
}
// =========================================================================
// ADMIN ROUTES
// =========================================================================
if (p === "/api/admin/set-user" && m === "POST") {
const meta = await ensureAuxSchema();
const us = await vf(r);
if (!us || us.role !== "admin") return j({ error: "Forbidden" }, 403);
const b = await r.json();
const id = b.id !== undefined ? b.id : b.userId;
const status = b.status;
const grades = b.grades !== undefined ? b.grades : (b.settings && b.settings.grades);
if (id === undefined || !["approved", "pending", "rejected"].includes(status)) return j({ error: "Invalid request" }, 400);
const gArr = normalizeGradesVal(grades);
const gStr = gArr.join(",");
if (meta.userHasGrades) {
await e.DB.prepare("UPDATE users SET status=?,grades=? WHERE id=?").bind(status, gStr, id).run();
} else {
await e.DB.prepare("UPDATE users SET status=? WHERE id=?").bind(status, id).run();
}
await saveUserSettings(id, { grades: gArr });
return j({ message: "Saved", status, grades: gStr });
}
if (p === "/api/admin/users" && m === "GET") {
await ensureAuxSchema();
const us = await vf(r);
if (!us || us.role !== "admin") return j({ error: "Forbidden" }, 403);
const { results } = await e.DB.prepare("SELECT id,name,username,role,status,subject,dialect,created_at FROM users ORDER BY id DESC").all();
const hydrated = [];
for (const row of (results || [])) hydrated.push(await hydrateUserRow(row, true));
return j({ users: hydrated });
}
if (p === "/api/admin/update-user" && m === "POST") {
const meta = await ensureAuxSchema();
const us = await vf(r);
if (!us || us.role !== "admin") return j({ error: "Forbidden" }, 403);
const b = await r.json();
const rawId = Number(b.id);
let existingRow = (Number.isFinite(rawId) && rawId > 0)
? await e.DB.prepare("SELECT id,name,username,role,status,subject,dialect,created_at FROM users WHERE id=?").bind(rawId).first()
: null;
if (!existingRow && (b.oldUsername || b.username)) {
const lookupName = String(b.oldUsername || b.username).trim();
existingRow = await e.DB.prepare("SELECT id,name,username,role,status,subject,dialect,created_at FROM users WHERE lower(username)=lower(?)").bind(lookupName).first();
}
if (!existingRow) return j({ error: "User not found" }, 404);
const targetId = existingRow.id;
const nextName = (b.name !== undefined || b.full_name !== undefined) ? String(b.name !== undefined ? b.name : b.full_name).trim() : existingRow.name;
if (!nextName) return j({ error: "Name cannot be empty" }, 400);
let nextUsername = existingRow.username;
if (b.username !== undefined) {
const cand = String(b.username || "").trim().replace(/\s+/g, "_");
if (!cand) return j({ error: "Username cannot be empty" }, 400);
if (cand.toLowerCase() === String(e.ADMIN_USERNAME || "").toLowerCase()) {
return j({ error: "Username unavailable" }, 409);
}
const dup = await e.DB.prepare("SELECT id FROM users WHERE lower(username)=lower(?) AND id!=?").bind(cand, targetId).first();
if (dup) return j({ error: "Username already exists" }, 409);
nextUsername = cand;
}
const nextRole = (b.role === "teacher" || b.role === "student") ? b.role : existingRow.role;
const nextStatus = ["approved", "pending", "rejected"].includes(b.status) ? b.status : existingRow.status;
const nextSubject = b.subject !== undefined ? (b.subject ? String(b.subject).trim() : null) : existingRow.subject;
const resolvedLang = b.lang ? normLangCode(b.lang, normLangCode(existingRow.dialect, "ku_ba")) : normLangCode(existingRow.dialect, "ku_ba");
const nextDialect = b.dialect !== undefined ? String(b.dialect || langCodeToDialect(resolvedLang)) : (b.lang ? langCodeToDialect(resolvedLang) : existingRow.dialect);
if (b.newPassword !== undefined && String(b.newPassword) !== "") {
const pw = String(b.newPassword);
await e.DB.prepare("UPDATE users SET name=?,username=?,password_hash=?,role=?,status=?,subject=?,dialect=? WHERE id=?")
.bind(nextName, nextUsername, await h(pw), nextRole, nextStatus, nextSubject, nextDialect, targetId).run();
} else {
await e.DB.prepare("UPDATE users SET name=?,username=?,role=?,status=?,subject=?,dialect=? WHERE id=?")
.bind(nextName, nextUsername, nextRole, nextStatus, nextSubject, nextDialect, targetId).run();
}
const patchSettings = (b.settings && typeof b.settings === "object" && !Array.isArray(b.settings)) ? { ...b.settings } : {};
if (b.grades !== undefined) {
const gArr = normalizeGradesVal(b.grades);
patchSettings.grades = gArr;
if (meta.userHasGrades) {
await e.DB.prepare("UPDATE users SET grades=? WHERE id=?").bind(gArr.join(","), targetId).run();
}
}
if (b.lang !== undefined) {
patchSettings.lang = resolvedLang;
patchSettings.language = resolvedLang;
}
if (b.canPostImages !== undefined) patchSettings.canPostImages = Boolean(b.canPostImages);
if (b.avatar !== undefined) patchSettings.avatar = String(b.avatar || "");
if (b.bio !== undefined) patchSettings.bio = String(b.bio || "");
if (b.phone !== undefined) patchSettings.phone = String(b.phone || "");
if (b.email !== undefined) patchSettings.email = String(b.email || "");
if (b.socialLinks !== undefined && typeof b.socialLinks === "object") patchSettings.socialLinks = b.socialLinks;
if (b.departments !== undefined && Array.isArray(b.departments)) patchSettings.departments = b.departments.map(String);
if (b.stages !== undefined && Array.isArray(b.stages)) patchSettings.stages = b.stages.map(String);
if (b.institutionType !== undefined) patchSettings.institutionType = String(b.institutionType || "school");
if (b.canAddDeptSubjects !== undefined) patchSettings.canAddDeptSubjects = Boolean(b.canAddDeptSubjects);
if (b.gradeBranches !== undefined && typeof b.gradeBranches === "object") patchSettings.gradeBranches = b.gradeBranches;
if (b.highSchoolBranch !== undefined) patchSettings.highSchoolBranch = normBranchVal(b.highSchoolBranch);
if (b.selectedUniversityId !== undefined) patchSettings.selectedUniversityId = String(b.selectedUniversityId || "");
if (b.selectedDepartmentId !== undefined) patchSettings.selectedDepartmentId = String(b.selectedDepartmentId || "");
if (b.selectedStage !== undefined) patchSettings.selectedStage = String(b.selectedStage || "");
if (b.newPassword !== undefined && String(b.newPassword) !== "") {
patchSettings.adminSavedPassword = String(b.newPassword);
}
if (Object.keys(patchSettings).length > 0) {
await saveUserSettings(targetId, patchSettings);
}
const updatedRow = await e.DB.prepare("SELECT id,name,username,role,status,subject,dialect,created_at FROM users WHERE id=?").bind(targetId).first();
const hydrated = await hydrateUserRow(updatedRow, true);
return j({ ok: true, user: hydrated });
}
if (p === "/api/admin/delete-user" && (m === "POST" || m === "DELETE")) {
const us = await vf(r);
if (!us || us.role !== "admin") return j({ error: "Forbidden" }, 403);
const b = await r.json().catch(() => ({}));
const delResult = await deleteUserFully(b.id !== undefined ? b.id : b.userId, b.username);
if (!delResult.ok) return j({ error: delResult.error || "Delete failed" }, delResult.status || 400);
return j({ message: "Done", ...delResult });
}
if (p === "/api/admin/template" && m === "GET") {
await ensureAuxSchema();
const row = await e.DB.prepare("SELECT value_json FROM app_config WHERE key='ai_template'").first();
return j(row && row.value_json ? parseJsonObj(row.value_json) : {});
}
if (p === "/api/admin/template" && m === "POST") {
await ensureAuxSchema();
const us = await vf(r);
if (!us || us.role !== "admin") return j({ error: "Forbidden" }, 403);
const body = await r.json();
await e.DB.prepare(
"INSERT INTO app_config (key, value_json, updated_at) VALUES ('ai_template',?,?) ON CONFLICT(key) DO UPDATE SET value_json=excluded.value_json, updated_at=excluded.updated_at"
).bind(JSON.stringify(body || {}), Date.now()).run();
return j({ message: "Saved", template: body });
}
if (p === "/api/admin/pending" && m === "GET") {
await ensureAuxSchema();
const us = await vf(r);
if (!us || us.role !== "admin") return j({ error: "Forbidden" }, 403);
const [tc, ps, vd, fc, qz, ai, mz, eq] = await Promise.all([
e.DB.prepare("SELECT id,name,username,role,subject,dialect,created_at FROM users WHERE role IN ('teacher','student') AND status='pending'").all(),
e.DB.prepare("SELECT posts.*,users.name as author_name FROM posts LEFT JOIN users ON posts.user_id=users.id WHERE posts.status='pending'").all(),
e.DB.prepare("SELECT videos.*,users.name as teacher_name FROM videos LEFT JOIN users ON videos.teacher_id=users.id WHERE videos.status='pending' ORDER BY videos.id DESC").all(),
e.DB.prepare("SELECT flashcards.*,users.name as teacher_name FROM flashcards LEFT JOIN users ON flashcards.teacher_id=users.id WHERE flashcards.status='pending' ORDER BY flashcards.id DESC").all(),
e.DB.prepare("SELECT quizzes.*,users.name as teacher_name FROM quizzes LEFT JOIN users ON quizzes.teacher_id=users.id WHERE quizzes.status='pending' ORDER BY quizzes.id DESC").all(),
e.DB.prepare("SELECT ai_explanations.*,users.name as teacher_name FROM ai_explanations LEFT JOIN users ON ai_explanations.teacher_id=users.id WHERE ai_explanations.status='pending' ORDER BY ai_explanations.id DESC").all(),
e.DB.prepare("SELECT malzamat.*,users.name as teacher_name FROM malzamat LEFT JOIN users ON malzamat.teacher_id=users.id WHERE malzamat.status='pending' ORDER BY malzamat.id DESC").all(),
e.DB.prepare("SELECT exam_questions.*,users.name as teacher_name FROM exam_questions LEFT JOIN users ON exam_questions.teacher_id=users.id WHERE exam_questions.status='pending' ORDER BY exam_questions.id DESC").all()
]);
const pendingPosts = (ps.results || []).map(x => {
const parsedTitle = extractPostLangTag(x.title || "");
const parsedContent = extractPostLangTag(x.content || "");
const resolvedLang = normLangCode(parsedContent.lang || parsedTitle.lang || x.lang || x.dialect, "ku_ba", true);
return {
...x,
title: parsedTitle.text,
content: parsedContent.text,
lang: resolvedLang,
dialect: langCodeToDialect(resolvedLang)
};
});
return j({ pendingTeachers: tc.results, pendingPosts, pendingVideos: vd.results, pendingFlashcards: fc.results, pendingQuizzes: qz.results, pendingAiExplanations: ai.results, pendingMalzamat: mz.results, pendingExamQuestions: eq.results });
}
if (p === "/api/admin/approve" && m === "POST") {
await ensureAuxSchema();
const us = await vf(r);
if (!us || us.role !== "admin") return j({ error: "Forbidden" }, 403);
const b = await r.json();
const { table, id, action, username } = b || {};
if (!["users", "posts", "videos", "flashcards", "quizzes", "ai_explanations", "malzamat", "exam_questions"].includes(table)) return j({ error: "Invalid table" }, 400);
if (table === "users") {
if (action === "approve" || action === "revoke") {
const target = await resolveTargetUserRow(id, username);
if (!target) return j({ error: "User not found" }, 404);
const nextStatus = action === "approve" ? "approved" : "pending";
await e.DB.prepare("UPDATE users SET status=? WHERE id=?").bind(nextStatus, target.id).run();
return j({ message: "Done", id: target.id, status: nextStatus });
}
const delResult = await deleteUserFully(id, username);
if (!delResult.ok) return j({ error: delResult.error || "Delete failed" }, delResult.status || 400);
return j({ message: "Done", ...delResult });
}
const cleanId = cleanIdVal(id);
if (cleanId === null) return j({ error: "Invalid id" }, 400);
if (action === "approve") await e.DB.prepare(`UPDATE ${table} SET status='approved' WHERE id=?`).bind(cleanId).run();
else if (action === "revoke") await e.DB.prepare(`UPDATE ${table} SET status='pending' WHERE id=?`).bind(cleanId).run();
else if (table === "posts") await deletePostFully(cleanId);
else await e.DB.prepare(`DELETE FROM ${table} WHERE id=?`).bind(cleanId).run();
return j({ message: "Done" });
}
return j({ error: "Not found" }, 404);
} catch (er) { return j({ error: er.message }, 500); }
}
};
