/* ═══ 💛→📦 สินค้าสนใจ → Purchase Actions "สั่งซื้อ-โอนย้าย" รายสัปดาห์ (v1.2 · 07/12/2026 · +คอลัมน์ วัน (R) · v1.1 01/12 +สต็อก/คงเหลือกี่วัน W1 จาก Stocksync) ═══
 * ตัดรอบทุกวันอาทิตย์ 20:00 — รวมของที่ลูกค้า ROO กด ♡ สนใจ "ในสัปดาห์นั้น" (วันที่กดล่าสุด อยู่ในรอบ)
 *   → 1 บรรทัด/สินค้า (รวมลังทุกร้าน) · คลัง = W1 · วิธีการ = โอนย้าย · คลังต้นทาง = C4 · สถานะ = รอดำเนินการ
 *   → ข้ามสินค้าที่มีบรรทัด W1 "รอดำเนินการ" อยู่แล้วในแท็บนั้น (กันซ้ำกับเซลล์ / รอบก่อนที่ยังไม่ทำ)
 * Surat 01/12: "ตัดรอบทุกวันอาทิตย์ ส่งทีเดียว จะได้ไม่ซ้ำกันหลายบรรทัด" · รอบแรกเฉพาะที่กดในสัปดาห์นั้น (ของค้าง 159 ตัวไม่ส่ง)
 * เขียนคอลัมน์ A–O + วัน (R) · หมายเหตุ/วันที่เข้า ปล่อยให้จัดซื้อ · ไม่แตะแท็บสินค้าสนใจ
 * actions: ipPreview (อ่านอย่างเดียว) · ipRun (เขียนจริง) · ipSetupTrigger (ตั้งเวลาอาทิตย์ 20:00)
 */
var IP_PA_ID   = '1CqHARklgveAeJ6rTkNeyUSku__puTiNE7-c6ebn93W8';   // Purchase Actions
var IP_PA_TAB  = 'สั่งซื้อ-โอนย้าย';
var IP_DEST_WH = 'W1';
var IP_SS_ID   = '16mYDqAqqJma-_0vCIAajy6bcjdOZ7F6VagxkdkqAB2I', IP_SS_GID = '635140262';   // Stocksync

/* v1.1 (01/12): สต็อกปัจจุบัน + คงเหลือกี่วัน ของคลังปลายทาง — สูตรเดียวกับแอปเซลล์ (_computeRestockPlan)
 *   สต็อก = STOCK W1 แบบ ลัง.ชิ้น (ข้อความ ห้ามแปลงทศนิยม) · อัตราขาย/วัน = 0.3×(SELL 7D÷6) + 0.7×AVERAGE 60D (ไม่มีขาย 7 วัน = AVG 60D)
 *   คงเหลือกี่วัน = ชิ้นทั้งหมด ÷ อัตรา (ปัดเศษ · อัตรา 0 = ว่าง) · หาคอลัมน์จากชื่อหัว (gviz limit 0) ไม่ฮาร์ดโค้ดตัวอักษร */
