"use strict";
// ================= 🐙 pictures for 왕문어 대작전 (rules live in octo.js) =================
// Everything is ink line + flat colour like the rest of the art. Moving shapes are drawn with plain canvas calls (never moving numbers inside a path string).
const OC_SKIN=[null,{b:"#b48be6",d:"#8f63c9",l:"#dcc6fa"},{b:"#e07fbf",d:"#b9569a",l:"#ffc9e8"},{b:"#f2705f",d:"#c0453f",l:"#ffc3b0"}];
const OC_GRAB={b:"#8c6bf0",d:"#6446c4",l:"#cdbcff"},OC_HIT={b:"#ffd3dd",d:"#ffabbd",l:"#fff3f5"};
const ocSkin=()=>OC_SKIN[Math.min(3,Math.max(1,G.oc?G.oc.ph:1))]||OC_SKIN[3];
// sky / far sea / near sea / foam, one mood per stage (5 = after the win)
const OC_MOOD=[null,["#bfe6ff","#6fb6e0","#4a9bd0","#dff4ff"],["#8f7fc0","#5a5aa0","#4a4488","#b9a8ea"],["#5b6078","#3f5874","#34506c","#9fb6cc"],["#5b6078","#3f5874","#34506c","#9fb6cc"],["#d9f3ff","#7fcaf0","#57ade0","#f2fbff"]];
const _ocCol=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),_ocMix=(a,b,u)=>{const p=_ocCol(a),q=_ocCol(b);return"#"+p.map((v,i)=>Math.round(v+(q[i]-v)*u).toString(16).padStart(2,"0")).join("")};
const _osp=new Map(),OSPK=(x,y,r,k,n)=>{const K=[x,y,r,k,n].join();let d=_osp.get(K);if(!d){d="";for(let i=0;i<n*2;i++){const a=i*Math.PI/n-1.571,q=i%2?r*k:r;d+=(i?"L":"M")+(x+Math.cos(a)*q).toFixed(1)+" "+(y+Math.sin(a)*q).toFixed(1)}_osp.set(K,d+="Z")}return d};
let ocMoodNow=null,ocMoodAt=0;
function ocMood(){const s=G.oc,w=OC_MOOD[s&&s.won?5:s&&G.ph!=="free"?Math.min(4,s.ph):1],t=performance.now();if(!ocMoodNow||t-ocMoodAt>2000)ocMoodNow=w.slice();else{const u=Math.min(1,(t-ocMoodAt)/700);ocMoodNow=ocMoodNow.map((c,i)=>c===w[i]?c:u>.004?_ocMix(c,w[i],Math.max(u,.02)):c);if(ocMoodNow.every((c,i)=>_ocCol(c).every((v,k)=>Math.abs(v-_ocCol(w[i])[k])<6)))ocMoodNow=w.slice()}ocMoodAt=t;return ocMoodNow}

// ---------- a tentacle along any line of points: outline, dark side, suckers ----------
function ocTube(P,w0,w1,C,o){o=o||{};const n=P.length,N=[],LW=o.lw||4.6;if(n<2)return;
  for(let i=0;i<n;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(n-1,i+1)];let tx=b[0]-a[0],ty=b[1]-a[1];const l=Math.hypot(tx,ty)||1;tx/=l;ty/=l;const u=i/(n-1);N.push([-ty,tx,(w0+(w1-w0)*Math.pow(u,o.pow||1))/2,tx,ty])}
  const at=(i,k)=>[P[i][0]+N[i][0]*N[i][2]*k,P[i][1]+N[i][1]*N[i][2]*k],tip=N[n-1],e=P[n-1];
  const body=()=>{ctx.beginPath();ctx.moveTo(...at(0,1));for(let i=1;i<n;i++)ctx.lineTo(...at(i,1));const q=tip[2]*1.25,a=at(n-1,1),b=at(n-1,-1);ctx.bezierCurveTo(a[0]+tip[3]*q,a[1]+tip[4]*q,b[0]+tip[3]*q,b[1]+tip[4]*q,b[0],b[1]);for(let i=n-2;i>=0;i--)ctx.lineTo(...at(i,-1));ctx.closePath()};
  ctx.save();ctx.lineJoin=ctx.lineCap="round";
  if(o.sh){ctx.save();ctx.translate(o.sh[0],o.sh[1]);body();ctx.fillStyle="rgba(30,24,46,.26)";ctx.fill();ctx.restore()}
  body();ctx.fillStyle=C.b;ctx.fill();
  const side=o.side||1;ctx.beginPath();ctx.moveTo(...at(0,side));for(let i=1;i<n;i++)ctx.lineTo(...at(i,side));for(let i=n-1;i>=0;i--)ctx.lineTo(...at(i,side*.52));ctx.closePath();ctx.fillStyle=C.d;ctx.fill();
  if(o.suck!==0){let d=18;const S=[];for(let i=1;i<n;i++){const l=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);d-=l;if(d<=0){const r=N[i][2]*.36;S.push([at(i,-side*.36),r,Math.atan2(N[i][4],N[i][3])]);d=r*2.5+7}}
    for(const [p,r,a] of S){ctx.beginPath();ctx.ellipse(p[0],p[1],r,r*.8,a,0,7);ctx.fillStyle=C.l;ctx.fill();ctx.lineWidth=2.4;ctx.strokeStyle=C.d;ctx.stroke();ctx.beginPath();ctx.ellipse(p[0],p[1],r*.42,r*.32,a,0,7);ctx.fillStyle=C.d;ctx.fill()}}
  body();ctx.strokeStyle=SI;ctx.lineWidth=LW;ctx.stroke();ctx.restore()}
function ocBallArt(x,y,r){inkC(x,y,r,"#4a4658",Math.max(2.4,r*.2));ctx.fillStyle="#7d7894";ctx.beginPath();ctx.ellipse(x-r*.32,y-r*.36,r*.28,r*.2,-.6,0,7);ctx.fill()}
function ocPuff(x,y,r,a,c){ctx.globalAlpha=Math.max(0,a);inkC(x,y,r,c||"#fffdf8",2.6);ctx.globalAlpha=1}

