"use strict";
// ---------- rendering ----------
const cv=document.getElementById("cv");let ctx=cv.getContext("2d");
// HUDR: game units the top-right HUD steps left so the ☰ button has the corner (uikit.js sets it; 0 when the button sits beside the picture)
let HUDR=0;
// paint a still thing once and stamp the picture after that. fn draws around 0,0 with the global ctx; box=[x,y,w,h] must hold all of it.
// Everything that changes the look goes into key.
const _ospr=new Map();
function oSpr(key,x,y,box,fn){const m=ctx.getTransform(),q=clamp(Math.ceil(Math.hypot(m.a,m.b)*4)/4,.5,4);key+="|"+q;let k=_ospr.get(key);
  if(k){_ospr.delete(key);_ospr.set(key,k)}
  else{k=document.createElement("canvas");k.width=Math.ceil(box[2]*q);k.height=Math.ceil(box[3]*q);const h=k.getContext("2d"),keep=ctx;h.scale(q,q);h.translate(-box[0],-box[1]);ctx=h;try{fn(h)}finally{ctx=keep}_ospr.set(key,k);if(_ospr.size>220)_ospr.delete(_ospr.keys().next().value)}
  ctx.drawImage(k,x+box[0],y+box[1],k.width/q,k.height/q)}
const bgStars=Array.from({length:90},()=>({x:Math.random()*W,y:Math.random()*H,r:Math.random()*1.8+.4,p:Math.random()*6}));
let camY=0;
function roundRect(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
const FONT_D="Jua, sans-serif",FONT_B="Jua, sans-serif";
function outlined(g,text,x,y,fill,size,font,lw){g.font=`${size}px ${font||FONT_D}`;g.lineWidth=lw||Math.max(3,size/6);g.strokeStyle="#000";g.lineJoin="round";g.strokeText(text,x,y);g.fillStyle=fill;g.fillText(text,x,y)}

// ---- 물건 그림 (softart.js 도구: 굵은 잉크 선 + 납작한 색). 좌표가 매 프레임 바뀌는 건 oAt으로 옮기고 패스는 그대로 둔다 ----
const oSoft=(c,k)=>/^#[0-9a-f]{6}$/i.test(c)?sMix(c,"#fff3e4",k===undefined?.2:k):c,oDark=(c,k)=>sMix(c,"#4a3440",k||.24);
function oAt(x,y,fn,rot,sx,sy){ctx.save();ctx.translate(x,y);if(rot)ctx.rotate(rot);if(sx!==undefined)ctx.scale(sx,sy===undefined?sx:sy);fn(ctx);ctx.restore()}
// sky: a few flat bands instead of a gradient
function oSky(a,b,n){n=n||40;const h=H/n;for(let i=0;i<n;i++){ctx.fillStyle=sMix(a,b,i/(n-1));ctx.fillRect(0,Math.floor(i*h),W,Math.ceil(h)+1)}}
function oStars(t,xo,ky){for(const s of bgStars){ctx.globalAlpha=.3+.3*Math.sin(t*1.5+s.p);ctx.fillStyle="#fff6e6";const y=((s.y-(ky||0))%H+H)%H,x=((s.x+(xo||0))%W+W)%W;ctx.beginPath();ctx.arc(x,y,s.r,0,7);ctx.fill()}ctx.globalAlpha=1}
const oBoxD=(w,h,r)=>{r=Math.min(r,w/2,h/2);return`M${r} 0L${w-r} 0C${w} 0 ${w} 0 ${w} ${r}L${w} ${h-r}C${w} ${h} ${w} ${h} ${w-r} ${h}L${r} ${h}C0 ${h} 0 ${h} 0 ${h-r}L0 ${r}C0 0 0 0 ${r} 0Z`};
function oBox(x,y,w,h,c,r,lw){w=Math.round(w);h=Math.round(h);oAt(x,y,g=>SP(g,oBoxD(w,h,r===undefined?6:r),c,lw||3))}
// platform: flat colour, darker underside, thin light on top. The top edge is the real standing line
function oPlat(x,y,w,h,c,r){w=Math.round(w);h=Math.round(h);r=r===undefined?8:r;ctx.fillStyle=SI;roundRect(ctx,x-1.5,y,w+3,h+5,r+1);ctx.fill();ctx.fillStyle=oDark(c);roundRect(ctx,x+1.5,y+3,w-3,h-1,r-1);ctx.fill();ctx.fillStyle=c;roundRect(ctx,x+1.5,y+2,w-3,h-6,r-1);ctx.fill();
  oAt(x,y,g=>SL(g,oBoxD(w,h+3,r),SI,3));ctx.fillStyle="rgba(255,255,255,.45)";roundRect(ctx,x+9,y+4,Math.max(8,w*.3),2.6,1.3);ctx.fill()}
function oGround(x,y,w,base,top){ctx.fillStyle=base;ctx.fillRect(x,y,w,H*2);ctx.fillStyle=top;ctx.fillRect(x,y,w,9);ctx.fillStyle=oDark(top,.3);ctx.fillRect(x,y+9,w,3);ctx.fillStyle=SI;ctx.fillRect(x,y-1.5,w,3)}
// waving pennant; (x,y) = pole foot
function oFlag(x,y,h,w,c,t,fh){fh=fh||24;oAt(x,y,g=>SP(g,`M-3 0L-3 ${-h}L3 ${-h}L3 0Z`,"#fff6e6",2.6));oAt(x+3,y-h+2,g=>SP(g,`M0 0L${w} ${fh/2}L0 ${fh}Z`,c,2.8),0,1+Math.sin(t*4)*.07,1)}
function oChecker(x,y,cols,rows,z){ctx.fillStyle=SI;ctx.fillRect(x-3,y-3,cols*z+6,rows*z+6);for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){ctx.fillStyle=(r+c)%2?"#fffdf8":"#4a4657";ctx.fillRect(x+c*z,y+r*z,z,z)}}
const oGearD=(r0,r1,n)=>{let d="";for(let i=0;i<n*2;i++){const r=i%2?r1:r0,a=i/n*Math.PI;d+=(i?"L":"M")+(Math.cos(a)*r).toFixed(1)+" "+(Math.sin(a)*r).toFixed(1)}return d+"Z"};
function oSaw(x,y,r,t){oAt(x,y,g=>{SP(g,oGearD(r-8,r,10),"#d3d8e4",3);SF(g,SE(0,0,Math.round(r*.55)),"#b4bccd");SP(g,SE(0,0,6.5),"#ff8073",2.6)},t*12)}
function oRail(h){ctx.lineCap="round";for(const[c,w]of[["rgba(35,34,45,.5)",8],["rgba(255,246,230,.35)",3]]){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();if(h.ay){ctx.moveTo(h.x,h.y-h.ay);ctx.lineTo(h.x,h.y+h.ay)}else{ctx.moveTo(h.x-h.ax,h.y);ctx.lineTo(h.x+h.ax,h.y)}ctx.stroke()}ctx.lineCap="butt"}
function oSpikes(h,z){z=z||18;for(let sx=h.x;sx<h.x+h.w-4;sx+=z)oAt(sx,h.y,g=>{SP(g,`M1 ${h.h}L${z/2} -1L${z-1} ${h.h}Z`,"#dfe3ee",2.7);SF(g,`M${z/2} 3L${z-4} ${h.h-1.5}L${z/2+1} ${h.h-1.5}Z`,"#b4bccd")})}
function oRod(x0,y0,x1,y1){ctx.lineCap="round";for(const[c,w]of[[SI,10],["#c98d55",4.6]]){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke()}ctx.lineCap="butt"}
function oLaser(x,y,on,warn,len,t){oAt(x,y,g=>{SP(g,oBoxD(32,24,6),"#6b6880",3)});oAt(x+16,y+22,g=>SP(g,"M-7 0L7 0L5 6L-5 6Z",on?"#ff6f6f":warn?"#ffd35c":"#4a4657",2.4));
  if(on){ctx.fillStyle="rgba(255,90,100,.28)";ctx.fillRect(x+4,y+28,24,len);ctx.fillStyle="#ff6f6f";ctx.fillRect(x+11,y+28,10,len);ctx.fillStyle="#fff6e6";ctx.fillRect(x+14,y+28,4,len)}
  else if(warn&&Math.floor(t*16)%2){ctx.fillStyle="rgba(255,100,110,.75)";ctx.fillRect(x+15,y+28,2,len)}}
