"use strict";
// ---------- extra party modes: tag, gem rush, side-scrolling obstacle race, falling tiles, OX quiz ----------
// Each mode is a MODES entry plus hooks in XT[id]:
//   start()  host, once when the round begins (put the mode's state into G)
//   host()   host, every frame while playing        on(topic,from,data)  host, a player's request
//   round()  everyone, once per round (place me)   tick(dt,now)  everyone, every frame while playing
//   deco(t)  world-space drawing                    overlay()  screen-space HUD
//   arena()  a custom map (otherwise the shared arena maps are used when the mode has maps:true)
const XT={},XKEYS=["tg","gm","rc","hx","ox"],XTOPICS=["tag","gem","gdrop","tile","rfin"];
const XOPT={tt:90,gt:90,rl:1};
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
    xtRound=G.r;xtL={};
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

// ================= 🏃 술래잡기 =================
addMode("tag",{name:"술래잡기",icon:"🏃",desc:"술래 시간이 짧은 사람이 승리",min:2,maps:true,
  opts:[{k:"tt",label:"시간",vals:[60,90,120],fmt:v=>v+"초"}],keys:["🏃 도망쳐! 술래면 ",{k:"right"}," 몸으로 터치"]},{key:"tg",
  start(){G.tg={it:null,cd:0,sc:{},end:G.st+(G.opt.tt||90)*1000};xtL.acc={}},
  host(){const t=G.tg;if(!t)return;const now=Date.now();if(now<G.st)return;const ps=allPeers();
    if(!t.it||!ps.includes(t.it)){t.it=ps[Math.floor(Math.random()*ps.length)];t.cd=now+1500;t.ev={to:t.it,at:now};pushPresence(true)}
    const acc=xtL.acc||(xtL.acc={});acc[t.it]=(acc[t.it]||t.sc[t.it]||0)+lastDt*1000;t.sc[t.it]=Math.round(acc[t.it]);
    if(now>=t.end){const ids=[...new Set([...ps,...Object.keys(t.sc)])].filter(p=>ps.includes(p)).sort((a,b)=>(t.sc[a]||0)-(t.sc[b]||0));
      hostEnd(ids.map(p=>({n:peerName(p),v:"술래 "+((t.sc[p]||0)/1000).toFixed(1)+"초"})),`🏃 ${peerName(ids[0])} 승리!`)}},
  on(topic,from,d){if(topic!=="tag")return;const t=G.tg,now=Date.now();if(!t||t.it!==from||now<t.cd||now<G.st)return;
    const to=String(d.to||"");if(to===from||!allPeers().includes(to))return;t.it=to;t.cd=now+1500;t.ev={by:from,to,at:now}},
  round(){placeMe(spawnPoint())},
  tick(dt,now){const t=G.tg;if(!t||!playing())return;
    if(t.ev&&t.ev.at!==xtL.ev){xtL.ev=t.ev.at;toast(t.ev.to===myPeer?"🏃 네가 술래! 터치해서 넘겨":`🏃 ${peerName(t.ev.to)} 술래!`);if(typeof sfx==="function")sfx("tag")}
    if(t.it===myPeer&&Date.now()>=t.cd&&now-xtReq>250)for(const [p] of others)if(touching(p)){xtReq=now;toHost("tag",{to:p});break}},
  overlay(){const t=G.tg;if(!t)return;timerText(t.end);board(t.sc,v=>(v/1000).toFixed(1)+"초",70);
    const p=t.it&&posOf(t.it);if(p){const x=p.x+PW/2-camX,y=p.y-camY-58,b=Math.sin(Date.now()/120)*4;
      ctx.fillStyle="#ff3b5c";ctx.beginPath();ctx.moveTo(x-12,y-14+b);ctx.lineTo(x+12,y-14+b);ctx.lineTo(x,y+2+b);ctx.fill();
      ctx.textAlign="center";outlined(ctx,"술래",x,y-20+b,"#ff3b5c",20,FONT_D,5)}
    const cool=Date.now()<t.cd;
    if(t.it===myPeer)hint(cool?"🏃 잠깐! 곧 터치 가능":"🏃 아무나 몸으로 터치해서 넘겨!","#ff5a6e");
    else if(t.it)hint(`🏃 ${peerName(t.it)}한테서 도망쳐!`)}
});

