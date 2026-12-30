"use strict";
// ---------- 🗺 top-down modes: a 3/4-view engine (8-way moves, hop, walls, darkness) + 숨바꼭질, 범퍼카, 좀비 술래, 땅따먹기 ----------
// A mode opts in with td:true in its hooks plus make(R) (builds the map from the round seed).
// Optional hooks: cfg {spd,slide,r,bump,dcd}, lock(now), speed(), color(peer), under(c), above(c), hidden(c), dark()
XKEYS.push("hd","bp","zb","pn");XTOPICS.push("hcatch","zbite","paint","spot");
Object.assign(XOPT,{ht:60,zt:45,pt2:40});G.opt=Object.assign({},XOPT,G.opt);
const FR=17,TD_GRAV=1500;
function tdOn(){const h=XT[G.m];return !!(h&&h.td&&G.ph!=="free")}
function tdMap(){const h=XT[G.m];const key=G.sd+"/"+G.ms;if(!xtL.M||xtL.Ms!==key){const M=h.make(rng((G.sd||1)*7+11));
  M.plats=M.plats||[];M.walls=M.walls||[];M.rocks=M.rocks||[];M.bush=M.bush||[];M.spawn=M.spawn||(()=>tdSpawn(M));xtL.M=M;xtL.Ms=key}return xtL.M}
const feet=(x,y)=>({x:x+PW/2,y:y+PH-8});
function tdFree(M,x,y,r){
  if(x<r+30||y<r+30||x>M.w-r-30||y>M.h-r-30)return false;
  for(const w of M.walls)if(x>w.x-r&&x<w.x+w.w+r&&y>w.y-r&&y<w.y+w.h+r)return false;
  for(const k of M.rocks)if(Math.hypot(x-k.x,y-k.y)<k.r+r)return false;
  return true}
function tdSpawn(M,R){R=R||Math.random;for(let i=0;i<400;i++){const x=40+R()*(M.w-80),y=40+R()*(M.h-80);if(tdFree(M,x,y,FR+12))return{x:x-PW/2,y:y-PH+8}}return{x:M.w/2-PW/2,y:M.h/2-PH}}

// ---------- input: W/S (↑/↓) walk up and down instead of jumping; a virtual stick on touch screens ----------
const tdK={up:false,down:false};let tdJoy=null,tdWas=false;
addEventListener("keydown",e=>{if(!tdOn()||!entered||keyCapture||isTyping(e.target)||uiModalOpen())return;
  const u=e.code==="KeyW"||e.code==="ArrowUp",d=e.code==="KeyS"||e.code==="ArrowDown";if(!u&&!d)return;
  e.preventDefault();e.stopImmediatePropagation();tdK[u?"up":"down"]=true},true);
addEventListener("keyup",e=>{if(e.code==="KeyW"||e.code==="ArrowUp")tdK.up=false;if(e.code==="KeyS"||e.code==="ArrowDown")tdK.down=false},true);
addEventListener("blur",()=>{tdK.up=tdK.down=false});
document.head.append(el("style",{text:`.tpad .joy{display:none;position:absolute;left:0;bottom:0;width:46%;height:72%;pointer-events:auto;touch-action:none}
.td .tpad .joy{display:block}.td .tpad .lt,.td .tpad .rt{display:none}
.joy i{position:absolute;display:none;border-radius:50%;border:3px solid rgba(0,0,0,.6);pointer-events:none;transform:translate(-50%,-50%)}
.joy .jb{width:calc(var(--b)*1.5);height:calc(var(--b)*1.5);background:rgba(255,255,255,calc(var(--tpo) * .5))}
.joy .jk{width:calc(var(--b)*.62);height:calc(var(--b)*.62);background:rgba(255,207,61,calc(var(--tpo) + .3))}
.joy.on i{display:block}`}));
(function(){const pad=$("tpad");if(!pad)return;const j=el("div",{class:"joy"}),jb=el("i",{class:"jb"}),jk=el("i",{class:"jk"});j.append(jb,jk);pad.prepend(j);
  let id=null,ox=0,oy=0;
  const set=(x,y)=>{const R=j.getBoundingClientRect(),rad=jb.offsetWidth/2||60;let dx=x-ox,dy=y-oy;const l=Math.hypot(dx,dy);if(l>rad){dx*=rad/l;dy*=rad/l}
    jk.style.left=(ox-R.left+dx)+"px";jk.style.top=(oy-R.top+dy)+"px";const m=Math.hypot(dx,dy)/rad;tdJoy=m<.18?{x:0,y:0}:{x:dx/rad,y:dy/rad}};
  j.addEventListener("pointerdown",e=>{e.preventDefault();if(id!==null)return;id=e.pointerId;try{j.setPointerCapture(id)}catch(_){}
    const R=j.getBoundingClientRect();ox=e.clientX;oy=e.clientY;jb.style.left=(ox-R.left)+"px";jb.style.top=(oy-R.top)+"px";j.classList.add("on");set(ox,oy)});
  j.addEventListener("pointermove",e=>{if(e.pointerId===id)set(e.clientX,e.clientY)});
  const end=e=>{if(e.pointerId!==id)return;id=null;tdJoy=null;j.classList.remove("on")};
  j.addEventListener("pointerup",end);j.addEventListener("pointercancel",end)})();
function tdToggle(on){tdWas=on;document.documentElement.classList.toggle("td",on);tdJoy=null;tdK.up=tdK.down=false;keys.left=keys.right=false;
  const gb=document.querySelector("#tpad .gb");if(gb)gb.textContent=on?"대시":"잡기"}

// ---------- movement ----------
function tdCollide(M,R,ghost,bounce){
  let {x:fx,y:fy}=feet(me.x,me.y);
  const hit=(nx,ny)=>{const vn=me.vx*nx+me.vy*ny;if(vn<0){me.vx-=(1+bounce)*vn*nx;me.vy-=(1+bounce)*vn*ny}};
  if(!ghost){
    // a mode can add solids of its own, per player (물풍선: balloons block everyone except whoever is still standing on one)
    const xh=XT[G.m],extra=xh&&xh.solids&&G.ph==="play"?xh.solids(fx,fy,R):null;
    for(const w of extra?M.walls.concat(extra):M.walls){const cx=clamp(fx,w.x,w.x+w.w),cy=clamp(fy,w.y,w.y+w.h);let dx=fx-cx,dy=fy-cy;const d=Math.hypot(dx,dy);if(d>=R)continue;
      if(d<.01){const l=fx-w.x,r=w.x+w.w-fx,t=fy-w.y,b=w.y+w.h-fy,m=Math.min(l,r,t,b);
        if(m===l){fx=w.x-R;hit(-1,0)}else if(m===r){fx=w.x+w.w+R;hit(1,0)}else if(m===t){fy=w.y-R;hit(0,-1)}else{fy=w.y+w.h+R;hit(0,1)}}
      else{dx/=d;dy/=d;fx+=dx*(R-d);fy+=dy*(R-d);hit(dx,dy)}}
    for(const k of M.rocks){let dx=fx-k.x,dy=fy-k.y;const d=Math.hypot(dx,dy)||.01,m=k.r+R;if(d>=m)continue;dx/=d;dy/=d;fx=k.x+dx*m;fy=k.y+dy*m;hit(dx,dy)}
  }
  if(!M.open||ghost){if(fx<R){fx=R;hit(1,0)}if(fx>M.w-R){fx=M.w-R;hit(-1,0)}if(fy<R+8){fy=R+8;hit(0,1)}if(fy>M.h-R){fy=M.h-R;hit(0,-1)}}
  me.x=fx-PW/2;me.y=fy-PH+8;
}
function tdBodies(h,now){ // players don't overlap; bumper cars bounce off each other
  const cfg=h.cfg||{},R=cfg.r||FR;if((me.z||0)>16)return;
  const f=feet(me.x,me.y);
  for(const [p,o] of others){if(peerStale(p)||isOut(p)||isHid(p)||(+o.p.z||0)>16||(h.hidden&&h.hidden({peer:p})))continue;const g=feet(o.dx,o.dy);if(!isFinite(g.x)||!isFinite(g.y))continue;let dx=f.x-g.x,dy=f.y-g.y;const d=Math.hypot(dx,dy);if(d>=R*2+12&&xtL.tc)xtL.tc[p]=0;if(d>=R*2||d<.01)continue;
    dx/=d;dy/=d;const push=(R*2-d)*.5;me.x+=dx*push;me.y+=dy*push;
    if(cfg.bump){ // the faster one (the rammer) decides the hit for both and tells the other: positions on the other screen lag, so it can't judge it itself
      const vo=(+o.p.vx||0)*dx+(+o.p.vy||0)*dy,vm=me.vx*dx+me.vy*dy,c=vo-vm; // closing speed (n points from them to me)
      const tc=xtL.tc||(xtL.tc={});if(c>80&&-vm>=vo&&!tc[p]&&now>(xtL.bc?.[p]||0)){(xtL.bc||(xtL.bc={}))[p]=now+300;tc[p]=1;const J=(.42*Math.min(c,1100)+40)*(cfg.bk||1);
        me.vx+=dx*c*.5;me.vy+=dy*c*.5;send("bump",{t:p,ix:Math.round(-dx*J),iy:Math.round(-dy*J),c:Math.round(c)});
        if(c>380){popup(f.x-dx*R,f.y-dy*R-30,"쾅!","#ffcf3d");if(typeof sfx==="function")sfx("stomp",.6);shakeUntil=Math.max(shakeUntil,now+120)}}}}
}
function tdBumped(d){if(!tdOn()||isOut(myPeer))return;const now=performance.now();if((+d.c||0)>250)hitMark(myPeer,!BOT);
  me.vx=clamp(me.vx+(+d.ix||0),-1300,1300);me.vy=clamp(me.vy+(+d.iy||0),-1300,1300);me.s="tumble";me.until=now+280;me.dashEnd=0;
  if((+d.c||0)>380){popup(me.x+PW/2,me.y-20,"쾅!","#ffcf3d");if(typeof sfx==="function")sfx("stomp",.6);shakeUntil=Math.max(shakeUntil,now+160)}pushPresence(true)}
let tdBound=false;
function tdMove(dt,now,M,h){
  const cfg=h.cfg||{},R=cfg.r||FR,ghost=isOut(myPeer);
  const hid=hiddenIn(myPeer);if(hid>=0){const sp=M.spots[hid];if(sp){me.x=sp.x-PW/2;me.y=sp.y-PH+8}me.vx=me.vy=0;me.z=me.vz=0;me.s="ok";me.onGround=true;return}
  if(me.s==="held"||me.s==="squash")me.s="ok";
  if(me.s==="tumble"&&now>me.until)me.s="ok";
  const locked=frozen()||(!ghost&&h.lock&&h.lock(now));
  let ix=0,iy=0;
  if(me.s==="ok"&&!locked){
    if(tdJoy){ix=tdJoy.x;iy=tdJoy.y}else{ix=(keys.right?1:0)-(keys.left?1:0);iy=(tdK.down?1:0)-(tdK.up?1:0)}
    const l=Math.hypot(ix,iy);if(l>1){ix/=l;iy/=l}
    if(l>.1){me.dir={x:ix/Math.max(l,.01),y:iy/Math.max(l,.01)};if(Math.abs(ix)>.15)me.f=ix>0?1:-1}
  }
  const spd=SPEED*(cfg.spd||.8)*(h.speed?h.speed(now):1);
  const dashing=now<(me.dashEnd||0);
  if(me.s==="tumble"||dashing){const k=Math.pow(dashing?.25:(cfg.slide?.15:.03),dt);me.vx*=k;me.vy*=k}
  else{const a=Math.min(1,dt*(cfg.slide?(ix||iy?3.2:1.8):14));me.vx+=(ix*spd-me.vx)*a;me.vy+=(iy*spd-me.vy)*a}
  if(jumpQueued&&!locked&&!cfg.noJump&&me.s==="ok"&&(me.z||0)<=0){me.vz=430;if(typeof sfx==="function")sfx("jump",.7)}
  me.vz=(me.vz||0)-TD_GRAV*dt;me.z=Math.max(0,(me.z||0)+me.vz*dt);if(me.z<=0)me.vz=0;
  me.x+=me.vx*dt;me.y+=me.vy*dt;
  if(!ghost)tdBodies(h,now);
  tdCollide(M,R,ghost,cfg.slide?.7:0);
  me.onGround=true;me.plat=null;
}
function tdDash(now,h){
  if(me.s!=="ok"||frozen()||isOut(myPeer)||(h.lock&&h.lock(now))||now<(me.dashCd||0))return;
  const cd=h.cfg&&h.cfg.dcd?h.cfg.dcd(now):1400,d=me.dir||{x:me.f||1,y:0},sp=SPEED*(h.cfg&&h.cfg.slide?2.3:2.2);
  me.dashCd=now+cd;me.dashEnd=now+170;me.vx=d.x*sp;me.vy=d.y*sp;me.shoveT=now;
  for(let i=0;i<6;i++)fx.push({kind:"spark",x:me.x+PW/2-d.x*20+(Math.random()-.5)*20,y:me.y+PH-6+(Math.random()-.5)*10,vx:-d.x*120,vy:-d.y*120,g:0,t:0,life:.3,color:"#ffffff"});
  if(typeof sfx==="function")sfx("throw",.6);pushPresence(true)}
