"use strict";
// ---------- 🎯 bot AI kit: see → decide → act, limited like a person ----------
// The per-game brains say WHAT a bot is after. This kit makes that play smart but human-limited:
//  · skill   one number per bot (0..1) from the room's level (or 자동) → reaction, prediction, aim, think rate, dodging
//  · see     bots see others as they were `react` ms ago, pushed forward by how well they read movement (seeP)
//  · decide  options are scored and re-picked at a human cadence, with commitment (aiChoose / aiTarget)
//  · act     an attack is pressed only when it would land and the cooldown is up, after a short motor delay (aiPress)
//  · team    bots on the same side split targets instead of dog-piling one person (aiTarget share)
//  · auto    the room's results nudge the skill so games stay close (난이도 자동)
// New game:  botAI("mode",(b,k)=>{...})   — or put an `ai` hint on the mode and the generic brain plays it (see aiGeneric)
// Debug:     aiDebug() in the console lists what every bot is doing; aiLegacy(true) runs the old brains for comparison

Object.assign(XOPT,{ba:0});G.opt=Object.assign({},XOPT,G.opt);
const AI_TIMED=new Set();      // modes whose brains time their own presses (the human-timing layer in botmind leaves them alone)
const AI_OLD={};               // the brain a mode had before the kit took over (for A/B tests)
let aiAuto=.62,aiFrame=0,aiUseLegacy=false;
const aiHash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const lerpN=(a,b,t)=>a+(b-a)*clamp(t,0,1);
const AI_LV=[.3,.62,.9];
function aiLevel(){return G.opt.ba?aiAuto:AI_LV[clamp(G.opt.bl??1,0,2)]}

// ---------- skill ----------
// s=0.3 (쉬움): sees 330 ms late, barely reads movement, aims ±16°, rethinks 3×/s, rarely dodges
// s=0.9 (어려움): 150 ms (a sharp person), reads movement well, ±2°, 7×/s, dodges most clear threats
function aiSk(b){if(b._skF===aiFrame&&b._sk)return b._sk;const s=clamp((b.skOv??aiLevel())+((aiHash(b.id)%1000)/1000-.5)*.12,.05,1);b._skF=aiFrame;
  return b._sk={s,react:lerpN(330,150,s),pred:lerpN(.15,.9,s),aim:lerpN(.28,.035,s),think:lerpN(340,130,s),dodge:lerpN(.08,.72,s),motor:lerpN(110,35,s),bold:lerpN(.25,.8,s)}}
const aiCur=()=>BOT?BOTS.get(BOT):null;
function aiOf(b){return b.br.ai||(b.br.ai={pend:[],opt:null,optT:0,lbl:"",tg:{}})}

// ---------- seeing: a short history of everyone, read with a reaction delay ----------
const AIH=new Map();
function aiRecord(){const t=performance.now(),seen=new Set();
  const rec=(id,x,y,vx,vy)=>{seen.add(id);let a=AIH.get(id);if(!a)AIH.set(id,a=[]);a.push({t,x,y,vx,vy});while(a.length>2&&t-a[0].t>650)a.shift()};
  rec(myPeer,me.x,me.y,me.vx||0,me.vy||0);for(const [id,o] of others){if(!o||typeof o.dx!=="number")continue;const p=o.p||{};rec(id,o.dx,o.dy,+p.vx||0,+p.vy||0)}
  for(const id of [...AIH.keys()])if(!seen.has(id))AIH.delete(id)}
// where the current bot thinks `id` is right now (top-left like posOf, plus velocity)
function seeP(id){if(id===myPeer)return{x:me.x,y:me.y,vx:me.vx||0,vy:me.vy||0};const q=posOf(id);if(!q)return null;const b=aiCur(),a=AIH.get(id);
  if(!b||!a||!a.length)return{x:q.x,y:q.y,vx:0,vy:0};const k=aiSk(b),tt=performance.now()-k.react;let s=a[0];for(const e of a){if(e.t<=tt)s=e;else break}
  const lead=(performance.now()-s.t)/1000*k.pred,td=tdOn();return{x:s.x+s.vx*lead,y:td?s.y+s.vy*lead:s.y,vx:s.vx,vy:s.vy}}
const seeF=id=>{const p=seeP(id);if(!p)return null;const g=feet(p.x,p.y);g.vx=p.vx;g.vy=p.vy;return g};
// where to run to meet them (interception), as good as the bot's read of their movement
function aiLead(id,spd){const p=seeP(id);if(!p)return null;const b=aiCur(),k=b?aiSk(b):{pred:.5};const d=Math.hypot(p.x-me.x,p.y-me.y);
  const t=Math.min(d/(spd||SPEED),1.1)*k.pred;return{x:p.x+p.vx*t,y:p.y+(tdOn()?p.vy*t:0),vx:p.vx,vy:p.vy,d}}

// ---------- deciding ----------
// options: [{k:"label",s:score,run(){}}]; the current one gets a bonus so the bot commits instead of dithering
function aiChoose(b,opts){const ai=aiOf(b),t=performance.now(),k=aiSk(b),live=opts.filter(o=>o&&isFinite(o.s));if(!live.length)return null;
  let cur=live.find(o=>o.k===ai.opt);
  if(!cur||t>=ai.optT){let best=null,bs=-1e18;for(const o of live){const sc=o.s+(Math.random()-.5)*.12*(1.2-k.s)*Math.max(1,Math.abs(o.s))+(o.k===ai.opt?Math.abs(o.s)*.15+.05:0);if(sc>bs){bs=sc;best=o}}
    if(best.k!==ai.opt)ai.since=t;ai.opt=best.k;ai.optT=t+k.think*(.7+Math.random()*.6);cur=best}
  ai.lbl=cur.k;cur.run&&cur.run();return cur}
// pick who to go after; sticks with the current pick unless another is clearly better. share:"key" spreads bots over targets
const AIB={r:-1,m:new Map()};
function aiMark(key,b){if(AIB.r!==G.r){AIB.r=G.r;AIB.m.clear()}AIB.m.set(key+"|"+b.id,performance.now())}
function aiTaken(key,b){if(AIB.r!==G.r)return 0;let n=0;const t=performance.now();for(const [k,v] of AIB.m)if(k.startsWith(key+"|")&&!k.endsWith("|"+b.id)&&t-v<900)n++;return n}
function aiTarget(b,key,ids,cost,o){o=o||{};const ai=aiOf(b),t=performance.now(),cur=ai.tg[key];
  if(cur&&cur.id!=null&&ids.includes(cur.id)&&t<cur.t){if(o.share)aiMark(o.share+cur.id,b);return cur.id}
  let best=null,bc=1e18;for(const id of ids){let c=cost(id);if(!isFinite(c))continue;if(o.share)c+=aiTaken(o.share+id,b)*(o.shareW||300);if(cur&&cur.id===id)c*=.75;if(c<bc){bc=c;best=id}}
  ai.tg[key]={id:best,t:t+aiSk(b).think*2.2};if(best!=null&&o.share)aiMark(o.share+best,b);return best}

// ---------- acting ----------
const aiCan={shove:()=>me.s==="ok"&&!me.holding&&performance.now()>=(me.shoveCd||0),grab:()=>me.s==="ok"&&performance.now()>=(me.grabCd||0),
  dash:()=>me.s==="ok"&&performance.now()>=(me.dashCd||0)};
// queue a press; it fires after the bot's motor delay. face: platform facing at press time; aim(): top-down target point at press time
function aiPress(b,key,o){o=o||{};const ai=aiOf(b);if(ai.pend.some(x=>x.k===key))return false;
  ai.pend.push({k:key,at:performance.now()+(o.delay!=null?o.delay:aiSk(b).motor*(.6+Math.random()*.8)),face:o.face,aim:o.aim});return true}
