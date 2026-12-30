"use strict";
// ---------- input, physics, my actions and per-mode rules run on every client ----------
let KEYS=loadKeys();
function loadKeys(){
  const s=loadJSON("kk-keys",{});const k={};
  for(const a in DEFAULT_KEYS)k[a]=Array.isArray(s[a])?[String(s[a][0]||""),String(s[a][1]||"")]:DEFAULT_KEYS[a].slice();
  return k;
}
function saveKeys(){store("kk-keys",JSON.stringify(KEYS))}
function actionFor(code){if(!code)return null;for(const a in KEYS)if(KEYS[a].includes(code))return a;return null}
const keys={left:false,right:false,jump:false};let jumpQueued=false,grabQueued=false,shoveQueued=false;
let keyCapture=null; // set by the settings screen while waiting for a new key
const isTyping=el=>el&&(el.tagName==="INPUT"||el.tagName==="TEXTAREA"||el.tagName==="SELECT");
addEventListener("keydown",e=>{
  if(keyCapture){e.preventDefault();keyCapture(e);return}
  if(e.key==="Escape"){if(uiEscape())e.preventDefault();return}
  if(isTyping(e.target))return;
  const a=actionFor(e.code);if(!a)return;
  if(a==="panel"){e.preventDefault();if(!e.repeat&&entered)uiTogglePanel();return}
  if(!entered||uiModalOpen())return;
  if(a==="chat"&&e.isComposing)return;
  e.preventDefault();
  if(!e.repeat)press(a,true);
});
addEventListener("keyup",e=>{const a=actionFor(e.code);if(a)press(a,false)});
addEventListener("blur",()=>{keys.left=keys.right=keys.jump=false});
function press(a,down){
  if(!entered)return;
  if(down&&me.s==="held")me.mash++;
  if(a==="left"||a==="right"||a==="jump"){keys[a]=down;if(down&&a==="jump")jumpQueued=true;return}
  if(a==="grab"&&G.m==="hoops"&&G.ph==="play"){ // basketball: grab picks the ball up; holding it, press-and-hold charges a shot
    if(holdingBall()){if(down)startCharge();else releaseCharge()}
    else if(down)tryPickBall();
    return;
  }
  if(!down)return;
  if(a==="grab")grabQueued=true;
  else if(a==="shove")shoveQueued=true;
  else if(a==="chat")openChat();
  else if(a==="panel")uiTogglePanel();
  else if(/^e[1-4]$/.test(a))emote(+a[1]-1);
}

// mouse: aim for basketball, click = grab/shoot
const mouse={x:W/2,y:300,has:false};let rmb=false;
function canvasPoint(e){const c=document.getElementById("cv"),r=c.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*W+camX,y:(e.clientY-r.top)/r.height*H+camY}}
addEventListener("DOMContentLoaded",()=>{
  const c=document.getElementById("cv");
  c.addEventListener("pointermove",e=>{if(e.pointerType==="mouse"){const p=canvasPoint(e);mouse.x=p.x;mouse.y=p.y;mouse.has=true}});
  // mouse: left click = shove, right click = grab (hold it with the ball to charge a shot)
  c.addEventListener("pointerdown",e=>{if(e.pointerType!=="mouse"||!entered||uiModalOpen())return;const p=canvasPoint(e);mouse.x=p.x;mouse.y=p.y;mouse.has=true;c.focus();
    if(e.button===0){e.preventDefault();press("shove",true)}else if(e.button===2){e.preventDefault();rmb=true;press("grab",true)}});
  addEventListener("pointerup",e=>{if(e.pointerType==="mouse"&&e.button===2&&rmb){rmb=false;press("grab",false)}});
  c.addEventListener("contextmenu",e=>e.preventDefault());
});

