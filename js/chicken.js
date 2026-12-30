"use strict";
// ---------- 🐔 함정 설치 레이스 (Ultimate Chicken Horse style, side-view platformer) ----------
// Round 1 starts running at once on a course with a few traps already in it (2026-12-30: kids quit during the first pick/place).
// Every later round: pick one of 3 random pieces → fly a cursor over the course and drop it (E place, Q turn) → everybody races to the flag.
// Pieces stay for the rest of the game, so the course gets nastier every round. Points only count when SOME make it and
// SOME don't. Finish +10, first +5, alone +5, every kill by your trap +3. First to 50 (or best after 10 rounds) wins.
XKEYS.push("ch");XTOPICS.push("chp","chl","chf","chd");
const CH={TAIL:4000,SAFE:320,CROWD:170,PICK:6000,PLACE:9000,RACE:25000,SCORE:4000,GO:2000,WIN:30,ROUNDS:3};
const CH_ITEMS={
  saw:{i:"🪚",n:"톱날",d:"왔다갔다 · 닿으면 아웃",w:24,kill:1,q:"Q 가로/세로"},
  ham:{i:"🔨",n:"흔들 망치",d:"휘둘러서 날려버림",w:22,kill:1},
  laser:{i:"⚡",n:"레이저",d:"켜졌다 꺼졌다 · 아웃",w:24,kill:1},
  spike:{i:"📌",n:"가시",d:"바닥에 깔기 · 밟으면 아웃",w:26,kill:1},
  cannon:{i:"💥",n:"대포",d:"포탄 발사 · 맞으면 날아감",w:22,q:"Q 방향"},
  hole:{i:"🕳️",n:"구멍",d:"발판에 구멍 뚫기",w:22,kill:1},
  wall:{i:"🧱",n:"벽",d:"길 막기 · 점프로 넘어야 함",w:20},
  plank:{i:"🪵",n:"발판",d:"아무 데나 발판 (도움)",w:16},
  spring:{i:"🟢",n:"점프대",d:"밟으면 높이 뿅",w:14},
  ice:{i:"🧊",n:"얼음 발판",d:"미끄러운 발판",w:14},
  belt:{i:"➡️",n:"컨베이어",d:"한쪽으로 밀리는 발판",w:14,q:"Q 방향"},
  crumble:{i:"🍪",n:"부서지는 발판",d:"밟으면 무너짐",w:14},
  mover:{i:"↔️",n:"움직이는 발판",d:"왔다갔다 발판",w:12},
  bomb:{i:"💣",n:"철거 폭탄",d:"근처 함정 다 지우기",w:12}};
const chN=()=>[1,3].includes(G.opt.chr)?G.opt.chr:CH.ROUNDS; // rounds: setting
XOPT.chr=3;if(G.opt.chr===undefined)G.opt.chr=3;
const chOn=()=>G.m==="chicken"&&G.ph==="play"&&!!G.ch;
const chCur=()=>({x:me.x+PW/2,y:me.y+PH/2});

// ---------- the base course: start ground → gaps, stepping stones, ledges, pillars → goal ground ----------
function chBase(seed){const R=rng((seed||1)*7+3),P=[];let x=0,y=600;
  P.push({x:0,y:600,w:460,h:40,ground:1,start:1});x=460;
  const step=(w,ny,ground)=>{ny=Math.round(clamp(ny,430,630));const up=y-ny,gap=up>40?95+R()*45:115+R()*70;x+=gap;const p=ground?{x:Math.round(x),y:ny,w:Math.round(w),h:40,ground:1}:{x:Math.round(x),y:ny,w:Math.round(w),h:18};P.push(p);x+=w;y=ny;return p};
  while(x<2850){const k=R();
    if(k<.3)step(240+R()*220,y+(R()-.5)*150,true);
    else if(k<.55){const n=2+(R()*2|0);for(let i=0;i<n;i++)step(100+R()*40,y+(R()-.6)*110,false);step(260,y+(R()-.3)*80,true)}
    else if(k<.75){const g=step(460,y+(R()-.5)*80,true);P.push({x:Math.round(g.x+150),y:g.y-105,w:160,h:18})}
    else{for(let i=0;i<3;i++)step(130,y-30+R()*70,true)}}
  const goal=step(480,Math.min(y,600),true);goal.goal=1;
  return{P,w:Math.round(x),goal,start:P[0]}}
// turn the placed pieces into platforms + hazards (cached until the piece list changes)
let chCache={k:""};
function chArena(){const s=G.ch,items=s?s.items:[],key=G.sd+"|"+items.map(q=>q.i).join(",");if(chCache.k===key)return chCache.a;
  const B=chBase(G.sd),plats=B.P.map(p=>Object.assign({},p)),hz=[],cn=[],walls=[],holes=[];
  for(const it of items){const x=it.x,y=it.y,o=it.o,ph=it.ph||0,id=it.i;switch(it.k){
    case"saw":hz.push({k:"saw",x,y,r:30,ax:it.a%2?0:110,ay:it.a%2?100:0,sp:1.9,ph,o,id});break;
    case"ham":hz.push({k:"ham",px:x,py:y,len:170,r:30,sp:1.9,ph,amp:1.15,o,id});break;
    case"laser":hz.push({k:"laser",x,y,len:300,cyc:2.6,on:.45,ph:ph/3%1,o,id});break;
    case"spike":hz.push({k:"spike",x:x-48,y:y-18,w:96,h:18,o,id});break;
    case"cannon":cn.push({x,y,dir:it.a%2?-1:1,ph,o,id});break;
    case"wall":{const w={x:x-24,y:y-110,w:48,h:110,wall:1,o};plats.push(w);walls.push(w);break}
    case"plank":plats.push({x:x-80,y,w:160,h:18,plank:1});break;
    case"spring":plats.push({x:x-45,y,w:90,h:18,spring:1});break;
    case"ice":plats.push({x:x-100,y,w:200,h:18,ice:1,icy:1});break;
    case"belt":plats.push({x:x-100,y,w:200,h:18,cv:it.a%2?-170:170,belt:1});break;
    case"crumble":for(let i=0;i<3;i++)plats.push({x:x-105+i*72,y,w:66,h:18,crumble:1});break;
    case"mover":plats.push({x:x-70,y,w:140,h:18,mv:1,bx:x-70,ax:130,sp:1.1,ph});break;
    case"hole":holes.push({x0:x-58,x1:x+58,y,o,id});break}}
  // holes cut every platform whose top is near the hole
  let L=plats;for(const h of holes){const out=[];for(const p of L){if(p.wall||p.mv||p.x>=h.x1||p.x+p.w<=h.x0||p.y<h.y-40||p.y>h.y+160){out.push(p);continue}
      if(h.x0-p.x>24)out.push(Object.assign({},p,{w:h.x0-p.x}));if(p.x+p.w-h.x1>24)out.push(Object.assign({},p,{x:h.x1,w:p.x+p.w-h.x1,start:0,goal:p.goal&&p.x+p.w-h.x1>200?1:0}))}L=out}
  const goal=L.find(p=>p.goal)||B.goal;
  const a={id:"chicken",w:B.w,sky:["#96d2f8","#ffeed4"],top:"#e8b06a",gnd:["#8a5a34","#6fd05a"],pit:1,plats:L,hz,cn,walls,holes,ch:{start:B.start,goal,goalX:B.goal.x},
    spawn(){const p=B.start;return{x:p.x+40+Math.random()*(p.w-120),y:p.y-PH}},
    bg(t){chBg(t)},plat(p,x,y,t){return chPlat(p,x,y,t)}};
  chCache={k:key,a};return a}

