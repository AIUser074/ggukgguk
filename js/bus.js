"use strict";
// ---------- 🚌 막차 (스타 유즈맵 "눈치 보며 동료 버리기 PLUS" 참고)
// Every round the bus pulls in at a new stop and everyone gets off. Stand on money beacons (far ones pay more, the richest
// ones sit behind traps), then sneak back aboard. Anyone aboard can pay the fare to leave at once. Miss the bus or die
// (traps, mines) and you lose this round's money plus half your savings. First to the goal (500 by default) wins. Money buys units (벌처·고스트·골리앗·SCV) and tricks. ----------
XKEYS.push("bus");XTOPICS.push("bsb","bsd","bsy","bsu","bsn","bsk","bse","bsx","bsz");
Object.assign(XOPT,{rd:15,cut:500});G.opt=Object.assign({},XOPT,G.opt);
const BUS={MW:1280,MH:1660,BX:640,BY:96,RATE:[0,1,2,4,7,12],RC:["255,255,255","90,150,255","60,200,110","255,190,40","255,120,50","235,70,120"],ROWS:[{k:1,y:290,w:[560,760]},{k:2,y:570,w:[820,1040]},{k:3,y:870,w:[600,820]},{k:4,y:1190,w:[900,1100]},{k:5,y:1530,w:[1060,1180]}],RH:56,W:230,H:92,Z:74,TH:84,TW:160,LEAVE:1000,AUTO:3000,BROKE:4000,GONE:2000,SHOP:5500,RIDE:1700,NOSHOP:900,BR:46,TR:58};
// units: kept until you die
const BUS_UNITS=[]; // units were cut: just the bus, the money and the items
// tricks: one at a time, used with Q
const BUS_ITEMS=[
  {k:"dash",i:"👟",n:"질주",p:25,d:"Q: 5초 동안 엄청 빨라짐"},
  {k:"ban",i:"🍌",n:"바나나",p:15,n2:2,d:"Q: 껍질 2개 · 밟으면 꽈당"},
  {k:"ov",i:"🚨",n:"과부하",p:40,d:"Q: 1초 뒤 모든 함정 3초간 ON"},
  {k:"steal",i:"💸",n:"소매치기",p:45,d:"Q: 옆 사람의 이번 판 돈 절반 털기"},
  {k:"mine",i:"💣",n:"지뢰",p:50,n2:2,d:"Q: 안 보이는 지뢰 2개 · 밟으면 사망"},
  {k:"shld",i:"🛡️",n:"보호막",p:60,d:"자동: 감전·지뢰를 한 번 막아줌"},
  {k:"brake",i:"🛑",n:"급정거",p:80,d:"Q: 출발한 버스 세우기 (어디서든)"},
  {k:"tele",i:"⚡",n:"순간이동",p:110,d:"Q: 그 자리에서 바로 탑승"}];
const BUS_SHOP=[...BUS_UNITS.map(u=>Object.assign({u:1},u)),...BUS_ITEMS];
const BUS_EVENTS=[
  {k:"rain",i:"🌧",n:"소나기",d:"전원 감속"},
  {k:"rush",i:"⏰",n:"러시아워",d:"맨 아래 줄 수익 2배 · 버스가 일찍 떠날 수도"},
  {k:"broke",i:"🔧",n:"고장 난 버스",d:"출발 4초 지연"},
  {k:"tax",i:"💸",n:"세무조사",d:"1등 → 꼴찌 10% 이전"},
  {k:"jack",i:"🎰",n:"잭팟",d:"맨 아래 줄에 황금 칸 · 수익 3배"},
  {k:"fare",i:"💵",n:"요금 인상",d:"출발비 2배"},
  {k:"zap",i:"🌩",n:"함정 폭주",d:"함정 2배 · 가속"}];
let busAutoAt=0; // host only: when the bus leaves on its own (kept out of the shared state on purpose)
// the rainbow: money bands fanning out below the bus door, the outer ones pay the most
// money pads: separate islands, the farther ones pay more; the bare ground between them pays nothing (and has the traps)
// money rows: one stripe per tier stacked under the bus, bare ground (with the traps) between them; the lower the row, the more it pays
function busPads(t){const s=G.bus;if(!s||!s.pd)return;ctx.textAlign="center";
  const occ=new Set(busOcc().map(o=>o.pd));
  for(const p of s.pd){const c=p.g?"255,207,61":BUS.RC[p.k],pul=p.g||occ.has(p)?.5+.5*Math.sin(t*5):0,x=p.x-p.w/2,y=p.y-p.h/2;
    if(occ.has(p)){ctx.save();ctx.shadowColor=`rgb(${c})`;ctx.shadowBlur=22+14*pul;ctx.fillStyle=`rgba(${c},.35)`;ctx.beginPath();ctx.roundRect(x,y,p.w,p.h,14);ctx.fill();ctx.restore()}
    ctx.fillStyle="rgba(0,0,0,.1)";ctx.beginPath();ctx.roundRect(x,y+5,p.w,p.h,14);ctx.fill();
    ctx.fillStyle=`rgba(${c},${.55+.2*pul})`;ctx.beginPath();ctx.roundRect(x,y,p.w,p.h,14);ctx.fill();
    ctx.strokeStyle=`rgb(${c})`;ctx.lineWidth=4;ctx.stroke();
    ctx.strokeStyle="rgba(255,255,255,.65)";ctx.lineWidth=2;ctx.setLineDash([10,8]);ctx.beginPath();ctx.roundRect(x+7,y+7,p.w-14,p.h-14,9);ctx.stroke();ctx.setLineDash([]);
    const lab=p.g?`🎰 ×3 · +${busPadRate(p)}원/초`:`+${busPadRate(p)}원/초`,sz=15+p.k*2;
    if(p.g||p.w<300)outlined(ctx,lab,p.x,p.y+sz*.38,"#fff",sz,FONT_D,5);else for(const lx of [x+90,x+p.w-90])outlined(ctx,lab,lx,p.y+sz*.38,"#fff",sz,FONT_D,5)}}
function busPos(){const s=G.bus;if(!s)return{x:0,y:0};const now=nowMs();
  if(s.ph==="ride"&&s.mv){const u=clamp((now-s.mv.t)/BUS.RIDE,0,1),e=u*u*(3-2*u);return{x:s.mv.fx+(s.mv.tx-s.mv.fx)*e,y:s.mv.fy+(s.mv.ty-s.mv.fy)*e,moving:1}}
  if(s.ph==="gone"){const u=clamp((now-s.t1)/BUS.GONE,0,1);return{x:s.bx+u*u*900,y:s.by,moving:1}}
  if(s.ph==="shop")return{x:s.bx+900,y:s.by,moving:1};
  return{x:s.bx,y:s.by}}
const busDoor=()=>{const b=busPos();return{x:b.x,y:b.y+BUS.H/2+24}};
const busCost=()=>{const s=G.bus;return s?s.c0*(s.ev==="fare"?2:1):0};
const busMoney=p=>{const s=G.bus;return s?(s.bank[p]|0)+Math.floor(s.cur[p]||0):0};
// who is standing on which pad right now
function busOcc(){const s=G.bus,o=[];if(!s||!s.pd)return o;for(const p of allPeers()){if(s.on.includes(p)||s.dead.includes(p))continue;const f=ffeet(p);const pd=f&&busPadAt(f);if(pd)o.push({p,f,pd})}return o}
// a glowing ring under everyone who is earning
function busCoinRings(t){for(const o of busOcc()){const c=o.pd.g?"255,207,61":BUS.RC[o.pd.k],pu=.5+.5*Math.sin(t*8+o.f.x);ctx.strokeStyle=`rgba(${c},${.6+.4*pu})`;ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(o.f.x,o.f.y,26+6*pu,11+3*pu,0,0,7);ctx.stroke();
  ctx.fillStyle=`rgba(${c},.25)`;ctx.fill()}}
