"use strict";
// ---------- ⏱ 기록 도전: this week's course, alone against the clock ----------
// The host opens it for the room, then everybody runs on their own: own map tab, own start, own retries, nobody can push anybody.
// The clock starts with the first move and counts physics time; movers follow that clock, so every try is the same course.
// Best runs go to the relay (/score) with their path; the leader's path and my own best come back as see-through runners.
// Course key = week.map.signature — if the course generator ever changes mid-week, old times stay on the old board.
const TT={th:0,t:0,on:false,done:false,smp:[],cps:[],items:[],a:null,key:"",card:false,brd:{},top:{},res:null,seen:null};
const TT_TR=[...RACE_TH,{i:"🌋",n:"용암",top:"#c0603a"},{i:"🏎️",n:"폴짝폴짝 달리기",top:"#ffcf3d"}],ttLava=()=>TT.a.h+220-(30*TT.t+1.7*TT.t*TT.t); // starts with the clock: about 5 s for the ground, 39 s to the top
const ttWeek=()=>Math.floor((Date.now()/864e5+9/24+3)/7);                       // Monday 00:00, Korea
const ttLeft=()=>Math.max(1,Math.ceil(((ttWeek()+1)*7-3-9/24)-Date.now()/864e5)); // days to the next reset
const ttFmt=ms=>(Math.floor(ms/10)/100).toFixed(2)+"초";
const ttTest=()=>{try{return/[?&]test=1\b/.test(location.search)||sessionStorage.getItem("kk-test")==="1"}catch(e){return false}};
const ttDev=(()=>{let d=store("kk-dev");if(!/^[a-z0-9]{12,40}$/.test(d||"")){d=Array.from(crypto.getRandomValues(new Uint8Array(20)),b=>(b%36).toString(36)).join("");store("kk-dev",d)}return d})();
let ttMine={};try{ttMine=JSON.parse(store("kk-tt")||"{}")||{}}catch(e){ttMine={}}
const ttSave=()=>{const w=ttWeek()+".";for(const k in ttMine)if(!k.startsWith(w))delete ttMine[k];store("kk-tt",JSON.stringify(ttMine))};

// ---- the course ----
const ttCache={};
function ttCourse(th){const wk=ttWeek(),id=wk+"."+th;if(ttCache[id])return ttCache[id];
  if(th===5){const a=genCourse((wk*4+th)*7919+11,6500,1);let h=5381;for(const p of [...a.plats,...a.hz])for(const v of [p.x??p.px,p.y??p.py,p.w||p.r||0,(p.sp||0)*100,(p.ph||0)*100])h=(h*33^Math.round(v))>>>0;return ttCache[id]={a,items:[],H:[],key:id+"."+h.toString(36)}}
 const rh=RACE_LEN[1];let c=null;TT.mk={id:"tt",w:W,h:rh,plats:[],sky:["#000","#000"],top:"#fff"}; // route() asks for the arena while it is still being built
  for(let n=0;n<40;n++){c=genRace((wk*4+th)*7919+n*104729+11,rh,th<4?th:undefined);const L=c.P,f=L[L.length-1],r=route(L[0],f,L);if(r&&r[r.length-1]===f)break}TT.mk=null; // skip a course nobody could finish
  let h=5381;for(const p of c.P)for(const v of [p.x,p.y,p.w,p.mv?p.ax*10+p.sp*100:0,p.crumble?1:0,p.spring?2:0,p.cv||0])h=(h*33^Math.round(v))>>>0;for(const p of c.P)if(p.bl!==undefined)h=(h*33^Math.round(p.bl*100+p.y))>>>0;for(const g of c.H||[])h=(h*33^Math.round(g.x+g.y0*3+g.y1*7+(g.ph||0)*100))>>>0;for(const i of c.I)h=(h*33^Math.round(i.x+i.y))>>>0;
  const a={id:"tt",w:W,h:rh,plats:c.P,sky:["#2b2160","#3a2b6e"],top:TT_TR[th].top,gnd:TT_TR[th].gnd||["#1c1538",th===4?"#ff6a2a":"#5ef0c0"],bg:th===4?ttLavaBg:t=>raceBg(t),plat:p=>p.ground?undefined:false,spawn:()=>({x:W/2-PW/2,y:rh-40-PH})};
  return ttCache[id]={a,items:c.I,H:c.H||[],key:id+"."+h.toString(36)}}
