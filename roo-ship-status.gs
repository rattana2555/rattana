/* ═══ 🚚 v2.88 สถานะสินค้า (Surat 05/12) — แท็บ "สถานะสินค้า" ในหน้าสรุปของแอป ═══
 * ยึด "บิลที่เปิดไปส่งจริง" ไม่ใช่ออเดอร์ในแอป · ลูกค้าเห็นเฉพาะร้านตัวเอง · ไม่มีเวลาคาดว่าจะถึง
 * ขั้น: 1 เปิดบิล → 2 เตรียมสินค้า → 3 ส่งสินค้า → 4 สำเร็จ · -1 ส่งไม่สำเร็จ (+สาเหตุ)
 *   1 = บิลใน Doc W1/W4 แท็บ D ที่ SLMN_CODE ขึ้นต้น RO
 *   2 = ใบจองของบิลอยู่ในแผนจัดรถ (ไฟล์จัดรถ Keepdata / พรีปลีก) หรือบิลอยู่ในใบคุม D-Man
 *   3 = คนขับกดรับงานใบคุมนั้น (D-Man บันทึกเที่ยวส่ง · วันเวลาที่รับงาน) หรือมีร้านใดในใบคุมลงบันทึกบิลแล้ว
 *   4 = คนขับบันทึกส่งบิลนี้ (บันทึกบิลและการชำระ) · -1 = ไม่ได้ส่ง YES
 * การ์ด: 1 ใบคุม = 1 การ์ด 1 สถานะ (k = 'T|เลขใบคุม') · ยังไม่เข้าใบคุม = รวม 1 การ์ดต่อร้าน (k = 'W') แอปจัดกลุ่มเอง
 * ไม่ขึ้น: บิล DSC (ซื้อหน้าร้าน) · ส่งสำเร็จก่อนวันนี้ · เลยวันส่งตามแผนแล้วแต่ D-Man ไม่มีบันทึก (Surat ตกลง 05/12)
 * ของแถม: หาตัวซื้อจากชีท Promotion (ชื่อของแถม + วิธีวัด/ชื่อ → สินค้าในบิล) → it[4] = ชื่อตัวที่ซื้อ (แอปเรียงให้อยู่ใต้)
 * สร้างดัชนีทุก ~10 นาทีจาก bjTrigger → CacheService · shopOrders อ่านแคชอย่างเดียว (ไม่มีแคช = ไม่โชว์ ไม่ทำให้ช้า) */
var SHIP_ON = true;
var SHIP_DOC = { W1:'1DAyVrekM_49HGvhhGSRxqR_I0T7P3C8m', W4:'13rYehyXmEZWmKTdjxAVPrLn4GwEtHuve' };
var SHIP_DMAN = '1HoyuILDm8aOrUaLjo1YFbfZOoEiejaxRhh1ahR79Oeo', SHIP_DMAN_CV_GID = '0', SHIP_DMAN_LOG_GID = '2124504832', SHIP_DMAN_TRIP = 'บันทึกเที่ยวส่ง';
var SHIP_PLAN = '1OvXga8M0XuUEMYqWPj_AIcBHTEI_vA_WXXNJpqUk0aQ', SHIP_PLAN_TABS = ['Keepdata', 'พรีปลีก'];
var SHIP_PROMO = '1CqHARklgveAeJ6rTkNeyUSku__puTiNE7-c6ebn93W8', SHIP_PROMO_GID = '4345804';
var SHIP_STOCK = '16mYDqAqqJma-_0vCIAajy6bcjdOZ7F6VagxkdkqAB2I', SHIP_STOCK_GID = '635140262';
var SHIP_DAYS = 3;   /* ดึงบิลย้อนหลังกี่วัน */