// liquid surface: flat body, a lighter crest band, ink-free. y = surface at rest
function oWave(y,amp,k,sp,t,c,crest,deep,x0,w){x0=x0||0;w=w||W;const top=(o,col)=>{ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(x0,Math.max(y+400,H+40));for(let x=0;x<=w;x+=20)ctx.lineTo(x0+x,y+o+Math.sin(x*k+t*sp)*amp);ctx.lineTo(x0+w,Math.max(y+400,H+40));ctx.fill()};top(0,crest);top(7,c);if(deep)top(deep[0],deep[1])}
function oSnowball(x,y,r,a){oAt(x,y,g=>{SP(g,SE(0,0,26),"#fffdf8",3.2);g.rotate(a);for(const[p,q,s]of[[13,2,5.5],[-7,13,4.6],[-6,-10,6]])SF(g,SE(p,q,s),"#cfe2f2")},0,r/26)}
function oMeteor(x,y,tail){oAt(x,y,g=>{if(tail)SF(g,"M-17 -6C-15 -40 -4 -60 0 -88C5 -60 15 -40 17 -6Z","rgba(255,190,90,.75)");SP(g,"M-20 2C-21 -12 -10 -21 3 -20C15 -19 22 -9 20 4C19 15 8 21 -4 20C-14 19 -20 12 -20 2Z","#9a6a55",3.2);SF(g,SE(-6,-6,6,5),"#ffa95c");SF(g,SE(8,4,4),"#7a4f42");SF(g,SE(-5,10,3),"#7a4f42")})}
function oBalloon(x,y,rx,c){oAt(x,y,g=>{SP(g,"M0 -13C8 -13 11 -7 10.5 -1C10 7 4 13 0 13C-4 13 -10 7 -10.5 -1C-11 -7 -8 -13 0 -13Z",c,2.6);SP(g,"M-2.6 16.4L0 12.8L2.6 16.4Z",c,1.8);SL(g,"M-5 -6C-4 -8.6 -2.6 -9.6 -1 -9.8","#fff6e6",2)},0,rx/10.5)}
const O_SOCC="M0 -7L6.7 -2.2L4.1 5.7L-4.1 5.7L-6.7 -2.2Z";

function drawBg(t){
  if(drawArenaBg(t))return;
  if(G.m==="race"&&raceBg(t))return;
  if(G.m==="lobby")return lobbyBg(t);
  const pal={soccer:["#2c4a6e","#4a7a66"],hoops:["#4a3458","#7a4c40"],sumo:["#2c4470","#5a7ab0"],dodge:["#4a4030","#6e5a3c"],bomb:["#4e2c42","#3a3074"],crown:["#3a3074","#5e4c34"]}[G.m]||["#322a62","#4a3a80"];
  oSky(pal[0],pal[1]);oStars(t,0,camY*.15);
  if(G.m==="sumo"){ // sea far below the island
    for(let i=0;i<3;i++){ctx.fillStyle=["#5f93cf","#77a8de","#8fbdec"][i];ctx.beginPath();for(let x=0;x<=W;x+=20)ctx.lineTo(x,H-30+i*14+Math.sin(x/60+t*2+i)*6);ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.fill()}
  }
}
// 대기실: 낮 하늘 · 해 · 구름 · 겹친 언덕 · 나무와 집. Nothing here is solid; colours stay pale so the characters pop.
function lobbyBg(t){oSky("#bfe6fb","#eef9e6",24);oAt(1090,120,g=>{SF(g,SE(0,0,74),"rgba(255,240,180,.55)");SF(g,SE(0,0,50),"#ffe9a0")});
  for(const[x,y,k,v]of[[120,120,1.15,7],[520,70,.8,5],[860,170,1,9],[1300,230,.85,6],[330,250,.7,4]])oCloud((x+t*v)%(W+260)-130,y,k,"rgba(255,255,255,.85)");
  oSpr("lobbyHills",0,380,[0,0,W,340],g=>{SF(g,"M0 130C160 20 330 40 470 120C620 20 820 10 960 110C1080 40 1200 50 1280 90L1280 340L0 340Z","#d3ebbf");
    for(const[x,y,s]of[[250,110,.9],[640,96,1],[1130,104,.95]]){g.save();g.translate(x,y);g.scale(s,s);SF(g,"M-30 0L-30 -34L0 -60L30 -34L30 0Z","#f6ead0");SF(g,"M-40 -30L0 -66L40 -30L32 -24L0 -52L-32 -24Z","#f0b9a4");SF(g,"M-8 0L-8 -20L8 -20L8 0Z","#cfa988");g.restore()}
    SF(g,"M0 210C200 110 380 150 560 200C760 120 980 130 1280 190L1280 340L0 340Z","#bfe0a4");
    for(const[x,y,s]of[[90,190,1],[180,168,.75],[430,182,.9],[800,166,1],[890,164,.7],[1050,168,.9],[1210,190,1.1]]){g.save();g.translate(x,y);g.scale(s,s);SF(g,"M-5 0L-4 -26L4 -26L5 0Z","#c7a27c");SF(g,"M-26 -24C-38 -34 -30 -54 -18 -54C-14 -72 16 -72 20 -54C34 -52 36 -32 24 -24C12 -18 -14 -18 -26 -24Z","#a5d08c");g.restore()}
    for(let i=0;i<26;i++){const x=30+(i*197)%1220,y=250+(i*53)%60;SF(g,SE(x,y,4.4),["#fff6e6","#ffd98a","#ffc4c8"][i%3])}})}
