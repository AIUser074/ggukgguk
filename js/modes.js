"use strict";
// ---------- extra party modes: tag, gem rush, side-scrolling obstacle race, falling tiles, OX quiz ----------
// Each mode is a MODES entry plus hooks in XT[id]:
//   start()  host, once when the round begins (put the mode's state into G)
//   host()   host, every frame while playing        on(topic,from,data)  host, a player's request
//   round()  everyone, once per round (place me)   tick(dt,now)  everyone, every frame while playing
//   deco(t)  world-space drawing                    overlay()  screen-space HUD
//   arena()  a custom map (otherwise the shared arena maps are used when the mode has maps:true)
const XT={},XKEYS=["tg","gm","rc","hx","ox"],XTOPICS=["tag","gkick","tile","rfin"];
const XOPT={tt:10,gt:60,rl:1,rh:1};
function addMode(id,def,hooks){MODES[id]=def;MODE_ORDER.push(id);XT[id]=hooks;if(def.keys)MODE_KEYS[id]=def.keys;if(def.elim)ELIM[id]=1}
// option defaults for the new modes
const _newG=newG;newG=function(){const g=_newG();Object.assign(g.opt,XOPT,g.opt);return g};
G.opt=Object.assign({},XOPT,G.opt);
// requests for the new modes go to their hooks; everything else to the core
const _hostHandle=hostHandle;
hostHandle=function(topic,from,d){
  if(XTOPICS.includes(topic)){const h=XT[G.m];if(h&&h.on&&G.ph==="play"){h.on(topic,from,d||{});pushPresence(true)}return}
  _hostHandle(topic,from,d);
};
let xtRound=-1,xtBound=false,xtReq=0,xtL={};
function xtTick(dt){
  const now=performance.now();
  if(room&&!xtBound){xtBound=true;for(const t of XTOPICS)room.on(t,m=>{if(isHost&&!m.sameTab)hostHandle(t,String(m.peer),m.data||{})})}
  const h=XT[G.m];
  if(G.r!==xtRound){
    xtRound=G.r;xtL={};if(!(xtReq>=0&&xtReq<=performance.now()))xtReq=0; // a stale or wrong-clock stamp must never block requests
    if(isHost)for(const k of XKEYS)if(!h||k!==h.key)delete G[k];
    if(h&&G.ph==="play"){if(isHost&&h.start){h.start();pushPresence(true)}if(entered&&h.round)h.round()}
  }
  if(!h||G.ph!=="play"||!entered)return;
  if(isHost&&h.host)h.host();
  if(h.tick)h.tick(dt,now);
}
function xtDeco(t){const h=XT[G.m];if(h&&h.deco&&G.ph!=="free")h.deco(t)}
function xtOverlay(){const h=XT[G.m];if(h&&h.overlay&&G.ph==="play"&&Date.now()>=G.st)h.overlay()}
function placeMe(sp){me.x=sp.x;me.y=sp.y;me.vx=me.vy=0;camX=clamp(me.x+PW/2-W/2,0,Math.max(0,worldW()-W))}
const secs=ms=>Math.max(0,Math.ceil(ms/1000));
function timerText(end){ctx.textAlign="center";outlined(ctx,"⏱ "+secs(end-Date.now()),W/2,40,"#f4eefc",26,FONT_D,6)}
function board(sc,fmt,y0){ // little leaderboard, top-left
  const ids=[...new Set([...allPeers(),...Object.keys(sc)])].sort((a,b)=>(sc[b]||0)-(sc[a]||0)).slice(0,5);
  let y=y0||28;for(const p of ids){ctx.fillStyle="rgba(18,13,34,.8)";roundRect(ctx,14,y-16,230,24,8);ctx.fill();
    ctx.fillStyle=peerColor(p);ctx.beginPath();ctx.arc(28,y-4,7,0,7);ctx.fill();
    ctx.textAlign="left";outlined(ctx,`${peerName(p)}${p===myPeer?" (나)":""}`,42,y+2,p===myPeer?"#ffcf3d":"#fff",15,FONT_B,3);
    ctx.textAlign="right";outlined(ctx,fmt(sc[p]||0),238,y+2,"#fff",15,FONT_B,3);y+=28}
}
function posOf(p){if(p===myPeer)return{x:me.x,y:me.y};const o=others.get(p);return o?{x:o.dx,y:o.dy}:null}
function touching(p){const o=others.get(p);return o&&Math.abs(o.dx-me.x)<PW+4&&Math.abs(o.dy-me.y)<PH+4}

// ================= 🏃 술래잡기 (countdown tag) =================
const secs1=ms=>(Math.max(0,ms)/1000).toFixed(1);
// a big crowd shares the time: with 10 s each, 8 players took almost 3 minutes and everyone who was out just watched
const tagT=()=>{const t=[7,10,15].includes(G.opt.tt)?G.opt.tt:10,n=G.n0||allPeers().length;return Math.max(3,Math.round(t*Math.min(1,4/Math.max(1,n))*2)/2)};
addMode("tag",{name:"술래잡기",icon:"🏃",desc:"술래일 때 시간 감소 · 0초면 탈락",min:2,maps:true,elim:true,
  opts:[{k:"tt",label:"내 시간",vals:[7,10,15],fmt:v=>v+"초 (4명 기준)"}],keys:["🏃 도망 · 술래면 ",{k:"right"}," 몸으로 터치"]},{key:"tg",
  start(){const tl={};for(const p of allPeers())tl[p]=tagT()*1000;G.tg={it:null,cd:0,tl,ev:null}},
  host(){const t=G.tg;if(!t)return;const now=Date.now();if(now<G.st)return;
    const alive=allPeers().filter(p=>!G.out.includes(p));
    for(const p of alive)if(t.tl[p]===undefined)t.tl[p]=tagT()*1000;
    if(G.n0>=2?alive.length<=1:alive.length===0){const order=[...alive,...G.out.slice().reverse()];
      hostEnd(order.map(p=>({n:peerName(p),v:alive.includes(p)?`생존! ${secs1(t.tl[p])}초 남음`:`${(G.ot[p]/1000|0)}초에 탈락`})),alive.length?`🏃 ${peerName(alive[0])} 승리!`:"🏃 끝!");return}
    if(!t.it||!alive.includes(t.it)){if(now<t.cd)return;t.it=alive[Math.floor(Math.random()*alive.length)];t.cd=now+1500;t.ev={to:t.it,at:now};pushPresence(true);return}
    if(now<t.cd)return; // a fresh 술래 gets a moment before the clock runs
    t.tl[t.it]=Math.max(0,Math.round(t.tl[t.it]-lastDt*1000));
    if(t.tl[t.it]<=0){const p=t.it;G.out.push(p);G.ot[p]=now-G.st;t.ev={boom:p,at:now};t.it=null;t.cd=now+1500;pushPresence(true)}},
  on(topic,from,d){if(topic!=="tag")return;const t=G.tg,now=Date.now();if(!t||t.it!==from||now<t.cd||now<G.st)return;
    const to=String(d.to||"");if(to===from||!allPeers().includes(to)||G.out.includes(to))return;t.it=to;t.cd=now+1500;t.ev={by:from,to,at:now}},
  round(){placeMe(spawnPoint())},
  tick(dt,now){const t=G.tg;if(!t||!playing())return;
    if(t.ev&&t.ev.at!==xtL.ev){xtL.ev=t.ev.at;
      if(t.ev.boom){const q=posOf(t.ev.boom);if(q)boom(q.x+PW/2,q.y+PH/2);toast(t.ev.boom===myPeer?"💥 시간 끝! 탈락":`💥 ${peerName(t.ev.boom)} 탈락!`)}
      else{toast(t.ev.to===myPeer?"🏃 내가 술래 · 터치로 넘기기":`🏃 ${peerName(t.ev.to)} 술래!`);if(typeof sfx==="function")sfx("tag")}}
    if(t.it===myPeer&&!isOut(myPeer)&&Date.now()>=t.cd&&now-xtReq>250)for(const [p] of others)if(!isOut(p)&&touching(p)){xtReq=now;toHost("tag",{to:p});break}},
  overlay(){const t=G.tg;if(!t)return;const sc={};for(const p of allPeers())sc[p]=isOut(p)?0:(t.tl[p]??tagT()*1000);board(sc,v=>v>0?"⏱ "+secs1(v):"💀",40);
    const p=t.it&&posOf(t.it);if(p){const x=p.x+PW/2-camX,y=p.y-camY-58,b=Math.sin(Date.now()/120)*4,left=t.tl[t.it]||0,hot=left<5000;
      ctx.fillStyle="#ff3b5c";ctx.beginPath();ctx.moveTo(x-12,y-14+b);ctx.lineTo(x+12,y-14+b);ctx.lineTo(x,y+2+b);ctx.fill();
      ctx.textAlign="center";outlined(ctx,"술래 "+secs1(left),x,y-20+b,hot&&Math.floor(Date.now()/150)%2?"#fff":"#ff3b5c",hot?24:20,FONT_D,5)}
    if(isOut(myPeer)){hint("👻 구경 중","#a99cc8");return}
    const cool=Date.now()<t.cd;
    if(t.it===myPeer){ctx.textAlign="center";outlined(ctx,"⏱ "+secs1(t.tl[myPeer]||0),W/2,110,"#ff5a6e",46,FONT_D,8);hint(cool?"🏃 잠깐! 곧 터치 가능":"🏃 터치로 넘기기 · 시간 감소 중","#ff5a6e")}
    else if(t.it)hint(`🏃 술래: ${peerName(t.it)}`)}
});

