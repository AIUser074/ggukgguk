"use strict";
// ================= 🐙 왕문어 대작전 (top-down, everyone on one side) =================
// A ship against one huge octopus. Nobody gets knocked out for good; the ship's flooding is the shared life bar.
//  · carry a ball from a crate → load a cannon → fire when the head is in front of that cannon
//  · tentacles slam where the red shadow shows: move away, then hit the one lying on deck until it lets go (it may be holding a friend)
//  · slams leave holes: hold E to patch them before the ship fills up
//  · the head sometimes puffs up: hit it enough in time and it is stunned (double damage), otherwise a triple slam comes
//  · at zero health everyone has to stand by the big cannon together for the last shot
XKEYS.push("oc");XTOPICS.push("opk","old","ofi","opu","och","ofx");
const OC={X0:70,X1:1210,Y0:262,Y1:684,WARN:1350,LIE:4300,GRAB:7500,LW:94,TIME:170,CN:[330,640,950],CY:292,BX:[[150,640],[1130,640]],FX:640,FY:480,FR:125,FIN:13000};
const ocN=()=>clamp(G.n0||4,1,24);
const ocMine=()=>!!(G.oc&&G.oc.ca[myPeer]);
const ocGrabbed=p=>G.oc&&G.oc.T.find(q=>q.p===p);
function ocHead(s){const now=Date.now(),u=clamp((now-s.hm)/900,0,1),e=u*u*(3-2*u);return OC.CN[s.h0]+(OC.CN[s.h1]-OC.CN[s.h0])*e}
function ocRect(q){const w=OC.LW;return q.d===0?{x:q.c-w/2,y:OC.Y0-40,w,h:q.l+40}:q.d>0?{x:OC.X0-70,y:q.c-w/2,w:q.l+70,h:w}:{x:OC.X1-q.l,y:q.c-w/2,w:q.l+70,h:w}} // d 0 from the front, 1 from the left, -1 from the right
const ocTip=q=>q.d===0?{x:q.c,y:OC.Y0+q.l-26}:q.d>0?{x:OC.X0+q.l-26,y:q.c}:{x:OC.X1-q.l+26,y:q.c};
const ocIn=(r,f,m)=>f.x>r.x-(m||0)&&f.x<r.x+r.w+(m||0)&&f.y>r.y-(m||0)&&f.y<r.y+r.h+(m||0);
function ocAdd(s,p,n){if(p)s.ct[p]=(s.ct[p]|0)+n}
function ocSlam(s,now,o){o=o||{};let c,d=o.d??(s.ph>=2&&Math.random()<.4?(Math.random()<.5?1:-1):0);const ps=allPeers();
  // half of them go for somebody, so standing still is never safe
  const f=Math.random()<.55?ffeet(ps[Math.floor(Math.random()*ps.length)]):null;
  if(o.c!==undefined)c=o.c;else if(d===0)c=f?f.x:OC.X0+80+Math.random()*(OC.X1-OC.X0-160);else c=f?f.y:OC.Y0+90+Math.random()*(OC.Y1-OC.Y0-140);
  c=Math.round(d===0?clamp(c,OC.X0+60,OC.X1-60):clamp(c,OC.Y0+90,OC.Y1-50));
  s.T.push({i:s.id++,d,c,l:d===0?250+Math.floor(Math.random()*110):380+Math.floor(Math.random()*160),a:now+(o.w||OC.WARN)+(o.lag||0),u:now+(o.w||OC.WARN)+(o.lag||0)+OC.LIE,h:2+Math.ceil(ocN()/3),g:s.ph>=2&&Math.random()<.45&&ps.length>1?1:0,p:"",dn:0})}
function ocHurt(s,n,now){s.hp=Math.max(0,s.hp-n);s.ev={k:"hit",n,at:now};const u=s.hp/s.mx,ph=u<=.33?3:u<=.66?2:1;if(s.ph<4&&ph>s.ph){s.ph=ph;s.ev={k:"ph",n:ph,at:now};s.nt=now+1800}
  if(s.hp<=0&&s.ph<4){s.ph=4;s.T=[];s.ca={};s.fin={e:now+OC.FIN,q:0};s.chg=null;s.ev={k:"fin",at:now}}}
