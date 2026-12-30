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
function drawWall(w){const z=w.z??30;const sh=w.sk!==undefined?spotShake(w.sk):0;if(sh){ctx.save();ctx.translate(sh,0)}
  ctx.fillStyle="#000";ctx.fillRect(w.x-2,w.y-z-2,w.w+4,w.h+z+4);
  ctx.fillStyle=w.side||"#4a3a5c";ctx.fillRect(w.x,w.y+w.h-z,w.w,z);
  ctx.fillStyle=w.top||"#8a78a8";ctx.fillRect(w.x,w.y-z,w.w,w.h);
  if(w.deco)w.deco(w,z);if(sh)ctx.restore()}
function drawRock(k){
  if(k.draw)return k.draw(k); // a mode can draw its own solid round things (어둠 탈출: the machines)
  if(k.pot||k.bin||k.barrel||k.pod)return drawSpotRock(k);
  if(k.tree){ctx.fillStyle="#000";ctx.fillRect(k.x-7,k.y-26,14,30);ctx.fillStyle="#6a4422";ctx.fillRect(k.x-5,k.y-24,10,26);
    for(const [dx,dy,r,c] of [[0,-58,k.r+12,"#2d7a3a"],[-12,-48,k.r,"#38904a"],[12,-46,k.r-2,"#38904a"],[-4,-66,k.r-6,"#4aa85a"]]){ctx.fillStyle="#000";ctx.beginPath();ctx.arc(k.x+dx,k.y+dy,r+3,0,7);ctx.fill();ctx.fillStyle=c;ctx.beginPath();ctx.arc(k.x+dx,k.y+dy,r,0,7);ctx.fill()}return}
  ctx.fillStyle="#000";ctx.beginPath();ctx.ellipse(k.x,k.y-8,k.r+3,k.r*.8+3,0,0,7);ctx.fill();
  ctx.fillStyle=k.c||"#8a8296";ctx.beginPath();ctx.ellipse(k.x,k.y-8,k.r,k.r*.8,0,0,7);ctx.fill();
  ctx.fillStyle="rgba(255,255,255,.25)";ctx.beginPath();ctx.ellipse(k.x-k.r*.3,k.y-8-k.r*.3,k.r*.35,k.r*.22,0,0,7);ctx.fill()}
