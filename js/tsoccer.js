"use strict";
// ================= ⚽ 탑다운 축구 =================
// Two teams, a ball everyone simulates locally (host is the referee: its ball, its keepers, its goals).
//  · dribble: walk into the ball
//  · 패스 (shove): auto-picks the teammate you're facing and leads them
//  · 슛 (grab, hold → release): power fills while held; aimed near the goal, the shot is pulled toward the
//    corner you're leaning to — more pull with more power, a little wild at full power
//  · goalkeepers are bots run by the host: track the ball, come off the line, read shots and dive (with a
//    human-ish reaction time), parry hard shots, catch soft ones and throw to a teammate
XKEYS.push("ts");XTOPICS.push("tsk");Object.assign(XOPT,{tw:120});G.opt=Object.assign({},XOPT,G.opt);
if(typeof HARD_CAP!=="undefined")HARD_CAP.tsoc=200;
const FB={X0:110,X1:1790,Y0:110,Y1:1050,GH:300,GD:64,BR:14};FB.GC=(FB.Y0+FB.Y1)/2;FB.GY0=FB.GC-FB.GH/2;FB.GY1=FB.GC+FB.GH/2;
const fbT=()=>[90,120,180].includes(G.opt.tw)?G.opt.tw:120,fbWin=()=>[3,5].includes(G.opt.win)?G.opt.win:3;
const fbTeam=p=>(G.tm&&G.tm[p])|0;
const fbAtk=t=>t===0?FB.X1:FB.X0; // the goal line a team shoots at (빨강 → right)
const fbOwn=t=>t===0?FB.X0:FB.X1;
let fbSeq=0;
// shared by the host and every bot it runs (a bot's xtL is its own copy, so this can't live there)
let FBS={k:0};const fbS=()=>{if(FBS.k!==G.st)FBS={k:G.st};return FBS};
function fbBall(){fbS();return FBS.ball||(FBS.ball={x:(FB.X0+FB.X1)/2,y:FB.GC,vx:0,vy:0,hz:0,vz:0,spin:0})}
function fbKeepers(){fbS();return FBS.kd||(FBS.kd=[0,1].map(k=>({x:k?FB.X1-30:FB.X0+30,y:FB.GC,st:0,dv:0,f:k?-1:1})))}

// ---------- ball physics (same on every screen) ----------
function fbStep(b,dt,ks,s){
  if(s&&s.hold){const k=ks[s.hold.k];if(k){b.x=k.x+(s.hold.k?-16:16);b.y=k.y+4;b.vx=b.vy=0}return}
  const fr=Math.pow(.36,dt);b.vx*=fr;b.vy*=fr;const sp=Math.hypot(b.vx,b.vy);if(sp<900)b.rk=false;if(sp<12){b.vx=b.vy=0}
  b.x+=b.vx*dt;b.y+=b.vy*dt;b.spin=(b.spin||0)+sp*dt/FB.BR;
  b.vz=(b.vz||0)-1600*dt;b.hz=Math.max(0,(b.hz||0)+b.vz*dt);if(b.hz<=0){if(b.vz<-160)b.vz=-b.vz*.4;else b.vz=0}
  const R=FB.BR,e=.72;
  const inMouth=y=>y>FB.GY0+R*.6&&y<FB.GY1-R*.6;
  // goals: once past the line the net holds it
  for(const [gx,sg] of [[FB.X0,-1],[FB.X1,1]]){const back=gx+sg*FB.GD;
    if(sg<0?b.x<gx:b.x>gx){if(sg<0?b.x<back+R:b.x>back-R){b.x=back-sg*R;b.vx=-b.vx*.25;b.vy*=.6}
      if(b.y<FB.GY0+R){b.y=FB.GY0+R;b.vy=Math.abs(b.vy)*.3}if(b.y>FB.GY1-R){b.y=FB.GY1-R;b.vy=-Math.abs(b.vy)*.3}}}
  // touchlines and the bits of goal line beside the goals
  if(b.y<FB.Y0+R){b.y=FB.Y0+R;b.vy=Math.abs(b.vy)*e}else if(b.y>FB.Y1-R){b.y=FB.Y1-R;b.vy=-Math.abs(b.vy)*e}
  if(b.x<FB.X0+R&&b.x>FB.X0-R&&!inMouth(b.y)){b.x=FB.X0+R;b.vx=Math.abs(b.vx)*e}
  if(b.x>FB.X1-R&&b.x<FB.X1+R&&!inMouth(b.y)){b.x=FB.X1-R;b.vx=-Math.abs(b.vx)*e}
  // posts
  for(const [px,py] of [[FB.X0,FB.GY0],[FB.X0,FB.GY1],[FB.X1,FB.GY0],[FB.X1,FB.GY1]]){let dx=b.x-px,dy=b.y-py;const d=Math.hypot(dx,dy),m=R+7;
    if(d<m&&d>.01){dx/=d;dy/=d;b.x=px+dx*m;b.y=py+dy*m;const vn=b.vx*dx+b.vy*dy;if(vn<0){b.vx-=1.7*vn*dx;b.vy-=1.7*vn*dy;b.post=performance.now()}}}
  // keepers: hard shots bounce off (parry), soft ones stop dead (the host turns that into a catch)
  for(let k=0;k<2;k++){const q=ks[k];if(!q||q.st===3)continue;const dive=q.st===1||q.st===2,rx=(dive?18:20)+R,ry=(dive?34:20)+R;
    const dx=b.x-q.x,dy=b.y-(q.y-6);if((dx/rx)**2+(dy/ry)**2>=1)continue;const out=k?-1:1,spd=Math.hypot(b.vx,b.vy);
    if(spd<520&&q.st!==1){b.vx=b.vy=0;b.x=q.x+out*(rx+1);b.caught=k}
    else{b.vx=Math.abs(b.vx)*.42*out+out*120;b.vy=b.vy*.35+(dy>=0?1:-1)*(140+Math.random()*160);b.x=q.x+out*(rx+2);b.par=k;b.vz=260}}
}
function fbApply(b,d){if(Math.hypot((+d.x||0)-b.x,(+d.y||0)-b.y)<150){b.x=+d.x;b.y=+d.y}
  const v=Math.hypot(+d.vx||0,+d.vy||0),m=v>1700?1700/v:1;b.vx=(+d.vx||0)*m;b.vy=(+d.vy||0)*m;
  b.rk=d.k===2;if(d.k===2)b.vz=Math.min(420,(+d.p||0)*380);else if(d.k===1)b.vz=Math.max(b.vz||0,90)}

// ---------- my touches, passes and shots ----------
const fbNear=()=>{const b=fbBall(),f=feet(me.x,me.y);return Math.hypot(b.x-f.x,b.y-f.y)<FR+FB.BR+30};
let fbMouseT=0;addEventListener("pointermove",e=>{if(e.pointerType==="mouse")fbMouseT=performance.now()});
function fbAim(){const f=feet(me.x,me.y);
  if(!BOT&&typeof mouse!=="undefined"&&mouse.has&&performance.now()-fbMouseT<2500){const dx=mouse.x-f.x,dy=mouse.y-f.y,l=Math.hypot(dx,dy)||1;return{x:dx/l,y:dy/l}}
  const d=me.dir||{x:fbTeam(myPeer)===0?1:-1,y:0},l=Math.hypot(d.x,d.y)||1;return{x:d.x/l,y:d.y/l}}
function fbInput(){if(tdJoy&&Math.hypot(tdJoy.x,tdJoy.y)>.2)return true;return!BOT&&(keys.left||keys.right||tdK.up||tdK.down)}
function fbSend(b,vx,vy,k,p){const d={x:Math.round(b.x),y:Math.round(b.y),vx:Math.round(vx),vy:Math.round(vy),k,p:+(p||0).toFixed(2),q:++fbSeq};
  fbApply(b,d);xtL.kq=d.q;xtL.kt=performance.now();toHost("tsk",d)}
