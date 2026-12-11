"use strict";
/* ================= ⚽ 커리어: 선수 생성 · 허브 · 결과 · 경기 연결 ================= */
let CAR_TEST=true;try{CAR_TEST=localStorage.getItem("kk-car-test")!=="0"}catch(e){}
const CAR={on:false,match:false,paused:false,save:null,draft:null,scr:null,avRaf:0};
const CAR_TEAMS=[{name:"번개 유나이티드",color:"#3d8bff",phil:"counter"},{name:"모래성 FC",color:"#f4f4f8",phil:"carousel"},{name:"달팽이 시티",color:"#8b5cf6",phil:"pivo"},{name:"벽돌 로버스",color:"#e8384f",phil:"pulse"},{name:"솜사탕 SC",color:"#ff6fc8",phil:"pivo"},{name:"먹물 원더러스",color:"#2b2b3a",phil:"counter"}];
const CAR_HOME="#ffd23f";
const CAR_BASE=50,CAR_PTS=10,CAR_MAXB=5;
function carLoad(){try{return JSON.parse(localStorage.getItem("kk-career")||"null")}catch(e){return null}}
function carStore(){try{localStorage.setItem("kk-career",JSON.stringify(CAR.save))}catch(e){}}
function carEsc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function carBaseStats(pos,vr){let h=7;for(const ch of pos+vr)h=(h*31+ch.charCodeAt(0))|0;return cGen(pos,vr,CAR_BASE,cRng(h>>>0))}
function carStats(d){const b=carBaseStats(d.pos,d.var),o={};for(const [k] of CSTATS)o[k]=b[k]+(d.bonus[k]||0);return o}
const carCol=v=>v>=75?"#2fbf62":v>=65?"#9ccc3a":v>=55?"#ffc02e":v>=45?"#ff9440":"#ff5a6e";

