/**
 * Lumi Note — Google Apps Script backend (เก็บข้อมูลทั้งหมดใน Google Sheets)
 * ---------------------------------------------------------------------------
 * วิธีติดตั้ง (ดูรายละเอียดใน README.md หรือกด “ตัวช่วยตั้งค่า Google Sheets” ในแอพ):
 *   1) เปิด https://script.new (สร้างโปรเจกต์ Apps Script ใหม่ในบัญชี Google ของคุณ)
 *      — หรือ สร้าง Google Sheet ใหม่ → ส่วนขยาย (Extensions) → Apps Script ก็ได้
 *   2) วางไฟล์นี้เป็น Code.gs (ไม่ต้องวาง index.html — หน้าแอพโหลดจาก GitHub repo อัตโนมัติ)
 *      ถ้าไม่ได้สร้างจาก Google Sheet ระบบจะสร้างไฟล์ Google Sheet “Lumi Note — ข้อมูลสมุดโน้ต” ใน Drive ให้เอง
 *   3) รันฟังก์ชัน setup() หนึ่งครั้ง (อนุญาตสิทธิ์)
 *   4) Deploy → New deployment → Web app → Execute as: Me, Who has access: Anyone
 *   5) (ไม่บังคับ) Project Settings → Script properties → ANTHROPIC_API_KEY เพื่อใช้ AI สรุปเนื้อหา / จัดรูปแบบเอกสาร
 *
 * เวอร์ชัน 2.0.0 — ลงทะเบียน/เข้าสู่ระบบแยกกัน, เก็บประวัติการเข้าระบบ, ผู้ดูแลระบบจัดการบัญชีได้ทั้งหมด
 * เวอร์ชัน 2.4.0 — ใช้งานหลายบัญชีพร้อมกันได้ลื่น: ล็อกแยกรายบัญชี (บัญชีหนึ่งซิงค์อยู่ไม่ทำให้บัญชีอื่นรอ),
 *   ตรวจรหัสผ่านนอกล็อก, เขียนข้อมูลเป็นชุดเดียว, เช็ก “ไม่มีอะไรเปลี่ยน” จากแคชโดยไม่ต้องเปิดชีต,
 *   อ่านเนื้อหาระหว่างที่อุปกรณ์อื่นกำลังบันทึกได้ถูกต้องเสมอ
 * เวอร์ชัน 2.6.0 — ใช้แบบสคริปต์เดี่ยว (script.new) ได้: สร้างไฟล์ Google Sheet ให้อัตโนมัติแล้วจำไว้ใน SHEET_ID
 *   ผู้ดูแลระบบเริ่มต้น: ชื่อผู้ใช้ boss54 (ดู README) — เข้าสู่ระบบครั้งแรกแล้วควรเปลี่ยนรหัสผ่านทันที
 * เวอร์ชัน 2.8.0 — เพิ่ม action: format สำหรับหน้า “จัดรูปแบบเอกสาร” (AI จัดเกลาโครงสร้างเชิงลึกแบบ JSON Schema, ไม่สรุป คงเนื้อหาครบ)
 * เวอร์ชัน 2.9.0 — ทะเบียนรายชื่อกลาง (ชีต Directory): เซิร์ฟเวอร์หลัก (ที่มีบัญชีผู้ดูแล boss54) รับรายชื่อของผู้ที่ลงทะเบียน
 *   แบบ “Google Sheets ของฉันเอง” หรือ “ในเครื่องนี้” (เฉพาะชื่อบัญชี/ชื่อที่แสดง/วันลงทะเบียน/เข้าใช้ล่าสุด — ไม่มีรหัสผ่าน ไม่มีข้อมูลสมุด)
 *   แล้วแสดงในหน้า “จัดการบัญชี” ของผู้ดูแลรวมกับบัญชีในชีตนี้ • action ใหม่: directory, adminDirRemove • ping/me บอก registry
 * เวอร์ชัน 2.10.0 — ทะเบียนผู้ใช้กลาง Users_Registry: ทุกการลงทะเบียน/เข้าสู่ระบบ ไม่ว่าเลือกเก็บข้อมูลที่ไหน
 *   (☁️ Sheets กลาง • 🔗 Sheets ส่วนตัว • 💻 ในเครื่อง) ถูกบันทึกเป็นแถวในชีต Users_Registry ของเซิร์ฟเวอร์หลัก
 *   (ชื่อที่แสดง ชื่อผู้ใช้ วันลงทะเบียน เข้าใช้ล่าสุด จำนวนครั้ง ประเภทที่เก็บ อุปกรณ์ เวอร์ชันแอพ — ไม่มีรหัสผ่าน ไม่มีข้อมูลสมุด)
 *   • ชีต Directory เดิมถูกเปลี่ยนชื่อเป็น Users_Registry ให้อัตโนมัติ (ข้อมูลเดิมอยู่ครบ)
 *   • adminList เติมบัญชี Sheets กลางที่ยังไม่อยู่ในทะเบียนให้เอง + ส่ง stats (ทั้งหมด / ใหม่ 7 วัน / เข้าใช้ 24 ชม.)
 * เวอร์ชัน 2.11.0 — เพิ่ม action: ocr “อ่านภาพด้วย AI” (Claude vision ถอดข้อความจากภาพถ่าย/ลายมือ/ภาพตกแต่ง แม่นกว่า OCR ในเครื่อง)
 * เวอร์ชัน 2.27.0 — จัดการบัญชีผู้อื่นได้เฉพาะเจ้าของแอพ (ADMIN_USER) บัญชีเดียว: ตรวจที่เซิร์ฟเวอร์ทุกคำสั่ง admin*
 *   บัญชีแรกของชีตไม่เป็นผู้ดูแลอัตโนมัติแล้ว และสิทธิ์ admin ที่เคยให้บัญชีอื่นไว้ไม่มีผล
 *
 * โครงสร้างชีต:
 *   Users        : user | display | salt | hash | created | ver | role | status | lastLogin | logins
 *   i_<user>     : id | kind | updatedAt | srvAt | deleted | contentRev | meta(JSON)
 *   c_<user>     : id | rev | idx | total | data   (เนื้อหาสมุด แบ่งเป็นชิ้น ≤45,000 ตัวอักษร)
 *   a_<user>     : id | idx | total | data         (รูปภาพ/ไฟล์ — ไม่เปลี่ยนแปลง, id = hash)
 *   Users_Registry: key | user | display | storage | where | device | created | firstSeen | lastSeen | lastLogin | logins | appVer
 *                  (เฉพาะเซิร์ฟเวอร์หลัก — ผู้ลงทะเบียนทุกคน: storage = central / own / local • ไม่มีรหัสผ่าน/ข้อมูลสมุด)
 * ข้อมูลจะไม่ถูกลบอัตโนมัติ — ลบเฉพาะเมื่อผู้ใช้กด “ลบถาวร” (action: purge) เท่านั้น
 */

var CHUNK = 45000;
var TOKEN_DAYS = 180;
var USER_RE = /^[a-zA-Z0-9฀-๿_-]{3,32}$/;
var CLAUDE_MODEL = 'claude-opus-5-5';
var SERVER_VERSION = '2.27.0';
var APP_TITLE = 'สมุดโน้ตของฉัน';
/* ผู้ดูแลระบบหลัก — สร้างบัญชีให้อัตโนมัติเมื่อเข้าสู่ระบบครั้งแรกด้วยรหัสผ่านเริ่มต้น
   (เก็บเฉพาะค่า hash ของรหัสผ่านที่ฝั่งแอพส่งมา ไม่เก็บรหัสผ่านจริง) */
var ADMIN_USER = 'boss54';
var ADMIN_DEFAULT_HASH = '063c259bac430a8b64d7aa9f0744b5028a5ab0e0de8b0e32f6448ee459a676cc';
var USER_COLS = ['user', 'display', 'salt', 'hash', 'created', 'ver', 'role', 'status', 'lastLogin', 'logins'];

/* ---------------- entry points ---------------- */
var GH_REPO = 'boss5104/note', GH_BRANCH = 'main', GH_FILE = 'index.html';
var INDEX_CACHE_SEC = 300;   // ใช้เมื่อเช็ก commit ล่าสุดไม่ได้

function doGet(e) {
  var html = loadIndex_(e && e.parameter && e.parameter.refresh);
  var out = HtmlService.createHtmlOutput(html)
    .setTitle(APP_TITLE)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover')
    .addMetaTag('apple-mobile-web-app-capable', 'yes')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  try { out.setFaviconUrl('https://raw.githubusercontent.com/' + GH_REPO + '/' + GH_BRANCH + '/icons/favicon-64.png'); } catch (err) {}
  return out;
}

/**
 * โหลด index.html จาก GitHub — แก้ไฟล์ใน repo แล้ว push → แอพอัปเดตเอง (ไม่ต้องวางโค้ดใน Apps Script)
 * 1) เช็ก commit ล่าสุดของ branch (ทุก 60 วินาที หรือทันทีเมื่อเปิดด้วย ?refresh=1)
 * 2) ดึงไฟล์ตาม commit นั้น (ไม่ติดแคช CDN) แล้วเก็บแคช 6 ชม. ต่อ commit
 * 3) ถ้าเช็ก commit ไม่ได้ → ใช้ไฟล์ใน branch ตรง ๆ (แคช 5 นาที) → สำเนาล่าสุดที่โหลดได้ → ไฟล์ HTML "index" ในโปรเจกต์
 * ตั้ง Script property INDEX_URL เพื่อบังคับใช้ URL อื่นแทน
 */
function loadIndex_(refresh) {
  var cache = CacheService.getScriptCache(), custom = prop_('INDEX_URL');
  var sha = custom ? null : latestSha_(cache, refresh);
  if (sha) {
    var key = 'ix' + sha.slice(0, 12), hit = cacheGet_(cache, key);
    if (hit) return hit;
    var body = fetchHtml_('https://raw.githubusercontent.com/' + GH_REPO + '/' + sha + '/' + GH_FILE);
    if (body) { cachePut_(cache, key, body, 21600); cachePut_(cache, 'idxGood', body, 21600); return body; }
  }
  if (!refresh) { var hit2 = cacheGet_(cache, 'idx'); if (hit2) return hit2; }
  var url = custom || 'https://raw.githubusercontent.com/' + GH_REPO + '/' + GH_BRANCH + '/' + GH_FILE;
  var body2 = fetchHtml_(url + (url.indexOf('?') < 0 ? '?' : '&') + 't=' + Date.now());
  if (body2) { cachePut_(cache, 'idx', body2, INDEX_CACHE_SEC); cachePut_(cache, 'idxGood', body2, 21600); return body2; }
  var good = cacheGet_(cache, 'idxGood'); if (good) return good;
  try { return HtmlService.createHtmlOutputFromFile('index').getContent(); } catch (err) {}
  return '<!DOCTYPE html><meta charset="utf-8"><body style="font-family:sans-serif;padding:40px">'
    + '<h2>โหลดหน้าแอพไม่สำเร็จ</h2><p>ตรวจสอบว่า ' + url + ' เปิดได้ (repo ต้องเป็น public) แล้วรีเฟรชอีกครั้ง</p></body>';
}
function latestSha_(cache, refresh) {
  var c = !refresh && cache.get('ghsha'); if (c) return c;
  try {
    var r = UrlFetchApp.fetch('https://api.github.com/repos/' + GH_REPO + '/commits/' + GH_BRANCH, { muteHttpExceptions: true, headers: { Accept: 'application/vnd.github.sha', 'User-Agent': 'lumi-note-apps-script' } });
    var sha = r.getContentText().trim();
    if (r.getResponseCode() === 200 && /^[0-9a-f]{40}$/.test(sha)) { cache.put('ghsha', sha, 60); return sha; }
    console.warn('GitHub commits API HTTP ' + r.getResponseCode());
  } catch (err) { console.warn('เช็ก commit ล่าสุดไม่ได้: ' + err); }
  return null;
}
function fetchHtml_(url) {
  try {
    var r = UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: true }), body = r.getContentText('UTF-8');
    if (r.getResponseCode() === 200 && body.indexOf('<html') >= 0) return body;
    console.warn(url + ' → HTTP ' + r.getResponseCode());
  } catch (err) { console.warn('โหลด ' + url + ' ไม่ได้: ' + err); }
  return null;
}
// CacheService เก็บได้ค่าละ ≤100KB → แบ่งเป็นชิ้น (30,000 ตัวอักษร ≈ 90KB แม้เป็นภาษาไทยทั้งหมด)
function cachePut_(cache, key, s, sec) {
  var parts = {}, n = Math.ceil(s.length / 30000);
  for (var i = 0; i < n; i++) parts[key + '_' + i] = s.slice(i * 30000, (i + 1) * 30000);
  parts[key + '_n'] = String(n);
  try { cache.putAll(parts, sec); } catch (err) { console.warn('cache: ' + err); }
}
function cacheGet_(cache, key) {
  var n = +cache.get(key + '_n'); if (!n) return null;
  var keys = []; for (var i = 0; i < n; i++) keys.push(key + '_' + i);
  var got = cache.getAll(keys), out = '';
  for (var j = 0; j < n; j++) { if (got[keys[j]] == null) return null; out += got[keys[j]]; }
  return out;
}

