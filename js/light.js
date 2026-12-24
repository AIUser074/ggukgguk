"use strict";
// ---------- 가벼운 파티 게임: 두더지 밟기 · 얼음땡 · 찰칵 · 풍선 지키기 · 꾹꾹 컬링 · 색깔 기억 발판 ----------
XKEYS.push("ml","fz","sn","bl","cu","mm");
XTOPICS.push("mole","ifrz","iunf","bpop");
const lsfx=(n,v)=>{if(typeof sfx==="function")sfx(n,v)};
const eSec=()=>(Date.now()-G.st)/1000;
function rankEnd(sc,fmt,icon){const ids=[...new Set([...allPeers(),...Object.keys(sc)])].filter(p=>allPeers().includes(p)).sort((a,b)=>(sc[b]||0)-(sc[a]||0));
  hostEnd(ids.map(p=>({n:peerName(p),v:fmt(sc[p]||0)})),ids.length?`${icon} ${peerName(ids[0])} 승리!`:`${icon} 끝`)}
// world → screen, for drawing on top of the characters from overlay()
const scr=(x,y)=>({x:x-camX,y:y-camY});

// ================= 🔨 두더지 밟기 (top-down) =================
Object.assign(XOPT,{mlt:30});G.opt=Object.assign({},XOPT,G.opt);
const mlLen=()=>[20,30,45,60].includes(G.opt.mlt)?G.opt.mlt:30,ML_HOLES=(()=>{const L=[];for(let r=0;r<3;r++)for(let c=0;c<4;c++)L.push({x:W/2+(c-1.5)*240,y:230+r*165});return L})();
const ML_PTS={n:1,gold:3,bomb:-2};
function mlPlan(){const ML_LEN=G.ml&&G.ml.len||mlLen();if(xtL.mlp&&xtL.mlpd===G.sd+"/"+ML_LEN)return xtL.mlp;const R=rng((G.sd||1)*41+3),L=[],busy=new Array(12).fill(0);let t=1.2,k=0;
  while(t<ML_LEN-.7){const late=t>ML_LEN-10,gap=late?.3:Math.max(.42,.72-t*.01),d=late?.95:Math.max(1.05,1.4-t*.012);
    let h=-1;for(let tr=0;tr<14;tr++){const c=Math.floor(R()*12);if(busy[c]<=t){h=c;break}}
    if(h>=0){const u=R();L.push({k:k++,h,t,d,ty:u<.12?"gold":u<.27?"bomb":"n"});busy[h]=t+d+.35}
    t+=gap*(.7+R()*.6)}
  xtL.mlp=L;xtL.mlpd=G.sd+"/"+ML_LEN;return L}
const mlUp=(m,e)=>e>=m.t&&e<m.t+m.d;
function mlHole(x,y){ // dirt mound + hole (behind the mole)
  ctx.fillStyle="rgba(0,0,0,.18)";ctx.beginPath();ctx.ellipse(x,y+10,66,26,0,0,7);ctx.fill();
  ctx.fillStyle="#000";ctx.beginPath();ctx.ellipse(x,y+2,62,27,0,0,7);ctx.fill();
  ctx.fillStyle="#b98a52";ctx.beginPath();ctx.ellipse(x,y+1,59,24,0,0,7);ctx.fill();
  ctx.fillStyle="#d4a96c";ctx.beginPath();ctx.ellipse(x-6,y-4,50,16,0,Math.PI,2*Math.PI);ctx.fill();
  ctx.fillStyle="#8a6038";for(const [dx,dy,r] of [[-44,8,4],[40,10,3.5],[-30,14,3],[48,-2,3],[-50,-4,2.5],[22,16,3]]){ctx.beginPath();ctx.arc(x+dx,y+dy,r,0,7);ctx.fill()}
  ctx.fillStyle="#000";ctx.beginPath();ctx.ellipse(x,y+2,40,15,0,0,7);ctx.fill();
  const g=ctx.createRadialGradient(x,y+5,4,x,y+2,38);g.addColorStop(0,"#0a0402");g.addColorStop(1,"#3a2412");ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(x,y+2,37,12.5,0,0,7);ctx.fill()}
function mlLip(x,y){ctx.fillStyle="#000";ctx.beginPath();ctx.ellipse(x,y+2,40,15,0,0,Math.PI);ctx.fill();ctx.fillStyle="#b98a52";ctx.beginPath();ctx.ellipse(x,y+3,37,12,0,0,Math.PI);ctx.fill();
  ctx.fillStyle="#d4a96c";ctx.beginPath();ctx.ellipse(x,y+9,30,5,0,0,Math.PI);ctx.fill()}
