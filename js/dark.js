"use strict";
// ================= 👁 어둠 탈출 (top-down, 데바데풍) =================
// One 술래 (two from 8 players) against everyone else in a dark house. Survivors stand next to ⚙ machines to fix them;
// once enough are fixed the two 🚪 doors open. Two hits put a survivor in a ⛓ cage where they got caught; a teammate
// standing by them frees them, and staying caged too long (or a third cage) is out. Nothing needs a button: touching does it.
// Vision: the 술래 carries a long narrow flashlight, survivors a small round lantern; machines being fixed glow.
XKEYS.push("dk");XTOPICS.push("dkab","dkuse","dkfix","dkhit","dkfree","dkheal","dkesc","dkpl","dkbr","dkact","dkop");
const DK={OPEN:1600,NOISE:720,CAMP:260,HIDE:20000,KSPD:1.32,WIN_SLOW:.35,PL_R:78,PL_STUN:2000,BRK:2000,REP:27,FIX_R:86,HELP_R:74,FREE_T:1.2,HEAL_T:2,CAGE:[30000,15000],LEAD:5000,STUN:1100,BOOST:2000,GATE_R:96,EGC:40000};
// 술래 abilities: picked from 3 cards (one each from 3 different kinds) during the 10 s start
const DK_AB={
  pulse:{c:"탐지",i:"📡",n:"탐지 펄스",d:"3초 · 생존자 전원 위치",cd:25000},
  ears:{c:"탐지",i:"👂",n:"예민한 귀",d:"소리 범위 1300"},
  lunge:{c:"공격",i:"⚡",n:"돌진",d:"0.7초 · 속도 1.9배",cd:9000},
  rage:{c:"공격",i:"💢",n:"광폭",d:"공격 후 멈칫 0.3초 · 판자 부수기 0.8초"},
  tp:{c:"기동",i:"🌀",n:"순간이동",d:"가장 많이 고친 기계로",cd:35000},
  tracker:{c:"기동",i:"👟",n:"추적자",d:"속도 +8% · 창틀 그대로"},
  kick:{c:"유틸",i:"🦶",n:"걷어차기",d:"기계 -25% · 12초 잠금",cd:20000},
  steel:{c:"유틸",i:"⛓",n:"강철 감옥",d:"감옥 45/25초 · 구출 2.4초"}};
const DK_CATC={탐지:"#4cc3ff",공격:"#ff5a6e",기동:"#b48cff",유틸:"#ffcf3d"};
const dkAb=()=>G.dk&&G.dk.ab,dkHas=id=>dkAb()===id;
const dkNoise=()=>dkHas("ears")?1300:DK.NOISE,dkFreeT=()=>dkHas("steel")?2.4:DK.FREE_T,dkCageT=n=>dkHas("steel")?[45000,25000][Math.min(1,n-1)]:DK.CAGE[Math.min(1,n-1)];
const dkLead=()=>G.dk&&Date.now()<G.st+DK.LEAD;
function dkDealCards(){const by={};for(const id in DK_AB)(by[DK_AB[id].c]=by[DK_AB[id].c]||[]).push(id);
  const cats=shuffled(Object.keys(by)).slice(0,3);return cats.map(c=>by[c][Math.floor(Math.random()*by[c].length)])}
// 술래 presses the ability key
function dkUseAb(){const s=G.dk;if(!s||!dkIt(myPeer)||!s.ab||dkLead()||isOut(myPeer))return;const A=DK_AB[s.ab],now=Date.now();if(!A.cd||now<(s.cd||0))return;
  if(s.ab==="kick"&&!dkKickGen(feet(me.x,me.y)))return;if(s.ab==="lunge")xtL.lg=now+700;toHost("dkuse",{})}
function dkKickGen(f){const s=G.dk,M=tdMap();let bi=-1,bd=DK.FIX_R+40;M.gens.forEach((g,i)=>{const d=Math.hypot(f.x-g.x,f.y-(g.y+40));if(s.g[i]<1&&s.g[i]>0&&d<bd){bd=d;bi=i}});return bi>=0?{i:bi}:null}
if(typeof BLIPS!=="undefined")BLIPS.beat=[["t",62,44,0,.1,1],["t",58,40,.17,.12,.75]];
const dkS=()=>G.dk,dkIt=p=>!!(G.dk&&G.dk.k.includes(p)),dkCaged=p=>!!(G.dk&&G.dk.cg[p]),dkHurt=p=>!!(G.dk&&G.dk.hu[p]&&!G.dk.cg[p]);
const dkEsc=p=>!!(G.dk&&G.dk.esc[p]),dkFree=p=>!!G.dk&&!dkIt(p)&&!dkCaged(p)&&!isOut(p);
// what E does for a survivor standing here (teammates first, then a machine)
function dkTask(f){const s=G.dk,M=tdMap();let best=null,bd=1e9;
  for(const p of dkSurv()){if(p===myPeer||isOut(p)||isHid(p))continue;const c=s.cg[p],g=c?{x:c.x,y:c.y}:dkHurt(p)?fOf(p):null;if(!g)continue;const d=Math.hypot(g.x-f.x,g.y-f.y);
    if(d<DK.HELP_R&&d-(c?1000:500)<bd){bd=d-(c?1000:500);best={k:c?"free":"heal",p}}}
  if(best||dkLead())return best;const now=Date.now();M.gens.forEach((g,i)=>{const d=Math.hypot(f.x-g.x,f.y-(g.y+40));if(s.g[i]<1&&now>=((s.blk||{})[i]||0)&&d<DK.FIX_R&&d<bd){bd=d;best={k:"fix",i}}});return best}
function dkTaskOk(a,f){const s=G.dk,M=tdMap();if(!a)return false;
  if(a.k==="fix"){const g=M.gens[a.i];return s.g[a.i]<1&&!dkLead()&&Date.now()>=((s.blk||{})[a.i]||0)&&Math.hypot(f.x-g.x,f.y-(g.y+40))<DK.FIX_R+12}
  const c=s.cg[a.p],g=a.k==="free"?(c&&{x:c.x,y:c.y}):(dkHurt(a.p)&&!isHid(a.p)&&fOf(a.p));return!!g&&Math.hypot(g.x-f.x,g.y-f.y)<DK.HELP_R+12}
const dkWantMove=()=>tdJoy?Math.hypot(tdJoy.x||0,tdJoy.y||0)>.35:!!(keys.left||keys.right||tdK.up||tdK.down);
const dkHidSp=p=>{const k=hiddenIn(p);return k>=0?(tdMap().spots||[])[k]:null};
const dkSurv=()=>allPeers().filter(p=>G.dk&&!dkIt(p));
const dkDone=()=>(G.dk?G.dk.g.filter(v=>v>=1).length:0);
// 🪟 windows: a narrow gap cut into a room wall (the 술래 climbs through slowly). 🪵 pallets: stand in doorways; dropped, they block only the 술래.
function dkProps(M,R){const T=24,inner=w=>w.z===34&&w.top==="#b8a4d8"&&w.x>0&&w.y>0&&w.x+w.w<M.w&&w.y+w.h<M.h,lines={};
  for(const w of M.walls)if(inner(w)){const v=w.w===T;if(!v&&w.h!==T)continue;const key=(v?"v":"h")+(v?w.x:w.y);(lines[key]=lines[key]||[]).push(w)}
  const doors=[],longs=[];
  for(const k in lines){const v=k[0]==="v",L=lines[k].sort((a,b)=>v?a.y-b.y:a.x-b.x);
    for(let i=0;i<L.length;i++){const w=L[i],len=v?w.h:w.w;if(len>=250)longs.push({w,v});
      if(i){const q=L[i-1],a=v?q.y+q.h:q.x+q.w,b=v?w.y:w.x;if(b-a>=126&&b-a<=154)doors.push({v,at:v?w.x+T/2:w.y+T/2,a,b})}}}
  const pick=(arr,n,cx)=>{const out=[];while(out.length<n&&arr.length){let bi=0,bd=-1;arr.forEach((o,i)=>{const c=cx(o);let d=out.length?Math.min(...out.map(q=>{const e=cx(q);return Math.hypot(e.x-c.x,e.y-c.y)})):R()*999;if(d>bd){bd=d;bi=i}});out.push(arr.splice(bi,1)[0])}return out};
  const rooms=Math.max(1,Math.round(M.w/540*M.h/450));
  const wins=pick(longs,Math.max(2,Math.round(rooms*.35)),o=>({x:o.w.x+o.w.w/2,y:o.w.y+o.w.h/2})).map(({w,v})=>{const G2=74,len=v?w.h:w.w,s0=(v?w.y:w.x)+Math.round(len/2-G2/2);
    const i=M.walls.indexOf(w);M.walls.splice(i,1);
    if(v){M.walls.push(Object.assign({},w,{h:s0-w.y}),Object.assign({},w,{y:s0+G2,h:w.y+w.h-s0-G2}));return{v,x:w.x,y:s0,w:T,h:G2}}
    M.walls.push(Object.assign({},w,{w:s0-w.x}),Object.assign({},w,{x:s0+G2,w:w.x+w.w-s0-G2}));return{v,x:s0,y:w.y,w:G2,h:T}});
  const pals=pick(doors,Math.max(3,Math.round(rooms*.45)),d=>d.v?{x:d.at,y:(d.a+d.b)/2}:{x:(d.a+d.b)/2,y:d.at}).map(d=>{const T2=T/2;
    const r=d.v?{x:d.at-T2,y:d.a,w:T,h:d.b-d.a}:{x:d.a,y:d.at-T2,w:d.b-d.a,h:T};return Object.assign(r,{v:d.v,cx:r.x+r.w/2,cy:r.y+r.h/2})});
  M.wins=wins;M.pals=pals;
  wins.forEach((o,i)=>M.rocks.push({x:o.x+o.w/2,y:o.y+o.h,r:-FR-1,wi:i,draw:dkDrawWin}));
  pals.forEach((o,i)=>M.rocks.push({x:o.cx,y:o.y+o.h,r:-FR-1,pi:i,draw:dkDrawPal}));return M}
function dkDrawWin(k){const o=tdMap().wins[k.wi];drawWall({x:o.x,y:o.y,w:o.w,h:o.h,z:12,top:"#e6dafa",side:"#8a78b0",low:1});
  ctx.fillStyle="rgba(170,222,255,.3)";if(o.v)ctx.fillRect(o.x,o.y-40,o.w,o.h);else ctx.fillRect(o.x+6,o.y-40,o.w-12,26);
  if(o.v)for(const y of [o.y-47,o.y+o.h-47])inkR(o.x-2,y,o.w+4,9,4,"#c9b2f0",2.8);
  else{for(const x of [o.x-3,o.x+o.w-7])inkR(x,o.y-46,10,46,4,"#c9b2f0",2.8);inkL("rgba(255,255,255,.7)",3,[o.x+16,o.y-20,o.x+26,o.y-34],[o.x+26,o.y-20,o.x+32,o.y-29])}}
function dkDrawPal(k){const o=tdMap().pals[k.pi],s=G.dk,st=s&&s.pl?s.pl[k.pi]||0:0,br=s&&s.pb&&s.pb[k.pi],sh=br?Math.sin(performance.now()/25)*2:0;
  const wood={top:"#d9a468",side:"#b57c4a",deco:(q,z)=>{if(q.w>q.h)for(let x=q.x+16;x<q.x+q.w-8;x+=22)inkL("rgba(35,34,45,.4)",2.4,[x,q.y-z+3,x,q.y+q.h-4]);else for(let y=q.y-z+14;y<q.y+q.h-z-4;y+=22)inkL("rgba(35,34,45,.4)",2.4,[q.x+3,y,q.x+q.w-3,y]);
    const fy=q.y+q.h-z;if(z>40){inkC(q.x+7,fy+9,2,"#c3c7d2",1.6);inkC(q.x+q.w-7,fy+9,2,"#c3c7d2",1.6);inkL("rgba(35,34,45,.4)",2.4,[q.x+5,fy+z/2,q.x+q.w-5,fy+z/2])}}};
  if(st===2){for(let i=0;i<5;i++){const a=i*1.3+k.pi;ctx.save();ctx.translate(o.cx+Math.cos(a)*o.w*.3+(i-2)*6,o.cy+Math.sin(a)*o.h*.3);ctx.rotate(a);SP(ctx,"M-11 -4L8 -3.4L12 0L9 4L-9 3.6L-12 0Z","#c98d55",2.4);ctx.restore()}return}
  if(st===1){ctx.save();ctx.translate(sh,0);drawWall(Object.assign({x:o.x-(o.v?4:0),y:o.y-(o.v?0:4),w:o.w+(o.v?8:0),h:o.h+(o.v?0:8),z:18},wood));ctx.restore();return}
  // standing: leaned against one side of the doorway
  drawWall(Object.assign(o.v?{x:o.x+2,y:o.y+4,w:o.w-4,h:22,z:72}:{x:o.x+4,y:o.y+2,w:26,h:o.h-4,z:72},wood))}
const dkInR=(o,x,y,m,n)=>x>o.x-m&&x<o.x+o.w+m&&y>o.y-n&&y<o.y+o.h+n;
const dkWinZ=(o,x,y)=>o.v?dkInR(o,x,y,40,6):dkInR(o,x,y,6,40);
const dkPalZ=(o,x,y)=>o.v?dkInR(o,x,y,30,4):dkInR(o,x,y,4,30);
function dkNearPal(f,st){const M=tdMap(),s=G.dk;let bi=-1,bd=DK.PL_R;M.pals.forEach((o,i)=>{if((s.pl[i]||0)!==st)return;const d=Math.hypot(o.cx-f.x,o.cy-f.y);if(d<bd){bd=d;bi=i}});return bi}
function dkMapExtras(M,R){ // machines spread over the rooms, a door in the middle of the left and right walls
  dkProps(M,R);
  const pts=[];for(let tr=0;tr<400&&pts.length<40;tr++){const x=80+R()*(M.w-160),y=110+R()*(M.h-200);if(tdFree(M,x,y,58)&&tdFree(M,x,y+46,FR+8)&&!M.pals.concat(M.wins).some(o=>Math.hypot((o.cx||o.x+o.w/2)-x,(o.cy||o.y+o.h/2)-y)<130))pts.push({x,y})}
  const n=12,gens=[];for(let i=0;i<n&&pts.length;i++){let best=0,bd=-1;for(let j=0;j<pts.length;j++){const p=pts[j];
      let d=Math.min(...gens.map(g=>Math.hypot(g.x-p.x,g.y-p.y)),Math.hypot(p.x-M.w/2,p.y-M.h/2)*1.4);if(!gens.length)d=Math.hypot(p.x-M.w/2,p.y-M.h/2)+R()*50;if(d>bd){bd=d;best=j}}
    gens.push(pts.splice(best,1)[0])}
  gens.forEach((g,i)=>M.rocks.push({x:g.x,y:g.y,r:30,gi:i,draw:dkDrawGen}));
  M.gens=gens;M.gensAll=gens;const gy=Math.round(M.h/2/50)*50,
    // the exits stand against the outer walls, at the free spot nearest the middle (a room wall may end right there)
    gate=(x,s)=>{for(let k=0;k<40;k++){const y=gy+(k%2?1:-1)*Math.ceil(k/2)*40;if(y>150&&y<M.h-90&&tdFree(M,x-s*14,y+8,40)&&tdFree(M,x-s*50,y+12,34)&&tdFree(M,x-s*14,y-34,40)&&!M.gens.some(g=>Math.hypot(g.x-x,g.y-y)<140)&&!M.pals.some(o=>Math.hypot(o.cx-x,o.cy-y)<120))return{x,y,s}}return{x,y:gy,s}};
  M.gates=[gate(58,-1),gate(M.w-58,1)];M.gates.forEach((g,i)=>M.rocks.push({x:g.x-g.s*14,y:g.y-22,r:-FR-1,di:i,draw:dkDrawGate}));M.lights=[];return M}
