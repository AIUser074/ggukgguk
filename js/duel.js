"use strict";
// ---------- 대결 모드: 🛡 탱크 결투, 🤠 서부 결투, 🕵 라스트 맨 스탠딩, 🧭 미로 탈출 (all top-down) ----------
XKEYS.push("tk","wd","lm","mz");XTOPICS.push("tkf","tkh","wdq","wdf","wda","lmp","lmn","mze");

// ================= 🛡 탱크 결투: bouncing shells in a maze, one hit and you're out; rounds, first to 3 =================
const TK={C:112,GW:11,GH:7,R:6,SP:430,LIFE:5500,MAX:4,CD:320,WIN:3,RT:45000};
function tkMaze(seed){const R=rng(seed),{GW,GH,C}=TK,v=[],h=[];for(let y=0;y<GH;y++){v.push(Array(GW).fill(1));h.push(Array(GW).fill(1))}
  const seen=new Set(),st=[[0,0]];seen.add(0);
  while(st.length){const [x,y]=st[st.length-1],nb=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>[x+dx,y+dy,dx,dy]).filter(([a,b])=>a>=0&&b>=0&&a<GW&&b<GH&&!seen.has(b*GW+a));
    if(!nb.length){st.pop();continue}const [a,b,dx,dy]=nb[Math.floor(R()*nb.length)];
    if(dx===1)v[y][x]=0;else if(dx===-1)v[y][a]=0;else if(dy===1)h[y][x]=0;else h[b][x]=0;seen.add(b*GW+a);st.push([a,b])}
  for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){if(R()<.32)v[y][x]=0;if(R()<.32)h[y][x]=0}
  const S={top:"#7a8a62",side:"#4a5a38",z:22},W2=[];
  for(let y=0;y<GH;y++)for(let x=0;x<GW-1;x++)if(v[y][x])W2.push(Object.assign({x:(x+1)*C-6,y:y*C-6,w:12,h:C+12},S));
  for(let y=0;y<GH-1;y++)for(let x=0;x<GW;x++)if(h[y][x])W2.push(Object.assign({x:x*C-6,y:(y+1)*C-6,w:C+12,h:12},S));
  const w=GW*C,hh=GH*C;W2.push(Object.assign({x:-6,y:-6,w:w+12,h:12},S),Object.assign({x:-6,y:hh-6,w:w+12,h:12},S),Object.assign({x:-6,y:-6,w:12,h:hh+12},S),Object.assign({x:w-6,y:-6,w:12,h:hh+12},S));
  return W2}
const TK_SP=[[0,0],[10,6],[10,0],[0,6],[5,0],[5,6],[0,3],[10,3]];
function tkSync(M){const s=G.tk;if(!s||M.seed===s.seed)return;M.seed=s.seed;M.walls=tkMaze(s.seed);M.grid=null;TK_C.clear()}
const TK_C=new Map();
const tkHit=(x,y,walls)=>{for(const w of walls)if(x>w.x-TK.R&&x<w.x+w.w+TK.R&&y>w.y-TK.R&&y<w.y+w.h+TK.R)return true;return false};
function tkStep(c,dt,walls){const nx=c.x+c.vx*dt;if(tkHit(nx,c.y,walls))c.vx=-c.vx;else c.x=nx;const ny=c.y+c.vy*dt;if(tkHit(c.x,ny,walls))c.vy=-c.vy;else c.y=ny}
function tkPos(sh,now,walls){let c=TK_C.get(sh.i);if(!c){c={x:sh.x,y:sh.y,vx:sh.vx,vy:sh.vy,t:sh.t};TK_C.set(sh.i,c)}while(c.t+8<=now){tkStep(c,.008,walls);c.t+=8}return c}
function tkOver(s){const ps=allPeers().sort((a,b)=>(s.sc[b]|0)-(s.sc[a]|0)||(s.kl[b]|0)-(s.kl[a]|0));
  hostEnd(ps.map(p=>({n:peerName(p),v:`${s.sc[p]|0}승 · 격파 ${s.kl[p]|0}`})),`🛡 ${peerName(ps[0])} 우승!`)}