function drawMole(x,y,u,ty,hitAge,t){ // u: 0 hidden … 1 fully up; hitAge: seconds since stomped (or -1)
  if(u<=0)return;const hit=hitAge>=0,sq=hit?Math.max(.5,1-hitAge*6):1,wx=hit?1+(1-sq)*.6:1;
  const fur=ty==="gold"?"#f0b628":ty==="bomb"?"#5a4a6a":"#8a5a3c",fur2=ty==="gold"?"#ffe27a":ty==="bomb"?"#7a6a8a":"#a8744e",face=ty==="gold"?"#fff0b0":ty==="bomb"?"#a898b8":"#e0b58a";
  ctx.save();ctx.beginPath();ctx.rect(x-70,y-140,140,144);ctx.clip();
  const by=y+34-52*u;ctx.translate(x,by);ctx.scale(wx,sq);
  // body
  ctx.fillStyle="#000";ctx.beginPath();ctx.ellipse(0,0,31,38,0,0,7);ctx.fill();
  const g=ctx.createLinearGradient(-28,-36,24,30);g.addColorStop(0,fur2);g.addColorStop(1,fur);ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(0,0,28,35,0,0,7);ctx.fill();
  ctx.fillStyle="rgba(255,255,255,.22)";ctx.beginPath();ctx.ellipse(-12,-20,7,11,-.5,0,7);ctx.fill();
  // face patch
  ctx.fillStyle=face;ctx.beginPath();ctx.ellipse(0,4,20,17,0,0,7);ctx.fill();
  // eyes
  if(hit){ctx.strokeStyle="#000";ctx.lineWidth=3;ctx.lineCap="round";for(const sx of [-11,11]){ctx.beginPath();ctx.moveTo(sx-4,-14);ctx.lineTo(sx+4,-6);ctx.moveTo(sx+4,-14);ctx.lineTo(sx-4,-6);ctx.stroke()}}
  else{for(const sx of [-11,11]){ctx.fillStyle="#000";ctx.beginPath();ctx.ellipse(sx,-10,4,5,0,0,7);ctx.fill();ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(sx+1.5,-12,1.6,0,7);ctx.fill()}
    if(ty==="bomb"){ctx.strokeStyle="#000";ctx.lineWidth=3;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(-17,-20);ctx.lineTo(-6,-16);ctx.moveTo(17,-20);ctx.lineTo(6,-16);ctx.stroke()}}
  // cheeks
  ctx.fillStyle="rgba(255,120,150,.45)";ctx.beginPath();ctx.ellipse(-17,2,5,3.5,0,0,7);ctx.ellipse(17,2,5,3.5,0,0,7);ctx.fill();
  // nose + teeth
  ctx.fillStyle="#000";ctx.beginPath();ctx.ellipse(0,-1,9,7,0,0,7);ctx.fill();ctx.fillStyle="#ff7a9a";ctx.beginPath();ctx.ellipse(0,-1,7,5.2,0,0,7);ctx.fill();
  ctx.fillStyle="#fff";ctx.beginPath();ctx.ellipse(-2.5,-3,2.2,1.4,0,0,7);ctx.fill();
  if(!hit){ctx.fillStyle="#000";ctx.fillRect(-4.5,6,9,7);ctx.fillStyle="#fff";ctx.fillRect(-3.5,6,3,5.5);ctx.fillRect(.5,6,3,5.5)}
  else{ctx.strokeStyle="#000";ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(-6,9);ctx.quadraticCurveTo(-3,6,0,9);ctx.quadraticCurveTo(3,12,6,9);ctx.stroke()}
  // whiskers
  ctx.strokeStyle="rgba(0,0,0,.55)";ctx.lineWidth=1.5;for(const sd of [-1,1])for(const dy of [-2,3]){ctx.beginPath();ctx.moveTo(sd*9,dy);ctx.lineTo(sd*24,dy+(dy<0?-3:3));ctx.stroke()}
  // paws on the rim
  for(const sx of [-19,19]){const py=15;ctx.fillStyle="#000";ctx.beginPath();ctx.ellipse(sx,py,10,7,0,0,7);ctx.fill();ctx.fillStyle="#f0a8b0";ctx.beginPath();ctx.ellipse(sx,py,8,5.2,0,0,7);ctx.fill();
    ctx.strokeStyle="rgba(0,0,0,.5)";ctx.lineWidth=1.2;for(const cx of [-3,0,3]){ctx.beginPath();ctx.moveTo(sx+cx,py-3);ctx.lineTo(sx+cx,py+1);ctx.stroke()}}
  if(ty==="bomb"&&!hit){const bx=27,byy=6;ctx.fillStyle="#000";ctx.beginPath();ctx.arc(bx,byy,14,0,7);ctx.fill();ctx.fillStyle="#2a2438";ctx.beginPath();ctx.arc(bx,byy,11.5,0,7);ctx.fill();
    ctx.fillStyle="rgba(255,255,255,.4)";ctx.beginPath();ctx.arc(bx-4,byy-4,3,0,7);ctx.fill();ctx.fillStyle="#000";ctx.fillRect(bx-4,byy-17,8,6);ctx.strokeStyle="#000";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(bx,byy-16);ctx.quadraticCurveTo(bx+6,byy-26,bx+12,byy-26);ctx.stroke();
    const fl=Math.floor(t*14)%2;ctx.fillStyle=fl?"#ffcf3d":"#ff6a2a";ctx.beginPath();ctx.arc(bx+13,byy-27,fl?5:4,0,7);ctx.fill();ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(bx+13,byy-27,1.8,0,7);ctx.fill()}
  ctx.restore();
  if(ty==="gold"&&!hit&&u>.6){ctx.fillStyle="#fff6c0";for(let i=0;i<3;i++){const a=t*3+i*2.1,r=40+Math.sin(t*5+i)*4,sx=x+Math.cos(a)*r,sy=by-Math.abs(Math.sin(a))*30-10,z=3+Math.sin(t*9+i)*1.5;
    ctx.beginPath();ctx.moveTo(sx,sy-z*2);ctx.lineTo(sx+z*.6,sy-z*.6);ctx.lineTo(sx+z*2,sy);ctx.lineTo(sx+z*.6,sy+z*.6);ctx.lineTo(sx,sy+z*2);ctx.lineTo(sx-z*.6,sy+z*.6);ctx.lineTo(sx-z*2,sy);ctx.lineTo(sx-z*.6,sy-z*.6);ctx.fill()}}
  if(hit&&hitAge<.6){const hy=by-38*sq;for(let i=0;i<3;i++){const a=t*8+i*2.09;ctx.textAlign="center";outlined(ctx,"★",x+Math.cos(a)*22,hy+Math.sin(a)*6,"#ffcf3d",14,FONT_D,3)}}}
