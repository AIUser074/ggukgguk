"use strict";
// ---------- 🏎️ 꾹꾹 카트: top-down kart racing (마리오카트 style) ----------
// 3 laps on a random track. ↑ gas, ←→ steer, hold Space while turning to drift (sparks: blue → orange, let go for a boost),
// E fires the item from the "?" boxes. Items depend on your place: the further back, the better they get.
// Each kart drives itself on its own screen; the host keeps laps, item boxes, bananas and shells, and hands out hits.
XKEYS.push("kt");XTOPICS.push("kbx","kus","kbn","ksr");
const KT={HW:130,WALL:200,LAPS:3,MS:520,ACC:640,BRK:1200,DRAG:260,REV:170,OFF:240,BOX:3000,CUT:30000,STEP:14};
// every track: its own look (ground pattern, road, curbs, barrier, scenery), road width, and patches (ice / sand / oil…).
// Laps come from the length: short tracks get more laps, long ones fewer, so a race is always about the same length.
const KT_TRACKS=[
  {id:"circuit",n:"🏁 꾹꾹 서킷",pts:[[900,2400],[1900,2420],[2800,2350],[3250,2000],[3250,1500],[2850,1250],[2350,1400],[1950,1750],[1450,1700],[1200,1300],[1450,850],[2150,720],[2800,720],[3300,500],[2900,230],[1500,300],[700,500],[450,1100],[450,1800],[550,2250]],
    th:{bg:"#5aa84a",bg2:"#4e9a40",pat:"checker",run:"#7cc464",road:"#5a5e6e",road2:"#666a7a",curbA:"#ff4a5a",curbB:"#ffffff",wallA:"#2a2a36",wallB:"#ff5a6e",line:"rgba(255,255,255,.7)",decor:["tree"]}},
  {id:"beach",n:"🏖️ 해변 코스",pts:[[800,2300],[1600,2450],[2500,2350],[3100,2050],[3000,1500],[2400,1570],[1900,1900],[1400,1800],[1350,1300],[1850,1000],[2650,970],[3200,850],[3150,350],[2300,300],[1400,450],[700,350],[380,800],[700,1300],[420,1850]],
    th:{bg:"#3ab0e0",bg2:"#5ac4ee",pat:"waves",run:"#f2d69a",road:"#c8a066",road2:"#d4ae76",curbA:"#ff8a3a",curbB:"#fff4d8",wallA:"#7a5a3a",wallB:"#c89a5a",line:"rgba(255,255,255,.55)",decor:["palm","palm","rock"]}},
  {id:"rainbow",n:"🌈 무지개 로드",fall:1,pts:[[1000,2400],[2200,2450],[3100,2200],[3200,1600],[2600,1400],[2000,1700],[1400,1500],[1500,1000],[2300,900],[3000,800],[3100,350],[2000,300],[900,350],[450,800],[800,1300],[450,1900]],
    th:{bg:"#120a2a",bg2:"#1e1240",pat:"stars",road:"#2a1e4a",line:"rgba(255,255,255,.8)",rainbow:1}},
  {id:"snow",n:"❄️ 눈꽃 고개",pts:[[600,2600],[2400,2600],[3300,2400],[3400,1900],[2600,1800],[1400,1700],[900,1300],[1500,950],[2700,900],[3300,600],[2800,250],[1200,250],[500,700],[400,1800]],zone:"ice",
    th:{bg:"#eaf3fb",bg2:"#dbe9f5",pat:"snow",run:"#f6fbff",road:"#8a9cb2",road2:"#96a8be",curbA:"#4a8ae0",curbB:"#ffffff",wallA:"#b8cde0",wallB:"#ffffff",line:"rgba(255,255,255,.75)",decor:["pine","pine","snowman"]}},
  {id:"desert",n:"🏜️ 사막 협곡",pts:[[1000,3480],[3125,3600],[5000,3240],[5375,2160],[4750,1320],[5250,600],[3750,360],[2500,960],[1625,480],[625,960],[875,2040],[500,2880]],zone:"sand",
    th:{bg:"#e8c27a",bg2:"#dcb46a",pat:"dunes",run:"#f0d29a",road:"#b0703e",road2:"#ba7a48",curbA:"#d04a2a",curbB:"#fff0d0",wallA:"#6a4a2a",wallB:"#a07040",line:"rgba(255,240,210,.6)",decor:["cactus","cactus","rock"]}},
  {id:"city",n:"🌃 네온 시티",pts:[[400,2140],[660,2400],[1340,2400],[1860,2400],[2640,2400],[2900,2140],[2900,1660],[2900,1140],[2900,660],[2640,400],[2160,400],[1900,660],[1900,1240],[1640,1500],[1360,1500],[1100,1240],[1100,660],[840,400],[660,400],[400,660],[400,1140],[400,1660]],hw:125,zone:"oil",
    th:{bg:"#1a1a2e",bg2:"#22223a",pat:"city",run:"#2a2a40",road:"#30303e",road2:"#363646",curbA:"#ff3ac8",curbB:"#3af0ff",wallA:"#0a0a14",wallB:"#ff3ac8",line:"rgba(255,220,60,.8)",decor:["building","building","building"]}},
  {id:"candy",n:"🍭 캔디 랜드",pts:[[500,1700],[1400,1800],[2200,1600],[2350,1000],[1850,850],[2150,380],[1450,250],[1100,700],[650,320],[250,600],[350,1250]],zone:"choco",
    th:{bg:"#ffd6ec",bg2:"#ffc8e4",pat:"dots",run:"#fff0f8",road:"#7a4a2e",road2:"#86563a",curbA:"#ff3a5a",curbB:"#ffffff",wallA:"#ff8ac8",wallB:"#ffffff",line:"rgba(255,230,200,.6)",decor:["lolly","lolly","cupcake"]}},
  {id:"volcano",n:"🌋 용암 화산",fall:1,pts:[[800,2300],[2000,2450],[3000,2200],[3100,1600],[2500,1350],[2900,850],[2600,350],[1700,450],[1500,1000],[1000,1250],[500,900],[400,1700]],hw:115,
    th:{bg:"#2a1210",bg2:"#3a1a14",pat:"lava",road:"#4a3c3c",road2:"#544646",line:"rgba(255,180,90,.6)",edge:"#ff7a2a",decor:[]}},
  {id:"toy",n:"🧸 장난감 방",pts:[[500,1250],[1200,1350],[1900,1250],[2000,800],[1900,400],[1200,300],[800,500],[500,350],[300,800]],hw:115,
    th:{bg:"#c8945a",bg2:"#b8844a",pat:"wood",run:"#e0c090",road:"#3a6ad0",road2:"#4676dc",curbA:"#ffcf3d",curbB:"#ff4a5a",wallA:"#5a3a1a",wallB:"#ffcf3d",line:"rgba(255,255,255,.8)",decor:["block","block","duck"]}},
  {id:"jungle",n:"🌴 정글 탐험",pts:[[840,3480],[2160,3600],[3120,3120],[4080,3480],[4800,3000],[4560,2160],[4920,1320],[4200,600],[3120,960],[2400,480],[1320,600],[600,1320],[1080,2160],[600,2880]],zone:"mud",
    th:{bg:"#2e6a2a",bg2:"#286024",pat:"checker",run:"#4a8a3a",road:"#8a6a3a",road2:"#94744a",curbA:"#5a3a1a",curbB:"#c8a060",wallA:"#3a2410",wallB:"#7a5a30",line:"rgba(255,240,200,.35)",decor:["tree","palm","tree","bush"]}},
  {id:"haunted",n:"👻 유령 저택",pts:[[700,2200],[1600,2300],[2300,1900],[3000,2200],[3200,1500],[2600,1100],[3000,500],[2000,300],[1400,700],[800,400],[400,1000],[800,1500],[400,1900]],
    th:{bg:"#1e1630",bg2:"#241a3a",pat:"checker",run:"#2e2442",road:"#3a3448",road2:"#423c52",curbA:"#9a5aff",curbB:"#1a1424",wallA:"#0a0810",wallB:"#5a4a6a",line:"rgba(200,180,255,.45)",decor:["tomb","tomb","deadtree"],ghosts:1}}];
const KT_ZONE={ice:{c:"rgba(200,240,255,.75)",e:"#ffffff",n:"빙판"},sand:{c:"rgba(230,190,110,.85)",e:"#c89a5a",n:"모래"},oil:{c:"rgba(20,10,30,.8)",e:"#7a3aff",n:"기름"},
  choco:{c:"rgba(90,50,30,.9)",e:"#5a3018",n:"초코"},mud:{c:"rgba(90,60,30,.85)",e:"#4a3018",n:"진흙"}};
const KT_ITEMS={mush:{i:"🍄",n:"버섯"},mush3:{i:"🍄",n:"버섯 x3"},ban:{i:"🍌",n:"바나나"},green:{i:"🟢",n:"초록 등껍질"},red:{i:"🔴",n:"빨간 등껍질"},bomb:{i:"💣",n:"폭탄"},star:{i:"⭐",n:"스타"},light:{i:"⚡",n:"번개"},web:{i:"🕸️",n:"거미줄"}};
const ktWrap=a=>{while(a>Math.PI)a-=Math.PI*2;while(a<-Math.PI)a+=Math.PI*2;return a};

// a smooth closed loop through the control points
function ktSpline(P){const X=[],Y=[],n=P.length;for(let i=0;i<n;i++){const p0=P[(i-1+n)%n],p1=P[i],p2=P[(i+1)%n],p3=P[(i+2)%n],m=Math.max(4,Math.round(Math.hypot(p2[0]-p1[0],p2[1]-p1[1])/KT.STEP));
    for(let k=0;k<m;k++){const t=k/m,t2=t*t,t3=t2*t,f=(a,b,c,d)=>.5*(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3);X.push(f(p0[0],p1[0],p2[0],p3[0]));Y.push(f(p0[1],p1[1],p2[1],p3[1]))}}
  // start the lap in the middle of the straightest stretch so the grid isn't on a bend
  {const n=X.length,ang=i=>Math.atan2(Y[(i+1)%n]-Y[i],X[(i+1)%n]-X[i]);let best=0,bs=1e9;for(let i=0;i<n;i+=3){let c=0;for(let k=-160;k<40;k+=4){const a=((i+k)%n+n)%n,b=(a+4)%n;c+=Math.abs(ktWrap(ang(b)-ang(a)))}if(c<bs){bs=c;best=i}}
    X.push(...X.splice(0,best));Y.push(...Y.splice(0,best))}
  const N=X.length,TX=[],TY=[];for(let i=0;i<N;i++){const a=(i+1)%N,b=(i-1+N)%N,dx=X[a]-X[b],dy=Y[a]-Y[b],l=Math.hypot(dx,dy)||1;TX.push(dx/l);TY.push(dy/l)}
  return{X,Y,TX,TY,N}}
