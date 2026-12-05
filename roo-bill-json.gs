/****************************************************************
 * 🧾 ROO — Order JSON v1.4d  (.gs v2.78 · 27/11/2026 · v1.4b สถานะจัดยึด Supabase · v1.4c แถวจัดแล้วแช่แข็ง)
 *
 * ลงคู่ขนานกับของเดิม (ชีท order / Order ร้านส่ง + Supabase roo_sales / roo_special_sales ไม่แตะเลย):
 *   ① ชีทไฟล์แยก "ROO — Order JSON" แท็บ order + Order ร้านส่ง (หัว = หัวชีทเดิม + รายการ | จำนวนรายการ | ส่วน)
 *   ② Supabase roo_order_json (หัวเดียวกัน + แท็บ + row_key)
 *
 * กติกา v1.4 (สเปค = All App Aom/_PROMPT-order-json-rows.md)
 *   - รายการ "ขาย" ที่อนุมัติ/อนุมัติราคา/วงเงิน + ไม่ยกเลิก = รวมแถว (≤80 รายการ/แถว · JSON ≤45,000 ตัวอักษร)
 *   - ของแถม · รออนุมัติ · รออนุมัติราคา · ไม่อนุมัติ · ยกเลิก = แถวละ 1 รายการ (คอลัมน์สินค้าในแถวเติมค่า)
 *   - แถวรวมแยกตาม orderId / รหัสร้าน / สถานะอนุมัติ / สถานะจัด
 *   - ส่วน = แถวที่ n / ใบนี้มี N แถว (ใบ = billId · ว่าง = orderId)
 *
 * ทำงานยังไง (ไม่เพิ่มงานให้คำขอที่ลูกค้ารออยู่เลย)
 *   - ตัวตั้งเวลาทุก 5 นาที (bjTrigger) หาออเดอร์ที่เปลี่ยน:
 *       roo_sales / roo_special_sales แถวที่ created_at ใหม่กว่ารอบก่อน (mirror ลบแล้วเขียนใหม่ทุกครั้งที่ใบเปลี่ยน)
 *       + แถวที่ Picker เพิ่งมาร์คจัดแล้ววันนี้ (PATCH ไม่เปลี่ยน created_at)
 *     แล้วสร้างแถวของออเดอร์นั้นใหม่ทั้งชุดจากชีทเดิม (ชีท = ของจริง)
 *   - เขียนแถวใหม่ก่อน แล้วค่อยลบแถวเก่า → ล้มกลางทาง = เหลือแถวซ้ำ ไม่ใช่หาย
 *   - ปิด = BJ_ON = false · ทุกอย่าง try/catch ล้มแค่ log
 ****************************************************************/
var BJ_ON        = true;
var BJ_TABLE     = 'roo_order_json';
var BJ_MAX_ITEMS = 80;
var BJ_MAX_CHARS = 45000;
var BJ_NEW_COLS  = ['รายการ', 'จำนวนรายการ', 'ส่วน'];
var BJ_ITEM_COLS = ['รูปแบบ','Barcode','ชื่อสินค้า','จำนวน','หน่วย','ราคา','ยอดเงินรวม','ผู้อนุมัติ','เวลาอนุมัติ','เหตุผลที่ขอ',
                    'ส่วนต่างราคา','ราคาแนะนำ','ราคาขอขาย','โปรที่ใช้','lineId','ข้อมูลไม่ครบ','ที่มา'];
var BJ_NUM_COLS  = { 'จำนวน':1, 'ราคา':1, 'ยอดเงินรวม':1, 'ส่วนต่างราคา':1, 'ราคาแนะนำ':1, 'ราคาขอขาย':1 };
var BJ_TABS      = [ { tab: 'order', table: 'roo_sales' }, { tab: 'Order ร้านส่ง', table: 'roo_special_sales' } ];

/* ---------- ค่า / กลุ่ม ---------- */
function bjS_(v){ return v == null ? '' : String(v).trim(); }
function bjNum_(v){ var s = bjS_(v).replace(/,/g, ''); if (s === '') return null; var x = Number(s); return isNaN(x) ? s : x; }
function bjCell_(name, v){
  if (v instanceof Date) {
    if (name === 'เวลา' || name === 'เวลาอนุมัติ' || name === 'เวลาสั่งจัด') return hhmm_(v);
    return Utilities.formatDate(v, 'Asia/Bangkok', 'yyyy-MM-dd');
  }
  if (name === 'เวลา' || name === 'เวลาสั่งจัด') return hhmm_(v);
  if (typeof v === 'number') return v;
  return bjS_(v);
}
function bjGroup_(status, cancelled){
  var s = bjS_(status);
  if (cancelled) return 'ยกเลิก';
  if (s === 'อนุมัติ' || s === 'อนุมัติราคา' || s.indexOf('วงเงิน') >= 0) return 'ดึงได้';
  if (s === 'รออนุมัติราคา') return 'ขออนุมัติราคา';
  if (/ไม่อนุมัติ|ปฏิเสธ/.test(s)) return 'ไม่อนุมัติ';
  return 'รออนุมัติ';
}

