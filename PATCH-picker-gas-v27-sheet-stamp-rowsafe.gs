/*** ════════════════════════════════════════════════════════════════════════
 *  PATCH .gs v27 — "สแตมป์จัดแล้ว ไปลงผิดแถวในชีท Order"  (24/09/2026)
 *  วางในโปรเจกต์ Apps Script ของ **แอปจัดของ** (ผูกกับชีท 1_EXR_c5qYkjILICpYyOfB48vz_CQGuQ5hjlfze84Y0g)
 *  ไม่ใช่หลังบ้าน Sales App
 *
 *  🐛 บั๊คเดิม (gas-v26)
 *  markDoneOrderSheet / syncSheetFromSb ทำงาน 2 จังหวะ:
 *      1) อ่านคอลัมน์ lineId ทั้งชีท → จำไว้ว่า lineId นี้อยู่แถวที่เท่าไร
 *      2) ค่อยวนเขียน สถานะจัด/แอดมินจัด/วันสั่งจัด/เวลาสั่งจัด ตามเลขแถวที่จำไว้
 *  ระหว่างจังหวะ 1 กับ 2 (หรือข้ามรอบ ถ้าเก็บเลขแถวไว้ใช้ซ้ำ) มีงาน "ย้ายแถวเก่าเข้าไฟล์เก็บถาวร"
 *  ลบแถวออกจากชีท Order → แถวที่อยู่ด้านล่าง **เลื่อนขึ้นทั้งหมด**
 *  เลขแถวที่จำไว้เลยชี้ไปที่บิลอื่น (บิลใหม่ที่ช่องสถานะจัดยังว่าง) → ผ่านเงื่อนไข
 *  "เขียนเฉพาะแถวที่ว่าง" พอดี = บิลที่ยังไม่ได้ดึงไปจัด ขึ้นว่า "จัดแล้ว"
 *  วัดของจริง 23-24/09/2026: 9 บิล 110 บรรทัด ชีทบอกจัดแล้ว ทั้งที่ Supabase ว่าง
 *  (Supabase = ของจริง แอปจัดของตัดสินใจจากตรงนั้น ชีทเป็นสำเนาไว้ให้คนกรองดู)
 *
 *  ✅ วิธีแก้ในแพตช์นี้ (กฎเหล็ก 4 ข้อ)
 *    1. หาแถวใหม่ "ในล็อกเดียวกับที่เขียน" เสมอ — ห้ามใช้เลขแถวที่หาไว้ก่อนหน้า/ข้ามรอบ
 *    2. ก่อนเขียนทุกแถว อ่าน lineId ของแถวนั้นซ้ำจากสแนปช็อตเดียวกัน ถ้าไม่ตรง = ข้าม
 *    3. เขียนทีละแถว เฉพาะ 4 คอลัมน์ ที่ยืนยัน lineId แล้ว (setValues แถวเดียว)
 *    4. หลังเขียนเสร็จ อ่านกลับมาตรวจ (verify) ถ้าไม่ตรง = คืนค่า mismatch ให้แอปฟ้อง
 *  + ทุกคอลัมน์หาด้วย "ชื่อหัวคอลัมน์" ไม่ใช่เลขคอลัมน์ตายตัว (ชีทเคยขยับคอลัมน์มาแล้ว)
 *  + action ใหม่ auditSheetStamps / fixSheetStamps = ตรวจ/ล้างสแตมป์ผีที่ค้างอยู่
 *
 *  📌 วิธีติดตั้ง
 *    1) เปิดชีท 1_EXR… → ส่วนขยาย → Apps Script
 *    2) วางไฟล์นี้เป็นไฟล์ใหม่ (เช่น sheetStampV27.gs) — ไม่ต้องลบโค้ดเดิม
 *    3) ในไฟล์เดิม ที่ doPost ตรงจุดแยก action ให้ชี้ 2 action เดิมมาที่ตัวใหม่:
 *         if(action==='markDoneOrderSheet') return pkOut_(pk27_markDoneOrderSheet(data));
 *         if(action==='syncSheetFromSb')    return pkOut_(pk27_syncSheetFromSb(data));
 *         if(action==='auditSheetStamps')   return pkOut_(pk27_auditStamps(data,false));
 *         if(action==='fixSheetStamps')     return pkOut_(pk27_auditStamps(data,true));
 *       (pkOut_ = ตัวห่อ JSON เดิมของไฟล์ — ถ้าชื่ออื่น ใช้ของเดิมได้เลย)
 *    4) ใส่ค่า SB_URL / SB_KEY ให้ตรงกับที่ไฟล์เดิมใช้ (ด้านล่างนี้อ่านจาก Script Properties ก่อน)
 *    5) 💾 Save → Deploy → Manage deployments → ✏️ → New version → Deploy
 *    6) กลับไปที่แอป Pre-order Picker เปลี่ยน SHEET_STAMP_ON = true (ตอนนี้ปิดไว้กันสแตมป์ผีเพิ่ม)
 * ════════════════════════════════════════════════════════════════════════ ***/