function ktNear(T,x,y,hint){let bi=0,bd=1e18;const scan=(a,b)=>{for(let k=a;k<=b;k++){const i=((k%T.N)+T.N)%T.N,d=(T.X[i]-x)**2+(T.Y[i]-y)**2;if(d<bd){bd=d;bi=i}}};
  if(hint!=null){scan(hint-45,hint+45);if(bd>(KT.WALL+260)**2)scan(0,T.N-1)}else scan(0,T.N-1);return bi}
const ktLat=(T,i,x,y)=>(x-T.X[i])*-T.TY[i]+(y-T.Y[i])*T.TX[i];
const ktPt=(T,i,l)=>{i=((i%T.N)+T.N)%T.N;return{x:T.X[i]-T.TY[i]*l,y:T.Y[i]+T.TX[i]*l,a:Math.atan2(T.TY[i],T.TX[i])}};

function ktMap(R){const tr=KT_TRACKS[Math.floor(R()*KT_TRACKS.length)],th=tr.th;
  // fit the map around the track
  const xs=tr.pts.map(p=>p[0]),ys=tr.pts.map(p=>p[1]),ox=460-Math.min(...xs),oy=460-Math.min(...ys),pts=tr.pts.map(p=>[p[0]+ox,p[1]+oy]);
  const MW=Math.max(...xs)+ox+460,MH=Math.max(...ys)+oy+460;
  KT.HW=tr.hw||130;KT.WALL=KT.HW+70;const T=ktSpline(pts),N=T.N;KT.LAPS=tr.laps||clamp(Math.round(38000/(N*KT.STEP)),2,6);
  const boxes=[],pads=[],decor=[],zones=[];let bi=0;
  const nb=N*KT.STEP>12000?3:2;for(let k=0;k<nb;k++){const u=.14+k*(.8/nb);for(const l of [-.68,-.34,0,.34,.68]){const p=ktPt(T,Math.floor(u*N),l*KT.HW);boxes.push({i:bi++,x:p.x,y:p.y})}}
  const np=Math.max(3,Math.round(N*KT.STEP/3400));for(let k=0;k<np;k++){const i=Math.floor(((k+.25)/np+(R()-.5)*.04)*N),l=(R()-.5)*KT.HW,p=ktPt(T,i,l);pads.push({i,l,x:p.x,y:p.y,a:p.a})}
  if(tr.zone){const nz=Math.max(3,Math.round(N*KT.STEP/2600));for(let k=0;k<nz;k++){const i=Math.floor(((k+.6)/nz+(R()-.5)*.05)*N),l=(R()-.5)*KT.HW*1.1,p=ktPt(T,i,l);
    if(boxes.some(b=>Math.hypot(b.x-p.x,b.y-p.y)<160)||pads.some(b=>Math.hypot(b.x-p.x,b.y-p.y)<160))continue;zones.push({x:p.x,y:p.y,r:55+R()*35,a:R()*3,k:tr.zone})}}
  // scenery outside the barriers
  if(th.decor&&th.decor.length){const want=Math.round(MW*MH/90000);for(let t=0;t<want*8&&decor.length<want;t++){const x=80+R()*(MW-160),y=80+R()*(MH-160);let ok=true;
    for(let i=0;i<N;i+=4)if((T.X[i]-x)**2+(T.Y[i]-y)**2<(KT.WALL+80)**2){ok=false;break}
    if(ok&&!decor.some(q=>Math.hypot(q.x-x,q.y-y)<130))decor.push({x,y,k:th.decor[Math.floor(R()*th.decor.length)],s:.8+R()*.5,p:R()*7})}decor.sort((a,b)=>a.y-b.y)}
  const path=new Path2D();path.moveTo(T.X[0],T.Y[0]);for(let i=1;i<N;i++)path.lineTo(T.X[i],T.Y[i]);path.closePath();
  const stars=[];for(let i=0;i<Math.round(MW*MH/38000);i++)stars.push({x:R()*MW,y:R()*MH,r:.6+R()*1.8,p:R()*7});
  const M={id:"kart",w:MW,h:MH,open:true,walls:[],rocks:[],bush:[],spots:[],noDark:1,void:th.bg,kt:{T,tr,boxes,pads,path,stars,decor,zones},
    spawn(){return ktGrid(M,Math.max(0,allPeers().indexOf(myPeer)))},
    floor(t){ktFloor(M,t)}};
  return M}
function ktGrid(M,k){const T=M.kt.T,row=Math.floor(k/2),side=k%2,p=ktPt(T,T.N-12-row*9,(side?.45:-.45)*KT.HW+(row%2?14:-14));return{x:p.x-PW/2,y:p.y-PH+8,a:p.a}}

// ---------- drawing the world ----------
function ktGround(th,t,x0,y0,VW,VH){ctx.fillStyle=th.bg;ctx.fillRect(x0-20,y0-20,VW+40,VH+40);const P=th.pat,c2=th.bg2;
  const grid=(s,f)=>{for(let y=Math.floor(y0/s)*s;y<y0+VH+s;y+=s)for(let x=Math.floor(x0/s)*s;x<x0+VW+s;x+=s)f(x,y)};
  if(P==="checker"){ctx.fillStyle=c2;grid(120,(x,y)=>{if(((x+y)/120)%2===0)ctx.fillRect(x,y,60,60)})}
  else if(P==="waves"){ctx.fillStyle=c2;grid(120,(x,y)=>{if(((x+y)/120)%2===0)ctx.fillRect(x,y,60,60)});ctx.strokeStyle="rgba(255,255,255,.35)";ctx.lineWidth=3;
    for(let y=Math.floor(y0/90)*90;y<y0+VH+90;y+=90){ctx.beginPath();for(let x=x0-40;x<x0+VW+40;x+=30){const yy=y+Math.sin(x*.02+t*2+y)*6;x===x0-40?ctx.moveTo(x,yy):ctx.lineTo(x,yy)}ctx.stroke()}}
  else if(P==="snow"){ctx.fillStyle=c2;grid(140,(x,y)=>{ctx.beginPath();ctx.ellipse(x+40+((y*7)%60),y+50,46,18,0,0,7);ctx.fill()})}
  else if(P==="dunes"){ctx.strokeStyle=c2;ctx.lineWidth=10;for(let y=Math.floor(y0/70)*70;y<y0+VH+70;y+=70){ctx.beginPath();for(let x=x0-40;x<x0+VW+40;x+=40){const yy=y+Math.sin(x*.008+y*.3)*22;x===x0-40?ctx.moveTo(x,yy):ctx.lineTo(x,yy)}ctx.stroke()}}
  else if(P==="city"){ctx.fillStyle=c2;grid(200,(x,y)=>ctx.fillRect(x+12,y+12,176,176));ctx.fillStyle="rgba(255,220,60,.25)";grid(200,(x,y)=>{ctx.fillRect(x,y+98,12,4);ctx.fillRect(x+98,y,4,12)})}
  else if(P==="dots"){ctx.fillStyle=c2;grid(90,(x,y)=>{ctx.beginPath();ctx.arc(x+((y/90)%2)*45,y,9,0,7);ctx.fill()})}
  else if(P==="lava"){grid(160,(x,y)=>{const ph=Math.sin(t*1.5+x*.01+y*.013);ctx.strokeStyle=`rgba(255,${90+ph*40|0},30,${.35+.25*ph})`;ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(x,y+40);ctx.lineTo(x+60,y+70);ctx.lineTo(x+90,y+30);ctx.lineTo(x+150,y+80);ctx.stroke()})}
  else if(P==="wood"){for(let y=Math.floor(y0/80)*80;y<y0+VH+80;y+=80){ctx.fillStyle=(y/80)%2?c2:th.bg;ctx.fillRect(x0-20,y,VW+40,80);ctx.fillStyle="rgba(0,0,0,.12)";ctx.fillRect(x0-20,y,VW+40,3);
      for(let x=Math.floor(x0/400)*400+((y/80)%3)*130;x<x0+VW+400;x+=400)ctx.fillRect(x,y,3,80)}}
  else if(P==="stars"){}}