function drawPlatforms(t){
  const now=performance.now(),ar=arena();
  if(ar)drawArenaDeco(t);
  for(const p of curMap()){
    if(p.y-camY>H+40||p.y+p.h-camY<-160)continue;
    if(ar){const ax=p.cx??p.x;if(ax>camX+W+40||ax+p.w<camX-40)continue;if(drawArenaPlat(p,ax,p.y,t))continue}
    if(p.ground){
      const gc={lobby:["#c09a72","#9ed67f"],soccer:["#3f7a4e","#9edb84"],hoops:["#94623c","#efbd80"],dodge:["#6a563c","#d8c39a"]}[G.m]||(isRc()&&RACE_TH[raceTheme()].gnd)||["#2c2452","#86dcc4"];
      oGround(p.x,p.y,p.w,gc[0],oSoft(gc[1],.12));continue}
    if(p.finish){
      const n=Math.max(2,Math.round(p.w/22));oChecker(p.x,p.y,n,1,p.w/n);
      oFlag(p.x+p.w/2,p.y-2,120,76,"#ff8073",t,42);
      ctx.textAlign="center";outlined(ctx,"결승선",p.x+p.w/2,p.y-130,"#ffcf3d",28);
      continue;
    }
    if(p.bar){oBox(p.x,p.y,p.w,p.h,"#fff6e6",3,2.6);continue}
    if(p.island){ // grassy floating island with a rocky underside
      const w=Math.round(p.w),h=p.h;
      oAt(p.x,p.y,g=>{SP(g,`M8 ${h-4}L${w-8} ${h-4}C${w*.86} ${h+30} ${w*.74} ${h+44} ${w*.66} ${h+68}C${w*.55} ${h+60} ${w*.45} ${h+74} ${w*.34} ${h+66}C${w*.26} ${h+44} ${w*.14} ${h+30} 8 ${h-4}Z`,"#8a6248",3.4);SF(g,`M${w*.3} ${h+8}L${w*.42} ${h+8}L${w*.38} ${h+34}ZM${w*.6} ${h+10}L${w*.7} ${h+10}L${w*.62} ${h+30}Z`,"#75503a")});
      oPlat(p.x,p.y,p.w,p.h,"#9ed67f",10);
      if(p.w<800&&G.ph==="play"){ctx.fillStyle="#ff7a70";ctx.fillRect(p.x,p.y-3,6,p.h+3);ctx.fillRect(p.x+p.w-6,p.y-3,6,p.h+3)}
      continue;
    }
    let x=p.cx??p.x,y=p.y;
    if(p.broken){ctx.strokeStyle="rgba(255,246,230,.35)";ctx.setLineDash([6,6]);ctx.lineWidth=2.5;roundRect(ctx,x,y,p.w,p.h,8);ctx.stroke();ctx.setLineDash([]);continue}
    if(p.cr)x+=Math.sin(now/18)*3;
    if(p.bl!==undefined&&p.warn&&Math.floor(now/90)%2)continue;
    const rTop=isRc()?p.ice?"#cfeaff":p.cv?"#ffa8c8":oSoft((G.m==="tt"?TT_TR[TT.th]:RACE_TH[raceTheme()]).top):"";
    let top={race:rTop,tt:rTop,hoops:"#efbd80",bomb:"#ffa8d0",crown:"#ffd977",sumo:"#9ed67f"}[G.m]||"#ffd977";
    if(p.mv)top="#8cb8ff";else if(p.crumble)top="#d8bf94";else if(p.cp)top="#ffd35c";else if(p.spring)top="#ffa95c";else if(p.bl!==undefined)top=p.warn?"#ff7a80":"#c5a4f5";
    if(p.spring){
      const sq=now-(p.boing||0)<150?6:0;
      oAt(x+p.w/2,y+p.h-1,g=>{SL(g,"M-13 0L13 -2.4L-13 -4.8L13 -7.2L-13 -9.6L13 -12L-13 -14",SI,6);SL(g,"M-13 0L13 -2.4L-13 -4.8L13 -7.2L-13 -9.6L13 -12L-13 -14","#dfe3ee",2.4)},0,1,(14-sq)/14);
      y-=14-sq;
    }
    oPlat(x,y,p.w,p.h,top);
    if(p.crumble){for(let i=16;i<p.w-14;i+=30)oAt(x+i,y,g=>SL(g,"M2 3L7 9L1 13L5 17","#8a6a4c",2.4))}
    else if(p.ice)oIce(x,y,p.w,p.h);
    else if(p.cv)convey(p,x,y,t);
    else if(p.mv){oAt(x+p.w/2,y+p.h/2,g=>SF(g,"M-15 0L-6 -5L-6 5ZM15 0L6 -5L6 5Z","#fff6e6"))}
    else{ctx.fillStyle=oDark(top,.16);for(let i=x+16;i<x+p.w-14;i+=28){roundRect(ctx,i,y+8,11,4.5,2.2);ctx.fill()}}
    if(p.cp)oFlag(x+22,y,56,36,me.cp===p?"#86dcc4":"#c3b8dc",t,22);
  }
  if(isRc())raceGimDraw(t);
  if(isRc())for(const it of G.m==="tt"?TT.items:ITEMS){
    if(now<it.back||it.y-camY>H+40||it.y-camY<-40)continue;
    const f=it.k==="f";
    oAt(it.x,it.y+Math.sin(t*3+it.x)*5,g=>{SP(g,SE(0,0,15.5),f?"#d8f0ff":"#ffa95c",3);
      if(f)SP(g,"M0 -9L7.5 -1L3.4 -1L3.4 8L-3.4 8L-3.4 -1L-7.5 -1Z","#7eaef5",2);else SP(g,"M2.6 -10L-6.6 1.6L-.8 1.6L-2.6 10L6.6 -2L.8 -2Z","#fff0a8",2)});
  }
  if(G.m==="soccer"){
    for(const [gx,team] of [[0,0],[W-GOAL_W,1]]){
      ctx.fillStyle=TEAM[team];ctx.globalAlpha=.28;ctx.fillRect(gx,GOAL_TOP,GOAL_W,680-GOAL_TOP);ctx.globalAlpha=1;
      ctx.strokeStyle="rgba(255,246,230,.5)";ctx.lineWidth=2;ctx.beginPath();
      for(let x=gx;x<=gx+GOAL_W;x+=15){ctx.moveTo(x,GOAL_TOP);ctx.lineTo(x,680)}for(let y=GOAL_TOP;y<=680;y+=15){ctx.moveTo(gx,y);ctx.lineTo(gx+GOAL_W,y)}ctx.stroke();
      oBox(team===0?GOAL_W-1:W-GOAL_W-7,GOAL_TOP-14,8,680-GOAL_TOP+14,"#fffdf8",3,2.8);
    }
    ctx.strokeStyle="rgba(255,246,230,.4)";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(W/2,520);ctx.lineTo(W/2,680);ctx.stroke();
  }
  if(G.m==="hoops")drawHoops();
}
function oIce(x,y,w,h){ctx.fillStyle="#fffdf8";roundRect(ctx,x+12,y+5,w*.34,3,1.5);ctx.fill();roundRect(ctx,x+w*.62,y+5,w*.18,3,1.5);ctx.fill();for(let i=18;i<w-16;i+=34)oAt(x+i,y+h+3,g=>SP(g,"M0 0L5 11L10 0","#cfeaff",2.4))}
function drawHoops(){
  for(const h of HOOPS){
    const team=h.side===1?0:1,d=h.side===0?1:-1; // the team that attacks this hoop
    // 3-point line on the floor
    ctx.strokeStyle="rgba(255,246,230,.45)";ctx.lineWidth=4;ctx.setLineDash([10,8]);
    const tx=h.rx+(h.side===0?THREE_DIST:-THREE_DIST);ctx.beginPath();ctx.moveTo(tx,600);ctx.lineTo(tx,680);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle="rgba(255,246,230,.6)";ctx.font=`14px ${FONT_B}`;ctx.textAlign="center";ctx.fillText("3점",tx,594);
    // pole + backboard
    oBox(h.bx-(h.side===0?14:-8)-4,h.ry-20,8,700-h.ry,"#8f94a5",2,2.6);
    oBox(h.bx-5,h.ry-112,10,130,"#fffdf8",3,3);oBox(h.bx-4,h.ry-60,8,30,oSoft(TEAM[team]),2,2);
    // net + rim
    oAt(h.rx,h.ry,g=>{const w=RIM_HALF;SL(g,`M${-w+3} 2L${-w*.5} 46M${-w*.5} 2L${-w*.2} 46M0 2L0 46M${w*.5} 2L${w*.2} 46M${w-3} 2L${w*.5} 46M${-w*.82} 16C${-w*.3} 20 ${w*.3} 20 ${w*.82} 16M${-w*.66} 32C${-w*.3} 35 ${w*.3} 35 ${w*.66} 32`,"#fffdf8",2.2);
      for(const[c,lw]of[[SI,9.5],["#ff8a5c",4.6]])SL(g,`M${-w} 0L${w} 0`,c,lw)});
    for(const[c,lw]of[[SI,8],["#ff8a5c",3.6]]){ctx.strokeStyle=c;ctx.lineWidth=lw;ctx.beginPath();ctx.moveTo(h.rx-d*(RIM_HALF),h.ry);ctx.lineTo(h.bx+d*6,h.ry);ctx.stroke()}
  }
}
function oBasket(x,y,r,a){oAt(x,y,g=>{SP(g,SE(0,0,20),"#ffa05c",3.2);SL(g,"M-19 0L19 0M0 -19L0 19M-13.5 -13.5C-6 -6 -6 6 -13.5 13.5M13.5 -13.5C6 -6 6 6 13.5 13.5",SI,2.3)},a,r/20)}
function oSoccer(x,y,r,a){oAt(x,y,g=>{SP(g,SE(0,0,20),"#fffdf8",3.2);SF(g,O_SOCC,SI);for(let i=0;i<5;i++){g.save();g.rotate(i*Math.PI*2/5);SL(g,"M0 -7L0 -13",SI,2);SF(g,"M-6 -18.2L-4 -13.4L4 -13.4L6 -18.2C3 -20 -3 -20 -6 -18.2Z",SI);g.restore()}},a,r/20)}
function drawBall(t){
  if(G.m==="soccer"){oSoccer(ball.x,ball.y,BR,ball.x/BR);return}
  // basketball: drawn in the holder's hands when someone has it
  let bx=ball.x,by=ball.y;
  if(G.bk){const o=G.bk===myPeer?{x:me.x,y:me.y,f:me.f}:others.has(G.bk)?{x:others.get(G.bk).dx,y:others.get(G.bk).dy,f:others.get(G.bk).p.f||1}:null;
    if(o){bx=o.x+PW/2+o.f*20;by=o.y+22+(G.bk===myPeer&&charge?-8:0)}}
  oBasket(bx,by,BR,bx/BR);
}
function drawAim(){ // basketball aim arrow + power gauge while I hold the ball
  if(!holdingBall())return;
  const d=aimDir(),p=chargePower(),cx=me.x+PW/2,cy=me.y+10;
  ctx.strokeStyle=charge?"rgba(255,207,61,.9)":"rgba(255,255,255,.45)";ctx.lineWidth=4;ctx.setLineDash([8,8]);
  const len=60+(charge?p*140:40);ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+d.x*len,cy+d.y*len);ctx.stroke();ctx.setLineDash([]);
  if(charge){const gx=me.x-22,gy=me.y-12;ctx.fillStyle="#000";roundRect(ctx,gx,gy,12,64,5);ctx.fill();
    const col=p>.85?"#ff5a6e":p>.5?"#ffcf3d":"#5ef0c0";ctx.fillStyle=col;ctx.fillRect(gx+2,gy+2+60*(1-p),8,60*p)}
}
function drawPoops(){
  for(const q of visiblePoops()){
    if(q.y-camY<-40||q.y-camY>H+40)continue;
    oAt(q.x,q.y,g=>{SP(g,"M-19 14C-25 6 -19 0 -14 0C-18 -7 -11 -12 -6 -11C-8 -17 -1 -23 4 -21C1 -17 8 -15 7 -10C14 -11 18 -5 14 0C21 1 24 9 19 14C12 19 -12 19 -19 14Z","#b07a50",3.2);SL(g,"M-12 1C-4 4 4 4 11 1M-5 -9.6C-1 -8 3 -8 6 -9.4","#8a5a3a",2.2);for(const k of[-1,1])SF(g,SE(k*6,7,2,2.4),SI);SL(g,"M-3 11.4C-1 13 1 13 3 11.4",SI,1.8)},0,q.r/20)
  }
}
function drawCrownShape(g,x,y,s){g.save();g.translate(x,y);g.scale(s,s);SP(g,"M-14 6L-16.5 -9L-7.5 -2L0 -13L7.5 -2L16.5 -9L14 6C5 9 -5 9 -14 6Z","#ffd35c",2.8);SF(g,SE(0,2.4,2.8),"#ff8073");for(const k of[-1,1])SF(g,SE(k*7.6,2.4,1.8),"#fff6e6");g.restore()}
function drawBomb(g,x,y,t,fz){
  const left=Math.max(0,(fz-Date.now())/1000),blink=left<3?Math.floor(t*12)%2:Math.floor(t*3)%2;
  g.save();g.translate(x,y);SL(g,"M7 -11C11 -20 16 -23 20 -21",SI,5);SL(g,"M7 -11C11 -20 16 -23 20 -21","#c98d55",2);
  SP(g,SE(0,0,15.5),blink?"#ff7a70":"#4a4657",3);SP(g,"M2 -17L12 -11L9 -7L-1 -13Z","#8f94a5",2);SF(g,SE(-6,-4,3,4.4,.6),"rgba(255,255,255,.4)");
  g.translate(21,-22);g.rotate(Math.floor(t*14)*.7);SP(g,SSTAR(0,0,7,.5),"#ffd35c",2);g.restore()}
