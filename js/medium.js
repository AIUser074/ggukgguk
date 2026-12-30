"use strict";
// ---------- 중간 게임: 꾹꾹 기차 · 광산 레이스 · 다가오는 벽 · 재난 생존 · 팀 릴레이 · 피구 ----------
XKEYS.push("tn","mn","wl","ds","ry","db");
XTOPICS.push("tpick","tcrash","mdig","mfin","rpass","rdrop","rpick","rfin","dbp","dbt","dbh","dbc");
const msfx=(n,v)=>{if(typeof sfx==="function")sfx(n,v)};
const mSec=()=>(Date.now()-G.st)/1000;

// ================= 🐥 꾹꾹 기차 (top-down) =================
const TN_SEG=26;
function drawChick(x,y,t,k,flip){oAt(x,y-10+Math.sin(t*10+k)*2,()=>oSpr("chick",0,0,[-20,-20,40,38],g=>{SL(g,"M-4 10L-4 14M4 10L4 14","#ff9a4d",2.6);SP(g,"M0 -12C8 -12 12.6 -6 12.4 1C12 8 7 11.4 0 11.4C-7 11.4 -12 8 -12.4 1C-12.6 -6 -8 -12 0 -12Z","#ffd95f",2.8);SL(g,"M-1 -12C-2 -15 -4 -16 -5 -15",SI,2.2);SP(g,"M9 -3L16.4 -.4L9.4 2.6Z","#ff9a4d",2);SF(g,SE(5,-3.6,1.7,2),SI);SF(g,SE(4,1.4,2.4,1.5),"#ffb0a0");SL(g,"M-8 1C-7 6 -2 6 -1 2","#e8b03a",2.2)}),0,flip?-1:1,1)}
function tnTrail(p){const tr=xtL.tr||(xtL.tr={});return tr[p]||(tr[p]=[])}
function tnRecord(){const s=G.tn;if(!s)return;for(const p of allPeers()){const g=ffeet(p);if(!g)continue;const L=tnTrail(p),l=L[L.length-1];
  if(!l||Math.hypot(g.x-l[0],g.y-l[1])>5){L.push([g.x,g.y]);const need=((s.n[p]|0)+2)*TN_SEG/5+20;while(L.length>need)L.shift()}}}
function tnCars(p){const s=G.tn,n=s?s.n[p]|0:0;if(!n)return[];const L=tnTrail(p),out=[];let acc=0,want=TN_SEG;
  for(let i=L.length-1;i>0&&out.length<n;i--){const a=L[i],b=L[i-1],d=Math.hypot(a[0]-b[0],a[1]-b[1]);
    while(acc+d>=want&&out.length<n){const u=(want-acc)/(d||1);out.push({x:a[0]+(b[0]-a[0])*u,y:a[1]+(b[1]-a[1])*u,f:b[0]>a[0]});want+=TN_SEG}acc+=d}
  return out}
addMode("train",{name:"병아리 기차",icon:"🐥",desc:"병아리 모아 기차 · 몸통에 부딪히면 절반 흩어짐 (탑다운)",min:1,opts:[],
  keys:["🐥 병아리 줍기 · 남의 기차에 부딪히면 절반 잃음 · ",{k:"grab"}," 대시"],ai:{items:()=>(G.tn?G.tn.c:[]).map(c=>({x:c[1],y:c[2],v:1}))}},{key:"tn",td:true,
  cfg:{spd:.9,dcd:()=>1600},
  make(R){const w=Math.round(1500*mapS()),h=Math.round(900*mapS()),rocks=[];
    for(let k=0,nt=Math.round(10*mapS()*mapS());k<nt;k++){for(let tr=0;tr<20;tr++){const x=120+R()*(w-240),y=120+R()*(h-240);if(rocks.some(q=>Math.hypot(q.x-x,q.y-y)<220))continue;rocks.push({x,y,r:24,tree:true});break}}
    return{id:"farm",w,h,rocks,void:"#2a3a14",floor(){floorTiles(0,0,w,h,80,"#b4d880","#acd278");
      ctx.fillStyle="rgba(200,160,100,.4)";for(let y=160;y<h;y+=320)ctx.fillRect(0,y,w,26);
      ctx.strokeStyle=SI;ctx.lineWidth=12;ctx.strokeRect(5,5,w-10,h-10);ctx.strokeStyle="#dcb078";ctx.lineWidth=6;ctx.strokeRect(5,5,w-10,h-10)}}},
  arena(){return tdMap()},
  start(){G.tn={c:[],n:{},nid:1,im:{},end:G.st+tmo("train",60)*1000,lg:[],sp:0}},
  host(){const s=G.tn;if(!s)return;const now=Date.now(),M=tdMap(),cap=8+3*allPeers().length;
    if(s.c.length<cap&&now>=s.sp){s.sp=now+(now<G.st?120:550);for(let tr=0;tr<30;tr++){const x=60+Math.random()*(M.w-120),y=60+Math.random()*(M.h-120);if(tdFree(M,x,y,22)){s.c.push([s.nid++,Math.round(x),Math.round(y)]);break}}}
    if(now>=s.end)rankEnd(s.n,v=>`🐥 ${v}마리`,"🐥")},
  on(topic,from,d){const s=G.tn,now=Date.now();if(!s||now<G.st||now>=s.end)return;
    if(topic==="tpick"){const i=s.c.findIndex(c=>c[0]===(d.i|0));if(i<0)return;const c=s.c[i],q=ffeet(from);if(q&&Math.hypot(q.x-c[1],q.y-c[2])>140)return;s.c.splice(i,1);s.n[from]=(s.n[from]|0)+1}
    if(topic==="tcrash"){const n=s.n[from]|0;if(!n||now<(s.im[from]||0))return;const lose=Math.ceil(n/2),q=ffeet(from)||{x:300,y:300},M=tdMap();s.n[from]=n-lose;s.im[from]=now+2500;
      for(let k=0;k<lose;k++){for(let tr=0;tr<12;tr++){const a=Math.random()*7,r=60+Math.random()*110,x=q.x+Math.cos(a)*r,y=q.y+Math.sin(a)*r;if(tdFree(M,x,y,20)){s.c.push([s.nid++,Math.round(x),Math.round(y)]);break}}}
      s.lg.push({t:from,by:String(d.by||""),n:lose,at:now});if(s.lg.length>6)s.lg.shift()}},
  speed(){const s=G.tn;return 1-Math.min(.22,((s&&s.n[myPeer])|0)*.01)},
  round(){placeMe(tdSpawn(tdMap()));xtL.tr={};xtL.pk={};xtL.seen={}},
  tick(dt,now){const s=G.tn;if(!s)return;tnRecord();
    for(const l of s.lg){const key=l.at+"/"+l.t;if(xtL.seen[key])continue;xtL.seen[key]=1;const q=posOf(l.t);if(q){popup(q.x+PW/2,q.y-30,`-${l.n}🐥`,"#ff5a6e");stars(q.x+PW/2,q.y+30)}
      if(l.t===myPeer)toast(`🐥 기차 충돌 · ${l.n}마리 잃음`);msfx("boom",.4)}
    if(!playing()||Date.now()>=s.end)return;const f=feet(me.x,me.y);
    for(const c of s.c){if(Math.hypot(f.x-c[1],f.y-c[2])<34&&now-(xtL.pk[c[0]]||0)>500){xtL.pk[c[0]]=now;toHost("tpick",{i:c[0]});msfx("coin",.3);break}}
    if(Date.now()<(s.im[myPeer]||0)||now-(xtL.cr||0)<700)return;
    for(const p of allPeers()){if(p===myPeer)continue;for(const car of tnCars(p)){if(Math.hypot(f.x-car.x,f.y-car.y)<22){xtL.cr=now;toHost("tcrash",{by:p});return}}}},
  deco(t){const s=G.tn;if(!s)return;const pk=xtL.pk||{};for(const c of s.c){if(performance.now()-(pk[c[0]]||-1e9)<400)continue;
      ctx.fillStyle="rgba(0,0,0,.2)";ctx.beginPath();ctx.ellipse(c[1],c[2]+2,11,4,0,0,7);ctx.fill();drawChick(c[1],c[2],t,c[0],c[0]%2)}
    const blink=p=>Date.now()<(s.im[p]||0)&&Math.floor(t*10)%2;
    for(const p of allPeers()){if(blink(p))continue;const cars=tnCars(p);for(let i=cars.length-1;i>=0;i--){const c=cars[i];ctx.fillStyle="rgba(0,0,0,.2)";ctx.beginPath();ctx.ellipse(c.x,c.y+2,11,4,0,0,7);ctx.fill();drawChick(c.x,c.y,t,i,!c.f)}}},
  overlay(){const s=G.tn;if(!s)return;timerText(s.end);board(s.n,v=>v+"마리",70);
    if(Date.now()<(s.im[myPeer]||0)){ctx.textAlign="center";outlined(ctx,"💫 무적",W/2,82,"#bfeaff",24,FONT_D,5)}
    hint(["🐥 병아리 줍기 · 남의 기차 충돌 = 절반 잃음 · ",{k:"grab"}," 대시"])}
});

// ================= ⛏ 보물 광산 (platformer, tall) =================
// the point goes to whoever breaks the block — dropping down someone else's hole only gets you deeper, never points
const MN_ROWS=14,MN_COLS=16,MN_BW=80,MN_GAP=150,MN_Y0=220,MN_H=MN_Y0+MN_ROWS*MN_GAP+240;
const MN_T={d:{h:2,v:0,c:"#b98a62"},s:{h:4,v:0,c:"#9a9aae"},x:{h:1,v:0,c:"#d86a54"},c:{h:2,v:1,c:"#b98a62",o:"#4a4657"},v:{h:3,v:2,c:"#a8805f",o:"#e4ecf6"},
  g:{h:3,v:4,c:"#a8764e",o:"#ffd35c"},m:{h:4,v:8,c:"#7e6a84",o:"#8fe8f5"}};