// where a shot from (fx,fy) aimed along d with power p ends up on the goal line (the corner pull lives here)
function fbShotTarget(fx,fy,d,p,team,jit){
  const gx=fbAtk(team),sg=team===0?1:-1,tx=gx-fx,ty=FB.GC-fy,dist=Math.hypot(tx,ty);
  const off=Math.atan2(Math.sin(Math.atan2(d.y,d.x)-Math.atan2(ty,tx)),Math.cos(Math.atan2(d.y,d.x)-Math.atan2(ty,tx)));
  if(Math.abs(off)>1.05||d.x*sg<.05||dist>1250)return null;
  const raw=clamp(fy+d.y*(tx/(Math.abs(d.x)<.05?.05*sg:d.x)),FB.GY0-90,FB.GY1+90);
  const side=Math.abs(raw-FB.GC)<6?(off>=0?1:-1):Math.sign(raw-FB.GC),corner=FB.GC+side*(FB.GH/2-32);
  const w=clamp(.3+.6*p,0,.9)*(1-clamp((dist-650)/650,0,1)*.6);
  let y=raw+(corner-raw)*w;if(jit&&p>.9)y+=(Math.random()-.5)*60*(p-.9)/.1;
  return{x:gx+sg*30,y}}
function fbShoot(d,p){const b=fbBall(),f=feet(me.x,me.y);if(!fbCan()||G.ts&&G.ts.hold)return;fbRelease(true);
  const t=fbShotTarget(b.x,b.y,d,p,fbTeam(myPeer),true);let dx=d.x,dy=d.y;if(t){dx=t.x-b.x;dy=t.y-b.y;const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l}
  const sp=620+p*980;fbSend(b,dx*sp,dy*sp,2,p);me.shoveT=performance.now();
  popup(f.x,f.y-70,p>.85?"슛!!":"슛!","#ffcf3d");if(typeof sfx==="function")sfx("throw",.8)}
// how safe a pass from f to g is: lane = closest opponent to the ball's path, open = closest opponent to g
function fbLane(f,g,team){let lane=1e9,open=1e9;const vx=g.x-f.x,vy=g.y-f.y,L2=vx*vx+vy*vy||1;
  for(const o of allPeers()){if(fbTeam(o)===team)continue;const h=o===myPeer?feet(me.x,me.y):fOfFB(o);if(!h)continue;open=Math.min(open,Math.hypot(h.x-g.x,h.y-g.y));
    const u=((h.x-f.x)*vx+(h.y-f.y)*vy)/L2;if(u>.04&&u<.96)lane=Math.min(lane,Math.hypot(f.x+vx*u-h.x,f.y+vy*u-h.y))}
  return{lane,open}}
const fbLead=(p,t)=>{if(p===myPeer)return{x:me.vx*t,y:me.vy*t};const o=others.get(p);return o&&o.p?{x:(+o.p.vx||0)*t,y:(+o.p.vy||0)*t}:{x:0,y:0}};
const fbIn=(x,y)=>({x:clamp(x,FB.X0+30,FB.X1-30),y:clamp(y,FB.Y0+30,FB.Y1-30)});
// the teammate a human means: inside the aim cone, open and with a clear lane preferred
function fbPassTo(){const f=feet(me.x,me.y),d=fbAim(),t=fbTeam(myPeer);let best=null,bs=-1e9;
  for(const p of allPeers()){if(p===myPeer||fbTeam(p)!==t)continue;const g=fOfFB(p);if(!g)continue;const dx=g.x-f.x,dy=g.y-f.y,l=Math.hypot(dx,dy);if(l<70||l>1150)continue;
    const c=(dx*d.x+dy*d.y)/l;if(c<.3)continue;const {lane,open}=fbLane(f,g,t);const sc=c*1.4-l/1500+Math.min(lane,140)/350+Math.min(open,240)/600;if(sc>bs){bs=sc;best={p,g}}}
  return best}
// a ground pass to a point: arrives soft enough to be controlled
function fbKickTo(x,y,through){const b=fbBall(),dx=x-b.x,dy=y-b.y,l=Math.hypot(dx,dy)||1,v=clamp(l*(through?1.6:2.0),460,1250);
  fbRelease(true);fbSend(b,dx/l*v,dy/l*v,1,0);const now=performance.now();me.shoveT=now;me.pmT=now+1300; // pass and move: a burst for the one-two
  if(typeof sfx==="function")sfx("shove",.6)}
// through ball: into the space the receiver is running into (or just ahead of them toward goal)
function fbThroughPt(p,g){const sg=fbTeam(p)===0?1:-1,ld=fbLead(p,1);let x=g.x+ld.x,y=g.y+ld.y;if(Math.hypot(ld.x,ld.y)<120)x+=sg*190;return fbIn(x,y)}
function fbPass(through){if(!fbCan()||G.ts&&G.ts.hold)return;const b=fbBall(),d=fbAim(),m=fbPassTo();
  if(m){const q=through?fbThroughPt(m.p,m.g):fbIn(m.g.x+fbLead(m.p,.35).x,m.g.y+fbLead(m.p,.35).y);fbKickTo(q.x,q.y,through);if(through)popup(b.x,b.y-60,"스루!","#7be07a")}
  else{const r=through?560:380,q=fbIn(b.x+d.x*r,b.y+d.y*r);fbKickTo(q.x,q.y,through)}}
// 제치기: a quick side-step with the ball glued on; for a moment nobody can poke or tackle it off you
function fbSkill(dir){const now=performance.now();if(!fbMine()||now<(me.skCd||0)||me.s!=="ok")return false;
  let d=dir;if(!d){const i=fbInput()&&tdJoy?{x:tdJoy.x,y:tdJoy.y}:null,k={x:(keys.right?1:0)-(keys.left?1:0),y:(tdK.down?1:0)-(tdK.up?1:0)},f=me.dir||{x:1,y:0};
    d=i&&Math.hypot(i.x,i.y)>.2?i:(k.x||k.y)?k:{x:-f.y,y:f.x}}
  const l=Math.hypot(d.x,d.y)||1;d={x:d.x/l,y:d.y/l};me.skCd=now+1700;me.skT=now+500;me.dashEnd=now+190;me.vx=d.x*SPEED*1.95;me.vy=d.y*SPEED*1.95;me.dir=d;
  const f=feet(me.x,me.y);for(let i=0;i<8;i++)fx.push({kind:"spark",x:f.x-d.x*16+(Math.random()-.5)*24,y:f.y-4+(Math.random()-.5)*10,vx:-d.x*140,vy:-d.y*140,g:0,t:0,life:.3,color:"#ffffff"});
  popup(f.x,f.y-90,"제치기!","#ffffff");if(typeof sfx==="function")sfx("throw",.5);me.dsT=0;return true}
// ---------- possession: touch the ball and it's yours; it sticks to your feet until you pass, shoot, get
// tackled or an opponent pokes it away. Everyone's screen glues the ball to the owner, and the owner gets a
// team-coloured ring + arrow, so who has it is never a guess.
const fbOwner=()=>{fbS();if(isHost&&G.ts)return G.ts.gl>=0||G.ts.hold?null:G.ts.own||null;return FBS.own||null},fbMine=()=>{const o=fbOwner();return!!o&&o===myPeer};
const fbCan=()=>fbMine()||(!fbOwner()&&fbNear()); // may I pass / shoot right now
function fbDirOf(p){if(p===myPeer){const d=me.dir||{x:me.f||1,y:0},l=Math.hypot(d.x,d.y)||1;return{x:d.x/l,y:d.y/l}}
  const o=others.get(p),od=FBS.odir||(FBS.odir={});if(o&&o.p){const vx=+o.p.vx||0,vy=+o.p.vy||0,l=Math.hypot(vx,vy);if(l>50)od[p]={x:vx/l,y:vy/l}}
  return od[p]||{x:o&&o.p&&o.p.f<0?-1:1,y:0}}
function fbFoot(p){const q=p===myPeer?{x:me.x,y:me.y}:posOf(p);if(!q)return null;const f=feet(q.x,q.y),d=fbDirOf(p),R=FB.BR,r=FR+R+4;
  let x=f.x+d.x*r,y=f.y+d.y*r;y=clamp(y,FB.Y0+R,FB.Y1-R);if(y<FB.GY0||y>FB.GY1)x=clamp(x,FB.X0+R,FB.X1-R);return{x,y}}
function fbRelease(kick){const now=performance.now();if(fbMine()){FBS.own=null;xtL.relQ=fbSeq+1;if(!kick){const b=fbBall();fbSend(b,me.vx*.8,me.vy*.8,4,0)}}me.ftc=now+(kick?320:450)}
// touching the ball: take it if it's loose, poke it off an opponent (the host decides who wins a poke)
function fbClaim(now){const b=fbBall(),s=G.ts;if(!s||s.gl>=0||s.hold||now<(me.ftc||0)||fbMine()||me.s!=="ok")return;const own=fbOwner();
  if(own&&fbTeam(own)===fbTeam(myPeer))return;const f=feet(me.x,me.y);if(Math.hypot(b.x-f.x,b.y-f.y)>FR+FB.BR+8)return;
  if(!own&&b.rk&&Math.hypot(b.vx,b.vy)>950)return; // a rocket goes past you, not into your pocket
  me.ftc=now+(own?260:140);fbSend(b,b.vx,b.vy,3,0);if(!own){FBS.own=myPeer;FBS.ownT=now}}