addMode("mole",{name:"두더지 밟기",icon:"🔨",desc:"두더지 밟아서 점수 (탑다운)",min:1,opts:[{k:"mlt",label:"시간",vals:[20,30,45,60],fmt:v=>v+"초"}],
  keys:["🔨 ",{k:"jump"}," 밟기 · 금 +3 · 💣 −2"]},{key:"ml",td:true,
  cfg:{spd:.95},
  make(){return{id:"mole",w:W,h:H,void:"#1a2a14",floor(){floorTiles(0,0,W,H,80,"#5a9a42","#54933e");
    ctx.fillStyle="rgba(0,0,0,.08)";for(let i=0;i<40;i++){const x=(i*173)%W,y=(i*97)%H;ctx.fillRect(x,y,4,10)}
    ctx.strokeStyle="#000";ctx.lineWidth=8;ctx.strokeRect(4,4,W-8,H-8);ctx.strokeStyle="#8a6a3a";ctx.lineWidth=4;ctx.strokeRect(4,4,W-8,H-8)}}},
  arena(){return tdMap()},
  start(){const L=mlLen();G.ml={len:L,end:G.st+L*1000,sc:{},hit:{},st:{},lg:[]}},
  host(){const s=G.ml;if(!s||Date.now()<G.st)return;if(Date.now()>=s.end)rankEnd(s.sc,v=>v+"점","🔨")},
  on(topic,from,d){const s=G.ml;if(topic!=="mole"||!s)return;const now=Date.now(),e=(now-G.st)/1000,m=mlPlan()[d.k|0];
    if(!m||s.hit[m.k]||e<m.t-.1||e>m.t+m.d+.6||now>=s.end||now<(s.st[from]||0))return;
    const q=ffeet(from),h=ML_HOLES[m.h];if(q&&Math.hypot(q.x-h.x,q.y-h.y)>140)return;
    s.hit[m.k]=from;s.sc[from]=(s.sc[from]||0)+ML_PTS[m.ty];if(m.ty==="bomb")s.st[from]=now+1100;
    s.lg.push({k:m.k,by:from,at:now});if(s.lg.length>8)s.lg.shift()},
  lock(){const s=G.ml;return!!(s&&Date.now()<(s.st[myPeer]||0))},
  speed(){return BOT?.8+.12*mlBotK().s:1},
  round(){const ps=allPeers().sort(),i=Math.max(0,ps.indexOf(myPeer)),a=i/Math.max(1,ps.length)*Math.PI*2;
    placeMe({x:W/2+Math.cos(a)*120-PW/2,y:H/2+Math.sin(a)*90-PH+8});xtL.air=0;xtL.seen={};xtL.lh={}},
  tick(dt,now){const s=G.ml;if(!s)return;
    for(const l of s.lg){if(xtL.seen&&xtL.seen[l.at+"/"+l.k])continue;(xtL.seen||(xtL.seen={}))[l.at+"/"+l.k]=1;const m=mlPlan()[l.k],h=m&&ML_HOLES[m.h];if(!h)continue;
      const p=ML_PTS[m.ty],mine=l.by===myPeer;popup(h.x,h.y-96,(p>0?"+":"")+p,p<0?"#ff5a6e":m.ty==="gold"?"#ffcf3d":mine?"#5ef0c0":"#fff");stars(h.x,h.y-30);
      if(!mine){if(m.ty==="bomb")boom(h.x,h.y-20);lsfx(m.ty==="bomb"?"boom":"stomp",.4)}else if(m.ty!=="bomb")lsfx("coin",.5)}
    if(!playing()||Date.now()>=s.end)return;
    const z=me.z||0;if(z>26)xtL.air=1;
    if(xtL.air&&z<18&&(me.vz||0)<=0){xtL.air=0;const f=feet(me.x,me.y),e=eSec();let hitM=null;
      for(const m of mlPlan()){if(m.t>e+.12)break;if(s.hit[m.k]||(xtL.lh||{})[m.k]||e>m.t+m.d+.45||e<m.t-.05)continue;const h=ML_HOLES[m.h],dx=f.x-h.x,dy=f.y-h.y;
        if(Math.abs(dx)<66&&dy>-55&&dy<42){hitM=m;break}}
      if(hitM){const h=ML_HOLES[hitM.h];(xtL.lh||(xtL.lh={}))[hitM.k]=Date.now();toHost("mole",{k:hitM.k});
        me.vz=hitM.ty==="bomb"?640:560;me.z=Math.max(z,2);xtL.air=1;
        if(!BOT){hitStopUntil=Math.max(hitStopUntil,performance.now()+70);shakeUntil=Math.max(shakeUntil,performance.now()+(hitM.ty==="bomb"?260:110))}
        impact(h.x,h.y-26);popup(h.x,h.y-60,hitM.ty==="bomb"?"펑!":"꾹!",hitM.ty==="bomb"?"#ff5a6e":hitM.ty==="gold"?"#ffcf3d":"#fff");
        if(hitM.ty==="bomb")boom(h.x,h.y-20);lsfx(hitM.ty==="bomb"?"boom":"stomp",.8)}}
    if(z<=0)xtL.air=0},
  deco(t){const s=G.ml||{hit:{},lg:[]},e=G.ph==="play"?eSec():-1,plan=G.ph==="play"?mlPlan():[],lh=xtL.lh||{};
    for(const h of ML_HOLES)mlHole(h.x,h.y);
    const up={};for(const m of plan){if(m.t>e+.2)break;if(e>m.t+m.d+.6)continue;const h=ML_HOLES[m.h];
      const at=lh[m.k]||(s.hit[m.k]?((s.lg||[]).find(l=>l.k===m.k)||{at:Date.now()-1000}).at:0),hitAge=at?(Date.now()-at)/1000:-1;
      let u;if(hitAge>=0)u=Math.max(0,1-Math.max(0,hitAge-.25)*3);else if(e<m.t)u=0;else{const a=e-m.t,b=m.t+m.d-e;u=Math.min(1,a/.1,Math.max(0,b)/.14)}
      if(u>0)up[m.h]={m,u,hitAge}}
    for(let i=0;i<ML_HOLES.length;i++){const h=ML_HOLES[i],q=up[i];if(q)drawMole(h.x,h.y,q.u,q.m.ty,q.hitAge,t);mlLip(h.x,h.y)}},
  overlay(){const s=G.ml;if(!s)return;timerText(s.end);board(s.sc,v=>v+"점",70);const left=s.end-Date.now();
    if(left<10000&&left>0){ctx.textAlign="center";outlined(ctx,"⚡ 2배속",W/2,78,Math.floor(Date.now()/200)%2?"#ffcf3d":"#fff",26,FONT_D,6)}
    if(Date.now()<(s.st[myPeer]||0)){ctx.textAlign="center";outlined(ctx,"💫 기절",W/2,H/2-80,"#ff5a6e",40,FONT_D,8)}
    hint(["🔨 ",{k:"jump"}," 밟기 · 금 +3 · 💣 −2 · ",{k:"shove"}," 밀치기"])}
});
// bots play like a kid would: they notice a mole a beat after it pops up, walk a little slower, and don't always land dead centre
const mlBotK=()=>{const b=aiCur();return b?aiSk(b):{s:.6}};
if(typeof botAI==="function")botAI("mole",(b,k)=>{const s=G.ml;if(!s)return;const f=feet(me.x,me.y),e=eSec(),ai=aiOf(b),hs=n=>((aiHash(b.id+"/"+n)%1000)/1000);
  const cur=ai.mt!=null&&mlPlan()[ai.mt];let best=cur&&!s.hit[cur.k]&&e<cur.t+cur.d+.25?cur:null,bs=best?1e9:-1e9;
  if(!best)for(const m of mlPlan()){if(m.t>e)break;if(m.ty==="bomb"&&hs(m.k)>.12*(1-k.s)||s.hit[m.k]||e>m.t+m.d-.25)continue;
    const notice=.18+(1-k.s)*.3+hs("n"+m.k)*.2;if(e<m.t+notice)continue;
    const h=ML_HOLES[m.h],d=Math.hypot(h.x-f.x,h.y-f.y),reach=d/(SPEED*.95*.86)+.3;if(reach>m.t+m.d+.4-e)continue;
    let near=1e9;for(const p of aliveIds()){const g=fOf(p);if(g)near=Math.min(near,Math.hypot(h.x-g.x,h.y-g.y))}
    const sc=ML_PTS[m.ty]*2-d/140+(ai.mt===m.k?.8:0)-(near<d-40?3:0);if(sc>bs){bs=sc;best=m}}
  if(!best){tdSteer(b,W/2+(hs("w"+Math.floor(e/3))-.5)*300,H/2+30,{near:60});ai.lbl="대기";return}
  ai.mt=best.k;ai.lbl="두더지";const h=ML_HOLES[best.h],err=(1-k.s)*58+18,ex=(hs("x"+best.k)-.5)*2*err,ey=(hs("y"+best.k)-.5)*1.4*err,tx=h.x+ex,ty=h.y+ey,d=Math.hypot(tx-f.x,ty-f.y);
  tdSteer(b,tx,ty,{near:6});
  if(d<46&&(me.z||0)<=0&&!ai.jp)aiPress(b,"jump",{delay:k.motor*1.6+hs("j"+best.k)*160});ai.jp=(me.z||0)>0;
  for(const p of aliveIds()){const g=fOf(p);if(g&&Math.hypot(g.x-f.x,g.y-f.y)<62&&Math.hypot(g.x-h.x,g.y-h.y)<70&&Math.random()<lastDt*(.6+k.s))aiPress(b,"shove")}},{td:true});

// ================= 🧊 얼음땡 (platformer) =================
const fzIt=p=>!!(G.fz&&G.fz.it.includes(p)),fzIce=p=>!!(G.fz&&G.fz.ice&&p in G.fz.ice);
// REST: the 술래 stops for a beat after each freeze (time to run or to thaw someone) · IMM: just thawed = can't be frozen again yet
// 1–2 runners can hardly thaw each other: their ice melts by itself (MELT) and the 술래 needs a set number of freezes (GOAL) instead of all-at-once
const FZ={REST:1000,IMM:3000,MELT:[0,2200,3500],GOAL:[0,3,6]},fzRest=p=>!!(G.fz&&G.fz.rt&&(G.fz.rt[p]||0)>Date.now()),fzGoal=()=>FZ.GOAL[allPeers().filter(p=>!fzIt(p)).length]||0;
const FZ_LEAD=2500;const _frozenFz=frozen;frozen=function(){return _frozenFz()||(G.m==="frz"&&G.ph==="play"&&(fzIce(myPeer)||(fzIt(myPeer)&&(Date.now()<G.st+FZ_LEAD||fzRest(myPeer)))))};
const _smFz=speedMul;speedMul=function(now){let m=_smFz(now);if(G.m==="frz"&&fzIt(myPeer))m*=1.05;return m};
function fzOver(itWin){const s=G.fz,ps=allPeers(),its=ps.filter(fzIt),run=ps.filter(p=>!fzIt(p));
  const I=its.map(p=>({n:peerName(p),v:`🧊 ${s.n[p]|0}명 얼림`})),Rf=run.filter(p=>!fzIce(p)).map(p=>({n:peerName(p),v:`🏃 생존${s.rs[p]?` · 땡 ${s.rs[p]}번`:""}`})),
    Ri=run.filter(fzIce).map(p=>({n:peerName(p),v:"🧊 잡힘"}));
  hostEnd(itWin?[...I,...Ri,...Rf]:[...Rf,...I,...Ri],itWin?(fzGoal()?`🧊 술래 승리 · ${s.sn|0}번 얼림`:"🧊 술래 승리 · 전원 얼음"):`🏃 도망자 승리 (${Rf.length}명)`)}
