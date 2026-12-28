"use strict";
// ---------- arenas: themed maps for the free-for-all modes (bomb, crown, dodge) ----------
// w>1280 = wide map: the camera follows you sideways.
// platform flags: ground, spring, ice, cv (conveyor px/s), mv (moving: bx,ax,sp,ph), cloud, roof (building down to the bottom)
const GND=(w,ex)=>Object.assign({x:0,y:680,w,h:40,ground:true},ex||{});
const P=(x,y,w,ex)=>Object.assign({x,y,w,h:18},ex||{});
const SPR=(x,y)=>({x,y:y??662,w:90,h:18,spring:1});
const ARENAS={
  playground:{name:"놀이터",icon:"🛝",w:1280,sky:["#3b2f7a","#7a4fb0"],top:"#ffcf3d",gnd:["#2a1f55","#5ef0c0"],
    plats:[GND(1280),SPR(170),SPR(1020),P(90,560,200),P(990,560,200),P(560,450,160),P(250,410,170),P(860,410,170),
      P(80,290,160),P(1040,290,160),P(520,300,240),P(340,180,140),P(800,180,140)]},
  clouds:{name:"구름섬",icon:"☁️",w:1280,sky:["#5aa8e6","#bfe6ff"],top:"#ffffff",pit:1,
    plats:[P(140,620,280,{cloud:1,h:26}),P(860,620,280,{cloud:1,h:26}),P(500,540,280,{cloud:1,h:26}),P(80,440,200,{cloud:1}),P(1000,440,200,{cloud:1}),
      P(420,380,160,{cloud:1}),P(700,380,160,{cloud:1}),P(230,260,180,{cloud:1}),P(870,260,180,{cloud:1}),P(540,170,200,{cloud:1}),
      P(560,660,180,{cloud:1,mv:1,bx:560,ax:420,sp:.5,ph:0})]},
  ice:{name:"얼음동굴",icon:"🧊",w:1280,sky:["#0e2240","#2b5f8a"],top:"#bfe8ff",gnd:["#2b5f8a","#dff4ff"],ice:1,
    plats:[GND(1280,{ice:1}),P(120,560,220,{ice:1}),P(940,560,220,{ice:1}),P(480,470,320,{ice:1}),P(200,370,180,{ice:1}),P(900,370,180,{ice:1}),
      P(560,280,160,{ice:1}),P(100,240,140,{ice:1}),P(1040,240,140,{ice:1}),P(420,170,120,{ice:1}),P(740,170,120,{ice:1})]},
  factory:{name:"사탕공장",icon:"🍭",w:1280,sky:["#4a1f3d","#8a3d5a"],top:"#ff8ad8",gnd:["#3a1830","#ffb3d9"],
    plats:[GND(1280,{cv:-90}),P(100,560,360,{cv:170}),P(820,560,360,{cv:-170}),P(440,440,400,{cv:-130}),P(120,320,240),P(920,320,240),
      P(580,320,120,{mv:1,bx:580,ax:190,sp:.9,ph:1}),P(540,200,200,{cv:150}),SPR(595)]},
  tree:{name:"나무집",icon:"🌳",w:1280,sky:["#16402a","#4a8a4f"],top:"#a0703f",gnd:["#2a1a10","#7be07a"],
    plats:[GND(1280),SPR(40),SPR(1150),P(120,580,200),P(960,580,200),P(380,520,200),P(700,520,200),P(180,420,220),P(880,420,220),
      P(470,360,340),P(60,300,180),P(1040,300,180),P(300,230,180),P(800,230,180),P(540,130,200)]},
  beach:{name:"해변",icon:"🏖️",w:2560,sky:["#ff9a6a","#ffd08a"],top:"#c9925a",gnd:["#d9b07a","#f5dfae"],
    plats:[GND(2560),SPR(420),SPR(1260),SPR(2080),P(200,520,200),P(600,520,160),P(640,400,90),P(1000,560,300),P(1150,400,180),
      P(1400,470,240),P(1650,360,180),P(1800,560,300),P(2200,500,200),P(2350,380,160),P(900,260,160),P(1900,260,160)]},
  city:{name:"옥상",icon:"🏙️",w:3200,sky:["#0c0a24","#3a2a6a"],top:"#7a7a9a",pit:1,
    plats:[P(0,560,520,{roof:1}),P(620,500,420,{roof:1}),P(1140,600,380,{roof:1}),P(1620,460,360,{roof:1}),P(2080,540,460,{roof:1}),P(2640,480,560,{roof:1}),
      P(200,420,160),P(780,360,160),P(1260,470,140),P(1700,320,160),P(2250,400,180),P(2850,340,180),
      P(1000,280,140,{mv:1,bx:1000,ax:520,sp:.35,ph:0}),P(2400,250,140,{mv:1,bx:2400,ax:300,sp:.5,ph:2})]},
  space:{name:"우주정거장",icon:"🚀",w:2560,sky:["#05030f","#1a1040"],top:"#9ad7ff",gnd:["#1c2240","#6ea8ff"],g:.55,
    plats:[GND(2560),P(150,520,200),P(500,400,180),P(850,280,200),P(1180,450,220),P(1500,300,180),P(1800,480,200),P(2100,340,200),
      P(2350,200,160),P(300,200,160),P(1100,160,200),P(1650,120,160),P(700,560,150,{mv:1,bx:700,ax:300,sp:.5,ph:0}),P(1950,220,150,{mv:1,bx:1950,ax:200,sp:.7,ph:1})]},
  castle:{name:"성",icon:"🏰",w:2880,sky:["#2a1a3a","#6a3a5a"],top:"#b0a090",gnd:["#2a2030","#6b8a4a"],
    plats:[GND(2880),P(100,540,200),P(100,400,200),P(100,260,200),P(400,460,400),P(600,320,160),P(900,520,180),
      P(1200,560,480),P(1260,420,360),P(1320,280,240),P(1380,150,120),P(1850,520,180),P(2100,420,250),P(2200,280,160),
      P(2580,540,200),P(2580,400,200),P(2580,260,200),SPR(840),SPR(1960)]},
};
for(const k in ARENAS)ARENAS[k].id=k;
const ARENA_ORDER=["playground","clouds","ice","factory","tree","beach","city","space","castle"];
for(const k of ["bomb","crown","dodge"])MODES[k].maps=true;