function aiFlush(b){const ai=b.br.ai;if(!ai||!ai.pend.length)return;const t=performance.now(),k=aiSk(b);
  for(let i=ai.pend.length-1;i>=0;i--){const p=ai.pend[i];if(t<p.at)continue;ai.pend.splice(i,1);
    if(p.face)me.f=p.face;
    if(p.aim){const g=p.aim();if(g){const f=feet(me.x,me.y),e=(Math.random()+Math.random()-1)*k.aim,a=Math.atan2(g.y-f.y,g.x-f.x)+e;me.dir={x:Math.cos(a),y:Math.sin(a)};if(tdOn()){tdJoy={x:me.dir.x,y:me.dir.y};b._aimSnap=1}}}
    if(p.k==="shove")shoveQueued=true;else if(p.k==="grab")grabQueued=true;else if(p.k==="jump")jumpQueued=true}}

// ---------- platformer moves ----------
// chase with interception (route-finding comes from goTo)
function pChase(b,id,o){const p=seeP(id);if(!p)return null;
  // lead them only along the floor we share; across platforms, route to where they stand (the router plans the jumps)
  const l=Math.abs(p.y-me.y)<40?aiLead(id,SPEED):p;goTo(b,aiAirX(b,clamp(l.x,0,worldW()-PW)+PW/2),p.y+PH,Object.assign({near:0},o||{}));return l}
// in the air a person commits: they pick a landing spot when they jump, nudge it a few times on the way, and miss by a bit.
// (a bot re-aiming every frame lands dead-centre on heads, which looks robotic)
function aiAirX(b,x){const ai=aiOf(b),k=aiSk(b),t=performance.now();if(me.onGround){ai.air=null;return x}
  if(!ai.air)ai.air={off:(Math.random()+Math.random()-1)*(16+46*(1-k.s)),x,t:t+k.react*1.5};
  if(t>=ai.air.t){ai.air.t=t+k.think*1.6;ai.air.x=x;ai.air.off*=.85}return ai.air.x+ai.air.off}
// the old brains' chase() gets the same eyes and the same air control
chase=function(b,id,opt){const q=seeP(id);if(!q)return idleBrain(b);goTo(b,aiAirX(b,q.x+PW/2),q.y+PH,opt);const dx=q.x-me.x,dy=q.y-me.y;return{dx,dy,d:Math.hypot(dx,dy)}};
// shove when it lands: in range, on my level, and (dir) only if it pushes them the way I want
function pStrike(b,id,o){o=o||{};if(!aiCan.shove())return false;const k=aiSk(b),p=seeP(id);if(!p)return false;const t=(k.motor+40)/1000;
  const dx=p.x+p.vx*t*k.pred-me.x,dy=p.y-me.y;if(Math.abs(dx)>(o.range||64)||Math.abs(dy)>46)return false;
  const face=Math.sign(dx)||me.f;if(o.dir&&face!==o.dir&&Math.abs(dx)>18)return false;return aiPress(b,"shove",{face:o.dir||face})}
// jump so the fall lands on their head (a jump spends ~0.7 s before coming down at head height, ~280 px of running)
function pStomp(b,id){if(!me.onGround)return false;const k=aiSk(b),ai=aiOf(b),t=performance.now(),p=seeP(id);if(!p||t<(ai.stT||0))return false;
  const dx=p.x+p.vx*.7*k.pred-me.x;if(Math.abs(p.y-me.y)>40||Math.abs(dx)<110||Math.abs(dx)>270)return false;
  ai.stT=t+1400;if(Math.random()>.2+.55*k.s)return false;press3(b,Math.sign(dx),false);return aiPress(b,"jump",{delay:k.motor*.5})}
// hop over a shove that's coming: a facing opponent closing in on my level
function pDodge(b,ids){if(!me.onGround)return false;const k=aiSk(b),ai=aiOf(b),t=performance.now();
  for(const id of ids){const o=others.get(id);if(!o||!o.p)continue;const p=seeP(id);if(!p)continue;const dx=me.x-p.x;
    if(Math.abs(dx)>96||Math.abs(p.y-me.y)>40||(o.p.f||1)!==Math.sign(dx))continue;if(p.vx*Math.sign(dx)<110&&Math.abs(dx)>58)continue;
    const key="dg"+id;if(t<(ai[key]||0))continue;ai[key]=t+1000;if(Math.random()<k.dodge){aiPress(b,"jump",{delay:k.motor*.4});return true}}return false}
// run from threats; when cornered, run at the chaser and hop over them
function pEvade(b,ids){const th=ids.map(seeP).filter(Boolean);if(!th.length)return idleBrain(b);const ai=aiOf(b),t=performance.now(),k=aiSk(b);
  let near=th[0],nd=1e9;for(const p of th){const d=Math.hypot(p.x-me.x,p.y-me.y);if(d<nd){nd=d;near=p}}
  if(t<(ai.jk||0)){b.br.want=0;press3(b,ai.jkd,false);if(me.onGround&&Math.abs(near.x-me.x)<105)aiPress(b,"jump",{delay:0});return}
  fleeFrom(b,th.map(p=>({x:p.x+PW/2,y:p.y+PH})));
  if(nd<150&&me.onGround&&Math.abs(near.y-me.y)<40){const away=Math.sign(me.x-near.x)||1,room=away>0?worldW()-cxOf(me):cxOf(me),flee=keys.right?1:keys.left?-1:0;
    if((room<150||flee===-away)&&Math.random()<.35+.6*k.s){ai.jk=t+650;ai.jkd=-away}}}

// ---------- top-down moves ----------
function tChase(b,id){const l=aiLead(id,SPEED);if(!l)return null;let g=feet(l.x,l.y);
  // the predicted spot can be inside a wall (they're turning a corner): then just go where they are
  if(!tdFree(tdMap(),g.x,g.y,FR)){const q=seeF(id);if(q)g={x:q.x,y:q.y}}tdSteer(b,g.x,g.y,{near:0});return g}
// dash (key "grab") or shove at someone when it would connect
function tStrike(b,id,o){o=o||{};const key=o.key||"grab",k=aiSk(b),p=seeP(id);if(!p)return false;
  if(!(o.can?o.can():key==="grab"?aiCan.dash():aiCan.shove()))return false;
  const lead=(k.motor+(key==="grab"?110:40))/1000*k.pred,g=feet(p.x+p.vx*lead,p.y+p.vy*lead),f=feet(me.x,me.y),d=dist(g,f);
  if(d>(o.range||(key==="grab"?150:88))||d<(o.min||0))return false;if(o.ok&&!o.ok(g,f,d))return false;
  if(o.los!==false&&!losClear(tdMap(),f.x,f.y-14,g.x,g.y-14))return false;
  return aiPress(b,key,{aim:()=>{const q=seeP(id);return q?feet(q.x+q.vx*lead,q.y+q.vy*lead):g}})}
// run to open ground away from threats (points), avoiding corners and paths that cut past them; dash away when it's close
function tEvade(b,pts,o){o=o||{};const M=tdMap(),f=feet(me.x,me.y),ai=aiOf(b),t=performance.now(),k=aiSk(b);if(!pts.length)return false;
  let nd=1e9,nz=null;for(const z of pts){const d=dist(z,f);if(d<nd){nd=d;nz=z}}
  if(!ai.fl||t>=ai.flT||(ai.flD&&nd<ai.flD*.6)){ai.flT=t+420+Math.random()*200;ai.flD=nd;let best=null,bs=-1e18;
    for(let i=0;i<20;i++){const a=i/20*Math.PI*2+Math.random()*.2;for(const rr of [150,280]){const x=f.x+Math.cos(a)*rr,y=f.y+Math.sin(a)*rr;if(!tdFree(M,x,y,FR+6))continue;
      let s=0;for(const z of pts){const d=Math.hypot(z.x-x,z.y-y);s+=Math.min(d,700)-(d<200?450:0);
        const ux=(x-f.x)/rr,uy=(y-f.y)/rr,tz=clamp((z.x-f.x)*ux+(z.y-f.y)*uy,0,rr),cd=Math.hypot(f.x+ux*tz-z.x,f.y+uy*tz-z.y);if(cd<110)s-=500}
      let open=0;for(let j=0;j<8;j++){const aa=j/8*Math.PI*2;if(tdFree(M,x+Math.cos(aa)*80,y+Math.sin(aa)*80,FR))open++}s+=open*28;
      if(!losClear(M,f.x,f.y,x,y))s-=250;if(o.score)s+=o.score(x,y);if(s>bs){bs=s;best={x,y}}}}ai.fl=best}
  if(ai.fl)tdSteer(b,ai.fl.x,ai.fl.y,{near:10});
  if(o.dash&&nz&&nd<(o.dashAt||115)&&aiCan.dash()&&t>=(ai.edT||0)){ai.edT=t+500;if(Math.random()<.3+.65*k.s){const g=ai.fl||{x:f.x*2-nz.x,y:f.y*2-nz.y};aiPress(b,"grab",{aim:()=>g})}}
  return true}
