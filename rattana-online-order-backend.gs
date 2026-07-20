/****************************************************************
 * Rattana Online Order — Apps Script Backend  v1.16
 * --------------------------------------------------------------
 * รับข้อมูลจากแอป rattana-online-order.html แล้วบันทึกลง Google Sheet
 *   action: "register"  -> เขียนแถวลงชีทลงทะเบียน (gid 1357794184)
 *   action: "order"     -> เขียนรายการลงชีท "Orders" (สร้างให้อัตโนมัติถ้ายังไม่มี)
 *   LINE webhook        -> follow/unfollow เก็บ User ID ผู้ติดตามลงแท็บ "ผู้ติดตาม"
 *
 * วิธี deploy:
 *   1. เปิด https://script.google.com -> New project
 *   2. วางโค้ดนี้ทั้งหมด
 *   3. Deploy -> New deployment -> type: Web app
 *        Execute as: Me
 *        Who has access: Anyone
 *   4. คัดลอก Web app URL ไปวางใน CFG.GAS_URL ในไฟล์ HTML
 ****************************************************************/

// ───── ชีทปลายทาง ─────
var REG_SPREADSHEET_ID = '18RSfuDdCadccWS_3v_Ggi70_X8FGEIVGrGUedkQLYUw';
var REG_SHEET_GID      = 1357794184;   // แท็บหน้าลงทะเบียน
var ORDER_SHEET_NAME   = 'order';      // แท็บเก็บออเดอร์ (ชื่อแท็บจริง)
var ORDER_SHEET_GID    = 1594322176;   // สำรอง: เผื่อเปลี่ยนชื่อแท็บ
var SPECIAL_ORDER_SHEET_NAME = 'Order ร้านส่ง';   // แท็บออเดอร์ร้านพิเศษ (หัวคอลัมน์เหมือน order ทุกอย่าง)
var CUSTOMER_SHEET_GID = 1169768881;   // ชีท Customer (รหัส บีพลัส, เซลล์ผู้ดูแล, WH)
var USERS_SHEET_ID     = '1M6HdISsLN684qRWyQ73CA4AmUzmYtZaOlffDJXZZIXQ';   // ชีท Users (ชื่อ-สกุล → รหัสเซลล์ HSW/PMW)
var SPECIAL_SHEET_GID  = 1471115272;   // ชีท "ร้านทำราคาพิเศษ" (เบอร์, รหัสร้าน, ชื่อร้าน, User ID, ใบกำกับ, Step, ... , Direct)
var DATA_CENTER_GID    = 467187215;    // ชีท Data Center (map ชื่อเซลล์ → SLMN_CODE/SLMN_NAME ; รหัส ROO ขึ้นต้น "R")

// ───── LINE Messaging API (ส่งสรุปออเดอร์เข้าไลน์ลูกค้า) ─────
// เอา Channel access token (long-lived) จาก LINE Developers > channel Messaging API ของ OA Rattana_Official
var LINE_TOKEN = 'PASTE_LINE_MESSAGING_API_CHANNEL_ACCESS_TOKEN';

// ───── Discord (แจ้งเตือนเข้าห้อง Discord) ─────
// วิธีเอา URL: ใน Discord → คลิกขวาห้องที่จะให้เด้ง → แก้ไขช่อง → Integrations → Webhooks → New Webhook → Copy Webhook URL
// webhook ผูกกับ "ห้อง" เดียว → คนละห้องต้องคนละ webhook
var DISCORD_WEBHOOK       = 'PASTE_DISCORD_WEBHOOK_URL';        // ห้องแจ้งเตือน "เปิดร้านค้าใหม่" (เช่น new-user-roo)
var DISCORD_WEBHOOK_ORDER = 'PASTE_DISCORD_WEBHOOK_ORDER_URL';  // ห้องแจ้งเตือน "ออเดอร์เข้า ORDER ROO" (เช่น order-roo-w1)

// ───── Supabase (เก็บออเดอร์ลงฐานข้อมูลด้วย — dual-write) ─────
// SUPABASE_URL = Project URL (เช่น https://abcd.supabase.co)
// SUPABASE_KEY = service_role key (Settings > API) — เก็บใน .gs เท่านั้น ห้ามใส่ในฝั่งเว็บ
var SUPABASE_URL = 'https://ncmgqigufxmlgiqfisdf.supabase.co';
var SUPABASE_KEY = 'PASTE_SERVICE_ROLE_KEY';
// ⏸️ สวิตช์ Supabase แบบใหม่ — เปิดเมื่อพร้อม (ต้องสร้างตาราง roo_special_sales + RLS ก่อน):
//   true  = roo_sales เก็บทุกสถานะ (รวม "ไม่อนุมัติ"/ลูกค้าลบ) + ร้านส่ง→ตาราง roo_special_sales
//   false = พฤติกรรมเดิม (roo_sales เฉพาะ "อนุมัติ" · ร้านส่งไม่เข้า Supabase)
var SUPA_ALL = false;
/* ── ทดสอบ: เลือกฟังก์ชันนี้ใน Apps Script แล้วกด Run → ดู Execution log ว่าได้ HTTP อะไร ── */
function testSupabaseInsert(){
  var resp = UrlFetchApp.fetch(SUPABASE_URL + '/rest/v1/roo_sales', {
    method:'post', contentType:'application/json',
    headers:{ apikey:SUPABASE_KEY, Authorization:'Bearer '+SUPABASE_KEY, Prefer:'return=representation' },
    payload: JSON.stringify([{ date:'2026-06-23', time:'TEST', orderid:'TEST-'+new Date().getTime(), product_name:'ทดสอบ Supabase', qty:1, total:0 }]),
    muteHttpExceptions:true
  });
  Logger.log('URL = ' + SUPABASE_URL);
  Logger.log('KEY set? = ' + (SUPABASE_KEY && SUPABASE_KEY.indexOf('PASTE')<0));
  Logger.log('HTTP ' + resp.getResponseCode());
  Logger.log('BODY ' + resp.getContentText());
}
function pushOrderToSupabase(d, table){
  table = table || 'roo_sales';   // ROO ปกติ = roo_sales / ร้านส่ง = roo_special_sales
  if(!SUPABASE_URL || SUPABASE_URL.indexOf('PASTE')>=0 || !SUPABASE_KEY || SUPABASE_KEY.indexOf('PASTE')>=0) return; // ยังไม่ตั้งค่า
  var now = new Date();
  var dateISO = Utilities.formatDate(now,'Asia/Bangkok','yyyy-MM-dd');
  var timeStr = Utilities.formatDate(now,'Asia/Bangkok','HH.mm');
  var rows = (d.items||[]).filter(function(it){ var st=String(it.status||d.status||''); return SUPA_ALL ? st!=='รออนุมัติ' : st==='อนุมัติ'; }).map(function(it){   // SUPA_ALL=true: เข้าหมดยกเว้นรออนุมัติ / false: เฉพาะอนุมัติ (เดิม)
    return {
      'วัน': dateISO, 'เวลา': timeStr, 'email': d.uid||'',
      'ชื่อ-สกุล': d.salemanName||'', 'รหัสเซลล์': d.salemanCode||'',
      'คลัง': d.warehouse||'', 'ชื่อร้าน': d.customerName||'', 'รหัสร้าน': d.shopCode||'',
      'รูปแบบ': it.type||'', 'Barcode': String(it.barcode||''), 'ชื่อสินค้า': it.name||'',
      'ยกเลิก': '',                                      // ว่าง = ไม่ยกเลิก
      'จำนวน': Number(it.qty)||0, 'หน่วย': it.unit||'',
      'ราคา': Number(it.price)||0, 'ยอดเงินรวม': Number(it.total)||0,
      'orderId': d.orderId||'', 'หมายเหตุ': d.note||'',
      'คลังส่ง': d.warehouse||'', 'สถานะอนุมัติ': it.status||d.status||'',
      'โปรที่ใช้': it.promo||'', 'lineId': d.uid||'', 'billId': d.orderId||'',
      'รูปแบบการจัดส่ง': d.deliver||''
    };
  });
  if(!rows.length) return;
  var base = SUPABASE_URL + '/rest/v1/' + table;
  // ── กันออเดอร์ซ้ำ: ลบแถวเดิมของ orderId นี้ก่อน แล้วค่อยเขียนชุดใหม่ → เหลือชุดเดียวเสมอ ──
  var oid = d.orderId || '';
  if(oid){
    UrlFetchApp.fetch(base + '?orderId=eq.' + encodeURIComponent(oid), {
      method:'delete',
      headers:{ apikey:SUPABASE_KEY, Authorization:'Bearer '+SUPABASE_KEY, Prefer:'return=minimal' },
      muteHttpExceptions:true
    });
  }
  UrlFetchApp.fetch(base, {
    method:'post', contentType:'application/json',
    headers:{ apikey:SUPABASE_KEY, Authorization:'Bearer '+SUPABASE_KEY, Prefer:'return=minimal' },
    payload: JSON.stringify(rows), muteHttpExceptions:true
  });
}

function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    if (Array.isArray(data.events)) return handleLineWebhook(data);   // LINE webhook (follow/unfollow) — เก็บ User ID
    if (data.action === 'register') return json(handleRegister(data));
    if (data.action === 'order')    return json(handleOrder(data));
    if (data.action === 'syncOrder') return json(handleSyncOrder(data));
    if (data.action === 'linkUid')  return json(handleLinkUid(data));
    if (data.action === 'specialUid') return json(handleSpecialUid(data));   // ร้านส่งเข้าผ่าน LINE → เก็บ User ID
    if (data.action === 'saveCart') return json(handleSaveCart(data));
    return json({ ok:false, error:'unknown action' });
  } catch (err) {
    return json({ ok:false, error:String(err) });
  }
}

function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.action === 'getCart') {
    var r = getCartFor(p.phone);
    return p.callback ? jsonp(p.callback, r) : json(r);   // JSONP = อ่านข้าม origin จากเบราว์เซอร์ได้
  }
  if (p.action === 'getOrders') {
    var ro = getOrdersFor(p.shop);
    return p.callback ? jsonp(p.callback, ro) : json(ro);
  }
  if (p.action === 'getPending') {                       // ตะกร้าร่วม = รายการ "รออนุมัติ" ของร้าน (ซิงค์ทุกเครื่องผ่านสถานะ)
    var rp = getPendingFor(p.shop, p.special);           // special=1 → อ่านจากชีท Order ร้านส่ง
    return p.callback ? jsonp(p.callback, rp) : json(rp);
  }
  if (p.action === 'getOrderStatus') {                   // เช็คว่า orderId นี้ถูกเขียน "อนุมัติ" ลงหลังบ้านแล้วยัง (ใช้ยืนยันการส่งออเดอร์)
    var os = getOrderStatus(p.orderId);
    return p.callback ? jsonp(p.callback, os) : json(os);
  }
  if (p.action === 'getHistory') {                       // ยอดซื้อย้อนหลังจริงจาก BigQuery (จับด้วยรหัสร้าน = Customer_Code)
    var gh = getHistoryFor(p.code);
    return p.callback ? jsonp(p.callback, gh) : json(gh);
  }
  return json({ ok:true, service:'Rattana Online Order', time:new Date() });
}
function jsonp(cb, obj){ return ContentService.createTextOutput(cb + '(' + JSON.stringify(obj) + ')').setMimeType(ContentService.MimeType.JAVASCRIPT); }

/* ───────── ประวัติซื้อย้อนหลัง — ดึงตรงจาก BigQuery แต่ "งวดละครั้ง" (เปลี่ยนงวดทุกวันที่ 5) ─────────
   • ไม่เก็บลงชีท (หนัก) — cache ผลต่อร้านใน ScriptProperties (persistent)
   • query BQ เฉพาะเมื่อร้านนั้น "ขึ้นงวดใหม่" → 1 ร้านยิง BQ ไม่เกินเดือนละครั้ง (ครั้งแรกที่เปิดหลังวันที่ 5)
   • ทุกร้าน (มีรหัสร้าน) ดูได้ — top 60 สินค้า เรียงยอดขายมาก→น้อย
   ⚠️ SETUP ครั้งเดียว: เอดิเตอร์ → บริการ (Services) → + → "BigQuery API" → เพิ่ม → แล้ว redeploy (ไม่ต้องตั้ง trigger) */
var BQ_PROJECT = 'project-test-471907';
var BQ_HISTORY_TABLE = '`project-test-471907.Testimport.BQ_2024_2025`';

/* งวดข้อมูล = ปี-เดือน โดยงวดเปลี่ยนทุกวันที่ 5 (ก่อนวันที่ 5 ยังนับเป็นงวดเดือนก่อน) */
function historyPeriod_() {
  var tz='Asia/Bangkok', now=new Date();
  var y=Number(Utilities.formatDate(now,tz,'yyyy')), m=Number(Utilities.formatDate(now,tz,'MM')), d=Number(Utilities.formatDate(now,tz,'dd'));
  if (d < 5) { m--; if (m < 1) { m=12; y--; } }
  return y + '-' + ('0'+m).slice(-2);   // เช่น '2026-07'
}

/* อ่านประวัติร้านจาก BQ — คืน cache ถ้ายังงวดเดิม, query BQ ใหม่เมื่อขึ้นงวดใหม่ (ให้แอปเรียกผ่าน doGet action=getHistory) */
function getHistoryFor(code) {
  code = String(code || '').trim();
  if (!code) return { ok:false, error:'no code' };
  var period = historyPeriod_();
  var props = PropertiesService.getScriptProperties(), pk = 'hist_' + code;
  try { var s = props.getProperty(pk); if (s) { var o = JSON.parse(s); if (o && o.p === period) return { ok:true, code:code, items:o.i||[], cached:true }; } } catch (e) {}
  try {
    var sql = "SELECT REGEXP_REPLACE(Product_Code, r'^BC\\s*-\\s*','') AS barcode, ANY_VALUE(Product_Name) AS name, " +
              "ANY_VALUE(Rattana_Unit) AS unit, ROUND(SUM(Exvat),0) AS baht, MAX(Month_Year) AS last " +
              "FROM " + BQ_HISTORY_TABLE + " WHERE Customer_Code = @code GROUP BY barcode ORDER BY baht DESC LIMIT 60";
    var res = BigQuery.Jobs.query({
      query: sql, useLegacySql: false, parameterMode: 'NAMED',
      queryParameters: [{ name:'code', parameterType:{ type:'STRING' }, parameterValue:{ value: code } }]
    }, BQ_PROJECT);
    var items = (res.rows || []).map(function(r){ var f=r.f;
      return { barcode:String(f[0].v||''), name:String(f[1].v||''), unit:String(f[2].v||''), baht:Number(f[3].v)||0, last:String(f[4].v||'') };
    });
    try { props.setProperty(pk, JSON.stringify({ p:period, i:items })); } catch (e) {}   // เก็บงวดนี้ → ไม่ยิง BQ ซ้ำจนขึ้นงวดใหม่
    return { ok:true, code:code, items:items, cached:false };
  } catch (err) {
    // BQ พัง/ยังไม่เปิด API → ถ้ามี cache งวดก่อนอยู่ คืนไปก่อน (ดีกว่าไม่มีอะไร)
    try { var s2 = props.getProperty(pk); if (s2) { var o2=JSON.parse(s2); return { ok:true, code:code, items:o2.i||[], stale:true }; } } catch (e) {}
    return { ok:false, error: String(err && err.message || err) };
  }
}