function ttPick(th){TT.th=th;store("kk-tt-th",th);TT.res=null;ttReset();ttLoad(true)}
function ttReset(){const c=ttCourse(TT.th);TT.a=c.a;TT.items=c.items;TT.H=c.H;TT.key=c.key;for(const p of c.a.plats){p.cr=0;p.broken=false;p.cx=undefined;p.dx=0;p.boing=0}for(const i of c.items)i.back=0;
  Object.assign(TT,{t:0,on:false,done:false,smp:[],cps:[],lastCp:null,dead:0});xtL.cp=0;xtL.fin=0;xtL.inv=0;placeMe(TT.th===5?{x:120,y:680-PH}:c.a.spawn());
  me.s="ok";me.cp=null;me.feather=0;me.boostUntil=0;me.jumping=false;me.jumpBuf=-1e9;me.plat=null;me.onFinish=false;jumpQueued=false;camY=(c.a.h||H)-H;ttCard(false)}

// ---- a run's path: x,y every 0.1 s in 4-unit steps, two letters each ----
const TT_AB="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_",ttEnc=v=>{v=clamp(Math.round(v/4),0,4095);return TT_AB[v>>6]+TT_AB[v&63]},ttDec=(s,i)=>(TT_AB.indexOf(s[i])*64+TT_AB.indexOf(s[i+1]))*4;
function ttAt(gh,t){const n=gh.length/4;if(!n)return null;const f=Math.min(t*10,n-1),i=Math.floor(f),j=Math.min(i+1,n-1),u=f-i,x0=ttDec(gh,i*4),y0=ttDec(gh,i*4+2),x1=ttDec(gh,j*4),y1=ttDec(gh,j*4+2);
  return{x:x0+(x1-x0)*u,y:y0+(y1-y0)*u,vx:x1-x0,vy:(y1-y0)*10,end:i>=n-1}}
function ttFaint(c,t,al){const g=ctx,_a=g.globalAlpha;ttFaint.cv=ttFaint.cv||document.createElement("canvas");const k=ttFaint.cv,S=260;if(k.width!==S*2){k.width=S*2;k.height=S*2}const q=k.getContext("2d");
  q.setTransform(2,0,0,2,0,0);q.clearRect(0,0,S,S);q.translate(S/2-PW/2-c.x,S/2-c.y);drawChar(q,Object.assign({lo:0},c),t);g.globalAlpha=al;g.drawImage(k,c.x+PW/2-S/2,c.y-S/2,S,S);g.globalAlpha=_a}

// ---- the board ----
const ttQ=()=>`g=race&k=${encodeURIComponent(TT.key)}&d=${ttDev}${ttTest()?"&t=1":""}`;
async function ttLoad(force){const key=TT.key,b=TT.brd[key];if(!key||(!force&&b&&Date.now()-b.at<20000))return;if(b)b.at=Date.now();
  try{const m=ttMine[key];if(m&&!m.up)return void await ttSend(key);const j=await (await fetch(KK_HTTP()+"/board?"+ttQ(),{cache:"no-store"})).json();ttGot(key,j)}catch(e){if(!TT.brd[key])TT.brd[key]={at:Date.now(),err:1}}ttDraw()}
function ttGot(key,j){if(!j||!Array.isArray(j.top))return;const o=TT.top[key];TT.brd[key]=Object.assign(j,{at:Date.now()});const f=j.top[0];
  if(f&&(!o||o.ms!==f.ms)){TT.top[key]={ms:f.ms,n:f.n,c:f.c,me:f.me,gh:""};fetch(KK_HTTP()+"/ghost?g=race&k="+encodeURIComponent(key)+(ttTest()?"&t=1":""),{cache:"no-store"}).then(r=>r.json()).then(g=>{if(g&&g.gh&&TT.top[key]&&g.gh.length%4===0)Object.assign(TT.top[key],{gh:String(g.gh),ms:+g.ms,n:g.n,c:g.c})}).catch(()=>{})}}