// smarter escape on maps with walls: flood the grid from me and from the chasers, run to a cell I reach well before them
// (open cells with several ways out score higher), so the bot doesn't run into dead ends
function tEvadeGrid(b,pts,o){o=o||{};const M=tdMap(),ai=aiOf(b),t=performance.now(),f=feet(me.x,me.y);if(!pts.length)return false;
  if(!M.walls.length&&!M.rocks.length)return tEvade(b,pts,o);
  if(!ai.eg||t>=ai.egT||dist(ai.eg,f)<36){ai.egT=t+aiSk(b).think*1.4; /* re-plan on arrival instead of standing there */const{C,cw,ch,g}=tdGrid(M),N=cw*ch,idx=(x,y)=>clamp(Math.floor(y/C),0,ch-1)*cw+clamp(Math.floor(x/C),0,cw-1);
    const bfs=srcs=>{const d=new Int16Array(N).fill(-1),q=[];for(const s0 of srcs)if(g[s0]&&d[s0]<0){d[s0]=0;q.push(s0)}
      for(let h=0;h<q.length;h++){const u=q[h],ux=u%cw,uy=u/cw|0;for(let k=0;k<4;k++){const x=ux+(k===0)-(k===1),y=uy+(k===2)-(k===3);if(x<0||y<0||x>=cw||y>=ch)continue;const v=y*cw+x;if(!g[v]||d[v]>=0)continue;d[v]=d[u]+1;q.push(v)}}return d};
    const mine=bfs([idx(f.x,f.y)]),th=bfs(pts.map(z=>idx(z.x,z.y)));let best=-1,bs=-1e9;
    for(let i=0;i<N;i++){const a=mine[i];if(a<0||a>14)continue;const c=th[i]<0?60:th[i];if(c-a<2)continue;
      const x=i%cw,y=i/cw|0;let open=0;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const xx=x+dx,yy=y+dy;if(xx>=0&&yy>=0&&xx<cw&&yy<ch&&g[yy*cw+xx])open++}
      const far=o.far,sc=Math.min(c,far?44:24)*1.6-a*(far?.12:.5)+(far&&a<3?-6:0)+open*.35+(o.score?o.score((x+.5)*C,(y+.5)*C):0);if(sc>bs){bs=sc;best=i}}
    ai.eg=best<0?null:{x:(best%cw+.5)*C,y:((best/cw|0)+.5)*C}}
  if(!ai.eg)return tEvade(b,pts,o);tdSteer(b,ai.eg.x,ai.eg.y,{near:8});if(b.br.nop>2){ai.eg=null;ai.egT=0;return tEvade(b,pts,o)} // unreachable cell: re-plan
  let nd=1e9,nz=null;for(const z of pts){const d=dist(z,f);if(d<nd){nd=d;nz=z}}
  if(o.dash&&nz&&nd<(o.dashAt||115)&&aiCan.dash()&&t>=(ai.edT||0)){ai.edT=t+500;if(Math.random()<.3+.65*aiSk(b).s)aiPress(b,"grab",{aim:()=>ai.eg})}
  return true}
// sidestep someone dashing straight at me
function tDodge(b,ids,o){o=o||{};const f=feet(me.x,me.y),k=aiSk(b),ai=aiOf(b),t=performance.now();
  if(t<(ai.sd||0)){tdJoy={x:ai.sdx,y:ai.sdy};return true}
  for(const id of ids){const p=seeF(id);if(!p)continue;const dx=f.x-p.x,dy=f.y-p.y,d=Math.hypot(dx,dy);if(d>170||d<10)continue;
    const cl=(p.vx*dx+p.vy*dy)/d;if(cl<(o.speed||520))continue;const key="td"+id;if(t<(ai[key]||0))continue;ai[key]=t+900;if(Math.random()>k.dodge)continue;
    const s=Math.random()<.5?1:-1;ai.sdx=-dy/d*s;ai.sdy=dx/d*s;ai.sd=t+260;tdJoy={x:ai.sdx,y:ai.sdy};if(o.jump)aiPress(b,"jump",{delay:0});return true}
  return false}

// ---------- registering a brain ----------
// botAI(mode, brain(b,k,dt,now), {td}) — k is the skill (aiSk). The brain runs as the bot (me/keys are the bot's).
function botAI(m,brain,o){o=o||{};const td=o.td??!!(XT[m]&&XT[m].td),T=td?TB:PB;if(T[m]&&!AI_OLD[m])AI_OLD[m]=T[m];const old=AI_OLD[m];
  const run=function(b,dt,now){if((aiUseLegacy||b.legacy)&&old)return old(b,dt,now);try{brain(b,aiSk(b),dt,now)}finally{aiFlush(b)}};
  T[m]=typeof humanPost==="function"?function(b,dt,now){run(b,dt,now);humanPost(b,td)}:run;if(o.timed!==false)AI_TIMED.add(m)}
const aiStrip=()=>{grabQueued=false;shoveQueued=false};

// ---------- generic brain: modes without their own brain can describe themselves instead ----------
// hooks.ai = {goal:()=>({x,y}), prey:()=>[ids], hit:"shove"|"dash"|"stomp"|"touch", threats:()=>[ids], items:()=>[{x,y,v}]}
function aiGeneric(b,k){const h=XT[G.m]||{},d=MODES[G.m]||{},A=h.ai||d.ai;if(!A)return idleBrain(b);const td=tdOn(),f=td?feet(me.x,me.y):{x:cxOf(me),y:me.y+PH};
  const th=(A.threats?A.threats():[]).filter(id=>id!==myPeer),pr=(A.prey?A.prey():[]).filter(id=>id!==myPeer),it=A.items?A.items():[];
  const dTo=id=>{const g=td?seeF(id):(p=>p&&{x:p.x+PW/2,y:p.y+PH})(seeP(id));return g?dist(g,f):1e9};
  const go=(x,y)=>td?tdSteer(b,x,y,{near:8}):goTo(b,x,y,{near:8});
  const tN=th.reduce((a,id)=>Math.min(a,dTo(id)),1e9),bestItem=it.map(q=>({q,s:(q.v||1)*300/(dist(q,f)+80)})).sort((a,c)=>c.s-a.s)[0];
  aiChoose(b,[th.length&&{k:"도망",s:tN<400?(400-tN)/100:-1,run:()=>td?tEvade(b,th.map(seeF).filter(Boolean),{dash:A.hit==="dash"}):pEvade(b,th)},
    bestItem&&{k:"아이템",s:bestItem.s,run:()=>go(bestItem.q.x,bestItem.q.y)},
    pr.length&&{k:"공격",s:1.2,run:()=>{const t=aiTarget(b,"g",pr,dTo,{share:"g:",shareW:250});if(!t)return;
      if(td){tChase(b,t);if(A.hit==="dash"||A.hit==="shove")tStrike(b,t,{key:A.hit==="shove"?"shove":"grab"})}
      else{pChase(b,t);if(A.hit==="shove")pStrike(b,t);else if(A.hit==="stomp")pStomp(b,t)}}},
    A.goal&&{k:"목표",s:.8,run:()=>{const g=A.goal();if(g)go(g.x,g.y)}}].filter(Boolean))}
addEventListener("load",()=>{for(const m of Object.keys(MODES)){const h=XT[m]||{},d=MODES[m]||{};if((h.ai||d.ai)&&!PB[m]&&!TB[m])botAI(m,aiGeneric,{td:!!h.td})}});