function tdShove(now){
  if(me.s!=="ok"||isOut(myPeer)||frozen()||now<(me.shoveCd||0))return;
  me.shoveT=now;me.shoveCd=now+1100;const f=feet(me.x,me.y),d=me.dir||{x:me.f||1,y:0};
  let best=null,bs=-1e9;
  for(const c of targets()){if(c.peer==="__dummy"||isHid(c.peer))continue;const g=feet(c.x,c.y);const dx=g.x-f.x,dy=g.y-f.y,l=Math.hypot(dx,dy);if(l>96)continue;
    const s=(dx*d.x+dy*d.y)/(l||1)-l/96;if(s>bs){bs=s;best={p:c.peer,nx:dx/(l||1),ny:dy/(l||1),l}}}
  shoveAim(96,best?best.nx*best.l:d.x,best?best.ny*best.l:d.y,!!best);if(!best)return;const k=G.m==="bumper"?560:760;
  send("shove",{t:best.p,vx:Math.round(best.nx*k),vy:Math.round(best.ny*k)});hitFx("shove",best.p);if(typeof sfx==="function")sfx("shove",.8)}
const _receiveTD=receive;
receive=function(kind,from,d){if(!tdOn())return _receiveTD(kind,from,d);
  if(kind!=="shove"||isOut(myPeer))return;const now=performance.now();
  me.vx=clamp(+d.vx||0,-1200,1200);me.vy=clamp(+d.vy||0,-1200,1200);me.s="tumble";me.until=now+420;me.dashEnd=0;pushPresence(true)};

// ---------- per frame ----------
function tdCam(dt,M){
  const h=XT[G.m],hc=h&&h.cam&&G.ph==="play"?h.cam(dt,M):null;
  const p=specTarget(),q=(p&&posOf(p))||me,f=hc||feet(q.x,q.y);
  const tx=M.w<=W?(M.w-W)/2:clamp(f.x-W/2,0,M.w-W),ty=M.h<=H?(M.h-H)/2:clamp(f.y-20-H/2,0,M.h-H);
  if(xtL.cam!==G.r||Math.abs(tx-camX)>W||Math.abs(ty-camY)>H){camX=tx;camY=ty;xtL.cam=G.r}
  else{const k=Math.min(1,dt*8);camX+=(tx-camX)*k;camY+=(ty-camY)*k}
}
function tdUpdate(dt,now){
  lastDt=dt;
  if(room&&!tdBound){tdBound=true;room.on("bump",m=>{const d=m.data||{};if(!m.sameTab&&d.t===myPeer)tdBumped(d)})}
  if(G.r!==seenRound){seenRound=G.r;onRound();me.z=me.vz=0;me.dashCd=me.shoveCd=0}
  xtTick(dt);modeEffects();
  const h=XT[G.m],M=tdMap();
  if(entered){
    tdMove(dt,now,M,h);
    jumpQueued=false;
    if(grabQueued){grabQueued=false;tdAct(now,h)}
    if(shoveQueued){shoveQueued=false;tdShove(now)}
    me.holding=null;
    tdButton(M,h);
  }
  tdCam(dt,M);
  hostTick();
  for(const [,o] of others)interp(o);
  stepFx(dt);
  pushPresence(false);
}
const _updateTD=update;
update=function(dt,now){const on=tdOn();if(on!==tdWas)tdToggle(on);if(on)tdUpdate(dt,now);else _updateTD(dt,now)};

// ---------- drawing ----------
// 그림 도우미: 새 그림체의 잉크 선 + 납작한 색. 움직이는 좌표는 패스 문자열에 넣지 않고 tdArt로 옮겨 그린다
const tdSoft=c=>typeof c==="string"&&(c[0]==="#"||c.startsWith("rgb("))?sMix(c,"#fff3e4",.16):c;
function tdArt(x,y,fn,s,sy){ctx.save();ctx.translate(x,y);if(s)ctx.scale(s,sy||s);fn(ctx);ctx.restore()}
function inkC(x,y,r,fill,lw,ry){ctx.beginPath();ctx.ellipse(x,y,r,ry||r,0,0,7);ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=SI;ctx.lineWidth=lw||3;ctx.stroke()}
function inkR(x,y,w,h,r,fill,lw){roundRect(ctx,x,y,w,h,Math.min(r,Math.abs(w)/2,Math.abs(h)/2));ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=SI;ctx.lineWidth=lw||3;ctx.lineJoin="round";ctx.stroke()}
function inkL(col,lw,...pts){ctx.strokeStyle=col;ctx.lineWidth=lw;ctx.lineCap=ctx.lineJoin="round";ctx.beginPath();for(const p of pts){ctx.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1])}ctx.stroke();ctx.lineCap="butt"}
function drawWall(w){if(w.spk){const z=w.z;return oSpr(w.spk,w.x,w.y,[-6,-z-6-(w.up||0),w.w+12,w.h+z+12+(w.up||0)],()=>drawWall(Object.assign({},w,{x:0,y:0,spk:0})))}const z=w.z??30;const sh=w.sk!==undefined?spotShake(w.sk):0;if(sh){ctx.save();ctx.translate(sh,0)}
  const top=tdSoft(w.top||"#8a78a8"),side=tdSoft(w.side||"#4a3a5c");
  if(w.deco||w.low!==undefined){ // a piece of furniture: soft corners, one ink outline, a lit front edge
    inkR(w.x,w.y-z,w.w,w.h+z,7,side,3.4);roundRect(ctx,w.x,w.y-z,w.w,w.h,7);ctx.fillStyle=top;ctx.fill();
    ctx.fillStyle="rgba(255,255,255,.2)";ctx.fillRect(w.x+5,w.y-z+3,w.w-10,3);inkL(SI,2.4,[w.x+2,w.y+w.h-z,w.x+w.w-2,w.y+w.h-z])}
  else{ctx.fillStyle=SI;ctx.fillRect(w.x-2.5,w.y-z-2.5,w.w+5,w.h+z+5);
    ctx.fillStyle=side;ctx.fillRect(w.x,w.y+w.h-z,w.w,z);ctx.fillStyle=top;ctx.fillRect(w.x,w.y-z,w.w,w.h);
    ctx.fillStyle="rgba(255,255,255,.18)";ctx.fillRect(w.x,w.y-z,w.w,3);ctx.fillStyle="rgba(35,34,45,.55)";ctx.fillRect(w.x,w.y+w.h-z,w.w,2.5)}
  if(w.deco)w.deco(w,z);else if(w.low===false&&w.w>30){const fy=w.y+w.h-z;inkR(w.x+6,fy+7,w.w-12,z-15,4,"rgba(255,255,255,.12)",2.2);inkC(w.x+w.w/2,fy+z/2,3,"#ffd35c",2)}
  if(sh)ctx.restore()}
const TREE_D="M-27 -34C-42 -37 -44 -56 -32 -61C-36 -78 -18 -90 -6 -83C4 -95 25 -88 25 -74C41 -72 44 -50 31 -44C30 -31 13 -26 3 -32C-6 -24 -22 -25 -27 -34Z";
function treeArt(g){SP(g,"M-6 -36L-8 0C-3 4 4 4 8 0L6 -36Z","#b98a5c",3.2);SP(g,TREE_D,"#86c47a",3.4);SF(g,"M-25 -62C-28 -75 -13 -84 -4 -76C4 -86 18 -80 18 -71C8 -74 0 -66 -4 -62C-12 -67 -20 -66 -25 -62Z","#a9dc97");SL(g,"M-18 -44C-14 -39 -8 -39 -5 -43M10 -52C14 -47 20 -48 22 -52","#5f9f5e",2.6)}
function drawRock(k){
  if(k.draw)return k.draw(k); // a mode can draw its own solid round things (어둠 탈출: the machines)
  if(k.hub)return; // obby draws its own hub
  if(k.pot||k.bin||k.barrel||k.pod)return drawSpotRock(k);
  if(k.tree){tdArt(k.x,k.y,()=>oSpr("tree",0,0,[-50,-96,100,104],treeArt),k.r/22);return}
  if(k.r>40){inkC(k.x,k.y-4,k.r,"#c9c3d4",4,k.r*.8);inkC(k.x,k.y-8,k.r-9,tdSoft(k.c||"#8fd4ff"),3,(k.r-9)*.76);inkL("rgba(255,255,255,.75)",4,[k.x-k.r*.45,k.y-k.r*.3,k.x-k.r*.12,k.y-k.r*.42]);return} // a fountain
  const c=tdSoft(k.c||"#a59db3");tdArt(k.x,k.y-8,g=>{SP(g,"M-19 6C-22 -2 -17 -12 -9 -14C-2 -18 8 -16 13 -10C20 -6 22 3 18 9C10 17 -12 17 -19 6Z",c,3.2);SF(g,"M-13 -3C-12 -10 -4 -13 4 -11C1 -7 -6 -6 -13 -3Z","rgba(255,255,255,.45)");SL(g,"M6 2L11 6M-6 8L0 10","rgba(35,34,45,.35)",2.2)},k.r/20)}
function drawBush(b,t){const sw=Math.round(Math.sin(t*2+b.x)*2);
  tdArt(b.x+sw,b.y,g=>{SP(g,"M-40 14C-50 4 -44 -14 -31 -16C-30 -34 -14 -44 0 -40C16 -46 32 -34 31 -17C45 -14 50 5 40 14C26 20 -26 20 -40 14Z","#7dbd72",3.4);SF(g,"M-27 -13C-27 -28 -12 -37 -1 -32C8 -37 21 -32 24 -23C12 -26 4 -20 -1 -15C-9 -20 -19 -19 -27 -13Z","#a2d790");SL(g,"M-24 3C-20 8 -14 8 -11 4M8 0C12 6 19 6 22 1","#568f58",2.8)},b.r/40)}
