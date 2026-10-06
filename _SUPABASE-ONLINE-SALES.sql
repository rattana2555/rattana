-- ═══════════════════════════════════════════════════════════════════════
-- online_sales — ออเดอร์ออนไลน์ (Shopee / TikTok / Amaze / Thai Mart) สำหรับ Pre-order Picker (v5.02 · 06/10/2026)
-- ต้นทาง = แท็บ "<ช่องทาง> imp" ในชีทวางข้อมูล 1XZWxsMr… → Picker กด 🔄 โหลด + ส่งเข้า Supabase
-- รันครั้งเดียวใน Supabase → SQL Editor → New query → วางทั้งไฟล์ → Run · รันซ้ำได้ ไม่พัง
-- ═══════════════════════════════════════════════════════════════════════

-- 1) โครงเดียวกับ roo_sales ทุกคอลัมน์ → Picker อ่านด้วยตัวอ่าน ROO เดิม
create table if not exists public.online_sales
  (like public.roo_sales including all);

-- 2) คอลัมน์เพิ่มเฉพาะออนไลน์
alter table public.online_sales
  add column if not exists "ช่องทาง"            text,   -- Shopee / TikTok / Amaze (Makro) / Thai Mart
  add column if not exists "เลขออเดอร์"          text,   -- เลขคำสั่งซื้อของ platform
  add column if not exists "ชื่อสินค้า platform"   text,
  add column if not exists "ตัวเลือก platform"    text,
  add column if not exists "เลขที่เอกสารชีท"      text,   -- เลข BO01… ที่ชีทออกไว้ (อ้างอิงเท่านั้น · Picker ออกเลขเอง)
  add column if not exists "ผู้นำเข้า"            text;

-- 3) กันนำเข้าซ้ำ — lineId = ONL-<ช่องทาง>-<เลขออเดอร์>-<บาร์>-<ลำดับ>
create unique index if not exists online_sales_lineid_uq on public.online_sales ("lineId");
create index if not exists online_sales_billid_ix on public.online_sales ("billId");
create index if not exists online_sales_wan_ix    on public.online_sales ("วัน");

-- 4) สิทธิ์ anon (แอป Picker ใช้ anon key เหมือนตาราง ROO) — อ่าน · เพิ่ม · แก้ (มาร์คจัดแล้ว) · ไม่ให้ลบ
alter table public.online_sales enable row level security;
drop policy if exists online_sales_sel on public.online_sales;
drop policy if exists online_sales_ins on public.online_sales;
drop policy if exists online_sales_upd on public.online_sales;
create policy online_sales_sel on public.online_sales for select to anon using (true);
create policy online_sales_ins on public.online_sales for insert to anon with check (true);
create policy online_sales_upd on public.online_sales for update to anon using (true) with check (true);
grant select, insert, update on public.online_sales to anon;

-- 5) ตรวจผล (ควรได้ 0 แถว ไม่ error)
select count(*) as rows_now from public.online_sales;