function mineArena(){if(xtL.mna&&xtL.mnad===G.sd)return xtL.mna;const R=rng((G.sd||1)*83+1),P=[];
  for(let r=0;r<MN_ROWS;r++){const f=r/(MN_ROWS-1);
    for(let c=0;c<MN_COLS;c++){const u=R();let ty="d",acc=0;for(const [t,pr] of [["s",.08+.2*f],["x",r?.035:0],["c",.22-.12*f],["v",.07+.12*f],["g",.02+.13*f],["m",f>.35?.01+.09*f:0]]){acc+=pr;if(u<acc){ty=t;break}}
      P.push({x:c*MN_BW,y:MN_Y0+r*MN_GAP,w:MN_BW,h:MN_GAP-14,bi:r*MN_COLS+c,ty,row:r})}}
  const fl={x:0,y:MN_Y0+MN_ROWS*MN_GAP,w:W,h:40,ground:true};P.push(fl);
  xtL.mna={id:"mine",w:W,h:MN_H,plats:P,fl,sky:["#1a1008","#2a1a10"],
    spawn(){return{x:80+Math.random()*(W-200),y:MN_Y0-PH}},
    bg(){ctx.fillStyle="#54392a";ctx.fillRect(0,0,W,H);for(let i=0;i<24;i++)oAt((i*211)%W,(i*97)%H,g=>SF(g,"M0 8C-2 0 8 -4 18 -3C30 -4 38 2 34 9C28 15 6 15 0 8Z","#48301f"),0,1+i%3*.4)},
    plat(p,x,y,t){if(p.broken)return true;if(p.bi==null){oGround(0,y,W,"#7a5a44","#a8805f");return true}
      const T=MN_T[p.ty],dk=Math.min(.35,p.row*.025);const hh=p.h|0,cc=darker(T.c,1-dk);const X=x,Y=y;oSpr("mn"+G.sd+"_"+p.bi,X,Y,[-4,-4,p.w+8,p.h+8],()=>{const x=0,y=0;oAt(x+1,y+1,g=>{SP(g,oBoxD(p.w-2,hh-2,9),cc,2.8);g.save();g.clip(rp(oBoxD(p.w-2,hh-2,9)));SF(g,p.row===0?"M-4 -4L84 -4L84 9C76 16 70 8 62 11C54 16 46 9 38 12C30 16 22 8 14 12C8 15 2 11 -4 12Z":"M-4 -4L84 -4L84 7L-4 7Z",p.ty==="s"?"#c4c6d4":p.row===0?"#8cc474":darker(T.c,1.08-dk));g.restore();SL(g,oBoxD(p.w-2,hh-2,9),SI,2.8)});
      for(let k=0;k<3;k++)oAt(x+10+((p.bi*37+k*29)%(p.w-28)),y+24+((p.bi*13+k*31)%(p.h-46)),g=>SF(g,SE(4,3,5.5,3.6),"rgba(74,52,64,.22)"));
      if(T.o)for(let k=0;k<(p.ty==="m"?3:4);k++){const ox=x+14+((p.bi*53+k*41)%(p.w-28)),oy=y+26+((p.bi*29+k*47)%(p.h-46)),r=p.ty==="m"?9:6+(k%2)*2;
        oAt(ox,oy,g=>{if(p.ty==="m"){SP(g,"M-5 -8L5 -8L10 -2L0 10L-10 -2Z",T.o,2.4);SF(g,"M-4 -6.4L0 -6.4L-3 -2.4L-7 -2.4Z","#fffdf8")}else{SP(g,"M-8 2C-9 -5 -3 -9 3 -8C9 -7 11 0 8 5C4 9 -6 9 -8 2Z",T.o,2.4);if(p.ty!=="c")SF(g,SE(-2.6,-3,2.2,1.6),"#fffdf8")}},0,r/9)}
        if(T.v){ctx.textAlign="center";outlined(ctx,"+"+T.v,x+p.w/2,y+30,p.ty==="c"?"#fff":T.o,16,FONT_D,4)}});
      if(p.ty==="x"){ctx.textAlign="center";outlined(ctx,"💣",x+p.w/2,y+p.h/2+10,"#fff",26,FONT_D,3)}
      const dg=xtL.dg;if(dg&&dg.i===p.bi){const u=clamp(dg.u,0,1);ctx.strokeStyle=SI;ctx.lineWidth=3.4;ctx.lineCap="round";ctx.beginPath();
        for(let k=0;k<Math.ceil(u*5);k++){const a=k*1.3;ctx.moveTo(x+p.w/2,y+12);ctx.lineTo(x+p.w/2+Math.cos(a)*30*u,y+12+Math.abs(Math.sin(a))*40*u)}ctx.stroke();ctx.lineCap="butt"}
      return true}};xtL.mnad=G.sd;return xtL.mna}
const mnBroken=i=>!!(G.mn&&G.mn.b[i]==="1");
function mnBreak(s,ids){const a=s.b.split("");for(const i of ids)if(i>=0&&i<a.length)a[i]="1";s.b=a.join("")}
const mnFloor=()=>Math.max(0,Math.min(MN_ROWS,Math.floor((me.y+PH-MN_Y0)/MN_GAP)));
addMode("mine",{name:"보물 광산",icon:"⛏",desc:"광석 캐서 점수 · 깊을수록 비쌈 · 밟으면 20% 뺏기",min:1,opts:[],
  keys:["⛏ ",{k:"jump"}," 착지 = 캐기 · 깬 사람만 점수 · 머리 밟기 = 20% 뺏기"]},{key:"mn",
  arena(){return mineArena()},
  start(){G.mn={b:"0".repeat(MN_ROWS*MN_COLS),sc:{},lg:[],end:G.st+tmo("mine",60)*1000,ev:null}},
  host(){const s=G.mn;if(!s||Date.now()<G.st)return;if(Date.now()>=s.end)rankEnd(s.sc,v=>v+"점","⛏")},
  on(topic,from,d){const s=G.mn,now=Date.now();if(!s||now<G.st||now>=s.end)return;
    if(topic==="mdig"){const i=d.i|0,a=mineArena(),p=a.plats[i];if(!p||p.bi!==i||mnBroken(i))return;const ids=[i];
      if(p.ty==="x"){const r=p.row,c=i%MN_COLS;for(let dr=0;dr<=2;dr++)for(let dc=-1;dc<=1;dc++){const rr=r+dr,cc=c+dc;if(rr<MN_ROWS&&cc>=0&&cc<MN_COLS&&!mnBroken(rr*MN_COLS+cc))ids.push(rr*MN_COLS+cc)}s.ev={i,at:now}}
      let pts=0;for(const j of [...new Set(ids)])pts+=MN_T[a.plats[j].ty].v;mnBreak(s,ids);
      if(pts){s.sc[from]=(s.sc[from]|0)+pts;s.lg.push({i,by:from,v:pts,at:now});if(s.lg.length>8)s.lg.shift()}}
    if(topic==="msteal"){const by=String(d.by||"");if(!allPeers().includes(by)||by===from)return;const take=Math.floor((s.sc[from]|0)*.2);if(!take)return;
      s.sc[from]-=take;s.sc[by]=(s.sc[by]|0)+take;s.lg.push({t:from,by,v:take,at:now});if(s.lg.length>8)s.lg.shift()}},
  round(){const a=mineArena();for(const p of a.plats)p.broken=false;const ps=allPeers().sort(),i=Math.max(0,ps.indexOf(myPeer));placeMe({x:60+((i*173)%(W-160)),y:MN_Y0-PH});
    xtL.dg=null;xtL.dh={};xtL.og=true;xtL.seen={}},
  tick(dt,now){const s=G.mn,a=mineArena();if(!s)return;for(const p of a.plats)if(p.bi!=null&&s.b[p.bi]==="1")p.broken=true;
    if(s.ev&&s.ev.at!==xtL.ev){xtL.ev=s.ev.at;const p=a.plats[s.ev.i];if(p){boom(p.x+p.w/2,p.y+30);msfx("boom",.6)}}
    for(const l of s.lg){const key=l.at+"/"+(l.i??l.t);if(xtL.seen[key])continue;xtL.seen[key]=1;
      if(l.t){const q=posOf(l.t);if(q)popup(q.x+PW/2,q.y-30,`-${l.v}`,"#ff5a6e");if(l.t===myPeer)toast(`⛏ ${peerName(l.by)}에게 ${l.v}점 뺏김`);continue}
      if(l.by===myPeer)continue;const p=a.plats[l.i];if(p)popup(p.x+p.w/2,p.y-10,"+"+l.v,"#ffcf3d")}
    if(!playing()||Date.now()>=s.end)return;
    const landed=me.onGround&&!xtL.og;xtL.og=me.onGround;
    if(landed&&me.plat&&me.plat.bi!=null&&!me.plat.broken){const p=me.plat,T=MN_T[p.ty],hs=xtL.dh;hs[p.bi]=(hs[p.bi]|0)+1;xtL.dg={i:p.bi,u:hs[p.bi]/T.h};stars(me.x+PW/2,p.y+6);
      if(hs[p.bi]>=T.h){p.broken=true;toHost("mdig",{i:p.bi});msfx(p.ty==="x"?"boom":T.v?"coin":"stomp",.5);if(T.v)popup(p.x+p.w/2,p.y-10,"+"+T.v,p.ty==="c"?"#fff":T.o);xtL.dg=null;me.onGround=false;xtL.og=false}
      else msfx("stomp",.25)}},
  overlay(){const s=G.mn;if(!s)return;timerText(s.end);board(s.sc,v=>v+"점",70);ctx.textAlign="right";outlined(ctx,`⛏ ${mnFloor()}/${MN_ROWS}층`,W-20-HUDR,40,"#f4eefc",24);
    hint(["⛏ ",{k:"jump"}," 착지 = 캐기 · 깬 사람만 점수 · 머리 밟기 = 20% 뺏기"])}
});
const _recvMn=receive;receive=function(kind,from,d){const pre=G.m==="mine"&&kind==="stomp"&&playing()&&me.s!=="squash"&&performance.now()>=(me.immune||0);
  _recvMn(kind,from,d);if(pre&&me.s==="squash")toHost("msteal",{by:from})};
if(typeof botAI==="function")botAI("mine",(b,k)=>{const a=mineArena(),ai=aiOf(b),s=G.mn;if(!me.onGround||!me.plat||me.plat.bi==null){if(me.onGround&&me.plat&&me.plat.bi==null)idleBrain(b);else{b.br.want=0;press3(b,0,false)}return}
  const p=me.plat,row=p.row,cx=cxOf(me),hs=xtL.dh||{};let best=null,bs=-1e9;
  for(let c=0;c<MN_COLS;c++){const q=a.plats[row*MN_COLS+c],qx=q.x+q.w/2,d=Math.abs(qx-cx),T=MN_T[q.ty];
    const sc=q.broken?.5-d/400:(T.v+(q.ty==="x"?3:0)+.6)/Math.max(1,T.h-(hs[q.bi]|0))-d/300+(ai.mb===q.bi?.4:0);if(sc>bs){bs=sc;best={q,qx}}}
  ai.mb=best.q.bi;ai.lbl=best.q.broken?"구멍으로":MN_T[best.q.ty].v?"광석":"파기";
  if(best.q===p){b.br.want=0;const off=cx<p.x+16?1:cx>p.x+p.w-16?-1:0;press3(b,off,false);if(Math.random()<lastDt*(2.2+k.s*4))aiPress(b,"jump");return}
  b.br.want=0;press3(b,Math.sign(best.qx-cx),false)});

