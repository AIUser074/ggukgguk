"use strict";
// ---------- 🧠 bot minds: make bots feel like people ----------
// The per-game brains decide WHAT to do. This layer decides HOW a person would do it:
//  · a personality per bot (chill / hyper / talker / troll / shy) that colours everything below
//  · human timing: a beat before moving when a round starts, attacks land after a reaction delay, some whiff
//  · keyboard hands: top-down movement snaps to 8 directions with a little hold, like WASD
//  · a social life between games: wander, walk up to people, say hi, tag along, hop around, idle and look around
//  · talking: greet newcomers, banter at the start and end of a game, groan when hit or knocked out, answer chat
const hashS=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const pickOne=a=>a[Math.floor(Math.random()*a.length)];
const PERSONAS=["chill","hyper","talker","troll","shy"];
function persona(b){if(b.ps)return b.ps;const R=rng(hashS(b.id)%100000+11),ty=PERSONAS[Math.floor(R()*PERSONAS.length)];
  b.ps={ty,react:.85+R()*.4,miss:R()*.05,chat:ty==="talker"?.95:ty==="shy"?.18:.45+R()*.3,hop:ty==="hyper"?.85:R()*.3,troll:ty==="troll"?.7:R()*.15,
    kb:R()<.85,startLag:.12+R()*.4,social:ty==="shy"?.25:ty==="talker"||ty==="troll"?.8:.5};return b.ps}
const reactS=()=>[[.30,.46],[.20,.32],[.13,.22]][lvl()];
const missP=()=>[.18,.08,.03][lvl()];
const LINES={hi:["ㅎㅇ","ㅎㅇㅎㅇ","안녕","하이","{n} ㅎㅇ","ㅎㅇ {n}","오 {n} 왔네"],start:["ㄱㄱ","가보자","이번엔 이긴다","ㅋㅋ 긴장되네","나만 믿어","손 풀었다","ㄱㄱㄱ"],
  win:["ㅋㅋㅋ ez","이겼다!!","캬","실력 봤냐","ㅋㅋㅋㅋ","개꿀","ㄱㄱ 한 판 더"],lose:["아 ㅡㅡ","억울하다","다시 해","버그 아님?","아깝다","ㅠㅠ","한 판만 더"],mid:["ㄱㄱ 한판 더","재밌네","다음 뭐함?","ㅋㅋ"],
  out:["아 ㅠ","으악","누가 밀었냐","ㅋㅋ 망함","살려줘","아 진짜"],hit:["아야","누구야","야!","ㅡㅡ","ㅋㅋ","왜 나만","아파"],
  idle:["심심해","ㅋㅋ","뭐하지","게임 하자","방장 시작 ㄱ","ㅎㅎ","~~"],gg:["gg","ㅈㅈ","gg ㅋㅋ"],lol:["ㅋㅋㅋ","ㅋㅋㅋㅋㅋ","ㅋㅋ"],bot:["나 사람인데?","?","봇 아닌데","삐빅 아닙니다"],q:["몰라","ㅇㅇ","아마?","글쎄"],
  troll:["ㅋㅋㅋ 밀어버림","미안 ㅋㅋ","실수임 ㅋㅋ"]};
const fmtL=(s,n)=>s.replace("{n}",n||"");
let chatGate=0;
function botSay(b,line,delay){(b.sayQ||(b.sayQ=[])).push({at:Date.now()+(delay||0),line});if(b.sayQ.length>3)b.sayQ.shift()}
function flushSay(b){const q=b.sayQ;if(!q||!q.length)return;const now=Date.now();if(q[0].at>now)return;if(now<chatGate){q[0].at=chatGate+150;return}
  const it=q.shift();if(now-(b.lastSay||0)<2200)return;b.lastSay=now;chatGate=now+700;say(it.line)}
const botNames=()=>new Set((G.bots||[]).map(r=>r.n));