const busCoins=[];
function busPadRate(p){const s=G.bus;return BUS.RATE[p.k]*(s&&s.ev==="rush"&&p.k===5?2:1)*(p.g?3:1)}
function busPadAt(f){const s=G.bus;if(!s||!s.pd)return null;let best=null;for(const p of s.pd)if(Math.abs(f.x-p.x)<p.w/2&&Math.abs(f.y-p.y)<p.h/2&&(!best||p.g))best=p;return best}
function busRateAt(f){const p=busPadAt(f);return p?busPadRate(p):0}
const busOn=p=>{const s=G.bus;return!!(s&&s.on.includes(p))};
const busDead=p=>{const s=G.bus;return!!(s&&s.dead.includes(p))};
const busUnit=p=>{const s=G.bus;return(s&&s.un[p])||""};
const busAct=p=>{const s=G.bus;return(s&&s.act&&s.act[p])||{}};
const busCloaked=p=>{const s=G.bus;return!!(s&&s.ck&&s.ck[p]>nowMs())};
// a trap's state from the shared clock: off → warning (flickers) → on (deadly)
function busTrap(tr){const s=G.bus,n0=nowMs();if(s&&s.ov&&n0>=s.ov-1000&&n0<s.ov+3000)return n0<s.ov?"warn":"on";const per=s&&s.ev==="zap"?3.2:4.4,u=((nowMs()/1000+tr.ph)%per+per)%per;return u<per-1.8?"off":u<per-1?"warn":"on"}
// seconds until it's live (0 while live)
function busTrapIn(tr){const s=G.bus,n0=nowMs();if(s&&s.ov&&n0>=s.ov-1000&&n0<s.ov+3000)return Math.max(0,s.ov-n0)/1000;const per=s&&s.ev==="zap"?3.2:4.4,u=((nowMs()/1000+tr.ph)%per+per)%per;return u>=per-1?0:per-1-u}
function busMap(R){const S=BUS.MW,H2=BUS.MH,top=BUS.BY+BUS.H/2-6,rocks=[],bush=[];
  // the strip beside the bus is fenced off: everyone stays below the bus, so the whole field fits on one screen
  const walls=[{x:0,y:0,w:BUS.BX-BUS.W/2,h:top,z:30,top:"#3d6b34",side:"#2c5226"},{x:BUS.BX+BUS.W/2,y:0,w:S-BUS.BX-BUS.W/2,h:top,z:30,top:"#3d6b34",side:"#2c5226"}];
  for(let i=0;i<0;i++){const a=Math.PI*(.08+.84*R()),r=280+R()*300,x=BUS.BX+Math.cos(a)*r,y=BUS.BY+BUS.H/2+24+Math.sin(a)*r;
    if(x>60&&x<S-60&&y<H2-40&&!rocks.some(q=>Math.hypot(q.x-x,q.y-y)<140))rocks.push({x,y,r:22,tree:1})}
  const bus={x:BUS.BX-BUS.W/2,y:BUS.BY-BUS.H/2,w:BUS.W,h:BUS.H,z:BUS.Z,top:"#ffd23d",side:"#e09a1c",deco:busDeco,bus:1};walls.push(bus);
  return{id:"bus",w:S,h:H2,walls,rocks,bush,spots:[],noDark:1,void:"#1d3a1f",bus,
    floor(){ctx.fillStyle="#eae3d2";ctx.fillRect(0,0,S,H2);ctx.fillStyle="rgba(0,0,0,.035)";for(let y=0;y<H2;y+=64)for(let x=(y/64)%2*64;x<S;x+=128)ctx.fillRect(x,y,64,64)}}}
// the bus, drawn as a tall block: windows (shadows of whoever is aboard — you can't tell who), wheels, a door
function busDeco(w,z){const s=G.bus;const x=w.x,y=w.y+w.h-z,W2=w.w;
  ctx.fillStyle="#2a2a3a";for(const wx of [x+36,x+W2-36]){ctx.beginPath();ctx.arc(wx,y+z,15,0,7);ctx.fill()}ctx.fillStyle="#8a8a9a";for(const wx of [x+36,x+W2-36]){ctx.beginPath();ctx.arc(wx,y+z,6,0,7);ctx.fill()}
  ctx.fillStyle="#3a4a5a";for(let i=0;i<5;i++)ctx.fillRect(x+14+i*42,y+10,32,24);
  ctx.fillStyle="#6a4a1a";ctx.fillRect(x+W2/2-16,y+8,32,z-12);ctx.fillStyle="#ffeaa0";ctx.fillRect(x+W2/2-12,y+12,24,z-22);
  if(s&&(s.ph==="earn"||s.ph==="leave")){let i=0;for(const p of s.on){if(i>=10)break;const col=p===myPeer?me.color:"#1a1a26";const slot=i<5?i:i-5,wx=x+30+slot*42+(slot>=2?16:0),wy=y+26+(i>=5?-6:0);
    ctx.fillStyle="#000";ctx.beginPath();ctx.arc(wx,wy,9,0,7);ctx.fill();ctx.fillStyle=col;ctx.beginPath();ctx.arc(wx,wy,7.5,0,7);ctx.fill();i++}}
  ctx.fillStyle="#fff";ctx.font=`bold 15px ${FONT_B}`;ctx.textAlign="center";ctx.fillText("막차",x+W2/2,w.y-z+w.h/2+5)}

