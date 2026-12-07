"use strict";
// ---------- UI polish layer (PC + mobile) ----------
// Loaded last. Restyles the shell (title screen, top bar, room menu, touch pad) without touching how anything works:
// the room menu is regrouped into two columns on wide screens (games on the left, the picked game + start + people
// on the right), the title screen gets a proper landing look, and the touch buttons become glassy tinted pads.
document.head.append(el("style",{text:`
body{background:
  radial-gradient(1100px 620px at 8% -12%,rgba(98,70,190,.45),transparent 62%),
  radial-gradient(900px 560px at 108% 112%,rgba(150,48,140,.35),transparent 58%),
  radial-gradient(circle at 1px 1px,rgba(255,255,255,.05) 1px,transparent 0) 0 0/22px 22px,
  var(--night)}
.wrap{max-width:none;padding-inline:8px}
canvas#cv{border:3px solid #000;border-radius:18px;box-shadow:0 0 0 1px rgba(255,255,255,.06),0 26px 70px rgba(0,0,0,.55)}

/* top bar: one glassy pill for the tools */
.bar{min-height:44px}
.bar h1{font-size:26px;letter-spacing:1px}
.chip{background:rgba(18,13,34,.6);border:2px solid rgba(0,0,0,.9);backdrop-filter:blur(6px);padding:6px 14px;transition:background .15s}
.chip:hover{background:rgba(48,38,90,.8)}
.status{background:rgba(18,13,34,.5);border-radius:999px;padding:5px 12px}
.tools{background:rgba(18,13,34,.62);border:2px solid #000;border-radius:14px;padding:3px;gap:2px;backdrop-filter:blur(6px);box-shadow:0 4px 0 #000}
.tools .ib{background:transparent;border:0;border-radius:10px;height:34px;transition:background .12s}
.tools .ib:hover{background:rgba(255,255,255,.1);filter:none}
.tools .ib:active{transform:translateY(1px);border:0}
.tools .ib+.ib{position:relative}
.tools .ib+.ib::before{content:"";position:absolute;left:-1px;top:8px;bottom:8px;width:1px;background:rgba(255,255,255,.1)}

/* title / landing */
html:not(.in) .bar{display:none}
.screen#title{background:radial-gradient(ellipse at 50% 25%,rgba(70,48,140,.55),rgba(12,8,26,.88) 70%);backdrop-filter:blur(7px)}
.title-card{max-width:900px;padding:22px 28px 20px;gap:14px;border-radius:26px;background:linear-gradient(180deg,#2d2356,#211a3f);box-shadow:0 10px 0 #000,0 40px 90px rgba(0,0,0,.55)}
.title-card .logo{font-size:clamp(44px,6.2vw,76px);animation:kk-float 3.2s ease-in-out infinite;letter-spacing:2px;text-shadow:5px 5px 0 #000,0 0 40px rgba(255,207,61,.25)}
@keyframes kk-float{50%{transform:translateY(-5px) rotate(-1deg)}}
.tagline{text-align:center;color:var(--dim);font-size:16px;margin-top:-6px}
.tagline b{color:var(--mint);font-weight:400}
.marq{overflow:hidden;mask-image:linear-gradient(90deg,transparent,#000 12%,#000 88%,transparent);-webkit-mask-image:linear-gradient(90deg,transparent,#000 12%,#000 88%,transparent)}
.marq>div{display:flex;gap:18px;width:max-content;animation:kk-marq 38s linear infinite;font-size:26px;padding:2px 0}
.marq span{filter:drop-shadow(0 2px 0 #000)}
@keyframes kk-marq{to{transform:translateX(-50%)}}
.title-card .editor{gap:22px;align-items:flex-start}
.title-card .preview{width:200px;height:188px;border-radius:20px;background:radial-gradient(circle at 50% 70%,#4a3b86,#2a2150 70%);box-shadow:inset 0 -10px 0 rgba(0,0,0,.18)}
.title-card .name-in{font-size:20px;text-align:center;border-radius:12px;padding:8px}
.pk{transition:transform .1s,box-shadow .1s}.pk:hover{transform:translateY(-2px)}
.join .btn.big.primary{position:relative;overflow:hidden;font-size:clamp(20px,2.4vw,26px);padding:16px 18px;border-radius:16px;border-bottom-width:6px;
  background:linear-gradient(#ffe36b,#ffc21a);box-shadow:0 0 0 0 rgba(255,207,61,.5);animation:kk-glow 2.4s ease-in-out infinite;transition:transform .12s}
.join .btn.big.primary:hover{transform:translateY(-2px) scale(1.01)}
.join .btn.big.primary::after{content:"";position:absolute;top:0;bottom:0;width:40%;left:-60%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.55),transparent);animation:kk-shine 3.2s ease-in-out infinite}
@keyframes kk-shine{0%,55%{left:-60%}100%{left:130%}}
@keyframes kk-glow{50%{box-shadow:0 0 28px 2px rgba(255,207,61,.35)}}
.join .row.center .btn.ghost{border:2px solid rgba(255,255,255,.12);border-radius:999px;padding:6px 14px;font-size:14px}
.join .row.center .btn.ghost:hover{background:rgba(255,255,255,.06)}

/* room menu */
.sheet{border-radius:22px}
.sheet>header{background:linear-gradient(180deg,rgba(255,255,255,.04),transparent)}
.mode{transition:transform .1s,box-shadow .12s,background .12s;min-height:92px}
.mode:not(:disabled):hover{transform:translateY(-2px);box-shadow:0 4px 0 #000}
.mode .mi{font-size:28px}
.hero{display:flex;gap:14px;align-items:center;background:linear-gradient(135deg,#4a3c10,#2c2252);border:2px solid #000;border-radius:16px;padding:12px 14px;margin-bottom:10px;box-shadow:0 4px 0 #000}
.hero .hico{font-size:46px;width:72px;height:72px;display:grid;place-items:center;background:rgba(0,0,0,.25);border-radius:16px;flex:none}
.hero b{font-family:var(--f-disp);font-weight:400;font-size:24px;color:var(--accent);display:block}
.hero p{margin:2px 0 4px;color:var(--ink);font-size:14px;line-height:1.35}
.hero small{color:var(--dim);font-size:12px}
@media (min-width:900px){
  #panel .sheet{width:min(1180px,100%)}
  .pcols{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(320px,1fr);gap:18px;align-items:start}
  .pcols.one{grid-template-columns:minmax(0,1fr)}
  .pcol.pl-r{position:sticky;top:0}
  .pcol.pl-l .modes{grid-template-columns:repeat(auto-fill,minmax(160px,1fr))}
}
/* phones: the room menu takes the whole screen */
.touch #panel,.touch #settings{padding:6px}
.touch #panel .sheet,.touch #settings .sheet{width:100%;height:100%;max-height:100%}
@media (max-height:520px){
  .touch .pcols{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:12px;align-items:start}
  .touch .pcols.one{grid-template-columns:minmax(0,1fr)}
  .touch .hero .hico{width:54px;height:54px;font-size:34px}.touch .hero b{font-size:19px}
  .touch .mode{min-height:0}
  .touch .title-card{max-width:none;border-radius:18px}
  .touch .title-card{padding:8px 14px 10px;gap:6px}
  .touch .title-card .logo{font-size:26px;animation:none;text-shadow:3px 3px 0 #000}
  .touch .title-card .editor{gap:12px}
  .touch .join{gap:4px}.touch .join .row.center .btn.ghost{padding:3px 12px;font-size:12px}
  .touch .tagline,.touch .marq{display:none}
  .touch .title-card .preview{width:112px;height:105px}
  .touch .join .btn.big.primary{font-size:18px;padding:8px;border-bottom-width:4px}
  .touch.in .bar .ib,.touch.in .chip{background:rgba(18,13,34,.62);border:2px solid #000;border-radius:12px}
  .touch.in .tools{background:none;border:0;box-shadow:none;padding:0;gap:6px}
  .touch.in .tools .ib+.ib::before{display:none}
}

/* touch pad: glassy tinted pads */
.tpad button{background:radial-gradient(circle at 35% 28%,rgba(255,255,255,.42),rgba(255,255,255,.1) 62%);border:3px solid rgba(255,255,255,.6);
  box-shadow:0 5px 0 rgba(0,0,0,.35),inset 0 -6px 12px rgba(0,0,0,.15);backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px);letter-spacing:.5px;transition:transform .06s}
.tpad .jp{background:radial-gradient(circle at 35% 28%,rgba(255,238,150,.7),rgba(255,190,40,.28) 64%);border-color:rgba(255,226,120,.85)}
.tpad .gb,.tpad .sv{background:radial-gradient(circle at 35% 28%,rgba(255,190,210,.65),rgba(255,80,130,.25) 64%);border-color:rgba(255,170,200,.8)}
.tpad .ch{background:radial-gradient(circle at 35% 28%,rgba(200,230,255,.55),rgba(90,160,255,.2) 64%);border-color:rgba(170,210,255,.7)}
.tpad .lt,.tpad .rt{background:radial-gradient(circle at 35% 28%,rgba(255,255,255,.4),rgba(160,140,255,.16) 64%)}
.tpad button.down{transform:scale(.9);filter:brightness(1.35);box-shadow:0 2px 0 rgba(0,0,0,.35)}

/* portrait phone prompt */
.rotate{background:radial-gradient(ellipse at 50% 40%,#3a2a78,var(--night) 70%)}
.rotate small{color:var(--dim);font-size:15px}
`}));