// the exit: a big barred door, swung open with light behind it once enough machines run
function dkDrawGate(k){const op=G.dk&&G.dk.open,t=performance.now()/1000;ctx.fillStyle="rgba(0,0,0,.28)";ctx.beginPath();ctx.ellipse(k.x,k.y+2,50,10,0,0,7);ctx.fill();
  tdArt(k.x,k.y,g=>{SP(g,"M-44 2L-44 -62C-44 -108 44 -108 44 -62L44 2Z","#8f86a8",3.6);SP(g,"M-32 0L-32 -58C-32 -92 32 -92 32 -58L32 0Z",op?"#c9ffe9":"#3a2f4a",3);
    if(op){SF(g,"M-20 0L-12 -62C-8 -72 8 -72 12 -62L20 0Z","#ffffff");for(const s of[-1,1])SP(g,`M${s*32} 0L${s*32} -62L${s*54} -56L${s*54} 8Z`,"#c98d55",3);SL(g,"M46 -28L46 -20M-46 -28L-46 -20","#ffd35c",4)}
    else{SP(g,"M-30 0L-30 -58C-29 -74 -14 -82 -1.5 -83L-1.5 0Z","#b57c4a",2.8);SP(g,"M30 0L30 -58C29 -74 14 -82 1.5 -83L1.5 0Z","#b57c4a",2.8);SL(g,"M-16 -4L-16 -74M16 -4L16 -74","#8a5a34",2.4);for(const y of[-56,-16]){SL(g,`M-30 ${y}L30 ${y}`,SI,8);SL(g,`M-30 ${y}L30 ${y}`,"#a9adbb",4)}SL(g,"M-7 -36C-7 -49 7 -49 7 -36",SI,7);SL(g,"M-7 -36C-7 -49 7 -49 7 -36","#dfe2ea",3);SP(g,"M-12 -37L12 -37L12 -19C6 -16 -6 -16 -12 -19Z","#ffd35c",3);SF(g,SE(0,-29,2.8),SI);SL(g,"M0 -28L0 -23",SI,2.8)}
    for(const s of[-1,1])SP(g,SE(s*24,-99,5.4),op?(Math.sin(t*5+s)>0?"#86efd2":"#4fae9b"):"#d9544f",2.6)})}
// a little machine: dark cabinet, a dial, a lever, two lamps; it shakes and puffs while being fixed, glows green when done
function dkDrawGen(k){const s=G.dk,v=s?s.g[k.gi]||0:0,done=v>=1,on=s&&Date.now()-(s.fx[k.gi]||0)<600,t=performance.now()/1000,j=on?Math.sin(t*40)*1.2:0;
  ctx.fillStyle="rgba(0,0,0,.3)";ctx.beginPath();ctx.ellipse(k.x,k.y+4,40,12,0,0,7);ctx.fill();
  tdArt(k.x+j,k.y,g=>{SP(g,"M20 -58L20 -72C20 -75 28 -75 28 -72L28 -58Z","#8f94a5",3);
    SP(g,"M-30 -61C-10 -64 10 -64 30 -61C35 -60 36 -54 35.5 -40L35 -4C35 2 32 4 26 4L-26 4C-32 4 -35 2 -35 -4L-35.5 -40C-36 -54 -35 -60 -30 -61Z","#a99cc8",3.6);
    SF(g,"M-33 -17L33 -17L33 -4C33 0 31 2 26 2L-26 2C-31 2 -33 0 -33 -4Z","#8576a8");SL(g,"M-34 -18L34 -18",SI,2.6);SL(g,"M-26 -56C-12 -58 6 -58 14 -57","#cfc5e6",3);
    SL(g,"M-22 -10L-22 -3M-14 -10L-14 -3M-6 -10L-6 -3",SI,2.6);SP(g,SE(-10,-38,13),"#fffdf8",3.2);
    SL(g,"M-18 -34L-16.4 -36M-10 -48L-10 -46M-2 -34L-3.6 -36",SI,1.8);g.save();g.translate(-10,-38);g.rotate(-Math.PI*.8+v*Math.PI*1.6);SL(g,"M0 2L0 -8",done?"#4fae9b":"#e8645a",3.2);g.restore();SF(g,SE(-10,-38,2.2),SI);
    SP(g,SE(12,-48,4.6),done?"#86efd2":"#5b5670",2.4);SP(g,SE(24,-48,4.6),!done&&on&&Math.floor(t*6)%2?"#ffd35c":"#5b5670",2.4);
    SL(g,"M17 -28L23 -14",SI,6.4);SL(g,"M17 -28L23 -14","#c3c7d2",2.8);SP(g,SE(16.5,-30,5),"#ff8073",2.8)});
  if(on&&!done)for(let i=0;i<3;i++){const u=(t*1.3+i/3)%1;ctx.globalAlpha=.7*(1-u);inkC(k.x+22+Math.sin(u*6+i)*4,k.y-78-u*30,5+u*6,"#eceaf4",2.2);ctx.globalAlpha=1}}
// machines to fix by survivor count (fast-forward balance 2026-12-22, 술래 1.32배: about half the survivors get out)
const DK_NEED=[1,1,1,3,6,8,9],DK_SPARE=2;
// which machines are in play this round (host picks, everyone filters the map to them)
function dkPickGa(M,count){const all=M.gensAll||M.gens,idx=all.map((_,i)=>i);if(count>=idx.length)return idx;
  const out=[idx.splice(Math.floor(Math.random()*idx.length),1)[0]];
  while(out.length<count){let bi=0,bd=-1;idx.forEach((j,k)=>{const d=Math.min(...out.map(o=>Math.hypot(all[o].x-all[j].x,all[o].y-all[j].y)))+Math.random()*40;if(d>bd){bd=d;bi=k}});out.push(idx.splice(bi,1)[0])}
  return out.sort((a,b)=>a-b)}
function dkApplyGa(M){const s=G.dk;if(!M||!M.gensAll||!s||!s.ga)return;const key=G.r+":"+s.ga.join(",");if(M._ga===key)return;M._ga=key;
  M.gens=s.ga.map(i=>M.gensAll[i]).filter(Boolean);M.rocks=M.rocks.filter(r=>r.draw!==dkDrawGen);M.gens.forEach((g,i)=>M.rocks.push({x:g.x,y:g.y,r:30,gi:i,draw:dkDrawGen}))}
function dkNeed(){const n=Math.max(1,dkSurv().length);return DK_NEED[Math.min(n,DK_NEED.length-1)]}
function dkOver(){const s=G.dk,sv=dkSurv(),esc=sv.filter(dkEsc),caught=sv.filter(p=>isOut(p)&&!dkEsc(p)),n=sv.length||1,win=esc.length*2>=n;
  const R=[...esc.map(p=>({n:peerName(p),v:"🚪 탈출"})),...s.k.filter(p=>allPeers().includes(p)).map(p=>({n:peerName(p),v:`👹 술래 · ${s.sc[p]|0}명 가둠`})),
    ...sv.filter(p=>!dkEsc(p)&&!isOut(p)).map(p=>({n:peerName(p),v:dkCaged(p)?"⛓ 감옥":"⌛ 시간 초과"})),...caught.map(p=>({n:peerName(p),v:"✖ 탈락"}))];
  if(!win){const k=R.filter(r=>r.v.startsWith("👹"));R.splice(0,R.length,...k,...R.filter(r=>!r.v.startsWith("👹")))}
  hostEnd(R,win?`🚪 생존자 승리 · ${esc.length}/${n} 탈출`:`👹 술래 승리 · ${n-esc.length}/${n} 못 나감`)}
function dkStrike(t,from,now,g,grab){const s=G.dk;s.ks[from]=now+DK.STUN;
  if(!s.hu[t]&&!grab){s.hu[t]=1;s.bo[t]=now+DK.BOOST;s.im[t]=now+DK.BOOST;s.ev={k:"hurt",t,by:from,at:now};return}
  const n=(s.hits[t]|0)+1;s.hits[t]=n;delete s.hu[t];s.sc[from]=(s.sc[from]|0)+1;
  if(n>=3){dkOut(t,now);s.ev={k:"out",t,by:from,at:now};return}
  s.cg[t]={t:now,n,x:Math.round(g.x),y:Math.round(g.y)};s.ev={k:"cage",t,by:from,at:now}}
function dkOut(p,now){const s=G.dk;delete s.cg[p];if(!G.out.includes(p)){G.out.push(p);G.ot[p]=now-G.st}}
// on small screens the canvas is shrunk a lot; HUD bits grow back by this much
const dkK=()=>{const c=typeof cv!=="undefined"&&cv&&cv.clientWidth?cv.clientWidth/W:1;return c<.8?Math.min(1.9,.8/c):1};
// "근처" made visible: a ring on the floor around everything you can stand by; inside it the ring lights up and fills
function dkRing(x,y,r,col,on,fill){ctx.save();ctx.lineWidth=on?5:3;ctx.setLineDash(on?[]:[10,8]);ctx.strokeStyle=on?col:"rgba(255,255,255,.45)";
  ctx.beginPath();ctx.ellipse(x,y,r,r*.72,0,0,7);ctx.stroke();ctx.setLineDash([]);
  if(on){ctx.fillStyle=col.replace(")",",.16)").replace("rgb","rgba");ctx.beginPath();ctx.ellipse(x,y,r,r*.72,0,0,7);ctx.fill()}
  if(fill>0){ctx.lineWidth=7;ctx.strokeStyle=col;ctx.beginPath();ctx.ellipse(x,y,r,r*.72,0,-Math.PI/2,-Math.PI/2+Math.min(1,fill)*Math.PI*2);ctx.stroke()}ctx.restore()}
// big progress bar at the bottom while I'm fixing / healing / freeing
// cages off screen: a small bubble on the screen edge pointing at it, ring = time left
function dkCageArrows(t){const s=G.dk;if(!s||!s.cg)return;const k=dkK(),r=21*k,m=r+18*k,now=Date.now(),X=x=>x-camX,Y=y=>y-camY;const placed=[];
  for(const p in s.cg){if(p===myPeer)continue;const c=s.cg[p],sx=X(c.x),sy=Y(c.y)-40;if(sx>-10&&sx<W+10&&sy>-10&&sy<H+10)continue;
    const cx=W/2,cy=H/2,dx=sx-cx,dy=sy-cy,sc=Math.min((W/2-m)/Math.abs(dx||1e-6),(H/2-m)/Math.abs(dy||1e-6)),bx=cx+dx*sc;let by=cy+dy*sc;if(bx<(xtL.pnR||0)+r&&by<(xtL.pnB||0)+r)by=(xtL.pnB||0)+r+8*k;for(let i=0;i<8&&placed.some(q=>Math.hypot(q[0]-bx,q[1]-by)<r*2.2);i++){if(Math.abs(by-cy)>H/2-m-2)bx+=bx<cx?r*2.3:-r*2.3;else by+=by<cy?r*2.3:-r*2.3}placed.push([bx,by]);const a=Math.atan2(sy-by,sx-bx);
    const T=dkCageT(c.n),u=1-clamp((now-c.t)/T,0,1),col=c.pz?"#a8a0c0":u<.35?"#ff5a6e":"#5ef0c0",pul=u<.35?1+.08*Math.sin(t*10):1;
    ctx.save();ctx.translate(bx,by);ctx.scale(pul,pul);
    ctx.fillStyle="rgba(0,0,0,.75)";ctx.beginPath();ctx.moveTo(Math.cos(a)*(r+15*k),Math.sin(a)*(r+15*k));ctx.lineTo(Math.cos(a+.6)*r,Math.sin(a+.6)*r);ctx.lineTo(Math.cos(a-.6)*r,Math.sin(a-.6)*r);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.fill();
    {const ca=Math.cos(a),sa=Math.sin(a),tip=r+15*k,base=r+4*k,w=7*k;ctx.fillStyle=col;ctx.strokeStyle="rgba(0,0,0,.8)";ctx.lineWidth=2*k;ctx.lineJoin="round";
      ctx.beginPath();ctx.moveTo(ca*tip,sa*tip);ctx.lineTo(ca*base-sa*w,sa*base+ca*w);ctx.lineTo(ca*base+sa*w,sa*base-ca*w);ctx.closePath();ctx.stroke();ctx.fill()}
    ctx.strokeStyle="rgba(255,255,255,.18)";ctx.lineWidth=3.5*k;ctx.beginPath();ctx.arc(0,0,r-1,0,7);ctx.stroke();
    ctx.strokeStyle=col;ctx.beginPath();ctx.arc(0,0,r-1,-Math.PI/2,-Math.PI/2+u*Math.PI*2);ctx.stroke();
    ctx.textAlign="center";ctx.textBaseline="middle";ctx.font=`${Math.round(19*k)}px ${FONT_D}`;ctx.fillText("⛓",0,1);ctx.textBaseline="alphabetic";ctx.restore()}}
function dkAbHud(t){const s=G.dk;if(!s||!s.ab||!dkIt(myPeer)||dkLead())return;const A=DK_AB[s.ab],k=dkK(),r=30*k,x=W/2,y=H-(cv.clientWidth<700?150:80)*k,now=Date.now();
  ctx.save();ctx.fillStyle="rgba(0,0,0,.65)";ctx.beginPath();ctx.arc(x,y,r+6*k,0,7);ctx.fill();ctx.fillStyle=DK_CATC[A.c];ctx.globalAlpha=.9;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();ctx.globalAlpha=1;
  if(A.cd){const left=(s.cd||0)-now;if(left>0){ctx.fillStyle="rgba(0,0,0,.6)";ctx.beginPath();ctx.moveTo(x,y);ctx.arc(x,y,r,-Math.PI/2,-Math.PI/2+Math.PI*2*(left/A.cd));ctx.closePath();ctx.fill()}}
  ctx.textAlign="center";outlined(ctx,A.i,x,y+10*k,"#fff",Math.round(28*k),FONT_D,4);
  if(A.cd){const left=Math.ceil(((s.cd||0)-now)/1000);if(left>0)outlined(ctx,String(left),x+r*.9,y-r*.55,"#fff",Math.round(16*k),FONT_D,4)}
  ctx.restore()}
