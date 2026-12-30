"use strict";
// ---------- 🤖 bots: the host runs them as extra players ----------
// A bot is an entry in `others` (id starts with "~"), so everything that loops over players sees it.
// Every frame the host swaps the bot into `me`/`myPeer`/keys and runs the same player code a person runs
// (physics, mode checks, requests to the host), with inputs decided by a small brain per game.
// Other players get the bots' positions from a "bt" broadcast.
Object.assign(XOPT,{bl:1});G.opt=Object.assign({},XOPT,G.opt);
const BOT_NAMES=["봇 뭉치","봇 콩떡","봇 호떡","봇 감자","봇 두유","봇 깨비","봇 몽실","봇 쫀득","봇 꿀떡","봇 만두"];
const isBot=id=>typeof id==="string"&&id[0]==="~";
const BOTS=new Map();let botHostEntry=null,btSent=0,btBound=false;
const lvl=()=>clamp(G.opt.bl??1,0,2);

// ---------- roster (in G so a new host can bring them back) ----------
function hostAddBot(){if(!isHost)return;G.bots=G.bots||[];if(G.bots.length>=8){toast("봇은 8명까지");return}
  const used=new Set(G.bots.map(b=>b.n).concat(allPeers().filter(p=>!isBot(p)).map(p=>peerName(p))));const n=BOT_NAMES.find(x=>!used.has(x))||"봇 "+(G.bots.length+1);
  let k=1;while(G.bots.some(b=>b.id==="~b"+k))k++;
  G.bots.push({id:"~b"+k,n,c:COLORS[Math.floor(Math.random()*COLORS.length)],hat:1+Math.floor(Math.random()*(HATS.length-1)),eye:Math.floor(Math.random()*EYES.length)});
  pushPresence(true);uiDirty();panelKey=""}
function hostRemoveBot(id){if(!isHost||!G.bots)return;const i=id?G.bots.findIndex(b=>b.id===id):G.bots.length-1;if(i<0)return;
  const b=G.bots.splice(i,1)[0];BOTS.delete(b.id);others.delete(b.id);pushPresence(true);uiDirty();panelKey=""}
const _hostKick=hostKick;hostKick=function(p){if(isBot(p))return hostRemoveBot(p);_hostKick(p)};
const _hostGive=hostGive;hostGive=function(p){if(isBot(p)){toast("봇한테는 방장을 못 줘");return}_hostGive(p)};

// ---------- presence for a player object ----------
function presenceOf(m){return{n:m.name,c:m.color,hat:m.hat,eye:m.eye,x:Math.round(m.x),y:Math.round(m.y),vx:Math.round(m.vx||0),vy:Math.round(m.vy||0),
  og:m.onGround?1:0,f:m.f||1,s:m.s||"ok",h:m.heldBy||null,g:m.holding||null,e:m.emo||"",et:m.emoT||0,im:performance.now()<(m.immune||0)?1:0,z:m.z?Math.round(m.z):0,sh:performance.now()-(m.shoveT||-1e9)<240?1:0,fa:m.fa&&Date.now()-m.fa<1500?m.fa:0,ka:m.ka!=null?Math.round(m.ka*100)/100:0,kf:m.kf|0,t:Date.now(),...(m.shP&&m.shP.t===m.shoveT&&performance.now()-m.shoveT<240?{sa:Math.round(m.shP.a*100)/100,sr:m.shP.r}:{})}}

// ---------- running a bot's frame as if it were me ----------
const SWAP_LETS=()=>[jumpQueued,grabQueued,shoveQueued,lastReq,xtReq,camX,camY,charge,kickCd,tdJoy];
function setLets(a){[jumpQueued,grabQueued,shoveQueued,lastReq,xtReq,camX,camY,charge,kickCd,tdJoy]=a}
function withBot(b,fn){
  const sMe=Object.assign({},me),sPeer=myPeer,sKeys=Object.assign({},keys),sTdk=Object.assign({},tdK),sMouse=Object.assign({},mouse),sLets=SWAP_LETS(),sX=xtL,sInk=ink.mine;
  const selfO=others.get(b.id);others.delete(b.id);if(botHostEntry)others.set(sPeer,botHostEntry);
  for(const k in me)delete me[k];Object.assign(me,b.me);myPeer=b.id;Object.assign(keys,b.keys);tdK.up=b.tk.up;tdK.down=b.tk.down;mouse.has=false;
  setLets(b.lets);if(!(xtReq>=0&&xtReq<=performance.now()+1))xtReq=0;xtL=b.xt;ink.mine=b.ink||null;BOT=b.id;
  try{fn()}catch(e){if(!b.err){b.err=1;console.error("bot",e)}}
  BOT=null;b.me=Object.assign({},me);b.lets=SWAP_LETS();b.ink=ink.mine;b.keys=Object.assign({},keys);
  for(const k in me)delete me[k];Object.assign(me,sMe);myPeer=sPeer;Object.assign(keys,sKeys);Object.assign(tdK,sTdk);Object.assign(mouse,sMouse);setLets(sLets);xtL=sX;ink.mine=sInk;
  if(botHostEntry)others.delete(sPeer);if(selfO)others.set(b.id,selfO);
}
// side effects that only make sense for the real me are muted while a bot runs
for(const n of ["toast","sfx","blipOut","tutEvent","openChat","closeChat","popup","stars","uiDirty"]){const f=window[n];if(typeof f!=="function")continue;
  window[n]=function(){if(BOT)return;return f.apply(this,arguments)}}
const _pushPresenceB=pushPresence;pushPresence=function(f){if(BOT)return;_pushPresenceB(f)};
// hits aimed at bots (from me, from other bots or from people) and bot hits aimed at me
const HITS=["stomp","grab","throw","shove","bump"],botQ=[];
const _sendB=send;
send=function(topic,data){
  if(HITS.includes(topic)&&data&&isHost){const t=data.t;
    if(isBot(t)){botQ.push([t,topic,myPeer,data]);return}
    if(BOT&&t===hostPeer){botQ.push([t,topic,BOT,data]);return}}
  if(BOT&&topic==="ball")return; // the host's own copy is the ball
  return _sendB(topic,data)};
const _onHitB=onHit;
onHit=function(kind,m){const d=m.data||{};if(isBot(d.t)){if(isHost&&!m.sameTab)botQ.push([d.t,kind,String(m.peer),d]);return _onHitB(kind,m)}_onHitB(kind,m)};
function deliverHits(){while(botQ.length){const [t,kind,from,d]=botQ.shift();
  if(t===myPeer){if(kind==="bump"){if(typeof tdBumped==="function")tdBumped(d)}else receive(kind,from,d);hitFx(kind,t);continue}
  const b=BOTS.get(t);if(!b)continue;withBot(b,()=>{if(kind==="bump"){if(typeof tdBumped==="function")tdBumped(d)}else receive(kind,from,d)});if(kind!=="bump")hitFx(kind,t)}}

// ---------- host: run all bots ----------
function newBotState(r){const o=others.get(r.id);
  return{id:r.id,r:-1,me:{x:o?o.dx:300+Math.random()*600,y:o?o.dy:100,vx:0,vy:0,f:1,s:"ok",until:0,heldBy:null,holding:null,name:r.n,color:r.c,hat:r.hat,eye:r.eye,
    emo:"",emoT:0,onGround:false,mash:0,lastStomp:{}},keys:{left:false,right:false,jump:false},tk:{up:false,down:false},lets:[false,false,false,0,0,0,0,0,0,null],xt:{},br:{},ink:null}}
