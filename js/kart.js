"use strict";
// ---------- 🏎️ 꾹꾹 카트: top-down kart racing (마리오카트 style) ----------
// 3 laps on a random track. ↑ gas, ←→ steer, hold Space while turning to drift (sparks: blue → orange, let go for a boost),
// E fires the item from the "?" boxes. Items depend on your place: the further back, the better they get.
// Each kart drives itself on its own screen; the host keeps laps, item boxes, bananas and shells, and hands out hits.
XKEYS.push("kt");XTOPICS.push("kbx","kus","kbn","ksr");
const KT={HW:130,WALL:200,LAPS:3,MS:520,ACC:640,BRK:1200,DRAG:260,REV:170,OFF:240,BOX:3000,CUT:30000,STEP:14};
const KT_TRACKS=[
  {id:"circuit",n:"🏁 꾹꾹 서킷",pts:[[900,2400],[1900,2420],[2800,2350],[3250,2000],[3250,1500],[2850,1250],[2350,1400],[1950,1750],[1450,1700],[1200,1300],[1450,850],[2150,720],[2800,720],[3300,500],[2900,230],[1500,300],[700,500],[450,1100],[450,1800],[550,2250]],
    th:{bg:"#5aa84a",bg2:"#4e9a40",run:"#7cc464",road:"#5a5e6e",road2:"#666a7a",curbA:"#ff4a5a",curbB:"#ffffff",wallA:"#2a2a36",wallB:"#ff5a6e",line:"rgba(255,255,255,.7)",trees:1}},
  {id:"beach",n:"🏖️ 해변 코스",pts:[[800,2300],[1600,2450],[2500,2350],[3100,2050],[3000,1500],[2400,1570],[1900,1900],[1400,1800],[1350,1300],[1850,1000],[2650,970],[3200,850],[3150,350],[2300,300],[1400,450],[700,350],[380,800],[700,1300],[420,1850]],
    th:{bg:"#3ab0e0",bg2:"#5ac4ee",run:"#f2d69a",road:"#c8a066",road2:"#d4ae76",curbA:"#ff8a3a",curbB:"#fff4d8",wallA:"#7a5a3a",wallB:"#c89a5a",line:"rgba(255,255,255,.55)",palms:1}},
  {id:"rainbow",n:"🌈 무지개 로드",fall:1,pts:[[1000,2400],[2200,2450],[3100,2200],[3200,1600],[2600,1400],[2000,1700],[1400,1500],[1500,1000],[2300,900],[3000,800],[3100,350],[2000,300],[900,350],[450,800],[800,1300],[450,1900]],
    th:{bg:"#120a2a",bg2:"#1e1240",road:"#2a1e4a",line:"rgba(255,255,255,.8)",stars:1}}];
const KT_ITEMS={mush:{i:"🍄",n:"버섯"},mush3:{i:"🍄",n:"버섯 x3"},ban:{i:"🍌",n:"바나나"},green:{i:"🟢",n:"초록 등껍질"},red:{i:"🔴",n:"빨간 등껍질"},bomb:{i:"💣",n:"폭탄"},star:{i:"⭐",n:"스타"},light:{i:"⚡",n:"번개"}};
const ktWrap=a=>{while(a>Math.PI)a-=Math.PI*2;while(a<-Math.PI)a+=Math.PI*2;return a};

// a smooth closed loop through the control points
function ktSpline(P){const X=[],Y=[],n=P.length;for(let i=0;i<n;i++){const p0=P[(i-1+n)%n],p1=P[i],p2=P[(i+1)%n],p3=P[(i+2)%n],m=Math.max(4,Math.round(Math.hypot(p2[0]-p1[0],p2[1]-p1[1])/KT.STEP));
    for(let k=0;k<m;k++){const t=k/m,t2=t*t,t3=t2*t,f=(a,b,c,d)=>.5*(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3);X.push(f(p0[0],p1[0],p2[0],p3[0]));Y.push(f(p0[1],p1[1],p2[1],p3[1]))}}
  // start the lap in the middle of the straightest stretch so the grid isn't on a bend
  {const n=X.length,ang=i=>Math.atan2(Y[(i+1)%n]-Y[i],X[(i+1)%n]-X[i]);let best=0,bs=1e9;for(let i=0;i<n;i+=3){let c=0;for(let k=-160;k<40;k+=4){const a=((i+k)%n+n)%n,b=(a+4)%n;c+=Math.abs(ktWrap(ang(b)-ang(a)))}if(c<bs){bs=c;best=i}}
    X.push(...X.splice(0,best));Y.push(...Y.splice(0,best))}
  const N=X.length,TX=[],TY=[];for(let i=0;i<N;i++){const a=(i+1)%N,b=(i-1+N)%N,dx=X[a]-X[b],dy=Y[a]-Y[b],l=Math.hypot(dx,dy)||1;TX.push(dx/l);TY.push(dy/l)}
  return{X,Y,TX,TY,N}}
function ktNear(T,x,y,hint){let bi=0,bd=1e18;const scan=(a,b)=>{for(let k=a;k<=b;k++){const i=((k%T.N)+T.N)%T.N,d=(T.X[i]-x)**2+(T.Y[i]-y)**2;if(d<bd){bd=d;bi=i}}};
  if(hint!=null){scan(hint-45,hint+45);if(bd>(KT.WALL+260)**2)scan(0,T.N-1)}else scan(0,T.N-1);return bi}
const ktLat=(T,i,x,y)=>(x-T.X[i])*-T.TY[i]+(y-T.Y[i])*T.TX[i];
const ktPt=(T,i,l)=>{i=((i%T.N)+T.N)%T.N;return{x:T.X[i]-T.TY[i]*l,y:T.Y[i]+T.TX[i]*l,a:Math.atan2(T.TY[i],T.TX[i])}};