// ---------- sea, sky and the ship ----------
function ocDrawSea(t){const C=ocMood(),s=G.oc,ph=s?s.ph:1,won=s&&s.won,storm=ph>=3&&!won;
  ctx.fillStyle=C[0];ctx.fillRect(0,-20,W,150);
  if(won){for(const [i,c] of ["#ff9a8a","#ffd35c","#9ed67f","#8fc4ff","#c9a8f5"].entries()){ctx.strokeStyle=c;ctx.lineWidth=13;ctx.beginPath();ctx.arc(1010,190,190-i*13,3.14,6.29);ctx.stroke()}}
  if(ph===1||won)tdArt(1130,58,g=>SP(g,SE(0,0,32,32),"#ffd35c",4));else if(ph===2)tdArt(1120,56,g=>{SP(g,"M8 -30A31 31 0 1 0 28 14A25 25 0 0 1 8 -30Z","#fff0b8",4)});
  const cl=storm?"#7b8197":ph===2?"#b7a6dc":"#fffdf8";for(let i=0;i<6;i++){const x=(i*251+t*(storm?34:9))%(W+260)-130,y=42+(i*37)%46;ctx.save();ctx.translate(x,y);const k=.8+(i%3)*.22;ctx.scale(k,k);SP(ctx,"M-54 14C-70 12 -66 -10 -46 -8C-42 -28 -10 -32 -2 -16C10 -30 38 -24 38 -6C58 -8 62 14 46 14Z",cl,3.4);ctx.restore()}
  ctx.fillStyle=C[1];ctx.fillRect(0,112,W,H);ctx.fillStyle=SI;ctx.fillRect(0,110,W,3.5);
  // a little island far away
  tdArt(150,112,g=>{SP(g,"M-62 0C-50 -20 -22 -26 0 -24C26 -24 48 -16 60 0Z",storm?"#6f8a72":"#a8d08a",3.4);SL(g,"M6 -24C4 -42 10 -52 16 -58",SI,7);SL(g,"M6 -24C4 -42 10 -52 16 -58","#a9784c",3.6);SP(g,"M16 -58C2 -70 -10 -62 -14 -52C-4 -56 6 -54 16 -58C22 -72 38 -72 44 -60C34 -62 24 -58 16 -58C28 -54 32 -44 28 -36C24 -46 20 -52 16 -58Z",storm?"#58805f":"#7fbf74",3)});
  ctx.fillStyle=C[2];ctx.fillRect(0,176,W,H);
  // rolling scallops
  const sp=storm?64:26;for(let r=0;r<5;r++){const y=134+r*27+(r>1?r*3:0);ctx.strokeStyle=C[3];ctx.globalAlpha=.42+.1*r;ctx.lineWidth=3+r*.5;ctx.lineCap="round";for(let i=-1;i<9;i++){const x=i*170+((r%2)*85)+((t*sp*(1+r*.16)*(r%2?1:-1))%170),b=Math.sin(t*2+i+r)*(storm?5:2);ctx.beginPath();ctx.arc(x,y+b,18+r*3,3.6,5.8);ctx.stroke();ctx.beginPath();ctx.arc(x+32+r*5,y+b,18+r*3,3.6,5.5);ctx.stroke()}}
  ctx.globalAlpha=1;
  if(storm){const f=(t*.23)%1;if(f<.012||f>.03&&f<.04){ctx.fillStyle="rgba(255,255,240,.5)";ctx.fillRect(0,-20,W,250);tdArt(200+Math.floor(t*.23)*377%900,20,g=>SP(g,"M0 -10L-16 34L-2 32L-14 84L22 20L6 22L18 -10Z","#fff0b8",3.4))}}}
function ocDrawDeck(t){const s=G.oc,x=OC.X0-14,y=OC.Y0-10,w=OC.X1-OC.X0+28,h=OC.Y1-OC.Y0+16,C=ocMood();
  // foam against the hull, then the hull itself
  ctx.strokeStyle=C[3];ctx.lineWidth=5;ctx.lineCap="round";ctx.globalAlpha=.8;for(let i=0;i<7;i++){const k=i*66+((t*22)%66);for(const sd of[-1,1]){const fx=sd<0?x-26:x+w+26;ctx.beginPath();ctx.arc(fx,y+k-10,13,sd<0?1.9:-1.25,sd<0?4.4:1.25);ctx.stroke()}}ctx.globalAlpha=1;
  inkR(x-12,y-6,w+24,h+30,22,"#8a5a3a",5);
  planks(x,y,w,h,"#ecc794","#d3a870");
  // worn boards, nails and the painted compass
  ctx.fillStyle="rgba(168,118,70,.2)";for(const [a,b,c] of [[120,3,2],[430,9,3],[760,5,2],[900,12,2],[250,13,2],[1010,8,1]])ctx.fillRect(OC.X0+a,y+b*28+2,120*c/1.5,26);
  ctx.fillStyle="#b5854f";for(let r=0;r<15;r++)for(let i=0;i<9;i++){const nx=x+(r%2?60:0)+i*120;if(nx<x+w-6){ctx.fillRect(nx+5,y+r*28+7,3,3);ctx.fillRect(nx+5,y+r*28+19,3,3)}}
  ctx.globalAlpha=.34;tdArt(OC.FX,OC.FY,g=>{SL(g,SE(0,0,112,90),"#a8713f",6);SL(g,SE(0,0,90,72),"#a8713f",3);SF(g,"M0 -84L15 -13L98 0L15 13L0 84L-15 13L-98 0L-15 -13Z","#a8713f");SF(g,"M0 -84L15 -13L0 0ZM98 0L15 13L0 0ZM0 84L-15 13L0 0ZM-98 0L-15 -13L0 0Z","#ecc794")});ctx.globalAlpha=1;
  // clutter along the edges (never in the way): rope, a mop bucket, a hatch
  tdArt(OC.X0+36,OC.Y0+118,g=>{for(const r of[22,15,8])SP(g,SE(0,0,r,r*.7),r%2?"#f2deb2":"#e2c48c",3)});tdArt(OC.X1-36,OC.Y0+120,g=>{SP(g,"M-17 -12L17 -12L13 16L-13 16Z","#8fb7d8",3.4);SP(g,SE(0,-12,17,6),"#cfe8fa",3);SL(g,"M-17 -14C-14 -32 14 -32 17 -14",SI,3)});
  if(s&&s.wt>3){const u=s.wt/100;ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();// puddles that grow and join up; past half way the whole deck is awash
    const pud=(k,c)=>{ctx.fillStyle=c;ctx.beginPath();for(let i=0;i<22;i++){const g=clamp(u*2.1-(i%11)*.1,0,1);if(g<=0)continue;const px=x+30+(i*271)%(w-60),py=y+34+(i*157)%(h-54),R=(34+g*92)*k;ctx.moveTo(px+R,py);ctx.ellipse(px,py,R,R*.56,0,0,7)}ctx.fill()};pud(1.06,"#3f8fc6");pud(1,"#7cc8f0");
    if(u>.5){ctx.fillStyle=`rgba(124,200,240,${((u-.5)*1.5).toFixed(2)})`;ctx.fillRect(x,y,w,h)}ctx.strokeStyle="#eaf8ff";ctx.lineWidth=3;for(let i=0;i<u*20;i++){const a=(t*.5+i*.37)%1,px=x+60+(i*347)%(w-120),py=y+60+(i*193)%(h-90);ctx.globalAlpha=(1-a)*.9;ctx.beginPath();ctx.ellipse(px,py,10+a*26,6+a*15,0,0,7);ctx.stroke()}ctx.restore();ctx.globalAlpha=1}}