function syncBots(){
  const want=new Map((G.bots||[]).map(r=>[r.id,r]));
  for(const id of [...BOTS.keys()])if(!want.has(id)){BOTS.delete(id);others.delete(id)}
  for(const [id,r] of want){if(!BOTS.has(id))BOTS.set(id,newBotState(r));const b=BOTS.get(id);b.me.name=r.n;b.me.color=r.c}
  for(const id of [...others.keys()])if(isBot(id)&&!want.has(id))others.delete(id);
}
function botsFrame(dt,now){
  if(!isHost||!entered){BOTS.clear();return}
  syncBots();if(!BOTS.size)return;
  deliverHits(); // my throw/shove from this frame lands before the bot moves
  botHostEntry={p:presenceOf(me),dx:me.x,dy:me.y,buf:[],offs:[]};
  for(const b of BOTS.values()){
    if(b.r!==G.r){b.r=G.r;b.xt=Object.create(xtL);b.br={};
      withBot(b,()=>{onRound();me.z=me.vz=0;me.dashCd=me.shoveCd=0;const h=XT[G.m];if(h&&G.ph==="play"&&h.round)h.round()})}
    delete b.xt.ev;
    withBot(b,()=>botThink(b,dt,now));
    const o=others.get(b.id)||{buf:[],offs:[]};o.p=presenceOf(b.me);o.dx=b.me.x;o.dy=b.me.y;o.buf=[];o.bot=1;
    if(o.p.e&&o.p.et&&o.p.et!==o.lastEt)o.lastEt=o.p.et;others.set(b.id,o);
  }
  deliverHits();
  if(now-btSent>50&&room&&connected){btSent=now;const l=[];for(const b of BOTS.values())l.push([b.id,others.get(b.id).p]);_sendB("bt",{l})}
}
// other players: bots arrive by broadcast
function botsListen(){if(btBound||!room)return;btBound=true;
  room.on("bt",m=>{if(isHost||m.sameTab)return;const d=m.data||{},now=Date.now();
    for(const it of Array.isArray(d.l)?d.l:[]){const id=String(it[0]||""),pr=it[1];if(!isBot(id)||!pr||typeof pr.x!=="number")continue;
      let o=others.get(id);if(!o){o={p:pr,dx:pr.x,dy:pr.y,lastEt:pr.et,buf:[],offs:[]};others.set(id,o);uiDirty()}
      if(pr.e&&pr.et&&pr.et!==o.lastEt){o.lastEt=pr.et;addLog(clean(pr.n)||"봇",safeColor(pr.c),clean(pr.e,30))}
      addSample(o,pr);o.p=pr;o.seen=now;o.bot=1}});
  room.on("bump",m=>{const d=m.data||{};if(isHost&&!m.sameTab&&isBot(d.t))botQ.push([d.t,"bump",String(m.peer),d])});
}
function botsPrune(){if(isHost)return;const now=Date.now();for(const [id,o] of [...others])if(isBot(id)&&now-(o.seen||0)>2500){others.delete(id);uiDirty()}}
const _updateB=update;
update=function(dt,now){_updateB(dt,now);botsListen();botsPrune();botsFrame(dt,now)};

// ================= brains =================
const BL=()=>[{react:.34,err:.35,aim:.09},{react:.18,err:.15,aim:.05},{react:.08,err:.04,aim:.02}][lvl()];
const cxOf=m=>m.x+PW/2;
function press3(b,dir,jump){keys.left=dir<0;keys.right=dir>0;if(jump)jumpQueued=true}
function botThink(b,dt,now){
  const br=b.br;br.t=(br.t||0)+dt;
  keys.left=keys.right=false;me.bspd=1;
  if(tdOn()){tdBrain(b,dt,now);tdBotStep(dt,now);return}
  const h=XT[G.m],play=G.ph==="play";
  if(play&&h&&h.social){socialBrain(b,dt,now)}
  else if(!play||frozen())idleBrain(b,dt,now);
  else{const f=PB[G.m]||idleBrain;f(b,dt,now)}
  if(isOut(myPeer)&&play)idleBrain(b,dt,now);
  playerStep(dt,now);
  if(h&&G.ph==="play"&&h.tick)h.tick(dt,now);
  stuckCheck(b,dt);
}
function tdBotStep(dt,now){const h=XT[G.m],M=tdMap();
  tdMove(dt,now,M,h);jumpQueued=false;
  if(grabQueued){grabQueued=false;tdAct(now,h)}
  if(shoveQueued){shoveQueued=false;tdShove(now)}
  if(G.ph==="play"&&h.tick)h.tick(dt,now)}
function stuckCheck(b,dt){const br=b.br;if(!br.want){br.st=0;return}
  if(Math.abs(me.x-(br.lx??me.x))<1.5&&Math.abs(me.y-(br.ly??me.y))<1.5){br.st=(br.st||0)+dt;if(br.st>1.2){br.st=0;jumpQueued=true;br.wig=(Math.random()<.5?-1:1);br.wigT=.5}}else br.st=0;
  br.lx=me.x;br.ly=me.y}

// ---------- platform navigation (one-way platforms: you can jump up through them) ----------
const pxOf=p=>p.cx??p.x;
function plats(){return curMap().filter(p=>!p.broken)}
function platBelow(x,y,L){let best=null;for(const p of L||plats()){const px=pxOf(p);if(x>=px-4&&x<=px+p.w+4&&p.y>=y-6&&(!best||p.y<best.y))best=p}return best}
function jumpH(p){return(p&&p.spring?SPRING*SPRING:JUMP*JUMP)/(2*GRAV*gravMul())}
function canHop(p,q){const up=p.y-q.y,hg=Math.max(0,pxOf(q)-(pxOf(p)+p.w),pxOf(p)-(pxOf(q)+q.w)),jh=jumpH(p)-3;
  if(up>jh)return false;if(p.spring)return hg<=520;if(up>0)return hg<=Math.max(40,230-up*.55);return hg<=300+Math.min(-up,400)*.45}
function route(from,to,L){ // Dijkstra over platforms
  if(!from||!to)return null;if(from===to)return[from];const n=L.length,ix=new Map(L.map((p,i)=>[p,i]));if(!ix.has(from)||!ix.has(to))return null;
  const d=new Float64Array(n).fill(1e18),pv=new Int32Array(n).fill(-1),done=new Uint8Array(n);d[ix.get(from)]=0;
  for(let it=0;it<n;it++){let u=-1,best=1e18;for(let i=0;i<n;i++)if(!done[i]&&d[i]<best){best=d[i];u=i}if(u<0)break;done[u]=1;if(L[u]===to)break;
    const p=L[u];for(let v=0;v<n;v++){if(done[v])continue;const q=L[v];if(!canHop(p,q))continue;
      const c=Math.abs((pxOf(q)+q.w/2)-(pxOf(p)+p.w/2))+Math.abs(q.y-p.y)*1.4+60+(q.crumble?80:0)+(q.mv?60:0);if(d[u]+c<d[v]){d[v]=d[u]+c;pv[v]=u}}}
  let t=ix.get(to);if(d[t]>=1e18){ // can't get there: go to the reachable platform closest to it
    const gx=pxOf(to)+to.w/2;let bs=1e18;for(let i=0;i<n;i++)if(d[i]<1e18){const q=L[i],s=Math.abs(pxOf(q)+q.w/2-gx)+Math.abs(q.y-to.y)*1.5;if(s<bs){bs=s;t=i}}if(bs>=1e18)return null}const out=[];for(let i=t;i>=0;i=pv[i])out.unshift(L[i]);return out}