function ktMap(R){const tr=KT_TRACKS[Math.floor(R()*KT_TRACKS.length)],T=ktSpline(tr.pts),th=tr.th,N=T.N;
  const boxes=[],pads=[],rocks=[];let bi=0;
  for(const u of [.14,.44,.74])for(const l of [-88,-44,0,44,88]){const p=ktPt(T,Math.floor(u*N),l);boxes.push({i:bi++,x:p.x,y:p.y})}
  for(const u of [.06,.3,.58,.86]){const i=Math.floor((u+(R()-.5)*.04)*N),l=(R()-.5)*120,p=ktPt(T,i,l);pads.push({i,l,x:p.x,y:p.y,a:p.a})}
  // trees / palms outside the barriers
  if(!tr.fall)for(let t=0;t<400&&rocks.length<46;t++){const x=120+R()*3460,y=120+R()*2460;let ok=true;for(let i=0;i<N;i+=4)if((T.X[i]-x)**2+(T.Y[i]-y)**2<(KT.WALL+70)**2){ok=false;break}
    if(ok&&!rocks.some(q=>Math.hypot(q.x-x,q.y-y)<120))rocks.push({x,y,r:26,tree:1})}
  const path=new Path2D();path.moveTo(T.X[0],T.Y[0]);for(let i=1;i<N;i++)path.lineTo(T.X[i],T.Y[i]);path.closePath();
  const stars=[];for(let i=0;i<260;i++)stars.push({x:R()*3700,y:R()*2700,r:.6+R()*1.8,p:R()*7});
  const M={id:"kart",w:3700,h:2700,open:true,walls:[],rocks,bush:[],spots:[],noDark:1,void:th.bg,kt:{T,tr,boxes,pads,path,stars},
    spawn(){return ktGrid(M,Math.max(0,allPeers().indexOf(myPeer)))},
    floor(t){ktFloor(M,t)}};
  return M}
function ktGrid(M,k){const T=M.kt.T,row=Math.floor(k/2),side=k%2,p=ktPt(T,T.N-12-row*9,(side?58:-58)+(row%2?14:-14));return{x:p.x-PW/2,y:p.y-PH+8,a:p.a}}

function ktFloor(M,t){const o=M.kt,T=o.T,th=o.tr.th,R=tdRotNow?Math.hypot(W,H):0,x0=tdRotNow?tdRotNow.x-R:camX,y0=tdRotNow?tdRotNow.y-R:camY,VW=tdRotNow?2*R:W,VH=tdRotNow?2*R:H;ctx.fillStyle=th.bg;ctx.fillRect(x0-20,y0-20,VW+40,VH+40);
  if(th.stars){for(const s of o.stars){if(s.x<x0-10||s.x>x0+VW+10||s.y<y0-10||s.y>y0+VH+10)continue;ctx.globalAlpha=.4+.6*Math.abs(Math.sin(t*1.5+s.p));ctx.fillStyle="#fff";ctx.fillRect(s.x,s.y,s.r*2,s.r*2)}ctx.globalAlpha=1}
  else{ctx.fillStyle=th.bg2;for(let y=Math.floor(y0/120)*120;y<y0+VH+120;y+=120)for(let x=Math.floor(x0/120)*120+((y/120)%2)*60;x<x0+VW+120;x+=120)ctx.fillRect(x,y,60,60);
    if(th.palms){ctx.strokeStyle="rgba(255,255,255,.35)";ctx.lineWidth=3;for(let y=Math.floor(y0/90)*90;y<y0+VH+90;y+=90){ctx.beginPath();for(let x=x0-40;x<x0+VW+40;x+=30){const yy=y+Math.sin(x*.02+t*2+y)*6;x===x0-40?ctx.moveTo(x,yy):ctx.lineTo(x,yy)}ctx.stroke()}}}
  ctx.lineJoin="round";ctx.lineCap="round";const P=o.path,st=(w,c,dash)=>{ctx.lineWidth=w;ctx.strokeStyle=c;ctx.setLineDash(dash||[]);ctx.stroke(P);ctx.setLineDash([])};
  if(o.tr.fall){ // rainbow road: glowing stripes, nothing at the edges
    ctx.save();ctx.shadowColor="#c07aff";ctx.shadowBlur=40;st(KT.HW*2+30,"rgba(160,90,255,.35)");ctx.restore();
    const C=["#ff4a6a","#ffa03a","#ffe04a","#5ae07a","#4ab0ff","#9a6aff"];st(KT.HW*2+12,"#ffffff");
    for(let k=0;k<C.length;k++)st(KT.HW*2-k*(KT.HW*2/C.length),C[k]);ctx.globalAlpha=.35;st(KT.HW*2,"#2a1e4a",[4,40]);ctx.globalAlpha=1;st(8,"rgba(255,255,255,.85)",[40,40])}
  else{st(KT.WALL*2+18,th.wallA);st(KT.WALL*2+6,th.wallB,[40,40]);st(KT.WALL*2-12,th.run);
    st(KT.HW*2+26,th.curbA);st(KT.HW*2+26,th.curbB,[34,34]);st(KT.HW*2,th.road);st(KT.HW*2-40,th.road2);st(7,th.line,[50,50])}
  // start / finish
  const p=ktPt(T,0,0),a=p.a;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(a);for(let r=0;r<2;r++)for(let k=-Math.ceil(KT.HW/18);k<Math.ceil(KT.HW/18);k++){ctx.fillStyle=(k+r)%2?"#111":"#fff";ctx.fillRect(r*18-18,k*18,18,18)}ctx.restore()}

// ---------- local driving ----------
function ktInput(){if(BOT)return me._kin||{gas:0,steer:0,drift:false};
  let gas=(tdK.up?1:0)-(tdK.down?1:0),steer=(keys.right?1:0)-(keys.left?1:0);
  if(tdJoy&&Math.hypot(tdJoy.x,tdJoy.y)>.25){const d=ktWrap(Math.atan2(tdJoy.y,tdJoy.x)+(tdRotNow?tdRotNow.a:0)-(me.ka||0));steer=clamp(d*2.2,-1,1);gas=Math.abs(d)>2.5?-1:1}
  return{gas,steer,drift:!!keys.jump}}