/* ───────── ตะกร้าร่วม (ซิงค์ข้ามเครื่องของร้านเดียวกัน ผูกด้วยเบอร์) ───────── */
function getCartSheet(){
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var sh = ss.getSheetByName('ตะกร้า');
  if(!sh){ sh = ss.insertSheet('ตะกร้า'); sh.appendRow(['เบอร์','ชื่อร้าน','User ID','อัปเดตเมื่อ','จำนวนรายการ','ยอดรวม','รายการ(JSON)','ts','orderId']); }
  return sh;
}
// เลิกใช้แท็บ "ตะกร้า" แล้ว — ตะกร้าร่วมซิงค์ผ่านสถานะ "รออนุมัติ" ในชีท order (getPendingFor) แทน
function handleSaveCart(d){ return { ok:true, disabled:true }; }
function getCartFor(phone){
  var target=String(phone||'').replace(/\D/g,''); if(!target) return { ok:true, cart:[], ts:0, orderId:'' };
  var sh=getCartSheet(); var last=sh.getLastRow(); if(last<2) return { ok:true, cart:[], ts:0, orderId:'' };
  var w=Math.max(9, sh.getLastColumn());
  var vals=sh.getRange(2,1,last-1,w).getValues();
  for(var i=0;i<vals.length;i++){
    if(String(vals[i][0]).replace(/\D/g,'')===target){
      var cart=[]; try{ cart=JSON.parse(String(vals[i][6]||'[]')); }catch(e){}
      return { ok:true, cart:cart, ts:Number(vals[i][7])||0, name:vals[i][1]||'', orderId:String(vals[i][8]||'') };
    }
  }
  return { ok:true, cart:[], ts:0, orderId:'' };
}
// เคลียร์ตะกร้าร่วม (หลังยืนยันออเดอร์) — ไม่ลบแถว แต่ตั้งว่าง + ts ใหม่ → เครื่องอื่นพอ pull เจอ ts ใหม่ จะเคลียร์ตะกร้าตาม
function clearCartFor(phone){
  var target=String(phone||'').replace(/\D/g,''); if(!target) return;
  var sh=getCartSheet(); var last=sh.getLastRow(); if(last<2) return;
  var col=sh.getRange(2,1,last-1,1).getValues();
  var now=Utilities.formatDate(new Date(),'Asia/Bangkok','dd/MM/yyyy HH:mm');
  for(var i=0;i<col.length;i++){ if(String(col[i][0]).replace(/\D/g,'')===target){
    sh.getRange(i+2,1,1,9).setValues([[ "'"+target, '', '', now, 0, 0, '[]', new Date().getTime(), '' ]]); return;
  } }
}

/* ───────── ดึงออเดอร์ "อนุมัติ" ทั้งหมดของร้าน (จับจากชื่อร้าน) — ใช้ในหน้า "สรุปออเดอร์" ───────── */
function getOrdersFor(shop){
  var out = { ok:true, orders:[] };
  shop = String(shop||'').trim(); if(!shop) return out;
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var sh = ss.getSheetByName(ORDER_SHEET_NAME) || getSheetByGid(ss, ORDER_SHEET_GID);
  if(!sh) return out;
  var headers = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0];
  function col(name){ for(var i=0;i<headers.length;i++){ if(normHead(headers[i])===normHead(name)) return i; } return -1; }
  var c = { date:col('วัน'), time:col('เวลา'), shop:col('ชื่อร้าน'), type:col('รูปแบบ'), bc:col('Barcode'),
            name:col('ชื่อสินค้า'), qty:col('จำนวน'), unit:col('หน่วย'), price:col('ราคา'),
            total:col('ยอดเงินรวม'), oid:col('orderId'), status:col('สถานะอนุมัติ'),
            pickStatus:col('สถานะจัด'), billId:col('billId'), pickDate:col('วันสั่งจัด'), shipDate:col('วันกำหนดส่ง') };
  if(c.shop<0 || c.status<0) return out;
  var last = sh.getLastRow(); if(last<2) return out;
  var data = sh.getRange(2,1,last-1,headers.length).getValues();
  function gv(r, idx){ return idx>=0 ? String(r[idx]||'') : ''; }
  function fdate(v){ return (v instanceof Date) ? Utilities.formatDate(v,'Asia/Bangkok','dd/MM/yyyy') : String(v||''); }
  function ftime(v){ return (v instanceof Date) ? Utilities.formatDate(v,'Asia/Bangkok','HH.mm') : String(v||''); }
  data.forEach(function(r){
    if(String(r[c.shop]).trim() !== shop) return;
    if(String(r[c.status]||'').trim() !== 'อนุมัติ') return;
    out.orders.push({
      date:fdate(r[c.date]), time:ftime(r[c.time]),
      type:String(r[c.type]||''), barcode:String(r[c.bc]||''), name:String(r[c.name]||''),
      qty:Number(r[c.qty])||0, unit:String(r[c.unit]||''), price:Number(r[c.price])||0,
      total:Number(r[c.total])||0, orderId:String(r[c.oid]||''),
      pickStatus:gv(r,c.pickStatus), billId:gv(r,c.billId), pickDate:gv(r,c.pickDate), shipDate:gv(r,c.shipDate)
    });
  });
  return out;
}

/* ───────── ตะกร้าร่วม (ซิงค์ผ่านสถานะ): รายการ "รออนุมัติ" ของร้าน — ทุกเครื่องเห็นเหมือนกัน, พออนุมัติแล้วหาย ─────────
   เลือก orderId ของออเดอร์รออนุมัติ "ใหม่สุด" ของร้าน (รวมเป็นออเดอร์เดียว) แล้วคืนรายการขายในนั้น */
function getPendingFor(shop, special){
  var out = { ok:true, items:[], orderId:'' };
  shop = String(shop||'').trim(); if(!shop) return out;
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var sh = special ? ss.getSheetByName(SPECIAL_ORDER_SHEET_NAME)     // ร้านส่ง → ชีท Order ร้านส่ง
                   : (ss.getSheetByName(ORDER_SHEET_NAME) || getSheetByGid(ss, ORDER_SHEET_GID));
  if(!sh) return out;
  var headers = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0];
  function col(n){ for(var i=0;i<headers.length;i++){ if(normHead(headers[i])===normHead(n)) return i; } return -1; }
  var c = { shop:col('ชื่อร้าน'), type:col('รูปแบบ'), bc:col('Barcode'), name:col('ชื่อสินค้า'),
            qty:col('จำนวน'), unit:col('หน่วย'), price:col('ราคา'), oid:col('orderId'),
            status:col('สถานะอนุมัติ'), promo:col('โปรที่ใช้') };
  if(c.shop<0 || c.status<0 || c.oid<0) return out;
  var last = sh.getLastRow(); if(last<2) return out;
  var data = sh.getRange(2,1,last-1,headers.length).getValues();
  function isPending(r){ return String(data[r][c.shop]).trim()===shop && String(data[r][c.status]||'').trim()==='รออนุมัติ'; }
  // ใหม่สุด = orderId มากสุด (ORD+เวลา ความยาวเท่ากัน เทียบสตริงได้)
  var bestOid='';
  for(var r=0;r<data.length;r++){ if(isPending(r)){ var oid=String(data[r][c.oid]||'').trim(); if(oid>bestOid) bestOid=oid; } }
  if(!bestOid) return out;
  out.orderId = bestOid;
  for(var r=0;r<data.length;r++){
    if(!isPending(r)) continue;
    if(String(data[r][c.oid]||'').trim()!==bestOid) continue;
    if(c.type>=0 && String(data[r][c.type]).trim()==='แถม') continue;   // ของแถมคำนวณเองในแอป
    out.items.push({ name:String(data[r][c.name]||''), barcode:String(data[r][c.bc]||''),
      qty:Number(data[r][c.qty])||0, unit:String(data[r][c.unit]||''), price:Number(data[r][c.price])||0,
      promo: c.promo>=0 ? String(data[r][c.promo]||'') : '' });
  }
  return out;
}

/* ───────── เช็คสถานะออเดอร์ (ใช้ยืนยันว่าส่งถึงหลังบ้านจริง กันออเดอร์หาย/ส่งซ้ำ) ───────── */
function getOrderStatus(orderId){
  var out = { ok:true, orderId:String(orderId||''), approved:false, pending:false };
  orderId = String(orderId||'').trim(); if(!orderId) return out;
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var sh = ss.getSheetByName(ORDER_SHEET_NAME) || getSheetByGid(ss, ORDER_SHEET_GID);
  if(!sh) return out;
  var headers = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0];
  function col(n){ for(var i=0;i<headers.length;i++){ if(normHead(headers[i])===normHead(n)) return i; } return -1; }
  var oidC=col('orderId'), stC=col('สถานะอนุมัติ');
  if(oidC<0) return out;
  var last=sh.getLastRow(); if(last<2) return out;
  var data=sh.getRange(2,1,last-1,headers.length).getValues();
  for(var r=0;r<data.length;r++){
    if(String(data[r][oidC]).trim()!==orderId) continue;
    var st = stC>=0 ? String(data[r][stC]||'').trim() : '';
    if(st==='อนุมัติ') out.approved=true;
    else if(st==='รออนุมัติ') out.pending=true;
  }
  return out;
}

/* ───────── ลงทะเบียนลูกค้า ───────── */
function handleRegister(d) {
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var sh = getSheetByGid(ss, REG_SHEET_GID);
  if (!sh) return { ok:false, error:'reg sheet not found' };

  var headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function(h){ return String(h).trim(); });
  var now = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'dd/MM/yyyy HH:mm');

  // map ค่าตามชื่อหัวคอลัมน์ของชีท
  var values = {
    'วันที่ลงทะเบียน': now,
    'ชื่อ / ร้านค้า':  d['ชื่อ / ร้านค้า'] || '',
    'เบอร์โทรศัพท์':   "'" + (d['เบอร์โทรศัพท์'] || ''),  // กัน 0 หาย
    'บ้านเลขที่':      d['บ้านเลขที่'] || '',
    'หมู่':            d['หมู่'] || '',
    'ตำบล':            d['ตำบล'] || '',
    'อำเภอ':           d['อำเภอ'] || '',
    'จังหวัด':         d['จังหวัด'] || '',
    'รหัสไปรษณีย์':    d['รหัสไปรษณีย์'] || '',
    'ปีเกิด (พ.ศ.)':   d['ปีเกิด (พ.ศ.)'] || '',
    'เดือนเกิด':       d['เดือนเกิด'] || '',
    'วันเกิด':         d['วันเกิด'] || '',
    'หมายเหตุ':        d['หมายเหตุ'] || '',
    'Latitude':        d['Latitude'] || '',
    'Longitude':       d['Longitude'] || '',
    'Google Maps Link': (d['Latitude'] && d['Longitude']) ? ('https://www.google.com/maps?q=' + d['Latitude'] + ',' + d['Longitude']) : '',
    'สถานะ':           d['สถานะ'] || 'รอยืนยัน',
    'User ID':         d['User ID'] || '',
    'เลขบัตร/ภพ.20':   d['เลขบัตร/ภพ.20'] || '',
    'Saleman Code':    '',
    'Saleman Name':    ''
  };

  var row = headers.map(function(h){ return values.hasOwnProperty(h) ? values[h] : ''; });
  sh.appendRow(row);
  try { pushDiscordNewShop(d); } catch (e) {}   // เด้งแจ้ง "เปิดร้านค้าใหม่" เข้า Discord
  try { syncFollowerShops(); } catch (e) {}     // จับคู่ชื่อร้านให้ผู้ติดตามที่ uid ตรงกับร้านนี้
  return { ok:true, message:'registered' };
}

/* ───────── แจ้งเตือน "เปิดร้านค้าใหม่" เข้า Discord (ตอนลงทะเบียน) ───────── */
function pushDiscordNewShop(d){
  if(!DISCORD_WEBHOOK || DISCORD_WEBHOOK.indexOf('PASTE')>=0) return;   // ยังไม่ตั้ง webhook
  var addr = [ d['บ้านเลขที่'], d['หมู่']?('หมู่ '+d['หมู่']):'', d['ตำบล'], d['อำเภอ'], d['จังหวัด'], d['รหัสไปรษณีย์'] ]
    .map(function(x){ return String(x||'').trim(); }).filter(String).join(' ');
  var hasGeo = d['Latitude'] && d['Longitude'];
  var mapLink = hasGeo ? ('https://www.google.com/maps?q=' + d['Latitude'] + ',' + d['Longitude']) : '';
  var lines = [
    '**ชื่อร้านค้า :** ' + (d['ชื่อ / ร้านค้า'] || '-'),
    '**ที่อยู่ :** ' + (addr || '-'),
    '**เบอร์โทร :** ' + (d['เบอร์โทรศัพท์'] || '-'),
    '**พิกัด :** ' + (hasGeo ? ('[เปิดแผนที่](' + mapLink + ')') : 'ไม่มี'),
    '**เลขภพ.20 :** ' + (d['เลขบัตร/ภพ.20'] || '-')
  ];
  if (d['หมายเหตุ']) lines.push('**หมายเหตุ :** ' + d['หมายเหตุ']);
  lines.push('**ที่มา :** ลงทะเบียนผ่านแอป Rattana Online Order');
  var payload = { embeds:[ {
    title: '🏠 เปิดร้านค้าใหม่',
    description: lines.join('\n'),
    color: 0x2b6fd0,
    footer: { text: 'Rattana Online Order • รอแอดมินยืนยัน' }
  } ] };
  UrlFetchApp.fetch(DISCORD_WEBHOOK, {
    method:'post', contentType:'application/json',
    payload: JSON.stringify(payload), muteHttpExceptions:true
  });
}

