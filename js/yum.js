"use strict";
// ================= 🍪 몰래 냠냠 (top-down): steal snacks while the teacher faces the board, be on a chair when she turns =================
// The loop: pick a snack up (E) → hold E to eat → be sitting and not chewing when she looks.
//  · candy lies around, chips are at the back (more, but loud), the cake is on her desk (most, but far from a chair)
//  · every bite adds to one shared noise bar; when it is full she turns round at once
//  · she sometimes only pretends to turn · a shove makes someone drop their snack or lose their chair · chairs get fewer at the end
XKEYS.push("ym");XTOPICS.push("yp","yb","yd");
const YM={TIME:75,GRACE:380,PUN:2300,BITE:300,SEAT:30,PICK:62,LAST:25,
  K:[{i:"🍬",n:3,v:1,nz:3,sp:1},{i:"🍟",n:5,v:2,nz:8,sp:.9},{i:"🍰",n:8,v:3,nz:5,sp:.72}]}; // bites, points a bite, noise, carrying speed
const YM_BACK=[[90,618],[1190,618]],YM_CAKE=[640,226];
// chair spots for n people: as many as there are people, middle ones first
function ymSeats(n){const cols=n<=9?3:n<=15?5:6,rows=Math.min(3,Math.ceil(n/cols)),L=[],gap=cols===3?300:cols===5?215:185;
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)L.push({x:640+(c-(cols-1)/2)*gap,y:rows===1?440:rows===2?380+r*165:345+r*125});
  return L.sort((a,b)=>Math.abs(a.x-640)-Math.abs(b.x-640)).slice(0,Math.max(2,n)).sort((a,b)=>a.y-b.y||a.x-b.x)}