// I have it: keep it on my front foot and tell the host where it is
function fbDribble(dt,now){const b=fbBall();if(me.s!=="ok"){fbRelease(false);return}const t=fbFoot(myPeer);if(!t)return;
  if(Math.hypot(b.x-t.x,b.y-t.y)>130){fbRelease(false);return}const k=Math.min(1,dt*(now<(me.skT||0)?32:18));b.x+=(t.x-b.x)*k;b.y+=(t.y-b.y)*k;b.vx=me.vx;b.vy=me.vy;b.hz=0;b.vz=0;
  if(now-(me.dsT||0)>80){me.dsT=now;const d={x:Math.round(b.x),y:Math.round(b.y),vx:Math.round(me.vx),vy:Math.round(me.vy),k:3,q:++fbSeq};if(now<(me.skT||0))d.sk=1;xtL.kq=d.q;xtL.kt=now;toHost("tsk",d)}}
// charge: hold 슛 near the ball, release to fire (power fills in 0.75 s, then stays full)
const fbPow=()=>xtL.ch?clamp((performance.now()-xtL.ch)/750,0,1):0;
const _pressFB=press;
press=function(a,down){
  if(G.m==="tsoc"&&G.ph==="play"&&tdOn()&&entered&&!isOut(myPeer)){
    if(a==="grab"){if(down){if(fbCan()&&!frozen()){xtL.ch=performance.now();return}}else if(xtL.ch){const p=fbPow();xtL.ch=0;fbShoot(fbAim(),Math.max(.12,p));return}}
    if(a==="shove"){if(down){if(fbCan()&&!frozen()){xtL.pc=performance.now();return}
        const o=fbOwner();if(o&&o!==myPeer&&fbTeam(o)===fbTeam(myPeer)){if(performance.now()-(xtL.callT||0)>900){xtL.callT=performance.now();toHost("tsk",{k:5,q:++fbSeq})}return}}
      else if(xtL.pc){const held=performance.now()-xtL.pc;xtL.pc=0;fbPass(held>280);return}}
    if(a==="jump"&&down&&fbMine()){fbSkill();return}}
  return _pressFB(a,down)};

// ---------- host: keepers, goals, kick-offs ----------
function fbKeeperAI(s,b,dt,now){const L=lvl(),react=[.27,.21,.15][L],dspd=[540,620,720][L],err=[30,18,9][L];
  const K=FBS.ks||(FBS.ks=[0,1].map(k=>({x:k?FB.X1-30:FB.X0+30,y:FB.GC,vx:0,vy:0,st:0,dv:0,until:0,rt:0,err:0,sv:0})));
  for(let k=0;k<2;k++){const q=K[k],gx=k?FB.X1:FB.X0,out=k?-1:1,home=gx+out*30;
    if(q.st===3){if(now>q.until){q.st=0;const team=k;let best=null,bs=-1e9;for(const p of allPeers()){if(fbTeam(p)!==team)continue;const g=fOfFB(p);if(!g)continue;const ahead=(g.x-q.x)*out,dd=Math.hypot(g.x-q.x,g.y-q.y);if(ahead<60||dd>1000)continue;const sc=-Math.abs(dd-450)/300+Math.random()*.8;if(sc>bs){bs=sc;best=g}}
        const tx=best?best.x:q.x+out*700,ty=best?best.y:FB.GC+(Math.random()-.5)*500,dx=tx-b.x,dy=ty-b.y,l=Math.hypot(dx,dy)||1,v=clamp(l*1.35,500,1050);
        s.hold=null;b.x=q.x+out*40;b.vx=dx/l*v;b.vy=dy/l*v;b.vz=320;s.lt=null;q.until=now+500}continue}
    if(q.st===1){q.x+=q.vx*dt;q.y+=q.vy*dt;q.y=clamp(q.y,FB.GY0-30,FB.GY1+30);if(now>q.until){q.st=2;q.until=now+550;q.vx=q.vy=0}continue}
    if(q.st===2){if(now>q.until)q.st=0;continue}
    // read the ball: coming at my goal fast → where does it cross the line, and can I get there?
    const toward=(b.vx*out)<-150,tl=toward?(b.x-gx)/(-b.vx):9;let yl=b.y+b.vy*tl;
    for(let i=0;i<3;i++){if(yl<FB.Y0)yl=2*FB.Y0-yl;if(yl>FB.Y1)yl=2*FB.Y1-yl}
    const spd=Math.hypot(b.vx,b.vy),shot=toward&&tl<1.6&&yl>FB.GY0-50&&yl<FB.GY1+50&&spd>200;
    if(shot&&!q.sv){q.sv=1;q.rt=now+(react+clamp((spd-1150)/7000,0,.07))*1000*(.85+Math.random()*.35);q.err=(Math.random()-.5)*2*err}
    if(!shot)q.sv=0;
    let tx=home,ty=FB.GC+(b.y-FB.GC)*.55;
    const bd=Math.hypot(b.x-gx,b.y-FB.GC);if(bd<430)tx=home+out*clamp((430-bd)*.25,0,75); // narrow the angle
    if(shot){if(now<q.rt){tx=q.x;ty=q.y}else{ty=yl+q.err;tx=home;
      const need=Math.abs(ty-q.y);if(need>34&&spd>600&&tl<.5){q.st=1;q.dv=Math.sign(ty-q.y);const T=Math.min(.42,need/dspd+.06);q.vy=q.dv*dspd;q.vx=out*60;q.until=now+T*1000;continue}}}
    ty=clamp(ty,FB.GY0+8,FB.GY1-8);
    // a loose ball in the box: go and claim it
    if(!shot&&spd<300&&Math.abs(b.x-gx)<220&&b.y>FB.GY0-110&&b.y<FB.GY1+110&&!s.gl0){tx=clamp(b.x,Math.min(gx+out*20,gx+out*220),Math.max(gx+out*20,gx+out*220));ty=b.y}
    const dx=tx-q.x,dy=ty-q.y,l=Math.hypot(dx,dy),v=shot?420:300;if(l>2){const m=Math.min(l,v*dt);q.x+=dx/l*m;q.y+=dy/l*m}}
  return K}
const fOfFB=p=>{const q=posOf(p);return q?feet(q.x,q.y):null};
function fbKickoff(s){const b=fbBall();Object.assign(b,{x:(FB.X0+FB.X1)/2,y:FB.GC,vx:0,vy:0,hz:0,vz:0});s.hold=null;s.lt=null;s.own=null;FBS.own=null;s.gl=-1;s.ko=(s.ko|0)+1;
  if(FBS.ks)FBS.ks.forEach((q,k)=>Object.assign(q,{x:k?FB.X1-30:FB.X0+30,y:FB.GC,st:0,sv:0}))}
function fbOver(s){const [a,c]=s.sc,w=a===c?-1:a>c?0:1,sc=Object.entries(s.gs||{}).sort((x,y)=>y[1]-x[1]);
  const L=[w<0?{n:"무승부!",v:`${a} : ${c}`}:{n:`${TEAMNAME[w]}팀 승리!`,v:`${a} : ${c}`}];for(const [p,n] of sc.slice(0,4))L.push({n:peerName(p),v:`⚽ ${n}골`});
  G.win=w<0?2:w;hostEnd(L,w<0?"⚽ 무승부!":`⚽ ${TEAMNAME[w]}팀 승리!`)}

