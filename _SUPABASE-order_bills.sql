-- =====================================================================
--  ตาราง order_bills — บิลรวมทุกแอป (ROO + Sales App) · 1 แถว = 1 บิล · รายการสินค้าเก็บเป็น JSON
--  v1.1 · 26/11/2026
--
--  วิธีใช้: Supabase → โปรเจกต์ ncmgqigufxmlgiqfisdf → SQL Editor → วางทั้งไฟล์ → Run
--  รันซ้ำได้ (ส่วนสร้างตาราง = if not exists · ส่วนเติมข้อมูลย้อนหลัง = ข้ามบิลที่มีแล้ว)
--
--  ⚠️ ไม่แตะ roo_sales / roo_special_sales เลย (อ่านอย่างเดียวตอนเติมย้อนหลัง)
--  ⚠️ ผู้เขียนแถวใหม่ = หลังบ้าน ROO (.gs) ด้วย service_role ซึ่งข้าม RLS อยู่แล้ว
--     anon (หน้าเว็บ/Picker) = อ่านได้อย่างเดียว เหมือน roo_sales
-- =====================================================================

create table if not exists public.order_bills (
  id            bigint generated always as identity primary key,
  app           text        not null,              -- 'ROO' | 'Sales App'
  bill_id       text        not null,              -- ROO: ORD…-1 (ร้านส่งอาจเป็น ORD…-1-2) · Sales App: ORD1234567
  order_id      text        not null,
  channel       text        not null,              -- ROO: 'ทั่วไป' | 'ร้านส่ง' · Sales App: 'เซลล์'
  status        text,                              -- 'อนุมัติ' | 'รออนุมัติราคา' (Sales App ยังมีราคารออนุมัติ)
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
  source        text        not null default 'app',-- 'app' = เขียนตอนกดยืนยัน · 'backfill' = แปลงย้อนหลัง · 'test' = ข้อมูลทดสอบ
  pick_status   text,                              -- ไว้ให้ Picker ใช้ภายหลัง (ยังไม่มีใครเขียน)
  pick_admin    text,
  picked_at     timestamptz,
  created_at    timestamptz not null default now(),
  unique (app, bill_id)
);

create index if not exists order_bills_confirmed_idx on public.order_bills (confirmed_at desc);
create index if not exists order_bills_order_idx     on public.order_bills (order_id);
create index if not exists order_bills_shipwh_idx    on public.order_bills (ship_wh, confirmed_at desc);

-- 🔐 ตารางใหม่หลัง 30/10/2026 ต้อง grant เอง (ไม่งั้นแอปขึ้น permission denied)
grant select on public.order_bills to anon;
grant select, insert, update, delete on public.order_bills to authenticated;

alter table public.order_bills enable row level security;
drop policy if exists order_bills_anon_select on public.order_bills;
create policy order_bills_anon_select on public.order_bills for select to anon using (true);
drop policy if exists order_bills_auth_select on public.order_bills;
create policy order_bills_auth_select on public.order_bills for select to authenticated using (true);


-- =====================================================================
--  เติมย้อนหลัง 5 วัน (วันนี้ + 4 วันก่อน) จาก roo_sales + roo_special_sales
--  เอาเฉพาะแถว "อนุมัติ" ที่มีเลขบิลรอบ (billId มี "-") → 1 billId = 1 แถว
--  ⚠️ ข้อมูลย้อนหลัง = สภาพ "ตอนนี้" ในตาราง (ถ้าแอดมินแก้ชีทไปแล้ว ก็ได้ค่าที่แก้แล้ว)
--     และไม่มี ชื่อรูท/วันส่ง/ที่มา เพราะ roo_sales ไม่มีคอลัมน์เหล่านี้ · บิลใหม่จากหลังบ้านจะมีครบ
-- =====================================================================
with src as (
  select 'ทั่วไป'::text as channel, "วัน"::text as "วัน", "เวลา"::text as "เวลา", "ชื่อ-สกุล", "รหัสเซลล์", "คลัง", "ชื่อร้าน", "รหัสร้าน", "รูปแบบ", "Barcode", "ชื่อสินค้า", "จำนวน"::numeric as "จำนวน", "หน่วย", "ราคา"::numeric as "ราคา", "ยอดเงินรวม"::numeric as "ยอดเงินรวม", "orderId", "หมายเหตุ"::text as "หมายเหตุ", "คลังส่ง", "สถานะอนุมัติ", "ผู้อนุมัติ"::text as "ผู้อนุมัติ", "เวลาอนุมัติ"::text as "เวลาอนุมัติ", "เหตุผลที่ขอ"::text as "เหตุผลที่ขอ", "ส่วนต่างราคา"::numeric as "ส่วนต่างราคา", "ราคาแนะนำ"::numeric as "ราคาแนะนำ", "ราคาขอขาย"::text as "ราคาขอขาย", "โปรที่ใช้"::text as "โปรที่ใช้", "lineId", "billId", "รูปแบบการจัดส่ง", "แยกบิล"::text as "แยกบิล" from public.roo_sales s
   where s."วัน"::date >= (now() at time zone 'Asia/Bangkok')::date - 4
     and s."สถานะอนุมัติ" = 'อนุมัติ' and s."billId" like '%-%'
  union all
  select 'ร้านส่ง'::text as channel, "วัน"::text as "วัน", "เวลา"::text as "เวลา", "ชื่อ-สกุล", "รหัสเซลล์", "คลัง", "ชื่อร้าน", "รหัสร้าน", "รูปแบบ", "Barcode", "ชื่อสินค้า", "จำนวน"::numeric as "จำนวน", "หน่วย", "ราคา"::numeric as "ราคา", "ยอดเงินรวม"::numeric as "ยอดเงินรวม", "orderId", "หมายเหตุ"::text as "หมายเหตุ", "คลังส่ง", "สถานะอนุมัติ", "ผู้อนุมัติ"::text as "ผู้อนุมัติ", "เวลาอนุมัติ"::text as "เวลาอนุมัติ", "เหตุผลที่ขอ"::text as "เหตุผลที่ขอ", "ส่วนต่างราคา"::numeric as "ส่วนต่างราคา", "ราคาแนะนำ"::numeric as "ราคาแนะนำ", "ราคาขอขาย"::text as "ราคาขอขาย", "โปรที่ใช้"::text as "โปรที่ใช้", "lineId", "billId", "รูปแบบการจัดส่ง", "แยกบิล"::text as "แยกบิล" from public.roo_special_sales s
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
      'status',   'อนุมัติ',
      'priceReq', case when coalesce("ราคาขอขาย"::text,'') <> '' then jsonb_strip_nulls(jsonb_build_object(
                    'ask', case when "ราคาขอขาย" ~ '^-?[0-9]+(\.[0-9]+)?$' then "ราคาขอขาย"::numeric end, 'suggest', "ราคาแนะนำ", 'diff', "ส่วนต่างราคา",
                    'reason', nullif("เหตุผลที่ขอ",''), 'by', nullif("ผู้อนุมัติ",''), 'at', nullif("เวลาอนุมัติ",''))) end,
      'promo',    nullif("โปรที่ใช้",''),
      'shopCode', case when channel = 'ร้านส่ง' then "รหัสร้าน" end,   -- ร้านส่ง: 1 บิลมีหลายรหัสร้านได้
      'shopName', case when channel = 'ร้านส่ง' then "ชื่อร้าน" end
    )) order by "lineId") as items
  from src
  group by "billId"
)
insert into public.order_bills
  (app, bill_id, order_id, channel, status, confirmed_at, shop_code, shop_name, sale_code, sale_name, wh, ship_wh, item_count, total, payload, source)