async function ttSend(key){const m=ttMine[key];if(!m)return;
  try{const r=await fetch(KK_HTTP()+"/score",{method:"POST",body:JSON.stringify({g:"race",k:key,d:ttDev,n:me.name,c:me.color,ms:m.ms,gh:m.gh,t:ttTest()?1:0})}),j=await r.json();
    if(r.ok){m.up=1;ttSave();ttGot(key,j)}else if(r.status<500&&r.status!==429){m.up=1;ttSave()}}catch(e){if(!TT.brd[key])TT.brd[key]={at:Date.now(),err:1}}ttDraw()}
function ttSplit(){const i=TT.cps.push(Math.round(TT.t*1000))-1,b=ttMine[TT.key];if(b&&b.cps&&b.cps[i])TT.sp={d:(TT.cps[i]-b.cps[i])/1000,at:performance.now()}}
function ttLavaBg(t){const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,"#1a0a10");g.addColorStop(1,"#5a1a18");ctx.fillStyle=g;ctx.fillRect(0,0,W,H);ctx.fillStyle="rgba(255,150,70,.5)";for(const s of bgStars){ctx.beginPath();ctx.arc(s.x+Math.sin(t+s.p)*14,((s.y-t*(26+s.r*18)-camY*.3)%H+H)%H,s.r+.6,0,7);ctx.fill()}}
function ttFinish(){const ms=Math.round(TT.t*1000),old=ttMine[TT.key],best=!old||ms<old.ms;TT.done=true;TT.res={ms,best,diff:old?ms-old.ms:null};
  if(best){ttMine[TT.key]={ms,gh:TT.smp.length<=1200?TT.smp.join(""):"",cps:TT.cps,up:0};ttSave();ttSend(TT.key)}else ttLoad(true);
  confetti(me.x+PW/2,me.y);if(best&&old)confetti(me.x+PW/2,me.y-60);popup(me.x+PW/2,me.y-20,best?"신기록!":"도착!",best?"#ffcf3d":"#5ef0c0");if(typeof sfx==="function")sfx(best?"power":"coin",.8);
  const k=TT.key;setTimeout(()=>{if(TT.done&&TT.key===k&&G.m==="tt")ttCard(true)},650)}

