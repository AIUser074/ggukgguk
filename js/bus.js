"use strict";
// ---------- 🚌 막차 (스타 유즈맵 "눈치 보며 동료 버리기" 참고): get off the bus, stand on money beacons — far ones pay more —
// and get back on before someone aboard makes it leave. Miss it and you lose your money (by default ALL of it).
// Boarding is secret: the windows show shadows, not who. First to the target wins (or richest after the last round). ----------
XKEYS.push("bus");XTOPICS.push("bsb","bsd","bsy","bsu","bsn");
Object.assign(XOPT,{rd:9,cut:900,lose:1});G.opt=Object.assign({},XOPT,G.opt);
const BUS={W:230,H:92,Z:74,LEAVE:3000,AUTO:6000,BROKE:6000,GONE:3200,SHOP:9000,BR:46};
const BUS_ITEMS=[
  {k:"kick",i:"🛴",n:"킥보드",p:40,d:"다음 판 이동속도 +35%"},
  {k:"inv",i:"💰",n:"투자",p:50,d:"다음 판 비콘 수익 ×1.6"},
  {k:"horn",i:"📢",n:"가짜 경적",p:25,d:"버스 안에서 Q: 출발하는 척 빵빵!"},
  {k:"tele",i:"⚡",n:"순간이동",p:130,d:"Q: 그 자리에서 바로 버스 탑승 (1번)"},
  {k:"ban",i:"🍌",n:"바나나",p:20,d:"Q: 바닥에 껍질 (2개) · 밟으면 꽈당"}];
const BUS_EVENTS=[
  {k:"rain",i:"🌧",n:"소나기",d:"모두 느려진다"},
  {k:"rush",i:"⏰",n:"러시아워",d:"먼 비콘 수익 2배 · 버스가 일찍 떠날 수도"},
  {k:"broke",i:"🔧",n:"고장 난 버스",d:"출발 버튼을 눌러도 6초 뒤에 떠난다"},
  {k:"tax",i:"💸",n:"세무조사",d:"은행 1등이 꼴찌에게 10%를 뺏긴다"},
  {k:"move",i:"🚚",n:"버스 이사",d:"버스가 중간에 한 번 다른 곳으로 옮긴다"},
  {k:"jack",i:"🎰",n:"잭팟",d:"멀리 황금 비콘이 생긴다 · 초당 25원"},
  {k:"fare",i:"💵",n:"요금 인상",d:"출발비 2배"}];
let busAutoAt=0; // host only: when the bus leaves on its own (kept out of the shared state on purpose)
const busMS=()=>mapS();
function busPos(){const s=G.bus;if(!s)return{x:0,y:0};const now=nowMs();
  if(s.mv&&now<s.mv.t+3000){const u=clamp((now-s.mv.t)/3000,0,1),e=u*u*(3-2*u);return{x:s.mv.fx+(s.mv.tx-s.mv.fx)*e,y:s.mv.fy+(s.mv.ty-s.mv.fy)*e,moving:1}}
  if(s.ph==="gone"){const u=clamp((now-s.t1)/BUS.GONE,0,1);return{x:s.bx+u*u*1400,y:s.by,moving:1}}
  return{x:s.bx,y:s.by}}
const busDoor=()=>{const b=busPos();return{x:b.x,y:b.y+BUS.H/2+24}};
function busCost(){const s=G.bus;if(!s)return 0;const e=(nowMs()-s.t0)/1000;return Math.round(s.c0*Math.max(.15,1-e/55)*(s.ev==="fare"?2:1))}
function busBeaconAt(f){const s=G.bus;if(!s)return null;for(const c of s.bc)if(dist(f,c)<BUS.BR)return c;return null}
const busBcRate=c=>c.v*(G.bus&&G.bus.ev==="rush"&&c.v>=9?2:1);
const busOn=p=>{const s=G.bus;return!!(s&&s.on.includes(p))};
const busAct=p=>{const s=G.bus;return(s&&s.act&&s.act[p])||{}};
function busMap(R){const ms=mapS(),S=Math.round(2000*ms),c=S/2,rocks=[],bush=[];
  const far=(x,y,m)=>Math.hypot(x-c,y-c)>m;
  for(let i=0;i<Math.round(26*ms*ms);i++){const x=80+R()*(S-160),y=80+R()*(S-160);if(far(x,y,330)&&!rocks.some(r=>Math.hypot(r.x-x,r.y-y)<120))rocks.push({x,y,r:22,tree:1})}
  for(let i=0;i<Math.round(9*ms*ms);i++){const x=120+R()*(S-240),y=120+R()*(S-240);if(far(x,y,360))bush.push({x,y,r:46})}
  const bus={x:c-BUS.W/2,y:c-BUS.H/2,w:BUS.W,h:BUS.H,z:BUS.Z,top:"#ffd23d",side:"#e09a1c",deco:busDeco,bus:1};
  return{id:"bus",w:S,h:S,walls:[bus],rocks,bush,spots:[],noDark:1,void:"#1d3a1f",bus,
    floor(){ctx.fillStyle="#5aa04a";ctx.fillRect(0,0,S,S);ctx.fillStyle="rgba(0,0,0,.05)";for(let y=0;y<S;y+=64)for(let x=(y/64)%2*64;x<S;x+=128)ctx.fillRect(x,y,64,64)}}}