// walk/jump toward (tx,ty). ty = the target's feet height
function goTo(b,tx,ty,opt){opt=opt||{};const br=b.br,L=plats(),cx=cxOf(me),feet=me.y+PH;br.want=1;
  if(me.onGround&&me.plat)br.cur=me.plat;
  const cur=me.onGround?me.plat:br.cur;
  const goal=opt.plat||platBelow(tx,ty-2,L);
  if(!br.rt||br.rtT<=0||br.goal!==goal||br.from!==cur){br.rtT=.25;br.goal=goal;br.from=cur;br.path=cur&&goal?route(cur,goal,L):null}else br.rtT-=lastDt;
  let ax=tx,next=null;
  if(br.path&&br.path.length>2&&br.path[1].spring&&me.plat===br.path[1]){br.path=br.path.slice(1);br.cur=br.path[0]} // really bounced off it (a plain jump is fast too): aim past it
  if(br.path&&br.path.length>1){next=br.path[1];const nx=pxOf(next),m=Math.min(30,next.w/2-4);ax=clamp(tx,nx+m,nx+next.w-m);if(Math.abs(ax-cx)<8&&next.w>80)ax=nx+next.w/2}
  if(next&&cur&&me.onGround&&next.y-cur.y>8){const cxP=pxOf(cur),nx=pxOf(next);
    if(cx>cxP-PW/2-30&&cx<cxP+cur.w+PW/2+30&&nx<cxP+cur.w+PW&&nx+next.w>cxP-PW){ // the next platform is (partly) under this one: it can only be reached over an edge
      const eL=cxP-PW/2-26,eR=cxP+cur.w+PW/2+26,okL=eL>nx-PW/2&&eL<nx+next.w+PW/2,okR=eR>nx-PW/2&&eR<nx+next.w+PW/2;
      if(ax>=cxP-2&&ax<=cxP+cur.w+2){
        // pick an edge once and keep it; if a wall blocks that side (no movement for 0.4 s), try the other one
        if(!br.drop||br.dcur!==cur){br.dcur=cur;br.dside=okL&&okR?(Math.abs(cx-eL)<Math.abs(cx-eR)?-1:1):okL?-1:okR?1:(Math.abs(cx-eL)<Math.abs(cx-eR)?-1:1);br.dst=0}
        if(Math.abs(me.x-(br.dlx??-1e9))<1){br.dst+=lastDt;if(br.dst>.4){br.dside*=-1;br.dst=0}}else br.dst=0;br.dlx=me.x;
        ax=br.dside<0?eL:eR;br.drop=1}
      else{ax=ax<cxP?Math.min(ax,eL):Math.max(ax,eR);br.dside=ax<cxP?-1:1;br.dcur=cur;br.drop=1}}} // target is past the edge: walk all the way off, not just up to it
  else if(me.onGround)br.drop=0;
  if(next&&next.spring&&br.path[2]){const n2=br.path[2],d2=Math.sign(pxOf(n2)+n2.w/2-(pxOf(next)+next.w/2))||1;const mid=pxOf(next)+next.w/2;ax=Math.abs(cx-mid)<next.w/2+6&&feet>next.y-70&&me.vy>0?mid+d2*(next.w/2+40):mid+d2*(14)} // land on the spring first, lean toward the next step only when about to touch it
  if(br.wigT>0){br.wigT-=lastDt;press3(b,br.wig,false);return}
  let dir=Math.abs(ax-cx)<(opt.near??10)&&!br.drop?0:Math.sign(ax-cx);
  // no progress toward the goal for 3 s (stuck in a loop, jittering on a ledge): break out with a random hop
  const gd=Math.hypot(tx-cx,(ty-feet)*1.2);if(br.pgx==null||Math.hypot(tx-br.pgx,ty-br.pgy)>90){br.pgx=tx;br.pgy=ty;br.pg=null}if(br.pg==null||gd<br.pg-30){br.pg=gd;br.pgT=0;if(gd<br.pgBest-60||br.pgBest==null){br.pgBest=gd;br.pgN=0}}else{br.pgT=(br.pgT||0)+lastDt;if(br.pgT>1.6&&gd>60){br.pgT=0;br.pg=null;br.pgN=(br.pgN||0)+1;br.wd=-(br.wd||(Math.random()<.5?-1:1));br.wig=br.wd;br.wigT=Math.min(1.6,.5+.35*br.pgN);jumpQueued=br.pgN%2===0}}
  if(next&&me.onGround&&cur){
    const up=cur.y-next.y,cxP=pxOf(cur),nx=pxOf(next),gap=Math.max(nx-(cxP+cur.w),cxP-(nx+next.w)),gdir=nx>cxP?1:-1;
    if(gap>6){ // a gap to cross: run to the edge and jump there
      dir=gdir;const edge=gdir>0?cxP+cur.w-cx:cx-cxP;if(edge<(up>60?14:gap>230?-6:gap>150?8:22))jumpQueued=true}
    else if(up>8){const reach=up>140?60:120;if(Math.abs(ax-cx)<reach+Math.max(0,next.w/2-40)&&Math.random()>BL().err*lastDt*8)jumpQueued=true}
  }
  if(!next&&me.onGround&&cur&&opt.safe!==false&&dir){ // don't run off into a pit
    const ahead=cx+dir*(PW/2+14);if(!platBelow(ahead,feet-2,L)&&arena()&&arena().pit){const ok=L.some(q=>q!==cur&&canHop(cur,q)&&Math.sign(pxOf(q)+q.w/2-cx)===dir);if(!ok)dir=0}}
  if(!me.onGround&&next){const nx=pxOf(next);if(feet<next.y-4)dir=Math.abs(ax-cx)<6?0:Math.sign(ax-cx)}
  // just stepped off a ledge: keep going outward until clear of it, or air control steers right back onto it
  if(!me.onGround&&br.drop&&br.dcur&&feet<br.dcur.y+PH)dir=br.dside||dir;
  press3(b,dir,false)}
function fleeFrom(b,threats,opt){ // pick a spot far from the threats (sticky so we don't dither)
  const br=b.br,L=plats().filter(p=>!p.mv&&!p.crumble&&p.w>=90&&p.y<H+10);if(!L.length)return;
  const score=p=>{const x=pxOf(p)+p.w/2;let s=0;for(const t of threats){const d=Math.hypot(x-t.x,(p.y-t.y)*1.3);s+=Math.min(d,700)}return s+Math.random()*30};
  if(!br.fs||br.fsT<=0||!L.includes(br.fs)){let best=null,bs=-1;for(const p of L){const s=score(p);if(s>bs){bs=s;best=p}}br.fs=best;br.fsT=1.2+Math.random()}else br.fsT-=lastDt;
  const p=br.fs;const near=threats.reduce((a,t)=>Math.min(a,Math.hypot(t.x-cxOf(me),t.y-(me.y+PH))),1e9);
  let tx=pxOf(p)+p.w/2;if(near<160&&me.plat===p){const t=threats[0];tx=t.x<cxOf(me)?pxOf(p)+p.w-20:pxOf(p)+20}
  goTo(b,tx,p.y,Object.assign({plat:p},opt))}
function chase(b,id,opt){const q=posOf(id);if(!q)return idleBrain(b);goTo(b,q.x+PW/2,q.y+PH,opt);
  const dx=q.x-me.x,dy=q.y-me.y;return{dx,dy,d:Math.hypot(dx,dy)}}
function nearestOf(ids){let best=null,bd=1e9;for(const p of ids){if(p===myPeer)continue;const q=posOf(p);if(!q)continue;const d=Math.hypot(q.x-me.x,q.y-me.y);if(d<bd){bd=d;best=p}}return best}
const aliveIds=()=>allPeers().filter(p=>p!==myPeer&&!isOut(p));
function idleBrain(b,dt,now){const br=b.br;br.want=0;
  if(!br.wx||br.wT<=0){br.wT=2+Math.random()*4;const L=plats().filter(p=>p.y<H+20&&p.w>60);const p=L[Math.floor(Math.random()*L.length)];if(p){br.wx=pxOf(p)+20+Math.random()*(p.w-40);br.wy=p.y}else{br.wx=200+Math.random()*880;br.wy=680}}
  else br.wT-=lastDt;
  if(G.ph!=="play"&&Math.random()<lastDt*.04&&!isOut(myPeer))say(["ㅎㅇ","ㄱㄱ","심심해","한 판 더?","😆","나 잘함","🤖"][Math.floor(Math.random()*7)]);
  goTo(b,br.wx,br.wy,{near:30})}
function shoveIfClose(id,range){const q=posOf(id);if(!q)return;const dx=q.x-me.x;if(Math.abs(dx)<(range||64)&&Math.abs(q.y-me.y)<50){me.f=Math.sign(dx)||me.f;if(Math.random()<lastDt*(3+lvl()*3))shoveQueued=true}}
function stompIfClose(id){const q=posOf(id);if(!q)return;const dx=q.x-me.x;if(Math.abs(dx)<90&&Math.abs(q.y-me.y)<40&&me.onGround&&Math.random()<lastDt*(2+lvl()*3))jumpQueued=true}

// ---------- per mode (platformer) ----------
const PB={};
PB.lobby=idleBrain;
// a person looks for the next step after every landing; without that beat a bot climbs in 15 s, twice as fast as the kids (20–50 s)
const RACE_LOOK=[.3,.5];
PB.race=b=>{const fin=MAPS.race.find(p=>p.finish);if(!fin)return idleBrain(b);const br=b.br;riBot(b);
  if(me.onGround&&me.plat!==br.lkP){br.lkP=me.plat;br.lk=(RACE_LOOK[0]+Math.random()*RACE_LOOK[1])*(me.plat&&(me.plat.crumble||me.plat.cv||me.plat.bl!==undefined)?0:1)}
  // a blinking step: wait for it to come back instead of jumping at one about to go (unless the one underfoot is going too)
  {const nx=me.onGround&&br.path&&br.path[0]===me.plat&&br.path[1],left=p=>BLINK.on-(rcT()+p.bl)%BLINK.per;if(nx&&nx.bl!==undefined&&left(nx)<.95&&!me.plat.crumble&&!(me.plat.bl!==undefined&&left(me.plat)<.6)){press3(b,0,false);return}}
  if(br.lk>0&&me.onGround){br.lk-=lastDt;press3(b,0,false);return}
  goTo(b,pxOf(fin)+fin.w/2,fin.y,{plat:fin})};
PB.bomb=b=>{const bm=G.bomb;if(!bm||!bm.hd)return idleBrain(b);
  if(bm.hd===myPeer){const t=nearestOf(aliveIds());if(t)chase(b,t,{near:0})}
  else{const q=posOf(bm.hd);if(q)fleeFrom(b,[{x:q.x+PW/2,y:q.y+PH}])}};
