"use strict";
// ================= 🐙 왕문어 대작전 (top-down, everyone on one side) =================
// A ship against one huge octopus. Nobody gets knocked out for good; the ship's flooding is the shared life bar.
//  · carry a ball from a crate → load a cannon → fire when the head is in front of that cannon
//  · a slam's shadow follows somebody and locks just before it lands: move late, then hit the one lying on deck until it lets go (it may be holding a friend)
//  · slams leave holes: hold E to patch them before the ship fills up
//  · the head sometimes puffs up: hit it enough in time and it is stunned (double damage), otherwise a triple slam comes
//  · a sweep crosses the whole deck (jump it), ink is lobbed at several people at once and leaves slow puddles
//  · each stage plays differently and has one trick of its own: 1 chase slams + sweeps, weak point · 2 ink + side grabs, it swallows a cannon
//    · 3 slams marching across (stand in the gaps) + sweeps both ways, it drags the ship: the deck tilts until the arms on both rails are beaten off
//  · everything scales with the head count and the 난이도 option
//  · at zero health everyone has to stand by the big cannon together for the last shot
Object.assign(XOPT,{ocd:1});G.opt=Object.assign({},XOPT,G.opt);
XKEYS.push("oc");XTOPICS.push("opk","old","ofi","opu","och","ofx","ohw","ohk","opa");
const OC={X0:70,X1:1210,Y0:262,Y1:684,WARN:[1150,1000,880],LOCK:[480,430,390],LIE:4300,GRAB:7500,LW:128,TIME:180,SWD:1450,SWW:1050,INK:70,INKW:820,CN:[330,640,950],CY:292,BX:[[150,640],[1130,640]],FX:640,FY:480,FR:125,FIN:13000};
const ocN=()=>clamp(G.n0||4,1,24);
// difficulty: attack gap, health, warning time, flooding
const OC_D=[{n:"쉬움",g:1.2,h:.8,w:1.2,f:.8},{n:"보통",g:1,h:1,w:1,f:1},{n:"어려움",g:.88,h:1.08,w:.93,f:1.1}],ocD=()=>OC_D[G.opt.ocd]||OC_D[1];
const ocPace=n=>n<=1?1.75:n<=2?1.25:n<=3?1.06:n<=5?.94:n<=7?.9:n<=10?.84:.74;
const ocSwX=q=>{const u=(Date.now()-q.a)/OC.SWD;return q.d>0?OC.X0-70+u*(OC.X1-OC.X0+140):OC.X1+70-u*(OC.X1-OC.X0+140)};
const ocMine=()=>!!(G.oc&&G.oc.ca[myPeer]);
const ocGrabbed=p=>G.oc&&G.oc.T.find(q=>q.p===p);
function ocHead(s){const now=Date.now(),u=clamp((now-s.hm)/900,0,1),e=u*u*(3-2*u);return OC.CN[s.h0]+(OC.CN[s.h1]-OC.CN[s.h0])*e}
function ocRect(q){const w=OC.LW;return q.d===0?{x:q.c-w/2,y:OC.Y0-40,w,h:q.l+40}:q.d>0?{x:OC.X0-70,y:q.c-w/2,w:q.l+70,h:w}:{x:OC.X1-q.l,y:q.c-w/2,w:q.l+70,h:w}} // d 0 from the front, 1 from the left, -1 from the right
const ocTip=q=>q.d===0?{x:q.c,y:OC.Y0+q.l-26}:q.d>0?{x:OC.X0+q.l-26,y:q.c}:{x:OC.X1-q.l+26,y:q.c};
const ocIn=(r,f,m)=>f.x>r.x-(m||0)&&f.x<r.x+r.w+(m||0)&&f.y>r.y-(m||0)&&f.y<r.y+r.h+(m||0);
function ocAdd(s,p,n){if(p)s.ct[p]=(s.ct[p]|0)+n}
function ocSlam(s,now,o){o=o||{};const D=ocD(),d=o.d??(s.ph>=2&&Math.random()<.4?(Math.random()<.5?1:-1):0),ps=allPeers().filter(p=>!ocGrabbed(p));
  // it goes after whoever is not chased already
  const free=ps.filter(p=>!s.T.some(q=>q.tk===p&&now<q.a)),L=free.length?free:ps,tk=o.c===undefined&&L.length?L[Math.floor(Math.random()*L.length)]:"",f=tk&&ffeet(tk);
  let c=o.c!==undefined?o.c:f?(d===0?f.x:f.y):d===0?640:470;const w=(OC.WARN[s.ph-1]||900)*D.w+(o.lag||0),l=d===0?(f?clamp(f.y-OC.Y0+70+Math.random()*60,230,400):300+Math.random()*90):(f?clamp((d>0?f.x-OC.X0:OC.X1-f.x)+90,320,900):520);
  s.T.push({i:s.id++,d,c:ocClamp(d,c),l:Math.round(l),b0:now,a:now+w,lk:now+w-(OC.LOCK[s.ph-1]||330)*D.w,tk,u:now+w+OC.LIE,h:2+Math.ceil(ocN()/3),g:s.ph>=2&&Math.random()<.5&&ps.length>1?1:0,p:"",dn:0})}
// it aims where they are heading: running straight on gets you hit, so stop or turn once it locks
const ocVel=p=>{if(p===myPeer)return{x:me.vx,y:me.vy};const o=others.get(p);return{x:o?+o.p.vx||0:0,y:o?+o.p.vy||0:0}};
const ocClamp=(d,c)=>Math.round(d===0?clamp(c,OC.X0+64,OC.X1-64):clamp(c,OC.Y0+70,OC.Y1-56));
function ocInk(s,now){const D=ocD(),ps=shuffled(allPeers()),n=Math.max(1,Math.ceil(ps.length*(s.ph>=3?.8:.55)))+(s.ph>=3?1:0);
  for(let i=0;i<n;i++){const p=ps[i%ps.length],f=ffeet(p)||{x:640,y:480},{x:vx,y:vy}=ocVel(p),k=i<ps.length?.6:0,j=i<ps.length?26:170;
    s.K.push({i:s.id++,x:Math.round(clamp(f.x+vx*k+(Math.random()-.5)*j*2,OC.X0+30,OC.X1-30)),y:Math.round(clamp(f.y+vy*k+(Math.random()-.5)*j*2,OC.Y0+50,OC.Y1-20)),a:now+OC.INKW*D.w+i*110})}}