/* ---------- บรรทัดเดิม (object หัวไทย) → แถวใหม่ ---------- */
function bjBuild_(tab, headers, lines){
  var groups = {}, order = [];
  lines.forEach(function(d){
    var g = bjGroup_(d['สถานะอนุมัติ'], bjS_(d['ยกเลิก']));
    var single = (g !== 'ดึงได้') || bjS_(d['รูปแบบ']) === 'แถม';
    var bill = bjS_(d['billId']) || bjS_(d['orderId']);
    var k = [bill, bjS_(d['orderId']), single ? 1 : 0, single ? bjS_(d['lineId']) : '', bjS_(d['รหัสร้าน']), bjS_(d['สถานะอนุมัติ']), bjS_(d['สถานะจัด'])];
    var ks = JSON.stringify(k);
    if (!groups[ks]) { groups[ks] = { k: k, ls: [] }; order.push(ks); }
    groups[ks].ls.push(d);
  });
  order.sort(function(a, b){
    var x = groups[a].k, y = groups[b].k;
    for (var i = 0; i < x.length; i++) { if (x[i] < y[i]) return -1; if (x[i] > y[i]) return 1; }
    return 0;
  });
  var H = headers.concat(BJ_NEW_COLS), rows = [];
  order.forEach(function(ks){
    var G = groups[ks], ls = G.ls.slice().sort(function(a, b){ return bjS_(a['lineId']) < bjS_(b['lineId']) ? -1 : 1; });
    var first = ls[0];
    var items = ls.map(function(d){
      var it = {};
      BJ_ITEM_COLS.forEach(function(c){
        if (headers.indexOf(c) < 0) return;
        var v = bjCell_(c, d[c]); if (v === '' || v == null) return;
        it[c] = BJ_NUM_COLS[c] ? bjNum_(v) : v;
      });
      return it;
    });
    bjSplit_(items).forEach(function(part, pi){
      var r = {};
      H.forEach(function(c){
        if (c === 'ยอดเงินรวม') {
          var t = 0; part.forEach(function(x){ if (typeof x['ยอดเงินรวม'] === 'number') t += x['ยอดเงินรวม']; });
          r[c] = Math.round(t * 100) / 100;
        }
        else if (c === 'รายการ') r[c] = JSON.stringify(part);
        else if (c === 'จำนวนรายการ') r[c] = part.length;
        else if (c === 'ส่วน') r[c] = '';
        else if (BJ_ITEM_COLS.indexOf(c) >= 0) r[c] = (ls.length === 1) ? bjCell_(c, first[c]) : '';
        else r[c] = bjCell_(c, first[c]);
      });
      r['_bill'] = G.k[0]; r['_chunk'] = pi + 1;
      rows.push(r);
    });
  });
  var tot = {}, seen = {};
  rows.forEach(function(r){ tot[r._bill] = (tot[r._bill] || 0) + 1; });
  rows.forEach(function(r){
    seen[r._bill] = (seen[r._bill] || 0) + 1;
    r['ส่วน'] = seen[r._bill] + '/' + tot[r._bill];
    r['row_key'] = [tab, r._bill, bjS_(r['orderId']), bjS_(r['รหัสร้าน']), bjS_(r['สถานะอนุมัติ']), bjS_(r['สถานะจัด']), bjS_(r['lineId']), r._chunk].join('|');
  });
  return rows;
}
function bjSplit_(items){
  var out = [], parts = [];
  for (var i = 0; i < items.length; i += BJ_MAX_ITEMS) parts.push(items.slice(i, i + BJ_MAX_ITEMS));
  if (!parts.length) parts.push([]);
  parts.forEach(function(p){
    var st = [p];
    while (st.length) {
      var q = st.shift();
      if (q.length > 1 && JSON.stringify(q).length > BJ_MAX_CHARS) { var h = Math.floor(q.length / 2); st.unshift(q.slice(0, h), q.slice(h)); }
      else out.push(q);
    }
  });
  return out;
}