function dkActBar(t){const a=xtL.act,s=G.dk;if(!a||!s||isOut(myPeer))return;let v,col,icon;
  if(a.k==="fix"){v=s.g[a.i]||0;col="#ffcf3d";icon="⚙"}else{const h=(xtL.help||{})[a.p]||0,c=a.k==="free";v=h/(c?dkFreeT():DK.HEAL_T);col=c?"#4cd964":"#ff8fb8";icon=c?"⛓":"🩹"}
  v=clamp(v,0,1);const k=dkK(),w=Math.min(W*(cv.clientWidth<700?.34:.5),520*k),h=26*k,x=W/2-w/2,y=H-(cv.clientWidth<700?150:90)*k;
  ctx.save();ctx.fillStyle="rgba(0,0,0,.65)";roundRect(ctx,x-6*k,y-6*k,w+12*k,h+12*k,(h+12*k)/2);ctx.fill();
  ctx.fillStyle="rgba(255,255,255,.14)";roundRect(ctx,x,y,w,h,h/2);ctx.fill();
  if(v>0){ctx.fillStyle=col;roundRect(ctx,x,y,Math.max(h,w*v),h,h/2);ctx.fill();ctx.fillStyle="rgba(255,255,255,.35)";roundRect(ctx,x+4*k,y+3*k,Math.max(h-8*k,w*v-8*k),h*.32,h*.16);ctx.fill()}
  ctx.textAlign="center";outlined(ctx,icon,x-h*.9,y+h*.78,"#fff",Math.round(26*k),FONT_D,4);
  outlined(ctx,Math.floor(v*100)+"%",W/2,y+h*.78,"#fff",Math.round(18*k),FONT_D,4);ctx.restore()}
function dkBar(x,y,v,col,icon){const k=dkK();ctx.save();ctx.translate(x,y);ctx.scale(k,k);x=0;y=0;const w=86;ctx.fillStyle="#000";roundRect(ctx,x-w/2-2,y-2,w+4,16,8);ctx.fill();ctx.fillStyle="rgba(255,255,255,.18)";roundRect(ctx,x-w/2,y,w,12,6);ctx.fill();
  ctx.fillStyle=col;roundRect(ctx,x-w/2,y,Math.max(8,w*Math.min(1,v)),12,6);ctx.fill();if(icon){ctx.textAlign="center";outlined(ctx,icon,x-w/2-16,y+12,"#fff",17,FONT_D,3)}ctx.restore()}
function dkRings(t,X,Y){const s=G.dk,M=tdMap(),f=feet(me.x,me.y),now=Date.now(),H2=xtL.help||{},near=(x,y,c)=>Math.hypot(x-f.x,y-f.y)<(c?520:250);
  M.gens.forEach((g,i)=>{if(s.g[i]>=1||!near(g.x,g.y+40))return;const on=xtL.fixing===i;dkRing(X(g.x),Y(g.y+40),DK.FIX_R,"rgb(255,207,61)",on,0);
    if(on)dkBar(X(f.x)+8,Y(f.y)-104-36*dkK(),s.g[i],"#ffcf3d","⚙")});
  for(const p of dkSurv()){if(p===myPeer||isOut(p))continue;const c=s.cg[p],g=c?{x:c.x,y:c.y}:dkHurt(p)&&!isHid(p)?fOf(p):null;if(!g||!near(g.x,g.y,!!c))continue;
    const h=Math.max(0,H2[p]||0),T=c?dkFreeT():DK.HEAL_T,on=h>0;dkRing(X(g.x),Y(g.y),DK.HELP_R,c?"rgb(94,240,192)":"rgb(255,150,170)",on,h/T);
    ctx.textAlign="center";outlined(ctx,c?"구출":"치료",X(g.x),Y(g.y)+DK.HELP_R*.72+12+10*dkK(),c?"#5ef0c0":"#ffa0b4",Math.round(16*dkK()),FONT_D,4)}
  if(s.open)for(const g of M.gates){if(!near(g.x,g.y))continue;dkRing(X(g.x),Y(g.y),DK.GATE_R,"rgb(94,240,192)",Math.hypot(g.x-f.x,g.y-f.y)<DK.GATE_R,0)}}
// top-left: machines as slots that fill up, then every survivor on a line with their state, then the 술래
function dkPanel(t){const k=dkK();ctx.save();ctx.scale(k,k);const s=G.dk,now=Date.now(),sv=dkSurv(),x0=12,y0=12,w=236;
  const rows=sv.length,h=58+rows*24+30;ctx.fillStyle="rgba(14,10,28,.78)";roundRect(ctx,x0,y0,w,h,14);ctx.fill();ctx.strokeStyle="#000";ctx.lineWidth=3;ctx.stroke();
  let y=y0+30;ctx.textAlign="left";
  if(s.open){outlined(ctx,"🚪 탈출문 열림",x0+12,y+4,"#5ef0c0",20,FONT_D,4)}
  else{outlined(ctx,"⚙",x0+12,y+4,"#fff",18,FONT_D,3);const vals=s.g.slice().sort((a,b)=>b-a).slice(0,s.need);
    vals.forEach((v,i)=>{const cx=x0+50+i*36,cy=y-2;ctx.fillStyle="#000";ctx.beginPath();ctx.arc(cx,cy,14,0,7);ctx.fill();ctx.fillStyle="#2e2844";ctx.beginPath();ctx.arc(cx,cy,12,0,7);ctx.fill();
      if(v>=1){ctx.fillStyle="#5ef0c0";ctx.beginPath();ctx.arc(cx,cy,12,0,7);ctx.fill();ctx.textAlign="center";outlined(ctx,"✓",cx,cy+6,"#fff",16,FONT_D,3);ctx.textAlign="left"}
      else if(v>0){ctx.fillStyle="#ffcf3d";ctx.beginPath();ctx.moveTo(cx,cy);ctx.arc(cx,cy,12,-Math.PI/2,-Math.PI/2+v*Math.PI*2);ctx.closePath();ctx.fill()}})}
  y+=24;ctx.fillStyle="rgba(255,255,255,.14)";ctx.fillRect(x0+10,y-8,w-20,2);
  for(const p of sv){y+=24;const esc=dkEsc(p),out=isOut(p)&&!esc,cg=dkCaged(p),hu=dkHurt(p),me_=p===myPeer;
    const [ic,col]=esc?["🚪","#ffcf3d"]:out?["✖","#8a84a0"]:cg?["⛓","#ff5a6e"]:hu?["🩸","#ffa0b4"]:["🙂","#f4eefc"];
    ctx.textAlign="left";outlined(ctx,ic,x0+12,y+4,"#fff",17,FONT_D,3);let nm=peerName(p);if(nm.length>7)nm=nm.slice(0,7)+"…";
    outlined(ctx,nm+(me_?" (나)":""),x0+40,y+4,col,16,FONT_B,3);
    if(cg){const c=s.cg[p],u=1-clamp((now-c.t)/dkCageT(c.n),0,1);ctx.fillStyle="#000";roundRect(ctx,x0+w-78,y-6,64,10,5);ctx.fill();ctx.fillStyle=c.pz?"#a8a0c0":u<.35?"#ff5a6e":"#ffcf3d";roundRect(ctx,x0+w-77,y-5,62*u,8,4);ctx.fill()}
    else if(!esc&&!out&&s.hits[p])outlined(ctx,"⛓".repeat(Math.min(2,s.hits[p])),x0+w-44,y+4,"#ff5a6e",13,FONT_D,3)}
  y+=30;ctx.textAlign="left";outlined(ctx,"👹 "+(s.ab?DK_AB[s.ab].i+" ":"")+s.k.map(p=>{const n=peerName(p);return n.length>8?n.slice(0,8)+"…":n}).join(", ")+(dkIt(myPeer)?" (나)":""),x0+12,y,"#ff7a86",16,FONT_B,3);ctx.restore();xtL.pnB=(y+14)*k;xtL.pnR=(x0+w)*k}
// a hurt survivor runs hot: a red pulse behind them, heat haze rising, a little shiver (world layer: only seen where it's lit)
function dkDrawHurt(c,t){const x=c.gx+PW/2,y=c.gy+PH-c.z,ph=(c.peer||"").length*1.7,p=.5+.5*Math.sin(t*7+ph);
  ctx.save();const g=ctx.createRadialGradient(x,y-26,6,x,y-26,58);g.addColorStop(0,`rgba(255,60,40,${.35+.3*p})`);g.addColorStop(1,"rgba(255,40,30,0)");ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y-26,58,0,7);ctx.fill();ctx.restore();
  const im=G.dk&&Date.now()<(G.dk.im[c.peer]||0),j=Math.sin(t*38+ph)*1.3;ctx.save();ctx.translate(j,0);if(im)ctx.globalAlpha=Math.floor(t*12)%2?.35:.9;drawChar(ctx,c,t);ctx.restore();
  ctx.save();ctx.globalCompositeOperation="lighter";const g2=ctx.createRadialGradient(x,y-24,4,x,y-24,30);g2.addColorStop(0,`rgba(255,70,40,${.18+.22*p})`);g2.addColorStop(1,"rgba(255,40,20,0)");ctx.fillStyle=g2;ctx.beginPath();ctx.arc(x,y-24,30,0,7);ctx.fill();ctx.restore();
  ctx.save();ctx.lineCap="round";for(let i=0;i<3;i++){const u=(t*.9+i/3+ph)%1,hx=x-14+i*14,hy=y-PH-8-u*34;ctx.globalAlpha=(1-u)*.85;ctx.strokeStyle="#ff6a4a";ctx.lineWidth=3;
    ctx.beginPath();for(let k=0;k<=6;k++){const yy=hy-k*3,xx=hx+Math.sin(k*1.2+t*6+i)*4;k?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy)}ctx.stroke()}
  ctx.globalAlpha=1;ctx.fillStyle="#7ad0ff";const d=(t*1.4+ph)%1;ctx.globalAlpha=1-d;ctx.beginPath();ctx.ellipse(x+18,y-PH+6+d*14,3,4.5,0,0,7);ctx.fill();ctx.restore();return true}
