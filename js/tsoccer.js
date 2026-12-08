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
function fbBall(){return xtL.ball||(xtL.ball={x:(FB.X0+FB.X1)/2,y:FB.GC,vx:0,vy:0,hz:0,vz:0,spin:0})}
function fbKeepers(){return xtL.kd||(xtL.kd=[0,1].map(k=>({x:k?FB.X1-30:FB.X0+30,y:FB.GC,st:0,dv:0,f:k?-1:1})))}

// ---------- ball physics (same on every screen) ----------
function fbStep(b,dt,ks,s){
  if(s&&s.hold){const k=ks[s.hold.k];if(k){b.x=k.x+(s.hold.k?-16:16);b.y=k.y+4;b.vx=b.vy=0}return}
  const fr=Math.pow(.36,dt);b.vx*=fr;b.vy*=fr;const sp=Math.hypot(b.vx,b.vy);if(sp<12){b.vx=b.vy=0}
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
  if(d.k===2)b.vz=Math.min(420,(+d.p||0)*380);else if(d.k===1)b.vz=Math.max(b.vz||0,90)}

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
function fbPassTo(){const b=fbBall(),f=feet(me.x,me.y),d=fbAim(),t=fbTeam(myPeer);let best=null,bs=-1e9;
  for(const p of allPeers()){if(p===myPeer||fbTeam(p)!==t)continue;const q=posOf(p);if(!q)continue;const g=feet(q.x,q.y),dx=g.x-f.x,dy=g.y-f.y,l=Math.hypot(dx,dy);if(l<70||l>1150)continue;
    const c=(dx*d.x+dy*d.y)/l;if(c<.25)continue;const sc=c*1.3-l/1400;if(sc>bs){bs=sc;best={p,g}}}
  return best}
function fbPass(){const b=fbBall(),f=feet(me.x,me.y);if(!fbCan()||G.ts&&G.ts.hold)return;fbRelease(true);const d=fbAim(),m=fbPassTo();let vx,vy;
  if(m){const o=m.p===myPeer?null:others.get(m.p),lv=o?{x:+o.p.vx||0,y:+o.p.vy||0}:{x:0,y:0};const tx=m.g.x+lv.x*.35,ty=m.g.y+lv.y*.35,dx=tx-b.x,dy=ty-b.y,l=Math.hypot(dx,dy)||1,v=clamp(l*1.35,380,1150);vx=dx/l*v;vy=dy/l*v}
  else{vx=d.x*680;vy=d.y*680}
  fbSend(b,vx,vy,1,0);me.shoveT=performance.now();if(typeof sfx==="function")sfx("shove",.6)}
// ---------- possession: touch the ball and it's yours; it sticks to your feet until you pass, shoot, get
// tackled or an opponent pokes it away. Everyone's screen glues the ball to the owner, and the owner gets a
// team-coloured ring + arrow, so who has it is never a guess.
const fbOwner=()=>xtL.own||null,fbMine=()=>!!xtL.own&&xtL.own===myPeer;
const fbCan=()=>fbMine()||(!fbOwner()&&fbNear()); // may I pass / shoot right now
function fbDirOf(p){if(p===myPeer){const d=me.dir||{x:me.f||1,y:0},l=Math.hypot(d.x,d.y)||1;return{x:d.x/l,y:d.y/l}}
  const o=others.get(p),od=xtL.odir||(xtL.odir={});if(o&&o.p){const vx=+o.p.vx||0,vy=+o.p.vy||0,l=Math.hypot(vx,vy);if(l>50)od[p]={x:vx/l,y:vy/l}}
  return od[p]||{x:o&&o.p&&o.p.f<0?-1:1,y:0}}
function fbFoot(p){const q=p===myPeer?{x:me.x,y:me.y}:posOf(p);if(!q)return null;const f=feet(q.x,q.y),d=fbDirOf(p),R=FB.BR,r=FR+R+4;
  let x=f.x+d.x*r,y=f.y+d.y*r;y=clamp(y,FB.Y0+R,FB.Y1-R);if(y<FB.GY0||y>FB.GY1)x=clamp(x,FB.X0+R,FB.X1-R);return{x,y}}