function inBush(M,f){for(const b of M.bush)if(Math.hypot(f.x-b.x,f.y-b.y)<b.r*.8)return true;return false}
// darkness with line-of-sight: rays from the viewer stop at walls (but peek onto the wall face)
const dk=document.createElement("canvas");dk.width=W;dk.height=H;const dkx=dk.getContext("2d");
// cone (optional): {a: facing angle, half: half-width in radians, R: its reach} — a flashlight on top of the small circle R
function tdDark(M,vx,vy,R,alpha,cone){
  const Rg=cone?Math.max(R,cone.R):R,near=M.walls.filter(w=>!w.low&&w.x<vx+Rg&&w.x+w.w>vx-Rg&&w.y<vy+Rg+40&&w.y+w.h>vy-Rg);
  const pts=[],N=220;
  for(let i=0;i<N;i++){const a=i/N*Math.PI*2,dx=Math.cos(a),dy=Math.sin(a);let tm=R;
    if(cone){if(dkx.createConicGradient)tm=cone.R;else{let d=Math.abs(((a-cone.a)%(2*Math.PI)+3*Math.PI)%(2*Math.PI)-Math.PI);if(d<cone.half)tm=R+(cone.R-R)*Math.min(1,(cone.half-d)/(cone.half*.35))}}
    for(const w of near){const ix=1/(dx||1e-9),iy=1/(dy||1e-9);
      const t1=(w.x-vx)*ix,t2=(w.x+w.w-vx)*ix,t3=(w.y-vy)*iy,t4=(w.y+w.h-vy)*iy;
      const tn=Math.max(Math.min(t1,t2),Math.min(t3,t4)),tf=Math.min(Math.max(t1,t2),Math.max(t3,t4));
      if(tf<0||tn>tf||tn<0)continue;const pk=dy<-.3?(w.z??30)+w.h*.6:dy<.3?14:10;if(tn+pk<tm)tm=tn+pk}
    pts.push(vx+dx*tm-camX,vy+dy*tm-camY)}
  dkx.globalCompositeOperation="source-over";dkx.clearRect(0,0,W,H);dkx.fillStyle=`rgba(3,2,10,${alpha})`;dkx.fillRect(0,0,W,H);
  if(cone&&dkx.createConicGradient){tdSoftCone(pts,vx-camX,vy-camY,R,cone,M,vx,vy);return}
  dkx.globalCompositeOperation="destination-out";const sx=vx-camX,sy=vy-camY,g=dkx.createRadialGradient(sx,sy,R*.25,sx,sy,Rg);
  g.addColorStop(0,"rgba(0,0,0,1)");g.addColorStop(.7,"rgba(0,0,0,.92)");g.addColorStop(1,"rgba(0,0,0,0)");dkx.fillStyle=g;
  dkx.beginPath();dkx.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)dkx.lineTo(pts[i],pts[i+1]);dkx.closePath();dkx.fill();
  for(const L of M.lights||[]){const lx=L.x-camX,ly=L.y+30-camY;if(lx<-300||lx>W+300||ly<-300||ly>H+300)continue;
    const lg=dkx.createRadialGradient(lx,ly,10,lx,ly,L.r);lg.addColorStop(0,"rgba(0,0,0,.85)");lg.addColorStop(1,"rgba(0,0,0,0)");dkx.fillStyle=lg;dkx.fillRect(lx-L.r,ly-L.r,L.r*2,L.r*2)}
  dkx.globalCompositeOperation="source-over";ctx.drawImage(dk,0,0,W,H)}
// a flashlight with no hard edges: walls still cut it (pts), but the beam fades out at its sides and its far end
const dk2=document.createElement("canvas");dk2.width=W;dk2.height=H;const dk2x=dk2.getContext("2d");
const dk3=document.createElement("canvas");dk3.width=W;dk3.height=H;const dk3x=dk3.getContext("2d");
function tdSoftCone(pts,sx,sy,R,cone,M,vx,vy){const L=dk3x,P=dk2x,TAU=Math.PI*2,Hh=cone.half*1.7,core=cone.half*.55;
  L.globalCompositeOperation="source-over";L.clearRect(0,0,W,H);
  const cg=L.createConicGradient(cone.a-Hh,sx,sy),f=x=>x/TAU;
  cg.addColorStop(0,"rgba(0,0,0,0)");cg.addColorStop(f(Hh-core)*.5,"rgba(0,0,0,.35)");cg.addColorStop(f(Hh-core),"rgba(0,0,0,1)");cg.addColorStop(f(Hh+core),"rgba(0,0,0,1)");
  cg.addColorStop(f(2*Hh)-f(Hh-core)*.5,"rgba(0,0,0,.35)");cg.addColorStop(f(2*Hh),"rgba(0,0,0,0)");cg.addColorStop(1,"rgba(0,0,0,0)");
  L.fillStyle=cg;L.fillRect(0,0,W,H);
  L.globalCompositeOperation="destination-in";const rg=L.createRadialGradient(sx,sy,0,sx,sy,cone.R);rg.addColorStop(0,"rgba(0,0,0,1)");rg.addColorStop(.55,"rgba(0,0,0,.95)");rg.addColorStop(1,"rgba(0,0,0,0)");
  L.fillStyle=rg;L.fillRect(0,0,W,H);
  L.globalCompositeOperation="lighter";const cr=L.createRadialGradient(sx,sy,0,sx,sy,R*1.35);cr.addColorStop(0,"rgba(0,0,0,1)");cr.addColorStop(.6,"rgba(0,0,0,.9)");cr.addColorStop(1,"rgba(0,0,0,0)");
  L.fillStyle=cr;L.fillRect(sx-R*1.4,sy-R*1.4,R*2.8,R*2.8);
  P.globalCompositeOperation="source-over";P.clearRect(0,0,W,H);P.fillStyle="#000";P.beginPath();P.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)P.lineTo(pts[i],pts[i+1]);P.closePath();P.fill();
  P.globalCompositeOperation="destination-in";P.drawImage(dk3,0,0);
  dkx.globalCompositeOperation="destination-out";dkx.drawImage(dk2,0,0);
  for(const Lt of M.lights||[]){const lx=Lt.x-camX,ly=Lt.y+30-camY;if(lx<-300||lx>W+300||ly<-300||ly>H+300)continue;
    const lg=dkx.createRadialGradient(lx,ly,10,lx,ly,Lt.r);lg.addColorStop(0,"rgba(0,0,0,.85)");lg.addColorStop(1,"rgba(0,0,0,0)");dkx.fillStyle=lg;dkx.fillRect(lx-Lt.r,ly-Lt.r,Lt.r*2,Lt.r*2)}
  dkx.globalCompositeOperation="source-over";ctx.drawImage(dk,0,0,W,H)}
let tdRotNow=null;
function tdRender(t,now){
  ctx.setTransform(RS,0,0,RS,0,0);
  const h=XT[G.m],M=tdMap();
  ctx.save();if(now<shakeUntil)ctx.translate((Math.random()-.5)*10,(Math.random()-.5)*10);
  ctx.fillStyle=M.void||"#120d22";ctx.fillRect(0,0,W,H);
  // a mode can spin the camera (kart racing: the way you're driving is always up)
  const rot=h.camRot&&G.ph==="play"&&entered?h.camRot():null;tdRotNow=rot;
  ctx.save();if(rot){ctx.translate(W/2,rot.sy);ctx.rotate(-rot.a);ctx.translate(-rot.x,-rot.y)}else ctx.translate(-camX,-camY);
  if(M.floor)M.floor(t);
  xtDeco(t);
  const RR=rot?Math.hypot(W,H):0,list=[],vw=rot?rot.x-RR:camX-200,vE=rot?rot.x+RR:camX+W+200,vN=rot?rot.y-RR:camY-200,vS=rot?rot.y+RR:camY+H+260,iAmOut=isOut(myPeer);
  for(const w of M.walls)if(w.x+w.w>vw&&w.x<vE&&w.y+w.h>vN&&w.y<vS)list.push({k:w.y+w.h,w});
  for(const r of M.rocks)if(r.x>vw&&r.x<vE&&r.y>vN&&r.y<vS)list.push({k:r.y,r});
  for(const b of M.bush)if(b.x>vw&&b.x<vE&&b.y>vN&&b.y<vS)list.push({k:b.y+b.r*.3,b});
  const viewer=feet(me.x,me.y);
  const add=(c,peer,gx,gy,z)=>{c.peer=peer;c.gx=gx;c.gy=gy;c.y=gy-z;c.x=gx;c.z=z;c.noSh=true;if(h.color){const k=h.color(peer);if(k)c.color=k}if(h.zom&&h.zom(peer))c.zom=1;
    const f=feet(gx,gy);if(peer!==myPeer&&!iAmOut&&M.bush.length&&inBush(M,f)&&Math.hypot(f.x-viewer.x,f.y-viewer.y)>90){c.hide=1}
    if(h.hidden&&h.hidden(c))c.hide=1;if(isHid(peer))c.hide=1;if(!c.hide)list.push({k:f.y,c})};
  for(const [peer,o] of others){const p=o.p;if(peerStale(peer))continue;if(isOut(peer)&&!iAmOut&&!(Date.now()-(+p.fa||0)<1000))continue;
    add({f:p.f,s:p.s==="held"||p.s==="squash"?"ok":p.s,color:safeColor(p.c),hat:p.hat,eye:p.eye,name:clean(p.n)||"누군가",emo:clean(p.e,30),emoT:+p.et||0,
      moving:Math.hypot(+p.vx||0,+p.vy||0)>30,im:p.im,og:1,fa:+p.fa||0,ka:+p.ka||0,kf:+p.kf||0,sp:shoveAge(o,p),sh2:p.sa!==undefined?[+p.sa||0,+p.sr||50]:null,ghost:isOut(peer),host:peer===hostPeer},peer,o.dx,o.dy,+p.z||0)}
  if(h.crowd)for(const n of h.crowd()){const c={f:n.f,s:"ok",color:n.color||"#c8b8a0",name:"",moving:n.mv,og:1,sp:-1e9,npc:1};c.peer=n.id;c.gx=n.x;c.gy=n.y;c.y=n.y;c.x=n.x;c.z=0;c.noSh=true;list.push({k:n.y+PH-8,c})}
  if(entered)add({f:me.f,s:me.s,color:me.color,hat:me.hat,eye:me.eye,name:me.name,emo:me.emo,emoT:me.emoT,isMe:true,moving:Math.hypot(me.vx,me.vy)>30,og:1,fa:me.fa||0,ka:me.ka||0,kf:me.kf||0,sp:now-(me.shoveT||-1e9),sh2:shoveDraw(),
    shove:now-(me.shoveT||0)<160,ghost:iAmOut,host:isHost&&others.size>0},myPeer,me.x,me.y,me.z||0);
  for(const it of list)if(it.c&&it.c.sp>=0&&it.c.sp<240&&!it.c.npc)for(const o of list)if(o.c&&o!==it&&o.k>=it.k&&Math.hypot(o.c.gx-it.c.gx,o.c.gy-it.c.gy)<100)it.k=o.k+.1; // the puncher in front of whoever is in reach
  list.sort((a,b)=>a.k-b.k);
  spreadLabels(list.filter(it=>it.c).map(it=>it.c));
  for(const it of list){
    if(it.w)drawWall(it.w);else if(it.r)drawRock(it.r);else if(it.b)drawBush(it.b,t);
    else{const c=it.c;
      if(c.fa&&Date.now()-c.fa<1000){tdDrawFall(c,t);continue}
      if(!c.ghost){const s=1-Math.min(.5,c.z/200);ctx.fillStyle="rgba(0,0,0,.3)";ctx.beginPath();ctx.ellipse(c.gx+PW/2,c.gy+PH,PW*.55*s,7*s,0,0,7);ctx.fill()}
      if(h.drawAs&&h.drawAs(c,t))continue;if(h.under&&!c.ghost)h.under(c,t);drawChar(ctx,c,t);if(h.above&&!c.ghost)h.above(c,t)}}
  for(const f of fx)fxDraw(ctx,f,rot?rot.a:0);
  ctx.globalAlpha=1;
  if(M.top)M.top(t);
  spotPrompt(M,t);
  ctx.restore();
  const dark=h.dark&&G.ph==="play"&&entered&&!iAmOut?h.dark():null;
  if(dark){const v=feet(me.x,me.y);tdDark(M,v.x,v.y-14-(me.z||0)*.5,dark.r,dark.a,dark.cone)}
  if(h.post)h.post(t);
  if(entered){drawHud(t);xtOverlay()}
  ctx.restore();
}
// falling into the void (any top-down mode): a little hop of surprise, then spin, shrink and sink with a splash
function tdDrawFall(c,t){const u=clamp((Date.now()-c.fa)/1000,0,1),cx=c.gx+PW/2,cy=c.gy+PH-8,M=tdMap();
  ctx.save();ctx.strokeStyle=`rgba(255,255,255,${.85*(1-u)})`;ctx.lineWidth=4;if(u>.12){const v=(u-.12)/.88;for(const k of [1,.62]){ctx.beginPath();ctx.ellipse(cx,cy+6,14+v*60*k,6+v*22*k,0,0,7);ctx.stroke()}
    ctx.fillStyle=`rgba(255,255,255,${.9*(1-v)})`;for(let i=0;i<7;i++){const a=Math.PI*(1.1+i*.13),r=10+v*48,h=Math.sin(v*Math.PI)*34;ctx.beginPath();ctx.arc(cx+Math.cos(a)*r*1.4,cy+6-h*(.6+.4*Math.sin(i*2.1)),4*(1-v)+1.5,0,7);ctx.fill()}}
  const sc=u<.12?1:Math.max(0,1-(u-.12)/.62),dy=u<.12?-Math.sin(u/.12*Math.PI)*22:(u-.12)*70;
  if(sc>.02){ctx.translate(cx,cy+dy);ctx.rotate((u<.12?0:(u-.12)*9)*((c.f||1)>0?1:-1));ctx.scale(sc,sc);ctx.globalAlpha=Math.min(1,sc*1.6);
    drawChar(ctx,Object.assign({},c,{x:-PW/2,y:-PH+8,gx:-PW/2,gy:-PH+8,z:0,s:"tumble",ghost:false,name:"",emo:"",moving:true}),t)}
  ctx.restore()}
