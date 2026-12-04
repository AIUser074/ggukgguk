"use strict";
// ---------- who am I? a role badge (top right) + a big banner when the game starts or my role changes ----------
const ROLE={
  cops:()=>isCop(myPeer)?{t:"👮 경찰",c:"#6ea8ff",d:"도둑을 몸으로 잡아!"}:jailed(myPeer)?{t:"⛓ 수감된 도둑",c:"#a99cc8",d:"동료가 구해주길 기다려"}:{t:"🏃 도둑",c:"#ff9a4d",d:"경찰을 피해 도망쳐!"},
  zombie:()=>isZ(myPeer)?{t:"🧟 좀비",c:"#7ad85a",d:"사람을 물어서 좀비로!"}:{t:"🙂 사람",c:"#ffcf3d",d:"좀비를 피해 살아남아!"},
  hide:()=>G.hd&&G.hd.sk.includes(myPeer)?{t:"🔦 술래",c:"#ff5a6e",d:"숨은 사람을 찾아!"}:{t:"🙈 숨는 사람",c:"#5ef0c0",d:"들키지 말고 숨어!"},
  props:()=>isHunter(myPeer)?{t:"🔨 술래",c:"#ff5a6e",d:"소품인 척하는 사람을 찾아 때려!"}:{t:"🪑 숨는 사람",c:"#5ef0c0",d:"소품으로 변신해서 숨어!"},
  rlgl:()=>G.mg&&G.mg.it===myPeer?{t:"🌸 술래",c:"#ff9ad0",d:"외치고 돌아봐서 움직이는 사람을 잡아!"}:{t:"🏃 러너",c:"#5ef0c0",d:"술래가 볼 땐 멈춰!"},
  tag:()=>G.tg&&G.tg.it===myPeer?{t:"🏃 술래",c:"#ff5a6e",d:"빨리 터치해서 넘겨!"}:{t:"🏃 도망자",c:"#5ef0c0",d:"술래한테 잡히지 마!"},
  tail:()=>G.tl&&G.tl.h[myPeer]?{t:"🦊 꼬리 주인",c:"#ff8a2a",d:"꼬리 지켜!"}:{t:"🦊 사냥꾼",c:"#ffcf3d",d:"꼬리 뺏어!"},
  sqtug:()=>{const k=typeof twTeam==="function"?twTeam(myPeer):-1;return k<0?null:{t:k?"🔵 B팀":"🔴 A팀",c:k?"#6ea8ff":"#ff8a6e",d:"박자 맞춰 영차!"}},
};
const _roleOv=xtOverlay;
xtOverlay=function(){_roleOv();const f=ROLE[G.m];if(!f||G.ph!=="play"||Date.now()<G.st||!entered||isOut(myPeer))return;let r;try{r=f()}catch(e){r=null}if(!r)return;
  const now=performance.now();if(me._role!==r.t||me._roleR!==G.r){const first=me._roleR!==G.r;me._role=r.t;me._roleR=G.r;me._roleAt=now;if(!first&&typeof sfx==="function")sfx("power",.5)}
  // badge
  ctx.font=`20px ${FONT_D}`;const w=ctx.measureText(r.t).width+34,x=W-16-w,y=G.pt||G.sq?52:16;
  ctx.fillStyle="#000";roundRect(ctx,x-3,y-3,w+6,40,14);ctx.fill();ctx.fillStyle=r.c;roundRect(ctx,x,y,w,34,12);ctx.fill();
  ctx.textAlign="center";outlined(ctx,r.t,x+w/2,y+25,"#1b1530",20,FONT_D,0);
  // banner for 2.4 s
  const e=now-(me._roleAt||-1e9);if(e<2400){const a=e<200?e/200:e>2000?(2400-e)/400:1,sc=e<200?.8+.2*e/200:1;ctx.save();ctx.globalAlpha=a;ctx.translate(W/2,H/2-40);ctx.scale(sc,sc);
    ctx.fillStyle="rgba(10,6,20,.72)";roundRect(ctx,-260,-70,520,130,24);ctx.fill();ctx.strokeStyle=r.c;ctx.lineWidth=6;roundRect(ctx,-260,-70,520,130,24);ctx.stroke();
    ctx.textAlign="center";outlined(ctx,`너는 ${r.t}!`,0,-6,r.c,52,FONT_D,9);outlined(ctx,r.d,0,40,"#f4eefc",22,FONT_B,5);ctx.restore()}};

// ---------- ↑ also jumps in platformer modes (top-down modes use it to walk up) ----------
addEventListener("keydown",e=>{if(e.code!=="ArrowUp"||keyCapture||isTyping(e.target)||!entered||uiModalOpen()||actionFor("ArrowUp"))return;if(typeof tdOn==="function"&&tdOn())return;
  e.preventDefault();if(!e.repeat)press("jump",true)});
addEventListener("keyup",e=>{if(e.code==="ArrowUp"&&!actionFor("ArrowUp")&&!(typeof tdOn==="function"&&tdOn()))press("jump",false)});

// ---------- game picker: categories as tabs instead of one long scroll ----------
MODE_GROUPS.length=0;MODE_GROUPS.push(
  ["🎉 파티",["party"]],
  ["🏃 달리기·생존",["race","race2","rope","meteor","lava","glass","hex","dodge","ox","maze"]],
  ["🥊 싸움",["sumo","koth","bomb","crown","tag","tail","bp","brt"]],
  ["🙈 숨기·술래",["hide","zombie","props","cops","rlgl","lms"]],
  ["⚔ 대결",["tank","west","bumper","bomber","paint"]],
  ["🦑 오징어게임",["sqs","sqtug","sqmingle","sqglass","sqduel"]],
  ["⚽ 팀전",["soccer","hoops","gems"]],
  ["🧠 말·그림",["catch","liar","liar2"]]);
document.head.append(el("style",{text:`.gtabs{display:flex;gap:5px;flex-wrap:wrap;margin-bottom:10px}.gtabs button{font:inherit;font-size:14px;padding:6px 11px;border-radius:999px;border:2px solid #000;background:var(--night-3);color:var(--ink);cursor:pointer}
.gtabs button[aria-pressed="true"]{background:var(--accent);color:#1b1530}.gtabs button .n{opacity:.6;font-size:12px;margin-left:3px}`}));
let pickTab=+(store("kk-gtab")||-1);
const _rpTabs=renderPanel;
renderPanel=function(){_rpTabs();const body=$("panelBody");if(!body)return;const hs=[...body.querySelectorAll("h4.mgh")];if(!hs.length||body.querySelector(".gtabs"))return;
  const groups=hs.map(h=>({h,g:h.nextElementSibling}));
  if(pickTab<0||pickTab>=groups.length){const k=groups.findIndex(x=>x.g&&x.g.querySelector(".mode.on"));pickTab=k>=0?k:0}
  const bar=el("div",{class:"gtabs",role:"tablist"});
  const show=()=>{groups.forEach((x,i)=>{x.h.style.display="none";if(x.g)x.g.style.display=i===pickTab?"":"none"});[...bar.children].forEach((b,i)=>b.setAttribute("aria-pressed",String(i===pickTab)))};
  groups.forEach((x,i)=>{const t=x.h.textContent,n=x.g?x.g.children.length:0;bar.append(el("button",{role:"tab",onclick:()=>{pickTab=i;store("kk-gtab",i);show()}},t,el("span",{class:"n",text:String(n)})))});
  hs[0].parentNode.insertBefore(bar,hs[0]);show()};
