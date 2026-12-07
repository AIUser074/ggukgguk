"use strict";
// ---------- more platformer modes (꼬리잡기, 줄넘기, 운석 생존), spectating, party mode ----------
XKEYS.push("tl");XTOPICS.push("tsteal");
Object.assign(XOPT,{tt2:45,pr:5});G.opt=Object.assign({},XOPT,G.opt);

// ================= 🦊 꼬리잡기 =================
function drawTail(p,t,blink){const q=posOf(p);if(!q)return;const f=p===myPeer?me.f:(others.get(p)?.p?.f||1),bx=q.x+PW/2-f*(PW/2-4),by=q.y+PH-18;
  if(blink&&Math.floor(t*10)%2)return;
  for(let i=6;i>=0;i--){const x=bx-f*i*8,y=by+Math.sin(t*12+i*.9)*4-i*1.5,r=9-i*.6;
    ctx.fillStyle="#000";ctx.beginPath();ctx.arc(x,y,r+2,0,7);ctx.fill();ctx.fillStyle=i>=5?"#fff":"#ff8a2a";ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill()}}
addMode("tail",{name:"꼬리잡기",icon:"🦊",desc:"꼬리 뺏고 끝까지 지키기",min:2,maps:true,
  opts:[{k:"tt2",label:"시간",vals:[30,45,60],fmt:v=>v+"초"}],keys:["🦊 꼬리 단 사람한테 몸으로 부딪혀서 뺏어!"]},{key:"tl",
  start(){const ps=shuffled(allPeers()),h={};ps.slice(0,Math.max(1,Math.floor(ps.length/2))).forEach(p=>h[p]=1);
    G.tl={h,cd:{},t:{},end:G.st+([30,45,60].includes(G.opt.tt2)?G.opt.tt2:45)*1000,ev:null}},
  host(){const s=G.tl;if(!s)return;const now=Date.now();if(now<G.st)return;const ps=allPeers();
    for(const p of Object.keys(s.h))if(!ps.includes(p)){delete s.h[p];const free=ps.filter(q=>!s.h[q]);if(free.length)s.h[free[Math.floor(Math.random()*free.length)]]=1}
    for(const p in s.h)s.t[p]=Math.round((s.t[p]||0)+lastDt*1000);
    if(now>=s.end){const ids=ps.slice().sort((a,b)=>(s.h[b]?1:0)-(s.h[a]?1:0)||(s.t[b]||0)-(s.t[a]||0));
      hostEnd(ids.map(p=>({n:peerName(p),v:(s.h[p]?"🦊 지킴 · ":"")+((s.t[p]||0)/1000).toFixed(1)+"초"})),`🦊 ${ids.filter(p=>s.h[p]).map(peerName).join(", ")} 승리!`)}},
  on(topic,from,d){const s=G.tl,now=Date.now();if(topic!=="tsteal"||!s||now<G.st)return;const v=String(d.v||"");
    if(s.h[from]||!s.h[v]||now<(s.cd[v]||0))return;delete s.h[v];s.h[from]=1;s.cd[from]=now+1500;s.ev={by:from,v,at:now}},
  round(){placeMe(spawnPoint())},
  tick(dt,now){const s=G.tl;if(!s||!playing())return;
    if(s.ev&&s.ev.at!==xtL.ev){xtL.ev=s.ev.at;const q=posOf(s.ev.v);if(q)popup(q.x+PW/2,q.y-20,"뺏겼다!","#ff8a2a");
      toast(s.ev.by===myPeer?"🦊 꼬리 뺏었다! 지켜!":s.ev.v===myPeer?"😱 꼬리 뺏겼어! 다시 뺏어":`🦊 ${peerName(s.ev.by)} 꼬리 획득`);if(typeof sfx==="function")sfx(s.ev.by===myPeer?"power":"grab")}
    if(!s.h[myPeer]&&now-xtReq>250)for(const [p] of others)if(s.h[p]&&Date.now()>=(s.cd[p]||0)&&touching(p)){xtReq=now;toHost("tsteal",{v:p});break}},
  deco(t){const s=G.tl;if(!s)return;for(const p in s.h)drawTail(p,t,Date.now()<(s.cd[p]||0))},
  overlay(){const s=G.tl;if(!s)return;timerText(s.end);const sc={};for(const p of allPeers())sc[p]=s.t[p]||0;board(sc,v=>(v/1000).toFixed(1)+"초",70);
    const prot=Date.now()<(s.cd[myPeer]||0);
    hint(s.h[myPeer]?(prot?"🦊 잠깐 무적! 도망가":"🦊 꼬리 지켜! 도망쳐"):"🦊 꼬리 단 사람한테 부딪혀서 뺏어!",s.h[myPeer]?"#ff8a2a":undefined)}
});