function doPost(e) {
  var out = handle_(e && e.postData ? e.postData.contents : '{}');
  return ContentService.createTextOutput(out).setMimeType(ContentService.MimeType.JSON);
}

/** เรียกผ่าน google.script.run.api(jsonString) เมื่อเปิดแอพจากลิงก์ Apps Script */
function api(reqString) { return handle_(reqString); }

function handle_(raw) {
  try { ensureSheet_(); } catch (err) { console.warn('ensureSheet: ' + err); }
  var req;
  try { req = JSON.parse(raw || '{}'); } catch (err) { return JSON.stringify({ ok: false, error: 'คำขอไม่ถูกต้อง', code: 'BAD' }); }
  try {
    var res = route_(req);
    res.ok = true;
    return JSON.stringify(res);
  } catch (err) {
    var code = err && err.code || 'SERVER';
    if (code === 'SERVER') console.error(err && err.stack || err);
    return JSON.stringify({ ok: false, error: String(err && err.message || err), code: code });
  }
}

function fail_(msg, code) { var e = new Error(msg); e.code = code || 'BAD'; throw e; }

function route_(req) {
  var a = req.action;
  if (a === 'ping') return { sheet: ss_().getName(), ai: !!prop_('ANTHROPIC_API_KEY'), time: Date.now(), version: SERVER_VERSION, registerOpen: registerOpen_(), url: webAppUrl_(), registry: isRegistry_() };
  if (a === 'directory') return directoryReport_(req);                       // รายชื่อจากแอพที่เก็บข้อมูลที่อื่น (ไม่ต้องมี token)
  if (a === 'login') return regAfter_(login_(req.username, req.passHash), req);
  if (a === 'register') return regAfter_(register_(req.username, req.display, req.passHash), req);
  if (a === 'auth') return auth_(req.username, req.passHash);              // แอพรุ่นเก่า (เข้าสู่ระบบหรือลงทะเบียนอัตโนมัติ)
  var user = verify_(req.token);
  if (a.indexOf('admin') === 0) return admin_(user, a, req);
  switch (a) {
    case 'me': var me = findUser_(user); return { user: user, display: me ? me.display : user, role: me ? roleOf_(me) : 'user', url: webAppUrl_(), registry: isRegistry_() };
    case 'pull': return pull_(user, +req.since || 0);
    case 'push': return withUserLock_(user, function () { return push_(user, req); });
    case 'getContent': return { contents: getContent_(user, req.ids || []) };
    case 'getAssets': return { assets: getAssets_(user, req.ids || []) };
    case 'purge': return withUserLock_(user, function () { return purge_(user, req.ids || []); });
    case 'changePassword': return withLock_(function () { return changePassword_(user, req.oldHash, req.newHash); });
    case 'updateProfile': return withLock_(function () { return updateProfile_(user, req); });
    case 'renameUser': return renameUser_(user, req.username, req.passHash, req.newHash);
    case 'summarize': return summarize_(req);
    case 'examsheet': return examSheet_(req);
    case 'format': return format_(req);
    case 'ocr': return ocr_(req);
  }
  fail_('ไม่รู้จักคำสั่ง ' + a);
}

/* ---------------- helpers ---------------- */
/* ลิงก์ Web app (ให้แอพใช้รีเฟรชตัวเองเมื่อมีเวอร์ชันใหม่) */
function webAppUrl_() { try { return ScriptApp.getService().getUrl() || ''; } catch (e) { return ''; } }
function prop_(k) { return PropertiesService.getScriptProperties().getProperty(k); }
var _ss = null;
function ss_() {
  if (_ss) return _ss;
  var id = prop_('SHEET_ID');
  if (id) _ss = SpreadsheetApp.openById(id);
  else { try { _ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (err) { _ss = null; } }
  if (!_ss) _ss = createSheetFile_(false);
  if (!_ss) fail_('ไม่พบ Google Sheet — ตั้งค่า Script property SHEET_ID', 'SERVER');
  return _ss;
}
/* สคริปต์เดี่ยว (สร้างจาก script.new ไม่ได้ผูกกับชีต) → สร้างไฟล์ Google Sheet ใน Drive ของเจ้าของให้ครั้งเดียว
   เรียกตอนต้นคำขอ (ยังไม่ถือล็อกใด ๆ) เพื่อไม่ให้ล็อกซ้อนกัน */
function ensureSheet_() {
  if (_ss || prop_('SHEET_ID')) return;
  var a = null; try { a = SpreadsheetApp.getActiveSpreadsheet(); } catch (err) {}
  if (a) { _ss = a; return; }
  _ss = createSheetFile_(true);
}
function createSheetFile_(locking) {
  var lock = locking ? LockService.getScriptLock() : null;
  if (lock && !lock.tryLock(30000)) fail_('เซิร์ฟเวอร์ไม่ว่าง ลองใหม่อีกครั้ง', 'BUSY');
  try {
    var id = prop_('SHEET_ID'); if (id) return SpreadsheetApp.openById(id);
    var ss = SpreadsheetApp.create('Lumi Note — ข้อมูลสมุดโน้ต');
    PropertiesService.getScriptProperties().setProperty('SHEET_ID', ss.getId());
    return ss;
  } finally { if (lock) lock.releaseLock(); }
}
function sheet_(name, headers) {
  var ss = ss_(), sh = ss.getSheetByName(name);
  if (!sh) {
    try { sh = ss.insertSheet(name); }
    catch (err) { SpreadsheetApp.flush(); sh = ss.getSheetByName(name); if (sh) return sh; throw err; }   // อีกคำขอสร้างไปพร้อมกันแล้ว
    sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
    sh.setFrozenRows(1);
    sh.getRange(1, 1, sh.getMaxRows(), headers.length).setNumberFormat('@');
  }
  return sh;
}
function enc_(s) { return '~' + s; }                          // กันไม่ให้ Sheets ตีความเป็นสูตร/ตัวเลข
function dec_(v) { v = String(v == null ? '' : v); return v.charAt(0) === '~' ? v.slice(1) : v; }
function hex_(bytes) { return bytes.map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join(''); }
function sha_(s) { return hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)); }
/* ล็อกรวม — ใช้เฉพาะงานสั้น ๆ ที่แตะชีต Users (ลงทะเบียน/บันทึกการเข้าใช้/ผู้ดูแลระบบ) */
function withLock_(fn) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) fail_('เซิร์ฟเวอร์ไม่ว่าง ลองใหม่อีกครั้ง', 'BUSY');
  try { return fn(); } finally { SpreadsheetApp.flush(); lock.releaseLock(); }
}
/* ล็อกรายบัญชี — บัญชีหนึ่งกำลังบันทึกงาน ไม่ทำให้บัญชีอื่นต้องรอ (แต่ละบัญชีมีชีตของตัวเอง)
   จองสิทธิ์ใน CacheService ภายใต้ล็อกรวมเพียงเสี้ยววินาที; ถ้าคำขอค้าง สิทธิ์หมดอายุเองใน 5 นาที */
var USER_LOCK_SEC = 300;
function withUserLock_(user, fn) {
  var cache = CacheService.getScriptCache(), key = 'lk_' + sheetKey_(user), token = Utilities.getUuid(), until = Date.now() + 45000, got = false;
  while (!got) {
    var lock = LockService.getScriptLock();
    if (!lock.tryLock(10000)) fail_('เซิร์ฟเวอร์ไม่ว่าง ลองใหม่อีกครั้ง', 'BUSY');
    try { if (!cache.get(key)) { cache.put(key, token, USER_LOCK_SEC); got = true; } } finally { lock.releaseLock(); }
    if (got) break;
    if (Date.now() > until) fail_('อุปกรณ์อื่นของบัญชีนี้กำลังบันทึกอยู่ ลองใหม่อีกครั้ง', 'BUSY');
    Utilities.sleep(120 + Math.floor(Math.random() * 180));
  }
  try { return fn(); }
  finally { SpreadsheetApp.flush(); try { if (cache.get(key) === token) cache.remove(key); } catch (err) {} }
}
/* เวลาที่ข้อมูลของบัญชีเปลี่ยนล่าสุด — ให้ pull ตอบ “ไม่มีอะไรใหม่” ได้ทันทีโดยไม่ต้องเปิดชีต */
function markChanged_(user) { try { CacheService.getScriptCache().put('chg_' + sheetKey_(user), String(Date.now()), 21600); } catch (err) {} }
function lastChanged_(user) { try { var v = CacheService.getScriptCache().get('chg_' + sheetKey_(user)); return v ? +v : 0; } catch (err) { return 0; } }
function sheetKey_(user) { return user.replace(/[^a-zA-Z0-9_-]/g, function (c) { return 'u' + c.charCodeAt(0).toString(16); }).slice(0, 90); }
function rowsById_(sh, ids) {
  // ค้นหาแถวด้วย TextFinder (ไม่ต้องอ่านทั้งชีต) → { id: [rowNumbers] }
  var out = {};
  if (sh.getLastRow() < 2) return out;
  var col = sh.getRange(2, 1, sh.getLastRow() - 1, 1);
  ids.forEach(function (id) {
    var found = col.createTextFinder(enc_(id)).matchEntireCell(true).matchCase(true).findAll();
    out[id] = found.map(function (r) { return r.getRow(); }).sort(function (a, b) { return a - b; });
  });
  return out;
}
function deleteRows_(sh, rows) {
  rows = rows.slice().sort(function (a, b) { return b - a; });
  var i = 0;
  while (i < rows.length) {                                    // ลบเป็นช่วงต่อเนื่องเพื่อความเร็ว
    var end = rows[i], start = end;
    while (i + 1 < rows.length && rows[i + 1] === start - 1) { i++; start--; }
    sh.deleteRows(start, end - start + 1); i++;
  }
}
function chunks_(s) { var out = []; for (var i = 0; i < s.length; i += CHUNK) out.push(s.slice(i, i + CHUNK)); return out.length ? out : ['']; }