// ================= 💎 보석 쟁탈전 (push gems into your team's vault) =================
const GR=18,VAULT=[250,1030],GEM_MAX=12;
const hoardArena={id:"hoard",w:W,sky:["#1b2350","#43307a"],top:"#ffcf3d",gnd:["#2a2050","#ffcf3d"],
  plats:[{x:0,y:680,w:W,h:40,ground:true},{x:470,y:540,w:340,h:18},{x:110,y:470,w:170,h:18},{x:1000,y:470,w:170,h:18},{x:560,y:390,w:160,h:18},{x:300,y:320,w:120,h:18},{x:860,y:320,w:120,h:18}],
  spawn(){const t=G.tm[myPeer]|0;return{x:t===0?40+Math.random()*150:W-190+Math.random()*150,y:680-PH}},
  bg(t){const c=zoneCount(xtL.gems||[]);
    for(const s of [0,1]){const x0=s?VAULT[1]:0,w=s?W-VAULT[1]:VAULT[0];ctx.fillStyle=TEAM[s];ctx.globalAlpha=.2;ctx.fillRect(x0,0,w,H);ctx.globalAlpha=.5;
      ctx.fillRect(s?x0:x0+w-6,120,6,560);ctx.globalAlpha=.18;ctx.font=`150px ${FONT_D}`;ctx.textAlign="center";ctx.fillStyle="#fff";ctx.fillText(String(c[s]),x0+w/2,330);ctx.globalAlpha=1;
      ctx.textAlign="center";outlined(ctx,`${TEAMNAME[s]} 금고`,x0+w/2,160,TEAM[s],22,FONT_D,5)}}};
function zoneCount(L){const c=[0,0];for(const g of L){if(g.x<VAULT[0])c[0]++;else if(g.x>VAULT[1])c[1]++}return c}
function stepGem(g,dt){
  g.vy+=1500*dt;g.x+=g.vx*dt;g.y+=g.vy*dt;
  for(const p of hoardArena.plats)if(g.x+GR>p.x&&g.x-GR<p.x+p.w&&g.y+GR>p.y&&g.y-GR<p.y+p.h){
    if(g.y<p.y+p.h/2){if(g.vy>=0){g.y=p.y-GR;g.vy=-Math.abs(g.vy)*.42;if(Math.abs(g.vy)<70)g.vy=0;g.vx*=Math.pow(.3,dt)}}
    else{g.y=p.y+p.h+GR;g.vy=Math.abs(g.vy)*.4}}
  if(g.x<GR){g.x=GR;g.vx=Math.abs(g.vx)*.6}if(g.x>W-GR){g.x=W-GR;g.vx=-Math.abs(g.vx)*.6}if(g.y<GR){g.y=GR;g.vy=Math.abs(g.vy)*.5}
  g.vx=clamp(g.vx,-1300,1300);g.vy=clamp(g.vy,-1300,1300);
}
function gemBump(L){for(let a=0;a<L.length;a++)for(let b=a+1;b<L.length;b++){const p=L[a],q=L[b],dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy);
  if(d>0&&d<GR*2){const nx=dx/d,ny=dy/d,o=(GR*2-d)/2;p.x-=nx*o;p.y-=ny*o;q.x+=nx*o;q.y+=ny*o;const rv=(q.vx-p.vx)*nx+(q.vy-p.vy)*ny;if(rv<0){const j=-rv*.8;p.vx-=j*nx/2;p.vy-=j*ny/2;q.vx+=j*nx/2;q.vy+=j*ny/2}}}}
function applyGK(g,d){g.vx=clamp(+d.vx||0,-1300,1300);g.vy=clamp(+d.vy||0,-1300,700);
  if(typeof d.x==="number"&&Math.abs(d.x-g.x)<120)g.x=d.x;if(typeof d.y==="number"&&Math.abs(d.y-g.y)<120)g.y=d.y}