// ================= 🪢 줄넘기 (sweeping bars: jump the low one, stay down for the high one) =================
const ROPE_LOW=[644,676],ROPE_HIGH=[548,600];
const ropeArena={id:"rope",w:W,sky:["#3a1f5a","#ff9a6a"],top:"#ffcf3d",gnd:["#2a1a40","#ffcf3d"],plats:[{x:0,y:680,w:W,h:40,ground:true}],
  spawn(){return{x:360+Math.random()*560,y:680-PH}},
  bg(t){ctx.fillStyle="rgba(255,255,255,.08)";for(let i=0;i<12;i++)ctx.fillRect(i*110+20,150+(i%3)*40,60,8);
    for(const x of [30,W-30]){ctx.fillStyle="#000";ctx.fillRect(x-9,420,18,260);ctx.fillStyle="#8a6a4a";ctx.fillRect(x-6,423,12,257)}}};
function ropeSweeps(){if(xtL.rs&&xtL.rsd===G.sd)return xtL.rs;const R=rng(G.sd||5),L=[];let t=3;
  for(let k=0;k<500&&t<420;k++){const d=Math.max(.7,2.4-k*.06),gap=Math.max(.3,.9-k*.025),hi=k>3&&R()<Math.min(.4,.12+k*.012);L.push({k,s:t,d,dir:R()<.5?1:-1,hi});t+=d+gap}
  xtL.rs=L;xtL.rsd=G.sd;return L}
function ropeNow(t){for(const r of ropeSweeps()){if(t<r.s)return{next:r,warn:t>r.s-.8};if(t<r.s+r.d){const u=(t-r.s)/r.d;return{cur:r,x:r.dir>0?-40+u*(W+80):W+40-u*(W+80)}}}return{}}
addMode("rope",{name:"줄넘기",icon:"🪢",desc:"낮은 건 점프, 높은 건 가만히! 끝까지 버티기",min:1,elim:true,opts:[],
  keys:["🪢 바닥 통나무는 ",{k:"jump"}," · 높은 봉은 점프 금지!"]},{key:"rp",
  arena(){return ropeArena},
  host(){const now=Date.now();if(now<G.st)return;const alive=allPeers().filter(p=>!G.out.includes(p));
    if(G.n0>=2?alive.length<=1:alive.length===0)elimOver(alive,"🪢");else if(now-G.st>240000)elimOver(alive,"🪢")},
  round(){placeMe(ropeArena.spawn())},
  tick(dt,now){if(!playing()||isOut(myPeer)||now<(xtL.inv||0))return;const st=ropeNow((Date.now()-G.st)/1000);if(!st.cur)return;
    const band=st.cur.hi?ROPE_HIGH:ROPE_LOW;
    if(me.x+PW-6>st.x-14&&me.x+6<st.x+14&&me.y+PH>band[0]&&me.y<band[1]){xtL.inv=now+2000;toHost("hit",{});
      me.vx=st.cur.dir*700;me.vy=-650;me.s="tumble";me.until=performance.now()+5000;me.onGround=false}},
  deco(t){if(G.ph!=="play")return;const st=ropeNow((Date.now()-G.st)/1000);if(!st.cur)return;const r=st.cur,x=st.x;
    ctx.fillStyle="rgba(255,255,255,.25)";for(let i=1;i<5;i++)ctx.fillRect(x-r.dir*i*26-3,r.hi?560:648,6,r.hi?36:26);
    if(r.hi){ctx.strokeStyle="#000";ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,ROPE_HIGH[0]);ctx.stroke();ctx.strokeStyle="#c0c0d0";ctx.lineWidth=3;ctx.stroke();
      ctx.fillStyle="#000";roundRect(ctx,x-18,ROPE_HIGH[0]-3,36,ROPE_HIGH[1]-ROPE_HIGH[0]+6,8);ctx.fill();ctx.fillStyle="#c45cff";roundRect(ctx,x-15,ROPE_HIGH[0],30,ROPE_HIGH[1]-ROPE_HIGH[0],6);ctx.fill()}
    else{const y=660;ctx.save();ctx.translate(x,y);ctx.rotate(r.dir*t*9);ctx.fillStyle="#000";ctx.beginPath();ctx.arc(0,0,19,0,7);ctx.fill();ctx.fillStyle="#a0602a";ctx.beginPath();ctx.arc(0,0,16,0,7);ctx.fill();
      ctx.strokeStyle="#6a3a14";ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,9,0,5);ctx.stroke();ctx.restore()}},
  overlay(){const t=(Date.now()-G.st)/1000,st=ropeNow(t),alive=allPeers().filter(p=>!isOut(p)).length,n=(st.cur||st.next||{k:0}).k+1;
    ctx.textAlign="left";outlined(ctx,`🪢 생존 ${alive}명 · ${n}번째`,16,36,"#f4eefc",22);
    const r=st.next&&st.warn?st.next:st.cur;
    if(r){const hi=r.hi,left=r.dir>0,ax=left?60:W-60,bl=Math.floor(Date.now()/120)%2;
      if(st.warn){ctx.fillStyle=hi?"#c45cff":"#ff8a2a";ctx.beginPath();const y=hi?574:640;ctx.moveTo(ax+(left?30:-30),y);ctx.lineTo(ax-(left?20:-20),y-26);ctx.lineTo(ax-(left?20:-20),y+26);ctx.fill()}
      ctx.textAlign="center";outlined(ctx,hi?"⛔ 점프 금지!":"⬆ 점프!",W/2,200,hi?(bl?"#c45cff":"#fff"):(bl?"#ff8a2a":"#fff"),48,FONT_D,8)}
    if(isOut(myPeer))hint("👻 구경 중","#a99cc8")}
});