// ================= 🧱 다가오는 벽 (platformer) =================
const WL_T=[{x:110,y:625,w:1060},{x:220,y:475,w:840},{x:340,y:325,w:600}],WL_TH=48;
const WL_ARENA={id:"wall",w:W,pit:1,plats:WL_T.map((t,i)=>({x:t.x,y:t.y,w:t.w,h:22,tier:i})),sky:["#1a2440","#3a5a8a"],
  spawn(){const p=this.plats[Math.floor(Math.random()*3)];return{x:p.x+40+Math.random()*(p.w-80-PW),y:p.y-PH}},
  bg(t){for(let i=0;i<8;i++)oCloud((i*197+t*12)%(W+200)-100,90+(i%4)*50,.9,"rgba(255,255,255,.12)");oWave(H-52,6,.03,2,t,"#74cfae","#a4e6cc",[22,"#52ab8d"])},
  plat(p,x,y,t){const w=wlNow(),open=w&&(w.cur||w.warn)&&(w.cur||w.next).open.includes(p.tier);oPlat(x,y,p.w,p.h,open?(Math.floor(t*6)%2?"#86dcc4":"#b0f2dd"):"#cbbce8",9);return true}};
const wlOpenY=i=>[WL_T[i].y-PH-34,WL_T[i].y+12];
function wlPlan(){if(xtL.wlp&&xtL.wlpd===G.sd)return xtL.wlp;const R=rng((G.sd||1)*97+7),L=[];let t=2.5;
  for(let k=0;k<200&&t<400;k++){const d=Math.max(1.2,2.5-k*.11),two=k<2||R()<Math.max(.12,.5-k*.05),a=Math.floor(R()*3);const open=two?[a,(a+1+Math.floor(R()*2))%3]:[a];
    L.push({k,t,d,dir:R()<.5?1:-1,open});t+=d+Math.max(.65,1.3-k*.06)}
  xtL.wlp=L;xtL.wlpd=G.sd;return L}
function wlNow(){if(G.ph!=="play"||G.m!=="wall")return null;const e=mSec();for(const w of wlPlan()){if(e<w.t)return{next:w,warn:e>w.t-1.3};if(e<w.t+w.d){const u=(e-w.t)/w.d;return{cur:w,x:w.dir>0?-WL_TH+u*(W+WL_TH*2):W+WL_TH-u*(W+WL_TH*2)}}}return null}
addMode("wall",{name:"다가오는 벽",icon:"🧱",desc:"구멍 뚫린 층에 서서 벽 피하기 (플랫포머)",min:1,elim:true,opts:[],keys:["🧱 초록 층 = 구멍 · 그 층에 서 있기"]},{key:"wl",
  arena(){return WL_ARENA},
  start(){G.wl={s:1}},
  host(){const now=Date.now();if(now<G.st)return;const alive=allPeers().filter(p=>!G.out.includes(p));if(G.n0>=2?alive.length<=1:alive.length===0)elimOver(alive,"🧱")},
  round(){placeMe(WL_ARENA.spawn())},
  tick(dt,now){if(!playing()||isOut(myPeer))return;const w=wlNow();
    if(w&&w.cur&&now>(xtL.wh||0)){const x0=w.x-WL_TH/2,x1=w.x+WL_TH/2;if(me.x+PW-6>x0&&me.x+6<x1){const top=me.y+6,bot=me.y+PH-2;
      if(!w.cur.open.some(i=>{const [a,b]=wlOpenY(i);return top>=a&&bot<=b})){xtL.wh=now+500;me.vx=w.cur.dir*1050;me.vy=-480;me.s="tumble";me.until=performance.now()+4000;me.onGround=false;
        popup(me.x+PW/2,me.y-10,"쾅!","#ffcf3d");msfx("stomp",.7);shakeUntil=Math.max(shakeUntil,now+200)}}}
    if(me.y>H+30&&now-xtReq>400){xtReq=now;toHost("fall",{})}},
  overlay(){const w=wlNow(),alive=allPeers().filter(p=>!isOut(p)).length,n=w?(w.cur||w.next).k+1:0;ctx.textAlign="left";outlined(ctx,`🧱 생존 ${alive}명 · ${n}번째 벽`,16,36,"#f4eefc",22);
    if(w&&(w.cur||w.warn)){const c=w.cur||w.next,x=w.cur?w.x:(c.dir>0?14:W-14),a=w.cur?1:.45;ctx.globalAlpha=a;
      const segs=[];let y=0;const opens=c.open.map(wlOpenY).sort((p,q)=>p[0]-q[0]);for(const [o0,o1] of opens){segs.push([y,o0]);y=o1}segs.push([y,H]);
      for(const [y0,y1] of segs){if(y1<=y0)continue;const xx=x-WL_TH/2,h=y1-y0;ctx.fillStyle=SI;roundRect(ctx,xx-3,y0-(y0?0:8),WL_TH+6,h+(y0?0:8)+(y1>=H?8:0),7);ctx.fill();ctx.fillStyle="#ff9f7a";roundRect(ctx,xx,y0+3-(y0?0:12),WL_TH,h-6+(y0?0:12)+(y1>=H?12:0),5);ctx.fill();
        ctx.strokeStyle="#c8664a";ctx.lineWidth=3;ctx.beginPath();let r=0;for(let yy=y0+24;yy<y1-8;yy+=24,r++){ctx.moveTo(xx+1,yy);ctx.lineTo(xx+WL_TH-1,yy);const o=r%2?WL_TH*.3:WL_TH*.7;ctx.moveTo(xx+o,yy-21);ctx.lineTo(xx+o,yy)}ctx.stroke()}
      ctx.globalAlpha=1;if(!w.cur){const L=c.dir>0;ctx.fillStyle="#ff5a6e";for(const [o0,o1] of opens){}
        ctx.textAlign="center";outlined(ctx,L?"벽 →":"← 벽",L?120:W-120,120,Math.floor(Date.now()/150)%2?"#ff5a6e":"#fff",36,FONT_D,7)}}
    if(isOut(myPeer))hint("👻 탈락 · 관전 중","#a99cc8");else hint("🧱 초록 층 = 구멍 · 그 층에 서 있기")}
});
if(typeof botAI==="function")botAI("wall",(b,k)=>{const w=wlNow(),ai=aiOf(b),P=WL_ARENA.plats;if(!w)return idleBrain(b);const c=w.cur||w.next;
  if(ai.wk!==c.k){ai.wk=c.k;ai.tier=Math.random()<.12*(1-k.s)?Math.floor(Math.random()*3):null;ai.off=(Math.random()-.5)*.5}
  if(!w.cur&&!w.warn&&(c.t-mSec())>2.2){const p=me.plat&&P.includes(me.plat)?me.plat:P[0];if(me.onGround&&me.plat===p){b.br.want=0;press3(b,0,false)}else goTo(b,p.x+p.w/2,p.y,{plat:p});ai.lbl="대기";return}
  const my=me.plat&&me.onGround?me.plat.tier:null;let t=ai.tier;if(t==null||!c.open.includes(t)&&ai.tier==null)t=c.open.includes(my)?my:c.open.slice().sort((a,b2)=>Math.abs(a-(my??0))-Math.abs(b2-(my??0)))[0];
  const p=P[t];ai.lbl="구멍 층 "+t;if(me.onGround&&me.plat===p){b.br.want=0;const cx=cxOf(me);press3(b,cx<p.x+40?1:cx>p.x+p.w-40?-1:0,false);return}
  goTo(b,p.x+p.w*(.5+ai.off),p.y,{plat:p,near:24})});

// ================= 🌪 재난 생존 (platformer) =================
const DS_ARENA=(()=>{const P=[{x:60,y:600,w:200},{x:340,y:600,w:200},{x:740,y:600,w:200},{x:1020,y:600,w:200},
  {x:190,y:450,w:180},{x:550,y:470,w:180},{x:910,y:450,w:180},{x:70,y:300,w:150},{x:390,y:310,w:150},{x:740,y:310,w:150},{x:1060,y:300,w:150},{x:560,y:180,w:160}].map((p,i)=>Object.assign(p,{h:20,di:i}));
  return{id:"disaster",w:W,pit:1,plats:P,sky:["#20283a","#5a6a8a"],
    spawn(){const ok=P.filter(p=>!p.broken);const p=ok[Math.floor(Math.random()*ok.length)]||P[0];return{x:p.x+p.w/2-PW/2,y:p.y-PH}},
    bg(t){const d=dsNow();if(d&&d.ty==="wind"){ctx.strokeStyle="rgba(255,255,255,.25)";ctx.lineWidth=3;for(let i=0;i<26;i++){const x=((i*173+t*700*d.dir)%(W+200)+W+200)%(W+200)-100,y=(i*67)%(H-60);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+60*d.dir,y);ctx.stroke()}}
      for(let i=0;i<5;i++)oCloud(((i*290+t*14)%(W+300))-150,90+(i%3)*50,1.1,"rgba(30,34,56,.35)");ctx.fillStyle="#2f2a4c";ctx.fillRect(0,H-40,W,40)},
    plat(p,x,y,t){if(p.broken)return true;const d=dsNow(),warn=d&&d.ty==="quake"&&d.q&&d.q.includes(p.di)&&!d.hit,sh=warn?Math.sin(t*70)*3:d&&d.ty==="quake"&&d.on?Math.sin(t*40+p.di)*1.5:0;
      oPlat(x+sh,y,p.w,p.h,warn&&Math.floor(t*12)%2?"#ff7a60":"#aeb0c4");for(let i=16;i<p.w-14;i+=30){ctx.fillStyle="rgba(74,52,64,.2)";roundRect(ctx,x+i+sh,y+9,13,4.5,2.2);ctx.fill()}return true}}})();
