(() => {
"use strict";
const ROOM=(decodeURIComponent((location.hash||"").slice(1)).replace(/[^a-zA-Z0-9_-]/g,"").slice(0,24))||"main";
const W=1280,H=720,PW=46,PH=52;
const GRAV=2300,SPEED=400,JUMP=880,BOUNCE=760;
const COLORS=["#ff6b8b","#ffcf3d","#5ef0c0","#6ea8ff","#c78bff","#ff9a4d"];
const TEAM=["#ff5a6e","#4fa3ff"],TEAMNAME=["빨강","파랑"];
const EMOTES=["ㅋㅋㅋㅋ","약오르지?","살려줘!!","가만 안 둬"];
const NAMES=["말랑이","두부","찹쌀떡","젤리","콩떡","만두","호떡","쫀득이"];
const BR=22,GOAL_TOP=470,GOAL_W=92,WIN_SCORE=5;
const RH=3600; // race world height
const SPRING=1520;
const MAPS={
  lobby:[
    {x:0,y:680,w:1280,h:40,ground:true},
    {x:110,y:530,w:250,h:18},{x:920,y:530,w:250,h:18},
    {x:470,y:430,w:340,h:18},
    {x:180,y:320,w:200,h:18},{x:900,y:320,w:200,h:18},
    {x:540,y:210,w:200,h:18}
  ],
  soccer:[
    {x:0,y:680,w:1280,h:40,ground:true},
    {x:0,y:GOAL_TOP-14,w:GOAL_W+10,h:14,bar:true},{x:W-GOAL_W-10,y:GOAL_TOP-14,w:GOAL_W+10,h:14,bar:true},
    {x:550,y:560,w:180,h:18}
  ],
  race:[{x:0,y:RH-40,w:1280,h:40,ground:true}]
};
let FINISH_Y=200,ITEMS=[],courseSeed=-1;
// seeded course so every player gets the same random map each round
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function genRace(seed){
  const Rn=rng(seed||1),P=[{x:0,y:RH-40,w:W,h:40,ground:true}],I=[];
  let y=RH-40,cx=640,cp1=false,cp2=false,big=false;
  while(y>420){
    const prog=1-(y-400)/(RH-440);
    y-=big?250+Rn()*40:112+Rn()*28;
    cx=clamp(cx+(Rn()<.5?-1:1)*(big?Rn()*150:100+Rn()*150),130,W-130);
    const wasBig=big;big=false;
    let w=Math.round((prog<.3?230:prog<.65?170:135)+(Rn()-.5)*40);
    const p={x:Math.round(cx-w/2),y:Math.round(y),w,h:18};
    const r=Rn();
    if(!cp1&&prog>.33||!cp2&&prog>.66){if(prog>.66)cp2=true;else cp1=true;p.cp=1;p.w=260;p.x=Math.round(clamp(cx-130,0,W-260))}
    else if(!wasBig&&prog>.15&&r<.2){p.mv=1;p.ax=90+Rn()*110;p.sp=.9+Rn()*.9;p.ph=Rn()*6.28;p.bx=clamp(p.x,p.ax,W-w-p.ax-40)}
    else if(!wasBig&&prog>.3&&r<.36){p.crumble=1}
    else if(!wasBig&&prog>.2&&r<.46){p.spring=1;p.w=90;p.x=Math.round(cx-45);big=true}
    P.push(p);
    if(!p.spring&&Rn()<.22)I.push({x:cx,y:y-48,k:Rn()<.55?"f":"b",back:0});
    if(!big&&Rn()<.15){const sx=clamp(W-cx,90,W-90);if(Math.abs(sx-cx)>300)P.push({x:Math.round(sx-70),y:Math.round(y-30),w:140,h:18,side:1})}
  }
  const fin={x:Math.round(clamp(cx-250,0,W-500)),y:Math.round(y-130),w:500,h:22,finish:true};P.push(fin);
  return {P,I,fy:fin.y};
}
function ensureCourse(){
  if(courseSeed===G.sd)return;courseSeed=G.sd;
  const c=genRace(G.sd);MAPS.race=c.P;ITEMS=c.I;FINISH_Y=c.fy;
}
function updateCourse(now){
  if(G.m!=="race")return;
  const t=now/1000;
  for(const p of MAPS.race){
    if(p.mv){const nx=p.bx+Math.sin(t*p.sp+p.ph)*p.ax;p.dx=p.cx===undefined?0:nx-p.cx;p.cx=nx}
    if(p.crumble&&p.cr){const e=now-p.cr;p.broken=e>650&&e<3600;if(e>=3600){p.cr=0;p.broken=false}}
  }
}

const cv=document.getElementById("cv"),ctx=cv.getContext("2d");
const nick=document.getElementById("nick"),sw=document.getElementById("swatches");
const dot=document.getElementById("dot"),statusText=document.getElementById("statusText"),rosterEl=document.getElementById("roster"),rosterTitle=document.getElementById("rosterTitle");

function store(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}}
const BAD=new RegExp("[\\u0000-\\u001f\\u007f-\\u009f\\u200b-\\u200f\\u2028-\\u202e\\u2060-\\u206f\\ufeff]","g");
const clean=(s,n=10)=>String(s||"").replace(BAD,"").slice(0,n);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const safeColor=c=>COLORS.includes(c)?c:"#bbbbbb";

const me={x:200+Math.random()*880,y:100,vx:0,vy:0,f:1,s:"ok",until:0,heldBy:null,holding:null,
  name:clean(store("kk-name"))||NAMES[Math.floor(Math.random()*NAMES.length)],
  color:store("kk-color")||COLORS[Math.floor(Math.random()*COLORS.length)],
  emo:"",emoT:0,onGround:false,mash:0,lastStomp:{}};
if(!COLORS.includes(me.color))me.color=COLORS[0];
nick.value=me.name;
COLORS.forEach(c=>{const b=document.createElement("button");b.className="swatch";b.style.background=c;b.setAttribute("aria-label","색 "+c);b.setAttribute("aria-pressed",String(c===me.color));
  b.onclick=()=>{me.color=c;store("kk-color",c);[...sw.children].forEach(x=>x.setAttribute("aria-pressed",String(x===b)));pushPresence(true);cv.focus()};sw.appendChild(b)});
nick.addEventListener("input",()=>{me.name=clean(nick.value)||"익명";store("kk-name",me.name);pushPresence(true)});
nick.addEventListener("keydown",e=>{if(e.key==="Enter"){nick.blur();cv.focus()}e.stopPropagation()});

// ---------- input ----------
const keys={left:false,right:false,jump:false};let jumpQueued=false,grabQueued=false,shoveQueued=false;
const KEYMAP={ArrowLeft:"left",KeyA:"left",ArrowRight:"right",KeyD:"right",ArrowUp:"jump",KeyW:"jump",Space:"jump"};
const logEl=document.getElementById("log"),chatForm=document.getElementById("chatForm"),chatIn=document.getElementById("chatIn");
addEventListener("keydown",e=>{
  if(e.target===nick||e.target===chatIn)return;
  if(e.key==="Enter"&&chatForm.hidden&&!e.isComposing){e.preventDefault();openChat();return}
  const k=KEYMAP[e.code];
  if(me.s==="held"&&!e.repeat){me.mash++}
  if(k){keys[k]=true;if(k==="jump"&&!e.repeat)jumpQueued=true;e.preventDefault()}
  if(e.code==="KeyJ"||e.code==="KeyE"){if(!e.repeat)grabQueued=true;e.preventDefault()}
  if(e.code==="KeyK"||e.code==="KeyF"){if(!e.repeat)shoveQueued=true;e.preventDefault()}
  const n=["Digit1","Digit2","Digit3","Digit4"].indexOf(e.code);if(n>=0)emote(n);
});
addEventListener("keyup",e=>{const k=KEYMAP[e.code];if(k)keys[k]=false});
addEventListener("blur",()=>{keys.left=keys.right=keys.jump=false});
document.querySelectorAll(".pad button").forEach(b=>{
  const k=b.dataset.k;
  const down=e=>{e.preventDefault();b.classList.add("down");if(me.s==="held")me.mash++;
    if(k==="left"||k==="right")keys[k]=true;else if(k==="jump"){keys.jump=true;jumpQueued=true}else if(k==="grab")grabQueued=true;else if(k==="shove")shoveQueued=true;else if(k==="chat")openChat()};
  const up=e=>{e.preventDefault();b.classList.remove("down");if(k==="left"||k==="right"||k==="jump")keys[k]=false};
  b.addEventListener("pointerdown",down);b.addEventListener("pointerup",up);b.addEventListener("pointercancel",up);b.addEventListener("pointerleave",up);
});
cv.tabIndex=0;
document.querySelectorAll(".modes button").forEach(b=>b.addEventListener("click",()=>{requestMode(b.dataset.mode);cv.focus()}));

// ---------- room ----------
let room=null,myPeer="me",connected=false;
const others=new Map(); // peer -> {p:presence, dx,dy}
const fx=[];
let dummy=null;

// game state (owned by host, mirrored to everyone via host presence)
let G={m:"lobby",sd:0,r:0,sc:[0,0],tm:{},st:0,fin:[],gl:-1,glT:0,win:-1,end:0,ball:null};
let isHost=true,hostPeer="me",lastHostG=null,seenRound=-1;
const ball={x:W/2,y:200,vx:0,vy:0}; // locally simulated; host's is authoritative

function setStatus(){
  const n=others.size;
  dot.classList.toggle("on",connected);
  const ping=room&&room.ping?room.ping():0;
  statusText.textContent=`방 ${ROOM} · `+(!room?"연결 실패 — 새로고침해봐":!connected?"재연결 중…":(n?`${n+1}명 접속 중`+(isHost?" · 내가 방장":""):"아직 혼자야 — 링크를 공유해봐")+(ping?` · 핑 ${ping}ms`:""));
}
function electHost(){
  const labels=[myPeer,...others.keys()].sort();
  const h=labels[0];
  if(h!==hostPeer){
    hostPeer=h;const was=isHost;isHost=(h===myPeer);
    if(isHost&&!was&&lastHostG)G=JSON.parse(JSON.stringify(lastHostG)); // take over the game where the old host left it
  }
}
async function initRoom(){
  try{room=await window.createNetRoom(ROOM)}catch(e){room=null}
  if(!room){setStatus();return}
  room.onConnection(c=>{connected=c;setStatus()},()=>{connected=false;setStatus()});
  room.onPeers(ch=>{
    for(const p of ch.peers){if(p.sameTab)myPeer=p.peer}
    const live=new Set();
    for(const p of ch.peers){
      if(p.sameTab||p.kind!=="viewer")continue;
      const pr=p.presence||{};if(typeof pr.x!=="number")continue;
      live.add(p.peer);
      const o=others.get(p.peer);
      if(o){
        if(pr.e&&pr.et&&pr.et!==o.lastEt){o.lastEt=pr.et;addLog(clean(pr.n)||"누군가",safeColor(pr.c),clean(pr.e,30))}
        if(o.p!==pr)addSample(o,pr);
        o.p=pr;
      }else{const o2={p:pr,dx:pr.x,dy:pr.y,guest:p.guest,lastEt:pr.et,buf:[],offs:[]};addSample(o2,pr);others.set(p.peer,o2)}
    }
    for(const k of [...others.keys()])if(!live.has(k))others.delete(k);
    if(me.holding&&me.holding!=="__dummy"&&!others.has(me.holding))me.holding=null;
    electHost();
    if(!isHost){const hg=others.get(hostPeer)?.p?.G;if(hg&&typeof hg==="object"){lastHostG=hg;adoptG(hg)}}
    renderRoster();setStatus();
  });
  setInterval(setStatus,1000);
  room.on("stomp",m=>onHit("stomp",m));
  room.on("grab",m=>onHit("grab",m));
  room.on("throw",m=>onHit("throw",m));
  room.on("shove",m=>onHit("shove",m));
  room.on("kick",m=>{if(isHost&&G.m==="soccer"&&!m.sameTab)applyKick(m.data||{})});
  room.on("mode",m=>{if(isHost&&!m.sameTab)hostSetMode((m.data||{}).m)});
  room.on("finish",m=>{if(isHost&&!m.sameTab)hostFinish(m.peer,(m.data||{}).ms)});
  pushPresence(true);setStatus();
}
function send(topic,data){if(room&&connected)room.emit(topic,data).catch(()=>{})}
let lastSent="";
function pushPresence(force){
  if(!room)return;
  const pr={t:Date.now(),n:me.name,c:me.color,x:Math.round(me.x),y:Math.round(me.y),vx:Math.round(me.vx),vy:Math.round(me.vy),og:me.onGround?1:0,f:me.f,s:me.s,h:me.heldBy,g:me.holding,e:me.emo,et:me.emoT,
    im:performance.now()<(me.immune||0)?1:0,G:isHost?packG():null};
  const key=JSON.stringify({...pr,t:0});if(!force&&key===lastSent)return;lastSent=key;
  room.presence(pr).catch(()=>{});
}
function packG(){
  const g={m:G.m,sd:G.sd,r:G.r,sc:G.sc,tm:G.tm,st:G.st,fin:G.fin,gl:G.gl,glT:G.glT,win:G.win,end:G.end};
  if(G.m==="soccer")g.ball=[Math.round(ball.x),Math.round(ball.y),Math.round(ball.vx),Math.round(ball.vy)];
  return g;
}
// non-host: take the host's state
function adoptG(hg){
  const m=["lobby","soccer","race"].includes(hg.m)?hg.m:"lobby";
  G={m,sd:+hg.sd||0,r:+hg.r||0,sc:Array.isArray(hg.sc)?hg.sc.map(v=>+v||0).slice(0,2):[0,0],tm:(hg.tm&&typeof hg.tm==="object")?hg.tm:{},
     st:+hg.st||0,fin:Array.isArray(hg.fin)?hg.fin.slice(0,20):[],gl:+hg.gl,glT:+hg.glT||0,win:+hg.win,end:+hg.end||0,ball:Array.isArray(hg.ball)?hg.ball.map(v=>+v||0):null};
  if(G.ball){ // pull my local ball toward the host's
    const [bx,by,bvx,bvy]=G.ball;
    if(Math.abs(bx-ball.x)>160||Math.abs(by-ball.y)>160){ball.x=bx;ball.y=by}
    else{ball.x+=(bx-ball.x)*.35;ball.y+=(by-ball.y)*.35}
    ball.vx=bvx;ball.vy=bvy;
  }
}
let rosterKey="";
function renderRoster(){
  const rk=G.m+"|"+me.name+me.color+"|"+[...others].map(([k,o])=>k+(o.p.n||"")+(o.p.c||"")+(G.tm[k]??"")).join(",")+(dummy?"d":"")+(G.tm[myPeer]??"");
  if(rk===rosterKey)return;rosterKey=rk;
  rosterEl.textContent="";
  rosterTitle.textContent=G.m==="soccer"?"축구":G.m==="race"?"빨리 오르기":"대기실";
  const add=(name,color,tag)=>{const li=document.createElement("li");const i=document.createElement("i");i.style.background=color;li.append(i,document.createTextNode(name+(tag?" "+tag:"")));rosterEl.appendChild(li)};
  const tc=p=>G.m==="soccer"&&G.tm[p]!==undefined?TEAM[G.tm[p]]:null;
  add(me.name,tc(myPeer)||me.color,"(나)");
  for(const [peer,o] of others)add(clean(o.p.n)||"누군가",tc(peer)||safeColor(o.p.c),o.guest?"(손님)":"");
  if(dummy)add("허수아비","#c9b58a","");
  document.querySelectorAll(".modes button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.mode===G.m)));
}

// ---------- modes ----------
let lastModeReq=0;
function requestMode(m){
  if(!["lobby","soccer","race"].includes(m))return;
  const t=performance.now();if(t-lastModeReq<1500)return;lastModeReq=t;
  if(isHost)hostSetMode(m);else send("mode",{m});
}
function hostSetMode(m){
  if(!["lobby","soccer","race"].includes(m))return;
  G={m,sd:m==="race"?1+Math.floor(Math.random()*1e9):0,r:G.r+1,sc:[0,0],tm:{},st:0,fin:[],gl:-1,glT:0,win:-1,end:0,ball:null};
  if(m==="soccer"){assignTeams(true);resetBall()}
  if(m==="race")G.st=Date.now()+4000;
  pushPresence(true);
}
function allPeers(){return [myPeer,...others.keys()].sort()}
function assignTeams(fresh){
  const ps=allPeers();
  if(fresh){G.tm={};ps.forEach((p,i)=>G.tm[p]=i%2);return}
  for(const p of Object.keys(G.tm))if(!ps.includes(p))delete G.tm[p];
  for(const p of ps)if(G.tm[p]===undefined){const c=[0,0];Object.values(G.tm).forEach(t=>c[t]++);G.tm[p]=c[0]<=c[1]?0:1}
}
function resetBall(){ball.x=W/2;ball.y=180;ball.vx=(Math.random()-.5)*120;ball.vy=0}
function hostFinish(peer,ms){
  if(G.m!=="race"||G.fin.some(f=>f[2]===peer))return;
  const name=peer===myPeer?me.name:clean(others.get(peer)?.p?.n)||"누군가";
  G.fin.push([name,Math.max(0,Math.round(+ms||0)),peer]);
  pushPresence(true);
}
function onRound(){ // a new round began: put me where this mode starts
  me.holding=null;me.heldBy=null;me.s="ok";me.vx=me.vy=0;me.finished=false;me.feather=0;me.boostUntil=0;me.cp=null;me.plat=null;me.jumping=false;
  ensureCourse();for(const p of MAPS.race){p.cr=0;p.broken=false}for(const it of ITEMS)it.back=0;
  if(G.m==="soccer"){const t=G.tm[myPeer]??0;me.x=t===0?200+Math.random()*250:W-450+Math.random()*250;me.y=600;resetBall()}
  else if(G.m==="race"){me.x=80+Math.random()*1100;me.y=RH-40-PH}
  else{me.x=200+Math.random()*880;me.y=100}
  renderRoster();
}
function hostTick(now){
  if(!isHost)return;
  const wall=Date.now();
  if(G.m==="soccer"){
    assignTeams(false);
    if(G.win<0){
      stepBall(lastDt);
      // a ball parked somewhere nobody can reach goes back to the centre
      if(Math.abs(ball.vx)<25&&Math.abs(ball.vy)<25&&ball.y<680-BR-30){ballStill+=lastDt;if(ballStill>2.5){ballStill=0;resetBall()}}else ballStill=0;
      if(G.gl<0){
        if(ball.x-BR<GOAL_W&&ball.y>GOAL_TOP){scoreGoal(1)}
        else if(ball.x+BR>W-GOAL_W&&ball.y>GOAL_TOP){scoreGoal(0)}
      }else if(wall-G.glT>2200){G.gl=-1;resetBall()}
    }else if(wall>G.end){hostSetMode("lobby")}
  }else if(G.m==="race"){
    const n=allPeers().length;
    if(!G.end){
      const firstT=G.fin.length?G.st+G.fin[0][1]:0;
      if(G.fin.length>=n||(firstT&&wall-firstT>45000)||wall-G.st>180000)G.end=wall+7000;
    }else if(wall>G.end)hostSetMode("lobby");
  }
}
let ballStill=0;
function scoreGoal(team){G.sc[team]++;G.gl=team;G.glT=Date.now();if(G.sc[team]>=WIN_SCORE){G.win=team;G.end=Date.now()+7000}pushPresence(true)}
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
  if(!isHost)send("kick",d);
  if(strong)popup(ball.x,ball.y-30,"뻥!","#ffcf3d");
  return true;
}
function playerBallTouch(){
  if(G.m!=="soccer"||G.win>=0||me.s==="held")return;
  const cx=clamp(ball.x,me.x,me.x+PW),cy=clamp(ball.y,me.y,me.y+PH);
  const dx=ball.x-cx,dy=ball.y-cy;
  if(dx*dx+dy*dy<BR*BR){
    const mcx=me.x+PW/2,mcy=me.y+PH/2;let nx=ball.x-mcx,ny=ball.y-mcy;const l=Math.hypot(nx,ny)||1;nx/=l;ny/=l;
    myKick(nx*420+me.vx*.9,Math.min(ny*420+me.vy*.4,-120),false);
  }
}

// ---------- hits ----------
function hitFx(kind,peer){
  const o=others.get(peer);if(!o)return;const x=o.dx+PW/2,y=o.dy-10;
  if(kind==="stomp"){popup(x,y,"꾹!","#ffcf3d");stars(x,o.dy)}
  else if(kind==="throw")popup(x,y,"슝~","#5ef0c0");
  else if(kind==="shove")popup(x,y,"퍽","#ff5a7a");
  else if(kind==="grab")popup(x,y,"덥석","#c78bff");
}
function onHit(kind,m){
  const d=m.data||{};const target=d.t;
  const victimPos=target===myPeer?{x:me.x,y:me.y}:others.get(target)?.p;
  if(!m.sameTab&&victimPos&&typeof victimPos.x==="number"){
    if(kind==="stomp")popup(victimPos.x+PW/2,victimPos.y-10,"꾹!","#ffcf3d"),stars(victimPos.x+PW/2,victimPos.y);
    if(kind==="throw")popup(victimPos.x+PW/2,victimPos.y-10,"슝~","#5ef0c0");
    if(kind==="shove")popup(victimPos.x+PW/2,victimPos.y-10,"퍽","#ff5a7a");
    if(kind==="grab")popup(victimPos.x+PW/2,victimPos.y-10,"덥석","#c78bff");
  }
  if(target!==myPeer||m.sameTab)return;
  receive(kind,m.peer,d);
}
function receive(kind,from,d){
  const now=performance.now();
  if(kind==="stomp"){if(me.s==="held"||me.s==="squash"||now<(me.immune||0))return;me.s="squash";me.until=now+1300;me.immune=now+2800;me.vx=0;if(me.vy<0)me.vy=0}
  else if(kind==="grab"){if(me.s==="held"&&me.heldBy!==from)return;me.s="held";me.heldBy=from;me.heldOk=false;me.until=now+6000;me.mash=0;me.vx=me.vy=0}
  else if(kind==="throw"){if(me.heldBy!==from)return;me.heldBy=null;me.s="tumble";me.until=now+5000;
    me.vx=clamp(+d.vx||0,-1400,1400);me.vy=clamp(+d.vy||0,-1400,200);me.onGround=false}
  else if(kind==="shove"){if(me.s==="held")return;me.holding=null;me.vx=clamp(+d.vx||0,-900,900);me.vy=-340;me.s="tumble";me.until=now+5000;me.onGround=false}
  me.jumping=false;pushPresence(true);
}

// ---------- dummy (solo practice in the lobby) ----------
function updateDummy(dt,now){
  const want=others.size===0&&G.m==="lobby";
  if(want&&!dummy)dummy={x:900,y:100,vx:0,vy:0,f:-1,s:"ok",until:0,heldBy:null,onGround:false,color:"#c9b58a",name:"허수아비",peer:"__dummy"};
  if(!want&&dummy){if(me.holding==="__dummy")me.holding=null;dummy=null}
  if(!dummy)return;
  const d=dummy;
  if(d.s==="held"){if(me.holding!=="__dummy"||me.s==="squash"||me.s==="tumble"||me.s==="held"){d.s="ok";d.heldBy=null;if(me.holding==="__dummy")me.holding=null;d.vy=-400}
    else{d.x=me.x;d.y=me.y-PH+6;d.vx=d.vy=0;return}}
  if((d.s==="squash")&&now>d.until)d.s="ok";
  if(d.s==="ok"&&d.onGround&&Math.random()<dt*0.6){d.vx=(Math.random()<.5?-1:1)*SPEED*0.5;d.f=Math.sign(d.vx)}
  if(d.s==="ok"&&d.onGround&&Math.random()<dt*0.25)d.vy=-JUMP*0.8;
  physics(d,dt,d.s==="ok"?d.vx:null);
  if(d.s==="tumble"&&d.onGround&&now>d.until-4500)d.s="ok";
}

// ---------- physics ----------
function worldH(){return G.m==="race"?RH:H}
function physics(b,dt,wantVx){
  if(b.onGround&&b.plat&&b.plat.dx)b.x+=b.plat.dx;
  if(wantVx!==null&&wantVx!==undefined)b.vx=wantVx;
  else if(b.onGround)b.vx*=Math.pow(0.0008,dt);
  b.vy+=GRAV*dt;if(b.vy>1500)b.vy=1500;
  const prevBottom=b.y+PH;
  b.x+=b.vx*dt;b.y+=b.vy*dt;
  if(b.x<0){b.x=0;b.vx=Math.abs(b.vx)*(b.s==="tumble"?0.6:0)}
  if(b.x>W-PW){b.x=W-PW;b.vx=-Math.abs(b.vx)*(b.s==="tumble"?0.6:0)}
  if(b.y<-300)b.y=-300;
  b.onGround=false;
  if(b.vy>=0){
    for(const p of MAPS[G.m]){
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
  if(b.y>worldH()+200){b.x=200+Math.random()*880;b.y=worldH()-200;b.vy=0}
}

// ---------- actions ----------
function nearest(range){
  let best=null,bd=range;
  const cand=[...others.entries()].map(([peer,o])=>({peer,x:o.dx,y:o.dy,s:o.p.s}));
  if(dummy)cand.push({peer:"__dummy",x:dummy.x,y:dummy.y,s:dummy.s});
  for(const c of cand){
    if(c.s==="held")continue;
    const dx=(c.x-me.x),dy=Math.abs(c.y-me.y);
    if(dy>60)continue;
    const facingOk=Math.sign(dx)===me.f||Math.abs(dx)<24;
    const d=Math.abs(dx);if(facingOk&&d<bd){bd=d;best=c}
  }
  return best;
}
function doGrab(){
  if(me.s!=="ok")return;
  // soccer: J near the ball is a shot
  if(G.m==="soccer"&&!me.holding&&G.win<0){
    const dx=ball.x-(me.x+PW/2),dy=ball.y-(me.y+PH/2);
    if(Math.abs(dx)<PW/2+BR+30&&Math.abs(dy)<PH/2+BR+30){if(myKick(me.f*1150,-480-Math.random()*200,true))return}
  }
  if(me.holding){ // throw
    const t=me.holding;me.holding=null;me.grabCd=performance.now()+1000;
    const vx=me.f*(900+Math.random()*250),vy=-(720+Math.random()*200);
    if(t==="__dummy"&&dummy){dummy.s="tumble";dummy.until=performance.now()+5000;dummy.heldBy=null;dummy.vx=vx;dummy.vy=vy;dummy.onGround=false;popup(dummy.x+PW/2,dummy.y-10,"슝~","#5ef0c0")}
    else{send("throw",{t,vx,vy});hitFx("throw",t)}
    pushPresence(true);return;
  }
  if(performance.now()<(me.grabCd||0))return;
  const c=nearest(78);if(!c)return;
  me.holding=c.peer;me.grabT=performance.now();me.grabCd=me.grabT+1000;
  if(c.peer==="__dummy"){dummy.s="held";dummy.heldBy="me";popup(dummy.x+PW/2,dummy.y-10,"덥석","#c78bff")}
  else{send("grab",{t:c.peer});hitFx("grab",c.peer)}
  pushPresence(true);
}
function doShove(){
  if(me.s!=="ok"||me.holding||performance.now()<(me.shoveCd||0))return;
  me.shoveT=performance.now();me.shoveCd=me.shoveT+1200;
  const c=nearest(70);if(!c)return;
  const vx=me.f*(650+Math.random()*200);
  if(c.peer==="__dummy"){dummy.vx=vx;dummy.vy=-340;dummy.s="tumble";dummy.until=performance.now()+5000;dummy.onGround=false;popup(dummy.x+PW/2,dummy.y-10,"퍽","#ff5a7a")}
  else{send("shove",{t:c.peer,vx});hitFx("shove",c.peer)}
}
function say(text){text=clean(text,30).trim();if(!text)return;me.emo=text;me.emoT=Date.now();pushPresence(true);addLog(me.name,me.color,text)}
function emote(n){const t=performance.now();if(t<(me.emoCd||0))return;me.emoCd=t+1500;say(EMOTES[n])}
function addLog(name,color,text){
  const li=document.createElement("li");const b=document.createElement("b");b.style.color=color;b.textContent=name;
  li.append(b,document.createTextNode(" "+text));logEl.appendChild(li);
  while(logEl.children.length>6)logEl.firstChild.remove();
}
function openChat(){chatForm.hidden=false;keys.left=keys.right=keys.jump=false;chatIn.value="";chatIn.focus()}
function closeChat(){chatForm.hidden=true;chatIn.blur();cv.focus()}
chatForm.addEventListener("submit",e=>{e.preventDefault();say(chatIn.value);closeChat()});
chatIn.addEventListener("keydown",e=>{if(e.key==="Escape"){e.preventDefault();closeChat()}e.stopPropagation()});
function checkStomp(prevBottom){
  if(me.vy<=0||me.s==="held")return;
  const now=performance.now();
  const cand=[...others.entries()].map(([peer,o])=>({peer,x:o.dx,y:o.dy,s:o.p.s,im:o.p.im}));
  if(dummy)cand.push({peer:"__dummy",x:dummy.x,y:dummy.y,s:dummy.s,im:now<(dummy.immune||0)});
  for(const c of cand){
    if(c.s==="held"||c.s==="squash"||c.im)continue;
    const top=c.y+6;
    if(me.x+PW>c.x+6&&me.x<c.x+PW-6&&prevBottom<=top+10&&me.y+PH>=top){
      if((me.lastStomp[c.peer]||0)>now-450)continue;
      me.lastStomp[c.peer]=now;me.y=top-PH;me.vy=-BOUNCE;me.jumping=false;
      if(c.peer==="__dummy"){dummy.s="squash";dummy.until=now+1300;dummy.immune=now+2800;popup(dummy.x+PW/2,dummy.y-10,"꾹!","#ffcf3d");stars(dummy.x+PW/2,dummy.y)}
      else{send("stomp",{t:c.peer});hitFx("stomp",c.peer)}
      break;
    }
  }
}

// ---------- update ----------
let lastDt=1/60;
function frozen(){return G.m==="race"&&Date.now()<G.st}
function update(dt,now){
  lastDt=dt;
  ensureCourse();
  if(G.r!==seenRound){seenRound=G.r;onRound()}
  updateCourse(now);
  if(me.s==="held"){
    const g=others.get(me.heldBy);
    if(g&&g.p.g===myPeer)me.heldOk=true;
    if(!g||(g.p.g!==myPeer&&(me.heldOk||now>me.until-2500))){release(-420)}
    else if(me.mash>=7){release(-620);popup(me.x+PW/2,me.y-14,"탈출!","#5ef0c0")}
    else if(now>me.until){release(-500)}
    else{me.x=clamp(g.dx,0,W-PW);me.y=g.dy-PH+6;me.vx=me.vy=0}
  }else{
    if(me.s==="squash"&&now>me.until)me.s="ok";
    let want=null;
    if(me.s==="ok"){
      want=frozen()?0:(keys.right?1:0)-(keys.left?1:0);
      if(want)me.f=want;want*=SPEED*(now<(me.boostUntil||0)?1.45:1);
      if(jumpQueued)me.jumpBuf=now;
      if(!frozen()&&now-(me.jumpBuf??-1e9)<130){
        if(me.onGround||(!me.jumping&&now-(me.lastGround??-1e9)<110)){me.vy=-JUMP;me.onGround=false;me.jumping=true;me.jumpBuf=-1e9;me.lastGround=-1e9}
        else if(jumpQueued&&me.feather>0){me.vy=-JUMP*.92;me.feather--;me.jumping=true;me.jumpBuf=-1e9;popup(me.x+PW/2,me.y+PH,"휙","#ffffff")}
      }
    }
    const prevBottom=me.y+PH;
    physics(me,dt,want);
    if(me.onGround){me.lastGround=now;me.jumping=false}
    if(G.m==="race")raceExtras(now);
    if(me.s==="tumble"&&me.onGround&&Math.abs(me.vx)<120)me.s="ok";
    if(me.s==="tumble"&&now>me.until)me.s="ok";
    checkStomp(prevBottom);
  }
  jumpQueued=false;
  if(grabQueued){grabQueued=false;doGrab()}
  if(shoveQueued){shoveQueued=false;doShove()}
  if(me.holding&&me.holding!=="__dummy"){
    const o=others.get(me.holding);
    if(!o)me.holding=null;
    else if(o.p.h===myPeer)me.grabOk=true;
    else if(me.grabOk||now-(me.grabT||now)>2500){me.holding=null}
  }
  if(!me.holding){me.grabT=0;me.grabOk=false}
  // race finish
  if(G.m==="race"&&!me.finished&&me.onGround&&me.onFinish&&Date.now()>G.st){
    me.finished=true;const ms=Date.now()-G.st;
    if(isHost)hostFinish(myPeer,ms);else send("finish",{ms});
    popup(me.x+PW/2,me.y-20,"도착!","#5ef0c0");confetti(me.x+PW/2,me.y);
  }
  if(G.m==="soccer"){
    if(!isHost)stepBall(dt);
    playerBallTouch();
  }
  hostTick(now);
  updateDummy(dt,now);
  for(const [,o] of others)interp(o);
  for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.t+=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=(f.g||0)*dt;if(f.t>f.life)fx.splice(i,1)}
  pushPresence(false);
}
// ---------- remote smoothing ----------
// Each presence carries the sender's clock time. We keep a short buffer and draw every remote player
// a little in the past (delay adapts to how bumpy the connection is), interpolating between real samples,
// so bursts and gaps from the relay don't show up as teleporting or floating.
function addSample(o,pr){
  const rx=Date.now(),t=+pr.t||rx;
  o.offs.push(rx-t);if(o.offs.length>90)o.offs.shift();
  o.off=Math.min(...o.offs);
  const late=rx-t-o.off;o.jit=o.jit===undefined?late:o.jit*.9+late*.1;
  if(o.buf.length&&t<=o.buf[o.buf.length-1].t)return;
  o.buf.push({t,x:pr.x,y:pr.y,vx:+pr.vx||0,vy:+pr.vy||0,og:pr.og});
  if(o.buf.length>40)o.buf.shift();
}
function interp(o){
  const b=o.buf;if(!b.length)return;
  const delay=clamp(60+(o.jit||0)*1.6,60,320);
  const rt=Date.now()-(o.off||0)-delay;
  let i=b.length-1;while(i>0&&b[i-1].t>rt)i--;
  const s1=b[i],s0=i>0?b[i-1]:null;
  if(s0&&rt>=s0.t&&rt<=s1.t){
    const u=(rt-s0.t)/Math.max(1,s1.t-s0.t);
    if(Math.abs(s1.x-s0.x)>300||Math.abs(s1.y-s0.y)>300){o.dx=s1.x;o.dy=s1.y;return}
    o.dx=s0.x+(s1.x-s0.x)*u;o.dy=s0.y+(s1.y-s0.y)*u;
  }else if(rt>s1.t){ // ran past the newest sample: coast briefly on its velocity
    const a=Math.min(.12,(rt-s1.t)/1000);
    o.dx=clamp(s1.x+s1.vx*a,0,W-PW);o.dy=s1.og?s1.y:s1.y+s1.vy*a+GRAV*a*a/2;
  }else{o.dx=s1.x;o.dy=s1.y}
}
function raceExtras(now){
  for(const it of ITEMS){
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
function confetti(x,y){const cs=["#ffcf3d","#ff5a7a","#5ef0c0","#6ea8ff","#c78bff"];for(let i=0;i<40;i++){const a=-Math.PI/2+(Math.random()-.5)*2.2,v=300+Math.random()*500;fx.push({kind:"spark",x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:900,t:0,life:1.4,color:cs[i%5]})}}
function release(vy){me.s="ok";me.heldBy=null;me.heldOk=false;me.vy=vy;me.vx=(Math.random()<.5?-1:1)*200;me.mash=0;me.onGround=false;pushPresence(true)}

// ---------- fx ----------
function popup(x,y,text,color){fx.push({kind:"text",x,y,vx:0,vy:-60,t:0,life:.9,text,color})}
function stars(x,y){for(let i=0;i<7;i++){const a=Math.random()*Math.PI*2;fx.push({kind:"spark",x,y,vx:Math.cos(a)*260,vy:Math.sin(a)*260-120,g:600,t:0,life:.6,color:i%2?"#ffcf3d":"#fff"})}}

// ---------- draw ----------
const bgStars=Array.from({length:90},()=>({x:Math.random()*W,y:Math.random()*H,r:Math.random()*1.8+.4,p:Math.random()*6}));
let camY=0;
function roundRect(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
function drawBg(t){
  const g=ctx.createLinearGradient(0,0,0,H);
  if(G.m==="soccer"){g.addColorStop(0,"#1f3a5c");g.addColorStop(1,"#2c5a4a")}else{g.addColorStop(0,"#2b2160");g.addColorStop(1,"#3a2b6e")}
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  for(const s of bgStars){ctx.globalAlpha=.35+.35*Math.sin(t*1.5+s.p);ctx.fillStyle="#fff";const yy=((s.y-camY*.15)%H+H)%H;ctx.beginPath();ctx.arc(s.x,yy,s.r,0,7);ctx.fill()}
  ctx.globalAlpha=1;
}
function drawPlatforms(t){
  const now=performance.now();
  for(const p of MAPS[G.m]){
    if(p.y-camY>H+40||p.y+p.h-camY<-160)continue;
    if(p.ground){ctx.fillStyle=G.m==="soccer"?"#1f4a2e":"#1c1538";ctx.fillRect(p.x,p.y,p.w,p.h+400);ctx.fillStyle=G.m==="soccer"?"#7be07a":"#5ef0c0";ctx.fillRect(p.x,p.y,p.w,6);continue}
    if(p.finish){
      ctx.fillStyle="#000";roundRect(p.x,p.y+4,p.w,p.h,8);ctx.fill();
      for(let i=0;i<p.w;i+=22){ctx.fillStyle=(i/22)%2?"#fff":"#1b1530";ctx.fillRect(p.x+i,p.y,Math.min(22,p.w-i),p.h)}
      ctx.fillStyle="#fff";ctx.fillRect(p.x+p.w/2-3,p.y-120,6,120);
      ctx.fillStyle="#ff5a7a";ctx.beginPath();ctx.moveTo(p.x+p.w/2+3,p.y-120);ctx.lineTo(p.x+p.w/2+3+70+Math.sin(t*4)*6,p.y-100);ctx.lineTo(p.x+p.w/2+3,p.y-80);ctx.fill();
      ctx.font="28px 'Black Han Sans', Jua, sans-serif";ctx.textAlign="center";ctx.lineWidth=5;ctx.strokeStyle="#000";ctx.strokeText("결승선",p.x+p.w/2,p.y-130);ctx.fillStyle="#ffcf3d";ctx.fillText("결승선",p.x+p.w/2,p.y-130);
      continue;
    }
    if(p.bar){ctx.fillStyle="#fff";ctx.fillRect(p.x,p.y,p.w,p.h);continue}
    let x=p.cx??p.x,y=p.y;
    if(p.broken){ctx.strokeStyle="rgba(201,181,138,.35)";ctx.setLineDash([6,6]);ctx.lineWidth=2;roundRect(x,y,p.w,p.h,8);ctx.stroke();ctx.setLineDash([]);continue}
    if(p.cr)x+=Math.sin(now/18)*3;
    let top=G.m==="race"?"#5ef0c0":"#ffcf3d";
    if(p.mv)top="#6ea8ff";else if(p.crumble)top="#c9b58a";else if(p.cp)top="#ffcf3d";else if(p.spring)top="#ff9a4d";
    if(p.spring){ // coil + pad
      const sq=now-(p.boing||0)<150?6:0;
      ctx.strokeStyle="#000";ctx.lineWidth=4;ctx.beginPath();
      for(let i=0;i<=6;i++){const yy=y+p.h-2-i*((14-sq)/6);ctx.lineTo(x+p.w/2+(i%2?-14:14),yy)}ctx.stroke();
      y-=14-sq;
    }
    ctx.fillStyle="#000";roundRect(x,y+4,p.w,p.h,8);ctx.fill();
    ctx.fillStyle=top;roundRect(x,y,p.w,p.h,8);ctx.fill();
    ctx.fillStyle="rgba(0,0,0,.18)";
    if(p.crumble){ctx.strokeStyle="rgba(0,0,0,.45)";ctx.lineWidth=2;ctx.beginPath();for(let i=x+18;i<x+p.w-12;i+=30){ctx.moveTo(i,y+2);ctx.lineTo(i+6,y+9);ctx.lineTo(i-2,y+p.h-2)}ctx.stroke()}
    else if(p.mv){ctx.font="14px Jua, sans-serif";ctx.textAlign="center";ctx.fillText("◀ ▶",x+p.w/2,y+14)}
    else for(let i=x+14;i<x+p.w-10;i+=28)ctx.fillRect(i,y+5,12,8);
    if(p.cp){
      const on=me.cp===p;ctx.fillStyle="#fff";ctx.fillRect(x+20,y-56,4,56);
      ctx.fillStyle=on?"#5ef0c0":"#a99cc8";ctx.beginPath();ctx.moveTo(x+24,y-56);ctx.lineTo(x+58,y-46);ctx.lineTo(x+24,y-36);ctx.fill();
    }
  }
  if(G.m==="race")for(const it of ITEMS){
    if(now<it.back||it.y-camY>H+40||it.y-camY<-40)continue;
    const yy=it.y+Math.sin(t*3+it.x)*5;
    ctx.fillStyle="#000";ctx.beginPath();ctx.arc(it.x,yy,17,0,7);ctx.fill();
    ctx.fillStyle=it.k==="f"?"#ffffff":"#ff9a4d";ctx.beginPath();ctx.arc(it.x,yy,14,0,7);ctx.fill();
    ctx.fillStyle="#1b1530";ctx.font="16px 'Black Han Sans', Jua, sans-serif";ctx.textAlign="center";ctx.fillText(it.k==="f"?"↑↑":"≫",it.x,yy+6);
  }
  if(G.m==="soccer"){ // goal nets and posts
    for(const [gx,team] of [[0,0],[W-GOAL_W,1]]){
      ctx.strokeStyle="rgba(255,255,255,.35)";ctx.lineWidth=1;
      for(let x=gx;x<=gx+GOAL_W;x+=12){ctx.beginPath();ctx.moveTo(x,GOAL_TOP);ctx.lineTo(x,680);ctx.stroke()}
      for(let y=GOAL_TOP;y<=680;y+=12){ctx.beginPath();ctx.moveTo(gx,y);ctx.lineTo(gx+GOAL_W,y);ctx.stroke()}
      ctx.fillStyle="#fff";ctx.fillRect(team===0?GOAL_W:W-GOAL_W-6,GOAL_TOP-14,6,680-GOAL_TOP+14);
      ctx.fillStyle=TEAM[team];ctx.globalAlpha=.25;ctx.fillRect(gx,GOAL_TOP,GOAL_W,680-GOAL_TOP);ctx.globalAlpha=1;
    }
    ctx.strokeStyle="rgba(255,255,255,.3)";ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(W/2,520);ctx.lineTo(W/2,680);ctx.stroke();
  }
}
function drawBall(t){
  ctx.save();ctx.translate(ball.x,ball.y);ctx.rotate(ball.x/BR);
  ctx.fillStyle="#000";ctx.beginPath();ctx.arc(0,0,BR+3,0,7);ctx.fill();
  ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(0,0,BR,0,7);ctx.fill();
  ctx.fillStyle="#1b1530";for(let i=0;i<5;i++){const a=i*Math.PI*2/5;ctx.beginPath();ctx.arc(Math.cos(a)*13,Math.sin(a)*13,5,0,7);ctx.fill()}
  ctx.beginPath();ctx.arc(0,0,6,0,7);ctx.fill();
  ctx.restore();
}
function drawChar(c,t){
  const cx=c.x+PW/2,by=c.y+PH;
  if(c.im&&c.s!=="squash"&&Math.floor(t*10)%2)ctx.globalAlpha=.4;
  ctx.save();ctx.translate(cx,by);
  let sx=1,sy=1,rot=0;
  if(c.s==="squash"){sx=1.5;sy=.42}
  else if(c.s==="tumble"){rot=t*14*(c.f||1)}
  else if(c.s==="held"){rot=Math.sin(t*20)*.25}
  ctx.fillStyle="rgba(0,0,0,.25)";ctx.beginPath();ctx.ellipse(0,0,PW*.55*sx,6,0,0,7);ctx.fill();
  ctx.translate(0,-PH/2*sy);ctx.rotate(rot);ctx.scale(sx,sy);
  const legT=(c.moving&&c.s==="ok")?Math.sin(t*18)*5:0;
  ctx.fillStyle="#000";
  ctx.fillRect(-14,PH/2-8+legT*.3,10,10+(c.s==="held"?Math.sin(t*30)*4:0));ctx.fillRect(4,PH/2-8-legT*.3,10,10+(c.s==="held"?Math.cos(t*30)*4:0));
  ctx.fillStyle="#000";roundRect(-PW/2-3,-PH/2-3,PW+6,PH+6,18);ctx.fill();
  ctx.fillStyle=c.color;roundRect(-PW/2,-PH/2,PW,PH,16);ctx.fill();
  ctx.fillStyle="rgba(255,255,255,.35)";roundRect(-PW/2+6,-PH/2+5,14,8,4);ctx.fill();
  if(c.team!==undefined&&c.team!==null){ctx.fillStyle=TEAM[c.team];ctx.fillRect(-PW/2,-PH/2+14,PW,7);ctx.fillStyle="#000";ctx.fillRect(-PW/2,-PH/2+21,PW,2)}
  const f=c.f||1,ex=f*6;
  if(c.s==="squash"||c.s==="tumble"){ctx.strokeStyle="#000";ctx.lineWidth=3;for(const o of[-9,9]){ctx.beginPath();ctx.moveTo(ex+o-4,-8);ctx.lineTo(ex+o+4,0);ctx.moveTo(ex+o+4,-8);ctx.lineTo(ex+o-4,0);ctx.stroke()}}
  else{ctx.fillStyle="#fff";for(const o of[-9,9]){ctx.beginPath();ctx.ellipse(ex+o,-6,6,7,0,0,7);ctx.fill()}
    ctx.fillStyle="#000";for(const o of[-9,9]){ctx.beginPath();ctx.arc(ex+o+f*2,-5,3,0,7);ctx.fill()}}
  ctx.fillStyle="#000";
  if(c.s==="held"){ctx.beginPath();ctx.ellipse(ex,10,5,6,0,0,7);ctx.fill()}
  else{ctx.beginPath();ctx.arc(ex,8,5,0,Math.PI);ctx.fill()}
  if(c.shove){ctx.fillStyle="#000";roundRect(f*PW/2-2,-4,f*18,10,4);ctx.fill()}
  ctx.restore();ctx.globalAlpha=1;
  if(c.s==="squash"){for(let i=0;i<3;i++){const a=t*5+i*2.1;ctx.fillStyle="#ffcf3d";ctx.font="18px Jua, sans-serif";ctx.textAlign="center";ctx.fillText("★",cx+Math.cos(a)*24,c.y+PH-34+Math.sin(a)*6)}}
  ctx.font="17px Jua, sans-serif";ctx.textAlign="center";ctx.lineWidth=4;ctx.strokeStyle="#000";
  const label=c.name+(c.isMe?" (나)":"");const ny=c.y-(c.s==="squash"?-PH*.4:10);
  ctx.strokeText(label,cx,ny);ctx.fillStyle=c.isMe?"#ffcf3d":"#f4eefc";ctx.fillText(label,cx,ny);
  if(c.s==="held"){ctx.font="15px Jua, sans-serif";ctx.strokeText("연타해서 탈출!",cx,ny-20);ctx.fillStyle="#ff5a7a";ctx.fillText("연타해서 탈출!",cx,ny-20)}
  if(c.emo&&Date.now()-c.emoT<Math.max(2600,c.emo.length*220)){
    ctx.font="20px Jua, sans-serif";const w=ctx.measureText(c.emo).width+22,bx=cx-w/2,byy=ny-56;
    ctx.fillStyle="#000";roundRect(bx+3,byy+3,w,32,12);ctx.fill();ctx.fillStyle="#fff";roundRect(bx,byy,w,32,12);ctx.fill();
    ctx.beginPath();ctx.moveTo(cx-6,byy+32);ctx.lineTo(cx,byy+42);ctx.lineTo(cx+6,byy+32);ctx.fill();
    ctx.fillStyle="#1b1530";ctx.textAlign="center";ctx.fillText(c.emo,cx,byy+23);
  }
}
function bigText(text,y,color,size){ctx.font=`${size||64}px 'Black Han Sans', Jua, sans-serif`;ctx.textAlign="center";ctx.lineWidth=8;ctx.strokeStyle="#000";ctx.strokeText(text,W/2,y);ctx.fillStyle=color;ctx.fillText(text,W/2,y)}
function fmtMs(ms){return (ms/1000).toFixed(2)+"초"}
function drawHud(t){
  const wall=Date.now(),now=()=>performance.now();
  if(G.m==="soccer"){
    ctx.fillStyle="rgba(18,13,34,.85)";roundRect(W/2-150,10,300,52,14);ctx.fill();ctx.lineWidth=3;ctx.strokeStyle="#000";ctx.stroke();
    ctx.font="34px 'Black Han Sans', Jua, sans-serif";ctx.textAlign="center";
    ctx.fillStyle=TEAM[0];ctx.fillText(String(G.sc[0]),W/2-60,48);ctx.fillStyle="#f4eefc";ctx.fillText(":",W/2,46);ctx.fillStyle=TEAM[1];ctx.fillText(String(G.sc[1]),W/2+60,48);
    ctx.font="14px Jua, sans-serif";ctx.fillStyle="#a99cc8";ctx.fillText(`${WIN_SCORE}점 먼저 내면 승리`,W/2,78);
    const myTeam=G.tm[myPeer];if(myTeam!==undefined){ctx.font="16px Jua, sans-serif";ctx.fillStyle=TEAM[myTeam];ctx.textAlign="left";ctx.fillText(`나는 ${TEAMNAME[myTeam]}팀 → ${myTeam===0?"오른쪽":"왼쪽"} 골대로!`,16,30)}
    if(G.win>=0)bigText(`${TEAMNAME[G.win]}팀 승리!`,300,TEAM[G.win],80);
    else if(G.gl>=0&&wall-G.glT<2200)bigText(`골!! ${TEAMNAME[G.gl]}팀 득점`,280,TEAM[G.gl]);
  }else if(G.m==="race"){
    if(wall<G.st){const s=Math.ceil((G.st-wall)/1000);bigText(s>3?"준비…":String(s),300,"#ffcf3d",110)}
    else if(wall-G.st<900)bigText("출발!",300,"#5ef0c0",110);
    const el=me.finished?(G.fin.find(f=>f[2]===myPeer)||[0,0])[1]:Math.max(0,wall-G.st);
    ctx.font="22px 'Black Han Sans', Jua, sans-serif";ctx.textAlign="left";ctx.lineWidth=4;ctx.strokeStyle="#000";
    const tt="기록 "+fmtMs(el);ctx.strokeText(tt,16,36);ctx.fillStyle="#f4eefc";ctx.fillText(tt,16,36);
    // live rank by height
    const finIdx=G.fin.findIndex(f=>f[2]===myPeer);
    let rank;if(finIdx>=0)rank=finIdx+1;else{rank=G.fin.length+1;for(const [peer,o] of others)if(!G.fin.some(f=>f[2]===peer)&&o.dy<me.y)rank++}
    const total=others.size+1,hm=Math.max(0,Math.round((RH-40-PH-me.y)/40)),hmax=Math.round((RH-40-FINISH_Y)/40);
    ctx.font="20px 'Black Han Sans', Jua, sans-serif";ctx.textAlign="center";
    const rt=`${rank}등 / ${total}명 · ${hm}m / ${hmax}m`;ctx.strokeText(rt,W/2,36);ctx.fillStyle=rank===1?"#ffcf3d":"#f4eefc";ctx.fillText(rt,W/2,36);
    const inv=[];if(me.feather)inv.push(`더블점프 ×${me.feather}`);if(now()<(me.boostUntil||0))inv.push(`부스트 ${((me.boostUntil-now())/1000).toFixed(1)}초`);
    if(inv.length){ctx.font="17px Jua, sans-serif";const s2=inv.join("  ·  ");ctx.strokeText(s2,W/2,62);ctx.fillStyle="#ff9a4d";ctx.fillText(s2,W/2,62)}
    ctx.textAlign="left";ctx.font="22px 'Black Han Sans', Jua, sans-serif";
    // height meter
    const mx=W-28,top=110,bot=H-30;
    ctx.fillStyle="rgba(18,13,34,.8)";roundRect(mx-10,top-10,20,bot-top+20,10);ctx.fill();
    const toY=y=>top+(clamp((y-FINISH_Y)/(RH-FINISH_Y),0,1))*(bot-top);
    ctx.fillStyle="#ffcf3d";ctx.fillRect(mx-12,top-4,24,4);
    for(const [peer,o] of others){ctx.fillStyle=safeColor(o.p.c);ctx.beginPath();ctx.arc(mx,toY(o.dy),6,0,7);ctx.fill()}
    ctx.fillStyle=me.color;ctx.strokeStyle="#fff";ctx.lineWidth=2;ctx.beginPath();ctx.arc(mx,toY(me.y),8,0,7);ctx.fill();ctx.stroke();
    if(G.fin.length){
      const x=16;let y=70;ctx.font="17px Jua, sans-serif";ctx.textAlign="left";
      G.fin.slice(0,8).forEach((f,i)=>{const s=`${i+1}등 ${clean(f[0])} ${fmtMs(+f[1]||0)}`;ctx.strokeText(s,x,y);ctx.fillStyle=i===0?"#ffcf3d":"#f4eefc";ctx.fillText(s,x,y);y+=24});
    }
    if(G.end){const left=Math.max(0,Math.ceil((G.end-wall)/1000));bigText(G.fin.length?`1등 ${clean(G.fin[0][0])}!`:"시간 종료",260,"#ffcf3d",72);ctx.font="18px Jua, sans-serif";ctx.textAlign="center";ctx.fillStyle="#f4eefc";ctx.fillText(`${left}초 뒤 대기실로`,W/2,300)}
  }
}
let last=performance.now();
function frame(now){
  const dt=Math.min(.033,(now-last)/1000);last=now;const t=now/1000;
  update(dt,now);
  camY=G.m==="race"?clamp(me.y-H*0.55,0,RH-H):0;
  drawBg(t);
  ctx.save();ctx.translate(0,-camY);
  drawPlatforms(t);
  const list=[];
  const team=p=>G.m==="soccer"?G.tm[p]:undefined;
  for(const [peer,o] of others){const p=o.p;const mine=me.holding===peer;list.push({x:mine?me.x:o.dx,y:mine?me.y-PH+6:o.dy,f:p.f,s:mine?"held":p.s,color:safeColor(p.c),name:clean(p.n)||"누군가",emo:clean(p.e,30),emoT:+p.et||0,moving:Math.abs(p.x-o.dx)>2,im:p.im,team:team(peer),z:p.s==="held"||mine?1:0})}
  if(dummy)list.push({x:dummy.x,y:dummy.y,f:dummy.f,s:dummy.s,color:dummy.color,name:"허수아비",moving:Math.abs(dummy.vx)>20,im:now<(dummy.immune||0),z:dummy.s==="held"?1:0});
  list.push({x:me.x,y:me.y,f:me.f,s:me.s,color:me.color,name:me.name,emo:me.emo,emoT:me.emoT,isMe:true,moving:Math.abs(me.vx)>20,shove:now-(me.shoveT||0)<160,im:now<(me.immune||0),team:team(myPeer),z:me.s==="held"?1:0});
  list.sort((a,b)=>a.z-b.z);
  for(const c of list)drawChar(c,t);
  if(G.m==="soccer")drawBall(t);
  for(const f of fx){ctx.globalAlpha=1-f.t/f.life;if(f.kind==="text"){ctx.font="28px 'Black Han Sans', Jua, sans-serif";ctx.textAlign="center";ctx.lineWidth=5;ctx.strokeStyle="#000";ctx.strokeText(f.text,f.x,f.y);ctx.fillStyle=f.color;ctx.fillText(f.text,f.x,f.y)}else{ctx.fillStyle=f.color;ctx.fillRect(f.x-3,f.y-3,6,6)}}
  ctx.globalAlpha=1;
  ctx.restore();
  drawHud(t);
  requestAnimationFrame(frame);
}
renderRoster();setStatus();requestAnimationFrame(frame);
initRoom();
setInterval(()=>{pushPresence(true);renderRoster()},3000);
})();
