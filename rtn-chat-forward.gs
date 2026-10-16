/****************************************************************
 * 🔗 เชื่อมกับ "ระบบแชท RTN" 2 ทาง — ตั้งค่าจากเมนู 🔌 ตั้งค่าแอป ทั้งคู่ (ไม่มีอะไรฝังในโค้ด)
 *    ① 📨 ขาเข้า  = webhook ที่ลูกค้าทักมา  → forwardToRTN_   (ล่างสุดของหัวนี้)
 *    ② 💳 ขาออก  = การ์ดสรุปออเดอร์ที่เราส่ง → sendCardToRTN_ (ท้ายไฟล์ · v2.47)
 *
 * 📨 ส่งต่อ webhook ของ LINE OA "Rattana Official" ให้ระบบแชทของทีม RTN
 *    (Surat สั่ง 24/09/2026 · เอกสารจากทีมปลายทาง = WEBHOOK-FORWARD-SECRET-RPBSALE.local.txt)
 *
 * ทำอะไร: เวลามีคนทักแชท/แอด OA/บล็อก LINE จะยิง webhook มาที่ /exec ของเราเหมือนเดิม
 *         โค้ดนี้ "ส่งสำเนาก้อนเดิม" ต่อไปให้ระบบแชทของทีม RTN ด้วย 1 ครั้ง
 *
 * กติกาที่ตั้งไว้ (ต่างจากตัวอย่างที่ทีมปลายทางส่งมา แต่จำเป็น):
 *   1. ส่งเฉพาะก้อนที่ LINE ส่งมาจริง (มี "events") เท่านั้น
 *      — /exec ตัวเดียวกันนี้รับ POST ของแอป ROO ด้วย (ออเดอร์ / ลงทะเบียน / PDPA = ข้อมูลลูกค้า)
 *        ถ้าเรียก forward ไว้บรรทัดแรกของ doPost ตามตัวอย่าง = ออเดอร์ทุกใบถูกส่งออกนอกระบบไปด้วย
 *   2. ลิงก์ปลายทาง "มีกุญแจอยู่ในตัว = ความลับ" → เก็บใน Script Properties คีย์ RTN_FORWARD_URL
 *      ไม่เขียนลงโค้ด เพราะสคริปต์ชุดนี้มีสำเนา redact อยู่ใน git
 *   3. ยิงแบบ muteHttpExceptions + try/catch → ปลายทางล่ม/ช้า ไม่กระทบการเก็บผู้ติดตาม
 *      และไม่กระทบการตอบ 200 ให้ LINE
 *   4. ฝั่ง LINE ไม่ต้องแก้อะไร webhook ยังชี้มาที่ /exec ของเราเหมือนเดิม
 *
 * เปิดใช้:  เมนู 🔌 ตั้งค่าแอป → 📨 ตั้งลิงก์ส่งต่อแชทไลน์ (RTN Chat Hub) → วางลิงก์ → OK
 * ปิดใช้:   เมนูเดิม พิมพ์ off  (หรือให้ทีม RTN ลบกุญแจ ลิงก์จะตายทันที)
 * ตรวจ:     เมนูเดิมจะยิง "ก้อนเปล่า" ทดสอบให้ 1 ครั้ง แล้วโชว์สถานะที่ปลายทางตอบ (200 = ใช้ได้)
 ****************************************************************/
var RTN_FORWARD_PROP = 'RTN_FORWARD_URL';

function rtnForwardUrl_() {
  try { return String(PropertiesService.getScriptProperties().getProperty(RTN_FORWARD_PROP) || '').trim(); }
  catch (e) { return ''; }
}

/* เรียกจาก doPost เฉพาะสาขา LINE webhook (ดูบรรทัด if (Array.isArray(data.events)) …) */
function forwardToRTN_(e) {
  try {
    var url = rtnForwardUrl_();
    if (url.indexOf('https://') !== 0) return;                      // ยังไม่ได้ตั้งลิงก์ = ไม่ส่ง
    var body = e && e.postData && e.postData.contents;
    if (!body || body.indexOf('"events"') < 0) return;              // ไม่ใช่ก้อนของ LINE = ไม่ส่งออก
    UrlFetchApp.fetch(url, {
      method: 'post', contentType: 'application/json',
      payload: body,                                                // ก้อนเดิมที่ LINE ส่งมา ไม่แปลง ไม่เซ็นเพิ่ม
      muteHttpExceptions: true
    });
  } catch (err) { Logger.log('[forwardRTN] ' + err); }
}