// whoever reports a fall starts the animation (others see it through presence)
const _toHostTD=toHost;toHost=function(topic,data){if(topic==="fall"&&typeof tdOn==="function"&&tdOn())me.fa=Date.now();return _toHostTD(topic,data)};
const _renderTD=render;
render=function(t,now){if(tdOn())tdRender(t,now);else _renderTD(t,now)};

// ---------- shared drawing helpers for the maps ----------
function floorTiles(x0,y0,w,h,s,c1,c2){const xa=Math.max(x0,Math.floor((camX-s)/s)*s),xb=Math.min(x0+w,camX+W+s),ya=Math.max(y0,Math.floor((camY-s)/s)*s),yb=Math.min(y0+h,camY+H+s);
  ctx.fillStyle=c1;ctx.fillRect(x0,y0,w,h);ctx.fillStyle=c2;
  for(let y=ya;y<yb;y+=s)for(let x=xa;x<xb;x+=s)if(((x/s|0)+(y/s|0))%2)ctx.fillRect(x,y,Math.min(s,x0+w-x),Math.min(s,y0+h-y))}
function planks(x0,y0,w,h,c1,c2){ctx.fillStyle=c1;ctx.fillRect(x0,y0,w,h);ctx.fillStyle=c2;const ya=Math.max(y0,camY-40),yb=Math.min(y0+h,camY+H+40);
  for(let y=y0;y<y0+h;y+=28){if(y<ya-28||y>yb)continue;ctx.fillRect(x0,y,w,2);const o=((y-y0)/28|0)%2?60:0;for(let x=x0+o;x<x0+w;x+=120)ctx.fillRect(x,y,2,28)}}
const darker=(hex,k)=>{const n=parseInt(String(hex).slice(1,7),16);if(isNaN(n))return hex;const f=v=>Math.round(v*k);return`rgb(${f(n>>16&255)},${f(n>>8&255)},${f(n&255)})`};


// ================= 🚪 hiding spots (cabinets, plant pots, bins) =================
// A mode opts in with spot:{st(),canHide(p),canSearch(p),found(t,by,now),maxIn}. The host keeps who's inside in st().occ.
function spotSt(){const h=XT[G.m];return h&&h.spot&&G.ph==="play"?h.spot.st():null}
function hiddenIn(p){const s=spotSt();if(!s||!s.occ)return -1;for(const k in s.occ)if(s.occ[k]===p)return +k;return -1}
const isHid=p=>hiddenIn(p)>=0;
function nearSpot(M,f){let best=null,bd=1e9;for(const sp of M.spots||[]){const d=Math.hypot(f.x-sp.ix,f.y-sp.iy);if(d<sp.r&&d<bd){bd=d;best=sp}}return best}
function spotUse(){const h=XT[G.m],s=spotSt();if(!s||isOut(myPeer)||frozen())return null;if(hiddenIn(myPeer)>=0)return"out";
  const sp=nearSpot(tdMap(),feet(me.x,me.y));if(!sp)return null;if(h.spot.canHide(myPeer))return s.occ&&s.occ[sp.k]?null:"in";if(h.spot.canSearch(myPeer))return"search";return null}
function tdAct(now,h){if(h.act&&h.act(now))return;const u=spotUse();
  if(u==="out"){toHost("spot",{k:hiddenIn(myPeer),o:0});return}
  if(u==="in"){toHost("spot",{k:nearSpot(tdMap(),feet(me.x,me.y)).k,o:1});if(typeof sfx==="function")sfx("grab",.5);return}
  if(u==="search"){if(now<(xtL.scd||0))return;xtL.scd=now+1100;toHost("spot",{k:nearSpot(tdMap(),feet(me.x,me.y)).k,o:2});return}
  tdDash(now,h)}
let tdBtnTxt="";
function tdButton(M,h){if(BOT)return;const u=spotUse(),t=(h.btn&&h.btn())||(u==="in"?"숨기":u==="out"?"나오기":u==="search"?"열기":"대시");
  if(t!==tdBtnTxt){tdBtnTxt=t;const gb=document.querySelector("#tpad .gb");if(gb)gb.textContent=t}}
function spotHost(s,sh,from,d){const now=Date.now(),k=d.k|0,sp=(tdMap().spots||[])[k];if(!sp||now<G.st)return;s.occ=s.occ||{};
  if(d.o===0){if(s.occ[k]===from){delete s.occ[k];s.sev={k,at:now,o:0}}return}
  if(d.o===1){if(s.occ[k]||!sh.canHide(from)||Object.values(s.occ).includes(from)||now<((s.hcd||{})[from]||0))return;
    const q=posOf(from);if(q&&Math.hypot(q.x+PW/2-sp.ix,q.y+PH-8-sp.iy)>sp.r+60)return;
    s.occ[k]=from;(s.oin||(s.oin={}))[k]=now;s.sev={k,at:now,o:1};return}
  if(d.o===2){if(!sh.canSearch(from))return;const t=s.occ[k];s.sev={k,at:now,o:2,hit:t?1:0,t:t||null};if(t){delete s.occ[k];sh.found(t,from,now)}}}
function spotHostTick(s,sh){if(!s||!s.occ)return;const ps=allPeers(),now=Date.now();
  for(const k in s.occ){const p=s.occ[k],tooLong=sh.maxIn&&now-((s.oin||{})[k]||now)>sh.maxIn;
    if(!ps.includes(p)||G.out.includes(p)||!sh.canHide(p)||tooLong){delete s.occ[k];if(tooLong){(s.hcd||(s.hcd={}))[p]=now+4000;s.sev={k,at:now,o:3,t:p}}}}}
function spotFx(){const s=spotSt();if(!s||!s.sev||s.sev.at===xtL.sv)return;const e=s.sev;xtL.sv=e.at;const sp=(tdMap().spots||[])[e.k];if(!sp)return;
  (xtL.open||(xtL.open={}))[e.k]=performance.now();
  if(e.o===2){if(e.hit){popup(sp.ix,sp.iy-70,"찾았다!","#ffcf3d");stars(sp.ix,sp.iy-30);if(typeof sfx==="function")sfx("tag")}else{popup(sp.ix,sp.iy-60,"텅~","#a99cc8");if(typeof sfx==="function")sfx("land",.5)}}
  else if(e.o===3&&e.t===myPeer)toast("😵 숨기 시간 초과")}
function spotShake(k){const s=spotSt(),now=performance.now(),op=xtL.open&&now-(xtL.open[k]||-1e9)<350;
  if(op)return Math.sin(now/22)*3;if(s&&s.occ&&s.occ[k]&&s.occ[k]!==myPeer&&((now+k*913)%5200)<260)return Math.sin(now/18)*2;return 0}
const spotOpen=k=>xtL.open&&performance.now()-(xtL.open[k]||-1e9)<700;
function drawSpotRock(k){const sh=spotShake(k.sk),x=k.x+sh,y=k.y,op=spotOpen(k.sk);
  if(k.pot){ // a big potted plant
    const sw=(op?Math.sin(performance.now()/40)*.07:0)+sh*.02;
    tdArt(x,y,g=>{g.save();g.translate(0,-34);g.rotate(sw);
      SP(g,"M-6 2C-32 6 -47 -8 -44 -25C-32 -28 -20 -20 -12 -8C-34 -24 -36 -46 -24 -58C-10 -52 -4 -36 -2 -18C-6 -42 2 -62 16 -66C28 -54 24 -34 10 -16C20 -32 36 -36 47 -28C46 -10 30 4 6 2Z","#79bd78",3.4);
      SL(g,"M-36 -18C-26 -14 -16 -8 -8 -2M-22 -46C-14 -34 -8 -22 -4 -8M15 -54C10 -38 6 -24 2 -10M38 -22C28 -18 18 -10 8 -4","#4f8f5c",2.6);g.restore();
      SP(g,"M-21 -31L-15 1C-8 5 8 5 15 1L21 -31Z","#d98a5f",3.4);SP(g,"M-24 -38C-12 -40 12 -40 24 -38L23 -29C12 -27 -12 -27 -23 -29Z","#e9a478",3.2);SL(g,"M-13 -20L-10 -5","#f3bd98",3.2)},k.r/22);return}
  // a trash bin
  tdArt(x,y,g=>{SP(g,"M-18 -43L-15 2C-8 5 8 5 15 2L18 -43Z","#a9b4c2",3.4);SL(g,"M-8 -34L-7 -5M0 -34L0 -4M8 -34L7 -5","#7d8a9b",3);
    if(op)SP(g,SE(0,-43,18,5),"#3b3848",3);g.save();g.translate(0,op?-64:-43);g.rotate(op?-.5:0);SP(g,"M-6 -6C-6 -12 6 -12 6 -6",0,3);SP(g,"M-22 0C-21 -9 21 -9 22 0C10 3 -10 3 -22 0Z","#c3ccd8",3.4);g.restore()},k.r/18)}
function cabinetDeco(q,z){const op=spotOpen(q.sk),fy=q.y+q.h-z,mid=q.x+q.w/2;
  if(op){inkR(q.x+5,fy+5,q.w-10,z-9,4,"#2b2636",2.6);inkR(q.x-14,fy+4,15,z-7,4,tdSoft(q.top),3);inkR(q.x+q.w-1,fy+4,15,z-7,4,tdSoft(q.top),3);return}
  for(const x of [q.x+5,mid+2]){inkR(x,fy+6,q.w/2-7,z-12,4,"#c9925f",2.6);inkL("rgba(35,34,45,.35)",2,[x+7,fy+14,x+q.w/2-15,fy+14],[x+7,fy+20,x+q.w/2-15,fy+20])}
  inkC(mid-6,fy+z/2+4,3,"#ffd35c",2);inkC(mid+6,fy+z/2+4,3,"#ffd35c",2)}