// ================= 💎 보석 쟁탈전 =================
addMode("gems",{name:"보석 쟁탈전",icon:"💎",desc:"보석 많이 모으기, 맞으면 쏟아져",min:1,maps:true,
  opts:[{k:"gt",label:"시간",vals:[60,90,120],fmt:v=>v+"초"}],keys:["💎 줍기 · ",{m:"L"}," 밀쳐서 쏟게 하기"]},{key:"gm",
  start(){G.gm={g:[],n:1,sc:{},nx:G.st,end:G.st+(G.opt.gt||90)*1000}},
  host(){const s=G.gm;if(!s)return;const now=Date.now();if(now<G.st)return;
    if(now>=s.nx&&s.g.length<14){const sp=spawnPoint();s.g.push({i:s.n++,x:Math.round(sp.x+PW/2),y:Math.round(sp.y+PH-34),v:Math.random()<.15?3:1});s.nx=now+900;pushPresence(true)}
    if(now>=s.end){const ps=allPeers(),ids=[...new Set([...ps,...Object.keys(s.sc)])].filter(p=>ps.includes(p)).sort((a,b)=>(s.sc[b]||0)-(s.sc[a]||0));
      hostEnd(ids.map(p=>({n:peerName(p),v:"💎 "+(s.sc[p]||0)})),`💎 ${peerName(ids[0])} 승리!`)}},
  on(topic,from,d){const s=G.gm;if(!s)return;
    if(topic==="gem"){const k=s.g.findIndex(g=>g.i===d.i);if(k<0)return;s.sc[from]=(s.sc[from]||0)+s.g[k].v;s.g.splice(k,1)}
    else if(topic==="gdrop"){const have=s.sc[from]||0,lose=Math.min(have,6,Math.max(1,Math.ceil(have/3)));if(lose<=0)return;s.sc[from]=have-lose;
      const x=clamp(+d.x||0,30,worldW()-30),y=clamp(+d.y||300,40,640);
      for(let k=0;k<lose&&s.g.length<30;k++)s.g.push({i:s.n++,x:Math.round(clamp(x+(k-(lose-1)/2)*42,20,worldW()-20)),y:Math.round(y-20-(k%2)*26),v:1,dr:Date.now()+700})}},
  round(){placeMe(spawnPoint())},
  tick(dt,now){const s=G.gm;if(!s||!playing())return;
    const hit=me.s==="tumble"||me.s==="squash"||me.s==="held";
    if(hit&&!xtL.hit&&(s.sc[myPeer]||0)>0){toHost("gdrop",{x:Math.round(me.x+PW/2),y:Math.round(me.y)});if(typeof sfx==="function")sfx("lose")}
    xtL.hit=hit;if(hit)return;
    const asked=xtL.asked||(xtL.asked={}),cx=me.x+PW/2,cy=me.y+PH/2;
    for(const g of s.g){if(g.dr&&Date.now()<g.dr)continue;if(Math.abs(g.x-cx)<PW/2+16&&Math.abs(g.y-cy)<PH/2+18&&!(asked[g.i]>now-600)){asked[g.i]=now;toHost("gem",{i:g.i});if(typeof sfx==="function")sfx(g.v>1?"power":"gem")}}},
  deco(t){const s=G.gm;if(!s)return;for(const g of s.g){const y=g.y+Math.sin(t*3+g.i)*5,r=g.v>1?17:12;drawGem(g.x,y,r,g.v>1?"#ff8ad8":"#5ef0c0",t+g.i)}},
  overlay(){const s=G.gm;if(!s)return;timerText(s.end);board(s.sc,v=>"💎 "+v,70)}
});
function drawGem(x,y,r,c,t){
  ctx.fillStyle="#000";ctx.beginPath();ctx.moveTo(x,y-r-3);ctx.lineTo(x+r+3,y-r*.2);ctx.lineTo(x,y+r+4);ctx.lineTo(x-r-3,y-r*.2);ctx.closePath();ctx.fill();
  ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x,y-r);ctx.lineTo(x+r,y-r*.2);ctx.lineTo(x,y+r);ctx.lineTo(x-r,y-r*.2);ctx.closePath();ctx.fill();
  ctx.fillStyle="rgba(255,255,255,.6)";ctx.beginPath();ctx.moveTo(x,y-r);ctx.lineTo(x+r*.5,y-r*.2);ctx.lineTo(x,y-r*.2);ctx.closePath();ctx.fill();
  if(Math.sin(t*4)>.7){ctx.fillStyle="#fff";ctx.fillRect(x+r*.4,y-r-6,3,9);ctx.fillRect(x+r*.4-3,y-r-3,9,3)}
}