const DS_TY=["flood","quake","meteor","wind","bolt"],DS_NAME={flood:"🌊 홍수",quake:"🌋 지진",meteor:"☄️ 운석",wind:"🌪 강풍",bolt:"⚡ 번개"},DS_EV=6,DS_GAP=8,DS_T0=3;
function dsPlan(){if(xtL.dsp&&xtL.dspd===G.sd)return xtL.dsp;const R=rng((G.sd||1)*101+3),L=[];let order=[];
  for(let k=0;k<12;k++){if(!order.length){order=DS_TY.slice();for(let i=order.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[order[i],order[j]]=[order[j],order[i]]}if(L.length&&order[0]===L[L.length-1].ty)order.push(order.shift())}
    const ty=order.shift(),t=DS_T0+k*DS_GAP,ev={k,ty,t,dir:R()<.5?1:-1,pw:1+k*.12};
    if(ty==="quake"){const ids=[...Array(11).keys()];for(let i=ids.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]]}ev.q=ids.slice(0,Math.min(7,4+Math.floor(k/3)))}
    if(ty==="meteor"){ev.m=[];for(let i=0;i<14+k;i++)ev.m.push({t:t+.6+i*(5/(14+k)),x:Math.round(60+R()*(W-120))})}
    if(ty==="bolt"){ev.b=[];const n=6+Math.floor(k/2);for(let i=0;i<n;i++)ev.b.push({t:t+1.3+i*(4.4/(n-1)),x:Math.round(80+R()*(W-160))})}
    // from the 4th on, stray meteors fall during wind and quakes too
    if(k>=3&&(ty==="wind"||ty==="quake")){ev.m=[];const n=4+Math.floor(k/3);for(let i=0;i<n;i++)ev.m.push({t:t+1.4+i*(4/n),x:Math.round(60+R()*(W-120))})}
    L.push(ev)}
  xtL.dsp=L;xtL.dspd=G.sd;return L}
const dsFloodY=(d,a)=>{const top=440-Math.min(60,d.k*6);if(a<0)return H+40;if(a<3)return H+40-(H+40-top)*(a/3);if(a<4.9)return top;if(a<DS_EV)return top+(H+40-top)*((a-4.9)/1.1);return H+40};
function dsNow(){if(G.ph!=="play"||G.m!=="disas")return null;const e=mSec();for(const d of dsPlan()){if(e<d.t-2)return{pre:d,ty:null};if(e<d.t+DS_EV){const a=e-d.t;
  return Object.assign({},d,{a,on:a>=0,warn:a<0,hit:d.ty==="quake"&&a>=1.5,wy:d.ty==="flood"?dsFloodY(d,a):null})}}return null}
const dsGround=x=>{let y=H+40;for(const p of DS_ARENA.plats)if(!p.broken&&x>=p.x&&x<=p.x+p.w&&p.y<y)y=p.y;return y};
addMode("disas",{name:"재난 생존",icon:"🌪",desc:"홍수·지진·운석·강풍·번개 · 끝까지 버티기",min:1,elim:true,opts:[],keys:["🌪 재난마다 대처 · 낙하·물·번개 = 탈락"]},{key:"ds",
  arena(){return DS_ARENA},
  start(){G.ds={s:1}},
  host(){const now=Date.now();if(now<G.st)return;const alive=allPeers().filter(p=>!G.out.includes(p));
    if(G.n0>=2?alive.length<=1:alive.length===0)elimOver(alive,"🌪");else if(now-G.st>tmo("disas",90)*1000)elimOver(alive,"🌪")},
  round(){for(const p of DS_ARENA.plats)p.broken=false;dsPlan();placeMe(DS_ARENA.spawn());xtL.mi={};xtL.bi={}},
  tick(dt,now){const d=dsNow();for(const p of DS_ARENA.plats)p.broken=!!(d&&d.ty==="quake"&&d.hit&&d.q.includes(p.di));
    if(d&&d.ty&&xtL.ann!==d.k&&d.a>-2){xtL.ann=d.k;msfx("wrong",.4)}
    if(d&&d.ty==="quake"&&d.hit&&xtL.qk!==d.k){xtL.qk=d.k;shakeUntil=Math.max(shakeUntil,now+900);msfx("boom",.6)}
    const alive=playing()&&!isOut(myPeer),e=mSec(),cx=me.x+PW/2;
    if(d&&d.m)for(const m of d.m){if(xtL.mi[m.t]||e<m.t)continue;xtL.mi[m.t]=1;if(e-m.t>.4)continue;const gy=dsGround(m.x);
      if(alive&&Math.abs(cx-m.x)<80&&Math.abs(me.y+PH-gy)<90){me.vx=(cx>=m.x?1:-1)*720;me.vy=-560;me.s="tumble";me.until=performance.now()+5000;me.onGround=false}
      if(gy<H)boom(m.x,gy);msfx("boom",.3)}
    if(d&&d.ty==="bolt")for(const b of d.b){if(xtL.bi[b.t]||e<b.t)continue;xtL.bi[b.t]=1;if(e-b.t>.3)continue;xtL.fl=performance.now();msfx("boom",.5);
      if(alive&&Math.abs(cx-b.x)<44&&now-xtReq>300){xtReq=now;toHost("hit",{});popup(cx,me.y-20,"찌릿!","#ffcf3d")}}
    if(!alive)return;
    if(d&&d.ty==="wind"&&d.on)me.x=clamp(me.x+d.dir*(210+d.k*12)*dt,-40,W);
    if(d&&d.ty==="flood"&&me.y+PH>d.wy+14&&now-xtReq>400){xtReq=now;toHost("hit",{});popup(cx,d.wy-30,"꼬르륵","#6ea8ff")}
    if(me.y>H+30&&now-xtReq>400){xtReq=now;toHost("fall",{})}},
  deco(t){const d=dsNow();if(!d||!d.ty)return;const e=mSec();
    if(d.m)for(const m of d.m){const u=(e-(m.t-1.2))/1.2;if(u<0||u>1.05)continue;const gy=Math.min(dsGround(m.x),H-40);
      ctx.fillStyle=`rgba(255,40,40,${.2+.4*u})`;ctx.beginPath();ctx.ellipse(m.x,gy,20+60*u,8+6*u,0,0,7);ctx.fill();
      if(u>.55){const f=(u-.55)/.45,y=-80+(gy+80)*f*f;oMeteor(m.x,y,0)}}
    if(d.ty==="bolt")for(const b of d.b){const u=(e-(b.t-1.3))/1.3;if(u<0||u>1.25)continue;if(u<=1){ctx.fillStyle=`rgba(255,230,80,${.12+.25*u})`;ctx.fillRect(b.x-44,0,88,H);
        ctx.strokeStyle=Math.floor(t*10)%2?"#ffcf3d":"#fff";ctx.lineWidth=3;ctx.setLineDash([10,8]);ctx.strokeRect(b.x-44,0,88,H);ctx.setLineDash([])}
      else{ctx.lineJoin="round";ctx.strokeStyle=SI;ctx.lineWidth=16;ctx.beginPath();let x=b.x;ctx.moveTo(x,0);for(let y=0;y<H;y+=60){x=b.x+(Math.sin(y*.7+b.t)*24);ctx.lineTo(x,y)}ctx.stroke();ctx.strokeStyle="#ffd35c";ctx.lineWidth=10;ctx.stroke();ctx.strokeStyle="#fffdf8";ctx.lineWidth=3.5;ctx.stroke()}}},
  overlay(){const d=dsNow(),alive=allPeers().filter(p=>!isOut(p)).length;ctx.textAlign="left";outlined(ctx,`🌪 생존 ${alive}명`,16,36,"#f4eefc",22);
    if(d&&d.ty==="flood"&&d.wy<H){const y=d.wy,t=performance.now()/1000;ctx.fillStyle="rgba(100,165,240,.6)";ctx.beginPath();ctx.moveTo(0,H);for(let x=0;x<=W;x+=20)ctx.lineTo(x,y+Math.sin(x*.03+t*3)*6);ctx.lineTo(W,H);ctx.fill();
      ctx.strokeStyle="#bfe4ff";ctx.lineWidth=4;ctx.beginPath();for(let x=0;x<=W;x+=20)ctx.lineTo(x,y+Math.sin(x*.03+t*3)*6);ctx.stroke()}
    const fl=performance.now()-(xtL.fl||-1e9);if(fl<160){ctx.fillStyle=`rgba(255,255,220,${.6*(1-fl/160)})`;ctx.fillRect(0,0,W,H)}
    if(d&&d.ty){ctx.textAlign="center";const txt=d.warn?`${DS_NAME[d.ty]} ${Math.ceil(-d.a)}`:DS_NAME[d.ty]+(d.ty==="wind"?(d.dir>0?" →":" ←"):"");
      outlined(ctx,txt,W/2,d.warn?110:44,d.warn?(Math.floor(Date.now()/160)%2?"#ff5a6e":"#fff"):"#ffcf3d",d.warn?42:28,FONT_D,7)}
    else if(d&&d.pre){ctx.textAlign="center";outlined(ctx,`다음 재난 ${Math.ceil(d.pre.t-2-mSec())}`,W/2,44,"#a99cc8",22,FONT_D,5)}
    if(isOut(myPeer))hint("👻 탈락 · 관전 중","#a99cc8");else hint(d&&d.ty?{flood:"🌊 높은 발판으로",quake:"🌋 깜빡이는 발판 탈출",meteor:"☄️ 붉은 그림자 회피",wind:"🌪 바람 반대로 버티기",bolt:"⚡ 노란 기둥 밖으로"}[d.ty]:"🌪 재난 대기")}
});
if(typeof botAI==="function")botAI("disas",(b,k)=>{const d=dsNow(),ai=aiOf(b),P=DS_ARENA.plats,cx=cxOf(me),e=mSec();if(!d||!d.ty){ai.lbl="대기";const p=me.plat&&P.includes(me.plat)?me.plat:P[5];if(me.onGround&&me.plat===p){b.br.want=0;press3(b,0,false)}else goTo(b,p.x+p.w/2,p.y,{plat:p});return}
  const ok=P.filter(p=>!p.broken&&!(d.ty==="quake"&&d.q.includes(p.di)));
  const goPlat=p=>{if(me.onGround&&me.plat===p&&cx>p.x+26&&cx<p.x+p.w-26){b.br.want=0;press3(b,0,false);return}goTo(b,p.x+p.w/2,p.y,{plat:p,near:16})};
  if(d.ty==="flood"){ai.lbl="높은 곳";const hi=ok.slice().sort((a,c)=>(a.y-c.y)*3+Math.abs(a.x+a.w/2-cx)*.4-(Math.abs(c.x+c.w/2-cx)*.4))[0];return goPlat(ai.fp&&ok.includes(ai.fp)&&ai.fk===d.k?ai.fp:(ai.fp=hi,ai.fk=d.k,hi))}
  if(d.ty==="quake"){ai.lbl="안전 발판";const cur=me.plat&&ok.includes(me.plat)&&me.onGround?me.plat:null;if(cur)return goPlat(cur);const n=ok.slice().sort((a,c)=>Math.abs(a.x+a.w/2-cx)+Math.abs(a.y-me.y)-Math.abs(c.x+c.w/2-cx)-Math.abs(c.y-me.y))[0];return goPlat(n)}
  if(d.ty==="wind"&&d.on){ai.lbl="버티기";const p=me.plat&&me.onGround?me.plat:null;if(p){const want=p.x+p.w/2-d.dir*p.w*.25;b.br.want=0;press3(b,Math.abs(want-cx)<10?-d.dir*.0:Math.sign(want-cx)||-d.dir,false);if(cx*d.dir>(p.x+p.w/2)*d.dir-10)press3(b,-d.dir,false);return}return}
  const th=[];if(d.m)for(const m of d.m)if(m.t>e&&m.t-e<1.4)th.push(m.x);if(d.ty==="bolt")for(const bb of d.b)if(bb.t>e&&bb.t-e<1.5)th.push(bb.x);
  const near=th.filter(x=>Math.abs(x-cx)<100);if(near.length){ai.lbl="회피";const x=near[0],p=me.plat&&me.onGround?me.plat:null;let dir=cx>=x?1:-1;
    if(p&&(dir>0?p.x+p.w-cx<30:cx-p.x<30))dir=-dir;b.br.want=0;press3(b,dir,false);return}
  ai.lbl="대기";if(me.onGround&&me.plat){b.br.want=0;press3(b,0,false)}});

