# ROO — สถานะงาน & Handoff (อ่านก่อนเริ่มงานต่อ)
อัปเดตล่าสุด: 2026-08-04

> ไฟล์นี้สำหรับ "เซสชัน/แอคใหม่" — อ่านแล้วรู้ทันทีว่าโปรเจกต์อยู่ตรงไหน + ต้องทำอะไรต่อ

---

## ⏰ ของค้างที่มีเส้นตาย — ⚡ แฟลชเซลเริ่ม 10 ส.ค. 2026
- **ต้องตัดสินใจก่อน 10 ส.ค.:** แฟลชเซล (ชีท Promotion แถว Warehouses=ROO · คริสตัลน้ำดื่ม 600มล + 1500มล · ลดราคา=S00 · ช่วง **10-15 ส.ค.**) จะ **ทับราคาร้านส่ง** เพราะ `unitsFor` บรรทัด ~2163 เขียน `x.price=f.flashPrice` ทับท้ายสุด **โดยไม่เช็ค `isSpecial`** → ทับทั้ง Step ร้านส่งและ "บวกราคา"
  - **คำนวณจริงแล้ว (4 ส.ค.):** ร้านส่งทั้ง 5 ร้านจ่ายคริสตัล 600มล. อยู่ **฿45/ลัง** · แฟลช S00 = **฿40** → **บริษัทเสียมาร์จิ้น ฿5/ลัง** (ไม่ใช่ลูกค้าเสียเปรียบ)
  - เป็น **คำถามเชิงนโยบาย** ไม่ใช่บั๊กชัดๆ: ถ้าตั้งใจให้ร้านส่งได้ราคาแฟลชด้วย = ปล่อยไว้ได้ · ถ้าไม่ = เพิ่ม guard `if(!sp)` หน้าบรรทัดนั้น (แก้ 1 บรรทัด)
  - ✅ **ตอนนี้ (4 ส.ค.) แฟลชยังไม่ทำงาน** — `FLASH_LIST.length = 0` ยืนยันบน live แล้ว ยังไม่มีเงินรั่ว
- **ยังไม่ได้ตรวจกับข้อมูลจริง** (มาจากรายงาน audit เฉยๆ อย่าเพิ่งเชื่อ 100%): #28 ของแถมเกิน/ขาดตอนยืนยันบางส่วน · #30 ขั้นบันได Rank A เมื่อ CS PALLET ≤ 10 · #31 โปรหมดอายุยังแจกแถม

## ✅ 2026-08-04 — ปิดงานชุด 3 (Supabase) + ชุด 4 (แจ้งเตือน) แล้ว — backend = **v1.26** (version 84)
| บั๊ก | แก้อะไร |
|---|---|
| #17 mirror ล้มเงียบ | เช็ค HTTP ทุกครั้ง · DELETE ล้ม → ไม่ insert ต่อ (กันเบิ้ล) · INSERT ล้ม → retry 3 ครั้ง → **กู้คืนแถวเดิมกลับ** → แจ้ง Discord (จำกัด 10 นาที/ครั้ง) ผ่าน `_supaAlert_` |
| #18 แถวสถานะว่างหาย | มิเรอร์ **ทุกแถว** ของบิล (เดิม DELETE ลบหมดแต่ INSERT ข้ามแถวสถานะว่าง = หายถาวร) |
| #21 อ่านทั้งชีททุกครั้ง | `syncOrderIdToSupabase` ใช้ **TextFinder** อ่านเฉพาะแถวของบิล + fallback สแกนทั้งชีทถ้าหาไม่เจอ (กันลบผิด) |
| #20 ล้างค่า orderId | `onOrderEdit` ใช้ `e.oldValue` sync บิลเดิมด้วย · ⚠️ "ลบทั้งแถว" ยังจับไม่ได้ (เป็น onChange ไม่ใช่ onEdit) → ให้ **ล้างค่าแทนการลบแถว** |
| #22 resync ไม่จบ | `resyncAllOrdersToSupabase` จำจุดค้าง (`resync_at_*`) + หยุดเองที่ ~4.5 นาที → กด Run ซ้ำวิ่งต่อจนจบ |
| #25 บิลเข้าไลน์ผิดร้าน | `_shopUidPhone_` กัน `code` ว่าง + ข้ามแถวที่รหัสร้านว่าง |
| #27 ร้านชื่อซ้ำ | `uidsByShopCodeName_` นับก่อนว่าชื่อนั้นซ้ำกี่แถว ถ้า >1 **เลิกใช้ชื่อจับ uid** (ใช้เฉพาะรหัสร้าน) + log เตือน |
| #26 เตือน 18:00 ล่มเงียบ | `_remindDone_/_remindMark_/_pruneRemindedFlags_` — setProperty ล้มไม่ทำให้ทั้งลูปตาย · `pushLineRemind_` ครอบ try · **ล้าง flag เก่า >30 วันอัตโนมัติ** |
- **ยังไม่ได้แก้ (ต้องมี migration ที่ Supabase):** #15/#16 แถวเบิ้ลตอน sync ซ้อนกัน — ต้องเพิ่ม unique index + เปลี่ยน insert เป็น upsert · #19 race กับ picker (ลดลงมากแล้วเพราะ execution สั้นลง แต่ยังไม่หายขาด)
- **ทดสอบหลัง deploy ผ่านหมด:** ver=v1.26-supa · แท็บสรุปออเดอร์ OK · getOrderStatus lines OK · getPending OK · สั่งออเดอร์จริง → mirror 1 แถว ไม่เบิ้ล เวลา `14.33` ครบหลัก
- 🧹 **แถวทดสอบสะสมที่ต้องลบ:** ร้าน "ร้านทดสอบระบบ (ลบได้)" เบอร์ 0900000000 · orderId `TESTDIAG*` ทั้งหมด + `ORD1785809338332`

