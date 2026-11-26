-- ROO roo_order_json: เพิ่ม 3 คอลัมน์ที่ชีท order มีแต่ตารางทดลองยังไม่มี (ชื่อรูท / วันส่ง / ที่มา)
-- รันในโปรเจกต์ ROO · รันซ้ำได้ · ไม่ลบข้อมูล
alter table public.roo_order_json add column if not exists "ชื่อรูท" text;
alter table public.roo_order_json add column if not exists "วันส่ง" text;
alter table public.roo_order_json add column if not exists "ที่มา" text;