// how old the host's last state is when it reaches me (clock offset from presence samples)
function hostAge(){const o=hostPeer&&others.get(hostPeer);return o&&o.p&&o.p.t?clamp(Date.now()-o.p.t-(o.off||0),0,250)/1000+.03:.05}
let gseq=0;
function reconcileGems(s,L){
  const age=hostAge(),ids=new Set(),kq=xtL.kq||{},kt=xtL.kt||{};
  for(const a of s.b||[]){const [i,x,y,vx,vy]=a;ids.add(i);const tgt={i,x,y,vx,vy};for(let k=age;k>1e-4;k-=1/60)stepGem(tgt,Math.min(k,1/60)); // where it is *now*
    const g=L.find(g=>g.i===i);if(!g){L.push(tgt);continue}
    if(((s.q||{})[myPeer]|0)<(kq[i]|0)&&performance.now()-(kt[i]||0)<700)continue; // my kick isn't in the host's state yet: trust my own copy
    const e=Math.hypot(tgt.x-g.x,tgt.y-g.y);
    if(e>140)Object.assign(g,tgt);else{g.x+=(tgt.x-g.x)*.3;g.y+=(tgt.y-g.y)*.3;g.vx=tgt.vx;g.vy=tgt.vy}}
  for(let k=L.length-1;k>=0;k--)if(!ids.has(L[k].i))L.splice(k,1);
}
addMode("gems",{name:"보석 쟁탈전",icon:"💎",desc:"보석 굴려 금고에 넣기 · 많은 팀 승리",min:2,team:true,
  opts:[{k:"gt",label:"시간",vals:[45,60,90],fmt:v=>v+"초"}],keys:["💎 몸으로 밀어서 ",{k:"left"},{k:"right"}," 우리 금고로"]},{key:"gm",
  arena(){return hoardArena},
  start(){G.gm={b:[],n:1,q:{},nx:G.st,t:0,end:G.st+(G.opt.gt||60)*1000};xtL.gems=[]},
  host(){const s=G.gm;if(!s)return;const now=Date.now(),L=xtL.gems||(xtL.gems=[]);
    if(now>=s.nx&&L.length<GEM_MAX){L.push({i:s.n++,x:W/2+(Math.random()-.5)*320,y:40,vx:(Math.random()-.5)*240,vy:0});s.nx=now+(L.length<7?500:5000)}
    s.b=L.map(g=>[g.i,Math.round(g.x),Math.round(g.y),Math.round(g.vx),Math.round(g.vy)]);s.t=now;
    if(now>=s.end){const c=zoneCount(L),w=c[0]>c[1]?0:c[1]>c[0]?1:-1;
      hostEnd([0,1].sort((a,b)=>c[b]-c[a]).map(k=>({n:`${TEAMNAME[k]}팀`,v:"💎 "+c[k]})),w<0?"💎 무승부!":`💎 ${TEAMNAME[w]}팀 승리!`)}},
  on(topic,from,d){const s=G.gm;if(topic!=="gkick"||!s)return;const g=(xtL.gems||[]).find(g=>g.i===d.i);if(!g)return;applyGK(g,d);s.q[from]=d.q|0},
  round(){placeMe(hoardArena.spawn());xtL.kq={};xtL.kt={};xtL.kc={}},
  tick(dt,now){const s=G.gm;if(!s)return;const L=xtL.gems||(xtL.gems=[]);
    if(!isHost&&s.t&&s.t!==xtL.gt){xtL.gt=s.t;reconcileGems(s,L)}
    if(!BOT){const st=Math.min(dt,.05);for(const g of L)stepGem(g,st);gemBump(L)}
    if(!playing()||me.s==="held")return;
    const kc=xtL.kc||(xtL.kc={}),kq=xtL.kq||(xtL.kq={}),kt=xtL.kt||(xtL.kt={});
    for(const g of L){const cx=clamp(g.x,me.x,me.x+PW),cy=clamp(g.y,me.y,me.y+PH),dx=g.x-cx,dy=g.y-cy;
      if(dx*dx+dy*dy>=GR*GR||kc[g.i]>now-120)continue;kc[g.i]=now;
      let nx=g.x-(me.x+PW/2),ny=g.y-(me.y+PH/2);const l=Math.hypot(nx,ny)||1;nx/=l;ny/=l;
      const d={i:g.i,vx:Math.round(nx*430+me.vx*.95),vy:Math.round(Math.min(ny*430+me.vy*.4,-140)),x:Math.round(g.x),y:Math.round(g.y),q:++gseq};
      applyGK(g,d);kq[g.i]=d.q;kt[g.i]=now;toHost("gkick",d)}},
  deco(t){for(const g of xtL.gems||[])drawGem(g.x,g.y,GR,g.x<VAULT[0]?"#ff8a9a":g.x>VAULT[1]?"#8ac4ff":"#5ef0c0",t+g.i)},
  overlay(){const s=G.gm;if(!s)return;timerText(s.end);const c=zoneCount(xtL.gems||[]);
    ctx.textAlign="center";outlined(ctx,`💎 ${c[0]}`,W/2-70,80,TEAM[0],30,FONT_D,6);outlined(ctx,":",W/2,78,"#f4eefc",28,FONT_D,6);outlined(ctx,`${c[1]} 💎`,W/2+70,80,TEAM[1],30,FONT_D,6);
    for(const p of allPeers()){const q=posOf(p);if(!q||G.tm[p]===undefined)continue;const x=q.x+PW/2-camX,y=q.y-camY-44; // team tag over every head
      ctx.fillStyle="#000";roundRect(ctx,x-22,y-9,44,12,6);ctx.fill();ctx.fillStyle=TEAM[G.tm[p]];roundRect(ctx,x-20,y-7,40,8,4);ctx.fill()}
    const mt=G.tm[myPeer];if(mt!==undefined)hint(mt===0?"💎 ← 빨강 금고(왼쪽)":"💎 파랑 금고(오른쪽) →",TEAM[mt])}
});
function drawGem(x,y,r,c,t){
  ctx.fillStyle="#000";ctx.beginPath();ctx.moveTo(x,y-r-3);ctx.lineTo(x+r+3,y-r*.2);ctx.lineTo(x,y+r+4);ctx.lineTo(x-r-3,y-r*.2);ctx.closePath();ctx.fill();
  ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x,y-r);ctx.lineTo(x+r,y-r*.2);ctx.lineTo(x,y+r);ctx.lineTo(x-r,y-r*.2);ctx.closePath();ctx.fill();
  ctx.fillStyle="rgba(255,255,255,.6)";ctx.beginPath();ctx.moveTo(x,y-r);ctx.lineTo(x+r*.5,y-r*.2);ctx.lineTo(x,y-r*.2);ctx.closePath();ctx.fill();
  if(Math.sin(t*4)>.7){ctx.fillStyle="#fff";ctx.fillRect(x+r*.4,y-r-6,3,9);ctx.fillRect(x+r*.4-3,y-r-3,9,3)}
}