// ---------- maps ----------
let RH=3600,FINISH_Y=200,ITEMS=[],courseKey="";
function curMap(){
  const a=arena();if(a)return a.plats;
  if(G.m==="bomb"||G.m==="crown")return MAPS.arena;
  if(G.m==="hoops")return MAPS.court;
  if(G.m==="sumo")return MAPS.island;
  if(G.m==="dodge")return MAPS.lobby;
  return MAPS[G.m]||MAPS.lobby;
}
const isRc=()=>G.m==="race"||G.m==="tt";
function worldH(){if(G.m==="race")return RH;const a=arena();return a&&a.h>H?a.h:H}
// seeded course so every player gets the same random map each round
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function genRace(seed,rh,th){
  const Rn=rng(seed||1),P=[{x:0,y:rh-40,w:W,h:40,ground:true}],I=[];
  let y=rh-40,cx=640,cp1=false,cp2=false,big=false;
  while(y>420){
    const prog=1-(y-400)/(rh-440);
    y-=big?250+Rn()*40:112+Rn()*28;
    cx=clamp(cx+(Rn()<.5?-1:1)*(big?Rn()*150:100+Rn()*150),130,W-130);
    const wasBig=big;big=false;
    let w=Math.round((prog<.3?230:prog<.65?170:135)+(Rn()-.5)*40);
    const p={x:Math.round(cx-w/2),y:Math.round(y),w,h:18};
    const r=Rn();
    if(!cp1&&prog>.33||!cp2&&prog>.66){if(prog>.66)cp2=true;else cp1=true;p.cp=1;p.w=260;p.x=Math.round(clamp(cx-130,0,W-260))}
    else if(!wasBig&&prog>.15&&r<.2){p.mv=1;p.ax=90+Rn()*110;p.sp=.9+Rn()*.9;p.ph=Rn()*6.28;p.bx=clamp(p.x,p.ax,W-w-p.ax-40)}
    else if(!wasBig&&prog>.3&&r<.36){p.crumble=1}
    else if(!wasBig&&prog>(th===2?.04:.2)&&r<(th===2?.72:.46)){p.spring=1;p.w=90;p.x=Math.round(cx-45);big=true}
    else if(th===1&&!wasBig){p.ice=1;p.w+=40;p.x-=20}
    else if(th===3&&!wasBig&&r<.86)p.cv=(Rn()<.5?-1:1)*(100+Rn()*70)
    P.push(p);
    if(!p.spring&&Rn()<.22)I.push({x:cx,y:y-48,k:Rn()<.55?"f":"b",back:0});
    if(!big&&Rn()<.15){const sx=clamp(W-cx,90,W-90);if(Math.abs(sx-cx)>300)P.push({x:Math.round(sx-70),y:Math.round(y-30),w:140,h:18,side:1})}
  }
  const fin={x:Math.round(clamp(cx-250,0,W-500)),y:Math.round(y-130),w:500,h:22,finish:true};P.push(fin);
  return {P,I,fy:fin.y};
}
function ensureCourse(){
  const rh=RACE_LEN[G.opt.len|0]||3600,th=raceTheme(),k=G.sd+":"+rh+":"+th;
  if(k===courseKey)return;courseKey=k;RH=rh;
  const c=genRace(G.sd,rh,th);MAPS.race=c.P;ITEMS=c.I;raceSetup(c);FINISH_Y=c.fy;
}
function islandWidth(){ // the sumo island shrinks after 20s, down to 220px
  const e=Math.max(0,(Date.now()-G.st)/1000-20);
  if(G.ph!=="play")return 800;const sp=[10,18,30][G.opt.shr|0],w=800-e*sp;if(w>220)return w;
  // at its smallest for 25 s, then it keeps crumbling to nothing: a stalemate can't last forever
  const late=e-580/sp-25;return late>0?Math.max(0,220-late*14):220;
}
function updateCourse(now){
  if(G.m==="sumo"){const isl=MAPS.island[0],w=Math.round(islandWidth());isl.w=w;isl.x=640-w/2;return}
  const a=arena();if(G.m!=="race"&&!a)return;
  const t=G.m==="tt"?TT.t:now/1000; // a time trial runs on its own clock: the same movers for every try
  for(const p of a?a.plats:MAPS.race){
    if(p.mv){const nx=p.bx+Math.sin(t*p.sp+p.ph)*p.ax;p.dx=p.cx===undefined?0:nx-p.cx;p.cx=nx}
    if(p.bl!==undefined){const u=(t+p.bl)%BLINK.per;p.broken=u>BLINK.on;p.warn=u>BLINK.on-.6} // 🌙 now you see it
    if(p.crumble&&p.cr){const e=now-p.cr;p.broken=e>650&&e<3600;if(e>=3600){p.cr=0;p.broken=false}}
  }
}