/* ---------- styles ---------- */
(function(){const st=document.createElement("style");st.textContent=`
#career{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;padding:14px;background:radial-gradient(circle at 30% 20%,#3b8f4a,#1f5a2a 70%);overflow:auto;font-family:Jua,sans-serif;color:#2b1f4f}
#career[hidden]{display:none}
#career .cw{width:min(1120px,100%);margin:auto}
#career .cbox{background:#fffaf2;border:4px solid #000;border-radius:26px;box-shadow:0 8px 0 #000,0 30px 70px rgba(10,30,10,.45);padding:18px 20px}
#career h2{margin:0 0 4px;font-family:'Black Han Sans',Jua,sans-serif;font-size:30px;letter-spacing:.5px}
#career .sub{color:#7a6c9e;margin:0 0 12px;font-size:15px;text-align:left}
#career .cgrid{display:grid;grid-template-columns:300px 1fr;gap:18px;align-items:start}
#career .cleft{display:flex;flex-direction:column;gap:12px;align-items:center;position:sticky;top:0}
.ccard{width:250px;height:340px;border:4px solid #000;border-radius:22px 22px 60px 60px/22px 22px 40px 40px;position:relative;overflow:hidden;box-shadow:0 6px 0 #000;
  background:linear-gradient(160deg,#fff3b0,#ffd23f 45%,#e8a316);color:#3a2600}
.ccard.silver{background:linear-gradient(160deg,#ffffff,#d9dde6 45%,#a6adbd)}
.ccard.bronze{background:linear-gradient(160deg,#ffe2c4,#e7a26a 45%,#b56b33)}
.ccard .ovr{position:absolute;left:18px;top:14px;font-family:'Black Han Sans',Jua;font-size:52px;line-height:1}
.ccard .pab{position:absolute;left:22px;top:68px;font-family:'Black Han Sans',Jua;font-size:22px}
.ccard .pdet{position:absolute;left:20px;top:94px;font-size:13px;opacity:.8}
.ccard canvas{position:absolute;right:6px;top:10px;width:150px;height:150px}
.ccard .nm{position:absolute;left:0;right:0;top:166px;text-align:center;font-family:'Black Han Sans',Jua;font-size:24px;border-top:2px solid rgba(0,0,0,.25);border-bottom:2px solid rgba(0,0,0,.25);margin:0 18px;padding:3px 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ccard .gs{position:absolute;left:26px;right:26px;top:212px;display:grid;grid-template-columns:1fr 1fr;gap:4px 18px;font-size:16px}
.ccard .gs b{font-family:'Black Han Sans',Jua;font-size:19px;display:inline-block;width:32px}
.ccard .gs span{transition:color .2s}
.ccard .up{color:#0f8a3a}
#career .radar{width:250px;height:250px}
#career .step{margin:0 0 14px}
#career .step>h3{margin:0 0 8px;font-size:17px;display:flex;align-items:center;gap:8px}
#career .step>h3 i{font-style:normal;background:#8b6bff;color:#fff;border:3px solid #000;border-radius:50%;width:28px;height:28px;display:inline-grid;place-items:center;font-size:14px}
#career input.cname{font:inherit;font-size:20px;padding:8px 14px;border:3px solid #000;border-radius:14px;width:min(320px,100%);background:#fff;color:#2b1f4f}
#career .pos5{display:grid;grid-template-columns:repeat(5,1fr);gap:8px}
#career .pbtn,#career .vbtn{font:inherit;cursor:pointer;border:3px solid #000;border-radius:16px;background:#fff;color:#2b1f4f;padding:8px 6px;box-shadow:0 4px 0 #000;transition:transform .08s}
#career .pbtn:active,#career .vbtn:active{transform:translateY(3px);box-shadow:0 1px 0 #000}
#career .pbtn b{display:block;font-family:'Black Han Sans',Jua;font-size:22px}
#career .pbtn small{display:block;font-size:13px;color:#7a6c9e}
#career .pbtn.on,#career .vbtn.on{background:#ffd23f}
#career .pbtn svg{display:block;margin:4px auto 0;width:44px;height:30px}
#career .var2{display:grid;grid-template-columns:1fr 1fr;gap:8px}
#career .vbtn{text-align:left;padding:10px 12px}
#career .vbtn b{font-size:18px}
#career .vbtn small{display:block;color:#7a6c9e;font-size:13px;margin-top:2px}
#career .vbtn em{font-style:normal;font-size:12px;color:#0f8a3a;display:block;margin-top:3px}
#career .pts{display:flex;align-items:center;gap:10px;margin-bottom:6px;font-size:15px}
#career .pts .dots{display:flex;gap:4px}
#career .pts .dots i{width:14px;height:14px;border-radius:50%;border:2px solid #000;background:#ffd23f}
#career .pts .dots i.u{background:#e6e0f2}
#career .srows{display:grid;grid-template-columns:1fr 1fr;gap:4px 16px}
#career .srow{display:grid;grid-template-columns:78px 1fr 34px 62px;align-items:center;gap:8px;font-size:15px;padding:3px 0}
#career .srow.kst .lb::after{content:" ★";color:#ff9a1f}
#career .sbar{height:14px;border:2px solid #000;border-radius:8px;background:#ece6f7;position:relative;overflow:hidden}
#career .sbar i{position:absolute;left:0;top:0;bottom:0;border-radius:6px 0 0 6px;transition:width .2s}
#career .sbar u{position:absolute;top:0;bottom:0;background:repeating-linear-gradient(45deg,#3fd16a 0 4px,#a8f0bd 4px 8px);border-left:2px solid #000;transition:all .2s}
#career .srow .v{font-family:'Black Han Sans',Jua;font-size:18px;text-align:right}
#career .pm{display:flex;gap:4px}
#career .pm button{font:inherit;width:28px;height:28px;border:2px solid #000;border-radius:9px;background:#fff;cursor:pointer;font-size:17px;line-height:1;padding:0;color:#2b1f4f}
#career .pm button:disabled{opacity:.3;cursor:default}
#career .pm button.p{background:#3fd16a}
#career .cta{display:flex;gap:10px;flex-wrap:wrap;margin-top:14px}
#career .cbtn{font:inherit;font-size:18px;cursor:pointer;border:3px solid #000;border-radius:16px;padding:11px 20px;box-shadow:0 5px 0 #000;background:#fff;color:#2b1f4f}
#career .cbtn.go{background:#3fd16a;font-family:'Black Han Sans',Jua;font-size:22px}
#career .cbtn.sky{background:#4fb3ff}
#career .cbtn:active{transform:translateY(4px);box-shadow:0 1px 0 #000}
#career .legend{display:flex;gap:10px;font-size:12px;color:#7a6c9e;margin-top:6px;flex-wrap:wrap}
#career .legend i{display:inline-block;width:10px;height:10px;border-radius:3px;border:1.5px solid #000;margin-right:3px;vertical-align:-1px}
#career .ttest{display:flex;align-items:center;gap:8px;background:#efe9ff;border:3px solid #000;border-radius:14px;padding:8px 12px;margin-top:10px;font-size:16px;cursor:pointer}#career .ttest input{width:20px;height:20px;accent-color:#8b6bff}#career .ttest small{color:#7a6c9e}
#career .kv{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:10px 0}
#career .kv div{background:#fff;border:3px solid #000;border-radius:14px;padding:8px;text-align:center}
#career .kv b{display:block;font-family:'Black Han Sans',Jua;font-size:26px}
#career .kv small{color:#7a6c9e}
#career .rate{font-family:'Black Han Sans',Jua;font-size:64px;line-height:1}
#career .hist{display:flex;gap:6px;flex-wrap:wrap}
#career .hist span{border:2px solid #000;border-radius:10px;padding:3px 8px;font-size:14px;background:#fff}
#career .hbtn{border:2px solid #000;border-radius:10px;padding:3px 8px;font:inherit;font-size:14px;background:#fff;cursor:pointer;color:#2b1f4f}#career .hbtn.on{background:#ffd23f}#career .hbtn:disabled{opacity:.6;cursor:default}
#career .grow{background:#e9ffe9;border:3px solid #000;border-radius:14px;padding:8px 12px;margin-top:10px}
#carHud{position:absolute;inset:0;pointer-events:none;z-index:7}
#carHud[hidden]{display:none}
#carHud .cx{pointer-events:auto;position:absolute;left:50%;transform:translateX(-50%);bottom:8px;font:14px Jua,sans-serif;background:rgba(18,13,34,.75);color:#fff;border:2px solid #000;border-radius:12px;padding:5px 12px;cursor:pointer;display:none}
.touch #carHud .cx{display:block;top:14%;bottom:auto;left:max(12px,3%);transform:none}
#carHud .pad{display:none}
.touch #carHud .pad{display:block}
#carHud .joy{pointer-events:auto;touch-action:none;-webkit-user-select:none;user-select:none;position:absolute;left:0;bottom:0;width:45%;height:70%}
#carHud .joy .ring{position:absolute;width:130px;height:130px;margin:-65px 0 0 -65px;border-radius:50%;border:3px solid rgba(255,255,255,.5);background:rgba(0,0,0,.18);display:none}
#carHud .joy .knob{position:absolute;width:58px;height:58px;margin:-29px 0 0 -29px;border-radius:50%;background:rgba(255,255,255,.8);border:3px solid #000;display:none}
#carHud .bt{pointer-events:auto;position:absolute;border-radius:50%;border:3px solid #000;color:#fff;font:15px 'Black Han Sans',Jua,sans-serif;display:grid;place-items:center;text-shadow:0 2px 0 #000;box-shadow:0 4px 0 rgba(0,0,0,.6);touch-action:none;user-select:none;-webkit-user-select:none;opacity:.88}
#carHud .bt small{display:block;font:11px Jua;opacity:.85;text-align:center}
#carHud .bt.down{filter:brightness(1.4);transform:scale(.94)}
#carHud{--u:clamp(54px,15vmin,86px)}
#carHud .bD{right:14px;bottom:16px;width:calc(var(--u)*1.25);height:calc(var(--u)*1.25);background:#ff5a6e}
#carHud .bS{right:calc(26px + var(--u)*1.25);bottom:12px;width:var(--u);height:var(--u);background:#3fd16a}
#carHud .bW{right:calc(20px + var(--u)*.15);bottom:calc(28px + var(--u)*1.25);width:var(--u);height:var(--u);background:#4fb3ff}
#carHud .bA{right:calc(30px + var(--u)*1.15);bottom:calc(20px + var(--u)*1);width:calc(var(--u)*.85);height:calc(var(--u)*.85);background:#ffb03a}
#carHud .bQ{right:calc(38px + var(--u)*2.15);bottom:12px;width:calc(var(--u)*.8);height:calc(var(--u)*.8);background:#8b6bff}
#carHud .bE{right:calc(40px + var(--u)*2.1);bottom:calc(22px + var(--u)*.85);width:calc(var(--u)*.8);height:calc(var(--u)*.8);background:#5b4f78}
#carPause{position:absolute;inset:0;z-index:8;display:grid;place-items:center;background:rgba(10,20,10,.55)}
#carPause[hidden]{display:none}
#carPause .box{background:#fffaf2;border:4px solid #000;border-radius:22px;box-shadow:0 7px 0 #000;padding:20px 26px;text-align:center;font-family:Jua;color:#2b1f4f}
#carPause .box h3{margin:0 0 12px;font:28px 'Black Han Sans',Jua}
#carPause button{font:inherit;font-size:18px;border:3px solid #000;border-radius:14px;padding:10px 18px;margin:4px;box-shadow:0 4px 0 #000;cursor:pointer;background:#fff;color:#2b1f4f}
#carPause button.go{background:#3fd16a}
html.car-on .bar,html.car-on #log,html.car-on #chatForm,html.car-on #tpad,html.car-on #coach,html.car-on #toasts{visibility:hidden!important}
@media (max-width:860px){
  #career{padding:6px}
  #career .cbox{padding:12px;border-radius:20px}
  #career .cgrid{grid-template-columns:220px 1fr;gap:10px}
  #career .cleft{gap:6px}
  .ccard{transform:scale(.8);transform-origin:top center;margin-bottom:-68px}
  #career .radar{width:200px;height:180px}
  #career h2{font-size:24px}
  #career .srows{grid-template-columns:1fr}
  #career .pbtn b{font-size:17px}
  #career .pbtn svg{display:none}
}
`;document.head.appendChild(st)})();