// ================= game brains =================
// --- 🏃 술래잡기 / 💣 폭탄 돌리기: the "it" passes it by touching someone ---
function aiTagLike(b,k,it){const ids=aliveIds();
  if(it===myPeer){const t=aiTarget(b,"it",ids,id=>{const p=seeP(id);if(!p)return 1e9;return Math.abs(p.x-me.x)+Math.abs(p.y-me.y)*1.6+(p.y<me.y-200?260:0)});
    if(!t)return idleBrain(b);pChase(b,t);const p=seeP(t);aiOf(b).lbl="술래→"+peerName(t);
    if(p&&me.onGround&&Math.abs(p.x-me.x)<110&&p.vy<-250&&Math.abs(p.y-me.y)<60)aiPress(b,"jump"); // they hop over me: hop with them
    return}
  if(!it)return idleBrain(b);const q=seeP(it);if(q&&Math.hypot(q.x-me.x,q.y-me.y)>620){aiOf(b).lbl="거리 유지";fleeFrom(b,[{x:q.x+PW/2,y:q.y+PH}],{near:40});return}
  aiOf(b).lbl="도망";pEvade(b,[it])}
botAI("tag",(b,k)=>{const t=G.tg;if(!t)return idleBrain(b);aiTagLike(b,k,t.it)});
botAI("bomb",(b,k)=>{const bm=G.bomb;if(!bm||!bm.hd)return idleBrain(b);aiTagLike(b,k,bm.hd)});

// --- 🤼 스모: get on their inner side so the shove sends them off the island; hop over if I'm the one near the edge ---
botAI("sumo",(b,k)=>{const isl=MAPS.island[0],mid=isl.x+isl.w/2,cx=cxOf(me),ids=aliveIds();
  if(cx<isl.x+46||cx>isl.x+isl.w-46){aiOf(b).lbl="가장자리 탈출";b.br.want=0;press3(b,Math.sign(mid-cx),false);pDodge(b,ids);return}
  if(pDodge(b,ids)){aiOf(b).lbl="회피";return}
  const t=aiTarget(b,"t",ids,id=>{const p=seeP(id);if(!p)return 1e9;const ex=Math.min(p.x+PW/2-isl.x,isl.x+isl.w-p.x-PW/2);return Math.abs(p.x-me.x)+Math.abs(p.y-me.y)*2+ex*.6});
  if(!t)return idleBrain(b);const p=seeP(t),tx=p.x+PW/2,side=tx<mid?1:-1,want=tx+side*50;
  if(Math.sign(cx-tx)!==side&&Math.abs(cx-tx)<130&&Math.abs(p.y-me.y)<40){aiOf(b).lbl="넘어가기";b.br.want=0;press3(b,side,false);if(me.onGround&&Math.abs(cx-tx)<100)aiPress(b,"jump",{delay:0});return}
  aiOf(b).lbl="안쪽에서 밀기";goTo(b,want,isl.y,{near:6});pStrike(b,t,{range:66,dir:-side})});

// --- ⛰ 왕의 언덕: hold the yellow platform alone, shove people off it outward, move to the next one a bit early ---
botAI("koth",(b,k)=>{const s=G.kh;if(!s)return idleBrain(b);const now=nowMs(),ids=aliveIds();
  let th=KOTH.plats[s.k];if(s.nx-now<1300*k.s&&s.nx-now>0)th=KOTH.plats[KTH_ORDER[(s.o+1)%KTH_ORDER.length]];
  const c=th.x+th.w/2,on=id=>{const p=seeP(id);return p&&Math.abs(p.y+PH-th.y)<70&&p.x+PW>th.x-40&&p.x<th.x+th.w+40};
  const rivals=ids.filter(on),mine=Math.abs(me.y+PH-th.y)<8&&cxOf(me)>th.x&&cxOf(me)<th.x+th.w;
  if(pDodge(b,rivals)){aiOf(b).lbl="회피";return}
  aiOf(b).lbl=rivals.length?"언덕 지키기":"언덕으로";
  // hold the middle of the platform: from there every shove sends people outward
  goTo(b,c+(aiHash(b.id)%30-15),th.y,{plat:th,near:10});
  if(rivals.length){const t=aiTarget(b,"r",rivals,id=>{const p=seeP(id);return Math.abs(p.x-me.x)+Math.abs(p.y-me.y)*2});
    pStrike(b,t,{range:68});if(!mine)pStomp(b,t)}});

// --- 👑 왕관 쟁탈: spread over the crowns; knock the wearer with a shove (sure) or a stomp; the wearer runs and shoves back ---
botAI("trs",(b,k)=>{const s=G.tr;if(!s)return idleBrain(b);const ids=aliveIds(),now=Date.now();
  if(trHeld(myPeer)){const hunters=ids.filter(id=>!trHeld(id));if(pDodge(b,hunters)){aiOf(b).lbl="회피";return}
    const near=hunters.map(id=>({id,p:seeP(id)})).filter(x=>x.p).sort((a,c)=>Math.hypot(a.p.x-me.x,a.p.y-me.y)-Math.hypot(c.p.x-me.x,c.p.y-me.y))[0];
    if(near&&Math.abs(near.p.x-me.x)<70&&Math.abs(near.p.y-me.y)<46&&pStrike(b,near.id,{range:68})){aiOf(b).lbl="반격";return}
    aiOf(b).lbl="왕관 지키기";pEvade(b,hunters);return}
  const free=s.it.filter(c=>!c.hd&&now>=c.cd&&!(c.nb===myPeer&&now<c.nbT));
  const opts=s.it.map(c=>{const holder=c.hd;const g=holder?seeP(holder):{x:c.x-PW/2,y:c.y-PH/2};if(!g||holder===myPeer)return null;
    const d=Math.abs(g.x-me.x)+Math.abs(g.y-me.y)*1.4,taken=aiTaken("cr:"+c.i,b);return{c,g,s:-(d+taken*380+(holder?140:0)+(free.includes(c)||holder?0:600))}}).filter(Boolean);
  const pick=aiChoose(b,opts.map(o=>({k:"왕관"+o.c.i,s:o.s/100,o})));if(!pick)return idleBrain(b);const c=pick.o.c;aiMark("cr:"+c.i,b);
  if(!c.hd){aiOf(b).lbl="왕관 줍기";goTo(b,c.x,c.y+PH/2+4,{near:4});return}
  aiOf(b).lbl="뺏기→"+peerName(c.hd);pChase(b,c.hd);if(!pStrike(b,c.hd,{range:66}))pStomp(b,c.hd)});