// hats and eyes are drawn in the body's local space (origin = body centre, scaled with squash)
function drawHat(g,hat,f){
  const top=-PH/2;
  if(hat===1){g.fillStyle="#000";g.beginPath();g.ellipse(-9*f,top+2,9,7,-.5,0,7);g.ellipse(7*f,top+2,9,7,.5,0,7);g.fill();g.fillStyle="#ff5a7a";g.beginPath();g.ellipse(-9*f,top+2,7,5,-.5,0,7);g.ellipse(7*f,top+2,7,5,.5,0,7);g.fill();g.fillStyle="#000";g.beginPath();g.arc(-1*f,top+2,4,0,7);g.fill()}
  else if(hat===2){g.fillStyle="#000";g.beginPath();g.moveTo(-14,top+4);g.lineTo(0,top-30);g.lineTo(14,top+4);g.closePath();g.fill();g.fillStyle="#6ea8ff";g.beginPath();g.moveTo(-10,top+2);g.lineTo(0,top-25);g.lineTo(10,top+2);g.closePath();g.fill();g.fillStyle="#ffcf3d";g.fillRect(-6,top-10,12,4);g.beginPath();g.arc(0,top-30,5,0,7);g.fill()}
  else if(hat===3){for(const s of[-1,1]){g.fillStyle="#000";g.beginPath();g.moveTo(s*8,top+6);g.quadraticCurveTo(s*24,top-6,s*20,top-20);g.lineTo(s*15,top+6);g.closePath();g.fill();g.fillStyle="#f4eefc";g.beginPath();g.moveTo(s*10,top+4);g.quadraticCurveTo(s*21,top-5,s*19,top-15);g.lineTo(s*14,top+4);g.closePath();g.fill()}}
  else if(hat===4){g.fillStyle="#000";g.beginPath();g.ellipse(0,top+2,22,12,0,Math.PI,0);g.fill();g.fillRect(f>0?0:-32,top-2,32,7);g.fillStyle="#ff5a6e";g.beginPath();g.ellipse(0,top+2,19,10,0,Math.PI,0);g.fill();g.fillRect(f>0?2:-30,top,28,4)}
  else if(hat===5){g.fillStyle="#000";g.beginPath();g.arc(10*f,top+2,10,0,7);g.fill();g.fillStyle="#ff8ad8";for(let i=0;i<5;i++){const a=i*1.256;g.beginPath();g.arc(10*f+Math.cos(a)*5,top+2+Math.sin(a)*5,4,0,7);g.fill()}g.fillStyle="#ffcf3d";g.beginPath();g.arc(10*f,top+2,3,0,7);g.fill()}
  else if(hat===6){for(const s of[-1,1]){g.fillStyle="#000";g.beginPath();g.moveTo(s*6,top+4);g.lineTo(s*14,top-14);g.lineTo(s*22,top+6);g.closePath();g.fill();g.fillStyle="#ffb3c8";g.beginPath();g.moveTo(s*10,top+3);g.lineTo(s*14,top-7);g.lineTo(s*18,top+4);g.closePath();g.fill()}}
  else if(hat===7){g.strokeStyle="#000";g.lineWidth=5;g.beginPath();g.moveTo(0,top+2);g.lineTo(0,top-12);g.stroke();g.strokeStyle="#7be07a";g.lineWidth=3;g.stroke();
    for(const s of[-1,1]){g.fillStyle="#000";g.beginPath();g.ellipse(s*8,top-14,9,6,s*-.5,0,7);g.fill();g.fillStyle="#7be07a";g.beginPath();g.ellipse(s*8,top-14,7,4,s*-.5,0,7);g.fill()}}
}
function drawEyes(g,eye,f,state,t){
  const ex=f*6;
  if(state==="squash"||state==="tumble"){g.strokeStyle="#000";g.lineWidth=3;for(const o of[-9,9]){g.beginPath();g.moveTo(ex+o-4,-8);g.lineTo(ex+o+4,0);g.moveTo(ex+o+4,-8);g.lineTo(ex+o-4,0);g.stroke()}return}
  if(eye===1){g.strokeStyle="#000";g.lineWidth=3;for(const o of[-9,9]){g.beginPath();g.arc(ex+o,-6,5,.2,Math.PI-.2);g.stroke()}return}
  g.fillStyle="#fff";for(const o of[-9,9]){g.beginPath();g.ellipse(ex+o,-6,6,7,0,0,7);g.fill()}
  g.fillStyle="#000";for(const o of[-9,9]){g.beginPath();g.arc(ex+o+f*2,-5,eye===2?4:3,0,7);g.fill()}
  if(eye===2){g.fillStyle="#fff";for(const o of[-9,9]){g.beginPath();g.arc(ex+o+f*2+1.5,-7,1.5,0,7);g.fill()}}
  if(eye===3){g.strokeStyle="#000";g.lineWidth=3;for(const o of[-9,9]){g.beginPath();g.moveTo(ex+o-6,-14+(o*f<0?-2:2));g.lineTo(ex+o+6,-14+(o*f<0?2:-2));g.stroke()}}
}
const INK="#1b1530";
// hit reactions: a white flash + squish on whoever got hit, and a short hit-stop when I'm involved
const HITT=new Map();let hitStopUntil=0;
function hitMark(peer,mine){const now=performance.now();if(peer)HITT.set(peer,now);if(mine)hitStopUntil=Math.max(hitStopUntil,now+70)}
// name tags of players standing close together step apart vertically so they stay readable
function spreadLabels(list){const L=list.filter(c=>!c.noLabel&&!c.hide).sort((a,b)=>a.x-b.x);for(const c of L)c.lo=0;
  for(let i=0;i<L.length;i++)for(let j=0;j<i;j++){const a=L[j],b=L[i];if(Math.abs(a.x-b.x)<84&&Math.abs((a.y-a.lo)-(b.y-b.lo))<20)b.lo=a.lo+20}}