// ---------- drawing ----------
function fbFloor(){const {X0,X1,Y0,Y1,GY0,GY1,GD,GC}=FB;
  ctx.fillStyle="#2f7a3a";ctx.fillRect(0,0,1900,1160);
  const n=14,bw=(X1-X0)/n;for(let i=0;i<n;i++){ctx.fillStyle=i%2?"#4fb15a":"#47a653";ctx.fillRect(X0+i*bw,Y0,bw+1,Y1-Y0)}
  ctx.fillStyle="rgba(0,0,0,.12)";ctx.fillRect(0,0,1900,Y0-30);
  // nets (on the ground, behind the line)
  for(const [gx,sg] of [[X0,-1],[X1,1]]){const x=sg<0?gx-GD:gx;ctx.fillStyle="rgba(20,30,40,.45)";ctx.fillRect(x,GY0,GD,GY1-GY0);
    ctx.strokeStyle="rgba(255,255,255,.35)";ctx.lineWidth=1.5;ctx.beginPath();for(let yy=GY0;yy<=GY1;yy+=16){ctx.moveTo(x,yy);ctx.lineTo(x+GD,yy)}for(let xx=x;xx<=x+GD;xx+=16){ctx.moveTo(xx,GY0);ctx.lineTo(xx,GY1)}ctx.stroke()}
  ctx.strokeStyle="rgba(255,255,255,.9)";ctx.lineWidth=5;ctx.strokeRect(X0,Y0,X1-X0,Y1-Y0);
  const mx=(X0+X1)/2;ctx.beginPath();ctx.moveTo(mx,Y0);ctx.lineTo(mx,Y1);ctx.stroke();ctx.beginPath();ctx.arc(mx,GC,120,0,7);ctx.stroke();
  ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(mx,GC,7,0,7);ctx.fill();
  for(const [gx,sg] of [[X0,1],[X1,-1]]){const bx=sg>0?gx:gx-250;ctx.strokeRect(bx,GC-260,250,520);const sx=sg>0?gx:gx-90;ctx.strokeRect(sx,GC-170,90,340);
    ctx.beginPath();ctx.arc(gx+sg*170,GC,6,0,7);ctx.fill();ctx.beginPath();ctx.arc(gx+sg*170,GC,95,sg>0?-.93:Math.PI-.93,sg>0?.93:Math.PI+.93);ctx.stroke()}
  ctx.lineWidth=4;for(const [cx,cy,a0] of [[X0,Y0,0],[X1,Y0,Math.PI/2],[X1,Y1,Math.PI],[X0,Y1,-Math.PI/2]]){ctx.beginPath();ctx.arc(cx,cy,22,a0,a0+Math.PI/2);ctx.stroke()}}
// the owner's ring: a team-coloured disc under the feet, spinning ticks, and an arrow the way they're dribbling
function fbOwnRing(p,t){const q=p===myPeer?{x:me.x,y:me.y}:posOf(p);if(!q)return;const f=feet(q.x,q.y),c=TEAM[fbTeam(p)],d=fbDirOf(p),pul=1+Math.sin(t*8)*.06;
  ctx.save();ctx.translate(f.x,f.y);ctx.scale(1,.45);
  const r=56*pul;ctx.fillStyle=c;ctx.globalAlpha=.45;ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.fill();ctx.globalAlpha=1;
  ctx.lineWidth=11;ctx.strokeStyle="#000";ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.stroke();ctx.lineWidth=7;ctx.strokeStyle=c;ctx.stroke();
  ctx.strokeStyle="#fff";ctx.lineWidth=4;for(let i=0;i<6;i++){const a=t*2.4+i*Math.PI/3;ctx.beginPath();ctx.arc(0,0,r,a,a+.34);ctx.stroke()}
  const a=Math.atan2(d.y/.45,d.x);ctx.rotate(a);ctx.fillStyle="#000";ctx.beginPath();ctx.moveTo(100,0);ctx.lineTo(68,-24);ctx.lineTo(68,24);ctx.closePath();ctx.fill();
  ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(92,0);ctx.lineTo(72,-15);ctx.lineTo(72,15);ctx.closePath();ctx.fill();ctx.restore()}
// above the owner's head: a bouncing team-coloured pin with the ball in it
function fbOwnPin(c,t){const x=c.gx+PW/2,y=c.gy-(c.z||0)-86+Math.sin(t*7)*4,col=TEAM[fbTeam(c.peer)];
  ctx.fillStyle="#000";ctx.beginPath();ctx.arc(x,y,17,0,7);ctx.fill();ctx.beginPath();ctx.moveTo(x-10,y+10);ctx.lineTo(x+10,y+10);ctx.lineTo(x,y+26);ctx.closePath();ctx.fill();
  ctx.fillStyle=col;ctx.beginPath();ctx.arc(x,y,13.5,0,7);ctx.fill();ctx.beginPath();ctx.moveTo(x-7,y+9);ctx.lineTo(x+7,y+9);ctx.lineTo(x,y+21);ctx.closePath();ctx.fill();
  ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(x,y,8.5,0,7);ctx.fill();ctx.fillStyle="#1b1b24";ctx.beginPath();ctx.arc(x,y,3.4,0,7);ctx.fill();for(let i=0;i<5;i++){const a=i*1.2566-1.57;ctx.beginPath();ctx.arc(x+Math.cos(a)*7.5,y+Math.sin(a)*7.5,2.2,0,7);ctx.fill()}}
function fbDrawBall(b){const x=b.x,y=b.y,h=b.hz||0,R=FB.BR,own=fbOwner();
  if(own){const c=TEAM[fbTeam(own)],t=performance.now()/1000;ctx.save();ctx.globalAlpha=.6+Math.sin(t*10)*.25;ctx.strokeStyle="#000";ctx.lineWidth=8;ctx.beginPath();ctx.arc(x,y-R-h+4,R+9,0,7);ctx.stroke();ctx.strokeStyle=c;ctx.lineWidth=4.5;ctx.stroke();ctx.restore()}
  ctx.fillStyle="rgba(0,0,0,.3)";ctx.beginPath();ctx.ellipse(x,y+3,R*(1-Math.min(.4,h/200)),R*.42,0,0,7);ctx.fill();
  const cy=y-R-h+4;ctx.fillStyle="#000";ctx.beginPath();ctx.arc(x,cy,R+3,0,7);ctx.fill();ctx.fillStyle="#fbfbfb";ctx.beginPath();ctx.arc(x,cy,R,0,7);ctx.fill();
  ctx.save();ctx.beginPath();ctx.arc(x,cy,R,0,7);ctx.clip();ctx.fillStyle="#1b1b24";const a=b.spin||0;
  for(let i=0;i<5;i++){const t=a+i*1.2566,px=x+Math.cos(t)*R*.95,py=cy+Math.sin(t*1.3)*R*.6;ctx.beginPath();ctx.arc(px,py,R*.32,0,7);ctx.fill()}
  ctx.beginPath();ctx.arc(x+Math.cos(a*.7)*R*.2,cy+Math.sin(a*.9)*R*.15,R*.36,0,7);ctx.fill();ctx.restore();
  ctx.fillStyle="rgba(255,255,255,.7)";ctx.beginPath();ctx.arc(x-R*.35,cy-R*.4,R*.22,0,7);ctx.fill()}
function fbDrawKeeper(k,q,t){const gx=q.x-PW/2,gy=q.y-PH+8,c={f:k?-1:1,s:"ok",color:k?"#7fd4ff":"#ffa37a",name:"골키퍼",moving:Math.abs(q.mv||0)>20,og:1,sp:-1e9,npc:1,peer:"__gk"+k,x:gx,y:gy,gx,gy,z:0,noSh:true};
  ctx.fillStyle="rgba(0,0,0,.3)";ctx.beginPath();ctx.ellipse(q.x,q.y,PW*.6,8,0,0,7);ctx.fill();
  const lay=q.st===1||q.st===2;ctx.save();if(lay){ctx.translate(q.x,q.y-PH/2);ctx.rotate((q.dv||1)*(k?-1:1)*1.25*(q.st===1?1:.9));ctx.translate(-q.x,-(q.y-PH/2))}
  drawChar(ctx,c,t);
  // big gloves
  const hx=q.x,hy=gy+PH*.55,sp=lay?0:Math.sin(t*6+k)*2;for(const s of [-1,1]){ctx.fillStyle="#000";ctx.beginPath();ctx.arc(hx+s*(PW*.62),hy+sp*s,10,0,7);ctx.fill();ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(hx+s*(PW*.62),hy+sp*s,7.5,0,7);ctx.fill();ctx.fillStyle=k?"#4fa3ff":"#ff5a6e";ctx.fillRect(hx+s*(PW*.62)-7,hy+sp*s+2,14,3)}
  ctx.restore()}
