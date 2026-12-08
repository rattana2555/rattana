/****************************************************************
 * 🧪 สั่งสินค้าในแชท LINE OA — โหมดทดสอบ (v2.80 · 03/12)
 * เปิดด้วยการพิมพ์ "สั่งสินค้าเทส" ตรงเป๊ะเท่านั้น · มีผลเฉพาะ LINE คนนั้น 1 ชม. (ต่ออายุเมื่อใช้)
 * คนอื่นที่ไม่ได้พิมพ์ = ไม่ตอบอะไรเลย (อ่านแคช 1 ครั้งแล้วจบ)
 * ไม่เขียนชีท/ออเดอร์ใด ๆ — ตะกร้าอยู่ใน CacheService แล้วส่งต่อเข้า ROO ด้วยลิงก์ ?add=
 * ปิดทั้งระบบ: LOT_ON = false แล้ว deploy
 ****************************************************************/
var LOT_ON = true, LOT_WORD = 'สั่งสินค้าเทส', LOT_END = 'จบเทส', LOT_TTL = 3600, LOT_LIFF = 'https://liff.line.me/2010518208-qWNksPcn';
var LOT_UN = { CS:'ลัง', PA:'แพ็ค', EA:'ชิ้น' };

/* เรียกจาก handleLineWebhook ทุก event · คืนทันทีถ้าไม่เกี่ยว */
function lotHandle_(ev){
  if(!LOT_ON || !ev || !ev.replyToken || !ev.source || ev.source.type !== 'user') return;
  if(ev.deliveryContext && ev.deliveryContext.isRedelivery) return;
  var uid = ev.source.userId, text = '', pb = '';
  if(ev.type === 'message' && ev.message && ev.message.type === 'text') text = String(ev.message.text||'').trim();
  else if(ev.type === 'postback' && ev.postback && /^lot\|/.test(ev.postback.data||'')) pb = ev.postback.data;
  if(!text && !pb) return;
  if(lotpRoute_(ev, uid, text, pb)) return;   /* 🎁 v2.93 สั่งโปรจากการ์ด #PROMO (line-promo-order.js) */
  var C = CacheService.getScriptCache(), sk = 'lot_s_'+uid, s = null;
  if(text === LOT_WORD){
    s = lotShop_(uid); C.put(sk, JSON.stringify(s), LOT_TTL);
    lotClear_(C,uid);
    lotReply_(ev, [lotText_('เปิดโหมดทดสอบสั่งสินค้าแล้ว\n'
      + (s.shop ? 'ร้าน: '+s.shop+(s.code?' ('+s.code+')':'') : 'LINE นี้ยังไม่ผูกร้านในผู้ติดตาม')
      + '\nคลังส่ง: '+s.wh+(s.guess?' (หาคลังไม่เจอ ใช้ '+s.wh+' ไปก่อน)':'')
      + '\n\nพิมพ์สินค้าที่จะสั่งได้เลย เช่น\nกระทิงใหญ่ 5 ลัง ช้างยาว 10 ถาด\n\nพิมพ์ "ดูตะกร้า" ดูของที่เลือก · พิมพ์ "'+LOT_END+'" เพื่อออก\nกดใส่ตะกร้าแล้วกด เปิด ROO เพื่อยืนยัน (แก้จำนวนได้ใน ROO)\nราคาในแชทเป็นราคาปกติ ราคาจริงยืนยันใน ROO')]);
    try{ lotLoad_(s.wh); }catch(e){ Logger.log('[lot] '+e); }      // อุ่นแคชสินค้าไว้ก่อน ข้อความแรกจะได้ไม่ช้า
    return;
  }
  var raw = C.get(sk); if(!raw){ if(pb) lotReply_(ev, [lotText_('หมดเวลาทดสอบแล้ว พิมพ์ '+LOT_WORD+' เพื่อเริ่มใหม่')]); return; }
  s = JSON.parse(raw);
  if(text === LOT_END){ C.remove(sk); lotClear_(C,uid); lotReply_(ev, [lotText_('ออกจากโหมดทดสอบแล้ว')]); return; }
  C.put(sk, raw, LOT_TTL);
  if(pb && pb.split('|')[1]==='x'){ var xa=pb.split('|'); C.put(lotXKey_(uid,xa[2],xa[3]),'1',7200); return; }   // แตะเลือก = จำเงียบ ๆ ไม่ตอบ
  /* กดปุ่มเดิมรัว ๆ = ทำครั้งเดียว */
  if(pb){ var dk='lot_t_'+uid+'_'+pb; if(C.get(dk)) return; C.put(dk,'1',4); }
  try{ UrlFetchApp.fetch('https://api.line.me/v2/bot/chat/loading/start', { method:'post', contentType:'application/json', headers:{ Authorization:'Bearer '+LINE_TOKEN }, payload:JSON.stringify({chatId:uid,loadingSeconds:10}), muteHttpExceptions:true }); }catch(e){}   // จุด ... ให้รู้ว่ากำลังทำ
  var x;
  try{ x = lotCtx_(s.wh); }
  catch(e){ Logger.log('[lot] '+e); lotReply_(ev, [lotText_('โหลดรายการสินค้าไม่ได้ ลองพิมพ์ใหม่อีกครั้ง')]); return; }
  x.uid = uid; x.C = C; x.s = s;
  x.cart = lotReadCart_(x);
  var out = pb ? lotPost_(x, pb.split('|')) : lotText2_(x, text);
  if(out && out.length) lotReply_(ev, out);
}

function lotShop_(uid){
  var shop = '', code = '';
  try{
    var sh = getFollowersSheet_(), row = findFollowerRow_(sh, uid);
    if(row > 0){ var v = sh.getRange(row, FOLLOWER_SHOP_COL, 1, 2).getValues()[0]; shop = String(v[0]||'').trim(); code = _folCode_(v[1]); }
    if(!shop){ var m = buildUidToShopMap_()[uid]; if(m){ shop = m.n; code = m.k; } }
  }catch(e){ Logger.log('[lot shop] '+e); }
  var wh = '';
  try{ if(shop || code) wh = resolveShipWh_(code, shop, '', '', '', uid); }catch(e){}
  if(wh === 'C4') wh = 'W4';
  var ok = /^W[1-4]$/.test(wh);
  return { shop:shop, code:code, wh: ok ? wh : 'W1', guess: !ok };
}

/* ---------- สินค้า (Stocksync สาธารณะ) → แคช gzip แบ่งก้อน 1 ชม. ---------- */
function lotCsv_(u){ var r = UrlFetchApp.fetch(u, { muteHttpExceptions:true }); if(r.getResponseCode() !== 200) throw new Error('HTTP '+r.getResponseCode()); return Utilities.parseCsv(r.getContentText('UTF-8')); }
function lotNum_(v){ return parseFloat(String(v||'').replace(/,/g,'')) || 0; }
function lotLoad_(wh){
  var C = CacheService.getScriptCache(), K = 'lot_p_'+wh+'_', n = +(C.get(K+'n')||0);
  if(n){
    var ks = []; for(var i=0;i<n;i++) ks.push(K+i);
    var g = C.getAll(ks), b = ''; for(i=0;i<n;i++){ if(!g[ks[i]]){ b=''; break; } b += g[ks[i]]; }
    if(b) try{ return JSON.parse(Utilities.ungzip(Utilities.newBlob(Utilities.base64Decode(b),'application/x-gzip')).getDataAsString('UTF-8')); }catch(e){}
  }
  var R = lotCsv_('https://docs.google.com/spreadsheets/d/16mYDqAqqJma-_0vCIAajy6bcjdOZ7F6VagxkdkqAB2I/gviz/tq?gid=635140262&headers=1&tqx=out:csv&tq='
    + encodeURIComponent('select A,B,D,H,J,K,M,BE,R,CV,AR,AV,AZ,AY,AX,AW,CL,CM,CN,CO,CQ,CR,CS,CT,CU,BD,BN,BO,BP,BQ,BR'));
  if(R.length < 1000 || !/PRODUCT NAME/i.test(R[0][0])) throw new Error('Stocksync ไม่ครบ');
  var D = lotBuild_(+wh.slice(1)-1, R.slice(1),
    lotCsv_('https://docs.google.com/spreadsheets/d/1CqHARklgveAeJ6rTkNeyUSku__puTiNE7-c6ebn93W8/export?format=csv&gid=792656094'),
    lotCsv_('https://docs.google.com/spreadsheets/d/18RSfuDdCadccWS_3v_Ggi70_X8FGEIVGrGUedkQLYUw/export?format=csv&gid=336045996'));
  try{
    var z = Utilities.base64Encode(Utilities.gzip(Utilities.newBlob(JSON.stringify(D),'application/json')).getBytes()), o = {}, k = 0;
    for(var p=0;p<z.length;p+=95000) o[K+(k++)] = z.substr(p,95000);
    C.putAll(o, 3600); C.put(K+'n', String(k), 3500);
  }catch(e){ Logger.log('[lot cache] '+e); }
  return D;
}
function lotBuild_(W, R, O, E){
  var LO = lotEngine_(), keep = {}, NAME = {}, P = [];
  lotSeed_().forEach(function(r){ if(r.code) keep[r.code]=1; (String(r.cand||'').match(/\d{6,14}/g)||[]).forEach(function(c){ keep[c]=1; }); if(r.name) keep[LO.key(r.name)]=1; });
  var eh = (E[0]||[]).map(function(x){return x.trim();}), ec = eh.indexOf('CAT SIZE'), ek = eh.indexOf('Allow_EA'), EAS = {};
  if(ec>=0 && ek>=0) E.slice(1).forEach(function(r){ var z=String(r[ec]||'').trim().toLowerCase(); if(String(r[ek]||'').trim() && z && z!=='ไม่กำหนดขนาด') EAS[z]=1; });
  R.forEach(function(r){
    var name = String(r[0]||'').trim(); if(!name) return;
    var st = [r[26],r[27],r[28], (lotNum_(r[29])>0||lotNum_(r[30])>0)?1:0].map(function(v){ return lotNum_(v)>0?1:0; });
    var ib = [r[20],r[21],r[22],r[23]||r[24]].map(function(v){ return String(v||'').trim()?1:0; });
    var must = keep[r[1]]||keep[r[2]]||keep[r[3]]||keep[LO.key(name)];
    if(!must && !(st[W] && ib[W] && (lotNum_(r[12])||lotNum_(r[14])||lotNum_(r[15])))) return;
    var p = { name:name, code:{EA:r[1],PA:r[2],CS:r[3]}, unit:{EA:r[4],PA:r[5],CS:r[6]}, pallet:lotNum_(r[8]), img:(String(r[9]).match(/[-\w]{25,}/)||[''])[0],
      pr:{'S01 CS':lotNum_(r[10]),'S02 CS':lotNum_(r[11]),'S03 CS':lotNum_(r[12]),'S03 PA':lotNum_(r[14]),'S03 EA':lotNum_(r[15])},
      rank:[r[16],r[17],r[18],r[19]], ib:ib, st:st, ea: EAS[String(r[7]||'').trim().toLowerCase()]?1:0 };
    var bd = String(r[25]||'').trim(), nm = (String(r[7]||'').match(/\d+(?:\.\d+)?/)||[''])[0];
    if(bd && !/ไม่กำหนด/.test(bd) && nm){ p.fam = LO.key(bd)+'|'+nm; p.famName = bd+' '+nm; p.brandL = LO.loose(bd); }
    P.push(p); NAME[LO.key(name)] = p;
  });
  var h = (O[0]||[]).map(function(x){return x.trim();}), ni = h.indexOf('PRODUCT NAME');
  if(ni>=0) O.slice(1).forEach(function(r){ var p = NAME[LO.key(r[ni]||'')]; if(p) for(var k in p.pr){ var i=h.indexOf('PRICE '+k); if(i>=0 && String(r[i]).trim()!=='') p.pr[k]=lotNum_(r[i]); } });
  return P;
}
function lotCtx_(wh, P){
  var LO = lotEngine_(), x = { LO:LO, P:P||lotLoad_(wh), W:+wh.slice(1)-1, BY:{}, NK:{}, NAME:{} }, rows = [];
  x.P.forEach(function(p){ p.lv = {}; ['EA','PA','CS'].forEach(function(l){ if(p.code[l]){ p.lv[p.code[l]]=l; x.BY[p.code[l]]=p; } }); x.NK[LO.key(p.name)]=p; x.NAME[p.name]=p; });
  lotSeed_().forEach(function(r){
    var bn = x.NK[LO.key(r.name||'')], bc = x.BY[r.code], p = bn&&(bn.lv[r.code]||!bc)?bn:bc, un = r.flag==='เช็ค';
    if(p && r.name && LO.key(p.name)!==LO.key(r.name)) un = true;
    if(!p){ var m = String(r.cand||'').match(/\((\d{6,14})\)/); p = m&&x.BY[m[1]]||null; un = true; }
    rows.push({ alias:r.alias, code:r.code, name:r.name, flag:r.flag, why:r.why, cand:r.cand, p:p, unsure:un });
  });
  LO.sell = function(p){ return lotSells_(x,p) && p.st[x.W] && lotUnits_(x,p).length>0; };
  x.DICT = LO.build(rows);
  return x;
}
function lotSells_(x,p){ return !!p.ib[x.W]; }
function lotTiers_(x,p){
  var a=p.pr['S01 CS'], b=p.pr['S02 CS'], c=p.pr['S03 CS']; if(!c) return [];
  var k=String(p.rank[x.W]||'').trim().toUpperCase(); if(!k) p.rank.some(function(r){ return (k=String(r||'').trim().toUpperCase()); });
  var raw = k==='A'?[[1,c],[10,b],[p.pallet>0?p.pallet:10,a]]:(k==='B'||k==='C')?[[1,c],[5,b],[10,a]]:[[1,c],[2,b],[5,a]], t=[];
  raw.forEach(function(r){ if(r[1]>0 && !t.some(function(q){return q.m===r[0];})) t.push({m:r[0],v:r[1]}); });
  t.sort(function(q,w){return q.m-w.m;});
  return t.filter(function(q,i){ return !i || t[i-1].v!==q.v; });
}
function lotPrice_(x,p,lv,n){
  if(lv==='CS'){ var t=lotTiers_(x,p), c=t[0]; t.forEach(function(q){ if(n>=q.m) c=q; }); return c?c.v:0; }
  if(lv==='EA' && !p.ea) return 0;
  return p.pr['S03 '+lv]||0;
}
function lotUnits_(x,p){ return ['CS','PA','EA'].filter(function(l){ return p.code[l] && lotPrice_(x,p,l,1)>0; }); }
function lotUn_(p,lv){ return (String(p.unit[lv]||'').match(/^[ก-๛]+/)||[LOT_UN[lv]||''])[0]; }
function lotBaht_(n){ return '฿'+(Math.round(n*100)/100).toString().replace(/\B(?=(\d{3})+(?!\d))(?<!\.\d*)/g,','); }
function lotReady_(x,it){ return it.ok && !it.needUnit && !it.added && it.n>0 && it.n%1===0 && it.n<10000 && lotSells_(x,x.NAME[it.c[0]]) && lotPrice_(x,x.NAME[it.c[0]],it.lv,it.n)>0; }