// ---------- placing: where would this piece go if I dropped it here? ----------
function chSnap(k,x,y,rot){const a=chArena(),L=a.plats.filter(p=>!p.mv),st=a.ch.start,gl=a.ch.goal;x=Math.round(x);y=Math.round(y);
  if(k!=="bomb"&&(x<st.x+st.w+30||x>gl.x-30))return{bad:"🚫 출발·도착 지점 설치 불가"};
  const below=()=>{let best=null;for(const p of L){const px=pxOf(p);if(x>=px+4&&x<=px+p.w-4&&p.y>=y-10&&p.y-y<260&&(!best||p.y<best.y))best=p}return best};
  const it={k,x,y,a:rot|0};
  const lethal=CH_ITEMS[k].kill||k==="cannon";
  if(lethal&&x<st.x+st.w+CH.SAFE)return{bad:"🚫 출발 직후엔 함정 금지"};
  if(lethal&&G.ch){let n=0;for(const q of G.ch.items)if((CH_ITEMS[q.k].kill||q.k==="cannon")&&Math.abs(q.x-x)<CH.CROWD&&Math.abs(q.y-y)<CH.CROWD*1.4)n++;if(n>=2)return{bad:"🚫 함정 밀집"}}
  // every platform keeps at least one body-width of free floor: spikes and walls on it (old + this one) can't cover more
  const NEED=PW+20,roomy=(p,x0,x1)=>{const px=pxOf(p),pe=px+p.w,iv=[[x0,x1]];for(const h of a.hz)if(h.k==="spike"&&Math.abs(h.y+h.h-p.y)<3)iv.push([h.x,h.x+h.w]);for(const w of a.walls)if(Math.abs(w.y+w.h-p.y)<3)iv.push([w.x,w.x+w.w]);
    const B=iv.map(([u,v])=>[Math.max(px,u),Math.min(pe,v)]).filter(([u,v])=>v>u).sort((u,v)=>u[0]-v[0]);let cur=px,best=0;for(const [u,v] of B){best=Math.max(best,u-cur);cur=Math.max(cur,v)}return Math.max(best,pe-cur)>=NEED};
  const tight={bad:"🚫 설 자리 부족"};
  if(k==="spike"||k==="hole"){const p=below();if(!p||p.wall)return{bad:"🚫 발판 위만 가능"};it.y=p.y;
    if(k==="hole"){if(p.w<116+2*NEED)return tight;it.x=clamp(x,p.x+58+NEED,p.x+p.w-58-NEED)}
    else if(!roomy(p,x-48,x+48))return tight}
  if(k==="wall"){const p=below();if(p&&!p.wall){it.y=p.y;if(!roomy(p,x-24,x+24))return tight}else it.y=y+55}
  return it}

// ---------- drawing ----------
function chBg(t){const a=chArena();
  oAt(1080,120,g=>{SF(g,SE(0,0,72),"rgba(255,248,220,.35)");SF(g,SE(0,0,52),"#fff4cc")});
  for(const [f,c,h,yy] of [[.12,"#b6dfae",120,470],[.3,"#94cd8c",80,540]]){ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(0,H);for(let sx=0;sx<=W;sx+=24)ctx.lineTo(sx,yy-Math.sin((sx+camX*f)*.006)*h*.5-Math.sin((sx+camX*f)*.017)*h*.2);ctx.lineTo(W,H);ctx.fill();
    if(f===.12)oAt(((300-camX*.12)%(W+600)+W+600)%(W+600)-300,350,g=>{SF(g,"M0 50L110 50L110 134L0 134Z","#d97a6e");SF(g,"M-12 54L10 18L55 0L100 18L122 54Z","#b85a52");SF(g,"M38 84L72 84L72 134L38 134Z","#fff0dc");SL(g,"M40 86L70 132M70 86L40 132","#d97a6e",4);SF(g,"M46 30L64 30L64 46L46 46Z","#fff0dc")})}
  for(let i=0;i<5;i++)oCloud(((i*330-camX*.08+t*12)%(W+300)+W+300)%(W+300)-150,80+(i%3)*45,.85,"rgba(255,255,255,.85)");
  // the pit: water at the bottom
  oWave(H-36,4,.03,2.5,t,"#74b4dc","#a8d6f0",[16,"#5a98c4"])}
function chPlat(p,x,y,t){
  const w=Math.round(p.w),h=Math.round(p.h);
  if(p.wall){oAt(x,y,g=>{SP(g,oBoxD(w,h,5),"#e08a70",3.2);let d="";for(let r=22,i=0;r<h;r+=22,i++)d+=`M2 ${r}L${w-2} ${r}M${w*(i%2?.3:.68)} ${r-20}L${w*(i%2?.3:.68)} ${r}`;if(d)SL(g,d,"#b8604a",2.6)});return true}
  if(p.plank){oPlat(x,y,w,h,"#e0b083",6);oAt(x,y,g=>{let d="";for(let i=32;i<w-12;i+=36)d+=`M${i} 5L${i} ${h}`;if(d)SL(g,d,"#b07a50",2.4);for(const k of[9,w-9])SF(g,SE(k,11,2.3),"#8a5a3a")});return true}
  if(p.crumble){oPlat(x,y,w,h,p.cr?"#efcb98":"#e6b878",7);oAt(x,y,g=>{SL(g,"M15 3L24 9L19 18M46 3L39 11L44 17","#a06a3c",2.3);for(const[a,b]of[[10,12],[54,9],[32,15]])SF(g,SE(a,b,2.4,2),"#8a5a30")});return true}
  if(p.belt){oPlat(x,y,w,h,"#6b6880",9);ctx.save();ctx.beginPath();ctx.rect(x+15,y+3,w-30,h);ctx.clip();const o=((t*p.cv*.5)%30+30)%30,d=p.cv>0?1:-1;for(let i=-30+o;i<w+30;i+=30)oAt(x+i,y+h/2+1,g=>SL(g,"M-3 -5L3 0L-3 5","#ffd35c",3.4),0,d,1);ctx.restore();
    for(const k of[9,w-9])oAt(x+k,y+h/2+1,g=>SP(g,SE(0,0,5),"#c3c7d2",2.2));return true}
  if(p.icy){oPlat(x,y,w,h,"#cfeaff");oIce(x,y,w,h);return true}
  if(p.ground){ctx.fillStyle=SI;roundRect(ctx,x-3,y-2,w+6,H-y+30,10);ctx.fill();ctx.save();roundRect(ctx,x,y+1,w,H-y+30,8);ctx.clip();ctx.fillStyle="#b98a62";ctx.fillRect(x,y,w,H-y);
    for(let i=0;i<w+40;i+=52)for(let r=44;r<H-y;r+=40)oAt(x+i+((r/40|0)%2)*24+10,y+r,g=>SF(g,SE(0,0,7,4.6),"#a4764f"));
    ctx.fillStyle="#6fae62";ctx.beginPath();ctx.moveTo(x,y);for(let i=0;i<=w+16;i+=16)ctx.lineTo(x+i,y+((i/16)%2?24:15));ctx.lineTo(x+w,y);ctx.fill();ctx.fillStyle="#9ed67f";ctx.fillRect(x,y,w,13);ctx.restore();return true}
  return undefined}