## ⚡ 2026-08-04 — เชื่อม clasp แล้ว: Claude deploy .gs เองได้ (ไม่ต้องวางมืออีก)
- **ติดตั้ง `@google/clasp` v3.3.0 + ล็อกอินเป็น `manussawee.lea@rattanaphaiboon.com` เรียบร้อย** (token อยู่ที่ `C:\Users\Lenovo\.clasprc.json`)
- **scriptId ROO backend = `1C9a5IcFuiBs3s8g2lFNbfn_hIhj3CVuxemwAGZSwT5PiZVn6OQ5EzPOj`**
- **โฟลเดอร์ทำงาน = `C:\Users\Lenovo\Downloads\roo-gs-live\`** (นอก git — เพราะไฟล์นี้มี **token จริง** ห้าม commit เด็ดขาด) · ไฟล์จริงชื่อ `rattana online order.js`
- **ขั้นตอน deploy .gs ต่อจากนี้:**
  ```
  cd /c/Users/Lenovo/Downloads/roo-gs-live
  clasp pull                     # ดึงของจริงลงมาก่อนเสมอ (เผื่อผู้ใช้แก้เองบนเว็บ)
  # ...แก้ไฟล์...
  node --check <(cp file /tmp/x.js)   # เช็ค syntax ก่อน
  clasp push -f
  clasp create-version "v1.xx ..."
  clasp redeploy AKfycbzqS23-3A8cn5xfTJUaBx1T9GPLvURClTz-A6pOBR8v9UNxm7i_L0eo1r-O57czngjv2w -V <เลขเวอร์ชัน> -d "v1.xx"
  ```
  ⚠️ **deploymentId ที่แอปเรียก = `AKfycbzqS23-...O57czngjv2w`** (มี 5 deployments ต้องอัปเดตตัวนี้เท่านั้น URL ถึงคงเดิม)
  ⚠️ **ห้าม push ไฟล์ `rattana-online-order-backend.gs` จาก repo ทับ** — token เป็น `PASTE_...` จะทำ LINE/Supabase/Discord ตายทันที
  ⚠️ `/exec` แบบไม่มีพารามิเตอร์ **โดน Google cache** → เช็คเวอร์ชันต้องต่อ `?_ck=<เวลา>`
- **`clasp run` ใช้ไม่ได้** (ต้องตั้ง GCP project + API executable) → ฟังก์ชันที่ต้องรันมือ (เช่น `fixTimeColumn`) ยังต้องให้ผู้ใช้กด Run ในเอดิเตอร์

## 🐛 2026-08-04 — เจอ 2 บั๊กซ่อนในโค้ด live (เกิดจากวางมือ) แก้แล้วตอนเชื่อม clasp
1. **`getOrderStatus` ประกาศซ้ำ 2 ตัว** (บรรทัด 272 = ตัวใหม่ v1.23 มี `lines` · บรรทัด 340 = ตัวเก่า) — JS ใช้ **ตัวหลังทับตัวหน้า** → **v1.23 ไม่ทำงานเลยทั้งที่ deploy แล้ว** · ลบตัวเก่าทิ้งแล้ว
2. **`getOrdersFor` หายไปจากโค้ด live ทั้งฟังก์ชัน** (แต่ `doGet` ยังเรียกอยู่) → `action=getOrders` คืนหน้า error → **แท็บ "สรุปออเดอร์" ในแอปล่มสนิท** (พังเงียบมาตั้งแต่ v3.69) · กู้กลับจาก repo แล้ว
- **บทเรียน:** วางมือทำให้เกิด "ฟังก์ชันซ้ำ/หาย" ที่ตรวจไม่เจอด้วยตาเปล่า → หลัง deploy ทุกครั้งควรสแกน `grep -E "^function" | sort | uniq -d` และเทียบรายชื่อฟังก์ชัน live vs repo
- ✅ ตอนนี้ live = repo ครบทุกฟังก์ชัน (101 ตัว) · backend = **v1.24-supa** (version 82) · ทดสอบครบวงจรผ่าน: draft → ยืนยันชิ้นแรก → ยืนยันรอบสอง = อนุมัติครบ
- 🧹 **แถวทดสอบที่ต้องลบ:** orderId `TESTDIAG*` (ล่าสุด `TESTDIAG1785827145097`) + `ORD1785809338332` + ร้าน "ร้านทดสอบระบบ (ลบได้)" เบอร์ 0900000000

## 🚨 2026-08-04 — แก้บั๊กใหญ่ "กดยืนยันแล้วสถานะไม่เปลี่ยน รออนุมัติ→อนุมัติ" (v3.76 LIVE + .gs v1.24 LIVE)
- **v3.76 (commit 7f6bd73):** UI — เอาบรรทัด "X ร้านในอำเภอซื้อ · Y%" + แถบเปอร์เซ็นต์ ออกจากการ์ด "🔥 สินค้าขายดี" (`renderDistrictReco` ลบ `sub()` ทิ้ง) เหลือแค่รูป+ชื่อ+ปุ่ม "+ ใส่" · ตัวเลข buyers/pct ยังใช้จัดอันดับเบื้องหลังเหมือนเดิม · ผู้ใช้สั่ง "ไม่ต้องบอกลูกค้าว่ากี่ร้าน/กี่ %"
- **v3.75 (commit cfad7ac):** + กันตะกร้าลูกค้าโดนล้างทิ้งตอน draft sync ไปไม่ถึงชีท (เช้าคนเยอะ 429 เงียบ) — pullCart ล้างต่อเมื่อเซิร์ฟเวอร์ว่าง 2 รอบติด + ไม่แก้ตะกร้าใน 30 วิ (finding #1 จากรายงานตรวจบั๊ก 31 รายการ = `_ตรวจบั๊ก-31รายการ-2026-08-04.txt`)
- **อาการ:** ลูกค้ากดยืนยันสั่งซื้อ → แอปโชว์ "ส่งออเดอร์สำเร็จ!" แต่แถวในชีท order + Supabase ค้าง "รออนุมัติ" ตลอด · เปิดแอปใหม่ตะกร้าผีเด้งกลับ (pullCart ดึงของค้าง) → ลูกค้าลบทิ้ง = แถว "ไม่อนุมัติ" เพียบ · เกิดหนักตั้งแต่ 31 ก.ค. (บิลค้าง 60+ บิล รวมเทสของแอดมินเอง)
- **ต้นเหตุ (พิสูจน์ด้วยการ reproduce จริง):** `sendAndConfirm` เช็ค `pre.approved` **ระดับทั้งบิล** ก่อนส่ง — ตั้งแต่มีติ๊กสั่งบางส่วน (v3.37) + คง orderId เดิมหลังยืนยันบางส่วน บิลเดียวมี "อนุมัติ" (รอบก่อน) ปน "รออนุมัติ" → กดยืนยันรอบถัดไป แอปเห็น approved=true → **คิดว่าส่งแล้ว ไม่ส่งจริง + ล้างตะกร้า + โชว์สำเร็จ** (คืน true ใน ~3 วิ โดย postGAS ไม่ถูกยิงเลย)
- **แก้ (v3.74 frontend = LIVE แล้ว commit d581b77):** verify **รายชิ้น** — `_needKeys(payload)` (lineKey = barcode|ขาย/แถม|หน่วย ของชิ้นที่สั่ง) + `_linesOk(status,need)` เทียบกับ `lines` จาก getOrderStatus · pre-check ข้ามการส่งเฉพาะเมื่อทุกชิ้นที่สั่งมีแถว "อนุมัติ" แล้ว · backend เก่า (ไม่มี lines): ห้ามเชื่อ approved ระดับบิล "ก่อน POST จบ" (เชื่อได้หลัง postGAS resolve เพราะ Apps Script เขียนเสร็จก่อนตอบ) · + poll ตะกร้าร่วม 8→20 วิ + หยุดตอน hidden (ลดโหลด Apps Script ชนลิมิต 30 executions ช่วงเช้า)
- **แก้ (.gs v1.23 — โค้ดอยู่ในไฟล์ repo แล้ว · ⏳ ผู้ใช้ต้องวางเอง = `_gs-patch-v124.txt` รวม v1.23+v1.24 ไว้แล้ว):** ① getOrderStatus คืน `lines:[{k,st}]` รายชิ้น + หาแถวด้วย TextFinder ② dedup ตัดซ้ำเฉพาะบิลเดิม (สั่งชุดเดิมซ้ำใน 5 นาที = บิลใหม่ ต้องเขียน) ③ ScriptProperties เต็ม/พัง → ไม่ทำออเดอร์ล่ม
- **ทดสอบแล้ว:** unit 8/8 + E2E บน live (draft 2 ชิ้น → ยืนยันติ๊กเดียว → ยืนยันชิ้นที่เหลือรอบสอง) → ชีท+Supabase อนุมัติครบ ✓ (บิลทดสอบ ORD1785809338332 + TESTDIAG* — **ลบแถว "ร้านทดสอบระบบ (ลบได้)" ในชีท order + Supabase ได้เลย**)
- **⚠️ บิลที่ค้างอยู่แล้ว (ก่อนแก้) ไม่หายเอง** — ลูกค้าที่ตะกร้ายังมีของ พอเปิดแอป (v3.74 auto-update) แล้วกดยืนยันใหม่ = เข้าจริงรอบนี้ · บิลที่ลูกค้าคิดว่าสั่งแล้ว (ตะกร้าว่าง) แอดมินต้องโทรตามจากลิสต์บิลค้าง (ดูรายงานในแชท 2026-08-04)

---

## ⚡ สรุป 30 วินาที
- **แอป ROO** = สั่งซื้อสินค้าออนไลน์ ไฟล์เดียว HTML + Google Apps Script backend (เปิดผ่าน LINE LIFF/เว็บ)
- **LIVE ตอนนี้ = v3.42** (deployed 2026-07-22, commit e112377 บน rattanaphaiboon/app) → https://rattanaphaiboon.github.io/app/rattana-online-order.html
- **ไฟล์ในเครื่อง = v3.42 = LIVE (ตรงกัน)** · v3.34→v3.42 (frontend ล้วน):
  - **v3.42 = 💰 ราคาใหม่ 2 กลไก** (ดูรายละเอียด section "💰 ราคา v3.42" ใต้สรุปนี้):
    - **กลไก B (ทุกลูกค้า ยกเว้นร้านส่ง) — ซื้อแพ็คคละครบลัง→ราคาแพ็ค S02**: รวมแพ็ค `CAT SIZE` เดียวกัน (+ลังเท่ากัน) ครบ 1 ลัง → PA ได้ S02 · แพ็ค/ลัง = `QTY CS ÷ QTY PA` · นับเฉพาะที่ **ติ๊ก** (untick→เด้งกลับ S03) · **floor**: ถ้ามี `ราคาขายกำหนด`(โปร) ห้ามต่ำกว่า (หนองโพ 47) · เตือนเฉพาะเมื่อ S02<S03 · ป็อปเตือน 2 หัวข้อ(แถม/ครบลัง) + ป้าย "📦 คละครบลัง" ในตะกร้า (⚠️ ห้ามโชว์ชื่อ Step S0x ให้ลูกค้า)
    - **กลไก A (ร้านส่ง) — ราคาส่งพิเศษรายสินค้า**: ⏳ โค้ดพร้อม แต่ `CFG.specialPriceGid=''` (dormant) — รอผู้ใช้สร้างแท็บ + ส่ง gid
  - v3.39/v3.40 = **ของแถมตามการติ๊ก** (`computeGifts(srcItems)` รับ subset): active=`computeGifts(selectedItems())` เขียว · gray=`computeGifts()` (ทั้งตะกร้า) − active barcode → เทา (ทั้งตะกร้าครบโปรแต่ติ๊กไม่ครบ) · ไม่ครบเลย=ไม่อยู่ใน list=ไม่ขึ้น · confirm นับแถมจาก selectedItems() · gift row มี `.ci-chk-gap` spacer + `.gift-dim` opacity .45
  - v3.35 = สเต็ปราคาแบบลูกศร chevron (เงื่อนไขบน/บาทล่าง `.pd-chevs` ใน `renderPdTiers`) + ปุ่ม + quick-add หน้ากริด (`quickAdd`, ไม่เด้ง popup) · แตะการ์ดยังเปิดรายละเอียดเหมือนเดิม
  - v3.36 = ปุ่ม +/สเต็ปเปอร์ −N+ ย้ายไป **ขวาของราคา แถวเดียวกัน** (`.p-priceRow`, กะทัดรัด) + **เอาป้าย ✓N บนรูปออก** (เหลือขอบทอง in-cart)
  - v3.38 = fix ตัวเลขจำนวนในสเต็ปเปอร์หน้าตะกร้า (`.cart-step input`) ไม่อยู่กลางช่องบนเว็บ → ซ่อนลูกศร spin ของ `input[type=number]` (webkit + `-moz-appearance:textfield`) เหมือน `.stepper input` ที่มีอยู่แล้ว · สี/ติ๊กคงเดิม (ผู้ใช้โอเค)
  - v3.37 = **ติ๊กเลือกสินค้าที่จะสั่ง หน้าตะกร้า (แบบ Shopee)**: checkbox ต่อชิ้น + เลือกทั้งหมด (`isSel/toggleSel/setSelAll/selectedItems/selectedTotal`, state `cartUnsel` เก็บชิ้นที่ไม่ติ๊ก) · ยอดรวม+ปุ่มสั่งคิดเฉพาะที่ติ๊ก · กดสั่ง: ติ๊ก=อนุมัติ / ไม่ติ๊ก=ไม่อนุมัติ (ผ่าน `buildOrderItems(...,useSelection=true)`) แล้ว `resetDraft()`+`syncOrderNow()` ให้ชิ้นที่เหลือ re-draft เป็น orderId ใหม่ (LINE/Discord ตัดชิ้นไม่ติ๊กออกให้เอง) · full-confirm (ติ๊กหมด) = เหมือนเดิมเป๊ะ
  - ℹ️ ผลข้างเคียงยอมรับได้: partial-confirm ทำชิ้นที่ไม่ติ๊กมีแถว "ไม่อนุมัติ" (orderId เก่า) + "รออนุมัติ" (orderId ใหม่) — pattern เดียวกับ remove-then-readd
  - ⚠️ ทดสอบครั้งก่อน (v3.35) มี draft ทดสอบหลุดขึ้น production: **orderId ORD1784616132995 / เบอร์ 0900000000 / "ร้านทดสอบ"** → ลบทิ้งในชีท order + Supabase roo_sales · v3.36/v3.37 stub backend แล้ว ไม่มีหลุดเพิ่ม
- ℹ️ A2HS ผ่านไลน์: iOS/LIFF เพิ่มหน้าจอตรงๆ ไม่ได้ · `openExternalBrowser=1` ใช้กับ LIFF ไม่ได้ → ต้อง `liff.openWindow({url,external:true})` (ผ่าน ensureLiff ก่อน) — ทดสอบได้เฉพาะในแอปไลน์จริง
- ⚠️ กลไกซ่อนแถบแปล: `.goog-te-banner-frame` (คลาสเก่า) ใช้ไม่ได้กับ widget รุ่นใหม่ — ต้องจับ `iframe.skiptranslate` + `body>.skiptranslate` + JS `_killGTChrome` (interval 500ms)
- **Backend .gs = v1.19 = DEPLOYED แล้ว** (ยืนยัน `/exec` เห็น `ver:v1.19-supa`) · v1.18/v1.19 = fix "Supabase เด้งสถานะ" ให้ `syncOrderIdToSupabase` **มิเรอร์ชีท 1:1** (delete orderId เดิม + insert ชุดจากชีท) + v1.19 sync/discord/line สรุปเฉพาะ "อนุมัติ"
  - อาการเดิม: ชีทถูก (ไม่อนุมัติ แล้วสั่งซ้ำ = แถวใหม่) แต่ **Supabase ไปแก้แถวเก่าเป็น "รออนุมัติ"** (ไม่ยอมขึ้นแถวใหม่)
  - เหตุ: เดิม upsert `on_conflict=rowkey` (rowkey=`orderId#เลขแถว`) — ต้องมี unique index; ถ้าไม่มี → 400 เงียบ · เลขแถวเลื่อน = rowkey เพี้ยน → ไปทับแถวผิด. เปลี่ยนเป็น delete+insert (ไม่พึ่ง index/rowkey) → ปลอดภัย
  - ⚠️ **ยก revert** patch เก่า (writeOrderToSheet freeze) ทิ้งแล้ว — ชีท append แถวใหม่ตอนสั่งซ้ำเหมือนเดิม (ถูกต้อง)
  - Deploy: วาง .gs → Save → จัดการการทำให้ใช้งานได้ → ✏️ (deployment เดิม) → เวอร์ชันใหม่ → Deploy · เช็ค `/exec` ต้องเห็น `ver:v1.18-supa`
  - 🧹 ล้าง/reconcile ของเดิมทั้งหมด (ครั้งเดียว): เลือกฟังก์ชัน **`resyncAllOrdersToSupabase`** แล้ว Run — มันจะ delete+insert ทุก orderId จากชีท → Supabase ตรงกับชีทเป๊ะ (แก้ ORD1784605151985 + ที่ค้างอื่นๆ ในทีเดียว)