addMode("bus",{name:"막차",icon:"🚌",desc:"색깔 줄에서 돈 벌기 · 승리 조건: 목표 금액 (탑다운)",min:2,opts:[
    {k:"cut",label:"목표",vals:[500,900,1500],fmt:v=>v+"원"},{k:"rd",label:"최대",vals:[15,25],fmt:v=>v+"판"}],
  keys:["🚌 색깔 줄 = 돈 (아래일수록 비쌈) · 버스 문 = 탑승 · 탑승자 ",{k:"grab"}," 출발 (출발비) · 아래로 걸으면 하차 · ",{k:"shove"}," 아이템/밀치기"]},{key:"bus",td:true,
  cfg:{spd:.72},
  make(R){return busMap(R)},arena(){return tdMap()},
  start(){const M=tdMap(),ps=allPeers(),bank={};for(const p of ps)bank[p]=0;
    G.bus={pd:[],r:0,R:[15,25].includes(G.opt.rd)?G.opt.rd:15,cut:[500,900,1500].includes(G.opt.cut)?G.opt.cut:500,bc:[],tr:[],mn:[],ban:[],bank,cur:{},on:[],dead:[],un:{},arm:{},ck:{},sk:{},ds:{},iv:{},ov:0,
      ph:"shop",t0:G.st,t1:0,se:G.st,bx:BUS.BX,by:BUS.BY,c0:80,ev:"",evs:[],act:{},nx:{},nid:1,fx:null,last:null,mv:null};busRide(G.bus,G.st)},
  host(){const s=G.bus,now=nowMs();if(!s||now<G.st)return;const ps=allPeers();
    for(const p of ps){if(s.bank[p]==null)s.bank[p]=0}
    if(s.ph==="ride"){if(now>=s.mv.t+BUS.RIDE)busStart(s,now)}
    else if(s.ph==="earn"||s.ph==="leave"){
      for(const p of ps){if(s.on.includes(p)||s.dead.includes(p))continue;const f=ffeet(p);if(f)s.cur[p]=(s.cur[p]||0)+busRateAt(f)*(s.un[p]==="scv"?1.4:1)*lastDt}
      if(s.ph==="earn"){if(now>=busAutoAt)busLeave(s,now,"")}else if(now>=s.dep)busSettle(s,now)}
    else if(s.ph==="gone"&&now>=s.t1+BUS.GONE){const top=ps.slice().sort((a,c)=>(s.bank[c]|0)-(s.bank[a]|0));if(s.r>=s.R||(s.bank[top[0]]|0)>=s.cut)return busOver(s);const min=Math.min(...BUS_SHOP.map(i=>i.p)),hum=ps.filter(p=>!BOTS.has(p));s.ph="shop";s.se=now+((hum.length?hum:ps).some(p=>(s.bank[p]|0)>=min)?BUS.SHOP:BUS.NOSHOP)}
    else if(s.ph==="shop"&&now>=s.se)busRide(s,now)},
  on(topic,from,d){const s=G.bus,now=nowMs();if(!s||now<G.st)return;const dead=s.dead.includes(from);
    if(topic==="bsb"){if((s.ph!=="earn"&&s.ph!=="leave")||s.on.includes(from)||dead)return;const f=ffeet(from);if(!f||dist(f,busDoor())>95)return;s.on.push(from);s.fx={k:"board",t:from,at:now}}
    if(topic==="bsd"){if(s.ph!=="earn"||!s.on.includes(from))return;const c=busCost();if(busMoney(from)<c){s.fx={k:"poor",t:from,at:now};return}
      // the fare comes out of this round's money first, then the bank
      const fromCur=Math.min(c,Math.floor(s.cur[from]||0));s.cur[from]=(s.cur[from]||0)-fromCur;s.bank[from]=(s.bank[from]|0)-(c-fromCur);busLeave(s,now,from)}
    if(topic==="bsy"){if(s.ph!=="shop"||dead)return;const it=BUS_SHOP.find(x=>x.k===d.k);if(!it||(s.bank[from]|0)<it.p)return;
      if(it.u){if(s.un[from]===it.k)return;s.un[from]=it.k;if(it.k==="gol")s.arm[from]=1}
      else{const nx=s.nx[from]||(s.nx[from]={});if(nx.item===it.k)return;nx.item=it.k;nx.n=it.n2||1}
      s.bank[from]=(s.bank[from]|0)-it.p;s.fx={k:"buy",t:from,w:it.k,at:now}}
    if(topic==="bsu"){const a=s.act[from];if(!a||!a.item||!(a.n>0)||(s.ph!=="earn"&&s.ph!=="leave")||dead)return;const f=ffeet(from);if(!f)return;
      const on=s.on.includes(from);
      if(a.item==="dash"){if(on)return;a.n--;s.ds[from]=now+5000;s.fx={k:"dash",t:from,at:now}}
      else if(a.item==="ban"){if(on)return;a.n--;s.ban.push({i:s.nid++,x:Math.round(f.x),y:Math.round(f.y),o:from})}
      else if(a.item==="ov"){if(s.ov&&now<s.ov+3000)return;a.n--;s.ov=now+1000;s.fx={k:"ov",t:from,at:now}}
      else if(a.item==="steal"){if(on)return;let v=null,m=0;for(const p of allPeers()){if(p===from||s.on.includes(p)||s.dead.includes(p))continue;const g=ffeet(p);if(g&&dist(g,f)<130&&(s.cur[p]||0)>=m){v=p;m=s.cur[p]||0}}
        if(!v){s.fx={k:"nosteal",t:from,at:now};return}a.n--;const take=Math.floor(m/2);s.cur[v]-=take;s.cur[from]=(s.cur[from]||0)+take;s.fx={k:"steal",t:from,v,m:take,at:now}}
      else if(a.item==="mine"){if(on)return;a.n--;s.mn.push({i:s.nid++,x:Math.round(f.x),y:Math.round(f.y),o:from,t:now})}
      else if(a.item==="brake"){if(s.ph!=="leave")return;a.n--;s.ph="earn";s.dep=0;busAutoAt=Math.max(busAutoAt,now+7000);s.fx={k:"brake",t:from,at:now}}
      else if(a.item==="tele"){if(on)return;a.n--;s.on.push(from);s.fx={k:"tele",t:from,at:now,x:Math.round(f.x),y:Math.round(f.y)}}}
    if(topic==="bsx"){if(s.ph!=="earn"||!s.on.includes(from))return;s.on=s.on.filter(p=>p!==from);return}
    if(topic==="bse"){if((s.ph!=="earn"&&s.ph!=="leave")||dead||s.on.includes(from))return;const u=s.un[from],f=ffeet(from);if(!f)return;const used=s.sk[from]|0;
      if(u==="vul"&&used<2){s.sk[from]=used+1;s.mn.push({i:s.nid++,x:Math.round(f.x),y:Math.round(f.y),o:from,t:now})}
      else if(u==="gho"&&used<1){s.sk[from]=1;s.ck[from]=now+5000;s.fx={k:"cloak",t:from,at:now}}}
    if(topic==="bsn"){const k=s.ban.findIndex(x=>x.i===(d.i|0));if(k>=0){s.ban.splice(k,1);s.fx={k:"slip",t:from,at:now}}}
    // shocked by a fence: a shield soaks it, otherwise everyone sees the sparks (the stun itself runs on the victim's side)
    if(topic==="bsz"){if(s.ph!=="earn"&&s.ph!=="leave")return;const sa=s.act[from],f=ffeet(from)||{x:0,y:0};
      if(d.sh&&sa&&sa.item==="shld"&&sa.n>0){sa.n--;s.fx={k:"armor",t:from,at:now,x:Math.round(f.x),y:Math.round(f.y)};return}s.fx={k:"zap",t:from,at:now};return}
    if(topic==="bsk"){if(dead||s.on.includes(from)||(s.ph!=="earn"&&s.ph!=="leave"))return;
      if(d.mine!=null){const k=s.mn.findIndex(m=>m.i===(d.mine|0));if(k<0)return;s.mn.splice(k,1)}
      const f=ffeet(from)||{x:0,y:0};
      if((s.iv[from]||0)>now)return;const sa=s.act[from];
      if(sa&&sa.item==="shld"&&sa.n>0){sa.n--;s.iv[from]=now+1500;s.fx={k:"armor",t:from,at:now,x:Math.round(f.x),y:Math.round(f.y)};return}
      s.dead.push(from);s.un[from]="";{const ls=busLoss(s.bank[from]);s.ls=s.ls||{};s.ls[from]=ls+Math.floor(s.cur[from]||0);s.bank[from]=(s.bank[from]|0)-ls}s.cur[from]=0;s.gr=(s.gr||[]).concat([{p:from,x:Math.round(f.x),y:Math.round(f.y)}]);s.fx={k:"die",t:from,w:d.mine!=null?"mine":"trap",at:now,x:Math.round(f.x),y:Math.round(f.y)}}},
  round(){me._bsr=-1},
  lock(){const s=G.bus;return!!(s&&(busOn(myPeer)||busDead(myPeer)||s.ph==="gone"||s.ph==="shop"||s.ph==="ride"))},
  speed(){const s=G.bus;return(s&&s.ds&&s.ds[myPeer]>nowMs()?1.6:1)*(s&&s.ev==="rain"?.72:1)},
  // aboard, dead and in-transit players aren't drawn; a cloaked ghost is invisible to everyone else
  hidden(c){const s=G.bus;if(!s)return false;if(busOn(c.peer)||busDead(c.peer)||s.ph==="shop"||s.ph==="ride")return true;return c.peer!==myPeer&&busCloaked(c.peer)},
  act(now){const s=G.bus;if(!s)return true;if(busOn(myPeer)){if(s.ph==="earn"&&now-(me._bsd||0)>400){me._bsd=now;toHost("bsd",{})}return true}
    const f=feet(me.x,me.y);if((s.ph==="earn"||s.ph==="leave")&&!busDead(myPeer)&&f&&dist(f,busDoor())<80&&now-(me._bse||0)>400){me._bse=now;toHost("bsb",{})}return true},
  btn(){return busOn(myPeer)?"🚌 출발":"🚌 타기"},
  tick(dt,now){const s=G.bus,M=tdMap();if(!s)return;
    // the bus is a wall that moves
    const b=busPos();if(M.bus){const nx=b.x-BUS.W/2,ny=b.y-BUS.H/2;if(Math.abs(M.bus.x-nx)>.5||Math.abs(M.bus.y-ny)>.5){M.bus.x=nx;M.bus.y=ny;if(!b.moving)M.grid=null}}
    busEvents(s);
    // everybody gets off at the new stop
    if(s.r!==me._bsr&&s.ph==="earn"){me._bsr=s.r;const d=busDoor();let sp=null;for(let tr=0;tr<40&&!sp;tr++){const x=d.x+(Math.random()*2-1)*260,y=d.y+34+Math.random()*12;if(tdFree(M,x,y,FR+6))sp={x,y}}
      if(!sp)sp={x:d.x,y:d.y+40};placeMe({x:sp.x-PW/2,y:sp.y-PH+8});me._bsn=0;me._bsb=nowMs()+1500;if(me.s==="tumble")me.s="ok"}
    if(busOn(myPeer)&&s.ph==="earn"&&((typeof tdK!=="undefined"&&tdK.down)||(tdJoy&&tdJoy.y>.6))&&nowMs()>(me._bsx||0)){me._bsx=nowMs()+600;toHost("bsx",{})}
    if(me._bsOn&&!busOn(myPeer)&&s.ph==="earn"&&!busDead(myPeer)){const d=busDoor();placeMe({x:d.x-PW/2,y:d.y+56-PH+8});me.vx=me.vy=0;me._bsb=nowMs()+900}
    me._bsOn=busOn(myPeer);
    if(busOn(myPeer)||s.ph==="ride"||s.ph==="shop"||busDead(myPeer)){if(!busDead(myPeer)){const d=busDoor();me.x=d.x-PW/2;me.y=d.y-PH+8-30}me.vx=me.vy=0;return}
    if(!playing()||(s.ph!=="earn"&&s.ph!=="leave"))return;const f=feet(me.x,me.y);
    if(!b.moving&&dist(f,busDoor())<46&&me.vy<-30&&nowMs()>(me._bsb||0)){me._bsb=nowMs()+350;toHost("bsb",{})}
    // the money ticking in: a "+N원" every half second while I'm on a pad
    {const v=Math.floor(s.cur[myPeer]||0);if(me._bsV==null||v<me._bsV)me._bsV=v;if(v>me._bsV&&nowMs()-(me._bsVt||0)>450){const pd=busPadAt(f);popup(f.x,f.y-78,`+${v-me._bsV}원`,pd?`rgb(${pd.g?"255,207,61":BUS.RC[pd.k]})`:"#ffe066");me._bsV=v;me._bsVt=nowMs();if(typeof sfx==="function")sfx("coin",.18)}}
    // traps and mines kill; bananas trip
    const t=nowMs();if(t>(me._bsZi||0)){for(const tr of s.tr)if(Math.abs(f.x-tr.x)<tr.w/2&&Math.abs(f.y-tr.y)<BUS.TH/2-4&&busTrap(tr)==="on"){
        // ⚡ shocked: thrown out of the fence and stunned for a couple of seconds (unless a shield takes it)
        const sa=s.act[myPeer],sh=!!(sa&&sa.item==="shld"&&sa.n>0),up=f.y<tr.y?-1:1;me._bsZi=t+(sh?1200:3300);toHost("bsz",{sh:sh?1:0});
        me.y+=(tr.y+up*(BUS.TH/2+14))-f.y;if(!sh){me.s="tumble";me.until=now+2200;me.vx=(Math.random()-.5)*120;me.vy=up*260;me.dashEnd=0;popup(f.x,f.y-60,"⚡ 지지직! 감전","#9fdcff");if(typeof sfx==="function")sfx("power",.8)}break}}
    if(t-(me._bsk||0)>800){
      for(const m of s.mn)if(m.o!==myPeer&&t-m.t>1000&&dist(f,m)<26){me._bsk=t;toHost("bsk",{mine:m.i});break}}
    for(const bn of s.ban)if(bn.o!==myPeer&&dist(bn,f)<26&&me._bsn!==bn.i&&me.s==="ok"){me._bsn=bn.i;toHost("bsn",{i:bn.i});me.s="tumble";me.until=now+1200;me.vx=(me.dir?me.dir.x:1)*380;me.vy=(me.dir?me.dir.y:0)*380;popup(f.x,f.y-50,"꽈당!","#ffcf3d");if(typeof sfx==="function")sfx("stomp",.6);break}},
  deco(t){const s=G.bus;if(!s)return;const live=s.ph==="earn"||s.ph==="leave";
    if(live){busPads(t);busCoinRings(t);for(const tr of s.tr){const st=busTrap(tr),x0=tr.x-tr.w/2,y0=tr.y-BUS.TH/2;ctx.save();
        if(st==="on"){ctx.fillStyle="rgba(110,190,255,.5)";ctx.fillRect(x0,y0,tr.w,BUS.TH);ctx.shadowColor="#9fdcff";ctx.shadowBlur=18;ctx.strokeStyle="#effaff";ctx.lineWidth=3;
          for(let L=0;L<3;L++){ctx.beginPath();for(let q=0;q<=8;q++){const xx=x0+q*tr.w/8,yy=tr.y+(L-1)*20+Math.sin(t*50+q*2.3+L*5+tr.x)*10;q?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy)}ctx.stroke()}}
        else if(st==="warn"){ctx.fillStyle=Math.floor(t*12)%2?"rgba(255,80,100,.5)":"rgba(255,80,100,.18)";ctx.fillRect(x0,y0,tr.w,BUS.TH)}
        else{ctx.fillStyle="rgba(60,55,80,.16)";ctx.fillRect(x0,y0,tr.w,BUS.TH)}
        ctx.restore();ctx.strokeStyle=st==="off"?"rgba(70,60,90,.35)":"#ff5a6e";ctx.lineWidth=2;ctx.setLineDash([8,7]);ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x0+tr.w,y0);ctx.moveTo(x0,y0+BUS.TH);ctx.lineTo(x0+tr.w,y0+BUS.TH);ctx.stroke();ctx.setLineDash([]);
        // fence posts
        ctx.fillStyle="#5a5470";ctx.fillRect(x0-4,y0-14,8,BUS.TH+14);ctx.fillStyle=st==="on"?"#bfe8ff":st==="warn"?"#ff5a6e":"#8d86a6";ctx.beginPath();ctx.arc(x0,y0-16,6,0,7);ctx.fill();
        if(st!=="on"){ctx.textAlign="center";ctx.globalAlpha=st==="warn"?1:.35;ctx.font=`20px ${FONT_D}`;ctx.fillText("⚡",tr.x,tr.y+7);ctx.globalAlpha=1}}
      for(const bn of s.ban){ctx.textAlign="center";ctx.font=`26px ${FONT_D}`;ctx.fillText("🍌",bn.x,bn.y+6)}
      // mines are buried: the owner sees them; anyone else only notices a glint up close
      const f=feet(me.x,me.y);for(const m of s.mn){const mine=m.o===myPeer,near=dist(f,m)<75;if(!mine&&!near)continue;ctx.globalAlpha=mine?.9:.25+.2*Math.sin(t*12);ctx.textAlign="center";ctx.font=`20px ${FONT_D}`;ctx.fillText("💣",m.x,m.y+6);ctx.globalAlpha=1}
      const d=busDoor();ctx.fillStyle=`rgba(255,255,255,${.25+.15*Math.sin(t*6)})`;ctx.beginPath();ctx.ellipse(d.x,d.y,40,14,0,0,7);ctx.fill();ctx.textAlign="center";outlined(ctx,"🚪 ↑ 위로 들어가면 탑승",d.x,d.y+30,"#fff",14,FONT_B,3)}
    for(const g of s.gr||[]){ctx.textAlign="center";ctx.font=`26px ${FONT_D}`;ctx.fillText("🪦",g.x,g.y)}},
  above(c){const s=G.bus;if(!s||c.ghost||(s.ph!=="earn"&&s.ph!=="leave"))return;
    {const zs=me._bsZs&&me._bsZs[c.peer];if(zs&&nowMs()<zs){const cx=c.gx+PW/2,cy=c.gy-c.z+PH/2;ctx.save();ctx.strokeStyle="#bfe8ff";ctx.shadowColor="#6ac8ff";ctx.shadowBlur=12;ctx.lineWidth=3;
      for(let k=0;k<3;k++){ctx.beginPath();let a=Math.random()*7,r=30;ctx.moveTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);for(let j=0;j<4;j++){a+=.5+Math.random()*.4;r=22+Math.random()*16;ctx.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r)}ctx.stroke()}
      ctx.restore();ctx.textAlign="center";outlined(ctx,"⚡마비",cx,c.gy-c.z-34,"#9fdcff",15,FONT_D,4)}}
    if(!busOn(c.peer)&&!busDead(c.peer)){const f=ffeet(c.peer),pd=f&&busPadAt(f);if(pd&&Math.random()<busPadRate(pd)*lastDt*1.4+.02)busCoins.push({x:f.x+(Math.random()*2-1)*16,y:f.y-30,vx:(Math.random()*2-1)*50,vy:-180-Math.random()*90,t:0})}const u=BUS_UNITS.find(x=>x.k===s.un[c.peer]);ctx.textAlign="center";
    if(u){ctx.font=`18px ${FONT_D}`;ctx.fillText(u.i,c.gx+PW/2+30,c.gy-c.z-8)}
    if(c.peer===myPeer&&busCloaked(myPeer))outlined(ctx,"👻 은신 중",c.gx+PW/2,c.gy-c.z-58,"#cfe0ff",13,FONT_B,3);
    const v=Math.floor(s.cur[c.peer]||0);if(v)outlined(ctx,`+${v}`,c.gx+PW/2,c.gy-c.z-38,"#ffe066",15,FONT_D,4)},
  post(t){const s=G.bus;if(!s)return;const now=nowMs(),b=busPos();
    ctx.textAlign="center";ctx.font=`18px ${FONT_D}`;for(let i=busCoins.length-1;i>=0;i--){const q=busCoins[i];q.t+=lastDt;q.vy+=520*lastDt;q.x+=q.vx*lastDt;q.y+=q.vy*lastDt;if(q.t>.75){busCoins.splice(i,1);continue}ctx.globalAlpha=1-q.t/.75;ctx.fillText("🪙",q.x-camX,q.y-camY)}ctx.globalAlpha=1;
    const sx=b.x-camX,sy=b.y-BUS.H/2-BUS.Z-camY-24;
    if(s.ph==="earn"){ctx.textAlign="center";const c=busCost(),can=busMoney(myPeer)>=c;ctx.fillStyle="rgba(18,13,34,.85)";roundRect(ctx,sx-78,sy-26,156,34,12);ctx.fill();outlined(ctx,`출발비 ${c}원`,sx,sy-3,busOn(myPeer)&&can?"#5ef0c0":"#fff",18,FONT_D,4)}
    if(s.ph==="leave"){const left=Math.max(0,s.dep-now);ctx.textAlign="center";outlined(ctx,`🚌 ${(left/1000).toFixed(1)}`,sx,Math.max(sy,120),Math.floor(now/150)%2?"#ff5a6e":"#fff",34,FONT_D,6)}
    if(!busOn(myPeer)&&!busDead(myPeer)&&(s.ph==="earn"||s.ph==="leave")&&(sx<-40||sx>W+40||b.y+BUS.H/2-camY<10)){const f=feet(me.x,me.y),a=Math.atan2(b.y-f.y,b.x-f.x),px=clamp(W/2+Math.cos(a)*300,50,W-50),py=clamp(H/2+Math.sin(a)*240,90,H-110);
      ctx.save();ctx.translate(px,py);ctx.font=`30px ${FONT_D}`;ctx.textAlign="center";ctx.fillText("🚌",0,10);ctx.rotate(a);ctx.fillStyle=s.ph==="leave"?"#ff5a6e":"#ffcf3d";ctx.beginPath();ctx.moveTo(44,0);ctx.lineTo(28,-11);ctx.lineTo(28,11);ctx.fill();ctx.restore()}},
  overlay(){const s=G.bus;if(!s)return;busOverlay(s,nowMs())}});