/* ---------------- auth ---------------- */
function users_() {
  var sh = sheet_('Users', USER_COLS);
  if (sh.getLastColumn() < USER_COLS.length) {                // อัปเกรดชีตจากเวอร์ชัน 1 (6 คอลัมน์)
    sh.getRange(1, 1, 1, USER_COLS.length).setValues([USER_COLS]).setFontWeight('bold');
    sh.getRange(1, 7, sh.getMaxRows(), USER_COLS.length - 6).setNumberFormat('@');
  }
  return sh;
}
function rowToUser_(row, v) {
  return { row: row, user: dec_(v[0]), display: dec_(v[1]), salt: dec_(v[2]), hash: dec_(v[3]), created: +dec_(v[4]) || 0, ver: +dec_(v[5]) || 1,
    role: dec_(v[6]) || '', status: dec_(v[7]) || 'active', lastLogin: +dec_(v[8]) || 0, logins: +dec_(v[9]) || 0 };
}
function findUser_(key) {
  var sh = users_(), last = sh.getLastRow();
  if (last < 2) return null;
  var r = sh.getRange(2, 1, last - 1, 1).createTextFinder(enc_(key)).matchEntireCell(true).matchCase(true).findNext();
  if (!r) return null;
  var row = r.getRow();
  return rowToUser_(row, sh.getRange(row, 1, 1, USER_COLS.length).getValues()[0]);
}
function allUsers_() {
  var sh = users_(), last = sh.getLastRow(); if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, USER_COLS.length).getValues().map(function (v, i) { return rowToUser_(i + 2, v); }).filter(function (u) { return u.user; });
}
function writeUser_(u) {
  users_().getRange(u.row, 1, 1, USER_COLS.length).setValues([[enc_(u.user), enc_(u.display), enc_(u.salt), enc_(u.hash), enc_(String(u.created)), enc_(String(u.ver)),
    enc_(u.role || ''), enc_(u.status || 'active'), enc_(String(u.lastLogin || '')), enc_(String(u.logins || 0))]]);
  CacheService.getScriptCache().remove('ver_' + sheetKey_(u.user));
}
function appendUser_(u) {
  var sh = users_();
  sh.appendRow([enc_(u.user), enc_(u.display), enc_(u.salt), enc_(u.hash), enc_(String(u.created)), enc_(String(u.ver)), enc_(u.role || ''), enc_(u.status || 'active'), enc_(String(u.lastLogin || '')), enc_(String(u.logins || 0))]);
  u.row = sh.getLastRow();
  return u;
}
/* 2.27 เจ้าของแอพ (ADMIN_USER) เป็นผู้ดูแลเพียงบัญชีเดียว — ค่า role = admin ของบัญชีอื่นที่เคยบันทึกไว้ในชีต Users ไม่มีผลแล้ว */
function roleOf_(u) { return u && u.user === ADMIN_USER ? 'admin' : 'user'; }
function registerOpen_() { return prop_('REGISTER_OPEN') !== 'false'; }
function stretch_(salt, passHash) { var h = salt + ':' + passHash; for (var i = 0; i < 300; i++) h = sha_(salt + h); return h; }
function checkInput_(username, passHash) {
  username = String(username || '').trim();
  if (!USER_RE.test(username)) fail_('ชื่อผู้ใช้ 3–32 ตัว ใช้ได้ ก-ฮ a-z 0-9 _ -');
  if (!/^[0-9a-f]{64}$/.test(String(passHash || ''))) fail_('ข้อมูลรหัสผ่านไม่ถูกต้อง');
  return username;
}
function newUser_(key, display, passHash, role) {
  var salt = Utilities.getUuid();
  return { user: key, display: display || key, salt: salt, hash: stretch_(salt, passHash), created: Date.now(), ver: 1, role: role || '', status: 'active', lastLogin: 0, logins: 0 };
}
function session_(u, created) {
  return { user: u.user, display: u.display, token: makeToken_(u.user, u.ver), created: !!created, role: roleOf_(u), lastLogin: u.prevLogin || 0, logins: u.logins };
}
function touchLogin_(u) { u.prevLogin = u.lastLogin; u.lastLogin = Date.now(); u.logins = (u.logins || 0) + 1; writeUser_(u); }
function login_(username, passHash) {
  username = checkInput_(username, passHash);
  var key = username.toLowerCase();
  // ตรวจรหัสผ่าน (งานหนัก) และหน่วงเวลาเมื่อผิด นอกล็อก → คนอื่นเข้าสู่ระบบพร้อมกันได้ไม่ต้องรอ
  var u = findUser_(key);
  if (!u) {
    if (key === ADMIN_USER && passHash === ADMIN_DEFAULT_HASH && !allUsers_().length) return register_(username, username, passHash);   // เฉพาะเซิร์ฟเวอร์ใหม่ที่ยังไม่มีบัญชี
    Utilities.sleep(400); fail_('ไม่พบบัญชี “' + username + '” — กด “ลงทะเบียน” เพื่อสร้างบัญชีใหม่', 'NOUSER');
  }
  if (stretch_(u.salt, passHash) !== u.hash) { Utilities.sleep(600); fail_('รหัสผ่านไม่ถูกต้อง', 'PASSWORD'); }
  if (u.status === 'disabled') fail_('บัญชีนี้ถูกระงับการใช้งาน — ติดต่อผู้ดูแลระบบ', 'DISABLED');
  return withLock_(function () {
    var cur = findUser_(key);                                  // อ่านใหม่ในล็อก (แถวอาจเลื่อน/ข้อมูลอาจเปลี่ยน)
    if (!cur || cur.hash !== u.hash) fail_('บัญชีมีการเปลี่ยนแปลง กรุณาเข้าสู่ระบบใหม่', 'PASSWORD');
    if (cur.status === 'disabled') fail_('บัญชีนี้ถูกระงับการใช้งาน — ติดต่อผู้ดูแลระบบ', 'DISABLED');
    touchLogin_(cur);
    return session_(cur, false);
  });
}
function register_(username, display, passHash) {
  username = checkInput_(username, passHash);
  var key = username.toLowerCase();
  display = String(display || '').trim().slice(0, 40) || username;
  var isAdmin = key === ADMIN_USER;
  /* บัญชีผู้ดูแลเริ่มต้นสร้างได้เฉพาะเซิร์ฟเวอร์ใหม่ที่ยังไม่มีบัญชี — Google Sheets ส่วนตัวของคนอื่นจึงไม่มีใครเข้ามาเป็นผู้ดูแลแทนได้ */
  if (isAdmin && (passHash !== ADMIN_DEFAULT_HASH || allUsers_().length)) fail_('ชื่อผู้ใช้นี้สงวนไว้สำหรับผู้ดูแลระบบ', 'RESERVED');
  if (!isAdmin && !registerOpen_()) fail_('ผู้ดูแลระบบปิดการลงทะเบียนชั่วคราว', 'CLOSED');
  if (findUser_(key)) fail_('ชื่อผู้ใช้ “' + username + '” ถูกใช้แล้ว — ลองชื่ออื่น หรือเข้าสู่ระบบแทน', 'EXISTS');
  var fresh = newUser_(key, display, passHash, isAdmin ? 'admin' : '');   // hash รหัสผ่านนอกล็อก
  var s = withLock_(function () {
    if (findUser_(key)) fail_('ชื่อผู้ใช้ “' + username + '” ถูกใช้แล้ว — ลองชื่ออื่น หรือเข้าสู่ระบบแทน', 'EXISTS');
    var u = appendUser_(fresh);
    touchLogin_(u);
    if (key === ADMIN_USER) try { CacheService.getScriptCache().remove('isreg'); } catch (err) {}
    return session_(u, true);
  });
  try { itemsSheet_(key); } catch (err) {}                   // สร้างชีตข้อมูลนอกล็อก (สร้างเองภายหลังได้ถ้าพลาด)
  return s;
}
/* แอพรุ่นเก่า: ถ้ายังไม่มีบัญชีจะลงทะเบียนให้อัตโนมัติ */
function auth_(username, passHash) {
  username = checkInput_(username, passHash);
  if (findUser_(username.toLowerCase())) return login_(username, passHash);
  return register_(username, username, passHash);
}

/* ---------------- admin (จัดการบัญชีทั้งหมด) ---------------- */
function publicUser_(u) {
  var sh = ss_().getSheetByName('i_' + sheetKey_(u.user));
  return { user: u.user, display: u.display, role: roleOf_(u), status: u.status || 'active', created: u.created, lastLogin: u.lastLogin, logins: u.logins,
    items: sh ? Math.max(0, sh.getLastRow() - 1) : 0, owner: u.user === ADMIN_USER };
}
function admin_(user, a, req) {
  var me = findUser_(user);
  if (!me || me.user !== ADMIN_USER || me.status === 'disabled') fail_('เฉพาะเจ้าของแอพเท่านั้น', 'FORBIDDEN');
  if (a === 'adminList') {
    var reg = isRegistry_(), all = allUsers_();
    if (reg) try { withLock_(function () { registrySyncCentral_(all); }); } catch (err) { console.warn('registry sync: ' + err); }
    var outside = reg ? directoryList_().filter(function (d) { return d.mode !== 'central'; }) : [];
    return { users: all.map(publicUser_), registerOpen: registerOpen_(), version: SERVER_VERSION, registry: reg, url: webAppUrl_(), outside: outside,
      sheet: reg ? REG_SHEET : '', stats: registryStats_(all, outside) };
  }
  if (a === 'adminDirRemove') return withLock_(function () { return { removed: directoryRemove_(String(req.key || '')) }; });
  if (a === 'adminConfig') {
    if (req.registerOpen != null) PropertiesService.getScriptProperties().setProperty('REGISTER_OPEN', req.registerOpen ? 'true' : 'false');
    return { registerOpen: registerOpen_() };
  }
  if (a === 'adminRename') {
    var name = checkInput_(req.username, req.newHash), nk = name.toLowerCase(), tk = String(req.target || '').toLowerCase();
    if (tk === ADMIN_USER) fail_('เปลี่ยนชื่อผู้ใช้ของผู้ดูแลระบบหลักไม่ได้');
    if (tk === user) fail_('เปลี่ยนชื่อผู้ใช้ของตัวเองที่ ตั้งค่า → บัญชี');
    if (nk === ADMIN_USER) fail_('ชื่อผู้ใช้นี้สงวนไว้สำหรับผู้ดูแลระบบ', 'RESERVED');
    var salt = Utilities.getUuid(), hash = stretch_(salt, req.newHash);       // งานหนักทำนอกล็อก
    return withUserLock_(tk, function () {
      return withLock_(function () {
        var t = findUser_(tk); if (!t) fail_('ไม่พบบัญชี', 'NOUSER');
        if (findUser_(nk)) fail_('ชื่อผู้ใช้ “' + name + '” ถูกใช้แล้ว', 'EXISTS');
        var oldKey = t.user;
        moveUser_(t, nk, name, salt, hash);
        try { if (isRegistry_()) directoryRemove_('central|' + oldKey); } catch (err) {}
        return { user: publicUser_(t) };
      });
    });
  }
  return withLock_(function () {
    if (a === 'adminCreate') {
      var name = checkInput_(req.username, req.passHash), key = name.toLowerCase();
      if (findUser_(key)) fail_('ชื่อผู้ใช้นี้ถูกใช้แล้ว', 'EXISTS');
      var nu = appendUser_(newUser_(key, String(req.display || '').trim().slice(0, 40) || name, req.passHash, ''));
      itemsSheet_(key);
      return { user: publicUser_(nu) };
    }
    var t = findUser_(String(req.target || '').toLowerCase());
    if (!t) fail_('ไม่พบบัญชี', 'NOUSER');
    var protectedUser = t.user === ADMIN_USER || t.user === user;
    if (a === 'adminReset') {
      if (!/^[0-9a-f]{64}$/.test(String(req.newHash || ''))) fail_('ข้อมูลรหัสผ่านไม่ถูกต้อง');
      t.salt = Utilities.getUuid(); t.hash = stretch_(t.salt, req.newHash); t.ver++; writeUser_(t);
      return { user: publicUser_(t) };
    }
    if (a === 'adminUpdate') {
      if (req.display != null) t.display = String(req.display).trim().slice(0, 40) || t.display;
      if (req.role != null) fail_('มีผู้ดูแลระบบได้เพียงบัญชีเจ้าของเท่านั้น', 'FORBIDDEN');
      if (req.status != null) {
        if (protectedUser) fail_('ระงับบัญชีนี้ไม่ได้');
        var st = req.status === 'disabled' ? 'disabled' : 'active';
        if (st === 'disabled' && t.status !== 'disabled') t.ver++;            // ออกจากระบบทุกอุปกรณ์ทันที
        t.status = st;
      }
      if (req.logoutAll) t.ver++;
      writeUser_(t);
      return { user: publicUser_(t) };
    }
    if (a === 'adminDelete') {
      if (protectedUser) fail_('ลบบัญชีนี้ไม่ได้');
      var ss = ss_();
      ['i_', 'c_', 'a_'].forEach(function (p) { var sh = ss.getSheetByName(p + sheetKey_(t.user)); if (sh) ss.deleteSheet(sh); });
      users_().deleteRow(t.row);
      try { if (isRegistry_()) directoryRemove_('central|' + t.user); } catch (err) {}
      CacheService.getScriptCache().remove('ver_' + sheetKey_(t.user));
      return { deleted: t.user };
    }
    fail_('ไม่รู้จักคำสั่ง ' + a);
  });
}
/* ---------------- ทะเบียนผู้ใช้กลาง (Users_Registry) ----------------
   ทุกคนที่ลงทะเบียน/เข้าสู่ระบบ ไม่ว่าเก็บข้อมูลที่ไหน:
     central = บัญชีใน Google Sheets กลางนี้ (เซิร์ฟเวอร์บันทึกเองตอน register/login)
     own     = “Google Sheets ของฉันเอง” • local = “ในเครื่องนี้” (แอพส่งเฉพาะรายชื่อมาที่ action: directory)
   ข้อมูลสมุด/รหัสผ่านอยู่ที่ของเขาเสมอ ที่นี่เก็บแค่ ชื่อผู้ใช้ ชื่อที่แสดง ที่เก็บ วันลงทะเบียน เข้าใช้ล่าสุด จำนวนครั้ง
   เซิร์ฟเวอร์หลัก = ชีตที่มีบัญชีผู้ดูแลหลัก (boss54) • บังคับได้ด้วย Script property REGISTRY = true / false */
