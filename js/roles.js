"use strict";
// ---------- who am I? a role badge (top right) + a big banner when the game starts or my role changes ----------
const ROLE={
  cops:()=>isCop(myPeer)?{t:"👮 경찰",c:"#6ea8ff",d:"목표: 도둑 체포"}:jailed(myPeer)?{t:"⛓ 수감된 도둑",c:"#a99cc8",d:"동료가 구해주길 기다려"}:{t:"🏃 도둑",c:"#ff9a4d",d:"목표: 경찰 피해 탈출"},
  zombie:()=>isZ(myPeer)?{t:"🧟 좀비",c:"#7ad85a",d:"목표: 전원 감염"}:{t:"🙂 사람",c:"#ffcf3d",d:"목표: 끝까지 생존"},
  hide:()=>G.hd&&G.hd.sk.includes(myPeer)?{t:"🔦 술래",c:"#ff5a6e",d:"목표: 숨은 사람 찾기"}:{t:"🙈 숨는 사람",c:"#5ef0c0",d:"목표: 끝까지 숨기"},
  props:()=>isHunter(myPeer)?{t:"🔨 술래",c:"#ff5a6e",d:"목표: 변신한 사람 찾기"}:{t:"🪑 숨는 사람",c:"#5ef0c0",d:"목표: 소품으로 숨기"},
  rlgl:()=>G.mg&&G.mg.it===myPeer?{t:"🌸 술래",c:"#ff9ad0",d:"목표: 움직이는 사람 잡기"}:{t:"🏃 러너",c:"#5ef0c0",d:"목표: 술래 터치 (볼 때 정지)"},
  tag:()=>G.tg&&G.tg.it===myPeer?{t:"🏃 술래",c:"#ff5a6e",d:"목표: 터치로 넘기기"}:{t:"🏃 도망자",c:"#5ef0c0",d:"목표: 안 잡히기"},
  tail:()=>G.tl&&G.tl.h[myPeer]?{t:"🦊 꼬리 주인",c:"#ff8a2a",d:"목표: 꼬리 지키기"}:{t:"🦊 사냥꾼",c:"#ffcf3d",d:"목표: 꼬리 뺏기"},
  sqtug:()=>{const k=typeof twTeam==="function"?twTeam(myPeer):-1;return k<0?null:{t:k?"🔵 B팀":"🔴 A팀",c:k?"#6ea8ff":"#ff8a6e",d:"박자 맞춰 영차!"}},
};
const _roleOv=xtOverlay;
xtOverlay=function(){_roleOv();const f=ROLE[G.m];if(!f||G.ph!=="play"||Date.now()<G.st||!entered||isOut(myPeer))return;let r;try{r=f()}catch(e){r=null}if(!r)return;
  const now=performance.now();if(me._role!==r.t||me._roleR!==G.r){const first=me._roleR!==G.r;me._role=r.t;me._roleR=G.r;me._roleAt=now;me._role1=first;if(!first&&typeof sfx==="function")sfx("power",.5)}
  // badge
  ctx.font=`20px ${FONT_D}`;const w=ctx.measureText(r.t).width+34,x=W-16-HUDR-w,y=G.pt||G.sq?52:16;
  ctx.fillStyle="#000";roundRect(ctx,x-3,y-3,w+6,40,14);ctx.fill();ctx.fillStyle="rgba(22,16,40,.96)";roundRect(ctx,x,y,w,34,12);ctx.fill();
  ctx.strokeStyle=r.c;ctx.lineWidth=3;roundRect(ctx,x+1.5,y+1.5,w-3,31,11);ctx.stroke();
  ctx.textAlign="center";outlined(ctx,r.t,x+w/2,y+25,r.c,20,FONT_D,5);
  // banner for 2.4 s
  const e=now-(me._roleAt||-1e9);if(!me._role1){if(e<1300){ctx.globalAlpha=e>1000?(1300-e)/300:1;ctx.textAlign="center";outlined(ctx,r.t,W/2,150,r.c,40+(e<160?14*(1-e/160):0),FONT_D,8);ctx.globalAlpha=1}} // mid-game change: small and high, never over the players
  else if(e<2400){const a=e<200?e/200:e>2000?(2400-e)/400:1,sc=e<200?.8+.2*e/200:1;ctx.save();ctx.globalAlpha=a;ctx.translate(W/2,H/2-40);ctx.scale(sc,sc);
    ctx.fillStyle="rgba(10,6,20,.72)";roundRect(ctx,-260,-70,520,130,24);ctx.fill();ctx.strokeStyle=r.c;ctx.lineWidth=6;roundRect(ctx,-260,-70,520,130,24);ctx.stroke();
    ctx.textAlign="center";outlined(ctx,`${r.t}`,0,-6,r.c,52,FONT_D,9);outlined(ctx,r.d,0,40,"#f4eefc",22,FONT_B,5);ctx.restore()}};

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