addMode("frz",{name:"얼음땡",icon:"🧊",desc:"술래 터치 = 얼음 · 동료 터치 = 땡",min:2,maps:true,
  opts:[],keys:["🧊 얼음 동료 터치 = 땡 · 술래면 터치 = 얼음"]},{key:"fz",
  start(){const ps=shuffled(allPeers()),k=ps.length>=7?2:1;G.fz={it:ps.slice(0,k),ice:{},im:{},n:{},rs:{},rt:{},end:G.st+tmo("frz",45)*1000,ev:null}},
  host(){const s=G.fz;if(!s)return;const now=Date.now();if(now<G.st)return;const ps=allPeers();
    s.it=s.it.filter(p=>ps.includes(p));if(!s.it.length){const free=ps.filter(p=>!fzIce(p));if(free.length)s.it.push(free[Math.floor(Math.random()*free.length)])}
    for(const p in s.ice)if(!ps.includes(p)||fzIt(p))delete s.ice[p];
    const run=ps.filter(p=>!fzIt(p));const goal=fzGoal();
    if(goal){if((s.sn|0)>=goal){fzOver(true);return}for(const p of run)if(fzIce(p)&&now-s.ice[p]>=FZ.MELT[run.length]){delete s.ice[p];s.im[p]=now+FZ.IMM;s.ev={k:"u",t:p,by:p,at:now}}}
    else if(run.length&&run.every(fzIce)){fzOver(true);return}
    if(now>=s.end||!run.length)fzOver(false)},
  on(topic,from,d){const s=G.fz,now=Date.now();if(!s||now<G.st)return;const t=String(d.t||"");if(!allPeers().includes(t))return;
    if(topic==="ifrz"){if(!fzIt(from)||fzIt(t)||fzIce(t)||now<(s.im[t]||0)||(s.rt[from]||0)>now)return;s.ice[t]=now;s.rt[from]=now+FZ.REST;s.sn=(s.sn|0)+1;s.n[from]=(s.n[from]|0)+1;s.ev={k:"f",t,by:from,at:now}}
    if(topic==="iunf"){if(fzIt(from)||fzIce(from)||!fzIce(t))return;delete s.ice[t];s.im[t]=now+FZ.IMM;s.rs[from]=(s.rs[from]|0)+1;s.ev={k:"u",t,by:from,at:now}}},
  round(){placeMe(spawnPoint())},
  tick(dt,now){const s=G.fz;if(!s)return;
    if(s.ev&&s.ev.at!==xtL.ev){xtL.ev=s.ev.at;const q=posOf(s.ev.t);if(q){popup(q.x+PW/2,q.y-20,s.ev.k==="f"?"얼음!":"땡!",s.ev.k==="f"?"#bfeaff":"#5ef0c0");stars(q.x+PW/2,q.y+PH/2)}
      if(s.ev.t===myPeer)toast(s.ev.k==="f"?"🧊 얼음":"🎉 땡 · 탈출");lsfx(s.ev.k==="f"?"wrong":"power",.6)}
    if(fzIce(myPeer)){me.vx*=Math.pow(.02,dt);jumpQueued=false;me.jumpBuf=-1e9}
    if(!playing()||now-xtReq<220||fzIce(myPeer))return;
    for(const [p] of others){if(!touching(p))continue;
      if(fzIt(myPeer)&&!fzIt(p)&&!fzIce(p)&&Date.now()>=(s.im[p]||0)){xtReq=now;toHost("ifrz",{t:p});break}
      if(!fzIt(myPeer)&&fzIce(p)){xtReq=now;toHost("iunf",{t:p});break}}},
  overlay(t){const s=G.fz;if(!s)return;timerText(s.end);const ps=allPeers(),run=ps.filter(p=>!fzIt(p)),ice=run.filter(fzIce).length;
    ctx.textAlign="left";outlined(ctx,fzGoal()?`🧊 얼음 ${s.sn|0}/${fzGoal()}`:`🧊 얼음 ${ice}/${run.length}`,16,36,"#f4eefc",22);
    for(const p of ps){const q=posOf(p);if(!q)continue;const o=scr(q.x,q.y);
      if(fzIce(p)){ctx.fillStyle="rgba(170,225,255,.55)";roundRect(ctx,o.x-8,o.y-10,PW+16,PH+14,10);ctx.fill();ctx.strokeStyle="#000";ctx.lineWidth=3;ctx.stroke();
        ctx.fillStyle="rgba(255,255,255,.8)";ctx.fillRect(o.x-2,o.y-4,8,PH-10);ctx.fillRect(o.x+8,o.y-4,14,5)}
      if(fzIt(p)){ctx.textAlign="center";outlined(ctx,fzRest(p)?"💫":"술래",o.x+PW/2,o.y-48,"#ff5a6e",17,FONT_D,4)}}
    const lead=G.st+FZ_LEAD-Date.now();if(lead>0){ctx.textAlign="center";outlined(ctx,`술래 출발 ${Math.ceil(lead/1000)}`,W/2,120,"#ff5a6e",36,FONT_D,7)}
    hint(fzIt(myPeer)?"🧊 술래 · 터치 = 얼음":fzIce(myPeer)?"🧊 얼음 · 동료 대기":"🏃 얼음 동료 터치 = 땡",fzIt(myPeer)?"#ff5a6e":fzIce(myPeer)?"#bfeaff":undefined)}
});
if(typeof botAI==="function")botAI("frz",(b,k)=>{const s=G.fz;if(!s)return idleBrain(b);const ai=aiOf(b);
  if(fzIce(myPeer)){b.br.want=0;press3(b,0,false);return}
  const its=s.it.filter(p=>p!==myPeer);
  if(fzIt(myPeer)){const ids=aliveIds().filter(p=>!fzIt(p)&&!fzIce(p)&&Date.now()>=(s.im[p]||0));const t=aiTarget(b,"it",ids,id=>{const p=seeP(id);return p?Math.abs(p.x-me.x)+Math.abs(p.y-me.y)*1.6:1e9});
    if(!t)return idleBrain(b);ai.lbl="술래";pChase(b,t);return}
  const near=its.map(seeP).filter(Boolean).reduce((a,p)=>Math.min(a,Math.hypot(p.x-me.x,p.y-me.y)),1e9);
  const iced=aliveIds().filter(fzIce);
  if(iced.length&&near>260){const t=aiTarget(b,"sv",iced,id=>{const p=seeP(id);return p?Math.abs(p.x-me.x)+Math.abs(p.y-me.y)*1.6:1e9});if(t){ai.lbl="땡";pChase(b,t);return}}
  ai.lbl="도망";pEvade(b,its)});

// ================= 📸 찰칵 (platformer) =================
const SN_T0=4,SN_GAP=4.4,snN=()=>G.sn&&G.sn.n||Math.max(4,Math.floor((tmo("snap",40)-SN_T0-2)/SN_GAP)+1),SN_FW=240,SN_FH=200;
function snPlan(){const a=arena();if(!a)return[];const SN_N=snN();if(xtL.snp&&xtL.snpd===G.sd+"/"+a.id+"/"+SN_N)return xtL.snp;const R=rng((G.sd||1)*53+9),ok=a.plats.filter(p=>!p.mv&&!p.spring&&p.w>=110&&p.y<H-20),L=[];
  let last=null;for(let k=0;k<SN_N;k++){let p=ok[Math.floor(R()*ok.length)];for(let tr=0;tr<6&&p===last;tr++)p=ok[Math.floor(R()*ok.length)];last=p;
    const w=Math.min(SN_FW,Math.max(150,p.w)),cx=p.x+Math.max(w/2,Math.min(p.w-w/2,p.w*R())),x=clamp(cx-w/2,0,a.w-w);L.push({k,t:SN_T0+k*SN_GAP,x,y:p.y+12-SN_FH,w,h:SN_FH,py:p.y,cx:x+w/2})}
  xtL.snp=L;xtL.snpd=G.sd+"/"+a.id+"/"+SN_N;return L}