const BUS_EV_ORDER=BUS_EVENTS.map(e=>e.k);
// between rounds: everyone rides to a new stop
function busRide(s,now){s.mv={fx:BUS.BX-900,fy:BUS.BY,tx:BUS.BX,ty:BUS.BY,t:now};s.bx=BUS.BX;s.by=BUS.BY;s.ph="ride";s.on=[];s.dead=[];s.gr=[];s.cur={};s.tr=[];s.mn=[];s.ban=[];s.pd=[]}
function busStart(s,now){const M=tdMap(),ps=allPeers();s.r++;s.ph="earn";s.t0=now;s.last=null;s.won=null;s.act=s.nx;s.nx={};s.sk={};s.ck={};s.ds={};s.iv={};s.ov=0;
  s.c0=[60,80,100,130,160][Math.floor(Math.random()*5)];
  s.ev="";if(s.r>=2&&s.r%2===0){const pool=BUS_EV_ORDER.filter(k=>!s.evs.slice(-3).includes(k));s.ev=pool[Math.floor(Math.random()*pool.length)];s.evs.push(s.ev)}
  if(s.ev==="tax"&&ps.length>1){const o=ps.slice().sort((a,c)=>(s.bank[c]|0)-(s.bank[a]|0)),top=o[0],low=o[o.length-1],m=Math.floor((s.bank[top]|0)*.1);s.bank[top]-=m;s.bank[low]=(s.bank[low]|0)+m;s.taxed={top,low,m}}else s.taxed=null;
  const door=busDoor(),spot=(r0,r1)=>{for(let tr=0;tr<60;tr++){const a=Math.PI*(.05+.9*Math.random()),r=r0+Math.random()*(r1-r0),x=door.x+Math.cos(a)*r,y=door.y+Math.sin(a)*r;
      if(x>50&&x<BUS.MW-50&&y>BUS.BY+BUS.H/2+30&&y<BUS.MH-30&&tdFree(M,x,y,30)&&!s.tr.some(q=>dist(q,{x,y})<150))return{x:Math.round(x),y:Math.round(y)}}return null};
  // fresh pad layout every stop
  // fresh rows every stop: same order (lower = richer), but each one's width and offset shifts
  s.pd=BUS.ROWS.map(R=>{const w=Math.round(R.w[0]+Math.random()*(R.w[1]-R.w[0])),sl=(BUS.MW-40-w)/2;return{k:R.k,x:Math.round(BUS.MW/2+(Math.random()*2-1)*sl),y:R.y,w,h:BUS.RH}});
  if(s.ev==="jack"){const R=s.pd[4],w=170;s.pd.push({k:5,g:1,x:Math.round(R.x-R.w/2+w/2+Math.random()*(R.w-w)),y:R.y,w,h:BUS.RH})}
  // traps sit in the bare gaps between rows: every step down means timing one on the way back
  // the gaps between rows: bare ground, several traps each
  // an electric fence across every gap: a wave of current runs along it, so crossing means waiting for your bit to go dark
  for(let g=0;g<4;g++){const y=Math.round((BUS.ROWS[g].y+BUS.ROWS[g+1].y)/2),dir=Math.random()<.5,off=Math.random()*4,n=Math.ceil(BUS.MW/BUS.TW),gap=s.ev==="zap"?.3:.42;
    for(let i=0;i<n;i++)s.tr.push({i:g*20+i,x:Math.round(BUS.TW/2+i*BUS.TW),y,w:BUS.TW,ph:Math.round((off+(dir?i:n-1-i)*gap)*100)/100})}
  busAutoAt=now+(s.ev==="rush"?24000+Math.random()*14000:34000+Math.random()*22000);s.fx={k:"round",at:now}}