---

## 💰 ราคา v3.42 — 2 กลไก (22/07/2026)

**กลไก B — ซื้อแพ็คคละครบลัง → ราคาแพ็ค S02** (ทุกลูกค้า **ยกเว้นร้านส่ง**)
- แพ็ค/ลัง = `QTY CS ÷ QTY PA` (คอลัมน์ Stocksync ใหม่ใน `PRODUCT_COLS`) · `packsPerCase(p)` (ppc=1 → ไม่นับ)
- จับกลุ่มด้วย **`CAT SIZE` + ppc เท่ากัน** (`caseGroupPacks`) — รวมแพ็คในกลุ่ม ≥ ppc → `caseDiscountPA()` คืน S02 PA
  - ⚠️ ฟริทซี "คิวบ์" กับ "ทวิน" เป็นคนละ `CAT SIZE` ในชีท → ไม่รวมกันอัตโนมัติ (ผู้ใช้ยืนยัน "จับ CAT SIZE เดียวกัน" · ถ้าอยากรวมต้องตั้ง CAT SIZE ให้เหมือนกันใน Stocksync)
- **นับเฉพาะที่ติ๊ก** (`isSel`) — untick → ราคาเด้งกลับ S03 (เหมือนโปร) · `itemUnitPrice` ใส่ส่วนลดเฉพาะ PA+ไม่ใช่ร้านส่ง+ติ๊ก
- **floor `ราคาขายกำหนด`**: `fixedPricePA(p)` อ่านโปร (`promoObjsFor`, `รูปแบบขาย`=PA, header จับ `/ราคาขาย/` เผื่อชื่อยาว) → ราคาไม่ต่ำกว่านี้ (หนองโพ 225: S02=46 แต่กำหนด 47 → คงที่ 47)
- **เตือนเฉพาะเมื่อ S02<S03** (ถ้าเท่ากัน=ไม่ลด ไม่เตือน กันลูกค้าวีน) · `computeNearCase` เตือนเมื่อ `rem%ppc > ppc/2` (เกินครึ่งลัง) · ป็อป `showNearPromoDialog(near,nearCase)` = 2 หัวข้อ (🎁 แถม / 📦 ครบลัง) ปุ่มล่างสุด
- ป้าย "📦 คละครบลัง" + ราคาเดิมขีดฆ่าในตะกร้า (`itemCaseDiscounted`) · ⚠️ **ห้ามโชว์ชื่อ Step (S00-S03) ให้ลูกค้าเห็น** (ผู้ใช้สั่ง)