// the bus, drawn as a tall block: roof on top, windows with the passengers' faces, wheels, a door
function busDeco(w,z){const s=G.bus;const x=w.x,y=w.y+w.h-z,W2=w.w;
  ctx.fillStyle="#2a2a3a";for(const wx of [x+36,x+W2-36]){ctx.beginPath();ctx.arc(wx,y+z,15,0,7);ctx.fill()}ctx.fillStyle="#8a8a9a";for(const wx of [x+36,x+W2-36]){ctx.beginPath();ctx.arc(wx,y+z,6,0,7);ctx.fill()}
  ctx.fillStyle="#3a4a5a";for(let i=0;i<5;i++){ctx.fillRect(x+14+i*42,y+10,32,24)}
  ctx.fillStyle="#6a4a1a";ctx.fillRect(x+W2/2-16,y+8,32,z-12);ctx.fillStyle="#ffeaa0";ctx.fillRect(x+W2/2-12,y+12,24,z-22);
  // passengers in the windows
  if(s){let i=0;for(const p of s.on){if(i>=10)break;const col=p===myPeer?me.color:"#1a1a26";const slot=i<5?i:i-5,wx=x+30+slot*42+(slot>=2?16:0),wy=y+26+(i>=5?-6:0);
    ctx.fillStyle="#000";ctx.beginPath();ctx.arc(wx,wy,9,0,7);ctx.fill();ctx.fillStyle=col;ctx.beginPath();ctx.arc(wx,wy,7.5,0,7);ctx.fill();i++}}
  ctx.fillStyle="#fff";ctx.font=`bold 15px ${FONT_B}`;ctx.textAlign="center";ctx.fillText("막차",x+W2/2,w.y-z+w.h/2+5)}