/* ---------- ข้อความ / ปุ่ม ---------- */
function lotText2_(x, t){
  if(/^(ขอ)?(ดู)?(ตะกร้า|ตระกร้า)(หน่อย)?(ครับ|ค่ะ|คะ)?$/.test(t.replace(/\s/g,''))) return lotCart_(x);
  var nm=lotNums_(x,t); if(nm) return nm;
  x.C.remove('lot_g_'+x.uid);
  if(t.length > 1500) return [lotText_('ข้อความยาวเกินไป แบ่งส่งเป็นหลายข้อความ')];
  var r = x.LO.parse(x.DICT, t, x.P, x.BY);
  if(r.intent!=='neg' && r.intent!=='ask'){ var ms=lotMiss_(x,t,r.items,r.intent==='order'); if(ms.length){ r.items=(r.intent==='none'?[]:r.items).concat(ms); r.intent='order'; } }
  if(r.intent==='none') return [lotText_('(เทส) ไม่เจอสินค้าในข้อความนี้ — ของจริงบอทจะเงียบให้แอดมินตอบ')];
  if(r.intent==='neg')  return [lotText_('(เทส) ข้อความยกเลิก/แจ้งปัญหา — ของจริงบอทจะเงียบให้แอดมินตอบ')];
  var d = { id: Date.now().toString(36), ask: r.intent==='ask', it: [] };
  r.items.forEach(function(i){
    if(i.each && i.fams.length===1){ var gk='g'+d.it.length; i.fams[0].ps.forEach(function(p){ var e=lotEach_(x,i.word,p,i.q); e.g=gk; e.gl=i.fams[0].label; d.it.push(e); }); }
    else d.it.push(lotPack_(i));
  });
  var more = d.it.length-28; if(more>0) d.it = d.it.slice(0,28);
  lotSave_(x,d);
  var g0=d.it.length&&d.it[0].g;
  if(d.it.length && (d.it.length>1 || !d.it[0].ok) && !d.ask && !(g0 && d.it.every(function(q){return q.g===g0 && lotReady_(x,q);}))) return lotList_(x,d,more);
  return lotDraft_(x,d,null,more);
}
/* บรรทัดที่มีจำนวนแต่อ่านไม่ออก (เช่น กระทิง 2) = ห้ามหายเงียบ · หาตัวที่ขึ้นต้นเหมือนกันให้เลือก
   ทั้งข้อความอ่านไม่ออกเลย = เอาเฉพาะบรรทัดที่มีตัวให้เลือก (ไม่งั้นเงียบแบบเดิม) */
function lotMiss_(x,t,items,any){
  var S=t.split(/[\n,;]+/).map(function(s){return s.trim();}).filter(Boolean).slice(0,40), out=[];
  S.forEach(function(s,i){
    var m=/^(?:\d{1,2}[.)]\s+|[-•*]\s*)?([^\d].*?)\s*(\d+(?:\.\d+)?\s*[^\d\s]*)\s*(?:ครับ|ค่ะ|คะ)?$/.exec(s); if(!m) return;
    if(x.LO.parse(x.DICT,s,x.P,x.BY).items.length) return;
    if(S.length>1 && x.LO.parse(x.DICT,S.filter(function(_,k){return k!==i;}).join('\n'),x.P,x.BY).items.length!==items.length) return;
    var w=m[1].replace(/^(เอา|ขอ|สั่ง|เพิ่ม)\s*/,'').trim(), l=x.LO.loose(w), c=[], seen={};
    if(l.length<2) return;
    var add=function(p){ if(p && !seen[p.name] && c.length<12 && x.LO.sell(p)){ seen[p.name]=1; c.push({alias:w,p:p}); } };
    if(l.length>=3){
      x.DICT.rows.forEach(function(r){ if(r.p && x.LO.loose(r.alias).indexOf(l)===0) add(r.p); });
      x.P.forEach(function(p){ if((p._l||(p._l=x.LO.loose(p.name))).indexOf(l)===0) add(p); });
    }
    if(!any && !c.length) return;
    var y={ word:w, c:c, near:true, q:x.LO.qty(m[2]) }; x.LO.fin(y); out.push(y);
  });
  return out;
}
function lotPack_(i){ return { w:i.word, c:i.c.map(function(c){return c.p.name;}), ok:!!i.ok, fams:i.each?i.fams.map(function(f){return {l:f.label,c:f.ps.map(function(p){return p.name;})};}):null, each:!!i.each,
  q:i.q||null, n:i.n, lv:i.lv, needUnit:!!i.needUnit, warn:i.warn||[], added:false }; }
function lotEach_(x,w,p,q){ var y={ word:w, c:[{alias:w,p:p}], yes:true, q:q }; x.LO.fin(y); var k=lotPack_(y); if(k.n==null){ k.n=1; k.warn=k.warn.filter(function(w){ return !/จำนวน/.test(w); }); } return k; }
function lotSave_(x,d){ x.C.put('lot_d_'+x.uid+d.id, JSON.stringify(d), 7200); }