// ================= ☄️ 운석 생존 (platforms fall away, meteors knock you around) =================
const metArena=(()=>{const P=[{x:60,y:600,w:200},{x:340,y:600,w:200},{x:740,y:600,w:200},{x:1020,y:600,w:200},
  {x:190,y:450,w:180},{x:550,y:470,w:180},{x:910,y:450,w:180},{x:70,y:300,w:150},{x:390,y:310,w:150},{x:740,y:310,w:150},{x:1060,y:300,w:150},{x:560,y:180,w:160}].map(p=>Object.assign(p,{h:20}));
  return{id:"meteor",w:W,sky:["#120818","#4a1020"],top:"#b08070",pit:1,plats:P,
    spawn(){const ok=P.filter(p=>!p.broken&&!p.warn);const p=ok[Math.floor(Math.random()*ok.length)]||P[0];return{x:p.x+p.w/2-PW/2,y:p.y-PH}},
    bg(t){const g=ctx.createLinearGradient(0,H-70,0,H);g.addColorStop(0,"#ff9a2a");g.addColorStop(1,"#a0100a");ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(0,H);
      for(let sx=0;sx<=W;sx+=16)ctx.lineTo(sx,H-44-Math.sin(sx*.025+t*2.5)*6);ctx.lineTo(W,H);ctx.fill();
      ctx.fillStyle="rgba(255,150,80,.08)";for(let i=0;i<20;i++){const x=(i*137+t*15)%W,y=(i*71)%(H-120);ctx.fillRect(x,y,3,3)}},
    plat(p,x,y,t){if(p.broken)return true;const sh=p.warn?Math.sin(t*70)*3:0,c=p.warn&&Math.floor(t*12)%2?"#ff5a3a":"#7a5a50";
      ctx.fillStyle="#000";roundRect(ctx,x+sh-2,y-2,p.w+4,p.h+8,8);ctx.fill();ctx.fillStyle=c;roundRect(ctx,x+sh,y,p.w,p.h,7);ctx.fill();
      ctx.fillStyle="rgba(0,0,0,.25)";for(let i=x+14;i<x+p.w-10;i+=30)ctx.fillRect(i+sh,y+6,14,5);return true}}})();
