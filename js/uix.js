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
canvas#cv{border:3px solid var(--line);border-radius:18px;box-shadow:0 0 0 1px rgba(255,255,255,.06),0 26px 70px rgba(0,0,0,.55)}

/* top bar: one glassy pill for the tools */
.bar{min-height:44px}
.bar h1{font-size:26px;letter-spacing:1px}
.chip{background:rgba(18,13,34,.6);border:2px solid rgba(0,0,0,.9);backdrop-filter:blur(6px);padding:6px 14px;transition:background .15s}
.chip:hover{background:rgba(48,38,90,.8)}
.status{background:rgba(18,13,34,.5);border-radius:999px;padding:5px 12px}
.tools{background:rgba(18,13,34,.62);border:2px solid var(--line);border-radius:14px;padding:3px;gap:2px;backdrop-filter:blur(6px);box-shadow:0 4px 0 var(--line)}
.tools .ib{background:transparent;border:0;border-radius:10px;height:34px;transition:background .12s}
.tools .ib:hover{background:rgba(255,255,255,.1);filter:none}
.tools .ib:active{transform:translateY(1px);border:0}
.tools .ib+.ib{position:relative}
.tools .ib+.ib::before{content:"";position:absolute;left:-1px;top:8px;bottom:8px;width:1px;background:rgba(255,255,255,.1)}