function busLeave(s,now,by){s.ph="leave";s.dep=now+(s.ev==="broke"?BUS.BROKE:by?BUS.LEAVE:BUS.AUTO);s.dl=s.dep-now;s.lb=by;s.fx={k:"horn",t:by,at:now}}
// dying or missing the bus costs this round's money and half the savings (losing it all made people quit)
const busLoss=b=>Math.ceil((b|0)/2);
function busSettle(s,now){const last={};for(const p of allPeers()){const v=Math.floor(s.cur[p]||0);
    if(s.on.includes(p)){s.bank[p]=(s.bank[p]|0)+v;last[p]=v}else{const ls=s.dead.includes(p)?0:busLoss(s.bank[p]);last[p]=-(v+ls+((s.ls&&s.ls[p])||0));s.bank[p]=(s.bank[p]|0)-ls;if(!s.dead.includes(p))s.un[p]=""}}
  s.cur={};s.ls={};s.last=last;s.won=s.on.slice();s.ph="gone";s.t1=now;s.fx={k:"gone",at:now}}
function busOver(s){const ps=allPeers().sort((a,c)=>(s.bank[c]|0)-(s.bank[a]|0));
  hostEnd(ps.map(p=>({n:peerName(p),v:`${s.bank[p]|0}원`})),(s.bank[ps[0]]|0)>=s.cut?`🚌 ${peerName(ps[0])} ${s.cut}원 달성!`:`🚌 ${peerName(ps[0])} 부자 등극!`)}