function metPlan(){if(xtL.mp&&xtL.mpd===G.sd)return xtL.mp;const R=rng((G.sd||3)*13+1),P=metArena.plats,ord=P.map((_,i)=>i).filter(i=>i!==11&&i!==5);
  for(let i=ord.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[ord[i],ord[j]]=[ord[j],ord[i]]}
  const brk=[];let t=9;for(const i of ord){brk.push({i,t});t+=Math.max(3,6-brk.length*.3)}brk.push({i:5,t:t+4}); // the top one stays: last stand
  const mets=[];t=4;for(let k=0;k<600&&t<300;k++){mets.push({t,x:Math.round(60+R()*(W-120))});t+=Math.max(.4,1.6-k*.025)}
  xtL.mp={brk,mets};xtL.mpd=G.sd;xtL.mi=0;return xtL.mp}
function metGround(x){let y=H+40;for(const p of metArena.plats)if(!p.broken&&x>=p.x&&x<=p.x+p.w&&p.y<y)y=p.y;return y}
addMode("meteor",{name:"운석 생존",icon:"☄️",desc:"발판은 무너지고 운석이 쏟아져, 끝까지 버티기",min:1,elim:true,opts:[],
  keys:["☄️ 그림자 피하고 무너지는 발판에서 탈출!"]},{key:"mt",
  arena(){return metArena},
  host(){const now=Date.now();if(now<G.st)return;const alive=allPeers().filter(p=>!G.out.includes(p));
    if(G.n0>=2?alive.length<=1:alive.length===0)elimOver(alive,"☄️");else if(now-G.st>240000)elimOver(alive,"☄️")},
  round(){for(const p of metArena.plats){p.broken=false;p.warn=false}metPlan();placeMe(metArena.spawn())},
  tick(dt,now){const plan=metPlan(),t=(Date.now()-G.st)/1000;
    for(const b of plan.brk){const p=metArena.plats[b.i];p.warn=t>=b.t-1.6&&t<b.t;p.broken=t>=b.t}
    while(xtL.mi<plan.mets.length&&plan.mets[xtL.mi].t<=t){const m=plan.mets[xtL.mi++];if(t-m.t>.5)continue;const gy=metGround(m.x);
      const cx=me.x+PW/2,cy=me.y+PH;if(playing()&&!isOut(myPeer)&&Math.abs(cx-m.x)<80&&Math.abs(cy-gy)<90){me.vx=(cx>=m.x?1:-1)*720;me.vy=-560;me.s="tumble";me.until=performance.now()+5000;me.onGround=false;boom(m.x,Math.min(gy,H-40))}
      else if(gy<H){stars(m.x,gy);if(Math.abs(cx-m.x)<500&&typeof sfx==="function")sfx("boom",.4)}}
    if(!playing()||isOut(myPeer))return;
    if(me.y>H+30&&now-xtReq>400){xtReq=now;toHost("fall",{})}},
  deco(tt){if(G.ph!=="play")return;const plan=metPlan(),t=(Date.now()-G.st)/1000;
    for(let k=Math.max(0,(xtL.mi|0)-2);k<plan.mets.length;k++){const m=plan.mets[k];if(m.t>t+1.2)break;const u=(t-(m.t-1.2))/1.2;if(u<0||u>1.05)continue;const gy=Math.min(metGround(m.x),H-40);
      ctx.fillStyle=`rgba(255,40,40,${.2+.4*u})`;ctx.beginPath();ctx.ellipse(m.x,gy,20+60*u,8+6*u,0,0,7);ctx.fill(); // shadow grows: get out!
      if(u>.55){const f=(u-.55)/.45,y=-80+(gy+80)*f*f;ctx.fillStyle="rgba(255,160,40,.5)";ctx.beginPath();ctx.moveTo(m.x-14,y-10);ctx.lineTo(m.x+14,y-10);ctx.lineTo(m.x,y-90);ctx.fill();
        ctx.fillStyle="#000";ctx.beginPath();ctx.arc(m.x,y,22,0,7);ctx.fill();ctx.fillStyle="#6a4a3a";ctx.beginPath();ctx.arc(m.x,y,19,0,7);ctx.fill();ctx.fillStyle="#ff8a2a";ctx.beginPath();ctx.arc(m.x-5,y-5,7,0,7);ctx.fill()}}},
  overlay(){const alive=allPeers().filter(p=>!isOut(p)).length;ctx.textAlign="left";outlined(ctx,`☄️ 생존 ${alive}명 · ${((Date.now()-G.st)/1000).toFixed(1)}초`,16,36,"#f4eefc",22);
    if(isOut(myPeer))hint("👻 구경 중","#a99cc8")}
});

