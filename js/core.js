"use strict";
// ---------- shared state, networking, host election and everything the host decides ----------
let ROOM="";
let room=null,myPeer="me",connected=false,entered=false;
const others=new Map(); // peer -> {p:presence, dx,dy (drawn position), buf, offs}
const fx=[];
let dummy=null;
let BOT=null; // a bot id while the host runs that bot's frame (bots.js)
const me={x:640,y:100,vx:0,vy:0,f:1,s:"ok",until:0,heldBy:null,holding:null,
  name:clean(store("kk-name"))||NAMES[Math.floor(Math.random()*NAMES.length)],
  color:COLORS.includes(store("kk-color"))?store("kk-color"):COLORS[Math.floor(Math.random()*COLORS.length)],
  hat:intIn(store("kk-hat"),0,HATS.length-1,1+Math.floor(Math.random()*(HATS.length-1))),
  eye:intIn(store("kk-eye"),0,EYES.length-1,0),
  emo:"",emoT:0,onGround:false,mash:0,lastStomp:{}};

// G is the room's shared game state. Only the host writes it; it travels inside the host's presence.
function newG(){return{h:null,m:"lobby",sel:"soccer",opt:{win:3,len:1,fuse:1,goal:20,pts:5,shr:1,dd:1,map:"rnd"},ph:"free",r:0,tm:{},lk:0,sd:0,st:0,end:0,
  ms:1,sc:[0,0],gl:-1,glT:0,win:-1,fin:[],out:[],ot:{},bk:null,sh:null,bomb:null,crown:null,res:null}}
const ELIM={bomb:1,sumo:1,dodge:1};
let G=newG();
let isHost=false,hostPeer=null,lastHostG=null,lastHostT=0,seenRound=-1,handoff=null;
const ball={x:W/2,y:200,vx:0,vy:0}; // everyone simulates it; the host's copy wins
let ballStill=0,lastDt=1/60;

function peerName(id){return id===myPeer?me.name:clean(others.get(id)?.p?.n)||"누군가"}
function peerColor(id){return id===myPeer?me.color:safeColor(others.get(id)?.p?.c)}
function allPeers(){return [myPeer,...[...others.keys()].filter(id=>!peerStale(id))].sort()}
function isOut(id){return !!ELIM[G.m]&&G.ph!=="free"&&G.out.includes(id)}
function playing(){return G.ph==="play"&&Date.now()>=G.st}

async function initRoom(){
  try{room=await window.createNetRoom(ROOM)}catch(e){room=null}
  if(!room){uiStatus();return}
  room.onConnection(c=>{connected=c;if(!c){isHost=false;hostPeer=null}uiStatus()});
  room.onPeers(onPeers);
  for(const k of ["stomp","grab","throw","shove"])room.on(k,m=>onHit(k,m));
  room.on("ball",m=>{if(isHost&&G.m==="soccer"&&!m.sameTab)applyKick(m.data||{})});
  for(const t of ["finish","team","pass","pick","steal","drop","fall","hit","bpick","shoot","bsteal","bdrop"])room.on(t,m=>{if(isHost&&!m.sameTab)hostHandle(t,String(m.peer),m.data||{})});
  room.on("kick",m=>{const d=m.data||{};if(!m.sameTab&&m.peer===hostPeer&&d.t===myPeer)leaveRoom("강퇴됨")});
  setInterval(uiStatus,1000);
  setInterval(()=>{if(entered&&connected)electHost()},1000); // a host can go silent without leaving
  pushPresence(true);
}
function send(topic,data){if(room&&connected)room.emit(topic,data).catch(()=>{})}
// requests the host has to decide; the host decides its own right away
function toHost(topic,data){if(isHost)hostHandle(topic,myPeer,data||{});else send(topic,data||{})}