function ocSweep(s,now){const w=OC.SWW*ocD().w,d=Math.random()<.5?1:-1;s.W.push({i:s.id++,d,a:now+w,b0:now});if(s.ph>=3&&Math.random()<.6)s.W.push({i:s.id++,d:-d,a:now+w+OC.SWD+350,b0:now+OC.SWD+300})}
// stage 3: slams marching across the deck with gaps to stand in
function ocMarch(s,now){const w=OC.WARN[2]*ocD().w,L=[],o=Math.random()*50;for(let c=OC.X0+85+o;c<OC.X1-40;c+=196)L.push(c);if(Math.random()<.5)L.reverse();
  L.forEach((c,i)=>{const a=now+w+i*190;s.T.push({i:s.id++,m:1,d:0,c:Math.round(c),l:400,b0:now+i*110,a,lk:now,tk:"",u:a+620,h:9,g:0,p:"",dn:0})})}
function ocAttack(s,now,n){const r=Math.random(),N=s.T.filter(q=>!q.m).length,cap=1+Math.ceil(n/3)+(s.ph-1),room=N<cap,tilt=s.sg&&s.sg.k==="tl",el=now-G.st;
  if(s.ph===1){if(!s.W.length&&(r<.34&&el>7000||!room)){ocSweep(s,now);return 900}if(room){ocSlam(s,now,{d:0});if(n>=6&&N+1<cap&&Math.random()<.55)ocSlam(s,now,{d:0,lag:260})}return 0}
  if(s.ph===2){if(r<.42||!room){ocInk(s,now);return 0}ocSlam(s,now,{d:Math.random()<.72?(Math.random()<.5?1:-1):0});if(n>=6&&N+1<cap&&Math.random()<.5)ocSlam(s,now,{lag:300});return 0}
  if(!s.W.length&&(r<.33||!room)){ocSweep(s,now);return s.W.length>1?1900:900}
  if(r<.64&&!tilt&&!s.T.some(q=>q.m)){ocMarch(s,now);return 1300}
  if(room){ocSlam(s,now,{d:0});if(N+1<cap)ocSlam(s,now,{lag:320})}return 0}
// the trick of the stage
const ocEaten=()=>G.oc&&G.oc.sg&&G.oc.sg.k==="sw"?G.oc.sg.c:-1;
const ocTilt=()=>{const s=G.oc;return s&&s.ph===3&&s.sg&&s.sg.k==="tl"&&!s.sg.A.every(q=>q.h<=0)?s.sg.d:0};
const ocRail=q=>({x:q.sd<0?OC.X0-30:OC.X1-100,y:430,w:130,h:84});
function ocTrick(s,now,n){const g=s.sg;
  if(!g){if(s.ph<2||now<s.ns||now<s.st)return;
    if(s.ph===2){const c=s.h1;s.cn[c]=0;s.sg={k:"sw",c,e:now+15000,g:0,need:n<=2?1:n<=6?2:3};s.hn=now+500;s.ev={k:"eat",c,at:now}}
    else if(s.ph===3){const h=2+Math.ceil(n*1.1),sd=n<2?[Math.random()<.5?-1:1]:[-1,1];s.sg={k:"tl",e:now+17000,d:Math.random()<.5?-1:1,f:now+3200,A:sd.map(sd=>({sd,h,m:h,c:0}))};s.ev={k:"tilt",at:now}}return}
  if(g.k==="sw"){if(s.ph!==2){s.sg=null;return}if(now>=g.e){s.sg=null;s.ns=now+13000;s.wt=Math.min(100,s.wt+7*ocD().f);ocInk(s,now);ocInk(s,now+500);s.ev={k:"rage",at:now}}return}
  if(now>=g.f){g.d=-g.d;g.f=now+2600+Math.random()*1200}
  s.wt=Math.min(100,s.wt+.5*ocD().f*lastDt);
  for(const q of g.A)if(q.h<=0&&now-q.c>6500&&g.A.some(z=>z.h>0))q.h=Math.ceil(q.m*.6); // let one side be for too long and it grabs hold again
  if(now>=g.e){s.sg=null;s.ns=now+14000;s.wt=Math.min(100,s.wt+9*ocD().f);s.ev={k:"rage",at:now}}}
function ocHurt(s,n,now){s.hp=Math.max(0,s.hp-n);s.ev={k:"hit",n,at:now};const u=s.hp/s.mx,ph=u<=.33?3:u<=.66?2:1;if(s.ph<4&&ph>s.ph){s.ph=ph;s.ev={k:"ph",n:ph,at:now};s.nt=now+2600;s.ns=now+(ph===2?4200:3400);s.T=[];s.W=[];s.K=[];s.chg=null;s.sg=null;s.st=0}
  if(s.hp<=0&&s.ph<4){s.ph=4;s.T=[];s.K=[];s.W=[];s.sg=null;s.ca={};s.fin={e:now+OC.FIN,q:0};s.chg=null;s.ev={k:"fin",at:now}}}