function fbRelease(kick){const now=performance.now();if(fbMine()){xtL.own=null;xtL.relQ=fbSeq+1;if(!kick){const b=fbBall();fbSend(b,me.vx*.8,me.vy*.8,4,0)}}xtL.ftc=now+(kick?320:450)}
// touching the ball: take it if it's loose, poke it off an opponent (the host decides who wins a poke)
function fbClaim(now){const b=fbBall(),s=G.ts;if(!s||s.gl>=0||s.hold||now<(xtL.ftc||0)||fbMine()||me.s!=="ok")return;const own=fbOwner();
  if(own&&fbTeam(own)===fbTeam(myPeer))return;const f=feet(me.x,me.y);if(Math.hypot(b.x-f.x,b.y-f.y)>FR+FB.BR+8)return;
  if(!own&&Math.hypot(b.vx,b.vy)>1050)return; // a rocket goes past you, not into your pocket
  xtL.ftc=now+(own?260:140);fbSend(b,b.vx,b.vy,3,0);if(!own){xtL.own=myPeer;xtL.ownT=now}}
// I have it: keep it on my front foot and tell the host where it is
function fbDribble(dt,now){const b=fbBall();if(me.s!=="ok"){fbRelease(false);return}const t=fbFoot(myPeer);if(!t)return;
  if(Math.hypot(b.x-t.x,b.y-t.y)>110){fbRelease(false);return}const k=Math.min(1,dt*18);b.x+=(t.x-b.x)*k;b.y+=(t.y-b.y)*k;b.vx=me.vx;b.vy=me.vy;b.hz=0;b.vz=0;
  if(now-(xtL.dsT||0)>80){xtL.dsT=now;fbSend(b,me.vx,me.vy,3,0)}}
// charge: hold 슛 near the ball, release to fire (power fills in 0.75 s, then stays full)
const fbPow=()=>xtL.ch?clamp((performance.now()-xtL.ch)/750,0,1):0;
const _pressFB=press;
press=function(a,down){
  if(G.m==="tsoc"&&G.ph==="play"&&tdOn()&&entered&&!isOut(myPeer)){
    if(a==="grab"){if(down){if(fbCan()&&!frozen()){xtL.ch=performance.now();return}}else if(xtL.ch){const p=fbPow();xtL.ch=0;fbShoot(fbAim(),Math.max(.12,p));return}}
    if(a==="shove"&&down&&fbCan()&&!frozen()){fbPass();return}}
  return _pressFB(a,down)};