PB.crown=b=>{const c=G.crown;if(!c)return idleBrain(b);
  if(!c.hd)goTo(b,c.x,c.y+30,{near:4});
  else if(c.hd===myPeer){const ts=aliveIds().map(posOf).filter(Boolean).map(q=>({x:q.x+PW/2,y:q.y+PH}));fleeFrom(b,ts)}
  else{chase(b,c.hd);stompIfClose(c.hd)}};
PB.sumo=b=>{const isl=MAPS.island[0],t=nearestOf(aliveIds());const cx=cxOf(me);
  if(cx<isl.x+70||cx>isl.x+isl.w-70){press3(b,Math.sign(isl.x+isl.w/2-cx),false);return}
  if(!t)return idleBrain(b);const r=chase(b,t,{near:0});shoveIfClose(t,70);
  if(r&&r.d<120&&lvl()>0&&Math.random()<lastDt*.8)jumpQueued=true};
PB.dodge=b=>{const e=Date.now()-G.st,cx=cxOf(me),top=me.y,bot=me.y+PH;let best=cx,bs=1e9;
  const P=poops(),near=[];for(const p of P){if(p.t>e+1200)break;if(p.t<e-4000)continue;near.push(p)}
  for(const off of [0,-50,50,-110,110,-180,180,-280,280,-400,400]){const x=clamp(cx+off,30,worldW()-30);let s=Math.abs(off)/500;
    for(const p of near)for(let k=0;k<=10;k++){const tt=e+k*110,q=poopPos(p,tt);if(tt<p.t)continue;if(q.y+p.r>top&&q.y-p.r<bot){const reach=Math.abs(off)/400>k*.11?.6:1;s+=Math.exp(-Math.abs(q.x-x)/(p.r+22))*(1.6-k*.1)*reach}}
    if(s<bs){bs=s;best=x}}
  b.br.want=0;const dir=Math.abs(best-cx)<8?0:Math.sign(best-cx);press3(b,dir,false)};
PB.tag=b=>{const t=G.tg;if(!t||!t.it)return idleBrain(b);
  if(t.it===myPeer){const n=nearestOf(aliveIds());if(n)chase(b,n,{near:0})}
  else{const q=posOf(t.it);if(q)fleeFrom(b,[{x:q.x+PW/2,y:q.y+PH}])}};
PB.tail=b=>{const s=G.tl;if(!s)return idleBrain(b);
  if(s.h[myPeer]){const ts=aliveIds().filter(p=>!s.h[p]).map(posOf).filter(Boolean).map(q=>({x:q.x+PW/2,y:q.y+PH}));if(ts.length)fleeFrom(b,ts);else idleBrain(b)}
  else{const t=nearestOf(Object.keys(s.h).filter(p=>Date.now()>=(s.cd[p]||0)));if(t)chase(b,t,{near:0});else idleBrain(b)}};
PB.hex=b=>{const br=b.br,L=hexArena.plats.filter(p=>p.tile!==undefined&&!p.broken),bk=(G.hx&&G.hx.b)||{};const cx=cxOf(me);
  const cur=me.onGround?me.plat:null;
  if(!br.ht||br.ht.broken||bk[br.ht.tile]||br.ht===cur||br.htT<=0){let best=null,bs=1e9;
    for(const p of L){if(bk[p.tile]||p===cur)continue;const d=Math.abs(pxOf(p)+p.w/2-cx)+Math.max(0,p.y-(me.y+PH))*.4+Math.max(0,(me.y+PH)-p.y)*1.5+(cur&&!canHop(cur,p)?900:0);if(d<bs){bs=d;best=p}}
    br.ht=best;br.htT=1.5}else br.htT-=lastDt;
  if(br.ht)goTo(b,pxOf(br.ht)+br.ht.w/2,br.ht.y,{plat:br.ht,safe:false});else idleBrain(b)};
PB.rope=b=>{const t=(Date.now()-G.st)/1000,cx=cxOf(me);b.br.want=0;
  press3(b,Math.abs(640-cx)>140?Math.sign(640-cx):0,false);
  for(let k=0;k<26;k++){const tt=t+k*.02,st=ropeNow(tt);if(!st.cur)continue;if(Math.abs(st.x-cx)<PW/2+16){if(!st.cur.hi&&k*.02<.3+BL().react*.4&&k*.02>.03&&me.onGround)jumpQueued=true;break}}};
PB.meteor=b=>{const br=b.br,plan=metPlan(),t=(Date.now()-G.st)/1000,P=metArena.plats;
  const danger=p=>{let s=0;for(const x of plan.brk)if(P[x.i]===p&&x.t<t+3)s+=1000;for(const m of plan.mets){if(m.t<t||m.t>t+1.6)continue;if(m.x>p.x-60&&m.x<p.x+p.w+60)s+=200}return s};
  if(!br.mp||br.mpT<=0||br.mp.broken||br.mp.warn){let best=null,bs=1e9;for(const p of P){if(p.broken||p.warn)continue;const s=danger(p)+Math.hypot(p.x+p.w/2-cxOf(me),p.y-(me.y+PH))*.3;if(s<bs){bs=s;best=p}}br.mp=best;br.mpT=.4}else br.mpT-=lastDt;
  if(!br.mp)return idleBrain(b);let tx=br.mp.x+br.mp.w/2;for(const m of plan.mets){if(m.t<t||m.t>t+1.3)continue;if(Math.abs(m.x-tx)<90)tx=m.x<tx?Math.min(br.mp.x+br.mp.w-24,m.x+110):Math.max(br.mp.x+24,m.x-110)}
  goTo(b,tx,br.mp.y,{plat:br.mp,near:12})};
PB.ox=b=>{const o=G.ox,br=b.br;if(!o)return idleBrain(b);
  if(o.ph==="ask"){const key=o.k;if(br.oq!==key){br.oq=key;const ans=OXQ[o.ord[o.k]][1]===1,ok=Math.random()<[.62,.76,.9][lvl()];br.side=ok?ans:!ans;br.ox=(br.side?W/4:W*.75)+(Math.random()-.5)*260;br.oT=1+Math.random()*3}
    if(br.oT>0){br.oT-=lastDt;b.br.want=0;return}goTo(b,br.ox,680,{near:20})}
  else{b.br.want=0}};
PB.soccer=b=>{const t=G.tm[myPeer]|0,goalX=t===0?W:0,dir=t===0?1:-1,cx=cxOf(me),bx=ball.x,by=ball.y;b.br.want=1;
  const mates=allPeers().filter(p=>p!==myPeer&&(G.tm[p]|0)===t),closer=mates.some(p=>{const q=posOf(p);return q&&Math.abs(q.x+PW/2-bx)<Math.abs(cx-bx)-60});
  if(closer&&lvl()>0){const home=t===0?220:W-220;press3(b,Math.abs(home-cx)<20?0:Math.sign(home-cx),false);if(Math.abs(bx-cx)<90&&by<560&&me.onGround)jumpQueued=true;return}
  const behind=bx-dir*44,onSide=(cx-bx)*dir<0;
  let tx=onSide?bx-dir*6:behind-dir*30;
  if(!onSide&&Math.abs(cx-bx)<70&&me.onGround&&by>600)jumpQueued=true; // hop over to get behind it
  press3(b,Math.abs(tx-cx)<6?0:Math.sign(tx-cx),false);
  if(Math.abs(bx-cx)<70&&by<me.y+10&&by>me.y-120&&me.onGround&&ball.vy>-100)jumpQueued=true;
  if(onSide&&Math.abs(bx-cx)<60&&Math.abs(by-(me.y+PH/2))<60){me.f=dir;if(Math.random()<lastDt*(2+lvl()*2))grabQueued=true}};
