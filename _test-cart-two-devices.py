# -*- coding: utf-8 -*-
"""จำลองเคสเจ๊ลั้ง 2 เครื่อง — ใช้โค้ดจริงจากไฟล์แอป (บล็อกรวมตะกร้า + ตอนยืนยัน)"""
import io, re, subprocess, os

p = r'C:\Users\Lenovo\Downloads\All App Aom\rattana-online-order.html'
s = io.open(p, encoding='utf-8').read()
i = s.index('        let _keep=0;'); j = s.index('}catch(e){}', i) + len('}catch(e){}')
merge = s[i:j]

harness = """
'use strict';
let cart={}, _kTouch={}, _kGone={}, _kSnap={}, obj={}, _pullAt=0;
function lsSet(){return true;} function _kPersist_(){}
function _cartSnap_(){ _kSnap={}; Object.keys(cart).forEach(k=>_kSnap[k]=cart[k].qty); }
function _cartTouch_(){ const n=Date.now();
  Object.keys(cart).forEach(k=>{ if(_kSnap[k]!==cart[k].qty){ _kTouch[k]=n; delete _kGone[k]; } });
  Object.keys(_kSnap).forEach(k=>{ if(!cart[k]){ _kGone[k]=n; delete _kTouch[k]; } });
  _cartSnap_(); }
function saveCart(){ _cartTouch_(); }
function it(q){ return {qty:q}; }
function merge(server){ obj={}; Object.keys(server).forEach(k=>obj[k]={qty:server[k]}); _pullAt=Date.now();
__MERGE__
  cart=obj; _cartSnap_(); return Object.keys(cart).sort().map(k=>k+':'+cart[k].qty).join(',');
}
let pass=0, fail=0;
function chk(n,g,w){ if(g===w){pass++;console.log('  PASS',n,'=>',g||'(ว่าง)');} else {fail++;console.log('  FAIL',n,'| ได้',g||'(ว่าง)','| ควรได้',w||'(ว่าง)');} }

/* ── เครื่อง B: มีของ 2 ชิ้นในตะกร้า แล้วกด "ยืนยันบิล" ทั้งคู่ ── */
cart={'นม__CS':it(3),'ขนม__PA':it(2)}; _kTouch={}; _kGone={}; _cartSnap_();
const selKeys=['นม__CS','ขนม__PA'];

// พฤติกรรมเดิม (v4.47): ลบเฉย ๆ แล้ว saveCart -> ติด _kGone
selKeys.forEach(k=>delete cart[k]); saveCart();
const goneOld=Object.keys(_kGone).sort().join(',');
chk('แบบเดิม: ยืนยันแล้วถูกจำว่า "ลบเอง"', goneOld, 'ขนม__PA,นม__CS');
chk('แบบเดิม: เครื่องอื่นใส่ของตัวเดิมมา -> เครื่องนี้มองไม่เห็น', merge({'นม__CS':5}), '');

/* ── พฤติกรรมใหม่ (v4.48): ยืนยันแล้วไม่นับเป็นการลบ ── */
cart={'นม__CS':it(3),'ขนม__PA':it(2)}; _kTouch={}; _kGone={}; _cartSnap_();
selKeys.forEach(k=>{ delete cart[k]; delete _kTouch[k]; delete _kSnap[k]; }); saveCart();
chk('v4.48: ยืนยันแล้ว _kGone ต้องว่าง', Object.keys(_kGone).join(','), '');
chk('v4.48: เครื่องอื่นใส่ของตัวเดิม -> ต้องเห็น', merge({'นม__CS':5}), 'นม__CS:5');

/* ── ของที่ "ลูกค้าลบเอง" ต้องยังกันเด้งกลับเหมือนเดิม ── */
cart={'นม__CS':it(3),'ขนม__PA':it(1)}; _kTouch={}; _kGone={}; _cartSnap_();
delete cart['ขนม__PA']; _cartTouch_();
chk('ลบเอง -> ไม่เด้งกลับ', merge({'นม__CS':3,'ขนม__PA':1}), 'นม__CS:3');

/* ── ของที่ลบเองเกิน 15 นาที -> ปล่อยตามชีท ── */
cart={'นม__CS':it(3)}; _kTouch={}; _kGone={'ขนม__PA':Date.now()-16*60*1000}; _cartSnap_();
chk('ลบเองเกิน 15 นาที -> ตามชีท', merge({'นม__CS':3,'ขนม__PA':1}), 'ขนม__PA:1,นม__CS:3');

console.log(pass+' passed, '+fail+' failed');
process.exit(fail?1:0);
"""
out = harness.replace('__MERGE__', merge)
f = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'jelang_test.js')
io.open(f, 'w', encoding='utf-8', newline='\n').write(out)
r = subprocess.run(['node', f], capture_output=True, text=True, encoding='utf-8')
print(r.stdout or '', r.stderr or '')
raise SystemExit(r.returncode)