function onPeers(ch){
  for(const p of ch.peers)if(p.sameTab)myPeer=String(p.peer);
  const live=new Set();
  for(const p of ch.peers){
    if(p.sameTab)continue;
    const pr=p.presence||{};if(typeof pr.x!=="number")continue;
    const id=String(p.peer);live.add(id);
    const o=others.get(id);
    if(o){
      if(pr.e&&pr.et&&pr.et!==o.lastEt){o.lastEt=pr.et;addLog(clean(pr.n)||"누군가",safeColor(pr.c),clean(pr.e,30))}
      if(o.p!==pr)addSample(o,pr);
      if(pr.t!==o.lastT){o.lastT=pr.t;o.seen=performance.now()}
      o.p=pr;
    }else{
      const o2={p:pr,dx:pr.x,dy:pr.y,lastEt:pr.et,buf:[],offs:[],lastT:pr.t,firstT:pr.t,seen:performance.now()};addSample(o2,pr);others.set(id,o2);
      if(entered)toast(`${clean(pr.n)||"누군가"} 입장`);
    }
  }
  for(const k of [...others.keys()])if(!live.has(k)&&!k.startsWith("~")){if(entered)toast(`${peerName(k)} 퇴장`);others.delete(k)}
  if(me.holding&&me.holding!=="__dummy"&&!others.has(me.holding))me.holding=null;
  electHost();
  if(!isHost&&hostPeer){const ho=others.get(hostPeer),hg=ho?.p?.G;if(hg&&typeof hg==="object"&&!peerStale(hostPeer)){lastHostG=hg;lastHostT=ho.p.t||Date.now();adoptG(hg)}}
  uiDirty();
}
// Whoever publishes G is host (lowest id wins a clash). G.h lets a host hand the role to someone else.
// With no host around (they left), the lowest id takes over and continues from the last state seen.
// A peer is stale when it has gone quiet (see peerStale) (a phone tab frozen in the background keeps its
// socket open and its last presence, G included, sits on the relay) — it can't be host and isn't counted.
function peerStale(id){if(id===myPeer)return false;const o=others.get(id);if(!o)return true;
  const now=performance.now(),quiet=now-(o.seen||now);
  // someone I've been playing with who went quiet (app switch, screen off): give them 20 s
  if(quiet>20000)return true;
  // already silent when I arrived and no heartbeat (every 3 s) since → a frozen tab from long ago, don't make people wait
  return o.lastT===o.firstT&&typeof o.p.t==="number"&&Date.now()-o.p.t>8000&&quiet>3500}