function fbDrawPost(p){ctx.fillStyle="#000";ctx.fillRect(p.x-6,p.y-44,12,48);ctx.fillStyle="#f4f4f8";ctx.fillRect(p.x-4,p.y-42,8,44);ctx.fillStyle="rgba(0,0,0,.15)";ctx.fillRect(p.x+1,p.y-42,3,44)}
function fbTop(){const {X0,X1,GY0,GY1,GD}=FB;
  for(const [gx,sg] of [[X0,-1],[X1,1]]){ctx.fillStyle="rgba(255,255,255,.16)";ctx.fillRect(sg<0?gx-GD:gx,GY0-42,GD,GY1-GY0);
    ctx.fillStyle="#000";ctx.fillRect(gx-5,GY0-46,10,GY1-GY0+8);ctx.fillStyle="#f4f4f8";ctx.fillRect(gx-3,GY0-44,6,GY1-GY0+4)}
  // charging: power ring + where it'll go
  if(xtL.ch&&entered&&!isOut(myPeer)){const p=fbPow(),f=feet(me.x,me.y),b=fbBall(),d=fbAim(),tg=fbShotTarget(b.x,b.y,d,p,fbTeam(myPeer),false);
    ctx.lineWidth=7;ctx.strokeStyle="#000";ctx.beginPath();ctx.arc(f.x,f.y-30,40,-Math.PI/2,-Math.PI/2+p*Math.PI*2);ctx.stroke();
    ctx.lineWidth=4;ctx.strokeStyle=p>.88?"#ff5a6e":p>.55?"#ffcf3d":"#7be07a";ctx.stroke();
    if(tg){ctx.setLineDash([10,10]);ctx.strokeStyle="rgba(255,255,255,.55)";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(tg.x,tg.y);ctx.stroke();ctx.setLineDash([]);
      ctx.fillStyle="#000";ctx.beginPath();ctx.arc(tg.x,tg.y,12,0,7);ctx.fill();ctx.fillStyle="#ffcf3d";ctx.beginPath();ctx.arc(tg.x,tg.y,8,0,7);ctx.fill()}
    else{ctx.strokeStyle="rgba(255,255,255,.5)";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(b.x+d.x*160,b.y+d.y*160);ctx.stroke()}}
  if(xtL.pc&&fbCan()&&performance.now()-xtL.pc>280){const m=fbPassTo(),b=fbBall();if(m){const q=fbThroughPt(m.p,m.g);ctx.setLineDash([12,10]);ctx.strokeStyle="#7be07a";ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(q.x,q.y);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle="#000";ctx.beginPath();ctx.arc(q.x,q.y,11,0,7);ctx.fill();ctx.fillStyle="#7be07a";ctx.beginPath();ctx.arc(q.x,q.y,7,0,7);ctx.fill()}}
  // near the ball: who a pass would go to
  if(entered&&!isOut(myPeer)&&fbCan()&&!xtL.ch&&G.ph==="play"){const m=fbPassTo();if(m){ctx.strokeStyle="rgba(255,255,255,.8)";ctx.lineWidth=3;ctx.setLineDash([6,8]);ctx.beginPath();ctx.ellipse(m.g.x,m.g.y,30,12,0,0,7);ctx.stroke();ctx.setLineDash([])}}}
// rocks double as the ball / keepers / posts so they sort with everyone (and players bump into them)
const _drawRockFB=drawRock;
drawRock=function(k){if(k.fb)return fbDrawBall(fbBall());if(k.gk!==undefined)return fbDrawKeeper(k.gk,fbKeepers()[k.gk],performance.now()/1000);if(k.fpost)return fbDrawPost(k);return _drawRockFB(k)};
const _drawWallFB=drawWall;drawWall=function(w){if(w.inv)return;return _drawWallFB(w)};
function fbMini(){const s=G.ts;if(!s)return;const mw=210,mh=mw*(FB.Y1-FB.Y0+80)/(FB.X1-FB.X0+160),x0=W-mw-16,y0=60,sx=mw/(FB.X1-FB.X0+160),ox=FB.X0-80,oy=FB.Y0-40;
  ctx.fillStyle="#000";roundRect(ctx,x0-4,y0-4,mw+8,mh+8,10);ctx.fill();ctx.fillStyle="#3f9a4b";roundRect(ctx,x0,y0,mw,mh,7);ctx.fill();
  ctx.strokeStyle="rgba(255,255,255,.7)";ctx.lineWidth=1.5;ctx.strokeRect(x0+(FB.X0-ox)*sx,y0+(FB.Y0-oy)*sx,(FB.X1-FB.X0)*sx,(FB.Y1-FB.Y0)*sx);
  const mx=x0+((FB.X0+FB.X1)/2-ox)*sx;ctx.beginPath();ctx.moveTo(mx,y0+(FB.Y0-oy)*sx);ctx.lineTo(mx,y0+(FB.Y1-oy)*sx);ctx.stroke();
  for(const [gx,c] of [[FB.X0,TEAM[0]],[FB.X1,TEAM[1]]]){ctx.fillStyle=c;ctx.fillRect(x0+(gx-ox)*sx-3,y0+(FB.GY0-oy)*sx,6,FB.GH*sx)}
  const dot=(x,y,c,r)=>{ctx.fillStyle="#000";ctx.beginPath();ctx.arc(x0+(x-ox)*sx,y0+(y-oy)*sx,r+1.5,0,7);ctx.fill();ctx.fillStyle=c;ctx.beginPath();ctx.arc(x0+(x-ox)*sx,y0+(y-oy)*sx,r,0,7);ctx.fill()};
  for(const p of allPeers()){const g=fOfFB(p);if(!g)continue;if(p===fbOwner())dot(g.x,g.y,"#fff",7);dot(g.x,g.y,p===myPeer?"#ffcf3d":TEAM[fbTeam(p)],p===myPeer?5:4)}
  fbKeepers().forEach((q,k)=>dot(q.x,q.y,k?"#7fd4ff":"#ffa37a",3.5));const b=fbBall();dot(b.x,b.y,"#fff",3.5)}