const snIn=(f,q)=>{const cx=q.x+PW/2,cy=q.y+PH/2;return cx>f.x&&cx<f.x+f.w&&cy>f.y&&cy<f.y+f.h};
function snCur(){const e=eSec();for(const f of snPlan())if(e<f.t+.6)return f;return null}
// the shot becomes a polaroid: copied off the screen right after the shutter, it slides to the top-right corner with who got in
function snTake(l){const f=snPlan()[l.k];if(!f)return;const m=ctx.getTransform(),ins=7,fx=f.x+ins,fy=f.y+ins,fw=f.w-ins*2,fh=f.h-ins*2,
    sx=m.a*(fx-camX)+m.e,sy=m.d*(fy-camY)+m.f,sw=m.a*fw,sh=m.d*fh,c=document.createElement("canvas");c.width=Math.round(fw);c.height=Math.round(fh);const g=c.getContext("2d");
  g.fillStyle="#2a2040";g.fillRect(0,0,c.width,c.height);const x0=Math.max(0,sx),y0=Math.max(0,sy),x1=Math.min(cv.width,sx+sw),y1=Math.min(cv.height,sy+sh);
  if(x1>x0+4&&y1>y0+4)try{g.drawImage(cv,x0,y0,x1-x0,y1-y0,(x0-sx)/m.a,(y0-sy)/m.d,(x1-x0)/m.a,(y1-y0)/m.d)}catch(e){}
  else{g.textAlign="center";g.font=`22px ${FONT_D}`;g.fillStyle="#a99cc8";g.fillText("📸",c.width/2,c.height/2+8)}
  xtL.photo={c,fx:fx-camX,fy:fy-camY,fw,fh,at:performance.now(),ids:l.ids.slice(),pts:l.pts}
  for(const p of l.ids){const q=posOf(p);if(q)popup(q.x+PW/2,q.y-24,"+"+l.pts,l.pts>1?"#ffcf3d":"#fff")}}
function snPolaroid(){const P=xtL.photo;if(!P)return;const age=(performance.now()-P.at)/1000;if(age>3.6){xtL.photo=null;return}
  const e=t=>1-Math.pow(1-t,3),u=e(Math.min(1,age/.55)),TW=176,TH=TW*P.fh/P.fw,TX=W-TW-30,TY=78,
    w=P.fw+(TW-P.fw)*u,h=P.fh+(TH-P.fh)*u,x=P.fx+(TX-P.fx)*u,y=P.fy+(TY-P.fy)*u,pad=7*u,cap=34*u,rot=-.06*u,a=age>3.1?Math.max(0,1-(age-3.1)/.5):1;
  ctx.save();ctx.globalAlpha=a;ctx.translate(x+w/2,y+h/2);ctx.rotate(rot);
  ctx.fillStyle="rgba(0,0,0,.35)";ctx.fillRect(-w/2-pad+6,-h/2-pad+8,w+pad*2,h+pad*2+cap);
  ctx.fillStyle="#000";ctx.fillRect(-w/2-pad-3,-h/2-pad-3,w+pad*2+6,h+pad*2+cap+6);ctx.fillStyle="#fffaf0";ctx.fillRect(-w/2-pad,-h/2-pad,w+pad*2,h+pad*2+cap);
  ctx.drawImage(P.c,-w/2,-h/2,w,h);ctx.strokeStyle="rgba(0,0,0,.4)";ctx.lineWidth=1.5;ctx.strokeRect(-w/2,-h/2,w,h);
  if(u>.7){const n=P.ids.map(peerName),txt=!n.length?"아무도 없음":(n.length>2?n.slice(0,2).join(" · ")+` 외 ${n.length-2}명`:n.join(" · "));ctx.globalAlpha=a*Math.min(1,(u-.7)/.3);
    ctx.textAlign="left";ctx.font=`16px ${FONT_B}`;ctx.fillStyle=n.length?"#2a2040":"#9a90b0";const mx=w-(n.length?44:0);let t=txt;while(ctx.measureText(t).width>mx&&t.length>2)t=t.slice(0,-2)+"…";
    ctx.fillText(t,-w/2,h/2+pad+cap/2+6);if(n.length){ctx.textAlign="right";outlined(ctx,"+"+P.pts,w/2,h/2+pad+cap/2+7,P.pts>1?"#ffcf3d":"#5ef0c0",19,FONT_D,4)}}
  ctx.restore()}
addMode("snap",{name:"찰칵",icon:"📸",desc:"사진 프레임 안에 서기 · 혼자면 +3",min:1,maps:true,opts:[],keys:["📸 프레임 안 = +1 · 혼자 = +3 · ",{k:"shove"}," 밀치기"],
  ai:{goal:()=>{const f=snCur();return f?{x:f.cx,y:f.py}:null},prey:()=>{const f=snCur();return f?aliveIds().filter(p=>{const q=posOf(p);return q&&snIn(f,q)}):[]},hit:"shove"}},{key:"sn",
  start(){const n=snN();G.sn={n,sc:{},k:0,last:null,end:G.st+(SN_T0+(n-1)*SN_GAP+2)*1000}},
  host(){const s=G.sn;if(!s||Date.now()<G.st)return;const plan=snPlan(),e=eSec();
    if(s.k<plan.length&&e>=plan[s.k].t){const f=plan[s.k],ins=allPeers().filter(p=>{const q=posOf(p);return q&&snIn(f,q)}),pts=ins.length===1?3:1;
      for(const p of ins)s.sc[p]=(s.sc[p]||0)+pts;s.last={k:f.k,ids:ins,pts,at:Date.now()};s.k++}
    if(Date.now()>=s.end)rankEnd(s.sc,v=>v+"점","📸")},
  round(){placeMe(spawnPoint())},
  tick(){const s=G.sn;if(!s)return;if(s.last&&s.last.at!==xtL.sl){xtL.sl=s.last.at;xtL.flash=performance.now();xtL.snapPend=s.last;lsfx("power",.5)}
    if(me.y>worldH()+40&&playing()){placeMe(spawnPoint());me.y-=40}},
  deco(t){if(G.ph!=="play")return;const e=eSec(),s=G.sn;for(const f of snPlan()){const pre=f.t-e;if(pre>2.6||pre<-.6)continue;
    const shot=pre<=0,bl=pre<1&&Math.floor(t*10)%2,col=shot?"#fff":bl?"#ff5a6e":"#ffcf3d";
    if(!shot){ctx.fillStyle="rgba(255,207,61,.10)";ctx.fillRect(f.x,f.y,f.w,f.h)}
    ctx.strokeStyle="#000";ctx.lineWidth=9;ctx.setLineDash([18,12]);ctx.strokeRect(f.x,f.y,f.w,f.h);ctx.strokeStyle=col;ctx.lineWidth=5;ctx.stroke();ctx.setLineDash([]);
    ctx.lineWidth=8;for(const [x,y,dx,dy] of [[f.x,f.y,1,1],[f.x+f.w,f.y,-1,1],[f.x,f.y+f.h,1,-1],[f.x+f.w,f.y+f.h,-1,-1]]){ctx.strokeStyle="#000";ctx.beginPath();ctx.moveTo(x,y+dy*34);ctx.lineTo(x,y);ctx.lineTo(x+dx*34,y);ctx.stroke()}
    ctx.textAlign="center";outlined(ctx,shot?"찰칵!":`📸 ${Math.ceil(pre)}`,f.x+f.w/2,f.y-12,col,shot?34:28,FONT_D,6);
  }},
  overlay(){const s=G.sn;if(!s)return;if(xtL.snapPend){snTake(xtL.snapPend);xtL.snapPend=null}const SN_N=snN(),f=snCur(),n=Math.min(s.k+1,SN_N);ctx.textAlign="center";outlined(ctx,`📸 ${Math.min(n,SN_N)}/${SN_N}컷`,W/2,40,"#f4eefc",26,FONT_D,6);
    board(s.sc,v=>v+"점",70);
    snPolaroid();
    const fl=performance.now()-(xtL.flash||-1e9);if(fl<260){ctx.fillStyle=`rgba(255,255,255,${.7*(1-fl/260)})`;ctx.fillRect(0,0,W,H)}
    hint(["📸 프레임 안 = +1 · 혼자 = +3 · ",{k:"shove"}," 밀치기"])}
});