function electHost(){
  if(!connected||!entered)return;
  const ids=new Set([myPeer,...[...others.keys()].filter(id=>!peerStale(id))]);
  const claims=[];if(isHost)claims.push([myPeer,+G.hs||0]);
  for(const [id,o] of others)if(o.p.G&&typeof o.p.G==="object"&&!peerStale(id))claims.push([id,+o.p.G.hs||0]);
  let h;
  if(claims.length){claims.sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?-1:1));const top=claims[0][0];const g=top===myPeer?G:others.get(top).p.G;h=g&&g.h&&ids.has(g.h)?g.h:top}
  else if(handoff&&Date.now()<handoff.until&&ids.has(handoff.to))h=handoff.to; // mid-handover: wait for the new host to speak up
  else h=[...ids].sort()[0];
  if(h!==hostPeer){const old=hostPeer;hostPeer=h;if(old)toast(h===myPeer?"👑 방장: 나":`방장: ${peerName(h)} 👑`)}
  const was=isHost;isHost=hostPeer===myPeer;
  if(was&&!isHost)lastHostG=JSON.parse(JSON.stringify(packG()));
  if(isHost&&!was){if(lastHostG)adoptG(lastHostG);G.h=myPeer;G.hs=Date.now();handoff=null;
    // the round I'd continue came from a host that went silent a while ago (frozen tab, long reconnect): drop it
    if(G.ph!=="free"&&G.m!=="lobby"&&lastHostT&&Date.now()-lastHostT>30000)hostToLobby();
    pushPresence(true)}
}
function adoptG(hg){
  let g;try{g=Object.assign(newG(),JSON.parse(JSON.stringify(hg)))}catch(e){return}
  if(g.m!=="lobby"&&!MODES[g.m])g.m="lobby";
  if(!MODES[g.sel])g.sel="soccer";
  g.opt=Object.assign(newG().opt,g.opt&&typeof g.opt==="object"?g.opt:{});
  if(!g.tm||typeof g.tm!=="object")g.tm={};
  if(!Array.isArray(g.sc))g.sc=[0,0];
  if(!Array.isArray(g.fin))g.fin=[];
  if(!Array.isArray(g.out))g.out=[];
  if(!g.ot||typeof g.ot!=="object")g.ot={};
  if(g.crown&&(!g.crown.sc||typeof g.crown.sc!=="object"))g.crown.sc={};
  const b=hg.ball;delete g.ball;
  G=g;
  if(Array.isArray(b)&&(G.m==="soccer"||G.m==="hoops")){ // pull my local ball toward the host's
    const [bx,by,bvx,bvy]=b.map(v=>+v||0);
    if(Math.abs(bx-ball.x)>160||Math.abs(by-ball.y)>160){ball.x=bx;ball.y=by}
    else{ball.x+=(bx-ball.x)*.35;ball.y+=(by-ball.y)*.35}
    ball.vx=bvx;ball.vy=bvy;
  }
}
let lastSent="";
// a short tag per browser (a hash, never the real id): out → reload → back in must not mean alive again
let _devTag=null;
function devTag(){if(_devTag===null){_devTag="";try{const d=ttDev;let h=2166136261;for(let i=0;i<d.length;i++)h=Math.imul(h^d.charCodeAt(i),16777619);_devTag=(h>>>0).toString(36)}catch(e){}}return _devTag}
const dvSeen=new Map(),dvBorn=new Map(),dvLast=new Map();let dvT=0;
function rejoinWatch(now){
  if(now-dvT<400)return;dvT=now;
  for(const[id,o]of others)if(o.p.dv&&typeof o.p.dv==="string"){dvSeen.set(id,o.p.dv);if(!dvBorn.has(id))dvBorn.set(id,now);dvLast.set(id,now)}
  if(entered){dvSeen.set(myPeer,devTag());if(!dvBorn.has(myPeer))dvBorn.set(myPeer,now)}
  if(!isHost||G.ph!=="play"||!ELIM[G.m])return;
  for(let i=0;i<G.out.length;i++){const old=G.out[i];if(old===myPeer||others.has(old))continue;const dv=dvSeen.get(old);if(!dv)continue;
    const id=allPeers().find(p=>p!==old&&dvSeen.get(p)===dv&&!G.out.includes(p)&&dvBorn.get(p)>=(dvLast.get(old)||0)-2000);if(!id)continue;
    G.out[i]=id;if(G.ot[old]!=null){G.ot[id]=G.ot[old];delete G.ot[old]}
    if(G.mz&&G.mz.es){const k=G.mz.es.indexOf(old);if(k>=0){G.mz.es[k]=id;G.mz.et[id]=G.mz.et[old]}}
    pushPresence(true);uiDirty()}
}
function pushPresence(force){
  if(!room||!entered)return;
  const pr={dv:BOT?undefined:devTag(),jt:me.jt||0,n:me.name,c:me.color,hat:me.hat,eye:me.eye,x:Math.round(me.x),y:Math.round(me.y),vx:Math.round(me.vx),vy:Math.round(me.vy),
    og:me.onGround?1:0,f:me.f,s:me.s,h:me.heldBy,g:me.holding,e:me.emo,et:me.emoT,im:performance.now()<(me.immune||0)?1:0,z:me.z?Math.round(me.z):0,fa:me.fa&&Date.now()-me.fa<1500?me.fa:0,ka:me.ka!=null?Math.round(me.ka*100)/100:0,kf:me.kf|0,sh:performance.now()-(me.shoveT||-1e9)<240?1:0,G:isHost?packG():null};if(pr.sh&&me.shP&&me.shP.t===me.shoveT){pr.sa=Math.round(me.shP.a*100)/100;pr.sr=me.shP.r}
  if(G.m==="tt"&&!BOT)pr.tt=TT.th;
  if(!BOT&&typeof howMine==="function"&&howMine())pr.hw=howMine();
  if(G.m==="race"){const n=performance.now(),v=(n<(me.rz||0)?1:0)|(n<(me.rs||0)?2:0);if(v)pr.ri=v}
  const key=JSON.stringify(pr);if(!force&&key===lastSent)return;lastSent=key;
  pr.t=Date.now();
  room.presence(pr).catch(()=>{});
}
function packG(){
  const g=Object.assign({},G);
  if(G.crown){g.crown=Object.assign({},G.crown,{sc:{}});for(const k in G.crown.sc)g.crown.sc[k]=Math.round(G.crown.sc[k])}
  if(G.m==="soccer"||G.m==="hoops")g.ball=[Math.round(ball.x),Math.round(ball.y),Math.round(ball.vx),Math.round(ball.vy)];
  return g;
}