/* title / landing */
html:not(.in) .bar{display:none}
.screen#title{background:radial-gradient(ellipse at 50% 25%,rgba(70,48,140,.55),rgba(12,8,26,.88) 70%);backdrop-filter:blur(7px)}
.title-card{max-width:900px;padding:22px 28px 20px;gap:14px;border-radius:26px;background:linear-gradient(180deg,#2d2356,#211a3f);box-shadow:0 10px 0 var(--line),0 40px 90px rgba(0,0,0,.55)}
.title-card .logo{font-size:clamp(44px,6.2vw,76px);animation:kk-float 3.2s ease-in-out infinite;letter-spacing:2px;text-shadow:5px 5px 0 var(--line),0 0 40px rgba(255,207,61,.25)}
@keyframes kk-float{50%{transform:translateY(-5px) rotate(-1deg)}}
.tagline{text-align:center;color:var(--dim);font-size:16px;margin-top:-6px}
.tagline b{color:var(--mint);font-weight:400}
.marq{overflow:hidden;mask-image:linear-gradient(90deg,transparent,var(--line) 12%,var(--line) 88%,transparent);-webkit-mask-image:linear-gradient(90deg,transparent,var(--line) 12%,var(--line) 88%,transparent)}
.marq>div{display:flex;gap:18px;width:max-content;animation:kk-marq 38s linear infinite;font-size:26px;padding:2px 0}
.marq span{filter:drop-shadow(0 2px 0 var(--line))}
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
.mode:not(:disabled):hover{transform:translateY(-2px);box-shadow:0 4px 0 var(--line)}
.mode .mi{font-size:28px}
.hero{display:flex;gap:14px;align-items:center;background:linear-gradient(135deg,#4a3c10,#2c2252);border:2px solid var(--line);border-radius:16px;padding:12px 14px;margin-bottom:10px;box-shadow:0 4px 0 var(--line)}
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
  .touch .title-card .logo{font-size:26px;animation:none;text-shadow:3px 3px 0 var(--line)}
  .touch .title-card .editor{gap:12px}
  .touch .join{gap:4px}.touch .join .row.center .btn.ghost{padding:3px 12px;font-size:12px}
  .touch .tagline,.touch .marq{display:none}
  .touch .title-card .preview{width:112px;height:105px}
  .touch .join .btn.big.primary{font-size:18px;padding:8px;border-bottom-width:4px}
  .touch.in .bar .ib,.touch.in .chip{background:rgba(18,13,34,.62);border:2px solid var(--line);border-radius:12px}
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
  const tag=el("div",{class:"tagline"});tag.append("미니게임 ",el("b",{text:ms.length+"종"})," · 봇 대전 가능");
  const icons=ms.map(m=>MODES[m].icon),strip=el("div");for(const i of icons.concat(icons))strip.append(el("span",{text:i,title:""}));
  logo.after(tag,el("div",{class:"marq","aria-hidden":"true"},strip))};
  if(!entered)buildTitle()})();
{const r=document.querySelector(".rotate");if(r&&!r.querySelector("small"))r.append(el("small",{text:"가로 화면에서 시작"}))}

// room menu: three tabs so opening it shows one job at a time.
//  🎮 게임  — pick a game (left) · the picked game + start (right) + a one-line "who's playing" strip
//  👥 사람  — teams, bots, player list
//  🏠 방    — invite link, new room, other room, leave (also opened by the room chip in the top bar)
let pTab="game",pTabNext=null;
function pSetTab(t){pTab=t;const pn=$("panel");if(!pn)return;pn.dataset.tab=t;for(const b of pn.querySelectorAll(".ptabs button"))b.setAttribute("aria-selected",String(b.dataset.t===t));
  const sb=pn.querySelector(".sheet-body");if(sb)sb.scrollTop=0}
function pOpen(t){pTabNext=t;if($("panel").hidden)uiTogglePanel();else pSetTab(t)}
const _rpUX=renderPanel;
renderPanel=function(){_rpUX();const body=$("panelBody");if($("panel").hidden||body.querySelector(".pcols"))return;
  const L=el("div",{class:"pcol pl-l"}),R=el("div",{class:"pcol pl-r"}),P=el("div",{class:"ppeople"});let room=null,bots=null,teams=null,people=null;
  for(const k of [...body.children]){
    if(k.matches(".gtabs,h4.mgh,.modes")||k.querySelector(":scope>.gtabs,:scope>.modes"))L.append(k);
    else if(k.matches(".roomsec"))room=k;
    else if(k.matches(".botsec"))bots=k;
    else if(k.matches(".psec")&&k.querySelector(".team"))teams=k;
    else if(k.matches(".psec")&&k.querySelector(".pl"))people=k;
    else R.append(k)}
  if(G.ph==="free"&&MODES[G.sel]){const d=MODES[G.sel];R.prepend(el("div",{class:"hero"},el("div",{class:"hico",text:d.icon}),
    el("div",{},el("b",{text:d.name}),el("p",{text:d.desc}),el("small",{text:d.min>1?`👥 ${d.min}명부터`:"👤 혼자서도 OK"}))))}
  // who's playing, in one line, with the two things people actually do here: add a bot / go sort teams
  const ps=allPeers(),nb=ps.filter(p=>typeof isBot==="function"&&isBot(p)).length,addB=bots&&[...bots.querySelectorAll("button")].find(b=>/봇 추가/.test(b.textContent));
  const faces=el("div",{class:"crew-f"});for(const p of ps.slice(0,8))faces.append(el("i",{style:`background:${peerColor(p)}`,title:peerName(p)}));
  if(ps.length>8)faces.append(el("em",{text:"+"+(ps.length-8)}));
  R.append(el("div",{class:"crew"},faces,el("span",{class:"crew-t",text:`${ps.length}명`+(nb?` · 봇 ${nb}`:"")}),
    addB&&!addB.disabled?el("button",{class:"btn crew-b",onclick:()=>addB.click()},"＋ 봇"):null,
    el("button",{class:"btn crew-b",onclick:()=>pSetTab("people")},teams?"팀 나누기 ›":"사람 ›")));
  for(const k of [teams,bots,people])if(k)P.append(k);
  // room tab: the room code up top, then four big obvious buttons
  const RM=el("div",{class:"proom"});
  if(room){const btns=[...room.querySelectorAll(".row>button")],codeRow=room.querySelector(".row[hidden]")||room.querySelectorAll(".row")[1];
    const [bNew,bOther,bLeave]=btns;
    const C=roomCfg(),mine=C.owner&&C.owner===myPeer&&ROOM!=="main",hn=humans();
    RM.append(el("div",{class:"rcard"},el("small",{text:"지금 있는 방"}),el("b",{text:(C.lock?"🔒 ":"")+roomTitle()}),
      el("div",{class:"rmeta"},el("span",{text:`#${ROOM}`}),el("span",{text:`👥 ${hn}/${C.max||24}명`}),el("span",{text:C.lock?"🔒 비밀번호 방":"🔓 누구나"}),mine?el("span",{class:"rown",text:"👑 내가 방장"}):null),
      el("button",{class:"btn big primary",onclick:()=>{copyLink();const t=RM.querySelector(".rcard .btn");t.textContent="✅ 링크 복사됨";setTimeout(()=>{t.textContent="🔗 초대 링크 복사"},1800)}},"🔗 초대 링크 복사")));
    // the owner can rename the room, change the head count (not below who's here) and set / clear the password
    if(mine){let mx=C.max||24;const nm=el("input",{class:"code-in",value:C.name||"",maxlength:16,placeholder:"방 이름","aria-label":"방 이름"}),cnt=el("b",{class:"rf-n",text:mx+"명"}),
        st=d=>{mx=Math.max(Math.max(2,hn),Math.min(24,mx+d));cnt.textContent=mx+"명"},pw=el("input",{class:"code-in",type:"password",maxlength:32,placeholder:C.lock?"새 비밀번호 (그대로 두려면 비워)":"비밀번호 (비우면 누구나)","aria-label":"비밀번호"}),
        open=el("label",{class:"rf-chk"},el("input",{type:"checkbox"}),el("span",{text:"비밀번호 풀기"}));
      for(const i of [nm,pw])i.addEventListener("keydown",e=>e.stopPropagation());
      const save=el("button",{class:"btn",onclick:()=>{const c={name:nm.value.trim(),max:mx};if(open.querySelector("input").checked)c.pw="";else if(pw.value.trim())c.pw=pw.value.trim();if(window.kkSendCfg)window.kkSendCfg(c);save.textContent="✅ 저장됨";setTimeout(()=>{save.textContent="저장"},1500)}},"저장");
      RM.append(el("div",{class:"rform rset"},el("h4",{text:"⚙ 방 설정"}),el("label",{class:"rf-l"},el("span",{text:"방 이름"}),nm),
        el("div",{class:"rf-l"},el("span",{text:"인원"}),el("div",{class:"rf-step"},el("button",{class:"btn sm",onclick:()=>st(-1)},"−"),cnt,el("button",{class:"btn sm",onclick:()=>st(1)},"＋"))),
        el("label",{class:"rf-l"},el("span",{text:"🔒 비밀번호"}),pw),C.lock?open:null,save))}
    else if(ROOM!=="main")RM.append(el("p",{class:"muted",style:"text-align:center",text:"방 설정: 방장 전용"}));
    const grid=el("div",{class:"rgrid"});
    if(bNew){/* a fresh button: the old one's click made a random room straight away */const f=roomForm(c=>gotoRoom(c),{compact:true});f.hidden=true;f.classList.add("rnewf");
      const nb=el("button",{class:"btn big rnew",onclick:()=>{f.hidden=!f.hidden;if(!f.hidden)f.querySelector("input").focus()}});nb.innerHTML="<span>＋</span>새 방 만들기";bNew.remove();grid.append(nb);RM.__nf=f}
    if(bOther){bOther.className="btn big rother";bOther.innerHTML="<span>#</span>코드로 다른 방";grid.append(bOther)}
    if(bLeave){bLeave.className="btn big danger rleave";bLeave.innerHTML="<span>🚪</span>방 나가기";grid.append(bLeave)}
    RM.append(grid);if(RM.__nf)RM.append(RM.__nf);if(codeRow){codeRow.classList.add("rcode");RM.append(codeRow)}
    room.hidden=true;RM.append(room)} /* the emptied section stays in the body so bots.js doesn't add it again */
  body.append(el("div",{class:"pcols"+(L.children.length?"":" one")},L,R),P,RM);
  // header tabs (built once, counts refreshed every render)
  const hd=$("panel").querySelector(".sheet>header");let nav=hd.querySelector(".ptabs");
  if(!nav){nav=el("nav",{class:"ptabs",role:"tablist"});for(const [t,l] of [["game","🎮 게임"],["people","👥 사람"],["room","🏠 방"]])nav.append(el("button",{role:"tab","data-t":t,onclick:()=>pSetTab(t)},el("span",{text:l}),el("em")));
    hd.querySelector("h2").after(nav)}
  nav.querySelector('[data-t="people"] em').textContent=ps.length;
  pSetTab(pTab)};
// opening the menu always starts on 게임 (or on 방 when opened from the room chip)
new MutationObserver(()=>{if(!$("panel").hidden){pTab=pTabNext||"game";pTabNext=null;pSetTab(pTab)}}).observe($("panel"),{attributes:true,attributeFilter:["hidden"]});
// the room chip in the top bar opens the 방 tab (invite link is the first thing there)
{const rc=$("roomChip");if(rc){rc.removeEventListener("click",copyLink);rc.addEventListener("click",()=>pOpen("room"));rc.title="방: 초대 링크 · 방 바꾸기 · 나가기";
  const t=[...rc.childNodes].find(n=>/🔗/.test(n.textContent));if(t)t.replaceWith(document.createTextNode("🏠 "));rc.append(el("span",{class:"rc-x",text:"▾"}))}}

// the game canvas grows to fill the space (16:9, as big as fits) instead of stopping at its native 1280×720
(function(){const st=document.querySelector(".stage");if(!st||!cv)return;
  const fit=()=>{const r=st.getBoundingClientRect();if(!r.width||!r.height)return;const w=Math.floor(Math.min(r.width,r.height*16/9));cv.style.width=w+"px";cv.style.height=Math.floor(w*9/16)+"px"};
  if(typeof ResizeObserver==="function")new ResizeObserver(fit).observe(st);addEventListener("resize",fit);fit()})();

// ---------- v2: candy look (casual / io-game style) ----------
// Light paper cards with thick ink outlines, chunky 3D buttons that press down, one colour per job:
// green = go, sky = random/secondary, yellow = what's picked, grape = headers & tabs, pink = close.
document.head.append(el("style",{text:`
:root{--go:#3fd16a;--go-d:#22a64a;--sky:#4fb3ff;--sky-d:#2b86d6;--grape:#8b6bff;--grape-d:#6a4cf0;--pinkc:#ff6fa8;--sun:#ffd23f;--paper:#fffaf2;--paper-2:#f2ecff;--ink-l:#2b1f4f;--dim-l:#7a6c9e}
body{background:
  radial-gradient(circle at 2px 2px,rgba(255,255,255,.09) 2px,transparent 0) 0 0/28px 28px,
  radial-gradient(1000px 600px at 10% -10%,#7c63ff,transparent 60%),
  radial-gradient(900px 600px at 110% 110%,#d867c9,transparent 60%),
  linear-gradient(160deg,#4b38c9,#3a2a9e)}
/* light surfaces: re-point the theme variables so everything inside reads dark-on-paper */
.sheet,.title-card,#results .card{--ink:var(--ink-l);--dim:var(--dim-l);--night-2:var(--paper);--night-3:#fff;color:var(--ink);color-scheme:light;
  background:var(--paper);border:4px solid var(--line);box-shadow:0 8px 0 var(--line),0 30px 70px rgba(20,8,60,.45)}
.title-card{background:var(--paper)}
.sheet{border-radius:26px;overflow:hidden}
.sheet>header{background:linear-gradient(180deg,var(--grape),var(--grape-d));border-bottom:4px solid var(--line);padding:12px 16px 12px 20px}
.sheet>header h2,.sheet h2{color:#fff;font-size:26px;text-shadow:-2px -2px 0 var(--line),2px -2px 0 var(--line),-2px 2px 0 var(--line),2px 2px 0 var(--line),0 4px 0 var(--line)}
.sheet .tabs{background:var(--paper-2);border-bottom:3px solid var(--line);padding:10px 16px 0}
.sheet .tabs button{background:#fff;font-family:var(--f-disp);font-size:16px;padding:8px 16px;border:3px solid var(--line);border-bottom:0;border-radius:14px 14px 0 0}
.sheet .tabs button[aria-selected="true"]{background:var(--sun);color:var(--ink)}
.x{width:44px;height:44px;border-radius:50%;background:var(--pinkc);color:#fff;border:3px solid var(--line);box-shadow:0 4px 0 var(--line);font-size:20px;font-weight:900;display:grid;place-items:center;padding:0;text-shadow:0 2px 0 var(--line);transition:transform .08s}
.x:hover{filter:brightness(1.08);transform:rotate(90deg)}.x:active{transform:translateY(3px);box-shadow:0 1px 0 var(--line)}

/* chunky candy buttons */
.btn{min-height:44px;padding:8px 16px;font-size:17px;border:3px solid var(--line);border-radius:14px;color:var(--ink);background:#fff;
  box-shadow:0 4px 0 var(--line),inset 0 -4px 0 rgba(0,0,0,.1),inset 0 3px 0 rgba(255,255,255,.6);transition:transform .08s,box-shadow .08s,filter .12s;position:relative;top:0}
.btn:hover:not(:disabled){filter:brightness(1.05);transform:translateY(-1px)}
.btn:active:not(:disabled){transform:translateY(3px);box-shadow:0 1px 0 var(--line),inset 0 -2px 0 rgba(0,0,0,.1)}
.btn:disabled{filter:grayscale(.6) opacity(.6)}
.btn.primary,.join .btn.big.primary{background:linear-gradient(180deg,#6fe68c,var(--go) 55%,var(--go-d));color:#fff;
  text-shadow:-1.5px -1.5px 0 var(--line),1.5px -1.5px 0 var(--line),-1.5px 1.5px 0 var(--line),1.5px 1.5px 0 var(--line),0 3px 0 var(--line);animation:none}
.btn.big{min-height:58px;font-size:22px;border-radius:18px;box-shadow:0 6px 0 var(--line),inset 0 -6px 0 rgba(0,0,0,.12),inset 0 4px 0 rgba(255,255,255,.45)}
.btn.big:active:not(:disabled){transform:translateY(5px);box-shadow:0 1px 0 var(--line)}
.pl-r>.btn.big:not(.primary){background:linear-gradient(180deg,#86ccff,var(--sky) 55%,var(--sky-d));color:#fff;text-shadow:-1.5px -1.5px 0 var(--line),1.5px -1.5px 0 var(--line),-1.5px 1.5px 0 var(--line),1.5px 1.5px 0 var(--line),0 3px 0 var(--line)}
.pl-r>.btn.big{width:100%;margin:0 0 10px}
.btn.danger{background:linear-gradient(180deg,#ff8a97,#ff5a6e);color:#fff;text-shadow:0 2px 0 var(--line)}
.btn.on{background:var(--sun);color:var(--ink)}
.btn.ghost{background:transparent;box-shadow:none;border-color:transparent;color:var(--dim)}
.sheet .btn:not(.big){min-height:40px;padding:6px 14px;font-size:15px}
.join .btn.big.primary{font-size:clamp(22px,2.6vw,30px);min-height:70px;border-radius:22px;border:4px solid var(--line);box-shadow:0 7px 0 var(--line),inset 0 -7px 0 rgba(0,0,0,.14),inset 0 5px 0 rgba(255,255,255,.45)}
.join .btn.big.primary:active{transform:translateY(6px);box-shadow:0 1px 0 var(--line)}
.join .row.center .btn.ghost{background:#fff;color:var(--ink);border:3px solid var(--line);box-shadow:0 3px 0 var(--line);min-height:38px;font-size:15px;padding:4px 16px}
.join .row.center .btn.ghost:hover{background:var(--paper-2)}

/* inputs */
.sheet .name-in,.sheet .code-in,.title-card .name-in,.title-card .code-in,.sheet .key{background:#fff;color:var(--ink);border:3px solid var(--line);border-radius:14px;box-shadow:inset 0 3px 0 rgba(0,0,0,.08)}
.sheet .key.wait{background:var(--sun)}
.sheet .bind{background:var(--paper-2)}

/* title */
.screen#title{background:radial-gradient(ellipse at 50% 30%,rgba(140,110,255,.35),rgba(30,16,80,.55) 70%);backdrop-filter:blur(5px)}
.title-card{border-radius:32px;box-shadow:0 10px 0 var(--line),0 40px 90px rgba(20,8,60,.5)}
.title-card .logo{color:var(--sun);text-shadow:-3px -3px 0 var(--line),3px -3px 0 var(--line),-3px 3px 0 var(--line),3px 3px 0 var(--line),0 8px 0 var(--line);-webkit-text-stroke:0}
.tagline{color:var(--dim)}.tagline b{color:var(--grape-d)}
.marq span{filter:none}
.title-card .preview{background:radial-gradient(circle at 50% 65%,#fff,#e6dcff 72%);border:4px solid var(--line);box-shadow:inset 0 -10px 0 rgba(100,70,200,.12),0 5px 0 var(--line)}
.ctabs{gap:6px}
.ctabs button{min-height:40px;font-size:15px;padding:6px 14px;border:3px solid var(--line);background:#fff;color:var(--ink);box-shadow:0 3px 0 var(--line);transition:transform .08s}
.ctabs button:hover{transform:translateY(-1px)}
.ctabs button[aria-pressed="true"]{background:var(--grape);color:#fff;text-shadow:0 2px 0 var(--line)}
.picks.big{max-height:200px;padding:4px}
.pk{width:58px;height:58px;border:3px solid var(--line);border-radius:16px;background:#fff;box-shadow:0 3px 0 var(--line)}
.pk[aria-pressed="true"]{background:var(--sun);border-color:var(--line);box-shadow:0 0 0 3px var(--grape),0 3px 0 var(--line);animation:kk-pop .25s}
@keyframes kk-pop{40%{transform:scale(1.12)}}
.swatch{width:36px;height:36px;border-width:3px;box-shadow:0 3px 0 var(--line)}
.swatch[aria-pressed="true"]{box-shadow:0 0 0 3px #fff,0 0 0 6px var(--grape);transform:scale(1.08)}

/* room menu */
.gtabs{gap:7px;margin-bottom:12px}
.gtabs button{min-height:42px;font-family:var(--f-disp);font-size:15px;padding:6px 14px;border:3px solid var(--line);background:#fff;color:var(--ink);box-shadow:0 3px 0 var(--line);transition:transform .08s}
.gtabs button:hover{transform:translateY(-1px)}
.gtabs button[aria-pressed="true"]{background:var(--grape);color:#fff;text-shadow:0 2px 0 var(--line)}
.gtabs button .n{opacity:.75;font-family:var(--f-body);font-size:12px;background:rgba(0,0,0,.1);border-radius:999px;padding:0 6px}
.mode{position:relative;background:#fff;border:3px solid var(--line);border-radius:18px;box-shadow:0 4px 0 var(--line);padding:10px 12px;gap:3px;justify-items:start}
.mode .mi{font-size:34px;line-height:1.1;margin-bottom:2px}
.mode b{font-family:var(--f-disp);font-weight:400;font-size:19px}
.mode small{font-size:13px}
.mode:not(:disabled):hover{transform:translateY(-3px);box-shadow:0 7px 0 var(--line)}
.mode.on{background:var(--sun);border-color:var(--line);box-shadow:0 4px 0 var(--line),0 0 0 4px var(--grape)}
.mode.on::after{content:"✓";position:absolute;top:-10px;right:-10px;width:28px;height:28px;border-radius:50%;background:var(--go);color:#fff;border:3px solid var(--line);display:grid;place-items:center;font-weight:900;font-size:15px;text-shadow:0 1px 0 var(--line)}
.mode small{color:var(--dim)}
.mode.on small{color:#6b5418}
.mode em{color:#e0365a}
.hero{background:linear-gradient(135deg,#fff3c4,#ffe7f2);border:3px solid var(--line);border-radius:20px;box-shadow:0 5px 0 var(--line);padding:12px 14px}
.hero .hico{background:#fff;border:3px solid var(--line);border-radius:18px;box-shadow:0 3px 0 var(--line)}
.hero b{color:var(--ink);font-size:26px}
.hero p{color:var(--ink)}
.adv{background:#fff;border:3px solid var(--line);border-radius:14px;box-shadow:0 3px 0 var(--line);min-height:44px}
.adv.open{border-color:var(--line);background:var(--paper-2)}
.mapb{background:#fff;border:3px solid var(--line);border-radius:14px}
.mapb.on{background:var(--sun);border-color:var(--line);box-shadow:0 0 0 3px var(--grape)}
.psec h3{font-size:20px}
.seg{border:3px solid var(--line);border-radius:14px;box-shadow:0 3px 0 var(--line)}
.seg button{min-height:40px;padding:6px 16px;background:#fff;font-family:var(--f-disp);border-right:3px solid var(--line)}
.seg button.on{background:var(--grape);color:#fff;text-shadow:0 2px 0 var(--line)}
.team{border:3px solid var(--line);border-radius:16px;box-shadow:0 3px 0 var(--line)}
.team.t0{background:#ffe1e6}.team.t1{background:#ddefff}
.team .pl,.team>div{background:rgba(255,255,255,.75)!important;color:var(--ink)}
.pl{border-bottom:2px dashed rgba(43,31,79,.12);padding:6px 2px}
.sheet .ib{background:#fff;border:3px solid var(--line);box-shadow:0 3px 0 var(--line);color:var(--ink)}
.sheet .ib.danger{background:#ffd9df}
.sheet .pill{background:var(--paper-2);color:var(--dim);border-width:2px}
.sheet .warn{background:#ffd9df;color:#8a1630}
.sheet input[type=range]{accent-color:var(--grape)}
.sheet .tp{background:var(--paper-2)}

/* key map inside the light sheet */
.coach .kk{background:linear-gradient(#efe9ff 80%,#d6ccf2 80%);color:var(--dim-l)}
.coach .kk[data-a]:not([data-a=""]){background:linear-gradient(#fff 80%,#ddd5f0 80%);color:var(--ink-l)}
.coach .kb-mouse{background:#efe9ff}
.sheet .kk{background:linear-gradient(#efe9ff 80%,#d6ccf2 80%);color:var(--dim-l)}
.sheet .kk[data-a]:not([data-a=""]){background:linear-gradient(#fff 80%,#ddd5f0 80%);color:var(--ink-l)}
.sheet .kb-mouse{background:#efe9ff}
/* results */
#results .card h2{color:var(--grape-d);text-shadow:none}
#results .card li{background:#fff;border:3px solid var(--line);box-shadow:0 3px 0 var(--line);border-radius:14px}
#results .card li.first{background:var(--sun)}

/* top bar: separate round candy buttons, the game picker is a labelled pill */
.bar h1{color:var(--sun);text-shadow:-2px -2px 0 var(--line),2px -2px 0 var(--line),-2px 2px 0 var(--line),2px 2px 0 var(--line),0 4px 0 var(--line)}
.chip,.status{background:#fff;color:var(--ink);border:3px solid var(--line);box-shadow:0 3px 0 var(--line);border-radius:999px;backdrop-filter:none}
.chip:hover{background:var(--paper-2)}
.bar .chip,.bar .chip *,.bar .status,.bar .status *,.tools .ib{color:var(--ink-l)}
.tools{background:none;border:0;box-shadow:none;padding:0;gap:8px;backdrop-filter:none}
.tools .ib,.touch.in .bar .tools .ib{width:46px;min-width:46px;height:46px;padding:0;border-radius:50%;border:3px solid var(--line);box-shadow:0 4px 0 var(--line),inset 0 -4px 0 rgba(0,0,0,.12),inset 0 3px 0 rgba(255,255,255,.5);font-size:20px;background:#fff}
.tools .ib+.ib::before{display:none}
.tools .ib:hover{filter:brightness(1.07);transform:translateY(-1px);background:#fff}
.tools .ib:active{transform:translateY(3px);box-shadow:0 1px 0 var(--line);border:3px solid var(--line)}
.tools .ib kbd,.tools .ib .kc{display:none}
#btnMute{background:#ffe48a}#btnFull{background:#c8f0d2}#btnHelp{background:#ffd0e0}#btnSettings{background:#ddd3ff}
.tools #btnPanel,.touch.in .bar .tools #btnPanel{width:auto;border-radius:999px;padding:0 18px 0 14px;gap:6px;background:linear-gradient(180deg,#ffe86e,var(--sun) 55%,#f5b70a);font-family:var(--f-disp);font-size:18px;color:var(--ink)}
#btnPanel .bl{font-size:17px;white-space:nowrap}
.touch #btnPanel .bl{display:none}
.touch.in .bar .tools #btnPanel{width:46px;padding:0;border-radius:50%}
#btnMute:hover,#btnFull:hover,#btnHelp:hover,#btnSettings:hover{filter:brightness(1.04)}
canvas#cv{border:4px solid var(--line);border-radius:22px;box-shadow:0 8px 0 var(--line),0 30px 70px rgba(20,8,60,.45)}
.toast{background:#fff;color:var(--ink-l);border:3px solid var(--line);box-shadow:0 3px 0 var(--line)}
.coach{background:var(--paper);color:var(--ink-l);border:4px solid var(--line);--ink:var(--ink-l);--dim:var(--dim-l)}
.coach.ok{background:#d6f7df}
.coach-h b{color:var(--grape-d);text-shadow:none}

/* phones */
.touch .sheet{border-radius:20px}
.touch .sheet>header{padding:6px 10px 6px 16px}
.touch .sheet>header h2{font-size:21px}
.touch .x{width:38px;height:38px}
@media (max-height:520px){
  .touch .btn.big{min-height:48px;font-size:19px}
  .touch .pl-r>.btn.big{margin-bottom:8px}
  .touch .gtabs button{min-height:36px;font-size:14px;padding:4px 11px}
  .touch .mode{padding:8px 10px}.touch .mode .mi{font-size:28px}
  .touch .title-card{border-width:3px}
  .touch .title-card .logo{text-shadow:-2px -2px 0 var(--line),2px -2px 0 var(--line),-2px 2px 0 var(--line),2px 2px 0 var(--line),0 4px 0 var(--line)}
  .touch .join .btn.big.primary{min-height:52px;font-size:20px;padding:6px;border-width:3px;box-shadow:0 5px 0 var(--line),inset 0 -5px 0 rgba(0,0,0,.14)}
  .touch .pk{width:50px;height:50px;border-radius:14px}
  .touch .ctabs button{min-height:34px;font-size:13px;padding:3px 10px}
  .touch.in .bar .ib,.touch.in .chip{border:3px solid var(--line);border-radius:999px}
  .touch.in .bar .chip{background:#fff}
  .touch.in .tools{gap:6px}
  .touch.in .bar .tools .ib{width:40px;min-width:40px;height:40px;font-size:18px}
}
/* touch pad: solid candy discs, still see-through enough to watch the game */
.tpad button{border:3px solid rgba(0,0,0,.85);box-shadow:0 5px 0 rgba(0,0,0,.7),inset 0 -6px 0 rgba(0,0,0,.15),inset 0 4px 0 rgba(255,255,255,.45);backdrop-filter:none;-webkit-backdrop-filter:none;
  color:#fff;text-shadow:-1.5px -1.5px 0 var(--line),1.5px -1.5px 0 var(--line),-1.5px 1.5px 0 var(--line),1.5px 1.5px 0 var(--line),0 2px 0 var(--line)}
.tpad .jp{background:radial-gradient(circle at 40% 30%,rgba(255,236,140,.92),rgba(255,196,30,.82) 70%);border-color:var(--line)}
.tpad .gb,.tpad .sv{background:radial-gradient(circle at 40% 30%,rgba(255,170,205,.9),rgba(255,92,150,.8) 70%);border-color:var(--line)}
.tpad .ch{background:radial-gradient(circle at 40% 30%,rgba(170,220,255,.88),rgba(70,160,255,.75) 70%);border-color:var(--line)}
.tpad .lt,.tpad .rt{background:radial-gradient(circle at 40% 30%,rgba(255,255,255,.88),rgba(200,190,255,.7) 70%);border-color:var(--line);color:var(--grape-d);text-shadow:none}
.tpad button.down{transform:translateY(4px) scale(.94);box-shadow:0 1px 0 rgba(0,0,0,.7);filter:brightness(1.12)}
`}));
// the game picker button says what it is (it's the main thing to press in the lobby)
{const b=$("btnPanel");if(b&&!b.querySelector(".bl")){const s=el("span",{class:"bl",text:"게임 고르기"});b.append(s);const f=()=>{s.textContent=document.documentElement.classList.contains("touch")?"게임":"게임 고르기"};f();setTimeout(f,1500)}}
document.head.append(el("style",{text:`
/* room menu tabs */
#panel .sheet>header{gap:12px;justify-content:flex-start}
#panel .sheet>header h2{display:none}
#panel .sheet>header .x{margin-left:auto}
.ptabs{display:flex;gap:8px}
.ptabs button{display:inline-flex;align-items:center;gap:6px;min-height:46px;padding:4px 18px;border-radius:999px;border:3px solid var(--line);background:rgba(255,255,255,.22);color:#fff;
  font-family:var(--f-disp);font-size:19px;cursor:pointer;text-shadow:-1.5px -1.5px 0 var(--line),1.5px -1.5px 0 var(--line),-1.5px 1.5px 0 var(--line),1.5px 1.5px 0 var(--line),0 2px 0 var(--line);transition:transform .08s}
.ptabs button:hover{transform:translateY(-1px);background:rgba(255,255,255,.34)}
.ptabs button[aria-selected="true"]{background:#fff;color:var(--ink-l);text-shadow:none;box-shadow:0 4px 0 var(--line)}
.ptabs em{font-style:normal;font-family:var(--f-body);font-size:13px;background:var(--sun);color:var(--ink-l);border:2px solid var(--line);border-radius:999px;padding:0 7px;text-shadow:none}
.ptabs em:empty{display:none}
#panel:not([data-tab="game"]) .pcols,#panel:not([data-tab="people"]) .ppeople,#panel:not([data-tab="room"]) .proom{display:none!important}
/* who's playing strip */
.crew{display:flex;align-items:center;gap:10px;background:#fff;border:3px solid var(--line);border-radius:16px;box-shadow:0 3px 0 var(--line);padding:8px 10px;margin-top:4px}
.crew-f{display:flex}.crew-f i{width:26px;height:26px;border-radius:50%;border:3px solid var(--line);margin-right:-8px;box-shadow:0 2px 0 var(--line)}
.crew-f em{font-style:normal;font-size:12px;margin-left:12px;color:var(--dim)}
.crew-t{flex:1;font-family:var(--f-disp);font-size:17px;margin-left:10px;white-space:nowrap}
.crew .btn.crew-b{min-height:38px;padding:4px 12px;font-size:15px;white-space:nowrap}
/* people tab */
#panel .sheet-body{min-height:min(470px,calc(100vh - 140px))}
.touch #panel .sheet-body{min-height:0}
.ppeople{display:grid;gap:4px 22px;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));align-items:start}
.ppeople .psec{margin:0 0 10px}
/* room tab */
.proom{display:grid;gap:16px;max-width:620px;margin:6px auto 10px}
.rcard{display:grid;gap:6px;justify-items:center;text-align:center;background:linear-gradient(135deg,#fff3c4,#e4f4ff);border:3px solid var(--line);border-radius:22px;box-shadow:0 5px 0 var(--line);padding:16px}
.rcard small{color:var(--dim);font-size:14px}
.rcard b{font-family:var(--f-disp);font-weight:400;font-size:clamp(22px,3.2vw,32px);letter-spacing:1px;word-break:break-all}
.rcard .btn{width:100%;max-width:420px;margin-top:6px}
.rgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
.rgrid .btn{display:grid;justify-items:center;gap:2px;min-height:96px;font-size:17px;padding:10px 8px}
.rgrid .btn span{font-size:28px;line-height:1}
.rgrid .rnew{background:linear-gradient(180deg,#86ccff,var(--sky) 55%,var(--sky-d));color:#fff;text-shadow:-1.5px -1.5px 0 var(--line),1.5px -1.5px 0 var(--line),-1.5px 1.5px 0 var(--line),1.5px 1.5px 0 var(--line),0 3px 0 var(--line)}
.rgrid .rleave{text-shadow:-1.5px -1.5px 0 var(--line),1.5px -1.5px 0 var(--line),-1.5px 1.5px 0 var(--line),1.5px 1.5px 0 var(--line),0 3px 0 var(--line)}
.proom .rcode{display:flex;gap:8px}.proom .rcode[hidden]{display:none}.proom .rcode .code-in{flex:1;font-size:18px}
.bar .chip .rc-x{margin-left:4px;font-size:12px;opacity:.7}
.touch .ptabs{gap:5px}.touch .ptabs button{min-height:38px;padding:2px 12px;font-size:16px}
@media (max-height:520px){.touch .rgrid .btn{min-height:70px}.touch .rcard{padding:10px}.touch .proom{gap:10px}}
`}));