/* ───────── แจ้งเตือน "ออเดอร์เข้า" (ORDER ROO) เข้า Discord (ตอนลูกค้ายืนยันสั่งซื้อ) ───────── */
function pushDiscordOrder(d){
  if(!DISCORD_WEBHOOK_ORDER || DISCORD_WEBHOOK_ORDER.indexOf('PASTE')>=0) return;   // ยังไม่ตั้ง webhook ห้องออเดอร์
  var cnt = 0;
  if (Array.isArray(d.items)) d.items.forEach(function(it){ if (String(it.type||'ขาย')==='ขาย' && String(it.status||'')!=='ไม่อนุมัติ') cnt++; });   // นับเฉพาะรายการขายที่ยังอยู่ (ไม่รวมของแถม/รายการที่ถูกยกเลิก)
  var deliver = String(d.deliver||'').trim();
  var deliverTxt = deliver ? ((/รับ/.test(deliver)?'🏠 ':'🚚 ') + deliver) : '-';
  var shipDay = ''; try { shipDay = shipDayForShop_(d.customerName); } catch(e){}   // วันส่งจากชีทลงทะเบียน (จับด้วยชื่อร้าน)
  var lines = [
    '**เลขที่ออเดอร์ :** ' + (d.orderId||'-'),
    '**ชื่อลูกค้า :** ' + (d.customerName||'-') + (d.phone?(' ('+d.phone+')'):''),
    '**' + cnt + ' รายการ** • ' + numFmt(d.total||0) + ' บาท',
    '**เซลล์ :** (' + (d.warehouse||'-') + ') ' + (d.salemanName||'-')
  ];
  if (shipDay) lines.push('**วันส่ง :** ' + shipDay);
  if (d.note)  lines.push('**หมายเหตุ :** ' + d.note);
  lines.push('**การรับสินค้า :** ' + deliverTxt);
  var payload = { embeds:[ {
    title: '🛒 ORDER ROO🛒',
    description: lines.join('\n'),
    color: 0x0d1b3e
  } ] };
  UrlFetchApp.fetch(DISCORD_WEBHOOK_ORDER, {
    method:'post', contentType:'application/json',
    payload: JSON.stringify(payload), muteHttpExceptions:true
  });
}

// หา "วันส่ง" ของร้านจากชีทลงทะเบียน (จับด้วยชื่อร้าน = คอลัมน์ "ชื่อ / ร้านค้า")
function shipDayForShop_(shopName){
  shopName = String(shopName||'').trim();
  if(!shopName) return '';
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var reg = getSheetByGid(ss, REG_SHEET_GID); if(!reg) return '';
  var last = reg.getLastRow(); if(last<2) return '';
  var H = reg.getRange(1,1,1,reg.getLastColumn()).getValues()[0].map(function(h){ return String(h).trim(); });
  var nameC = H.indexOf('ชื่อ / ร้านค้า'), dayC = H.indexOf('วันส่ง');
  if(nameC<0 || dayC<0) return '';
  var rows = reg.getRange(2,1,last-1,reg.getLastColumn()).getValues();
  for(var i=0;i<rows.length;i++){
    if(String(rows[i][nameC]||'').trim() === shopName) return String(rows[i][dayC]||'').trim();
  }
  return '';
}

/* แปลงชื่อ/รหัสเซลล์สำหรับออเดอร์จาก Roo: ชื่อ + " (ROO)"; รหัส PMW102→ROW102 (PM→RO), HSW104→ROH104 (HSW→ROH) */
function applySalesmanFormat(d) {
  if (d.salemanName) { var n = String(d.salemanName).trim(); if (n && n.indexOf('(ROO)') < 0) d.salemanName = n + ' (ROO)'; }
  if (d.salemanCode) { d.salemanCode = String(d.salemanCode).replace(/^HSW/, 'ROH').replace(/^PM/, 'RO'); }
}

/* ร้านส่ง: หาเซลล์จริง — รหัสร้าน → Customer(เซลล์ผู้ดูแล+WH+ชื่อรูท+วันส่ง)
   → ช่องทางเปิดบิล: ว่าง = ROO (รหัส R จาก Data Center + ชื่อ "(ROO)") / มี "Direct" = ตาม Customer เดิม (ไม่แปลง) */
// ตัดคำนำหน้า (คุณ/นาย/นาง/นางสาว/น.ส.) + ช่องว่างออก เพื่อเทียบชื่อข้ามชีท (Customer มี "คุณ", Users ไม่มี)
function normName_(s){
  s = String(s||'').replace(/\s+/g,'');
  return s.replace(/^(คุณ|นางสาว|นาง|นาย|น\.ส\.|ดร\.)/,'');
}
function resolveSpecialSalesman_(d){
  d.salemanName = d.salemanName || ''; d.salemanCode = d.salemanCode || '';
  var code = String(d.shopCode||'').trim();
  // ── ข้อมูลร้านจากชีท Customer (เซลล์ผู้ดูแล + WH + ชื่อรูท + วันส่ง) — จับด้วยรหัสร้าน ──
  var info = custRouteShip_(code, d.customerName||'');
  d.route = info.route || ''; d.shipDay = info.shipDay || '';   // → คอลัมน์ AK/AL (ไม่เข้า Supabase)
  if(info.wh){ d.warehouse = d.warehouse || info.wh; }
  var name = info.sales || '';
  if(!name) return;                       // ไม่มีเซลล์ผู้ดูแล → หยุด (route/วันส่ง เติมให้แล้ว)
  d.salemanName = name;                   // ค่าตั้งต้น = ตาม Customer
  // ── ร้านนี้เปิดออเดอร์ในชื่อเซลล์แบบไหน — แฟล็ก "Direct" ในชีทร้านพิเศษ (มีค่า=ปกติตาม Customer / ว่าง=แปลงเป็น ROO) ──
  var direct = specialDirectFlag_(code, d.phone);
  var e = dcSalesmanFor_(name);           // {rCode,rName,nCode,nName} จาก Data Center
  if(!direct && e && e.rCode){            // ว่าง → ช่องทาง ROO : รหัส R (ROW/ROH) + ชื่อ "(ROO)"
    d.salemanName = e.rName || (name + ' (ROO)');
    d.salemanCode = e.rCode;
  } else {                                // มี "Direct" → เปิดตาม Customer เดิม (ไม่แปลง) : รหัสปกติ (PMW/HSW)
    d.salemanName = name;
    d.salemanCode = (e && e.nCode) ? e.nCode : usersSalesCode_(name);
  }
}

/* หา ชื่อรูท + วันส่ง (+ เซลล์ผู้ดูแล + WH) ของร้านจากชีท Customer — จับรหัสบีพลัสก่อน ไม่เจอค่อยจับชื่อร้าน
   *cache ต่อร้าน 10 นาที* — กันสแกน Customer (~4,000 แถว) ซ้ำทุกครั้งที่ sync ตะกร้า (ตอนออเดอร์เยอะ) */
function custRouteShip_(code, name){
  var out = { route:'', shipDay:'', sales:'', wh:'' };
  code = String(code||'').trim(); name = String(name||'').trim();
  if(!code && !name) return out;
  var cache=null, ckey = 'rs_' + (code ? ('c'+code) : ('n'+name));
  try{ cache = CacheService.getScriptCache(); var hit = cache.get(ckey);
    if(hit){ var p = JSON.parse(hit); return { route:p[0]||'', shipDay:p[1]||'', sales:p[2]||'', wh:p[3]||'' }; }
  }catch(_){}
  try{
    var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
    var cust = getSheetByGid(ss, CUSTOMER_SHEET_GID); if(!cust) return out;
    var last = cust.getLastRow(); if(last<2) return out;
    var H = cust.getRange(1,1,1,cust.getLastColumn()).getValues()[0].map(function(h){return String(h).trim();});
    var codeC=H.indexOf('รหัส บีพลัส'), nameC=H.indexOf('ชื่อร้านค้า'),
        salC=H.indexOf('เซลล์ผู้ดูแล'), whC=H.indexOf('WH'),
        routeC=H.indexOf('ชื่อรูท'), shipC=H.indexOf('วันส่ง');   // "ชื่อรูท" ตรงตัว (ไม่ใช่ "ชื่อรูท-ตำบล")
    var rows = cust.getRange(2,1,last-1,cust.getLastColumn()).getValues();
    var row = null, i;
    if(code && codeC>=0){ for(i=0;i<rows.length;i++){ if(String(rows[i][codeC]||'').trim()===code){ row=rows[i]; break; } } }
    if(!row && name && nameC>=0){ for(i=0;i<rows.length;i++){ if(String(rows[i][nameC]||'').trim()===name){ row=rows[i]; break; } } }
    if(row){
      out.route   = routeC>=0 ? String(row[routeC]||'').trim() : '';
      out.shipDay = shipC>=0  ? String(row[shipC]||'').trim()  : '';
      out.sales   = salC>=0   ? String(row[salC]||'').trim()   : '';
      out.wh      = whC>=0    ? String(row[whC]||'').trim()    : '';
    }
  }catch(e){}
  try{ if(cache) cache.put(ckey, JSON.stringify([out.route,out.shipDay,out.sales,out.wh]), 600); }catch(_){}  // 10 นาที
  return out;
}

/* Data Center (map ชื่อเซลล์) : คืน {rCode,rName,nCode,nName} ของเซลล์ชื่อนี้ — rCode = รหัส ROO (ขึ้นต้น "R") */
function dcSalesmanFor_(name){
  var norm = normName_(name); if(!norm) return null;
  var out = null;
  try{
    var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
    var dc = getSheetByGid(ss, DATA_CENTER_GID); if(!dc) return null;
    var last = dc.getLastRow(); if(last<2) return null;
    var H = dc.getRange(1,1,1,dc.getLastColumn()).getValues()[0].map(function(h){return String(h).trim();});
    var nameC=H.indexOf('SLMN_NAME'), codeC=H.indexOf('SLMN_CODE'), baseC=H.indexOf('Sale No ROO');
    if(codeC<0 || nameC<0) return null;
    var rows = dc.getRange(2,1,last-1,dc.getLastColumn()).getValues();
    for(var i=0;i<rows.length;i++){
      var code=String(rows[i][codeC]||'').trim(); if(!code) continue;
      var nm=String(rows[i][nameC]||'').trim();
      var base=baseC>=0?String(rows[i][baseC]||'').trim():'';
      var key=normName_((base||nm).replace(/\(\s*roo\s*\)/i,''));   // "Sale No ROO" เป็นชื่อกลาง (เหมือนกันทั้ง 2 แถว)
      if(key!==norm) continue;
      out = out || {};
      // รหัส ROO = ขึ้นต้น "RO" เท่านั้น (ROW/ROH — มาจาก PM→RO, HSW→ROH) ; RPBC/TLW/GP/GM ฯลฯ ไม่ใช่ ROO
      if(/^RO/i.test(code)){ out.rCode=code; out.rName=nm; } else { out.nCode=code; out.nName=nm; }
    }
  }catch(e){}
  return out;
}

/* แฟล็ก "Direct" (คอลัมน์ K ในชีทร้านพิเศษ) : มีค่า = เปิดชื่อเซลล์ปกติตาม Customer / ว่าง = แปลงเป็น ROO */
function specialDirectFlag_(code, phone){
  code = String(code||'').trim(); phone = String(phone||'').replace(/\D/g,'');
  try{
    var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
    var sh = getSheetByGid(ss, SPECIAL_SHEET_GID); if(!sh) return false;
    var last = sh.getLastRow(); if(last<2) return false;
    var H = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0].map(function(h){return String(h).trim();});
    var dC=H.indexOf('Direct'); if(dC<0) return false;   // ยังไม่เพิ่มคอลัมน์ → ถือว่า ROO (default)
    var codeC=H.indexOf('รหัสร้าน'), phC=H.indexOf('เบอร์');
    var rows = sh.getRange(2,1,last-1,sh.getLastColumn()).getValues();
    var phoneHit = false;
    for(var i=0;i<rows.length;i++){
      var flag = String(rows[i][dC]||'').trim()!=='';
      if(code && codeC>=0 && String(rows[i][codeC]||'').trim()===code) return flag;   // ตรง identity → ใช้ค่าของแถวนั้น
      if(phone && phC>=0 && String(rows[i][phC]||'').replace(/\D/g,'')===phone && flag) phoneHit = true;
    }
    return phoneHit;   // ไม่เจอ identity ตรง → ถ้าแถวใดของเบอร์นี้มี Direct = ถือว่าปกติ
  }catch(e){ return false; }
}

/* ชื่อเซลล์ → รหัสเซลล์ปกติ (HSW/PMW) จากชีท Users — fallback เมื่อ Data Center ไม่มีชื่อนี้ */
function usersSalesCode_(name){
  try{
    var us = SpreadsheetApp.openById(USERS_SHEET_ID);
    var ush = us.getSheets()[0];
    var ulast = ush.getLastRow(); if(ulast<2) return '';
    var UH = ush.getRange(1,1,1,ush.getLastColumn()).getValues()[0].map(function(h){return String(h).trim();});
    var nameC = UH.indexOf('ชื่อ - สกุล'); if(nameC<0) return '';
    var urows = ush.getRange(2,1,ulast-1,ush.getLastColumn()).getValues();
    var norm = normName_(name);
    for(var j=0;j<urows.length;j++){
      if(normName_(urows[j][nameC])===norm){
        for(var k=0;k<urows[j].length;k++){ var v=String(urows[j][k]||'').trim(); if(/^(HSW|PMW|SW|ROW|ROH)\d+$/i.test(v)) return v; }
        return '';
      }
    }
  }catch(e){}
  return '';
}

/* ปกติ (ROO retail) : เติม ชื่อรูท + วันส่ง จาก Customer ลง d — คอลัมน์ AK/AL (ไม่เข้า Supabase) */
function fillRouteShip_(d){
  try{ var ri = custRouteShip_(d.shopCode||'', d.customerName||''); d.route = ri.route||''; d.shipDay = ri.shipDay||''; }catch(e){}
}