addMode("bus",{name:"막차",icon:"🚌",desc:"내려서 돈 비콘에 서 있으면 돈이 쌓여 (멀수록 많이). 몰래 탄 사람이 버스를 출발시키면? 못 탄 사람은 돈 0원 (탑다운 · 여러 판)",min:2,opts:[
    {k:"cut",label:"목표",vals:[900,1500,0],fmt:v=>v?v+"원":"없음"},{k:"rd",label:"최대",vals:[5,7,9],fmt:v=>v+"판"},{k:"lose",label:"놓치면",vals:[1,0],fmt:v=>v?"전 재산 0원":"이번 판 돈만"}],
  keys:["🚌 비콘 위에 서 있으면 돈 · 버스 문으로 위로 걸어 들어가면 탑승 · 탄 사람은 ",{k:"grab"}," 로 출발 (출발비) · ",{k:"shove"}," 아이템/밀치기"]},{key:"bus",td:true,
  cfg:{spd:.8},
  make(R){return busMap(R)},arena(){return tdMap()},
  start(){const M=tdMap(),ps=allPeers(),bank={};for(const p of ps)bank[p]=0;
    G.bus={r:0,R:[5,7,9].includes(G.opt.rd)?G.opt.rd:9,cut:[0,900,1500].includes(G.opt.cut)?G.opt.cut:900,all:G.opt.lose!==0,bc:[],bank,cur:{},on:[],ph:"shop",t0:G.st,t1:0,se:G.st,bx:M.w/2,by:M.h/2,c0:80,ev:"",evs:[],
      act:{},nx:{},ban:[],nid:1,fx:null,last:null,mv:null,jp:null};busNext(G.bus,G.st)},
  host(){const s=G.bus,now=nowMs();if(!s||now<G.st)return;const M=tdMap(),ps=allPeers(),b=busPos();
    for(const p of ps){if(s.bank[p]==null)s.bank[p]=0}
    if(s.ph==="earn"||s.ph==="leave"){
      const occ=new Map();for(const p of ps){if(s.on.includes(p))continue;const f=ffeet(p);const c=f&&busBeaconAt(f);if(c){if(!occ.has(c))occ.set(c,[]);occ.get(c).push(p)}}
      for(const [c,L] of occ)for(const p of L)s.cur[p]=(s.cur[p]||0)+busBcRate(c)/L.length*(busAct(p).inv?1.6:1)*lastDt
      if(s.ph==="earn"){if(s.ev==="move"&&!s.mv&&now>=s.mvAt){let t=null;for(let tr=0;tr<60&&!t;tr++){const x=400+Math.random()*(M.w-800),y=400+Math.random()*(M.h-800);if(Math.hypot(x-s.bx,y-s.by)>520&&tdFree(M,x,y,BUS.W/2+30))t={x,y}}
          if(t){s.mv={fx:s.bx,fy:s.by,tx:Math.round(t.x),ty:Math.round(t.y),t:now};s.fx={k:"move",at:now}}}
        if(s.mv&&now>=s.mv.t+3000){s.bx=s.mv.tx;s.by=s.mv.ty;s.mv.done=1}
        if(now>=busAutoAt)busLeave(s,now,"")}
      else if(now>=s.dep)busSettle(s,now)}
    else if(s.ph==="gone"&&now>=s.t1+BUS.GONE){s.ph="shop";s.se=now+BUS.SHOP;s.bx=M.w/2;s.by=M.h/2;s.mv=null;
      const top=ps.slice().sort((a,c)=>(s.bank[c]|0)-(s.bank[a]|0));if(s.r>=s.R||(s.cut&&(s.bank[top[0]]|0)>=s.cut))return busOver(s)}
    else if(s.ph==="shop"&&now>=s.se)busNext(s,now)},
  on(topic,from,d){const s=G.bus,now=nowMs();if(!s||now<G.st)return;
    if(topic==="bsb"){if((s.ph!=="earn"&&s.ph!=="leave")||s.on.includes(from)||busPos().moving)return;const f=ffeet(from),dr=busDoor();if(!f||dist(f,dr)>95)return;s.on.push(from);s.fx={k:"board",t:from,at:now}}
    if(topic==="bsd"){if(s.ph!=="earn"||!s.on.includes(from)||busPos().moving)return;const c=busCost();if((s.cur[from]||0)<c){s.fx={k:"poor",t:from,at:now};return}s.cur[from]-=c;busLeave(s,now,from)}
    if(topic==="bsy"){if(s.ph!=="shop")return;const it=BUS_ITEMS.find(x=>x.k===d.k);if(!it||(s.bank[from]|0)<it.p)return;const nx=s.nx[from]||(s.nx[from]={});
      if((it.k==="kick"||it.k==="inv")&&nx[it.k])return;if(it.k!=="kick"&&it.k!=="inv"&&nx.item===it.k)return;
      s.bank[from]=(s.bank[from]|0)-it.p;if(it.k==="kick"||it.k==="inv")nx[it.k]=1;else{nx.item=it.k;nx.n=it.k==="ban"?2:1}s.fx={k:"buy",t:from,w:it.k,at:now}}
    if(topic==="bsu"){const a=s.act[from];if(!a||!a.item||!(a.n>0)||(s.ph!=="earn"&&s.ph!=="leave"))return;const f=ffeet(from);if(!f)return;
      if(a.item==="horn"){if(!s.on.includes(from)||s.ph!=="earn")return;a.n--;s.fx={k:"horn",fake:1,t:from,at:now}}
      else if(a.item==="tele"){if(s.on.includes(from)||busPos().moving)return;a.n--;s.on.push(from);s.fx={k:"tele",t:from,at:now,x:Math.round(f.x),y:Math.round(f.y)}}
      else if(a.item==="ban"){if(s.on.includes(from))return;a.n--;s.ban.push({i:s.nid++,x:Math.round(f.x),y:Math.round(f.y),o:from})}}
    if(topic==="bsn"){const k=s.ban.findIndex(x=>x.i===(d.i|0));if(k>=0){s.ban.splice(k,1);s.fx={k:"slip",t:from,at:now}}}},
  round(){me._bsr=-1},
  lock(){const s=G.bus;return!!(s&&(busOn(myPeer)||s.ph==="gone"||s.ph==="shop"))},
  speed(){const s=G.bus;return(busAct(myPeer).kick?1.35:1)*(s&&s.ev==="rain"?.72:1)},
  hidden(c){return busOn(c.peer)},
  act(now){if(!busOn(myPeer))return false;const s=G.bus;if(s&&s.ph==="earn"&&now-(me._bsd||0)>400){me._bsd=now;toHost("bsd",{})}return true},
  btn(){return busOn(myPeer)?"🚌 출발":"대시"},
  tick(dt,now){const s=G.bus,M=tdMap();if(!s)return;
    // the bus is a wall that moves
    const b=busPos();if(M.bus){const nx=b.x-BUS.W/2,ny=b.y-BUS.H/2;if(Math.abs(M.bus.x-nx)>.5||Math.abs(M.bus.y-ny)>.5){M.bus.x=nx;M.bus.y=ny;if(!b.moving)M.grid=null}}
    busEvents(s);
    if(s.r!==me._bsr&&(s.ph==="earn")){me._bsr=s.r;const bp=busPos(),M2=tdMap();let sp=null;for(let tr=0;tr<40&&!sp;tr++){const a=-Math.PI*(.15+.7*Math.random())+(Math.random()<.5?0:Math.PI*1.3)*0,ang=Math.random()*Math.PI*2,r=170+Math.random()*90,x=bp.x+Math.cos(ang)*r*1.2,y=bp.y+Math.sin(ang)*r;
      if(dist({x,y},busDoor())>110&&tdFree(M2,x,y,FR+6))sp={x,y}}if(!sp)sp={x:bp.x+200,y:bp.y};placeMe({x:sp.x-PW/2,y:sp.y-PH+8});me._bsn=0}
    if(busOn(myPeer)){const d=busDoor();me.x=d.x-PW/2;me.y=d.y-PH+8-30;me.vx=me.vy=0;return}
    if(!playing()||(s.ph!=="earn"&&s.ph!=="leave"))return;const f=feet(me.x,me.y);
    if(!b.moving&&dist(f,busDoor())<46&&me.vy<-30&&now-(me._bsb||0)>350){me._bsb=now;toHost("bsb",{})}
    for(const bn of s.ban)if(bn.o!==myPeer&&dist(bn,f)<26&&me._bsn!==bn.i&&me.s==="ok"){me._bsn=bn.i;toHost("bsn",{i:bn.i});me.s="tumble";me.until=now+1200;me.vx=(me.dir?me.dir.x:1)*380;me.vy=(me.dir?me.dir.y:0)*380;popup(f.x,f.y-50,"꽈당!","#ffcf3d");if(typeof sfx==="function")sfx("stomp",.6);break}},
  deco(t){const s=G.bus;if(!s)return;const b=busPos(),ms=busMS();
    // money beacons (shared when several people stand on one)
    if(s.ph==="earn"||s.ph==="leave")for(const c of s.bc){const v=busBcRate(c),p=.5+.5*Math.sin(t*3+c.i),col=c.jp?"255,207,61":v>=9?"255,120,90":v>=5?"255,200,80":"140,220,255";
      ctx.fillStyle=`rgba(${col},${.16+.08*p})`;ctx.beginPath();ctx.ellipse(c.x,c.y,BUS.BR,BUS.BR*.55,0,0,7);ctx.fill();ctx.strokeStyle=`rgba(${col},.95)`;ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(c.x,c.y,BUS.BR,BUS.BR*.55,0,0,7);ctx.stroke();
      ctx.strokeStyle=`rgba(${col},${.5*p})`;ctx.beginPath();ctx.ellipse(c.x,c.y,BUS.BR*(.6+.3*p),BUS.BR*.55*(.6+.3*p),0,0,7);ctx.stroke();
      ctx.textAlign="center";outlined(ctx,`${c.jp?"🎰 ":""}+${v}원/초`,c.x,c.y-BUS.BR*.55-8,`rgb(${col})`,15,FONT_D,4)}
    for(const bn of s.ban){ctx.textAlign="center";ctx.font=`26px ${FONT_D}`;ctx.fillText("🍌",bn.x,bn.y+6)}
    // the door
    if(s.ph==="earn"||s.ph==="leave"){const d=busDoor();ctx.fillStyle=`rgba(255,255,255,${.25+.15*Math.sin(t*6)})`;ctx.beginPath();ctx.ellipse(d.x,d.y,40,14,0,0,7);ctx.fill();ctx.textAlign="center";outlined(ctx,"🚪 ↑ 위로 들어가면 탑승",d.x,d.y+30,"#fff",14,FONT_B,3)}},
  above(c){const s=G.bus;if(!s||c.ghost||(s.ph!=="earn"&&s.ph!=="leave"))return;const v=Math.floor(s.cur[c.peer]||0);if(!v)return;ctx.textAlign="center";outlined(ctx,`+${v}`,c.gx+PW/2,c.gy-c.z-38,"#ffe066",15,FONT_D,4)},
  post(t){const s=G.bus;if(!s)return;const now=nowMs(),b=busPos();
    // over the bus: the fare (or the countdown when it's leaving)
    const sx=b.x-camX,sy=b.y-BUS.H/2-BUS.Z-camY-24;
    if(s.ph==="earn"&&!b.moving){ctx.textAlign="center";const c=busCost(),mine=Math.floor(s.cur[myPeer]||0);ctx.fillStyle="rgba(18,13,34,.85)";roundRect(ctx,sx-78,sy-26,156,34,12);ctx.fill();outlined(ctx,`출발비 ${c}원`,sx,sy-3,busOn(myPeer)&&mine>=c?"#5ef0c0":"#fff",18,FONT_D,4)}
    if(s.ph==="leave"){const left=Math.max(0,s.dep-now);ctx.textAlign="center";outlined(ctx,`🚌 ${(left/1000).toFixed(1)}`,sx,sy,Math.floor(now/150)%2?"#ff5a6e":"#fff",34,FONT_D,6)}
    // where's the bus (off screen)
    if(!busOn(myPeer)&&(s.ph==="earn"||s.ph==="leave")&&(sx<30||sx>W-30||sy<30||sy>H-30)){const f=feet(me.x,me.y),a=Math.atan2(b.y-f.y,b.x-f.x),px=clamp(W/2+Math.cos(a)*300,50,W-50),py=clamp(H/2+Math.sin(a)*240,90,H-110);
      ctx.save();ctx.translate(px,py);ctx.font=`30px ${FONT_D}`;ctx.textAlign="center";ctx.fillText("🚌",0,10);ctx.rotate(a);ctx.fillStyle=s.ph==="leave"?"#ff5a6e":"#ffcf3d";ctx.beginPath();ctx.moveTo(44,0);ctx.lineTo(28,-11);ctx.lineTo(28,11);ctx.fill();ctx.restore()}},
  overlay(){const s=G.bus;if(!s)return;const now=nowMs();busOverlay(s,now)}});