// things on the rails, drawn over the walls
function ocDrawTrim(t){for(let i=0;i<15;i++){const x=OC.X0+4+i*81;if(OC.CN.some(c=>Math.abs(c-x)<34))continue;inkR(x-5,OC.Y1-14,10,24,3,"#d9a56d",3)}
  for(const x of[OC.X0+96,OC.X1-96])tdArt(x,OC.Y1+4,g=>{SP(g,SE(0,0,17,17),"#fffdf8",3.6);SF(g,"M-16 -6L-7 -3L-7 3L-16 6ZM16 -6L7 -3L7 3L16 6ZM-6 -16L-3 -7L3 -7L6 -16ZM-6 16L-3 7L3 7L6 16Z","#ff7a70");SP(g,SE(0,0,7,7),"#a9784c",3)});
  for(const x of[OC.X0-18,OC.X1+18])for(const y of[OC.Y0-16,OC.Y1-4]){const f=Math.sin(t*7+x+y)*1.5;tdArt(x,y,g=>{SP(g,"M-6 6L-6 -24L6 -24L6 6Z","#8a5a3a",3.2);SP(g,"M-11 -50L11 -50L13 -26L-13 -26Z","#ffe08a",3.4);SP(g,"M-13 -50L0 -61L13 -50Z","#6d6a80",3.2)});ctx.fillStyle="#ff9a4d";ctx.beginPath();ctx.ellipse(x,y-36,4.5,7+f,0,0,7);ctx.fill()}
  const s=G.oc;if(s&&s.ph===3&&!s.won){ctx.strokeStyle="rgba(215,232,248,.5)";ctx.lineWidth=2.4;ctx.beginPath();const k=performance.now();for(let i=0;i<54;i++){const x=(i*151+k*.32)%(W+80)-40,y=(i*89+k*.95)%(H+40)-20;ctx.moveTo(x,y);ctx.lineTo(x+6,y+18)}ctx.stroke()}}

// ---------- the octopus ----------
// the big pouty spout: always the same mouth, it only opens and closes (eased, never swapped)
let ocMo=.3,ocMoT=0;
function ocMouth(g,C,now,want,eat){const dt=Math.min(100,now-ocMoT);ocMoT=now;ocMo+=(want-ocMo)*Math.min(1,dt/120);const o=ocMo,b=Math.sin(now*.0052)*.035,z=.94+o*.12;
  g.save();g.translate(0,9);g.scale(z+b,z-b);SP(g,"M-33 -20C-22 -31 22 -31 33 -20C43 -8 43 13 32 23C20 33 -20 33 -32 23C-43 13 -43 -8 -33 -20Z",C.l,4.8);SF(g,"M34 -18C42 -7 42 13 31 22C20 31 -4 32 -16 30C10 26 32 12 34 -18Z",C.b);SF(g,SE(-22,-15,7,3.6,-.5),"#fffdf8");
  g.save();g.translate(0,1);g.scale(.42+o*.58,.42+o*.58);SP(g,SE(0,0,24,19),"#7a2f4a",4.2);SF(g,"M-15 9C-8 3 8 3 15 9C10 18 -10 18 -15 9Z","#ff9fb4");g.restore();
  if(eat){SP(g,"M-14 -18L14 -18L18 24L-18 24Z","#6d6a80",3.8);SP(g,"M-19 -24L19 -24L18 -10L-18 -10Z","#ffcf3d",3.4)}g.restore()}