// the kart has momentum: its velocity only slowly follows where the nose points (grip), and grip drops with speed.
// So a fast normal turn slides wide and scrubs speed; a drift keeps the speed and lets the nose swing in hard.
function ktDrive(dt,M,s){const T=M.kt.T,pn=performance.now(),inp=ktInput();let f=feet(me.x,me.y);
  me._ki=ktNear(T,f.x,f.y,me._ki);let lat=ktLat(T,me._ki,f.x,f.y);
  const boost=pn<(me._kbo||0),star=pn<(me._kst||0),spin=pn<(me._kspn||0),small=pn<(me._ksm||0),off=Math.abs(lat)>KT.HW+10;
  let max=KT.MS*(boost?1.5:1)*(star?1.22:1)*(small?.72:1)*(me._krb||1);if(off&&!star)max=Math.min(max,boost?380:KT.OFF*(small?.8:1));
  let sp=me._ksp||0,va=me._kva==null?(me.ka||0):me._kva;
  if(spin){sp*=Math.pow(.15,dt);me._kdr=0}
  else{if(boost&&sp<max*.9)sp=max*.9;
    if(inp.gas>0)sp+=(sp<max?KT.ACC*(boost?2.4:1):-(sp-max)*3)*dt;
    else if(inp.gas<0)sp=sp>0?sp-KT.BRK*dt:Math.max(-KT.REV,sp-KT.ACC*.6*dt);
    else sp=sp>0?Math.max(0,sp-KT.DRAG*dt):Math.min(0,sp+KT.DRAG*dt);
    if(sp>max&&inp.gas>=0)sp-=(sp-max)*Math.min(1,dt*2.5);
    const u=clamp(Math.abs(sp)/KT.MS,0,1);
    // drifting: hold the button through a turn, sparks charge up, let go for a boost
    if(inp.drift&&!me._kdr&&Math.abs(inp.steer)>.3&&sp>250){me._kdr=Math.sign(inp.steer);me._kch=0;me.vz=170}
    if(me._kdr){if(!inp.drift||sp<170){const c=me._kch||0;if(c>1.7){me._kbo=pn+1150;if(!BOT&&typeof sfx==="function")sfx("power",.8)}else if(c>.8){me._kbo=pn+600;if(!BOT&&typeof sfx==="function")sfx("power",.5)}me._kdr=0}
      else{me.ka+=me._kdr*(2.0+1.15*inp.steer*me._kdr)*dt;me._kch=(me._kch||0)+dt*(inp.steer*me._kdr>0?1.25:.8)*(off?.4:1)}}
    // normal steering: quick when slow, lazy at full speed
    else me.ka=(me.ka||0)+inp.steer*(3.0-1.6*u)*clamp(Math.abs(sp)/150,0,1)*Math.sign(sp||1)*dt;
    // the direction of travel follows the nose with some lag (less grip when fast, much less in a drift); sliding scrubs speed
    const grip=me._kdr?2.6:off?3:7-3.5*u,slipA=ktWrap(me.ka-va);va+=slipA*(1-Math.exp(-grip*dt));
    sp-=Math.sign(sp)*Math.min(Math.abs(sp),Math.abs(Math.sin(slipA))*Math.abs(sp)*(me._kdr?.15:.8)*dt)}
  if(sp<0||Math.abs(sp)<40)va=me.ka;
  let vx=Math.cos(va)*Math.abs(sp)*(sp<0?-1:1),vy=Math.sin(va)*Math.abs(sp)*(sp<0?-1:1);if(sp<0){vx=Math.cos(me.ka)*sp;vy=Math.sin(me.ka)*sp}
  const fwd=sp,side=Math.sin(ktWrap(va-me.ka))*Math.abs(sp);me._kva=va;
  me._ksp=fwd;me._kslip=side;
  me.x+=vx*dt;me.y+=vy*dt;me.vx=me.vy=0;
  // barriers: kill the speed going into the wall, keep most of the speed along it
  f=feet(me.x,me.y);me._ki=ktNear(T,f.x,f.y,me._ki);lat=ktLat(T,me._ki,f.x,f.y);
  if(!M.kt.tr.fall&&Math.abs(lat)>KT.WALL-24){const ex=Math.abs(lat)-(KT.WALL-24),sg=Math.sign(lat),nx=-T.TY[me._ki]*sg,ny=T.TX[me._ki]*sg;me.x-=nx*ex;me.y-=ny*ex;
    const into=vx*nx+vy*ny;if(into>0){vx-=into*nx*1.35;vy-=into*ny*1.35;vx*=.8;vy*=.8;me._kdr=0;if(into>150&&pn-(me._kbmp||0)>400){me._kbmp=pn;if(!BOT&&typeof sfx==="function")sfx("stomp",.5)}}
    const ta=Math.atan2(T.TY[me._ki],T.TX[me._ki]),d=ktWrap(ta-me.ka);if(Math.abs(d)<Math.PI/2)me.ka+=d*Math.min(1,dt*5);me._ksp=Math.hypot(vx,vy)*(me._ksp<0?-1:1);me._kva=Math.atan2(vy,vx)}
  me._kvx=vx;me._kvy=vy;
  return{lat,off,boost,star,spin,small}}

function ktRank(){const s=G.kt,ps=allPeers();if(!s)return ps;const N=tdMap().kt?tdMap().kt.T.N:1;
  return ps.slice().sort((a,b)=>{const fa=s.fin.indexOf(a),fb=s.fin.indexOf(b);if(fa>=0||fb>=0)return(fa<0?99:fa)-(fb<0?99:fb);return((s.lap[b]||0)*N+(s.ix[b]||0))-((s.lap[a]||0)*N+(s.ix[a]||0))})}
function ktRoll(p){const r=ktRank(),n=r.length,k=n>1?r.indexOf(p)/(n-1):.5,
  W=k<.25?{ban:40,green:35,bomb:15,mush:10}:k<.6?{green:25,red:30,mush:25,ban:10,bomb:10}:{mush3:30,red:20,star:25,bomb:13,light:k>.8?14:0};
  let t=Math.random()*Object.values(W).reduce((a,c)=>a+c,0);for(const [key,w] of Object.entries(W)){if((t-=w)<0)return key}return"mush"}
function ktOver(s){const ps=allPeers(),r=ktRank(),N=tdMap().kt.T.N;
  const L=r.map(p=>{const i=s.fin.indexOf(p);return{n:peerName(p),v:i>=0?`🏁 ${i+1}등 · ${(s.ft[p]/1000).toFixed(1)}초`:`${clamp(s.lap[p]||0,1,KT.LAPS)}/${KT.LAPS}바퀴 · ${Math.round(Math.max(0,((s.lap[p]||1)-1)*N+(s.ix[p]||0))/(KT.LAPS*N)*100)}%`}});
  hostEnd(L,s.fin.length?`🏎️ ${peerName(s.fin[0])} 우승!`:"🏎️ 아무도 완주 못 함!")}
const ktFx=[],ktSkid=[];
let ktCamFixed=false;try{ktCamFixed=localStorage.getItem("kk-kcam")==="1"}catch(e){}
addEventListener("keydown",e=>{if(e.code!=="KeyC"||G.m!=="kart"||isTyping(e.target)||(typeof uiModalOpen==="function"&&uiModalOpen()))return;ktCamFixed=!ktCamFixed;try{localStorage.setItem("kk-kcam",ktCamFixed?"1":"0")}catch(e2){}
  if(typeof toast==="function")toast(ktCamFixed?"📷 고정 카메라 (북쪽이 위)":"📷 회전 카메라 (진행 방향이 위)")});