const BUS_EV_ORDER=["rain","rush","broke","tax","move","jack","fare"];
function busNext(s,now){const M=tdMap(),ps=allPeers();s.r++;s.ph="earn";s.t0=now;s.cur={};s.on=[];s.ban=[];s.jp=null;s.mv=null;s.last=null;s.act=s.nx;s.nx={};
  s.c0=[50,80,120,160,220,300][Math.floor(Math.random()*6)];s.bx=M.w/2;s.by=M.h/2;
  // an event every other round, never the same one twice in a row
  s.ev="";if(s.r>=2&&s.r%2===0){const pool=BUS_EV_ORDER.filter(k=>!s.evs.includes(k));const k=(pool.length?pool:BUS_EV_ORDER)[Math.floor(Math.random()*(pool.length||BUS_EV_ORDER.length))];s.ev=k;s.evs.push(k)}
  if(s.ev==="tax"&&ps.length>1){const o=ps.slice().sort((a,c)=>(s.bank[c]|0)-(s.bank[a]|0)),top=o[0],low=o[o.length-1],m=Math.floor((s.bank[top]|0)*.1);s.bank[top]-=m;s.bank[low]=(s.bank[low]|0)+m;s.taxed={top,low,m}}else s.taxed=null;
  // money beacons: a few close and cheap, more far and rich; about one per player, plus some to fight over
  const ms=busMS(),half=M.w/2,want=Math.max(5,Math.round(ps.length*1.2)+3);s.bc=[];
  for(let k=0;k<want;k++){const band=k%3,r0=[260,480,720][band]*ms,r1=[460*ms,700*ms,half*1.25][band];for(let tr=0;tr<50;tr++){const a=Math.random()*Math.PI*2,r=r0+Math.random()*(r1-r0),x=s.bx+Math.cos(a)*r,y=s.by+Math.sin(a)*r;
      if(x<90||y<90||x>M.w-90||y>M.h-90||!tdFree(M,x,y,40)||s.bc.some(c=>dist(c,{x,y})<170))continue;s.bc.push({i:k,x:Math.round(x),y:Math.round(y),v:[2,5,9][band]});break}}
  if(s.ev==="jack"){const far=s.bc.filter(c=>c.v===9).sort((a,c)=>dist(c,{x:s.bx,y:s.by})-dist(a,{x:s.bx,y:s.by}))[0];if(far){far.v=25;far.jp=1}}
  s.mvAt=now+15000+Math.random()*15000;
  busAutoAt=now+(s.ev==="rush"?24000+Math.random()*16000:36000+Math.random()*30000);s.fx={k:"round",at:now}}