select
  'ROO', bill_id, order_id, channel, 'อนุมัติ', confirmed_at, shop_code, shop_name, sale_code, sale_name, wh, ship_wh, item_count, total,
  jsonb_strip_nulls(jsonb_build_object(
    'v', 1, 'app', 'ROO', 'channel', channel,
    'billId', bill_id, 'orderId', order_id,
    'confirmedAt', confirmed_at, 'status', 'อนุมัติ',
    'shop',  jsonb_build_object('code', shop_code, 'name', shop_name),
    'sale',  jsonb_build_object('code', sale_code, 'name', sale_name),
    'wh', wh, 'shipWh', ship_wh, 'deliver', deliver, 'note', nullif(note,''), 'splitBill', split_bill,
    'count', item_count, 'cancelled', 0, 'total', total,
    'items', items
  )),
  'backfill'
from b
on conflict (app, bill_id) do nothing;


-- =====================================================================
--  🧪 ทดสอบ Sales App 4 บิล (snapshot จากชีท Order 26/11 · source='test')
--    ORD1167974 บางแสมมินิมาร์ท      = แถม 2 + รออนุมัติราคา 1
--    ORD4355836 กนกกาญจน์ฯ           = รออนุมัติราคา 23 รายการ + แถม
--    ORD7531407 แสงทองวนิช           = แถม 2 + ยกเลิก 2
--    ORD7256553 ซอย9 (FN)            = แถม + ยกเลิก 1
--  ลบทิ้ง: delete from public.order_bills where source = 'test';
-- =====================================================================
insert into public.order_bills (app, bill_id, order_id, channel, status, confirmed_at, shop_code, shop_name, sale_code, sale_name, wh, ship_wh, item_count, total, payload, source) values
('Sales App', 'ORD7531407', 'ORD7531407', 'เซลล์', 'อนุมัติ', '2026-11-25T21:50:00+07:00', '7511100006', 'ร้าน แสงทองวนิช', 'HSW104', 'นพดล พุทธรักษา', 'W1', 'W1', 28, 139308,
 $j${"v":1,"app":"Sales App","channel":"เซลล์","billId":"ORD7531407","orderId":"ORD7531407","confirmedAt":"2026-11-25T21:50:00+07:00","status":"อนุมัติ","shop":{"code":"7511100006","name":"ร้าน แสงทองวนิช"},"sale":{"code":"HSW104","name":"นพดล พุทธรักษา"},"wh":"W1","shipWh":"W1","count":28,"cancelled":2,"total":139308,"items":[{"line":"001","bc":"18852388000610","name":"หงส์ทอง35,700ml.กล่องใน","type":"ขาย","unit":"ลังx12(CS)","qty":10,"price":2957,"total":29570,"status":"อนุมัติราคา","cancel":{"by":"ยกเลิกออเดอร์","at":"2026/11/25 23:06:57"},"kg":120},{"line":"002","bc":"18852388000627","name":"หงส์ทอง35,350ml.","type":"ขาย","unit":"ลังx12(CS)","qty":10,"price":1633,"total":16330,"status":"อนุมัติราคา","cancel":{"by":"ยกเลิกออเดอร์","at":"2026/11/25 23:07:06"},"kg":84},{"line":"003","bc":"18851707000188","name":"แสงโสมเหรียญทอง40,700ml.โฉมใหม่","type":"ขาย","unit":"ลังx12(CS)","qty":5,"price":3456,"total":17280,"status":"อนุมัติราคา","kg":60},{"line":"004","bc":"18851707000171","name":"แสงโสมเหรียญทอง40,300ml.โฉมใหม่","type":"ขาย","unit":"ลังx12(CS)","qty":5,"price":1692,"total":8460,"status":"อนุมัติราคา","kg":37},{"line":"005","bc":"28854795000495","name":"รวงข้าว30,330ml.(หลักชัยค้าสุรา)","type":"ขาย","unit":"ลังx24(CS)","qty":10,"price":1242,"total":12420,"status":"อนุมัติราคา","kg":150},{"line":"006","bc":"18854790000554","name":"พญานาค30,625ml.","type":"ขาย","unit":"ลังx12(CS)","qty":10,"price":760,"total":7600,"status":"อนุมัติราคา","kg":120},{"line":"007","bc":"18852388000160","name":"เชี่ยงชุน28,625ml.(บางยี่ขัน)","type":"ขาย","unit":"ลังx12(CS)","qty":2,"price":1636,"total":3272,"status":"อนุมัติราคา","kg":24.4},{"line":"008","bc":"28852388000259","name":"เชี่ยงชุน28,330ml.(บางยี่ขัน)","type":"ขาย","unit":"ลังx24(CS)","qty":2,"price":1703,"total":3406,"status":"อนุมัติราคา","kg":30},{"line":"009","bc":"18855155000363","name":"นิยมไทย 30,330ml. ข้าวหอม(รง.กระทิงแดง)","type":"ขาย","unit":"ลังx12(CS)","qty":5,"price":610,"total":3050,"status":"อนุมัติราคา","promo":"4-27/11  ซื้อ นิยมไทย ข้าวหอม ทุกดีกรี คละไซต์ ทุกๆ 5 ลัง  แถม นิยมไทย 30,330ml. ข้าวหอม(รง.กระทิงแดง)  1 ขวด (ไม่จำกัดชุดซื้อ ซื้อภายในบิล ไม่สะสม)","gives":"นิยมไทย 30,330ml. ข้าวหอม(รง.กระทิงแดง)","kg":35},{"line":"010","bc":"18852388000719","name":"สุราขาวบางยี่ขัน 40 ดีกรี 700 มล.","type":"ขาย","unit":"ลังx12(CS)","qty":1,"price":1629,"total":1629,"status":"อนุมัติราคา","kg":14},{"line":"011","bc":"18855155000745","name":"BLEND 285 Signature,35,700ml.","type":"ขาย","unit":"ลังx12(CS)","qty":1,"price":3600,"total":3600,"status":"อนุมัติราคา","promo":"4-27/11    ซื้อ เบลนด์ 285 / เบลนด์ซิก 285  ทุกๆ 1ลัง แถม นิยมไทยข้าวหอม 330ml. 1 ขวด. (ไม่จำกัดชุดซื้อ ซื้อภายในบิล ไม่สะสม)","gives":"นิยมไทย 30,330ml. ข้าวหอม(รง.กระทิงแดง)","kg":12},{"line":"012","bc":"18851717040020","name":"ดัชมิลล์ รสส้ม 180มล.","type":"ขาย","unit":"ลังx48(CS)","qty":2,"price":364,"total":728,"status":"อนุมัติราคา","promo":"ดัชมิล 180 ทุก 50 ลัง แถม ดัชมิลส้ม 180มล. 1 ลัง","kg":19.88},{"line":"013","bc":"18851717040037","name":"ดัชมิลล์ รสผลไม้รวม 180มล.","type":"ขาย","unit":"ลังx48(CS)","qty":2,"price":364,"total":728,"status":"อนุมัติราคา","promo":"ดัชมิล 180 ทุก 50 ลัง แถม ดัชมิลส้ม 180มล. 1 ลัง","kg":19.88},{"line":"014","bc":"18851717040013","name":"ดัชมิลล์ รสสตรอเบอร์รี่ 180มล.","type":"ขาย","unit":"ลังx48(CS)","qty":2,"price":364,"total":728,"status":"อนุมัติราคา","promo":"ดัชมิล 180 ทุก 50 ลัง แถม ดัชมิลส้ม 180มล. 1 ลัง","kg":19.88},{"line":"015","bc":"18851717040242","name":"ดัชมิลล์ รสบลูเบอร์รี่ 180มล.","type":"ขาย","unit":"ลังx48(CS)","qty":3,"price":364,"total":1092,"status":"อนุมัติราคา","promo":"ดัชมิล 180 ทุก 50 ลัง แถม ดัชมิลส้ม 180มล. 1 ลัง","kg":29.82},{"line":"016","bc":"8850762060062","name":"พาเลซ นมข้นหวาน 380มล.","type":"ขาย","unit":"ลังx48(CS)","qty":3,"price":915,"total":2745,"status":"อนุมัติราคา","promo":"ซื้อ Cat Brand พาเลซ ครบ 30 ลัง แถมพาเลซนมข้น(ถุง) 2กก. 1 ลัง","kg":61.2},{"line":"017","bc":"18850298105005","name":"แป้งข้าวเจ้าตราช้างสามเศียร 500ก.","type":"ขาย","unit":"ลังx20(CS)","qty":5,"price":270,"total":1350,"status":"อนุมัติราคา","kg":52},{"line":"018","bc":"18850310000851","name":"แป้งทอดกรอบตราUFM 1000 กรัม","type":"ขาย","unit":"ลังx10(CS)","qty":5,"price":338,"total":1690,"status":"อนุมัติราคา","kg":54},{"line":"019","bc":"18850635001533","name":"โอลีน ถุง 1ลิตร","type":"ขาย","unit":"ลังx12(CS)","qty":2,"price":570,"total":1140,"status":"อนุมัติราคา","kg":23.2},{"line":"020","bc":"8850635002038","name":"โอลีน ปี๊บ 18ลิตร","type":"ขาย","unit":"ชิ้นx1(CS)","qty":5,"price":870,"total":4350,"status":"อนุมัติราคา","kg":81},{"line":"021","bc":"18859612502018","name":"ช้างคู่ น้ำจิ้มไก่ 3รส 730มล.","type":"ขาย","unit":"ลังx12(CS)","qty":5,"price":537,"total":2685,"status":"อนุมัติราคา","kg":87.5},{"line":"022","bc":"18859612501011","name":"ช้างคู่ ซอสพริก 730มล.","type":"ขาย","unit":"ลังx12(CS)","qty":5,"price":424,"total":2120,"status":"อนุมัติราคา","kg":82.5},{"line":"023","bc":"8850423001090","name":"เฮลบลูบอยแดง710มล.","type":"ขาย","unit":"ลังx12(CS)","qty":10,"price":720,"total":7200,"status":"อนุมัติราคา","kg":166},{"line":"024","bc":"28850161166147","name":"อัมพวา กะทิ 1000มล.ขวด","type":"ขาย","unit":"ลังx12(CS)","qty":10,"price":815,"total":8150,"status":"อนุมัติราคา","kg":127.3},{"line":"025","bc":"88850511121026","name":"ไฮคิว ปลาแมคฯ 155ก.","type":"ขาย","unit":"ลังx100(CS)","qty":1,"price":1675,"total":1675,"status":"อนุมัติราคา","kg":21.6},{"line":"026","bc":"8886419700661","name":"สกอร์บลู","type":"ขาย","unit":"แพ็คx10(CS)","qty":50,"price":650,"total":32500,"status":"อนุมัติราคา","kg":10},{"line":"027","bc":"8886419711261","name":"สกอร์ 5.0","type":"ขาย","unit":"แพ็คx10(CS)","qty":10,"price":650,"total":6500,"status":"อนุมัติราคา","kg":2},{"line":"028","bc":"8886419700029","name":"สกอร์แดง","type":"ขาย","unit":"แพ็คx10(CS)","qty":5,"price":642,"total":3210,"status":"อนุมัติราคา","kg":1},{"line":"029","bc":"8855155000366","name":"นิยมไทย 30,330ml. ข้าวหอม(รง.กระทิงแดง)","type":"แถม","unit":"ชิ้นx1(EA)","qty":1,"price":60,"total":0,"status":"อนุมัติราคา","promo":"เบลนด์ 285 / เบลนด์ซิก 285  ทุกๆ 1ลัง แถม นิยมไทยข้าวหอม 330ml. 1 ขวด. (ไม่จำกัดชุดซื้อ ซื้อภายในบิล ไม่สะสม)","giftFor":"BLEND 285 Signature,35,700ml. 1 ลัง","kg":0.583},{"line":"030","bc":"8855155000366","name":"นิยมไทย 30,330ml. ข้าวหอม(รง.กระทิงแดง)","type":"แถม","unit":"ชิ้นx1(EA)","qty":1,"price":60,"total":0,"status":"อนุมัติราคา","promo":"นิยมไทย ข้าวหอม ทุกดีกรี คละไซต์ ทุกๆ 5 ลัง  แถม นิยมไทย 30,330ml. ข้าวหอม(รง.กระทิงแดง)  1 ขวด (ไม่จำกัดชุดซื้อ ซื้อภายในบิล ไม่สะสม)","giftFor":"นิยมไทย 30,330ml. ข้าวหอม(รง.กระทิงแดง) 5 ลัง","kg":0.583}]}$j$::jsonb, 'test'),