addMode("dark",{name:"괴물 집 탈출",icon:"🏚️",desc:"⚙ 기계 고치고 🚪 탈출 · 술래는 2대에 감옥 (탑다운)",min:2,elim:true,opts:[{k:"dkk",label:"술래",get vals(){return["r",...allPeers()]},fmt:v=>!v||v==="r"||!allPeers().includes(v)?"🎲 랜덤":"👹 "+peerName(v)}],
  keys:[{k:"grab"}," 수리·치료·구출·판자·숨기 · 🪟 창틀 = 술래 느림 · 👹 판자 부수기·숨은 곳 열기"]},{key:"dk",td:true,
  cfg:{spd:.9,noJump:1},
  spot:{st:()=>G.dk,canHide:p=>dkFree(p)&&!dkEsc(p),canSearch:p=>dkIt(p)&&Date.now()>=G.st+DK.LEAD,maxIn:DK.HIDE,
    found(t,by,now){if(!dkFree(t))return;const g=ffeet(t);if(g)dkStrike(t,by,now,g,true)}},
  btn(){const s=G.dk;if(!s||!s.pl||isOut(myPeer)||dkCaged(myPeer))return"—";const f=feet(me.x,me.y),u=spotUse(),hid=hiddenIn(myPeer)>=0;
    if(dkIt(myPeer)){if(dkNearPal(f,1)>=0)return"부수기"}
    else if(!hid){if(xtL.act)return"그만";const a=dkTask(f);if(a&&a.k!=="fix")return a.k==="free"?"구출":"치료";if(dkNearPal(f,0)>=0)return"판자";if(a)return"수리"}
    return u==="in"?"숨기":u==="out"?"나오기":u==="search"?"열기":"—"},
  act(){const s=G.dk;if(!s||!s.pl||!playing()||isOut(myPeer)||dkCaged(myPeer))return true;const f=feet(me.x,me.y);
    if(dkIt(myPeer)){const i=dkNearPal(f,1);if(i>=0){if(!s.pb[i])toHost("dkbr",{i});return true}
      if(spotUse()==="search"){const sp=nearSpot(tdMap(),f);if(sp&&!(s.op||{})[sp.k])toHost("dkop",{k:sp.k});return true}}
    else if(hiddenIn(myPeer)<0){if(xtL.act){xtL.act=null;return true}const a=dkTask(f);if(a&&a.k!=="fix"){xtL.act=a;xtL.aT=0;return true}
      const i=dkNearPal(f,0);if(i>=0){toHost("dkpl",{i});return true}if(a){xtL.act=a;xtL.aT=0;return true}}
    return!spotUse()},
  solids(){const s=G.dk;if(!s||!s.pl||!dkIt(myPeer))return null;const M=tdMap(),out=[];M.pals.forEach((o,i)=>{if(s.pl[i]===1)out.push(o)});return out},
  make(R){return dkMapExtras(makeHouse(R),R)},
  arena(){return tdMap()},
  timeup(){if(G.dk)dkOver()},
  start(){const pick=G.opt.dkk,ps0=shuffled(allPeers()),ps=ps0.includes(pick)?[pick,...ps0.filter(p=>p!==pick)]:ps0,k=1;
    G.dk={pk:dkDealCards(),ab:null,cd:0,pls:0,lg:0,blk:{},tp:null,k:ps.slice(0,k),g:tdMap().gens.map(()=>0),pl:tdMap().pals.map(()=>0),pb:{},ps:{},fx:{},lf:{},cg:{},hu:{},hits:{},esc:{},im:{},bo:{},ks:{},sc:{},open:0,need:0,end:G.st+tmo("dark",150)*1000+DK.LEAD-3500,ev:null};
    {const need=dkNeed(),M=tdMap();G.dk.ga=dkPickGa(M,Math.min((M.gensAll||M.gens).length,need+DK_SPARE));G.dk.g=G.dk.ga.map(()=>0);dkApplyGa(M);G.dk.need=Math.min(G.dk.g.length,need)}},
  host(){const s=G.dk;if(!s)return;const now=Date.now();if(now<G.st)return;const ps=allPeers(),gap=Math.min(500,now-(s.lh||now));s.lh=now;
    if(!s.k.some(p=>ps.includes(p))){dkOver();return} // the 술래 left: the survivors win
    if(!s.ab&&s.pk&&now>=G.st+DK.LEAD){s.ab=s.pk[Math.floor(Math.random()*s.pk.length)];s.ev={k:"ab",at:now}}
    spotHostTick(s,XT.dark.spot);
    for(const k in s.op||{}){const o=s.op[k];if(!ps.includes(o.by)){delete s.op[k];continue}if(now-o.at>=DK.OPEN){delete s.op[k];spotHost(s,XT.dark.spot,o.by,{k:+k,o:2})}}
    const kf=s.k.map(ffeet).filter(Boolean);
    for(const p in s.cg){if(!ps.includes(p)){delete s.cg[p];continue}const c=s.cg[p];
      // the 술래 standing by a cage stops its clock
      const pz=kf.some(g=>Math.hypot(g.x-c.x,g.y-c.y)<DK.CAMP)?1:0;if(pz)c.t+=gap;if(c.pz!==pz)c.pz=pz;
      if(now-c.t>dkCageT(c.n)){dkOut(p,now);s.ev={k:"out",t:p,at:now}}}
    for(const i in s.pb){const b=s.pb[i];if(!ps.includes(b.by)){delete s.pb[i];continue}if(now>=b.end){delete s.pb[i];s.pl[i]=2;s.ev={k:"brk",i:+i,at:now}}}
    if(!s.open&&dkDone()>=s.need){s.open=now;s.end=Math.min(s.end,now+DK.EGC);s.ev={k:"open",at:now}}
    const live=dkSurv().filter(p=>!isOut(p)&&!dkEsc(p));
    if(!live.length||now>=s.end||live.every(p=>dkCaged(p)))dkOver()},
  on(topic,from,d){const s=G.dk,now=Date.now();
    if(topic==="dkab"){const i=d.i|0;if(s&&G.ph==="play"&&dkIt(from)&&!s.ab&&s.pk&&s.pk[i]){s.ab=s.pk[i];s.ev={k:"ab",at:now}}return}
    if(!s||now<G.st||G.ph!=="play")return;if(topic==="spot")return spotHost(s,XT.dark.spot,from,d);const M=tdMap(),q=ffeet(from);if(!q)return;
    if(topic==="dkfix"){const i=d.g|0,g=M.gens[i];if(!g||s.g[i]>=1||now<G.st+DK.LEAD||now<((s.blk||{})[i]||0)||!dkFree(from)||isHid(from)||Math.hypot(q.x-g.x,q.y-g.y-40)>DK.FIX_R+60)return;
      const last=s.lf[from]||0,dt=Math.min(.3,Math.max(.05,(now-last)/1000));s.lf[from]=now;
      const others=Object.keys(s.fx).filter(k=>k.startsWith(i+"/")&&k!==i+"/"+from&&now-s.fx[k]<500).length;
      s.fx[i+"/"+from]=now;s.fx[i]=now;(s.ac||(s.ac={}))[from]={x:Math.round(g.x),y:Math.round(g.y),at:now};s.g[i]=Math.min(1,s.g[i]+dt/DK.REP*(others?.85:1));
      if(s.g[i]>=1)s.ev={k:"gen",g:i,at:now,by:from};return}
    if(topic==="dkpl"){const i=d.i|0,o=M.pals[i];if(!o||s.pl[i]!==0||!dkFree(from)||Math.hypot(o.cx-q.x,o.cy-q.y)>DK.PL_R+50)return;s.pl[i]=1;
      const st=s.k.filter(p=>{const g=ffeet(p);return g&&dkPalZ(o,g.x,g.y)});for(const p of st)s.ps[p]=now+DK.PL_STUN;
      s.ev={k:"pal",i,by:from,st:st.length,at:now};return}
    if(topic==="dkbr"){const i=d.i|0,o=M.pals[i];if(!o||s.pl[i]!==1||s.pb[i]||!dkIt(from)||now<(s.ps[from]||0)||Math.hypot(o.cx-q.x,o.cy-q.y)>DK.PL_R+50)return;
      s.pb[i]={by:from,at:now,end:now+(dkHas("rage")?800:DK.BRK)};return}
    if(topic==="dkuse"){const A=DK_AB[s.ab];if(!A||!A.cd||!dkIt(from)||now<(s.cd||0)||now<G.st+DK.LEAD)return;
      if(s.ab==="pulse"){s.pls=now+3000}
      else if(s.ab==="lunge"){s.lg=now+700}
      else if(s.ab==="tp"){let bi=-1,bv=-1;M.gens.forEach((g,i)=>{const v=s.g[i]<1?s.g[i]+Math.random()*.01:-1;if(v>bv){bv=v;bi=i}});if(bi<0)return;const g=M.gens[bi];s.tp={at:now,x:g.x,y:g.y,by:from}}
      else if(s.ab==="kick"){const kk=dkKickGen(q);if(!kk)return;s.g[kk.i]=Math.max(0,s.g[kk.i]-.25);s.blk[kk.i]=now+12000;s.ev={k:"kick",i:kk.i,at:now}}
      s.cd=now+A.cd;if(s.ab!=="kick")s.ev={k:"use",a:s.ab,at:now};return}
    if(topic==="dkop"){const k=d.k|0,sp=(M.spots||[])[k];if(!sp||!dkIt(from)||now<G.st+DK.LEAD||Object.values(s.op||{}).some(o=>o.by===from)||(s.op||{})[k])return;
      if(Math.hypot(q.x-sp.ix,q.y-sp.iy)>sp.r+60)return;(s.op||(s.op={}))[k]={by:from,at:now};return}
    if(topic==="dkact"){if(!dkFree(from)||isHid(from))return;(s.ac||(s.ac={}))[from]={x:Math.round(q.x),y:Math.round(q.y),at:now};return}
    const t=String(d.t||"");
    if(topic==="dkhit"){if(!dkIt(from)||!dkFree(t)||dkEsc(t)||now<(s.im[t]||0)||now<(s.ks[from]||0)||now<G.st+DK.LEAD)return;
      if(isHid(t))return;const g=ffeet(t);if(!g||Math.hypot(g.x-q.x,g.y-q.y)>FR*2+70)return;dkStrike(t,from,now,g,false);return}
    if(topic==="dkfree"){if(!dkFree(from)||!dkCaged(t))return;const c=s.cg[t];if(Math.hypot(c.x-q.x,c.y-q.y)>DK.HELP_R+70)return;
      delete s.cg[t];s.hu[t]=1;s.im[t]=now+2500;s.bo[t]=now+DK.BOOST;s.ev={k:"free",t,by:from,at:now};return}
    if(topic==="dkheal"){if(!dkFree(from)||!dkHurt(t)||t===from)return;const g=ffeet(t);if(!g||Math.hypot(g.x-q.x,g.y-q.y)>DK.HELP_R+70)return;
      delete s.hu[t];s.ev={k:"heal",t,by:from,at:now};return}
    if(topic==="dkesc"){if(!s.open||!dkFree(from)||dkEsc(from))return;if(!M.gates.some(g=>Math.hypot(g.x-q.x,g.y-q.y)<DK.GATE_R+80))return;
      s.esc[from]=now;dkOut(from,now);s.ev={k:"esc",t:from,at:now}}},
  round(){const M=tdMap(),s=G.dk;xtL.fa=0;xtL.fix=0;xtL.help={};xtL.marks=[];xtL.mk={};xtL.beat=0;xtL.ev=0;
    if(s&&dkIt(myPeer)){placeMe({x:M.w/2-PW/2+(s.k.indexOf(myPeer)*60),y:M.h/2-PH});return}
    let best=null,bd=-1;for(let i=0;i<14;i++){const p=tdSpawn(M),f=feet(p.x,p.y),d=Math.hypot(f.x-M.w/2,f.y-M.h/2)+Math.random()*120;if(d>bd){bd=d;best=p}}placeMe(best||tdSpawn(M))},
  lock(){const s=G.dk,now=Date.now();if(!s)return false;if(dkCaged(myPeer)||hiddenIn(myPeer)>=0||xtL.act)return true;if(dkIt(myPeer)&&(now<G.st+DK.LEAD||now<(s.ks[myPeer]||0)-DK.STUN+(dkHas("rage")?300:900)||(s.tp&&s.tp.by===myPeer&&now<s.tp.at+1200)||now<((s.ps||{})[myPeer]||0)||Object.values(s.pb||{}).some(b=>b.by===myPeer)||Object.values(s.op||{}).some(o=>o.by===myPeer)))return true;return false},
  speed(){const s=G.dk;if(!s)return 1;if(dkIt(myPeer)){const f=feet(me.x,me.y),now=Date.now();let v=DK.KSPD*(dkHas("tracker")?1.08:1);if(now<Math.max(xtL.lg||0,s.lg||0))v*=1.9;
      return!dkHas("tracker")&&(tdMap().wins||[]).some(o=>dkWinZ(o,f.x,f.y))?v*DK.WIN_SLOW:v}return Date.now()<(s.bo[myPeer]||0)?1.4:1},
  color(p){return dkIt(p)?"#5a1020":null}, // 술래 그림은 softart.js S_BOSS
  // no name tags in the dark; the 술래 is big, horned and smoking
  drawAs(c,t){c.noLabel=1;if(!c.ghost&&!dkIt(c.peer)&&dkHurt(c.peer))return dkDrawHurt(c,t);if(!dkIt(c.peer)||c.ghost)return false;const fx0=c.gx+PW/2,fy0=c.gy+PH-c.z,K=1.45;
    ctx.save();const g=ctx.createRadialGradient(fx0,fy0-6,4,fx0,fy0-6,70);g.addColorStop(0,"rgba(110,70,200,.5)");g.addColorStop(1,"rgba(60,30,120,0)");ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(fx0,fy0-6,72,30,0,0,7);ctx.fill();
    for(let i=0;i<4;i++){const u=(t*.8+i/4)%1;ctx.fillStyle=`rgba(64,44,110,${.5*(1-u)})`;ctx.beginPath();ctx.arc(fx0-30+i*20+Math.sin(t*2+i)*6,fy0-8-u*50,10+u*12,0,7);ctx.fill()}
    ctx.translate(fx0,fy0);ctx.scale(K,K);ctx.translate(-fx0,-fy0);drawChar(ctx,Object.assign({},c,{boss:1}),t);
    ctx.restore();
    if(c.s!=="tumble"){const x=fx0+((c.f||1)<0?-1:1)*4*K,y=fy0-37*K,e=ctx.createRadialGradient(x,y,2,x,y,30);e.addColorStop(0,`rgba(255,190,60,${.32+.2*Math.sin(t*4)})`);e.addColorStop(1,"rgba(255,170,40,0)");ctx.save();ctx.globalCompositeOperation="lighter";ctx.fillStyle=e;ctx.fillRect(x-30,y-30,60,60);ctx.restore()}return true},
  tick(dt,pnow){const s=G.dk;if(!s)return;const M=tdMap(),f=feet(me.x,me.y),now=Date.now(); // pnow: performance clock, for xtReq throttling only
    // facing, for the flashlight: follows movement, turns smoothly
    const sp=Math.hypot(me.vx||0,me.vy||0);if(sp>40){const a=Math.atan2(me.vy,me.vx),cur=xtL.fa||0;let d=((a-cur+3*Math.PI)%(2*Math.PI))-Math.PI;xtL.fa=cur+d*Math.min(1,dt*10)}
    // lights: machines being fixed glow a little, finished ones and open doors a lot
    M.lights=[];M.gens.forEach((g,i)=>{if(s.g[i]>=1)M.lights.push({x:g.x,y:g.y-10,r:210})});
    if(s.open)for(const g of M.gates)M.lights.push({x:g.x,y:g.y-20,r:240});
    // events
    if(s.ev&&s.ev.at!==xtL.ev){xtL.ev=s.ev.at;const e=s.ev,q=e.t&&fOf(e.t),mine=e.t===myPeer;
      if(e.k==="gen"){const g=M.gens[e.g];popup(g.x,g.y-70,"⚙ 완료!","#5ef0c0");stars(g.x,g.y-20);lsfx("power",.6);toast(`⚙ 기계 ${dkDone()}/${s.need}`)}
      if(e.k==="open"){toast("🚪 탈출문 열림!");lsfx("whistle",.7)}
      if(mine&&(e.k==="hurt"||e.k==="cage")){xtL.act=null;xtL.help={}}
      if(e.k==="hurt"&&q){popup(q.x,q.y-70,"쾅!","#ff5a6e");lsfx("shove",.7);if(mine&&!BOT)shakeUntil=Math.max(shakeUntil,performance.now()+220)}
      if(e.k==="cage"&&q){popup(q.x,q.y-70,"⛓ 감옥!","#ff5a6e");lsfx("wrong",.6);if(mine)toast("⛓ 감옥 · 동료 구조 대기")}
      if(e.k==="free"&&q){popup(q.x,q.y-70,"구출!","#5ef0c0");lsfx("correct",.6)}
      if(e.k==="heal"&&q){popup(q.x,q.y-70,"치료!","#5ef0c0");lsfx("coin",.4)}
      if(e.k==="esc"&&q){popup(q.x,q.y-70,"🚪 탈출!","#ffcf3d");lsfx("win",.5);if(mine)toast("🚪 탈출 성공")}
      if(e.k==="kick"){const g=M.gens[e.i];if(g){popup(g.x,g.y-80,"🦶 쾅","#ffcf3d");lsfx("shove",.8)}}
      if(e.k==="use"&&e.a==="pulse"&&!dkIt(myPeer)&&!BOT)toast("📡 위치 노출");
      if(e.k==="pal"){const o=M.pals[e.i];popup(o.cx,o.cy-60,e.st?"쾅! 기절":"🪵 쾅","#ffcf3d");lsfx("shove",.8);if(e.st&&dkIt(myPeer)&&!BOT)shakeUntil=Math.max(shakeUntil,performance.now()+300)}
      if(e.k==="brk"){const o=M.pals[e.i];popup(o.cx,o.cy-60,"와장창","#ff7a86");lsfx("shove",.6)}
      if(e.k==="out"&&mine)toast("✖ 탈락 · 관전")}
    // footprints the 술래 can see: anyone running leaves them, hurt survivors leave blood
    spotFx();
    if(s.tp&&s.tp.by===myPeer&&now>=s.tp.at+1200&&xtL.tpd!==s.tp.at){xtL.tpd=s.tp.at;const sp=dkStand(M,s.tp.x,s.tp.y+40,{x:s.tp.x,y:s.tp.y+90});me.x=sp.x-PW/2;me.y=sp.y-PH+8;me.vx=me.vy=0}
    if(dkIt(myPeer)){xtL.marks=(xtL.marks||[]).filter(m=>now-m.at<(m.b?7000:2600));
      for(const p of dkSurv()){if(isOut(p)||dkCaged(p)||isHid(p))continue;const o=others.get(p),g=fOf(p);if(!o||!g)continue;const v=Math.hypot(+o.p.vx||0,+o.p.vy||0);
        const k=xtL.mk[p];if((v>60||dkHurt(p))&&(!k||Math.hypot(k.x-g.x,k.y-g.y)>34)){xtL.mk[p]={x:g.x,y:g.y};xtL.marks.push({p,x:g.x,y:g.y,at:now,a:Math.atan2(+o.p.vy||0,+o.p.vx||0),b:dkHurt(p)})}}}
    if(!playing()||isOut(myPeer))return;
    if(dkIt(myPeer)){ // touch = hit
      if(pnow-xtReq>250&&now>=G.st+DK.LEAD)for(const p of dkSurv()){if(!dkFree(p)||dkEsc(p)||isHid(p)||now<(s.im[p]||0))continue;const g=fOf(p);if(!g)continue;
        if(Math.hypot(g.x-f.x,g.y-f.y)<FR*2+18){xtReq=pnow;toHost("dkhit",{t:p});break}}
      return}
    if(dkCaged(myPeer))return;
    // heartbeat
    let kd=1e9;for(const p of s.k){const g=fOf(p);if(g)kd=Math.min(kd,Math.hypot(g.x-f.x,g.y-f.y))}xtL.kd=kd;
    if(kd<560&&!BOT){const iv=.45+(kd/560)*.9;xtL.beat=(xtL.beat||0)+dt;if(xtL.beat>iv){xtL.beat=0;lsfx("beat",.35+(1-kd/560)*.5)}}
    if(hiddenIn(myPeer)>=0){xtL.fixing=-1;xtL.help={};xtL.act=null;return}
    // E starts fixing / healing / freeing; you stand still until it's done, E again, or you push to move
    const a=xtL.act,H=xtL.help||(xtL.help={});
    if(a&&(!dkTaskOk(a,f)||(dkWantMove()&&(xtL.aT||0)>.25))){xtL.act=null;xtL.help={}}
    xtL.fixing=xtL.act&&xtL.act.k==="fix"?xtL.act.i:-1;
    if(xtL.act){xtL.aT=(xtL.aT||0)+dt;me.vx=me.vy=0;
      if(xtL.act.k==="fix"){if(now-(xtL.fix||0)>220){xtL.fix=now;toHost("dkfix",{g:xtL.act.i})}}
      else{const p=xtL.act.p,c=xtL.act.k==="free";for(const k in H)if(k!==p)delete H[k];H[p]=(H[p]||0)+dt;
        if(now-(xtL.nz||0)>450){xtL.nz=now;toHost("dkact",{})}
        if(H[p]>=(c?dkFreeT():DK.HEAL_T)){toHost(c?"dkfree":"dkheal",{t:p});xtL.act=null;xtL.help={}}}}
    else xtL.help={};
    // doors
    if(s.open&&pnow-xtReq>400&&M.gates.some(g=>Math.hypot(g.x-f.x,g.y-f.y)<DK.GATE_R)){xtReq=pnow;toHost("dkesc",{})}},
  deco(){const s=G.dk;if(!s||G.ph!=="play"||!dkIt(myPeer))return;const now=Date.now();
    for(const m of xtL.marks||[]){if(m.b){const u=1-(now-m.at)/7000;ctx.save();ctx.translate(m.x,m.y);ctx.rotate(m.a);ctx.globalAlpha=Math.min(1,u*1.3);ctx.fillStyle="#e01828";
        for(const [ox,oy,r] of [[-6,-4,4.5],[4,3,3.5],[9,-6,2.5],[-1,8,2.5]]){ctx.beginPath();ctx.arc(ox,oy,r,0,7);ctx.fill()}ctx.restore();continue}
      const u=1-(now-m.at)/2600;ctx.save();ctx.translate(m.x,m.y);ctx.rotate(m.a);ctx.globalAlpha=u*.8;
      ctx.strokeStyle="#ff6a5a";ctx.lineWidth=3;ctx.lineCap="round";for(const o of [-6,0,6]){ctx.beginPath();ctx.moveTo(-8,o);ctx.lineTo(8,o+3);ctx.stroke()}ctx.restore()}},
  dark(){const s=G.dk;if(!s||isOut(myPeer))return null;
    if(dkIt(myPeer))return{r:120,a:.985,cone:{a:xtL.fa||0,half:.46,R:620}};
    return{r:205,a:.975}},
  post(t){const s=G.dk;if(!s||G.ph!=="play")return;const M=tdMap(),now=Date.now(),X=x=>x-camX,Y=y=>y-camY,iAmIt=dkIt(myPeer),out=isOut(myPeer);
    ctx.save();
    // the 술래's view: footprints and blood
    const mf=feet(me.x,me.y),lit=(x,y,r)=>Math.hypot(x-mf.x,y-mf.y)<(r||230);
    if(false)for(const m of xtL.marks||[]){if(!m.b)continue;const u=1-(now-m.at)/7000;ctx.save();ctx.translate(X(m.x),Y(m.y));ctx.rotate(m.a);ctx.globalAlpha=Math.min(1,u*1.3);
      ctx.fillStyle="#e01828";ctx.shadowColor="#ff2030";ctx.shadowBlur=10;for(const [ox,oy,r] of [[-6,-4,4.5],[4,3,3.5],[9,-6,2.5],[-1,8,2.5]]){ctx.beginPath();ctx.arc(ox,oy,r,0,7);ctx.fill()}ctx.restore()}
    if(false)for(const p of dkSurv()){if(!dkHurt(p)||isOut(p)||dkEsc(p))continue;const sp=dkHidSp(p),g=sp?{x:sp.ix,y:sp.iy-30}:fOf(p);if(!g)continue;
      const a=.7+.3*Math.sin(t*4),x=X(g.x),y=Y(g.y)-(sp?10:40);ctx.save();ctx.globalAlpha=a;ctx.shadowColor="#ff2030";ctx.shadowBlur=30;ctx.strokeStyle="#ff3a4a";ctx.lineWidth=6;
      ctx.beginPath();ctx.ellipse(x,y,28,42,0,0,7);ctx.stroke();ctx.fillStyle="rgba(255,40,60,.18)";ctx.fill();ctx.shadowBlur=0;ctx.textAlign="center";outlined(ctx,"🩸",x,y-50,"#fff",20,FONT_D,3);ctx.restore()}
    // machines: always faintly visible, with how far along they are
    M.gens.forEach((g,i)=>{const x=X(g.x),y=Y(g.y-64),v=s.g[i];if(x<-40||x>W+40||y<-40||y>H+40)return;if(!iAmIt&&!lit(g.x,g.y,260))return;const done=v>=1,on=now-(s.fx[i]||0)<600;
      ctx.globalAlpha=done?.95:on?.95:.6;ctx.fillStyle="rgba(10,8,20,.75)";ctx.beginPath();ctx.arc(x,y,17,0,7);ctx.fill();
      ctx.strokeStyle="rgba(255,255,255,.18)";ctx.lineWidth=5;ctx.beginPath();ctx.arc(x,y,14,0,7);ctx.stroke();
      ctx.strokeStyle=done?"#5ef0c0":"#ffcf3d";ctx.beginPath();ctx.arc(x,y,14,-Math.PI/2,-Math.PI/2+v*Math.PI*2);ctx.stroke();
      ctx.textAlign="center";ctx.globalAlpha=1;ctx.font=`15px ${FONT_B}`;ctx.fillStyle="#fff";ctx.fillText(done?"✓":"⚙",x,y+5)});
    // doors
    if(s.open)for(const g of M.gates){const x=X(g.x),y=Y(g.y-40);const b=y-92+Math.sin(t*4)*5,xx=x-g.s*14;for(const[c,w]of[[SI,12],["#86efd2",6]])inkL(c,w,[xx-14,b,xx,b+13,xx+14,b])}
    // cages: everyone knows where they are
    for(const p in s.cg){const c=s.cg[p],x=X(c.x),y=Y(c.y),u=1-clamp((now-c.t)/dkCageT(c.n),0,1);
      tdArt(x,y,g=>{const b="M-22 -52L-22 -10M-11 -61L-11 -5M0 -64L0 -4M11 -61L11 -5M22 -52L22 -10";SL(g,b,SI,6.6);SL(g,b,"#c3c7d2",3);const r="M-29 -8C-10 -2 10 -2 29 -8M-29 -34C-29 -72 29 -72 29 -34L29 -8M-29 -34L-29 -8";SL(g,r,SI,8);SL(g,r,"#dfe2ea",3.8);SP(g,SE(0,-68,4.4),"#ffd35c",2.6)});
      ctx.strokeStyle=c.pz?"#a8a0c0":u<.35?"#ff5a6e":"#ffcf3d";ctx.lineWidth=5;ctx.beginPath();ctx.arc(x,y-34,38,-Math.PI/2,-Math.PI/2+u*Math.PI*2);ctx.stroke();
      if(c.pz){ctx.textAlign="center";outlined(ctx,"⏸",x,y-80,"#fff",20,FONT_D,4)}}
    if(!iAmIt&&!out&&!dkCaged(myPeer)&&hiddenIn(myPeer)<0)dkRings(t,X,Y);
    // pallets: the one you can use right now gets a ring; breaking shows a bar; a stunned 술래 sees stars
    if(!out&&!dkCaged(myPeer)&&s.pl){const f=feet(me.x,me.y),i=dkNearPal(f,iAmIt?1:0);if(i>=0){const o=M.pals[i];dkRing(X(o.cx),Y(o.cy),DK.PL_R*.8,iAmIt?"rgb(255,122,134)":"rgb(255,207,61)",true,0)}}
    if(iAmIt&&now<(s.pls||0))for(const p of dkSurv()){if(isOut(p)||dkEsc(p)||dkCaged(p))continue;const sp=dkHidSp(p),g=sp?{x:sp.ix,y:sp.iy-20}:fOf(p);if(!g)continue;
      const x=X(g.x),y=Y(g.y)-40,a=.6+.4*Math.sin(t*8);ctx.save();ctx.globalAlpha=a;ctx.shadowColor="#ff2030";ctx.shadowBlur=26;ctx.strokeStyle="#ff3a4a";ctx.lineWidth=5;ctx.beginPath();ctx.ellipse(x,y,26,42,0,0,7);ctx.stroke();ctx.restore()}
    if(s.tp&&now<s.tp.at+1400){const k2=s.tp.by,kg=fOf(k2),u=(now-s.tp.at)/1200;for(const g of [kg,{x:s.tp.x,y:s.tp.y+60}]){if(!g||(!iAmIt&&!lit(g.x,g.y,320)))continue;
      ctx.save();ctx.translate(X(g.x),Y(g.y)-30);ctx.rotate(t*6);ctx.strokeStyle="#b48cff";ctx.lineWidth=4;ctx.globalAlpha=.8;for(let q=0;q<3;q++){ctx.beginPath();ctx.arc(0,0,18+q*12+u*10,q,q+3.6);ctx.stroke()}ctx.restore()}}
    for(const i in s.blk||{}){if(now>=s.blk[i])continue;const g=M.gens[i];if(!g||(!iAmIt&&!lit(g.x,g.y,300)))continue;ctx.textAlign="center";outlined(ctx,"🔒 "+Math.ceil((s.blk[i]-now)/1000),X(g.x),Y(g.y)-100,"#ffcf3d",20,FONT_D,4)}
    if(iAmIt&&!out){const kf=feet(me.x,me.y),rp=xtL.rip=(xtL.rip||[]).filter(r=>now-r.at<1400);
      const sv=s.sev;if(sv&&sv.o===1&&sv.at!==xtL.hsv){xtL.hsv=sv.at;const sp=(M.spots||[])[sv.k];if(sp&&Math.hypot(sp.ix-kf.x,sp.iy-kf.y)<dkNoise())rp.push({x:sp.ix,y:sp.iy-20,at:now})}
      const src=[];for(const p in s.ac||{}){const a=s.ac[p];if(now-a.at<700&&Math.hypot(a.x-kf.x,a.y-kf.y)<dkNoise())src.push(a)}
      const ring=(x,y,u,w)=>{ctx.globalAlpha=Math.max(0,(1-u))*.9;ctx.strokeStyle="#ffe08a";ctx.lineWidth=w;ctx.beginPath();ctx.ellipse(x,y,18+u*90,(18+u*90)*.62,0,0,7);ctx.stroke()};
      ctx.save();ctx.shadowColor="#ffcf3d";ctx.shadowBlur=10;
      for(const a of src)for(let j=0;j<3;j++)ring(X(a.x),Y(a.y),(t*.9+j/3)%1,4);
      for(const r of rp){const u=(now-r.at)/1400;for(let j=0;j<2;j++){const v=u*1.4-j*.35;if(v>0&&v<1)ring(X(r.x),Y(r.y),v,5)}}
      ctx.restore();ctx.globalAlpha=1}
    if(iAmIt){const f=feet(me.x,me.y);ctx.textAlign="center";
      M.wins.forEach(o=>{const cx=o.x+o.w/2,cy=o.y+o.h/2;if(Math.hypot(cx-f.x,cy-f.y)>560)return;ctx.globalAlpha=.7;outlined(ctx,"🪟",X(cx),Y(cy)-70,"#fff",Math.round(20*dkK()),FONT_D,4)});ctx.globalAlpha=1}
    for(const k in s.op||{}){const o=s.op[k],sp=(M.spots||[])[k];if(!sp||(!iAmIt&&!lit(sp.ix,sp.iy,300)))continue;dkBar(X(sp.ix),Y(sp.iy)-120,(now-o.at)/DK.OPEN,"#ff7a86","🔍")}
    for(const i in s.pb||{}){const b=s.pb[i],o=M.pals[i];if(!iAmIt&&!lit(o.cx,o.cy,300))continue;dkBar(X(o.cx),Y(o.cy)-90,(now-b.at)/DK.BRK,"#ff7a86","🪓")}
    for(const p of s.k){if(now>=((s.ps||{})[p]||0))continue;const g=fOf(p);if(!g||(!iAmIt&&!lit(g.x,g.y,300)))continue;for(let j=0;j<3;j++){const a=t*5+j*2.1;ctx.textAlign="center";outlined(ctx,"★",X(g.x)+Math.cos(a)*22,Y(g.y)-100+Math.sin(a)*7,"#ffcf3d",18,FONT_D,3)}}
    // hurt survivors: a drop over the head (survivors' side only; the 술래 reads it from the blood)
    if(!iAmIt)for(const p of dkSurv()){if(!dkHurt(p)||isOut(p)||isHid(p))continue;const g=fOf(p);if(!g||!lit(g.x,g.y))continue;ctx.textAlign="center";outlined(ctx,"🩸",X(g.x),Y(g.y)-86,"#fff",18,FONT_D,3)}
    // what survivors feel: red eyes in the dark and a red edge when the 술래 is near
    if(!iAmIt&&!out){let kd=1e9;for(const p of s.k){const g=fOf(p);if(!g)continue;const d=Math.hypot(g.x-feet(me.x,me.y).x,g.y-feet(me.x,me.y).y);kd=Math.min(kd,d);
}
      if(kd<560){const k=1-kd/560,pulse=.6+.4*Math.sin(t*(4+k*6)),g=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.32,W/2,H/2,Math.max(W,H)*.72);
        g.addColorStop(0,"rgba(200,0,20,0)");g.addColorStop(1,`rgba(200,0,20,${.55*k*pulse})`);ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}}
    ctx.restore()},
  overlay(t){const s=G.dk;if(!s)return;timerText(s.end);const now=Date.now(),sv=dkSurv();
    dkCageArrows(t);dkPanel(t);hidingView();dkActBar(t);dkAbHud(t);
    const lead=G.st+DK.LEAD-now;if(lead>0){ctx.textAlign="center";const sec=Math.ceil(lead/1000),yy=hiddenIn(myPeer)>=0?190:120;
      if(!dkIt(myPeer))outlined(ctx,(s.ab?"👹 출발 ":"👹 능력 선택 중 ")+sec,W/2,yy,"#ff5a6e",34,FONT_D,7);else if(s.ab)outlined(ctx,DK_AB[s.ab].i+" 출발 "+sec,W/2,yy,"#ff5a6e",34,FONT_D,7)}
    if(dkCaged(myPeer)){const c=s.cg[myPeer],u=1-clamp((now-c.t)/dkCageT(c.n),0,1);ctx.textAlign="center";outlined(ctx,"⛓ 감옥 · 구조 대기",W/2,H/2-90,"#ff5a6e",32,FONT_D,7);
      ctx.fillStyle="#000";roundRect(ctx,W/2-122,H/2-70,244,16,8);ctx.fill();ctx.fillStyle=u<.35?"#ff5a6e":"#ffcf3d";roundRect(ctx,W/2-120,H/2-68,240*u,12,6);ctx.fill()}
    // off-screen doors for survivors once they're open
    if(s.open&&!dkIt(myPeer)&&!isOut(myPeer)){const M=tdMap();for(const g of M.gates){const x=g.x-camX,y=g.y-camY;if(x>20&&x<W-20&&y>20&&y<H-20)continue;
      const cx=clamp(x,34,W-34),cy=clamp(y,90,H-60);ctx.textAlign="center";outlined(ctx,g.s<0?"◀🚪":"🚪▶",cx,cy,"#5ef0c0",24,FONT_D,5)}}
    hint(dkIt(myPeer)?["👹 터치 = 공격 · ",{k:"grab"}," 부수기·열기 · 🪟 창틀 느림"]:dkCaged(myPeer)?"⛓ 동료 구조 대기":s.open?"🚪 탈출문으로":xtL.act?["⚙ 작업 중 · ",{k:"grab"}," 또는 이동 = 그만"]:[{k:"grab"}," 수리·치료·구출·판자·숨기"],dkIt(myPeer)?"#ff5a6e":undefined)}
});
// bots: survivors fix the nearest machine, run when the 술래 gets close, free and heal each other, head out once the doors open.
// The 술래 hunts what it can see (line of sight, not too far), otherwise patrols to machines that are being fixed.
// v1 bots (kept for A/B checks: window.DKAB={k:1|2,s:1|2})
function dkBot1(b,k){const s=G.dk;if(!s)return;const M=tdMap(),f=feet(me.x,me.y),ai=aiOf(b),now=Date.now();
  if(isOut(myPeer)||dkCaged(myPeer)){b.br.want=0;tdJoy={x:0,y:0};ai.lbl="대기";return}
  if(!dkIt(myPeer)&&hiddenIn(myPeer)>=0){tdJoy={x:0,y:0};ai.lbl="숨음";const kq=s.k.map(fOf).filter(Boolean),kd=Math.min(1e9,...kq.map(g=>Math.hypot(g.x-f.x,g.y-f.y)));
    if(kd>420&&now-(ai.hidAt||now)>5000)aiPress(b,"grab");return}
  if(dkIt(myPeer)){if(now<G.st+DK.LEAD){tdJoy={x:0,y:0};return}
    if(dkNearPal(f,1)>=0&&b.br.blk)aiPress(b,"grab");
    const vis=dkSurv().filter(p=>dkFree(p)&&!isHid(p)&&now>=(s.im[p]||0)).map(p=>({p,g:fOf(p)})).filter(o=>o.g&&Math.hypot(o.g.x-f.x,o.g.y-f.y)<420&&losClear(M,f.x,f.y,o.g.x,o.g.y));
    if(vis.length){vis.sort((a,c)=>Math.hypot(a.g.x-f.x,a.g.y-f.y)-Math.hypot(c.g.x-f.x,c.g.y-f.y));ai.seen={x:vis[0].g.x,y:vis[0].g.y,at:now};ai.lbl="추격";tChase(b,vis[0].p);if(dkNearPal(f,1)>=0&&(b.br.blk||Math.random()<lastDt*2))aiPress(b,"grab");return}
    if(ai.seen&&now-ai.seen.at<3000){ai.lbl="추적";tdSteer(b,ai.seen.x,ai.seen.y,{near:30});return}
    if(ai.seen&&now-ai.seen.at<6000){const sp=(M.spots||[]).filter(q=>Math.hypot(q.ix-ai.seen.x,q.iy-ai.seen.y)<260).sort((a,c)=>Math.hypot(a.ix-f.x,a.iy-f.y)-Math.hypot(c.ix-f.x,c.iy-f.y)).find(q=>!(ai.opened||{})[q.k]);
      if(sp){ai.lbl="뒤짐";tdSteer(b,sp.ix,sp.iy+10,{near:16});if(Math.hypot(sp.ix-f.x,sp.iy-f.y)<sp.r*.7){aiPress(b,"grab");(ai.opened||(ai.opened={}))[sp.k]=now}return}}
    ai.opened={};
    let tg=null,bs=-1e9;M.gens.forEach((g,i)=>{if(s.g[i]>=1)return;const d=Math.hypot(g.x-f.x,g.y-f.y),lit=now-(s.fx[i]||0)<1500&&d<dkNoise();const sc=(lit?1200:0)+s.g[i]*300-d*.6+(ai.pg===i?150:0);if(sc>bs){bs=sc;tg=i}});
    if(s.open){const g=M.gates[(Math.floor(now/9000))%2];ai.lbl="문 지킴";tdSteer(b,g.x,g.y,{near:60});return}
    if(tg!=null){ai.pg=tg;const g=M.gens[tg];ai.lbl="순찰";tdSteer(b,g.x,g.y+50,{near:40});if(b.br.blk)ai.pg=null}return}
  // survivor
  const ks=s.k.map(fOf).filter(Boolean),near=ks.map(g=>({g,d:Math.hypot(g.x-f.x,g.y-f.y)})).sort((a,c)=>a.d-c.d)[0];
  const sk=aiSk(b).s||.6;
  if(near&&near.d<(dkHurt(myPeer)?340:260)+sk*60){ai.lbl="도망";
    if(near.d>150&&spotUse()==="in"&&!losClear(M,near.g.x,near.g.y,f.x,f.y)&&Math.random()<lastDt*4){ai.hidAt=now;aiPress(b,"grab");return}
    tdFlee(b,ks,f,M);const pi=dkNearPal(f,0);if(pi>=0&&near.d<220){const o=M.pals[pi],kg=near.g,side=o.v?(f.x-o.cx)*(kg.x-o.cx):(f.y-o.cy)*(kg.y-o.cy);
      if((side<0||dkPalZ(o,kg.x,kg.y))&&Math.random()<lastDt*(3+sk*6))aiPress(b,"grab")}return}
  if(s.open){const g=M.gates.slice().sort((a,c)=>Math.hypot(a.x-f.x,a.y-f.y)-Math.hypot(c.x-f.x,c.y-f.y))[0];ai.lbl="탈출";tdSteer(b,g.x,g.y,{near:10});return}
  const cg=Object.keys(s.cg).filter(p=>p!==myPeer);
  if(cg.length&&(!near||near.d>360)){const c=cg.map(p=>s.cg[p]).sort((a,c2)=>Math.hypot(a.x-f.x,a.y-f.y)-Math.hypot(c2.x-f.x,c2.y-f.y))[0];ai.lbl="구출";if(xtL.act&&xtL.act.k==="free"){tdJoy={x:0,y:0};return}tdSteer(b,c.x,c.y+30,{near:24});if(Math.hypot(c.x-f.x,c.y-f.y)<DK.HELP_R-12&&!xtL.act){tdJoy={x:0,y:0};aiPress(b,"grab")}return}
  const hurt=dkSurv().filter(p=>p!==myPeer&&dkHurt(p)).map(fOf).filter(Boolean).filter(g=>Math.hypot(g.x-f.x,g.y-f.y)<260)[0];
  if(hurt&&(!near||near.d>420)){ai.lbl="치료";if(xtL.act&&xtL.act.k==="heal"){tdJoy={x:0,y:0};return}tdSteer(b,hurt.x,hurt.y,{near:30});if(Math.hypot(hurt.x-f.x,hurt.y-f.y)<DK.HELP_R-12&&!xtL.act){tdJoy={x:0,y:0};aiPress(b,"grab")}return}
  let tg=null,bs=-1e9;M.gens.forEach((g,i)=>{if(s.g[i]>=1)return;const d=Math.hypot(g.x-f.x,g.y+40-f.y);let sc=-d+s.g[i]*200+(ai.gg===i?220:0);
    if(near&&Math.hypot(near.g.x-g.x,near.g.y-g.y)<350)sc-=600;if(sc>bs){bs=sc;tg=i}});
  if(tg==null){ai.lbl="대기";tdSteer(b,M.w/2,M.h/2,{near:200});return}
  ai.gg=tg;const g=M.gens[tg],off=((aiHash(b.id)%3)-1)*36;ai.lbl="수리";
  if(xtL.act){tdJoy={x:0,y:0};return}
  const dd=tdSteer(b,g.x+off,g.y+44,{near:14});if(Math.hypot(f.x-g.x,f.y-g.y-40)<DK.FIX_R-14&&!xtL.act&&dkTask(f)){tdJoy={x:0,y:0};aiPress(b,"grab")}}
