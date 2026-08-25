-- ═══════════════════════════════════════════════════════════════════════
-- ✅ Surat รันแล้ว 25/08 เช้า — roo_dupe_guard ขึ้นทั้ง 2 ตาราง
-- 📌 บันทึกปิดคดี: ที่จริง "trigger เก่า" ไม่เคยมี (DO block ข้อ ① ไม่เจออะไรให้ถอน)
--    ตัวลบแถวตัวจริงคือ .gs เอง (_supaDedupOrder_ ลบแถว lineId ซ้ำ — แก้แล้ว v1.88)
--    roo_dupe_guard ที่ไฟล์นี้ติดตั้ง = ตัวกันเบิ้ลเป๊ะทุกช่อง (ของใหม่ ถูกต้อง เก็บไว้)
-- ═══════════════════════════════════════════════════════════════════════
-- 🔧 แก้ตัวกันแถวซ้ำ roo_sales / roo_special_sales — 2026-08-25
--    วางทั้งไฟล์ใน SQL Editor แล้วกด Run "ครั้งเดียวจบ" ไม่ต้องเลือก/แก้อะไร
--
-- ทำไมต้องแก้: ตัวกันแถวซ้ำตัวเก่ากันด้วยคีย์ (orderId+Barcode+รูปแบบ+หน่วย)
--   → ลูกค้า "สั่งของตัวเดิมเพิ่ม" (คีย์เดิม จำนวน/เวลาใหม่) โดนปัดทิ้งเงียบ ๆ
--   เคสจริง: ป้าแอน ORD1787141104611 กุญแจใจม่วง 8x16 สั่งเพิ่ม 4 แพ็ค ฿1,480
--   ไม่เข้า Supabase ไม่ว่าซิงก์กี่รอบ (id 344756 ถูกเผาแต่แถวไม่เกิด) = ใบจัดขาดของ
--
-- ไฟล์นี้ทำอะไร:
--   ① ถอน BEFORE INSERT trigger เก่าทั้งหมดบน 2 ตารางนี้ (ตัวกันแถวซ้ำตัวเก่า)
--      * ไม่แตะตัวกันล้างสถานะจัด (keep_picking_status) เพราะเป็น UPDATE trigger
--   ② ใส่ตัวใหม่ roo_dupe_guard — กันเฉพาะ "เบิ้ลจริง" คือแถวที่เหมือนเดิมทุกช่อง
--      (บิล+บาร์โค้ด+รูปแบบ+หน่วย+จำนวน+เวลา+สถานะอนุมัติ)
--      → สั่งของตัวเดิมเพิ่ม (จำนวน/เวลาต่าง) เข้าได้ปกติ ✓
--      → sync ชนกันยิงแถวเดิมซ้ำ (เคสวัดคู้ 20/08) ยังถูกกันเหมือนเดิม ✓
--   ③ โชว์ผลท้ายจอ: ต้องเห็น roo_dupe_guard (INSERT) บนทั้ง 2 ตาราง = สำเร็จ
--
--   ✅ รันเสร็จแล้วบอก Claude คำเดียว — จะยิง resyncOrder ปิดบิลป้าแอนให้ครบ 37/37
-- ═══════════════════════════════════════════════════════════════════════

-- ① ถอน BEFORE INSERT trigger เก่าทั้งหมดบน 2 ตาราง (ไม่รู้ชื่อก็ถอนได้)
do $$
declare t record;
begin
  for t in
    select tg.tgname, c.relname
    from pg_trigger tg
    join pg_class c on c.oid = tg.tgrelid
    where c.relname in ('roo_sales','roo_special_sales')
      and not tg.tgisinternal
      and (tg.tgtype & 2) = 2      -- BEFORE
      and (tg.tgtype & 4) = 4      -- INSERT
  loop
    execute format('drop trigger %I on public.%I', t.tgname, t.relname);
  end loop;
end $$;

-- ② ตัวกันเบิ้ลตัวใหม่ — ปัดเฉพาะแถวที่ซ้ำเป๊ะทุกช่องสำคัญ
create or replace function public.roo_block_true_duplicate()
returns trigger language plpgsql as $fn$
begin
  if TG_TABLE_NAME = 'roo_sales' then
    if exists (
      select 1 from public.roo_sales t
      where t."orderId"       is not distinct from NEW."orderId"
        and t."Barcode"       is not distinct from NEW."Barcode"
        and t."รูปแบบ"         is not distinct from NEW."รูปแบบ"
        and t."หน่วย"          is not distinct from NEW."หน่วย"
        and t."จำนวน"          is not distinct from NEW."จำนวน"
        and t."เวลา"           is not distinct from NEW."เวลา"
        and t."สถานะอนุมัติ"    is not distinct from NEW."สถานะอนุมัติ"
      limit 1
    ) then return null; end if;   -- ซ้ำเป๊ะ = ปัดทิ้ง (กัน sync เบิ้ล)
  else
    if exists (
      select 1 from public.roo_special_sales t
      where t."orderId"       is not distinct from NEW."orderId"
        and t."Barcode"       is not distinct from NEW."Barcode"
        and t."รูปแบบ"         is not distinct from NEW."รูปแบบ"
        and t."หน่วย"          is not distinct from NEW."หน่วย"
        and t."จำนวน"          is not distinct from NEW."จำนวน"
        and t."เวลา"           is not distinct from NEW."เวลา"
        and t."สถานะอนุมัติ"    is not distinct from NEW."สถานะอนุมัติ"
      limit 1
    ) then return null; end if;
  end if;
  return NEW;
end $fn$;

drop trigger if exists roo_dupe_guard on public.roo_sales;
create trigger roo_dupe_guard
  before insert on public.roo_sales
  for each row execute function public.roo_block_true_duplicate();

drop trigger if exists roo_dupe_guard on public.roo_special_sales;
create trigger roo_dupe_guard
  before insert on public.roo_special_sales
  for each row execute function public.roo_block_true_duplicate();

-- ③ ผลลัพธ์ (โชว์ท้ายจอ): ต้องเห็น roo_dupe_guard / INSERT ทั้ง 2 ตาราง
--    (ถ้ามีแถว UPDATE ของ keep_picking_status โผล่ด้วย = ปกติ ไม่ต้องสน)
select event_object_table as "ตาราง",
       trigger_name       as "trigger",
       action_timing      as "จังหวะ",
       event_manipulation as "เหตุการณ์"
from information_schema.triggers
where event_object_table in ('roo_sales','roo_special_sales')
order by 1, 2;
