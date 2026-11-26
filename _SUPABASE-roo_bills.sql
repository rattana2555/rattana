-- =====================================================================
--  ROO — ตาราง roo_bills (1 แถว = 1 บิลที่ลูกค้ากดยืนยัน · รายการสินค้าเก็บเป็น JSON)
--  v1.0 · 26/11/2026
--
--  วิธีใช้: Supabase → โปรเจกต์ ncmgqigufxmlgiqfisdf → SQL Editor → วางทั้งไฟล์ → Run
--  รันซ้ำได้ (ส่วนสร้างตาราง = if not exists · ส่วนเติมข้อมูลย้อนหลัง = ข้ามบิลที่มีแล้ว)
--
--  ⚠️ ไม่แตะ roo_sales / roo_special_sales เลย (อ่านอย่างเดียวตอนเติมย้อนหลัง)
--  ⚠️ ผู้เขียนแถวใหม่ = หลังบ้าน ROO (.gs) ด้วย service_role ซึ่งข้าม RLS อยู่แล้ว
--     anon (หน้าเว็บ/Picker) = อ่านได้อย่างเดียว เหมือน roo_sales
-- =====================================================================

create table if not exists public.roo_bills (
  id            bigint generated always as identity primary key,
  bill_id       text        not null unique,       -- ORD…-1 (ร้านส่งอาจเป็น ORD…-1-2 = รอบ-กลุ่มบิล)
  order_id      text        not null,
  channel       text        not null,              -- 'ทั่วไป' (roo_sales) | 'ร้านส่ง' (roo_special_sales)
  confirmed_at  timestamptz,                       -- เวลาที่ลูกค้ากดยืนยัน
  shop_code     text,
  shop_name     text,
  sale_code     text,
  sale_name     text,
  wh            text,                              -- คลังเซลล์
  ship_wh       text,                              -- คลังส่ง
  item_count    int,
  total         numeric,
  payload       jsonb       not null,              -- ทั้งบิล (ดูโครงสร้างท้ายไฟล์)
  source        text        not null default 'app',-- 'app' = เขียนตอนกดยืนยัน · 'backfill' = แปลงย้อนหลังจาก roo_sales
  pick_status   text,                              -- ไว้ให้ Picker ใช้ภายหลัง (ยังไม่มีใครเขียน)
  pick_admin    text,
  picked_at     timestamptz,
  created_at    timestamptz not null default now()
);

create index if not exists roo_bills_confirmed_idx on public.roo_bills (confirmed_at desc);
create index if not exists roo_bills_order_idx     on public.roo_bills (order_id);
create index if not exists roo_bills_shipwh_idx    on public.roo_bills (ship_wh, confirmed_at desc);

-- 🔐 ตารางใหม่หลัง 30/10/2026 ต้อง grant เอง (ไม่งั้นแอปขึ้น permission denied)
grant select on public.roo_bills to anon;
grant select, insert, update, delete on public.roo_bills to authenticated;

alter table public.roo_bills enable row level security;
drop policy if exists roo_bills_anon_select on public.roo_bills;
create policy roo_bills_anon_select on public.roo_bills for select to anon using (true);
drop policy if exists roo_bills_auth_select on public.roo_bills;
create policy roo_bills_auth_select on public.roo_bills for select to authenticated using (true);