// v2 bots.
// 술래: chases what it sees (hurt ones first), goes to noises (work ripples, someone hiding), follows fresh footprints/blood in its light,
//   searches hiding spots where it lost someone, lurks just outside cage range to catch rescuers, guards the door survivors are near.
// 생존자: only knows where the 술래 is from the heartbeat range or sight; stops working early, runs through pallets/windows
//   (drops the pallet once past), hides when out of sight, rescues only when the 술래 isn't by the cage, takes the door away from it.
// running from the 술래 when others are around: don't run the same way as them — spread out, so it can only chase one
// flee by direction: look down 24 directions for how far the way is open, prefer away from the 술래, long open runs
// (no dead ends), not brushing past the 술래, not into a teammate; hold the heading a moment so it doesn't zigzag
const DK_SEE=220;
function dkSeeMate(p,f){const g=fOf(p);if(!g)return null;if(Math.hypot(g.x-f.x,g.y-f.y)>DK_SEE)return null;return losClear(tdMap(),f.x,f.y,g.x,g.y)?g:null}
function dkRayLen(M,x,y,dx,dy,max){let l=0;for(;l<max;l+=22){if(!tdFree(M,x+dx*(l+22),y+dy*(l+22),FR+3))break}return l}
// flee to a place in the house I reach well before the 술래 (real walking distance through doors), far from it
function dkPathLen(M,ax,ay,bx,by){const P=tdPath(M,ax,ay,bx,by);if(!P||!P.length)return Math.hypot(bx-ax,by-ay)*1.8;let L=0,x=ax,y=ay;for(const [px,py] of P){L+=Math.hypot(px-x,py-y);x=px;y=py}return L+Math.hypot(bx-x,by-y)}
function dkFleeGoal(b,ai,threats,f,M,now){
  const pts=M.fleePts||(M.fleePts=(()=>{const a=[];for(let x=140;x<M.w-90;x+=240)for(let y=140;y<M.h-90;y+=210)if(tdFree(M,x,y,FR+10))a.push({x,y});return a})());
  if(ai.fg&&now<(ai.fgT||0)&&Math.hypot(ai.fg.x-f.x,ai.fg.y-f.y)>70)return ai.fg;
  const mates=dkSurv().filter(p=>p!==myPeer&&dkFree(p)&&!isOut(p)).map(p=>dkSeeMate(p,f)).filter(Boolean);let best=null,bs=-1e9;
  for(const q of pts){const e=Math.hypot(q.x-f.x,q.y-f.y);if(e<220||e>1150)continue;
    const pm=dkPathLen(M,f.x,f.y,q.x,q.y);let pk=1e9;for(const z of threats)pk=Math.min(pk,dkPathLen(M,z.x,z.y,q.x,q.y));
    if(pm>pk-80)continue;let sc=(pk-pm)*1.2+Math.min(pk,1000)*.4-pm*.15;
    for(const m of mates)sc-=Math.max(0,260-Math.hypot(m.x-q.x,m.y-q.y))*1.5;
    if(ai.fg&&Math.hypot(ai.fg.x-q.x,ai.fg.y-q.y)<60)sc+=120;if(sc>bs){bs=sc;best=q}}
  ai.fg=best;ai.fgT=now+1000;return best}