function arena(){
  if(G.ph==="free"||!MODES[G.m])return null;
  if(typeof XT!=="undefined"&&XT[G.m]&&XT[G.m].arena)return XT[G.m].arena(); // a mode with its own map
  return MODES[G.m].maps&&ARENAS[G.mp]?ARENAS[G.mp]:null;
}
function worldW(){const a=arena();return a?a.w:W}
function gravMul(){const a=arena();return a&&a.g?a.g:1}
function pickArena(v){return ARENAS[v]?v:ARENA_ORDER[Math.floor(Math.random()*ARENA_ORDER.length)]}
// somewhere safe to stand: a random non-moving platform
function spawnPoint(){
  const a=arena();if(!a)return{x:60+Math.random()*(W-180),y:680-PH};
  if(a.spawn)return a.spawn();
  const ok=a.plats.filter(p=>!p.mv&&!p.spring&&p.w>=120);const p=ok[Math.floor(Math.random()*ok.length)];
  return{x:clamp(p.x+20+Math.random()*(p.w-40-PW),0,a.w-PW),y:p.y-PH};
}

// ---------- camera ----------
let camX=0;
function updateCamX(dt){
  if(typeof xtTick==="function")xtTick(dt); // per-frame hook for the extra modes (modes.js)
  const ww=worldW();if(ww<=W){camX=0;return}
  const tx=clamp(me.x+PW/2-W/2,0,ww-W);
  camX=Math.abs(tx-camX)>W?tx:camX+(tx-camX)*Math.min(1,dt*8);
}