PB.hoops=b=>{const t=G.tm[myPeer]|0,hp=HOOPS[t===0?1:0],cx=cxOf(me);b.br.want=1;
  if(G.bk===myPeer){const spot=hp.rx+(hp.rx<W/2?1:-1)*(lvl()===2&&Math.random()<.5?470:300);
    if(Math.abs(spot-cx)>40){press3(b,Math.sign(spot-cx),false);return}
    if(!b.br.aim){b.br.aim=.3+Math.random()*.5}b.br.aim-=lastDt;if(b.br.aim>0||me.s!=="ok")return;b.br.aim=0;
    const sx=cx+(hp.rx>cx?1:-1)*20,sy=me.y+10,tx=hp.rx,ty=hp.ry-6,T=.85+Math.abs(tx-sx)/1400,e=BL().aim;
    let vx=(tx-sx)/T,vy=(ty-sy)/T-.5*1500*T;vx*=1+(Math.random()-.5)*2*e;vy*=1+(Math.random()-.5)*2*e;
    toHost("shoot",{x:Math.round(sx),y:Math.round(sy),vx:Math.round(vx),vy:Math.round(vy)});return}
  if(G.bk&&(G.tm[G.bk]|0)!==t){chase(b,G.bk,{near:0});stompIfClose(G.bk);return}
  if(G.bk){const spot=hp.rx+(hp.rx<W/2?1:-1)*380;press3(b,Math.abs(spot-cx)<30?0:Math.sign(spot-cx),false);return}
  goTo(b,ball.x,Math.min(680,ball.y+BR+4),{near:4});
  if(Math.abs(ball.x-cx)<60&&ball.y<me.y&&ball.y>me.y-150&&me.onGround)jumpQueued=true;
  const ccx=clamp(ball.x,me.x,me.x+PW),ccy=clamp(ball.y,me.y,me.y+PH);if((ball.x-ccx)**2+(ball.y-ccy)**2<(BR+38)**2&&Date.now()>=(G.bcd||0)&&!G.bk&&G.gl<0)toHost("bpick",{})};
PB.gems=b=>{const t=G.tm[myPeer]|0,L=xtL.gems||[],cx=cxOf(me),vdir=t===0?-1:1;
  const mine=g=>t===0?g.x<VAULT[0]:g.x>VAULT[1];let best=null,bs=1e9;
  for(const g of L){if(mine(g))continue;const s=Math.abs(g.x-cx)+Math.abs(g.y-(me.y+PH/2))*1.5+(t===0?g.x:W-g.x)*.3;if(s<bs){bs=s;best=g}}
  if(!best)return idleBrain(b);
  const onSide=(cx-best.x)*vdir<0; // I'm on the far side: walking toward the vault pushes it
  if(onSide&&Math.abs(best.y-(me.y+PH/2))<70){press3(b,vdir,false);b.br.want=1;if(Math.abs(best.x-cx)<40&&best.y<me.y-10&&me.onGround)jumpQueued=true;return}
  goTo(b,best.x-vdir*60,best.y+GR+4,{near:6});if(!onSide&&Math.abs(best.x-cx)<70&&me.onGround&&Math.abs(best.y-(me.y+PH/2))<60)jumpQueued=true};
PB.race2=b=>{const a=arena();if(!a)return idleBrain(b);const fin=a.plats[a.plats.length-1];
  goTo(b,a.fin+60,680,{plat:fin,safe:true});hazardGuard(a)};
function hazardGuard(a){ // look ~0.7s ahead along a few options and take the first that doesn't get hit
  const t0=hzTime(),near=a.hz.filter(h=>Math.abs((h.x??h.px)-me.x)<520);if(!near.length)return;
  const hitAt=(x,y,t)=>{for(const h of near){const q=hzPos(h,t);
      if(h.k==="spike"){if(x+PW-6>h.x&&x+6<h.x+h.w&&y+PH>h.y+6)return true}
      else if(h.k==="saw"){const cx=clamp(q.x,x+4,x+PW-4),cy=clamp(q.y,y+4,y+PH);if((q.x-cx)**2+(q.y-cy)**2<(h.r+6)**2)return true}
      else if(h.k==="laser"){if(q.on&&x+PW-6>h.x-9&&x+6<h.x+9)return true}
      else if(h.k==="ham"){const cx=clamp(q.x,x+4,x+PW-4),cy=clamp(q.y,y+4,y+PH);if((q.x-cx)**2+(q.y-cy)**2<(h.r+8)**2)return true}}return false};
  const LP=plats(),dir=keys.right?1:keys.left?-1:0,under=platBelow(cxOf(me),me.y+PH-2,LP),gy=under?under.y-PH:null;
  const sim=(vx,jt)=>{let x=me.x,y=me.y,vy=me.vy,og=me.onGround;
    for(let k=1;k<=22;k++){const dt=.05,tt=k*dt;if(og&&jt!==null&&jt<tt&&jt>=tt-dt-1e-6){vy=-JUMP;og=false}x+=vx*dt;if(og){const q=platBelow(x+PW/2,y+PH-2,LP);if(q&&q.cv)x+=q.cv*dt}
      if(!og){const pf=y+PH;vy+=GRAV*dt;y+=vy*dt;const land=vy>0?LP.find(q=>{const qx=pxOf(q);return x+PW/2>=qx-4&&x+PW/2<=qx+q.w+4&&q.y>=pf-2&&q.y<=y+PH}):null;if(land){y=land.y-PH;vy=0;og=true;if(hitAt(x,y,t0+tt))return tt;return 99}if(y>H+40)return tt}else if(!platBelow(x+PW/2,y+PH-4,LP)||platBelow(x+PW/2,y+PH-4,LP).y>y+PH+6){og=false}if(hitAt(x,y,t0+tt))return tt;if(jt===null&&tt>=.7)return 99}return 99};
  const want=jumpQueued,v=dir*SPEED;
  const opts=me.onGround?[[v,want?0:null],...[1,.75,.55,.4].flatMap(k=>[0,.1,.2,.3].map(j=>[v*k,j])),[v*.5,null],[0,null],[-SPEED*(dir||1),null]]:[[v,null],[v*.6,null],[0,null],[-SPEED*(dir||1),null]];
  let best=null,bt=-1;for(const o of opts){if(o[1]!==null&&o[1]>0&&!me.onGround)continue;const r=sim(o[0],o[1]);if(r>=99){best=o;break}if(r>bt){bt=r;best=o}}
  const [vx,j]=best;keys.right=vx>0;keys.left=vx<0;me.bspd=Math.abs(vx)/SPEED||1;jumpQueued=j===0}

// ---------- top-down ----------
function tdGrid(M){if(M.grid)return M.grid;const C=32,cw=Math.ceil(M.w/C),ch=Math.ceil(M.h/C),g=new Uint8Array(cw*ch);
  for(let j=0;j<ch;j++)for(let i=0;i<cw;i++)g[j*cw+i]=tdFree(M,i*C+C/2,j*C+C/2,FR+5)?1:0;M.grid={C,cw,ch,g};return M.grid}
function tdPath(M,ax,ay,bx,by){const G2=tdGrid(M),{C,cw,ch,g}=G2;const ci=(x,y)=>[clamp(Math.floor(x/C),0,cw-1),clamp(Math.floor(y/C),0,ch-1)];
  const near=(i,j)=>{if(g[j*cw+i])return[i,j];for(let r=1;r<6;r++)for(let dj=-r;dj<=r;dj++)for(let di=-r;di<=r;di++){const x=i+di,y=j+dj;if(x>=0&&y>=0&&x<cw&&y<ch&&g[y*cw+x])return[x,y]}return[i,j]};
  const [si,sj]=near(...ci(ax,ay)),[ti,tj]=near(...ci(bx,by)),S=sj*cw+si,T=tj*cw+ti;if(S===T)return[[bx,by]];
  const gs=new Float32Array(cw*ch).fill(1e9),pv=new Int32Array(cw*ch).fill(-1),open=[S];gs[S]=0;const hf=k=>Math.hypot(k%cw-ti,(k/cw|0)-tj);const inO=new Uint8Array(cw*ch);inO[S]=1;let it=0;
  while(open.length&&it++<6000){let bi=0,bf=1e9;for(let k=0;k<open.length;k++){const f=gs[open[k]]+hf(open[k]);if(f<bf){bf=f;bi=k}}const u=open[bi];open[bi]=open[open.length-1];open.pop();inO[u]=0;if(u===T)break;
    const ui=u%cw,uj=u/cw|0;for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const x=ui+di,y=uj+dj;if(x<0||y<0||x>=cw||y>=ch||!g[y*cw+x])continue;if(di&&dj&&(!g[uj*cw+x]||!g[y*cw+ui]))continue;
      const v=y*cw+x,c=gs[u]+(di&&dj?1.414:1);if(c<gs[v]){gs[v]=c;pv[v]=u;if(!inO[v]){inO[v]=1;open.push(v)}}}}
  if(pv[T]<0)return null;const out=[];for(let k=T;k!==S&&k>=0;k=pv[k])out.unshift([(k%cw)*C+C/2,(k/cw|0)*C+C/2]);out[out.length-1]=[bx,by];return out}
