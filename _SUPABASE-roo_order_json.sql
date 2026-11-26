-- =====================================================================
--  roo_order_json — ออเดอร์แบบ "1 แถว = 1 บิล × 1 สถานะ · รายการสินค้ารวมในช่อง รายการ (JSON)"
--  v1.0 · 26/11/2026 · สเปคเต็ม = All App Aom/_PROMPT-order-json-rows.md
--
--  ⚠️ รันในโปรเจกต์ Supabase **ROO (ncmgqigufxmlgiqfisdf)**
--  วิธีใช้: Supabase → SQL Editor → วางทั้งไฟล์ → Run · รันซ้ำได้ · ไม่แตะตารางเดิมเลย
--  คอลัมน์ = หัวคอลัมน์เดิมของ แท็บ order / Order ร้านส่ง ของชีท ROO ครบทุกตัว ลำดับเดิม + ต่อท้าย รายการ / จำนวนรายการ / ส่วน
-- =====================================================================
create table if not exists public.roo_order_json (
  id bigint generated always as identity primary key,
  "แท็บ" text not null,   -- order | Order ร้านส่ง (แท็บต้นทางเดิม)
  "วัน" text,
  "เวลา" text,
  "email" text,
  "ชื่อ-สกุล" text,
  "รหัสเซลล์" text,
  "คลัง" text,
  "ชื่อร้าน" text,
  "รหัสร้าน" text,
  "รูปแบบ" text, -- ว่างเสมอ (อยู่ในช่อง รายการ)
  "Barcode" text, -- ว่างเสมอ (อยู่ในช่อง รายการ)
  "ชื่อสินค้า" text, -- ว่างเสมอ (อยู่ในช่อง รายการ)
  "ยกเลิก" text,
  "จำนวน" numeric, -- ว่างเสมอ (อยู่ในช่อง รายการ)
  "หน่วย" text, -- ว่างเสมอ (อยู่ในช่อง รายการ)
  "ราคา" numeric, -- ว่างเสมอ (อยู่ในช่อง รายการ)
  "ยอดเงินรวม" numeric, -- รวมยอดของแถวนี้
  "orderId" text,
  "หมายเหตุ" text,
  "คลังส่ง" text,
  "วันกำหนดส่ง" text,
  "สถานะอนุมัติ" text,
  "ผู้อนุมัติ" text, -- ว่างเสมอ (อยู่ในช่อง รายการ)
  "เวลาอนุมัติ" text, -- ว่างเสมอ (อยู่ในช่อง รายการ)
  "เหตุผลที่ขอ" text, -- ว่างเสมอ (อยู่ในช่อง รายการ)
  "ส่วนต่างราคา" numeric, -- ว่างเสมอ (อยู่ในช่อง รายการ)
  "ราคาแนะนำ" numeric, -- ว่างเสมอ (อยู่ในช่อง รายการ)
  "ราคาขอขาย" numeric, -- ว่างเสมอ (อยู่ในช่อง รายการ)
  "โปรที่ใช้" text, -- ว่างเสมอ (อยู่ในช่อง รายการ)
  "lineId" text, -- ว่างเสมอ (อยู่ในช่อง รายการ)
  "ข้อมูลไม่ครบ" text, -- ว่างเสมอ (อยู่ในช่อง รายการ)
  "billId" text,
  "สถานะจัด" text,
  "แอดมินจัด" text,
  "วันสั่งจัด" text,
  "เวลาสั่งจัด" text,
  "รูปแบบการจัดส่ง" text,
  "ชื่อรูท" text,
  "วันส่ง" text,
  "ที่มา" text, -- ว่างเสมอ (อยู่ในช่อง รายการ)
  "แยกบิล" text,
  "รายการ" jsonb not null default '[]'::jsonb,   -- รายการสินค้าของแถวนี้ (คีย์ = ชื่อหัวคอลัมน์เดิม)
  "จำนวนรายการ" int,
  "ส่วน" text not null default '1/1',            -- บิลใหญ่เกินช่องชีทถึงแบ่ง (Supabase ปกติ 1/1)
  row_key text not null unique,                  -- แท็บ|billId|รหัสร้าน|สถานะอนุมัติ|ยกเลิก|ส่วน
  updated_at timestamptz not null default now()
);
create index if not exists roo_order_json_order_idx on public.roo_order_json ("orderId");
create index if not exists roo_order_json_bill_idx  on public.roo_order_json ("billId");

-- 🔐 ตารางใหม่หลัง 30/10/2026 ต้อง grant เอง
grant select on public.roo_order_json to anon;
grant select, insert, update, delete on public.roo_order_json to authenticated;
alter table public.roo_order_json enable row level security;
drop policy if exists roo_order_json_anon_select on public.roo_order_json;
create policy roo_order_json_anon_select on public.roo_order_json for select to anon using (true);
drop policy if exists roo_order_json_auth_select on public.roo_order_json;
create policy roo_order_json_auth_select on public.roo_order_json for select to authenticated using (true);