/* ---------- DOM ---------- */
const carRoot=document.createElement("div");carRoot.id="career";carRoot.hidden=true;document.body.appendChild(carRoot);
const carHud=document.createElement("div");carHud.id="carHud";carHud.hidden=true;
carHud.innerHTML=`<button class="cx" data-x>⏸ 일시정지</button><div class="pad"><div class="joy"><div class="ring"></div><div class="knob"></div></div>
<div class="bt bD" data-k="KeyD">슛<small>D</small></div><div class="bt bS" data-k="KeyS">패스<small>S</small></div><div class="bt bW" data-k="KeyW">스루<small>W</small></div>
<div class="bt bA" data-k="KeyA">띄우기<small>A</small></div><div class="bt bQ" data-k="KeyQ">제치기<small>Q</small></div><div class="bt bE" data-k="KeyE">질주<small>E</small></div></div>`;
const carPause=document.createElement("div");carPause.id="carPause";carPause.hidden=true;
carPause.innerHTML=`<div class="box"><h3>⏸ 일시정지</h3><button class="go" data-r>계속하기</button><button data-q>경기 포기</button></div>`;
(document.querySelector(".stage")||document.body).append(carHud,carPause);

/* position mini-pitch icon: where the slot plays */
function carPosIcon(pos){const sl=(pos==="am"?CSHAPE_AM:CSHAPE).find(s=>s.pos===pos);const x=4+sl.u*36,y=15+sl.v*11;
  return `<svg viewBox="0 0 44 30"><rect x="1" y="1" width="42" height="28" rx="4" fill="#4fb15a" stroke="#000" stroke-width="2"/><line x1="22" y1="1" x2="22" y2="29" stroke="#fff" stroke-width="1.2"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5" fill="#ffd23f" stroke="#000" stroke-width="1.6"/>${pos==="wg"?`<circle cx="${x.toFixed(1)}" cy="${(30-y).toFixed(1)}" r="3" fill="rgba(255,255,255,.6)"/>`:""}</svg>`}