('Sales App', 'ORD4355836', 'ORD4355836', 'เซลล์', 'รออนุมัติราคา', '2026-11-26T11:03:00+07:00', '7100090032', 'บริษัท กนกกาญจน์ดีพาร์ทเม้นท์สโตร์ จำกัด (NS)', 'RPBC02', 'เศรษฐพงศ์ ทรัพย์มูล', 'W3', 'W3', 24, 65656,
 $j${"v":1,"app":"Sales App","channel":"เซลล์","billId":"ORD4355836","orderId":"ORD4355836","confirmedAt":"2026-11-26T11:03:00+07:00","status":"รออนุมัติราคา","shop":{"code":"7100090032","name":"บริษัท กนกกาญจน์ดีพาร์ทเม้นท์สโตร์ จำกัด (NS)"},"sale":{"code":"RPBC02","name":"เศรษฐพงศ์ ทรัพย์มูล"},"wh":"W3","shipWh":"W3","note":"[ร้าน] ไม่รับของ เสาร์ อาทิตย์ นักขัต","count":24,"cancelled":0,"total":65656,"items":[{"line":"001","bc":"78852528003565","name":"MDS6@นิสชินคัพ มินิ รสสาหร่าย 40ก. P6","type":"ขาย","unit":"ลังx72(CS)","qty":4,"price":738,"total":2952,"status":"รออนุมัติราคา","priceReq":{"ask":637,"suggest":738,"diff":-101,"reason":"สู้"},"promo":"นิสชิน มินิคัพ ทุก 9 ลัง แถม นิสชินคัพ มินิ รสหมูสับ 30ก. 36 ชิ้น","gives":"MNM6@นิสชินคัพ มินิ รสหมูสับ 30ก. P6","kg":11.6},{"line":"002","bc":"78852528003534","name":"MDC6@นิสชินคัพ มินิ รสไก่ผสมข้าวโพด 40ก. P6","type":"ขาย","unit":"ลังx72(CS)","qty":5,"price":667,"total":3335,"status":"รออนุมัติราคา","priceReq":{"ask":637,"suggest":667,"diff":-30,"reason":"สู้"},"promo":"ซื้อนิสชิน มินิคัพ ทุก 9 ลัง แถม นิสชินคัพ มินิ รสหมูสับ 30ก. P6 จำนวน 1 ลัง (Offatke)","gives":"MNM6@นิสชินคัพ มินิ รสหมูสับ 30ก. P6","kg":14.5},{"line":"003","bc":"78852528005248","name":"MDZ6@นิสชินคัพ มินิ รสครีมมีชีส 44ก. P6","type":"ขาย","unit":"ลังx72(CS)","qty":3,"price":738,"total":2214,"status":"รออนุมัติราคา","priceReq":{"ask":637,"suggest":738,"diff":-101,"reason":"สู้"},"promo":"ซื้อนิสชิน มินิคัพ ทุก 9 ลัง แถม นิสชินคัพ มินิ รสหมูสับ 30ก. P6 จำนวน 1 ลัง (Offatke)","gives":"MNM6@นิสชินคัพ มินิ รสหมูสับ 30ก. P6","kg":9.6},{"line":"004","bc":"78852528003657","name":"MDR6@นิสชินคัพ มินิ รสหมูแดง 40ก. P6","type":"ขาย","unit":"ลังx72(CS)","qty":3,"price":738,"total":2214,"status":"รออนุมัติราคา","priceReq":{"ask":637,"suggest":738,"diff":-101,"reason":"สู้"},"promo":"ซื้อนิสชิน มินิคัพ ทุก 9 ลัง แถม นิสชินคัพ มินิ รสหมูสับ 30ก. P6 จำนวน 1 ลัง (Offatke)","gives":"MNM6@นิสชินคัพ มินิ รสหมูสับ 30ก. P6","kg":8.7},{"line":"005","bc":"78852528003596","name":"MDK6@นิสชินคัพ มินิ รสปู 40ก. P6","type":"ขาย","unit":"ลังx72(CS)","qty":3,"price":738,"total":2214,"status":"รออนุมัติราคา","priceReq":{"ask":637,"suggest":738,"diff":-101,"reason":"สู้"},"promo":"ซื้อนิสชิน มินิคัพ ทุก 9 ลัง แถม นิสชินคัพ มินิ รสหมูสับ 30ก. P6 จำนวน 1 ลัง (Offatke)","gives":"MNM6@นิสชินคัพ มินิ รสหมูสับ 30ก. P6","kg":8.7},{"line":"006","bc":"78852528004050","name":"CTS6@นิสชินคัพ นูดเดิล รสต้มยำกุ้งน้ำข้น 77ก. P6","type":"ขาย","unit":"ลังx72(CS)","qty":3,"price":1113,"total":3339,"status":"รออนุมัติราคา","priceReq":{"ask":1059,"suggest":1113,"diff":-54,"reason":"สู้"},"promo":"ซื้อนิสชินคัพ นูดเดิล รสใดก็ได้ ทุก 1 ลัง แถม ไก่เผ็ดซอง จำนวน 1 แพ็ค (Offatke)","kg":16.5},{"line":"007","bc":"78852528004081","name":"CMP6@นิสชินคัพ นูดเดิล รสหมูสับ 77ก. P6","type":"ขาย","unit":"ลังx72(CS)","qty":1,"price":1113,"total":1113,"status":"รออนุมัติราคา","priceReq":{"ask":1059,"suggest":1113,"diff":-54,"reason":"สู้"},"promo":"ซื้อนิสชินคัพ นูดเดิล รสใดก็ได้ ทุก 1 ลัง แถม ไก่เผ็ดซอง จำนวน 1 แพ็ค (Offatke)","kg":5.5},{"line":"008","bc":"78852528004111","name":"CMN6@นิสชินคัพ นูดเดิล รสหมูมะนาว 76ก. P6","type":"ขาย","unit":"ลังx72(CS)","qty":1,"price":1113,"total":1113,"status":"รออนุมัติราคา","priceReq":{"ask":1059,"suggest":1113,"diff":-54,"reason":"สู้"},"promo":"ซื้อนิสชินคัพ นูดเดิล รสใดก็ได้ ทุก 1 ลัง แถม ไก่เผ็ดซอง จำนวน 1 แพ็ค (Offatke)","kg":5.5},{"line":"009","bc":"78852528004234","name":"PCC6@นิสชินคัพ พรีเมียม แห้ง รสไก่เผ็ดเกาหลี 71ก. P6","type":"ขาย","unit":"ลังx72(CS)","qty":3,"price":1190,"total":3570,"status":"รออนุมัติราคา","priceReq":{"ask":1185,"suggest":1190,"diff":-5,"reason":"สู้"},"promo":"นิสชิน คัพพรีเมี่ยม ทุก 5 ลัง แถม นิสชิน รสไก่เผ็ดเกาหลี 60ก. 25 ชิ้น","kg":14.7},{"line":"010","bc":"78852528005163","name":"PCZ6@นิสชินคัพ พรีเมียม แห้ง รสไก่เผ็ดเกาหลีชีส 69ก. P6","type":"ขาย","unit":"ลังx72(CS)","qty":2,"price":1190,"total":2380,"status":"รออนุมัติราคา","priceReq":{"ask":1185,"suggest":1190,"diff":-5,"reason":"สู้"},"promo":"ซื้อนิสชิน คัพพรีเมี่ยม ทุก 5 ลัง แถม นิสชิน รสไก่เผ็ดเกาหลี 60ก. P5 12 แพ็ค (Offatke)","kg":9.8},{"line":"011","bc":"18852528002870","name":"BTYS@นิสชิน รสต้มยำกุ้งแซ่บ 60ก. P30","type":"ขาย","unit":"ลังx180(CS)","qty":2,"price":1030,"total":2060,"status":"รออนุมัติราคา","priceReq":{"ask":920,"suggest":1030,"diff":-110,"reason":"สู้"},"kg":21.6},{"line":"012","bc":"18852528002931","name":"BMMN@นิสชิน รสหมูมะนาว 60ก. P30","type":"ขาย","unit":"ลังx180(CS)","qty":2,"price":1030,"total":2060,"status":"รออนุมัติราคา","priceReq":{"ask":920,"suggest":1030,"diff":-110,"reason":"สู้"},"kg":21.6},{"line":"013","bc":"18852528003761","name":"BKHC@นิสชิน รสไก่เผ็ดเกาหลี 60ก. P30","type":"ขาย","unit":"ลังx180(CS)","qty":2,"price":1584,"total":3168,"status":"รออนุมัติราคา","priceReq":{"ask":1476,"suggest":1584,"diff":-108,"reason":"สู้"},"kg":21.6},{"line":"014","bc":"18852528003877","name":"BKCC@นิสชิน รสไก่เผ็ดเกาหลีชีส 60ก. P30","type":"ขาย","unit":"ลังx180(CS)","qty":1,"price":1584,"total":1584,"status":"รออนุมัติราคา","priceReq":{"ask":1476,"suggest":1584,"diff":-108,"reason":"สู้"},"kg":10.8},{"line":"015","bc":"98852528003064","name":"BTYS10@นิสชิน รสต้มยำกุ้งแซ่บ 60ก. P10","type":"ขาย","unit":"ลังx180(CS)","qty":2,"price":1010,"total":2020,"status":"รออนุมัติราคา","priceReq":{"ask":990,"suggest":1010,"diff":-20,"reason":"สู้"},"kg":21.6},{"line":"016","bc":"98852528003071","name":"BCMP10@นิสชิน รสหมูสับ 60ก. P10","type":"ขาย","unit":"ลังx180(CS)","qty":2,"price":1010,"total":2020,"status":"รออนุมัติราคา","priceReq":{"ask":990,"suggest":1010,"diff":-20,"reason":"สู้"},"kg":21.6},{"line":"017","bc":"98852528003088","name":"BMMN10@นิสชิน รสหมูมะนาว 60ก. P10","type":"ขาย","unit":"ลังx180(CS)","qty":2,"price":1010,"total":2020,"status":"รออนุมัติราคา","priceReq":{"ask":990,"suggest":1010,"diff":-20,"reason":"สู้"},"kg":21.6},{"line":"018","bc":"58852528005060","name":"BKHCB5@นิสชิน บิ๊กแพค รสไก่เผ็ดเกาหลี 85ก. P5","type":"ขาย","unit":"ลังx180(CS)","qty":2,"price":2052,"total":4104,"status":"รออนุมัติราคา","priceReq":{"ask":1980,"suggest":2052,"diff":-72,"reason":"สู้"},"kg":31},{"line":"019","bc":"58852528005084","name":"BKCCB5@นิสชิน บิ๊กแพค รสไก่เผ็ดเกาหลีชีส 86ก. P5","type":"ขาย","unit":"ลังx180(CS)","qty":3,"price":2052,"total":6156,"status":"รออนุมัติราคา","priceReq":{"ask":1980,"suggest":2052,"diff":-72,"reason":"สู้"},"kg":46.5},{"line":"020","bc":"58852528003776","name":"BKHC5@นิสชิน รสไก่เผ็ดเกาหลี 60ก. P5","type":"ขาย","unit":"ลังx180(CS)","qty":4,"price":1602,"total":6408,"status":"รออนุมัติราคา","priceReq":{"ask":1512,"suggest":1602,"diff":-90,"reason":"สู้"},"kg":43.2},{"line":"021","bc":"58852528003882","name":"BKCC5@นิสชิน รสไก่เผ็ดเกาหลีชีส 60ก. P5","type":"ขาย","unit":"ลังx180(CS)","qty":3,"price":1602,"total":4806,"status":"รออนุมัติราคา","priceReq":{"ask":1512,"suggest":1602,"diff":-90,"reason":"สู้"},"kg":32.4},{"line":"022","bc":"58852528004254","name":"BKCS5@นิสชิน รสไก่เผ็ดไข่เค็ม 60ก. P5","type":"ขาย","unit":"ลังx180(CS)","qty":1,"price":1602,"total":1602,"status":"รออนุมัติราคา","priceReq":{"ask":1512,"suggest":1602,"diff":-90,"reason":"สู้"},"kg":10.8},{"line":"023","bc":"58852528004414","name":"BKCE5@นิสชิน รสเอ็กซ์ตรีมไก่เผ็ด 60ก. P5","type":"ขาย","unit":"ลังx180(CS)","qty":2,"price":1602,"total":3204,"status":"รออนุมัติราคา","priceReq":{"ask":1512,"suggest":1602,"diff":-90,"reason":"สู้"},"kg":21.6},{"line":"024","bc":"8852528005614","name":"MNM6@นิสชินคัพ มินิ รสหมูสับ 30ก. P6","type":"แถม","unit":"ชิ้นx1(EA)","qty":72,"price":10,"total":0,"status":"อนุมัติราคา","promo":"นิสชิน มินิคัพ ทุก 9 ลัง แถม นิสชินคัพ มินิ รสหมูสับ 30ก. 36 ชิ้น","giftFor":"MDS6@นิสชินคัพ มินิ รสสาหร่าย 40ก. P6 4 ลัง · MDC6@นิสชินคัพ มินิ รสไก่ผสมข้าวโพด 40ก. P6 5 ลัง · MDZ6@นิสชินคัพ มินิ รสครีมมีชีส 44ก. P6 3 ลัง · +2 รายการ","kg":5.8}]}$j$::jsonb, 'test'),