function ocDrawBoss(t){const s=G.oc,x=s?ocHead(s):640,now=Date.now(),st=s&&now<s.st,ch=s&&s.chg,p=s?Math.min(3,s.ph):1,hit=s&&s.ev&&s.ev.k==="hit"&&now-s.ev.at<170,won=s&&s.won,wt=won?clamp((now-(s.won-2600)-560)/1700,0,1):0,ko=won&&now>s.won-2600+520,C=hit?OC_HIT:OC_SKIN[p],by=Math.sin(t*2)*4+wt*wt*260,mad=p>=2||ch,eat=ocEaten()>=0;
  // arms waving out of the water behind the ship
  // a wave runs up each arm all the time, so they never stand still
  for(const k of[-1,1])for(let j=0;j<2;j++){const n=16,L=(j?138:176)*(1-wt*.8),sp=ko?9:st?1.6:mad?5.2:3.6,am=ko?1:st?.35:mad?1:.8,P=[];let px=x+k*(136+j*74),py=244+wt*60;for(let i=0;i<=n;i++){const u=i/n,a=k*(.12+j*.2+u*u*u*2.5)+Math.sin(t*sp-u*4.6+j*2.1+(k>0?1.3:0))*am*(.18+u*.75);P.push([px,py]);px+=Math.sin(a)*L/n;py-=Math.cos(a)*L/n}ocTube(P,44-j*6,11,C,{side:k,lw:4.2})}
  ctx.save();ctx.beginPath();ctx.rect(-40,-60,W+80,302);ctx.clip();
  const sc=(ch?1.1+Math.sin(t*16)*.02:1)*(hit?.95:1);
  tdArt(x,178+by,g=>{
    SP(g,"M-92 70C-124 34 -128 -30 -104 -74C-84 -112 -44 -130 0 -130C44 -130 84 -112 104 -74C128 -30 124 34 92 70Z",C.b,5.2);
    SF(g,"M94 66C122 32 125 -28 102 -72C92 -92 76 -108 58 -117C82 -78 92 -20 66 66Z",C.d);SF(g,"M-84 -72C-70 -100 -42 -115 -12 -118C-40 -104 -62 -86 -70 -62C-74 -52 -90 -58 -84 -72Z",C.l);
    for(const [a,b,r] of [[-20,-98,8],[14,-104,6],[34,-106,7],[-58,-94,5]])SF(g,SE(a,b,r,r*.75),C.d);
    if(p>=2&&!won){SF(g,"M-96 -4C-104 10 -98 26 -88 24C-86 34 -76 30 -78 18C-72 6 -88 -12 -96 -4Z","#4a3a6e")}
    if(p>=3){SL(g,"M52 -64L70 -34M50 -46L70 -54",SI,4)}
    // face
    const lx=clamp((640-x)/60,-6,6);
    if(st||ko){for(const k of[-1,1])SL(g,`M${k*46-15} -62L${k*46+15} -34M${k*46+15} -62L${k*46-15} -34`,SI,7)}
    else{g.save();g.translate(0,-27);for(const k of[-1,1]){SP(g,SE(k*46,-20,25,ch?30:26),"#fffdf8",4.2);g.save();g.translate(lx,0);SF(g,SE(k*46,-15,11,14),SI);SF(g,SE(k*46-4,-22,4.4,5),"#fff");g.restore();if(mad)SP(g,k<0?"M-74 -44C-58 -56 -32 -44 -20 -28L-24 -34C-38 -44 -56 -50 -74 -44Z":"M74 -44C58 -56 32 -44 20 -28L24 -34C38 -44 56 -50 74 -44Z",C.d,2)}
      SL(g,mad?"M-78 -54L-22 -32M78 -54L22 -32":"M-68 -54C-58 -62 -42 -62 -32 -56M68 -54C58 -62 42 -62 32 -56",SI,7.4);g.restore()}
    SF(g,SE(-74,-8,14,8.5),p>=3||ch?"#ff9a8a":"#ff9fc0");SF(g,SE(74,-8,14,8.5),p>=3||ch?"#ff9a8a":"#ff9fc0");
    ocMouth(g,C,now,ch?1:s&&s.W&&s.W.some(q=>q.a>now)?.9:eat?1:hit?.9:st||ko?.25:p===1?.3:.5,eat);
    // the crown (it flies off at the end)
    if(!ko){g.save();g.translate(50,-112);g.rotate(.34);SP(g,"M-28 12L-33 -20L-15 -6L0 -30L15 -6L33 -20L28 12Z","#ffcf3d",4);SF(g,"M-27 4L27 4L28 11L-28 11Z","#eeb035");SF(g,SE(0,-2,5,5),"#ff7a70");g.restore()}
  },sc);
  if(st&&!won)for(let i=0;i<4;i++){const a=t*3+i*1.57;tdArt(x+Math.cos(a)*92,74+Math.sin(a)*16,g=>SP(g,SSTAR(0,0,13,.48),"#ffd35c",3))}
  if(p>=3&&!st&&!won)for(const k of[-1,1])for(let i=0;i<2;i++){const u=(t*1.3+i*.5)%1;ocPuff(x+k*(98+u*34),96-u*34,8+u*12,(1-u)*.8,"#fff")}
  if(wt>0)for(let i=0;i<8;i++){const u=(t*1.2+i/8)%1;ctx.globalAlpha=1-u;inkC(x-90+i*26,232-u*60,7+i%3*3,"#e6f6ff",2.4);ctx.globalAlpha=1}
  ctx.restore();
  ctx.strokeStyle=ocMood()[3];ctx.lineWidth=5;ctx.lineCap="round";for(let i=0;i<6;i++){ctx.beginPath();ctx.arc(x-130+i*52,234+Math.sin(t*4+i)*2,20,3.5,5.9);ctx.stroke()}}

