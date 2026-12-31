"use strict";
// ---------- picture rules during the 3-2-1, for the games whose rules are not obvious (howTo() lives in octoart.js) ----------
// Side-view and top-down games alike. Cards are about 210x118 with the origin in the middle. Labels: short nouns.
{const kid=(x,y,k,o)=>{ctx.save();ctx.translate(x,y);ctx.scale(k,k);drawChar(ctx,Object.assign({x:-PW/2,y:-PH/2,f:1,s:"ok",color:me.color,hat:me.hat,eye:me.eye,name:"",og:1,sp:-1e9,noSh:1,noLabel:true},o),performance.now()/1000);ctx.restore()},
  pal=(x,y,k,c,o)=>kid(x,y,k,Object.assign({color:c,hat:0,eye:0},o)),
  em=(e,x,y,z)=>{ctx.fillStyle="#000";ctx.textAlign="center";ctx.font=`${z}px ${FONT_D}`;ctx.fillText(e,x,y+z*.36)},
  arrow=(x,y,k,a)=>tdArt(x,y,g=>{g.rotate(a||0);SP(g,"M-15 -7L2 -7L2 -17L19 0L2 17L2 7L-15 7Z","#ffcf3d",3.4)},k||1),
  boom=(x,y,k)=>{tdArt(x,y,g=>SP(g,OSPK(0,0,26,.5,8),"#ffd35c",4),k||1);tdArt(x,y,g=>SF(g,OSPK(0,0,12,.55,8),"#fffdf8"),k||1)},
  say=(s,x,y,z,c)=>{ctx.textAlign="center";outlined(ctx,s,x,y+z*.35,c||"#ffcf3d",z,FONT_D,6)},
  oval=(x,y,rx,ry,c,lw)=>{ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,7);ctx.fill();if(lw){ctx.strokeStyle=SI;ctx.lineWidth=lw;ctx.stroke()}},
  bars=(x,y)=>{for(let i=0;i<5;i++)inkR(x-32+i*14,y-40,7,80,3,"#8f94a5",2.6);inkR(x-38,y-46,76,10,4,"#6d6a80",3);inkR(x-38,y+36,76,10,4,"#6d6a80",3)},
  baton=(x,y,c)=>tdArt(x,y,g=>{g.rotate(-.6);SP(g,"M-20 -5L20 -5L20 5L-20 5Z",c,3)}),
  ground=(c,y)=>{ctx.fillStyle=c;ctx.fillRect(-110,y,220,70);ctx.strokeStyle=SI;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-110,y);ctx.lineTo(110,y);ctx.stroke()},
  R="#ff8a80",B="#7ab8ff",G1="#a6dd7a",SKY="#cfeaff",SAND="#f6dcae",PINK="#ffd9d4",MINT="#d5f2dc",DARK="#4b3f66";
 const HOW={
  dark:t=>G.dk&&G.dk.k.includes(myPeer)?null:[
    {t:"기계 고치기",bg:DARK,d(){dkDrawGen({x:-34,y:38,gi:-1});kid(42,10,1.2);inkR(-2,-50,90,16,8,"#fffdf8",3);inkR(-2,-50,90*((t*.5)%1)||1,16,8,"#ffcf3d",3)}},
    {t:"다 고치면 문으로",bg:DARK,d(){em("🚪",48,-2,84);kid(-52,8,1.15,{moving:1});arrow(-4,4,.9)}},
    {t:"괴물에게 2대 = 감옥",bg:DARK,d(){kid(-52,4,1.25,{boss:1});boom(4,-6,.8);kid(60,8,1);bars(60,6)}},
    {t:"옆에 가서 친구 구출",bg:DARK,d(){pal(-48,8,1,"#ffcf3d");bars(-48,6);kid(48,8,1.15,{f:-1});arrow(2,0,.9,Math.PI)}}],
  bus:t=>[
    {t:"색깔 줄 = 돈",bg:SAND,d(){inkR(-94,-44,188,40,10,"#8fdc9a",3);inkR(-94,12,188,40,10,"#ff9a80",3);kid(-50,-24,.9);em("🪙",18,-24,26);em("🪙",-6,32,30);em("🪙",30,32,30);em("🪙",66,32,30)}},
    {t:"버스 타야 저금",bg:SAND,d(){em("🚌",42,-2,92);kid(-60,12,1.1,{moving:1});arrow(-20,6,.8)}},
    {t:"탄 사람이 먼저 출발",bg:SAND,d(){const u=(t*.7)%1;em("🚌",20+u*26,-4,84);for(let i=0;i<3;i++)ocPuff(-28-i*18+u*10,26,10-i*2,.8);pal(-78,12,.85,G1)}},
    {t:"놓치면 저금 절반",bg:PINK,d(){kid(-44,10,1.15);em("💸",48,-8+Math.sin(t*4)*4,64)}}],
  chicken:t=>[
    {t:"깃발까지 달리기",bg:SKY,d(){ground("#a9d982",36);kid(-56,10,1.05,{moving:1});arrow(-6,6,.9);em("🏁",58,2,66)}},
    chN()>1?{t:"2판부터 함정 놓기",bg:SKY,d(){ground("#a9d982",36);em("🪚",-10,-26+Math.abs(Math.sin(t*3))*16,52);kid(-70,10,.95);arrow(-10,24,.7,Math.PI/2);em("📌",64,22,40)}}:null,
    {t:"모두 통과 = 0점",bg:SAND,d(){pal(-70,-4,.85,R);kid(-26,-4,.85);pal(18,-4,.85,B);say("0",74,-2,58,"#fffdf8")}},
    {t:"나만 통과 = 큰 점수",bg:MINT,d(){kid(-50,2,1.25);say("+20",44,-2,54)}}].filter(Boolean),
  lms:t=>[
    {t:"시민인 척 걷기",bg:"#ddd2c2",d(){const n=(x,y)=>pal(x,y,.85,"#c8b8a0",{moving:1});n(-72,-14);n(70,-16);n(-34,24);n(38,26);kid(0,-4,.95,{moving:1})}},
    {t:"가짜 시민 찾기",bg:"#ddd2c2",d(){pal(-54,4,1,"#c8b8a0");pal(48,4,1.1,"#ff9ad0");say("?",48,-42,36);em("🕵",-2,4,48)}},
    {t:"때리면 탈락",bg:SKY,d(){kid(-46,4,1.15);boom(6,2,.9);pal(56,6,1.05,"#ff9ad0",{f:-1})}},
    {t:"진짜 시민 때리면 들킴",bg:PINK,d(){pal(58,6,.95,"#c8b8a0",{f:-1});boom(14,4,.7);kid(-42,10,1.05);say("!",-42,-40,44,"#ff5a6e")}}],
  props:t=>[
    {t:"소품 앞에서 변신",bg:SAND,d(){kid(-58,4,1.15);arrow(-6,4,1);em("🪑",52,2,72)}},
    {t:"가만히 숨기",bg:SAND,d(){em("📦",-62,4,60);em("🪑",0,4,62);em("📦",62,4,60);ctx.globalAlpha=.5+.5*Math.sin(t*4);say("?",0,-44,30);ctx.globalAlpha=1}},
    {t:"술래 = 때려서 찾기",bg:PINK,d(){pal(-56,6,1.1,R);em("🔨",-14,-12+Math.sin(t*8)*5,46);em("🪑",54,6,64);boom(28,-18,.6)}},
    {t:"끝까지 숨으면 승리",bg:MINT,d(){em("⏱",-46,0,62);em("👑",44,-36,34);kid(44,10,1.1)}}],
  cops:t=>[
    {t:"경찰 = 몸으로 잡기",bg:SKY,d(){em("👮",-50,0,70);arrow(0,4,.8);kid(56,8,1.1,{moving:1})}},
    {t:"잡히면 감옥",bg:PINK,d(){kid(0,6,1.15);bars(0,4)}},
    {t:"레버 = 친구 모두 구출",bg:MINT,d(){kid(-68,8,1,{moving:1});em("🕹",-14,4,56);arrow(28,4,.7);pal(70,8,1,"#ffcf3d")}},
    {t:"시간 끝 = 도둑 승리",bg:SAND,d(){em("⏱",-46,0,62);kid(44,8,1.15)}}],
  dball:t=>[
    {t:"공 줍기 · 던지기",bg:SAND,d(){kid(-62,6,1.1);em("🏐",-14,-4,40);arrow(28,-4,.8);pal(78,6,1,B,{f:-1})}},
    {t:"꾹 = 빠른 공",bg:SAND,d(){const u=(t*.8)%1;kid(-58,6,1.1);em("🏐",0,-4,30+u*28);for(let i=0;i<3;i++){ctx.fillStyle="#ff9a4d";ctx.fillRect(38+i*4,-22+i*18,46*u+8,6)}}},
    {t:"날아올 때 눌러 잡기",bg:SKY,d(){const u=(t*.9)%1;em("🏐",84-u*70,-6,42);kid(-42,6,1.2);say("!",-42,-44,34)}},
    {t:"밖에서 맞히면 복귀",bg:MINT,d(){ctx.fillStyle="#8aa0bd";ctx.fillRect(-110,-70,86,150);ctx.fillStyle="#fffdf8";ctx.fillRect(-26,-70,6,150);kid(-68,6,1.05);arrow(-22,-28,.8);pal(56,8,1.05,B,{f:-1});boom(22,8,.7)}}],
  curl:t=>[
    {t:"얼음 = 미끌미끌",bg:"#dff2fd",d(){const u=Math.sin(t*1.6);kid(u*44,2,1.15,{moving:1});for(let i=0;i<3;i++){ctx.fillStyle="#9ccbe8";ctx.fillRect(-80+i*58,46,36,5)}}},
    {t:"종 치면 멈추기",bg:SAND,d(){ctx.save();ctx.translate(-44,-34);ctx.rotate(Math.sin(t*12)*.18);em("🔔",0,34,66);ctx.restore();kid(48,6,1.2)}},
    {t:"가운데일수록 높은 점수",bg:"#dff2fd",d(){oval(0,2,92,54,"#ff8a80",3.4);oval(0,2,62,37,"#fffdf8",3);oval(0,2,32,19,"#7ab8ff",3);say("1",-76,2,24,"#fff");say("2",-46,2,24,"#fff");kid(0,-14,.8);say("3",46,-34,30)}}],
  sqduel:t=>[
    {t:"밀어서 떨어뜨리기",bg:DARK,d(){inkR(-120,6,170,70,6,"#f2d9ae",3.4);kid(-50,-10,1.05);boom(8,-10,.75);const u=(t*.8)%1;ctx.save();ctx.translate(70,-20+u*60);ctx.rotate(u*2);ctx.globalAlpha=1-u*.8;pal(0,0,1,R);ctx.restore()}},
    {t:"동그라미 차지하기",bg:DARK,d(){inkR(-120,-30,120,70,6,"#f2d9ae",3.4);oval(50,4,54,44,"#f2d9ae",3.4);kid(-56,-4,1,{moving:1});arrow(2,2,.8)}},
    {t:"혼자 6초 = 승리",bg:DARK,d(){oval(-36,8,62,46,"#f2d9ae",3.4);kid(-36,0,1.1);say(String(6-Math.floor(t%6)),66,0,64)}}],
  sqmingle:t=>[
    {t:"음악 끝나면 숫자",bg:PINK,d(){em("🎵",-52,0,58);arrow(2,2,.9);say("3",58,0,72)}},
    {t:"그 수만큼 한 방에",bg:PINK,d(){inkR(-88,-50,176,98,14,"#ffeec2",4);pal(-50,4,.95,R);kid(0,4,.95);pal(50,4,.95,B)}},
    {t:"모자라면 탈락",bg:SAND,d(){inkR(-88,-50,176,98,14,"#e4d6c8",4);kid(-26,4,.95);pal(28,4,.95,B);em("❌",74,-32,38)}},
    {t:"넘치면 늦은 사람 탈락",bg:SAND,d(){inkR(-98,-50,134,98,14,"#ffeec2",4);pal(-70,6,.8,R);pal(-32,6,.8,G1);pal(6,6,.8,B);kid(72,8,.95,{f:-1});em("❌",82,-36,34)}}],
  gems:t=>[
    {t:"몸으로 보석 밀기",bg:SKY,d(){ground("#ffcf3d",36);const b=Math.sin(t*3)*6;kid(-36+b,10,1.1,{moving:1});drawGem(20+b,14,22,"#5ef0c0",t);arrow(70,12,.8)}},
    {t:"우리 금고에 모으기",bg:MINT,d(){const c=oSoft(TEAM[G.tm[myPeer]|0]);inkR(-84,-46,112,96,12,c,4);drawGem(-56,24,18,"#fffdf8",t);drawGem(-14,26,18,"#fffdf8",t+1);drawGem(-36,-6,18,"#fffdf8",t+2);kid(70,14,1,{f:-1})}},
    {t:"상대 금고에서 빼오기",bg:PINK,d(){const c=oSoft(TEAM[1-(G.tm[myPeer]|0)]);inkR(6,-46,100,96,12,c,4);kid(78,14,.95,{f:-1});drawGem(36,24,18,"#fffdf8",t);arrow(-22,18,.9,Math.PI);drawGem(-72,24,18,"#5ef0c0",t)}}],
  relay:t=>{const c=oSoft(TEAM[G.tm[myPeer]|0]);return[
    {t:"바통 든 사람이 달리기",bg:SKY,d(){ground("#a9d982",36);kid(-30,10,1.15,{moving:1});baton(6,-2,c);arrow(56,10,1)}},
    {t:"노란 구역에서 터치",bg:SKY,d(){ctx.fillStyle="#ffe99a";ctx.fillRect(-72,-70,144,150);ground("#a9d982",36);kid(-28,10,1.05,{moving:1});baton(4,-4,c);kid(38,10,1.05,{f:-1,hat:0})}},
    {t:"상대 밟으면 바통 떨굼",bg:PINK,d(){const o=TEAM[1-(G.tm[myPeer]|0)];ground("#a9d982",40);pal(-10,22,1,oSoft(o));kid(-10,-34+Math.abs(Math.sin(t*5))*8,.95);baton(58,14+Math.sin(t*5)*4,oSoft(o))}}]},
  train:t=>[
    {t:"병아리 줍기",bg:"#cfeaa8",d(){for(let i=0;i<3;i++)drawChick(14+i*34,14,t,i,1);kid(-52,4,1.15,{moving:1})}},
    {t:"내 기차로 길 막기",bg:"#cfeaa8",d(){for(let i=0;i<4;i++)drawChick(-72+i*32,-18,t,i,0);kid(66,-22,.95,{moving:1});pal(-24,34,.85,R);say("!",8,32,28)}},
    {t:"남의 기차에 부딪히면 절반",bg:PINK,d(){for(let i=0;i<3;i++)drawChick(24+i*30,-14,t,i,0);kid(-46,6,1.1);boom(-2,0,.75);const u=(t*.8)%1;drawChick(-78-u*14,-22-u*20,t,1,0);drawChick(-84-u*12,40+u*8,t,2,1)}}],
  snap:t=>{const fr=(x,y,w,h)=>{ctx.strokeStyle=SI;ctx.lineWidth=11;ctx.strokeRect(x,y,w,h);ctx.strokeStyle="#fffdf8";ctx.lineWidth=6;ctx.strokeRect(x,y,w,h)};return[
    {t:"사진틀 안으로",bg:SKY,d(){fr(-4,-46,92,88);kid(-60,8,1,{moving:1});arrow(-18,4,.8)}},
    {t:"찰칵 = +1",bg:SKY,d(){fr(-92,-46,124,88);pal(-58,4,.95,R);kid(-6,4,.95);em("📸",70,-18,44);say("+1",70,30,32,"#5ef0c0")}},
    {t:"혼자 찍히면 +3",bg:MINT,d(){fr(-92,-46,104,88);kid(-40,4,1.15);say("+3",60,0,58)}},
    {t:"밀어서 내보내기",bg:PINK,d(){fr(-92,-46,104,88);kid(-46,4,1.05);boom(14,2,.7);pal(64,6,1.05,B,{f:-1})}}]}};
 window.HOW_TO=HOW;
 const _hud=drawHud;drawHud=function(t){_hud(t);if(G.ph!=="play"||Date.now()>=G.st||!HOW[G.m])return;const c=HOW[G.m](t);if(c)howTo(c)};
 // ---- who still needs the pictures? every device counts its own rounds (0-3 per game) and shows them in its presence ("hw").
 // Everybody in the room at 3: no pictures. Somebody at 0: 3.5 s more to look at them. The host decides when the round starts (G.hw). ----
 const LIST=["dark","bus","chicken","lms","props","cops","dball","curl","sqduel","sqmingle","gems","relay","train","snap","yum","octo"]; // position = place in the string: only add at the end
 const get=(str,m)=>Math.min(3,+String(str||"")[LIST.indexOf(m)]||0);
 let mine=String(store("kk-how")||"");
 window.howMine=()=>mine;
 for(const m of LIST){const h=XT[m];if(!h){console.warn("howto",m);continue}const st=h.start;h.start=function(){
  const c=allPeers().filter(p=>!(typeof isBot==="function"&&isBot(p))).map(p=>get(p===myPeer?mine:(others.get(p)||{p:{}}).p.hw,m)),lo=c.length?Math.min(...c):0;
  G.hw=lo>=3?0:1;if(!lo)G.st+=3500;return st&&st.apply(this,arguments)}}
 let did="";const _r=render;render=function(...a){_r.apply(this,a);if(BOT||!entered||G.ph!=="play"||Date.now()<G.st||!LIST.includes(G.m))return;const k=G.r+":"+G.st;if(k===did)return;did=k;if(Date.now()-G.st>4000)return; // joined late: does not count
  const v=LIST.map((m,i)=>Math.min(3,(+mine[i]||0)+(m===G.m?1:0))).join("");if(v!==mine){mine=v;store("kk-how",v)}}}