// --- 👮 경찰과 도둑 ---
// cops: hunt in pairs (the second one cuts off the escape side), and guard the lever whenever the jail is worth guarding.
// thieves: one rescuer + decoys. The rescuer waits at a safe staging spot and only goes for the lever when it can get
// there and finish the 0.6s hold before the nearest cop arrives (and bails if that changes); the others pull cops away
// from the lever. Everyone runs from where the cops are GOING, jukes sideways with a dash when one closes in, and uses
// the post-rescue immunity to get far away instead of loitering.
botAI("cops",(b,k)=>{const s=G.cr,M=tdMap(),f=feet(me.x,me.y),now=nowMs();if(!s||!M.lever)return;
  const ps=allPeers(),thieves=ps.filter(p=>!isCop(p)&&!jailed(p)&&!isOut(p)),L=M.lever,thAll=ps.filter(p=>!isCop(p)).length,V=320,CV=V*.97;
  if(isCop(myPeer)){
    if(now<G.st+3000){aiOf(b).lbl="대기";return}
    copBrain(b,k,s,M,f,now,ps,thieves,L,thAll);return}
  if(jailed(myPeer)){aiOf(b).lbl="수감";return}
  // cops I can see, plus ones I saw recently or can hear nearby (footsteps) — never just forget a cop behind a wall
  const ai=aiOf(b),pn=performance.now();ai.cm=ai.cm||{};const cops=s.cp.filter(p=>ps.includes(p)).map(id=>{const p=seeP(id);
    if(p){const g=feet(p.x,p.y),c={id,x:g.x,y:g.y,vx:p.vx||0,vy:p.vy||0};ai.cm[id]={...c,t:pn};return c}
    const q=ffeet(id),pq=posOf(id);if(q&&dist(q,f)<900)return{id,x:q.x,y:q.y,vx:pq?+pq.vx||0:0,vy:pq?+pq.vy||0:0};const m=ai.cm[id];return m&&pn-m.t<4000?{id,x:m.x+m.vx*Math.min(1,(pn-m.t)/1000),y:m.y+m.vy*Math.min(1,(pn-m.t)/1000),vx:0,vy:0}:null}).filter(Boolean);
  const pred=cops.map(c=>({x:c.x+c.vx*.35,y:c.y+c.vy*.35})); // run from where they're going, not where they are
  let nd=1e9,nc=null;for(const c of cops){const d=dist(c,f);if(d<nd){nd=d;nc=c}}
  const closing=nc?((f.x-nc.x)*nc.vx+(f.y-nc.y)*nc.vy)/(nd||1):0,imm=now<(s.imm[myPeer]||0);
  // juke: a cop is about to touch me → dash sideways (cops commit to a straight line)
  if(nc&&nd<115&&closing>90&&aiCan.dash()&&pn>(ai.jkT||0)&&Math.random()<.35+.6*k.s){ai.jkT=pn+700;const ux=(f.x-nc.x)/(nd||1),uy=(f.y-nc.y)/(nd||1);
    let best=null;for(const sg of [1,-1]){const px=f.x+(-uy*sg*.8+ux*.6)*130,py=f.y+(ux*sg*.8+uy*.6)*130;if(tdFree(M,px,py,FR)&&losClear(M,f.x,f.y,px,py)){const sc=cops.reduce((m,c)=>Math.min(m,Math.hypot(c.x-px,c.y-py)),1e9);if(!best||sc>best.sc)best={x:px,y:py,sc}}}
    if(best){aiOf(b).lbl="회피";tdSteer(b,best.x,best.y,{near:0});aiPress(b,"grab",{aim:()=>best});return}}
  const flee=(score)=>{if(!pred.length)return tdWander(b,M);tEvadeGrid(b,pred,{dash:true,dashAt:150,far:true,score});if(!tdJoy||Math.hypot(tdJoy.x,tdJoy.y)<.3){aiOf(b).eg=null;tEvade(b,pred,{dash:true,dashAt:150})}};
  if(imm&&s.jail.length===0&&nd<520){aiOf(b).lbl="탈출";return flee((x,y)=>Math.min(Math.hypot(x-L.x,y-L.y),700)*.004)}
  if(s.jail.length){
    const copL=cops.reduce((m,c)=>Math.min(m,dist(c,L)),1e9),copEta=Math.max(0,copL-44)/CV,lvIn=Math.max(0,(s.lv-now)/1000);
    // who rescues: the free thief with the best time margin (everyone computes the same thing, so they agree)
    const etaOf=id=>{const g=id===myPeer?f:seeF(id);return g?Math.max(dist(g,L)/V,lvIn)+.65:1e9};
    const rescuer=thieves.slice().sort((a,c)=>(copEta-etaOf(c))-(copEta-etaOf(a)))[0];
    const myEta=etaOf(myPeer),margin=copEta-myEta,onLever=dist(f,L)<46;
    if(rescuer===myPeer||onLever){
      if(onLever&&lvIn===0){const left=.6-(me._lvh||0);if(copEta>left+.1||copL>200){aiOf(b).lbl="구출 중";tdSteer(b,L.x,L.y,{near:0});return}}
      if(lvIn<.4&&margin>.15+(1-k.s)*.25){aiOf(b).lbl="구출 돌진";tdSteer(b,L.x,L.y,{near:0});return}
      // wait at a staging spot on the far side of the lever from the cops, ready to go
      if(nd<230){aiOf(b).lbl="구출 대기(도망)";return flee((x,y)=>-Math.abs(Math.hypot(x-L.x,y-L.y)-260)*.6)}
      const cc=cops.slice().sort((a,c)=>dist(a,L)-dist(c,L))[0],ang=cc?Math.atan2(L.y-cc.y,L.x-cc.x):Math.PI/2;let st=null;
      for(let i=0;i<9&&!st;i++){const a=ang+(i%2?1:-1)*Math.ceil(i/2)*.35,x=L.x+Math.cos(a)*250,y=L.y+Math.sin(a)*250;if(tdFree(M,x,y,FR+6))st={x,y}}
      aiOf(b).lbl="구출 대기";tdSteer(b,(st||L).x,(st||L).y+(st?0:200),{near:20});return}
    // decoy: pull the cops away from the lever
    if(nd<330){aiOf(b).lbl="미끼(도망)";return flee((x,y)=>Math.min(Math.hypot(x-L.x,y-L.y),900)*.5)}
    const guard=cops.slice().sort((a,c)=>dist(a,L)-dist(c,L))[0];
    if(guard&&dist(guard,L)<320&&k.s>.25){const ux=(guard.x-L.x)/(dist(guard,L)||1),uy=(guard.y-L.y)/(dist(guard,L)||1),bx=guard.x+ux*400+(-uy)*Math.sin(pn/700+aiHash(b.id))*80,by=guard.y+uy*400+ux*Math.sin(pn/700+aiHash(b.id))*80;
      if(tdFree(M,bx,by,FR)){aiOf(b).lbl="미끼(유인)";tdSteer(b,bx,by,{near:14});return}}
    if(nd<480){aiOf(b).lbl="도망";return flee()}
    aiOf(b).lbl="기회 엿보기";tdSteer(b,L.x+Math.cos(aiHash(b.id))*330,L.y+Math.sin(aiHash(b.id))*330,{near:40});return}
  if(nd<460){aiOf(b).lbl="도망";return flee()}
  aiOf(b).lbl="배회";if(nd<800)return flee((x,y)=>.0);tdWander(b,M)});

// bots on the same side bumping into each other just stand there pushing: slide past instead (cops↔cops, thieves↔thieves)
{const _cb=TB.cops;TB.cops=function(b,dt,now){_cb(b,dt,now);const s=G.cr;if(!s||!tdJoy||jailed(myPeer)||(!tdJoy.x&&!tdJoy.y))return;const f=feet(me.x,me.y),mine=isCop(myPeer);
  for(const p of allPeers()){if(p===myPeer||isCop(p)!==mine||jailed(p))continue;const q=ffeet(p);if(!q)continue;const d=dist(q,f);if(d>=80)continue;
    const ux=(f.x-q.x)/(d||1),uy=(f.y-q.y)/(d||1),side=myPeer<p?1:-1,w=(80-d)/80;tdJoy={x:tdJoy.x+(ux+(-uy)*side)*w*1.4,y:tdJoy.y+(uy+ux*side)*w*1.4};const l=Math.hypot(tdJoy.x,tdJoy.y)||1;tdJoy={x:tdJoy.x/l,y:tdJoy.y/l}}}}