**กลไก A — ราคาส่งพิเศษรายสินค้า** (ร้านส่ง) — ⏳ **โค้ดพร้อม รอ gid**
- ชีทใหม่แท็บในไฟล์ทะเบียน `18RSfuDd…` คอลัมน์: **เบอร์ | ชื่อร้าน | วิธีวัด | รายการ(คั่น ,) | Step** (วิธีวัด = ค่าเดียวกับ Purchase Actions ผ่าน `PROMO_FIELD`)
- คีย์ด้วย **เบอร์** (เบอร์เดียว=ราคาเดียวทุกชื่อร้าน) · ทุกแถวต้องมีเบอร์ (ไม่มี wildcard) · ชื่อร้าน=แค่กำกับ
- `specialPricePrefixFor(c,prod)`: เข้ากฎ→Step กฎ / ไม่เข้า→ค่ากลาง (Step เดิมของร้านจากชีท ร้านทำราคาพิเศษ) / ร้านปกติ→S03 · ใช้ใน `unitsFor`+`priceOf`
- **เปิดใช้:** ผู้ใช้สร้างแท็บ → ก็อป gid ใส่ `CFG.specialPriceGid` (ตอนนี้ `''`=ข้าม load ปลอดภัย)
- ชีท `ร้านทำราคาพิเศษ` (specialGid) เดิม **ไม่แตะ** (ตัวตน/ใบกำกับ + Step ค่ากลาง)