// Q: use the trick I'm holding (otherwise a normal shove)
const _busShove=tdShove;tdShove=function(now){if(G.m==="bus"&&G.bus&&playing()){if(busDead(myPeer))return;const a=busAct(myPeer);if(a.item&&a.n>0&&now-(me._bsu||0)>500){me._bsu=now;toHost("bsu",{});return}if(busOn(myPeer))return}_busShove(now)};
// shop: number keys 1-7, or tap a card
function busBuy(i){const it=BUS_SHOP[i];if(it)toHost("bsy",{k:it.k})}
addEventListener("keydown",e=>{if(G.m!=="bus"||!G.bus||G.bus.ph!=="shop"||G.ph!=="play"||isTyping(e.target)||uiModalOpen())return;const m=/^Digit([1-8])$/.exec(e.code);if(!m)return;e.preventDefault();e.stopImmediatePropagation();busBuy(+m[1]-1)},true);
let busCards=[];
addEventListener("DOMContentLoaded",()=>{const cv=document.getElementById("cv");if(!cv)return;cv.addEventListener("pointerdown",e=>{if(G.m!=="bus"||!G.bus||G.bus.ph!=="shop"||G.ph!=="play")return;
  const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*W,y=(e.clientY-r.top)/r.height*H;const c=busCards.find(c=>x>=c.x&&x<=c.x+c.w&&y>=c.y&&y<=c.y+c.h);if(c){e.preventDefault();e.stopImmediatePropagation();busBuy(c.i)}},{capture:true})});
// events everyone sees
function busEvents(s){const e=s.fx;if(!e||e.at===me._bsfx)return;me._bsfx=e.at;const q=e.t?posOf(e.t):null;const S=(n,v)=>{if(typeof sfx==="function")sfx(n,v)};
  if(e.k==="horn"){S("power",.9);me._bsHorn={at:performance.now(),fake:!!e.fake}}
  else if(e.k==="board"&&e.t===myPeer&&q){popup(q.x+PW/2,q.y-30,"몰래 탑승!","#5ef0c0");S("coin",.6)}
  else if(e.k==="tele"){if(e.x)boom(e.x,e.y-20);if(e.t===myPeer)S("power",.7)}
  else if(e.k==="poor"&&e.t===myPeer)toast("💸 출발비 부족");
  else if(e.k==="buy"&&e.t===myPeer){const it=BUS_SHOP.find(x=>x.k===e.w);toast(`${it.i} ${it.n} 구매!`);S("coin",.6)}
  else if(e.k==="slip"&&q)popup(q.x+PW/2,q.y-30,"🍌 꽈당!","#ffcf3d");
  else if(e.k==="die"){boom(e.x,e.y-20);S("boom",.7);popup(e.x,e.y-60,`💀 ${peerName(e.t)} ${e.w==="mine"?"지뢰":"함정"}에 사망!`,"#ff5a6e");if(e.t===myPeer)toast("💀 사망 · 저축 절반")}
  else if(e.k==="zap"){me._bsZs=me._bsZs||{};me._bsZs[e.t]=nowMs()+2200;S("power",.4)}
  else if(e.k==="armor"){boom(e.x,e.y-20);popup(e.x,e.y-60,"🛡️ 보호막 방어","#5ef0c0");S("stomp",.7)}
  else if(e.k==="dash"&&q){popup(q.x+PW/2,q.y-30,"👟 질주!","#5ef0c0");if(e.t===myPeer)S("power",.5)}
  else if(e.k==="ov"){me._bsBig={at:nowMs(),txt:`🚨 ${peerName(e.t)} 과부하! 함정 전부 ON`,col:"#ff5a6e"};S("power",.9)}
  else if(e.k==="brake"){me._bsBig={at:nowMs(),txt:`🛑 ${peerName(e.t)} 급정거! 버스 멈춤`,col:"#5ef0c0"};me._bsHorn=null;S("stomp",.9)}
  else if(e.k==="steal"){const v=posOf(e.v);if(v)popup(v.x+PW/2,v.y-40,`💸 -${e.m}원`,"#ff5a6e");if(q)popup(q.x+PW/2,q.y-60,`+${e.m}원`,"#ffcf3d");S("coin",.7);if(e.v===myPeer)toast(`💸 ${peerName(e.t)}에게 털림 -${e.m}원`)}
  else if(e.k==="nosteal"&&e.t===myPeer)toast("💸 근처에 대상 없음");
  else if(e.k==="gone")S((s.won||[]).includes(myPeer)?"coin":"stomp",.8);
  else if(e.k==="round")S("land",.5)}