var PK27_ORDER_SHEET_ID = '1dAxF4Mz-zhJIVbuJ_Ql126gt08qvVS1wndJD50pqCZI';   // Sales App backend
var PK27_ORDER_TAB      = 'Order';
var PK27_LOCK_MS        = 120000;

/* ── หาเลขคอลัมน์จาก "ชื่อหัวคอลัมน์" (1-based) ─────────────────────────── */
function pk27_cols_(sh){
  var head = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0];
  var map = {};
  for (var i=0;i<head.length;i++){
    var k = String(head[i]||'').replace(/\s+/g,'');
    if (k && map[k]===undefined) map[k] = i+1;
  }
  var c = {
    date : map['วัน'], time : map['เวลา'], store: map['ชื่อร้าน'], sm: map['รหัสเซลล์'],
    line : map['lineId'], bill: map['billId'],
    done : map['สถานะจัด'], by: map['แอดมินจัด'], dd: map['วันสั่งจัด'], dt: map['เวลาสั่งจัด']
  };
  if (!c.line || !c.done || !c.by || !c.dd || !c.dt)
    throw new Error('ชีท Order ไม่มีหัวคอลัมน์ที่ต้องใช้ (lineId/สถานะจัด/แอดมินจัด/วันสั่งจัด/เวลาสั่งจัด)');
  if (c.by!==c.done+1 || c.dd!==c.done+2 || c.dt!==c.done+3)
    throw new Error('คอลัมน์ 4 ช่องไม่ได้เรียงติดกันแล้ว — ต้องแก้แพตช์ก่อนใช้');
  return c;
}

/* ── สแนปช็อต "สด" ของชีท: lineId + 4 คอลัมน์สถานะ (อ่านครั้งเดียว ใช้ทั้งรอบเขียน) ─ */
function pk27_snap_(sh, c){
  var last = sh.getLastRow();
  if (last < 2) return {last:last, c:c, line:[], st:[], idx:{}};
  var line = sh.getRange(2, c.line, last-1, 1).getValues();            // [[lineId],…]
  var st   = sh.getRange(2, c.done, last-1, 4).getValues();            // [[สถานะ,แอดมิน,วัน,เวลา],…]
  var idx  = {};
  for (var i=0;i<line.length;i++){
    var k = String(line[i][0]||'').trim();
    if (k && idx[k]===undefined) idx[k] = i+2;                         // เลขแถวจริงในชีท
  }
  return {last:last, c:c, line:line, st:st, idx:idx};
}

/* ── เขียน 1 แถว หลัง "ยืนยัน lineId ของแถวนั้นซ้ำ" ทันทีก่อนเขียน ───────── */
function pk27_writeRow_(sh, snap, row, lineId, vals, onlyIfEmpty){
  var c = snap.c;
  var cur = String(sh.getRange(row, c.line).getValue()||'').trim();     // ← อ่านสดจากชีท ไม่ใช้ค่าที่จำไว้
  if (cur !== String(lineId).trim()) return 'moved';                    // แถวขยับแล้ว = ห้ามเขียน
  if (onlyIfEmpty){
    var now = sh.getRange(row, c.done, 1, 4).getValues()[0];
    if (String(now[0]||'').trim()) return 'already';
  }
  sh.getRange(row, c.done, 1, 4).setValues([vals]);
  return 'ok';
}