function dkFlee(b,threats,f,M){if(window.DKFLEE===1)return dkFleeOld(b,threats,f,M);const ai=aiOf(b),now=Date.now();
  if(window.DKFLEE!==2){const g=dkFleeGoal(b,ai,threats,f,M,now);if(g){tdSteer(b,g.x,g.y,{near:30});return}}
  const mates=dkSurv().filter(p=>p!==myPeer&&dkFree(p)&&!isHid(p)&&!isOut(p)).map(p=>dkSeeMate(p,f)).filter(Boolean);
  if(!ai.fd||now>(ai.fdT||0)){let best=null,bs=-1e9;
    for(let k=0;k<24;k++){const a=k/24*Math.PI*2,dx=Math.cos(a),dy=Math.sin(a),L=dkRayLen(M,f.x,f.y,dx,dy,440);
      let sc=Math.min(L,440)*.9-(L<110?400:0)-(L<60?600:0);
      for(const z of threats){const zx=z.x-f.x,zy=z.y-f.y,zd=Math.hypot(zx,zy)||1;sc-=((dx*zx+dy*zy)/zd)*260; // away from it
        const along=Math.max(0,Math.min(L,dx*zx+dy*zy)),px=f.x+dx*along,py=f.y+dy*along,miss=Math.hypot(z.x-px,z.y-py);if(along>0&&miss<140)sc-=(140-miss)*4} // don't run past it
      for(const m of mates){const mx=f.x+dx*160,my=f.y+dy*160;sc-=Math.max(0,180-Math.hypot(m.x-mx,m.y-my))*1.2}
      if(ai.fd){sc+=(dx*ai.fd.x+dy*ai.fd.y)*90}
      if(sc>bs){bs=sc;best={x:dx,y:dy,L}}}
    ai.fd=best;ai.fdT=now+(best&&best.L>200?450:250)}
  if(ai.fd){const L=dkRayLen(M,f.x,f.y,ai.fd.x,ai.fd.y,60);if(L<40){ai.fdT=0}tdJoy={x:ai.fd.x,y:ai.fd.y}}}