// ---------- physics ----------
function physics(b,dt,wantVx){
  const pl=b.onGround?b.plat:null,ww=worldW();
  if(pl&&pl.dx)b.x+=pl.dx;
  if(pl&&pl.cv)b.x+=pl.cv*dt; // conveyor belt
  if(wantVx!==null&&wantVx!==undefined){if(pl&&pl.ice)b.vx+=(wantVx-b.vx)*Math.min(1,dt*2.2);else b.vx=wantVx} // ice: slow to start and stop
  else if(b.onGround)b.vx*=Math.pow(pl&&pl.ice?0.5:0.0008,dt);
  b.vy+=GRAV*gravMul()*dt;if(b.vy>1500)b.vy=1500;
  const prevBottom=b.y+PH;
  b.x+=b.vx*dt;b.y+=b.vy*dt;
  if(b.x<0){b.x=0;b.vx=Math.abs(b.vx)*(b.s==="tumble"?0.6:0)}
  if(b.x>ww-PW){b.x=ww-PW;b.vx=-Math.abs(b.vx)*(b.s==="tumble"?0.6:0)}
  if(b.y<-300)b.y=-300;
  b.onGround=false;
  if(b.vy>=0){
    for(const p of curMap()){
      if(p.broken)continue;
      const px=p.cx??p.x;
      if(b.x+PW>px+4&&b.x<px+p.w-4&&prevBottom<=p.y+2&&b.y+PH>=p.y){
        b.y=p.y-PH;b.vy=0;b.onGround=true;b.onFinish=!!p.finish;b.plat=p;
        if(p.spring){b.vy=-SPRING;b.onGround=false;b.jumping=false;if(b===me){popup(b.x+PW/2,b.y,"뿅!","#ff9a4d");p.boing=performance.now()}}
        if(b===me&&p.crumble&&!p.cr)p.cr=performance.now();
        if(b===me&&p.cp&&me.cp!==p){me.cp=p;popup(b.x+PW/2,b.y-10,"체크포인트!","#5ef0c0")}
        break;
      }
    }
  }
  if(b.y>worldH()+200){
    if(b===me&&isOut(myPeer)&&ELIM[G.m]&&G.ph==="play"&&G.m!=="sumo"){b.y=worldH()+220;b.vy=0;b.vx=0;return} // out: stay gone and watch the others
    if(arena()){const sp=spawnPoint();b.x=sp.x;b.y=-60;b.vy=0;b.vx=0;if(b===me)popup(b.x+PW/2,40,"다시 떨어지는 중~","#a99cc8")} // fell into a pit: drop back in from the sky
    else{b.x=200+Math.random()*880;b.y=worldH()-200;b.vy=0}}
}
function stepBall(dt){
  ball.vy+=1500*dt;
  ball.x+=ball.vx*dt;ball.y+=ball.vy*dt;
  if(ball.y+BR>680){ball.y=680-BR;ball.vy=-Math.abs(ball.vy)*.62;if(Math.abs(ball.vy)<60)ball.vy=0;ball.vx*=Math.pow(.35,dt)}
  if(ball.x-BR<0){ball.x=BR;ball.vx=Math.abs(ball.vx)*.8}
  if(ball.x+BR>W){ball.x=W-BR;ball.vx=-Math.abs(ball.vx)*.8}
  if(ball.y-BR<0){ball.y=BR;ball.vy=Math.abs(ball.vy)*.7}
  for(const p of MAPS.soccer){
    if(p.ground)continue;
    if(ball.x+BR>p.x&&ball.x-BR<p.x+p.w&&ball.y+BR>p.y&&ball.y-BR<p.y+p.h){
      const fromTop=ball.y<p.y+p.h/2;
      if(fromTop){ball.y=p.y-BR;ball.vy=-Math.abs(ball.vy)*.6;if(p.bar)ball.vx=(p.x<W/2?1:-1)*Math.max(280,Math.abs(ball.vx))}else{ball.y=p.y+p.h+BR;ball.vy=Math.abs(ball.vy)*.6}
    }
  }
  ball.vx=clamp(ball.vx,-1500,1500);ball.vy=clamp(ball.vy,-1500,1500);
}
function stepHoopBall(dt){
  ball.vy+=1500*dt;
  ball.x+=ball.vx*dt;ball.y+=ball.vy*dt;
  if(ball.y+BR>680){ball.y=680-BR;ball.vy=-Math.abs(ball.vy)*.7;if(Math.abs(ball.vy)<80)ball.vy=0;ball.vx*=Math.pow(.4,dt)}
  if(ball.x-BR<0){ball.x=BR;ball.vx=Math.abs(ball.vx)*.7}
  if(ball.x+BR>W){ball.x=W-BR;ball.vx=-Math.abs(ball.vx)*.7}
  if(ball.y-BR<-200){ball.y=-200+BR;ball.vy=Math.abs(ball.vy)*.5}
  for(const h of HOOPS){
    // backboard: a vertical bar behind the rim
    const bx=h.bx,top=h.ry-110,bot=h.ry+16;
    if(ball.y>top&&ball.y<bot&&Math.abs(ball.x-bx)<BR+6){ball.x=bx+(h.side===0?1:-1)*(BR+6);ball.vx=-ball.vx*.6}
    // rim ends bounce the ball like little pegs
    for(const rx of [h.rx-RIM_HALF,h.rx+RIM_HALF]){
      const dx=ball.x-rx,dy=ball.y-h.ry,d=Math.hypot(dx,dy),min=BR+RIM_R;
      if(d<min&&d>0){const nx=dx/d,ny=dy/d;ball.x=rx+nx*min;ball.y=h.ry+ny*min;const vn=ball.vx*nx+ball.vy*ny;if(vn<0){ball.vx-=1.6*vn*nx;ball.vy-=1.6*vn*ny}}
    }
  }
  for(const p of MAPS.court){
    if(p.ground)continue;
    if(ball.x+BR>p.x&&ball.x-BR<p.x+p.w&&ball.y+BR>p.y&&ball.y-BR<p.y+p.h){
      if(ball.y<p.y+p.h/2){ball.y=p.y-BR;ball.vy=-Math.abs(ball.vy)*.6}else{ball.y=p.y+p.h+BR;ball.vy=Math.abs(ball.vy)*.6}
    }
  }
  ball.vx=clamp(ball.vx,-1800,1800);ball.vy=clamp(ball.vy,-1800,1800);
}
// basketball: hold to charge (power swings up and down), release to shoot toward the mouse
let charge=0;
function holdingBall(){return G.m==="hoops"&&G.bk===myPeer}
function startCharge(){if(!charge&&me.s==="ok")charge=performance.now()}
function chargePower(){if(!charge)return 0;const t=(performance.now()-charge)/900;return 1-Math.abs((t%2)-1)}
function aimDir(){
  if(mouse.has){const dx=mouse.x-(me.x+PW/2),dy=mouse.y-(me.y+10);const l=Math.hypot(dx,dy)||1;return{x:dx/l,y:dy/l}}
  const h=HOOPS[(G.tm[myPeer]|0)===0?1:0];const dx=h.rx-(me.x+PW/2);const a=dx>0?-0.95:-2.19;return{x:Math.cos(a),y:Math.sin(a)}; // no mouse: lob toward the target hoop
}
function tryPickBall(){
  if(G.bk||G.gl>=0||!playing()||me.s!=="ok"||Date.now()<(G.bcd||0))return;
  const cx=clamp(ball.x,me.x,me.x+PW),cy=clamp(ball.y,me.y,me.y+PH);
  if((ball.x-cx)**2+(ball.y-cy)**2<(BR+40)**2)toHost("bpick",{});
  else popup(me.x+PW/2,me.y-14,"거리 부족","#a99cc8");
}
function releaseCharge(){
  if(!charge)return;const p=chargePower();charge=0;
  if(!holdingBall()||me.s!=="ok")return;
  const d=aimDir(),sp=450+p*1250;
  const shot={x:Math.round(me.x+PW/2+d.x*30),y:Math.round(me.y+10+d.y*30),vx:Math.round(d.x*sp),vy:Math.round(d.y*sp)};
  toHost("shoot",shot);
  if(!isHost){G.bk=null;ball.x=shot.x;ball.y=shot.y;ball.vx=shot.vx;ball.vy=shot.vy}
  popup(me.x+PW/2,me.y-20,p>.85?"슛!!":"슛","#ff9a4d");
}
function applyKick(d){
  ball.vx=clamp(+d.vx||0,-1400,1400);ball.vy=clamp(+d.vy||0,-1300,600);
  if(typeof d.x==="number"&&Math.abs(d.x-ball.x)<120)ball.x=d.x;
  if(typeof d.y==="number"&&Math.abs(d.y-ball.y)<120)ball.y=Math.min(d.y,680-BR);
}
let kickCd=0;
function myKick(vx,vy,strong){
  const now=performance.now();if(now<kickCd)return false;kickCd=now+(strong?500:140);
  const d={vx,vy,x:Math.round(ball.x),y:Math.round(ball.y)};
  applyKick(d);
  if(!isHost)send("ball",d);
  if(strong)popup(ball.x,ball.y-30,"뻑!","#ffcf3d");
  return true;
}
function playerBallTouch(){
  if(G.m!=="soccer"||!playing()||G.win>=0||me.s==="held")return;
  const cx=clamp(ball.x,me.x,me.x+PW),cy=clamp(ball.y,me.y,me.y+PH);
  const dx=ball.x-cx,dy=ball.y-cy;
  if(dx*dx+dy*dy<BR*BR){
    const mcx=me.x+PW/2,mcy=me.y+PH/2;let nx=ball.x-mcx,ny=ball.y-mcy;const l=Math.hypot(nx,ny)||1;nx/=l;ny/=l;
    myKick(nx*420+me.vx*.9,Math.min(ny*420+me.vy*.4,-120),false);
  }
}