/* ───────── ร้านส่งเข้าผ่าน LINE → เก็บ User ID ลงชีท "ร้านทำราคาพิเศษ" (คอลัมน์ User ID) ─────────
   จับแถวด้วย "เบอร์" (เขียนให้ทุกตัวตนของร้านที่ใช้เบอร์เดียวกัน) แล้วสั่ง syncFollowerShops
   เพื่อเติมชื่อร้านให้หน้า "ผู้ติดตาม" (คอลัมน์ J) ทันที */
function handleSpecialUid(d){
  try{ captureSpecialUid_(d.uid, d.phone); return { ok:true }; }
  catch(e){ return { ok:false, error:String(e) }; }
}
function captureSpecialUid_(uid, phone){
  uid = String(uid||'').trim(); phone = String(phone||'').replace(/\D/g,'');
  if(!uid || !phone) return;
  try{
    var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
    var sh = getSheetByGid(ss, SPECIAL_SHEET_GID);
    if(!sh) return;
    var last = sh.getLastRow(); if(last<2) return;
    var H = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0].map(function(h){ return String(h).trim(); });
    var phC = H.indexOf('เบอร์'), uidC = H.indexOf('User ID');
    if(phC<0 || uidC<0) return;
    var vals = sh.getRange(2,1,last-1,sh.getLastColumn()).getValues();
    var wrote = false;
    for(var i=0;i<vals.length;i++){
      var ph = String(vals[i][phC]||'').replace(/\D/g,'');
      if(ph===phone && String(vals[i][uidC]||'').trim()!==uid){
        sh.getRange(i+2, uidC+1).setNumberFormat('@').setValue(uid); wrote = true;
      }
    }
    if(wrote){ try{ syncFollowerShops(); }catch(e){} }   // เติมชื่อร้านให้หน้าผู้ติดตามทันที
  }catch(e){}
}

/* ───────── เขียน/อัปเดตรายการออเดอร์ลงแท็บ "order" ─────────
   - แถวใหม่ (สินค้านี้ยังไม่เคยมีใน orderId นี้) → append เขียนครั้งเดียว
   - แถวเดิม (orderId + บาร์โค้ด + รูปแบบ + หน่วย ตรงกัน) → อัปเดตเฉพาะ "สถานะอนุมัติ / จำนวน / ราคา / ยอดเงินรวม"
     *ไม่ลบแถว ไม่แตะคอลัมน์อื่น* (ผู้อนุมัติ/วันกำหนดส่ง/billId/สถานะจัด ฯลฯ ที่แอดมินกรอกไว้ยังอยู่ครบ) */
// รูปแบบมีแค่ "ขาย"/"แถม" — ค่าหน่วยที่หลุดมา (CS/PA/EA) หรืออื่นๆ ที่ไม่ใช่ "แถม" ถือเป็น "ขาย"
function typeKey(t){ return String(t||'').trim()==='แถม' ? 'แถม' : 'ขาย'; }
function lineKey(barcode, type, unit){
  return String(barcode||'').trim() + '|' + typeKey(type) + '|' + String(unit||'').trim();
}
function writeOrderToSheet(d, opts) {
  opts = opts || {};
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var sheetName = opts.sheetName || ORDER_SHEET_NAME;
  var sh = ss.getSheetByName(sheetName) || (opts.sheetName ? null : getSheetByGid(ss, ORDER_SHEET_GID));
  if (!sh) return { ok:false, error:'order sheet "' + sheetName + '" not found', sh:null };
  // ── ล็อกสคริปต์: กัน syncOrder กับ confirm (หรือ sync ถี่ๆ) วิ่งชนกันแล้ว append แถวซ้ำ ──
  var lock = LockService.getScriptLock();
  try { lock.waitLock(20000); } catch(e){}
  try {
    var headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
    function col(name){ for (var i=0;i<headers.length;i++){ if (normHead(headers[i])===normHead(name)) return i; } return -1; }
    var oidCol=col('orderId'), bcCol=col('Barcode'), typeCol=col('รูปแบบ'), unitCol=col('หน่วย');
    var qtyCol=col('จำนวน'), priceCol=col('ราคา'), totalCol=col('ยอดเงินรวม'), statusCol=col('สถานะอนุมัติ');
    var shopCol=col('ชื่อร้าน'), codeCol=col('รหัสร้าน');   // ร้านส่ง: อัปเดตตัวตน (ใบกำกับ) ตอนกดส่ง
    var dateCol=col('วัน'), timeCol=col('เวลา');   // กดยืนยัน → เปลี่ยนเป็นวัน/เวลาที่กดส่ง (draft อาจคนละวัน)
    var deliverCol=col('รูปแบบการจัดส่ง');   // อัปเดตทุกแถวตามค่าปัจจุบัน (กันบิลเดียวปนกันถ้าเปลี่ยนวิธีรับกลางคัน)
    var noteCol=col('หมายเหตุ');   // sync หมายเหตุให้แถวเดิม (draft append ตอน note ยังว่าง → confirm ค่อยมี — เหมือน deliver)
    var _now = new Date(), nowDate = Utilities.formatDate(_now,'Asia/Bangkok','dd/MM/yyyy'), nowTime = Utilities.formatDate(_now,'Asia/Bangkok','HH.mm');
    var items = d.items || [];

    // map เฉพาะ "แถวที่ยังไม่จบ" (สถานะยังไม่ใช่ อนุมัติ/ไม่อนุมัติ) ของ orderId นี้ : key → {row}
    var live = {}, hasApproved = false;
    var last = sh.getLastRow();
    if (last >= 2 && oidCol >= 0) {
      var data = sh.getRange(2, 1, last-1, headers.length).getValues();
      for (var r=0; r<data.length; r++){
        if (String(data[r][oidCol]).trim() !== String(d.orderId||'').trim()) continue;
        var st = statusCol>=0 ? String(data[r][statusCol]||'') : '';
        if (st === 'อนุมัติ') hasApproved = true;
        if (st === 'อนุมัติ' || st === 'ไม่อนุมัติ') continue;   // จบแล้ว — ข้าม ไม่จับคู่ ไม่แตะ
        live[ lineKey(data[r][bcCol], data[r][typeCol], data[r][unitCol]) ] = { row: r+2 };
      }
    }
    // ออเดอร์นี้ยืนยันแล้ว (มีแถวอนุมัติ) + เป็น syncOrder ที่ค้างมาทีหลัง → ไม่ทำอะไร กันแถว "รออนุมัติ" ซ้ำ
    if (opts.skipIfConfirmed && hasApproved) return { ok:true, skipped:'confirmed', sh:sh };

    var sent = {};
    items.forEach(function(it){
      var st = it.status || d.status || '';
      if (st === 'ไม่อนุมัติ') return;   // รายการที่ถูกลบ — ปล่อยให้ลูป "แถวที่ไม่ถูกส่ง" มาร์คครั้งเดียว
      var key = lineKey(it.barcode, it.type, it.unit);
      sent[key] = 1;
      var ex = live[key];
      if (ex) {
        // อัปเดตในแถวเดิม — แตะเฉพาะช่องที่เปลี่ยนได้ (สถานะ/จำนวน/ราคา/ยอด)
        if (statusCol>=0) sh.getRange(ex.row, statusCol+1).setValue(st);
        if (qtyCol>=0)    sh.getRange(ex.row, qtyCol+1).setValue(it.qty || 0);
        if (priceCol>=0)  sh.getRange(ex.row, priceCol+1).setValue(it.price || 0);
        if (totalCol>=0)  sh.getRange(ex.row, totalCol+1).setValue(it.total || 0);
        if (deliverCol>=0 && d.deliver) sh.getRange(ex.row, deliverCol+1).setValue(d.deliver);   // sync วิธีรับสินค้าให้ทั้งบิลตรงกัน
        if (noteCol>=0 && d.note) sh.getRange(ex.row, noteCol+1).setValue(d.note);   // sync หมายเหตุ (ตอน confirm) ลงแถว draft ที่ note ยังว่าง
        if (opts.updateShop) {   // ร้านส่ง: ตอนกดส่ง สลับชื่อ/รหัสร้านตามเงื่อนไข/ใบกำกับต่อชิ้น (draft ลงชื่อ default ไว้)
          if (shopCol>=0) sh.getRange(ex.row, shopCol+1).setValue(it.shopName || d.customerName || '');
          if (codeCol>=0) sh.getRange(ex.row, codeCol+1).setValue(it.shopCode || d.shopCode || '');
        }
        if (opts.stampDate) {   // กดยืนยัน → เปลี่ยน วัน/เวลา ของแถว draft เป็นตอนกดส่ง (ทั้งออเดอร์วันเดียวกัน)
          if (dateCol>=0) sh.getRange(ex.row, dateCol+1).setValue(nowDate);
          if (timeCol>=0) sh.getRange(ex.row, timeCol+1).setValue(nowTime);
        }
      } else {
        appendOrderRow(sh, headers, bcCol, d, it);
        live[key] = { row: sh.getLastRow() };
      }
    });

    // แถวที่ยังไม่จบ แต่ไม่ถูกส่งมาในรอบนี้ (สินค้าที่ลบ + ของแถมของมัน) → มาร์ค "ไม่อนุมัติ" ครั้งเดียว
    if (statusCol >= 0) {
      for (var kk in live) {
        if (!sent[kk]) sh.getRange(live[kk].row, statusCol+1).setValue('ไม่อนุมัติ');
      }
    }
    return { ok:true, count:items.length, sh:sh };
  } finally {
    try { lock.releaseLock(); } catch(e){}
  }
}

// append แถวใหม่เต็มแถว (เฉพาะสินค้าที่ยังไม่เคยมีใน orderId นี้)
function appendOrderRow(sh, headers, bcCol, d, it) {
  var now = new Date();
  var v = {
    'วัน': Utilities.formatDate(now,'Asia/Bangkok','dd/MM/yyyy'),
    'เวลา': Utilities.formatDate(now,'Asia/Bangkok','HH.mm'),
    'email': d.uid || '',
    'ชื่อ-สกุล': d.salemanName || '', 'รหัสเซลล์': d.salemanCode || '', 'คลัง': d.warehouse || '', 'คลังส่ง': d.warehouse || '',
    'ชื่อร้าน': it.shopName || d.customerName || '', 'รหัสร้าน': it.shopCode || d.shopCode || '',   // ร้านส่ง: ชื่อ/รหัสต่อชิ้นตามเงื่อนไข
    'รูปแบบ': typeKey(it.type), 'Barcode': (it.barcode || ''), 'ชื่อสินค้า': it.name || '',
    'ยกเลิก': '', 'จำนวน': it.qty || 0, 'หน่วย': it.unit || '', 'ราคา': it.price || 0,
    'ยอดเงินรวม': (it.total || 0), 'orderId': d.orderId || '',
    'สถานะอนุมัติ': it.status || d.status || '',   // รออนุมัติ / อนุมัติ / ไม่อนุมัติ
    'lineId': d.uid || '',                         // LINE userId
    'billId': d.orderId || '',                     // เลขที่ออเดอร์ (ORD...) ลงช่อง billId ให้แอดมิน/Roo จับกลุ่มบิล
    'โปรที่ใช้': it.promo || '',
    'หมายเหตุ': d.note || '',
    'รูปแบบการจัดส่ง': d.deliver || '',    // ส่งถึงร้านลูกค้า / รับสินค้าเองที่รัตนไพบูลย์ (คอลัมน์ AJ)
    'ชื่อรูท': d.route || '',               // คอลัมน์ AK — จาก Customer (map ตามชื่อหัวคอลัมน์ ; ไม่เข้า Supabase)
    'วันส่ง': d.shipDay || ''               // คอลัมน์ AL — จาก Customer (map ตามชื่อหัวคอลัมน์ ; ไม่เข้า Supabase)
  };
  var vmap = {};
  for (var k in v) vmap[normHead(k)] = v[k];
  var row = headers.map(function(h){ var n = normHead(h); return vmap.hasOwnProperty(n) ? vmap[n] : ''; });
  sh.appendRow(row);
  if (bcCol >= 0) { var lr = sh.getLastRow(); var bcell = sh.getRange(lr, bcCol+1); bcell.setNumberFormat('@'); bcell.setValue(String(it.barcode || '')); }
}

// ลบแถวในแท็บ order ที่ orderId ตรงกัน (ไล่จากล่างขึ้นบน) — ใช้กันซ้ำ/อัปเดตทั้งชุด
function deleteSheetRowsByOrderId(sh, headers, orderId) {
  if (!orderId) return;
  var oidCol = -1;
  for (var i=0; i<headers.length; i++){ if (normHead(headers[i])===normHead('orderId')){ oidCol=i; break; } }
  if (oidCol < 0) return;
  var last = sh.getLastRow(); if (last < 2) return;
  var col = sh.getRange(2, oidCol+1, last-1, 1).getValues();
  for (var r=col.length-1; r>=0; r--){
    if (String(col[r][0]).trim() === String(orderId).trim()) sh.deleteRow(r+2);
  }
}