/* ════════ 1) markDoneOrderSheet — เขียนสถานะจัดจาก lineId ที่แอปส่งมา ════════ */
function pk27_markDoneOrderSheet(data){
  var ids = (data && data.lineIds) || [];
  var by  = String((data && data.by) || '');
  if (!ids.length) return {ok:true, rows:0, want:0, already:0, moved:0, missing:[]};

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(PK27_LOCK_MS)) return {ok:false, error:'busy'};
  try{
    var sh = SpreadsheetApp.openById(PK27_ORDER_SHEET_ID).getSheetByName(PK27_ORDER_TAB);
    var c  = pk27_cols_(sh);
    var snap = pk27_snap_(sh, c);                                       // ← หาแถว "ในล็อกนี้" เท่านั้น
    var tz = Session.getScriptTimeZone() || 'Asia/Bangkok';
    var d  = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
    var t  = Utilities.formatDate(new Date(), tz, 'HH:mm');
    var out = {ok:true, rows:0, want:ids.length, already:0, moved:0, missing:[], verifyFail:0};

    for (var i=0;i<ids.length;i++){
      var id  = String(ids[i]||'').trim(); if(!id) continue;
      var row = snap.idx[id];
      if (!row){ if(out.missing.length<30) out.missing.push(id); continue; }
      var r = pk27_writeRow_(sh, snap, row, id, ['จัดแล้ว', by, d, t], true);
      if (r==='ok') out.rows++; else if (r==='already') out.already++; else out.moved++;
    }
    SpreadsheetApp.flush();

    /* ── verify: อ่านกลับมาตรวจว่าลงถูก lineId จริง ── */
    var snap2 = pk27_snap_(sh, c);
    for (var j=0;j<ids.length;j++){
      var id2 = String(ids[j]||'').trim(); if(!id2) continue;
      var r2 = snap2.idx[id2]; if(!r2) continue;
      var v = snap2.st[r2-2];
      if (!String(v[0]||'').trim()) out.verifyFail++;
    }
    return out;
  } catch(e){ return {ok:false, error:String(e)}; }
  finally { lock.releaseLock(); }
}

/* ════════ 2) syncSheetFromSb — เติมชีทจาก Supabase (ของจริง) ════════
 *  ต่างจากเดิม: หาแถวใหม่ในล็อกเดียวกับที่เขียน + ยืนยัน lineId ทุกแถวก่อนเขียน    */
function pk27_syncSheetFromSb(data){
  var from = String((data&&data.from)||''), to = String((data&&data.to)||'');
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(PK27_LOCK_MS)) return {ok:false, error:'busy'};
  try{
    var sb = pk27_sbRows_(from, to);                                    // [{line_id,picking_status,picking_admin,picking_date,picking_time}]
    var sh = SpreadsheetApp.openById(PK27_ORDER_SHEET_ID).getSheetByName(PK27_ORDER_TAB);
    var c  = pk27_cols_(sh);
    var snap = pk27_snap_(sh, c);
    var wrote=0, moved=0, already=0, miss=0;
    for (var i=0;i<sb.length;i++){
      var r = sb[i];
      if (!r.picking_status) continue;
      var id = String(r.line_id||'').trim(); if(!id) continue;
      var row = snap.idx[id]; if(!row){ miss++; continue; }
      var res = pk27_writeRow_(sh, snap, row, id,
        [r.picking_status, r.picking_admin||'', r.picking_date||'', r.picking_time||''], true);
      if (res==='ok') wrote++; else if (res==='already') already++; else moved++;
    }
    SpreadsheetApp.flush();
    return {ok:true, wrote:wrote, already:already, moved:moved, missing:miss, n:sb.length};
  } catch(e){ return {ok:false, error:String(e)}; }
  finally { lock.releaseLock(); }
}

/* ════════ 3) audit / fix — ตรวจ & ล้าง "สแตมป์ผี" ที่ค้างอยู่ ════════
 *  ghost = ชีทบอกจัดแล้ว แต่ Supabase ไม่มีสถานะ  → ล้าง 4 ช่องทิ้ง
 *  wrong = ชีทมีสถานะ แต่ แอดมิน/วัน/เวลา ไม่ตรง Supabase → เขียนทับให้ตรง          */