function losClear(M,ax,ay,bx,by){const dx=bx-ax,dy=by-ay;for(const w of M.walls){if(w.low)continue;
  const ix=1/(dx||1e-9),iy=1/(dy||1e-9),t1=(w.x-ax)*ix,t2=(w.x+w.w-ax)*ix,t3=(w.y-ay)*iy,t4=(w.y+w.h-ay)*iy,tn=Math.max(Math.min(t1,t2),Math.min(t3,t4)),tf=Math.min(Math.max(t1,t2),Math.max(t3,t4));
  if(tf>=0&&tn<=tf&&tn<=1&&tf>=0&&tn>=0)return false}return true}
function tdSteer(b,tx,ty,opt){opt=opt||{};const M=tdMap(),br=b.br,f=feet(me.x,me.y);
  if(!M.walls.length&&!M.rocks.length){const dx=tx-f.x,dy=ty-f.y,l=Math.hypot(dx,dy);tdJoy=l<(opt.near||8)?{x:0,y:0}:{x:dx/l,y:dy/l};return l}
  if(!br.tp||br.tpT<=0||Math.hypot(tx-(br.tgx||0),ty-(br.tgy||0))>64){br.tp=tdPath(M,f.x,f.y,tx,ty);
    // no path (target sits in/against a wall): aim for the nearest open spot by it instead of freezing
    if(!br.tp||!br.tp.length){const q=tdNear(M,tx,ty);if(q){const g=feet(q.x,q.y);br.tp=tdPath(M,f.x,f.y,g.x,g.y)}}
    br.tpT=.5;br.tgx=tx;br.tgy=ty}else br.tpT-=lastDt;
  const P=br.tp;if(!P||!P.length){const dx=tx-f.x,dy=ty-f.y,l=Math.hypot(dx,dy);tdJoy=l<(opt.near||8)?{x:0,y:0}:{x:dx/l,y:dy/l};br.nop=(br.nop||0)+1;return l}br.nop=0;
  while(P.length>1&&Math.hypot(P[0][0]-f.x,P[0][1]-f.y)<20)P.shift();
  if(P.length>2&&losClear(M,f.x,f.y,P[1][0],P[1][1]))P.shift();
  const [wx,wy]=P[0],dx=wx-f.x,dy=wy-f.y,l=Math.hypot(dx,dy),rest=Math.hypot(tx-f.x,ty-f.y);
  tdJoy=rest<(opt.near||8)?{x:0,y:0}:{x:dx/(l||1),y:dy/(l||1)};
  // progress watch: not getting closer for 1.5s → flag it so wander/patrol can pick another spot
  {const t=performance.now();if(!br.pr||Math.hypot(tx-br.pr.x,ty-br.pr.y)>64||rest<br.pr.r-24){br.pr={x:tx,y:ty,r:rest,t};br.blk=0}else if(t-br.pr.t>1500&&rest>(opt.near||8)+20){br.blk=1;br.pr=null}}
  if(br.stk===undefined)br.stk=0;if(Math.hypot(me.vx,me.vy)<30&&rest>30){br.stk+=lastDt;if(br.stk>.8){br.stk=0;br.tp=null;tdJoy={x:Math.random()*2-1,y:Math.random()*2-1}}}else br.stk=0;
  return rest}
const fOf=id=>{const q=posOf(id);return q?feet(q.x,q.y):null};
function tdBrain(b,dt,now){const br=b.br;tdJoy={x:0,y:0};if(G.ph!=="play"||frozen()){if(G.ph!=="play")return;return}
  const f=TB[G.m];if(f&&!isOut(myPeer))f(b,dt,now);else if(isOut(myPeer)){if(!br.gx||Math.random()<dt*.3){const M=tdMap();br.gx=Math.random()*M.w;br.gy=Math.random()*M.h}tdSteer(b,br.gx,br.gy,{near:30})}}
const TB={};
TB.paint=b=>{const s=G.pn,br=b.br;if(!s)return;const f=feet(me.x,me.y),mine=pnCh(myPeer),e=(Date.now()-G.st)/1000;
  for(const bm of pnBombs()){if(e<bm.t||e>bm.t+11||s.bt.includes(bm.k))continue;if(Math.hypot(bm.x-f.x,bm.y-f.y)<420){tdSteer(b,bm.x,bm.y);if(Math.random()<lastDt*2)grabQueued=true;return}}
  if(!br.pt||br.ptT<=0||s.s[br.pt]===mine){br.ptT=.6;let best=-1,bs=-1e9;const c0=Math.floor(f.x/PT),r0=Math.floor((f.y-PY)/PT);
    for(let r=Math.max(0,r0-6);r<Math.min(PR2,r0+7);r++)for(let c=Math.max(0,c0-6);c<Math.min(PC,c0+7);c++){const i=r*PC+c,ch=s.s[i];if(ch===mine)continue;
      const d=Math.hypot(c-c0,r-r0),dirB=br.pd?((c-c0)*br.pd.x+(r-r0)*br.pd.y)/(d||1):0;const sc=(ch==="."?1:1.4)-d*.18+dirB*.25+Math.random()*.2;if(sc>bs){bs=sc;best=i}}
    if(best<0)best=Math.floor(Math.random()*PC*PR2);br.pt=best}else br.ptT-=lastDt;
  const tx=(br.pt%PC)*PT+PT/2,ty=PY+(br.pt/PC|0)*PT+PT/2;br.pd={x:Math.sign(tx-f.x),y:Math.sign(ty-f.y)};tdSteer(b,tx,ty,{near:4});
  for(const p of aliveIds()){const g=fOf(p);if(g&&Math.hypot(g.x-f.x,g.y-f.y)<70&&Math.random()<lastDt*(.6+lvl()))shoveQueued=true}};
TB.bumper=b=>{const f=feet(me.x,me.y),r=bumpR(),dc=Math.hypot(f.x-BC.x,f.y-BC.y);
  if(dc>r-70){tdSteer(b,BC.x,BC.y);if(dc>r-30&&Math.random()<lastDt*3)grabQueued=true;return}
  const t=nearestOf(aliveIds());if(!t){tdSteer(b,BC.x,BC.y,{near:30});return}const g=fOf(t);
  // come at them from the centre side so the hit sends them outward
  const ox=g.x-BC.x,oy=g.y-BC.y,ol=Math.hypot(ox,oy)||1,ax=g.x-ox/ol*60,ay=g.y-oy/ol*60,d=Math.hypot(g.x-f.x,g.y-f.y);
  const lined=((g.x-f.x)*ox+(g.y-f.y)*oy)/(ol*(d||1))>.3;
  if(d<190&&lined){tdSteer(b,g.x,g.y);me.dir={x:(g.x-f.x)/d,y:(g.y-f.y)/d};if(d<150&&Math.random()<lastDt*(.5+lvl()*.6))grabQueued=true}else tdSteer(b,ax,ay);
  if(lvl()>0){const o=others.get(t)||{p:{}};const vx=+o.p.vx||0,vy=+o.p.vy||0,app=-(vx*(g.x-f.x)+vy*(g.y-f.y))/(d||1);if(app>500&&d<130&&Math.random()<lastDt*6)jumpQueued=true}};
// hiding spots: bots claim one so two bots don't head for the same cabinet
function freeSpots(b,M){const s=spotSt(),occ=s&&s.occ?Object.keys(s.occ).map(Number):[],claimed=[...BOTS.values()].filter(x=>x!==b&&x.br.spk!==undefined).map(x=>x.br.spk);
  return(M.spots||[]).filter(sp=>!occ.includes(sp.k)&&!claimed.includes(sp.k))}
function goHide(b,sp){const f=feet(me.x,me.y);b.br.spk=sp.k;tdSteer(b,sp.x,sp.y,{near:6});if(Math.hypot(f.x-sp.ix,f.y-sp.iy)<sp.r-8&&Math.random()<lastDt*6)grabQueued=true}
// walk up to a spot and open it — then stay put a moment so the (reaction-delayed) press actually lands here
function searchAt(b,sp){const f=feet(me.x,me.y),br=b.br,now=Date.now();if(br.arrK!==sp.k){br.arrK=sp.k;br.arr=0}
  if(Math.hypot(f.x-sp.ix,f.y-sp.iy)<sp.r-10){if(!br.arr)br.arr=now;tdJoy={x:0,y:0};if(now-(br.grT||0)>260){grabQueued=true;br.grT=now}
    if(now-br.arr>750){(br.seen||(br.seen={}))[sp.k]=now;br.arrK=-1;return true}return false}
  br.arr=0;tdSteer(b,sp.x,sp.y,{near:6});return false}