// ================= 🏎️ 장애물 레이스 (side-scrolling course, random theme every round) =================
const RTHEMES={
  meadow:{name:"🌳 초원",sky:["#5cb6ff","#d9f2ff"],gnd:["#6b4a2e","#7be07a"],top:"#ffcf3d",hill:["#a8dcff","#7cc86a"],w:{gap:3,steps:2,spring:1,mover:2,high:1,crumble:1,ham:2,spike:2,saw:1,pillars:1}},
  lava:{name:"🌋 용암동굴",sky:["#1a0606","#5a1408"],gnd:["#2a1a1a","#ff6a2a"],top:"#c0603a",hill:["#2a0e0a","#3e140c"],lava:1,w:{gap:3,pillars:3,saw:2,spike:2,crumble:2,mover:2,ham:1}},
  sky:{name:"☁️ 하늘길",sky:["#8ad0ff","#fff2d0"],gnd:["#ffffff","#ffffff"],cloud:1,top:"#ffffff",hill:["#d4eeff","#eef8ff"],w:{pillars:3,mover:3,spring:2,gap:2,ham:2,crumble:2,saw:1}},
  ice:{name:"🧊 얼음길",sky:["#0e2240","#2b5f8a"],gnd:["#2b5f8a","#dff4ff"],top:"#bfe8ff",hill:["#173658","#204a72"],w:{ice:3,gap:2,saw:2,spike:2,steps:2,high:1,pillars:1}},
  factory:{name:"🏭 공장",sky:["#2a2030","#4a3a50"],gnd:["#3a3040","#ffcf3d"],top:"#ff8ad8",hill:["#33293d","#3f3349"],w:{conv:3,laser:3,saw:2,crumble:1,gap:2,mover:2,spike:1}},
};
let courseCache={k:"",a:null};
function genCourse(seed,L,dif){
  dif=dif|0;const R=rng(seed||7),keys=Object.keys(RTHEMES),th=RTHEMES[keys[Math.floor(R()*keys.length)]],k=[.95,1.08,1.2][dif],hs=[.9,1.15,1.4][dif],gapCap=[240,270,300][dif],cpGap=[1200,1600,2100][dif];
  const P=[],hz=[],cps=[0];let x=0,nextCp=cpGap,last="";
  const ground=(w,ex)=>{P.push(Object.assign({x:Math.round(x),y:680,w:Math.round(w),h:40,ground:true},th.cloud?{cloud:1}:null,ex||{}));x+=w};
  const extra=[{},{sawgap:1,hamgap:1,combo:1},{sawgap:2,hamgap:2,combo:2,laserrun:1}][dif],wts=Object.assign({},th.w);for(const s in extra)wts[s]=(wts[s]||0)+extra[s];
  const pool=[];for(const s in wts)for(let i=0;i<wts[s];i++)pool.push(s);
  ground(700);
  while(x<L-700){
    let s=pool[Math.floor(R()*pool.length)];if(s===last)s=pool[Math.floor(R()*pool.length)];last=s;const gx=x;
    if(s==="gap"){x+=Math.min(gapCap,(130+R()*120)*k);ground(200+R()*200)}
    else if(s==="steps"){x+=60;for(let i=0;i<3;i++)P.push({x:Math.round(x+i*170),y:560-i*105,w:140,h:18});x+=3*170+90;ground(260)}
    else if(s==="spring"){P.push({x:Math.round(x),y:680,w:90,h:18,spring:1});x+=90+330+R()*80;ground(300)}
    else if(s==="mover"){for(let i=0;i<(dif>=2?2:1);i++){const bx=x+140;P.push({x:Math.round(bx),y:600,w:150,h:18,mv:1,bx:Math.round(bx),ax:110,sp:(.7+R()*.5)*hs,ph:R()*6});x+=400}x+=30;ground(260)}
    else if(s==="ice"){ground(480+R()*200,{ice:1});hz.push({k:"spike",x:Math.round(gx+200+R()*120),y:662,w:70+dif*15,h:18})}
    else if(s==="conv"){ground(380+R()*160,{cv:Math.round(-150*k)})}
    else if(s==="high"){x+=40;P.push({x:Math.round(x),y:580,w:150,h:18});P.push({x:Math.round(x+210),y:470,w:150,h:18});P.push({x:Math.round(x+420),y:580,w:150,h:18});x+=640;ground(260)}
    else if(s==="crumble"){x+=30;for(let i=0;i<4+dif;i++)P.push({x:Math.round(x+i*120),y:650,w:105-dif*12,h:18,crumble:1});x+=(4+dif)*120+30;ground(260)}
    else if(s==="pillars"){x+=60;const n=3+dif+Math.floor(R()*2);for(let i=0;i<n;i++){const w=[90,75,62][dif];P.push({x:Math.round(x),y:600-Math.round(R()*90),w,h:18});x+=w+Math.round((130+R()*60)*k)}ground(260)}
    else if(s==="spike"){const w=520+R()*120;ground(w);const n=1+dif;for(let i=0;i<n;i++)hz.push({k:"spike",x:Math.round(gx+130+i*(dif>=2?150:220)+R()*30),y:662,w:Math.round((60+R()*40)*k),h:18})}
    else if(s==="saw"){ground(560);hz.push({k:"saw",x:Math.round(gx+280),y:R()<.5?640:598,r:30,ax:Math.round(140+R()*60),sp:(1.6+R()*.8)*hs,ph:R()*6})}
    else if(s==="ham"){ground(460);hz.push({k:"ham",px:Math.round(gx+230),py:380,len:230,r:34,sp:(1.8+R()*.6)*hs,ph:R()*6,amp:1.05})}
    else if(s==="laser"){ground(480);for(let i=0;i<1+dif;i++)hz.push({k:"laser",x:Math.round(gx+130+i*150),cyc:2.4/hs,on:.45+.08*dif,ph:R()})}
    else if(s==="laserrun"){ground(620);for(let i=0;i<3;i++)hz.push({k:"laser",x:Math.round(gx+140+i*170),cyc:2.2/hs,on:.5,ph:i*.3})} // a wave you have to ride
    else if(s==="sawgap"){x+=Math.min(gapCap,170*k);hz.push({k:"saw",x:Math.round(gx+(x-gx)/2),y:560,r:30,ax:0,ay:95,sp:(1.7+R()*.6)*hs,ph:R()*6});ground(260)} // saw bobbing over a pit: time the jump
    else if(s==="hamgap"){x+=Math.min(gapCap,190*k);hz.push({k:"ham",px:Math.round(gx+(x-gx)/2),py:300,len:230,r:34,sp:(1.7+R()*.5)*hs,ph:R()*6,amp:1.1});ground(260)} // a hammer that swats you into the pit
    else if(s==="combo"){ground(640);hz.push({k:"spike",x:Math.round(gx+140),y:662,w:80,h:18});hz.push({k:"saw",x:Math.round(gx+380),y:640,r:30,ax:90,sp:2*hs,ph:R()*6});if(dif>=2)hz.push({k:"spike",x:Math.round(gx+540),y:662,w:70,h:18})}
    if(x>=nextCp){const g=P[P.length-1];if(g.ground){g.cpf=1;cps.push(g.x+20)}nextCp+=cpGap}
  }
  const fin=x+120;ground(900);
  return{id:"course",theme:th,w:Math.round(x),sky:th.sky,top:th.top,gnd:th.gnd,pit:1,plats:P,hz,cps,fin,
    spawn(){const c=xtL.cp||0;return{x:c+20+Math.random()*60,y:680-PH}},
    bg(t){
      for(const [f,c,h,a] of [[.15,th.hill[0],230,.004],[.35,th.hill[1],150,.006]]){ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(0,H);
        for(let sx=0;sx<=W;sx+=20)ctx.lineTo(sx,H-120-h*.5-Math.sin((sx+camX*f)*a)*h*.4);ctx.lineTo(W,H);ctx.fill()}
      if(th.lava){const g=ctx.createLinearGradient(0,H-36,0,H);g.addColorStop(0,"#ff9a2a");g.addColorStop(1,"#c0200a");ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(0,H);
        for(let sx=0;sx<=W;sx+=16)ctx.lineTo(sx,H-28-Math.sin(sx*.03+t*3)*4);ctx.lineTo(W,H);ctx.fill()}
      else if(th===RTHEMES.factory){ctx.strokeStyle="rgba(255,180,220,.12)";ctx.lineWidth=16;for(let i=0;i<7;i++){const sx=((i*220-camX*.3)%(W+220)+W+220)%(W+220)-110;ctx.beginPath();ctx.moveTo(sx,0);ctx.lineTo(sx,H);ctx.stroke()}}
      else for(let i=0;i<6;i++){const cx=((i*300-camX*.1+t*10)%(W+300)+W+300)%(W+300)-150;puff(cx,90+(i%3)*50,34,th===RTHEMES.ice||th.lava?"rgba(255,255,255,.15)":"rgba(255,255,255,.8)")}}};
}
const hzTime=()=>G.m==="tt"?TT.t:(Date.now()-G.st)/1000;
function hzPos(h,t){
  if(h.k==="saw")return{x:h.x+Math.sin(t*h.sp+h.ph)*h.ax,y:h.y+(h.ay?Math.cos(t*h.sp+h.ph)*h.ay:0)};
  if(h.k==="ham"){const a=Math.sin(t*h.sp+h.ph)*h.amp;return{x:h.px+Math.sin(a)*h.len,y:h.py+Math.cos(a)*h.len,a,v:Math.cos(t*h.sp+h.ph)}}
  if(h.k==="laser"){const ph=(t/h.cyc+h.ph)%1;return{on:ph<h.on,warn:ph>.82}}
  return h;
}
function circleHitsMe(x,y,r){const cx=clamp(x,me.x+4,me.x+PW-4),cy=clamp(y,me.y+4,me.y+PH);return (x-cx)**2+(y-cy)**2<r*r}
addMode("race2",{name:"장애물 레이스",icon:"🏎️",desc:"랜덤 코스 레이스",min:1,
  opts:[{k:"rl",label:"코스 길이",vals:[0,1,2],fmt:v=>["짧게","보통","길게"][v]},{k:"rh",label:"난이도",vals:[0,1,2],fmt:v=>["순한맛","보통","매운맛"][v]}],keys:[{k:"right"},{k:"jump"}," 달려! 함정 조심"]},{key:"rc",
  arena(){const k=G.sd+":"+(G.opt.rl|0)+":"+(G.opt.rh??1);if(courseCache.k!==k)courseCache={k,a:genCourse(G.sd,[4500,6500,8500][G.opt.rl|0]||6500,G.opt.rh??1)};return courseCache.a},
  start(){G.rc={fin:[]}},
  host(){const r=G.rc;if(!r)return;const now=Date.now(),n=allPeers().length,first=r.fin.length?G.st+r.fin[0][1]:0;
    if(r.fin.length>=n||(first&&now-first>FIN_WAIT)||now-G.st>300000){const done=new Set(r.fin.map(f=>f[2]));
      const res=r.fin.map(f=>({n:f[0],v:fmtMs(f[1])}));for(const p of allPeers())if(!done.has(p))res.push({n:peerName(p),v:"완주 실패"});
      hostEnd(res,r.fin.length?`🏎️ 1등 ${clean(r.fin[0][0])}!`:"🏎️ 시간 종료")}},
  on(topic,from,d){const r=G.rc;if(topic!=="rfin"||!r||r.fin.some(f=>f[2]===from))return;r.fin.push([peerName(from),Math.max(0,Math.round(+d.ms||0)),from])},
  round(){const a=arena();if(a)for(const p of a.plats){p.cr=0;p.broken=false}xtL.cp=0;placeMe({x:20+Math.random()*300,y:680-PH})},
  tick(dt,now){const a=arena();if(!a||!playing())return;
    for(const c of a.cps)if(me.x>c&&c>(xtL.cp||0)&&me.onGround){xtL.cp=c;popup(me.x+PW/2,me.y-20,"체크포인트!","#5ef0c0")}
    if(!xtL.fin&&me.x+PW/2>=a.fin){xtL.fin=1;toHost("rfin",{ms:Date.now()-G.st});popup(me.x+PW/2,me.y-20,"도착!","#5ef0c0");confetti(me.x+PW/2,me.y)}
    if(xtL.fin||now<(xtL.inv||0))return;
    const t=hzTime();
    for(const h of a.hz){if(Math.abs((h.x??h.px)-me.x)>360)continue;const q=hzPos(h,t);let hit=false;
      if(h.k==="spike")hit=me.x+PW-6>h.x&&me.x+6<h.x+h.w&&me.y+PH>h.y+6;
      else if(h.k==="saw")hit=circleHitsMe(q.x,q.y,h.r-4);
      else if(h.k==="laser")hit=q.on&&me.x+PW-6>h.x-5&&me.x+6<h.x+5;
      else if(h.k==="ham"&&circleHitsMe(q.x,q.y,h.r-2)){xtL.inv=now+700;me.heldBy=null;me.vx=(q.v>=0?1:-1)*820;me.vy=-480;me.s="tumble";me.until=performance.now()+5000;me.onGround=false;popup(me.x+PW/2,me.y-20,"쾅!","#ff9a4d");if(typeof sfx==="function")sfx("shove");return}
      if(hit){xtL.inv=now+900;if(me.s==="held"){me.s="ok";me.heldBy=null}stars(me.x+PW/2,me.y+PH/2);placeMe(a.spawn());popup(me.x+PW/2,me.y-20,"아야! 체크포인트로","#ff5a6e");if(typeof sfx==="function")sfx("wrong");return}}},
  deco(t){const a=arena();if(!a)return;const ht=hzTime();
    for(const h of a.hz){const hx=h.x??h.px;if(hx<camX-400||hx>camX+W+400)continue;const q=hzPos(h,ht);
      if(h.k==="spike"){for(let sx=h.x;sx<h.x+h.w-4;sx+=18){ctx.fillStyle="#000";ctx.beginPath();ctx.moveTo(sx-2,h.y+h.h+1);ctx.lineTo(sx+9,h.y-4);ctx.lineTo(sx+20,h.y+h.h+1);ctx.fill();
        ctx.fillStyle="#d8d8e8";ctx.beginPath();ctx.moveTo(sx+1,h.y+h.h);ctx.lineTo(sx+9,h.y);ctx.lineTo(sx+17,h.y+h.h);ctx.fill()}}
      else if(h.k==="saw"){ctx.strokeStyle="rgba(0,0,0,.35)";ctx.lineWidth=6;ctx.beginPath();if(h.ay){ctx.moveTo(h.x,h.y-h.ay);ctx.lineTo(h.x,h.y+h.ay)}else{ctx.moveTo(h.x-h.ax,h.y);ctx.lineTo(h.x+h.ax,h.y)}ctx.stroke();
        ctx.save();ctx.translate(q.x,q.y);ctx.rotate(ht*12);ctx.fillStyle="#000";ctx.beginPath();for(let i=0;i<20;i++){const r=i%2?h.r+3:h.r-6,an=i/20*Math.PI*2;ctx.lineTo(Math.cos(an)*r,Math.sin(an)*r)}ctx.fill();
        ctx.fillStyle="#cfd3e0";ctx.beginPath();for(let i=0;i<20;i++){const r=i%2?h.r:h.r-8,an=i/20*Math.PI*2;ctx.lineTo(Math.cos(an)*r,Math.sin(an)*r)}ctx.fill();ctx.fillStyle="#555";ctx.beginPath();ctx.arc(0,0,7,0,7);ctx.fill();ctx.restore()}
      else if(h.k==="ham"){ctx.strokeStyle="#000";ctx.lineWidth=10;ctx.beginPath();ctx.moveTo(h.px,h.py);ctx.lineTo(q.x,q.y);ctx.stroke();ctx.strokeStyle="#8a6a4a";ctx.lineWidth=6;ctx.stroke();
        ctx.fillStyle="#000";ctx.beginPath();ctx.arc(h.px,h.py,10,0,7);ctx.fill();ctx.beginPath();ctx.arc(q.x,q.y,h.r+4,0,7);ctx.fill();ctx.fillStyle="#c0392b";ctx.beginPath();ctx.arc(q.x,q.y,h.r,0,7);ctx.fill();
        ctx.fillStyle="rgba(255,255,255,.35)";ctx.beginPath();ctx.arc(q.x-10,q.y-10,10,0,7);ctx.fill()}
      else if(h.k==="laser"){ctx.fillStyle="#000";ctx.fillRect(h.x-14,372,28,22);ctx.fillStyle="#555";ctx.fillRect(h.x-10,376,20,14);
        if(q.on){ctx.fillStyle="rgba(255,40,80,.35)";ctx.fillRect(h.x-12,394,24,286);ctx.fillStyle="#ff3b5c";ctx.fillRect(h.x-5,394,10,286);ctx.fillStyle="#fff";ctx.fillRect(h.x-2,394,4,286)}
        else if(q.warn&&Math.floor(ht*16)%2){ctx.fillStyle="rgba(255,60,90,.7)";ctx.fillRect(h.x-1,394,2,286)}}}
    for(const c of a.cps){if(c<camX-80||c>camX+W+80||c===0)continue;const on=(xtL.cp||0)>=c;ctx.fillStyle="#fff";ctx.fillRect(c,600,5,80);
      ctx.fillStyle=on?"#5ef0c0":"#a99cc8";ctx.beginPath();ctx.moveTo(c+5,600);ctx.lineTo(c+45+Math.sin(t*4)*4,612);ctx.lineTo(c+5,624);ctx.fill()}
    const f=a.fin;if(f>camX-200&&f<camX+W+200){for(let i=0;i<14;i++){ctx.fillStyle=i%2?"#fff":"#1b1530";ctx.fillRect(f,680-(i+1)*20,16,20)}
      ctx.fillStyle="#fff";ctx.fillRect(f+16,400,6,280);ctx.fillStyle="#ff5a7a";ctx.beginPath();ctx.moveTo(f+22,400);ctx.lineTo(f+110+Math.sin(t*4)*6,425);ctx.lineTo(f+22,450);ctx.fill();
      ctx.textAlign="center";outlined(ctx,"결승!",f+60,385,"#ffcf3d",30)}
    ctx.fillStyle="rgba(0,0,0,.25)";ctx.font=`40px ${FONT_D}`;ctx.textAlign="center";for(let x=400;x<a.fin;x+=1600)ctx.fillText("➜",x,560)},
  overlay(){const a=arena(),r=G.rc;if(!a)return;const x0=260,x1=W-260,y=30,pr=x=>x0+clamp((x+PW/2)/a.fin,0,1)*(x1-x0);
    ctx.fillStyle="rgba(18,13,34,.8)";roundRect(ctx,x0-14,y-12,x1-x0+28,24,12);ctx.fill();
    for(const c of a.cps)if(c){ctx.fillStyle="#a99cc8";ctx.fillRect(pr(c)-1,y-8,2,16)}
    ctx.fillStyle="#ffcf3d";ctx.fillRect(x1-2,y-12,4,24);
    for(const [,o] of others){ctx.fillStyle=safeColor(o.p.c);ctx.beginPath();ctx.arc(pr(o.dx),y,7,0,7);ctx.fill()}
    ctx.fillStyle=me.color;ctx.strokeStyle="#fff";ctx.lineWidth=2;ctx.beginPath();ctx.arc(pr(me.x),y,9,0,7);ctx.fill();ctx.stroke();
    const el=xtL.fin&&r?(r.fin.find(f=>f[2]===myPeer)||[0,Date.now()-G.st])[1]:Date.now()-G.st;
    ctx.textAlign="left";outlined(ctx,"⏱ "+fmtMs(el),16,40,"#f4eefc",22);
    ctx.textAlign="right";outlined(ctx,a.theme.name,W-16,40,"#f4eefc",20);
    if(Date.now()-G.st<2500){ctx.textAlign="center";outlined(ctx,a.theme.name,W/2,200,"#ffcf3d",48,FONT_D,8)}
    if(r&&r.fin.length){let yy=74;ctx.textAlign="left";r.fin.slice(0,6).forEach((f,i)=>{outlined(ctx,`${i+1}등 ${clean(f[0])} ${fmtMs(f[1])}`,16,yy,i===0?"#ffcf3d":"#f4eefc",16,FONT_B,4);yy+=22})}}
});