// ---------- per-bot bookkeeping each frame (runs as the bot) ----------
function mindPre(b){const ps=persona(b),m=b.mm||(b.mm={ph:G.ph,out:false,r:G.r,res:null});
  if(m.ph!==G.ph){
    if(G.ph==="play"&&Math.random()<ps.chat*.3)botSay(b,pickOne(LINES.start),400+Math.random()*1600);
    if(G.ph==="end"&&G.res&&Array.isArray(G.res.l)){const L=G.res.l,i=L.findIndex(x=>x&&x.n===me.name);
      if(i===0&&Math.random()<ps.chat*.75)botSay(b,pickOne(LINES.win),700+Math.random()*1500);
      else if(i>0&&i===L.length-1&&Math.random()<ps.chat*.5)botSay(b,pickOne(LINES.lose),900+Math.random()*1800);
      else if(i>0&&Math.random()<ps.chat*.2)botSay(b,pickOne(Math.random()<.5?LINES.mid:LINES.gg),1200+Math.random()*2400)}
    m.ph=G.ph}
  const out=G.ph==="play"&&isOut(myPeer);if(out&&!m.out&&Math.random()<ps.chat*.45)botSay(b,pickOne(LINES.out),300+Math.random()*900);m.out=out;
  if(G.ph!=="play"&&Math.random()<lastDt*.012*ps.chat)botSay(b,pickOne(LINES.idle),0);
  flushSay(b)}
const _btMind=botThink;botThink=function(b,dt,now){mindPre(b);_btMind(b,dt,now)};

// ---------- how a person presses the buttons ----------
const NO_DELAY=new Set(["sqtug","west","rlgl","tank","ox","catch","liar","liar2","sqglass"]);   // these brains already model their own timing
const NO_KEYS=new Set(["sqglass","lms","rlgl","sqtug","west"]);                                // precise or "act natural" movement: leave the analog stick
function humanPost(b,td){const ps=persona(b),now=Date.now();
  // a beat before you start moving when the round begins
  if(G.ph==="play"&&now>=G.st&&now-G.st<ps.startLag*1000*(1.4-lvl()*.25)){keys.left=keys.right=false;jumpQueued=false;grabQueued=false;shoveQueued=false;if(td)tdJoy={x:0,y:0};return}
  if(!NO_DELAY.has(G.m)&&!(typeof AI_TIMED!=="undefined"&&AI_TIMED.has(G.m))){const pa=b.pa||(b.pa={});
    for(const k of ["g","s"]){const on=k==="g"?grabQueued:shoveQueued;if(!on)continue;if(k==="g")grabQueued=false;else shoveQueued=false;
      if(!pa[k]){const [a,z]=reactS();pa[k]=Math.random()<missP()+ps.miss?{at:now+350+Math.random()*500,drop:1}:{at:now+(a+Math.random()*(z-a))*1000*ps.react}}}
    for(const k of ["g","s"]){const a=pa[k];if(!a||now<a.at)continue;delete pa[k];if(a.drop)continue;if(k==="g")grabQueued=true;else shoveQueued=true;
      if(td&&me.dir){const e=[.22,.1,.04][lvl()]*(Math.random()*2-1),c=Math.cos(e),s=Math.sin(e);me.dir={x:me.dir.x*c-me.dir.y*s,y:me.dir.x*s+me.dir.y*c}}}}
  // WASD: 8 directions, holding the current one until the wanted direction is clearly elsewhere
  if(td&&ps.kb&&!NO_KEYS.has(G.m)&&tdJoy&&(tdJoy.x||tdJoy.y)){const a=Math.atan2(tdJoy.y,tdJoy.x),q=Math.round(a/(Math.PI/4))*(Math.PI/4);
    const diff=x=>Math.abs(((a-x)%(Math.PI*2)+Math.PI*3)%(Math.PI*2)-Math.PI);
    if(b._aimSnap||b.kd===undefined||(diff(b.kd)>Math.PI/4*.78&&now>=(b.kdT||0))){b._aimSnap=0;b.kd=q;b.kdT=now+70+Math.random()*60}
    // never snap into a wall: if that key is blocked right here, take the free neighbouring direction closest to the wanted one
    {const M=tdMap(),f=feet(me.x,me.y),R=(XT[G.m]&&XT[G.m].cfg&&XT[G.m].cfg.r)||FR,free=d=>tdFree(M,f.x+Math.cos(d)*(R+12),f.y+Math.sin(d)*(R+12),R-2);
      if(M&&(M.walls.length||M.rocks.length)&&!free(b.kd)){const st=Math.PI/4;let best=null;for(const o of [1,-1,2,-2]){const d=q+o*st;if(free(d)&&(best===null||diff(d)<diff(best)))best=d}if(best!==null){b.kd=best;b.kdT=now+40}}}
    tdJoy={x:Math.cos(b.kd),y:Math.sin(b.kd)}}
  else if(td&&!(tdJoy&&(tdJoy.x||tdJoy.y)))b.kd=undefined}