function busLeave(s,now,by){s.ph="leave";s.dep=now+(s.ev==="broke"?BUS.BROKE:by?BUS.LEAVE:BUS.AUTO);s.dl=s.dep-now;s.lb=by;s.fx={k:"horn",t:by,at:now}}
function busSettle(s,now){const last={};for(const p of allPeers()){const v=Math.floor(s.cur[p]||0);
    if(s.on.includes(p)){s.bank[p]=(s.bank[p]|0)+v;last[p]=v}else{last[p]=-v;if(s.all){last[p]-=s.bank[p]|0;s.bank[p]=0}}}
  s.last=last;s.won=s.on.slice();s.ph="gone";s.t1=now;s.fx={k:"gone",at:now}}
function busOver(s){const ps=allPeers().sort((a,c)=>(s.bank[c]|0)-(s.bank[a]|0));
  hostEnd(ps.map(p=>({n:peerName(p),v:`${s.bank[p]|0}원`})),s.cut&&(s.bank[ps[0]]|0)>=s.cut?`🚌 ${peerName(ps[0])} 커트라인 돌파!`:`🚌 ${peerName(ps[0])} 부자 등극!`)}
// Q: use the item I'm holding
const _busShove=tdShove;tdShove=function(now){if(G.m==="bus"&&G.bus&&playing()){const a=busAct(myPeer);if(a.item&&a.n>0&&now-(me._bsu||0)>500){me._bsu=now;toHost("bsu",{});return}if(busOn(myPeer))return}_busShove(now)};
// shop: number keys 1-5, or tap a card
function busBuy(i){const it=BUS_ITEMS[i];if(it)toHost("bsy",{k:it.k})}
addEventListener("keydown",e=>{if(G.m!=="bus"||!G.bus||G.bus.ph!=="shop"||G.ph!=="play"||isTyping(e.target)||uiModalOpen())return;const m=/^Digit([1-5])$/.exec(e.code);if(!m)return;e.preventDefault();e.stopImmediatePropagation();busBuy(+m[1]-1)},true);
let busCards=[];
addEventListener("DOMContentLoaded",()=>{const cv=document.getElementById("cv");if(!cv)return;cv.addEventListener("pointerdown",e=>{if(G.m!=="bus"||!G.bus||G.bus.ph!=="shop"||G.ph!=="play")return;
  const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*W,y=(e.clientY-r.top)/r.height*H;const c=busCards.find(c=>x>=c.x&&x<=c.x+c.w&&y>=c.y&&y<=c.y+c.h);if(c){e.preventDefault();e.stopImmediatePropagation();busBuy(c.i)}},{capture:true})});