// ---------- hits between players ----------
function hitFx(kind,peer){if(kind!=="grab")hitMark(peer,!BOT);
  if(kind==="throw"||kind==="grab"){fxAct(kind==="throw"?"fly":"grab",peer);return}
  const o=others.get(peer);if(!o)return;const x=o.dx+PW/2,y=o.dy-10;
  if(kind==="stomp"){popup(x,y,"꾹!","#ffcf3d");stars(x,o.dy)}
  else if(kind==="shove"){popup(x,y,"퍽","#ff5a7a");impact(x,o.dy+PH/2)}
}
function onHit(kind,m){
  const d=m.data||{};const target=d.t;
  if(!m.sameTab){
    const v=target===myPeer?{x:me.x,y:me.y}:others.has(target)?{x:others.get(target).dx,y:others.get(target).dy}:null;
    if(v){const x=v.x+PW/2,y=v.y-10;if(kind!=="grab"&&target!==myPeer)hitMark(target,false);
      if(kind==="stomp"){popup(x,y,"꾹!","#ffcf3d");stars(x,v.y)}
      else if(kind==="throw")fxAct("fly",target);
      else if(kind==="shove"){popup(x,y,"퍽","#ff5a7a");impact(x,v.y+PH/2)}
      else if(kind==="grab")fxAct("grab",target);}
  }
  if(target!==myPeer||m.sameTab)return;
  receive(kind,String(m.peer),d);
}
function receive(kind,from,d){if(kind!=="grab"&&kind!=="throw")hitMark(myPeer,!BOT);
  const now=performance.now();
  if(isOut(myPeer))return;
  if(kind==="stomp"){if(me.s==="squash"||now<(me.immune||0))return;me.heldBy=null;me.s="squash";me.until=now+1300;me.immune=now+2800;me.vx=0;if(me.vy<0)me.vy=0}
  else if(kind==="grab"){if(me.s==="held"&&me.heldBy!==from)return;if(me.holding===from){if(myPeer<from)return;me.holding=null} /* both grabbed at once: only one may hold, or they lift each other into the sky */me.s="held";me.heldBy=from;me.heldOk=false;me.until=now+6000;me.mash=0;me.vx=me.vy=0}
  else if(kind==="throw"){if(me.heldBy!==from&&!(me.relBy===from&&now-(me.relT||0)<600))return;me.heldBy=null;me.s="tumble";me.until=now+5000;
    me.vx=clamp(+d.vx||0,-1400,1400);me.vy=clamp(+d.vy||0,-1400,200);me.onGround=false}
  else if(kind==="shove"){me.heldBy=null;me.holding=null;me.vx=clamp(+d.vx||0,-900,900);me.vy=-340;me.s="tumble";me.until=now+5000;me.onGround=false}
  if((kind==="shove"||kind==="throw")&&G.m==="crown"&&G.crown&&G.crown.hd===myPeer)toHost("drop",{x:Math.round(me.x+PW/2),y:Math.round(me.y)});
  if((kind==="shove"||kind==="throw")&&holdingBall()){charge=0;toHost("bdrop",{x:Math.round(me.x+PW/2),y:Math.round(me.y),vx:Math.round(me.vx*.6)})}
  me.jumping=false;pushPresence(true);
}

// ---------- scarecrow (solo practice in the lobby) ----------
function updateDummy(dt,now){
  const want=others.size===0&&G.m==="lobby";
  if(want&&!dummy)dummy={x:900,y:100,vx:0,vy:0,f:-1,s:"ok",until:0,heldBy:null,onGround:false,color:"#c9b58a",name:"허수아비",peer:"__dummy",hat:0,eye:1};
  if(!want&&dummy){if(me.holding==="__dummy")me.holding=null;dummy=null}
  if(!dummy)return;
  const d=dummy;
  if(d.s==="held"){if(me.holding!=="__dummy"||me.s==="squash"||me.s==="tumble"||me.s==="held"){d.s="ok";d.heldBy=null;if(me.holding==="__dummy")me.holding=null;d.vy=-400}
    else{d.x=me.x;d.y=me.y-PH+6;d.vx=d.vy=0;return}}
  if(d.s==="squash"&&now>d.until)d.s="ok";
  if(d.s==="ok"&&d.onGround&&tutStep<0&&Math.random()<dt*0.6){d.vx=(Math.random()<.5?-1:1)*SPEED*0.5;d.f=Math.sign(d.vx)}
  if(d.s==="ok"&&d.onGround&&tutStep<0&&Math.random()<dt*0.25)d.vy=-JUMP*0.8;
  if(d.s==="ok"&&tutStep>=0)d.vx=0;
  physics(d,dt,d.s==="ok"?d.vx:null);
  if(d.s==="tumble"&&d.onGround&&now>d.until-4500)d.s="ok";
}