// the camera turns with the kart: scenery is drawn from straight above and stays fixed to the ground (a side view would have to keep turning to stand upright)
function ktTopArt(q){const v=n=>Math.floor(q.p*3)%n,ring=(n,fn)=>{for(let k=0;k<n;k++){ctx.save();ctx.rotate(k/n*6.2832);fn(k);ctx.restore()}},sh=(w,h)=>{ctx.fillStyle="rgba(0,0,0,.2)";ctx.beginPath();ctx.ellipse(5,7,w,h||w,0,0,7);ctx.fill()};
  switch(q.k){
    case"tree":sh(43);SP(ctx,fxCloud(9,38,14),"#7dbd72",3.4);SF(ctx,fxCloud(7,22,10),"#93cb84");SF(ctx,"M-20 -14C-14 -26 0 -28 8 -22C0 -20 -8 -16 -12 -8C-16 -6 -20 -8 -20 -14Z","#b4e0a2");break;
    case"bush":sh(31,25);SP(ctx,"M-30 4C-36 -8 -26 -20 -15 -18C-8 -28 10 -27 15 -17C27 -18 35 -6 29 5C30 18 14 25 4 19C-8 27 -28 20 -30 4Z","#7dbd72",3.2);SF(ctx,"M-18 -4C-18 -14 -4 -20 6 -14C0 -10 -8 -8 -10 0C-13 2 -17 1 -18 -4Z","#a2d790");break;
    case"palm":sh(38);ring(7,k=>{SP(ctx,"M0 -6C14 -16 36 -13 49 0C36 13 14 15 0 6Z",k%2?"#8fd08a":"#76bd78",2.8);SL(ctx,"M8 0L40 0","#4f9660",2)});for(const[x,y]of[[-5,-4],[6,-3],[0,6]])SP(ctx,SE(x,y,5.4),"#94623c",2.4);break;
    case"pine":sh(36);for(const[d,c,w]of[[fxBurst(10,36,26),"#6aa884",3.2],[fxBurst(9,25,17,.3),"#7dbd94",2.8],[fxBurst(8,14,9,.1),"#95d0a9",2.6]])SP(ctx,d,c,w);SF(ctx,fxBurst(6,8,4),"#fffdf8");break;
    case"rock":sh(28,23);SP(ctx,"M-28 3C-32 -10 -20 -24 -6 -23C8 -29 24 -20 26 -6C32 6 20 20 6 20C-8 26 -26 18 -28 3Z","#b9b2ae",3.2);SF(ctx,"M-17 -2C-18 -12 -6 -18 4 -14C4 -6 -4 -2 -8 5C-13 6 -17 3 -17 -2Z","#dad5d0");SL(ctx,"M9 -10L15 -2M4 8L12 10","#8a837f",2.4);break;
    case"snowman":sh(23);SP(ctx,SE(0,0,22),"#fffdfb",3.2);SL(ctx,"M-19 -5L-32 -13M19 -5L32 -13","#8a6248",3.4);SP(ctx,SE(0,0,16),"#ff8073",2.6);SP(ctx,SE(0,1,13.5),"#fffdfb",2.6);SP(ctx,"M-3.4 12L0 26L3.4 12Z","#ffa95c",2.2);SP(ctx,SE(0,-1,12),"#5d586c",2.8);SP(ctx,SE(0,-1,7.4),"#77718a",2.2);break;
    case"cactus":sh(27,19);for(const x of[-21,21]){SP(ctx,x<0?"M-21 -5L-4 -5L-4 5L-21 5Z":"M4 -5L21 -5L21 5L4 5Z","#76bd7c",2.8);SP(ctx,SE(x,0,9),"#86c98a",2.8)}SP(ctx,SE(0,0,17),"#86c98a",3.2);ring(8,()=>SL(ctx,"M8 0L13 0","#4f9660",2.4));ring(5,()=>SP(ctx,SE(5,0,3.6,2.8),"#ff9fb4",1.8));SF(ctx,SE(0,0,2.6),"#ffe27a");break;
    case"building":{const w=92+((q.p*40)|0)%44,h=80+((q.p*70)|0)%44,c=["#ff8fd0","#8cecf5","#ffd97a"][Math.floor(q.p)%3];ctx.fillStyle="rgba(0,0,0,.28)";ctx.fillRect(-w/2+9,-h/2+11,w,h);inkR(-w/2,-h/2,w,h,6,"#4d4a78",3.4);inkR(-w/2+8,-h/2+8,w-16,h-16,4,"#5d5a8c",2.4);roundRect(ctx,-w/2+4,-h/2+4,w-8,h-8,5);ctx.strokeStyle=c;ctx.lineWidth=2.6;ctx.stroke();
      inkR(-w/2+16,-h/2+16,24,18,3,"#8a86b4",2.6);SL(ctx,`M${-w/2+21} ${-h/2+22}l14 0M${-w/2+21} ${-h/2+28}l14 0`,"#5d5a8c",2);if(v(2)){SP(ctx,SE(w/2-28,h/2-27,13),"#3b3860",2.8);SL(ctx,`M${w/2-32} ${h/2-32}l0 10M${w/2-24} ${h/2-32}l0 10M${w/2-32} ${h/2-27}l8 0`,c,2.6)}else{inkR(w/2-42,h/2-34,26,18,3,"#ffe7a0",2.6);SL(ctx,`M${w/2-29} ${h/2-33}l0 16`,SI,2)}break}
    case"lolly":sh(25);SP(ctx,SE(0,0,25),["#ff9fc0","#9fdcff","#ffd97a"][Math.floor(q.p)%3],3.2);ring(6,()=>SL(ctx,"M2 0C8 -7 16 -6 21 1","#fffdf8",4));SF(ctx,SE(0,0,4),"#fffdf8");break;
    case"cupcake":sh(28);SP(ctx,fxCloud(14,26,7),"#e0a56b",3);SP(ctx,fxCloud(8,17,8),"#ffc0de",3);SL(ctx,"M-10 3C-9 -9 5 -12 10 -3","#ffe0ef",3.4);for(const[x,y,c]of[[-13,-8,"#9fdcff"],[12,9,"#ffe27a"],[-8,13,"#a6f0dc"],[14,-8,"#fffdf8"]])SF(ctx,SE(x,y,2.6),c);SP(ctx,SE(0,1,6.4),"#ff7a86",2.6);break;
    case"block":sh(26);SP(ctx,"M-24 -24L24 -24L24 24L-24 24Z",["#ff8f85","#8cb8f8","#ffd97a","#8fd49a"][Math.floor(q.p)%4],3.4);SL(ctx,"M-17 -17L17 -17L17 17L-17 17Z","rgba(255,255,255,.75)",3);SF(ctx,[SSTAR(0,0,12),SE(0,0,9),SHEART(0,0,9)][v(3)],"#fffdf8");break;
    case"duck":sh(27,20);SP(ctx,"M-30 0C-24 -5 -22 -19 0 -19C18 -19 25 -10 25 0C25 10 18 19 0 19C-22 19 -24 5 -30 0Z","#ffd96b",3.2);SL(ctx,"M-16 -10C-8 -14 0 -13 5 -9M-16 10C-8 14 0 13 5 9","#e0a83c",2.8);SP(ctx,"M25 -7C35 -8 38 -4 38 0C38 4 35 8 25 7Z","#ffa95c",2.4);SP(ctx,SE(15,0,14),"#ffe08a",3);SF(ctx,SE(21,-7,2.4),SI);SF(ctx,SE(21,7,2.4),SI);break;
    case"tomb":sh(24,30);SP(ctx,"M-19 30L-19 -14C-19 -34 19 -34 19 -14L19 30Z","#a29bb0",3.2);SL(ctx,"M-13 25L-13 -13C-13 -26 13 -26 13 -13L13 25Z","#bdb6ca",2.4);SL(ctx,"M0 -14L0 12M-8 -5L8 -5","#6f687e",4);SL(ctx,"M-12 19L-5 14L-6 8","#6f687e",2.2);break;
    case"deadtree":for(const[c,w]of[["rgba(0,0,0,.2)",9],[SI,10],["#8a7a86",4.6]]){ctx.save();if(w===9)ctx.translate(5,7);for(let k=0;k<5;k++){ctx.save();ctx.rotate(k*1.2566+.3);SL(ctx,k%2?"M0 0C10 -3 18 4 32 0M17 1L25 10":"M0 0C12 4 22 -3 40 3M20 0L30 -10",c,w);ctx.restore()}ctx.restore()}SP(ctx,SE(0,0,8),"#a2929e",2.8);break}}
function ktDecor(q,t){const s=q.s;if(tdRotNow){ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.k==="building"?0:q.p);ctx.scale(s,s);oSpr("kv"+q.k+q.p,0,0,[-80,-80,160,160],()=>ktTopArt(q));ctx.restore();return}
  ctx.save();ctx.translate(q.x,q.y);ctx.scale(s,s);
  if(q.k==="palm")ktDecorArt(q,t);else oSpr("kt"+q.k+q.p,0,0,[-76,-196,152,216],()=>ktDecorArt(q,0));ctx.restore()}
function ktDecorArt(q,t){const sh=(w,h)=>{ctx.fillStyle="rgba(0,0,0,.2)";ctx.beginPath();ctx.ellipse(0,4,w,h,0,0,7);ctx.fill()};
  switch(q.k){
    case"tree":sh(30,10);ctx.save();ctx.scale(.88,.88);oSpr("tree",0,0,[-50,-96,100,104],treeArt);ctx.restore();break;
    case"palm":sh(24,8);SP(ctx,"M-6 0C4 -20 4 -40 -1 -60L8 -62C14 -40 13 -18 6 1Z","#d9a468",3);SL(ctx,"M1 -14L8 -16M4 -30L11 -31M3 -45L10 -46","#94623c",2.2);for(let k=0;k<6;k++){ctx.save();ctx.translate(4,-61);ctx.rotate(k*1.05+Math.sin(t+q.p)*.06);SP(ctx,"M0 -4C14 -14 34 -11 45 3C32 3 14 9 0 4Z",k%2?"#8fd08a":"#76bd78",2.8);ctx.restore()}SP(ctx,SE(1,-58,4.4),"#94623c",2.2);SP(ctx,SE(8,-56,4.4),"#94623c",2.2);break;
    case"rock":sh(28,9);SP(ctx,"M-28 2C-33 -10 -24 -27 -10 -29C2 -34 18 -29 23 -18C31 -11 31 1 26 4C10 8 -16 8 -28 2Z","#b9b2ae",3.2);SF(ctx,"M-20 -12C-18 -22 -6 -27 5 -24C1 -17 -9 -14 -20 -12Z","#dad5d0");SL(ctx,"M8 -8L15 -3M-9 -3L-1 0","#8a837f",2.4);break;
    case"pine":sh(26,9);SP(ctx,"M-5 -16L-6 2L6 2L5 -16Z","#a97a56",3);for(const [y,w] of [[-14,28],[-32,23],[-50,17]]){ctx.save();ctx.translate(0,y);SP(ctx,w>25?"M0 -34L28 0C18 6 10 1 0 5C-10 1 -18 6 -28 0Z":w>20?"M0 -30L23 0C14 6 8 1 0 5C-8 1 -14 6 -23 0Z":"M0 -28L17 0C10 5 6 1 0 4C-6 1 -10 5 -17 0Z","#7dbd94",3);ctx.restore()}SF(ctx,"M0 -76L9 -61C5 -58 3 -62 0 -59C-3 -62 -5 -58 -9 -61Z","#fffdf8");break;
    case"snowman":sh(22,8);SP(ctx,SE(0,-16,19,18),"#fffdfb",3.2);SP(ctx,SE(0,-45,14,13),"#fffdfb",3.2);SP(ctx,"M-11 -56L11 -56L10 -61L7 -61L6 -76L-7 -76L-8 -61L-11 -61Z","#5d586c",2.8);SF(ctx,SE(-5,-47,1.8),SI);SF(ctx,SE(5,-47,1.8),SI);SP(ctx,"M0 -44L13 -41L0 -39Z","#ffa95c",2);SP(ctx,"M-14 -34C-6 -30 6 -30 14 -34L14 -28C6 -24 -6 -24 -14 -28Z","#ff8073",2.4);break;
    case"cactus":sh(20,7);SP(ctx,"M-8 2L-8 -20C-20 -18 -27 -24 -26 -38C-26 -46 -15 -46 -15 -38C-15 -32 -13 -30 -8 -31L-8 -56C-8 -69 8 -69 8 -56L8 -38C13 -37 15 -39 15 -45C15 -54 26 -54 26 -45C27 -31 20 -25 8 -26L8 2Z","#86c98a",3.2);SL(ctx,"M-2 -52L-2 -46M3 -34L3 -28M-3 -16L-3 -10","#4f9660",2.4);SP(ctx,SE(3,-66,4.6,3.6),"#ff9fb4",2.2);break;
    case"building":{const w=90+((q.p*40)|0)%50,h=110+((q.p*70)|0)%70;inkR(-w/2,-h,w,h,5,"#4d4a78",3.4);ctx.fillStyle="#6a669c";ctx.fillRect(-w/2+2,-h+2,w-4,8);
      for(let y=-h+18;y<-14;y+=22)for(let x=-w/2+11;x<w/2-14;x+=19){ctx.fillStyle=Math.sin(x*7+y*3+q.p)>.2?"#ffe7a0":"#393660";roundRect(ctx,x,y,11,12,3);ctx.fill()}inkR(-w/2-4,-h-6,w+8,9,4,["#ff8fd0","#8cecf5","#ffd97a"][Math.floor(q.p)%3],2.8);break}
    case"lolly":sh(18,6);SP(ctx,"M-3 -44L-3 2L3 2L3 -44Z","#fffdf8",2.6);SP(ctx,SE(0,-62,22),["#ff9fc0","#9fdcff","#ffd97a"][Math.floor(q.p)%3],3.2);SL(ctx,"M0 -62C4 -66 9 -61 5 -56C-1 -50 -12 -56 -10 -66C-7 -77 11 -76 14 -63","#fffdf8",4);break;
    case"cupcake":sh(22,7);SP(ctx,"M-20 -27L20 -27L14 1L-14 1Z","#e0a56b",3.2);SL(ctx,"M-9 -23L-7 -4M0 -23L0 -4M9 -23L7 -4","#b57c4a",2.4);SP(ctx,"M-24 -26C-28 -36 -18 -42 -14 -41C-12 -53 12 -53 14 -41C22 -41 28 -34 24 -26C12 -21 -12 -21 -24 -26Z","#ffc0de",3.2);SP(ctx,SE(0,-52,6),"#ff7a86",2.6);break;
    case"block":{sh(26,8);SP(ctx,"M-23 -43L23 -43L23 2L-23 2Z",["#ff8f85","#8cb8f8","#ffd97a","#8fd49a"][Math.floor(q.p)%4],3.4);SL(ctx,"M-16 -36L16 -36L16 -5L-16 -5Z","rgba(255,255,255,.75)",3);SF(ctx,[SSTAR(0,-20,11),SE(0,-20,9),SHEART(0,-20,8)][Math.floor(q.p*3)%3],"#fffdf8");break}
    case"duck":sh(22,7);SP(ctx,"M-26 -19C-20 -20 -12 -25 0 -25C2 -26 1 -30 1 -35C1 -51 27 -51 27 -35C27 -28 23 -25 24 -18C26 -4 14 2 0 2C-16 2 -27 -6 -26 -19Z","#ffd96b",3.2);SP(ctx,"M25 -38C31 -39 37 -36 38 -33C34 -30 29 -30 25 -31Z","#ffa95c",2.4);SF(ctx,SE(18,-39,2.4),SI);SL(ctx,"M-13 -13C-8 -6 3 -6 8 -13","#e0a83c",2.8);break;
    case"bush":sh(30,9);ctx.save();ctx.scale(.72,.72);SP(ctx,"M-40 4C-50 -8 -42 -24 -31 -25C-28 -46 -12 -56 2 -52C18 -56 34 -44 32 -27C46 -24 50 -6 40 4C24 8 -24 8 -40 4Z","#7dbd72",4);SF(ctx,"M-26 -24C-24 -40 -10 -48 2 -44C10 -48 22 -42 24 -34C12 -36 4 -30 -1 -25C-9 -30 -18 -29 -26 -24Z","#a2d790");ctx.restore();break;
    case"tomb":sh(20,6);SP(ctx,"M-16 2L-17 -34C-17 -57 17 -57 17 -34L16 2Z","#a29bb0",3.2);SL(ctx,"M0 -44L0 -20M-7 -36L7 -36","#6f687e",4);SL(ctx,"M-11 -6L-6 -10L-7 -14","#6f687e",2.2);break;
    case"deadtree":sh(24,8);for(const [c,w] of [[SI,11],["#8a7a86",5]])SL(ctx,"M0 1C2 -16 -1 -34 0 -50M0 -28C-8 -34 -16 -44 -20 -57M0 -38C8 -44 14 -52 18 -64M-11 -42L-25 -45",c,w);break}
  }