// events everyone sees
function busEvents(s){const e=s.fx;if(!e||e.at===me._bsfx)return;me._bsfx=e.at;const q=e.t?posOf(e.t):null;const S=(n,v)=>{if(typeof sfx==="function")sfx(n,v)};
  if(e.k==="horn"){S("power",.9);me._bsHorn={at:performance.now(),fake:!!e.fake,by:e.t}}
  else if(e.k==="board"&&e.t===myPeer&&q){popup(q.x+PW/2,q.y-30,"몰래 탑승!","#5ef0c0");S("coin",.6)}
  else if(e.k==="tele"){if(e.x)boom(e.x,e.y-20);if(e.t===myPeer)S("power",.7)}
  else if(e.k==="poor"&&e.t===myPeer)toast("💸 출발비가 모자라! 이번 판에 번 돈으로 내야 해");
  else if(e.k==="buy"&&e.t===myPeer){const it=BUS_ITEMS.find(x=>x.k===e.w);toast(`${it.i} ${it.n} 구매!`);S("coin",.6)}
  else if(e.k==="slip"&&q)popup(q.x+PW/2,q.y-30,"🍌 꽈당!","#ffcf3d");
  else if(e.k==="gone")S((s.won||[]).includes(myPeer)?"coin":"stomp",.8)
  else if(e.k==="move")toast("🚚 버스가 이사 간다!");
  else if(e.k==="round")S("land",.5)}
function busOverlay(s,now){const mine=Math.floor(s.cur[myPeer]||0),on=busOn(myPeer),ev=BUS_EVENTS.find(x=>x.k===s.ev);
  ctx.textAlign="left";outlined(ctx,`🚌 ${s.r}/${s.R}판${s.cut?` · ${s.cut}원 모으면 승리`:""}${s.all?" · 놓치면 0원!":""}`,16,36,"#f4eefc",22);
  if(ev)outlined(ctx,`${ev.i} ${ev.n} · ${ev.d}`,16,62,"#ffcf3d",16,FONT_B,4);
  const sc={};for(const p of allPeers())sc[p]=s.bank[p]|0;board(sc,v=>v+"원",ev?78:56);
  // my money: the bank is safe, this round's money is on the line
  if(s.ph==="earn"||s.ph==="leave"){ctx.textAlign="center";const col=on?"#5ef0c0":"#ffe066";outlined(ctx,`${on?"✅ 탑승 중 · 확정":"⚠ 이번 판"} +${mine}원`,W/2,H-74,col,24,FONT_D,6)}
  // the horn: a real departure shows the countdown bar; a fake one is just the banner
  const hn=me._bsHorn;if(hn&&performance.now()-hn.at<(hn.fake?1400:1800)){ctx.textAlign="center";outlined(ctx,"📢 빵빵! 버스 출발한다!",W/2,128,"#ff5a6e",34,FONT_D,7)}
  if(s.ph==="leave"){if(!s.lb){ctx.textAlign="center";outlined(ctx,"⏰ 막차 시간! 버스가 곧 떠난다",W/2,184,"#ffcf3d",22,FONT_D,5)}const u=clamp((s.dep-now)/(s.dl||BUS.LEAVE),0,1);ctx.fillStyle="rgba(18,13,34,.8)";roundRect(ctx,W/2-160,148,320,16,8);ctx.fill();ctx.fillStyle="#ff5a6e";roundRect(ctx,W/2-158,150,316*u,12,6);ctx.fill()}
  if(s.ph==="gone"){const v=s.last?s.last[myPeer]:0;ctx.textAlign="center";const ok=(s.won||[]).includes(myPeer);outlined(ctx,ok?`✅ 탔다! +${v}원 입금`:`💸 버스 놓침… ${s.all?"전 재산 0원":v+"원"}`,W/2,H/2-40,ok?"#5ef0c0":"#ff5a6e",44,FONT_D,8);
    const missed=allPeers().filter(p=>!(s.won||[]).includes(p));if(missed.length)outlined(ctx,`놓친 사람: ${missed.map(peerName).join(", ")}`,W/2,H/2+8,"#f4eefc",18,FONT_B,4)}
  if(s.ph==="shop")busShop(s,now);
  if(s.ph==="earn"&&now-s.t0<3500){const e2=BUS_EVENTS.find(x=>x.k===s.ev);ctx.textAlign="center";outlined(ctx,`${s.r}판 시작!`,W/2,H/2-90,"#fff",48,FONT_D,8);
    if(e2)outlined(ctx,`${e2.i} 이벤트: ${e2.n} — ${e2.d}`,W/2,H/2-44,"#ffcf3d",24,FONT_D,6);if(s.taxed)outlined(ctx,`💸 ${peerName(s.taxed.top)} → ${peerName(s.taxed.low)} ${s.taxed.m}원`,W/2,H/2-12,"#ffcf3d",20,FONT_B,5)}
  if(on&&s.ph==="earn")hint([{k:"grab"},` 버스 출발 (${busCost()}원)`,...(busAct(myPeer).item==="horn"&&busAct(myPeer).n>0?[" · ",{k:"shove"}," 가짜 경적"]:[])],"#5ef0c0");
  else if(s.ph==="earn"||s.ph==="leave"){const a=busAct(myPeer),it=a.item&&a.n>0?BUS_ITEMS.find(x=>x.k===a.item):null;hint([`비콘 위에 서 있으면 돈 (멀수록 많이) · 못 타면 ${s.all?"전 재산 0원":"이번 판 돈 증발"}`,...(it&&it.k!=="horn"?[" · ",{k:"shove"},` ${it.i}${it.n}`]:[])])}}