// ================= 🏃 팀 릴레이 (platformer, teams) =================
const RY_W=9600,RY_FIN=9400,RY_ZONES=[2350,4700,7050],RY_GY=630;
function ryArena(){if(xtL.rya&&xtL.ryad===G.sd)return xtL.rya;const R=rng((G.sd||1)*113+9),P=[];let x=0;
  const safe=xx=>xx<260||RY_ZONES.some(z=>Math.abs(xx-z)<230)||xx>RY_FIN-160;
  while(x<RY_W){let len=260+Math.floor(R()*360);let end=Math.min(RY_W,x+len);
    while(end<RY_W&&safe(end))end+=40;
    P.push({x,y:RY_GY,w:end-x,h:40,ground:true});if(end>=RY_W)break;
    const gap=110+Math.floor(R()*80);if(R()<.55)P.push({x:end-20,y:RY_GY-140-Math.floor(R()*60),w:gap+40,h:20});x=end+gap}
  for(let k=0;k<8;k++){const xx=200+R()*(RY_W-400);if(RY_ZONES.some(z=>Math.abs(xx-z)<200))continue;P.push({x:xx,y:RY_GY-150-Math.floor(R()*120),w:120+Math.floor(R()*80),h:20})}
  xtL.rya={id:"relay",w:RY_W,pit:1,plats:P,sky:["#6aa6e0","#c4e4fa"],top:"#a87e58",gnd:["#8a6248","#8cc474"],
    spawn(){return{x:60+Math.random()*120,y:RY_GY-PH}},
    bg(t){for(let i=0;i<8;i++)oCloud(((i*260-camX*.2)%(W+300)+W+300)%(W+300)-150,90+(i%3)*40,1,"rgba(255,255,255,.6)");
      for(let i=0;i<14;i++)oAt(((i*140-camX*.5)%(W+200)+W+200)%(W+200)-100,H-220-(i%3)*40,g=>SF(g,"M0 0C16 40 32 60 46 78L28 78C44 120 60 146 78 176L48 176C62 220 80 270 96 330L-96 330C-80 270 -62 220 -48 176L-78 176C-60 146 -44 120 -28 78L-46 78C-32 60 -16 40 0 0Z",i%2?"#6fae7a":"#7dba86"))}};
  xtL.ryad=G.sd;return xtL.rya}
const ryTeam=p=>G.tm[p]|0,ryHd=t=>G.ry?G.ry.hd[t]:null;
const ryMembers=t=>allPeers().filter(p=>ryTeam(p)===t);
function ryOver(w){const ps=allPeers();hostEnd([...ps.filter(p=>ryTeam(p)===w).map(p=>({n:peerName(p),v:`🏁 ${TEAMNAME[w]}팀 우승`})),...ps.filter(p=>ryTeam(p)!==w).map(p=>({n:peerName(p),v:`${TEAMNAME[1-w]}팀 · 패배`}))],`🏃 ${TEAMNAME[w]}팀 우승!`)}
addMode("relay",{name:"팀 릴레이",icon:"🏃",desc:"바통 들고 달리기 · 교대 구역에서 팀원 터치 (팀전)",min:2,team:true,opts:[],keys:["🏃 바통 = 달리기 · 노란 구역 팀원 터치 = 교대 · 상대 바통 밟기"]},{key:"ry",
  arena(){return ryArena()},
  start(){const hd=[null,null],ran=[[],[]];for(const t of [0,1]){const m=shuffled(ryMembers(t));if(m.length){hd[t]=m[0];ran[t].push(m[0])}}
    G.ry={hd,ran,dp:[null,null],end:G.st+tmo("relay",150)*1000,ev:null,ord:{}};for(const t of [0,1])shuffled(ryMembers(t)).filter(p=>p!==hd[t]).forEach((p,i)=>G.ry.ord[p]=i)},
  host(){const s=G.ry,now=Date.now();if(!s||now<G.st)return;const ps=allPeers();
    for(const t of [0,1]){if(s.hd[t]&&!ps.includes(s.hd[t])){const q=posOf(s.hd[t]);s.dp[t]={x:q?q.x+PW/2:200,y:RY_GY-30};s.hd[t]=null}
      if(!s.hd[t]&&!s.dp[t]){const m=ryMembers(t);if(m.length)s.hd[t]=m[0]}}
    if(now>=s.end){const px=t=>{const p=s.hd[t];const q=p?posOf(p):s.dp[t];return q?q.x:0};ryOver(px(0)>=px(1)?0:1)}},
  on(topic,from,d){const s=G.ry,now=Date.now();if(!s||now<G.st)return;const t=ryTeam(from);
    if(topic==="rpass"){const to=String(d.to||"");if(s.hd[t]!==from||ryTeam(to)!==t||s.ran[t].includes(to)||!allPeers().includes(to))return;
      const q=posOf(to);if(!q||!RY_ZONES.some(z=>Math.abs(q.x+PW/2-z)<200))return;s.hd[t]=to;s.ran[t].push(to);s.ev={k:"pass",t:to,by:from,at:now}}
    if(topic==="rdrop"){if(s.hd[t]!==from)return;s.hd[t]=null;s.dp[t]={x:clamp(+d.x||0,30,RY_W-30),y:clamp(+d.y||RY_GY-30,60,RY_GY-20)};s.ev={k:"drop",t:from,at:now}}
    if(topic==="rpick"){if(s.hd[t]||!s.dp[t])return;const q=posOf(from);if(!q||Math.abs(q.x+PW/2-s.dp[t].x)>120)return;s.hd[t]=from;s.dp[t]=null;s.ev={k:"pick",t:from,at:now}}
    if(topic==="rfin"){if(s.hd[t]!==from)return;const q=posOf(from);if(q&&q.x+PW/2>=RY_FIN-40)ryOver(t)}},
  round(){const s=G.ry;const t=ryTeam(myPeer);if(s&&s.hd[t]===myPeer){placeMe({x:70+t*70,y:RY_GY-PH});return}
    const i=s&&s.ord[myPeer]!=null?s.ord[myPeer]:0,z=RY_ZONES[i%3];placeMe({x:z-40+t*50+Math.floor(i/3)*30,y:RY_GY-PH})},
  tick(dt,now){const s=G.ry;if(!s)return;
    if(s.ev&&s.ev.at!==xtL.ev){xtL.ev=s.ev.at;const q=posOf(s.ev.t);if(q)popup(q.x+PW/2,q.y-24,s.ev.k==="pass"?"교대!":s.ev.k==="drop"?"떨굼!":"줍기!",s.ev.k==="drop"?"#ff5a6e":"#5ef0c0");
      if(s.ev.k==="pass"&&s.ev.t===myPeer)toast("🏃 바통 · 달리기");msfx(s.ev.k==="drop"?"wrong":"power",.5)}
    if(!playing())return;const t=ryTeam(myPeer),cx=me.x+PW/2;
    if(me.y>H+30){const back=[0,...RY_ZONES].filter(z=>z<=cx).pop()||0;placeMe({x:Math.max(60,back-60),y:RY_GY-PH-10});popup(me.x+PW/2,me.y-20,"으아아~","#a99cc8")}
    if(now-xtReq<200)return;
    if(s.hd[t]===myPeer){if(cx>=RY_FIN-40){xtReq=now;toHost("rfin",{});return}
      for(const [p] of others)if(ryTeam(p)===t&&!s.ran[t].includes(p)&&touching(p)){const q=posOf(p);if(q&&RY_ZONES.some(z=>Math.abs(q.x+PW/2-z)<200)){xtReq=now;toHost("rpass",{to:p});return}}}
    else if(!s.hd[t]&&s.dp[t]&&Math.abs(cx-s.dp[t].x)<40&&Math.abs(me.y+PH/2-s.dp[t].y)<70){xtReq=now;toHost("rpick",{})}},
  deco(t){const s=G.ry;for(const z of RY_ZONES){ctx.fillStyle="rgba(255,226,130,.28)";ctx.fillRect(z-200,0,400,RY_GY);oFlag(z-198,RY_GY,60,26,"#ffd35c",t,18);oFlag(z+194,RY_GY,60,26,"#ffd35c",t,18);
      ctx.textAlign="center";outlined(ctx,"교대 구역",z,RY_GY-230,"#ffcf3d",22,FONT_D,5)}
    oBox(RY_FIN-4,RY_GY-260,8,260,"#fffdf8",3,2.8);oChecker(RY_FIN+6,RY_GY-256,4,5,20);
    if(!s)return;for(const tt of [0,1]){const d=s.dp[tt];if(!d)continue;ctx.save();ctx.translate(d.x,d.y+16);ctx.rotate(.4);ctx.translate(-22,-6);SP(ctx,oBoxD(44,12,5),oSoft(TEAM[tt]),3);SL(ctx,"M10 1.6L10 10.4M34 1.6L34 10.4","#fffdf8",3.4);ctx.restore()}},
  overlay(){const s=G.ry;if(!s)return;
    for(const tt of [0,1]){const p=s.hd[tt];if(!p)continue;const q=posOf(p);if(!q)continue;const o=scr(q.x+PW/2,q.y);ctx.save();ctx.translate(o.x+18,o.y+20);ctx.rotate(-.6);ctx.translate(-22,-6);SP(ctx,oBoxD(44,12,5),oSoft(TEAM[tt]),3);SL(ctx,"M10 1.6L10 10.4M34 1.6L34 10.4","#fffdf8",3.4);ctx.restore()}
    const bx=W/2-260,bw=520;ctx.fillStyle="rgba(18,13,34,.85)";roundRect(ctx,bx-10,18,bw+20,40,12);ctx.fill();ctx.fillStyle="#3a3060";ctx.fillRect(bx,34,bw,8);
    for(const z of RY_ZONES){ctx.fillStyle="#ffcf3d";ctx.fillRect(bx+z/RY_FIN*bw-2,30,4,16)}ctx.textAlign="center";outlined(ctx,"🏁",bx+bw+2,46,"#fff",18,FONT_D,3);
    for(const tt of [0,1]){const p=s.hd[tt],q=p?posOf(p):s.dp[tt]?{x:s.dp[tt].x-PW/2}:null;if(!q)continue;const x=bx+clamp((q.x+PW/2)/RY_FIN,0,1)*bw;ctx.fillStyle="#000";ctx.beginPath();ctx.arc(x,38,9,0,7);ctx.fill();ctx.fillStyle=TEAM[tt];ctx.beginPath();ctx.arc(x,38,7,0,7);ctx.fill()}
    const t=ryTeam(myPeer),mine=s.hd[t]===myPeer;
    hint(mine?"🏃 바통 · 결승선까지 · 노란 구역 팀원 터치 = 교대":s.dp[t]?"🏃 우리 바통 떨어짐 · 줍기":s.ran[t].includes(myPeer)?"🏃 상대 바통 밟기 · 방해":"🏃 노란 구역에서 바통 대기",mine?TEAM[t]:undefined)}
});
const _recvRy=receive;receive=function(kind,from,d){_recvRy(kind,from,d);if(G.m!=="relay"||!G.ry||!playing())return;const t=ryTeam(myPeer);
  if(G.ry.hd[t]===myPeer&&(kind==="stomp"||kind==="throw"||kind==="shove"))toHost("rdrop",{x:Math.round(me.x+PW/2),y:Math.round(Math.min(me.y+PH/2,RY_GY-30))})};