// ---------- arms on the deck ----------
function ocPts(L,cur,sw){const P=[],n=Math.max(4,Math.ceil(L/26));for(let i=0;i<=n;i++){const u=i/n;P.push([Math.sin(u*3.1+.3)*cur+(u>.86?(u-.86)*sw:0),L*u])}return P}
function ocDrawArm(q,now){const u=q.dn?1-clamp((now-q.dn)/400,0,1):clamp((now-q.a)/130,0,1),L=Math.max(30,(q.l+26)*u),w=OC.LW*.7,age=now-q.a,C=q.hi&&now-q.hi<70?OC_HIT:q.g?OC_GRAB:ocSkin(),wig=q.p?Math.sin(now*.012)*5:q.dn?Math.sin(now*.05)*8:0;
  ctx.save();if(q.d===0)ctx.translate(q.c,OC.Y0-26);else if(q.d>0){ctx.translate(OC.X0-26,q.c-8);ctx.rotate(-Math.PI/2)}else{ctx.translate(OC.X1+26,q.c-8);ctx.rotate(Math.PI/2)}
  ocTube(ocPts(L,5+wig,q.i%2?46:-46),w*1.12,w*.5,C,{side:q.i%2?1:-1,pow:1.3,sh:q.d===0?[9,7]:q.d>0?[-7,9]:[7,-9]});ctx.restore();
  // the thump
  const tp=ocTip(q);if(age<360){const v=age/360;for(let i=0;i<5;i++){const a=i*1.26+q.i;ocPuff(tp.x+Math.cos(a)*(30+v*46),tp.y+Math.sin(a)*(18+v*30),12*(1-v*.5),1-v)}ctx.strokeStyle="#fffdf8";ctx.globalAlpha=1-v;ctx.lineWidth=5;ctx.beginPath();ctx.ellipse(tp.x,tp.y,30+v*56,20+v*36,0,0,7);ctx.stroke();ctx.globalAlpha=1}
  if(!q.dn&&!q.m){const m=Math.max(q.p?3:2,2+Math.ceil(ocN()/3));ocBar(tp.x,tp.y+38,58,q.h/m,q.p?"#ff5a6e":"#ffd35c",11);if(q.p){const b=Math.sin(now*.012)*4;ctx.textAlign="center";outlined(ctx,"SOS",tp.x,tp.y-98+b,"#ff5a6e",28,FONT_D,7)}}}
function ocDrawSweep(q){const x=ocSwX(q),T0=OC.Y0-46,L=OC.Y1-T0+22,P=[];for(let i=0;i<=18;i++){const u=i/18;P.push([x-q.d*Math.sin(u*2.9)*44+(u>.88?q.d*(u-.88)*150:0),T0+L*u])}
  for(let i=0;i<7;i++){const y=OC.Y0+30+i*62,k=(performance.now()*.004+i*.31)%1;ocPuff(x-q.d*(52+k*60),y+Math.sin(i*9)*8,9*(1-k*.6),(1-k)*.85,"#e6f6ff")}
  ocTube(P,74,34,ocSkin(),{side:-q.d,sh:[-q.d*4,14]})}
function ocDrawRail(q,now){const x=q.sd<0?OC.X0-58:OC.X1+58,up=q.h<=0,C=q.hi&&now-q.hi<70?OC_HIT:OC_SKIN[3],k=up?0:Math.sin(now*.011)*4,P=[];
  if(up){for(let i=0;i<=8;i++){const u=i/8;P.push([x-q.sd*u*38,540-u*70-Math.sin(u*3)*14])}ctx.globalAlpha=.75;ocTube(P,40,14,C,{side:q.sd});ctx.globalAlpha=1;return}
  for(let i=0;i<=20;i++){const u=i/20,a=u<.62?0:(u-.62)/.38;P.push([x-q.sd*(Math.min(u,.62)/.62*132+Math.sin(a*3.4)*30)-q.sd*k*u,462-Math.sin(Math.min(1,u/.62)*3.14)*26+(1-Math.cos(a*3.4))*27])}
  ocTube(P,72,24,C,{side:q.sd,sh:[0,12]});for(const y of[436,492])tdArt(q.sd<0?OC.X0-18:OC.X1+18,y,g=>SL(g,"M-8 -8L-2 2L-9 8M4 -9L8 1L3 9",SI,3));
  ocBar(x-q.sd*96,406,104,q.h/q.m,"#ffd35c",15);const b=Math.sin(now*.01)*6;tdArt(x-q.sd*96,374+b,g=>SP(g,"M-14 -11L14 -11L0 13Z","#ffcf3d",3.6))}

// ---------- things on the ship ----------
function ocDrawCannon(k){const s=G.oc,on=s&&s.cn[k.cn],now=Date.now(),sh=s&&s.sh.find(z=>z.c===k.cn),a=sh?now-sh.t:1e9,rec=a<260?Math.sin(a/260*3.14)*12:0;
  if(ocEaten()===k.cn){tdArt(k.x,k.y,g=>{SP(g,"M-34 16L-30 -10L-20 4L-10 -14L0 2L10 -12L18 4L30 -8L34 16Z","#b98a5c",3.4);SP(g,SE(-26,14,10,10),"#8a5a3a",3.4);SL(g,"M-26 6L-26 22M-34 14L-18 14",SI,2.4);SL(g,"M10 8L24 20",SI,3)});return}
  tdArt(k.x,k.y+rec,g=>{SP(g,"M-27 -2L27 -2L31 20L-31 20Z","#b98a5c",3.8);SF(g,"M-30 13L30 13L31 19L-31 19Z","#8a5a3a");
    SP(g,"M-21 12C-23 -8 -18 -40 -16 -56L16 -56C18 -40 23 -8 21 12C14 23 -14 23 -21 12Z","#6d6a80",4);SF(g,"M9 -52L14 -52C16 -36 20 -8 18 10C15 15 11 17 7 18C12 -6 11 -32 9 -52Z","#565368");SF(g,"M-13 -50L-9 -50C-11 -34 -13 -14 -13 2L-17 2C-17 -14 -15 -34 -13 -50Z","#9b97b2");
    SP(g,"M-20 -64L20 -64L19 -50L-19 -50Z","#ffcf3d",3.6);SP(g,"M-21 -12L21 -12L21.5 -3L-21.5 -3Z","#ffcf3d",3);SF(g,SE(0,-61,12,4),"#2f2b3a");SF(g,SSTAR(0,-31,9,.45),"#ffcf3d");
    for(const x of[-30,30]){SP(g,SE(x,13,11,13),"#94623c",3.8);SP(g,SE(x,13,4,5),"#ffcf3d",2.4)}});
  if(a<200){const v=a/200;tdArt(k.x,k.y-78,g=>SP(g,OSPK(0,0,34,.5,8),"#ffd35c",4),.7+v*.7);tdArt(k.x,k.y-78,g=>SF(g,OSPK(0,0,18,.55,8),"#fffdf8"),.7+v*.7)}
  if(a<700)for(let i=0;i<4;i++){const v=a/700;ocPuff(k.x+(i-1.5)*(14+v*20),k.y-76-v*30-(i%2)*8,11+v*9,(1-v)*.9)}
  if(on){const b=Math.sin(now*.008)*4,ok=s&&Math.abs(ocHead(s)-OC.CN[k.cn])<150;tdArt(k.x+15,k.y+2,g=>{SL(g,"M0 0C6 -6 12 -4 14 -12",SI,3.4)});tdArt(k.x+29,k.y-11,g=>SP(g,SSTAR(0,0,8,.45),Math.floor(now/90)%2?"#ff9a4d":"#ffd35c",2.4));
    tdArt(k.x-46,k.y-46+b,g=>SP(g,"M-14 6L0 -14L14 6L5 6L5 16L-5 16L-5 6Z",ok?"#5ef0c0":"#fffdf8",3.6),ok?1.15:.9)}}