function drawBush(b,t){const sw=Math.sin(t*2+b.x)*2;
  for(const [dx,dy,r,c] of [[0,-14,b.r*.85,"#1f6a34"],[-b.r*.5,-6,b.r*.6,"#2a8040"],[b.r*.5,-6,b.r*.6,"#2a8040"],[0,-26,b.r*.55,"#36994c"]]){
    ctx.fillStyle="#000";ctx.beginPath();ctx.arc(b.x+dx+sw,b.y+dy,r+3,0,7);ctx.fill();ctx.fillStyle=c;ctx.beginPath();ctx.arc(b.x+dx+sw,b.y+dy,r,0,7);ctx.fill()}}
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
  list.sort((a,b)=>a.k-b.k);
  spreadLabels(list.filter(it=>it.c).map(it=>it.c));
  for(const it of list){
    if(it.w)drawWall(it.w);else if(it.r)drawRock(it.r);else if(it.b)drawBush(it.b,t);
    else{const c=it.c;
      if(c.fa&&Date.now()-c.fa<1000){tdDrawFall(c,t);continue}
      if(!c.ghost){const s=1-Math.min(.5,c.z/200);ctx.fillStyle="rgba(0,0,0,.3)";ctx.beginPath();ctx.ellipse(c.gx+PW/2,c.gy+PH,PW*.55*s,7*s,0,0,7);ctx.fill()}
      if(h.drawAs&&h.drawAs(c,t))continue;if(h.under&&!c.ghost)h.under(c,t);drawChar(ctx,c,t);if(h.above&&!c.ghost)h.above(c,t)}}
  for(const f of fx){ctx.globalAlpha=Math.max(0,1-f.t/f.life);if(f.kind==="text"){ctx.textAlign="center";if(rot){ctx.save();ctx.translate(f.x,f.y);ctx.rotate(rot.a);outlined(ctx,f.text,0,0,f.color,28,FONT_D,5);ctx.restore()}else outlined(ctx,f.text,f.x,f.y,f.color,28,FONT_D,5)}else{ctx.fillStyle=f.color;ctx.fillRect(f.x-3,f.y-3,6,6)}}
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
    ctx.fillStyle="#000";ctx.beginPath();ctx.moveTo(x-k.r-3,y-34);ctx.lineTo(x+k.r+3,y-34);ctx.lineTo(x+k.r*.7+3,y+3);ctx.lineTo(x-k.r*.7-3,y+3);ctx.fill();
    ctx.fillStyle="#c0603a";ctx.beginPath();ctx.moveTo(x-k.r,y-32);ctx.lineTo(x+k.r,y-32);ctx.lineTo(x+k.r*.7,y);ctx.lineTo(x-k.r*.7,y);ctx.fill();
    ctx.fillStyle="#a04a2a";ctx.fillRect(x-k.r-2,y-36,k.r*2+4,8);ctx.fillStyle="rgba(255,255,255,.18)";ctx.fillRect(x-k.r*.6,y-26,5,20);
    const sw=(op?Math.sin(performance.now()/40)*6:0)+sh*2;
    for(const [dx,dy,r,c] of [[0,-70,30,"#1f6a34"],[-22,-56,22,"#2a8040"],[22,-54,22,"#2a8040"],[-10,-86,18,"#36994c"],[12,-82,16,"#36994c"]]){
      ctx.fillStyle="#000";ctx.beginPath();ctx.arc(x+dx+sw*(dy<-75?1.4:1),y+dy,r+3,0,7);ctx.fill();ctx.fillStyle=c;ctx.beginPath();ctx.arc(x+dx+sw*(dy<-75?1.4:1),y+dy,r,0,7);ctx.fill()}
    ctx.fillStyle="rgba(255,255,255,.18)";ctx.beginPath();ctx.arc(x-8+sw,y-78,7,0,7);ctx.fill();return}
  // a trash bin
  const lid=op?-22:0;
  ctx.fillStyle="#000";roundRect(ctx,x-k.r-3,y-46,k.r*2+6,49,8);ctx.fill();
  ctx.fillStyle="#6a7480";roundRect(ctx,x-k.r,y-43,k.r*2,43,6);ctx.fill();ctx.fillStyle="rgba(0,0,0,.2)";for(let i=-1;i<=1;i++)ctx.fillRect(x+i*k.r*.55-2,y-38,4,34);
  ctx.fillStyle="rgba(255,255,255,.15)";ctx.fillRect(x-k.r+4,y-40,5,36);
  ctx.save();ctx.translate(x,y-46+lid);ctx.rotate(op?-.5:0);ctx.fillStyle="#000";roundRect(ctx,-k.r-6,-9,k.r*2+12,13,5);ctx.fill();ctx.fillStyle="#8a949e";roundRect(ctx,-k.r-3,-6,k.r*2+6,8,4);ctx.fill();
  ctx.fillStyle="#000";ctx.fillRect(-6,-13,12,6);ctx.restore();
  if(op){ctx.fillStyle="#1a1a22";ctx.beginPath();ctx.ellipse(x,y-44,k.r-2,6,0,0,7);ctx.fill()}}