const ymN=()=>clamp(G.n0||4,2,18);
const ymSit=p=>{const s=G.ym;return s?s.se.indexOf(p):-1};
const ymCarry=p=>G.ym&&G.ym.ca[p];
const ymLook=()=>G.ym&&G.ym.te.p==="l";
function ymPush(s,k,x,y,n){s.sn.push([s.id++,k,Math.round(x),Math.round(y),n??YM.K[k].n])}
function ymCandySpot(M){for(let i=0;i<40;i++){const x=120+Math.random()*1040,y=300+Math.random()*330;if(tdFree(M,x,y,30)&&!M.seats.some(q=>Math.hypot(q.x-x,q.y-y)<56))return[x,y]}return[640,640]}
function ymTeacher(s,p,now,ms){s.te={p,t:now,e:now+ms,fk:p==="w"&&Math.random()<.3?1:0,n:(s.te?s.te.n:0)+(p==="l"?1:0)}}
addMode("yum",{name:"몰래 냠냠",icon:"🍪",desc:"선생님 몰래 간식 먹기 · 돌아보면 의자로 (탑다운)",min:1,opts:[],
  keys:["🍪 간식 앞 ",{k:"grab"}," 줍기 → 꾹 = 냠냠 · 선생님이 보면 의자에 앉아 손 떼기 · ",{k:"shove"}," 밀치기"]},{key:"ym",td:true,
  cfg:{spd:.74,noJump:1},
  speed(){const c=ymCarry(myPeer);return(c?YM.K[c[0]].sp:1)*(xtL.eat&&c?.45:1)},
  make(){const seats=ymSeats(ymN()),walls=seats.map((q,i)=>({x:q.x-46,y:q.y-58,w:92,h:26,z:24,low:true,top:YM_TOPS[i%3],side:"#c98d55",di:i,deco:ymDesk}));
    walls.push({x:560,y:150,w:160,h:30,z:30,low:true,top:"#d9a56d",side:"#a8713f",deco:ymTeacherDesk}); // her desk
    for(const [x] of YM_BACK)walls.push({x:x-70,y:690,w:140,h:20,z:44,low:true,top:"#a9d6f7",side:"#5f9fd0",deco:ymCabinet});
    return{id:"yum",w:W,h:H,walls,rocks:seats.map((q,i)=>({x:q.x,y:q.y+27,r:-1,si:i,draw:ymChairBack})),seats,noDark:1,void:"#3d2f3a",floor(t){ymDrawRoom(t)}}},
  arena(){return tdMap()},
  start(){const M=tdMap(),s=G.ym={te:null,sn:[],id:1,ca:{},sc:{},pu:{},ct:{},se:M.seats.map(()=>""),off:[],nz:0,rs:{},ev:null,end:G.st+YM.TIME*1000};
    ymTeacher(s,"b",G.st,4200);const n=allPeers().length;for(let i=0;i<Math.max(2,Math.ceil(n*.7));i++)ymPush(s,0,...ymCandySpot(M));
    for(const q of YM_BACK)ymPush(s,1,...q);ymPush(s,2,...YM_CAKE)},
  host(){const s=G.ym,now=Date.now();if(!s||now<G.st)return;const M=tdMap(),ps=allPeers(),n=ps.length,left=s.end-now,late=1-clamp(left/(YM.TIME*1000),0,1);
    if(left<=0){const L=ps.slice().sort((a,b)=>(s.sc[b]|0)-(s.sc[a]|0));hostEnd(L.map(p=>({n:peerName(p),v:`🍪 ${s.sc[p]|0}점`})),`🍪 ${peerName(L[0])} 배부름 1등!`);return}
    // fewer chairs for the last stretch
    if(left<YM.LAST*1000&&!s.off.length&&n>=3&&s.te.p==="b"){const k=Math.max(1,Math.floor(n/4)),free=shuffled(M.seats.map((_,i)=>i));s.off=free.slice(0,k);for(const i of s.off)s.se[i]="";s.ev={k:"off",at:now}}
    // who sits where: whoever is on a chair keeps it until they leave it
    const used=new Set();for(let i=0;i<s.se.length;i++){const p=s.se[i],f=p&&ps.includes(p)&&ffeet(p);if(!f||dist(f,M.seats[i])>YM.SEAT+10||s.pu[p]>now)s.se[i]="";else used.add(p)}
    for(let i=0;i<s.se.length;i++){if(s.se[i]||s.off.includes(i))continue;let b=null,bd=YM.SEAT;for(const p of ps){if(used.has(p)||s.pu[p]>now)continue;const f=ffeet(p),d=f?dist(f,M.seats[i]):1e9;if(d<bd){bd=d;b=p}}if(b){s.se[i]=b;used.add(b)}}
    for(const p in s.ca)if(!ps.includes(p))delete s.ca[p];
    // restock
    const has=k=>s.sn.some(q=>q[1]===k),R=s.rs;
    if(s.sn.filter(q=>q[1]===0).length<Math.max(2,Math.ceil(n*.7))){R.c=R.c||now+1600;if(now>R.c){R.c=0;ymPush(s,0,...ymCandySpot(M))}}
    YM_BACK.forEach((q,i)=>{if(s.sn.some(z=>z[1]===1&&Math.hypot(z[2]-q[0],z[3]-q[1])<50)){R["b"+i]=0;return}R["b"+i]=R["b"+i]||now+4500;if(now>R["b"+i]){R["b"+i]=0;ymPush(s,1,...q)}});
    if(!s.sn.some(z=>z[1]===2&&Math.hypot(z[2]-YM_CAKE[0],z[3]-YM_CAKE[1])<50)){R.k=R.k||now+7000;if(now>R.k){R.k=0;ymPush(s,2,...YM_CAKE)}}else R.k=0;
    // the teacher
    const T=s.te;if(T.p==="b"){s.nz=Math.max(0,s.nz-9*lastDt);if(s.nz>=100){s.nz=100;ymTeacher(s,"w",now,520);s.te.fk=0;s.te.loud=1}else if(now>=T.e)ymTeacher(s,"w",now,720-late*160)}
    else if(T.p==="w"){if(now>=T.e){if(T.fk)ymTeacher(s,"b",now,1500+Math.random()*1600);else{s.nz=0;s.ct={};ymTeacher(s,"l",now,1700+Math.random()*900)}}}
    else{if(now>T.t+YM.GRACE)for(const p of ps)if(!s.ct[p]&&!(s.pu[p]>now)&&!used.has(p))ymCatch(s,p,now);
      if(now>=T.e)ymTeacher(s,"b",now,(2600+Math.random()*3000)*(1-late*.3))}},
  on(topic,from,d){const s=G.ym,now=Date.now();if(!s||now<G.st||s.pu[from]>now)return;const f=ffeet(from);if(!f)return;
    if(topic==="yp"){if(s.ca[from])return;const i=s.sn.findIndex(q=>q[0]===(d.i|0));if(i<0)return;const q=s.sn[i];if(Math.hypot(f.x-q[2],f.y-q[3])>YM.PICK+45)return;s.sn.splice(i,1);s.ca[from]=[q[1],q[4]]}
    if(topic==="yb"){const c=s.ca[from];if(!c)return;const K=YM.K[c[0]];if(s.te.p==="l"){if(now>s.te.t+YM.GRACE&&!s.ct[from])ymCatch(s,from,now);return}
      c[1]--;s.sc[from]=(s.sc[from]|0)+K.v;s.nz=Math.min(100,s.nz+K.nz*4/Math.max(3,allPeers().length));if(c[1]<=0)delete s.ca[from]}
    if(topic==="yd"){const c=s.ca[from];if(c){delete s.ca[from];ymPush(s,c[0],clamp(f.x+(Math.random()-.5)*70,60,W-60),clamp(f.y+20,250,670),c[1])}}},
  act(){const s=G.ym;if(!s||!playing())return true;if(ymCarry(myPeer)||s.pu[myPeer]>Date.now())return true;const q=ymNear();if(q){toHost("yp",{i:q[0]});if(!BOT)sfx2("grab",.6)}return true},
  btn(){return ymCarry(myPeer)?"냠냠":"줍기"},
  lock(){return !!(G.ym&&G.ym.pu[myPeer]>Date.now())},
  round(){const M=tdMap(),ps=allPeers().sort(),i=Math.max(0,ps.indexOf(myPeer)),q=M.seats[i%M.seats.length];placeMe({x:q.x-PW/2,y:q.y-PH+8});xtL.eat=false},
  tick(dt,now){const s=G.ym;if(!s)return;
    const pu=s.pu[myPeer]||0;if(pu&&pu!==xtL.pu){xtL.pu=pu;xtL.eat=false;const ps=allPeers().sort(),i=ps.indexOf(myPeer);placeMe({x:1000+i%5*48-PW/2,y:200+(i/5|0)%3*44-PH});if(!BOT){popup(me.x+PW/2,me.y-30,"걸렸다","#ff5a6e");sfx2("lose",.7)}}
    if(!BOT&&s.te.t!==xtL.tt){xtL.tt=s.te.t;if(s.te.p==="w")sfx2("wrong",.45);else if(s.te.p==="l")sfx2("whistle",.5)}
    if(!BOT&&s.ev&&s.ev.at!==xtL.ev){xtL.ev=s.ev.at;sfx2("boom",.35)}
    const c=ymCarry(myPeer);if(!c)xtL.eat=false;
    if(c&&me.s==="tumble"&&now-(xtL.dr||0)>700){xtL.dr=now;xtL.eat=false;toHost("yd",{})}
    if(xtL.eat&&c&&playing()&&me.s==="ok"&&now-(xtL.bt||0)>YM.BITE){xtL.bt=now;toHost("yb",{});if(!BOT){popup(me.x+PW/2,me.y-16,"+"+YM.K[c[0]].v,"#ffcf3d");sfx2("coin",.35)}}},
  deco(t){const s=G.ym,M=tdMap();
    M.seats.forEach((q,i)=>{if(s&&s.off.includes(i))return;ymDrawChair(q,s&&s.se[i]===myPeer?"me":s&&s.se[i]?"tk":"")});
    if(!s)return;ymDrawTeacher(s,t);
    const n=playing()&&!ymCarry(myPeer)&&ymNear();if(n){ctx.strokeStyle="#ffcf3d";ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(n[2],n[3]+4,38,23,0,0,7);ctx.stroke()}
    for(const q of s.sn)ymDrawSnack(q,t)},
  post(t){ymHowTo(t)},
  above(c){const s=G.ym;if(!s)return;const x=c.gx+PW/2,k=s.ca[c.peer];if(k){ctx.fillStyle="#000";ctx.textAlign="center";ctx.font=`${[28,32,38][k[0]]}px ${FONT_D}`;ctx.fillText(YM.K[k[0]].i,x+(c.f<0?-24:24),c.gy+36);const n=YM.K[k[0]].n;for(let i=0;i<n;i++){ctx.fillStyle=i<k[1]?"#ffcf3d":"rgba(35,34,45,.35)";ctx.beginPath();ctx.arc(x-(n-1)*4+i*8,c.gy+PH+10,3,0,7);ctx.fill()}}
    if(s.pu[c.peer]>Date.now()){ctx.fillStyle="#000";ctx.textAlign="center";ctx.font=`26px ${FONT_D}`;ctx.fillText("🙌",x,c.gy-22)}},
  overlay(){const s=G.ym;if(!s)return;const T=s.te,now=Date.now();
    if(T.p==="l"){ctx.strokeStyle="rgba(255,90,110,.8)";ctx.lineWidth=12;ctx.strokeRect(6,6,W-12,H-12)}
    ctx.textAlign="center";{const l=s.end-now;ctx.fillStyle="#000";ctx.font=`30px ${FONT_D}`;ctx.fillText("⏱",170,47);ctx.fillStyle=l<15000?"#e2554f":SI;ctx.font=`36px ${FONT_D}`;ctx.fillText(secs(l),222,49)};board(s.sc,v=>v+"점",120);
    ymNoise(s);
    const sit=ymSit(myPeer)>=0;if(s.pu[myPeer]>now)hint("🙌 벌서는 중","#ff5a6e");else if(T.p==="l")hint(sit?"🤫 가만히":"🚨 의자로!",sit?"#5ef0c0":"#ff5a6e");
    else hint(ymCarry(myPeer)?["🍪 ",{k:"grab"}," 꾹 = 냠냠"]:["🍪 ",{k:"grab"}," 간식 줍기 · 선생님이 돌아보면 의자로"])}
});
function ymCatch(s,p,now){s.ct[p]=1;const v=s.sc[p]|0,l=Math.min(v,Math.max(3,Math.round(v*.2)));s.sc[p]=v-l;delete s.ca[p];s.pu[p]=now+YM.PUN}
function ymNear(){const s=G.ym,f=feet(me.x,me.y);let b=null,bd=YM.PICK;for(const q of s.sn){const d=Math.hypot(q[2]-f.x,q[3]-f.y);if(d<bd){bd=d;b=q}}return b}
const _pressYm=press;press=function(a,down){
  if(a==="grab"&&!BOT&&G.m==="yum"&&G.ph==="play"&&entered){if(down&&ymCarry(myPeer)){xtL.eat=true;return}if(!down&&xtL.eat){xtL.eat=false;return}}
  return _pressYm(a,down)};