// ---------- my actions ----------
function targets(){
  if(G.m==="tt")return[]; // everyone runs alone
  const now=performance.now();
  const c=[];
  for(const [peer,o] of others)if(!isOut(peer)&&!peerStale(peer))c.push({peer,x:o.dx,y:o.dy,s:o.p.s,im:o.p.im});
  if(dummy)c.push({peer:"__dummy",x:dummy.x,y:dummy.y,s:dummy.s,im:now<(dummy.immune||0)});
  return c;
}
function nearest(range){
  let best=null,bd=range;
  for(const c of targets()){
    const dx=c.x-me.x,dy=Math.abs(c.y-me.y);
    if(dy>60)continue;
    const facingOk=Math.sign(dx)===me.f||Math.abs(dx)<24;
    const d=Math.abs(dx);if(facingOk&&d<bd){bd=d;best=c}
  }
  return best;
}
function doGrab(){
  if(me.s!=="ok"||isOut(myPeer)||frozen())return;
  if(G.m==="soccer"&&!me.holding&&G.win<0){ // near the ball, J is a shot
    const dx=ball.x-(me.x+PW/2),dy=ball.y-(me.y+PH/2);
    if(Math.abs(dx)<PW/2+BR+30&&Math.abs(dy)<PH/2+BR+30){if(myKick(me.f*1150,-480-Math.random()*200,true))return}
  }
  if(me.holding){ // throw
    const t=me.holding;me.holding=null;me.grabCd=performance.now()+1000;tutEvent("throw");
    const vx=me.f*(900+Math.random()*250),vy=-(720+Math.random()*200);
    if(t==="__dummy"&&dummy){dummy.s="tumble";dummy.until=performance.now()+5000;dummy.heldBy=null;dummy.vx=vx;dummy.vy=vy;dummy.onGround=false;fxAct("fly","__dummy")}
    else{send("throw",{t,vx,vy});hitFx("throw",t)}
    pushPresence(true);return;
  }
  if(G.m==="crown"&&G.crown&&G.crown.hd===myPeer){popup(me.x+PW/2,me.y-14,"왕관 착용 중 · 잡기 불가","#ffcf3d");return}
  if(holdingBall())return;
  if(performance.now()<(me.grabCd||0))return;
  const c=nearest(78);if(!c)return;
  me.holding=c.peer;me.grabT=performance.now();me.grabCd=me.grabT+1000;tutEvent("grab");
  if(c.peer==="__dummy"){dummy.s="held";dummy.heldBy="me";fxAct("grab","__dummy")}
  else{send("grab",{t:c.peer});hitFx("grab",c.peer)}
  pushPresence(true);
}
// the drawn punch follows the real check: same moment, same reach, toward whoever got hit (range = centre to centre)
// arm length, body centre to fist: never shorter than min (a hug-range punch still sticks out of the body), never longer than max
const SHOVE_ARM={min:50,max:84};
function shoveAim(range,dx,dy,hit){const R=clamp(range-20,SHOVE_ARM.min,SHOVE_ARM.max);
  if(hit&&Math.hypot(dx,dy)<26){const d=tdOn()&&me.dir||{x:me.f,y:0};dx=d.x*26;dy=d.y*26} // standing inside each other: punch the way I face
  me.shP={t:me.shoveT,a:Math.atan2(dy,dx),r:Math.round(hit?clamp(Math.hypot(dx,dy)-14,SHOVE_ARM.min,R):R)};pushPresence(true)}
const shoveDraw=()=>me.shP&&me.shP.t===me.shoveT?[me.shP.a,me.shP.r]:null;
function doShove(){
  if(me.s!=="ok"||me.holding||isOut(myPeer)||frozen()||performance.now()<(me.shoveCd||0))return;
  me.shoveT=performance.now();me.shoveCd=me.shoveT+1200;tutEvent("shove");
  const c=nearest(70);shoveAim(70,c?c.x-me.x:me.f,c?c.y-me.y:0,!!c);if(!c)return;
  const vx=me.f*(650+Math.random()*200)*(G.m==="sumo"?1.3:1);
  if(c.peer==="__dummy"){dummy.vx=vx;dummy.vy=-340;dummy.s="tumble";dummy.until=performance.now()+5000;dummy.onGround=false;popup(dummy.x+PW/2,dummy.y-10,"퍽","#ff5a7a")}
  else{send("shove",{t:c.peer,vx});hitFx("shove",c.peer)}
}
function checkStomp(prevBottom){
  if(me.vy<=0||me.s==="held"||isOut(myPeer))return;
  const now=performance.now();
  for(const c of targets()){
    if(c.s==="squash"||c.im)continue;
    const top=c.y+6;
    if(me.x+PW>c.x+6&&me.x<c.x+PW-6&&prevBottom<=top+10&&me.y+PH>=top){
      if((me.lastStomp[c.peer]||0)>now-450)continue;
      me.lastStomp[c.peer]=now;me.y=top-PH;me.vy=-BOUNCE;me.jumping=false;tutEvent("stomp");
      if(c.peer==="__dummy"){dummy.s="squash";dummy.until=now+1300;dummy.immune=now+2800;popup(dummy.x+PW/2,dummy.y-10,"꾹!","#ffcf3d");stars(dummy.x+PW/2,dummy.y)}
      else{
        send("stomp",{t:c.peer});hitFx("stomp",c.peer);
        if(G.m==="crown"&&G.crown&&G.crown.hd===c.peer&&playing())toHost("steal",{t:c.peer});
        if(G.m==="hoops"&&G.bk===c.peer&&playing())toHost("bsteal",{t:c.peer});
      }
      break;
    }
  }
}
function say(text){text=clean(text,30).trim();if(!text)return;me.emo=text;me.emoT=Date.now();pushPresence(true);addLog(me.name,me.color,text)}
function emote(n){const t=performance.now();if(t<(me.emoCd||0))return;me.emoCd=t+1500;say(EMOTES[n])}