// ---------- host: keepers, goals, kick-offs ----------
function fbKeeperAI(s,b,dt,now){const L=lvl(),react=[.27,.21,.15][L],dspd=[540,620,720][L],err=[30,18,9][L];
  const K=xtL.ks||(xtL.ks=[0,1].map(k=>({x:k?FB.X1-30:FB.X0+30,y:FB.GC,vx:0,vy:0,st:0,dv:0,until:0,rt:0,err:0,sv:0})));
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
function fbKickoff(s){const b=fbBall();Object.assign(b,{x:(FB.X0+FB.X1)/2,y:FB.GC,vx:0,vy:0,hz:0,vz:0});s.hold=null;s.lt=null;s.own=null;xtL.own=null;s.gl=-1;s.ko=(s.ko|0)+1;
  if(xtL.ks)xtL.ks.forEach((q,k)=>Object.assign(q,{x:k?FB.X1-30:FB.X0+30,y:FB.GC,st:0,sv:0}))}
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
  keys:["⚽ WASD 이동 · 공에 닿으면 내 공 (상대 공도 몸 대면 뺏기) · ",{k:"shove"}," 패스 · ",{k:"grab"}," 꾹 눌렀다 떼면 슛 (마우스로 조준)"]},{key:"ts",td:true,
  cfg:{spd:.85,r:FR,dcd:()=>1500},
  make(){const {X0,X1,GY0,GY1,GD}=FB,walls=[],rocks=[];
    for(const [gx,sg] of [[X0,-1],[X1,1]]){const x=sg<0?gx-GD-14:gx;
      walls.push({x:sg<0?gx-GD:gx,y:GY0-14,w:GD,h:10,z:8,top:"#e8e8f0",side:"#b8b8c8"},{x:sg<0?gx-GD:gx,y:GY1+4,w:GD,h:10,z:8,top:"#e8e8f0",side:"#b8b8c8"},{x:sg<0?gx-GD-10:gx+GD,y:GY0-14,w:10,h:GY1-GY0+28,z:8,top:"#e8e8f0",side:"#b8b8c8"});
      walls.push({x:sg<0?gx-10:gx,y:GY0,w:10,h:GY1-GY0,z:0,inv:1}); // players stay out of the goals
      rocks.push({x:gx,y:GY0-2,r:6,fpost:1},{x:gx,y:GY1+2,r:6,fpost:1})}
    rocks.push(xtL.ballRock={x:(X0+X1)/2,y:FB.GC,r:-99,fb:1}); /* drawn & sorted like a rock, but nobody bumps into it (it used to shove the carrier back on every turn) */xtL.gkRock=[0,1].map(k=>{const r={x:k?X1-30:X0+30,y:FB.GC,r:22,gk:k};rocks.push(r);return r});
    return{id:"pitch",w:1900,h:1160,walls,rocks,void:"#22602c",floor:fbFloor,top:fbTop,spawn:()=>({x:950-PW/2,y:FB.GC-PH})}},
  arena(){return tdMap()},
  start(){G.ts={b:[0,0,0,0],sc:[0,0],gl:-1,glT:0,ko:0,q:{},gs:{},ks:[],hold:null,lt:null,own:null,ev:null,end:G.st+fbT()*1000,t:0};xtL.ball=null;xtL.ks=null;fbKickoff(G.ts)},
  host(){const s=G.ts;if(!s)return;const now=Date.now(),b=fbBall(),pn=performance.now(),dt=Math.min(.05,(pn-(xtL.hl||pn))/1000);xtL.hl=pn;
    const K=fbKeeperAI(s,b,dt,now);
    if(s.own&&(now-(s.ownT||0)>400||s.gl>=0||s.hold))s.own=null;xtL.own=s.own;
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
  on(topic,from,d){const s=G.ts;if(topic!=="tsk"||!s||s.gl>=0||s.hold||Date.now()<G.st)return;const b=fbBall(),g=fOfFB(from);if(!g||Math.hypot(g.x-b.x,g.y-b.y)>180)return;
    const now=Date.now();s.q[from]=d.q|0;
    if(d.k===3){ // hold / claim / poke
      if(s.own===from){fbApply(b,d);s.ownT=now;return}
      if(s.own&&(fbTeam(s.own)===fbTeam(from)||now-(s.stealT||0)<1100||now-(s.ownSince||0)<500||Math.random()<.45))return; // a poke doesn't always come off
      if(s.own){s.ev={t:"steal",by:from,from:s.own,at:now};s.stealT=now}
      s.own=from;s.ownT=now;s.ownSince=now;s.lt=from;xtL.own=from;fbApply(b,d);return}
    if(d.k===4){if(s.own===from){s.own=null;xtL.own=null;fbApply(b,d)}return}
    if(s.own&&s.own!==from)return; // the ball was taken off you before your kick arrived
    s.own=null;xtL.own=null;fbApply(b,d);s.lt=from;if(d.k===2)s.ev={t:"shot",by:from,at:now}},
  round(){fbPlace();xtL.ko=G.ts?G.ts.ko:0},
  lock(){const s=G.ts;return!!(s&&s.gl>=0&&Date.now()-s.glT>1900)},
  under(c,t){if(c.peer&&!c.npc&&G.tm&&G.tm[c.peer]!==undefined)c.team=G.tm[c.peer];if(c.peer&&c.peer===fbOwner())fbOwnRing(c.peer,t)},
  above(c,t){if(c.peer&&!c.npc&&c.peer===fbOwner())fbOwnPin(c,t)},
  tick(dt,now){const s=G.ts;if(!s)return;const b=fbBall(),K=fbKeepers();
    // keepers: the host's own, everyone else smooths toward the host's
    if(isHost&&xtL.ks)xtL.ks.forEach((q,k)=>{const d=K[k];d.mv=(q.x-d.x)/Math.max(dt,.001);Object.assign(d,{x:q.x,y:q.y,st:q.st,dv:q.dv})});
    else if(!BOT&&s.ks&&s.ks.length)s.ks.forEach((a,k)=>{const d=K[k],a0=d.x,kk=Math.min(1,dt*16);d.x+=(a[0]-d.x)*kk;d.y+=(a[1]-d.y)*kk;d.st=a[2];d.dv=a[3];d.mv=(d.x-a0)/Math.max(dt,.001)});
    if(!isHost&&!BOT){let o=s.own||null;if(o===myPeer&&((s.q||{})[myPeer]|0)<(xtL.relQ|0))o=null; // host hasn't seen my kick yet
      if(xtL.own===myPeer){if(o!==myPeer&&performance.now()-(xtL.ownT||0)>450)xtL.own=o}else xtL.own=o}
    if(isHost)xtL.own=s.own||null;
    if(s.hold||s.gl>=0)xtL.own=null;
    if(!isHost&&!BOT&&s.t&&s.t!==xtL.gt){xtL.gt=s.t;if(!xtL.own)fbReconcile(s,b)}
    if(!BOT){fbStep(b,Math.min(dt,.05),K,s);if(!isHost){delete b.caught;delete b.par}
      const o=xtL.own;if(o&&o!==myPeer&&!(isHost&&isBot(o))){const t=fbFoot(o);if(t){const k=Math.min(1,dt*14);b.x+=(t.x-b.x)*k;b.y+=(t.y-b.y)*k;const q=others.get(o);b.vx=q&&q.p?+q.p.vx||0:0;b.vy=q&&q.p?+q.p.vy||0:0;b.hz=0}}}
    if(fbMine()&&playing()&&!isOut(myPeer))fbDribble(dt,now);
    if(xtL.ballRock){const o=fbOwner();xtL.ballRock.x=b.x;xtL.ballRock.y=b.y+(o&&fbDirOf(o).y>-.35?12:0);xtL.gkRock.forEach((r,k)=>{r.x=K[k].x;r.y=K[k].y})}
    if(!BOT){
      if(s.ko!==xtL.ko){xtL.ko=s.ko;if(xtL.ko>1)fbPlace()}
      if(s.gl>=0&&xtL.gl!==s.glT){xtL.gl=s.glT;const q=s.gsc?fOfFB(s.gsc):null;boom(b.x,b.y);confetti(b.x,b.y-40);if(typeof sfx==="function")sfx("whistle");shakeUntil=Math.max(shakeUntil,performance.now()+300)}
      if(s.ev&&s.ev.at!==xtL.ev){xtL.ev=s.ev.at;const e=s.ev,q=K[e.k];
        if(e.t==="save"&&q){popup(q.x,q.y-90,"선방!","#7be07a");stars(q.x,q.y-40);if(typeof sfx==="function")sfx("stomp",.7)}
        if(e.t==="catch"&&q){popup(q.x,q.y-90,"잡았다!","#ffcf3d");if(typeof sfx==="function")sfx("grab",.7)}
        if(e.t==="steal"){const g=fOfFB(e.by);if(g){popup(g.x,g.y-95,e.by===myPeer?"뺏었다!":"뺏김!",TEAM[fbTeam(e.by)]);stars(g.x,g.y-40)}if(e.from===myPeer&&typeof sfx==="function")sfx("wrong",.6);else if(typeof sfx==="function")sfx("coin",.6)}}
      if(b.post&&b.post!==xtL.post){xtL.post=b.post;popup(b.x,b.y-50,"땡!","#fff");if(typeof sfx==="function")sfx("land",.8)}
      if(xtL.ch&&!fbCan())xtL.ch=0}
    if(!playing()||isOut(myPeer)||s.gl>=0||frozen())return;fbClaim(now)},
  overlay(){const s=G.ts;if(!s)return;const now=Date.now();
    ctx.textAlign="center";const y=46;ctx.fillStyle="rgba(18,13,34,.85)";roundRect(ctx,W/2-150,y-34,300,54,18);ctx.fill();ctx.strokeStyle="#000";ctx.lineWidth=3;ctx.stroke();
    outlined(ctx,String(s.sc[0]),W/2-46,y+4,TEAM[0],38,FONT_D,7);outlined(ctx,":",W/2,y+2,"#f4eefc",32,FONT_D,6);outlined(ctx,String(s.sc[1]),W/2+46,y+4,TEAM[1],38,FONT_D,7);
    outlined(ctx,"빨강",W/2-110,y-2,TEAM[0],17,FONT_B,4);outlined(ctx,"파랑",W/2+110,y-2,TEAM[1],17,FONT_B,4);
    outlined(ctx,"⏱ "+secs(s.end-now),W/2,y+44,"#f4eefc",20,FONT_D,5);
    fbMini();
    if(s.gl>=0&&now-s.glT<2300){const who=s.gsc?`${peerName(s.gsc)} 골!!`:s.og?`${peerName(s.og)} 자책골..`:"골!!";bigText(`⚽ ${who}`,H/2-40,TEAM[s.gl],60);
      ctx.textAlign="center";outlined(ctx,`${TEAMNAME[s.gl]}팀 득점`,W/2,H/2+10,"#fff",28,FONT_D,6)}
    const t=fbTeam(myPeer);if(G.tm&&G.tm[myPeer]!==undefined)hint(fbMine()?["⚽ 내 공! ",{k:"shove"}," 패스 · ",{k:"grab"}," 꾹→떼면 슛"]:fbOwner()&&fbTeam(fbOwner())!==t?["🛡️ 공에 몸을 대면 뺏어 · ",{k:"shove"}," 태클 · ",{k:"grab"}," 대시"]:fbCan()?["⚽ ",{k:"shove"}," 패스 · ",{k:"grab"}," 꾹→떼면 슛"]:[t===0?"⚽ 빨강: 오른쪽 골대로! → ":"⚽ 파랑: ← 왼쪽 골대로! "," ",{k:"grab"}," 대시 · ",{k:"shove"}," 밀치기"],TEAM[t])}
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

// ---------- bots: one chases, the rest hold shape ----------
TB.tsoc=b=>{const s=G.ts,br=b.br;if(!s)return;const B=fbBall(),f=feet(me.x,me.y),t=fbTeam(myPeer),sg=t===0?1:-1,gx=fbAtk(t),ox=fbOwn(t),L=lvl(),now=performance.now();
  const joy=(x,y,near)=>{const dx=x-f.x,dy=y-f.y,l=Math.hypot(dx,dy);tdJoy=l<(near||14)?{x:0,y:0}:{x:dx/l,y:dy/l}};
  if(s.gl>=0||s.hold){const mates=allPeers().filter(p=>fbTeam(p)===t).sort(),i=mates.indexOf(myPeer);joy((FB.X0+FB.X1)/2-sg*(200+i*60),FB.GC+(i%3-1)*220,30);return}
  const mates=allPeers().filter(p=>fbTeam(p)===t);let ch=null,cd=1e9;for(const p of mates){const g=fOfFB(p);if(!g)continue;const d=Math.hypot(g.x-B.x,g.y-B.y)*(isBot(p)?1:.8);if(d<cd){cd=d;ch=p}}
  const opp=allPeers().filter(p=>fbTeam(p)!==t);
  const own=fbOwner(),ownT=own?fbTeam(own):-1;
  if(fbMine()){
    const tg={x:gx,y:FB.GC},dx=tg.x-f.x,dy=tg.y-f.y,dl=Math.hypot(dx,dy)||1,ux=dx/dl,uy=dy/dl;br.dc=(br.dc||0)-lastDt;
    const pressure=opp.some(p=>{const g=fOfFB(p);return g&&Math.hypot(g.x-f.x,g.y-f.y)<120});
    if(br.dc<=0&&now-(xtL.ownT||0)>250){br.dc=.22+Math.random()*.2-L*.05;
      const K=fbKeepers()[t===0?1:0],side=K.y>FB.GC?-1:1,aimY=FB.GC+side*(FB.GH/2-30)+(Math.random()-.5)*(60-L*20),ad={x:gx-B.x,y:aimY-B.y},al=Math.hypot(ad.x,ad.y)||1;
      if(dl<380+L*50||(dl<620&&Math.random()<.1)){fbShoot({x:ad.x/al,y:ad.y/al},clamp(.7+Math.random()*.25+L*.04,0,1));return}
      // an open teammate further up the pitch
      let best=null,bs=-1e9;for(const p of mates){if(p===myPeer)continue;const g=fOfFB(p);if(!g)continue;const ahead=(g.x-f.x)*sg,dd=Math.hypot(g.x-f.x,g.y-f.y);if(ahead<40||dd>820||dd<140)continue;
        let free=1e9;for(const o of opp){const h=fOfFB(o);if(h)free=Math.min(free,Math.hypot(h.x-g.x,h.y-g.y))}const sc=ahead/400+Math.min(free,300)/300-dd/1500;if(sc>bs){bs=sc;best=g}}
      if(best&&(pressure?Math.random()<.6:Math.random()<.18)){const pd={x:best.x-f.x,y:best.y-f.y},pl=Math.hypot(pd.x,pd.y)||1;me.dir={x:pd.x/pl,y:pd.y/pl};fbPass();return}}
    // dribble: lean toward the goal, sidestep whoever is in the way
    let ax=ux,ay=uy;for(const o of opp){const h=fOfFB(o);if(!h)continue;const ddx=h.x-f.x,ddy=h.y-f.y,dd=Math.hypot(ddx,ddy);if(dd<170&&(ddx*ux+ddy*uy)>0){const sd=(ddx*uy-ddy*ux)>0?-1:1;ax+=-uy*sd*.9;ay+=ux*sd*.9}}
    const al=Math.hypot(ax,ay)||1;tdJoy={x:ax/al,y:ay/al};me.dir={x:tdJoy.x,y:tdJoy.y};return}
  if(own&&ownT===t){/* a teammate has it: fall through to support */}
  else if(ch===myPeer||Math.hypot(f.x-B.x,f.y-B.y)<110){
    // loose ball: run onto it · opponent has it: go at the ball, and tackle the carrier when close
    const lead=own?.12:.25;joy(B.x+B.vx*lead,B.y+B.vy*lead,2);me.dir=tdJoy.x||tdJoy.y?{x:tdJoy.x,y:tdJoy.y}:me.dir;
    if(own){const g=fOfFB(own);if(g&&Math.hypot(g.x-f.x,g.y-f.y)<85&&Math.random()<lastDt*(.5+L*.4))shoveQueued=true}
    else if(Math.hypot(B.x-f.x,B.y-f.y)>260&&Math.random()<lastDt*.3*(L+1))grabQueued=true;
    return}
  // off the ball: defend when it's in our half, else find space ahead of it
  const mi=mates.filter(p=>p!==ch).sort(),i=Math.max(0,mi.indexOf(myPeer)),n=Math.max(1,mi.length),lane=n===1?0:(i/(n-1)-.5)*2;
  const ownHalf=(B.x-(FB.X0+FB.X1)/2)*sg<0;let tx,ty;
  if(ownHalf&&i%2===0){tx=ox+(B.x-ox)*.45;ty=FB.GC+(B.y-FB.GC)*.6+lane*90}
  else{tx=clamp(B.x+sg*(220+i*90),FB.X0+80,FB.X1-80);ty=clamp(FB.GC+lane*300+(B.y-FB.GC)*.3,FB.Y0+60,FB.Y1-60)}
  joy(tx,ty,24);if(Math.hypot(tx-f.x,ty-f.y)<40)me.dir={x:B.x-f.x,y:B.y-f.y}};
if(typeof NO_AGG!=="undefined")NO_AGG.add("tsoc");
if(typeof BTN_LBL!=="undefined")BTN_LBL.tsoc={jump:null,shove:()=>fbCan()?"패스":fbOwner()&&fbTeam(fbOwner())!==fbTeam(myPeer)?"태클":"밀치기"};
XT.tsoc.btn=()=>fbCan()?"슛 (꾹)":"대시";
for(const g of (typeof MODE_GROUPS!=="undefined"?MODE_GROUPS:[]))if(/팀전/.test(g[0])&&!g[1].includes("tsoc"))g[1].splice(1,0,"tsoc");
if(typeof MUS_OF!=="undefined")MUS_OF.tsoc="sports";