// title: a tagline and a strip of every game drifting past
(function(){const _bt=buildTitle;buildTitle=function(){_bt();const card=document.querySelector("#title .title-card"),logo=card&&card.querySelector(".logo");if(!logo||card.querySelector(".tagline"))return;
  const ms=MODE_ORDER.filter(m=>MODES[m]&&!["party","sqs"].includes(m));
  const tag=el("div",{class:"tagline"});tag.append("친구랑 같이 하는 미니게임 ",el("b",{text:ms.length+"종"})," · 혼자면 봇이랑!");
  const icons=ms.map(m=>MODES[m].icon),strip=el("div");for(const i of icons.concat(icons))strip.append(el("span",{text:i,title:""}));
  logo.after(tag,el("div",{class:"marq","aria-hidden":"true"},strip))};
  if(!entered)buildTitle()})();
{const r=document.querySelector(".rotate");if(r&&!r.querySelector("small"))r.append(el("small",{text:"폰을 가로로 돌리면 바로 시작해"}))}

// room menu: two columns on wide screens (games ← | → picked game, start, teams, bots, people, room)
const _rpUX=renderPanel;
renderPanel=function(){_rpUX();const body=$("panelBody");if($("panel").hidden||body.querySelector(".pcols"))return;
  const L=el("div",{class:"pcol pl-l"}),R=el("div",{class:"pcol pl-r"});let room=null;
  for(const k of [...body.children]){if(k.matches(".gtabs,h4.mgh,.modes")||k.querySelector(":scope>.gtabs,:scope>.modes"))L.append(k);else if(k.matches(".roomsec"))room=k;else R.append(k)}
  if(G.ph==="free"&&MODES[G.sel]){const d=MODES[G.sel];R.prepend(el("div",{class:"hero"},el("div",{class:"hico",text:d.icon}),
    el("div",{},el("b",{text:d.name}),el("p",{text:d.desc}),el("small",{text:d.min>1?`👥 ${d.min}명부터`:"👤 혼자서도 OK"}))))}
  if(room)R.append(room);
  body.append(el("div",{class:"pcols"+(L.children.length?"":" one")},L,R))};

// the game canvas grows to fill the space (16:9, as big as fits) instead of stopping at its native 1280×720
(function(){const st=document.querySelector(".stage");if(!st||!cv)return;
  const fit=()=>{const r=st.getBoundingClientRect();if(!r.width||!r.height)return;const w=Math.floor(Math.min(r.width,r.height*16/9));cv.style.width=w+"px";cv.style.height=Math.floor(w*9/16)+"px"};
  if(typeof ResizeObserver==="function")new ResizeObserver(fit).observe(st);addEventListener("resize",fit);fit()})();