// ---------- per frame ----------
function frozen(){return G.ph==="play"&&Date.now()<G.st}
function speedMul(now){
  let m=now<(me.boostUntil||0)?1.45:1;
  if(G.m==="bomb"&&G.bomb&&G.bomb.hd===myPeer)m*=1.12;
  if(G.m==="crown"&&G.crown&&G.crown.hd===myPeer)m*=.9;
  if(G.m==="tag"&&G.tg&&G.tg.it===myPeer)m*=1.1; // the chaser is a bit quicker
  if(G.m==="tail"&&G.tl&&G.tl.h&&G.tl.h[myPeer])m*=.93; // carrying a tail slows you down
  if(holdingBall())m*=.92;
  return m;
}
function onRound(){ // a new round began: put me where this mode starts
  me.holding=null;me.heldBy=null;me.s="ok";me.vx=me.vy=0;me.finished=false;me.feather=0;me.boostUntil=0;me.cp=null;me.plat=null;me.jumping=false;
  ensureCourse();for(const p of MAPS.race){p.cr=0;p.broken=false}for(const it of ITEMS)it.back=0;
  if(G.m==="soccer"){const t=G.tm[myPeer]??0;me.x=t===0?200+Math.random()*250:W-450+Math.random()*250;me.y=600;resetBall()}
  else if(G.m==="race"){me.x=80+Math.random()*1100;me.y=RH-40-PH}
  else if(G.m==="bomb"||G.m==="crown"||G.m==="dodge"){const sp=spawnPoint();me.x=sp.x;me.y=sp.y;camX=clamp(me.x+PW/2-W/2,0,worldW()-W)}
  else if(G.m==="hoops"){const t=G.tm[myPeer]??0;me.x=t===0?260+Math.random()*250:W-510+Math.random()*250;me.y=680-PH;resetBall()}
  else if(G.m==="sumo"){me.x=280+Math.random()*680;me.y=560-PH}
  else{me.x=200+Math.random()*880;me.y=100}
  uiDirty();
}
let lastReq=0,seenEx=0,seenSteal=0,seenPass=0,seenGoal=0;
function update(dt,now){
  lastDt=dt;
  ensureCourse();
  if(G.r!==seenRound){seenRound=G.r;onRound()}
  updateCourse(now);
  updateCamX(dt);
  modeEffects();
  if(!entered){updateDummy(dt,now);stepFx(dt);return}
  playerStep(dt,now);
  hostTick();
  updateDummy(dt,now);
  for(const [,o] of others)interp(o);
  stepFx(dt);
  pushPresence(false);
}
// my own movement, actions and per-mode checks (bots run this too, in their own context)
function playerStep(dt,now){
  if(me.s==="held"){
    const g=others.get(me.heldBy);
    if(g&&g.p.g===myPeer)me.heldOk=true;
    if(g&&g.p.s==="held"){let c=g.p.h;for(let i=0;i<24&&c&&c!==myPeer;i++){const q=others.get(c);c=q&&q.p.s==="held"?q.p.h:null}if(c===myPeer){me.holding=null;release(-300);return}} // a ring of grabs
    if(!g||(g.p.g!==myPeer&&(me.heldOk||now>me.until-2500))){release(-420)}
    else if(me.mash>=7){release(-620);fxAct("free",myPeer)}
    else if(now>me.until){release(-500)}
    else{me.x=clamp(g.dx,0,worldW()-PW);me.y=g.dy-PH+6;me.vx=me.vy=0}
  }else{
    if(me.s==="squash"&&now>me.until)me.s="ok";
    let want=null;
    if(me.s==="ok"){
      want=frozen()?0:(keys.right?1:0)-(keys.left?1:0);
      if(want){me.f=want;tutEvent("move",SPEED*dt)}want*=SPEED*speedMul(now)*(me.bspd??1);
      if(jumpQueued)me.jumpBuf=now;
      if(!frozen()&&now-(me.jumpBuf??-1e9)<130){
        if(me.onGround||(!me.jumping&&now-(me.lastGround??-1e9)<110)){me.vy=-JUMP;me.onGround=false;me.jumping=true;me.jumpBuf=-1e9;me.lastGround=-1e9;tutEvent("jump")}
        else if(jumpQueued&&me.feather>0){me.vy=-JUMP*.92;me.feather--;me.jumping=true;me.jumpBuf=-1e9;popup(me.x+PW/2,me.y+PH,"휙","#ffffff")}
      }
    }
    const prevBottom=me.y+PH;
    if(isOut(myPeer)&&G.m==="sumo"&&me.y>H){me.x=clamp(me.x,0,W-PW);me.y=120;me.vy=0} // ghosts get back up to watch
    physics(me,dt,want);
    if(me.onGround){me.lastGround=now;me.jumping=false}
    if(isRc())raceExtras(now,dt);
    if(me.s==="tumble"&&me.onGround&&Math.abs(me.vx)<120)me.s="ok";
    if(me.s==="tumble"&&now>me.until)me.s="ok";
    checkStomp(prevBottom);
  }
  jumpQueued=false;
  if(grabQueued){grabQueued=false;doGrab()}
  if(shoveQueued){shoveQueued=false;doShove()}
  if(me.holding&&me.holding!=="__dummy"){
    const o=others.get(me.holding);
    if(!o||isOut(me.holding))me.holding=null;
    else if(o.p.h===myPeer)me.grabOk=true;
    else if(me.grabOk||now-(me.grabT||now)>2500){me.holding=null}
  }
  if(!me.holding){me.grabT=0;me.grabOk=false}
  if(G.m==="race"&&G.ph==="play"&&!me.finished&&me.onGround&&me.onFinish&&Date.now()>G.st){
    me.finished=true;toHost("finish",{ms:Date.now()-G.st});
    popup(me.x+PW/2,me.y-20,"도착!","#5ef0c0");confetti(me.x+PW/2,me.y);
  }
  if(G.m==="soccer"){if(!isHost&&G.ph==="play")stepBall(dt);playerBallTouch()}
  if(G.m==="hoops"&&G.ph==="play"){
    if(!isHost&&!G.bk&&G.gl<0)stepHoopBall(dt);
    if(G.bk!==myPeer&&charge)charge=0;
  }
  // sumo: off the island = out
  if(G.m==="sumo"&&playing()&&!isOut(myPeer)&&me.y>H+40&&now-lastReq>300){lastReq=now;toHost("fall",{})}
  // dodge: falling poop
  if(G.m==="dodge"&&playing()&&!isOut(myPeer)&&now-lastReq>300&&poopHit()){lastReq=now;toHost("hit",{});boom(me.x+PW/2,me.y+PH/2)}
  // bomb: the holder passes it by touching someone
  if(G.m==="bomb"&&playing()&&G.bomb&&G.bomb.hd===myPeer&&Date.now()>=G.bomb.cd&&now-lastReq>250){
    for(const [p,o] of others){if(isOut(p))continue;if(Math.abs(o.dx-me.x)<PW+4&&Math.abs(o.dy-me.y)<PH+4){lastReq=now;toHost("pass",{to:p});break}}
  }
  // crown: grab it when it's lying free
  if(G.m==="crown"&&playing()&&G.crown&&!G.crown.hd&&Date.now()>=G.crown.cd&&now-lastReq>250){
    const c=G.crown;if(Math.abs(me.x+PW/2-c.x)<PW/2+18&&Math.abs(me.y+PH/2-c.y)<PH/2+22){lastReq=now;toHost("pick",{})}
  }
}
// one-off effects the host announced (explosions, steals, passes)
function modeEffects(){
  const b=G.bomb;
  if(G.ex&&G.ex.at!==seenEx&&ELIM[G.m]){seenEx=G.ex.at;const p=G.ex.p;const pos=p===myPeer?me:others.get(p);
    if(pos&&G.ex.k!=="fall"){const x=(pos.dx??pos.x)+PW/2,y=(pos.dy??pos.y)+PH/2;boom(x,y)}
    if(G.m==="memo"){if(!BOT)sfx("fall",.8)}else toast(p===myPeer?"탈락 · 유령 관전 👻":`${peerName(p)} 탈락!`)} // memo: a toast would cover the colour to run to
  if(G.m==="hoops"&&G.gl>=0&&G.glT!==seenGoal){seenGoal=G.glT;toast(`🏀 ${TEAMNAME[G.gl]}팀 ${G.lp||2}점!`)}
  if(G.m==="bomb"&&b&&b.pv&&b.pv.at!==seenPass){seenPass=b.pv.at;if(b.pv.t===myPeer)toast("💣 폭탄 받음 · 넘기기")}
  const c=G.crown;
  if(G.m==="crown"&&c&&c.sl&&c.sl.at!==seenSteal){seenSteal=c.sl.at;toast(c.sl.by===myPeer?"👑 왕관 뺏음":`👑 ${peerName(c.sl.by)} 왕관 뺏음`)}
}
function release(vy){me.relBy=me.heldBy;me.relT=performance.now();me.s="ok";me.heldBy=null;me.heldOk=false;me.vy=vy;me.vx=(Math.random()<.5?-1:1)*200;me.mash=0;me.onGround=false;pushPresence(true)}
function raceExtras(now,dt){
  raceGimmicks(now,dt);if(G.m==="race")riStep(now);
  for(const it of G.m==="tt"?TT.items:ITEMS){
    if(now<it.back)continue;
    if(Math.abs(me.x+PW/2-it.x)<34&&Math.abs(me.y+PH/2-it.y)<44){
      it.back=now+10000;
      if(it.k==="f"){me.feather=Math.min(2,(me.feather||0)+1);popup(it.x,it.y-20,"더블점프!","#ffffff")}
      else{me.boostUntil=now+4000;popup(it.x,it.y-20,"부스트!","#ff9a4d")}
    }
  }
  if(now<(me.boostUntil||0)&&Math.random()<.5)fx.push({kind:"spark",x:me.x+PW/2-me.f*20,y:me.y+PH-8,vx:-me.f*80,vy:-20,g:0,t:0,life:.35,color:"#ff9a4d"});
  if(me.cp&&me.y>me.cp.y+650){
    me.x=clamp((me.cp.cx??me.cp.x)+me.cp.w/2-PW/2,0,W-PW);me.y=me.cp.y-PH;me.vx=me.vy=0;
    popup(me.x+PW/2,me.y-10,"체크포인트로 복귀","#5ef0c0");
  }
}