// remote shove pose: presence carries sh=1 for a moment; time it from when I first saw it
function shoveAge(o,p){const now=performance.now();if(p.sh){if(!o.shT)o.shT=now;return now-o.shT}o.shT=0;return -1}
function blobPath(g,w,h){const rt=Math.min(22,w/2),rb=13,x=-w/2,y=-h/2;g.beginPath();g.moveTo(x+rt,y);g.arcTo(x+w,y,x+w,y+h,rt);g.arcTo(x+w,y+h,x,y+h,rb);g.arcTo(x,y+h,x,y,rb);g.arcTo(x,y,x+w,y,rt);g.closePath()}
function shade(hex,k){const n=parseInt(String(hex).slice(1,7),16);if(isNaN(n))return hex;const f=v=>clamp(Math.round(k>1?v+(255-v)*(k-1):v*k),0,255);return`rgb(${f(n>>16&255)},${f(n>>8&255)},${f(n&255)})`}
function nameSeed(s){let h=7;for(const ch of String(s||""))h=(h*31+ch.charCodeAt(0))|0;return(h>>>0)%1000/1000}
function drawChar(g,c,t){
  if(!c.color)c.color="#e9e4f5";
  // team games: everyone wears the team colour, so sides are obvious at a glance
  if((c.team===undefined||c.team===null)&&G.m==="sqtug"&&c.peer&&typeof twTeam==="function"){const k=twTeam(c.peer);if(k>=0)c.team=k}
  if(c.team!==undefined&&c.team!==null&&G.ph==="play"&&!c.ghost)c=Object.assign({},c,{color:TEAM[c.team]});
  const LK=typeof lookDec==="function"?lookDec(c.hat):{hat:c.hat|0,face:0,fit:0,back:0};if(typeof _lookCol!=="undefined")_lookCol=c.color;
  const cx=c.x+PW/2,by=c.y+PH,f=c.f||1,seed=nameSeed(c.name),ok=c.s==="ok";
  let alpha=1;if(c.ghost)alpha=.35;else if(c.im&&c.s!=="squash"&&Math.floor(t*10)%2)alpha=.4;
  g.globalAlpha=alpha;
  g.save();g.translate(cx,by+(c.ghost?Math.sin(t*3+cx)*4-6:0));
  const air=ok&&c.og===0,vy=c.vy||0,run=c.moving&&ok&&!air,ph=t*15+seed*6,step=Math.sin(ph);
  const sp=c.sp>=0&&c.sp<260?c.sp:-1; // shove: ms since it started
  let sx=1,sy=1,rot=0,lift=0,lean=0;
  if(c.s==="squash"){sx=1.5;sy=.42}
  else if(c.s==="tumble"){rot=t*14*f}
  else if(c.s==="held"){rot=Math.sin(t*20)*.25}
  else if(air){if(vy<-150){sx=.88;sy=1.14}else if(vy>250){sx=.95;sy=1.06}}
  else if(run){const b=Math.abs(step);lift=b*4;sy=.97+b*.05;sx=1.02-b*.03;lean=f*.06}
  else{sy=1+Math.sin(t*2.6+seed*9)*.022;sx=2-sy}
  if(c.zom&&ok)rot+=Math.sin(t*2.2+seed*5)*.09;
  if(sp>=0){const k=sp<70?-sp/70:sp<170?1:1-(sp-170)/90;lean=f*.2*k;sx*=1+.08*Math.max(0,k);sy*=1-.05*Math.max(0,k)}
  const hk=c.peer||(c.isMe?myPeer:null),fl=hk&&HITT.has(hk)?1-(performance.now()-HITT.get(hk))/260:0;if(fl>0){sx*=1+.26*fl;sy*=1-.22*fl;rot+=Math.sin(performance.now()*.09)*.22*fl}
  if(!c.ghost&&!c.noSh){g.fillStyle="rgba(0,0,0,.25)";g.beginPath();g.ellipse(0,0,PW*.55*sx*(1-lift*.03),6,0,0,7);g.fill()}
  // feet: little shoes that step when running and tuck in the air
  if(c.s!=="squash"){const fy=-2,sw=run?step*7:0,tuck=air?-5:0,kick=c.s==="held"?Math.sin(t*30)*5:0;
    g.fillStyle="#2a2238";for(const k of [-1,1]){const lx=k*11+(run?(k<0?sw:-sw):0),ly=fy+tuck-(run&&((k<0)===(step>0))?Math.abs(step)*4:0)+(k<0?kick:-kick);
      g.beginPath();g.ellipse(lx+f*2,ly,8,5,0,0,7);g.fill()}}
  g.translate(0,-PH/2*sy-lift-(c.s==="squash"?0:4));g.rotate(rot+lean);g.scale(sx,sy);
  const w=PW,h=PH;
  // body: jelly blob with a soft top-down shade
  const hr=5.5,swing=run?step*5:Math.sin(t*2.6+seed*9)*1.2,hands=c.s!=="squash";
  const hand=(x,y,r)=>{g.fillStyle=INK;g.beginPath();g.arc(x,y,r+2.2,0,7);g.fill();g.fillStyle=shade(c.color,.9);g.beginPath();g.arc(x,y,r,0,7);g.fill()};
  const back={x:-f*(w/2-1),y:13-swing},front={x:f*(w/2-1),y:13+swing};
  if(c.s==="held"){back.y=-6+Math.sin(t*25)*4;front.y=-6-Math.sin(t*25)*4;back.x*=1.15;front.x*=1.15}
  if(air&&ok){back.y=2;front.y=0;back.x*=1.12;front.x*=1.12}
  if(c.zom&&ok){const r2=Math.sin(t*3+seed*7)*2;back.x=f*(w/2+3);back.y=-3+r2;front.x=f*(w/2+11);front.y=1-r2}
  if(typeof drawBack==='function')drawBack(g,LK.back,f,c.color,t);
  if(hands)hand(back.x,back.y,hr);
  blobPath(g,w+6,h+6);g.fillStyle=INK;g.fill();
  const gr=g.createLinearGradient(0,-h/2,0,h/2);gr.addColorStop(0,shade(c.color,1.12));gr.addColorStop(.55,c.color);gr.addColorStop(1,shade(c.color,.78));
  blobPath(g,w,h);g.fillStyle=gr;g.fill();
  if(fl>0){blobPath(g,w,h);g.fillStyle=`rgba(255,255,255,${.85*fl})`;g.fill()}
  if(typeof drawOutfit==='function')drawOutfit(g,LK.fit,f,c.color,w,h);if(typeof drawBack==='function'&&LK.back)drawBack(g,LK.back,f,c.color,t,1);
  g.strokeStyle="rgba(255,255,255,.55)";g.lineWidth=3;g.lineCap="round";g.beginPath();g.arc(-w*.12,-h*.08,h*.36,Math.PI*1.12,Math.PI*1.42);g.stroke();g.lineCap="butt";
  if(c.band||(c.team!==undefined&&c.team!==null)){g.save();blobPath(g,w,h);g.clip();g.fillStyle=c.band||TEAM[c.team];g.fillRect(-w/2,-h/2+16,w,7);g.fillStyle=INK;g.fillRect(-w/2,-h/2+23,w,2);g.restore()}
  if(c.zom){g.save();blobPath(g,w,h);g.clip();g.fillStyle="rgba(60,90,40,.35)";for(const [x,y,r] of [[-f*12,10,6],[f*2,16,4],[-f*4,-14,3.5]]){g.beginPath();g.ellipse(x,y,r,r*.8,0,0,7);g.fill()}g.restore();
    g.strokeStyle=INK;g.lineWidth=2;g.beginPath();g.moveTo(-f*14,-19);g.lineTo(-f*2,-22);for(let i=0;i<3;i++){const x=-f*(12-i*4.5),y=-19.6-i*1;g.moveTo(x-1.5,y-3);g.lineTo(x+1.5,y+3)}g.stroke()}
  // cheeks
  if((ok||c.s==="held")&&!c.zom){g.fillStyle="rgba(255,110,140,.38)";for(const k of [-1,1]){g.beginPath();g.ellipse(f*6+k*15,4,4.5,2.6,0,0,7);g.fill()}}
  // eyes (with a blink now and then)
  const blink=ok&&((t*.31+seed*3)%1)<.035;
  if(blink){g.strokeStyle=INK;g.lineWidth=2.5;for(const o of[-9,9]){g.beginPath();g.moveTo(f*6+o-5,-5);g.lineTo(f*6+o+5,-5);g.stroke()}}
  else if(c.zom){const ex=f*6;g.fillStyle="#fffbe8";g.strokeStyle=INK;g.lineWidth=2;g.beginPath();g.arc(ex-9*f,-5,5.5,0,7);g.fill();g.stroke();
    g.fillStyle=INK;g.beginPath();g.arc(ex-9*f+Math.sin(t*1.3+seed)*1.5,-5+Math.cos(t*1.7)*1,1.6,0,7);g.fill();
    g.lineWidth=2.6;g.lineCap="round";g.beginPath();g.moveTo(ex+9*f-4,-9);g.lineTo(ex+9*f+4,-1);g.moveTo(ex+9*f+4,-9);g.lineTo(ex+9*f-4,-1);g.stroke();g.lineCap="butt"}
  else drawEyes(g,c.eye|0,f,c.s,t);
  // mouth
  g.fillStyle=INK;g.strokeStyle=INK;g.lineWidth=2.5;g.lineCap="round";const mx=f*6;
  if(c.zom&&c.s!=="held"){const o=Math.abs(Math.sin(t*4+seed))*2;g.beginPath();g.moveTo(mx-7,7);for(let i=0;i<=6;i++)g.lineTo(mx-7+i*14/6,7+(i%2?2.5:-1));g.lineTo(mx+7,10+o);g.quadraticCurveTo(mx,14+o,mx-7,10+o);g.closePath();g.fill();
    g.fillStyle="#fffbe8";g.fillRect(mx+1,7,3,3.5);g.fillStyle=INK}
  else if(c.s==="held"||sp>=0&&sp<170){g.beginPath();g.ellipse(mx,9,4.5,5.5,0,0,7);g.fill()}
  else if(air&&vy<0||c.s==="tumble"){g.beginPath();g.ellipse(mx,9,3.5,3.2,0,0,7);g.fill()}
  else if(run){g.beginPath();g.arc(mx,7,4.5,0,Math.PI);g.fill()}
  else{g.beginPath();g.arc(mx,6,4,.25,Math.PI-.25);g.stroke()}
  g.lineCap="butt";
  if(typeof drawFace==='function'&&LK.face)drawFace(g,LK.face,f);
  // front hand: swings while running, punches forward on a shove (arm stretches out of the body)
  if(hands){if(sp>=0){const k=sp<70?-.25*sp/70:sp<170?1:1-(sp-170)/90,reach=Math.max(0,k)*24,hx=f*(w/2+reach),hy=4;
      if(reach>2){g.lineCap="round";g.strokeStyle=INK;g.lineWidth=12;g.beginPath();g.moveTo(f*(w/2-8),hy+2);g.lineTo(hx,hy);g.stroke();g.strokeStyle=shade(c.color,.9);g.lineWidth=7.5;g.stroke();
        if(k>.5){g.strokeStyle="rgba(255,255,255,.9)";g.lineWidth=2.5;const a0=f>0?0:Math.PI;for(const a of [-.55,.55]){g.beginPath();g.arc(hx,hy,hr+7,a0+a-.3,a0+a+.3);g.stroke()}}g.lineCap="butt"}
      hand(hx,hy,hr+2*Math.max(0,k))}
    else hand(front.x,front.y,hr)}
  if(!c.crown)drawHat(g,c.hat|0,f);
  g.restore();
  if(c.crown)drawCrownShape(g,cx,c.y-6+(c.s==="squash"?PH*.55:0),1.1);
  g.globalAlpha=1;
  if(c.s==="squash"){for(let i=0;i<3;i++){const a=t*5+i*2.1;g.fillStyle="#ffcf3d";g.font=`18px ${FONT_B}`;g.textAlign="center";g.fillText("★",cx+Math.cos(a)*24,c.y+PH-34+Math.sin(a)*6)}}
  if(c.noLabel)return;
  g.textAlign="center";
  const label=(c.host?"👑 ":"")+c.name+(c.isMe?" (나)":"");const ny=c.y-(c.s==="squash"?-PH*.4:14)-(LK.hat&&!c.crown?(typeof HAT_TALL!=='undefined'&&HAT_TALL.has(LK.hat)?26:14):0)-(c.crown?14:0)-(c.lo||0);
  g.globalAlpha=c.ghost?.5:1;outlined(g,label,cx,ny,c.team!==undefined&&c.team!==null&&G.ph==="play"?(c.team?"#9cc8ff":"#ffa0ac"):c.isMe?"#ffcf3d":"#f4eefc",17,FONT_B,4);g.globalAlpha=1;
  if(c.s==="held")outlined(g,"연타해서 탈출!",cx,ny-20,"#ff5a7a",15,FONT_B,4);
  if(c.bomb)drawBomb(g,cx,ny-34,t,G.bomb.fz);
  if(c.emo&&Date.now()-c.emoT<Math.max(2600,c.emo.length*220)){
    g.font=`20px ${FONT_B}`;const w=g.measureText(c.emo).width+22,bx=cx-w/2,byy=ny-56-(c.bomb?30:0);
    g.fillStyle="#000";roundRect(g,bx+3,byy+3,w,32,12);g.fill();g.fillStyle="#fff";roundRect(g,bx,byy,w,32,12);g.fill();
    g.beginPath();g.moveTo(cx-6,byy+32);g.lineTo(cx,byy+42);g.lineTo(cx+6,byy+32);g.fill();
    g.fillStyle="#1b1530";g.textAlign="center";g.fillText(c.emo,cx,byy+23);
  }
}
function bigText(text,y,color,size){ctx.textAlign="center";outlined(ctx,text,W/2,y,color,size||64,FONT_D,8)}
// hint bar: a row of text + keycaps + mouse icons. parts: "text" | {k:action} | {m:"L"|"R"}
const TOUCH_ICON={jump:"⬆️",grab:"✊",shove:"👊",chat:"💬"}; // same pictures as the pad buttons
const TOUCH_LABEL={left:"◀",right:"▶",jump:"점프",grab:"잡기",shove:"밀치기",chat:"채팅"};
function touchMode(){return document.documentElement.classList.contains("touch")}
function tokenize(parts){
  const out=[];
  for(const p of parts){
    if(typeof p==="string"){out.push({t:"s",v:p});continue}
    if(p.m&&!touchMode()){out.push({t:"m",v:p.m});continue}
    const a=p.m?(p.m==="L"?"shove":"grab"):p.k;
    if(touchMode())out.push({t:"b",v:TOUCH_ICON[a]||TOUCH_LABEL[a]||ACTION_NAMES[a]});
    else out.push({t:"k",v:keyLabel(KEYS[a][0])});
  }
  return out;
}
function drawKeycap(g,x,y,label,w){ // x,y = top-left, height 30
  g.fillStyle="#000";roundRect(g,x,y,w,32,7);g.fill();
  g.fillStyle="#d9d2ea";roundRect(g,x+2,y+2,w-4,28,6);g.fill();
  g.fillStyle="#f6f2ff";roundRect(g,x+2,y+2,w-4,23,6);g.fill();
  g.fillStyle="#1b1530";g.font=`17px ${FONT_B}`;g.textAlign="center";g.fillText(label,x+w/2,y+20);
}
function drawMouseIcon(g,x,y,btn){ // 24x32
  g.fillStyle="#000";roundRect(g,x,y,24,32,11);g.fill();
  g.fillStyle="#f6f2ff";roundRect(g,x+2,y+2,20,28,9);g.fill();
  g.fillStyle="#ff5a7a";g.beginPath();
  if(btn==="L"){g.moveTo(x+12,y+2);g.lineTo(x+12,y+14);g.lineTo(x+2,y+14);g.arcTo(x+2,y+2,x+12,y+2,9)}
  else{g.moveTo(x+12,y+2);g.lineTo(x+12,y+14);g.lineTo(x+22,y+14);g.arcTo(x+22,y+2,x+12,y+2,9)}
  g.closePath();g.fill();
  g.strokeStyle="#000";g.lineWidth=2;g.beginPath();g.moveTo(x+12,y+2);g.lineTo(x+12,y+14);g.moveTo(x+2,y+14);g.lineTo(x+22,y+14);g.stroke();
}
function hintBar(parts,cy,color,bg){
  const toks=tokenize(parts);ctx.font=`19px ${FONT_B}`;
  for(const t of toks)t.w=t.t==="s"?ctx.measureText(t.v).width:t.t==="m"?24:t.t==="b"?ctx.measureText(t.v).width+22:Math.max(32,ctx.measureText(t.v).width+18);
  const gap=6,total=toks.reduce((a,t)=>a+t.w,0)+gap*(toks.length-1);
  let x=W/2-total/2;
  if(bg!==false){ctx.fillStyle="rgba(255,250,240,.95)";roundRect(ctx,x-16,cy-24,total+32,48,24);ctx.fill();ctx.strokeStyle=SI;ctx.lineWidth=3;ctx.stroke()}
  for(const t of toks){
    if(t.t==="s"){ctx.textAlign="left";ctx.font=`19px ${FONT_B}`;ctx.fillStyle=color&&color[0]==="#"&&color.length===7?sMix(color,SI,.45):SI;ctx.fillText(t.v,x,cy+7)}
    else if(t.t==="m")drawMouseIcon(ctx,x,cy-16,t.v);
    else if(t.t==="b"){ctx.fillStyle="#d7ebfb";roundRect(ctx,x,cy-16,t.w,32,14);ctx.fill();ctx.strokeStyle=SI;ctx.lineWidth=2.4;ctx.stroke();ctx.fillStyle="#1b1530";ctx.font=`16px ${FONT_B}`;ctx.textAlign="center";ctx.fillText(t.v,x+t.w/2,cy+6)}
    else drawKeycap(ctx,x,cy-16,t.v,t.w);
    x+=t.w+gap;
  }
}
function hint(parts,color){hintBar(typeof parts==="string"?[parts]:parts,H-34,color)}