// ---------- host actions (buttons in the room menu) ----------
function hostSelect(m){if(!isHost||!MODES[m]||G.ph!=="free")return;G.sel=m;pushPresence(true);uiDirty()}
function hostOpt(k,v){if(!isHost)return;G.opt[k]=v;pushPresence(true);uiDirty()}
function hostStart(){
  if(!isHost||G.ph!=="free")return;
  const m=G.sel,def=MODES[m];
  if(allPeers().length<def.min){toast(`${def.name}: 최소 ${def.min}명`);return}
  const now=Date.now(),mp=def.maps?pickArena(G.opt.map):"",cw=ARENAS[mp]?ARENAS[mp].w:W;
  Object.assign(G,{m,mp,ph:"play",r:G.r+1,sd:1+Math.floor(Math.random()*1e9),st:now+(m==="race"?4000:3000),end:0,ms:mapScale(allPeers().length),
    sc:[0,0],gl:-1,glT:0,win:-1,fin:[],res:null,out:[],ot:{},bk:null,sh:null,n0:allPeers().length,
    bomb:m==="bomb"?{hd:null,fz:0,cd:0,nx:now+3000,ex:null}:null,
    crown:m==="crown"?{hd:null,x:cw/2,y:150,sc:{},cd:0}:null});
  if(m==="soccer"||m==="hoops"){fixTeams();resetBall()}
  pushPresence(true);uiDirty();
}
// bigger rooms get bigger maps (top-down maps scale their grid by this; ~same space per person)
function mapScale(n){return n<=4?.85:n<=6?1:n<=9?1.15:n<=13?1.3:n<=18?1.45:1.6}
const mapS=()=>clamp(+G.ms||1,.8,1.7);
function hostEnd(res,title){const bn=new Set((G.bots||[]).map(b=>b.n)),hn=new Set(allPeers().filter(p=>!(typeof isBot==="function"&&isBot(p))).map(p=>peerName(p)));if(Array.isArray(res))res=res.map(x=>x&&bn.has(x.n)&&!hn.has(x.n)?Object.assign({},x,{b:1}):x);G.ph="end";G.res={t:title,l:res};G.end=Date.now()+8000;pushPresence(true);uiDirty()}
function hostToLobby(){if(!isHost)return;Object.assign(G,{m:"lobby",ph:"free",r:G.r+1,res:null,bomb:null,crown:null,end:0,fin:[],out:[],ot:{},bk:null,sh:null});pushPresence(true);uiDirty()}
function fixTeams(){ // keep picks, put newcomers on the smaller team, forget people who left
  const ps=allPeers();let ch=false;
  for(const p of Object.keys(G.tm))if(!ps.includes(p)){delete G.tm[p];ch=true}
  for(const p of ps)if(G.tm[p]!==0&&G.tm[p]!==1){const c=[0,0];for(const k in G.tm)c[G.tm[k]]++;G.tm[p]=c[0]<=c[1]?0:1;ch=true}
  return ch;
}
function hostShuffle(){if(!isHost)return;const ps=allPeers().sort(()=>Math.random()-.5);G.tm={};ps.forEach((p,i)=>G.tm[p]=i%2);pushPresence(true);uiDirty()}
function hostLock(){if(!isHost)return;G.lk=G.lk?0:1;pushPresence(true);uiDirty()}
function hostSetTeam(p,t){if(!isHost)return;G.tm[p]=t?1:0;pushPresence(true);uiDirty()}
function hostGive(p){if(!isHost||!others.has(p))return;G.h=p;handoff={to:p,until:Date.now()+4000};pushPresence(true);toast(`👑 방장 → ${peerName(p)}`)}
function hostKick(p){if(!isHost||!others.has(p))return;send("kick",{t:p});toast(`${peerName(p)} 내보냄`)}
function requestTeam(t){if(G.lk&&!isHost){toast("🔒 팀 고정");return}toHost("team",{to:t})}