function spotPrompt(M,t){const u=spotUse();if(!u||G.ph!=="play")return;const f=feet(me.x,me.y);
  let sp=u==="out"?M.spots[hiddenIn(myPeer)]:nearSpot(M,f);if(!sp)return;
  const txt=u==="in"?"숨기":u==="out"?"나오기":"열어보기",kk=keyLabel((KEYS.grab||[])[0]||"KeyE"),y=sp.y+46+Math.sin(t*5)*3;
  ctx.font=`18px ${FONT_B}`;const w=ctx.measureText(txt).width+44;ctx.fillStyle="rgba(18,13,34,.9)";roundRect(ctx,sp.ix-w/2,y-18,w,32,10);ctx.fill();ctx.strokeStyle="#ffcf3d";ctx.lineWidth=2;ctx.stroke();
  ctx.fillStyle="#ffcf3d";roundRect(ctx,sp.ix-w/2+6,y-13,22,22,5);ctx.fill();ctx.fillStyle="#120d22";ctx.textAlign="center";ctx.font=`14px ${FONT_B}`;ctx.fillText(isTouch()?"●":kk.slice(0,2),sp.ix-w/2+17,y+3);
  ctx.textAlign="left";ctx.font=`18px ${FONT_B}`;ctx.fillStyle="#fff";ctx.fillText(txt,sp.ix-w/2+34,y+5)}
function hidingView(){if(hiddenIn(myPeer)<0)return;const s=spotSt(),k=hiddenIn(myPeer);
  ctx.fillStyle="rgba(0,0,0,.35)";ctx.fillRect(0,0,W,H);ctx.textAlign="center";outlined(ctx,"🤫 숨는 중...",W/2,110,"#f4eefc",30,FONT_D,6);
  const sh=XT[G.m].spot;if(sh.maxIn&&s.oin&&s.oin[k]){const f=clamp(1-(Date.now()-s.oin[k])/sh.maxIn,0,1);ctx.fillStyle="#000";roundRect(ctx,W/2-122,126,244,14,7);ctx.fill();ctx.fillStyle=f<.3?"#ff5a6e":"#5ef0c0";roundRect(ctx,W/2-120,128,240*f,10,5);ctx.fill()}}
function addSpots(M){ // keep spots whose front is reachable
  M.spots=(M.spots||[]).filter(sp=>tdFree(M,sp.x,sp.y,FR+2));M.spots.forEach((sp,i)=>{sp.k=i;if(sp.ref)sp.ref.sk=i});return M}

// ---------- house furniture: the colour picks the piece (red sofa, tan table, brown dresser, blue bookshelf, gray stove) ----------
const FURN_ART={
  sofa(q,z){const T=q.y-z,c=tdSoft(q.top),d=sMix(c,"#5a2438",.3),l=sMix(c,"#ffffff",.22),bh=Math.max(16,q.h*.34),n=Math.max(1,Math.round((q.w-28)/48)),cw=(q.w-28)/n;
    inkR(q.x+3,T-9,q.w-6,bh+9,9,d,3);for(let i=0;i<n;i++)inkR(q.x+14+i*cw,T+bh-3,cw,q.h-bh+1,8,l,2.6);for(const x of[q.x-1,q.x+q.w-14])inkR(x,T+3,15,q.h+z-9,7,c,3);
    const px=q.x+14+cw*.5,py=T+bh+3;if(q.w>70)tdArt(px,py,g=>{g.rotate(.2);SP(g,"M-11 -10C-4 -7 4 -7 11 -10C8 -3 8 3 11 10C4 7 -4 7 -11 10C-8 3 -8 -3 -11 -10Z",q.vr%2?"#ffe08a":"#a9dcd0",2.6)})},
  table(q,z){const T=q.y-z,cx=q.x+q.w/2,cy=T+q.h/2;ctx.fillStyle="rgba(35,34,45,.55)";roundRect(ctx,q.x+13,q.y+q.h-z+7,q.w-26,z-8,3);ctx.fill();
    if(q.w>74)inkR(q.x+q.w*.2,T+1.5,q.w*.6,q.h-3,2,["#f6e3c0","#cfe6f2","#f7ccd2"][q.vr%3],2.2);else inkL("rgba(120,80,40,.4)",2.2,[q.x+8,T+q.h*.35,q.x+q.w-8,T+q.h*.35],[q.x+8,T+q.h*.68,q.x+q.w-8,T+q.h*.68]);
    if(q.vr%3===0){inkC(cx,cy,12,"#fffdf8",2.6);inkC(cx,cy,6.5,"#e5e8f0",1.6);if(q.w>90){inkC(cx+27,cy-3,6.5,"#9fd6ff",2.6);inkC(cx+27,cy-3,3.2,"#94623c",1.4)}}
    else if(q.vr%3===1)tdArt(cx,cy,g=>{SP(g,"M0 -9C-6 -13 -14 -12 -19 -10L-19 10C-14 8 -6 8 0 11C6 8 14 8 19 10L19 -10C14 -12 6 -13 0 -9Z","#fffdf8",2.8);SL(g,"M0 -9L0 11M-14 -4L-5 -4M-14 2L-5 2M5 -4L14 -4M5 2L14 2","#a8a2b4",1.8)});
    else tdArt(cx,cy+7,g=>{SL(g,"M0 -12L-6 -27M0 -12L1 -31M0 -12L8 -25","#4f8f5c",2.6);SP(g,SE(-7,-29,5),"#ff9fb4",2.2);SP(g,SE(1,-34,5.4),"#ffd35c",2.2);SP(g,SE(9,-27,4.8),"#d3b4ff",2.2);SP(g,"M-6 -14L6 -14C10 -7 8 1 4 2L-4 2C-8 1 -10 -7 -6 -14Z","#7eaef5",2.8)})},
  dresser(q,z){const T=q.y-z,fy=q.y+q.h-z,n=Math.max(1,Math.round(q.w/64)),cw=(q.w-10)/n,rh=(z-10)/2,c=sMix(tdSoft(q.side),"#ffffff",.2);for(let i=0;i<n;i++)for(let r=0;r<2;r++){const x=q.x+5+i*cw,y=fy+5+r*rh;inkR(x+1.5,y,cw-3,rh-3,4,c,2.4);inkC(x+cw/2,y+rh/2-1.5,2.7,"#ffd35c",1.8)}
    const x=q.x+(q.vr%2?q.w*.32:q.w*.66),y=T+q.h*.62;if(q.vr%3===0)tdArt(x,y,g=>{SP(g,"M-3 0L-2.4 -14L2.4 -14L3 0Z","#c3c7d2",2.4);SP(g,SE(0,0,8,3.6),"#c3c7d2",2.4);SP(g,"M-14 -13L-8 -31L8 -31L14 -13C6 -10 -6 -10 -14 -13Z","#ffe08a",2.8)});
    else if(q.vr%3===1)tdArt(x,y,g=>{SP(g,"M-13 -25L13 -25L13 1L-13 1Z","#ffd35c",2.8);SP(g,"M-8.5 -20.5L8.5 -20.5L8.5 -3.5L-8.5 -3.5Z","#cfe6f2",2);SF(g,SE(0,-10,4.6),"#9ed67f");SF(g,SE(-1.6,-11,1),SI);SF(g,SE(2,-11,1),SI)});
    else tdArt(x,y,g=>{SP(g,SE(0,-12,12,12),"#ff9f8f",2.8);SP(g,SE(0,-12,8,8),"#fffdf8",2);SL(g,"M0 -12L0 -17M0 -12L3.6 -10.4",SI,2);SL(g,"M-7 -1L-9 2M7 -1L9 2",SI,3)});},
  books(q,z){const T=q.y-z,fy=q.y+q.h-z,C=["#ff8073","#ffd35c","#86dcc4","#fff6e6","#b59ae8","#ffa95c"];inkR(q.x+5,fy+5,q.w-10,z-10,3,"#2f3a58",2.6);let x=q.x+9,i=q.vr;while(x<q.x+q.w-16){const w=7+(i*5)%5,h=20+(i*7)%10;if(i%7===5){x+=5;i++;continue}inkR(x,fy+z-7-h,w,h,1.6,C[i%6],2);x+=w+.6;i++}
    let y=T+q.h*.5;const bx=q.x+q.w*(q.vr%2?.34:.6);for(let k=0;k<3;k++)inkR(bx-16+k*2,y-k*7,30-k*4,8,2,C[(q.vr+k*2)%6],2.4)},
  stove(q,z){const T=q.y-z,fy=q.y+q.h-z,n=q.w>=84?2:1,r=Math.min(15,q.h*.3,q.w/n*.3);for(let i=0;i<n;i++){const x=q.x+q.w*(i+.5)/n,y=T+q.h*.52;inkC(x,y,r,"#4a4657",2.6);inkC(x,y,r*.5,(q.vr+i)%2?"#ff8a5c":"#6a657c",2)}
    if(q.w>=84&&q.h>42){const x=q.x+q.w*(q.vr%2?.25:.75),y=T+q.h*.52;tdArt(x,y,g=>{SP(g,"M-15 -14L-13 3C-6 6 6 6 13 3L15 -14Z","#ff8073",2.8);SP(g,SE(0,-14,15,4.6),"#ffb0a4",2.6);SP(g,SE(0,-19,3),"#ffd35c",2);SL(g,"M-15 -9L-20 -10M15 -9L20 -10",SI,3.4)})}
    for(let k=0;k<3;k++)inkC(q.x+q.w/2-14+k*14,fy+8,2.7,"#fffdf8",1.8);inkR(q.x+q.w/2-Math.min(27,q.w*.36),fy+15,Math.min(54,q.w*.72),z-21,4,"#3b3848",2.6);inkL("rgba(255,255,255,.45)",2.4,[q.x+q.w/2-9,fy+z-11,q.x+q.w/2-1,fy+19])}};
const FURN_OF={"#c06070":"sofa","#d0a060":"table","#a0522d":"dresser","#4a6aa0":"books","#808890":"stove"};
function furnish(w){const k=w.low&&w.top!=="#c06070"?"table":FURN_OF[w.top];if(!k)return w;w.vr=Math.abs(Math.round(w.x*7+w.y*13))%30;w.deco=FURN_ART[k];w.up=34;w.spk=`furn${k}|${Math.round(w.w)}|${Math.round(w.h)}|${w.vr}`;return w}