const chBalls=(c,t)=>{const out=[],P=2.4,k0=Math.floor((t-c.ph)/P);for(let k=k0-1;k<=k0;k++){const age=t-(k*P+c.ph);if(age<0||age>1.7)continue;out.push({x:c.x+c.dir*(36+age*620),y:c.y})}return out};
function chDrawHz(h,t,ghost){const q=ghost?(h.k==="saw"?{x:h.x,y:h.y}:h.k==="ham"?{x:h.px,y:h.py+h.len,a:0}:h.k==="laser"?{on:1}:h):hzPos(h,hzTime());ctx.save();if(ghost)ctx.globalAlpha=.6; // position from the same clock the hit test uses
  if(h.k==="spike")oSpikes(h,16);
  else if(h.k==="saw"){oRail(h);oSaw(q.x,q.y,h.r,t)}
  else if(h.k==="ham"){oRod(h.px,h.py,q.x,q.y);oAt(h.px,h.py,g=>SP(g,SE(0,0,8.5),"#8f94a5",2.8));
    oAt(q.x,q.y,g=>{const r=h.r,k=Math.round(r*.7);g.save();g.translate(-r-1,-k-1);SP(g,oBoxD(r*2+2,k*2+2,8),"#ff8073",3.4);g.restore();SF(g,`M${-r+8} ${-k+1.5}L${-r+15} ${-k+1.5}L${-r+15} ${k-1.5}L${-r+8} ${k-1.5}ZM${r-15} ${-k+1.5}L${r-8} ${-k+1.5}L${r-8} ${k-1.5}L${r-15} ${k-1.5}Z`,"#d9544f");SL(g,`M-8 ${-k+5}L8 ${-k+5}`,"#ffd0c8",3.4)},-(q.a||0))}
  else if(h.k==="laser")oLaser(h.x-16,h.y-16,q.on,!ghost&&!q.on&&q.warn,h.len,t);
  ctx.restore()}
function chDrawCannon(c,t,ghost){ctx.save();if(ghost)ctx.globalAlpha=.6;ctx.translate(c.x,c.y);ctx.scale(c.dir,1);SP(ctx,"M-14 -18C-2 -20 14 -17 24 -15L24 15C14 17 -2 20 -14 18C-28 16 -28 -16 -14 -18Z","#6b6880",3.4);SP(ctx,"M22 -18L33 -18L33 18L22 18Z","#8f94a5",3);SL(ctx,"M-14 -10C-6 -12 4 -12 14 -10","#a5a2ba",3.4);
  SP(ctx,SE(-6,18,10.5),"#c98d55",3);SF(ctx,SE(-6,18,3.6),"#ffd35c");ctx.restore();
  if(!ghost)for(const b of chBalls(c,t))oAt(b.x,b.y,g=>{SP(g,SE(0,0,17),"#4a4657",3.2);SF(g,SE(-6,-6,4,5.4,.6),"#8b859c")})}
// a single piece, drawn at the cursor before it's placed
function chDrawGhost(it,t){const a=chArena(),k=it.k;ctx.save();ctx.globalAlpha=.6;
  const rect=(x,y,w,h)=>{ctx.fillStyle="rgba(255,255,255,.35)";ctx.fillRect(x,y,w,h);ctx.strokeStyle="#fff";ctx.lineWidth=2;ctx.setLineDash([8,6]);ctx.strokeRect(x,y,w,h);ctx.setLineDash([])};
  const x=it.x,y=it.y;
  if(k==="saw")chDrawHz({k:"saw",x,y,r:30,ax:it.a%2?0:110,ay:it.a%2?100:0},t,true);
  else if(k==="ham")chDrawHz({k:"ham",px:x,py:y,len:170,r:30},t,true);
  else if(k==="laser")chDrawHz({k:"laser",x,y,len:300},t,true);
  else if(k==="spike")chDrawHz({k:"spike",x:x-48,y:y-18,w:96,h:18},t,true);
  else if(k==="cannon"){chDrawCannon({x,y,dir:it.a%2?-1:1},t,true);ctx.fillStyle="#fff";ctx.font=`22px ${FONT_D}`;ctx.textAlign="center";ctx.fillText(it.a%2?"◀":"▶",x+(it.a%2?-60:60),y+8)}
  else if(k==="wall")rect(x-24,y-110,48,110);
  else if(k==="plank")rect(x-80,y,160,18);
  else if(k==="spring")rect(x-45,y,90,18);
  else if(k==="ice"||k==="belt"){rect(x-100,y,200,18);if(k==="belt"){ctx.fillStyle="#fff";ctx.font=`18px ${FONT_D}`;ctx.textAlign="center";ctx.fillText(it.a%2?"◀◀":"▶▶",x,y+16)}}
  else if(k==="crumble")for(let i=0;i<3;i++)rect(x-105+i*72,y,66,18);
  else if(k==="mover"){rect(x-70,y,140,18);ctx.strokeStyle="#fff";ctx.beginPath();ctx.moveTo(x-130,y+9);ctx.lineTo(x+130,y+9);ctx.stroke()}
  else if(k==="hole"){ctx.fillStyle="rgba(30,10,20,.6)";ctx.fillRect(x-58,y-4,116,60);ctx.strokeStyle="#ff5a6e";ctx.lineWidth=3;ctx.setLineDash([8,6]);ctx.strokeRect(x-58,y-4,116,60);ctx.setLineDash([])}
  else if(k==="bomb"){ctx.strokeStyle="rgba(255,90,60,.9)";ctx.lineWidth=3;ctx.setLineDash([10,8]);ctx.beginPath();ctx.arc(x,y,150,0,7);ctx.stroke();ctx.setLineDash([])}
  ctx.globalAlpha=1;ctx.textAlign="center";ctx.font=`30px ${FONT_D}`;ctx.fillText(CH_ITEMS[k].i,x,y-(k==="wall"?124:k==="hole"||k==="spike"?30:30));ctx.restore()}

// ---------- rounds ----------
// the traps that are there from the start: spread over the course, always from the kinds that are easy to read
function chPreset(s){const a=chArena(),x0=a.ch.start.x+a.ch.start.w+CH.SAFE+40,x1=a.ch.goal.x-160,n=chN()===1?5:3,K=["saw","spike","ham"].sort(()=>Math.random()-.5);
  for(let i=0;i<n;i++)for(let t=0;t<14;t++){const k=t<9?K[i%3]:"spring",x=x0+(x1-x0)*(i+.2+Math.random()*.6)/n,p=chArena().plats.filter(q=>!q.wall&&!q.mv&&x>q.x+50&&x<q.x+q.w-50).sort((u,v)=>u.y-v.y)[0];if(!p)continue;
    const it=chSnap(k,x,clamp(p.y+({saw:-46,ham:-215,spike:-40,spring:-70})[k],40,H-60),0);if(it.bad)continue;s.items.push({i:s.nid++,k,x:it.x,y:it.y,a:0,o:null,ph:Math.round(Math.random()*300)/100});break}}