function hostHandle(topic,from,d){
  const now=Date.now();
  if(topic==="finish")hostFinish(from,d.ms);
  else if(topic==="team"){if(!G.lk||from===myPeer){G.tm[from]=d.to?1:0;uiDirty()}}
  else if(topic==="pass"){
    const b=G.bomb;if(G.m!=="bomb"||!b||!playing()||b.hd!==from||now<b.cd)return;
    const to=String(d.to||"");if(to===from||!allPeers().includes(to)||G.out.includes(to))return;
    b.hd=to;b.cd=now+1200;b.pv={f:from,t:to,at:now};
  }else if(topic==="pick"){
    const c=G.crown;if(G.m!=="crown"||!c||!playing()||c.hd||now<c.cd)return;
    c.hd=from;c.cd=now+700;
  }else if(topic==="steal"){
    const c=G.crown;if(G.m!=="crown"||!c||!playing()||!c.hd||c.hd!==d.t||from===d.t||now<c.cd)return;
    c.hd=from;c.cd=now+1200;c.sl={by:from,at:now};
  }else if(topic==="drop"){
    const c=G.crown;if(G.m!=="crown"||!c||c.hd!==from)return;
    c.hd=null;c.x=clamp(+d.x||worldW()/2,30,worldW()-30);c.y=clamp((+d.y||300)-30,60,640);c.cd=now+500;
  }else if(topic==="fall"||topic==="hit"){
    if(!ELIM[G.m]||!playing()||G.out.includes(from))return;
    G.out.push(from);G.ot[from]=now-G.st;G.ex={p:from,at:now,k:topic};
  }else if(topic==="bpick"){
    if(G.m!=="hoops"||!playing()||G.bk||G.gl>=0||now<(G.bcd||0))return;
    G.bk=from;G.bcd=now+600;
  }else if(topic==="shoot"){
    if(G.m!=="hoops"||G.bk!==from)return;
    G.bk=null;G.bcd=now+350;ball.x=clamp(+d.x||ball.x,BR,W-BR);ball.y=clamp(+d.y||ball.y,BR,680-BR);
    ball.vx=clamp(+d.vx||0,-1800,1800);ball.vy=clamp(+d.vy||0,-1800,800);
    G.sh={by:from,t:G.tm[from]|0,sx:Math.round(ball.x),at:now};
  }else if(topic==="bsteal"){
    if(G.m!=="hoops"||!G.bk||G.bk!==d.t||from===d.t||now<(G.bcd||0))return;
    G.bk=from;G.bcd=now+1000;G.sl={by:from,at:now};
  }else if(topic==="bdrop"){
    if(G.m!=="hoops"||G.bk!==from)return;
    G.bk=null;G.bcd=now+500;ball.x=clamp(+d.x||ball.x,BR,W-BR);ball.y=clamp((+d.y||ball.y)-20,BR,680-BR);ball.vx=clamp(+d.vx||0,-900,900);ball.vy=-420;
  }
  pushPresence(true);
}
function hostFinish(peer,ms){
  if(G.m!=="race"||G.ph!=="play"||G.fin.some(f=>f[2]===peer))return;
  G.fin.push([peerName(peer),Math.max(0,Math.round(+ms||0)),peer]);
  pushPresence(true);
}
function fuseMs(){return [9,15,22][G.opt.fuse|0]*1000*(0.7+Math.random()*0.6)}