('Sales App', 'ORD7256553', 'ORD7256553', 'เซลล์', 'อนุมัติ', '2026-11-26T11:28:00+07:00', '7300010196', 'ร้าน ซอย9 (FN)', 'HSW106', 'สุรัตน์ รุ่งฤทธิเดช', 'W1', 'W4', 4, 19515,
 $j${"v":1,"app":"Sales App","channel":"เซลล์","billId":"ORD7256553","orderId":"ORD7256553","confirmedAt":"2026-11-26T11:28:00+07:00","status":"อนุมัติ","shop":{"code":"7300010196","name":"ร้าน ซอย9 (FN)"},"sale":{"code":"HSW106","name":"สุรัตน์ รุ่งฤทธิเดช"},"wh":"W1","shipWh":"W4","note":"[กู้จากคลาวด์]","count":4,"cancelled":1,"total":19515,"items":[{"line":"001","bc":"18858705613440","name":"1151260@คาร์เนชั่นเอ็กซ์ตร้า (กล่อง) 1ลิตร","type":"ขาย","unit":"ลังx12(CS)","qty":18,"price":720,"total":12960,"status":"อนุมัติราคา","promo":"1151260@คาร์เนชั่นเอ็กซ์ตร้า (กล่อง) 1ลิตร ทุก 6 ลัง แถม 1151260@คาร์เนชั่นเอ็กซ์ตร้า (กล่อง) 1ลิตร 1 กล่อง","kg":266.4},{"line":"002","bc":"08850124018212","name":"8101174@คาร์เนชั่นไข่เจียว 405ก.","type":"ขาย","unit":"ถาดx48(CS)","qty":2,"price":1165,"total":2330,"status":"อนุมัติราคา","kg":44.2},{"line":"003","bc":"48858705601684","name":"80103@ทีพอทเอ็กซ์ตร้า 385ก.","type":"ขาย","unit":"ถาดx48(CS)","qty":5,"price":965,"total":4825,"status":"อนุมัติราคา","cancel":{"by":"ยกเลิกออเดอร์","at":"2026/11/26 12:04:09"},"kg":105.85},{"line":"004","bc":"08858705601235","name":"80158@ทีพอทนมข้นถุง 2กก.","type":"ขาย","unit":"ลังx8(CS)","qty":5,"price":845,"total":4225,"status":"อนุมัติราคา","kg":83.25},{"line":"005","bc":"8858705613436","name":"1151260@คาร์เนชั่นเอ็กซ์ตร้า (กล่อง) 1ลิตร","type":"แถม","unit":"ชิ้นx1(EA)","qty":3,"price":0,"total":0,"status":"อนุมัติราคา","kg":3.7}]}$j$::jsonb, 'test'),