function ktFloor(M,t){const o=M.kt,T=o.T,th=o.tr.th,R=tdRotNow?Math.hypot(W,H):0,x0=tdRotNow?tdRotNow.x-R:camX,y0=tdRotNow?tdRotNow.y-R:camY,VW=tdRotNow?2*R:W,VH=tdRotNow?2*R:H;
  ktGround(th,t,x0,y0,VW,VH);
  if(th.pat==="stars"){for(const s of o.stars){if(s.x<x0-10||s.x>x0+VW+10||s.y<y0-10||s.y>y0+VH+10)continue;ctx.globalAlpha=.4+.6*Math.abs(Math.sin(t*1.5+s.p));ctx.fillStyle="#fff";ctx.fillRect(s.x,s.y,s.r*2,s.r*2)}ctx.globalAlpha=1}
  ctx.lineJoin="round";ctx.lineCap="round";const P=o.path,st=(w,c,dash)=>{ctx.lineWidth=w;ctx.strokeStyle=c;ctx.setLineDash(dash||[]);ctx.stroke(P);ctx.setLineDash([])};
  if(th.rainbow){ctx.save();ctx.shadowColor="#c07aff";ctx.shadowBlur=40;st(KT.HW*2+30,"rgba(160,90,255,.35)");ctx.restore();
    const C=["#ff4a6a","#ffa03a","#ffe04a","#5ae07a","#4ab0ff","#9a6aff"];st(KT.HW*2+12,"#ffffff");
    for(let k=0;k<C.length;k++)st(KT.HW*2-k*(KT.HW*2/C.length),C[k]);ctx.globalAlpha=.35;st(KT.HW*2,"#2a1e4a",[4,40]);ctx.globalAlpha=1;st(8,"rgba(255,255,255,.85)",[40,40])}
  else if(o.tr.fall){ctx.save();ctx.shadowColor=th.edge;ctx.shadowBlur=36;st(KT.HW*2+16,th.edge);ctx.restore();st(KT.HW*2+6,"#2a1a14");st(KT.HW*2,th.road);st(KT.HW*2-40,th.road2);st(6,th.line,[50,50])}
  else{st(KT.WALL*2+18,th.wallA);st(KT.WALL*2+6,th.wallB,[40,40]);st(KT.WALL*2-12,th.run);
    st(KT.HW*2+26,th.curbA);st(KT.HW*2+26,th.curbB,[34,34]);st(KT.HW*2,th.road);st(KT.HW*2-40,th.road2);st(7,th.line,[50,50])}
  // slippery / sticky patches
  for(const z of o.zones){const Z=KT_ZONE[z.k];ctx.save();ctx.translate(z.x,z.y);ctx.rotate(z.a);ctx.fillStyle=Z.c;ctx.beginPath();for(let k=0;k<10;k++){const a=k/10*Math.PI*2,r=z.r*(.8+.25*Math.sin(k*2.3+z.a*5));k?ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r*.7):ctx.moveTo(Math.cos(a)*r,Math.sin(a)*r*.7)}ctx.closePath();ctx.fill();
    ctx.strokeStyle=Z.e;ctx.lineWidth=4;ctx.stroke();if(z.k==="ice"){ctx.strokeStyle="rgba(255,255,255,.9)";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-z.r*.4,-6);ctx.lineTo(z.r*.3,-14);ctx.moveTo(-z.r*.2,10);ctx.lineTo(z.r*.4,4);ctx.stroke()}
    if(z.k==="oil"){ctx.fillStyle=`hsla(${(t*80)%360},80%,60%,.25)`;ctx.beginPath();ctx.ellipse(-z.r*.2,-4,z.r*.4,z.r*.15,0,0,7);ctx.fill()}ctx.restore()}
  // start / finish
  const p=ktPt(T,0,0),a=p.a;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(a);for(let r=0;r<2;r++)for(let k=-Math.ceil(KT.HW/18);k<Math.ceil(KT.HW/18);k++){ctx.fillStyle=(k+r)%2?SI:"#fffdf8";ctx.fillRect(r*18-18,k*18,18,18)}ctx.restore();
  for(const q of o.decor){if(q.x<x0-150||q.x>x0+VW+150||q.y<y0-150||q.y>y0+VH+150)continue;ktDecor(q,t)}
  const wrap=(v,o,n)=>o+(((v-o)%n)+n)%n; // drifting things belong to the ground, not to the screen
  if(th.ghosts){for(let k=0;k<6;k++){const gx=wrap(k*530+t*40,x0-100,VW+200),gy=wrap(k*317,y0-60,VH+120)+Math.sin(t*2+k)*30;ctx.globalAlpha=.35+.15*Math.sin(t*3+k);ctx.font=`40px ${FONT_D}`;ctx.textAlign="center";ctx.save();ctx.translate(gx,gy);if(tdRotNow)ctx.rotate(tdRotNow.a);ctx.fillText("👻",0,0);ctx.restore();ctx.globalAlpha=1}}
  if(th.pat==="snow"){ctx.fillStyle="rgba(255,255,255,.85)";for(let k=0;k<70;k++){const fx=wrap(k*191+t*30,x0,VW),fy=wrap(k*263+t*70,y0,VH);ctx.fillRect(fx,fy,3,3)}}}

// ---------- local driving ----------
function ktInput(){if(BOT)return me._kin||{gas:0,steer:0,drift:false};
  let gas=(tdK.up?1:0)-(tdK.down?1:0),steer=(keys.right?1:0)-(keys.left?1:0);
  if(tdJoy&&Math.hypot(tdJoy.x,tdJoy.y)>.25){const d=ktWrap(Math.atan2(tdJoy.y,tdJoy.x)+(tdRotNow?tdRotNow.a:0)-(me.ka||0));steer=clamp(d*2.2,-1,1);gas=Math.abs(d)>2.5?-1:1}
  return{gas,steer,drift:!!keys.jump}}