addMode("tank",{name:"탱크 결투",icon:"🛡",desc:"반사 포탄 결투 · 승리 조건: 3승 (탑다운)",min:2,elim:true,opts:[],
  keys:["🛡 ",{k:"grab"}," 발사 · 벽 반사 · 자기 포탄 주의"]},{key:"tk",td:true,
  cfg:{spd:.55,r:20},
  make(){const M={id:"tank",w:TK.GW*TK.C,h:TK.GH*TK.C,walls:[],rocks:[],noDark:1,void:"#1a2014",floor(){floorTiles(0,0,M.w,M.h,TK.C/2,"#c8b888","#c0b080")}};tkSync(M);return M},
  arena(){return tdMap()},
  start(){G.tk={rd:1,seed:(G.sd|0)+1,sc:{},kl:{},sh:[],nid:1,ph:"play",rs:G.st,nx:0,win:null}},
  host(){const s=G.tk,now=nowMs();if(!s||now<G.st)return;s.sh=s.sh.filter(x=>now<x.t+TK.LIFE);const al=sqAlive();
    if(s.ph==="play"){if((G.n0>=2?al.length<=1:al.length===0)||now>=s.rs+TK.RT){const w=al.length===1?al[0]:null;if(w)s.sc[w]=(s.sc[w]|0)+1;s.win=w;s.ph="gap";s.nx=now+2400;s.sh=[]}}
    else if(now>=s.nx){if(Object.values(s.sc).some(v=>v>=TK.WIN)||s.rd>=7)return tkOver(s);s.rd++;s.seed=(G.sd|0)+s.rd*7919;s.ph="play";s.rs=now+800;s.win=null;G.out=[];G.ot={}}},
  on(topic,from,d){const s=G.tk,now=nowMs();if(!s||s.ph!=="play"||now<s.rs)return;
    if(topic==="tkf"){if(G.out.includes(from)||s.sh.filter(x=>x.o===from).length>=TK.MAX)return;const a=+d.a||0;s.sh.push({i:s.nid++,o:from,x:+d.x||0,y:+d.y||0,vx:Math.cos(a)*TK.SP,vy:Math.sin(a)*TK.SP,t:now})}
    if(topic==="tkh"){const k=s.sh.findIndex(x=>x.i===(d.i|0));if(k<0||G.out.includes(from))return;const sh=s.sh[k];s.sh.splice(k,1);G.out.push(from);G.ot[from]=now-G.st;if(sh.o!==from)s.kl[sh.o]=(s.kl[sh.o]|0)+1;s.ev={k:"x",t:from,at:now}}},
  round(){me._tkrd=-1},
  lock(){const s=G.tk;return!s||s.ph!=="play"||nowMs()<s.rs},
  act(now){const s=G.tk;if(!s||!playing()||isOut(myPeer)||s.ph!=="play"||nowMs()<s.rs||now<(me._tkcd||0))return true;
    if(s.sh.filter(x=>x.o===myPeer).length>=TK.MAX){popup(me.x+PW/2,me.y-30,"장전 중","#a99cc8");return true}
    me._tkcd=now+TK.CD;const d=me.dir||{x:me.f||1,y:0},f=feet(me.x,me.y),cx=f.x,cy=f.y-8;let x=cx+d.x*30,y=cy+d.y*30;const M=tdMap();if(tkHit(x,y,M.walls)){x=cx;y=cy}
    toHost("tkf",{x:Math.round(x),y:Math.round(y),a:Math.atan2(d.y,d.x)});me.shoveT=now;sfx2("throw",.5);return true},
  btn(){return"발사"},
  tick(dt,now){const s=G.tk,M=tdMap();if(!s)return;tkSync(M);
    if(me._tkrd!==s.rd){me._tkrd=s.rd;TK_C.clear();const ps=allPeers().sort(),i=Math.max(0,ps.indexOf(myPeer))%TK_SP.length,[cx,cy]=TK_SP[i];placeMe({x:cx*TK.C+TK.C/2-PW/2,y:cy*TK.C+TK.C/2-PH+8});me.dir={x:cx<5?1:-1,y:0}}
    if(s.ev&&s.ev.at!==me._tkev){me._tkev=s.ev.at;const q=posOf(s.ev.t);if(q)boom(q.x+PW/2,q.y+PH/2);sfx2("boom",.6)}
    if(!playing()||isOut(myPeer)||s.ph!=="play")return;const t=nowMs(),f=feet(me.x,me.y),c={x:f.x,y:f.y-8};
    for(const sh of s.sh){if(sh.o===myPeer&&t-sh.t<260)continue;const p=tkPos(sh,t,M.walls);if(Math.hypot(p.x-c.x,p.y-c.y)<TK.R+17&&me._tkh!==sh.i){me._tkh=sh.i;toHost("tkh",{i:sh.i});break}}},
  deco(t){const s=G.tk;if(!s)return;const M=tdMap(),now=nowMs();
    for(const sh of s.sh){const p=tkPos(sh,now,M.walls);ctx.fillStyle="rgba(0,0,0,.25)";ctx.beginPath();ctx.ellipse(p.x,p.y+10,7,3,0,0,7);ctx.fill();
      inkC(p.x,p.y,TK.R+.5,sh.o===myPeer?"#ffd97a":"#5b5670",2.6);ctx.fillStyle="rgba(255,255,255,.6)";ctx.beginPath();ctx.arc(p.x-TK.R*.3,p.y-TK.R*.35,TK.R*.3,0,7);ctx.fill()}},
  drawAs(c,t){if(c.ghost)return false;const x=c.gx+PW/2,y=c.gy+PH-14-c.z;let a;
    if(c.peer===myPeer){const d=me.dir||{x:me.f||1,y:0};a=Math.atan2(d.y,d.x)}else{const o=others.get(c.peer),A=me._tka||(me._tka={});const vx=o?+o.p.vx||0:0,vy=o?+o.p.vy||0:0;if(Math.hypot(vx,vy)>30)A[c.peer]=Math.atan2(vy,vx);a=A[c.peer]??(c.f<0?Math.PI:0)}
    ctx.save();ctx.translate(x,y);ctx.fillStyle="rgba(0,0,0,.3)";ctx.beginPath();ctx.ellipse(0,14,26,9,0,0,7);ctx.fill();ctx.rotate(a);
    for(const y of [-18,8]){inkR(-23,y,46,10,5,"#6f6a7e",2.8);ctx.fillStyle=SI;for(let k=-19+(t*40)%8;k<20;k+=8)ctx.fillRect(k,y+1,2.4,8)}
    const tc=sSoft(c.color),td=sMix(tc,"#4a3440",.26);inkR(-20,-12,40,24,7,tc,3);ctx.fillStyle="rgba(255,255,255,.4)";ctx.fillRect(-15,-9.5,26,3);inkR(6,-4.5,25,9,3,td,2.8);inkR(27,-6,6,12,3,td,2.6);
    inkC(0,0,10,td,2.8);SF(ctx,SSTAR(0,0,5.6),"#fffdf8");ctx.restore();
    ctx.textAlign="center";outlined(ctx,(c.isMe?"나":c.name),x,y-30,c.isMe?"#ffcf3d":"#f4eefc",15,FONT_B,4);return true},
  overlay(){const s=G.tk;if(!s)return;const now=nowMs();ctx.textAlign="left";outlined(ctx,`🛡 ${s.rd}라운드 · 먼저 ${TK.WIN}승`,16,36,"#f4eefc",22);board(s.sc,v=>v+"승",70);
    ctx.textAlign="center";if(s.ph==="gap")outlined(ctx,s.win?`🏆 ${peerName(s.win)} 라운드 승리!`:"무승부!",W/2,H/2-80,"#ffcf3d",44,FONT_D,8);
    else if(now<s.rs)outlined(ctx,"준비...",W/2,H/2-80,"#fff",48,FONT_D,8);else timerText(s.rs+TK.RT);
    if(isOut(myPeer))hint("💥 펑! 다음 라운드 기다리는 중","#a99cc8");else hint([{k:"grab"}," 발사 · 한 번에 4발까지 · 벽에 튕겨서 맞혀"])}
});

// ================= 🤠 서부 결투: 서바이벌 — 조준한 사람을 "발사!"에 쏜다. 빠른 총알이 먼저, 맞으면 탈락 =================
const WD_FAKE=["발...사과!","발레!","발로 차!","발자국!","박사!","발...표!","발사... 할까?","발사믹 식초!"];
function wdRound(s,now){s.rd++;s.ph="wait";s.sig=now+2600+Math.random()*3600;s.fk=[];s.dq=[];s.rt={};s.first=0;s.shots=[];
  const n=Math.random()<.35?0:Math.random()<.6?1:2;for(let i=0;i<n;i++){const t=now+1400+Math.random()*Math.max(300,s.sig-now-2100);s.fk.push([t,WD_FAKE[Math.floor(Math.random()*WD_FAKE.length)]])}s.fk.sort((a,b)=>a[0]-b[0])}
function wdSlot(p){const ps=allPeers().sort(),n=Math.max(2,ps.length),i=Math.max(0,ps.indexOf(p)),a=Math.PI+i/n*Math.PI*2;return{x:640+Math.cos(a)*270,y:390+Math.sin(a)*190,f:Math.cos(a)>0?-1:1}}
const wdAlive=()=>allPeers().filter(p=>!G.out.includes(p));
function wdTarget(s,p){const al=wdAlive().filter(x=>x!==p);if(!al.length)return null;const a=s.aim[p];if(a&&al.includes(a))return a;
  const ps=allPeers().sort(),i=ps.indexOf(p);for(let k=1;k<ps.length;k++){const q=ps[(i+k)%ps.length];if(al.includes(q))return q}return al[0]}
function wdPress(){const s=G.wd;if(!s||!playing()||s.ph!=="wait"||isOut(myPeer)||me._wdr===s.rd)return;me._wdr=s.rd;const now=nowMs();
  if(now<s.sig){toHost("wdq",{});popup(me.x+PW/2,me.y-40,"성급했다! 이번 판 못 쏨","#ff5a6e");sfx2("wrong")}else{toHost("wdf",{rt:now-s.sig});me.shoveT=performance.now();const q=wdSlot(myPeer);popup(q.x+me.f*26,q.y-50,"탕!","#ffcf3d");impact(q.x+me.f*24,q.y-20);sfx2("boom",.55);shakeUntil=Math.max(shakeUntil,performance.now()+90)}}