if(typeof botAI==="function")botAI("relay",(b,k)=>{const s=G.ry,ai=aiOf(b);if(!s)return idleBrain(b);const t=ryTeam(myPeer),cx=cxOf(me),A=ryArena(),gnd=x=>A.plats.filter(p=>p.ground).find(p=>x>=p.x&&x<=p.x+p.w);
  const run=x=>{const g=gnd(x)||A.plats.filter(p=>p.ground).sort((a,c)=>Math.abs(a.x+a.w/2-x)-Math.abs(c.x+c.w/2-x))[0];goTo(b,x,g?g.y:RY_GY,{near:20})};
  if(s.hd[t]===myPeer){ai.lbl="바통";const next=ryMembers(t).filter(p=>p!==myPeer&&!s.ran[t].includes(p)).map(p=>({p,q:posOf(p)})).filter(o=>o.q&&o.q.x>me.x-60&&RY_ZONES.some(z=>Math.abs(o.q.x+PW/2-z)<200)).sort((a,c)=>a.q.x-c.q.x)[0];
    if(next&&next.q.x-me.x<500){chase(b,next.p,{near:0});return}run(RY_FIN+40);return}
  if(!s.hd[t]&&s.dp[t]){ai.lbl="줍기";run(s.dp[t].x);return}
  const op=s.hd[1-t];if(s.ran[t].includes(myPeer)||ai.def){const q=op&&posOf(op);if(q&&Math.abs(q.x-me.x)<700){ai.lbl="방해";pChase(b,op);pStomp(b,op);return}}
  if(!s.ran[t].includes(myPeer)){const i=s.ord[myPeer]!=null?s.ord[myPeer]:0,z=RY_ZONES[i%3];const hq=s.hd[t]&&posOf(s.hd[t]);ai.lbl="대기";
    const tx=hq&&hq.x<z-200?z-140:hq?Math.min(z+150,hq.x+PW/2+40):z;if(Math.abs(tx-cx)<30&&me.onGround){b.br.want=0;press3(b,0,false);return}run(tx);return}
  const q=op&&posOf(op);if(q){ai.lbl="방해";pChase(b,op);pStomp(b,op)}else idleBrain(b)});

// ================= 🏐 피구 (top-down, teams) =================
const DB={x0:170,x1:1110,y0:150,y1:680,mid:640,BR:13};
// courts: 0 plain gym · 1 crates to hide behind (balls bounce off) · 2 more balls (3 for up to 4 players, else 5) · 3 a wall sliding along the centre line
const DB_VAR=[{i:"🏐",n:"체육관"},{i:"📦",n:"상자 코트"},{i:"🎊",n:"공 잔치"},{i:"🧱",n:"움직이는 벽"}];
const DB_BOX=[[330,270],[330,540],[500,405]].flatMap(([x,y])=>[x,1280-x].map(cx=>({x:cx-38,y:y-22,w:76,h:44})));
DB.WZ=46;Object.assign(XOPT,{dbm:"r"});G.opt=Object.assign({},XOPT,G.opt);
const dbVar=()=>DB_VAR[G.opt.dbm]?+G.opt.dbm:Math.floor(rng((G.sd||1)*17+5)()*4);
const dbWall=()=>({x:DB.mid-12,y:(DB.y0+DB.y1)/2+20-90+Math.sin(Date.now()/1000*1.1)*150,w:24,h:180});
const dbRects=()=>{const v=dbVar();return v===1?DB_BOX:v===3?[dbWall()]:[]}; // on the floor, like feet; a ball's own shadow is 26 below it
// small steps, so a fast throw can't jump through a crate on a slow phone
function dbFly(b,dt){const R=dbRects(),n=Math.max(1,Math.ceil(Math.hypot(b[2],b[3])*dt/12)),h=dt/n;
  for(let i=0;i<n;i++){b[0]+=b[2]*h;b[1]+=b[3]*h;for(const r of R){const fx=b[0],fy=b[1]+26,l=fx-(r.x-DB.BR),rr=r.x+r.w+DB.BR-fx,u=fy-(r.y-DB.BR),d=r.y+r.h+DB.BR-fy;if(l<=0||rr<=0||u<=0||d<=0)continue;
    const m=Math.min(l,rr,u,d);if(m===l){b[0]-=l;b[2]=-Math.abs(b[2])*.45}else if(m===rr){b[0]+=rr;b[2]=Math.abs(b[2])*.45}else if(m===u){b[1]-=u;b[3]=-Math.abs(b[3])*.45}else{b[1]+=d;b[3]=Math.abs(b[3])*.45}b[5]=0}}}
// the smaller team gets one spare life per missing player
function dbSpare(){const n=[0,0];for(const p of allPeers())n[dbTeam(p)]++;const d=n[0]&&n[1]?Math.min(3,Math.abs(n[0]-n[1])):0;return n[0]<n[1]?[d,0]:[0,d]}
const dbSave=(s,t)=>s.sv&&s.sv[t]>0?(s.sv[t]--,true):false;
// hold to charge (0.7 s to full); a quick tap is still a normal throw
const DB_CH=700,DB_V0=1200,DB_V1=1600;
const dbPow=()=>xtL.ch?clamp((performance.now()-xtL.ch-100)/(DB_CH-100),0,1):0;
const dbMine=()=>G.db?G.db.b.findIndex(b=>b[4]===myPeer):-1;
function dbCharge(){const i=dbMine();if(i<0||xtL.ch)return;xtL.ch=performance.now();toHost("dbc",{i})}
// where I'd throw: the way I last moved, pulled gently onto an opponent within 15 degrees
function dbAim(){const d=me.dir||{x:dbTeam(myPeer)===0?1:-1,y:0},a=Math.atan2(d.y,d.x);if(BOT)return a;
  const f=feet(me.x,me.y);let best=0,ba=.262;for(const p of allPeers()){if(dbTeam(p)===dbTeam(myPeer)||dbOut(p))continue;const g=ffeet(p);if(!g)continue;let e=Math.atan2(g.y-f.y,g.x-f.x)-a;e=Math.atan2(Math.sin(e),Math.cos(e));if(Math.abs(e)<ba){ba=Math.abs(e);best=e}}return a+best*.8}
const _pressDb=press;press=function(a,down){
  if(a==="grab"&&!BOT&&G.m==="dball"&&entered&&playing()){if(down){if(dbMine()>=0&&me.s==="ok"){dbCharge();return}}else if(xtL.ch){XT.dball.act(performance.now());return}}
  return _pressDb(a,down)};
const dbOut=p=>!!(G.db&&G.db.out[p]),dbTeam=p=>G.tm[p]|0;
function dbZone(p){const t=dbTeam(p),o=dbOut(p);if(!o)return t===0?{x:DB.x0+6,y:DB.y0+6,w:DB.mid-14-DB.x0-6,h:DB.y1-DB.y0-12}:{x:DB.mid+14,y:DB.y0+6,w:DB.x1-6-DB.mid-14,h:DB.y1-DB.y0-12};
  return t===0?{x:DB.x1+26,y:DB.y0+6,w:W-36-DB.x1-26,h:DB.y1-DB.y0-12}:{x:36,y:DB.y0+6,w:DB.x0-26-36,h:DB.y1-DB.y0-12}}
