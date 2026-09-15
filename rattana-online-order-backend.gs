/****************************************************************
 * Rattana Online Order — Apps Script Backend  v2.13
 *   v2.20: แท็บสรุปสินค้าสนใจ ลบแถวซ้ำของสินค้าเดียวกันให้เอง
 *   v2.19: 🐛 ซ่อมหัวคอลัมน์แท็บสินค้าสนใจ/สรุปให้เอง (ไม่มีหัว = หาแถวเดิมไม่เจอ → แถวซ้ำ)
 *   v2.38: 🩺 action pickLineStatus — ตัวเฝ้ายามใบจัดยังวิ่งอยู่ไหม (รอบล่าสุด · บิลที่เจอ/ซ่อม · ทริกเกอร์)
 *   v2.37: 🧾 ใบจัดต้องครบทุกบรรทัด — ตรวจรายบรรทัด (ชีทอนุมัติ ↔ Supabase ต่อ billId) แทนนับแถวทั้ง orderId · หลังยืนยัน + ตัวเฝ้ายามทุก 15 นาที ซ่อมเอง
 *          เด้ง Discord เฉพาะบิลที่ Picker มองไม่เห็นจริง พร้อมชื่อสินค้า · DELETE/INSERT สะดุดลองใหม่เงียบ ๆ (เลิกเด้ง "Supabase mirror ล้ม")
 *          · ยิง insert ซ้ำไม่ลบแถวจัดแล้ว · ล็อกจัดแล้วเทียบเวลาในวันเดียวกัน (เคส ต้นหอมเตี๋ยว 14/09 ข้าวฉัตร 40กก. หลุดใบจัด)
 *   v2.36: 🔢 รอบบิล/lineId ซ้ำรอบเก่าหลัง archive — ชีทไม่มีประวัติบิลแล้วให้ต่อเลขจาก Supabase (_supaOrderMax_) · ตัวล็อก "จัดแล้ว" ใน supaSync ห้ามจับแถวที่คีย์หลังวันจัด (แถวใหม่ 14/09 เคยติดสแตมป์ 18/08 + ไม่เข้า Supabase = Picker ไม่เห็น ฿4,406) · action rebillRound ซ่อมบิลที่โดน (dry เว้นแต่ apply)
 *   v2.35: 🪪 ชื่อร้าน/ชื่อเซลล์/คลัง ใน Supabase ไม่ตรงชีท — ตัวเฝ้าระวังเดิมเทียบแค่จำนวนแถว
 *           + แถวที่ Picker มาร์ค "จัดแล้ว" เคยค้างค่าเก่าถาวร (mirror ห้ามแตะ) → patch เฉพาะช่องตัวตน
 *   v2.34: 🧹 archive/purge เลิกพึ่ง ScriptProperties (ของโปรเจกต์เต็ม) + action pruneProps ล้างแคชงวดเก่า
 *   v2.33: 📦 archiveOld / purgeOld — ย้ายแถวออเดอร์เก่าไปไฟล์เก็บถาวรแล้วค่อยลบ (ห้ามลบถ้ายังเก็บไม่ครบ · ไม่แตะแถวรออนุมัติ · จับล็อกเดียวกับที่เขียนออเดอร์)
 *   v2.32: 🚚 action fixWhAll — ไล่ซ่อม "คลังส่ง" ของแถวเก่าให้ตรงชีท Customer (แถวก่อน v2.30 ยังยึดคลังของเซลล์อยู่)
 *   v2.31: 🔁 ของที่ "สั่งไปแล้ว" ห้ามกลับมาเป็นแถวรออนุมัติอีก (ร้านหลายเครื่อง: เครื่องที่ไม่ได้กดยืนยันดันตะกร้าเดิมขึ้นซ้ำ)
 *   v2.30: 🚚 "คลังส่ง" ยึดชีท Customer ของร้านทุกจุด (Discord/ตอน confirm/เมนูซ่อม เดิมยึดของเซลล์ → เข้าห้องผิด W1 ไม่เห็นออเดอร์)
 *   v2.29: 🔢 หมายเหตุที่เป็นตัวเลขล้วนโดนชีทกลืน (13.30 → 13.3) — เขียนเป็นข้อความแทน
 *   v2.28: 🐛 หัวคอลัมน์แท็บเคยซื้อฯ ค้างของเก่า + แท็บสรุปหลุดกลางทางเพราะยิง DV ทุกแถว
 *   v2.27: 📊 แท็บ "สรุปของที่หลุด" (1 สินค้า/แถว) + ยุบอันดับ 1-5 เหลือช่องเดียวคั่นด้วย ",\n" + แนบท้ายสรุปไลน์ให้ร้าน
 *   v2.26: 🗑️ ลบแถว "รออนุมัติ" ของบิลที่ระบุ ออกจากชีท+Supabase (จับ ScriptLock ตัวเดียวกับตัวเขียนออเดอร์ กันแถวผี)
 *   v2.25: 🐛 คอลัมน์ "เวลา" ในแท็บเคยซื้อแต่ไม่ได้สั่ง กลายเป็นตัวเลข (12.10 → 12.1) — ใส่ format ข้อความ + prefix ' 
 *   v2.24: 🧾 แท็บ "เคยซื้อแต่ไม่ได้สั่ง" — ลูกค้ากดยืนยัน → ลง 5 อันดับของที่เคยซื้อแต่บิลนี้ไม่ได้สั่ง ให้เซลล์ตามยอด (1 บิล = 1 แถว)
 *   v2.23: ✂️ ตัดคำนำหน้า "คุณ" ออกจากชื่อเซลล์แถวเก่าด้วย (v2.22 ซ่อมเฉพาะแถวที่ยังไม่มี (ROO)) + เขียนกลับเป็นช่วง ไม่ยิงทีละช่อง
 *   v2.22: 🏷️ ชื่อเซลล์ในออเดอร์ ROO เป็น "(ROO)" ทุกคน (เลิกเคารพแฟล็ก Direct + ไม่มีแถว RO ก็แปลงด้วยกฎ) + ตัวไล่ซ่อมแถวเก่า
 *   v2.21: 📊 คอลัมน์ "สถานะรวม" ในแท็บสรุปสินค้าสนใจ — dropdown + รวมสถานะรายร้านให้เอง (จัดซื้อเปิดแท็บเดียวเห็นว่าทำถึงไหน)
 *   v2.18: 💛 แท็บ "สินค้าสนใจ" + "สรุปสินค้าสนใจ" — ลูกค้ากด ♡ ของคลัง C4 ที่ร้านยังสั่งไม่ได้ (แอป v4.56)
 *   v2.17: 🔌 แท็บ "ตั้งค่าแอป" — แอดมินเปิด/ปิดฟีเจอร์เองในชีท ไม่ต้อง deploy (เริ่มที่ ปรับราคา)
 *   v2.16: 🐛 ping เขียนแบบ "เติม ไม่ทับ" (ส่งมาว่าง = เก็บของเดิม) ไม่งั้นเบอร์/uid ที่เคยรู้หายแล้วเกิดแถวซ้ำ
 *   v2.15: 🐛 ping: เบอร์ต้องเขียนเป็นข้อความ (ไม่งั้น 0 นำหน้าหาย → จับร้านเดิมไม่เจอ = แถวซ้ำ) + หาแถวไล่ รหัส→เบอร์→uid
 *   v2.13: 📲 แท็บ "เข้าใช้งาน" — ร้านไหนเข้าแอปล่าสุดเมื่อไหร่ + เข้ากี่ครั้ง (1 แถว/ร้าน อัปเดตทับ ไม่ต่อแถว)
 *   v2.12: 🚚 "คลังส่ง" ในบิล ยึดคลังส่งของร้าน (ชีท Customer) ที่แอปส่งมา → ไม่มีค่อยใช้ของเซลล์เหมือนเดิม
 *   v2.11: เติมข้อมูลทีละช่อง (เขียนทับทั้งแถวทำให้เบอร์โทรกลายเป็นตัวเลข 0 นำหน้าหาย)
 *   v2.10: ลงทะเบียนซ้ำวันเดียวกัน = เติมข้อมูลลงแถวเดิม (เฉพาะช่องว่าง) ไม่ทิ้งใบที่สอง — ของจริงใบแรกกรอกไม่ครบ
 *   v2.09: 🐛 ตัวกันลงทะเบียนซ้ำ v2.08 ไม่ทำงาน — ชีทแปลงวันที่เป็น Date object ทำให้เทียบสตริงไม่ตรง (_dmyOf_)
 *          + action regDiag / regDelRows (ลบแถวซ้ำแบบมีการ์ด เบอร์+วันต้องตรง)
 *   v2.08: 🚫 กันลงทะเบียนซ้ำ (เบอร์/uid เดิม + วันเดียวกัน = ไม่เขียนแถวใหม่) — แอดมินไม่ต้องมานั่งลบเอง
 *   v2.07: 🚨 สั่งสินค้าตัวเดิมซ้ำในบิลเดิมไม่ได้เลย (frozen ถาวรหลังเคยยืนยัน) -> จำกัดเหลือ 15 นาที
 *   v2.06: restoreRows รับพารามิเตอร์ status (คืนเป็นรออนุมัติ หรือยกเลิกเป็นไม่อนุมัติ ก็ได้)
 *   v2.05: ♻️ action restoreRows - ดึงแถวที่ถูกยกเลิกกลับมาเป็น "รออนุมัติ" (กู้ตะกร้าที่โดนเครื่องอื่นล้าง)
 *   v2.04: 🚨 ร้านเปิดหลายเครื่อง - ซิงก์ตะกร้าของเครื่องหนึ่งไปยกเลิกของที่เครื่องอื่นใส่ไว้ (ออเดอร์หายจากหลังบ้าน)
 *   v2.03: 🚚 ย้ายบิลแล้ว "คลังส่ง" ว่าง (Picker/Supabase ไม่รู้คลัง) - ตัวย้ายเติมจาก Data Center + action fixWh ซ่อมย้อนหลัง
 *   v2.02: 🏪 ร้านส่งที่แอปยังเป็นตัวเก่า - หลังยืนยันบิล ย้ายไปแท็บ Order ร้านส่ง + คิดราคา Step ให้เอง (ดูจาก uid ในชีทร้านพิเศษ)
 *   v2.01: action moveToSpecial (ย้ายบิลไปแท็บร้านส่ง + คิดราคา Step) — เดิมทำได้แค่จากเมนูในชีท
 *   v2.00: 🐛 PDPA แถวหายเมื่อหลายร้านกดยินยอมพร้อมกัน (เขียนทับกัน) -> ใช้ appendRow + ซ่อมชนิดข้อมูลทีหลัง
 *   v1.99: fix PDPA — ทั้งแถวเก็บเป็นข้อความ (ช่องเวลา 15.40 เคยกลายเป็นเลข 15.4)
 *   v1.98: 🗑️ action pdpaWithdraw — ถอนความยินยอม (ลบแถวในแท็บ PDPA) ตามสิทธิในนโยบายข้อ 6
 *   v1.97: fix PDPA — เบอร์โทรต้องเก็บเป็นข้อความ (appendRow ตัด 0 นำหน้า -> ตัวกันซ้ำพัง ได้แถวใหม่ทุกครั้ง)
 *   v1.96: 📋 action pdpaConsent — บันทึกความยินยอม PDPA ลงแท็บ "PDPA" (สร้างแท็บเอง · 1 ร้าน/เวอร์ชัน = 1 แถว)
 *   v1.95: mirror กลับไปใช้ DocumentLock (พิสูจน์แล้วว่าใช้ได้) · งานเบื้องหลังอื่นใช้ UserLock ตาม v1.94
 *   v1.94: 🚦 แยกคิว "งานเบื้องหลัง" ออกจากคิวเขียนออเดอร์จริง ๆ (getUserLock) — v1.90 ที่ใช้ DocumentLock
 *          ไม่ได้ผลเพราะสคริปต์ยืนเดี่ยว getDocumentLock() = null แล้วตกกลับมาใช้ ScriptLock เหมือนเดิม
 *          ครอบ: mirror Supabase · syncFollowerShops (ทุก 10 นาที) · LINE webhook · สินค้าแนะนำ + action lockDiag
 *   v1.93: 🔒 แยกความอึดของคิว: "กดยืนยัน" รอได้ ~70 วิ · "ตะกร้า" ถอยใน 22 วิ (ไม่ไปกองแย่งคิวกับบิลจริง)
 *          📵 แจ้ง Discord เมื่อเครื่องลูกค้าเก็บข้อมูลไม่ได้ (ธง lsFull จากแอป) 1 ครั้ง/ร้าน/6 ชม.
 *   v1.92: ⚡ เขียนชีทเร็วขึ้น ~3 เท่า (เลิกอ่านซ้ำทุกคอลัมน์ที่ v1.89 ใส่ไว้) — บิลใหญ่ไม่ถือคิวนาน คนอื่นไม่โดนปัด
 *   v1.91: ⏳ รอคิวเขียนชีทนานขึ้น 70 วิ (จาก 45) — โดนปัด = draft ไม่ถึงชีท แล้วแอป (ก่อน v4.34) เอาชีทมาทับตะกร้า = ของหาย
 *   v1.90: 🚦 แก้คิวแน่นชั่วโมงเร่ง (27/08 เด้ง busy 4 บิล/20 นาที): mirror แยกคิว DocumentLock ·
 *          draft mirror เว้น 25 วิ/บิล · เด้งเฉพาะบิลโดนปัดซ้ำใน 15 นาที · หัวข้อแจ้งเตือนตรงเรื่อง (เลิกขึ้น mirror ล้ม มั่ว)
 *   v1.89: 🛑 ปิดคดีแถวผีถาวร: ล็อกไม่ได้=ไม่เขียนเลย (เลิก timeout-proceed) + การ์ดเช็คแถวเลื่อนสดทุกคอลัมน์+เทียบ lineId
 *          + เด้ง Discord เมื่อเจอแถวเลื่อน/ล็อกไม่ว่าง + เมนู/action 🧹 ล้างแถวผี (ล้างเนื้อหา ไม่ลบแถว — ลบแถวคือตัวจุดชนวน)
 *   v1.88: 🔑 ตัวล้างแถวเบิ้ล (หลัง insert + เมนูแอดมิน) เทียบ "เนื้อหา" ด้วย ไม่ใช่แค่ lineId — lineId มินต์ซ้ำได้จริง (9 บิล)
 *          ตัวนี้คือ "ตัวกันแถวซ้ำ DB" ตัวจริงที่ลบแถวสั่งเพิ่ม/แถวอนุมัติ (บุ๋มกะทิสด+ป้าแอน) — ไม่เคยมี trigger ใน Supabase
 *   v1.87: 🔓 sync: จับคู่แถวล็อก "จัดแล้ว" หนึ่งต่อหนึ่ง (เทียบจำนวนก่อน) — เดิมตัดทั้งคีย์
 *          ลูกค้าสั่งของตัวเดิมเพิ่มหลังแอดมินจัดรอบแรก = แถวสั่งเพิ่มไม่เข้า Supabase ตลอด (ป้าแอน กุญแจ 8x16)
 *   v1.82-1.86: resyncOrder + ด่านนับแถวอนุมัติ + เรียงอนุมัติชนะ dedup DB + กันเขียนหลุดแถว (ดูคอมเมนต์ในโค้ด)
 *   v1.81: 📣 บิลว่างที่ถูกปัดทิ้ง = เด้งแจ้ง Discord ห้องออเดอร์ (ร้าน/เบอร์/เลขบิล) — Surat: "ออเดอร์หายก็ตามไม่ได้"
 *          เดิม v1.80 ปัดทิ้งเงียบ ๆ (มีแค่ Logger) → แอดมินไม่รู้ว่ามีลูกค้าพยายามสั่งแล้วบิลว่าง จะได้โทรตามได้
 *   v1.80: 🔔 กันสรุปไลน์/Discord เบิ้ล + กันบิล 0 รายการ (เคสจริง 21/08: ปรีชาวิลล่า x3 · ภาคิน x2 + บิล 0 บาท)
 *          - executions ที่วิ่งซ้อน (ลูกค้ากดยืนยันรัว/กดใหม่ตอนเห็น "เน็ตไม่เสถียร") เขียนชีทปลอดภัยอยู่แล้ว (update-in-place)
 *            แต่ push ไม่มีตัวกัน -> จองสิทธิ์ push ต่อ (ร้าน+เนื้อบิล+เลขบิล) ใน ScriptProperties ก่อนยิงเสมอ
 *          - บิลที่ไม่มีรายการ "อนุมัติ" เลย (ตะกร้าโดนล้างระหว่างลูกค้ากดยืนยัน) -> ไม่เขียน ไม่แจ้งเตือน
 *   v1.79: 🏪 เมนู "ย้ายบิลไป Order ร้านส่ง" — บิลที่ลูกค้าร้านส่งเผลอสั่งเป็นลูกค้าทั่วไป (เบอร์ไม่ตรงชีทร้านพิเศษ)
 *          ย้ายทั้งบิล + คิดราคาใหม่ตาม Step ของร้าน + เติมรหัสร้าน/เซลล์/คลัง/รูท + sync Supabase 2 ตาราง
 *          (เคสจริง 22/08: ปรีชาวิลล่า ORD1787324080358 ฿87,174 ลงแท็บ order ราคาปกติ)
 *   v1.78: fix HTTP 400 ตัวล้างแถวเบิ้ล - PostgREST ต้องครอบชื่อคอลัมน์ไทยด้วย " ใน select
 *          (select=...,สถานะจัด -> PGRST100 · ต้องเป็น select=...,%22สถานะจัด%22)
 *   v1.77: 🐛 แถวเบิ้ลใน Supabase — ยืนยันบิลเดียวกัน 2 ครั้งพร้อมกัน ทำให้ mirror วิ่งซ้อน
 *          (อ่านของเดิมได้ว่างทั้งคู่ -> ลบ 0 -> insert คนละรอบ = 2 เท่า · เคสจริง วัดคู้ 109->218 แถว)
 *          แก้: LockService กันวิ่งซ้อน + ตรวจนับ lineId หลัง insert เจอซ้ำลบตัวเกินทันที
 *   v1.76: 📋 action=shopOrders — แท็บสรุปออเดอร์ของ "ร้านตัวเอง" ทุกร้าน
 *          🐛 เดิม getOrdersFor อ่านแค่แท็บ order -> ร้านส่งทุกร้านเปิดแท็บ 📋 มาเจอว่าง
 *          คืนทั้ง "ยังไม่ยืนยัน" (ตะกร้าร่วม) และ "ยืนยันแล้ว 14 วัน" พร้อมรายการสินค้า
 *   v1.75: 🗑️ เมนู "ยกเลิกบิลทั้งใบ" — เปลี่ยนทุกแถวของ orderId เป็น "ไม่อนุมัติ" (ไม่ลบแถว)
 *          ใช้กับบิลทดสอบ/บิลที่ลงผิด · ข้ามแถวที่จัดของไปแล้ว · ซิงค์ Supabase ให้เอง
 *   v1.74: 🏬 "หัวร้าน" — เจ้าของดูออเดอร์ได้ทุกสาขา (ทั้งที่ยังไม่ยืนยันและยืนยันแล้ว) แต่สั่งเองไม่ได้
 *          แท็บใหม่ "หัวร้าน" 1 แถว/เจ้าของ · เบอร์สาขาคั่นลูกน้ำช่องเดียว (ไม่ต้องแก้ชีทร้านส่ง)
 *          + สำเนาสรุปไลน์เข้าหัวร้านทุกสาขา (ติดป้ายชื่อสาขา)
 *          + "User ID เพิ่ม" ของชีทร้านส่ง = สรุปเข้าได้หลายคน
 *          🐛 captureSpecialUid_ เลิกเขียนทับ uid เดิม (เดิมใครกดยืนยันล่าสุดได้สรุปคนเดียว)
 *   v1.73: 🧭 แก้ตัวตรวจเซลล์ — `Sale No ROO` เก็บ "ชื่อกลาง" ไม่ใช่รหัส
 *          กติกาจริง: 1 เซลล์ = 2 แถว (รหัสปกติ + รหัส ROO) → ต้องดูว่ามีแถว SLMN_CODE ขึ้นต้น RO ไหม
 *          ข้อมูลจริง: 41/64 คนไม่มีแถว ROO · กระทบ 1,005 ร้าน (สุกรี PMW105 = 234 ร้าน)
 *   v1.72: 🧭 back-fill ไม่เติมเซลล์/คลังมั่วอีกแล้ว — เติมเฉพาะที่หา "ตัวตน ROO" เจอจริง
 *          (เซลล์ที่ไม่มีใน Data Center เคยถูกเติมเป็นรหัสปกติ+คลังของสายปกติ
 *           → แอดมินกรองตามคลังแล้วไม่เห็นออเดอร์เลย) + เมนูตรวจว่าเซลล์คนไหนยังขาด
 *   v1.71: 📨 เมนู "ส่งสรุปออเดอร์ใหม่" (เลือกแถวในชีท order แล้วกด — ไม่ต้องเปิด editor)
 *          + ยิงไม่เข้าจริง (LINE 403 ยังไม่ได้แอด OA/บล็อก) ลงแท็บ "สรุปไลน์ไม่ออก" ให้เห็น
 *            เดิมเขียนแค่ Logger.log → แอดมินไม่รู้ว่าใบไหนไม่ถึงลูกค้า
 *   v1.70: 🔒 uidsByShopCodeName_ — กัน push สรุปออเดอร์ข้ามสาขา
 *          รหัสร้านเดียวกันแต่คนละเบอร์ (เจ้ลั้ง วัดคู้/ปากท่อ 7500390343) → เดิมสาขาที่ยังไม่ผูกไลน์
 *          จะตกไปใช้ uid ของอีกสาขา = สรุปบิลไปเข้าไลน์ผิดร้าน (มีตัวกันชื่อซ้ำอยู่แล้ว แต่ยังไม่กันรหัสซ้ำ)
 *   v1.69: 🔑 getPending กรองด้วย "รหัสร้าน" เพิ่ม (เฉพาะลูกค้าทั่วไป)
 *          เจอจริง 2 ร้านชื่อซ้ำคนละเบอร์: พี่อรุณ (บางจะเกร็ง) · ร้านกันเอง (บ้านสิงห์)
 *          ⚠️ ร้านส่งไม่ใช้ตัวกรองนี้ — วัชรี/จนุรักษ์ แยกรหัสร้านรายสินค้า บิลเดียวมีหลายรหัส
 *   v1.68: 🚨 ตะกร้าข้ามสาขา — ร้านชื่อ+รหัสเดียวกันแต่คนละเบอร์ (เจ้ลั้ง วัดคู้/ปากท่อ)
 *          getPending เดิมกรองด้วย "ชื่อร้าน" อย่างเดียว → คืนตะกร้าค้างของอีกสาขา
 *          → รับพารามิเตอร์ branch เพิ่ม แล้วกรองด้วยหมายเหตุ "สาขา X" ด้วย
 *   v1.67: 🧾 กันหัวคอลัมน์แท็บออเดอร์เพี้ยน (เจอจริง: "Order ร้านส่ง" A1='ชื่อ-สกุล' D1 ว่าง
 *          → วันหาย + ชื่อเซลล์ไปโผล่ช่องวัน + ช่อง ชื่อ-สกุล ว่างตลอด) + เมนูซ่อมแถวที่ลงผิดช่อง
 *   v1.66: ✂️ ตัดคำนำหน้า "คุณ" ออกจากชื่อเซลล์ตอนเขียนลงชีท (ให้เหลือรูปแบบเดียว) + เมนูซ่อมแถวเก่า
 *   v1.65: 🔧 แก้บั๊ก v1.64 — dcSalesmanFor_ ไม่ตัด "(ROO)" ออกจากคำค้น เลยหารหัส ROO ไม่เจอ (แก้ไม่ทำงานจริง)
 *   v1.64: 👤 รหัสเซลล์ ROO — พรีฟิกซ์ที่ regex แปลงไม่ได้ (TLW/GP) ให้ถาม Data Center แทน
 *   v1.63: 🔗 แอดมินผูก User ID ให้ร้านเองได้ในชีท (วาง uid → กดเมนู = เขียนให้ + ยิงสรุปย้อนหลัง) ลูกค้าไม่ต้องทำอะไร
 *   v1.62: 📤 สมุดคุม "สรุปไลน์ไม่ออก" — เดิม push ไม่ได้แล้วเงียบสนิท ไม่มีใครรู้ว่าลูกค้าไม่ได้รับสรุป
 *   v1.61: 🎁 ของแถมลงบิลเดียวกับสินค้าพ่อ (ตัวซ่อมวัชรี) + แก้ ReferenceError `bcol` ที่ทำให้ตัวซ่อมตายกลางทาง
 *   v1.60: 🛡️ ตัวซ่อมเลขกลุ่มบิล เขียนเฉพาะแถวที่เปลี่ยน (เดิมทับทั้งคอลัมน์ → ชนกับออเดอร์ที่เข้ามาระหว่างรัน)
 *   v1.59: 🧾 billId ของร้านที่แยกกลุ่มบิล = orderId-รอบ-กลุ่ม (ORD...-1-2) → Pre-order Picker แตกเป็น 4 ใบจอง
 *          + ซ่อม billId ของบิลเก่าในเมนู 'ซ่อมเลขกลุ่มบิลร้านวัชรี' ด้วย · ร้านทั่วไปรูปแบบเดิม ไม่กระทบ
 *   v1.58: 🔢 ซ่อมเลขกลุ่มบิลร้านวัชรีในชีท ให้ตรงกฎใหม่ (แอป v3.97) — บิลที่ยืนยันก่อน v3.97 ยังเป็นเลขเก่า
 *          คำนวณใหม่จากของจริง (ชื่อร้าน + VAT จาก Stocksync) ไม่ใช่สลับเลข → **รันซ้ำได้ ไม่เละ**
 *   v1.57: 🔍 bqCacheDiag() + pruneOldHistoryCache() — ตรวจ/ล้างแคชประวัติซื้อ (ต้นตอ BigQuery เกินโควตา)
 *   v1.56: 📊 คอลัมน์ "ที่มา" ในชีท order — วัดผลการ์ดแนะนำ (เคยซื้อ / ขายดีในพื้นที่ / ว่าง=ลูกค้าหาเอง)
 *          ensureCols_ สร้างคอลัมน์ให้เอง · เติมให้แถวเดิมเฉพาะตอนยังว่าง · getPendingFor คืน src ด้วย
 *          ⚠️ ไม่ได้ใส่ใน COLS ของ Supabase (ต้องเพิ่มคอลัมน์ในตาราง roo_sales ก่อน ไม่งั้น insert 400)
 *   v1.55: 👤 "ชื่อผู้สั่ง" (ชื่อเล่น) มีคอลัมน์ของตัวเองในชีทลงทะเบียน — ไม่มีก็เติมหัวคอลัมน์ให้เอง (ensureCols_)
 *          เดิมเอาไปต่อท้าย "หมายเหตุ" ปนกับหมายเหตุจริง แอดมินกรองไม่ได้
 *   v1.54: 🍺 เมนูเก็บกวาด "เหล้าข้ามเขต" ที่ค้างในตะกร้า (ของที่ใส่ไว้ก่อนกฎ v3.84/85 ออก 11/08)
 *          previewClearBlockedAlcohol() ดูก่อน · clearBlockedAlcohol() มาร์ค "ไม่อนุมัติ" + sync Supabase
 *          ⚠️ ร้านที่ไม่รู้จังหวัด = ไม่แตะ (ลบของในตะกร้าลูกค้าต้องมั่นใจ 100%)
 *   v1.53: 🛡️ กันบิลใหญ่ (200+ รายการ) + ซ่อมลงทะเบียน
 *          1) สรุปเข้าไลน์แบ่งหน้า — ข้อความ LINE จำกัด 5000 ตัวอักษร/อัน · บิล 200 รายการ ≈ 11,500
 *             เดิมยัดก้อนเดียว → LINE ตอบ 400 → ตกไปข้อความสั้นที่ "ไม่มีรายการสินค้าเลย"
 *             ตอนนี้แบ่ง ≤4600 ตัวอักษร/ก้อน สูงสุด 5 ก้อน (buildOrderTextChunks_) ครบทุกรายการ
 *          2) ตะกร้าใหญ่ (>SUPA_DRAFT_MAX=60 รายการ) ข้าม Supabase ตอน draft — mirror ทีเดียวตอนกดยืนยัน
 *             (เดิมกด +/- ทีนึง = ลบ+เขียนใหม่ทั้งบิล → timeout/แถวเบิ้ล · ร้านส่งกันไปแล้วตั้งแต่ v1.42)
 *          3) 🐛 ลงทะเบียน: "ภ.พ.20/เลขบัตร" ไม่เคยถูกบันทึกเลย (คีย์ในโค้ดเขียน "เลขบัตร/ภพ.20" สลับข้างกับหัวชีท
 *             → ว่าง 100% ทั้ง 993 แถว) · + เขียนคอลัมน์ "รหัสร้าน" ที่ลูกค้าเลือกร้านเดิมจากระบบ
 *   v1.52: 🚚 แจ้งเตือนออเดอร์เข้า Discord แยกห้องด้วย "คลังส่ง" (เดิมใช้คลังเซลล์ → เข้าห้องผิด)
 *          เช่น เซลล์ W3 คลังส่ง W4 → เข้าห้อง #order-roo-w4 · ในข้อความโชว์ทั้งคลังเซลล์และคลังส่ง
 *   v1.51: 📢 "สินค้าแนะนำ" เด้งเข้าห้อง Discord ของตัวเอง (แยกจากห้องออเดอร์)
 *   v1.50: 🐛 "แนะนำแล้วไม่ลงชีท ไม่ส่ง Discord" — v1.47 กันซ้ำด้วยบาร์โค้ดอย่างเดียว
 *          ใครแนะนำสินค้าที่เคยมีคนแนะนำแล้ว = เงียบ ไม่เขียนอะไร แต่แอปขึ้นหน้าขอบคุณ (no-cors อ่านคำตอบไม่ได้)
 *          → กันซ้ำเป็น "บาร์โค้ด + ร้าน" · + doGet suggestCheck ให้แอปเช็คได้จริง
 *   v1.49: 🔑 DriveApp ต้องใช้ scope 'drive' เต็ม — 'drive.file' ที่ใส่ไว้ใน v1.48 ใช้ไม่ได้
 *          (log: Specified permissions are not sufficient to call DriveApp.createFolder)
 *   v1.48: 🖼️ ชีทสินค้าแนะนำ — รูปไม่ขึ้นเพราะ manifest ไม่มีสิทธิ์ Drive (DriveApp โยน error โดน catch กลืน)
 *          + scope drive.file · จำ folder id · อัปล้มเขียนสาเหตุลง "หมายเหตุ"
 *          + เวลา/รหัสร้าน/เบอร์/บาร์โค้ด เป็นข้อความ (เวลา 15.02 เคยกลายเป็น 15.2 · เบอร์ 0 หน้าหาย)
 *          + authorizeDrive() ขอสิทธิ์ · fixSuggestFormat() ซ่อมแถวเก่า
 *   v1.47: 💡 "สินค้าแนะนำ" — ลูกค้าสแกนไม่เจอบาร์ → เสนอสินค้า (ชื่อ+ราคา+รูปหน้า/หลัง)
 *          ชีท "สินค้าแนะนำ" สร้างเองครั้งแรกที่มีคนส่ง · รูปเก็บ Drive ชีทเก็บลิงก์ · ไม่มีคอลัมน์สถานะ
 *          บาร์โค้ดที่เคยแนะนำแล้วไม่เขียนซ้ำ + เด้งเข้า Discord ห้องตามคลัง
 *   v1.46: 🛠️ เมนู "ซ่อมข้อมูล" ในชีท — ล้างแถวเบิ้ล / ดันขึ้น Supabase / เติมรหัสบรรทัด / ซ่อมคลัง / ตรวจ gid
 *          กดจากในชีทได้เลย มีป๊อปอัปบอกผล ไม่ต้องเข้า Apps Script ไปหาชื่อฟังก์ชัน
 *   v1.45: 🧨 ต้นตอจริงของ "DELETE พัง (network)" = URL ยาวเกินลิมิต UrlFetchApp (~2KB)
 *          บิล 373 แถว ยัด id ทั้งหมดใน URL เดียว = ~2.7KB → พังทุกครั้ง ซ่อมไม่ได้เลย
 *          → ลบทีละก้อน 120 id + ดึง prev ใส่ limit=5000 (เดิม PostgREST ตัดที่ 1000 เงียบ ๆ)
 *   v1.44: 🧭 แก้ gid สำรองของแท็บ "order" ที่ผิดมาตลอด (1594322176 → 1594522176 · ของเดิมไม่มีอยู่จริง)
 *          + ใส่ gid สำรองให้แท็บ "Order ร้านส่ง" (288498548) ทุกจุดที่เคยหาด้วยชื่ออย่างเดียว
 *          + checkSheetGids() ไว้ตรวจว่าชื่อแท็บกับ gid ยังชี้ที่เดียวกัน
 *   v1.43: 🧹 fixDupBills() ล้างแถวเบิ้ลใน Supabase (เขียนทับจากชีททีละบิล · แถวจัดแล้วไม่โดนแตะ)
 *          + fixOrphanBills() ลบบิลที่ไม่มีในชีทแล้ว (⚠️ ลบอย่างเดียว)
 *   v1.42: 🛒 ร้านส่ง — ตะกร้า (draft) ลงชีทอย่างเดียว · กดยืนยันแล้วค่อยขึ้น Supabase
 *          ลูกค้าร้านส่งสั่งทีละ 200+ รายการแล้วค้างหลายวัน → เดิมขยับตะกร้าทีนึงเขียน Supabase ใหม่ทั้งบิล
 *          ตะกร้าร่วมข้ามเครื่องอ่านจากชีทอยู่แล้ว (getPendingFor) → ลูกค้าไม่กระทบ
 *   v1.41: 🩹 แก้ "Supabase mirror ล้ม" เด้งรัว + แถวเบิ้ล
 *          ① ยิง INSERT ซ้ำต้องลบก่อนเสมอ (รอบก่อนอาจเข้าไปแล้วแต่คำตอบหาย → เบิ้ล 221→373 แถว)
 *          ② ตัวกันสแปมแจ้งเตือนย้ายจาก ScriptProperties → CacheService (เดิมหลาย execution หลุดพร้อมกัน)
 *   v1.40: 🔖 คอลัมน์ lineId = "รหัสบรรทัดจริง" <orderId>-001 แบบเดียวกับ Sales App
 *          เดิมเก็บ LINE userId (ซ้ำกับคอลัมน์ email · ทุกแถวของร้านเดียวกันค่าเหมือนกันหมด) → ไล่บั๊ก/จับคู่แถวยาก
 *          + fixLineIds() เติมรหัสให้แถวเก่าในชีท (previewFixLineIds() = ดูก่อน)
 *   v1.39: 🏭 ยึด Data Center ทั้ง 2 คอลัมน์ — 'คลัง' = คลังเซลล์ · 'คลังส่ง' = คลังส่ง (ผู้ใช้สั่ง 11/08)
 *          เดิม 'คลัง' ได้ค่ามาจากชีท Users (คอลัมน์คลังส่งของเซลล์) → ผิด 1,429 แถว (ROW301/ROW304 ควร W3 แต่ลง W1)
 *          fixShipWarehouse() ซ่อมทั้ง 2 คอลัมน์แล้ว
 *   v1.38: 🚚 "คลังส่ง" มาจาก Data Center (รหัสเซลล์ → คลังส่ง) ไม่ใช่ก็อปคลังของร้าน/เซลล์อีกต่อไป
 *          เจอจริง 7 รหัสที่คลังเซลล์ ≠ คลังส่ง (เช่น ROW301 W3→W1) ทำให้ 90 แถว/10 บิล ลงคลังส่งผิด
 *          + fixShipWarehouse() ซ่อมแถวเก่า (previewFixShipWarehouse() = ดูก่อนไม่เขียน)
 *   v1.37: 👤 ร้านส่งที่แตกหลายตัวตน — เซลล์/รหัสเซลล์/ชื่อรูท/วันส่ง/คลัง ตาม "รหัสร้านของบรรทัดนั้น"
 *          เดิมหาครั้งเดียวจากตัวตนหลัก → บรรทัด (FN) ได้เซลล์ของร้านหลักติดไป (ร้าน มีโชค (FN) = คุณ สุรัตน์ แต่ลง คุณ นพดล)
 *          + fixSpecialSalesman() ซ่อมแถวเก่า (เมนู 🔄 Back-fill)
 *   v1.36: 🧾 คอลัมน์ "วันกำหนดส่ง" = "กลุ่มบิล 1-4" ของร้านส่งที่ใช้เงื่อนไขเครดิต (เครดิต×VAT)
 *          1,2 = ชื่อ (เครดิต) · 3,4 = ชื่อปกติ → แอดมินแยกได้ 4 ใบ ทั้งที่มี 2 รหัสร้าน · ตั้ง format '@' กันกลายเป็นวันที่
 *   v1.35: 🏷️ ล็อกชื่อผู้ส่ง Discord = "Roo" ทุกห้อง (webhook ใหม่ Discord ตั้งชื่อสุ่มให้ เช่น "Spidey Bot")
 *   v1.34: ✅ เปิดใช้ห้อง #order-roo-w4 จริง · ที่ตก (คลังยังไม่มีห้อง / ร้านไม่มีคลัง) = ห้อง W1 ทั้งหมด
 *   v1.33: 📢 แจ้งเตือน Discord แยกห้องตามคลัง (W1→#order-roo-w1 ... W4→#order-roo-w4)
 *          คลังที่ยังไม่ตั้ง webhook → ตกห้องกลางเหมือนเดิม + ติดป้ายบอกคลัง (ไม่มีทางหาย) · testDiscordRooms() ไว้ทดสอบ
 *   v1.32: 🔐 แถวที่ "จัดแล้ว" = ล็อกถาวร — mirror ไม่ลบ ไม่เขียนทับอีกเลย (id คงที่ picker มาร์คติด)
 *          + คืนสถานะจัด/แอดมินจัด/วันสั่งจัด/เวลาสั่งจัด กลับไปเขียนลง Google Sheet ให้เห็นในชีทด้วย
 *          + purgeOrdersBeforeAug() ล้างออเดอร์เก่าออกจากชีท+Supabase (รีเซ็ตระบบ)
 *   v1.31: 🛡️ ปิด 2 ช่องโหว่จากการตรวจรอบ 2
 *          ① DELETE/INSERT ของ Supabase mirror ไม่มี try ครอบ — network throw หลัง DELETE ผ่าน = ทั้งบิลหายเงียบ
 *          ② สแตมป์ "จัดแล้ว" คืนทั้งบิล → บรรทัดที่แอดมินตัดออกถูกมาร์คว่าจัดแล้วด้วย · เปลี่ยนเป็นจับคู่รายบรรทัด
 *   v1.30: 🔄 เมนู Back-fill เติม "คลังส่ง / ชื่อรูท / วันส่ง" เพิ่ม (เดิมเติมแค่ รหัสร้าน+เซลล์+คลัง+ชื่อร้าน)
 *          จับร้านเหมือนเดิม: email(uid) → ไม่เจอใช้ชื่อร้าน → ได้รหัสร้าน → หาต่อในชีท Customer
 *   v1.29: 🚚 fix "วันส่ง/ชื่อรูท ไม่ลงชีท order" — custRouteShip_ เดิมอ่านทั้งชีท Customer ทุกคอลัมน์
 *          (รวมคอลัมน์ 'รูป' base64) → พังเป็นครั้งคราวแล้วแคชค่าว่างไว้ 10 นาที = ออเดอร์ช่วงนั้นว่างหมด
 *          ตอนนี้ TextFinder + อ่านเฉพาะคอลัมน์ที่ใช้ + แคชเฉพาะตอนหาเจอ · เติมค่าให้แถวเดิมตอน confirm ด้วย
 *          + fixRouteShipColumn() ซ่อมแถวเก่า (รันมือ)
 *   v1.28: 🧷 คืนสถานะ "จัดแล้ว/นำเข้าแล้ว" ของ Pre-order Picker แยกตาม billId (เดิมยึดทั้ง orderId
 *          → บิลรอบใหม่ได้สแตมป์ของรอบก่อนติดมา ทั้งที่แอดมินไม่เคยกด)
 *   v1.27: 🧾 billId = เลขบิล "ต่อการกดยืนยัน 1 ครั้ง" (ORD...-1, -2, -3) — เดิม billId = orderId เป๊ะ
 *          ทำให้ลูกค้าที่ยืนยันทีละส่วนหลายรอบ ได้เลขบิลเดียวกันหมด → Pre-order Picker รวมเป็นบิลเดียว
 *          ทั้งที่รอบก่อนอาจนำเข้า B-Plus ไปแล้ว · orderId คงเดิม · แถวเก่า (billId = orderId) ปล่อยไว้ตามเดิม
 *   v1.26: 🔔 แจ้งเตือน — กันส่งบิลเข้าไลน์ผิดร้าน (รหัสร้านว่าง / ชื่อร้านซ้ำ) + เตือน 18:00 ไม่ล่มทั้งชุดเมื่อ ScriptProperties เต็ม (+ ล้าง flag เก่าอัตโนมัติ)
 *   v1.25: 🪞 Supabase mirror ทนทาน — เช็ค HTTP ทุกครั้ง + retry + กู้คืนถ้า insert ล้ม + แจ้ง Discord (เดิมหายเงียบ)
 *          · อ่านเฉพาะแถวของบิลด้วย TextFinder (เดิมอ่านทั้งชีททุกครั้งที่ตะกร้าขยับ) · มิเรอร์ทุกแถวรวมสถานะว่าง · resync รันต่อจากที่ค้างได้
 *   v1.24: 🕘 เวลาในชีท "ครบทุกหลัก" เสมอ (09.07 / 10.12 / 23.09 / 11.00)
 *          เดิมชีทกลืนเวลาที่เป็นข้อความให้กลายเป็นตัวเลข → 09.07=9.07 · 14.30=14.3 · 11.00=11 (เรียงเวลาเพี้ยน อ่านยาก)
 *          ① writeOrderToSheet ตั้ง format '@' คอลัมน์เวลา ทั้งตอน append แถวใหม่และตอนอัปเดตแถวเดิม
 *          ② helper hhmm_() ประกอบเวลากลับให้ครบหลัก (นาทีเดิม 2 หลักเสมอ → ".3" = 30 นาที) ใช้ตอนส่งขึ้น Supabase + แท็บสรุปออเดอร์
 *          ③ fixTimeColumn() — รันมือครั้งเดียว ซ่อมแถวเก่าทั้งชีท
 *   v1.23: 🎯 fix "กดยืนยันแล้วสถานะไม่เปลี่ยน รออนุมัติ→อนุมัติ" (ต้นเหตุจริง = แอปเช็คสถานะระดับบิล
 *          บิลที่ยืนยันบางส่วนมี "อนุมัติ" ปนอยู่ → แอปคิดว่าส่งแล้ว ไม่ส่งจริง + ล้างตะกร้า) — 3 จุด:
 *          1) getOrderStatus คืน lines:[{k,st}] สถานะ "รายชิ้น" (lineKey บาร์โค้ด|ขาย/แถม|หน่วย) + หาแถวด้วย TextFinder (เร็ว)
 *             → แอป v3.74 verify เฉพาะชิ้นที่สั่งรอบนี้ ไม่หลงธง approved ของรอบก่อน
 *          2) dedup ตัดซ้ำเฉพาะ "บิลเดิม" (orderId เดิม) — บิลใหม่รายการเหมือนเดิมใน 5 นาที = ตั้งใจสั่งซ้ำ ต้องเขียนจริง
 *          3) ScriptProperties พัง/เต็ม → ข้าม dedup แล้วเขียนออเดอร์ต่อ (เดิม throw = ออเดอร์ล่มทั้งใบ)
 *   v1.22: ⏱️ fix "กดยืนยันแล้วหมุนค้าง / อนุมัติไม่ลงชีท" (บิลใหญ่) — 3 จุด:
 *          1) writeOrderToSheet เขียนแบบ batch: 1 ครั้ง/คอลัมน์ + แถวใหม่ยิงทีเดียว (เดิม setValue ทีละช่อง = บิล 30-50 รายการใช้ 30-90 วิ
 *             → แอปรอยืนยันไม่ทัน ขึ้น "เน็ตไม่เสถียร" ทั้งที่ยังเขียนอยู่) · ตอนนี้จบใน 2-4 วิ ไม่ว่าบิลกี่รายการ
 *          2) SpreadsheetApp.flush() ก่อนคืนค่า → getOrderStatus เห็น "อนุมัติ" ทันที ไม่ต้องรอ LINE/Supabase ที่ทำต่อท้าย
 *          3) dedup กันออเดอร์เบิ้ล: ตัดทิ้งเฉพาะเมื่อบิลก่อนหน้า "อนุมัติ" ในชีทแล้วจริง (เดิมตัดทันทีที่ลายเซ็นซ้ำ
 *             → รอบก่อนล้มกลางทาง = ลูกค้ากดซ้ำก็ไม่มีอะไรเขียน หมุนค้างจนครบ 5 นาที)
 *   v1.21: 🧾 fix สรุปไม่ส่ง (บิลใหญ่) + ออเดอร์เบิ้ล — pushLineOrder จำกัด Flex 20 รายการ (บิลเยอะ Flex เกินลิมิต LINE → push ล้มเงียบ)
 *          + เช็ก response/log + ส่งข้อความธรรมดาสำรองถ้า Flex ล้ม (กันสรุปหาย) · dedup ใช้ uid/รหัสร้านได้ถ้าไม่มีเบอร์ + ขยาย 2→5 นาที
 *   v1.20: ⭐ back-fill ย้อนหลัง — ร้านที่สั่งตอนยังไม่มีรหัส พอเปิดร้านใน B-Plus แล้วกรอกรหัสในชีทลงทะเบียน
 *          → เติม "รหัสร้าน+เซลล์+รหัสเซลล์+คลัง+ชื่อร้าน" ให้ออเดอร์เก่า (ชีท order + Supabase roo_sales)
 *            · รหัสร้าน: email(=uid)→ชื่อร้าน (ชีทลงทะเบียน) · เซลล์/คลัง: จากรหัสร้าน (Customer sheet เหมือน order จริง ผ่าน resolveSpecialSalesman_)
 *          Auto: onRegCodeEdit (แก้คอลัมน์ "รหัสร้าน" ในชีทลงทะเบียน) · Nightly+ติดตั้ง: setupBackfillNightly() · มือ: backfillShopCodesAll()
 *   v1.19: ☑️ partial-checkout: ไม่ติ๊ก+กดสั่ง → คงเป็น "รออนุมัติ" (ไม่ใช่ "ไม่อนุมัติ") · "ไม่อนุมัติ" เฉพาะตอนกดลบ(🗑)
 *          - writeOrderToSheet: เลิก block ทั้งบิลด้วย skipIfConfirmed → freeze เฉพาะแถว "อนุมัติ" (draft ค้างไม่ resurrect · แก้/ลบ ชิ้นที่เหลือได้)
 *          - LINE/Discord/ลายเซ็นกันซ้ำ: นับ/โชว์เฉพาะ "อนุมัติ" (ไม่รวมรออนุมัติที่ไม่ติ๊ก)
 *   v1.18: 🪞 fix Supabase เด้งสถานะ — syncOrderIdToSupabase มิเรอร์ชีท 1:1 (delete orderId + insert ชุดจากชีท)
 *          เดิมใช้ upsert on_conflict=rowkey (rowkey=orderId#เลขแถว) → ถ้าไม่มี unique index จะ 400 เงียบ / เลขแถวเลื่อนก็เพี้ยน
 *          → กด "ไม่อนุมัติ" แล้วสั่งตัวเดิมซ้ำ Supabase ไปแก้แถวเก่าเป็น "รออนุมัติ" (ผิด). ตอนนี้ = แถวใหม่ตามชีท (ถูก)
 *   v1.17: SUPA_ALL=true — mirror ชีท↔Supabase ทุกสถานะ (draft/อนุมัติ/ไม่อนุมัติ) + ร้านส่ง→roo_special_sales
 *          + auto-prune หมุนเวียน (อนุมัติ/ไม่อนุมัติ 2 เดือน · รออนุมัติ 4 เดือน) — setupPruneTrigger()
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

 function testMirrorDraft(){
  var d = { orderId:'TESTDRAFT-'+new Date().getTime(), uid:'Utest0000', customerName:'ร้านทดสอบ',
            salemanName:'ทดสอบ (ROO)', salemanCode:'ROW999', warehouse:'W1', shopCode:'',
            deliver:'ส่งถึงร้านลูกค้า', note:'', status:'รออนุมัติ',
            items:[ {barcode:'8850000000001', name:'คาราบาวแดง 150มล.', type:'ขาย', unit:'ลัง', qty:10, price:423, total:4230, status:'รออนุมัติ', promo:''} ] };
  var now=new Date();
  var rows=(d.items||[]).map(function(it){
    return {'วัน':Utilities.formatDate(now,'Asia/Bangkok','yyyy-MM-dd'),'เวลา':Utilities.formatDate(now,'Asia/Bangkok','HH.mm'),'email':d.uid||'','ชื่อ-สกุล':stripHonorific_(d.salemanName),'รหัสเซลล์':d.salemanCode||'','คลัง':d.warehouse||'','ชื่อร้าน':d.customerName||'','รหัสร้าน':d.shopCode||'','รูปแบบ':it.type||'','Barcode':String(it.barcode||''),'ชื่อสินค้า':it.name||'','ยกเลิก':'','จำนวน':Number(it.qty)||0,'หน่วย':it.unit||'','ราคา':Number(it.price)||0,'ยอดเงินรวม':Number(it.total)||0,'orderId':d.orderId||'','หมายเหตุ':_noteTxt_(d.note),'คลังส่ง':d.warehouse||'','สถานะอนุมัติ':it.status||d.status||'','โปรที่ใช้':it.promo||'','lineId':d.uid||'','billId':d.orderId||'','รูปแบบการจัดส่ง':d.deliver||''};
  });
  var resp=UrlFetchApp.fetch(SUPABASE_URL+'/rest/v1/roo_sales', {method:'post',contentType:'application/json',headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+SUPABASE_KEY,Prefer:'return=minimal'},payload:JSON.stringify(rows),muteHttpExceptions:true});
  Logger.log('rows='+rows.length+' → HTTP '+resp.getResponseCode()+'   BODY: '+resp.getContentText());
}

// ───── ชีทปลายทาง ─────
var REG_SPREADSHEET_ID = '18RSfuDdCadccWS_3v_Ggi70_X8FGEIVGrGUedkQLYUw';
var REG_SHEET_GID      = 1357794184;   // แท็บหน้าลงทะเบียน
var ORDER_SHEET_NAME   = 'order';      // แท็บเก็บออเดอร์ (ชื่อแท็บจริง)
var ORDER_SHEET_GID    = 1594522176;   // สำรอง: เผื่อเปลี่ยนชื่อแท็บ (⭐ v1.44 แก้จาก 1594322176 ที่ไม่มีอยู่จริง — เช็คแล้ว HTTP 400)
var SPECIAL_ORDER_SHEET_NAME = 'Order ร้านส่ง';   // แท็บออเดอร์ร้านพิเศษ (หัวคอลัมน์เหมือน order ทุกอย่าง)
var SPECIAL_ORDER_SHEET_GID  = 288498548;        // ⭐ v1.44 สำรองเผื่อเปลี่ยนชื่อแท็บ (เดิมไม่มีเลย → เปลี่ยนชื่อเมื่อไหร่ ร้านส่งพังทันที)
var CUSTOMER_SHEET_GID = 1169768881;   // ชีท Customer (รหัส บีพลัส, เซลล์ผู้ดูแล, WH)
var USERS_SHEET_ID     = '1M6HdISsLN684qRWyQ73CA4AmUzmYtZaOlffDJXZZIXQ';   // ชีท Users (ชื่อ-สกุล → รหัสเซลล์ HSW/PMW)
var SPECIAL_SHEET_GID  = 1471115272;   // ชีท "ร้านทำราคาพิเศษ" (เบอร์, รหัสร้าน, ชื่อร้าน, User ID, ใบกำกับ, Step, ... , Direct)
var DATA_CENTER_GID    = 467187215;    // ชีท Data Center (map ชื่อเซลล์ → SLMN_CODE/SLMN_NAME ; รหัส ROO ขึ้นต้น "R")

// ───── LINE Messaging API ─────  ⚠️ ใส่ token จริงกลับ
var LINE_TOKEN = 'PASTE_LINE_MESSAGING_API_CHANNEL_ACCESS_TOKEN';

// ───── Discord (แจ้งเตือน "เปิดร้านค้าใหม่") ─────  ⚠️ ใส่ URL จริงกลับ
var DISCORD_WEBHOOK = 'PASTE_DISCORD_WEBHOOK_URL';
var DISCORD_WEBHOOK_ORDER = 'PASTE_DISCORD_WEBHOOK_ORDER_URL';  // ห้องกลาง (order-roo-w1) — ใช้แจ้งเตือนระบบ (Supabase ล้ม ฯลฯ) + ด่านสุดท้ายถ้า W1 ไม่ได้ตั้ง

/* ⭐ v1.33 — แยกห้องแจ้งเตือนออเดอร์ "ตามคลัง"
   วิธีเอา URL: Discord → คลิกขวาที่ห้อง → แก้ไขช่อง → การผสานรวม (Integrations) → เว็บฮุค → เว็บฮุคใหม่ → คัดลอก URL เว็บฮุค
   ช่องไหนยังเป็น PASTE_... = ยังไม่ตั้ง → ออเดอร์คลังนั้น "ลงห้อง W1" (ไม่หาย) พร้อมป้ายบอกคลัง
   ออเดอร์ที่ร้านยังไม่มีคลัง ก็ลงห้อง W1 เหมือนกัน · ตั้งทีละห้องได้เลย ไม่ต้องรอครบทั้ง 4 */
var DISCORD_WEBHOOK_ORDER_W1 = 'PASTE_DISCORD_WEBHOOK_ORDER_W1';   // #order-roo-w1
var DISCORD_WEBHOOK_ORDER_W2 = 'PASTE_DISCORD_WEBHOOK_ORDER_W2';   // #order-roo-w2  (ยังไม่มีห้องนี้ใน Discord — สร้างห้องก่อน)
var DISCORD_WEBHOOK_ORDER_W3 = 'PASTE_DISCORD_WEBHOOK_ORDER_W3';   // #order-roo-w3  (ยังไม่มีห้องนี้ใน Discord — สร้างห้องก่อน)
var DISCORD_WEBHOOK_SUGGEST  = 'PASTE_DISCORD_WEBHOOK_SUGGEST';   // ⭐ v1.51: ห้อง "สินค้าแนะนำ" โดยเฉพาะ (แยกจากห้องออเดอร์ จะได้ไม่จมหาย)
var DISCORD_WEBHOOK_ORDER_W4 = 'PASTE_DISCORD_WEBHOOK_ORDER_W4';   // #order-roo-w4 ✅ ใช้งานแล้ว

// ───── Supabase (เก็บออเดอร์ลงฐานข้อมูลด้วย — dual-write) ─────
// SUPABASE_URL = Project URL (เช่น https://abcd.supabase.co)
// SUPABASE_KEY = service_role key (Settings > API) — เก็บใน .gs เท่านั้น ห้ามใส่ในฝั่งเว็บ
var SUPABASE_URL = 'https://ncmgqigufxmlgiqfisdf.supabase.co';
var SUPABASE_KEY = 'PASTE_SERVICE_ROLE_KEY';
// ✅ สวิตช์ Supabase — เปิดแล้ว (ต้องรัน SQL เตรียมตาราง+คอลัมน์ก่อน — ดู _SUPABASE-SETUP.sql):
//   true  = mirror ชีทลง Supabase ทุกสถานะ (รออนุมัติ/อนุมัติ/ไม่อนุมัติ) · draft ในตะกร้าเข้าทันที · ร้านส่ง→roo_special_sales
//   false = พฤติกรรมเดิม (roo_sales เฉพาะ "อนุมัติ" · ร้านส่งไม่เข้า Supabase)
var SUPA_ALL = true;
/* ⭐ v1.53 — ตะกร้าที่ใหญ่เกินนี้ (จำนวนรายการ) จะ "ไม่" mirror ขึ้น Supabase ตอน draft
   (ทุกครั้งที่ลูกค้ากด +/- = ลบทั้งบิล+เขียนใหม่ทั้งบิล — บิล 200 รายการยิงถี่ ๆ = timeout/แถวเบิ้ล)
   ยังลงชีทครบเหมือนเดิม และ mirror ทีเดียวตอนกดยืนยัน · ร้านส่งข้ามอยู่แล้วทุกขนาด (v1.42) */
var SUPA_DRAFT_MAX = 60;
/* 🪪 v2.35 — "ช่องตัวตนของแถว" = ใคร/ร้านไหน/คลังอะไร
   ไม่เกี่ยวกับ จำนวน/ราคา/สถานะจัด → แก้ได้โดยไม่กระทบใบจัดของหรือยอดเงินเลย */
var SUPA_ID_COLS = ['ชื่อ-สกุล','รหัสเซลล์','คลัง','ชื่อร้าน','รหัสร้าน','คลังส่ง'];
function _idNorm_(v){ if(v==null) return ''; return String(v).trim().replace(/\.0$/,''); }
/* PATCH ทีละก้อน — PATCH "อัปเดตได้อย่างเดียว insert ไม่ได้"
   → ต่อให้ยิงซ้ำ/ยิงพลาด ก็สร้างแถวเบิ้ลไม่ได้เลย (ต่างจาก mirror ที่เป็น delete+insert)
   ⚠️ ก้อนละ 100 id — UrlFetchApp ยิง URL ยาวได้จำกัด ~2KB (บทเรียน v1.45) */
function _supaPatchIds_(table, ids, obj){
  if(!ids || !ids.length) return 0;
  var base = SUPABASE_URL + '/rest/v1/' + table;
  var HW = { apikey:SUPABASE_KEY, Authorization:'Bearer '+SUPABASE_KEY, Prefer:'return=minimal' };
  var n = 0;
  for (var i=0; i<ids.length; i+=100){
    var part = ids.slice(i, i+100);
    try{
      var r = UrlFetchApp.fetch(base + '?id=in.(' + part.join(',') + ')',
        { method:'patch', contentType:'application/json', headers:HW, payload:JSON.stringify(obj), muteHttpExceptions:true });
      var c = r.getResponseCode();
      if (c>=200 && c<300) n += part.length;
      else Logger.log('[patchId] HTTP ' + c + ' · ' + table + ' · ' + String(r.getContentText()).slice(0,200));
    }catch(e){ Logger.log('[patchId] ' + e); }
  }
  return n;
}
/* ── ทดสอบ: เลือกฟังก์ชันนี้ใน Apps Script แล้วกด Run → ดู Execution log ว่าได้ HTTP อะไร ── */
function testSupabaseInsert(){
  var row = { 'วัน':Utilities.formatDate(new Date(),'Asia/Bangkok','yyyy-MM-dd'), 'เวลา':'TEST',
              'orderId':'TEST-'+new Date().getTime(), 'ชื่อสินค้า':'ทดสอบ Supabase (ลบทิ้งได้)',
              'จำนวน':1, 'ราคา':0, 'ยอดเงินรวม':0, 'สถานะอนุมัติ':'รออนุมัติ' };   // คอลัมน์ไทยให้ตรงตาราง
  var resp = UrlFetchApp.fetch(SUPABASE_URL + '/rest/v1/roo_sales', {
    method:'post', contentType:'application/json',
    headers:{ apikey:SUPABASE_KEY, Authorization:'Bearer '+SUPABASE_KEY, Prefer:'return=representation' },
    payload: JSON.stringify([row]), muteHttpExceptions:true
  });
  Logger.log('URL = ' + SUPABASE_URL);
  Logger.log('KEY ตั้งค่าแล้ว? = ' + (SUPABASE_KEY && SUPABASE_KEY.indexOf('PASTE')<0));
  Logger.log('SUPA_ALL = ' + SUPA_ALL);
  Logger.log('HTTP ' + resp.getResponseCode() + '   (201=สำเร็จ · 401/403=key ผิด · 400=คอลัมน์ไม่ตรง)');
  Logger.log('BODY ' + resp.getContentText());
}
// ▶ ทดสอบตัว "ตะกร้า→Supabase" ตัวจริง (payload 24 คอลัมน์เหมือนสั่งจริง) — Run แล้วดู log [pushSupa POST]
function testMirrorDraft(){
  var d = { orderId:'TESTDRAFT-'+new Date().getTime(), uid:'Utest0000', customerName:'ร้านทดสอบ mirror',
            salemanName:'ทดสอบ (ROO)', salemanCode:'ROW999', warehouse:'W1', shopCode:'',
            deliver:'ส่งถึงร้านลูกค้า', note:'', status:'รออนุมัติ',
            items:[ {barcode:'8850000000001', name:'คาราบาวแดง 150มล.', type:'ขาย', unit:'ลัง', qty:10, price:423, total:4230, status:'รออนุมัติ', promo:''} ] };
  pushOrderToSupabase(d, 'roo_sales');
  Logger.log('↑ ดู [pushSupa POST] : 201=เข้าแล้ว · 400=อ่าน BODY ว่าคอลัมน์ไหนพัง');
}
function pushOrderToSupabase(d, table){
  table = table || 'roo_sales';   // ROO ปกติ = roo_sales / ร้านส่ง = roo_special_sales
  if(!SUPABASE_URL || SUPABASE_URL.indexOf('PASTE')>=0 || !SUPABASE_KEY || SUPABASE_KEY.indexOf('PASTE')>=0) return; // ยังไม่ตั้งค่า
  var now = new Date();
  var dateISO = Utilities.formatDate(now,'Asia/Bangkok','yyyy-MM-dd');
  var timeStr = Utilities.formatDate(now,'Asia/Bangkok','HH.mm');
  var rows = (d.items||[]).filter(function(it){ var st=String(it.status||d.status||''); return SUPA_ALL ? !!st : st==='อนุมัติ'; }).map(function(it){   // SUPA_ALL=true: เข้าทุกสถานะ (รออนุมัติ=draft/ไม่อนุมัติ=ลูกค้าลบ/อนุมัติ) / false: เฉพาะอนุมัติ (เดิม)
    return {
      'วัน': dateISO, 'เวลา': timeStr, 'email': d.uid||'',
      'ชื่อ-สกุล': stripHonorific_(d.salemanName), 'รหัสเซลล์': d.salemanCode||'',
      'คลัง': (sellWhFor_(d.salemanCode) || d.warehouse || ''), 'ชื่อร้าน': d.customerName||'', 'รหัสร้าน': d.shopCode||'',   // v1.39
      'รูปแบบ': it.type||'', 'Barcode': String(it.barcode||''), 'ชื่อสินค้า': it.name||'',
      'ยกเลิก': '',                                      // ว่าง = ไม่ยกเลิก
      'จำนวน': Number(it.qty)||0, 'หน่วย': it.unit||'',
      'ราคา': Number(it.price)||0, 'ยอดเงินรวม': Number(it.total)||0,
      'orderId': d.orderId||'', 'หมายเหตุ': d.note||'',
      'คลังส่ง': resolveShipWh_(d.shopCode, d.customerName, d.salemanCode, d.shipWh, d.warehouse)   /* v2.30 */, 'สถานะอนุมัติ': it.status||d.status||'',   // v1.38 · v2.12 คลังส่งของร้านมาก่อน
      'โปรที่ใช้': it.promo||'', 'lineId': d.uid||'', 'billId': d.orderId||'',
      'รูปแบบการจัดส่ง': d.deliver||''
    };
  });
  if(!rows.length) return;
  var base = SUPABASE_URL + '/rest/v1/' + table;
  // ── กันออเดอร์ซ้ำ: ลบแถวเดิมของ orderId นี้ก่อน แล้วค่อยเขียนชุดใหม่ → เหลือชุดเดียวเสมอ ──
  var oid = d.orderId || '';
  if(oid){
    var _del = UrlFetchApp.fetch(base + '?orderId=eq.' + encodeURIComponent(oid), {
      method:'delete',
      headers:{ apikey:SUPABASE_KEY, Authorization:'Bearer '+SUPABASE_KEY, Prefer:'return=minimal' },
      muteHttpExceptions:true
    });
    if(_del.getResponseCode()>=300) Logger.log('[pushSupa DELETE] '+table+' HTTP '+_del.getResponseCode()+' '+_del.getContentText());
  }
  var _post = UrlFetchApp.fetch(base, {
    method:'post', contentType:'application/json',
    headers:{ apikey:SUPABASE_KEY, Authorization:'Bearer '+SUPABASE_KEY, Prefer:'return=minimal' },
    payload: JSON.stringify(rows), muteHttpExceptions:true
  });
  Logger.log('[pushSupa POST] '+table+' rows='+rows.length+' → HTTP '+_post.getResponseCode()+' '+_post.getContentText());
}

function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    if (Array.isArray(data.events)) return handleLineWebhook(data);   // LINE webhook (follow/unfollow) — เก็บ User ID
    if (data.action === 'register') return json(handleRegister(data));
    if (data.action === 'order')    return json(handleOrder(data));
    if (data.action === 'resyncOrder') return json(handleResyncOrder(data));   /* 🔁 v1.82: ซ่อม mirror รายบิล (ชีท→Supabase) */
    if (data.action === 'auditIdentity') return json(auditSupaIdentity_(Number(data.days)||0, !!data.apply));   /* 🪪 v2.35: เทียบ/ซ่อม ชื่อร้าน-เซลล์-คลัง ให้ตรงชีท */
    if (data.action === 'pdpaConsent') return json(handlePdpaConsent(data));
    if (data.action === 'pdpaWithdraw') return json(handlePdpaWithdraw(data));   /* 🗑️ v1.98: ถอนความยินยอม/ลบแถวทดสอบ */   /* 📋 v1.96: ความยินยอม PDPA */
    /* 🏪 v2.01 — ย้ายบิลไป "Order ร้านส่ง" + คิดราคา Step ใหม่ (เดิมสั่งได้แค่จากเมนูในชีท)
       ต้องส่ง orderIds + phone ที่มีอยู่จริงในชีทร้านทำราคาพิเศษ · ไม่ส่ง run:true = ดูผลก่อน (dry) */
    if (data.action === 'moveToSpecial')
      return json({ ok:true, dry:(data.run !== true),
                    result: moveOrdersToSpecial(String(data.orderIds||''), String(data.phone||''), { dry:(data.run !== true) }) });
    /* ♻️ v2.05 — ดึงของที่ถูกยกเลิก (ไม่อนุมัติ) กลับมาเป็น "รออนุมัติ" ตามเลขแถวที่ระบุ
       ใช้กู้เคสตะกร้าโดนเครื่องอื่นล้าง (ก่อนแพตช์ v2.04) โดยไม่ต้องให้ลูกค้าคีย์ใหม่
       ระบุแถวตรง ๆ เท่านั้น (ไม่เดาเอง) + ต้องบอก orderId กำกับกันพลาดแถวอื่น */
    if (data.action === 'interest') return json(handleInterest(data));       /* 💛 v2.18: ลูกค้ากดสนใจสินค้า */
    if (data.action === 'intDel') return json(intDeleteRows_(data));         /* 💛 v2.18: ล้างแถวทดสอบ */
    if (data.action === 'setupInterest') return json(setupInterestSheets()); /* 💛 v2.18 */
    if (data.action === 'intSumStatus') return json(intSyncSumStatus_());    /* 📊 v2.21: เติมสถานะรวมในแท็บสรุป */
    if (data.action === 'fixSalesRoo') return json(fixSalesRoo_(!!data.apply)); /* 🔧 v2.22: ซ่อมชื่อเซลล์เป็น (ROO) */
    if (data.action === 'missWrite') { handleMissed_(data); return json({ ok:true }); }  /* 🧾 v2.24: ลงแท็บเคยซื้อแต่ไม่ได้สั่ง (แอป/แอดมินยิงเองได้) */
    if (data.action === 'missDel') return json(missDeleteRows_(data));                   /* 🧾 v2.24: ล้างแถวตาม orderId */
    if (data.action === 'delPending') return json(delPendingByOrder_(data.orderId, !!data.apply));  /* 🗑️ v2.26 */
    if (data.action === 'setupSettings') return json(setupSettingSheet());   /* 🔌 v2.17 */
    if (data.action === 'ping') return json(handlePing(data));
    if (data.action === 'pingDel') return json(pingDeleteRows_(data));   /* v2.14 */             /* 📲 v2.13: บันทึกการเข้าแอปรายร้าน */
    if (data.action === 'regDiag') return json(regDiag_(data));            /* 🔎 v2.09: ตรวจแถวลงทะเบียนท้าย ๆ */
    if (data.action === 'regDelRows') return json(regDeleteRows_(data));   /* 🗑️ v2.09: ลบแถวลงทะเบียนซ้ำ (เบอร์+วันต้องตรง) */
    if (data.action === 'restoreRows') return json(restorePendingRows_(data));
    if (data.action === 'fixWh') return json(fixWhForOrders_(String(data.orderIds||'')));   /* 🚚 v2.03: เติมคลัง/คลังส่งให้บิลที่ระบุ */
    if (data.action === 'fixWhAll') return json(fixWhAll_(!!data.apply, Number(data.days)||0));  /* 🚚 v2.32: ไล่ซ่อมคลังส่งทั้งชีทให้ตรงชีท Customer */
    if (data.action === 'archiveOld') return json(archiveOld_(String(data.cutoff||''), String(data.tab||''), !!data.apply));  /* 📦 v2.33 */
    if (data.action === 'purgeOld')   return json(purgeOld_(String(data.cutoff||''), String(data.tab||''), !!data.apply));    /* 🧹 v2.33 */
    if (data.action === 'auditPickLines') return json(auditPickLines_(Number(data.days)||PL_DAYS, !!data.apply));   /* 🧾 v2.37: ตรวจใบจัดครบทุกบรรทัด (ดูอย่างเดียว เว้นแต่ apply:true) */
    if (data.action === 'setupPickLineWatch') return json(setupPickLineWatch());   /* 🧾 v2.37: ติดตั้งตัวเฝ้ายามทุก 15 นาที */
    if (data.action === 'pickLineStatus') return json(pickLineStatus_());          /* 🩺 v2.38: ตัวเฝ้ายามยังวิ่งอยู่ไหม */
    if (data.action === 'rebillRound') return json(rebillRound_(data));   /* 🔢 v2.36: ซ่อมบิลที่รอบบิล/สแตมป์จัดชนกับรอบเก่า (dry เว้นแต่ apply:true) */
    if (data.action === 'pruneProps') { var _pp=''; try{ _pp = pruneOldHistoryCache(); }catch(e){ _pp = String(e); }
      return json({ ok:true, msg:_pp }); }   /* 🧹 v2.34: คืนพื้นที่ ScriptProperties (เต็มแล้วตัวกันเบิ้ลจะเงียบ ๆ ไม่ทำงาน) */
    if (data.action === 'lockDiag') return json(_lockDiag_());   /* 🔍 v1.94: ดูว่าล็อกแต่ละตัวใช้ได้จริงไหม */
    if (data.action === 'clearGhosts') return json(clearGhostRows_(data.dry !== false));   /* 🧹 v1.89: ล้างแถวผี (dry เว้นแต่ส่ง dry:false) */
    if (data.action === 'syncOrder') return json(handleSyncOrder(data));
    if (data.action === 'linkUid')  return json(handleLinkUid(data));
    if (data.action === 'specialUid') return json(handleSpecialUid(data));
    if (data.action === 'headUid')    return json(handleHeadUid(data));      // 🏬 v1.74: หัวร้านเปิดผ่านไลน์ → เก็บ User ID
    if (data.action === 'saveCart') return json(handleSaveCart(data));
    if (data.action === 'suggest')  return json(handleSuggest(data));   // ⭐ v1.47: ลูกค้าแนะนำสินค้าที่ไม่มีในระบบ
    return json({ ok:false, error:'unknown action' });
  } catch (err) {
    return json({ ok:false, error:String(err) });
  }
}

function doGet(e) {
  var p = (e && e.parameter) || {};
  /* 🚚 v2.30 — ตรวจว่า "ร้านนี้จะลงคลังส่งไหน / เข้าห้อง Discord ไหน" — อ่านอย่างเดียว
     ?action=whDiag&shopCode=7014000306&shopName=...&salesCode=ROW303 */
  if (p.action === 'whDiag') {
    var _shop = shopShipWhSheet_(String(p.shopCode||''), String(p.shopName||''));
    var _sale = shipWhFor_(String(p.salesCode||''));
    var rwd = { ok:true, ver:'v2.30',
                shopCode:String(p.shopCode||''), shopName:String(p.shopName||''), salesCode:String(p.salesCode||''),
                whCustomer:_shop, whSalesman:_sale, whSellSalesman:sellWhFor_(String(p.salesCode||'')),
                use: resolveShipWh_(String(p.shopCode||''), String(p.shopName||''), String(p.salesCode||''), String(p.shipWh||''), String(p.warehouse||'')),
                from: _shop ? 'ชีท Customer (ร้าน)' : (String(p.shipWh||'') ? 'ค่าที่แอปส่งมา' : (_sale ? 'Data Center (เซลล์)' : 'ค่าเดิม')) };
    return p.callback ? jsonp(p.callback, rwd) : json(rwd);
  }
  if (p.action === 'getCart') {
    var r = getCartFor(p.phone);
    return p.callback ? jsonp(p.callback, r) : json(r);   // JSONP = อ่านข้าม origin จากเบราว์เซอร์ได้
  }
  if (p.action === 'suggestCheck') {   // ⭐ v1.50: ร้านนี้เคยแนะนำบาร์โค้ดนี้ไปแล้วหรือยัง (ให้แอปเช็คก่อน/หลังส่ง)
    var rsg = { ok:true, exists:false };
    try {
      var _sh = ensureSuggestSheet_();
      rsg.exists = suggestExists_(_sh, String(p.barcode||'').trim(), { shopCode:p.code, customerName:p.shop });
    } catch(e){ rsg = { ok:false, error:String(e) }; }
    return p.callback ? jsonp(p.callback, rsg) : json(rsg);
  }
  if (p.action === 'headPhones') {                      // 🏬 v1.74: รายชื่อ "เบอร์หัวร้าน" (แค่เบอร์ ไม่มี uid/กลุ่ม) ให้แอปเช็คตอนล็อกอิน
    var hp = { ok:true, phones: [] };
    try { hp.phones = headRows_().map(function(h){ return h.phone; }); } catch(e){ hp = { ok:false, error:String(e) }; }
    return p.callback ? jsonp(p.callback, hp) : json(hp);
  }
  if (p.action === 'headLogin') {                       // 🏬 v1.74: เบอร์นี้เป็นหัวร้านไหม → คืนกลุ่ม+รายชื่อสาขา
    var hl = getHeadLogin_(p.phone, p.uid);   /* uid = หัวร้านที่เบอร์ไม่อยู่ในชีทไหนเลย เข้าผ่านไลน์ */
    return p.callback ? jsonp(p.callback, hl) : json(hl);
  }
  if (p.action === 'headOrders') {                      // 🏬 v1.74: ออเดอร์ทุกสาขาของหัวร้าน (รออนุมัติ + อนุมัติ)
    var ho = getHeadOrders_(p.phone);
    return p.callback ? jsonp(p.callback, ho) : json(ho);
  }
  if (p.action === 'shopOrders') {                      // 📋 v1.76: ออเดอร์ของร้านตัวเอง (ยังไม่ยืนยัน + ยืนยันแล้ว)
    var so = getShopOrders_(p.shop, p.uid, p.code, p.special, p.branch);
    return p.callback ? jsonp(p.callback, so) : json(so);
  }
  if (p.action === 'getOrders') {
    var ro = getOrdersFor(p.shop, p.uid, p.code);
    return p.callback ? jsonp(p.callback, ro) : json(ro);
  }
  if (p.action === 'getPending') {                       // ตะกร้าร่วม = รายการ "รออนุมัติ" ของร้าน (ซิงค์ทุกเครื่องผ่านสถานะ)
    var rp = getPendingFor(p.shop, p.special, p.branch, p.code);   // branch = แยกสาขา (v1.68) · code = แยกร้านชื่อซ้ำของลูกค้าทั่วไป (v1.69)
    return p.callback ? jsonp(p.callback, rp) : json(rp);
  }
  if (p.action === 'getOrderStatus') {                   // เช็คว่า orderId นี้ถูกเขียน "อนุมัติ" ลงหลังบ้านแล้วยัง (ใช้ยืนยันการส่งออเดอร์)
    var os = getOrderStatus(p.orderId, p.special);   // special=1 → เช็คชีท "Order ร้านส่ง" (verify ร้านส่ง)
    return p.callback ? jsonp(p.callback, os) : json(os);
  }
  if (p.action === 'getHistory') {                       // ยอดซื้อย้อนหลังจริงจาก BigQuery (จับด้วยรหัสร้าน = Customer_Code)
    var gh = getHistoryFor(p.code);
    return p.callback ? jsonp(p.callback, gh) : json(gh);
  }
  if (p.action === 'getBoughtCodes') {                    // บาร์โค้ด "ทั้งหมด" ที่ร้านเคยซื้อ (ไม่จำกัด top 60) — ใช้ตัดออกจาก reco อำเภอ
    var gb = getBoughtCodesFor(p.code);
    return p.callback ? jsonp(p.callback, gb) : json(gb);
  }
  return json({ ok:true, service:'Rattana Online Order', ver:'v2.38-supa', supaAll:SUPA_ALL, time:new Date() });   // เปิด /exec ในเบราว์เซอร์ → เห็น ver+supaAll = รู้ว่าโค้ดตัวใหม่ขึ้น deploy จริงไหม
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

/* บาร์โค้ด "ทั้งหมด" ที่ร้านเคยซื้อ (ไม่จำกัด top 60) — เบา (คืนแค่ array บาร์โค้ด) ใช้ตัดออกจาก "แนะนำขายดีในอำเภอ" ให้ครบ
   cache งวดละครั้งเหมือน getHistory (เปลี่ยนงวดทุกวันที่ 5) */
function getBoughtCodesFor(code) {
  code = String(code || '').trim();
  if (!code) return { ok:false, error:'no code' };
  var period = historyPeriod_();
  var props = PropertiesService.getScriptProperties(), pk = 'bought_' + code;
  try { var s = props.getProperty(pk); if (s) { var o = JSON.parse(s); if (o && o.p === period) return { ok:true, code:code, codes:o.c||[], cached:true }; } } catch (e) {}
  try {
    var sql = "SELECT DISTINCT REGEXP_REPLACE(Product_Code, r'^BC\\s*-\\s*','') AS barcode " +
              "FROM " + BQ_HISTORY_TABLE + " WHERE Customer_Code = @code";
    var res = BigQuery.Jobs.query({
      query: sql, useLegacySql: false, parameterMode: 'NAMED',
      queryParameters: [{ name:'code', parameterType:{ type:'STRING' }, parameterValue:{ value: code } }]
    }, BQ_PROJECT);
    var codes = (res.rows || []).map(function(r){ return String(r.f[0].v||''); }).filter(Boolean);
    try { props.setProperty(pk, JSON.stringify({ p:period, c:codes })); } catch (e) {}   // เก็บงวดนี้ → ไม่ยิง BQ ซ้ำ
    return { ok:true, code:code, codes:codes, cached:false };
  } catch (err) {
    try { var s2 = props.getProperty(pk); if (s2) { var o2=JSON.parse(s2); return { ok:true, code:code, codes:o2.c||[], stale:true }; } } catch (e) {}
    return { ok:false, error: String(err && err.message || err) };
  }
}

/* ▶ 🔍 v1.57 — ตรวจว่า "แคชประวัติซื้อ" ยังทำงานอยู่ไหม (เลือกฟังก์ชันนี้แล้วกด Run → ดู บันทึกการดำเนินการ)
   ทำไมต้องตรวจ: getHistoryFor/getBoughtCodesFor ตั้งใจให้ยิง BigQuery "ร้านละครั้งต่องวด" โดยเก็บผลใน ScriptProperties
   แต่ ScriptProperties มีเพดาน **500KB ต่อสคริปต์** และ **9KB ต่อค่า** — พอเต็ม setProperty จะ throw
   ซึ่งโค้ดครอบ try/catch ไว้ = **ล้มเงียบ** → แคชไม่ติด → ทุกครั้งที่ลูกค้าเปิดแอป = ยิง BigQuery ใหม่ */
function bqCacheDiag(){
  var props = PropertiesService.getScriptProperties();
  var all = props.getProperties();
  var n = { hist:0, bought:0, lastorder:0, remind:0, other:0 };
  var bytes = { hist:0, bought:0, lastorder:0, remind:0, other:0 }, total = 0;
  var period = historyPeriod_(), freshHist = 0, staleHist = 0, tooBig = [];
  for (var k in all){
    var v = String(all[k]||''), sz = k.length + v.length; total += sz;
    var g = k.indexOf('hist_')===0 ? 'hist' : k.indexOf('bought_')===0 ? 'bought'
          : k.indexOf('lastorder_')===0 ? 'lastorder' : k.indexOf('remind')===0 ? 'remind' : 'other';
    n[g]++; bytes[g] += sz;
    if (sz > 9000) tooBig.push(k + ' = ' + Math.round(sz/1024) + 'KB');
    if (g==='hist'){ try { (JSON.parse(v).p === period) ? freshHist++ : staleHist++; } catch(e){ staleHist++; } }
  }
  var L = [];
  L.push('════ ตรวจแคชประวัติซื้อ (BigQuery) ════');
  L.push('งวดปัจจุบัน : ' + period);
  L.push('พื้นที่ ScriptProperties ที่ใช้ : ' + Math.round(total/1024) + ' KB / เพดาน 500 KB  → ' + Math.round(total/512000*100) + '%');
  L.push('  hist_*      : ' + n.hist + ' ร้าน (' + Math.round(bytes.hist/1024) + ' KB)  · งวดนี้ ' + freshHist + ' / งวดเก่า ' + staleHist);
  L.push('  bought_*    : ' + n.bought + ' ร้าน (' + Math.round(bytes.bought/1024) + ' KB)');
  L.push('  lastorder_* : ' + n.lastorder + ' (' + Math.round(bytes.lastorder/1024) + ' KB)');
  L.push('  remind*     : ' + n.remind + ' (' + Math.round(bytes.remind/1024) + ' KB)');
  L.push('  อื่น ๆ      : ' + n.other + ' (' + Math.round(bytes.other/1024) + ' KB)');
  if (tooBig.length) L.push('⚠️ ค่าที่เกิน 9KB (เขียนไม่ลงแน่นอน) : ' + tooBig.join(' · '));
  // ทดสอบเขียนจริง — รู้ทันทีว่าตอนนี้ยังเขียนได้ไหม
  try { props.setProperty('_diag_probe', new Array(3000).join('x')); props.deleteProperty('_diag_probe'); L.push('✅ ทดสอบเขียน 3KB : ผ่าน (แคชยังทำงาน)'); }
  catch(e){ L.push('❌ ทดสอบเขียน 3KB : ไม่ผ่าน → ' + e + '  = แคชเขียนไม่ลง ทุกคำขอยิง BigQuery ใหม่หมด'); }
  var msg = L.join('\n');
  Logger.log(msg);
  return msg;
}
/* ▶ 🧹 v1.57 — ลบแคชประวัติของ "งวดเก่า" ทิ้ง (คืนพื้นที่ให้ ScriptProperties) */
function pruneOldHistoryCache(){
  var props = PropertiesService.getScriptProperties(), all = props.getProperties();
  var period = historyPeriod_(), del = 0, freed = 0;
  for (var k in all){
    if (k.indexOf('hist_')!==0 && k.indexOf('bought_')!==0) continue;
    var keep = false;
    try { keep = (JSON.parse(all[k]).p === period); } catch(e){}
    if (!keep){ freed += k.length + String(all[k]||'').length; try { props.deleteProperty(k); del++; } catch(e){} }
  }
  var msg = 'ลบแคชงวดเก่า ' + del + ' รายการ · คืนพื้นที่ ' + Math.round(freed/1024) + ' KB';
  Logger.log(msg); return msg;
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
/* หน้า "สรุปออเดอร์" ของร้าน — จับด้วย uid(email)/รหัสร้าน/ชื่อร้าน · เฉพาะ "อนุมัติ" · ย้อนหลัง 14 วัน
   → group เป็นบิล (orderId) → group ตามวัน (ใหม่→เก่า) พร้อมยอดรวมต่อวัน */
function getOrdersFor(shop, uid, code){
  var out = { ok:true, days:[] };
  shop=String(shop||'').trim(); uid=String(uid||'').trim(); code=String(code||'').trim();
  if(!shop && !uid && !code) return out;
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var sh = ss.getSheetByName(ORDER_SHEET_NAME) || getSheetByGid(ss, ORDER_SHEET_GID);
  if(!sh) return out;
  var H = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0];
  function col(name){ for(var i=0;i<H.length;i++){ if(normHead(H[i])===normHead(name)) return i; } return -1; }
  var cDate=col('วัน'), cTime=col('เวลา'), cShop=col('ชื่อร้าน'), cCode=col('รหัสร้าน'), cUid=col('email'),
      cType=col('รูปแบบ'), cName=col('ชื่อสินค้า'), cQty=col('จำนวน'), cUnit=col('หน่วย'),
      cTotal=col('ยอดเงินรวม'), cOid=col('orderId'), cStatus=col('สถานะอนุมัติ');
  if(cOid<0 || cStatus<0) return out;
  var last = sh.getLastRow(); if(last<2) return out;
  function fdate(v){ return (v instanceof Date) ? Utilities.formatDate(v,'Asia/Bangkok','dd/MM/yyyy') : String(v||'').trim(); }
  function ftime(v){ return hhmm_(v); }   // ⭐ v1.24: แท็บ "สรุปออเดอร์" ในแอปโชว์เวลาครบหลัก (เดิมโชว์ 9.07 / 14.3 ตามที่ชีทกลืน)
  function parseD(s){ var m=String(s||'').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/); return m ? new Date(+m[3],+m[2]-1,+m[1]) : null; }
  var cutoff=new Date(); cutoff.setHours(0,0,0,0); cutoff.setDate(cutoff.getDate()-13);   // วันนี้ + 13 วันก่อน = 14 วัน
  // ── อ่านเฉพาะแถวช่วง 14 วันล่าสุด (ออเดอร์ append ตามเวลา → อยู่ท้ายชีท) — กันอ่านทั้งชีทช้า/timeout ──
  var startRow=2;
  if(cDate>=0){
    var dcol=sh.getRange(2,cDate+1,last-1,1).getValues();   // อ่านคอลัมน์ "วัน" อย่างเดียวก่อน (เร็ว)
    startRow=last+1;
    for(var i=0;i<dcol.length;i++){ var v=dcol[i][0], dd=(v instanceof Date)?new Date(v.getFullYear(),v.getMonth(),v.getDate()):parseD(String(v)); if(dd && dd>=cutoff){ startRow=2+i; break; } }
    if(startRow>last) return out;   // ไม่มีแถวใน 14 วัน
  }
  var data = sh.getRange(startRow, 1, last-startRow+1, H.length).getValues();
  var bills={};
  data.forEach(function(r){
    if(String(r[cStatus]||'').trim()!=='อนุมัติ') return;
    var mUid =(cUid>=0  && uid  && String(r[cUid]||'').trim()===uid);
    var mCode=(cCode>=0 && code && String(r[cCode]||'').trim()===code);
    var mName=(cShop>=0 && shop && String(r[cShop]||'').trim()===shop);
    if(!(mUid||mCode||mName)) return;
    var ds=fdate(r[cDate]), dObj=parseD(ds); if(dObj && dObj<cutoff) return;    // เกิน 14 วัน → ข้าม
    var oid=String(r[cOid]||'').trim(); if(!oid) return;
    var isGift=(String(r[cType]||'').trim()==='แถม');
    if(!bills[oid]) bills[oid]={ orderId:oid, date:ds, time:ftime(r[cTime]), total:0, count:0, items:[] };
    var b=bills[oid];
    b.items.push({ name:String(r[cName]||''), qty:Number(r[cQty])||0, unit:String(r[cUnit]||''), total:Number(r[cTotal])||0, gift:isGift });
    if(!isGift){ b.total += Number(r[cTotal])||0; b.count++; }
  });
  var byDate={};
  Object.keys(bills).forEach(function(oid){
    var b=bills[oid]; if(!byDate[b.date]) byDate[b.date]={ date:b.date, dayTotal:0, billCount:0, bills:[] };
    byDate[b.date].bills.push(b); byDate[b.date].dayTotal += b.total; byDate[b.date].billCount++;
  });
  var days=Object.keys(byDate).map(function(k){ var d=byDate[k]; d.bills.sort(function(a,b){ return a.orderId<b.orderId?1:-1; }); return d; });   // บิลใหม่→เก่า (orderId=timestamp)
  days.sort(function(a,b){ return (parseD(b.date)||0) - (parseD(a.date)||0); });   // วันใหม่→เก่า
  out.days=days;
  return out;
}

function getOrderStatus(orderId, special){
  var out = { ok:true, orderId:String(orderId||''), approved:false, pending:false, lines:[] };
  if(special) out.checkedSpecial = true;   // มาร์คให้ frontend รู้ว่า .gs รองรับ verify ร้านส่งแล้ว (backward-safe: .gs เก่าไม่มีคีย์นี้ → frontend กลับโหมดเดิม)
  orderId = String(orderId||'').trim(); if(!orderId) return out;
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var sh = special ? specialOrderSheet_(ss)                                             // ร้านส่ง → ชีท "Order ร้านส่ง"
                   : (ss.getSheetByName(ORDER_SHEET_NAME) || getSheetByGid(ss, ORDER_SHEET_GID));
  if(!sh) return out;
  var headers = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0];
  function col(n){ for(var i=0;i<headers.length;i++){ if(normHead(headers[i])===normHead(n)) return i; } return -1; }
  var oidC=col('orderId'), stC=col('สถานะอนุมัติ'), bcC=col('Barcode'), tpC=col('รูปแบบ'), unC=col('หน่วย');
  if(oidC<0) return out;
  var last=sh.getLastRow(); if(last<2) return out;
  // หาแถวของ orderId ด้วย TextFinder (เร็วคงที่ ไม่โตตามขนาดชีท — ถูก poll หลายรอบต่อออเดอร์)
  var rws = [];
  var finds = sh.createTextFinder(orderId).matchEntireCell(true).findAll();
  for (var fi=0; fi<finds.length; fi++){ var fc=finds[fi]; if (fc.getColumn()-1===oidC && fc.getRow()>=2) rws.push(fc.getRow()); }
  if (!rws.length) return out;
  var minR=rws[0], maxR=rws[0];
  for (var q=1;q<rws.length;q++){ if(rws[q]<minR)minR=rws[q]; if(rws[q]>maxR)maxR=rws[q]; }
  var block = sh.getRange(minR, 1, maxR-minR+1, headers.length).getValues();
  for (var r=0;r<block.length;r++){
    var rv=block[r];
    if(String(rv[oidC]).trim()!==orderId) continue;
    var st = stC>=0 ? String(rv[stC]||'').trim() : '';
    if(st==='อนุมัติ') out.approved=true;
    else if(st==='รออนุมัติ') out.pending=true;
    out.lines.push({ k: lineKey(bcC>=0?rv[bcC]:'', tpC>=0?rv[tpC]:'', unC>=0?rv[unC]:''), st: st });
  }
  return out;
}


/* ───────── ตะกร้าร่วม (ซิงค์ผ่านสถานะ): รายการ "รออนุมัติ" ของร้าน — ทุกเครื่องเห็นเหมือนกัน, พออนุมัติแล้วหาย ─────────
   เลือก orderId ของออเดอร์รออนุมัติ "ใหม่สุด" ของร้าน (รวมเป็นออเดอร์เดียว) แล้วคืนรายการขายในนั้น */
/* ⭐ v1.68 — branch = ชื่อสาขา (มาจากคอลัมน์ `สาขา` ในชีทร้านทำราคาพิเศษ)
   ร้านที่ "ชื่อร้าน + รหัสร้าน" ซ้ำกันแต่คนละเบอร์ (เจ้ลั้ง วัดคู้ / ปากท่อ) แยกกันได้ด้วยหมายเหตุ "สาขา X"
   ⚠️ ไม่ส่ง branch มา = กรองแบบเดิมทุกอย่าง (ร้านอื่นไม่กระทบ) */
function getPendingFor(shop, special, branch, code){
  var out = { ok:true, items:[], orderId:'' };
  shop = String(shop||'').trim(); if(!shop) return out;
  branch = String(branch||'').trim();
  code   = special ? '' : String(code||'').trim();   // v1.69: ร้านส่งไม่ใช้ (บิลเดียวมีหลายรหัสร้านได้)
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var sh = special ? specialOrderSheet_(ss)     // ร้านส่ง → ชีท Order ร้านส่ง
                   : (ss.getSheetByName(ORDER_SHEET_NAME) || getSheetByGid(ss, ORDER_SHEET_GID));
  if(!sh) return out;
  var headers = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0];
  function col(n){ for(var i=0;i<headers.length;i++){ if(normHead(headers[i])===normHead(n)) return i; } return -1; }
  var c = { shop:col('ชื่อร้าน'), type:col('รูปแบบ'), bc:col('Barcode'), name:col('ชื่อสินค้า'),
            qty:col('จำนวน'), unit:col('หน่วย'), price:col('ราคา'), oid:col('orderId'),
            status:col('สถานะอนุมัติ'), promo:col('โปรที่ใช้'), src:col('ที่มา') };   // v1.56: src = การ์ดแนะนำ (ส่งกลับให้แอป กัน pullCart ทับแล้วข้อมูลวัดผลหาย)
  if(c.shop<0 || c.status<0 || c.oid<0) return out;
  var cNote = col('หมายเหตุ');
  var last = sh.getLastRow(); if(last<2) return out;
  var data = sh.getRange(2,1,last-1,headers.length).getValues();
  /* v1.68: มีสาขา = ต้องมี "สาขา X" ในหมายเหตุเท่านั้น (แถวไม่มีหมายเหตุก็ไม่เอา — กันตะกร้าข้ามสาขา) */
  function branchOK(r){
    if(!branch) return true;
    if(cNote<0) return false;
    var nt = String(data[r][cNote]||'').replace(/\s+/g,'');
    return nt.indexOf('สาขา'+branch.replace(/\s+/g,'')) >= 0;
  }
  var cCode = col('รหัสร้าน');
  /* v1.69: มีรหัสร้าน = ต้องตรงกัน · แถวที่รหัสว่าง (ข้อมูลเก่า/ยังไม่มีรหัส) ปล่อยผ่านเหมือนเดิม */
  function codeOK(r){
    if(!code || cCode<0) return true;
    var rc = String(data[r][cCode]||'').trim();
    return !rc || rc===code;
  }
  function isPending(r){ return String(data[r][c.shop]).trim()===shop && String(data[r][c.status]||'').trim()==='รออนุมัติ' && branchOK(r) && codeOK(r); }
  // ใหม่สุด = orderId มากสุด (ORD+เวลา ความยาวเท่ากัน เทียบสตริงได้)
  /* ⭐ v2.31: บอกแอปด้วยว่า "ของชิ้นไหนร้านนี้ยืนยันไปแล้วใน 12 ชม."
     แอปเอาไปตัดออกจากตะกร้าในเครื่อง (เครื่องที่ไม่ได้เป็นคนกดยืนยันจะไม่รู้เอง) */
  try{
    var _cD=col('วัน'), _cT=col('เวลา'), _now=new Date().getTime(), _dm={};
    for(var _r=0;_r<data.length;_r++){
      if(String(data[_r][c.shop]||'').trim()!==shop) continue;
      if(!branchOK(_r) || !codeOK(_r)) continue;
      if(String(data[_r][c.status]||'').trim()!=='อนุมัติ') continue;
      var _st=_rowStamp_(data[_r][_cD], data[_r][_cT]); if(!_st || (_now-_st)>DONE_WIN_MS) continue;
      var _nm=String(data[_r][c.name]||'').trim(); if(!_nm) continue;
      var _ty=c.unit>=0 ? _unitType_(String(data[_r][c.unit]||'')) : ''; if(!_ty) continue;
      var _k=_nm+'__'+_ty;
      if(!_dm[_k] || _st>_dm[_k].t) _dm[_k]={ k:_k, t:_st, bc:String(data[_r][c.bc]||'').trim() };
    }
    out.done = Object.keys(_dm).map(function(k){ return _dm[k]; });
  }catch(e){ out.done = []; }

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
      promo: c.promo>=0 ? String(data[r][c.promo]||'') : '',
      src: c.src>=0 ? String(data[r][c.src]||'') : '' });
  }
  return out;
}

/* ⭐ v1.55 — ให้ชีทลงทะเบียนมีคอลัมน์ที่ต้องใช้เสมอ: ไม่มี → เติม "หัวคอลัมน์" ต่อท้ายให้เอง
   ปลอดภัยเพราะทุกที่ในระบบอ่าน/เขียนด้วย "ชื่อหัวคอลัมน์" ไม่ได้อิงลำดับคอลัมน์
   คืน headers ชุดล่าสุด (รวมที่เพิ่งเติม) ให้ผู้เรียกใช้ต่อได้เลย */
function ensureCols_(sh, names){
  var last = sh.getLastColumn();
  var H = sh.getRange(1, 1, 1, last).getValues()[0].map(function(h){ return String(h).trim(); });
  var add = [];
  names.forEach(function(n){
    for (var i=0;i<H.length;i++){ if (normHead(H[i]) === normHead(n)) return; }
    if (add.indexOf(n) < 0) add.push(n);
  });
  if (!add.length) return H;
  try {
    sh.getRange(1, last+1, 1, add.length).setValues([add]);
    Logger.log('[ensureCols_] เพิ่มคอลัมน์: ' + add.join(', '));
    return H.concat(add);
  } catch(e){ Logger.log('[ensureCols_] เพิ่มคอลัมน์ไม่สำเร็จ: ' + e); return H; }
}

/* ───────── ลงทะเบียนลูกค้า ───────── */
/* 🔎 v2.09 — ดูแถวลงทะเบียนท้าย ๆ (ไว้ตรวจว่าตัวกันซ้ำอ่านเซลล์วันที่ได้ถูกไหม) */
function regDiag_(d) {
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var sh = getSheetByGid(ss, REG_SHEET_GID);
  if (!sh) return { ok:false, error:'reg sheet not found' };
  var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  var iDt = -1, iPh = -1, iU = -1, iNm = -1;
  for (var h = 0; h < head.length; h++) {
    var n = normHead(head[h]);
    if (n === normHead('วันที่ลงทะเบียน')) iDt = h;
    else if (n === normHead('เบอร์โทรศัพท์')) iPh = h;
    else if (n === normHead('User ID')) iU = h;
    else if (n === normHead('ชื่อ / ร้านค้า')) iNm = h;
  }
  var last = sh.getLastRow(), n = Math.min(+(d && d.n) || 6, 50);
  var from = Math.max(2, last - n + 1);
  var vals = sh.getRange(from, 1, last - from + 1, head.length).getValues();
  var out = [];
  for (var i = 0; i < vals.length; i++) out.push({
    row: from + i,
    dtRaw: String(vals[i][iDt]).slice(0, 40),
    dtType: (vals[i][iDt] instanceof Date) ? 'Date' : typeof vals[i][iDt],
    dmy: _dmyOf_(vals[i][iDt]),
    name: String(vals[i][iNm] || '').slice(0, 30),
    phone: String(vals[i][iPh] || ''),
    uid: String(vals[i][iU] || '').slice(0, 12)
  });
  return { ok:true, today: Utilities.formatDate(new Date(), 'Asia/Bangkok', 'dd/MM/yyyy'),
           lastRow:last, cols:{ dt:iDt, ph:iPh, uid:iU }, rows:out };
}

/* 🗑️ v2.09 — ลบแถวลงทะเบียนซ้ำแบบมีการ์ด: ลบได้เฉพาะแถวที่ "เบอร์ตรง + วันตรง" กับที่ระบุมาเท่านั้น
   (แอดมินเคยต้องเปิดชีทลบเอง) · ลบจากล่างขึ้นบน + จับล็อกกันชนกับ appendRow */
function regDeleteRows_(d) {
  var rows = (d && d.rows) || [];
  var phone = String((d && d.phone) || '').replace(/\D/g, '');
  var dmy = String((d && d.dmy) || '').trim();
  if (!rows.length || !phone || !dmy) return { ok:false, error:'need rows[], phone, dmy' };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) return { ok:false, error:'busy' };
  try {
    var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
    var sh = getSheetByGid(ss, REG_SHEET_GID);
    if (!sh) return { ok:false, error:'reg sheet not found' };
    var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
    var iDt = -1, iPh = -1;
    for (var h = 0; h < head.length; h++) {
      var n = normHead(head[h]);
      if (n === normHead('วันที่ลงทะเบียน')) iDt = h;
      else if (n === normHead('เบอร์โทรศัพท์')) iPh = h;
    }
    if (iDt < 0 || iPh < 0) return { ok:false, error:'header not found' };
    var nums = rows.map(Number).filter(function(x){ return x > 1; }).sort(function(a, b){ return b - a; });
    var done = [], skip = [];
    for (var k = 0; k < nums.length; k++) {
      var r = nums[k];
      if (r > sh.getLastRow()) { skip.push({ row:r, why:'เกินท้ายชีท' }); continue; }
      var v = sh.getRange(r, 1, 1, head.length).getValues()[0];
      var ph = String(v[iPh] || '').replace(/\D/g, '');
      var dm = _dmyOf_(v[iDt]);
      if (ph !== phone || dm !== dmy) { skip.push({ row:r, why:'ไม่ตรง', phone:ph, dmy:dm }); continue; }
      sh.deleteRow(r);
      done.push(r);
    }
    SpreadsheetApp.flush();
    return { ok:true, deleted:done, skipped:skip };
  } finally { try { lock.releaseLock(); } catch (e) {} }
}

function handleRegister(d) {
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var sh = getSheetByGid(ss, REG_SHEET_GID);
  if (!sh) return { ok:false, error:'reg sheet not found' };

  /* ⭐ v1.55: "ชื่อผู้สั่ง" (ชื่อเล่น/ชื่อคนที่กดสั่ง) มีคอลัมน์ของตัวเอง — ไม่มีก็เติมหัวคอลัมน์ต่อท้ายให้เอง
     เดิมเอาไปต่อท้าย "หมายเหตุ" ทำให้ปนกับหมายเหตุจริง แอดมินกรองไม่ได้ */
  var headers = ensureCols_(sh, ['ชื่อผู้สั่ง']);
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
    /* 🐛 v1.53: หัวคอลัมน์จริงในชีทคือ "ภ.พ.20/เลขบัตร" (สลับข้าง) → คีย์เดิมไม่เคยตรงเลย
       ผล: เลขบัตร/ภพ.20 ที่แอปบังคับกรอก หายทุกแถว (ตรวจแล้ว 993 แถว = ว่าง 100%) */
    'ภ.พ.20/เลขบัตร':  d['เลขบัตร/ภพ.20'] || '',
    /* ⭐ v1.53: ลูกค้าเลือก "ร้านเดิมที่มีในระบบ" ตอนลงทะเบียน → ได้รหัสบีพลัสมาเลย แอดมินไม่ต้องไล่จับคู่เอง */
    'รหัสร้าน':        d['รหัสร้าน'] || '',
    /* ⭐ v1.55: ชื่อเล่น/ชื่อคนที่กดสั่ง — คอลัมน์ของตัวเอง (ensureCols_ สร้างให้ถ้ายังไม่มี) */
    'ชื่อผู้สั่ง':      d['ชื่อผู้สั่ง'] || '',
    'Saleman Code':    '',
    'Saleman Name':    ''
  };

  var row = headers.map(function(h){ return values.hasOwnProperty(h) ? values[h] : ''; });

  /* 🚫 v2.08-2.10 — กันลงทะเบียนซ้ำ (เคสจริง 29/08: รุ่งสุวรรณการค้า สาขาอัมพวา ได้ 3 แถว 13:18/13:19/13:20
     · แอดมินต้องมานั่งลบเองทุกครั้ง) เหตุ: ปุ่มลงทะเบียนไม่มีตัวกันกดรัว + หลังบ้านต่อแถวใหม่ทุกครั้ง

     ⚠️ v2.10 — ห้าม "ทิ้งใบที่สอง" ดื้อ ๆ  เพราะของจริงแถว 13:18 กรอกไม่ครบ (ไม่มีบ้านเลขที่/หมู่/วันเกิด)
     แล้วลูกค้ากรอกเพิ่มส่งใหม่ 13:19 → ถ้าตัดทิ้งจะเสียข้อมูลที่ลูกค้าอุตส่าห์กรอก
     กติกา: เบอร์เดียวกัน (หรือ LINE uid เดียวกัน) + ลงทะเบียนวันนี้แล้ว → **ไม่สร้างแถวใหม่**
            แต่เอาค่าที่ส่งมาใหม่ไป *เติมเฉพาะช่องที่ยังว่าง* ในแถวเดิม (ไม่ทับของเดิมเด็ดขาด —
            กัน สถานะ/รหัสร้าน/Saleman ที่แอดมินคีย์ไว้แล้วโดนล้าง)
     คนละวัน = ยังลงใหม่ได้ตามปกติ (เผื่อเคสสมัครใหม่หลังถูกลบ) */
  try {
    var _ph0 = String(d['เบอร์โทรศัพท์'] || '').replace(/\D/g, '');
    var _uid0 = String(d['User ID'] || '').trim();
    var _iPh = -1, _iDt = -1, _iU = -1;
    for (var _h = 0; _h < headers.length; _h++) {
      var _n = normHead(headers[_h]);
      if (_n === normHead('เบอร์โทรศัพท์')) _iPh = _h;
      else if (_n === normHead('วันที่ลงทะเบียน')) _iDt = _h;
      else if (_n === normHead('User ID')) _iU = _h;
    }
    var _last = sh.getLastRow();
    if (_iPh >= 0 && _iDt >= 0 && _last > 1 && (_ph0 || _uid0)) {
      var _from = Math.max(2, _last - 400);                       // ดูแค่ 400 แถวท้าย (เร็ว พอสำหรับ "วันนี้")
      var _vals = sh.getRange(_from, 1, _last - _from + 1, headers.length).getValues();
      var _today = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'dd/MM/yyyy');
      for (var _i = _vals.length - 1; _i >= 0; _i--) {
        /* ⚠️ v2.09: เซลล์วันที่ในชีทเป็น Date object (ชีทแปลงให้เอง) — v2.08 เทียบสตริงเลยไม่เคยตรง */
        if (_dmyOf_(_vals[_i][_iDt]) !== _today) continue;
        var _rph = String(_vals[_i][_iPh] || '').replace(/\D/g, '');
        var _ruid = _iU >= 0 ? String(_vals[_i][_iU] || '').trim() : '';
        if (!((_ph0 && _rph === _ph0) || (_uid0 && _ruid && _ruid === _uid0))) continue;

        /* ⚠️ v2.11 — เขียน "เฉพาะช่องที่เติม" ทีละช่อง ห้าม setValues ทั้งแถว
           เขียนทับทั้งแถว = Sheets แปลงเบอร์โทรที่เป็น text กลับเป็น "ตัวเลข" → 0 นำหน้าหาย
           (เจอจริงตอนทดสอบ: 0999000111 กลายเป็น 999000111 แล้วตัวกันซ้ำจับคู่ไม่เจออีกเลย) */
        var _r = _from + _i, _cur = _vals[_i], _fill = [];
        for (var _c = 0; _c < headers.length; _c++) {
          if (_c === _iDt) continue;                                   // เก็บเวลาลงทะเบียนครั้งแรกไว้
          var _cv = String(_cur[_c] == null ? '' : _cur[_c]).trim();
          var _nv = String(row[_c] == null ? '' : row[_c]).trim().replace(/^'/, '');
          if (_cv || !_nv) continue;                                   // มีค่าอยู่แล้ว = ไม่แตะ (กันของแอดมินโดนล้าง)
          sh.getRange(_r, _c + 1).setValue(/^0\d+$/.test(_nv) ? ("'" + _nv) : row[_c]);
          _fill.push(headers[_c]);
        }
        return { ok:true, dup:true, row:_r, filled:_fill, message:'already registered today' };
      }
    }
  } catch (_eDup) { try { Logger.log('[register] dup-check: ' + _eDup); } catch (_) {} }

  sh.appendRow(row);
  try { pushDiscordNewShop(d); } catch (e) {}   // เด้งแจ้ง "เปิดร้านค้าใหม่" เข้า Discord
  try { syncFollowerShops(); } catch (e) {}     // จับคู่ชื่อร้านให้ผู้ติดตามที่ uid ตรงกับร้านนี้
  return { ok:true, message:'registered' };
}

/* ═══════════════════════════════════════════════════════════════════
   ⭐ v1.47 — "สินค้าแนะนำ" : ลูกค้าสแกนแล้วไม่เจอบาร์โค้ด → เสนอให้ร้านสั่งเข้ามา
   ชีท "สินค้าแนะนำ" อยู่ไฟล์เดียวกับ order (18RSfuDd…) · สร้างเองครั้งแรกที่มีคนส่ง
   รูปเก็บใน Drive โฟลเดอร์ "ROO สินค้าแนะนำ" → ชีทเก็บแค่ลิงก์ (ไม่ยัด base64 ลงเซลล์ ชีทจะอืด)
   ═══════════════════════════════════════════════════════════════════ */
var SUGGEST_SHEET_NAME = 'สินค้าแนะนำ';
var SUGGEST_HEAD = ['วันที่','เวลา','ชื่อร้าน','รหัสร้าน','เบอร์โทร','บาร์โค้ด','ชื่อสินค้า','ราคาขาย',
                    'รูปหน้า','รูปหลัง','เซลล์','คลัง','ผู้ตรวจ','หมายเหตุ'];

function ensureSuggestSheet_(){
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var sh = ss.getSheetByName(SUGGEST_SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SUGGEST_SHEET_NAME);
    sh.getRange(1,1,1,SUGGEST_HEAD.length).setValues([SUGGEST_HEAD])
      .setFontWeight('bold').setBackground('#0d1b3e').setFontColor('#ffffff');
    sh.setFrozenRows(1);
    sh.setColumnWidth(7, 260);   // ชื่อสินค้า
    sh.setColumnWidth(9, 200); sh.setColumnWidth(10, 200);   // ลิงก์รูป
    var _rows = sh.getMaxRows()-1;   // v1.48: เวลา(B) + รหัสร้าน/เบอร์/บาร์โค้ด(D,E,F) เป็นข้อความทั้งคอลัมน์
    sh.getRange(2,2,_rows,1).setNumberFormat('@');
    sh.getRange(2,4,_rows,3).setNumberFormat('@');
  }
  return sh;
}
/* โฟลเดอร์เก็บรูป — หาโฟลเดอร์เดิมก่อน ไม่มีค่อยสร้าง (กันสร้างซ้ำทุกครั้ง) */
function suggestFolder_(){
  /* ⭐ v1.48/49: จำ folder id ไว้ใน ScriptProperties — ไม่ต้องค้นชื่อทั้ง Drive ทุกครั้ง
     ⚠️ v1.49: DriveApp ต้องใช้ scope 'drive' เต็มเท่านั้น — 'drive.file' ใช้ไม่ได้
        (log จริง: "Specified permissions are not sufficient to call DriveApp.createFolder") */
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('suggest_folder_id');
  if (id) { try { return DriveApp.getFolderById(id); } catch(e){} }
  var f = DriveApp.createFolder('ROO สินค้าแนะนำ');
  try { props.setProperty('suggest_folder_id', f.getId()); } catch(e){}
  return f;
}
/* dataURL (image/jpeg;base64,...) → ไฟล์ใน Drive → ลิงก์เปิดดู · ล้มเหลวคืน '' ไม่ให้ทั้งงานพัง */
var _SUGGEST_ERR = '';   // ⭐ v1.48: เก็บสาเหตุที่อัปรูปไม่สำเร็จ → เขียนลงคอลัมน์ "หมายเหตุ" (เดิมเงียบสนิท ช่องว่างเปล่า)
function saveSuggestPhoto_(dataUrl, name){
  var s = String(dataUrl||'');
  if (!s) return '';                                  // ไม่ได้ถ่ายมา = ปกติ ไม่ใช่ error
  try{
    var m = s.match(/^data:([^;]+);base64,(.+)$/);
    if (!m) { _SUGGEST_ERR = 'รูปที่ส่งมาไม่ใช่รูปแบบ dataURL'; return ''; }
    var blob = Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], name + '.jpg');
    var f = suggestFolder_().createFile(blob);
    try{ f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); }catch(e){}
    return f.getUrl();
  }catch(e){
    _SUGGEST_ERR = String(e).slice(0,180);
    try{ Logger.log('[suggest photo] ' + e); }catch(_){}
    return '';
  }
}

/* ⭐ v1.50 — ร้านนี้เคยแนะนำบาร์โค้ดนี้แล้วหรือยัง (จับร้านด้วยรหัสร้าน ไม่มีก็ใช้ชื่อร้าน) */
function suggestKeyOf_(code, name){
  code = String(code||'').trim();
  return code ? ('C:'+code) : ('N:'+String(name||'').trim());
}
function suggestExists_(sh, bc, d){
  var last = sh.getLastRow(); if (last < 2) return false;
  var me = suggestKeyOf_(d.shopCode, d.customerName);
  var V = sh.getRange(2, 3, last-1, 4).getValues();   // C=ชื่อร้าน D=รหัสร้าน E=เบอร์ F=บาร์โค้ด
  for (var i=0;i<V.length;i++){
    if (String(V[i][3]||'').trim() !== bc) continue;
    if (suggestKeyOf_(V[i][1], V[i][0]) === me) return true;
  }
  return false;
}
function handleSuggest(d){
  var bc   = String(d.barcode||'').trim();
  var name = String(d.name||'').trim();
  if (!name) return { ok:false, error:'no name' };
  var lock = _bgLock_();   /* v1.94 */
  try { if(lock) lock.tryLock(8000); } catch(e){}
  try {
    var sh = ensureSuggestSheet_();
    /* ⭐ v1.50: กันซ้ำเป็น "บาร์โค้ด + ร้าน" (เดิมกันด้วยบาร์โค้ดอย่างเดียว)
       ร้านอื่นแนะนำสินค้าตัวเดียวกัน = ต้องเขียนทุกครั้ง → รู้ว่ามีกี่ร้านที่อยากได้ = สัญญาณสั่งของ
       ร้านเดิมกดซ้ำเท่านั้นที่ข้าม (กันกดรัว) */
    if (bc && suggestExists_(sh, bc, d)) return { ok:true, dup:true, message:'already suggested' };
    var now = new Date();
    _SUGGEST_ERR = '';
    var pf = saveSuggestPhoto_(d.photoFront, 'front_' + bc + '_' + now.getTime());
    var pb = saveSuggestPhoto_(d.photoBack,  'back_'  + bc + '_' + now.getTime());
    var row = [
      Utilities.formatDate(now,'Asia/Bangkok','dd/MM/yyyy'),
      Utilities.formatDate(now,'Asia/Bangkok','HH.mm'),
      String(d.customerName||''), String(d.shopCode||''), String(d.phone||''),
      bc, name, (Number(d.price)||0),
      pf, pb,
      String(d.salemanName||''), String(d.warehouse||''),
      '',                                             // ผู้ตรวจ — แอดมินกรอกเอง
      (_SUGGEST_ERR ? ('⚠️ อัปรูปไม่สำเร็จ: ' + _SUGGEST_ERR) : '')   // v1.48: บอกสาเหตุ ไม่ปล่อยช่องว่างเงียบ ๆ
    ];
    var r = sh.getLastRow() + 1;
    /* ⭐ v1.48: เวลา/รหัสร้าน/เบอร์โทร/บาร์โค้ด ต้องเป็น "ข้อความ" ก่อนเขียน
       ไม่งั้น Google Sheet แปลงเป็นตัวเลข → เวลา 15.02 กลายเป็น 15.2 · เบอร์ 08x… เหลือ 8x… (0 หน้าหาย) */
    sh.getRange(r, 2, 1, 1).setNumberFormat('@');
    sh.getRange(r, 4, 1, 3).setNumberFormat('@');
    sh.getRange(r, 1, 1, row.length).setValues([row]);
    SpreadsheetApp.flush();
    try { pushDiscordSuggest_(row); } catch(e){}
    return { ok:true, message:'suggested' };
  } catch (err) {
    return { ok:false, error:String(err) };
  } finally { try{ lock.releaseLock(); }catch(e){} }
}

/* เด้งเข้า Discord ห้องเดียวกับออเดอร์ของคลังนั้น — แอดมินจะได้เห็นทันทีไม่ต้องเฝ้าชีท */
function pushDiscordSuggest_(row){
  /* ⭐ v1.51: เข้าห้อง "สินค้าแนะนำ" โดยเฉพาะ · ยังไม่ตั้ง = ตกไปห้องออเดอร์ตามคลังเหมือนเดิม (ไม่หาย) */
  var url = DISCORD_WEBHOOK_SUGGEST;
  if (!url || url.indexOf('PASTE') >= 0) url = discordOrderHook_(row[11]).url;
  if (!url || url.indexOf('PASTE') >= 0) return;
  var hook = { url: url };
  var lines = [
    '**ร้าน :** ' + (row[2]||'-') + (row[4] ? (' (' + row[4] + ')') : ''),
    '**บาร์โค้ด :** ' + (row[5]||'-'),
    '**สินค้า :** ' + (row[6]||'-'),
    '**ราคาขายหน้าร้าน :** ' + numFmt(row[7]||0) + ' บาท',
    '**เซลล์ :** (' + (row[11]||'-') + ') ' + (row[10]||'-')
  ];
  if (row[8]) lines.push('[รูปด้านหน้า](' + row[8] + ')' + (row[9] ? (' · [รูปด้านหลัง](' + row[9] + ')') : ''));
  UrlFetchApp.fetch(hook.url, { method:'post', contentType:'application/json',
    payload: JSON.stringify({ username:'Roo', embeds:[{ title:'💡 ลูกค้าแนะนำสินค้าใหม่',
      description: lines.join('\n'), color:0xc9a84c }] }), muteHttpExceptions:true });
}
/* ▶ ⭐ v1.48 — ขอสิทธิ์ Drive (รันครั้งเดียวหลังอัปเดต) — จะเด้งหน้าขออนุญาต กด "อนุญาต" ได้เลย
   ถ้าไม่รัน: เว็บแอปเรียก DriveApp ไม่ได้ → รูปไม่ขึ้น ช่องว่างเปล่า (เคสจริง 12/08) */
function authorizeDrive(){
  var f = suggestFolder_();
  Logger.log('✅ สิทธิ์ Drive พร้อมแล้ว · โฟลเดอร์เก็บรูป: ' + f.getName() + '  (' + f.getUrl() + ')');
  return f.getUrl();
}

/* ▶ ⭐ v1.48 — ซ่อมแถวเก่าในชีท "สินค้าแนะนำ": เวลา 15.2 → 15.02 · เบอร์ 0 หน้าที่หายไป */
function fixSuggestFormat(){
  var sh = ensureSuggestSheet_();
  var last = sh.getLastRow();
  if (last < 2) { Logger.log('ยังไม่มีข้อมูล'); return 'ยังไม่มีข้อมูล'; }
  var n = last - 1;
  var tm = sh.getRange(2,2,n,1).getValues();       // เวลา
  var ph = sh.getRange(2,5,n,1).getValues();       // เบอร์โทร
  var fixT = 0, fixP = 0;
  for (var i=0;i<n;i++){
    var v = tm[i][0];
    if (typeof v === 'number') {                    // 15.02 ถูกเก็บเป็นตัวเลข → คืนเป็นข้อความ
      var hh = Math.floor(v), mm = Math.round((v - hh) * 100);
      tm[i][0] = ('0'+hh).slice(-2) + '.' + ('0'+mm).slice(-2); fixT++;
    }
    var p = ph[i][0];
    if (typeof p === 'number') {                    // 828279546 → 0828279546
      var ps = String(p);
      ph[i][0] = (ps.length === 9 ? '0' : '') + ps; fixP++;
    }
  }
  sh.getRange(2,2,n,1).setNumberFormat('@').setValues(tm);
  sh.getRange(2,4,n,3).setNumberFormat('@');
  sh.getRange(2,5,n,1).setValues(ph);
  SpreadsheetApp.flush();
  var msg = 'ซ่อมเวลา ' + fixT + ' แถว · เบอร์โทร ' + fixP + ' แถว';
  Logger.log('✅ ' + msg);
  return msg;
}

// ▶ สร้างชีท "สินค้าแนะนำ" เดี๋ยวนี้ (เลือกแล้วกด Run — หรือรอให้สร้างเองตอนมีคนส่งครั้งแรกก็ได้)
function setupSuggestSheet(){
  var sh = ensureSuggestSheet_();
  Logger.log('✅ ชีท "' + sh.getName() + '" พร้อมแล้ว · คอลัมน์: ' + SUGGEST_HEAD.join(' | '));
  return sh.getName();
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

/* ⭐ v1.33 — เลือกห้อง Discord ตามคลังของออเดอร์
   คืน {url, wh, fallback} · fallback=true แปลว่าคลังนี้ยังไม่มีห้องของตัวเอง → ใช้ห้องกลาง (ต้องติดป้ายบอกคลัง) */
function discordOrderHook_(wh){
  wh = String(wh||'').trim().toUpperCase().replace(/\s+/g,'');
  var byWh = { 'W1':DISCORD_WEBHOOK_ORDER_W1, 'W2':DISCORD_WEBHOOK_ORDER_W2,
               'W3':DISCORD_WEBHOOK_ORDER_W3, 'W4':DISCORD_WEBHOOK_ORDER_W4 };
  var u = byWh[wh] || '';
  if (u && u.indexOf('PASTE') < 0) return { url:u, wh:wh, fallback:false };   // มีห้องของคลังนี้แล้ว
  /* ⭐ v1.34: คลังที่ยังไม่ตั้งห้อง + ออเดอร์ที่ "ไม่มีคลัง" → เข้าห้อง W1 ทั้งหมด (ผู้ใช้สั่ง 07/08)
     เผื่อ W1 ไม่ได้ตั้งไว้ ค่อยตกไปห้องกลางเป็นด่านสุดท้าย — ยังไงก็ต้องมีที่ลง ห้ามหาย */
  var w1 = DISCORD_WEBHOOK_ORDER_W1;
  if (w1 && w1.indexOf('PASTE') < 0) return { url:w1, wh:wh, fallback:true };
  return { url:DISCORD_WEBHOOK_ORDER, wh:wh, fallback:true };
}

/* ───────── แจ้งเตือน "ออเดอร์เข้า" (ORDER ROO) เข้า Discord (ตอนลูกค้ายืนยันสั่งซื้อ) ───────── */
function pushDiscordOrder(d){
  /* ⭐ v1.52: แยกห้องด้วย "คลังส่ง" ไม่ใช่คลังเซลล์ (ผู้ใช้ยืนยัน 12/08)
     เซลล์อยู่ W3 แต่คลังส่ง W4 → ต้องเข้าห้อง W4 เพราะคนจัดของอยู่ที่คลังส่ง
     ยึด Data Center (รหัสเซลล์ → คลังส่ง) เหมือนที่เขียนลงชีท · หาไม่เจอค่อยใช้ค่าที่แอปส่งมา */
  /* 🔴 v2.30 — ต้นเหตุของเคส 08/09: เดิมยึดคลังส่งของ "เซลล์" อย่างเดียว
     ร้านที่ชีท Customer บอกคนละคลังกับเซลล์ → แจ้งเตือนเข้าห้องผิด คลังเจ้าของออเดอร์ไม่เห็น */
  var _shipWh = resolveShipWh_(d.shopCode, d.customerName, d.salemanCode, d.shipWh, d.warehouse);
  var _sellWh = sellWhFor_(d.salemanCode) || String(d.warehouse||'');
  var hook = discordOrderHook_(_shipWh);
  if(!hook.url || hook.url.indexOf('PASTE')>=0) return;   // ยังไม่ตั้ง webhook ห้องออเดอร์
  var cnt = 0;
  if (Array.isArray(d.items)) d.items.forEach(function(it){ if (String(it.type||'ขาย')==='ขาย' && String(it.status||'')==='อนุมัติ') cnt++; });   // นับเฉพาะรายการขายที่ "สั่งรอบนี้จริง" (อนุมัติ) — ไม่รวมของแถม/รออนุมัติ(ไม่ติ๊ก)/ยกเลิก
  var deliver = String(d.deliver||'').trim();
  var deliverTxt = deliver ? ((/รับ/.test(deliver)?'🏠 ':'🚚 ') + deliver) : '-';
  var shipDay = ''; try { shipDay = shipDayForShop_(d.customerName); } catch(e){}   // วันส่งจากชีทลงทะเบียน (จับด้วยชื่อร้าน)
  var lines = [
    '**เลขที่ออเดอร์ :** ' + (d.orderId||'-'),
    '**ชื่อลูกค้า :** ' + (d.customerName||'-') + (d.phone?(' ('+d.phone+')'):''),
    '**' + cnt + ' รายการ** • ' + numFmt(d.total||0) + ' บาท',
    '**เซลล์ :** (' + (_sellWh||'-') + ') ' + (d.salemanName||'-'),
    '**คลังส่ง :** ' + (_shipWh||'-') + (_sellWh && _shipWh && _sellWh!==_shipWh ? '  ⟵ คนละคลังกับเซลล์' : '')
  ];
  if (shipDay) lines.push('**วันส่ง :** ' + shipDay);
  if (d.note)  lines.push('**หมายเหตุ :** ' + d.note);
  lines.push('**การรับสินค้า :** ' + deliverTxt);
  var embed = {
    title: '🛒 ORDER ROO' + (hook.wh ? (' · ' + hook.wh) : '') + '🛒',   // v1.33: เห็นคลังตั้งแต่หัวข้อ
    description: lines.join('\n'),
    color: 0x0d1b3e
  };
  /* ตกห้องกลางเพราะคลังนี้ยังไม่มีห้อง (หรือออเดอร์ไม่มีคลัง) → บอกให้เห็นชัด จะได้รู้ว่าต้องไปตั้งห้องเพิ่ม */
  if (hook.fallback) embed.footer = { text: hook.wh ? ('คลัง ' + hook.wh + ' · ยังไม่ได้ตั้งห้องแยก → ลงห้อง W1 ไว้ก่อน')
                                                     : '⚠️ ร้านนี้ยังไม่ถูกผูกกับคลัง → ลงห้อง W1 ไว้ก่อน' };
  UrlFetchApp.fetch(hook.url, {
    method:'post', contentType:'application/json',
    /* ⭐ v1.35: ล็อกชื่อผู้ส่ง — webhook ใหม่ Discord ตั้งชื่อสุ่มให้ (เช่น "Spidey Bot")
       ไม่กำหนดไว้ = แต่ละห้องขึ้นชื่อคนละอย่าง ดูเหมือนคนละระบบ */
    payload: JSON.stringify({ username:'Roo', embeds:[ embed ] }), muteHttpExceptions:true
  });
}

/* ▶ ทดสอบห้อง Discord — เลือกฟังก์ชันนี้แล้วกด Run
   จะยิงข้อความทดสอบเข้าห้องของแต่ละคลังที่ตั้งไว้ (คลังที่ยังไม่ตั้ง = บอกใน log เฉย ๆ ไม่ยิงซ้ำห้องกลาง) */
function testDiscordRooms(){
  ['W1','W2','W3','W4'].forEach(function(wh){
    var h = discordOrderHook_(wh);
    if (h.fallback) { Logger.log(wh + ' : ยังไม่ตั้ง webhook → ตกห้องกลาง'); return; }
    var res = UrlFetchApp.fetch(h.url, { method:'post', contentType:'application/json',
      payload: JSON.stringify({ username:'Roo', embeds:[{ title:'🧪 ทดสอบห้อง ' + wh,
        description:'ถ้าเห็นข้อความนี้ในห้อง **#order-roo-' + wh.toLowerCase() + '** แปลว่าต่อถูกแล้ว ✅',
        color:0x2b6fd0 }] }), muteHttpExceptions:true });
    Logger.log(wh + ' : HTTP ' + res.getResponseCode() + ' (204 = สำเร็จ)');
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
/* ⭐ v1.66 (Surat 19/08: "เวลาเอาข้อมูลลง ตัด คุณ ออกจากชื่อเซลล์ให้หน่อย")
   ชื่อเซลล์ในชีท order ปนกัน 2 แบบ — มี "คุณ" กับไม่มี เพราะมาคนละทาง:
     • มาจากแอป            → "ชัยสิทธิ์ มีศิริ (ROO)"       (ไม่มีคำนำหน้า)
     • มาจาก Data Center   → "คุณ ชัยสิทธิ์ มีศิริ (ROO)"   (คอลัมน์ SLMN_NAME มี "คุณ" 79/84 แถว)
   ⚠️ v1.65 (18/08) เปลี่ยนให้ยึด Data Center เป็นหลัก → ร้านทั่วไปเลยเริ่มได้ "คุณ" มาด้วย
      (18/08 มี "คุณ" 125 แถว · 19/08 อีก 93 จากปกติวันละ 0-15) — ผลข้างเคียงจากที่ผมแก้
   → ตัดคำนำหน้าออกตอนเขียนลงชีท/Supabase ให้เหลือรูปแบบเดียว "ชื่อ นามสกุล (ROO)"
   ตัดเฉพาะ "คำนำหน้าที่อยู่หน้าสุด" เท่านั้น — ชื่อที่มีคำนี้อยู่กลาง/ท้าย ไม่โดน */
function stripHonorific_(s){
  return String(s||'').trim().replace(/^(คุณ|นางสาว|นาง|นาย|น\.ส\.|ดร\.)\s*/,'').trim();
}
/* 🔁 v2.22 (Surat 07/09: "ชื่อเซลล์ทุกคนที่สั่ง ROO มา ต้องเป็นชื่อที่ (ROO) เท่านั้น")
   ทางที่ทำให้หลุดมี 2 ทาง — ปิดทั้งคู่:
     ① Direct=D ในชีทร้านทำราคาพิเศษ → ไม่แปลงเลย (ของเดิมตั้งใจ แต่ตอนนี้ไม่เอาแล้ว)
     ② Data Center ไม่มีแถวรหัส RO ของเซลล์คนนั้น → เดิมตกไป else = ได้ชื่อปกติ "เงียบ ๆ"
        v2.22 ให้ถอยไปแปลงด้วยกฎแทน (HSW→ROH, PM→RO) เหมือนที่ร้านทั่วไปทำอยู่แล้ว
   ⚠️ อยากกลับไปเคารพแฟล็ก Direct = เปลี่ยน SALES_ALWAYS_ROO เป็น false บรรทัดเดียว */
var SALES_ALWAYS_ROO = true;
function rooCodeRule_(code){
  var c = String(code||'').trim();
  return c ? c.replace(/^HSW/,'ROH').replace(/^PM/,'RO') : '';
}
function rooNameOf_(name){
  var n = stripHonorific_(String(name||'').trim());
  if (!n) return '';
  return n.indexOf('(ROO)') >= 0 ? n : (n + ' (ROO)');
}
function applySalesmanFormat(d) {
  /* ⭐⭐ v1.65 (Surat 18/08: "จริงๆรหัสเซลล์ให้ไปยึดที่ข้อมูลเซลล์อยู่แล้วหนิ รหัส ROO อะ")
     ลำดับใหม่ — **ถาม Data Center (ตารางข้อมูลเซลล์) ก่อนเสมอ** เพราะที่นั่นมีรหัส ROO ตัวจริง
       Data Center เก็บเซลล์คนเดียวไว้ 2 แถว: แถว ROO (ROW/ROH) + แถวช่องทางเดิม (PMW/HSW/TLW/GP)
       จับคู่ด้วยคอลัมน์ "Sale No ROO" ซึ่งเป็นชื่อกลางที่เหมือนกันทั้ง 2 แถว
     หา Data Center ไม่เจอค่อยถอยไปใช้กติกาเดิม (PM→RO, HSW→ROH) — พรีฟิกซ์อื่นแปลงไม่ได้ ก็คงไว้ ไม่เดา
     เดิม (v1.63-) แปลงด้วย regex อย่างเดียว → TLW103 แปลงไม่ได้ เลยได้ชื่อ "(ROO)" คู่กับรหัส Telesales */
  var raw = String(d.salemanName || '').trim();
  var withRoo = raw ? (raw.indexOf('(ROO)') >= 0 ? raw : raw + ' (ROO)') : '';
  var e = null;
  if (raw) { try { e = dcSalesmanFor_(raw); } catch (err) { Logger.log('[applySalesmanFormat] dc: ' + err); } }
  if (e && e.rCode) {                       // ✅ เจอรหัส ROO ในข้อมูลเซลล์ → ใช้ตัวนี้เสมอ
    d.salemanCode = e.rCode;
    d.salemanName = stripHonorific_(e.rName || withRoo);   // v1.66: ตัด "คุณ" ออก
    return;
  }
  if (withRoo) d.salemanName = stripHonorific_(withRoo);   // ↓ ไม่เจอ → กติกาเดิม (+ตัดคำนำหน้า)
  if (d.salemanCode) d.salemanCode = String(d.salemanCode).replace(/^HSW/, 'ROH').replace(/^PM/, 'RO');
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
  var direct = SALES_ALWAYS_ROO ? false : specialDirectFlag_(code, d.phone);   /* v2.22 */
  var e = dcSalesmanFor_(name);           // {rCode,rName,nCode,nName} จาก Data Center
  if(!direct && e && e.rCode){            // ว่าง → ช่องทาง ROO : รหัส R (ROW/ROH) + ชื่อ "(ROO)"
    d.salemanName = stripHonorific_(e.rName || (name + ' (ROO)'));   // v1.66
    d.salemanCode = e.rCode;
  } else if(!direct){                     /* ⭐ v2.22: ไม่มีแถว RO ในตารางเซลล์ → แปลงด้วยกฎ ไม่ปล่อยชื่อปกติหลุด */
    d.salemanName = rooNameOf_(name);
    d.salemanCode = rooCodeRule_((e && e.nCode) ? e.nCode : (usersSalesCode_(name) || d.salemanCode)) || d.salemanCode;
  } else {                                // มี "Direct" → เปิดตาม Customer เดิม (ไม่แปลง) : รหัสปกติ (PMW/HSW)
    d.salemanName = stripHonorific_(name);   // v1.66
    d.salemanCode = (e && e.nCode) ? e.nCode : usersSalesCode_(name);
  }
}

/* ⭐ v1.37 — ตัวตน "รายบรรทัด" ของร้านส่ง: เซลล์/รหัสเซลล์/รูท/วันส่ง/คลัง ตามรหัสร้านของบรรทัดนั้น
   เดิม resolveSpecialSalesman_ หาแค่ครั้งเดียวจาก d.shopCode (ตัวตนหลัก) แล้วใช้ทั้งบิล
   → บรรทัดที่ถูกจับไปตัวตนอื่น (เช่น "(FN)" คนละรหัสร้าน คนละเซลล์) ได้ชื่อเซลล์ของร้านหลักติดไปด้วย
   เคสจริง: ร้าน มีโชค (FN) 7400010091 = คุณ สุรัตน์ แต่ลงเป็น คุณ นพดล ของ 7400000091
   *memo ต่อ 1 ออเดอร์* — 1 รหัสร้านหาครั้งเดียว (custRouteShip_ มีแคช 10 นาทีของตัวเองอีกชั้น) */
function specialLineIdentity_(d, shopCode, shopName){
  var base = { salemanName:d.salemanName||'', salemanCode:d.salemanCode||'',
               route:d.route||'', shipDay:d.shipDay||'', wh:d.warehouse||'' };
  var code = String(shopCode||'').trim();
  if(!code || code === String(d.shopCode||'').trim()) return base;   // ตัวตนหลัก = ค่าที่หาไว้แล้ว
  if(!d._lineIdc_) d._lineIdc_ = {};
  if(d._lineIdc_[code]) return d._lineIdc_[code];
  var out = { salemanName:base.salemanName, salemanCode:base.salemanCode,
              route:base.route, shipDay:base.shipDay, wh:base.wh };
  try{
    var info = custRouteShip_(code, shopName||'');
    if(info.route)   out.route   = info.route;
    if(info.shipDay) out.shipDay = info.shipDay;
    if(info.wh)      out.wh      = info.wh;
    var nm = info.sales || '';
    if(nm){   // แปลงชื่อ/รหัสเซลล์ด้วยกติกาเดียวกับ resolveSpecialSalesman_ เป๊ะ
      var direct = SALES_ALWAYS_ROO ? false : specialDirectFlag_(code, d.phone);   /* v2.22 */
      var e = dcSalesmanFor_(nm);
      if(!direct && e && e.rCode){ out.salemanName = stripHonorific_(e.rName || (nm + ' (ROO)')); out.salemanCode = e.rCode; }
      else if(!direct){ out.salemanName = rooNameOf_(nm);                                          /* v2.22 */
                        out.salemanCode = rooCodeRule_((e && e.nCode) ? e.nCode : usersSalesCode_(nm)) || out.salemanCode; }
      else { out.salemanName = stripHonorific_(nm); out.salemanCode = (e && e.nCode) ? e.nCode : usersSalesCode_(nm); }
    }
  }catch(e){ try{ Logger.log('[specialLineIdentity_] ' + e); }catch(_){} }
  d._lineIdc_[code] = out;
  return out;
}
/* หา ชื่อรูท + วันส่ง (+ เซลล์ผู้ดูแล + WH) ของร้านจากชีท Customer — จับรหัสบีพลัสก่อน ไม่เจอค่อยจับชื่อร้าน
   *cache ต่อร้าน 10 นาที* — กันสแกน Customer (~4,000 แถว) ซ้ำทุกครั้งที่ sync ตะกร้า (ตอนออเดอร์เยอะ) */
function custRouteShip_(code, name){
  var out = { route:'', shipDay:'', sales:'', wh:'', shipWh:'' };   /* v2.30: + คลังส่งของร้าน (คอลัมน์ AH) */
  code = String(code||'').trim(); name = String(name||'').trim();
  if(!code && !name) return out;
  /* ⚠️ v2.30 เปลี่ยนคีย์ 'rs_' → 'rs2_' เพราะรูปแบบที่แคชไว้เพิ่มช่องที่ 5 (คลังส่ง)
     ถ้าใช้คีย์เดิม ของที่ค้างในแคช 10 นาทีจะคืน shipWh = undefined */
  var cache=null, ckey = 'rs2_' + (code ? ('c'+code) : ('n'+name));
  try{ cache = CacheService.getScriptCache(); var hit = cache.get(ckey);
    if(hit){ var p = JSON.parse(hit); return { route:p[0]||'', shipDay:p[1]||'', sales:p[2]||'', wh:p[3]||'', shipWh:p[4]||'' }; }
  }catch(_){}
  var found = false;
  try{
    var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
    var cust = getSheetByGid(ss, CUSTOMER_SHEET_GID); if(!cust) return out;
    var last = cust.getLastRow(); if(last<2) return out;
    var H = cust.getRange(1,1,1,cust.getLastColumn()).getValues()[0].map(function(h){return String(h).trim();});
    var codeC=H.indexOf('รหัส บีพลัส'), nameC=H.indexOf('ชื่อร้านค้า'),
        salC=H.indexOf('เซลล์ผู้ดูแล'), whC=H.indexOf('WH'), swhC=H.indexOf('คลังส่ง'),   /* v2.30: AH = คลังส่งจริงของร้าน (คนละอันกับ WH ที่เป็นคลังเซลล์) */
        routeC=H.indexOf('ชื่อรูท'), shipC=H.indexOf('วันส่ง');   // "ชื่อรูท" ตรงตัว (ไม่ใช่ "ชื่อรูท-ตำบล")
    /* ⭐ v1.29: หาแถวด้วย TextFinder แล้วอ่าน "เฉพาะคอลัมน์ที่ใช้"
       เดิม getValues() ทั้งชีท (2,600 แถว × ทุกคอลัมน์ รวมคอลัมน์ "รูป" ที่เก็บภาพ base64 ก้อนใหญ่)
       → หนักมาก พังเป็นครั้งคราว → ตกลง catch เงียบ คืนค่าว่าง → แล้วแคชค่าว่างไว้ 10 นาที
       = ออเดอร์ทุกใบของร้านนั้นในช่วงนั้นได้ ชื่อรูท/วันส่ง ว่างหมด (เคสจริง: บิล 19.10 ว่าง / 19.55 ได้) */
    var rowNo = -1, fi, f;
    if (code && codeC >= 0) {
      f = cust.createTextFinder(code).matchEntireCell(true).findAll();
      for (fi=0; fi<f.length; fi++){ if (f[fi].getColumn()-1===codeC && f[fi].getRow()>=2){ rowNo=f[fi].getRow(); break; } }
    }
    if (rowNo < 0 && name && nameC >= 0) {
      f = cust.createTextFinder(name).matchEntireCell(true).findAll();
      for (fi=0; fi<f.length; fi++){ if (f[fi].getColumn()-1===nameC && f[fi].getRow()>=2){ rowNo=f[fi].getRow(); break; } }
    }
    if (rowNo >= 2) {
      var need = Math.max(salC, whC, routeC, shipC, swhC) + 1;      // อ่านแค่ถึงคอลัมน์ที่ต้องใช้ (คอลัมน์รูปอยู่หลังจากนี้ ไม่โดนอ่าน)
      if (need > 0) {
        var rv = cust.getRange(rowNo, 1, 1, need).getValues()[0];
        function _c(c){ return (c>=0 && c<rv.length) ? String(rv[c]||'').trim() : ''; }
        out.route = _c(routeC); out.shipDay = _c(shipC); out.sales = _c(salC); out.wh = _c(whC);
        out.shipWh = _c(swhC).toUpperCase();
        found = true;
      }
    }
  }catch(e){ try{ Logger.log('[custRouteShip_] อ่าน Customer ไม่สำเร็จ: ' + e); }catch(_){} }
  // ⭐ v1.29: แคชเฉพาะตอน "หาเจอจริง" — ล้มเหลว/ไม่เจอ ไม่แคช (เดิมแคชค่าว่างไว้ 10 นาที = พังยาวทั้งช่วง)
  try{ if(cache && found) cache.put(ckey, JSON.stringify([out.route,out.shipDay,out.sales,out.wh,out.shipWh]), 600); }catch(_){}
  return out;
}

/* Data Center (map ชื่อเซลล์) : คืน {rCode,rName,nCode,nName} ของเซลล์ชื่อนี้ — rCode = รหัส ROO (ขึ้นต้น "R") */
/* ⭐ v2.12 (Surat 02/09) — คลังส่งของ "ร้าน" ที่แอปส่งมาพร้อมออเดอร์ (ชีท Customer คอลัมน์ "คลังส่ง")
   ร้านที่มีชื่อในชีทแล้ว = ใช้คลังส่งจริงของร้านนั้น · ไม่มี/แอปเวอร์ชันเก่า = ใช้คลังส่งของเซลล์จาก Data Center เหมือนเดิม
   ต้องตรงกับที่ลูกค้าเห็นในแอป ไม่งั้นเลือกของจากคลังหนึ่งแต่บิลสั่งอีกคลังไปจัด */
function _shopShipWh_(d){ var w=String((d&&d.shipWh)||'').trim().toUpperCase(); return /^(W[1-4]|C4)$/.test(w) ? w : ''; }

/* 🚚 v2.30 (Surat 10/09) — "คลังส่ง" ต้องยึด **ชีท Customer ของร้านนั้น ๆ** ทุกจุด
   เคสจริง 08/09: ร้าน "โอ้ยลมมันเย็น" Customer=W1 แต่เซลล์ ROW303 ใน Data Center คลังส่ง=W4
   แถวในชีท/Supabase ลง W1 ถูกแล้ว (v2.12) แต่ **แจ้งเตือน Discord เข้าห้อง W4**
   → W1 ไม่เห็นออเดอร์ของตัวเอง เกือบหลุด

   ต้นเหตุ = แต่ละจุดใช้คนละแหล่ง (ร้าน/เซลล์) — v2.30 รวมมาที่นี่ที่เดียว
   ลำดับ  ① ชีท Customer คอลัมน์ "คลังส่ง" (จับรหัสบีพลัสก่อน ไม่เจอค่อยจับชื่อร้าน)
          ② ค่าที่แอปส่งมา (แอป v4.52+ อ่านคอลัมน์เดียวกัน — เผื่อชีทอ่านไม่ออกชั่วคราว)
          ③ คลังส่งของ "เซลล์" จาก Data Center (ร้านที่ยังไม่มีชื่อในชีท Customer)
          ④ ค่าที่แอปส่งมาเป็นคลังเฉย ๆ — ห้ามคืนว่าง ไม่งั้นออเดอร์ไม่มีที่ลง

   ⚠️ memo ต่อ 1 รอบการทำงาน — buildOrderRow_ ถูกเรียก "ต่อ 1 รายการ" (บิลใหญ่ 300 รายการ)
      ไม่ memo แล้วถ้า CacheService พลาด = ยิง TextFinder สแกน Customer 300 รอบ = ตายกลางทาง */
var _RSWH_MEMO_ = {};
function shopShipWhSheet_(code, name){
  var k = String(code||'') + '\u0000' + String(name||'');
  if (_RSWH_MEMO_.hasOwnProperty(k)) return _RSWH_MEMO_[k];
  var w = '';
  try{ w = String(custRouteShip_(code, name).shipWh||'').trim().toUpperCase(); }catch(e){}
  if(!/^(W[1-4]|C4)$/.test(w)) w = '';
  _RSWH_MEMO_[k] = w;
  return w;
}
function resolveShipWh_(code, name, salesCode, appShipWh, fallbackWh){
  var w = shopShipWhSheet_(code, name);                                    // ① ร้าน (ชีท Customer)
  if(w) return w;
  w = String(appShipWh||'').trim().toUpperCase();
  if(/^(W[1-4]|C4)$/.test(w)) return w;                                    // ② ที่แอปส่งมา
  return shipWhFor_(salesCode) || String(fallbackWh||'');                  // ③ เซลล์ → ④ ค่าเดิม
}

/* ⭐ v1.38 — "คลังส่ง" ของเซลล์แต่ละคน จากชีท Data Center (คอลัมน์ 'รหัส' → 'คลังส่ง')
   ทำไมต้องมี: คลังที่เซลล์สังกัด (คลังเซลล์) กับคลังที่จ่ายของ (คลังส่ง) ไม่จำเป็นต้องเป็นคลังเดียวกัน
   เจอจริง 7 รหัส เช่น ROW301 คลังเซลล์ W3 → คลังส่ง W1 · ROW303 คลังเซลล์ W3 → คลังส่ง W4
   เดิมโค้ดก็อปคลังของร้าน/เซลล์มาใส่ 'คลังส่ง' ตรง ๆ → ลง W3 ผิด ทำให้หาร้านไม่เจอตอนเปิดบิล
   *แคช 10 นาที* — ตารางเล็กและแทบไม่เปลี่ยน แต่ถูกเรียกทุกแถวที่เขียนออเดอร์ */
var _WH_MEMO = null;   // แคชระดับ execution (บิลเดียวมีหลายสิบแถว — อ่านชีทครั้งเดียวพอ)
function whMap_(){
  if (_WH_MEMO) return _WH_MEMO;
  var cache = null, CK = 'dcwh_v2';
  try { cache = CacheService.getScriptCache(); var hit = cache.get(CK); if (hit) { _WH_MEMO = JSON.parse(hit); return _WH_MEMO; } } catch(e){}
  var m = { sell:{}, ship:{} };
  try {
    var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
    var dc = getSheetByGid(ss, DATA_CENTER_GID);
    if (dc) {
      var last = dc.getLastRow();
      if (last >= 2) {
        var H = dc.getRange(1,1,1,dc.getLastColumn()).getValues()[0].map(function(h){ return String(h).trim(); });
        var cC = H.indexOf('รหัส'), sC = H.indexOf('คลังเซลล์'), wC = H.indexOf('คลังส่ง');
        if (cC >= 0 && (sC >= 0 || wC >= 0)) {
          var V = dc.getRange(2, 1, last-1, Math.max(cC,sC,wC)+1).getValues();
          for (var i=0;i<V.length;i++){
            var code = String(V[i][cC]||'').trim(); if(!code) continue;
            var sw = sC>=0 ? String(V[i][sC]||'').trim() : '';
            var hw = wC>=0 ? String(V[i][wC]||'').trim() : '';
            if (sw && !m.sell[code]) m.sell[code] = sw;
            if (hw && !m.ship[code]) m.ship[code] = hw;
          }
        }
      }
    }
  } catch(e){ try{ Logger.log('[whMap_] ' + e); }catch(_){} }
  /* แคชเฉพาะตอนอ่านได้จริง — ชีทสะดุดแล้วแคชค่าว่างไว้ 10 นาที = ออเดอร์ช่วงนั้นคลังผิดยกชุด
     (กับดักแบบเดียวกับที่เคยเจอใน custRouteShip_ v1.29) */
  if (Object.keys(m.ship).length || Object.keys(m.sell).length) {
    _WH_MEMO = m; try { if (cache) cache.put(CK, JSON.stringify(m), 600); } catch(e){}
  }
  return m;
}
// คลังส่ง / คลังเซลล์ ของรหัสเซลล์ · ไม่เจอ = '' (ให้ผู้เรียก fallback เอง ห้ามคืนค่ามั่ว)
function shipWhFor_(salesCode){ var c=String(salesCode||'').trim(); return c ? (whMap_().ship[c]||'') : ''; }
function sellWhFor_(salesCode){ var c=String(salesCode||'').trim(); return c ? (whMap_().sell[c]||'') : ''; }
function dcSalesmanFor_(name){
  /* ⚠️ v1.65 — ต้องตัด "(ROO)" ออกจาก **คำค้น** ด้วย
     key ของแต่ละแถวข้างล่างตัด (roo) ทิ้งอยู่แล้ว แต่คำค้นไม่ตัด → ไม่มีวันตรงกัน
     บั๊กนี้ทำให้ v1.64 (ที่ตั้งใจแก้รหัส TLW→ROW) **ไม่ทำงานเลย** เพราะ applySalesmanFormat
     เติม " (ROO)" ให้ชื่อก่อนแล้วค่อยส่งมาค้น → 'ปรมาภรณ์ชูประเสริฐชัย(ROO)' ≠ 'ปรมาภรณ์ชูประเสริฐชัย' */
  var norm = normName_(String(name||'').replace(/\(\s*roo\s*\)/ig,'')); if(!norm) return null;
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
/* ⭐ v1.74 — เดิมเจอ uid ใหม่แล้ว **เขียนทับ** ช่อง User ID ทันที
   ผลจริง: สาขาที่มีไลน์ 2 เครื่อง (เจ้าของ+ลูกน้อง) ใครกดยืนยันล่าสุด คนนั้นได้สรุปคนเดียว
           อีกคนหลุดเงียบ ๆ ไม่มีใครรู้ · เคสจริง 20/08 แถววัดคู้เป็น uid เก่า แต่คนสั่งจริงเป็นอีก uid
   ใหม่: ช่องหลักว่าง → เขียนช่องหลัก · ช่องหลักมีแล้ว → ต่อท้าย "User ID เพิ่ม" (ไม่มีคอลัมน์ = สร้างให้) */
function captureSpecialUid_(uid, phone){
  uid = String(uid||'').trim(); phone = String(phone||'').replace(/\D/g,'');
  if(!uid || !phone) return;
  try{
    var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
    var sh = getSheetByGid(ss, SPECIAL_SHEET_GID);
    if(!sh) return;
    var last = sh.getLastRow(); if(last<2) return;
    var H = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0].map(function(h){ return String(h).trim(); });
    var phC = H.indexOf('เบอร์'), uidC = H.indexOf('User ID'), exC = H.indexOf('User ID เพิ่ม');
    if(phC<0 || uidC<0) return;
    if(exC<0){                                   // ยังไม่มีคอลัมน์ → สร้างต่อท้ายให้เลย (โค้ดหาจากชื่อหัว ตำแหน่งไม่สำคัญ)
      exC = H.length;
      sh.getRange(1, exC+1).setValue('User ID เพิ่ม').setFontWeight('bold');
      SpreadsheetApp.flush();
    }
    var w = Math.max(sh.getLastColumn(), exC+1);
    var vals = sh.getRange(2,1,last-1,w).getValues();
    var wrote = false;
    for(var i=0;i<vals.length;i++){
      if(String(vals[i][phC]||'').replace(/\D/g,'')!==phone) continue;
      var main = String(vals[i][uidC]||'').trim();
      if(!main){ sh.getRange(i+2, uidC+1).setNumberFormat('@').setValue(uid); wrote = true; continue; }
      if(main===uid) continue;
      var ex = String(vals[i][exC]||'').trim();
      var list = ex ? ex.split(/[,\n;]+/).map(function(x){ return x.trim(); }).filter(String) : [];
      if(list.indexOf(uid)>=0) continue;
      list.push(uid);
      sh.getRange(i+2, exC+1).setNumberFormat('@').setValue(list.join(', '));
      wrote = true;
    }
    if(wrote){ try{ syncFollowerShops(); }catch(e){} }
  }catch(e){ Logger.log('[captureSpecialUid_] '+e); }
}

/* ───────── เขียน/อัปเดตรายการออเดอร์ลงแท็บ "order" ─────────
   - แถวใหม่ (สินค้านี้ยังไม่เคยมีใน orderId นี้) → append เขียนครั้งเดียว
   - แถวเดิม (orderId + บาร์โค้ด + รูปแบบ + หน่วย ตรงกัน) → อัปเดตเฉพาะ "สถานะอนุมัติ / จำนวน / ราคา / ยอดเงินรวม"
     *ไม่ลบแถว ไม่แตะคอลัมน์อื่น* (ผู้อนุมัติ/วันกำหนดส่ง/billId/สถานะจัด ฯลฯ ที่แอดมินกรอกไว้ยังอยู่ครบ) */
// รูปแบบมีแค่ "ขาย"/"แถม" — ค่าหน่วยที่หลุดมา (CS/PA/EA) หรืออื่นๆ ที่ไม่ใช่ "แถม" ถือเป็น "ขาย"
/* ⭐ v1.40 — รหัสบรรทัดจริง (แบบเดียวกับ Sales App): <orderId>-001, -002, ...
   ออกเลขต่อจากที่มีอยู่แล้วในบิล (d._lineSeq ตั้งไว้ตอนสแกนแถวของ orderId นี้)
   → draft ที่ทยอยโตทีละรายการก็ไม่ซ้ำ · เขียนครั้งเดียวตอน append แล้วไม่แก้ย้อนหลังอีกเลย */
function _nextLineId_(d){
  if(!d || !d.orderId) return '';
  var n = (Number(d._lineSeq)||0) + 1;
  d._lineSeq = n;
  return String(d.orderId).trim() + '-' + (n < 1000 ? ('00'+n).slice(-3) : String(n));
}
/* 🔢 v2.36 — เลขบรรทัด/รอบบิลสูงสุดของ orderId นี้ "ใน Supabase" (ใช้เฉพาะตอนชีทไม่มีประวัติของบิลนี้แล้ว)
   ต้นเหตุ: archiveOld/purgeOld (v2.33) ย้ายแถวเก่าออกจากชีท แต่ Supabase ยังเก็บไว้ · ลูกค้าที่ตะกร้าใช้ orderId เดิม
   สั่งรอบใหม่ → ชีทว่าง → ออก lineId -001 และ billId -1 ซ้ำรอบที่นำเข้าไปแล้ว → ตัวล็อก "จัดแล้ว" ใน supaSync จับแถวใหม่ผิดตัว
   เรียกทุกครั้งที่เขียนบิล แต่ยิง Supabase จริงแค่ครั้งแรก/6 ชม. ต่อ orderId (CacheService) — ค่าที่จำไว้ "เก่า" ได้ไม่เป็นไร
   เพราะเลขที่ออกหลังจากนั้นอยู่ในชีทอยู่แล้ว (เอา max ของสองฝั่ง) · พัง/ไม่มี = คืน 0 (พฤติกรรมเดิม) */
var _SUPA_MAX_CACHE_ = {};
function _supaOrderMax_(sheetName, oid){
  var o = String(oid||'').trim(), out = { seq:0, round:0 };
  if (!o || !SUPA_ALL) return out;
  if (_SUPA_MAX_CACHE_[o]) return _SUPA_MAX_CACHE_[o];
  var table = (sheetName === SPECIAL_ORDER_SHEET_NAME) ? 'roo_special_sales' : 'roo_sales';
  var _ck = 'smax_' + table + '_' + o, _cache = null;
  try { _cache = CacheService.getScriptCache(); var _cv = _cache.get(_ck); if (_cv) { out = JSON.parse(_cv); _SUPA_MAX_CACHE_[o] = out; return out; } } catch(_eC){}
  try {
    var r = UrlFetchApp.fetch(SUPABASE_URL + '/rest/v1/' + table + '?orderId=eq.' + encodeURIComponent(o) + '&select=lineId,billId&limit=5000',
              { method:'get', headers:{ apikey:SUPABASE_KEY, Authorization:'Bearer ' + SUPABASE_KEY }, muteHttpExceptions:true });
    if (r.getResponseCode() === 200) {
      var arr = JSON.parse(r.getContentText() || '[]');
      for (var i = 0; i < arr.length; i++){
        var sn = _lineSeqOf_(arr[i]['lineId'], o); if (sn > out.seq) out.seq = sn;
        var bv = String(arr[i]['billId']||'').trim();
        if (bv.indexOf(o + '-') === 0) { var bm = bv.slice(o.length + 1).match(/^(\d+)/); if (bm && Number(bm[1]) > out.round) out.round = Number(bm[1]); }
      }
      if (out.seq || out.round) Logger.log('[supaOrderMax] ' + o + ' Supabase มีประวัติ seq=' + out.seq + ' round=' + out.round);
      try { if (_cache) _cache.put(_ck, JSON.stringify(out), 21600); } catch(_eP){}
    }
  } catch(e) { try{ Logger.log('[supaOrderMax] ' + e); }catch(_){} }
  _SUPA_MAX_CACHE_[o] = out;
  return out;
}
// รหัสบรรทัดของบิลนี้หรือเปล่า (ใช้ทั้งตอนออกเลขต่อ และตอนซ่อมแถวเก่า)
function _lineSeqOf_(v, oid){
  var pfx = String(oid||'').trim() + '-';
  var s = String(v||'').trim();
  if (!pfx || s.indexOf(pfx) !== 0) return 0;
  var m = s.slice(pfx.length).match(/^(\d+)$/);
  return m ? Number(m[1]) : 0;
}
/* ⭐ v1.44 — หาแท็บ "Order ร้านส่ง": ชื่อก่อน ไม่เจอค่อยใช้ gid สำรอง
   (เดิมหาด้วยชื่ออย่างเดียว — เปลี่ยนชื่อแท็บเมื่อไหร่ ออเดอร์ร้านส่งพังทั้งระบบทันที) */
function specialOrderSheet_(ss){
  return ss.getSheetByName(SPECIAL_ORDER_SHEET_NAME) || getSheetByGid(ss, SPECIAL_ORDER_SHEET_GID);
}
/* ⭐ v1.67 — ซ่อมหัวคอลัมน์แท็บออเดอร์ก่อนเขียน (กันข้อมูลลงผิดช่องเงียบ ๆ)
   ⚠️ ซ่อม "เฉพาะรูปแบบที่ชัดเจน" เท่านั้น — ห้ามเดา ห้ามแตะหัวอื่น
   เคสจริง 19/08: แท็บ "Order ร้านส่ง" A1='ชื่อ-สกุล' · D1 ว่าง (ที่ถูก A1='วัน' D1='ชื่อ-สกุล')
   ผล: 'วัน' ไม่มีที่ลง → วันหาย · ชื่อเซลล์ไปโผล่คอลัมน์ A · คอลัมน์ D ว่างตลอด */
function fixOrderHeader_(sh){
  try{
    var last = sh.getLastColumn(); if (last < 5) return false;
    var H = sh.getRange(1,1,1,last).getValues()[0].map(function(x){ return String(x||'').trim(); });
    var fixed = '';
    if (H[0]==='ชื่อ-สกุล' && H[3]==='' && H[1]==='เวลา' && H[2]==='email'){
      sh.getRange(1,1).setValue('วัน'); sh.getRange(1,4).setValue('ชื่อ-สกุล');
      fixed = "A1: 'ชื่อ-สกุล' → 'วัน' · D1: (ว่าง) → 'ชื่อ-สกุล'";
    } else if (H[0]==='' && H[1]==='เวลา' && H[3]==='ชื่อ-สกุล'){
      sh.getRange(1,1).setValue('วัน');
      fixed = "A1: (ว่าง) → 'วัน'";
    } else if (H[3]==='' && H[0]==='วัน' && H[1]==='เวลา' && H[2]==='email' && H[4]==='รหัสเซลล์'){
      sh.getRange(1,4).setValue('ชื่อ-สกุล');
      fixed = "D1: (ว่าง) → 'ชื่อ-สกุล'";
    }
    if (fixed){ try{ console.warn('fixOrderHeader_ [' + sh.getName() + '] ' + fixed); }catch(e){} return true; }
  }catch(e){ try{ console.warn('fixOrderHeader_', e); }catch(e2){} }
  return false;
}
function typeKey(t){ return String(t||'').trim()==='แถม' ? 'แถม' : 'ขาย'; }
/* 🔁 v2.31 — "ของที่สั่งไปแล้ว" ห้ามกลับมาเป็นแถวรออนุมัติอีก
   เคสจริง เจ๊ลั้ง วัดคู้ 11/09: 08.53 ยืนยัน ORD1788965308761 → 10.20 ชุดเดิมเป๊ะ ๆ
   โผล่เป็น "รออนุมัติ" ใต้ ORD1789096836346  (ร้านเปิดหลายเครื่อง: เครื่อง B ยืนยัน
   เครื่อง A ไม่รู้ เห็นชีทว่างเลยคิดว่า sync ตัวเองหาย → ดันตะกร้าเดิมขึ้นใหม่) */
var DONE_WIN_MS = 12*3600*1000;   // บอกแอปว่า "ของพวกนี้สั่งไปแล้ว" → แอปตัดออกจากตะกร้า
var DUP_WIN_MS  =  2*3600*1000;   // ฝั่งเขียน: ไม่ append แถวรออนุมัติซ้ำของที่เพิ่งยืนยัน

/* หน่วยในชีทเก็บเป็น "ลังx12(CS)" / "ชิ้นx1(EA)" → ดึงตัวย่อในวงเล็บออกมา
   ต้องให้ตรงกับคีย์ตะกร้าฝั่งแอป (ชื่อสินค้า + '__' + CS/PA/BP/EA) */
function _unitType_(u){
  var m = /\((CS|PA|BP|EA)\)\s*$/i.exec(String(u||'').trim());
  return m ? m[1].toUpperCase() : '';
}
/* คีย์ "ของที่สั่งไปแล้ว" ของร้านนี้ภายใน winMs — แคช 90 วิ (draft ยิงถี่มาก)
   จับสาขาด้วย เพราะร้านเดียวกันคนละสาขาสั่งของตัวเดียวกันได้ */
function _shopDoneKeys_(sh, shop, branch, winMs){
  var out = {};
  try{
    shop = String(shop||'').trim(); if(!shop || !sh) return out;
    branch = String(branch||'').trim();
    var ck = 'dk_' + sh.getSheetId() + '_' + Utilities.base64EncodeWebSafe(shop + '|' + branch).slice(0,60) + '_' + winMs;
    var cache = null;
    try{ cache = CacheService.getScriptCache(); var hit = cache.get(ck); if(hit) return JSON.parse(hit); }catch(_){}
    var last = sh.getLastRow(); if(last < 2) return out;
    var H = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0];
    function col(n){ for(var i=0;i<H.length;i++){ if(normHead(H[i])===normHead(n)) return i; } return -1; }
    var cShop=col('ชื่อร้าน'), cSt=col('สถานะอนุมัติ'), cNm=col('ชื่อสินค้า'), cUn=col('หน่วย'),
        cBc=col('Barcode'), cD=col('วัน'), cT=col('เวลา'), cOid=col('orderId'), cNote=col('หมายเหตุ');
    if(cShop<0 || cSt<0 || cNm<0) return out;
    var need = Math.max(cShop,cSt,cNm,cUn,cBc,cD,cT,cOid,cNote) + 1;
    /* ออเดอร์ append ตามเวลา → ของใหม่อยู่ท้ายชีท อ่านแค่ 3,000 แถวท้ายพอ
       (ครอบคลุมหลายวัน — กว้างกว่าหน้าต่าง 12 ชม. เยอะ) */
    var n = Math.min(3000, last-1), start = last - n + 1;
    var V = sh.getRange(start, 1, n, need).getValues();
    var now = new Date().getTime();
    var bkey = branch ? ('สาขา' + branch.replace(/\s+/g,'')) : '';
    for(var i=0;i<V.length;i++){
      if(String(V[i][cShop]||'').trim() !== shop) continue;
      if(String(V[i][cSt]||'').trim() !== 'อนุมัติ') continue;
      if(bkey && cNote>=0 && String(V[i][cNote]||'').replace(/\s+/g,'').indexOf(bkey) < 0) continue;
      var stp = _rowStamp_(V[i][cD], V[i][cT]); if(!stp || (now-stp) > winMs) continue;
      var nm = String(V[i][cNm]||'').trim(); if(!nm) continue;
      var ty = cUn>=0 ? _unitType_(V[i][cUn]) : ''; if(!ty) continue;
      var k = nm + '__' + ty;
      if(!out[k] || stp > out[k].t) out[k] = { k:k, t:stp, oid: cOid>=0 ? String(V[i][cOid]||'').trim() : '' };
    }
    try{ if(cache) cache.put(ck, JSON.stringify(out), 90); }catch(_){}
  }catch(e){ try{ Logger.log('[_shopDoneKeys_] ' + e); }catch(_){} }
  return out;   // ผิดพลาด = คืนว่าง = ทำงานเหมือนเดิมทุกอย่าง (fail-open)
}
function lineKey(barcode, type, unit){
  return String(barcode||'').trim() + '|' + typeKey(type) + '|' + String(unit||'').trim();
}
/* v2.31: รายการนี้ร้าน "เพิ่งยืนยันไปแล้วในบิลอื่น" หรือเปล่า */
function _shopDoneHit_(map, it, oid){
  try{
    if(!map) return null;
    var ty = _unitType_((it && it.unit) || ''); if(!ty) return null;
    var h = map[String((it && it.name) || '').trim() + '__' + ty];
    return (h && h.oid && h.oid !== String(oid||'').trim()) ? h : null;
  }catch(e){ return null; }
}
function writeOrderToSheet(d, opts) {
  opts = opts || {};
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var sheetName = opts.sheetName || ORDER_SHEET_NAME;
  var sh = ss.getSheetByName(sheetName)
        || (sheetName === SPECIAL_ORDER_SHEET_NAME ? getSheetByGid(ss, SPECIAL_ORDER_SHEET_GID)   // ⭐ v1.44: ร้านส่งก็มีตัวสำรองแล้ว
                                                   : getSheetByGid(ss, ORDER_SHEET_GID));
  if (!sh) return { ok:false, error:'order sheet "' + sheetName + '" not found', sh:null };
  // ── ล็อกสคริปต์: กัน syncOrder กับ confirm (หรือ sync ถี่ๆ) วิ่งชนกันแล้ว append แถวซ้ำ ──
  var lock = LockService.getScriptLock();
  var gotLock = false;
  /* v1.93 — แยกความอึดตามงาน (v1.91 ให้ทุกงานรอ 70 วิเท่ากัน = ตะกร้าไปกองแย่งคิวกับบิลจริง)
     · "กดยืนยัน" (assignBill/stampDate) = ลูกค้ารออยู่หน้าจอ ห้ามปัด → รอได้ถึง ~70 วิ
     · "ตะกร้า" (draft) = ถอยเร็วใน ~22 วิ แล้วปล่อยคิวให้คนอื่น — ของไม่หาย เพราะแอป (v4.36+)
       จำว่าชิ้นไหนยังไม่ขึ้นชีทและดันขึ้นใหม่เอง + เก็บใน IndexedDB แล้ว (v4.37) */
  var _isConfirm = !!(opts.assignBill || opts.stampDate);
  var _waits = _isConfirm ? [20000, 25000, 25000] : [22000];
  for (var _lk = 0; _lk < _waits.length && !gotLock; _lk++) {
    try { lock.waitLock(_waits[_lk]); gotLock = true; } catch (_eLk) {}
  }
  /* 🛑 v1.89: ล็อกไม่ได้ = "ไม่เขียนเลย" — เดิมเขียนต่อแบบไม่มีล็อก = ต้นตอแถวผี/เขียนหลุดแถวทุกเคส
     (23/08 แฟนต้า/บิ๊กโคล่า · 25-26/08 แถวผี รออนุมัติ ชุดใหม่) · draft: รอบ sync ถัดไปเขียนซ้ำให้เอง
     confirm: แอปเห็นไม่สำเร็จ ลูกค้ากดยืนยันซ้ำ · เด้ง Discord กัน "ออเดอร์หายเงียบ" */
  if (!gotLock) {
    /* v1.90: เด้งเฉพาะบิลที่โดนปัด "ซ้ำใน 15 นาที" — ครั้งแรกเงียบ (แอป retry ติดเองแทบทุกครั้ง
       เด้งทุกครั้ง = ห้องแตกช่วงชั่วโมงเร่ง เคสจริง 27/08 เช้า 4 เด้งใน 20 นาที ทั้งที่ไม่มีอะไรหาย) */
    try {
      var _bc = CacheService.getScriptCache(), _bk = 'busy1_' + String(d.orderId||'');
      if (_bc.get(_bk))
        _supaAlert_('บิล ' + (d.orderId||'?') + ' ร้าน ' + (d.customerName||'') + ' โดนปัดซ้ำ 2 ครั้งใน 15 นาที (คิวเขียนไม่ว่าง) - แอปจะลองใหม่เอง แต่ถ้าลูกค้าทักว่ายืนยันไม่ผ่าน ให้กดยืนยันซ้ำ', '', '⏳ คิวเขียนชีทแน่น (ระบบกันเขียนชนกัน - ไม่มีข้อมูลหาย)');
      else _bc.put(_bk, '1', 900);
    } catch(_e){}
    return { ok:false, error:'busy - ระบบกำลังเขียนออเดอร์อื่นอยู่ ลองใหม่อีกครั้ง', sh:null };
  }
  try {
    /* ⭐ v1.56: คอลัมน์ "ที่มา" = การ์ดแนะนำที่ทำให้สินค้าชิ้นนี้เข้าตะกร้า (เคยซื้อ / ขายดีในพื้นที่ / ว่าง=ลูกค้าหาเอง)
       ไม่มีก็เติมหัวคอลัมน์ต่อท้ายให้เอง — ใช้วัดว่าการ์ดแนะนำทำให้เกิดยอดจริงแค่ไหน */
    fixOrderHeader_(sh);                       // ⭐ v1.67: หัวเพี้ยน = ข้อมูลลงผิดช่องเงียบ ๆ → ซ่อมก่อนเสมอ
    var headers = ensureCols_(sh, ['ที่มา']);
    function col(name){ for (var i=0;i<headers.length;i++){ if (normHead(headers[i])===normHead(name)) return i; } return -1; }
    var srcCol=col('ที่มา');
    var oidCol=col('orderId'), bcCol=col('Barcode'), typeCol=col('รูปแบบ'), unitCol=col('หน่วย');
    var qtyCol=col('จำนวน'), priceCol=col('ราคา'), totalCol=col('ยอดเงินรวม'), statusCol=col('สถานะอนุมัติ');
    var shopCol=col('ชื่อร้าน'), codeCol=col('รหัสร้าน');   // ร้านส่ง: อัปเดตตัวตน (ใบกำกับ) ตอนกดส่ง
    var dateCol=col('วัน'), timeCol=col('เวลา');   // กดยืนยัน → เปลี่ยนเป็นวัน/เวลาที่กดส่ง (draft อาจคนละวัน)
    var deliverCol=col('รูปแบบการจัดส่ง');   // อัปเดตทุกแถวตามค่าปัจจุบัน (กันบิลเดียวปนกันถ้าเปลี่ยนวิธีรับกลางคัน)
    var noteCol=col('หมายเหตุ');   // sync หมายเหตุให้แถวเดิม (draft append ตอน note ยังว่าง → confirm ค่อยมี — เหมือน deliver)
    var grpCol=col('วันกำหนดส่ง');   // ⭐ v1.36: คอลัมน์นี้เอามาเก็บ "กลุ่มบิล 1-4" ของร้านส่ง (เดิมว่างไม่เคยใช้)
    var salNCol=col('ชื่อ-สกุล'), salCCol=col('รหัสเซลล์'), whCol=col('คลัง'), whsCol=col('คลังส่ง');   // v1.37: เซลล์/คลัง รายบรรทัด
    var routeCol=col('ชื่อรูท'), shipCol=col('วันส่ง');   // v1.29: เดิมเขียนเฉพาะ "แถวใหม่" → แถวที่อัปเดตในที่เดิมไม่เคยได้ค่า
    var _now = new Date(), nowDate = Utilities.formatDate(_now,'Asia/Bangkok','dd/MM/yyyy'), nowTime = Utilities.formatDate(_now,'Asia/Bangkok','HH.mm');
    var items = d.items || [];

    // live = แถวที่ยัง "รออนุมัติ" (จับคู่/อัปเดตได้) · frozen = แถว "อนุมัติ" (ตัดสินแล้ว → กัน draft ค้างมา append "รออนุมัติ" ซ้ำ)
    //   *freeze เฉพาะ "อนุมัติ"* — "ไม่อนุมัติ" ไม่ freeze (สั่งสินค้าตัวเดิมซ้ำ = append แถวใหม่ได้ ตามที่ต้องการ)
    //   → partial-checkout: บิลที่ยืนยันบางส่วน (มีทั้งอนุมัติ+รออนุมัติ) ยัง sync/แก้ draft ต่อได้ (ไม่ block ทั้งบิลเหมือน skipIfConfirmed เดิม)
    var live = {}, frozen = {}, block = [], blockTop = 0;
    /* 🔁 v2.31: ของที่ร้านนี้ "เพิ่งยืนยันไปใน 2 ชม." (บิลอื่น) — ใช้เฉพาะตอนซิงก์ตะกร้า */
    var _shopDone = null;
    if (opts.skipIfConfirmed) {
      try{
        var _br = (String(d.note||'').match(/สาขา\s*(\S+)/) || [])[1] || '';
        _shopDone = _shopDoneKeys_(sh, String(d.customerName||'').trim(), _br, DUP_WIN_MS);
      }catch(_e){ _shopDone = null; }
    }
    // ค้นเฉพาะแถวของ orderId นี้ด้วย TextFinder แทนอ่านทั้งชีท → เร็วคงที่แม้ชีทโตหลายพันแถว (กันหน่วง/ค้างตอนออเดอร์เยอะ)
    if (oidCol >= 0 && d.orderId) {
      var _oid = String(d.orderId).trim();
      var finds = sh.createTextFinder(_oid).matchEntireCell(true).findAll();
      var rws = [];
      for (var fi=0; fi<finds.length; fi++){ var fc=finds[fi]; if (fc.getColumn()-1===oidCol && fc.getRow()>=2) rws.push(fc.getRow()); }   // เฉพาะที่เจอในคอลัมน์ orderId (ไม่เอา billId)
      if (rws.length){
        var minR=rws[0], maxR=rws[0];
        for (var q=1;q<rws.length;q++){ if(rws[q]<minR)minR=rws[q]; if(rws[q]>maxR)maxR=rws[q]; }
        block = sh.getRange(minR, 1, maxR-minR+1, headers.length).getValues();   // อ่านช่วงแถวที่เกี่ยวเท่านั้น (≤ ทั้งชีทเสมอ)
        blockTop = minR;                                                          // แถวจริงของ block[0] (ใช้แปลง index → เลขแถวตอนเขียนกลับ)
        for (var bi=0; bi<block.length; bi++){
          var rv=block[bi];
          if (String(rv[oidCol]).trim() !== _oid) continue;
          var st = statusCol>=0 ? String(rv[statusCol]||'') : '';
          var k = lineKey(rv[bcCol], rv[typeCol], rv[unitCol]);
          /* 🚨 v2.07 (เคสจริง 29/08 เจ๊ลั้ง: ของในแอป 47 รายการ แต่ขึ้นชีทแค่ 3)
             เดิม: สินค้าที่ "เคยยืนยัน" ในบิลนี้ = frozen ถาวร -> ซิงก์ตะกร้ารอบต่อไปจะ "ข้าม" ไปเลย
                   ร้านที่ใช้เลขบิลเดิมยาว ๆ (มีของค้างในตะกร้าตลอด เลขบิลเลยไม่รีเซ็ต) จะสั่งสินค้าตัวเดิมซ้ำไม่ได้อีกเลย
                   = ลูกค้าเห็นของในแอปครบ แต่หลังบ้านไม่มี -> "ออเดอร์หาย หาไม่เจอ"
             เจตนาเดิมของ frozen คือกัน draft ที่ค้างมา "คืนชีพ" ทันทีหลังกดยืนยัน -> จำกัดเวลาไว้ 15 นาทีพอ
             เกินกว่านั้น = ลูกค้าสั่งรอบใหม่จริง ต้องได้แถวใหม่ (กติกาเดียวกับเคสป้าแอน v1.87/1.88) */
          if (st === 'อนุมัติ') {
            var _ap = _rowStamp_(rv[dateCol], rv[timeCol]);
            if (!_ap || (new Date().getTime() - _ap) < 15 * 60 * 1000) frozen[k] = 1;
            continue;
          }
          if (st === 'ไม่อนุมัติ') continue;   // จบแล้ว — ข้าม ไม่จับคู่ ไม่แตะ (สั่งซ้ำ = append แถวใหม่)
          live[k] = { i: bi };
        }
      }
    }

    /* ⭐ v1.27: เลขบิลต่อ "การกดยืนยัน 1 ครั้ง" = orderId + "-ครั้งที่"  (ORD...-1, -2, -3)
       เดิม billId = orderId เป๊ะ → ยืนยันทีละส่วนหลายรอบได้เลขเดียวกันหมด → Pre-order Picker รวมเป็นบิลเดียว
       ทั้งที่รอบก่อนอาจนำเข้า B-Plus ไปแล้ว · orderId คงเดิม (ยังรู้ว่ามาจากตะกร้าใบเดียวกัน)
       นับต่อจากเลขสูงสุดที่มีอยู่ในบิลนี้ → กดยืนยันซ้ำ/แถวที่ "อนุมัติ" ไปแล้วถูก freeze จึงไม่โดนเปลี่ยนเลข */
    var billCol = col('billId');
    if (opts.assignBill && billCol >= 0 && d.orderId) {
      var _bo = String(d.orderId).trim(), _bmax = 0;
      for (var _bi2=0; _bi2<block.length; _bi2++){
        if (String(block[_bi2][oidCol]).trim() !== _bo) continue;
        var _bv = String(block[_bi2][billCol]||'').trim();
        if (_bv.indexOf(_bo + '-') !== 0) continue;                     // แถวเก่าที่ billId = orderId เฉยๆ ไม่นับ
        var _bm = _bv.slice(_bo.length + 1).match(/^(\d+)/);   // ⭐ v1.59: รองรับ billId 3 ท่อน (orderId-รอบ-กลุ่ม) — เดิม $ ทำให้นับรอบไม่เจอ แล้วออกเลขรอบซ้ำ
        if (_bm) { var _bn = Number(_bm[1]); if (_bn > _bmax) _bmax = _bn; }
      }
      /* 🔢 v2.36: รอบที่ Supabase รู้จักด้วย — แถวรอบก่อนอาจถูกเก็บถาวร/ลบออกจากชีทแล้ว (archiveOld/purgeOld) แต่ยังอยู่ใน Supabase
         ไม่งั้นออก "-1" ซ้ำรอบที่ Picker นำเข้าไปแล้ว (เคสจริง 14/09: ORD1786931596990 · ORD1787649534233 · ORD1787290712292 · ORD1786090672429) */
      { var _sbm = _supaOrderMax_(sheetName, _bo); if (_sbm.round > _bmax) _bmax = _sbm.round; }
      d._billId = _bo + '-' + (_bmax + 1);
    }

    /* ── ⚡ v1.22: บัฟเฟอร์การเขียน แล้วยิงเป็น "ช่วง" ทีเดียวตอนจบ (เดิม setValue ทีละช่อง) ──
       เดิม: 1 รายการ = 4-10 setValue → บิล 30-50 รายการ = 150-400 คำสั่ง ใช้เวลา 30-90 วินาที
       ผลคือแอปรอยืนยันไม่ทัน (poll ~25 วิ) → ขึ้น "เน็ตไม่เสถียร" ทั้งที่หลังบ้านยังเขียนอยู่ → ลูกค้ากดซ้ำ = หมุนค้างวนไม่จบ
       ตอนนี้: เขียน 1 ครั้ง/คอลัมน์ (คงที่ ~10 ครั้ง ไม่ว่าบิลกี่รายการ) + แถวใหม่ยิงทีเดียว → จบใน 2-4 วิ */
    /* ⭐ v1.40: ไล่ดู lineId ที่มีอยู่แล้วในบิลนี้ → ออกเลขต่อ ไม่ซ้ำของเดิม */
    var lidCol = col('lineId'), _maxSeq = 0;
    if (lidCol >= 0 && d.orderId) {
      for (var _si=0; _si<block.length; _si++){
        var _sn = _lineSeqOf_(block[_si][lidCol], d.orderId);
        if (_sn > _maxSeq) _maxSeq = _sn;
      }
      /* 🔢 v2.36: เอา max กับเลขที่ Supabase รู้จักด้วย — แถวเก่าถูกเก็บถาวรออกจากชีทแล้วต้องไม่เริ่ม -001 ใหม่ (lineId ซ้ำรอบก่อน) */
      { var _sqm = _supaOrderMax_(sheetName, d.orderId); if (_sqm.seq > _maxSeq) _maxSeq = _sqm.seq; }
    }
    d._lineSeq = _maxSeq;

    var edits = {};   // edits[คอลัมน์] = { แถว(index ใน block) : ค่าใหม่ }
    function put(i, c, v){ if (c < 0 || i == null || i < 0) return; (edits[c] || (edits[c] = {}))[i] = v; }

    var sent = {}, newRows = [], newIdx = {};
    items.forEach(function(it){
      var st = it.status || d.status || '';
      if (st === 'ไม่อนุมัติ') return;   // รายการที่ถูกลบ — ปล่อยให้ลูป "แถวที่ไม่ถูกส่ง" มาร์คครั้งเดียว
      var key = lineKey(it.barcode, it.type, it.unit);
      sent[key] = 1;
      var ex = live[key];
      if (ex) {
        // อัปเดตในแถวเดิม — แตะเฉพาะช่องที่เปลี่ยนได้ (สถานะ/จำนวน/ราคา/ยอด)
        put(ex.i, statusCol, st);
        put(ex.i, qtyCol,   it.qty || 0);
        put(ex.i, priceCol, it.price || 0);
        put(ex.i, totalCol, it.total || 0);
        if (st === 'อนุมัติ' && d._billId && billCol >= 0) put(ex.i, billCol, _billIdFor_(d, it));   // v1.27: เฉพาะชิ้นที่ยืนยันรอบนี้ ได้เลขบิลรอบนี้ · v1.59: +เลขกลุ่มบิล
        if (d.deliver) put(ex.i, deliverCol, d.deliver);   // sync วิธีรับสินค้าให้ทั้งบิลตรงกัน
        if (d.note)    put(ex.i, noteCol, _noteTxt_(d.note));   // sync หมายเหตุ (ตอน confirm) ลงแถว draft ที่ note ยังว่าง · v2.29 กันตัวเลขล้วนโดนกลืน
        /* ⭐ v1.56: เติม "ที่มา" ให้แถวเดิมเฉพาะตอนยังว่าง (ไม่ทับป้ายการ์ดแนะนำที่บันทึกไว้แล้ว)
           ⭐ v1.85 (Surat 24/08: เก็บข้อมูลร้าน "กดใช้สิทธิ์ดีล"): ป้ายดีล (รัตนล็อกดีล/แฟลชเซล) เป็นข้อเท็จจริง
           ของราคาที่จ่ายรอบล่าสุด — ทับป้ายการ์ดได้ และถ้าดีลหลุดตอนยืนยัน (ราคาเด้งกลับปกติ) ต้องถอนป้ายออกด้วย */
        if (srcCol >= 0) {
          var _curSrc = String(block[ex.i][srcCol]||'').trim();
          var _dealCur = (_curSrc==='รัตนล็อกดีล' || _curSrc==='แฟลชเซล');
          var _dealNew = (it.src==='รัตนล็อกดีล' || it.src==='แฟลชเซล');
          if (it.src && (!_curSrc || (_dealNew && _curSrc!==it.src))) put(ex.i, srcCol, it.src);
          else if (_dealCur && !_dealNew) put(ex.i, srcCol, it.src||'');   // ดีลหลุด → ป้ายต้องตรงราคาที่จ่ายจริง
        }
        if (d.route)   put(ex.i, routeCol, d.route);       // v1.29: เติมชื่อรูท/วันส่งให้แถวเดิม (เฉพาะเมื่อมีค่า — ไม่ลบของที่แอดมินกรอกเอง)
        if (d.shipDay) put(ex.i, shipCol,  d.shipDay);
        /* ⭐ v1.38: แถว draft ถูกเขียนไว้ตั้งแต่ตอนใส่ตะกร้า — ตอนยืนยันต้องแก้ "คลังส่ง" ให้ถูกด้วย
           (ร้านส่งจะถูกทับอีกทีในบล็อก updateShop ข้างล่าง ตามเซลล์ของบรรทัดนั้น) */
        /* 🔴 v2.30: เดิมใช้คลังส่งของ "เซลล์" → ทับค่าที่ถูกของร้านทิ้งตอนกดยืนยัน */
        var _swh0 = resolveShipWh_(d.shopCode, d.customerName, d.salemanCode, d.shipWh, d.warehouse), _sel0 = sellWhFor_(d.salemanCode);
        if (_swh0 && whsCol >= 0) put(ex.i, whsCol, _swh0);
        if (_sel0 && whCol  >= 0) put(ex.i, whCol,  _sel0);   // ⭐ v1.39: คลังเซลล์ ก็ยึด Data Center
        if (opts.updateShop) {   // ร้านส่ง: ตอนกดส่ง สลับชื่อ/รหัสร้านตามเงื่อนไข/ใบกำกับต่อชิ้น (draft ลงชื่อ default ไว้)
          put(ex.i, shopCol, it.shopName || d.customerName || '');
          put(ex.i, codeCol, it.shopCode || d.shopCode || '');
          if (it.billGroup) put(ex.i, grpCol, String(it.billGroup));   // v1.36: กลุ่มบิล 1-4 (เครดิต×VAT)
          /* ⭐ v1.37: เซลล์/รูท/วันส่ง/คลัง ต้องตามรหัสร้าน "ของบรรทัดนี้" (ต้องอยู่หลังบล็อก d.route/d.shipDay ข้างบน เพื่อทับค่าของตัวตนหลัก) */
          var _li = specialLineIdentity_(d, it.shopCode, it.shopName);
          if (_li.salemanName) put(ex.i, salNCol, _li.salemanName);
          if (_li.salemanCode) put(ex.i, salCCol, _li.salemanCode);
          if (_li.route)       put(ex.i, routeCol, _li.route);
          if (_li.shipDay)     put(ex.i, shipCol,  _li.shipDay);
          if (_li.wh) { put(ex.i, whCol, _li.wh); put(ex.i, whsCol, _li.wh); }
          var _swh1 = resolveShipWh_(it.shopCode||d.shopCode, it.shopName||d.customerName, _li.salemanCode, '', _li.wh), _sel1 = sellWhFor_(_li.salemanCode);   /* v2.30 */   // ⭐ v1.38/39: คลังตาม Data Center ของเซลล์บรรทัดนี้ (ทับ _li.wh)
          if (_swh1 && whsCol >= 0) put(ex.i, whsCol, _swh1);
          if (_sel1 && whCol  >= 0) put(ex.i, whCol,  _sel1);
        }
        if (opts.stampDate) {   // กดยืนยัน → เปลี่ยน วัน/เวลา ของแถว draft เป็นตอนกดส่ง (ทั้งออเดอร์วันเดียวกัน)
          put(ex.i, dateCol, nowDate);
          put(ex.i, timeCol, nowTime);
        }
      } else if (frozen[key]) {
        return;   // รายการนี้ "อนุมัติ" ไปแล้ว → ไม่ append "รออนุมัติ" ซ้ำ (กัน draft ที่ค้างมา resurrect หลังยืนยัน)
      } else if (_shopDoneHit_(_shopDone, it, d.orderId)) {
        /* 🔁 v2.31: ร้านนี้เพิ่งยืนยันของชิ้นนี้ไปในบิลอื่นภายใน 2 ชม.
           = เครื่องอื่นของร้านสั่งไปแล้ว เครื่องนี้แค่ยังไม่รู้ → ห้าม append แถวรออนุมัติซ้ำ
           ⚠️ ทำเฉพาะตอน "ซิงก์ตะกร้า" (skipIfConfirmed) — ตอนกดยืนยันจริงไม่แตะ ลูกค้าสั่งซ้ำได้ปกติ */
        try{ Logger.log('[dup] ข้ามแถวซ้ำ ' + (it.name||'') + ' → เพิ่งยืนยันในบิล ' + _shopDoneHit_(_shopDone, it, d.orderId).oid); }catch(_e){}
        return;
      } else if (newIdx.hasOwnProperty(key)) {
        newRows[newIdx[key]] = buildOrderRow_(headers, d, it);   // รายการเดิมส่งมาซ้ำในบิลเดียว → ใช้ค่าล่าสุด (เหมือนเดิมที่ทับแถวที่เพิ่ง append)
      } else {
        newIdx[key] = newRows.length;
        newRows.push(buildOrderRow_(headers, d, it));
      }
    });

    /* แถวที่ยังไม่จบ แต่ไม่ถูกส่งมาในรอบนี้ (สินค้าที่ลบ + ของแถมของมัน) → มาร์ค "ไม่อนุมัติ" ครั้งเดียว
       🚨 v2.04 (เคสจริง 29/08 เจ๊ลั้ง วัดคู้ เปิด 3 เครื่อง: คนสั่ง / ผู้จัดการ / เจ้าของร้าน)
       ปัญหา: ตอน "ซิงก์ตะกร้า" (draft) เครื่องไหนยิงมา ระบบจะยกเลิกทุกแถวที่ไม่มีในตะกร้าของเครื่องนั้น
              -> เครื่อง A ใส่ 47 รายการ, เครื่อง B ยิงตะกร้าของตัวเอง 13 รายการ = ของเครื่อง A ถูกยกเลิกทันที
              ลูกค้าเห็นในแอปครบ (ตะกร้าในเครื่อง) แต่หลังบ้านเหลือไม่กี่รายการ = "ออเดอร์หาย หาไม่เจอ"
       แก้: ตอน draft ให้ยกเลิกได้เฉพาะแถว "ของเครื่องตัวเอง" (คอลัมน์ email = LINE uid ของเครื่องที่ยิงมา)
            ของเครื่องอื่นปล่อยไว้ — ลูกค้าลบเองจากเครื่องไหน เครื่องนั้นยกเลิกแถวของตัวเองได้ตามปกติ
            ตอน "กดยืนยัน" (ไม่ใช่ draft) ยังทำงานเหมือนเดิมทุกอย่าง (payload มีสถานะครบทั้งใบอยู่แล้ว) */
    if (statusCol >= 0) {
      var _mailCol = col('email');
      var _draftSync = !!opts.skipIfConfirmed;                 // true = ซิงก์ตะกร้า · false = กดยืนยัน
      var _me = String((d && d.uid) || '').trim();
      for (var kk in live) {
        if (sent[kk]) continue;
        if (_draftSync && _me && _mailCol >= 0) {
          var _owner = String(block[live[kk].i][_mailCol] || '').trim();
          if (_owner && _owner !== _me) continue;              // แถวของเครื่องอื่น -> ไม่แตะ
        }
        put(live[kk].i, statusCol, 'ไม่อนุมัติ');
      }
    }

    // ── เขียนจริง (1) แถวเดิม: คอลัมน์ละครั้ง ──
    /* 🛡️ v1.86 — กันเขียนหลุดแถว (เคสจริง 23/08 21:47: สองบิลยืนยันชนกัน + lock timeout → ค่า
       แฟนต้า/บิ๊กโคล่า ของ ORD1786604886102 ไปลงแถวว่างเหนือแถวจริง 3 แถว = "แถวผี" ไม่มี orderId)
       ① ก่อนเขียน อ่านคอลัมน์ orderId "สด" ของทั้ง block → แถวไหนค่าไม่ตรงกับตอนอ่าน = แถวเลื่อน → ไม่แตะแถวนั้นเลย
       ② ช่องที่ไม่ได้แก้ ใส่ "ค่าปัจจุบัน" กลับ (เดิมใส่ค่าเก่าตอนอ่าน block — ถ้าแถวเลื่อนจะย้อนข้อมูลคนอื่น) */
    /* v1.89: การ์ดยกเครื่อง — v1.86 เช็คครั้งเดียวก่อนลูป แต่การเขียนไล่ทีละคอลัมน์กินเวลาหลายวินาที
       แถวเลื่อน "ระหว่าง" คอลัมน์ (คนลบแถวในชีทตอนออเดอร์วิ่ง — 25-26/08 เจอแถวผี รออนุมัติ ชุดใหม่
       บางแถวมีแค่จำนวน บางแถวมีครบ = คอลัมน์แรกลงถูก คอลัมน์หลังลงผิด) + เทียบแค่ orderId ไม่พอ
       (เลื่อนภายในบิลเดียวกัน orderId ตรงแต่เป็นคนละบรรทัด) → ① เทียบ lineId ด้วย ② เช็คสดใหม่ทุกคอลัมน์
       ③ จบแล้วยังเจอแถวเลื่อน = เด้ง Discord (เดิมเงียบอยู่แค่ console) */
    var _lidCol9 = col('lineId'), _nShift = 0;
    function _freshOk_(withLid){
      try {
        var ok = [], cur = sh.getRange(blockTop, oidCol + 1, block.length, 1).getValues();
        var curL = (withLid && _lidCol9 >= 0) ? sh.getRange(blockTop, _lidCol9 + 1, block.length, 1).getValues() : null;
        for (var ri = 0; ri < block.length; ri++) {
          ok[ri] = (String(cur[ri][0]).trim() === String(block[ri][oidCol]).trim());
          if (ok[ri] && curL) ok[ri] = (String(curL[ri][0]).trim() === String(block[ri][_lidCol9] == null ? '' : block[ri][_lidCol9]).trim());
        }
        return ok;
      } catch (_eG) { return null; }
    }
    var _okRow = (oidCol >= 0 && block.length) ? _freshOk_(true) : null;
    /* ⚡ v1.92 — ลดคำสั่งต่อการเขียน 1 ครั้ง จาก ~45 เหลือ ~15
       v1.89 เช็คสดซ้ำทุกคอลัมน์ (2 อ่าน/คอลัมน์) + อ่านซ้ำก่อนเขียนอีก → บิลใหญ่ถือคิวเป็นนาที
       คนอื่นเลยโดนปัด busy รัว (เคสเจ๊ลั้ง 27/08 วนทั้งเช้า)
       ตอนนี้: เช็คแถวเลื่อนครั้งเดียวก่อนเขียน (ล็อกถืออยู่ ไม่มีใครเขียนแทรกได้) แล้วเขียนเฉพาะช่วงแถวที่ยืนยันแล้วว่าไม่เลื่อน */
    for (var cs in edits) {
      var ci = Number(cs), m = edits[cs], lo = null, hi = null;
      for (var s in m) { var si = Number(s); if (lo===null || si<lo) lo=si; if (hi===null || si>hi) hi=si; }
      if (ci === timeCol) sh.getRange(blockTop + lo, ci+1, hi - lo + 1, 1).setNumberFormat('@');   // v1.24: เวลาเป็นข้อความ
      if (ci === grpCol && grpCol >= 0) sh.getRange(blockTop + lo, ci+1, hi - lo + 1, 1).setNumberFormat('@');   // v1.36: กลุ่มบิลเป็นข้อความ
      /* เขียนเป็น "ช่วงติดกัน" ของแถวที่ยืนยันว่าไม่เลื่อน — แถวที่เลื่อนข้ามไปเสมอ (ไม่แตะ) */
      var _run = null;
      for (var i = lo; i <= hi + 1; i++) {
        var _use = (i <= hi) && m.hasOwnProperty(i) && (!_okRow || _okRow[i]);
        if (_use) { if (_run === null) _run = i; }
        else if (_run !== null) {
          var _n = i - _run, _arr = [];
          for (var _k = _run; _k < i; _k++) _arr.push([ m.hasOwnProperty(_k) ? m[_k] : block[_k][ci] ]);
          sh.getRange(blockTop + _run, ci+1, _n, 1).setValues(_arr);
          _run = null;
        }
      }
    }
    if (_okRow) for (var _w9 = 0; _w9 < block.length; _w9++) if (!_okRow[_w9]) _nShift++;
    if (_nShift) {   /* v1.89: แถวเลื่อน = ต้องมีคนเห็น (เดิมอยู่แค่ console) — บิลนี้บางช่องไม่ได้อัปเดต ยืนยัน/sync ซ้ำจะซ่อมเอง */
      try { _supaAlert_('แถวเลื่อนระหว่างเขียนบิล ' + (d.orderId||'?') + ' - ข้ามไป ' + _nShift + ' แถว (มีคนลบ/แทรกแถวในชีทตอนออเดอร์กำลังเขียน?)', 'ห้ามลบแถวในชีทช่วงมีออเดอร์ - ใช้เมนู 🧹 ล้างแถวผี แทน แล้วให้ลูกค้ากดยืนยันบิลนั้นซ้ำ', '🛡️ กันเขียนหลุดแถวทำงาน (เช็คชีทด้วย)'); } catch(_e){}
    }
    // ── เขียนจริง (2) แถวใหม่ทั้งชุด: ยิงครั้งเดียว (เดิม appendRow ทีละแถว) ──
    if (newRows.length) {
      var start = sh.getLastRow() + 1;
      var need = (start + newRows.length - 1) - sh.getMaxRows();
      if (need > 0) sh.insertRowsAfter(sh.getMaxRows(), need);
      if (bcCol >= 0) sh.getRange(start, bcCol+1, newRows.length, 1).setNumberFormat('@');   // ตั้งรูปแบบ "ข้อความ" ก่อนเขียน → บาร์โค้ดยาวไม่กลายเป็น 8.85E+12
      if (timeCol >= 0) sh.getRange(start, timeCol+1, newRows.length, 1).setNumberFormat('@');   // v1.24: เวลาครบทุกหลัก
      if (grpCol  >= 0) sh.getRange(start, grpCol+1,  newRows.length, 1).setNumberFormat('@');   // v1.36: กลุ่มบิล 1-4 เป็นข้อความ
      sh.getRange(start, 1, newRows.length, headers.length).setValues(newRows);
    }
    SpreadsheetApp.flush();   // ดันลงชีทให้จบก่อนคืนค่า → getOrderStatus (คนละ execution) เห็น "อนุมัติ" ทันที ไม่ต้องรอ LINE/Supabase
    return { ok:true, count:items.length, sh:sh };
  } finally {
    try { lock.releaseLock(); } catch(e){}
  }
}

/* ⭐ v1.59 — เลขบิล (billId) ของร้านที่ "แยกกลุ่มบิล" (เคสวัชรี: ชื่อ×VAT = 4 ใบ)
   ยืนยันแล้ว : orderId-รอบ-กลุ่ม  เช่น ORD1786182088151-1-2  → Pre-order Picker แตกเป็น 4 ใบจองให้เอง
   ยังไม่ยืนยัน: orderId เฉย ๆ (ห้ามต่อเลขกลุ่ม — จะกลายเป็น ORD...-3 ที่อ่านแล้วเหมือน "รอบที่ 3")
   ร้านทั่วไปไม่มี billGroup → รูปแบบเดิมทุกอย่าง ไม่กระทบ */
function _billIdFor_(d, it){
  var st = (it && it.status) || d.status || '';
  if (st === 'อนุมัติ' && d._billId) return d._billId + ((it && it.billGroup) ? ('-' + String(it.billGroup)) : '');
  return d.orderId || '';
}
// สร้าง "แถวใหม่เต็มแถว" (เฉพาะสินค้าที่ยังไม่เคยมีใน orderId นี้) — v1.22 คืน array ให้ผู้เรียกยิง setValues ทีเดียว (เดิม appendRow ทีละแถว = ช้า)
/* v2.07 — เวลาของแถว (คอลัมน์ วัน + เวลา) เป็น timestamp · คืน 0 ถ้าอ่านไม่ได้ (ผู้เรียกถือว่า "ใหม่" ไว้ก่อน) */
function _rowStamp_(dv, tv){
  try{
    var d = null;
    if (dv instanceof Date) d = new Date(dv.getTime());
    else {
      var m = String(dv || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
      if (m) d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
    }
    if (!d || isNaN(d.getTime())) return 0;
    var t = String(tv || '').match(/(\d{1,2})[.:](\d{2})/);
    if (t) d.setHours(Number(t[1]), Number(t[2]), 0, 0);
    return d.getTime();
  }catch(e){ return 0; }
}
function buildOrderRow_(headers, d, it) {
  var now = new Date();
  /* ⭐ v1.37: ร้านส่งที่บรรทัดนี้ถูกจับไปตัวตนอื่น (คนละรหัสร้าน) → เซลล์/รูท/วันส่ง/คลัง ต้องของตัวตนนั้น
     ออเดอร์ปกติไม่มี it.shopCode → _li = null → ใช้ค่าเดิมของ d ทั้งหมด (ไม่กระทบ) */
  var _li = it.shopCode ? specialLineIdentity_(d, it.shopCode, it.shopName) : null;
  var _sN = stripHonorific_(_li ? _li.salemanName : (d.salemanName || ''));   // v1.66: ตัด "คุณ" ออกก่อนลงชีท
  var _sC = _li ? _li.salemanCode : (d.salemanCode || '');
  var _wh = _li ? _li.wh          : (d.warehouse  || '');
  var v = {
    'วัน': Utilities.formatDate(now,'Asia/Bangkok','dd/MM/yyyy'),
    'เวลา': Utilities.formatDate(now,'Asia/Bangkok','HH.mm'),
    'email': d.uid || '',
    'ชื่อ-สกุล': _sN, 'รหัสเซลล์': _sC,   // v1.37: ตามตัวตนของบรรทัด (ร้านส่งที่แตกหลายรหัส)
    'คลัง': (sellWhFor_(_sC) || _wh),   // ⭐ v1.39: คลังเซลล์ จาก Data Center
    'คลังส่ง': resolveShipWh_(it.shopCode||d.shopCode, it.shopName||d.customerName, _sC, d.shipWh, _wh)   /* v2.30: ร้านส่ง = ยึดร้านของบรรทัดนี้ */,   // ⭐ v2.12: คลังส่งของ "ร้าน" มาก่อน (ชีท Customer) → ไม่มีค่อยใช้ของเซลล์ (v1.38 Data Center)
    'ชื่อร้าน': it.shopName || d.customerName || '', 'รหัสร้าน': it.shopCode || d.shopCode || '',   // ร้านส่ง: ชื่อ/รหัสต่อชิ้นตามเงื่อนไข
    'รูปแบบ': typeKey(it.type), 'Barcode': String(it.barcode || ''), 'ชื่อสินค้า': it.name || '',   // บาร์โค้ดเป็นข้อความเสมอ (คอลัมน์ถูกตั้ง format '@' ก่อนเขียน)
    'ยกเลิก': '', 'จำนวน': it.qty || 0, 'หน่วย': it.unit || '', 'ราคา': it.price || 0,
    'ยอดเงินรวม': (it.total || 0), 'orderId': d.orderId || '',
    'วันกำหนดส่ง': (it.billGroup ? String(it.billGroup) : ''),   // ⭐ v1.36: กลุ่มบิล 1-4 ของร้านส่ง (ร้านปกติ = ว่าง)
    'สถานะอนุมัติ': it.status || d.status || '',   // รออนุมัติ / อนุมัติ / ไม่อนุมัติ
    'lineId': _nextLineId_(d),                     // ⭐ v1.40: รหัสบรรทัดจริง <orderId>-001 (LINE userId อยู่คอลัมน์ email อยู่แล้ว)
    'billId': _billIdFor_(d, it),   // v1.27: ยืนยันแล้ว=เลขบิลรอบนั้น (ORD...-n) · ยังไม่ยืนยัน=orderId เดิม · v1.59: ร้านที่แยกกลุ่มบิล +'-กลุ่ม'
    'โปรที่ใช้': it.promo || '',
    'ที่มา': it.src || '',                 // ⭐ v1.56: การ์ดแนะนำที่ทำให้ชิ้นนี้เข้าตะกร้า (ว่าง = ลูกค้าหาเอง)
    'หมายเหตุ': _noteTxt_(d.note),   /* v2.29: ตัวเลขล้วนต้องเก็บเป็นข้อความ */
    'รูปแบบการจัดส่ง': d.deliver || '',    // ส่งถึงร้านลูกค้า / รับสินค้าเองที่รัตนไพบูลย์ (คอลัมน์ AJ)
    'ชื่อรูท': (_li ? _li.route   : (d.route   || '')),   // คอลัมน์ AK — จาก Customer · v1.37: ตามตัวตนของบรรทัด
    'วันส่ง': (_li ? _li.shipDay : (d.shipDay || ''))    // คอลัมน์ AL — จาก Customer · v1.37: ตามตัวตนของบรรทัด
  };
  var vmap = {};
  for (var k in v) vmap[normHead(k)] = v[k];
  return headers.map(function(h){ var n = normHead(h); return vmap.hasOwnProperty(n) ? vmap[n] : ''; });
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
  var its = (d.items || []).filter(function(it){ return typeKey(it.type)!=='แถม' && String(it.status||'')==='อนุมัติ'; })   // ลายเซ็นกันซ้ำ = เฉพาะรายการที่สั่งจริง (อนุมัติ) ไม่รวมรออนุมัติ(ไม่ติ๊ก)
    .map(function(it){ return String(it.barcode||it.name||'')+':'+(it.qty||0)+':'+String(it.unit||''); }).sort();
  return its.join('|');
}

function handleOrder(d) {
  var special = !!d.special;
  if (special) { resolveSpecialSalesman_(d); try{ captureSpecialUid_(d.uid, d.phone); }catch(e){} }  // ร้านส่ง: เซลล์จริง + เก็บ User ID
  else { applySalesmanFormat(d); fillRouteShip_(d); } // ปกติ: ชื่อ +" (ROO)", รหัส PM→RO + เติมชื่อรูท/วันส่งจาก Customer
  if (!d.status) d.status = 'อนุมัติ';              // กดยืนยัน = อนุมัติ (ถ้าแอปไม่ได้ส่ง status รายชิ้นมา)
  /* 🐛 v1.80 — บิลที่ไม่มีรายการ "อนุมัติ" สักบรรทัด = ไม่เขียน ไม่แจ้งเตือน
     เคสจริง 21/08 (ร้านภาคิน ORD1787315301241): ตะกร้าโดนล้างระหว่างลูกค้ากดยืนยัน (draft sync ล้มเงียบ
     -> pullCart เห็นชีทว่างเลยล้างเครื่อง) -> แอปส่ง items ว่างมา -> สรุป "0 รายการ 0 บาท" เด้งใส่ลูกค้า/Discord
     และบิลว่าง orderSignature = '' จึงหลุดตัวกันซ้ำทุกชั้นด้วย */
  var _nApproved = 0;
  (d.items || []).forEach(function(it){ if (typeKey(it.type) !== 'แถม' && String(it.status || d.status || '') === 'อนุมัติ') _nApproved++; });
  if (!_nApproved) {
    Logger.log('[handleOrder] empty order ignored: ' + (d.orderId||'') + ' (' + (d.customerName||'') + ')');
    /* 📣 v1.81 — บิลว่างต้อง "ตามได้" ไม่ใช่หายเงียบ: เด้งห้องออเดอร์กลางให้แอดมินโทรตามลูกค้า
       (กันเด้งซ้ำต่อบิล 10 นาที — แอปเก่าอาจ retry รัว) · ตะกร้าจริงของลูกค้ายังอยู่ในเครื่องเสมอ (v4.32 ไม่ล้างแล้ว) */
    try {
      var _ec = CacheService.getScriptCache(), _ek = 'emptyord_' + String(d.orderId||d.phone||'');
      if (!_ec.get(_ek)) {
        _ec.put(_ek, '1', 600);
        if (DISCORD_WEBHOOK_ORDER && DISCORD_WEBHOOK_ORDER.indexOf('PASTE') < 0)
          UrlFetchApp.fetch(DISCORD_WEBHOOK_ORDER, { method:'post', contentType:'application/json', muteHttpExceptions:true,
            payload: JSON.stringify({ username:'Roo', embeds:[{ title:'🫙 บิลว่างถูกปัดทิ้ง — โทรตามลูกค้าด้วย', color:0xE8A33D,
              description: '**ร้าน :** ' + (d.customerName||'-') + (d.phone?(' ('+d.phone+')'):'')
                + '\n**เลขที่ :** ' + (d.orderId||'-')
                + '\nแอปส่งบิลที่ไม่มีรายการมา (ตะกร้าโดนล้างระหว่างยืนยัน/แอปเวอร์ชันเก่ากว่า v4.32)'
                + '\nไม่ได้เขียนชีท ไม่ได้แจ้งลูกค้า - ของจริงยังอยู่ในเครื่องลูกค้า ให้เปิดแอปใหม่แล้วกดส่งอีกครั้ง' }] }) });
      }
    } catch (_eA) {}
    return { ok:true, message:'empty order ignored', empty:true };
  }
  // ── กันออเดอร์เบิ้ลจากหลายเครื่อง/กดซ้ำ: ร้านเดียวกัน + รายการเหมือนเดิม ภายใน 2 นาที = ซ้ำ → ไม่เขียน/ไม่ push ซ้ำ ──
  var phone = String(d.phone||'').replace(/\D/g,'');
  var dedupKey = phone || String(d.uid||'').trim() || String(d.shopCode||'').trim();   // ไม่มีเบอร์ก็กันซ้ำได้ (uid/รหัสร้าน)
  var sig = orderSignature(d);
  var props = null, prev = null, pkey = 'lastorder_' + dedupKey;
  try { props = PropertiesService.getScriptProperties(); if (dedupKey && sig) prev = props.getProperty(pkey); } catch(e){ props = null; }   // ⭐ v1.23: properties เต็ม/พัง → ข้าม dedup ไปเขียนออเดอร์ต่อ (ห้ามให้ออเดอร์ล่มเพราะ dedup)
  if (dedupKey && sig) {
    if (prev) {
      var pt = String(prev).split('~~');
      var pSig = pt[0], pTime = Number(pt[1]||0), pOid = pt[2]||'';
      /* ⭐ v1.23: ซ้ำต่อเมื่อเป็น "บิลเดิม" (orderId เดิม) เท่านั้น — บิลใหม่รายการเหมือนเดิมภายใน 5 นาที
         = ลูกค้าตั้งใจสั่งซ้ำ (เช่น สั่งของชุดเดิมอีกรอบ) ต้องเขียนจริง ไม่ใช่ duplicate */
      var sameBill = !pOid || pOid === String(d.orderId||'');
      if (sameBill && pSig === sig && (new Date().getTime() - pTime) < 300000) {   // 5 นาที (เดิม 2) — กัน retry ที่ช้าขึ้น
        /* ⭐ v1.22: ถือว่า "ซ้ำ" ต่อเมื่อบิลก่อนหน้าเขียนสำเร็จ (ขึ้น "อนุมัติ" ในชีท) แล้วเท่านั้น
           เดิมตัดทิ้งทันทีที่ลายเซ็นซ้ำ → ถ้ารอบก่อนล้มกลางทาง (หมดเวลา/เน็ตหลุด/ชีทช้า) ลูกค้ากดซ้ำก็ไม่มีอะไรถูกเขียน
           = หมุนค้าง กดยังไงก็ไม่ผ่านจนครบ 5 นาที ← สาเหตุ "กดไม่ได้สักที" */
        var done = false;
        /* ⭐ v1.23: ต้อง "อนุมัติครบทั้งบิล ไม่มีแถวรอค้าง" ถึงนับว่าเสร็จ — บิลยืนยันบางส่วนมี approved ปนอยู่
           ถ้าเช็คแค่ approved → retry ที่รอบก่อนเขียนไม่ครบจะโดนกลืนเป็น duplicate 5 นาที (เขียนซ้ำปลอดภัยอยู่แล้ว = update-in-place) */
        try { var pst = getOrderStatus(pOid || d.orderId, special); done = !!(pst.approved && !pst.pending); } catch(e){}
        if (done) return { ok:true, message:'duplicate ignored', dedup:true };
      }
    }
    try { if (props) props.setProperty(pkey, sig + '~~' + new Date().getTime() + '~~' + String(d.orderId||'')); } catch(e){}   // จองสิทธิ์ก่อนเขียน (กันสองเครื่องชนกัน) · เขียนไม่ได้ก็ไม่เป็นไร (update-in-place กันเบิ้ลอยู่แล้ว)
  }
  /* 📵 v1.93 — แอปแจ้งว่าเครื่องลูกค้าเก็บข้อมูลในเครื่องไม่ได้ (localStorage เต็ม)
     v4.37/4.38 กู้ด้วย IndexedDB แล้ว แต่ต้อง "รู้ตัว" ว่าเครื่องไหนอยู่ในสภาพนี้ (เคยเงียบจนหาสาเหตุไม่เจอเป็นเดือน)
     เตือน 1 ครั้ง/ร้าน/6 ชม. — ไม่ขวางการเขียนออเดอร์ */
  try {
    if (d && d.lsFull) {
      var _lc = CacheService.getScriptCache(), _lk2 = 'lsfull_' + String(d.customerName || d.phone || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 60);
      if (!_lc.get(_lk2)) {
        _lc.put(_lk2, '1', 21600);
        _supaAlert_('ร้าน ' + (d.customerName || '') + ' (' + (d.phone || '') + ') เครื่องเก็บข้อมูลในเบราว์เซอร์ไม่ได้ (พื้นที่เต็ม) - แอปใช้ IndexedDB สำรองให้แล้ว ออเดอร์ไม่หาย แต่ถ้าร้านนี้บ่นเรื่องตะกร้าบ่อย ให้ล้างข้อมูลเว็บไซต์ในมือถือ 1 ครั้ง', '', '📵 เครื่องลูกค้าพื้นที่เก็บข้อมูลเต็ม');
      }
    }
  } catch (_eLs) {}
  var r = special ? writeOrderToSheet(d, {sheetName:SPECIAL_ORDER_SHEET_NAME, updateShop:true, stampDate:true, assignBill:true}) : writeOrderToSheet(d, {stampDate:true, assignBill:true});   // v1.27: ออกเลขบิลเฉพาะตอน "กดยืนยัน" (draft ไม่ออก)
  if (!r.ok) return r;
  /* 🔔 v1.80 — กันแจ้งเตือนเบิ้ล: push ได้ครั้งเดียวต่อ (ร้าน + เนื้อบิล + เลขบิล)
     ตัวกันซ้ำเดิม (lastorder_) จงใจปล่อยให้ "เขียนซ้ำ" ได้ตอนรอบแรกยังเขียนไม่เสร็จ (update-in-place ปลอดภัย)
     แต่ LINE/Discord ไม่ใช่ update-in-place -> executions ที่วิ่งซ้อนกัน (ลูกค้ากดยืนยันรัว ๆ / กดใหม่หลังเห็น
     "เน็ตไม่เสถียร" ขณะรอบแรกยังวิ่งอยู่) ต่างคนต่างยิงสรุป = ลูกค้าได้ 2-3 ชุด (เคสจริง 21/08 ปรีชาวิลล่า/ภาคิน)
     -> จองสิทธิ์ใน ScriptProperties ก่อนยิง (จองแล้วค่อยยิง = อย่างมากส่ง 1 ครั้ง) · 1 คีย์/ร้าน เขียนทับตัวเอง ไม่โต
     - ยืนยันรอบใหม่ที่รายการเปลี่ยน (สั่งเพิ่ม/partial) sig เปลี่ยน = ส่งได้ตามปกติ
     - เมนู "📨 ส่งสรุปออเดอร์ใหม่" เรียก pushLineOrder ตรง ไม่ผ่านด่านนี้ -> แอดมิน resend ได้เสมอ
     - executions ถูกเรียงคิวด้วย lock ใน writeOrderToSheet อยู่แล้ว -> get/set property ตรงนี้ไม่ชนกันในทางปฏิบัติ */
  var _doPush = true;
  if (props && dedupKey && sig) {
    try {
      var _pushKey = 'pushed_' + dedupKey, _pushVal = sig + '~~' + String(d.orderId || '');
      if (props.getProperty(_pushKey) === _pushVal) _doPush = false;
      else props.setProperty(_pushKey, _pushVal);
    } catch (_eP) {}
  }
  if (_doPush) {
    try { pushLineOrder(d, r.sh); } catch (e) {}      // ส่งสรุปเข้าไลน์ลูกค้า (ทุก User ID ของร้าน)
    try { pushDiscordOrder(d); } catch (e) {}         // แจ้งเตือนแอดมิน (ORDER ROO) เข้า Discord
  } else { Logger.log('[handleOrder] push skipped (ส่งสรุปบิลนี้ไปแล้ว): ' + (d.orderId||'')); }
  // ยืนยัน → mirror ทั้งบิลจากชีทขึ้น Supabase ทุกสถานะ (รวมของที่ลูกค้าลบ=ไม่อนุมัติ)
  // ⭐ v1.42: สำหรับ "ร้านส่ง" นี่คือจุดเดียวที่ข้อมูลขึ้น Supabase (draft ลงแค่ชีท)
  try { if(SUPA_ALL) syncOrderIdToSupabase(r.sh, null, d.orderId, special ? 'roo_special_sales' : 'roo_sales'); else if(!special) pushOrderToSupabase(d, 'roo_sales'); } catch (e) {}
  /* 🧮 v1.82 — ด่านนับแถวหลังยืนยันทุกครั้ง: ชีทคือแหล่งจริง Supabase ต้องมีจำนวนแถวเท่ากันเป๊ะ
     เคสจริง 22/08 บุ๋มกะทิสด ORD1787226263671: ลูกค้าแก้ของ (ลบ 5 มัด → สั่งใหม่ 10 มัด) แล้วยืนยันซ้ำ
     mirror รอบท้ายหายเงียบ -> Supabase ค้าง snapshot เก่า -> ใบจัดของ Picker ขาดแป้งมัน 10 มัด ฿6,300
     ไม่ตรง = sync ซ้ำ 1 รอบ · ยังไม่ตรงอีก = เด้ง Discord ให้แอดมินรู้ทันที (ห้ามหายเงียบ) */
  /* 🧾 v2.37 — ด่านนับแถวเดิมนับ "แถวอนุมัติทั้ง orderId" → หลัง archive รอบเก่าที่ยังอยู่ใน Supabase ถูกนับรวม = เด้งผิด
     (สแกน 15/09: 10 บิล/สัปดาห์) และถ้าจำนวนบังเอิญเท่ากัน = ของหายเงียบ
     เคสจริง 14/09 ต้นหอมเตี๋ยว ORD1787649534233: เด้ง "ชีท 4 แต่ roo_sales มี 8" ไม่บอกว่าขาดอะไร → เช้า 15/09 Picker ออกใบจัด 3 จาก 4 (ข้าวฉัตร 40กก. ฿725)
     ตอนนี้เทียบ "รายบรรทัด" ในรอบบิลที่มีในชีท → ไม่ครบ sync ซ้ำ → ยังไม่ครบ = เด้งพร้อมชื่อสินค้า (ตัวเฝ้ายามลองซ่อมต่อทุก 15 นาที) */
  try {
    if (SUPA_ALL) {
      var _pl = _pickLineEnsure_(r.sh, special ? 'roo_special_sales' : 'roo_sales', d.orderId);
      if (_pl.outcome === 'fail' || _pl.outcome === 'late') _plNotify_([_pl]);
    }
  } catch (_eV) { try { Logger.log('[pickLine] confirm ' + _eV); } catch (_) {} }
  // ยืนยันแล้ว = แถวกลายเป็น "อนุมัติ" → เครื่องอื่น getPending ไม่เจอ "รออนุมัติ" → เคลียร์ตะกร้าเอง (ไม่ต้องแตะแท็บตะกร้า)
  /* 🏪 v2.02 — บิลนี้เข้ามาแบบ "ลูกค้าทั่วไป" แต่ uid อยู่ในชีทร้านทำราคาพิเศษ
     = ลูกค้ายังใช้แอปตัวเก่า (ก่อน v4.46 ที่แก้เรื่องหัวคอลัมน์ 'User ID ') -> ย้ายให้เองเลย
     เคสจริง ร้านปรีชาวิลล่า 21-29/08 ต้องย้ายมือ 4 บิล · ย้ายหลังส่งสรุปไลน์แล้ว (สรุปที่ส่งไปเป็นราคาก่อนย้าย
     -> ถ้าต้องการส่งราคาใหม่ ใช้เมนู "ส่งสรุปออเดอร์ใหม่" ในชีท) */
  try {
    if (!special && d.uid) {
      var _spPh = _mvPhoneByUid_(d.uid);
      if (_spPh) {
        var _mv = moveOrdersToSpecial(String(d.orderId || ''), _spPh, {});
        _supaAlert_('บิล ' + (d.orderId||'') + ' ร้าน ' + (d.customerName||'') + ' เข้ามาเป็นลูกค้าทั่วไป แต่เป็นร้านทำราคาพิเศษ - ย้ายไปแท็บ Order ร้านส่ง + คิดราคา Step ให้แล้ว (ลูกค้ายังใช้แอปตัวเก่า ให้ปิด-เปิดแอปใหม่)',
                     String(_mv).slice(0, 700), '🏪 ย้ายบิลไปแท็บร้านส่งอัตโนมัติ');
      }
    }
  } catch (eMv) { try { Logger.log('[autoMoveSpecial] ' + eMv); } catch (_) {} }
  try { handleMissed_(d); } catch (e) { try { Logger.log('[missed] ' + e); } catch(_){} }   /* 🧾 v2.24 */
  return { ok:true, message:'order saved', count:r.count };
}


/* ═══ 🔁 v1.82 — ซ่อม/ตรวจ mirror รายบิล ═══
 * _countOrderRows_ : นับแถวของ orderId ในชีท (TextFinder เร็วคงที่)
 * _supaCountOrder_ : นับแถวใน Supabase ด้วย HEAD count=exact (เบา ไม่ดึงข้อมูล) · -1 = อ่านไม่ได้ (อย่าตีว่าไม่ตรง)
 * handleResyncOrder: action ภายนอก {action:'resyncOrder', orderId} → mirror ใหม่ทั้ง 2 แท็บ + รายงานนับแถวเทียบ */
/* v1.84 — นับเฉพาะแถว "อนุมัติ" (approvedOnly) : แถวประวัติ (ไม่อนุมัติ/รออนุมัติ) ที่คีย์ชนกับแถวจริง
   จะโดนตัวกันแถวซ้ำฝั่ง DB ปัดโดยตั้งใจ (v1.83 เรียงให้อนุมัติชนะ) — เทียบจำนวนรวมจะฟ้องผิดตลอด */
function _countOrderRows_(sh, oid, approvedOnly){
  try {
    var H = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0], c = -1, cSt = -1;
    for (var i = 0; i < H.length; i++){
      if (c < 0 && normHead(H[i]) === normHead('orderId')) c = i;
      if (cSt < 0 && normHead(H[i]) === normHead('สถานะอนุมัติ')) cSt = i;
    }
    if (c < 0) return 0;
    var f = sh.createTextFinder(String(oid)).matchEntireCell(true).findAll(), rws = [];
    for (var k = 0; k < f.length; k++){ if (f[k].getColumn() - 1 === c && f[k].getRow() >= 2) rws.push(f[k].getRow()); }
    if (!rws.length) return 0;
    if (!approvedOnly || cSt < 0) return rws.length;
    var minR = Math.min.apply(null, rws), maxR = Math.max.apply(null, rws);
    var block = sh.getRange(minR, 1, maxR - minR + 1, H.length).getValues(), n = 0;
    for (var b = 0; b < block.length; b++){
      if (String(block[b][c]).trim() !== String(oid)) continue;
      if (String(block[b][cSt] || '').trim() === 'อนุมัติ') n++;
    }
    return n;
  } catch (e) { return 0; }
}
function _supaCountOrder_(table, oid, approvedOnly){
  try {
    if (!SUPABASE_URL || SUPABASE_URL.indexOf('PASTE') >= 0 || !SUPABASE_KEY || SUPABASE_KEY.indexOf('PASTE') >= 0) return -1;
    var u = SUPABASE_URL + '/rest/v1/' + table + '?orderId=eq.' + encodeURIComponent(String(oid)) + '&select=id';
    if (approvedOnly) u += '&' + encodeURIComponent('"สถานะอนุมัติ"') + '=eq.' + encodeURIComponent('อนุมัติ');   // ⚠️ ชื่อคอลัมน์ไทยต้องครอบ "..." (บทเรียน v1.78)
    var res = UrlFetchApp.fetch(u,
      { method:'get', headers:{ apikey:SUPABASE_KEY, Authorization:'Bearer ' + SUPABASE_KEY, Prefer:'count=exact', Range:'0-0' }, muteHttpExceptions:true });
    if (res.getResponseCode() >= 300) return -1;
    var h = res.getHeaders();
    var cr = String(h['Content-Range'] || h['content-range'] || '');
    var m = cr.match(/\/(\d+)\s*$/);
    return m ? +m[1] : -1;
  } catch (e) { return -1; }
}
/* 🪪 v2.35 (Surat 12/09: "ชื่อร้าน ชื่อเซลล์ไม่อัพเดตใน supabase แก้เดี๋ยวนี้")
   เทียบ "ช่องตัวตน" ของทุกแถวระหว่างชีทกับ Supabase (จับคู่ด้วย lineId) แล้วซ่อมให้ตรง
   ทำไมต้องมี: ตัวเฝ้าระวังเดิม (v1.82) เทียบแค่ "จำนวนแถว" — 22 แถว = 22 แถว = ผ่าน
               เนื้อในแถวเพี้ยนยังไงก็ไม่มีใครรู้ (ค้างได้ตลอดกาล)
   ⚠️ กติกาของตัวนี้ — ทำให้ "ปลอดภัยที่จะรันซ้ำกี่รอบก็ได้":
     · PATCH เท่านั้น (insert/delete ไม่ได้) → แถวเบิ้ล/แถวหาย เกิดไม่ได้
     · แตะแค่ SUPA_ID_COLS → จำนวน/ราคา/สถานะจัด/ใบจัดของ ไม่กระทบ
     · ชีทว่าง = ไม่แตะ (เติมกับแก้เท่านั้น ไม่ลบของที่มีอยู่ทิ้ง)
     apply=false → ดูก่อนเฉย ๆ · days>0 → เฉพาะ N วันล่าสุด (0 = ทั้งชีท) */
function auditSupaIdentity_(days, apply){
  var res = { ok:true, apply:!!apply, days:days||0, tabs:[] };
  try{
    if (!SUPABASE_URL || SUPABASE_URL.indexOf('PASTE')>=0 || !SUPABASE_KEY || SUPABASE_KEY.indexOf('PASTE')>=0)
      return { ok:false, error:'ยังไม่ได้ตั้งค่า Supabase' };
    var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
    var cutMs = days>0 ? (new Date().getTime() - days*864e5) : 0;
    var cutStr = cutMs ? Utilities.formatDate(new Date(cutMs),'Asia/Bangkok','yyyy-MM-dd') : '';
    [{ nm:ORDER_SHEET_NAME, sh: ss.getSheetByName(ORDER_SHEET_NAME) || getSheetByGid(ss, ORDER_SHEET_GID), tb:'roo_sales' },
     { nm:SPECIAL_ORDER_SHEET_NAME, sh: specialOrderSheet_(ss), tb:'roo_special_sales' }].forEach(function(T){
      if(!T.sh) return;
      var info = { tab:T.nm, table:T.tb, matched:0, rows:0, bills:0, patched:0, detail:{} };
      var last = T.sh.getLastRow(); if(last<2){ res.tabs.push(info); return; }
      var H = T.sh.getRange(1,1,1,T.sh.getLastColumn()).getValues()[0];
      function c(n){ for(var i=0;i<H.length;i++){ if(normHead(H[i])===normHead(n)) return i; } return -1; }
      var cL=c('lineId'), cD=c('วัน'), cT=c('เวลา'), cO=c('orderId');
      if(cL<0){ info.error='ไม่เจอคอลัมน์ lineId'; res.tabs.push(info); return; }
      var cIdx={}; SUPA_ID_COLS.forEach(function(f){ cIdx[f]=c(f); });
      var V = T.sh.getRange(2,1,last-1,H.length).getValues(), want = {};
      for (var i=0;i<V.length;i++){
        var k = _idNorm_(V[i][cL]); if(!k) continue;
        if(cutMs){ var st=_rowStamp_(V[i][cD], V[i][cT]); if(!st || st<cutMs) continue; }
        var obj = { _oid: (cO>=0 ? _idNorm_(V[i][cO]) : '') };
        SUPA_ID_COLS.forEach(function(f){ obj[f] = (cIdx[f]>=0) ? _idNorm_(V[i][cIdx[f]]) : ''; });
        want[k] = obj;   // lineId ซ้ำได้จริง (สั่งเพิ่มบิลเดิม) — เอาแถวล่างสุดเป็นตัวจริง
      }
      var sel = 'id,lineId,' + SUPA_ID_COLS.map(function(f){ return '"'+f+'"'; }).join(',');
      var base = SUPABASE_URL + '/rest/v1/' + T.tb;
      var HH = { apikey:SUPABASE_KEY, Authorization:'Bearer '+SUPABASE_KEY };
      var off = 0, groups = {}, bills = {};
      while (off <= 300000){
        var u = base + '?select=' + encodeURIComponent(sel) + '&order=id.asc&limit=1000&offset=' + off;
        if (cutStr) u += '&' + encodeURIComponent('"วัน"') + '=gte.' + cutStr;   // ⚠️ คอลัมน์ไทยต้องครอบ "..." ทั้ง select และตัวกรอง
        var rr, arr;
        try{ rr = UrlFetchApp.fetch(u, { method:'get', headers:HH, muteHttpExceptions:true }); }
        catch(eF){ info.error='อ่าน Supabase พัง: '+eF; break; }
        if (rr.getResponseCode()>=300){ info.error='อ่าน Supabase ไม่ได้ HTTP '+rr.getResponseCode(); break; }
        try{ arr = JSON.parse(rr.getContentText()||'[]'); }catch(eJ){ info.error='อ่าน Supabase ไม่ออก'; break; }
        for (var j=0;j<arr.length;j++){
          var row = arr[j], k2 = _idNorm_(row['lineId']); if(!k2) continue;
          var w = want[k2]; if(!w) continue;                 // ไม่มีในชีทแล้ว (ย้ายไปไฟล์เก็บถาวร) = ไม่ใช่หน้าที่ตัวนี้
          info.matched++;
          var d = {}, names = [];
          SUPA_ID_COLS.forEach(function(f){
            var wv = w[f]; if(wv === '') return;              // ชีทว่าง → ไม่แตะ
            if (_idNorm_(row[f]) === wv) return;
            d[f] = wv; names.push(f);
          });
          if(!names.length) continue;
          info.rows++; if(w._oid) bills[w._oid]=1;
          var gk = JSON.stringify(d); (groups[gk]||(groups[gk]=[])).push(String(row['id']));
          var dk = names.join('+'); info.detail[dk] = (info.detail[dk]||0)+1;
        }
        if (arr.length < 1000) break;
        off += 1000;
      }
      info.bills = Object.keys(bills).length;
      if (apply) Object.keys(groups).forEach(function(gk){ info.patched += _supaPatchIds_(T.tb, groups[gk], JSON.parse(gk)); });
      res.tabs.push(info);
    });
  }catch(e){ return { ok:false, error:String(e) }; }
  return res;
}
/* 🔢 v2.36 — ซ่อมบิลที่ "รอบบิลซ้ำรอบเก่า" (หลัง archive) · dry-run เว้นแต่ apply:true
   {action:'rebillRound', orderId, fromBill:'ORD…-1', toBill:'ORD…-2', sinceDate:'2026-09-14', apply:true}
   ① ชีท: แถวของ orderId ที่ billId = fromBill และวันคีย์ ≥ sinceDate → billId = toBill
   ② ชีท: แถวที่ "วันสั่งจัด" < วันคีย์ (สแตมป์เก่ากว่าวันสั่ง = สแตมป์หลงมาจากรอบก่อน) → ล้าง 4 ช่องสถานะจัด
   ③ Supabase: แถวเดียวกัน (billId=fromBill & วัน ≥ sinceDate) → billId = toBill · แถวสแตมป์หลง → ล้าง
   ④ mirror ชีท→Supabase ของบิลนี้ใหม่ (แถวที่เคยโดนล็อกกันไว้จะได้เข้า Supabase ให้ Picker เห็น) */
function rebillRound_(d){
  var oid = String((d && d.orderId) || '').trim(), fromB = String((d && d.fromBill) || '').trim(), toB = String((d && d.toBill) || '').trim();
  var since = String((d && d.sinceDate) || '').slice(0, 10), apply = !!(d && d.apply);
  if (!oid) return { ok:false, error:'no orderId' };
  if ((fromB || toB) && !(fromB && toB && since)) return { ok:false, error:'ต้องส่ง fromBill + toBill + sinceDate ครบ (หรือไม่ส่งเลย = ล้างสแตมป์หลงอย่างเดียว)' };
  function iso(v){ if (v instanceof Date) return Utilities.formatDate(v, 'Asia/Bangkok', 'yyyy-MM-dd'); var s = String(v == null ? '' : v).trim();
    var m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/); return m ? (m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2)) : s.slice(0, 10); }
  var STAMP = ['สถานะจัด', 'แอดมินจัด', 'วันสั่งจัด', 'เวลาสั่งจัด'];
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var out = { ok:true, orderId:oid, apply:apply, sheet:{ rebill:0, unstamp:0, rows:[] }, supa:{ rebill:0, unstamp:0 }, resync:null };
  var targets = [
    [ss.getSheetByName(ORDER_SHEET_NAME) || getSheetByGid(ss, ORDER_SHEET_GID), 'roo_sales'],
    [specialOrderSheet_(ss), 'roo_special_sales']
  ];
  var hit = null;
  for (var t = 0; t < targets.length && !hit; t++){
    var sh = targets[t][0]; if (!sh) continue;
    var headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
    var idx = {}; headers.forEach(function(h, i){ idx[normHead(h)] = i; });
    var ci = function(n){ var i = idx[normHead(n)]; return (i == null) ? -1 : i; };
    var cO = ci('orderId'), cB = ci('billId'), cD = ci('วัน'), cSt = STAMP.map(ci);
    if (cO < 0 || cB < 0 || cD < 0 || cSt[0] < 0) continue;
    var finds = sh.createTextFinder(oid).matchEntireCell(true).findAll(), rws = [];
    for (var fi = 0; fi < finds.length; fi++){ var fc = finds[fi]; if (fc.getColumn() - 1 === cO && fc.getRow() >= 2) rws.push(fc.getRow()); }
    if (!rws.length) continue;
    hit = { sh:sh, table:targets[t][1] };
    for (var r = 0; r < rws.length; r++){
      var row = sh.getRange(rws[r], 1, 1, headers.length).getValues()[0];
      var kd = iso(row[cD]), bv = String(row[cB] || '').trim(), pd = iso(row[cSt[2]]);
      var info = { row:rws[r], date:kd, bill:bv, stamp:pd, act:[] };
      if (fromB && bv === fromB && kd && since && kd >= since){ info.act.push('bill→' + toB); out.sheet.rebill++; if (apply) sh.getRange(rws[r], cB + 1).setValue(toB); }
      if (/จัดแล้ว/.test(String(row[cSt[0]] || '')) && pd && kd && pd < kd){ info.act.push('unstamp'); out.sheet.unstamp++;
        if (apply) cSt.forEach(function(c){ if (c >= 0) sh.getRange(rws[r], c + 1).setValue(''); }); }
      if (info.act.length) out.sheet.rows.push(info);
    }
  }
  if (!hit) return { ok:false, error:'ไม่พบแถวของ ' + oid + ' ในชีทออเดอร์' };
  out.table = hit.table;
  try {
    var H = { apikey:SUPABASE_KEY, Authorization:'Bearer ' + SUPABASE_KEY };
    var pg = UrlFetchApp.fetch(SUPABASE_URL + '/rest/v1/' + hit.table + '?orderId=eq.' + encodeURIComponent(oid) + '&limit=5000', { method:'get', headers:H, muteHttpExceptions:true });
    var prev = (pg.getResponseCode() === 200) ? JSON.parse(pg.getContentText() || '[]') : [];
    var reb = [], uns = [];
    prev.forEach(function(p){
      if (p['id'] == null) return;
      var kd = String(p['วัน'] || '').slice(0, 10), pd = String(p['วันสั่งจัด'] || '').slice(0, 10);
      if (fromB && String(p['billId'] || '').trim() === fromB && kd && since && kd >= since) reb.push(String(p['id']));
      if (/จัดแล้ว/.test(String(p['สถานะจัด'] || '')) && pd && kd && pd < kd) uns.push(String(p['id']));
    });
    out.supa.rebill = reb.length; out.supa.unstamp = uns.length;
    if (apply && reb.length) _supaPatchIds_(hit.table, reb, { billId:toB });
    if (apply && uns.length) _supaPatchIds_(hit.table, uns, { 'สถานะจัด':null, 'แอดมินจัด':null, 'วันสั่งจัด':null, 'เวลาสั่งจัด':null });
  } catch (e) { out.supaError = String(e); }
  if (apply) {
    try { if (SUPA_ALL) syncOrderIdToSupabase(hit.sh, null, oid, hit.table); out.resync = { supa:_supaCountOrder_(hit.table, oid), sheet:_countOrderRows_(hit.sh, oid) }; }
    catch (e2) { out.resync = { error:String(e2) }; }
  }
  Logger.log('[rebillRound] ' + JSON.stringify(out));
  return out;
}
/* ═══ 🧾 v2.37 — "ใบจัดต้องครบทุกบรรทัด" (ชีท = แหล่งจริง · Pre-order Picker อ่าน Supabase) ═══
   กติกา: ทุกแถว "อนุมัติ" ในชีท ต้องมีคู่ใน Supabase ที่ billId + Barcode|รูปแบบ|หน่วย|จำนวน ตรงกัน (นับซ้ำได้)
     · เทียบเฉพาะรอบบิลที่มีในชีท — รอบที่ archive ออกไปแล้วไม่ใช่เรื่องของตัวนี้ (ต้นเหตุด่านนับแถวเดิมเด้งผิด)
     · Supabase มีเกินแต่เป็นแถว "จัดแล้ว" = ประวัติที่ล็อกไว้ ไม่นับ (สแกน 15/09 เจอ 101 แถวแบบนี้ ไม่อันตราย)
     · เกินแบบ "ยังไม่จัด" = บรรทัดเบิ้ล เสี่ยงจัดซ้ำ → ซ่อมด้วย
   ซ่อม = syncOrderIdToSupabase ซ้ำ แล้วตรวจอีกรอบ · ยังไม่ผ่านถึงเด้ง Discord (ห้องคลังส่ง) พร้อมชื่อสินค้า
   ตัวเฝ้ายาม pickLineWatch (ทริกเกอร์ทุก 15 นาที) ไล่ทุกบิลอนุมัติ 7 วันหลังสุด = จับได้ทุกสาเหตุ (504/คิวเต็ม/สคริปต์ล้ม) ก่อน Picker ออกใบจัด */
var PL_DAYS = 7;
var PL_GRACE_MS = 5 * 60 * 1000;   // บิลที่เพิ่งยืนยันไม่ถึง 5 นาที ให้ด่านหลังยืนยันทำงานก่อน
var PL_MAX_FIX = 20;               // ซ่อมสูงสุดต่อรอบ (กันรันเกิน 6 นาที)
function _plNum_(v){ var s = String(v == null ? '' : v).replace(/,/g, '').trim(); if (s === '') return ''; var n = Number(s); return isNaN(n) ? s : String(n); }
function _plKey_(bc, kind, unit, qty){
  return String(bc == null ? '' : bc).trim().replace(/^'/, '') + '|' + (String(kind || '').trim() === 'แถม' ? 'แถม' : 'ขาย') + '|' +
         String(unit == null ? '' : unit).trim() + '|' + _plNum_(qty);
}
function _plIso_(v){
  if (v instanceof Date) return Utilities.formatDate(v, 'Asia/Bangkok', 'yyyy-MM-dd');
  var s = String(v == null ? '' : v).trim(), m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  return m ? (m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2)) : s.slice(0, 10);
}
function _plRead_(url){
  var r = UrlFetchApp.fetch(url, { method:'get', headers:{ apikey:SUPABASE_KEY, Authorization:'Bearer ' + SUPABASE_KEY }, muteHttpExceptions:true });
  if (r.getResponseCode() !== 200) throw new Error('อ่าน Supabase ไม่ได้ HTTP ' + r.getResponseCode());
  return JSON.parse(r.getContentText() || '[]');
}
/* ตรวจบิลเดียว (ทุกรอบของ orderId ที่อยู่ในชีท) · ok:false = อ่านไม่ได้ ห้ามตีว่าไม่ครบ */
function _pickLineAudit_(sh, table, oid){
  var o = String(oid || '').trim();
  var out = { ok:true, oid:o, table:table, shop:'', wh:'', missing:[], dups:[], pickedBills:{} };
  if (!o || !sh) return out;
  try {
    var H = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
    var c = function(n){ for (var i = 0; i < H.length; i++){ if (normHead(H[i]) === normHead(n)) return i; } return -1; };
    var cO = c('orderId'), cB = c('billId'), cS = c('สถานะอนุมัติ'), cBc = c('Barcode'), cT = c('รูปแบบ'), cU = c('หน่วย'),
        cQ = c('จำนวน'), cN = c('ชื่อสินค้า'), cShop = c('ชื่อร้าน'), cWh = c('คลังส่ง');
    if (cO < 0 || cS < 0 || cBc < 0 || cU < 0 || cQ < 0) { out.ok = false; out.error = 'หัวคอลัมน์ไม่ครบ'; return out; }
    var f = sh.createTextFinder(o).matchEntireCell(true).findAll(), rws = [];
    for (var k = 0; k < f.length; k++){ if (f[k].getColumn() - 1 === cO && f[k].getRow() >= 2) rws.push(f[k].getRow()); }
    if (!rws.length) return out;
    var minR = Math.min.apply(null, rws), maxR = Math.max.apply(null, rws);
    var V = sh.getRange(minR, 1, maxR - minR + 1, H.length).getValues(), want = {};
    for (var i = 0; i < V.length; i++){
      var rv = V[i];
      if (String(rv[cO]).trim() !== o || String(rv[cS] || '').trim() !== 'อนุมัติ') continue;
      var b = cB >= 0 ? String(rv[cB] || '').trim() : '';
      var kk = _plKey_(rv[cBc], cT >= 0 ? rv[cT] : '', rv[cU], rv[cQ]);
      var g = want[b] || (want[b] = {});
      var e = g[kk] || (g[kk] = { n:0, name:(cN >= 0 ? String(rv[cN] || '') : ''), qty:rv[cQ], unit:String(rv[cU] || ''),
                                   kind:(cT >= 0 && String(rv[cT] || '').trim() === 'แถม') ? 'แถม' : 'ขาย' });
      e.n++;
      if (!out.shop && cShop >= 0) out.shop = String(rv[cShop] || '');
      if (!out.wh && cWh >= 0) out.wh = String(rv[cWh] || '');
    }
    if (!Object.keys(want).length) return out;
    var sel = 'id,billId,Barcode,' + ['รูปแบบ', 'หน่วย', 'จำนวน', 'สถานะอนุมัติ', 'สถานะจัด', 'ชื่อสินค้า'].map(function(x){ return '"' + x + '"'; }).join(',');
    var rows = _plRead_(SUPABASE_URL + '/rest/v1/' + table + '?orderId=eq.' + encodeURIComponent(o) + '&select=' + encodeURIComponent(sel) + '&limit=5000');
    var have = {};
    rows.forEach(function(r){
      var b2 = String(r['billId'] || '').trim();
      if (!want[b2]) return;
      var picked = String(r['สถานะจัด'] || '').indexOf('จัดแล้ว') >= 0;
      if (picked) out.pickedBills[b2] = (out.pickedBills[b2] || 0) + 1;
      if (String(r['สถานะอนุมัติ'] || '').trim() !== 'อนุมัติ') return;
      var k2 = _plKey_(r['Barcode'], r['รูปแบบ'], r['หน่วย'], r['จำนวน']);
      var hb = have[b2] || (have[b2] = {});
      var h = hb[k2] || (hb[k2] = { n:0, picked:0, name:String(r['ชื่อสินค้า'] || ''), qty:r['จำนวน'], unit:String(r['หน่วย'] || '') });
      h.n++; if (picked) h.picked++;
    });
    Object.keys(want).forEach(function(b3){
      var w = want[b3], hv = have[b3] || {};
      Object.keys(w).forEach(function(k3){
        var miss = w[k3].n - (hv[k3] ? hv[k3].n : 0);
        if (miss > 0) out.missing.push({ billId:b3, n:miss, name:w[k3].name, qty:w[k3].qty, unit:w[k3].unit, kind:w[k3].kind });
      });
      Object.keys(hv).forEach(function(k4){
        var dup = Math.min(hv[k4].n - (w[k4] ? w[k4].n : 0), hv[k4].n - hv[k4].picked);
        if (dup > 0) out.dups.push({ billId:b3, n:dup, name:hv[k4].name, qty:hv[k4].qty, unit:hv[k4].unit });
      });
    });
  } catch (err) { out.ok = false; out.error = String(err); }
  return out;
}
/* ตรวจ → ไม่ครบ sync ซ้ำ → ตรวจอีกรอบ
   outcome: ok · fixed · late (ซ่อมแล้ว แต่บิลนั้นออกใบจัดไปบางส่วนแล้ว = ต้องออกใบจัดเพิ่ม) · fail · unread */
function _pickLineEnsure_(sh, table, oid){
  var a = _pickLineAudit_(sh, table, oid);
  if (!a.ok) { a.outcome = 'unread'; return a; }
  if (!a.missing.length && !a.dups.length) { a.outcome = 'ok'; return a; }
  Logger.log('[pickLine] บิล ' + a.oid + ' ขาด ' + JSON.stringify(a.missing).slice(0, 400) + ' · เบิ้ล ' + a.dups.length + ' → sync ใหม่');
  try { syncOrderIdToSupabase(sh, null, a.oid, table); } catch (e) { Logger.log('[pickLine] sync ' + e); }
  var b = _pickLineAudit_(sh, table, oid);
  if (!b.ok) { a.outcome = 'unread'; a.error = b.error; return a; }
  b.before = a.missing;
  if (b.missing.length || b.dups.length) { b.outcome = 'fail'; return b; }
  b.late = a.missing.filter(function(m){ return (b.pickedBills[m.billId] || 0) > 0; });
  b.outcome = b.late.length ? 'late' : 'fixed';
  Logger.log('[pickLine] ✅ ซ่อมบิล ' + b.oid + ' แล้ว (' + b.outcome + ')');
  return b;
}
/* เด้ง Discord ห้องคลังส่งของบิล · 1 บิล/เรื่อง/6 ชม. · หลายบิลรวมเป็นข้อความเดียวต่อห้อง */
function _plNotify_(items){
  var cache = null; try { cache = CacheService.getScriptCache(); } catch (e) {}
  var byHook = {};
  (items || []).forEach(function(x){
    if (!x || (x.outcome !== 'fail' && x.outcome !== 'late')) return;
    var ck = 'plw_' + x.outcome + '_' + String(x.oid).replace(/[^A-Za-z0-9]/g, '');
    try { if (cache && cache.get(ck)) return; if (cache) cache.put(ck, '1', 21600); } catch (e) {}
    var hook = discordOrderHook_(x.wh);
    if (!hook.url || hook.url.indexOf('PASTE') >= 0) return;
    (byHook[hook.url] || (byHook[hook.url] = { fail:[], late:[] }))[x.outcome].push(x);
  });
  var fmt = function(m){ return '• ' + (m.name || '-') + ' × ' + m.qty + ' ' + m.unit + (m.kind === 'แถม' ? ' (แถม)' : '') + (m.n > 1 ? ' [' + m.n + ' บรรทัด]' : ''); };
  var bills = function(list){ var s = {}; list.forEach(function(m){ s[m.billId || '-'] = 1; }); return Object.keys(s).join(', '); };
  Object.keys(byHook).forEach(function(url){
    var g = byHook[url], embeds = [];
    if (g.fail.length) embeds.push({ title:'🧾 ใบจัดขาด — Picker มองไม่เห็นบางรายการ', color:0xE03131,
      description:(g.fail.map(function(x){
        return '**' + (x.shop || '-') + '** · บิล ' + bills(x.missing.concat(x.dups)) + '\n' + x.missing.map(fmt).join('\n') +
               (x.dups.length ? '\n' + x.dups.map(function(m){ return '• (บรรทัดเบิ้ล เสี่ยงจัดซ้ำ) ' + fmt(m).slice(2); }).join('\n') : '');
      }).join('\n\n') + '\n\nของครบในชีทแล้ว แต่ซิงก์เข้า Supabase ไม่ผ่าน · ระบบลองซ่อมเองทุก 15 นาที · เกิน 1 ชม. ยังเด้งอยู่ให้แจ้งทีมระบบ').slice(0, 3800) });
    if (g.late.length) embeds.push({ title:'📦 ใบจัดตกหล่น — เติมเข้า Picker แล้ว ออกใบจัดเพิ่มด้วย', color:0xE8A33D,
      description:(g.late.map(function(x){
        return '**' + (x.shop || '-') + '** · บิล ' + bills(x.late) + '\n' + x.late.map(fmt).join('\n');
      }).join('\n\n') + '\n\nรายการนี้ไม่อยู่ในใบจัดที่ออกไปแล้ว ตอนนี้ขึ้น "ยังไม่จัด" ใน Pre-order Picker').slice(0, 3800) });
    try { UrlFetchApp.fetch(url, { method:'post', contentType:'application/json', muteHttpExceptions:true, payload:JSON.stringify({ username:'Roo', embeds:embeds }) }); } catch (e) {}
  });
}
/* ไล่ทุกบิลอนุมัติ N วันหลังสุด (ทั้ง 2 แท็บ) · apply=false = ดูอย่างเดียว (ไม่ซ่อม ไม่เด้ง) */
function auditPickLines_(days, apply){
  days = Number(days) || PL_DAYS;
  var res = { ok:true, ver:'v2.38', days:days, apply:!!apply, unread:0, tabs:[] };
  if (!SUPA_ALL || !SUPABASE_URL || SUPABASE_URL.indexOf('PASTE') >= 0 || !SUPABASE_KEY || SUPABASE_KEY.indexOf('PASTE') >= 0)
    return { ok:false, error:'ยังไม่ได้ตั้งค่า Supabase' };
  var t0 = new Date().getTime(), notify = [];
  var cut = Utilities.formatDate(new Date(t0 - days * 864e5), 'Asia/Bangkok', 'yyyy-MM-dd');
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  [{ nm:ORDER_SHEET_NAME, sh:(ss.getSheetByName(ORDER_SHEET_NAME) || getSheetByGid(ss, ORDER_SHEET_GID)), tb:'roo_sales' },
   { nm:SPECIAL_ORDER_SHEET_NAME, sh:specialOrderSheet_(ss), tb:'roo_special_sales' }].forEach(function(T){
    var info = { tab:T.nm, table:T.tb, bills:0, lines:0, suspects:0, fixed:0, late:0, fail:0, unread:0, detail:[] };
    res.tabs.push(info);
    try {
      if (!T.sh) throw new Error('ไม่เจอแท็บ');
      var last = T.sh.getLastRow(); if (last < 2) return;
      var H = T.sh.getRange(1, 1, 1, T.sh.getLastColumn()).getValues()[0];
      var c = function(n){ for (var i = 0; i < H.length; i++){ if (normHead(H[i]) === normHead(n)) return i; } return -1; };
      var need = ['orderId', 'billId', 'สถานะอนุมัติ', 'Barcode', 'รูปแบบ', 'หน่วย', 'จำนวน', 'วัน', 'เวลา'], C = {};
      need.forEach(function(n){
        var ci = c(n); if (ci < 0) throw new Error('ไม่เจอคอลัมน์ ' + n);
        C[n] = T.sh.getRange(2, ci + 1, last - 1, 1).getValues();   // อ่านทีละคอลัมน์ (9 จาก ~39) เร็วกว่าอ่านทั้งแถว
      });
      var want = {};   // orderId  billId → { key: จำนวนบรรทัด }
      for (var i = 0; i < last - 1; i++){
        if (String(C['สถานะอนุมัติ'][i][0] || '').trim() !== 'อนุมัติ') continue;
        var o = String(C['orderId'][i][0] || '').trim(); if (!o) continue;
        var dIso = _plIso_(C['วัน'][i][0]); if (!dIso || dIso < cut) continue;
        var st = _rowStamp_(C['วัน'][i][0], C['เวลา'][i][0]); if (st && t0 - st < PL_GRACE_MS) continue;
        var g = want[o + '' + String(C['billId'][i][0] || '').trim()] || (want[o + '' + String(C['billId'][i][0] || '').trim()] = {});
        var kk = _plKey_(C['Barcode'][i][0], C['รูปแบบ'][i][0], C['หน่วย'][i][0], C['จำนวน'][i][0]);
        g[kk] = (g[kk] || 0) + 1; info.lines++;
      }
      info.bills = Object.keys(want).length;
      var have = {}, sel = 'id,orderId,billId,Barcode,' + ['รูปแบบ', 'หน่วย', 'จำนวน', 'สถานะจัด'].map(function(x){ return '"' + x + '"'; }).join(',');
      for (var off = 0; off <= 200000; off += 1000){
        var arr = _plRead_(SUPABASE_URL + '/rest/v1/' + T.tb + '?select=' + encodeURIComponent(sel) +
                           '&' + encodeURIComponent('"วัน"') + '=gte.' + cut +
                           '&' + encodeURIComponent('"สถานะอนุมัติ"') + '=eq.' + encodeURIComponent('อนุมัติ') + '&order=id.asc&limit=1000&offset=' + off);
        arr.forEach(function(r){
          var gk = String(r['orderId'] || '').trim() + '' + String(r['billId'] || '').trim();
          if (!want[gk]) return;
          var hb = have[gk] || (have[gk] = {}), hk = _plKey_(r['Barcode'], r['รูปแบบ'], r['หน่วย'], r['จำนวน']);
          var h = hb[hk] || (hb[hk] = { n:0, picked:0 });
          h.n++; if (String(r['สถานะจัด'] || '').indexOf('จัดแล้ว') >= 0) h.picked++;
        });
        if (arr.length < 1000) break;
      }
      var sus = {};
      Object.keys(want).forEach(function(gk2){
        var w = want[gk2], hv = have[gk2] || {}, bad = false;
        Object.keys(w).forEach(function(k){ if (!hv[k] || hv[k].n < w[k]) bad = true; });
        Object.keys(hv).forEach(function(k){ if (Math.min(hv[k].n - (w[k] || 0), hv[k].n - hv[k].picked) > 0) bad = true; });
        if (bad) sus[gk2.split('')[0]] = 1;
      });
      var oids = Object.keys(sus); info.suspects = oids.length;
      oids.slice(0, apply ? PL_MAX_FIX : 50).forEach(function(o2){
        var x = apply ? _pickLineEnsure_(T.sh, T.tb, o2) : _pickLineAudit_(T.sh, T.tb, o2);
        if (!apply) x.outcome = !x.ok ? 'unread' : ((x.missing.length || x.dups.length) ? 'bad' : 'ok');
        if (x.outcome === 'ok') return;
        if (info[x.outcome] != null) info[x.outcome]++;
        if (x.outcome === 'late' || x.outcome === 'fail') notify.push(x);
        info.detail.push({ oid:o2, shop:x.shop, outcome:x.outcome, before:x.before, missing:x.missing, dups:x.dups, late:x.late, error:x.error });
      });
    } catch (eT) { info.error = String(eT); res.unread++; }
  });
  if (apply) { try { _plNotify_(notify); } catch (eN) { Logger.log('[pickLine] notify ' + eN); } }
  res.ms = new Date().getTime() - t0;
  return res;
}
/* ▶ ทริกเกอร์ทุก 15 นาที — ติดตั้งด้วย setupPickLineWatch() (หรือ action setupPickLineWatch) */
function pickLineWatch(){
  var cache = null; try { cache = CacheService.getScriptCache(); } catch (e) {}
  try { if (cache && cache.get('plw_running')) return; if (cache) cache.put('plw_running', '1', 600); } catch (e) {}
  try {
    var r = auditPickLines_(PL_DAYS, true);
    Logger.log('[pickLineWatch] ' + JSON.stringify(r).slice(0, 1500));
    if (!cache) return;
    /* 🩺 v2.38: เก็บผลรอบล่าสุด + เหตุการณ์ 30 รายการหลังสุด (CacheService 6 ชม.) ให้ action pickLineStatus อ่าน */
    try {
      var _now = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'dd/MM/yyyy HH:mm');
      cache.put('plw_last', JSON.stringify({ at:_now, ms:r.ms, ok:r.ok, unread:r.unread, error:r.error,
        tabs:(r.tabs || []).map(function(t){ return { tab:t.tab, bills:t.bills, lines:t.lines, suspects:t.suspects, fixed:t.fixed, late:t.late, fail:t.fail, unread:t.unread, error:t.error }; }) }), 21600);
      var ev = [];
      (r.tabs || []).forEach(function(t){ (t.detail || []).forEach(function(x){
        ev.push({ at:_now, table:t.table, oid:x.oid, outcome:x.outcome, lines:((x.before && x.before.length) ? x.before : (x.missing || [])).length, dups:(x.dups || []).length });
      }); });
      if (ev.length) { var old = []; try { old = JSON.parse(cache.get('plw_events') || '[]'); } catch (eJ) {} cache.put('plw_events', JSON.stringify(ev.concat(old).slice(0, 30)), 21600); }
    } catch (eS) {}
    /* อ่านข้อมูลไม่ได้ติดกัน 3 รอบ (~45 นาที) = ตัวเฝ้ายามตาบอด → บอกครั้งแรก แล้วซ้ำทุก ~3 ชม. */
    if (!r.ok || r.unread > 0) {
      var n = Number(cache.get('plw_blind') || 0) + 1; cache.put('plw_blind', String(n), 21600);
      if (n === 3 || (n > 3 && n % 12 === 3))
        _supaAlert_('ตัวตรวจใบจัดอ่านข้อมูลไม่ได้ติดกัน ' + n + ' รอบ — ' + String(r.error || (r.tabs || []).map(function(t){ return t.error || ''; }).join(' | ')).slice(0, 400),
                    '', '📡 ตรวจใบจัดไม่ได้ชั่วคราว (Supabase ไม่ตอบ?)');
    } else cache.remove('plw_blind');
  } finally { try { if (cache) cache.remove('plw_running'); } catch (e) {} }
}
/* 🩺 v2.38 — ตัวเฝ้ายามยังวิ่งอยู่ไหม: รอบล่าสุด (เวลา/บิลที่ตรวจ/เจอ/ซ่อม) + เหตุการณ์หลังสุด + ทริกเกอร์ · อ่านอย่างเดียว ไม่มีชื่อร้าน/สินค้า */
function pickLineStatus_(){
  var cache = null; try { cache = CacheService.getScriptCache(); } catch (e) {}
  var j = function(k){ try { return JSON.parse((cache && cache.get(k)) || 'null'); } catch (e) { return null; } };
  var trig = [];
  try { trig = ScriptApp.getProjectTriggers().filter(function(t){ return t.getHandlerFunction() === 'pickLineWatch'; }).map(function(t){ return String(t.getEventType()); }); }
  catch (e) { trig = ['error: ' + e]; }
  return { ok:true, ver:'v2.38', trigger:trig, last:j('plw_last'), events:j('plw_events'), blindStreak:Number((cache && cache.get('plw_blind')) || 0) };
}
function setupPickLineWatch(){
  ScriptApp.getProjectTriggers().forEach(function(t){ if (t.getHandlerFunction() === 'pickLineWatch') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('pickLineWatch').timeBased().everyMinutes(15).create();
  return { ok:true, msg:'ตั้งตัวตรวจใบจัดทุก 15 นาทีแล้ว',
           triggers:ScriptApp.getProjectTriggers().map(function(t){ return t.getHandlerFunction() + ':' + String(t.getEventType()); }) };
}
/* 🔐 v2.37 — ลบแถวของบิลที่ "ยังไม่จัด" ทั้งหมด (ใช้ก่อนยิง insert ซ้ำ) · คืน true หรือข้อความ error */
function _supaDelUnlocked_(base, H, HW, oid, lockedIds){
  var g = UrlFetchApp.fetch(base + '?orderId=eq.' + encodeURIComponent(oid) + '&select=id&limit=5000', { method:'get', headers:H, muteHttpExceptions:true });
  if (g.getResponseCode() !== 200) return 'read HTTP ' + g.getResponseCode();
  var ids = JSON.parse(g.getContentText() || '[]').map(function(x){ return String(x.id); })
              .filter(function(id){ return id && id !== 'null' && !lockedIds[id]; });
  for (var i = 0; i < ids.length; i += 120){
    var d = UrlFetchApp.fetch(base + '?id=in.(' + ids.slice(i, i + 120).join(',') + ')', { method:'delete', headers:HW, muteHttpExceptions:true });
    var cc = d.getResponseCode(); if (cc < 200 || cc >= 300) return 'delete HTTP ' + cc;
  }
  return true;
}
function handleResyncOrder(d){
  var oid = String((d && d.orderId) || '').trim();
  if (!oid) return { ok:false, error:'no orderId' };
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var out = { ok:true, orderId:oid, tabs:[] };
  var targets = [
    [ss.getSheetByName(ORDER_SHEET_NAME) || getSheetByGid(ss, ORDER_SHEET_GID), 'roo_sales'],
    [specialOrderSheet_(ss), 'roo_special_sales']
  ];
  for (var i = 0; i < targets.length; i++){
    var sh = targets[i][0], table = targets[i][1];
    if (!sh) continue;
    var n = _countOrderRows_(sh, oid);
    if (!n){ out.tabs.push({ table:table, sheet:0, skipped:true }); continue; }
    try { if (SUPA_ALL) syncOrderIdToSupabase(sh, null, oid, table); } catch (e) { out.tabs.push({ table:table, sheet:n, error:String(e) }); continue; }
    var nA = _countOrderRows_(sh, oid, true);
    var m = _supaCountOrder_(table, oid);
    var mA = _supaCountOrder_(table, oid, true);
    var _la = _pickLineAudit_(sh, table, oid);   /* 🧾 v2.37: ตัดสินรายบรรทัด (นับแถวทั้ง orderId รวมรอบที่ archive แล้ว = ไม่ตรงตลอด) */
    out.tabs.push({ table:table, sheet:n, supa:m, sheetApproved:nA, supaApproved:mA, match:(mA === nA),
                    linesOk:(_la.ok && !_la.missing.length && !_la.dups.length), missing:_la.missing, dups:_la.dups, lineError:_la.error });
  }
  Logger.log('[resyncOrder] ' + JSON.stringify(out));
  return out;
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
  /* ⭐ v1.42 — ร้านส่ง (Order ร้านส่ง): draft ลง "ชีทอย่างเดียว" ไม่แตะ Supabase
     ลูกค้าร้านส่งบางรายสั่งทีละ 200+ รายการแล้วค้างในตะกร้าหลายวัน → ขยับตะกร้าทีนึงต้องลบ+เขียน
     Supabase ใหม่ทั้งบิล = หนัก timeout บ่อย เกิดแถวเบิ้ล + แจ้งเตือนรัว (เคสจริง ORD1786182088151)
     ตะกร้าร่วมข้ามเครื่องอ่านจากชีท (getPendingFor) อยู่แล้ว → ลูกค้าไม่รู้สึกอะไร
     พอ "กดยืนยัน" handleOrder จะ mirror ทั้งบิลขึ้น Supabase ทีเดียวจบ */
  /* ⭐ v1.53 — ROO ปกติก็ใช้กติกาเดียวกับร้านส่ง เมื่อ "ตะกร้าใหญ่"
     ตะกร้า 200+ รายการ: ทุกครั้งที่ลูกค้ากด +/- จะ mirror ทั้งบิล = DELETE 200 แถว + INSERT 200 แถว
     ยิงถี่ ๆ ตอนเน็ตช้า → timeout → แถวเบิ้ล + Discord เตือนรัว (เคสจริงร้านส่ง ORD1786182088151)
     บิลใหญ่จึงข้าม Supabase ตอน draft แล้วไป mirror ทีเดียวตอน "กดยืนยัน" (handleOrder)
     ตะกร้าร่วมข้ามเครื่องอ่านจากชีท (getPendingFor) อยู่แล้ว → ลูกค้าไม่รู้สึกอะไร */
  var _nItems = (d.items || []).length;
  try {
    if (special) { /* ข้าม — รอตอนกดยืนยัน */ }
    else if (_nItems > SUPA_DRAFT_MAX) { Logger.log('[syncOrder] บิลใหญ่ ' + _nItems + ' รายการ → ข้าม Supabase ตอน draft (' + (d.orderId||'') + ')'); }
    else if (SUPA_ALL) {
      /* 🚦 v1.90: ลูกค้ากด +/- รัว ๆ = mirror ทั้งบิลทุกแตะ กินคิวยับ → เว้นอย่างน้อย 25 วิ/บิล
         (supa ฝั่ง draft ใช้แค่โชว์ "อยู่ในตะกร้า" บนแดชบอร์ด ช้าไป 25 วิไม่มีผล · ตะกร้าจริงลูกค้าอ่านจากชีท
          และตอน "กดยืนยัน" handleOrder mirror เต็มทุกครั้งอยู่แล้ว ไม่มีตกหล่น) */
      var _dc = null; try { _dc = CacheService.getScriptCache(); } catch(_eC){}
      var _dk = 'mirr_' + String(d.orderId||'');
      if (!_dc || !_dc.get(_dk)) {
        try { if (_dc) _dc.put(_dk, '1', 25); } catch(_eP){}
        syncOrderIdToSupabase(r.sh, null, d.orderId, 'roo_sales');
      } else { Logger.log('[syncOrder] mirror เว้นจังหวะ (เพิ่งซิงก์ <25 วิ) ' + (d.orderId||'')); }
    }
    else pushOrderToSupabase(d, 'roo_sales');
  } catch (e) {}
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
    var _shName = sh.getName();
    var _table = (_shName===ORDER_SHEET_NAME) ? 'roo_sales' : (_shName===SPECIAL_ORDER_SHEET_NAME ? 'roo_special_sales' : '');
    if (!_table) return;          // เฉพาะแท็บ order / Order ร้านส่ง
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
      if (oid && !seen[oid]) { seen[oid]=1; syncOrderIdToSupabase(sh, headers, oid, _table); }
    }
    /* ⭐ v1.25 #20: แอดมินล้าง/แก้ค่าในช่อง orderId เอง → ค่าใหม่ว่าง/เปลี่ยน แถวเดิมใน Supabase เลยค้างเป็น "ออเดอร์ผี"
       e.oldValue มีเฉพาะตอนแก้ทีละช่อง (ล้างหลายช่องพร้อมกันไม่มี) → เก็บได้เท่าที่ทำได้
       ⚠️ การ "ลบทั้งแถว" ไม่ยิง onEdit เลย (เป็น onChange) → ยังต้องแก้ในชีทด้วยการล้างค่าแทนการลบแถว */
    if (e.oldValue !== undefined && nRows === 1 && e.range.getNumColumns() === 1 && (e.range.getColumn()-1) === oidCol) {
      var _oldOid = String(e.oldValue).trim();
      if (_oldOid && !seen[_oldOid]) { seen[_oldOid]=1; syncOrderIdToSupabase(sh, headers, _oldOid, _table); }
    }
  } catch (err) { /* เงียบ — กัน trigger ล้ม */ }
}

// อ่านทุกแถวของ orderId จากชีท → มิเรอร์ลง Supabase 1:1 (ลบทุกแถว orderId นี้ + insert ชุดล่าสุดจากชีท)
/* 🔐 v1.77 — mirror ต้องวิ่งทีละตัว
   ตัวนี้เป็น delete-then-insert ซึ่ง "ไม่ปลอดภัยเมื่อวิ่งซ้อน": ถ้า 2 คำขอของบิลเดียวกันมาพร้อมกัน
   ทั้งคู่จะอ่านของเดิมได้ว่าง -> ลบ 0 แถว -> insert คนละรอบ = แถวเบิ้ล 2 เท่า
   (เคสจริง 20/08 วัดคู้ ORD1787197900840 : ชีท 109 แถว -> Supabase 218 แถว ยอดเงินเบิ้ล) */
function syncOrderIdToSupabase(sh, headers, orderId, table) {
  var _lk = null;
  /* 🚦 v1.90: mirror ใช้ "คิวของตัวเอง" (DocumentLock) — เดิมแชร์ ScriptLock ตัวเดียวกับการเขียนชีท
     ชั่วโมงเร่ง mirror บิลใหญ่ถือคิวทีละหลายสิบวิ → การเขียนชีทรอ 45 วิไม่ไหว โดนปัด busy รัว
     (เคสจริง 27/08 เช้า เด้ง 4 บิลใน 20 นาที) · mirror-ชน-mirror ยังกันเหมือนเดิม (delete+insert เบิ้ล)
     mirror-ชน-เขียนชีท = อย่างมาก mirror เห็นภาพเก่าแวบเดียว ซึ่ง sync/verify รอบถัดไปแก้เองอยู่แล้ว */
  /* v1.95: mirror ใช้ DocumentLock (ผลตรวจ action=lockDiag 27/08 ค่ำ: user/document/script ใช้ได้ครบ ไม่มีตัวไหน null)
     ต้องเป็นล็อกระดับ "เอกสาร" เพื่อการันตีว่า mirror บิลเดียวกันไม่วิ่งซ้อน (delete+insert = แถวเบิ้ลถ้าซ้อน)
     ไม่ใช้ UserLock กับ mirror เพราะถ้าวันหน้าเปลี่ยน deploy เป็น "รันในนามผู้ใช้ที่เรียก" UserLock จะแยกกันคนละคน = ไม่กันซ้อน */
  try { _lk = LockService.getDocumentLock(); } catch(_eD){ _lk = null; }
  if (!_lk) _lk = _bgLock_();
  try { if (_lk && !_lk.tryLock(45000)) { _lk = null; Logger.log('[supaSync] รอคิวไม่ทัน ข้ามรอบนี้ · บิล '+orderId); return; } } catch(_eL){ _lk = null; }
  try { return _syncOrderIdToSupabase_(sh, headers, orderId, table); }
  finally { if (_lk) { try{ _lk.releaseLock(); }catch(_e2){} } }
}
function _syncOrderIdToSupabase_(sh, headers, orderId, table) {
  if (!SUPABASE_URL || SUPABASE_URL.indexOf('PASTE')>=0 || !SUPABASE_KEY || SUPABASE_KEY.indexOf('PASTE')>=0) return;
  if (!orderId) return;
  table = table || 'roo_sales';
  if (!headers) headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];   // เรียกจาก handleOrder ไม่ได้ส่ง headers มา
  var last = sh.getLastRow(); if (last < 2) return;
  // คอลัมน์ที่ส่งขึ้น Supabase = ชื่อหัวชีท (ตรงกับชื่อคอลัมน์ในตาราง roo_sales หัวไทย)
  var COLS = ['วัน','เวลา','email','ชื่อ-สกุล','รหัสเซลล์','คลัง','ชื่อร้าน','รหัสร้าน','รูปแบบ','Barcode','ชื่อสินค้า','ยกเลิก','จำนวน','หน่วย','ราคา','ยอดเงินรวม','orderId','หมายเหตุ','คลังส่ง','วันกำหนดส่ง','สถานะอนุมัติ','ผู้อนุมัติ','เวลาอนุมัติ','เหตุผลที่ขอ','ส่วนต่างราคา','ราคาแนะนำ','ราคาขอขาย','โปรที่ใช้','lineId','ข้อมูลไม่ครบ','billId','สถานะจัด','แอดมินจัด','วันสั่งจัด','เวลาสั่งจัด','รูปแบบการจัดส่ง'];
  var NUM = {'จำนวน':1,'ราคา':1,'ยอดเงินรวม':1,'ส่วนต่างราคา':1,'ราคาแนะนำ':1,'ราคาขอขาย':1};
  var DATEC = {'วัน':1,'วันสั่งจัด':1};   // v1.36: ถอด 'วันกำหนดส่ง' ออก — ตอนนี้เก็บ "กลุ่มบิล 1-4" ไม่ใช่วันที่
  var TIMEC = {'เวลา':1,'เวลาอนุมัติ':1,'เวลาสั่งจัด':1};
  function ci(name){ for (var i=0;i<headers.length;i++){ if (normHead(headers[i])===normHead(name)) return i; } return -1; }
  var idx = {}; COLS.forEach(function(n){ idx[n]=ci(n); });
  var oidC = idx['orderId']; if (oidC < 0) return;
  function toISO(v){ if (v instanceof Date) return Utilities.formatDate(v,'Asia/Bangkok','yyyy-MM-dd'); var s=String(v||''); var m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/); return m ? (m[3]+'-'+('0'+m[2]).slice(-2)+'-'+('0'+m[1]).slice(-2)) : (s||null); }
  function cell(name, v){
    if (NUM[name]) { var s=String(v==null?'':v).replace(/,/g,'').trim(); if(s==='')return null; var n=Number(s); return isNaN(n)?null:n; }
    if (DATEC[name]) return (v==null||String(v)==='') ? null : toISO(v);
    if (TIMEC[name]) { var s=hhmm_(v); return s===''?null:s; }   // v1.24: เวลาครบหลักเสมอ
    if (v instanceof Date) return Utilities.formatDate(v,'Asia/Bangkok','dd/MM/yyyy');
    var s=String(v==null?'':v); return s===''?null:s;
  }
  var _oid = String(orderId).trim();
  function rowObj(r){
    var obj = {};
    COLS.forEach(function(name){ var c=idx[name]; obj[name] = cell(name, (c>=0)?r[c]:''); });
    obj['orderId'] = _oid;
    return obj;   /* ⭐ v1.25 #18: เก็บ "ทุกแถว" ของบิลนี้ รวมแถวที่สถานะว่าง
                     เดิมข้ามแถวสถานะว่าง แต่ DELETE ลบทุกแถวของ orderId → แถวนั้นหายจาก Supabase ถาวร */
  }
  /* ⚡ v1.25 #21: อ่านเฉพาะแถวของ orderId นี้ด้วย TextFinder (เดิม getValues ทั้งชีททุกครั้งที่ตะกร้าขยับ
     = หมื่นแถว × 36 คอลัมน์ ต่อ 1 การกด → execution ยืด ชนลิมิต 30 ตัวพร้อมกันช่วงเช้า) */
  var rows = [], rowNo = [], rws = [];   // v1.32: rowNo[i] = เลขแถวในชีทของ rows[i] (ไว้เขียนสถานะจัดกลับลงชีท)
  var finds = sh.createTextFinder(_oid).matchEntireCell(true).findAll();
  for (var fi=0; fi<finds.length; fi++){ var fc=finds[fi]; if (fc.getColumn()-1===oidC && fc.getRow()>=2) rws.push(fc.getRow()); }
  if (rws.length){
    var minR=rws[0], maxR=rws[0];
    for (var q=1;q<rws.length;q++){ if(rws[q]<minR)minR=rws[q]; if(rws[q]>maxR)maxR=rws[q]; }
    var block = sh.getRange(minR, 1, maxR-minR+1, headers.length).getValues();
    for (var bi=0; bi<block.length; bi++){ if (String(block[bi][oidC]||'').trim()===_oid){ rows.push(rowObj(block[bi])); rowNo.push(minR+bi); } }
  } else {
    // TextFinder ไม่เจอสักแถว (เช่นเซลล์มีช่องว่างปน) → สแกนทั้งชีทยืนยันก่อน
    // ⚠️ สำคัญ: ถ้าไม่ยืนยันแล้วเดินหน้า DELETE เลย = ลบออเดอร์ทิ้งจาก Supabase ทั้งที่ชีทยังมี
    var all = sh.getRange(2, 1, last-1, headers.length).getValues();
    for (var ai=0; ai<all.length; ai++){ if (String(all[ai][oidC]||'').trim()===_oid){ rows.push(rowObj(all[ai])); rowNo.push(2+ai); } }
  }

  var base = SUPABASE_URL + '/rest/v1/' + table;
  var H = { apikey:SUPABASE_KEY, Authorization:'Bearer '+SUPABASE_KEY };
  var HW = { apikey:SUPABASE_KEY, Authorization:'Bearer '+SUPABASE_KEY, Prefer:'return=minimal' };

  // อ่านของเดิมไว้ใช้ 2 อย่าง: (1) คงค่าที่ Pre-order-picker มาร์ค (2) กู้คืนถ้า insert ล้ม
  var prev = [];
  try {
    /* ⭐ v1.45: ใส่ limit ชัดเจน — ไม่ระบุ PostgREST คืนสูงสุด 1000 แถวเงียบ ๆ
       บิลที่โตเกิน 1000 แถวจะมองไม่เห็นของเดิมครบ → ลบไม่หมด/เบิ้ลซ้ำ */
    var pg = UrlFetchApp.fetch(base + '?orderId=eq.' + encodeURIComponent(_oid) + '&limit=5000', { method:'get', headers:H, muteHttpExceptions:true });
    if (pg.getResponseCode()===200) prev = JSON.parse(pg.getContentText()||'[]');
  } catch(_eP){}
  // ⭐ v1.21: กัน re-mirror ทับ "สถานะจัด/แอดมินจัด/วันสั่งจัด/เวลาสั่งจัด" ที่ picker เขียนลง Supabase (แต่ไม่ได้เขียนลงชีท)
  var _PICK = ['สถานะจัด','แอดมินจัด','วันสั่งจัด','เวลาสั่งจัด'];
  /* ⭐ v1.28: คืนค่าที่ Pre-order Picker มาร์คไว้ "แยกตาม billId" (เดิมยึดทั้ง orderId)
     เดิม: บิลรอบใหม่ (ORD...-2) ได้สแตมป์ "นำเข้าแล้ว" ของรอบก่อน (-1) ติดมาด้วย ทั้งที่แอดมินไม่เคยกด
     → ตรงกับอาการที่ Picker ต้องเขียน stripStalePick มาล้างปลายทาง · ตอนนี้แก้ที่ต้นทางแล้ว */
  /* ⭐ v1.31: จับคู่ "รายบรรทัด" ไม่ใช่ทั้งบิล
     เดิม: เจอแถวไหนของบิลนี้ที่ "จัดแล้ว" → เอาสแตมป์ไปแปะทุกบรรทัดของบิล
     → บรรทัดที่แอดมินตัดออกตอนจัดของ (ของไม่พอ/ไม่ได้จัด) ก็ถูกมาร์คว่าจัดแล้วไปด้วย = ของหาย ไม่มีใครตามต่อ
     ตอนนี้คืนเฉพาะบรรทัดที่ billId + บาร์โค้ด + รูปแบบ + หน่วย ตรงกันเป๊ะ */
  function _pkLine(o){
    return String(o['billId']||'').trim() + '#' +
           String(o['Barcode']||'').trim() + '|' +
           (String(o['รูปแบบ']||'').trim()==='แถม' ? 'แถม' : 'ขาย') + '|' +
           String(o['หน่วย']||'').trim();
  }
  /* 🔐 v1.32: แถวที่ "จัดแล้ว" = ล็อกถาวร
     - ไม่ลบออกจาก Supabase และไม่ insert ทับ (ปล่อยแถวเดิมไว้เฉย ๆ id ไม่เปลี่ยน → picker มาร์คทับได้ติด)
     - คืนค่า "สถานะจัด/แอดมินจัด/วันสั่งจัด/เวลาสั่งจัด" กลับไป **เขียนลงชีท** ให้แถวที่ตรงกัน
       (เดิมค่าพวกนี้อยู่แต่ใน Supabase คนเปิดชีทไม่เห็นว่าจัดไปแล้ว)
     ผู้ใช้สั่ง: "ถ้าเคยลงไปแล้วว่าจัดแล้ว แล้วไม่มีการคืนค่า ก็ไม่ต้องไปยุ่งกับออเดอร์" */
  var _lockedLine = {}, _lockedIds = {};   /* v1.87: เก็บเป็น "ลิสต์" ต่อคีย์ ไม่ใช่แถวเดียว */
  for (var _pi=0; _pi<prev.length; _pi++){
    var _pv = prev[_pi];
    if (String(_pv['สถานะจัด']||'').indexOf('จัดแล้ว') < 0) continue;
    var _pk2 = _pkLine(_pv);
    (_lockedLine[_pk2] || (_lockedLine[_pk2] = [])).push(_pv);
    if (_pv['id'] != null) _lockedIds[String(_pv['id'])] = 1;
  }
  /* ⭐ v1.87: จับคู่ล็อก "หนึ่งต่อหนึ่ง" — แถวล็อก 1 แถวกินแถวชีทได้แถวเดียว
     เดิมตัดแถวชีท "ทุกแถว" ที่คีย์ (บาร์โค้ด|รูปแบบ|หน่วย) ตรงกับแถวจัดแล้ว
     → ลูกค้า "สั่งของตัวเดิมเพิ่ม" หลังแอดมินจัดรอบแรก = แถวสั่งเพิ่มโดนข้าม ไม่เข้า Supabase/ใบจัดตลอดกาล
     (เคสจริง ป้าแอน ORD1787141104611: กุญแจใจม่วง 8x16 จัดแล้ว 2 แพ็ค + สั่งเพิ่ม 4 แพ็ค — 4 แพ็คหายจากใบจัด)
     จับคู่เอาแถวที่ "จำนวน" ตรงก่อน (แถวสั่งเพิ่มจำนวนต่าง จะไม่โดนจับผิดตัว) เหลือค่อยไล่ตามลำดับ
     เขียนสถานะจัดกลับลงชีทเฉพาะแถวที่จับคู่ได้ (เฉพาะช่องที่ยังว่าง — ไม่ทับของที่แอดมินพิมพ์เอง) */
  var _numS = function(v){ var n = Number(v); return isNaN(n) ? String(v == null ? '' : v).trim() : String(n); };
  var _byKey = {}, _lockSkip = {};   // _lockSkip[index แถวชีท] = มีตัวจัดแล้วคุมอยู่ → ไม่ insert ซ้ำ
  rows.forEach(function(o, i){ var _k = _pkLine(o); (_byKey[_k] || (_byKey[_k] = [])).push(i); });
  var _wb = {};   // _wb[คอลัมน์] = { เลขแถว : ค่า }
  var _idFix = [];   /* 🪪 v2.35: แถวที่ล็อก "จัดแล้ว" — เก็บไว้ patch ช่องตัวตนทีหลัง */
  Object.keys(_lockedLine).forEach(function(_k){
    var _locks = _lockedLine[_k], _cand = _byKey[_k] || [];
    _locks.forEach(function(_s){
      /* 📅 v2.36: แถวชีทที่ "คีย์หลังวันที่จัด" เป็นคนละรอบแน่นอน — ห้ามให้ล็อกเก่าจับ
         เคสจริง ORD1786931596990: รอบ 17/08 นำเข้าแล้ว 18/08 แล้วถูกเก็บถาวรออกจากชีท · ลูกค้าสั่งรอบใหม่ 14/09 ได้ billId -1 ซ้ำ
         → ล็อกเก่าจับแถวใหม่ 4 แถว = ชีทติดสแตมป์ 18/08 + แถวไม่เข้า Supabase → Picker ไม่เห็น ของหาย ฿4,406 */
      var _pd = String(_s['วันสั่งจัด'] || '').slice(0, 10);
      /* 🕐 v2.37: วันเดียวกันต้องเทียบเวลาด้วย — แถวที่คีย์ "หลังเวลาจัด" เป็นแถวที่จัดไปแล้วไม่ได้
         (แถวอนุมัติไม่ถูกประทับวัน/เวลาใหม่อีก · กันรอบบิลซ้ำแล้วลูกค้าสั่งใหม่วันเดียวกับที่แอดมินจัด) */
      var _pt = hhmm_(_s['เวลาสั่งจัด']);
      var _okRow = function(i){
        if (!_pd) return true;
        var _kd = String(rows[i]['วัน'] || '').slice(0, 10);
        if (!_kd || _kd < _pd) return true;
        if (_kd > _pd) return false;
        var _kt = String(rows[i]['เวลา'] || '');
        return !(/^\d{2}\.\d{2}$/.test(_pt) && /^\d{2}\.\d{2}$/.test(_kt) && _kt > _pt);
      };
      var _iRow = -1;
      for (var _x = 0; _x < _cand.length; _x++){
        var _i2 = _cand[_x];
        if (!_lockSkip[_i2] && _okRow(_i2) && _numS(rows[_i2]['จำนวน']) === _numS(_s['จำนวน'])) { _iRow = _i2; break; }
      }
      if (_iRow < 0) for (var _y = 0; _y < _cand.length; _y++){ if (!_lockSkip[_cand[_y]] && _okRow(_cand[_y])) { _iRow = _cand[_y]; break; } }
      if (_iRow < 0) return;      // ชีทไม่เหลือแถวให้จับคู่ (แถวถูกลบไปแล้ว) — แถวล็อกยังอยู่ใน Supabase ตามเดิม
      _lockSkip[_iRow] = 1;
      var o = rows[_iRow];
      /* 🪪 v2.35 — แถวนี้ "จัดแล้ว" = ไม่ลบ ไม่ insert ทับ (กันสแตมป์ของ Picker หาย)
         ผลข้างเคียงที่เพิ่งเจอ 12/09: ช่อง ชื่อร้าน/ชื่อเซลล์/คลัง ค้างค่าเก่า **ถาวร**
         เพราะไม่มีทางไหนเขียนทับได้อีกเลย (ร้านส่ง 5 บิล 40 แถว ค้างมาตั้งแต่ ส.ค.)
         → patch เฉพาะช่องตัวตน ไม่แตะ จำนวน/ราคา/สถานะจัด = ใบจัดของไม่กระทบ */
      if (_s['id'] != null){
        var _pdt = {}, _pn = 0;   /* v2.37: เดิมชื่อ _pd ซ้ำกับวันสั่งจัดของ _okRow (var ตัวเดียวกันทั้งฟังก์ชัน) */
        SUPA_ID_COLS.forEach(function(f){
          var wv = _idNorm_(o[f]); if(wv === '') return;          // ชีทว่าง = ไม่แตะ (เติม/แก้เท่านั้น)
          if (_idNorm_(_s[f]) === wv) return;
          _pdt[f] = o[f]; _pn++;
        });
        if (_pn) _idFix.push({ id:String(_s['id']), d:_pdt });
      }
      _PICK.forEach(function(pk){
        if (o[pk] != null && o[pk] !== '') return;      // ชีทมีค่าอยู่แล้ว → ไม่แตะ
        var v = _s[pk]; if (v == null || v === '') return;
        o[pk] = v;
        var ci2 = idx[pk]; if (ci2 == null || ci2 < 0) return;
        (_wb[ci2] || (_wb[ci2] = {}))[rowNo[_iRow]] = v;
      });
    });
  });
  for (var _wc in _wb) {
    try {
      var _m = _wb[_wc], _lo=null, _hi=null;
      for (var _r in _m){ var _ri=Number(_r); if(_lo===null||_ri<_lo)_lo=_ri; if(_hi===null||_ri>_hi)_hi=_ri; }
      var _cur = sh.getRange(_lo, Number(_wc)+1, _hi-_lo+1, 1).getValues();
      for (var _x=_lo; _x<=_hi; _x++) if (_m.hasOwnProperty(_x)) _cur[_x-_lo][0] = _m[_x];
      sh.getRange(_lo, Number(_wc)+1, _cur.length, 1).setValues(_cur);
    } catch(_eW){ try{ Logger.log('[supaSync] เขียนสถานะจัดลงชีทไม่สำเร็จ: '+_eW); }catch(_){} }
  }
  /* 🪪 v2.35: ซ่อมช่องตัวตนของแถวที่ "จัดแล้ว" (รวมกลุ่มค่าเดียวกันยิงทีเดียว) */
  if (_idFix.length){
    try{
      var _gp = {};
      _idFix.forEach(function(x){ var k=JSON.stringify(x.d); (_gp[k]||(_gp[k]=[])).push(x.id); });
      Object.keys(_gp).forEach(function(k){ _supaPatchIds_(table, _gp[k], JSON.parse(k)); });
      Logger.log('[supaSync] ซ่อมช่องตัวตนแถวที่จัดแล้ว ' + _idFix.length + ' แถว · บิล ' + _oid);
    }catch(_eI){ Logger.log('[supaSync] patch ตัวตน: ' + _eI); }
  }

  /* 🪞 มิเรอร์ชีท 1:1 — ลบทุกแถวของ orderId นี้ แล้ว insert ชุดล่าสุดจากชีท (ชีท = แหล่งจริง)
     ⭐ v1.25 #17: เช็ค HTTP ทุกครั้ง — เดิม muteHttpExceptions แล้วไม่ดูผลเลย
        DELETE ผ่าน + INSERT ล้ม = ทั้งบิลหายจาก Supabase แบบเงียบสนิท (แดชบอร์ด/ใบจัดของมองไม่เห็น) */
  /* ⭐ v1.31: ต้องครอบ try — muteHttpExceptions กันได้แค่ "ตอบกลับมาเป็น error code"
     แต่ระดับ network (DNS/timeout/SSL) UrlFetchApp จะ "โยน exception" ออกมาเลย
     ถ้าโยนตอน INSERT หลัง DELETE ผ่านไปแล้ว = ทั้งบิลหายจาก Supabase เงียบ ๆ (ข้าม retry/กู้คืน/แจ้งเตือน) */
  /* 🔐 v1.32: ลบเฉพาะแถวที่ "ยังไม่จัด" — แถวที่จัดแล้วปล่อยไว้ ไม่แตะเลย
     ลบด้วย id ตรง ๆ (แม่นกว่าใส่ filter สถานะจัดใน URL และไม่ต้องกังวลเรื่อง encode ภาษาไทย) */
  var _delIds = [];
  for (var _di=0; _di<prev.length; _di++){
    var _pid = prev[_di]['id'];
    if (_pid == null) continue;
    if (_lockedIds[String(_pid)]) continue;            // จัดแล้ว = ข้าม ไม่ลบ
    _delIds.push(String(_pid));
  }
  /* ⭐ v1.45: ลบ "ทีละก้อน" — UrlFetchApp ยิง URL ได้ยาวจำกัด (~2KB)
     เดิมยัด id ทั้งบิลใน URL เดียว · บิลใหญ่ 373 แถว = URL ~2.7KB → โยน exception ทุกครั้ง
     ผลคือบิลนั้น "ซ่อมไม่ได้เลย" แถวเบิ้ลค้างถาวร + เตือนรัว (เคสจริง ORD1786182088151) */
  for (var _c0 = 0; _c0 < _delIds.length; _c0 += 120) {
    var _part = _delIds.slice(_c0, _c0 + 120);
    var dc = 0, delBody = '';
    /* 🔁 v2.37: DELETE ด้วย id ยิงซ้ำได้ปลอดภัย (id ที่ลบไปแล้ว = ไม่มีผล) → Supabase สะดุด (504/timeout) ลองใหม่ 3 ครั้ง
       ยอมแพ้ = ไม่ insert (กันเบิ้ล) + ไม่เด้ง Discord จากตรงนี้แล้ว — ด่านตรวจรายบรรทัด (หลังยืนยัน/ตัวเฝ้ายาม 15 นาที)
       เด้งเฉพาะบิลที่ใบจัดขาดจริงพร้อมชื่อสินค้า · เคสจริง 14/09 11:45 ต้นหอมเตี๋ยว: DELETE 504 ตอนลูกค้ายังกดตะกร้า
       เด้ง "Supabase mirror ล้ม" ทั้งที่รอบกดยืนยันซิงก์ทับทั้งบิลอยู่แล้ว (ไม่ใช่ตัวทำให้ข้าวหาย) */
    for (var _dt = 0; _dt < 3; _dt++) {
      if (_dt > 0) Utilities.sleep(800 * _dt);
      try {
        var del = UrlFetchApp.fetch(base + '?id=in.(' + _part.join(',') + ')', { method:'delete', headers:HW, muteHttpExceptions:true });
        dc = del.getResponseCode(); delBody = del.getContentText();
      } catch (eDel) { dc = 0; delBody = String(eDel); }
      if (dc >= 200 && dc < 300) break;
    }
    if (dc < 200 || dc >= 300) {
      Logger.log('[supaSync] ❌ DELETE ไม่ผ่าน 3 ครั้ง HTTP ' + dc + ' · ' + table + ' · บิล ' + _oid + ' (ก้อนที่ ' + (Math.floor(_c0/120)+1) + ') · ' + String(delBody).slice(0, 200));
      return;   // ไม่รู้ว่าลบไปหรือยัง → ห้าม insert ต่อ (กันแถวเบิ้ล) · ด่านตรวจรายบรรทัด/ตัวเฝ้ายามซ่อมต่อ
    }
  }
  // insert เฉพาะแถวที่ยังไม่ถูกล็อก (แถวที่จัดแล้วยังอยู่ใน Supabase ครบ ไม่ต้องใส่ซ้ำ)
  // v1.87: ตัดตาม "การจับคู่รายแถว" ไม่ใช่ทั้งคีย์ — แถวสั่งเพิ่มที่คีย์ชนกับแถวจัดแล้วยังต้องเข้า
  rows = rows.filter(function(o, i){ return !_lockSkip[i]; });
  if (!rows.length) return;   // ไม่มีอะไรต้องเขียนเพิ่ม (ทั้งบิลจัดแล้ว หรือชีทไม่มีแถวของบิลนี้)
  /* 🥇 v1.83 — เรียงก่อน insert: คีย์ชนกัน (Barcode|รูปแบบ|หน่วย) ให้แถว "อนุมัติ" ขึ้นก่อนเสมอ
     ฝั่ง DB มีตัวกันแถวซ้ำ (ติดตั้งช่วงแก้แถวเบิ้ล ~20/08) ปัดแถวหลังที่คีย์ชนทิ้งเงียบ ๆ (id ถูกเผา แถวไม่เข้า)
     เคสจริง 22/08 บุ๋มกะทิสด ORD1787226263671: ลูกค้าลบแป้งมัน 1กก (ไม่อนุมัติ, อยู่บนในชีท) แล้วสั่งใหม่ (อนุมัติ 10 มัด, ต่อท้าย)
     -> แถวอนุมัติโดนปัดทุกรอบ sync = Supabase/ใบจัดขาด ฿6,300 · เรียงให้อนุมัติชนะ = ตัวที่เสี่ยงโดนปัดเป็นประวัติแถวลบแทน (ไม่ใช้ทำใบจัด/ยอด)
     ⚠️ ห้ามย้าย sort ขึ้นไปก่อนบล็อกเขียนสถานะจัดกลับชีท (ใช้ rows[i] คู่ rowNo[i] ตาม index เดิม) */
  var _stRank = { 'อนุมัติ':0, 'รออนุมัติ':1 };
  rows.sort(function(a, b){
    var ka = String(a['Barcode']||'') + '|' + String(a['รูปแบบ']||'') + '|' + String(a['หน่วย']||'');
    var kb = String(b['Barcode']||'') + '|' + String(b['รูปแบบ']||'') + '|' + String(b['หน่วย']||'');
    if (ka !== kb) return ka < kb ? -1 : 1;
    var ra = _stRank[String(a['สถานะอนุมัติ']||'').trim()], rb = _stRank[String(b['สถานะอนุมัติ']||'').trim()];
    return (ra === undefined ? 9 : ra) - (rb === undefined ? 9 : rb);
  });

  var okIns = false, code = 0, body = '';
  for (var a=0; a<3 && !okIns; a++) {
    if (a > 0) {
      Utilities.sleep(700 * a);   // Supabase/เน็ตสะดุดชั่วคราว → ลองใหม่
      /* ⭐ v1.41: ต้อง "ลบทิ้งก่อน" ทุกครั้งที่ยิงซ้ำ
         รอบก่อนอาจเข้า Supabase ไปแล้วจริง แต่คำตอบหายกลางทาง (timeout) → เรานับว่าล้ม
         ถ้ายิงซ้ำเฉย ๆ = แถวเบิ้ล (เจอจริง บิลเดียว ชีท 221 แถว → Supabase 373 แถว)
         ลบไม่สำเร็จ = ข้ามรอบนี้ไปเลย ดีกว่าเสี่ยงเบิ้ลเพิ่ม */
      /* 🔐 v2.37: ลบเฉพาะแถวที่ "ยังไม่จัด" — เดิม DELETE ?orderId=eq ทั้งบิล = ลบแถวที่ Picker มาร์คจัดแล้วทิ้งด้วย
         แล้ว insert กลับแค่แถวที่ไม่ล็อก → สแตมป์จัดแล้วหาย · แถวรอบที่ archive ไปแล้วหายจาก Supabase ถาวร */
      try {
        var _rc = _supaDelUnlocked_(base, H, HW, _oid, _lockedIds);
        if (_rc !== true) { code = 0; body = 'retry-delete ' + _rc; continue; }
      } catch (eRd) { code = 0; body = 'retry-delete throw: ' + String(eRd); continue; }
    }
    try {
      var ins = UrlFetchApp.fetch(base, { method:'post', contentType:'application/json', headers:HW, payload: JSON.stringify(rows), muteHttpExceptions:true });
      code = ins.getResponseCode(); body = ins.getContentText();
    } catch (eIns) {   // ⭐ v1.31: network throw = ถือว่ารอบนี้ล้ม แล้ววนไป retry ต่อ (เดิมหลุดออกจากฟังก์ชันทันที = บิลหาย)
      code = 0; body = String(eIns);
    }
    okIns = (code >= 200 && code < 300);
  }
  /* v1.77: insert ผ่านแล้ว ตรวจซ้ำอีกชั้น - 1 รหัสบรรทัดต้องมีแถวเดียว (ซ่อมตัวเองแม้ล็อกหลุด) */
  if (okIns) { try{ _supaDedupOrder_(base, H, HW, _oid); }catch(_eD){} }
  if (!okIns) {
    // กู้คืนของเดิมกลับ ดีกว่าปล่อยให้บิลหายไปเฉยๆ (ชีทยังเป็นแหล่งจริง — sync รอบหน้าจะทับให้ถูกเอง)
    var restored = 0;
    /* v2.37: แถวจัดแล้วไม่เคยถูกลบ → ห้ามใส่กลับ (เดิมใส่ prev ทั้งก้อน = แถวจัดแล้วเบิ้ล) */
    var back = prev.filter(function(o){ return !_lockedIds[String(o['id'])]; })
                   .map(function(o){ var c={}; for (var k in o) if (k !== 'id') c[k]=o[k]; return c; });
    if (back.length) {
      try {
        var rb = UrlFetchApp.fetch(base, { method:'post', contentType:'application/json', headers:HW, payload: JSON.stringify(back), muteHttpExceptions:true });
        if (rb.getResponseCode()>=200 && rb.getResponseCode()<300) restored = back.length;
      } catch(_eR){}
    }
    /* v2.37: ไม่เด้ง Discord จากตรงนี้ — ถ้าใบจัดขาดจริง ด่านตรวจรายบรรทัดจะเด้งพร้อมชื่อสินค้า */
    Logger.log('[supaSync] ❌ INSERT ล้ม HTTP ' + code + ' · ' + table + ' · บิล ' + _oid + ' (' + rows.length + ' แถว) · กู้คืนของเดิม ' + restored + ' แถว · ' + String(body).slice(0, 300));
  }
}

/* ⭐ v1.25 — แจ้งเตือนเมื่อมิเรอร์ Supabase ล้ม (เดิมล้มเงียบสนิท ไม่มีใครรู้จนกว่าจะมีคนทัก)
   เข้า Logger เสมอ + เด้ง Discord ห้องออเดอร์ (จำกัด 10 นาที/ครั้ง กันสแปมตอนล่มยาว) */
/* 🩹 v1.77 — ตรวจซ้ำหลัง insert: 1 รหัสบรรทัด (lineId) ต้องมีแถวเดียว
   ถ้าเจอซ้ำ (ล็อกหลุด / คำขอเก่าที่ค้างมา) ลบตัวเกินทิ้งทันที เก็บ id น้อยสุดไว้
   แถวที่ picker มาร์ค "จัดแล้ว" จะถูกเก็บไว้ก่อนเสมอ */
/* 🔑 v1.88 — "เบิ้ลจริง" ต้องเนื้อหาซ้ำเป๊ะด้วย ไม่ใช่แค่ lineId ตรงกัน
   lineId ในชีทมินต์ซ้ำได้จริง (เจอ 9 บิล): สั่งเพิ่มบิลเก่าที่แถวเดิมอยู่นอกหน้าต่างอ่าน → นับเลขเริ่ม 1 ใหม่ ·
   ยืนยัน/เขียนตะกร้าชนกัน → ออกเลขทับกัน · เคสจริง ป้าแอน ORD1787141104611-006:
   จัดแล้ว 2 แพ็ค + สั่งเพิ่ม 4 แพ็ค = คนละแถวจริงแต่ lineId เดียวกัน → ตัวล้างเดิมลบแถวสั่งเพิ่มทิ้งทุกรอบ sync
   (ตัวนี้แหละคือ "ตัวกันแถวซ้ำฝั่ง DB" ที่เข้าใจผิดกันมาตลอด — ไม่เคยมี trigger ใน Supabase) */
function _lineContentKey_(r){
  return String(r['Barcode']||'') + '|' + String(r['รูปแบบ']||'') + '|' + String(r['หน่วย']||'') + '|' +
         String(r['จำนวน'] == null ? '' : r['จำนวน']) + '|' + String(r['เวลา']||'') + '|' + String(r['สถานะอนุมัติ']||'');
}
var _LINE_DEDUP_SEL = 'id,orderId,lineId,Barcode,' +
  ['รูปแบบ','หน่วย','จำนวน','เวลา','สถานะอนุมัติ','สถานะจัด'].map(function(c){ return '%22' + encodeURIComponent(c) + '%22'; }).join(',');
function _supaDedupOrder_(base, H, HW, oid){
  try{
    var r = UrlFetchApp.fetch(base + '?orderId=eq.' + encodeURIComponent(oid) + '&select=' + _LINE_DEDUP_SEL + '&limit=5000',
                              { method:'get', headers:H, muteHttpExceptions:true });
    if (r.getResponseCode() !== 200) return 0;
    var rows = JSON.parse(r.getContentText()||'[]');
    var by = {}, extra = [];
    for (var i=0;i<rows.length;i++){
      var lid = String(rows[i]['lineId']||'');
      if (!/^ORD\d+-\d+$/.test(lid)) continue;          /* แถวเก่าที่ lineId เป็น uid = ไม่ใช่รหัสบรรทัด ห้ามแตะ */
      var gk = lid + '\u0001' + _lineContentKey_(rows[i]);   /* v1.88: lineId + เนื้อหา ต้องซ้ำทั้งคู่ถึงเป็นเบิ้ล */
      (by[gk] || (by[gk]=[])).push(rows[i]);
    }
    for (var k in by){
      var g = by[k]; if (g.length < 2) continue;
      var keep = null;
      for (var j=0;j<g.length;j++) if (String(g[j]['สถานะจัด']||'').trim()) { keep = g[j]; break; }
      if (!keep){ keep = g[0]; for (var j2=1;j2<g.length;j2++) if (Number(g[j2].id) < Number(keep.id)) keep = g[j2]; }
      for (var j3=0;j3<g.length;j3++) if (g[j3].id !== keep.id) extra.push(g[j3].id);
    }
    if (!extra.length) return 0;
    for (var c=0;c<extra.length;c+=120){
      var part = extra.slice(c, c+120);
      UrlFetchApp.fetch(base + '?id=in.(' + part.join(',') + ')', { method:'delete', headers:HW, muteHttpExceptions:true });
    }
    Logger.log('[supaSync] 🩹 ลบแถวเบิ้ล ' + extra.length + ' แถว · บิล ' + oid);
    return extra.length;
  }catch(e){ Logger.log('[supaDedup] '+e); return 0; }
}
/* 🚦 v1.94 — คิวของ "งานเบื้องหลัง" ต้องแยกจากคิวเขียนออเดอร์เด็ดขาด
   บทเรียน 27/08 กลางคืน: 3 ทุ่มไม่มีใครสั่งพร้อมกัน แต่ยังเด้ง "คิวเขียนชีทแน่น"
   เพราะงานเบื้องหลังจับ ScriptLock ตัวเดียวกับการเขียนออเดอร์:
     · syncFollowerShops (ทริกเกอร์ทุก 10 นาที) — สแกน/เขียนชีทผู้ติดตามทั้งแท็บ
     · onFollow_/onUnfollow_/onInteract_ — ลูกค้าทักไลน์ OA ทีนึง จับล็อก 15 วิ
     · handleSuggest, mirror Supabase
   ⚠️ v1.90 เคยย้าย mirror ไป DocumentLock แต่สคริปต์นี้เป็นแบบ "ยืนเดี่ยว" (ไม่ผูกกับชีท)
      -> getDocumentLock() คืน null -> ตกกลับมาใช้ ScriptLock เหมือนเดิม = ไม่ได้แยกจริง
   ตอนนี้ใช้ getUserLock() (คนละตัวกับ ScriptLock · ทุก execution รันในนามเจ้าของสคริปต์เดียวกัน
   จึงยังกันงานเบื้องหลังชนกันเองได้ครบ) */
function _bgLock_(){
  try { var u = LockService.getUserLock(); if (u) return u; } catch(e){}
  try { var d = LockService.getDocumentLock(); if (d) return d; } catch(e){}
  try { return LockService.getScriptLock(); } catch(e){ return null; }
}
function _lockDiag_(){
  function chk(f){ try { var l = f(); if (!l) return 'null'; var got = l.tryLock(1); if (got) { try{ l.releaseLock(); }catch(e){} return 'ok(ว่าง)'; } return 'ok(ไม่ว่าง)'; } catch(e){ return 'error: ' + e; } }
  return { user: chk(function(){ return LockService.getUserLock(); }),
           document: chk(function(){ return LockService.getDocumentLock(); }),
           script: chk(function(){ return LockService.getScriptLock(); }), ver: 'v2.20-supa' };
}

/* ═══ 💛 v2.18 — "สินค้าที่ลูกค้ากดสนใจ" (แอป v4.56) ═══
   ร้านคลัง W1/W2/W3 เห็นของคลัง C4 แบบกดสนใจได้ (ยังสั่งไม่ได้) → เก็บไว้ให้จัดซื้อตัดสินใจโอนของ
   2 แท็บ:
     "สินค้าสนใจ"      = ของดิบ 1 แถว/ร้าน/สินค้า · กดซ้ำ = อัปเดตแถวเดิม (ชีทไม่โต)
     "สรุปสินค้าสนใจ"  = รวมรายสินค้า (กี่ร้าน · รวมกี่ลัง) — เปิดแท็บเดียวตัดสินใจได้
   🔒 ใช้ _bgLock_ ไม่แตะ ScriptLock (คิวเขียนออเดอร์) · ล็อกไม่ว่าง = ข้าม
   ⚠️ เบอร์/บาร์โค้ดเขียนเป็นข้อความเสมอ (_pingTxt_) ไม่งั้น 0 นำหน้าหาย แล้วจับแถวเดิมไม่เจอ (บทเรียน v2.11/v2.15) */
var INT_SHEET_NAME = 'สินค้าสนใจ';
var INT_SUM_NAME   = 'สรุปสินค้าสนใจ';
var INT_HEAD = ['วันที่กดล่าสุด','ชื่อร้าน','รหัสร้าน','เบอร์โทร','คลังร้าน','เซลล์ผู้ดูแล','บาร์โค้ด','ชื่อสินค้า','ยี่ห้อ','หมวด',
                'ราคา/ลัง','อยากได้ (ลัง)','คลังที่มีของ','สต๊อกคลังนั้น','ขายเฉลี่ย 60 วัน','กดครั้งแรก','กดกี่ครั้ง','สถานะ','ผู้ตรวจ','หมายเหตุ'];
var INT_SUM_HEAD = ['ชื่อสินค้า','ยี่ห้อ','หมวด','ราคา/ลัง','ร้านที่สนใจ','รวมลังที่อยากได้','คลังปลายทาง','คลังที่มีของ','สต๊อกคงเหลือ','ขายเฉลี่ย 60 วัน','กดล่าสุด','สถานะรวม'];
var INT_STATUS = ['ใหม่','กำลังตรวจ','โอนของแล้ว','ไม่ทำ'];

/* ⚠️ v2.19 — ชีทที่ "ไม่มีแถวหัวคอลัมน์" ทำให้ตัวหาแถวเดิม (เริ่มอ่านแถว 2) มองไม่เห็นแถวแรก
   → กดซ้ำแล้วต่อแถวใหม่เรื่อย ๆ (เจอจริงตอนทดสอบ 04/09: แท็บสรุปได้ 2 แถวของสินค้าตัวเดียว)
   ตัวนี้ซ่อมให้เอง: ไม่มีหัว/หัวเพี้ยน = แทรกแถวหัวคืนโดยไม่ทับข้อมูลเดิม */
function _intFixHead_(sh, head){
  try {
    if (sh.getLastRow() >= 1) {
      var w = Math.min(head.length, Math.max(1, sh.getLastColumn()));
      var h = sh.getRange(1,1,1,w).getValues()[0].map(function(x){ return String(x).trim(); });
      if (h[0] === head[0]) return;          // หัวถูกอยู่แล้ว
      sh.insertRowBefore(1);
    }
    sh.getRange(1,1,1,head.length).setValues([head])
      .setFontWeight('bold').setBackground('#0d1b3e').setFontColor('#ffffff');
    sh.setFrozenRows(1);
  } catch(e) { try { Logger.log('[intFixHead] ' + e); } catch(_){} }
}

function ensureIntSheet_(ss){
  var sh = ss.getSheetByName(INT_SHEET_NAME);
  if (sh) { _intFixHead_(sh, INT_HEAD); return sh; }
  if (!sh) {
    sh = ss.insertSheet(INT_SHEET_NAME);
    sh.getRange(1,1,1,INT_HEAD.length).setValues([INT_HEAD])
      .setFontWeight('bold').setBackground('#0d1b3e').setFontColor('#ffffff');
    sh.setFrozenRows(1);
    var rows = sh.getMaxRows()-1;
    sh.getRange(2,3,rows,2).setNumberFormat('@');    // รหัสร้าน + เบอร์โทร
    sh.getRange(2,7,rows,1).setNumberFormat('@');    // บาร์โค้ด
    sh.setColumnWidth(2,210); sh.setColumnWidth(6,160); sh.setColumnWidth(8,290); sh.setColumnWidth(20,220);
    try {
      sh.getRange(2,18,rows,1).setDataValidation(
        SpreadsheetApp.newDataValidation().requireValueInList(INT_STATUS, true).setAllowInvalid(true).build());
    } catch(e){}
  }
  return sh;
}
/* 📊 v2.21 — dropdown ของคอลัมน์ "สถานะรวม" (คอลัมน์ที่ 12) ในแท็บสรุป
   ใช้ตัวเลือกชุดเดียวกับคอลัมน์ "สถานะ" ในแท็บรายละเอียด จะได้ไม่ต้องจำ 2 ชุด */
function _intSumDV_(sh, r1, n){
  try {
    var start = r1 || 2;
    var rows = n || Math.max(1, sh.getMaxRows() - start + 1);
    sh.getRange(start, 12, rows, 1).setDataValidation(
      SpreadsheetApp.newDataValidation().requireValueInList(INT_STATUS, true).setAllowInvalid(true).build());
  } catch(e){}
}
/* รวมสถานะของทุกร้านที่กดสินค้าตัวเดียวกัน → เหลือสถานะเดียวให้จัดซื้อดู
   ครบทุกร้าน 'โอนของแล้ว' = จบจริง · ครบทุกร้าน 'ไม่ทำ' = ตัดจบ
   มีร้านไหนเริ่มขยับแล้ว (กำลังตรวจ/โอนของแล้วบางร้าน) = 'กำลังตรวจ' · นอกนั้น = 'ใหม่' */
function _intRollStatus_(list){
  list = list || [];
  var n = list.length; if (!n) return 'ใหม่';
  var c = {};
  for (var i = 0; i < n; i++) { var s = String(list[i]||'').trim() || 'ใหม่'; c[s] = (c[s]||0) + 1; }
  if (c['โอนของแล้ว'] === n) return 'โอนของแล้ว';
  if (c['ไม่ทำ'] === n) return 'ไม่ทำ';
  if (c['กำลังตรวจ'] || c['โอนของแล้ว']) return 'กำลังตรวจ';
  return 'ใหม่';
}
function ensureIntSum_(ss){
  var sh = ss.getSheetByName(INT_SUM_NAME);
  if (sh) { _intFixHead_(sh, INT_SUM_HEAD); _intSumDV_(sh); return sh; }   /* v2.21: ชีทเก่าก็ได้ dropdown ด้วย */
  if (!sh) {
    sh = ss.insertSheet(INT_SUM_NAME);
    sh.getRange(1,1,1,INT_SUM_HEAD.length).setValues([INT_SUM_HEAD])
      .setFontWeight('bold').setBackground('#0d1b3e').setFontColor('#ffffff');
    sh.setFrozenRows(1);
    sh.setColumnWidth(1,300); sh.setColumnWidth(12,150);
    _intSumDV_(sh);
  }
  return sh;
}

/* คีย์ร้าน: รหัสร้าน > เบอร์ > uid (เหมือนที่แอปใช้จับตัวตน) */
function _intShopKey_(d){
  var code = String((d && d.shopCode) || '').trim();
  var ph = String((d && d.phone) || '').replace(/\D/g,'');
  var uid = String((d && d.uid) || '').trim();
  return code ? ('C'+code) : (ph ? ('P'+ph) : (uid ? ('U'+uid) : ''));
}
function _intRowKey_(code, phone, uid){
  code = String(code||'').trim(); phone = String(phone||'').replace(/\D/g,''); uid = String(uid||'').trim();
  return code ? ('C'+code) : (phone ? ('P'+phone) : (uid ? ('U'+uid) : ''));
}

function handleInterest(d){
  var name = String((d && d.productName) || '').trim();
  var shopKey = _intShopKey_(d);
  if (!name || !shopKey) return { ok:false, error:'need productName + shop' };
  var cancel = !!(d && d.cancel);

  var lock = _bgLock_();
  if (lock && !lock.tryLock(6000)) return { ok:true, skipped:'busy' };
  try {
    var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
    var sh = ensureIntSheet_(ss);
    var now = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'dd/MM/yyyy HH:mm');
    var last = sh.getLastRow(), found = -1, cur = [];
    for (var z = 0; z < INT_HEAD.length; z++) cur.push('');

    if (last > 1) {
      var vals = sh.getRange(2,1,last-1,INT_HEAD.length).getValues();
      for (var i = vals.length-1; i >= 0; i--) {
        if (String(vals[i][7]||'').trim() !== name) continue;                       // ชื่อสินค้า
        if (_intRowKey_(vals[i][2], vals[i][3], '') === shopKey ||
            (String(vals[i][2]||'').trim()==='' && String(vals[i][3]||'').trim()==='' && shopKey.charAt(0)==='U')) {
          found = i + 2; cur = vals[i]; break;
        }
      }
    }

    if (cancel) {
      if (found > 0) { sh.deleteRow(found); _intRebuildSum_(ss, name); }
      return { ok:true, cancelled:true, row:found };
    }

    var cnt = (found > 0 ? (Number(cur[16]) || 0) : 0) + 1;
    var first = (found > 0 && cur[15]) ? _pingWhen_(cur[15]) : now;
    function mrg(i, v){ var x = String(v == null ? '' : v).trim(); return x || String(cur[i] == null ? '' : cur[i]).trim(); }
    var row = [ now, mrg(1, d.customerName), _pingTxt_(mrg(2, d.shopCode)), _pingTxt_(mrg(3, String((d.phone)||'').replace(/\D/g,''))),
                mrg(4, d.wh), mrg(5, d.salesman), _pingTxt_(mrg(6, d.barcode)), name, mrg(8, d.brand), mrg(9, d.cat),
                (Number(d.price)||cur[10]||''), (Number(d.qty)||cur[11]||''), mrg(12, d.srcWh || 'C4'),
                (d.srcStock!=null && d.srcStock!=='' ? Number(d.srcStock) : cur[13]),
                (d.avg60!=null && d.avg60!=='' ? Number(d.avg60) : cur[14]),
                first, cnt, (found>0 ? (cur[17]||'ใหม่') : 'ใหม่'), (found>0?cur[18]:''), (found>0?cur[19]:'') ];
    if (found > 0) sh.getRange(found,1,1,INT_HEAD.length).setValues([row]);
    else           sh.appendRow(row);
    _intRebuildSum_(ss, name);
    return { ok:true, row:(found>0?found:sh.getLastRow()), count:cnt };
  } catch(e) {
    try { Logger.log('[interest] ' + e); } catch(_){}
    return { ok:false, error:String(e) };
  } finally { try { if(lock) lock.releaseLock(); } catch(_){} }
}

/* รวมยอดของ "สินค้า 1 ตัว" ใหม่ทั้งแถว (เรียกทุกครั้งที่มีคนกด/ยกเลิก) */
function _intRebuildSum_(ss, name){
  try {
    var sh = ss.getSheetByName(INT_SHEET_NAME); if (!sh) return;
    var sum = ensureIntSum_(ss);
    var last = sh.getLastRow();
    var shops = {}, qty = 0, latest = '', brand = '', cat = '', price = '', srcWh = '', stock = '', avg = '', wh = {}, sts = [];
    if (last > 1) {
      var v = sh.getRange(2,1,last-1,INT_HEAD.length).getValues();
      for (var i = 0; i < v.length; i++) {
        if (String(v[i][7]||'').trim() !== name) continue;
        var k = _intRowKey_(v[i][2], v[i][3], '') || ('R'+i);
        shops[k] = 1; qty += (Number(v[i][11]) || 0);
        var w = String(v[i][4]||'').trim(); if (w) wh[w] = (wh[w]||0)+1;
        brand = brand || v[i][8]; cat = cat || v[i][9]; price = price || v[i][10];
        srcWh = srcWh || v[i][12]; stock = (v[i][13] !== '' ? v[i][13] : stock); avg = (v[i][14] !== '' ? v[i][14] : avg);
        sts.push(v[i][17]);                                   /* v2.21: สถานะรายร้าน → เอาไปรวมเป็น "สถานะรวม" */
        var dt = _pingWhen_(v[i][0]); if (dt > latest) latest = dt;
      }
    }
    var nShop = 0; for (var kk in shops) nShop++;
    /* คลังปลายทาง = คลังของร้านที่สนใจมากที่สุด */
    var best = '', bestN = -1; for (var ww in wh) { if (wh[ww] > bestN) { bestN = wh[ww]; best = ww; } }

    /* v2.20: หาให้ครบทุกแถวของสินค้าตัวนี้ แล้วลบตัวเกินทิ้ง (กันแถวค้างจากชีทเก่าที่เคยไม่มีหัวคอลัมน์) */
    var sLast = sum.getLastRow(), ats = [], old = [];
    if (sLast > 1) {
      var sv = sum.getRange(2,1,sLast-1,INT_SUM_HEAD.length).getValues();
      for (var j = 0; j < sv.length; j++) if (String(sv[j][0]||'').trim() === name) ats.push(j+2);
    }
    for (var q = ats.length-1; q >= 1; q--) sum.deleteRow(ats[q]);
    var at = ats.length ? ats[0] : -1;
    if (at > 0) old = sum.getRange(at,1,1,INT_SUM_HEAD.length).getValues()[0];
    if (!nShop) { if (at > 0) sum.deleteRow(at); return; }          // ไม่มีใครสนใจแล้ว = เอาออก
    /* v2.21 สถานะรวม:
       · ค่าที่จัดซื้อเลือกเอง (กำลังตรวจ/โอนของแล้ว/ไม่ทำ) = ของคน ห้ามทับ
       · ว่าง หรือยังเป็น 'ใหม่' (= ยังไม่มีใครแตะ) → อัปเดตตามสถานะรายร้านให้เอง
         จะได้ไม่ค้างเป็น "ใหม่" ทั้งที่ในแท็บรายละเอียดติ๊กไปแล้ว */
    var keep = (at > 0 ? String(old[11]||'').trim() : '');
    var st = (!keep || keep === 'ใหม่') ? _intRollStatus_(sts) : keep;
    var row = [ name, brand, cat, price, nShop, qty, best, srcWh, stock, avg, latest, st ];
    if (at > 0) { sum.getRange(at,1,1,INT_SUM_HEAD.length).setValues([row]); _intSumDV_(sum, at, 1); }
    else        { sum.appendRow(row); _intSumDV_(sum, sum.getLastRow(), 1); }
  } catch(e) { try { Logger.log('[interest sum] ' + e); } catch(_){} }
}

/* ล้างแถวทดสอบ: ระบุเบอร์ (และชื่อสินค้าถ้าต้องการ) */
function intDeleteRows_(d){
  var phone = String((d && d.phone) || '').replace(/\D/g,'');
  var name = String((d && d.productName) || '').trim();
  if (!phone) return { ok:false, error:'need phone' };
  var lock = _bgLock_(); if (lock && !lock.tryLock(15000)) return { ok:false, error:'busy' };
  try {
    var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
    var sh = ss.getSheetByName(INT_SHEET_NAME); if (!sh) return { ok:true, deleted:[] };
    var last = sh.getLastRow(); if (last < 2) return { ok:true, deleted:[] };
    var v = sh.getRange(2,1,last-1,INT_HEAD.length).getValues(), done = [], names = {};
    for (var i = v.length-1; i >= 0; i--) {
      if (!_phEq_(v[i][3], phone)) continue;
      if (name && String(v[i][7]||'').trim() !== name) continue;
      names[String(v[i][7]||'').trim()] = 1;
      sh.deleteRow(i+2); done.push(i+2);
    }
    SpreadsheetApp.flush();
    for (var nm in names) _intRebuildSum_(ss, nm);
    return { ok:true, deleted:done };
  } finally { try { if(lock) lock.releaseLock(); } catch(_){} }
}
/* 📊 v2.21 — เติม "สถานะรวม" ให้แถวที่ยังว่าง + ใส่ dropdown ทั้งคอลัมน์
   ใช้กับแถวเก่าที่สร้างไว้ก่อน v2.21 (ตอนนั้นคอลัมน์นี้เว้นว่างไว้เฉย ๆ)
   ⚠️ แถวที่จัดซื้อเลือกไว้แล้ว "ไม่แตะ" — เติมเฉพาะช่องว่าง */
function intSyncSumStatus_(){
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var sh = ss.getSheetByName(INT_SHEET_NAME);
  var sum = ensureIntSum_(ss);
  _intSumDV_(sum);
  var byName = {};
  if (sh && sh.getLastRow() > 1) {
    var v = sh.getRange(2,1,sh.getLastRow()-1,INT_HEAD.length).getValues();
    for (var i = 0; i < v.length; i++) {
      var nm = String(v[i][7]||'').trim(); if (!nm) continue;
      (byName[nm] = byName[nm] || []).push(v[i][17]);
    }
  }
  var sLast = sum.getLastRow();
  if (sLast < 2) return { ok:true, rows:0, filled:0 };
  var sv = sum.getRange(2,1,sLast-1,INT_SUM_HEAD.length).getValues(), out = [], filled = 0;
  for (var j = 0; j < sv.length; j++) {
    var cur = String(sv[j][11]||'').trim();
    if (!cur) { cur = _intRollStatus_(byName[String(sv[j][0]||'').trim()]); filled++; }
    out.push([cur]);
  }
  sum.getRange(2,12,out.length,1).setValues(out);
  SpreadsheetApp.flush();
  return { ok:true, rows:out.length, filled:filled };
}
function menuIntSumStatus(){
  var r = intSyncSumStatus_();
  try { SpreadsheetApp.getUi().alert('แท็บ "' + INT_SUM_NAME + '"\n\nใส่ dropdown ให้คอลัมน์ "สถานะรวม" แล้ว ' + r.rows + ' แถว\nเติมสถานะให้ช่องที่ยังว่าง ' + r.filled + ' แถว'); } catch(e){}
  return r;
}

/* ═══ 🧾 v2.24 — "เคยซื้อแต่ไม่ได้สั่ง" : ให้เซลล์ตามยอดที่หลุด ═══
   ลูกค้ากดยืนยัน → แอปส่ง 5 อันดับแรกของ "ของที่ร้านนี้เคยซื้อ แต่บิลนี้ไม่ได้สั่ง" มาด้วย
   (แอปคัดมาแล้วว่า **ยังขายได้จริงในคลังของร้าน** และไม่ใช่ตัวที่จัดซื้อสั่งปิด)
   1 บิล = 1 แถว · บิลเดิมสั่งเพิ่ม = อัปเดตแถวเดิม (ไม่ต่อแถวใหม่)
   ไม่มีของหลุด = ไม่เขียนแถว (ชีทจะได้ไม่บวมฟรี ๆ) */
/* 🔌 v2.27 — อ่านสวิตช์จากแท็บ "ตั้งค่าแอป" (แคช 5 นาที เท่ากับฝั่งแอป) */
var _SETC = { ts:0, map:{} };
function settingOn_(name, def){
  try {
    if (!_SETC.ts || Date.now() - _SETC.ts > 5*60*1000) {
      var m = {}, val = {}, sh = SpreadsheetApp.openById(REG_SPREADSHEET_ID).getSheetByName(SETTING_SHEET_NAME);
      if (sh && sh.getLastRow() > 1) {
        var v = sh.getRange(2,1,sh.getLastRow()-1,3).getValues();
        for (var i=0;i<v.length;i++){ var k=String(v[i][0]||'').trim();
          if(k){ m[k]=String(v[i][1]||'').trim(); val[k]=String(v[i][2]||'').trim(); } }
      }
      _SETC = { ts:Date.now(), map:m, val:val };
    }
    var s = _SETC.map[name];
    if (s === undefined || s === '') return !!def;
    return /^(เปิด|on|yes|true|1|ใช้)/i.test(s);
  } catch(e) { return !!def; }
}
/* อ่านคอลัมน์ "ค่า" ของฟีเจอร์ (ตัวเลข) — ว่าง/อ่านไม่ได้ = ใช้ค่าเริ่มต้น */
function settingVal_(name, def){
  try { settingOn_(name, false);                                  // ให้แคชโหลดก่อน
        var n = Number(String((_SETC.val||{})[name]||'').trim());
        return (isFinite(n) && n > 0) ? n : def; } catch(e){ return def; }
}

var MISS_SHEET_NAME = 'เคยซื้อแต่ไม่ได้สั่ง';
/* v2.27: ยุบ "อันดับ 1-5" เหลือช่องเดียว (Surat ขอ) — คั่นด้วย ",\n" */
var MISS_HEAD = ['วันที่','เวลา','orderId','ชื่อร้าน','รหัสร้าน','เบอร์โทร','เซลล์','รหัสเซลล์','คลัง',
                 'ยอดบิลนี้','ยังไม่ได้สั่ง (รายการ)','ยังไม่ได้สั่ง (5 อันดับแรก)',
                 'เซลล์ตามแล้ว','หมายเหตุ'];
var MISS_STATUS = ['ยังไม่ได้ตาม','โทรตามแล้ว','สั่งเพิ่มแล้ว','ร้านไม่เอา'];
var MISS_SEP = ',\n';                       /* ⚠️ ต้องมีคอมมา **ติดกับ** ขึ้นบรรทัด — เงินมีคอมมาในตัว */
var MISS_STCOL = 13;                        /* คอลัมน์ "เซลล์ตามแล้ว" */
/* แท็บสรุป (แบบ C) — 1 สินค้า = 1 แถว รวมทุกบิล */
var MISSSUM_NAME = 'สรุปของที่หลุด';
var MISSSUM_HEAD = ['ชื่อสินค้า','ยี่ห้อ','หมวด','กี่ร้านที่ไม่ได้สั่ง','รวมยอดที่เคยซื้อ','หลุดล่าสุด',
                    'ร้านที่หลุด (ตัวอย่าง)','สถานะติดตาม','ข้อมูลระบบ (ห้ามแก้)'];
function ensureMissSheet_(ss){
  var sh = ss.getSheetByName(MISS_SHEET_NAME);
  if (sh) {
    /* v2.27: หัวเก่า (แบบ 5 คอลัมน์อันดับ) → เขียนหัวใหม่ทับ ถ้ายังไม่มีข้อมูล */
    try {
      var h0 = sh.getRange(1,1,1,Math.max(MISS_HEAD.length, sh.getLastColumn())).getValues()[0]
                 .map(function(x){ return String(x).trim(); });
      if (h0[11] !== MISS_HEAD[11]) {          /* v2.28: ไม่ผูกกับ "ชีทต้องว่าง" แล้ว ไม่งั้นหัวเก่าค้างถาวร */
        sh.getRange(1,1,1,20).clearContent();
        sh.getRange(1,1,1,MISS_HEAD.length).setValues([MISS_HEAD])
          .setFontWeight('bold').setBackground('#0d1b3e').setFontColor('#ffffff');
      }
    } catch(e){}
    _intFixHead_(sh, MISS_HEAD); _missDV_(sh);
    try { sh.getRange(2,2,Math.max(1,sh.getMaxRows()-1),5).setNumberFormat('@'); } catch(e){}   /* v2.25 */
    try { sh.setColumnWidth(12,430); } catch(e){}
    return sh;
  }
  sh = ss.insertSheet(MISS_SHEET_NAME);
  sh.getRange(1,1,1,MISS_HEAD.length).setValues([MISS_HEAD])
    .setFontWeight('bold').setBackground('#0d1b3e').setFontColor('#ffffff');
  sh.setFrozenRows(1);
  var rows = sh.getMaxRows()-1;
  sh.getRange(2,2,rows,5).setNumberFormat('@');       // ⚠️ v2.25: ต้องเริ่มที่ "เวลา" ด้วย ไม่งั้น 12.10 กลายเป็นเลข 12.1
                                                      //    (เวลา / orderId / ชื่อร้าน / รหัสร้าน / เบอร์โทร)
  sh.setColumnWidth(4,220); sh.setColumnWidth(12,430);
  try { sh.getRange(2,12,rows,1).setWrap(true); } catch(e){}     // ให้เห็นทุกบรรทัดในช่อง
  _missDV_(sh);
  return sh;
}
function _missDV_(sh){
  try {
    sh.getRange(2,MISS_STCOL,Math.max(1, sh.getMaxRows()-1),1).setDataValidation(
      SpreadsheetApp.newDataValidation().requireValueInList(MISS_STATUS, true).setAllowInvalid(true).build());
  } catch(e){}
}
/* d.missed = [{name,barcode,baht,last}] (แอปส่งมาแล้ว 5 ตัว) · d.missedAll = มีทั้งหมดกี่รายการ */
function handleMissed_(d){
  try {
    var list = (d && d.missed) || [];
    if (!list.length) return;                                  // ไม่มีของหลุด = ไม่ต้องเขียน
    var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
    var sh = ensureMissSheet_(ss);
    var oid = String(d.orderId||'').trim();
    var now = new Date();
    var lines = [];
    for (var i = 0; i < list.length && i < 5; i++) {
      var it = list[i]; if (!it) continue;
      var nm = String(it.name||'').trim(); if (!nm) continue;
      var bt = Number(it.baht)||0;
      lines.push(bt > 0 ? (nm + '  ·  เคยซื้อ ฿' + Math.round(bt).toLocaleString('en-US')) : nm);
    }
    var listCell = lines.join(MISS_SEP);
    var row = [ Utilities.formatDate(now,'Asia/Bangkok','dd/MM/yyyy'),
                "'" + Utilities.formatDate(now,'Asia/Bangkok','HH.mm'),   /* v2.25: บังคับเป็นข้อความ 0 ท้ายไม่หาย */
                _pingTxt_(oid), String(d.customerName||''), _pingTxt_(String(d.shopCode||'')),
                _pingTxt_(String(d.phone||'').replace(/\D/g,'')),
                String(d.salemanName||''), String(d.salemanCode||''), String(d.warehouse||''),
                (Number(d.total)||0), (Number(d.missedAll)||list.length),
                listCell, 'ยังไม่ได้ตาม', '' ];
    /* บิลเดิมสั่งเพิ่ม → ทับแถวเดิม (เก็บสถานะ/หมายเหตุที่เซลล์กรอกไว้) */
    var at = -1, last = sh.getLastRow();
    if (oid && last > 1) {
      var oc = sh.getRange(2,3,last-1,1).getValues();
      for (var j = oc.length-1; j >= 0; j--) { if (String(oc[j][0]||'').trim() === oid) { at = j+2; break; } }
    }
    if (at > 0) {
      var old = sh.getRange(at,1,1,MISS_HEAD.length).getValues()[0];
      row[12] = String(old[12]||'').trim() || 'ยังไม่ได้ตาม';   // สถานะที่เซลล์เลือกไว้ ห้ามทับ
      row[13] = old[13] || '';
      sh.getRange(at,1,1,MISS_HEAD.length).setValues([row]);
    } else {
      sh.appendRow(row);
      _missDV_(sh);
    }
    try { sh.getRange((at>0?at:sh.getLastRow()),12).setWrap(true); } catch(e){}
    try { _missSumUpdate_(ss, d, list); } catch(e){ Logger.log('[missSum] ' + e); }   /* 📊 v2.27 แบบ C */
  } catch(e) { try { Logger.log('[missed] ' + e); } catch(_){} }
}

/* ═══ 📊 v2.27 — แท็บสรุป "สรุปของที่หลุด" (1 สินค้า = 1 แถว) ═══
   รวมแบบ incremental: คอลัมน์ "ข้อมูลระบบ" เก็บ  รหัสร้าน|ยอด|วัน|ชื่อร้าน  บรรทัดละร้าน
   → นับจำนวนร้าน/รวมยอด/หาร้านตัวอย่าง ได้โดยไม่ต้องสแกนชีทหลักทุกบิล
   ร้านเดิมหลุดตัวเดิมซ้ำ = ทับบรรทัดเดิม (ไม่นับซ้ำ ไม่บวกยอดซ้ำ) */
function ensureMissSum_(ss){
  var sh = ss.getSheetByName(MISSSUM_NAME);
  if (sh) { _intFixHead_(sh, MISSSUM_HEAD); _missSumDV_(sh);
            try { sh.getRange(2,5,Math.max(1,sh.getMaxRows()-1),1).setNumberFormat('#,##0'); } catch(e){}
            return sh; }
  sh = ss.insertSheet(MISSSUM_NAME);
  sh.getRange(1,1,1,MISSSUM_HEAD.length).setValues([MISSSUM_HEAD])
    .setFontWeight('bold').setBackground('#0d1b3e').setFontColor('#ffffff');
  sh.setFrozenRows(1);
  sh.setColumnWidth(1,300); sh.setColumnWidth(7,320); sh.setColumnWidth(9,120);
  try { sh.getRange(2,5,sh.getMaxRows()-1,1).setNumberFormat('#,##0'); } catch(e){}   /* v2.28: ยอดเงินมีคอมมา อ่านง่าย */
  try { sh.hideColumns(9); } catch(e){}          // ซ่อนคอลัมน์ระบบ ไม่ให้เกะกะ
  _missSumDV_(sh);
  return sh;
}
function _missSumDV_(sh){
  try {
    sh.getRange(2,8,Math.max(1, sh.getMaxRows()-1),1).setDataValidation(
      SpreadsheetApp.newDataValidation().requireValueInList(MISS_STATUS, true).setAllowInvalid(true).build());
  } catch(e){}
}
function _missSumUpdate_(ss, d, list){
  var sh = ensureMissSum_(ss);
  var code = String(d.shopCode||'').trim() || String(d.phone||'').replace(/\D/g,'') || String(d.customerName||'');
  var shopNm = String(d.customerName||'').trim();
  var today = Utilities.formatDate(new Date(),'Asia/Bangkok','dd/MM/yyyy');
  var last = sh.getLastRow();
  var names = last > 1 ? sh.getRange(2,1,last-1,1).getValues() : [];
  var idx = {}; for (var i=0;i<names.length;i++) idx[String(names[i][0]||'').trim()] = i+2;

  for (var k = 0; k < list.length && k < 5; k++) {
    var it = list[k]; if (!it) continue;
    var nm = String(it.name||'').trim(); if (!nm) continue;
    var baht = Math.round(Number(it.baht)||0);
    var at = idx[nm] || -1;
    var raw = '', keep = 'ยังไม่ได้ตาม', brand = String(it.brand||''), cat = String(it.cat||'');
    if (at > 0) {
      var old = sh.getRange(at,1,1,MISSSUM_HEAD.length).getValues()[0];
      brand = brand || String(old[1]||''); cat = cat || String(old[2]||'');
      keep  = String(old[7]||'').trim() || 'ยังไม่ได้ตาม';
      raw   = String(old[8]||'');
    }
    /* merge: 1 ร้าน = 1 บรรทัด (ร้านเดิมมาซ้ำ = ทับ ไม่นับซ้ำ) */
    var rows = raw ? raw.split('\n') : [], map = {}, order = [];
    for (var r = 0; r < rows.length; r++) {
      var p = rows[r].split('|'); if (!p[0]) continue;
      if (!map[p[0]]) order.push(p[0]);
      map[p[0]] = { b:Number(p[1])||0, d:p[2]||'', n:p[3]||'' };
    }
    if (!map[code]) order.push(code);
    map[code] = { b:baht, d:today, n:shopNm };

    var nShop = order.length, sum = 0, samp = [];
    for (var q = 0; q < order.length; q++) {
      sum += map[order[q]].b;
      if (samp.length < 3 && map[order[q]].n) samp.push(map[order[q]].n);
    }
    var sampTxt = samp.join(', ') + (nShop > samp.length ? (' +' + (nShop - samp.length)) : '');
    var newRaw = order.map(function(c){ var m=map[c]; return c+'|'+m.b+'|'+m.d+'|'+m.n; }).join('\n');
    var row = [ nm, brand, cat, nShop, sum, today, sampTxt, keep, newRaw ];
    if (at > 0) sh.getRange(at,1,1,MISSSUM_HEAD.length).setValues([row]);
    else { sh.appendRow(row); idx[nm] = sh.getLastRow(); }   /* v2.28: ไม่ยิง DV ต่อแถว - ตั้งทั้งคอลัมน์ตอนสร้างชีทพอ (เดิมช้าจนหลุดกลางทาง) */
  }
}
/* ล้างแถวตาม orderId (ไว้ล้างแถวทดสอบ / บิลที่ยกเลิก) — แท็บนี้เป็นรายงาน ลบแถวได้ ไม่ใช่ชีทออเดอร์ */
function missDeleteRows_(d){
  var oid = String((d && d.orderId) || '').trim();
  if (!oid) return { ok:false, error:'need orderId' };
  try {
    var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
    var sh = ss.getSheetByName(MISS_SHEET_NAME); if (!sh) return { ok:true, deleted:[] };
    var last = sh.getLastRow(); if (last < 2) return { ok:true, deleted:[] };
    var oc = sh.getRange(2,3,last-1,1).getValues(), del = [];
    for (var i = oc.length-1; i >= 0; i--) {
      if (String(oc[i][0]||'').trim() === oid) { sh.deleteRow(i+2); del.push(i+2); }
    }
    return { ok:true, deleted:del };
  } catch(e) { return { ok:false, error:String(e) }; }
}
/* 🗑️ v2.26 — ลบแถว "รออนุมัติ" ของบิลหนึ่ง ออกจากชีท + Supabase
   ใช้ตอนบิลมี draft ค้างที่ไม่อยากได้แล้ว (เคสจริง ORD1787455863408 ค้าง 43 แถวข้ามวัน)
   apply=false = ดูก่อน ไม่ลบอะไร */
function delPendingByOrder_(oid, apply){
  oid = String(oid||'').trim();
  if (!oid) return { ok:false, error:'need orderId' };
  var out = { ok:true, orderId:oid, apply:!!apply, tabs:[], supabase:[] };

  /* ── ชีท: ต้องถือ ScriptLock ตัวเดียวกับตัวเขียนออเดอร์ ไม่งั้นเสี่ยงแถวผี ── */
  var lock = null;
  if (apply) {
    try { lock = LockService.getScriptLock(); } catch(e) { lock = null; }
    if (!lock || !lock.tryLock(30000)) return { ok:false, error:'busy - มีออเดอร์กำลังเขียนอยู่ ลองใหม่อีกครั้ง' };
  }
  try {
    [ORDER_SHEET_NAME, SPECIAL_ORDER_SHEET_NAME].forEach(function(tab){
      var sh = SpreadsheetApp.openById(REG_SPREADSHEET_ID).getSheetByName(tab); if(!sh) return;
      var last = sh.getLastRow(); if (last < 2) return;
      var H = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0].map(function(h){ return String(h).replace(/\s+/g,''); });
      var oC = H.indexOf('orderId'), sC = H.indexOf('สถานะอนุมัติ'), nC = H.indexOf('ชื่อสินค้า');
      if (oC < 0 || sC < 0) { out.tabs.push({ tab:tab, error:'ไม่เจอคอลัมน์ orderId/สถานะอนุมัติ' }); return; }
      var w = Math.max(oC, sC, nC) + 1;
      var v = sh.getRange(2,1,last-1,w).getValues();
      var hit = [], names = [];
      for (var i = 0; i < v.length; i++) {
        if (String(v[i][oC]||'').trim() !== oid) continue;
        if (String(v[i][sC]||'').trim() !== 'รออนุมัติ') continue;   // แตะเฉพาะรออนุมัติ — อนุมัติ/ไม่อนุมัติ ไม่ยุ่ง
        hit.push(i+2);
        if (nC >= 0 && names.length < 10) names.push(String(v[i][nC]||'').trim());
      }
      if (apply) for (var k = hit.length-1; k >= 0; k--) sh.deleteRow(hit[k]);   // ล่าง→บน
      out.tabs.push({ tab:tab, found:hit.length, deleted:(apply?hit.length:0),
                      rows:(hit.length<=20?hit:hit.slice(0,20).concat(['...'])), sample:names });
    });
    if (apply) SpreadsheetApp.flush();
  } finally { try { if (lock) lock.releaseLock(); } catch(e){} }

  /* ── Supabase: ลบเฉพาะ orderId นี้ + สถานะ รออนุมัติ (คอลัมน์ไทยต้องครอบ " ก่อน encode) ── */
  try {
    if (SUPABASE_URL && SUPABASE_URL.indexOf('PASTE') < 0 && SUPABASE_KEY && SUPABASE_KEY.indexOf('PASTE') < 0) {
      var HW = { apikey:SUPABASE_KEY, Authorization:'Bearer '+SUPABASE_KEY, Prefer:'return=minimal' };
      var q = '?orderId=eq.' + encodeURIComponent(oid)
            + '&%22' + encodeURIComponent('สถานะอนุมัติ') + '%22=eq.' + encodeURIComponent('รออนุมัติ');
      ['roo_sales','roo_special_sales'].forEach(function(tb){
        var base = SUPABASE_URL + '/rest/v1/' + tb;
        try {
          if (!apply) {
            var gq = UrlFetchApp.fetch(base + q + '&select=id', { method:'get',
              headers:{ apikey:SUPABASE_KEY, Authorization:'Bearer '+SUPABASE_KEY, Range:'0-0', Prefer:'count=exact' },
              muteHttpExceptions:true });
            var cr = gq.getHeaders()['content-range'] || gq.getHeaders()['Content-Range'] || '?';
            out.supabase.push({ table:tb, willDelete:String(cr) });
          } else {
            var dq = UrlFetchApp.fetch(base + q, { method:'delete', headers:HW, muteHttpExceptions:true });
            out.supabase.push({ table:tb, http:dq.getResponseCode() });
          }
        } catch(e) { out.supabase.push({ table:tb, error:String(e).slice(0,150) }); }
      });
    } else out.supabase.push({ error:'ยังไม่ได้ตั้งค่า Supabase' });
  } catch(e) { out.supabase.push({ error:String(e).slice(0,150) }); }
  return out;
}
function menuDelPending(){
  var ui = SpreadsheetApp.getUi();
  var a = ui.prompt('🗑️ ลบแถว "รออนุมัติ" ของบิล', 'ใส่ orderId (เช่น ORD1787455863408)', ui.ButtonSet.OK_CANCEL);
  if (a.getSelectedButton() !== ui.Button.OK) return;
  var oid = String(a.getResponseText()||'').trim(); if (!oid) return;
  var pv = delPendingByOrder_(oid, false), msg = '';
  pv.tabs.forEach(function(x){ msg += x.tab + ' : ' + (x.error || (x.found + ' แถว')) + '\n'; });
  pv.supabase.forEach(function(x){ msg += 'Supabase ' + (x.table||'') + ' : ' + (x.error || x.willDelete || '') + '\n'; });
  var c = ui.alert('จะลบตามนี้ ยืนยันไหม?\n\n' + msg, ui.ButtonSet.YES_NO);
  if (c !== ui.Button.YES) return;
  var r = delPendingByOrder_(oid, true), m2 = '';
  if (!r.ok) { ui.alert('❌ ' + (r.error||'')); return; }
  r.tabs.forEach(function(x){ m2 += x.tab + ' : ลบ ' + (x.deleted||0) + ' แถว\n'; });
  r.supabase.forEach(function(x){ m2 += 'Supabase ' + (x.table||'') + ' : ' + (x.error || ('HTTP '+x.http)) + '\n'; });
  ui.alert('✅ ลบเรียบร้อย\n\n' + m2);
}

function setupMissSheet(){
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  ensureMissSheet_(ss); ensureMissSum_(ss); ensureSettingSheet_(); SpreadsheetApp.flush();
  try { SpreadsheetApp.getUi().alert('สร้าง/ตรวจแท็บ "' + MISS_SHEET_NAME + '" เรียบร้อย'); } catch(e){}
  return { ok:true };
}

/* 🔧 v2.22 — ไล่ซ่อม "ชื่อเซลล์" แถวเก่าในชีทออเดอร์ให้เป็น (ROO)
   ⚠️ แก้เฉพาะ 2 ช่อง (ชื่อ-สกุล / รหัสเซลล์) ของแถวที่ยังไม่เป็น ROO — **ไม่ลบแถว ไม่แตะคอลัมน์อื่น**
   apply=false = ดูก่อนเฉย ๆ ไม่เขียนอะไร */
/* เขียนกลับเฉพาะ "ช่วงแถวที่เปลี่ยนจริง" (ต่อเนื่องกันเขียนทีเดียว)
   ⚠️ ห้ามเขียนทั้งคอลัมน์รวด — จะทับแถวที่คนอื่น/ออเดอร์สดเพิ่งเขียนระหว่างที่เราอ่านมา
   ⚠️ ห้ามยิง setValue ทีละช่อง — 4,000 ช่อง = ชน 6 นาทีของ Apps Script */
function _writeRuns_(sh, col, startRow, vals, chg){
  var i = 0, n = vals.length, blocks = 0;
  while (i < n) {
    if (!chg[i]) { i++; continue; }
    var j = i; while (j + 1 < n && chg[j + 1]) j++;
    var block = [];
    for (var k = i; k <= j; k++) block.push([vals[k]]);
    sh.getRange(startRow + i, col, block.length, 1).setValues(block);
    blocks++; i = j + 1;
  }
  return blocks;
}
function fixSalesRoo_(apply){
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var out = { ok:true, apply:!!apply, tabs:[] };
  var lock = apply ? _bgLock_() : null;
  if (lock && !lock.tryLock(20000)) return { ok:false, error:'busy' };
  try {
    [ORDER_SHEET_NAME, SPECIAL_ORDER_SHEET_NAME].forEach(function(tab){
      var sh = ss.getSheetByName(tab); if(!sh) return;
      var last = sh.getLastRow(); if(last < 2) return;
      /* หัวคอลัมน์ 2 แท็บสะกดไม่เหมือนกัน ('ชื่อ-สกุล' / 'ชื่อ - สกุล') → เทียบแบบตัดช่องว่างทิ้ง */
      var H = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0].map(function(h){ return String(h).replace(/\s+/g,''); });
      var nC = H.indexOf('ชื่อ-สกุล');
      var cC = H.indexOf('รหัสเซลล์');
      if (nC < 0) { out.tabs.push({ tab:tab, error:'ไม่เจอคอลัมน์ชื่อเซลล์', head:H.slice(0,8) }); return; }
      var v = sh.getRange(2, nC+1, last-1, 1).getValues();
      var cv = (cC >= 0) ? sh.getRange(2, cC+1, last-1, 1).getValues() : null;
      var memo = {}, samples = [];
      var nRoo = 0, nHon = 0;
      var newN = [], newC = [], chgN = [], chgC = [];
      for (var i = 0; i < v.length; i++) {
        var nm = String(v[i][0]||'').trim();
        var cd = cv ? String(cv[i][0]||'').trim() : '';
        newN.push(nm); newC.push(cd); chgN.push(false); chgC.push(false);
        if (!nm) continue;

        /* ① มี (ROO) แล้ว แต่ยังติดคำนำหน้า → ตัด "คุณ/นาย/นาง/..." อย่างเดียว ไม่แตะรหัส */
        if (nm.indexOf('(ROO)') >= 0) {
          var sn = stripHonorific_(nm);
          if (sn && sn !== nm) {
            newN[i] = sn; chgN[i] = true; nHon++;
            if (samples.length < 8) samples.push({ row:i+2, old:nm, 'new':sn, by:'ตัดคำนำหน้า' });
          }
          continue;
        }

        /* ② ยังไม่เป็น (ROO) → แปลงชื่อ+รหัสเต็มรูปแบบ */
        if (!memo[nm]) {
          var e = null; try { e = dcSalesmanFor_(nm); } catch(err){}
          var newName = (e && e.rCode && e.rName) ? stripHonorific_(e.rName) : rooNameOf_(nm);
          var newCode = (e && e.rCode) ? e.rCode
                      : rooCodeRule_(cd || (e && e.nCode) || usersSalesCode_(nm));
          memo[nm] = { name:newName, code:newCode, from:(e && e.rCode) ? 'ตารางเซลล์' : 'กฎ HSW→ROH' };
        }
        var m = memo[nm]; nRoo++;
        if (m.name && m.name !== nm) { newN[i] = m.name; chgN[i] = true; }
        if (cC >= 0 && m.code && m.code !== cd) { newC[i] = m.code; chgC[i] = true; }
        if (samples.length < 8) samples.push({ row:i+2, old:nm, 'new':m.name, code:m.code, by:m.from });
      }
      var blocks = 0;
      if (apply) {
        blocks += _writeRuns_(sh, nC+1, 2, newN, chgN);
        if (cC >= 0) blocks += _writeRuns_(sh, cC+1, 2, newC, chgC);
      }
      out.tabs.push({ tab:tab, rows:last-1, addRoo:nRoo, cutHonorific:nHon,
                      fixed:nRoo+nHon, names:Object.keys(memo).length, blocks:blocks,
                      map:memo, samples:samples });
    });
    if (apply) SpreadsheetApp.flush();
  } finally { try { if (lock) lock.releaseLock(); } catch(e){} }
  return out;
}
function menuPreviewFixSalesRoo(){
  var r = fixSalesRoo_(false), msg = '';
  r.tabs.forEach(function(x){ msg += x.tab + ' : ' + (x.error || ('เติม (ROO) ' + x.addRoo + ' แถว · ตัดคำนำหน้า ' + x.cutHonorific + ' แถว')) + '\n'; });
  try { SpreadsheetApp.getUi().alert('👀 ดูก่อน — ชื่อเซลล์ที่ต้องแก้\n\n' + msg + '\nยังไม่ได้แก้อะไร'); } catch(e){}
  return r;
}
function menuFixSalesRoo(){
  var r = fixSalesRoo_(true), msg = '';
  r.tabs.forEach(function(x){ msg += x.tab + ' : ' + (x.error || ('แก้แล้ว ' + x.fixed + ' แถว (เติม (ROO) ' + x.addRoo + ' · ตัดคำนำหน้า ' + x.cutHonorific + ')')) + '\n'; });
  try { SpreadsheetApp.getUi().alert('✅ แก้ชื่อเซลล์เป็น (ROO) แล้ว\n\n' + msg); } catch(e){}
  return r;
}

function setupInterestSheets(){
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  ensureIntSheet_(ss); ensureIntSum_(ss); ensureSettingSheet_(); SpreadsheetApp.flush();
  try { intSyncSumStatus_(); } catch(e){}
  try { SpreadsheetApp.getUi().alert('สร้างแท็บ "' + INT_SHEET_NAME + '" + "' + INT_SUM_NAME + '" เรียบร้อย'); } catch(e){}
  return { ok:true };
}

/* ═══ 🔌 v2.17 — แท็บ "ตั้งค่าแอป" : สวิตช์เปิด/ปิดฟีเจอร์ (Surat 02/09) ═══
   แอดมินอยากเปิด/ปิดฟีเจอร์เองโดยไม่ต้องรอ deploy → ทำเป็นแท็บเล็ก ๆ 1 แถว/ฟีเจอร์
   ทำไมไม่ไปแปะในแท็บ "ขาย EA": แท็บนั้นเป็นลิสต์ CAT SIZE (1 คอลัมน์ ยาว ๆ) คนละรูปทรง
   ถ้าเอาสวิตช์ไปปนกัน วันหลังใครมาแก้ลิสต์แล้วลากทับ = ฟีเจอร์ดับโดยไม่มีใครรู้
   แท็บแยกยังต่อยอดได้: ฟีเจอร์ใหม่ = เพิ่ม 1 แถว (หัวร้าน / โควต้า / ฯลฯ)
   แอปอ่านทุก 5 นาที → กดเปลี่ยนในชีทแล้วลูกค้าเห็นผลเองโดยไม่ต้องทำอะไรเพิ่ม */
var SETTING_SHEET_NAME = 'ตั้งค่าแอป';
var SETTING_HEAD = ['ฟีเจอร์','สถานะ','ค่า','หมายเหตุ','แก้ล่าสุด'];   /* v2.18: +คอลัมน์ "ค่า" (ตัวเลขตั้งค่าของฟีเจอร์) */
var SETTING_ROWS = [
  ['ปรับราคา','ปิด','','แถบ ▲▼ ปรับราคาบนการ์ดสินค้า + แท็บ 💹 ปรับราคา (ย้อนหลัง 7 วัน)',''],
  ['สินค้าแนะนำ','ปิด','1','โซน "ยังไม่มีที่ร้าน" + ปุ่ม ♡ สนใจ (ของคลัง C4 ที่ร้าน W1/W2/W3 ยังสั่งไม่ได้) · ช่อง "ค่า" = เกณฑ์ขายเฉลี่ย 60 วัน (1 = ~497 ตัว · 3 = ~160 ตัว)',''],
  ['เตือนของที่ยังไม่ได้สั่ง','เปิด','5','แนบท้ายสรุปออเดอร์ในไลน์: "ของที่ร้านเคยสั่ง แต่รอบนี้ยังไม่ได้สั่ง" · ช่อง "ค่า" = โชว์กี่รายการ (ว่าง = 5)','']
];

function ensureSettingSheet_(){
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var sh = ss.getSheetByName(SETTING_SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SETTING_SHEET_NAME);
    sh.getRange(1,1,1,SETTING_HEAD.length).setValues([SETTING_HEAD])
      .setFontWeight('bold').setBackground('#0d1b3e').setFontColor('#ffffff');
    sh.setFrozenRows(1);
    sh.setColumnWidth(1,150); sh.setColumnWidth(2,90); sh.setColumnWidth(3,70); sh.setColumnWidth(4,470); sh.setColumnWidth(5,140);
  }
  /* v2.18: ชีทที่สร้างไว้ก่อน (4 คอลัมน์) → แทรกคอลัมน์ "ค่า" ให้ตรงหัวใหม่ โดยไม่แตะค่าที่ตั้งไว้ */
  try {
    var h0 = sh.getRange(1,1,1,Math.max(1,sh.getLastColumn())).getValues()[0].map(function(x){ return String(x).trim(); });
    if (h0.indexOf('ค่า') < 0) {
      sh.insertColumnAfter(2);
      sh.getRange(1,3).setValue('ค่า').setFontWeight('bold').setBackground('#0d1b3e').setFontColor('#ffffff');
      sh.setColumnWidth(3,70);
    }
  } catch(e){}

  /* เติมแถวฟีเจอร์ที่ยังไม่มี (ของเดิมไม่แตะ — ค่าที่แอดมินตั้งไว้ต้องอยู่ครบ) */
  var last = sh.getLastRow();
  var have = {};
  if (last > 1) {
    var cur = sh.getRange(2,1,last-1,1).getValues();
    for (var i=0;i<cur.length;i++) have[String(cur[i][0]).trim()] = true;
  }
  for (var k=0;k<SETTING_ROWS.length;k++) {
    if (!have[SETTING_ROWS[k][0]]) {
      var row = SETTING_ROWS[k].slice();
      row[4] = Utilities.formatDate(new Date(),'Asia/Bangkok','dd/MM/yyyy HH:mm');
      sh.appendRow(row);
    }
  }
  /* ช่องสถานะ = dropdown เปิด/ปิด กันพิมพ์ผิด */
  try {
    var n = Math.max(1, sh.getLastRow()-1);
    sh.getRange(2,2,n,1).setDataValidation(
      SpreadsheetApp.newDataValidation().requireValueInList(['เปิด','ปิด'], true).setAllowInvalid(false).build());
  } catch(e){}
  return sh;
}
function setupSettingSheet(){ var sh = ensureSettingSheet_(); SpreadsheetApp.flush();
  try { SpreadsheetApp.getUi().alert('สร้าง/อัปเดตแท็บ "' + SETTING_SHEET_NAME + '" เรียบร้อย'); } catch(e){}
  return { ok:true, sheet:SETTING_SHEET_NAME, rows:sh.getLastRow()-1 }; }

/* ═══ 📲 v2.13 — "ร้านไหนเข้าแอปล่าสุดเมื่อไหร่ · เข้ากี่ครั้ง" (Surat 02/09) ═══
   แท็บ "เข้าใช้งาน" ในไฟล์ ROO — **1 แถว/ร้าน อัปเดตทับที่เดิม ไม่ต่อแถวใหม่** (ชีทไม่โต)
   ถ้าเก็บเป็น log ทุกครั้งที่เปิดแอป จะได้วันละหลายร้อยแถว = ชีทบวมภายในเดือนเดียว

   🕐 นับยังไง: 1 ครั้ง = 1 "รอบการใช้งาน" (แอปยิงมาเมื่อห่างจากครั้งก่อน ≥ 30 นาที)
      เพราะเปิดผ่าน LINE (LIFF) หน้าจะรีโหลดเองบ่อยมาก ถ้านับทุกครั้งที่โหลดหน้า ตัวเลขจะเฟ้อจนใช้ไม่ได้
      (ปรับได้ที่ค่า PING_GAP ในแอป)

   🔒 ห้ามแตะ ScriptLock — ตัวนั้นเป็นของ "การเขียนออเดอร์" ถ้ามาแย่งกันคิวออเดอร์จะตัน (บทเรียน v1.94/95)
      ใช้ _bgLock_ + tryLock สั้น ๆ · ล็อกไม่ว่าง = ข้ามไปเลย (ตกหล่นบ้างไม่เป็นไร ห้ามให้ลูกค้ารอ) */
var PING_SHEET_NAME = 'เข้าใช้งาน';
var PING_HEAD = ['รหัสร้าน','ชื่อร้าน','เบอร์โทร','User ID','ประเภท','เข้าครั้งแรก','เข้าล่าสุด','จำนวนครั้ง','ช่องทาง','เวอร์ชันแอป','อุปกรณ์'];

function ensurePingSheet_(ss){
  var sh = ss.getSheetByName(PING_SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(PING_SHEET_NAME);
    sh.getRange(1,1,1,PING_HEAD.length).setValues([PING_HEAD])
      .setFontWeight('bold').setBackground('#0d1b3e').setFontColor('#ffffff');
    sh.setFrozenRows(1);
    var rows = sh.getMaxRows()-1;
    sh.getRange(2,1,rows,1).setNumberFormat('@');   // รหัสร้าน = ข้อความ (0 นำหน้าไม่หาย)
    sh.getRange(2,3,rows,2).setNumberFormat('@');   // เบอร์โทร + User ID
    sh.setColumnWidth(2,220); sh.setColumnWidth(4,240); sh.setColumnWidth(11,260);
  }
  return sh;
}

/* v2.14 - ลบแถวในแท็บ "เข้าใช้งาน" (ล้างแถวทดสอบ/ซ้ำ) - ลบได้เฉพาะแถวที่เบอร์ตรงกับที่ระบุ */
function pingDeleteRows_(d){
  var phone = String((d && d.phone) || '').replace(/\D/g,'');
  var code  = String((d && d.shopCode) || (d && d.code) || '').trim();   // v2.16: ลบด้วยรหัสร้านก็ได้
  if (!phone && !code) return { ok:false, error:'need phone or shopCode' };
  var lock = _bgLock_(); if (lock && !lock.tryLock(15000)) return { ok:false, error:'busy' };
  try {
    var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
    var sh = ss.getSheetByName(PING_SHEET_NAME); if (!sh) return { ok:false, error:'no sheet' };
    var last = sh.getLastRow(); if (last < 2) return { ok:true, deleted:[] };
    var v = sh.getRange(2,1,last-1,3).getValues(), done = [];   // รหัสร้าน | ชื่อร้าน | เบอร์โทร
    for (var i = v.length-1; i >= 0; i--) {
      var hitPh = phone && _phEq_(v[i][2], phone);
      var hitCd = code && String(v[i][0]||'').trim() === code;
      if (hitPh || hitCd) { sh.deleteRow(i+2); done.push(i+2); }
    }
    SpreadsheetApp.flush();
    return { ok:true, deleted:done };
  } finally { try{ if(lock) lock.releaseLock(); }catch(_){} }
}

/* v2.15 — ตัวช่วย 3 ตัวที่ต้องมี ไม่งั้นแถวซ้ำ/ลบไม่ออก (เจอจริงตอนทดสอบ 02/09) */
function _pingTxt_(v){ var s=String(v==null?'':v).trim(); return /^\d+$/.test(s) ? ("'"+s) : s; }   // เขียนเลขเป็น "ข้อความ" กันชีทแปลงเป็นตัวเลขแล้ว 0 นำหน้าหาย
/* 🔢 v2.29 — กันหมายเหตุ "ตัวเลขล้วน" โดนชีทแปลงเป็นตัวเลข (13.30 → 13.3 · 14.00 → 14)
   ลูกค้าชอบพิมพ์เวลานัดรับเป็นตัวเลขเปล่า ๆ → ตอนพิมพ์ใบจองอ่านแล้วเพี้ยน
   ' นำหน้า = บังคับเป็นข้อความ (ตัวเครื่องหมายไม่แสดงในเซลล์) */
function _noteTxt_(v){
  var s = String(v == null ? '' : v).trim();
  return (s && /^[\d.,]+$/.test(s)) ? ("'" + s) : s;
}
function _pingWhen_(v){ return (v instanceof Date) ? Utilities.formatDate(v,'Asia/Bangkok','dd/MM/yyyy HH:mm') : String(v==null?'':v); }
function _phEq_(a,b){ a=String(a||'').replace(/\D/g,''); b=String(b||'').replace(/\D/g,'');
  if(!a||!b) return false;
  return a===b || (a.length>=8 && b.length>=8 && (a.slice(-9)===b.slice(-9)));   // เผื่อแถวเก่าที่ 0 นำหน้าหายไปแล้ว
}

function handlePing(d){
  var code = String((d && d['shopCode']) || '').trim();
  var phone = String((d && d['phone']) || '').replace(/\D/g,'');
  var uid = String((d && d['uid']) || '').trim();
  var name = String((d && d['customerName']) || '').trim();
  if (!code && !phone && !uid) return { ok:false, error:'no shop key' };

  var lock = _bgLock_();
  if (lock && !lock.tryLock(5000)) return { ok:true, skipped:'busy' };   // คิวไม่ว่าง = ข้าม ห้ามหน่วงลูกค้า
  try {
    var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
    var sh = ensurePingSheet_(ss);
    var now = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'dd/MM/yyyy HH:mm');
    var last = sh.getLastRow(), found = -1, cnt = 0, first = now;

    if (last > 1) {
      var keys = sh.getRange(2,1,last-1,4).getValues();   // รหัสร้าน | ชื่อร้าน | เบอร์โทร | User ID
      /* ⚠️ v2.15: ต้องหาแบบ "ไล่ลำดับ" รหัสร้าน → เบอร์ → LINE uid
         ถ้าหาแบบ OR ครั้งเดียว ร้านที่ตอนแรกยังไม่มีรหัส (ลงทะเบียนใหม่) พอได้รหัสมาทีหลังจะกลายเป็นคนละร้าน = แถวซ้ำ */
      function scan(f){ for (var i = keys.length-1; i >= 0; i--) if (f(keys[i])) return i + 2; return -1; }
      if (code)  found = scan(function(k){ return String(k[0]||'').trim() === code; });
      if (found < 0 && phone) found = scan(function(k){ return _phEq_(k[2], phone); });
      if (found < 0 && uid)   found = scan(function(k){ return String(k[3]||'').trim() === uid; });
    }
    /* ⚠️ v2.16 — "เติม ไม่ทับ": ค่าที่ส่งมาว่าง = เก็บของเดิมไว้
       ร้านเดียวกันเข้าคนละทางส่งข้อมูลไม่เท่ากัน (ล็อกอิน LINE = ไม่มีเบอร์ · ล็อกอินเบอร์ = ไม่มี uid)
       ถ้าเขียนทับทั้งแถวทุกครั้ง เบอร์/uid ที่เคยรู้จะถูกลบทิ้ง แล้วรอบหน้าจับร้านเดิมไม่เจอ = แถวซ้ำ (เจอจริงตอนทดสอบ) */
    var curRow = [];
    for (var z = 0; z < PING_HEAD.length; z++) curRow.push('');
    if (found > 0) {
      curRow = sh.getRange(found,1,1,PING_HEAD.length).getValues()[0];
      first = _pingWhen_(curRow[5]) || now;   // ⚠️ v2.15: ชีทแปลงวันที่เป็น Date object — ต้องแปลงกลับเป็นข้อความก่อนเขียนทับ
      cnt = Number(curRow[7]) || 0;
    }
    function mrg(i, v){ var s = String(v == null ? '' : v).trim(); return s || String(curRow[i] == null ? '' : curRow[i]).trim(); }
    cnt++;
    var row = [ _pingTxt_(mrg(0, code)), mrg(1, name), _pingTxt_(mrg(2, phone)), _pingTxt_(mrg(3, uid)),
                mrg(4, (d && d.kind)), first, now, cnt,
                mrg(8, (d && d.via)), mrg(9, (d && d.ver)),
                mrg(10, String((d && d.device) || '').slice(0,120)) ];
    if (found > 0) sh.getRange(found,1,1,PING_HEAD.length).setValues([row]);
    else           sh.appendRow(row);
    return { ok:true, row:(found>0?found:sh.getLastRow()), count:cnt, first:String(first), last:now };
  } catch(e) {
    try { Logger.log('[ping] ' + e); } catch(_){}
    return { ok:false, error:String(e) };
  } finally { try { if(lock) lock.releaseLock(); } catch(_){} }
}

/* ═══ 📋 v1.96 — ความยินยอม PDPA (แอป v4.39) ═══
 * เขียนแท็บ "PDPA" ในไฟล์ออเดอร์ (สร้างเองถ้ายังไม่มี) — 1 ร้าน = 1 แถวต่อเวอร์ชันนโยบาย
 * กดยอมรับซ้ำ/เปิดแอปใหม่ = อัปเดตเวลาในแถวเดิม ไม่เพิ่มแถว (แอปยิงซ้ำได้ปลอดภัย)
 * ใช้คิว "งานเบื้องหลัง" (_bgLock_) ห้ามไปแย่ง ScriptLock ของการเขียนออเดอร์ (บทเรียน v1.94)
 * คอลัมน์: วัน | เวลา | ชื่อร้าน | รหัสร้าน | เบอร์โทร | User ID | ช่องทาง | เวอร์ชันนโยบาย | อุปกรณ์ | อัปเดตล่าสุด */
var PDPA_SHEET_NAME = 'PDPA';
var PDPA_HEAD = ['วัน','เวลา','ชื่อร้าน','รหัสร้าน','เบอร์โทร','User ID','ช่องทาง','เวอร์ชันนโยบาย','อุปกรณ์','อัปเดตล่าสุด'];
function pdpaSheet_(ss){
  var sh = ss.getSheetByName(PDPA_SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(PDPA_SHEET_NAME);
    sh.getRange(1, 1, 1, PDPA_HEAD.length).setValues([PDPA_HEAD]).setFontWeight('bold');
    sh.setFrozenRows(1);
    sh.getRange(1, 5, sh.getMaxRows(), 1).setNumberFormat('@');   // เบอร์โทร = ข้อความ (0 นำหน้าไม่หาย)
    sh.getRange(1, 4, sh.getMaxRows(), 1).setNumberFormat('@');   // รหัสร้าน = ข้อความ
  }
  return sh;
}
function handlePdpaConsent(d){
  var phone = String((d && d.phone) || '').replace(/\D/g, '');
  var name  = String((d && d.customerName) || '').trim();
  if (!phone && !name) return { ok:false, error:'no shop' };
  var ver = String((d && d.pdpaVer) || 'v1').trim();
  var lk = _bgLock_();
  try { if (lk) lk.tryLock(15000); } catch(e){}
  try {
    var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
    var sh = pdpaSheet_(ss);
    var tz = Session.getScriptTimeZone() || 'Asia/Bangkok', now = new Date();
    var row = [ Utilities.formatDate(now, tz, 'dd/MM/yyyy'), Utilities.formatDate(now, tz, 'HH.mm'),
                name, String((d && d.shopCode) || '').trim(), phone, String((d && d.uid) || '').trim(),
                String((d && d.channel) || '').trim(), ver, String((d && d.device) || '').slice(0,120),
                Utilities.formatDate(now, tz, 'dd/MM/yyyy HH.mm') ];
    /* ⚠️ v1.97: เบอร์โทรในชีทต้องเป็น "ข้อความ" — appendRow แปลง '0924454711' เป็นเลข 924454711
       (0 นำหน้าหาย) แล้วตัวกันซ้ำเทียบไม่ตรง = ได้แถวใหม่ทุกครั้งที่ลูกค้าเปิดแอป
       -> ตั้งรูปแบบคอลัมน์เป็น '@' ก่อน แล้วค่อย setValues + เทียบแบบตัด 0 นำหน้าเผื่อแถวเก่า */
    var phoneN = phone.replace(/^0+/, '');
    var last = sh.getLastRow();
    if (last >= 2) {   /* หาแถวเดิม: เบอร์ (หรือชื่อร้านถ้าไม่มีเบอร์) + เวอร์ชันเดียวกัน */
      var vals = sh.getRange(2, 1, last - 1, PDPA_HEAD.length).getValues();
      for (var i = 0; i < vals.length; i++) {
        var pv = String(vals[i][4] == null ? '' : vals[i][4]).replace(/\D/g, '').replace(/^0+/, '');
        var samePhone = phoneN && pv === phoneN;
        var sameName  = !phone && name && String(vals[i][2] || '').trim() === name;
        if ((samePhone || sameName) && String(vals[i][7] || '').trim() === ver) {
          sh.getRange(i + 2, 10).setValue(row[9]);                       // อัปเดตล่าสุด
          if (!String(vals[i][5] || '').trim() && row[5]) sh.getRange(i + 2, 6).setValue(row[5]);   // เติม User ID ถ้าเพิ่งผูกไลน์
          return { ok:true, dup:true, message:'already consented' };
        }
      }
    }
    /* 🐛 v2.00 — เคสจริง 28/08 15:44: 3 ร้านกดยินยอมพร้อมกัน แล้ว "แถวหายไป 1 ร้าน" (mnsv)
       เหตุ: v1.97-1.99 เขียนด้วย getLastRow()+setValues และล็อกใช้ tryLock แบบ "ไม่ได้ก็เขียนต่อ"
             -> สอง execution อ่าน last ได้เลขเดียวกัน -> ตัวหลังเขียนทับตัวแรกหายเกลี้ยง
       แก้: ใช้ appendRow (ฝั่ง Google ต่อท้ายให้เองแบบอะตอมมิก แถวไม่มีทางทับกัน)
            แล้วค่อย "หาแถวของเราเอง" จาก 8 แถวท้าย เพื่อเขียนช่องข้อความ (วัน/เวลา/รหัสร้าน/เบอร์) ให้ถูกชนิด
            (appendRow แปลงสตริงตัวเลขเป็นเลขเสมอ — 0 นำหน้าหาย) */
    sh.appendRow(row);
    SpreadsheetApp.flush();
    var lastNow = sh.getLastRow(), from = Math.max(2, lastNow - 7);
    var tail = sh.getRange(from, 1, lastNow - from + 1, PDPA_HEAD.length).getValues();
    for (var t = tail.length - 1; t >= 0; t--) {
      if (String(tail[t][2] || '').trim() === name && String(tail[t][7] || '').trim() === ver) {
        var rn = from + t;
        sh.getRange(rn, 1, 1, 2).setNumberFormat('@').setValues([[row[0], row[1]]]);        // วัน + เวลา
        sh.getRange(rn, 4, 1, 2).setNumberFormat('@').setValues([[row[3], row[4]]]);        // รหัสร้าน + เบอร์โทร
        sh.getRange(rn, 10).setNumberFormat('@').setValue(row[9]);
        break;
      }
    }
    return { ok:true, message:'consent saved' };
  } catch(e) {
    try { Logger.log('[pdpa] ' + e); } catch(_){}
    return { ok:false, error:String(e) };
  } finally { if (lk) { try { lk.releaseLock(); } catch(e){} } }
}


/* 🗑️ v1.98 — ถอนความยินยอม / ลบแถวในแท็บ PDPA
   ใช้ 2 กรณี: ① ลูกค้าขอถอนความยินยอม (เป็นสิทธิที่เขียนไว้ในนโยบายข้อ 6)
                ② แอดมินลบแถวทดสอบ
   ระบุด้วยเบอร์โทร (ตัด 0 นำหน้าก่อนเทียบ) · ver ว่าง = ลบทุกเวอร์ชันของเบอร์นั้น
   คืน rows ที่เหลือของเบอร์นั้นให้ตรวจได้ว่าเก็บค่าอะไรไว้จริง */
function handlePdpaWithdraw(d){
  var phone = String((d && d.phone) || '').replace(/\D/g, '').replace(/^0+/, '');
  var ver   = String((d && d.pdpaVer) || '').trim();
  if (!phone) return { ok:false, error:'no phone' };
  var lk = _bgLock_();
  try { if (lk) lk.tryLock(15000); } catch(e){}
  try {
    var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
    var sh = ss.getSheetByName(PDPA_SHEET_NAME);
    if (!sh) return { ok:true, deleted:0, message:'no PDPA sheet' };
    var last = sh.getLastRow(); if (last < 2) return { ok:true, deleted:0 };
    var vals = sh.getRange(2, 1, last - 1, PDPA_HEAD.length).getValues();
    var del = [], keep = [];
    for (var i = 0; i < vals.length; i++) {
      var pv = String(vals[i][4] == null ? '' : vals[i][4]).replace(/\D/g, '').replace(/^0+/, '');
      var hit = (pv === phone) && (!ver || String(vals[i][7] || '').trim() === ver);
      if (hit) del.push(i + 2); else keep.push(String(vals[i][2] || '') + ' / ' + pv);
    }
    for (var j = del.length - 1; j >= 0; j--) sh.deleteRow(del[j]);   /* ลบจากล่างขึ้นบน เลขแถวไม่เลื่อน */
    return { ok:true, deleted:del.length, left:keep.length };
  } catch(e) {
    return { ok:false, error:String(e) };
  } finally { if (lk) { try { lk.releaseLock(); } catch(e){} } }
}

function _supaAlert_(msg, detail, title) {   /* v1.90: title เลือกได้ — เดิมทุกเรื่องขึ้น "Supabase mirror ล้ม" ชวนตกใจผิดเรื่อง */
  try { Logger.log('[supaSync] ❌ ' + msg + ' | ' + String(detail||'').slice(0,300)); } catch(e){}
  /* ⭐ v1.41: กันสแปม — เดิมใช้ ScriptProperties (อ่านแล้วค่อยเขียน) พอหลาย execution ยิงพร้อมกัน
     ทุกตัวอ่านค่าเก่าเหมือนกันหมด → หลุดออกมาทั้งหมด (เจอจริง 12/08 11:35 เด้งติดกันเป็นสิบ)
     ตอนนี้: CacheService (แชร์ทุก execution · เร็ว) · คีย์แยกตามข้อความ 10 นาที
     + เพดานรวม 1 ข้อความ/นาที → ปัญหาใหม่ยังเด้งทัน แต่เรื่องเดิมไม่ท่วมห้อง */
  try {
    var _c = CacheService.getScriptCache();
    var _k = 'supaal_' + String(msg).replace(/[^A-Za-z0-9]/g, '').slice(0, 80);
    if (_c.get(_k)) return;             // ข้อความเดิม → เงียบ 10 นาที
    if (_c.get('supaal_any')) return;   // เพิ่งเด้งไปเมื่อกี้ → เว้นอย่างน้อย 1 นาที
    _c.put(_k, '1', 600);
    _c.put('supaal_any', '1', 60);
  } catch(e){}
  try {
    if (!DISCORD_WEBHOOK_ORDER || DISCORD_WEBHOOK_ORDER.indexOf('PASTE')>=0) return;
    UrlFetchApp.fetch(DISCORD_WEBHOOK_ORDER, { method:'post', contentType:'application/json',
      payload: JSON.stringify({ embeds:[{ title:String(title || '⚠️ Supabase mirror ล้ม'), description:String(msg).slice(0,1800), color:0xE03131 }] }),
      muteHttpExceptions:true });
  } catch(e){}
}

/* ▶ ⭐ v1.38/39 — ซ่อม "คลัง" (คลังเซลล์) + "คลังส่ง" ของแถวเก่าให้ตรง Data Center
   เลือก previewFixShipWarehouse() กด Run = ดูก่อนว่าจะแก้อะไรบ้าง (ไม่เขียน)
   เลือก fixShipWarehouse()        กด Run = แก้จริง + ดันขึ้น Supabase ให้ตรงกัน */
function fixShipWarehouse(){ return _fixShipWh_(false); }
function previewFixShipWarehouse(){ return _fixShipWh_(true); }
/* 🚚 v2.30 — อ่าน "คลังส่งรายร้าน" จากชีท Customer ทีเดียวทั้งชีท (ใช้กับเมนูซ่อมแถวเก่า)
   ทางเดินปกติใช้ custRouteShip_ (TextFinder + แคชต่อร้าน) ซึ่งเร็วกว่าเวลาหาร้านเดียว
   แต่ตอนไล่ซ่อมเป็นหมื่นแถว ต้องอ่านรวดเดียว — อ่านแค่ 3 คอลัมน์ (ชื่อร้าน / รหัสบีพลัส / คลังส่ง) */
function custShipWhMap_(ss){
  var out = { byCode:{}, byName:{} };
  try{
    var cust = getSheetByGid(ss, CUSTOMER_SHEET_GID); if(!cust) return out;
    var last = cust.getLastRow(); if(last<2) return out;
    var H = cust.getRange(1,1,1,cust.getLastColumn()).getValues()[0].map(function(h){return String(h).trim();});
    var nameC=H.indexOf('ชื่อร้านค้า'), codeC=H.indexOf('รหัส บีพลัส'), swhC=H.indexOf('คลังส่ง');
    if(swhC<0) return out;
    var need = Math.max(nameC, codeC, swhC) + 1;
    var V = cust.getRange(2,1,last-1,need).getValues();
    for(var i=0;i<V.length;i++){
      var w = String(V[i][swhC]||'').trim().toUpperCase(); if(!/^(W[1-4]|C4)$/.test(w)) continue;
      var c = codeC>=0 ? String(V[i][codeC]||'').trim().replace(/\.0$/,'') : '';
      var n = nameC>=0 ? String(V[i][nameC]||'').trim() : '';
      if(c && !out.byCode[c]) out.byCode[c] = w;
      if(n && !out.byName[n]) out.byName[n] = w;
    }
  }catch(e){ try{ Logger.log('[custShipWhMap_] ' + e); }catch(_){} }
  return out;
}
function _fixShipWh_(dryRun){
  var map = whMap_();
  if (!Object.keys(map.ship).length && !Object.keys(map.sell).length) { Logger.log('❌ อ่านตารางคลังจาก Data Center ไม่ได้ — ยกเลิก (ไม่แตะชีท)'); return; }
  Logger.log('Data Center: คลังเซลล์ ' + Object.keys(map.sell).length + ' รหัส · คลังส่ง ' + Object.keys(map.ship).length + ' รหัส' + (dryRun ? '  [dry-run]' : ''));
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID), grand = 0;
  [[ORDER_SHEET_NAME,'roo_sales'],[SPECIAL_ORDER_SHEET_NAME,'roo_special_sales']].forEach(function(pair){
    var sh = ss.getSheetByName(pair[0]); if(!sh) return;
    var last = sh.getLastRow(); if(last<2) return;
    var H = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0];
    function ci(n){ for(var i=0;i<H.length;i++){ if(normHead(H[i])===normHead(n)) return i; } return -1; }
    var cCode=ci('รหัสเซลล์'), cWhs=ci('คลังส่ง'), cWh=ci('คลัง'), cOid=ci('orderId');
    var cShop=ci('รหัสร้าน'), cName=ci('ชื่อร้าน');   /* v2.30: ต้องรู้ร้านของแถว เพื่อยึดคลังส่งของร้าน */
    if(cCode<0 || (cWhs<0 && cWh<0)){ Logger.log(pair[0]+': ไม่เจอคอลัมน์ รหัสเซลล์/คลัง/คลังส่ง'); return; }
    var codes = sh.getRange(2,cCode+1,last-1,1).getValues();
    var shopC = cShop>=0 ? sh.getRange(2,cShop+1,last-1,1).getValues() : null;
    var shopN = cName>=0 ? sh.getRange(2,cName+1,last-1,1).getValues() : null;
    var whs   = cWhs>=0 ? sh.getRange(2,cWhs+1,last-1,1).getValues() : null;   // คลังส่ง
    var wh    = cWh >=0 ? sh.getRange(2,cWh +1,last-1,1).getValues() : null;   // คลังเซลล์
    var oids  = cOid>=0 ? sh.getRange(2,cOid+1,last-1,1).getValues() : null;
    var n=0, nS=0, nH=0, touched={}, detail={}, chgS=[], chgH=[];   /* v2.30: จำว่าแถวไหนเปลี่ยนจริง */
    var shopMap = custShipWhMap_(ss);   /* v2.30: รหัสร้าน/ชื่อร้าน → คลังส่ง (อ่านทีเดียว) */
    Logger.log('  ชีท Customer: คลังส่งรายร้าน ' + Object.keys(shopMap.byCode).length + ' รหัส · ' + Object.keys(shopMap.byName).length + ' ชื่อ');
    for(var i=0;i<codes.length;i++){
      var c = String(codes[i][0]||'').trim(); if(!c) continue;
      var hit = false;
      if(wh){   // คลังเซลล์
        var wS = map.sell[c];
        if(wS){ var gS = String(wh[i][0]||'').trim();
          if(gS !== wS){ var kS='คลัง    '+c+' : '+(gS||'(ว่าง)')+' → '+wS; detail[kS]=(detail[kS]||0)+1; wh[i][0]=wS; nS++; hit=true; chgS[i]=true; } }
      }
      if(whs){  // คลังส่ง
        /* ⭐ v2.30: ร้านมาก่อนเซลล์ — ให้ตรงกับตอนเขียนออเดอร์ (resolveShipWh_)
           ถ้าไม่แก้ตรงนี้ พอรันเมนูซ่อม มันจะกลายเป็น "ตัวล้างค่าที่ถูกทิ้ง" */
        var _sc = shopC ? String(shopC[i][0]||'').trim().replace(/\.0$/,'') : '';
        var _sn = shopN ? String(shopN[i][0]||'').trim() : '';
        var wH = (shopMap.byCode[_sc] || shopMap.byName[_sn] || map.ship[c]);
        if(wH){ var gH = String(whs[i][0]||'').trim();
          if(gH !== wH){ var kH='คลังส่ง '+c+' : '+(gH||'(ว่าง)')+' → '+wH; detail[kH]=(detail[kH]||0)+1; whs[i][0]=wH; nH++; hit=true; chgH[i]=true; } }
      }
      chgS[i] = !!chgS[i]; chgH[i] = !!chgH[i];
      if(hit){ n++; if(oids){ var o=String(oids[i][0]||'').trim(); if(o) touched[o]=1; } }
    }
    Logger.log(pair[0] + ' : ต้องแก้ ' + n + ' แถว  (คลัง ' + nS + ' · คลังส่ง ' + nH + ')');
    for(var k2 in detail) Logger.log('    ' + k2 + '   → ' + detail[k2] + ' แถว');
    if(!n || dryRun) return;
    /* ⚠️ v2.30: เดิมเขียน "ทั้งคอลัมน์" ด้วย setValues — ถ้ามีคนกดสั่งอยู่ตอนรัน
       ค่าที่อ่านมาก่อนหน้าจะทับแถวที่เพิ่งเขียนใหม่ทิ้ง → เขียนเฉพาะช่วงที่เปลี่ยนจริง */
    if(wh)  _writeRuns_(sh, cWh +1, 2, wh.map(function(r){return r[0];}),  chgS);
    if(whs) _writeRuns_(sh, cWhs+1, 2, whs.map(function(r){return r[0];}), chgH);
    SpreadsheetApp.flush();
    grand += n;
    var done=0, t0=new Date().getTime();   // ดันขึ้น Supabase เฉพาะบิลที่แตะ
    for(var o2 in touched){
      if(new Date().getTime()-t0 > 240000){ Logger.log('  ⏱ ใกล้หมดเวลา — sync ไปได้ '+done+' บิล (กด Run ซ้ำได้ ปลอดภัย)'); break; }
      try{ syncOrderIdToSupabase(sh, null, o2, pair[1]); done++; }catch(e){}
    }
    Logger.log('  sync ขึ้น Supabase แล้ว ' + done + ' บิล');
  });
  Logger.log(dryRun ? '(dry-run — ไม่ได้เขียนอะไรลงชีท)' : ('✅ เสร็จ — แก้ทั้งหมด ' + grand + ' แถว'));
}

/* ▶ ⭐ v1.40 — เติม "รหัสบรรทัด" ให้แถวเก่าในชีท (แถวที่ lineId ยังเป็น LINE userId / ว่าง)
   previewFixLineIds() = ดูก่อนไม่เขียน · fixLineIds() = เขียนจริง
   *แตะเฉพาะคอลัมน์ lineId* · แถวที่มีรหัสบรรทัดถูกต้องอยู่แล้วไม่ยุ่ง (รันซ้ำได้ ปลอดภัย)
   ⚠️ ทำเฉพาะ "ชีท" เท่านั้น (เร็ว จบในรันเดียว) — ฝั่ง Supabase ค่อยตามทีหลัง */
function fixLineIds(){ return _fixLineIds_(false); }
function previewFixLineIds(){ return _fixLineIds_(true); }
function _fixLineIds_(dryRun){
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID), grand = 0;
  [ORDER_SHEET_NAME, SPECIAL_ORDER_SHEET_NAME].forEach(function(name){
    var sh = ss.getSheetByName(name); if(!sh) return;
    var last = sh.getLastRow(); if(last<2) return;
    var H = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0];
    function ci(n){ for(var i=0;i<H.length;i++){ if(normHead(H[i])===normHead(n)) return i; } return -1; }
    var cOid=ci('orderId'), cLid=ci('lineId');
    if(cOid<0 || cLid<0){ Logger.log(name+': ไม่เจอคอลัมน์ orderId/lineId'); return; }
    var oids = sh.getRange(2,cOid+1,last-1,1).getValues();
    var lids = sh.getRange(2,cLid+1,last-1,1).getValues();
    // รอบแรก: หาเลขสูงสุดที่ "ถูกต้องอยู่แล้ว" ของแต่ละบิล
    var maxSeq = {};
    for(var i=0;i<oids.length;i++){
      var o = String(oids[i][0]||'').trim(); if(!o) continue;
      var n = _lineSeqOf_(lids[i][0], o);
      if(n > (maxSeq[o]||0)) maxSeq[o] = n;
    }
    // รอบสอง: เติมให้แถวที่ยังไม่มีรหัสบรรทัด (เรียงตามลำดับแถวในชีท)
    var fixed = 0, bills = {};
    for(var j=0;j<oids.length;j++){
      var o2 = String(oids[j][0]||'').trim(); if(!o2) continue;
      if(_lineSeqOf_(lids[j][0], o2)) continue;             // มีรหัสถูกต้องแล้ว → ข้าม
      var nx = (maxSeq[o2]||0) + 1; maxSeq[o2] = nx;
      lids[j][0] = o2 + '-' + (nx < 1000 ? ('00'+nx).slice(-3) : String(nx));
      fixed++; bills[o2] = 1;
    }
    Logger.log(name + ' : เติมรหัสบรรทัด ' + fixed + ' แถว (' + Object.keys(bills).length + ' บิล)');
    if(!fixed || dryRun) return;
    sh.getRange(2,cLid+1,lids.length,1).setNumberFormat('@').setValues(lids);
    SpreadsheetApp.flush();
    grand += fixed;
  });
  Logger.log(dryRun ? '(dry-run — ไม่ได้เขียนอะไร)' : ('✅ เสร็จ — เติมรหัสบรรทัดรวม ' + grand + ' แถว'));
}

/* ▶ ⭐ v1.43 — ล้าง "แถวเบิ้ล" ใน Supabase ของบิลที่ตรวจพบ (12/08)
   วิธี: เรียก mirror เดิมทีละบิล = ลบของบิลนั้นทิ้งแล้วเขียนใหม่จากชีท → จำนวนแถวตรงชีทเป๊ะ
   ปลอดภัย: ชีทคือตัวจริงและมีข้อมูลครบอยู่แล้ว · แถวที่ "จัดแล้ว" ถูกล็อกไว้ (v1.32) ไม่หาย
   รันซ้ำได้ · บิลไหนปกติอยู่แล้วก็แค่เขียนทับด้วยค่าเดิม */
var DUP_BILLS_ORDER = [   // ชีท "order" → roo_sales
  'ORD1786341063221',   // ร้าน มณีรัตน์(หาดเจ้าสำราญ)  เกิน 58 แถว
  'ORD1786369097991',   // ร้านอั้ม (คลองขุดใหม่)        เกิน 7 แถว
  'ORD1785732653661',   // ร้าน วันชัยยา(บางโทรัด)       เกิน 3 แถว
  'ORD1786429097466',   // ร้านโชคมีชัยค้าข้าว           เกิน 3 แถว
  'ORD1786498149329',   // นำชัย(ติดปั้ม ปตท.บ้านไร่)    เกิน 2 แถว
  'ORD1786492109573',   // ธนพร มาร์เก็ต(หนองพันจันทร์)  เกิน 1 แถว
  'ORD1785469854746'    // ร้านเจ๊เล็ก (ห้วยกระบอก)
];
var DUP_BILLS_SPECIAL = [ // ชีท "Order ร้านส่ง" → roo_special_sales
  'ORD1786182088151'    // นางวัชรี เหมือนท่าไม้  เกิน 186 แถว
];
/* บิลที่ "ไม่มีในชีทแล้ว" แต่ยังค้างใน Supabase — ทำให้ดึงออเดอร์แล้วเจอของเกิน
   ⚠️ รัน fixOrphanBills() = ลบทิ้งอย่างเดียว เอากลับไม่ได้ (ชีทไม่มีให้เขียนคืน) */
var ORPHAN_BILLS_ORDER = [
  'ORD1785732893283',   // mnsv💫  81 แถว (อนุมัติ · 03/08)
  'ORD1785809338332',   // ร้านทดสอบระบบ (ลบได้)  2 แถว (04/08)
  'ORD1786105030919',   // mnsv💫  3 แถว (รออนุมัติ · 07/08)
  'ORD1785817635478'    // จอยปรมาภรณ์  8 แถว (อนุมัติ · 04/08)
];

function fixDupBills(){
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID), n = 0;
  [[ORDER_SHEET_NAME,'roo_sales',DUP_BILLS_ORDER],[SPECIAL_ORDER_SHEET_NAME,'roo_special_sales',DUP_BILLS_SPECIAL]].forEach(function(t){
    var sh = ss.getSheetByName(t[0]); if(!sh){ Logger.log('ไม่เจอชีท '+t[0]); return; }
    var headers = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0];
    t[2].forEach(function(oid){
      try { syncOrderIdToSupabase(sh, headers, oid, t[1]); n++; Logger.log('  ✓ ' + oid + ' → ' + t[1]); }
      catch(e){ Logger.log('  ✗ ' + oid + ' : ' + e); }
    });
  });
  Logger.log('✅ ซ่อมแถวเบิ้ลเสร็จ ' + n + ' บิล (เขียนทับจากชีท)');
}

function fixOrphanBills(){
  if(!SUPABASE_URL || SUPABASE_URL.indexOf('PASTE')>=0){ Logger.log('ยังไม่ตั้ง SUPABASE'); return; }
  var HW = { apikey:SUPABASE_KEY, Authorization:'Bearer '+SUPABASE_KEY, Prefer:'return=minimal' };
  var n = 0;
  ORPHAN_BILLS_ORDER.forEach(function(oid){
    try {
      var r = UrlFetchApp.fetch(SUPABASE_URL + '/rest/v1/roo_sales?orderId=eq.' + encodeURIComponent(oid),
                                { method:'delete', headers:HW, muteHttpExceptions:true });
      Logger.log('  ' + (r.getResponseCode()<300 ? '✓' : '✗ HTTP '+r.getResponseCode()) + ' ลบ ' + oid);
      if(r.getResponseCode()<300) n++;
    } catch(e){ Logger.log('  ✗ ' + oid + ' : ' + e); }
  });
  Logger.log('✅ ลบบิลที่ไม่มีในชีทแล้ว ' + n + ' บิล');
}

/* ═══════════════════════════════════════════════════════════════════
   🍺 v1.54 — เก็บกวาด "เหล้าข้ามเขต" ที่ค้างอยู่ในตะกร้าลูกค้า

   ที่มา: กฎห้ามขายสุรา/เบียร์ข้ามเขต (CAT BU = Bplus Thaibev Al ขายได้เฉพาะร้านใน
   สมุทรสงคราม/นครปฐม) เพิ่งออกในแอป v3.84/v3.85 เมื่อ 11/08/2026
   ของที่ลูกค้า "ใส่ตะกร้าไว้ก่อนหน้านั้น" ยังค้างเป็นแถว "รออนุมัติ" อยู่ในชีท
   = ตะกร้าร่วมของร้านยังมีของที่ขายให้เค้าไม่ได้ (เจอจริง 13/08: ร้านคุณประยงค์ (โรงเข้)
     จ.สมุทรสาคร มีรวงข้าว ป๊อกเทล 5% ค้าง 2 รายการ ใส่ไว้ 10/08 18.35)

   ทำอะไร: มาร์คแถวพวกนั้นเป็น "ไม่อนุมัติ" (เหมือนตอนลูกค้ากดลบเอง — ไม่ลบแถว เก็บประวัติไว้)
           แล้ว sync Supabase ให้ตรง

   ⚠️ กติกาความปลอดภัย: **ร้านที่ไม่รู้จังหวัด = ไม่แตะ**
      (ฝั่งแอปเลือก "ซ่อนไว้ก่อน" เมื่อไม่รู้จังหวัด แต่การ "ลบของในตะกร้าลูกค้า" ต้องมั่นใจ 100%)

   วิธีใช้: เมนู 🛠️ ซ่อมข้อมูล ในชีท → "👀 ดูก่อน" แล้วค่อย "🍺 เอาออกจากตะกร้า"
   ═══════════════════════════════════════════════════════════════════ */
var AL_PROV_OK_GS = ['สมุทรสงคราม','นครปฐม'];   // จังหวัดที่มีใบอนุญาต (ตรงกับ AL_PROV_OK ในแอป)
function _provKey_(s){
  return String(s==null?'':s).trim().replace(/^(ต\.|อ\.|จ\.|ตำบล|อำเภอ|จังหวัด)\s*/,'').replace(/\s+/g,'');
}
/* รายชื่อ+บาร์โค้ดของสินค้าที่ CAT BU = Bplus Thaibev Al (ดึงจาก Stocksync ผ่าน gviz where → ได้แค่ ~100 แถว ไม่ใช่ทั้งชีท 28MB) */
function alcoholSet_(){
  var out = { names:{}, codes:{}, n:0 };
  try {
    var base = 'https://docs.google.com/spreadsheets/d/16mYDqAqqJma-_0vCIAajy6bcjdOZ7F6VagxkdkqAB2I/gviz/tq?tqx=out:csv&gid=635140262&tq=';
    var head = Utilities.parseCsv(UrlFetchApp.fetch(base + encodeURIComponent('select * limit 1')).getContentText())[0];
    function L(name){                                  // ชื่อคอลัมน์ → ตัวอักษร (A,B,..,AA) เผื่อคอลัมน์ถูกย้าย
      var i = -1;
      for (var k=0;k<head.length;k++){ if (normHead(head[k])===normHead(name)) { i=k; break; } }
      if (i<0) return '';
      var s='', n=i+1;
      while (n){ s = String.fromCharCode(65 + ((n-1)%26)) + s; n = Math.floor((n-1)/26); }
      return s;
    }
    var cN=L('PRODUCT NAME'), cB=L('CAT BU'), cCS=L('CODE CS'), cPA=L('CODE PA'), cEA=L('CODE EA');
    if (!cN || !cB) { Logger.log('[alcoholSet_] หาคอลัมน์ PRODUCT NAME / CAT BU ไม่เจอ'); return out; }
    var pick = [cN,cCS,cPA,cEA].filter(String).join(',');
    var rows = Utilities.parseCsv(UrlFetchApp.fetch(base + encodeURIComponent("select "+pick+" where "+cB+" = 'Bplus Thaibev Al'")).getContentText());
    for (var i=1;i<rows.length;i++){
      var r = rows[i];
      var nm = String(r[0]||'').trim(); if (nm) { out.names[nm]=1; out.n++; }
      for (var k=1;k<r.length;k++){ var v=String(r[k]||'').trim(); if (v) out.codes[v]=1; }
    }
  } catch(e){ Logger.log('[alcoholSet_] ' + e); }
  return out;
}
/* จังหวัดของร้าน: ชีทลงทะเบียน (ชื่อร้าน/รหัสร้าน → จังหวัด) + ชีท Customer (รหัสบีพลัส → จังหวัดท้ายสุดของ "ต.,อ.,จ.")
   ลำดับเดียวกับ custProvince() ในแอป */
function shopProvince_(){
  var byName={}, byCode={};
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  try {
    var reg = getSheetByGid(ss, REG_SHEET_GID), lr = reg ? reg.getLastRow() : 0;
    if (reg && lr>=2){
      var H = reg.getRange(1,1,1,reg.getLastColumn()).getValues()[0];
      function c(n){ for(var i=0;i<H.length;i++){ if(normHead(H[i])===normHead(n)) return i; } return -1; }
      var iN=c('ชื่อ / ร้านค้า'), iP=c('จังหวัด'), iC=c('รหัสร้าน');
      if (iN>=0 && iP>=0){
        var V = reg.getRange(2,1,lr-1,reg.getLastColumn()).getValues();
        for (var i=0;i<V.length;i++){
          var p=String(V[i][iP]||'').trim(); if(!p) continue;
          var nm=String(V[i][iN]||'').trim(); if(nm && !byName[nm]) byName[nm]=p;
          var cd=iC>=0?String(V[i][iC]||'').trim():''; if(cd && !byCode[cd]) byCode[cd]=p;
        }
      }
    }
  } catch(e){ Logger.log('[shopProvince_] reg: '+e); }
  try {
    var cus = getSheetByGid(ss, CUSTOMER_SHEET_GID), lc = cus ? cus.getLastRow() : 0;
    if (cus && lc>=2){
      var H2 = cus.getRange(1,1,1,cus.getLastColumn()).getValues()[0];
      function c2(n){ for(var i=0;i<H2.length;i++){ if(normHead(H2[i])===normHead(n)) return i; } return -1; }
      var jC=c2('รหัส บีพลัส'), jA=c2('ต.,อ.,จ. ขอพร');
      if (jC>=0 && jA>=0){
        var V2 = cus.getRange(2,1,lc-1,cus.getLastColumn()).getValues();
        for (var k=0;k<V2.length;k++){
          var cd2=String(V2[k][jC]||'').trim(); if(!cd2 || byCode[cd2]) continue;
          var parts=String(V2[k][jA]||'').split(',');
          var last=parts.length>=3 ? String(parts[parts.length-1]||'').trim() : '';
          if (last) byCode[cd2]=last;
        }
      }
    }
  } catch(e){ Logger.log('[shopProvince_] customer: '+e); }
  return { byName:byName, byCode:byCode };
}
function previewClearBlockedAlcohol(){ return _clearBlockedAlcohol_(true); }
function clearBlockedAlcohol(){ return _clearBlockedAlcohol_(false); }
function _clearBlockedAlcohol_(dryRun){
  var AL = alcoholSet_();
  if (!AL.n){ Logger.log('❌ ดึงรายการสินค้าเหล้าจาก Stocksync ไม่ได้ — ยกเลิก (ไม่แตะข้อมูล)'); return 'ดึงรายการสินค้าไม่ได้ ยังไม่ได้แก้อะไร'; }
  Logger.log('สินค้า CAT BU = Bplus Thaibev Al : ' + AL.n + ' รายการ');
  var PV = shopProvince_(), OKp = {};
  AL_PROV_OK_GS.forEach(function(p){ OKp[_provKey_(p)] = 1; });
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var sheets = [ ss.getSheetByName(ORDER_SHEET_NAME) || getSheetByGid(ss, ORDER_SHEET_GID),
                 ss.getSheetByName(SPECIAL_ORDER_SHEET_NAME) || getSheetByGid(ss, SPECIAL_ORDER_SHEET_GID) ];
  var total=0, skipped=0, lines=[], touched={};
  sheets.forEach(function(sh){
    if (!sh) return;
    var last = sh.getLastRow(); if (last<2) return;
    var H = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0];
    function c(n){ for(var i=0;i<H.length;i++){ if(normHead(H[i])===normHead(n)) return i; } return -1; }
    var iSt=c('สถานะอนุมัติ'), iNm=c('ชื่อสินค้า'), iBc=c('Barcode'), iShop=c('ชื่อร้าน'), iCode=c('รหัสร้าน'), iOid=c('orderId'), iQty=c('จำนวน'), iUnit=c('หน่วย');
    if (iSt<0 || iNm<0 || iShop<0) return;
    var V = sh.getRange(2,1,last-1,sh.getLastColumn()).getValues();
    var col = sh.getRange(2, iSt+1, V.length, 1).getValues();   // อ่านคอลัมน์สถานะมาทั้งก้อน แล้วเขียนกลับครั้งเดียว
    var hit = 0;
    for (var r=0;r<V.length;r++){
      if (String(V[r][iSt]||'').trim() !== 'รออนุมัติ') continue;
      var nm = String(V[r][iNm]||'').trim(), bc = iBc>=0 ? String(V[r][iBc]||'').trim() : '';
      if (!(AL.names[nm] || (bc && AL.codes[bc]))) continue;                       // ไม่ใช่เหล้า → ข้าม
      var shop = String(V[r][iShop]||'').trim(), code = iCode>=0 ? String(V[r][iCode]||'').trim() : '';
      var prov = PV.byName[shop] || (code && PV.byCode[code]) || '';
      if (!prov){ skipped++; lines.push('  ⏭️ ข้าม (ไม่รู้จังหวัด) : ' + shop + ' | ' + nm); continue; }   // ⚠️ ไม่รู้จังหวัด = ไม่แตะ
      if (OKp[_provKey_(prov)]) continue;                                          // อยู่ในเขตขายได้ → ปล่อยไว้
      hit++; total++;
      lines.push('  ' + (dryRun?'👀':'✂️') + ' ' + shop + ' (' + prov + ') | ' + nm +
                 ' x' + (iQty>=0?V[r][iQty]:'?') + ' ' + (iUnit>=0?V[r][iUnit]:'') +
                 ' | ' + (iOid>=0?V[r][iOid]:''));
      col[r][0] = 'ไม่อนุมัติ';
      if (iOid>=0){ var oid=String(V[r][iOid]||'').trim(); if(oid) touched[oid] = (sh.getName()===SPECIAL_ORDER_SHEET_NAME) ? 'roo_special_sales' : 'roo_sales'; }
    }
    if (hit && !dryRun){
      sh.getRange(2, iSt+1, col.length, 1).setValues(col);
      SpreadsheetApp.flush();
      for (var oid2 in touched){                                                    // มิเรอร์ให้ Supabase ตรงกับชีท
        try { syncOrderIdToSupabase(sh, null, oid2, touched[oid2]); } catch(e){ Logger.log('  ⚠️ sync Supabase ' + oid2 + ' : ' + e); }
      }
    }
  });
  Logger.log(lines.length ? lines.join('\n') : '  (ไม่เจอรายการที่เข้าเงื่อนไข)');
  var msg = (dryRun ? '👀 ดูก่อน: จะเอาออก ' : '✅ เอาออกจากตะกร้าแล้ว ') + total + ' รายการ' +
            (skipped ? ' · ข้ามเพราะไม่รู้จังหวัด ' + skipped + ' รายการ' : '');
  Logger.log(msg);
  return msg;
}
function menuPreviewClearAl(){ _menuRun_('ดูก่อน: เหล้าข้ามเขตในตะกร้า', function(){ return previewClearBlockedAlcohol(); }); }
function menuClearAl(){ _menuRun_('เอาเหล้าข้ามเขตออกจากตะกร้า', function(){ return clearBlockedAlcohol(); }); }

/* ═══════════════════════════════════════════════════════════════════
   🔢 v1.58 — ซ่อม "เลขกลุ่มบิล" ของร้านวัชรี ให้ตรงกฎใหม่ (แอป v3.97)
   ใช้กับบิลที่ลูกค้ากดยืนยัน "ก่อน" v3.97 ขึ้น live (เลขยังเป็นแบบเก่า)
     เก่า: 1=เครดิต+VAT Yes · 2=เครดิต+VAT No · 3=ปกติ+VAT Yes · 4=ปกติ+VAT No
     ใหม่: 1=ปกติ+VAT Yes  · 2=เครดิต+VAT Yes · 3=ปกติ+VAT No  · 4=เครดิต+VAT No
   ⚠️ **ไม่ได้ใช้วิธี "สลับเลข" (1→2,2→4,3→1,4→3)** เพราะรันซ้ำสองรอบข้อมูลจะเละ
      → คำนวณใหม่จากของจริงทุกครั้ง: เครดิต/ปกติ อ่านจาก "ชื่อร้าน" ในแถว · VAT อ่านจาก Stocksync ด้วยบาร์โค้ด
      = **รันกี่รอบก็ได้ผลเดิม (idempotent)** ปลอดภัยกว่ามาก
   ═══════════════════════════════════════════════════════════════════ */
/* บาร์โค้ด (ทุกระดับ CS/PA/EA) → VAT STATUS จาก Stocksync — ดึงแค่ 4 คอลัมน์ผ่าน gviz */
function vatByBarcode_(){
  var map = {}, n = 0;
  try {
    var base = 'https://docs.google.com/spreadsheets/d/16mYDqAqqJma-_0vCIAajy6bcjdOZ7F6VagxkdkqAB2I/gviz/tq?tqx=out:csv&gid=635140262&tq=';
    var head = Utilities.parseCsv(UrlFetchApp.fetch(base + encodeURIComponent('select * limit 1')).getContentText())[0];
    function L(name){
      var i=-1; for (var k=0;k<head.length;k++){ if (normHead(head[k])===normHead(name)) { i=k; break; } }
      if (i<0) return '';
      var s='', m=i+1; while (m){ s = String.fromCharCode(65 + ((m-1)%26)) + s; m = Math.floor((m-1)/26); }
      return s;
    }
    var cV=L('VAT STATUS'), cCS=L('CODE CS'), cPA=L('CODE PA'), cEA=L('CODE EA');
    if (!cV) { Logger.log('[vatByBarcode_] ไม่เจอคอลัมน์ VAT STATUS'); return map; }
    var rows = Utilities.parseCsv(UrlFetchApp.fetch(base + encodeURIComponent('select ' + [cV,cCS,cPA,cEA].filter(String).join(','))).getContentText());
    for (var i=1;i<rows.length;i++){
      var yes = String(rows[i][0]||'').trim().toLowerCase()==='yes';
      for (var k=1;k<rows[i].length;k++){ var bc=String(rows[i][k]||'').trim(); if (bc && !(bc in map)) { map[bc]=yes; n++; } }
    }
    Logger.log('[vatByBarcode_] บาร์โค้ดที่อ่านได้ ' + n + ' รายการ');
  } catch(e){ Logger.log('[vatByBarcode_] ' + e); }
  return map;
}
/* เขียนเฉพาะเซลล์ที่เปลี่ยน — รวมแถวที่ติดกันเป็นช่วงเดียว (แถวที่ไม่ได้แก้ ไม่ถูกแตะเลย) */
function _writeCells_(sh, colIdx, set, asText){
  var keys = Object.keys(set).map(Number).sort(function(a,b){ return a-b; });
  var i = 0;
  while (i < keys.length){
    var j = i;
    while (j+1 < keys.length && keys[j+1] === keys[j]+1) j++;
    var vals = [];
    for (var k=i; k<=j; k++) vals.push([ set[keys[k]] ]);
    var rng = sh.getRange(2 + keys[i], colIdx+1, vals.length, 1);
    if (asText) rng.setNumberFormat('@');
    rng.setValues(vals);
    i = j + 1;
  }
}
function previewFixWatBillGroup(){ return _fixWatBillGroup_(true); }
function fixWatBillGroup(){ return _fixWatBillGroup_(false); }
function _fixWatBillGroup_(dryRun){
  var VAT = vatByBarcode_();
  if (!Object.keys(VAT).length) { Logger.log('❌ อ่าน VAT STATUS จาก Stocksync ไม่ได้ — ยกเลิก ไม่แตะข้อมูล'); return 'อ่าน Stocksync ไม่ได้ ยังไม่ได้แก้อะไร'; }
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var sh = ss.getSheetByName(SPECIAL_ORDER_SHEET_NAME) || getSheetByGid(ss, SPECIAL_ORDER_SHEET_GID);
  if (!sh) return 'ไม่เจอชีท "' + SPECIAL_ORDER_SHEET_NAME + '"';
  var last = sh.getLastRow(); if (last < 2) return 'ชีทว่าง';
  var H = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0];
  function c(n){ for (var i=0;i<H.length;i++){ if (normHead(H[i])===normHead(n)) return i; } return -1; }
  var iN=c('ชื่อร้าน'), iG=c('วันกำหนดส่ง'), iB=c('Barcode'), iO=c('orderId'), iS=c('สถานะอนุมัติ'), iP=c('ชื่อสินค้า');
  var iBill=c('billId');   // ⭐ v1.59: ซ่อม billId ให้แตกตามกลุ่มด้วย → Pre-order Picker ดึงออกมาเป็น 4 ใบจอง
  var iT=c('รูปแบบ'), iPr=c('โปรที่ใช้');   // ⭐ v1.61: ของแถม ("ของแถมจาก <ชื่อสินค้าพ่อ>") ต้องตามกลุ่มของสินค้าพ่อ
  if (iN<0 || iG<0 || iB<0) return 'ไม่เจอคอลัมน์ที่ต้องใช้ (ชื่อร้าน/วันกำหนดส่ง/Barcode)';
  var V = sh.getRange(2,1,last-1,H.length).getValues();
  /* ⭐ v1.61 — แผนที่ "orderId + ชื่อสินค้าพ่อ → กลุ่มบิล" คำนวณจากแถว **ขาย** ก่อน 1 รอบ
     ของแถมคิดกลุ่มจาก VAT ของตัวเองไม่ได้ (ตราแมว ยาเส้น VAT No = กลุ่ม 4 แต่ของแถม น้ำปรุง VAT Yes = กลุ่ม 2)
     → ของแถมจะหลุดไปคนละใบจองกับสินค้าที่ทำให้ได้แถม (เจอจริง ORD1786182088151 14/08) */
  var parentGrp = {}, PSEP = '\u0001';   // คั่นคีย์ด้วยอักขระที่ไม่มีในข้อมูล (escape ไม่ใช่ไบต์ดิบ)
  if (iT>=0 && iPr>=0){
    for (var q=0;q<V.length;q++){
      if (String(V[q][iN]||'').indexOf('วัชรี') < 0) continue;
      if (String(V[q][iT]||'').trim() !== 'ขาย') continue;
      var qbc = String(V[q][iB]||'').trim(); if (!(qbc in VAT)) continue;
      var qcr = String(V[q][iN]||'').indexOf('(เครดิต)') >= 0;
      parentGrp[String(V[q][iO]||'').trim() + PSEP + String(V[q][iP]||'').trim()] = String(VAT[qbc] ? (qcr?2:1) : (qcr?4:3));
    }
  }
  /* ⭐ v1.60: เก็บเฉพาะ "แถวที่ต้องเปลี่ยน" แล้วเขียนทีละช่วง — **ห้ามเขียนทับทั้งคอลัมน์**
     เดิม setValues(ทั้งคอลัมน์) = ถ้ามีลูกค้ากดยืนยันระหว่างที่ฟังก์ชันกำลังรัน
     ค่าที่เพิ่งเขียนใหม่จะโดนทับด้วยค่าที่อ่านไว้ตอนต้น (เจอจริง 14/08: 1 แถวได้ billId ของบิลอื่น) */
  var gSet = {}, bSet = {};
  var chg = 0, same = 0, noVat = [], byOid = {}, moves = {}, bchg = 0, bills = {};
  for (var r=0;r<V.length;r++){
    var nm = String(V[r][iN]||'');
    if (nm.indexOf('วัชรี') < 0) continue;                       // เฉพาะร้านวัชรี
    var old = String(V[r][iG]||'').trim();
    if (!old) continue;                                          // แถวที่ไม่มีเลขกลุ่ม (ไม่อนุมัติ/draft) → ไม่แตะ
    var bc = String(V[r][iB]||'').trim();
    if (!(bc in VAT)) { noVat.push('แถว ' + (r+2) + ' ' + String(V[r][iP]||'').slice(0,26) + ' (บาร์โค้ด ' + bc + ')'); continue; }
    var credit = nm.indexOf('(เครดิต)') >= 0;
    var neo = String(VAT[bc] ? (credit?2:1) : (credit?4:3));      // ← กฎใหม่ v3.97 (คำนวณสดจากของจริง)
    var oid = String(V[r][iO]||'').trim();
    /* ⭐ v1.61 — แถว "แถม" ยึดกลุ่มของ **สินค้าพ่อ** (ที่ทำให้ได้แถม) ไม่ใช่ VAT ของตัวเอง
       คอลัมน์ "โปรที่ใช้" ของแถว แถม = "ของแถมจาก <ชื่อสินค้าพ่อ>" (เขียนโดย buildOrderItems)
       หาพ่อไม่เจอ (พ่อไม่อยู่ในบิลแล้ว/ข้อความไม่ตรงรูปแบบ) → คงกฎ VAT เดิม ไม่เดามั่ว */
    if (iT>=0 && iPr>=0 && String(V[r][iT]||'').trim()==='แถม'){
      var pr = String(V[r][iPr]||'').trim();
      if (pr.indexOf('ของแถมจาก ') === 0){
        var pg = parentGrp[oid + PSEP + pr.slice('ของแถมจาก '.length).trim()];
        if (pg) neo = pg;
      }
    }
    (byOid[oid] || (byOid[oid] = {chg:0, same:0}))[old===neo ? 'same' : 'chg']++;
    /* billId = orderId-รอบ-กลุ่ม (คำนวณสดจาก "รอบ" ที่มีอยู่เดิม → รันซ้ำได้ ไม่เพี้ยน)
       ⚠️ v1.61: เดิมเงื่อนไขนี้เขียนว่า `bcol` ซึ่ง **ไม่มีตัวแปรนี้อยู่จริง** (ตกค้างตอนเปลี่ยนชื่อเป็น iBill ใน v1.60)
       Apps Script โยน ReferenceError ทันทีที่เจอแถววัชรีแถวแรก → ฟังก์ชันตายกลางทาง ไม่ได้เขียนอะไรเลย
       = สาเหตุที่กดเมนู "ซ่อมเลขกลุ่มบิล" แล้วแถวที่ผิดยังผิดเหมือนเดิม */
    if (iBill >= 0 && String(V[r][iS]||'').trim()==='อนุมัติ'){
      var ob = String(V[r][iBill]||'').trim();
      var round = '1';
      if (oid && ob.indexOf(oid + '-') === 0){ var mm = ob.slice(oid.length+1).match(/^(\d+)/); if (mm) round = mm[1]; }
      var nb = (oid || ob) + '-' + round + '-' + neo;
      if (nb !== ob){ bSet[r] = nb; bchg++; }
      bills[nb] = (bills[nb]||0) + 1;
    }
    if (old === neo) { same++; continue; }
    moves[old + ' → ' + neo] = (moves[old + ' → ' + neo]||0) + 1;
    gSet[r] = neo; chg++;
  }
  if ((chg || bchg) && !dryRun){
    _writeCells_(sh, iG, gSet, true);                             // เลขกลุ่ม (ต้องเป็นข้อความ ไม่งั้น 1 → 31/12/1899)
    if (iBill >= 0) _writeCells_(sh, iBill, bSet, false);
    SpreadsheetApp.flush();
    for (var oid2 in byOid){                                      // มิเรอร์ให้ Supabase ตรงกับชีท
      if (!oid2) continue;   // v1.59: sync ทุกบิลที่แตะ (เปลี่ยนแค่ billId ก็ต้อง mirror)
      try { syncOrderIdToSupabase(sh, null, oid2, 'roo_special_sales'); } catch(e){ Logger.log('  ⚠️ sync Supabase ' + oid2 + ' : ' + e); }
    }
  }
  var L = [];
  L.push('════ ' + (dryRun ? '👀 ดูก่อน' : '✅ แก้แล้ว') + ' : เลขกลุ่มบิลร้านวัชรี ════');
  for (var m in moves) L.push('   กลุ่ม ' + m + '  : ' + moves[m] + ' แถว');
  L.push('   ถูกอยู่แล้ว (ไม่ต้องแก้) : ' + same + ' แถว');
  L.push('   รวมที่' + (dryRun?'จะ':'') + 'เปลี่ยน : ' + chg + ' แถว');
  L.push('   billId ที่' + (dryRun?'จะ':'') + 'เปลี่ยน : ' + bchg + ' แถว → แตกเป็น ' + Object.keys(bills).length + ' ใบ');
  for (var bb in bills) L.push('      ' + bb + '  (' + bills[bb] + ' แถว)');
  for (var o in byOid) L.push('   • ' + (o||'(ไม่มี orderId)') + ' → เปลี่ยน ' + byOid[o].chg + ' / เหมือนเดิม ' + byOid[o].same);
  if (noVat.length){ L.push('   ⚠️ หา VAT ไม่เจอ (ไม่แตะ) ' + noVat.length + ' แถว:'); L.push('      ' + noVat.slice(0,10).join(' · ')); }
  var msg = L.join('\n');
  Logger.log(msg);
  return msg;
}
function menuPreviewFixWat(){ _menuRun_('ดูก่อน: เลขกลุ่มบิลร้านวัชรี', function(){ return previewFixWatBillGroup(); }); }
function menuFixWat(){ _menuRun_('ซ่อมเลขกลุ่มบิลร้านวัชรี', function(){ return fixWatBillGroup(); }); }

/* ▶ ⭐ v1.44 — เช็คว่า "ชื่อแท็บ" กับ "gid สำรอง" ยังชี้แท็บเดียวกันอยู่ไหม (เลือกแล้วกด Run) */
function checkSheetGids(){
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  [[ORDER_SHEET_NAME, ORDER_SHEET_GID], [SPECIAL_ORDER_SHEET_NAME, SPECIAL_ORDER_SHEET_GID]].forEach(function(p){
    var byName = ss.getSheetByName(p[0]), byGid = getSheetByGid(ss, p[1]);
    Logger.log('แท็บ "' + p[0] + '"  ชื่อ→' + (byName ? 'เจอ' : '❌ ไม่เจอ') +
               '   gid ' + p[1] + '→' + (byGid ? ('เจอ ("' + byGid.getName() + '")') : '❌ ไม่เจอ') +
               '   ' + (byName && byGid && byName.getSheetId() === byGid.getSheetId() ? '✅ ตรงกัน' : '⚠️ ไม่ตรง'));
  });
}

// ▶ Backfill: re-sync ทุก orderId จากชีท → Supabase (แก้แถวที่ค้างสถานะเก่า เช่นค้าง "รออนุมัติ" ทั้งที่ลบไปแล้ว)
//   Run 1 ครั้งหลัง deploy · ถ้า order เยอะจนเกิน 6 นาที ให้ Run ซ้ำได้ (idempotent)
function resyncAllOrdersToSupabase(){
  if(!SUPABASE_URL || SUPABASE_URL.indexOf('PASTE')>=0 || !SUPABASE_KEY || SUPABASE_KEY.indexOf('PASTE')>=0){ Logger.log('ยังไม่ตั้ง SUPABASE'); return; }
  var ss=SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  [[ORDER_SHEET_NAME,'roo_sales'],[SPECIAL_ORDER_SHEET_NAME,'roo_special_sales']].forEach(function(pair){
    var sh=ss.getSheetByName(pair[0]); if(!sh) return;
    var last=sh.getLastRow(); if(last<2) return;
    var headers=sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0];
    var oidC=-1; for(var i=0;i<headers.length;i++){ if(normHead(headers[i])===normHead('orderId')){ oidC=i; break; } }
    if(oidC<0){ Logger.log(pair[0]+': ไม่เจอคอลัมน์ orderId'); return; }
    var col=sh.getRange(2,oidC+1,last-1,1).getValues();
    var seen={}, oids=[];
    for(var r=0;r<col.length;r++){ var oid=String(col[r][0]||'').trim(); if(oid && !seen[oid]){ seen[oid]=1; oids.push(oid); } }
    /* ⭐ v1.25 #22: เดิมรันซ้ำ = เริ่มหัวชีทใหม่ทุกครั้ง → พอชนลิมิต 6 นาที ท้ายชีทไม่เคยถูก sync เลย
       ตอนนี้จำจุดที่ค้างไว้ + หยุดเองก่อนหมดเวลา → กด Run ซ้ำแล้ววิ่งต่อจากเดิมจนจบ */
    var _props=PropertiesService.getScriptProperties(), _pk='resync_at_'+pair[1];
    var _start=Number(_props.getProperty(_pk)||0); if(_start>=oids.length) _start=0;
    var _t0=new Date().getTime(), _done=_start;
    for(var _i=_start;_i<oids.length;_i++){
      if(new Date().getTime()-_t0 > 270000){ break; }   // ~4.5 นาที แล้วหยุด (ลิมิต 6 นาที)
      try{ syncOrderIdToSupabase(sh, headers, oids[_i], pair[1]); }catch(e){}
      _done=_i+1;
    }
    if(_done>=oids.length){ _props.deleteProperty(_pk); Logger.log('✅ '+pair[0]+' → re-sync ครบ '+oids.length+' บิล → '+pair[1]); }
    else { _props.setProperty(_pk,String(_done)); Logger.log('⏸️ '+pair[0]+' → ทำไป '+_done+'/'+oids.length+' บิล — กด Run ซ้ำเพื่อทำต่อ'); }
  });
}

/* ═══════════════════════════════════════════════════════════════════
   ⭐ Back-fill "รหัสร้าน" ย้อนหลัง — ร้านที่ลงทะเบียน/สั่งของตอนยังไม่มีรหัส
      พอเปิดร้านใน B-Plus แล้วกรอกรหัสในคอลัมน์ "รหัสร้าน" (ชีทลงทะเบียน)
      → เติมรหัสให้ออเดอร์เก่าของร้านนั้น จับด้วย email(=uid) ก่อน ไม่เจอใช้ "ชื่อร้าน"
      เขียนลงชีท "order" แล้ว mirror ขึ้น Supabase roo_sales ผ่าน syncOrderIdToSupabase
   ─ ติดตั้ง: Run setupBackfillNightly() 1 ครั้ง → ตั้ง trigger auto(onRegCodeEdit) + nightly ~02:00
   ─ Auto  : onRegCodeEdit เติมให้เอง เมื่อแก้คอลัมน์ "รหัสร้าน" ในชีทลงทะเบียน
   ─ มือ   : backfillShopCodesAll() (กด Run เมื่อต้องการ) — idempotent รันซ้ำได้
   ═══════════════════════════════════════════════════════════════════ */
function normNameKey_(s){ return String(s==null?'':s).trim().replace(/\s+/g,'').toLowerCase(); }

// map จากชีทลงทะเบียน (เฉพาะแถวที่ "มีรหัสแล้ว"): uid→รหัส, ชื่อร้าน→รหัส, uid→ชื่อร้าน
function regCodeMaps_(ss){
  var out={byUid:{}, byName:{}, nameByUid:{}};
  var reg=getSheetByGid(ss, REG_SHEET_GID); if(!reg) return out;
  var last=reg.getLastRow(); if(last<2) return out;
  var H=reg.getRange(1,1,1,reg.getLastColumn()).getValues()[0];
  function ci(n){ for(var i=0;i<H.length;i++){ if(normHead(H[i])===normHead(n)) return i; } return -1; }
  var cCode=ci('รหัสร้าน'), cUid=ci('User ID'), cUid2=ci('User ID เพิ่ม'), cName=ci('ชื่อ / ร้านค้า');
  if(cCode<0) return out;
  var V=reg.getRange(2,1,last-1,reg.getLastColumn()).getValues();
  V.forEach(function(r){
    var code=String(r[cCode]||'').trim(); if(!code) return;
    var shopNm = cName>=0 ? String(r[cName]||'').trim() : '';
    if(cUid>=0){ var u=String(r[cUid]||'').trim(); if(u){ out.byUid[u]=code; if(shopNm) out.nameByUid[u]=shopNm; } }
    if(cUid2>=0){ String(r[cUid2]||'').split(/[\s,]+/).forEach(function(u){ u=u.trim(); if(u){ out.byUid[u]=code; if(shopNm) out.nameByUid[u]=shopNm; } }); }
    if(cName>=0){ var nm=normNameKey_(r[cName]); if(nm) out.byName[nm]=code; }
  });
  return out;
}

// รหัสร้าน → ตัวตนร้านแบบเดียวกับ order ปกติ: เซลล์(ROO) + รหัสเซลล์(ROO) + คลัง — reuse resolveSpecialSalesman_
//   (ไม่มี Direct flag = ร้านปกติ → เข้าทาง ROO: Customer.เซลล์ผู้ดูแล → Data Center → รหัส ROW/ROH + "(ROO)" + WH)
/* ⭐ v1.30: map จากชีท Customer อ่านครั้งเดียวทั้งชีท → รหัส/ชื่อร้าน → {ชื่อรูท, วันส่ง}
   อ่านเฉพาะคอลัมน์ที่ใช้ (ไม่แตะคอลัมน์ "รูป" ที่เก็บ base64) → เบา ใช้ใน back-fill ที่วนหลายพันแถว */
function custRouteShipMap_(ss){
  var out = { byCode:{}, byName:{} };
  try{
    var cust = getSheetByGid(ss, CUSTOMER_SHEET_GID); if(!cust) return out;
    var last = cust.getLastRow(); if(last<2) return out;
    var H = cust.getRange(1,1,1,cust.getLastColumn()).getValues()[0].map(function(h){ return String(h).trim(); });
    var cC=H.indexOf('รหัส บีพลัส'), nC=H.indexOf('ชื่อร้านค้า'), rC=H.indexOf('ชื่อรูท'), sC=H.indexOf('วันส่ง');
    if(rC<0 && sC<0) return out;
    var need = Math.max(cC,nC,rC,sC)+1; if(need<1) return out;
    var V = cust.getRange(2,1,last-1,need).getValues();
    for(var i=0;i<V.length;i++){
      var o = { route: rC>=0?String(V[i][rC]||'').trim():'', shipDay: sC>=0?String(V[i][sC]||'').trim():'' };
      if(!o.route && !o.shipDay) continue;
      var cd = cC>=0 ? String(V[i][cC]||'').trim() : '';
      if(cd && !out.byCode[cd]) out.byCode[cd] = o;
      var nm = nC>=0 ? String(V[i][nC]||'').trim() : '';
      if(nm){ var k=normNameKey_(nm); if(!out.byName[k]) out.byName[k] = o; }
    }
  }catch(e){ try{ Logger.log('[custRouteShipMap_] ' + e); }catch(_){} }
  return out;
}
/* ⭐ v1.72 — ตัวตนสำหรับ back-fill: **ต้องเป็นตัวตน ROO เท่านั้น**
   resolveSpecialSalesman_ มี fallback ไปรหัสปกติ (Users) เมื่อหาชื่อใน Data Center ไม่เจอ
   ซึ่งพอเอาไปหาคลังต่อ จะได้คลังของ "สายปกติ" → ออเดอร์ ROO หายจากตัวกรองของแอดมิน
   → back-fill จึงยอม "เว้นว่าง" ดีกว่าเติมผิด · คืน reason ไว้รายงานว่าติดตรงไหน */
function shopIdentityForBackfill_(code, name){
  var t={ shopCode:String(code||''), customerName:String(name||''), phone:'', salemanName:'', salemanCode:'', warehouse:'' };
  try{ resolveSpecialSalesman_(t); }catch(e){}
  var out={ salemanName:t.salemanName||'', salemanCode:t.salemanCode||'', warehouse:t.warehouse||'', ok:true, why:'', sales:'' };
  var cd=String(out.salemanCode||'').trim();
  if(!cd) return { salemanName:'', salemanCode:'', warehouse:out.warehouse, ok:false, why:'ไม่มีเซลล์ผู้ดูแลในชีท Customer', sales:'' };
  /* รหัส ROO = ขึ้นต้น RO (ROW/ROH) — อย่างอื่น (PMW/HSW/TLW/RPBC…) = ยังไม่ใช่ตัวตน ROO */
  if(!/^RO/i.test(cd)){
    var _dirCk=false; try{ _dirCk = specialDirectFlag_(String(code||'').trim(), ''); }catch(e){}
    if(!_dirCk) return { salemanName:'', salemanCode:'', warehouse:'', ok:false,
                         why:'เซลล์ "'+(t.salemanName||'')+'" ยังไม่มีใน Data Center (ไม่มีรหัส ROO)', sales:t.salemanName||'' };
  }
  return out;
}

// map รหัส บีพลัส → ชื่อร้านค้า (ชีท Customer) — สแกนครั้งเดียว ; ใช้ทับชื่อร้านในออเดอร์ให้ตรง B-Plus
function custNameByCode_(ss){
  var map={};
  try{
    var cust=getSheetByGid(ss, CUSTOMER_SHEET_GID); if(!cust) return map;
    var last=cust.getLastRow(); if(last<2) return map;
    var H=cust.getRange(1,1,1,cust.getLastColumn()).getValues()[0].map(function(h){return String(h).trim();});
    var codeC=H.indexOf('รหัส บีพลัส'), nameC=H.indexOf('ชื่อร้านค้า');
    if(codeC<0||nameC<0) return map;
    var rows=cust.getRange(2,1,last-1,cust.getLastColumn()).getValues();
    for(var i=0;i<rows.length;i++){ var c=String(rows[i][codeC]||'').trim(), nm=String(rows[i][nameC]||'').trim(); if(c&&nm&&!map[c]) map[c]=nm; }
  }catch(e){}
  return map;
}

// เติม "รหัสร้าน + เซลล์ + รหัสเซลล์ + คลัง + ชื่อร้าน" ให้แถวออเดอร์ที่ยังว่าง → mirror orderId ที่แก้ขึ้น Supabase
//   รหัสร้าน: จาก email(=uid) → ไม่เจอใช้ชื่อร้าน (map ชีทลงทะเบียน) · เซลล์/คลัง: จากรหัสร้าน (Customer sheet เหมือน order จริง)
var BACKFILL_SKIP_NOTE = '';   // v1.72: ข้อความสรุปแถวที่ back-fill เว้นไว้ (โชว์ต่อในเมนู)
function backfillOrderCodes_(ss, byUid, byName, nameByUid){
  nameByUid = nameByUid || {};
  if((!byUid||!Object.keys(byUid).length) && (!byName||!Object.keys(byName).length)) return 0;
  var sh=ss.getSheetByName(ORDER_SHEET_NAME) || getSheetByGid(ss, ORDER_SHEET_GID); if(!sh) return 0;
  var last=sh.getLastRow(); if(last<2) return 0;
  var H=sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0];
  function ci(n){ for(var i=0;i<H.length;i++){ if(normHead(H[i])===normHead(n)) return i; } return -1; }
  var custName=custNameByCode_(ss);                                                // รหัส บีพลัส → ชื่อร้านค้า (Customer) — สแกนครั้งเดียว
  var cCode=ci('รหัสร้าน'), cUid=ci('email'), cShop=ci('ชื่อร้าน'), cOid=ci('orderId'),
      cSalN=ci('ชื่อ-สกุล'), cSalC=ci('รหัสเซลล์'), cWh=ci('คลัง');
  var cWhS=ci('คลังส่ง'), cRoute=ci('ชื่อรูท'), cShip=ci('วันส่ง');   // ⭐ v1.30: เติม 3 คอลัมน์นี้เพิ่ม
  var rsMap = custRouteShipMap_(ss);                                   // ชีท Customer → ชื่อรูท/วันส่ง (อ่านครั้งเดียว)
  if(cCode<0 || cOid<0) return 0;
  var V=sh.getRange(2,1,last-1,sh.getLastColumn()).getValues();
  function colInit(c){ if(c<0) return null; var a=new Array(V.length); for(var i=0;i<V.length;i++) a[i]=[V[i][c]]; return a; }
  var colCode=colInit(cCode), colSalN=colInit(cSalN), colSalC=colInit(cSalC), colWh=colInit(cWh), colShop=colInit(cShop);
  var colWhS=colInit(cWhS), colRoute=colInit(cRoute), colShip=colInit(cShip);   // v1.30
  var chCode=false,chSalN=false,chSalC=false,chWh=false,chShop=false, affected={}, memo={};
  var _bfSkip={n:0, by:{}};   // v1.72: แถวที่เว้นเซลล์/คลังไว้เพราะหาตัวตน ROO ไม่ได้
  var chWhS=false, chRoute=false, chShip=false;   // v1.30
  for(var i=0;i<V.length;i++){
    var codeCur=String(V[i][cCode]||'').trim();
    var uid=(cUid>=0)?String(V[i][cUid]||'').trim():'';
    var nmKey=(cShop>=0)?normNameKey_(V[i][cShop]):'';
    var code=codeCur || (uid&&byUid[uid]) || (nmKey&&byName[nmKey]) || '';
    if(!code) continue;                                                            // หารหัสร้านไม่ได้ → ข้าม
    var needCode=!codeCur;
    var needSalN=cSalN>=0 && !String(V[i][cSalN]||'').trim();
    var needSalC=cSalC>=0 && !String(V[i][cSalC]||'').trim();
    var needWh  =cWh>=0   && !String(V[i][cWh]||'').trim();
    var needWhS =cWhS>=0  && !String(V[i][cWhS]||'').trim();      // v1.30 คลังส่ง (ค่าเดียวกับ "คลัง")
    var needRt  =cRoute>=0&& !String(V[i][cRoute]||'').trim();    // v1.30 ชื่อรูท
    var needSp  =cShip>=0 && !String(V[i][cShip]||'').trim();     // v1.30 วันส่ง
    // ชื่อร้าน: ใช้ชื่อทางการจาก Customer (ทับถ้าต่าง) / ไม่มีใน Customer + G ว่าง → ชื่อลงทะเบียน
    var gCur=(cShop>=0)?String(V[i][cShop]||'').trim():'', official=custName[code]||'', newG='';
    if(cShop>=0){
      if(official && normNameKey_(official)!==normNameKey_(gCur)) newG=official;
      else if(!gCur){ var g2=uid&&nameByUid[uid]; if(g2) newG=g2; }
    }
    var needShop=!!newG;
    if(!(needCode||needSalN||needSalC||needWh||needWhS||needShop||needRt||needSp)) continue;   // ครบทุกช่องแล้ว → ข้าม
    var id=null;
    if(needSalN||needSalC||needWh||needWhS){ id=memo[code]; if(id===undefined){ id=shopIdentityForBackfill_(code, official||gCur); memo[code]=id; } }
    /* ⭐ v1.72: resolve ตัวตน ROO ไม่ได้ → ห้ามเติม เซลล์/รหัส/คลัง (เติมผิด = ออเดอร์หายจากตัวกรอง) */
    if(id && id.ok===false){
      _bfSkip.n++; if(id.sales) _bfSkip.by[id.sales]=(_bfSkip.by[id.sales]||0)+1;
      needSalN=false; needSalC=false; needWh=false; needWhS=false;
      if(!(needCode||needShop||needRt||needSp)) continue;
      id=null;
    }
    // v1.30: ชื่อรูท/วันส่ง — จับด้วยรหัสร้านก่อน ไม่เจอใช้ชื่อร้าน (เหมือนตอนลงออเดอร์จริง)
    var rs=null;
    if(needRt||needSp){ rs = rsMap.byCode[code] || rsMap.byName[normNameKey_(official||gCur)] || null; }
    var rowCh=false;
    if(needCode){ colCode[i]=[code]; chCode=true; rowCh=true; }
    if(id && needSalN && id.salemanName){ colSalN[i]=[id.salemanName]; chSalN=true; rowCh=true; }
    if(id && needSalC && id.salemanCode){ colSalC[i]=[id.salemanCode]; chSalC=true; rowCh=true; }
    if(needWh){   // ⭐ v1.39: คลังเซลล์ตาม Data Center ของเซลล์ในแถวนั้น · ไม่มีค่อยใช้ของร้าน
      var _bw = cSalC>=0 ? sellWhFor_(String(V[i][cSalC]||'').trim()) : '';
      if(!_bw && id) _bw = id.warehouse || '';
      if(_bw){ colWh[i]=[_bw]; chWh=true; rowCh=true; }
    }
    if(needWhS){   // ⭐ v1.38: คลังส่งตาม Data Center ของเซลล์ในแถวนั้น · ไม่มีรหัสเซลล์ค่อยใช้คลังของร้าน
      var _bs = cSalC>=0 ? shipWhFor_(String(V[i][cSalC]||'').trim()) : '';
      if(!_bs && id) _bs = id.warehouse || '';
      if(_bs){ colWhS[i]=[_bs]; chWhS=true; rowCh=true; }
    }
    if(rs && needRt   && rs.route     ){ colRoute[i]=[rs.route];     chRoute=true; rowCh=true; }
    if(rs && needSp   && rs.shipDay   ){ colShip[i] =[rs.shipDay];   chShip=true;  rowCh=true; }
    if(needShop){ colShop[i]=[newG]; chShop=true; rowCh=true; }
    if(rowCh){ var oid=String(V[i][cOid]||'').trim(); if(oid) affected[oid]=1; }
  }
  if(!(chCode||chSalN||chSalC||chWh||chShop||chWhS||chRoute||chShip)) return 0;
  if(chCode) sh.getRange(2,cCode+1,V.length,1).setValues(colCode);                 // เขียนเฉพาะคอลัมน์ที่มีการแก้ (ทีละคอลัมน์)
  if(chSalN) sh.getRange(2,cSalN+1,V.length,1).setValues(colSalN);
  if(chSalC) sh.getRange(2,cSalC+1,V.length,1).setValues(colSalC);
  if(chWh)   sh.getRange(2,cWh+1,V.length,1).setValues(colWh);
  if(chShop) sh.getRange(2,cShop+1,V.length,1).setValues(colShop);
  if(chWhS)   sh.getRange(2,cWhS+1,V.length,1).setValues(colWhS);       // v1.30
  if(chRoute) sh.getRange(2,cRoute+1,V.length,1).setValues(colRoute);
  if(chShip)  sh.getRange(2,cShip+1,V.length,1).setValues(colShip);
  SpreadsheetApp.flush();
  var n=0; Object.keys(affected).forEach(function(oid){ try{ syncOrderIdToSupabase(sh, H, oid, 'roo_sales'); n++; }catch(e){} });
  Logger.log('back-fill: อัปเดต '+n+' ออเดอร์ (รหัสร้าน+เซลล์+คลัง+คลังส่ง+ชื่อร้าน+ชื่อรูท+วันส่ง)');
  if(_bfSkip.n){                                  // v1.72: บอกให้รู้ว่าเว้นไว้กี่แถว เพราะเซลล์คนไหน
    var _w=[]; Object.keys(_bfSkip.by).forEach(function(k){ _w.push(k+' ('+_bfSkip.by[k]+')'); });
    BACKFILL_SKIP_NOTE = '⚠️ เว้นช่อง เซลล์/รหัสเซลล์/คลัง/คลังส่ง ไว้ '+_bfSkip.n+' แถว — หาตัวตน ROO ไม่ได้\n'+
      (_w.length ? ('   เซลล์ที่ยังไม่มีใน Data Center : '+_w.join(' · ')+'\n') : '')+
      '   👉 เติมเซลล์พวกนี้ในชีท Data Center (SLMN_NAME + Sale No ROO) แล้วกด back-fill ซ้ำ';
    Logger.log(BACKFILL_SKIP_NOTE);
  }
  return n;
}

// อัปเดต "ชื่อ / ร้านค้า" ในชีทลงทะเบียน ให้ตรงชื่อทางการใน Customer (จับด้วยรหัสร้าน) — order ใหม่จะได้ชื่อถูกตั้งแต่แรก
function syncRegNamesFromCustomer_(ss){
  var reg=getSheetByGid(ss, REG_SHEET_GID); if(!reg) return 0;
  var last=reg.getLastRow(); if(last<2) return 0;
  var H=reg.getRange(1,1,1,reg.getLastColumn()).getValues()[0];
  function ci(n){ for(var i=0;i<H.length;i++){ if(normHead(H[i])===normHead(n)) return i; } return -1; }
  var cCode=ci('รหัสร้าน'), cName=ci('ชื่อ / ร้านค้า');
  if(cCode<0 || cName<0) return 0;
  var custName=custNameByCode_(ss);
  var V=reg.getRange(2,1,last-1,reg.getLastColumn()).getValues();
  var col=new Array(V.length), changed=false, n=0;
  for(var i=0;i<V.length;i++){
    var code=String(V[i][cCode]||'').trim(), cur=String(V[i][cName]||'').trim();
    var official=code?(custName[code]||''):'';
    if(official && normNameKey_(official)!==normNameKey_(cur)){ col[i]=[official]; changed=true; n++; }
    else col[i]=[V[i][cName]];
  }
  if(changed){ reg.getRange(2,cName+1,V.length,1).setValues(col); SpreadsheetApp.flush(); }
  Logger.log('sync ชื่อร้านลงทะเบียน ← Customer: อัปเดต '+n+' ร้าน');
  return n;
}

// ▶ กวาดทั้งชีท: เติมออเดอร์ที่ยังว่าง + sync ชื่อร้านลงทะเบียนให้ตรง Customer (nightly หรือกดรันเอง) — idempotent
function backfillShopCodesAll(){
  var ss=SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var m=regCodeMaps_(ss);
  var nOrders=backfillOrderCodes_(ss, m.byUid, m.byName, m.nameByUid);   // เติมออเดอร์ (ใช้ชื่อลงทะเบียนเดิมช่วยจับก่อน)
  syncRegNamesFromCustomer_(ss);                                          // แล้วค่อยอัปเดตชื่อร้านในลงทะเบียนให้ตรง Customer
  /* 🪪 v2.35: back-fill เติม "ชีท" เสร็จแล้ว ต้องมีคนตามไปดูว่า Supabase ได้ตามด้วยจริงไหม
     mirror ที่ต่อท้าย back-fill เป็น best-effort (try/catch เงียบ + ล็อกรอ 45 วิแล้วยอมแพ้)
     — พลาดเมื่อไหร่ไม่เคยมีใครรู้ (เคสร้านยินดีถูก 12/09 ค้าง 22 แถว) */
  try{
    var _au = auditSupaIdentity_(60, true);
    (_au.tabs||[]).forEach(function(x){
      if (x.rows && x.patched < x.rows)
        _supaAlert_('ช่อง ชื่อร้าน/เซลล์/คลัง ใน ' + x.table + ' ไม่ตรงชีท ' + x.rows + ' แถว — ซ่อมได้ ' + x.patched + ' แถว',
                    JSON.stringify(x.detail||{}).slice(0,600), '🪪 ข้อมูลร้าน/เซลล์ใน Supabase ไม่ตรงชีท');
    });
    Logger.log('[backfillAll] audit identity: ' + JSON.stringify(_au));
  }catch(_eA){ Logger.log('[backfillAll] audit: ' + _eA); }
  return nOrders;
}

// ⭐ Auto: fire เมื่อ "คน" แก้ชีทลงทะเบียน — ถ้าแตะคอลัมน์ "รหัสร้าน" → เติมออเดอร์เก่าของร้านทันที
//   (เขียนจาก Apps Script ไม่ trigger → ไม่วน loop) · ตั้ง trigger โดย Run setupBackfillNightly() 1 ครั้ง
function onRegCodeEdit(e){
  try{
    if(!e || !e.range) return;
    var sh=e.range.getSheet();
    if(sh.getSheetId() !== REG_SHEET_GID) return;                 // เฉพาะชีทลงทะเบียน
    if(e.range.getRow() < 2) return;                              // ข้าม header
    var H=sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0];
    var cCode=-1; for(var i=0;i<H.length;i++){ if(normHead(H[i])===normHead('รหัสร้าน')){ cCode=i; break; } }
    if(cCode<0) return;
    var c1=e.range.getColumn(), c2=c1+e.range.getNumColumns()-1;
    if(!(cCode+1>=c1 && cCode+1<=c2)) return;                     // ไม่ได้แก้คอลัมน์ "รหัสร้าน" → ข้าม
    var ss=e.source || SpreadsheetApp.openById(REG_SPREADSHEET_ID);
    var m=regCodeMaps_(ss);
    backfillOrderCodes_(ss, m.byUid, m.byName, m.nameByUid);
    syncRegNamesFromCustomer_(ss);                                // อัปเดตชื่อร้านในลงทะเบียนให้ตรง Customer ด้วย
  }catch(err){ /* เงียบ — กัน trigger ล้ม */ }
}

// 🔄 เมนูบนชีท (เปิดชีต → เห็นเมนู "🔄 Back-fill") — กดจากชีทได้เลย ไม่ต้องเข้า editor
/* ⭐ v1.37 — ซ่อมแถวเก่าในชีท "Order ร้านส่ง": เซลล์/รหัสเซลล์/ชื่อรูท/วันส่ง/คลัง ให้ตรงกับ
   "รหัสร้านของแถวนั้น" (เดิมทั้งบิลใช้ตัวตนหลัก → แถว (FN) ได้เซลล์ของร้านหลักติดไป)
   previewFixSpecialSalesman() = ดูก่อนว่าจะแก้กี่แถว (ไม่เขียนจริง) */
function previewFixSpecialSalesman(){ return fixSpecialSalesman_(true); }
function fixSpecialSalesman(){ return fixSpecialSalesman_(false); }
function fixSpecialSalesman_(dryRun){
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var sh = specialOrderSheet_(ss);
  if(!sh){ Logger.log('ไม่เจอแท็บ ' + SPECIAL_ORDER_SHEET_NAME); return 'ไม่เจอแท็บ'; }
  var last = sh.getLastRow(); if(last < 2){ Logger.log('ไม่มีข้อมูล'); return 'ไม่มีข้อมูล'; }
  var H = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0];
  function c(n){ for(var i=0;i<H.length;i++){ if(normHead(H[i])===normHead(n)) return i; } return -1; }
  var cCode=c('รหัสร้าน'), cShop=c('ชื่อร้าน'), cSalN=c('ชื่อ-สกุล'), cSalC=c('รหัสเซลล์'),
      cWh=c('คลัง'), cWhs=c('คลังส่ง'), cRoute=c('ชื่อรูท'), cShip=c('วันส่ง');
  if(cCode < 0){ Logger.log('ไม่เจอคอลัมน์ รหัสร้าน'); return 'ไม่เจอคอลัมน์ รหัสร้าน'; }

  var n = last - 1;
  var V = sh.getRange(2,1,n,H.length).getValues();
  function colOf(ci){ var a=[]; for(var i=0;i<n;i++) a.push([ci>=0 ? V[i][ci] : '']); return a; }
  var oSalN=colOf(cSalN), oSalC=colOf(cSalC), oWh=colOf(cWh), oWhs=colOf(cWhs), oRoute=colOf(cRoute), oShip=colOf(cShip);
  var chN=false, chC=false, chW=false, chWs=false, chR=false, chS=false, hit=0, memo={}, detail={};

  for(var i=0;i<n;i++){
    var code = String(V[i][cCode]||'').trim(); if(!code) continue;
    var nm   = cShop>=0 ? String(V[i][cShop]||'').trim() : '';
    var exp  = memo[code];
    if(exp === undefined){
      exp = null;
      try{
        var info = custRouteShip_(code, nm);
        if(info.sales){
          var direct = specialDirectFlag_(code, '');
          var e = dcSalesmanFor_(info.sales);
          var sN, sC;
          if(!direct && e && e.rCode){ sN = e.rName || (info.sales + ' (ROO)'); sC = e.rCode; }
          else { sN = info.sales; sC = (e && e.nCode) ? e.nCode : usersSalesCode_(info.sales); }
          exp = { salN:sN, salC:sC, wh:info.wh||'', route:info.route||'', shipDay:info.shipDay||'' };
        }
      }catch(e){ try{ Logger.log('[fixSpecialSalesman] ' + code + ': ' + e); }catch(_){} }
      memo[code] = exp;
    }
    if(!exp) continue;                                   // ไม่เจอร้านใน Customer → ไม่แตะ (ห้ามล้างของเดิม)
    var changed = false;
    if(cSalN>=0 && exp.salN && String(V[i][cSalN]||'').trim() !== exp.salN){ oSalN[i]=[exp.salN]; chN=true; changed=true; }
    if(cSalC>=0 && exp.salC && String(V[i][cSalC]||'').trim() !== exp.salC){ oSalC[i]=[exp.salC]; chC=true; changed=true; }
    if(cWh>=0   && exp.wh   && String(V[i][cWh]  ||'').trim() !== exp.wh  ){ oWh[i]  =[exp.wh];   chW=true; changed=true; }
    if(cWhs>=0  && exp.wh   && String(V[i][cWhs] ||'').trim() !== exp.wh  ){ oWhs[i] =[exp.wh];   chWs=true;changed=true; }
    if(cRoute>=0&& exp.route&& String(V[i][cRoute]||'').trim()!== exp.route){ oRoute[i]=[exp.route];chR=true;changed=true; }
    if(cShip>=0 && exp.shipDay && String(V[i][cShip]||'').trim() !== exp.shipDay){ oShip[i]=[exp.shipDay]; chS=true; changed=true; }
    if(changed){ hit++; detail[code]=(detail[code]||0)+1; }
  }

  var msg = (dryRun?'[ดูก่อน] ':'') + 'ต้องแก้ ' + hit + ' แถว จาก ' + n;
  for(var k in detail) msg += ' · ' + k + '=' + detail[k] + ' แถว';
  Logger.log(msg);
  if(dryRun || !hit) return msg;

  if(chN)  sh.getRange(2,cSalN+1, n,1).setValues(oSalN);
  if(chC)  sh.getRange(2,cSalC+1, n,1).setValues(oSalC);
  if(chW)  sh.getRange(2,cWh+1,   n,1).setValues(oWh);
  if(chWs) sh.getRange(2,cWhs+1,  n,1).setValues(oWhs);
  if(chR)  sh.getRange(2,cRoute+1,n,1).setValues(oRoute);
  if(chS)  sh.getRange(2,cShip+1, n,1).setValues(oShip);
  SpreadsheetApp.flush();

  // ดันขึ้น Supabase ให้ตรงกัน (เฉพาะบิลที่แก้จริง)
  var oidC = c('orderId'), done = 0;
  if(oidC >= 0 && SUPA_ALL){
    var seen = {}, V2 = sh.getRange(2,1,n,H.length).getValues();
    for(var j=0;j<n;j++){
      var oid = String(V2[j][oidC]||'').trim(); if(!oid || seen[oid]) continue; seen[oid]=1;
      try{ syncOrderIdToSupabase(sh, H, oid, 'roo_special_sales'); done++; }catch(e){}
    }
  }
  msg += ' · แก้แล้ว · sync Supabase ' + done + ' บิล';
  Logger.log(msg);
  return msg;
}

/* ===================================================================
   HEAD-SHOP v1.74 - "หัวร้าน" : เจ้าของร้านที่มีหลายสาขา ดูออเดอร์ได้ทุกสาขาจากเบอร์ตัวเอง
   -------------------------------------------------------------------
   ทำไมต้องมี - เคสจริง เจ้ลั้ง 20/08/2026:
     3 สาขาใช้ "ชื่อร้าน + รหัสร้าน" ซ้ำกัน แยกกันด้วยเบอร์ + หมายเหตุ "สาขา X"
     เจ้าของอยากตรวจของก่อนให้สาขากดยืนยัน แต่ล็อกอินได้ทีละเบอร์
     และเบอร์เจ้าของ (0888911955) ดันไปอยู่ในชีทลงทะเบียนลูกค้า "ทั่วไป"
     -> เข้าแล้วกลายเป็นลูกค้าปกติ ออเดอร์ลงแท็บ order ผิดสเต็ปราคา (ORD1787196074998)
   กติกา:
     - หัวร้าน = ดูอย่างเดียว ไม่มีตะกร้า สั่ง/แก้/ยืนยันแทนสาขาไม่ได้เลย (กันตะกร้าปนกัน)
     - ตั้งค่าที่แท็บ "หัวร้าน" แท็บเดียว ไม่ต้องไปเพิ่มคอลัมน์ในชีทร้านทำราคาพิเศษ
     - เบอร์สาขาใส่รวมช่องเดียว คั่นลูกน้ำ ระบบไปดึงชื่อร้าน/รหัสร้าน/สาขา ให้เอง
   =================================================================== */
var HEAD_SHEET_NAME = 'หัวร้าน';
var HEAD_HEAD = ['กลุ่มสาขา','เบอร์หัวร้าน','ชื่อที่แสดง','เบอร์สาขาในกลุ่ม','User ID','หมายเหตุ'];

function headSheet_(ss){
  ss = ss || SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var sh = ss.getSheetByName(HEAD_SHEET_NAME);
  if(!sh){
    sh = ss.insertSheet(HEAD_SHEET_NAME);
    sh.setFrozenRows(1);
    sh.getRange(1,1,1,HEAD_HEAD.length).setValues([HEAD_HEAD]).setFontWeight('bold').setBackground('#0d1b3e').setFontColor('#ffffff');
    sh.setColumnWidth(1,120); sh.setColumnWidth(2,130); sh.setColumnWidth(3,250); sh.setColumnWidth(4,320); sh.setColumnWidth(5,270); sh.setColumnWidth(6,240);
    sh.getRange('B2:E').setNumberFormat('@');   /* เบอร์/uid เป็นข้อความ (0 นำหน้าไม่หาย) */
    sh.getRange(2,1,1,HEAD_HEAD.length).setValues([['เจ้ลั้ง','0888911955','เจ้ลั้ง (เจ้าของ)','0612298685, 0822536182, 0986474424','','ตัวอย่าง - แก้ได้เลย']]);
  }
  return sh;
}

/* อ่านทั้งแท็บ -> [{row, group, phone, name, members:[เบอร์], uid}] */
function headRows_(){
  var out = [];
  try{
    var sh = headSheet_(); var last = sh.getLastRow(); if(last<2) return out;
    var H = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0].map(function(h){ return String(h).trim(); });
    var cG=H.indexOf('กลุ่มสาขา'), cP=H.indexOf('เบอร์หัวร้าน'), cN=H.indexOf('ชื่อที่แสดง'),
        cM=H.indexOf('เบอร์สาขาในกลุ่ม'), cU=H.indexOf('User ID');
    if(cP<0 || cM<0) return out;
    var v = sh.getRange(2,1,last-1,sh.getLastColumn()).getValues();
    for(var i=0;i<v.length;i++){
      var ph = String(v[i][cP]||'').replace(/\D/g,''); if(ph.length<9) continue;
      var mem = String(v[i][cM]||'').split(/[^0-9]+/).filter(function(x){ return x.length>=9; });
      out.push({ row:i+2, group:(cG>=0?String(v[i][cG]||'').trim():''), phone:ph,
                 name:(cN>=0?String(v[i][cN]||'').trim():''), members:mem,
                 uid:(cU>=0?String(v[i][cU]||'').trim():'') });
    }
  }catch(e){ Logger.log('[headRows_] '+e); }
  return out;
}
function headByPhone_(phone){
  phone = String(phone||'').replace(/\D/g,''); if(!phone) return null;
  var rs = headRows_();
  for(var i=0;i<rs.length;i++) if(rs[i].phone===phone) return rs[i];
  return null;
}
function headsForMemberPhone_(phone){
  phone = String(phone||'').replace(/\D/g,''); if(!phone) return [];
  return headRows_().filter(function(h){ return h.members.indexOf(phone)>=0; });
}

/* หัวร้านเปิดแอปผ่านไลน์ -> เก็บ uid ไว้ยิงสำเนาสรุป */
function handleHeadUid(d){
  var uid = String((d&&d.uid)||'').trim(), phone = String((d&&d.phone)||'').replace(/\D/g,'');
  if(!uid || !phone) return { ok:false, error:'no uid/phone' };
  try{
    var sh = headSheet_();
    var H = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0].map(function(h){ return String(h).trim(); });
    var cP=H.indexOf('เบอร์หัวร้าน'), cU=H.indexOf('User ID');
    if(cP<0 || cU<0) return { ok:false, error:'no column' };
    var last = sh.getLastRow(); if(last<2) return { ok:false, error:'empty' };
    var v = sh.getRange(2,1,last-1,sh.getLastColumn()).getValues();
    for(var i=0;i<v.length;i++){
      if(String(v[i][cP]||'').replace(/\D/g,'')!==phone) continue;
      var cur = String(v[i][cU]||'').trim();
      var list = cur ? cur.split(/[,\n;]+/).map(function(x){ return x.trim(); }).filter(String) : [];
      if(list.indexOf(uid)>=0) return { ok:true, already:true };
      list.push(uid);
      sh.getRange(i+2, cU+1).setNumberFormat('@').setValue(list.join(', '));
      return { ok:true, saved:true };
    }
  }catch(e){ return { ok:false, error:String(e) }; }
  return { ok:false, error:'not head' };
}

/* เบอร์ -> ตัวตนร้าน (ชื่อร้าน/รหัสร้าน/สาขา) หาในชีทร้านส่งก่อน แล้วค่อยชีทลงทะเบียนทั่วไป */
function shopIdsForPhones_(phones){
  var out = [], want = {};
  (phones||[]).forEach(function(p){ want[String(p).replace(/\D/g,'')] = 1; });
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  try{
    var sh = getSheetByGid(ss, SPECIAL_SHEET_GID), last = sh ? sh.getLastRow() : 0;
    if(sh && last>=2){
      var H = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0].map(function(h){ return String(h).trim(); });
      var cP=H.indexOf('เบอร์'), cC=H.indexOf('รหัสร้าน'), cN=H.indexOf('ชื่อร้าน'), cB=H.indexOf('สาขา');
      if(cP>=0){
        var v = sh.getRange(2,1,last-1,sh.getLastColumn()).getValues();
        for(var i=0;i<v.length;i++){
          var ph = String(v[i][cP]||'').replace(/\D/g,''); if(!want[ph]) continue;
          var nm = cN>=0?String(v[i][cN]||'').trim():'';
          var cd = cC>=0?String(v[i][cC]||'').trim():'';
          var br = cB>=0?String(v[i][cB]||'').trim():'';
          if(!nm && !cd) continue;
          var dup = false;
          for(var q=0;q<out.length;q++) if(out[q].name===nm && out[q].code===cd && out[q].branch===br) dup = true;
          if(!dup) out.push({ phone:ph, special:true, name:nm, code:cd, branch:br });
        }
      }
    }
  }catch(e){ Logger.log('[shopIdsForPhones_ special] '+e); }
  try{
    var sh2 = getSheetByGid(ss, REG_SHEET_GID), last2 = sh2 ? sh2.getLastRow() : 0;
    if(sh2 && last2>=2){
      var H2 = sh2.getRange(1,1,1,sh2.getLastColumn()).getValues()[0].map(function(h){ return String(h).trim(); });
      var pC=H2.indexOf('เบอร์โทรศัพท์'), nC=H2.indexOf('ชื่อ / ร้านค้า'), dC=H2.indexOf('รหัสร้าน');
      if(pC>=0 && nC>=0){
        var v2 = sh2.getRange(2,1,last2-1,sh2.getLastColumn()).getValues();
        for(var j=0;j<v2.length;j++){
          var ph2 = String(v2[j][pC]||'').replace(/\D/g,''); if(!want[ph2]) continue;
          var nm2 = String(v2[j][nC]||'').trim(); if(!nm2) continue;
          var cd2 = dC>=0?String(v2[j][dC]||'').trim():'';
          var dup2 = false;
          for(var q2=0;q2<out.length;q2++) if(out[q2].name===nm2 && out[q2].code===cd2) dup2 = true;
          if(!dup2) out.push({ phone:ph2, special:false, name:nm2, code:cd2, branch:'' });
        }
      }
    }
  }catch(e){ Logger.log('[shopIdsForPhones_ reg] '+e); }
  return out;
}

function normBranch_(x){ return String(x||'').replace(/\s+/g,'').toLowerCase(); }
/* หมายเหตุ "สาขา วัดคู้ . โน้ตอื่น" -> "วัดคู้" */
function noteBranch_(note){
  var m = String(note||'').match(/สาขา\s*([^\u00b7|,\n]+)/);
  return m ? String(m[1]).trim() : '';
}
/* แถวในชีทออเดอร์ = ของสมาชิกคนไหน (ยึดสาขาก่อน แล้วค่อยชื่อ/รหัส) */
function matchHeadId_(ids, name, code, note){
  var br = noteBranch_(note), i, x;
  for(i=0;i<ids.length;i++){ x=ids[i];
    if(!x.branch) continue;
    if(br && normBranch_(br)===normBranch_(x.branch) && (name===x.name || (code && code===x.code))) return x;
  }
  for(i=0;i<ids.length;i++){ x=ids[i];
    if(x.branch) continue;
    if(!br && (name===x.name || (code && code===x.code))) return x;
  }
  /* ชื่อ/รหัสตรงกับสมาชิก แต่หมายเหตุไม่มีชื่อสาขา (บิลก่อน v4.17 / บิลที่หลุดแท็บ)
     -> ไม่ทิ้ง ยกไปกอง "ไม่ระบุสาขา" ให้หัวร้านเห็นครบ */
  if(!br){
    for(i=0;i<ids.length;i++){ x=ids[i];
      if(name===x.name || (code && code===x.code)) return { name:x.name, code:x.code, branch:'ไม่ระบุสาขา' };
    }
  }
  return null;
}

function scanHeadSheet_(sh, ids, cutoff, acc, matchFn){
  if(!sh) return;
  var H = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0];
  function col(nm){ for(var i=0;i<H.length;i++){ if(normHead(H[i])===normHead(nm)) return i; } return -1; }
  var cDate=col('วัน'), cTime=col('เวลา'), cShop=col('ชื่อร้าน'), cCode=col('รหัสร้าน'),
      cType=col('รูปแบบ'), cName=col('ชื่อสินค้า'), cQty=col('จำนวน'), cUnit=col('หน่วย'),
      cTotal=col('ยอดเงินรวม'), cOid=col('orderId'), cSt=col('สถานะอนุมัติ'), cNote=col('หมายเหตุ'),
      cUid=col('email');
  if(cOid<0 || cSt<0 || cShop<0) return;
  var last = sh.getLastRow(); if(last<2) return;
  function pd(v){
    if(v instanceof Date) return new Date(v.getFullYear(), v.getMonth(), v.getDate());
    var m = String(v||'').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    return m ? new Date(+m[3],+m[2]-1,+m[1]) : null;
  }
  /* อ่านเฉพาะช่วง 14 วันล่าสุด (ออเดอร์ append ตามเวลา อยู่ท้ายชีท) กันอ่านทั้งชีทช้า */
  var startRow = 2;
  if(cDate>=0){
    var dcol = sh.getRange(2,cDate+1,last-1,1).getValues();
    startRow = last+1;
    for(var i=0;i<dcol.length;i++){ var dd=pd(dcol[i][0]); if(dd && dd>=cutoff){ startRow=2+i; break; } }
    if(startRow>last) return;
  }
  var data = sh.getRange(startRow,1,last-startRow+1,H.length).getValues();
  function fdate(v){ return (v instanceof Date) ? Utilities.formatDate(v,'Asia/Bangkok','dd/MM/yyyy') : String(v||'').trim(); }
  for(var r=0;r<data.length;r++){
    var row = data[r];
    var st = String(row[cSt]||'').trim();
    if(st!=='อนุมัติ' && st!=='รออนุมัติ') continue;          /* ไม่อนุมัติ = ลูกค้าเอาออกจากตะกร้าแล้ว */
    var oid = String(row[cOid]||'').trim(); if(!oid) continue;
    var _nm = String(row[cShop]||'').trim(),
        _cd = cCode>=0?String(row[cCode]||'').trim():'',
        _nt = cNote>=0?String(row[cNote]||''):'',
        _ud = cUid>=0?String(row[cUid]||'').trim():'';
    var hit = matchFn ? matchFn(_nm,_cd,_nt,_ud) : matchHeadId_(ids,_nm,_cd,_nt);
    if(!hit) continue;
    var dObj = pd(row[cDate]); if(dObj && dObj<cutoff) continue;
    var key = (st==='อนุมัติ'?'A':'P') + '|' + oid;
    var b = acc[key];
    if(!b){
      b = acc[key] = { orderId:oid, pending:(st==='รออนุมัติ'), date:fdate(row[cDate]),
                       time:(cTime>=0?hhmm_(row[cTime]):''),
                       branch:(hit.branch || hit.name || 'ไม่ระบุสาขา'),
                       shop:String(row[cShop]||'').trim(), total:0, count:0, items:[] };
    }
    var gift = (cType>=0 && String(row[cType]||'').trim()==='แถม');
    var amt  = cTotal>=0 ? (Number(row[cTotal])||0) : 0;
    b.items.push({ name:(cName>=0?String(row[cName]||''):''), qty:(cQty>=0?(Number(row[cQty])||0):0),
                   unit:(cUnit>=0?String(row[cUnit]||''):''), total:amt, gift:gift });
    if(!gift){ b.total += amt; b.count++; }
    if(cTime>=0){ var t=hhmm_(row[cTime]); if(t>b.time) b.time=t; }   /* เวลาแถวล่าสุดในบิล */
  }
}

/* เบอร์นี้เป็นหัวร้านไหม -> ข้อมูลกลุ่ม + รายชื่อสาขา (ให้แอปใช้ตอนล็อกอิน) */
function headByUid_(uid){
  uid = String(uid||'').trim(); if(!uid) return null;
  var rs = headRows_();
  for(var i=0;i<rs.length;i++){
    var list = String(rs[i].uid||'').split(/[,\n;]+/).map(function(x){ return x.trim(); });
    if(list.indexOf(uid)>=0) return rs[i];
  }
  return null;
}
function getHeadLogin_(phone, uid){
  var hd = headByPhone_(phone) || headByUid_(uid);
  if(!hd) return { ok:true, head:null };
  var ids = shopIdsForPhones_(hd.members);
  return { ok:true, head:{
    phone:hd.phone, group:hd.group, name:(hd.name || hd.group || 'หัวร้าน'),
    branches: ids.map(function(x){ return { label:(x.branch||x.name), name:x.name, code:x.code, branch:x.branch, phone:x.phone }; })
  }};
}

/* ออเดอร์ทุกสาขาของหัวร้าน - pending = ยังไม่กดยืนยัน (ตรวจก่อน) . days = ยืนยันแล้ว 14 วัน */
function getHeadOrders_(phone){
  var out = { ok:true, group:'', name:'', branches:[], pending:[], days:[] };
  var hd = headByPhone_(phone);
  if(!hd) return { ok:false, error:'ไม่ใช่เบอร์หัวร้าน' };
  out.group = hd.group; out.name = hd.name || hd.group;
  var ids = shopIdsForPhones_(hd.members);
  var seen = {};
  ids.forEach(function(x){ var b=x.branch||x.name; if(b && !seen[b]){ seen[b]=1; out.branches.push(b); } });
  if(!ids.length) return out;
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var cutoff = new Date(); cutoff.setHours(0,0,0,0); cutoff.setDate(cutoff.getDate()-13);
  var acc = {};
  try{ scanHeadSheet_(specialOrderSheet_(ss), ids, cutoff, acc); }catch(e){ Logger.log('[head special] '+e); }
  try{ scanHeadSheet_(ss.getSheetByName(ORDER_SHEET_NAME) || getSheetByGid(ss, ORDER_SHEET_GID), ids, cutoff, acc); }catch(e){ Logger.log('[head order] '+e); }
  var bills = Object.keys(acc).map(function(k){ return acc[k]; });
  out.pending = bills.filter(function(b){ return b.pending; }).sort(function(a,b){ return a.orderId<b.orderId?1:-1; });
  var byDate = {};
  bills.filter(function(b){ return !b.pending; }).forEach(function(b){
    if(!byDate[b.date]) byDate[b.date] = { date:b.date, dayTotal:0, billCount:0, bills:[] };
    byDate[b.date].bills.push(b); byDate[b.date].dayTotal += b.total; byDate[b.date].billCount++;
  });
  function pdd(sv){ var m=String(sv||'').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/); return m?new Date(+m[3],+m[2]-1,+m[1]):null; }
  out.days = Object.keys(byDate).map(function(k){
    var d = byDate[k]; d.bills.sort(function(a,b){ return a.orderId<b.orderId?1:-1; }); return d;
  }).sort(function(a,b){ return (pdd(b.date)||0) - (pdd(a.date)||0); });
  return out;
}

/* สาขาของเบอร์นี้ (จากชีทร้านทำราคาพิเศษ) ใช้ติดป้ายบนสำเนาที่ส่งหัวร้าน */
function branchForSpecialPhone_(phone){
  phone = String(phone||'').replace(/\D/g,''); if(!phone) return '';
  try{
    var sh = getSheetByGid(SpreadsheetApp.openById(REG_SPREADSHEET_ID), SPECIAL_SHEET_GID);
    var last = sh ? sh.getLastRow() : 0; if(!sh || last<2) return '';
    var H = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0].map(function(h){ return String(h).trim(); });
    var cP=H.indexOf('เบอร์'), cB=H.indexOf('สาขา');
    if(cP<0 || cB<0) return '';
    var v = sh.getRange(2,1,last-1,sh.getLastColumn()).getValues();
    for(var i=0;i<v.length;i++){
      if(String(v[i][cP]||'').replace(/\D/g,'')===phone){ var b=String(v[i][cB]||'').trim(); if(b) return b; }
    }
  }catch(e){}
  return '';
}

/* สำเนาสรุปออเดอร์เข้าไลน์หัวร้าน ส่งเป็นข้อความเสมอ (อ่านง่ายเวลาไล่หลายสาขา)
   ข้าม uid ที่ได้รับจากลูปหลักไปแล้ว (เจ้าของที่ผูกไลน์ไว้กับสาขาด้วย จะได้ไม่ซ้ำ 2 ฉบับ) */
function pushHeadCopy_(d, items, dateStr, already){
  if(!LINE_TOKEN || LINE_TOKEN.indexOf('PASTE')===0) return;
  var phone = String(d.phone||'').replace(/\D/g,''); if(!phone) return;
  var heads = headsForMemberPhone_(phone); if(!heads.length) return;
  var br = noteBranch_(d.note||'') || branchForSpecialPhone_(phone) || '';
  var pages = buildOrderTextChunks_(d, items, dateStr, br || String(d.customerName||''));
  var skip = {}; (already||[]).forEach(function(u){ skip[String(u).trim()] = 1; });
  var PUSH_URL = 'https://api.line.me/v2/bot/message/push';
  heads.forEach(function(h){
    String(h.uid||'').split(/[,\n;]+/).forEach(function(uid){
      uid = uid.trim(); if(!uid || skip[uid]) return; skip[uid] = 1;
      try{
        var res = UrlFetchApp.fetch(PUSH_URL, { method:'post', contentType:'application/json',
          headers:{ Authorization:'Bearer '+LINE_TOKEN },
          payload: JSON.stringify({ to:uid, messages: pages.map(function(t){ return { type:'text', text:t }; }) }),
          muteHttpExceptions:true });
        if(res.getResponseCode()!==200)
          Logger.log('pushHeadCopy_ FAIL '+res.getResponseCode()+' head='+h.phone+' : '+res.getContentText().slice(0,200));
      }catch(e){ Logger.log('[pushHeadCopy_ send] '+e); }
    });
  });
}

/* เมนู: สร้างแท็บ + ตรวจว่าตั้งค่าถูกไหม (เบอร์สาขาหาเจอกี่ร้าน ใครยังไม่ผูกไลน์) */
function menuSetupHead(){
  var ui = SpreadsheetApp.getUi();
  headSheet_();
  var rs = headRows_();
  var L = [];
  L.push('==== ตั้งค่า "หัวร้าน" ====');
  L.push('แท็บ: ' + HEAD_SHEET_NAME + '  (พร้อมใช้งาน)');
  L.push('');
  if(!rs.length){
    L.push('ยังไม่มีข้อมูล - กรอก 1 แถวต่อเจ้าของ 1 คน:');
    L.push('   กลุ่มสาขา = ชื่อกลุ่ม เช่น "เจ้ลั้ง"');
    L.push('   เบอร์หัวร้าน = เบอร์ที่เจ้าของใช้ล็อกอิน');
    L.push('   เบอร์สาขาในกลุ่ม = เบอร์ของทุกสาขา คั่นด้วยลูกน้ำ');
  }
  for(var i=0;i<rs.length;i++){
    var h = rs[i];
    var ids = shopIdsForPhones_(h.members);
    L.push('- ' + (h.name||h.group||h.phone) + '  [เบอร์ ' + h.phone + ']');
    L.push('   ไลน์หัวร้าน : ' + (h.uid ? ('ผูกแล้ว ' + h.uid.split(',').length + ' บัญชี') : 'ยังไม่ผูก (ให้เจ้าของเปิดแอปผ่านไลน์ 1 ครั้ง)'));
    L.push('   เบอร์สาขาที่กรอก : ' + h.members.length + '  -> หาร้านเจอ : ' + ids.length);
    for(var j=0;j<ids.length;j++)
      L.push('      . ' + ids[j].phone + '  ' + ids[j].name + (ids[j].branch?('  [สาขา '+ids[j].branch+']'):'  [ไม่มีชื่อสาขา]') + (ids[j].special?'  (ร้านส่ง)':'  (ลูกค้าทั่วไป)'));
    var miss = h.members.filter(function(p){ return !ids.some(function(x){ return x.phone===p; }); });
    if(miss.length) L.push('      !! หาไม่เจอในชีทไหนเลย : ' + miss.join(', '));
    if(h.members.indexOf(h.phone)>=0)
      L.push('      !! เบอร์หัวร้านซ้ำกับเบอร์สาขา - เจ้าของจะสั่งของไม่ได้ ให้ใช้คนละเบอร์');
    L.push('');
  }
  L.push('หมายเหตุ: หัวร้าน = ดูอย่างเดียว สั่ง/แก้/ยืนยันแทนสาขาไม่ได้');
  Logger.log(L.join('\n'));
  ui.alert('หัวร้าน', L.join('\n'), ui.ButtonSet.OK);
}

/* ═══ 🩹 v1.77 — ล้างแถวเบิ้ลใน Supabase ทั้งตาราง (สแกนเอง ไม่ต้องใส่เลขบิล) ═══
 * กติกา: 1 รหัสบรรทัด (lineId แบบ ORD...-001) = 1 แถว
 *   - กลุ่มไหนมีแถวที่ picker มาร์ค "จัดแล้ว" -> เก็บแถวนั้น
 *   - ไม่งั้นเก็บ id น้อยสุด (แถวแรกที่เข้าไป)
 *   - แถวเก่าที่ lineId ไม่ใช่รูปแบบ ORD...-nnn (บางแถวเก็บ LINE uid ไว้) = ไม่แตะเลย
 * dry = true -> ดูอย่างเดียวไม่ลบ
 */
function fixDupLinesAll(dry){
  if(!SUPABASE_URL || SUPABASE_URL.indexOf('PASTE')>=0) return 'ยังไม่ตั้งค่า SUPABASE';
  var H  = { apikey:SUPABASE_KEY, Authorization:'Bearer '+SUPABASE_KEY };
  var HW = { apikey:SUPABASE_KEY, Authorization:'Bearer '+SUPABASE_KEY, Prefer:'return=minimal' };
  var L = [], grand = 0;
  ['roo_special_sales','roo_sales'].forEach(function(table){
    var base = SUPABASE_URL + '/rest/v1/' + table;
    var rows = [], off = 0;
    for(var p=0;p<40;p++){
      var r = UrlFetchApp.fetch(base + '?select=' + _LINE_DEDUP_SEL + '&order=id.asc&limit=1000&offset=' + off,
                               { method:'get', headers:H, muteHttpExceptions:true });
      if(r.getResponseCode()!==200){ L.push(table + ' : อ่านไม่ได้ HTTP ' + r.getResponseCode()); return; }
      var part = JSON.parse(r.getContentText()||'[]');
      rows = rows.concat(part); off += 1000;
      if(part.length < 1000) break;
    }
    var by = {};
    for(var i=0;i<rows.length;i++){
      var lid = String(rows[i]['lineId']||'');
      if(!/^ORD\d+-\d+$/.test(lid)) continue;
      /* v1.88: lineId ซ้ำแต่เนื้อหาต่าง = คนละแถวจริง (สั่งเพิ่ม/เลขชนกัน) ห้ามลบ — ดูคอมเมนต์ _lineContentKey_ */
      var gk2 = lid + '\u0001' + _lineContentKey_(rows[i]);
      (by[gk2] || (by[gk2]=[])).push(rows[i]);
    }
    var extra = [], bills = {};
    for(var k in by){
      var g = by[k]; if(g.length < 2) continue;
      var keep = null;
      for(var j=0;j<g.length;j++) if(String(g[j]['สถานะจัด']||'').trim()){ keep = g[j]; break; }
      if(!keep){ keep = g[0]; for(var j2=1;j2<g.length;j2++) if(Number(g[j2].id) < Number(keep.id)) keep = g[j2]; }
      for(var j3=0;j3<g.length;j3++) if(g[j3].id !== keep.id){ extra.push(g[j3].id); bills[g[j3].orderId] = (bills[g[j3].orderId]||0)+1; }
    }
    L.push('── ' + table + ' : ' + rows.length + ' แถว · เจอแถวเบิ้ล ' + extra.length + ' แถว จาก ' + Object.keys(bills).length + ' บิล');
    Object.keys(bills).forEach(function(o){ L.push('     ' + o + '  เกิน ' + bills[o] + ' แถว'); });
    if(dry || !extra.length) return;
    var done = 0;
    for(var c=0;c<extra.length;c+=120){
      var part2 = extra.slice(c, c+120);
      try{
        var d = UrlFetchApp.fetch(base + '?id=in.(' + part2.join(',') + ')', { method:'delete', headers:HW, muteHttpExceptions:true });
        if(d.getResponseCode()>=200 && d.getResponseCode()<300) done += part2.length;
        else L.push('     ลบไม่สำเร็จ HTTP ' + d.getResponseCode());
      }catch(e){ L.push('     ลบพัง: ' + e); }
    }
    grand += done;
    L.push('     >>> ลบแล้ว ' + done + ' แถว');
  });
  var msg = (dry ? 'ดูอย่างเดียว (ยังไม่ลบ)' : ('ล้างแถวเบิ้ลเสร็จ รวม ' + grand + ' แถว')) + '\n\n' + L.join('\n');
  Logger.log(msg);
  return msg;
}
/* ═══ 🧹 v1.89 — ล้างแถวผีในชีท: ล้าง "เนื้อหา" ไม่ลบแถว ═══
 * ลบแถวทำให้แถวที่เหลือเลื่อนขึ้น → ออเดอร์ที่กำลังเขียนอยู่ลงผิดตำแหน่ง = เกิดแถวผีเพิ่ม (วงจรไม่จบ)
 * แถวผี = เขียนหลุดตำแหน่ง: ไม่มี orderId/วัน/email/Barcode/ชื่อสินค้า แต่มีตัวเลข (จำนวน/ราคา/ยอด)
 * แถวจริงทุกแบบมี orderId (ROO) หรือ วัน+ชื่อสินค้า (แถวยุคเก่า) → ไม่เข้าเงื่อนไข ไม่โดนแตะ */
function clearGhostRows_(dry){
  var lk = null;
  try { lk = LockService.getScriptLock(); if (!lk.tryLock(30000)) lk = null; } catch(e){ lk = null; }
  try {
    var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
    var out = { ok:true, dry:!!dry, tabs:[] };
    [ORDER_SHEET_NAME, SPECIAL_ORDER_SHEET_NAME].forEach(function(name){
      var sh = ss.getSheetByName(name) || getSheetByGid(ss, name === SPECIAL_ORDER_SHEET_NAME ? SPECIAL_ORDER_SHEET_GID : ORDER_SHEET_GID);
      if (!sh) { out.tabs.push({ tab:name, error:'ไม่เจอแท็บ' }); return; }
      var lastRow = sh.getLastRow(), lastCol = sh.getLastColumn();
      if (lastRow < 2) { out.tabs.push({ tab:name, rows:[] }); return; }
      var vals = sh.getRange(1, 1, lastRow, lastCol).getValues();
      var hdr = vals[0].map(function(h){ return String(h == null ? '' : h).trim(); });
      function ci(n){ return hdr.indexOf(n); }
      var cOid = ci('orderId'), cDay = ci('วัน'), cMail = ci('email'), cBc = ci('Barcode'),
          cNm = ci('ชื่อสินค้า'), cQty = ci('จำนวน'), cPr = ci('ราคา'), cTot = ci('ยอดเงินรวม');
      if (cOid < 0 || cDay < 0) { out.tabs.push({ tab:name, error:'ไม่เจอหัวคอลัมน์ orderId/วัน' }); return; }
      var ghost = [];
      for (var r = 1; r < vals.length; r++){
        var v = vals[r];
        var blank = function(c){ return c < 0 || String(v[c] == null ? '' : v[c]).trim() === ''; };
        var has   = function(c){ return c >= 0 && String(v[c] == null ? '' : v[c]).trim() !== ''; };
        if (blank(cOid) && blank(cDay) && blank(cMail) && blank(cBc) && blank(cNm) && (has(cQty) || has(cPr) || has(cTot)))
          ghost.push(r + 1);
      }
      if (!dry) for (var g = 0; g < ghost.length; g++) sh.getRange(ghost[g], 1, 1, lastCol).clearContent();
      out.tabs.push({ tab:name, rows:ghost, cleared: dry ? 0 : ghost.length });
    });
    return out;
  } finally { if (lk) { try { lk.releaseLock(); } catch(e){} } }
}
function menuClearGhosts(){
  var ui = SpreadsheetApp.getUi();
  var pre = clearGhostRows_(true), lines = [], total = 0;
  pre.tabs.forEach(function(t){
    var n = (t.rows && t.rows.length) || 0; total += n;
    lines.push((t.tab || '?') + ' : ' + (t.error ? t.error : (n + ' แถว' + (n ? ' (แถว ' + t.rows.join(', ') + ')' : ''))));
  });
  if (!total){ ui.alert('🧹 ล้างแถวผี', 'ไม่พบแถวผี ✓\n\n' + lines.join('\n'), ui.ButtonSet.OK); return; }
  var c = ui.alert('🧹 ล้างแถวผี',
    'พบแถวผี:\n' + lines.join('\n') + '\n\nจะ "ล้างเนื้อหา" แถวพวกนี้ (ไม่ลบแถว — แถวอื่นไม่เลื่อน ปลอดภัยแม้มีออเดอร์กำลังเข้า) ยืนยันไหม',
    ui.ButtonSet.YES_NO);
  if (c !== ui.Button.YES) return;
  var res = clearGhostRows_(false);
  ui.alert('🧹 ล้างแถวผี', 'ล้างแล้ว ' + res.tabs.reduce(function(a, t){ return a + (t.cleared || 0); }, 0) + ' แถว', ui.ButtonSet.OK);
}
function menuPreviewDupLines(){ var ui=SpreadsheetApp.getUi(); ui.alert('ดูก่อน: แถวเบิ้ลใน Supabase', fixDupLinesAll(true), ui.ButtonSet.OK); }
function menuFixDupLines(){
  var ui = SpreadsheetApp.getUi();
  var c = ui.alert('ล้างแถวเบิ้ลใน Supabase',
    'จะเก็บไว้บรรทัดละ 1 แถว แล้วลบตัวเกินทิ้ง\n(แถวที่มาร์ค "จัดแล้ว" จะถูกเก็บไว้ก่อนเสมอ)\n\nชีทเป็นแหล่งข้อมูลจริง กู้คืนได้ตลอด — ยืนยันไหม',
    ui.ButtonSet.YES_NO);
  if(c !== ui.Button.YES) return;
  ui.alert('ล้างแถวเบิ้ลใน Supabase', fixDupLinesAll(false), ui.ButtonSet.OK);
}

/* ═══ 📋 v1.76 — สรุปออเดอร์ของ "ร้านตัวเอง" (ทุกร้าน ทั้งร้านส่งและลูกค้าทั่วไป) ═══
 * เดิม getOrdersFor เปิดอ่านแค่แท็บ `order` -> ร้านส่งเปิดแท็บ 📋 มาเจอว่างเปล่ามาตลอด
 * ตัวนี้สแกน **ทั้ง 2 แท็บ** (บิลที่หลุดผิดแท็บก็ยังเห็น) แล้วคืน 2 ก้อน
 *   pending = ยังไม่กดยืนยัน (ตะกร้าที่ใช้ร่วมทุกเครื่อง)
 *   days    = ยืนยันแล้ว ย้อนหลัง 14 วัน จัดกลุ่มตามวัน
 * การจับว่า "แถวนี้ของร้านเรา":
 *   - ร้านส่ง  : ชื่อร้าน (+ สาขา ถ้ามี) — ห้ามใช้รหัสร้าน เพราะบิลเดียวมีหลายรหัสได้ (วัชรี/จนุรักษ์)
 *   - ทั่วไป   : รหัสร้าน เป็นหลัก (แถวที่รหัสว่างค่อยเทียบชื่อ) — กันร้านชื่อซ้ำคนละเจ้า
 *   - uid ตรง = ของเราเสมอ
 */
function getShopOrders_(shop, uid, code, special, branch){
  var out = { ok:true, pending:[], days:[] };
  shop = String(shop||'').trim();
  uid  = String(uid||'').trim();
  code = String(code||'').trim();
  branch = String(branch||'').trim();
  special = !!(special && String(special)!=='0' && String(special)!=='false');
  if(!shop && !uid && !code) return out;

  var id = { name:shop, code:code, uid:uid, branch:branch, special:special };
  function matchFn(nm, cd, nt, ud){
    if(id.uid && ud && ud===id.uid) return { branch:id.branch };            // uid ตรง = ของเราแน่นอน
    if(id.branch && normBranch_(noteBranch_(nt))!==normBranch_(id.branch)) return null;
    if(id.special) return (nm && nm===id.name) ? { branch:id.branch } : null;
    if(id.code) return (cd===id.code || (!cd && nm===id.name)) ? { branch:id.branch } : null;
    return (nm && nm===id.name) ? { branch:id.branch } : null;
  }

  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var cutoff = new Date(); cutoff.setHours(0,0,0,0); cutoff.setDate(cutoff.getDate()-13);
  var acc = {};
  try{ scanHeadSheet_(specialOrderSheet_(ss), [id], cutoff, acc, matchFn); }catch(e){ Logger.log('[shopOrders special] '+e); }
  try{ scanHeadSheet_(ss.getSheetByName(ORDER_SHEET_NAME) || getSheetByGid(ss, ORDER_SHEET_GID), [id], cutoff, acc, matchFn); }catch(e){ Logger.log('[shopOrders order] '+e); }

  var bills = Object.keys(acc).map(function(k){ return acc[k]; });
  out.pending = bills.filter(function(b){ return b.pending; }).sort(function(a,b){ return a.orderId<b.orderId?1:-1; });
  var byDate = {};
  bills.filter(function(b){ return !b.pending; }).forEach(function(b){
    if(!byDate[b.date]) byDate[b.date] = { date:b.date, dayTotal:0, billCount:0, bills:[] };
    byDate[b.date].bills.push(b); byDate[b.date].dayTotal += b.total; byDate[b.date].billCount++;
  });
  function pdd(sv){ var m=String(sv||'').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/); return m?new Date(+m[3],+m[2]-1,+m[1]):null; }
  out.days = Object.keys(byDate).map(function(k){
    var d = byDate[k]; d.bills.sort(function(a,b){ return a.orderId<b.orderId?1:-1; }); return d;
  }).sort(function(a,b){ return (pdd(b.date)||0) - (pdd(a.date)||0); });
  return out;
}

/* ═══ 🗑️ v1.75 — ยกเลิกบิลทั้งใบ ═══
 * เปลี่ยน "สถานะอนุมัติ" ของทุกแถวใน orderId นี้เป็น "ไม่อนุมัติ" — **ไม่ลบแถว** (เก็บร่องรอยไว้)
 * ใช้กับบิลทดสอบ / บิลที่ลูกค้าสั่งผิด · ของที่ยกเลิกจะไม่ถูกนับในโควต้าและไม่เข้าใบจัด
 * ⚠️ แถวที่ "สถานะจัด" มีค่าแล้ว = คลังจัดของไปแล้ว จะถูกข้ามไว้ (ส่ง {force:true} ถ้าจะยกเลิกจริง ๆ)
 */
function cancelOrderById(orderId, opts){
  orderId = String(orderId||'').trim();
  if(!orderId) return 'ใส่เลขบิลด้วย เช่น cancelOrderById("ORD1787215028012")';
  opts = opts || {};
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var targets = [
    { sh: (ss.getSheetByName(ORDER_SHEET_NAME) || getSheetByGid(ss, ORDER_SHEET_GID)), table:'roo_sales',         name:'order' },
    { sh: specialOrderSheet_(ss),                                                       table:'roo_special_sales', name:'Order ร้านส่ง' }
  ];
  var L = [], total = 0;
  function colOf(H, nm){ for(var x=0;x<H.length;x++){ if(normHead(H[x])===normHead(nm)) return x; } return -1; }
  for (var i=0;i<targets.length;i++){
    var sh = targets[i].sh; if(!sh) continue;
    var H = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0];
    var cOid=colOf(H,'orderId'), cSt=colOf(H,'สถานะอนุมัติ'), cPick=colOf(H,'สถานะจัด'),
        cName=colOf(H,'ชื่อสินค้า'), cQty=colOf(H,'จำนวน');
    if(cOid<0 || cSt<0) continue;
    var finds = sh.createTextFinder(orderId).matchEntireCell(true).findAll();
    var rows = [];
    for(var f=0;f<finds.length;f++){ if(finds[f].getColumn()-1===cOid && finds[f].getRow()>=2) rows.push(finds[f].getRow()); }
    if(!rows.length) continue;
    L.push('แท็บ ' + targets[i].name + ' : เจอ ' + rows.length + ' แถว');
    var hit = 0;
    for(var r=0;r<rows.length;r++){
      var rw = rows[r];
      var st = String(sh.getRange(rw, cSt+1).getValue()).trim();
      var pk = cPick>=0 ? String(sh.getRange(rw, cPick+1).getValue()).trim() : '';
      var nm = cName>=0 ? String(sh.getRange(rw, cName+1).getValue()).trim() : '';
      var qt = cQty>=0 ? sh.getRange(rw, cQty+1).getValue() : '';
      if(pk && !opts.force){ L.push('   ข้าม แถว ' + rw + ' ' + nm + ' — จัดของแล้ว (' + pk + ')'); continue; }
      if(st === 'ไม่อนุมัติ'){ L.push('   แถว ' + rw + ' ' + nm + ' ยกเลิกอยู่แล้ว'); continue; }
      sh.getRange(rw, cSt+1).setValue('ไม่อนุมัติ');
      L.push('   OK แถว ' + rw + ' ' + nm + ' x' + qt + '  ' + st + ' -> ไม่อนุมัติ');
      hit++;
    }
    total += hit;
    if(hit){
      try{ if(SUPA_ALL) syncOrderIdToSupabase(sh, null, orderId, targets[i].table); L.push('   ซิงค์ Supabase แล้ว'); }
      catch(e){ L.push('   ซิงค์ Supabase ไม่สำเร็จ: ' + e); }
    }
  }
  var msg = (total ? ('ยกเลิกบิล ' + orderId + ' แล้ว ' + total + ' แถว') : ('ไม่เจอแถวที่ต้องยกเลิกของบิล ' + orderId))
          + '\n' + L.join('\n');
  Logger.log(msg);
  return msg;
}
function menuCancelOrder(){
  var ui = SpreadsheetApp.getUi();
  var res = ui.prompt('ยกเลิกบิลทั้งใบ',
    'ใส่เลขบิล (orderId) ที่จะยกเลิก\nทุกแถวจะกลายเป็น "ไม่อนุมัติ" (ไม่ลบแถว)\nแถวที่จัดของไปแล้วจะถูกข้าม', ui.ButtonSet.OK_CANCEL);
  if(res.getSelectedButton() !== ui.Button.OK) return;
  ui.alert('ยกเลิกบิลทั้งใบ', cancelOrderById(res.getResponseText()), ui.ButtonSet.OK);
}

/* ═══ 🏪 v1.79 — ย้ายบิลจากแท็บ order → "Order ร้านส่ง" + คิดราคาใหม่ตาม Step ของร้าน ═══
 * ใช้กับ: ร้านส่งที่ลงทะเบียน/สั่งด้วยเบอร์ที่ "ไม่ตรง" กับชีทร้านทำราคาพิเศษ → เข้าเป็นลูกค้าทั่วไป
 * บิลเลยลงแท็บ order ราคาปกติ (เคสจริง 22/08: ปรีชาวิลล่า 0616355161 แต่ชีทมาร์ค 0616354292)
 * ⚠️ ก่อนย้าย ต้องแก้ "เบอร์" ในชีทร้านทำราคาพิเศษให้เป็นเบอร์ที่ลูกค้าใช้จริงก่อน — ตัวย้ายอ่านร้านจากเบอร์นั้น
 * ทำอะไร (ต่อบิล): คิดราคาใหม่ = PRICE {Step} ตามหน่วยบรรทัด (ราคาเดิมที่ถูกกว่า = คงไว้ ห้ามแพงขึ้น)
 *   + เติม รหัสร้าน/ชื่อร้าน/เซลล์/รหัสเซลล์/คลัง/ชื่อรูท/วันส่ง ตามร้านส่ง → append ลง Order ร้านส่ง
 *   → ลบแถวต้นทาง → sync Supabase ทั้ง roo_sales (ลบ) และ roo_special_sales (เพิ่ม)
 * กันพลาด: บิลที่ Picker "จัดแล้ว" (เช็ค Supabase) = ไม่ย้าย · มีหน้าสรุปให้ดูก่อนยืนยันเสมอ */
var STOCK_SHEET_ID_MV = '16mYDqAqqJma-_0vCIAajy6bcjdOZ7F6VagxkdkqAB2I';   // Stocksync (PDDT) gid 635140262
function _mvClean_(v){
  var s = String(v == null ? '' : v).trim().replace(/[,\s]/g, '');
  if (/e\+?\d+$/i.test(s)) { var n = Number(s); if (isFinite(n)) s = n.toFixed(0); }
  return s.replace(/\.0+$/, '');
}
function _mvLevel_(u){
  var m = String(u || '').match(/\((CS|BPA|BP|PA|EA)\)\s*$/i);
  if (!m) return '';
  var lv = m[1].toUpperCase(); return lv === 'BPA' ? 'BP' : lv;
}
function _mvColLetter_(i){ var s = ''; i = i + 1; while (i > 0){ var r = (i - 1) % 26; s = String.fromCharCode(65 + r) + s; i = Math.floor((i - 1) / 26); } return s; }
/* ราคาตาม Step จาก Stocksync: bc(ล้างแล้ว) -> {EA,PA,BP,CS} — gviz csv 2 จังหวะ (หัวก่อน แล้ว select 8 คอลัมน์ทุกแถว)
   ⚠️ จงใจไม่ใช้ where — คอลัมน์ CODE เป็น number ได้ where เทียบ string จะคืน 0 แถวเงียบ ๆ (กับดักเดียวกับ ROO v4.25) */
function _mvStepPrices_(step){
  var base = 'https://docs.google.com/spreadsheets/d/' + STOCK_SHEET_ID_MV + '/gviz/tq?tqx=out:csv&gid=635140262&tq=';
  var hdr = Utilities.parseCsv(UrlFetchApp.fetch(base + encodeURIComponent('limit 0'), { muteHttpExceptions: true }).getContentText())[0]
              .map(function(h){ return String(h || '').trim(); });
  var need = ['CODE EA', 'CODE PA', 'CODE BP', 'CODE CS', 'PRICE ' + step + ' EA', 'PRICE ' + step + ' PA', 'PRICE ' + step + ' BP', 'PRICE ' + step + ' CS'];
  var pos = need.map(function(n){ return hdr.indexOf(n); });
  for (var pi = 0; pi < pos.length; pi++){ if (pos[pi] < 0) throw new Error('Stocksync ไม่มีคอลัมน์ "' + need[pi] + '"'); }
  var sel = 'select ' + pos.map(_mvColLetter_).join(',');
  var rows = Utilities.parseCsv(UrlFetchApp.fetch(base + encodeURIComponent(sel), { muteHttpExceptions: true }).getContentText());
  var map = {};
  function num(v){ var n = Number(String(v == null ? '' : v).replace(/,/g, '')); return isNaN(n) ? 0 : n; }
  for (var i = 1; i < rows.length; i++){
    var r = rows[i];
    var pr = { EA: num(r[4]), PA: num(r[5]), BP: num(r[6]), CS: num(r[7]) };
    for (var c = 0; c < 4; c++){
      var bc = _mvClean_(r[c]); if (!bc) continue;
      if (map[bc] === undefined) map[bc] = pr;
      var t = bc.replace(/^0+/, ''); if (t && t !== bc && map[t] === undefined) map[t] = pr;
    }
  }
  return map;
}
/* ร้านส่งปลายทางจากเบอร์ — กติกาเดียวกับแอป (ตัวตน default = แถวไม่มี N + ไม่มีเงื่อนไข) */
/* ♻️ v2.05 — คืนสถานะ "รออนุมัติ" ให้แถวที่ถูกยกเลิกไป (ระบุเลขแถวในชีท) */
function restorePendingRows_(d){
  var tabName = (String(d.tab||'special') === 'order') ? ORDER_SHEET_NAME : SPECIAL_ORDER_SHEET_NAME;
  var oid = String(d.orderId || '').trim();
  var rows = (d.rows || []).map(Number).filter(function(x){ return x > 1; });
  if (!oid || !rows.length) return { ok:false, error:'ต้องมี orderId และ rows' };
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var sh = (tabName === SPECIAL_ORDER_SHEET_NAME) ? specialOrderSheet_(ss)
         : (ss.getSheetByName(ORDER_SHEET_NAME) || getSheetByGid(ss, ORDER_SHEET_GID));
  if (!sh) return { ok:false, error:'เปิดแท็บไม่ได้' };
  var H = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  function c(n){ for (var i = 0; i < H.length; i++){ if (normHead(H[i]) === normHead(n)) return i; } return -1; }
  var cO = c('orderId'), cS = c('สถานะอนุมัติ'), cN = c('ชื่อสินค้า');
  if (cO < 0 || cS < 0) return { ok:false, error:'ไม่เจอคอลัมน์ orderId/สถานะอนุมัติ' };
  var done = [], skip = [];
  var lk = null; try { lk = LockService.getScriptLock(); lk.waitLock(30000); } catch(e){}
  try {
    for (var i2 = 0; i2 < rows.length; i2++){
      var rn = rows[i2];
      var v = sh.getRange(rn, 1, 1, H.length).getValues()[0];
      if (String(v[cO] || '').trim() !== oid){ skip.push({ row:rn, why:'บิลไม่ตรง' }); continue; }
      var _to = String(d.status || 'รออนุมัติ').trim();            // v2.06: ระบุสถานะปลายทางได้ (คืน/ยกเลิก)
      var _from = (_to === 'รออนุมัติ') ? 'ไม่อนุมัติ' : 'รออนุมัติ';
      if (String(v[cS] || '').trim() !== _from){ skip.push({ row:rn, why:'สถานะไม่ใช่ ' + _from }); continue; }
      sh.getRange(rn, cS + 1).setValue(_to);
      done.push({ row:rn, name:String(v[cN] || '').slice(0, 30) });
    }
    SpreadsheetApp.flush();
  } finally { if (lk) { try { lk.releaseLock(); } catch(e){} } }
  if (done.length) { try { syncOrderIdToSupabase(sh, null, oid, (tabName === SPECIAL_ORDER_SHEET_NAME) ? 'roo_special_sales' : 'roo_sales'); } catch(e){} }
  return { ok:true, restored:done.length, rows:done, skipped:skip };
}
/* 🚚 v2.03 — เติม "คลัง/คลังส่ง" ให้บิลที่ระบุ (ใช้กับบิลที่ย้ายมาก่อน v2.03 ซึ่งคลังส่งว่าง)
   ยึด Data Center ตามรหัสเซลล์ของแต่ละแถว (กติกาเดียวกับ writeOrderToSheet) แล้วซิงก์ Supabase */
/* 🚚 v2.32 (Surat 11/09: "ทำไมมะม่วงคู่เป็น W4 ทั้งที่ Customer เป็น W1 — W1 ไม่เห็นออเดอร์ ไม่ได้ไปส่ง")
   v2.30 แก้ "ตอนเขียนใหม่" ไปแล้ว แต่แถวที่เขียน **ก่อน** v2.30 ขึ้นไลฟ์ยังผิดค้างอยู่
   ตัวนี้ไล่ทั้งชีท: แถวไหน "คลังส่ง" ไม่ตรงกับชีท Customer ของร้านนั้น → แก้ให้ตรง
     apply=false  → ดูก่อนเฉย ๆ ไม่เขียนอะไร
     days>0       → ทำเฉพาะ N วันล่าสุด (0 = ทั้งชีท)
   ⚠️ แตะเฉพาะคอลัมน์ "คลังส่ง" · เขียนเฉพาะช่วงที่เปลี่ยนจริง (_writeRuns_) ไม่ทับแถวที่คนอื่นกำลังเขียน
   ⚠️ ร้านที่ไม่มีในชีท Customer = ไม่แตะ (ไม่เดา) */
/* ═══ 📦 v2.33 (Surat 12/09) — เก็บถาวร + ล้างแถวออเดอร์เก่า ═══
   ชีทโตจน IMPORTRANGE หนัก → ย้ายแถวที่ "จบแล้ว" ของเก่าออกไปไฟล์แยก
   🔴 กติกาที่ห้ามพลาด:
     ① แถว "รออนุมัติ" ห้ามแตะเด็ดขาด — นั่นคือตะกร้าลูกค้าที่ยังค้างอยู่
     ② แถวที่อ่านวันไม่ออก ห้ามลบ (ไม่เดา)
     ③ ลบต้องจับ ScriptLock ตัวเดียวกับที่เขียนออเดอร์ + ลบจากล่างขึ้นบนเป็นช่วง ๆ
        (ลบตอนออเดอร์กำลังเขียน = แถวผี — ตัวจุดชนวนเดิม)
     ④ **ห้ามลบถ้ายังไม่ได้เก็บ** — purgeOld เช็คว่า archiveOld เก็บไว้ครบก่อนเสมอ
     ⑤ Supabase ไม่แตะ — ข้อมูลยังอยู่ครบ ดึงกลับได้ */
/* ⚠️ v2.34: เลิกใช้ ScriptProperties — ของโปรเจกต์นี้ **เต็ม** (แคชประวัติ BQ กินหมด)
   เจอตอนรันจริง 12/09: "ใช้พื้นที่เก็บข้อมูลพร็อพเพอร์ตี้เกินโควต้าแล้ว"
   → หาไฟล์เก็บถาวรจาก "ชื่อไฟล์ใน Drive" และเช็คความครบจาก "จำนวนแถวในไฟล์จริง"
   ไม่มี state ให้ค้าง/เพี้ยน และไม่ไปเบียดโควต้าของฟีเจอร์อื่น */
var ARC_FILE_NAME = 'ROO ออเดอร์เก็บถาวร (archive)';

function _arcCut_(cutoff){              // 'yyyy-MM-dd' → timestamp ต้นวัน
  var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(cutoff||'').trim());
  if(!m) return 0;
  return new Date(Number(m[1]), Number(m[2])-1, Number(m[3]), 0, 0, 0).getTime();
}
function _arcFile_(make){
  try{
    var it = DriveApp.getFilesByName(ARC_FILE_NAME);
    while(it.hasNext()){
      var f = it.next();
      if(f.isTrashed && f.isTrashed()) continue;
      return SpreadsheetApp.openById(f.getId());
    }
  }catch(e){ try{ Logger.log('[arcFile] ' + e); }catch(_){} }
  if(make === false) return null;
  var ss = SpreadsheetApp.create(ARC_FILE_NAME);
  try{ ss.getSheets()[0].setName('อ่านก่อน').getRange(1,1,3,1).setValues([
    ['ไฟล์นี้สร้างโดยระบบ ROO — เก็บแถวออเดอร์เก่าที่ย้ายออกจากชีทหลัก'],
    ['ข้อมูลเดิมยังอยู่ใน Supabase ครบทุกแถว ไฟล์นี้เป็นสำเนาสำรองอีกชั้น'],
    ['ห้ามแก้ด้วยมือ — ระบบต่อท้ายอย่างเดียว ไม่ลบ']]); }catch(e){}
  return ss;
}
/* หาแถวที่เข้าเกณฑ์ = จบแล้ว (อนุมัติ/ไม่อนุมัติ) + วันเก่ากว่า cutoff */
function _arcScan_(sh, cutMs){
  var out = { rows:[], mark:[], head:null, total:0, pending:0, nodate:0 };
  var last = sh.getLastRow(); if(last < 2) return out;
  var w = sh.getLastColumn();
  out.head = sh.getRange(1,1,1,w).getValues()[0];
  function col(n){ for(var i=0;i<out.head.length;i++){ if(normHead(out.head[i])===normHead(n)) return i; } return -1; }
  var cD=col('วัน'), cT=col('เวลา'), cS=col('สถานะอนุมัติ');
  if(cD<0 || cS<0) { out.error='ไม่เจอคอลัมน์ วัน/สถานะอนุมัติ'; return out; }
  var V = sh.getRange(2,1,last-1,w).getValues();
  out.total = V.length;
  for(var i=0;i<V.length;i++){
    out.mark.push(false);
    var st = String(V[i][cS]||'').trim();
    if(st === 'รออนุมัติ'){ out.pending++; continue; }        // ① ห้ามแตะ
    if(st !== 'อนุมัติ' && st !== 'ไม่อนุมัติ') continue;      // สถานะแปลก = ไม่แตะ
    var ts = _rowStamp_(V[i][cD], cT>=0 ? V[i][cT] : '');
    if(!ts){ out.nodate++; continue; }                         // ② อ่านวันไม่ออก = ไม่ลบ
    if(ts >= cutMs) continue;
    out.mark[i] = true; out.rows.push(V[i]);
  }
  return out;
}
function _arcSheets_(ss, tabName){
  var L = [];
  if(!tabName || tabName === ORDER_SHEET_NAME)
    L.push({ nm:ORDER_SHEET_NAME, sh: ss.getSheetByName(ORDER_SHEET_NAME) || getSheetByGid(ss, ORDER_SHEET_GID) });
  if(!tabName || tabName === SPECIAL_ORDER_SHEET_NAME)
    L.push({ nm:SPECIAL_ORDER_SHEET_NAME, sh: specialOrderSheet_(ss) });
  return L.filter(function(x){ return !!x.sh; });
}

/* ── ① เก็บถาวร (ก็อปอย่างเดียว ไม่ลบอะไร) ─────────────────────────── */
function archiveOld_(cutoff, tabName, apply){
  var cutMs = _arcCut_(cutoff);
  if(!cutMs) return { ok:false, error:'ใส่ cutoff เป็น yyyy-MM-dd เช่น 2026-09-01' };
  var res = { ok:true, cutoff:cutoff, apply:!!apply, tabs:[] };
  try{
    var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
    var arc = apply ? _arcFile_(true) : null;
    if(arc) res.archiveUrl = arc.getUrl();
    _arcSheets_(ss, tabName).forEach(function(T){
      var s = _arcScan_(T.sh, cutMs);
      var info = { tab:T.nm, total:s.total, willArchive:s.rows.length,
                   keepPending:s.pending, keepNoDate:s.nodate, willRemain:s.total - s.rows.length };
      if(s.error){ info.error = s.error; res.tabs.push(info); return; }
      if(apply && s.rows.length){
        var name = T.nm + ' ถึง ' + cutoff;
        var tgt = arc.getSheetByName(name);
        if(!tgt){ tgt = arc.insertSheet(name); tgt.getRange(1,1,1,s.head.length).setValues([s.head]).setFontWeight('bold'); tgt.setFrozenRows(1); }
        else { tgt.getRange(2,1,Math.max(tgt.getLastRow()-1,1), Math.max(tgt.getLastColumn(),1)).clearContent(); }
        var CH = 1500, wrote = 0;                        // เขียนทีละก้อน กันหมดเวลา
        for(var p=0;p<s.rows.length;p+=CH){
          var part = s.rows.slice(p, p+CH);
          tgt.getRange(2+p, 1, part.length, s.head.length).setValues(part);
          wrote += part.length;
        }
        SpreadsheetApp.flush();
        info.archived = wrote;
        info.archiveRows = tgt.getLastRow() - 1;          // นับจากไฟล์จริง ไม่ใช่นับจากตัวแปร
      }
      res.tabs.push(info);
    });
  }catch(e){ return { ok:false, error:String(e) }; }
  return res;
}

/* ── ② ลบจริง (ยอมลบเฉพาะที่เก็บไว้ครบแล้ว) ───────────────────────── */
function purgeOld_(cutoff, tabName, apply){
  var cutMs = _arcCut_(cutoff);
  if(!cutMs) return { ok:false, error:'ใส่ cutoff เป็น yyyy-MM-dd เช่น 2026-09-01' };
  var res = { ok:true, cutoff:cutoff, apply:!!apply, tabs:[] };
  var lock = null;
  try{
    var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
    var arc = _arcFile_(false);     /* v2.34: เช็คความครบจาก "ไฟล์เก็บถาวรจริง" ไม่ใช่ตัวเลขที่จำไว้ */
    if(!arc) return { ok:false, error:'ยังไม่มีไฟล์เก็บถาวร — สั่ง archiveOld ก่อน' };
    res.archiveUrl = arc.getUrl();
    if(apply){
      /* ③ ล็อกตัวเดียวกับที่เขียนออเดอร์ — ห้ามลบตอนมีบิลกำลังวิ่ง */
      lock = LockService.getScriptLock();
      if(!lock.tryLock(30000)) return { ok:false, error:'คิวเขียนออเดอร์ไม่ว่าง — ลองใหม่อีกที' };
    }
    _arcSheets_(ss, tabName).forEach(function(T){
      var s = _arcScan_(T.sh, cutMs);
      var _at = arc.getSheetByName(T.nm + ' ถึง ' + cutoff);
      var kept = _at ? Math.max(_at.getLastRow() - 1, 0) : 0;
      var info = { tab:T.nm, total:s.total, willDelete:s.rows.length, archived:kept,
                   keepPending:s.pending, keepNoDate:s.nodate };
      if(s.error){ info.error = s.error; res.tabs.push(info); return; }
      /* ④ ตัวล็อกกันลบก่อนเก็บ */
      if(s.rows.length && kept < s.rows.length){
        info.error = 'ยังเก็บถาวรไม่ครบ (เก็บ ' + kept + ' / จะลบ ' + s.rows.length + ') — สั่ง archiveOld ก่อน';
        res.tabs.push(info); return;
      }
      if(!apply || !s.rows.length){ res.tabs.push(info); return; }
      /* รวมเป็นช่วงติดกัน แล้วลบจาก "ล่างขึ้นบน" — เร็วกว่าและ index ไม่เลื่อน */
      var runs = [], i = s.mark.length - 1;
      while(i >= 0){
        if(!s.mark[i]){ i--; continue; }
        var j = i; while(j-1 >= 0 && s.mark[j-1]) j--;
        runs.push({ start: j+2, count: i-j+1 });
        i = j - 1;
      }
      var deleted = 0, t0 = new Date().getTime();
      for(var k=0;k<runs.length;k++){
        if(new Date().getTime()-t0 > 220000){ info.note = '⏱ ใกล้หมดเวลา — ลบไปได้ ' + deleted + ' แถว (สั่งซ้ำได้ ปลอดภัย)'; break; }
        T.sh.deleteRows(runs[k].start, runs[k].count);
        deleted += runs[k].count;
      }
      SpreadsheetApp.flush();
      info.deleted = deleted; info.runs = runs.length;
      info.rowsAfter = T.sh.getLastRow() - 1;
      res.tabs.push(info);
    });
  }catch(e){ return { ok:false, error:String(e) }; }
  finally{ try{ if(lock) lock.releaseLock(); }catch(e){} }
  return res;
}

function fixWhAll_(apply, days){
  var res = { ok:true, apply:!!apply, days:days||0, tabs:[] };
  try{
    var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
    var smap = custShipWhMap_(ss);
    res.customer = { byCode:Object.keys(smap.byCode).length, byName:Object.keys(smap.byName).length };
    if (!res.customer.byCode && !res.customer.byName) return { ok:false, error:'อ่านคลังส่งจากชีท Customer ไม่ได้ — ยกเลิก (ไม่แตะชีท)' };
    var cutoff = days>0 ? (new Date().getTime() - days*864e5) : 0;
    [{ nm:ORDER_SHEET_NAME, sh: ss.getSheetByName(ORDER_SHEET_NAME) || getSheetByGid(ss, ORDER_SHEET_GID), tb:'roo_sales' },
     { nm:SPECIAL_ORDER_SHEET_NAME, sh: specialOrderSheet_(ss), tb:'roo_special_sales' }].forEach(function(T){
      if(!T.sh) return;
      var last = T.sh.getLastRow(); if(last<2) return;
      var H = T.sh.getRange(1,1,1,T.sh.getLastColumn()).getValues()[0];
      function c(n){ for(var i=0;i<H.length;i++){ if(normHead(H[i])===normHead(n)) return i; } return -1; }
      var cWhs=c('คลังส่ง'), cShop=c('ชื่อร้าน'), cCode=c('รหัสร้าน'), cOid=c('orderId'), cD=c('วัน'), cT=c('เวลา');
      if(cWhs<0 || cShop<0){ res.tabs.push({ tab:T.nm, error:'ไม่เจอคอลัมน์ คลังส่ง/ชื่อร้าน' }); return; }
      var need = Math.max(cWhs,cShop,cCode,cOid,cD,cT)+1;
      var V = T.sh.getRange(2,1,last-1,need).getValues();
      var cur = [], chg = [], n=0, touched={}, detail={};
      for(var i=0;i<V.length;i++){
        var got = String(V[i][cWhs]||'').trim();
        cur.push(got); chg.push(false);
        var nm = String(V[i][cShop]||'').trim(); if(!nm) continue;
        if(cutoff){ var st=_rowStamp_(V[i][cD], V[i][cT]); if(!st || st<cutoff) continue; }
        var cd = cCode>=0 ? String(V[i][cCode]||'').trim().replace(/\.0$/,'') : '';
        var want = smap.byCode[cd] || smap.byName[nm] || '';
        if(!want || want===got) continue;
        var k = nm.slice(0,26) + ' : ' + (got||'(ว่าง)') + ' → ' + want;
        detail[k] = (detail[k]||0)+1;
        cur[i] = want; chg[i] = true; n++;
        if(cOid>=0){ var o=String(V[i][cOid]||'').trim(); if(o) touched[o]=1; }
      }
      var info = { tab:T.nm, rows:n, bills:Object.keys(touched).length, detail:detail };
      if(n && apply){
        _writeRuns_(T.sh, cWhs+1, 2, cur, chg);
        SpreadsheetApp.flush();
        var done=0, t0=new Date().getTime();
        for(var o2 in touched){
          if(new Date().getTime()-t0 > 200000){ info.note='⏱ ใกล้หมดเวลา — sync Supabase ไปได้ '+done+' บิล (รันซ้ำได้ ปลอดภัย)'; break; }
          try{ syncOrderIdToSupabase(T.sh, null, o2, T.tb); done++; }catch(e){}
        }
        info.supabaseSynced = done;
      }
      res.tabs.push(info);
    });
  }catch(e){ return { ok:false, error:String(e) }; }
  return res;
}
function fixWhForOrders_(orderIdsStr){
  var oids = String(orderIdsStr || '').split(/[,\s]+/).filter(function(x){ return !!x; });
  if (!oids.length) return { ok:false, error:'ใส่เลขบิลด้วย' };
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var out = [];
  [{ sh: ss.getSheetByName(ORDER_SHEET_NAME) || getSheetByGid(ss, ORDER_SHEET_GID), tb:'roo_sales', nm:ORDER_SHEET_NAME },
   { sh: specialOrderSheet_(ss), tb:'roo_special_sales', nm:SPECIAL_ORDER_SHEET_NAME }].forEach(function(t){
    if (!t.sh) return;
    var last = t.sh.getLastRow(); if (last < 2) return;
    var H = t.sh.getRange(1, 1, 1, t.sh.getLastColumn()).getValues()[0];
    function c(n){ for (var i = 0; i < H.length; i++){ if (normHead(H[i]) === normHead(n)) return i; } return -1; }
    var cO = c('orderId'), cSal = c('รหัสเซลล์'), cWh = c('คลัง'), cWhs = c('คลังส่ง');
    var cShop = c('ชื่อร้าน'), cCode = c('รหัสร้าน');   /* v2.32: ต้องรู้ร้าน เพื่อยึดคลังส่งของร้าน */
    if (cO < 0 || cSal < 0 || cWhs < 0) return;
    var _sm = custShipWhMap_(ss);   /* v2.32: รหัสร้าน/ชื่อร้าน → คลังส่ง (ชีท Customer) */
    var vals = t.sh.getRange(2, 1, last - 1, H.length).getValues();
    var touched = {}, n = 0;
    for (var i2 = 0; i2 < vals.length; i2++){
      var oid = String(vals[i2][cO] || '').trim();
      if (oids.indexOf(oid) < 0) continue;
      var code = String(vals[i2][cSal] || '').trim(); if (!code) continue;
      var swh = '', sel = '';
      /* 🚚 v2.32: คลังส่งยึด "ร้าน" ก่อน (ชีท Customer) → ไม่เจอค่อยใช้ของเซลล์
         เดิมใช้ของเซลล์อย่างเดียว → ซ่อมแล้วก็ยังผิดเหมือนเดิม (เคสมะม่วงคู่ 08/09) */
      try {
        var _c2 = cCode>=0 ? String(vals[i2][cCode]||'').trim().replace(/\.0$/,'') : '';
        var _n2 = cShop>=0 ? String(vals[i2][cShop]||'').trim() : '';
        swh = (_sm.byCode[_c2] || _sm.byName[_n2] || '') || shipWhFor_(code);
        sel = sellWhFor_(code);
      } catch (e) {}
      var row = i2 + 2, did = false;
      if (swh && String(vals[i2][cWhs] || '').trim() !== swh){ t.sh.getRange(row, cWhs + 1).setValue(swh); did = true; }
      if (cWh >= 0 && sel && String(vals[i2][cWh] || '').trim() !== sel){ t.sh.getRange(row, cWh + 1).setValue(sel); did = true; }
      if (did){ n++; touched[oid] = 1; }
    }
    if (n){
      SpreadsheetApp.flush();
      Object.keys(touched).forEach(function(oid){ try { syncOrderIdToSupabase(t.sh, null, oid, t.tb); } catch (e) {} });
      out.push({ tab:t.nm, rows:n, bills:Object.keys(touched) });
    }
  });
  return { ok:true, fixed:out };
}
/* 🏪 v2.02 — หา "เบอร์ร้านส่ง" จาก LINE uid (คอลัมน์ User ID ในชีทร้านทำราคาพิเศษ)
   ใช้กับกรณีลูกค้าร้านส่งล็อกอินด้วยไลน์ แต่เบอร์ที่ลงทะเบียนไม่ตรงกับเบอร์ในชีทร้านพิเศษ
   -> แอปฝั่งลูกค้า (ก่อน v4.46) ส่งมาเป็น "ลูกค้าทั่วไป" ทำให้บิลลงแท็บผิด + ราคาผิด */
function _mvPhoneByUid_(uid){
  uid = String(uid || '').trim();
  if (!uid) return '';
  try {
    var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
    var sh = getSheetByGid(ss, SPECIAL_SHEET_GID); if (!sh) return '';
    var H = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
    function c(n){ for (var i = 0; i < H.length; i++){ if (normHead(H[i]) === normHead(n)) return i; } return -1; }
    var cPh = c('เบอร์'), cU = c('User ID'), cU2 = c('User ID เพิ่ม');
    if (cPh < 0 || cU < 0) return '';
    var last = sh.getLastRow(); if (last < 2) return '';
    var data = sh.getRange(2, 1, last - 1, H.length).getValues();
    for (var i2 = 0; i2 < data.length; i2++){
      var u1 = String(data[i2][cU] || '').trim();
      var u2 = cU2 >= 0 ? String(data[i2][cU2] || '') : '';
      if (u1 === uid || (u2 && u2.indexOf(uid) >= 0))
        return String(data[i2][cPh] || '').replace(/\D/g, '');
    }
  } catch (e) { try { Logger.log('[mvPhoneByUid] ' + e); } catch (_) {} }
  return '';
}
function _mvSpecialByPhone_(phone){
  phone = String(phone || '').replace(/\D/g, '');
  if (!phone) return null;
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var sh = getSheetByGid(ss, SPECIAL_SHEET_GID); if (!sh) return null;
  var H = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function(h){ return String(h || '').trim(); });
  function c(n){ for (var i = 0; i < H.length; i++){ if (normHead(H[i]) === normHead(n)) return i; } return -1; }
  var cPh = c('เบอร์'), cCode = c('รหัสร้าน'), cName = c('ชื่อร้าน'), cInv = c('ใบกำกับ'), cStep = c('Step'),
      cT = c('CAT TYPE'), cB = c('CAT BRAND'), cV = c('CAT VENDOR'), cCr = c('เครดิต'), cBr = c('สาขา');
  if (cPh < 0 || cCode < 0) return null;
  var last = sh.getLastRow(); if (last < 2) return null;
  var data = sh.getRange(2, 1, last - 1, H.length).getValues();
  var rows = [];
  for (var i2 = 0; i2 < data.length; i2++){
    if (String(data[i2][cPh] || '').replace(/\D/g, '') !== phone) continue;
    var row = data[i2];
    var g = function(ci){ return ci >= 0 ? String(row[ci] == null ? '' : row[ci]).trim() : ''; };
    rows.push({ code: _mvClean_(g(cCode)), name: g(cName), noInv: g(cInv).toUpperCase() === 'N', step: g(cStep),
                cond: !!(g(cT) || g(cB) || g(cV) || g(cCr)), branch: g(cBr) });
  }
  if (!rows.length) return null;
  var inv = null;
  for (var a = 0; a < rows.length && !inv; a++){ if (!rows[a].noInv && !rows[a].cond) inv = rows[a]; }
  for (var b = 0; b < rows.length && !inv; b++){ if (!rows[b].noInv) inv = rows[b]; }
  inv = inv || rows[0];
  var branch = ''; for (var d2 = 0; d2 < rows.length && !branch; d2++){ branch = rows[d2].branch; }
  return { code: inv.code, name: inv.name, step: (inv.step || 'S00').toUpperCase(), branch: branch, nRows: rows.length };
}
/* บิลนี้ Picker จัดไปแล้วหรือยัง — สถานะจัดตัวจริงอยู่ใน Supabase (ชีทมีแค่สำเนา) */
function _mvPicked_(orderId){
  try {
    if (!SUPABASE_URL || SUPABASE_URL.indexOf('PASTE') >= 0 || !SUPABASE_KEY || SUPABASE_KEY.indexOf('PASTE') >= 0) return false;
    var u = SUPABASE_URL + '/rest/v1/roo_sales?orderId=eq.' + encodeURIComponent(orderId)
          + '&select=' + encodeURIComponent('"สถานะจัด"') + '&limit=5000';
    var r = UrlFetchApp.fetch(u, { headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + SUPABASE_KEY }, muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) return false;
    var arr = JSON.parse(r.getContentText() || '[]');
    for (var i = 0; i < arr.length; i++){ if (String(arr[i]['สถานะจัด'] || '').indexOf('จัดแล้ว') >= 0) return true; }
  } catch (e) {}
  return false;
}
/* ตัวจริง — opts.dry=true = คำนวณ+สรุปอย่างเดียว ไม่เขียนอะไรเลย */
function moveOrdersToSpecial(orderIdsStr, phone, opts){
  opts = opts || {};
  var oids = String(orderIdsStr || '').split(/[,\s]+/).filter(function(x){ return !!x; });
  if (!oids.length) return 'ใส่เลขบิลด้วย (ORD... คั่นลูกน้ำได้)';
  var sp = _mvSpecialByPhone_(phone);
  if (!sp || !sp.code) return 'ไม่เจอเบอร์ ' + phone + ' ในชีทร้านทำราคาพิเศษ\nแก้คอลัมน์ "เบอร์" ของร้านในชีทให้เป็นเบอร์ที่ลูกค้าใช้จริงก่อน แล้วค่อยย้าย';
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var src = ss.getSheetByName(ORDER_SHEET_NAME) || getSheetByGid(ss, ORDER_SHEET_GID);
  var dst = specialOrderSheet_(ss);
  if (!src || !dst) return 'เปิดแท็บ order / Order ร้านส่ง ไม่ได้';
  fixOrderHeader_(dst);                                        // เคยเจอหัวแท็บนี้เพี้ยนจริง (v1.67)
  var HS = src.getRange(1, 1, 1, src.getLastColumn()).getValues()[0];
  var HD = dst.getRange(1, 1, 1, dst.getLastColumn()).getValues()[0];
  function colOf(H, nm){ for (var x = 0; x < H.length; x++){ if (normHead(H[x]) === normHead(nm)) return x; } return -1; }
  var sOid = colOf(HS, 'orderId'), sBc = colOf(HS, 'Barcode'), sUn = colOf(HS, 'หน่วย'), sPr = colOf(HS, 'ราคา'),
      sQt = colOf(HS, 'จำนวน'), sTt = colOf(HS, 'ยอดเงินรวม'), sSt = colOf(HS, 'สถานะอนุมัติ'),
      sNm = colOf(HS, 'ชื่อสินค้า'), sNt = colOf(HS, 'หมายเหตุ');
  if (sOid < 0 || sBc < 0 || sUn < 0 || sPr < 0 || sQt < 0) return 'แท็บ order หัวคอลัมน์ไม่ครบ (orderId/Barcode/หน่วย/ราคา/จำนวน)';
  var idn = { shopCode: sp.code, customerName: sp.name, phone: String(phone || '') };
  try { resolveSpecialSalesman_(idn); } catch (e) {}
  var priceMap;
  try { priceMap = _mvStepPrices_(sp.step); }
  catch (e) { return 'ดึงราคา ' + sp.step + ' จาก Stocksync ไม่ได้: ' + e + '\nยังไม่ได้ย้ายอะไรเลย'; }
  var OVR = {};                                                // ค่า override ต่อคอลัมน์ปลายทาง (ตามชื่อหัว)
  OVR['รหัสร้าน'] = sp.code; OVR['ชื่อร้าน'] = sp.name;
  if (idn.salemanName) OVR['ชื่อ-สกุล'] = idn.salemanName;
  if (idn.salemanCode) OVR['รหัสเซลล์'] = idn.salemanCode;
  if (idn.warehouse)   OVR['คลัง'] = idn.warehouse;
  /* 🚚 v2.03 — เดิมย้ายแล้ว "คลังส่ง" ว่าง (ตัวเขียนออเดอร์ปกติเติมให้เสมอ แต่ตัวย้ายลืม)
     ผล: Picker/ใบจัด ไม่รู้คลัง + Supabase คอลัมน์คลังส่งเป็น NULL → แอดมินต้องมาพิมพ์เองในชีท */
  try {
    var _swh = shipWhFor_(idn.salemanCode), _sel = sellWhFor_(idn.salemanCode);
    if (_swh) OVR['คลังส่ง'] = _swh;
    if (_sel) OVR['คลัง'] = _sel;
  } catch (e) {}
  if (idn.route)       OVR['ชื่อรูท'] = idn.route;
  if (idn.shipDay)     OVR['วันส่ง'] = idn.shipDay;
  var L = [], out = [], totOld = 0, totNew = 0, nDown = 0, nSame = 0, nNoSp = 0;
  L.push('ร้านปลายทาง: ' + sp.name + ' (รหัส ' + sp.code + ' · Step ' + sp.step + (sp.branch ? (' · สาขา ' + sp.branch) : '') + ')');
  L.push('เซลล์: ' + (idn.salemanName || '-') + ' (' + (idn.salemanCode || '-') + ') · คลัง ' + (idn.warehouse || '-') + ' · รูท ' + (idn.route || '-') + ' · วันส่ง ' + (idn.shipDay || '-'));
  for (var o = 0; o < oids.length; o++){
    var oid = oids[o];
    var finds = src.createTextFinder(oid).matchEntireCell(true).findAll();
    var rowNums = [];
    for (var f = 0; f < finds.length; f++){ if (finds[f].getColumn() - 1 === sOid && finds[f].getRow() >= 2) rowNums.push(finds[f].getRow()); }
    if (!rowNums.length){ L.push('❌ ไม่เจอบิล ' + oid + ' ในแท็บ order'); continue; }
    if (_mvPicked_(oid)){ L.push('⛔ ข้ามบิล ' + oid + ' — Picker จัดของไปแล้ว (อาจนำเข้า B-Plus แล้ว) ต้องจัดการมือ'); continue; }
    rowNums.sort(function(a, b){ return a - b; });
    var minR = rowNums[0], maxR = rowNums[rowNums.length - 1];
    var block = src.getRange(minR, 1, maxR - minR + 1, HS.length).getValues();
    var nRows = 0;
    for (var bi = 0; bi < block.length; bi++){
      var rv = block[bi];
      if (String(rv[sOid] || '').trim() !== oid) continue;
      nRows++;
      var bc = _mvClean_(rv[sBc]), lv = _mvLevel_(rv[sUn]);
      var old = Number(String(rv[sPr] == null ? '' : rv[sPr]).replace(/,/g, '')) || 0;
      var qty = Number(String(rv[sQt] == null ? '' : rv[sQt]).replace(/,/g, '')) || 0;
      var pm = priceMap[bc] || priceMap[bc.replace(/^0+/, '')];
      var spPrice = (pm && lv) ? (pm[lv] || 0) : 0;
      var nw;
      if (spPrice > 0){ nw = (old > 0 && old < spPrice) ? old : spPrice; if (nw < old) nDown++; else nSame++; }
      else { nw = old; nNoSp++; L.push('⚠️ ' + String(rv[sNm] || '').slice(0, 30) + ' — ไม่มีราคา ' + sp.step + ' (' + (lv || 'อ่านหน่วยไม่ออก') + ') คงราคาเดิม ' + old); }
      var st = sSt >= 0 ? String(rv[sSt] || '').trim() : '';
      if (st === 'อนุมัติ'){ totOld += old * qty; totNew += nw * qty; }
      var row = [];
      for (var dc = 0; dc < HD.length; dc++){
        var hname = String(HD[dc] || '').trim();
        var sc = hname ? colOf(HS, hname) : -1;
        var v = sc >= 0 ? rv[sc] : '';
        if (OVR.hasOwnProperty(hname)) v = OVR[hname];
        if (hname === 'ราคา') v = nw;
        else if (hname === 'ยอดเงินรวม') v = nw * qty;
        else if (hname === 'หมายเหตุ' && sp.branch){
          var nt = sNt >= 0 ? String(rv[sNt] || '').trim() : '';
          if (nt.replace(/\s+/g, '').indexOf('สาขา' + sp.branch.replace(/\s+/g, '')) < 0) v = 'สาขา ' + sp.branch + (nt ? (' · ' + nt) : '');
        }
        row.push(v === undefined ? '' : v);
      }
      out.push(row);
    }
    L.push('บิล ' + oid + ' : ' + nRows + ' แถว' + (opts.dry ? ' (พร้อมย้าย)' : ''));
    if (opts.dry) continue;
    /* ── เขียนจริง: append ก่อน → ลบต้นทาง → sync (ทำต่อบิล จะได้ sync เป็นชุด ๆ) ── */
    var lock = LockService.getScriptLock();
    try { lock.waitLock(30000); } catch (eL) { L.push('⛔ บิล ' + oid + ' — ระบบไม่ว่าง (lock ไม่ได้) ลองใหม่อีกครั้ง'); out = []; continue; }
    try {
      var toWrite = out; out = [];
      if (toWrite.length){
        var start = dst.getLastRow() + 1;
        var needRows = (start + toWrite.length - 1) - dst.getMaxRows();
        if (needRows > 0) dst.insertRowsAfter(dst.getMaxRows(), needRows);          // กันกริดเต็ม (แบบเดียวกับ writeOrderToSheet)
        var dBc = colOf(HD, 'Barcode'), dTm = colOf(HD, 'เวลา'), dGrp = colOf(HD, 'วันกำหนดส่ง');
        if (dBc >= 0) dst.getRange(start, dBc + 1, toWrite.length, 1).setNumberFormat('@');   // บาร์โค้ดยาวห้ามกลายเป็น 8.85E+12
        if (dTm >= 0) dst.getRange(start, dTm + 1, toWrite.length, 1).setNumberFormat('@');
        if (dGrp >= 0) dst.getRange(start, dGrp + 1, toWrite.length, 1).setNumberFormat('@');
        dst.getRange(start, 1, toWrite.length, HD.length).setValues(toWrite);
        L.push('   เขียนลง Order ร้านส่ง แล้ว ' + toWrite.length + ' แถว');
        /* ลบต้นทาง ล่างขึ้นบน จับกลุ่มแถวติดกันลบทีเดียว */
        var del = rowNums.slice().sort(function(a, b){ return b - a; });
        var i3 = 0, nDel = 0;
        while (i3 < del.length){
          var end = del[i3], start = end;
          while (i3 + 1 < del.length && del[i3 + 1] === start - 1){ i3++; start = del[i3]; }
          src.deleteRows(start, end - start + 1); nDel += (end - start + 1);
          i3++;
        }
        L.push('   ลบจากแท็บ order แล้ว ' + nDel + ' แถว');
        try { if (SUPA_ALL) { syncOrderIdToSupabase(src, null, oid, 'roo_sales'); syncOrderIdToSupabase(dst, null, oid, 'roo_special_sales'); L.push('   ซิงค์ Supabase แล้ว (roo_sales ลบ · roo_special_sales เพิ่ม)'); } }
        catch (eS) { L.push('   ⚠️ ซิงค์ Supabase ไม่สำเร็จ: ' + eS + ' — กดเมนู "ดันข้อมูลชีท → Supabase" ซ้ำได้'); }
      }
    } catch (eW) {
      L.push('⛔ บิล ' + oid + ' ย้ายไม่สำเร็จ: ' + eW + '\n   ตรวจแท็บ Order ร้านส่ง ว่ามีแถวเบิ้ลไหมก่อนลองใหม่');
    } finally { try { lock.releaseLock(); } catch (e4) {} }
  }
  L.push('');
  L.push('ยอดบิล (เฉพาะแถวอนุมัติ): เดิม ' + Math.round(totOld).toLocaleString() + ' → ใหม่ ' + Math.round(totNew).toLocaleString() + ' บาท (ลดให้ลูกค้า ' + Math.round(totOld - totNew).toLocaleString() + ')');
  L.push('บรรทัดราคาลดลง ' + nDown + ' · เท่าเดิม ' + nSame + (nNoSp ? (' · หา ' + sp.step + ' ไม่เจอ ' + nNoSp) : ''));
  if (!opts.dry) L.push('\n📨 อยากส่งสรุปราคาใหม่เข้าไลน์ลูกค้า: คลิกแถวของบิลในแท็บ Order ร้านส่ง → เมนู "ส่งสรุปออเดอร์ใหม่"');
  var msg = L.join('\n');
  Logger.log(msg);
  return msg;
}
function menuMoveToSpecial(){
  var ui = SpreadsheetApp.getUi();
  var a = ui.prompt('🏪 ย้ายบิลไป Order ร้านส่ง',
    'ใส่เลขบิล (orderId) ที่จะย้ายจากแท็บ order — หลายบิลคั่นด้วยลูกน้ำ\n\n⚠️ ต้องแก้ "เบอร์" ของร้านในชีทร้านทำราคาพิเศษให้เป็นเบอร์ที่ลูกค้าใช้จริงก่อน', ui.ButtonSet.OK_CANCEL);
  if (a.getSelectedButton() !== ui.Button.OK) return;
  var oids = String(a.getResponseText() || '').trim();
  if (!oids) return;
  var b = ui.prompt('🏪 ย้ายบิลไป Order ร้านส่ง', 'ใส่ "เบอร์" ของร้านส่งปลายทาง (ตามชีทร้านทำราคาพิเศษ)', ui.ButtonSet.OK_CANCEL);
  if (b.getSelectedButton() !== ui.Button.OK) return;
  var phone = String(b.getResponseText() || '').trim();
  var preview = moveOrdersToSpecial(oids, phone, { dry: true });
  var go = ui.alert('ตรวจก่อนย้าย (ยังไม่ได้เขียนอะไร)', preview + '\n\nยืนยันย้ายเลยไหม?', ui.ButtonSet.YES_NO);
  if (go !== ui.Button.YES) return;
  ui.alert('🏪 ย้ายบิลไป Order ร้านส่ง', moveOrdersToSpecial(oids, phone), ui.ButtonSet.OK);
}

function onOpenMenu(){
  try{
    SpreadsheetApp.getUi().createMenu('🔄 Back-fill')
      .addItem('เติมรหัส/เซลล์/คลัง/คลังส่ง/ชื่อร้าน/ชื่อรูท/วันส่ง + sync ชื่อลงทะเบียน', 'menuRunBackfill')
      .addSeparator()
      .addItem('👀 ดูก่อน: ร้านส่ง — เซลล์/รูท/วันส่ง ที่ยังไม่ตรงรหัสร้าน', 'menuPreviewFixSpecial')
      .addItem('🔧 ซ่อมเลย: ร้านส่ง — เซลล์/รูท/วันส่ง ตามรหัสร้านรายบรรทัด', 'menuFixSpecial')
      .addToUi();
    /* ⭐ v1.46 — เมนูซ่อมข้อมูล: กดจากในชีทได้เลย ไม่ต้องเข้า Apps Script ไปหาชื่อฟังก์ชัน */
    SpreadsheetApp.getUi().createMenu('🔌 ตั้งค่าแอป')
      .addItem('สร้าง/อัปเดตแท็บ "ตั้งค่าแอป" (สวิตช์เปิด-ปิดฟีเจอร์)', 'setupSettingSheet')
      .addItem('สร้างแท็บ "สินค้าสนใจ" + "สรุปสินค้าสนใจ"', 'setupInterestSheets')
      .addItem('📊 เติม "สถานะรวม" ในแท็บสรุปสินค้าสนใจ', 'menuIntSumStatus')
      .addItem('🧾 สร้างแท็บ "เคยซื้อแต่ไม่ได้สั่ง"', 'setupMissSheet')
      .addItem('🗑️ ลบแถว "รออนุมัติ" ของบิล (ชีท+Supabase)', 'menuDelPending')
      .addToUi();
    SpreadsheetApp.getUi().createMenu('🛠️ ซ่อมข้อมูล')
      .addItem('🧹 ล้างแถวผีในชีท (ล้างเนื้อหา ไม่ลบแถว)', 'menuClearGhosts')
      .addItem('👀 ดูก่อน: แถวเบิ้ลใน Supabase (สแกนเอง)', 'menuPreviewDupLines')
      .addItem('🩹 ล้างแถวเบิ้ลใน Supabase (สแกนเอง)', 'menuFixDupLines')
      .addItem('1️⃣ ล้างแถวเบิ้ลใน Supabase (ลิสต์เก่า)', 'menuFixDupBills')
      .addItem('2️⃣ ดันข้อมูลชีท → Supabase ทั้งหมด (กดซ้ำได้)', 'menuResyncSupabase')
      .addSeparator()
      .addItem('🔖 เติมรหัสบรรทัดให้แถวเก่า', 'menuFixLineIds')
      .addItem('🚚 ซ่อมคลัง/คลังส่ง ตาม Data Center', 'menuFixShipWh')
      .addItem('👀 ดูก่อน: ชื่อเซลล์ที่ต้องแก้ ((ROO) / คำนำหน้า)', 'menuPreviewFixSalesRoo')
      .addItem('🏷️ แก้ชื่อเซลล์: เติม (ROO) + ตัด "คุณ" ออก', 'menuFixSalesRoo')
      .addSeparator()
      .addItem('💡 สร้างชีท "สินค้าแนะนำ"', 'menuSetupSuggest')
      .addItem('🖼️ ซ่อมรูปแบบชีทสินค้าแนะนำ (เวลา/เบอร์)', 'menuFixSuggest')
      .addItem('🧭 ตรวจ gid ของแท็บ', 'menuCheckGids')
      .addSeparator()
      /* ⭐ v1.54: เหล้าข้ามเขตที่ค้างในตะกร้า (ของก่อนมีกฎ 11/08) — ดูก่อนแล้วค่อยเอาออก */
      .addItem('👀 ดูก่อน: เหล้าข้ามเขตที่ค้างในตะกร้า', 'menuPreviewClearAl')
      .addItem('🍺 เอาเหล้าข้ามเขตออกจากตะกร้า', 'menuClearAl')
      .addSeparator()
      /* ⭐ v1.58: เลขกลุ่มบิลร้านวัชรี — บิลที่ยืนยันก่อนแอป v3.97 ยังเป็นเลขแบบเก่า */
      .addItem('👀 ดูก่อน: เลขกลุ่มบิลร้านวัชรี', 'menuPreviewFixWat')
      .addItem('🔢 ซ่อมเลขกลุ่มบิลร้านวัชรี (1-4)', 'menuFixWat')
      .addSeparator()
      /* ⭐ v1.62: บิลที่สรุปไลน์ยิงไม่ออก (ร้านยังไม่ผูก User ID) — ดูในแท็บ "สรุปไลน์ไม่ออก" */
      .addItem('🔎 ตรวจย้อนหลัง: บิลที่สรุปไลน์ไม่ออก', 'menuScanPushFails')
      .addSeparator()
      /* v1.74: หัวร้าน - เจ้าของดูออเดอร์ทุกสาขา */
      .addItem('🏬 ตั้งค่า/ตรวจ "หัวร้าน"', 'menuSetupHead')
      .addItem('🗑️ ยกเลิกบิลทั้งใบ (ใส่เลขบิล)', 'menuCancelOrder')
      .addItem('🏪 ย้ายบิลไป "Order ร้านส่ง" + คิดราคา Step (ใส่เลขบิล)', 'menuMoveToSpecial')
      .addSeparator()
      /* ⭐ v1.64: ออเดอร์เก่าที่ชื่อมี (ROO) แต่รหัสเป็น TLW/GP (ผิดช่องทาง+ผิดเล่มบิล) */
      .addItem('👀 ดูก่อน: รหัสเซลล์ ROO ที่ผิด', 'menuPreviewFixRooCode')
      .addItem('👤 ซ่อมรหัสเซลล์ ROO (TLW/GP → ROW)', 'menuFixRooCode')
      .addItem('✂️ ตัด "คุณ" ออกจากชื่อเซลล์ (แถวเก่า)', 'menuFixStrip')
      .addSeparator()
      /* ⭐ v1.67: หัวคอลัมน์เพี้ยน → ชื่อเซลล์ไปโผล่ช่อง "วัน" และช่อง "ชื่อ-สกุล" ว่าง */
      .addItem('🧾 ซ่อมแถวที่ชื่อเซลล์ลงผิดช่อง (+เติมวัน)', 'menuFixHeaderRows')
      .addItem('🔗 ผูก User ID + ยิงสรุปย้อนหลัง (แอดมินทำเอง)', 'menuLinkAndPush')
      .addItem('📤 ยิงสรุปไลน์ที่ค้าง (ร้านที่มี User ID แล้ว)', 'menuRetryPushFails')
      .addItem('📨 ส่งสรุปออเดอร์ใหม่ (เลือกแถวในชีท order)', 'menuRePushSelected')
      .addSeparator()
      /* ⭐ v1.72: เซลล์ที่ยังไม่มีใน Data Center → back-fill เติมคลังผิด/เว้นว่าง */
      .addItem('🧭 ตรวจเซลล์ที่ยังไม่มีใน Data Center (ROO)', 'menuCheckMissingSalesmen')
      .addToUi();
  }catch(e){}
}
/* ⭐ v1.46 — ตัวเชื่อมเมนู: รันแล้วเด้งป๊อปอัปบอกผล (ไม่ต้องไปเปิด Log เอง) */
function _menuRun_(title, fn){
  var ui = SpreadsheetApp.getUi();
  try {
    var t0 = new Date().getTime();
    var msg = fn() || '';
    ui.alert(title, (msg ? String(msg) + '\n\n' : '') + 'เสร็จแล้ว (' + Math.round((new Date().getTime()-t0)/1000) + ' วินาที)\n\nดูรายละเอียดได้ที่ ส่วนขยาย → Apps Script → บันทึกการดำเนินการ', ui.ButtonSet.OK);
  } catch(e){ ui.alert(title + ' — ผิดพลาด', String(e), ui.ButtonSet.OK); }
}
function menuFixDupBills(){ _menuRun_('ล้างแถวเบิ้ล', function(){ fixDupBills(); return 'เขียนทับบิลที่เคยเบิ้ลจากชีทเรียบร้อย'; }); }
function menuFixLineIds(){ _menuRun_('เติมรหัสบรรทัด', function(){ fixLineIds(); return 'เติมรหัสบรรทัด <orderId>-001 ให้แถวที่ยังไม่มี'; }); }
function menuFixShipWh(){  _menuRun_('ซ่อมคลัง/คลังส่ง', function(){ fixShipWarehouse(); return 'อัปเดตคลัง/คลังส่ง ตาม Data Center'; }); }
function menuSetupSuggest(){ _menuRun_('สร้างชีทสินค้าแนะนำ', function(){ return 'ชีท "' + setupSuggestSheet() + '" พร้อมใช้แล้ว'; }); }
function menuFixSuggest(){ _menuRun_('ซ่อมรูปแบบชีทสินค้าแนะนำ', function(){ return fixSuggestFormat(); }); }
function menuCheckGids(){  _menuRun_('ตรวจ gid ของแท็บ', function(){ checkSheetGids(); return 'ดูผลใน บันทึกการดำเนินการ'; }); }
/* ดันชีท → Supabase · ทำได้ทีละส่วนแล้วจำจุดค้างไว้ → เมนูจะบอกเองว่าต้องกดซ้ำไหม */
function menuResyncSupabase(){
  var ui = SpreadsheetApp.getUi();
  try {
    resyncAllOrdersToSupabase();
    var p = PropertiesService.getScriptProperties();
    var left = ['resync_at_roo_sales','resync_at_roo_special_sales'].filter(function(k){ return p.getProperty(k); });
    ui.alert('ดันข้อมูลขึ้น Supabase',
      left.length ? '⏸️ ยังไม่ครบ — ทำไปได้ส่วนหนึ่งแล้ว\n\n👉 กดเมนูนี้ซ้ำอีกครั้ง มันจะทำต่อจากจุดเดิมเอง\n(กดซ้ำจนกว่าจะขึ้นว่าเสร็จครบ)'
                  : '✅ เสร็จครบทุกบิลแล้ว', ui.ButtonSet.OK);
  } catch(e){ ui.alert('ดันข้อมูลขึ้น Supabase — ผิดพลาด', String(e), ui.ButtonSet.OK); }
}
function menuPreviewFixSpecial(){
  var ui=SpreadsheetApp.getUi();
  try{ ui.alert('ดูก่อน (ยังไม่แก้)', String(previewFixSpecialSalesman()), ui.ButtonSet.OK); }
  catch(e){ ui.alert('ผิดพลาด', String(e), ui.ButtonSet.OK); }
}
function menuFixSpecial(){
  var ui=SpreadsheetApp.getUi();
  var r=ui.alert('ซ่อมเซลล์/รูท/วันส่ง ของร้านส่ง',
    'จะเขียนทับ ชื่อ-สกุล / รหัสเซลล์ / คลัง / คลังส่ง / ชื่อรูท / วันส่ง ในแท็บ "' + SPECIAL_ORDER_SHEET_NAME + '"\n' +
    'ให้ตรงกับ "รหัสร้านของแต่ละแถว" (ดูจากชีท Customer) แล้ว sync ขึ้น Supabase\n\nยืนยันไหม?',
    ui.ButtonSet.YES_NO);
  if(r!==ui.Button.YES) return;
  try{ ui.alert('เสร็จแล้ว', String(fixSpecialSalesman()), ui.ButtonSet.OK); }
  catch(e){ ui.alert('ผิดพลาด', String(e), ui.ButtonSet.OK); }
}
function menuRunBackfill(){
  var ui=SpreadsheetApp.getUi();
  try{
    var ss=SpreadsheetApp.openById(REG_SPREADSHEET_ID);
    var m=regCodeMaps_(ss);
    BACKFILL_SKIP_NOTE='';                                   // v1.72: ล้างก่อนรันรอบใหม่
    var nOrders=backfillOrderCodes_(ss, m.byUid, m.byName, m.nameByUid);
    var nReg=syncRegNamesFromCustomer_(ss);
    ui.alert('เสร็จแล้ว ✅', 'อัปเดตออเดอร์ '+nOrders+' แถว\nแก้ชื่อร้านในลงทะเบียน '+nReg+' ร้าน'+ (BACKFILL_SKIP_NOTE ? ('\n\n'+BACKFILL_SKIP_NOTE) : ''), ui.ButtonSet.OK);
  }catch(e){ ui.alert('ผิดพลาด', String(e), ui.ButtonSet.OK); }
}

// ตั้ง trigger 3 ตัว: (1) auto ตอนกรอกรหัส  (2) กวาดทุกคืน ~02:00  (3) เมนูบนชีท — กด Run ฟังก์ชันนี้ครั้งเดียว
function setupBackfillNightly(){
  ScriptApp.getProjectTriggers().forEach(function(t){
    var f=t.getHandlerFunction(); if(f==='backfillShopCodesAll' || f==='onRegCodeEdit' || f==='onOpenMenu') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('onRegCodeEdit').forSpreadsheet(SpreadsheetApp.openById(REG_SPREADSHEET_ID)).onEdit().create();  // auto ตอนกรอกรหัส
  ScriptApp.newTrigger('backfillShopCodesAll').timeBased().everyDays(1).atHour(2).create();                            // กวาดกลางคืน
  ScriptApp.newTrigger('onOpenMenu').forSpreadsheet(SpreadsheetApp.openById(REG_SPREADSHEET_ID)).onOpen().create();    // เมนูบนชีท
  return 'ตั้ง trigger แล้ว: auto(onRegCodeEdit) + nightly(~02:00) + เมนูบนชีท(onOpenMenu)';
}

/* ═══════════════════════════════════════════════════════════════════
   เก็บข้อมูล Supabase ย้อนหลังแบบหมุนเวียน (auto-prune) — ลบทีละวันอัตโนมัติ
     • "อนุมัติ" + "ไม่อนุมัติ" : เก็บ 2 เดือน  (เก่ากว่านั้นลบ)
     • "รออนุมัติ"            : เก็บ 4 เดือน
   *** ทำผ่าน Postgres function (RPC) — ชื่อคอลัมน์ไทยอยู่ใน SQL ไม่ผ่าน URL (กัน HTTP 400) ***
   ⚠️ ต้องรัน SQL สร้างฟังก์ชัน roo_prune_old() + roo_prune_preview() ใน Supabase ก่อน (ดู _SUPABASE-SETUP.sql STEP 4)
   ▶ เปิดใช้: เลือก setupPruneTrigger() กด Run 1 ครั้ง (trigger รายวัน 02:00)
   ▶ ตรวจก่อน (ไม่ลบจริง): เลือก previewPruneCounts() กด Run → ดู Execution log
   ═══════════════════════════════════════════════════════════════════ */
function _supaRpc_(fn){
  return UrlFetchApp.fetch(SUPABASE_URL + '/rest/v1/rpc/' + fn, {
    method:'post', contentType:'application/json',
    headers:{ apikey:SUPABASE_KEY, Authorization:'Bearer '+SUPABASE_KEY },
    payload:'{}', muteHttpExceptions:true
  });
}
// เรียกอัตโนมัติทุกวันจาก trigger → ลบข้อมูลเก่าจริง
function pruneSupabaseDaily(){
  if(!SUPABASE_URL || SUPABASE_URL.indexOf('PASTE')>=0 || !SUPABASE_KEY || SUPABASE_KEY.indexOf('PASTE')>=0) return;
  var resp = _supaRpc_('roo_prune_old');
  Logger.log('prune HTTP ' + resp.getResponseCode() + ' ' + resp.getContentText());
}
// ▶ รันครั้งเดียวเพื่อเปิดใช้ auto-prune (trigger รายวัน 02:00 เวลาไทย)
function setupPruneTrigger(){
  ScriptApp.getProjectTriggers().forEach(function(t){ if(t.getHandlerFunction()==='pruneSupabaseDaily') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('pruneSupabaseDaily').timeBased().everyDays(1).atHour(2).inTimezone('Asia/Bangkok').create();
  return 'ตั้ง auto-prune รายวัน 02:00 แล้ว (อนุมัติ/ไม่อนุมัติ=2 เดือน · รออนุมัติ=4 เดือน)';
}
// ▶ ดูก่อนลบ: นับจำนวนแถวที่ "จะโดนลบ" (ยังไม่ลบจริง) — ดูผลใน Execution log
function previewPruneCounts(){
  if(!SUPABASE_URL || SUPABASE_URL.indexOf('PASTE')>=0 || !SUPABASE_KEY || SUPABASE_KEY.indexOf('PASTE')>=0){ Logger.log('ยังไม่ตั้ง SUPABASE_URL/KEY'); return; }
  var resp = _supaRpc_('roo_prune_preview');
  var code = resp.getResponseCode(), body = resp.getContentText();
  if(code >= 300){ Logger.log('❌ HTTP ' + code + ' : ' + body + '\n(รัน SQL สร้าง roo_prune_preview ใน Supabase แล้วหรือยัง? — ดู _SUPABASE-SETUP.sql STEP 4)'); return; }
  try{
    JSON.parse(body).forEach(function(r){ Logger.log(r.tbl + ' → จะลบ: อนุมัติ/ไม่อนุมัติ=' + r.done + ' แถว · รออนุมัติ=' + r.pending + ' แถว'); });
  }catch(e){ Logger.log(body); }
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
      var pP=HP.indexOf('เบอร์'), uP=HP.indexOf('User ID'), eP=HP.indexOf('User ID เพิ่ม');   // v1.74: ร้านส่งก็มีไลน์ได้หลายคน
      var lastP=shp.getLastRow();
      if(pP>=0 && uP>=0 && lastP>=2){
        var valsP=shp.getRange(2,1,lastP-1,shp.getLastColumn()).getValues();
        for(var k=0;k<valsP.length;k++){
          if(String(valsP[k][pP]).replace(/\D/g,'')===phone){
            var up=String(valsP[k][uP]||'').trim(); if(up) recips[up]=1;
            if(eP>=0) String(valsP[k][eP]||'').split(/[,\n;]+/).forEach(function(x){ x=x.trim(); if(x) recips[x]=1; });   // v1.74
          }
        }
      }
    }
  }catch(e){} }
  return Object.keys(recips);
}
/* ▶ ยิงสรุป LINE ของ orderId เดิมซ้ำ (กรณีเพิ่ม User ID ทีหลัง หลังสั่งไปแล้ว) — รันในเอดิเตอร์: rePushOrder('ORD...') */
function rePushOrder(orderId){
  orderId = String(orderId||'').trim();
  if(!orderId){ Logger.log('❌ ใส่ orderId ด้วย เช่น rePushOrder("ORD1784781257351")'); return; }
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var sheets=[SPECIAL_ORDER_SHEET_NAME, ORDER_SHEET_NAME];
  for(var n=0;n<sheets.length;n++){
    var sh=ss.getSheetByName(sheets[n]); if(!sh) continue;
    var H=sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0].map(function(h){return normHead(h);});
    var oidC=H.indexOf(normHead('orderId')); if(oidC<0) continue;
    function c(name){ return H.indexOf(normHead(name)); }
    var last=sh.getLastRow(); if(last<2) continue;
    var vals=sh.getRange(2,1,last-1,sh.getLastColumn()).getValues();
    var items=[], shopName='', shopCode='', orderUid='';
    for(var i=0;i<vals.length;i++){
      if(String(vals[i][oidC]).trim()!==orderId) continue;
      if(String(vals[i][c('สถานะอนุมัติ')]||'').trim()!=='อนุมัติ') continue;
      shopName=String(vals[i][c('ชื่อร้าน')]||''); shopCode=String(vals[i][c('รหัสร้าน')]||'');
      if(c('email')>=0) orderUid=String(vals[i][c('email')]||'').trim();   // uid ที่ออเดอร์บันทึกไว้ (คอลัมน์ email)
      items.push({ name:String(vals[i][c('ชื่อสินค้า')]||''), qty:Number(vals[i][c('จำนวน')])||0,
        unit:String(vals[i][c('หน่วย')]||''), total:Number(vals[i][c('ยอดเงินรวม')])||0,
        type:(String(vals[i][c('รูปแบบ')]||'')==='แถม'?'แถม':'ขาย'), status:'อนุมัติ', barcode:String(vals[i][c('Barcode')]||'') });
    }
    if(!items.length) continue;
    var total=items.reduce(function(s,it){ return s + (it.type==='แถม'?0:(Number(it.total)||0)); }, 0);   // ← กันบั๊ก "ยอด 0 บาท": รวมยอดจากชีท (ไม่รวมของแถม)
    var up=_shopUidPhone_(ss, shopCode);                    // ร้านส่ง: uid+เบอร์ จากชีทร้านพิเศษ
    var phone=up.phone || _regPhoneByCode_(ss, shopCode);   // ร้านปกติ: เบอร์ จากชีทลงทะเบียน
    var uid=up.uid || orderUid;                             // fallback = uid ที่บันทึกในออเดอร์ (คอลัมน์ email)
    var d={ phone:phone, uid:uid, orderId:orderId, customerName:shopName, shopCode:shopCode, total:total, items:items };
    pushLineOrder(d, sh);
    Logger.log('✅ re-push '+orderId+' ('+items.length+' รายการ, ยอดรวม '+total+' ฿) → phone='+phone+' uid='+uid+'  (ส่งทุก User ID ของร้านนี้ผ่าน allUidsForShop)');
    return;
  }
  Logger.log('❌ ไม่เจอ orderId '+orderId+' ในชีท order/Order ร้านส่ง');
}
/* ▶ ⭐ v1.62 — ไล่ยิงสรุปไลน์ที่ค้างในแท็บ "สรุปไลน์ไม่ออก" ทั้งหมด (กดซ้ำได้ ไม่ยิงใบที่ส่งแล้ว)
   ใช้หลังแอดมินเติม User ID ให้ร้านแล้ว — ใบไหนยังไม่มี User ID ก็ค้างไว้เหมือนเดิม ไม่หาย */
function retryPushFails(){
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var sh = pushFailSheet_(ss);
  var last = sh.getLastRow();
  if(last < 2) return '✅ ไม่มีบิลค้าง — สรุปไลน์ออกครบทุกใบ';
  var V = sh.getRange(2,1,last-1,9).getValues();
  var sent=0, still=0, L=[];
  for(var i=0;i<V.length;i++){
    if(String(V[i][8]||'').indexOf('ส่งแล้ว')===0) continue;                       // ใบที่ส่งไปแล้ว ข้าม
    var oid=String(V[i][2]||'').trim(), name=String(V[i][3]||'').trim(),
        code=String(V[i][4]||'').trim(), ph=String(V[i][5]||'').trim();
    if(!oid) continue;
    var rec = allUidsForShop(ph, '');
    if(!rec.length) rec = uidsByShopCodeName_(code, name);
    if(!rec.length){ still++; L.push('   ⏳ ยังไม่มี User ID : ' + name + '  (' + oid + ')'); continue; }
    try{
      rePushOrder(oid);
      sh.getRange(i+2, 9).setValue('ส่งแล้ว ' + Utilities.formatDate(new Date(),'Asia/Bangkok','dd/MM HH:mm'));
      sent++; L.push('   ✅ ส่งแล้ว : ' + name + '  (' + oid + ') → ' + rec.length + ' ไลน์');
    }catch(e){ still++; L.push('   ❌ ส่งไม่สำเร็จ : ' + name + '  (' + oid + ')  ' + e); }
  }
  var msg = '════ 📤 ยิงสรุปไลน์ที่ค้าง ════\n   ส่งสำเร็จรอบนี้ : ' + sent + ' ใบ\n   ยังค้าง : ' + still + ' ใบ\n' + L.join('\n') +
            (still ? '\n\n👉 ใบที่ค้าง = ร้านยังไม่มี User ID — ให้ลูกค้าเปิดแอปผ่าน LINE หรือแอดมินเติม User ID ในชีทลงทะเบียน แล้วกดเมนูนี้ซ้ำ' : '');
  Logger.log(msg);
  return msg;
}
function menuRetryPushFails(){ _menuRun_('ยิงสรุปไลน์ที่ค้าง', function(){ return retryPushFails(); }); }
/* ▶ ⭐ v1.62 — ไล่ย้อนหลังหา "บิลที่สรุปไลน์ไม่เคยออก" แล้วลงสมุดคุมให้ (ค่าเริ่มต้น 60 วัน)
   ใช้ครั้งแรกหลัง deploy เพื่อเก็บของเก่าที่หลุดไปตอนยังไม่มีสมุดคุม · กดซ้ำได้ (ไม่เขียนซ้ำใบเดิม)
   อ่านชีททีเดียวแล้วทำ map เอง — ไม่เรียก uidsByShopCodeName_ รายบิล (ไม่งั้นเปิดชีทซ้ำเป็นร้อยรอบ) */
function scanPushFails(days){
  days = Number(days) || 60;
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var byCode={}, byName={}, byPhone={};
  function harvest(gid, cCode, cName, cPhone, cUid, cUid2){
    var s=getSheetByGid(ss,gid); if(!s) return;
    var H=s.getRange(1,1,1,s.getLastColumn()).getValues()[0].map(function(x){return String(x).trim();});
    var L=s.getLastRow(); if(L<2) return;
    var V=s.getRange(2,1,L-1,s.getLastColumn()).getValues();
    var iC=H.indexOf(cCode), iN=H.indexOf(cName), iP=H.indexOf(cPhone), iU=H.indexOf(cUid), iU2=cUid2?H.indexOf(cUid2):-1;
    for(var i=0;i<V.length;i++){
      var uid = (iU>=0 ? String(V[i][iU]||'').trim() : '') || (iU2>=0 ? String(V[i][iU2]||'').trim() : '');
      if(!uid) continue;
      if(iC>=0){ var c=String(V[i][iC]||'').replace(/\D/g,''); if(c) byCode[c]=1; }
      if(iN>=0){ var n=String(V[i][iN]||'').trim();          if(n) byName[n]=1; }
      if(iP>=0){ var p=String(V[i][iP]||'').replace(/\D/g,''); if(p) byPhone[p]=1; }
    }
  }
  harvest(REG_SHEET_GID,     'รหัสร้าน','ชื่อ / ร้านค้า','เบอร์โทรศัพท์','User ID','User ID เพิ่ม');
  harvest(SPECIAL_SHEET_GID, 'รหัสร้าน','ชื่อร้าน',      'เบอร์',        'User ID', '');
  var cutoff = new Date(); cutoff.setDate(cutoff.getDate() - days);
  var found=0, logged=0, names=[];
  [ORDER_SHEET_NAME, SPECIAL_ORDER_SHEET_NAME].forEach(function(nm){
    var sh=ss.getSheetByName(nm); if(!sh) return;
    var H=sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0].map(function(x){return normHead(x);});
    function c(n){ return H.indexOf(normHead(n)); }
    var iD=c('วัน'), iO=c('orderId'), iS=c('สถานะอนุมัติ'), iN=c('ชื่อร้าน'), iC=c('รหัสร้าน'), iT=c('ยอดเงินรวม'), iU=c('email'), iHM=c('เวลา');
    if(iO<0||iN<0) return;
    var L=sh.getLastRow(); if(L<2) return;
    var V=sh.getRange(2,1,L-1,sh.getLastColumn()).getValues();
    var bills={};
    for(var i=0;i<V.length;i++){
      if(iS>=0 && String(V[i][iS]||'').trim()!=='อนุมัติ') continue;        // เฉพาะบิลที่ยืนยันจริง
      var dt = iD>=0 ? V[i][iD] : null;
      /* v1.63: รวมเวลา (คอลัมน์ 'เวลา' เก็บเป็น '10.28') เข้ากับวัน → เดาผู้ติดตามจากเวลาที่ใกล้กันได้แม่นขึ้น */
      if(dt instanceof Date && iHM>=0){ var _hm=String(V[i][iHM]||'').match(/^(\d{1,2})[.:](\d{2})/);
        if(_hm){ dt = new Date(dt.getTime()); dt.setHours(Number(_hm[1]), Number(_hm[2]), 0, 0); } }
      if(dt instanceof Date && dt < cutoff) continue;
      var oid=String(V[i][iO]||'').trim(); if(!oid) continue;
      var b=bills[oid]||(bills[oid]={name:String(V[i][iN]||'').trim(), code:String(iC>=0?V[i][iC]:'').replace(/\D/g,''), total:0, uid:'', when:(dt instanceof Date?dt:null)});
      if(iT>=0) b.total += Number(V[i][iT])||0;
      if(iU>=0 && String(V[i][iU]||'').trim()) b.uid=String(V[i][iU]).trim();
    }
    for(var oid2 in bills){
      var b2=bills[oid2];
      if(b2.uid) continue;                                                   // ออเดอร์แนบ uid มาเอง = ส่งได้
      if((b2.code && byCode[b2.code]) || (b2.name && byName[b2.name])) continue;   // fallback หาเจอ = ส่งได้
      found++;
      var before=pushFailSheet_(ss).getLastRow();
      logPushFail_({orderId:oid2, customerName:b2.name, shopCode:b2.code, phone:'', total:b2.total, _when:b2.when}, 'ตรวจย้อนหลัง: ร้านนี้ยังไม่มี User ID');   // v1.63: ส่งวันที่บิลไปด้วย → เดาผู้ติดตามจากเวลาที่ใกล้กัน
      if(pushFailSheet_(ss).getLastRow()>before){ logged++; names.push('   • '+b2.name+'  ('+oid2+')'); }
    }
  });
  var msg='════ 🔎 ตรวจย้อนหลัง '+days+' วัน : บิลที่สรุปไลน์ไม่ออก ════\n   เจอ '+found+' ใบ · ลงสมุดคุมใหม่ '+logged+' ใบ (ที่เหลือมีอยู่แล้ว)\n'+names.join('\n')+
          '\n\n👉 ดูรายละเอียดในแท็บ "'+PUSHFAIL_SHEET_NAME+'" · เติม User ID ให้ร้านแล้วกดเมนู "📤 ยิงสรุปไลน์ที่ค้าง"';
  Logger.log(msg); return msg;
}
function menuScanPushFails(){ _menuRun_('ตรวจย้อนหลัง: บิลที่สรุปไลน์ไม่ออก', function(){ return scanPushFails(60); }); }

/* ═══ ⭐ v1.64 — ซ่อม "รหัสเซลล์ ROO" ของออเดอร์เก่า ═══
 * ออเดอร์ที่ชื่อเซลล์ลงท้าย "(ROO)" แต่รหัสไม่ขึ้นต้น RO = ผิดช่องทาง (Telesales/GP) + ผิดเล่มบิล
 * ต้นเหตุ: applySalesmanFormat เดิมแปลงได้แค่ PM→RO, HSW→ROH (แก้แล้วใน v1.64 สำหรับออเดอร์ใหม่)
 * ตัวนี้ไล่ซ่อมของเก่า — หารหัส ROO จากชีท Data Center ด้วย "ชื่อเซลล์" ของแถวนั้น
 * ปลอดภัย: แก้เฉพาะแถวที่ชื่อมี (ROO) และหารหัส RO เจอจริง · เขียนเฉพาะเซลล์ที่เปลี่ยน · กดซ้ำได้ */
function previewFixRooSalesCode(){ return _fixRooSalesCode_(true); }
function fixRooSalesCode(){ return _fixRooSalesCode_(false); }
function _fixRooSalesCode_(dryRun){
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var cache = {}, total = 0, chg = 0, miss = {}, moves = {}, oids = {};
  [ORDER_SHEET_NAME, SPECIAL_ORDER_SHEET_NAME].forEach(function(nm){
    var sh = ss.getSheetByName(nm); if(!sh) return;
    var last = sh.getLastRow(); if(last < 2) return;
    var H = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0].map(function(x){ return normHead(x); });
    function c(n){ return H.indexOf(normHead(n)); }
    var iN = c('ชื่อ-สกุล'), iC = c('รหัสเซลล์'), iO = c('orderId');
    if(iN < 0 || iC < 0) return;
    var V = sh.getRange(2,1,last-1,sh.getLastColumn()).getValues();
    var set = {};
    for(var r=0;r<V.length;r++){
      var nm2 = String(V[r][iN]||'').trim(), code = String(V[r][iC]||'').trim();
      if(!nm2 || nm2.indexOf('(ROO)') < 0) continue;          // เฉพาะออเดอร์ช่องทาง ROO
      total++;
      if(/^RO/i.test(code)) continue;                          // ถูกอยู่แล้ว
      if(!(nm2 in cache)){
        var e = null; try{ e = dcSalesmanFor_(nm2); }catch(err){}
        cache[nm2] = (e && e.rCode) ? e.rCode : '';
      }
      var rc = cache[nm2];
      if(!rc){ miss[nm2+' ('+code+')'] = (miss[nm2+' ('+code+')']||0)+1; continue; }   // ไม่เจอใน Data Center = ไม่เดา
      set[r] = rc; chg++;
      moves[code+' \u2192 '+rc] = (moves[code+' \u2192 '+rc]||0)+1;
      if(iO>=0) oids[String(V[r][iO]||'').trim()] = 1;
    }
    if(!dryRun && chg) _writeCells_(sh, iC, set, true);
  });
  if(!dryRun && chg){
    SpreadsheetApp.flush();
    for(var oid in oids){ if(!oid) continue;
      try{ syncOrderIdToSupabase(ss.getSheetByName(ORDER_SHEET_NAME), null, oid, 'roo_sales'); }catch(e){ Logger.log('  \u26a0\ufe0f sync '+oid+' : '+e); }
    }
  }
  var L = [];
  L.push('\u2550\u2550\u2550\u2550 ' + (dryRun ? '\ud83d\udc40 ดูก่อน' : '\u2705 แก้แล้ว') + ' : รหัสเซลล์ ROO \u2550\u2550\u2550\u2550');
  L.push('   แถวช่องทาง ROO ทั้งหมด : ' + total);
  L.push('   ที่' + (dryRun?'จะ':'') + 'แก้ : ' + chg + ' แถว (' + Object.keys(oids).length + ' บิล)');
  for(var m in moves) L.push('      ' + m + '  : ' + moves[m] + ' แถว');
  var mk = Object.keys(miss);
  if(mk.length){ L.push('   \u26a0\ufe0f หารหัส ROO ใน Data Center ไม่เจอ (ไม่แตะ) :'); mk.slice(0,8).forEach(function(k){ L.push('      ' + k + ' \u00d7' + miss[k]); }); }
  if(!chg) L.push('   \u2705 ไม่มีแถวไหนต้องแก้');
  var msg = L.join('\n'); Logger.log(msg); return msg;
}
function menuPreviewFixRooCode(){ _menuRun_('ดูก่อน: รหัสเซลล์ ROO', function(){ return previewFixRooSalesCode(); }); }
function menuFixRooCode(){ _menuRun_('ซ่อมรหัสเซลล์ ROO', function(){ return fixRooSalesCode(); }); }

/* ⭐ v1.66 — ตัด "คุณ" ออกจากชื่อเซลล์ของแถวเก่า (ชีท order + Order ร้านส่ง) */
function previewStripHonorific(){ return _stripHonorific_(true); }
function fixStripHonorific(){ return _stripHonorific_(false); }
function _stripHonorific_(dryRun){
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID), chg = 0, total = 0, oids = {}, ex = [];
  [ORDER_SHEET_NAME, SPECIAL_ORDER_SHEET_NAME].forEach(function(nm){
    var sh = ss.getSheetByName(nm); if(!sh) return;
    var last = sh.getLastRow(); if(last < 2) return;
    var H = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0].map(function(x){ return normHead(x); });
    function c(n){ return H.indexOf(normHead(n)); }
    var iN = c('ชื่อ-สกุล'), iO = c('orderId'); if(iN < 0) return;
    var V = sh.getRange(2,1,last-1,sh.getLastColumn()).getValues(), set = {};
    for(var r=0;r<V.length;r++){
      var raw = String(V[r][iN]||'').trim(); if(!raw) continue;
      total++;
      var out = stripHonorific_(raw);
      if(out === raw) continue;
      set[r] = out; chg++;
      if(ex.length < 6) ex.push('   "' + raw + '"  \u2192  "' + out + '"');
      if(iO >= 0) oids[String(V[r][iO]||'').trim()] = 1;
    }
    if(!dryRun && chg) _writeCells_(sh, iN, set, false);
  });
  if(!dryRun && chg){
    SpreadsheetApp.flush();
    for(var oid in oids){ if(!oid) continue;
      try{ syncOrderIdToSupabase(ss.getSheetByName(ORDER_SHEET_NAME), null, oid, 'roo_sales'); }catch(e){ Logger.log('  sync '+oid+' : '+e); }
    }
  }
  var L = ['\u2550\u2550\u2550\u2550 ' + (dryRun ? '\ud83d\udc40 ดูก่อน' : '\u2705 แก้แล้ว') + ' : ตัดคำนำหน้าออกจากชื่อเซลล์ \u2550\u2550\u2550\u2550',
           '   แถวที่มีชื่อเซลล์ : ' + total,
           '   ที่' + (dryRun?'จะ':'') + 'แก้ : ' + chg + ' แถว (' + Object.keys(oids).length + ' บิล)'];
  if(ex.length){ L.push('   ตัวอย่าง:'); L = L.concat(ex); }
  if(!chg) L.push('   \u2705 ไม่มีแถวไหนต้องแก้');
  var msg = L.join('\n'); Logger.log(msg); return msg;
}
function menuPreviewStrip(){ _menuRun_('ดูก่อน: ตัด คุณ ออกจากชื่อเซลล์', function(){ return previewStripHonorific(); }); }
function menuFixStrip(){ _menuRun_('ตัด คุณ ออกจากชื่อเซลล์', function(){ return fixStripHonorific(); }); }

/* ═══ ⭐⭐ v1.63 (Surat 2026-08-15: "ไม่มีวิธีที่เราทำเอง โดยที่ลูกค้าไม่ต้องเข้าหรอ
       บางทีลูกค้าสั่งผ่านคอมอะ แต่เรามี user แล้วทำไงได้บ้าง") ═══
 * มี — **แอดมินผูกเองได้ 100% ลูกค้าไม่ต้องแตะอะไรเลย**
 * เดิมต้องรอลูกค้าเปิดแอปผ่าน LINE ให้ linkUid ทำงาน · ตอนนี้แค่วาง User ID ในคอลัมน์ K ของแท็บ
 * "สรุปไลน์ไม่ออก" แล้วกดเมนูนี้ → เขียน User ID เข้าชีทลูกค้าให้ + ยิงสรุปย้อนหลัง + เติมชื่อร้านให้แท็บผู้ติดตาม
 * ⚠️ ข้อจำกัดเดียวที่แก้ไม่ได้: LINE ยิงหาได้เฉพาะคนที่ **เป็นเพื่อนกับ OA แล้ว** (มีในแท็บผู้ติดตาม)
 *   ถ้าลูกค้ายังไม่เคยแอด OA เลย = ไม่มี uid ในโลกให้ยิง ต้องให้แอดไลน์ร้านก่อนอย่างเดียว */
function writeUidToShop_(ss, code, name, uid){
  code = String(code||'').replace(/\D/g,''); name = String(name||'').trim();
  var hit = '';
  // ① ชีทลงทะเบียน (ร้านทั่วไป)  ② ชีทร้านทำราคาพิเศษ (ร้านส่ง)
  var targets = [ {gid:REG_SHEET_GID, cCode:'รหัสร้าน', cName:'ชื่อ / ร้านค้า', cUid:'User ID', cExtra:'User ID เพิ่ม'},
                  {gid:SPECIAL_SHEET_GID, cCode:'รหัสร้าน', cName:'ชื่อร้าน', cUid:'User ID', cExtra:''} ];
  for(var t=0;t<targets.length;t++){
    var T=targets[t], sh=getSheetByGid(ss,T.gid); if(!sh) continue;
    var H=sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0].map(function(x){ return String(x).trim(); });
    var iC=H.indexOf(T.cCode), iN=H.indexOf(T.cName), iU=H.indexOf(T.cUid), iE=T.cExtra?H.indexOf(T.cExtra):-1;
    if(iU<0) continue;
    var L=sh.getLastRow(); if(L<2) continue;
    var V=sh.getRange(2,1,L-1,sh.getLastColumn()).getValues();
    for(var i=0;i<V.length;i++){
      var mc = iC>=0 && code && String(V[i][iC]||'').replace(/\D/g,'')===code;
      var mn = iN>=0 && name && String(V[i][iN]||'').trim()===name;
      if(!(mc||mn)) continue;
      var cur = String(V[i][iU]||'').trim();
      if(!cur){ sh.getRange(i+2, iU+1).setNumberFormat('@').setValue(uid); hit += (hit?' + ':'') + T.cName+' แถว '+(i+2)+' → User ID'; }
      else if(cur===uid){ hit += (hit?' + ':'') + T.cName+' แถว '+(i+2)+' (มี uid นี้อยู่แล้ว)'; }
      else if(iE>=0){                                                    // มี uid เดิมอยู่ → ต่อท้าย "User ID เพิ่ม" (ร้านเดียวมีหลายไลน์ได้)
        var ex=String(V[i][iE]||'').trim();
        if(ex.split(/[,\n;]+/).map(function(s){return s.trim();}).indexOf(uid)<0){
          sh.getRange(i+2, iE+1).setNumberFormat('@').setValue(ex ? (ex+','+uid) : uid);
          hit += (hit?' + ':'') + T.cName+' แถว '+(i+2)+' → User ID เพิ่ม';
        } else hit += (hit?' + ':'') + T.cName+' แถว '+(i+2)+' (มี uid นี้อยู่แล้ว)';
      }
      break;
    }
  }
  return hit;
}
function linkAndPush(){
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var sh = pushFailSheet_(ss);
  var last = sh.getLastRow();
  if(last < 2) return 'ยังไม่มีบิลค้างในแท็บ "'+PUSHFAIL_SHEET_NAME+'"';
  var V = sh.getRange(2,1,last-1,11).getValues();
  var done=0, bad=0, none=0, L=[];
  for(var i=0;i<V.length;i++){
    if(String(V[i][8]||'').indexOf('ส่งแล้ว')===0) continue;
    var uid = String(V[i][10]||'').trim();
    if(!uid){ none++; continue; }                                       // ยังไม่ได้วาง uid → ข้ามเงียบ ๆ
    var oid=String(V[i][2]||'').trim(), name=String(V[i][3]||'').trim(), code=String(V[i][4]||'').trim();
    if(!/^U[0-9a-fA-F]{32}$/.test(uid)){
      bad++; L.push('   ⚠️ '+name+' : User ID รูปแบบไม่ถูก ("'+uid.slice(0,20)+'…") — ต้องเป็น U ตามด้วย 32 ตัวอักษร · ก็อปจากคอลัมน์ A ของแท็บผู้ติดตามให้ครบ');
      continue;
    }
    var where = writeUidToShop_(ss, code, name, uid);
    if(!where){ bad++; L.push('   ❌ '+name+' : หาแถวร้านในชีทลงทะเบียน/ร้านพิเศษไม่เจอ (รหัส '+code+') — เช็คชื่อ/รหัสร้านให้ตรงก่อน'); continue; }
    SpreadsheetApp.flush();
    try{
      rePushOrder(oid);
      sh.getRange(i+2, 9).setValue('ส่งแล้ว '+Utilities.formatDate(new Date(),'Asia/Bangkok','dd/MM HH:mm'));
      done++; L.push('   ✅ '+name+' : ผูก uid แล้ว ('+where+') → ยิงสรุป '+oid+' เรียบร้อย');
    }catch(e){ bad++; L.push('   ❌ '+name+' : ผูก uid แล้วแต่ยิงไม่สำเร็จ — '+e); }
  }
  try{ syncFollowerShops(); }catch(e){}                                 // เติมชื่อร้านให้แท็บผู้ติดตาม → รอบหน้าไม่ขึ้นเป็นตัวเลือกซ้ำ
  var msg = '════ 🔗 ผูก User ID + ยิงสรุปย้อนหลัง ════\n'+
            '   สำเร็จ '+done+' ใบ · มีปัญหา '+bad+' ใบ · ยังไม่ได้วาง User ID '+none+' ใบ\n'+ L.join('\n')+
            (none ? ('\n\n👉 อีก '+none+' ใบ: ดูคอลัมน์ "ผู้ติดตามที่น่าจะใช่" → ก็อป User ID มาวางคอลัมน์ขวาสุด แล้วกดเมนูนี้อีกครั้ง') : '')+
            '\n\nℹ️ ยิงได้เฉพาะลูกค้าที่แอด LINE OA ของเราแล้วเท่านั้น (มีชื่อในแท็บ "'+FOLLOWERS_SHEET_NAME+'")';
  Logger.log(msg); return msg;
}
function menuLinkAndPush(){ _menuRun_('ผูก User ID + ยิงสรุปย้อนหลัง', function(){ return linkAndPush(); }); }
/* ▶ ผูกมือแบบเร็ว (รันในเอดิเตอร์): linkShopUid('7500090032','U....') — ไม่ต้องผ่านแท็บสรุปไลน์ไม่ออก */
function linkShopUid(codeOrName, uid){
  var ss=SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var w=writeUidToShop_(ss, String(codeOrName||'').replace(/\D/g,''), String(codeOrName||''), String(uid||'').trim());
  Logger.log(w ? ('✅ ผูกแล้ว: '+w) : '❌ หาแถวร้านไม่เจอ');
  try{ syncFollowerShops(); }catch(e){}
  return w;
}
/* หา User ID + เบอร์ ของร้านพิเศษ จากรหัสร้าน */
function _shopUidPhone_(ss, code){
  code=String(code||'').replace(/\D/g,''); var out={uid:'',phone:''};
  /* ⭐ v1.26 #25: รหัสร้านว่าง (ร้านใหม่ที่ยังไม่มีรหัส B-Plus) เดิมจะไปแมตช์กับ "แถวที่ช่องรหัสร้านว่าง"
     ในชีทร้านทำราคาพิเศษ → คืน uid/เบอร์ของร้านอื่น → rePushOrder ส่งบิล (ชื่อร้าน+ยอดเงิน) เข้าไลน์ผิดร้าน */
  if(!code) return out;
  var shp=getSheetByGid(ss, SPECIAL_SHEET_GID); if(!shp) return out;
  var H=shp.getRange(1,1,1,shp.getLastColumn()).getValues()[0].map(function(h){return String(h).trim();});
  var pC=H.indexOf('เบอร์'), cC=H.indexOf('รหัสร้าน'), uC=H.indexOf('User ID');
  var last=shp.getLastRow(); if(last<2) return out;
  var v=shp.getRange(2,1,last-1,shp.getLastColumn()).getValues();
  // v1.26 #25: _rc ต้องไม่ว่าง — เดิมแถวที่ช่อง "รหัสร้าน" ว่าง จะแมตช์กับ code ว่าง แล้วคืน uid/เบอร์ของร้านอื่น
  for(var i=0;i<v.length;i++){ var _rc=cC>=0?String(v[i][cC]).replace(/\D/g,''):''; if(_rc && _rc===code){ out.phone=pC>=0?String(v[i][pC]||''):''; out.uid=uC>=0?String(v[i][uC]||'').trim():''; if(out.uid) return out; } }
  return out;
}
/* หาเบอร์โทร ของร้านปกติ จากรหัสร้าน (ชีทลงทะเบียน) — ใช้คู่ rePushOrder ให้ allUidsForShop หา User ID ทุกตัวของร้านได้ */
function _regPhoneByCode_(ss, code){
  code=String(code||'').replace(/\D/g,''); if(!code) return '';
  var sh=getSheetByGid(ss, REG_SHEET_GID); if(!sh) return '';
  var H=sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0].map(function(h){return String(h).trim();});
  var cC=H.indexOf('รหัสร้าน'), pC=H.indexOf('เบอร์โทรศัพท์'); if(cC<0||pC<0) return '';
  var last=sh.getLastRow(); if(last<2) return '';
  var v=sh.getRange(2,1,last-1,sh.getLastColumn()).getValues();
  for(var i=0;i<v.length;i++){ if(String(v[i][cC]).replace(/\D/g,'')===code) return String(v[i][pC]||''); }
  return '';
}
/* หา User ID ทั้งหมดของร้าน จาก "รหัสร้าน" หรือ "ชื่อร้าน" (ทั้งชีทร้านส่ง + ชีทลงทะเบียน) — fallback ตอนออเดอร์ไม่แนบเบอร์/uid */
function uidsByShopCodeName_(code, name){
  var recips={};
  code=String(code||'').replace(/\D/g,''); name=String(name||'').trim();
  if(!code && !name) return [];
  try{
    var ss=SpreadsheetApp.openById(REG_SPREADSHEET_ID);
    /* ⭐ v1.26 #27: จับด้วย "ชื่อร้าน" ได้ต่อเมื่อชื่อนั้นไม่ซ้ำกับร้านอื่น
       ชื่อสามัญ (เช่น "ร้านป้าน้อย") มีหลายเจ้าจดชื่อเหมือนกัน → เดิม push บิลของร้าน A เข้าไลน์ร้าน B ด้วย
       นับก่อนว่าชื่อนี้มีกี่ร้าน (ต่างรหัส/ต่างแถว) ถ้า >1 ให้เลิกใช้ชื่อ ใช้เฉพาะรหัสร้าน */
    if(name){
      var _hits=0;
      try{
        var _c=[[SPECIAL_SHEET_GID,'ชื่อร้าน'],[REG_SHEET_GID,'ชื่อ / ร้านค้า']];
        for(var _z=0;_z<_c.length;_z++){
          var _s=getSheetByGid(ss,_c[_z][0]); if(!_s) continue;
          var _h=_s.getRange(1,1,1,_s.getLastColumn()).getValues()[0].map(function(x){return String(x).trim();});
          var _n=_h.indexOf(_c[_z][1]), _l=_s.getLastRow(); if(_n<0||_l<2) continue;
          var _v=_s.getRange(2,_n+1,_l-1,1).getValues();
          for(var _y=0;_y<_v.length;_y++){ if(String(_v[_y][0]).trim()===name) _hits++; }
        }
      }catch(_e1){}
      if(_hits>1){ Logger.log('[uidsByShopCodeName_] ชื่อร้าน "'+name+'" ซ้ำ '+_hits+' แถว → ไม่ใช้ชื่อจับ uid (กันส่งผิดร้าน)'); name=''; }
      if(!code && !name) return [];
    }
    /* ⭐ v1.70 — กัน push สรุปออเดอร์ข้ามสาขา
       เคสจริง: เจ้ลั้ง วัดคู้/ปากท่อ ใช้รหัสร้านเดียวกัน (7500390343)
       → สาขาที่ยังไม่ผูกไลน์ จะตกมาใช้ uid ของอีกสาขา = บิลไปเข้าไลน์ผิดสาขา
       ⚠️ ตัดสินจาก "สาขา" ไม่ใช่จำนวนเบอร์ — ร้านเดียวที่จดไว้ 2 เบอร์ (เจ้าของ+ลูกน้อง)
          ต้องยังส่งได้เหมือนเดิม (สาขาว่างทั้งคู่ = ไม่กำกวม) */
    if(code){
      var _br={};
      try{
        var _s3=getSheetByGid(ss, SPECIAL_SHEET_GID);
        if(_s3){
          var _h3=_s3.getRange(1,1,1,_s3.getLastColumn()).getValues()[0].map(function(x){return String(x).trim();});
          var _ic3=_h3.indexOf('รหัสร้าน'), _ib3=_h3.indexOf('สาขา'), _l3=_s3.getLastRow();
          if(_ic3>=0 && _l3>=2){
            var _v3=_s3.getRange(2,1,_l3-1,_s3.getLastColumn()).getValues();
            for(var _w3=0;_w3<_v3.length;_w3++){
              if(String(_v3[_w3][_ic3]).replace(/\D/g,'')!==code) continue;
              _br[ _ib3>=0 ? String(_v3[_w3][_ib3]||'').trim() : '' ] = 1;
            }
          }
        }
      }catch(_e3){}
      var _nb=0; for(var _k3 in _br) _nb++;
      if(_nb>1){ Logger.log('[uidsByShopCodeName_] รหัสร้าน '+code+' มีหลายสาขา ('+_nb+') → ไม่ใช้รหัสจับ uid (กันส่งผิดสาขา)'); code=''; }
      if(!code && !name) return [];
    }
    // 1) ชีทร้านทำราคาพิเศษ (รหัสร้าน / ชื่อร้าน → User ID)
    var shp=getSheetByGid(ss, SPECIAL_SHEET_GID);
    if(shp){
      var HP=shp.getRange(1,1,1,shp.getLastColumn()).getValues()[0].map(function(h){return String(h).trim();});
      var pC=HP.indexOf('รหัสร้าน'), pN=HP.indexOf('ชื่อร้าน'), pU=HP.indexOf('User ID'), lp=shp.getLastRow();
      if(pU>=0 && lp>=2){ var vp=shp.getRange(2,1,lp-1,shp.getLastColumn()).getValues();
        for(var i=0;i<vp.length;i++){
          var mc = pC>=0 && code && String(vp[i][pC]).replace(/\D/g,'')===code;
          var mn = pN>=0 && name && String(vp[i][pN]).trim()===name;
          if(mc||mn){ var u=String(vp[i][pU]||'').trim(); if(u) recips[u]=1; }
        } }
    }
    // 2) ชีทลงทะเบียน (รหัสร้าน / ชื่อ-ร้านค้า → User ID + User ID เพิ่ม)
    var reg=getSheetByGid(ss, REG_SHEET_GID);
    if(reg){
      var HR=reg.getRange(1,1,1,reg.getLastColumn()).getValues()[0].map(function(h){return String(h).trim();});
      var rC=HR.indexOf('รหัสร้าน'), rN=HR.indexOf('ชื่อ / ร้านค้า'), rU=HR.indexOf('User ID'), rE=HR.indexOf('User ID เพิ่ม'), lr=reg.getLastRow();
      if(rU>=0 && lr>=2){ var vr=reg.getRange(2,1,lr-1,reg.getLastColumn()).getValues();
        for(var j=0;j<vr.length;j++){
          var m2c = rC>=0 && code && String(vr[j][rC]).replace(/\D/g,'')===code;
          var m2n = rN>=0 && name && String(vr[j][rN]).trim()===name;
          if(m2c||m2n){
            var u2=String(vr[j][rU]||'').trim(); if(u2) recips[u2]=1;
            if(rE>=0) String(vr[j][rE]||'').split(/[,\n;]+/).forEach(function(s){ s=s.trim(); if(s) recips[s]=1; });
          }
        } }
    }
  }catch(e){}
  return Object.keys(recips);
}
/* ⭐ v1.53 — ลิมิตข้อความ LINE
   ข้อความ 1 อัน = 5000 ตัวอักษร · 1 คำขอ push ส่งได้ 5 ข้อความ
   บิล 200 รายการ = ~11,500 ตัวอักษร → เดิมยัดก้อนเดียว LINE ตอบ 400 แล้วตกไปข้อความสั้น
   (ลูกค้าได้แค่ "ยอดรวม X บาท (200 รายการ)" ไม่เห็นรายการสินค้าเลย) → ตอนนี้แบ่งหน้าให้ */
var LINE_TEXT_MAX = 4600;   // เผื่อจาก 5000 (emoji/อักษรไทยบางตัว LINE นับไม่เท่า JS)
var LINE_MSG_MAX  = 5;      // ข้อความต่อ 1 คำขอ push

/* ข้อความสรุป list ครบ (ใช้กับบิล >20 รายการ — Flex ยัดไม่ไหว) : เลขลำดับ + จำนวน + หน่วยสั้น(ลัง/แพ็ค) + ราคาต่อรายการ + ของแถม + ยอดรวม
   ⭐ v1.53: คืนเป็น "อาเรย์ของหน้า" (1-5 ก้อน) แทนสตริงเดียว — บิลใหญ่แค่ไหนก็ยังเห็นรายการสินค้า
   หน้าสุดท้ายมียอดรวม/ท้ายบิลเสมอ · เกิน 5 ก้อน (ราว 400+ รายการ) → ตัดท้ายแล้วบอกให้ไปดูในแอป */
function buildOrderTextChunks_(d, items, dateStr, branchLabel){
  function ushort(u){ var m=String(u||'').match(/^[^\dxX(]+/); return m?m[0].trim():String(u||''); }   // "ลังx50(CS)"→"ลัง"
  var oid = String(d.orderId||'-');
  var head=[];
  head.push('🧾 สรุปคำสั่งซื้อ · RATTANA OFFICIAL');
  head.push('เลขที่ '+oid);
  head.push('🗓️ '+dateStr);
  head.push('🏪 ร้าน '+(d.customerName||'-'));
  if(branchLabel) head.push('🏬 สาขา '+branchLabel+'   (สำเนาถึงหัวร้าน)');   // v1.74
  if(d.salemanName) head.push('👤 ฝ่ายขาย '+d.salemanName);
  head.push('');
  var sale=items.filter(function(it){return it.type!=='แถม';}), gifts=items.filter(function(it){return it.type==='แถม';});
  var body=[];
  body.push('📦 รายการสินค้า ('+items.length+' รายการ)');
  sale.forEach(function(it,i){ body.push((i+1)+'. '+String(it.name||'')+' ×'+(it.qty||0)+' '+ushort(it.unit)+' = '+numFmt(it.total)+'฿'); });
  if(gifts.length){ body.push(''); body.push('🎁 ของแถม'); gifts.forEach(function(it){ body.push('• '+String(it.name||'')+' ×'+(it.qty||0)+' '+ushort(it.unit)); }); }
  /* 🧾 v2.27 — "ของที่ร้านเคยสั่ง แต่รอบนี้ยังไม่ได้สั่ง" (Surat 08/09)
     โชว์ **ชื่อสินค้าอย่างเดียว** ไม่บอกยอดซื้อย้อนหลังให้ร้านเห็น (ยอดมีเฉพาะในชีทฝั่งเซลล์)
     ไม่มีของหลุด / ปิดสวิตช์ในชีทตั้งค่าแอป = ไม่ขึ้นส่วนนี้เลย */
  var missTxt = '';
  try {
    var mList = (d.missed || []);
    if (mList.length && settingOn_('เตือนของที่ยังไม่ได้สั่ง', true)) {
      var nShow = settingVal_('เตือนของที่ยังไม่ได้สั่ง', 5);   /* ช่อง "ค่า" ในชีท = โชว์กี่รายการ */
      var mL = ['','🧾 ของที่ร้านเคยสั่ง แต่รอบนี้ยังไม่ได้สั่ง'];
      for (var mi = 0; mi < mList.length && mi < nShow; mi++) {
        var mn = String((mList[mi]||{}).name||'').trim(); if (mn) mL.push('• ' + mn);
      }
      mL.push('ถ้าต้องการเพิ่ม สั่งในแอปหรือแจ้งเซลล์ได้เลยค่ะ');
      missTxt = mL.join('\n');
    }
  } catch(e){}
  var tail = '\n' + ['','━━━━━━━━━━━━━',
    '💰 ยอดเงินรวม '+numFmt(d.total)+' ฿',
    '━━━━━━━━━━━━━'].concat(missTxt ? [missTxt,''] : []).concat([
    'ขอบคุณที่อุดหนุนนะคะ 🙏💛',
    'ฝ่ายขาย ☎ 080-389-7765 · จ–ส 08:00–17:00',
    'ส่งโดยระบบอัตโนมัติ RATTANA OFFICIAL']).join('\n');
  var CONT = '🧾 สรุปคำสั่งซื้อ (ต่อ) · เลขที่ '+oid;

  var pages=[], cur=head.join('\n'), left=0;
  for (var i=0; i<body.length; i++){
    var lastPage = (pages.length === LINE_MSG_MAX - 1);                        // อยู่ก้อนสุดท้ายที่ยิงได้แล้ว
    var budget   = LINE_TEXT_MAX - (lastPage ? (tail.length + 140) : 0);       // ก้อนสุดท้ายต้องกันที่ให้ท้ายบิล
    if (cur.length + 1 + body[i].length > budget){
      if (lastPage){ left = body.length - i; break; }                          // เต็มโควตา 5 ก้อน → ตัดที่เหลือ
      pages.push(cur); cur = CONT; i--; continue;                              // ขึ้นหน้าใหม่แล้ววนบรรทัดเดิมซ้ำ
    }
    cur += '\n' + body[i];
  }
  if (left) cur += '\n… และอีก ' + left + ' รายการ — ดูครบทุกรายการได้ในแอป แท็บ 📋 สรุปออเดอร์';
  if (cur.length + tail.length > LINE_TEXT_MAX && pages.length < LINE_MSG_MAX - 1){ pages.push(cur); cur = CONT; }   // ท้ายบิลไม่พอที่ → ขึ้นหน้าใหม่
  pages.push(cur + tail);
  if (pages.length > 1) pages = pages.map(function(p, k){ return '📄 ' + (k+1) + '/' + pages.length + '\n' + p; });
  return pages;
}
/* ═══ ⭐ v1.62 — สมุดคุม "สรุปไลน์ไม่ออก" (แท็บสร้างเองอัตโนมัติ) ═══
 * 8 คอลัมน์: วันที่ | เวลา | orderId | ชื่อร้าน | รหัสร้าน | เบอร์ | ยอดรวม | เหตุผล | สถานะ
 * แถวเดียวต่อ orderId (มาแล้วไม่เขียนซ้ำ) · แอดมินเติม User ID แล้วกดเมนู "📤 ยิงสรุปไลน์ที่ค้าง" ให้ยิงซ้ำ */
var PUSHFAIL_SHEET_NAME = 'สรุปไลน์ไม่ออก';
var PUSHFAIL_HEAD = ['วันที่','เวลา','orderId','ชื่อร้าน','รหัสร้าน','เบอร์','ยอดรวม','เหตุผล','สถานะ','ผู้ติดตามที่น่าจะใช่ (คัดลอก User ID ไปวางช่องขวา)','⬅️ วาง User ID ตรงนี้'];
function pushFailSheet_(ss){
  ss = ss || SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var sh = ss.getSheetByName(PUSHFAIL_SHEET_NAME);
  if(!sh){
    sh = ss.insertSheet(PUSHFAIL_SHEET_NAME);
    sh.setFrozenRows(1);
    sh.setColumnWidths(1,9,110); sh.setColumnWidth(4,240); sh.setColumnWidth(8,240);
  }
  /* ซ่อมหัวตารางให้ครบเสมอ (ชีทที่สร้างด้วย v1.62 มี 9 คอลัมน์ → เติมอีก 2) */
  var w = Math.max(sh.getLastColumn(), 1);
  var cur = sh.getRange(1,1,1,w).getValues()[0].map(function(x){ return String(x).trim(); });
  if(cur.join('|') !== PUSHFAIL_HEAD.join('|')){
    sh.getRange(1,1,1,PUSHFAIL_HEAD.length).setValues([PUSHFAIL_HEAD])
      .setFontWeight('bold').setBackground('#0d1b3e').setFontColor('#ffffff').setWrap(true);
    sh.setColumnWidth(10, 430); sh.setColumnWidth(11, 300);
    sh.getRange('K:K').setNumberFormat('@');   // User ID = ข้อความ (กันเพี้ยน)
  }
  return sh;
}
/* ⭐ v1.63 — ผู้ติดตามที่ "ยังไม่ผูกกับร้านไหน" เรียงตามเวลาแอดที่ใกล้เวลาสั่งที่สุด
   ปกติลูกค้าจะแอดไลน์ตอนใกล้ ๆ กับที่สั่ง → ตัวบนสุดมักใช่ (เคส หจก.นิรัตน์เจริญพร: สั่ง 10.28 · แอด 10.3x)
   ⚠️ LINE push ได้เฉพาะคนที่ "เป็นเพื่อนกับ OA" เท่านั้น → ต้องเลือกจากแท็บผู้ติดตามเสมอ ไม่มีทางอื่น */
function followerCandidates_(ss, when, max){
  max = max || 3;
  try{
    var sh = ss.getSheetByName(FOLLOWERS_SHEET_NAME); if(!sh) return '';
    var last = sh.getLastRow(); if(last < 2) return '';
    var V = sh.getRange(2,1,last-1,10).getValues();
    var t = (when instanceof Date) ? when.getTime() : 0;
    var out = [];
    for(var i=0;i<V.length;i++){
      var uid = String(V[i][0]||'').trim(); if(!uid) continue;
      if(String(V[i][9]||'').trim()) continue;                       // ผูกกับร้านแล้ว → ไม่ใช่ตัวเลือก
      if(/บล็อก|block|unfollow|เลิกติดตาม/i.test(String(V[i][4]||''))) continue;   // ไม่ได้เป็นเพื่อนแล้ว push ไม่ได้
      /* ⚠️ คอลัมน์ D "วันที่แอด" **ว่างเกือบทุกแถว** (ของจริง 225 คน มีแค่ไม่กี่คน) — เวลาแอดจริงไปอยู่
         คอลัมน์ I "อัปเดตล่าสุด" · ถ้าเรียงด้วย D อย่างเดียว ทุกแถว gap เท่ากันหมด = ตัวเลือกมั่ว ใช้ไม่ได้เลย */
      var d = (V[i][3] instanceof Date) ? V[i][3] : ((V[i][8] instanceof Date) ? V[i][8] : null);
      var dt = d ? d.getTime() : 0;
      out.push({ uid:uid, name:String(V[i][1]||''), at:d, gap:(t&&dt) ? Math.abs(t-dt) : 9e15 });
    }
    out.sort(function(a,b){ return a.gap - b.gap; });
    return out.slice(0,max).map(function(o){
      return o.uid + '  =  ' + o.name + ((o.at instanceof Date) ? ('  (แอด ' + Utilities.formatDate(o.at,'Asia/Bangkok','dd/MM HH:mm') + ')') : '');
    }).join('\n');
  }catch(e){ return ''; }
}
function logPushFail_(d, reason){
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var sh = pushFailSheet_(ss);
  var oid = String((d&&d.orderId)||'').trim();
  var last = sh.getLastRow();
  if(oid && last>=2){                                          // กันเขียนซ้ำใบเดิม (draft ยิงหลายครั้ง)
    var have = sh.getRange(2,3,last-1,1).getValues();
    for(var i=0;i<have.length;i++) if(String(have[i][0]).trim()===oid) return;
  }
  var now = (d && d._when instanceof Date) ? d._when : new Date();
  sh.appendRow([ Utilities.formatDate(now,'Asia/Bangkok','dd/MM/yyyy'),
                 Utilities.formatDate(now,'Asia/Bangkok','HH:mm'),
                 oid, String((d&&d.customerName)||''), String((d&&d.shopCode)||''),
                 String((d&&d.phone)||''), Number((d&&d.total)||0), String(reason||''), 'ยังไม่ได้ส่ง',
                 followerCandidates_(ss, now, 3), '' ]);   // v1.63: เดา uid ให้เลย แอดมินแค่ก็อปมาวางช่องขวา
  sh.getRange(sh.getLastRow(),10).setWrap(true);
  Logger.log('⚠️ [สรุปไลน์ไม่ออก] '+oid+' '+((d&&d.customerName)||'')+' — '+reason);
}
function pushLineOrder(d, sh){
  if(!LINE_TOKEN || LINE_TOKEN.indexOf('PASTE')===0) return;   // ยังไม่ตั้ง token
  var recipients = allUidsForShop(d.phone, d.uid);            // ส่งทุกไลน์ของร้าน (เบอร์เดียวกัน)
  if(!recipients.length) recipients = uidsByShopCodeName_(d.shopCode, d.customerName);   // ⭐ ออเดอร์ไม่แนบเบอร์/uid → หา uid จาก "รหัสร้าน/ชื่อร้าน" แทน (กันสรุปไม่ไปแบบเคสร่ำรวย)
  /* ⭐⭐ v1.62 (Surat 2026-08-15: "ลูกค้าสั่งมาไม่มีสรุปออเดอร์ไป ... นอยนะ")
   * เดิม `return` เฉย ๆ = **เงียบสนิท** ไม่มีใครรู้ว่าลูกค้าไม่ได้รับสรุป จนกว่าลูกค้าจะทักมาถาม
   * วัดจริง ส.ค. 2026: บิล ROO 427 ใบ → **8 ใบไม่มีผู้รับเลย** (ร้านช.แกงเขียวหวานแม่กลอง โดน 3 ครั้ง!)
   *   เคสที่ทำให้เจอ: หจก.นิรัตน์เจริญพร คอนสตรัคชั่น 15/08 — ลูกค้าล็อกอินด้วยเบอร์ (ไม่ได้เปิดผ่านไลน์)
   *   → ออเดอร์ไม่มี uid + แถวลงทะเบียนก็ยังไม่มี User ID → ไม่มีปลายทางให้ยิงจริง ๆ
   * ใหม่: บันทึกลงแท็บ "สรุปไลน์ไม่ออก" ให้แอดมินเห็นทุกใบ + ยิงซ้ำทีหลังได้จากเมนู */
  if(!recipients.length){ try{ logPushFail_(d, 'ร้านนี้ยังไม่มี User ID (ไม่ได้ผูกไลน์)'); }catch(e){ Logger.log('[logPushFail_] '+e); } return; }
  var items = (d.items || []).filter(function(it){ return String(it.status||'')==='อนุมัติ'; });   // โชว์เฉพาะที่สั่งรอบนี้จริง (อนุมัติ) — ไม่รวมรออนุมัติ(ไม่ติ๊ก)/ยกเลิก ให้ตรงยอดที่สั่ง

  // ── พาเลตต์แบรนด์ (navy/gold = สีหลักแอป) ──
  var NAVY='#0d1b3e', GOLD='#c9a84c', GREEN='#2ecc71', INK='#3a4663', MUTE='#8a94ad', LINE='#e8e2d2', CREAM='#f6f1e3';

  // ── แถวรายการสินค้า (zebra + ไอคอน) — บิล ≤20 เท่านั้นที่ใช้ Flex (บิล >20 ส่งเป็นข้อความแทน ดูท้ายฟังก์ชัน) ──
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

  // บิล >20 รายการ → ส่งเป็นข้อความ list ครบ (Flex การ์ดสวยไว้บิล ≤20 — กัน Flex เกินลิมิต LINE)
  // ⭐ v1.53: แบ่งเป็นหลายก้อน (ข้อความละ ≤4600 ตัวอักษร, ≤5 ก้อน) — บิล 200+ รายการเดิมเกิน 5000 แล้ว push ล้ม
  var textPages = (items.length>20) ? buildOrderTextChunks_(d, items, dateStr) : null;
  var PUSH_URL='https://api.line.me/v2/bot/message/push';
  var _okN=0, _lastErr='';   /* ⭐ v1.71: นับว่ามีปลายทางไหน "ถึงจริง" บ้าง */
  recipients.forEach(function(uid){
    var msg = textPages
      ? { to: uid, messages: textPages.map(function(t){ return { type:'text', text:t }; }) }
      : { to: uid, messages:[ { type:'flex', altText:'🧾 สรุปคำสั่งซื้อ '+(d.orderId||''), contents:bubble } ] };
    var res = UrlFetchApp.fetch(PUSH_URL, {
      method:'post', contentType:'application/json',
      headers:{ Authorization:'Bearer '+LINE_TOKEN },
      payload: JSON.stringify(msg), muteHttpExceptions:true
    });
    var code = res.getResponseCode();
    if(code===200){ _okN++; return; }
    // Flex ล้ม (บิลใหญ่/เกินลิมิต) หรือปลายทางไม่รับ (403 = ยังไม่ได้แอด OA / บล็อก) → ลองข้อความธรรมดา
    Logger.log('❌ pushLineOrder Flex '+code+' order='+(d.orderId||'')+' uid='+String(uid).slice(0,12)+' : '+res.getContentText().slice(0,300));
    var txt='🧾 รับออเดอร์เรียบร้อยค่ะ\nเลขที่ '+(d.orderId||'-')+'\nร้าน '+(d.customerName||'-')+'\nยอดเงินรวม '+numFmt(d.total)+' บาท ('+items.length+' รายการ)\nขอบคุณที่อุดหนุนนะคะ 🙏💛';
    var res2 = UrlFetchApp.fetch(PUSH_URL, { method:'post', contentType:'application/json', headers:{ Authorization:'Bearer '+LINE_TOKEN },
      payload: JSON.stringify({ to:uid, messages:[ { type:'text', text:txt } ] }), muteHttpExceptions:true });
    /* ⭐ v1.71: เดิมยิงข้อความสำรองแล้ว **ไม่ดูผลเลย** → 403 ก็เงียบ */
    if(res2.getResponseCode()===200){ _okN++; return; }
    _lastErr = 'LINE ตอบ '+res2.getResponseCode()+
               (res2.getResponseCode()===403 ? ' — ลูกค้ายังไม่ได้แอด LINE OA หรือบล็อกอยู่' : (' : '+res2.getContentText().slice(0,120)));
  });
  /* ⭐ v1.71: มี uid แต่ "ไม่ถึงลูกค้าสักปลายทาง" → ลงสมุดคุมเหมือนเคสไม่มี uid
     เคสจริง (Surat 20/08): ลูกค้ายังไม่เป็นเพื่อนตอนสั่ง สรุปยิงไปแล้วแต่ไม่เห็น — เดิมเงียบสนิท
     พอลูกค้าแอดแล้วกดเมนู "📤 ยิงสรุปไลน์ที่ค้าง" ก็ส่งซ้ำได้เลย */
  if(!_okN){ try{ logPushFail_(d, _lastErr || 'ยิงไลน์ไม่สำเร็จ (ไม่ถึงปลายทาง)'); }catch(e){} }
  /* 🏬 v1.74 - สำเนาเข้าไลน์ "หัวร้าน" ของกลุ่มนี้ (ทุกสาขา · ติดป้ายชื่อสาขาให้รู้ว่าใบไหนของใคร)
     แยกจากลูปข้างบนเพราะเนื้อความคนละชุด และต้องส่งแม้สาขาจะยิงไม่ผ่าน */
  try{ pushHeadCopy_(d, items, dateStr, recipients); }catch(e){ Logger.log('[pushHeadCopy_] '+e); }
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
  var sh = specialOrderSheet_(ss); if(!sh) return res;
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
    if(_remindDone_(props,rkey)) continue;              // เตือนออเดอร์นี้ไปแล้ว (ครั้งเดียว)
    try{ pushLineRemind_(uid); }catch(e){}              // ร้านเดียวส่งไม่ผ่าน ต้องไม่ทำให้ร้านที่เหลือไม่ได้เตือน
    _remindMark_(props,rkey);
  }
  // ── ร้านส่ง (ร้านทำราคาพิเศษ): เตือนตาม "ชื่อรูท" (วันรอบรถ) ในชีท Order ร้านส่ง ──
  try { specialPendingToday_(today).forEach(function(s){
    var rk='reminded_'+s.oid; if(_remindDone_(props,rk)) return;
    try{ pushLineRemind_(s.uid); }catch(e){}
    _remindMark_(props,rk);
  }); } catch(e){}
  try{ _pruneRemindedFlags_(props); }catch(e){}         // ล้าง flag เก่าอัตโนมัติ กัน properties เต็ม
}

/* ⭐ v1.26 #26 — ตัวช่วยของ "เตือนลืมยืนยัน 18:00"
   เดิม props.setProperty() เปลือย: พอ ScriptProperties เต็มโควตา มัน throw กลางลูป
   → ร้านที่เหลือ "ไม่ได้เตือนเลย" แบบเงียบ + ร้านแรกไม่ได้บันทึก flag เลยโดนเด้งซ้ำทุกวัน */
function _remindDone_(props, key){ try{ return !!props.getProperty(key); }catch(e){ return false; } }
function _remindMark_(props, key){
  try{ props.setProperty(key, String(new Date().getTime())); }          // เก็บ "เวลา" ไว้ให้ลบตามอายุได้
  catch(e){
    try{ _pruneRemindedFlags_(props, true); props.setProperty(key, String(new Date().getTime())); }   // เต็ม → ล้างของเก่าแล้วลองใหม่
    catch(e2){ Logger.log('[remind] บันทึก flag ไม่ได้ (properties เต็ม): '+key); }
  }
}
/* ลบ flag reminded_* ที่เก่ากว่า 30 วัน (ของเดิมสะสมไปเรื่อยๆ ไม่เคยถูกล้าง — clearRemindedFlags ต้องรันมือ) */
function _pruneRemindedFlags_(props, aggressive){
  var all; try{ all=props.getProperties(); }catch(e){ return; }
  var now=new Date().getTime(), maxAge=(aggressive?7:30)*86400000, n=0;
  for(var k in all){
    if(k.indexOf('reminded_')!==0) continue;
    var t=Number(all[k]);
    if(!t || isNaN(t)){ if(aggressive){ try{props.deleteProperty(k); n++;}catch(e){} } continue; }   // ค่าเก่ารูปแบบ '1' (ไม่มีเวลา) → ลบเฉพาะตอนโหมดล้างแรง
    if(now-t > maxAge){ try{ props.deleteProperty(k); n++; }catch(e){} }
  }
  if(n) Logger.log('[remind] ล้าง flag เก่า '+n+' รายการ');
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
/* v2.09 — คืน dd/MM/yyyy จากเซลล์ที่อาจเป็น Date object หรือ text (ชีทแปลงสตริงวันที่เป็น Date ให้เอง) */
function _dmyOf_(v){
  if (v instanceof Date) return Utilities.formatDate(v, 'Asia/Bangkok', 'dd/MM/yyyy');
  var s = String(v == null ? '' : v).trim(); if (!s) return '';
  var m = s.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})/);
  if (m) return ('0' + m[1]).slice(-2) + '/' + ('0' + m[2]).slice(-2) + '/' + m[3];
  var d = new Date(s);
  return isNaN(d.getTime()) ? '' : Utilities.formatDate(d, 'Asia/Bangkok', 'dd/MM/yyyy');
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
  var lock = _bgLock_();   /* v1.94: ลูกค้าทักไลน์ OA ต้องไม่ไปขวางคิวเขียนออเดอร์ */
  try{ if(lock) lock.tryLock(8000); }catch(e){}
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
  var lock = _bgLock_();   /* v1.94: ลูกค้าทักไลน์ OA ต้องไม่ไปขวางคิวเขียนออเดอร์ */
  try{ if(lock) lock.tryLock(8000); }catch(e){}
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
  var lock = _bgLock_();   /* v1.94: ลูกค้าทักไลน์ OA ต้องไม่ไปขวางคิวเขียนออเดอร์ */
  try{ if(lock) lock.tryLock(8000); }catch(e){}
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
  /* v1.94: ① ใช้คิวเบื้องหลัง ② สร้าง map (อ่านชีทลงทะเบียนหลายพันแถว) *ก่อน* จับล็อก
     ③ คิวไม่ว่าง = ข้ามรอบนี้ไปเลย (อีก 10 นาทีมาใหม่) — ห้ามยืนรอจนไปขวางออเดอร์ */
  var _map0 = null;
  try{ _map0 = buildUidToShopMap_(); }catch(_eM){ return; }
  var lock = _bgLock_();
  try{ if(!lock || !lock.tryLock(5000)) { Logger.log('[followerSync] คิวไม่ว่าง ข้ามรอบนี้'); return; } }catch(e){ return; }
  try{
    var sh = getFollowersSheet_();
    var last = sh.getLastRow(); if(last<2) return;
    if(String(sh.getRange(1,FOLLOWER_SHOP_COL).getValue()||'').trim()!=='ชื่อร้าน')
      sh.getRange(1,FOLLOWER_SHOP_COL).setValue('ชื่อร้าน');     // ใส่หัวคอลัมน์ J ถ้ายังไม่มี
    var map  = _map0;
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

/* ───────── ตัวช่วยทดสอบ (เลือกฟังก์ชัน กด Run แล้วดู Execution log) ───────── */
function testHistory(){ Logger.log(JSON.stringify(getHistoryFor('7512100007'))); }

function testSpecialSalesman(){
  var d={shopCode:'7400090211'};
  resolveSpecialSalesman_(d);
  Logger.log('เซลล์: '+d.salemanName+' | รหัส: '+d.salemanCode+' | คลัง: '+d.warehouse);
}

// ดูร้านส่งที่มีตะกร้าค้าง "ทุกวัน" (ไม่กรองวัน) — เช็คว่าสแกนเจอ + ชื่อรูท/uid ครบไหม
function debugSpecialPending(){
  var ss=SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var sh=specialOrderSheet_(ss);
  if(!sh){ Logger.log('❌ ไม่เจอชีท '+SPECIAL_ORDER_SHEET_NAME); return; }
  var headers=sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0];
  function col(n){ for(var i=0;i<headers.length;i++){ if(normHead(headers[i])===normHead(n)) return i; } return -1; }
  var uidC=col('email'), routeC=col('ชื่อรูท'), oidC=col('orderId'), stC=col('สถานะอนุมัติ'), typeC=col('รูปแบบ'), shopC=col('ชื่อร้าน');
  Logger.log('คอลัมน์ที่เจอ → email#'+uidC+' ชื่อรูท#'+routeC+' orderId#'+oidC+' สถานะอนุมัติ#'+stC+' ชื่อร้าน#'+shopC);
  if(stC<0){ Logger.log('❌ ไม่เจอคอลัมน์ สถานะอนุมัติ'); return; }
  var last=sh.getLastRow(); if(last<2){ Logger.log('ชีทว่าง'); return; }
  var data=sh.getRange(2,1,last-1,headers.length).getValues();
  var seen={}, out=[];
  for(var r=0;r<data.length;r++){
    if(String(data[r][stC]||'').trim()!=='รออนุมัติ') continue;
    if(typeC>=0 && String(data[r][typeC]).trim()==='แถม') continue;
    var oid=String(data[r][oidC]||'').trim(); if(seen[oid]) continue; seen[oid]=1;
    var shop=shopC>=0?String(data[r][shopC]||'').trim():'';
    var route=routeC>=0?String(data[r][routeC]||'').trim():'';
    var uid=uidC>=0?String(data[r][uidC]||'').trim():'';
    out.push('• '+(shop||'-')+' | ชื่อรูท='+(route||'(ว่าง)')+' | '+(uid?'มี uid ✓':'ไม่มี uid ✗')+'  ['+oid+']');
  }
  Logger.log('ร้านส่งค้างทั้งหมด (ทุกวัน) = '+out.length+' บิล\n'+(out.join('\n')||'(ไม่มี)'));
}

/* ── ปลดล็อก dedup (ปุ่มฉุกเฉิน + ให้ trigger auto-clear เรียกใช้) ── */
function clearOrderDedup(){
  var props=PropertiesService.getScriptProperties();
  var all=props.getProperties(), n=0;
  for(var k in all){ if(k.indexOf('lastorder_')===0){ props.deleteProperty(k); n++; } }
  Logger.log('🧹 ล้าง dedup แล้ว '+n+' รายการ');
  return n;
}
function setupClearDedupTrigger(){
  ScriptApp.getProjectTriggers().forEach(function(t){ if(t.getHandlerFunction()==='clearOrderDedup') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('clearOrderDedup').timeBased().everyMinutes(15).create();
  return 'ตั้งล้าง dedup อัตโนมัติทุก 15 นาทีแล้ว';
}

function hhmm_(v){
  if (v instanceof Date) return Utilities.formatDate(v,'Asia/Bangkok','HH.mm');
  var s = String(v==null?'':v).trim();
  if (s === '') return '';
  var m = s.match(/^(\d{1,2})(?:[.:](\d{1,2}))?$/);
  if (!m) return s;                                   // รูปแบบแปลกๆ → คืนตามเดิม ไม่เดา
  return ('0'+m[1]).slice(-2) + '.' + ((m[2]||'0') + '00').slice(0,2);   // ชั่วโมงเติม 0 หน้า · นาทีเติม 0 ท้าย
}


function fixTimeColumn(){
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  [ORDER_SHEET_NAME, SPECIAL_ORDER_SHEET_NAME].forEach(function(nm){
    var sh = ss.getSheetByName(nm);
    if (!sh) { Logger.log('ข้าม "' + nm + '" (ไม่เจอแท็บ)'); return; }
    var headers = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0];
    var tC = -1; for (var i=0;i<headers.length;i++){ if (normHead(headers[i])===normHead('เวลา')) { tC=i; break; } }
    if (tC < 0) { Logger.log('ข้าม "' + nm + '" (ไม่เจอคอลัมน์ เวลา)'); return; }
    var last = sh.getLastRow(); if (last < 2) { Logger.log('ข้าม "' + nm + '" (ชีทว่าง)'); return; }
    var rng = sh.getRange(2, tC+1, last-1, 1);
    var vals = rng.getValues(), out = [], fixed = 0;
    for (var r=0;r<vals.length;r++){
      var cur = vals[r][0], nv = hhmm_(cur);
      if (nv !== String(cur)) fixed++;
      out.push([nv]);
    }
    rng.setNumberFormat('@');   // กันชีทกลืนซ้ำ (แถวใหม่ก็ตั้ง '@' ใน writeOrderToSheet แล้ว)
    rng.setValues(out);
    Logger.log('✅ "' + nm + '" ซ่อมเวลา ' + fixed + ' แถว (จากทั้งหมด ' + (last-1) + ')');
  });
  SpreadsheetApp.flush();
  return 'เสร็จแล้ว — ดูรายละเอียดใน Logger';
}

/* ═══════════════════════════════════════════════════════════════════
   ⭐ v1.29 — ซ่อม "ชื่อรูท / วันส่ง" ที่ว่างในชีท order (รันมือ)
   เติมให้แถวที่มี "รหัสร้าน" และหาเจอในชีท Customer · ไม่แตะแถวที่มีค่าอยู่แล้ว
   วิธีใช้: เลือกฟังก์ชัน fixRouteShipColumn → Run → ดู Logger
   (ถ้าแถวเยอะจนเกินเวลา จะหยุดเองแล้วบอกให้ Run ซ้ำ — วิ่งต่อจากที่ค้าง)
   ═══════════════════════════════════════════════════════════════════ */
function fixRouteShipColumn(){
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  // ── map จากชีท Customer: รหัส/ชื่อ → {route, shipDay} (อ่านครั้งเดียว เฉพาะคอลัมน์ที่ใช้) ──
  var cust = getSheetByGid(ss, CUSTOMER_SHEET_GID);
  if(!cust){ Logger.log('❌ ไม่เจอชีท Customer'); return; }
  var CH = cust.getRange(1,1,1,cust.getLastColumn()).getValues()[0].map(function(h){return String(h).trim();});
  var cC=CH.indexOf('รหัส บีพลัส'), nC=CH.indexOf('ชื่อร้านค้า'), rC=CH.indexOf('ชื่อรูท'), sC=CH.indexOf('วันส่ง');
  if(rC<0 || sC<0){ Logger.log('❌ ชีท Customer ไม่มีคอลัมน์ ชื่อรูท/วันส่ง'); return; }
  var cLast = cust.getLastRow();
  var cNeed = Math.max(cC,nC,rC,sC)+1;
  var cData = cust.getRange(2,1,cLast-1,cNeed).getValues();
  var byCode={}, byName={};
  for (var i=0;i<cData.length;i++){
    var rr = cData[i];
    var rt = String(rr[rC]||'').trim(), sd = String(rr[sC]||'').trim();
    if(!rt && !sd) continue;
    var cd = cC>=0 ? String(rr[cC]||'').trim() : '';
    var nm = nC>=0 ? String(rr[nC]||'').trim() : '';
    if(cd && !byCode[cd]) byCode[cd] = {r:rt, s:sd};
    if(nm && !byName[nm]) byName[nm] = {r:rt, s:sd};
  }
  Logger.log('Customer: มีข้อมูลรูท/วันส่ง ' + Object.keys(byCode).length + ' รหัสร้าน');

  var props = PropertiesService.getScriptProperties();
  [[ORDER_SHEET_NAME,'order'],[SPECIAL_ORDER_SHEET_NAME,'special']].forEach(function(pair){
    var sh = ss.getSheetByName(pair[0]); if(!sh) { Logger.log('ข้าม '+pair[0]); return; }
    var last = sh.getLastRow(); if(last<2) return;
    var H = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0];
    function col(n){ for(var i=0;i<H.length;i++){ if(normHead(H[i])===normHead(n)) return i; } return -1; }
    var codeC=col('รหัสร้าน'), shopC=col('ชื่อร้าน'), routeC=col('ชื่อรูท'), shipC=col('วันส่ง');
    if(routeC<0 || shipC<0){ Logger.log('ข้าม '+pair[0]+' (ไม่มีคอลัมน์ ชื่อรูท/วันส่ง)'); return; }
    var pk = 'fixrs_' + pair[1];
    var start = Number(props.getProperty(pk)||0) || 0;
    if (start >= last-1) start = 0;
    var lo = 2 + start, n = last - lo + 1; if (n <= 0) { props.deleteProperty(pk); return; }
    var vals = sh.getRange(lo, 1, n, H.length).getValues();
    var rt = [], sd = [], fixed = 0, t0 = new Date().getTime(), done = n;
    for (var k=0;k<n;k++){
      if (new Date().getTime()-t0 > 240000){ done = k; break; }   // ~4 นาที แล้วหยุด
      var row = vals[k];
      var curR = String(row[routeC]||'').trim(), curS = String(row[shipC]||'').trim();
      var hit = null;
      if (!curR || !curS) {
        var cd = codeC>=0 ? String(row[codeC]||'').trim() : '';
        var nm = shopC>=0 ? String(row[shopC]||'').trim() : '';
        hit = (cd && byCode[cd]) || (nm && byName[nm]) || null;
      }
      var nr = curR, ns = curS;
      if (hit) { if(!curR && hit.r) nr = hit.r; if(!curS && hit.s) ns = hit.s; }
      if (nr!==curR || ns!==curS) fixed++;
      rt.push([nr]); sd.push([ns]);
    }
    if (rt.length){
      sh.getRange(lo, routeC+1, rt.length, 1).setValues(rt);
      sh.getRange(lo, shipC+1,  sd.length, 1).setValues(sd);
    }
    if (done >= n) { props.deleteProperty(pk); Logger.log('✅ '+pair[0]+' → เติมได้ '+fixed+' แถว (สแกน '+rt.length+' แถว) เสร็จครบ'); }
    else { props.setProperty(pk, String(start + done)); Logger.log('⏸️ '+pair[0]+' → เติมได้ '+fixed+' แถว · ทำถึงแถว '+(lo+done-1)+' — กด Run ซ้ำเพื่อทำต่อ'); }
  });
  SpreadsheetApp.flush();
  return 'เสร็จ — ดู Logger';
}

/* ═══════════════════════════════════════════════════════════════════
   🧹 v1.32 — ล้างออเดอร์เก่าออกจาก "ชีท + Supabase" (รันมือ)
   ใช้รีเซ็ตระบบ: เก็บเฉพาะตั้งแต่วันที่กำหนดเป็นต้นไป
   วิธีใช้:
     1) เลือกฟังก์ชัน  previewPurgeBeforeAug   → Run → ดู Logger ว่าจะลบกี่แถว (ยังไม่ลบจริง)
     2) เลือกฟังก์ชัน  purgeOrdersBeforeAug    → Run → ลบจริง (ชีท order + Order ร้านส่ง + Supabase ทั้ง 2 ตาราง)
   ⚠️ ลบแล้วย้อนไม่ได้ — สำรองไว้ก่อนเสมอ
   ═══════════════════════════════════════════════════════════════════ */
var PURGE_CUTOFF = '2026-08-01';   // เก็บตั้งแต่วันนี้เป็นต้นไป · ก่อนหน้านี้ลบทิ้ง

function previewPurgeBeforeAug(){ return purgeOrdersBefore_(PURGE_CUTOFF, true); }
function purgeOrdersBeforeAug(){ return purgeOrdersBefore_(PURGE_CUTOFF, false); }

function purgeOrdersBefore_(cutISO, dryRun){
  var cut = String(cutISO||'').split('-');
  if (cut.length !== 3) { Logger.log('❌ รูปแบบวันต้องเป็น yyyy-MM-dd'); return; }
  var cutKey = Number(cut[0])*10000 + Number(cut[1])*100 + Number(cut[2]);
  function keyOf(v){
    if (v instanceof Date) return v.getFullYear()*10000 + (v.getMonth()+1)*100 + v.getDate();
    var m = String(v||'').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (m) return Number(m[3])*10000 + Number(m[2])*100 + Number(m[1]);
    var m2 = String(v||'').match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m2) return Number(m2[1])*10000 + Number(m2[2])*100 + Number(m2[3]);
    return null;   // อ่านวันไม่ออก → ไม่ลบ (ปลอดภัยไว้ก่อน)
  }
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID), report = [];
  // ── ชีท ──
  [ORDER_SHEET_NAME, SPECIAL_ORDER_SHEET_NAME].forEach(function(nm){
    var sh = ss.getSheetByName(nm); if (!sh) { report.push(nm + ': ไม่เจอแท็บ'); return; }
    var last = sh.getLastRow(); if (last < 2) { report.push(nm + ': ว่าง'); return; }
    var H = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0];
    var dC = -1; for (var i=0;i<H.length;i++){ if (normHead(H[i])===normHead('วัน')) { dC=i; break; } }
    if (dC < 0) { report.push(nm + ': ไม่เจอคอลัมน์ "วัน"'); return; }
    var col = sh.getRange(2, dC+1, last-1, 1).getValues();
    var del = [];
    for (var r=0;r<col.length;r++){ var k = keyOf(col[r][0]); if (k !== null && k < cutKey) del.push(r+2); }
    if (!dryRun && del.length){
      // ลบจากล่างขึ้นบน + รวมแถวที่ติดกันเป็นบล็อกเดียว (เร็วกว่าลบทีละแถวมาก)
      del.sort(function(a,b){ return b-a; });
      var i2 = 0;
      while (i2 < del.length){
        var end = del[i2], start = end;
        while (i2+1 < del.length && del[i2+1] === start-1){ i2++; start = del[i2]; }
        sh.deleteRows(start, end-start+1);
        i2++;
      }
      SpreadsheetApp.flush();
    }
    report.push(nm + ': ' + (dryRun ? 'จะลบ ' : 'ลบแล้ว ') + del.length + ' แถว (เหลือ ' + (last-1-del.length) + ')');
  });
  // ── Supabase ──
  if (SUPABASE_URL && SUPABASE_URL.indexOf('PASTE')<0 && SUPABASE_KEY && SUPABASE_KEY.indexOf('PASTE')<0){
    ['roo_sales','roo_special_sales'].forEach(function(tb){
      var base = SUPABASE_URL + '/rest/v1/' + tb;
      // ⚠️ ชื่อคอลัมน์ภาษาไทยใน PostgREST ต้องครอบด้วย " แล้วค่อย encode ไม่งั้นได้ HTTP 400
      var q = '?%22' + encodeURIComponent('วัน') + '%22=lt.' + cutISO;
      try{
        if (dryRun){
          var g = UrlFetchApp.fetch(base + q + '&select=id', { method:'get',
            headers:{ apikey:SUPABASE_KEY, Authorization:'Bearer '+SUPABASE_KEY, Range:'0-0', Prefer:'count=exact' }, muteHttpExceptions:true });
          report.push(tb + ': จะลบ ' + String(g.getHeaders()['content-range'] || g.getHeaders()['Content-Range'] || '?'));
        } else {
          var d = UrlFetchApp.fetch(base + q, { method:'delete',
            headers:{ apikey:SUPABASE_KEY, Authorization:'Bearer '+SUPABASE_KEY, Prefer:'return=minimal' }, muteHttpExceptions:true });
          report.push(tb + ': ลบแล้ว HTTP ' + d.getResponseCode());
        }
      }catch(e){ report.push(tb + ': ❌ ' + e); }
    });
  } else report.push('Supabase: ยังไม่ตั้งค่า key');
  var txt = (dryRun ? '🔎 ลองดูก่อน (ยังไม่ลบ)' : '🧹 ลบจริงแล้ว') + ' · เก็บตั้งแต่ ' + cutISO + '\n  ' + report.join('\n  ');
  Logger.log(txt);
  return txt;
}


/* ═══════════════════════════════════════════════════════════════════════════
   ⭐ v1.67 — ซ่อมแถวที่เขียนลงไปตอนหัวคอลัมน์เพี้ยน
   อาการ: คอลัมน์ "วัน" มีชื่อเซลล์อยู่ (แทนที่จะเป็นวันที่) และคอลัมน์ "ชื่อ-สกุล" ว่าง
   วิธีซ่อม: ย้ายชื่อกลับช่อง "ชื่อ-สกุล" แล้วเติมวันจาก timestamp ใน orderId (ORD<epoch ms>)
   กดซ้ำได้ (แถวที่ถูกอยู่แล้วจะไม่ถูกแตะ)
   ═══════════════════════════════════════════════════════════════════════════ */
function _fixHeaderRows_(sheetName, apply){
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var sh = ss.getSheetByName(sheetName)
        || (sheetName === SPECIAL_ORDER_SHEET_NAME ? getSheetByGid(ss, SPECIAL_ORDER_SHEET_GID)
                                                   : getSheetByGid(ss, ORDER_SHEET_GID));
  if (!sh) return { sheet: sheetName, err: 'ไม่เจอแท็บ' };
  if (apply) fixOrderHeader_(sh);                      // ซ่อมหัวก่อน ไม่งั้นหาคอลัมน์ไม่เจอ

  var lastRow = sh.getLastRow(), lastCol = sh.getLastColumn();
  if (lastRow < 2) return { sheet: sheetName, n: 0, rows: [] };
  var H = sh.getRange(1,1,1,lastCol).getValues()[0].map(function(x){ return String(x||'').trim(); });
  function col(name){ for (var i=0;i<H.length;i++){ if (normHead(H[i])===normHead(name)) return i; } return -1; }
  var cDate = col('วัน'), cName = col('ชื่อ-สกุล'), cOid = col('orderId');
  if (cDate < 0 || cName < 0) return { sheet: sheetName, err: 'หัวคอลัมน์ วัน/ชื่อ-สกุล ยังไม่ครบ (ลองกดซ่อมอีกรอบ)' };

  var V = sh.getRange(2,1,lastRow-1,lastCol).getValues();
  var dateCells = [], nameCells = [], rows = [];
  for (var i=0;i<V.length;i++){
    var dv = V[i][cDate], nv = String(V[i][cName]||'').trim();
    var ds = (dv instanceof Date) ? '' : String(dv||'').trim();
    if (!ds || nv) continue;                                        // ช่องวันเป็น Date จริง หรือมีชื่ออยู่แล้ว = ปกติ
    if (/^\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4}$/.test(ds)) continue;   // เป็นวันที่แบบข้อความ = ปกติ
    // ถึงตรงนี้ = ช่อง "วัน" ไม่ใช่วันที่ และช่อง "ชื่อ-สกุล" ว่าง → ชื่อเซลล์ลงผิดช่อง
    var oid = cOid >= 0 ? String(V[i][cOid]||'').trim() : '';
    var m = oid.match(/(\d{13})/);
    var newDate = m ? Utilities.formatDate(new Date(Number(m[1])), 'Asia/Bangkok', 'dd/MM/yyyy') : '';
    rows.push({ row: i+2, name: ds, orderId: oid, date: newDate });
    dateCells.push([newDate]); nameCells.push([ds]);
  }
  if (apply && rows.length){
    for (var k=0;k<rows.length;k++){
      sh.getRange(rows[k].row, cDate+1).setValue(dateCells[k][0]);
      sh.getRange(rows[k].row, cName+1).setValue(nameCells[k][0]);
    }
    try{ syncOrderIdToSupabase(rows.map(function(r){ return r.orderId; }).filter(Boolean)); }catch(e){}
  }
  return { sheet: sheetName, n: rows.length, rows: rows.slice(0,20) };
}
function menuFixHeaderRows(){
  var ui = SpreadsheetApp.getUi();
  var a = _fixHeaderRows_(SPECIAL_ORDER_SHEET_NAME, false);
  var b = _fixHeaderRows_(ORDER_SHEET_NAME, false);
  var na = a.n || 0, nb = b.n || 0;
  var msg = '';
  if (a.err) msg += '⚠️ ' + a.sheet + ': ' + a.err + '\n';
  if (b.err) msg += '⚠️ ' + b.sheet + ': ' + b.err + '\n';
  msg += 'พบแถวที่ชื่อเซลล์ลงผิดช่อง\n  · ' + a.sheet + ' = ' + na + ' แถว\n  · ' + b.sheet + ' = ' + nb + ' แถว\n\n';
  var ex = (a.rows||[]).concat(b.rows||[]).slice(0,8);
  if (ex.length){
    msg += 'ตัวอย่าง:\n';
    for (var i=0;i<ex.length;i++) msg += '  แถว ' + ex[i].row + ' : "' + ex[i].name + '" → วัน ' + (ex[i].date||'(ไม่มี orderId)') + '\n';
    msg += '\n';
  }
  if (!na && !nb){ ui.alert('🧾 ซ่อมแถวที่ชื่อเซลล์ลงผิดช่อง', msg + 'ไม่มีอะไรต้องซ่อม ✅', ui.ButtonSet.OK); return; }
  var r = ui.alert('🧾 ซ่อมแถวที่ชื่อเซลล์ลงผิดช่อง', msg + 'ซ่อมเลยไหม? (ย้ายชื่อกลับช่อง ชื่อ-สกุล + เติมวันจาก orderId)', ui.ButtonSet.YES_NO);
  if (r !== ui.Button.YES) return;
  var A = _fixHeaderRows_(SPECIAL_ORDER_SHEET_NAME, true);
  var B = _fixHeaderRows_(ORDER_SHEET_NAME, true);
  ui.alert('🧾 ซ่อมเสร็จแล้ว', 'ซ่อม ' + (A.n||0) + ' แถว (' + A.sheet + ') · ' + (B.n||0) + ' แถว (' + B.sheet + ')', ui.ButtonSet.OK);
}


/* ═══════════════════════════════════════════════════════════════════════════
   ⭐ v1.71 — ส่งสรุปออเดอร์ใหม่ (Surat 20/08: "ลูกค้ายังไม่เป็นเพื่อนตอนแรก
   แต่สรุปออเดอร์ไปแล้ว ลูกค้าเลยไม่เห็น ทำไง")
   วิธีใช้: คลิกแถวไหนก็ได้ของบิลนั้นในแท็บ order / Order ร้านส่ง → เมนู "📨 ส่งสรุปออเดอร์ใหม่"
           (ไม่ได้เลือกแถว = พิมพ์ orderId เอง · หลายใบคั่นด้วยคอมมา)
   ═══════════════════════════════════════════════════════════════════════════ */
function _rePushPreview_(orderId){
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var sheets=[SPECIAL_ORDER_SHEET_NAME, ORDER_SHEET_NAME];
  for(var n=0;n<sheets.length;n++){
    var sh=ss.getSheetByName(sheets[n]); if(!sh) continue;
    var H=sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0].map(function(h){return normHead(h);});
    var oidC=H.indexOf(normHead('orderId')); if(oidC<0) continue;
    function c(name){ return H.indexOf(normHead(name)); }
    var last=sh.getLastRow(); if(last<2) continue;
    var vals=sh.getRange(2,1,last-1,sh.getLastColumn()).getValues();
    var nItem=0, total=0, shopName='', shopCode='', uid='';
    for(var i=0;i<vals.length;i++){
      if(String(vals[i][oidC]).trim()!==orderId) continue;
      if(String(vals[i][c('สถานะอนุมัติ')]||'').trim()!=='อนุมัติ') continue;
      shopName=String(vals[i][c('ชื่อร้าน')]||''); shopCode=String(vals[i][c('รหัสร้าน')]||'');
      if(c('email')>=0 && !uid) uid=String(vals[i][c('email')]||'').trim();
      if(String(vals[i][c('รูปแบบ')]||'')!=='แถม') total += Number(vals[i][c('ยอดเงินรวม')])||0;
      nItem++;
    }
    if(!nItem) continue;
    var up=_shopUidPhone_(ss, shopCode);
    var phone=up.phone || _regPhoneByCode_(ss, shopCode);
    var rec = allUidsForShop(phone, up.uid || uid);
    if(!rec.length) rec = uidsByShopCodeName_(shopCode, shopName);
    return { ok:true, sheet:sheets[n], shop:shopName, code:shopCode, phone:phone, items:nItem, total:total, recips:rec.length };
  }
  return { ok:false };
}
function menuRePushSelected(){
  var ui = SpreadsheetApp.getUi();
  var ids = {}, order = [];
  try{
    var sh = SpreadsheetApp.getActiveSheet(), nm = sh.getName();
    if(nm===ORDER_SHEET_NAME || nm===SPECIAL_ORDER_SHEET_NAME){
      var H = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0].map(function(h){ return normHead(h); });
      var oidC = H.indexOf(normHead('orderId'));
      var rg = sh.getActiveRange();
      if(oidC>=0 && rg && rg.getLastRow()>=2){
        var r0 = Math.max(2, rg.getRow()), nR = rg.getNumRows() - (rg.getRow()<2 ? (2-rg.getRow()) : 0);
        if(nR>0){
          var v = sh.getRange(r0, oidC+1, nR, 1).getValues();
          for(var i=0;i<v.length;i++){ var x=String(v[i][0]||'').trim(); if(x && !ids[x]){ ids[x]=1; order.push(x); } }
        }
      }
    }
  }catch(e){}
  if(!order.length){
    var pr = ui.prompt('📨 ส่งสรุปออเดอร์ใหม่',
      'ยังไม่ได้เลือกแถวในแท็บ "'+ORDER_SHEET_NAME+'" หรือ "'+SPECIAL_ORDER_SHEET_NAME+'"\n\n'+
      'พิมพ์ orderId ที่จะส่งใหม่ (เช่น ORD1787134122447)\nหลายใบคั่นด้วยคอมมาหรือเว้นวรรค', ui.ButtonSet.OK_CANCEL);
    if(pr.getSelectedButton()!==ui.Button.OK) return;
    String(pr.getResponseText()||'').split(/[,\s]+/).forEach(function(x){ x=String(x).trim(); if(x && !ids[x]){ ids[x]=1; order.push(x); } });
  }
  if(!order.length){ ui.alert('📨 ส่งสรุปออเดอร์ใหม่','ไม่พบ orderId — ลองคลิกแถวของบิลในชีท order แล้วกดเมนูนี้ใหม่',ui.ButtonSet.OK); return; }
  if(order.length>20){ ui.alert('📨 ส่งสรุปออเดอร์ใหม่','เลือกมาเกินไป ('+order.length+' ใบ) — ครั้งละไม่เกิน 20 ใบ',ui.ButtonSet.OK); return; }

  var lines=[], sendable=[];
  for(var k=0;k<order.length;k++){
    var p=_rePushPreview_(order[k]);
    if(!p.ok){ lines.push('   ❌ '+order[k]+' : ไม่เจอแถวที่สถานะ "อนุมัติ" ในชีท'); continue; }
    if(!p.recips){ lines.push('   ⏳ '+order[k]+' : '+p.shop+' — ยังไม่มี User ID (ส่งไม่ได้ ต้องผูกไลน์ก่อน)'); continue; }
    lines.push('   ✅ '+order[k]+' : '+p.shop+' · '+p.items+' รายการ · '+numFmt(p.total)+' ฿ → เข้าไลน์ '+p.recips+' ปลายทาง');
    sendable.push(order[k]);
  }
  if(!sendable.length){ ui.alert('📨 ส่งสรุปออเดอร์ใหม่', lines.join('\n')+'\n\nไม่มีใบไหนส่งได้', ui.ButtonSet.OK); return; }
  var yn = ui.alert('📨 ส่งสรุปออเดอร์ใหม่',
    lines.join('\n')+'\n\nส่งซ้ำ '+sendable.length+' ใบเลยไหม? (ลูกค้าจะได้ข้อความสรุปอีกครั้ง)', ui.ButtonSet.YES_NO);
  if(yn!==ui.Button.YES) return;

  var okN=0, errL=[];
  for(var j=0;j<sendable.length;j++){
    try{ rePushOrder(sendable[j]); okN++; }
    catch(e){ errL.push('   ❌ '+sendable[j]+' : '+e); }
  }
  /* ส่งซ้ำสำเร็จ → มาร์คใบนั้นในสมุดคุมว่า "ส่งแล้ว" ด้วย (ถ้าเคยลงไว้) */
  try{
    var ss=SpreadsheetApp.openById(REG_SPREADSHEET_ID), pf=pushFailSheet_(ss), lr=pf.getLastRow();
    if(lr>=2){
      var oids=pf.getRange(2,3,lr-1,1).getValues();
      for(var z=0;z<oids.length;z++){
        var o=String(oids[z][0]).trim();
        if(sendable.indexOf(o)>=0) pf.getRange(z+2,9).setValue('ส่งแล้ว '+Utilities.formatDate(new Date(),'Asia/Bangkok','dd/MM HH:mm'));
      }
    }
  }catch(e){}
  ui.alert('📨 ส่งสรุปออเดอร์ใหม่', 'ส่งซ้ำสำเร็จ '+okN+' ใบ'+(errL.length?('\n'+errL.join('\n')):''), ui.ButtonSet.OK);
}


/* ═══════════════════════════════════════════════════════════════════════════
   ⭐ v1.72 — เซลล์ใน "ชีท Customer" คนไหนที่ยังไม่มีใน Data Center
   ชื่อพวกนี้ค้นไม่เจอ → ไม่มีรหัส ROO → back-fill เติมเซลล์/คลังให้ไม่ได้
   (ก่อน v1.72 มันเติมรหัสปกติ + คลังของสายปกติ → แอดมินกรองตามคลังแล้วไม่เห็นออเดอร์)
   ═══════════════════════════════════════════════════════════════════════════ */
function checkMissingSalesmen(){
  var ss = SpreadsheetApp.openById(REG_SPREADSHEET_ID);
  var cust = getSheetByGid(ss, CUSTOMER_SHEET_GID);
  var dc   = getSheetByGid(ss, DATA_CENTER_GID);
  if(!cust || !dc) return '❌ เปิดชีท Customer / Data Center ไม่ได้';

  /* ── Data Center: จัดกลุ่มเป็น "คน" ด้วยชื่อกลาง (Sale No ROO) แล้วดูว่ามีรหัส ROO ไหม ── */
  var dh = dc.getRange(1,1,1,dc.getLastColumn()).getValues()[0].map(function(h){ return String(h).trim(); });
  var dNameC = dh.indexOf('SLMN_NAME'), dCodeC = dh.indexOf('SLMN_CODE'), dBaseC = dh.indexOf('Sale No ROO');
  if(dNameC < 0 || dCodeC < 0) return '❌ ไม่เจอคอลัมน์ SLMN_NAME / SLMN_CODE ใน Data Center';
  var dRows = dc.getRange(2,1,Math.max(0,dc.getLastRow()-1), dc.getLastColumn()).getValues();
  var person = {};   // key → {name, codes:[], roo:''}
  for(var i=0;i<dRows.length;i++){
    var cd = String(dRows[i][dCodeC]||'').trim(); if(!cd) continue;
    var nm = String(dRows[i][dNameC]||'').trim();
    var base = dBaseC>=0 ? String(dRows[i][dBaseC]||'').trim() : '';
    var k = normName_(String(base||nm).replace(/\(\s*roo\s*\)/ig,''));
    if(!k) continue;
    if(!person[k]) person[k] = { name:nm||base, codes:[], roo:'' };
    person[k].codes.push(cd);
    if(/^RO/i.test(cd)) person[k].roo = cd;
    else if(!person[k].name) person[k].name = nm;
  }

  /* ── Customer: นับจำนวนร้านต่อเซลล์ ── */
  var ch = cust.getRange(1,1,1,cust.getLastColumn()).getValues()[0].map(function(h){ return String(h).trim(); });
  var sC = ch.indexOf('เซลล์ผู้ดูแล');
  if(sC < 0) return '❌ ไม่เจอคอลัมน์ เซลล์ผู้ดูแล ในชีท Customer';
  var cRows = cust.getRange(2,1,Math.max(0,cust.getLastRow()-1), cust.getLastColumn()).getValues();
  var shopN = {}, unknown = {}, tot = 0;
  for(var j=0;j<cRows.length;j++){
    var s2 = String(cRows[j][sC]||'').trim(); if(!s2) continue;
    tot++;
    var k2 = normName_(s2.replace(/\(\s*roo\s*\)/ig,''));
    if(person[k2]) shopN[k2] = (shopN[k2]||0) + 1;
    else unknown[s2] = (unknown[s2]||0) + 1;
  }

  /* ── สรุป ── */
  var noRoo = [], okShops = 0;
  Object.keys(person).forEach(function(k){
    var p = person[k], cnt = shopN[k]||0;
    if(p.roo) okShops += cnt;
    else if(cnt > 0) noRoo.push({ name:p.name, codes:p.codes.join(','), n:cnt });
  });
  noRoo.sort(function(a,b){ return b.n - a.n; });
  var nNoRoo = 0; noRoo.forEach(function(x){ nNoRoo += x.n; });
  var nUnknown = 0; Object.keys(unknown).forEach(function(k){ nUnknown += unknown[k]; });

  var L = [];
  L.push('════ 🧭 ตรวจเซลล์กับ Data Center ════');
  L.push('กติกา: 1 เซลล์ต้องมี 2 แถวใน Data Center — รหัสปกติ + **รหัส ROO (ROW/ROH)**');
  L.push('       ผูกกันด้วยคอลัมน์ "Sale No ROO" (ใส่ชื่อกลางให้เหมือนกันทั้ง 2 แถว)');
  L.push('');
  L.push('ชีท Customer ที่ระบุเซลล์ : ' + tot + ' ร้าน');
  L.push('   ✅ เซลล์มีรหัส ROO แล้ว : ' + okShops + ' ร้าน');
  L.push('   ❌ เซลล์ยังไม่มีแถวรหัส ROO : ' + nNoRoo + ' ร้าน (' + noRoo.length + ' คน)');
  for(var a=0;a<noRoo.length;a++) L.push('      · ' + noRoo[a].name + '  [' + noRoo[a].codes + ']  → ' + noRoo[a].n + ' ร้าน');
  L.push('   ⚠️ ไม่มีชื่อใน Data Center เลย : ' + nUnknown + ' ร้าน');
  var uk = Object.keys(unknown); uk.sort(function(x,y){ return unknown[y]-unknown[x]; });
  for(var b=0;b<uk.length;b++) L.push('      · ' + uk[b] + '  → ' + unknown[uk[b]] + ' ร้าน');
  L.push('');
  L.push('👉 วิธีแก้: เพิ่มแถวใน Data Center ให้เซลล์คนนั้นอีก 1 แถว');
  L.push('   SLMN_CODE = รหัส ROO (PMxxx→ROxxx · HSWxxx→ROHxxx) · SLMN_NAME = ชื่อ + " (ROO)"');
  L.push('   Sale No ROO = ชื่อกลาง ใส่ให้ **ตรงกับแถวรหัสปกติ** (นี่คือตัวผูก 2 แถวเข้าด้วยกัน)');
  L.push('   แล้วกด back-fill อีกครั้ง → ระบบเติมเซลล์/รหัส/คลัง ให้เอง');
  L.push('ℹ️ ระหว่างที่ยังไม่เติม back-fill จะเว้นช่องไว้ ไม่เติมคลังผิดให้ (v1.72)');
  var msg = L.join('\n');
  Logger.log(msg);
  return msg;
}
function menuCheckMissingSalesmen(){ _menuRun_('ตรวจเซลล์ที่ยังไม่มีใน Data Center', function(){ return checkMissingSalesmen(); }); }