function dkFleeOld(b,threats,f,M){const br=b.br;
  const mates=dkSurv().filter(p=>p!==myPeer&&dkFree(p)&&!isHid(p)&&!isOut(p)).map(p=>{const g=dkSeeMate(p,f),o=others.get(p);if(!g)return null;const vx=o?+o.p.vx||0:0,vy=o?+o.p.vy||0:0;return{x:g.x,y:g.y,px:g.x+vx*.7,py:g.y+vy*.7}}).filter(m=>m&&Math.hypot(m.x-f.x,m.y-f.y)<240);
  if(!mates.length||window.DKNOSPREAD)return tdFlee(b,threats,f,M);
  if(!br.fl||br.flT<=0){br.flT=.5;const bias=(aiHash(b.id)%16)/16*Math.PI*2;let best=null,bs=-1e9;
    for(let k=0;k<20;k++){const a=k/20*Math.PI*2,rr=180+Math.random()*160,x=f.x+Math.cos(a)*rr,y=f.y+Math.sin(a)*rr;if(!tdFree(M,x,y,FR+6))continue;
      let sc=0;for(const z of threats){const d=Math.hypot(z.x-x,z.y-y);sc+=Math.min(d,700)-(d<200?400:0)}
      for(const m of mates){sc-=Math.max(0,300-Math.hypot(m.px-x,m.py-y))*1.4;sc-=Math.max(0,220-Math.hypot(m.x-x,m.y-y))*.8}
      sc+=Math.cos(a-bias)*60;if(sc>bs){bs=sc;best=[x,y]}}br.fl=best}else br.flT-=lastDt;
  if(br.fl)tdSteer(b,br.fl[0],br.fl[1])}
// a point next to (x,y) a body can actually stand on (cages can end up against walls or furniture)
function dkStand(M,x,y,f){if(tdFree(M,x,y+30,FR+2))return{x,y:y+30};let best=null,bd=1e9;
  for(const r of [36,52,70])for(let k=0;k<12;k++){const a=k/12*Math.PI*2,px=x+Math.cos(a)*r,py=y+Math.sin(a)*r*.8;if(!tdFree(M,px,py,FR+2))continue;const d=Math.hypot(px-f.x,py-f.y);if(d<bd){bd=d;best={x:px,y:py}}}
  return best||{x,y:y+30}}
// watchdog: lots of moving but going nowhere for 3 s -> drop the current goal for a while and slip out
function dkStuck(b,ai,f,now){const h=ai.hist||(ai.hist=[]);if(!h.length||now-h[h.length-1].t>=200)h.push({t:now,x:f.x,y:f.y});while(h.length>16)h.shift();
  if(h.length<16||now<(ai.unT||0)+2500)return false;let L=0;for(let i=1;i<h.length;i++)L+=Math.hypot(h[i].x-h[i-1].x,h[i].y-h[i-1].y);
  const D=Math.hypot(h[15].x-h[0].x,h[15].y-h[0].y);if(!(L>240&&D<75))return false;
  ai.unT=now;ai.hist=[];const a=Math.random()*Math.PI*2;ai.unP={x:f.x+Math.cos(a)*220,y:f.y+Math.sin(a)*220};
  (ai.ban||(ai.ban={}))["g"+ai.gg]=now+6000;ai.ban["p"+ai.pg]=now+6000;if(ai.rp){ai.ban["c"+ai.rp]=now+6000;ai.rp=null}ai.hp=null;ai.trP=null;ai.pg=null;ai.offK=(ai.offK||0)+1;return true}
const dkBan=(ai,k,now)=>ai.ban&&now<(ai.ban[k]||0);
function dkBot2(b,k){const s=G.dk;if(!s)return;const M=tdMap(),f=feet(me.x,me.y),ai=aiOf(b),now=Date.now(),sk=aiSk(b).s||.6,D=(a,c)=>Math.hypot(a.x-c.x,a.y-c.y);
  if(isOut(myPeer)||dkCaged(myPeer)){b.br.want=0;tdJoy={x:0,y:0};ai.lbl="대기";return}
  if(!xtL.act&&hiddenIn(myPeer)<0&&ai.lbl!=="도망"&&ai.lbl!=="추격")dkStuck(b,ai,f,now);
  if(dkIt(myPeer))return dkBotK(b,s,M,f,ai,now,sk,D);
  // ---- survivor: what do I know about the 술래?
  // what a survivor knows about the 술래, like a person: sees it only inside their light with no wall between (exact),
  // remembers where it was seen for 2.5 s; the heartbeat only tells how close it is, not where
  const allK=s.k.map(p=>({p,g:fOf(p)})).filter(o=>o.g).map(({p,g})=>{const o=others.get(p),vx=o?+o.p.vx||0:0,vy=o?+o.p.vy||0:0,d=D(g,f);return{g,d,los:losClear(M,g.x,g.y,f.x,f.y),toward:d>1?(vx*(f.x-g.x)+vy*(f.y-g.y))/d:0}});
  const hb=allK.reduce((m,o)=>Math.min(m,o.d),1e9);
  let known=window.DKSEEALL?allK.filter(o=>o.d<560||(o.los&&o.d<420)):allK.filter(o=>o.los&&o.d<DK_SEE+10);
  for(const o of known)ai.kSeen={x:o.g.x,y:o.g.y,at:now};
  if(!known.length&&ai.kSeen&&now-ai.kSeen.at<2500){const g={x:ai.kSeen.x,y:ai.kSeen.y};known=[{g,d:D(g,f),los:false,toward:0,mem:1}]}
  // just got away but the heart is still pounding: keep running from where it was last seen (don't sit down to fix)
  if(!known.length&&ai.kSeen&&hb<380&&now<(ai.runT||0)+3000){const g={x:ai.kSeen.x,y:ai.kSeen.y};known=[{g,d:Math.max(D(g,f),hb),los:false,toward:0,mem:2}];ai.runT=Math.max(ai.runT||0,now-3000)}
  known.sort((a,c)=>a.d-c.d);const th=known[0];
  // heartbeat close but nothing seen: drop this machine and go work somewhere else
  if(!th&&hb<300&&ai.gg!=null&&!(ai.ban&&now<(ai.ban["g"+ai.gg]||0))){(ai.ban||(ai.ban={}))["g"+ai.gg]=now+7000;if(xtL.act&&xtL.act.k==="fix"){xtL.act=null;xtL.help={}}}
  if(th)ai.heardK={x:th.g.x,y:th.g.y,at:now};
  if(hiddenIn(myPeer)>=0){tdJoy={x:0,y:0};ai.lbl="숨음";if((!th||th.d>480)&&now-(ai.hidAt||0)>3500)aiPress(b,"grab");return}
  // once running, keep running a little (no flicker at the edge of the range)
  let urgent=null;{let bd=1e9;for(const p in s.cg){if(p===myPeer)continue;const c=s.cg[p],T=dkCageT(c.n),left=T-(now-c.t);if(left<12000||left/T<.4){const d=D(c,f);if(d<bd){bd=d;urgent=p}}}}
  if(urgent){const kOn=known.find(o=>!o.mem&&o.d<150&&o.los);if(!kOn){ai.rp=urgent;ai.lbl="구출!";if(xtL.act&&xtL.act.k!=="free"){xtL.act=null;xtL.help={}}
      if(xtL.act){tdJoy={x:0,y:0};return}const c=s.cg[urgent],sp=dkStand(M,c.x,c.y,f);if(dkTask(f)&&dkTask(f).k==="free"&&D(sp,f)<DK.HELP_R+6){tdJoy={x:0,y:0};aiPress(b,"grab");return}tdSteer(b,sp.x,sp.y,{near:14});return}}
  const hurt=dkHurt(myPeer),chased0=th&&(th.d<(hurt?330:280)+sk*40||(th.los&&th.d<400));if(chased0)ai.runT=now+1100;
  const chased=th&&(chased0||(now<(ai.runT||0)&&th.d<520));
  if(th&&chased){ai.lbl="도망";ai.safeAt=0;
    // a standing pallet or a window I reach first: run through it to its far side
    let best=null,bs=1e9;
    M.pals.forEach((o,i)=>{if(s.pl[i]!==0)return;const c={x:o.cx,y:o.cy},dm=D(c,f),dk=D(c,th.g);if(dm<340&&dm+70<dk&&dm<bs){bs=dm;best={o,pal:1,i}}});
    (M.wins||[]).forEach(o=>{const c={x:o.x+o.w/2,y:o.y+o.h/2},dm=D(c,f),dk=D(c,th.g);if(dm<300&&dm+90<dk&&dm+40<bs){bs=dm+40;best={o:Object.assign({cx:c.x,cy:c.y},o),pal:0}}});
    if(best){const o=best.o,sx=o.v?Math.sign(o.cx-th.g.x)||1:0,sy=o.v?0:Math.sign(o.cy-th.g.y)||1,past=o.v?(f.x-o.cx)*sx>18:(f.y-o.cy)*sy>18;
      if(!past){tdSteer(b,o.cx+sx*70,o.cy+sy*70,{near:12});return}
      if(best.pal){const kIn=dkPalZ(o,th.g.x,th.g.y),side=o.v?(th.g.x-o.cx)*sx:(th.g.y-o.cy)*sy;if((side<0&&th.d<200)||kIn){aiPress(b,"grab");}}}

    dkFlee(b,known.map(o=>o.g),f,M);return}
  // the 술래 is close but hasn't got me: stop working, slip away or hide
  // coming my way (getting closer) or looking at me: leave; otherwise keep working through the heartbeat
  const closing=th&&th.toward>90; // the 술래 itself is heading my way (not me walking towards it)
  const avoid0=th&&(th.d<340||(th.d<440&&(th.los||closing)));if(avoid0){ai.avT=now+1400;if(ai.gg!=null)(ai.ban||(ai.ban={}))["g"+ai.gg]=now+8000}
  if(th&&(avoid0||(now<(ai.avT||0)&&th.d<500))){
    ai.lbl="피함";dkFlee(b,[th.g],f,M);return}
  if(s.open){if(ai.gate==null||now>(ai.gateT||0)){const gs=M.gates.map((g,i)=>({i,sc:D(g,f)+(th&&D(g,th.g)<500?900:0)+(ai.gate===i?-150:0)})).sort((a,c)=>a.sc-c.sc);ai.gate=gs[0].i;ai.gateT=now+3000}
    const g=M.gates[ai.gate];ai.lbl="탈출";tdSteer(b,g.x,g.y,{near:10});return}
  if(xtL.act){tdJoy={x:0,y:0};return}
  const calm=hb>=200&&now>=(ai.runT||0)+2500;
  const work=(x,y,r,lbl)=>{ai.lbl=lbl;const tk=dkTask(f);if(tk&&(tk.k!=="fix"||calm)&&Math.hypot(x-f.x,y-f.y)<r+20){tdJoy={x:0,y:0};aiPress(b,"grab");return}
    tdSteer(b,x,y,{near:14});if(b.br.blk){ai.stk=(ai.stk||0)+lastDt;if(ai.stk>1){ai.stk=0;ai.offK=(ai.offK||0)+1}}else ai.stk=0};
  // rescue: only when the 술래 isn't known to be by that cage
  // rescue: start only if the 술래 isn't known near that cage (450); once going, give up only if it gets really close (300)
  if(ai.rp&&(!s.cg[ai.rp]||known.some(o=>D(o.g,s.cg[ai.rp])<DK.CAMP+40)))ai.rp=null;
  if(!ai.rp&&now>(ai.rpNo||0)){const c=Object.keys(s.cg).filter(p=>p!==myPeer&&!dkBan(ai,"c"+p,now)&&D(s.cg[p],f)<1400&&!known.some(o=>D(o.g,s.cg[p])<DK.CAMP+190)).sort((a,c2)=>D(s.cg[a],f)-D(s.cg[c2],f))[0];if(c)ai.rp=c;else ai.rpNo=now+1500}
  if(ai.rp){const c=s.cg[ai.rp],sp=dkStand(M,c.x,c.y,f);work(sp.x,sp.y,DK.HELP_R-14,"구출");return}
  // heal a teammate nearby; if I'm hurt, go to a healthy teammate
  const mates=dkSurv().filter(p=>p!==myPeer&&dkFree(p)&&!isHid(p)&&!isOut(p)).map(p=>({p,g:dkSeeMate(p,f)})).filter(o=>o.g);
  if(ai.hp&&!(dkHurt(ai.hp)&&!isHid(ai.hp)&&dkSeeMate(ai.hp,f)))ai.hp=null;
  const hm=ai.hp?{p:ai.hp,g:dkSeeMate(ai.hp,f)}:mates.filter(o=>dkHurt(o.p)&&D(o.g,f)<460).sort((a,c)=>D(a.g,f)-D(c.g,f))[0];if(hm)ai.hp=hm.p;
  if(hm&&!hurt){const sp=dkStand(M,hm.g.x,hm.g.y-30,f);work(sp.x,sp.y,DK.HELP_R-14,"치료");return}
  if(hurt){const ok=mates.filter(o=>!dkHurt(o.p)&&D(o.g,f)<520).sort((a,c)=>D(a.g,f)-D(c.g,f))[0];if(ok){ai.lbl="치료 받기";tdSteer(b,ok.g.x,ok.g.y,{near:40});return}}
  // a machine: close, already going, not where the 술래 is, not crowded
  let tg=null,bsc=-1e9;M.gens.forEach((g,i)=>{if(s.g[i]>=1)return;const at={x:g.x,y:g.y+40},d=D(at,f);let sc=-d+s.g[i]*260+(ai.gg===i?240:0);
    if(th&&D(th.g,g)<460)sc-=800;if(ai.heardK&&now-ai.heardK.at<10000&&D(ai.heardK,g)<520)sc-=900;if(dkBan(ai,"g"+i,now))sc-=1500;
    const crowd=mates.filter(o=>D(o.g,at)<110).length;if(s.g[i]<.65)sc-=crowd*160;if(sc>bsc){bsc=sc;tg=i}});
  if(tg==null){ai.lbl="대기";tdSteer(b,M.w/2,M.h/2,{near:200});return}
  ai.gg=tg;const g=M.gens[tg],slots=[[0,46],[-40,40],[40,40],[-56,10],[56,10]],sl=slots[(aiHash(b.id)+(ai.offK||0))%slots.length];work(g.x+sl[0],g.y+sl[1],DK.FIX_R-14,"수리")}