// ---------- one colour per person: whoever joined later switches to a free colour (back again once it frees up) ----------
me.jt=Date.now();me._pc=me.color;me._gc=me.color;
const takenColors=(except)=>{const u=new Set();for(const [id,o] of others)if(id!==except&&o.p&&o.p.c)u.add(safeColor(o.p.c));return u};
function colorGuard(){if(me.color!==me._gc)me._pc=me.color; // changed by the player (editor, random): that's the new preference
  if(!entered||!room){me._gc=me.color;return}
  // the colour I picked myself (from the editor) is my preference
  const mine=me._pc||me.color;let clash=false;
  for(const [id,o] of others){const p=o.p;if(!p||safeColor(p.c)!==mine||(o.bot&&isHost))continue;const jt=+p.jt||0;if(jt&&(jt<me.jt||(jt===me.jt&&id<myPeer))){clash=true;break}}
  const want=clash?COLORS.find(c=>c!==mine&&!takenColors().has(c))||mine:mine;
  if(want!==me.color){const was=me.color;me.color=want;me._gc=want;pushPresence(true);uiDirty();if(want!==mine)toast(`🎨 색 중복 · 임시 색`);else if(was!==mine)toast("🎨 원래 색 복귀")}
  // the host keeps bots off everyone's colours
  if(isHost&&typeof BOTS!=="undefined"){const used=new Set([me.color]);for(const [id,o] of others)if(!o.bot&&o.p&&o.p.c)used.add(safeColor(o.p.c));
    for(const b of BOTS.values()){if(used.has(b.me.color)){const c=COLORS.find(x=>!used.has(x));if(c){b.me.color=c;const r=(G.bots||[]).find(x=>x.id===b.id);if(r)r.c=c}}used.add(b.me.color)}}}
setInterval(colorGuard,800);
// picking a colour in the editor sets the preference; taken colours are greyed out
const _ceColor=charEditor;charEditor=function(){const ed=_ceColor();const box=ed.querySelector(".swatches");
  const mark=()=>{const t=takenColors();ed.querySelectorAll(".swatch").forEach(b=>{const c=b.style.background&&rgbHex(b.style.background);const on=c&&t.has(c);b.style.opacity=on?.3:1;b.title=on?"다른 사람이 쓰는 중":""})};
  ed.addEventListener("click",e=>{const b=e.target.closest(".swatch");if(!b)return;const c=rgbHex(b.style.background);if(takenColors().has(c)){e.stopPropagation();e.preventDefault();toast("🎨 사용 중인 색")}setTimeout(mark,0)},true);
  setTimeout(mark,0);const iv=setInterval(()=>{if(!ed.isConnected)return clearInterval(iv);mark()},1000);return ed};
function rgbHex(s){const m=String(s).match(/\d+/g);if(!m||m.length<3)return s;return"#"+m.slice(0,3).map(v=>(+v).toString(16).padStart(2,"0")).join("")}