// runs every frame on the host only
function hostTick(){
  if(!isHost)return;
  const wall=Date.now();
  if(fixTeams())uiDirty();
  if(G.ph==="end"){if(wall>G.end)hostToLobby();return}
  if(G.ph!=="play")return;
  const cap=TIME_CAP[G.m];if(cap&&wall>=G.st+cap*1000&&G.win<0){capEnd();return}
  if(G.m==="soccer"){
    if(G.win>=0)return;
    stepBall(lastDt);
    // a ball parked somewhere nobody can reach goes back to the centre
    if(Math.abs(ball.vx)<25&&Math.abs(ball.vy)<25&&ball.y<680-BR-30){ballStill+=lastDt;if(ballStill>2.5){ballStill=0;resetBall()}}else ballStill=0;
    if(G.gl<0){
      if(ball.x-BR<GOAL_W&&ball.y>GOAL_TOP)scoreGoal(1);
      else if(ball.x+BR>W-GOAL_W&&ball.y>GOAL_TOP)scoreGoal(0);
    }else if(wall-G.glT>2200){G.gl=-1;resetBall()}
  }else if(G.m==="race"){
    const n=allPeers().length;
    const firstT=G.fin.length?G.st+G.fin[0][1]:0;
    if(G.fin.length>=n||(firstT&&wall-firstT>45000)||wall-G.st>240000){
      const done=new Set(G.fin.map(f=>f[2]));
      const res=G.fin.map(f=>({n:f[0],v:fmtMs(f[1])}));
      for(const p of allPeers())if(!done.has(p))res.push({n:peerName(p),v:"완주 실패"});
      hostEnd(res,G.fin.length?`🏁 1등 ${clean(G.fin[0][0])}!`:"🏁 시간 종료");
    }
  }else if(G.m==="bomb"){
    const b=G.bomb;if(!b||wall<G.st)return;
    const alive=allPeers().filter(p=>!G.out.includes(p));
    if(b.hd&&!alive.includes(b.hd))b.hd=null;
    if(!b.hd){
      if(alive.length<=1){bombOver(alive);return}
      if(b.nx&&wall>=b.nx){b.hd=alive[Math.floor(Math.random()*alive.length)];b.fz=wall+fuseMs();b.cd=wall+800;b.nx=0;pushPresence(true)}
      return;
    }
    if(wall>=b.fz){
      const dead=b.hd;G.out.push(dead);G.ot[dead]=wall-G.st;G.ex={p:dead,at:wall,k:"boom"};b.hd=null;b.nx=wall+2500;
      const left=alive.filter(p=>p!==dead);
      if(left.length<=1)bombOver(left);else pushPresence(true);
    }
  }else if(G.m==="hoops"){
    if(G.win>=0||wall<G.st)return;
    if(G.bk&&!allPeers().includes(G.bk))G.bk=null;
    if(G.bk){const o=G.bk===myPeer?{x:me.x,y:me.y,f:me.f}:{x:others.get(G.bk).dx,y:others.get(G.bk).dy,f:others.get(G.bk).p.f||1};
      ball.x=o.x+PW/2+o.f*20;ball.y=o.y+22;ball.vx=ball.vy=0}
    if(G.gl>=0){if(wall-G.glT>1600){G.gl=-1;G.bk=null;resetBall()}return}
    if(!G.bk){
      const py=ball.y;stepHoopBall(lastDt);
      for(const h of HOOPS){ // ball dropping through the rim from above scores
        if(py<h.ry&&ball.y>=h.ry&&ball.vy>0&&Math.abs(ball.x-h.rx)<RIM_HALF-6){
          const team=h.side===1?0:1,three=G.sh&&Math.abs(G.sh.sx-h.rx)>=THREE_DIST?3:2;
          G.sc[team]+=three;G.gl=team;G.glT=wall;G.lp=three;
          if(G.sc[team]>=G.opt.pts){G.win=team;hostEnd([{n:`${TEAMNAME[team]}팀 승리!`,v:`${G.sc[0]} : ${G.sc[1]}`}],`🏀 ${TEAMNAME[team]}팀 승리!`)}
          pushPresence(true);break;
        }
      }
      if(Math.abs(ball.vx)<20&&Math.abs(ball.vy)<20&&ball.y<680-BR-30){ballStill+=lastDt;if(ballStill>3){ballStill=0;resetBall()}}else ballStill=0;
    }
  }else if(G.m==="sumo"||G.m==="dodge"){
    if(wall<G.st)return;
    const alive=allPeers().filter(p=>!G.out.includes(p));
    if(G.n0>=2?alive.length<=1:alive.length===0)elimOver(alive,G.m==="sumo"?"🥊":"💩");
  }else if(G.m==="crown"){
    const c=G.crown;if(!c||wall<G.st)return;
    if(c.hd&&!allPeers().includes(c.hd))c.hd=null;
    if(c.hd){
      c.sc[c.hd]=(c.sc[c.hd]||0)+lastDt*1000;
      if(c.sc[c.hd]>=G.opt.goal*1000){
        const ids=[...new Set([...allPeers(),...Object.keys(c.sc)])].sort((a,b)=>(c.sc[b]||0)-(c.sc[a]||0));
        hostEnd(ids.map(p=>({n:peerName(p),v:((c.sc[p]||0)/1000).toFixed(1)+"초"})),`👑 ${peerName(c.hd)} 승리!`);
      }
    }
  }
}
// casual games stop at a time limit even if nobody reached the goal
const TIME_CAP={soccer:90,hoops:90,crown:60};
function capEnd(){
  if(G.m==="crown"){const c=G.crown||{sc:{}},ids=[...new Set([...allPeers(),...Object.keys(c.sc)])].sort((a,b)=>(c.sc[b]||0)-(c.sc[a]||0));
    hostEnd(ids.map(p=>({n:peerName(p),v:((c.sc[p]||0)/1000).toFixed(1)+"초"})),`👑 시간 끝! ${peerName(ids[0])} 승리!`);return}
  const [a,b]=G.sc,icon=G.m==="soccer"?"⚽":"🏀";
  if(a===b){G.win=2;hostEnd([{n:"무승부!",v:`${a} : ${b}`}],`${icon} 시간 끝! 무승부`);return}
  const t=a>b?0:1;G.win=t;hostEnd([{n:`${TEAMNAME[t]}팀 승리!`,v:`${a} : ${b}`}],`${icon} 시간 끝! ${TEAMNAME[t]}팀 승리!`)}