// ================= 🟨 사라지는 발판 =================
const HEX_LAYERS=[{y:230,c:"#ffcf3d"},{y:430,c:"#ff8ad8"},{y:630,c:"#5ef0c0"}];
const hexArena=(()=>{const P=[];let id=0;for(const [li,l] of HEX_LAYERS.entries())for(let i=0;i<20;i++)P.push({x:i*64+2,y:l.y,w:60,h:22,tile:id++,layer:li});
  return{id:"hex",w:W,sky:["#1a0f3a","#4a2a7a"],top:"#ffcf3d",pit:1,plats:P,
    spawn(){const top=P.filter(p=>p.layer===0&&!p.broken);const p=top[Math.floor(Math.random()*top.length)]||P[0];return{x:p.x+7,y:p.y-PH}},
    bg(t){ctx.fillStyle="rgba(255,255,255,.08)";for(let i=0;i<30;i++){const x=(i*97+t*20)%W,y=(i*53)%H;ctx.fillRect(x,y,3,3)}
      const g=ctx.createLinearGradient(0,H-80,0,H);g.addColorStop(0,"rgba(255,60,100,0)");g.addColorStop(1,"rgba(255,60,100,.45)");ctx.fillStyle=g;ctx.fillRect(0,H-80,W,80)},
    plat(p,x,y,t){if(p.tile===undefined)return;if(p.broken)return true;
      const sh=p.warn?Math.sin(t*60)*2:0,c=p.warn?(Math.floor(t*12)%2?"#fff":HEX_LAYERS[p.layer].c):HEX_LAYERS[p.layer].c;
      ctx.fillStyle="#000";roundRect(ctx,x+sh,y+4,p.w,p.h,9);ctx.fill();ctx.fillStyle=c;roundRect(ctx,x+sh,y,p.w,p.h,9);ctx.fill();
      ctx.fillStyle="rgba(255,255,255,.35)";roundRect(ctx,x+sh+6,y+3,p.w-12,5,3);ctx.fill();return true}}})();