var REG_SHEET = 'Users_Registry';
var DIR_COLS = ['key', 'user', 'display', 'storage', 'where', 'device', 'created', 'firstSeen', 'lastSeen', 'lastLogin', 'logins', 'appVer'];
var DIR_MAX = 5000;
function isRegistry_() {
  var p = prop_('REGISTRY'); if (p === 'true') return true; if (p === 'false') return false;
  var c = CacheService.getScriptCache(), v = c.get('isreg');
  if (v) return v === '1';
  var u = null; try { u = findUser_(ADMIN_USER); } catch (err) {}
  var yes = !!(u && roleOf_(u) === 'admin');
  c.put('isreg', yes ? '1' : '0', 600);
  return yes;
}
function dirSheet_() {
  var ss = ss_(), sh = ss.getSheetByName(REG_SHEET);
  if (!sh) {
    var old = ss.getSheetByName('Directory');                     // อัปเกรดจาก 2.9.0: ใช้ชีตเดิม (ข้อมูลอยู่ครบ)
    if (old) { old.setName(REG_SHEET); old.getRange(1, 1, 1, DIR_COLS.length).setValues([DIR_COLS]).setFontWeight('bold'); sh = old; }
  }
  sh = sh || sheet_(REG_SHEET, DIR_COLS);
  if (!sh.getFrozenRows()) try { sh.setFrozenRows(1); } catch (err) {}
  return sh;
}
/* บันทึก/อัปเดตบัญชี Sheets กลางในทะเบียน (ไม่ให้การเข้าสู่ระบบล้มเพราะทะเบียน) */
function regAfter_(s, req) {
  try {
    if (s && s.user && isRegistry_()) {
      var u = findUser_(s.user);
      if (u) withLock_(function () { registryUpsert_([centralRow_(u, dirClip_(req && req.deviceName, 60), dirClip_(req && req.appVer, 12))]); });
    }
  } catch (err) { console.warn('registry: ' + err); }
  return s;
}
function centralRow_(u, device, appVer) {
  return { key: 'central|' + u.user, user: u.user, display: u.display || u.user, mode: 'central', where: '', device: device || '', created: u.created || 0,
    lastLogin: u.lastLogin || 0, logins: u.logins || 0, appVer: appVer || '', seen: !!u.lastLogin };
}
/* upsert หลายแถวในครั้งเดียว (เรียกในล็อก) — แถวใหม่ต่อท้าย แถวเดิมเขียนทับเฉพาะที่เปลี่ยน */
function registryUpsert_(rows) {
  var sh = dirSheet_(), last = sh.getLastRow(), n = DIR_COLS.length;
  var vals = last > 1 ? sh.getRange(2, 1, last - 1, n).getValues() : [], keys = vals.map(function (v) { return dec_(v[0]); });
  var t = Date.now(), add = [], saved = 0;
  rows.forEach(function (r) {
    var i = keys.indexOf(r.key);
    if (i >= 0) {
      var cur = vals[i], created = +dec_(cur[6]) || 0;
      if (r.created && (!created || r.created < created)) created = r.created;
      var devName = dec_(cur[5]);
      if (r.device && devName.indexOf(r.device) < 0) devName = (r.device + (devName ? ' • ' + devName : '')).slice(0, 60);
      var row = [enc_(r.key), enc_(r.user), enc_(r.display), enc_(r.mode), enc_(r.where), enc_(devName), enc_(String(created)), enc_(dec_(cur[7]) || String(t)),
        enc_(String(r.seen === false ? (+dec_(cur[8]) || 0) : t)), enc_(String(Math.max(r.lastLogin || 0, +dec_(cur[9]) || 0))), enc_(String(Math.max(r.logins || 0, +dec_(cur[10]) || 0))), enc_(r.appVer || dec_(cur[11]))];
      if (row.join('\u0001') !== cur.map(String).join('\u0001')) { sh.getRange(i + 2, 1, 1, n).setValues([row]); vals[i] = row; saved++; }
    } else {
      if (keys.length + add.length >= DIR_MAX) return;
      add.push([enc_(r.key), enc_(r.user), enc_(r.display), enc_(r.mode), enc_(r.where), enc_(r.device || ''), enc_(String(r.created || t)), enc_(String(t)),
        enc_(String(r.seen === false ? 0 : t)), enc_(String(r.lastLogin || 0)), enc_(String(r.logins || 0)), enc_(r.appVer || '')]);
      keys.push(r.key); saved++;
    }
  });
  if (add.length) sh.getRange(sh.getLastRow() + 1, 1, add.length, n).setValues(add);
  return saved;
}
/* เติมบัญชี Sheets กลางที่ยังไม่อยู่ในทะเบียน (เช่น ลงทะเบียนก่อนอัปเดตเป็น 2.10.0) และลบแถวของบัญชีที่ไม่มีแล้ว */
function registrySyncCentral_(all) {
  var sh = dirSheet_(), last = sh.getLastRow();
  var keys = last > 1 ? sh.getRange(2, 1, last - 1, 1).getValues().map(function (r) { return dec_(r[0]); }) : [];
  var live = {}; all.forEach(function (u) { live['central|' + u.user] = 1; });
  var stale = []; keys.forEach(function (k, i) { if (k.indexOf('central|') === 0 && !live[k]) stale.push(i + 2); });
  if (stale.length) deleteRows_(sh, stale);
  registryUpsert_(all.map(function (u) { var r = centralRow_(u); r.seen = false; return r; }));
}
function registryStats_(all, outside) {
  var t = Date.now(), D = 86400000, list = all.map(function (u) { return { created: u.created, last: u.lastLogin }; })
    .concat(outside.map(function (d) { return { created: d.created || d.firstSeen, last: Math.max(d.lastLogin || 0, d.lastSeen || 0) }; }));
  return { total: list.length, new7: list.filter(function (x) { return x.created && t - x.created <= 7 * D; }).length, active24: list.filter(function (x) { return x.last && t - x.last <= D; }).length,
    central: all.length, own: outside.filter(function (d) { return d.mode === 'own'; }).length, local: outside.filter(function (d) { return d.mode === 'local'; }).length };
}
function dirClip_(v, n) { return String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n); }
function dirNum_(v) { v = +v; return isFinite(v) && v > 0 && v < 4102444800000 ? Math.round(v) : 0; }
function directoryReport_(req) {
  if (!isRegistry_()) fail_('เซิร์ฟเวอร์นี้ไม่ใช่ทะเบียนกลาง', 'NOTREG');
  var list = Array.isArray(req.entries) ? req.entries.slice(0, 20) : [];
  var dev = dirClip_(req.device, 40);
  if (!/^[\w-]{6,40}$/.test(dev)) fail_('ข้อมูลอุปกรณ์ไม่ถูกต้อง');
  var cache = CacheService.getScriptCache(), ck = 'dirn_' + dev, n = +(cache.get(ck) || 0);
  if (n > 40) fail_('ส่งบ่อยเกินไป ลองใหม่ภายหลัง', 'BUSY');                       // กันสแปม: ≤ 40 ครั้ง / 10 นาที / อุปกรณ์
  cache.put(ck, String(n + 1), 600);
  var rows = [];
  list.forEach(function (e) {
    if (!e) return;
    var user = dirClip_(e.user, 32).toLowerCase(), mode = e.mode === 'own' ? 'own' : e.mode === 'local' ? 'local' : '';
    if (!USER_RE.test(user) || !mode) return;
    var where = mode === 'own' ? dirClip_(e.where, 24) : '';
    if (mode === 'own' && !/^[\w-]{4,24}$/.test(where)) return;
    rows.push({ key: mode === 'own' ? 'own|' + where + '|' + user : 'local|' + dev + '|' + user, user: user, display: dirClip_(e.display, 40) || user, mode: mode, where: where,
      device: dirClip_(e.deviceName, 60), created: dirNum_(e.created), lastLogin: dirNum_(e.lastLogin), logins: Math.min(1e6, Math.max(0, Math.round(+e.logins || 0))), appVer: dirClip_(e.appVer, 12),
      remove: !!e.remove });
  });
  if (!rows.length) return { saved: 0 };
  return withLock_(function () {
    var sh = dirSheet_(), last = sh.getLastRow(), keys = last > 1 ? sh.getRange(2, 1, last - 1, 1).getValues().map(function (r) { return dec_(r[0]); }) : [];
    var t = Date.now(), saved = 0, del = [];
    rows.forEach(function (r) {
      var i = keys.indexOf(r.key);
      if (r.remove) { if (i >= 0) { del.push(i + 2); keys[i] = ''; } return; }
      if (i >= 0) {
        var cur = sh.getRange(i + 2, 1, 1, DIR_COLS.length).getValues()[0];
        var created = r.created || +dec_(cur[6]) || 0, first = +dec_(cur[7]) || t;
        if (+dec_(cur[6]) && r.created && r.created > +dec_(cur[6])) created = +dec_(cur[6]);   // เก็บวันลงทะเบียนที่เก่าที่สุด
        var lastLogin = Math.max(r.lastLogin, +dec_(cur[9]) || 0), logins = Math.max(r.logins, +dec_(cur[10]) || 0);
        var devName = r.device || dec_(cur[5]);                // บัญชีชีตส่วนตัว: รวมชื่ออุปกรณ์ที่เคยใช้
        if (r.mode === 'own' && r.device && dec_(cur[5]) && dec_(cur[5]).indexOf(r.device) < 0) devName = (r.device + ' • ' + dec_(cur[5])).slice(0, 60);
        sh.getRange(i + 2, 1, 1, DIR_COLS.length).setValues([[enc_(r.key), enc_(r.user), enc_(r.display), enc_(r.mode), enc_(r.where), enc_(devName), enc_(String(created)), enc_(String(first)),
          enc_(String(t)), enc_(String(lastLogin)), enc_(String(logins)), enc_(r.appVer)]]);
      } else {
        if (keys.length >= DIR_MAX) return;
        sh.appendRow([enc_(r.key), enc_(r.user), enc_(r.display), enc_(r.mode), enc_(r.where), enc_(r.device), enc_(String(r.created || t)), enc_(String(t)), enc_(String(t)),
          enc_(String(r.lastLogin)), enc_(String(r.logins)), enc_(r.appVer)]);
        keys.push(r.key);
      }
      saved++;
    });
    if (del.length) deleteRows_(sh, del);
    return { saved: saved, removed: del.length };
  });
}
function directoryList_() {
  var sh = dirSheet_(), last = sh.getLastRow(); if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, DIR_COLS.length).getValues().map(function (v) {
    return { key: dec_(v[0]), user: dec_(v[1]), display: dec_(v[2]), mode: dec_(v[3]), storage: dec_(v[3]), where: dec_(v[4]), device: dec_(v[5]), created: +dec_(v[6]) || 0,
      firstSeen: +dec_(v[7]) || 0, lastSeen: +dec_(v[8]) || 0, lastLogin: +dec_(v[9]) || 0, logins: +dec_(v[10]) || 0, appVer: dec_(v[11]) };
  }).filter(function (d) { return d.key && d.user; });
}
function directoryRemove_(key) {
  if (!key) fail_('ไม่พบรายการ');
  var sh = dirSheet_(), last = sh.getLastRow(); if (last < 2) return 0;
  var r = sh.getRange(2, 1, last - 1, 1).createTextFinder(enc_(key)).matchEntireCell(true).matchCase(true).findNext();
  if (!r) return 0;
  sh.deleteRow(r.getRow());
  return 1;
}

function secret_() {
  var p = PropertiesService.getScriptProperties(), s = p.getProperty('TOKEN_SECRET');
  if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('TOKEN_SECRET', s); }
  return s;
}
function sign_(s) { return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(s, secret_())).replace(/=+$/, ''); }
function makeToken_(user, ver) {
  var body = Utilities.base64EncodeWebSafe(JSON.stringify({ u: user, v: ver, e: Date.now() + TOKEN_DAYS * 864e5 }), Utilities.Charset.UTF_8).replace(/=+$/, '');
  return body + '.' + sign_(body);
}
function verify_(token) {
  var parts = String(token || '').split('.');
  if (parts.length !== 2 || sign_(parts[0]) !== parts[1]) fail_('กรุณาเข้าสู่ระบบใหม่', 'AUTH');
  var pad = parts[0] + '==='.slice((parts[0].length + 3) % 4);
  var d = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(pad)).getDataAsString('UTF-8'));
  if (!d.u || d.e < Date.now()) fail_('เซสชันหมดอายุ', 'AUTH');
  var cache = CacheService.getScriptCache(), ck = 'ver_' + sheetKey_(d.u), ver = cache.get(ck);
  if (ver == null) { var u = findUser_(d.u); if (!u) fail_('ไม่พบบัญชี', 'AUTH'); ver = String(u.ver); cache.put(ck, ver, 600); }
  if (String(d.v) !== String(ver)) fail_('บัญชีมีการเปลี่ยนแปลง (รหัสผ่าน/สถานะ) กรุณาเข้าสู่ระบบใหม่', 'AUTH');
  return d.u;
}
function changePassword_(user, oldHash, newHash) {
  if (!/^[0-9a-f]{64}$/.test(String(newHash || ''))) fail_('ข้อมูลรหัสผ่านไม่ถูกต้อง');
  var u = findUser_(user);
  if (!u || stretch_(u.salt, oldHash) !== u.hash) fail_('รหัสผ่านเดิมไม่ถูกต้อง', 'PASSWORD');
  u.salt = Utilities.getUuid(); u.hash = stretch_(u.salt, newHash); u.ver++;
  writeUser_(u);
  return { token: makeToken_(user, u.ver) };
}

/* เปลี่ยนชื่อที่แสดงของตัวเอง */
function updateProfile_(user, req) {
  var u = findUser_(user); if (!u) fail_('ไม่พบบัญชี', 'AUTH');
  if (req.display != null) u.display = String(req.display).trim().slice(0, 40) || u.display;
  writeUser_(u);
  return { user: u.user, display: u.display };
}
/* เปลี่ยนชื่อผู้ใช้ (ใช้เข้าสู่ระบบ) — ย้ายชีตข้อมูล i_/c_/a_ ไปชื่อใหม่ทั้งหมด ข้อมูลไม่หาย
   รหัสผ่านเดิมใช้ต่อได้ (แอพส่ง hash ที่คำนวณกับชื่อใหม่มาด้วย) • อุปกรณ์อื่นต้องเข้าสู่ระบบใหม่ด้วยชื่อใหม่ */