// ================= 🔦 숨바꼭질 =================
const hideT=()=>[45,60,90].includes(G.opt.ht)?G.opt.ht:60,HIDE_LEAD=12000,HIDE_PING=20000,HIDE_SHOW=2600;
function makeHouse(R){
  const C=Math.max(4,Math.round(5.2*mapS())),Rw=Math.max(3,Math.round(3.8*mapS())),cw=540,ch=450,T=24,w=C*cw,h=Rw*ch,walls=[],rocks=[],spots=[],rooms=[];
  const WC={top:"#b8a4d8",side:"#5a4878"};
  const wall=(x,y,ww,hh)=>walls.push(Object.assign({x,y,w:ww,h:hh,z:34},WC));
  wall(0,0,w,T);wall(0,h-T,w,T);wall(0,0,T,h);wall(w-T,0,T,h);
  const seg=(vert,a,b,at)=>{const len=b-a,dw=140,n=R()<.3?2:1;if(R()<.12)return; // sometimes no wall at all
    const doors=[];if(n===1)doors.push(a+60+R()*(len-120-dw));else{doors.push(a+40+R()*(len/2-80-dw));doors.push(a+len/2+40+R()*(len/2-80-dw))}
    let p=a;for(const d of doors){if(d-p>4)vert?wall(at-T/2,p,T,d-p):wall(p,at-T/2,d-p,T);p=d+dw}if(b-p>4)vert?wall(at-T/2,p,T,b-p):wall(p,at-T/2,b-p,T)};
  for(let c=1;c<C;c++)for(let r=0;r<Rw;r++)seg(true,r*ch+(r?T/2:T),(r+1)*ch-(r<Rw-1?T/2:T),c*cw);
  for(let r=1;r<Rw;r++)for(let c=0;c<C;c++)seg(false,c*cw+(c?T/2:T),(c+1)*cw-(c<C-1?T/2:T),r*ch);
  const FL=[["#6a4a30","#5a3c26","p"],["#3a5a7a","#34506e","t"],["#7a6a40","#6a5a34","p"],["#5a3a5a","#4e324e","t"],["#3a6a4a","#335e42","t"],["#704838","#603c2e","p"]];
  const FURN=[["#a0522d","#6a3418",false],["#d0a060","#906a30",true],["#4a6aa0","#2e4a7a",false],["#c06070","#80404a",true],["#808890","#50585e",false]];
  for(let r=0;r<Rw;r++)for(let c=0;c<C;c++){const x0=c*cw,y0=r*ch;rooms.push({x:x0,y:y0,w:cw,h:ch,f:FL[Math.floor(R()*FL.length)]});
    const put=[];
    for(let k=0,n=3+Math.floor(R()*3);k<n;k++)for(let tr=0;tr<30;tr++){const fw=50+R()*110,fh=34+R()*56,fx=x0+56+R()*(cw-112-fw),fy=y0+70+R()*(ch-140-fh);
      if(put.some(q=>fx<q.x+q.w+48&&fx+fw>q.x-48&&fy<q.y+q.h+52&&fy+fh>q.y-52))continue;
      const F=FURN[Math.floor(R()*FURN.length)];const low=F[2];
      walls.push(furnish({x:fx,y:fy,w:fw,h:fh,z:low?16:46,top:F[0],side:F[1],low}));put.push({x:fx,y:fy,w:fw,h:fh});break}
    for(let cn=0,nc=R()<.35?2:1;cn<nc;cn++)for(let tr=0;tr<30;tr++){const fw=78,fh=34,fx=x0+70+R()*(cw-140-fw),fy=y0+90+R()*(ch-200);
      if(put.some(q=>fx<q.x+q.w+60&&fx+fw>q.x-60&&fy<q.y+q.h+90&&fy+fh>q.y-120))continue;
      const cab={x:fx,y:fy,w:fw,h:fh,z:86,top:"#8a5a3a",side:"#a0683e",deco:cabinetDeco};walls.push(cab);spots.push({kind:"cab",x:fx+fw/2,y:fy+fh+26,ix:fx+fw/2,iy:fy+fh+22,r:58,ref:cab});
      put.push({x:fx,y:fy,w:fw,h:fh+50});break}
    for(let k=0,n=1+Math.floor(R()*2.5);k<n;k++)for(let tr=0;tr<20;tr++){const bx=x0+80+R()*(cw-160),by=y0+100+R()*(ch-180);
      if(put.some(q=>bx>q.x-60&&bx<q.x+q.w+60&&by>q.y-60&&by<q.y+q.h+80))continue;const pot={x:bx,y:by,r:22,pot:1};rocks.push(pot);
      spots.push({kind:"pot",x:bx,y:by+44,ix:bx,iy:by+10,r:66,ref:pot});put.push({x:bx-40,y:by-60,w:80,h:120});break}}
  return addSpots({id:"house",w,h,walls,rocks,spots,void:"#0a0716",
    floor(){for(const q of rooms){if(q.x>camX+W||q.x+q.w<camX||q.y>camY+H+60||q.y+q.h<camY-60)continue;
      if(q.f[2]==="p")planks(q.x,q.y,q.w,q.h,q.f[0],q.f[1]);else floorTiles(q.x,q.y,q.w,q.h,45,q.f[0],q.f[1])}}})
}
function hideOver(s,alive,hiders){const ps=allPeers(),sks=s.sk.filter(p=>ps.includes(p)),caught=G.out.filter(p=>hiders.includes(p)).reverse(),won=!alive.length;
  const L=[],sk=sks.map(p=>({n:peerName(p),v:`🔦 술래 · ${s.n[p]|0}명 찾음`})),hid=alive.map(p=>({n:peerName(p),v:"🙈 끝까지 숨음!"})),
    cg=caught.map(p=>({n:peerName(p),v:`${secs((G.ot[p]||0)-HIDE_LEAD)}초 버팀`}));
  if(won)L.push(...sk,...cg);else L.push(...hid,...cg,...sk);
  hostEnd(L,won?"🔦 술래 승리 · 전원 발견":`🙈 숨은 사람 승리! (${alive.length}명)`)}
function hidePinging(s){const e=Date.now()-s.he;return e>0&&e%HIDE_PING<HIDE_SHOW&&e>=HIDE_PING}
addMode("hide",{name:"숨바꼭질",icon:"🔦",desc:"캄캄한 집에서 숨고 찾기 (탑다운)",min:2,elim:true,
  opts:[{k:"ht",label:"찾는 시간",vals:[45,60,90],fmt:v=>v+"초"}],keys:["🔦 WASD 이동 · 숨을 곳 앞에서 ",{k:"grab"}," 숨기 / 열어보기"]},{key:"hd",td:true,
  spot:{st:()=>G.hd,canHide:p=>{const s=G.hd;return!!s&&!s.sk.includes(p)&&!G.out.includes(p)},canSearch:p=>{const s=G.hd;return!!s&&s.sk.includes(p)&&Date.now()>=s.he},
    found(t,by,now){const s=G.hd;if(G.out.includes(t))return;G.out.push(t);G.ot[t]=now-G.st;G.ex={p:t,at:now,k:"fall"};s.n[by]=(s.n[by]|0)+1;s.ev={by,t,at:now}},maxIn:0},
  make:makeHouse,arena(){return tdMap()},
  start(){G.st=Math.min(G.st,Date.now()+300); // no 3-2-1: the seeker's own count is the countdown
    const ps=shuffled(allPeers()),k=ps.length>=6?2:1,he=G.st+HIDE_LEAD;G.hd={sk:ps.slice(0,k),he,end:he+hideT()*1000,n:{},ev:null,occ:{}}},
  host(){const s=G.hd;if(!s||Date.now()<G.st)return;spotHostTick(s,XT.hide.spot);const ps=allPeers(),hiders=ps.filter(p=>!s.sk.includes(p)),alive=hiders.filter(p=>!G.out.includes(p));
    if(!s.sk.some(p=>ps.includes(p))||!alive.length||Date.now()>=s.end)hideOver(s,alive,hiders)},
  on(topic,from,d){const s=G.hd,now=Date.now();if(topic==="spot"&&s)return spotHost(s,XT.hide.spot,from,d);if(topic!=="hcatch"||!s||now<s.he||!s.sk.includes(from))return;const t=String(d.t||"");
    if(s.sk.includes(t)||!allPeers().includes(t)||G.out.includes(t)||isHid(t))return;G.out.push(t);G.ot[t]=now-G.st;G.ex={p:t,at:now,k:"fall"};s.n[from]=(s.n[from]|0)+1;s.ev={by:from,t,at:now}},
  round(){const M=tdMap(),s=G.hd;const sk=s&&s.sk.includes(myPeer);
    placeMe(sk?{x:M.w/2-PW/2,y:M.h/2-PH}:tdSpawn(M))},
  lock(now){const s=G.hd;return s&&s.sk.includes(myPeer)&&Date.now()<s.he},
  speed(){const s=G.hd;return s&&s.sk.includes(myPeer)?1.1:1},
  color(p){return null},
  above(c){const s=G.hd;if(s&&s.sk.includes(c.peer)){ctx.textAlign="center";ctx.font=`26px ${FONT_D}`;ctx.fillText("🔦",c.x+PW/2,c.y-34)}},
  dark(){const s=G.hd;if(!s||!s.sk.includes(myPeer))return null;return{r:250,a:.975}}, // only the seekers play in the dark; hiders see the whole map
  tick(dt,now){const s=G.hd;if(!s)return;spotFx();
    if(s.ev&&s.ev.at!==xtL.ev){xtL.ev=s.ev.at;const q=posOf(s.ev.t);if(q&&!(s.sev&&s.sev.at===s.ev.at))popup(q.x+PW/2,q.y-20,"찾았다!","#ffcf3d");if(typeof sfx==="function")sfx("tag")}
    const pg=hidePinging(s);if(pg&&!xtL.pg&&typeof sfx==="function")sfx("whistle",.5);xtL.pg=pg;
    if(!playing()||!s.sk.includes(myPeer)||Date.now()<s.he||now-xtReq<200)return;const f=feet(me.x,me.y);
    for(const [p,o] of others){if(s.sk.includes(p)||isOut(p)||isHid(p))continue;const g=feet(o.dx,o.dy);if(Math.hypot(f.x-g.x,f.y-g.y)<FR*2+12){xtReq=now;toHost("hcatch",{t:p});break}}},
  post(t){const s=G.hd;if(!s||G.ph!=="play")return;const sk=s.sk.includes(myPeer);
    if(hidePinging(s)&&(sk||isOut(myPeer))){const e=(Date.now()-s.he)%HIDE_PING/HIDE_SHOW;
      for(const p of allPeers()){if(s.sk.includes(p)||isOut(p))continue;const q=posOf(p);if(!q)continue;const x=q.x+PW/2-camX,y=q.y+PH-camY-20;
        ctx.strokeStyle=`rgba(255,207,61,${1-e})`;ctx.lineWidth=5;for(const k of [0,.35]){ctx.beginPath();ctx.arc(x,y,20+(e+k)%1*120,0,7);ctx.stroke()}
        const cx=clamp(x,30,W-30),cy=clamp(y,90,H-60);if(cx!==x||cy!==y){ctx.fillStyle="#ffcf3d";ctx.beginPath();ctx.arc(cx,cy,10,0,7);ctx.fill()}}}},
  overlay(){const s=G.hd;if(!s)return;const now=Date.now(),sk=s.sk.includes(myPeer),ps=allPeers(),left=ps.filter(p=>!s.sk.includes(p)&&!G.out.includes(p)).length;
    if(now<s.he){if(sk){ctx.fillStyle="#05030c";ctx.fillRect(0,0,W,H);ctx.textAlign="center";outlined(ctx,"🙈 눈 감고 기다리는 중...",W/2,H/2-40,"#f4eefc",44,FONT_D,8);
        outlined(ctx,String(secs(s.he-now)),W/2,H/2+60,"#ffcf3d",90,FONT_D,10)}
      else{ctx.textAlign="center";outlined(ctx,`🙈 숨기 ${secs(s.he-now)}`,W/2,52,"#5ef0c0",34,FONT_D,7);hidingView();hint(["숨을 곳(옷장·상자·통...) 앞에서 ",{k:"grab"}," 눌러서 숨기"])}
      return}
    timerText(s.end);ctx.textAlign="left";outlined(ctx,`🙈 남은 사람 ${left}명`,16,36,"#f4eefc",22);
    hidingView();
    if(isOut(myPeer))hint("👻 잡힘 · 관전 중","#a99cc8");
    else if(sk)hint(hidePinging(s)?"📢 소리 발생 · 노란 원":["🔦 몸으로 터치! 옷장·화분은 ",{k:"grab"}," 열어보기"],"#ffcf3d");
    else hint(hidePinging(s)?"📢 위치 노출":`🙈 들키지 마! ${secs(HIDE_PING-((now-s.he)%HIDE_PING))}초 뒤 소리 남`,hidePinging(s)?"#ff5a6e":undefined)}
});