function wdAim(d){const s=G.wd;if(!s||isOut(myPeer))return;const al=wdAlive().filter(x=>x!==myPeer).sort((a,b)=>Math.atan2(wdSlot(a).y-390,wdSlot(a).x-640)-Math.atan2(wdSlot(b).y-390,wdSlot(b).x-640));if(!al.length)return;
  const cur=wdTarget(s,myPeer),i=Math.max(0,al.indexOf(cur)),t=al[(i+d+al.length)%al.length];me._wdaim=t;toHost("wda",{t});sfx2("land",.3)}
addMode("west",{name:"서부 결투",icon:"🤠",desc:"\"발사!\" 신호에 사격 · 먼저 맞히면 승리 (탑다운)",min:2,elim:true,opts:[],
  keys:["🤠 ",{k:"left"},{k:"right"}," 조준 바꾸기 · \"발사!\"에 Space / ",{k:"grab"}," · 가짜 신호에 쏘면 그 판 못 쏨"]},{key:"wd",td:true,
  make(){return{id:"west",w:W,h:H,walls:[],rocks:[{x:150,y:130,r:20,c:"#5a9a4a"},{x:1140,y:620,r:20,c:"#5a9a4a"},{x:1120,y:140,r:20,c:"#5a9a4a"}],noDark:1,void:"#2a1a10",
    floor(t){ctx.fillStyle="#efc48e";ctx.fillRect(0,0,W,H);
      ctx.fillStyle="rgba(200,140,80,.28)";for(let i=0;i<70;i++)ctx.fillRect((i*173)%W,(i*97)%H,18,4);
      ctx.fillStyle="#e2b27a";ctx.beginPath();ctx.ellipse(640,390,320,230,0,0,7);ctx.fill();
      const x=(t*90)%(W+200)-100,y=600+Math.sin(t*3)*10;tdArt(x,y,g=>{g.rotate(t*5);SL(g,SE(0,0,16)+SE(2,1,10)+"M-14 -5C-4 2 6 -4 13 7M-6 14C-4 2 2 -4 7 -14","#94623c",3)})}}},
  arena(){return tdMap()},
  start(){const s={rd:0,aim:{},kl:{},best:{}};wdRound(s,G.st);G.wd=s},
  host(){const s=G.wd,now=nowMs();if(!s||now<G.st)return;const al=wdAlive();
    if(s.ph==="wait"){const live=al.filter(p=>!s.dq.includes(p));
      if((s.first&&now>=s.first+350)||now>=s.sig+3200||(!live.length&&now>=s.sig)){
        const order=Object.keys(s.rt).filter(p=>al.includes(p)).sort((a,b)=>s.rt[a]-s.rt[b]),dead=new Set();
        for(const p of order){if(dead.has(p))continue;const t=wdTarget(s,p);if(!t)continue;s.shots.push({by:p,t,rt:s.rt[p],hit:!dead.has(t)});if(!dead.has(t)){dead.add(t);s.kl[p]=(s.kl[p]|0)+1}}
        for(const p of dead){G.out.push(p);G.ot[p]=now-G.st}s.ph="res";s.nx=now+3000;s.at=now}}
    else if(s.ph==="res"&&now>=s.nx){if(al.length<=1||s.rd>=12){const out=G.out.slice().reverse();
      hostEnd([...al.map(p=>({n:peerName(p),v:`🤠 최후의 총잡이 · ${s.kl[p]|0}킬`})),...out.map(p=>({n:peerName(p),v:`쓰러짐 · ${s.kl[p]|0}킬${s.best[p]?` · ${(s.best[p]/1000).toFixed(3)}초`:""}`}))],al.length===1?`🤠 ${peerName(al[0])} 최후의 총잡이!`:"🤠 아무도 안 남았다");return}wdRound(s,now)}},
  on(topic,from,d){const s=G.wd,now=nowMs();if(!s||G.out.includes(from))return;
    if(topic==="wda"){const t=String(d.t||"");if(t!==from&&allPeers().includes(t))s.aim[from]=t;return}
    if(s.ph!=="wait"||s.rt[from]!==undefined||s.dq.includes(from))return;
    if(topic==="wdq")s.dq.push(from);
    if(topic==="wdf"){if(now<s.sig-1500)return; // trust the shooter's own clock: devices' clocks differ a little
     const rt=clamp(+d.rt||0,60,4000);s.rt[from]=rt;if(!s.best[from]||rt<s.best[from])s.best[from]=rt;if(!s.first)s.first=now}},
  lock(){return true},
  act(){wdPress();return true},
  btn(){return"🔫 발사"},
  tick(dt,now){const s=G.wd;if(!s)return;if(jumpQueued){jumpQueued=false;wdPress()}const q=wdSlot(myPeer);me.x=q.x-PW/2;me.y=q.y-PH+8;me.vx=me.vy=0;
    const t=wdTarget(s,myPeer),tq=t?wdSlot(t):null;me.f=tq?(tq.x>q.x?1:-1):q.f;
    if(!BOT){const L=keys.left,R=keys.right;if(L&&!me._wkl)wdAim(-1);if(R&&!me._wkr)wdAim(1);me._wkl=L;me._wkr=R}
    if(s.ph==="res"&&me._wdres!==s.rd){me._wdres=s.rd;sfx2("boom",.5);for(const sh of s.shots)if(sh.hit)hitMark(sh.t,sh.t===myPeer&&!BOT)}},
  deco(t){const s=G.wd;if(!s)return;const now=nowMs();
    // my aim line (only I see it), and the shots flying when a round resolves
    if(!isOut(myPeer)&&s.ph==="wait"){const tg=wdTarget(s,myPeer);if(tg){const a=wdSlot(myPeer),b=wdSlot(tg);ctx.setLineDash([10,10]);ctx.lineDashOffset=-t*30;ctx.strokeStyle="rgba(255,60,70,.6)";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(a.x,a.y-20);ctx.lineTo(b.x,b.y-20);ctx.stroke();ctx.setLineDash([]);
      ctx.strokeStyle="#ff3a4a";ctx.lineWidth=3;ctx.beginPath();ctx.arc(b.x,b.y-24,30,0,7);ctx.moveTo(b.x-40,b.y-24);ctx.lineTo(b.x-20,b.y-24);ctx.moveTo(b.x+20,b.y-24);ctx.lineTo(b.x+40,b.y-24);ctx.moveTo(b.x,b.y-64);ctx.lineTo(b.x,b.y-44);ctx.moveTo(b.x,b.y-4);ctx.lineTo(b.x,b.y+16);ctx.stroke()}}
    if(s.ph==="res"){s.shots.forEach((sh,k)=>{const a=wdSlot(sh.by),b=wdSlot(sh.t),u=clamp((now-s.at-k*160)/180,0,1);if(u<=0)return;const x=a.x+(b.x-a.x)*u,y=a.y-20+(b.y-a.y)*u;
      ctx.strokeStyle="rgba(255,230,140,.85)";ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(a.x+(b.x-a.x)*Math.max(0,u-.25),a.y-20+(b.y-a.y)*Math.max(0,u-.25));ctx.lineTo(x,y);ctx.stroke();
      if(u<.5){ctx.fillStyle="#ffcf3d";ctx.beginPath();ctx.arc(a.x+(b.x>a.x?22:-22),a.y-20,10*(1-u*2)+4,0,7);ctx.fill()}
      if(u>=1&&now-s.at-k*160<900){ctx.textAlign="center";outlined(ctx,sh.hit?"탕!":"빗나감",b.x,b.y-70,sh.hit?"#ff3a4a":"#fff",30,FONT_D,6)}})}},
  above(c){const s=G.wd;if(!s)return;const x=c.gx+PW/2,y=c.gy-30;ctx.textAlign="center";
    if(s.dq.includes(c.peer))outlined(ctx,"성급함",x,y,"#ff5a6e",16,FONT_B,4);else if(s.ph==="res"&&s.rt[c.peer]!==undefined&&!s.shots.some(z=>z.by===c.peer))outlined(ctx,"쏘기 전에 맞음",x,y,"#ff9a4d",15,FONT_B,4);else if(s.ph==="res"&&s.rt[c.peer]!==undefined)outlined(ctx,(s.rt[c.peer]/1000).toFixed(3)+"초",x,y,"#ffcf3d",16,FONT_B,4);
    // the gun in hand, pointing at whoever this player aims at
    const tg=wdTarget(s,c.peer);if(tg){const a=wdSlot(c.peer),b=wdSlot(tg),ang=Math.atan2(b.y-a.y,b.x-a.x);ctx.save();ctx.translate(a.x+Math.cos(ang)*20,a.y-18+Math.sin(ang)*6);ctx.rotate(ang);
      SP(ctx,"M-3 0L6 0L4 12L-5 11Z","#c98d55",2.4);SP(ctx,"M-4 -5L21 -5L21 1L7 2L6 5L2 5L1 2L-4 2Z","#a7a9b8",2.4);SL(ctx,"M4 -3L17 -3","#dfe2ea",1.6);ctx.restore()}},
  overlay(){const s=G.wd;if(!s)return;const now=nowMs(),al=wdAlive();ctx.textAlign="left";outlined(ctx,`🤠 ${s.rd}라운드 · 생존 ${al.length}명`,16,36,"#f4eefc",22);
    const onMe=al.filter(p=>p!==myPeer&&wdTarget(s,p)===myPeer).length;if(!isOut(myPeer)&&onMe)outlined(ctx,`🎯 조준당함 ×${onMe}`,16,64,"#ff5a6e",18);
    ctx.textAlign="center";
    if(s.ph==="wait"){if(now>=s.sig)outlined(ctx,"발사!!",W/2,150,"#ff3a4a",96,FONT_D,12);
      else{const fk=s.fk.find(([t])=>now>=t&&now<t+900);if(fk)outlined(ctx,fk[1],W/2,150,"#fff4d8",72,FONT_D,10);else outlined(ctx,"...",W/2,150,"rgba(255,255,255,.7)",60,FONT_D,8)}}
    else{const h=s.shots.filter(x=>x.hit).length;outlined(ctx,h?`💥 ${h}명 쓰러짐!`:"명중 없음",W/2,150,"#ffcf3d",44,FONT_D,8)}
    if(isOut(myPeer))hint("💀 피격 · 관전 중","#a99cc8");else hint(s.dq.includes(myPeer)?"🙈 조기 사격 · 이번 판 사격 불가":[{k:"left"},{k:"right"}," 조준 · \"발사!\"에만 Space / ",{k:"grab"}])}
});