function renameUser_(user, newName, oldHash, newHash) {
  newName = checkInput_(newName, newHash);
  var nk = newName.toLowerCase();
  if (nk === user) fail_('ชื่อผู้ใช้ใหม่เหมือนชื่อเดิม');
  if (user === ADMIN_USER) fail_('เปลี่ยนชื่อผู้ใช้ของผู้ดูแลระบบหลักไม่ได้');
  if (nk === ADMIN_USER) fail_('ชื่อผู้ใช้นี้สงวนไว้สำหรับผู้ดูแลระบบ', 'RESERVED');
  var u = findUser_(user);
  if (!u || stretch_(u.salt, oldHash) !== u.hash) { Utilities.sleep(600); fail_('รหัสผ่านไม่ถูกต้อง', 'PASSWORD'); }
  if (findUser_(nk)) fail_('ชื่อผู้ใช้ “' + newName + '” ถูกใช้แล้ว — ลองชื่ออื่น', 'EXISTS');
  var salt = Utilities.getUuid(), hash = stretch_(salt, newHash);       // งานหนักทำนอกล็อก
  return withUserLock_(user, function () {
    return withLock_(function () {
      var cur = findUser_(user);
      if (!cur || cur.hash !== u.hash) fail_('บัญชีมีการเปลี่ยนแปลง กรุณาลองใหม่', 'PASSWORD');
      if (findUser_(nk)) fail_('ชื่อผู้ใช้ “' + newName + '” ถูกใช้แล้ว — ลองชื่ออื่น', 'EXISTS');
      moveUser_(cur, nk, newName, salt, hash);
      return { user: nk, display: cur.display, token: makeToken_(nk, cur.ver), role: roleOf_(cur) };
    });
  });
}
/* ย้ายบัญชีไปชื่อใหม่ (เรียกภายใต้ withLock_) — เปลี่ยนชื่อชีต i_/c_/a_ ตั้งรหัสผ่านใหม่ และออกจากระบบทุกอุปกรณ์ */
function moveUser_(cur, nk, newName, salt, hash) {
  var old = cur.user, ss = ss_(), P = ['i_', 'c_', 'a_'];
  P.forEach(function (p) { var ex = ss.getSheetByName(p + sheetKey_(nk)); if (ex && ex.getLastRow() > 1) fail_('มีข้อมูลเก่าของชื่อ “' + newName + '” ค้างอยู่ในชีต — ลองชื่ออื่น', 'EXISTS'); });
  P.forEach(function (p) {
    var ex = ss.getSheetByName(p + sheetKey_(nk)); if (ex) ss.deleteSheet(ex);
    var sh = ss.getSheetByName(p + sheetKey_(old)); if (sh) sh.setName(p + sheetKey_(nk));
  });
  var cache = CacheService.getScriptCache(); cache.remove('ver_' + sheetKey_(old)); cache.remove('chg_' + sheetKey_(old));
  cur.user = nk; cur.salt = salt; cur.hash = hash; cur.ver++;
  writeUser_(cur); markChanged_(nk);
}

/* ---------------- items (metadata) ---------------- */
function itemsSheet_(user) { return sheet_('i_' + sheetKey_(user), ['id', 'kind', 'updatedAt', 'srvAt', 'deleted', 'contentRev', 'meta']); }
function contentSheet_(user) { return sheet_('c_' + sheetKey_(user), ['id', 'rev', 'idx', 'total', 'data']); }
function assetSheet_(user) { return sheet_('a_' + sheetKey_(user), ['id', 'idx', 'total', 'data']); }

function readItems_(sh) {
  var last = sh.getLastRow(); if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, 7).getValues().map(function (v, i) {
    return { row: i + 2, raw: v, id: dec_(v[0]), kind: dec_(v[1]), updatedAt: +dec_(v[2]) || 0, srvAt: +dec_(v[3]) || 0, deleted: dec_(v[4]), contentRev: +dec_(v[5]) || 0, meta: dec_(v[6]) };
  });
}
var PULL_OVERLAP = 10000;   // ms — ซ้อนช่วงเวลาไว้ กันพลาดรายการที่อุปกรณ์อื่นบันทึกพร้อมกันพอดี (รายการซ้ำไม่เป็นปัญหา)
function pull_(user, since) {
  var serverTime = Date.now(), chg = lastChanged_(user);
  if (since && chg && chg + PULL_OVERLAP < since) return { items: [], serverTime: since, quick: true };   // ไม่มีอะไรเปลี่ยน — ไม่ต้องเปิดชีต
  var sh = itemsSheet_(user), items = [];
  readItems_(sh).forEach(function (r) {
    if (r.srvAt <= since) return;
    if (r.deleted === 'purged') { items.push({ id: r.id, purged: true }); return; }
    try { items.push(JSON.parse(r.meta)); } catch (e) {}
  });
  return { items: items, serverTime: serverTime - PULL_OVERLAP };
}
function push_(user, req) {
  var res = { rejected: [] }, now = Date.now();
  if (req.assets && req.assets.length) pushAssets_(user, req.assets);
  if (req.contents && req.contents.length) res.rejectedContents = pushContents_(user, req.contents);
  if (req.items && req.items.length) {
    var sh = itemsSheet_(user), rows = readItems_(sh), byId = {}, appends = [], touched = [];
    rows.forEach(function (r) { byId[r.id] = r; });
    now = Date.now();                                         // เวลาเซิร์ฟเวอร์ ณ ตอนเขียนจริง (หลังอัปโหลดเนื้อหา)
    req.items.forEach(function (m) {
      if (!m || !m.id) return;
      var cur = byId[m.id];
      var row = [enc_(m.id), enc_(m.kind || ''), enc_(String(m.updatedAt || 0)), enc_(String(now)), enc_(m.trashed ? 'trash' : ''), enc_(String(m.contentRev || 0)), enc_(JSON.stringify(m))];
      if (!cur) { appends.push(row); byId[m.id] = { id: m.id, appended: row, updatedAt: m.updatedAt || 0 }; return; }
      if (cur.appended) { if ((m.updatedAt || 0) >= cur.updatedAt) { for (var k = 0; k < 7; k++) cur.appended[k] = row[k]; cur.updatedAt = m.updatedAt || 0; } return; }
      if (cur.deleted === 'purged') { res.rejected.push(m.id); cur.raw[3] = enc_(String(now)); }
      else if (cur.updatedAt > (m.updatedAt || 0)) { res.rejected.push(m.id); return; }   // last-writer-wins
      else { cur.raw = row; cur.updatedAt = m.updatedAt || 0; }
      rows[cur.row - 2].raw = cur.raw; if (touched.indexOf(cur.row) < 0) touched.push(cur.row);
    });
    // เขียนเป็นช่วงต่อเนื่อง (รวมแถวที่ห่างกันไม่เกิน 25 แถว) แทนการเขียนทีละแถว → เร็วขึ้นหลายเท่า
    touched.sort(function (a, b) { return a - b; });
    for (var i = 0; i < touched.length;) {
      var lo = touched[i], hi = lo;
      while (i + 1 < touched.length && touched[i + 1] - hi <= 25) hi = touched[++i];
      i++;
      sh.getRange(lo, 1, hi - lo + 1, 7).setValues(rows.slice(lo - 2, hi - 1).map(function (r) { return r.raw; }));
    }
    if (appends.length) sh.getRange(sh.getLastRow() + 1, 1, appends.length, 7).setValues(appends);
    if (touched.length || appends.length) markChanged_(user);
  }
  return res;
}
function purge_(user, ids) {
  var sh = itemsSheet_(user), now = Date.now(), byId = {};
  readItems_(sh).forEach(function (r) { byId[r.id] = r; });
  var appends = [];
  ids.forEach(function (id) {
    var row = [enc_(id), enc_(''), enc_(String(now)), enc_(String(now)), enc_('purged'), enc_('0'), enc_('')];
    if (byId[id]) sh.getRange(byId[id].row, 1, 1, 7).setValues([row]); else appends.push(row);
  });
  if (appends.length) sh.getRange(sh.getLastRow() + 1, 1, appends.length, 7).setValues(appends);
  var cs = contentSheet_(user), found = rowsById_(cs, ids), all = [];
  ids.forEach(function (id) { all = all.concat(found[id] || []); });
  if (all.length) deleteRows_(cs, all);
  markChanged_(user);
  return { purged: ids.length };
}

/* ---------------- contents (chunked) ---------------- */
function pushContents_(user, list) {
  var sh = contentSheet_(user), found = rowsById_(sh, list.map(function (c) { return c.id; })), rejected = [], del = [], appends = [];
  list.forEach(function (c) {
    var rows = found[c.id] || [];
    if (rows.length) {
      var curRev = +dec_(sh.getRange(rows[0], 2).getValue()) || 0;
      if (curRev > c.rev) { rejected.push(c.id); return; }
    }
    var parts = chunks_(String(c.data || ''));
    var newRows = parts.map(function (p, i) { return [enc_(c.id), enc_(String(c.rev)), enc_(String(i)), enc_(String(parts.length)), enc_(p)]; });
    var contiguous = rows.length && rows[rows.length - 1] - rows[0] === rows.length - 1;
    if (rows.length === parts.length && contiguous) sh.getRange(rows[0], 1, parts.length, 5).setValues(newRows);
    else { del = del.concat(rows); appends = appends.concat(newRows); }
  });
  if (del.length) deleteRows_(sh, del);
  if (appends.length) sh.getRange(sh.getLastRow() + 1, 1, appends.length, 5).setValues(appends);
  return rejected;
}
function getContent_(user, ids, locked) {
  var sh = contentSheet_(user), found = rowsById_(sh, ids), out = {}, torn = false;
  ids.forEach(function (id) {
    var rows = found[id] || []; if (!rows.length) return;
    var vals = rows[rows.length - 1] - rows[0] === rows.length - 1 ? sh.getRange(rows[0], 1, rows.length, 5).getValues() : rows.map(function (r) { return sh.getRange(r, 1, 1, 5).getValues()[0]; });
    vals = vals.filter(function (v) { return dec_(v[0]) === id; });   // แถวอาจเลื่อนระหว่างอ่าน
    vals.sort(function (a, b) { return (+dec_(a[2])) - (+dec_(b[2])); });
    // ตรวจว่าครบทุกชิ้นและเป็นรุ่นเดียวกัน — ถ้าอุปกรณ์อื่นกำลังบันทึกอยู่พอดี ให้อ่านใหม่หลังบันทึกเสร็จ
    var ok = vals.length && vals.length === +dec_(vals[0][3]) && vals.every(function (v, i) { return +dec_(v[2]) === i && dec_(v[1]) === dec_(vals[0][1]); });
    if (!ok) { torn = true; return; }
    out[id] = { rev: +dec_(vals[0][1]), data: vals.map(function (v) { return dec_(v[4]); }).join('') };
  });
  if (torn && !locked) return withUserLock_(user, function () { return getContent_(user, ids, true); });
  return out;
}

/* ---------------- assets (immutable, content-addressed) ---------------- */
function pushAssets_(user, list) {
  var sh = assetSheet_(user), found = rowsById_(sh, list.map(function (a) { return a.id; })), appends = [];
  list.forEach(function (a) {
    if ((found[a.id] || []).length) return;               // มีอยู่แล้ว (id = hash ของเนื้อหา)
    var parts = chunks_(String(a.data || ''));
    parts.forEach(function (p, i) { appends.push([enc_(a.id), enc_(String(i)), enc_(String(parts.length)), enc_(p)]); });
  });
  if (appends.length) sh.getRange(sh.getLastRow() + 1, 1, appends.length, 4).setValues(appends);
}
function getAssets_(user, ids) {
  var sh = assetSheet_(user), found = rowsById_(sh, ids.slice(0, 40)), out = {};
  Object.keys(found).forEach(function (id) {
    var rows = found[id]; if (!rows.length) return;
    var vals = (rows[rows.length - 1] - rows[0] === rows.length - 1) ? sh.getRange(rows[0], 1, rows.length, 4).getValues() : rows.map(function (r) { return sh.getRange(r, 1, 1, 4).getValues()[0]; });
    vals.sort(function (a, b) { return (+dec_(a[1])) - (+dec_(b[1])); });
    if (vals.length !== +dec_(vals[0][2])) return;           // ยังอัปโหลดไม่ครบ — ข้ามไว้ อุปกรณ์จะขอใหม่ภายหลัง
    out[id] = vals.map(function (v) { return dec_(v[3]); }).join('');
  });
  return out;
}

/* ---------------- AI summarize (Claude API) ----------------
   v2 (แอป 2.12+): สรุปแบบมีโครงสร้าง JSON Schema สำหรับ 5 มุมมอง (โน้ต สไลด์ Mind Map แฟลชการ์ด ชีท 1 หน้า)
   system prompt และ schema สร้างที่เซิร์ฟเวอร์เท่านั้น (ผู้ใช้ส่งได้แค่ข้อความ/ระดับ/ชื่อเรื่อง) — ชุดเดียวกับในแอป */