// ================= 🏎️ 장애물 레이스 (side-scrolling course) =================
let courseCache={k:"",a:null};
function genCourse(seed,L){
  const R=rng(seed||7),P=[],cps=[0];let x=0,nextCp=1400;
  const ground=(w,ex)=>{P.push(Object.assign({x:Math.round(x),y:680,w:Math.round(w),h:40,ground:true},ex||{}));x+=w};
  ground(700);
  const segs=["gap","steps","spring","mover","ice","conv","high","crumble","gap","steps"];
  while(x<L-700){
    const s=segs[Math.floor(R()*segs.length)];
    if(s==="gap"){x+=110+R()*120;ground(260+R()*260)}
    else if(s==="steps"){x+=60;for(let i=0;i<3;i++)P.push({x:Math.round(x+i*170),y:560-i*105,w:140,h:18});x+=3*170+90;ground(260)}
    else if(s==="spring"){P.push({x:Math.round(x),y:680,w:90,h:18,spring:1});x+=90+330+R()*80;ground(300)}
    else if(s==="mover"){const bx=x+140;P.push({x:Math.round(bx),y:600,w:150,h:18,mv:1,bx:Math.round(bx),ax:110,sp:.7+R()*.5,ph:R()*6});x+=430;ground(260)}
    else if(s==="ice"){ground(480+R()*200,{ice:1})}
    else if(s==="conv"){ground(380+R()*160,{cv:-150})}
    else if(s==="high"){x+=40;P.push({x:Math.round(x),y:580,w:150,h:18});P.push({x:Math.round(x+210),y:470,w:150,h:18});P.push({x:Math.round(x+420),y:580,w:150,h:18});x+=640;ground(260)}
    else if(s==="crumble"){x+=30;for(let i=0;i<4;i++)P.push({x:Math.round(x+i*120),y:650,w:105,h:18,crumble:1});x+=4*120+30;ground(260)}
    if(x>=nextCp){const g=P[P.length-1];if(g.ground){g.cpf=1;cps.push(g.x+20)}nextCp+=1400}
  }
  const fin=x+120;ground(900);
  return{id:"course",w:Math.round(x),sky:["#5cb6ff","#d9f2ff"],top:"#ffcf3d",gnd:["#6b4a2e","#7be07a"],pit:1,plats:P,cps,fin,
    spawn(){const c=xtL.cp||0;return{x:c+20+Math.random()*60,y:680-PH}},
    bg(t){ // rolling hills + clouds with parallax
      for(const [f,c,h,a] of [[.15,"#a8dcff",230,.004],[.35,"#7cc86a",150,.006]]){ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(0,H);
        for(let sx=0;sx<=W;sx+=20)ctx.lineTo(sx,H-120-h*.5-Math.sin((sx+camX*f)*a)*h*.4);ctx.lineTo(W,H);ctx.fill()}
      for(let i=0;i<6;i++){const cx=((i*300-camX*.1+t*10)%(W+300)+W+300)%(W+300)-150;puff(cx,90+(i%3)*50,34,"rgba(255,255,255,.8)")}}};
}
addMode("race2",{name:"장애물 레이스",icon:"🏎️",desc:"오른쪽 끝 깃발까지 먼저",min:1,
  opts:[{k:"rl",label:"코스 길이",vals:[0,1,2],fmt:v=>["짧게","보통","길게"][v]}],keys:[{k:"right"},{k:"jump"}," 달려! 구덩이 조심"]},{key:"rc",
  arena(){const k=G.sd+":"+(G.opt.rl|0);if(courseCache.k!==k)courseCache={k,a:genCourse(G.sd,[4500,6500,8500][G.opt.rl|0]||6500)};return courseCache.a},
  start(){G.rc={fin:[]}},
  host(){const r=G.rc;if(!r)return;const now=Date.now(),n=allPeers().length,first=r.fin.length?G.st+r.fin[0][1]:0;
    if(r.fin.length>=n||(first&&now-first>30000)||now-G.st>300000){const done=new Set(r.fin.map(f=>f[2]));
      const res=r.fin.map(f=>({n:f[0],v:fmtMs(f[1])}));for(const p of allPeers())if(!done.has(p))res.push({n:peerName(p),v:"완주 실패"});
      hostEnd(res,r.fin.length?`🏎️ 1등 ${clean(r.fin[0][0])}!`:"🏎️ 시간 종료")}},
  on(topic,from,d){const r=G.rc;if(topic!=="rfin"||!r||r.fin.some(f=>f[2]===from))return;r.fin.push([peerName(from),Math.max(0,Math.round(+d.ms||0)),from])},
  round(){const a=arena();if(a)for(const p of a.plats){p.cr=0;p.broken=false}xtL.cp=0;placeMe({x:20+Math.random()*300,y:680-PH})},
  tick(dt,now){const a=arena();if(!a||!playing())return;
    for(const c of a.cps)if(me.x>c&&c>(xtL.cp||0)&&me.onGround){xtL.cp=c;popup(me.x+PW/2,me.y-20,"체크포인트!","#5ef0c0")}
    if(!xtL.fin&&me.x+PW/2>=a.fin){xtL.fin=1;toHost("rfin",{ms:Date.now()-G.st});popup(me.x+PW/2,me.y-20,"도착!","#5ef0c0");confetti(me.x+PW/2,me.y)}},
  deco(t){const a=arena();if(!a)return;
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
    if(r&&r.fin.length){let yy=74;r.fin.slice(0,6).forEach((f,i)=>{outlined(ctx,`${i+1}등 ${clean(f[0])} ${fmtMs(f[1])}`,16,yy,i===0?"#ffcf3d":"#f4eefc",16,FONT_B,4);yy+=22})}}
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
addMode("hex",{name:"사라지는 발판",icon:"🟨",desc:"밟은 발판은 무너져, 끝까지 버티기",min:1,elim:true,opts:[],
  keys:["🟨 밟으면 무너져! 계속 ",{k:"jump"}," 움직여"]},{key:"hx",
  arena(){return hexArena},
  start(){G.hx={b:{}}},
  host(){const now=Date.now();if(now<G.st)return;const alive=allPeers().filter(p=>!G.out.includes(p));
    if(G.n0>=2?alive.length<=1:alive.length===0)elimOver(alive,"🟨");else if(now-G.st>240000)elimOver(alive,"🟨")},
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
    for(const [x,c] of [[0,"#ff5a6e"],[W-14,"#4fa3ff"]]){ctx.globalAlpha=.35+.25*Math.sin(t*5);ctx.fillStyle=c;ctx.fillRect(x,150,14,530);ctx.globalAlpha=1}}}; // edge portals: walk off one side, come out the other
const OX_ASK=9000,OX_SHOW=3500,OX_N=15;
function oxSide(p){const q=posOf(p);return q?q.x+PW/2<W/2:true} // true = O side
addMode("ox",{name:"OX 퀴즈",icon:"⭕",desc:"정답 쪽에 서 있기, 던져서 방해 가능",min:1,elim:true,opts:[],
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
      else if(o.wr.includes(myPeer))outlined(ctx,"땡! 👻",W/2,250,"#ff5a6e",26,FONT_B,5)}
    const alive=allPeers().filter(p=>!isOut(p)).length;ctx.textAlign="left";outlined(ctx,`생존 ${alive}명`,16,150,"#f4eefc",20);
    if(isOut(myPeer))hint("👻 구경 중","#a99cc8")}
});