/* ลายเซ็นออเดอร์ = ร้าน(เบอร์) + รายการขายทั้งหมด (บาร์โค้ด:จำนวน:หน่วย) เรียงแล้ว — ใช้ตรวจออเดอร์ซ้ำ */
function orderSignature(d) {
  var its = (d.items || []).filter(function(it){ return typeKey(it.type)!=='แถม' && String(it.status||'')!=='ไม่อนุมัติ'; })
    .map(function(it){ return String(it.barcode||it.name||'')+':'+(it.qty||0)+':'+String(it.unit||''); }).sort();
  return its.join('|');
}
/* ───────── ยืนยันออเดอร์ (สถานะ "อนุมัติ") → เขียนชีท+Supabase + ส่ง LINE + ล้างตะกร้า ───────── */
function handleOrder(d) {
  var special = !!d.special;
  if (special) { resolveSpecialSalesman_(d); try{ captureSpecialUid_(d.uid, d.phone); }catch(e){} }  // ร้านส่ง: เซลล์จริง + เก็บ User ID
  else { applySalesmanFormat(d); fillRouteShip_(d); } // ปกติ: ชื่อ +" (ROO)", รหัส PM→RO + เติมชื่อรูท/วันส่งจาก Customer
  if (!d.status) d.status = 'อนุมัติ';              // กดยืนยัน = อนุมัติ (ถ้าแอปไม่ได้ส่ง status รายชิ้นมา)
  // ── กันออเดอร์เบิ้ลจากหลายเครื่อง/กดซ้ำ: ร้านเดียวกัน + รายการเหมือนเดิม ภายใน 2 นาที = ซ้ำ → ไม่เขียน/ไม่ push ซ้ำ ──
  var phone = String(d.phone||'').replace(/\D/g,'');
  var sig = orderSignature(d);
  var props = PropertiesService.getScriptProperties();
  var pkey = 'lastorder_' + phone;
  if (phone && sig) {
    var prev = props.getProperty(pkey);              // รูปแบบ "sig~~epochMillis"
    if (prev) {
      var sep = prev.lastIndexOf('~~');
      if (sep > 0 && prev.slice(0,sep)===sig && (new Date().getTime() - Number(prev.slice(sep+2)||0)) < 120000) {
        return { ok:true, message:'duplicate ignored', dedup:true };
      }
    }
    props.setProperty(pkey, sig + '~~' + new Date().getTime());   // จองสิทธิ์ก่อนเขียน (กันสองเครื่องชนกัน)
  }
  var r = special ? writeOrderToSheet(d, {sheetName:SPECIAL_ORDER_SHEET_NAME, updateShop:true, stampDate:true}) : writeOrderToSheet(d, {stampDate:true});
  if (!r.ok) return r;
  try { pushLineOrder(d, r.sh); } catch (e) {}      // ส่งสรุปเข้าไลน์ลูกค้า (ทุก User ID ของร้าน)
  try { pushDiscordOrder(d); } catch (e) {}         // แจ้งเตือนแอดมิน (ORDER ROO) เข้า Discord
  try { if(SUPA_ALL) pushOrderToSupabase(d, special ? 'roo_special_sales' : 'roo_sales'); else if(!special) pushOrderToSupabase(d, 'roo_sales'); } catch (e) {}   // SUPA_ALL=false → ROO เท่านั้น (เดิม) / true → ร้านส่งเข้า roo_special_sales ด้วย
  // ยืนยันแล้ว = แถวกลายเป็น "อนุมัติ" → เครื่องอื่น getPending ไม่เจอ "รออนุมัติ" → เคลียร์ตะกร้าเอง (ไม่ต้องแตะแท็บตะกร้า)
  return { ok:true, message:'order saved', count:r.count };
}

/* ───────── ซิงค์ตะกร้าแบบ real-time (ใส่=รออนุมัติ / ลบ=ไม่อนุมัติ) → เขียนชีท+Supabase (ไม่ส่ง LINE/ไม่ล้างตะกร้า) ───────── */
function handleSyncOrder(d) {
  if (!d.orderId) return { ok:false, error:'no orderId' };
  var special = !!d.special;
  if (special) { resolveSpecialSalesman_(d); }       // ร้านส่ง: เซลล์จริงจาก Customer (draft ลงชื่อ default)
  else { applySalesmanFormat(d); fillRouteShip_(d); } // ปกติ: ชื่อ +" (ROO)", รหัส PM→RO + เติมชื่อรูท/วันส่งจาก Customer
  // ร้านส่ง → draft ลงชีท "Order ร้านส่ง" (สถานะรออนุมัติ) กันออเดอร์หาย ; ปกติ → ชีท order + Supabase
  var r = special ? writeOrderToSheet(d, {sheetName:SPECIAL_ORDER_SHEET_NAME, skipIfConfirmed:true})
                  : writeOrderToSheet(d, {skipIfConfirmed:true});
  if (!r.ok) return r;
  try { if(SUPA_ALL) pushOrderToSupabase(d, special ? 'roo_special_sales' : 'roo_sales'); else if(!special) pushOrderToSupabase(d, 'roo_sales'); } catch (e) {}   // SUPA_ALL=false → ROO เท่านั้น (เดิม) / true → ร้านส่งเข้า roo_special_sales ด้วย (draft รออนุมัติ = ยังไม่เข้า filter)
  return { ok:true, message:'order synced', count:r.count };
}

/* ═══════════════════════════════════════════════════════════════════
   เฟส 4 — onEdit sync: แก้ในแท็บ "order" ด้วยมือ → ดันขึ้น Supabase อัตโนมัติ
   *** ต้องตั้งเป็น INSTALLABLE trigger (UrlFetchApp ใช้ใน simple onEdit ไม่ได้) ***
   วิธีตั้ง: เลือกฟังก์ชัน createOrderEditTrigger() แล้วกด Run หนึ่งครั้ง (อนุญาตสิทธิ์)
   ═══════════════════════════════════════════════════════════════════ */
function createOrderEditTrigger() {
  ScriptApp.getProjectTriggers().forEach(function(t){ if (t.getHandlerFunction()==='onOrderEdit') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('onOrderEdit').forSpreadsheet(SpreadsheetApp.openById(REG_SPREADSHEET_ID)).onEdit().create();
  return 'onOrderEdit trigger installed';
}

// fire ทุกครั้งที่ "คน" แก้เซลล์ในชีท (การเขียนจาก Apps Script ไม่ trigger → ไม่วน loop)
function onOrderEdit(e) {
  try {
    if (!e || !e.range) return;
    var sh = e.range.getSheet();
    if (sh.getName() !== ORDER_SHEET_NAME) return;          // เฉพาะแท็บ order
    if (e.range.getRow() < 2) return;                        // ข้าม header
    var headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
    var oidCol = -1; for (var i=0; i<headers.length; i++){ if (normHead(headers[i])===normHead('orderId')){ oidCol=i; break; } }
    if (oidCol < 0) return;
    // แก้หลายแถวพร้อมกัน (เช่น วาง/ลบหลายแถว) → ไล่ทุก orderId ที่เกี่ยวข้อง
    var startRow = e.range.getRow(), nRows = e.range.getNumRows();
    var seen = {};
    var oids = sh.getRange(startRow, oidCol+1, nRows, 1).getValues();
    for (var k=0; k<oids.length; k++){
      var oid = String(oids[k][0]).trim();
      if (oid && !seen[oid]) { seen[oid]=1; syncOrderIdToSupabase(sh, headers, oid); }
    }
  } catch (err) { /* เงียบ — กัน trigger ล้ม */ }
}

// อ่านทุกแถวของ orderId จากชีท → upsert ขึ้น Supabase (ลบ orderid เดิม + insert ชุดล่าสุด)
function syncOrderIdToSupabase(sh, headers, orderId) {
  if (!SUPABASE_URL || SUPABASE_URL.indexOf('PASTE')>=0 || !SUPABASE_KEY || SUPABASE_KEY.indexOf('PASTE')>=0) return;
  if (!orderId) return;
  var last = sh.getLastRow(); if (last < 2) return;
  // คอลัมน์ที่ส่งขึ้น Supabase = ชื่อหัวชีท (ตรงกับชื่อคอลัมน์ในตาราง roo_sales หัวไทย)
  var COLS = ['วัน','เวลา','email','ชื่อ-สกุล','รหัสเซลล์','คลัง','ชื่อร้าน','รหัสร้าน','รูปแบบ','Barcode','ชื่อสินค้า','ยกเลิก','จำนวน','หน่วย','ราคา','ยอดเงินรวม','orderId','หมายเหตุ','คลังส่ง','วันกำหนดส่ง','สถานะอนุมัติ','ผู้อนุมัติ','เวลาอนุมัติ','เหตุผลที่ขอ','ส่วนต่างราคา','ราคาแนะนำ','ราคาขอขาย','โปรที่ใช้','lineId','ข้อมูลไม่ครบ','billId','สถานะจัด','แอดมินจัด','วันสั่งจัด','เวลาสั่งจัด','รูปแบบการจัดส่ง'];
  var NUM = {'จำนวน':1,'ราคา':1,'ยอดเงินรวม':1,'ส่วนต่างราคา':1,'ราคาแนะนำ':1,'ราคาขอขาย':1};
  var DATEC = {'วัน':1,'วันกำหนดส่ง':1,'วันสั่งจัด':1};
  var TIMEC = {'เวลา':1,'เวลาอนุมัติ':1,'เวลาสั่งจัด':1};
  function ci(name){ for (var i=0;i<headers.length;i++){ if (normHead(headers[i])===normHead(name)) return i; } return -1; }
  var idx = {}; COLS.forEach(function(n){ idx[n]=ci(n); });
  var oidC = idx['orderId']; if (oidC < 0) return;
  var stC = idx['สถานะอนุมัติ'];
  function toISO(v){ if (v instanceof Date) return Utilities.formatDate(v,'Asia/Bangkok','yyyy-MM-dd'); var s=String(v||''); var m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/); return m ? (m[3]+'-'+('0'+m[2]).slice(-2)+'-'+('0'+m[1]).slice(-2)) : (s||null); }
  function cell(name, v){
    if (NUM[name]) { var s=String(v==null?'':v).replace(/,/g,'').trim(); if(s==='')return null; var n=Number(s); return isNaN(n)?null:n; }
    if (DATEC[name]) return (v==null||String(v)==='') ? null : toISO(v);
    if (TIMEC[name]) { if(v instanceof Date) return Utilities.formatDate(v,'Asia/Bangkok','HH.mm'); var s=String(v||''); return s===''?null:s; }
    if (v instanceof Date) return Utilities.formatDate(v,'Asia/Bangkok','dd/MM/yyyy');
    var s=String(v==null?'':v); return s===''?null:s;
  }
  var data = sh.getRange(2, 1, last-1, headers.length).getValues();
  var rows = [];
  data.forEach(function(r){
    if (String(r[oidC]||'').trim() !== String(orderId).trim()) return;
    if (stC>=0 && String(r[stC]||'').trim() !== 'อนุมัติ') return;   // เก็บแต่รายการที่อนุมัติ (ไม่เอา ไม่อนุมัติ/รออนุมัติ)
    var obj = {};
    COLS.forEach(function(name){ var c=idx[name]; obj[name] = cell(name, (c>=0)?r[c]:''); });
    obj['orderId'] = String(orderId);
    rows.push(obj);
  });
  var base = SUPABASE_URL + '/rest/v1/roo_sales';
  UrlFetchApp.fetch(base + '?orderId=eq.' + encodeURIComponent(orderId), {
    method:'delete', headers:{ apikey:SUPABASE_KEY, Authorization:'Bearer '+SUPABASE_KEY, Prefer:'return=minimal' }, muteHttpExceptions:true
  });
  if (rows.length) UrlFetchApp.fetch(base, {
    method:'post', contentType:'application/json',
    headers:{ apikey:SUPABASE_KEY, Authorization:'Bearer '+SUPABASE_KEY, Prefer:'return=minimal' },
    payload: JSON.stringify(rows), muteHttpExceptions:true
  });
}

/* ───────── ส่งสรุปออเดอร์เป็น Flex Message เข้าไลน์ลูกค้า ───────── */
function numFmt(n){ n=Math.round(Number(n)||0); return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
function cumulativeFor(sh, uid){
  var out={spend:0, items:0};
  if(!uid) return out;
  var H = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0].map(function(x){return String(x).trim();});
  var emailC=H.indexOf('email'), billC=H.indexOf('ยอดเงินรวม'), nameC=H.indexOf('ชื่อสินค้า'), typeC=H.indexOf('รูปแบบ');
  if(emailC<0) return out;
  var last=sh.getLastRow(); if(last<2) return out;
  var vals=sh.getRange(2,1,last-1,sh.getLastColumn()).getValues();
  vals.forEach(function(r){
    if(String(r[emailC])===uid){
      if(billC>=0 && r[billC]!=='' && !isNaN(Number(r[billC]))) out.spend+=Number(r[billC]);
      if(nameC>=0 && String(r[nameC]).trim() && (typeC<0 || r[typeC]!=='แถม')) out.items+=1;
    }
  });
  return out;
}
/* รวม User ID ทุกไลน์ของร้าน (เบอร์เดียวกัน): User ID + User ID เพิ่ม จากชีทลงทะเบียน + d.uid */
function allUidsForShop(phone, fallbackUid){
  var recips = {};
  if(fallbackUid){ var f=String(fallbackUid).trim(); if(f) recips[f]=1; }
  phone = String(phone||'').replace(/\D/g,'');
  if(phone){ try{
    var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
    var sh = getSheetByGid(ss, REG_SHEET_GID);
    if(sh){
      var H = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0].map(function(h){return String(h).trim();});
      var pC=H.indexOf('เบอร์โทรศัพท์'), uC=H.indexOf('User ID'), eC=H.indexOf('User ID เพิ่ม');
      var last=sh.getLastRow();
      if(pC>=0 && last>=2){
        var vals=sh.getRange(2,1,last-1,sh.getLastColumn()).getValues();
        for(var i=0;i<vals.length;i++){
          if(String(vals[i][pC]).replace(/\D/g,'')===phone){
            if(uC>=0){ var u=String(vals[i][uC]||'').trim(); if(u) recips[u]=1; }
            if(eC>=0){ String(vals[i][eC]||'').split(/[,\n;]+/).forEach(function(s){ s=s.trim(); if(s) recips[s]=1; }); }
            break;
          }
        }
      }
    }
  }catch(e){} }
  // ร้านทำราคาพิเศษ (ร้านส่ง): หา User ID จากชีทร้านพิเศษด้วย (ไม่อยู่ในชีทลงทะเบียน) → ส่งสรุปเข้าไลน์ได้
  if(phone){ try{
    var ssp = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
    var shp = getSheetByGid(ssp, SPECIAL_SHEET_GID);
    if(shp){
      var HP = shp.getRange(1,1,1,shp.getLastColumn()).getValues()[0].map(function(h){return String(h).trim();});
      var pP=HP.indexOf('เบอร์'), uP=HP.indexOf('User ID');
      var lastP=shp.getLastRow();
      if(pP>=0 && uP>=0 && lastP>=2){
        var valsP=shp.getRange(2,1,lastP-1,shp.getLastColumn()).getValues();
        for(var k=0;k<valsP.length;k++){
          if(String(valsP[k][pP]).replace(/\D/g,'')===phone){ var up=String(valsP[k][uP]||'').trim(); if(up) recips[up]=1; }
        }
      }
    }
  }catch(e){} }
  return Object.keys(recips);
}
function pushLineOrder(d, sh){
  if(!LINE_TOKEN || LINE_TOKEN.indexOf('PASTE')===0) return;   // ยังไม่ตั้ง token
  var recipients = allUidsForShop(d.phone, d.uid);            // ส่งทุกไลน์ของร้าน (เบอร์เดียวกัน)
  if(!recipients.length) return;                              // ไม่มีใครเข้าผ่านไลน์
  var items = (d.items || []).filter(function(it){ return String(it.status||'')!=='ไม่อนุมัติ'; });   // ไม่โชว์รายการที่ลูกค้าลบออก (ยกเลิก) — ให้ตรงกับยอดรวม

  // ── พาเลตต์แบรนด์ (navy/gold = สีหลักแอป) ──
  var NAVY='#0d1b3e', GOLD='#c9a84c', GREEN='#2ecc71', INK='#3a4663', MUTE='#8a94ad', LINE='#e8e2d2', CREAM='#f6f1e3';

  // ── แถวรายการสินค้า (zebra + ไอคอน) ──
  var rows = items.map(function(it, i){
    var isGift = it.type==='แถม';
    var bg = isGift ? '#f1fbf4' : (i%2 ? '#f7f8fc' : '#ffffff');
    var hasImg = it.img && /^https/i.test(String(it.img));
    var thumb = hasImg
      ? { type:'image', url:String(it.img), size:'full', aspectMode:'cover', aspectRatio:'1:1' }   // รูปสินค้าจริง (SKU_USAGE)
      : { type:'text', text:(isGift?'🎁':'🛍️'), size:'xl', align:'center', gravity:'center' };       // ไม่มีรูป → ไอคอนถุงเดิม
    return { type:'box', layout:'horizontal', spacing:'md', paddingAll:'10px', cornerRadius:'10px', backgroundColor:bg, margin:'sm',
      contents:[
        { type:'box', layout:'vertical', width:'48px', height:'48px', flex:0, cornerRadius:'8px', backgroundColor:'#ffffff', borderWidth:'1px', borderColor:'#eef0f6', contents:[ thumb ] },
        { type:'box', layout:'vertical', flex:1, spacing:'xs', justifyContent:'center', contents:[
          { type:'text', text:String(it.name||''), size:'sm', weight:'bold', wrap:true, color:(isGift?'#1e9e57':NAVY) },
          { type:'box', layout:'horizontal', contents:[
            { type:'text', text:'× '+(it.qty||0)+' '+(it.unit||''), size:'xs', color:MUTE, flex:3, wrap:true, gravity:'center' },
            { type:'text', text:(isGift?'ฟรี ♥':numFmt(it.total)+' ฿'), size:'sm', align:'end', weight:'bold', color:(isGift?'#1e9e57':NAVY), flex:2, gravity:'center' }
          ]}
        ]}
      ]};
  });

  var dateStr = Utilities.formatDate(new Date(),'Asia/Bangkok','dd/MM/yyyy • HH:mm');

  // helper: แถวข้อมูลหัวบิล
  function infoRow(label, val){ return { type:'box', layout:'horizontal', margin:'sm', contents:[
    { type:'text', text:label, size:'xs', color:MUTE, flex:2 },
    { type:'text', text:String(val||'-'), size:'xs', color:INK, flex:4, align:'end', wrap:true, weight:'bold' } ]}; }

  // ── HEADER (navy + gold) ──
  var header = { type:'box', layout:'vertical', backgroundColor:NAVY, paddingAll:'18px', paddingBottom:'16px', contents:[
    { type:'box', layout:'horizontal', contents:[
      { type:'text', text:'RATTANA', size:'sm', weight:'bold', color:GOLD, flex:1, gravity:'center' },
      { type:'text', text:'OFFICIAL', size:'xs', color:'#aeb8d4', align:'end', flex:1, gravity:'center' }
    ]},
    { type:'text', text:'🧾 สรุปคำสั่งซื้อ', size:'xl', weight:'bold', color:'#ffffff', margin:'md' },
    { type:'box', layout:'baseline', margin:'sm', contents:[
      { type:'text', text:'เลขที่ออเดอร์', size:'xs', color:'#aeb8d4', flex:0 },
      { type:'text', text:String(d.orderId||'-'), size:'sm', weight:'bold', color:GOLD, align:'end', margin:'sm' }
    ]}
  ]};

  // ── BODY ──
  var body = [];
  body.push({ type:'box', layout:'vertical', backgroundColor:'#f7f8fc', cornerRadius:'12px', paddingAll:'12px', contents:[
    infoRow('🗓️ วันที่', dateStr),
    infoRow('🏪 ร้าน', d.customerName),
    infoRow('👤 ฝ่ายขาย', d.salemanName)
  ].filter(function(r){ return r.contents[1].text!=='-'; }) });

  body.push({ type:'text', text:'รายการสินค้า', weight:'bold', size:'sm', color:NAVY, margin:'lg' });
  body = body.concat(rows);

  // ── ยอดรวม (กล่องทองเด่น) ──
  body.push({ type:'box', layout:'horizontal', margin:'lg', backgroundColor:CREAM, cornerRadius:'12px', paddingAll:'14px',
    borderWidth:'1px', borderColor:'#cfe2f7', contents:[
    { type:'text', text:'ยอดเงินรวม', weight:'bold', size:'md', color:NAVY, gravity:'center' },
    { type:'text', text:numFmt(d.total)+' ฿', weight:'bold', size:'xl', align:'end', color:NAVY, gravity:'center' }
  ]});

  if(d.note){
    body.push({ type:'box', layout:'vertical', margin:'lg', backgroundColor:'#fff8f3', cornerRadius:'10px', paddingAll:'10px',
      borderWidth:'1px', borderColor:'#ffe0cc', contents:[
      { type:'text', text:'📝 หมายเหตุ', size:'xxs', color:'#c0392b', weight:'bold' },
      { type:'text', text:String(d.note), size:'xs', color:INK, wrap:true, margin:'xs' }
    ]});
  }

  // ── FOOTER ──
  var footer = { type:'box', layout:'vertical', paddingAll:'16px', backgroundColor:'#fafbfd', spacing:'xs', contents:[
    { type:'text', text:'ขอบคุณที่อุดหนุนนะคะ 🙏💛', size:'sm', weight:'bold', color:NAVY, align:'center' },
    { type:'text', text:'ฝ่ายขาย ☎ 080-389-7765 · จ–ส 08:00–17:00', size:'xxs', color:MUTE, align:'center', wrap:true, margin:'sm' },
    { type:'text', text:'ส่งโดยระบบอัตโนมัติ RATTANA OFFICIAL', size:'xxs', color:NAVY, align:'center', weight:'bold', margin:'sm' }
  ]};

  var bubble = { type:'bubble',
    header: header,
    body: { type:'box', layout:'vertical', spacing:'sm', paddingAll:'16px', contents:body },
    footer: footer,
    styles:{ header:{ backgroundColor:NAVY }, footer:{ separator:true, separatorColor:LINE } }
  };

  recipients.forEach(function(uid){
    var msg = { to: uid, messages:[ { type:'flex', altText:'🧾 สรุปคำสั่งซื้อ '+(d.orderId||''), contents:bubble } ] };
    UrlFetchApp.fetch('https://api.line.me/v2/bot/message/push', {
      method:'post', contentType:'application/json',
      headers:{ Authorization:'Bearer '+LINE_TOKEN },
      payload: JSON.stringify(msg), muteHttpExceptions:true
    });
  });
}
/* ═══════════════════════════════════════════════════════════════════
   ⏰ เตือนร้านที่ "ลืมกดยืนยันออเดอร์" — รันทุกวัน 18:00 (เวลาไทย)
   เงื่อนไข: วันนี้ = "วันจด" (รูท) ของร้าน + มีออเดอร์ "รออนุมัติ" ค้างในตะกร้า + ยังไม่เคยเตือนออเดอร์นี้
   ส่งไลน์เข้า "User ID ตัวหลัก" ของร้าน  → ตั้ง trigger ครั้งเดียวด้วย setupRemindTrigger()
   ═══════════════════════════════════════════════════════════════════ */