function chNewRound(s,now){s.r++;s.cut=0;s.ph="pick";s.t0=now;s.of={};s.pk={};s.pl={};s.fin=[];s.dead={};s.gain={};s.rt=0;s.msg="";s.note="";
  if((s.noneRun||0)>=2){const kc=s.kc||{},bad=s.items.filter(q=>CH_ITEMS[q.k].kill||q.k==="cannon").sort((a,b)=>(kc[b.i]||0)-(kc[a.i]||0)||a.i-b.i).slice(0,2);
    if(bad.length){s.items=s.items.filter(q=>!bad.includes(q));s.fx={k:"boom",x:bad[0].x,y:bad[0].y,at:now};s.note=`💥 계속 아무도 못 가서 제일 악랄한 함정 ${bad.map(q=>CH_ITEMS[q.k].i).join("")} 자동 철거!`}s.noneRun=0}
  else if(s.none)s.note="💣 전원 실패 · 철거 폭탄 지급";
  const ks=Object.keys(CH_ITEMS),wsum=ks.reduce((a,k)=>a+CH_ITEMS[k].w,0),roll=()=>{let t=Math.random()*wsum;for(const k of ks){if((t-=CH_ITEMS[k].w)<0)return k}return"saw"};
  for(const p of allPeers()){const o=[];while(o.length<3){const k=roll();if(!o.includes(k))o.push(k)}if(s.none&&!o.includes("bomb"))o[2]="bomb";s.of[p]=o}
  if(s.r===1){chPreset(s);s.ph="race";s.rt=now+60e3;s.go=0}} // host() sets the real start time once the round is live
function chScore(s,now){const ps=allPeers(),F=s.fin.filter(p=>ps.includes(p)),n=ps.length,ok=F.length>0&&(F.length<n||n===1);s.gain={};
  for(const p of ps)s.gain[p]={fin:0,first:0,solo:0,kill:0};
  if(ok){for(const p of F)s.gain[p].fin=10;s.gain[F[0]].first=5;if(F.length===1&&n>2)s.gain[F[0]].solo=5;
    for(const [v,by] of Object.entries(s.dead))if(by&&by!==v&&s.gain[by])s.gain[by].kill+=3}
  for(const p of ps){const g=s.gain[p];s.sc[p]=(s.sc[p]||0)+g.fin+g.first+g.solo+g.kill}
  s.none=!F.length;s.noneRun=s.none?(s.noneRun||0)+1:0;s.msg=!F.length?"😵 전원 실패 · 0점":F.length===n&&n>1?"😴 전원 통과 · 0점":"";s.ph="score";s.t0=now}
function chOver(s){const ps=allPeers().slice().sort((a,b)=>(s.sc[b]||0)-(s.sc[a]||0));hostEnd(ps.map(p=>({n:peerName(p),v:`${s.sc[p]||0}점`})),`🐔 ${peerName(ps[0])} 우승! (${s.sc[ps[0]]||0}점)`)}