/* ---------- อ่านบรรทัดเดิมจากชีท ROO ---------- */
function bjSourceSheet_(tab){
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  return tab === 'order' ? (ss.getSheetByName(ORDER_SHEET_NAME) || getSheetByGid(ss, ORDER_SHEET_GID))
                         : (ss.getSheetByName(SPECIAL_ORDER_SHEET_NAME) || getSheetByGid(ss, SPECIAL_ORDER_SHEET_GID));
}
/* orderIds = object {oid:1} หรือ null (= ทุกออเดอร์ที่ วัน >= sinceYmd) */
function bjReadLines_(tab, orderIds, sinceYmd){
  var sh = bjSourceSheet_(tab), last = sh.getLastRow();
  var rawH = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function(h){ return bjS_(h); });
  var byOrder = {};
  if (last >= 2) {
    var vals = sh.getRange(2, 1, last - 1, rawH.length).getValues();
    var oc = rawH.indexOf('orderId'), dc = rawH.indexOf('วัน');
    vals.forEach(function(v){
      var oid = bjS_(v[oc]); if (!oid) return;
      if (orderIds && !orderIds[oid]) return;
      if (!orderIds && sinceYmd && String(bjCell_('วัน', v[dc])) < sinceYmd) return;
      var d = {}; rawH.forEach(function(h, i){ if (h) d[h] = v[i]; });
      (byOrder[oid] = byOrder[oid] || []).push(d);
    });
  }
  return { headers: rawH.filter(function(h){ return h; }), byOrder: byOrder };
}

/* ---------- ไฟล์ชีท JSON ---------- */
function bjFile_(){
  var props = PropertiesService.getScriptProperties(), id = props.getProperty('BILL_JSON_SHEET_ID'), ss = null;
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; } }
  if (!ss) {
    ss = SpreadsheetApp.create('ROO — Order JSON');
    try { DriveApp.getFileById(ss.getId()).setSharing(DriveApp.Access.DOMAIN_WITH_LINK, DriveApp.Permission.VIEW); } catch (e2) {}
    props.setProperty('BILL_JSON_SHEET_ID', ss.getId());
  }
  return ss;
}
function bjTab_(ss, tab, headers){
  var H = headers.concat(BJ_NEW_COLS), sh = ss.getSheetByName(tab);
  if (!sh) {
    sh = ss.insertSheet(tab);
    sh.getRange(1, 1, 1, H.length).setValues([H]).setFontWeight('bold');
    sh.setFrozenRows(1);
    sh.getRange(1, 1, sh.getMaxRows(), H.length).setNumberFormat('@');
    [H.indexOf('ยอดเงินรวม'), H.indexOf('จำนวนรายการ')].forEach(function(i){ if (i >= 0) sh.getRange(1, i + 1, sh.getMaxRows(), 1).setNumberFormat('0.##'); });
    var old = ss.getSheetByName('order_json'); if (old) { try { ss.deleteSheet(old); } catch (e) {} }   // แท็บรุ่นทดลองก่อนหน้า
  }
  return { sh: sh, H: sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function(h){ return bjS_(h); }) };
}
function bjWriteSheet_(tab, headers, orderIds, rows){
  var t = bjTab_(bjFile_(), tab, headers), sh = t.sh, H = t.H;
  var oc = H.indexOf('orderId') + 1, last = sh.getLastRow(), old = [];
  if (last >= 2 && oc > 0) {
    sh.getRange(2, oc, last - 1, 1).getValues().forEach(function(v, i){ if (orderIds[bjS_(v[0])]) old.push(i + 2); });
  }
  if (rows.length) {   // ① เขียนชุดใหม่ต่อท้ายก่อน
    var out = rows.map(function(r){ return H.map(function(h){ var v = r[h]; return v == null ? '' : v; }); });
    var start = sh.getLastRow() + 1;
    if (start + out.length - 1 > sh.getMaxRows()) {
      sh.insertRowsAfter(sh.getMaxRows(), start + out.length - 1 - sh.getMaxRows() + 200);
      sh.getRange(start, 1, out.length + 200, H.length).setNumberFormat('@');
      [H.indexOf('ยอดเงินรวม'), H.indexOf('จำนวนรายการ')].forEach(function(i){ if (i >= 0) sh.getRange(start, i + 1, out.length + 200, 1).setNumberFormat('0.##'); });
    }
    sh.getRange(start, 1, out.length, H.length).setValues(out);
  }
  old.sort(function(a, b){ return b - a; });   // ② ลบชุดเก่า ล่างขึ้นบน · ช่วงติดกันลบทีเดียว
  for (var i = 0; i < old.length; ) {
    var j = i; while (j + 1 < old.length && old[j + 1] === old[j] - 1) j++;
    sh.deleteRows(old[j], j - i + 1);
    i = j + 1;
  }
  return { added: rows.length, removed: old.length };
}