function ocOver(win){const s=G.oc,L=allPeers().sort((a,b)=>(s.ct[b]|0)-(s.ct[a]|0));hostEnd(L.map(p=>({n:peerName(p),v:`${win?"🏆":"💧"} 활약 ${s.ct[p]|0}`})),win?"🐙 왕문어 격퇴! 모두 승리":`🌊 배 침몰 · 왕문어 체력 ${Math.ceil(s.hp/s.mx*100)}%`)}
addMode("octo",{name:"왕문어 대작전",icon:"🐙",desc:"다 같이 왕문어 물리치기 · 대포·수리·구출 (탑다운 · 협동)",min:1,opts:[{k:"ocd",label:"난이도",vals:[0,1,2],fmt:v=>OC_D[v].n}],
  keys:["🐙 대포알 줍기 → 대포에 넣기 → 발사 ",{k:"grab"}," · 구멍 막기 ",{k:"grab"}," 꾹 · 다리 때리기 ",{k:"shove"}," · 쓸기 = 점프"]},{key:"oc",td:true,
  cfg:{spd:.78},speed(){const s=G.oc,f=feet(me.x,me.y),w=Date.now();return(ocMine()?.8:1)*(s&&(me.z||0)<=0&&s.K.some(q=>w>q.a&&Math.hypot(q.x-f.x,(q.y-f.y)*1.4)<OC.INK)?.45:1)},
  make(){const P={top:"#b98a5c",side:"#8a5a3a"},walls=[Object.assign({x:0,y:OC.Y0-26,w:W,h:16,z:20,low:true},P),Object.assign({x:0,y:OC.Y1+4,w:W,h:16,z:14,low:true},P),Object.assign({x:OC.X0-26,y:OC.Y0-10,w:16,h:OC.Y1-OC.Y0+14,z:14,low:true},P),Object.assign({x:OC.X1+10,y:OC.Y0-10,w:16,h:OC.Y1-OC.Y0+14,z:14,low:true},P)];
    const rocks=[...OC.CN.map((x,i)=>({x,y:OC.CY,r:24,cn:i,draw:ocDrawCannon})),...OC.BX.map(([x,y])=>({x,y,r:26,draw:ocDrawCrate}))];
    return{id:"octo",w:W,h:H,walls,rocks,noDark:1,void:"#2f6f9f",floor(t){ctx.fillStyle="#4a93c4";ctx.fillRect(0,0,W,H);ctx.strokeStyle="rgba(255,255,255,.35)";ctx.lineWidth=4;for(let i=0;i<14;i++){const x=(i*211+t*24)%(W+120)-60,y=24+(i*67)%200;ctx.beginPath();ctx.arc(x,y,22,3.5,5.9);ctx.stroke()}
        ocDrawBoss(t);planks(OC.X0-10,OC.Y0-10,OC.X1-OC.X0+20,OC.Y1-OC.Y0+14,"#e6bf8a","#cfa56c");
        const s=G.oc;if(s&&s.wt>4){ctx.fillStyle=`rgba(90,170,230,${.12+.4*s.wt/100})`;ctx.fillRect(OC.X0-10,OC.Y0-10,OC.X1-OC.X0+20,OC.Y1-OC.Y0+14)}}}},
  arena(){return tdMap()},
  solids(fx,fy,R){const s=G.oc;if(!s)return null;const now=Date.now(),o=[];for(const q of s.T)if(now>q.a+350&&!q.dn&&!q.m&&q.p!==myPeer){const r=ocRect(q);if(!ocIn(r,{x:fx,y:fy},-6))o.push(r)}return o},
  start(){const n=ocN(),hp=Math.round((22+n*5+44*Math.pow(n,.8))*ocD().h);G.oc={K:[],W:[],hp,mx:hp,wt:0,ph:1,h0:1,h1:1,hm:G.st,hn:G.st+4000,T:[],ho:[],ca:{},cn:[0,0,0],sh:[],ct:{},id:1,nt:G.st+3500,chg:null,nc:G.st+9000,ns:0,sg:null,st:0,fin:null,ev:null,end:G.st+OC.TIME*1000}},
  host(){const s=G.oc,now=Date.now(),dt=lastDt;if(!s||now<G.st)return;const ps=allPeers(),n=ps.length;for(const p in s.ca)if(!ps.includes(p))delete s.ca[p];
    if(s.wt>=100||now>=s.end){ocOver(false);return}
    if(s.ph===4){const F=s.fin,q=ps.filter(p=>{const f=ffeet(p);return f&&Math.hypot(f.x-OC.FX,(f.y-OC.FY)*1.25)<OC.FR}).length,need=Math.max(1,Math.ceil(n*.7));F.n=q;F.need=need;
      if(s.won){if(now>s.won)ocOver(true);return}
      F.q=q>=need?F.q+dt:Math.max(0,F.q-dt);if(F.q>=1.4){s.won=now+2600;s.ev={k:"win",at:now};return}
      if(now>=F.e){s.ph=3;s.hp=Math.ceil(s.mx*.12);s.fin=null;s.nt=now+1500;s.ns=now+9000;s.ev={k:"ph",n:3,at:now}}
      s.wt=Math.max(0,s.wt-dt);return}
    const stun=now<s.st;
    // flooding
    s.wt=clamp(s.wt+(s.ho.length?s.ho.length*.5*ocD().f:-.6)*dt,0,100);
    // the head slides between the three cannons
    if(now>=s.hn&&!stun&&!s.chg){s.h0=s.h1;const L=[0,1,2].filter(i=>i!==s.h1&&i!==ocEaten());s.h1=L[Math.floor(Math.random()*L.length)];s.hm=now;s.hn=now+[4300,3600,3000][s.ph-1]+Math.random()*1200}
    // shots land half a second after firing
    for(let i=s.sh.length-1;i>=0;i--){const z=s.sh[i];if(now<z.t+520)continue;s.sh.splice(i,1);if(Math.abs(ocHead(s)-OC.CN[z.c])<150){const m=stun||s.chg?2:1;ocHurt(s,4*m,now);ocAdd(s,z.p,3);if(s.sg&&s.sg.k==="sw"){s.sg.g++;if(s.sg.g>=s.sg.need){s.cn[s.sg.c]=1;s.ev={k:"spit",c:s.sg.c,at:now};s.sg=null;s.ns=now+15000;ocAdd(s,z.p,2)}}if(s.chg){s.chg.g++;if(s.chg.g>=s.chg.need){s.chg=null;s.st=now+5000;s.hn=now+5200;s.nc=now+24000;s.ev={k:"stun",at:now}}}}else s.ev={k:"miss",c:z.c,at:now}}
    if(s.ph===4)return;
    // the big puff
    if(!s.chg&&s.ph===1&&now>=s.nc&&!stun)s.chg={e:now+5600,g:0,need:n<=2?1:n<=6?2:3};
    if(s.chg&&now>=s.chg.e){s.chg=null;s.nc=now+20000;const L=shuffled([OC.CN[0]-150,OC.CN[0],480,OC.CN[1],800,OC.CN[2],OC.CN[2]+150]).slice(0,3);L.forEach((c,i)=>ocSlam(s,now,{d:0,c,lag:i*170}));s.nt=now+3000;s.ev={k:"rage",at:now}}
    // tentacles
    ocTrick(s,now,n);
    if(now>=s.nt&&!stun){const x=ocAttack(s,now,n);s.nt=now+x+[2500,2050,1650][s.ph-1]*ocPace(n)*ocD().g*(s.chg||s.sg&&s.sg.k==="tl"?1.35:1)*(.85+Math.random()*.3)}
    // shadows chase their target until they lock
    for(const q of s.T)if(q.tk&&now<q.lk){const g=ffeet(q.tk);if(!g)continue;const v=ocVel(q.tk),to=ocClamp(q.d,q.d===0?g.x+v.x*.34:g.y+v.y*.34),m=720*dt;q.c=Math.round(q.c+clamp(to-q.c,-m,m))}
    s.K=s.K.filter(q=>now<q.a+4600);s.W=s.W.filter(q=>now<q.a+OC.SWD+120);
    for(let i=s.T.length-1;i>=0;i--){const q=s.T[i];if(!q.b&&now>=q.a){q.b=1;if(!(q.m&&Math.random()<.75)&&s.ho.length<2+s.ph+Math.floor(n/4)&&Math.random()<.55){const p=ocTip(q),x=clamp(p.x+(Math.random()-.5)*40,OC.X0+40,OC.X1-40),y=clamp(p.y,OC.Y0+80,OC.Y1-40);if(!s.ho.some(z=>Math.hypot(z.x-x,z.y-y)<70))s.ho.push({i:s.id++,x:Math.round(x),y:Math.round(y),f:0})}}
      if(q.p&&!ps.includes(q.p))q.p="";
      if(q.dn){if(now>q.dn+400)s.T.splice(i,1)}else if(now>=q.u){if(q.p){s.wt=Math.min(100,s.wt+9);s.ev={k:"toss",t:q.p,at:now}}s.T.splice(i,1)}}},
  on(topic,from,d){const s=G.oc,now=Date.now();if(!s||now<G.st||s.ph===4)return;const f=ffeet(from);if(!f)return;const held=ocGrabbed(from);if(held)return;
    if(topic==="opk"){if(!s.ca[from]&&OC.BX.some(q=>Math.hypot(q[0]-f.x,q[1]-f.y)<110))s.ca[from]=1}
    if(topic==="old"){const c=d.c|0;if(s.ca[from]&&OC.CN[c]&&c!==ocEaten()&&!s.cn[c]&&Math.hypot(OC.CN[c]-f.x,OC.CY-f.y)<145){delete s.ca[from];s.cn[c]=1;ocAdd(s,from,2)}}
    if(topic==="ofi"){const c=d.c|0;if(s.cn[c]&&Math.hypot(OC.CN[c]-f.x,OC.CY-f.y)<145){s.cn[c]=0;s.sh.push({c,t:now,p:from})}}
    if(topic==="opa"){const g=s.sg,q=g&&g.k==="tl"&&g.A.find(q=>q.sd===(d.s|0));if(!q||q.h<=0)return;q.h--;q.hi=now;if(q.h<=0){q.c=now;ocAdd(s,from,3);if(g.A.every(z=>z.h<=0)){s.sg=null;s.st=now+4500;s.hn=now+4700;s.ns=now+16000;s.ev={k:"stun",at:now};ocHurt(s,4,now)}}return}
    if(topic==="opu"){const q=s.T.find(q=>q.i===(d.i|0));if(!q||now<q.a||q.dn)return;q.h--;q.hi=now;if(q.h<=0){q.dn=now;ocAdd(s,from,q.p?4:2);if(q.p){s.ev={k:"free",t:q.p,at:now};q.p=""}ocHurt(s,1,now)}else ocAdd(s,from,0)}
    if(topic==="och"||topic==="ohw"||topic==="ohk"){if(now-((s.ht||(s.ht={}))[from]||0)<600)return;s.ht[from]=now;s.wt=Math.min(100,s.wt+clamp(5.4/allPeers().length,.42,2.7)*ocD().f*(topic==="ohk"?.6:1));if(topic!=="och"){delete s.ca[from];return}}
    if(topic==="och"){const q=s.T.find(q=>q.i===(d.i|0));if(s.ca[from])delete s.ca[from];if(q&&q.g&&!q.p&&!q.dn&&now<q.a+900){q.p=from;q.u=q.a+OC.GRAB;q.h=Math.max(q.h,3)}}
    if(topic==="ofx"){const q=s.ho.find(q=>q.i===(d.i|0));if(!q||Math.hypot(q.x-f.x,q.y-f.y)>95)return;q.f=Math.round((q.f+.115)*1000)/1000;if(q.f>=1){s.ho.splice(s.ho.indexOf(q),1);ocAdd(s,from,3);s.ev={k:"fix",x:q.x,y:q.y,at:now}}}},
  act(){const s=G.oc;if(!s||!playing()||ocGrabbed(myPeer))return true;const f=feet(me.x,me.y),c=ocNearCn(f);
    if(c>=0&&s.cn[c]){toHost("ofi",{c});if(!BOT){sfx2("boom",.6);shakeUntil=performance.now()+120}return true} // a loaded cannon fires even with a ball in my hands
    if(ocMine()){if(c>=0){toHost("old",{c});if(!BOT)sfx2("grab",.8)}return true}
    if(ocNearBox(f)){toHost("opk",{});if(!BOT)sfx2("grab",.6)}return true},
  btn(){const s=G.oc,f=feet(me.x,me.y);if(!s)return"줍기";const c=ocNearCn(f);if(c>=0&&s.cn[c])return"발사";if(ocMine())return c>=0?"넣기":"대포로";if(ocNearHole(f))return"막기";return"줍기"},
  lock(){return !!ocGrabbed(myPeer)},
  round(){const ps=allPeers().sort(),i=Math.max(0,ps.indexOf(myPeer)),n=ps.length;placeMe({x:640+(i-(n-1)/2)*Math.min(70,820/n)-PW/2,y:560-PH});xtL.fx=false},
  tick(dt,now){const s=G.oc;if(!s||!playing())return;const w=Date.now(),f=feet(me.x,me.y),D=xtL.dn&&xtL.dnP===myPeer?xtL.dn:(xtL.dnP=myPeer,xtL.dn={}); // per player: bots start from a shallow copy of the host's scratch object
   
    const knock=(vx,vy,ms,topic,i)=>{xtL.fx=false;toHost(topic,{i});me.s="tumble";me.until=now+ms;me.vx=vx;me.vy=vy;if(!BOT){popup(me.x+PW/2,me.y-20,"꽈당","#ffcf3d");sfx2("stomp",.7)}};
    const ti=ocTilt();if(ti&&(me.z||0)<=0&&!ocGrabbed(myPeer))me.x=clamp(me.x+ti*118*dt,OC.X0+18-PW/2,OC.X1-18-PW/2);
    for(const q of s.W){if(w<q.a||w>q.a+OC.SWD)continue;if(!BOT&&!D["s"+q.i]){D["s"+q.i]=1;sfx2("throw",.9)}if(!D[q.i]&&!ocGrabbed(myPeer)&&Math.abs(ocSwX(q)-f.x)<30&&(me.z||0)<12){D[q.i]=1;knock(q.d*700,0,1000,"ohw",q.i)}}
    for(const q of s.K){if(D[q.i]||w<q.a)continue;D[q.i]=1;if(w>q.a+400)continue;if(!BOT)sfx2("stomp",.35);if(!ocGrabbed(myPeer)&&Math.hypot(q.x-f.x,(q.y-f.y)*1.4)<OC.INK-6&&(me.z||0)<30)knock((f.x-q.x)*5,(f.y-q.y)*5,650,"ohk",q.i)}
    for(const q of s.T){if(D[q.i]||w<q.a)continue;D[q.i]=1;if(w>q.a+500)continue;if(!BOT){sfx2("boom",.5);shakeUntil=Math.max(shakeUntil,now+220)}
      if(!ocGrabbed(myPeer)&&ocIn(ocRect(q),f,4))knock(q.d===0?(f.x<q.c?-620:620):0,q.d!==0?(f.y<q.c?-620:620):0,1100,"och",q.i)}
    const g=ocGrabbed(myPeer);if(g){const p=ocTip(g);me.x=p.x-PW/2;me.y=p.y-PH-26+Math.sin(now*.01)*8;me.vx=me.vy=0;me.s="ok";xtL.fx=false}
    const h=ocNearHole(f);if(xtL.fx&&h&&!ocMine()&&me.s==="ok"){if(now-(xtL.ft||0)>200){xtL.ft=now;toHost("ofx",{i:h.i})}}
    if(!BOT&&s.ev&&s.ev.at!==xtL.ev){const e=s.ev;xtL.ev=e.at;const hx=ocHead(s);
      if(e.k==="hit"){boom(hx,120);popup(hx,60,"-"+e.n,"#ffcf3d")}else if(e.k==="stun"){confetti(hx,140);sfx2("power",.8)}else if(e.k==="fix"){popup(e.x,e.y-20,"완료","#5ef0c0");sfx2("coin",.6)}else if(e.k==="free")sfx2("power",.7);else if(e.k==="spit"){confetti(OC.CN[e.c],OC.CY-30);sfx2("power",.8)}else if(e.k==="eat"||e.k==="tilt"){sfx2("wrong",.6);shakeUntil=now+500}else if(e.k==="ph"||e.k==="fin"||e.k==="rage"){xtL.ban=now;sfx2("wrong",.6);shakeUntil=now+500}else if(e.k==="win"){boom(hx,120);for(let i=0;i<4;i++)confetti(300+i*230,200);sfx2("win",1);shakeUntil=now+900}}},
  deco(t){const s=G.oc;if(!s||G.ph!=="play")return;const now=Date.now();
    for(const q of s.K){const v=now-q.a;if(v<0){const u=clamp(1+v/1000,0,1);ctx.fillStyle=`rgba(60,40,90,${.15+.35*u})`;ctx.beginPath();ctx.ellipse(q.x,q.y,OC.INK*(.4+.6*u),OC.INK*.71*(.4+.6*u),0,0,7);ctx.fill();ctx.strokeStyle="#7a5ab0";ctx.lineWidth=4;ctx.setLineDash([9,7]);ctx.beginPath();ctx.ellipse(q.x,q.y,OC.INK,OC.INK*.71,0,0,7);ctx.stroke();ctx.setLineDash([])}
      else{ctx.globalAlpha=clamp((4600-v)/700,0,1)*.85;tdArt(q.x,q.y,g=>SF(g,"M-58 4C-66 -18 -36 -36 -14 -34C6 -46 48 -36 54 -12C70 2 48 26 26 28C8 42 -30 36 -38 24C-52 24 -60 16 -58 4Z","#4a3a6e"));ctx.globalAlpha=1}}
    for(const q of s.W)if(now<q.a&&now>q.b0){const x=q.d>0?OC.X0+34:OC.X1-34,u=clamp((now-q.b0)/(q.a-q.b0),0,1);ctx.fillStyle=`rgba(230,50,60,${.15+.3*u})`;ctx.fillRect(q.d>0?OC.X0-10:OC.X1-90,OC.Y0-10,100,OC.Y1-OC.Y0+14);for(let i=0;i<5;i++)tdArt(x+q.d*((performance.now()*.12+i*9)%36),OC.Y0+45+i*88,g=>SP(g,"M-14 -20L16 0L-14 20Z","#ffcf3d",3.6),q.d,1)}
    for(const q of s.ho){inkC(q.x,q.y,26,"#4a93c4",4,17);for(let i=0;i<3;i++){const u=(t*1.4+i/3)%1;ctx.globalAlpha=1-u;inkC(q.x+(i-1)*13,q.y-6-u*30,6*(1-u*.4),"#bfe8ff",2);ctx.globalAlpha=1}if(q.f>0)ocBar(q.x,q.y+30,60,q.f,"#5ef0c0")}
    for(const q of s.T){if(now>=q.a){continue}const S=xtL.sm||(xtL.sm={});S[q.i]=S[q.i]===undefined||isHost?q.c:S[q.i]+(q.c-S[q.i])*Math.min(1,lastDt*16);const r=ocRect(Object.assign({},q,{c:S[q.i]})),y0=Math.max(r.y,OC.Y0-10),hh=r.h-(y0-r.y);{const u=clamp((now-q.b0)/(q.a-q.b0),0,1),lk=now>=q.lk||!q.tk;ctx.fillStyle=`rgba(${q.g?"190,70,230":"230,50,60"},${lk?.62:.14+.22*u})`;roundRect(ctx,r.x,y0,r.w,hh,30);ctx.fill();ctx.setLineDash(lk?[]:[14,9]);ctx.strokeStyle=q.g?"#c45cff":"#ff5a6e";ctx.lineWidth=lk?7:4;ctx.stroke();ctx.setLineDash([])}}
    const ti=ocTilt();if(ti)for(let i=0;i<12;i++){const x=OC.X0+60+((i*331+performance.now()*.13*ti)%1060+1060)%1060,y=OC.Y0+60+(i*97)%330;ctx.globalAlpha=.55;tdArt(x,y,g=>SF(g,"M-16 -14L4 0L-16 14L-6 14L16 0L-6 -14Z","#fff"),ti,1);ctx.globalAlpha=1}
    if(s.sg&&s.sg.k==="tl")for(const q of s.sg.A)ocDrawRail(q,now);
    if(s.ph===4&&s.fin){const F=s.fin,u=clamp(F.q/1.4,0,1);ctx.fillStyle="rgba(255,211,92,.3)";ctx.beginPath();ctx.ellipse(OC.FX,OC.FY,OC.FR,OC.FR*.8,0,0,7);ctx.fill();ctx.lineWidth=9;ctx.strokeStyle="#fff";ctx.stroke();ctx.strokeStyle="#ff9a4d";ctx.beginPath();ctx.ellipse(OC.FX,OC.FY,OC.FR,OC.FR*.8,0,-1.57,-1.57+6.283*u);ctx.stroke();ctx.textAlign="center";ctx.fillStyle="#000";ctx.font=`64px ${FONT_D}`;ctx.fillText("💣",OC.FX,OC.FY+20);outlined(ctx,`${F.n|0}/${F.need|0}`,OC.FX,OC.FY+76,"#fff",30,FONT_D,6)}
    if(playing()&&!ocMine()){const f=feet(me.x,me.y);if(ocNearBox(f)&&ocNearCn(f)<0){const q=OC.BX.find(q=>Math.hypot(q[0]-f.x,q[1]-f.y)<76);ctx.strokeStyle="#ffcf3d";ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(q[0],q[1]+6,44,28,0,0,7);ctx.stroke()}}
    if(ocMine())OC.CN.forEach((x,i)=>{if(!s.cn[i]&&i!==ocEaten()){ctx.strokeStyle="#ffcf3d";ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(x,OC.CY+16,46,26,0,0,7);ctx.stroke()}})},
  above(c){const s=G.oc;if(!s)return;if(s.ca[c.peer])inkC(c.gx+PW/2+20,c.gy+34,13,"#4a4658",3)},
  overlay(){const s=G.oc;if(!s)return;const now=Date.now(),t=performance.now();
    // tentacles and cannonballs sit above the players
    ctx.save();ctx.translate(-camX,-camY);for(const q of s.T)if(now>=q.a)ocDrawArm(q,now);
    for(const q of s.W)if(now>=q.a&&now<q.a+OC.SWD){const x=ocSwX(q),c=s.ph>=3?"#f07a8c":s.ph===2?"#e58ac0":"#b88be0",L=OC.Y1-OC.Y0+34;ctx.save();ctx.translate(x,OC.Y0-34);ctx.beginPath();ctx.moveTo(-34,0);ctx.quadraticCurveTo(-34-q.d*46,L*.5,-15,L);ctx.quadraticCurveTo(0,L+20,15,L);ctx.quadraticCurveTo(34-q.d*46,L*.5,34,0);ctx.closePath();ctx.fillStyle=c;ctx.fill();ctx.strokeStyle=SI;ctx.lineWidth=5;ctx.stroke();ctx.restore()}
    for(const q of s.K){const u=1-(q.a-now)/900;if(u>0&&u<1){const x0=ocHead(s);inkC(x0+(q.x-x0)*u,170+(q.y-170)*u-Math.sin(u*3.14)*130,15,"#5a4688",3)}}
    for(const z of s.sh){const u=clamp((now-z.t)/520,0,1),x=OC.CN[z.c];inkC(x,OC.CY-40-(OC.CY-160)*u,15-4*u,"#4a4658",3)}ctx.restore();
    timerText(s.end);ocBar(W/2,58,520,s.hp/s.mx,s.ph>=3?"#ff5a6e":s.ph===2?"#ff9a4d":"#c45cff",22);ctx.textAlign="center";ctx.fillStyle="#000";ctx.font=`30px ${FONT_D}`;ctx.fillText("🐙",W/2-284,68);
    ocBar(136,34,170,s.wt/100,s.wt>70?"#ff5a6e":"#6ea8ff",18);ctx.font=`24px ${FONT_D}`;ctx.fillText("🌊",32,43);
    if(s.chg){const l=clamp((s.chg.e-now)/5600,0,1);outlined(ctx,`약점 ${s.chg.g}/${s.chg.need}`,W/2,112,Math.floor(t/140)%2?"#ffcf3d":"#fff",36,FONT_D,7);ocBar(W/2,128,220,l,"#ffcf3d",10)}
    else if(s.sg){const g=s.sg,l=clamp((g.e-now)/(g.k==="sw"?15000:17000),0,1);outlined(ctx,g.k==="sw"?`대포 구출 ${g.g}/${g.need}`:g.A.length>1?"양쪽 다리 떼기":"난간 다리 떼기",W/2,112,Math.floor(t/140)%2?"#ffcf3d":"#fff",36,FONT_D,7);ocBar(W/2,128,220,l,"#ffcf3d",10)}
    else if(now<s.st)outlined(ctx,"기절 · 2배",W/2,112,"#5ef0c0",36,FONT_D,7);
    if(s.ph===4&&!s.won){outlined(ctx,"모두 모이기!",W/2,122,"#ffcf3d",58,FONT_D,9);ocBar(W/2,146,260,clamp((s.fin.e-now)/OC.FIN,0,1),"#ffcf3d",12)}
    const g=ocGrabbed(myPeer),h=ocNearHole(feet(me.x,me.y));if(!s.won&&xtL.ban&&t-xtL.ban<1900&&s.ph<4)outlined(ctx,s.ev&&s.ev.k==="rage"?"💢":["","","⚠ 먹물 바다","⚠ 배 끌기"][s.ph]||"",W/2,H/2-20,"#ff5a6e",64,FONT_D,9);
    const sw=s.W.some(q=>now>q.b0&&now<q.a+OC.SWD);hint(g?"🆘 동료 구조 대기":sw?["🐙 쓸기! ",{k:"jump"}," 점프"]:ocTilt()?["🐙 난간 다리 ",{k:"shove"}," 때리기"]:s.ph===4?"💣 가운데로":ocMine()?["💣 대포 앞 ",{k:"grab"}," 넣기·발사"]:h?["🔨 ",{k:"grab"}," 꾹 = 막기"]:["💣 ",{k:"grab"}," 줍기·발사 · ",{k:"shove"}," 다리 때리기"],g?"#ff5a6e":undefined)},
  timeup(){ocOver(false)}
});
function ocBar(x,y,w,u,col,h){h=h||12;inkR(x-w/2,y-h/2,w,h,h/2,"#fffdf8",3);if(u>.01)inkR(x-w/2,y-h/2,Math.max(h,w*clamp(u,0,1)),h,h/2,col,3)}
function ocNearCn(f){let b=-1,bd=100;const ea=ocEaten();OC.CN.forEach((x,i)=>{if(i===ea)return;const d=Math.hypot(x-f.x,OC.CY-f.y);if(d<bd){bd=d;b=i}});return b}
const ocNearBox=f=>OC.BX.some(q=>Math.hypot(q[0]-f.x,q[1]-f.y)<76);
function ocNearHole(f){const s=G.oc;let b=null,bd=56;for(const q of s?s.ho:[]){const d=Math.hypot(q.x-f.x,q.y-f.y);if(d<bd){bd=d;b=q}}return b}
function ocNearArm(f,m){const s=G.oc,now=Date.now();let b=null,bd=m||78;for(const q of s.T){if(now<q.a||q.dn||q.m||q.p===myPeer)continue;const r=ocRect(q),dx=Math.max(r.x-f.x,0,f.x-r.x-r.w),dy=Math.max(r.y-f.y,0,f.y-r.y-r.h),d=Math.hypot(dx,dy)-(q.p?20:0);if(d<bd){bd=d;b=q}}return b}
function ocDrawCannon(k){const s=G.oc,on=s&&s.cn[k.cn];if(ocEaten()===k.cn){tdArt(k.x,k.y,g=>{SP(g,"M-24 6L-14 -8L-4 4L6 -10L16 2L24 -4L22 16L-22 16Z","#8a5a3a",3.2)});return}tdArt(k.x,k.y,g=>{SP(g,SE(-18,12,9,9),"#8a5a3a",3);SP(g,SE(18,12,9,9),"#8a5a3a",3);SP(g,"M-19 10L-14 -52L14 -52L19 10C12 20 -12 20 -19 10Z","#6d6a80",3.6);SP(g,"M-18 -58L18 -58L17 -46L-17 -46Z","#8d8aa2",3.2)});if(on)tdArt(k.x,k.y-74,g=>SP(g,"M-11 -4L11 -4L0 11Z",Math.floor(performance.now()/180)%2?"#ffcf3d":"#fff",3))}
function ocDrawCrate(k){inkR(k.x-34,k.y-34,68,44,6,"#c98d55",3.6);for(const [a,b] of [[-16,-34],[4,-38],[20,-32]])inkC(k.x+a,k.y+b,12,"#4a4658",3)}
function ocDrawBoss(t){const s=G.oc,x=s?ocHead(s):640,now=Date.now(),st=s&&now<s.st,ch=s&&s.chg,p=s?s.ph:1,hit=s&&s.ev&&s.ev.k==="hit"&&now-s.ev.at<180,won=s&&s.won,sc=(ch?1.13+Math.sin(t*16)*.03:1)*(hit?.94:1);
  tdArt(x,190+Math.sin(t*2)*5+(won?clamp((now-(s.won-2600))/1600,0,1)*200:0),g=>{const c=hit?"#fff":p>=3?"#f07a8c":p===2?"#e58ac0":"#b88be0";
    SP(g,"M-104 70C-128 -20 -104 -132 0 -134C104 -132 128 -20 104 70Z",c,5);SF(g,"M-72 -70C-62 -104 -28 -118 0 -118C-30 -106 -52 -88 -60 -58Z","rgba(255,255,255,.4)");
    if(st||won){SL(g,"M-52 -34L-24 -8M-24 -34L-52 -8M24 -34L52 -8M52 -34L24 -8",SI,7)}
    else{for(const k of[-1,1]){SP(g,SE(k*38,-22,24,ch?28:22),"#fff",4);SF(g,SE(k*38,-18,10,12),SI);SF(g,SE(k*38-4,-24,3.6,4),"#fff")}SL(g,p>=2||ch?"M-66 -56L-20 -42M66 -56L20 -42":"M-62 -50L-22 -48M62 -50L22 -48",SI,7)}
    if(ocEaten()>=0){SP(g,SE(0,26,30,24),"#7a2f4a",4);SP(g,"M-13 20L-10 74L10 74L13 20Z","#6d6a80",3.6);SP(g,"M-15 74L15 74L14 62L-14 62Z","#8d8aa2",3.2)}else SP(g,ch?SE(0,26,24,20):"M-20 18C-10 30 10 30 20 18C16 40 -16 40 -20 18Z","#7a2f4a",4)},sc)}