// ================= 🕵 라스트 맨 스탠딩: everyone looks like the crowd; find each other and strike =================
const LM={W:1700,H:1150,COL:"#c8b8a0",ROCKS:[{x:850,y:575,r:70,fountain:1},{x:300,y:260,r:22,tree:1},{x:1400,y:260,r:22,tree:1},{x:300,y:900,r:22,tree:1},{x:1400,y:900,r:22,tree:1}],CD:1600,RV:4000,T:150000};
const lmSpd=()=>SPEED*.42;
const lmSegOk=(ax,ay,bx,by)=>{for(const r of LM.ROCKS){const dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy||1,u=clamp(((r.x-ax)*dx+(r.y-ay)*dy)/l2,0,1),px=ax+dx*u,py=ay+dy*u;if(Math.hypot(px-r.x,py-r.y)<r.r+30)return false}return true};
function lmPick(R,x,y){for(let k=0;k<30;k++){const a=R()*Math.PI*2,d=120+R()*380,nx=clamp(x+Math.cos(a)*d,70,LM.W-70),ny=clamp(y+Math.sin(a)*d,70,LM.H-70);if(lmSegOk(x,y,nx,ny))return[nx,ny]}return[x,y]}
const LM_C=new Map();
function lmNpc(k,t){let c=LM_C.get(k);if(!c||c.sd!==G.sd){const R=rng((G.sd|0)*131+k*977+3);let x,y;for(let i=0;i<50;i++){x=80+R()*(LM.W-160);y=80+R()*(LM.H-160);if(LM.ROCKS.every(r=>Math.hypot(x-r.x,y-r.y)>r.r+40))break}
    c={sd:G.sd,R,segs:[{t0:-99,t1:R()*2,x0:x,y0:y,x1:x,y1:y}]};LM_C.set(k,c)}
  while(c.segs[c.segs.length-1].t1<t){const L=c.segs[c.segs.length-1],R=c.R;
    if(L.x0!==L.x1||L.y0!==L.y1||R()<.3){if(R()<.45){c.segs.push({t0:L.t1,t1:L.t1+.4+R()*2.2,x0:L.x1,y0:L.y1,x1:L.x1,y1:L.y1});continue}}
    const [nx,ny]=lmPick(R,L.x1,L.y1),d=Math.hypot(nx-L.x1,ny-L.y1);c.segs.push({t0:L.t1,t1:L.t1+Math.max(.2,d/lmSpd()),x0:L.x1,y0:L.y1,x1:nx,y1:ny});if(c.segs.length>60)c.segs.splice(0,20)}
  let S=c.segs[0];for(const g of c.segs)if(g.t0<=t&&t<g.t1){S=g;break}
  const u=clamp((t-S.t0)/(S.t1-S.t0||1),0,1);return{x:S.x0+(S.x1-S.x0)*u,y:S.y0+(S.y1-S.y0)*u,mv:S.x0!==S.x1||S.y0!==S.y1,f:S.x1>=S.x0?1:-1}}
const lmN=()=>{const s=G.lm;return s?s.n:0},lmT=()=>Math.max(0,(nowMs()-G.st)/1000);
function lmTargets(f){const s=G.lm,out=[],t=lmT();if(!s)return out;
  for(const p of allPeers()){if(p===myPeer||G.out.includes(p))continue;const g=ffeet(p);if(g)out.push({p,x:g.x,y:g.y})}
  for(let k=0;k<s.n;k++){if(s.dn.includes(k))continue;const q=lmNpc(k,t);out.push({k,x:q.x,y:q.y})}return out}