function ocDrawCrate(k){tdArt(k.x,k.y,g=>{SP(g,"M-37 -26L37 -26L33 20L-33 20Z","#c98d55",4);SF(g,"M-34 6L34 6L33 18L-33 18Z","#a8713f");SL(g,"M-12 -24L-11 18M12 -24L11 18","#94623c",3);SP(g,"M-39 -18L39 -18L38 -9L-38 -9Z","#6d6a80",3)});
  for(const [a,b,r] of [[-22,-34,12],[2,-37,13],[25,-33,12],[-9,-49,12],[15,-50,11.5]])ocBallArt(k.x+a,k.y+b,r)}
function ocDrawHole(q,t){tdArt(q.x,q.y,g=>{SP(g,"M-36 2L-24 -8L-27 -19L-10 -14L-2 -23L8 -13L24 -19L23 -7L37 -1L26 8L28 18L10 14L0 22L-10 14L-27 18L-24 8Z","#8a5a3a",3.8);SP(g,SE(0,0,22,13),"#3f8fc6",3.2);SF(g,SE(-5,-3,9,4),"#8fd0f5")});
  const h=34+Math.sin(t*9+q.i)*6;ctx.save();ctx.translate(q.x,q.y);ctx.beginPath();ctx.moveTo(-7,0);ctx.quadraticCurveTo(-5,-h*.7,-13,-h);ctx.quadraticCurveTo(0,-h-13,13,-h);ctx.quadraticCurveTo(5,-h*.7,7,0);ctx.closePath();ctx.fillStyle="#9fd9fa";ctx.fill();ctx.strokeStyle=SI;ctx.lineWidth=3;ctx.stroke();ctx.restore();
  for(let i=0;i<5;i++){const u=(t*1.5+i/5)%1,k=(i-2)*13;ctx.globalAlpha=1-u*u;inkC(q.x+k*(.4+u),q.y-h+u*u*42-Math.sin(u*3.14)*16,5.5-u*2,"#cfeeff",2.2);ctx.globalAlpha=1}}
// "fix me": a hammer in a bubble bobbing over every hole, so nobody loses the ship to a leak they did not notice
function ocHoleTag(q){const y=q.y-84+Math.sin(Date.now()*.006+q.i)*5;tdArt(q.x,y,g=>SP(g,"M-23 -22L23 -22C28 -22 29 -20 29 -16L29 13C29 18 27 20 22 20L8 20L0 30L-8 20L-22 20C-27 20 -29 18 -29 13L-29 -16C-29 -20 -28 -22 -23 -22Z","#fffdf8",3.6));ctx.fillStyle="#000";ctx.textAlign="center";ctx.font=`31px ${FONT_D}`;ctx.fillText("🔨",q.x,y+10)}
function ocDrawInk(q,now){const v=now-q.a;
  if(v<0){const u=clamp(1+v/900,0,1);ctx.fillStyle=`rgba(52,34,84,${(.16+.38*u).toFixed(2)})`;ctx.beginPath();ctx.ellipse(q.x,q.y,OC.INK*(.3+.7*u),OC.INK*.71*(.3+.7*u),0,0,7);ctx.fill();ctx.strokeStyle="#6b46b0";ctx.lineWidth=4.5;ctx.setLineDash([11,8]);ctx.lineDashOffset=-now*.04;ctx.beginPath();ctx.ellipse(q.x,q.y,OC.INK,OC.INK*.71,0,0,7);ctx.stroke();ctx.setLineDash([]);ctx.lineDashOffset=0;return}
  const g0=Math.min(1,v/110);ctx.globalAlpha=clamp((4600-v)/700,0,1);tdArt(q.x,q.y,g=>{SP(g,"M-60 4C-70 -16 -42 -26 -34 -34C-22 -46 -4 -34 6 -42C22 -52 40 -38 40 -26C62 -26 72 -4 56 6C64 24 40 32 26 28C16 42 -8 40 -14 30C-30 40 -52 32 -48 18C-56 16 -62 12 -60 4Z","#43306b",3.6);SF(g,"M-40 -8C-36 -20 -22 -26 -10 -24C-22 -18 -28 -10 -30 -2C-32 4 -42 0 -40 -8Z","#7a63ad");SF(g,SE(20,-18,8,5),"#7a63ad");SF(g,SE(-62,-24,6,5),"#43306b");SF(g,SE(64,20,7,5),"#43306b")},.5+.5*g0+(v<240?Math.sin(v/240*3.14)*.12:0));ctx.globalAlpha=1}
