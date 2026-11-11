/**
 * เคลมรูปโปร — หลังบ้าน v1.2 (LIVE — bound script 1CHHhZRP…)
 * วางเป็น Apps Script ที่ผูกกับชีท "D-MAN — รูปโปร (รัตนไพบูลย์)" (ส่วนขยาย → Apps Script)
 * หน้าที่เดียว: รับผลตรวจจากแอป แล้วเขียนต่อท้ายแถวของบิลนั้นในแท็บ รูปโปร ตั้งแต่คอลัมน์ N
 *   N ผลตรวจ (อนุมัติ / ตรวจสอบก่อน) | O ผู้ตรวจ (คนกด) | P เหตุผล | Q แถมตามบิล (DS DC)
 *   R ยอดรวมแถม (ชีทสรุป) | S แถมในรูป | T เวลาตรวจ | U อีเมลผู้ตรวจ
 *   แถวที่ตรวจสอบก่อน = ช่อง N พื้นส้ม · คนส่งต้องเป็นอีเมลในชีท Users (Active)
 * แอปอ่านผลกลับจาก CSV ของชีทเดียวกัน (ชีทเปิด public อยู่แล้ว) → ทุกเครื่อง/หัวหน้าเห็นตรงกัน
 * Deploy: เว็บแอป · Execute as = Me · Who has access = Anyone → เอา /exec ใส่ CFG.GAS_URL ในแอป
 */
const TAB = 'รูปโปร';
const USERS_ID = '1M6HdISsLN684qRWyQ73CA4AmUzmYtZaOlffDJXZZIXQ';   // ชีท Users (แท็บ gid 0)
const RES_COLS = ['ผลตรวจ', 'ผู้ตรวจ', 'เหตุผล', 'แถมตามบิล', 'ยอดรวมแถม', 'แถมในรูป', 'เวลาตรวจ', 'อีเมลผู้ตรวจ'];

function doGet(e) {
  const a = (e && e.parameter && e.parameter.action) || 'ping';
  if (a === 'setup') return json_(setupCols_());
  if (a === 'compCols') { const sh = sheet_(); return json_({ ok: true, cols: [COMP_COLS.p, COMP_COLS.b, COMP_BY].map(n => ({ name: n, col: colOf_(sh, n) })) }); }   // สร้างหัวคอลัมน์รูปชดเชยท้ายชีท (ซ้ำได้)
  if (a === 'drive') return json_({ ok: true, folder: compFolder_().getName() });   // เช็คสิทธิ์ Drive (ไม่แตะชีท)
  if (a === 'chk') return json_({ ok: true, allowed: userOk_(e.parameter.email) });   // ทดสอบสิทธิ์ (คืนแค่ true/false)
  return json_({ ok: true, ver: '1.2' });
}

function doPost(e) {
  let d = {};
  try { d = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, err: 'bad json' }); }
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return json_({ ok: false, err: 'busy' });
  try {
    if (!userOk_(d.email)) return json_({ ok: false, err: 'not allowed' });
    if (d.action === 'save') return json_(saveRows_(d));
    if (d.action === 'undo') return json_(undo_(d.bill));
    if (d.action === 'compUpload' || d.action === 'compRemove') {
      return json_(d.action === 'compUpload' ? compUpload_(d) : compRemove_(d));
    }
    return json_({ ok: false, err: 'unknown action' });
  } finally { lock.releaseLock(); }
}

/** กด ▶ Run ฟังก์ชันนี้ 1 ครั้งในเอดิเตอร์ = อนุญาตสิทธิ์ชีท + สร้างหัวคอลัมน์ N..U */
function setup() { Logger.log(JSON.stringify(setupCols_())); Logger.log(compFolder_().getName()); }

/** หา/สร้างหัวคอลัมน์ผลตรวจ ต่อจากคอลัมน์สุดท้ายที่มีหัว (ตอนนี้ = M → เริ่ม N) */
function setupCols_() {
  const sh = sheet_();
  const lastCol = sh.getLastColumn();
  const head = sh.getRange(1, 1, 1, lastCol).getValues()[0].map(String);
  const idx = {};
  let next = head.filter(String).length + 1;
  RES_COLS.forEach(h => {
    let i = head.indexOf(h);
    if (i < 0) { sh.getRange(1, next).setValue(h); i = next - 1; next++; }
    idx[h] = i + 1;
  });
  return { ok: true, idx: idx };
}

function saveRows_(d) {
  const sh = sheet_();
  const idx = setupCols_().idx;
  const n = sh.getLastRow() - 1;
  if (n < 1) return { ok: false, err: 'empty' };
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  const cBill = head.indexOf('เลขบิล') + 1;
  const bills = sh.getRange(2, cBill, n, 1).getValues().map(r => String(r[0]).trim());
  const name = String(d.checker || '').trim();
  const email = String(d.email || '').trim();
  const now = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'd/M/yyyy, HH:mm:ss');
  let wrote = 0;
  (d.rows || []).forEach(r => {
    const i = bills.indexOf(String(r.bill).trim());   // แถวแรกของบิลนี้
    if (i < 0) return;
    const ok = r.ok === true;
    const vals = { 'ผลตรวจ': ok ? 'อนุมัติ' : 'ตรวจสอบก่อน', 'ผู้ตรวจ': name, 'เหตุผล': ok ? '' : String(r.why || ''),
      'แถมตามบิล': r.got, 'ยอดรวมแถม': r.sum == null ? '' : r.sum, 'แถมในรูป': r.pc, 'เวลาตรวจ': now, 'อีเมลผู้ตรวจ': email };
    RES_COLS.forEach(h => sh.getRange(i + 2, idx[h]).setValue(vals[h]));
    sh.getRange(i + 2, idx['ผลตรวจ']).setBackground(ok ? '#e6f6ec' : '#fff4de').setFontColor(ok ? '#1f9d55' : '#c27c0e').setFontWeight('bold');
    wrote++;
  });
  return { ok: true, wrote: wrote };
}