function shipGviz_(id, tq, sheet, gid){
  var url = 'https://docs.google.com/spreadsheets/d/' + id + '/gviz/tq?headers=1&tqx=out:json&tq=' + encodeURIComponent(tq)
          + (sheet ? '&sheet=' + encodeURIComponent(sheet) : '') + (gid ? '&gid=' + gid : '');
  return shipGvizParse_(UrlFetchApp.fetch(url, { muteHttpExceptions:true }).getContentText());
}
function shipGvizUrl_(id, tq, sheet, gid){
  return 'https://docs.google.com/spreadsheets/d/' + id + '/gviz/tq?headers=1&tqx=out:json&tq=' + encodeURIComponent(tq)
       + (sheet ? '&sheet=' + encodeURIComponent(sheet) : '') + (gid ? '&gid=' + gid : '');
}
function shipGvizParse_(t){
  var j = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
  if (j.status === 'error') throw new Error('gviz ' + JSON.stringify(j.errors || ''));
  return { h: (j.table.cols || []).map(function(c){ return String(c.label || '').trim(); }),
           t: (j.table.cols || []).map(function(c){ return c.type || ''; }),
           r: (j.table.rows || []).map(function(r){ return (r.c || []).map(function(c){ return c ? c.v : null; }); }) };
}
/* แคชก้อนใหญ่ → หั่นทีละ 30,000 ตัวอักษร (ไทย 3 ไบต์ → ไม่ชนเพดาน 100KB/ค่า ของ CacheService) */
function shipCPut_(c, key, str, ttl){
  var n = Math.ceil(str.length / 30000), o = {}; o[key + '_n'] = String(n);
  for (var i = 0; i < n; i++) o[key + '_' + i] = str.substr(i * 30000, 30000);
  c.putAll(o, ttl);
}
function shipCGet_(c, key){
  var n = Number(c.get(key + '_n') || 0); if (!n) return null;
  var ks = []; for (var i = 0; i < n; i++) ks.push(key + '_' + i);
  var m = c.getAll(ks), s = ''; for (var j = 0; j < n; j++){ if (m[key + '_' + j] == null) return null; s += m[key + '_' + j]; }
  return s;
}
function shipColL_(h, name){ var i = h.indexOf(name); if (i < 0) throw new Error('ไม่เจอคอลัมน์ ' + name);
  var L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'; return i < 26 ? L[i] : L[Math.floor(i / 26) - 1] + L[i % 26]; }
/* หัวคอลัมน์ + ตัวอักษร · mustHave กันได้แท็บผิด (gviz ขอแท็บที่ไม่มี = ได้แท็บอื่นเงียบ ๆ) */
function shipHead_(id, sheet, gid, mustHave){
  var h = shipGviz_(id, 'limit 0', sheet, gid).h;
  if (mustHave && h.indexOf(mustHave) < 0) throw new Error('แท็บผิด ' + (sheet || gid) + ' ไม่มี ' + mustHave);
  return { h:h, L:function(n){ return shipColL_(h, n); } };
}
/* Date(2026,11,5,8,9) → '2026/12/05 08:09' */
function shipD_(v){
  var m = String(v == null ? '' : v).match(/Date\((\d+),(\d+),(\d+)(?:,(\d+),(\d+))?/);
  if (!m) return '';
  var p = function(n){ return ('0' + n).slice(-2); };
  return m[1] + '/' + p(+m[2] + 1) + '/' + p(m[3]) + (m[4] != null ? ' ' + p(m[4]) + ':' + p(m[5]) : '');
}
function shipN_(s){ return String(s == null ? '' : s).replace(/\s+/g, '').toLowerCase(); }

function shipBuildIndex_(){
  var tz = 'Asia/Bangkok', now = new Date();
  var today = Utilities.formatDate(now, tz, 'yyyy/MM/dd');
  var since = Utilities.formatDate(new Date(now.getTime() - SHIP_DAYS * 864e5), tz, 'yyyy/MM/dd');
  var sinceD = since.replace(/\//g, '-');
  var yest = Utilities.formatDate(new Date(now.getTime() - 864e5), tz, 'yyyy/MM/dd');

  /* ① บิล ROO จาก Doc แท็บ D */
  var bills = {};
  Object.keys(SHIP_DOC).forEach(function(wh){
    var H = shipHead_(SHIP_DOC[wh], 'D', null, 'TRD_REFER_REF');
    var cols = ['DATE','DI_REF','AR_CODE','AR_NAME','SLMN_CODE','SKU_NAME','TRD_UTQNAME','TRD_QTY','TRD_Q_FREE','TRD_G_AMT','DI_REMARK','TRD_REFER_REF'];
    var q = 'select ' + cols.map(H.L).join(',') + ' where ' + H.L('DATE') + " >= '" + since + "' and " + H.L('SLMN_CODE') + " starts with 'RO'";
    shipDocRows_(bills, shipGviz_(SHIP_DOC[wh], q, 'D').r);
  });
  var nos = Object.keys(bills);
  if (!nos.length) return {};

  /* ② แผนจัดรถ: เลขใบจอง → วันส่ง */
  var plan = {};
  SHIP_PLAN_TABS.forEach(function(tab){
    try{
      var H = shipHead_(SHIP_PLAN, tab, null, 'เลขบิล');
      shipGviz_(SHIP_PLAN, 'select ' + ['เลขบิล','วันที่ส่ง','สถานะ'].map(H.L).join(',') + ' where ' + H.L('วันที่ส่ง') + " >= date '" + sinceD + "'", tab).r
        .forEach(function(x){ if (x[0] && String(x[2] || '') !== 'เอาออก') plan[String(x[0]).trim()] = shipD_(x[1]); });
    }catch(e){ Logger.log('[ship plan ' + tab + '] ' + e); }
  });

  /* ③ D-Man: ใบคุม · บันทึกบิล · รับงาน */
  var cv = {};
  var Hc = shipHead_(SHIP_DMAN, null, SHIP_DMAN_CV_GID, 'Trans_Code');
  shipGviz_(SHIP_DMAN, 'select ' + Hc.L('Doc_No') + ',' + Hc.L('Trans_Code') + ' where ' + Hc.L('Doc_Date') + " >= date '" + sinceD + "'", null, SHIP_DMAN_CV_GID).r
    .forEach(function(x){ if (x[0] && x[1]) cv[x[0]] = String(x[1]).trim(); });
  var Hl = shipHead_(SHIP_DMAN, null, SHIP_DMAN_LOG_GID, 'Doc_No');
  var dl = {}, started = {};
  shipGviz_(SHIP_DMAN, 'select ' + ['เลขใบคุม','Doc_No','ไม่ได้ส่ง','สาเหตุไม่ส่ง','วัน+เวลา ที่ส่งสินค้า'].map(Hl.L).join(',')
            + ' where ' + Hl.L('Doc_Date') + " >= date '" + sinceD + "'", null, SHIP_DMAN_LOG_GID).r
    .forEach(function(x){
      if (x[0]) started[String(x[0]).trim()] = 1;
      if (!x[1]) return;
      var fail = String(x[2] || '').trim().toUpperCase() === 'YES';
      var prev = dl[x[1]]; if (prev && !prev.fail) return;                              /* ส่งสำเร็จรอบไหนก็ได้ = สำเร็จ */
      dl[x[1]] = { fail:fail, why:String(x[3] || '').trim(), t:shipD_(x[4]), tc:String(x[0] || '').trim() };
    });
  try{
    var Ht = shipHead_(SHIP_DMAN, SHIP_DMAN_TRIP, null, 'วันเวลาที่รับงาน');
    shipGviz_(SHIP_DMAN, 'select ' + Ht.L('รหัสใบคุม') + ',' + Ht.L('วันเวลาที่รับงาน') + ' where ' + Ht.L('วันเวลาที่รับงาน') + " >= datetime '" + sinceD + " 00:00:00'", SHIP_DMAN_TRIP).r
      .forEach(function(x){ if (x[0]) started[String(x[0]).trim()] = 1; });
  }catch(e){ Logger.log('[ship trip] ' + e); }

  /* ④ สถานะรายบิล + คัดเฉพาะที่ลูกค้าควรเห็น */
  var live = shipLive_(bills, plan, cv, dl, started, today, yest);

  /* ⑤ ของแถม → ตัวที่ซื้อ */
  try{ shipGiftParent_(live); }catch(e){ Logger.log('[ship gift] ' + e); }

  var idx = {};
  live.forEach(function(b){ var c = b.c; delete b.c; (idx[c] = idx[c] || []).push(b); });
  return idx;
}

function shipGiftParent_(live){
  var need = [];   /* บิลที่มีของแถมซึ่งไม่ใช่ตัวเดียวกับที่ซื้อ */
  live.forEach(function(b){
    var paid = {}; b.it.forEach(function(x){ if (x[3]) paid[shipN_(x[0])] = x[0]; });
    b.it.forEach(function(x){ if (x[3]) return; var p = paid[shipN_(x[0])]; if (p) x[4] = p; else need.push(b); });
  });
  if (!need.length) return;
  /* v2.90: จำตารางของแถม 30 นาที (อ่านสดรายร้านเรียกบ่อย) */
  var cc = CacheService.getScriptCache(), byGift = null;
  try { byGift = JSON.parse(shipCGet_(cc, 'ship2_promo') || 'null'); } catch (e) { byGift = null; }
  if (!byGift){
    var csv = Utilities.parseCsv(UrlFetchApp.fetch('https://docs.google.com/spreadsheets/d/' + SHIP_PROMO + '/export?format=csv&gid=' + SHIP_PROMO_GID,
                                                   { muteHttpExceptions:true }).getContentText('UTF-8'));
    var h = csv[0], iG = h.indexOf('แถมสินค้า'), iH = h.indexOf('วิธีวัด'), iW = h.indexOf('ชื่อ');
    if (iG < 0 || iH < 0 || iW < 0) throw new Error('ชีท Promotion หัวคอลัมน์ไม่ตรง');
    byGift = {}; csv.slice(1).forEach(function(r){ var g = shipN_(r[iG]); if (g) (byGift[g] = byGift[g] || []).push([String(r[iH]).trim(), shipN_(r[iW])]); });
    try { shipCPut_(cc, 'ship2_promo', JSON.stringify(byGift), 1800); } catch (e) { Logger.log('[ship promo cache] ' + e); }
  }
  /* หมวดของสินค้าที่ซื้อในบิลพวกนี้ (Stocksync · ทีละ 25 ชื่อ) */
  var names = {}; need.forEach(function(b){ b.it.forEach(function(x){ if (x[3]) names[x[0]] = 1; }); });
  var cat = {}, L = ['PRODUCT NAME','CAT GROUP','CAT BRAND','CAT SIZE'], H = null;
  /* v2.88: จำหมวดรายชื่อสินค้าไว้ 6 ชม. (หมวดแทบไม่เปลี่ยน) → รอบถัดไปยิงเฉพาะชื่อใหม่ */
  var mem = {};
  try { mem = JSON.parse(shipCGet_(cc, 'ship2_cat') || '{}'); } catch (e) { mem = {}; }
  Object.keys(names).forEach(function(n){ var m = mem[shipN_(n)]; if (m) cat[shipN_(n)] = { 'PRODUCT NAME':shipN_(n), 'CAT GROUP':m[0], 'CAT BRAND':m[1], 'CAT SIZE':m[2] }; });
  var list = Object.keys(names).filter(function(n){ return n.indexOf('"') < 0 && !cat[shipN_(n)]; });
  /* v2.88: ยิงพร้อมกัน (fetchAll) — เดิมทีละคำขอ ~20 ครั้ง × 1.7 วิ = ~35 วิ */
  var reqs = [];
  if (list.length){ H = shipHeadsC_([{ k:'stock', id:SHIP_STOCK, gid:SHIP_STOCK_GID, must:'CAT BRAND' }]).stock; if (!H) throw new Error('อ่านหัว Stocksync ไม่ได้'); }   /* v2.90: หัวจำ 10 นาที · ไม่มีชื่อใหม่ = ไม่ต้องอ่าน */
  for (var i = 0; i < list.length; i += 25){
    var w = list.slice(i, i + 25).map(function(n){ return H.L('PRODUCT NAME') + ' = "' + n + '"'; }).join(' or ');
    reqs.push({ url: shipGvizUrl_(SHIP_STOCK, 'select ' + L.map(H.L).join(',') + ' where ' + w, null, SHIP_STOCK_GID), muteHttpExceptions:true });
  }
  for (var k = 0; k < reqs.length; k += 20){
    UrlFetchApp.fetchAll(reqs.slice(k, k + 20)).forEach(function(res){
      try{ shipGvizParse_(res.getContentText()).r.forEach(function(x){
        var o = {}; L.forEach(function(kk, j){ o[kk] = shipN_(x[j]); }); cat[o['PRODUCT NAME']] = o; }); }
      catch(e){ Logger.log('[ship cat] ' + e); }   /* ล้มบางก้อน = ของแถมบางตัวไม่มีตัวพ่อ (ยังโชว์ได้) */
    });
  }
  if (reqs.length){
    Object.keys(cat).forEach(function(n){ var o = cat[n]; mem[n] = [o['CAT GROUP'], o['CAT BRAND'], o['CAT SIZE']]; });
    if (Object.keys(mem).length > 4000) { mem = {}; Object.keys(cat).forEach(function(n){ var o = cat[n]; mem[n] = [o['CAT GROUP'], o['CAT BRAND'], o['CAT SIZE']]; }); }
    try { shipCPut_(cc, 'ship2_cat', JSON.stringify(mem), 21600); } catch (e) { Logger.log('[ship cat cache] ' + e); }
  }
  need.forEach(function(b){
    b.it.forEach(function(x){
      if (x[3] || x[4]) return;
      (byGift[shipN_(x[0])] || []).some(function(pr){
        var hit = b.it.filter(function(p){ var c = cat[shipN_(p[0])]; return p[3] && c && c[pr[0]] === pr[1]; })[0];
        if (hit) x[4] = hit[0]; return !!hit;
      });
    });
  });
}

/* เรียกจาก bjTrigger (5 นาที) · สร้างใหม่ทุก 10 นาที */
function shipStatusRefresh_(force){
  if (!SHIP_ON) return;
  var c = CacheService.getScriptCache();
  /* v2.89: จดว่ารอบนี้จบที่ไหน (?action=shipDiag โชว์ try) — 07/12 ตัวตั้งเวลาวิ่งแต่ดัชนีไม่ถูกสร้าง หาเหตุไม่ได้ */
  var mark = function(w){ try { c.put('ship2_try', JSON.stringify({ t:Date.now(), w:w, f:!!force }), 21600); } catch(e){} };
  if (!force && Number(c.get('ship2_ts') || 0) > Date.now() - 9.5 * 60000) return mark('fresh');
  var hr = Number(Utilities.formatDate(new Date(), 'Asia/Bangkok', 'H'));
  if (!force && (hr < 5 || hr >= 22)) return mark('night');   /* กลางคืนไม่มีรถวิ่ง → ไม่สร้าง (แคช 1 ชม. หมด = แท็บหายเอง) */
  if (!force && c.get('ship2_busy')) return mark('busy');      /* trigger ซ้อนกัน = ไม่สร้างซ้ำ */
  c.put('ship2_busy', '1', 330); mark('start');
  try { var idx = shipBuildIndex_(), s = JSON.stringify(idx);
  shipCPut_(c, 'ship2', s, 3600); c.put('ship2_ts', String(Date.now()), 3600);
  mark('ok ' + Object.keys(idx).length + ' ร้าน ' + s.length + 'B');
  Logger.log('[ship] ' + Object.keys(idx).length + ' ร้าน ' + s.length + 'B'); }
  catch (e) { mark('err ' + String(e).slice(0, 300)); throw e; }
  finally { c.remove('ship2_busy'); }
}
/* v2.89: ตัวตั้งเวลาแยกของสถานะสินค้า (ไม่พึ่ง bjTrigger) · ติดตั้ง/ตรวจ ?action=shipSetup */
function shipTrigger(){ try { shipStatusRefresh_(); } catch (e) { Logger.log('[ship trig] ' + e); } }
function shipSetupTrigger_(){
  var n = 0; ScriptApp.getProjectTriggers().forEach(function(t){ if (t.getHandlerFunction() === 'shipTrigger') n++; });
  if (!n) ScriptApp.newTrigger('shipTrigger').timeBased().everyMinutes(10).create();
  return { ok:true, had:n, installed:!n };
}
function shipStatusRefreshNow(){ shipStatusRefresh_(true); }
function shipIndexCached_(){
  try{
    var s = shipCGet_(CacheService.getScriptCache(), 'ship2'); return s ? JSON.parse(s) : null;
  }catch(e){ return null; }
}
/* บิลที่กำลังส่งของร้านนี้ · รหัสร้าน = จากออเดอร์ 14 วันของร้าน + รหัสที่แอปส่งมา
 * คืน null = ยังไม่มีแคช (แอปไม่ต้องโชว์แท็บว่างผิด ๆ) · [] = ไม่มีของกำลังส่ง */
function shipCards_(bills, code){
  if (!SHIP_ON) return null;
  var idx = shipIndexCached_(); if (!idx) return null;
  var codes = {}; if (code) codes[String(code).replace(/\.0$/, '')] = 1;
  bills.forEach(function(b){ (b.items || []).forEach(function(it){ if (it.code) codes[String(it.code).replace(/\.0$/, '')] = 1; }); });
  var out = []; Object.keys(codes).forEach(function(c){ (idx[c] || []).forEach(function(b){ out.push(b); }); });
  return out;
}
/* ตรวจจากเบราว์เซอร์: ?action=shipDiag (นับอย่างเดียว ไม่คืนข้อมูลร้าน) */
function shipDiag_(){
  var idx = shipIndexCached_(), c = CacheService.getScriptCache();
  var tr0 = null; try { tr0 = JSON.parse(c.get('ship2_try') || 'null'); } catch(e){}
  if (!idx) return { ok:true, cached:false, try:tr0 };
  var n = { '1':0, '2':0, '3':0, '4':0, '-1':0 }, bills = 0;
  Object.keys(idx).forEach(function(k){ idx[k].forEach(function(b){ bills++; n[String(b.s)]++; }); });
  var tr = null; try { tr = JSON.parse(c.get('ship2_try') || 'null'); } catch(e){}
  return { ok:true, cached:true, try:tr, ts:Number(c.get('ship2_ts') || 0), shops:Object.keys(idx).length, bills:bills, byStatus:n };
}

/* ── ใช้ร่วม: ดัชนีรวม (shipBuildIndex_) + อ่านสดรายร้าน (shipFor_) ── */
function shipDocRows_(bills, rows){
  rows.forEach(function(x){
    var no = String(x[1] || '').trim(); if (!no || /^DSC/.test(no)) return;          /* DSC = ซื้อหน้าร้าน รับของเอง */
    var b = bills[no] || (bills[no] = { no:no, d:String(x[0] || ''), c:String(x[2] || '').replace(/\.0$/, ''), nm:String(x[3] || '').trim(), ref:{}, it:[] });
    var u = String(x[6] || '').replace(/x.*$/, ''), q1 = Number(x[7]) || 0, fr = Number(x[8]) || 0;
    if (q1) b.it.push([String(x[5] || ''), q1, u, Number(x[9]) || 0]);
    if (fr) b.it.push([String(x[5] || ''), fr, u, 0]);
    ((String(x[10] || '') + ' ' + String(x[11] || '')).match(/B[VK]\d{8}\/\d{3}/g) || []).forEach(function(r){ b.ref[r] = 1; });
  });
}
function shipLive_(bills, plan, cv, dl, started, today, yest){
  var live = [];
  Object.keys(bills).forEach(function(no){
    var b = bills[no], refs = Object.keys(b.ref), s = 1, ship = '';
    refs.forEach(function(r){ if (plan[r] != null){ s = 2; if (!ship || plan[r] > ship) ship = plan[r]; } });
    var g = dl[no], tc = cv[no] || (g && g.tc) || '';
    if (tc){ s = Math.max(s, 2); if (started[tc]) s = 3; }
    var t = '', why = '';
    if (g){ if (g.fail){ s = -1; why = g.why || 'ขนส่งแจ้งว่าส่งไม่ได้'; } else { s = 4; t = g.t; } }
    var show = s === 4 ? t.indexOf(today) === 0
             : s === 3 || s === -1 ? true
             : ship ? ship.slice(0, 10) >= today
             : b.d >= yest;
    if (!show) return;
    live.push({ no:no, d:b.d, c:b.c, nm:b.nm, s:s, k:tc ? 'T|' + tc : 'W', why:why, t:t, it:b.it });
  });
  return live;
}
function shipDlRow_(dl, started, x){
  if (x[0]) started[String(x[0]).trim()] = 1;
  if (!x[1]) return;
  var fail = String(x[2] || '').trim().toUpperCase() === 'YES';
  var prev = dl[x[1]]; if (prev && !prev.fail) return;                                  /* ส่งสำเร็จรอบไหนก็ได้ = สำเร็จ */
  dl[x[1]] = { fail:fail, why:String(x[3] || '').trim(), t:shipD_(x[4]), tc:String(x[0] || '').trim() };
}

/* ═══ 🚚 v2.90 (Surat 07/12 "อ่านข้อมูลปกติแบบคนอื่นไม่ได้หรอ") — อ่านสดเฉพาะร้านที่เปิดดู ═══
 * ไม่พึ่งดัชนีรวม/ตัวตั้งเวลา · ยิง gviz กรองรหัสร้าน/เลขบิล/เลขใบคุม ทีละรอบพร้อมกัน (fetchAll) ~4 รอบ
 * หัวคอลัมน์จำ 10 นาที · ผลรายร้านจำ 90 วิ (กดเปิดซ้ำไม่ยิงใหม่) · แอปเรียก action=shipFor แยกจาก shopOrders */
function shipGvizAll_(qs){
  if (!qs.length) return [];
  var res = UrlFetchApp.fetchAll(qs.map(function(q){ return { url:shipGvizUrl_(q.id, q.tq, q.sheet, q.gid), muteHttpExceptions:true }; }));
  return res.map(function(x, i){ try { return shipGvizParse_(x.getContentText()); } catch (e) { Logger.log('[shipFor gviz ' + (qs[i].k || i) + '] ' + e); return null; } });
}
/* หัวคอลัมน์หลายแหล่งพร้อมกัน · คืน { k: {h,t,L,inq} | null } · mustHave ไม่เจอ = null (แท็บผิด) */
function shipHeadsC_(srcs){
  var c = CacheService.getScriptCache(), out = {}, miss = [];
  srcs.forEach(function(s){
    var v = null; try { v = JSON.parse(c.get('shipH_' + s.k) || 'null'); } catch (e) {}
    if (v && v.h && v.h.indexOf(s.must) >= 0) out[s.k] = v; else miss.push(s);
  });
  shipGvizAll_(miss.map(function(s){ return { id:s.id, tq:'limit 0', sheet:s.sheet, gid:s.gid, k:s.k }; })).forEach(function(g, i){
    var s = miss[i];
    if (!g || g.h.indexOf(s.must) < 0){ Logger.log('[shipFor head] แท็บผิด/อ่านไม่ได้ ' + s.k); out[s.k] = null; return; }
    out[s.k] = { h:g.h, t:g.t }; try { c.put('shipH_' + s.k, JSON.stringify(out[s.k]), 600); } catch (e) {}
  });
  Object.keys(out).forEach(function(k){
    var v = out[k]; if (!v) return;
    v.L = function(n){ return shipColL_(v.h, n); };
    /* (คอลัมน์ = 'a' or ...) · ตัวเลขไม่ใส่ quote (gviz เทียบคอลัมน์ตัวเลขกับ string = 0 แถวเงียบ ๆ) */
    v.inq = function(n, vals){
      var col = shipColL_(v.h, n), num = v.t[v.h.indexOf(n)] === 'number';
      return '(' + vals.map(function(x){ return col + ' = ' + (num ? (Number(x) || 0) : "'" + String(x).replace(/'/g, '') + "'"); }).join(' or ') + ')';
    };
  });
  return out;
}
function shipChunk_(a, n){ var o = []; for (var i = 0; i < a.length; i += n) o.push(a.slice(i, i + n)); return o; }

function shipFor_(codesIn){
  if (!SHIP_ON) return null;
  var codes = String(codesIn || '').split(/[,|\s]+/).map(function(x){ return x.replace(/\.0$/, '').trim(); })
    .filter(function(x, i, a){ return /^[0-9A-Za-z_-]{3,20}$/.test(x) && a.indexOf(x) === i; }).slice(0, 10).sort();
  if (!codes.length) return [];
  var cc = CacheService.getScriptCache(), ck = 'shipF_' + codes.join(',');
  var hit = cc.get(ck); if (hit) { try { return JSON.parse(hit); } catch (e) {} }

  var tz = 'Asia/Bangkok', now = new Date();
  var today = Utilities.formatDate(now, tz, 'yyyy/MM/dd');
  var since = Utilities.formatDate(new Date(now.getTime() - SHIP_DAYS * 864e5), tz, 'yyyy/MM/dd');
  var sinceD = since.replace(/\//g, '-');
  var yest = Utilities.formatDate(new Date(now.getTime() - 864e5), tz, 'yyyy/MM/dd');

  /* รอบ 1: หัวคอลัมน์ (ส่วนใหญ่มาจากแคช) */
  var srcs = [
    { k:'docW1', id:SHIP_DOC.W1, sheet:'D', must:'TRD_REFER_REF' },
    { k:'docW4', id:SHIP_DOC.W4, sheet:'D', must:'TRD_REFER_REF' },
    { k:'cv',    id:SHIP_DMAN, gid:SHIP_DMAN_CV_GID, must:'Trans_Code' },
    { k:'log',   id:SHIP_DMAN, gid:SHIP_DMAN_LOG_GID, must:'Doc_No' },
    { k:'trip',  id:SHIP_DMAN, sheet:SHIP_DMAN_TRIP, must:'วันเวลาที่รับงาน' }
  ];
  SHIP_PLAN_TABS.forEach(function(t, i){ srcs.push({ k:'plan' + i, id:SHIP_PLAN, sheet:t, must:'เลขบิล' }); });
  var H = shipHeadsC_(srcs);
  if (!H.docW1 && !H.docW4) throw new Error('อ่าน Doc ไม่ได้');
  if (!H.cv || !H.log) throw new Error('อ่าน D-Man ไม่ได้');

  /* รอบ 2: บิล ROO ของร้านนี้ (Doc W1/W4 แท็บ D) */
  var bills = {}, cols = ['DATE','DI_REF','AR_CODE','AR_NAME','SLMN_CODE','SKU_NAME','TRD_UTQNAME','TRD_QTY','TRD_Q_FREE','TRD_G_AMT','DI_REMARK','TRD_REFER_REF'];
  var q2 = [];
  ['W1','W4'].forEach(function(wh){
    var h = H['doc' + wh]; if (!h) return;
    q2.push({ k:'doc' + wh, id:SHIP_DOC[wh], sheet:'D', tq:'select ' + cols.map(h.L).join(',') + ' where ' + h.L('DATE') + " >= '" + since + "' and "
            + h.L('SLMN_CODE') + " starts with 'RO' and " + h.inq('AR_CODE', codes) });
  });
  var docOk = 0;
  shipGvizAll_(q2).forEach(function(g){ if (g){ docOk++; shipDocRows_(bills, g.r); } });
  if (!docOk) throw new Error('อ่านบิล Doc ไม่ได้');
  var nos = Object.keys(bills);
  if (!nos.length){ try { cc.put(ck, '[]', 90); } catch (e) {} return []; }

  /* รอบ 3: แผนจัดรถ (เลขใบจอง) · ใบคุม (เลขบิล) · บันทึกส่ง (เลขบิล) */
  var refs = {}; nos.forEach(function(no){ Object.keys(bills[no].ref).forEach(function(r){ refs[r] = 1; }); });
  refs = Object.keys(refs);
  var q3 = [];
  SHIP_PLAN_TABS.forEach(function(t, i){
    var h = H['plan' + i]; if (!h || !refs.length) return;
    shipChunk_(refs, 12).forEach(function(part){
      q3.push({ k:'plan', id:SHIP_PLAN, sheet:t, tq:'select ' + ['เลขบิล','วันที่ส่ง','สถานะ'].map(h.L).join(',') + ' where ' + h.inq('เลขบิล', part) });
    });
  });
  var Lg = ['เลขใบคุม','Doc_No','ไม่ได้ส่ง','สาเหตุไม่ส่ง','วัน+เวลา ที่ส่งสินค้า'];
  shipChunk_(nos, 12).forEach(function(part){
    q3.push({ k:'cv', id:SHIP_DMAN, gid:SHIP_DMAN_CV_GID, tq:'select ' + H.cv.L('Doc_No') + ',' + H.cv.L('Trans_Code') + ' where ' + H.cv.inq('Doc_No', part) });
    q3.push({ k:'log', id:SHIP_DMAN, gid:SHIP_DMAN_LOG_GID, tq:'select ' + Lg.map(H.log.L).join(',') + ' where ' + H.log.inq('Doc_No', part) });
  });
  var plan = {}, cv = {}, dl = {}, started = {};
  shipGvizAll_(q3).forEach(function(g, i){
    if (!g) { if (q3[i].k !== 'plan') throw new Error('อ่าน D-Man ไม่ครบ'); return; }   /* D-Man ขาด = สถานะผิด → ไม่โชว์ดีกว่า */
    var k = q3[i].k;
    if (k === 'plan') g.r.forEach(function(x){ if (x[0] && String(x[2] || '') !== 'เอาออก' && String(x[1] || '').indexOf('Date(') === 0) plan[String(x[0]).trim()] = shipD_(x[1]); });
    else if (k === 'cv') g.r.forEach(function(x){ if (x[0] && x[1]) cv[x[0]] = String(x[1]).trim(); });
    else g.r.forEach(function(x){ shipDlRow_(dl, started, x); });
  });

  /* รอบ 4: ใบคุมพวกนี้ คนขับรับงาน/เริ่มส่งแล้วหรือยัง (มีร้านไหนในใบคุมลงบันทึก = ออกรถแล้ว) */
  var tcs = {}; nos.forEach(function(no){ var tc = cv[no] || (dl[no] && dl[no].tc); if (tc && !started[tc]) tcs[tc] = 1; });
  tcs = Object.keys(tcs);
  if (tcs.length){
    var q4 = [];
    shipChunk_(tcs, 12).forEach(function(part){
      q4.push({ k:'log', id:SHIP_DMAN, gid:SHIP_DMAN_LOG_GID, tq:'select ' + H.log.L('เลขใบคุม') + ', count(' + H.log.L('Doc_No') + ') where ' + H.log.inq('เลขใบคุม', part) + ' group by ' + H.log.L('เลขใบคุม') });
      if (H.trip) q4.push({ k:'trip', id:SHIP_DMAN, sheet:SHIP_DMAN_TRIP, tq:'select ' + H.trip.L('รหัสใบคุม') + ' where ' + H.trip.inq('รหัสใบคุม', part) + ' and ' + H.trip.L('วันเวลาที่รับงาน') + ' is not null' });
    });
    shipGvizAll_(q4).forEach(function(g){ if (g) g.r.forEach(function(x){ if (x[0]) started[String(x[0]).trim()] = 1; }); });
  }

  var live = shipLive_(bills, plan, cv, dl, started, today, yest);
  try { shipGiftParent_(live); } catch (e) { Logger.log('[shipFor gift] ' + e); }
  live.forEach(function(b){ delete b.c; });
  try { cc.put(ck, JSON.stringify(live), 90); } catch (e) {}
  return live;
}
