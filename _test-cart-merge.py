# -*- coding: utf-8 -*-
"""ดึงโค้ดรวมตะกร้าจากไฟล์จริง แล้วรันทดสอบด้วย node"""
import io, re, subprocess, os
p = r'C:\Users\Lenovo\Downloads\All App Aom\rattana-online-order.html'
s = io.open(p, encoding='utf-8').read()

i = s.index('        let _keep=0;')
j = s.index('}catch(e){}', i) + len('}catch(e){}')
merge = s[i:j]

harness = """
'use strict';
let cart={}, _kTouch={}, _kGone={}, _kSnap={}, obj={}, _pullAt=0;
function lsSet(){return true;}
function _kPersist_(){}
function _cartSnap_(){ _kSnap={}; Object.keys(cart).forEach(k=>_kSnap[k]=cart[k].qty); }
function _cartTouch_(){ const n=Date.now();
  Object.keys(cart).forEach(k=>{ if(_kSnap[k]!==cart[k].qty){ _kTouch[k]=n; delete _kGone[k]; } });
  Object.keys(_kSnap).forEach(k=>{ if(!cart[k]){ _kGone[k]=n; delete _kTouch[k]; } });
  _cartSnap_(); }
function it(q){ return {qty:q}; }
function merge(server){ obj={}; Object.keys(server).forEach(k=>obj[k]={qty:server[k]}); _pullAt=Date.now();
__MERGE__
  cart=obj; _cartSnap_(); return {cart:Object.keys(cart).sort().map(k=>k+':'+cart[k].qty).join(','), keep:_keep};
}
let pass=0, fail=0;
function chk(name, got, want){ if(got===want){pass++; console.log('  PASS', name, '=>', got);} else {fail++; console.log('  FAIL', name, '| got', got, '| want', want);} }

// 1) ใส่ของ -> ชีทยังไม่มี -> รีโหลดแอป (หน่วยความจำหาย แต่ localStorage อยู่)
cart={}; _kTouch={}; _kGone={}; _cartSnap_();
cart['นม__CS']=it(2); _cartTouch_();                 // ลูกค้าใส่ 2 ลัง
let saved=JSON.parse(JSON.stringify(_kTouch));        // จำลอง localStorage
cart=JSON.parse(JSON.stringify(cart)); _kTouch=saved; _kGone={}; _cartSnap_();   // รีโหลด
chk('รีโหลดแล้วชีทยังว่าง = ของต้องอยู่', merge({}).cart, 'นม__CS:2');

// 2) แก้จำนวนก่อนดึงข้อมูล 3 วิ (ชีทยังเป็นเลขเก่า)
cart={'นม__CS':it(2)}; _kTouch={}; _kGone={}; _cartSnap_();
cart['นม__CS']=it(9); _kTouch['นม__CS']=Date.now()-3000;
chk('แก้ 2->9 ชีทยังเป็น 2 = ต้องได้ 9', merge({'นม__CS':2}).cart, 'นม__CS:9');

// 3) ชีทตามทันแล้ว (ack) แล้วเครื่องอื่นลบของจริง -> ต้องหายตามเครื่องอื่น
cart={'นม__CS':it(9)}; _kTouch={'นม__CS':Date.now()-3000}; _kGone={}; _cartSnap_();
merge({'นม__CS':9});                                   // ack รอบแรก
chk('ack แล้ว _kTouch ต้องว่าง', JSON.stringify(_kTouch), '{}');
chk('เครื่องอื่นลบ = ต้องหายตาม', merge({}).cart, '');

// 4) ลบในเครื่องนี้ ชีทยังตามไม่ทัน -> ห้ามเด้งกลับ
cart={'นม__CS':it(3),'ขนม__PA':it(1)}; _kTouch={}; _kGone={}; _cartSnap_();
delete cart['ขนม__PA']; _cartTouch_();
chk('ลบแล้วชีทยังมี = ต้องไม่กลับมา', merge({'นม__CS':3,'ขนม__PA':1}).cart, 'นม__CS:3');
chk('ชีทเอาออกแล้ว _kGone ต้องว่าง', (merge({'นม__CS':3}), JSON.stringify(_kGone)), '{}');

// 5) เครื่องอื่นเพิ่มของ -> ต้องเห็นด้วย
cart={'นม__CS':it(3)}; _kTouch={}; _kGone={}; _cartSnap_();
chk('เครื่องอื่นเพิ่ม = ต้องเห็น', merge({'นม__CS':3,'น้ำ__CS':5}).cart, 'นม__CS:3,น้ำ__CS:5');

// 6) ของค้างส่งเกิน 6 ชม. = ปล่อยตามชีท (กันค้างข้ามวัน)
cart={'เก่า__CS':it(1)}; _kTouch={'เก่า__CS':Date.now()-7*60*60*1000}; _kGone={}; _cartSnap_();
chk('ค้างเกิน 6 ชม. = ตามชีท', merge({}).cart, '');

console.log(pass+' passed, '+fail+' failed');
process.exit(fail?1:0);
"""
harness = harness.replace('__MERGE__', merge)
out = r'C:\Users\Lenovo\AppData\Local\Temp\claude\C--Users-Lenovo-Downloads-All-App-Aom\2534bc72-c640-4629-8574-2a9f11f3e435\scratchpad\merge_test.js'
f = io.open(out, 'w', encoding='utf-8', newline='\n'); f.write(harness); f.close()
r = subprocess.run(['node', out], capture_output=True, text=True, encoding='utf-8')
print(r.stdout or '', r.stderr or '')
raise SystemExit(r.returncode)
