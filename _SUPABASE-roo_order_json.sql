-- =====================================================================
--  roo_order_json — ออเดอร์แบบรวมแถว: รายการขายที่อนุมัติแล้ว รวมในช่อง รายการ (JSON) · ของแถม/รออนุมัติ/ไม่อนุมัติ/ยกเลิก = แถวละ 1 รายการ
--  v1.4 · 26/11/2026 · สเปค = All App Aom/_PROMPT-order-json-rows.md
--  ⚠️ รันในโปรเจกต์ Supabase **ROO (ncmgqigufxmlgiqfisdf)** · SQL Editor → วางทั้งไฟล์ → Run · รันซ้ำได้ (ลบตารางนี้แล้วสร้างใหม่ทุกครั้ง → ต้องรันไฟล์ข้อมูลใหม่ด้วย) · ไม่แตะตารางเดิมของแอป
--  คอลัมน์ = หัวชีท ROO (แท็บ order / Order ร้านส่ง) + คอลัมน์ แท็บ ครบทุกตัว ลำดับเดิม + รายการ / จำนวนรายการ / ส่วน
-- =====================================================================
-- ⚠️ ลบตารางทดสอบรุ่นก่อน (ถ้ามี) แล้วสร้างใหม่ — ตารางนี้มีแต่ข้อมูลทดลอง ยังไม่มีระบบไหนเขียน/อ่านจริง
--    (โครงตารางเปลี่ยนจากรุ่นก่อน → ต้องสร้างใหม่ · ข้อมูลเดิมในตารางนี้หายหมด ต้องนำเข้าใหม่)
drop table if exists public.roo_order_json;
create table public.roo_order_json (
  id bigint generated always as identity primary key,
  "แท็บ" text,
  "วัน" text,
  "เวลา" text,
  "email" text,
  "ชื่อ-สกุล" text,
  "รหัสเซลล์" text,
  "คลัง" text,
  "ชื่อร้าน" text,
  "รหัสร้าน" text,
  "รูปแบบ" text,   -- แถวเดี่ยว (1 รายการ) มีค่า · แถวรวมว่าง (ค่าอยู่ในช่อง รายการ)
  "Barcode" text,   -- แถวเดี่ยว (1 รายการ) มีค่า · แถวรวมว่าง (ค่าอยู่ในช่อง รายการ)
  "ชื่อสินค้า" text,   -- แถวเดี่ยว (1 รายการ) มีค่า · แถวรวมว่าง (ค่าอยู่ในช่อง รายการ)
  "ยกเลิก" text,
  "จำนวน" text,   -- แถวเดี่ยว (1 รายการ) มีค่า · แถวรวมว่าง (ค่าอยู่ในช่อง รายการ)
  "หน่วย" text,   -- แถวเดี่ยว (1 รายการ) มีค่า · แถวรวมว่าง (ค่าอยู่ในช่อง รายการ)
  "ราคา" text,   -- แถวเดี่ยว (1 รายการ) มีค่า · แถวรวมว่าง (ค่าอยู่ในช่อง รายการ)
  "ยอดเงินรวม" numeric,   -- ยอดรวมของแถวนี้
  "orderId" text,
  "หมายเหตุ" text,
  "คลังส่ง" text,
  "วันกำหนดส่ง" text,
  "สถานะอนุมัติ" text,
  "ผู้อนุมัติ" text,   -- แถวเดี่ยว (1 รายการ) มีค่า · แถวรวมว่าง (ค่าอยู่ในช่อง รายการ)
  "เวลาอนุมัติ" text,   -- แถวเดี่ยว (1 รายการ) มีค่า · แถวรวมว่าง (ค่าอยู่ในช่อง รายการ)
  "เหตุผลที่ขอ" text,   -- แถวเดี่ยว (1 รายการ) มีค่า · แถวรวมว่าง (ค่าอยู่ในช่อง รายการ)
  "ส่วนต่างราคา" text,   -- แถวเดี่ยว (1 รายการ) มีค่า · แถวรวมว่าง (ค่าอยู่ในช่อง รายการ)
  "ราคาแนะนำ" text,   -- แถวเดี่ยว (1 รายการ) มีค่า · แถวรวมว่าง (ค่าอยู่ในช่อง รายการ)
  "ราคาขอขาย" text,   -- แถวเดี่ยว (1 รายการ) มีค่า · แถวรวมว่าง (ค่าอยู่ในช่อง รายการ)
  "โปรที่ใช้" text,   -- แถวเดี่ยว (1 รายการ) มีค่า · แถวรวมว่าง (ค่าอยู่ในช่อง รายการ)
  "lineId" text,   -- แถวเดี่ยว (1 รายการ) มีค่า · แถวรวมว่าง (ค่าอยู่ในช่อง รายการ)
  "ข้อมูลไม่ครบ" text,   -- แถวเดี่ยว (1 รายการ) มีค่า · แถวรวมว่าง (ค่าอยู่ในช่อง รายการ)
  "billId" text,
  "สถานะจัด" text,
  "แอดมินจัด" text,
  "วันสั่งจัด" text,
  "เวลาสั่งจัด" text,
  "รูปแบบการจัดส่ง" text,
  "แยกบิล" text,
  "รายการ" jsonb not null default '[]'::jsonb,  -- รายการสินค้า (คีย์ = ชื่อหัวคอลัมน์เดิม) · ≤ 80 รายการ/แถว
  "จำนวนรายการ" int,
  "ส่วน" text not null default '1/1',           -- แถวที่เท่าไหร่ / ใบนี้มีกี่แถวทั้งหมด (เช่น 1/3 2/3 3/3) · ≤80 รายการ/แถว
  row_key text not null unique,                 -- แท็บ|ใบ|orderId|รหัสร้าน|สถานะอนุมัติ|สถานะจัด|lineId(แถวเดี่ยว)|ชิ้น
  updated_at timestamptz not null default now()
);
create index if not exists roo_order_json_day_idx   on public.roo_order_json ("วัน");
create index if not exists roo_order_json_bill_idx  on public.roo_order_json ("billId");
create index if not exists roo_order_json_order_idx on public.roo_order_json ("orderId");

-- 🔐 ตารางใหม่หลัง 30/10/2026 ต้อง grant เอง
grant select on public.roo_order_json to anon;
grant select, insert, update, delete on public.roo_order_json to authenticated;
alter table public.roo_order_json enable row level security;
drop policy if exists roo_order_json_anon_select on public.roo_order_json;
create policy roo_order_json_anon_select on public.roo_order_json for select to anon using (true);
drop policy if exists roo_order_json_auth_select on public.roo_order_json;
create policy roo_order_json_auth_select on public.roo_order_json for select to authenticated using (true);