**perf:** เพิ่ม `PROD_BY_NAME` (Map ชื่อ→product) → `findProduct` O(1) (ใช้หนักในคละลัง)

---

## ✅ Supabase mirror = DEPLOYED & ทำงานแล้ว (20/07/2026)
- **.gs v1.17 deploy ขึ้น live แล้ว** (ยืนยันด้วย `/exec` → `ver:v1.17-supa, supaAll:true`) · ตะกร้า/ยืนยัน → เข้า roo_sales จริง (พิสูจน์แล้ว)
- 🪤 กับดักที่เสียเวลา 1 ชม.: Supabase Table Editor **มีหลายหน้า + เรียง id น้อย→มาก** → แถวใหม่อยู่หน้า 2 (ดูผิดแถวว่า "ไม่เข้า") → ใช้ Sort id desc / filter `วัน`
- 🪤 deploy .gs: ต้อง **แก้ deployment เดิม (URL ที่แอปเรียก) → เวอร์ชันใหม่** ไม่ใช่สร้าง deployment ใหม่ (URL ใหม่ แอปไม่เรียก)
- 🧪 มี test helper: `testSupabaseInsert` (คอลัมน์ไทย), `testMirrorDraft` (payload 24 คอลัมน์เหมือนจริง) · pushOrderToSupabase มี `Logger.log('[pushSupa POST]...')` ดู HTTP จริงใน Execution log
- ⏳ เหลือ (optional): STEP 4 SQL (roo_prune_old/preview) + `setupPruneTrigger` · `createOrderEditTrigger` · เชื่อม order picker อ่าน roo_sales/roo_special_sales
- 🧹 ลบแถวทดสอบ orderId ขึ้นต้น `TEST` ใน roo_sales