// ---------- shoving people around, as much as the personality likes to ----------
// a troll shoves everyone it brushes past, a shy bot almost never does; modes where a shove really matters (edges, pits, hills) get more of it
const NO_AGG=new Set(["kart","tank","west","sqtug","rlgl","lms","props","hide","catch","liar","liar2","sqglass"]);
const AGG_MUL={cops:1.6,sumo:1.6,koth:1.6,sqduel:1.6,bumper:1.3,trs:1.5,obby:1.4,race2:1.4,chicken:.6,glass:1.5,hex:1.4,lava:1.4,meteor:1.3,ox:1.3,sqmingle:1.3,tail:1.3,crown:1.3,bomb:1.2};
function aggOf(ps,b){if(ps.agg==null){const R=rng(hashS(b.id)%100000+77);ps.agg=clamp({troll:.95,hyper:.75,chill:.35,talker:.5,shy:.12}[ps.ty]+(R()-.5)*.25,.05,1)}return ps.agg}
const AGG_FIGHT=new Set(["sumo","koth","sqduel","bumper","trs","tail","crown","ox","hex","meteor","bp","brt"]);
function aggPost(b,td){if(G.ph!=="play"||!playing()||isOut(myPeer)||NO_AGG.has(G.m)||(XT[G.m]&&XT[G.m].social)||(G.m==="bomb"&&G.bomb&&G.bomb.hd!==myPeer))return;
  const ps=persona(b),ag=b.ag||(b.ag={}),t=performance.now(),A=aggOf(ps,b),tm=p=>MODES[G.m]&&MODES[G.m].team&&G.tm?G.tm[p]:undefined;
  const look=id=>{const q=posOf(id);if(!q||isOut(id))return null;if(td){const f=feet(me.x,me.y),g=feet(q.x,q.y);return{dx:g.x-f.x,dy:g.y-f.y,d:Math.hypot(g.x-f.x,g.y-f.y)}}
    const dx=q.x-me.x,dy=q.y-me.y;return{dx,dy,d:Math.abs(dy)<56?Math.abs(dx):1e9}};
  // never chase someone off a ledge: in a pit level, only step where there's ground ahead
  const safe=L=>{if(td)return true;const a=arena();if(!a||!a.pit||!me.onGround)return true;const d=Math.sign(L.dx)||me.f||1;return!!platBelow(me.x+PW/2+d*(PW/2+16),me.y+PH-2)};
  const steer=L=>{if(!safe(L))return false;if(td){const l=L.d||1;tdJoy={x:L.dx/l,y:L.dy/l}}else{const d=Math.sign(L.dx)||me.f||1;keys.right=d>0;keys.left=d<0;me.bspd=1}return true};
  const ready=()=>me.s==="ok"&&!me.holding&&t>=(me.shoveCd||0);
  // armed: close in during the reaction beat, then shove
  if(G.m==="cops"&&isCop(myPeer))return;if(ag.at){const L=look(ag.id);if(!L||L.d>(td?150:130)){ag.at=0;return}if(t<ag.at){if(L.d>(td?40:30))steer(L);return}ag.at=0;
    if(L.d>(td?92:74)||!ready())return;steer(L);if(td)me.dir={x:L.dx/(L.d||1),y:L.dy/(L.d||1)};else me.f=Math.sign(L.dx)||me.f;
    shoveQueued=true;ag.hunt=null;if(Math.random()<ps.troll*.25)botSay(b,pickOne(LINES.troll),300+Math.random()*700);return}
  // hunting: walk over to someone for a moment
  if(ag.hunt){const L=look(ag.hunt.id);if(!L||t>ag.hunt.until||!ready()){ag.hunt=null}else{if(!steer(L)){ag.hunt=null;return}if(L.d<(td?80:58)){const [a,z]=reactS();ag.id=ag.hunt.id;ag.at=t+(a+Math.random()*(z-a))*1000*ps.react;ag.hunt=null}return}}
  if(t<(ag.next||0)||!ready())return;ag.next=t+200+Math.random()*250;
  const want=td?(tdJoy&&(tdJoy.x||tdJoy.y)?tdJoy:null):(keys.right?{x:1,y:0}:keys.left?{x:-1,y:0}:null),fight=AGG_FIGHT.has(G.m);
  if(G.m==="cops"&&isCop(myPeer))return; // cops win by touching; a shove-stun-tag combo is too strong
  let best=null,bestH=null;for(const p of allPeers()){if(p===myPeer)continue;if(G.m==="cops"&&!isCop(p))continue; /* thieves only shove cops (to break away) */const tt=tm(p);if(tt!==undefined&&tt===tm(myPeer))continue;const L=look(p);if(!L)continue;
    if(L.d<(td?84:62)&&(!best||L.d<best.d))best={p,d:L.d};
    const huntR=(td?110:90)+A*(td?230:200);if(L.d<huntR&&(fight||want&&(L.dx*want.x+L.dy*want.y)>0)&&(!bestH||L.d<bestH.d))bestH={p,d:L.d}}
  const k=aiSk(b),mul=AGG_MUL[G.m]||1;
  if(best&&Math.random()<A*(.55+.45*k.s)*mul){const [a,z]=reactS();ag.id=best.p;ag.at=t+(a+Math.random()*(z-a))*1000*ps.react;return}
  if(bestH&&A>.3&&Math.random()<(A-.25)*.3*mul)ag.hunt={id:bestH.p,until:t+500+A*900}}