function ocDrawRail(q,now){const R=ocRail(q),x=q.sd<0?OC.X0-40:OC.X1+40,c=q.hi&&now-q.hi<120?"#fff":"#d94f6a";if(q.h<=0){ctx.globalAlpha=.35}
  ctx.save();ctx.translate(x,472);ctx.scale(-q.sd,1);const k=Math.sin(now*.012)*4;ctx.beginPath();ctx.moveTo(-20,-46);ctx.lineTo(70+k,-34);ctx.quadraticCurveTo(132+k,-26,128+k,8);ctx.quadraticCurveTo(120+k,42,84+k,30);ctx.quadraticCurveTo(100+k,10,70+k,12);ctx.lineTo(-20,34);ctx.closePath();ctx.fillStyle=c;ctx.fill();ctx.strokeStyle=SI;ctx.lineWidth=5;ctx.lineJoin="round";ctx.stroke();ctx.fillStyle="rgba(255,255,255,.6)";for(let i=0;i<3;i++){ctx.beginPath();ctx.ellipse(18+i*32,-4,8,10,0,0,7);ctx.fill()}ctx.restore();ctx.globalAlpha=1;
  if(q.h>0){ocBar(x-q.sd*66,424,96,q.h/q.m,"#ffd35c",14);const b=Math.sin(now*.01)*6;tdArt(x-q.sd*66,388+b,g=>SP(g,"M-13 -10L13 -10L0 12Z","#ffcf3d",3.4))}}