addMode("hex",{name:"사라지는 발판",icon:"🟨",desc:"밟은 발판 붕괴 · 끝까지 버티기",min:1,elim:true,opts:[],
  keys:["🟨 밟으면 붕괴 · 계속 ",{k:"jump"}," 움직여"]},{key:"hx",
  arena(){return hexArena},
  start(){G.hx={b:{}}},
  host(){const now=Date.now();if(now<G.st)return;const alive=allPeers().filter(p=>!G.out.includes(p));
    if(G.n0>=2?alive.length<=1:alive.length===0)elimOver(alive,"🟨");else if(now-G.st>tmo("hex",240)*1000)elimOver(alive,"🟨")},
  on(topic,from,d){if(topic==="tile"&&G.hx){const i=d.i|0;if(i>=0&&i<60&&!G.hx.b[i])G.hx.b[i]=Date.now()}},
  round(){for(const p of hexArena.plats){p.broken=false;p.warn=false}placeMe(hexArena.spawn())},
  tick(dt,now){const b=(G.hx&&G.hx.b)||{},loc=xtL.loc||(xtL.loc={}),wall=Date.now();
    for(const p of hexArena.plats){const t0=b[p.tile]||loc[p.tile];p.warn=!!t0&&wall-t0<500;p.broken=!!t0&&wall-t0>=500}
    if(!playing()||isOut(myPeer))return;
    if(me.onGround&&me.plat&&me.plat.tile!==undefined&&!loc[me.plat.tile]){loc[me.plat.tile]=wall;toHost("tile",{i:me.plat.tile})}
    if(me.y>H+30&&now-xtReq>400){xtReq=now;toHost("fall",{})}},
  overlay(){const alive=allPeers().filter(p=>!isOut(p)).length;ctx.textAlign="left";outlined(ctx,`🟨 생존 ${alive}명 · ${((Date.now()-G.st)/1000).toFixed(1)}초`,16,36,"#f4eefc",22);
    if(isOut(myPeer))hint("👻 구경 중","#a99cc8")}
});