addMode("lms",{name:"가짜 시민 찾기",icon:"🕵",desc:"시민 사이에 숨은 암살자 찾기 (탑다운)",min:2,elim:true,opts:[],
  keys:["🕵 시민인 척 · ",{k:"grab"}," 공격 · 시민 공격 시 위치 노출"]},{key:"lm",td:true,
  cfg:{spd:.42},
  make(){return{id:"plaza",w:LM.W,h:LM.H,walls:[],rocks:LM.ROCKS.map(r=>Object.assign({},r,{c:r.fountain?"#8ab8d8":undefined})),noDark:1,void:"#1a1a20",
    floor(t){floorTiles(0,0,LM.W,LM.H,50,"#b8b0a0","#b0a898");ctx.fillStyle="#a8c98a";for(const [x,y,w,h] of [[120,120,240,90],[1340,120,240,90],[120,940,240,90],[1340,940,240,90]]){roundRect(ctx,x,y,w,h,20);ctx.fill()}
      ctx.fillStyle="rgba(255,255,255,.5)";for(let i=0;i<14;i++){const a=t*1.5+i*.45;ctx.beginPath();ctx.arc(850+Math.cos(a)*40,560+Math.sin(a)*20,3,0,7);ctx.fill()}}}},
  arena(){return tdMap()},
  start(){const n=clamp(18+allPeers().length*4,20,44);G.lm={n,dn:[],rv:{},kl:{},ev:null,end:G.st+tmo("lms",LM.T/1000)*1000}},
  host(){const s=G.lm,now=nowMs();if(!s||now<G.st)return;const al=sqAlive();
    if((G.n0>=2?al.length<=1:al.length===0)||now>=s.end){const out=G.out.slice().reverse();
      hostEnd([...al.map(p=>({n:peerName(p),v:`🕵 생존 · ${s.kl[p]|0}명 제거`})),...out.map(p=>({n:peerName(p),v:`제거됨 · ${s.kl[p]|0}명 제거`}))],al.length===1?`🕵 ${peerName(al[0])} 최후의 1인!`:`🕵 ${al.length}명 생존`)}},
  on(topic,from,d){const s=G.lm,now=nowMs();if(!s||now<G.st||G.out.includes(from))return;const a=ffeet(from);if(!a)return;
    if(topic==="lmp"){const t=String(d.t||"");if(t===from||G.out.includes(t)||!allPeers().includes(t))return;const b=ffeet(t);if(!b||dist(a,b)>95)return;
      G.out.push(t);G.ot[t]=now-G.st;s.kl[from]=(s.kl[from]|0)+1;s.ev={k:"p",t,by:from,at:now}}
    if(topic==="lmn"){const k=d.k|0;if(k<0||k>=s.n||s.dn.includes(k))return;const q=lmNpc(k,lmT());if(dist(a,q)>95)return;s.dn.push(k);s.rv[from]=now+LM.RV;s.ev={k:"n",x:q.x,y:q.y,by:from,at:now}}},
  round(){const M=tdMap();placeMe(tdSpawn(M));me._lmcd=0},
  act(now){const s=G.lm;if(!s||!playing()||isOut(myPeer)||now<(me._lmcd||0))return true;me._lmcd=now+LM.CD;me.shoveT=now;sfx2("shove",.6);
    const f=feet(me.x,me.y),d=me.dir||{x:me.f||1,y:0},aim={x:f.x+d.x*34,y:f.y+d.y*34};let best=null,bd=58;
    for(const e of lmTargets(f)){const dd=dist(aim,e);if(dd<bd){bd=dd;best=e}}
    shoveAim(92,best?best.x-f.x:d.x,best?best.y-f.y:d.y,!!best);if(best&&best.p){toHost("lmp",{t:best.p});impact(best.x,best.y-30)}else if(best){toHost("lmn",{k:best.k});impact(best.x,best.y-30)}return true},
  btn(){return"공격"},
  crowd(){const s=G.lm;if(!s||G.ph!=="play")return[];const t=lmT(),L=[];for(let k=0;k<s.n;k++){if(s.dn.includes(k))continue;const q=lmNpc(k,t);L.push({id:"n"+k,x:q.x-PW/2,y:q.y-PH+8,f:q.f,mv:q.mv})}return L},
  drawAs(c,t){if(isOut(myPeer)||c.ghost)return false;const real=c.peer&&c.peer[0]!=="n"||c.isMe;
    const d=Object.assign({},c,{color:LM.COL,hat:0,eye:0,name:"",isMe:false,host:false,emo:null,lo:0});drawChar(ctx,d,t);
    const x=c.gx+PW/2;if(c.isMe||c.peer===myPeer){ctx.textAlign="center";outlined(ctx,"▼",x,c.gy-4,"#ffcf3d",14,FONT_B,3)}
    const s=G.lm;if(real&&s&&nowMs()<(s.rv[c.peer]||0)){ctx.textAlign="center";outlined(ctx,"❗",x,c.gy-12+Math.sin(t*10)*3,"#ff3a4a",26,FONT_D,4);ctx.strokeStyle="rgba(255,58,74,.8)";ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(x,c.gy+PH-4,30,10,0,0,7);ctx.stroke()}
    return true},
  tick(dt,now){const s=G.lm;if(!s)return;if(s.ev&&s.ev.at!==me._lmev){me._lmev=s.ev.at;
      if(s.ev.k==="n"){popup(s.ev.x,s.ev.y-60,"헛방! 시민","#ff9a4d");stars(s.ev.x,s.ev.y-20);sfx2("wrong",.5)}else{const q=posOf(s.ev.t);if(q){boom(q.x+PW/2,q.y+PH/2)}sfx2("tag")}}},
  post(){const s=G.lm;if(!s||G.ph!=="play")return;const e=nowMs()-G.st;if(e<50000)return;const k=(e-50000)%12000;if(k>1200)return;
    for(const p of sqAlive()){const q=posOf(p);if(!q)continue;const x=q.x+PW/2-camX,y=q.y+PH-camY-20,u=k/1200;ctx.strokeStyle=`rgba(255,80,90,${1-u})`;ctx.lineWidth=5;ctx.beginPath();ctx.arc(x,y,18+u*90,0,7);ctx.stroke()}},
  overlay(){const s=G.lm;if(!s)return;timerText(s.end);const e=nowMs()-G.st;ctx.textAlign="left";outlined(ctx,`🕵 남은 사람 ${sqAlive().length}명`,16,36,"#f4eefc",22);
    if(isOut(myPeer))hint("💀 당했다! 이제 누가 진짜인지 다 보여","#a99cc8");
    else hint(nowMs()<(s.rv[myPeer]||0)?"❗ 위치 노출":e>=50000?"💓 12초마다 위치 공개":["시민처럼 천천히 · 수상한 사람에게 ",{k:"grab"}," 공격"],nowMs()<(s.rv[myPeer]||0)?"#ff5a6e":undefined)}
});