addMode("chicken",{name:"함정 설치 레이스",icon:"🐔",desc:"먼저 달리기 · 2판부터 함정 설치 · 나만 통과 시 득점 (플랫포머)",min:1,opts:[{k:"chr",label:"판 수",vals:[1,3],fmt:v=>v===1?"단판":v+"판"}],
  keys:["🐔 1·2·3 고르기 → 방향키·클릭 이동, ",{k:"grab"}," 설치 ",{k:"shove"}," 방향 → ",{k:"jump"}," 깃발까지!"]},{key:"ch",
  arena(){return G.ch?chArena():null},
  start(){G.ch={r:0,ph:"pick",t0:Date.now(),items:[],sc:{},of:{},pk:{},pl:{},fin:[],dead:{},gain:{},rt:0,nid:1,msg:""};chNewRound(G.ch,Date.now())},
  round(){const a=chArena();placeMe(a.spawn())},
  host(){const s=G.ch;if(!s||Date.now()<G.st)return;const now=Date.now(),ps=allPeers(),el=now-s.t0;
    if(s.r===1&&!s.go){s.go=1;s.t0=now;s.rt=now+CH.GO}
    if(s.ph==="pick"){if(el>CH.PICK||ps.every(p=>s.pk[p])){for(const p of ps)if(!s.pk[p])s.pk[p]=s.of[p][Math.floor(Math.random()*3)];s.ph="place";s.t0=now}}
    else if(s.ph==="place"){if(el>CH.PLACE||ps.every(p=>s.pl[p])){s.ph="race";s.t0=now;s.rt=now+CH.GO}}
    else if(s.ph==="race"){const res=p=>s.fin.includes(p)||s.dead[p]!==undefined,hum=ps.filter(p=>!BOTS.has(p)),done=ps.every(res);
      // every person is done and only bots are still running: don't make them sit and watch
      if(hum.length&&hum.every(res)&&s.rt+CH.RACE-now>CH.TAIL&&!s.cut){s.cut=1;s.rt=Math.min(s.rt,now-(CH.RACE-CH.TAIL))}if(now>s.rt+CH.RACE||done){for(const p of ps)if(!s.fin.includes(p)&&s.dead[p]===undefined)s.dead[p]=null;chScore(s,now)}}
    else if(s.ph==="score"&&el>CH.SCORE){if(ps.some(p=>(s.sc[p]||0)>=CH.WIN)||s.r>=chN())return chOver(s);chNewRound(s,now)}},
  timeup(){if(G.ch)chOver(G.ch)},
  on(topic,from,d){const s=G.ch,now=Date.now();if(!s)return;
    if(topic==="chp"&&s.ph==="pick"&&s.of[from]&&s.of[from].includes(d.k))s.pk[from]=d.k;
    if(topic==="chl"&&s.ph==="place"&&s.pk[from]&&!s.pl[from]){const a=chArena(),k=s.pk[from],it=chSnap(k,clamp(+d.x||0,0,a.w),clamp(+d.y||0,40,H-40),+d.a||0);if(it.bad)return;
      s.pl[from]=true;if(k==="bomb"){s.items=s.items.filter(q=>Math.hypot(q.x-it.x,q.y-it.y)>150);s.fx={k:"boom",x:it.x,y:it.y,at:now};return}
      s.items.push({i:s.nid++,k,x:it.x,y:it.y,a:it.a&3,o:from,ph:Math.round(Math.random()*300)/100});if(s.items.length>60)s.items.shift()}
    if(topic==="chf"&&s.ph==="race"&&!s.fin.includes(from)&&s.dead[from]===undefined){const q=posOf(from);if(q&&q.x+PW/2>chArena().ch.goal.x+20){s.fin.push(from);s.fx={k:"fin",t:from,n:s.fin.length,at:now}}}
    if(topic==="chd"&&s.ph==="race"&&s.dead[from]===undefined&&!s.fin.includes(from)){s.dead[from]=d.by&&allPeers().includes(d.by)?d.by:null;if(d.it){s.kc=s.kc||{};s.kc[d.it]=(s.kc[d.it]||0)+1}s.hits=(s.hits||[]).concat([{t:from,x:+d.x||0,y:+d.y||0,h:clean(d.h,10),it:+d.it||0,at:now}]).slice(-6);s.fx={k:"die",t:from,by:s.dead[from],at:now}}},
  tick(dt,now){const s=G.ch;if(!s)return;chEvents(s);const a=chArena();
    if(me._chR!==s.r+":"+s.ph){const was=me._chR||"";me._chR=s.r+":"+s.ph;
      if(s.ph==="place"&&!was.endsWith("place")){me._cha=0;me.s="ok";me.heldBy=null;me.holding=null;placeMe({x:a.ch.start.x+a.ch.start.w+150-PW/2,y:380})}
      if(s.ph==="race"){placeMe(a.spawn());me.s="ok";me.heldBy=null;me.holding=null;me._chBy=null;me._chDq=0;me._chFq=0}}},
  deco(t){const s=G.ch;if(!s)return;const a=chArena(),ht=hzTime();
    // start sign and goal flag
    const st=a.ch.start,gl=a.ch.goal;oBox(st.x+60,st.y-80,8,80,"#c98d55",2,2.8);oBox(st.x+19,st.y-121,94,44,"#fff0d0",8,3.4);
    ctx.textAlign="center";outlined(ctx,"START",st.x+66,st.y-91,"#6a4a2a",20,FONT_D,0);
    const fx=gl.x+Math.min(200,gl.w/2);oChecker(gl.x+14,gl.y-160,1,8,20);oFlag(fx+1,gl.y,230,98,"#ffd35c",t,56);outlined(ctx,"🏁",fx+40,gl.y-192,"#fff",20,FONT_D,0);
    for(const h of a.hz){const hx=h.x??h.px;if(hx<camX-400||hx>camX+W+400)continue;chDrawHz(h,t,false)}
    for(const c of a.cn)if(c.x>camX-800&&c.x<camX+W+800)chDrawCannon(c,ht,false);
    if(s.ph==="place"&&s.pk[myPeer]&&!s.pl[myPeer]){const c=chCur(),it=chSnap(s.pk[myPeer],c.x,c.y,me._cha||0);
      if(it.bad){ctx.textAlign="center";ctx.font=`30px ${FONT_D}`;ctx.fillText(CH_ITEMS[s.pk[myPeer]].i,c.x,c.y-34);outlined(ctx,it.bad,c.x,c.y+56,"#ff5a6e",17,FONT_D,4)}else chDrawGhost(it,t)}
    chDrawHits(t,a);
    const e=s.fx;if(e&&e.k==="boom"&&Date.now()-e.at<700){const u=(Date.now()-e.at)/700;ctx.fillStyle=`rgba(255,180,100,${1-u})`;ctx.beginPath();ctx.arc(e.x,e.y,60+u*120,0,7);ctx.fill()}
    // who's placing what (above the ghosts)
    if(s.ph==="place")for(const p of allPeers()){if(p===myPeer)continue;const q=posOf(p);if(!q)continue;ctx.textAlign="center";if(s.pl[p])outlined(ctx,"✓",q.x+PW/2,q.y-34,"#5ef0c0",22,FONT_D,4);else if(s.pk[p]){ctx.font=`24px ${FONT_D}`;ctx.fillText(CH_ITEMS[s.pk[p]].i,q.x+PW/2,q.y-34)}}
    if(s.ph==="race")for(const p of s.fin){const q=posOf(p);if(q){ctx.textAlign="center";outlined(ctx,s.fin[0]===p?"🥇":"🏁",q.x+PW/2,q.y-34,"#ffcf3d",22,FONT_D,4)}}},
  overlay(){const s=G.ch;if(!s)return;chVignette();const now=Date.now(),ps=allPeers(),el=now-s.t0;
    const order=ps.slice().sort((a,b)=>(s.sc[b]||0)-(s.sc[a]||0));ctx.fillStyle="rgba(18,13,34,.78)";roundRect(ctx,14,14,250,40+order.length*24,12);ctx.fill();ctx.textAlign="left";
    outlined(ctx,chN()===1?"🐔 단판":`🐔 ${s.r}/${chN()}판 · ${CH.WIN}점 먼저`,26,40,"#ffcf3d",18,FONT_D,4);order.forEach((p,i)=>{const sc=s.sc[p]||0;ctx.fillStyle="rgba(255,255,255,.12)";ctx.fillRect(26,52+i*24,150,14);ctx.fillStyle=p===myPeer?"#ffcf3d":peerColor(p);ctx.fillRect(26,52+i*24,150*Math.min(1,sc/CH.WIN),14);
      outlined(ctx,`${peerName(p).slice(0,6)} ${sc}`,182,64+i*24,"#fff",14,FONT_B,3)});
    ctx.textAlign="center";const bar=(dur,col)=>{const u=clamp(1-el/dur,0,1);ctx.fillStyle="rgba(0,0,0,.4)";ctx.fillRect(W/2-160,62,320,8);ctx.fillStyle=col;ctx.fillRect(W/2-160,62,320*u,8)};
    if(s.ph==="pick"){ctx.fillStyle="rgba(14,8,28,.6)";ctx.fillRect(0,0,W,H);outlined(ctx,"🎁 함정 고르기!",W/2,44,"#fff",30,FONT_D,6);bar(CH.PICK,"#ffcf3d");if(s.note)outlined(ctx,s.note,W/2,110,"#ff9a6e",20,FONT_D,5);const of=s.of[myPeer]||[],mine=s.pk[myPeer];
      const cw=190,ch2=200,x0=W/2-(cw*3+40)/2,y0=H/2-ch2/2;me._chCards=[];of.forEach((k,i)=>{const it=CH_ITEMS[k],x=x0+i*(cw+20),sel=mine===k;
        ctx.fillStyle=sel?"rgba(255,207,61,.95)":"rgba(18,13,34,.92)";roundRect(ctx,x,y0,cw,ch2,18);ctx.fill();ctx.strokeStyle=it.kill?"#ff5a6e":"#5ac8ff";ctx.lineWidth=4;roundRect(ctx,x,y0,cw,ch2,18);ctx.stroke();
        ctx.font=`58px ${FONT_D}`;ctx.fillText(it.i,x+cw/2,y0+82);outlined(ctx,it.n,x+cw/2,y0+124,sel?"#2a1a0a":"#fff",22,FONT_D,sel?0:4);ctx.fillStyle=sel?"#2a1a0a":"#c8c0dc";ctx.font=`14px ${FONT_B}`;ctx.fillText(it.d,x+cw/2,y0+152);
        if(it.q){ctx.fillStyle=sel?"#5a3a0a":"#8a80a8";ctx.fillText(it.q,x+cw/2,y0+176)}
        outlined(ctx,`${i+1}`,x+22,y0+30,"#ffcf3d",20,FONT_D,4);me._chCards.push({x,y:y0,w:cw,h:ch2,k})});
      hint(mine?"✓ 선택 완료 · 대기 중":"1·2·3 또는 카드 선택")}
    if(s.ph==="place"){outlined(ctx,"📍 함정 설치!",W/2,44,"#fff",30,FONT_D,6);bar(CH.PLACE,"#5ac8ff");chMini(s);const k=s.pk[myPeer];
      hint(s.pl[myPeer]?"✓ 설치 완료! 기다리는 중":k?[typeof isTouch==="function"&&isTouch()?"🕹 스틱으로 이동 · ":"방향키·클릭으로 이동 · ",{k:"grab"},` ${CH_ITEMS[k].i} 설치`,CH_ITEMS[k].q?[" · ",{k:"shove"}," 방향"]:""].flat():"…")}
    if(s.ph==="race"){if(now<s.rt){outlined(ctx,`${Math.ceil((s.rt-now)/1000)}`,W/2,H/2-80,"#fff",110,FONT_D,12);outlined(ctx,"🏁 목표: 깃발",W/2,H/2+10,"#ffcf3d",32,FONT_D,6)}
      else{const l=Math.max(0,s.rt+CH.RACE-now);outlined(ctx,`⏱ ${Math.ceil(l/1000)}`,W/2,44,l<8000?"#ff5a6e":"#fff",30,FONT_D,6);
        if(s.dead[myPeer]!==undefined)hint("👻 아웃! 다른 사람 구경 중");else if(s.fin.includes(myPeer))hint("🏁 골인!");else hint(["🏁 깃발까지! ",{k:"jump"}," 점프"])}}
    if(s.ph==="score"){ctx.fillStyle="rgba(18,13,34,.9)";const bw=660,bh=90+ps.length*40,bx=W/2-bw/2,by=H/2-bh/2;roundRect(ctx,bx,by,bw,bh,20);ctx.fill();
      outlined(ctx,s.msg||`🐔 ${s.r}판 결과`,W/2,by+46,s.msg?"#ff9a6e":"#ffcf3d",s.msg?24:28,FONT_D,5);
      order.forEach((p,i)=>{const g=s.gain[p]||{},y=by+86+i*40,sc=s.sc[p]||0,gain=(g.fin||0)+(g.first||0)+(g.solo||0)+(g.kill||0);ctx.textAlign="left";outlined(ctx,peerName(p).slice(0,8),bx+24,y+6,p===myPeer?"#ffcf3d":"#fff",18,FONT_B,4);
        const x0=bx+150,sw=280;ctx.fillStyle="rgba(255,255,255,.1)";ctx.fillRect(x0,y-10,sw,20);ctx.fillStyle=peerColor(p);ctx.fillRect(x0,y-10,sw*Math.min(1,(sc-gain)/CH.WIN),20);
        let cx=x0+sw*Math.min(1,(sc-gain)/CH.WIN);for(const [k,c] of [["fin","#5ef0c0"],["first","#ffcf3d"],["solo","#ff9a3d"],["kill","#ff5a6e"]]){const v=g[k]||0;if(!v)continue;const w=sw*v/CH.WIN;ctx.fillStyle=c;ctx.fillRect(cx,y-10,w,20);cx+=w}
        ctx.textAlign="left";outlined(ctx,`${sc}${gain?` (+${gain})`:""}`,x0+sw+10,y+6,"#fff",16,FONT_D,4);
        const tags=[g.fin?"🏁":"",g.first?"🥇":"",g.solo?"🦸":"",g.kill?`🔪x${g.kill/3}`:""].join("");if(tags){ctx.textAlign="right";outlined(ctx,tags,bx+bw-12,y+6,"#fff",14,FONT_D,3)}});
      ctx.textAlign="center"}}});