function ocOver(win){const s=G.oc,L=allPeers().sort((a,b)=>(s.ct[b]|0)-(s.ct[a]|0));hostEnd(L.map(p=>({n:peerName(p),v:`${win?"🏆":"💧"} 활약 ${s.ct[p]|0}`})),win?"🐙 왕문어 격퇴! 모두 승리":`🌊 배 침몰 · 왕문어 체력 ${Math.ceil(s.hp/s.mx*100)}%`)}
addMode("octo",{name:"왕문어 대작전",icon:"🐙",desc:"다 같이 왕문어 물리치기 · 대포·수리·구출 (탑다운 · 협동)",min:1,opts:[],
  keys:["🐙 대포알 줍기 → 대포에 넣기 → 발사 ",{k:"grab"}," · 구멍 막기 ",{k:"grab"}," 꾹 · 다리 때리기 ",{k:"shove"}]},{key:"oc",td:true,
  cfg:{spd:.78,noJump:1},speed(){return ocMine()?.8:1},
  make(){const P={top:"#b98a5c",side:"#8a5a3a"},walls=[Object.assign({x:0,y:OC.Y0-26,w:W,h:16,z:20,low:true},P),Object.assign({x:0,y:OC.Y1+4,w:W,h:16,z:14,low:true},P),Object.assign({x:OC.X0-26,y:OC.Y0-10,w:16,h:OC.Y1-OC.Y0+14,z:14,low:true},P),Object.assign({x:OC.X1+10,y:OC.Y0-10,w:16,h:OC.Y1-OC.Y0+14,z:14,low:true},P)];
    const rocks=[...OC.CN.map((x,i)=>({x,y:OC.CY,r:24,cn:i,draw:ocDrawCannon})),...OC.BX.map(([x,y])=>({x,y,r:26,draw:ocDrawCrate}))];
    return{id:"octo",w:W,h:H,walls,rocks,noDark:1,void:"#2f6f9f",floor(t){ctx.fillStyle="#4a93c4";ctx.fillRect(0,0,W,H);ctx.strokeStyle="rgba(255,255,255,.35)";ctx.lineWidth=4;for(let i=0;i<14;i++){const x=(i*211+t*24)%(W+120)-60,y=24+(i*67)%200;ctx.beginPath();ctx.arc(x,y,22,3.5,5.9);ctx.stroke()}
        ocDrawBoss(t);planks(OC.X0-10,OC.Y0-10,OC.X1-OC.X0+20,OC.Y1-OC.Y0+14,"#e6bf8a","#cfa56c");
        const s=G.oc;if(s&&s.wt>4){ctx.fillStyle=`rgba(90,170,230,${.12+.4*s.wt/100})`;ctx.fillRect(OC.X0-10,OC.Y0-10,OC.X1-OC.X0+20,OC.Y1-OC.Y0+14)}}}},
  arena(){return tdMap()},
  solids(fx,fy,R){const s=G.oc;if(!s)return null;const now=Date.now(),o=[];for(const q of s.T)if(now>q.a+350&&!q.dn&&q.p!==myPeer){const r=ocRect(q);if(!ocIn(r,{x:fx,y:fy},-6))o.push(r)}return o},
  start(){const n=ocN();G.oc={hp:30+n*42,mx:30+n*42,wt:0,ph:1,h0:1,h1:1,hm:G.st,hn:G.st+4000,T:[],ho:[],ca:{},cn:[0,0,0],sh:[],ct:{},id:1,nt:G.st+3500,chg:null,nc:G.st+20000,st:0,fin:null,ev:null,end:G.st+OC.TIME*1000}},
  host(){const s=G.oc,now=Date.now(),dt=lastDt;if(!s||now<G.st)return;const ps=allPeers(),n=ps.length;for(const p in s.ca)if(!ps.includes(p))delete s.ca[p];
    if(s.wt>=100||now>=s.end){ocOver(false);return}
    if(s.ph===4){const F=s.fin,q=ps.filter(p=>{const f=ffeet(p);return f&&Math.hypot(f.x-OC.FX,(f.y-OC.FY)*1.25)<OC.FR}).length,need=Math.max(1,Math.ceil(n*.7));F.n=q;F.need=need;
      if(s.won){if(now>s.won)ocOver(true);return}
      F.q=q>=need?F.q+dt:Math.max(0,F.q-dt);if(F.q>=1.4){s.won=now+2600;s.ev={k:"win",at:now};return}
      if(now>=F.e){s.ph=3;s.hp=Math.ceil(s.mx*.12);s.fin=null;s.nt=now+1500;s.ev={k:"ph",n:3,at:now}}
      s.wt=Math.max(0,s.wt-dt);return}
    const stun=now<s.st;
    // flooding
    s.wt=clamp(s.wt+(s.ho.length?s.ho.length*.8:-.7)*dt,0,100);
    // the head slides between the three cannons
    if(now>=s.hn&&!stun&&!s.chg){s.h0=s.h1;s.h1=(s.h1+1+Math.floor(Math.random()*2))%3;s.hm=now;s.hn=now+[4300,3600,3000][s.ph-1]+Math.random()*1200}
    // shots land half a second after firing
    for(let i=s.sh.length-1;i>=0;i--){const z=s.sh[i];if(now<z.t+520)continue;s.sh.splice(i,1);if(Math.abs(ocHead(s)-OC.CN[z.c])<150){const m=stun||s.chg?2:1;ocHurt(s,4*m,now);ocAdd(s,z.p,3);if(s.chg){s.chg.g++;if(s.chg.g>=s.chg.need){s.chg=null;s.st=now+5000;s.hn=now+5200;s.nc=now+24000;s.ev={k:"stun",at:now}}}}else s.ev={k:"miss",c:z.c,at:now}}
    if(s.ph===4)return;
    // the big puff
    if(!s.chg&&now>=s.nc&&!stun)s.chg={e:now+5600,g:0,need:n<=2?1:n<=6?2:3};
    if(s.chg&&now>=s.chg.e){s.chg=null;s.nc=now+20000;const L=shuffled([OC.CN[0]-150,OC.CN[0],480,OC.CN[1],800,OC.CN[2],OC.CN[2]+150]).slice(0,3+(s.ph>=3?1:0));L.forEach((c,i)=>ocSlam(s,now,{d:0,c,lag:i*220}));s.nt=now+4200;s.ev={k:"rage",at:now}}
    // tentacles
    if(now>=s.nt&&!stun&&!s.chg){const cap=1+(n>=3?1:0)+(n>=6?1:0)+(s.ph>=2?1:0)+(s.ph>=3?1:0);if(s.T.length<cap)ocSlam(s,now);s.nt=now+([2900,2300,1750][s.ph-1])*(n<=2?1.45:n<=4?1.15:n>=8?.8:1)}
    for(let i=s.T.length-1;i>=0;i--){const q=s.T[i];if(!q.b&&now>=q.a){q.b=1;if(s.ho.length<2+s.ph+(n>=7?2:0)&&Math.random()<.5){const p=ocTip(q),x=clamp(p.x+(Math.random()-.5)*40,OC.X0+40,OC.X1-40),y=clamp(p.y,OC.Y0+80,OC.Y1-40);if(!s.ho.some(z=>Math.hypot(z.x-x,z.y-y)<70))s.ho.push({i:s.id++,x:Math.round(x),y:Math.round(y),f:0})}}
      if(q.p&&!ps.includes(q.p))q.p="";
      if(q.dn){if(now>q.dn+400)s.T.splice(i,1)}else if(now>=q.u){if(q.p){s.wt=Math.min(100,s.wt+7);s.ev={k:"toss",t:q.p,at:now}}s.T.splice(i,1)}}},
  on(topic,from,d){const s=G.oc,now=Date.now();if(!s||now<G.st||s.ph===4)return;const f=ffeet(from);if(!f)return;const held=ocGrabbed(from);if(held)return;
    if(topic==="opk"){if(!s.ca[from]&&OC.BX.some(q=>Math.hypot(q[0]-f.x,q[1]-f.y)<110))s.ca[from]=1}
    if(topic==="old"){const c=d.c|0;if(s.ca[from]&&OC.CN[c]&&!s.cn[c]&&Math.hypot(OC.CN[c]-f.x,OC.CY-f.y)<145){delete s.ca[from];s.cn[c]=1;ocAdd(s,from,2)}}
    if(topic==="ofi"){const c=d.c|0;if(s.cn[c]&&Math.hypot(OC.CN[c]-f.x,OC.CY-f.y)<145){s.cn[c]=0;s.sh.push({c,t:now,p:from})}}
    if(topic==="opu"){const q=s.T.find(q=>q.i===(d.i|0));if(!q||now<q.a||q.dn)return;q.h--;q.hi=now;if(q.h<=0){q.dn=now;ocAdd(s,from,q.p?4:2);if(q.p){s.ev={k:"free",t:q.p,at:now};q.p=""}ocHurt(s,1,now)}else ocAdd(s,from,0)}
    if(topic==="och"){const q=s.T.find(q=>q.i===(d.i|0));if(s.ca[from])delete s.ca[from];if(q&&q.g&&!q.p&&!q.dn&&now<q.a+900){q.p=from;q.u=q.a+OC.GRAB;q.h=Math.max(q.h,3)}}
    if(topic==="ofx"){const q=s.ho.find(q=>q.i===(d.i|0));if(!q||Math.hypot(q.x-f.x,q.y-f.y)>95)return;q.f=Math.round((q.f+.115)*1000)/1000;if(q.f>=1){s.ho.splice(s.ho.indexOf(q),1);ocAdd(s,from,3);s.ev={k:"fix",x:q.x,y:q.y,at:now}}}},
  act(){const s=G.oc;if(!s||!playing()||ocGrabbed(myPeer))return true;const f=feet(me.x,me.y),c=ocNearCn(f);
    if(ocMine()){if(c>=0&&!s.cn[c]){toHost("old",{c});if(!BOT)sfx2("grab",.8)}return true}
    if(c>=0&&s.cn[c]){toHost("ofi",{c});if(!BOT){sfx2("boom",.6);shakeUntil=performance.now()+120}return true}
    if(ocNearBox(f)){toHost("opk",{});if(!BOT)sfx2("grab",.6)}return true},
  btn(){const s=G.oc,f=feet(me.x,me.y);if(!s)return"줍기";const c=ocNearCn(f);if(ocMine())return c>=0&&!s.cn[c]?"넣기":"대포로";if(c>=0&&s.cn[c])return"발사";if(ocNearHole(f))return"막기";return"줍기"},
  lock(){return !!ocGrabbed(myPeer)},
  round(){const ps=allPeers().sort(),i=Math.max(0,ps.indexOf(myPeer)),n=ps.length;placeMe({x:640+(i-(n-1)/2)*Math.min(70,820/n)-PW/2,y:560-PH});xtL.fx=false},
  tick(dt,now){const s=G.oc;if(!s||!playing())return;const w=Date.now(),f=feet(me.x,me.y),D=xtL.dn||(xtL.dn={});
    for(const q of s.T){if(D[q.i]||w<q.a)continue;D[q.i]=1;if(w>q.a+500)continue;if(!BOT){sfx2("boom",.5);shakeUntil=Math.max(shakeUntil,now+220)}
      if(ocIn(ocRect(q),f,6)){xtL.fx=false;toHost("och",{i:q.i});const a=q.d===0?(f.x<q.c?-1:1):0,b=q.d!==0?(f.y<q.c?-1:1):0;me.s="tumble";me.until=now+900;me.vx=a*620;me.vy=b*620;if(!BOT){popup(me.x+PW/2,me.y-20,"꽈당","#ffcf3d");sfx2("stomp",.7)}}}
    const g=ocGrabbed(myPeer);if(g){const p=ocTip(g);me.x=p.x-PW/2;me.y=p.y-PH-26+Math.sin(now*.01)*8;me.vx=me.vy=0;me.s="ok";xtL.fx=false}
    const h=ocNearHole(f);if(xtL.fx&&h&&!ocMine()&&me.s==="ok"){if(now-(xtL.ft||0)>200){xtL.ft=now;toHost("ofx",{i:h.i})}}
    if(!BOT&&s.ev&&s.ev.at!==xtL.ev){const e=s.ev;xtL.ev=e.at;const hx=ocHead(s);
      if(e.k==="hit"){boom(hx,120);popup(hx,60,"-"+e.n,"#ffcf3d")}else if(e.k==="stun"){confetti(hx,140);sfx2("power",.8)}else if(e.k==="fix"){popup(e.x,e.y-20,"완료","#5ef0c0");sfx2("coin",.6)}else if(e.k==="free")sfx2("power",.7);else if(e.k==="ph"||e.k==="fin"||e.k==="rage"){xtL.ban=now;sfx2("wrong",.6);shakeUntil=now+500}else if(e.k==="win"){boom(hx,120);for(let i=0;i<4;i++)confetti(300+i*230,200);sfx2("win",1);shakeUntil=now+900}}},
  deco(t){const s=G.oc;if(!s||G.ph!=="play")return;const now=Date.now();
    for(const q of s.ho){inkC(q.x,q.y,26,"#4a93c4",4,17);for(let i=0;i<3;i++){const u=(t*1.4+i/3)%1;ctx.globalAlpha=1-u;inkC(q.x+(i-1)*13,q.y-6-u*30,6*(1-u*.4),"#bfe8ff",2);ctx.globalAlpha=1}if(q.f>0)ocBar(q.x,q.y+30,60,q.f,"#5ef0c0")}
    for(const q of s.T){const r=ocRect(q),y0=Math.max(r.y,OC.Y0-10),hh=r.h-(y0-r.y);if(now<q.a){const u=clamp(1-(q.a-now)/OC.WARN,0,1);ctx.fillStyle=`rgba(${q.g?"190,70,230":"230,50,60"},${.16+.34*u})`;roundRect(ctx,r.x,y0,r.w,hh,30);ctx.fill();ctx.setLineDash([14,9]);ctx.strokeStyle=q.g?"#c45cff":"#ff5a6e";ctx.lineWidth=4;ctx.stroke();ctx.setLineDash([])}}
    if(s.ph===4&&s.fin){const F=s.fin,u=clamp(F.q/1.4,0,1);ctx.fillStyle="rgba(255,211,92,.3)";ctx.beginPath();ctx.ellipse(OC.FX,OC.FY,OC.FR,OC.FR*.8,0,0,7);ctx.fill();ctx.lineWidth=9;ctx.strokeStyle="#fff";ctx.stroke();ctx.strokeStyle="#ff9a4d";ctx.beginPath();ctx.ellipse(OC.FX,OC.FY,OC.FR,OC.FR*.8,0,-1.57,-1.57+6.283*u);ctx.stroke();ctx.textAlign="center";ctx.fillStyle="#000";ctx.font=`64px ${FONT_D}`;ctx.fillText("💣",OC.FX,OC.FY+20);outlined(ctx,`${F.n|0}/${F.need|0}`,OC.FX,OC.FY+76,"#fff",30,FONT_D,6)}
    if(playing()&&!ocMine()){const f=feet(me.x,me.y);if(ocNearBox(f)&&ocNearCn(f)<0){const q=OC.BX.find(q=>Math.hypot(q[0]-f.x,q[1]-f.y)<76);ctx.strokeStyle="#ffcf3d";ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(q[0],q[1]+6,44,28,0,0,7);ctx.stroke()}}
    if(ocMine())OC.CN.forEach((x,i)=>{if(!s.cn[i]){ctx.strokeStyle="#ffcf3d";ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(x,OC.CY+16,46,26,0,0,7);ctx.stroke()}})},
  above(c){const s=G.oc;if(!s)return;if(s.ca[c.peer])inkC(c.gx+PW/2+20,c.gy+34,13,"#4a4658",3)},
  overlay(){const s=G.oc;if(!s)return;const now=Date.now(),t=performance.now();
    // tentacles and cannonballs sit above the players
    ctx.save();ctx.translate(-camX,-camY);for(const q of s.T)if(now>=q.a)ocDrawArm(q,now);
    for(const z of s.sh){const u=clamp((now-z.t)/520,0,1),x=OC.CN[z.c];inkC(x,OC.CY-40-(OC.CY-160)*u,15-4*u,"#4a4658",3)}ctx.restore();
    timerText(s.end);ocBar(W/2,58,520,s.hp/s.mx,s.ph>=3?"#ff5a6e":s.ph===2?"#ff9a4d":"#c45cff",22);ctx.textAlign="center";ctx.fillStyle="#000";ctx.font=`30px ${FONT_D}`;ctx.fillText("🐙",W/2-284,68);
    ocBar(136,34,170,s.wt/100,s.wt>70?"#ff5a6e":"#6ea8ff",18);ctx.font=`24px ${FONT_D}`;ctx.fillText("🌊",32,43);
    if(s.chg){const l=clamp((s.chg.e-now)/5600,0,1);outlined(ctx,`약점 ${s.chg.g}/${s.chg.need}`,W/2,112,Math.floor(t/140)%2?"#ffcf3d":"#fff",36,FONT_D,7);ocBar(W/2,128,220,l,"#ffcf3d",10)}
    else if(now<s.st)outlined(ctx,"기절 · 2배",W/2,112,"#5ef0c0",36,FONT_D,7);
    if(s.ph===4&&!s.won){outlined(ctx,"모두 모이기!",W/2,122,"#ffcf3d",58,FONT_D,9);ocBar(W/2,146,260,clamp((s.fin.e-now)/OC.FIN,0,1),"#ffcf3d",12)}
    const g=ocGrabbed(myPeer),h=ocNearHole(feet(me.x,me.y));if(!s.won&&xtL.ban&&t-xtL.ban<1500&&s.ph<4)outlined(ctx,s.ev&&s.ev.k==="rage"?"💢":["","","⚠ 2단계","⚠ 3단계"][s.ph]||"",W/2,H/2-20,"#ff5a6e",64,FONT_D,9);
    hint(g?"🆘 동료 구조 대기":s.ph===4?"💣 가운데로":ocMine()?["💣 대포 앞 ",{k:"grab"}," 넣기"]:h?["🔨 ",{k:"grab"}," 꾹 = 막기"]:["💣 ",{k:"grab"}," 줍기·발사 · ",{k:"shove"}," 다리 때리기"],g?"#ff5a6e":undefined)},
  timeup(){ocOver(false)}
});
function ocBar(x,y,w,u,col,h){h=h||12;inkR(x-w/2,y-h/2,w,h,h/2,"#fffdf8",3);if(u>.01)inkR(x-w/2,y-h/2,Math.max(h,w*clamp(u,0,1)),h,h/2,col,3)}
function ocNearCn(f){let b=-1,bd=100;OC.CN.forEach((x,i)=>{const d=Math.hypot(x-f.x,OC.CY-f.y);if(d<bd){bd=d;b=i}});return b}
const ocNearBox=f=>OC.BX.some(q=>Math.hypot(q[0]-f.x,q[1]-f.y)<76);
function ocNearHole(f){const s=G.oc;let b=null,bd=56;for(const q of s?s.ho:[]){const d=Math.hypot(q.x-f.x,q.y-f.y);if(d<bd){bd=d;b=q}}return b}
function ocNearArm(f,m){const s=G.oc,now=Date.now();let b=null,bd=m||78;for(const q of s.T){if(now<q.a||q.dn||q.p===myPeer)continue;const r=ocRect(q),dx=Math.max(r.x-f.x,0,f.x-r.x-r.w),dy=Math.max(r.y-f.y,0,f.y-r.y-r.h),d=Math.hypot(dx,dy)-(q.p?20:0);if(d<bd){bd=d;b=q}}return b}
function ocDrawCannon(k){const s=G.oc,on=s&&s.cn[k.cn];tdArt(k.x,k.y,g=>{SP(g,SE(-18,12,9,9),"#8a5a3a",3);SP(g,SE(18,12,9,9),"#8a5a3a",3);SP(g,"M-19 10L-14 -52L14 -52L19 10C12 20 -12 20 -19 10Z","#6d6a80",3.6);SP(g,"M-18 -58L18 -58L17 -46L-17 -46Z","#8d8aa2",3.2)});if(on)tdArt(k.x,k.y-74,g=>SP(g,"M-11 -4L11 -4L0 11Z",Math.floor(performance.now()/180)%2?"#ffcf3d":"#fff",3))}
function ocDrawCrate(k){inkR(k.x-34,k.y-34,68,44,6,"#c98d55",3.6);for(const [a,b] of [[-16,-34],[4,-38],[20,-32]])inkC(k.x+a,k.y+b,12,"#4a4658",3)}
function ocDrawBoss(t){const s=G.oc,x=s?ocHead(s):640,now=Date.now(),st=s&&now<s.st,ch=s&&s.chg,p=s?s.ph:1,hit=s&&s.ev&&s.ev.k==="hit"&&now-s.ev.at<180,won=s&&s.won,sc=(ch?1.13+Math.sin(t*16)*.03:1)*(hit?.94:1);
  tdArt(x,190+Math.sin(t*2)*5+(won?clamp((now-(s.won-2600))/1600,0,1)*200:0),g=>{const c=hit?"#fff":p>=3?"#f07a8c":p===2?"#e58ac0":"#b88be0";
    SP(g,"M-104 70C-128 -20 -104 -132 0 -134C104 -132 128 -20 104 70Z",c,5);SF(g,"M-72 -70C-62 -104 -28 -118 0 -118C-30 -106 -52 -88 -60 -58Z","rgba(255,255,255,.4)");
    if(st||won){SL(g,"M-52 -34L-24 -8M-24 -34L-52 -8M24 -34L52 -8M52 -34L24 -8",SI,7)}
    else{for(const k of[-1,1]){SP(g,SE(k*38,-22,24,ch?28:22),"#fff",4);SF(g,SE(k*38,-18,10,12),SI);SF(g,SE(k*38-4,-24,3.6,4),"#fff")}SL(g,p>=2||ch?"M-66 -56L-20 -42M66 -56L20 -42":"M-62 -50L-22 -48M62 -50L22 -48",SI,7)}
    SP(g,ch?SE(0,26,24,20):"M-20 18C-10 30 10 30 20 18C16 40 -16 40 -20 18Z","#7a2f4a",4)},sc)}