function spotNear(M,pt,maxd){let best=null,bd=maxd||1e9;for(const sp of M.spots||[]){const d=Math.hypot(sp.ix-pt.x,sp.iy-pt.y);if(d<bd){bd=d;best=sp}}return best}
TB.zombie=b=>{const br=b.br,f=feet(me.x,me.y),M=tdMap(),ps=allPeers();
  if(isZ(myPeer)){const hu=ps.filter(p=>!isZ(p)&&!isHid(p));let best=null,bd=1e9;for(const p of hu){const g=fOf(p);if(!g)continue;const d=Math.hypot(g.x-f.x,g.y-f.y);if(d<bd){bd=d;best=g}}
    if(best&&bd<300)br.lastH={x:best.x,y:best.y,t:Date.now()};
    // someone vanished near here: check the bin they probably jumped into
    if(br.lastH&&Date.now()-br.lastH.t<6000&&(!best||bd>300)){const sp=spotNear(M,br.lastH,170);if(sp&&Date.now()-((br.seen||{})[sp.k]||0)>3000){if(searchAt(b,sp))br.lastH=null;return}}
    if(!best){const sp=(M.spots||[]).filter(q=>Date.now()-((br.seen||{})[q.k]||0)>6000).sort((x,y)=>Math.hypot(x.ix-f.x,x.iy-f.y)-Math.hypot(y.ix-f.x,y.iy-f.y))[0];if(sp)searchAt(b,sp);return}
    tdSteer(b,best.x,best.y,{near:0});if(bd<150&&losClear(M,f.x,f.y,best.x,best.y)){me.dir={x:(best.x-f.x)/bd,y:(best.y-f.y)/bd};if(Math.random()<lastDt*(1+lvl()))grabQueued=true}return}
  if(isHid(myPeer)){br.spk=undefined;return} // sit tight until thrown out
  const zs=ps.filter(p=>isZ(p)).map(fOf).filter(Boolean);let nd=1e9,nz=null;for(const z of zs){const d=Math.hypot(z.x-f.x,z.y-f.y);if(d<nd){nd=d;nz=z}}
  if(nd<300&&lvl()>0){const sp=freeSpots(b,M).filter(q=>Math.hypot(q.ix-f.x,q.iy-f.y)<150&&Math.hypot(q.ix-nz.x,q.iy-nz.y)>Math.hypot(q.ix-f.x,q.iy-f.y)+60)[0];
    if(sp&&Date.now()>((G.zb.hcd||{})[myPeer]||0)){goHide(b,sp);return}}
  br.spk=undefined;
  if(nd<480){if(!br.fl||br.flT<=0){br.flT=.7;let best=null,bs=-1e9;for(let k=0;k<16;k++){const a=k/16*Math.PI*2,rr=180+Math.random()*160,x=f.x+Math.cos(a)*rr,y=f.y+Math.sin(a)*rr;
        if(!tdFree(M,x,y,FR+6))continue;let s=0;for(const z of zs){const d=Math.hypot(z.x-x,z.y-y);s+=Math.min(d,700)-(d<200?400:0)}s-=Math.abs(x-M.w/2)*.05+Math.abs(y-M.h/2)*.05;if(s>bs){bs=s;best=[x,y]}}
      br.fl=best}else br.flT-=lastDt;if(br.fl)tdSteer(b,br.fl[0],br.fl[1]);if(nd<120&&Math.random()<lastDt*(2+lvl()*2)&&!nearSpot(M,f)){me.dir=me.dir||{x:1,y:0};grabQueued=true}}
  else{if(!br.wp||Math.random()<lastDt*.2){const sp=tdSpawn(M);br.wp=feet(sp.x,sp.y)}tdSteer(b,br.wp.x,br.wp.y,{near:30})}};
TB.hide=b=>{const s=G.hd,br=b.br,M=tdMap(),f=feet(me.x,me.y);if(!s)return;const now=Date.now();
  if(s.sk.includes(myPeer)){if(now<s.he)return;
    br.seen=br.seen||{};
    // someone in sight: chase and tag
    let tgt=null,bd=1e9;for(const p of allPeers()){if(s.sk.includes(p)||isOut(p)||isHid(p))continue;const g=fOf(p);if(!g)continue;const d=Math.hypot(g.x-f.x,g.y-f.y);
      if(d<240&&losClear(M,f.x,f.y-14,g.x,g.y-14)&&d<bd){bd=d;tgt=g}}
    if(tgt){br.dbg="chase";br.lost={x:tgt.x,y:tgt.y,t:now};br.go=null;tdSteer(b,tgt.x,tgt.y,{near:0});if(bd<120&&Math.random()<lastDt*2&&!nearSpot(M,f)){me.dir={x:(tgt.x-f.x)/bd,y:(tgt.y-f.y)/bd};grabQueued=true}return}
    // a ping just went off: note roughly where each hider is (with some error) — then go open the spots around there
    const pg=hidePinging(s);if(pg&&!br.pgOn&&lvl()>0){const err=[220,140,80][lvl()];br.pings=[];for(const p of allPeers()){if(s.sk.includes(p)||isOut(p))continue;const g=fOf(p);if(g)br.pings.push({x:g.x+(Math.random()-.5)*err,y:g.y+(Math.random()-.5)*err,t:now})}}br.pgOn=pg;
    const mates=s.sk.filter(p=>p!==myPeer).map(p=>{const bb=BOTS.get(p);return bb&&bb.br.go?bb.br.go.k:-1});
    const fresh=(sp,since)=>(br.seen[sp.k]||0)<since&&!mates.includes(sp.k);
    const nearest=(L,from)=>L.sort((x,y)=>Math.hypot(x.ix-from.x,x.iy-from.y)-Math.hypot(y.ix-from.x,y.iy-from.y))[0];
    // keep going to the spot I picked, unless it's taking far too long (can't reach it → give up on it for a while)
    if(br.go&&(now-br.goT>7000||(br.seen[br.go.k]||0)>br.goT)){if(now-br.goT>7000)br.seen[br.go.k]=now;br.go=null}
    if(!br.go){let pick=null;const sps=M.spots||[];
      if(br.lost&&now-br.lost.t<9000){const L=sps.filter(q=>Math.hypot(q.ix-br.lost.x,q.iy-br.lost.y)<230&&fresh(q,br.lost.t));pick=nearest(L,br.lost);if(!pick)br.lost=null}
      if(!pick&&br.pings&&br.pings.length){for(const pp of br.pings){const L=sps.filter(q=>Math.hypot(q.ix-pp.x,q.iy-pp.y)<280&&fresh(q,pp.t));const c=nearest(L,f);if(c&&(!pick||Math.hypot(c.ix-f.x,c.iy-f.y)<Math.hypot(pick.ix-f.x,pick.iy-f.y)))pick=c}
        if(!pick)br.pings=null}
      if(!pick){const L=sps.filter(q=>fresh(q,now-20000));pick=L.length?(lvl()===0&&L.length>1&&Math.random()<.4?L[Math.floor(Math.random()*L.length)]:nearest(L,f)):null}
      if(pick){br.go=pick;br.goT=now}}
    if(br.go){br.dbg="go:"+br.go.k+(br.lost?"L":"")+(br.pings?"P":"");if(searchAt(b,br.go))br.go=null;return}br.dbg="wander";
    if(!br.wp||Math.hypot(br.wp.x-f.x,br.wp.y-f.y)<50||br.blk){br.blk=0;const sp=tdSpawn(M);br.wp=feet(sp.x,sp.y)}tdSteer(b,br.wp.x,br.wp.y,{near:10});return}
  // hider: claim a cabinet/pot far from where the seeker starts, get in, sit still; move house after a ping sometimes
  if(isHid(myPeer)){if(hidePinging(s)&&!br.pg&&lvl()>0&&Math.random()<.4){grabQueued=true;br.spk=undefined;br.mv=1}br.pg=hidePinging(s);return}
  br.pg=hidePinging(s);
  const seekers=s.sk.map(fOf).filter(Boolean);
  let sp=br.spk!==undefined?(M.spots||[])[br.spk]:null;if(sp&&s.occ&&s.occ[sp.k]&&s.occ[sp.k]!==myPeer)sp=null;
  if(!sp){const L=freeSpots(b,M);let best=null,bs=-1e9;for(const q of L){let sc=Math.random()*300-Math.hypot(q.ix-f.x,q.iy-f.y)*.25;
      for(const g of seekers)sc+=Math.min(900,Math.hypot(q.ix-g.x,q.iy-g.y))*(now<s.he?.2:.8);if(sc>bs){bs=sc;best=q}}sp=best}
  if(sp)goHide(b,sp);else{if(!br.wp){const q=tdSpawn(M);br.wp=feet(q.x,q.y)}tdSteer(b,br.wp.x,br.wp.y,{near:10})}};