/* ▶ เมนู: ตั้ง / เปลี่ยน / ปิด ลิงก์ส่งต่อ + ทดสอบยิงก้อนเปล่าให้ดูสถานะทันที */
function setupRtnForward() {
  var ui = SpreadsheetApp.getUi(), props = PropertiesService.getScriptProperties(), cur = rtnForwardUrl_();
  var res = ui.prompt('📨 ส่งต่อแชทไลน์ให้ระบบแชท RTN',
    (cur ? 'ตอนนี้ตั้งไว้แล้ว : ' + cur.slice(0, 55) + '…\n\n' : 'ยังไม่ได้ตั้ง\n\n') +
    'วางลิงก์ที่ทีม RTN ให้มา แล้วกด OK\n(พิมพ์  off  = ปิดการส่งต่อ)', ui.ButtonSet.OK_CANCEL);
  if (res.getSelectedButton() !== ui.Button.OK) return;
  var v = String(res.getResponseText() || '').trim();
  if (!v || v.toLowerCase() === 'off') {
    props.deleteProperty(RTN_FORWARD_PROP);
    ui.alert('ปิดการส่งต่อแล้ว — การเก็บผู้ติดตาม/ออเดอร์ทุกอย่างเหมือนเดิม');
    return;
  }
  if (v.indexOf('https://') !== 0) { ui.alert('ลิงก์ต้องขึ้นต้นด้วย https:// เท่านั้น'); return; }
  props.setProperty(RTN_FORWARD_PROP, v);
  var out = '';
  try {
    var r = UrlFetchApp.fetch(v, { method: 'post', contentType: 'application/json',
      payload: JSON.stringify({ destination: 'rattana-official-test', events: [] }), muteHttpExceptions: true });
    out = 'ปลายทางตอบ : ' + r.getResponseCode() + '\n' + String(r.getContentText() || '').slice(0, 200);
  } catch (err) { out = 'ยิงไม่ออก : ' + err; }
  ui.alert('บันทึกลิงก์แล้ว ✅\n\nทดสอบส่ง "ก้อนเปล่า" (ไม่มีข้อความลูกค้า)\n' + out +
           '\n\n200 = ใช้ได้  ·  401/403 = กุญแจผิด');
}

/* ▶ ดูสถานะปัจจุบันจากเอดิเตอร์ (ไม่ต้องเปิดชีท) */
function rtnForwardStatus() {
  var u = rtnForwardUrl_();
  var msg = u ? '📨 ส่งต่อแชทไลน์: เปิดอยู่ → ' + u.slice(0, 60) + '…' : '📨 ส่งต่อแชทไลน์: ปิดอยู่ (ยังไม่ได้ตั้งลิงก์)';
  Logger.log(msg); return msg;
}

/****************************************************************
 * 💳 v2.47 (25/09/2026) — ส่งสำเนา "การ์ดสรุปคำสั่งซื้อ" (Flex) ให้ระบบแชท RTN
 *    เอกสารจากทีมปลายทาง = OneDrive\Documents\CARD-FORWARD-SECRET-RPBSALE.local.txt
 *
 * ทำไมต้องมี: LINE OA Manager ส่งต่อให้แอปแชทได้แค่ "บรรทัดสรุป" ของข้อความ Flex
 *             แอปแชทเลยวาดการ์ดไม่ได้ → ฝั่งที่ยิงการ์ด (คือเรา) ต้องส่งก้อนเดิมไปให้เอง
 *
 * กติกาที่ตั้งไว้:
 *   1. ส่งเฉพาะการ์ดที่ **push เข้าไลน์ลูกค้าสำเร็จแล้ว (LINE ตอบ 200)** เท่านั้น
 *      — บิลเกิน 20 รายการส่งเป็นข้อความธรรมดา ไม่มีการ์ด = ไม่ส่ง (แอปแชทเห็นข้อความนั้นเองอยู่แล้ว)
 *   2. 1 ปลายทาง = 1 ใบ พร้อม messageId ของใบนั้น (sentMessages[0].id) → แอปผูกการ์ดกับข้อความได้ถูกใบ
 *   3. ลิงก์ + รหัสลับอยู่ใน Script Properties (RTN_CARD_URL / RTN_CARD_SECRET) **ไม่เขียนลงโค้ด**
 *      เพราะสคริปต์ชุดนี้มีสำเนา redact อยู่ใน git
 *   4. muteHttpExceptions + try/catch และเรียกหลังส่งไลน์เสร็จ → ปลายทางล่ม/ช้า
 *      ไม่กระทบการส่งสรุปเข้าไลน์ลูกค้า ไม่กระทบการบันทึกออเดอร์
 *
 * เปิดใช้: เมนู 🔌 ตั้งค่าแอป → 💳 ตั้งลิงก์ส่งการ์ดสรุปออเดอร์ (ระบบแชท RTN)
 * ปิดใช้:  เมนูเดิม พิมพ์ off   ·   ตรวจ: rtnCardStatus()
 ****************************************************************/