function ocDrawArm(q,now){const u=q.dn?1-clamp((now-q.dn)/400,0,1):clamp((now-q.a)/130,0,1),L=(q.l+30)*u,w=OC.LW*.72,p=G.oc.ph,c=q.hi&&now-q.hi<120?"#fff":q.g?"#c77be8":p>=3?"#f07a8c":p===2?"#e58ac0":"#b88be0";
  ctx.save();if(q.d===0){ctx.translate(q.c,OC.Y0-30)}else if(q.d>0){ctx.translate(OC.X0-30,q.c-10);ctx.rotate(-Math.PI/2)}else{ctx.translate(OC.X1+30,q.c-10);ctx.rotate(Math.PI/2)}
  ctx.beginPath();ctx.moveTo(-w/2,0);ctx.lineTo(-w*.4,L-20);ctx.quadraticCurveTo(-w*.3,L+12,0,L+12);ctx.quadraticCurveTo(w*.3,L+12,w*.4,L-20);ctx.lineTo(w/2,0);ctx.closePath();ctx.fillStyle=c;ctx.fill();ctx.strokeStyle=SI;ctx.lineWidth=5;ctx.lineJoin="round";ctx.stroke();
  ctx.fillStyle="rgba(255,255,255,.55)";for(let y=30;y<L-10;y+=38){ctx.beginPath();ctx.ellipse(w*.16,y,9,7,0,0,7);ctx.fill()}ctx.restore();
  if(!q.dn){const tp=ocTip(q),m=q.p?3:2;ocBar(tp.x,tp.y+34,54,q.h/Math.max(m,2+Math.ceil(ocN()/3)),q.p?"#ff5a6e":"#ffd35c",10);if(q.p){ctx.textAlign="center";outlined(ctx,"SOS",tp.x,tp.y-96,"#ff5a6e",26,FONT_D,6)}}}