addMode("kart",{name:"꾹꾹 카트",icon:"🏎️",desc:"드리프트로 부스트, 아이템 박스로 역전! 3바퀴 카트 레이싱 (탑다운)",min:1,opts:[],
  keys:["🏎️ ↑ 엑셀 · ←→ 핸들 · Space 꾹 = 드리프트 (놓으면 부스트) · ",{k:"grab"}," 아이템"]},{key:"kt",td:true,
  cfg:{spd:.8},
  make(R){return ktMap(R)},arena(){return tdMap()},
  start(){G.kt={lap:{},ix:{},half:{},fin:[],ft:{},box:{},it:{},bn:[],pj:[],hits:[],lt:null,cut:0,nid:1,fx:null}},
  round(){const M=tdMap();if(!M.kt)return;const g=ktGrid(M,Math.max(0,allPeers().indexOf(myPeer)));placeMe({x:g.x,y:g.y});me.ka=g.a;me._ksp=0;me._kvx=me._kvy=0;me._kva=null;me._ki=null;me._kdr=0;me._kbo=me._kst=me._kspn=me._ksm=0;
    me._khit=Date.now();me._klt=Date.now();me._kgp=0;me._kgo=0;me._kfall=0;me._kcam=null;me._kca=null;me._kcp=null;me._kfin=0},
  lock(){return true},
  host(){const s=G.kt,M=tdMap();if(!s||!M.kt||Date.now()<G.st)return;const T=M.kt.T,N=T.N,now=Date.now(),dt=Math.min(.05,lastDt||.016),ps=allPeers();
    for(const p of ps){const f=ffeet(p);if(!f)continue;const prev=s.ix[p],i=ktNear(T,f.x,f.y,prev);s.lap[p]=s.lap[p]||0;
      if(prev!=null){const d=i-prev;if(d<-N/2){if(s.half[p]||s.lap[p]===0){s.lap[p]++;s.half[p]=false}}else if(d>N/2)s.lap[p]--}
      if(i>N*.4&&i<N*.6)s.half[p]=true;s.ix[p]=i;
      if(s.lap[p]>KT.LAPS&&!s.fin.includes(p)){s.fin.push(p);s.ft[p]=now-G.st;s.fx={k:"fin",t:p,n:s.fin.length,at:now};if(s.fin.length===1&&ps.length>1)s.cut=now+KT.CUT}}
    // shells and bombs
    for(let k=s.pj.length-1;k>=0;k--){const q=s.pj[k];q.t+=dt;let dead=q.t>(q.k==="b"?1.4:8);
      if(q.k==="r"){const tg=q.tg&&ffeet(q.tg),qi=ktNear(T,q.x,q.y,q.i);q.i=qi;let tx,ty;if(tg&&Math.hypot(tg.x-q.x,tg.y-q.y)<520){tx=tg.x;ty=tg.y}else{const p2=ktPt(T,qi+14,0);tx=p2.x;ty=p2.y}
        const a=Math.atan2(ty-q.y,tx-q.x),ca=Math.atan2(q.vy,q.vx),na=ca+clamp(ktWrap(a-ca),-6*dt,6*dt);q.vx=Math.cos(na)*900;q.vy=Math.sin(na)*900}
      if(q.k==="b"){const k2=Math.pow(.35,dt);q.vx*=k2;q.vy*=k2}
      q.x+=q.vx*dt;q.y+=q.vy*dt;const qi=ktNear(T,q.x,q.y,q.i);q.i=qi;const lat=ktLat(T,qi,q.x,q.y);
      if(Math.abs(lat)>KT.WALL-20){if(M.kt.tr.fall&&Math.abs(lat)>KT.HW+40)dead=true;else{const sg=Math.sign(lat),nx=-T.TY[qi]*sg,ny=T.TX[qi]*sg,dot=q.vx*nx+q.vy*ny;if(dot>0){q.vx-=2*dot*nx;q.vy-=2*dot*ny;q.b=(q.b||0)+1}if(q.b>6)dead=true}}
      let hit=null;for(const p of ps){if(p===q.o&&q.t<.5)continue;const f=ffeet(p);if(f&&Math.hypot(f.x-q.x,f.y-q.y)<(q.k==="b"?44:34)){hit=p;break}}
      if(q.k==="b"&&(hit||dead)){for(const p of ps){const f=ffeet(p);if(f&&Math.hypot(f.x-q.x,f.y-q.y)<150)s.hits.push({p,at:now,k:"bomb"})}s.fx={k:"boom",x:Math.round(q.x),y:Math.round(q.y),at:now};s.pj.splice(k,1);continue}
      if(hit){s.hits.push({p:hit,at:now,k:q.k});s.pj.splice(k,1);continue}if(dead)s.pj.splice(k,1)}
    s.hits=s.hits.filter(h=>now-h.at<4000).slice(-16);
    if(ps.length&&ps.every(p=>s.fin.includes(p)))return ktOver(s);if(s.cut&&now>=s.cut)return ktOver(s)},
  timeup(){if(G.kt)ktOver(G.kt)},
  on(topic,from,d){const s=G.kt,now=Date.now();if(!s||now<G.st)return;const M=tdMap();
    if(topic==="kbx"){const i=d.i|0;if(now<(s.box[i]||0))return;s.box[i]=now+KT.BOX;if(!s.it[from]){const k=ktRoll(from);s.it[from]={k:k==="mush3"?"mush":k,n:k==="mush3"?3:1,t:now+1100}}}
    if(topic==="kus"){const it=s.it[from];if(!it||now<it.t)return;const a=+d.a||0,x=+d.x||0,y=+d.y||0,c=Math.cos(a),sn=Math.sin(a);
      if(it.k==="ban"){s.bn.push({i:s.nid++,x:Math.round(x-c*48),y:Math.round(y-sn*48),o:from,t:now});if(s.bn.length>24)s.bn.shift()}
      if(it.k==="green")s.pj.push({k:"g",x:x+c*48,y:y+sn*48,vx:c*980,vy:sn*980,o:from,t:0});
      if(it.k==="bomb")s.pj.push({k:"b",x:x+c*48,y:y+sn*48,vx:c*760,vy:sn*760,o:from,t:0});
      if(it.k==="red"){const r=ktRank(),k=r.indexOf(from),tg=k>0?r[k-1]:null;s.pj.push({k:"r",x:x+c*48,y:y+sn*48,vx:c*900,vy:sn*900,o:from,t:0,tg})}
      if(it.k==="light")s.lt={by:from,at:now};
      s.fx={k:"use",t:from,w:it.k,at:now};if(--it.n<=0)delete s.it[from]}
    if(topic==="kbn"){const i=d.i|0;s.bn=s.bn.filter(b=>b.i!==i)}
    if(topic==="ksr"){const v=d.v;if(allPeers().includes(v))s.hits.push({p:v,at:now,k:"star"})}},
  act(){const s=G.kt;if(!s||Date.now()<G.st)return true;const it=s.it[myPeer],pn=performance.now();if(!it||Date.now()<it.t||pn-(me._kus||0)<300)return true;me._kus=pn;
    if(it.k==="mush"){me._kbo=pn+1300;if(typeof sfx==="function")sfx("power",.8)}
    if(it.k==="star"){me._kst=pn+7000;me._kspn=0;me._ksm=0;if(typeof sfx==="function")sfx("power",1)}
    const f=feet(me.x,me.y);toHost("kus",{x:Math.round(f.x),y:Math.round(f.y),a:Math.round((me.ka||0)*1000)/1000});return true},
  btn(){const s=G.kt,it=s&&s.it[myPeer];return it?`${KT_ITEMS[it.k].i} 사용`:"아이템"},
  // the camera turns with the *road* (averaged over the stretch ahead), not with every twitch of the kart, and only slowly:
  // steering, drifting and spin-outs don't swing the screen. C switches to a fixed north-up camera.
  camRot(){if(ktCamFixed)return null;const M=tdMap();if(!M.kt)return null;const T=M.kt.T,pn=performance.now(),dt=Math.min(.05,(pn-(me._kct||pn))/1000);me._kct=pn;const f=feet(me.x,me.y);
    const i=me._ki??ktNear(T,f.x,f.y,null);let sx=0,sy=0;for(let k=-6;k<=40;k+=2){const j=((i+k)%T.N+T.N)%T.N;sx+=T.TX[j];sy+=T.TY[j]}const want=Math.atan2(sy,sx)+Math.PI/2;
    if(me._kca==null)me._kca=want;me._kca+=ktWrap(want-me._kca)*Math.min(1,dt*1.6);
    if(!me._kcp)me._kcp={x:f.x,y:f.y};me._kcp.x+=(f.x-me._kcp.x)*Math.min(1,dt*10);me._kcp.y+=(f.y-me._kcp.y)*Math.min(1,dt*10);return{x:me._kcp.x,y:me._kcp.y-12,a:me._kca,sy:H*.64}},
  cam(dt,M){const f=feet(me.x,me.y),sp=me._ksp||0,tx=f.x+Math.cos(me.ka||0)*sp*.42,ty=f.y+Math.sin(me.ka||0)*sp*.42;if(!me._kcam)me._kcam={x:tx,y:ty};
    const k=Math.min(1,dt*3);me._kcam.x+=(tx-me._kcam.x)*k;me._kcam.y+=(ty-me._kcam.y)*k;return me._kcam},
  tick(dt,now){const s=G.kt,M=tdMap();if(!s||!M.kt)return;ktEvents(s);const pn=performance.now(),T=M.kt.T;
    if(Date.now()<G.st){ // start boost: hit the gas just before "GO"
      if(tdK.up||(BOT&&me._kin&&me._kin.gas>0)){if(!me._kgp)me._kgp=Date.now()}else me._kgp=0;me.vx=me.vy=0;return}
    if(!me._kgo){me._kgo=1;const lead=me._kgp?G.st-me._kgp:-1;if(lead>0&&lead<1000){me._kbo=pn+1100;if(!BOT){popup(feet(me.x,me.y).x,me.y-30,"🚀 스타트 대시!","#ffcf3d");if(typeof sfx==="function")sfx("power",.9)}}
      else if(lead>2200){me._kspn=pn+900;if(!BOT)popup(feet(me.x,me.y).x,me.y-30,"삐끗!","#ff5a6e")}}
    // falling off the rainbow road: back on the track a moment later
    if(me._kfall){me.vx=me.vy=0;if(pn-me._kfall>1000){me._kfall=0;const p=ktPt(T,me._ki||0,0);placeMe({x:p.x-PW/2,y:p.y-PH+8});me.ka=p.a;me._ksp=0;me._kvx=me._kvy=0;me._kva=null;me._kinv=pn+1500}return}
    const st=ktDrive(dt,M,s),f=feet(me.x,me.y);
    if(M.kt.tr.fall&&Math.abs(st.lat)>KT.HW+28&&(me.z||0)<=0){me._kfall=pn;me.fa=Date.now();me._kdr=0;if(!BOT&&typeof sfx==="function")sfx("fall",.7);return}
    // boost pads
    for(const q of M.kt.pads){const d=Math.hypot(f.x-q.x,f.y-q.y);if(d<46&&pn-(me._kpad||0)>700){me._kpad=pn;me._kbo=Math.max(me._kbo||0,pn+900);if(!BOT&&typeof sfx==="function")sfx("power",.6)}}
    // item boxes
    me._kbx=me._kbx||{};for(const q of M.kt.boxes){if(Date.now()<(s.box[q.i]||0))continue;if(Math.hypot(f.x-q.x,f.y-q.y)<46&&pn>(me._kbx[q.i]||0)){me._kbx[q.i]=pn+1500;toHost("kbx",{i:q.i});if(!BOT&&typeof sfx==="function")sfx("coin",.5)}}
    // bananas
    for(const b of s.bn){if(b.o===myPeer&&Date.now()-b.t<700)continue;if(Math.hypot(f.x-b.x,f.y-b.y)<30){toHost("kbn",{i:b.i});if(!st.star)ktSpinMe("🍌 꽈당!");break}}
    // star rams
    if(st.star)for(const p of allPeers()){if(p===myPeer)continue;const g=ffeet(p);if(g&&Math.hypot(g.x-f.x,g.y-f.y)<52&&pn-(me._ksr||0)>500){me._ksr=pn;toHost("ksr",{v:p})}}
    // hits from shells / bombs / stars, and lightning
    for(const h of s.hits)if(h.p===myPeer&&h.at>(me._khit||0)){me._khit=h.at;if(!st.star&&pn>(me._kinv||0))ktSpinMe(h.k==="bomb"?"💣 쾅!":h.k==="star"?"⭐ 퍽!":"🐢 빙글!")}
    if(s.lt&&s.lt.at>(me._klt||0)){me._klt=s.lt.at;if(s.lt.by!==myPeer&&!st.star){me._ksm=pn+3200;ktSpinMe("⚡ 찌릿!",700)}}
    // skid marks, flags for everyone else's screen
    const ch=me._kch||0;me.kf=(st.boost?1:0)|(st.star?2:0)|(st.spin?4:0)|(me._kdr&&ch>.8&&ch<=1.7?8:0)|(me._kdr&&ch>1.7?16:0)|(st.small?32:0)|(me._kdr?64:0);
    if(!BOT&&(me._kdr||Math.abs(me._kslip||0)>110||st.off&&Math.abs(me._ksp)>200)&&Math.random()<.6)ktSkid.push({x:f.x,y:f.y,t:pn,c:st.off?"rgba(80,50,20,.25)":"rgba(20,20,30,.35)"});if(ktSkid.length>500)ktSkid.splice(0,ktSkid.length-500);
    if(s.fin.includes(myPeer)&&!me._kfin){me._kfin=1}},
  drawAs(c,t){const cx=c.gx+PW/2,cy=c.gy+PH-8,hop=c.z||0,kf=c.kf|0,sc=kf&32?.68:1;let a=c.ka||0;if(kf&4)a+=t*14;
    ctx.fillStyle="rgba(0,0,0,.25)";ctx.beginPath();ctx.ellipse(cx,cy+4,34*sc,20*sc,0,0,7);ctx.fill();
    ctx.save();ctx.translate(cx,cy-hop);ctx.rotate(a);ctx.scale(sc,sc);
    if(kf&1){const fl=.7+Math.random()*.5;ctx.fillStyle="#ff7a2a";ctx.beginPath();ctx.moveTo(-30,-10);ctx.lineTo(-30-26*fl,0);ctx.lineTo(-30,10);ctx.fill();ctx.fillStyle="#ffe24a";ctx.beginPath();ctx.moveTo(-30,-5);ctx.lineTo(-30-14*fl,0);ctx.lineTo(-30,5);ctx.fill()}
    ctx.fillStyle="#15151c";for(const [wx,wy] of [[17,-19],[17,19],[-17,-20],[-17,20]])roundRect(ctx,wx-9,wy-5,18,10,4),ctx.fill();
    if(kf&(8|16)){ctx.fillStyle=kf&16?"#ff9a2a":"#5ac8ff";for(const wy of [-20,20])for(let k=0;k<3;k++){ctx.beginPath();ctx.arc(-24-Math.random()*14,wy+(Math.random()-.5)*10,2+Math.random()*3,0,7);ctx.fill()}}
    const col=c.color||"#ff6fb5";ctx.fillStyle="rgba(0,0,0,.35)";roundRect(ctx,-31,-15,62,32,11);ctx.fill();ctx.fillStyle=col;roundRect(ctx,-31,-17,62,32,11);ctx.fill();
    ctx.fillStyle="rgba(255,255,255,.35)";roundRect(ctx,-22,-13,40,6,3);ctx.fill();ctx.fillStyle="#2a2a36";roundRect(ctx,-34,-14,7,28,3);ctx.fill();ctx.fillStyle="#e8e8f0";roundRect(ctx,26,-12,7,22,3);ctx.fill();
    ctx.fillStyle="#ffcf3d";ctx.beginPath();ctx.arc(30,-9,2.5,0,7);ctx.arc(30,7,2.5,0,7);ctx.fill();
    if(kf&2){ctx.strokeStyle=`hsl(${(t*600)%360},100%,60%)`;ctx.lineWidth=4;roundRect(ctx,-34,-20,68,38,13);ctx.stroke()}
    ctx.restore();
    ctx.save();ctx.translate(cx,cy-hop-8*sc);if(tdRotNow)ctx.rotate(tdRotNow.a);if(!c.isMe&&c.name){ctx.textAlign="center";outlined(ctx,c.name,0,-44,"#fff",14,FONT_B,4)}ctx.scale(.56*sc,.56*sc);drawChar(ctx,Object.assign({},c,{x:-PW/2,y:-PH+8,gx:-PW/2,gy:-PH+8,z:0,s:kf&4?"tumble":"ok",name:"",moving:false}),t);ctx.restore();
    if(kf&2){ctx.globalAlpha=.25;ctx.fillStyle=`hsl(${(t*600)%360},100%,60%)`;ctx.beginPath();ctx.arc(cx,cy-12,40,0,7);ctx.fill();ctx.globalAlpha=1}
    return true},
  deco(t){const M=tdMap(),s=G.kt;if(!M.kt)return;const pn=performance.now(),now=Date.now();
    for(const q of ktSkid){const u=(pn-q.t)/6000;if(u>1)continue;ctx.fillStyle=q.c;ctx.globalAlpha=1-u;ctx.fillRect(q.x-3,q.y-3,6,6)}ctx.globalAlpha=1;
    for(const q of M.kt.pads){ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.a);ctx.fillStyle="#2a1a4a";roundRect(ctx,-40,-34,80,68,10);ctx.fill();
      for(let k=0;k<3;k++){const ph=((t*3+k/3)%1);ctx.fillStyle=`rgba(255,${180+ph*70|0},60,${.4+.6*(1-ph)})`;const x=-28+k*20;ctx.beginPath();ctx.moveTo(x,-24);ctx.lineTo(x+16,0);ctx.lineTo(x,24);ctx.lineTo(x+8,0);ctx.closePath();ctx.fill()}ctx.restore()}
    for(const q of M.kt.boxes){if(s&&now<(s.box[q.i]||0))continue;const bob=Math.sin(t*3+q.i)*4;ctx.fillStyle="rgba(0,0,0,.2)";ctx.beginPath();ctx.ellipse(q.x,q.y+12,16,6,0,0,7);ctx.fill();
      ctx.save();ctx.translate(q.x,q.y-10+bob);ctx.rotate(Math.PI/4+t*.8);ctx.fillStyle=`hsl(${(t*120+q.i*30)%360},90%,62%)`;roundRect(ctx,-15,-15,30,30,6);ctx.fill();ctx.strokeStyle="rgba(255,255,255,.85)";ctx.lineWidth=3;ctx.stroke();ctx.restore();
      ctx.textAlign="center";ctx.save();ctx.translate(q.x,q.y-2+bob);if(tdRotNow)ctx.rotate(tdRotNow.a);outlined(ctx,"?",0,7,"#fff",20,FONT_D,4);ctx.restore()}
    if(!s)return;ctx.textAlign="center";ctx.font=`28px ${FONT_D}`;
    for(const b of s.bn){ctx.fillStyle="rgba(0,0,0,.2)";ctx.beginPath();ctx.ellipse(b.x,b.y+8,14,5,0,0,7);ctx.fill();ctx.save();ctx.translate(b.x,b.y);if(tdRotNow)ctx.rotate(tdRotNow.a);ctx.fillText("🍌",0,8);ctx.restore()}
    for(const q of s.pj){ctx.fillStyle="rgba(0,0,0,.25)";ctx.beginPath();ctx.ellipse(q.x,q.y+10,16,6,0,0,7);ctx.fill();
      if(q.k==="b"){ctx.fillStyle="#1a1a26";ctx.beginPath();ctx.arc(q.x,q.y-4,15,0,7);ctx.fill();ctx.fillStyle=Math.floor(t*16)%2?"#ffcf3d":"#ff5a3a";ctx.beginPath();ctx.arc(q.x+10,q.y-18,4,0,7);ctx.fill()}
      else{const c1=q.k==="r"?"#ff3a4a":"#3ac45a";ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(q.x,q.y-4,16,0,7);ctx.fill();ctx.fillStyle=c1;ctx.beginPath();ctx.arc(q.x,q.y-6,13,0,7);ctx.fill();
        ctx.strokeStyle="rgba(255,255,255,.7)";ctx.lineWidth=2;ctx.beginPath();for(let k=0;k<6;k++){const a=k/6*Math.PI*2+t*8;ctx.moveTo(q.x,q.y-6);ctx.lineTo(q.x+Math.cos(a)*12,q.y-6+Math.sin(a)*12)}ctx.stroke()}}
    for(let i=ktFx.length-1;i>=0;i--){const e=ktFx[i],u=(pn-e.t)/600;if(u>1){ktFx.splice(i,1);continue}ctx.fillStyle=`rgba(255,${160+u*90|0},60,${1-u})`;ctx.beginPath();ctx.arc(e.x,e.y,40+u*120,0,7);ctx.fill();
      ctx.strokeStyle=`rgba(255,255,255,${1-u})`;ctx.lineWidth=5;ctx.beginPath();ctx.arc(e.x,e.y,60+u*150,0,7);ctx.stroke()}},
  overlay(){const s=G.kt,M=tdMap();if(!s||!M.kt)return;const T=M.kt.T,now=Date.now(),pn=performance.now(),ps=allPeers(),r=ktRank(),place=r.indexOf(myPeer)+1,lap=clamp(s.lap[myPeer]||1,1,KT.LAPS),fin=s.fin.indexOf(myPeer);
    // place + lap
    ctx.textAlign="left";outlined(ctx,fin>=0?`🏁 ${fin+1}등`:`${place}등`,22,58,place===1||fin===0?"#ffcf3d":"#fff",50,FONT_D,8);outlined(ctx,`/${ps.length}`,22+ctx.measureText(fin>=0?`🏁 ${fin+1}등`:`${place}등`).width+6,58,"#f4eefc",22,FONT_D,5);
    outlined(ctx,`LAP ${lap}/${KT.LAPS}`,24,92,lap===KT.LAPS?"#ff7a8a":"#f4eefc",24,FONT_D,5);outlined(ctx,`${Math.max(0,Math.round(Math.abs(me._ksp||0)/5))} km/h`,24,118,"#b9b2cc",16,FONT_B,4);
    // item slot
    const it=s.it[myPeer],bx=W/2-42,by=14;ctx.fillStyle="rgba(18,13,34,.82)";roundRect(ctx,bx,by,84,84,16);ctx.fill();ctx.strokeStyle=it?"#ffcf3d":"rgba(255,255,255,.3)";ctx.lineWidth=3;roundRect(ctx,bx,by,84,84,16);ctx.stroke();
    ctx.textAlign="center";if(it){const K=Object.keys(KT_ITEMS),ic=now<it.t?KT_ITEMS[K[Math.floor(pn/70)%K.length]].i:KT_ITEMS[it.k].i;ctx.font=`46px ${FONT_D}`;ctx.fillText(ic,W/2,by+60);
      if(now>=it.t){if(it.n>1)outlined(ctx,`x${it.n}`,W/2+30,by+80,"#fff",18,FONT_D,4);outlined(ctx,"E",W/2-32,by+80,"#ffcf3d",16,FONT_D,4)}}
    // minimap
    const mw=230,mh=mw*M.h/M.w,mx=W-mw-18,my=14,ms=mw/M.w;ctx.fillStyle="rgba(18,13,34,.72)";roundRect(ctx,mx-8,my-8,mw+16,mh+16,12);ctx.fill();
    ctx.save();ctx.translate(mx,my);ctx.scale(ms,ms);ctx.lineJoin="round";ctx.strokeStyle="rgba(255,255,255,.85)";ctx.lineWidth=KT.HW*1.6;ctx.stroke(M.kt.path);ctx.strokeStyle="#5a5e6e";ctx.lineWidth=KT.HW*1.1;ctx.stroke(M.kt.path);ctx.restore();
    {const f=feet(me.x,me.y),a=me.ka||0,x=mx+f.x*ms,y=my+f.y*ms;ctx.fillStyle="#ffcf3d";ctx.beginPath();ctx.moveTo(x+Math.cos(a)*14,y+Math.sin(a)*14);ctx.lineTo(x+Math.cos(a+2.5)*8,y+Math.sin(a+2.5)*8);ctx.lineTo(x+Math.cos(a-2.5)*8,y+Math.sin(a-2.5)*8);ctx.closePath();ctx.fill()}
    for(const p of r.slice().reverse()){const f=p===myPeer?feet(me.x,me.y):ffeet(p);if(!f)continue;const mine=p===myPeer;ctx.fillStyle="#000";ctx.beginPath();ctx.arc(mx+f.x*ms,my+f.y*ms,mine?7:5,0,7);ctx.fill();ctx.fillStyle=mine?"#ffcf3d":peerColor(p);ctx.beginPath();ctx.arc(mx+f.x*ms,my+f.y*ms,mine?5.5:3.8,0,7);ctx.fill()}
    // banners
    if(now-G.st<2500&&now>G.st-4000){ctx.textAlign="center";outlined(ctx,M.kt.tr.n,W/2,H/2-210,"#fff",40,FONT_D,8)}
    if(lap===KT.LAPS&&fin<0){if(!me._kfl)me._kfl=pn;if(pn-me._kfl<2200){ctx.textAlign="center";outlined(ctx,"🏁 마지막 바퀴!",W/2,H/2-120,"#ff7a8a",46,FONT_D,8)}}else me._kfl=lap===KT.LAPS?me._kfl:0;
    {const i=me._ki;if(i!=null&&Math.abs(me._ksp||0)>120){const d=Math.cos(me.ka-Math.atan2(T.TY[i],T.TX[i]));if(d<-.3){if(!me._kww)me._kww=pn}else me._kww=0}else me._kww=0;
      if(me._kww&&pn-me._kww>1200&&fin<0){ctx.textAlign="center";outlined(ctx,"↩ 역주행!",W/2,H/2-60,"#ff5a6e",44,FONT_D,8)}}
    const fx2=me._kFin;if(fx2&&pn-fx2.at<3000){ctx.textAlign="center";outlined(ctx,fx2.n===1?"👑 우승!!":`🏁 ${fx2.n}등 완주!`,W/2,H/2-60,"#ffcf3d",62,FONT_D,10)}
    if(s.cut){const l=Math.max(0,s.cut-now);ctx.textAlign="center";outlined(ctx,`⏱ 마감 ${Math.ceil(l/1000)}초`,W/2,124,l<8000&&Math.floor(now/250)%2?"#ff5a6e":"#ffcf3d",24,FONT_D,5)}
    const bn=me._kmsg;if(bn&&pn-bn.at<1400){ctx.textAlign="center";outlined(ctx,bn.txt,W/2,H/2+90,bn.col,34,FONT_D,7)}
    hint(["↑ 엑셀 · ←→ 핸들 · Space 꾹 드리프트 · ",{k:"grab"}," 아이템 · C 카메라"])}});
