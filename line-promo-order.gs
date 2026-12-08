/****************************************************************
 * 🎁 สั่งโปรจากการ์ดไลน์ #PROMO (v2.0 · 08/12) — ต่อยอดระบบสั่งในแชท (line-order-test.js)
 * สเปค: ROO-บอทสั่งโปร-รวม.md (ทีม Rattana LINE Promo + One Chat 08/12/69)
 * ลูกค้าแตะการ์ดโปร → ส่งข้อความเข้าแชท มีบรรทัด
 *     #PROMO <บาร์โค้ด>[.<บาร์โค้ด>...] n=<ขั้นต่ำได้แถม> u=<CS|PA|EA|บาท> w=<คำเรียกหน่วย>
 * ลำดับ: ถามจำนวน (คละรส = พิมพ์/แตะรสทีละตัว) → สรุปก่อนใส่ตะกร้า → ยืนยัน = ลงตะกร้าแชท → ปุ่มเปิดตะกร้า ROO
 * ไม่เขียนชีท/ออเดอร์ · ของแถมให้ ROO คิดเองตอนยืนยันสั่ง · ราคา = ขั้นราคาเดียวกับ ROO (lotPrice_)
 * ใครใช้ได้: LOTP_ALL=true = ทุกคน · false = เฉพาะคนที่อยู่ในโหมดทดสอบ (พิมพ์ "สั่งสินค้าเทส" ก่อน) หรืออยู่ใน Script Property LOTP_UIDS
 * คำขึ้นต้นคำตอบ (One Chat ใช้ปิดงานรอตอบ): "รับทราบครับ 🙏" · "สรุปก่อนใส่ตะกร้า" · "ใส่ตะกร้าแล้ว"
 * ปิดทั้งส่วน: LOTP_ON = false
 ****************************************************************/
var LOTP_TEST_UIDS = 'PASTE_LOTP_TEST_UIDS';   /* 🧪 v2.94 ผู้ทดสอบที่ใช้ได้โดยไม่ต้องพิมพ์ สั่งสินค้าเทส (คั่นด้วย ,) */
var LOTP_ON = true, LOTP_ALL = false, LOTP_TTL = 7200, LOTP_ACT = 1800;
var LOTP_OK = 'รับทราบครับ 🙏', LOTP_SUM = 'สรุปก่อนใส่ตะกร้า', LOTP_DONE = 'ใส่ตะกร้าแล้ว';