function ipStock_(){
  var base = 'https://docs.google.com/spreadsheets/d/' + IP_SS_ID + '/gviz/tq?tqx=out:csv&headers=1&gid=' + IP_SS_GID + '&tq=';
  var H = Utilities.parseCsv(UrlFetchApp.fetch(base + encodeURIComponent('limit 0')).getContentText())[0] || [];
  function L(n){ var i = H.indexOf(n); if (i < 0) throw new Error('Stocksync ไม่มีคอลัมน์ ' + n); var s = ''; i++; while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
  var W = IP_DEST_WH, cols = ['PRODUCT NAME', 'CODE EA', 'CODE CS', 'QTY CS', 'STOCK ' + W, 'AVERAGE 60D_' + W, 'SELL 7D ' + W];
  var v = Utilities.parseCsv(UrlFetchApp.fetch(base + encodeURIComponent('select ' + cols.map(L).join(','))).getContentText());
  var out = { bc: {}, name: {} };
  for (var i = 1; i < v.length; i++) {
    var r = v[i], d = { stock: String(r[4] || '').trim(), cs: Math.max(1, Number(r[3]) || 1), avg: Number(r[5]) || 0, s7: Number(r[6]) || 0 };
    if (r[1]) out.bc[String(r[1]).trim()] = d;
    if (r[2]) out.bc[String(r[2]).trim()] = d;
    if (r[0]) out.name[String(r[0]).trim()] = d;
  }
  return out;
}
function ipDays_(d){
  if (!d) return '';
  var s = d.stock, k = s.indexOf('.'), cs = parseInt(k < 0 ? s : s.slice(0, k), 10) || 0, ea = k < 0 ? 0 : (parseInt(s.slice(k + 1).replace(/[^0-9]/g, ''), 10) || 0);
  var rate = d.s7 > 0 ? 0.3 * (d.s7 / 6) + 0.7 * d.avg : d.avg;
  return rate > 0 ? Math.round((cs * d.cs + ea) / rate) : '';
}

function ipWindow_(){
  var props = PropertiesService.getScriptProperties(), now = new Date();
  var last = props.getProperty('IP_LAST');
  var from = last ? new Date(last) : new Date(now.getTime() - 7 * 86400000);
  return { from: from, to: now };
}
function ipParseWhen_(v){     // 'dd/MM/yyyy HH:mm' หรือ Date
  if (v instanceof Date) return v;
  var m = String(v || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/);
  if (!m) return null;
  var y = Number(m[3]); if (y > 2400) y -= 543;
  return new Date(y + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2) + 'T' + ('0' + (m[4] || 0)).slice(-2) + ':' + (m[5] || '00') + ':00+07:00');
}
function ipBuild_(win){
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID), sh = ss.getSheetByName(INT_SHEET_NAME);
  if (!sh || sh.getLastRow() < 2) return { items: [] };
  var v = sh.getRange(2, 1, sh.getLastRow() - 1, INT_HEAD.length).getValues(), by = {};
  v.forEach(function(r){
    var t = ipParseWhen_(r[0]); if (!t || t < win.from || t >= win.to) return;
    var name = String(r[7] || '').trim(); if (!name) return;
    var g = by[name] || (by[name] = { name: name, bc: String(r[6] || '').replace(/^'/, '').trim(), qty: 0, shops: [], src: String(r[12] || '').trim() || 'C4' });
    if (!g.bc) g.bc = String(r[6] || '').replace(/^'/, '').trim();
    var q = Number(r[11]) || 1; g.qty += q;
    g.shops.push(String(r[1] || r[2] || '').trim() + (q > 1 ? ' (' + q + ')' : ''));
  });
  return { items: Object.keys(by).map(function(k){ return by[k]; }).sort(function(a, b){ return b.shops.length - a.shops.length || b.qty - a.qty; }) };
}
function ipPending_(pa){     // สินค้า W1 ที่ยังรอดำเนินการอยู่ในแท็บ → ไม่ลงซ้ำ
  var last = pa.getLastRow(), H = pa.getRange(1, 1, 1, pa.getLastColumn()).getValues()[0], out = { bc: {}, name: {} };
  if (last < 2) return out;
  function c(n){ for (var i = 0; i < H.length; i++) if (String(H[i]).trim() === n) return i; return -1; }
  var cW = c('คลัง'), cB = c('Barcode'), cN = c('ชื่อสินค้า'), cS = c('สถานะ');
  if (cW < 0 || cN < 0 || cS < 0) throw new Error('หัวคอลัมน์แท็บ ' + IP_PA_TAB + ' ไม่ตรง');
  var v = pa.getRange(2, 1, last - 1, Math.max(cW, cB, cN, cS) + 1).getValues();
  v.forEach(function(r){
    if (String(r[cW]).trim() !== IP_DEST_WH || String(r[cS]).trim() !== 'รอดำเนินการ') return;
    if (cB >= 0 && String(r[cB]).trim()) out.bc[String(r[cB]).trim()] = 1;
    out.name[String(r[cN]).trim()] = 1;
  });
  return out;
}
function ipRun_(apply){
  var win = ipWindow_(), b = ipBuild_(win), pa = SpreadsheetApp.openById(IP_PA_ID).getSheetByName(IP_PA_TAB);
  if (!pa) throw new Error('ไม่เจอแท็บ ' + IP_PA_TAB);
  var pend = ipPending_(pa), now = win.to, rows = [], skipped = [], stk = null;
  if (b.items.length) { try { stk = ipStock_(); } catch (e) { Logger.log('[ip stock] ' + e); } }   // อ่านไม่ได้ = เว้นว่าง ไม่ล้มทั้งรอบ
  var d = Utilities.formatDate(now, 'Asia/Bangkok', 'yyyy/MM/dd'), tm = Utilities.formatDate(now, 'Asia/Bangkok', 'HH:mm');
  b.items.forEach(function(g){
    if ((g.bc && pend.bc[g.bc]) || pend.name[g.name]) { skipped.push(g.name); return; }
    var sd = stk ? (stk.bc[g.bc] || stk.name[g.name]) : null;
    var why = 'ลูกค้า ROO กดสนใจ ' + g.shops.length + ' ร้าน: ' + g.shops.join(', ');
    if (why.length > 400) why = why.slice(0, 397) + '…';
    rows.push([d, tm, 'ROO', 'ลูกค้า ROO (สินค้าสนใจ)', IP_DEST_WH, (/^\d{1,15}$/.test(g.bc) ? Number(g.bc) : g.bc), g.name,
               g.qty, 'CS', sd ? (sd.stock || '0') : '', sd ? ipDays_(sd) : '', 'โอนย้าย', why, 'รอดำเนินการ', g.src || 'C4']);
  });
  var res = { from: _pingWhen_(win.from), to: _pingWhen_(win.to), products: b.items.length, add: rows.length, skippedPending: skipped, rows: rows };
  if (!apply) return res;
  if (rows.length) {
    var start = pa.getLastRow() + 1;
    pa.getRange(start, 10, rows.length, 1).setNumberFormat('@');   // สต็อก ลัง.ชิ้น เป็นข้อความ (11.400 ไม่กลายเป็น 11.4)
    pa.getRange(start, 1, rows.length, rows[0].length).setValues(rows);
    // v1.2: คอลัมน์ "วัน" ท้ายแท็บ (R) = วันที่ลง แบบแถวอื่น (ค่าวันที่ yyyy/mm/dd) · หาจากชื่อหัว "วัน" ตัวสุดท้าย (A ก็ชื่อ วัน)
    var H2 = pa.getRange(1, 1, 1, pa.getLastColumn()).getValues()[0], cR = -1;
    for (var hi = H2.length - 1; hi > 0; hi--) if (String(H2[hi]).trim() === 'วัน') { cR = hi; break; }
    if (cR >= rows[0].length) {
      var dv = Utilities.parseDate(d, 'Asia/Bangkok', 'yyyy/MM/dd');
      pa.getRange(start, cR + 1, rows.length, 1).setNumberFormat('yyyy/mm/dd')
        .setValues(rows.map(function(){ return [dv]; }));
    }
    res.wroteAt = start;
  }
  if (apply !== 'test') PropertiesService.getScriptProperties().setProperty('IP_LAST', win.to.toISOString());   // ทดสอบ = ไม่นับเป็นรอบส่งแล้ว
  return res;
}
/* ลบบรรทัดที่ระบบนี้เขียน (รหัสเซลล์ ROO + ชื่อ ลูกค้า ROO (สินค้าสนใจ) + วัน/เวลาตรง) — ใช้ล้างรอบทดสอบ */
function ipUndo_(day, time){
  if (!day || !time) return { ok: false, error: 'need day + time' };
  var pa = SpreadsheetApp.openById(IP_PA_ID).getSheetByName(IP_PA_TAB), last = pa.getLastRow(), n = 0;
  var v = pa.getRange(1, 1, last, 4).getDisplayValues();
  for (var i = last - 1; i >= 1; i--) {
    var r = v[i];
    if (r[2] === 'ROO' && r[3] === 'ลูกค้า ROO (สินค้าสนใจ)' && r[0] === day && r[1] === time) { pa.deleteRow(i + 1); n++; }
  }
  return { ok: true, deleted: n };
}
/* v1.2: เติมช่อง "วัน" (R) ที่ว่าง เฉพาะแถวของระบบนี้ (ROO + ลูกค้า ROO (สินค้าสนใจ)) = ค่าคอลัมน์ A · ไม่แตะแถวอื่น/ช่องอื่น */
function ipFixDay_(apply){
  var pa = SpreadsheetApp.openById(IP_PA_ID).getSheetByName(IP_PA_TAB), last = pa.getLastRow();
  var H = pa.getRange(1, 1, 1, pa.getLastColumn()).getValues()[0], cR = -1;
  for (var i = H.length - 1; i > 0; i--) if (String(H[i]).trim() === 'วัน') { cR = i; break; }
  if (cR < 0 || last < 2) return { ok: false, error: 'ไม่เจอคอลัมน์ วัน' };
  var v = pa.getRange(2, 1, last - 1, cR + 1).getDisplayValues(), hit = [];
  v.forEach(function(r, k){
    if (r[2] === 'ROO' && r[3] === 'ลูกค้า ROO (สินค้าสนใจ)' && !String(r[cR]).trim() && /^\d{4}\/\d{2}\/\d{2}$/.test(r[0])) hit.push({ row: k + 2, day: r[0] });
  });
  if (apply) hit.forEach(function(h){
    pa.getRange(h.row, cR + 1).setNumberFormat('yyyy/mm/dd').setValue(Utilities.parseDate(h.day, 'Asia/Bangkok', 'yyyy/MM/dd'));
  });
  return { ok: true, col: cR + 1, apply: !!apply, rows: hit };
}
function ipTrigger(){ try { Logger.log('[ip] ' + JSON.stringify(ipRun_(true)).slice(0, 500)); } catch (e) { Logger.log('[ip] ' + e); } }
function ipSetupTrigger_(){
  var n = 0;
  ScriptApp.getProjectTriggers().forEach(function(t){ if (t.getHandlerFunction() === 'ipTrigger') { ScriptApp.deleteTrigger(t); n++; } });
  ScriptApp.newTrigger('ipTrigger').timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(20).inTimezone('Asia/Bangkok').create();
  return { ok: true, removedOld: n, when: 'ทุกวันอาทิตย์ 20:00–21:00' };
}
function ipAction_(data){
  var a = String((data && data.action) || '');
  if (a === 'ipPreview') return { ok: true, result: ipRun_(false) };
  if (a === 'ipRun') return { ok: true, result: ipRun_(true) };
  if (a === 'ipTest') return { ok: true, result: ipRun_('test') };   // เขียนจริงแต่ไม่ขยับ IP_LAST
  if (a === 'ipUndo') return ipUndo_(String(data.day || ''), String(data.time || ''));
  if (a === 'ipSetupTrigger') return ipSetupTrigger_();
  if (a === 'ipFixDay') return ipFixDay_(!!data.apply);   // v1.2 เติม วัน (R) ให้แถวเก่าที่ระบบนี้เขียน (ไม่ส่ง apply = ดูอย่างเดียว)
  return null;
}