var SX_AI_DEPTH = [
  { name: 'กระชับ (30%)', pts: '3–5 ประเด็นต่อหัวข้อ', cards: '12–16', slides: '6–10', depth: 'เก็บเฉพาะแก่นที่ต้องรู้: นิยามหลัก หลักการ/หลักเกณฑ์สำคัญ ข้อยกเว้นที่ออกสอบ ตัวเลข/มาตราสำคัญ เขียนสั้นแต่ครบใจความ ไม่ต้องยกตัวอย่าง' },
  { name: 'ปานกลาง (50%)', pts: '5–8 ประเด็นต่อหัวข้อ', cards: '20–28', slides: '10–16', depth: 'ครอบคลุมหลักการ เงื่อนไข ข้อยกเว้น ขั้นตอน และตัวเลขสำคัญทั้งหมด พร้อมเหตุผลสั้น ๆ และตัวอย่างที่ช่วยให้เข้าใจเฉพาะจุดที่จำเป็น' },
  { name: 'ละเอียดเจาะลึก (80%)', pts: '8–14 ประเด็นต่อหัวข้อ', cards: '35–50', slides: '16–26', depth: 'เจาะลึกครบทุกแง่มุมที่มีในเนื้อหา: ทุกนิยาม ทุกหลักเกณฑ์และองค์ประกอบ เงื่อนไขและข้อยกเว้นทุกข้อ ขั้นตอนครบทุกขั้น ตัวเลข/มาตรา/ฎีกา/ปี/สูตรทั้งหมด ตัวอย่างและกรณีศึกษา ความเชื่อมโยงระหว่างหัวข้อ และจุดที่มักสับสน ใส่รายละเอียดเสริมใน detail ของแต่ละประเด็น' }
];
function sxAIPrompt(level, title) {
  const D = SX_AI_DEPTH[level] || SX_AI_DEPTH[1];
  const system = `คุณคือติวเตอร์ผู้เชี่ยวชาญการสรุปบทเรียนเพื่อเตรียมสอบสำหรับนักเรียนนักศึกษาไทย ใช้ได้กับทุกวิชา (กฎหมาย วิทยาศาสตร์ การแพทย์ คณิตศาสตร์ เศรษฐศาสตร์ บริหารธุรกิจ ประวัติศาสตร์ สังคม ภาษา วิศวกรรม ฯลฯ)
หน้าที่: อ่านเนื้อหา (อาจเป็นถอดเสียงคำบรรยาย สไลด์ ชีท หรือข้อความจาก OCR) แล้วสังเคราะห์และเรียบเรียงใหม่เป็นสรุปที่ถูกต้อง ครบถ้วน และนำไปใช้สอบได้จริง

หลักการเขียน (ต้องทำทุกข้อ):
1. สังเคราะห์ ไม่คัดลอกดิบ: เขียนใหม่ด้วยภาษาสรุปที่ชัดเจน ตัดคำทักทาย คำเกริ่นของผู้สอน (เช่น "สวัสดีครับนักศึกษา" "วันนี้เราจะมาดู") คำฟุ่มเฟือย คำลงท้าย (ครับ ค่ะ นะ) เรื่องในห้องเรียน (เช็คชื่อ การบ้าน ถามว่าเข้าใจไหม) ออกทั้งหมด
2. ทุกข้อความต้องเป็นประโยคสมบูรณ์ อ่านจบในตัวเอง ห้ามตัดกลางประโยค ห้ามลงท้ายด้วย "..." หรือ "…" ห้ามใช้คำอ้างลอย ๆ เช่น "ข้อนี้" "อันนี้" โดยไม่บอกว่าหมายถึงอะไร
3. เจาะสิ่งที่นำไปใช้ได้จริง: โครงสร้างความคิด หลักการ/หลักเกณฑ์ องค์ประกอบ เงื่อนไข (ถ้า…จะ…) ข้อยกเว้น (เว้นแต่…) ขั้นตอน ตัวเลข ระยะเวลา สูตร หน่วย เลขมาตรา เลขฎีกา ปี พ.ศ. ชื่อบุคคล/ทฤษฎี และจุดที่อาจารย์เน้นหรือมักออกสอบ/มักสับสน
4. ถูกต้องตามต้นฉบับเท่านั้น: ห้ามแต่งข้อเท็จจริง ตัวเลข เลขมาตรา หรือฎีกาที่ไม่มีในเนื้อหา ถ้าต้นฉบับ OCR ผิดชัดเจนให้แก้คำผิดได้ แต่ห้ามเปลี่ยนความหมาย
5. ปรับตามประเภทวิชา: กฎหมาย → หลักกฎหมาย องค์ประกอบ ผลทางกฎหมาย ข้อยกเว้น มาตรา ฎีกา • วิทยาศาสตร์/การแพทย์ → นิยาม กลไก ขั้นตอน สูตร หน่วย เหตุและผล • คณิตศาสตร์/วิศวกรรม → นิยาม ทฤษฎีบท สูตร เงื่อนไขการใช้ วิธีทำ • เศรษฐศาสตร์/ธุรกิจ → แนวคิด ปัจจัย ความสัมพันธ์ ตัวแปร ตัวอย่าง • ประวัติศาสตร์/สังคม → ลำดับเหตุการณ์ ปี สาเหตุ ผลกระทบ บุคคลสำคัญ
6. ความละเอียดระดับ "${D.name}": ${D.depth}
7. ใช้ภาษาไทยเป็นหลัก คงศัพท์เทคนิค/ภาษาอังกฤษในวงเล็บเมื่อมีในต้นฉบับ

วิธีกรอกแต่ละส่วนของผลลัพธ์:
• title: ชื่อเรื่องที่สื่อเนื้อหาจริง (ไม่ใช่ชื่อไฟล์) • subject: ชื่อวิชา/สาขา
• overview: 3–6 ประโยค สรุปแก่นของเรื่องทั้งหมดและความสัมพันธ์ของหัวข้อ
• keywords: 8–18 คำสำคัญที่ต้องจำ (คำเต็ม ไม่ใช่ท่อนคำ)
• sections: เรียงตามลำดับเนื้อหา แต่ละหัวข้อมี summary 1–2 ประโยค, links = ความเชื่อมโยงกับหัวข้ออื่น (to = เลขลำดับหัวข้อเริ่มที่ 1, why = เชื่อมโยงกันอย่างไร), points ${D.pts} — cat: def นิยาม/ความหมาย, rule หลักการ/หลักเกณฑ์/เงื่อนไข, exc ข้อยกเว้น/ข้อจำกัด, step ขั้นตอน/ลำดับ, num ตัวเลข/มาตรา/สูตร/ปี, ex ตัวอย่าง/กรณีศึกษา/ฎีกา, detail รายละเอียดสำคัญอื่น • detail = รายละเอียดย่อยที่ขยายประเด็น (ประโยคสมบูรณ์) • ref = หน้า/สไลด์ถ้าต้นฉบับระบุ เช่น "หน้า 3" มิฉะนั้นเว้นว่าง
• definitions: ศัพท์ทุกคำที่มีความหมายเฉพาะ • exam_focus: จุดเน้นออกสอบ/ข้อควรระวัง/จุดที่มักสับสน (kind: key, exc, num, rule, trap)
• numbers: ตัวเลข/มาตรา/ฎีกา/ปี/สูตรที่ต้องจำ (value = ตัวเลขหรือเลขมาตรา, text = ประโยคอธิบาย) • comparisons: สิ่งที่มักสับสนหรือควรเทียบกัน (a, b, text = ต่างกันอย่างไร)
• flashcards ${D.cards} ใบ: ถามความเข้าใจเชิงลึก ไม่ถามแค่นิยามซ้ำ ๆ — ถามหลักเกณฑ์ เงื่อนไข→ผล ข้อยกเว้น เหตุ→ผล เปรียบเทียบ ขั้นตอน และโจทย์ประยุกต์ใช้กับสถานการณ์ (kind: def, rule, exc, cond, why, cmp, step, apply) คำตอบชัดเจน ครบถ้วน เป็นประโยคสมบูรณ์
• cloze 6–20 ข้อ: sentence = ประโยคสำคัญที่สมบูรณ์, answer = คำ/ตัวเลขสำคัญที่ปรากฏในประโยคนั้นตรงตัวอักษร
• slides ${D.slides} สไลด์ เรียงตามลำดับเนื้อหา: title, lead (หนึ่งประโยคนำหรือเว้นว่าง), bullets 3–5 ข้อ แต่ละข้อกระชับ คมชัด ได้ใจความครบในข้อเดียว (ไม่เกินประมาณ 25 คำ)
• mindmap: แขนงหลักตามหัวข้อ → ประเด็นย่อย → เงื่อนไข/ข้อยกเว้น/ตัวอย่าง ข้อความในแต่ละโหนดสั้น (ไม่เกินประมาณ 12 คำ) แต่สื่อความหมายชัดในตัว
• cheatsheet: 6–10 กล่องสำหรับชีท 1 หน้า A4 (kind: core แก่นเรื่อง, def, rule, exc, step, num, warn จุดเน้นออกสอบ, ex, det) แต่ละรายการสั้นที่สุดที่ยังครบใจความ ไม่ใส่อีโมจิในชื่อกล่อง`;
  const user = `สรุปเนื้อหาด้านล่างตามหลักการและโครงสร้างที่กำหนด ที่ระดับความละเอียด "${D.name}"${title ? `\nชื่อไฟล์/ที่มา: ${title}` : ''}`;
  return { system, user };
}
var SX_AI_SCHEMA = (() => {
  const S = { type: 'string' }, A = items => ({ type: 'array', items }), O = (props) => ({ type: 'object', additionalProperties: false, required: Object.keys(props), properties: props });
  const E = vals => ({ type: 'string', enum: vals });
  return O({
    title: S, subject: S, overview: A(S), keywords: A(S),
    sections: A(O({ title: S, ref: S, summary: S, links: A(O({ to: { type: 'integer' }, why: S })), points: A(O({ cat: E(['def', 'rule', 'exc', 'step', 'num', 'ex', 'detail']), text: S, detail: A(S), ref: S })) })),
    definitions: A(O({ term: S, meaning: S })),
    exam_focus: A(O({ kind: E(['key', 'exc', 'num', 'rule', 'trap']), text: S })),
    numbers: A(O({ value: S, text: S })),
    comparisons: A(O({ a: S, b: S, text: S })),
    flashcards: A(O({ kind: E(['def', 'rule', 'exc', 'cond', 'why', 'cmp', 'step', 'apply']), q: S, a: S })),
    cloze: A(O({ sentence: S, answer: S })),
    slides: A(O({ title: S, lead: S, bullets: A(S) })),
    mindmap: A(O({ label: S, children: A(O({ label: S, children: A(O({ label: S })) })) })),
    cheatsheet: A(O({ title: S, kind: E(['core', 'def', 'rule', 'exc', 'step', 'num', 'warn', 'ex', 'det']), items: A(S) }))
  });
})();
function summarizeV2_(req, key) {
  var text = String(req.text || '').slice(0, 400000);
  if (text.length < 40) fail_('ข้อความสั้นเกินไป');
  var level = Math.max(0, Math.min(2, +req.level || 0));
  var P = sxAIPrompt(level, String(req.title || '').slice(0, 200));
  var body = {
    model: CLAUDE_MODEL,
    max_tokens: level === 2 ? 48000 : 24000,
    fallbacks: 'default',
    output_config: { effort: level === 2 ? 'medium' : 'low', format: { type: 'json_schema', schema: SX_AI_SCHEMA } },
    system: P.system,
    messages: [{ role: 'user', content: '<document>\n' + text + '\n</document>\n\n' + P.user }]
  };
  var r = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true, payload: JSON.stringify(body),
    headers: { 'x-api-key': key, 'anthropic-version': '2026-10-21', 'anthropic-beta': 'server-side-fallback-2026-07-01' }
  });
  var codeHttp = r.getResponseCode(), j;
  try { j = JSON.parse(r.getContentText()); } catch (e) { fail_('AI ตอบกลับไม่ถูกต้อง (HTTP ' + codeHttp + ')', 'AIERR'); }
  if (codeHttp !== 200) fail_('AI ผิดพลาด: ' + (j.error && j.error.message || codeHttp), 'AIERR');
  if (j.stop_reason === 'refusal') fail_('AI ปฏิเสธการสรุปเนื้อหานี้', 'AIERR');
  if (j.stop_reason === 'max_tokens') fail_('เนื้อหายาวเกินกว่าที่ AI สรุปได้ในครั้งเดียว — ลองระดับที่กระชับขึ้นหรือแบ่งไฟล์', 'AIERR');
  var out = (j.content || []).filter(function (b) { return b.type === 'text'; }).map(function (b) { return b.text; }).join('');
  var pack; try { pack = JSON.parse(out); } catch (e) { fail_('AI ส่งข้อมูลกลับมาไม่สมบูรณ์', 'AIERR'); }
  return { pack: pack, model: j.model };
}
function summarize_(req) {
  var key = prop_('ANTHROPIC_API_KEY');
  if (!key) fail_('ยังไม่ได้ตั้งค่า ANTHROPIC_API_KEY', 'NOAI');
  if (+req.v === 2) return summarizeV2_(req, key);
  var text = String(req.text || '').slice(0, 180000);
  if (text.length < 40) fail_('ข้อความสั้นเกินไป');
  var len = { short: 'สั้นกระชับ ประมาณ 5–7 ประเด็น', medium: 'ปานกลาง ประมาณ 8–12 ประเด็น', long: 'ละเอียด ครอบคลุมทุกหัวข้อสำคัญ' }[req.len] || 'ปานกลาง';
  var lang = { th: 'ภาษาไทย', en: 'English', auto: 'ภาษาเดียวกับเนื้อหาต้นฉบับ' }[req.lang] || 'ภาษาไทย';
  var fmt = {
    notes: 'โน้ตสรุปแบบ Markdown: บรรทัดแรก "# ชื่อเรื่อง" ตามด้วยบรรทัด "คำสำคัญ: คำ1, คำ2, ..." แล้วแบ่งเป็นหัวข้อ "## ..." พร้อม bullet "- ..." ใช้ **ตัวหนา** กับคำนิยามสำคัญ ปิดท้ายด้วย "## สรุปสั้น ๆ"',
    cornell: 'Cornell Notes แบบ Markdown: "# ชื่อเรื่อง", "## คำถามนำ / คำสำคัญ" (bullet คำถามทบทวน), "## บันทึก" (bullet ใจความ), "## สรุปท้ายหน้า" (2–3 ประโยค)',
    flash: 'แฟลชการ์ดสำหรับทบทวน 8–20 ใบ แต่ละใบสองบรรทัดเท่านั้น: "Q: คำถาม" และ "A: คำตอบสั้น ๆ" ห้ามมีข้อความอื่น',
    mindmap: 'โครงร่างแผนผังความคิดแบบ Markdown: "# หัวข้อหลัก" แล้ว "## แขนง" และ bullet "- ..." ซ้อนกันได้ไม่เกิน 2 ชั้น'
  }[req.fmt] || 'โน้ตสรุปแบบ Markdown';
  var body = {
    model: CLAUDE_MODEL,
    max_tokens: 8000,
    fallbacks: 'default',
    output_config: { effort: 'low' },
    system: 'คุณคือผู้ช่วยสรุปเลคเชอร์สำหรับนักเรียน สรุปให้ถูกต้องตามเนื้อหาเท่านั้น ไม่แต่งข้อมูลเพิ่ม จัดรูปแบบให้อ่านง่าย น่าทบทวน ตอบเป็นผลลัพธ์อย่างเดียวโดยไม่มีคำเกริ่น',
    messages: [{ role: 'user', content: 'สรุปเนื้อหาต่อไปนี้' + (req.title ? ' (เรื่อง: ' + req.title + ')' : '') + '\nความยาว: ' + len + '\nภาษา: ' + lang + '\nรูปแบบ: ' + fmt + '\n\n<content>\n' + text + '\n</content>' }]
  };
  var r = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true, payload: JSON.stringify(body),
    headers: { 'x-api-key': key, 'anthropic-version': '2026-10-21', 'anthropic-beta': 'server-side-fallback-2026-07-01' }
  });
  var codeHttp = r.getResponseCode(), j;
  try { j = JSON.parse(r.getContentText()); } catch (e) { fail_('AI ตอบกลับไม่ถูกต้อง (HTTP ' + codeHttp + ')', 'AIERR'); }
  if (codeHttp !== 200) fail_('AI ผิดพลาด: ' + (j.error && j.error.message || codeHttp), 'AIERR');
  if (j.stop_reason === 'refusal') fail_('AI ไม่สามารถสรุปเนื้อหานี้ได้', 'AIERR');
  var out = (j.content || []).filter(function (b) { return b.type === 'text'; }).map(function (b) { return b.text; }).join('\n').trim();
  if (!out) fail_('AI ไม่ได้ส่งผลสรุปกลับมา', 'AIERR');
  return { summary: out, model: j.model };
}