function lotPost_(x,a){               // lot|op|...
  var op=a[1], p, e, n;
  if(op==='cart' || op==='go') return lotCart_(x);
  if(op==='s'){                       // lot|s|draft|บาร์โค้ด|หน่วย|จำนวน — การ์ดใบเดิมกดใหม่ = ไม่บวกซ้ำ · คนละข้อความ = บวกเพิ่ม
    p=x.BY[a[3]]; n=+a[5]; if(!p || !(n>0)) return [lotText_('ไม่เจอสินค้านี้แล้ว')];
    x.cart.slice().forEach(function(c){ if(c.p===p.name && c.lv!==a[4] && c.d[a[2]]!=null){ delete c.d[a[2]]; lotPutLine_(x,c); } });
    e=lotLine_(x,p,a[4]); e.d[a[2]]=n; lotPutLine_(x,e);
    return [lotDone_(x,'ใส่ตะกร้าแล้ว',[e])];
  }
  if(op==='cx'){                      // ลบจากตะกร้า: lot|cx|บาร์โค้ด|หน่วย
    p=x.BY[a[2]]; e=p&&x.cart.filter(function(c){return c.p===p.name&&c.lv===a[3];})[0];
    if(e){ e.d={}; lotPutLine_(x,e); }
    return [lotDone_(x,e?'เอาออกแล้ว: '+p.name:'รายการนี้ไม่อยู่ในตะกร้าแล้ว',[])];
  }
  var raw=x.C.get('lot_d_'+x.uid+a[2]); if(!raw) return [lotText_('รายการนี้เก่าไปแล้ว พิมพ์สั่งใหม่ได้เลย')];
  var d=JSON.parse(raw), i=+a[3], it=d.it[i], only=[i];
  if(op==='fin') return lotFin_(x,d,null);
  if(op==='gx'){
    var G=d.it.filter(function(q){ return q && q.g===a[3]; }), gk=G.map(function(q,k){ return lotXKey_(x.uid,d.id,a[3]+'-'+k); }), gv=x.C.getAll(gk);
    G=G.filter(function(q,k){ return gv[gk[k]] && lotReady_(x,q); });
    if(!G.length) return [lotText_('ยังไม่ได้แตะรายการไหน แตะในการ์ดก่อน หรือพิมพ์เลขข้อ เช่น 1 3')];
    x.C.removeAll(gk); return [lotPutAll_(x,d,G)];
  }
  if(op==='add' || op==='ga'){        // add = ทุกรายการ · ga = ทั้งกลุ่มรส/สี (a[3]=กลุ่ม a[4]=หน่วย)
    var L=d.it.map(function(q){ if(!q || (op==='ga' && q.g!==a[3])) return null; if(op==='ga' && a[4]) q.lv=a[4]; return lotReady_(x,q)?q:null; }).filter(Boolean);
    if(!L.length) return [lotText_('ยังไม่มีรายการที่พร้อมใส่ตะกร้า')];
    return [lotPutAll_(x,d,L)];
  }
  if(!it) return [lotText_('รายการนี้เก่าไปแล้ว พิมพ์สั่งใหม่ได้เลย')];
  if(op==='k'){ var nm=it.c[+a[4]], y={word:it.w,c:[{alias:it.w,p:x.NAME[nm]}],yes:true,q:it.q}; if(!y.c[0].p) return [lotText_('ไม่เจอสินค้านี้แล้ว')]; x.LO.fin(y); d.it.push(lotPack_(y)); only=[d.it.length-1]; }
  else if(op==='f'){ var f=it.fams&&it.fams[+a[4]], mk=(f?f.c:[]).map(function(n){return x.NAME[n];}).filter(Boolean).map(function(p){var e=lotEach_(x,it.w,p,it.q); e.g='g0'; e.gl=f.l; return e;});
    if(!mk.length) return [lotText_('ไม่มีสินค้าให้เลือก')];
    only=mk.map(function(m){ return d.it.push(m)-1; }); }
  else return [lotText_('ปุ่มนี้เป็นของการ์ดรุ่นเก่า พิมพ์สั่งใหม่ได้เลย')];
  d={ id:d.id+'_'+i+(a[4]||''), ask:d.ask, it:only.map(function(k){return d.it[k];}) };   /* ที่เลือกแล้ว = ชุดใหม่ ไม่ปนกับข้อความเดิม */
  lotSave_(x,d);
  return lotDraft_(x,d,null,0);
}
/* ---------- ตะกร้า: 1 สินค้า 1 ช่องแคช — กดหลายตัวพร้อมกันไม่ทับกัน ---------- */
var LOT_BK = 120;
function lotKey_(uid,name,lv){ var t=name+'|'+lv, h=0; for(var i=0;i<t.length;i++) h=(h*31+t.charCodeAt(i))>>>0; return 'lot_c_'+uid+'_'+(h%LOT_BK); }
function lotKeys_(uid){ var k=[]; for(var i=0;i<LOT_BK;i++) k.push('lot_c_'+uid+'_'+i); return k; }
function lotClear_(C,uid){ C.removeAll(lotKeys_(uid).concat('lot_i_'+uid)); }
function lotNorm_(c){ c.n=0; for(var k in c.d) c.n+=c.d[k]; return c; }
function lotReadCart_(x){
  var g=x.C.getAll(lotKeys_(x.uid)), L=[];
  for(var k in g) try{ L=L.concat(JSON.parse(g[k])); }catch(e){}
  return L.filter(function(c){ return x.NAME[c.p]; }).map(lotNorm_).filter(function(c){ return c.n>0; }).sort(function(a,b){ return a.t-b.t; });
}
function lotLine_(x,p,lv){ return x.cart.filter(function(c){return c.p===p.name&&c.lv===lv;})[0] || { p:p.name, lv:lv, d:{}, n:0, t:Date.now() }; }
function lotPutLine_(x,c){
  lotNorm_(c);
  var k=lotKey_(x.uid,c.p,c.lv), L=JSON.parse(x.C.get(k)||'[]').filter(function(o){ return !(o.p===c.p&&o.lv===c.lv); });
  if(c.n>0) L.push({p:c.p,lv:c.lv,d:c.d,t:c.t});
  if(L.length) x.C.put(k,JSON.stringify(L),21600); else x.C.remove(k);
  x.cart=x.cart.filter(function(o){ return o!==c; }); if(c.n>0) x.cart.push(c);
}
/* ตอบบรรทัดเดียว + ปุ่มลัด */
function lotDone_(x,head,L){
  var b=[lotT_(head,{weight:'bold',size:'md',color:'#0d1b3e'})];
  L.forEach(function(c){ var p=x.NAME[c.p], u=lotPrice_(x,p,c.lv,c.n); b.push(lotT_(p.name,{size:'sm'}), lotRow_(c.n+' '+lotUn_(p,c.lv)+' × '+lotBaht_(u),lotBaht_(u*c.n))); });
  b.push({type:'separator'}, lotRow_('ตะกร้า '+x.cart.length+' รายการ',lotBaht_(lotTotal_(x))));
  var bb={ type:'bubble', size:'kilo', body:lotBox_(b,'sm',{paddingAll:'14px'}) };
  if(x.cart.length) bb.footer=lotBox_(lotOpen_(x).slice(0,1).concat([lotBtn_('ดูตะกร้า','lot|cart')]),'sm');
  return lotFlex_(head,bb);
}
function lotPutAll_(x,d,L){
  var E=L.map(function(q){
    x.cart.slice().forEach(function(c){ if(c.p===q.c[0] && c.lv!==q.lv && c.d[d.id]!=null){ delete c.d[d.id]; lotPutLine_(x,c); } });
    var l=lotLine_(x,x.NAME[q.c[0]],q.lv); l.d[d.id]=q.n; lotPutLine_(x,l); return l; });
  return lotDone_(x,'ใส่ตะกร้าแล้ว '+L.length+' รายการ',E.length>10?[]:E);
}
/* รวมรส/สี = การ์ดเดียว มีเลขข้อ · กดเอาทั้งหมดทีเดียว หรือพิมพ์เลขข้อ */
function lotGroup_(x,d,g){
  var L=d.it.filter(function(q){ return q && q.g===g; }), f=L[0], lv=f.lv, n=f.n, sum=0, out=[], U={};
  L.forEach(function(q){ var p=x.NAME[q.c[0]]; sum+=lotPrice_(x,p,q.lv,q.n)*q.n; lotUnits_(x,p).forEach(function(l){ U[l]=(U[l]||0)+1; }); });
  x.C.put('lot_g_'+x.uid,d.id+'|'+g,1800);
  for(var k=0;k<L.length;k+=12){
    var last=k+12>=L.length, body=[lotT_(f.gl||f.w,{weight:'bold',size:'md',color:'#0d1b3e'}),lotT_('อย่างละ '+n+' '+lotUn_(x.NAME[f.c[0]],lv),{size:'xs',color:'#666666'})];
    L.slice(k,k+12).forEach(function(q,j){
      var p=x.NAME[q.c[0]], u=lotPrice_(x,p,q.lv,q.n), c=[lotT_(String(k+j+1),{flex:0,weight:'bold',color:'#c9a84c',size:'md',gravity:'center',wrap:false})];
      if(p.img) c.push({ type:'image', url:'https://lh3.googleusercontent.com/d/'+p.img+'=w200', size:'xxs', aspectMode:'fit', flex:0 });
      c.push({ type:'box', layout:'vertical', flex:1, contents:[lotT_(p.name,{size:'xs',weight:'bold'}),lotT_(lotBaht_(u)+' /'+lotUn_(p,q.lv)+(p.st[x.W]?'':' · อาจหมด'),{size:'xs',color:'#a87800'})] });
      body.push({type:'separator'},{ type:'box', layout:'horizontal', spacing:'md', alignItems:'center', action:{type:'postback',label:String(p.name).slice(0,20),data:'lot|x|'+d.id+'|'+g+'-'+(k+j),displayText:('✓ '+(k+j+1)+' '+p.name+' '+q.n+' '+lotUn_(p,q.lv)).slice(0,300)}, contents:c });
    });
    if(last) body.push({type:'separator'},lotRow_('รวม '+L.length+' แบบ',lotBaht_(sum)),lotT_('เอาบางแบบ: แตะรายการแล้วกด ใส่เฉพาะที่แตะ · หรือพิมพ์เลขข้อ เช่น 1 3 5',{size:'xs',color:'#1e8449'}));
    var bb={ type:'bubble', size:'mega', body:lotBox_(body,'sm',{paddingAll:'14px'}) };
    if(last){
      var ft=[lotBtn_('เอาทั้งหมด '+L.length+' แบบ','lot|ga|'+d.id+'|'+g+'|'+lv,'primary','เอาทั้งหมด '+L.length+' แบบ อย่างละ '+n+' '+lotUn_(x.NAME[f.c[0]],lv))];
      if(!f.q || f.q.u==null) ['CS','PA','EA'].forEach(function(l){ if(l!==lv && U[l]===L.length){ var un=lotUn_(x.NAME[f.c[0]],l); ft.push(lotBtn_('อย่างละ '+n+' '+un,'lot|ga|'+d.id+'|'+g+'|'+l,'secondary','เอาทั้งหมด '+L.length+' แบบ อย่างละ '+n+' '+un)); } });
      ft.push(lotBtn_('ใส่เฉพาะที่แตะ','lot|gx|'+d.id+'|'+g,'secondary'));
      bb.footer=lotBox_(ft,'sm');
    }
    out.push(lotFlex_(f.gl||f.w,bb));
  }
  return out;
}
/* พิมพ์เลขข้อหลังการ์ดรวม เช่น 1 3 5 · 1,3 · เอา 2 กับ 4 */
function lotNums_(x,t){
  var m=/^(?:เอา|ข้อ)?\s*(\d{1,2}(?:(?:\s*(?:,|และ|กับ|\+|\/)\s*|\s+)\d{1,2})*)\s*(?:ครับ|ค่ะ|คะ)?$/.exec(t), r=m&&x.C.get('lot_g_'+x.uid); if(!r) return null;
  r=r.split('|'); var raw=x.C.get('lot_d_'+x.uid+r[0]); if(!raw) return null;
  var d=JSON.parse(raw), L=r[1]==='*'?lotOpts_(x,d):d.it.filter(function(q){ return q && q.g===r[1]; }), seen={}, ns=m[1].match(/\d+/g).map(Number).filter(function(n){ return seen[n]?0:(seen[n]=1); });
  if(!L.length) return null;
  if(ns.some(function(n){ return n<1 || n>L.length; })) return [lotText_('มีข้อ 1 ถึง '+L.length+' พิมพ์ใหม่อีกครั้ง')];
  if(r[1]==='*') return lotFin_(x,d,ns);
  L=ns.map(function(n){ return L[n-1]; }).filter(function(q){ return lotReady_(x,q); });
  return L.length?[lotPutAll_(x,d,L)]:null;
}
/* ---------- เลือกในแชท: การ์ดเดียว แตะหลายตัวได้ (แตะ = จำไว้เงียบ ๆ ไม่เด้งการ์ด) → กดปุ่มท้ายครั้งเดียว ---------- */
function lotXKey_(uid,did,i){ return 'lot_x_'+uid+'_'+did+'_'+i; }
/* ตัวเลือกทั้งหมดของข้อความ เรียงเลขข้อ · o.L = [สินค้า,หน่วย,จำนวน] ที่จะลงตะกร้า */
function lotOpts_(x,d){
  var caps=d.it.length>1?[4,3,2]:[12], R;
  for(var ci=0;ci<caps.length;ci++){
    R=[];
    d.it.forEach(function(it,ii){
      if(lotReady_(x,it)) return;
      var n=(it.n>0&&it.n%1===0&&it.n<10000)?it.n:1, push=function(p,lv){ if(lotPrice_(x,p,lv,n)>0) R.push({ i:ii, p:p, L:[[p,lv,n]] }); };
      if(it.each){ it.fams.forEach(function(f){
        var P=f.c.map(function(nm){return x.NAME[nm];}).filter(Boolean), L=P.map(function(p){ var e=lotEach_(x,it.w,p,it.q); return lotReady_(x,e)?[p,e.lv,e.n]:null; }).filter(Boolean);
        if(L.length) R.push({ i:ii, p:L[0][0], l:f.l+' '+L.length+' แบบ', L:L });
      }); return; }
      it.c.slice(0,caps[ci]).forEach(function(nm){
        var p=x.NAME[nm]; if(!p || !lotSells_(x,p)) return;
        var U=lotUnits_(x,p), y={word:it.w,c:[{alias:it.w,p:p}],yes:true,q:it.q}; x.LO.fin(y);
        if(!y.needUnit && U.indexOf(y.lv)>=0) push(p,y.lv); else U.forEach(function(l){ push(p,l); });
      });
    });
    if(R.length<=80) break;
  }
  return R.slice(0,80);
}
function lotList_(x,d,more){
  var O=lotOpts_(x,d), rows=[], sum=0, rd=0, gs={};
  d.it.forEach(function(it,ii){
    var ok=lotReady_(x,it);
    if(ok){
      rd++; sum+=lotPrice_(x,x.NAME[it.c[0]],it.lv,it.n)*it.n;
      if(it.g){ if(gs[it.g]) return; gs[it.g]=1; }
      var g=it.g?d.it.filter(function(q){return q.g===it.g&&lotReady_(x,q);}).length:0;
      rows.push({ type:'box', layout:'horizontal', spacing:'md', contents:[lotT_('✓',{flex:0,weight:'bold',color:'#1e8449',wrap:false}),
        lotT_(g?(it.gl||it.w)+' '+g+' แบบ':it.c[0],{flex:5,size:'xs',weight:'bold'}),lotT_((g?'ละ ':'')+it.n+' '+lotUn_(x.NAME[it.c[0]],it.lv),{flex:2,size:'xs',align:'end'})] });
      return;
    }
    var m=O.filter(function(o){return o.i===ii;});
    if(!m.length){ rows.push({ type:'box', layout:'horizontal', contents:[lotT_(it.w,{flex:5,size:'xs',weight:'bold'}),lotT_(it.c.length?'คลังไม่มีขาย':'ไม่เจอ',{flex:2,size:'xs',align:'end',color:'#c0392b'})] }); return; }
    rows.push(lotT_('"'+it.w+'"'+(it.n!=null?' '+(it.each?'อย่างละ ':'')+it.n:'')+' เลือก',{size:'xs',color:'#a87800',weight:'bold',margin:'md'}));
    m.forEach(function(o){
      var q=o.L[0], u=lotPrice_(x,q[0],q[1],q[2]), un=lotUn_(q[0],q[1]), nm=o.l||o.p.name, c=[lotT_(String(O.indexOf(o)+1),{flex:0,weight:'bold',color:'#c9a84c',size:'md',wrap:false,gravity:'center'})];
      if(o.p.img) c.push({ type:'image', url:'https://lh3.googleusercontent.com/d/'+o.p.img+'=w200', size:'xxs', aspectMode:'fit', flex:0 });
      c.push({ type:'box', layout:'vertical', flex:1, contents:[lotT_(nm,{size:'xs',weight:'bold'}),lotT_((o.l?'อย่างละ ':'')+q[2]+' '+un+' · '+lotBaht_(u)+'/'+un+(o.p.st[x.W]?'':' · อาจหมด'),{size:'xs',color:'#a87800'})] });
      rows.push({ type:'box', layout:'horizontal', spacing:'md', alignItems:'center', paddingAll:'6px', cornerRadius:'8px', borderWidth:'1px', borderColor:'#dddddd',
        action:{ type:'postback', label:String(nm).slice(0,20), data:'lot|x|'+d.id+'|'+O.indexOf(o), displayText:('✓ '+(O.indexOf(o)+1)+' '+nm+' '+(o.l?'อย่างละ ':'')+q[2]+' '+un).slice(0,300) }, contents:c });
    });
  });
  if(more>0) rows.push(lotT_('อ่าน 28 รายการแรก อีก '+more+' รายการให้พิมพ์แยก',{size:'xxs',color:'#c0392b'}));
  x.C.put('lot_g_'+x.uid,d.id+'|*',1800);
  var out=[], S=22, pages=Math.min(5,Math.ceil(rows.length/S));
  for(var k=0;k<pages;k++){
    var last=k===pages-1, b=k?[]:[lotT_(d.it.length>1?'อ่านได้ '+d.it.length+' รายการ':'เลือกสินค้า',{weight:'bold',size:'md',color:'#0d1b3e'}),{type:'separator'}];
    b=b.concat(rows.slice(k*S,last?rows.length:(k+1)*S));
    if(last){
      b.push({type:'separator',margin:'md'});
      if(rd) b.push(lotRow_('✓ พร้อม '+rd+' รายการ',lotBaht_(sum)));
      if(O.length) b.push(lotT_('แตะได้หลายตัว แล้วกดปุ่มล่างครั้งเดียว · หรือพิมพ์เลขข้อ เช่น 1 3',{size:'xs',color:'#1e8449'}));
    }
    var bb={ type:'bubble', size:'mega', body:lotBox_(b,'sm',{paddingAll:'14px'}) };
    if(last && (rd||O.length)) bb.footer=lotBox_([lotBtn_('ใส่ตะกร้าและสรุป','lot|fin|'+d.id,'primary')],'sm');
    out.push(lotFlex_(d.it.length>1?'อ่านได้ '+d.it.length+' รายการ':'เลือกสินค้า',bb));
  }
  return out;
}
/* ปุ่มท้ายการ์ด / พิมพ์เลขข้อ (nums) : ที่แตะไว้ + ที่พร้อม → ตะกร้า · กดซ้ำไม่เบิ้ล ไม่ใส่ตัวที่ลบแล้วกลับมา */
function lotFin_(x,d,nums){
  var O=lotOpts_(x,d), K=O.map(function(o,i){return lotXKey_(x.uid,d.id,i);}), g=K.length?x.C.getAll(K):{}, rk='lot_rd_'+x.uid+d.id, pk='lot_pk_'+x.uid+d.id, A={};
  var pick=O.filter(function(o,i){ return g[K[i]] || (nums && nums.indexOf(i+1)>=0); }), was=JSON.parse(x.C.get(pk)||'{}');
  function add(p,lv,n){ var k=p.name+'|'+lv; if(A[k]) A[k].n+=n; else A[k]={p:p,lv:lv,n:n}; }
  if(!x.C.get(rk)) d.it.forEach(function(it){ if(lotReady_(x,it)) add(x.NAME[it.c[0]],it.lv,it.n); });
  pick.forEach(function(o){ o.L.forEach(function(q){ add(q[0],q[1],q[2]); }); was[o.i]=1; });
  var ks=Object.keys(A);
  if(!ks.length) return x.cart.length&&(Object.keys(was).length||x.C.get(rk))?lotCart_(x):[lotText_('ยังไม่ได้เลือก แตะสินค้าในการ์ดก่อน หรือพิมพ์เลขข้อ เช่น 1 3')];
  ks.forEach(function(k){ var a=A[k], l=lotLine_(x,a.p,a.lv); l.d[d.id]=a.n; lotPutLine_(x,l); });
  x.C.put(rk,'1',7200); x.C.put(pk,JSON.stringify(was),7200); if(K.length) x.C.removeAll(K);
  var miss={}, M=[]; O.forEach(function(o){ if(!was[o.i]&&!miss[o.i]){ miss[o.i]=1; M.push(d.it[o.i].w); } });
  return lotCart_(x,M.length?'ยังไม่ได้เลือก: '+M.join(', '):'');
}
/* ปุ่มเปิด ROO ตรง ๆ: ลิงก์ถือของทั้งตะกร้า · m = เลขตะกร้า (ROO ใส่เฉพาะส่วนที่ยังไม่เคยใส่ → กดลิงก์เก่าซ้ำไม่เบิ้ล) */
function lotOpen_(x){
  if(!x.cart.length) return [];
  var m=x.C.get('lot_i_'+x.uid); if(!m) m=Date.now().toString(36)+Math.random().toString(36).slice(2,8);
  x.C.put('lot_i_'+x.uid,m,21600); x.C.put('lot_m_'+m,x.uid,21600);
  var G=[[]]; x.cart.forEach(function(c){ var g=G[G.length-1]; if(g.length>=40) G.push(g=[]); g.push(x.NAME[c.p].code[c.lv]+'*'+c.n); });
  return G.slice(0,5).map(function(g,k){ return { type:'button', height:'sm', style:'primary', color:'#0d1b3e', action:{ type:'uri', label:G.length>1?'เปิด ROO ชุดที่ '+(k+1):'เปิด ROO', uri:LOT_LIFF+'?m='+m+'&add='+encodeURIComponent(g.join(',')) } }; });
}
/* ROO แจ้งว่าใส่ตะกร้าแล้ว (action lotDone) → หักออกจากตะกร้าแชท + ขึ้นเลขตะกร้าใหม่ */
function lotApplied_(data){
  var C=CacheService.getScriptCache(), m=String(data.m||''), uid=/^[a-z0-9]{8,30}$/.test(m)?C.get('lot_m_'+m):'';
  if(!uid || !Array.isArray(data.list)) return { ok:false };
  var dk='lot_a_'+m+'_'+data.list.map(function(i){return i.code+'*'+i.n;}).join(',').slice(0,150); if(C.get(dk)) return { ok:true, dup:true }; C.put(dk,'1',600);
  var raw=C.get('lot_s_'+uid), wh=raw?JSON.parse(raw).wh:'W1', x=lotCtx_(wh); x.uid=uid; x.C=C; x.cart=lotReadCart_(x);
  data.list.slice(0,100).forEach(function(i){
    var p=x.BY[i.code], n=+i.n, e=p&&x.cart.filter(function(c){return c.p===p.name&&c.lv===p.lv[i.code];})[0];
    if(e && n>0){ e.d={ c:Math.max(0,e.n-n) }; lotPutLine_(x,e); }
  });
  if(C.get('lot_i_'+uid)===m) C.remove('lot_i_'+uid);
  return { ok:true, left:x.cart.length };
}
/* ---------- การ์ด ---------- */
function lotText_(t){ return { type:'text', text:t }; }
function lotFlex_(alt,c){ return { type:'flex', altText:alt, contents:c }; }
function lotBox_(c,sp,o){ var b={ type:'box', layout:'vertical', spacing:sp||'sm', contents:c }; for(var k in o||{}) b[k]=o[k]; return b; }
function lotT_(t,o){ var b={ type:'text', text:String(t||'-'), wrap:true, size:'sm' }; for(var k in o||{}) b[k]=o[k]; return b; }
function lotRow_(l,r){ return { type:'box', layout:'horizontal', contents:[lotT_(l,{flex:3,color:'#555555'}),lotT_(r,{flex:2,align:'end',weight:'bold',color:'#0d1b3e',size:'md',wrap:false})] }; }
function lotBtn_(l,data,style,say){ var b={ type:'button', height:'sm', style:style||'secondary', action:{ type:'postback', label:String(l).slice(0,20), data:data, displayText:String(say||l).slice(0,300) } }; if(style==='primary') b.color='#0d1b3e'; return b; }
function lotImg_(p,size){ return p.img ? { type:'image', url:'https://lh3.googleusercontent.com/d/'+p.img+'=w400', size:'full', aspectRatio:size||'4:3', aspectMode:'fit', backgroundColor:'#FFFFFF' } : null; }
function lotChip_(top,bot,data,on,say){ return { type:'box', layout:'vertical', flex:1, cornerRadius:'8px', paddingAll:'6px', borderWidth:'1px', borderColor:on?'#c9a84c':'#dddddd', backgroundColor:on?'#fdf6e3':'#ffffff',
  action:{type:'postback',label:String(top).slice(0,20),data:data,displayText:String(say||top).slice(0,300)}, contents:[lotT_(top,{size:'xs',align:'center',weight:bot?'regular':'bold',color:bot?'#666666':'#0d1b3e',wrap:false})].concat(bot?[lotT_(bot,{size:'xs',align:'center',weight:'bold',color:'#0d1b3e',wrap:false})]:[]) }; }