// minimap of the whole course while placing
function chMini(s){const a=chArena(),sc=560/a.w,y0=380,mh=(H-y0)*sc+10,mx=W/2-280,my=me.y<260&&s.ph==="place"?H-mh-96:86;ctx.fillStyle="rgba(18,13,34,.72)";roundRect(ctx,mx-10,my-10,580,mh+20,12);ctx.fill();
  ctx.save();ctx.beginPath();ctx.rect(mx,my,560,mh);ctx.clip();
  for(const p of a.plats){ctx.fillStyle=p.ground?"#6fd05a":p.wall?"#b0563a":"#e8b06a";ctx.fillRect(mx+pxOf(p)*sc,my+(p.y-y0)*sc,Math.max(2,p.w*sc),p.ground?mh:Math.max(2,p.h*sc))}
  ctx.font=`11px ${FONT_D}`;ctx.textAlign="center";for(const it of s.items)if(!["plank","ice","belt","crumble","mover","spring","wall"].includes(it.k))ctx.fillText(CH_ITEMS[it.k].i,mx+it.x*sc,my+(it.y-y0)*sc+4);
  ctx.strokeStyle="#ffcf3d";ctx.lineWidth=2;ctx.strokeRect(mx+camX*sc,my,W*sc,mh);
  for(const p of allPeers()){const q=posOf(p);if(!q)continue;ctx.fillStyle=p===myPeer?"#ffcf3d":peerColor(p);ctx.beginPath();ctx.arc(mx+(q.x+PW/2)*sc,my+Math.max(4,(q.y+PH/2-y0)*sc),p===myPeer?5:3.5,0,7);ctx.fill()}ctx.restore()}
function chEvents(s){if(!BOT&&s.hits)for(const e of s.hits){const k=e.t+e.at;if(chSeen.has(k))continue;chSeen.add(k);if(e.t!==myPeer&&Date.now()-e.at<1500)chBurst(e.x,e.y,e.h,e.it,true,e.t)}
  const e=s.fx;if(!e||e.at===me._chfx)return;me._chfx=e.at;if(BOT)return;
  if(e.k==="fin"){toast(`🏁 ${peerName(e.t)} ${e.n===1?"1등 골인!":"골인!"}`);if(typeof sfx==="function")sfx("coin",.6)}
  else if(e.k==="die"&&e.by&&e.by!==e.t){toast(`🔪 ${peerName(e.by)}의 함정에 ${peerName(e.t)} 아웃!`)}
  else if(e.k==="boom"&&typeof sfx==="function")sfx("boom",.6)}

// ---------- hooks into the platformer: free cursor while placing, solid walls, traps while racing ----------
const chK={up:false,down:false};
addEventListener("keydown",e=>{if(G.m!=="chicken"||!G.ch||G.ph!=="play"||isTyping(e.target))return;const s=G.ch;
  if(e.code==="ArrowUp"||e.code==="KeyW")chK.up=true;if(e.code==="ArrowDown"||e.code==="KeyS")chK.down=true;
  if(s.ph==="pick"){const m=/^Digit([1-3])$/.exec(e.code);if(m){const k=(s.of[myPeer]||[])[+m[1]-1];if(k)toHost("chp",{k})}}});
addEventListener("keyup",e=>{if(e.code==="ArrowUp"||e.code==="KeyW")chK.up=false;if(e.code==="ArrowDown"||e.code==="KeyS")chK.down=false});
addEventListener("pointerdown",e=>{if(!chOn()||!entered)return;const s=G.ch;
  if(s.ph==="pick"&&me._chCards){const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*W,y=(e.clientY-r.top)/r.height*H;for(const c of me._chCards)if(x>c.x&&x<c.x+c.w&&y>c.y&&y<c.y+c.h)toHost("chp",{k:c.k})}
  if(s.ph==="place"&&e.target===cv){const p=canvasPoint(e);me.x=clamp(p.x-PW/2,0,worldW()-PW);me.y=clamp(p.y-PH/2,20,H-PH-10)}});