// ================= 🚗 범퍼카 =================
const BC={x:640,y:395};
const bumpR=()=>{const t=(Date.now()-G.st)/1000;return Math.max(150,320-Math.max(0,t-8)*2.4)};
addMode("bumper",{name:"범퍼카",icon:"🚗",desc:"링 밖으로 밀어내기 (탑다운)",min:2,elim:true,opts:[],
  keys:["🚗 미끌미끌 범퍼카 · ",{k:"grab"}," 돌진 · ",{k:"shove"}," 밀치기 · ","Space 점프로 피하기"]},{key:"bp",td:true,
  cfg:{slide:true,spd:.85,r:24,bump:true,dcd:()=>1600},
  make(){return{id:"ring",w:W,h:H,open:true,void:"#0b1030",floor(t){
    ctx.fillStyle="#0b1030";ctx.fillRect(0,0,W,H);ctx.fillStyle="rgba(255,255,255,.5)";for(let i=0;i<60;i++){const x=(i*211)%W,y=(i*97+t*8*(1+i%3))%H;ctx.fillRect(x,y,2,2)}}}},
  arena(){return tdMap()},
  host(){const now=Date.now();if(now<G.st)return;const alive=allPeers().filter(p=>!G.out.includes(p));
    if(G.n0>=2?alive.length<=1:alive.length===0)elimOver(alive,"🚗");else if(now-G.st>tmo("bumper",150)*1000)elimOver(alive,"🚗")},
  round(){const ps=allPeers().sort(),i=Math.max(0,ps.indexOf(myPeer)),a=i/ps.length*Math.PI*2-Math.PI/2;placeMe({x:BC.x+Math.cos(a)*190-PW/2,y:BC.y+Math.sin(a)*190-PH+8});me.dir={x:-Math.cos(a),y:-Math.sin(a)}},
  tick(dt,now){if(!playing()||isOut(myPeer))return;const f=feet(me.x,me.y);
    if(Math.hypot(f.x-BC.x,f.y-BC.y)>bumpR()+6&&(me.z||0)<=0&&now-xtReq>400){xtReq=now;toHost("fall",{});popup(f.x,f.y-40,"으아아~","#6ea8ff");if(typeof sfx==="function")sfx("fall")}},
  deco(t){const r=bumpR(),warn=G.ph==="play"&&r>150&&Date.now()-G.st>8000;
    inkC(BC.x,BC.y+24,r,"#5a4a86",8);inkC(BC.x,BC.y,r,"#8674bb",7);
    ctx.strokeStyle="rgba(255,255,255,.12)";ctx.lineWidth=3;for(let k=60;k<r;k+=60){ctx.beginPath();ctx.arc(BC.x,BC.y,k,0,7);ctx.stroke()}
    ctx.lineWidth=8;ctx.setLineDash([22,16]);ctx.lineDashOffset=-t*40;ctx.strokeStyle=warn&&Math.floor(t*4)%2?"#ff5a6e":"#ffcf3d";ctx.beginPath();ctx.arc(BC.x,BC.y,r-6,0,7);ctx.stroke();ctx.setLineDash([])},
  under(c){const x=c.gx+PW/2,y=c.gy+PH-4-c.z*.0;inkR(x-32,y-28-c.z,64,34,15,sSoft(c.color),3.4);inkR(x-32,y-4-c.z,64,10,5,"#fff6e6",3);inkC(x-21,y-15-c.z,4,"#ffdf7a",2.2);inkC(x+21,y-15-c.z,4,"#ffdf7a",2.2)},
  overlay(){const alive=allPeers().filter(p=>!isOut(p)).length;ctx.textAlign="left";outlined(ctx,`🚗 생존 ${alive}명`,16,36,"#f4eefc",22);
    const e=Date.now()-G.st;if(e>6000&&e<9500){ctx.textAlign="center";outlined(ctx,"⚠ 링 축소",W/2,120,Math.floor(e/200)%2?"#ff5a6e":"#fff",38,FONT_D,7)}
    if(isOut(myPeer))hint("👻 추락 · 관전 중","#a99cc8");else hint(["🚗 ",{k:"grab"}," 돌진해서 쾅! · 링 밖은 낭떠러지"])}
});

// ================= 🧟 좀비 술래 =================
const zT=()=>[45,60,90].includes(G.opt.zt)?G.opt.zt:45,Z_LEAD=3000;
// zombies shamble: slower than people, so running works — corners, numbers and lunges are what catch you
const ZB={SPD:.8,DCD:4000,BT:2000};
const isZ=p=>!!(G.zb&&G.zb.z&&p in G.zb.z);
function makeTown(R){
  const C=Math.max(3,Math.round(4*mapS())),Rw=Math.max(2,Math.round(3*mapS())),cw=520,ch=460,w=C*cw,h=Rw*ch,walls=[],rocks=[],roofs=["#c0504a","#4a7ac0","#c09a4a","#6a5a9a","#4a9a7a"];
  for(let r=0;r<Rw;r++)for(let c=0;c<C;c++){if(R()<.22)continue;const bw=150+R()*170,bh=110+R()*140,x=c*cw+60+R()*(cw-120-bw),y=r*ch+80+R()*(ch-130-bh);
    const roof=roofs[Math.floor(R()*roofs.length)];
    walls.push({x,y,w:bw,h:bh,z:70,top:roof,side:"#d8c8b0",deco(q,z){const fy=q.y+q.h-z;for(let xx=q.x+18;xx<q.x+q.w-6;xx+=22)inkL("rgba(35,34,45,.2)",2.6,[xx,q.y-z+7,xx,fy-6]);
      for(let xx=q.x+18;xx<q.x+q.w-30;xx+=46){inkR(xx,fy+15,24,21,4,"#9fd6ff",2.8);inkL("rgba(255,255,255,.8)",2.6,[xx+6,fy+29,xx+13,fy+21])}inkR(q.x+q.w/2-14,q.y+q.h-36,28,35,5,"#b98a5c",3);inkC(q.x+q.w/2+7,q.y+q.h-17,2.4,"#ffd35c",1.8)}})}
  for(let k=0,nt=Math.round(46*mapS()*mapS());k<nt;k++){for(let tr=0;tr<20;tr++){const x=60+R()*(w-120),y=60+R()*(h-120),tree=R()<.7,r=tree?24:20;
    if(walls.some(q=>x>q.x-r-50&&x<q.x+q.w+r+50&&y>q.y-r-50&&y<q.y+q.h+r+50))continue;if(rocks.some(q=>Math.hypot(q.x-x,q.y-y)<q.r+r+70))continue;
    rocks.push({x,y,r,tree});break}}
  const spots=[];for(const q of walls)for(const side of [-1,1]){if(R()<.35)continue;const bx=side<0?q.x-30:q.x+q.w+30,by=q.y+q.h-20-R()*Math.max(0,q.h-60);
    if(rocks.some(o=>Math.hypot(o.x-bx,o.y-by)<o.r+70))continue;const bin={x:bx,y:by,r:18,bin:1};rocks.push(bin);spots.push({kind:"bin",x:bx,y:by+40,ix:bx,iy:by+12,r:56,ref:bin})}
  return addSpots({id:"town",w,h,walls,rocks,spots,void:"#0a1408",floor(){floorTiles(0,0,w,h,80,"#4a7a3a","#467436");
    ctx.fillStyle="#6a6a6a";for(let c=1;c<C;c++)ctx.fillRect(c*cw-22,0,44,h);for(let r=1;r<Rw;r++)ctx.fillRect(0,r*ch-22,w,44);
    ctx.fillStyle="#e8d880";for(let c=1;c<C;c++)for(let y=0;y<h;y+=60)ctx.fillRect(c*cw-2,y,4,30);for(let r=1;r<Rw;r++)for(let x=0;x<w;x+=60)ctx.fillRect(x,r*ch-2,30,4);
    ctx.strokeStyle="#000";ctx.lineWidth=8;ctx.strokeRect(4,4,w-8,h-8);ctx.strokeStyle="#a08050";ctx.lineWidth=4;ctx.strokeRect(4,4,w-8,h-8)}})
}
function zbOver(s,humans){const ps=allPeers(),zs=ps.filter(p=>p in s.z).sort((a,b)=>(s.z[b]||0)-(s.z[a]||0));
  const L=humans.map(p=>({n:peerName(p),v:"🏃 끝까지 생존!"})).concat(zs.map(p=>({n:peerName(p),v:s.z0.includes(p)?"🧟 최초 좀비":`🧟 ${secs(s.z[p])}초 버팀`})));
  hostEnd(L,humans.length?`🏃 생존자 승리! (${humans.length}명)`:`🧟 좀비 승리! 마지막 생존: ${peerName(zs[0])}`)}
addMode("zombie",{name:"좀비 술래",icon:"🧟",desc:"좀비 감염 · 끝까지 생존 (탑다운)",min:2,
  opts:[{k:"zt",label:"시간",vals:[45,60,90],fmt:v=>v+"초"}],keys:["🧟 WASD 이동 · ",{k:"grab"}," 대시 · 숨을 곳에 숨기(8초) · ",{k:"shove"}," 밀치기"]},{key:"zb",td:true,
  spot:{st:()=>G.zb,canHide:p=>!!G.zb&&!isZ(p),canSearch:p=>!!G.zb&&isZ(p)&&Date.now()>=G.st+Z_LEAD,
    found(t,by,now){const s=G.zb;if(t in s.z)return;s.z[t]=now-G.st;s.bt[t]=now+1500;s.ev={by,t,at:now}},maxIn:8000},
  cfg:{dcd:()=>isZ(myPeer)?ZB.DCD:1500},
  make:makeTown,arena(){return tdMap()},
  start(){G.st=Math.min(G.st,Date.now()+300);
    const ps=shuffled(allPeers()),k=ps.length>=7?2:1,z={};ps.slice(0,k).forEach(p=>z[p]=0);G.zb={z,z0:ps.slice(0,k),bt:{},end:G.st+zT()*1000,ev:null,occ:{}}},
  host(){const s=G.zb;if(!s||Date.now()<G.st)return;spotHostTick(s,XT.zombie.spot);const ps=allPeers();
    if(!ps.some(p=>p in s.z)){const pick=ps[Math.floor(Math.random()*ps.length)];if(pick){s.z[pick]=Date.now()-G.st;s.z0.push(pick)}}
    const humans=ps.filter(p=>!(p in s.z));if(!humans.length||Date.now()>=s.end)zbOver(s,humans)},
  on(topic,from,d){const s=G.zb,now=Date.now();if(topic==="spot"&&s)return spotHost(s,XT.zombie.spot,from,d);if(topic!=="zbite"||!s||now<G.st+Z_LEAD||!(from in s.z))return;const t=String(d.t||"");
    if(t in s.z||!allPeers().includes(t)||now<(s.bt[from]||0)||isHid(t))return;s.z[t]=now-G.st;s.bt[t]=now+ZB.BT;s.bt[from]=now+ZB.BT*.6;s.ev={by:from,t,at:now}},
  round(){const M=tdMap();placeMe(tdSpawn(M))},
  lock(){const s=G.zb;if(!s||!isZ(myPeer))return false;const now=Date.now();return(s.z0.includes(myPeer)&&now<G.st+Z_LEAD)||now<(s.bt[myPeer]||0)},
  speed(){return isZ(myPeer)?ZB.SPD:1},
  color(p){return isZ(p)?"#93c47d":null},
  zom(p){return isZ(p)},
  // a couple of flies buzzing around a zombie's head
  above(c,t){if(!isZ(c.peer))return;const x=c.gx+PW/2,y=c.y-6,sd=(c.peer||"").length;for(let i=0;i<2;i++){const a=t*(5+i*1.7)+sd+i*2.4,fx=x+Math.cos(a)*(16+i*4),fy=y+Math.sin(a*1.3)*6-4;
      ctx.fillStyle="rgba(255,255,255,.85)";const wf=Math.sin(t*60+i)*1.5;ctx.beginPath();ctx.ellipse(fx-2,fy-2-wf*.3,2.2,1.2+Math.abs(wf)*.4,-.5,0,7);ctx.ellipse(fx+2,fy-2-wf*.3,2.2,1.2+Math.abs(wf)*.4,.5,0,7);ctx.fill();
      ctx.fillStyle=SI;ctx.beginPath();ctx.arc(fx,fy,1.8,0,7);ctx.fill()}},
  dark(){return{r:isHid(myPeer)?120:isZ(myPeer)?340:310,a:.985}},
  tick(dt,now){const s=G.zb;if(!s)return;spotFx();
    if(s.ev&&s.ev.at!==xtL.ev){xtL.ev=s.ev.at;const q=posOf(s.ev.t);if(q){popup(q.x+PW/2,q.y-20,"으적!","#7cc860");stars(q.x+PW/2,q.y+20)}
      if(s.ev.t===myPeer)toast("🧟 감염 · 좀비 전환");if(typeof sfx==="function")sfx("tag")}
    if(!playing()||!isZ(myPeer)||Date.now()<G.st+Z_LEAD||Date.now()<(s.bt[myPeer]||0)||now-xtReq<200)return;const f=feet(me.x,me.y);
    for(const [p,o] of others){if(isZ(p)||isHid(p))continue;const g=feet(o.dx,o.dy);if(Math.hypot(f.x-g.x,f.y-g.y)<FR*2+12){xtReq=now;toHost("zbite",{t:p});break}}},
  overlay(){const s=G.zb;if(!s)return;const ps=allPeers(),hu=ps.filter(p=>!isZ(p)).length,now=Date.now();timerText(s.end);
    ctx.textAlign="left";outlined(ctx,`🏃 사람 ${hu}명 · 🧟 좀비 ${ps.length-hu}명`,16,36,"#f4eefc",22);hidingView();
    if(isZ(myPeer)){if(s.z0.includes(myPeer)&&now<G.st+Z_LEAD){ctx.textAlign="center";outlined(ctx,`🧟 ${secs(G.st+Z_LEAD-now)}초 뒤 출발`,W/2,110,"#7cc860",40,FONT_D,8)}
      hint(["🧟 몸으로 감염 · 숨을 곳은 ",{k:"grab"}," 열어보기"],"#7cc860")}
    else hint(["🏃 좀비 회피 · ",{k:"grab"}," 대시 · 숨을 곳에 숨기(8초)"])}
});