function ktSpinMe(txt,ms){const pn=performance.now();me._kspn=pn+(ms||1100);me._kdr=0;me._ksp*=.5;me._kvx=(me._kvx||0)*.5;me._kvy=(me._kvy||0)*.5;if(!BOT){const f=feet(me.x,me.y);popup(f.x,f.y-50,txt,"#fff");if(typeof sfx==="function")sfx("stomp",.7)}}
function ktEvents(s){const e=s.fx;if(!e||e.at===me._kfx)return;me._kfx=e.at;if(BOT)return;
  if(e.k==="boom"){ktFx.push({x:e.x,y:e.y,t:performance.now()});if(typeof sfx==="function")sfx("boom",.7)}
  else if(e.k==="fin"){if(e.t===myPeer){me._kFin={n:e.n,at:performance.now()};const f=feet(me.x,me.y);for(let i=0;i<60;i++){const a=Math.random()*Math.PI*2,v=200+Math.random()*500;fx.push({kind:"spark",x:f.x,y:f.y-30,vx:Math.cos(a)*v,vy:Math.sin(a)*v-300,g:600,t:0,life:1.4,color:["#ffcf3d","#ff6fb5","#5ad0ff","#7ad05a","#fff"][i%5]})}if(typeof sfx==="function")sfx("coin",1)}
    else toast(`🏁 ${peerName(e.t)} ${e.n}등 완주!`)}
  else if(e.k==="use"){if(e.w==="light"){me._kmsg={txt:`⚡ ${peerName(e.t)} 번개!`,col:"#ffe24a",at:performance.now()};if(typeof sfx==="function")sfx("power",.8)}
    else if(e.w==="star"&&e.t!==myPeer){if(typeof sfx==="function")sfx("power",.3)}}}