/* ---------- Supabase ---------- */
function bjSupaCols_(H){
  var cols = ['แท็บ', 'row_key'];
  H.forEach(function(c){ if (_supaHasCol_(BJ_TABLE, c)) cols.push(c); });
  return cols;
}
function bjWriteSupa_(tab, headers, orderIds, rows){
  if (!SUPABASE_URL || SUPABASE_URL.indexOf('PASTE') >= 0) return { skipped: true };
  var H = headers.concat(BJ_NEW_COLS), cols = bjSupaCols_(H);
  var hdr = { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + SUPABASE_KEY };
  var base = SUPABASE_URL + '/rest/v1/' + BJ_TABLE, keep = {}, up = 0;
  var nowIso = new Date().toISOString();
  var payload = rows.map(function(r){
    var o = { updated_at: nowIso }; keep[r.row_key] = 1;
    cols.forEach(function(c){
      var v = (c === 'แท็บ') ? tab : r[c];
      if (c === 'รายการ') v = JSON.parse(r['รายการ']);
      else if (c === 'ยอดเงินรวม' || c === 'จำนวนรายการ') v = (v === '' || v == null) ? null : Number(v);
      else v = (v === '' || v == null) ? null : String(v);
      o[c] = v;
    });
    return o;
  });
  var dropped = [];
  for (var i = 0; i < payload.length; i += 200) {   // ① upsert ชุดใหม่
    for (var tries = 0; ; tries++) {
      var res = UrlFetchApp.fetch(base + '?on_conflict=row_key', { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
        headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + SUPABASE_KEY, Prefer: 'resolution=merge-duplicates,return=minimal' },
        payload: JSON.stringify(payload.slice(i, i + 200)) });
      if (res.getResponseCode() < 300) break;
      /* ตารางยังไม่มีคอลัมน์นี้ (เช่น ชื่อรูท/วันส่ง/ที่มา) → ตัดคอลัมน์นั้นทิ้งแล้วส่งใหม่ (ห้ามล้มทั้งชุด) */
      var mm = String(res.getContentText()).match(/Could not find the '([^']+)' column/);
      if (!mm || tries > 8) throw new Error('supabase upsert ' + res.getResponseCode() + ' ' + String(res.getContentText()).slice(0, 300));
      dropped.push(mm[1]); payload.forEach(function(o){ delete o[mm[1]]; });
    }
    up += Math.min(200, payload.length - i);
  }
  var oids = Object.keys(orderIds), del = [];   // ② ลบแถวเก่าของออเดอร์เหล่านี้ที่ไม่อยู่ในชุดใหม่
  for (var k = 0; k < oids.length; k += 40) {
    var inList = oids.slice(k, k + 40).map(function(x){ return '"' + x + '"'; }).join(',');
    var g = UrlFetchApp.fetch(base + '?select=id,row_key&' + encodeURIComponent('"แท็บ"') + '=eq.' + encodeURIComponent(tab) +
      '&' + encodeURIComponent('"orderId"') + '=in.(' + encodeURIComponent(inList) + ')&limit=5000', { headers: hdr, muteHttpExceptions: true });
    if (g.getResponseCode() >= 300) throw new Error('supabase read ' + g.getResponseCode() + ' ' + String(g.getContentText()).slice(0, 200));
    JSON.parse(g.getContentText()).forEach(function(x){ if (!keep[x.row_key]) del.push(x.id); });
  }
  for (var m = 0; m < del.length; m += 150) {
    var d = UrlFetchApp.fetch(base + '?id=in.(' + del.slice(m, m + 150).join(',') + ')', { method: 'delete', headers: hdr, muteHttpExceptions: true });
    if (d.getResponseCode() >= 300) throw new Error('supabase delete ' + d.getResponseCode());
  }
  return { upserted: up, deleted: del.length, cols: cols.length, missingCols: dropped };
}