const _humanPostAgg=humanPost;humanPost=function(b,td){_humanPostAgg(b,td);aggPost(b,td)};
for(const k of Object.keys(PB)){const f=PB[k];PB[k]=function(b,dt,now){f(b,dt,now);humanPost(b,false)}}
for(const k of Object.keys(TB)){const f=TB[k];TB[k]=function(b,dt,now){f(b,dt,now);humanPost(b,true)}}

// ---------- between games: a little social life ----------
const _idleMind=idleBrain;
idleBrain=function(b,dt,now){
  if(G.ph==="play"){if(frozen())return standBy(b);return _idleMind(b,dt,now)}
  return lobbyBrain(b,dt,now)};
function standBy(b){const ps=persona(b),br=b.br;br.want=0;keys.left=keys.right=false;
  if(Math.random()<lastDt*.6)me.f=-me.f;if(me.onGround&&Math.random()<lastDt*ps.hop*1.2)jumpQueued=true}
function lobbyBrain(b,dt,now){const ps=persona(b),br=b.br,lb=br.lb||(br.lb={st:"idle",until:0,tgt:null,greeted:b.greeted||(b.greeted=new Set())});const t=Date.now();
  const peers=allPeers().filter(p=>p!==myPeer);
  if(t>=lb.until||(lb.tgt&&!posOf(lb.tgt))){
    const humans=peers.filter(p=>!isBot(p)),w={wander:.3,visit:.35*ps.social*2,idle:ps.ty==="chill"||ps.ty==="shy"?.4:.18,hop:ps.hop*.3,follow:ps.social*.25};
    let r=Math.random()*Object.values(w).reduce((a,c)=>a+c,0),st="idle";for(const [k,v] of Object.entries(w)){r-=v;if(r<=0){st=k;break}}
    lb.st=st;lb.until=t+(st==="idle"?2000+Math.random()*4000:st==="hop"?1500+Math.random()*2000:st==="follow"?5000+Math.random()*5000:4000+Math.random()*5000);
    lb.tgt=(st==="visit"||st==="follow")&&peers.length?(humans.length&&Math.random()<.7?pickOne(humans):pickOne(peers)):null;lb.side=Math.random()<.5?-1:1;lb.shoved=false;br.wx=null}
  const q=lb.tgt?posOf(lb.tgt):null;
  if(lb.st==="visit"&&q){const tx=q.x+PW/2+lb.side*72,d=Math.abs(cxOf(me)-tx)+Math.abs(me.y-q.y);
    if(d>40){goTo(b,tx,q.y+PH,{near:16});return}
    br.want=0;me.f=Math.sign(q.x-me.x)||me.f;
    if(!lb.greeted.has(lb.tgt)&&Math.random()<ps.chat){lb.greeted.add(lb.tgt);const o=others.get(lb.tgt);botSay(b,fmtL(pickOne(LINES.hi),o&&o.p?clean(o.p.n):""),200+Math.random()*700)}
    if(!lb.shoved&&Math.random()<lastDt*ps.troll*.35&&Math.abs(q.x-me.x)<80){lb.shoved=true;shoveQueued=true;if(Math.random()<.5)botSay(b,pickOne(LINES.troll),400)}
    if(me.onGround&&Math.random()<lastDt*ps.hop*.8)jumpQueued=true;return}
  if(lb.st==="follow"&&q){const dir=Math.sign(cxOf(me)-(q.x+PW/2))||1,tx=q.x+PW/2+dir*80;goTo(b,tx,q.y+PH,{near:28});if(Math.abs(cxOf(me)-tx)<30)me.f=-dir;return}
  if(lb.st==="hop"){br.want=0;if(me.onGround&&Math.random()<lastDt*3)jumpQueued=true;if(Math.random()<lastDt*.8)me.f=-me.f;return}
  if(lb.st==="idle"){br.want=0;if(Math.random()<lastDt*.5)me.f=-me.f;if(me.onGround&&Math.random()<lastDt*ps.hop*.25)jumpQueued=true;return}
  // wander: walk somewhere, linger, walk on
  if(!br.wx||br.wT<=0){br.wT=2+Math.random()*4;const L=plats().filter(p=>p.y<H+20&&p.w>60),p=pickOne(L);if(p){br.wx=pxOf(p)+20+Math.random()*(p.w-40);br.wy=p.y}else{br.wx=200+Math.random()*880;br.wy=680}}else br.wT-=lastDt;
  goTo(b,br.wx,br.wy,{near:30})}