// ================= 🎈 풍선 지키기 (platformer) =================
const BL_N=3;
const blN=p=>G.bl&&G.bl.n[p]!==undefined?G.bl.n[p]:BL_N;
const _recvBl=receive;receive=function(kind,from,d){const pre=G.m==="bal"&&kind==="stomp"&&playing()&&!isOut(myPeer)&&me.s!=="squash"&&performance.now()>=(me.immune||0);
  _recvBl(kind,from,d);if(pre&&me.s==="squash")toHost("bpop",{by:from})};
function blOver(){const s=G.bl,ps=allPeers(),alive=ps.filter(p=>!G.out.includes(p)).sort((a,b)=>blN(b)-blN(a));
  hostEnd([...alive.map(p=>({n:peerName(p),v:`🎈 ${blN(p)}개`})),...G.out.slice().reverse().filter(p=>ps.includes(p)).map(p=>({n:peerName(p),v:"탈락"}))],
    alive.length?`🎈 ${peerName(alive[0])} 우승!`:"🎈 전멸")}
addMode("bal",{name:"풍선 지키기",icon:"🎈",desc:"밟히면 풍선 −1 · 최후의 1인",min:2,maps:true,elim:true,opts:[],keys:["🎈 머리 밟기 = 풍선 터뜨리기"],
  ai:{prey:()=>aliveIds(),hit:"stomp"}},{key:"bl",
  start(){const n={};for(const p of allPeers())n[p]=BL_N;G.bl={n,cd:{},end:G.st+tmo("bal",60)*1000,ev:null}},
  host(){const s=G.bl;if(!s||Date.now()<G.st)return;const alive=allPeers().filter(p=>!G.out.includes(p));
    if((G.n0>=2?alive.length<=1:alive.length===0)||Date.now()>=s.end)blOver()},
  on(topic,from,d){const s=G.bl,now=Date.now();if(topic!=="bpop"||!s||now<G.st||G.out.includes(from)||now<(s.cd[from]||0))return;
    s.n[from]=blN(from)-1;s.cd[from]=now+1500;s.ev={t:from,by:String(d.by||""),at:now};
    if(s.n[from]<=0){G.out.push(from);G.ot[from]=now-G.st;G.ex={p:from,at:now,k:"hit"}}},
  round(){placeMe(spawnPoint())},
  tick(){const s=G.bl;if(!s)return;if(s.ev&&s.ev.at!==xtL.ev){xtL.ev=s.ev.at;const q=posOf(s.ev.t);if(q){popup(q.x+PW/2,q.y-96,"펑!","#ff5a7a");stars(q.x+PW/2,q.y-80)}lsfx("boom",.4)}
    if(me.y>worldH()+40&&playing()){placeMe(spawnPoint());me.y-=40}},
  overlay(){const s=G.bl;if(!s)return;timerText(s.end);const alive=allPeers().filter(p=>!isOut(p)).length;ctx.textAlign="left";outlined(ctx,`🎈 생존 ${alive}명`,16,36,"#f4eefc",22);
    const t=performance.now()/1000;
    for(const p of allPeers()){if(isOut(p))continue;const q=posOf(p);if(!q)continue;const o=scr(q.x+PW/2,q.y),n=blN(p),c=peerColor(p),blink=Date.now()<(s.cd[p]||0)&&Math.floor(t*10)%2;if(blink)continue;
      for(let i=0;i<n;i++){const bx=o.x+(i-(n-1)/2)*20,by=o.y-82-Math.abs(i-(n-1)/2)*6+Math.sin(t*3+i)*3;
        ctx.strokeStyle="rgba(0,0,0,.6)";ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(o.x,o.y-50);ctx.lineTo(bx,by+13);ctx.stroke();
        ctx.fillStyle="#000";ctx.beginPath();ctx.ellipse(bx,by,11,14,0,0,7);ctx.fill();ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(bx,by,9,12,0,0,7);ctx.fill();
        ctx.fillStyle="rgba(255,255,255,.6)";ctx.beginPath();ctx.ellipse(bx-3,by-4,2.5,4,-.4,0,7);ctx.fill()}}
    if(isOut(myPeer))hint("👻 탈락 · 관전 중","#a99cc8");else hint(`🎈 머리 밟기 = 풍선 터뜨리기 · 남은 풍선 ${blN(myPeer)}개`)}
});