// ---------- drawing (backgrounds and decorations per theme) ----------
function drawArenaBg(t){
  const a=arena();if(!a)return false;
  const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,a.sky[0]);g.addColorStop(1,a.sky[1]);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  if(a.bg){a.bg(t);return true}
  const px=f=>-camX*f; // parallax offset
  const id=a.id;
  if(id==="space"||id==="city"||id==="castle"||id==="ice"){ctx.fillStyle="#fff";for(const s of bgStars){ctx.globalAlpha=.3+.4*Math.sin(t*1.5+s.p);const x=((s.x+px(.1))%W+W)%W;ctx.beginPath();ctx.arc(x,s.y*(id==="ice"?.5:1),s.r,0,7);ctx.fill()}ctx.globalAlpha=1}
  if(id==="space"){ctx.fillStyle="#e07a4f";ctx.beginPath();ctx.arc(1000+px(.05),140,70,0,7);ctx.fill();ctx.strokeStyle="rgba(255,220,180,.6)";ctx.lineWidth=6;ctx.beginPath();ctx.ellipse(1000+px(.05),140,120,24,-.3,0,7);ctx.stroke()}
  else if(id==="beach"){ctx.fillStyle="#fff3c4";ctx.beginPath();ctx.arc(900+px(.05),300,90,0,7);ctx.fill();ctx.fillStyle="#3a8ac4";ctx.fillRect(0,420,W,260);
    ctx.fillStyle="rgba(255,255,255,.5)";for(let i=0;i<14;i++){const x=((i*140+px(.3)+t*20)%(W+140)+W+140)%(W+140)-70;ctx.fillRect(x,440+(i%4)*50,60,4)}}
  else if(id==="clouds"){for(let i=0;i<7;i++){const x=((i*230+px(.2)+t*8)%(W+300)+W+300)%(W+300)-150;puff(x,120+(i%3)*90,50+(i%2)*20,"rgba(255,255,255,.35)")}}
  else if(id==="city"){for(let i=0;i<22;i++){const bx=((i*95+px(.35))%(W+200)+W+200)%(W+200)-100,bh=120+((i*53)%180);ctx.fillStyle="#1a1640";ctx.fillRect(bx,H-bh-60,80,bh+60);
    ctx.fillStyle="rgba(255,220,120,.55)";for(let wy=H-bh-50;wy<H-20;wy+=26)for(let wx=bx+10;wx<bx+70;wx+=22)if(((wx*7+wy*3+i)|0)%5<2)ctx.fillRect(wx,wy,10,12)}
    ctx.fillStyle="#fff6c0";ctx.beginPath();ctx.arc(1100+px(.03),110,40,0,7);ctx.fill()}
  else if(id==="tree"){ctx.fillStyle="rgba(10,40,20,.5)";for(let i=0;i<9;i++){const x=((i*170+px(.25))%(W+200)+W+200)%(W+200)-100;ctx.beginPath();ctx.moveTo(x-70,H);ctx.lineTo(x,160+(i%3)*60);ctx.lineTo(x+70,H);ctx.fill()}}
  else if(id==="factory"){ctx.strokeStyle="rgba(255,180,220,.18)";ctx.lineWidth=18;for(let i=0;i<6;i++){const x=i*230+60;ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke()}
    for(let i=0;i<10;i++){ctx.fillStyle=["#ff8ad8","#ffcf3d","#5ef0c0","#6ea8ff"][i%4];ctx.globalAlpha=.25;ctx.beginPath();ctx.arc((i*157+t*30)%W,60+(i%3)*40,12,0,7);ctx.fill()}ctx.globalAlpha=1}
  else if(id==="castle"){ctx.fillStyle="#f4eefc";ctx.beginPath();ctx.arc(200+px(.03),120,46,0,7);ctx.fill();ctx.fillStyle="#2a1a3a";ctx.beginPath();ctx.arc(220+px(.03),110,40,0,7);ctx.fill();
    ctx.fillStyle="rgba(20,10,30,.6)";for(let i=0;i<8;i++){const x=((i*260+px(.3))%(W+300)+W+300)%(W+300)-150;ctx.fillRect(x,380,60,300);for(let k=0;k<3;k++)ctx.fillRect(x-6+k*26,366,14,16)}}
  else if(id==="playground"){ctx.fillStyle="#ffcf3d";ctx.beginPath();ctx.arc(1120,110,50,0,7);ctx.fill();
    for(let i=0;i<16;i++){ctx.fillStyle=["#ff5a7a","#5ef0c0","#6ea8ff","#ffcf3d"][i%4];const x=i*84+20,y=40+Math.sin(i*.4)*12;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+24,y);ctx.lineTo(x+12,y+22);ctx.fill()}}
  else if(id==="ice"){ctx.fillStyle="rgba(200,240,255,.35)";for(let i=0;i<20;i++){const x=i*68+((i*37)%30);ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+18,0);ctx.lineTo(x+9,40+(i*29)%70);ctx.fill()}}
  return true;
}
function puff(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.arc(x+r*.9,y+r*.2,r*.75,0,7);ctx.arc(x-r*.9,y+r*.25,r*.7,0,7);ctx.arc(x+r*.2,y-r*.45,r*.7,0,7);ctx.fill()}
// world-space decorations behind the platforms
function drawArenaDeco(t){
  const a=arena();if(!a)return;const id=a.id;
  if(typeof xtDeco==="function")xtDeco(t);
  if(id==="beach"){for(const x of [100,880,1580,2440]){if(x<camX-200||x>camX+W+200)continue;ctx.fillStyle="#6b4a2e";ctx.fillRect(x-7,520,14,160);
      for(let k=0;k<5;k++){const an=-2.6+k*.55+Math.sin(t+x)*.05;ctx.strokeStyle="#2f8a3a";ctx.lineWidth=12;ctx.beginPath();ctx.moveTo(x,524);ctx.quadraticCurveTo(x+Math.cos(an)*50,524+Math.sin(an)*50-20,x+Math.cos(an)*90,524+Math.sin(an)*60+20);ctx.stroke()}}
    for(const x of [500,1700]){ctx.fillStyle="#fff";ctx.fillRect(x-2,580,4,100);ctx.fillStyle="#ff5a7a";ctx.beginPath();ctx.moveTo(x-70,600);ctx.quadraticCurveTo(x,540,x+70,600);ctx.fill()}}
  else if(id==="tree"){ctx.fillStyle="#5a3a20";ctx.fillRect(590,100,100,580);ctx.fillStyle="#3a2412";ctx.fillRect(600,100,10,580);ctx.fillStyle="#2f6a3a";puff(640,90,90,"#2f7a3a");puff(400,120,60,"#2a6a34");puff(880,120,60,"#2a6a34")}
  else if(id==="castle"){for(const [x,w] of [[90,220],[2570,220]]){ctx.fillStyle="#4a3a4a";ctx.fillRect(x,240,w,440);ctx.fillStyle="#3a2a3a";for(let k=0;k<6;k++)ctx.fillRect(x+k*40,222,22,20);
      ctx.fillStyle="#ff5a6e";ctx.fillRect(x+w/2-2,140,4,80);ctx.beginPath();ctx.moveTo(x+w/2+2,140);ctx.lineTo(x+w/2+50+Math.sin(t*3)*6,156);ctx.lineTo(x+w/2+2,172);ctx.fill()}
    ctx.fillStyle="#4a3a4a";ctx.fillRect(1190,150,500,530);ctx.fillStyle="#1a1020";ctx.beginPath();ctx.arc(1440,680,70,Math.PI,0);ctx.fill()}
  else if(id==="space"){ctx.strokeStyle="rgba(154,215,255,.25)";ctx.lineWidth=4;for(let x=0;x<a.w;x+=160){ctx.beginPath();ctx.moveTo(x,680);ctx.lineTo(x+80,600);ctx.lineTo(x+160,680);ctx.stroke()}}
  else if(id==="factory"){ctx.fillStyle="rgba(0,0,0,.25)";ctx.fillRect(0,0,W,24);for(let x=((t*60)%80)-80;x<W;x+=80){ctx.fillStyle="#ffcf3d";ctx.fillRect(x,6,40,12)}}
}
// themed platform looks; return true when drawn
function drawArenaPlat(p,x,y,t){
  const a=arena();if(!a)return false;
  if(a.plat){const r=a.plat(p,x,y,t);if(r!==undefined)return r}
  if(p.cloud){puff(x+p.w*.25,y+10,p.h*.8,"#000");puff(x+p.w*.75,y+10,p.h*.8,"#000");ctx.fillStyle="#000";roundRect(ctx,x-2,y-2,p.w+4,p.h+8,14);ctx.fill();
    puff(x+p.w*.25,y+8,p.h*.7,"#fff");puff(x+p.w*.75,y+8,p.h*.7,"#fff");ctx.fillStyle="#fff";roundRect(ctx,x,y,p.w,p.h+4,12);ctx.fill();ctx.fillStyle="#d6ecff";ctx.fillRect(x+10,y+p.h,p.w-20,4);return true}
  if(p.roof){ctx.fillStyle="#000";ctx.fillRect(x-3,y-3,p.w+6,H-y+6);ctx.fillStyle="#2c2850";ctx.fillRect(x,y,p.w,H-y);
    ctx.fillStyle="rgba(255,220,120,.5)";for(let wy=y+40;wy<H;wy+=40)for(let wx=x+20;wx<x+p.w-20;wx+=46)if(((wx+wy)/2|0)%3)ctx.fillRect(wx,wy,20,22);
    ctx.fillStyle="#7a7a9a";ctx.fillRect(x,y,p.w,10);ctx.fillStyle="#5a5a7a";for(let k=x+30;k<x+p.w-60;k+=160){ctx.fillRect(k,y-26,44,26)}return true}
  if(p.ground){
    ctx.fillStyle=a.gnd[0];ctx.fillRect(p.x,p.y,p.w,p.h+400);ctx.fillStyle=a.gnd[1];ctx.fillRect(p.x,p.y,p.w,6);
    if(p.cv)convey(p,p.x,p.y,t);
    if(p.ice){ctx.fillStyle="rgba(255,255,255,.5)";for(let i=p.x+40;i<p.x+p.w;i+=160)ctx.fillRect(i,p.y+10,60,3)}
    return true}
  if(p.spring||p.mv)return false; // generic drawing handles springs and movers
  const top=p.ice?"#bfe8ff":p.cv?"#ff8ad8":a.top;
  ctx.fillStyle="#000";roundRect(ctx,x,y+4,p.w,p.h,8);ctx.fill();
  ctx.fillStyle=top;roundRect(ctx,x,y,p.w,p.h,8);ctx.fill();
  if(p.ice){ctx.fillStyle="rgba(255,255,255,.75)";ctx.fillRect(x+10,y+3,p.w*.4,3);ctx.fillRect(x+p.w*.6,y+3,p.w*.2,3)}
  else if(p.cv)convey(p,x,y,t);
  else if(a.id==="tree"){ctx.fillStyle="#7a5028";for(let i=x+12;i<x+p.w-8;i+=34)ctx.fillRect(i,y+4,20,3)}
  else if(a.id==="space"){ctx.fillStyle=Math.floor(t*2)%2?"#5ef0c0":"#1c2240";for(let i=x+12;i<x+p.w;i+=40){ctx.beginPath();ctx.arc(i,y+9,3,0,7);ctx.fill()}}
  else if(a.id==="castle"){ctx.strokeStyle="rgba(0,0,0,.3)";ctx.lineWidth=2;for(let i=x+30;i<x+p.w;i+=30){ctx.beginPath();ctx.moveTo(i,y);ctx.lineTo(i,y+p.h);ctx.stroke()}}
  else{ctx.fillStyle="rgba(0,0,0,.18)";for(let i=x+14;i<x+p.w-10;i+=28)ctx.fillRect(i,y+5,12,8)}
  return true;
}
function convey(p,x,y,t){ // moving chevrons show the belt direction
  ctx.save();ctx.beginPath();ctx.rect(x,y,p.w,p.h);ctx.clip();ctx.fillStyle="rgba(0,0,0,.35)";ctx.font=`16px ${FONT_D}`;ctx.textAlign="center";
  const off=((t*p.cv)%40+40)%40;for(let i=x-40+off;i<x+p.w+40;i+=40)ctx.fillText(p.cv>0?"›":"‹",i,y+15);ctx.restore();
}
// arrows at the screen edge for players (and the crown) you can't see on wide maps
function drawOffscreen(){
  if(typeof xtOverlay==="function")xtOverlay();
  if(worldW()<=W||G.m==="tt")return;
  const marks=[];
  for(const [peer,o] of others){if(isOut(peer)||peerStale(peer))continue;const x=o.dx+PW/2;if(x<camX-10||x>camX+W+10)marks.push({x,y:o.dy,c:safeColor(o.p.c),n:clean(o.p.n)||"",b:G.m==="bomb"&&G.bomb&&G.bomb.hd===peer})}
  if(G.m==="crown"&&G.crown){const c=G.crown,hx=c.hd&&c.hd!==myPeer?(others.get(c.hd)?.dx??0)+PW/2:c.x;if(!c.hd||c.hd!==myPeer)if(hx<camX||hx>camX+W)marks.push({x:hx,y:c.hd?others.get(c.hd)?.dy??300:c.y,c:"#ffcf3d",n:"👑",k:1})}
  for(const m of marks){
    const left=m.x<camX,ax=left?18:W-18,ay=clamp(m.y-camY+20,70,H-70),d=Math.round(Math.abs((left?camX:camX+W)-m.x)/40);
    ctx.fillStyle="#000";ctx.beginPath();ctx.moveTo(ax+(left?-12:12),ay);ctx.lineTo(ax+(left?14:-14),ay-16);ctx.lineTo(ax+(left?14:-14),ay+16);ctx.fill();
    ctx.fillStyle=m.c;ctx.beginPath();ctx.moveTo(ax+(left?-7:7),ay);ctx.lineTo(ax+(left?10:-10),ay-11);ctx.lineTo(ax+(left?10:-10),ay+11);ctx.fill();
    ctx.textAlign=left?"left":"right";outlined(ctx,(m.b?"💣 ":"")+m.n+` ${d}m`,left?36:W-36,ay+6,m.k||m.b?"#ffcf3d":"#f4eefc",15,FONT_B,4);
  }
}