// ================= 🧭 미로 탈출: dark maze, find the exit, a minotaur roams =================
const MZ={CW:14,CH:10,T:88,SPD:.6,CATCH:34,TIME:120000};
function mzGen(seed){const R=rng(seed),{CW,CH}=MZ,TW=CW*2+1,TH=CH*2+1,g=new Uint8Array(TW*TH).fill(1),seen=new Uint8Array(CW*CH),st=[[0,0]];seen[0]=1;g[1*TW+1]=0;
  // growing tree (half newest, half random cell): shorter corridors and more forks than a pure backtracker
  while(st.length){const ix=R()<.5?st.length-1:Math.floor(R()*st.length),[x,y]=st[ix],nb=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>[x+dx,y+dy,dx,dy]).filter(([a,b])=>a>=0&&b>=0&&a<CW&&b<CH&&!seen[b*CW+a]);
    if(!nb.length){st.splice(ix,1);continue}const [a,b,dx,dy]=nb[Math.floor(R()*nb.length)];g[(2*y+1+dy)*TW+2*x+1+dx]=0;g[(2*b+1)*TW+2*a+1]=0;seen[b*CW+a]=1;st.push([a,b])}
  // braid: most dead ends get a second way out, so the minotaur can't corner you in a one-way tunnel
  const ways=(x,y)=>[[1,0],[-1,0],[0,1],[0,-1]].filter(([dx,dy])=>!g[(2*y+1+dy)*TW+2*x+1+dx]);
  for(let y=0;y<CH;y++)for(let x=0;x<CW;x++){if(ways(x,y).length!==1||R()>.75)continue;
    const c=[[1,0],[-1,0],[0,1],[0,-1]].filter(([dx,dy])=>{const a=x+dx,b=y+dy;return a>=0&&b>=0&&a<CW&&b<CH&&g[(2*y+1+dy)*TW+2*x+1+dx]});if(c.length){const [dx,dy]=c[Math.floor(R()*c.length)];g[(2*y+1+dy)*TW+2*x+1+dx]=0}}
  for(let y=1;y<TH-1;y++)for(let x=1;x<TW-1;x++)if(g[y*TW+x]&&((x%2===0)!==(y%2===0))&&R()<.07)g[y*TW+x]=0;
  // a few small open halls to circle around in
  for(let k=0;k<3;k++){const a=1+Math.floor(R()*(CW-3)),b=1+Math.floor(R()*(CH-3));for(let y=2*b+1;y<=2*b+3;y++)for(let x=2*a+1;x<=2*a+3;x++)g[y*TW+x]=0}
  // the exit: the cell farthest from the start
  const D=new Int32Array(TW*TH).fill(-1),q=[TW+1];D[TW+1]=0;while(q.length){const u=q.shift();for(const d of [1,-1,TW,-TW]){const v=u+d;if(!g[v]&&D[v]<0){D[v]=D[u]+1;q.push(v)}}}
  let ex=TW+1;for(let i=0;i<D.length;i++)if(D[i]>D[ex]&&(i%TW)%2===1&&((i/TW|0)%2===1))ex=i;
  const T=MZ.T,walls=[],S={top:"#4a4060",side:"#2a2238",z:46};
  for(let y=0;y<TH;y++){let x=0;while(x<TW){if(!g[y*TW+x]){x++;continue}let e=x;while(e+1<TW&&g[y*TW+e+1])e++;walls.push(Object.assign({x:x*T,y:y*T,w:(e-x+1)*T,h:T},S));x=e+1}}
  return{g,TW,TH,walls,ex:{x:(ex%TW)*T+T/2,y:(ex/TW|0)*T+T/2},sp:{x:T*1.5,y:T*1.5}}}
function mzBfs(mz,ax,ay,bx,by){const {g,TW}=mz,T=MZ.T,s=Math.floor(ay/T)*TW+Math.floor(ax/T),e=Math.floor(by/T)*TW+Math.floor(bx/T);if(g[s]||g[e])return null;
  const pv=new Int32Array(g.length).fill(-2),q=[s];pv[s]=-1;while(q.length){const u=q.shift();if(u===e)break;for(const d of [1,-1,TW,-TW]){const v=u+d;if(!g[v]&&pv[v]===-2){pv[v]=u;q.push(v)}}}
  if(pv[e]===-2)return null;const P=[];for(let k=e;k!==-1;k=pv[k])P.unshift(k);return P.map(k=>({x:(k%TW)*T+T/2,y:(k/TW|0)*T+T/2}))}
function mzOver(s){const ps=allPeers(),es=s.es.filter(p=>ps.includes(p)),rest=ps.filter(p=>!es.includes(p));
  hostEnd([...es.map((p,i)=>({n:peerName(p),v:`${i+1}등 탈출 · ${(s.et[p]/1000).toFixed(1)}초`})),...rest.map(p=>({n:peerName(p),v:`갇힘 · 잡힌 ${s.cn[p]|0}번`}))],es.length?`🧭 ${peerName(es[0])} 1등 탈출!`:"🧭 탈출자 없음")}