-- =====================================================================
--  เติมย้อนหลัง 5 วัน (วันนี้ + 4 วันก่อน) จาก roo_sales + roo_special_sales
--  เอาเฉพาะแถว "อนุมัติ" ที่มีเลขบิลรอบ (billId มี "-") → 1 billId = 1 แถว
--  ⚠️ ข้อมูลย้อนหลัง = สภาพ "ตอนนี้" ในตาราง (ถ้าแอดมินแก้ชีทไปแล้ว ก็ได้ค่าที่แก้แล้ว)
--     และไม่มี ชื่อรูท/วันส่ง/ที่มา เพราะ roo_sales ไม่มีคอลัมน์เหล่านี้ · บิลใหม่จากหลังบ้านจะมีครบ
-- =====================================================================
with src as (
  select 'ทั่วไป'::text as channel, s.* from public.roo_sales s
   where s."วัน"::date >= (now() at time zone 'Asia/Bangkok')::date - 4
     and s."สถานะอนุมัติ" = 'อนุมัติ' and s."billId" like '%-%'
  union all
  select 'ร้านส่ง'::text as channel, s.* from public.roo_special_sales s
   where s."วัน"::date >= (now() at time zone 'Asia/Bangkok')::date - 4
     and s."สถานะอนุมัติ" = 'อนุมัติ' and s."billId" like '%-%'
),
b as (
  select
    "billId" as bill_id,
    min("orderId") as order_id,
    min(channel) as channel,
    min( ( ("วัน"::text || ' ' || case when "เวลา" ~ '^\d{1,2}[.:]\d{1,2}$' then replace("เวลา",'.',':') else '00:00' end)::timestamp ) at time zone 'Asia/Bangkok') as confirmed_at,
    (array_agg("รหัสร้าน" order by "lineId"))[1]  as shop_code,
    (array_agg("ชื่อร้าน" order by "lineId"))[1]  as shop_name,
    (array_agg("รหัสเซลล์" order by "lineId"))[1] as sale_code,
    (array_agg("ชื่อ-สกุล" order by "lineId"))[1] as sale_name,
    (array_agg("คลัง" order by "lineId"))[1]      as wh,
    (array_agg("คลังส่ง" order by "lineId"))[1]   as ship_wh,
    (array_agg("รูปแบบการจัดส่ง" order by "lineId"))[1] as deliver,
    (array_agg("หมายเหตุ" order by "lineId"))[1]  as note,
    bool_or(coalesce("แยกบิล",'') <> '')           as split_bill,
    count(*)::int as item_count,
    sum(coalesce("ยอดเงินรวม",0)) as total,
    jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
      'line',     right("lineId", 3),
      'bc',       "Barcode",
      'name',     "ชื่อสินค้า",
      'type',     "รูปแบบ",
      'unit',     "หน่วย",
      'qty',      "จำนวน",
      'price',    "ราคา",
      'total',    "ยอดเงินรวม",
      'promo',    nullif("โปรที่ใช้",''),
      'shopCode', case when channel = 'ร้านส่ง' then "รหัสร้าน" end,   -- ร้านส่ง: 1 บิลมีหลายรหัสร้านได้
      'shopName', case when channel = 'ร้านส่ง' then "ชื่อร้าน" end
    )) order by "lineId") as items
  from src
  group by "billId"
)
insert into public.roo_bills
  (bill_id, order_id, channel, confirmed_at, shop_code, shop_name, sale_code, sale_name, wh, ship_wh, item_count, total, payload, source)
select
  bill_id, order_id, channel, confirmed_at, shop_code, shop_name, sale_code, sale_name, wh, ship_wh, item_count, total,
  jsonb_strip_nulls(jsonb_build_object(
    'v', 1,
    'billId', bill_id, 'orderId', order_id, 'channel', channel,
    'confirmedAt', confirmed_at,
    'shop',  jsonb_build_object('code', shop_code, 'name', shop_name),
    'sale',  jsonb_build_object('code', sale_code, 'name', sale_name),
    'wh', wh, 'shipWh', ship_wh, 'deliver', deliver, 'note', nullif(note,''), 'splitBill', split_bill,
    'count', item_count, 'total', total,
    'items', items
  )),
  'backfill'
from b
on conflict (bill_id) do nothing;

-- ตรวจผล
select channel, count(*) as bills, sum(item_count) as items, sum(total) as baht,
       min(confirmed_at at time zone 'Asia/Bangkok') as first_bill, max(confirmed_at at time zone 'Asia/Bangkok') as last_bill
from public.roo_bills group by channel;

/* โครงสร้าง payload (บิลจากหลังบ้านมีครบทุกช่อง · บิล backfill ไม่มี route/shipDay/src)
{
  "v": 1, "billId": "ORD1795618689860-1", "orderId": "ORD1795618689860", "channel": "ทั่วไป",
  "confirmedAt": "2026-11-26T08:10:00+07:00",
  "shop": {"code": "7512300031", "name": "คุณชนัญชิตา ก่อสนาน"},
  "sale": {"code": "ROW102", "name": "จารุพัฒน์ หอมวิเชียร (ROO)"},
  "wh": "W1", "shipWh": "W1", "route": "พุธ", "shipDay": "ศุกร์", "deliver": "ส่งถึงร้านลูกค้า",
  "note": "…", "splitBill": false, "count": 16, "total": 1478,
  "items": [ {"line":"001","bc":"8856300005205","name":"…","type":"ขาย","unit":"แพ็คx6(PA)",
              "qty":1,"price":84,"total":84,"promo":"…","src":"…"} ]
}
*/