if(typeof HARD_CAP!=="undefined")HARD_CAP.kart=300;
(function(){const g=MODE_GROUPS.find(g=>g[1].includes("maze"));if(g&&!g[1].includes("kart"))g[1].push("kart");if(typeof PARTY_MODES!=="undefined"&&!PARTY_MODES.includes("kart"))PARTY_MODES.push("kart")})();

// ---------- bots: follow the racing line, drift the long bends, use items smartly ----------
if(typeof botAI==="function")botAI("kart",(b,k,dt,now)=>{const s=G.kt,M=tdMap();if(!s||!M.kt){me._kin={gas:0,steer:0,drift:false};return}
  const ai=aiOf(b),T=M.kt.T,N=T.N,f=feet(me.x,me.y),i=me._ki??ktNear(T,f.x,f.y,null),sp=me._ksp||0;
  if(Date.now()<G.st){me._kin={gas:G.st-Date.now()<(500+700*(1-k.s))?1:0,steer:0,drift:false};return}
  if(ai.r!==G.r){ai.r=G.r;ai.lane=(Math.random()-.5)*90;ai.iu=0;ai.pace=.95+Math.random()*.08}
  // rubber band: a little help from behind, a little drag in front
  const r=ktRank(),lead=r[0],prog=p=>(s.lap[p]||0)*N+(s.ix[p]||0),gap=prog(lead)-prog(myPeer);me._krb=(.9+.1*k.s)*(ai.pace||1)*(lead===myPeer?.985:1+clamp(gap/N*.35,0,.08));
  // look ahead along the track; dodge bananas and shells
  const la=9+Math.floor(Math.max(0,sp)/42),j=i+la;let lane=ai.lane;
  for(const bn of s.bn){const d=Math.hypot(bn.x-f.x,bn.y-f.y);if(d<260&&d>20){const bl=ktLat(T,ktNear(T,bn.x,bn.y,i),bn.x,bn.y);if(Math.abs(bl-lane)<55)lane=bl+(bl>0?-80:80)}}
  lane=clamp(lane,-KT.HW+30,KT.HW-30);const tg=ktPt(T,j,lane),want=Math.atan2(tg.y-f.y,tg.x-f.x),d=ktWrap(want-(me.ka||0));
  // how sharp is the bend ahead?
  const a1=Math.atan2(T.TY[((i+6)%N)],T.TX[((i+6)%N)]),a2=Math.atan2(T.TY[((i+34)%N)],T.TX[((i+34)%N)]),bend=ktWrap(a2-a1);
  let drift=!!me._kdr;if(!me._kdr&&Math.abs(bend)>.55&&sp>330&&Math.random()<.4+.5*k.s)drift=true;if(me._kdr&&(Math.abs(bend)<.2||(me._kch||0)>1.75+(1-k.s)*.6))drift=false;
  let steer=clamp(d*2.4,-1,1);if(me._kdr)steer=clamp(d*3,-1,1);
  const lift=!drift&&Math.abs(bend)>.5&&sp>360+Math.random()*40;me._kin={gas:Math.abs(d)>1.4&&sp>260?-.4:lift?(Math.abs(bend)>.9?-.6:0):1,steer,drift:drift&&Math.sign(steer||me._kdr)===(me._kdr||Math.sign(steer))};
  // items
  const it=s.it[myPeer];if(!it||Date.now()<it.t||performance.now()<(ai.iu||0))return;ai.iu=performance.now()+400+Math.random()*900*(1.2-k.s);
  const ahead=r[r.indexOf(myPeer)-1],behind=r[r.indexOf(myPeer)+1],fa=ahead&&ffeet(ahead),fb=behind&&ffeet(behind);
  const aim=p=>{if(!p)return false;const a=Math.atan2(p.y-f.y,p.x-f.x);return Math.abs(ktWrap(a-me.ka))<.25&&Math.hypot(p.x-f.x,p.y-f.y)<700};
  const use=()=>{XT.kart.act()};
  if(it.k==="mush"&&Math.abs(bend)<.3)use();else if(it.k==="star"||it.k==="light"||it.k==="red")use();
  else if(it.k==="green"&&aim(fa))use();else if(it.k==="bomb"&&fa&&Math.hypot(fa.x-f.x,fa.y-f.y)<420)use();
  else if(it.k==="ban"&&fb&&Math.hypot(fb.x-f.x,fb.y-f.y)<300)use();else if(Math.random()<.04)use()});