function dkBotK(b,s,M,f,ai,now,sk,D){
  if(!s.ab&&s.pk&&ai.abR!==G.r){if(!ai.abT||ai.abT<G.st)ai.abT=G.st+900+Math.random()*2200;if(now>ai.abT){ai.abR=G.r;toHost("dkab",{i:Math.floor(Math.random()*s.pk.length)})}}
  if(now<G.st+DK.LEAD){tdJoy={x:0,y:0};return}
  const A=s.ab&&DK_AB[s.ab],ready=A&&A.cd&&now>=(s.cd||0)&&!ai.pend.some(p=>p.k==="shove");
  if(s.ab==="pulse"&&now<(s.pls||0)&&!ai.heard){const g=dkSurv().filter(p=>dkFree(p)).map(fOf).filter(Boolean).sort((a,c)=>D(a,f)-D(c,f))[0];if(g)ai.heard={x:g.x,y:g.y,at:now}}
  if(dkNearPal(f,1)>=0&&b.br.blk)aiPress(b,"grab");
  const vis=dkSurv().filter(p=>dkFree(p)&&!isHid(p)&&now>=(s.im[p]||0)).map(p=>({p,g:fOf(p)})).filter(o=>o.g&&D(o.g,f)<(ai.seen&&ai.seen.p===o.p&&now-ai.seen.at<600?540:430)&&losClear(M,f.x,f.y,o.g.x,o.g.y));
  if(vis.length){vis.sort((a,c)=>(D(a.g,f)-(dkHurt(a.p)?170:0)-(ai.seen&&ai.seen.p===a.p?140:0))-(D(c.g,f)-(dkHurt(c.p)?170:0)-(ai.seen&&ai.seen.p===c.p?140:0)));const v=vis[0];ai.seen={x:v.g.x,y:v.g.y,at:now,p:v.p};ai.lbl="추격";ai.lurkC=null;
    tChase(b,v.p);if(dkNearPal(f,1)>=0&&(b.br.blk||Math.random()<lastDt*2))aiPress(b,"grab");if(ready&&s.ab==="lunge"&&D(v.g,f)<190)aiPress(b,"shove");return}
  // someone hid within earshot: open that spot
  const sv=s.sev;if(sv&&sv.o===1&&sv.at!==ai.hsv){ai.hsv=sv.at;const sp=(M.spots||[])[sv.k];if(sp&&D({x:sp.ix,y:sp.iy},f)<dkNoise())ai.hideT={k:sv.k,at:now}}
  if(ai.hideT&&now-ai.hideT.at<9000){const sp=M.spots[ai.hideT.k];ai.lbl="숨은 곳";tdSteer(b,sp.ix,sp.iy+10,{near:14});if(Math.hypot(sp.ix-f.x,sp.iy-f.y)<sp.r*.7){aiPress(b,"grab");ai.hideT=null}return}
  // noises: work going on within earshot
  if(ai.heard&&D(ai.heard,f)<70){ai.nIgn={x:ai.heard.x,y:ai.heard.y,t:now+4000};ai.heard=null}
  let nz=null,nd=1e9;for(const p in s.ac||{}){const a=s.ac[p],d=D(a,f);if(ai.nIgn&&now<ai.nIgn.t&&D(a,ai.nIgn)<110)continue;if(now-a.at<800&&d<dkNoise()&&d<nd){nd=d;nz=a}}
  if(nz)ai.heard={x:nz.x,y:nz.y,at:now};
  if(ready&&(!ai.heard||now-ai.heard.at>4500)&&!(ai.seen&&now-ai.seen.at<4000)){
    if(s.ab==="pulse")aiPress(b,"shove");
    else if(s.ab==="tp"){const bi=M.gens.reduce((m,g,i)=>s.g[i]<1&&(m<0||s.g[i]>s.g[m])?i:m,-1);if(bi>=0&&s.g[bi]>=.35&&D(M.gens[bi],f)>700)aiPress(b,"shove")}}
  if(ai.heard&&now-ai.heard.at<4500&&D(ai.heard,f)>40){ai.lbl="소리";tdSteer(b,ai.heard.x,ai.heard.y,{near:30});return}
  // fresh tracks in my light
  // tracks: stick to one survivor's trail and walk it forward (oldest unvisited mark first), never back
  const mk=(xtL.marks||[]).filter(m=>now-m.at<(m.b?4500:1800)&&m.at>(ai.trAt||0));
  if(ai.trP&&!mk.some(m=>m.p===ai.trP))ai.trP=null;
  if(!ai.trP){const n=mk.filter(m=>D(m,f)<380&&losClear(M,f.x,f.y,m.x,m.y)).sort((a,c)=>c.at-a.at)[0];if(n)ai.trP=n.p}
  if(ai.trP){const mine=mk.filter(m=>m.p===ai.trP).sort((a,c)=>a.at-c.at),nx=mine.find(m=>D(m,f)>36)||mine[mine.length-1];
    for(const m of mine){if(D(m,f)<=36)ai.trAt=Math.max(ai.trAt||0,m.at)}
    if(nx){ai.lbl="발자국";tdSteer(b,nx.x,nx.y,{near:20});return}}
  if(ai.seen&&now-ai.seen.at<3000){ai.lbl="추적";const l=ai.seen.p&&fOf(ai.seen.p);tdSteer(b,ai.seen.x,ai.seen.y,{near:30});return}
  if(ai.seen&&now-ai.seen.at<7000&&Object.keys(ai.opened||{}).length<2){const sp=(M.spots||[]).filter(q=>Math.hypot(q.ix-ai.seen.x,q.iy-ai.seen.y)<280).sort((a,c)=>Math.hypot(a.ix-f.x,a.iy-f.y)-Math.hypot(c.ix-f.x,c.iy-f.y)).find(q=>!(ai.opened||{})[q.k]);
    if(sp){ai.lbl="뒤짐";tdSteer(b,sp.ix,sp.iy+10,{near:16});if(Math.hypot(sp.ix-f.x,sp.iy-f.y)<sp.r*.7){aiPress(b,"grab");(ai.opened||(ai.opened={}))[sp.k]=now}return}}
  ai.opened={};
  // doors open: the door nearest to where I last saw/heard someone
  if(s.open){const ref=ai.heard||ai.seen||f,g=M.gates.slice().sort((a,c)=>D(a,ref)-D(c,ref))[0];ai.lbl="문 지킴";const gx=g.x+(g.s<0?90:-90);if(Math.hypot(gx-f.x,g.y-f.y)<70){tdJoy={x:0,y:0};xtL.fa=g.s<0?0:Math.PI}else tdSteer(b,gx,g.y,{near:40});return}
  // a fresh cage: wait just outside its range for a rescuer, for a while
  const cp=Object.keys(s.cg).filter(p=>!s.cg[p].pz||1).sort((a,c)=>s.cg[c].n-s.cg[a].n)[0];
  if(cp){if(ai.lurkC!==cp){ai.lurkC=cp;ai.lurkAt=now;ai.lurkA=Math.random()*Math.PI*2}
    if(now-ai.lurkAt<13000){if(now>(ai.lurkRe||0)){ai.lurkRe=now+5000+Math.random()*3000;ai.lurkA+=(Math.random()-.5)*1.2}const c=s.cg[cp],a=ai.lurkA,x=c.x+Math.cos(a)*(DK.CAMP+90),y=c.y+Math.sin(a)*(DK.CAMP+90)*.8;ai.lbl="매복";{const lx=clamp(x,60,M.w-60),ly=clamp(y,80,M.h-60);if(Math.hypot(lx-f.x,ly-f.y)<50||(b.br.blk&&Math.hypot(lx-f.x,ly-f.y)<160)){tdJoy={x:0,y:0};xtL.fa=Math.atan2(c.y-f.y,c.x-f.x)}else tdSteer(b,lx,ly,{near:30})};return}}
  // patrol: machines that are furthest along, near ones first
  let tg=null,bs=-1e9;M.gens.forEach((g,i)=>{if(s.g[i]>=1)return;const d=D(g,f);const sc=s.g[i]*700-d*.55+(ai.pg===i?160:0)-(dkBan(ai,"p"+i,now)?2000:0);if(sc>bs){bs=sc;tg=i}});
  if(ready&&s.ab==="kick"&&dkKickGen(f)&&s.g[dkKickGen(f).i]>.15)aiPress(b,"shove");
  if(tg!=null){ai.pg=tg;const g=M.gens[tg];ai.lbl="순찰";if(D({x:g.x,y:g.y+50},f)<70)ai.pg=null;tdSteer(b,g.x,g.y+50,{near:40});if(b.br.blk){(ai.ban||(ai.ban={}))["p"+tg]=now+5000;ai.pg=null}}}
if(typeof botAI==="function")botAI("dark",(b,k)=>{const ab=window.DKAB||{},v=G.dk&&dkIt(myPeer)?(ab.k||2):(ab.s||2);return v===1?dkBot1(b,k):dkBot2(b,k)},{td:true});
const _tdShoveDk=tdShove;tdShove=function(now){if(G.m==="dark"&&G.ph==="play"){dkUseAb();return}return _tdShoveDk(now)};
if(typeof BTN_LBL!=="undefined")BTN_LBL.dark={jump:null,shove:()=>{const s=G.dk;if(!s||!dkIt(myPeer)||!s.ab||!DK_AB[s.ab].cd)return null;const A=DK_AB[s.ab],l=Math.ceil(((s.cd||0)-Date.now())/1000);return l>0?A.i+" "+l:A.i+" "+A.n}};
setInterval(()=>{const on=G.m==="dark"&&G.ph==="play",gb=document.querySelector('#tpad .gb');if(gb)gb.style.opacity=on&&gb.textContent==="—"?".45":""},300);
{const _hsDk=hostSelect;hostSelect=function(m){if(m==="dark"&&isHost&&(!G.opt.dkk||(G.opt.dkk!=="r"&&!allPeers().includes(G.opt.dkk))))G.opt.dkk="r";return _hsDk(m)}}
(function(){for(const x of MODE_GROUPS){const i=x[1].indexOf("dark");if(i>=0)x[1].splice(i,1)}const g=MODE_GROUPS.find(x=>x[0].includes("파티"))||MODE_GROUPS.find(x=>x[0].includes("숨기·술래"));if(g&&!g[1].includes("dark"))g[1].push("dark");
  if(typeof TRACKS!=="undefined")TRACKS.dark=TRACKS.dark||TRACKS.hide||TRACKS.zombie;if(typeof NO_AGG!=="undefined")NO_AGG.add("dark")})();

{const _tdMapDk=tdMap;tdMap=function(){const M=_tdMapDk.apply(this,arguments);if(G.m==="dark")dkApplyGa(M);return M}}

// card picker shown to the 술래 during the start: 3 cards, click / tap / 1·2·3
(function(){const css=document.createElement("style");css.textContent=`
#dkCards{position:fixed;inset:0;display:none;align-items:center;justify-content:center;z-index:60;pointer-events:none}
#dkCards .dkw{pointer-events:auto;height:auto;width:auto;margin:0;display:flex;flex-direction:column;align-items:center;gap:12px;padding:16px 18px;border-radius:22px;background:rgba(10,6,20,.94);box-shadow:0 10px 40px rgba(0,0,0,.5)}
#dkCards .dkt{font:800 20px var(--fd,system-ui);color:#ff5a6e;display:flex;align-items:center;gap:10px}
#dkCards .dkb{width:240px;height:8px;padding:0;margin:0;line-height:0;border-radius:4px;background:rgba(255,255,255,.15);overflow:hidden}#dkCards .dkb>b{display:block;height:8px;background:#ff5a6e}
#dkCards .dkr{display:flex;gap:12px}
#dkCards button{all:unset;cursor:pointer;width:150px;min-height:180px;border-radius:18px;background:#1d1630;border:3px solid var(--c);display:flex;flex-direction:column;align-items:center;gap:6px;padding:12px 10px;box-sizing:border-box;color:#fff;transition:transform .12s}
#dkCards button:hover{transform:translateY(-4px) scale(1.03)}#dkCards button:active{transform:scale(.97)}
#dkCards .dki{font-size:44px;line-height:1.1}#dkCards .dkn{font:800 17px var(--fd,system-ui)}
#dkCards .dkc{font:700 12px system-ui;padding:2px 10px;border-radius:10px;background:var(--c);color:#130c22}
#dkCards .dkd{font:600 12.5px system-ui;color:#d9d2ee;text-align:center;line-height:1.35;word-break:keep-all}
#dkCards .dky{margin-top:auto;font:800 12px system-ui;color:#fff;background:rgba(255,255,255,.14);border-radius:6px;padding:1px 7px}
@media (max-height:460px){#dkCards button{width:126px;min-height:150px;padding:8px}#dkCards .dki{font-size:34px}#dkCards .dkw{padding:10px 12px;gap:8px}}`;document.head.appendChild(css);
  const el=document.createElement("div");el.id="dkCards";el.innerHTML='<div class="dkw"><div class="dkt">👹 능력 선택 <span class="dks"></span></div><div class="dkb"><b></b></div><div class="dkr"></div></div>';document.body.appendChild(el);
  let shown="";const pick=i=>{if(G.dk&&!G.dk.ab&&dkIt(myPeer)){toHost("dkab",{i});el.style.display="none";shown="x"+G.r}};
  setInterval(()=>{const s=G.dk,on=G.m==="dark"&&G.ph==="play"&&s&&s.pk&&!s.ab&&dkIt(myPeer)&&dkLead()&&shown!=="x"+G.r;
    if(!on){el.style.display="none";return}
    const key=G.r+":"+s.pk.join(",");if(shown!==key){shown=key;const row=el.querySelector(".dkr");row.innerHTML="";
      s.pk.forEach((id,i)=>{const A=DK_AB[id],b=document.createElement("button");b.style.setProperty("--c",DK_CATC[A.c]);
        b.innerHTML=`<div class="dki">${A.i}</div><div class="dkn">${A.n}</div><div class="dkc">${A.c}${A.cd?" · "+(A.cd/1000)+"초":" · 상시"}</div><div class="dkd">${A.d}</div><div class="dky">${i+1}</div>`;
        b.onclick=e=>{e.stopPropagation();pick(i)};b.ontouchend=e=>{e.preventDefault();pick(i)};row.appendChild(b)})}
    el.style.display="flex";const left=Math.max(0,G.st+DK.LEAD-Date.now());el.querySelector(".dks").textContent=Math.ceil(left/1000);el.querySelector(".dkb>b").style.width=(left/DK.LEAD*100)+"%"},120);
  addEventListener("keydown",e=>{if(el.style.display!=="flex")return;const n="123".indexOf(e.key);if(n>=0){e.preventDefault();e.stopPropagation();pick(n)}},true)})();