function setupRemindTrigger(){
  ScriptApp.getProjectTriggers().forEach(function(t){ if(t.getHandlerFunction()==='remindUnconfirmedOrders') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('remindUnconfirmedOrders').timeBased().everyDays(1).atHour(18).inTimezone('Asia/Bangkok').create();
  return 'ตั้งเตือน 18:00 ทุกวันแล้ว';
}
// 🧪 ทดสอบ "ข้อความเตือน" อย่างปลอดภัย: ใส่ LINE User ID ของตัวเอง แล้วกด Run → ดูข้อความในไลน์ตัวเอง (ไม่แตะลูกค้าจริง)
function testRemindMe(){
  var UID = 'PASTE_TEST_LINE_UID';   // ← ใส่ User ID ไลน์ของคุณ (ก็อปจากคอลัมน์ "User ID" ในชีทลงทะเบียน)
  if(String(UID).indexOf('PASTE')===0){ Logger.log('ใส่ UID ทดสอบใน testRemindMe ก่อน'); return 'ยังไม่ได้ใส่ UID'; }
  pushLineRemind_(UID);
  return 'ส่งข้อความทดสอบไปที่ '+UID+' แล้ว';
}
// 🔍 ดูว่า "วันนี้จะเตือนร้านไหนบ้าง" โดยไม่ส่งจริง (dry-run) → เช็คก่อนยิงจริง
function previewRemindToday(){
  var today=thaiWeekday_();
  var ss=SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var reg=getSheetByGid(ss,REG_SHEET_GID); if(!reg){ Logger.log('ไม่เจอชีทลงทะเบียน'); return; }
  var H=reg.getRange(1,1,1,reg.getLastColumn()).getValues()[0].map(function(h){return String(h).trim();});
  var nameC=H.indexOf('ชื่อ / ร้านค้า'), uidC=H.indexOf('User ID'), dayC=H.indexOf('วันจด');
  if(nameC<0||uidC<0||dayC<0){ Logger.log('ไม่เจอคอลัมน์ ชื่อ / User ID / วันจด'); return; }
  var last=reg.getLastRow(); if(last<2){ Logger.log('ไม่มีข้อมูล'); return; }
  var rows=reg.getRange(2,1,last-1,reg.getLastColumn()).getValues();
  var pending=pendingByShop_();
  var props=PropertiesService.getScriptProperties();
  var list=[];
  for(var i=0;i<rows.length;i++){
    var shop=String(rows[i][nameC]||'').trim(), uid=String(rows[i][uidC]||'').trim();
    if(!shop||!uid) continue;
    if(normDay_(rows[i][dayC])!==today) continue;
    var oid=pending[shop]; if(!oid) continue;
    var done=!!props.getProperty('reminded_'+oid);
    list.push('• '+shop+'  ['+oid+']'+(done?'  (เตือนไปแล้ว)':'  ← จะเตือน'));
  }
  // ร้านส่ง (จากชีท Order ร้านส่ง ตามชื่อรูท=วันนี้)
  try { specialPendingToday_(today).forEach(function(s){
    var done=!!props.getProperty('reminded_'+s.oid);
    list.push('• [ร้านส่ง] '+(s.shop||s.uid)+'  ['+s.oid+']'+(done?'  (เตือนไปแล้ว)':'  ← จะเตือน'));
  }); } catch(e){}
  Logger.log('📅 วันนี้ = '+today+'\nร้านรอบวันนี้ที่มีตะกร้าค้าง = '+list.length+' ร้าน\n'+(list.join('\n')||'(ไม่มี)'));
  return list;
}
// ♻️ ล้างเครื่องหมาย "เตือนไปแล้ว" ทั้งหมด (เผื่ออยากทดสอบซ้ำ)
function clearRemindedFlags(){
  var props=PropertiesService.getScriptProperties(), all=props.getProperties(), n=0;
  for(var k in all){ if(k.indexOf('reminded_')===0){ props.deleteProperty(k); n++; } }
  Logger.log('ล้างเครื่องหมายเตือนแล้ว '+n+' รายการ'); return n;
}
// ชื่อวันไทยของวันนี้ (โซนเวลาไทย)
function thaiWeekday_(){
  var en = Utilities.formatDate(new Date(),'Asia/Bangkok','EEEE');   // Monday..Sunday
  var map = {Monday:'จันทร์',Tuesday:'อังคาร',Wednesday:'พุธ',Thursday:'พฤหัสบดี',Friday:'ศุกร์',Saturday:'เสาร์',Sunday:'อาทิตย์'};
  return map[en] || '';
}
function normDay_(v){
  var s = String(v||'').trim().replace(/^วัน/,'');
  if(s==='พฤหัส'||s==='พฤหัสฯ') s='พฤหัสบดี';
  if(s==='อาทิตย์'||s==='อา') s='อาทิตย์';
  return s;
}
// อ่านชีท order ครั้งเดียว → map ชื่อร้าน → orderId ของออเดอร์ "รออนุมัติ" ใหม่สุด (มีสินค้าขายค้างอยู่)
function pendingByShop_(){
  var out = {};
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var sh = ss.getSheetByName(ORDER_SHEET_NAME) || getSheetByGid(ss, ORDER_SHEET_GID);
  if(!sh) return out;
  var headers = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0];
  function col(n){ for(var i=0;i<headers.length;i++){ if(normHead(headers[i])===normHead(n)) return i; } return -1; }
  var shopC=col('ชื่อร้าน'), stC=col('สถานะอนุมัติ'), oidC=col('orderId'), typeC=col('รูปแบบ');
  if(shopC<0||stC<0||oidC<0) return out;
  var last=sh.getLastRow(); if(last<2) return out;
  var data=sh.getRange(2,1,last-1,headers.length).getValues();
  for(var r=0;r<data.length;r++){
    if(String(data[r][stC]||'').trim()!=='รออนุมัติ') continue;
    if(typeC>=0 && String(data[r][typeC]).trim()==='แถม') continue;   // ของแถมไม่นับ
    var shop=String(data[r][shopC]||'').trim(); if(!shop) continue;
    var oid=String(data[r][oidC]||'').trim();
    if(!out[shop] || oid>out[shop]) out[shop]=oid;                    // เก็บ orderId ใหม่สุด
  }
  return out;
}
/* ร้านส่ง (ร้านทำราคาพิเศษ): หาตะกร้าค้าง "รออนุมัติ" ในชีท Order ร้านส่ง ที่ "ชื่อรูท"(วันรอบรถ)=วันนี้
   คืน [{uid, oid, shop}] — uid = คอลัมน์ email (LINE id คนสั่ง) ; ชื่อรูท มากับแถวออเดอร์อยู่แล้ว (คอลัมน์ AK) */
function specialPendingToday_(today){
  var res=[];
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var sh = ss.getSheetByName(SPECIAL_ORDER_SHEET_NAME); if(!sh) return res;
  var headers = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0];
  function col(n){ for(var i=0;i<headers.length;i++){ if(normHead(headers[i])===normHead(n)) return i; } return -1; }
  var uidC=col('email'), routeC=col('ชื่อรูท'), oidC=col('orderId'), stC=col('สถานะอนุมัติ'), typeC=col('รูปแบบ'), shopC=col('ชื่อร้าน');
  if(uidC<0||routeC<0||oidC<0||stC<0) return res;
  var last=sh.getLastRow(); if(last<2) return res;
  var data=sh.getRange(2,1,last-1,headers.length).getValues();
  var best={};   // uid -> orderId ใหม่สุด (ที่ชื่อรูท=วันนี้)
  for(var r=0;r<data.length;r++){
    if(String(data[r][stC]||'').trim()!=='รออนุมัติ') continue;
    if(typeC>=0 && String(data[r][typeC]).trim()==='แถม') continue;
    if(normDay_(data[r][routeC])!==today) continue;
    var uid=String(data[r][uidC]||'').trim(); if(!uid) continue;
    var oid=String(data[r][oidC]||'').trim();
    var shop=shopC>=0?String(data[r][shopC]||'').trim():'';
    if(!best[uid] || oid>best[uid].oid) best[uid]={oid:oid, shop:shop};
  }
  for(var u in best) res.push({uid:u, oid:best[u].oid, shop:best[u].shop});
  return res;
}
function remindUnconfirmedOrders(){
  if(!LINE_TOKEN || LINE_TOKEN.indexOf('PASTE')===0) return;
  var today = thaiWeekday_(); if(!today) return;
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var reg = getSheetByGid(ss, REG_SHEET_GID); if(!reg) return;
  var H = reg.getRange(1,1,1,reg.getLastColumn()).getValues()[0].map(function(h){ return String(h).trim(); });
  var nameC=H.indexOf('ชื่อ / ร้านค้า'), uidC=H.indexOf('User ID'), dayC=H.indexOf('วันจด');
  if(nameC<0||uidC<0||dayC<0) return;          // ไม่มีคอลัมน์ที่ต้องใช้
  var last=reg.getLastRow(); if(last<2) return;
  var rows=reg.getRange(2,1,last-1,reg.getLastColumn()).getValues();
  var pending=pendingByShop_();                 // ชื่อร้าน → orderId ค้าง
  var props=PropertiesService.getScriptProperties();
  for(var i=0;i<rows.length;i++){
    var shop=String(rows[i][nameC]||'').trim();
    var uid=String(rows[i][uidC]||'').trim();
    if(!shop || !uid) continue;
    if(normDay_(rows[i][dayC]) !== today) continue;     // ไม่ใช่วันจดของร้านนี้
    var oid=pending[shop];
    if(!oid) continue;                                  // ไม่มีออเดอร์ค้าง → ไม่เตือน
    var rkey='reminded_'+oid;
    if(props.getProperty(rkey)) continue;               // เตือนออเดอร์นี้ไปแล้ว (ครั้งเดียว)
    pushLineRemind_(uid);
    props.setProperty(rkey,'1');
  }
  // ── ร้านส่ง (ร้านทำราคาพิเศษ): เตือนตาม "ชื่อรูท" (วันรอบรถ) ในชีท Order ร้านส่ง ──
  try { specialPendingToday_(today).forEach(function(s){
    var rk='reminded_'+s.oid; if(props.getProperty(rk)) return;
    pushLineRemind_(s.uid); props.setProperty(rk,'1');
  }); } catch(e){}
}
// Flex น่ารักๆ เตือนลืมกดยืนยัน + ปุ่มเปิดแอป
function pushLineRemind_(uid){
  var LIFF='https://liff.line.me/2010518208-qWNksPcn';
  var bubble = { type:'bubble',
    header:{ type:'box', layout:'vertical', backgroundColor:'#2b6fd0', paddingAll:'16px', contents:[
      { type:'text', text:'🛍️ ลืมกดยืนยันออเดอร์รึเปล่าคะ?', weight:'bold', size:'md', color:'#ffffff', wrap:true } ]},
    body:{ type:'box', layout:'vertical', spacing:'md', paddingAll:'18px', contents:[
      { type:'text', text:'🥺 น้องสินค้าแอบบอกว่า...', size:'sm', weight:'bold', color:'#2b6fd0', wrap:true },
      { type:'text', text:'“พาผมกลับบ้านด้วยได้ไหม~” 🛍️💕', size:'sm', weight:'bold', color:'#3a4663', wrap:true },
      { type:'text', text:'เหมือนจะยังมีสินค้าอยู่ในตะกร้าของคุณลูกค้านะคะ หากลืมกดยืนยันออเดอร์ สามารถกลับมากดได้ทุกเมื่อเลยค่ะ', size:'sm', color:'#3a4663', wrap:true },
      { type:'text', text:'หากต้องการสอบถามเพิ่มเติม แอดมินพร้อมช่วยเสมอนะคะ 😊', size:'xs', color:'#8a94ad', wrap:true }
    ]},
    footer:{ type:'box', layout:'vertical', paddingAll:'12px', contents:[
      { type:'button', style:'primary', color:'#2b6fd0', height:'sm',
        action:{ type:'uri', label:'🛒 เปิดแอป กดยืนยันออเดอร์', uri:LIFF } } ]}
  };
  var msg = { to:uid, messages:[ { type:'flex', altText:'🛍️ ลืมกดยืนยันออเดอร์รึเปล่าคะ? มีสินค้าค้างในตะกร้านะคะ', contents:bubble } ] };
  UrlFetchApp.fetch('https://api.line.me/v2/bot/message/push', {
    method:'post', contentType:'application/json',
    headers:{ Authorization:'Bearer '+LINE_TOKEN },
    payload: JSON.stringify(msg), muteHttpExceptions:true
  });
}