addMode("tsoc",{name:"탑다운 축구",icon:"🥅",desc:"패스 주고받고 구석으로 슛! 골키퍼는 봇이 막아 (탑다운 · 팀전)",min:1,team:true,
  opts:[{k:"tw",label:"시간",vals:[90,120,180],fmt:v=>v+"초"},{k:"win",label:"목표",vals:[3,5],fmt:v=>v+"골"}],
  keys:["⚽ WASD 이동 · 공에 닿으면 내 공 · ",{k:"shove"}," 패스 (꾹=스루패스, 공 없으면 패스 요청) · ",{k:"grab"}," 꾹→슛 · ","Space 제치기 · 등지고 있으면 잘 안 뺏겨"]},{key:"ts",td:true,
  cfg:{spd:.85,r:FR,dcd:()=>1500},
  make(){const {X0,X1,GY0,GY1,GD}=FB,walls=[],rocks=[];
    for(const [gx,sg] of [[X0,-1],[X1,1]]){const x=sg<0?gx-GD-14:gx;
      walls.push({x:sg<0?gx-GD:gx,y:GY0-14,w:GD,h:10,z:8,top:"#e8e8f0",side:"#b8b8c8"},{x:sg<0?gx-GD:gx,y:GY1+4,w:GD,h:10,z:8,top:"#e8e8f0",side:"#b8b8c8"},{x:sg<0?gx-GD-10:gx+GD,y:GY0-14,w:10,h:GY1-GY0+28,z:8,top:"#e8e8f0",side:"#b8b8c8"});
      walls.push({x:sg<0?gx-10:gx,y:GY0,w:10,h:GY1-GY0,z:0,inv:1}); // players stay out of the goals
      rocks.push({x:gx,y:GY0-2,r:6,fpost:1},{x:gx,y:GY1+2,r:6,fpost:1})}
    rocks.push(FBS.ballRock={x:(X0+X1)/2,y:FB.GC,r:-99,fb:1}); /* drawn & sorted like a rock, but nobody bumps into it (it used to shove the carrier back on every turn) */FBS.gkRock=[0,1].map(k=>{const r={x:k?X1-30:X0+30,y:FB.GC,r:22,gk:k};rocks.push(r);return r});
    return{id:"pitch",w:1900,h:1160,walls,rocks,void:"#22602c",floor:fbFloor,top:fbTop,spawn:()=>({x:950-PW/2,y:FB.GC-PH})}},
  arena(){return tdMap()},
  start(){G.ts={b:[0,0,0,0],sc:[0,0],gl:-1,glT:0,ko:0,q:{},gs:{},ks:[],hold:null,lt:null,own:null,ev:null,end:G.st+fbT()*1000,t:0};FBS={k:G.st};fbKickoff(G.ts)},
  host(){const s=G.ts;if(!s)return;const now=Date.now(),b=fbBall(),pn=performance.now(),dt=Math.min(.05,(pn-(xtL.hl||pn))/1000);xtL.hl=pn;
    const K=fbKeeperAI(s,b,dt,now);
    if(s.own&&(now-(s.ownT||0)>400||s.gl>=0||s.hold))s.own=null;FBS.own=s.own;
    if(b.caught!==undefined){const k=b.caught;delete b.caught;if(s.gl<0&&!s.hold){K[k].st=3;K[k].until=now+900;s.hold={k};s.own=null;s.ev={t:"catch",k,at:now}}}
    if(b.par!==undefined){const k=b.par;delete b.par;if(s.gl<0)s.ev={t:"save",k,at:now}}
    if(s.gl<0&&now>=G.st){const R=FB.BR,inM=b.y>FB.GY0&&b.y<FB.GY1;
      const sc=b.x<FB.X0-R*.6&&inM?1:b.x>FB.X1+R*.6&&inM?0:-1;
      if(sc>=0){s.sc[sc]++;s.gl=sc;s.glT=now;const lt=s.lt&&fbTeam(s.lt)===sc?s.lt:null;s.gsc=lt;s.og=s.lt&&!lt?s.lt:null;if(lt)s.gs[lt]=(s.gs[lt]|0)+1;
        if(s.sc[sc]>=fbWin()){s.b=[b.x|0,b.y|0,0,0];fbOver(s);return}}}
    else if(s.gl>=0&&now-s.glT>2400)fbKickoff(s);
    if(s.ko===undefined)s.ko=0;
    s.ks=K.map(q=>[Math.round(q.x),Math.round(q.y),q.st,q.dv|0]);
    s.b=[Math.round(b.x),Math.round(b.y),Math.round(b.vx),Math.round(b.vy)];s.t=now;
    if(now>=s.end&&s.gl<0)fbOver(s)},
  timeup(){if(G.ts)fbOver(G.ts)},
  on(topic,from,d){const s=G.ts;if(topic!=="tsk"||!s||s.gl>=0||s.hold||Date.now()<G.st)return;
    if(d.k===5){if(s.own&&s.own!==from&&fbTeam(s.own)===fbTeam(from)){s.call={p:from,at:Date.now()};s.ev={t:"call",by:from,at:Date.now()}}return} // "패스 줘!"
    const b=fbBall(),g=fOfFB(from);if(!g||Math.hypot(g.x-b.x,g.y-b.y)>180)return;
    const now=Date.now();s.q[from]=d.q|0;
    if(d.k===3){ // hold / claim / poke
      if(s.own===from){fbApply(b,d);s.ownT=now;if(d.sk)s.skU=now+500;return}
      if(s.own){if(fbTeam(s.own)===fbTeam(from)||now-(s.stealT||0)<1100||now-(s.ownSince||0)<90||now<(s.skU||0))return;
        // shielding: poking from behind the carrier rarely works, from the front it often does
        const og=fOfFB(s.own),od=fbDirOf(s.own);let ch=.5;if(og){const vx=g.x-og.x,vy=g.y-og.y,l=Math.hypot(vx,vy)||1,dt=(vx*od.x+vy*od.y)/l;ch=dt<-.3?.1:dt<.3?.32:.58}
        if(Math.random()>ch)return}
      if(s.own){s.ev={t:"steal",by:from,from:s.own,at:now};s.stealT=now}
      s.own=from;s.ownT=now;s.ownSince=now;s.lt=from;FBS.own=from;fbApply(b,d);return}
    if(d.k===4){if(s.own===from){s.own=null;FBS.own=null;fbApply(b,d)}return}
    if(s.own&&s.own!==from)return; // the ball was taken off you before your kick arrived
    s.own=null;FBS.own=null;fbApply(b,d);s.lt=from;if(d.k===2)s.ev={t:"shot",by:from,at:now}},
  round(){fbPlace();xtL.ko=G.ts?G.ts.ko:0},
  speed(){return performance.now()<(me.pmT||0)?1.15:1},
  lock(){const s=G.ts;return!!(s&&s.gl>=0&&Date.now()-s.glT>1900)},
  under(c,t){if(c.peer&&!c.npc&&G.tm&&G.tm[c.peer]!==undefined)c.team=G.tm[c.peer];if(c.peer&&c.peer===fbOwner())fbOwnRing(c.peer,t)},
  above(c,t){if(c.peer&&!c.npc&&c.peer===fbOwner())fbOwnPin(c,t)},
  tick(dt,now){const s=G.ts;if(!s)return;const b=fbBall(),K=fbKeepers();
    // keepers: the host's own, everyone else smooths toward the host's
    if(isHost&&FBS.ks)FBS.ks.forEach((q,k)=>{const d=K[k];d.mv=(q.x-d.x)/Math.max(dt,.001);Object.assign(d,{x:q.x,y:q.y,st:q.st,dv:q.dv})});
    else if(!BOT&&s.ks&&s.ks.length)s.ks.forEach((a,k)=>{const d=K[k],a0=d.x,kk=Math.min(1,dt*16);d.x+=(a[0]-d.x)*kk;d.y+=(a[1]-d.y)*kk;d.st=a[2];d.dv=a[3];d.mv=(d.x-a0)/Math.max(dt,.001)});
    if(!isHost&&!BOT){let o=s.own||null;if(o===myPeer&&((s.q||{})[myPeer]|0)<(xtL.relQ|0))o=null; // host hasn't seen my kick yet
      if(FBS.own===myPeer){if(o!==myPeer&&performance.now()-(FBS.ownT||0)>450)FBS.own=o}else FBS.own=o}
    if(isHost)FBS.own=s.own||null;
    if(s.hold||s.gl>=0)FBS.own=null;
    if(!isHost&&!BOT&&s.t&&s.t!==xtL.gt){xtL.gt=s.t;if(!FBS.own)fbReconcile(s,b)}
    if(!BOT){fbStep(b,Math.min(dt,.05),K,s);if(!isHost){delete b.caught;delete b.par}
      const o=FBS.own;if(o&&o!==myPeer&&!(isHost&&isBot(o))){const t=fbFoot(o);if(t){const k=Math.min(1,dt*14);b.x+=(t.x-b.x)*k;b.y+=(t.y-b.y)*k;const q=others.get(o);b.vx=q&&q.p?+q.p.vx||0:0;b.vy=q&&q.p?+q.p.vy||0:0;b.hz=0}}}
    if(fbMine()&&playing()&&!isOut(myPeer))fbDribble(dt,now);
    if(!FBS.ballRock){const M=tdMap();FBS.ballRock=M.rocks.find(r=>r.fb);FBS.gkRock=[0,1].map(k=>M.rocks.find(r=>r.gk===k))}
    if(FBS.ballRock){const o=fbOwner();FBS.ballRock.x=b.x;FBS.ballRock.y=b.y+(o&&fbDirOf(o).y>-.35?12:0);FBS.gkRock.forEach((r,k)=>{r.x=K[k].x;r.y=K[k].y})}
    if(!BOT){
      if(s.ko!==xtL.ko){xtL.ko=s.ko;if(xtL.ko>1)fbPlace()}
      if(s.gl>=0&&xtL.gl!==s.glT){xtL.gl=s.glT;const q=s.gsc?fOfFB(s.gsc):null;boom(b.x,b.y);confetti(b.x,b.y-40);if(typeof sfx==="function")sfx("whistle");shakeUntil=Math.max(shakeUntil,performance.now()+300)}
      if(s.ev&&s.ev.at!==xtL.ev){xtL.ev=s.ev.at;const e=s.ev,q=K[e.k];
        if(e.t==="save"&&q){popup(q.x,q.y-90,"선방!","#7be07a");stars(q.x,q.y-40);if(typeof sfx==="function")sfx("stomp",.7)}
        if(e.t==="catch"&&q){popup(q.x,q.y-90,"잡았다!","#ffcf3d");if(typeof sfx==="function")sfx("grab",.7)}
        if(e.t==="call"){const g=fOfFB(e.by);if(g){popup(g.x,g.y-95,"패스 줘!","#ffffff");if(typeof sfx==="function")sfx("coin",.4)}}
        if(e.t==="steal"){const g=fOfFB(e.by);if(g){popup(g.x,g.y-95,e.by===myPeer?"뺏었다!":"뺏김!",TEAM[fbTeam(e.by)]);stars(g.x,g.y-40)}if(e.from===myPeer&&typeof sfx==="function")sfx("wrong",.6);else if(typeof sfx==="function")sfx("coin",.6)}}
      if(b.post&&b.post!==xtL.post){xtL.post=b.post;popup(b.x,b.y-50,"땡!","#fff");if(typeof sfx==="function")sfx("land",.8)}
      if(xtL.ch&&!fbCan())xtL.ch=0;if(xtL.pc&&!fbCan())xtL.pc=0}
    if(!playing()||isOut(myPeer)||s.gl>=0||frozen())return;fbClaim(now)},
  overlay(){const s=G.ts;if(!s)return;const now=Date.now();
    ctx.textAlign="center";const y=46;ctx.fillStyle="rgba(18,13,34,.85)";roundRect(ctx,W/2-150,y-34,300,54,18);ctx.fill();ctx.strokeStyle="#000";ctx.lineWidth=3;ctx.stroke();
    outlined(ctx,String(s.sc[0]),W/2-46,y+4,TEAM[0],38,FONT_D,7);outlined(ctx,":",W/2,y+2,"#f4eefc",32,FONT_D,6);outlined(ctx,String(s.sc[1]),W/2+46,y+4,TEAM[1],38,FONT_D,7);
    outlined(ctx,"빨강",W/2-110,y-2,TEAM[0],17,FONT_B,4);outlined(ctx,"파랑",W/2+110,y-2,TEAM[1],17,FONT_B,4);
    outlined(ctx,"⏱ "+secs(s.end-now),W/2,y+44,"#f4eefc",20,FONT_D,5);
    fbMini();
    if(s.gl>=0&&now-s.glT<2300){const who=s.gsc?`${peerName(s.gsc)} 골!!`:s.og?`${peerName(s.og)} 자책골..`:"골!!";bigText(`⚽ ${who}`,H/2-40,TEAM[s.gl],60);
      ctx.textAlign="center";outlined(ctx,`${TEAMNAME[s.gl]}팀 득점`,W/2,H/2+10,"#fff",28,FONT_D,6)}
    const t=fbTeam(myPeer);if(G.tm&&G.tm[myPeer]!==undefined)hint(fbMine()?["⚽ ",{k:"shove"}," 패스 (꾹=스루) · ",{k:"grab"}," 꾹→슛 · ","Space 제치기"]:fbOwner()&&fbTeam(fbOwner())===t?["🙋 ",{k:"shove"}," 패스 달라고 하기 · 빈 공간으로 뛰어!"]:fbOwner()&&fbTeam(fbOwner())!==t?["🛡️ 공에 몸을 대면 뺏어 · ",{k:"shove"}," 태클 · ",{k:"grab"}," 대시"]:fbCan()?["⚽ ",{k:"shove"}," 패스 · ",{k:"grab"}," 꾹→떼면 슛"]:[t===0?"⚽ 빨강: 오른쪽 골대로! → ":"⚽ 파랑: ← 왼쪽 골대로! "," ",{k:"grab"}," 대시 · ",{k:"shove"}," 밀치기"],TEAM[t])}
});
function fbReconcile(s,b){const [x,y,vx,vy]=s.b;const age=typeof hostAge==="function"?hostAge():.06,tgt={x,y,vx,vy,hz:b.hz,vz:b.vz,spin:b.spin};
  for(let k=age;k>1e-4;k-=1/60)fbStep(tgt,Math.min(k,1/60),fbKeepers(),s);
  if(((s.q||{})[myPeer]|0)<(xtL.kq|0)&&performance.now()-(xtL.kt||0)<700)return; // my kick isn't in the host's state yet
  const e=Math.hypot(tgt.x-b.x,tgt.y-b.y);if(e>140||s.hold){b.x=tgt.x;b.y=tgt.y}else{b.x+=(tgt.x-b.x)*.3;b.y+=(tgt.y-b.y)*.3}b.vx=tgt.vx;b.vy=tgt.vy}