var RTN_CARD_URL_PROP = 'RTN_CARD_URL', RTN_CARD_SECRET_PROP = 'RTN_CARD_SECRET';
var _RTN_CARD = null;                       /* อ่าน Script Properties ครั้งเดียวต่อการรัน (บิลหลายปลายทางจะได้ไม่อ่านซ้ำ) */

function rtnCardCfg_() {
  if (_RTN_CARD) return _RTN_CARD;
  try {
    var p = PropertiesService.getScriptProperties();
    _RTN_CARD = { url: String(p.getProperty(RTN_CARD_URL_PROP) || '').trim(),
                  key: String(p.getProperty(RTN_CARD_SECRET_PROP) || '').trim() };
  } catch (e) { _RTN_CARD = { url: '', key: '' }; }
  return _RTN_CARD;
}

/* 💬 v2.65 (ทีม Rattana One Chat 16/10: "สรุปคำสั่งซื้อที่ส่งเป็นข้อความธรรมดา ยังไม่ได้ส่งสำเนา · 7 วัน 23 ข้อความ เข้าแอปช้าข้ามคืน")
   ส่งสำเนา "ข้อความธรรมดา" ที่ push เข้าไลน์ลูกค้าสำเร็จแล้ว ไปที่ลิงก์+รหัสเดียวกับการ์ด (body {to,text,messageId,…})
   texts = ข้อความตามลำดับที่อยู่ใน push เดียวกัน → messageId = sentMessages[i].id ของแต่ละก้อน
   หลายก้อน = ส่งเป็นชุดเดียว {cards:[…]} (ปลายทางรับปนกันได้ สูงสุด 200/ครั้ง) · ส่งซ้ำได้ ปลายทางกันเบิ้ลเอง
   กติกาเดียวกับการ์ด: เฉพาะที่ LINE ตอบ 200 · ไม่ได้ตั้งค่า = ไม่ทำอะไร · ล่ม/ช้าไม่กระทบออเดอร์ */
function sendTextToRTN_(to, texts, pushResponseText) {
  try {
    var c = rtnCardCfg_();
    if (c.url.indexOf('https://') !== 0 || !c.key) return;
    texts = (texts || []).filter(function (t) { return t != null && String(t) !== ''; });
    if (!to || !texts.length) return;
    var ids = [];
    try { ids = (JSON.parse(pushResponseText || '{}').sentMessages || []).map(function (m) { return m && m.id; }); } catch (e) {}
    var now = new Date().toISOString();
    var items = texts.map(function (t, i) {
      return { to: to, text: String(t), messageId: ids[i] || null, sentAt: now, senderName: 'ระบบ ROO' };
    });
    UrlFetchApp.fetch(c.url, {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { 'x-card-secret': c.key },
      payload: JSON.stringify(items.length === 1 ? items[0] : { cards: items })
    });
  } catch (err) { Logger.log('[textRTN] ' + err); }
}

/* เรียกจาก pushLineOrder หลัง LINE ตอบ 200 · to = uid ปลายทางของใบนั้น */
function sendCardToRTN_(to, flexMessage, pushResponseText) {
  try {
    var c = rtnCardCfg_();
    if (c.url.indexOf('https://') !== 0 || !c.key) return;              // ยังไม่ได้ตั้งค่า = ไม่ส่ง
    if (!to || !flexMessage || flexMessage.type !== 'flex') return;     // ไม่ใช่การ์ด = ไม่ส่ง
    var messageId = null;
    try {
      var r = JSON.parse(pushResponseText || '{}');
      messageId = r.sentMessages && r.sentMessages[0] && r.sentMessages[0].id;
    } catch (e) {}
    UrlFetchApp.fetch(c.url, {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { 'x-card-secret': c.key },
      payload: JSON.stringify({
        to: to,                                   // ปลายทางเดียวกับที่ push เข้าไลน์
        altText: flexMessage.altText,
        contents: flexMessage.contents,           // ก้อน Flex เดิม ไม่แปลงอะไร
        messageId: messageId,
        sentAt: new Date().toISOString(),
        senderName: 'ROO'
      })
    });
  } catch (err) { Logger.log('[cardRTN] ' + err); }
}