// ================= 🎨 땅따먹기 =================
const PT=40,PC=W/PT|0,PR2=17,PY=40,pT=()=>[30,40,60].includes(G.opt.pt2)?G.opt.pt2:40;
const PN_ITEM={bomb:"💥",roll:"🖌",fast:"⚡",ice:"🧊"};
function pnBombs(){if(xtL.pb&&xtL.pbd===G.sd)return xtL.pb;const R=rng((G.sd||1)*31+7),L=[];for(let k=0;k<30;k++){const u=R();L.push({k,t:3+k*2.2,x:100+R()*(W-200),y:PY+80+R()*(H-PY-160),ty:u<.4?"bomb":u<.65?"roll":u<.85?"fast":"ice"})}xtL.pb=L;xtL.pbd=G.sd;return L}
function pnPaint(s,ch,ids){const a=s.s.split("");for(const i of ids)if(i>=0&&i<a.length)a[i]=ch;s.s=a.join("")}
const pnCh=p=>{const s=G.pn;const i=s?s.pl.indexOf(p):-1;return i<0?null:String.fromCharCode(65+i)};
function pnCount(s){const c={};for(const ch of s.s)if(ch!==".")c[ch]=(c[ch]|0)+1;const sc={};s.pl.forEach((p,i)=>sc[p]=c[String.fromCharCode(65+i)]|0);return sc}
addMode("paint",{name:"땅따먹기",icon:"🎨",desc:"바닥 색칠 · 넓은 쪽 승리 (탑다운)",min:1,
  opts:[{k:"pt2",label:"시간",vals:[30,40,60],fmt:v=>v+"초"}],keys:["🎨 칠하기 · ",{k:"grab"}," 대시 · 아이템: 💥폭탄 🖌롤러 ⚡번개 🧊얼음"]},{key:"pn",td:true,
  make(){return{id:"paint",w:W,h:H,void:"#1a1430",floor(){floorTiles(0,PY,W,H-PY,PT,"#4a3e66","#44395e");ctx.fillStyle="#2a2040";ctx.fillRect(0,0,W,PY)}}},
  arena(){return tdMap()},
  start(){G.pn={s:".".repeat(PC*PR2),pl:allPeers(),bt:[],end:G.st+pT()*1000,ev:null,rl:{},fs:{},fz:null}},
  host(){const s=G.pn;if(!s||Date.now()<G.st)return;if(Date.now()>=s.end){const sc=pnCount(s),ids=allPeers().sort((a,b)=>(sc[b]|0)-(sc[a]|0)),N=PC*PR2;
    hostEnd(ids.map(p=>({n:peerName(p),v:`${sc[p]|0}칸 (${Math.round((sc[p]|0)/N*100)}%)`})),`🎨 ${peerName(ids[0])} 승리!`)}},
  on(topic,from,d){const s=G.pn,now=Date.now();if(topic!=="paint"||!s||now<G.st||now>=s.end)return;
    if(!s.pl.includes(from)){if(s.pl.length>=58)return;s.pl.push(from)}const ch=pnCh(from);
    if(Array.isArray(d.i))pnPaint(s,ch,d.i.slice(0,40).map(v=>v|0));
    if(d.b!==undefined){const b=pnBombs()[d.b|0],e=(now-G.st)/1000;if(!b||s.bt.includes(b.k)||e<b.t||e>b.t+12)return;s.bt.push(b.k);
      if(b.ty==="bomb"){const c0=Math.floor(b.x/PT),r0=Math.floor((b.y-PY)/PT),ids=[];for(let r=r0-3;r<=r0+3;r++)for(let c=c0-3;c<=c0+3;c++)if(c>=0&&c<PC&&r>=0&&r<PR2&&(c-c0)**2+(r-r0)**2<=10)ids.push(r*PC+c);pnPaint(s,ch,ids)}
      else if(b.ty==="roll")s.rl[from]=now+6000;else if(b.ty==="fast")s.fs[from]=now+5000;else if(b.ty==="ice")s.fz={by:from,until:now+2200};
      s.ev={k:b.k,by:from,at:now}}},
  speed(){const s=G.pn;return s&&Date.now()<(s.fs[myPeer]||0)?1.5:1},
  lock(){const s=G.pn;return!!(s&&s.fz&&s.fz.by!==myPeer&&Date.now()<s.fz.until)},
  round(){const ps=allPeers().sort(),i=Math.max(0,ps.indexOf(myPeer)),a=i/Math.max(1,ps.length)*Math.PI*2;placeMe({x:W/2+Math.cos(a)*420-PW/2,y:(PY+H)/2+Math.sin(a)*220-PH+8});xtL.pd={};xtL.q=[];xtL.qt=0;xtL.bq={}},
  tick(dt,now){const s=G.pn;if(!s)return;
    if(s.ev&&s.ev.at!==xtL.ev){xtL.ev=s.ev.at;const b=pnBombs()[s.ev.k];if(b){if(b.ty==="bomb"){boom(b.x,b.y);if(typeof sfx==="function")sfx("boom",.6)}else{const q=posOf(s.ev.by);if(q)popup(q.x+PW/2,q.y-30,{roll:"🖌 롤러!",fast:"⚡ 번개!",ice:"🧊 다 얼어라!"}[b.ty],"#ffcf3d");if(typeof sfx==="function")sfx(b.ty==="ice"?"wrong":"power",.5)}}}
    if(!playing()||Date.now()>=s.end)return;const f=feet(me.x,me.y),mine=pnCh(myPeer),c=Math.floor(f.x/PT),r=Math.floor((f.y-PY)/PT);
    const rad=Date.now()<(s.rl[myPeer]||0)?1:0;if((me.z||0)<6)for(let dr=-rad;dr<=rad;dr++)for(let dc=-rad;dc<=rad;dc++){const cc=c+dc,rr=r+dr;if(cc<0||cc>=PC||rr<0||rr>=PR2)continue;const i=rr*PC+cc;if(s.s[i]!==mine&&!(now-(xtL.pd[i]||0)<700)){xtL.pd[i]=now;xtL.q.push(i)}}
    if(xtL.q.length&&now-xtL.qt>100){xtL.qt=now;toHost("paint",{i:xtL.q.splice(0,40)})}
    const e=(Date.now()-G.st)/1000;for(const b of pnBombs()){if(e<b.t||e>b.t+12||s.bt.includes(b.k))continue;
      if(Math.hypot(f.x-b.x,f.y-b.y)<46&&now-(xtL.bq[b.k]||0)>400){xtL.bq[b.k]=now;toHost("paint",{b:b.k})}}},
  deco(t){const s=G.pn;if(!s)return;const now=performance.now(),mine=pnCh(myPeer),cols={};s.pl.forEach((p,i)=>cols[String.fromCharCode(65+i)]=peerColor(p));
    for(let i=0;i<s.s.length;i++){let ch=s.s[i];if(xtL.pd&&ch!==mine&&now-(xtL.pd[i]||0)<1200)ch=mine||"me";if(ch===".")continue;
      const x=(i%PC)*PT,y=PY+(i/PC|0)*PT;ctx.fillStyle=ch==="me"?me.color:cols[ch]||"#888";ctx.fillRect(x,y,PT,PT);ctx.fillStyle="rgba(0,0,0,.22)";ctx.fillRect(x,y+PT-5,PT,5);ctx.fillRect(x+PT-3,y,3,PT);
      ctx.fillStyle="rgba(255,255,255,.22)";ctx.fillRect(x+3,y+3,PT-9,5)}
    if(G.ph!=="play")return;const e=(Date.now()-G.st)/1000;
    for(const b of pnBombs()){if(e<b.t-1||e>b.t+12||s.bt.includes(b.k))continue;const up=e<b.t,y=b.y-14+Math.sin(t*5+b.k)*4;
      ctx.globalAlpha=up?.4:1;ctx.fillStyle="rgba(0,0,0,.3)";ctx.beginPath();ctx.ellipse(b.x,b.y+6,22,7,0,0,7);ctx.fill();
      const hue=Math.round((t*120+b.k*50)%360/10)*10;inkC(b.x,y,20,`hsl(${hue},80%,76%)`,3.4);inkL("rgba(255,255,255,.85)",3.4,[b.x-12,y-5,b.x-7,y-12]);
      ctx.textAlign="center";ctx.font=`20px ${FONT_D}`;ctx.fillStyle="#fff";ctx.fillText(PN_ITEM[b.ty]||"💥",b.x,y+7);ctx.globalAlpha=1;
      if(e>b.t+9&&Math.floor(t*6)%2){ctx.strokeStyle="#fff";ctx.lineWidth=2;ctx.beginPath();ctx.arc(b.x,y,26,0,7);ctx.stroke()}}},
  overlay(){const s=G.pn;if(!s)return;timerText(s.end);board(pnCount(s),v=>v+"칸",PY+40);const now=Date.now();
    if(s.fz&&now<s.fz.until&&s.fz.by!==myPeer){ctx.fillStyle="rgba(150,210,255,.25)";ctx.fillRect(0,0,W,H);ctx.textAlign="center";outlined(ctx,`🧊 ${peerName(s.fz.by)}가 얼렸다!`,W/2,H/2-60,"#bfeaff",40,FONT_D,8)}
    const fx=[];if(now<(s.rl[myPeer]||0))fx.push(`🖌 롤러 ${secs(s.rl[myPeer]-now)}`);if(now<(s.fs[myPeer]||0))fx.push(`⚡ 번개 ${secs(s.fs[myPeer]-now)}`);
    if(fx.length){ctx.textAlign="center";outlined(ctx,fx.join("  "),W/2,80,"#ffcf3d",24,FONT_D,5)}
    hint(["🎨 칠하기 · ",{k:"shove"}," 밀치기 · 💥큰 폭발 🖌넓게 칠하기 ⚡빨라짐 🧊남들 얼리기"])}
});

// ---------- menu, party pool, music ----------
MODE_GROUPS.splice(3,0,["🗺 탑다운",["hide","bumper","zombie","paint"]]);
PARTY_MODES.push("bumper","zombie","paint","hide");
if(typeof TRACKS!=="undefined"){TRACKS.hide=TRACKS.hide||TRACKS.map_castle;TRACKS.bumper=TRACKS.bumper||TRACKS.sumo;TRACKS.zombie=TRACKS.zombie||TRACKS.tag;TRACKS.paint=TRACKS.paint||TRACKS.gems}