const NO_GO=new Set(["bus","chicken","sqduel","curl","sqs","maze"]); // these open with their own big text
function drawHud(t){
  const wall=Date.now();
  if(G.m==="lobby"){
    if(tutStep<0)hint(touchMode()?["🎮 버튼 눌러서 게임 고르기"]:[{k:"panel"}," 🎮 게임 고르기"]);
    return;
  }
  if(G.ph==="play"&&wall<G.st){const s=Math.ceil((G.st-wall)/1000),M=MODES[G.m];ctx.font=`64px ${FONT_D}`;const nw=ctx.measureText(M.name).width;ctx.textAlign="center";ctx.fillText(M.icon,W/2-nw/2-30,200);ctx.textAlign="left";outlined(ctx,M.name,W/2-nw/2+30,200,"#f4eefc",64,FONT_D,8);ctx.textAlign="center";outlined(ctx,M.desc,W/2,250,"#a99cc8",24,FONT_B,5);bigText(s>3?"…":String(s),370,"#ffcf3d",110);if(MODE_KEYS[G.m])hintBar(MODE_KEYS[G.m],450,"#f4eefc")}
  else if(G.ph==="play"&&wall-G.st<800&&!NO_GO.has(G.m)&&!(typeof ROLE!=="undefined"&&ROLE[G.m]))bigText("시작!",300,"#5ef0c0",110);
  const myTeam=G.tm[myPeer];
  if(G.m==="soccer"||G.m==="hoops"){
    ctx.fillStyle="rgba(18,13,34,.85)";roundRect(ctx,W/2-150,10,300,52,14);ctx.fill();ctx.lineWidth=3;ctx.strokeStyle="#000";ctx.stroke();
    ctx.font=`34px ${FONT_D}`;ctx.textAlign="center";
    ctx.fillStyle=TEAM[0];ctx.fillText(String(G.sc[0]),W/2-60,48);ctx.fillStyle="#f4eefc";ctx.fillText(":",W/2,46);ctx.fillStyle=TEAM[1];ctx.fillText(String(G.sc[1]),W/2+60,48);
    ctx.font=`14px ${FONT_B}`;ctx.fillStyle="#a99cc8";ctx.fillText(`${G.m==="soccer"?G.opt.win:G.opt.pts}점 먼저 · 남은 시간 ${Math.max(0,Math.ceil((G.st+TIME_CAP[G.m]*1000-Math.max(wall,G.st))/1000))}초`,W/2,78);
    if(myTeam!==undefined){ctx.textAlign="left";outlined(ctx,myTeam===0?`${TEAMNAME[0]} → 골대`:`골대 ← ${TEAMNAME[1]}`,16,30,TEAM[myTeam],18,FONT_B,4)}
    if(G.gl>=0&&G.win<0&&wall-G.glT<(G.m==="soccer"?2200:1600))bigText(G.m==="soccer"?`골!! ${TEAMNAME[G.gl]}팀 득점`:`${TEAMNAME[G.gl]}팀 ${G.lp||2}점!`,280,TEAM[G.gl]);
    if(G.m==="hoops"&&G.ph==="play"&&wall>=G.st){
      if(holdingBall())hint([{m:"R"}," 꾹 → 떼면 슛",mouse.has?"  🖱 조준":""],"#ffcf3d");
      else if(G.bk&&(G.tm[G.bk]|0)!==(myTeam|0))hint([{k:"jump"}," 밟아서 뺏기  ",{m:"L"}," 밀쳐서 떨구기"]);
      else if(!G.bk)hint(["🏀 가까이서 ",{m:"R"}," 집기"]);
    }
  }else if(G.m==="race")drawRaceHud(wall);
  else if(G.m==="bomb"){
    const alive=allPeers().filter(p=>!isOut(p)).length;
    ctx.textAlign="left";outlined(ctx,`💣 생존 ${alive}명`,16,36,"#f4eefc",22);
    if(isOut(myPeer))hint("👻 구경 중","#a99cc8");
    else if(G.bomb&&G.bomb.hd===myPeer)hint("💣 부딪쳐서 넘기기","#ff5a6e");
    else if(G.bomb&&G.bomb.hd)hint(`🏃 폭탄: ${peerName(G.bomb.hd)}`);
  }else if(G.m==="crown"){
    const c=G.crown;if(!c)return;
    const ids=[...new Set([...allPeers(),...Object.keys(c.sc)])].sort((a,b)=>(c.sc[b]||0)-(c.sc[a]||0)).slice(0,5);
    let y=24;for(const p of ids){const v=(c.sc[p]||0)/1000,frac=Math.min(1,v/G.opt.goal);
      ctx.fillStyle="rgba(18,13,34,.8)";roundRect(ctx,14,y-14,260,22,8);ctx.fill();
      ctx.fillStyle=peerColor(p);roundRect(ctx,16,y-12,256*frac,18,7);ctx.fill();
      ctx.textAlign="left";outlined(ctx,`${c.hd===p?"👑 ":""}${peerName(p)} ${v.toFixed(1)}초`,22,y+3,"#fff",14,FONT_B,3);y+=26}
    if(G.ph==="play"&&wall>=G.st)timerText(G.st+TIME_CAP.crown*1000);
    if(c.hd===myPeer)hint("👑 밟히면 뺏김","#ffcf3d");
    else if(c.hd)hint([{k:"jump"},` ${peerName(c.hd)} 머리 밟기`]);else hint("👑 먼저 줍기!");
  }else if(G.m==="sumo"||G.m==="dodge"){
    const alive=allPeers().filter(p=>!isOut(p)).length,e=Math.max(0,(wall-G.st)/1000);
    ctx.textAlign="left";outlined(ctx,`${MODES[G.m].icon} 생존 ${alive}명 · ${e.toFixed(1)}초`,16,36,"#f4eefc",22);
    if(isOut(myPeer))hint("👻 구경 중","#a99cc8");
    else if(G.m==="sumo")hint([{m:"L"}," 밀치기   ",{m:"R"}," 잡아 던지기"]);
    else hint([{k:"left"},{k:"right"}," 💩 피하기"]);
  }
}
function drawRaceHud(wall){
  const el=me.finished?(G.fin.find(f=>f[2]===myPeer)||[0,0])[1]:Math.max(0,wall-G.st);
  ctx.textAlign="left";outlined(ctx,"기록 "+fmtMs(G.ph==="play"?el:0),16,36,"#f4eefc",22);
  const finIdx=G.fin.findIndex(f=>f[2]===myPeer);
  let rank;if(finIdx>=0)rank=finIdx+1;else{rank=G.fin.length+1;for(const [peer,o] of others)if(!G.fin.some(f=>f[2]===peer)&&o.dy<me.y)rank++}
  const total=allPeers().length,hm=Math.max(0,Math.round((RH-40-PH-me.y)/40)),hmax=Math.round((RH-40-FINISH_Y)/40);
  ctx.textAlign="center";outlined(ctx,`${rank}등 / ${total}명 · ${hm}m / ${hmax}m`,W/2,36,rank===1?"#ffcf3d":"#f4eefc",20);
  const inv=[];const now=performance.now();if(me.feather)inv.push(`더블점프 ×${me.feather}`);if(now<(me.boostUntil||0))inv.push(`부스트 ${((me.boostUntil-now)/1000).toFixed(1)}초`);
  if(inv.length){ctx.textAlign="center";outlined(ctx,inv.join("  ·  "),W/2,62,"#ff9a4d",17,FONT_B,4)}
  riHud(now);
  const mx=W-28,top=110,bot=H-30;
  ctx.fillStyle="rgba(18,13,34,.8)";roundRect(ctx,mx-10,top-10,20,bot-top+20,10);ctx.fill();
  const toY=y=>top+(clamp((y-FINISH_Y)/(RH-FINISH_Y),0,1))*(bot-top);
  ctx.fillStyle="#ffcf3d";ctx.fillRect(mx-12,top-4,24,4);
  for(const [id,o] of others){if(peerStale(id))continue;ctx.fillStyle=safeColor(o.p.c);ctx.beginPath();ctx.arc(mx,toY(o.dy),6,0,7);ctx.fill()}
  ctx.fillStyle=me.color;ctx.strokeStyle="#fff";ctx.lineWidth=2;ctx.beginPath();ctx.arc(mx,toY(me.y),8,0,7);ctx.fill();ctx.stroke();
  if(G.fin.length){let y=70;ctx.textAlign="left";G.fin.slice(0,8).forEach((f,i)=>{outlined(ctx,`${i+1}등 ${clean(f[0])} ${fmtMs(+f[1]||0)}`,16,y,i===0?"#ffcf3d":"#f4eefc",17,FONT_B,4);y+=24})}
}