addMode("maze",{name:"미로 탈출",icon:"🧭",desc:"어두운 미로 탈출 · 미노타우로스 주의 (탑다운)",min:1,elim:true,opts:[],
  keys:["🧭 출구(초록 문)를 찾아! 🐂 미노타우로스한테 잡히면 처음으로 · ",{k:"grab"}," 대시"]},{key:"mz",td:true,
  cfg:{spd:MZ.SPD,dcd:()=>2600},
  make(){const mz=mzGen((G.sd|0)*3+1),T=MZ.T;return{id:"maze",w:mz.TW*T,h:mz.TH*T,walls:mz.walls,rocks:[],mz,void:"#08060e",lights:[{x:mz.ex.x,y:mz.ex.y,r:200}],
    floor(){floorTiles(0,0,mz.TW*T,mz.TH*T,T,"#3a3448","#36304a")}}},
  arena(){return tdMap()},
  dark(){return isOut(myPeer)?null:{r:250,a:.975}},
  start(){const M=tdMap(),m=M.mz;G.mz={es:[],et:{},cn:{},cd:{},mn:{x:(m.TW>>1|1)*MZ.T+MZ.T/2,y:(m.TH>>1|1)*MZ.T+MZ.T/2},ev:null,end:G.st+tmo("maze",MZ.TIME/1000)*1000,need:Math.min(3,allPeers().length)}},
  host(){const s=G.mz,now=nowMs();if(!s||now<G.st)return;const M=tdMap(),m=M.mz,ps=allPeers(),run=ps.filter(p=>!s.es.includes(p));
    if(s.es.length>=s.need||!run.length||now>=s.end)return mzOver(s);
    // minotaur: chase the nearest runner it can reach, else wander
    const mn=s.mn;if(now>=(s.rp||0)){s.rp=now+400;let tgt=null,bd=760;for(const p of run){if(now<(s.cd[p]||0))continue;const f=ffeet(p);if(!f)continue;const d=dist(f,mn);if(d<bd){bd=d;tgt=f}}
      if(!tgt&&(!s.wp||dist(s.wp,mn)<40)){const k=Math.floor(Math.random()*m.g.length);if(!m.g[k])s.wp={x:(k%m.TW)*MZ.T+MZ.T/2,y:(k/m.TW|0)*MZ.T+MZ.T/2}}
      const g=tgt||s.wp;s.path=g?mzBfs(m,mn.x,mn.y,g.x,g.y):null;s.hunt=!!tgt}
    const P=s.path;if(P&&P.length){while(P.length>1&&dist(P[0],mn)<6)P.shift();const w=P[0],d=dist(w,mn),v=SPEED*(s.hunt?.56:.4)*lastDt;if(d>1){const k=Math.min(1,v/d);mn.x+=(w.x-mn.x)*k;mn.y+=(w.y-mn.y)*k}}
    for(const p of run){if(now<(s.cd[p]||0))continue;const f=ffeet(p);if(f&&dist(f,mn)<MZ.CATCH){s.cd[p]=now+3000;s.cn[p]=(s.cn[p]|0)+1;s.ev={k:"c",t:p,at:now};s.path=null;s.rp=now+1200}}
    if(now-(s.pp||0)>90){s.pp=now;pushPresence(true)}},
  on(topic,from){const s=G.mz,now=nowMs();if(topic!=="mze"||!s||s.es.includes(from))return;const f=ffeet(from),M=tdMap();if(!f||dist(f,M.mz.ex)>80)return;
    s.es.push(from);s.et[from]=now-G.st;G.out.push(from);s.ev={k:"e",t:from,at:now}},
  round(){const M=tdMap(),sp=M.mz.sp,ps=allPeers().sort(),i=Math.max(0,ps.indexOf(myPeer));placeMe({x:sp.x+((i%3)-1)*24-PW/2,y:sp.y+((i/3|0)%3-1)*24-PH+8});me._mnx=null},
  lock(){return nowMs()<(me._mzst||0)},
  crowd(){const s=G.mz;if(!s||G.ph!=="play")return[];if(me._mnx==null){me._mnx=s.mn.x;me._mny=s.mn.y}const k=Math.min(1,lastDt*10);me._mnx+=(s.mn.x-me._mnx)*k;me._mny+=(s.mn.y-me._mny)*k;
    return[{id:"mino",x:me._mnx-PW/2,y:me._mny-PH+8,f:s.mn.x>=me._mnx?1:-1,mv:true}]},
  drawAs(c,t){if(c.peer!=="mino")return false;const x=c.gx+PW/2,y=c.gy+PH-8,b=Math.sin(t*10)*3;ctx.save();ctx.translate(x,y);
    ctx.fillStyle="rgba(0,0,0,.35)";ctx.beginPath();ctx.ellipse(0,4,30,10,0,0,7);ctx.fill();
    ctx.translate(0,b-3);if((c.f||1)<0)ctx.scale(-1,1);
    for(const s of [-1,1])SP(ctx,SE(s*12,1,8,5),"#5a3b2e",3);
    for(const s of [-1,1])SP(ctx,`M${s*13} -62C${s*30} -60 ${s*36} -74 ${s*30} -92C${s*46} -84 ${s*46} -52 ${s*20} -48Z`,"#f6e6c8",3);
    SP(ctx,"M0 -70C20 -70 32 -52 32 -30C32 -8 19 0 0 0C-19 0 -32 -8 -32 -30C-32 -52 -20 -70 0 -70Z","#a8674e",3.8);
    SP(ctx,"M-16 -68C-12 -80 -4 -74 0 -79C6 -74 14 -79 18 -67C10 -60 -8 -60 -16 -68Z","#5a3b2e",3);
    for(const s of [-1,1]){SF(ctx,SE(4+s*11,-45,5.4,5),"#ffe9a8");SF(ctx,SE(4+s*11,-45,2.4),"#d9544f");SL(ctx,`M${4+s*19} -55L${4+s*6} -50`,SI,3.4)}
    SP(ctx,SE(4,-28,16,11.5),"#e3b195",3);SF(ctx,SE(-2,-30,2.6,3.4),SI);SF(ctx,SE(10,-30,2.6,3.4),SI);SL(ctx,"M-1 -23C-3 -13 11 -13 9 -23",SI,5.4);SL(ctx,"M-1 -23C-3 -13 11 -13 9 -23","#ffd35c",2.6);
    for(const s of [-1,1]){ctx.save();ctx.translate(s*29,-22);ctx.scale(s,1);SP(ctx,"M-4 -6C4 -8 12 -3 11 4C9 10 0 10 -5 6",  "#a8674e",3);ctx.restore()}
    ctx.restore();return true},
  tick(dt,now){const s=G.mz;if(!s)return;const M=tdMap();
    if(s.ev&&s.ev.at!==me._mzev){me._mzev=s.ev.at;if(s.ev.t===myPeer&&s.ev.k==="c"){placeMe({x:M.mz.sp.x-PW/2,y:M.mz.sp.y-PH+8});me._mzst=now+1200;popup(me.x+PW/2,me.y-40,"잡혔다! 처음부터","#ff5a6e");sfx2("lose")}
      else if(s.ev.k==="e"){const q=posOf(s.ev.t);if(q)confetti(q.x+PW/2,q.y);sfx2("power",.5)}}
    if(!playing()||isOut(myPeer))return;const f=feet(me.x,me.y),dm=dist(f,s.mn);
    if(dm<320&&now-(me._mzgr||0)>900){me._mzgr=now;sfx2("stomp",.25);if(dm<200)shakeUntil=Math.max(shakeUntil,now+120)}
    if(dist(f,M.mz.ex)<60&&now-xtReq>500){xtReq=now;toHost("mze",{})}},
  deco(t){const M=tdMap(),e=M.mz.ex;tdArt(e.x,e.y,g=>{SP(g,"M-31 20L-31 -26C-31 -60 31 -60 31 -26L31 20Z","#6fae9b",3.6);SP(g,"M-22 20L-22 -25C-22 -48 22 -48 22 -25L22 20Z",Math.floor(t*3)%2?"#b6f5dd":"#8fe3c8",3);SP(g,SE(13,-8,3),"#ffd35c",2)});
    ctx.textAlign="center";outlined(ctx,"EXIT",e.x,e.y-58,"#5ef0c0",18,FONT_D,4)},
  overlay(){const s=G.mz;if(!s)return;timerText(s.end);
    // every 10 s an arrow by my feet points at the exit for 2.5 s
    if(playing()&&!s.es.includes(myPeer)&&!isOut(myPeer)){const e=(nowMs()-G.st)/1000%10;if(e<2.5){const ex=tdMap().mz.ex,f=feet(me.x,me.y),a=Math.atan2(ex.y-f.y,ex.x-f.x),r=84+Math.sin(e*7)*6;ctx.save();ctx.globalAlpha=e>2.1?(2.5-e)/.4:1;ctx.translate(f.x-camX+Math.cos(a)*r,f.y-24-camY+Math.sin(a)*r);ctx.rotate(a);SP(ctx,"M-20 -8L2 -8L2 -20L24 0L2 20L2 8L-20 8Z","#8fe3c8",4);ctx.restore()}}
    ctx.textAlign="left";outlined(ctx,`🧭 탈출 ${s.es.length}/${s.need}`,16,36,"#f4eefc",22);
    if(s.es.includes(myPeer))hint("🎉 탈출 성공! 구경 중","#5ef0c0");else{const d=dist(feet(me.x,me.y),s.mn);hint(d<300?"🐂 쿵... 쿵... 접근 중":["목표: 출구 · ",{k:"grab"}," 대시"],d<300?"#ff5a6e":undefined)}}
});

// ---------- menu ----------
(function(){MODE_GROUPS.splice(2,0,["⚔ 대결·생존 (탑다운)",["tank","west","lms","maze"]]);PARTY_MODES.push("tank","west","maze");
  if(typeof TRACKS!=="undefined"){TRACKS.tank=TRACKS.sumo||TRACKS.tag;TRACKS.west=TRACKS.tag;TRACKS.lms=TRACKS.hide||TRACKS.tag;TRACKS.maze=TRACKS.hide||TRACKS.tag}})();

// ================= bots =================
function tkTrace(x,y,a,T,walls,foes,me0){const c={x,y,vx:Math.cos(a)*TK.SP,vy:Math.sin(a)*TK.SP};for(let t=0;t<T;t+=1/60){tkStep(c,1/60,walls);
  if(t>.25&&Math.hypot(c.x-me0.x,c.y-me0.y)<24)return null;for(const f of foes)if(Math.hypot(c.x-f.x,c.y-f.y)<20)return{t,f}}return null}