function ocDrawInkShot(q,now,s){const u=1-(q.a-now)/900;if(u<=0||u>=1)return;const x0=ocHead(s);for(let i=3;i>=0;i--){const v=Math.max(0,u-i*.035),x=x0+(q.x-x0)*v,y=196+(q.y-196)*v-Math.sin(v*3.14)*150;if(i)ctx.globalAlpha=.55-.1*i;inkC(x,y,17-i*3.6,"#43306b",i?2:3.6);ctx.globalAlpha=1;if(!i){ctx.fillStyle="#7a63ad";ctx.beginPath();ctx.ellipse(x-5,y-6,5,3.6,-.6,0,7);ctx.fill()}}}
function ocDrawShot(z,now){const u=clamp((now-z.t)/520,0,1),x=OC.CN[z.c];for(let i=3;i>=1;i--){const v=Math.max(0,u-i*.06);ocPuff(x,OC.CY-60-(OC.CY-190)*v,9-i*1.6,.5)}ocBallArt(x,OC.CY-60-(OC.CY-190)*u,17-4*u)}
// slam shadow: soft while it follows, solid and spiky when locked
function ocDrawAim(q,c,now){const r=ocRect(Object.assign({},q,{c})),y0=Math.max(r.y,OC.Y0-8),x0=Math.max(r.x,OC.X0-12),ww=Math.min(r.x+r.w,OC.X1+12)-x0,hh=r.h-(y0-r.y),u=clamp((now-q.b0)/(q.a-q.b0),0,1),lk=now>=q.lk||!q.tk,A=q.g?"110,70,225":"232,54,66",B=q.g?"#8c6bf0":"#ff5a6e";
  ctx.save();roundRect(ctx,x0,y0,ww,hh,30);ctx.fillStyle=`rgba(${A},${lk?.4+.24*u:.14+.18*u})`;ctx.fill();ctx.save();ctx.clip();ctx.strokeStyle=`rgba(${A},${lk?.6:.22})`;ctx.lineWidth=11;const o=(now*.05)%44;ctx.beginPath();const D=ww+hh;for(let k=-hh-44+o;k<D;k+=44){ctx.moveTo(x0+k,y0+hh+6);ctx.lineTo(x0+k+hh+12,y0-6)}ctx.stroke();ctx.restore();
  roundRect(ctx,x0,y0,ww,hh,30);ctx.setLineDash(lk?[]:[15,10]);ctx.strokeStyle=lk?"#fffdf8":B;ctx.lineWidth=lk?9:4.5;ctx.stroke();ctx.setLineDash([]);if(lk){ctx.strokeStyle=B;ctx.lineWidth=5;ctx.stroke();if(!q.m){const e=ocTip(Object.assign({},q,{c}));ctx.textAlign="center";outlined(ctx,"!",e.x,e.y+18,"#ffcf3d",50,FONT_D,8)}}ctx.restore()}
function ocDrawSweepWarn(q,now){const u=clamp((now-q.b0)/(q.a-q.b0),0,1),x=q.d>0?OC.X0+34:OC.X1-34;ctx.fillStyle=`rgba(232,54,66,${(.16+.34*u).toFixed(2)})`;ctx.fillRect(q.d>0?OC.X0-12:OC.X1-88,OC.Y0-8,100,OC.Y1-OC.Y0+12);for(let i=0;i<5;i++)tdArt(x+q.d*((performance.now()*.14+i*9)%38),OC.Y0+45+i*88,g=>SP(g,"M-20 -22L4 -22L22 0L4 22L-20 22L-4 0Z","#ffcf3d",3.8),q.d,1)}
function ocDrawFinal(s,now,t){const F=s.fin,u=s.won?1:clamp(F.q/1.4,0,1),full=(F.n|0)>=(F.need|0);
  ctx.save();ctx.translate(OC.FX,OC.FY);ctx.fillStyle=full?"rgba(94,240,192,.34)":"rgba(255,211,92,.32)";ctx.beginPath();ctx.ellipse(0,0,OC.FR,OC.FR*.8,0,0,7);ctx.fill();ctx.lineWidth=12;ctx.strokeStyle=SI;ctx.stroke();ctx.lineWidth=7;ctx.strokeStyle="#fffdf8";ctx.stroke();if(u>0){ctx.strokeStyle="#ff9a4d";ctx.lineWidth=9;ctx.beginPath();ctx.ellipse(0,0,OC.FR,OC.FR*.8,0,-1.57,-1.57+6.283*u);ctx.stroke()}ctx.restore();
  if(s.won)return;for(let i=0;i<4;i++){const a=i*1.571,k=OC.FR+34+Math.sin(t*6)*7;tdArt(OC.FX+Math.cos(a)*k,OC.FY+Math.sin(a)*k*.8,g=>{g.rotate(a+3.1416);SP(g,"M-14 -14L12 0L-14 14L-7 0Z","#ffcf3d",3.4)})}
  // the golden ball everybody lights together
  const b=1+Math.sin(t*8)*.03+u*.16;tdArt(OC.FX,OC.FY-20,g=>{SP(g,SE(0,0,36,36),"#ffcf3d",4.6);SF(g,"M22 -26C38 -8 36 20 14 32C26 14 28 -8 22 -26Z","#eeb035");SF(g,SE(-13,-15,9,6,-.6),"#fff6d0");SF(g,SSTAR(0,2,15,.45),"#fffdf8");SL(g,"M18 -31C24 -42 34 -40 36 -50",SI,5)},b);tdArt(OC.FX+37*b,OC.FY-20-52*b,g=>SP(g,SSTAR(0,0,12+u*8,.45),Math.floor(t*12)%2?"#ff7a70":"#ffd35c",3));
  ctx.textAlign="center";outlined(ctx,`${F.n|0}/${F.need|0}`,OC.FX,OC.FY+72,full?"#5ef0c0":"#fff",34,FONT_D,7)}