// the kart has momentum: its velocity only slowly follows where the nose points (grip), and grip drops with speed.
// So a fast normal turn slides wide and scrubs speed; a drift keeps the speed and lets the nose swing in hard.
function ktDrive(dt,M,s){const T=M.kt.T,pn=performance.now(),inp=ktInput();let f=feet(me.x,me.y);
  me._ki=ktNear(T,f.x,f.y,me._ki);let lat=ktLat(T,me._ki,f.x,f.y);
  const boost=pn<(me._kbo||0),star=pn<(me._kst||0),spin=pn<(me._kspn||0),small=pn<(me._ksm||0),off=Math.abs(lat)>KT.HW+10;
  let zk=null;for(const z of M.kt.zones)if(Math.hypot(f.x-z.x,f.y-z.y)<z.r*.85){zk=z.k;break}const slick=(zk==="ice"||zk==="oil")&&!star,sticky=(zk==="sand"||zk==="mud"||zk==="choco")&&!star;
  if(zk!==me._kzk){me._kzk=zk;if(zk&&!BOT){const fz=feet(me.x,me.y);popup(fz.x,fz.y-40,slick?"미끌~!":"끈적…","#fff")}}
  let max=KT.MS*(boost?1.5:1)*(star?1.22:1)*(small?.72:1)*(sticky?.58:1)*(pn<(me._kweb||0)&&!star?.55:1)*(me._krb||1);if(off&&!star)max=Math.min(max,boost?380:KT.OFF*(small?.8:1));
  let sp=me._ksp||0,va=me._kva==null?(me.ka||0):me._kva;
  if(spin){sp*=Math.pow(.15,dt);me._kdr=0}
  else{if(boost&&sp<max*.9)sp=max*.9;
    if(inp.gas>0)sp+=(sp<max?KT.ACC*(boost?2.4:1):-(sp-max)*3)*dt;
    else if(inp.gas<0)sp=sp>0?sp-KT.BRK*dt:Math.max(-KT.REV,sp-KT.ACC*.6*dt);
    else sp=sp>0?Math.max(0,sp-KT.DRAG*dt):Math.min(0,sp+KT.DRAG*dt);
    if(sp>max&&inp.gas>=0)sp-=(sp-max)*Math.min(1,dt*2.5);
    const u=clamp(Math.abs(sp)/KT.MS,0,1);
    // drifting: hold the button through a turn, sparks charge up, let go for a boost
    if(inp.drift&&!me._kdr&&Math.abs(inp.steer)>.3&&sp>250){me._kdr=Math.sign(inp.steer);me._kch=0;me.vz=170}
    if(me._kdr){if(!inp.drift||sp<170){const c=me._kch||0;if(c>1.7){me._kbo=pn+1150;if(!BOT&&typeof sfx==="function")sfx("power",.8)}else if(c>.8){me._kbo=pn+600;if(!BOT&&typeof sfx==="function")sfx("power",.5)}me._kdr=0}
      else{me.ka+=me._kdr*(2.0+1.15*inp.steer*me._kdr)*dt;me._kch=(me._kch||0)+dt*(inp.steer*me._kdr>0?1.25:.8)*(off?.4:1)}}
    // normal steering: quick when slow, lazy at full speed
    else me.ka=(me.ka||0)+inp.steer*(3.0-1.6*u)*clamp(Math.abs(sp)/150,0,1)*Math.sign(sp||1)*dt;
    // the direction of travel follows the nose with some lag (less grip when fast, much less in a drift); sliding scrubs speed
    const grip=(me._kdr?2.6:off?3:7-3.5*u)*(slick?.22:1),slipA=ktWrap(me.ka-va);va+=slipA*(1-Math.exp(-grip*dt));
    sp-=Math.sign(sp)*Math.min(Math.abs(sp),Math.abs(Math.sin(slipA))*Math.abs(sp)*(me._kdr?.15:.8)*dt)}
  if(sp<0||Math.abs(sp)<40)va=me.ka;
  let vx=Math.cos(va)*Math.abs(sp)*(sp<0?-1:1),vy=Math.sin(va)*Math.abs(sp)*(sp<0?-1:1);if(sp<0){vx=Math.cos(me.ka)*sp;vy=Math.sin(me.ka)*sp}
  const fwd=sp,side=Math.sin(ktWrap(va-me.ka))*Math.abs(sp);me._kva=va;
  me._ksp=fwd;me._kslip=side;
  me.x+=vx*dt;me.y+=vy*dt;me.vx=me.vy=0;
  // barriers: kill the speed going into the wall, keep most of the speed along it
  f=feet(me.x,me.y);me._ki=ktNear(T,f.x,f.y,me._ki);lat=ktLat(T,me._ki,f.x,f.y);
  if(!M.kt.tr.fall&&Math.abs(lat)>KT.WALL-24){const ex=Math.abs(lat)-(KT.WALL-24),sg=Math.sign(lat),nx=-T.TY[me._ki]*sg,ny=T.TX[me._ki]*sg;me.x-=nx*ex;me.y-=ny*ex;
    const into=vx*nx+vy*ny;if(into>0){vx-=into*nx*1.35;vy-=into*ny*1.35;vx*=.8;vy*=.8;me._kdr=0;if(into>150&&pn-(me._kbmp||0)>400){me._kbmp=pn;if(!BOT&&typeof sfx==="function")sfx("stomp",.5)}}
    const ta=Math.atan2(T.TY[me._ki],T.TX[me._ki]),d=ktWrap(ta-me.ka);if(Math.abs(d)<Math.PI/2)me.ka+=d*Math.min(1,dt*5);me._ksp=Math.hypot(vx,vy)*(me._ksp<0?-1:1);me._kva=Math.atan2(vy,vx)}
  me._kvx=vx;me._kvy=vy;
  return{lat,off,boost,star,spin,small}}

function ktRank(){const s=G.kt,ps=allPeers();if(!s)return ps;const N=tdMap().kt?tdMap().kt.T.N:1;
  return ps.slice().sort((a,b)=>{const fa=s.fin.indexOf(a),fb=s.fin.indexOf(b);if(fa>=0||fb>=0)return(fa<0?99:fa)-(fb<0?99:fb);return((s.lap[b]||0)*N+(s.ix[b]||0))-((s.lap[a]||0)*N+(s.ix[a]||0))})}
function ktRoll(p){const r=ktRank(),n=r.length,k=n>1?r.indexOf(p)/(n-1):.5,
  W=k<.25?{ban:40,green:35,bomb:15,mush:10}:k<.6?{green:25,red:30,mush:25,ban:10,bomb:10}:{mush3:30,red:20,star:25,bomb:13,light:k>.8?14:0};
  // far behind the leader? mushrooms x3 become very likely (1/5 lap behind: ~60%, 1/4: ~70%, half a lap or more: ~85%)
  const s=G.kt,N=tdMap().kt.T.N,prog=q=>(s.lap[q]||0)*N+(s.ix[q]||0),gap=r[0]&&r[0]!==p?(prog(r[0])-prog(p))/N:0,g=clamp((gap-.08)/.4,0,1);
  if(g>0){const rest=Object.values(W).reduce((a,c)=>a+c,0)-(W.mush3||0);W.mush3=Math.max(W.mush3||0,rest*(g*5.5))}
  // everyone but the leader: a web shot at the racer right in front of you
  if(n>=2&&r.indexOf(p)>0&&Math.random()<.16)return"web";
  let t=Math.random()*Object.values(W).reduce((a,c)=>a+c,0);for(const [key,w] of Object.entries(W)){if((t-=w)<0)return key}return"mush"}
function ktOver(s){const ps=allPeers(),r=ktRank(),N=tdMap().kt.T.N;
  const L=r.map(p=>{const i=s.fin.indexOf(p);return{n:peerName(p),v:i>=0?`🏁 ${i+1}등 · ${(s.ft[p]/1000).toFixed(1)}초`:`${clamp(s.lap[p]||0,1,KT.LAPS)}/${KT.LAPS}바퀴 · ${Math.round(Math.max(0,((s.lap[p]||1)-1)*N+(s.ix[p]||0))/(KT.LAPS*N)*100)}%`}});
  hostEnd(L,s.fin.length?`🏎️ ${peerName(s.fin[0])} 우승!`:"🏎️ 완주자 없음")}
const ktFx=[],ktSkid=[];
let ktCamFixed=false;try{ktCamFixed=localStorage.getItem("kk-kcam")==="1"}catch(e){}
addEventListener("keydown",e=>{if(e.code!=="KeyC"||G.m!=="kart"||isTyping(e.target)||(typeof uiModalOpen==="function"&&uiModalOpen()))return;ktCamFixed=!ktCamFixed;try{localStorage.setItem("kk-kcam",ktCamFixed?"1":"0")}catch(e2){}
  if(typeof toast==="function")toast(ktCamFixed?"📷 고정 카메라 (북쪽이 위)":"📷 회전 카메라 (진행 방향이 위)")});