/** อีเมลต้องอยู่ในชีท Users และ Status = Active (ว่าง = ผ่าน) */
function userInfo_(email) {
  email = String(email || '').trim().toLowerCase();
  if (!email) return { ok: false, role: 0 };
  const sh = SpreadsheetApp.openById(USERS_ID).getSheets().find(s => s.getSheetId() === 0);
  const v = sh.getDataRange().getDisplayValues();
  const h = v[0].map(x => String(x).replace(/\s/g, ''));
  const ce = h.indexOf('E-mail'), cs = h.indexOf('Status'), cr = h.indexOf('UserRole');
  const row = v.find(r => String(r[ce]).trim().toLowerCase() === email);
  if (!row) return { ok: false, role: 0 };
  const st = String(row[cs] || '').trim().toLowerCase();
  return { ok: !st || st === 'active', role: parseInt(row[cr], 10) || 1 };
}
function userOk_(email) { return userInfo_(email).ok; }

/* ── รูปชดเชย (แถมผิดแล้วส่งชดเชยรอบใหม่ นับรวมรอบเดิม) ─ ทุกคนที่อยู่ในชีท Users ──
   คอลัมน์: รูปชดเชย สินค้า | รูปชดเชย บิล (หลายรูป = ขึ้นบรรทัดใหม่) | เพิ่มรูปชดเชยโดย */
const COMP_COLS = { p: 'รูปชดเชย สินค้า', b: 'รูปชดเชย บิล' };
const COMP_BY = 'เพิ่มรูปชดเชยโดย';
function compFolder_() {
  const p = PropertiesService.getScriptProperties();
  const id = p.getProperty('COMP_FOLDER');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  const f = DriveApp.createFolder('เคลมรูปโปร - รูปชดเชย');
  f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  p.setProperty('COMP_FOLDER', f.getId());
  return f;
}
function colOf_(sh, name) {
  const last = sh.getLastColumn();
  const i = sh.getRange(1, 1, 1, last).getValues()[0].map(String).indexOf(name);
  if (i >= 0) return i + 1;
  if (last >= sh.getMaxColumns()) sh.insertColumnsAfter(last, 3);
  sh.getRange(1, last + 1).setValue(name);
  return last + 1;
}
function billRow_(sh, bill) {
  const cBill = colOf_(sh, 'เลขบิล');
  const v = sh.getRange(2, cBill, sh.getLastRow() - 1, 1).getValues().map(r => String(r[0]).trim());
  const i = v.indexOf(String(bill).trim());
  return i < 0 ? 0 : i + 2;
}
function compUpload_(d) {
  if (!COMP_COLS[d.kind] || !d.data) return { ok: false, err: 'bad request' };
  const sh = sheet_(), row = billRow_(sh, d.bill);
  if (!row) return { ok: false, err: 'bill not found' };
  const now = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'd/M/yyyy, HH:mm:ss');
  const name = String(d.bill).replace(/\W/g, '_') + '_' + d.kind + '_' + Date.now() + '.jpg';
  const file = compFolder_().createFile(Utilities.newBlob(Utilities.base64Decode(d.data), 'image/jpeg', name));
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  const col = colOf_(sh, COMP_COLS[d.kind]), cell = sh.getRange(row, col), old = String(cell.getValue() || '').trim();
  cell.setValue((old ? old + '\n' : '') + 'https://drive.google.com/file/d/' + file.getId() + '/view');
  sh.getRange(row, colOf_(sh, COMP_BY)).setValue(String(d.checker || d.email) + ' · ' + now);
  return { ok: true, id: file.getId() };
}
function compRemove_(d) {
  if (!COMP_COLS[d.kind] || !d.id) return { ok: false, err: 'bad request' };
  const sh = sheet_(), row = billRow_(sh, d.bill);
  if (!row) return { ok: false, err: 'bill not found' };
  const cell = sh.getRange(row, colOf_(sh, COMP_COLS[d.kind]));
  cell.setValue(String(cell.getValue() || '').split(/\s+/).filter(u => u && u.indexOf(d.id) < 0).join('\n'));
  return { ok: true };   // เอาออกจากชีทอย่างเดียว ไฟล์ยังอยู่ใน Drive
}

function undo_(bill) {
  const sh = sheet_();
  const idx = setupCols_().idx;
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  const cBill = head.indexOf('เลขบิล') + 1;
  const bills = sh.getRange(2, cBill, sh.getLastRow() - 1, 1).getValues().map(r => String(r[0]).trim());
  const i = bills.indexOf(String(bill).trim());
  if (i < 0) return { ok: false, err: 'not found' };
  RES_COLS.forEach(h => sh.getRange(i + 2, idx[h]).clearContent());
  sh.getRange(i + 2, idx['ผลตรวจ']).setBackground(null).setFontColor(null).setFontWeight('normal');
  return { ok: true };
}

/** แท็บรูปโปร (ชื่อเปลี่ยนก็ยังเจอ = แท็บ gid 0) */
function sheet_() { const ss = SpreadsheetApp.getActive(); return ss.getSheetByName(TAB) || ss.getSheets().find(s => s.getSheetId() === 0); }

function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