// the punch key hits tentacles here, never friends
const _tdShoveOc=tdShove;tdShove=function(now){if(G.m!=="octo"||G.ph!=="play")return _tdShoveOc(now);if(me.s!=="ok"||frozen()||now<(me.shoveCd||0)||!G.oc||ocGrabbed(myPeer))return;
  me.shoveT=now;me.shoveCd=now+380;const f=feet(me.x,me.y),q=ocNearArm(f),d=me.dir||{x:me.f||1,y:0};if(!q){shoveAim(70,d.x,d.y,false);return}
  const r=ocRect(q),x=clamp(f.x,r.x,r.x+r.w)-f.x,y=clamp(f.y,r.y,r.y+r.h)-f.y;shoveAim(80,x||d.x*30,y||d.y*30,true);toHost("opu",{i:q.i});if(!BOT){sfx2("shove",.8);popup(f.x+x,f.y+y-20,"퍽","#ffcf3d")}};
const _pressOc=press;press=function(a,down){if(a==="grab"&&!BOT&&G.m==="octo"&&G.ph==="play"&&entered){if(!down){xtL.fx=false;return}const f=feet(me.x,me.y);if(!ocMine()&&ocNearHole(f)&&!(ocNearCn(f)>=0&&G.oc.cn[ocNearCn(f)])){xtL.fx=true;return}}return _pressOc(a,down)};
addEventListener("blur",()=>{if(G.m==="octo")xtL.fx=false});
botAI("octo",(b,k)=>{const s=G.oc,ai=aiOf(b);if(!s)return;const f=feet(me.x,me.y),now=Date.now(),t=performance.now(),still=()=>{tdJoy={x:0,y:0}};xtL.fx=false;if(ocGrabbed(myPeer)){still();return}
  // 1. out from under a slam (noticed after a human beat)
  for(const q of s.T){if(now>q.a||now<q.a-OC.WARN+250+(1-k.s)*450)continue;const r=ocRect(q);if(!ocIn(r,f,22))continue;ai.lbl="피하기";if(q.d===0){const g=f.x<q.c&&q.c-OC.LW>OC.X0+20||q.c+OC.LW>OC.X1-20?-1:1;tdJoy={x:g,y:.15}}else{const g=f.y<q.c&&q.c-OC.LW>OC.Y0+50||q.c+OC.LW>OC.Y1-20?-1:1;tdJoy={x:.1,y:g}}return}
  if(s.ph===4){ai.lbl="모이기";const a=(aiHash(b.id)%628)/100;tdSteer(b,OC.FX+Math.cos(a)*62,OC.FY+Math.sin(a)*44,{near:14});return}
  const hit=q=>{const r=ocRect(q),tx=clamp(f.x,r.x,r.x+r.w),ty=clamp(f.y,r.y,r.y+r.h),d=Math.hypot(tx-f.x,ty-f.y);if(d>52)tdSteer(b,tx,ty,{near:44});else{still();aiPress(b,"shove",{aim:()=>({x:tx,y:ty})})}};
  // 2. a friend is held
  const sos=s.T.find(q=>q.p&&now>q.a&&aiTaken("oa"+q.i,b)<3);if(sos){ai.lbl="구출";aiMark("oa"+sos.i,b);hit(sos);return}
  const c=ocNearCn(f),hx=ocHead(s),lane=OC.CN.indexOf(OC.CN[s.h1]);
  // 3. a ball in hand: the cannon the head is (going) at
  if(ocMine()){ai.lbl="장전";let i=!s.cn[lane]?lane:[0,1,2].filter(i=>!s.cn[i]).sort((a,z)=>Math.abs(OC.CN[a]-f.x)-Math.abs(OC.CN[z]-f.x))[0];if(i===undefined)i=lane;tdSteer(b,OC.CN[i],OC.CY+48,{near:14});if(c>=0&&!s.cn[c]&&(c===i))aiPress(b,"grab");return}
  // 4. fire when it lines up
  if(c>=0&&s.cn[c]){if(Math.abs(hx-OC.CN[c])<110&&now-s.hm>700){ai.lbl="발사";still();aiPress(b,"grab");return}if(!ai.w0)ai.w0=t;if(t-ai.w0<3200){ai.lbl="조준";still();return}}else ai.w0=0;
  // 5. holes: the nearest free hands
  let hole=null,hd=1e9;for(const q of s.ho){const d=Math.hypot(q.x-f.x,q.y-f.y)+aiTaken("oh"+q.i,b)*(s.wt>55?160:420);if(d<hd){hd=d;hole=q}}
  if(hole&&hd<(s.wt>40?900:460)){ai.lbl="수리";aiMark("oh"+hole.i,b);const d=tdSteer(b,hole.x,hole.y+20,{near:26});if(ocNearHole(f)&&ocNearHole(f).i===hole.i&&d<44){still();xtL.fx=true}return}
  const arm=ocNearArm(f,150);if(arm&&aiTaken("oa"+arm.i,b)<2){ai.lbl="때리기";aiMark("oa"+arm.i,b);hit(arm);return}
  if(s.cn[lane]&&!aiTaken("oc"+lane,b)&&Math.abs(OC.CN[lane]-f.x)<420){ai.lbl="대포로";aiMark("oc"+lane,b);tdSteer(b,OC.CN[lane],OC.CY+48,{near:14});return}
  ai.lbl="대포알";const q=OC.BX.slice().sort((a,z)=>Math.hypot(a[0]-f.x,a[1]-f.y)-Math.hypot(z[0]-f.x,z[1]-f.y))[0];tdSteer(b,q[0]+(q[0]<640?46:-46),q[1]-10,{near:18});if(ocNearBox(f))aiPress(b,"grab")},{td:true});
if(typeof HARD_CAP!=="undefined")HARD_CAP.octo=OC.TIME+15;
if(typeof TRACKS!=="undefined")TRACKS.octo=TRACKS.sumo||TRACKS.tag;

// ---------- prototypes: only listed when the page is opened with ?lab=1 (guests without it can still join in) ----------
{const LAB=["yum","octo"],on=new URLSearchParams(location.search).get("lab")==="1";for(const m of LAB){const i=MODE_ORDER.indexOf(m);if(i>=0)MODE_ORDER.splice(i,1)}
 if(on){MODE_ORDER.push(...LAB);MODE_GROUPS.unshift(["🧪 시제품",LAB])}}