/* ▶ เมนู: ตั้ง / เปลี่ยน / ปิด ลิงก์+รหัสลับ แล้วยิงการ์ดทดสอบให้ดูสถานะทันที */
function setupRtnCard() {
  var ui = SpreadsheetApp.getUi(), props = PropertiesService.getScriptProperties();
  var cur = String(props.getProperty(RTN_CARD_URL_PROP) || '').trim();
  var r1 = ui.prompt('💳 ส่งการ์ดสรุปออเดอร์เข้าระบบแชท RTN  (1/2 ลิงก์)',
    (cur ? 'ตอนนี้ตั้งไว้แล้ว : ' + cur.slice(0, 55) + '…\n\n' : 'ยังไม่ได้ตั้ง\n\n') +
    'วางลิงก์ (RTN_CARD_URL) ที่ทีม RTN ให้มา แล้วกด OK\n(พิมพ์  off  = ปิดการส่งการ์ด)', ui.ButtonSet.OK_CANCEL);
  if (r1.getSelectedButton() !== ui.Button.OK) return;
  var url = String(r1.getResponseText() || '').trim();
  if (!url || url.toLowerCase() === 'off') {
    props.deleteProperty(RTN_CARD_URL_PROP); props.deleteProperty(RTN_CARD_SECRET_PROP); _RTN_CARD = null;
    ui.alert('ปิดการส่งการ์ดแล้ว — การส่งสรุปออเดอร์เข้าไลน์ลูกค้าเหมือนเดิมทุกอย่าง');
    return;
  }
  if (url.indexOf('https://') !== 0) { ui.alert('ลิงก์ต้องขึ้นต้นด้วย https:// เท่านั้น'); return; }
  var r2 = ui.prompt('💳 ส่งการ์ดสรุปออเดอร์เข้าระบบแชท RTN  (2/2 รหัสลับ)',
    'วางรหัสลับ (RTN_CARD_SECRET) ที่ทีม RTN ให้มา แล้วกด OK', ui.ButtonSet.OK_CANCEL);
  if (r2.getSelectedButton() !== ui.Button.OK) return;
  var key = String(r2.getResponseText() || '').trim();
  if (!key) { ui.alert('ยังไม่ได้ใส่รหัสลับ — ยังไม่บันทึกอะไร'); return; }
  props.setProperty(RTN_CARD_URL_PROP, url);
  props.setProperty(RTN_CARD_SECRET_PROP, key);
  _RTN_CARD = null;
  var out = '';
  try {
    var res = UrlFetchApp.fetch(url, {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { 'x-card-secret': key },
      payload: JSON.stringify({
        to: 'RTN-CARD-TEST', altText: 'ทดสอบการเชื่อมต่อจาก ROO (ไม่ใช่ออเดอร์จริง)',
        contents: { type: 'bubble', body: { type: 'box', layout: 'vertical', contents: [
          { type: 'text', text: 'ทดสอบการเชื่อมต่อจาก ROO', wrap: true } ] } },
        messageId: null, sentAt: new Date().toISOString(), senderName: 'ROO (ทดสอบ)'
      })
    });
    out = 'ปลายทางตอบ : ' + res.getResponseCode() + '\n' + String(res.getContentText() || '').slice(0, 200);
  } catch (e) { out = 'ยิงไม่ออก : ' + e; }
  ui.alert('บันทึกแล้ว ✅\n\nทดสอบส่ง "การ์ดทดสอบ" 1 ใบ (ไม่ใช่ของลูกค้า · ปลายทางชื่อ RTN-CARD-TEST)\n' + out +
           '\n\n200 = ใช้ได้  ·  401/403 = รหัสลับผิด' +
           '\n\nจากนี้ทุกครั้งที่ลูกค้ากดยืนยันแล้วระบบส่งการ์ดสรุปเข้าไลน์ สำเนาการ์ดจะไปที่ระบบแชท RTN ด้วย');
}

/* ▶ ดูสถานะการ์ดจากเอดิเตอร์ */
function rtnCardStatus() {
  var c = rtnCardCfg_();
  var msg = (c.url && c.key) ? '💳 ส่งการ์ดเข้าระบบแชท RTN: เปิดอยู่ → ' + c.url.slice(0, 60) + '…'
                             : '💳 ส่งการ์ดเข้าระบบแชท RTN: ปิดอยู่ (' + (c.url ? 'ยังไม่ได้ใส่รหัสลับ' : 'ยังไม่ได้ตั้งลิงก์') + ')';
  Logger.log(msg); return msg;
}