/* ───────── เชื่อม LINE User ID เข้ากับลูกค้าที่ลงทะเบียนด้วยเบอร์แล้ว ─────────
   ร้านเดียวกัน (เบอร์เดียวกัน) มีหลายไลน์ได้:
   - uid ตัวแรก → เก็บที่คอลัมน์ 'User ID' (ไม่เคยทับ)
   - uid ตัวถัดไป → ต่อท้ายคอลัมน์ 'User ID เพิ่ม' (คั่น , กันซ้ำ) — สร้างคอลัมน์ให้อัตโนมัติถ้ายังไม่มี */
function handleLinkUid(d) {
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var sh = getSheetByGid(ss, REG_SHEET_GID);
  if (!sh) return { ok:false, error:'reg sheet not found' };
  var headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function(h){ return String(h).trim(); });
  var phoneCol = headers.indexOf('เบอร์โทรศัพท์'), uidCol = headers.indexOf('User ID');
  var extraCol = headers.indexOf('User ID เพิ่ม');
  if (phoneCol < 0 || uidCol < 0) return { ok:false, error:'columns not found' };
  var uid = String(d.uid || '').trim();
  if (!uid) return { ok:false, error:'no uid' };
  // สร้างคอลัมน์ 'User ID เพิ่ม' อัตโนมัติถ้ายังไม่มี (ต่อท้ายหัวตาราง)
  if (extraCol < 0) { extraCol = headers.length; sh.getRange(1, extraCol + 1).setValue('User ID เพิ่ม'); }
  var last = sh.getLastRow(); if (last < 2) return { ok:false, error:'no data' };
  var width = Math.max(headers.length, extraCol + 1);
  var vals = sh.getRange(2, 1, last - 1, width).getValues();
  var target = String(d.phone || '').replace(/\D/g, '');
  for (var i = 0; i < vals.length; i++) {
    if (String(vals[i][phoneCol]).replace(/\D/g, '') === target) {
      var primary = String(vals[i][uidCol] || '').trim();
      if (!primary) { sh.getRange(i + 2, uidCol + 1).setValue(uid); return { ok:true, linked:'primary' }; }
      if (primary === uid) return { ok:true, linked:'already' };
      var extra = String(vals[i][extraCol] || '');
      var listed = extra.split(/[,\n;]+/).map(function(s){ return s.trim(); }).filter(String);
      if (listed.indexOf(uid) >= 0) return { ok:true, linked:'already' };
      listed.push(uid);
      sh.getRange(i + 2, extraCol + 1).setValue(listed.join(', '));
      return { ok:true, linked:'extra' };
    }
  }
  return { ok:false, error:'phone not found' };
}
function normHead(s){ return String(s).replace(/\s+/g,'').replace(/[​-‍﻿]/g,'').toLowerCase(); }

/* ───────── utils ───────── */
function getSheetByGid(ss, gid) {
  var sheets = ss.getSheets();
  for (var i = 0; i < sheets.length; i++) {
    if (sheets[i].getSheetId() === gid) return sheets[i];
  }
  return null;
}
function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* ═══════════════════════════════════════════════════════════════════
   👥 LINE Webhook — เก็บ User ID ลูกค้าที่ "แอด OA" (follow) + มาร์คคน "บล็อก" (unfollow)
   ───────────────────────────────────────────────────────────────────
   ตั้งค่า: LINE Developers > channel Messaging API ของ OA Rattana_Official
            > ตั้ง Webhook URL = GAS_URL (อันเดียวกับที่ใส่ในแอป) + เปิด "Use webhook" = ON
   เก็บลงแท็บ "ผู้ติดตาม" (สร้างให้อัตโนมัติครั้งแรก) ในสเปรดชีต REG_SPREADSHEET_ID
   ข้อจำกัด:
     - LINE แยก "บล็อก" กับ "ลบเพื่อน" ไม่ได้ → ทั้งคู่ส่ง unfollow เหมือนกัน
     - ตอนถูกบล็อก ดึงชื่อ/รูปไม่ได้แล้ว → ต้องเก็บชื่อไว้ตั้งแต่ตอน follow
     - Apps Script อ่าน HTTP header ไม่ได้ → verify ลายเซ็น X-Line-Signature เป๊ะๆ ไม่ได้
   ═══════════════════════════════════════════════════════════════════ */
var FOLLOWERS_SHEET_NAME = 'ผู้ติดตาม';

// แท็บเก็บผู้ติดตาม (สร้างอัตโนมัติถ้ายังไม่มี) — 9 คอลัมน์
// User ID | ชื่อ | รูป | วันที่แอด | สถานะ | เคยบล็อกล่าสุด | จำนวนครั้งบล็อก | จำนวนครั้งกลับมา | อัปเดตล่าสุด
function getFollowersSheet_(){
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var sh = ss.getSheetByName(FOLLOWERS_SHEET_NAME);
  if(!sh){
    sh = ss.insertSheet(FOLLOWERS_SHEET_NAME);
    sh.appendRow(['User ID','ชื่อโปรไฟล์','รูปโปรไฟล์','วันที่แอด','สถานะ','เคยบล็อกล่าสุด','จำนวนครั้งบล็อก','จำนวนครั้งกลับมา','อัปเดตล่าสุด','ชื่อร้าน']);
    sh.setFrozenRows(1);
    sh.getRange('A:A').setNumberFormat('@');   // กัน User ID เพี้ยน (ขึ้นต้น U + ตัวเลขยาว)
  }
  return sh;
}

// รับ webhook ของ LINE (payload เป็น { destination, events:[...] } — ไม่มี action)
// คืน 200 เปล่าๆ เสมอ (LINE ต้องการ 200 ไม่งั้นจะ retry / ปิด webhook)
function handleLineWebhook(data){
  var didFollow = false;
  try{
    (data.events || []).forEach(function(ev){
      try{
        var uid = ev && ev.source && ev.source.userId;
        if(!uid) return;                         // ไม่ใช่ event ของผู้ใช้ (เช่น group) → ข้าม
        if(ev.type === 'follow')        { onFollow_(uid, ev.timestamp); didFollow = true; }
        else if(ev.type === 'unfollow') onUnfollow_(uid, ev.timestamp);
        else                            onInteract_(uid, ev.timestamp);   // ทักแชท/กดปุ่ม ฯลฯ → เก็บ uid ถ้ายังไม่มี
      }catch(e){}
    });
    if(didFollow) syncFollowerShops();           // จับคู่ชื่อร้านให้ผู้ติดตามใหม่ทันที
  }catch(e){}
  return ContentService.createTextOutput('').setMimeType(ContentService.MimeType.TEXT);
}

// ดึงโปรไฟล์ลูกค้า (ชื่อ+รูป) — ใช้ได้เฉพาะตอน follow (ตอนถูกบล็อกดึงไม่ได้แล้ว)
function fetchLineProfile_(uid){
  if(!LINE_TOKEN || LINE_TOKEN.indexOf('PASTE')===0) return {};   // ยังไม่ใส่ token → ข้าม (เก็บแค่ User ID)
  try{
    var resp = UrlFetchApp.fetch('https://api.line.me/v2/bot/profile/'+encodeURIComponent(uid), {
      method:'get', headers:{ Authorization:'Bearer '+LINE_TOKEN }, muteHttpExceptions:true
    });
    if(resp.getResponseCode()!==200) return {};
    var p = JSON.parse(resp.getContentText());
    return { name:p.displayName||'', pic:p.pictureUrl||'' };
  }catch(e){ return {}; }
}

// timestamp (ms) ของ event → ข้อความวันเวลาไทย
function tsToStr_(ts){
  var d = ts ? new Date(Number(ts)) : new Date();
  return Utilities.formatDate(d,'Asia/Bangkok','dd/MM/yyyy HH:mm');
}

// หาแถวของ uid ในแท็บผู้ติดตาม (คืนเลขแถวจริง, -1 ถ้าไม่เจอ)
function findFollowerRow_(sh, uid){
  var last = sh.getLastRow(); if(last<2) return -1;
  var col = sh.getRange(2,1,last-1,1).getValues();
  var t = String(uid).trim();
  for(var i=0;i<col.length;i++){ if(String(col[i][0]).trim()===t) return i+2; }
  return -1;
}