function ocDrawArm(q,now){const u=q.dn?1-clamp((now-q.dn)/400,0,1):clamp((now-q.a)/130,0,1),L=(q.l+30)*u,w=OC.LW*.72,p=G.oc.ph,c=q.hi&&now-q.hi<120?"#fff":q.g?"#c77be8":p>=3?"#f07a8c":p===2?"#e58ac0":"#b88be0";
  ctx.save();if(q.d===0){ctx.translate(q.c,OC.Y0-30)}else if(q.d>0){ctx.translate(OC.X0-30,q.c-10);ctx.rotate(-Math.PI/2)}else{ctx.translate(OC.X1+30,q.c-10);ctx.rotate(Math.PI/2)}
  ctx.beginPath();ctx.moveTo(-w/2,0);ctx.lineTo(-w*.4,L-20);ctx.quadraticCurveTo(-w*.3,L+12,0,L+12);ctx.quadraticCurveTo(w*.3,L+12,w*.4,L-20);ctx.lineTo(w/2,0);ctx.closePath();ctx.fillStyle=c;ctx.fill();ctx.strokeStyle=SI;ctx.lineWidth=5;ctx.lineJoin="round";ctx.stroke();
  ctx.fillStyle="rgba(255,255,255,.55)";for(let y=30;y<L-10;y+=38){ctx.beginPath();ctx.ellipse(w*.16,y,9,7,0,0,7);ctx.fill()}ctx.restore();
  if(!q.dn&&!q.m){const tp=ocTip(q),m=q.p?3:2;ocBar(tp.x,tp.y+34,54,q.h/Math.max(m,2+Math.ceil(ocN()/3)),q.p?"#ff5a6e":"#ffd35c",10);if(q.p){ctx.textAlign="center";outlined(ctx,"SOS",tp.x,tp.y-96,"#ff5a6e",26,FONT_D,6)}}}