addMode("kart",{name:"꾹꾹 카트",icon:"🏎️",desc:"3바퀴 카트 레이싱 (탑다운)",min:1,opts:[],
  keys:["🏎️ ↑ 엑셀 · ←→ 핸들 · Space 꾹 = 드리프트 (놓으면 부스트) · ",{k:"grab"}," 아이템"]},{key:"kt",td:true,
  cfg:{spd:.8},
  make(R){return ktMap(R)},arena(){return tdMap()},
  start(){G.kt={lap:{},ix:{},half:{},fin:[],ft:{},box:{},it:{},bn:[],pj:[],hits:[],lt:null,cut:0,nid:1,fx:null}},
  round(){const M=tdMap();if(!M.kt)return;const g=ktGrid(M,Math.max(0,allPeers().indexOf(myPeer)));placeMe({x:g.x,y:g.y});me.ka=g.a;me._ksp=0;me._kvx=me._kvy=0;me._kva=null;me._ki=null;me._kdr=0;me._kbo=me._kst=me._kspn=me._ksm=0;
    me._khit=Date.now();me._klt=Date.now();me._kgp=0;me._kgo=0;me._kfall=0;me._kcam=null;me._kca=null;me._kcp=null;me._kfin=0},
  lock(){return true},
  host(){const s=G.kt,M=tdMap();if(!s||!M.kt||Date.now()<G.st)return;const T=M.kt.T,N=T.N,now=Date.now(),dt=Math.min(.05,lastDt||.016),ps=allPeers();
    for(const p of ps){const f=ffeet(p);if(!f)continue;const prev=s.ix[p],i=ktNear(T,f.x,f.y,prev);s.lap[p]=s.lap[p]||0;
      if(prev!=null){const d=i-prev;if(d<-N/2){if(s.half[p]||s.lap[p]===0){s.lap[p]++;s.half[p]=false}}else if(d>N/2)s.lap[p]--}
      if(i>N*.4&&i<N*.6)s.half[p]=true;s.ix[p]=i;
      if(s.lap[p]>KT.LAPS&&!s.fin.includes(p)){s.fin.push(p);s.ft[p]=now-G.st;s.fx={k:"fin",t:p,n:s.fin.length,at:now};if(s.fin.length===1&&ps.length>1)s.cut=now+KT.CUT}}
    // shells and bombs
    for(let k=s.pj.length-1;k>=0;k--){const q=s.pj[k];q.t+=dt;
      if(q.k==="w"){const tg=q.tg&&!s.fin.includes(q.tg)&&ffeet(q.tg);q.i=ktNear(T,q.x,q.y,q.i);
        let tx,ty;if(tg&&Math.hypot(tg.x-q.x,tg.y-q.y)<520){tx=tg.x;ty=tg.y}else{const p2=ktPt(T,q.i+10,0);tx=p2.x;ty=p2.y}
        const a=Math.atan2(ty-q.y,tx-q.x);q.vx=Math.cos(a)*1350;q.vy=Math.sin(a)*1350;q.x+=q.vx*dt;q.y+=q.vy*dt;
        if(tg&&Math.hypot(tg.x-q.x,tg.y-q.y)<44){s.hits.push({p:q.tg,at:now,k:"web"});s.pj.splice(k,1)}else if(!tg||q.t>8)s.pj.splice(k,1);continue}
      let dead=q.t>(q.k==="b"?6:8);
      if(q.k==="r"){const tg=q.tg&&ffeet(q.tg),qi=ktNear(T,q.x,q.y,q.i);q.i=qi;let tx,ty;if(tg&&Math.hypot(tg.x-q.x,tg.y-q.y)<520){tx=tg.x;ty=tg.y}else{const p2=ktPt(T,qi+14,0);tx=p2.x;ty=p2.y}
        const a=Math.atan2(ty-q.y,tx-q.x),ca=Math.atan2(q.vy,q.vx),na=ca+clamp(ktWrap(a-ca),-6*dt,6*dt);q.vx=Math.cos(na)*900;q.vy=Math.sin(na)*900}
      if(q.k==="b"){const k2=Math.pow(.35,dt);q.vx*=k2;q.vy*=k2}
      q.x+=q.vx*dt;q.y+=q.vy*dt;const qi=ktNear(T,q.x,q.y,q.i);q.i=qi;const lat=ktLat(T,qi,q.x,q.y);
      if(Math.abs(lat)>KT.WALL-20){if(M.kt.tr.fall&&Math.abs(lat)>KT.HW+40)dead=true;else{const sg=Math.sign(lat),nx=-T.TY[qi]*sg,ny=T.TX[qi]*sg,dot=q.vx*nx+q.vy*ny;if(dot>0){q.vx-=2*dot*nx;q.vy-=2*dot*ny;q.b=(q.b||0)+1}if(q.b>6)dead=true}}
      let hit=null;if(q.k!=="b"||q.t>.6)for(const p of ps){if(p===q.o&&q.t<(q.k==="b"?1.5:.5))continue;const f=ffeet(p);if(f&&Math.hypot(f.x-q.x,f.y-q.y)<(q.k==="b"?46:34)){hit=p;break}}
      if(q.k==="b"&&(hit||dead)){for(const p of ps){if(p===q.o&&q.t<1.5)continue;const f=ffeet(p);if(f&&Math.hypot(f.x-q.x,f.y-q.y)<150)s.hits.push({p,at:now,k:"bomb"})}s.fx={k:"boom",x:Math.round(q.x),y:Math.round(q.y),at:now};s.pj.splice(k,1);continue}
      if(hit){s.hits.push({p:hit,at:now,k:q.k});s.pj.splice(k,1);continue}if(dead)s.pj.splice(k,1)}
    s.hits=s.hits.filter(h=>now-h.at<4000).slice(-16);
    if(ps.length&&ps.every(p=>s.fin.includes(p)))return ktOver(s);if(s.cut&&now>=s.cut)return ktOver(s)},
  timeup(){if(G.kt)ktOver(G.kt)},
  on(topic,from,d){const s=G.kt,now=Date.now();if(!s||now<G.st)return;const M=tdMap();
    if(topic==="kbx"){const i=d.i|0;if(now<(s.box[i]||0))return;s.box[i]=now+KT.BOX;if(!s.it[from]){const k=ktRoll(from);s.it[from]={k:k==="mush3"?"mush":k,n:k==="mush3"?3:1,t:now+1100}}}
    if(topic==="kus"){const it=s.it[from];if(!it||now<it.t)return;const a=+d.a||0,x=+d.x||0,y=+d.y||0,c=Math.cos(a),sn=Math.sin(a);
      if(it.k==="ban"){s.bn.push({i:s.nid++,x:Math.round(x-c*48),y:Math.round(y-sn*48),o:from,t:now});if(s.bn.length>24)s.bn.shift()}
      if(it.k==="green")s.pj.push({k:"g",x:x+c*48,y:y+sn*48,vx:c*980,vy:sn*980,o:from,t:0});
      if(it.k==="bomb")s.pj.push({k:"b",x:x-c*56,y:y-sn*56,vx:-c*160,vy:-sn*160,o:from,t:0}); // a mine dropped behind you
      if(it.k==="red"){const r=ktRank(),k=r.indexOf(from),tg=k>0?r[k-1]:null;s.pj.push({k:"r",x:x+c*48,y:y+sn*48,vx:c*900,vy:sn*900,o:from,t:0,tg})}
      if(it.k==="light")s.lt={by:from,at:now};
      if(it.k==="web"){const r=ktRank(),k=r.indexOf(from),tg=k>0?r[k-1]:null;if(tg)s.pj.push({k:"w",x:x+c*40,y:y+sn*40,vx:0,vy:0,o:from,t:0,tg,i:ktNear(M.kt.T,x,y,0)})}
      s.fx={k:"use",t:from,w:it.k,at:now};if(--it.n<=0)delete s.it[from]}
    if(topic==="kbn"){const i=d.i|0;s.bn=s.bn.filter(b=>b.i!==i)}
    if(topic==="ksr"){const v=d.v;if(allPeers().includes(v))s.hits.push({p:v,at:now,k:"star"})}},
  act(){const s=G.kt;if(!s||Date.now()<G.st)return true;const it=s.it[myPeer],pn=performance.now();if(!it||Date.now()<it.t||pn-(me._kus||0)<300)return true;me._kus=pn;
    if(it.k==="mush"){me._kbo=pn+1300;if(typeof sfx==="function")sfx("power",.8)}
    if(it.k==="star"){me._kst=pn+7000;me._kspn=0;me._ksm=0;if(typeof sfx==="function")sfx("power",1)}
    const f=feet(me.x,me.y);toHost("kus",{x:Math.round(f.x),y:Math.round(f.y),a:Math.round((me.ka||0)*1000)/1000});return true},
  btn(){const s=G.kt,it=s&&s.it[myPeer];return it?`${KT_ITEMS[it.k].i} 사용`:"아이템"},
  // the camera turns with the *road* (averaged over the stretch ahead), not with every twitch of the kart, and only slowly:
  // steering, drifting and spin-outs don't swing the screen. C switches to a fixed north-up camera.
  camRot(){if(ktCamFixed)return null;const M=tdMap();if(!M.kt)return null;const T=M.kt.T,pn=performance.now(),dt=Math.min(.05,(pn-(me._kct||pn))/1000);me._kct=pn;const f=feet(me.x,me.y);
    const i=me._ki??ktNear(T,f.x,f.y,null);let sx=0,sy=0;for(let k=-6;k<=40;k+=2){const j=((i+k)%T.N+T.N)%T.N;sx+=T.TX[j];sy+=T.TY[j]}const want=Math.atan2(sy,sx)+Math.PI/2;
    if(me._kca==null)me._kca=want;me._kca+=ktWrap(want-me._kca)*Math.min(1,dt*1.6);
    if(!me._kcp)me._kcp={x:f.x,y:f.y};me._kcp.x+=(f.x-me._kcp.x)*Math.min(1,dt*10);me._kcp.y+=(f.y-me._kcp.y)*Math.min(1,dt*10);return{x:me._kcp.x,y:me._kcp.y-12,a:me._kca,sy:H*.64}},
  cam(dt,M){const f=feet(me.x,me.y),sp=me._ksp||0,tx=f.x+Math.cos(me.ka||0)*sp*.42,ty=f.y+Math.sin(me.ka||0)*sp*.42;if(!me._kcam)me._kcam={x:tx,y:ty};
    const k=Math.min(1,dt*3);me._kcam.x+=(tx-me._kcam.x)*k;me._kcam.y+=(ty-me._kcam.y)*k;return me._kcam},
  tick(dt,now){const s=G.kt,M=tdMap();if(!s||!M.kt)return;ktEvents(s);const pn=performance.now(),T=M.kt.T;
    if(Date.now()<G.st){ // start boost: hit the gas just before "GO"
      if(tdK.up||(BOT&&me._kin&&me._kin.gas>0)){if(!me._kgp)me._kgp=Date.now()}else me._kgp=0;me.vx=me.vy=0;return}
    if(!me._kgo){me._kgo=1;const lead=me._kgp?G.st-me._kgp:-1;if(lead>0&&lead<1000){me._kbo=pn+1100;if(!BOT){popup(feet(me.x,me.y).x,me.y-30,"🚀 스타트 대시!","#ffcf3d");if(typeof sfx==="function")sfx("power",.9)}}
      else if(lead>2200){me._kspn=pn+900;if(!BOT)popup(feet(me.x,me.y).x,me.y-30,"삐끗!","#ff5a6e")}}
    // falling off the rainbow road: back on the track a moment later
    if(me._kfall){me.vx=me.vy=0;if(pn-me._kfall>1000){me._kfall=0;const p=ktPt(T,me._ki||0,0);placeMe({x:p.x-PW/2,y:p.y-PH+8});me.ka=p.a;me._ksp=0;me._kvx=me._kvy=0;me._kva=null;me._kinv=pn+1500}return}
    const st=ktDrive(dt,M,s),f=feet(me.x,me.y);
    if(M.kt.tr.fall&&Math.abs(st.lat)>KT.HW+28&&(me.z||0)<=0){me._kfall=pn;me.fa=Date.now();me._kdr=0;if(!BOT&&typeof sfx==="function")sfx("fall",.7);return}
    // boost pads
    for(const q of M.kt.pads){const d=Math.hypot(f.x-q.x,f.y-q.y);if(d<46&&pn-(me._kpad||0)>700){me._kpad=pn;me._kbo=Math.max(me._kbo||0,pn+900);if(!BOT&&typeof sfx==="function")sfx("power",.6)}}
    // item boxes
    me._kbx=me._kbx||{};for(const q of M.kt.boxes){if(Date.now()<(s.box[q.i]||0))continue;if(Math.hypot(f.x-q.x,f.y-q.y)<46&&pn>(me._kbx[q.i]||0)){me._kbx[q.i]=pn+1500;toHost("kbx",{i:q.i});if(!BOT&&typeof sfx==="function")sfx("coin",.5)}}
    // bananas
    for(const b of s.bn){if(b.o===myPeer&&Date.now()-b.t<700)continue;if(Math.hypot(f.x-b.x,f.y-b.y)<30){toHost("kbn",{i:b.i});if(!st.star)ktSpinMe("🍌 꽈당!");break}}
    // star rams
    if(st.star)for(const p of allPeers()){if(p===myPeer)continue;const g=ffeet(p);if(g&&Math.hypot(g.x-f.x,g.y-f.y)<52&&pn-(me._ksr||0)>500){me._ksr=pn;toHost("ksr",{v:p})}}
    // hits from shells / bombs / stars, and lightning
    for(const h of s.hits)if(h.p===myPeer&&h.at>(me._khit||0)){me._khit=h.at;if(h.k==="web"){if(!st.star){me._kweb=pn+3000;if(!BOT){const f=feet(me.x,me.y);popup(f.x,f.y-50,"🕸️ 거미줄! 느려짐","#fff");if(typeof sfx==="function")sfx("stomp",.5)}}}else if(!st.star&&pn>(me._kinv||0))ktSpinMe(h.k==="bomb"?"💣 쾅!":h.k==="star"?"⭐ 퍽!":"🐢 빙글!")}
    if(s.lt&&s.lt.at>(me._klt||0)){me._klt=s.lt.at;if(s.lt.by!==myPeer&&!st.star){me._ksm=pn+3200;ktSpinMe("⚡ 찌릿!",700)}}
    // skid marks, flags for everyone else's screen
    const ch=me._kch||0;me.kf=(st.boost?1:0)|(st.star?2:0)|(st.spin?4:0)|(me._kdr&&ch>.8&&ch<=1.7?8:0)|(me._kdr&&ch>1.7?16:0)|(st.small?32:0)|(me._kdr?64:0)|(pn<(me._kweb||0)?128:0);
    if(!BOT&&(me._kdr||Math.abs(me._kslip||0)>110||st.off&&Math.abs(me._ksp)>200)&&Math.random()<.6)ktSkid.push({x:f.x,y:f.y,t:pn,c:st.off?"rgba(80,50,20,.25)":"rgba(20,20,30,.35)"});if(ktSkid.length>500)ktSkid.splice(0,ktSkid.length-500);
    if(s.fin.includes(myPeer)&&!me._kfin){me._kfin=1}},
  drawAs(c,t){const cx=c.gx+PW/2,cy=c.gy+PH-8,hop=c.z||0,kf=c.kf|0,sc=kf&32?.68:1;let a=c.ka||0;if(kf&4)a+=t*14;
    ctx.fillStyle="rgba(0,0,0,.25)";ctx.beginPath();ctx.ellipse(cx,cy+4,34*sc,20*sc,0,0,7);ctx.fill();
    ctx.save();ctx.translate(cx,cy-hop);ctx.rotate(a);ctx.scale(sc,sc);
    if(kf&1){ctx.save();ctx.translate(-31,0);ctx.scale(.7+Math.random()*.5,1);SP(ctx,"M0 -11C-12 -12 -18 -5 -30 0C-18 5 -12 12 0 11Z","#ffa95c",2.6);SF(ctx,"M0 -5C-7 -5 -10 -2 -15 0C-10 2 -7 5 0 5Z","#ffe58a");ctx.restore()}
    for(const [wx,wy] of [[17,-19],[17,19],[-17,-20],[-17,20]])inkR(wx-9,wy-5.5,18,11,4.5,"#5b5670",2.8);
    if(kf&(8|16)){ctx.fillStyle=kf&16?"#ff9a2a":"#5ac8ff";for(const wy of [-20,20])for(let k=0;k<3;k++){ctx.beginPath();ctx.arc(-24-Math.random()*14,wy+(Math.random()-.5)*10,2+Math.random()*3,0,7);ctx.fill()}}
    const col=c.color||"#ff6fb5";const kc=sSoft(col);SP(ctx,"M-30 -14C-22 -18 10 -18 22 -13C32 -10 34 -5 34 0C34 5 32 10 22 13C10 18 -22 18 -30 14C-33 8 -33 -8 -30 -14Z",kc,3.2);SF(ctx,"M-24 -13C-12 -15 6 -15 18 -11L16 -7C4 -10 -12 -10 -24 -9Z","rgba(255,255,255,.5)");
    inkR(-37,-14,8,28,4,sMix(kc,"#4a3440",.3),2.8);SP(ctx,SE(27,-7.5,3.4),"#fff2b8",2);SP(ctx,SE(27,7.5,3.4),"#fff2b8",2);
    if(kf&2){ctx.strokeStyle=`hsl(${(t*600)%360},100%,60%)`;ctx.lineWidth=4;roundRect(ctx,-34,-20,68,38,13);ctx.stroke()}
    ctx.restore();if(kf&128)ktWeb(cx,cy-hop-4,40*sc,.3,.9);
    ctx.save();ctx.translate(cx,cy-hop-8*sc);if(tdRotNow)ctx.rotate(tdRotNow.a);if(!c.isMe&&c.name){ctx.textAlign="center";outlined(ctx,c.name,0,-44,"#fff",14,FONT_B,4)}ctx.scale(.56*sc,.56*sc);drawChar(ctx,Object.assign({},c,{x:-PW/2,y:-PH+8,gx:-PW/2,gy:-PH+8,z:0,s:kf&4?"tumble":"ok",name:"",moving:false}),t);ctx.restore();
    if(kf&2){ctx.globalAlpha=.25;ctx.fillStyle=`hsl(${(t*600)%360},100%,60%)`;ctx.beginPath();ctx.arc(cx,cy-12,40,0,7);ctx.fill();ctx.globalAlpha=1}
    return true},
  deco(t){const M=tdMap(),s=G.kt;if(!M.kt)return;const pn=performance.now(),now=Date.now();
    for(const q of ktSkid){const u=(pn-q.t)/6000;if(u>1)continue;ctx.fillStyle=q.c;ctx.globalAlpha=1-u;ctx.fillRect(q.x-3,q.y-3,6,6)}ctx.globalAlpha=1;
    for(const q of M.kt.pads){ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.a);inkR(-40,-34,80,68,12,"#8a78c4",3.4);
      for(let k=0;k<3;k++){const ph=((t*3+k/3)%1);ctx.save();ctx.translate(-26+k*20,0);ctx.globalAlpha=.35+.65*(1-ph);SF(ctx,"M-2 -22L6 -22L18 0L6 22L-2 22L8 0Z","#ffe58a");ctx.restore()}ctx.restore()}
    for(const q of M.kt.boxes){if(s&&now<(s.box[q.i]||0))continue;const bob=Math.sin(t*3+q.i)*4;ctx.fillStyle="rgba(0,0,0,.2)";ctx.beginPath();ctx.ellipse(q.x,q.y+12,16,6,0,0,7);ctx.fill();
      ctx.save();ctx.translate(q.x,q.y-10+bob);ctx.rotate(Math.PI/4+t*.8);inkR(-15,-15,30,30,7,`hsl(${Math.round((t*120+q.i*30)%360/10)*10},85%,76%)`,3.2);inkL("rgba(255,255,255,.8)",2.6,[-9,2,-9,-9,2,-9]);ctx.restore();
      ctx.textAlign="center";ctx.save();ctx.translate(q.x,q.y-2+bob);if(tdRotNow)ctx.rotate(tdRotNow.a);outlined(ctx,"?",0,7,"#fff",20,FONT_D,4);ctx.restore()}
    if(!s)return;ctx.textAlign="center";ctx.font=`28px ${FONT_D}`;
    for(const b of s.bn){ctx.fillStyle="rgba(0,0,0,.2)";ctx.beginPath();ctx.ellipse(b.x,b.y+8,14,5,0,0,7);ctx.fill();ctx.save();ctx.translate(b.x,b.y);if(tdRotNow)ctx.rotate(tdRotNow.a);ctx.fillText("🍌",0,8);ctx.restore()}
    for(const q of s.pj){if(q.k==="w"){const an=Math.atan2(q.vy,q.vx);ctx.fillStyle="rgba(0,0,0,.25)";ctx.beginPath();ctx.ellipse(q.x,q.y+12,14,5,0,0,7);ctx.fill();
        ctx.strokeStyle="rgba(255,255,255,.55)";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(q.x,q.y-22);ctx.lineTo(q.x-Math.cos(an)*60,q.y-22-Math.sin(an)*60);ctx.stroke();
        ktWeb(q.x,q.y-22,16,t*6,1);continue}
      ctx.fillStyle="rgba(0,0,0,.25)";ctx.beginPath();ctx.ellipse(q.x,q.y+10,16,6,0,0,7);ctx.fill();
      if(q.k==="b"){const left=6-(q.t||0),arm=(q.t||0)>.6,bl=Math.floor(t*(left<1.5?22:arm?9:4))%2;ctx.strokeStyle=`rgba(255,70,50,${arm?.18+(left<1.5?.25*bl:0):.08})`;ctx.lineWidth=3;ctx.setLineDash([10,8]);ctx.beginPath();ctx.arc(q.x,q.y,150,0,7);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle="rgba(0,0,0,.3)";ctx.beginPath();ctx.ellipse(q.x,q.y+8,16,6,0,0,7);ctx.fill();tdArt(q.x,q.y-4,g=>{SL(g,"M7 -13C9 -23 15 -25 14 -29",SI,6);SL(g,"M7 -13C9 -23 15 -25 14 -29","#d9a468",2.6);SP(g,SE(0,0,17.5),bl&&left<1.5?"#ff8073":"#5b5670",3.2);SF(g,SE(-6,-7,4,5.4,.6),"rgba(255,255,255,.4)");SP(g,SSTAR(14,-30,bl?8:6,.5),bl?"#ffe58a":"#ffa95c",2)})}
      else{const c1=q.k==="r"?"#ff8073":"#8fd48a";tdArt(q.x,q.y-5,g=>{SP(g,SE(0,2,16.5,14.5),"#fff6e6",3);g.save();g.rotate(t*8);SP(g,SE(0,0,12.5),c1,2.6);SL(g,"M0 -7L6 -3.5L6 3.5L0 7L-6 3.5L-6 -3.5Z","rgba(255,255,255,.85)",2.4);g.restore()})}}
    for(let i=ktFx.length-1;i>=0;i--){const e=ktFx[i],u=(pn-e.t)/600;if(u>1){ktFx.splice(i,1);continue}const B=e.big?1.5:1;ctx.fillStyle=e.big?`rgba(90,${170+u*80|0},255,${1-u})`:`rgba(255,${160+u*90|0},60,${1-u})`;ctx.beginPath();ctx.arc(e.x,e.y,(40+u*120)*B,0,7);ctx.fill();
      ctx.strokeStyle=`rgba(255,255,255,${1-u})`;ctx.lineWidth=5;ctx.beginPath();ctx.arc(e.x,e.y,60+u*150,0,7);ctx.stroke()}},
  overlay(){const s=G.kt,M=tdMap();if(!s||!M.kt)return;const T=M.kt.T,now=Date.now(),pn=performance.now(),ps=allPeers(),r=ktRank(),place=r.indexOf(myPeer)+1,lap=clamp(s.lap[myPeer]||1,1,KT.LAPS),fin=s.fin.indexOf(myPeer);
    // place + lap
    ctx.textAlign="left";outlined(ctx,fin>=0?`🏁 ${fin+1}등`:`${place}등`,22,58,place===1||fin===0?"#ffcf3d":"#fff",50,FONT_D,8);outlined(ctx,`/${ps.length}`,22+ctx.measureText(fin>=0?`🏁 ${fin+1}등`:`${place}등`).width+6,58,"#f4eefc",22,FONT_D,5);
    outlined(ctx,`LAP ${lap}/${KT.LAPS}`,24,92,lap===KT.LAPS?"#ff7a8a":"#f4eefc",24,FONT_D,5);outlined(ctx,`${Math.max(0,Math.round(Math.abs(me._ksp||0)/5))} km/h`,24,118,"#b9b2cc",16,FONT_B,4);
    // item slot
    const it=s.it[myPeer],bx=W/2-42,by=14;ctx.fillStyle="rgba(18,13,34,.82)";roundRect(ctx,bx,by,84,84,16);ctx.fill();ctx.strokeStyle=it?"#ffcf3d":"rgba(255,255,255,.3)";ctx.lineWidth=3;roundRect(ctx,bx,by,84,84,16);ctx.stroke();
    ctx.textAlign="center";if(it){const K=Object.keys(KT_ITEMS),ic=now<it.t?KT_ITEMS[K[Math.floor(pn/70)%K.length]].i:KT_ITEMS[it.k].i;ctx.font=`46px ${FONT_D}`;ctx.fillText(ic,W/2,by+60);
      if(now>=it.t){if(it.n>1)outlined(ctx,`x${it.n}`,W/2+30,by+80,"#fff",18,FONT_D,4);outlined(ctx,"E",W/2-32,by+80,"#ffcf3d",16,FONT_D,4)}}
    // minimap
    const mw=230,mh=mw*M.h/M.w,mx=W-mw-18-HUDR,my=14,ms=mw/M.w;ctx.fillStyle="rgba(18,13,34,.72)";roundRect(ctx,mx-8,my-8,mw+16,mh+16,12);ctx.fill();
    ctx.save();ctx.translate(mx,my);ctx.scale(ms,ms);ctx.lineJoin="round";ctx.strokeStyle="rgba(255,255,255,.85)";ctx.lineWidth=KT.HW*1.6;ctx.stroke(M.kt.path);ctx.strokeStyle="#5a5e6e";ctx.lineWidth=KT.HW*1.1;ctx.stroke(M.kt.path);ctx.restore();
    {const f=feet(me.x,me.y),a=me.ka||0,x=mx+f.x*ms,y=my+f.y*ms;ctx.fillStyle="#ffcf3d";ctx.beginPath();ctx.moveTo(x+Math.cos(a)*14,y+Math.sin(a)*14);ctx.lineTo(x+Math.cos(a+2.5)*8,y+Math.sin(a+2.5)*8);ctx.lineTo(x+Math.cos(a-2.5)*8,y+Math.sin(a-2.5)*8);ctx.closePath();ctx.fill()}
    for(const p of r.slice().reverse()){const f=p===myPeer?feet(me.x,me.y):ffeet(p);if(!f)continue;const mine=p===myPeer;ctx.fillStyle="#000";ctx.beginPath();ctx.arc(mx+f.x*ms,my+f.y*ms,mine?7:5,0,7);ctx.fill();ctx.fillStyle=mine?"#ffcf3d":peerColor(p);ctx.beginPath();ctx.arc(mx+f.x*ms,my+f.y*ms,mine?5.5:3.8,0,7);ctx.fill()}
    // banners
    if(now-G.st<2500&&now>G.st-4000){ctx.textAlign="center";outlined(ctx,M.kt.tr.n,W/2,H/2-210,"#fff",40,FONT_D,8)}
    if(lap===KT.LAPS&&fin<0){if(!me._kfl)me._kfl=pn;if(pn-me._kfl<2200){ctx.textAlign="center";outlined(ctx,"🏁 마지막 바퀴!",W/2,H/2-120,"#ff7a8a",46,FONT_D,8)}}else me._kfl=lap===KT.LAPS?me._kfl:0;
    {const i=me._ki;if(i!=null&&Math.abs(me._ksp||0)>120){const d=Math.cos(me.ka-Math.atan2(T.TY[i],T.TX[i]));if(d<-.3){if(!me._kww)me._kww=pn}else me._kww=0}else me._kww=0;
      if(me._kww&&pn-me._kww>1200&&fin<0){ctx.textAlign="center";outlined(ctx,"↩ 역주행!",W/2,H/2-60,"#ff5a6e",44,FONT_D,8)}}
    const fx2=me._kFin;if(fx2&&pn-fx2.at<3000){ctx.textAlign="center";outlined(ctx,fx2.n===1?"👑 우승!!":`🏁 ${fx2.n}등 완주!`,W/2,H/2-60,"#ffcf3d",62,FONT_D,10)}
    if(s.cut){const l=Math.max(0,s.cut-now);ctx.textAlign="center";outlined(ctx,`⏱ 마감 ${Math.ceil(l/1000)}초`,W/2,124,l<8000&&Math.floor(now/250)%2?"#ff5a6e":"#ffcf3d",24,FONT_D,5)}
    const bn=me._kmsg;if(bn&&pn-bn.at<1400){ctx.textAlign="center";outlined(ctx,bn.txt,W/2,H/2+90,bn.col,34,FONT_D,7)}
    {const hm=s.pj.find(q=>q.k==="w"&&q.tg===myPeer);if(hm){const f=feet(me.x,me.y),d=Math.hypot(hm.x-f.x,hm.y-f.y),bl=Math.floor(pn/(d<700?90:200))%2;ctx.fillStyle=`rgba(230,230,255,${bl?.32:.12})`;ctx.fillRect(0,0,W,10);ctx.fillRect(0,H-10,W,10);ctx.fillRect(0,0,10,H);ctx.fillRect(W-10,0,10,H);
      ctx.textAlign="center";outlined(ctx,`🕸️ 거미줄 접근 ${Math.round(d/10)}m`,W/2,150,bl?"#9ad0ff":"#5ab0ff",28,FONT_D,6)}}
    hint(["↑ 엑셀 · ←→ 핸들 · Space 꾹 드리프트 · ",{k:"grab"}," 아이템 · C 카메라"])}});