// kick-off spots: my half, spread by my place in the team
function fbPlace(){const t=fbTeam(myPeer),mates=allPeers().filter(p=>fbTeam(p)===t).sort(),i=Math.max(0,mates.indexOf(myPeer)),n=mates.length,sg=t===0?-1:1,mx=(FB.X0+FB.X1)/2;
  const rows=[[0],[-1,1],[-1,0,1],[-1.2,-.4,.4,1.2]],r=n<=4?rows[n-1]:null;
  const lane=r?r[i]:((i%4)-1.5)*.8,depth=r?(n===1?150:i===0&&n===3?260:180):180+Math.floor(i/4)*200;
  placeMe({x:mx+sg*(depth+(n>=3&&Math.abs(lane)<.5?100:0))-PW/2,y:FB.GC+lane*200-PH+8});me.dir={x:-sg,y:0};me.f=-sg;xtL.ch=0}

// ---------- bots: a team, not a swarm ----------
// Every bot reads the same picture each frame and takes a role:
//  · we have the ball → the carrier weighs shoot / pass / through ball / dribble / 제치기; the others look for
//    open space with a clear passing lane (one hangs back when there are 3+)
//  · they have it → one presses goal-side and jockeys before poking; the rest mark the most dangerous
//    runners goal-side and sit in passing lanes; a spare covers the box
//  · loose ball → only whoever gets there first goes; everyone else takes shape
const fbPred=(B,t)=>{const e=(1-Math.exp(-1.02*t))/1.02;return{x:B.x+B.vx*e,y:B.y+B.vy*e}};
function fbETA(g,B,v){for(let t=0;t<=1.6;t+=.08){const q=fbPred(B,t);if(Math.hypot(q.x-g.x,q.y-g.y)<=v*t+28)return t}return 1.7+Math.hypot(B.x-g.x,B.y-g.y)/v}
TB.tsoc=b=>{const s=G.ts,br=b.br;if(!s)return;const B=fbBall(),f=feet(me.x,me.y),t=fbTeam(myPeer),sg=t===0?1:-1,gx=fbAtk(t),ox=fbOwn(t),L=lvl(),now=performance.now(),V=SPEED*.85;
  const joy=(x,y,near)=>{const q=fbIn(x,y),dx=q.x-f.x,dy=q.y-f.y,l=Math.hypot(dx,dy);tdJoy=l<(near||14)?{x:0,y:0}:{x:dx/l,y:dy/l}};
  const face=(x,y)=>{const dx=x-f.x,dy=y-f.y,l=Math.hypot(dx,dy);if(l>1)me.dir={x:dx/l,y:dy/l}};
  const P=new Map();for(const p of allPeers()){const g=p===myPeer?f:fOfFB(p);if(g)P.set(p,g)}
  const mates=allPeers().filter(p=>fbTeam(p)===t&&P.has(p)),opp=allPeers().filter(p=>fbTeam(p)!==t&&P.has(p));
  const dist=(a,c)=>Math.hypot(a.x-c.x,a.y-c.y),near=(g,r)=>opp.filter(p=>dist(P.get(p),g)<r).length;
  if(s.gl>=0||s.hold){const m=mates.slice().sort(),i=m.indexOf(myPeer);joy((FB.X0+FB.X1)/2-sg*(200+i*60),FB.GC+(i%3-1)*220,30);return}
  const own=fbOwner(),ownT=own?fbTeam(own):-1,G0={x:ox,y:FB.GC},GA={x:gx,y:FB.GC};

  // ===== I have the ball =====
  if(fbMine()){
    const pres=opp.map(p=>P.get(p)).filter(g=>dist(g,f)<110),front=pres.filter(g=>((g.x-f.x)*sg)>-10);
    if(!br.dir)br.dir={x:sg,y:0};
    if(now>(br.dc||0)&&now-(FBS.ownT||0)>180){br.dc=now+(280-L*70)+Math.random()*140;
      const opts=[];const noise=()=>(Math.random()-.5)*(.5-L*.15);
      // shoot
      const dg=dist(f,GA);if(dg<760){const K=fbKeepers()[t===0?1:0],side=K.y>FB.GC?-1:1,ay=FB.GC+side*(FB.GH/2-30),ad={x:gx-f.x,y:ay-f.y},al=Math.hypot(ad.x,ad.y)||1;
        const blk=fbLane(f,{x:gx,y:ay},t).lane;opts.push({sc:1.45-dg/500+(dg<320?.5:0)-(blk<40?.6:blk<80?.25:0)+noise(),go:()=>fbShoot({x:ad.x/al,y:ad.y/al},clamp(.72+Math.random()*.22+L*.04,0,1))})}
      // passes: to feet, and through balls into space
      for(const q of mates){if(q===myPeer)continue;const g=P.get(q),call=s.call&&s.call.p===q&&Date.now()-s.call.at<1800?.75:0,hum=isBot(q)?0:.12;
        for(const thr of [false,true]){const tg=thr?fbThroughPt(q,g):fbIn(g.x+fbLead(q,.35).x,g.y+fbLead(q,.35).y),l=dist(f,tg);if(l<120||l>(thr?900:820))continue;
          const {lane,open}=fbLane(f,tg,t);if(lane<(thr?50:40)*(call?.55:1))continue;const prog=clamp(((tg.x-f.x)*sg)/450,-.8,1.2);if(thr&&prog<.3)continue;
          opts.push({sc:.2+Math.min(open,260)/260*.55+Math.min(lane,150)/150*.35+prog*(thr?.7:.5)-(l>650?.25:0)+(pres.length?.35:0)+call+hum-(thr?.1:0)+noise(),go:()=>{face(tg.x,tg.y);fbKickTo(tg.x,tg.y,thr)}})}}
      // dribble: the most open way that still goes forward
      let bd=null,bc=-1e9;for(let a=-80;a<=80;a+=20){const base=Math.atan2(GA.y-f.y,GA.x-f.x)+a*Math.PI/180,d={x:Math.cos(base),y:Math.sin(base)},pt=fbIn(f.x+d.x*150,f.y+d.y*150);
        let cl=260;for(const p of opp)cl=Math.min(cl,dist(P.get(p),pt));const sc=Math.cos(a*Math.PI/180)*.55+cl/260*.75-(pt.x!==f.x+d.x*150||pt.y!==f.y+d.y*150?.4:0);if(sc>bc){bc=sc;bd=d}}
      opts.push({sc:.3+bc*.5-(front.length?.35:0)+noise(),go:()=>{br.dir=bd}});
      // 제치기 when someone's right in front
      if(front.length&&now>(me.skCd||0)&&Math.random()<.22+L*.14){const g=front[0],side=((g.x-f.x)*(-br.dir.y)+(g.y-f.y)*br.dir.x)>0?-1:1;opts.push({sc:9,go:()=>{fbSkill({x:-br.dir.y*side*.8+br.dir.x*.6,y:br.dir.x*side*.8+br.dir.y*.6})}})}
      opts.sort((a,c)=>c.sc-a.sc);opts[0].go();if(!fbMine())return}
    // keep running the chosen way, easing around anyone in the path
    let ax=br.dir.x,ay=br.dir.y;for(const g of pres){const dx=g.x-f.x,dy=g.y-f.y,dd=Math.hypot(dx,dy);if((dx*ax+dy*ay)/dd>.3){const sd=(dx*ay-dy*ax)>0?1:-1;ax+=ay*sd*.7;ay+=-ax*sd*.7}}
    const al=Math.hypot(ax,ay)||1;const q=fbIn(f.x+ax/al*120,f.y+ay/al*120);joy(q.x,q.y,2);return}

  // ===== loose ball: only the first one there goes =====
  let first=null,fe=1e9,oe=1e9;if(!own){for(const p of mates){let e=fbETA(P.get(p),B,V);if(!isBot(p))e*=.85;if(e<fe-.02||(Math.abs(e-fe)<=.02&&p<first)){fe=e;first=p}}
    for(const p of opp)oe=Math.min(oe,fbETA(P.get(p),B,V));
    if(first===myPeer){const q=fbPred(B,Math.min(fe,1.3));joy(q.x,q.y,2);face(B.x,B.y);return}}
  const attack=own?ownT===t:fe<oe;

  if(attack){
    // ===== support: find a pocket of space the carrier can reach =====
    const car=own?P.get(own):B,sup=mates.filter(p=>p!==own&&p!==first).sort((a,c)=>dist(P.get(a),G0)-dist(P.get(c),G0));
    if(sup.length>=2&&sup[0]===myPeer){joy(clamp(car.x-sg*280,FB.X0+180,FB.X1-180),FB.GC+(car.y-FB.GC)*.3,20);face(B.x,B.y);return} // rest defence
    if(!br.spot||now>(br.spotT||0)||dist(br.spot,car)<150){br.spotT=now+380+Math.random()*240;let bs=-1e9,best=null;
      const others=mates.filter(p=>p!==myPeer&&p!==own).map(p=>P.get(p));
      for(let i=0;i<30;i++){const c=fbIn(car.x+sg*(-120+Math.random()*560),FB.Y0+70+Math.random()*(FB.Y1-FB.Y0-140));
        const {lane,open}=fbLane(car,c,t),dc=dist(c,car);let sp=240;for(const o of others)sp=Math.min(sp,dist(o,c));
        const sc=Math.min(open,260)/260*.8+Math.min(lane,130)/130*.6+clamp(((c.x-car.x)*sg)/400,-.5,1)*.7+sp/240*.6-dist(f,c)/650*.5-(dc<170?.8:0)-(dc>680?.6:0)+(dist(c,GA)<520?.2:0);
        if(sc>bs){bs=sc;best=c}}br.spot=best}
    joy(br.spot.x,br.spot.y,22);if(dist(f,br.spot)<40)face(B.x,B.y);return}

  // ===== defend =====
  const car=own?P.get(own):fbPred(B,.3);
  const ord=mates.map(p=>({p,d:dist(P.get(p),car)-(((P.get(p).x-car.x)*-sg)>0?50:0)})).sort((a,c)=>a.d-c.d).map(x=>x.p);
  if(ord[0]===myPeer){
    const gl=dist(car,G0)||1,gs={x:(G0.x-car.x)/gl,y:(G0.y-car.y)/gl},side={x:car.x+gs.x*52,y:car.y+gs.y*52},dd=dist(f,car);
    if(dd>120||!own){br.jk=0;joy(side.x,side.y,6);face(car.x,car.y);return}
    if(!br.jk)br.jk=now+(650-L*200)*(.6+Math.random()*.8); // jockey a moment, then step in
    if(now<br.jk){joy(side.x,side.y,6);face(B.x,B.y)}else{joy(B.x,B.y,1);face(B.x,B.y);if(now-br.jk>900)br.jk=0}
    if(dd<72&&now>(br.tk||0)&&Math.random()<lastDt*(.25+L*.2)){shoveQueued=true;br.tk=now+3800}
    return}
  const thr=opp.filter(p=>p!==own).sort((a,c)=>dist(P.get(a),G0)-dist(P.get(c),G0)),i=ord.indexOf(myPeer)-1;
  if(i<thr.length){const m=P.get(thr[i]),ml=dist(m,G0)||1,gs={x:(G0.x-m.x)/ml,y:(G0.y-m.y)/ml};let x=m.x+gs.x*70,y=m.y+gs.y*70;
    x+=((car.x+(m.x-car.x)*.6)-x)*.35;y+=((car.y+(m.y-car.y)*.6)-y)*.35;joy(x,y,10);face(B.x,B.y);return}
  joy(ox+sg*170,FB.GC+(car.y-FB.GC)*.4,16);face(B.x,B.y)};
const _recvFB=receive;receive=function(kind,from,d){if(G.m==="tsoc"&&kind==="shove"&&performance.now()<(me.skT||0))return;return _recvFB(kind,from,d)};
if(typeof NO_AGG!=="undefined")NO_AGG.add("tsoc");
if(typeof BTN_LBL!=="undefined")BTN_LBL.tsoc={jump:()=>fbMine()?"제치기":null,shove:()=>{if(fbCan())return xtL.pc&&performance.now()-xtL.pc>280?"스루!":"패스";const o=fbOwner();return o&&fbTeam(o)===fbTeam(myPeer)?"패스 줘!":o?"태클":"밀치기"}};
XT.tsoc.btn=()=>fbCan()?"슛 (꾹)":"대시";
for(const g of (typeof MODE_GROUPS!=="undefined"?MODE_GROUPS:[]))if(/팀전/.test(g[0])&&!g[1].includes("tsoc"))g[1].splice(1,0,"tsoc");
if(typeof MUS_OF!=="undefined")MUS_OF.tsoc="sports";
