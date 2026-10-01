-- ═══════════════════════════════════════════════════════════════════════
-- smr_sales — บรรทัดใบขอเบิก SMR สำหรับ Pre-order Picker (แผน B · 01/10/2026)
-- รันครั้งเดียวใน Supabase → SQL Editor → New query → วางทั้งไฟล์ → Run
-- รันซ้ำได้ ไม่พัง (if not exists ทุกบรรทัด)
-- ═══════════════════════════════════════════════════════════════════════

-- 1) โครงเดียวกับ roo_sales ทุกคอลัมน์ (วิธีเดียวกับตอนสร้าง roo_special_sales)
--    → Picker อ่านด้วยตัวอ่าน ROO เดิมได้เลย · id ได้ลำดับเลขของตัวเอง
create table if not exists public.smr_sales
  (like public.roo_sales including all);

-- 2) คอลัมน์เพิ่มเฉพาะ SMR — ไว้ตรวจกับ WMS_barcode_SMR (ชื่อสินค้า + บาร์โค้ด)
alter table public.smr_sales
  add column if not exists "รหัสสินค้า SMR"   text,   -- itemCode ฝั่ง SMR
  add column if not exists "ชื่อสินค้า SMR"    text,   -- ชื่อตามใบขอเบิก
  add column if not exists "เลขที่ขอเบิก"      text,   -- IR…
  add column if not exists "สาขา SMR"         text,   -- รหัสสาขา (10003 …)
  add column if not exists "บาร์ WMS"         text,   -- บาร์โค้ดทั้งหมดของ itemCode นี้ใน WMS_barcode_SMR (คั่น ,)
  add column if not exists "ชื่อ WMS"         text,   -- itemDescTh ใน WMS_barcode_SMR
  add column if not exists "ผลตรวจ WMS"       text,   -- ตรง / บาร์ไม่ตรง WMS / ไม่มีใน WMS / จับคู่มือ / จับคู่ไม่ได้
  add column if not exists "ผู้นำเข้า"         text;

-- 3) กันนำเข้าซ้ำ — lineId = billId-เลขขอเบิก-รหัสสินค้าSMR (กดส่งซ้ำ = ข้ามแถวเดิม)
create unique index if not exists smr_sales_lineid_uq on public.smr_sales ("lineId");
create index if not exists smr_sales_billid_ix on public.smr_sales ("billId");
create index if not exists smr_sales_wan_ix    on public.smr_sales ("วัน");

-- 4) สิทธิ์ anon (แอป Picker ใช้ anon key เหมือนตาราง ROO)
--    อ่าน · เพิ่มแถว (นำเข้า) · แก้ (มาร์คจัดแล้ว/คืนสถานะ) — ไม่ให้ลบ
alter table public.smr_sales enable row level security;
drop policy if exists smr_sales_sel on public.smr_sales;
drop policy if exists smr_sales_ins on public.smr_sales;
drop policy if exists smr_sales_upd on public.smr_sales;
create policy smr_sales_sel on public.smr_sales for select to anon using (true);
create policy smr_sales_ins on public.smr_sales for insert to anon with check (true);
create policy smr_sales_upd on public.smr_sales for update to anon using (true) with check (true);
grant select, insert, update on public.smr_sales to anon;

-- 5) ตรวจผล (ควรได้ 0 แถว ไม่ error)
select count(*) as rows_now from public.smr_sales;