function cabinetDeco(q,z){const op=spotOpen(q.sk),fy=q.y+q.h-z,mid=q.x+q.w/2;
  if(op){ctx.fillStyle="#120c1c";ctx.fillRect(q.x+5,fy+5,q.w-10,z-8);ctx.fillStyle=q.side;ctx.fillRect(q.x-14,fy+4,14,z-6);ctx.fillRect(q.x+q.w,fy+4,14,z-6);ctx.strokeStyle="#000";ctx.lineWidth=2;ctx.strokeRect(q.x-14,fy+4,14,z-6);ctx.strokeRect(q.x+q.w,fy+4,14,z-6);return}
  ctx.strokeStyle="rgba(0,0,0,.45)";ctx.lineWidth=2;ctx.strokeRect(q.x+5,fy+5,q.w/2-7,z-9);ctx.strokeRect(mid+2,fy+5,q.w/2-7,z-9);
  ctx.fillStyle="#ffd36a";ctx.fillRect(mid-7,fy+z/2-6,4,12);ctx.fillRect(mid+3,fy+z/2-6,4,12);
  ctx.fillStyle="rgba(0,0,0,.35)";for(let i=0;i<3;i++)ctx.fillRect(q.x+10,fy+10+i*6,q.w/2-16,2);ctx.fillStyle="rgba(0,0,0,.25)";ctx.fillRect(q.x,q.y-z,q.w,5)}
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
      walls.push({x:fx,y:fy,w:fw,h:fh,z:low?16:46,top:F[0],side:F[1],low,deco:low?null:(q,z)=>{ctx.fillStyle="rgba(0,0,0,.2)";for(let yy=q.y-z+8;yy<q.y+q.h-z-4;yy+=14)ctx.fillRect(q.x+6,yy,q.w-12,3)}});put.push({x:fx,y:fy,w:fw,h:fh});break}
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
    ctx.fillStyle="#000";ctx.beginPath();ctx.ellipse(BC.x,BC.y+26,r+5,r+5,0,0,7);ctx.fill();
    ctx.fillStyle="#3a2a5a";ctx.beginPath();ctx.ellipse(BC.x,BC.y+22,r,r,0,0,7);ctx.fill();
    ctx.fillStyle="#000";ctx.beginPath();ctx.arc(BC.x,BC.y,r+4,0,7);ctx.fill();
    const g=ctx.createRadialGradient(BC.x,BC.y,10,BC.x,BC.y,r);g.addColorStop(0,"#6a5aa0");g.addColorStop(1,"#4a3a80");ctx.fillStyle=g;ctx.beginPath();ctx.arc(BC.x,BC.y,r,0,7);ctx.fill();
    ctx.strokeStyle="rgba(255,255,255,.12)";ctx.lineWidth=3;for(let k=60;k<r;k+=60){ctx.beginPath();ctx.arc(BC.x,BC.y,k,0,7);ctx.stroke()}
    ctx.lineWidth=8;ctx.setLineDash([22,16]);ctx.lineDashOffset=-t*40;ctx.strokeStyle=warn&&Math.floor(t*4)%2?"#ff5a6e":"#ffcf3d";ctx.beginPath();ctx.arc(BC.x,BC.y,r-6,0,7);ctx.stroke();ctx.setLineDash([])},
  under(c){const x=c.gx+PW/2,y=c.gy+PH-4-c.z*.0;ctx.fillStyle="#000";roundRect(ctx,x-34,y-30-c.z,68,38,16);ctx.fill();
    ctx.fillStyle=darker(c.color,.7);roundRect(ctx,x-31,y-27-c.z,62,32,14);ctx.fill();ctx.fillStyle="#e8e0f8";roundRect(ctx,x-31,y-2-c.z,62,7,4);ctx.fill()},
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
    walls.push({x,y,w:bw,h:bh,z:70,top:roof,side:"#d8c8b0",deco(q,z){ctx.fillStyle="rgba(0,0,0,.18)";for(let xx=q.x;xx<q.x+q.w;xx+=18)ctx.fillRect(xx,q.y-z,3,q.h);
      ctx.fillStyle="#3a5a8a";for(let xx=q.x+18;xx<q.x+q.w-30;xx+=46)ctx.fillRect(xx,q.y+q.h-z+16,24,20);ctx.fillStyle="#6a4422";ctx.fillRect(q.x+q.w/2-14,q.y+q.h-36,28,36)}})}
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
      ctx.fillStyle="rgba(255,255,255,.75)";const wf=Math.sin(t*60+i)*1.5;ctx.beginPath();ctx.ellipse(fx-2,fy-2-wf*.3,2.2,1.2+Math.abs(wf)*.4,-.5,0,7);ctx.ellipse(fx+2,fy-2-wf*.3,2.2,1.2+Math.abs(wf)*.4,.5,0,7);ctx.fill();
      ctx.fillStyle="#1b1530";ctx.beginPath();ctx.arc(fx,fy,1.8,0,7);ctx.fill()}},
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
      ctx.fillStyle="#000";ctx.beginPath();ctx.arc(b.x,y,22,0,7);ctx.fill();const hue=(t*120+b.k*50)%360;ctx.fillStyle=`hsl(${hue},85%,60%)`;ctx.beginPath();ctx.arc(b.x,y,19,0,7);ctx.fill();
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