// cop half of the brain (the separation nudge is applied after it)
function copBrain(b,k,s,M,f,now,ps,thieves,L,thAll){const ai=aiOf(b),pn=performance.now();ai.tm=ai.tm||{};
    for(const id of thieves){const g=seeF(id);if(g)ai.tm[id]={x:g.x,y:g.y,t:pn}} // remember where each thief was last seen
    const botCops=s.cp.filter(p=>isBot(p)&&ps.includes(p)),copsHere=s.cp.filter(p=>ps.includes(p));
    // guard the lever: with 2+ cops one bot guards whenever someone is jailed; alone, only once half the thieves are locked up
    const guardOn=s.jail.length&&botCops.length&&(copsHere.length>=2||s.jail.length*2>=thAll);
    if(guardOn){const g=botCops.map(p=>({p,d:dist(ffeet(p)||{x:1e9,y:1e9},L)})).sort((a,c)=>a.d-c.d)[0].p;
      if(g===myPeer){const R0=copsHere.length>=2?300:360,near=thieves.map(id=>({id,g:seeF(id)})).filter(x=>x.g&&dist(x.g,L)<R0).sort((a,c)=>dist(a.g,L)-dist(c.g,L))[0];
        if(near){aiOf(b).lbl="레버 수비";tChase(b,near.id);tStrike(b,near.id,{range:170});return}
        const far=thieves.map(seeF).filter(Boolean).sort((a,c)=>dist(a,L)-dist(c,L))[0];const gx=far?L.x+(far.x-L.x)/(dist(far,L)||1)*110:L.x,gy=far?L.y+(far.y-L.y)/(dist(far,L)||1)*110:L.y+90;
        const sw=Math.sin(performance.now()/900+aiHash(b.id))*70;
        aiOf(b).lbl="레버 감시";tdSteer(b,gx+sw*.7,gy+Math.cos(performance.now()/1300)*40,{near:14});return}}
    const tg=aiTarget(b,"c",thieves.filter(p=>now>=(s.imm[p]||0)-300),id=>{const g=seeF(id);if(!g)return 1e9;let c=dist(g,f);if(s.jail.length&&dist(g,L)<300)c*=.55;return c},{share:"cop:",shareW:380});
    if(!tg){
      // where did I last see / hear a thief? go there
      let lead=null,ld=1e9;for(const id of thieves){if(now<(s.imm[id]||0)-300)continue;const q=ffeet(id);if(q&&dist(q,f)<420){lead=q;break}const m=ai.tm[id];if(m&&pn-m.t<6000){const d=dist(m,f);if(d<ld){ld=d;lead=m}}}
      if(lead&&dist(lead,f)>40){aiOf(b).lbl="추적(흔적)";tdSteer(b,lead.x,lead.y,{near:20});return}
      const rooms=(M.rooms||[]).map(r=>({x:(r.x+r.w/2)*MG_T,y:(r.y+r.h/2)*MG_T}));
      if(!ai.pw||dist(ai.pw,f)<60||pn>(ai.pwT||0)||b.br.blk){b.br.blk=0;const mates=s.cp.filter(p=>p!==myPeer).map(ffeet).filter(Boolean);
        const opts=rooms.filter(r=>tdFree(M,r.x,r.y,FR)).map(r=>({r,s:Math.min(900,...mates.map(m=>dist(m,r)),900)-Math.abs(dist(r,f)-500)*.4+Math.random()*200}));opts.sort((a,c)=>c.s-a.s);
        ai.pw=opts[0]?opts[0].r:{x:L.x+(Math.random()-.5)*600,y:L.y+(Math.random()-.5)*400};ai.pwT=pn+9000}
      aiOf(b).lbl="순찰";tdSteer(b,ai.pw.x,ai.pw.y,{near:30});return}
    // a teammate is already on this one and closer: cut off the side it will run to instead of trailing behind
    const tgF=seeF(tg),mate=tgF&&copsHere.filter(p=>p!==myPeer).map(p=>ffeet(p)).filter(Boolean).find(q=>dist(q,tgF)<dist(f,tgF)&&dist(q,tgF)<320);
    if(mate&&dist(f,tgF)>120){const ux=(tgF.x-mate.x)/(dist(tgF,mate)||1),uy=(tgF.y-mate.y)/(dist(tgF,mate)||1),cx=tgF.x+ux*150,cy=tgF.y+uy*150;
      if(tdFree(M,cx,cy,FR)){aiOf(b).lbl="퇴로 차단→"+peerName(tg);tdSteer(b,cx,cy,{near:8});tStrike(b,tg,{range:165});return}}
    aiOf(b).lbl="체포→"+peerName(tg);tChase(b,tg);tStrike(b,tg,{range:165});return}

// --- 🧟 좀비: zombies split up and cut people off; people keep the old hide/flee smarts but dash on purpose ---
botAI("zombie",(b,k,dt,now)=>{const M=tdMap(),f=feet(me.x,me.y),ps=allPeers(),old=AI_OLD.zombie;
  if(isZ(myPeer)){const hu=ps.filter(p=>!isZ(p)&&!isHid(p)&&p!==myPeer);
    const t=aiTarget(b,"z",hu,id=>{const g=seeF(id);if(!g)return 1e9;const d=dist(g,f);return d>(window.ZSEE||340)?1e9:d},{share:"zb:",shareW:260});
    if(t==null){aiOf(b).lbl="수색";old(b,dt,now);if(grabQueued&&!nearSpot(M,f))grabQueued=false;shoveQueued=false;return}aiOf(b).lbl="사냥→"+peerName(t);tChase(b,t);tStrike(b,t,{range:150});return}
  if(isHid(myPeer)){aiOf(b).lbl="숨음";return}
  const zs=ps.filter(p=>isZ(p));const zp=zs.map(seeF).filter(z=>z&&dist(z,f)<480);
  // jumping into a bin with a zombie watching is a trap: run the long way round, hide only once out of its sight
  const seen=zp.some(z=>dist(z,f)<360&&losClear(M,z.x,z.y,f.x,f.y));
  if(zp.length&&(seen||zp.some(z=>dist(z,f)<260))){b.br.spk=undefined;aiOf(b).lbl="도망";tEvadeGrid(b,zp,{far:true,dash:true,dashAt:150});if(!tdJoy||Math.hypot(tdJoy.x,tdJoy.y)<.3){aiOf(b).eg=null;tEvade(b,zp,{})}}
  else{old(b,dt,now);if(grabQueued&&!nearSpot(M,f))grabQueued=false;shoveQueued=false;aiOf(b).lbl="생존"}
  let nd=1e9,nz=null;for(const z of zp){const d=dist(z,f);if(d<nd){nd=d;nz=z}}
  if(nz&&nd<120&&!nearSpot(M,f)&&aiCan.dash()){const cl=((f.x-nz.x)*nz.vx+(f.y-nz.y)*nz.vy)/(nd||1);if(cl>60||nd<80)aiPress(b,"grab",{aim:()=>({x:f.x*2-nz.x+(Math.random()-.5)*60,y:f.y*2-nz.y+(Math.random()-.5)*60})})}});

// --- 🚗 범퍼카: hit them from the centre side so they fly out; jump a car that's coming at me ---
botAI("bumper",(b,k)=>{const f=feet(me.x,me.y),r=bumpR(),dc=Math.hypot(f.x-BC.x,f.y-BC.y),ids=aliveIds();
  if(tDodge(b,ids,{speed:480,jump:true})){aiOf(b).lbl="회피";return}
  if(dc>r-80){aiOf(b).lbl="중앙 복귀";tdSteer(b,BC.x,BC.y);if(dc>r-35&&aiCan.dash())aiPress(b,"grab",{aim:()=>BC});return}
  const t=aiTarget(b,"t",ids,id=>{const g=seeF(id);if(!g)return 1e9;return dist(g,f)-Math.hypot(g.x-BC.x,g.y-BC.y)*.5});if(!t){tdSteer(b,BC.x,BC.y,{near:30});return}
  const g=seeF(t),ox=g.x-BC.x,oy=g.y-BC.y,ol=Math.hypot(ox,oy)||1,d=dist(g,f),lined=((g.x-f.x)*ox+(g.y-f.y)*oy)/(ol*(d||1))>.35;
  aiOf(b).lbl=lined?"밀어내기":"각 잡기";if(lined){tChase(b,t);tStrike(b,t,{range:175,los:false,ok:(gg,ff)=>((gg.x-ff.x)*ox+(gg.y-ff.y)*oy)>0})}else tdSteer(b,g.x-ox/ol*70,g.y-oy/ol*70)});