addEventListener("blur",()=>{if(G.m==="yum")xtL.eat=false});
botAI("yum",(b,k)=>{const s=G.ym,ai=aiOf(b);if(!s)return;const M=tdMap(),f=feet(me.x,me.y),T=s.te,now=Date.now(),t=performance.now();if(s.pu[myPeer]>now){xtL.eat=false;tdJoy={x:0,y:0};return}
  if(ai.tk!==T.t){ai.tk=T.t;ai.re=t+k.react*1000*0+150+Math.random()*(520-300*k.s);ai.greed=Math.random()<.22*(1.2-k.s)}
  const danger=T.p==="l"||(T.p==="w"&&t>ai.re&&!ai.greed)||s.nz>86,sit=ymSit(myPeer);
  const seat=()=>{let j=-1,bd=1e9;M.seats.forEach((q,i)=>{if(s.off.includes(i))return;const o=s.se[i];if(o&&o!==myPeer)return;const d=dist(q,f)+aiTaken("ys"+i,b)*220;if(d<bd){bd=d;j=i}});if(j>=0)aiMark("ys"+j,b);return j};
  if(danger){xtL.eat=false;ai.lbl="앉기";if(sit>=0){tdJoy={x:0,y:0};return}const j=seat();if(j>=0){tdSteer(b,M.seats[j].x,M.seats[j].y,{near:10});return}
    let v=null,vd=200;for(const p of s.se)if(p&&p!==myPeer){const g=seeF(p);if(g&&dist(g,f)<vd){vd=dist(g,f);v=g}}if(v){tdSteer(b,v.x,v.y,{near:20});if(vd<80)aiPress(b,"shove",{aim:()=>v})}return}
  const c=ymCarry(myPeer);if(c){ai.lbl="냠냠";const j=sit>=0?sit:seat(),q=j>=0?M.seats[j]:null,d=q?dist(q,f):1e9;xtL.eat=t>(ai.ch||0);if(xtL.eat&&Math.random()<lastDt*.25)ai.ch=t+700;if(q&&d>12&&(d>90||ai.home!==c)){tdSteer(b,q.x,q.y,{near:10})}else tdJoy={x:0,y:0};return}
  xtL.eat=false;let best=null,bs=-1e9;for(const q of s.sn){const d=Math.hypot(q[2]-f.x,q[3]-f.y),v=YM.K[q[1]].v*q[4]*9-d*.42-aiTaken("yn"+q[0],b)*110;if(v>bs){bs=v;best=q}}
  if(!best){tdJoy={x:0,y:0};return}aiMark("yn"+best[0],b);ai.lbl="간식";tdSteer(b,best[2],best[3],{near:20});if(Math.hypot(best[2]-f.x,best[3]-f.y)<YM.PICK-14)aiPress(b,"grab")},{td:true});
if(typeof HARD_CAP!=="undefined")HARD_CAP.yum=110;
// tiptoe tune
addTheme("yum",{bpm:116,key:60,sc:"minor",prog:[0,0,3,4],inst:"pluck",bass:"tuba",comp:"none",dr:"tick",sw:.16,
  A:"0/1 r/1 2/1 r/1 4/1 r/3 4/1 5/1 4/1 r/1 2/2 r/2 | 3/1 r/1 2/1 r/1 1/1 r/3 -1/2 1/2 0/2 r/2",B:"7/1 r/1 6/1 r/1 7/1 r/3 4/1 r/1 5/1 r/1 4/2 r/2 | 3/1 4/1 3/1 2/1 1/2 r/2 -1/2 1/2 0/2 r/2"});
if(typeof AGG_MUL!=="undefined")AGG_MUL.yum=.45;
{const g=MODE_GROUPS.find(x=>x[0].includes("파티"));if(g&&!g[1].includes("yum"))g[1].splice(1,0,"yum");if(!PARTY_MODES.includes("yum"))PARTY_MODES.push("yum")}