const TT_GOAL=()=>TT.th===5?"🏁 결승선":TT.th===4?"🌋 용암 피해 꼭대기":"🏁 꼭대기";
// ---- the mode ----
XKEYS.push("tt");
addMode("tt",{name:"기록 도전",icon:"⏱",desc:"이번 주 코스 · 주간 랭킹 (플랫포머)",min:1,opts:[],keys:["⏱ 움직이면 시작 · ",{k:"shove"}," 다시"]},{key:"tt",
  arena(){return TT.mk||(TT.a||(TT.a=ttCourse(TT.th).a))},
  start(){G.tt={s:1}},
  timeup(){},
  round(){if(BOT)return;const v=+store("kk-tt-th");TT.th=TT_TR[v]?v:0;TT.res=null;ttReset();ttLoad(true)},
  tick(dt){if(BOT||!playing())return;if(TT.a!==ttCourse(TT.th).a){ttReset();ttLoad(true);return} // Monday came round
    if(TT.done)return;if(TT.dead){if(performance.now()>TT.dead)ttReset();return}
    if(!TT.on){if(Math.abs(me.vx)>1||me.vy<-50)TT.on=true;else return}
    TT.t+=dt;while(TT.smp.length<TT.t*10)TT.smp.push(ttEnc(me.x)+ttEnc(me.y));
    if(me.cp&&me.cp!==TT.lastCp){TT.lastCp=me.cp;ttSplit()}
    if(TT.th===5){const cp=xtL.cp||0;XT.race2.tick(dt,performance.now());if((xtL.cp||0)>cp)ttSplit();if(xtL.fin)ttFinish();return}
    if(TT.th===4&&me.y+PH>ttLava()+8){TT.dead=performance.now()+650;boom(me.x+PW/2,me.y+PH);popup(me.x+PW/2,me.y-20,"앗뜨거!","#ff7a3a");if(typeof sfx==="function")sfx("wrong",.7);me.vx=0;me.vy=-500;me.s="tumble";me.until=performance.now()+900;return}
    if(me.onGround&&me.onFinish)ttFinish()},
  deco(t){if(TT.th===5)XT.race2.deco(t);if(TT.th===4)lavaDraw(ttLava(),t);if(!TT.on&&!TT.done)return;const m=ttMine[TT.key],f=TT.top[TT.key],go=(gh,n,c)=>{const q=ttAt(gh,TT.t);if(q)ttFaint({x:q.x,y:q.y,f:q.vx<0?-1:1,s:"ok",color:c,hat:0,eye:0,name:n,emo:"",moving:Math.abs(q.vx)>3,vy:q.vy,og:Math.abs(q.vy)<20?1:0,z:0},t,.45)};
    if(f&&f.gh&&!f.me)go(f.gh,"🥇 "+clean(f.n),safeColor(f.c));if(m&&m.gh)go(m.gh,"내 기록",me.color)},
  overlay(){const m=ttMine[TT.key],now=performance.now();ctx.textAlign="center";outlined(ctx,(Math.floor(TT.t*100)/100).toFixed(2),W/2,58,TT.done?"#5ef0c0":TT.on?"#fff":"#a99cc8",46,FONT_D,8);
    if(m)outlined(ctx,"⭐ "+ttFmt(m.ms),W/2,88,"#ffcf3d",20,FONT_D,5);
    if(TT.sp&&now-TT.sp.at<2200)outlined(ctx,(TT.sp.d>0?"+":"")+TT.sp.d.toFixed(2),W/2,128,TT.sp.d>0?"#ff5a6e":"#5ef0c0",32,FONT_D,6);
    // map tabs and the board button, big enough for a thumb (gone while running: they would cover the course)
    TT.hit=[];const S=62,run=TT.on&&!TT.done;if(!run)for(let i=0;i<=TT_TR.length;i++){const x=14+i*(S+8),y=14,on=i===TT.th;ctx.fillStyle="#000";roundRect(ctx,x-3,y-3,S+6,S+9,17);ctx.fill();ctx.fillStyle=i===TT_TR.length?"#ffcf3d":on?"#fff":"rgba(48,38,90,.95)";roundRect(ctx,x,y,S,S,15);ctx.fill();
      ctx.fillStyle="#1b1530";ctx.font=`34px ${FONT_D}`;ctx.fillText(i===TT_TR.length?"🏆":TT_TR[i].i,x+S/2,y+43);TT.hit.push({x,y,w:S,h:S,i})}
    const b=TT.brd[TT.key];if(b&&b.top){let y=run?36:106;const row=(r,q,mine)=>{ctx.fillStyle=mine?"rgba(255,207,61,.92)":"rgba(18,13,34,.72)";roundRect(ctx,14,y-19,258,27,9);ctx.fill();const c=mine?"#1b1530":"#fff";ctx.font=`17px ${FONT_B}`;ctx.fillStyle=c;ctx.textAlign="left";ctx.fillText(`${r}  ${clean(q.n).slice(0,8)}`,24,y);ctx.textAlign="right";ctx.fillText(ttFmt(q.ms),262,y);y+=31};
      b.top.slice(0,3).forEach((q,i)=>row(i+1,q,q.me));if(b.me&&b.me.r>3)row(b.me.r,{n:me.name,ms:b.me.ms},1)}
    ctx.textAlign="center";if(!TT.card)hint(TT.done?(touchMode()?"🔄 다시":[{k:"shove"}," 다시"]):TT.on?(touchMode()?TT_GOAL():[TT_GOAL()+" · ",{k:"shove"}," 다시"]):[TT_TR[TT.th].i+" "+TT_TR[TT.th].n+" · 움직이면 시작"]);if(b&&Date.now()-b.at>60000)ttLoad()}
});
HARD_CAP.tt=1e8;
if(typeof MUS_OF!=="undefined")MUS_OF.tt="race";
if(typeof BTN_LBL!=="undefined")BTN_LBL.tt={grab:null,shove:"🔄 다시"};
{const g=MODE_GROUPS.find(x=>x[0].includes("달리기·생존"));if(g&&!g[1].includes("tt"))g[1].unshift("tt")}
if(typeof NO_AGG!=="undefined")NO_AGG.add("tt");
if(typeof botAI==="function")botAI("tt",()=>{keys.left=keys.right=false;jumpQueued=false});
{const _ds=doShove;doShove=function(){if(G.m!=="tt")return _ds();if(!BOT&&playing()&&(TT.on||TT.done))ttReset()}}
{const _dg=doGrab;doGrab=function(){if(G.m!=="tt")return _dg()}}
addEventListener("keydown",e=>{if(G.m!=="tt"||G.ph!=="play"||!entered||isTyping(e.target)||(typeof uiModalOpen==="function"&&uiModalOpen())||e.repeat)return;
  const m=/^Digit([1-6])$/.exec(e.code);if(m){e.preventDefault();e.stopImmediatePropagation();ttPick(+m[1]-1)}else if(e.code==="KeyR"||(TT.card&&e.code==="Enter")){e.preventDefault();e.stopImmediatePropagation();ttReset()}},true);