function busOverlay(s,now){const mine=Math.floor(s.cur[myPeer]||0),on=busOn(myPeer),ev=BUS_EVENTS.find(x=>x.k===s.ev),dead=busDead(myPeer);
  ctx.textAlign="left";outlined(ctx,`🚌 ${Math.max(1,s.r)}/${s.R}판 · ${s.cut}원 먼저 모으면 승리 · 탑승 실패 = 저축 절반`,16,36,"#f4eefc",20);
  if(ev&&s.ph!=="ride"&&s.ph!=="shop")outlined(ctx,`${ev.i} ${ev.n} · ${ev.d}`,16,60,"#ffcf3d",16,FONT_B,4);
  const sc={};for(const p of allPeers())sc[p]=s.bank[p]|0;board(sc,v=>v+"원",ev?76:54);
  if((s.ph==="earn"||s.ph==="leave")&&!dead){ctx.textAlign="center";const col=on?"#5ef0c0":"#ffe066";outlined(ctx,`${on?"✅ 탑승 중 · 확정":"⚠ 이번 판"} +${mine}원 · 총 ${busMoney(myPeer)}원`,W/2,H-74,col,22,FONT_D,6);
    if(!on){const pd=busPadAt(feet(me.x,me.y));if(pd)outlined(ctx,`💰 +${busPadRate(pd)}원/초 버는 중!`,W/2,H-104,`rgb(${pd.g?"255,207,61":BUS.RC[pd.k]})`,26+Math.sin(now/90)*1.5,FONT_D,6);else outlined(ctx,"💤 수입 없음 · 색깔 줄로",W/2,H-104,"#b9b2cc",18,FONT_D,5)}}
  if(s.ph!=="ride"){const bank=s.bank[myPeer]|0,tot=dead?0:busMoney(myPeer),rem=Math.max(0,s.cut-tot),c=busCost(),ok=tot>=c,pw=250,px=W-pw-16;
    ctx.fillStyle="rgba(18,13,34,.82)";roundRect(ctx,px,104,pw,74,14);ctx.fill();ctx.textAlign="left";
    outlined(ctx,rem?`🏁 승리까지 ${rem}원`:"🏁 탑승 = 승리",px+14,132,"#ffcf3d",22,FONT_D,5);
    outlined(ctx,`🎫 출발비 ${c}원 ${s.ph==="shop"||s.ph==="gone"?"":ok?"✓ 낼 수 있음":"✗ 부족"}`,px+14,162,s.ph==="shop"||s.ph==="gone"||ok?"#f4eefc":"#ff7a8a",17,FONT_B,4);ctx.textAlign="center"}
  const bg=me._bsBig;if(bg&&now-bg.at<1800){ctx.textAlign="center";outlined(ctx,bg.txt,W/2,H/2-120,bg.col,40,FONT_D,8)}
  if(dead&&(s.ph==="earn"||s.ph==="leave")){ctx.textAlign="center";outlined(ctx,"💀 사망 · 이번 판은 구경",W/2,H-74,"#ff5a6e",24,FONT_D,6)}
  const hn=me._bsHorn;if(hn&&performance.now()-hn.at<(hn.fake?1400:1800)){ctx.textAlign="center";outlined(ctx,"📢 빵빵! 버스 출발",W/2,128,"#ff5a6e",34,FONT_D,7)}
  if(s.ph==="leave"){if(!s.lb){ctx.textAlign="center";outlined(ctx,"⏰ 막차 · 곧 출발",W/2,184,"#ffcf3d",22,FONT_D,5)}const u=clamp((s.dep-now)/(s.dl||BUS.LEAVE),0,1);ctx.fillStyle="rgba(18,13,34,.8)";roundRect(ctx,W/2-160,148,320,16,8);ctx.fill();ctx.fillStyle="#ff5a6e";roundRect(ctx,W/2-158,150,316*u,12,6);ctx.fill()}
  if(s.ph==="gone"){const v=s.last?s.last[myPeer]:0;ctx.textAlign="center";const ok=(s.won||[]).includes(myPeer);
    outlined(ctx,ok?`✅ 탔다! +${v}원 입금`:busDead(myPeer)?`💀 사망 · ${v}원`:`💸 버스 놓침 · ${v}원`,W/2,H/2-40,ok?"#5ef0c0":"#ff5a6e",44,FONT_D,8);
    const missed=allPeers().filter(p=>!(s.won||[]).includes(p)&&!s.dead.includes(p));if(missed.length)outlined(ctx,`버려진 사람: ${missed.map(peerName).join(", ")}`,W/2,H/2+8,"#f4eefc",18,FONT_B,4)}
  if(s.ph==="shop")busShop(s,now);
  if(s.ph==="ride"){ctx.textAlign="center";outlined(ctx,`🚌 다음 정류장으로… (${s.r+1}판)`,W/2,H/2-60,"#fff",36,FONT_D,7)}
  if(s.ph==="earn"&&now-s.t0<3500){ctx.textAlign="center";outlined(ctx,`${s.r}판 · 하차! 출발비 ${busCost()}원`,W/2,H/2-90,"#fff",44,FONT_D,8);
    if(ev)outlined(ctx,`${ev.i} 이벤트: ${ev.n} — ${ev.d}`,W/2,H/2-44,"#ffcf3d",24,FONT_D,6);if(s.taxed)outlined(ctx,`💸 ${peerName(s.taxed.top)} → ${peerName(s.taxed.low)} ${s.taxed.m}원`,W/2,H/2-12,"#ffcf3d",20,FONT_B,5)}
  if(dead)return;const a=busAct(myPeer),it=a.item&&a.n>0?BUS_ITEMS.find(x=>x.k===a.item):null,iq=it?(it.k==="shld"?[` · ${it.i} 보호막 (자동)`]:[" · ",{k:"shove"},` ${it.i} ${it.n}${a.n>1?" ×"+a.n:""}`]):[];
  if(on&&s.ph==="earn")hint([{k:"grab"},` 버스 출발 (${busCost()}원) · ↓ 내리기`,...(it&&(it.k==="ov")?iq:[])],"#5ef0c0");
  else if(s.ph==="earn"||s.ph==="leave")hint(["색깔 줄 = 돈 · ⚡울타리 꺼졌을 때 건너",...iq])}
function busShop(s,now){const bank=s.bank[myPeer]|0,nx=s.nx[myPeer]||{},un=s.un[myPeer],cw=140,ch=170,gap=10,n=BUS_SHOP.length,x0=W/2-(n*cw+(n-1)*gap)/2,y0=H/2-70;
  ctx.fillStyle="rgba(10,6,20,.8)";roundRect(ctx,x0-20,y0-96,n*cw+(n-1)*gap+40,ch+150,22);ctx.fill();
  ctx.textAlign="center";outlined(ctx,`🛒 상점 · 내 돈 ${bank}원 · ${secs(s.se-now)}`,W/2,y0-56,"#ffcf3d",28,FONT_D,6);outlined(ctx,"숫자키 1~8 또는 눌러서 구매 · 한 번에 하나만 · 다음 판에 Q",W/2,y0-26,"#f4eefc",15,FONT_B,4);
  busCards=[];BUS_SHOP.forEach((it,i)=>{const x=x0+i*(cw+gap),y=y0,own=it.u?un===it.k:nx.item===it.k,can=bank>=it.p&&!own;busCards.push({x,y,w:cw,h:ch,i});
    ctx.fillStyle=own?"rgba(94,240,192,.25)":can?"rgba(40,30,70,.95)":"rgba(40,30,70,.5)";roundRect(ctx,x,y,cw,ch,14);ctx.fill();ctx.strokeStyle=own?"#5ef0c0":can?(it.u?"#ff9a4d":"#ffcf3d"):"#555";ctx.lineWidth=3;roundRect(ctx,x,y,cw,ch,14);ctx.stroke();
    ctx.globalAlpha=can||own?1:.5;ctx.font=`34px ${FONT_D}`;ctx.fillText(it.i,x+cw/2,y+44);outlined(ctx,`${i+1}. ${it.n}`,x+cw/2,y+74,"#fff",17,FONT_D,4);outlined(ctx,own?"보유 ✓":`${it.p}원`,x+cw/2,y+96,own?"#5ef0c0":"#ffcf3d",15,FONT_B,3);
    ctx.font=`12px ${FONT_B}`;ctx.fillStyle="#d8cff0";const words=it.d.split(" ");let line="",ly=y+118;for(const w of words){if(ctx.measureText(line+w).width>cw-16){ctx.fillText(line,x+cw/2,ly);line="";ly+=15}line+=w+" "}ctx.fillText(line,x+cw/2,ly);
    ctx.globalAlpha=1})}
ROLE.bus=()=>busDead(myPeer)?{t:"💀 사망",c:"#ff5a6e",d:"저축 절반 손실 · 다음 판 부활"}:busOn(myPeer)?{t:"🚌 탑승 중",c:"#5ef0c0",d:"E로 출발 · ↓로 내리기"}:null;
if(typeof HARD_CAP!=="undefined")HARD_CAP.bus=3600;
(function(){const g=MODE_GROUPS.find(g=>g[0].includes("파티"));if(g&&!g[1].includes("bus"))g[1].push("bus")})();