// ================= 👀 spectating: when I'm out (or finished the race), the camera follows someone still playing =================
const spec={i:0};let specCam=null;
function specList(){if(G.ph!=="play"||!entered)return[];
  if(ELIM[G.m]&&isOut(myPeer))return allPeers().filter(p=>p!==myPeer&&!isOut(p));
  if(G.m==="race2"&&xtL.fin){const done=new Set(((G.rc||{}).fin||[]).map(f=>f[2]));return allPeers().filter(p=>p!==myPeer&&!done.has(p))}
  return[]}
function specTarget(){const L=specList();return L.length?L[((spec.i%L.length)+L.length)%L.length]:null}
const _ucx=updateCamX;
updateCamX=function(dt){_ucx(dt);const p=specTarget(),q=p&&posOf(p),ww=worldW();if(!q||ww<=W){specCam=null;return}
  const tx=clamp(q.x+PW/2-W/2,0,ww-W);specCam=specCam===null||Math.abs(tx-specCam)>W?tx:specCam+(tx-specCam)*Math.min(1,dt*6);camX=specCam};
const _press=press;
press=function(a,down){if(down&&(a==="shove"||a==="grab")&&specList().length>1){spec.i++;return}_press(a,down)};

// ================= 🎉 파티 모드: several random platformer rounds, points by placing =================
const PARTY_MODES=["race","race2","bomb","crown","sumo","dodge","tag","hex","tail","rope","meteor","ox"],PT_PTS=[10,7,5,4,3,2,1];
MODES.party={name:"파티 모드",icon:"🎉",desc:"플랫포머 랜덤 여러 판, 등수 점수 합산",min:1,opts:[{k:"pr",label:"판 수",vals:[3,5,7],fmt:v=>v+"판"}]};
MODE_ORDER.unshift("party");MODE_KEYS.party=["🎉 판마다 등수대로 점수! 총점 1등이 우승"];
function partyNext(){const pt=G.pt,n=allPeers().length;let ok=PARTY_MODES.filter(m=>MODES[m]&&n>=MODES[m].min&&!pt.used.includes(m));
  if(!ok.length){pt.used=[pt.last];ok=PARTY_MODES.filter(m=>MODES[m]&&n>=MODES[m].min&&m!==pt.last)}
  const m=ok[Math.floor(Math.random()*ok.length)];pt.last=m;pt.used.push(m);pt.i++;G.sel=m;_hostStart();G.sel="party"}
const _hostStart=hostStart;
hostStart=function(){if(!isHost||G.ph!=="free")return;if(G.sel!=="party"){G.pt=null;return _hostStart()}
  G.pt={on:1,i:0,n:[3,5,7].includes(G.opt.pr)?G.opt.pr:5,sc:{},add:{},last:"",used:[],fin:0};partyNext()};
const _hostEnd=hostEnd;
hostEnd=function(res,title){const pt=G.pt;
  if(pt&&pt.on&&!pt.fin){const byName={};for(const p of allPeers())byName[peerName(p)]=p;pt.add={};let k=0;
    // eliminated / failed players all get 0 (no ranking among losers); players with the same result share the same rank
    const LOSE=/실패|탈락|버틴|아웃|추락|걸림|낭떠러지|못 건넘|들킴|수감|갇힘|쓰러짐|제거됨|잡힘/;let prevV=null,prevPts=0;
    for(const r of res||[]){const p=byName[r.n];if(!p)continue;const v=String(r.v||"");let pts;
      if(LOSE.test(v))pts=0;else if(v===prevV)pts=prevPts;else{pts=PT_PTS[k]??1;prevV=v;prevPts=pts}
      pt.sc[p]=(pt.sc[p]|0)+pts;pt.add[p]=pts;k++}}
  _hostEnd(res,title)};