**(เดิม) Supabase mirror ทุกสถานะ + auto-prune** — `.gs v1.17` `var SUPA_ALL = true;`
- **ทำอะไร (เสร็จในโค้ด):**
  - draft ในตะกร้า (`syncOrder` สถานะ "รออนุมัติ") → เข้า Supabase ทันที (pushOrderToSupabase filter คลาย `!!st`)
  - กดยืนยัน → `syncOrderIdToSupabase(r.sh,null,orderId,table)` mirror ทั้งบิลจากชีท (ทุกสถานะ รวมของที่ลูกค้าลบ=ไม่อนุมัติ)
  - แอดมินแก้ชีท → `onOrderEdit` (รองรับทั้ง order + Order ร้านส่ง) → mirror ตาม · ตัด filter อนุมัติ-only ออกแล้ว
  - ร้านส่ง → `roo_special_sales`
  - **auto-prune** (`pruneSupabaseDaily` + `setupPruneTrigger()` 02:00): อนุมัติ/ไม่อนุมัติ=3เดือน · รออนุมัติ=5เดือน (ลบทีละวัน เทียบคอลัมน์ "วัน" yyyy-MM-dd, กันลบวันว่างด้วย gte.2000-01-01)
- **ผู้ใช้ต้องทำ (deploy):**
  - **STEP 1-3** — Supabase SQL Editor: รัน `_SUPABASE-SETUP.sql` (เพิ่มคอลัมน์ครบ 36 ใน roo_sales + สร้าง roo_special_sales LIKE + RLS anon-select)
  - **STEP 4 retention** — เลือก A) Apps Script `setupPruneTrigger()` (แนะนำ) *หรือ* B) pg_cron ใน SQL (คอมเมนต์ไว้ในไฟล์ .sql)
  - **STEP 5** — วาง .gs v1.17 → Save → `previewPruneCounts()` (ดูก่อนลบ) → `setupPruneTrigger()` → `createOrderEditTrigger()` (ถ้ายังไม่เคยตั้ง — ให้ onOrderEdit sync การแก้ชีท) → Deploy เวอร์ชันใหม่
  - ⚠️ ต้องมี `SUPABASE_KEY` (service_role) จริงใน .gs (ไม่ใช่ `PASTE_`)
- **STEP 6 (ผมทำหลัง deploy)** — อัปเดต dashboard Roo Orders อ่าน roo_special_sales + กรอง approve_status ให้ยอดไม่รวม "ไม่อนุมัติ/รออนุมัติ"