// ---------- dodge: everyone derives the same poop rain from the round seed ----------
let poopKey="",POOPS=[];
function poops(){
  const ww=worldW(),k=G.sd+":"+G.opt.dd+":"+ww;
  if(k!==poopKey){poopKey=k;POOPS=[];const R=rng(G.sd*7+3),d=G.opt.dd|0,dens=W/ww; // wide maps rain over the whole width
    const i0=[650,480,360][d],i1=[170,115,80][d],v0=[230,290,350][d],v1=[620,720,840][d];
    let t=600;while(t<240000){const f=Math.min(1,t/90000);const edge=R()<.14,side=R()<.5; // some poop hugs the walls so the corners aren't a safe spot
      POOPS.push({t,x:edge?(side?12+R()*56:ww-12-R()*56):12+R()*(ww-24),v:v0+(v1-v0)*f+R()*80,r:14+R()*8,w:(R()-.5)*1.2});t+=(i0+(i1-i0)*f)*(0.5+R())*dens}}
  return POOPS;
}
function poopPos(p,e){const a=(e-p.t)/1000;return{x:p.x+Math.sin(a*3+p.w*5)*p.w*30,y:-40+p.v*a+120*a*a}}
function visiblePoops(){
  if(G.m!=="dodge"||G.ph==="free")return[];
  const e=Date.now()-G.st,out=[];if(e<0)return out;
  for(const p of poops()){if(p.t>e)break;const q=poopPos(p,e);if(q.y<H+60)out.push({x:q.x,y:q.y,r:p.r})}
  return out;
}
function poopHit(){
  for(const q of visiblePoops()){const cx=clamp(q.x,me.x+4,me.x+PW-4),cy=clamp(q.y,me.y+6,me.y+PH);if((q.x-cx)**2+(q.y-cy)**2<(q.r*.8)**2)return true}
  return false;
}