const _isOutCh=isOut;
isOut=function(id){if(G.m==="chicken"&&G.ph==="play"&&G.ch){const s=G.ch;if(s.ph==="place")return true;if(s.ph==="race"&&s.dead[id]!==undefined)return true}return _isOutCh(id)};
const _physCh=physics;
physics=function(b,dt,want){if(b!==me||!chOn())return _physCh(b,dt,want);const s=G.ch,pn=performance.now();if(!BOT&&pn<chStop)return;
  if(s.ph==="place"){me.vx=me.vy=0;me.onGround=false;let jx=(keys.right?1:0)-(keys.left?1:0),jy=(chK.down?1:0)-((chK.up||keys.jump)?1:0);if(!BOT&&tdJoy&&(tdJoy.x||tdJoy.y)){jx=tdJoy.x;jy=tdJoy.y}
    if(BOT){jx=jy=0;if(me._chGo){const c=chCur(),dx=me._chGo.x-c.x,dy=me._chGo.y-c.y,l=Math.hypot(dx,dy);if(l>6){jx=dx/l;jy=dy/l}}}
    me.x=clamp(me.x+jx*620*dt,0,worldW()-PW);me.y=clamp(me.y+jy*620*dt,20,H-PH-10);
    if(!BOT){if(grabQueued&&s.pk[myPeer]&&!s.pl[myPeer]){const c=chCur(),it=chSnap(s.pk[myPeer],c.x,c.y,me._cha||0);if(it.bad){popup(c.x,c.y-40,it.bad,"#ff5a6e");if(typeof sfx==="function")sfx("wrong",.5)}else{toHost("chl",{x:c.x,y:c.y,a:me._cha||0});if(typeof sfx==="function")sfx("grab",.6)}}
      if(shoveQueued){me._cha=((me._cha||0)+1)%4}grabQueued=shoveQueued=false}
    return}
  if(s.ph==="race"&&Date.now()<s.rt)want=0;
  const prevX=me.x;_physCh(b,dt,want);chWalls(prevX);
  if(s.ph!=="race"||Date.now()<s.rt||s.fin.includes(myPeer)||s.dead[myPeer]!==undefined)return;
  const a=chArena(),t=hzTime(),die=(by,how,id)=>{if(pn-(me._chDq||0)<600)return;me._chDq=pn;const x=Math.round(me.x+PW/2),y=Math.round(Math.min(me.y+PH/2,H-30));toHost("chd",{by,it:id||0,x,y,h:how});if(!BOT){chBurst(x,y,how,id,true);sfx("wrong",.7);sfx("stomp",.8)}};
  if(me.y>H+10){const h=a.holes.find(q=>me.x+PW/2>q.x0-30&&me.x+PW/2<q.x1+30);{const kb=me._chBy&&pn-me._chBy.t<3500?me._chBy:null;die(kb?kb.o:h?h.o:null,"💦 풍덩!",kb?kb.id:h?h.id:0)};return}
  if(pn>(me._chInv||0)){
    for(const h of a.hz){if(Math.abs((h.x??h.px)-me.x)>360)continue;const q=hzPos(h,t);
      if(h.k==="spike"&&me.x+PW-10>h.x+2&&me.x+10<h.x+h.w-6&&me.y+PH>h.y+8&&me.y<h.y+h.h)return die(h.o,"📌 찔렸다!",h.id);
      if(h.k==="saw"&&circleHitsMe(q.x,q.y,h.r-4))return die(h.o,"🪚 썰렸다!",h.id);
      if(h.k==="laser"&&q.on&&me.x+PW-6>h.x-5&&me.x+6<h.x+5&&me.y+PH>h.y+12&&me.y<h.y+12+h.len)return die(h.o,"⚡ 지졌다!",h.id);
      if(h.k==="ham"&&circleHitsMe(q.x,q.y,h.r)){me._chInv=pn+600;me._chBy={o:h.o,t:pn,id:h.id};me.vx=(q.v>=0?1:-1)*820;me.vy=-480;me.s="tumble";me.until=pn+5000;me.onGround=false;if(!BOT){chBurst(me.x+PW/2,me.y+PH/2,"🔨 쾅!",h.id,false);sfx("shove")}return}}
    for(const c of a.cn){if(Math.abs(c.x-me.x)>1300)continue;for(const ball of chBalls(c,t))if(circleHitsMe(ball.x,ball.y,17)){me._chInv=pn+500;me._chBy={o:c.o,t:pn,id:c.id};me.vx=c.dir*760;me.vy=-380;me.s="tumble";me.until=pn+5000;me.onGround=false;if(!BOT){chBurst(ball.x,ball.y,"💥 퍽!",c.id,false);sfx("shove")}return}}}
  if(me.onGround&&me.plat&&(me.plat.goal||me.x+PW/2>a.ch.goal.x+20&&me.plat===a.ch.goal)&&pn-(me._chFq||0)>500){me._chFq=pn;toHost("chf",{});confetti(me.x+PW/2,me.y)}};
// walls are solid from the sides (their top is a normal platform)
function chWalls(prevX){const a=chArena();for(const w of a.walls){if(me.x+PW<=w.x+2||me.x>=w.x+w.w-2||me.y+PH<=w.y+4||me.y>=w.y+w.h)continue;
    const fromL=prevX+PW/2<w.x+w.w/2;me.x=fromL?w.x-PW+2:w.x+w.w-2;if(me.s==="tumble")me.vx=-me.vx*.4;else me.vx=0}}
if(typeof HARD_CAP!=="undefined")HARD_CAP.chicken=180;
if(typeof MUS_OF!=="undefined")MUS_OF.chicken="obby";
(function(){const g=MODE_GROUPS.find(g=>g[1].includes("obby"));if(g&&!g[1].includes("chicken"))g[1].push("chicken")})();