---

## 📂 ไฟล์ & ที่อยู่
| ที่ | คือ |
|---|---|
| `C:\Users\Lenovo\Downloads\All App Aom\` | **โฟลเดอร์ทำงานหลัก** (remote: rattana2555/rattana — เก็บ record) |
| └ `rattana-online-order.html` | ตัวแอปทั้งหมด (เวอร์ชันอยู่ใน `<title>` + `.ver` header) |
| └ `rattana-online-order-backend.gs` | Apps Script backend (token เป็น placeholder) |
| └ `_gs-patch-route-salesman.txt` | คู่มือแก้ .gs ทีละจุด (A/B/C/D) — งานค้างข้อ 2 |
| `C:\Users\Lenovo\Downloads\rattanaphaiboon-app\` | **Deploy repo** (remote: rattanaphaiboon/app, branch main → GitHub Pages) |
| `CLAUDE.md` | context โปรเจกต์ (Claude โหลดอัตโนมัติทุกเซสชัน) |

---

## 🚀 วิธี Deploy
**แอป (HTML)** — push ขึ้น Pages:
```
cp "All App Aom/rattana-online-order.html"  "rattanaphaiboon-app/rattana-online-order.html"
cd rattanaphaiboon-app && git pull --ff-only origin main
git add rattana-online-order.html && git commit -m "..." && git push origin main   # Pages ~1-2 นาที
```
**Backend (.gs)** — ทำมือใน script.google.com:
- วางโค้ด → Save → จัดการการทำให้ใช้งานได้ → ✏️ (แก้ deployment เดิม) → เวอร์ชันใหม่ → Deploy (URL เดิมคงอยู่)
- ⚠️ **repo .gs มี token = `PASTE_...` (placeholder)** — ห้าม commit token จริง; ผู้ใช้ใส่ token จริง (LINE_TOKEN/SUPABASE_KEY/DISCORD) เองในหน้าเว็บ

---

## 📊 สถานะเวอร์ชัน
| ส่วน | เวอร์ชัน | สถานะ |
|---|---|---|
| (ประวัติฟีเจอร์ v3.16-3.21) | v3.21 | 18/07 — ปุ่ม ❗ รายละเอียดสินค้า (เว็บ inline/มือถือใต้ราคา) · เตือนโปรใกล้ถึง ≥80% ของขั้นตอนกดสั่ง (computeNearPromos, ปรับที่ const NEAR) · รูปเลิกกระพริบ · จำนวน/ตะกร้า 50:50 · ปุ่ม −/+ แดงเข้ม#D64550/เขียวเข้ม#1F9D5B (ทั้งหน้าสั่ง+ตะกร้า) · เลือกหน่วย/สเต็ปราคา active=navy (มืด=ทอง) · สินค้าแนะนำพื้น navy+ขอบทอง+เงาการ์ด · คำอธิบาย=ปุ่มจิ๋ว ❗ ท้ายราคา→popup · โปร/วันหมดโปรโชว์เต็มข้างล่างก่อน step ราคา · **สินค้าแนะนำ back-nav stack (×/เพิ่มตะกร้า ถอยกลับหลายชั้น กันเสียโอกาสขาย)** · **ยืนยันก่อนลบสินค้าในตะกร้า (delConfirmModal)** |
| Production (live) | **v3.27** | ✅ deployed 20/07 — Price Override (สินค้าปรับราคาใช้ชีท gid 792656094) · การ์ดของแถมจัดใหม่ · **fix ชีท Promotion `Period`→`จบโปร`** · โชว์ช่วงโปร "เริ่มโปร ถึง จบโปร" · (สะสมจาก v3.22 ตะกร้า 50:50) |
| ไฟล์ในเครื่อง | **v3.27** | ✅ ตรงกับ production (frontend เสร็จ — ไม่มีของค้าง) |
| Backend .gs | **v1.16** | reminder ลืมยืนยัน 18:00 (ROO=วันจด / ร้านส่ง=ชื่อรูท) · Supabase `SUPA_ALL` switch (พักไว้=false) · จุด E/F · ⚠️ live ผู้ใช้ maintain เอง เทียบก่อน deploy |
| Backend .gs | v1.14 | ⏳ live มี A–E แล้ว · **จุด F (หมายเหตุ) รอ deploy** (โค้ดพร้อมในเครื่อง) |

---

## ✅ งานค้าง (TODO — เรียงความสำคัญ)
0. ~~หน้าสินค้า v3.07/v3.08~~ — ✅ เสร็จ+deploy แล้ว
1. ~~Backend patch ชื่อรูท/วันส่ง (จุด A/B/C/D ตาม `_gs-patch-route-salesman.txt`)~~ — ✅ **ขึ้น live แล้ว ใช้งานได้จริง** (16/07: ชีท order แถวใหม่มี ชื่อรูท=เสาร์ วันส่ง=อังคาร + รหัสเซลล์ ROW102)
2. ~~จุด E — sync "รูปแบบการจัดส่ง" ตอนอัปเดตแถวเดิม~~ — ✅ **ผู้ใช้ใส่บน live เสร็จ 17/07**
   - อาการ: ลูกค้าใส่ตะกร้าตอนยังเป็น "ส่งถึงร้านลูกค้า" (draft เขียนชีทไปแล้ว) → เปลี่ยนเป็น "รับสินค้าเองที่รัตนไพบูลย์" → กดยืนยัน → **Supabase/LINE/Discord ถูก แต่ชีทค้างค่าเก่า** (update-in-place ของ live ไม่แตะคอลัมน์นี้)
   - แก้: เพิ่ม 2 บรรทัดใน `writeOrderToSheet` ของ live (โค้ดอยู่ในไฟล์เครื่องแล้ว = บรรทัด 611 + 644, commit c3c65bb):
     - ใต้ `var qtyCol=... statusCol=col('สถานะอนุมัติ');` → `var deliverCol=col('รูปแบบการจัดส่ง');`
     - ใต้ `if (totalCol>=0) ... setValue(it.total || 0);` → `if (deliverCol>=0 && d.deliver) sh.getRange(ex.row, deliverCol+1).setValue(d.deliver);`
   - → Save + Deploy เวอร์ชันใหม่ · แล้วแก้แถวเก่าที่ผิดในชีทด้วยมือ (บิล ORD1784193887667 + ORD1784194091889 จริงๆ คือ รับเอง)
3. **จุด F — sync คอลัมน์ "หมายเหตุ" ตอนอัปเดตแถวเดิม** (.gs v1.14) ← **งานที่เหลือ**
   - อาการ: หมายเหตุ (เช่น "ไปรับ 11.30") ขึ้น Discord/LINE แต่**ไม่ลงคอลัมน์ R "หมายเหตุ"** ในชีท order — สาเหตุเดียวกับจุด E เป๊ะ (แถว draft ถูก append ตอน note ยังว่าง → confirm ใส่ note ก็ไปอัปเดตแถวเดิมแต่ข้ามคอลัมน์หมายเหตุ)
   - แก้ (โค้ดอยู่ในไฟล์เครื่องแล้ว): ใน `writeOrderToSheet`
     - ใต้ `var deliverCol=col('รูปแบบการจัดส่ง');` → เพิ่ม `var noteCol=col('หมายเหตุ');`
     - ใต้บรรทัด `if (deliverCol>=0 && d.deliver) ...setValue(d.deliver);` → เพิ่ม `if (noteCol>=0 && d.note) sh.getRange(ex.row, noteCol+1).setValue(d.note);`
   - → Save + Deploy เวอร์ชันใหม่
4. **เช็คชีท `ร้านทำราคาพิเศษ`** (gid 1471115272) ว่าเพิ่มหัวคอลัมน์ **Direct**(K) แล้วหรือยัง (ว่าง=ROO / ใส่ "D"=รหัสปกติ)

---

## 🪤 กับดัก/ข้อควรรู้ (เจอมาแล้ว)
- **screenshot tool ค้างบ่อย** → ยืนยันผลด้วย `preview_eval` (วัด getBoundingClientRect / อ่าน DOM) แทน
- **curl POST → Apps Script ใช้ไม่ได้** (411/redirect) → เทสต์ด้วย Python urllib
- **Customer CSV มีเซลล์ใหญ่** (คอลัมน์รูป base64) → `csv.field_size_limit(10**7)` ก่อนอ่าน
- **Data Center** (gid 467187215) map ชื่อเซลล์→รหัส: คอลัมน์ `Sale No ROO`/`SLMN_CODE`/`SLMN_NAME` · รหัส ROO = **ขึ้นต้น "RO" เท่านั้น** (ROW/ROH) — RPBC/GP/GM/TLW ไม่ใช่ · **สลับตัวอักษรตรงๆไม่ได้** (GP01→ROW202, TLW103→ROW109) ต้อง lookup
- **Customer sheet:** ชื่อรูท=คอลัมน์ 12, วันส่ง=คอลัมน์ 16, เซลล์ผู้ดูแล=14, รหัส บีพลัส=2, WH=11 (นับจาก 1)
- **localStorage เต็ม** (แชร์ origin rattanaphaiboon.github.io กับแอปอื่น 60+ ตัว) → ใช้ `lsSet()` กัน QuotaExceeded
- **gviz CSV มั่วบางชีท** → ใช้ `export?format=csv&gid=` (`fetchCsvExport`)
- deploy .gs: **Save ไม่พอ ต้อง "เวอร์ชันใหม่"** · access = "ทุกคน (Anyone)"
- คุยกับผู้ใช้เป็น **ภาษาไทย** · ทำตาม skill `anthropic-skills:rattana-app-builder` (navy #0d1b3e / gold #c9a84c)

---

## ⚠️ บทเรียนเรื่อง fork (สำคัญ — กันงงซ้ำ)
- **fork = สำเนา "แชท" เพื่อลองแยกทาง แต่แชร์ "ไฟล์ในเครื่อง" ชุดเดียวกัน**
- ที่ผ่านมามี 2 เซสชัน (Roo Now + Roo Now fork) แก้ไฟล์เดียวกันชนกัน → เกิด v3.06 deployed จาก fork + v3.07 ค้างในเครื่อง งงกันหมด
- **ต่อไปใช้เซสชันเดียวพอ** — "ไฟล์ในเครื่อง" คือ source of truth เสมอ (งานโค้ดไม่ได้หายไปกับ fork เพราะอยู่ในไฟล์/GitHub อยู่แล้ว)