// คนแอดเพื่อนใหม่ / ปลดบล็อก / กลับมาแอด → follow event
//   - แถวใหม่ : เก็บ User ID + ชื่อ/รูป + วันที่แอด (ตัวนับเริ่ม 0)
//   - แถวเดิม : สถานะ→เป็นเพื่อน, "เคยบล็อกล่าสุด" คงไว้ (ไม่ล้าง), +1 จำนวนครั้งกลับมา (ถ้าก่อนหน้าบล็อกอยู่)
function onFollow_(uid, ts){
  var lock = LockService.getScriptLock();
  try{ lock.waitLock(15000); }catch(e){}
  try{
    var sh   = getFollowersSheet_();
    var prof = fetchLineProfile_(uid);
    var when = tsToStr_(ts);
    var row  = findFollowerRow_(sh, uid);
    if(row < 0){
      sh.appendRow([ uid, prof.name||'', prof.pic||'', when, 'เป็นเพื่อน', '', 0, 0, when ]);
      var lr = sh.getLastRow(); sh.getRange(lr,1).setNumberFormat('@').setValue(uid);
    } else {
      var prevStatus = String(sh.getRange(row,5).getValue()||'').trim();
      sh.getRange(row,5).setValue('เป็นเพื่อน');                 // สถานะ → เป็นเพื่อน
      // ถ้า "วันที่แอด" ว่าง (แถวนี้เคยถูกสร้างจาก unfollow ของเพื่อนเก่า) → เติมวันที่ที่เห็นเป็นเพื่อนครั้งนี้
      if(!String(sh.getRange(row,4).getValue()||'').trim()) sh.getRange(row,4).setValue(when);
      // คอลัมน์ 6 "เคยบล็อกล่าสุด" — ไม่ล้าง เก็บประวัติไว้ตลอด
      if(prevStatus === 'บล็อก/ลบเพื่อน'){                        // กลับมาจริง (กันนับซ้ำถ้า follow ยิงซ้ำ)
        var back = Number(sh.getRange(row,8).getValue())||0;
        sh.getRange(row,8).setValue(back+1);                      // +1 จำนวนครั้งกลับมา
      }
      sh.getRange(row,9).setValue(when);                          // อัปเดตล่าสุด
      if(prof.name) sh.getRange(row,2).setValue(prof.name);
      if(prof.pic)  sh.getRange(row,3).setValue(prof.pic);
    }
  } finally { try{ lock.releaseLock(); }catch(e){} }
}

// คนบล็อก/ลบเพื่อน → unfollow event (ดึงชื่อไม่ได้แล้ว ใช้ User ID จับคู่แถวเดิม)
//   - สถานะ→บล็อก, อัปเดต "เคยบล็อกล่าสุด", +1 จำนวนครั้งบล็อก (กันนับซ้ำถ้า unfollow ยิงซ้ำ)
function onUnfollow_(uid, ts){
  var lock = LockService.getScriptLock();
  try{ lock.waitLock(15000); }catch(e){}
  try{
    var sh   = getFollowersSheet_();
    var when = tsToStr_(ts);
    var row  = findFollowerRow_(sh, uid);
    if(row < 0){
      // ไม่เคยอยู่ในชีท (แอดมาก่อนติดตั้ง webhook) → เพิ่มแถวพร้อมสถานะบล็อก + นับ 1
      sh.appendRow([ uid, '', '', '', 'บล็อก/ลบเพื่อน', when, 1, 0, when ]);
      var lr = sh.getLastRow(); sh.getRange(lr,1).setNumberFormat('@').setValue(uid);
    } else {
      var prevStatus = String(sh.getRange(row,5).getValue()||'').trim();
      sh.getRange(row,5).setValue('บล็อก/ลบเพื่อน');             // สถานะ
      sh.getRange(row,6).setValue(when);                          // เคยบล็อกล่าสุด (เก็บไว้ตลอด)
      if(prevStatus !== 'บล็อก/ลบเพื่อน'){                        // กันนับซ้ำ
        var cnt = Number(sh.getRange(row,7).getValue())||0;
        sh.getRange(row,7).setValue(cnt+1);                       // +1 จำนวนครั้งบล็อก
      }
      sh.getRange(row,9).setValue(when);                          // อัปเดตล่าสุด
    }
  } finally { try{ lock.releaseLock(); }catch(e){} }
}

// คนทักแชท/กดปุ่ม (message/postback ฯลฯ) → เก็บ uid ถ้ายังไม่มีในชีท (เว้นวันที่แอดได้ — แค่เก็บ uid+ชื่อ)
function onInteract_(uid, ts){
  var lock = LockService.getScriptLock();
  try{ lock.waitLock(15000); }catch(e){}
  try{
    var sh   = getFollowersSheet_();
    var when = tsToStr_(ts);
    var row  = findFollowerRow_(sh, uid);
    if(row < 0){
      var prof = fetchLineProfile_(uid);
      // วันที่แอด (คอลัมน์ 4) เว้นว่าง — ไม่รู้วันแอดจริง รู้แค่ว่าเป็นเพื่อน/ทักแชท
      sh.appendRow([ uid, prof.name||'', prof.pic||'', '', 'เป็นเพื่อน', '', 0, 0, when, '' ]);
      var lr = sh.getLastRow(); sh.getRange(lr,1).setNumberFormat('@').setValue(uid);
    } else {
      sh.getRange(row,9).setValue(when);                          // อัปเดตล่าสุด (= active ล่าสุด)
      // เติมชื่อ/รูป ถ้าแถวเดิมยังว่าง (เช่นแถวที่เคยถูกสร้างจากตอนบล็อก)
      var hasName = String(sh.getRange(row,2).getValue()||'').trim();
      var hasPic  = String(sh.getRange(row,3).getValue()||'').trim();
      if(!hasName || !hasPic){
        var p = fetchLineProfile_(uid);
        if(p.name && !hasName) sh.getRange(row,2).setValue(p.name);
        if(p.pic  && !hasPic)  sh.getRange(row,3).setValue(p.pic);
      }
    }
  } finally { try{ lock.releaseLock(); }catch(e){} }
}

/* ── ทดสอบในเครื่อง: Run ตามลำดับ testFollow → testBlock → testFollow → testBlock
   จะเห็นตัวนับ "จำนวนครั้งบล็อก" และ "จำนวนครั้งกลับมา" เพิ่มขึ้นในแท็บ "ผู้ติดตาม" ── */
function testFollow(){
  onFollow_('Utest0000000000000000000000000001', new Date().getTime());
  Logger.log('follow ทดสอบแล้ว — ไปดูแท็บ "ผู้ติดตาม"');
}
function testBlock(){
  onUnfollow_('Utest0000000000000000000000000001', new Date().getTime());
  Logger.log('block ทดสอบแล้ว — ไปดูแท็บ "ผู้ติดตาม"');
}

/* ═══════════════════════════════════════════════════════════════════
   🔗 จับคู่ผู้ติดตาม → ชื่อร้าน (คอลัมน์ J) จากชีทลงทะเบียน
   uid ของผู้ติดตาม ไปหาในชีทลงทะเบียนทั้ง "User ID" และ "User ID เพิ่ม"
   เจอแล้วเอา "ชื่อ / ร้านค้า" มาใส่ → ไลน์หลายตัวของร้านเดียวกันได้ชื่อร้านเดียวกัน
   ทำงานอัตโนมัติเมื่อ: มีคนแอดใหม่ / ลงทะเบียน / และ trigger ทุก 10 นาที (setupFollowerSyncTrigger)
   ═══════════════════════════════════════════════════════════════════ */
var FOLLOWER_SHOP_COL = 10;   // คอลัมน์ J

// map: uid → ชื่อร้าน (รวม User ID + User ID เพิ่ม จากชีทลงทะเบียน)
function buildUidToShopMap_(){
  var map = {};
  try{
    var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
    var sh = getSheetByGid(ss, REG_SHEET_GID);
    if(!sh) return map;
    var H = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0].map(function(h){ return String(h).trim(); });
    var nameC = H.indexOf('ชื่อ / ร้านค้า'), uidC = H.indexOf('User ID'), extraC = H.indexOf('User ID เพิ่ม');
    if(nameC<0 || uidC<0) return map;
    var last = sh.getLastRow(); if(last<2) return map;
    var vals = sh.getRange(2,1,last-1,sh.getLastColumn()).getValues();
    for(var i=0;i<vals.length;i++){
      var shop = String(vals[i][nameC]||'').trim(); if(!shop) continue;
      var u = String(vals[i][uidC]||'').trim(); if(u && !map[u]) map[u]=shop;
      if(extraC>=0){
        String(vals[i][extraC]||'').split(/[,\n;]+/).forEach(function(s){ s=s.trim(); if(s && !map[s]) map[s]=shop; });
      }
    }
  }catch(e){}
  // รวมร้านทำราคาพิเศษ: uid (คอลัมน์ User ID) → ชื่อร้าน — ตัวตนหลัก (ไม่มี N) ชนะก่อน
  try{
    var ssp = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
    var shp = getSheetByGid(ssp, SPECIAL_SHEET_GID);
    if(shp){
      var SH = shp.getRange(1,1,1,shp.getLastColumn()).getValues()[0].map(function(h){ return String(h).trim(); });
      var nC = SH.indexOf('ชื่อร้าน'), uC = SH.indexOf('User ID'), invC = SH.indexOf('ใบกำกับ');
      var slast = shp.getLastRow();
      if(nC>=0 && uC>=0 && slast>=2){
        var sv = shp.getRange(2,1,slast-1,shp.getLastColumn()).getValues();
        for(var pass=0; pass<2; pass++){           // pass 0 = ตัวตนหลัก, pass 1 = ตัว N (fallback)
          for(var s=0;s<sv.length;s++){
            var isN = invC>=0 && String(sv[s][invC]||'').trim().toUpperCase()==='N';
            if((pass===0)===isN) continue;
            var su = String(sv[s][uC]||'').trim(), sn = String(sv[s][nC]||'').trim();
            if(su && sn && !map[su]) map[su]=sn;
          }
        }
      }
    }
  }catch(e){}
  return map;
}

// เติม "ชื่อร้าน" คอลัมน์ J ให้ทุกแถวในแท็บผู้ติดตาม (ไม่มี "_" ท้ายชื่อ → เรียกจาก trigger / Run มือได้)
function syncFollowerShops(){
  var lock = LockService.getScriptLock();
  try{ lock.waitLock(20000); }catch(e){}
  try{
    var sh = getFollowersSheet_();
    var last = sh.getLastRow(); if(last<2) return;
    if(String(sh.getRange(1,FOLLOWER_SHOP_COL).getValue()||'').trim()!=='ชื่อร้าน')
      sh.getRange(1,FOLLOWER_SHOP_COL).setValue('ชื่อร้าน');     // ใส่หัวคอลัมน์ J ถ้ายังไม่มี
    var map  = buildUidToShopMap_();
    var uids = sh.getRange(2,1,last-1,1).getValues();
    var cur  = sh.getRange(2,FOLLOWER_SHOP_COL,last-1,1).getValues();
    var out  = [], changed = false;
    for(var i=0;i<uids.length;i++){
      var uid  = String(uids[i][0]||'').trim();
      var shop = map[uid] || '';
      var val  = shop ? shop : String(cur[i][0]||'');          // เจอ→ทับด้วยชื่อร้านจริง, ไม่เจอ→คงค่าเดิม
      out.push([val]);
      if(val!==String(cur[i][0]||'')) changed=true;
    }
    if(changed) sh.getRange(2,FOLLOWER_SHOP_COL,out.length,1).setValues(out);
  } finally { try{ lock.releaseLock(); }catch(e){} }
}

// ตั้ง trigger ให้ sync ชื่อร้านทุก 10 นาที (เผื่อกรณีลงทะเบียน/ลิงก์ uid ทีหลัง) — Run ครั้งเดียว
function setupFollowerSyncTrigger(){
  ScriptApp.getProjectTriggers().forEach(function(t){ if(t.getHandlerFunction()==='syncFollowerShops') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('syncFollowerShops').timeBased().everyMinutes(10).create();
  return 'ตั้ง sync ชื่อร้านทุก 10 นาทีแล้ว';
}

/* ═══════════════════════════════════════════════════════════════════
   📥 นำเข้า "เพื่อนเก่าทั้งหมด" (รวมคนที่ไม่เคยทัก) — Run ครั้งเดียว
   ใช้ LINE API /v2/bot/followers/ids → ได้เฉพาะบัญชี OA "Verified / Premium"
   ถ้าบัญชีไม่ผ่านเงื่อนไข จะขึ้น HTTP error ใน log (ดู View > Logs)
   *รายชื่อเยอะ อาจเกิน 6 นาทีแล้วหยุด → Run ซ้ำได้ (ข้ามคนที่นำเข้าแล้ว ทำต่อจากเดิม)
   ═══════════════════════════════════════════════════════════════════ */
function importAllFollowers(){
  if(!LINE_TOKEN || LINE_TOKEN.indexOf('PASTE')===0){ Logger.log('ยังไม่ใส่ LINE_TOKEN'); return; }
  var sh = getFollowersSheet_();
  var existing = {};
  var last = sh.getLastRow();
  if(last>=2){ sh.getRange(2,1,last-1,1).getValues().forEach(function(r){ var u=String(r[0]||'').trim(); if(u) existing[u]=1; }); }
  var base = 'https://api.line.me/v2/bot/followers/ids?limit=1000';
  var url = base, added = 0, pages = 0;
  while(url && pages < 50){
    var resp = UrlFetchApp.fetch(url, { method:'get', headers:{ Authorization:'Bearer '+LINE_TOKEN }, muteHttpExceptions:true });
    var code = resp.getResponseCode();
    if(code !== 200){
      Logger.log('❌ ดึงรายชื่อไม่ได้ HTTP '+code+' : '+resp.getContentText());
      Logger.log('   ส่วนใหญ่แปลว่าบัญชี OA ยังไม่ Verified/Premium → ใช้ followers/ids ไม่ได้');
      return;
    }
    var data = JSON.parse(resp.getContentText());
    (data.userIds||[]).forEach(function(uid){
      if(existing[uid]) return;
      existing[uid] = 1;
      var prof = fetchLineProfile_(uid);
      sh.appendRow([ uid, prof.name||'', prof.pic||'', '', 'เป็นเพื่อน', '', 0, 0, '', '' ]);   // วันที่แอดเว้นว่าง
      var lr = sh.getLastRow(); sh.getRange(lr,1).setNumberFormat('@').setValue(uid);
      added++;
    });
    url = data.next ? (base + '&start=' + encodeURIComponent(data.next)) : '';
    pages++;
  }
  try{ syncFollowerShops(); }catch(e){}
  Logger.log('✅ นำเข้าเพื่อนเก่าเพิ่ม '+added+' คน');
}