function busShop(s,now){const bank=s.bank[myPeer]|0,nx=s.nx[myPeer]||{},cw=200,ch=150,gap=14,n=BUS_ITEMS.length,x0=W/2-(n*cw+(n-1)*gap)/2,y0=H/2-60;
  ctx.fillStyle="rgba(10,6,20,.78)";roundRect(ctx,x0-24,y0-90,n*cw+(n-1)*gap+48,ch+150,22);ctx.fill();
  ctx.textAlign="center";outlined(ctx,`🛒 상점 · 내 돈 ${bank}원 · ${secs(s.se-now)}`,W/2,y0-50,"#ffcf3d",28,FONT_D,6);outlined(ctx,"숫자키 1~5 또는 눌러서 구매 · 다음 판에 적용",W/2,y0-20,"#f4eefc",16,FONT_B,4);
  busCards=[];BUS_ITEMS.forEach((it,i)=>{const x=x0+i*(cw+gap),y=y0,own=it.k==="kick"||it.k==="inv"?nx[it.k]:nx.item===it.k,can=bank>=it.p&&!own;busCards.push({x,y,w:cw,h:ch,i});
    ctx.fillStyle=own?"rgba(94,240,192,.25)":can?"rgba(40,30,70,.95)":"rgba(40,30,70,.5)";roundRect(ctx,x,y,cw,ch,14);ctx.fill();ctx.strokeStyle=own?"#5ef0c0":can?"#ffcf3d":"#555";ctx.lineWidth=3;roundRect(ctx,x,y,cw,ch,14);ctx.stroke();
    ctx.globalAlpha=can||own?1:.5;ctx.font=`36px ${FONT_D}`;ctx.fillText(it.i,x+cw/2,y+46);outlined(ctx,`${i+1}. ${it.n}`,x+cw/2,y+78,"#fff",18,FONT_D,4);outlined(ctx,own?"구매함 ✓":`${it.p}원`,x+cw/2,y+102,own?"#5ef0c0":"#ffcf3d",16,FONT_B,3);
    ctx.font=`12px ${FONT_B}`;ctx.fillStyle="#d8cff0";const words=it.d.split(" ");let line="",ly=y+124;for(const w of words){if(ctx.measureText(line+w).width>cw-20){ctx.fillText(line,x+cw/2,ly);line="";ly+=15}line+=w+" "}ctx.fillText(line,x+cw/2,ly);ctx.globalAlpha=1})}
ROLE.bus=()=>busOn(myPeer)?{t:"🚌 탑승 중",c:"#5ef0c0",d:"E로 출발시키면 밖에 있는 사람 돈이 증발!"}:null;
if(typeof HARD_CAP!=="undefined")HARD_CAP.bus=1500;
(function(){const g=MODE_GROUPS.find(g=>g[0].includes("파티"));if(g)g[1].push("bus")})();