const dbIn=(z,f,m)=>f.x>z.x-(m||0)&&f.x<z.x+z.w+(m||0)&&f.y>z.y-(m||0)&&f.y<z.y+z.h+(m||0);
function dbPlace(){const z=dbZone(myPeer);let x=0,y=0;for(let i=0;i<30;i++){x=z.x+z.w*(.25+Math.random()*.5);y=z.y+z.h*(.15+Math.random()*.7);if(!dbRects().some(r=>x>r.x-30&&x<r.x+r.w+30&&y>r.y-30&&y<r.y+r.h+30))break}placeMe({x:x-PW/2,y:y-PH+8});me.vx=me.vy=0}
function dbOver(w){const ps=allPeers(),s=G.db;if(w<0){hostEnd(ps.map(p=>({n:peerName(p),v:"무승부"})),"🏐 무승부");return}
  hostEnd([...ps.filter(p=>dbTeam(p)===w).map(p=>({n:peerName(p),v:`🏐 ${TEAMNAME[w]}팀 우승${s.hit[p]?` · 맞힘 ${s.hit[p]}`:""}`})),...ps.filter(p=>dbTeam(p)!==w).map(p=>({n:peerName(p),v:`패배${s.hit[p]?` · 맞힘 ${s.hit[p]}`:""}`}))],`🏐 ${TEAMNAME[w]}팀 우승!`)}
const dbBalls=()=>(G.db&&G.db.b)||[];
function dbBallPos(b){if(b[4]){const g=ffeet(b[4]);if(g)return{x:g.x+14,y:g.y-30,h:1}}const s=G.db,age=Math.min(.12,Math.max(0,(Date.now()-(s.at||0))/1000));return{x:b[0]+b[2]*age,y:b[1]+b[3]*age,h:0}}
addMode("dball",{name:"피구",icon:"🏐",desc:"공 맞으면 외야 · 외야에서 맞히면 복귀 (탑다운 · 팀전)",min:2,team:true,opts:[{k:"dbm",label:"코트",vals:["r",0,1,2,3],fmt:v=>DB_VAR[v]?DB_VAR[v].i+" "+DB_VAR[v].n:"🎲 랜덤"}],
  keys:["🏐 공 줍기 · ",{k:"grab"}," 던지기 (꾹 = 강속구) · 날아오는 공에 ",{k:"grab"}," = 캐치"]},{key:"db",td:true,
  cfg:{spd:.92},speed(){return xtL.ch?.5:1},
  make(){return{id:"dball",w:W,h:H,void:"#14202a",noDark:1,walls:dbVar()===1?DB_BOX.map(b=>Object.assign({z:34,top:"#e0b083",side:"#c0885a"},b)):[],floor(){ctx.fillStyle="#54687e";ctx.fillRect(0,0,W,H);planks(DB.x0,DB.y0,DB.x1-DB.x0,DB.y1-DB.y0,"#ecc894","#dcb580");
    ctx.fillStyle="rgba(255,90,110,.18)";ctx.fillRect(DB.x0,DB.y0,DB.mid-DB.x0,DB.y1-DB.y0);ctx.fillStyle="rgba(79,163,255,.18)";ctx.fillRect(DB.mid,DB.y0,DB.x1-DB.mid,DB.y1-DB.y0);
    ctx.fillStyle="rgba(79,163,255,.22)";ctx.fillRect(20,DB.y0,DB.x0-30,DB.y1-DB.y0);ctx.fillStyle="rgba(255,90,110,.22)";ctx.fillRect(DB.x1+10,DB.y0,W-DB.x1-30,DB.y1-DB.y0);
    ctx.strokeStyle="#fff";ctx.lineWidth=6;ctx.strokeRect(DB.x0,DB.y0,DB.x1-DB.x0,DB.y1-DB.y0);ctx.beginPath();ctx.moveTo(DB.mid,DB.y0);ctx.lineTo(DB.mid,DB.y1);ctx.stroke();
    ctx.beginPath();ctx.arc(DB.mid,(DB.y0+DB.y1)/2,70,0,7);ctx.stroke();ctx.textAlign="center";outlined(ctx,"외야",(20+DB.x0-10)/2,DB.y0-14,"#9cc8ff",20,FONT_D,4);outlined(ctx,"외야",(DB.x1+10+W-20)/2,DB.y0-14,"#ffa0ac",20,FONT_D,4)},
    top(t){if(dbVar()===3){const w=dbWall();ctx.fillStyle=SI;roundRect(ctx,w.x-3,w.y-DB.WZ-3,w.w+6,w.h+DB.WZ+6,6);ctx.fill();ctx.fillStyle="#d9756a";ctx.fillRect(w.x,w.y-DB.WZ+w.h,w.w,DB.WZ);ctx.fillStyle="#ffd35c";ctx.fillRect(w.x,w.y-DB.WZ,w.w,w.h);ctx.fillStyle="#5a4657";for(let y=8;y<w.h-14;y+=32)ctx.fillRect(w.x,w.y-DB.WZ+y,w.w,14)}
      for(const b of dbBalls()){const q=dbBallPos(b),ck=dbBalls().indexOf(b),C=xtL.bc||(xtL.bc={});if(b[4]&&b[8]){if(!C[ck]||C[ck].k!==b[8])C[ck]={k:b[8],t:performance.now()}}else delete C[ck];const pw=C[ck]?clamp((performance.now()-C[ck].t)/DB_CH,0,1):0;
      if(pw>0){ctx.fillStyle=`rgba(255,${Math.round(214-110*pw)},90,${.25+.3*pw})`;ctx.beginPath();ctx.arc(q.x,q.y,DB.BR*(1.5+pw*.8)+(pw>=1?Math.sin(performance.now()*.03)*2:0),0,7);ctx.fill()}
      ctx.fillStyle="rgba(0,0,0,.25)";if(!q.h){ctx.beginPath();ctx.ellipse(q.x,q.y+12,12,4,0,0,7);ctx.fill()}
      const live=b[5];oAt(q.x,q.y,g=>{SP(g,SE(0,0,15),live?(b[6]===0?"#ff9088":"#8ab8ff"):"#fff6e6",3);SL(g,"M-14 -3C-6 -7 2 -6 7 -13M-9 11C-7 3 0 -1 14 2","rgba(35,34,45,.55)",2)},live?(q.x+q.y)*.03:0,DB.BR/15*(1+pw*.35));
      if(live){ctx.strokeStyle="rgba(255,255,255,.5)";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(q.x-b[2]*.05,q.y-b[3]*.05);ctx.stroke()}}}}},
  arena(){return tdMap()},
  solids(fx,fy,R){if(isOut(myPeer))return null;const z=dbZone(myPeer),B=4000;return[{x:-B,y:-B,w:B+z.x,h:3*B},{x:z.x+z.w,y:-B,w:B,h:3*B},{x:-B,y:-B,w:3*B,h:B+z.y},{x:-B,y:z.y+z.h,w:3*B,h:B}]},
  color(p){return G.ph==="play"?TEAM[dbTeam(p)]:null},
  start(){G.db={b:(dbVar()===2?(allPeers().length<=4?[[-180,0],[180,0],[0,Math.random()<.5?-150:150]]:[[-180,-150],[180,-150],[-180,150],[180,150],[0,0]]):[[-180,0],[180,0]]).map(q=>[DB.mid+q[0],(DB.y0+DB.y1)/2+q[1],0,0,"",0,-1,""]),sv:dbSpare(),out:{},hit:{},end:G.st+tmo("dball",90)*1000,ev:null,at:Date.now(),st:{}}},
  host(){const s=G.db;if(!s)return;const now=Date.now(),dt=lastDt,ps=allPeers();s.at=now;
    for(const b of s.b){if(b[4]&&(!ps.includes(b[4])||dbOut(b[4])&&false)){b[4]=""}
      if(b[4]){const g=ffeet(b[4]);if(g){b[0]=Math.round(g.x+14);b[1]=Math.round(g.y-30)}b[2]=b[3]=0;const key="h"+s.b.indexOf(b);
        if(s.st[key+"p"]!==b[4]){s.st[key+"p"]=b[4];s.st[key]=now}else if(now-s.st[key]>6000){b[4]="";b[1]+=30;s.st[key+"p"]=""}continue}
      dbFly(b,dt);const k=Math.pow(b[5]?.62:.12,dt);b[2]*=k;b[3]*=k;
      if(b[0]<20){b[0]=20;b[2]=Math.abs(b[2])*.6;b[5]=0}if(b[0]>W-20){b[0]=W-20;b[2]=-Math.abs(b[2])*.6;b[5]=0}if(b[1]<DB.y0-20){b[1]=DB.y0-20;b[3]=Math.abs(b[3])*.6;b[5]=0}if(b[1]>DB.y1+10){b[1]=DB.y1+10;b[3]=-Math.abs(b[3])*.6;b[5]=0}
      if(b[5]&&Math.hypot(b[2],b[3])<380)b[5]=0;
      for(const k2 of [0,1,2,3])b[k2]=Math.round(b[k2]);
      const key=s.b.indexOf(b);if(!b[5]&&Math.hypot(b[2],b[3])<20){s.st[key]=(s.st[key]||0)+dt;if(s.st[key]>5){s.st[key]=0;b[0]=DB.mid+(Math.random()<.5?-120:120);b[1]=(DB.y0+DB.y1)/2;b[2]=b[3]=0}}else s.st[key]=0}
    if(now<G.st)return;const inner=t=>ps.filter(p=>dbTeam(p)===t&&!s.out[p]).length;
    if(ps.some(p=>dbTeam(p)===0)&&ps.some(p=>dbTeam(p)===1)){if(!inner(0)){dbOver(1);return}if(!inner(1)){dbOver(0);return}}
    if(now>=s.end){const a=inner(0),c=inner(1);dbOver(a===c?-1:a>c?0:1)}},
  on(topic,from,d){const s=G.db,now=Date.now();if(!s||now<G.st)return;const b=s.b[d.i|0],t=dbTeam(from);
    if(topic==="dbp"){if(!b||b[4]||s.b.some(x=>x[4]===from))return;const g=ffeet(from);if(g&&Math.hypot(g.x-b[0],g.y-30-b[1])>110)return;
      if(b[5]&&b[6]!==t){if(!d.c)return;if(!s.out[b[7]]&&dbTeam(b[7])!==t){if(dbSave(s,dbTeam(b[7])))s.ev={k:"save",p:b[7],at:now};else{s.out[b[7]]=1;s.ev={k:"catch",p:from,v:b[7],at:now}}}}
      b[4]=from;b[5]=0;b[2]=b[3]=0;b[8]=0}
    if(topic==="dbc"){if(b&&b[4]===from&&!b[8])b[8]=now;return}
    if(topic==="dbt"){if(!b||b[4]!==from)return;b[8]=0;const sp=DB_V0+(DB_V1-DB_V0)*clamp(+d.p||0,0,1);let dx=+d.dx||0,dy=+d.dy||0;const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;const g=ffeet(from)||{x:b[0],y:b[1]+30};
      b[4]="";b[0]=Math.round(g.x+dx*30);b[1]=Math.round(g.y-24+dy*30);b[2]=Math.round(dx*sp);b[3]=Math.round(dy*sp);b[5]=1;b[6]=t;b[7]=from}
    if(topic==="dbh"){if(!b||!b[5]||b[6]===t||s.out[from])return;s.hit[b[7]]=(s.hit[b[7]]|0)+1;b[5]=0;b[2]=Math.round(-b[2]*.25);b[3]=Math.round(-b[3]*.25);
      if(dbSave(s,t)){s.ev={k:"save",p:from,at:now};return}s.out[from]=1;
      let back=null;if(s.out[b[7]]&&dbTeam(b[7])!==t){delete s.out[b[7]];back=b[7]}s.ev={k:"hit",p:from,by:b[7],back,at:now};
      for(const o of s.b)if(o[4]===from){o[4]="";o[2]=0;o[3]=0}}},
  act(now){const s=G.db;if(!s||!playing())return true;const i=s.b.findIndex(b=>b[4]===myPeer);
    if(i>=0){const a=dbAim(),p=dbPow();xtL.ch=0;toHost("dbt",{i,dx:Math.cos(a),dy:Math.sin(a),p:Math.round(p*100)/100});msfx("throw",.5+p*.4);return true}
    xtL.catchT=now;return true},
  btn(){const s=G.db;return s&&s.b.some(b=>b[4]===myPeer)?"던지기":"캐치"},
  // my aim: one arrow for both direction and power
  deco(){const s=G.db;if(!s||!playing()||dbMine()<0)return;const p=dbPow(),a=dbAim(),f=feet(me.x,me.y),L=74+p*120,w=9+p*4,h=19+p*6;ctx.save();ctx.translate(f.x,f.y-14);ctx.rotate(a);
    ctx.beginPath();ctx.moveTo(34,-w);ctx.lineTo(L,-w);ctx.lineTo(L,-h);ctx.lineTo(L+h+6,0);ctx.lineTo(L,h);ctx.lineTo(L,w);ctx.lineTo(34,w);ctx.closePath();
    ctx.globalAlpha=xtL.ch?1:.6;ctx.lineJoin="round";ctx.lineWidth=7;ctx.strokeStyle=SI;ctx.stroke();ctx.fillStyle=p>=1?(Math.floor(performance.now()/90)%2?"#ff7a5c":"#ffb03a"):p>0?"#ffd35c":"#fffdf8";ctx.fill();ctx.restore()},
  round(){dbPlace();xtL.wo=false;const v=dbVar();if(!BOT&&v)toast(DB_VAR[v].i+" "+DB_VAR[v].n)},
  tick(dt,now){const s=G.db;if(!s)return;
    if(s.ev&&s.ev.at!==xtL.ev){xtL.ev=s.ev.at;const q=posOf(s.ev.p);if(q){popup(q.x+PW/2,q.y-24,s.ev.k==="save"?"막음!":s.ev.k==="catch"?"캐치!":"아웃!",s.ev.k==="catch"?"#5ef0c0":"#ff5a6e");stars(q.x+PW/2,q.y+20)}
      if(s.ev.k==="hit"&&s.ev.p===myPeer)toast("🏐 아웃 · 외야로");if(s.ev.back===myPeer)toast("🏐 복귀");if(s.ev.k==="catch"&&s.ev.v===myPeer)toast("🏐 캐치당함 · 외야로");msfx(s.ev.k==="catch"?"power":"stomp",.6)}
    const o=dbOut(myPeer);if(o!==xtL.wo){xtL.wo=o;dbPlace()}
    if(xtL.ch&&(dbMine()<0||me.s!=="ok"))xtL.ch=0;
    if(!playing())return;const f=feet(me.x,me.y),t=dbTeam(myPeer),holding=s.b.some(b=>b[4]===myPeer);
    for(let i=0;i<s.b.length;i++){const b=s.b[i];if(b[4])continue;const q=dbBallPos(b),d=Math.hypot(q.x-f.x,q.y-(f.y-26));
      if(b[5]&&b[6]!==t&&!o&&d<38&&now-(xtL.hr||0)>400){xtL.hr=now;if(!holding&&now-(xtL.catchT||-1e9)<380)toHost("dbp",{i,c:1});else toHost("dbh",{i});return}
      if(!holding&&!b[5]&&d<40&&now-(xtL.pr||0)>300){xtL.pr=now;toHost("dbp",{i});return}}},
  overlay(){const s=G.db;if(!s)return;timerText(s.end);const ps=allPeers(),inner=t=>ps.filter(p=>dbTeam(p)===t&&!s.out[p]).length;
    ctx.textAlign="left";outlined(ctx,`${TEAMNAME[0]} ${inner(0)}명${"🛡".repeat(s.sv?s.sv[0]:0)}`,16,36,"#ffa0ac",24);ctx.textAlign="right";outlined(ctx,`${"🛡".repeat(s.sv?s.sv[1]:0)}${TEAMNAME[1]} ${inner(1)}명`,W-16-HUDR,36,"#9cc8ff",24);
    const holding=s.b.some(b=>b[4]===myPeer);hint(dbOut(myPeer)?["🏐 외야 · 상대 맞히면 복귀 · ",{k:"grab"}," 던지기"]:holding?["🏐 ",{k:"grab"}," 던지기 · 꾹 = 강속구"]:["🏐 공 줍기 · 날아오는 공에 ",{k:"grab"}," = 캐치"],TEAM[dbTeam(myPeer)])}
});
if(typeof botAI==="function")botAI("dball",(b,k)=>{const s=G.db,ai=aiOf(b);if(!s)return;const f=feet(me.x,me.y),t=dbTeam(myPeer),z=dbZone(myPeer),clampZ=(x,y)=>({x:clamp(x,z.x+20,z.x+z.w-20),y:clamp(y,z.y+20,z.y+z.h-20)}),ps=allPeers();
  const hi=s.b.findIndex(x=>x[4]===myPeer),foes=ps.filter(p=>dbTeam(p)!==t&&!s.out[p]);
  if(hi>=0){const tg=aiTarget(b,"db",foes,id=>{const g=seeF(id);return g?dist(g,f):1e9});ai.lbl="던지기";
    if(!ai.hold)ai.hold=performance.now()+150+Math.random()*750;if(!xtL.ch&&me.s==="ok"&&tg&&performance.now()>ai.hold-600)dbCharge();const g=tg&&seeF(tg);
    if(g){const p=clampZ(f.x+(g.y>f.y?0:0),g.y);tdSteer(b,p.x,p.y,{near:30});const blk=dbRects().some(r=>{for(let u=.08;u<.95;u+=.04){const x=f.x+(g.x-f.x)*u,y=f.y+(g.y-f.y)*u;if(x>r.x-12&&x<r.x+r.w+12&&y>r.y-12&&y<r.y+r.h+12)return true}return false});
      if(performance.now()>ai.hold+(blk?2200:0)&&dist(g,f)<760){ai.hold=0;aiPress(b,"grab",{aim:()=>{const gg=seeF(tg);return gg?{x:gg.x+(gg.vx||0)*.22,y:gg.y-20+(gg.vy||0)*.22}:null}})}}return}
  ai.hold=0;xtL.ch=0;
  const threats=s.b.filter(x=>x[5]&&x[6]!==t&&!x[4]).map(x=>{const q=dbBallPos(x);return{x:q.x,y:q.y+26,vx:x[2],vy:x[3]}}).filter(q=>{const dx=f.x-q.x,dy=f.y-q.y,dd=Math.hypot(dx,dy);return dd<420&&(dx*q.vx+dy*q.vy)>0});
  if(threats.length&&!dbOut(myPeer)){const q=threats[0];ai.lbl="피하기";if(Math.random()<k.s*.25&&Math.hypot(f.x-q.x,f.y-q.y)<70){aiPress(b,"grab",{delay:0});return}
    const l=Math.hypot(q.vx,q.vy)||1,nx=-q.vy/l,ny=q.vx/l,side=((f.x-q.x)*nx+(f.y-q.y)*ny)>=0?1:-1,p=clampZ(f.x+nx*side*120,f.y+ny*side*120);tdSteer(b,p.x,p.y,{near:6});return}
  let best=null,bd=1e9;for(let i=0;i<s.b.length;i++){const x=s.b[i];if(x[4]||x[5]&&x[6]!==t)continue;const q=dbBallPos(x);if(!dbIn(z,{x:q.x,y:q.y+26},24))continue;const d=Math.hypot(q.x-f.x,q.y+26-f.y);if(d<bd){bd=d;best=q}}
  if(best){ai.lbl="공 줍기";const p=clampZ(best.x,best.y+26);tdSteer(b,p.x,p.y,{near:4});return}
  ai.lbl="대기";if(!ai.wp||ai.wpT<performance.now()){ai.wp=clampZ(z.x+z.w*(t===0?.35:.65)+(Math.random()-.5)*z.w*.5,z.y+Math.random()*z.h);ai.wpT=performance.now()+1500+Math.random()*1500}tdSteer(b,ai.wp.x,ai.wp.y,{near:20})},{td:true});