/* ปุ่มหน่วย + ขั้นราคา + จำนวน · mk(op,arg) = data ของปุ่ม */
function lotCtl_(x,p,lv,n,id){        // ปุ่มหน่วย: โชว์เฉพาะตอนลูกค้าไม่ได้บอกหน่วย/หน่วยไม่ชัด
  var k=(n>0&&n%1===0&&n<100)?n:1, O=lotUnits_(x,p).filter(function(l){ return l!==lv; });
  if(!O.length) return [];
  return [lotT_(lv?'หรือสั่งเป็นหน่วยอื่น':'เลือกหน่วย',{size:'xxs',color:'#888888'}),{ type:'box', layout:'horizontal', spacing:'sm', contents:O.map(function(l){ return lotChip_(k+' '+lotUn_(p,l),lotBaht_(lotPrice_(x,p,l,k)*k),'lot|s|'+id+'|'+p.code[l]+'|'+l+'|'+k,false,p.name+' '+k+' '+lotUn_(p,l)); }) }];
}
function lotBubble_(p,body,foot){ var b={ type:'bubble', size:'kilo', body:lotBox_(body,'sm',{paddingAll:'14px'}) }, im=p&&lotImg_(p); if(im) b.hero=im; if(foot&&foot.length) b.footer=lotBox_(foot,'sm'); return b; }
function lotItem_(x,d,it,i){
  var mk=function(op,arg){ return 'lot|'+op+'|'+d.id+'|'+i+'|'+arg; };
  if(it.each){
    var b0=[lotT_('"'+it.w+'" ขนาดไหน',{weight:'bold',size:'md'})]; if(it.n!=null) b0.push(lotT_('อย่างละ '+it.n+' '+(LOT_UN[it.lv]||''),{color:'#666666'}));
    return lotBubble_(null,b0.concat(it.fams.map(function(f,k){ return lotPick_(x,f.l,f.c.length+' แบบ',x.NAME[f.c[0]],mk('f',k)); })),[]);
  }
  if(!it.ok){
    var h=!it.c.length?'ไม่รู้จัก "'+it.w+'"':it.c.length===1?'"'+it.w+'" ใช่ตัวนี้ไหม':'"'+it.w+'" หมายถึงตัวไหน', b1=[lotT_(h,{weight:'bold',size:'md'})];
    if(it.n!=null) b1.push(lotT_(it.n+' '+(LOT_UN[it.lv]||''),{color:'#666666'}));
    if(!it.c.length) b1.push(lotT_('ลองพิมพ์ชื่อใหม่',{color:'#888888'}));
    var pk=it.c.slice(0,8).map(function(nm,k){ var p=x.NAME[nm]; if(!p) return null; var l=LOT_UN[it.lv]?it.lv:'CS', u=lotPrice_(x,p,l,it.n||1); return lotPick_(x,nm,u?lotBaht_(u)+'/'+lotUn_(p,l):'',p,mk('k',k)); }).filter(Boolean);
    return lotBubble_(null,b1.concat(pk),[]);
  }
  var p=x.NAME[it.c[0]], lv=it.needUnit?'':it.lv, n=it.n||0, u=lv?lotPrice_(x,p,lv,n||1):0, un=lotUn_(p,lv), foot=[];
  var b=[lotT_(p.name,{weight:'bold',size:'md'}),lotT_('พิมพ์: '+it.w+(p.unit[lv]?' · '+p.unit[lv]:''),{size:'xxs',color:'#888888'})];
  if(!lotSells_(x,p)) b.push(lotT_('คลัง '+x.s.wh+' ไม่มีขาย',{color:'#c0392b'}));
  else {
    if(lv) b.push(lotT_(u?lotBaht_(u)+' /'+un:'ไม่มีราคาหน่วยนี้',{size:'lg',weight:'bold',color:'#c9a84c'}));
    if(!p.st[x.W]) b.push(lotT_('ของในคลังอาจหมด',{size:'xxs',color:'#c0392b'}));
    if(!d.ask) it.warn.forEach(function(w){ b.push(lotT_(w,{size:'xxs',color:'#a87800'})); });
    if(!u || !it.q || it.q.u===null || it.lv!=='CS') b=b.concat(lotCtl_(x,p,u?lv:'',n,d.id));
    if(lotReady_(x,it)) foot.push(lotBtn_('ใส่ตะกร้า '+n+' '+un,'lot|s|'+d.id+'|'+p.code[lv]+'|'+lv+'|'+n,'primary',p.name+' '+n+' '+un));
    else if(u && !(n>0)) foot.push(lotBtn_('ใส่ตะกร้า 1 '+un,'lot|s|'+d.id+'|'+p.code[lv]+'|'+lv+'|1','primary',p.name+' 1 '+un));
  }
  return lotBubble_(p,b,foot);
}
function lotPick_(x,t,sub,p,data){
  var c=[]; if(p&&p.img) c.push({ type:'image', url:'https://lh3.googleusercontent.com/d/'+p.img+'=w200', size:'xxs', aspectMode:'fit', flex:0 });
  c.push({ type:'box', layout:'vertical', flex:1, contents:[lotT_(t,{weight:'bold',size:'xs'})].concat(sub?[lotT_(sub,{size:'xs',color:'#a87800'})]:[]) });
  return { type:'box', layout:'horizontal', spacing:'md', alignItems:'center', paddingAll:'8px', cornerRadius:'8px', borderWidth:'1px', borderColor:'#dddddd', action:{type:'postback',label:String(t).slice(0,20),data:data,displayText:String(t).slice(0,300)}, contents:c };
}
function lotSum_(x,d){
  var L=d.it.filter(function(q){return q&&lotReady_(x,q);}), open=d.it.filter(function(q){return q&&!lotReady_(x,q);}).length, s=0;
  L.forEach(function(q){ s+=lotPrice_(x,x.NAME[q.c[0]],q.lv,q.n)*q.n; });
  return lotFlex_('รวม '+lotBaht_(s), { type:'bubble', size:'kilo', body:lotBox_([lotRow_('รวม '+L.length+' รายการ',lotBaht_(s))].concat(open?[lotT_('ยังไม่รวม '+open+' รายการที่ต้องเลือก',{size:'xxs',color:'#a87800'})]:[]),'sm'),
    footer:lotBox_([lotBtn_('ใส่ตะกร้าทั้งหมด','lot|add|'+d.id+'|0|','primary')]) });
}
function lotDraft_(x,d,only,more){
  var B=[], GR=[], gs={};
  d.it.forEach(function(it){ if(it && it.g){ var o=gs[it.g]||(gs[it.g]={n:0,ok:true}); o.n++; if(!lotReady_(x,it)) o.ok=false; } });
  d.it.forEach(function(it,i){ if(!it) return;
    if(it.g && gs[it.g].n>1 && gs[it.g].ok){ if(!gs[it.g].done){ gs[it.g].done=1; GR=GR.concat(lotGroup_(x,d,it.g)); } return; }
    B.push(lotItem_(x,d,it,i)); });
  var out=[], alt=d.ask?'สินค้าที่ถามถึง':'รายการที่อ่านได้ '+d.it.length+' รายการ';
  for(var k=0;k<B.length && out.length<4;k+=7){ var g=B.slice(k,k+7); out.push(lotFlex_(alt, g.length===1?g[0]:{type:'carousel',contents:g})); }
  var gOnly=!B.length && Object.keys(gs).length===1;
  out=out.concat(GR).slice(0,4);
  if(gOnly) return out;
  if(more>0) out.push(lotText_('แสดง 28 รายการแรก อีก '+more+' รายการให้พิมพ์แยก'));
  else if(d.it.filter(function(q){return q&&lotReady_(x,q);}).length>1) out.push(lotSum_(x,d));
  return out.slice(0,5);
}
function lotTotal_(x){ return x.cart.reduce(function(a,c){ return a+lotPrice_(x,x.NAME[c.p],c.lv,c.n)*c.n; },0); }
function lotCart_(x,note){                 // ตะกร้า = การ์ดเดียว เรียงเป็นบรรทัด · แก้จำนวนใน ROO
  if(!x.cart.length) return [lotText_('ตะกร้ายังว่าง')];
  var rows=x.cart.map(function(c){
    var p=x.NAME[c.p], u=lotPrice_(x,p,c.lv,c.n), L=[];
    if(p.img) L.push({ type:'image', url:'https://lh3.googleusercontent.com/d/'+p.img+'=w200', size:'xxs', aspectMode:'fit', flex:0 });
    L.push({ type:'box', layout:'vertical', flex:1, spacing:'xs', contents:[lotT_(p.name,{weight:'bold'}), lotRow_(c.n+' '+lotUn_(p,c.lv)+' × '+lotBaht_(u),lotBaht_(u*c.n))] });
    L.push(lotT_('ลบ',{flex:0,color:'#c0392b',wrap:false,gravity:'center',action:{type:'postback',label:'ลบ',data:'lot|cx|'+p.code[c.lv]+'|'+c.lv,displayText:('ลบ '+p.name).slice(0,300)}}));
    return { type:'box', layout:'horizontal', spacing:'md', contents:L };
  }), out=[], tot=lotBaht_(lotTotal_(x));
  for(var k=0;k<rows.length && out.length<5;k+=15){
    var last=k+15>=rows.length || out.length===4, body=[lotT_('ตะกร้า '+rows.length+' รายการ',{weight:'bold',size:'md',color:'#0d1b3e'})];
    rows.slice(k,k+15).forEach(function(r){ body.push({type:'separator'},r); });
    if(last && note) body.push({type:'separator'},lotT_(note,{size:'xs',color:'#c0392b'}));
    if(last) body.push({type:'separator'},lotRow_('รวม',tot),lotT_('แก้จำนวนได้ใน ROO · พิมพ์สินค้าเพิ่มได้เลย',{size:'xxs',color:'#888888'}));
    var bb={ type:'bubble', size:'mega', body:lotBox_(body,'md',{paddingAll:'14px'}) };
    if(last) bb.footer=lotBox_(lotOpen_(x),'sm');
    out.push(lotFlex_('ตะกร้า '+tot,bb));
  }
  return out;
}
/* ส่งต่อเข้า ROO: ออกลิงก์ (กันใส่ซ้ำด้วย m) แล้วล้างตะกร้าแชท */

function lotReply_(ev, msgs){
  var r = UrlFetchApp.fetch('https://api.line.me/v2/bot/message/reply', { method:'post', contentType:'application/json', headers:{ Authorization:'Bearer '+LINE_TOKEN },
    payload: JSON.stringify({ replyToken: ev.replyToken, messages: msgs.slice(0,5) }), muteHttpExceptions:true });
  if(r.getResponseCode() !== 200){
    Logger.log('[lot reply] '+r.getResponseCode()+' '+r.getContentText());
    try{ CacheService.getScriptCache().put('lot_err', new Date().toISOString()+' '+r.getResponseCode()+' '+r.getContentText().slice(0,800), 21600); }catch(e){}
  }
}

/* ตรวจแบบอ่านอย่างเดียว: ?action=lotDiag&wh=W1 */
function lotDiag_(wh){
  wh = /^W[1-4]$/.test(wh||'') ? wh : 'W1'; var t0=Date.now(), x=lotCtx_(wh), t1=Date.now();
  var r=x.LO.parse(x.DICT,'กระทิงใหญ่ 5 ลัง ช้างยาว10ถาด',x.P,x.BY);
  return { ok:true, wh:wh, products:x.P.length, loadMs:t1-t0, parseMs:Date.now()-t1, sample:r.items.map(function(i){return i.c.map(function(c){return c.p.name;}).join('/')+' x'+i.n;}), img:(x.P.filter(function(p){return p.img;})[0]||{}).img, lastErr:CacheService.getScriptCache().get('lot_err')||'' };
}