function elimOver(left,icon){
  const order=[...left,...G.out.slice().reverse()];
  const v=p=>left.includes(p)?"생존!":G.m==="bomb"?`${G.out.indexOf(p)+1}번째 탈락`:`${((G.ot[p]||0)/1000).toFixed(1)}초 버틴`;
  hostEnd(order.map(p=>({n:peerName(p),v:v(p)})),left.length?`${icon} ${peerName(left[0])} 우승!`:`${icon} 전멸!`);
}
function bombOver(left){elimOver(left,"💣")}
function scoreGoal(team){
  G.sc[team]++;G.gl=team;G.glT=Date.now();
  if(G.sc[team]>=G.opt.win){G.win=team;hostEnd([{n:`${TEAMNAME[team]}팀 승리!`,v:`${G.sc[0]} : ${G.sc[1]}`}],`⚽ ${TEAMNAME[team]}팀 승리!`)}
  pushPresence(true);
}
function resetBall(){ball.x=W/2;ball.y=180;ball.vx=(Math.random()-.5)*120;ball.vy=0}
function fmtMs(ms){return (ms/1000).toFixed(2)+"초"}

function leaveRoom(msg){
  try{if(msg)sessionStorage.setItem("kk-msg",msg)}catch(e){}
  history.replaceState(null,"",location.pathname+location.search);
  location.reload();
}