// ================= 🥌 꾹꾹 컬링 (top-down, ice) =================
const cuEnds=()=>G.cu&&G.cu.n||Math.max(2,Math.round(tmo("curl",40)/10)),CU_LEN=10,CU_READY=1.4,CU_BELL=8,CU_HC={x:W-300,y:H/2+24},CU_R=[56,112,168];
const cuEnd=()=>Math.floor(eSec()/CU_LEN),cuIn=()=>eSec()-cuEnd()*CU_LEN;
function cuStart(){const ps=allPeers().sort(),i=Math.max(0,ps.indexOf(myPeer)),n=Math.max(1,ps.length);placeMe({x:110-PW/2,y:250+(H-340)*(n===1?.5:i/(n-1))-PH+8});me.vx=me.vy=0}
addMode("curl",{name:"꾹꾹 컬링",icon:"🥌",desc:"종 칠 때 과녁 안에서 정지 · 4엔드 (탑다운)",min:1,opts:[],
  keys:["🥌 미끌미끌 얼음 · 종 칠 때 멈춘 채 과녁 안 · ",{k:"grab"}," 돌진"]},{key:"cu",td:true,
  cfg:{slide:true,spd:.9,r:22,bump:true,dcd:()=>1300},
  make(){return{id:"curl",w:W,h:H,void:"#0a1a2a",floor(t){const g=ctx.createLinearGradient(0,0,W,0);g.addColorStop(0,"#d8f0ff");g.addColorStop(1,"#bfe4ff");ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    ctx.fillStyle="rgba(255,255,255,.55)";for(let i=0;i<26;i++){const x=(i*211)%W,y=(i*137)%H;ctx.fillRect(x,y,70,2)}
    ctx.fillStyle="#ff5a6e";ctx.fillRect(170,30,6,H-60);ctx.fillStyle="rgba(80,120,170,.25)";ctx.fillRect(560,30,4,H-60);
    const cols=["#4fa3ff","#fff","#ff5a6e"];for(let i=2;i>=0;i--){ctx.fillStyle="#000";ctx.beginPath();ctx.arc(CU_HC.x,CU_HC.y,CU_R[i]+3,0,7);ctx.fill();ctx.fillStyle=cols[i];ctx.beginPath();ctx.arc(CU_HC.x,CU_HC.y,CU_R[i],0,7);ctx.fill()}
    ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(CU_HC.x,CU_HC.y,14,0,7);ctx.fill();ctx.strokeStyle="#000";ctx.lineWidth=2;ctx.stroke();
    ctx.textAlign="center";outlined(ctx,"3",CU_HC.x,CU_HC.y-CU_R[0]+26,"#fff",20,FONT_D,4);outlined(ctx,"2",CU_HC.x,CU_HC.y-CU_R[1]+28,"#4a6a9a",18,FONT_D,3);outlined(ctx,"1",CU_HC.x,CU_HC.y-CU_R[2]+28,"#fff",18,FONT_D,4);
    ctx.strokeStyle="#000";ctx.lineWidth=8;ctx.strokeRect(4,4,W-8,H-8);ctx.strokeStyle="#7aa8d8";ctx.lineWidth=4;ctx.strokeRect(4,4,W-8,H-8)}}},
  arena(){return tdMap()},
  start(){const n=cuEnds();G.cu={n,sc:{},e:0,last:null,end:G.st+n*CU_LEN*1000}},
  host(){const s=G.cu;if(!s||Date.now()<G.st)return;const e=cuEnd();
    if(s.e===e&&cuIn()>=CU_BELL&&e<cuEnds()){const pts={},d={},moving={};
      for(const p of allPeers()){const q=posOf(p);if(!q)continue;const f=feet(q.x,q.y),dd=Math.hypot(f.x-CU_HC.x,f.y-CU_HC.y),o=others.get(p),
          v=p===myPeer?Math.hypot(me.vx,me.vy):o?Math.hypot(+o.p.vx||0,+o.p.vy||0):0;d[p]=dd;
        if(v>200){moving[p]=1;pts[p]=0;continue}pts[p]=dd<CU_R[0]?3:dd<CU_R[1]?2:dd<CU_R[2]?1:0}
      const best=Object.keys(pts).filter(p=>!moving[p]&&d[p]<CU_R[2]).sort((a,b)=>d[a]-d[b])[0];if(best)pts[best]++;
      for(const p in pts)s.sc[p]=(s.sc[p]||0)+pts[p];s.last={e,pts,mv:moving,best:best||null,at:Date.now()};s.e=e+1}
    if(Date.now()>=s.end)rankEnd(s.sc,v=>v+"점","🥌")},
  lock(){const t=cuIn();return G.ph==="play"&&(t<CU_READY||t>=CU_BELL)},
  round(){cuStart();xtL.ce=0},
  tick(){const s=G.cu;if(!s)return;const e=cuEnd();if(xtL.ce!==e&&e<cuEnds()&&cuIn()<CU_READY){xtL.ce=e;cuStart()}
    if(s.last&&s.last.at!==xtL.sl){xtL.sl=s.last.at;lsfx("power",.6);for(const p in s.last.pts){const q=posOf(p);if(!q)continue;const v=s.last.pts[p];
      popup(q.x+PW/2,q.y-20,s.last.mv[p]?"미끄러짐 0":v?"+"+v:"0",s.last.mv[p]?"#ff5a6e":v>=3?"#ffcf3d":"#fff")}}},
  overlay(){const s=G.cu;if(!s)return;const e=Math.min(cuEnd(),cuEnds()-1),t=cuIn();ctx.textAlign="center";outlined(ctx,`🥌 ${e+1}/${cuEnds()}엔드`,W/2,40,"#f4eefc",26,FONT_D,6);
    board(s.sc,v=>v+"점",70);
    if(t<CU_READY)outlined(ctx,"준비",W/2,H/2-60,"#fff",52,FONT_D,9);
    else if(t<CU_BELL){const l=CU_BELL-t;outlined(ctx,`🔔 ${Math.ceil(l)}`,W/2,82,l<2?(Math.floor(l*8)%2?"#ff5a6e":"#fff"):"#ffcf3d",30,FONT_D,6)}
    else outlined(ctx,"🔔 정지!",W/2,H/2-60,"#ffcf3d",52,FONT_D,9);
    hint(["🥌 종 칠 때 멈춘 채 과녁 안 · 가장 가까우면 +1 · ",{k:"grab"}," 돌진"])}
});
if(typeof botAI==="function")botAI("curl",(b,k)=>{const f=feet(me.x,me.y),t=cuIn(),ai=aiOf(b);
  if(t<CU_READY||t>=CU_BELL){tdJoy={x:0,y:0};return}
  const v=Math.hypot(me.vx,me.vy),late=t>CU_BELL-1.7-(1-k.s)*.5;
  if(late){tdJoy=v>60?{x:-me.vx/v*.7,y:-me.vy/v*.7}:{x:0,y:0};ai.lbl="정지";return}
  ai.spot=ai.spot||{x:CU_HC.x+(Math.random()-.5)*50,y:CU_HC.y+(Math.random()-.5)*50};
  const d=Math.hypot(ai.spot.x-f.x,ai.spot.y-f.y);ai.lbl="과녁";
  if(d>26){const want=Math.min(1,d/220),dx=(ai.spot.x-f.x)/d,dy=(ai.spot.y-f.y)/d;tdJoy={x:dx*want-me.vx/600,y:dy*want-me.vy/600}}else tdJoy={x:-me.vx/500,y:-me.vy/500};
  const my=Math.hypot(f.x-CU_HC.x,f.y-CU_HC.y);
  for(const p of aliveIds()){const g=fOf(p);if(!g)continue;const dc=Math.hypot(g.x-CU_HC.x,g.y-CU_HC.y),dm=Math.hypot(g.x-f.x,g.y-f.y);
    if(dc<CU_R[1]&&dc<my+20&&dm<170&&t<CU_BELL-2.2&&Math.random()<lastDt*(1+k.bold*2)){aiPress(b,"grab",{aim:()=>fOf(p)});ai.lbl="밀어내기";break}}},{td:true});

// ================= 🎨 색깔 기억 발판 (top-down grid) =================
const MM_COL=["#ff5a6e","#4fa3ff","#5ed870","#ffcf3d","#c47aff","#ff9a3a"],MM_NAME=["빨강","파랑","초록","노랑","보라","주황"];
const MM_C=5,MM_R=4,MM_TW=170,MM_TH=112,MM_X0=(W-MM_C*MM_TW)/2,MM_Y0=160,MM_N=MM_C*MM_R;
const mmTile=i=>({x:MM_X0+(i%MM_C)*MM_TW,y:MM_Y0+Math.floor(i/MM_C)*MM_TH});
const mmAt=f=>{const c=Math.floor((f.x-MM_X0)/MM_TW),r=Math.floor((f.y-MM_Y0)/MM_TH);return c>=0&&c<MM_C&&r>=0&&r<MM_R?r*MM_C+c:-1};
function mmPlan(){if(xtL.mmp&&xtL.mmpd===G.sd)return xtL.mmp;const R=rng((G.sd||1)*67+5),L=[];let t=2;
  for(let k=0;k<40&&t<600;k++){const nc=Math.min(6,3+Math.floor(k/2)),show=Math.max(1.5,3.2-k*.17),hide=Math.max(1.3,2.6-k*.11),keep=k<2?6:k<4?4:k<7?3:2;
    const tg=Math.floor(R()*nc),c=new Array(MM_N).fill(-1),idx=[...Array(MM_N).keys()];for(let i=MM_N-1;i>0;i--){const j=Math.floor(R()*(i+1));[idx[i],idx[j]]=[idx[j],idx[i]]}
    idx.slice(0,keep).forEach(i=>c[i]=tg);for(const i of idx.slice(keep)){let v=Math.floor(R()*nc);if(v===tg)v=(v+1+Math.floor(R()*(nc-1)))%nc;c[i]=v}
    L.push({k,t,show,hide,drop:1.8,tg,c});t+=show+hide+1.8+.6}
  xtL.mmp=L;xtL.mmpd=G.sd;return L}
function mmState(){if(G.ph!=="play"||G.m!=="memo")return null;const e=eSec();for(const r of mmPlan()){const a=e-r.t;if(a<0)return{r,show:false,pre:1,drop:false};
    if(a<r.show)return{r,show:true,a};if(a<r.show+r.hide)return{r,show:false,cue:true,left:r.show+r.hide-a,warn:r.show+r.hide-a<.7};if(a<r.show+r.hide+r.drop)return{r,show:false,drop:true,a:a-r.show-r.hide};}return null}