// --- ⚔ 오징어 결투장: legacy positioning (head + inner side) with presses on purpose ---
botAI("sqduel",(b,k,dt,now)=>{AI_OLD.sqduel(b,dt,now);aiStrip();jumpQueued=false;const s=G.sd2;if(!s)return;const f=feet(me.x,me.y),sc=sdScale(),ids=sqAlive().filter(p=>p!==myPeer);
  if(tDodge(b,ids,{speed:480,jump:true})){aiOf(b).lbl="회피";return}
  const t=aiTarget(b,"t",ids,id=>{const g=seeF(id);return g?dist(g,f):1e9});if(!t)return;
  if(tStrike(b,t,{key:"shove",range:84})){aiOf(b).lbl="밀치기";return}
  aiOf(b).lbl="돌진 각";tStrike(b,t,{range:150,ok:(g,ff,d)=>sdOn({x:ff.x+(g.x-ff.x)/d*200,y:ff.y+(g.y-ff.y)/d*200},sc)})},{td:true});

// --- 🏆 배틀로얄 (탑다운): loot in the grace period, race for supply crates, fight with an edge, hunt when there's nothing left
// to pick up (never camp in one spot), back off at 1 HP, stay out of the storm ---
const BR_POW={fist:0,sword:1.5,ham:1.4,bomb:.9,sling:.9,shot:1.6,boom:1.1,gun:1.9};
botAI("brt",(b,k)=>{const s=G.br,ai=aiOf(b),t=performance.now();if(!s)return;const M=tdMap(),f=feet(me.x,me.y),inv=brInv(myPeer),hp=brHp(myPeer),z=brtZone(),now=nowMs(),grace=now<(s.gr||0);
  const inZ=(x,y,m)=>!z||Math.hypot(x-z.x,y-z.y)<z.r-(m||0);
  const foes=sqAlive().filter(p=>p!==myPeer).map(p=>({p,g:seeF(p)})).filter(x=>x.g).sort((a,c)=>dist(a.g,f)-dist(c.g,f));
  const val=it=>it.k==="heart"?(hp<BRC.HP?1+(BRC.HP-hp)*.9:-1):it.k==="shield"?(inv.sh?-1:1.4):it.k==="shoe"?(inv.sp<2?.7:-1):it.k==="wing"?.3:
    (inv.w==="fist"?1+BR_POW[it.k]:inv.w===it.k?(inv.a<=3?1:.2):BR_POW[it.k]>BR_POW[inv.w]?.9:-1);
  // an item the bot has been walking at for 6 s without getting it (unreachable spot) is dropped from the list
  const bad=ai.bad||(ai.bad=new Set());if(ai.fi&&ai.fi.id!==undefined){if(!s.it.some(x=>x.i===ai.fi.id))ai.fi=null;else if(t-ai.fi.t>6000){bad.add(ai.fi.id);ai.fi=null}}
  const items=s.it.filter(it=>!bad.has(it.i)).map(it=>{const v=val(it),d=dist(it,f),rival=foes.some(x=>dist(x.g,it)<d*.7&&dist(x.g,it)<200);return{it,s:v<0||!inZ(it.x,it.y,30)||rival?-1:v*320/(d+110)}}).sort((a,c)=>c.s-a.s);
  const t0=foes[0],td=t0?dist(t0.g,f):1e9,their=t0?brInv(t0.p):null,adv=t0?(hp-brHp(t0.p))*.45+(BR_POW[inv.w]||0)-(BR_POW[their.w]||0)+(inv.sh?.4:0)-(their.sh?.4:0):0;
  const gun=inv.w==="gun",ranged=["sling","bomb","gun","shot","boom"].includes(inv.w),
    R=gun?[90,300]:inv.w==="sling"?[170,420]:inv.w==="shot"?[0,200]:inv.w==="boom"?[110,340]:inv.w==="bomb"?[140,240]:inv.w==="sword"?[0,BRT.SW.r*1.05]:[0,brMelee(inv.w).r*1.45];
  // keyboard players can only shoot along 8 directions: line the shot up first
  const kb=!b.ps||b.ps.kb,off=g=>{const a=Math.atan2(g.y-f.y,g.x-f.x),q=Math.round(a/(Math.PI/4))*(Math.PI/4);return{miss:dist(g,f)*Math.abs(Math.sin(a-q)),q}};
  const fire=()=>{if(!t0||t<(ai.nf||0))return;const g=t0.g,d=dist(g,f);if(d>R[1]+(ranged?30:0)||!losClear(M,f.x,f.y-14,g.x,g.y-14))return;if(ranged&&kb&&off(g).miss>(gun||inv.w==="shot"?30:20))return;
    const Wv={gun:BRT.GUN,shot:BRT.SG,boom:BRT.BO,sling:BRT.SL}[inv.w],lead=ranged&&Wv?d/Wv.v*k.pred:k.motor/1000*k.pred;ai.nf=t+(Wv?Wv.cd:inv.w==="bomb"?650:brMelee(inv.w).cd)+40;
    aiPress(b,"grab",{aim:()=>{const q=seeF(t0.p);return q?{x:q.x+q.vx*lead,y:q.y+q.vy*lead}:g}})};
  const drop=s.dr,dd=drop?dist(drop,f):1e9,dropRace=drop?foes.filter(x=>dist(x.g,drop)<dd*.8).length:0;
  // somewhere to go when there's nothing better: a fresh point inside the circle every few seconds
  if(!ai.rm||t>=ai.rmT||dist(ai.rm,f)<60){ai.rmT=t+3500+Math.random()*2500;let pt=null;for(let tr=0;tr<20&&!pt;tr++){const a=Math.random()*Math.PI*2,r=Math.random()*(z?z.r*.7:400),x=(z?z.x:f.x)+Math.cos(a)*r,y=(z?z.y:f.y)+Math.sin(a)*r;if(tdFree(M,x,y,FR+6))pt={x,y}}ai.rm=pt||{x:f.x,y:f.y}}
  aiChoose(b,[
    {k:"폭풍 피하기",s:z&&!inZ(f.x,f.y,50)?9:-1,run:()=>tdSteer(b,z.x,z.y,{near:40})},
    items[0]&&{k:"파밍",s:items[0].s*(grace?2:1),run:()=>{if(!ai.fi||ai.fi.id!==items[0].it.i)ai.fi={id:items[0].it.i,t};tdSteer(b,items[0].it.x,items[0].it.y,{near:0});if(!grace&&td<R[1]+20)fire()}},
    drop&&{k:"보급 상자",s:dd<900&&(dropRace===0||adv>0||gun)?1.6+(inv.w==="fist"?.6:0)-dd/1400:-1,run:()=>{const w=performance.now()/700+aiHash(b.id);tdSteer(b,drop.x+(dd<90?Math.cos(w)*45:0),drop.y+(dd<90?Math.sin(w)*30:0),{near:0});if(td<R[1]+20)fire()}},
    t0&&{k:"교전",s:grace?-1:1.1+adv*.5-(td>520?1.2:0),run:()=>{const g=t0.g;
      if(ranged){if(td>R[1])tdSteer(b,g.x,g.y,{near:0});else if(td<R[0])tEvade(b,[g]);else if(kb&&off(g).miss>20){const q=off(g).q;tdSteer(b,g.x-Math.cos(q)*td,g.y-Math.sin(q)*td,{near:4})}else{const dx=(g.x-f.x)/td,dy=(g.y-f.y)/td,sd=(aiHash(b.id)&1)?1:-1;tdJoy={x:-dy*sd*.5,y:dx*sd*.5}}}
      else tChase(b,t0.p);fire()}},
    // nobody close and nothing to loot: go find someone (careful if behind), instead of standing around
    t0&&{k:"사냥",s:grace||(now-G.st<45000&&sqAlive().length>3)?-1:.55+adv*.2,run:()=>{const g=t0.g;tdSteer(b,g.x,g.y,{near:R[1]*.8});fire()}},
    t0&&{k:"후퇴",s:!grace&&hp<=1&&td<320&&adv<0?2.6:-1,run:()=>{tEvade(b,foes.slice(0,3).map(x=>x.g),{score:(x,y)=>inZ(x,y,40)?0:-900});fire()}},
    {k:"돌아다니기",s:.3,run:()=>{tdSteer(b,ai.rm.x,ai.rm.y,{near:20});fire()}}].filter(Boolean))});