// ---------- room menu: map picker (pick by looking at it) ----------
function drawMapThumb(g,id,w,h){
  const a=ARENAS[id];const s=Math.min(w/a.w,h/H);g.clearRect(0,0,w,h);
  const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,a.sky[0]);gr.addColorStop(1,a.sky[1]);g.fillStyle=gr;g.fillRect(0,0,w,h);
  g.save();g.translate((w-a.w*s)/2,0);g.scale(s,s);
  for(const p of a.plats){g.fillStyle=p.ground?(a.gnd?a.gnd[1]:a.top):p.spring?"#ff9a4d":p.cloud?"#fff":p.roof?"#2c2850":p.cv?"#ff8ad8":p.ice?"#bfe8ff":p.mv?"#6ea8ff":a.top;
    g.fillRect(p.cx??p.bx??p.x,p.y,p.w,p.roof?H-p.y:p.ground?40:Math.max(p.h,22))}
  g.restore();
}
function mapPicker(){
  const wrap=el("div",{class:"maps",role:"group","aria-label":"맵"});
  const cur=G.opt.map||"rnd";
  const mk=(id,label,icon,draw,wide)=>{const c=el("canvas",{width:132,height:62});draw(c.getContext("2d"));
    return el("button",{class:"mapb"+(cur===id?" on":""),"aria-pressed":String(cur===id),disabled:!isHost&&cur!==id,title:label,onclick:()=>hostOpt("map",id)},
      c,el("span",null,icon+" "+label),wide?el("em",{text:"↔"}):null)};
  wrap.append(mk("rnd","랜덤","🎲",g=>{g.fillStyle="#30265a";g.fillRect(0,0,132,62);g.font="34px sans-serif";g.textAlign="center";g.fillText("🎲",66,44)}));
  for(const id of ARENA_ORDER){const a=ARENAS[id];wrap.append(mk(id,a.name,a.icon,g=>drawMapThumb(g,id,132,62),a.w>W))}
  return wrap;
}
