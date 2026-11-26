-- =====================================================================
--  sales_order_json — ออเดอร์ "1 แถว = 1 ใบ × 1 กลุ่มสถานะ · รายการสินค้ารวมในช่อง รายการ (JSON)"
--  v1.2 · 26/11/2026 · สเปค = All App Aom/_PROMPT-order-json-rows.md
--  ⚠️ รันในโปรเจกต์ Supabase **Sales App (bdshnnnlyptbmogmdgnn — โปรเจกต์ที่มี sales_orders)** · SQL Editor → วางทั้งไฟล์ → Run · รันซ้ำได้ (ลบตารางนี้แล้วสร้างใหม่ทุกครั้ง → ต้องรันไฟล์ข้อมูลใหม่ด้วย) · ไม่แตะตารางเดิมของแอป
--  คอลัมน์ = หัวชีท Order ของ Sales App (49 คอลัมน์) ครบทุกตัว ลำดับเดิม (คอลัมน์สินค้าเก็บไว้แต่ว่าง) + กลุ่ม / รายการ / จำนวนรายการ / ส่วน
-- =====================================================================
-- ⚠️ ลบตารางทดสอบรุ่นก่อน (ถ้ามี) แล้วสร้างใหม่ — ตารางนี้มีแต่ข้อมูลทดลอง ยังไม่มีระบบไหนเขียน/อ่านจริง
--    (รุ่น v1.0/v1.1 ไม่มีคอลัมน์ "กลุ่ม" → create table if not exists จะข้าม แล้วพังที่ create index)
drop table if exists public.sales_order_json;
create table public.sales_order_json (
  id bigint generated always as identity primary key,
  "วัน" text,
  "เวลา" text,
  "email" text,
  "ชื่อ-สกุล" text,
  "รหัสเซลล์" text,
  "คลัง" text,
  "ชื่อร้าน" text,
  "รหัสร้าน" text,
  "รูปแบบ" text,   -- ว่างเสมอ (ค่าอยู่ในช่อง รายการ)
  "Barcode" text,   -- ว่างเสมอ (ค่าอยู่ในช่อง รายการ)
  "ชื่อสินค้า" text,   -- ว่างเสมอ (ค่าอยู่ในช่อง รายการ)
  "ยกเลิก" text,
  "จำนวน" text,   -- ว่างเสมอ (ค่าอยู่ในช่อง รายการ)
  "หน่วย" text,   -- ว่างเสมอ (ค่าอยู่ในช่อง รายการ)
  "ราคา" text,   -- ว่างเสมอ (ค่าอยู่ในช่อง รายการ)
  "ยอดเงินรวม" numeric,   -- ยอดรวมของแถวนี้
  "orderId" text,
  "หมายเหตุ" text,
  "คลังส่ง" text,
  "วันกำหนดส่ง" text,
  "สถานะอนุมัติ" text,
  "ผู้อนุมัติ" text,   -- ว่างเสมอ (ค่าอยู่ในช่อง รายการ)
  "เวลาอนุมัติ" text,   -- ว่างเสมอ (ค่าอยู่ในช่อง รายการ)
  "เหตุผลที่ขอ" text,   -- ว่างเสมอ (ค่าอยู่ในช่อง รายการ)
  "ส่วนต่างราคา" text,   -- ว่างเสมอ (ค่าอยู่ในช่อง รายการ)
  "ราคาแนะนำ" text,   -- ว่างเสมอ (ค่าอยู่ในช่อง รายการ)
  "ราคาขอขาย" text,   -- ว่างเสมอ (ค่าอยู่ในช่อง รายการ)
  "โปรที่ใช้" text,   -- ว่างเสมอ (ค่าอยู่ในช่อง รายการ)
  "lineId" text,   -- ว่างเสมอ (ค่าอยู่ในช่อง รายการ)
  "ข้อมูลไม่ครบ" text,   -- ว่างเสมอ (ค่าอยู่ในช่อง รายการ)
  "billId" text,
  "สถานะจัด" text,
  "แอดมินจัด" text,
  "วันสั่งจัด" text,
  "เวลาสั่งจัด" text,
  "ที่มา" text,   -- ว่างเสมอ (ค่าอยู่ในช่อง รายการ)
  "โฟกัส" text,   -- ว่างเสมอ (ค่าอยู่ในช่อง รายการ)
  "เวลายกเลิก" text,   -- ว่างเสมอ (ค่าอยู่ในช่อง รายการ)
  "อยู่ในคำแนะนำ" text,   -- ว่างเสมอ (ค่าอยู่ในช่อง รายการ)
  "น้ำหนัก(กก.)" text,   -- ว่างเสมอ (ค่าอยู่ในช่อง รายการ)
  "คาดไม่ได้ของ" text,   -- ว่างเสมอ (ค่าอยู่ในช่อง รายการ)
  "สต็อกคลังส่ง(EA)" text,   -- ว่างเสมอ (ค่าอยู่ในช่อง รายการ)
  "แนะนำ-เด้ง" text,   -- ว่างเสมอ (ค่าอยู่ในช่อง รายการ)
  "คลังส่ง-ที่มา" text,
  "ขายเชื่อ-reqId" text,
  "ขายเชื่อ-อนุมัติโดย" text,
  "เกินสถิติ" text,   -- ว่างเสมอ (ค่าอยู่ในช่อง รายการ)
  "ได้แถม" text,   -- ว่างเสมอ (ค่าอยู่ในช่อง รายการ)
  "แถมเพราะซื้อ" text,   -- ว่างเสมอ (ค่าอยู่ในช่อง รายการ)
  "กลุ่ม" text not null,                        -- ดึงได้ | ติดทั้งใบ | ขออนุมัติราคา | รออนุมัติ | ไม่อนุมัติ | ยกเลิก  (Picker อ่านแค่ ดึงได้)
  "รายการ" jsonb not null default '[]'::jsonb,  -- รายการสินค้า (คีย์ = ชื่อหัวคอลัมน์เดิม) · ≤ 80 รายการ/แถว
  "จำนวนรายการ" int,
  "ส่วน" text not null default '1/1',           -- แถวที่เท่าไหร่ / ใบนี้มีกี่แถวทั้งหมด (เช่น 1/3 2/3 3/3) · ≤80 รายการ/แถว
  row_key text not null unique,                 -- ใบ|orderId|รหัสร้าน|กลุ่ม|สถานะอนุมัติ|สถานะจัด|ชิ้น
  updated_at timestamptz not null default now()
);
create index if not exists sales_order_json_group_idx on public.sales_order_json ("กลุ่ม", "วัน");
create index if not exists sales_order_json_bill_idx  on public.sales_order_json ("billId");
create index if not exists sales_order_json_order_idx on public.sales_order_json ("orderId");

-- 🔐 ตารางใหม่หลัง 30/10/2026 ต้อง grant เอง
grant select on public.sales_order_json to anon;
grant select, insert, update, delete on public.sales_order_json to authenticated;
alter table public.sales_order_json enable row level security;
drop policy if exists sales_order_json_anon_select on public.sales_order_json;
create policy sales_order_json_anon_select on public.sales_order_json for select to anon using (true);
drop policy if exists sales_order_json_auth_select on public.sales_order_json;
create policy sales_order_json_auth_select on public.sales_order_json for select to authenticated using (true);