// --- 🏆 배틀로얄 (플랫포머) ---
botAI("bp",(b,k,dt,now)=>{AI_OLD.bp(b,dt,now);aiStrip();const s=G.bp2;if(!s)return;const inv=brInv(myPeer),ids=aliveIds(),ai=aiOf(b),t=performance.now();
  const tg=aiTarget(b,"t",ids,id=>{const p=seeP(id);return p?Math.abs(p.x-me.x)+Math.abs(p.y-me.y)*2:1e9});if(!tg)return;const p=seeP(tg);
  if(pDodge(b,ids)){ai.lbl="회피";return}
  if(inv.w==="gun"){if(Math.abs(p.y-me.y)<34&&Math.abs(p.x-me.x)<700&&t>=(ai.nf||0)){ai.nf=t+BRC.IV+60;ai.lbl="사격";aiPress(b,"grab",{face:Math.sign(p.x-me.x)||me.f})}return}
  if(inv.w==="bomb"){const dx=Math.abs(p.x-me.x);if(dx<380&&dx>120&&me.onGround&&t>=(ai.nf||0)){ai.nf=t+BRC.IV+200;ai.lbl="투척";aiPress(b,"grab",{face:Math.sign(p.x-me.x)||me.f})}}
  if(!pStrike(b,tg,{range:inv.w==="ham"?84:66}))pStomp(b,tg);ai.lbl=ai.lbl||"싸움"});

// --- 🎨 땅따먹기: sweep the biggest patch that isn't mine (the leader's paint counts extra), race for items I can reach first ---
botAI("paint",(b,k)=>{const s=G.pn,ai=aiOf(b);if(!s)return;const f=feet(me.x,me.y),mine=pnCh(myPeer),e=(Date.now()-G.st)/1000,t=performance.now();
  const sc=pnCount(s),lead=Object.keys(sc).filter(p=>p!==myPeer).sort((a,c)=>(sc[c]|0)-(sc[a]|0))[0],leadCh=lead?pnCh(lead):null;
  const rivals=aliveIds().map(seeF).filter(Boolean);
  const items=pnBombs().filter(bm=>e>=bm.t&&e<bm.t+11.5&&!s.bt.includes(bm.k)).map(bm=>{const md=Math.hypot(bm.x-f.x,bm.y-f.y),od=rivals.reduce((m,r)=>Math.min(m,Math.hypot(bm.x-r.x,bm.y-r.y)),1e9);
    const v=bm.ty==="bomb"?2.6:bm.ty==="ice"?2.2:bm.ty==="roll"?2:1.4;return{bm,s:md<od*1.1+40||md<160?v*500/(md+120):-1}}).sort((a,c)=>c.s-a.s);
  if(!ai.pt||t>=ai.ptT||s.s[ai.pt]===mine){ai.ptT=t+k.think*2.5;const c0=Math.floor(f.x/PT),r0=Math.floor((f.y-PY)/PT);let best=-1,bs=-1e9;
    const val=i=>{const ch=s.s[i];return ch===mine?0:ch==="."?1:ch===leadCh?1.6:1.3};
    for(let r=Math.max(0,r0-7);r<Math.min(PR2,r0+8);r++)for(let c=Math.max(0,c0-7);c<Math.min(PC,c0+8);c++){const i=r*PC+c;if(s.s[i]===mine)continue;
      let v=0;for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){const rr=r+dr,cc=c+dc;if(rr>=0&&rr<PR2&&cc>=0&&cc<PC)v+=val(rr*PC+cc)}
      const d=Math.hypot(c-c0,r-r0),fw=ai.pd?((c-c0)*ai.pd.x+(r-r0)*ai.pd.y)/(d||1):0,sc2=v/(1.2+d*.35)+fw*.35;if(sc2>bs){bs=sc2;best=i}}
    ai.pt=best<0?Math.floor(Math.random()*PC*PR2):best}
  const tx=(ai.pt%PC)*PT+PT/2,ty=PY+(ai.pt/PC|0)*PT+PT/2;
  aiChoose(b,[items[0]&&items[0].s>0&&{k:"아이템",s:items[0].s,run:()=>{const bm=items[0].bm;tdSteer(b,bm.x,bm.y,{near:0});if(Math.hypot(bm.x-f.x,bm.y-f.y)>200&&aiCan.dash())aiPress(b,"grab",{aim:()=>bm})}},
    {k:"칠하기",s:1.6,run:()=>{ai.pd={x:Math.sign(tx-f.x),y:Math.sign(ty-f.y)};tdSteer(b,tx,ty,{near:4})}}].filter(Boolean));
  // a shove on a rival who is painting next to me slows them; only when it lands
  const near=aliveIds().find(id=>{const g=seeF(id);return g&&dist(g,f)<80});if(near&&k.s>.35)tStrike(b,near,{key:"shove",range:84})});

// ---------- 자동 난이도: after each game, a person on top → bots get sharper; bots sweeping the top → ease off ----------
let aiSeenEnd=-1;
function aiAutoTune(){if(!isHost||!G.opt.ba||G.ph!=="end"||!G.res||aiSeenEnd===G.r)return;aiSeenEnd=G.r;const L=(G.res.l||[]).map(x=>x&&x.n),bn=new Set((G.bots||[]).map(r=>r.n));
  if(!L.length||!bn.size||L.every(n=>bn.has(n)))return;const hi=L.findIndex(n=>!bn.has(n)),frac=hi/Math.max(1,L.length-1);
  aiAuto=clamp(aiAuto+(hi===0?.07:frac>.5?-.07:frac>.25?-.03:0),.22,.97);const lv=aiAuto<.46?0:aiAuto<.76?1:2;if(G.opt.bl!==lv){G.opt.bl=lv;pushPresence(true)}}

// ---------- hook into the bot loop ----------
const _botsFrameAI=botsFrame;botsFrame=function(dt,now){if(isHost&&BOTS.size){aiFrame++;aiRecord();aiAutoTune()}_botsFrameAI(dt,now)};
const _hostOptAI=hostOpt;hostOpt=function(k,v){if(k==="bl")G.opt.ba=0;_hostOptAI(k,v)};
const _rpAI=renderPanel;renderPanel=function(){_rpAI();const seg=document.querySelector("#panelBody .botsec .seg");if(!seg||seg.querySelector(".auto"))return;
  const a=el("button",{class:"auto"+(G.opt.ba?" on":""),title:"사람 성적에 맞춰 실력이 자동으로 바뀜",onclick:()=>{if(!isHost)return;G.opt.ba=1;pushPresence(true);uiDirty();panelKey=""}},"자동");
  if(G.opt.ba)seg.querySelectorAll("button").forEach(x=>{if(x!==a)x.classList.remove("on")});seg.append(a)};
// console helpers
window.aiDebug=()=>[...BOTS.values()].map(b=>({bot:b.me.name,skill:+(aiSk(b).s.toFixed(2)),doing:(b.br.ai&&b.br.ai.lbl)||"-"}));
window.aiLegacy=on=>{aiUseLegacy=!!on;return aiUseLegacy};

// --- ⚽ 축구: legacy positioning, but the kick goes off the moment the ball is on my foot and between me and their goal ---
botAI("soccer",(b,k,dt,now)=>{AI_OLD.soccer(b,dt,now);grabQueued=false;const t=G.tm[myPeer]|0,dir=t===0?1:-1,cx=cxOf(me),bx=ball.x,by=ball.y;
  const onSide=(cx-bx)*dir<0,near=Math.abs(bx-cx)<62&&Math.abs(by-(me.y+PH/2))<62;aiOf(b).lbl=near?"슛 각":onSide?"드리블":"뒤로 돌기";
  // kick only while the ball is still on my foot (a late J next to a player would grab them instead)
  const ai=aiOf(b),tn=performance.now();if(onSide&&near&&G.win<0&&!me.holding){ai.kk=ai.kk||tn;if(tn-ai.kk>=k.motor){ai.kk=0;me.f=dir;grabQueued=true}}else ai.kk=0;
  if(me.holding&&!near){me.f=dir;grabQueued=true}});
