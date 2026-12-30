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
  oSky(a.sky[0],a.sky[1]);
  if(a.bg){a.bg(t);return true}
  const px=f=>-camX*f; // parallax offset
  const id=a.id;
  const wrap=(v,w)=>((v%w)+w)%w;
  if(id==="space"||id==="city"||id==="castle"||id==="ice")oStars(t,px(.1),0);
  if(id==="space")oAt(1000+px(.05),140,g=>{SF(g,SE(0,0,70),"#e8946a");SF(g,"M-66 -22C-30 -14 20 -30 62 -30C68 -18 70 -8 70 -4C30 -6 -20 10 -69 4C-70 -6 -69 -14 -66 -22Z","#f2b088");SL(g,"M-66 24C-120 44 -128 30 -76 -6M66 -24C122 -44 126 -28 74 8C30 34 -30 42 -66 24","#f6d9b0",8)});
  else if(id==="beach"){oAt(900+px(.05),300,g=>{SF(g,SE(0,0,110),"rgba(255,246,214,.4)");SF(g,SE(0,0,88),"#fff3c8")});ctx.fillStyle="#6db4e0";ctx.fillRect(0,420,W,300);ctx.fillStyle="#86c6ea";ctx.fillRect(0,420,W,34);ctx.fillStyle="#5ba2d2";ctx.fillRect(0,560,W,160);
    for(let i=0;i<14;i++)oAt(wrap(i*140+px(.3)+t*20,W+140)-70,440+(i%4)*50,g=>SL(g,"M0 0C8 -7 16 -7 24 0C32 7 40 7 48 0","rgba(255,253,248,.65)",4))}
  else if(id==="clouds")for(let i=0;i<7;i++)oCloud(wrap(i*230+px(.2)+t*8,W+300)-150,120+(i%3)*90,1+(i%2)*.4,"rgba(255,255,255,.5)");
  else if(id==="city"){oAt(1100+px(.03),110,g=>{SF(g,SE(0,0,42),"#fff2c0");SF(g,SE(-10,-8,8),"#f2dfa0");SF(g,SE(14,10,6),"#f2dfa0")});
    for(let i=0;i<22;i++){const bx=wrap(i*95+px(.35),W+200)-100,bh=120+((i*53)%180);ctx.fillStyle=i%2?"#2f2960":"#38316c";roundRect(ctx,bx,H-bh-60,82,bh+90,6);ctx.fill();if(i%3===0)ctx.fillRect(bx+20,H-bh-76,26,18);
    ctx.fillStyle="rgba(255,222,140,.6)";for(let wy=H-bh-46;wy<H-20;wy+=26)for(let wx=10;wx<70;wx+=22)if(((wx*7+wy*3+i*5)|0)%5<2)ctx.fillRect(bx+wx,wy,11,12)}}
  else if(id==="tree")for(let i=0;i<9;i++)oAt(wrap(i*170+px(.25),W+200)-100,160+(i%3)*60,g=>SF(g,"M0 0C20 60 44 84 60 110L36 108C54 170 74 200 92 240L52 236C70 330 90 420 110 620L-110 620C-90 420 -70 330 -52 236L-92 240C-74 200 -54 170 -36 108L-60 110C-44 84 -20 60 0 0Z",i%2?"#2f6a44":"#38764d"));
  else if(id==="factory"){for(let i=0;i<6;i++){const x=i*230+60;ctx.fillStyle="rgba(255,190,220,.16)";ctx.fillRect(x-10,0,20,H);ctx.fillRect(x-16,140+(i%3)*150,32,22)}
    for(let i=0;i<10;i++)oAt(wrap(i*157+t*30,W+40)-20,60+(i%3)*40,g=>{ctx.globalAlpha=.4;SF(g,"M-12 0L-22 -8L-21 8ZM12 0L22 -8L21 8Z","#ffd6e8");SF(g,SE(0,0,12),["#ffa8d0","#ffd977","#9fe0cc","#a5c4ff"][i%4])},Math.sin(t+i)*.3)}
  else if(id==="castle"){oAt(200+px(.03),120,g=>SF(g,"M14 -44C-22 -40 -44 -14 -42 10C-38 42 0 56 30 38C4 36 -14 20 -14 -4C-14 -22 -2 -38 14 -44Z","#fff2d8"));
    for(let i=0;i<8;i++)oAt(wrap(i*260+px(.3),W+300)-150,360+(i%2)*40,g=>SF(g,"M-8 0L8 0L8 12L22 12L22 0L38 0L38 12L52 12L52 0L68 0L68 30L60 40L60 400L0 400L0 40L-8 30Z",i%2?"#4a2f50":"#402a48"))}
  else if(id==="playground"){oAt(1120,110,g=>{SF(g,SE(0,0,62),"rgba(255,220,130,.3)");SF(g,SE(0,0,46),"#ffdc82")});
    ctx.strokeStyle="rgba(255,246,230,.5)";ctx.lineWidth=3;ctx.beginPath();for(let x=0;x<=W;x+=20)ctx.lineTo(x,40+Math.sin((x-32)/84*.4)*12);ctx.stroke();
    for(let i=0;i<16;i++)oAt(i*84+20,40+Math.sin(i*.4)*12,g=>SF(g,"M0 0L26 0L13 24Z",["#ff8fa3","#9fe0cc","#a5c4ff","#ffd977"][i%4]))}
  else if(id==="ice")for(let i=0;i<20;i++)oAt(i*68+((i*37)%30),-2,g=>SF(g,["M0 0L22 0L11 46Z","M0 0L22 0L11 74Z","M0 0L22 0L11 104Z"][i%3],"rgba(200,236,255,.32)"));
  return true;
}
function oCloud(x,y,k,c){oAt(x,y,g=>SF(g,"M-62 22C-84 20 -84 -8 -58 -10C-54 -36 -18 -44 -4 -26C14 -42 46 -32 46 -8C72 -10 80 20 58 22Z",c),0,k)}
function puff(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.arc(x+r*.9,y+r*.2,r*.75,0,7);ctx.arc(x-r*.9,y+r*.25,r*.7,0,7);ctx.arc(x+r*.2,y-r*.45,r*.7,0,7);ctx.fill()}
// world-space decorations behind the platforms
function drawArenaDeco(t){
  const a=arena();if(!a)return;const id=a.id;
  if(typeof xtDeco==="function")xtDeco(t);
  if(id==="beach"){for(const x of [100,880,1580,2440]){if(x<camX-200||x>camX+W+200)continue;
      oAt(x,680,g=>{SP(g,"M-9 0C-8 -60 -4 -110 -6 -160L7 -160C6 -110 9 -60 10 0Z","#b98a5e",3);SL(g,"M-6 -30C0 -26 4 -26 8 -30M-5 -66C0 -62 3 -62 7 -66M-4 -102C0 -98 3 -98 6 -102","#8a6248",2.4)});
      for(let k=0;k<5;k++)oAt(x,522,g=>{SP(g,"M0 -4C24 -34 62 -34 92 -4C78 -6 74 -10 66 -8C62 -2 54 -10 46 -8C40 -2 34 -8 28 -6C18 -2 8 4 0 4Z",k%2?"#86c47c":"#74b56c",2.8)},[-2.75,-2.1,-1.45,-.75,-.2][k]+Math.sin(t+x+k)*.04+(k<2?0:0),1,k<2?-1:1);
      oAt(x,526,g=>{SP(g,SE(-7,4,6.5),"#94623c",2.4);SP(g,SE(6,6,6.5),"#a87048",2.4)})}
    for(const x of [500,1700])oAt(x,680,g=>{SP(g,"M-3 0L-3 -104L3 -104L3 0Z","#fff6e6",2.4);SP(g,"M-72 -78C-60 -126 -26 -142 0 -142C26 -142 60 -126 72 -78C60 -88 48 -88 36 -80C26 -88 10 -88 0 -80C-10 -88 -26 -88 -36 -80C-48 -88 -60 -88 -72 -78Z","#ff8f88",3);SF(g,"M-36 -83C-34 -112 -18 -132 -2 -140C-8 -120 -4 -100 -2 -83C-12 -88 -26 -88 -36 -83ZM36 -83C34 -112 18 -132 2 -140C8 -120 4 -100 2 -83C12 -88 26 -88 36 -83Z","#fff6e6")})}
  else if(id==="tree"){oAt(640,0,g=>{SF(g,"M-52 690C-46 520 -40 300 -50 96L50 96C42 300 46 520 54 690Z","#7a5638");SF(g,"M-52 690C-46 520 -40 300 -50 96L-34 96C-26 300 -30 520 -36 690Z","#664630");SL(g,"M4 220C10 260 6 300 10 340M-14 420C-8 460 -14 500 -10 540M22 480C26 520 22 560 28 600","#664630",5)});for(const[x,y,k]of[[400,120,1.25],[880,120,1.25],[640,86,1.9]]){oCloud(x,y+12,k,"#35714a");oCloud(x,y,k*.94,"#44885a")}}
  else if(id==="castle"){for(const [x,w] of [[90,220],[2570,220]])if(x<camX+W+260&&x+w>camX-260){oAt(x,222,g=>{SF(g,"M0 0L24 0L24 18L50 18L50 0L74 0L74 18L98 18L98 0L122 0L122 18L146 18L146 0L170 0L170 18L196 18L196 0L220 0L220 460L0 460Z","#6a5668");SF(g,"M90 120C90 92 130 92 130 120L130 170L90 170ZM40 240L66 240L66 252L40 252ZM150 300L180 300L180 312L150 312ZM30 380L60 380L60 392L30 392Z","#55435a")});oFlag(x+w/2,222,84,48,"#ff8073",t,30)}
    if(1190<camX+W&&1690>camX)oAt(1190,150,g=>{SF(g,"M0 0L500 0L500 530L0 530Z","#6a5668");SF(g,"M180 530L180 440C182 350 318 350 320 440L320 530Z","#3a2c40");SF(g,"M60 90L100 90L100 104L60 104ZM380 160L424 160L424 174L380 174ZM90 300L130 300L130 314L90 314ZM400 380L440 380L440 394L400 394Z","#55435a")})}
  else if(id==="space"){ctx.strokeStyle="rgba(170,210,255,.28)";ctx.lineWidth=5;ctx.lineJoin="round";ctx.beginPath();for(let x=0;x<a.w;x+=160){ctx.moveTo(x,680);ctx.lineTo(x+80,600);ctx.lineTo(x+160,680)}ctx.stroke()}
  else if(id==="factory"){ctx.fillStyle="#4a2c40";ctx.fillRect(0,0,W,24);ctx.fillStyle="#ffd977";for(let x=((t*60)%80)-80;x<W;x+=80){roundRect(ctx,x,7,40,10,5);ctx.fill()}}
}
// themed platform looks; return true when drawn
function drawArenaPlat(p,x,y,t){
  const a=arena();if(!a)return false;
  if(a.plat){const r=a.plat(p,x,y,t);if(r!==undefined)return r}
  if(p.cloud){const w=Math.round(p.w),h=p.h+4;oAt(x,y,g=>{const d=`M8 1L${w-8} 1C${w+5} 0 ${w+6} ${h*.7} ${w-6} ${h*.8}C${w-8} ${h+12} ${w*.68} ${h+14} ${w*.62} ${h+4}C${w*.56} ${h+13} ${w*.42} ${h+13} ${w*.38} ${h+4}C${w*.32} ${h+14} 10 ${h+12} 6 ${h*.8}C-6 ${h*.7} -5 0 8 1Z`;SP(g,d,"#fffdf8",3);SL(g,`M14 ${h}C${w*.12} ${h+6} ${w*.22} ${h+5} ${w*.28} ${h}M${w*.7} ${h}C${w*.78} ${h+5} ${w*.88} ${h+5} ${w-14} ${h}`,"#c8dff2",4)});return true}
  if(p.roof){ctx.fillStyle=SI;ctx.fillRect(x-3,y-2,p.w+6,H-y+6);ctx.fillStyle="#463f78";ctx.fillRect(x,y,p.w,H-y);
    ctx.fillStyle="rgba(255,222,140,.65)";for(let wy=y+40;wy<H;wy+=40)for(let wx=x+20;wx<x+p.w-20;wx+=46)if((((wx-x)+wy)/2|0)%3)ctx.fillRect(wx,wy,20,22);
    for(let k=30;k<p.w-60;k+=160)oBox(x+k,y-26,44,27,"#8f8aac",4,2.8);ctx.fillStyle="#b4afd0";ctx.fillRect(x,y,p.w,12);ctx.fillStyle=SI;ctx.fillRect(x-3,y-2,p.w+6,3);ctx.fillRect(x,y+12,p.w,2.5);return true}
  if(p.ground){
    oGround(p.x,p.y,p.w,oSoft(a.gnd[0],.08),oSoft(a.gnd[1],.16));
    if(p.cv)convey(p,p.x,p.y,t);
    if(p.ice){ctx.fillStyle="rgba(255,255,255,.6)";for(let i=p.x+40;i<p.x+p.w;i+=160){roundRect(ctx,i,p.y+16,60,4,2);ctx.fill()}}
    return true}
  if(p.spring||p.mv)return false; // generic drawing handles springs and movers
  const top=p.ice?"#cfeaff":p.cv?"#ffa8c8":oSoft(a.top);
  oPlat(x,y,p.w,p.h,top);
  if(p.ice){ctx.fillStyle="#fffdf8";roundRect(ctx,x+p.w*.62,y+5,p.w*.18,3,1.5);ctx.fill()}
  else if(p.cv)convey(p,x,y,t);
  else if(a.id==="tree"){ctx.fillStyle=oDark(top);for(let i=x+14;i<x+p.w-24;i+=38){roundRect(ctx,i,y+9,22,3,1.5);ctx.fill()}}
  else if(a.id==="space"){ctx.fillStyle=Math.floor(t*2)%2?"#86dcc4":"#4a5a80";for(let i=x+14;i<x+p.w-8;i+=40){ctx.beginPath();ctx.arc(i,y+11,3.2,0,7);ctx.fill()}}
  else if(a.id==="castle"){ctx.strokeStyle=oDark(top,.35);ctx.lineWidth=2.4;ctx.beginPath();for(let i=x+30;i<x+p.w-6;i+=30){ctx.moveTo(i,y+4);ctx.lineTo(i,y+p.h)}ctx.stroke()}
  else{ctx.fillStyle=oDark(top,.16);for(let i=x+16;i<x+p.w-14;i+=28){roundRect(ctx,i,y+8,11,4.5,2.2);ctx.fill()}}
  return true;
}
function convey(p,x,y,t){ // moving chevrons show the belt direction
  ctx.save();ctx.beginPath();ctx.rect(x+3,y,p.w-6,p.h);ctx.clip();ctx.strokeStyle="rgba(74,40,60,.5)";ctx.lineWidth=3.4;ctx.lineCap=ctx.lineJoin="round";ctx.beginPath();const m=y+p.h/2+1,d=p.cv>0?4:-4;
  const off=((t*p.cv)%40+40)%40;for(let i=x-40+off;i<x+p.w+40;i+=40){ctx.moveTo(i-d,m-5);ctx.lineTo(i+d*.6,m);ctx.lineTo(i-d,m+5)}ctx.stroke();ctx.restore();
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
    oAt(ax,ay,g=>SP(g,"M-10 0L9 -12L9 12Z",m.c,3),0,left?1:-1,1);
    ctx.textAlign=left?"left":"right";outlined(ctx,(m.b?"💣 ":"")+m.n+` ${d}m`,left?36:W-36,ay+6,m.k||m.b?"#ffcf3d":"#f4eefc",15,FONT_B,4);
  }
}

// ---------- room menu: map picker (pick by looking at it) ----------
function drawMapThumb(g,id,w,h){
  const a=ARENAS[id];const s=Math.min(w/a.w,h/H);g.clearRect(0,0,w,h);
  for(let i=0;i<4;i++){g.fillStyle=sMix(a.sky[0],a.sky[1],i/3);g.fillRect(0,h*i/4,w,h/4+1)}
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