// ---------- reacting to the world ----------
// getting hit
const _rcvMind=receive;receive=function(kind,from,d){_rcvMind(kind,from,d);if(!BOT)return;const b=BOTS.get(BOT);if(!b)return;
  if((kind==="stomp"||kind==="throw"||kind==="shove")&&Math.random()<.16*persona(b).chat)botSay(b,pickOne(LINES.hit),250+Math.random()*600)};
// someone typed in chat: maybe one bot answers
const _logMind=addLog;addLog=function(name,color,text){_logMind(name,color,text);if(BOT||!isHost||!BOTS.size||botNames().has(name))return;const t=String(text||"");
  let k=null,pr=0;if(/ㅎㅇ|안녕|하이|hi|hello/i.test(t)){k="hi";pr=.65}else if(/봇/.test(t)){k="bot";pr=.5}else if(/gg|ㅈㅈ/i.test(t)){k="gg";pr=.55}else if(/ㅋㅋ/.test(t)){k="lol";pr=.25}else if(/\?$/.test(t)){k="q";pr=.25}
  if(!k||Math.random()>pr)return;const L=[...BOTS.values()].sort((a,c)=>persona(c).chat-persona(a).chat+Math.random()-.5),b=L[0];if(!b)return;
  botSay(b,fmtL(pickOne(LINES[k]),k==="hi"?name:""),800+Math.random()*1600)};
// a new person walked in: a bot or two says hi
const seenPeople=new Set();
setInterval(()=>{if(!isHost||!BOTS.size)return;for(const [id,o] of others){if(isBot(id)||seenPeople.has(id)||!o.p||!o.p.n)continue;seenPeople.add(id);const n=clean(o.p.n);
  const L=[...BOTS.values()];for(const b of L)if(Math.random()<.45*persona(b).chat){botSay(b,fmtL(pickOne(LINES.hi),n),1000+Math.random()*2500);(b.greeted||(b.greeted=new Set())).add(id)}}},1000);