// ================= ⭕ OX 퀴즈 =================
const oxArena={id:"ox",w:W,sky:["#203a6a","#5a3a8a"],top:"#f4eefc",gnd:["#2a2050","#f4eefc"],
  plats:[{x:0,y:680,w:W,h:40,ground:true},{x:150,y:540,w:200,h:18},{x:930,y:540,w:200,h:18},{x:150,y:400,w:140,h:18},{x:990,y:400,w:140,h:18}],
  spawn(){return{x:560+Math.random()*120,y:680-PH}},
  bg(t){ctx.fillStyle="rgba(79,163,255,.18)";ctx.fillRect(0,0,W/2,H);ctx.fillStyle="rgba(255,90,110,.18)";ctx.fillRect(W/2,0,W/2,H);
    ctx.globalAlpha=.22;ctx.lineWidth=26;ctx.strokeStyle="#4fa3ff";ctx.beginPath();ctx.arc(W/4,380,140,0,7);ctx.stroke();
    ctx.strokeStyle="#ff5a6e";ctx.beginPath();ctx.moveTo(W*.75-120,260);ctx.lineTo(W*.75+120,500);ctx.moveTo(W*.75+120,260);ctx.lineTo(W*.75-120,500);ctx.stroke();ctx.globalAlpha=1;
    ctx.setLineDash([18,14]);ctx.strokeStyle="rgba(255,255,255,.7)";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(W/2,150);ctx.lineTo(W/2,680);ctx.stroke();ctx.setLineDash([]);
    for(const [x,c] of [[0,"#ff5a6e"],[W-14,"#4fa3ff"]]){ctx.globalAlpha=.35+.25*Math.sin(t*5);ctx.fillStyle=c;ctx.fillRect(x,150,14,530);ctx.globalAlpha=1} // edge portals: walk off one side, come out the other
    const o=G.ox;if(o&&o.ph==="show"&&o.ans>=0){ // answer time: the wrong half flashes red with hazard stripes and a giant ✖, the right half glows green
      const wx=o.ans===1?W/2:0,rx=o.ans===1?0:W/2,p=.5+.5*Math.sin(t*12);
      ctx.fillStyle=`rgba(60,255,150,${.18+.06*p})`;ctx.fillRect(rx,0,W/2,H);
      ctx.fillStyle=`rgba(255,30,60,${.32+.2*p})`;ctx.fillRect(wx,0,W/2,H);
      ctx.save();ctx.beginPath();ctx.rect(wx,0,W/2,H);ctx.clip();ctx.fillStyle="rgba(0,0,0,.22)";
      for(let k=-H;k<W/2+H;k+=70){const sx=wx+k+(t*60)%70;ctx.beginPath();ctx.moveTo(sx,0);ctx.lineTo(sx+35,0);ctx.lineTo(sx+35-H,H);ctx.lineTo(sx-H,H);ctx.fill()}ctx.restore();
      const cx=wx+W/4,s=150+10*p;ctx.lineCap="round";for(const [lw,c] of [[52,"#000"],[38,"#fff"],[26,"#ff2a4a"]]){ctx.strokeStyle=c;ctx.lineWidth=lw;ctx.beginPath();ctx.moveTo(cx-s,410-s);ctx.lineTo(cx+s,410+s);ctx.moveTo(cx+s,410-s);ctx.lineTo(cx-s,410+s);ctx.stroke()}ctx.lineCap="butt";
      const ox=rx+W/4;for(const [lw,c] of [[40,"#000"],[26,"#5ef0c0"]]){ctx.strokeStyle=c;ctx.lineWidth=lw;ctx.beginPath();ctx.arc(ox,410,130,0,7);ctx.stroke()}
      ctx.textAlign="center";outlined(ctx,"땡!",cx,300,"#fff",64,FONT_D,10);outlined(ctx,"정답!",ox,300,"#5ef0c0",56,FONT_D,10)}}};
const OX_ASK=9000,OX_SHOW=3500,OX_N=15;
function oxSide(p){const q=posOf(p);return q?q.x+PW/2<W/2:true} // true = O side
addMode("ox",{name:"OX 퀴즈",icon:"⭕",desc:"정답 쪽에 서기 · 던지기 방해 가능",min:1,elim:true,opts:[],
  keys:["⭕ 왼쪽  ❌ 오른쪽 · ",{m:"R"}," 잡아 던져서 넘기기"]},{key:"ox",
  arena(){return oxArena},
  start(){const R=rng(G.sd),idx=OXQ.map((_,i)=>i);for(let i=idx.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[idx[i],idx[j]]=[idx[j],idx[i]]}
    G.ox={k:0,ord:idx.slice(0,OX_N),ph:"ask",end:G.st+OX_ASK,ans:-1,wr:[]}},
  host(){const o=G.ox;if(!o)return;const now=Date.now();if(now<o.end)return;
    const alive=allPeers().filter(p=>!G.out.includes(p));
    if(o.ph==="ask"){const ans=OXQ[o.ord[o.k]][1]===1,wrong=alive.filter(p=>oxSide(p)!==ans);
      o.wr=wrong;o.ans=ans?1:0;o.ph="show";o.end=now+OX_SHOW;
      if(wrong.length<alive.length||G.n0<2)for(const p of wrong){G.out.push(p);G.ot[p]=o.k}else o.all=1;
      pushPresence(true);return}
    const left=allPeers().filter(p=>!G.out.includes(p));
    if((G.n0>=2&&left.length<=1)||left.length===0||o.k+1>=o.ord.length){
      const order=[...left,...G.out.slice().reverse()];
      hostEnd(order.map(p=>({n:peerName(p),v:left.includes(p)?"생존!":`${(G.ot[p]|0)+1}번 탈락`})),left.length===1?`⭕ ${peerName(left[0])} 우승!`:left.length?"⭕ 공동 우승!":"⭕ 전멸!");return}
    o.k++;o.ph="ask";o.end=now+OX_ASK;o.ans=-1;o.wr=[];o.all=0;pushPresence(true)},
  round(){placeMe(oxArena.spawn())},
  tick(){if(me.s!=="held"&&!isOut(myPeer)){if(me.x<=0){me.x=W-PW-2;me.vx=-Math.abs(me.vx)}else if(me.x>=W-PW){me.x=2;me.vx=Math.abs(me.vx)}} // wrap: no corner to hide in
    const o=G.ox;if(!o)return;const key=o.k+o.ph;if(xtL.ph===key)return;xtL.ph=key;
    if(o.ph==="show"&&typeof sfx==="function"){const ok=!isOut(myPeer)||!o.wr.includes(myPeer);sfx(o.wr.includes(myPeer)?"wrong":"correct")}},
  overlay(){const o=G.ox;if(!o)return;const q=OXQ[o.ord[o.k]];if(!q)return;
    ctx.fillStyle="rgba(18,13,34,.9)";roundRect(ctx,W/2-460,14,920,104,18);ctx.fill();ctx.strokeStyle="#000";ctx.lineWidth=4;ctx.stroke();
    ctx.textAlign="center";outlined(ctx,`Q${o.k+1}`,W/2,44,"#ffcf3d",20,FONT_D,4);
    const words=q[0];ctx.font=`30px ${FONT_D}`;let line=words,l2="";if(ctx.measureText(words).width>860){const m=Math.floor(words.length/2),sp=words.indexOf(" ",m);const cut=sp>0?sp:m;line=words.slice(0,cut);l2=words.slice(cut).trim()}
    outlined(ctx,line,W/2,l2?78:90,"#fff",30,FONT_D,6);if(l2)outlined(ctx,l2,W/2,110,"#fff",30,FONT_D,6);
    if(o.ph==="ask"){const f=clamp((o.end-Date.now())/OX_ASK,0,1);ctx.fillStyle="#000";roundRect(ctx,W/2-300,126,600,14,7);ctx.fill();
      ctx.fillStyle=f<.3?"#ff5a6e":"#5ef0c0";roundRect(ctx,W/2-298,128,596*f,10,5);ctx.fill();
      outlined(ctx,String(secs(o.end-Date.now())),W/2,190,f<.3?"#ff5a6e":"#ffcf3d",44,FONT_D,7)}
    else{const okSide=o.ans===1;ctx.globalAlpha=.9;outlined(ctx,okSide?"⭕ 정답":"❌ 정답",W/2,200,okSide?"#4fa3ff":"#ff5a6e",56,FONT_D,8);ctx.globalAlpha=1;
      if(o.all)outlined(ctx,"전원 오답! 다 살려줌",W/2,250,"#ffcf3d",24,FONT_B,5);
      else if(o.wr.includes(myPeer))outlined(ctx,"땡! 👻",W/2,250,"#ff5a6e",26,FONT_B,5);
      for(const p of o.wr){const q=posOf(p);if(q)outlined(ctx,"✖",q.x+PW/2-camX,q.y-camY-30,"#ff2a4a",40,FONT_D,7)}}
    const alive=allPeers().filter(p=>!isOut(p)).length;ctx.textAlign="left";outlined(ctx,`생존 ${alive}명`,16,150,"#f4eefc",20);
    if(isOut(myPeer))hint("👻 구경 중","#a99cc8")}
});