// ---------- remote smoothing ----------
// Each presence carries the sender's clock time. Remote players are drawn a little in the past
// (the delay grows when the connection gets bumpy), interpolating between real samples.
function addSample(o,pr){
  const rx=Date.now(),t=+pr.t||rx;
  o.offs.push(rx-t);if(o.offs.length>120)o.offs.shift();
  o.off=Math.min(...o.offs);
  const late=rx-t-o.off;o.jit=o.jit===undefined?late:o.jit*.9+late*.1;
  if(o.buf.length&&t<=o.buf[o.buf.length-1].t)return;
  o.buf.push({t,x:pr.x,y:pr.y,vx:+pr.vx||0,vy:+pr.vy||0,og:pr.og});
  if(o.buf.length>1){const g=t-o.buf[o.buf.length-2].t;if(g<400)o.gap=o.gap===undefined?g:o.gap*.85+g*.15}
  if(o.buf.length>60)o.buf.shift();
}
function interp(o){
  const b=o.buf;if(!b.length)return;
  const delay=clamp(Math.max(30,(o.gap||16)*1.1)+(o.jit||0)*1.5,30,300); // stay one update behind so there is always a sample on each side
  const rt=Date.now()-(o.off||0)-delay;
  let i=b.length-1;while(i>0&&b[i-1].t>rt)i--;
  const s1=b[i],s0=i>0?b[i-1]:null;
  if(s0&&rt>=s0.t&&rt<=s1.t){
    const u=(rt-s0.t)/Math.max(1,s1.t-s0.t);
    if(Math.abs(s1.x-s0.x)>300||Math.abs(s1.y-s0.y)>300){o.dx=s1.x;o.dy=s1.y;return}
    o.dx=s0.x+(s1.x-s0.x)*u;o.dy=s0.y+(s1.y-s0.y)*u;
  }else if(rt>s1.t){ // ran past the newest sample: coast briefly on its velocity
    const a=Math.min(.1,(rt-s1.t)/1000);
    o.dx=clamp(s1.x+s1.vx*a,0,worldW()-PW);o.dy=s1.og?s1.y:s1.y+s1.vy*a+GRAV*a*a/2;
  }else{o.dx=s1.x;o.dy=s1.y}
}

// ---------- fx ----------
function popup(x,y,text,color){fxPop(x,y,text,color)} // the word picks a drawing (fxart.js), it is not shown
function stars(x,y){for(let i=0;i<7;i++){const a=Math.random()*Math.PI*2;fx.push({kind:"spark",x,y,vx:Math.cos(a)*260,vy:Math.sin(a)*260-120,g:600,t:0,life:.6,color:i%2?"#ffcf3d":"#fff"})}}
function confetti(x,y){const cs=["#ffcf3d","#ff5a7a","#5ef0c0","#6ea8ff","#c78bff"];for(let i=0;i<40;i++){const a=-Math.PI/2+(Math.random()-.5)*2.2,v=300+Math.random()*500;fx.push({kind:"spark",x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:900,t:0,life:1.4,color:cs[i%5]})}}
let shakeUntil=0;
function impact(x,y){for(let i=0;i<9;i++){const a=Math.random()*Math.PI*2,v=220+Math.random()*260;fx.push({kind:"spark",x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:0,t:0,life:.22+Math.random()*.12,color:i%3?"#ffffff":"#ffcf3d"})}}
function boom(x,y){shakeUntil=performance.now()+350;const cs=["#ffcf3d","#ff9a4d","#ff5a6e","#ffffff"];for(let i=0;i<46;i++){const a=Math.random()*Math.PI*2,v=150+Math.random()*650;fx.push({kind:"spark",x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:500,t:0,life:.9,color:cs[i%4]})}popup(x,y-30,"펑!!","#ff9a4d")}
function stepFx(dt){for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.t+=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=(f.g||0)*dt;if(f.t>f.life)fx.splice(i,1)}}