function ktSpinMe(txt,ms){const pn=performance.now();me._kspn=pn+(ms||1100);me._kdr=0;me._ksp*=.5;me._kvx=(me._kvx||0)*.5;me._kvy=(me._kvy||0)*.5;if(!BOT){const f=feet(me.x,me.y);popup(f.x,f.y-50,txt,"#fff");if(typeof sfx==="function")sfx("stomp",.7)}}
function ktEvents(s){const e=s.fx;if(!e||e.at===me._kfx)return;me._kfx=e.at;if(BOT)return;
  if(e.k==="boom"){ktFx.push({x:e.x,y:e.y,t:performance.now(),big:e.big});if(e.big){const f=feet(me.x,me.y);if(Math.hypot(f.x-e.x,f.y-e.y)<900)shakeUntil=Math.max(shakeUntil,performance.now()+400)}if(typeof sfx==="function")sfx("boom",.7)}
  else if(e.k==="fin"){if(e.t===myPeer){me._kFin={n:e.n,at:performance.now()};const f=feet(me.x,me.y);for(let i=0;i<60;i++){const a=Math.random()*Math.PI*2,v=200+Math.random()*500;fx.push({kind:"spark",x:f.x,y:f.y-30,vx:Math.cos(a)*v,vy:Math.sin(a)*v-300,g:600,t:0,life:1.4,color:["#ffcf3d","#ff6fb5","#5ad0ff","#7ad05a","#fff"][i%5]})}if(typeof sfx==="function")sfx("coin",1)}
    else toast(`🏁 ${peerName(e.t)} ${e.n}등 완주!`)}
  else if(e.k==="use"){if(e.w==="light"){me._kmsg={txt:`⚡ ${peerName(e.t)} 번개!`,col:"#ffe24a",at:performance.now()};if(typeof sfx==="function")sfx("power",.8)}
    else if(e.w==="star"&&e.t!==myPeer){if(typeof sfx==="function")sfx("power",.3)}}}