// the punch key hits tentacles here, never friends
const _tdShoveOc=tdShove;tdShove=function(now){if(G.m!=="octo"||G.ph!=="play")return _tdShoveOc(now);if(me.s!=="ok"||frozen()||now<(me.shoveCd||0)||!G.oc||ocGrabbed(myPeer))return;
  me.shoveT=now;me.shoveCd=now+380;const f=feet(me.x,me.y),A=ocTilt()&&G.oc.sg.A.find(z=>{const r=ocRail(z);return z.h>0&&Math.hypot(Math.max(r.x-f.x,0,f.x-r.x-r.w),Math.max(r.y-f.y,0,f.y-r.y-r.h))<72}),q=A?null:ocNearArm(f),d=me.dir||{x:me.f||1,y:0};
  if(A){shoveAim(80,A.sd,(472-f.y)/90,true);toHost("opa",{s:A.sd});if(!BOT){sfx2("shove",.8);popup(f.x+A.sd*40,f.y-20,"퍽","#ffcf3d")}return}
  if(!q){shoveAim(70,d.x,d.y,false);return}
  const r=ocRect(q),x=clamp(f.x,r.x,r.x+r.w)-f.x,y=clamp(f.y,r.y,r.y+r.h)-f.y;shoveAim(80,x||d.x*30,y||d.y*30,true);toHost("opu",{i:q.i});if(!BOT){sfx2("shove",.8);popup(f.x+x,f.y+y-20,"퍽","#ffcf3d")}};