function carRadar(st,base){const G=CGROUPS,cx=125,cy=124,R=80,pt=(i,v)=>{const a=-Math.PI/2+i*Math.PI*2/G.length,r=R*clamp(v,0,99)/99;return[cx+Math.cos(a)*r,cy+Math.sin(a)*r]};
  let s=`<svg class="radar" viewBox="0 0 250 250">`;for(const lv of [33,66,99]){s+=`<polygon points="${G.map((g,i)=>pt(i,lv).join(",")).join(" ")}" fill="none" stroke="#d8cfee" stroke-width="1.5"/>`}
  G.forEach((g,i)=>{const [x,y]=pt(i,99);s+=`<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="#d8cfee" stroke-width="1.5"/>`});
  if(base)s+=`<polygon points="${G.map((g,i)=>pt(i,cGroup(base,g[1])).join(",")).join(" ")}" fill="rgba(139,107,255,.15)" stroke="#b9a8ff" stroke-width="2" stroke-dasharray="4 3"/>`;
  s+=`<polygon points="${G.map((g,i)=>pt(i,cGroup(st,g[1])).join(",")).join(" ")}" fill="rgba(255,210,63,.55)" stroke="#000" stroke-width="2.5" stroke-linejoin="round"/>`;
  G.forEach((g,i)=>{const v=cGroup(st,g[1]),[x,y]=pt(i,v);s+=`<circle cx="${x}" cy="${y}" r="4" fill="${carCol(v)}" stroke="#000" stroke-width="1.5"/>`;
    const a=-Math.PI/2+i*Math.PI*2/G.length,lx=cx+Math.cos(a)*(R+22),ly=cy+Math.sin(a)*(R+18)+5;s+=`<text x="${lx}" y="${ly-7}" text-anchor="middle" font-size="13" fill="#7a6c9e">${g[0]}</text><text x="${lx}" y="${ly+9}" text-anchor="middle" font-size="16" font-family="Black Han Sans,Jua" fill="${carCol(v)}" stroke="#000" stroke-width=".6">${v}</text>`});
  return s+"</svg>"}
function carCardHTML(d,st,base){const o=cOVR(st,d.pos),P=CPOS[d.pos],V=P.vars.find(v=>v.k===d.var),tier=o>=60?"":o>=50?" silver":" bronze",bo=base?cOVR(base,d.pos):o;
  const gs=CGROUPS.map(g=>{const v=cGroup(st,g[1]),b=base?cGroup(base,g[1]):v;return`<span class="${v>b?"up":""}"><b>${v}</b>${g[0]}</span>`}).join("");
  return`<div class="ccard${tier}"><div class="ovr">${o}</div><div class="pab">${P.ab}</div><div class="pdet">${P.d} · ${V.n}</div><canvas width="300" height="300" data-av></canvas><div class="nm">${carEsc(d.name||"이름 없음")}</div><div class="gs">${gs}</div></div>`}
function carAvatar(look){cancelAnimationFrame(CAR.avRaf);const loop=()=>{const c=carRoot.querySelector("canvas[data-av]");if(!c||carRoot.hidden)return;const g=c.getContext("2d"),t=performance.now()/1000;
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,300,300);g.setTransform(3.4,0,0,3.4,0,0);
  try{drawChar(g,{x:44-PW/2,y:80-PH,f:-1,s:"ok",color:look.color,hat:look.hat,eye:look.eye,name:"",noLabel:true,moving:false,og:1,sp:-1},t)}catch(e){}
  g.setTransform(1,0,0,1,0,0);CAR.avRaf=requestAnimationFrame(loop)};CAR.avRaf=requestAnimationFrame(loop)}