/* ---------- สร้างใหม่ทั้งชุดของออเดอร์ที่ระบุ ---------- */
/* v1.4b (26/11 · Claude): สถานะจัด ยึด Supabase เดิม (roo_sales / roo_special_sales) ตาม lineId
 *   Picker เขียน "จัดแล้ว" ลง Supabase เป็นหลัก · ชีทไม่ครบ (วัดจริง 26/11: 531 บรรทัดจัดแล้วใน Supabase แต่ชีทว่าง)
 *   → ไม่ทับ = Picker โหมด JSON เห็นบิลที่จัดไปแล้วเป็น "ยังไม่จัด" · ล้ม = ใช้ค่าชีทเดิม (ไม่หยุดงาน) */
var BJ_PICK_COLS = ['สถานะจัด', 'แอดมินจัด', 'วันสั่งจัด', 'เวลาสั่งจัด'];
function bjPickOverlay_(tab, byOrder){
  var T = BJ_TABS.filter(function(x){ return x.tab === tab; })[0]; if (!T) return 0;
  var oids = Object.keys(byOrder); if (!oids.length) return 0;
  var hdr = { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + SUPABASE_KEY }, map = {}, n = 0;
  var sel = encodeURIComponent(['lineId'].concat(BJ_PICK_COLS).map(function(c){ return '"' + c + '"'; }).join(','));
  for (var i = 0; i < oids.length; i += 40) {
    var inq = oids.slice(i, i + 40).map(function(o){ return '"' + String(o).replace(/"/g, '') + '"'; }).join(',');
    var r = UrlFetchApp.fetch(SUPABASE_URL + '/rest/v1/' + T.table + '?select=' + sel + '&' + encodeURIComponent('"orderId"') + '=in.(' + encodeURIComponent(inq) + ')&limit=10000', { headers: hdr, muteHttpExceptions: true });
    if (r.getResponseCode() >= 300) throw new Error('pick ' + T.table + ' ' + r.getResponseCode());
    JSON.parse(r.getContentText() || '[]').forEach(function(x){ if (x.lineId) map[x.lineId] = x; });
  }
  oids.forEach(function(o){ byOrder[o].forEach(function(d){ var x = map[bjS_(d['lineId'])]; if (!x) return;
    BJ_PICK_COLS.forEach(function(c){ var v = x[c] == null ? '' : x[c]; if (bjS_(d[c]) !== bjS_(v)) { d[c] = v; n++; } }); }); });
  return n;
}
/* v1.4c (27/11 · Claude · Surat: "Picker มาร์คจัดแล้วลงตาราง JSON เอง") — แถวที่ สถานะจัด = จัดแล้ว ใน roo_order_json = แช่แข็ง
 *   Picker เขียนสถานะจัดลงแถว JSON ตรง (ทั้งแถว) → ตอนสร้างใบใหม่ ห้ามย้ายรายการเข้า/ออก ห้ามลบ ห้ามเปลี่ยน row_key
 *   รายการที่อยู่ในแถวแช่แข็ง = ตัดออกจากชุดที่จะจัดกลุ่มใหม่ · ของสั่งเพิ่ม/ยังไม่จัด = ขึ้นแถวใหม่ตามกติกาเดิม */
function bjFrozen_(tab, orderIds){
  var oids = Object.keys(orderIds || {}), out = [];
  if (!oids.length || !SUPABASE_URL || SUPABASE_URL.indexOf('PASTE') >= 0) return out;
  var hdr = { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + SUPABASE_KEY }, base = SUPABASE_URL + '/rest/v1/' + BJ_TABLE;
  for (var i = 0; i < oids.length; i += 40) {
    var inq = oids.slice(i, i + 40).map(function(o){ return '"' + String(o).replace(/"/g, '') + '"'; }).join(',');
    var r = UrlFetchApp.fetch(base + '?select=*&' + encodeURIComponent('"แท็บ"') + '=eq.' + encodeURIComponent(tab) + '&' + encodeURIComponent('"orderId"') + '=in.(' + encodeURIComponent(inq) + ')&' +
      encodeURIComponent('"สถานะจัด"') + '=eq.' + encodeURIComponent('จัดแล้ว') + '&limit=5000', { headers: hdr, muteHttpExceptions: true });
    if (r.getResponseCode() >= 300) throw new Error('frozen ' + r.getResponseCode() + ' ' + String(r.getContentText()).slice(0, 150));
    out = out.concat(JSON.parse(r.getContentText() || '[]'));
  }
  return out;
}
function bjRebuild_(tab, orderIds, sinceYmd){
  var src = bjReadLines_(tab, orderIds, sinceYmd), ids = orderIds || {};
  var pickFix = 0; try { pickFix = bjPickOverlay_(tab, src.byOrder); } catch (e) { pickFix = 'error: ' + e; }
  var frozenRows = [], frozenLid = {};
  var frozen = bjFrozen_(tab, orderIds ? orderIds : (function(){ var o = {}; Object.keys(src.byOrder).forEach(function(k){ o[k] = 1; }); return o; })());   // ล้ม = throw (ไม่เขียนอะไร · รอบหน้าทำซ้ำ) — ดีกว่าเขียนทับของที่จัดแล้ว
  frozen.forEach(function(rec){
    var r = {}; Object.keys(rec).forEach(function(c){ if (c !== 'id' && c !== 'updated_at') r[c] = rec[c]; });
    r['รายการ'] = JSON.stringify(rec['รายการ'] || []); r['_bill'] = bjS_(rec['billId']) || bjS_(rec['orderId']);
    (rec['รายการ'] || []).forEach(function(it){ if (it && it.lineId) frozenLid[it.lineId] = 1; });
    frozenRows.push(r);
  });
  if (frozen.length) Object.keys(src.byOrder).forEach(function(o){ src.byOrder[o] = src.byOrder[o].filter(function(d){ return !frozenLid[bjS_(d['lineId'])]; }); });
  if (!orderIds) Object.keys(src.byOrder).forEach(function(o){ ids[o] = 1; });
  var rows = [];
  Object.keys(ids).forEach(function(oid){ if (src.byOrder[oid]) rows = rows.concat(bjBuild_(tab, src.headers, src.byOrder[oid])); });
  rows = frozenRows.concat(rows);   // v1.4c แถวที่จัดแล้วคงเดิมทุกช่อง (row_key เดิม)
  var out = { tab: tab, orders: Object.keys(ids).length, rows: rows.length, pickFix: pickFix, frozen: frozenRows.length };
  if (!Object.keys(ids).length) return out;
  out.sheet = bjWriteSheet_(tab, src.headers, ids, rows);
  out.supa = bjWriteSupa_(tab, src.headers, ids, rows);
  return out;
}

/* ---------- หาออเดอร์ที่เปลี่ยน (จาก Supabase เดิม · อ่านอย่างเดียว) ---------- */
function bjChanged_(table, sinceIso, sinceHHmm, todayYmd){
  var hdr = { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + SUPABASE_KEY }, base = SUPABASE_URL + '/rest/v1/' + table, out = {};
  var q1 = base + '?select=' + encodeURIComponent('"orderId"') + '&created_at=gt.' + encodeURIComponent(sinceIso) + '&limit=10000';
  var r1 = UrlFetchApp.fetch(q1, { headers: hdr, muteHttpExceptions: true });
  if (r1.getResponseCode() >= 300) throw new Error('changed ' + table + ' ' + r1.getResponseCode());
  JSON.parse(r1.getContentText() || '[]').forEach(function(x){ if (x.orderId) out[x.orderId] = 1; });
  /* v1.4d (30/11): กรองชั่วโมงฝั่ง Supabase — เดิมดึง "ทุกบรรทัดที่จัดวันนี้" ทุก 5 นาที (~55 KB/รอบ · ~15 MB/วัน) แล้วค่อยกรองเวลาในสคริปต์
   *   "HH" ของ since → ได้ทั้งรูปแบบ "08:30" และ "08.30" (ทั้งคู่ >= "08") · กรองละเอียดต่อในสคริปต์เหมือนเดิม */
  var q2 = base + '?select=' + encodeURIComponent('"orderId","เวลาสั่งจัด"') + '&' + encodeURIComponent('"วันสั่งจัด"') + '=eq.' + todayYmd +
    (sinceHHmm > '00.00' ? '&' + encodeURIComponent('"เวลาสั่งจัด"') + '=gte.' + encodeURIComponent(String(sinceHHmm).slice(0, 2)) : '') + '&limit=10000';
  var r2 = UrlFetchApp.fetch(q2, { headers: hdr, muteHttpExceptions: true });
  if (r2.getResponseCode() >= 300) throw new Error('picked ' + table + ' ' + r2.getResponseCode());
  JSON.parse(r2.getContentText() || '[]').forEach(function(x){
    if (x.orderId && hhmm_(x['เวลาสั่งจัด']) >= sinceHHmm) out[x.orderId] = 1;
  });
  return out;
}

/* ---------- ตัวตั้งเวลา ---------- */
function bjTrigger(){ if (BJ_ON) { try { bjRun_(); } catch (e) { Logger.log('[bj] ' + e); } try { bjPruneDaily_(); } catch (e) { Logger.log('[bj prune] ' + e); } try { bjReconcileDaily_(); } catch (e) { Logger.log('[bj recon] ' + e); } } try { shipStatusRefresh_(); } catch (e) { Logger.log('[ship] ' + e); } }   /* v2.88: งาน JSON บิลก่อน · สถานะสินค้าทีหลัง (ไม่ไปหน่วงบิล) */
/* v1.4e (30/11): คิว "ออเดอร์ที่ถูกแก้แบบไม่ผ่าน mirror" — PATCH ตารางเดิมไม่เปลี่ยน created_at → bjChanged_ มองไม่เห็น
 *   (เคสจริง 28–29/11: ตัวปิดบิลร่างค้าง v2.77 เปลี่ยน รออนุมัติ→ไม่อนุมัติ 6 บรรทัด 3 บิล · JSON ค้างเป็น รออนุมัติ)
 *   ใครแก้ชีทเองให้เรียก bjDirty_(แท็บ, [orderId…]) · รอบตั้งเวลาถัดไป (≤5 นาที) สร้างใหม่ให้ */
function bjDirty_(tab, orderIds){
  try {
    if (!BJ_ON || !orderIds || !orderIds.length) return;
    var props = PropertiesService.getScriptProperties(), d = {};
    try { d = JSON.parse(props.getProperty('BJ_DIRTY') || '{}'); } catch (_) { d = {}; }
    d[tab] = d[tab] || {};
    orderIds.forEach(function(o){ if (o) d[tab][String(o)] = 1; });
    props.setProperty('BJ_DIRTY', JSON.stringify(d).slice(0, 8000));
  } catch (e) { Logger.log('[bj dirty] ' + e); }
}
/* v1.4e: ตาข่ายรองวันละครั้ง (หลังตี 4 · ตี 3 = ลบแถวว่าง) — สร้าง JSON ใหม่ทุกออเดอร์ 2 วันล่าสุดจากชีท จับทุกการแก้ที่ตกหล่น */
function bjReconcileDaily_(){
  var props = PropertiesService.getScriptProperties(), now = new Date();
  var today = Utilities.formatDate(now, 'Asia/Bangkok', 'yyyy-MM-dd');
  if (Number(Utilities.formatDate(now, 'Asia/Bangkok', 'H')) < 4 || props.getProperty('BJ_RECON') === today) return { skipped: true };
  var since = Utilities.formatDate(new Date(now.getTime() - 2 * 86400000), 'Asia/Bangkok', 'yyyy-MM-dd');
  var res = BJ_TABS.map(function(T){ try { return bjRebuild_(T.tab, null, since); } catch (e) { return { tab: T.tab, error: String(e) }; } });
  props.setProperty('BJ_RECON', today);
  Logger.log('[bj recon] ' + JSON.stringify(res).slice(0, 400));
  return { ok: true, since: since, result: res };
}
/* v1.4d (30/11): ลบแถวเก่าของ roo_order_json วันละครั้ง (เก็บ 60 วันตาม "วัน" · เหมือน roo_prune_old ของตารางเดิม) — ตารางนี้ไม่มีตัวลบมาก่อน */
var BJ_KEEP_DAYS = 60;
function bjPruneDaily_(){
  var props = PropertiesService.getScriptProperties(), today = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd');
  if (props.getProperty('BJ_PRUNED') === today) return { skipped: true };
  if (!SUPABASE_URL || SUPABASE_URL.indexOf('PASTE') >= 0) return { skipped: true };
  var cut = Utilities.formatDate(new Date(Date.now() - BJ_KEEP_DAYS * 86400000), 'Asia/Bangkok', 'yyyy-MM-dd');
  var r = UrlFetchApp.fetch(SUPABASE_URL + '/rest/v1/' + BJ_TABLE + '?' + encodeURIComponent('"วัน"') + '=lt.' + cut, { method: 'delete', muteHttpExceptions: true,
    headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + SUPABASE_KEY, Prefer: 'return=minimal' } });
  if (r.getResponseCode() >= 300) throw new Error('prune ' + r.getResponseCode() + ' ' + String(r.getContentText()).slice(0, 150));
  props.setProperty('BJ_PRUNED', today);
  return { ok: true, cut: cut };
}
function bjRun_(){
  var cache = CacheService.getScriptCache();
  if (cache.get('bj_running')) return { busy: true };
  cache.put('bj_running', '1', 330);
  var props = PropertiesService.getScriptProperties(), t0 = new Date();
  var since = props.getProperty('BJ_LAST') || new Date(t0.getTime() - 30 * 60000).toISOString();
  var sinceD = new Date(new Date(since).getTime() - 60000);   // เหลื่อม 1 นาที กันหลุด
  var res = { since: since, tabs: [] }, ok = true;
  try {
    var todayYmd = Utilities.formatDate(t0, 'Asia/Bangkok', 'yyyy-MM-dd');
    var sinceHHmm = Utilities.formatDate(sinceD, 'Asia/Bangkok', 'yyyy-MM-dd') < todayYmd ? '00.00' : Utilities.formatDate(sinceD, 'Asia/Bangkok', 'HH.mm');
    var dirty = {}; try { dirty = JSON.parse(props.getProperty('BJ_DIRTY') || '{}'); } catch (_) {}
    props.deleteProperty('BJ_DIRTY');
    BJ_TABS.forEach(function(T){
      try {
        var ch = bjChanged_(T.table, sinceD.toISOString(), sinceHHmm, todayYmd);
        Object.keys(dirty[T.tab] || {}).forEach(function(o){ ch[o] = 1; });   // v1.4e คิวแก้นอก mirror
        res.tabs.push(Object.keys(ch).length ? bjRebuild_(T.tab, ch) : { tab: T.tab, orders: 0 });
      } catch (e) { ok = false; res.tabs.push({ tab: T.tab, error: String(e) }); if (dirty[T.tab]) bjDirty_(T.tab, Object.keys(dirty[T.tab])); }
    });
    if (ok) props.setProperty('BJ_LAST', t0.toISOString());   // ล้ม = รอบหน้าทำช่วงเดิมซ้ำ (ไม่หลุด)
  } finally { cache.remove('bj_running'); }
  res.ms = new Date() - t0;
  try { Logger.log('[bj] ' + JSON.stringify(res).slice(0, 500)); } catch (_) {}
  return res;
}
function bjSetupTrigger_(){
  var n = 0;
  ScriptApp.getProjectTriggers().forEach(function(t){ if (t.getHandlerFunction() === 'bjTrigger') { ScriptApp.deleteTrigger(t); n++; } });
  ScriptApp.newTrigger('bjTrigger').timeBased().everyMinutes(5).create();
  return { ok: true, removedOld: n, every: '5 นาที' };
}
function bjStatus_(){
  var props = PropertiesService.getScriptProperties(), id = props.getProperty('BILL_JSON_SHEET_ID');
  var trig = ScriptApp.getProjectTriggers().filter(function(t){ return t.getHandlerFunction() === 'bjTrigger'; }).length;
  return { ok: true, ver: 'v2.78', on: BJ_ON, trigger: trig, last: props.getProperty('BJ_LAST'), sheet: id ? 'https://docs.google.com/spreadsheets/d/' + id : null };
}

/* ---------- actions (doPost) · คืน null = ไม่ใช่ action ของไฟล์นี้ ---------- */
function bjAction_(data){
  var a = String((data && data.action) || '');
  if (a === 'bjStatus') return bjStatus_();
  if (a === 'bjPreview') {   // อ่านอย่างเดียว
    var ids = {}; (data.orderIds || []).forEach(function(o){ ids[o] = 1; });
    var src = bjReadLines_(data.tab || 'order', ids), rows = [];
    Object.keys(ids).forEach(function(o){ if (src.byOrder[o]) rows = rows.concat(bjBuild_(data.tab || 'order', src.headers, src.byOrder[o])); });
    return { ok: true, rows: rows };
  }
  if (a === 'bjRebuild') {
    var ids2 = {}; (data.orderIds || []).forEach(function(o){ ids2[o] = 1; });
    return { ok: true, result: bjRebuild_(data.tab || 'order', ids2) };
  }
  if (a === 'bjBackfill') {   // ทุกออเดอร์ที่ วัน >= ย้อน N วัน (ทั้ง 2 แท็บ)
    var since = Utilities.formatDate(new Date(Date.now() - (Number(data.days) || 1) * 86400000), 'Asia/Bangkok', 'yyyy-MM-dd');
    return { ok: true, since: since, result: BJ_TABS.map(function(T){ return bjRebuild_(T.tab, null, since); }) };
  }
  if (a === 'bjRun') return { ok: true, result: bjRun_() };
  if (a === 'bjReconcile') { PropertiesService.getScriptProperties().deleteProperty('BJ_RECON'); return bjReconcileDaily_(); }
  if (a === 'bjSetupTrigger') return bjSetupTrigger_();
  return null;
}