-- =====================================================================
--  เติมย้อนหลัง 5 วันจาก roo_sales + roo_special_sales (อ่านอย่างเดียว · ทุกสถานะ)
--  ⚠️ roo_sales ไม่มี ชื่อรูท/วันส่ง/ที่มา → ว่าง · ของจริงจากหลังบ้านจะมีครบ
-- =====================================================================
with src as (
  select 'order'::text as tab, s."วัน", s."เวลา", s."email", s."ชื่อ-สกุล", s."รหัสเซลล์", s."คลัง", s."ชื่อร้าน", s."รหัสร้าน", s."รูปแบบ", s."Barcode", s."ชื่อสินค้า", s."ยกเลิก", s."จำนวน", s."หน่วย", s."ราคา", s."ยอดเงินรวม", s."orderId", s."หมายเหตุ", s."คลังส่ง", s."วันกำหนดส่ง", s."สถานะอนุมัติ", s."ผู้อนุมัติ", s."เวลาอนุมัติ", s."เหตุผลที่ขอ", s."ส่วนต่างราคา", s."ราคาแนะนำ", s."ราคาขอขาย", s."โปรที่ใช้", s."lineId", s."ข้อมูลไม่ครบ", s."billId", s."สถานะจัด", s."แอดมินจัด", s."วันสั่งจัด", s."เวลาสั่งจัด", s."รูปแบบการจัดส่ง", s."แยกบิล" from public.roo_sales s where s."วัน"::date >= (now() at time zone 'Asia/Bangkok')::date - 4
  union all
  select 'Order ร้านส่ง'::text, s."วัน", s."เวลา", s."email", s."ชื่อ-สกุล", s."รหัสเซลล์", s."คลัง", s."ชื่อร้าน", s."รหัสร้าน", s."รูปแบบ", s."Barcode", s."ชื่อสินค้า", s."ยกเลิก", s."จำนวน", s."หน่วย", s."ราคา", s."ยอดเงินรวม", s."orderId", s."หมายเหตุ", s."คลังส่ง", s."วันกำหนดส่ง", s."สถานะอนุมัติ", s."ผู้อนุมัติ", s."เวลาอนุมัติ", s."เหตุผลที่ขอ", s."ส่วนต่างราคา", s."ราคาแนะนำ", s."ราคาขอขาย", s."โปรที่ใช้", s."lineId", s."ข้อมูลไม่ครบ", s."billId", s."สถานะจัด", s."แอดมินจัด", s."วันสั่งจัด", s."เวลาสั่งจัด", s."รูปแบบการจัดส่ง", s."แยกบิล" from public.roo_special_sales s where s."วัน"::date >= (now() at time zone 'Asia/Bangkok')::date - 4
), g as (
  select tab,
         coalesce(nullif("billId",''), "orderId") as bk,
         coalesce("รหัสร้าน",'') as sk,
         coalesce("สถานะอนุมัติ",'') as st,
         case when coalesce("ยกเลิก",'') <> '' then 'ยกเลิก' else '' end as cx,
         (array_agg("วัน"::text order by "lineId"))[1] as "วัน",
         (array_agg("เวลา"::text order by "lineId"))[1] as "เวลา",
         (array_agg("email"::text order by "lineId"))[1] as "email",
         (array_agg("ชื่อ-สกุล"::text order by "lineId"))[1] as "ชื่อ-สกุล",
         (array_agg("รหัสเซลล์"::text order by "lineId"))[1] as "รหัสเซลล์",
         (array_agg("คลัง"::text order by "lineId"))[1] as "คลัง",
         (array_agg("ชื่อร้าน"::text order by "lineId"))[1] as "ชื่อร้าน",
         (array_agg("รหัสร้าน"::text order by "lineId"))[1] as "รหัสร้าน",
         null as "รูปแบบ",
         null as "Barcode",
         null as "ชื่อสินค้า",
         (array_agg("ยกเลิก"::text order by "lineId"))[1] as "ยกเลิก",
         null as "จำนวน",
         null as "หน่วย",
         null as "ราคา",
         sum(coalesce("ยอดเงินรวม",0)) as "ยอดเงินรวม",
         (array_agg("orderId"::text order by "lineId"))[1] as "orderId",
         (array_agg("หมายเหตุ"::text order by "lineId"))[1] as "หมายเหตุ",
         (array_agg("คลังส่ง"::text order by "lineId"))[1] as "คลังส่ง",
         (array_agg("วันกำหนดส่ง"::text order by "lineId"))[1] as "วันกำหนดส่ง",
         (array_agg("สถานะอนุมัติ"::text order by "lineId"))[1] as "สถานะอนุมัติ",
         null as "ผู้อนุมัติ",
         null as "เวลาอนุมัติ",
         null as "เหตุผลที่ขอ",
         null as "ส่วนต่างราคา",
         null as "ราคาแนะนำ",
         null as "ราคาขอขาย",
         null as "โปรที่ใช้",
         null as "lineId",
         null as "ข้อมูลไม่ครบ",
         (array_agg("billId"::text order by "lineId"))[1] as "billId",
         (array_agg("สถานะจัด"::text order by "lineId"))[1] as "สถานะจัด",
         (array_agg("แอดมินจัด"::text order by "lineId"))[1] as "แอดมินจัด",
         (array_agg("วันสั่งจัด"::text order by "lineId"))[1] as "วันสั่งจัด",
         (array_agg("เวลาสั่งจัด"::text order by "lineId"))[1] as "เวลาสั่งจัด",
         (array_agg("รูปแบบการจัดส่ง"::text order by "lineId"))[1] as "รูปแบบการจัดส่ง",
         null as "ชื่อรูท",
         null as "วันส่ง",
         null as "ที่มา",
         (array_agg("แยกบิล"::text order by "lineId"))[1] as "แยกบิล",
         jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
           'รูปแบบ', nullif("รูปแบบ"::text, ''),
           'Barcode', nullif("Barcode"::text, ''),
           'ชื่อสินค้า', nullif("ชื่อสินค้า"::text, ''),
           'จำนวน', "จำนวน",
           'หน่วย', nullif("หน่วย"::text, ''),
           'ราคา', "ราคา",
           'ยอดเงินรวม', "ยอดเงินรวม",
           'ผู้อนุมัติ', nullif("ผู้อนุมัติ"::text, ''),
           'เวลาอนุมัติ', nullif("เวลาอนุมัติ"::text, ''),
           'เหตุผลที่ขอ', nullif("เหตุผลที่ขอ"::text, ''),
           'ส่วนต่างราคา', "ส่วนต่างราคา",
           'ราคาแนะนำ', "ราคาแนะนำ",
           'ราคาขอขาย', "ราคาขอขาย",
           'โปรที่ใช้', nullif("โปรที่ใช้"::text, ''),
           'lineId', nullif("lineId"::text, ''),
           'ข้อมูลไม่ครบ', nullif("ข้อมูลไม่ครบ"::text, '')
         )) order by "lineId") as items,
         count(*)::int as n
  from src group by 1,2,3,4,5
)
insert into public.roo_order_json ("แท็บ", "วัน", "เวลา", "email", "ชื่อ-สกุล", "รหัสเซลล์", "คลัง", "ชื่อร้าน", "รหัสร้าน", "รูปแบบ", "Barcode", "ชื่อสินค้า", "ยกเลิก", "จำนวน", "หน่วย", "ราคา", "ยอดเงินรวม", "orderId", "หมายเหตุ", "คลังส่ง", "วันกำหนดส่ง", "สถานะอนุมัติ", "ผู้อนุมัติ", "เวลาอนุมัติ", "เหตุผลที่ขอ", "ส่วนต่างราคา", "ราคาแนะนำ", "ราคาขอขาย", "โปรที่ใช้", "lineId", "ข้อมูลไม่ครบ", "billId", "สถานะจัด", "แอดมินจัด", "วันสั่งจัด", "เวลาสั่งจัด", "รูปแบบการจัดส่ง", "ชื่อรูท", "วันส่ง", "ที่มา", "แยกบิล", "รายการ", "จำนวนรายการ", "ส่วน", row_key)
select tab, "วัน", "เวลา", "email", "ชื่อ-สกุล", "รหัสเซลล์", "คลัง", "ชื่อร้าน", "รหัสร้าน", "รูปแบบ", "Barcode", "ชื่อสินค้า", "ยกเลิก", "จำนวน"::numeric, "หน่วย", "ราคา"::numeric, "ยอดเงินรวม"::numeric, "orderId", "หมายเหตุ", "คลังส่ง", "วันกำหนดส่ง", "สถานะอนุมัติ", "ผู้อนุมัติ", "เวลาอนุมัติ", "เหตุผลที่ขอ", "ส่วนต่างราคา"::numeric, "ราคาแนะนำ"::numeric, "ราคาขอขาย"::numeric, "โปรที่ใช้", "lineId", "ข้อมูลไม่ครบ", "billId", "สถานะจัด", "แอดมินจัด", "วันสั่งจัด", "เวลาสั่งจัด", "รูปแบบการจัดส่ง", "ชื่อรูท", "วันส่ง", "ที่มา", "แยกบิล", items, n, '1/1', tab||'|'||bk||'|'||sk||'|'||st||'|'||cx||'|1/1'
from g
on conflict (row_key) do nothing;

-- ตรวจผล
select "แท็บ", "สถานะอนุมัติ", count(*) as rows, sum("จำนวนรายการ") as items, sum("ยอดเงินรวม") as baht
from public.roo_order_json group by 1,2 order by 1,2;