function pk27_auditStamps(data, doFix){
  var from = String((data&&data.from)||''), to = String((data&&data.to)||'');
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(PK27_LOCK_MS)) return {ok:false, error:'busy'};
  try{
    var sb = pk27_sbRows_(from, to), map = {};
    for (var i=0;i<sb.length;i++) map[String(sb[i].line_id||'').trim()] = sb[i];
    var sh = SpreadsheetApp.openById(PK27_ORDER_SHEET_ID).getSheetByName(PK27_ORDER_TAB);
    var c  = pk27_cols_(sh);
    var snap = pk27_snap_(sh, c);
    var ghosts=[], wrong=[], cleared=0, fixed=0;
    for (var k=0;k<snap.line.length;k++){
      var id = String(snap.line[k][0]||'').trim(); if(!id) continue;
      var v  = snap.st[k];
      var has = !!String(v[0]||'').trim();
      var s = map[id]; if (!s) continue;                                 // นอกช่วงวันที่ขอมา = ไม่ตัดสิน
      var sbHas = !!String(s.picking_status||'').trim();
      if (has && !sbHas){
        ghosts.push({row:k+2, lineId:id});
        if (doFix && pk27_writeRow_(sh, snap, k+2, id, ['','','',''], false)==='ok') cleared++;
      } else if (has && sbHas){
        var same = String(v[1]||'')===String(s.picking_admin||'')
                && String(v[2]||'').slice(0,10)===String(s.picking_date||'').slice(0,10);
        if (!same){
          wrong.push({row:k+2, lineId:id});
          if (doFix && pk27_writeRow_(sh, snap, k+2, id,
              [s.picking_status, s.picking_admin||'', s.picking_date||'', s.picking_time||''], false)==='ok') fixed++;
        }
      }
    }
    SpreadsheetApp.flush();
    return {ok:true, ghosts:ghosts.length, wrong:wrong.length, cleared:cleared, fixed:fixed,
            sample:ghosts.slice(0,30)};
  } catch(e){ return {ok:false, error:String(e)}; }
  finally { lock.releaseLock(); }
}

/* ── อ่าน sales_orders จาก Supabase (ใช้ค่าเดิมของไฟล์หลัก ถ้ามี) ───────────── */
function pk27_sbConf_(){
  var P = PropertiesService.getScriptProperties();
  var url = P.getProperty('SB_URL') || (typeof SB_URL!=='undefined' ? SB_URL : '');
  var key = P.getProperty('SB_KEY') || P.getProperty('SB_SERVICE_KEY') || (typeof SB_KEY!=='undefined' ? SB_KEY : '');
  if (!url || !key) throw new Error('ยังไม่ได้ตั้ง SB_URL / SB_KEY (Script Properties)');
  return {url:url.replace(/\/+$/,''), key:key};
}
function pk27_sbRows_(from, to){
  var cf = pk27_sbConf_(), out = [], step = 1000;
  var sel = 'line_id,picking_status,picking_admin,picking_date,picking_time,order_date';
  var q = cf.url + '/rest/v1/sales_orders?select=' + encodeURIComponent(sel);
  if (from) q += '&order_date=gte.' + encodeURIComponent(from);
  if (to)   q += '&order_date=lte.' + encodeURIComponent(to + ' 23:59:59');
  for (var off=0; off<50000; off+=step){
    var res = UrlFetchApp.fetch(q, {muteHttpExceptions:true, headers:{
      apikey:cf.key, Authorization:'Bearer '+cf.key, Range:off+'-'+(off+step-1), Prefer:'count=none'}});
    if (res.getResponseCode() >= 300) throw new Error('Supabase '+res.getResponseCode()+' '+res.getContentText().slice(0,180));
    var part = JSON.parse(res.getContentText()||'[]');
    out = out.concat(part);
    if (part.length < step) break;
  }
  return out;
}

/* ── ตัวช่วยรันมือจากเอดิเตอร์ (ดูผลใน Execution log) ───────────────────── */
function pk27_testAudit(){
  Logger.log(JSON.stringify(pk27_auditStamps({from:'2026-09-20', to:'2026-09-25'}, false)));
}
function pk27_runFix(){
  Logger.log(JSON.stringify(pk27_auditStamps({from:'2026-09-20', to:'2026-09-25'}, true)));
}
