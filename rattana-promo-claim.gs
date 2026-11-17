/**
 * เคลมรูปโปร — หลังบ้าน v1.5 (LIVE — bound script 1CHHhZRP…)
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
  if (a === 'addTab') return json_({ ok: true, name: addTab_(true).getName() });   // สร้างแท็บ เพิ่มเองในแอป (ซ้ำได้)
  if (a === 'drive') return json_({ ok: true, folder: compFolder_().getName() });   // เช็คสิทธิ์ Drive (ไม่แตะชีท)
  if (a === 'chk') return json_({ ok: true, allowed: userOk_(e.parameter.email) });   // ทดสอบสิทธิ์ (คืนแค่ true/false)
  return json_({ ok: true, ver: '1.5' });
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
    if (d.action === 'addBill') return json_(addBill_(d));
    if (d.action === 'compBill') return json_(compBill_(d));
    if (d.action === 'compUpload' || d.action === 'compRemove') {
      return json_(d.action === 'compUpload' ? compUpload_(d) : compRemove_(d));
    }
    return json_({ ok: false, err: 'unknown action' });
  } finally { lock.releaseLock(); }
}

/** กด ▶ Run ฟังก์ชันนี้ 1 ครั้งในเอดิเตอร์ = อนุญาตสิทธิ์ชีท + สร้างหัวคอลัมน์ N..U */
function setup() { Logger.log(JSON.stringify(setupCols_())); Logger.log(compFolder_().getName()); }

/** หา/สร้างหัวคอลัมน์ผลตรวจ ต่อจากคอลัมน์สุดท้ายที่มีหัว (ตอนนี้ = M → เริ่ม N) */
function setupCols_(sh) {
  sh = sh || sheet_();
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
  const name = String(d.checker || '').trim();
  const email = String(d.email || '').trim();
  const now = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'd/M/yyyy, HH:mm:ss');
  const idxOf = {};
  let wrote = 0;
  (d.rows || []).forEach(r => {
    const f = findRow_(r.bill);   // แท็บ รูปโปร ก่อน แล้วค่อยแท็บ เพิ่มเองในแอป
    if (!f) return;
    const key = f.sh.getSheetId(), idx = idxOf[key] = idxOf[key] || setupCols_(f.sh).idx;
    const ok = r.ok === true;
    const vals = { 'ผลตรวจ': ok ? 'อนุมัติ' : 'ตรวจสอบก่อน', 'ผู้ตรวจ': name, 'เหตุผล': ok ? '' : String(r.why || ''),
      'แถมตามบิล': r.got, 'ยอดรวมแถม': r.sum == null ? '' : r.sum, 'แถมในรูป': r.pc, 'เวลาตรวจ': now, 'อีเมลผู้ตรวจ': email };
    RES_COLS.forEach(h => f.sh.getRange(f.row, idx[h]).setValue(vals[h]));
    f.sh.getRange(f.row, idx['ผลตรวจ']).setBackground(ok ? '#e6f6ec' : '#fff4de').setFontColor(ok ? '#1f9d55' : '#c27c0e').setFontWeight('bold');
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
  if (!sh || sh.getLastRow() < 2) return 0;
  const cBill = colOf_(sh, 'เลขบิล');
  const v = sh.getRange(2, cBill, sh.getLastRow() - 1, 1).getValues().map(r => String(r[0]).trim());
  const i = v.indexOf(String(bill).trim());
  return i < 0 ? 0 : i + 2;
}
/* ➕ บิลที่แอดมินเพิ่มเอง อยู่แท็บแยก "เพิ่มเองในแอป" (หัวคอลัมน์ชุดเดียวกับ รูปโปร + ที่มา) — แท็บ รูปโปร ไม่ถูกแตะ */
const ADD_TAB = 'เพิ่มเองในแอป';
function addTab_(create) {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(ADD_TAB);
  if (!sh && create) {
    sh = ss.insertSheet(ADD_TAB);
    const src = sheet_(), head = src.getRange(1, 1, 1, src.getLastColumn()).getValues()[0].map(String).filter(String);
    if (head.indexOf('ที่มา') < 0) head.push('ที่มา');
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}
/** หาแถวของบิล: แท็บ รูปโปร ก่อน → แท็บ เพิ่มเองในแอป */
function findRow_(bill) {
  for (const sh of [sheet_(), addTab_(false)]) { const row = billRow_(sh, bill); if (row) return { sh: sh, row: row }; }
  return null;
}
function compUpload_(d) {
  if (!COMP_COLS[d.kind] || !d.data) return { ok: false, err: 'bad request' };
  const f = findRow_(d.bill);
  if (!f) return { ok: false, err: 'bill not found' };
  const sh = f.sh, row = f.row;
  const now = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'd/M/yyyy, HH:mm:ss');
  const name = String(d.bill).replace(/\W/g, '_') + '_' + d.kind + '_' + Date.now() + '.jpg';
  const file = compFolder_().createFile(Utilities.newBlob(Utilities.base64Decode(d.data), 'image/jpeg', name));
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  const col = colOf_(sh, COMP_COLS[d.kind]), cell = sh.getRange(row, col), old = String(cell.getValue() || '').trim();
  cell.setValue((old ? old + '\n' : '') + 'https://drive.google.com/file/d/' + file.getId() + '/view');
  sh.getRange(row, colOf_(sh, COMP_BY)).setValue(String(d.checker || d.email) + ' · ' + now);
  return { ok: true, id: file.getId() };
}
/* บิลชดเชย — เลขบิลอีกใบของร้านเดียวกัน (แอปเลือกจาก sale data) · ยอดซื้อ/แถมของบิลนั้นบวกเข้ากับรอบนี้ในแอป
   คอลัมน์ บิลชดเชย (หลายใบ = ขึ้นบรรทัด) · on=true เพิ่ม / false เอาออก */
function compBill_(d) {
  const cb = String(d.cb || '').trim();
  if (!/^[A-Z]{2,4}\d{4,7}\/\d{3,6}$/.test(cb) || cb === String(d.bill).trim()) return { ok: false, err: 'bad request' };
  const f = findRow_(d.bill);
  if (!f) return { ok: false, err: 'bill not found' };
  const sh = f.sh, row = f.row;
  if (d.on && findRow_(cb)) return { ok: false, err: 'bill has own row' };   // บิลที่มีแถวรูปของตัวเองแล้ว ห้ามเอามาเป็นชดเชย
  const cell = sh.getRange(row, colOf_(sh, 'บิลชดเชย'));
  let list = String(cell.getValue() || '').split(/[\s,]+/).filter(Boolean).filter(x => x !== cb);
  if (d.on) list.push(cb);
  cell.setNumberFormat('@').setValue(list.join('\n'));
  const now = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'd/M/yyyy, HH:mm:ss');
  sh.getRange(row, colOf_(sh, COMP_BY)).setValue(String(d.checker || d.email) + ' · ' + now);
  return { ok: true, bills: list };
}
function compRemove_(d) {
  if (!COMP_COLS[d.kind] || !d.id) return { ok: false, err: 'bad request' };
  const f = findRow_(d.bill);
  if (!f) return { ok: false, err: 'bill not found' };
  const cell = f.sh.getRange(f.row, colOf_(f.sh, COMP_COLS[d.kind]));
  cell.setValue(String(cell.getValue() || '').split(/\s+/).filter(u => u && u.indexOf(d.id) < 0).join('\n'));
  return { ok: true };   // เอาออกจากชีทอย่างเดียว ไฟล์ยังอยู่ใน Drive
}