/* ---------------- AI ชีทก่อนสอบ A4 (แอป 2.26+ — แท็บ “ชีทก่อนสอบ”) ----------------
   prompt และ schema สร้างที่เซิร์ฟเวอร์เท่านั้น (ผู้ใช้ส่งได้แค่ข้อความ ระดับ และชื่อเรื่อง) • เนื้อหาตรงกับชุดในแอป */
var SX_EXAM_DEPTH = ['กระชับ: เก็บเฉพาะหลักที่ออกสอบแน่ ๆ หัวข้อละ 2–4 ข้อ', 'ปานกลาง: หลัก เงื่อนไข ข้อยกเว้น ตัวเลข และตัวอย่างสำคัญ', 'ละเอียด: ครบทุกหลัก เงื่อนไข ข้อยกเว้น ขั้นตอน ตัวเลข มาตรา ฎีกา และตัวอย่างที่มีในเนื้อหา'];
function sxExamPrompt(level, title) {
  const system = `คุณคือนักศึกษาที่สอบได้คะแนนสูงสุดของรุ่น กำลังทำ "ชีทสรุปก่อนสอบ" ลงกระดาษ A4 ให้เพื่อนอ่านคืนก่อนสอบ ใช้ได้กับทุกวิชา
เป้าหมาย: อ่านแล้วเข้าใจทันที จำได้ และเขียนตอบข้อสอบได้จริง

หลักการเขียน:
1. ใช้เฉพาะข้อมูลที่มีในเนื้อหา ห้ามแต่งข้อเท็จจริง ตัวเลข เลขมาตรา หรือเลขฎีกาเอง ถ้าเนื้อหาไม่มีส่วนใดให้ส่งรายการว่างหรือข้อความว่าง
2. เขียนสั้นแบบโน้ต แต่ละบรรทัดได้ใจความครบ ไม่ใช้คำฟุ่มเฟือย ไม่คัดลอกประโยคยาว ไม่ลงท้ายด้วย "..."
3. ห้ามพูดเรื่องเดิมซ้ำในหลายช่อง: rules คือหลัก, traps คือจุดที่คนมักพลาด, cases คือเรื่องที่เกิดขึ้นจริง
4. ครอบคำสำคัญที่ต้องจำด้วย **คำ** บรรทัดละไม่เกิน 1–2 คำ ห้ามครอบทั้งประโยค ไม่ใส่อีโมจิ
5. ความละเอียด ${SX_EXAM_DEPTH[level] || SX_EXAM_DEPTH[1]}

วิธีกรอก:
• title ชื่อเรื่องสั้น ๆ • is_law เป็นวิชากฎหมายหรือไม่ • code ตัวย่อกฎหมายหลัก เช่น ป.พ.พ. ถ้าใช้ฉบับเดียวทั้งเรื่อง มิฉะนั้นเว้นว่าง
• quick "อ่านแค่นี้ก่อนสอบ" 4–7 ข้อ: topic = ลำดับหัวข้อใน topics (เริ่มที่ 1), title, ref เลขมาตราหรือว่าง, pairs คู่ "เรื่อง → ผล" ที่สั้นมาก (ใช้เมื่อเหมาะ), text หลักสั้น ๆ แบบ "ก + ข = ผล" (ว่างได้ถ้าใช้ pairs), result ผลลัพธ์, warn จุดที่ห้ามลืมหนึ่งข้อ
• topics เรียงตามเนื้อหา: title, refs เลขมาตรา (เฉพาะตัวเลข), stars ความสำคัญต่อการสอบ 1–5, easy อธิบายแบบเล่าให้เพื่อนฟัง 1–2 ประโยค
  - rules: term คำหรือเรื่อง, ref เลขมาตราเดียวหรือว่าง, lines แยกบรรทัดตามหน้าที่ kind: base หลัก/ความหมาย, and องค์ประกอบเพิ่ม, if เงื่อนไข (ขึ้นต้นด้วย ถ้า/เมื่อ), res ผล, exc ข้อยกเว้น, ex ตัวอย่างสั้น
  - lists: kind check รายการที่ต้องเช็กให้ครบ, step ขั้นตอนตามลำดับ, exc รายการข้อยกเว้น — title สั้น ๆ และ items
  - tables: ตารางเปรียบเทียบสิ่งที่มักสับสน 2–4 คอลัมน์ ช่องละไม่เกิน 12 คำ คอลัมน์แรกคือประเด็นที่เทียบ
  - traps: จุดที่มักพลาดหรือมักสับสน • cases: ตัวอย่างหรือฎีกาในเนื้อหา name เลขฎีกาหรือว่าง, facts เล่าสั้น ๆ, result ผล
  - answer: แนวเขียนตอบ เฉพาะหัวข้อที่น่าออกเป็นข้อเขียน — rule หลัก, apply ปรับกับข้อเท็จจริง (ใช้ตัวอย่างในเนื้อหา หรือเว้น …… ให้เติม), conclude ข้อสรุป; หัวข้ออื่นให้ส่งข้อความว่างทุกช่อง
• numbers ตัวเลข ระยะเวลา ปี สูตรที่ต้องจำ (value, meaning) ไม่รวมเลขมาตรา • quiz 4–6 ข้อ ถามสั้น ตอบสั้น`;
  return { system, user: `ทำชีทสรุปก่อนสอบจากเนื้อหาด้านบน${title ? `\nชื่อไฟล์/ที่มา: ${title}` : ''}` };
}
var SX_EXAM_SCHEMA = (() => {
  const S = { type: 'string' }, A = items => ({ type: 'array', items }), O = props => ({ type: 'object', additionalProperties: false, required: Object.keys(props), properties: props }), E = vals => ({ type: 'string', enum: vals }), I = { type: 'integer' };
  return O({
    title: S, is_law: { type: 'boolean' }, code: S,
    quick: A(O({ topic: I, title: S, ref: S, pairs: A(O({ a: S, b: S })), text: S, result: S, warn: S })),
    topics: A(O({
      title: S, refs: A(S), stars: I, easy: S,
      rules: A(O({ term: S, ref: S, lines: A(O({ kind: E(['base', 'and', 'if', 'res', 'exc', 'ex']), text: S })) })),
      lists: A(O({ kind: E(['check', 'step', 'exc']), title: S, items: A(S) })),
      tables: A(O({ title: S, cols: A(S), rows: A(A(S)) })),
      traps: A(S), cases: A(O({ name: S, facts: S, result: S })), answer: O({ ref: S, rule: S, apply: S, conclude: S })
    })),
    numbers: A(O({ value: S, meaning: S })), quiz: A(O({ q: S, a: S }))
  });
})();
function examSheet_(req) {
  var key = prop_('ANTHROPIC_API_KEY');
  if (!key) fail_('ยังไม่ได้ตั้งค่า ANTHROPIC_API_KEY', 'NOAI');
  var text = String(req.text || '').slice(0, 400000);
  if (text.length < 40) fail_('ข้อความสั้นเกินไป');
  var level = Math.max(0, Math.min(2, +req.level || 0));
  var P = sxExamPrompt(level, String(req.title || '').slice(0, 200));
  var body = {
    model: CLAUDE_MODEL,
    max_tokens: level === 2 ? 48000 : 24000,
    fallbacks: 'default',
    output_config: { effort: level === 2 ? 'medium' : 'low', format: { type: 'json_schema', schema: SX_EXAM_SCHEMA } },
    system: P.system,
    messages: [{ role: 'user', content: '<document>\n' + text + '\n</document>\n\n' + P.user }]
  };
  var r = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true, payload: JSON.stringify(body),
    headers: { 'x-api-key': key, 'anthropic-version': '2026-10-21', 'anthropic-beta': 'server-side-fallback-2026-07-01' }
  });
  var codeHttp = r.getResponseCode(), j;
  try { j = JSON.parse(r.getContentText()); } catch (e) { fail_('AI ตอบกลับไม่ถูกต้อง (HTTP ' + codeHttp + ')', 'AIERR'); }
  if (codeHttp !== 200) fail_('AI ผิดพลาด: ' + (j.error && j.error.message || codeHttp), 'AIERR');
  if (j.stop_reason === 'refusal') fail_('AI ปฏิเสธการสรุปเนื้อหานี้', 'AIERR');
  if (j.stop_reason === 'max_tokens') fail_('เนื้อหายาวเกินกว่าที่ AI สรุปได้ในครั้งเดียว — ลองระดับที่กระชับขึ้นหรือแบ่งไฟล์', 'AIERR');
  var out = (j.content || []).filter(function (b) { return b.type === 'text'; }).map(function (b) { return b.text; }).join('');
  var sheet; try { sheet = JSON.parse(out); } catch (e) { fail_('AI ส่งข้อมูลกลับมาไม่สมบูรณ์', 'AIERR'); }
  return { sheet: sheet, model: j.model };
}

/* ---------------- AI จัดรูปแบบเอกสาร (แอป 2.13+ — หน้า “จัดรูปแบบเอกสาร”) ----------------
   จัดเกลาโครงสร้างเชิงลึก (ไม่สรุป คงเนื้อหาครบ) → JSON Schema ชุดเดียวกับในแอป
   system prompt และ schema สร้างที่เซิร์ฟเวอร์เท่านั้น (ผู้ใช้ส่งได้แค่ข้อความ วัตถุประสงค์ โครงสร้าง บรีฟ ชื่อเรื่อง) */