// ---------- bots: each one has its own nerve. They drift out to a distance that fits their greed, keep moving,
// head back when the bus looks dangerous (people aboard who can afford to leave, time running long), sprint when it honks.
// Aboard, they leave when it costs little compared to what they'd lock in and it would hurt someone richer outside. ----------
function busBotBoard(b,f,door){const below={x:door.x,y:door.y+40};if(f.y<door.y-6||dist(f,below)>70&&f.y<door.y+20)tdSteer(b,below.x,below.y,{near:6});else tdJoy={x:clamp((door.x-f.x)/40,-1,1),y:-1}}
if(typeof botAI==="function")botAI("bus",(b,k)=>{const s=G.bus,ai=aiOf(b),t=performance.now();if(!s)return;const now=nowMs(),f=feet(me.x,me.y),greed=((aiHash(b.id)>>4)%100)/100,ms=busMS();
  if(s.ph==="shop"){if(!ai.shop||ai.shop!==s.r){ai.shop=s.r;const bank=s.bank[myPeer]|0,buys=[];
      if(bank>=50&&greed>.45&&Math.random()<.7)buys.push("inv");if(bank>=40&&Math.random()<.5)buys.push("kick");
      if(bank>=180&&greed>.6&&Math.random()<.5)buys.push("tele");else if(Math.random()<.35)buys.push(Math.random()<.5?"ban":"horn");
      let delay=800+Math.random()*2500;for(const kk of buys){setTimeout(()=>{if(G.bus&&G.bus.ph==="shop")withBot(b,()=>toHost("bsy",{k:kk}))},delay);delay+=600+Math.random()*900}}return}
  if(s.ph!=="earn"&&s.ph!=="leave")return;
  const door=busDoor(),cur=s.cur[myPeer]||0,spd=SPEED*.8*(busAct(myPeer).kick?1.35:1)*(s.ev==="rain"?.72:1),a=busAct(myPeer);
  if(busOn(myPeer)){ai.lbl="탑승";if(s.ph!=="earn")return;const c=busCost(),mine=cur;if(t<(ai.dT||0))return;ai.dT=t+900+Math.random()*900*(1.3-k.s);
    // who would lose money if it left now, and how much
    const out=allPeers().filter(p=>!s.on.includes(p)),hurt=out.reduce((m,p)=>{const g=ffeet(p);const tb=g?dist(g,busDoor())/spd:9;return tb>(s.ev==="broke"?5.5:2.6)?m+(s.cur[p]||0):m},0);
    const richer=out.some(p=>(s.bank[p]|0)+(s.cur[p]||0)>(s.bank[myPeer]|0)+mine);
    if(a.item==="horn"&&a.n>0&&out.length&&Math.random()<.25){toHost("bsu",{});return}
    // leave when it's affordable and it hurts someone: a rival outside with money who can't make it back in time
    if(mine>=c&&(c<=40||c<=mine*(.3+.5*greed))&&(hurt>=c*.6||richer)&&Math.random()<.5+.35*k.s)toHost("bsd",{});return}
  const tb=dist(f,door)/spd+.35+(1-k.s)*.6,left=s.ph==="leave"?(s.dep-now)/1000:99;
  if(s.ph==="leave"){ai.lbl="달려!";if(a.item==="tele"&&a.n>0&&tb>left+.2){toHost("bsu",{});return}busBotBoard(b,f,door);if(dist(f,door)>160&&aiCan.dash()&&tb>left*.8)aiPress(b,"grab",{aim:()=>door});return}
  // danger: someone aboard who can afford it, and time
  const el=(now-s.t0)/1000,aboard=s.on.filter(p=>p!==myPeer),c=busCost(),afford=aboard.filter(p=>(s.cur[p]||0)>=c).length;
  const danger=clamp((afford?.45:0)+(aboard.length?.15:0)+Math.max(0,el-18)/40*(1-greed*.5)+(cur>200?.15:0)+(s.all&&(s.bank[myPeer]|0)>300?.15:0)+(c<30&&aboard.length?.2:0),0,1.3);
  const nerve=.35+greed*.5+(k.s-.5)*.1;
  if(danger*(1+tb/6)>nerve){ai.lbl="복귀";busBotBoard(b,f,door);return}
  // earn: drift around a ring that fits my greed (bushes hide where I am)
  // earn: pick a beacon that fits my nerve (far ones pay more, crowded ones less), nearer ones as danger grows
  if(!ai.bk||t>=ai.bkT||!s.bc.includes(ai.bk)){ai.bkT=t+2500+Math.random()*2500;let best=null,bs=-1e9;
    for(const c of s.bc){const crowd=allPeers().filter(p=>p!==myPeer&&!s.on.includes(p)).map(ffeet).filter(g=>g&&dist(g,c)<BUS.BR+30).length,back=dist(c,busDoor())/spd,go=dist(c,f)/spd;
      // money per second once there, discounted by the walk, crowding and how far it is from the door when danger grows
      let sc=busBcRate(c)/(crowd+1)*Math.max(.1,1-go/10)-back*(1.4-greed*1.1)*(.3+danger)+Math.random()*.6;if(c===ai.bk)sc=sc*1.35+1;if(sc>bs){bs=sc;best=c}}ai.bk=best}
  if(ai.bk){const c=ai.bk,on=dist(f,c)<BUS.BR-8;ai.lbl=`비콘 +${busBcRate(c)}`;if(on){const w=t/900+aiHash(b.id);tdSteer(b,c.x+Math.cos(w)*14,c.y+Math.sin(w)*8,{near:2})}else tdSteer(b,c.x,c.y,{near:4});
    // someone else on my beacon: shove them off
    if(on&&k.s>.35){const o=allPeers().find(p=>p!==myPeer&&!s.on.includes(p)&&(g=>g&&dist(g,c)<BUS.BR)(ffeet(p)));if(o&&!(a.item&&a.n>0))tStrike(b,o,{key:"shove",range:84})}}
  if(a.item==="ban"&&a.n>0&&dist(f,door)<170&&aboard.length&&Math.random()<.02)toHost("bsu",{})});