TB.tank=b=>{const s=G.tk,br=b.br,M=tdMap(),now=nowMs();if(!s||s.ph!=="play"||now<s.rs)return;const f=feet(me.x,me.y),c={x:f.x,y:f.y-8};
  // dodge shells that will come close
  for(const sh of s.sh){if(sh.o===myPeer&&now-sh.t<400)continue;const p=tkPos(sh,now,M.walls),q={x:p.x,y:p.y,vx:p.vx,vy:p.vy};for(let t=0;t<.7;t+=1/30){tkStep(q,1/30,M.walls);if(Math.hypot(q.x-c.x,q.y-c.y)<34){if(Math.random()<[.4,.75,.95][lvl()]){const l=Math.hypot(q.vx,q.vy)||1;br.dg={x:-q.vy/l,y:q.vx/l,until:now+350}}break}}}
  if(br.dg&&now<br.dg.until){tdJoy={x:br.dg.x,y:br.dg.y};return}
  const foes=sqAlive().filter(p=>p!==myPeer).map(ffeet).filter(Boolean).map(g=>({x:g.x,y:g.y-8}));if(!foes.length)return;
  if(now>=(br.aimT||0)){br.aimT=now+[600,350,220][lvl()];let best=null;const near=foes.sort((a,b2)=>dist(a,c)-dist(b2,c))[0];const A=[Math.atan2(near.y-c.y,near.x-c.x)];for(let k=0;k<24;k++)A.push(k/24*Math.PI*2);
    for(const a of A){const r=tkTrace(c.x+Math.cos(a)*30,c.y+Math.sin(a)*30,a,1.6,M.walls,foes,c);if(r&&(!best||r.t<best.t))best={t:r.t,a}}
    if(best&&Math.random()<[.45,.7,.9][lvl()]){me.dir={x:Math.cos(best.a),y:Math.sin(best.a)};grabQueued=true;br.hold=now+150;return}}
  if(now<(br.hold||0)){tdJoy={x:0,y:0};return}
  const t=foes.sort((a,b2)=>dist(a,c)-dist(b2,c))[0];if(dist(t,c)>220)tdSteer(b,t.x,t.y+8,{near:30});else{if(!br.wp||dist(br.wp,f)<30||Math.random()<lastDt*.3){const q=tdSpawn(M);br.wp=feet(q.x,q.y)}tdSteer(b,br.wp.x,br.wp.y,{near:20})}};
TB.west=b=>{const s=G.wd,br=b.br,now=nowMs();if(!s||s.ph!=="wait")return;if(br.rd!==s.rd){br.rd=s.rd;br.rt=[380,300,235][lvl()]+(Math.random()-.5)*[160,120,80][lvl()];br.fk=Math.random()<[.16,.08,.03][lvl()];
    const al=wdAlive().filter(p=>p!==myPeer),mine=al.filter(p=>wdTarget(s,p)===myPeer),t=lvl()>0&&mine.length&&Math.random()<.7?mine[Math.floor(Math.random()*mine.length)]:al[Math.floor(Math.random()*al.length)];if(t)toHost("wda",{t})}
  if(br.fk&&s.fk.some(([t])=>now>=t+150&&now<t+600)){br.fk=false;wdPress();return}if(now>=s.sig+br.rt)wdPress()};
TB.lms=b=>{const s=G.lm,br=b.br,now=nowMs();if(!s)return;const f=feet(me.x,me.y),t=lmT();br.obs=br.obs||{};
  // watch everyone the same way (players and townsfolk alike): who keeps turning, who got exposed
  const ents=lmTargets(f);for(const e of ents){const id=e.p||("n"+e.k),o=br.obs[id]||(br.obs[id]={x:e.x,y:e.y,a:null,ch:[]});const dx=e.x-o.x,dy=e.y-o.y;
    if(Math.hypot(dx,dy)>2){const a=Math.atan2(dy,dx);if(o.a!==null&&Math.abs(((a-o.a+Math.PI*3)%(Math.PI*2))-Math.PI)<Math.PI-.5)o.ch.push(now);o.a=a}o.ch=o.ch.filter(x=>now-x<2500);o.x=e.x;o.y=e.y}
  let tgt=null,bd=520;for(const e of ents){const id=e.p||("n"+e.k),o=br.obs[id],sus=(e.p&&now<(s.rv[e.p]||0))||(o&&o.ch.length>=3);if(!sus)continue;const d=dist(e,f);if(d<bd){bd=d;tgt=e}}
  if(!tgt&&now-G.st>70000&&Math.random()<lastDt*.05*(lvl()+1)){const near=ents.filter(e=>dist(e,f)<90);if(near.length)br.gamble=near[Math.floor(Math.random()*near.length)]}
  if(!tgt&&br.gamble)tgt=br.gamble;
  if(tgt&&lvl()>0||tgt&&br.gamble){const d=dist(tgt,f);tdSteer(b,tgt.x,tgt.y,{near:0});if(d<52&&now>=(me._lmcd||0)&&Math.random()<lastDt*(2+lvl()*2)){me.dir={x:(tgt.x-f.x)/(d||1),y:(tgt.y-f.y)/(d||1)};grabQueued=true;br.gamble=null}return}
  // otherwise walk like a townsperson: straight lines, pauses
  if(br.pz&&now<br.pz){tdJoy={x:0,y:0};return}if(!br.wp||dist(br.wp,f)<12){if(br.wp&&Math.random()<.45){br.pz=now+400+Math.random()*2200;br.wp=null;return}const R=Math.random,[x,y]=lmPick(R,f.x,f.y);br.wp={x,y}}
  const dx=br.wp.x-f.x,dy=br.wp.y-f.y,l=Math.hypot(dx,dy)||1;tdJoy={x:dx/l,y:dy/l}};
TB.maze=b=>{const s=G.mz,br=b.br,M=tdMap(),now=nowMs();if(!s||s.es.includes(myPeer)||nowMs()<(me._mzst||0))return;const f=feet(me.x,me.y);
  if(dist(f,s.mn)<200&&lvl()>0){tdFlee(b,[s.mn],f,M);return}
  if(lvl()===0&&now>(br.cz||0)&&Math.random()<lastDt*.15){br.cz=now+2000;const q=tdSpawn(M);br.lost=feet(q.x,q.y)}if(br.lost&&now<br.cz){tdSteer(b,br.lost.x,br.lost.y,{near:20});return}
  // bots don't know where the exit is until they've seen it: explore the dark first
  if(!br.known&&dist(f,M.mz.ex)<[520,680,840][lvl()])br.known=1;
  if(br.known){tdSteer(b,M.mz.ex.x,M.mz.ex.y,{near:0});return}
  if(!br.xp||dist(br.xp,f)<50||now>(br.xpT||0)){const m=M.mz;for(let k=0;k<40;k++){const i=Math.floor(Math.random()*m.g.length);if(m.g[i])continue;const p={x:(i%m.TW)*MZ.T+MZ.T/2,y:(i/m.TW|0)*MZ.T+MZ.T/2};if(dist(p,f)>500&&dist(p,m.sp)>dist(f,m.sp)-150){br.xp=p;br.xpT=now+9000;break}}}
  if(br.xp)tdSteer(b,br.xp.x,br.xp.y,{near:20})};