if(typeof HARD_CAP!=="undefined")HARD_CAP.kart=300;
(function(){const g=MODE_GROUPS.find(g=>g[1].includes("maze"));if(g&&!g[1].includes("kart"))g[1].push("kart");if(typeof PARTY_MODES!=="undefined"&&!PARTY_MODES.includes("kart"))PARTY_MODES.push("kart")})();

// ---------- bots: follow the racing line, drift the long bends, use items smartly ----------
if(typeof botAI==="function")botAI("kart",(b,k,dt,now)=>{const s=G.kt,M=tdMap();if(!s||!M.kt){me._kin={gas:0,steer:0,drift:false};return}
  const ai=aiOf(b),T=M.kt.T,N=T.N,f=feet(me.x,me.y),i=me._ki??ktNear(T,f.x,f.y,null),sp=me._ksp||0;
  if(Date.now()<G.st){me._kin={gas:G.st-Date.now()<(500+700*(1-k.s))?1:0,steer:0,drift:false};return}
  if(ai.r!==G.r){ai.r=G.r;ai.lane=(Math.random()-.5)*90;ai.iu=0;ai.pace=.95+Math.random()*.08}
  // rubber band: a little help from behind, a little drag in front
  const r=ktRank(),lead=r[0],prog=p=>(s.lap[p]||0)*N+(s.ix[p]||0),gap=prog(lead)-prog(myPeer);me._krb=(.9+.1*k.s)*(ai.pace||1)*(lead===myPeer?.985:1+clamp(gap/N*.35,0,.08));
  // look ahead along the track; dodge bananas and shells
  const la=9+Math.floor(Math.max(0,sp)/42),j=i+la;let lane=ai.lane;
  for(const bn of s.bn){const d=Math.hypot(bn.x-f.x,bn.y-f.y);if(d<260&&d>20){const bl=ktLat(T,ktNear(T,bn.x,bn.y,i),bn.x,bn.y);if(Math.abs(bl-lane)<55)lane=bl+(bl>0?-80:80)}}
  lane=clamp(lane,-KT.HW+30,KT.HW-30);const tg=ktPt(T,j,lane),want=Math.atan2(tg.y-f.y,tg.x-f.x),d=ktWrap(want-(me.ka||0));
  // how sharp is the bend ahead?
  const a1=Math.atan2(T.TY[((i+6)%N)],T.TX[((i+6)%N)]),a2=Math.atan2(T.TY[((i+34)%N)],T.TX[((i+34)%N)]),bend=ktWrap(a2-a1);
  let drift=!!me._kdr;if(!me._kdr&&Math.abs(bend)>.55&&sp>330&&Math.random()<.4+.5*k.s)drift=true;if(me._kdr&&(Math.abs(bend)<.2||(me._kch||0)>1.75+(1-k.s)*.6))drift=false;
  let steer=clamp(d*2.4,-1,1);if(me._kdr)steer=clamp(d*3,-1,1);
  const lift=!drift&&Math.abs(bend)>.5&&sp>360+Math.random()*40;me._kin={gas:Math.abs(d)>1.4&&sp>260?-.4:lift?(Math.abs(bend)>.9?-.6:0):1,steer,drift:drift&&Math.sign(steer||me._kdr)===(me._kdr||Math.sign(steer))};
  // items
  const it=s.it[myPeer];if(!it||Date.now()<it.t||performance.now()<(ai.iu||0))return;ai.iu=performance.now()+400+Math.random()*900*(1.2-k.s);
  const ahead=r[r.indexOf(myPeer)-1],behind=r[r.indexOf(myPeer)+1],fa=ahead&&ffeet(ahead),fb=behind&&ffeet(behind);
  const aim=p=>{if(!p)return false;const a=Math.atan2(p.y-f.y,p.x-f.x);return Math.abs(ktWrap(a-me.ka))<.25&&Math.hypot(p.x-f.x,p.y-f.y)<700};
  const use=()=>{XT.kart.act()};
  if(it.k==="mush"&&Math.abs(bend)<.3)use();else if(it.k==="star"||it.k==="light"||it.k==="red"||it.k==="web"&&fa)use();
  else if(it.k==="green"&&aim(fa))use();else if(it.k==="bomb"&&fb&&Math.hypot(fb.x-f.x,fb.y-f.y)<380)use();
  else if(it.k==="ban"&&fb&&Math.hypot(fb.x-f.x,fb.y-f.y)<300)use();else if(Math.random()<.04)use()});

// a spider web: spokes + rings
function ktWeb(x,y,r,rot,al){ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.globalAlpha=al;ctx.strokeStyle=SI;ctx.lineWidth=4.4;
  const draw=()=>{ctx.beginPath();for(let k=0;k<8;k++){const a=k/8*Math.PI*2;ctx.moveTo(0,0);ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r)}for(const f of [.35,.65,.95]){for(let k=0;k<=8;k++){const a=k/8*Math.PI*2,rr=r*f*(k%2?.9:1);k?ctx.lineTo(Math.cos(a)*rr,Math.sin(a)*rr):ctx.moveTo(Math.cos(a)*rr,Math.sin(a)*rr)}}ctx.stroke()};
  draw();ctx.strokeStyle="#f4f4ff";ctx.lineWidth=2;draw();ctx.restore()}