const mmGone=(st,i)=>!!(st&&st.drop&&st.r.c[i]!==st.r.tg);
function mmDraw(t){const st=mmState();
  for(let i=0;i<MM_N;i++){const q=mmTile(i);let x=q.x+5,y=q.y+5,w=MM_TW-10,h=MM_TH-10;
    if(mmGone(st,i)){const u=Math.min(1,st.a/.5);if(u>=1)continue;x+=w*u/2;y+=h*u/2+u*30;w*=1-u;h*=1-u;ctx.globalAlpha=1-u}
    const c=st&&st.show?MM_COL[st.r.c[i]]:st&&st.drop?MM_COL[st.r.tg]:"#7a7090",sh=st&&st.warn&&st.r.c[i]!==st.r.tg?Math.sin(t*70)*2:0;
    ctx.fillStyle="#000";roundRect(ctx,x+sh-3,y-3,w+6,h+12,12);ctx.fill();ctx.fillStyle=darker(c,.7);roundRect(ctx,x+sh,y+6,w,h,10);ctx.fill();ctx.fillStyle=c;roundRect(ctx,x+sh,y,w,h,10);ctx.fill();
    ctx.fillStyle="rgba(255,255,255,.25)";roundRect(ctx,x+sh+8,y+6,w-16,8,4);ctx.fill();
    if(st&&!st.show&&!st.drop){ctx.textAlign="center";outlined(ctx,"?",x+w/2,y+h/2+12,"rgba(255,255,255,.7)",34,FONT_D,5)}ctx.globalAlpha=1}}
addMode("memo",{name:"색깔 기억 발판",icon:"🎨",desc:"색 기억 → 그 색 발판만 남음 (탑다운)",min:1,elim:true,opts:[],keys:["🎨 색 기억 → 제시된 색 발판으로 · ",{k:"shove"}," 밀치기"]},{key:"mm",td:true,
  cfg:{spd:.9,dcd:()=>1800},
  make(){return{id:"memo",w:W,h:H,open:true,void:"#120a24",floor(t){ctx.fillStyle="#120a24";ctx.fillRect(0,0,W,H);ctx.fillStyle="rgba(255,255,255,.4)";
    for(let i=0;i<50;i++){const x=(i*211)%W,y=(i*97+t*10*(1+i%3))%H;ctx.fillRect(x,y,2,2)}mmDraw(t)}}},
  arena(){return tdMap()},
  start(){G.mm={s:1}},
  host(){const now=Date.now();if(now<G.st)return;const alive=allPeers().filter(p=>!G.out.includes(p));if(G.n0>=2?alive.length<=1:alive.length===0)elimOver(alive,"🎨")},
  round(){mmPlan();const i=Math.floor(Math.random()*MM_N),q=mmTile(i);placeMe({x:q.x+MM_TW/2-PW/2+(Math.random()-.5)*60,y:q.y+MM_TH/2-PH+8+(Math.random()-.5)*30})},
  tick(dt,now){const st=mmState();if(st&&st.drop&&xtL.dr!==st.r.k){xtL.dr=st.r.k;lsfx("boom",.4)}
    if(!playing()||isOut(myPeer)||(me.z||0)>0||now-xtReq<400)return;const i=mmAt(feet(me.x,me.y));
    if(i<0||mmGone(st,i)&&st.a>.25){xtReq=now;toHost("fall",{});popup(me.x+PW/2,me.y-20,"으아아~","#a99cc8");lsfx("fall")}},
  overlay(){const st=mmState(),alive=allPeers().filter(p=>!isOut(p)).length;ctx.textAlign="left";outlined(ctx,`🎨 생존 ${alive}명`,16,36,"#f4eefc",22);
    if(st){ctx.textAlign="center";if(st.show)outlined(ctx,`👀 기억 ${Math.ceil(st.r.show-st.a)}`,W/2,52,"#fff",40,FONT_D,8);
      else if(st.cue||st.drop){const c=MM_COL[st.r.tg],y0=60;ctx.fillStyle="#000";roundRect(ctx,W/2-130,y0,260,74,16);ctx.fill();ctx.fillStyle=c;roundRect(ctx,W/2-124,y0+6,248,62,12);ctx.fill();
        outlined(ctx,MM_NAME[st.r.tg]+(st.cue?` ${Math.ceil(st.left)}`:""),W/2,y0+52,"#fff",40,FONT_D,8)}}
    if(isOut(myPeer))hint("👻 탈락 · 관전 중","#a99cc8");else hint(["🎨 색 기억 → 제시된 색 발판으로 · ",{k:"shove"}," 밀치기"])}
});
if(typeof botAI==="function")botAI("memo",(b,k)=>{const st=mmState(),ai=aiOf(b),f=feet(me.x,me.y);if(!st){tdJoy={x:0,y:0};return}
  if(st.show){if(ai.mr!==st.r.k){ai.mr=st.r.k;ai.mem={}}for(let i=0;i<MM_N;i++)if(ai.mem[i]===undefined&&Math.random()<lastDt*(.6+k.s*2.2))ai.mem[i]=Math.random()<.6+k.s*.38?st.r.c[i]:Math.floor(Math.random()*6)}
  const go=i=>{const q=mmTile(i),tx=q.x+MM_TW/2+(ai.ox||0),ty=q.y+MM_TH/2+(ai.oy||0);if(Math.hypot(tx-f.x,ty-f.y)<14){tdJoy={x:0,y:0};return}tdSteer(b,tx,ty,{near:12})};
  if(st.cue||st.drop){ai.lbl="기억한 칸";if(ai.pick==null||ai.pickR!==st.r.k){const mine=[...Array(MM_N).keys()].filter(i=>ai.mem&&ai.mem[i]===st.r.tg),L=mine.length?mine:[...Array(MM_N).keys()];
      let best=0,bd=1e9;for(const i of L){const q=mmTile(i),d=Math.hypot(q.x+MM_TW/2-f.x,q.y+MM_TH/2-f.y)+Math.random()*60;if(d<bd){bd=d;best=i}}ai.pick=best;ai.pickR=st.r.k;ai.ox=(Math.random()-.5)*70;ai.oy=(Math.random()-.5)*40}
    return go(ai.pick)}
  ai.lbl="대기";const i=mmAt(f);if(i<0)return go(Math.floor(MM_N/2));const q=mmTile(i);if(Math.abs(f.x-(q.x+MM_TW/2))>MM_TW/2-30||Math.abs(f.y-(q.y+MM_TH/2))>MM_TH/2-24)return go(i);tdJoy={x:0,y:0}},{td:true});

// ---------- menu, party pool, music ----------
(function(){const add=(tab,ids)=>{const g=MODE_GROUPS.find(x=>x[0].includes(tab));if(g)for(const m of ids)if(!g[1].includes(m))g[1].push(m)};
  add("싸움",["mole","bal","snap"]);add("숨기·술래",["frz"]);add("대결",["curl"]);add("달리기·생존",["memo"]);
  for(const m of ["mole","frz","snap","bal","curl","memo"])if(!PARTY_MODES.includes(m))PARTY_MODES.push(m);
  if(typeof TRACKS!=="undefined"){TRACKS.mole=TRACKS.mole||TRACKS.paint||TRACKS.gems;TRACKS.frz=TRACKS.frz||TRACKS.tag;TRACKS.snap=TRACKS.snap||TRACKS.koth||TRACKS.crown;
    TRACKS.bal=TRACKS.bal||TRACKS.sumo;TRACKS.curl=TRACKS.curl||TRACKS.bumper||TRACKS.sumo;TRACKS.memo=TRACKS.memo||TRACKS.hex||TRACKS.race}})();
// bots: the shove-happy personality layer must not drag a bot off the right tile / out of its stop
if(typeof aggPost==="function"){const _apL=aggPost;aggPost=function(b,td){
  if(G.m==="memo")return;
  if(G.m==="curl"&&cuIn()>CU_BELL-1.8)return;
  return _apL(b,td)}}
// top-down: W/↑ walk up, so the jump keycap shows the other jump key (Space)
{const _tokL=tokenize;tokenize=function(parts){if(typeof tdOn!=="function"||!tdOn()||touchMode())return _tokL(parts);
  const alt=(KEYS.jump||[]).find(c=>c!=="KeyW"&&c!=="ArrowUp")||"Space";
  return _tokL(parts.map(p=>p&&typeof p==="object"&&p.k==="jump"?"\u0000J":p)).map(t=>t.t==="s"&&t.v==="\u0000J"?{t:"k",v:keyLabel(alt)}:t)}}