/* ---------- screen: 선수 생성 ---------- */
function carCreate(){const d=CAR.draft={name:(typeof me!=="undefined"&&me.name)||"신인",look:{color:me.color,hat:me.hat,eye:me.eye},pos:"cm",var:"metro",bonus:{}};CAR.scr="create";carShow();carRenderCreate(true)}
function carRenderCreate(full){const d=CAR.draft,base=carBaseStats(d.pos,d.var),st=carStats(d),used=Object.values(d.bonus).reduce((a,b)=>a+b,0),left=CAR_PTS-used,w=CW[d.pos],vb=CVAR[d.var];
  const rows=CSTATS.map(([k,n])=>{const v=st[k],b=base[k],key=(w[k]||0)>=2||(vb[k]||0)>0;return`<div class="srow${key?" kst":""}"><span class="lb">${n}</span><div class="sbar"><i style="width:${b}%;background:${carCol(v)}"></i><u style="left:${b}%;width:${v-b}%"></u></div><span class="v" style="color:${carCol(v)}">${v}</span>
    <span class="pm"><button data-m="${k}" ${d.bonus[k]?"":"disabled"} aria-label="${n} 빼기">−</button><button class="p" data-p="${k}" ${left>0&&(d.bonus[k]||0)<CAR_MAXB?"":"disabled"} aria-label="${n} 올리기">+</button></span></div>`}).join("");
  if(full){carRoot.innerHTML=`<div class="cw"><div class="cbox"><h2>⚽ 선수 생성</h2><p class="sub">7대7 꾹꾹 리그에 데뷔할 나만의 선수를 만들어줘</p>
    <div class="cgrid"><div class="cleft" data-left></div><div>
    <div class="step"><h3><i>1</i>이름</h3><input class="cname" maxlength="10" value="${carEsc(d.name)}" aria-label="선수 이름"></div>
    <div class="step"><h3><i>2</i>포지션</h3><div class="pos5" data-pos></div></div>
    <div class="step"><h3><i>3</i>세부 포지션 <small style="color:#7a6c9e;font-weight:normal">· 같은 포지션이라도 역할이 달라</small></h3><div class="var2" data-var></div></div>
    <div class="step"><h3><i>4</i>능력치</h3><div class="pts" data-pts></div><div class="srows" data-rows></div>
      <div class="legend"><span><i style="background:#ff5a6e"></i>~44</span><span><i style="background:#ff9440"></i>45~54</span><span><i style="background:#ffc02e"></i>55~64</span><span><i style="background:#9ccc3a"></i>65~74</span><span><i style="background:#2fbf62"></i>75+</span><span>★ 이 포지션 핵심 능력치</span><span>빗금 = 보너스</span></div></div>
    <div class="cta"><button class="cbtn go" data-go>이 선수로 데뷔 →</button><button class="cbtn" data-rand>🎲 랜덤 분배</button><button class="cbtn" data-back>↩ 대기실로</button></div>
    </div></div></div></div>`;
    const nm=carRoot.querySelector(".cname");nm.addEventListener("input",()=>{d.name=nm.value.trim().slice(0,10);carRenderCreate()});nm.addEventListener("keydown",e=>e.stopPropagation())}
  carRoot.querySelector("[data-left]").innerHTML=carCardHTML(d,st,base)+carRadar(st,base)+`<div class="sub" style="margin:0;text-align:center">점선 = 기본 · 노랑 = 지금</div>`;
  carRoot.querySelector("[data-pos]").innerHTML=Object.entries(CPOS).map(([k,P])=>`<button class="pbtn${d.pos===k?" on":""}" data-pp="${k}"><b>${P.n.replace("미드필더","MF")}</b><small>${P.d} · ${P.ab}</small>${carPosIcon(k)}</button>`).join("");
  carRoot.querySelector("[data-var]").innerHTML=CPOS[d.pos].vars.map(v=>`<button class="vbtn${d.var===v.k?" on":""}" data-vv="${v.k}"><b>${v.n}</b><small>${v.d}</small><em>▲ ${Object.keys(CVAR[v.k]).map(k=>CSTATS.find(s=>s[0]===k)[1]).join(" · ")}</em></button>`).join("");
  carRoot.querySelector("[data-pts]").innerHTML=`보너스 포인트 <b style="font-size:20px">${left}</b> / ${CAR_PTS}<span class="dots">${Array.from({length:CAR_PTS},(_,i)=>`<i class="${i<left?"":"u"}"></i>`).join("")}</span><small style="color:#7a6c9e">능력치당 최대 +${CAR_MAXB}</small>`;
  carRoot.querySelector("[data-rows]").innerHTML=rows;carAvatar(d.look)}
carRoot.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const d=CAR.draft;if(typeof sfx==="function")sfx("coin",.25);
  if(b.dataset.pp){d.pos=b.dataset.pp;d.var=CPOS[d.pos].vars[0].k;d.bonus={};carRenderCreate()}
  else if(b.dataset.vv){d.var=b.dataset.vv;d.bonus={};carRenderCreate()}
  else if(b.dataset.p){d.bonus[b.dataset.p]=(d.bonus[b.dataset.p]||0)+1;carRenderCreate()}
  else if(b.dataset.m){d.bonus[b.dataset.m]--;if(!d.bonus[b.dataset.m])delete d.bonus[b.dataset.m];carRenderCreate()}
  else if("rand" in b.dataset){d.bonus={};const w=Object.assign({},CW[d.pos]);for(const k in CVAR[d.var])w[k]=(w[k]||0)+CVAR[d.var][k];const ks=Object.keys(w);let n=CAR_PTS;
    while(n>0){let r=Math.random()*ks.reduce((a,k)=>a+w[k],0);for(const k of ks){r-=w[k];if(r<=0){if((d.bonus[k]||0)<CAR_MAXB){d.bonus[k]=(d.bonus[k]||0)+1;n--}break}}}carRenderCreate()}
  else if("go" in b.dataset){const st=carStats(d);CAR.save={v:1,name:d.name||"신인",look:d.look,pos:d.pos,var:d.var,stats:st,base:cOVR(st,d.pos),games:[],created:Date.now()};carStore();carHub()}
  else if("back" in b.dataset||"lobby" in b.dataset)carClose();
  else if("redo" in b.dataset)carCreate();
  else if("play" in b.dataset)carStart();
  else if("hub" in b.dataset)carHub();
  else if("report" in b.dataset)window.open("sim.html?last=1","_blank");
  else if("gi" in b.dataset)carShowGame(+b.dataset.gi)});
function carShowGame(i){const x=CAR.save.games[i],box=carRoot.querySelector("[data-gsheet]");if(!x||!x.pr||!box||typeof cstTable!=="function")return;cstEnsureCSS();const list=cstUnpack(x.pr),full=list[0]&&list[0].s&&list[0].s.pass!==undefined;
  for(const q of carRoot.querySelectorAll(".hbtn.on"))q.classList.remove("on");const bt=carRoot.querySelector(`[data-gi="${i}"]`);if(bt)bt.classList.add("on");
  const tm=x.tm||[{name:"꾹꾹 FC",color:CAR_HOME},{name:x.op,color:"#999"}];
  box.innerHTML=`<div style="margin-top:10px"><div style="font-weight:700;margin-bottom:6px">${x.res} ${x.s} vs ${carEsc(x.op)}</div>${cstTable(list,tm)}${full?`<div data-pdet>${cstDetail(list.find(y=>y.me)||list[0])}</div>`:`<small style="opacity:.7">오래된 경기는 평점·골·도움만 보관돼</small>`}</div>`;
  if(full){cstWire(box,list);const m=box.querySelector(".pr.me");if(m)m.classList.add("sel")}}