// the last shot: up it goes, white flash, crown lands on deck
function ocDrawWin(s,now,t){const a=now-(s.won-2600),hx=ocHead(s);if(a<520){const u=a/520,x=OC.FX+(hx-OC.FX)*u,y=OC.FY-20+(150-OC.FY)*u-Math.sin(u*3.14)*40;for(let i=4;i>0;i--)ocPuff(x-(hx-OC.FX)*.05*i,y+18*i,22-i*3,.6,"#ffe9a8");tdArt(x,y,g=>{SP(g,SE(0,0,36,36),"#ffcf3d",4.6);SF(g,SSTAR(0,2,15,.45),"#fffdf8")},1.1-u*.3);return}
  const v=(a-520)/620;if(v<1){tdArt(hx,150,g=>SP(g,OSPK(0,0,120,.55,12),"#ffd35c",6),.5+v*1.1);tdArt(hx,150,g=>SF(g,OSPK(0,0,76,.6,12),"#fffdf8"),.5+v*1.1);ctx.fillStyle=`rgba(255,253,248,${((1-v)*.6).toFixed(2)})`;ctx.fillRect(0,-20,W,H+40)}
  const c=clamp((a-560)/950,0,1),x=hx+50+(OC.FX-hx-50)*c,y=70+(OC.FY-110)*c-Math.sin(c*3.14)*150+(c>=1?-Math.abs(Math.sin((a-1510)*.009))*26*Math.max(0,1-(a-1510)/700):0);tdArt(x,y,g=>{g.rotate(c<1?c*12.57:0);SP(g,"M-40 20L-47 -26L-22 -8L0 -42L22 -8L47 -26L40 20Z","#ffcf3d",5);SF(g,"M-39 8L39 8L40 18L-40 18Z","#eeb035");SF(g,SE(0,0,7,7),"#ff7a70");SF(g,SE(-24,2,4,4),"#8fc4ff");SF(g,SE(24,2,4,4),"#8fc4ff")})}

// ---------- three little pictures while the count runs ----------
function howTo(cards){if(G.ph!=="play"||Date.now()>=G.st||G.hw===0)return;const w=236,g=22,n=cards.length,x0=W/2-(n*w+(n-1)*g)/2,y=506;ctx.save();if(document.querySelector(".touch")){const sv=!tdOn(),k=sv?Math.min(.9,782/(n*w+(n-1)*g)):.9;ctx.translate((sv?246:34)-x0*k,(y+182)*(1-k)-8);ctx.scale(k,k)} // phones: clear of the buttons
  cards.forEach((c,i)=>{const x=x0+i*(w+g);inkR(x,y,w,182,20,"#fffdf8",4.5);inkR(x+10,y+10,w-20,122,14,c.bg,3);ctx.save();ctx.beginPath();ctx.rect(x+12,y+12,w-24,118);ctx.clip();ctx.translate(x+w/2,y+74);c.d();ctx.restore();ctx.textAlign="center";ctx.fillStyle=SI;ctx.font=`25px ${FONT_D}`;const tw=ctx.measureText(c.t).width;if(tw>w-18)ctx.font=`${Math.floor(25*(w-18)/tw)}px ${FONT_D}`;ctx.fillText(c.t,x+w/2,y+164)});ctx.restore()}
function ocHowTo(t){const mini=(x,y,k,fn)=>tdArt(x,y,fn,k),arrow=x=>tdArt(x,0,g=>SP(g,"M-12 -8L2 -8L2 -17L17 0L2 17L2 8L-12 8Z","#ffcf3d",3.2)),b=Math.sin(t*5)*3;
  howTo([{t:"줍고 · 넣고 · 발사",bg:"#cfeaff",d(){ctx.save();ctx.scale(.62,.62);ocDrawCrate({x:-118,y:34});ocDrawCannon({x:0,y:50,cn:-2});ctx.restore();arrow(-38);arrow(40);mini(84,30+b,.42,g=>{SP(g,"M-92 70C-124 34 -128 -30 -104 -74C-84 -112 -44 -130 0 -130C44 -130 84 -112 104 -74C128 -30 124 34 92 70Z","#b48be6",8);for(const k of[-1,1]){SP(g,SE(k*40,-20,25,26),"#fffdf8",6);SF(g,SE(k*40,-15,11,14),SI)}SP(g,SE(0,30,32,24),"#dcc6fa",6);SF(g,SE(0,31,13,10),"#7a2f4a")})}},
    {t:"꾹 = 구멍 막기",bg:"#f2d9ae",d(){ctx.save();ctx.scale(1.15,1.15);ocDrawHole({x:-30,y:26,i:1},t);ctx.restore();tdArt(48,-6+Math.abs(b)*3,g=>{g.rotate(.5+b*.06);SP(g,"M-5 -8L5 -8L5 44L-5 44Z","#c98d55",3.6);SP(g,"M-25 -26L25 -26L25 -6L-25 -6Z","#8f94a5",4)})}},
    {t:"그림자 = 피하기",bg:"#f2d9ae",d(){ctx.fillStyle="rgba(232,54,66,.42)";roundRect(ctx,-86,-52,60,104,18);ctx.fill();ctx.strokeStyle="#ff5a6e";ctx.lineWidth=4;ctx.stroke();tdArt(-10,8,g=>SP(g,"M-12 -8L2 -8L2 -17L17 0L2 17L2 8L-12 8Z","#ffcf3d",3.2));drawChar(ctx,{x:44-PW/2+b,y:22-PH/2,f:1,s:"ok",color:me.color,hat:me.hat,eye:me.eye,name:"",og:1,moving:1,sp:-1e9,noSh:1},t)}},
    {t:"다리 때려 친구 구출",bg:"#cfeaff",d(){const P=[];for(let i=0;i<=12;i++){const u=i/12;P.push([-104+u*150,-6+Math.sin(u*4)*12])}ocTube(P,42,18,OC_GRAB,{});tdArt(72,-2+b,g=>SP(g,OSPK(0,0,27,.5,8),"#ffd35c",4));tdArt(72,-2+b,g=>SF(g,OSPK(0,0,13,.55,8),"#fffdf8"))}}])}