$("cv").addEventListener("pointerdown",e=>{if(G.m!=="tt"||G.ph!=="play"||!TT.hit)return;const r=e.currentTarget.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*W,y=(e.clientY-r.top)/r.height*H,h=TT.hit.find(h=>x>=h.x-4&&x<=h.x+h.w+4&&y>=h.y-6&&y<=h.y+h.h+8);
  if(!h)return;e.preventDefault();e.stopImmediatePropagation();if(h.i===TT_TR.length){ttCard(true);ttLoad(true)}else ttPick(h.i)},{capture:true});

// ---- result / board card ----
document.head.append(el("style",{text:`
#ttC{position:fixed;inset:0;display:none;align-items:center;justify-content:center;z-index:70;background:rgba(10,6,20,.55);font-family:Jua,sans-serif;color:#1b1530}
#ttC .ttb{width:min(760px,94vw);max-height:94vh;box-sizing:border-box;background:#fffaf0;border:4px solid #000;border-radius:26px;box-shadow:0 8px 0 #000;padding:14px 18px 18px;display:flex;flex-direction:column;gap:10px}
#ttC .tth{display:flex;align-items:center;gap:8px}#ttC .tth button{all:unset;cursor:pointer;font-size:24px;line-height:1;padding:8px 10px;border-radius:14px;border:3px solid #000;background:#e8e0f5}#ttC .tth button.on{background:#7a5cf0;box-shadow:0 3px 0 #000}
#ttC .ttd{margin-left:auto;font-size:15px;color:#7a6f96}#ttC .tth button.ttx{background:#ff7a93;font-size:20px;padding:9px 13px}
#ttC .ttm{display:grid;grid-template-columns:1fr 1.25fr;gap:16px;min-height:0}#ttC .ttl{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;text-align:center}
#ttC .ttt{font:400 clamp(38px,8vmin,60px)/1 'Black Han Sans',Jua,sans-serif}#ttC .ttn{font:400 20px/1 'Black Han Sans',Jua,sans-serif;padding:7px 14px;border-radius:12px;background:#ffcf3d;border:3px solid #000}#ttC .ttn.s{background:#e8e0f5}
#ttC .ttr{font-size:20px}#ttC .ttg{all:unset;cursor:pointer;margin-top:6px;font:400 24px/1 'Black Han Sans',Jua,sans-serif;color:#fff;background:#35c46a;border:3px solid #000;border-radius:16px;box-shadow:0 5px 0 #000;padding:14px 26px;-webkit-text-stroke:0}#ttC .ttg:active{transform:translateY(4px);box-shadow:0 1px 0 #000}
#ttC ol{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:4px;overflow:auto;min-height:0}#ttC li{display:flex;align-items:center;gap:8px;font-size:17px;padding:5px 10px;border-radius:10px;background:#f1eaf9}#ttC li.me{background:#ffcf3d}#ttC li i{font-style:normal;width:26px;text-align:center}#ttC li u{width:14px;height:14px;border-radius:50%;border:2px solid #000;flex:none}#ttC li b{margin-left:auto;font-weight:400;font-variant-numeric:tabular-nums}#ttC .tte{padding:26px 0;text-align:center;color:#7a6f96}
@media (max-height:480px){#ttC .ttb{padding:8px 14px 12px;gap:6px}#ttC li{font-size:14px;padding:2px 9px}#ttC ol{gap:2px}#ttC .tth button{font-size:18px;padding:5px 8px}#ttC .ttg{padding:10px 20px;font-size:20px}}
@media (max-width:560px){#ttC .ttm{grid-template-columns:1fr;overflow:auto}}`}));
const ttBox=el("div",{id:"ttC"});document.body.append(ttBox);ttBox.addEventListener("pointerdown",e=>{e.stopPropagation();if(e.target===ttBox)ttCard(false)});
function ttCard(v){TT.card=!!v;ttBox.style.display=v?"flex":"none";if(v)ttDraw()}
function ttDraw(){if(!TT.card)return;const b=TT.brd[TT.key],m=ttMine[TT.key],r=TT.res,L=el("div",{class:"ttl"}),ol=el("ol");
  L.append(el("div",{class:"ttt",text:r?ttFmt(r.ms):m?ttFmt(m.ms):"--.--"}));
  if(r&&r.best)L.append(el("div",{class:"ttn",text:r.diff==null?"첫 기록":`신기록 ${(r.diff/1000).toFixed(2)}`}));else L.append(el("div",{class:"ttn s",text:r?`최고 ${ttFmt(m.ms)} · +${(r.diff/1000).toFixed(2)}`:m?"내 최고 기록":"기록 없음"}));
  if(b&&b.me)L.append(el("div",{class:"ttr",text:`${b.me.r}위 / ${b.total}명`}));
  L.append(el("button",{class:"ttg",onclick:()=>ttReset(),text:TT.on||TT.done?"🔄 다시":"▶ 도전"}));
  const li=(i,q,me2)=>el("li",{class:me2?"me":""},el("i",{text:i<4?["","🥇","🥈","🥉"][i]:String(i)}),(()=>{const u=el("u");u.style.background=safeColor(q.c);return u})(),el("span",{text:clean(q.n)||"익명"}),el("b",{text:ttFmt(q.ms)}));
  if(b&&b.top&&b.top.length){b.top.forEach((q,i)=>ol.append(li(i+1,q,q.me)));if(b.me&&b.me.r>10)ol.append(li(b.me.r,{n:me.name,c:me.color,ms:b.me.ms},1))}else ol.append(el("div",{class:"tte",text:!b?"불러오는 중":b.err?"랭킹 연결 안 됨":"첫 기록 도전자 모집"}));
  const H1=el("div",{class:"tth"});TT_TR.forEach((x,i)=>H1.append(el("button",{class:i===TT.th?"on":"",title:x.n,onclick:()=>{ttPick(i);ttCard(true)},text:x.i})));
  H1.append(el("span",{class:"ttd",text:`이번 주 코스 · 초기화 D-${ttLeft()}`}),el("button",{class:"ttx",onclick:()=>ttCard(false),text:"✕"}));
  ttBox.replaceChildren(el("div",{class:"ttb"},H1,el("div",{class:"ttm"},L,ol)))}
setInterval(()=>{if(TT.card&&(G.m!=="tt"||G.ph!=="play"))ttCard(false)},300);
if(typeof BTN_LBL!=="undefined")BTN_LBL.race={grab:()=>me.ri?RI_T[me.ri].i:"잡기"};