// ================= ball netcode (io-game style) =================
// My kicks show up instantly and stay mine until the host's state includes them (it echoes my kick number back in G.bq);
// the host's ball is fast-forwarded by how old it is before I blend toward it, and stale repeats of the same state are ignored.
let kseq=0,kAt=0,ballHg=null;
const _send=send;
send=function(topic,data){if(topic==="ball"&&data){data.q=++kseq;data.p=myPeer;kAt=performance.now()}return _send(topic,data)};
const _applyKick=applyKick;
applyKick=function(d){_applyKick(d);if(isHost&&d&&d.p&&d.q){G.bq=G.bq||{};G.bq[d.p]=d.q|0}};
const _adoptG=adoptG;
adoptG=function(hg){
  if(!hg||!Array.isArray(hg.ball)||(hg.m!=="soccer"&&hg.m!=="hoops")){ballHg=hg;return _adoptG(hg)}
  const keep={x:ball.x,y:ball.y,vx:ball.vx,vy:ball.vy},fresh=hg!==ballHg;ballHg=hg;
  _adoptG(hg);
  if(!fresh){Object.assign(ball,keep);return} // same old host state again (someone else moved): don't drag the ball back
  if(hg.m!=="soccer")return;
  Object.assign(ball,keep);
  if(((G.bq||{})[myPeer]|0)<kseq&&performance.now()-kAt<700)return; // waiting for the host to see my kick
  const [bx,by,bvx,bvy]=hg.ball.map(v=>+v||0);
  Object.assign(ball,{x:bx,y:by,vx:bvx,vy:bvy});for(let k=hostAge();k>1e-4;k-=1/60)stepBall(Math.min(k,1/60));
  const t={x:ball.x,y:ball.y,vx:ball.vx,vy:ball.vy};Object.assign(ball,keep);
  if(Math.hypot(t.x-ball.x,t.y-ball.y)>150)Object.assign(ball,t);
  else{ball.x+=(t.x-ball.x)*.25;ball.y+=(t.y-ball.y)*.25;ball.vx=t.vx;ball.vy=t.vy}
};

// ================= races: 10 seconds left once someone finishes =================
const FIN_WAIT=10000;
function firstFinish(){ // [name, ms since start] of the winner, or null
  if(G.ph!=="play")return null;
  if(G.m==="race")return G.fin&&G.fin[0]||null;
  if(G.m==="race2")return G.rc&&G.rc.fin&&G.rc.fin[0]||null;
  return null;
}
let fcd={r:-1,s:-1};
function finishCountdown(){
  const f=firstFinish();if(!f)return;
  const left=G.st+f[1]+FIN_WAIT-Date.now();if(left<=0)return;
  const done=G.m==="race"?me.finished:xtL.fin,sec=Math.ceil(left/1000),frac=left/1000%1,u=1-left/FIN_WAIT; // u: 0 → 1 as time runs out
  if(fcd.r!==G.r){fcd={r:G.r,s:-1};if(typeof mus!=="undefined"&&mus.tr&&!mus.fast){mus.tr=Object.assign({},mus.tr,{bpm:mus.tr.bpm*1.3});mus.fast=1}} // music speeds up
  if(sec!==fcd.s){fcd.s=sec;if(typeof blipOut==="function"){blipOut("beep");if(sec<=3)setTimeout(()=>blipOut("beep"),120)}}
  // red pulse creeping in from the edges, stronger every second
  const beat=Math.pow(1-frac,3),a=(.25+.45*u)*(.5+.5*beat);
  for(const [x,y,w,h,gx0,gy0,gx1,gy1] of [[0,0,W,140,0,0,0,140],[0,H-140,W,140,0,H,0,H-140],[0,0,160,H,0,0,160,0],[W-160,0,160,H,W,0,W-160,0]]){
    const g=ctx.createLinearGradient(gx0,gy0,gx1,gy1);g.addColorStop(0,`rgba(255,20,50,${a})`);g.addColorStop(1,"rgba(255,20,50,0)");ctx.fillStyle=g;ctx.fillRect(x,y,w,h)}
  const sc=1+.35*beat,sh=u>.6?(Math.random()-.5)*10*u:0;
  ctx.save();ctx.translate(W/2+sh,250+sh);ctx.scale(sc,sc);ctx.textAlign="center";
  outlined(ctx,String(sec),0,40,sec<=3?"#ff2a4a":"#ffcf3d",110,FONT_D,12);ctx.restore();
  ctx.textAlign="center";outlined(ctx,`🏁 ${clean(f[0])} 도착! ${done?"다른 사람 기다리는 중":"마감 임박"}`,W/2,150,"#fff",26,FONT_D,6);
  ctx.fillStyle="#000";roundRect(ctx,W/2-200,330,400,16,8);ctx.fill();ctx.fillStyle=sec<=3?"#ff2a4a":"#ffcf3d";roundRect(ctx,W/2-198,332,396*(left/FIN_WAIT),12,6);ctx.fill();
}
const _drawHud=drawHud;
drawHud=function(t){_drawHud(t);finishCountdown()};
// 빨리 오르기 (core mode): the host ends it 10s after the winner, before the core's own longer wait
const _xtTickRace=xtTick;
xtTick=function(dt){_xtTickRace(dt);
  if(!isHost||G.m!=="race"||G.ph!=="play"||!G.fin.length||Date.now()<G.st+G.fin[0][1]+FIN_WAIT)return;
  const done=new Set(G.fin.map(f=>f[2])),res=G.fin.map(f=>({n:f[0],v:fmtMs(f[1])}));
  for(const p of allPeers())if(!done.has(p))res.push({n:peerName(p),v:"완주 실패"});
  hostEnd(res,`🏁 1등 ${clean(G.fin[0][0])}!`)};
// 빨리 오르기 harder: narrower steps, more moving and crumbling ones (same layout, so every step stays reachable)
const _genRace=genRace;
genRace=function(seed,rh,th){const c=_genRace(seed,rh,th),R=rng((seed||1)*7+3);let prev=null;
  for(const p of c.P){
    if(!p.ground&&!p.cp&&!p.finish&&!p.spring&&!p.side&&!(prev&&prev.spring)){
      if(!p.mv){const w=Math.max(90,Math.round(p.w*.75));p.x+=Math.round((p.w-w)/2);p.w=w}
      const r=R();
      if(!p.mv&&!p.crumble&&p.y<rh-300&&r<.22){p.mv=1;p.ax=80+R()*90;p.sp=1.1+R()*.9;p.ph=R()*6.28;p.bx=clamp(p.x,p.ax,W-p.w-p.ax-40)}
      else if(!p.mv&&!p.crumble&&p.y<rh-300&&r<.38)p.crumble=1;
      else if(p.mv)p.sp*=1.3}
    prev=p}
  return c};