function lotpIsMsg_(t){ return /(^|\n)\s*#PROMO\s+\d/.test(String(t||'')); }
function lotpIsPb_(pb){ return /^lot\|p(q|v|n|s|f|ok|e)\|/.test(pb||''); }
function lotpAllowed_(C,uid){
  if(LOTP_ALL || C.get('lot_s_'+uid) || (','+LOTP_TEST_UIDS.replace(/\s/g,'')+',').indexOf(','+uid+',')>=0) return true;
  try{ return (','+(PropertiesService.getScriptProperties().getProperty('LOTP_UIDS')||'').replace(/\s/g,'')+',').indexOf(','+uid+',')>=0; }catch(e){ return false; }
}

/* เรียกจาก lotHandle_ ก่อนเช็คโหมดทดสอบ · คืน true = จัดการแล้ว (หรือตั้งใจเงียบ) */
function lotpRoute_(ev, uid, text, pb){
  if(!LOTP_ON) return false;
  var C=CacheService.getScriptCache(), isM=text&&lotpIsMsg_(text), isP=lotpIsPb_(pb), act=text&&!isM&&C.get('lot_pa_'+uid);
  if(!isM && !isP && !act) return false;
  if(!lotpAllowed_(C,uid)) return false;                       // ยังไม่เปิดให้คนนี้ = ปล่อยไปทางเดิม (เงียบ)
  if(isP){ var dk='lot_t_'+uid+'_'+pb; if(C.get(dk)) return true; C.put(dk,'1',4); }
  var x, out;
  try{
    if(act && !isP){ var s0=lotpGet_(C,uid,act); if(!s0){ C.remove('lot_pa_'+uid); return false; } }
    try{ UrlFetchApp.fetch('https://api.line.me/v2/bot/chat/loading/start', { method:'post', contentType:'application/json', headers:{ Authorization:'Bearer '+LINE_TOKEN }, payload:JSON.stringify({chatId:uid,loadingSeconds:10}), muteHttpExceptions:true }); }catch(e){}
    var sh=isM ? lotShop_(uid) : null;
    if(!sh){ var st=lotpGet_(C,uid,isP?pb.split('|')[2]:act); sh=st?st.sh:null; }
    if(!sh){ lotpReply_(ev,uid,[lotText_('โปรนี้หมดเวลาเลือกแล้ว แตะโปรจากการ์ดใหม่อีกครั้งครับ')]); return true; }
    x=lotCtx_(sh.wh); x.uid=uid; x.C=C; x.s=sh; x.cart=lotReadCart_(x);
    out = isM ? lotpStart_(x,text) : isP ? lotpPost_(x,pb.split('|')) : lotpTyped_(x,text);
  }catch(e){ Logger.log('[lotp] '+e); out=[lotText_('ขออภัยครับ ระบบสั่งโปรขัดข้อง เดี๋ยวเซลล์ติดต่อกลับ')]; }
  if(out===null){ C.remove('lot_pa_'+uid); return false; }      // พิมพ์เรื่องอื่นกลางทาง = ออกจากโหมดโปร ส่งต่อแอดมินตามปกติ
  if(out && out.length) lotpReply_(ev,uid,out);
  return true;
}
/* ตอบ + ส่งสำเนาเข้า One Chat (ทุกข้อความ/การ์ด) */
function lotpReply_(ev,uid,msgs){
  msgs=msgs.slice(0,5);
  var r=UrlFetchApp.fetch('https://api.line.me/v2/bot/message/reply', { method:'post', contentType:'application/json', headers:{ Authorization:'Bearer '+LINE_TOKEN },
    payload:JSON.stringify({ replyToken:ev.replyToken, messages:msgs }), muteHttpExceptions:true });
  if(r.getResponseCode()!==200){ Logger.log('[lotp reply] '+r.getResponseCode()+' '+r.getContentText()); try{ CacheService.getScriptCache().put('lot_err', new Date().toISOString()+' P '+r.getResponseCode()+' '+r.getContentText().slice(0,800), 21600); }catch(e){} return; }
  var ids=[]; try{ ids=(JSON.parse(r.getContentText()).sentMessages||[]).map(function(m){return m&&m.id;}); }catch(e){}
  msgs.forEach(function(m,i){ var one=JSON.stringify({sentMessages:[{id:ids[i]||null}]});
    try{ if(m.type==='flex') sendCardToRTN_(uid,m,one); else if(m.type==='text') sendTextToRTN_(uid,[m.text],one); }catch(e){} });
}

/* ---------- อ่านข้อความ ---------- */
function lotpParse_(t){
  var L=String(t).split('\n').map(function(s){return s.trim();}).filter(Boolean), pl=L.filter(function(l){return /^#PROMO\s/.test(l);})[0]||'';
  var kv={}; pl.replace(/(\w)=(\S+)/g,function(_,k,v){ kv[k]=v; });
  var codes=((/^#PROMO\s+([\d.]+)/.exec(pl)||[])[1]||'').split('.').filter(function(c){return /^\d{6,20}$/.test(c);}).slice(0,20);
  var head=(L[0]||'').replace(/^[^\wก-๛]*สั่งโปร\s*/,'').replace(/\s*\(?คละรส\)?\s*$/,'').trim();
  var gm=/แถม\s*(.+)$/.exec(L.filter(function(l){return /^ซื้อ/.test(l);})[0]||'');
  return { title:/^#PROMO/.test(head)?'':head, codes:codes, need:+(kv.n||0)||0, u:kv.u||'', w:kv.w||'', gift:gm?gm[1].trim():'' };
}
function lotpKey_(codes){ var t=codes.slice().sort().join('.'), h=0; for(var i=0;i<t.length;i++) h=(h*31+t.charCodeAt(i))>>>0; return h.toString(36); }
function lotpGet_(C,uid,id){ var r=id&&C.get('lot_pr_'+uid+'_'+id); return r?JSON.parse(r):null; }
function lotpPut_(x,s){ x.C.put('lot_pr_'+x.uid+'_'+s.id, JSON.stringify(s), LOTP_TTL); x.C.put('lot_pa_'+x.uid, s.id, LOTP_ACT); }
function lotpP_(x,s,k){ return x.BY[s.v[k]]; }
function lotpW_(x,s){ return s.w || lotUn_(lotpP_(x,s,0),s.lv); }
function lotpQ_(s){ var a=0; for(var k in s.pk) a+=s.pk[k]; return a; }
function lotpBaht_(x,s){ var a=0; for(var k in s.pk){ var p=lotpP_(x,s,+k); a+=lotPrice_(x,p,s.lv,s.pk[k])*s.pk[k]; } return a; }
function lotpGot_(x,s){ return !s.need ? null : s.u==='บาท' ? lotpBaht_(x,s)>=s.need : lotpQ_(s)>=s.need; }
function lotpQR_(msg,items){ if(items.length) msg.quickReply={ items:items.slice(0,13).map(function(i){ return { type:'action', action:{ type:'postback', label:String(i[0]).slice(0,20), data:i[1], displayText:String(i[2]||i[0]).slice(0,300) } }; }) }; return msg; }
/* ชื่อรส = ส่วนที่ต่างกัน (ตัดคำหน้า/หลังที่เหมือนกันทุกตัว) */
function lotpLabels_(names){
  if(names.length<2) return names.slice();
  var T=names.map(function(n){return String(n).trim().split(/\s+/);}), a=0, b=0, min=Math.min.apply(null,T.map(function(t){return t.length;}));
  while(a<min-1 && T.every(function(t){return t[a]===T[0][a];})) a++;
  while(b<min-a-1 && T.every(function(t){return t[t.length-1-b]===T[0][T[0].length-1-b];})) b++;
  var L=T.map(function(t){ return t.slice(a,t.length-b).join(' '); });
  var seen={}; return L.some(function(l){ if(!l || seen[l]) return true; seen[l]=1; return false; }) ? names.slice() : L;
}

/* ---------- เริ่ม ---------- */
function lotpStart_(x,t){
  var P=lotpParse_(t), ps=[], seen={}, lv='';
  P.codes.forEach(function(c){ var p=x.BY[c]; if(!p || seen[p.name]) return; var l=p.lv[c]; if(!lv) lv=l; if(l!==lv) return; seen[p.name]=1; ps.push(p); });
  if(!ps.length) return [lotText_('ขออภัยครับ โปรนี้หาสินค้าไม่เจอ เดี๋ยวเซลล์ติดต่อกลับ')];
  var all=ps.length; ps=ps.filter(function(p){ return lotSells_(x,p) && lotPrice_(x,p,lv,1)>0; });
  if(!ps.length) return [lotText_('ขออภัยครับ สินค้าโปรนี้ยังไม่มีขายในคลังที่ส่งให้ร้าน ('+x.s.wh+') เดี๋ยวเซลล์ติดต่อกลับ')];
  var s={ id:Date.now().toString(36), key:lotpKey_(P.codes), sh:x.s, title:P.title||ps[0].name, gift:P.gift, need:P.need, u:P.u, w:P.w, lv:lv,
    mix:ps.length>1, v:ps.map(function(p){return p.code[lv];}), lab:lotpLabels_(ps.map(function(p){return p.name;})), drop:all-ps.length, pk:{}, cur:null };
  lotpPut_(x,s);
  return s.mix ? lotpMixAsk_(x,s,true) : lotpOneAsk_(x,s);
}
function lotpNeedTxt_(x,s){ return !s.need ? '' : s.u==='บาท' ? 'ซื้อครบ '+lotBaht_(s.need)+' ได้ของแถม' : 'ครบ '+s.need+' '+lotpW_(x,s)+' ได้ของแถม'; }
function lotpLogin_(x){ return x.s.shop ? [] : [lotT_('ไลน์นี้ยังไม่ได้ผูกร้าน · ราคาเป็นค่าประมาณ',{size:'xxs',color:'#a87800'}),{ type:'button', height:'sm', style:'secondary', action:{ type:'uri', label:'ลงทะเบียน / เข้าสู่ระบบ ROO', uri:LOT_LIFF } }]; }
/* รสเดียว: ถามจำนวน */
function lotpOneAsk_(x,s){
  var p=lotpP_(x,s,0), w=lotpW_(x,s), b=[lotT_(LOTP_OK+' '+p.name,{weight:'bold',size:'md',color:'#011e3e'})], hint=[];
  if(s.need) hint.push(lotpNeedTxt_(x,s)+(s.gift?' ('+s.gift+')':''));
  if(s.lv==='CS'){ var T=lotTiers_(x,p); T.forEach(function(q,i){ if(i) hint.push(q.m+' '+w+'ขึ้นไป '+w+'ละ '+lotBaht_(q.v)); }); if(T[0]) hint.unshift(w+'ละ '+lotBaht_(T[0].v)); }
  else hint.unshift(w+'ละ '+lotBaht_(lotPrice_(x,p,s.lv,1)));
  b.push(lotT_('ต้องการกี่'+w+'ครับ?',{weight:'bold',size:'md'}));
  hint.forEach(function(h,i){ b.push(lotT_(h,{size:'sm',color:i===0&&s.need?'#1e8449':'#555555'})); });
  if(!p.st[x.W]) b.push(lotT_('ของในคลังอาจหมด',{size:'xxs',color:'#c0392b'}));
  b.push(lotT_('แตะปุ่มด้านล่าง หรือพิมพ์จำนวนได้เลย เช่น 30',{size:'xs',color:'#888888'}));
  b=b.concat(lotpLogin_(x));
  var bb={ type:'bubble', size:'kilo', body:lotBox_(b,'sm',{paddingAll:'14px'}) }, im=lotImg_(p); if(im) bb.hero=im;
  return [lotpQR_(lotFlex_(LOTP_OK+' '+p.name+' ต้องการกี่'+w+'ครับ?',bb), lotpQtyOpts_(x,s,'lot|pq|'+s.id+'|'))];
}
function lotpQtyOpts_(x,s,pre){
  var w=lotpW_(x,s), O=[], seen={}, nb=s.u!=='บาท'&&s.need>0;
  (nb?[[s.need,' (ได้ของแถม)']]:[]).concat([[20,''],[10,''],[5,''],[1,'']]).forEach(function(o){ if(o[0]>0 && !seen[o[0]] && O.length<4){ seen[o[0]]=1; O.push([o[0]+' '+w+o[1],pre+o[0],o[0]+' '+w]); } });
  return O;
}
/* คละรส: ข้อความถาม + การ์ดรายการรส (แตะได้) */
function lotpMixAsk_(x,s,first){
  var w=lotpW_(x,s), q=lotpQ_(s), lines=[];
  if(first) lines.push(LOTP_OK+' '+s.title,'โปรนี้คละรสได้ครับ'+(s.need&&s.u!=='บาท'?' รวมให้ครบ '+s.need+' '+w:s.need?' '+lotpNeedTxt_(x,s):''));
  else lines.push(LOTP_OK+' เลือกแล้ว '+q+(s.need&&s.u!=='บาท'?' / '+s.need+' '+w+' · ขาดอีก '+Math.max(0,s.need-q)+' '+w:' '+w));
  lines.push('เอารสไหนกี่'+w+'ครับ? พิมพ์ได้เลย เช่น "'+s.lab.slice(0,2).map(function(l,i){return l+' '+(i?20:30);}).join(' ')+'"');
  lines.push('มี: '+s.lab.join(' · '));
  if(first && s.drop) lines.push('(อีก '+s.drop+' รสยังไม่มีขายในคลังนี้)');
  var Q=s.lab.map(function(l,k){ return [l,'lot|pv|'+s.id+'|'+k,l]; }).slice(0,11);
  if(q) Q.push(['ดูสรุป','lot|ps|'+s.id,'ดูสรุป']);
  var out=[];
  if(first){
    var b=[lotT_(s.title,{weight:'bold',size:'md',color:'#011e3e'})];
    if(s.gift) b.push(lotT_('🎁 '+lotpNeedTxt_(x,s)+' · แถม '+s.gift,{size:'xs',color:'#1e8449'}));
    s.v.forEach(function(c,k){ var p=x.BY[c]; b.push(lotPick_(x,s.lab[k],lotBaht_(lotPrice_(x,p,s.lv,1))+'/'+w+(p.st[x.W]?'':' · อาจหมด'),p,'lot|pv|'+s.id+'|'+k)); });
    b=b.concat(lotpLogin_(x));
    out.push(lotFlex_(LOTP_OK+' '+s.title+' เลือกรส',{ type:'bubble', size:'mega', body:lotBox_(b,'sm',{paddingAll:'14px'}) }));
  }
  out.push(lotpQR_(lotText_(lines.join('\n')),Q));
  return out;
}
function lotpMixV_(x,s,k){
  var w=lotpW_(x,s), R=s.need&&s.u!=='บาท' ? s.need-lotpQ_(s)+(s.pk[k]||0) : 0, O=[], seen={};
  [R,10,5,1].forEach(function(n){ if(n>0 && !seen[n] && O.length<4){ seen[n]=1; O.push([n+' '+w+(n===R?' (ครบโปร)':''),'lot|pn|'+s.id+'|'+k+'|'+n,s.lab[k]+' '+n+' '+w]); } });
  s.cur=k; lotpPut_(x,s);
  return [lotpQR_(lotText_(LOTP_OK+' '+s.lab[k]+' กี่'+w+'ครับ?'+(R>0?' (ขาดอีก '+R+' '+w+')':'')+'\nแตะปุ่ม หรือพิมพ์จำนวนได้เลย'),O)];
}
/* ---------- สรุป ---------- */
function lotpSum_(x,s){
  var w=lotpW_(x,s), q=lotpQ_(s), tot=lotpBaht_(x,s), got=lotpGot_(x,s), rows=[];
  Object.keys(s.pk).forEach(function(k){ var n=s.pk[k]; if(!(n>0)) return; var p=lotpP_(x,s,+k), u=lotPrice_(x,p,s.lv,n), c=[];
    if(p.img) c.push({ type:'image', url:'https://lh3.googleusercontent.com/d/'+p.img+'=w200', size:'xxs', aspectMode:'fit', flex:0 });
    c.push({ type:'box', layout:'vertical', flex:1, contents:[lotT_(p.name,{size:'sm',weight:'bold'}),lotRow_(n+' '+w+' × '+lotBaht_(u),lotBaht_(u*n))] });
    rows.push({type:'separator'},{ type:'box', layout:'horizontal', spacing:'md', contents:c }); });
  var short = s.u==='บาท' ? lotBaht_(Math.max(0,s.need-tot)) : Math.max(0,s.need-q)+' '+w;
  var gl = got===null ? [] : [lotT_(got?'🎁 ได้ของแถม'+(s.gift?': '+s.gift:''):'ยังไม่ได้ของแถม · ขาดอีก '+short,{size:'sm',weight:'bold',color:got?'#1e8449':'#c0392b'})];
  var body=rows.concat([{type:'separator'}],gl,[lotRow_('รวม',lotBaht_(tot)),lotT_('ของแถมใส่ให้ใน ROO ตอนยืนยันสั่ง · ราคาจริงยืนยันใน ROO',{size:'xxs',color:'#888888'})]);
  var ft=[lotBtn_('✓ ยืนยัน ใส่ตะกร้า','lot|pok|'+s.id,'primary','ยืนยัน ใส่ตะกร้า'),lotBtn_('แก้จำนวน','lot|pe|'+s.id,'secondary','แก้จำนวน')];
  if(got===false && s.u!=='บาท') ft.push(lotBtn_('เพิ่มให้ครบ '+s.need+' '+w,'lot|pf|'+s.id,'secondary','เพิ่มให้ครบ '+s.need+' '+w));
  return [lotFlex_(LOTP_SUM+' '+lotBaht_(tot),{ type:'bubble', size:'mega',
    header:{ type:'box', layout:'vertical', backgroundColor:'#011e3e', paddingAll:'12px', contents:[lotT_(LOTP_SUM,{weight:'bold',size:'md',color:'#fcb70f'})] },
    body:lotBox_(body,'sm',{paddingAll:'14px'}), footer:lotBox_(ft,'sm') })];
}
/* ใส่จำนวน: k=null = รสเดียว · k = รสที่ k */
function lotpSet_(x,s,k,n){
  if(!(n>0) || n%1 || n>=10000) return [lotText_(LOTP_OK+' จำนวนต้องเป็นเลขเต็ม 1-9999 ครับ')];
  if(!s.mix){ s.pk={0:n}; lotpPut_(x,s); return lotpSum_(x,s); }
  s.pk[k]=n; s.cur=null; lotpPut_(x,s);
  return lotpGot_(x,s)===false ? lotpMixAsk_(x,s,false) : lotpGot_(x,s) ? lotpSum_(x,s) : lotpMixAsk_(x,s,false);
}
function lotpPost_(x,a){
  var op=a[1], s=lotpGet_(x.C,x.uid,a[2]);
  if(!s) return [lotText_('โปรนี้หมดเวลาเลือกแล้ว แตะโปรจากการ์ดใหม่อีกครั้งครับ')];
  if(op==='pq') return lotpSet_(x,s,null,+a[3]);
  if(op==='pn') return lotpSet_(x,s,+a[3],+a[4]);
  if(op==='pv') return lotpMixV_(x,s,+a[3]);
  if(op==='ps') return lotpQ_(s) ? lotpSum_(x,s) : lotpMixAsk_(x,s,false);
  if(op==='pe'){ s.pk={}; s.cur=null; lotpPut_(x,s); return s.mix ? lotpMixAsk_(x,s,false) : lotpOneAsk_(x,s); }
  if(op==='pf'){ if(!s.mix) return lotpSet_(x,s,null,s.need); lotpPut_(x,s); return lotpMixAsk_(x,s,false); }
  if(op==='pok'){
    var ck='pr'+s.key, E=[];   /* คีย์ตามชุดบาร์โค้ดของโปร = แตะโปรเดิมซ้ำแล้วยืนยันใหม่ ทับของเดิม ไม่เบิ้ล */
    x.cart.slice().forEach(function(c){ if(c.d[ck]!=null){ delete c.d[ck]; lotPutLine_(x,c); } });
    Object.keys(s.pk).forEach(function(k){ var n=s.pk[k], p=lotpP_(x,s,+k); if(!(n>0) || !p) return; var l=lotLine_(x,p,s.lv); l.d[ck]=n; lotPutLine_(x,l); E.push(l); });
    if(!E.length) return [lotText_(LOTP_OK+' ยังไม่ได้เลือกจำนวนครับ')];
    x.C.remove('lot_pa_'+x.uid);
    var b=[lotT_(LOTP_DONE+' '+E.length+' รายการ 🛒',{weight:'bold',size:'md',color:'#011e3e'})];
    E.forEach(function(c){ var p=x.NAME[c.p], u=lotPrice_(x,p,c.lv,c.n); b.push(lotT_(p.name,{size:'sm'}),lotRow_(c.n+' '+lotUn_(p,c.lv)+' × '+lotBaht_(u),lotBaht_(u*c.n))); });
    b.push({type:'separator'},lotRow_('ตะกร้าแชท '+x.cart.length+' รายการ',lotBaht_(lotTotal_(x))));
    var op1=lotOpen_(x).slice(0,1); if(op1[0]) op1[0].action.label='เปิดตะกร้า ROO';
    return [lotFlex_(LOTP_DONE+' '+E.length+' รายการ 🛒',{ type:'bubble', size:'kilo', body:lotBox_(b,'sm',{paddingAll:'14px'}), footer:lotBox_(op1.concat([lotBtn_('ดูตะกร้า','lot|cart')]),'sm') })];
  }
  return [lotText_('ปุ่มนี้เป็นของการ์ดรุ่นเก่า แตะโปรจากการ์ดใหม่อีกครั้งครับ')];
}
/* พิมพ์ระหว่างโหมดโปร: ตัวเลข = จำนวน · "มะพร้าว 30 ดั้งเดิม 20" = รายรส · อ่านไม่ออก = null (ออกจากโหมดโปร) */
function lotpTyped_(x,t){
  var s=lotpGet_(x.C,x.uid,x.C.get('lot_pa_'+x.uid)); if(!s) return null;
  t=String(t).trim().replace(/\s*(ครับ|คับ|ค่ะ|คะ|ค่า|จ้า)$/,'');
  var UW='(?:ลัง|ถาด|แพ็ค|แพ็ก|แพค|ชิ้น|ขวด|กล่อง|หีบ|'+(s.w||'ลัง').replace(/[.*+?^${}()|[\]\\]/g,'')+')?';
  var num=new RegExp('^(?:เอา\\s*)?(\\d{1,4})\\s*'+UW+'$').exec(t);
  if(num){ if(!s.mix) return lotpSet_(x,s,null,+num[1]); if(s.cur!=null) return lotpSet_(x,s,s.cur,+num[1]); return [lotText_(LOTP_OK+' รสไหน '+num[1]+' '+lotpW_(x,s)+'ครับ? พิมพ์ชื่อรสพร้อมจำนวน เช่น "'+s.lab[0]+' '+num[1]+'"')]; }
  if(!s.mix) return null;
  var re=new RegExp('([^\\d,\\n]+?)\\s*(\\d{1,4})\\s*'+UW,'g'), m, hit=0, bad=[], LL=s.lab.map(function(l){ return x.LO.loose(l).replace(/^รส/,''); });
  while((m=re.exec(t))){
    var w=x.LO.loose(m[1].replace(/^(?:และ|กับ|เอา|,)\s*/,'')).replace(/^รส/,''); if(!w) continue;
    var k=LL.map(function(l,i){ return (l.indexOf(w)>=0 || w.indexOf(l)>=0) ? i : -1; }).filter(function(i){return i>=0;});
    if(k.length===1){ s.pk[k[0]]=+m[2]; hit++; } else bad.push(m[1].trim());
  }
  if(!hit && !bad.length) return null;
  s.cur=null; lotpPut_(x,s);
  var out=[]; if(bad.length) out.push(lotText_(LOTP_OK+' ไม่แน่ใจว่า "'+bad.join('", "')+'" คือรสไหน\nมี: '+s.lab.join(' · ')));
  if(!hit) return out;
  return out.concat(lotpGot_(x,s)===false ? lotpMixAsk_(x,s,false) : lotpSum_(x,s));
}