const _pressOc=press;press=function(a,down){if(a==="grab"&&!BOT&&G.m==="octo"&&G.ph==="play"&&entered){if(!down){xtL.fx=false;return}const f=feet(me.x,me.y);if(!ocMine()&&ocNearHole(f)&&!(ocNearCn(f)>=0&&G.oc.cn[ocNearCn(f)])){xtL.fx=true;return}}return _pressOc(a,down)};
addEventListener("blur",()=>{if(G.m==="octo")xtL.fx=false});
// the whole picture leans with the ship
{let a=0;const cv=document.getElementById("cv")||document.querySelector("canvas"),r=render;render=function(...z){r.apply(this,z);if(BOT)return;const want=G.m==="octo"&&G.ph==="play"?ocTilt()*1.5:0;if(!want&&!a)return;a+=(want-a)*Math.min(1,lastDt*4);if(!want&&Math.abs(a)<.03)a=0;cv.style.transform=a?`rotate(${a.toFixed(2)}deg) scale(${(1+Math.abs(a)*.014).toFixed(3)})`:""}}
botAI("octo",(b,k)=>{const s=G.oc,ai=aiOf(b);if(!s)return;const f=feet(me.x,me.y),now=Date.now(),t=performance.now(),still=()=>{tdJoy={x:0,y:0}};xtL.fx=false;if(ocGrabbed(myPeer)){still();return}
  // 1. out from under a slam (noticed after a human beat)
  for(const q of s.W){const x=ocSwX(q),v=(OC.X1-OC.X0+140)/OC.SWD*1000,tt=now<q.a?(q.a-now)/1000+Math.abs((q.d>0?OC.X0-70:OC.X1+70)-f.x)/v:(f.x-x)*q.d/v;if(ai.sw!==q.i){ai.sw=q.i;ai.sj=.2+(Math.random()+Math.random()-1)*(.34-.16*k.s);ai.sd=0}if(!ai.sd&&tt>0&&tt<ai.sj&&(me.z||0)<=0){ai.sd=1;jumpQueued=true}}
  for(const q of s.K){if(now>q.a||now<q.a-OC.INKW*ocD().w+330+(1-k.s)*260)continue;const dx=f.x-q.x,dy=f.y-q.y,d=Math.hypot(dx,dy);if(d<OC.INK+8){ai.lbl="피하기";tdJoy={x:dx/(d||1)||1,y:dy/(d||1)};return}}
  for(const q of s.T){if(now>q.a||now<(q.tk?q.lk:q.b0+100)+190+(1-k.s)*230)continue;const r=ocRect(q);if(!ocIn(r,f,22))continue;ai.lbl="피하기";if(q.d===0){const g=f.x<q.c&&q.c-OC.LW>OC.X0+20||q.c+OC.LW>OC.X1-20?-1:1;tdJoy={x:g,y:.15}}else{const g=f.y<q.c&&q.c-OC.LW>OC.Y0+50||q.c+OC.LW>OC.Y1-20?-1:1;tdJoy={x:.1,y:g}}return}
  if(s.ph===4){ai.lbl="모이기";const a=(aiHash(b.id)%628)/100;tdSteer(b,OC.FX+Math.cos(a)*62,OC.FY+Math.sin(a)*44,{near:14});return}
  const hit=q=>{const r=ocRect(q),tx=clamp(f.x,r.x,r.x+r.w),ty=clamp(f.y,r.y,r.y+r.h),d=Math.hypot(tx-f.x,ty-f.y);if(d>52)tdSteer(b,tx,ty,{near:44});else{still();aiPress(b,"shove",{aim:()=>({x:tx,y:ty})})}};
  // 2. a friend is held
  const sos=s.T.find(q=>q.p&&now>q.a&&aiTaken("oa"+q.i,b)<3);if(sos){ai.lbl="구출";aiMark("oa"+sos.i,b);hit(sos);return}
  // the ship is being dragged: split over the two rails
  if(ocTilt()){let a=null,bd=1e9;for(const z of s.sg.A){if(z.h<=0)continue;const x=z.sd<0?OC.X0+110:OC.X1-110;let n=aiTaken("or"+z.sd,b);for(const p of allPeers())if(!BOTS.has(p)){const g=ffeet(p);if(g&&Math.hypot(g.x-x,g.y-472)<130)n++}const d=Math.hypot(x-f.x,472-f.y)+n*420;if(d<bd){bd=d;a=z}}
    if(a){ai.lbl="난간";aiMark("or"+a.sd,b);const x=a.sd<0?OC.X0+118:OC.X1-118,y=472+((aiHash(b.id)%5)-2)*22;if(Math.hypot(x-f.x,y-f.y)>46)tdSteer(b,x,y,{near:20});else{tdJoy={x:-ocTilt()*.4,y:0};aiPress(b,"shove",{aim:()=>({x:x+a.sd*60,y:472})})}return}}
  const c=ocNearCn(f),hx=ocHead(s),lane=OC.CN.indexOf(OC.CN[s.h1]);
  if(c>=0&&s.cn[c]&&Math.abs(hx-OC.CN[c])<110&&now-s.hm>700){ai.lbl="발사";still();aiPress(b,"grab");return}
  // 3. a ball in hand: the cannon the head is (going) at
  if(ocMine()){ai.lbl="장전";let i=!s.cn[lane]&&lane!==ocEaten()?lane:[0,1,2].filter(i=>!s.cn[i]&&i!==ocEaten()).sort((a,z)=>Math.abs(OC.CN[a]-f.x)-Math.abs(OC.CN[z]-f.x))[0];if(i===undefined)i=lane;tdSteer(b,OC.CN[i],OC.CY+48,{near:14});if(c>=0&&!s.cn[c]&&(c===i))aiPress(b,"grab");return}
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