// ---------- menu, music, bots ----------
(function(){const add=(tab,ids)=>{const g=MODE_GROUPS.find(x=>x[0].includes(tab));if(g)for(const m of ids)if(!g[1].includes(m))g[1].push(m)};
  add("싸움",["train"]);add("달리기·생존",["mine","wall","disas"]);add("팀전",["relay","dball"]);
  if(typeof TRACKS!=="undefined"){TRACKS.train=TRACKS.train||TRACKS.paint||TRACKS.gems;TRACKS.mine=TRACKS.mine||TRACKS.race2||TRACKS.race;TRACKS.wall=TRACKS.wall||TRACKS.rope||TRACKS.race;
    TRACKS.disas=TRACKS.disas||TRACKS.meteor||TRACKS.race;TRACKS.relay=TRACKS.relay||TRACKS.race;TRACKS.dball=TRACKS.dball||TRACKS.soccer}
  if(typeof NO_AGG!=="undefined")NO_AGG.add("dball")})();
{const _smRy=speedMul;speedMul=function(now){let m=_smRy(now);if(G.m==="relay"&&G.ry&&G.ry.hd[ryTeam(myPeer)]===myPeer)m*=.94;return m}}
if(typeof aggPost==="function"){const _apM=aggPost;aggPost=function(b,td){if(G.m==="wall"&&mSec()<6)return;return _apM(b,td)}}