('Sales App', 'ORD1167974', 'ORD1167974', 'เซลล์', 'รออนุมัติราคา', '2026-11-26T12:41:00+07:00', '7500300023', 'บางแสมมินิมาร์ท', 'PMW101', 'ชัยสิทธิ์ มีศิริ', 'W1', 'W1', 17, 10158,
 $j${"v":1,"app":"Sales App","channel":"เซลล์","billId":"ORD1167974","orderId":"ORD1167974","confirmedAt":"2026-11-26T12:41:00+07:00","status":"รออนุมัติราคา","shop":{"code":"7500300023","name":"บางแสมมินิมาร์ท"},"sale":{"code":"PMW101","name":"ชัยสิทธิ์ มีศิริ"},"wh":"W1","shipWh":"W1","count":17,"cancelled":0,"total":10158,"items":[{"line":"001","bc":"8851993616059","name":"เบียร์ช้างคลาสสิก 620 ml. ขวด","type":"ขาย","unit":"ลังx12(CS)","qty":3,"price":635,"total":1905,"status":"อนุมัติราคา","promo":"เบียร์ 1ลัง แถม กระทิงแดง1 ขวด","gives":"เบียร์ช้างคลาสสิก 320ml. แคน · คาราบาวแดง 150มล.","kg":40.2},{"line":"002","bc":"8851993625181","name":"เบียร์ช้างคลาสสิก 490 cc. Can P15","type":"ขาย","unit":"ถาดx15(CS)","qty":2,"price":675,"total":1350,"status":"อนุมัติราคา","promo":"ปลีก เบียร์(CCคละไซร์)ครบ5ลังแถม ช้างCC320แคน1กป.","gives":"เบียร์ช้างคลาสสิก 320ml. แคน · คาราบาวแดง 150มล.","kg":16},{"line":"003","bc":"18855155000363","name":"นิยมไทย 30,330ml. ข้าวหอม(รง.กระทิงแดง)","type":"ขาย","unit":"ลังx12(CS)","qty":2,"price":624,"total":1248,"status":"รออนุมัติราคา","priceReq":{"ask":614,"suggest":624,"diff":-10,"reason":","},"promo":"นิยมไทย ข้าวหอม ทุกดีกรี คละไซต์ ทุกๆ 50 ลัง  แถม เบียร์ช้าง Cold Brew Lager 250 ซีซี. Can 1 ถาด (ไม่จำกัดชุดซื้อ ซื้อภายในบิล ไม่สะสม)","kg":14},{"line":"004","bc":"8850170100794","name":"เอสเอ็มเอสแดง","type":"ขาย","unit":"แพ็คx10(CS)","qty":5,"price":654,"total":3270,"status":"อนุมัติราคา","kg":1},{"line":"005","bc":"8855796005041","name":"ฟูลมูนไวน์คูลเลอร์ 275 มล.","type":"ขาย","unit":"ลังx12(CS)","qty":1,"price":310,"total":310,"status":"อนุมัติราคา","kg":5.8},{"line":"006","bc":"8852388000613","name":"หงส์ทอง35,700ml.กล่องใน","type":"ขาย","unit":"ชิ้นx1(EA)","qty":3,"price":247,"total":741,"status":"อนุมัติราคา","kg":3},{"line":"007","bc":"8858668534864","name":"กุญแจใจเขียว ถุงหิ้วบาง 6x14 GO","type":"ขาย","unit":"แพ็คx10(PA)","qty":2,"price":105,"total":210,"status":"อนุมัติราคา","kg":2.4},{"line":"008","bc":"8858667534079","name":"กุญแจใจม่วง ถุงหิ้วบาง  6x14 KT","type":"ขาย","unit":"แพ็คx10(PA)","qty":1,"price":394,"total":394,"status":"อนุมัติราคา","kg":5},{"line":"009","bc":"18859680700019","name":"กุ้งแดง นํ้าปลาผสม 700มล.PET","type":"ขาย","unit":"ลังx12(CS)","qty":1,"price":115,"total":115,"status":"อนุมัติราคา","kg":12},{"line":"010","bc":"8857129586687","name":"จินยี่ กลิ่นแอปเปิ้ลโซดา 500มล.","type":"ขาย","unit":"แพ็คx12(CS)","qty":1,"price":85,"total":85,"status":"อนุมัติราคา","kg":6.4},{"line":"011","bc":"8857129586748","name":"จินยี่ กลิ่นสับปะรดโซดา 500มล.","type":"ขาย","unit":"แพ็คx12(CS)","qty":1,"price":85,"total":85,"status":"อนุมัติราคา","kg":6.4},{"line":"012","bc":"8857129586656","name":"จินยี่ กลิ่นแตงโมโซดา 500มล.","type":"ขาย","unit":"แพ็คx12(CS)","qty":1,"price":85,"total":85,"status":"อนุมัติราคา","kg":6.4},{"line":"013","bc":"8857129586625","name":"จินยี่ กลิ่นมะนาวโซดา 500มล.","type":"ขาย","unit":"แพ็คx12(CS)","qty":1,"price":85,"total":85,"status":"อนุมัติราคา","kg":6.4},{"line":"014","bc":"8857129586632","name":"จินยี่ กลิ่นส้มโซดา 500มล.","type":"ขาย","unit":"แพ็คx12(CS)","qty":1,"price":85,"total":85,"status":"อนุมัติราคา","kg":6.4},{"line":"015","bc":"8850969370070","name":"ปินโต้ น้ำยาล้างจาน กลิ่นมะนาว 650มล","type":"ขาย","unit":"ลังx12(CS)","qty":1,"price":190,"total":190,"status":"อนุมัติราคา","kg":9.84},{"line":"016","bc":"8851993623019","name":"เบียร์ช้างคลาสสิก 320ml. แคน","type":"แถม","unit":"ชิ้นx1(EA)","qty":1,"price":33,"total":0,"status":"อนุมัติราคา","promo":"เบียร์(CCคละไซร์)ครบ5ลังแถม ช้างCC320แคน1กป.","giftFor":"เบียร์ช้างคลาสสิก 620 ml. ขวด 3 ลัง · เบียร์ช้างคลาสสิก 490 cc. Can P15 2 ลัง","kg":0.341},{"line":"017","bc":"8855790000011","name":"คาราบาวแดง 150มล.","type":"แถม","unit":"ชิ้นx1(EA)","qty":3,"price":10,"total":0,"status":"อนุมัติราคา","promo":"เบียร์ 1ลัง แถม กระทิงแดง1 ขวด","giftFor":"เบียร์ช้างคลาสสิก 620 ml. ขวด 3 ลัง · เบียร์ช้างคลาสสิก 490 cc. Can P15 2 ลัง","kg":0.901}]}$j$::jsonb, 'test')
on conflict (app, bill_id) do nothing;

-- ตรวจผล
select app, channel, source, count(*) as bills, sum(item_count) as items, sum(total) as baht,
       min(confirmed_at at time zone 'Asia/Bangkok') as first_bill, max(confirmed_at at time zone 'Asia/Bangkok') as last_bill
from public.order_bills group by app, channel, source order by 1,2;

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