/* ---------- screen: 허브 ---------- */
function carHub(){const S=CAR.save;CAR.scr="hub";carShow();const st=S.stats,g=S.games,n=g.length,avg=n?(g.reduce((a,x)=>a+x.r,0)/n).toFixed(1):"-",goals=g.reduce((a,x)=>a+x.g,0),ast=g.reduce((a,x)=>a+x.a,0);
  const d={name:S.name,pos:S.pos,var:S.var};
  carRoot.innerHTML=`<div class="cw"><div class="cbox"><h2>🏟 ${carEsc(S.name)}의 커리어</h2><p class="sub">꾹꾹 FC · ${CPOS[S.pos].n} (${CPOS[S.pos].d} · ${CPOS[S.pos].vars.find(v=>v.k===S.var).n})</p>
  <div class="cgrid"><div class="cleft">${carCardHTML(d,st,null)}${carRadar(st,null)}</div><div>
  <div class="kv"><div><b>${n}</b><small>경기</small></div><div><b>${avg}</b><small>평균 평점</small></div><div><b>${goals}</b><small>골</small></div><div><b>${ast}</b><small>도움</small></div></div>
  <div class="step"><h3>최근 경기 <small style="font-weight:400;opacity:.7">· 누르면 그 경기 선수 평점</small></h3><div class="hist">${n?g.slice(-10).reverse().map((x,j)=>`<button class="hbtn" data-gi="${n-1-j}" ${x.pr?"":"disabled"}>${x.res} ${x.s} vs ${carEsc(x.op)} · <b style="color:${x.r>=7?"#0f8a3a":x.r<6?"#d33":"#2b1f4f"}">${x.r.toFixed(1)}</b></button>`).join(""):`<span>아직 경기가 없어 — 친선 경기로 데뷔해봐!</span>`}</div><div data-gsheet></div></div>
  <div class="step"><h3>능력치</h3><div class="srows">${CSTATS.map(([k,nm])=>`<div class="srow" style="grid-template-columns:78px 1fr 34px"><span>${nm}</span><div class="sbar"><i style="width:${st[k]}%;background:${carCol(st[k])}"></i></div><span class="v" style="color:${carCol(st[k])}">${st[k]}</span></div>`).join("")}</div></div>
  <div class="step"><h3>조작</h3><div class="sub" style="margin:0;line-height:1.7">방향키 이동 · <b>E</b> 질주 · <b>S</b> 패스 · <b>W</b> 꾹 눌러 스루패스 (방향+세기, 누르는 중 <b>A</b> = 로빙) · <b>A</b> 띄우기/크로스 · <b>D</b> 꾹 눌러 슛 (초록 구간에서 떼면 정확도↑ · 거리·압박·체력 따라 구간이 바뀜)<br>수비: <b>S</b> 태클 (가까우면 발 태클, 달리며 멀면 슬라이딩) · <b>A</b> 꾹 따라붙기 · 공 없을 때 <b>S</b> 패스 요청 · <b>W</b> 침투 요청 · <b>Q</b>+방향 제치기: 수비가 달려들 때(주황 표시) 빈 쪽으로 치면 뚫림, 버티는 수비 정면은 막힘 · 앞이 비었으면 길게 치고 달리기 · 뒤로 하면 끌고 돌기 · 수비 앞에서 속도를 확 줄이거나 꺾으면 수비가 낚여 달려듦</div></div>
  <label class="ttest"><input type="checkbox" data-test ${CAR_TEST?"checked":""}> 🧪 엔진 테스트 모드 <small>모든 선수 능력치 99 · 기록·성장 반영 안 함</small></label>
  <div class="cta"><button class="cbtn go" data-play>⚽ 친선 경기 시작</button><button class="cbtn" data-redo>✏ 다시 만들기</button><button class="cbtn" data-lobby>↩ 대기실로</button></div>
  </div></div></div></div>`;carAvatar(S.look)}

/* ---------- match ---------- */
function carStart(){const S=CAR.save,ok=CAR_TEAMS.filter(t=>cColDist(t.color,CAR_HOME)>250),op=ok[Math.floor(Math.random()*ok.length)];CAR.op=op;
  const lv=46+Math.min(10,S.games.length*.6);
  const T=CAR_TEST,st99=T?cFlat(99):S.stats;CAR.testRun=T;
  cmNew({seed:(Math.random()*1e9)|0,rec:true,me:{name:S.name,look:S.look,pos:S.pos,var:S.var,stats:st99},teams:[{name:"꾹꾹 FC",color:CAR_HOME,phil:"pulse",lv,flat:T?99:0},{name:op.name,color:op.color,phil:op.phil,lv:lv+(Math.random()-.5)*4,flat:T?99:0}]});
  fx.length=0;for(const k in CK.hold)CK.hold[k]=0;CK.up=CK.down=CK.left=CK.right=CK.spr=false;CK.jx=CK.jy=CK.jm=0;
  if(typeof keys!=="undefined")for(const k in keys)keys[k]=false;
  CAR.match=true;CAR.paused=false;CAR.acc=1/240;carRoot.hidden=true;cancelAnimationFrame(CAR.avRaf);carHud.hidden=false;CAR_TOUCH=document.documentElement.classList.contains("touch");
  if(typeof sfx==="function")sfx("whistle",.7);try{cv.focus()}catch(e){}}
function careerOnEnd(M){try{localStorage.setItem("kk-car-last",JSON.stringify({clock:M.clock,score:M.score,log:M.log,smp:M.smp,ps:M.ps.map(p=>({id:p.id,t:p.t,gk:p.gk,pos:p.pos,var:p.var,bv:p.bv||0,name:p.name,dist:Math.round(p.dist||0),me:p===M.me})),teams:M.teams.map(T=>({name:T.name,color:T.color,phil:T.phil})),pstats:M.pstats||null}))}catch(e){}
  const S=CAR.save,s=M.stats,gf=M.score[0],ga=M.score[1],res=gf>ga?"승":gf<ga?"패":"무";
  const g={r:M.rating,g:s.goal,a:s.ast,s:`${gf}:${ga}`,op:CAR.op.name,res,t:Date.now(),tm:M.teams.map(T=>({name:T.name,color:T.color}))};if(M.pstats&&typeof cstPack==="function"){g.pr=cstPack(M.pstats);const me=M.pstats.find(x=>x.me);if(me){g.g=me.s.goal;g.a=me.s.ast}}
  S.games.push(g);if(S.games.length>60)S.games.shift();for(let i=0;i<S.games.length-15;i++){const o=S.games[i];if(o.pr&&o.pr[0]&&o.pr[0].s&&o.pr[0].s.pass!==undefined)o.pr=o.pr.map(x=>({...x,s:{goal:x.s.goal,ast:x.s.ast,yc:x.s.yc,rc:x.s.rc}}))}
  /* growth: a good game nudges one stat the position uses */
  let grow=null;if(CAR.testRun){S.games.pop()}else if(M.rating>=6.5){const w=Object.assign({},CW[S.pos]);for(const k in CVAR[S.var])w[k]=(w[k]||0)+CVAR[S.var][k];const ks=Object.keys(w).filter(k=>S.stats[k]<95);
    let r=Math.random()*ks.reduce((a,k)=>a+w[k],0);for(const k of ks){r-=w[k];if(r<=0){const up=M.rating>=8?2:1;S.stats[k]=Math.min(95,S.stats[k]+up);grow={k,up};break}}}
  carStore();setTimeout(()=>carResult(M,g,grow),1800)}
function carResult(M,g,grow){CAR.match=false;carHud.hidden=true;carPause.hidden=true;CAR.scr="res";carShow();const s=M.stats,S=CAR.save,acc=s.pass?Math.round(s.passOk/s.pass*100)+"%":"-";
  const rc=g.r>=8?"#0f8a3a":g.r>=7?"#5aa02c":g.r>=6?"#c78a00":"#d33";
  carRoot.innerHTML=`<div class="cw" style="max-width:760px"><div class="cbox" style="text-align:center"><h2 style="font-family:Jua,sans-serif;font-size:34px">${g.res==="승"?"🏆 승리!":g.res==="패"?"😣 패배":"🤝 무승부"}</h2>
  <p class="sub" style="text-align:center">꾹꾹 FC <b style="font-size:26px;color:#2b1f4f">${M.score[0]} : ${M.score[1]}</b> ${carEsc(CAR.op.name)}</p>
  <div>내 평점${M.pstats&&M.pstats.find(x=>x.me&&x.potm)?' <i class="potm">MOTM</i>':""}</div><div class="rate" style="color:${rc}">${g.r.toFixed(1)}</div>
  ${M.pstats?`<div data-st style="text-align:left"><h3 style="margin:14px 0 6px">선수 평점 <small style="font-weight:400;opacity:.7">· 누르면 세부 기록</small></h3>${cstTable(M.pstats,M.teams)}<div data-pdet>${cstDetail(M.pstats.find(x=>x.me)||M.pstats[0])}</div></div>`:`<div class="kv"><div><b>${s.goal}</b><small>골</small></div><div><b>${s.ast}</b><small>도움</small></div><div><b>${s.shot}</b><small>슈팅</small></div><div><b>${acc}</b><small>패스 성공 (${s.passOk}/${s.pass})</small></div></div>`}
  ${M.ev.length?`<div class="hist" style="justify-content:center">${M.ev.map(e=>`<span>${Math.floor(e.t/60)}:${String(Math.floor(e.t%60)).padStart(2,"0")} <i style="display:inline-block;width:11px;height:11px;border-radius:50%;border:2px solid #000;vertical-align:-1px;background:${M.teams[e.team].color}"></i> ${carEsc(e.by)}</span>`).join("")}</div>`:""}
  ${grow?`<div class="grow">📈 좋은 경기였어! <b>${CSTATS.find(x=>x[0]===grow.k)[1]} +${grow.up}</b> (OVR ${cOVR(S.stats,S.pos)})</div>`:(CAR.testRun?`<div class="grow" style="background:#efe9ff">🧪 엔진 테스트 경기 (전원 99) — 기록·성장 반영 안 함</div>`:`<div class="grow" style="background:#fff3e6">평점 6.5 이상이면 능력치가 올라</div>`)}
  <div class="cta" style="justify-content:center"><button class="cbtn go" data-play>⚽ 한 경기 더</button><button class="cbtn sky" data-hub>🏟 커리어 화면</button><button class="cbtn" data-report>📊 경기 리포트</button></div></div></div>`;if(M.pstats&&typeof cstWire==="function"){cstEnsureCSS();const box=carRoot.querySelector("[data-st]");cstWire(box,M.pstats);const mine=box.querySelector(".pr.me");if(mine)mine.classList.add("sel")}}

/* ---------- open/close ---------- */
function carShow(){CAR.on=true;carRoot.hidden=false;document.documentElement.classList.add("car-on");carRoot.scrollTop=0}
function carOpen(){if(typeof uiModalOpen==="function"&&uiModalOpen()&&typeof closeModals==="function")closeModals();CAR.save=carLoad();if(CAR.save&&CAR.save.v===1)carHub();else carCreate()}
function carClose(){CAR.on=false;CAR.match=false;CM=null;carRoot.hidden=true;carHud.hidden=true;carPause.hidden=true;cancelAnimationFrame(CAR.avRaf);document.documentElement.classList.remove("car-on");try{cv.focus()}catch(e){}}
function carSetPause(on){CAR.paused=on;carPause.hidden=!on;for(const k in CK.hold)CK.hold[k]=0;CK.up=CK.down=CK.left=CK.right=CK.spr=false}
carPause.addEventListener("click",e=>{if(e.target.closest("[data-r]"))carSetPause(false);else if(e.target.closest("[data-q]")){carSetPause(false);carClose();carOpen()}});
carHud.querySelector("[data-x]").addEventListener("click",()=>carSetPause(true));

/* ---------- loop hooks ---------- */
{const _u=update;update=function(dt,now){if(!CAR.match)return _u(dt,now);try{_u(dt,now)}catch(e){}if(!CAR.paused&&CM){/* fixed 60 Hz steps. A frame time within a hair of a whole (or half) step is snapped to it, and the accumulator starts a quarter step in:
  otherwise, with the remainder sitting right on the threshold, ordinary frame jitter alternates 0 and 2 steps a frame and the match judders */
  const S=1/60,n=Math.round(dt/(S/2));let d=dt;if(n>=1&&Math.abs(dt-n*S/2)<.0015)d=n*S/2;CAR.acc=Math.min((CAR.acc??S/4)+d,.1);while(CAR.acc>=S-1e-9){cmStep(S);CAR.acc-=S}}}}
{const _r=render;render=function(t,now){if(!CAR.match||!CM)return _r(t,now);ctx.setTransform(RS,0,0,RS,0,0);ctx.save();if(now<shakeUntil)ctx.translate((Math.random()-.5)*10,(Math.random()-.5)*10);cmRender(t);ctx.restore()}}

/* ---------- keys ---------- */
addEventListener("keydown",e=>{if(!CAR.on)return;if(!CAR.match){if(e.code==="Escape"&&CAR.scr!=="create"){e.preventDefault();e.stopImmediatePropagation();carClose()}else if(!(e.target&&e.target.closest&&e.target.closest("#career")))e.stopImmediatePropagation();return}
  e.stopImmediatePropagation();if(e.code==="Escape"||e.code==="KeyP"){e.preventDefault();carSetPause(!CAR.paused);return}
  if(CAR.paused)return;if(e.repeat&&CMAP[e.code]){e.preventDefault();return}if(cmKey(e.code,true))e.preventDefault()},true);
addEventListener("keyup",e=>{if(!CAR.match)return;e.stopImmediatePropagation();if(cmKey(e.code,false))e.preventDefault()},true);
addEventListener("blur",()=>{if(CAR.match&&!CAR.paused)carSetPause(true)});

/* ---------- touch pad ---------- */
{const joy=carHud.querySelector(".joy"),ring=joy.querySelector(".ring"),knob=joy.querySelector(".knob");let jid=null,ox=0,oy=0;
  const set=(x,y)=>{const dx=x-ox,dy=y-oy,l=Math.hypot(dx,dy),R=55,k=Math.min(1,l/R);const nx=l?dx/l:0,ny=l?dy/l:0;knob.style.left=ox-joy.getBoundingClientRect().left+nx*k*R+"px";knob.style.top=oy-joy.getBoundingClientRect().top+ny*k*R+"px";
    if(k<.18){CK.jx=CK.jy=CK.jm=0}else{CK.jx=nx;CK.jy=ny;CK.jm=k}};
  joy.addEventListener("pointerdown",e=>{e.preventDefault();jid=e.pointerId;joy.setPointerCapture(jid);ox=e.clientX;oy=e.clientY;const r=joy.getBoundingClientRect();ring.style.left=knob.style.left=ox-r.left+"px";ring.style.top=knob.style.top=oy-r.top+"px";ring.style.display=knob.style.display="block";set(ox,oy)});
  joy.addEventListener("pointermove",e=>{if(e.pointerId===jid)set(e.clientX,e.clientY)});
  const end=e=>{if(e.pointerId!==jid)return;jid=null;CK.jx=CK.jy=CK.jm=0;ring.style.display=knob.style.display="none"};joy.addEventListener("pointerup",end);joy.addEventListener("pointercancel",end);
  for(const b of carHud.querySelectorAll(".bt")){const k=b.dataset.k;
    b.addEventListener("pointerdown",e=>{e.preventDefault();b.setPointerCapture(e.pointerId);b.classList.add("down");if(CAR.match&&!CAR.paused)cmKey(k,true)});
    const up=e=>{if(!b.classList.contains("down"))return;b.classList.remove("down");if(CAR.match)cmKey(k,false)};b.addEventListener("pointerup",up);b.addEventListener("pointercancel",up)}}

/* ---------- lobby entry ---------- */
{const tools=document.getElementById("tools");if(tools){const b=document.createElement("button");b.className="ib wide";b.id="btnCareer";b.title="풋볼 커리어";b.setAttribute("aria-label","풋볼 커리어");b.textContent="⚽";
  const lb=document.createElement("span");lb.className="lbl";lb.textContent=" 커리어";b.appendChild(lb);b.style.background="#3fd16a";
  b.addEventListener("click",()=>carOpen());tools.insertBefore(b,tools.firstChild)}}
carRoot.addEventListener("change",e=>{const t=e.target;if(t&&t.matches&&t.matches("[data-test]")){CAR_TEST=t.checked;try{localStorage.setItem("kk-car-test",CAR_TEST?"1":"0")}catch(_){}}});