// crisp on hi-dpi phones/tablets: the backing store follows the on-screen size (game coords stay 1280x720)
let RS=1;
function fitCanvas(){
  const r=cv.getBoundingClientRect();if(!r.width)return;
  const k=clamp(Math.round(r.width*(devicePixelRatio||1)/W*4)/4,1,2);
  if(k!==RS||cv.width!==Math.round(W*k)){RS=k;cv.width=Math.round(W*k);cv.height=Math.round(H*k)}
}
if(window.ResizeObserver)new ResizeObserver(()=>fitCanvas()).observe(cv);else addEventListener("resize",fitCanvas);
function render(t,now){
  ctx.setTransform(RS,0,0,RS,0,0);
  {const wh=worldH(),sp=typeof specTarget==="function"&&specTarget(),q=(sp&&posOf(sp))||me;camY=wh>H?clamp(q.y-H*0.55,0,wh-H):0}
  ctx.save();
  if(now<shakeUntil)ctx.translate((Math.random()-.5)*12,(Math.random()-.5)*12);
  drawBg(t);
  ctx.save();ctx.translate(-camX,-camY);
  drawPlatforms(t);
  if(G.m==="crown"&&G.crown&&!G.crown.hd&&G.ph==="play"){const c=G.crown;const yy=c.y+Math.sin(t*3)*6;ctx.fillStyle="rgba(255,207,61,.25)";ctx.beginPath();ctx.arc(c.x,yy,30+Math.sin(t*5)*4,0,7);ctx.fill();drawCrownShape(ctx,c.x,yy,1.5)}
  const list=[];
  const team=p=>MODES[G.m]&&MODES[G.m].team&&G.tm?G.tm[p]:undefined;
  const bombHd=G.m==="bomb"&&G.bomb&&playing()?G.bomb.hd:null,crownHd=G.m==="crown"&&G.crown?G.crown.hd:null;
  const iAmOut=isOut(myPeer);
  for(const [peer,o] of others){const p=o.p;const mine=me.holding===peer;if(peerStale(peer)&&!mine)continue;if(G.m==="tt"&&(p.tt!==TT.th||(typeof isBot==="function"&&isBot(peer))))continue;if(!iAmOut&&isOut(peer)&&!mine)continue; // ghosts are only seen by other ghosts
    list.push({x:mine?me.x:o.dx,y:mine?me.y-PH+6:o.dy,f:p.f,s:mine?"held":p.s,color:safeColor(p.c),hat:p.hat,eye:p.eye,name:clean(p.n)||"누군가",emo:clean(p.e,30),emoT:+p.et||0,
      moving:Math.abs(p.x-o.dx)>2||Math.abs(+p.vx||0)>40,im:p.im,vy:+p.vy||0,og:p.og,sp:shoveAge(o,p),sh2:p.sa!==undefined?[+p.sa||0,+p.sr||50]:null,team:team(peer),z:p.s==="held"||mine?1:0,ghost:isOut(peer),host:peer===hostPeer,bomb:bombHd===peer,crown:crownHd===peer,peer})}
  if(dummy)list.push({x:dummy.x,y:dummy.y,f:dummy.f,s:dummy.s,color:dummy.color,hat:0,eye:1,name:"허수아비",moving:Math.abs(dummy.vx)>20,im:now<(dummy.immune||0),z:dummy.s==="held"?1:0});
  if(entered)list.push({x:me.x,y:me.y,f:me.f,s:me.s,color:me.color,hat:me.hat,eye:me.eye,name:me.name,emo:me.emo,emoT:me.emoT,isMe:true,moving:Math.abs(me.vx)>20,vy:me.vy,og:me.onGround?1:0,sp:now-(me.shoveT||-1e9),sh2:shoveDraw(),
    shove:now-(me.shoveT||0)<160,im:now<(me.immune||0),team:team(myPeer),z:me.s==="held"?1:2,ghost:isOut(myPeer),host:isHost&&others.size>0,bomb:bombHd===myPeer,crown:crownHd===myPeer});
  for(const c of list)if(c.sp>=0&&c.sp<240&&c.s==="ok")c.z=3; // whoever is punching goes in front, or the other body hides the fist
  list.sort((a,b)=>(a.ghost?-1:0)-(b.ghost?-1:0)||a.z-b.z);
  spreadLabels(list);
  for(const c of list){if(G.m==="tt"&&!c.isMe)ttFaint(c,t,.5);else drawChar(ctx,c,t);if(G.m==="race")riMark(c,t)}
  if(G.m==="soccer"||G.m==="hoops")drawBall(t);
  if(G.m==="hoops")drawAim();
  if(G.m==="dodge")drawPoops();
  for(const f of fx)fxDraw(ctx,f);
  ctx.globalAlpha=1;
  ctx.restore();
  if(entered){drawHud(t);if(arena()&&G.ph==="play")drawOffscreen()}
  ctx.restore();
}