// ---------- bots: pick something nasty, drop it on the racing line, then run the course carefully ----------
if(typeof botAI==="function")botAI("chicken",(b,k,dt,now)=>{const s=G.ch;if(!s)return idleBrain(b,dt,now);const a=chArena(),ai=aiOf(b),pn=performance.now();
  if(ai.r!==s.r){ai.r=s.r;ai.pT=pn+800+Math.random()*3000;ai.lT=0;ai.tries=0;me._chGo=null}
  if(s.ph==="pick"){if(!s.pk[myPeer]&&pn>ai.pT){const of=s.of[myPeer]||[];const help=s.none&&of.find(q=>q==="bomb"||q==="plank"||q==="spring"),kill=Math.random()<.6&&of.find(q=>CH_ITEMS[q].kill),pref=help||kill||of[Math.floor(Math.random()*of.length)];if(pref)toHost("chp",{k:pref})}return idleBrain(b,dt,now)}
  if(s.ph==="place"){if(s.pl[myPeer]||!s.pk[myPeer])return;const kk=s.pk[myPeer];
    // a bomb goes where it hurts the most: on the deadliest, most crowded traps
    if(!me._chGo&&kk==="bomb"){const kc=s.kc||{},let0=s.items.filter(q=>CH_ITEMS[q.k].kill||q.k==="cannon");let best=null,bs=0;
      for(const q of let0){const sc=(kc[q.i]||0)*2+let0.filter(r=>Math.hypot(r.x-q.x,r.y-q.y)<150).length;if(sc>bs){bs=sc;best=q}}
      if(best){me._chGo={x:best.x,y:clamp(best.y,40,H-60)};ai.lT=pn+800+Math.random()*1500}}
    if(!me._chGo){const L=a.plats.filter(p=>p.ground||(!p.wall&&!p.mv)).filter(p=>p.x>a.ch.start.x+a.ch.start.w+40&&p.x+p.w<a.ch.goal.x-40);const p=L[Math.floor(Math.random()*L.length)]||a.plats[1];
      const x=clamp(p.x+30+Math.random()*Math.max(10,p.w-60),a.ch.start.w+60,a.ch.goal.x-60),dy={saw:-46,ham:-200,laser:-290,cannon:-30,spike:-40,hole:-40,wall:-40,bomb:-60}[kk]??-(70+Math.random()*60);
      me._chGo={x,y:clamp(p.y+dy,40,H-60)};me._cha=Math.floor(Math.random()*4);ai.lT=pn+1200+Math.random()*3500}
    const c=chCur();if(Math.hypot(c.x-me._chGo.x,c.y-me._chGo.y)<10&&pn>ai.lT){const it=chSnap(kk,c.x,c.y,me._cha);if(it.bad||++ai.tries>12&&false)me._chGo=null;else{toHost("chl",{x:c.x,y:c.y,a:me._cha});ai.lT=pn+1500}}return}
  if(s.ph==="race"&&Date.now()<s.rt){keys.left=keys.right=false;jumpQueued=false;b.br.want=0;return} // ready, set…
  if(s.ph!=="race"||s.dead[myPeer]!==undefined)return idleBrain(b,dt,now);
  if(s.fin.includes(myPeer)){keys.left=keys.right=false;return}
  const gl=a.ch.goal;goTo(b,gl.x+Math.min(220,gl.w/2),gl.y,{plat:gl,safe:true});hazardGuard(a);
  // a wall straight ahead: jump it with a run-up
  if(me.onGround){const dir=keys.right?1:keys.left?-1:(Math.sign(gl.x-me.x)||1);for(const w of a.walls){const d=dir>0?w.x-(me.x+PW):me.x-(w.x+w.w);
      if(d>-6&&d<52&&w.y<me.y+PH-4&&w.y+w.h>me.y){keys.right=dir>0;keys.left=dir<0;me.bspd=1;jumpQueued=true;break}}
    // safety net: running at a ledge with nothing ahead → jump if something is reachable that way, otherwise stop
    const d=keys.right?1:keys.left?-1:0,cur=me.plat,cx=me.x+PW/2;
    if(d&&cur&&!jumpQueued&&!platBelow(cx+d*(PW/2+4),me.y+PH-2)){const L=plats(),ok=L.some(q=>q!==cur&&!q.wall&&canHop(cur,q)&&Math.sign(pxOf(q)+q.w/2-cx)===d&&(d>0?pxOf(q)+q.w>cx+40:pxOf(q)<cx-40));
      if(ok){jumpQueued=true}else{keys.left=keys.right=false}}}});

// phones: while placing, the pad turns into the top-down stick so the cursor can go up and down too
document.head.append(el("style",{text:`.tdpad .tpad .joy{display:block}.tdpad .tpad .lt,.tdpad .tpad .rt{display:none}`}));
setInterval(()=>{const on=chOn()&&G.ch.ph==="place"&&entered,r=document.documentElement.classList;if(on!==r.contains("tdpad")){r.toggle("tdpad",on);if(!on&&!tdOn())tdJoy=null}},150);

// ---------- hit effects: a comic burst everyone sees, plus shake / hit-stop / red edges for whoever got hit ----------
const chHits=[],chSeen=new Set();let chStop=0,chRed=0;
function chBurst(x,y,txt,it,big,who){const pn=performance.now(),water=/풍덩/.test(txt||"");chHits.push({x,y,txt,it,big,water,at:pn});if(chHits.length>12)chHits.shift();
  const cs=water?["#bfe8ff","#6ec8ff","#ffffff"]:["#ffcf3d","#ff5a6e","#ffffff","#ff9a4d"];
  for(let i=0;i<(big?34:16);i++){const a=water?-Math.PI/2+(Math.random()-.5)*1.6:Math.random()*Math.PI*2,v=(big?260:180)+Math.random()*(big?520:300);fx.push({kind:"spark",x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-(water?200:60),g:water?1400:700,t:0,life:.55+Math.random()*.35,color:cs[i%cs.length]})}
  if(who===undefined||who===myPeer){shakeUntil=Math.max(shakeUntil,pn+(big?480:240));chStop=pn+(big?150:70);chRed=big?pn:chRed}}
function chDrawHits(t,a){const pn=performance.now();for(const h of chHits){const age=(pn-h.at)/1000,L=h.big?.9:.5;if(age>L)continue;const u=age/L,pop=Math.min(1,age/.08);
    ctx.save();ctx.translate(h.x,h.y);
    if(age<.1){ctx.fillStyle=`rgba(255,255,255,${.9*(1-age/.1)})`;ctx.beginPath();ctx.arc(0,0,(h.big?90:55)*pop,0,7);ctx.fill()}
    // spiky comic burst
    const R=(h.big?62:40)*(.6+.4*pop)*(1+u*.25),n=12;ctx.globalAlpha=1-u*u;ctx.rotate(h.at%6);
    for(const [k,c] of [[1.12,SI],[1,h.water?"#8fd0f5":"#ff8a68"],[.64,h.water?"#e6f6ff":"#ffdf7a"]]){ctx.fillStyle=c;ctx.beginPath();for(let i=0;i<n*2;i++){const r=(i%2?R*.55:R)*k,an=i/(n*2)*Math.PI*2;ctx.lineTo(Math.cos(an)*r,Math.sin(an)*r)}ctx.closePath();ctx.fill()}
    ctx.rotate(-(h.at%6));ctx.strokeStyle=h.water?"rgba(110,200,255,.8)":"rgba(255,90,60,.8)";ctx.lineWidth=6*(1-u);ctx.beginPath();ctx.arc(0,0,R*1.2+u*90,0,7);ctx.stroke();
    ctx.globalAlpha=1-Math.max(0,u-.6)/.4;ctx.textAlign="center";outlined(ctx,(h.txt||"").replace(/[가-힣!?\s]+/g,""),0,-R-14-u*26,"#fff",h.big?28:22,FONT_D,6);ctx.restore()}
  // the trap that did it blinks red for a moment
  const ht=hzTime();for(const h of chHits){if(!h.it||pn-h.at>900||Math.floor((pn-h.at)/110)%2)continue;const z=a.hz.find(q=>q.id===h.it),c=a.cn.find(q=>q.id===h.it),ho=a.holes.find(q=>q.id===h.it);
    let x,y,r=46;if(z){const q=hzPos(z,ht);x=z.k==="spike"?z.x+z.w/2:z.k==="laser"?z.x:q.x;y=z.k==="spike"?z.y:z.k==="laser"?z.y+60:q.y;r=z.k==="laser"?70:46}else if(c){x=c.x;y=c.y}else if(ho){x=(ho.x0+ho.x1)/2;y=ho.y+20;r=70}else continue;
    for(const[k,w]of[[SI,9],["#ff7a70",4.6]]){ctx.strokeStyle=k;ctx.lineWidth=w;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.stroke()}}}
function chVignette(){const pn=performance.now(),age=(pn-chRed)/1000;if(age>.6)return;const u=age/.6,g=ctx.createRadialGradient(W/2,H/2,H*.3,W/2,H/2,H*.85);
  g.addColorStop(0,"rgba(255,30,60,0)");g.addColorStop(1,`rgba(255,30,60,${.55*(1-u)})`);ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}