// ---------- word & drawing games ----------
const LIAR_HINTS={"음식":["맛있지","자주 먹어","배달로도 시켜","친구랑 먹으면 좋아","가끔 생각나","호불호 있을걸","한국에서 흔해"],"동물":["귀여워","동물원에 있어","사진 많이 찍혀","생각보다 무서워","다리가 있어","TV에 자주 나와"],
  "장소":["사람 많아","가본 적 있어","주말에 가","돈 내고 들어가","친구랑 가면 좋아","오래 있기도 해"],"직업":["힘든 일이야","유니폼 입어","사람 상대해","어릴 때 꿈이었지","자격 필요해","멋있어"],
  "물건":["매일 써","집에 있어","없으면 불편해","선물로도 줘","가방에 넣기도 해","작은 편"],"스포츠":["땀 많이 나","올림픽에 있어","TV로 봐","장비가 필요해","팀으로도 해","배우기 어려워"]};
function socialBrain(b,dt,now){const br=b.br;b.br.want=0;
  if(G.m==="catch"){const c=G.cm;if(!c)return;const word=CM_WORDS[c.w];
    if(c.ph==="pick"){br.cg=null;if(c.ord[c.i]===myPeer&&c.pk==null){br.pt=(br.pt||0)+dt;if(br.pt>1.5+Math.random()*2){br.pt=0;toHost("cpick",{i:Math.floor(Math.random()*c.opts.length)})}}return}
    if(c.ph!=="draw"){br.cg=null;return}
    const key=G.r+":"+c.i;if(br.ck!==key){br.ck=key;br.cg=[];br.next=4+Math.random()*6;br.dr=0}
    if(c.ord[c.i]===myPeer){br.next-=dt;if(br.next<=0&&br.dr<6){br.next=2.5+Math.random()*3;br.dr++;botDoodle()}return}
    if(c.got.includes(myPeer))return;br.next-=dt;if(br.next>0)return;br.next=[7,5,3.5][lvl()]+Math.random()*4;
    const el=1-(c.end-Date.now())/CM_T,cand=CM_WORDS.filter(w=>[...w].length===[...word].length&&!br.cg.includes(w));
    let pick;if(c.end-Date.now()<=20000){const mk=cmMask(word,true).split(" "),m=cand.filter(w=>[...w].every((x,i)=>mk[i]==="○"||mk[i]===x));pick=m.length&&Math.random()<[.55,.8,.95][lvl()]?m[Math.floor(Math.random()*m.length)]:null}
    if(!pick&&Math.random()<[.03,.06,.1][lvl()])pick=word;
    if(!pick)pick=cand[Math.floor(Math.random()*cand.length)]||CM_WORDS[Math.floor(Math.random()*CM_WORDS.length)];br.cg.push(pick);say(pick);return}
  const s=G.lr;if(!s)return;const key=G.r+":"+s.ph+":"+s.i;if(br.lk!==key){br.lk=key;br.lt=1.5+Math.random()*4}br.lt-=dt;if(br.lt>0)return;br.lt=1e9;
  const cat=LCK[s.c],liar=s.liar===myPeer;
  if(s.ph==="turn"&&s.ord[s.i]===myPeer){
    if(s.v){botStroke(LCOL[Math.max(0,s.col.indexOf(myPeer))%LCOL.length]);toHost("ldone",{})}
    else{const pool=LIAR_HINTS[cat]||["음..."],used=new Set(s.h.map(h=>h[1]));let t=pool.filter(x=>!used.has(x));t=t.length?t:pool;
      let hint=t[Math.floor(Math.random()*t.length)];if(!liar&&Math.random()<.3)hint=`${[...liarWord(s)].length}글자야`;say(hint)}}
  else if(s.ph==="vote"){const ps=allPeers().filter(p=>p!==myPeer);let t=ps[Math.floor(Math.random()*ps.length)];
    if(!liar&&!s.v){const sus=s.h.filter(h=>h[0]!==myPeer&&/^\S{1,2}$|몰라|글쎄|음/.test(h[1])).map(h=>h[0]);if(sus.length&&Math.random()<.6)t=sus[0]}
    toHost("lvote",{t})}
  else if(s.ph==="guess"&&liar){const L=LIAR_CATS[cat].split(" ");say(L[Math.floor(Math.random()*L.length)])}}
function botStroke(col){if(typeof inkStart!=="function")return;let x=BW*(.2+Math.random()*.6),y=BH*(.2+Math.random()*.6),a=Math.random()*6.28,used=0;
  inkStart(Math.round(x),Math.round(y),col,7);while(used<LINK-20){a+=(Math.random()-.5)*.9;x=clamp(x+Math.cos(a)*14,10,BW-10);y=clamp(y+Math.sin(a)*14,10,BH-10);used+=inkAdd(Math.round(x),Math.round(y))||14}inkEnd()}
function botDoodle(){const k=Math.floor(Math.random()*3),cx=BW*(.25+Math.random()*.5),cy=BH*(.3+Math.random()*.4),r=40+Math.random()*90,col=Math.floor(Math.random()*7);
  inkStart(Math.round(cx+r),Math.round(cy),col,6);
  if(k===0)for(let a=0;a<=6.4;a+=.3)inkAdd(Math.round(cx+Math.cos(a)*r),Math.round(cy+Math.sin(a)*r*.8));
  else if(k===1)for(const [dx,dy] of [[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]])inkAdd(Math.round(cx+dx*r),Math.round(cy+dy*r*.7));
  else for(let i=0;i<8;i++)inkAdd(Math.round(cx-r+i*r/4),Math.round(cy+(i%2?-1:1)*r*.5));
  inkEnd()}

// ---------- room menu: 🤖 bot section ----------
const _renderPanelB=renderPanel;
renderPanel=function(){_renderPanelB();const body=$("panelBody");if($("panel").hidden||body.querySelector(".botsec"))return;
  const n=(G.bots||[]).length,sec=el("section",{class:"psec botsec"},el("h3",{text:`🤖 봇 ${n}`}));
  if(isHost){const row=el("div",{class:"row"},el("button",{class:"btn sm",onclick:hostAddBot},"＋ 봇 추가"),el("button",{class:"btn sm",disabled:!n,onclick:()=>hostRemoveBot()},"－ 빼기"));
    const seg=el("div",{class:"seg",role:"group","aria-label":"봇 실력"});["쉬움","보통","어려움"].forEach((t,i)=>seg.append(el("button",{class:lvl()===i?"on":"",onclick:()=>{hostOpt("bl",i);panelKey=""}},t)));
    sec.append(row,el("div",{class:"optrow"},el("span",{text:"실력"}),seg))}
  else sec.append(el("p",{class:"muted",text:n?"방장이 봇을 넣었어":"방장만 봇을 넣을 수 있어"}));
  const ppl=[...body.querySelectorAll(".psec")].find(s=>s.querySelector(".pl"));if(ppl)ppl.before(sec);else body.append(sec)};

// ---------- room menu: leave / new room / go to another room ----------
function gotoRoom(code){try{if(code)sessionStorage.setItem("kk-auto",code)}catch(e){}
  history.replaceState(null,"",location.pathname+location.search+(code?"#"+code:""));location.reload()}
const _renderPanelR=renderPanel;
renderPanel=function(){_renderPanelR();const body=$("panelBody");if($("panel").hidden||body.querySelector(".roomsec"))return;
  const inp=el("input",{class:"code-in",placeholder:"방 코드",maxlength:24,autocomplete:"off","aria-label":"방 코드"}),go=()=>{const c=roomCode(inp.value);if(c&&c!==ROOM)gotoRoom(c)};
  inp.addEventListener("keydown",e=>{e.stopPropagation();if(e.key==="Enter")go()});
  const codeRow=el("div",{class:"row",hidden:true},inp,el("button",{class:"btn sm",onclick:go},"이동"));
  const sec=el("section",{class:"psec roomsec"},el("h3",{text:`🚪 방 · ${ROOM}`}),
    el("div",{class:"row"},el("button",{class:"btn sm",onclick:()=>gotoRoom(Math.random().toString(36).slice(2,7))},"＋ 새 방 만들기"),
      el("button",{class:"btn sm",onclick:()=>{codeRow.hidden=!codeRow.hidden;if(!codeRow.hidden)inp.focus()}},"# 다른 방으로"),
      el("button",{class:"btn sm",onclick:()=>gotoRoom("")},"🚪 나가기")),codeRow);
  body.prepend(sec)};
setTimeout(()=>{let a=null;try{a=sessionStorage.getItem("kk-auto");sessionStorage.removeItem("kk-auto")}catch(e){}if(a&&!entered)enterRoom(roomCode(a))},400);