const _hostToLobby=hostToLobby;
hostToLobby=function(){const pt=G.pt;if(!isHost||!pt||!pt.on)return _hostToLobby();
  if(G.ph==="play"||pt.fin){G.pt=null;return _hostToLobby()} // host stopped it, or the final podium is over
  if(pt.i<pt.n){_hostToLobby();partyNext();return}
  pt.fin=1;pt.add={};const ids=allPeers().sort((a,b)=>(pt.sc[b]|0)-(pt.sc[a]|0));
  G.res=null;_hostEnd(ids.map(p=>({n:peerName(p),v:(pt.sc[p]|0)+"점"})),`🎉 파티 우승: ${peerName(ids[0])}!`)};

// HUD: party standings, spectating label
const _drawHud2=drawHud;
drawHud=function(t){_drawHud2(t);
  const pt=G.pt;if(pt&&pt.on&&G.ph!=="free"){ctx.textAlign="right";outlined(ctx,pt.fin?"🎉 파티 최종 결과":`🎉 파티 ${pt.i}/${pt.n}판`,W-16,G.m==="race2"?70:36,"#ffcf3d",20,FONT_D,5);
    if(G.ph==="end"&&!pt.fin){const ids=allPeers().sort((a,b)=>(pt.sc[b]|0)-(pt.sc[a]|0));panel(W-250,60,236,34+ids.length*28);let y=88;
      ctx.textAlign="left";outlined(ctx,"총점",W-236,y,"#ffcf3d",16,FONT_D,4);y+=26;
      ids.forEach((p,i)=>{ctx.textAlign="left";outlined(ctx,`${i+1}. ${peerName(p)}`,W-236,y,p===myPeer?"#ffcf3d":"#fff",16,FONT_B,3);
        ctx.textAlign="right";outlined(ctx,`${pt.sc[p]|0}${pt.add[p]?` (+${pt.add[p]})`:""}`,W-26,y,"#5ef0c0",16,FONT_B,3);y+=28})}}
  const p=specTarget();if(p){const q=posOf(p);ctx.textAlign="center";outlined(ctx,`👀 ${peerName(p)} 관전 중${specList().length>1?" · 밀치기로 바꾸기":""}`,W/2,G.m==="race2"?96:70,"#a99cc8",20,FONT_D,5);
    if(q){const x=q.x+PW/2-camX,y=q.y-camY-78+Math.sin(t*6)*4;ctx.fillStyle="#a99cc8";ctx.beginPath();ctx.moveTo(x-10,y);ctx.lineTo(x+10,y);ctx.lineTo(x,y+12);ctx.fill()}}};

// ================= room menu: modes grouped (platformer / team / not platformer) =================
const MODE_GROUPS=[["🎉 파티",["party"]],["🏃 플랫포머 · 개인전",["race","race2","bomb","crown","sumo","dodge","tag","tail","hex","rope","meteor","ox"]],
  ["⚽ 플랫포머 · 팀전",["soccer","hoops","gems"]],["🧠 말·그림 (플랫포머 아님)",["catch","liar","liar2"]]];
document.head.append(el("style",{text:".mgh{font-family:var(--f-disp);font-weight:400;font-size:15px;color:var(--dim);margin:10px 0 6px}.mgh:first-child{margin-top:0}"}));
const _renderPanel=renderPanel;
renderPanel=function(){_renderPanel();const grid=$("panelBody").querySelector(".modes");if(!grid||grid.dataset.g)return;
  const btns=[...grid.children],byId={};MODE_ORDER.forEach((m,i)=>{if(btns[i])byId[m]=btns[i]});
  const box=el("div"),seen=new Set();
  MODE_GROUPS.forEach(([title,ids],gi)=>{let list=ids.filter(m=>byId[m]);if(gi===MODE_GROUPS.length-1)list=list.concat(MODE_ORDER.filter(m=>byId[m]&&!MODE_GROUPS.some(g=>g[1].includes(m))));
    if(!list.length)return;const g=el("div",{class:"modes"});g.dataset.g=1;for(const m of list){g.append(byId[m]);seen.add(m)}box.append(el("h4",{class:"mgh",text:title}),g)});
  grid.replaceWith(box)};