// ---------- bots: each one has its own nerve. They pick beacons that fit their greed, dodge live traps, head back when the bus
// looks dangerous (someone aboard who can afford the fare, time running long, a fat wallet), sprint when it honks.
// Aboard, they pay the fare when it would strand a rival with money. They buy units and use them. ----------
function busBotBoard(b,f,door){const below={x:door.x,y:door.y+40};if(f.y<door.y-6||dist(f,below)>70&&f.y<door.y+20)tdSteer(b,below.x,below.y,{near:6});else tdJoy={x:clamp((door.x-f.x)/40,-1,1),y:-1}}
// fences: don't step onto a stretch that's about to go live; wait at the edge, or slide along to a dark stretch
function busBotTraps(f){const s=G.bus,k=aiSk(aiCur()||{id:"x",br:{}}),vy=tdJoy.y,spd=SPEED*.72*(s.ds&&s.ds[myPeer]>nowMs()?1.6:1),cross=(BUS.TH+40)/spd+.2+(1-k.s)*.45;
  for(const tr of s.tr){if(Math.abs(f.x-tr.x)>tr.w/2+8)continue;const dy=f.y-tr.y,tin=busTrapIn(tr);
    if(Math.abs(dy)<BUS.TH/2+6){if(tin<cross)tdJoy={x:0,y:Math.abs(vy)>.2?Math.sign(vy):(dy>0?1:-1)};continue}
    const coming=(dy<0&&vy>.2)||(dy>0&&vy<-.2);if(!coming||Math.abs(dy)>BUS.TH/2+60)continue;
    if(tin<cross){ // live now, or about to be: find a dark stretch nearby, else wait
      const alt=s.tr.filter(q=>q.y===tr.y&&busTrapIn(q)>cross+.4&&busTrapIn(q)<4).sort((a,b)=>Math.abs(a.x-f.x)-Math.abs(b.x-f.x))[0];
      tdJoy=alt&&Math.abs(alt.x-f.x)<240&&Math.abs(alt.x-f.x)>tr.w/2?{x:Math.sign(alt.x-f.x),y:0}:{x:0,y:0};return}}}
if(typeof botAI==="function")botAI("bus",(b,k)=>{const s=G.bus,ai=aiOf(b),t=performance.now();if(!s)return;const now=nowMs(),f=feet(me.x,me.y),greed=((aiHash(b.id+"g")>>>4)%100)/100;
  if(s.ph==="shop"){if(ai.shop!==s.r){ai.shop=s.r;const bank=s.bank[myPeer]|0,buys=[];
      const pick=BUS_ITEMS.filter(it=>it.p<=bank*(.15+greed*.35)+20&&!(it.k==="tele"&&greed<.5));if(pick.length&&Math.random()<.65)buys.push(pick[Math.floor(Math.random()*pick.length)].k);
      let delay=700+Math.random()*2200;for(const kk of buys){setTimeout(()=>{if(G.bus&&G.bus.ph==="shop")withBot(b,()=>toHost("bsy",{k:kk}))},delay);delay+=500+Math.random()*800}}return}
  if((s.ph!=="earn"&&s.ph!=="leave")||busDead(myPeer))return;
  const door=busDoor(),cur=s.cur[myPeer]||0,spd=SPEED*.72*(s.ds&&s.ds[myPeer]>nowMs()?1.6:1)*(s.ev==="rain"?.72:1),a=busAct(myPeer),u=busUnit(myPeer),used=s.sk[myPeer]|0;
  if(busOn(myPeer)){ai.lbl="탑승";if(s.ph!=="earn")return;const c=busCost(),mine=busMoney(myPeer);if(t<(ai.dT||0))return;ai.dT=t+900+Math.random()*900*(1.3-k.s);
    const out=allPeers().filter(p=>!s.on.includes(p)&&!s.dead.includes(p)),stranded=out.filter(p=>{const g=ffeet(p);return(g?dist(g,door)/spd:9)>(s.ev==="broke"?BUS.BROKE:BUS.LEAVE)/1000+.3});
    const hurt=stranded.reduce((m,p)=>m+busMoney(p),0),leader=allPeers().sort((x,y)=>busMoney(y)-busMoney(x))[0];
    if(a.item==="ov"&&a.n>0&&out.length&&Math.random()<.2){toHost("bsu",{});return}
    // pay the fare when it strands someone with real money (above all the leader), or when I'm about to win
    if(mine>=c&&((mine-c+0>=s.cut)||(hurt>=c*1.2&&c<=mine*(.25+.4*greed))||(stranded.includes(leader)&&leader!==myPeer&&busMoney(leader)>mine*.8))&&Math.random()<.5+.35*k.s)toHost("bsd",{});return}
  const tb=dist(f,door)/spd+.35+(1-k.s)*.6,left=s.ph==="leave"?(s.dep-now)/1000:99;
  if(s.ph==="leave"){ai.lbl="달려!";if(a.n>0&&tb>left+.2&&(a.item==="tele"||a.item==="brake")){toHost("bsu",{});return}if(a.item==="dash"&&a.n>0&&tb>1.5){toHost("bsu",{});return}busBotBoard(b,f,door);busBotTraps(f);return}
  const el=(now-s.t0)/1000,aboard=s.on.filter(p=>p!==myPeer),c=busCost(),afford=aboard.filter(p=>busMoney(p)>=c).length,total=busMoney(myPeer);
  const danger=clamp((afford?.4:0)+(aboard.length?.15:0)+Math.max(0,el-16)/38*(1-greed*.5)+(cur>150?.15:0)+(total>s.cut*.5?.15:0)+(total+0>=s.cut?.4:0),0,1.4);
  const nerve=.35+greed*.5+(k.s-.5)*.1;
  if(danger*(1+tb/6)>nerve){ai.lbl="복귀";if(a.item==="dash"&&a.n>0&&tb>2)toHost("bsu",{});busBotBoard(b,f,door);busBotTraps(f);return}
  // pick a band that fits my nerve (outer = richer but farther from the door), and a spot of my own in it
  const want=clamp(Math.round(.6+greed*4.4-danger*3.4+(k.s-.5)*.8),1,5);
  if(ai.pr!==s.r||ai.band!==want||!ai.pad){ai.pr=s.r;ai.band=want;const gold=s.pd.find(p=>p.g),L=s.pd.filter(p=>p.k===want);
    ai.pad=gold&&greed>.55&&want===5?gold:L.length?L[Math.floor(Math.random()*L.length)]:s.pd[0];ai.sp=null}
  const pd=ai.pad;if(!pd)return;
  if(!ai.sp||t>=ai.spT){ai.spT=t+2500+Math.random()*3000;const near=clamp(f.x,pd.x-pd.w/2+30,pd.x+pd.w/2-30);ai.sp={x:clamp(near+(Math.random()*2-1)*140,pd.x-pd.w/2+24,pd.x+pd.w/2-24),y:pd.y+(Math.random()*2-1)*(pd.h/2-14)}}
  ai.lbl=pd.g?"🎰 잭팟":`${pd.k}구역 +${busPadRate(pd)}`;
  tdSteer(b,ai.sp.x,ai.sp.y,{near:4});
  busBotTraps(f);
  if(a.n>0&&t>(ai.iT||0)){ai.iT=t+600;
    if(a.item==="ban"&&dist(f,door)<170&&Math.random()<.15)toHost("bsu",{});
    else if(a.item==="mine"&&busPadAt(f)&&Math.random()<.08)toHost("bsu",{});
    else if(a.item==="steal"&&allPeers().some(p=>p!==myPeer&&!s.on.includes(p)&&(s.cur[p]||0)>=25&&ffeet(p)&&dist(ffeet(p),f)<110))toHost("bsu",{});
    else if(a.item==="ov"&&busPadAt(f)&&Math.random()<.05)toHost("bsu",{})}});