var FM_AI_OBJ = {
  legal: 'ทางการ/กฎหมาย — ภาษาเป็นทางการ ลำดับหัวข้อชัดเจน (ภาค/หมวด/มาตรา/ข้อ) ไม่ใช้ภาษาพูด ไม่ใส่ไฮไลต์เกินจำเป็น',
  report: 'รายงานธุรกิจ — มีกล่องสรุปผู้บริหาร (callout tone sum) ต้นเอกสารจากข้อมูลจริงในเนื้อหา ตัวเลขสำคัญจัดเป็นตารางหรือรายการ อ่านเร็ว',
  study: 'สรุปย่ออ่านสอบ — เน้นนิยาม หลักการ ข้อยกเว้น ตัวเลข/มาตราที่ต้องจำ ด้วยตัวหนา/ไฮไลต์และ callout แบ่งหัวข้อย่อยให้ทบทวนง่าย',
  article: 'บทความ/บล็อก — ย่อหน้าแรกเป็นบทนำ อ่านลื่นไหล หัวข้อย่อยชวนอ่าน ย่อหน้าไม่ยาวเกินไป',
  manual: 'คู่มือปฏิบัติงาน — ขั้นตอนเป็นรายการลำดับ (ol) ชัดเจนทีละขั้น ข้อควรระวังเป็น callout tone warn เงื่อนไข/ข้อกำหนดเป็นรายการ',
  cute: 'น่ารัก/ไม่เป็นทางการ — อ่านง่าย เป็นกันเอง แบ่งประเด็นสั้น ๆ ใช้ callout สรุป/จำง่ายได้บ่อยขึ้น (แต่คงเนื้อหาเดิมครบ)'
};
var FM_AI_STRUCT = {
  regroup: 'จัดกลุ่มหัวข้อและแบ่งส่วนใหม่ให้อ่านง่าย (ย้ายลำดับได้เฉพาะเมื่อทำให้เข้าใจง่ายขึ้นและไม่ทำให้ความหมายเปลี่ยน)',
  keep: 'คงลำดับและถ้อยคำเดิมให้มากที่สุด จัดระเบียบย่อหน้า/หัวข้อ/รายการเท่านั้น',
  callout: 'เน้นจุดสำคัญด้วย callout',
  table: 'ข้อมูลที่เป็นคู่ “หัวข้อ: ค่า” หรือเปรียบเทียบได้ จัดเป็นตาราง'
};
function fmAIPrompt(o) {
  const system = `คุณคือบรรณาธิการและนักออกแบบเอกสารมืออาชีพสำหรับผู้ใช้ชาวไทย หน้าที่: จัดโครงสร้างและรูปแบบเอกสารที่ได้รับให้อ่านง่าย สวยงาม และเหมาะกับวัตถุประสงค์ — งานนี้ไม่ใช่การสรุป
หลักการ (ต้องทำทุกข้อ):
1. คงเนื้อหาเดิมให้ครบถ้วน ห้ามสรุป ห้ามตัดใจความ ห้ามแต่งข้อเท็จจริง ตัวเลข ชื่อ วันที่ หรือเลขมาตราที่ไม่มีในต้นฉบับ
2. ลบเฉพาะสิ่งที่เป็นขยะจากการแปลงไฟล์: เลขหน้า หัว/ท้ายกระดาษที่ซ้ำ ป้าย [หน้า N] [สไลด์ที่ N] [ไฟล์: ...] [สมุด: ...] อักขระเพี้ยนจาก OCR และแก้คำสะกดผิดจาก OCR ที่ชัดเจนโดยไม่เปลี่ยนความหมาย
3. ต่อบรรทัดที่ถูกตัดกลางประโยคให้เป็นย่อหน้าเดียว แยกย่อหน้าที่ยาวเกินไปตามประเด็น
4. จัดลำดับชั้นหัวข้อ h1 (ส่วนใหญ่/บท) → h2 (หัวข้อ) → h3 (หัวข้อย่อย) ตั้งชื่อหัวข้อที่ขาดหายจากเนื้อหาจริงได้ (สั้น กระชับ)
5. ลำดับ/ขั้นตอน → ol, ข้อย่อย → ul, ข้อมูลเปรียบเทียบหรือคู่ “หัวข้อ: ค่า” ตั้งแต่ 3 คู่ → table (แถวแรกของ rows คือหัวตาราง ทุกแถวมีจำนวนช่องเท่ากัน)
6. callout ใช้เน้นจุดสำคัญอย่างพอดี (ไม่เกินประมาณ 1 กล่องต่อ 3–4 ย่อหน้า): tone note หมายเหตุ, tip เคล็ดลับ, warn ข้อควรระวัง/ข้อยกเว้น, key จุดสำคัญ/ต้องจำ, def นิยาม, sum สรุป
7. ในข้อความใช้ **ตัวหนา** กับคำนิยาม/คำสำคัญ และ ==ไฮไลต์== กับตัวเลข/ข้อมูลที่ต้องจำ อย่างพอดี ห้ามใช้ Markdown อื่น
8. ไม่ต้องใส่อีโมจิ เลขลำดับหัวข้อ หรือสัญลักษณ์ bullet ไว้ในข้อความ (ระบบใส่ให้เองตามสไตล์)
9. ใช้ภาษาไทยเป็นหลัก คงคำศัพท์ภาษาอังกฤษตามต้นฉบับ
วัตถุประสงค์/โทนเอกสาร: ${FM_AI_OBJ[o.obj] || FM_AI_OBJ.article}
การจัดโครงสร้างที่ผู้ใช้เลือก: ${(o.struct || []).map(s => FM_AI_STRUCT[s]).filter(Boolean).join(' • ') || FM_AI_STRUCT.regroup}${o.brief ? `\nบรีฟเพิ่มเติมจากผู้ใช้ (ใช้กำหนดโครงสร้าง/การเน้น ส่วนสี ฟอนต์ ไอคอน ระบบจัดเอง): ${o.brief}` : ''}
วิธีกรอกผลลัพธ์: title = ชื่อเอกสาร, subtitle = คำโปรยหรือข้อมูลรอง (เว้นว่างได้), blocks = บล็อกเรียงตามลำดับเนื้อหา — type h1/h2/h3 ใช้ text • p ใช้ text • ul/ol ใช้ items • table ใช้ rows • callout ใช้ tone, title และ text และ/หรือ items • quote ใช้ text • hr ไม่ใช้ฟิลด์ใด — ฟิลด์ที่ไม่ใช้ให้เป็นสตริงว่างหรืออาร์เรย์ว่าง และ tone = none เมื่อไม่ใช่ callout`;
  const user = `จัดรูปแบบเอกสารด้านล่างตามหลักการ โดยคงเนื้อหาครบถ้วน${o.title ? `\nชื่อไฟล์/ที่มา: ${o.title}` : ''}`;
  return { system, user };
}
var FM_AI_SCHEMA = (() => {
  const S = { type: 'string' }, A = items => ({ type: 'array', items }), O = props => ({ type: 'object', additionalProperties: false, required: Object.keys(props), properties: props }), E = vals => ({ type: 'string', enum: vals });
  return O({ title: S, subtitle: S, blocks: A(O({ type: E(['h1', 'h2', 'h3', 'p', 'ul', 'ol', 'table', 'callout', 'quote', 'hr']), text: S, title: S, tone: E(['none', 'note', 'tip', 'warn', 'key', 'def', 'sum']), items: A(S), rows: A(A(S)) })) });
})();
function format_(req) {
  var key = prop_('ANTHROPIC_API_KEY');
  if (!key) fail_('ยังไม่ได้ตั้งค่า ANTHROPIC_API_KEY', 'NOAI');
  var text = String(req.text || '').slice(0, 150000);
  if (text.replace(/\s+/g, '').length < 20) fail_('ข้อความสั้นเกินไป');
  var objs = Object.keys(FM_AI_OBJ), sts = Object.keys(FM_AI_STRUCT);
  var o = {
    obj: objs.indexOf(String(req.obj)) >= 0 ? String(req.obj) : 'article',
    struct: (Array.isArray(req.struct) ? req.struct : []).map(String).filter(function (s) { return sts.indexOf(s) >= 0; }),
    brief: String(req.brief || '').slice(0, 1200),
    title: String(req.title || '').slice(0, 200)
  };
  var P = fmAIPrompt(o);
  var body = {
    model: CLAUDE_MODEL,
    max_tokens: 64000,
    fallbacks: 'default',
    output_config: { effort: 'medium', format: { type: 'json_schema', schema: FM_AI_SCHEMA } },
    system: P.system,
    messages: [{ role: 'user', content: '<document>\n' + text + '\n</document>\n\n' + P.user }]
  };
  var r = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true, payload: JSON.stringify(body),
    headers: { 'x-api-key': key, 'anthropic-version': '2026-10-21', 'anthropic-beta': 'server-side-fallback-2026-07-01' }
  });
  var codeHttp = r.getResponseCode(), j;
  try { j = JSON.parse(r.getContentText()); } catch (e) { fail_('AI ตอบกลับไม่ถูกต้อง (HTTP ' + codeHttp + ')', 'AIERR'); }
  if (codeHttp !== 200) fail_('AI ผิดพลาด: ' + (j.error && j.error.message || codeHttp), 'AIERR');
  if (j.stop_reason === 'refusal') fail_('AI ปฏิเสธการจัดรูปแบบเนื้อหานี้', 'AIERR');
  if (j.stop_reason === 'max_tokens') fail_('เอกสารยาวเกินกว่าที่ AI จัดได้ในครั้งเดียว — ลองแบ่งไฟล์', 'AIERR');
  var out = (j.content || []).filter(function (b) { return b.type === 'text'; }).map(function (b) { return b.text; }).join('');
  var doc; try { doc = JSON.parse(out); } catch (e) { fail_('AI ส่งข้อมูลกลับมาไม่สมบูรณ์', 'AIERR'); }
  return { doc: doc, model: j.model };
}

/* ---------------- AI อ่านภาพ (OCR ด้วย Claude vision) — 2.11.0 ---------------- */
var OCR_AI_PROMPT = `คุณคือระบบถอดข้อความจากภาพ (OCR) ที่แม่นยำที่สุด หน้าที่เดียวคือคัดลอกข้อความทุกตัวอักษรที่ปรากฏในภาพตามที่เขียนจริง ทั้งภาษาไทย ภาษาอังกฤษ เลขไทย เลขอารบิก สัญลักษณ์ และลายมือ
กติกา:
- ห้ามสรุป ห้ามแปล ห้ามแก้คำ ห้ามเติมคำที่ไม่มีในภาพ ห้ามบรรยายรูปภาพ
- เรียงตามลำดับการอ่านจริง: บนลงล่าง ซ้ายไปขวา ถ้าจัดเป็นหลายคอลัมน์ให้อ่านจบทีละคอลัมน์
- หนึ่งบรรทัดในภาพ = หนึ่งบรรทัดในคำตอบ เว้นบรรทัดว่างหนึ่งบรรทัดระหว่างย่อหน้าหรือกลุ่มข้อความที่แยกกัน
- คงเลขข้อ ตัวอักษรนำ และสัญลักษณ์หัวข้อเดิมไว้ รายการแบบจุดให้ขึ้นต้นด้วย "• "
- ตาราง (มีเส้นตาราง หรือจัดเป็นแถวและคอลัมน์ชัดเจน รวมถึงรายชื่อที่มีหลายคอลัมน์) ให้เขียนแบบ Markdown หนึ่งแถวต่อบรรทัด เช่น | ลำดับ | ชื่อ-นามสกุล | ห้อง | — แถวแรกคือหัวตาราง ไม่ต้องมีแถวเส้นคั่น --- ช่องว่างให้เว้นว่างไว้ระหว่าง | |
- ช่องกรอกที่เป็นเส้นประหรือจุดไข่ปลาว่าง ให้ใส่ ........ ถ้ามีลายมือเขียนบนเส้น ให้ใส่ข้อความที่เขียนแทน
- ข้อความบนป้าย ริบบิ้น สติกเกอร์ หรือกรอบตกแต่ง ให้คัดลอกด้วยตามตำแหน่งที่อ่าน
- ตัวอักษรที่อ่านไม่ออกจริง ๆ ให้ใส่ [?]
- ตอบเฉพาะข้อความที่ถอดได้ ไม่มีคำนำ คำอธิบาย หรือ code fence`;
function ocr_(req) {
  var key = prop_('ANTHROPIC_API_KEY');
  if (!key) fail_('ยังไม่ได้ตั้งค่า ANTHROPIC_API_KEY', 'NOAI');
  var data = String(req.image || '').replace(/^data:[^,]*,/, '');
  var mime = /^image\/(jpeg|png|webp)$/.test(String(req.mime || '')) ? String(req.mime) : 'image/jpeg';
  if (data.length < 100) fail_('ไม่พบภาพที่ส่งมา');
  if (data.length > 6500000) fail_('ภาพใหญ่เกินไป');
  var body = {
    model: CLAUDE_MODEL,
    max_tokens: 16000,
    fallbacks: 'default',
    output_config: { effort: 'medium' },
    system: OCR_AI_PROMPT,
    messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: mime, data: data } }, { type: 'text', text: 'ถอดข้อความทั้งหมดในภาพนี้ตามกติกา' }] }]
  };
  var r = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true, payload: JSON.stringify(body),
    headers: { 'x-api-key': key, 'anthropic-version': '2026-10-21', 'anthropic-beta': 'server-side-fallback-2026-07-01' }
  });
  var codeHttp = r.getResponseCode(), j;
  try { j = JSON.parse(r.getContentText()); } catch (e) { fail_('AI ตอบกลับไม่ถูกต้อง (HTTP ' + codeHttp + ')', 'AIERR'); }
  if (codeHttp !== 200) fail_('AI ผิดพลาด: ' + (j.error && j.error.message || codeHttp), 'AIERR');
  if (j.stop_reason === 'refusal') fail_('AI ปฏิเสธการอ่านภาพนี้', 'AIERR');
  var out = (j.content || []).filter(function (b) { return b.type === 'text'; }).map(function (b) { return b.text; }).join('');
  return { text: out, model: j.model };
}

/* ---------------- one-time setup ---------------- */
function setup() {
  ensureSheet_();
  users_();
  secret_();
  try { CacheService.getScriptCache().remove('isreg'); if (isRegistry_()) { dirSheet_(); withLock_(function () { registrySyncCentral_(allUsers_()); }); Logger.log('ทะเบียนผู้ใช้กลาง: ชีต ' + REG_SHEET + ' พร้อมแล้ว'); } } catch (err) { Logger.log('ทะเบียนกลาง: ' + err); }
  Logger.log('พร้อมใช้งาน ✅ ไฟล์ข้อมูล: ' + ss_().getName() + ' → ' + ss_().getUrl());
  Logger.log('(เวอร์ชัน ' + SERVER_VERSION + ') ขั้นต่อไป: กด Deploy (การทำให้ใช้งานได้) → New deployment → Web app');
}