function lotEngine_(){
/* ============ ENGINE: ไม่แตะ DOM / network → ยกไปวางใน .gs ได้ทั้งก้อน ============ */
var LO=(function(){
  var COMB=/[ัิ-ฺ็-๎]/, TONE=/[็-์ํ]/g;
  function clean(s){
    return String(s==null?'':s).normalize('NFC').toLowerCase()
      .replace(/[​-‍﻿]/g,'').replace(/ /g,' ').replace(/ํา/g,'ำ').replace(/ํ([่-๋])า/g,'$1ำ')
      .replace(/เเ/g,'แ').replace(/[๐-๙]/g,function(c){return c.charCodeAt(0)-0x0E50;}).replace(/[ \t]+/g,' ').trim();
  }
  function key(s){ return clean(s).replace(/[\s.\-_()\/]/g,''); }
  function loose(s){ return key(s).replace(TONE,''); }
  /* หน่วย → ระดับ · ยาวก่อนสั้น */
  var UNIT=[['กระป๋อง','EA'],['แพ็คเกจ','PA'],['แพ็ค','PA'],['แพ๊ค','PA'],['แพค','PA'],['ลัง','CS'],['ถาด','CS'],['หีบ','CS'],['ชิ้น','EA'],['ขวด','EA'],['โหล','DZ'],['กล่อง','?'],['ห่อ','?'],['มัด','?'],['ถุง','?'],['ซอง','?'],['กระสอบ','?'],['ตัว','?'],['อัน','EA']];
  var FILL=/^(เอา|ขอ|สั่ง|เพิ่ม|และ|กับ|แล้วก็|ด้วย|อีก|ครับ|คับ|ค่ะ|คะ|ค่า|จ้า|จ้ะ|นะ|หน่อย|ส่ง|มี|ไหม|มั้ย|หมด|ราคา|เท่า|ยัง|ได้|รับ|ๆ)/;
  var NEG=/(ไม่เอา|ยกเลิก|ไม่ใช่|ไม่ต้อง|คืนของ|เคลม|งดส่ง|ไม่ได้รับ|ได้ไม่ครบ|ขาดของ|ส่งผิด)/, ASK=/(มีไหม|มีมั้ย|มีป่าว|มีเปล่า|มีของ|ราคา|เท่าไ|กี่บาท|หมดยัง|หมดไหม|หมดมั้ย|ไหม\s*$|มั้ย\s*$|ปะ\s*$|โปร)/;
  function build(rows){ /* rows:[{alias,p,flag,why}] */
    var ex={}, lo={}, max=1;
    rows.forEach(function(r){ var k=key(r.alias); if(!k||!r.p) return;
      (ex[k]=ex[k]||[]); if(!ex[k].some(function(x){return x.p.name===r.p.name;})) ex[k].push(r);
      var l=loose(r.alias); if(l.length>=4){ (lo[l]=lo[l]||[]); if(!lo[l].some(function(x){return x.p.name===r.p.name;})) lo[l].push(r); }
      max=Math.max(max,k.length); });
    return {ex:ex,lo:lo,max:max,rows:rows};
  }
  /* หน่วยสะกดผิด/อังกฤษ — ใช้เมื่อไม่ตรงคำปกติ */
  var MIS=[[/^(?:แ[พผ][็-๋]*[คกต]็?(?:เกจ)?|แ[็-๋][พผ][คก]|เพ[็-๋]*[คก](?![ก-๛])|พ[็-๋]*ค(?![ก-๛])|packs?(?![a-z])|pk(?![a-z])|pac(?![a-z]))/,'แพ็ค','PA'],
    [/^(?:ล[ัิื]?[็-๋]+ง|ลง(?![ก-๛])|ลัว(?![ก-๛])|รัง(?![ก-๛])|cs(?![a-z])|cases?(?![a-z])|ลัก(?![ก-๛]))/,'ลัง','CS'],
    [/^(?:ถา[คตทก](?![ก-๛])|ถ[็-๋]าด|ตาด(?![ก-๛]))/,'ถาด','CS'],[/^(?:ช[ิี][็-๋]?น(?![ก-๛])|ชิ้[มณ](?![ก-๛])|pcs?(?![a-z])|ea(?![a-z]))/,'ชิ้น','EA'],
    [/^(?:กระป[็-๋]?อง|ป[็-๋]อง)/,'กระป๋อง','EA'],[/^(?:ขว[คตก](?![ก-๛])|ข[็-๋]วด)/,'ขวด','EA']];
  function qty(s){ /* อ่านจำนวน+หน่วย จากต้น s */
    var m=/^[\s:=xX×*\-–]*(?:จำนวน\s*)?(?:(\d+(?:\.\d+)?)|(ครึ่ง))\s*/.exec(s); if(!m) return null;
    var n=m[2]?0.5:parseFloat(m[1]), len=m[0].length, rest=s.slice(len), u=null, lv=null;
    for(var i=0;i<UNIT.length;i++){ if(rest.indexOf(UNIT[i][0])===0){ u=UNIT[i][0]; lv=UNIT[i][1]; len+=u.length; break; } }
    if(!u && /^ล\.?(?=\s|$|\d)/.test(rest)){ u='ลัง'; lv='CS'; len+=/^ล\.?/.exec(rest)[0].length; }
    if(!u) for(i=0;i<MIS.length;i++){ var mm=MIS[i][0].exec(rest); if(mm){ u=MIS[i][1]; lv=MIS[i][2]; len+=mm[0].length; break; } }
    return {n:n,u:u,lv:lv,len:len};
  }
  function at(D,s,i){
    var hi=Math.min(s.length,i+D.max*2+4), pass, j, sub, k, hit;
    for(pass=0;pass<2;pass++) for(j=hi;j>i+1;j--){
      if(s[j]&&COMB.test(s[j])) continue; if(s[j-1]===' ') continue;
      sub=s.slice(i,j); k=pass?loose(sub):key(sub); if(pass&&k.length<4) continue;
      if(/\d$/.test(sub)&&/^\d/.test(s.slice(j))) continue;
      hit=pass?D.lo[k]:D.ex[k]; if(hit&&Object.prototype.hasOwnProperty.call(pass?D.lo:D.ex,k)) return {end:j,c:hit,loose:!!pass,word:sub};
    }
    return null;
  }
  function lev(a,b){ var p=[],i,j,c; for(j=0;j<=b.length;j++)p[j]=j; for(i=1;i<=a.length;i++){var d=p[0];p[0]=i;for(j=1;j<=b.length;j++){c=p[j];p[j]=Math.min(p[j]+1,p[j-1]+1,d+(a[i-1]===b[j-1]?0:1));d=c;}} return p[b.length]; }
  function near(D,w,products){
    var l=loose(w), out=[], seen={}, kn={}; D.rows.forEach(function(r){if(r.p)kn[r.p.name]=1;});
    if(l.length<3) return out;
    D.rows.forEach(function(r){ if(!r.p) return; var k=loose(r.alias), sc=1-lev(l,k)/Math.max(l.length,k.length);
      if(sc>=0.65) out.push({r:r,sc:sc}); });
    var w0=l.replace(/\d+$/,'');
    (products||[]).forEach(function(p){ var n=p._l||(p._l=loose(p.name)); if(l.length>=4&&n.indexOf(l)===0) out.push({r:{alias:w,p:p},sc:kn[p.name]?0.9:0.8}); });
    if(!out.length&&w0.length>=4) (products||[]).forEach(function(p){ if(p._l.indexOf(w0)===0) out.push({r:{alias:w,p:p},sc:0.7}); });
    out.sort(function(a,b){return b.sc-a.sc;});
    return out.filter(function(o){ if(seen[o.r.p.name]) return false; return seen[o.r.p.name]=1; }).slice(0,4).map(function(o){return o.r;});
  }
  /* ===== รส/สี : ครอบครัว = ยี่ห้อเดียวกัน ขนาดเดียวกัน (p.fam) ===== */
  var api={sell:function(){return true;}};
  function vn(w){ return loose(w).replace(/ร/g,'').replace(/ค/g,'ก'); }
  var COL={'ม่วง':['บลูเบอร์รี่','องุ่น'],'ชมพู':['สตรอเบอร์รี่','ลิ้นจี่'],'แดง':['สตรอเบอร์รี่','เบอร์รี่รวม'],'เหลือง':['กล้วย','เลมอน','สับปะรด'],'เขียว':['แอปเปิ้ล','เมล่อน','ฝรั่ง'],'น้ำตาล':['ช็อกโกแลต']};
  function famOf(p,products){ return p&&p.fam?(products||[]).filter(function(x){return x.fam===p.fam&&api.sell(x);}):[]; }
  /* คำบอกรส/สี ที่ตามหลังสินค้า → ตัวอื่นในครอบครัว */
  function sib(p,w,products){
    var f=famOf(p,products), sure=true, h, k; if(f.length<2) return null;
    w=clean(w).replace(/^(รส|สี|กลิ่น|สูตร|แบบ)/,'').trim(); k=vn(w); if(w.length<2||k.length<2||/\d/.test(w)) return null;
    h=f.filter(function(x){return vn(x.name).indexOf(k)>=0;});
    if(!h.length&&COL[w]){ sure=false; h=f.filter(function(x){return COL[w].some(function(c){return vn(x.name).indexOf(vn(c))>=0;});}); }
    if(!h.length||h.length>=f.length) return null;
    return {c:h.map(function(x){return {alias:w,p:x};}),near:h.length>1||!sure};
  }
  /* สีละ / รสละ / อย่างละ / ทุกสี → ทั้งครอบครัว */
  var EACH=/(?:ทุก\s*(สี|รส|กลิ่น|สูตร|แบบ|อย่าง|ตัว)(?:\s*(?:สี|รส|กลิ่น|สูตร|แบบ|อย่าง|ตัว)ละ)?)|(?:(สี|รส|กลิ่น|สูตร|แบบ|อย่าง|ตัว|ชนิด)\s*ล่?ะ)/;
  function families(D,w,products){
    var l=loose(w), ps=[], out={}, ord=[], num=(/(\d+)$/.exec(l)||[])[1], b=num?l.slice(0,-num.length):l;
    function take(p){ if(p&&p.fam&&api.sell(p)&&ps.indexOf(p)<0) ps.push(p); }
    if(D.ex[key(w)]) D.ex[key(w)].forEach(function(r){take(r.p);});
    if(!ps.length&&b.length>=3){
      D.rows.forEach(function(r){ if(r.p&&loose(r.alias).indexOf(b)===0) take(r.p); });
      (products||[]).forEach(function(p){ var n=p._l||(p._l=loose(p.name)); if(n.indexOf(b)===0) take(p); });
      if(!ps.length) (products||[]).forEach(function(p){ if(p.brandL&&p.brandL.indexOf(b)===0) take(p); });
      if(!ps.length&&b.length>=4) (products||[]).forEach(function(p){ if(lev(b,p._l.slice(0,b.length))<=1) take(p); });
    }
    ps.forEach(function(p){ if(!out[p.fam]){ out[p.fam]={label:p.famName,ps:famOf(p,products)}; ord.push(p.fam); } });
    ord=ord.filter(function(k){return out[k].ps.length>1;});
    if(num){ var o=ord.filter(function(k){return k.split('|')[1]===num;}); if(o.length) ord=o; }
    return ord.map(function(k){return out[k];}).sort(function(a,b2){return b2.ps.length-a.ps.length;}).slice(0,6);
  }
  function seg(D,s,products,res){
    var m=EACH.exec(s); if(!m){ line(D,s,products,res); return; }
    var pre=s.slice(0,m.index), rest=s.slice(m.index+m[0].length), kind=m[1]||m[2], q=qty(rest), t, hm, head, list=[];
    if(q) rest=rest.slice(q.len);
    hm=/(\D+?)\s*(\d+)?\s*$/.exec(pre);
    var cut=0, i; for(i=pre.length;i>0;i--) if(/\d/.test(pre[i-1])){ cut=i; break; }
    if(cut&&!pre.slice(cut).trim()){ var b=pre.slice(0,cut).replace(/\d+$/,''); cut=0; for(i=b.length;i>0;i--) if(/\d/.test(b[i-1])){ cut=i; break; } }
    head=pre.slice(cut); var q0=cut?qty(pre.slice(0,cut).match(/\d+(?:\.\d+)?$/)[0]+head):null;
    if(q0&&q0.u){ var ul=q0.len-pre.slice(0,cut).match(/\d+(?:\.\d+)?$/)[0].length; cut+=ul; head=pre.slice(cut); }
    if(pre.slice(0,cut).trim()) line(D,pre.slice(0,cut),products,res);
    head=head.trim().replace(/^นม\s*(?=.{3})/,''); while((t=FILL.exec(head))) head=head.slice(t[0].length).trim();
    if(!/^(สี|รส|กลิ่น|สูตร)$/.test(kind)) line(D,head,products,list,true);
    list=list.filter(function(x){return x.c.length;});
    if(list.length>1){ list.forEach(function(x){ x.q=q; res.push(x); }); }
    else { var base=head; var f=families(D,head,products);
      if(!f.length&&!head&&res.length&&res[res.length-1].c.length===1){ var pv=res.pop(); f=families(D,pv.word,products); if(!f.length) res.push(pv); base=pv.word; }
      if(f.length) res.push({word:base,c:[],each:true,fams:f,q:q});
      else if(base) res.push({word:base,c:near(D,base,products),near:true,q:q}); }
    if(rest.trim()) seg(D,rest.trim(),products,res);
  }
  function line(D,s,products,res,noq){
    var i=0, unk=[], buf='', pending=null;
    function flush(q){ var w=buf.trim(); buf=''; var t; while((t=FILL.exec(w))) w=w.slice(t[0].length).trim();
      if(!w) return false;
      var last=res[res.length-1], sb=last&&last.c.length&&!last.each?sib(last.c[0].p,w,products):null;
      if(sb&&(q||noq)){ var it={word:(last.base||last.word)+' '+w,base:last.base||last.word,c:sb.c,near:sb.near,q:q||null,sib:true}; if(!last.q&&!last.sib) res.pop(); res.push(it); return true; }
      if(q&&q.u){ res.push({word:w,c:near(D,w,products),near:true,q:q}); return true; }
      return false; }
    while(i<s.length){
      if(COMB.test(s[i])){ buf+=s[i++]; continue; }
      var m=s[i]===' '?null:at(D,s,i);
      if(m){
        var rest=s.slice(m.end), prev=buf.replace(/\s+$/,''), q=qty(rest), c=m.c;
        /* เลขขนาดช่วยเลือกตัว เช่น สปอน 420 */
        if(c.length>1&&q&&!q.u){ var f=c.filter(function(r){return new RegExp('(^|\\D)'+q.n+'(\\D|$)').test(r.p.name);}); if(f.length===1){ c=f; m.end+=q.len; rest=s.slice(m.end); q=qty(rest); } }
        var tail=rest.replace(/^\s+/,''), glued=rest&&rest[0]!==' '&&!q&&!FILL.test(rest)&&!at(D,rest,0);
        if(glued||!q){ /* วัวแดงหวาน 2 / วัวแดง หวาน 2 */
          var vt=/^([^\s\d]+)/.exec(tail), vs=vt&&c.length&&!at(D,tail,0)?sib(c[0].p,vt[1],products):null;
          if(vs&&!noq){ m.end=s.length-tail.length+vt[1].length; m.word=m.word+vt[1]; rest=s.slice(m.end); q=qty(rest); m.c=c=vs.c; glued=false; var nearV=vs.near, baseV=s.slice(i,i+1)&&m.word.slice(0,m.word.length-vt[1].length); }
        }
        var pre=prev; var t; while((t=FILL.exec(pre))) pre=pre.slice(t[0].length).trim();
        var preGlued=pre&&buf.slice(-1)!==' ';
        if((glued||preGlued)&&!(q&&q.u)){ buf+=s[i++]; continue; }   /* อยู่กลางคำอื่น = ไม่นับ */
        if(loose(m.word).length<=3&&!(q&&q.u)){ buf+=s[i++]; continue; }   /* คำสั้นมาก ต้องมีจำนวน+หน่วย */
        var amb=!q&&/\d$/.test(m.word)&&UNIT.some(function(u){return tail.indexOf(u[0])===0;});
        buf='';
        if(q){ m.end+=q.len; } else if(pending){ q=pending; }
        pending=null;
        if(preGlued) { res.push({word:pre+m.word,c:near(D,pre+m.word,products).concat(c).filter(function(r,ix,a){return a.map(function(x){return x.p.name;}).indexOf(r.p.name)===ix;}).slice(0,3),near:true,q:q}); }
        else res.push({word:m.word.trim(),base:(baseV||m.word).trim(),c:c,loose:m.loose,q:q,amb:amb,near:!!amb||!!nearV}); baseV=nearV=undefined;
        i=m.end; continue;
      }
      var qq=/\d|ค/.test(s[i])?qty(s.slice(i)):null;
      if(qq&&qq.u){ if(!flush(qq)) pending=qq; i+=qq.len; continue; }
      if(qq&&/\d/.test(s[i])&&res.length){ var nb=buf, sv=res.length; var lw=res[res.length-1]; var ww=nb.trim(); var tt; while((tt=FILL.exec(ww))) ww=ww.slice(tt[0].length).trim(); if(ww&&lw.c.length&&sib(lw.c[0].p,ww,products)){ flush(qq); i+=qq.len; continue; } }
      if(noq&&s[i]===' '&&buf.trim()&&res.length){ var kb=buf; if(flush(null)){ i++; continue; } buf=kb; }
      buf+=s[i++];
    }
    if(noq&&buf.trim()&&res.length) flush(null);
  }
  function parse(D,text,products,byCode){
    var items=[], t=clean(text.replace(/\n/g,';')).replace(/ *อีก *(?=\d)/g,' '), intent=NEG.test(t)?'neg':ASK.test(t)?'ask':'order';
    t.split(/[,;]+/).forEach(function(s){ s=s.trim(); if(!s) return;
      var bc=/^(\d{8,14})(?!\d)\s*/.exec(s);
      if(bc){ var p=byCode&&byCode[bc[1]]; items.push({word:bc[1],c:p?[{alias:bc[1],p:p}]:[],q:qty(s.slice(bc[0].length)),codeLv:p?p.lv[bc[1]]:null,near:!p}); return; }
      s=s.replace(/^\d{1,2}[.)]\s+/,'').replace(/^[-•*]\s*/,''); seg(D,s,products,items); });
    items.forEach(function(x){ fin(x); });
    if(!items.some(function(x){return x.c.length||x.each;})) intent='none';   /* ไม่มีตัวไหนพอเดาได้ = เงียบ ให้แอดมินตอบ */
    return {intent:intent,items:items};
  }
  function fin(x){
    x.warn=[]; x.ok=x.c.length===1&&!x.near&&(x.yes||!x.c[0].unsure);
    if(!x.ok&&x.c.length===1&&x.c[0].unsure) x.warn.push('ชีทติดธงเช็ค ให้ลูกค้ายืนยัน');
    if(x.amb) x.warn.push('เลขท้ายเป็นชื่อรุ่นหรือจำนวน ให้ลูกค้ายืนยัน');
    if(x.q&&x.q.u===null) x.warn.push('ไม่ได้บอกหน่วย — นับเป็นลัง');
    if(!x.q) x.warn.push('ไม่ได้บอกจำนวน');
    x.lv=x.codeLv||(x.q&&x.q.lv)||'CS'; x.n=x.q?x.q.n:null;
    if(x.lv==='DZ'){ x.lv='EA'; if(x.n!=null)x.n*=12; }
    if(x.lv==='?'){ x.warn.push('หน่วย "'+x.q.u+'" ไม่ชัด ต้องเลือก'); x.needUnit=true; }
    if(x.loose) x.warn.push('สะกดไม่ตรงเป๊ะ');
    if(x.n!=null&&(x.n>=100||x.n%1||x.n<=0)) x.warn.push('จำนวนผิดปกติ ให้ลูกค้ายืนยัน');
    if(x.ok){ var p=x.c[0].p; if(!x.needUnit&&!p.code[x.lv]) { x.warn.push('สินค้านี้ไม่มีหน่วย '+({CS:'ลัง',PA:'แพ็ค',EA:'ชิ้น'})[x.lv]); x.needUnit=true; } }
  }
  api.clean=clean;api.key=key;api.loose=loose;api.build=build;api.parse=parse;api.fin=fin;api.qty=qty;
  return api;
})();
/* ============ END ENGINE ============ */
return LO;
}
function lotSeed_(){ return [["สปอน","8850228010082","สปอนเซอร์ขวด250มล.","เช็ค","คำเดียวกันใช้กับแถว 361 (คนละสินค้า)",""],["สปอน","8850228014011","สปอนเซอร์ ออริจินัล 420มล.","เช็ค","คำเดียวกันใช้กับแถว 2 (คนละสินค้า)",""],["กระทิงใหญ่","8850228010044","กระทิงแดง150มล.","ok","",""],["กระทิงเล็ก","8850228010020","ทีโอเปล็ก100มล.","เช็ค","คำนี้น่าจะเป็นของแถว 364 (กระทิงแดง (ฝาแดง) 145มล.)",""],["เรดดื้ม่วง","8850228011270","เรดดี้บู้ท150มล.","ok","",""],["ช้างขวด","8851993616059","เบียร์ช้างคลาสสิก 620 ml. ขวด","ดูหมายเหตุ","สุรา/บุหรี่ เช็คกฎหมายก่อนขายผ่านไลน์",""],["ช้างใหญ่","8851993616059","เบียร์ช้างคลาสสิก 620 ml. ขวด","ดูหมายเหตุ","สุรา/บุหรี่ เช็คกฎหมายก่อนขายผ่านไลน์",""],["ช้างกระป๋องยาว","8851993625181","เบียร์ช้างคลาสสิก 490 cc. Can P15","ดูหมายเหตุ","สุรา/บุหรี่ เช็คกฎหมายก่อนขายผ่านไลน์",""],["ช้างยาว","8851993625181","เบียร์ช้างคลาสสิก 490 cc. Can P15","ดูหมายเหตุ","สุรา/บุหรี่ เช็คกฎหมายก่อนขายผ่านไลน์",""],["ช้างกระป๋องสั้น","8851993623095","เบียร์ช้างคลาสสิก 320ml. แคน","ดูหมายเหตุ","สุรา/บุหรี่ เช็คกฎหมายก่อนขายผ่านไลน์",""],["ช้างเล็ก","8851993613102","เบียร์ช้างคลาสสิก 320ml. ขวดเล็ก","ดูหมายเหตุ","สุรา/บุหรี่ เช็คกฎหมายก่อนขายผ่านไลน์",""],["รวงข้าวเล็ก","28854795000495","รวงข้าว30,330ml.(หลักชัยค้าสุรา)","ดูหมายเหตุ","สุรา/บุหรี่ เช็คกฎหมายก่อนขายผ่านไลน์",""],["ราชรีเล็ก","28854795000495","รวงข้าว30,330ml.(หลักชัยค้าสุรา)","ดูหมายเหตุ","สุรา/บุหรี่ เช็คกฎหมายก่อนขายผ่านไลน์",""],["ขาวเล็ก","28854795000495","รวงข้าว30,330ml.(หลักชัยค้าสุรา)","ดูหมายเหตุ","สุรา/บุหรี่ เช็คกฎหมายก่อนขายผ่านไลน์",""],["รวงข้าวใหญ่","18854795000450","รวงข้าว30,625ml.(หลักชัยค้าสุรา)","ดูหมายเหตุ","สุรา/บุหรี่ เช็คกฎหมายก่อนขายผ่านไลน์",""],["ราชรีใหญ่","18854795000450","รวงข้าว30,625ml.(หลักชัยค้าสุรา)","ดูหมายเหตุ","สุรา/บุหรี่ เช็คกฎหมายก่อนขายผ่านไลน์",""],["ขาวใหญ่","18854795000450","รวงข้าว30,625ml.(หลักชัยค้าสุรา)","เช็ค","คำเดียวกันใช้กับแถว 255 (คนละสินค้า) · สุรา/บุหรี่ เช็คกฎหมายก่อนขายผ่านไลน์",""],["รวงข้าว 40 เล็ก","28854789000517","รวงข้าว40,330ml.(กาญจนสิงขร)","ดูหมายเหตุ","สุรา/บุหรี่ เช็คกฎหมายก่อนขายผ่านไลน์",""],["กาญ 40 เล็ก","28854789000517","รวงข้าว40,330ml.(กาญจนสิงขร)","ดูหมายเหตุ","สุรา/บุหรี่ เช็คกฎหมายก่อนขายผ่านไลน์",""],["รวงข้างกาญ 40 ใหญ่","18854789000473","รวงข้าว40,625ml.(กาญจนสิงขร)","ดูหมายเหตุ","สุรา/บุหรี่ เช็คกฎหมายก่อนขายผ่านไลน์",""],["หงกลม","18852388000610","หงส์ทอง35,700ml.กล่องใน","ดูหมายเหตุ","สุรา/บุหรี่ เช็คกฎหมายก่อนขายผ่านไลน์",""],["หงแบน","18852388000627","หงส์ทอง35,350ml.","เช็ค","คำนี้น่าจะเป็นของแถว 383 (แสงโสมเหรียญทอง40,300ml.โ) · สุรา/บุหรี่ เช็คกฎหมายก่อนขายผ่านไลน์",""],["หงลิตร","18852388000733","หงส์ทอง 35 ดีกรี 1000 มล.","ดูหมายเหตุ","สุรา/บุหรี่ เช็คกฎหมายก่อนขายผ่านไลน์",""],["นิยม30เล็ก","18855155000363","นิยมไทย 30,330ml. ข้าวหอม(รง.กระทิงแดง)","ดูหมายเหตุ","สุรา/บุหรี่ เช็คกฎหมายก่อนขายผ่านไลน์",""],["นิยม 30 ใหญ่","18855155000370","นิยมไทย 30,625 มล. ข้าวหอม(รง.กระทิงแดง)","ดูหมายเหตุ","สุรา/บุหรี่ เช็คกฎหมายก่อนขายผ่านไลน์",""],["นิยม 40 เล็ก","18855155000301","นิยมไทย 40,330ml. ข้าวหอม(รง.กระทิงแดง)","ดูหมายเหตุ","สุรา/บุหรี่ เช็คกฎหมายก่อนขายผ่านไลน์",""],["พญานาคใหญ่","18854790000554","พญานาค30,625ml.","ดูหมายเหตุ","สุรา/บุหรี่ เช็คกฎหมายก่อนขายผ่านไลน์",""],["ซาโต้บ๊วย","18850486100652","ซาโต้ สาโทซ่า รสอูเมะป๊อบ 320มล.","ดูหมายเหตุ","สุรา/บุหรี่ เช็คกฎหมายก่อนขายผ่านไลน์",""],["ซาโต้มะนาว","18850486100560","ซาโต้ สาโทซ่า รสเลม่อนไลม์ฟิซ 320มล.","ดูหมายเหตุ","สุรา/บุหรี่ เช็คกฎหมายก่อนขายผ่านไลน์",""],["ซาโต้โคล่า","18850486100577","ซาโต้ สาโทซ่า รสโคล่าบอมบ์ 320มล.","ดูหมายเหตุ","สุรา/บุหรี่ เช็คกฎหมายก่อนขายผ่านไลน์",""],["แสงกลม","18851707000188","แสงโสมเหรียญทอง40,700ml.โฉมใหม่","ดูหมายเหตุ","สุรา/บุหรี่ เช็คกฎหมายก่อนขายผ่านไลน์",""],["แสงแบน","18851707000171","แสงโสมเหรียญทอง40,300ml.โฉมใหม่","ดูหมายเหตุ","สุรา/บุหรี่ เช็คกฎหมายก่อนขายผ่านไลน์",""],["ชุนใหญ่","18852388000160","เชี่ยงชุน28,625ml.(บางยี่ขัน)","ดูหมายเหตุ","สุรา/บุหรี่ เช็คกฎหมายก่อนขายผ่านไลน์",""],["ขันถุง","08850124037480","12007081@คาร์เนชั่นนมข้นถุง 2กก.","เช็ค","คำเดียวกันใช้กับแถว 17 (คนละสินค้า)","80158@ทีพอทนมข้นถุง 2กก. (08858705601235)"],["สดกระป๋อง","08850124071002","12023939@คาร์เนชั่นเอ็กซ์ตร้า 385ก.","ok","","PM08/05/69@3939คาร์เนชั่นเอ็กซ์ตร้า 385ก. 1*48 (084730421153264)"],["ขันถุง","18858705614799","1113101@คาร์เนชั่นนมข้นถุง 2.1กก.","เช็ค","คำเดียวกันใช้กับแถว 10 (คนละสินค้า)","12007081@คาร์เนชั่นนมข้นถุง 2กก. (08850124037480)"],["ไข่เจียวกระป๋อง","08850124018212","8101174@คาร์เนชั่นไข่เจียว 405ก.","ok","","1151135@คาร์เนชั่นไข่เจียว 1กก. (18858705609429)"],["สดกล่อง","18858705613440","1151260@คาร์เนชั่นเอ็กซ์ตร้า (กล่อง) 1ลิตร","ok","","1151136@คาร์เนชั่นเอ็กซ์ตร้าถุง 1กก. (18858705609443)"],["ขันสั่น","78851012011314","8101134@คาร์เนชั่นนมข้น 388ก.","ok","","1113227@คาร์เนชั่นข้นหวาน แบบกระป๋อง 388ก. (18858705616274)"],["ขันสูง","08850124037923","12007228@คาร์เนชั่นนมข้น 505ก.","ok","","8101134@คาร์เนชั่นนมข้น 388ก. (78851012011314)"],["ไข่เจียวถุง","18858705609429","1151135@คาร์เนชั่นไข่เจียว 1กก.","ok","","1112148@คาร์เนชั่นไข่เจียว 140ก. (18858705605605)"],["สดถุง","18858705609443","1151136@คาร์เนชั่นเอ็กซ์ตร้าถุง 1กก.","ok","","1151260@คาร์เนชั่นเอ็กซ์ตร้า (กล่อง) 1ลิตร (18858705613440)"],["ไข่เจียวเล็ก","18858705605605","1112148@คาร์เนชั่นไข่เจียว 140ก.","ok","","1151135@คาร์เนชั่นไข่เจียว 1กก. (18858705609429)"],["ทีพอทกล่อง","18858705613037","1113023@ทีพอทเอ็กซ์ตร้า 1ลิตร","ok","","1112581@ทีพอทเอ็กซ์ตร้าถุง 1กก. (18858705609405)"],["ทีพอทขันถุง","08858705601235","80158@ทีพอทนมข้นถุง 2กก.","ok","","12007081@คาร์เนชั่นนมข้นถุง 2กก. (08850124037480)"],["หมีโกมอล","08850124041531","80010@หมีโกลด์มอลต์ 140มล.","ok","","80011@หมีโกลด์ชาขาว 140มล. (08850124041500)"],["หมีเหลือง","08850124000903","8101008@สเตอริไลส์ตราหมี 140มล.P6","ok","","8101019@สเตอริไลส์ตราหมีไขมันต่ำ 140มล.P6 (08850124022011)"],["เบอร์ดี้แดง","8850250310358","เบอร์ดี้ ลาเต้ 170มล.","เช็ค","ชื่อไม่ตรง PDDT เช็คว่าใช่ตัวนี้ · สินค้าเดียวกับแถว 197 (ชื่อใน BQ ซ้ำ)","เบอร์ดี้ ลาเต้ 170มล. (8850250370352)"],["รสดีโล","88502500110572","รสดีหมู 800ก.105บ.","ok","",""],["รสดีไก่โล","88502500110954","รสดีไก่ 800ก.105บ.","ok","",""],["รสดี27","88502500110336","รสดีหมู 155ก.27บ.","ดูหมายเหตุ","ผูกกับราคา เปลี่ยนราคาแล้วต้องแก้",""],["รสดี 13","88502500110268","รสดีหมู 70ก.13บ.","ดูหมายเหตุ","ผูกกับราคา เปลี่ยนราคาแล้วต้องแก้",""],["รสดี 63","88502500110404","รสดีหมู 400ก.63บ.","ดูหมายเหตุ","ผูกกับราคา เปลี่ยนราคาแล้วต้องแก้",""],["ชูรส 10 บาท","38850250001660","อายิโนะโมะโต๊ะ72ก.10บ.","ดูหมายเหตุ","ผูกกับราคา เปลี่ยนราคาแล้วต้องแก้",""],["ยำยำส้มกล่อง","78850250172846","ยำยำจัมโบ้ รสต้มยำกุ้งน้ำข้น 63ก.(30ซอง)","ok","",""],["เอสแดง","8850170100794","เอสเอ็มเอสแดง","ดูหมายเหตุ","สุรา/บุหรี่ เช็คกฎหมายก่อนขายผ่านไลน์",""],["เอสเขียว","8850170100800","เอสเอ็มเอสเขียว","ดูหมายเหตุ","สุรา/บุหรี่ เช็คกฎหมายก่อนขายผ่านไลน์",""],["กรองทิพย์ใหญ่","8850170100152","กรองทิพย์90(10/แถว)","ดูหมายเหตุ","สุรา/บุหรี่ เช็คกฎหมายก่อนขายผ่านไลน์",""],["มิตรผล","8850256000529","มิตรผล น้ำตาลทรายขาว 1กก.","เช็ค","ชื่อไม่ตรง PDDT เช็คว่าใช่ตัวนี้ · สินค้าเดียวกับแถว 163 (ชื่อใน BQ ซ้ำ)","มิตรผล น้ำตาลทรายขาว กส.เขียว 1กก. (98850256100390)"],["มิตรผลแพง","8850256000529","มิตรผล น้ำตาลทรายขาว 1กก.","เช็ค","ชื่อไม่ตรง PDDT เช็คว่าใช่ตัวนี้ · สินค้าเดียวกับแถว 163 (ชื่อใน BQ ซ้ำ)","มิตรผล น้ำตาลทรายขาว กส.เขียว 1กก. (98850256100390)"],["มิตรผลถูก","98850256100390","มิตรผล น้ำตาลทรายขาว กส.เขียว 1กก.","ok","",""],["มิตตรผลแพง","8850256000529","มิตรผล น้ำตาลทรายขาว 1กก.","ดูหมายเหตุ","สินค้าเดียวกับแถว 29 (ชื่อใน BQ ซ้ำ)",""],["เชื่อมเล็ก","98850256000973","มิตรผล น้ำเชื่อม 800 มล.","ok","",""],["เชื่อมใหญ่","98850256000935","มิตรผล น้ำเชื่อม ถุง 1800 ml","ok","",""],["เป๊ปซี่ 13","8858998591220","เป๊ปซี่ 345มล.(รุ่นใหม่)","ดูหมายเหตุ","ผูกกับราคา เปลี่ยนราคาแล้วต้องแก้",""],["เป๊ปซี้ 10 บาท","8858998596423","เป๊ปซี่ 250มล.","ดูหมายเหตุ","ผูกกับราคา เปลี่ยนราคาแล้วต้องแก้",""],["1.49","8858998591916","เป๊ปซี่-โคล่า ขวด1.49ลิตร(แพ็ค12)","ok","",""],["เป๊ปซี่ 19","8858998591336","เป๊ปซี่ 640 มล","ดูหมายเหตุ","ผูกกับราคา เปลี่ยนราคาแล้วต้องแก้",""],["เป๊ปซี 17","8858998591398","เป๊ปซี่ 545มล.","ดูหมายเหตุ","ผูกกับราคา เปลี่ยนราคาแล้วต้องแก้",""],["สติงแดง","8858998594535","สติงค์ สตรอว์เบอร์รี่ 250มล.","ok","",""],["น้ำเงินถัง","8858868800650","ฉัตร น้ำเงิน ข้าวขาว5% 15กก.","เช็ค","ชื่อไม่ตรง PDDT เช็คว่าใช่ตัวนี้ · สินค้าเดียวกับแถว 204 (ชื่อใน BQ ซ้ำ)","ข้าวตราปลาน้ำเงิน 15 กก. (1500060)"],["น้ำเงินถัง","8858868800650","ฉัตร น้ำเงิน ข้าวขาว5% 15กก.","ดูหมายเหตุ","สินค้าเดียวกับแถว 36 (ชื่อใน BQ ซ้ำ)",""],["น้ำเงินโล","5978885018760","ฉัตร น้ำเงิน ข้าวขาว5% 1กก.","เช็ค","ชื่อไม่ตรง PDDT เช็คว่าใช่ตัวนี้ · สินค้าเดียวกับแถว 190 (ชื่อใน BQ ซ้ำ)","ษฎา น้ำตาลทรายขาวบริสุทธิ์ ถุงน้ำเงิน 1กก. (8854570005017)"],["น้ำเงินโล","5978885018760","ฉัตร น้ำเงิน ข้าวขาว5% 1กก.","ดูหมายเหตุ","สินค้าเดียวกับแถว 39 (ชื่อใน BQ ซ้ำ)",""],["น้ำเงิน 5 โล","3798885886880","ฉัตร ชากังราว น้ำเงิน 5กก.","เช็ค","ชื่อไม่ตรง PDDT เช็คว่าใช่ตัวนี้","ฉัตร น้ำเงิน ข้าวขาว5% 5กก. (6643042058105)"],["เพชรถัง","8858868802289","ฉัตร เพชร ข้าวหอม100% 15กก.","เช็ค","ชื่อไม่ตรง PDDT เช็คว่าใช่ตัวนี้","ฉัตร เพชร ข้าวหอม100% 5กก. (2272885886880)"],["ดำแดง 5 กก","7000056885018","ฉัตร ข้าวหอมมะลิใหม่ 5กก.","เช็ค","ชื่อไม่ตรง PDDT เช็คว่าใช่ตัวนี้","น้ำเต้า ข้าวหอมมะลิข้าวใหม่ 5กก. (N8858980200048)"],["เหนียวชมพู","4376885018761","ฉัตร ข้าวเหนียวอีสาน 1กก.","ok","",""],["เงิน 5 กก","6643042058105","ฉัตร น้ำเงิน ข้าวขาว5% 5กก.","ok","",""],["น้ำเงินท้อน","8858868803811","ฉัตร ชากังราว น้ำเงิน 40กก.","เช็ค","ชื่อไม่ตรง PDDT เช็คว่าใช่ตัวนี้","ฉัตร น้ำเงิน ข้าวขาว5% 40กก. (8858868804382)"],["บอยแดง","8850423001090","เฮลบลูบอยแดง710มล.","ok","",""],["บอบเขียว","8850423001083","เฮลบลูบอยเขียว710มล.","ok","",""],["เอ็ม","8851123212267","M-150 150มล.","เช็ค","คำนี้น่าจะเป็นของแถว 392 (เอ็มดี บุกกรุบรสทะเลต้มยำ)",""],["เอ็ม10บาท","08851123241298","M-150 150มล. รุ่น 10 บาท","เช็ค","คำนี้น่าจะเป็นของแถว 392 (เอ็มดี บุกกรุบรสทะเลต้มยำ) · ผูกกับราคา เปลี่ยนราคาแล้วต้องแก้",""],["C-Vitt เหลือง","08851123237024","C-Vitt มะนาว 140มล.","ดูหมายเหตุ","สินค้าเดียวกับแถว 306 (ชื่อใน BQ ซ้ำ)",""],["ชูรสโล","08851123237055","C-Vitt ส้ม 140มล.","เช็ค","คำนี้น่าจะเป็นของแถว 194 (อายิโนะโมะโต๊ะ72ก.10บ.) · สินค้าเดียวกับแถว 354 (ชื่อใน BQ ซ้ำ)",""],["ซี แดง","08851123237086","C-Vitt ทับทิม 140มล.","ok","","แป้งโพรเทคส์ เพอร์ฟูม พีโอนี ทับทิม 140ก. (18850006820527)"],["โสมฝากดำ","08851123233026","โสมอินซัม น้ำตาลน้อย 100 มล.","ok","",""],["โสมฝากทอง","28852314120020","โสมGSD100มล.","ok","",""],["โอที","28852314191198","โอที เครื่องดื่มผสมโสม 150มล.","ok","",""],["น้ำตาลท่อน","00500100008","มิตรเกษตร น้ำตาลทรายขาว 50กก.","เช็ค","ชื่อไม่ตรง PDDT เช็คว่าใช่ตัวนี้ · สินค้าเดียวกับแถว 88 (ชื่อใน BQ ซ้ำ)","มิตรผล น้ำตาลอ้อยผสมน้ำตาลมะพร้าว 1กก. (98850256000683)"],["น้ำตาลร่วง","00500100008","มิตรเกษตร น้ำตาลทรายขาว 50กก.","เช็ค","ชื่อไม่ตรง PDDT เช็คว่าใช่ตัวนี้ · สินค้าเดียวกับแถว 88 (ชื่อใน BQ ซ้ำ)","มิตรผล น้ำตาลอ้อยผสมน้ำตาลมะพร้าว 1กก. (98850256000683)"],["น้ำตาลตัก","00500100008","มิตรเกษตร น้ำตาลทรายขาว 50กก.","เช็ค","ชื่อไม่ตรง PDDT เช็คว่าใช่ตัวนี้ · สินค้าเดียวกับแถว 88 (ชื่อใน BQ ซ้ำ)","มิตรผล น้ำตาลอ้อยผสมน้ำตาลมะพร้าว 1กก. (98850256000683)"],["น้ำตาลรอง","00500100008","มิตรเกษตร น้ำตาลทรายขาว 50กก.","เช็ค","ชื่อไม่ตรง PDDT เช็คว่าใช่ตัวนี้ · สินค้าเดียวกับแถว 88 (ชื่อใน BQ ซ้ำ)","มิตรผล น้ำตาลอ้อยผสมน้ำตาลมะพร้าว 1กก. (98850256000683)"],["ตัก","00500100008","มิตรเกษตร น้ำตาลทรายขาว 50กก.","ดูหมายเหตุ","สินค้าเดียวกับแถว 14 (ชื่อใน BQ ซ้ำ)",""],["น้ำตาล","00500100008","มิตรเกษตร น้ำตาลทรายขาว 50กก.","ดูหมายเหตุ","สินค้าเดียวกับแถว 14 (ชื่อใน BQ ซ้ำ)",""],["ดีน่า","8853002080073","ดีน่า งาดำ 180มล.","ดูหมายเหตุ","สินค้าเดียวกับแถว 308 (ชื่อใน BQ ซ้ำ)",""],["ดีน่าเขียว","18853002301878","ดีน่า จมูกข้าว 180มล.","เช็ค","ชื่อไม่ตรง PDDT เช็คว่าใช่ตัวนี้","ดีน่า จมูกข้าวน้ำตาลน้อย 180มล. (18853002302240)"],["งาดำ 10 บาท","8853002080073","ดีน่า งาดำ 180มล.","ดูหมายเหตุ","สินค้าเดียวกับแถว 28 (ชื่อใน BQ ซ้ำ) · ผูกกับราคา เปลี่ยนราคาแล้วต้องแก้",""],["ดัชม่วง","18851717040242","ดัชมิลล์ รสบลูเบอร์รี่ 180มล.","ok","","ดัชมิลล์ รสสตรอเบอร์รี่ 180มล. (18851717040013)"],["โดเรมอนตามด้วนสี","28851717040225","ดัชมิลล์ คิดส์ รสผลไม้รวม 90มล.","ok","","ดัชมิลล์ คิดส์ รสเบอร์รี่รวม 90มล. (28851717040355)"],["โดเรมอนตามด้วยสี","28851717040218","ดัชมิลล์ คิดส์ รสสตรอเบอร์รี่ 90มล.","เช็ค","ชื่อไม่ตรง PDDT เช็คว่าใช่ตัวนี้ · คำเดียวกันใช้กับแถว 322,382 (คนละสินค้า)","ดัชมิลล์ คิดส์ รสส้ม 90มล. (28851717040201)"],["โดเรมอนตามด้วยสี","28851717040201","ดัชมิลล์ คิดส์ รสส้ม 90มล.","เช็ค","คำเดียวกันใช้กับแถว 313,382 (คนละสินค้า)","ดัชมิลล์ คิดส์ รสผลไม้รวม 90มล. (28851717040225)"],["โดเรมอนตามด้วยสี","28851717040270","ดัชมิลล์ คิดส์ รสบลูเบอร์รี่ 90มล.","เช็ค","คำเดียวกันใช้กับแถว 313,322 (คนละสินค้า)","ดัชมิลล์ คิดส์ รสสตรอเบอร์รี่ 90มล. (28851717040218)"],["ดาวฟ้า","18850310001223","แป้งตราดาวฟ้า 1000 กรัม","ok","",""],["บัวแดง","18850310000738","แป้งตราบัวแดง 1000 กรัม","ok","",""],["หง ขาว","18850310000714","แป้งสาลีหงส์ขาว 1000ก.(ห่าน)","ok","",""],["แอลแดง","4806504610495","แอล&เอ็มแดง7.1","ดูหมายเหตุ","สุรา/บุหรี่ เช็คกฎหมายก่อนขายผ่านไลน์",""],["แอลเขียว","4806504610501","แอล&เอ็มเขียว7.1","ดูหมายเหตุ","สุรา/บุหรี่ เช็คกฎหมายก่อนขายผ่านไลน์",""],["สตอร์ม","4806504611836","แอล&เอ็ม สตอร์ม 7.1","ดูหมายเหตุ","สุรา/บุหรี่ เช็คกฎหมายก่อนขายผ่านไลน์",""],["สกอร์ฟ้า","8886419700661","สกอร์บลู","ดูหมายเหตุ","สุรา/บุหรี่ เช็คกฎหมายก่อนขายผ่านไลน์",""],["องุ่นเล็ก","28850210000033","องุ่นขวด 1 ลิตร","ok","",""],["โฟช็อค","38850188250307","โฟโมสต์ช็อค225มล.","ok","",""],["โฟหวาน","38850188250208","โฟโมสต์หวาน225มล.","ok","",""],["โฟจืด","38850188250109","โฟโมสต์จืด225มล.","ok","",""],["เหยี่ยวกล่อง","18850188800195","นกเหยี่ยว นมสด กล่อง 1000มล.","ok","",""],["เหยี่ยว กระป๋อง","48850188170206","นกเหยี่ยว นมสด กป. 375ก.","ok","",""],["หงส้มถัง","1500080","ข้าวตราหงส์หยก สีส้ม 15 กก.","ok","",""],["นกส้ม ครึ้งถัง","7500080","ข้าวตราหงส์หยก สีส้ม 7.5 กก.","ok","",""],["นกท่อน","4911191","ข้าวตราหงส์หยก สีส้ม 45 กก.","ok","",""],["เจ้าโล","18850298110009","แป้งข้าวเจ้าตราช้างสามเศียร 1000ก.","ok","",""],["เหนียวโล","18850298210006","แป้งข้าวเหนียวตราช้างสามเศียร 1000ก.","ok","",""],["โออิชิ 15","8854698014342","โออิชิกรีนทีรสน้ำผึ้งผสมมะนาว 370มล.P6","ดูหมายเหตุ","ผูกกับราคา เปลี่ยนราคาแล้วต้องแก้",""],["โออิชิเขียว 15 บาท","8854698014441","โออิชิกรีนทีรสต้นตำรับ 370มล.P6","ดูหมายเหตุ","ผูกกับราคา เปลี่ยนราคาแล้วต้องแก้",""],["โออิชิส้ม","8854698014519","โออิชิกรีนทีรสข้าวญี่ปุ่น 370มล.P6","ok","",""],["โออิชิกล่องเหลือง","8854698002011","โออิชิชาเขียวน้ำผึ้งผสมมะนาว 180ml.P4","ok","",""],["นิยม 40 ใหญ่","8854698015448","โออิชิกรีนทีกลิ่นองุ่นเคียวโฮ 180 มล.P4","เช็ค","คำนี้น่าจะเป็นของแถว 353 (นิยมไทย 40,625 มล. ข้าวหอ)",""],["โออิชิมะนาว 500","8854698005012","โออิชิชาเขียวน้ำผึ้งผสมมะนาว500ml.","ok","",""],["ชาคูซ่า ม่วง","8854698016919","โออิชิชาคูลล์ซ่าชาเขียวโซดากลิ่นองุ่นเคียวโฮ 320 มล.P6","ok","",""],["ชาคูซ่า เหลือง","8854698010665","โออิชิชาคูลล์ซ่าชาเขียวโซดากลิ่นฮันนี่เลมอน320ml.P6","ok","",""],["แลคตาซอย 15 บาท","18850267118227","แลคตาซอย300มล.","ดูหมายเหตุ","ผูกกับราคา เปลี่ยนราคาแล้วต้องแก้",""],["ชาช่า","8859559601112","ชาช่า เมล็ดทานตะวันรสมะพร้าว 72ก.","ดูหมายเหตุ","สินค้าเดียวกับแถว 293 (ชื่อใน BQ ซ้ำ)","ชาช่า เมล็ดทานตะวัน 5รส 72ก. (8859559601082)"],["ชาช่ามะพร้าว 20","8859559601112","ชาช่า เมล็ดทานตะวันรสมะพร้าว 72ก.","ดูหมายเหตุ","สินค้าเดียวกับแถว 58 (ชื่อใน BQ ซ้ำ) · ผูกกับราคา เปลี่ยนราคาแล้วต้องแก้",""],["เขียว 20","8859559601112","ชาช่า เมล็ดทานตะวันรสมะพร้าว 72ก.","ดูหมายเหตุ","สินค้าเดียวกับแถว 58 (ชื่อใน BQ ซ้ำ) · ผูกกับราคา เปลี่ยนราคาแล้วต้องแก้",""],["ชาช่าเขียว 5 บาท","8859559600368","ชาช่า เมล็ดทานตะวันรสมะพร้าว 15ก.","ดูหมายเหตุ","ผูกกับราคา เปลี่ยนราคาแล้วต้องแก้",""],["ชาช่าเขียว 10 บาท","8859559600597","ชาช่า เมล็ดทานตะวันรสมะพร้าว 30ก.","ดูหมายเหตุ","สินค้าเดียวกับแถว 65 (ชื่อใน BQ ซ้ำ) · ผูกกับราคา เปลี่ยนราคาแล้วต้องแก้",""],["ดีโด้ฝาฟอย ส้ม","8850952001035","ดีโด้ ส้ม 300มล.","ok","",""],["ฝาฟอยม่วง","8850952005033","ดีโด้ องุ่น 300มล.","ok","",""],["ดีโด่ 10 บาทสีชมพู","8850952003060","ดีโด้ ลิ้นจี่ 450มล.","ดูหมายเหตุ","ผูกกับราคา เปลี่ยนราคาแล้วต้องแก้",""],["ดีโด้ 5 บาทฝาเกียว","8850952025024","ดีโด้ สตรอเบอร์รี่ 200มล.","ดูหมายเหตุ","ผูกกับราคา เปลี่ยนราคาแล้วต้องแก้",""],["ครัวโล","8852633330915","ครัววังทิพย์ แป้งทอดกรอบ 1000ก.","ok","",""],["ครัสครึ้งโล","8852633330526","ครัววังทิพย์ แป้งทอดกรอบ 500ก.","ok","",""],["ผึ้งขวด","18858741400066","ผึ้งขวด 1 ลิตร","ok","",""],["วัวแดง","38852537011164","ไทยเดนมาร์ค นมยูเอชที รสจืด 180มล.","ok","",""],["วัวหวาน","38852537012161","ไทยเดนมาร์ค นมยูเอชที รสหวาน 180มล.","ok","",""],["มันโล","8 853820 002028","แป้งมันตราปลามังกร 1 กก.","ok","",""],["มันครึ้ง","8 853820 002011","แป้งมันตราปลามังกร 0.5 กก","ok","",""],["แป้งท้าว","8 853820 002035","แป้งท้าวตราปลามังกร 0.5 กก","ok","",""],["สาคูขาวเล็ก","8 853820 002042","สาคูเล็กตราปลามังกร 0.5 กก","ok","",""],["อัมพวาเล็ก","18850161166157","อัมพวา กะทิ 250มล.P6","ok","",""],["อัมพวาขวด","28850161166147","อัมพวา กะทิ 1000มล.ขวด","ok","",""],["อัมพวากลาง","18850161166232","อัมพวา กะทิ 500มล.P3","ok","",""],["บาวแดง","18855790000018","คาราบาวแดง 150มล.","ดูหมายเหตุ","สินค้าเดียวกับแถว 6 (ชื่อใน BQ ซ้ำ)",""],["มาม่าน้ำใส","28850987101292","มาม่าต้มยำกุ้ง55ก.","ok","",""],["มาม่าน้ำขัน","28850987128329","มาม่าต้มยำกุ้งน้ำข้น55ก.","ok","",""],["มาม่ากระป๋อง","8850987128806","มาม่าคัพต้มยำกุ้งน้ำข้น 60ก.","ok","",""],["มาม่ากระป๋องตัมยำ","8850987128790","มาม่าคัพต้มยำกุ้ง 60ก.","ok","",""],["แจ๋ว 1000","08850002022225","108SHOP 3แจ๋ว ผงซักฟอก 1000ก.","ok","",""],["โรซ่าถุง","18850511321670","โรซ่า มะเขือเทศ 1000ก.","ok","",""],["โรซ่ากลม","88850511121187","โรซ่า ปลาแมคเคอเรล155ก.","ok","",""],["โรซ่าพริกถุง","18850511321687","โรซ่า ซอสพริก 1000ก.","ok","",""],["โรซ่าแบน","48850511121196","โรซ่า ปลาแมคฯ 190ก.","ok","",""],["ไฮคิว","88850511121026","ไฮคิว ปลาแมคฯ 155ก.","ok","",""],["ดรีมฟ้า","18854729500025","ดรีมมี่ ครีมเทียม สีฟ้า 1000ก.","ดูหมายเหตุ","สินค้าเดียวกับแถว 385 (ชื่อใน BQ ซ้ำ)",""],["ดรีมฟ้า","18854729500025","ดรีมมี่ ครีมเทียม สีฟ้า 1000ก.","ดูหมายเหตุ","สินค้าเดียวกับแถว 129 (ชื่อใน BQ ซ้ำ)",""],["ดรีมแดง","8854729510294","ดรีมเมอร์ ครีมเทียม สีแดง 1000ก.","ok","",""],["เด็กแดง","28850100000013","ไวไวปรุงสำเร็จ55ก.","ok","",""],["ก้ามปูกล่อง","28850100001454","ไวไวเส้นหมี่น้ำใส55ก. (ก้ามปู)","ok","",""],["อบเล็ก","28850100002390","เส้นหมี่อบแห้ง ไวไว 180ก.","ok","",""],["สปายม่วง","18850382001213","สปายบัตเตอร์ฟลายคิส 275 มล.","ดูหมายเหตุ","สุรา/บุหรี่ เช็คกฎหมายก่อนขายผ่านไลน์",""],["ยาบำรุง","18895111963875","น้ำดำ 150มล.","ok","",""],["เด็กโบ้","18850206113290","เด็กสมบูรณ์ ซีอิ๊วขาว 1000มล.","เช็ค","ชื่อไม่ตรง PDDT เช็คว่าใช่ตัวนี้","เด็กสมบูรณ์ ชุดอร่อยติดบ้าน ซีอิ๊วขาว+เต้าเจี้ยว+ดำส้ม (18850206903471)"],["เด็กใหญ่","18850206011022","เด็กสมบูรณ์ ซีอิ๊วขาว 700มล.","เช็ค","ชื่อไม่ตรง PDDT เช็คว่าใช่ตัวนี้","เด็กสมบูรณ์ ซีอิ๊วขาวเห็ดหอม 700มล. (18850206010025)"],["ขาวใหญ่","18850206011022","เด็กสมบูรณ์ ซีอิ๊วขาว 700มล.","เช็ค","ชื่อไม่ตรง PDDT เช็คว่าใช่ตัวนี้ · คำเดียวกันใช้กับแถว 81 (คนละสินค้า)","เด็กสมบูรณ์ ซีอิ๊วขาวเห็ดหอม 700มล. (18850206010025)"],["เห็ดใหญ่","18850206010025","เด็กสมบูรณ์ ซีอิ๊วขาวเห็ดหอม 700มล.","เช็ค","ชื่อไม่ตรง PDDT เช็คว่าใช่ตัวนี้","เด็กสมบูรณ์ ซีอิ๊วขาว 700มล. (18850206011022)"],["เด็กส้ม","18850206066039","เด็กสมบูรณ์ ซีอิ๊วดำฉลากส้ม 940มล.","ok","","ง่วนเชียง ซีอิ๊วดำ ฉลากส้ม 940มล. (18851912020599)"],["เต้าเจี้ยวใหญ่","18850206160027","เด็กสมบูรณ์ เต้าเจี้ยว 800มล.","เช็ค","ชื่อไม่ตรง PDDT เช็คว่าใช่ตัวนี้","เด็กสมบูรณ์ ชุดอร่อยติดบ้าน ซีอิ๊วขาว+เต้าเจี้ยว+ดำส้ม (18850206903471)"],["หอยใหย่","18850038400032","แม่ครัว ซอสหอยนางรม 600มล.","ok","","เมกาเชฟ ซอสหอยนางรม 600ก. (18857118730324)"],["หอยกลาง","18850038400025","แม่ครัว ซอสหอยนางรม 300มล.","ok","","แม่ครัว ซอสหอยนางรม 600มล. (18850038400032)"],["หอยเล็ก","18850038400018","แม่ครัว ซอสหอยนางรม 150มล.","ok","","แม่ครัว ซอสหอยนางรม 300มล. (18850038400025)"],["ภูเขาขวดแก้ว","48851954100687","ภูเขาฝาเขียว 600มล","ok","",""],["ภูเขาพลาสติก","48851954101240","ภูเขาฝาเขียว 1000มล","ok","",""],["ภูเขาเล็ก","88851954101606","ภูเขาฝาเขียว 200มล","ok","",""],["ทิพรสใหญ่","18850545777559","ทิพรส น้ำปลาเพท 700มล.","ดูหมายเหตุ","สินค้าเดียวกับแถว 372 (ชื่อใน BQ ซ้ำ)",""],["ทิพรสใหญ่","18850545777559","ทิพรส น้ำปลาเพท 700มล.","ดูหมายเหตุ","สินค้าเดียวกับแถว 113 (ชื่อใน BQ ซ้ำ)",""],["ทิพรส 700","18850545777559","ทิพรส น้ำปลาเพท 700มล.","ดูหมายเหตุ","สินค้าเดียวกับแถว 113 (ชื่อใน BQ ซ้ำ)",""],["ไก่หยอง","8859580900307","เอ็มดี เปี๊ยะใส้ไก่หยอง 42ก. P12","ok","",""],["บุกแดง","8859580900857","เอ็มดี บุกกรุบรสหมาล่า 22ก. P12","ok","",""],["ฟูลมูนแดง","8855796005034","ฟูลมูนเรด 275 มล.","ดูหมายเหตุ","สุรา/บุหรี่ เช็คกฎหมายก่อนขายผ่านไลน์",""],["ไดโนเสาร์ถัง","8859979925354","ไดโนเสาร์ ข้าวหอมใหม่ 15กก.","ok","",""],["บัวชมพูถัง","8851212190155","ตงฮั้ว บัวชมพู 15กก.","ok","",""],["หอมท่อน","8851212200403","ตงฮั้ว หอมมะลิ 40กก.","ok","",""],["หอมทอง 5 กก","8851212230059","ตงฮั้ว ข้าวหอมทอง ถุงเขียว 5กก.","ok","",""],["2เค","18859889600011","2K น้ำตาลทรายขาว 1กก.","ok","",""],["อสร ใหญ่","48858935387006","อสร.น้ำส้มสายชู 700มล.","ok","",""],["หอมฟ้าถัง","8858795115148","ส้มโอ ข้าวหอมมะลิ 15กก.","เช็ค","ชื่อไม่ตรง PDDT เช็คว่าใช่ตัวนี้","ส้มโอ หอมมะลิ 15กก. (8858795115032)"],["พาเลซถุง","18850762080494","พาเลซ นมข้นหวาน(ถุง) 2 กก.","ok","",""],["พาเลซกระป๋อง","8850762060062","พาเลซ นมข้นหวาน 380มล.","ok","",""],["มะลิขาวกระป๋อง","18850151061110","มะลิ นมข้นหวาน 355ก.","เช็ค","ชื่อไม่ตรง PDDT เช็คว่าใช่ตัวนี้","มะลิ นมข้นหวาน 2กก. (18850151951206)"],["มะลิทอง","18850151951022","มะลิ โกลด์ นมข้นหวาน 380ก.","เช็ค","ชื่อไม่ตรง PDDT เช็คว่าใช่ตัวนี้","พาเลซ นมข้นหวาน 380มล. (8850762060062)"],["เค็มใหญ่","8858989001011","ตราเสือ ซีอิ๊วดำเค็ม 620 มล.","ok","",""],["กุ้งแก้ว","18859680700019","กุ้งแดง นํ้าปลาผสม 700มล.PET","ok","",""],["กุ้งดี","18859680700019","กุ้งแดง นํ้าปลาผสม 700มล.PET","ok","",""],["น้ำส้มถูก","18859680700026","82 นํ้าส้มสายชูเทียม6% 700มล.","ok","","แม่ครัวบางแสน น้ำส้มสายชูเทียม6% 700มล. (18850038500251)"],["ทูโกงาดำ","18851028001161","ไวตามิลค์ ทูโกอินแบลค 300 มล.","ok","",""],["ทูโกขวด","18851028140020","ไวตามิลล์ทูโก 300 มล.(รุ่นเดี่ยว)","ok","",""],["กล้วยแดงท่อน","8859583900113","ตรากล้วย ข้าวเหลืองอ่อน แดง 45กก.","ok","",""],["กล้วยส้มถัง","8859583900328","ตรากล้วย ข้าวเหลืองอ่อนประหยัด ส้ม 14กก.","ok","",""],["กล้วยแดง 5 กก","8859583111130","ตรากล้วย ข้าวเหลืองอ่อน แดง 5กก.","ok","",""],["มะนาวฟ้าไทย","28854334001860","ฟ้าไทย น้ำมะนาว 1000มล.","ok","",""],["ฟ้าไทยน้ำสีฟ้า","28854334000931","ฟ้าไทย น้ำก๋วยเตี๋ยวน้ำใส 350ก.","ok","",""],["มะพร้าวขวด","8850157550833","เมจิกฟาร์มเฟรช น้ำมะพร้าว 240มล.(ขวด)","ok","",""],["น่องเหลือง ใหญ่","8850157527873","โลตัส ขนมน่องไก่ รสBBQเกาหลีผสมสาหร่าย 132ก.","ok","",""],["ปลาไทยครึ้งโล","18858651630034","ปลาไทย แป้งมัน 0.5กก.","ok","",""],["ปลาไทยโล","18858651630041","ปลาไทย แป้งมัน 1กก.","ok","",""],["ปุไทย 5 บาท","68850765010943","ปูไทย รสปลาหมึก 14ก.","ดูหมายเหตุ","ผูกกับราคา เปลี่ยนราคาแล้วต้องแก้",""],["คริสตัส ใหญ่","8851952350796","คริสตัล น้ำดื่ม 1500มล.","ดูหมายเหตุ","สินค้าเดียวกับแถว 55 (ชื่อใน BQ ซ้ำ)",""],["กุ้วงแก้ว","8856329000014","กุ้งน้ำปลา 720 มล.","ok","",""],["เหนียวงู","60157288589","ข้าวเหนียว ตราสามงู(เชือกขาวแดง)  45กก.","ok","",""],["แมวเขียว","8859441400083","ตราแมว ยาเส้น สีเขียว","ดูหมายเหตุ","สุรา/บุหรี่ เช็คกฎหมายก่อนขายผ่านไลน์",""],["เรือใบ","18856537000025","เรือแสงเพชร ซีอิ๊วขาวสูตร1 700มล.","เช็ค","ชื่อไม่ตรง PDDT เช็คว่าใช่ตัวนี้","เรือแสงเพชร ซีอิ๊วขาวสูตร1 300มล. (28856537000039)"],["โปร","48850002912258","โปร ล้างจานสูตรเข้มข้น 400 มล.P3.","ok","",""],["อูฐ","18858984200058","ทีอูฐ น้ำส้มสายชูหมัก 700มล.","เช็ค","ชื่อไม่ตรง PDDT เช็คว่าใช่ตัวนี้","ซานชิ น้ำส้มสายชูหมัก 700มล. (18857101010662)"],["ผงฟูเล็ก","28850297100923","ผงฟูสูตร 2 ตราเบสท์โอเดอร์ (ซอง) 30 กรัม","ok","",""],["ผงฟู 5 บาท","28850297100923","ผงฟูสูตร 2 ตราเบสท์โอเดอร์ (ซอง) 30 กรัม","ดูหมายเหตุ","ผูกกับราคา เปลี่ยนราคาแล้วต้องแก้",""],["นกแดง","28850035000218","นกพิราบ ผักกาดดอง ฮั่วนำฉ่าย 140ก.","ok","",""],["พันท้ายใหญ่","18850058003947","พันท้ายนรสิงห์ น้ำจิ้มสุกี้กวางตุ้ง 830ก.","เช็ค","ชื่อไม่ตรง PDDT เช็คว่าใช่ตัวนี้","นกเพนกวิน3ตัว น้ำจิ้มสุกี้สูตรกวางตุ้ง 830ก. (48850854401001)"],["อร่อยดีเล็ก","18851613102808","อร่อยดี กะทิ 250มล. (1ลังX36)","ok","",""],["จิ้มช้างใหญ่","18859612502018","ช้างคู่ น้ำจิ้มไก่ 3รส 730มล.","เช็ค","ชื่อไม่ตรง PDDT เช็คว่าใช่ตัวนี้","ช้างคู่ น้ำจิ้มไก่ 3รส 250มล. (18859612502025)"],["ประนอมเล็ก","18850487037148","แม่ประนอม น้ำจิ้มไก่ 260ก.","ok","",""],["พริกส้มแว่น","8851683003695","ไร่ทิพย์ พริกน้ำส้ม (ถุงเขียว)","ok","",""],["ปีโป้บาท","","ปีโป้ รวมรส 23.5ก. P30","เช็ค","หาใน PDDT ไม่เจอ ใส่บาร์โค้ดเอง · ผูกกับราคา เปลี่ยนราคาแล้วต้องแก้","ปีโป้ รวมรส 23.5ก. (18850425004539)"],["ชูรส32","","อายิโนะโมะโต๊ะ250ก. 32บ.","เช็ค","หาใน PDDT ไม่เจอ ใส่บาร์โค้ดเอง · ผูกกับราคา เปลี่ยนราคาแล้วต้องแก้","อายิโนะโมะโต๊ะ250ก. (88502500150004)"],["โค้ก 17","","โค้ก 590ml","เช็ค","หาใน PDDT ไม่เจอ ใส่บาร์โค้ดเอง · ผูกกับราคา เปลี่ยนราคาแล้วต้องแก้","โค้ก 500มล. (8851959458013)"],["ชูรสครึ้งโล","","อายิโนะโมะโต๊ะ500ก. 59บ.","เช็ค","หาใน PDDT ไม่เจอ ใส่บาร์โค้ดเอง","อายิโนะโมะโต๊ะ500ก. (88502500150318)"],["ดีมอลเล็ก","","ดีมอลต์ 90 มล. เพิ่มมอลต์ 5 บาท","เช็ค","หาใน PDDT ไม่เจอ ใส่บาร์โค้ดเอง","ดีมอลต์ รสช็อกโกแลต 90มล. (18853002300581)"],["มือแดงใหญ่","","ชามือ แดง 400 กรัม","เช็ค","หาใน PDDT ไม่เจอ ใส่บาร์โค้ดเอง","ชาตรามือ ชาไทยผง ฉลากแดง 400ก. (18850370721116)"],["ดีมอล 10 บาท","","ดีมอลต์ นมไวท์มอลต์ UHT 180 มล","เช็ค","หาใน PDDT ไม่เจอ ใส่บาร์โค้ดเอง · ผูกกับราคา เปลี่ยนราคาแล้วต้องแก้","ดีมอลต์ รสไวท์มอลต์ 180มล. (18853002317022)"],["โอลีน ปิิ้ป","","โอลีน 18ลิตร","เช็ค","หาใน PDDT ไม่เจอ ใส่บาร์โค้ดเอง","โอลีนกล่อง 18 ลิตร (8850635002120)"],["เพชร โล","","ฉัตรเพชร 1กก.","เช็ค","หาใน PDDT ไม่เจอ ใส่บาร์โค้ดเอง","ฉัตร เพชร ข้าวหอม100% 1กก. (2024885018781)"],["ออร์คิดถุง","","นมข้นหวาน ตราออร์คิด 2กก. ลังx8","เช็ค","หาใน PDDT ไม่เจอ ใส่บาร์โค้ดเอง","ออร์คิด นมข้นหวาน 2กก. (18850151953415)"],["มือเขียว","","ชามือ เขียว 200 กรัม","เช็ค","หาใน PDDT ไม่เจอ ใส่บาร์โค้ดเอง","ภูเขาฝาเขียว 200มล (88851954101606)"],["มะลิถุง","","นมข้นหวาน ตรามะลิ 2 กก. ลังx8","เช็ค","หาใน PDDT ไม่เจอ ใส่บาร์โค้ดเอง","มะลิ นมข้นหวาน 2กก. (18850151951206)"],["มือทอง","","ชามือ ทอง 400 กรัม","เช็ค","หาใน PDDT ไม่เจอ ใส่บาร์โค้ดเอง","ชาตรามือ ชาไทยผง ฉลากทอง 400ก. (18850370841111)"],["ดีมอลซอง","","ดีมอลต์ 3 IN 1 30ก.(20ซ.*12)","เช็ค","หาใน PDDT ไม่เจอ ใส่บาร์โค้ดเอง","ดีมอลต์ 3in1 30ก. 20ซอง (18853002303094)"]].map(a=>({alias:a[0],code:a[1],name:a[2],flag:a[3],why:a[4],cand:a[5]})); }