/* ➕ เพิ่มบิลเอง (บิลที่ยังไม่มีแถวในชีท) — อัปรูปจากแอป แล้วต่อแถวใหม่ในแท็บ เพิ่มเองในแอป (ไม่แตะแท็บ รูปโปร)
   รูปตั้งกอง 1 รูป → รูปสินค้า+ของแถม · รูปบิลรูปแรก → รูปใบบิล · ที่เหลือ → รูป 3, รูป 4, … */
function addBill_(d) {
  const bill = String(d.bill || '').trim();
  const bs = (d.b || []).filter(Boolean).slice(0, 4);
  if (!bill || !d.p || !bs.length) return { ok: false, err: 'bad request' };
  if (findRow_(bill)) return { ok: false, err: 'exists' };   // มีแถวแล้ว (แท็บไหนก็ได้) ห้ามซ้ำ
  const sh = addTab_(true);   // มีแถวแล้ว ห้ามซ้ำ
  const folder = compFolder_(), safe = bill.replace(/\W/g, '_');
  const up = (b64, tag) => {
    const f = folder.createFile(Utilities.newBlob(Utilities.base64Decode(b64), 'image/jpeg', safe + '_add_' + tag + '_' + Date.now() + '.jpg'));
    f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    return 'https://drive.google.com/file/d/' + f.getId() + '/view';
  };
  const now = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'd/M/yyyy, HH:mm:ss');
  const name = String(d.checker || d.email).trim();
  const vals = { 'วันเวลาบันทึก': now, 'รหัสใบคุม': d.ctrl || '', 'เลขบิล': bill, 'รหัสร้าน': d.code || '', 'ชื่อร้าน': d.shop || '', 'คลัง': d.wh || '',
    'คนขับ': d.driver || '', 'โปร': d.promo || '', 'รูปสินค้า+ของแถม': up(d.p, 'p'), 'รูปใบบิล': up(bs[0], 'b1'),
    'ผู้ใส่รูป': name + ' (เพิ่มเองในแอป)', 'อีเมลผู้ใส่รูป': String(d.email || '').trim(), 'เวลาใส่รูป': now, 'ที่มา': 'เพิ่มเองในแอป' };
  bs.slice(1).forEach((b, i) => { vals['รูป ' + (i + 3)] = up(b, 'b' + (i + 2)); });
  Object.keys(vals).forEach(h => colOf_(sh, h));   // หัวที่ยังไม่มี (เช่น รูป 6) สร้างท้ายชีท
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  const row = head.map(h => (h in vals ? vals[h] : ''));
  const r = sh.getLastRow() + 1;
  sh.getRange(r, 1, 1, row.length).setNumberFormat('@').setValues([row]);   // ข้อความล้วน (รหัสร้าน/เลขบิลไม่เพี้ยน)
  return { ok: true, row: r };
}

function undo_(bill) {
  const f = findRow_(bill);
  if (!f) return { ok: false, err: 'not found' };
  const idx = setupCols_(f.sh).idx;
  RES_COLS.forEach(h => f.sh.getRange(f.row, idx[h]).clearContent());
  f.sh.getRange(f.row, idx['ผลตรวจ']).setBackground(null).setFontColor(null).setFontWeight('normal');
  return { ok: true };
}

/** แท็บรูปโปร (ชื่อเปลี่ยนก็ยังเจอ = แท็บ gid 0) */
function sheet_() { const ss = SpreadsheetApp.getActive(); return ss.getSheetByName(TAB) || ss.getSheets().find(s => s.getSheetId() === 0); }

function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
