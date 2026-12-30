"use strict";
const NEW_TILL={octo:Date.UTC(2027,0,15),yum:Date.UTC(2027,0,15)};
// ---------- UI v3 (2026-12-30): 새 그림체에 맞춘 아기자기한 UI. 맨 마지막에 로드 ----------
// 규칙: 잉크색 선(--line) + 납작한 파스텔(그라데이션 없음) + 손그림처럼 살짝 삐뚤한 모서리(--w1·--w2), 누르는 것은 PC 40px·폰 44px 이상.
// 색 = 역할: 초록 시작/확인 · 노랑 고른 것 · 하늘 보조 · 분홍 닫기/나가기 · 흰색 나머지
{const leaf=encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180"><g fill="#bcd69a"><path d="M20 40C24 22 44 18 52 28C48 44 32 50 20 40Z"/><path d="M128 24l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z"/><circle cx="92" cy="92" r="7"/><path d="M140 118C146 104 166 104 170 116C162 128 148 130 140 118Z"/><path d="M34 128c-7-9 5-17 9-8 4-9 16-1 9 8l-9 9z"/><circle cx="86" cy="160" r="5"/><circle cx="12" cy="92" r="4"/></g></svg>');
document.head.append(el("style",{text:`
:root{--line:#23222d;--ink-l:#2b2a36;--dim-l:#7d7788;--paper:#fffaf0;--paper-2:#f3eddd;--go:#93d97b;--go-d:#93d97b;--sky:#a5d8ff;--sky-d:#a5d8ff;--sun:#ffd86b;--grape:#ffd86b;--grape-d:#5f9a4c;--pinkc:#ffa8a0;
  --accent:#ffd86b;--f-disp:"Jua",system-ui,sans-serif;--w1:26px 20px 28px 18px/20px 27px 19px 26px;--w2:16px 12px 17px 12px/12px 17px 12px 16px;--sh:0 4px 0 var(--line)}
body{background:url("data:image/svg+xml,${leaf}") 0 0/180px 180px,#cfe4b0}
.bar h1,.title-card .logo{color:var(--sun)}
/* ---- shared pieces ---- */
.sheet,.title-card,#results .card,.coach{background:var(--paper);border:4px solid var(--line);border-radius:30px 24px 32px 24px/24px 32px 24px 30px;box-shadow:0 7px 0 var(--line)}
.modal{background:rgba(52,64,40,.5)}
.sheet>header,.sheet .tabs{background:#d7ebfb;border-bottom:4px solid var(--line)}
.sheet>header h2,.sheet h2{color:var(--ink-l);text-shadow:none;font-size:25px}
.btn,.sheet .btn:not(.big),.join .row.center .btn.ghost{font-family:var(--f-disp);min-height:46px;padding:8px 18px;font-size:18px;color:var(--ink-l);background:#fff;border:3px solid var(--line);border-radius:var(--w2);box-shadow:var(--sh);text-shadow:none}
.btn:hover:not(:disabled){filter:none;transform:translateY(-2px);box-shadow:0 6px 0 var(--line)}
.btn:active:not(:disabled){transform:translateY(3px);box-shadow:0 1px 0 var(--line)}
.btn:disabled{filter:none;opacity:.5}
.btn.big,.pl-r .btn.big,.join .btn.big.primary{border-width:3.5px;border-radius:var(--w1);box-shadow:0 5px 0 var(--line);text-shadow:none;color:var(--ink-l);font-size:23px}
.btn.primary,.join .btn.big.primary{background:var(--go);color:var(--ink-l);text-shadow:none}
.join .btn.big.primary{font-size:28px;min-height:68px;border-width:4px}.join .btn.big.primary::after{display:none}
.pl-r>.btn.big:not(.primary),.rs-big .rs-make,.rgrid .rnew{background:var(--sky);color:var(--ink-l);text-shadow:none}
.btn.danger,.rgrid .rleave{background:var(--pinkc);color:var(--ink-l);text-shadow:none}
.btn.on{background:var(--sun)}
.btn.ghost{border-color:transparent;background:transparent;box-shadow:none}
.rs-head .btn.ghost,.rooms-h .btn.ghost{background:#fff;border-color:var(--line);box-shadow:0 3px 0 var(--line);color:var(--ink-l)}
.x,.touch .x{width:48px;height:48px;background:var(--pinkc);color:var(--ink-l);text-shadow:none;box-shadow:0 3px 0 var(--line);border-radius:50% 46% 52% 48%/48% 52% 46% 52%}
.x:hover{filter:none;transform:rotate(8deg) scale(1.05)}
.sheet .name-in,.sheet .code-in,.title-card .name-in,.title-card .code-in,.sheet .key{border:3px solid var(--line);border-radius:var(--w2);box-shadow:none;min-height:46px;font-size:18px}
.ptabs button,.sheet .tabs button{min-height:48px;background:#fff;color:var(--ink-l);text-shadow:none;border:3px solid var(--line);border-radius:var(--w2);font-size:20px;padding:4px 18px;box-shadow:0 3px 0 var(--line)}
.sheet .tabs{padding:10px 16px;gap:8px}.sheet .tabs button{border-bottom:3px solid var(--line)}
.ptabs button:hover{background:#fff}.ptabs button[aria-selected="true"],.sheet .tabs button[aria-selected="true"]{background:var(--sun)}
.ptabs em{background:var(--paper)}
.seg{border:3px solid var(--line);border-radius:var(--w2);box-shadow:0 3px 0 var(--line);flex-wrap:wrap}
.seg button{min-height:44px;font-size:17px;border-color:var(--line)}.seg button.on{background:var(--sun);color:var(--ink-l);text-shadow:none}
input[type=range]{height:34px;accent-color:#7cc266}
.sheet input[type=range]{accent-color:#7cc266}
.rform,.room-row,.crew,.adv,.hero,.rcard,.team,.mapb{border:3px solid var(--line);border-radius:var(--w2);box-shadow:0 3px 0 var(--line);background:#fff}
.hero{background:#fff3cf}.rcard{background:#e6f4d6}.team.t0{background:#ffe3e0}.team.t1{background:#e0f0ff}
.room-row{min-height:58px;font-size:18px}.room-row:hover{background:#f6fbe9}
.toast{background:var(--paper);border:3px solid var(--line);border-radius:var(--w2);box-shadow:0 3px 0 var(--line);font-size:17px;padding:7px 16px}
.mode{position:relative}.mode .nw{position:absolute;top:-5px;right:-4px;font:normal 12px Jua,sans-serif;background:#ff7a70;color:#fff;border:2px solid var(--line);border-radius:9px;padding:1px 6px;line-height:1.25}
.playing .log li{transition:opacity .4s}.playing .log li.old{opacity:0}.playing.touch .log li:nth-last-child(n+3){display:none}.playing:has(#chatForm:not([hidden])) .log li{display:list-item;opacity:1}
.log li{background:rgba(255,250,240,.93);color:var(--ink-l);border:2.5px solid var(--line);border-radius:12px 10px 13px 9px}
.log b{filter:brightness(.72) saturate(1.3)}
.warn{border-radius:var(--w2)}
canvas#cv{border:4px solid var(--line);border-radius:26px 20px 28px 20px/20px 26px 20px 28px;box-shadow:0 6px 0 var(--line)}
/* ---- top bar ---- */
.bar{min-height:52px}
.bar h1{font-size:28px;text-shadow:-2px -2px 0 var(--line),2px -2px 0 var(--line),-2px 2px 0 var(--line),2px 2px 0 var(--line),0 4px 0 var(--line)}
.chip,.status{border:3px solid var(--line);border-radius:var(--w2);box-shadow:0 3px 0 var(--line);min-height:44px;font-size:16px;background:var(--paper)}
#btnFull,#btnHelp,#btnFb,#btnSettings{display:none!important}
.tools .ib,.touch.in .bar .tools .ib{width:50px;min-width:50px;height:50px;font-size:25px;border:3px solid var(--line);border-radius:var(--w2);box-shadow:var(--sh);background:var(--paper)}
.tools .ib:active{border:3px solid var(--line)}
#btnMute{background:#fff}#btnMore{background:#d7ebfb}#btnMe{background:#e6f4d6;overflow:hidden}#btnMe canvas{width:44px;height:44px;display:block}
.tools #btnPanel{width:auto;padding:0 20px 0 14px;background:var(--sun);border-radius:var(--w2);font-size:24px}
#btnPanel .bl{font-size:20px}
.free #btnPanel{animation:uk-nudge 2.6s ease-in-out infinite}
@keyframes uk-nudge{0%,80%,100%{transform:none}86%{transform:rotate(-2.5deg) scale(1.04)}93%{transform:rotate(2.5deg) scale(1.04)}}
/* ---- game picker: categories | games | the picked game ---- */
#panel .sheet{width:min(1160px,100%);height:min(680px,100%)}
#panel .sheet-body{flex:1;min-height:0!important;padding:14px 16px 16px}
#panel[data-tab="game"] .sheet-body{overflow:hidden;display:flex}
#panel .pcols{flex:1;min-width:0;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:16px;align-items:stretch}
#panel .pcols.one{grid-template-columns:minmax(0,1fr)}
#panel .pl-l{display:grid;grid-template-columns:166px minmax(0,1fr);gap:12px;min-height:0}
.gtabs{display:flex;flex-direction:column;flex-wrap:nowrap;gap:7px;margin:0;overflow:auto;padding:2px 4px 6px 2px;scrollbar-width:none}
.gtabs button,.touch .gtabs button{flex:none;display:flex;align-items:center;min-height:48px;font-size:17px;padding:4px 10px;text-align:left;border:3px solid transparent;border-radius:var(--w2);background:transparent;box-shadow:none;color:var(--ink-l)}
.gtabs button .n{display:none}
.gtabs button:hover{background:#fff;transform:none}
.gtabs button[aria-pressed="true"]{background:var(--sun);color:var(--ink-l);text-shadow:none;border-color:var(--line);box-shadow:0 3px 0 var(--line)}
.gtabs button .em{width:1.55em;height:1.55em;margin:0 6px 0 0;flex:none}
#panel .modes{grid-template-columns:repeat(auto-fill,minmax(122px,1fr));grid-auto-rows:min-content;gap:12px;margin:0;overflow:auto;padding:6px 12px 10px 6px;min-height:0;align-content:start}
.mode,.touch .mode{min-height:122px;padding:10px 6px 8px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;text-align:center;border:3px solid var(--line);border-radius:var(--w1);box-shadow:var(--sh);background:#fff}
.mode .mi,.touch .mode .mi{font-size:46px;line-height:1;margin:0;transition:transform .15s}
.mode:not(:disabled):hover .mi{transform:rotate(-7deg) scale(1.12)}
.mode b{font-size:18px;line-height:1.15;word-break:keep-all}.mode small{display:none}
.mode em{position:absolute;top:5px;right:8px;font-size:12px;color:var(--dim-l)}
.mode.on{background:var(--sun);box-shadow:var(--sh)}.mode.on em{display:none}
.mode.on::after{background:var(--go);color:var(--ink-l);border:3px solid var(--line);text-shadow:none;top:-7px;right:-7px}
#panel .pl-r{position:static;display:flex;flex-direction:column;min-height:0;gap:10px}
.pr-s{flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column;gap:10px;padding:2px 4px 6px 2px}.pr-s>*{margin:0;flex:none}
.hero .hico{background:#fff;border-radius:var(--w2);font-size:48px}.hero b{font-size:25px}.hero p{font-size:16px}.hero small{font-size:14px}
.adv{min-height:48px;font-size:17px}.adv span{font-size:17px}
.optrow{margin:0;gap:6px}.optrow>span{min-width:100%;font-size:15px}
.pgo{display:grid;grid-template-columns:minmax(0,1fr) 68px;gap:10px;padding-bottom:5px}
.pgo .btn.big{margin:0;width:100%;min-height:66px;padding:6px 8px;background:var(--go);font-size:24px}
.pgo .btn.dice{background:var(--sky);font-size:36px;padding:0;display:grid;place-items:center}
.crew{margin:0}.crew-t{font-size:18px}.crew .btn.crew-b{min-height:44px;padding:4px 12px;font-size:16px}
.crew-f canvas{width:32px;height:32px;margin-right:-3px}
/* people */
.pl{padding:7px 4px;font-size:18px;gap:10px}.pl .av{width:44px;height:44px}.sheet .pl .ib.sm{min-width:46px;height:46px;font-size:20px;border-radius:var(--w2);border:3px solid var(--line);box-shadow:0 3px 0 var(--line)}
.sheet .pl .ib.danger{background:#ffe3e0}
.tp{font-size:17px;padding:4px 6px}.swap{min-width:44px;min-height:44px;font-size:22px;color:var(--ink-l)}
/* character */
#setBody .editor,.title-card .editor{flex-wrap:nowrap}
.ed-r{min-width:0}
.ctabs button,.touch .ctabs button{min-height:46px;font-size:17px;padding:4px 12px;border:3px solid var(--line);border-radius:var(--w2);box-shadow:0 3px 0 var(--line)}
.ctabs button[aria-pressed="true"]{background:var(--sun);color:var(--ink-l);text-shadow:none}
.pk{width:66px;height:66px;border:3px solid var(--line);border-radius:var(--w2);box-shadow:0 3px 0 var(--line)}.pk canvas{width:60px;height:60px}
.pk[aria-pressed="true"]{background:var(--sun);box-shadow:0 0 0 3px var(--go),0 3px 0 var(--line)}
.picks.big{gap:9px;max-height:none;overflow:visible}
.swatch{width:48px;height:48px;border:3px solid var(--line)}.swatches{gap:10px;padding:4px}.swatch[aria-pressed="true"]{box-shadow:0 0 0 3px #fff,0 0 0 6px var(--go)}
.preview,.title-card .preview{background:#e6f4d6;border:3.5px solid var(--line);border-radius:var(--w1);box-shadow:none;width:210px;height:210px}
.ed-l .name-in{width:210px}
#settings[data-m="char"] .tabs,#settings:not([data-m="char"]) [data-tab="char"]{display:none}
#settings[data-m="char"] .sheet{width:min(860px,100%);height:min(620px,100%)}
#settings[data-m="char"] #setBody{overflow:hidden;flex:1;display:flex}#settings[data-m="char"] .editor{align-items:stretch;flex:1;min-height:0}
#settings[data-m="char"] .ed-l{align-content:center}#settings[data-m="char"] .ed-r{display:flex;flex-direction:column;min-height:0}#settings[data-m="char"] .ed-r>:last-child{flex:1;overflow:auto;align-content:start;padding:4px 4px 10px}
#setBody>.optrow{display:grid;grid-template-columns:8em 1fr;font-size:18px;margin:4px 0}#setBody>.optrow>span{min-width:0;font-size:17px;color:var(--ink-l)}
/* menu tiles */
#more .sheet{width:min(560px,100%)}
.mtiles{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;padding:4px}
.mtiles button{font-family:var(--f-disp);font-size:18px;display:grid;justify-items:center;gap:6px;padding:14px 6px 12px;min-height:112px;border:3px solid var(--line);border-radius:var(--w1);box-shadow:var(--sh);background:#fff;color:var(--ink-l);cursor:pointer;transition:transform .08s}
.mtiles button:hover{transform:translateY(-2px)}.mtiles button:active{transform:translateY(3px);box-shadow:0 1px 0 var(--line)}
.mtiles button i{font-style:normal;font-size:42px;line-height:1.1}.mtiles .c1{background:#e6f4d6}.mtiles .c2{background:#ffe3e0}
/* title */
.screen#title{background:transparent;backdrop-filter:none}
#title .title-card{max-width:940px}
.title-card .logo{display:flex;align-items:center;justify-content:center;gap:10px;font-size:clamp(40px,5.6vw,66px);animation:none;text-shadow:-3px -3px 0 var(--line),3px -3px 0 var(--line),-3px 3px 0 var(--line),3px 3px 0 var(--line),0 7px 0 var(--line)}
.title-card .logo canvas{width:112px;height:76px;flex:none}
.tagline b{color:#5f9a4c}
#title .picks.big{max-height:226px;overflow:auto;padding:4px}
/* results */
#results .card{max-width:600px;max-height:100%;overflow:auto;padding:14px 18px 16px}
#results .card h2{color:var(--ink-l);font-size:28px;margin:0 0 6px}
.podium{display:flex;justify-content:center;align-items:flex-end;gap:10px;margin:2px 0 10px}
.podium div{flex:1;max-width:160px;min-width:0;display:grid;justify-items:center}
.podium canvas{width:92px;height:92px;margin-bottom:-6px}
.podium b{font-weight:400;font-size:18px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.podium small{color:var(--dim-l);font-size:14px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.podium i{font-style:normal;width:100%;display:grid;place-items:center;border:3px solid var(--line);border-bottom:0;border-radius:14px 12px 0 0;font-size:30px;background:#dfe3ec;height:46px}
.podium .p1 i{background:var(--sun);height:68px;font-size:38px}.podium .p1 canvas{width:116px;height:116px}.podium .p3 i{background:#f0c9a0;height:34px;font-size:24px}
.podium+ol{border-top:4px solid var(--line);margin-top:-10px;padding-top:12px}
#results ol{grid-template-columns:repeat(auto-fill,minmax(230px,1fr))}
#results .card li{border:2.5px solid var(--line);box-shadow:none;border-radius:var(--w2);font-size:16px;min-width:0}#results li b{font-weight:400}
.fbrate{display:flex;align-items:center;justify-content:center;gap:10px;margin-top:10px}.fbrate[hidden]{display:none}
.fbrate button{width:52px!important;height:52px!important;font-size:28px!important;border:3px solid var(--line)!important;border-radius:var(--w2)!important;background:#fff!important;box-shadow:0 3px 0 var(--line)!important;padding:0!important;display:grid;place-items:center}
.fbrate button.on{background:var(--sun)!important}
.resgo{display:flex;gap:10px;justify-content:center;margin-top:12px}.resgo .btn{flex:1;font-size:20px;min-height:54px}.resgo[hidden]{display:none}
#resFoot{margin:8px 0 0;font-size:17px}
/* coach, chat */
.coach{padding:14px 20px 16px}.coach-h b{color:var(--ink-l)}
.chat{display:grid;gap:8px}.chat[hidden]{display:none}.chat input{border:3.5px solid var(--line);border-radius:var(--w2);min-height:52px;font-size:20px;background:var(--paper)}
.qc{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}.qc button{font-family:var(--f-disp);font-size:17px;min-height:46px;padding:4px 14px;border:3px solid var(--line);border-radius:var(--w2);background:var(--sun);color:var(--ink-l);box-shadow:0 3px 0 var(--line);cursor:pointer}
/* ---- touch pad: a picture on every button, the word small under it ---- */
.tpad button{border:3px solid var(--line);box-shadow:0 4px 0 rgba(35,34,45,.75);text-shadow:none;color:var(--ink-l);display:grid;place-content:center;justify-items:center;gap:0;line-height:1.05;border-radius:50% 47% 52% 48%/48% 52% 47% 52%}
.tpad .lt,.tpad .rt{background:rgba(255,250,240,calc(var(--tpo) + .4));color:var(--ink-l)}
.tpad .jp{background:rgba(255,216,107,calc(var(--tpo) + .45))}.tpad .gb{background:rgba(165,216,255,calc(var(--tpo) + .45))}.tpad .sv{background:rgba(255,168,160,calc(var(--tpo) + .45))}.tpad .ch{background:rgba(255,255,255,calc(var(--tpo) + .4))}
.tpad .pi{font-size:calc(var(--b)*.36);line-height:1}.tpad .jp .pi{font-size:calc(var(--b)*.46)}.tpad .ch .pi{font-size:calc(var(--b)*.32)}
.tpad .pt{font-size:calc(var(--b)*.165);white-space:nowrap;max-width:calc(var(--b)*.92);overflow:hidden}
.tpad button.hl{background:var(--sun)!important}
/* ---- phones ---- */
@media (max-height:520px){
  .touch.in .bar{width:60px;gap:8px;min-height:0}.touch.in .tools{gap:8px}
  .touch.in .bar .tools .ib{width:54px;min-width:54px;height:52px;font-size:25px}
  .touch.in .bar .tools #btnPanel{width:58px;height:66px;padding:0;order:-1;display:grid;place-content:center;justify-items:center;gap:0;border-radius:var(--w2);font-size:30px;line-height:1.05}
  .touch #btnPanel .bl{display:block;font-size:14px}
  .touch.in .bar .tools{order:-1}
  .touch.in #roomChip{display:none}
  .touch.in .status{width:54px;min-height:0;padding:4px 2px;font-size:14px;border-radius:var(--w2)}
  .touch #panel .sheet,.touch #settings .sheet,.touch #more .sheet{height:100%}
  .touch .sheet>header{padding:5px 10px 5px 12px}
  .touch .ptabs button,.touch .sheet .tabs button{min-height:44px;font-size:18px;padding:2px 16px}.touch .sheet .tabs{padding:6px 12px}
  .touch .x{width:46px;height:46px}
  .touch #panel .sheet-body{padding:8px 10px 10px}
  .touch #panel .pcols{grid-template-columns:minmax(0,1fr) 252px;gap:10px}.touch #panel .pcols.one{grid-template-columns:minmax(0,1fr)}
  .touch #panel .pl-l{grid-template-columns:124px minmax(0,1fr);gap:6px}
  .touch .gtabs{gap:4px}.touch .gtabs button{min-height:44px;font-size:15px;padding:2px 6px}
  .touch #panel .modes{grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:9px;padding:6px 8px 8px 4px}
  .touch .mode{min-height:92px;padding:6px 3px;gap:3px}.touch .mode .mi{font-size:36px}.touch .mode b{font-size:15px}
  .touch .hero{padding:7px 9px;gap:9px}.touch .hero .hico{width:50px;height:50px;font-size:34px}.touch .hero b{font-size:19px}.touch .hero p{font-size:14px;margin:0}.touch .hero small{font-size:12px}
  .touch .pgo{grid-template-columns:minmax(0,1fr) 56px;gap:8px}.touch .pgo .btn.big{min-height:54px;font-size:19px}.touch .pgo .btn.dice{font-size:30px}
  .touch .crew{padding:5px 7px;gap:6px}.touch .crew-t{font-size:15px;margin-left:12px}.touch .crew .btn.crew-b{padding:2px 9px;font-size:14px}.touch .crew-f canvas{width:26px;height:26px}
  .touch .title-card{padding:8px 16px 10px;gap:6px}.touch .title-card .logo{font-size:30px}.touch .title-card .logo canvas{width:62px;height:42px}
  .touch .preview,.touch .title-card .preview,.touch #setBody .preview{width:124px;height:124px}.touch .ed-l .name-in{width:150px;min-height:44px}.touch .ed-l{gap:6px}
  .touch .pk{width:56px;height:56px}.touch .pk canvas{width:50px;height:50px}.touch .ctabs{gap:5px}.touch .ctabs button{min-height:44px;font-size:15px;padding:2px 8px}
  .touch #title .picks.big,.touch #title .swatches{max-height:128px;overflow:auto}
  .touch .join .btn.big.primary{min-height:54px;font-size:23px}
  .touch #title .privacy-note{margin:2px 0 0!important;font-size:11px!important}
  .touch .mtiles{grid-template-columns:repeat(4,1fr);gap:10px}.touch .mtiles button{min-height:104px;font-size:16px;padding:10px 4px}
  .touch #results .card{max-width:620px;padding:8px 14px 12px}.touch #results .card h2{font-size:21px;margin:0}
  .touch .podium canvas{width:58px;height:58px;margin-bottom:-4px}.touch .podium .p1 canvas{width:74px;height:74px}.touch .podium i{height:26px;font-size:20px}.touch .podium .p1 i{height:38px;font-size:26px}.touch .podium .p3 i{height:18px;font-size:16px}.touch .podium b{font-size:15px}.touch .podium small{font-size:12px}
  .touch #results ol{display:none}.touch #results .podium~ol{display:none}.touch #results ol.solo{display:grid}
  .touch .fbrate{margin-top:6px}.touch .fbrate button{width:46px!important;height:46px!important}.touch .resgo{margin-top:8px}.touch .resgo .btn{min-height:48px;font-size:18px}
  .touch #resFoot{position:absolute;top:8px;right:14px;margin:0}.touch #results .card{position:relative}
  .touch .chat{top:8px;bottom:auto}
}
`}))}

// ---- a character picture for UI spots (podium, avatar button, crew) ----
function lookOf(p){return p===myPeer?{color:me.color,hat:me.hat,eye:me.eye}:{color:peerColor(p),hat:others.get(p)?.p?.hat||0,eye:others.get(p)?.p?.eye|0}}
function charPic(look,size,o){const D=2,c=el("canvas",{width:size*D,height:size*D,"aria-hidden":"true"}),g=c.getContext("2d"),z=size*D/92;g.scale(z,z);drawChar(g,Object.assign({x:46-PW/2,y:86-PH,f:1,s:"ok",noLabel:true,name:"a",noSh:true},look,o),1.3);return c}
avatar=function(p){const c=charPic(lookOf(p),44);c.className="av";return c};

// ---- top bar: my character · sound · 게임 · 메뉴. The rest lives in the menu ----
const moreBox=el("div",{class:"modal",id:"more",hidden:true});
{const T=$("tools"),bMe=el("button",{class:"ib",id:"btnMe",title:"내 캐릭터","aria-label":"내 캐릭터",onclick:()=>openSettings("char")}),
  bMore=el("button",{class:"ib",id:"btnMore",title:"메뉴","aria-label":"메뉴",onclick:()=>moreBox.hidden?openMore():closeModals()},"☰");
 T.prepend(bMe);T.append(bMore);let last="";
 const face=()=>{const k=[me.color,me.hat,me.eye].join();if(k===last)return;last=k;bMe.replaceChildren(charPic(lookOf(myPeer),44))};face();
 setInterval(()=>{face();document.documentElement.classList.toggle("free",G.ph==="free"&&isHost)},700);
 $("roomChip").title="방 · 초대 링크";
 document.body.append(moreBox);moreBox.addEventListener("pointerdown",e=>{if(e.target===moreBox)closeModals()})}
const muteOn=()=>/🔇/.test($("btnMute").textContent);
function openMore(){closeModals();const tile=(i,t,fn,c)=>el("button",{class:c||"",onclick:fn},el("i",{text:i}),el("span",{text:t})),go=f=>()=>{closeModals();f()};
  const fs=typeof fsEl==="function"&&fsEl(),touch=isTouch();
  moreBox.replaceChildren(el("div",{class:"sheet",role:"dialog","aria-label":"메뉴"},el("header",{},el("h2",{text:"메뉴"}),el("button",{class:"x","aria-label":"닫기",onclick:closeModals},"✕")),
    el("div",{class:"sheet-body"},el("div",{class:"mtiles"},
      G.ph==="free"?null:tile("🎮","게임",go(()=>pOpen("game")),"c1"),G.ph==="free"?null:tile("🐾","내 캐릭터",go(()=>openSettings("char"))),tile("🔗","친구 초대",go(copyLink),"c1"),tile("🏠","방",go(()=>pOpen("room"))),tile(muteOn()?"🔇":"🔊",muteOn()?"소리 켜기":"소리 끄기",e=>{$("btnMute").click();openMore()}),tile("🎵","소리 크기",go(()=>openSettings("etc"))),
      touch?null:tile("⌨️","조작키",go(()=>openSettings("keys"))),$("btnFull").hidden?null:tile(fs?"🔲":"📺",fs?"창 모드":"전체화면",go(()=>toggleFullscreen())),
      tile("🎓","조작 연습",go(startTutorial)),tile("💬","의견",go(()=>window.openFeedback&&window.openFeedback())),tile("🚪","나가기",go(()=>leaveRoom()),"c2")))));
  moreBox.hidden=false}
{const _o=uiModalOpen;uiModalOpen=function(){return !moreBox.hidden||_o()};const _c=closeModals;closeModals=function(){moreBox.hidden=true;return _c()};
 const _e=uiEscape;uiEscape=function(){if($("chatForm").hidden&&!uiModalOpen()&&entered){openMore();return true}return _e()};
 // 캐릭터 is its own window; 조작키 and 소리 stay together under 설정
 const _s=openSettings;openSettings=function(tab){tab=tab||"char";const S=$("settings");S.dataset.m=tab==="char"?"char":"set";S.querySelector("h2").textContent=tab==="char"?"🐾 내 캐릭터":"⚙ 설정";_s(tab)};
 const et=document.querySelector('#settings [data-tab="etc"]');if(et)et.textContent="🔊 소리"}

// ---- game picker ----
const REC=()=>(loadJSON("kk-rec",[])||[]).filter(m=>MODES[m]).slice(0,8);let xTab="";
{const _h=hostStart;hostStart=function(){const m=G.sel,was=G.ph;_h();if(!BOT&&was==="free"&&G.ph==="play"&&MODES[m])store("kk-rec",JSON.stringify([m,...REC().filter(x=>x!==m)].slice(0,8)))}}
{const _r=renderPanel;renderPanel=function(){const pn=$("panel"),body=$("panelBody"),old=body.querySelector(".pl-l"),vis=old&&[...old.querySelectorAll(".modes")].find(x=>x.offsetParent),top=vis?vis.scrollTop:0,tt=old&&old.querySelector(".gtabs")?old.querySelector(".gtabs").scrollTop:0;
  _r();if(pn.hidden)return;const L=body.querySelector(".pl-l"),R=body.querySelector(".pl-r");if(!R||R.querySelector(".pr-s"))return;
  if(L&&L.children.length){const bar=L.querySelector(".gtabs"),grids=[...L.querySelectorAll(".modes")];L.replaceChildren(bar,...grids);
    // two extra tabs in front of the real groups: what I played last, and every game in one list
    const mk=m=>{const d=MODES[m];return el("button",{class:"mode"+(G.sel===m?" on":""),disabled:!isHost&&G.sel!==m,onclick:()=>hostSelect(m),title:d.desc},el("span",{class:"mi",text:d.icon}),el("b",{text:d.name}),d.min>1?el("em",{text:`${d.min}명+`}):null)};
    const all=[...new Set(MODE_GROUPS.flatMap(g=>g[1]))].filter(m=>MODES[m]),rec=REC().filter(m=>all.includes(m)),own=[...bar.children],ex=[];
    const show=()=>{for(const x of ex){const on=xTab===x.k;x.b.setAttribute("aria-pressed",String(on));x.g.style.display=on?"":"none"}if(xTab){grids.forEach(x=>x.style.display="none");own.forEach(b=>b.setAttribute("aria-pressed","false"))}};
    for(const [k,label,list] of [["rec","⏰ 최근",rec.length>1?rec:[]],["all","🎮 모두",all]]){if(!list.length){if(xTab===k)xTab="";continue}
      const g=el("div",{class:"modes"});g.append(...list.map(mk));ex.push({k,g,b:el("button",{role:"tab",onclick:()=>{xTab=k;show();g.scrollTop=0}},label)})}
    for(const b of own){b.addEventListener("click",()=>{xTab="";show()},true);
      b.addEventListener("click",()=>own.forEach(q=>q.setAttribute("aria-pressed",String(q===b))))} // roles.js marks tabs by position, which the extra tabs shift
    if(!xTab)own.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===pickTab)));
    bar.prepend(...ex.map(x=>x.b));L.append(...ex.map(x=>x.g));show();
    const v=[...L.querySelectorAll(".modes")].find(x=>x.style.display!=="none");if(v)v.scrollTop=top;bar.scrollTop=tt}
  // a NEW tag on games that came out lately
  {const nw=Object.keys(NEW_TILL).filter(m=>MODES[m]&&Date.now()<NEW_TILL[m]).map(m=>MODES[m].name);if(nw.length)for(const b of L.querySelectorAll(".mode")){const n=b.querySelector("b");if(n&&nw.includes(n.textContent)&&!b.querySelector(".nw"))b.append(el("i",{class:"nw",text:"NEW"}))}}
  // right side: everything scrolls except the start row
  const S=el("div",{class:"pr-s"}),go=el("div",{class:"pgo"}),bg=[...R.children].filter(x=>x.matches(".btn.big"));for(const k of [...R.children])if(!bg.includes(k))S.append(k);
  R.append(S);if(bg.length>1){const st=bg[0],dc=bg[1];dc.classList.add("dice");dc.title="랜덤 게임";dc.setAttribute("aria-label","랜덤 게임 시작");dc.textContent="🎲";if(!st.disabled)st.textContent="▶ 시작";go.append(st,dc);R.append(go)}else for(const b of bg)R.append(b);
  const cf=S.querySelector(".crew-f");if(cf){cf.replaceChildren(...allPeers().slice(0,3).map(p=>charPic(lookOf(p),34)));const n=allPeers().length;if(n>3)cf.append(el("em",{text:"+"+(n-3)}))}}}

// ---- results: podium with the real characters, then what to do next ----
let rkKey="";
{const card=document.querySelector("#results .card"),again=el("button",{class:"btn primary",onclick:()=>{if(!isHost||G.ph!=="end")return;const m=G.sel;hostToLobby();hostSelect(m);hostStart()}},"🔄 한 판 더"),
  other=el("button",{class:"btn",onclick:()=>{if(!isHost||G.ph!=="end")return;hostToLobby();closeModals();uiTogglePanel()}},"🎮 다른 게임"),brag=el("button",{class:"btn brag",onclick:()=>shareResult()},"📸 자랑하기"),go=el("div",{class:"resgo"},again,other,brag),pod=el("div",{class:"podium"});
 card.append(go);$("resList").before(pod);
 const _r=renderResults;renderResults=function(){_r();if($("results").hidden){rkKey="";return}
  const chain=(G.pt&&G.pt.on)||G.sq||G.m==="tt";again.hidden=other.hidden=!isHost||!!chain;brag.hidden=!(G.res.l||[]).length;go.hidden=[again,other,brag].every(b=>b.hidden);$("resSkip").hidden=!isHost||!chain;
  const k=JSON.stringify(G.res);if(k===rkKey)return;rkKey=k;const l=(G.res.l||[]).slice(0,12),ps=allPeers(),who=r=>ps.find(p=>peerName(p)===r.n),ok=l.length&&l.slice(0,3).some(who),ol=$("resList");
  pod.replaceChildren();pod.hidden=!ok;ol.classList.toggle("solo",!ok);if(!ok)return;
  const M=["🥇","🥈","🥉"];for(const i of [1,0,2]){const r=l[i];if(!r)continue;const p=who(r);pod.append(el("div",{class:"p"+(i+1)},p?charPic(lookOf(p),i?92:116,i?{}:{og:0,vy:-100}):el("span",{text:M[i]}),el("b",{text:clean(r.n,14)}),el("small",{text:clean(r.v,16)}),el("i",{text:M[i]})))}
  ol.style.counterReset="r 3";[...ol.children].slice(0,3).forEach(x=>x.remove())}}

// ---- 자랑하기: the result as a square picture (no room code in it), through the phone's share sheet or saved as a file ----
const SITE="aiuser074.github.io/ggukgguk";
async function resultPic(){const S=1080,c=el("canvas",{width:S,height:S}),g=c.getContext("2d"),r=G.res,l=(r.l||[]).slice(0,12),ps=allPeers(),who=x=>ps.find(p=>peerName(p)===x.n),D=MODES[G.m]||{},T=(t,x,y,s,col,f,mw)=>{g.textAlign="center";g.font=`${s}px ${f||FONT_B}`;let w=g.measureText(t).width;if(mw&&w>mw){s=Math.floor(s*mw/w);g.font=`${s}px ${f||FONT_B}`}g.fillStyle=col;g.fillText(t,x,y)};
  try{await document.fonts.ready}catch(e){}
  const box=(x,y,w,h,q,fill)=>{roundRect(g,x,y,w,h,q);g.fillStyle=fill;g.fill();g.strokeStyle=SI;g.lineWidth=9;g.stroke()};
  g.fillStyle="#cdeafc";g.fillRect(0,0,S,S);g.fillStyle="rgba(255,255,255,.8)";for(const[x,y,z]of[[150,330,1],[900,270,1.2],[620,215,.7]]){g.beginPath();g.ellipse(x,y,90*z,30*z,0,0,7);g.ellipse(x-20*z,y-26*z,44*z,34*z,0,0,7);g.ellipse(x+34*z,y-18*z,36*z,28*z,0,0,7);g.fill()}
  g.fillStyle="#b9dd92";g.beginPath();g.moveTo(0,760);g.quadraticCurveTo(270,660,560,745);g.quadraticCurveTo(840,820,1080,715);g.lineTo(S,S);g.lineTo(0,S);g.fill();
  box(70,58,940,150,34,"#fffdf6");T(`${D.icon||"🎮"} ${D.name||""}`,S/2,122,46,"#6a6078",FONT_D,860);T(clean(r.t||"",40).replace(/^[^가-힣a-zA-Z0-9]+/,""),S/2,184,48,SI,FONT_D,860);
  const ok=l.slice(0,3).some(who);
  if(ok){const P=[[1,250,250,"#dfe3ec",230],[0,540,330,"#ffd95c",300],[2,830,190,"#f0c9a0",230]];for(const[i,x,h,col,z]of P){const q=l[i];if(!q)continue;const p=who(q),top=890-h;box(x-140,top,280,h+60,26,col);if(p)g.drawImage(charPic(lookOf(p),z,i?{}:{og:0,vy:-100}),x-z/2,top-z+z*.07,z,z);else T(["🥇","🥈","🥉"][i],x,top-40,120,SI);T(clean(q.n,14),x,top+66,46,SI,FONT_D,250);T(clean(q.v,16),x,top+118,36,"#5d5470",FONT_B,250);if(p)T(["🥇","🥈","🥉"][i],x,top+184,60,SI)}}
  else l.slice(0,6).forEach((q,i)=>{const y=262+i*98;box(130,y,820,82,24,i?"#fffdf6":"#ffd95c");T(`${clean(q.n,14)}  ${clean(q.v,16)}`,S/2,y+56,42,SI,FONT_D,760)});
  if(!ok&&l.length<5){const C=ps.slice(0,8),w=Math.min(190,940/C.length);C.forEach((p,i)=>g.drawImage(charPic(lookOf(p),w,i%2?{}:{og:0,vy:-100}),S/2-C.length*w/2+i*w,910-w-(i%2)*22,w,w))}
  box(70,946,940,92,30,"#fffdf6");T(`꾹꾹 놀이터 · ${SITE}`,S/2,1007,42,SI,FONT_D,880);return c}
async function shareResult(){if(!G.res)return;let b;try{const c=await resultPic();b=await new Promise(z=>c.toBlob(z,"image/png"))}catch(e){}if(!b)return toast("그림 저장 실패");
  const f=new File([b],"ggukgguk.png",{type:"image/png"});
  if(isTouch()&&navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],text:`꾹꾹 놀이터 https://${SITE}/`});return}catch(e){if(e&&e.name==="AbortError")return}}
  const a=el("a",{href:URL.createObjectURL(b),download:"ggukgguk.png"});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5e3);toast("📸 그림 저장됨")}
// 친구 초대: phones open their share sheet (카톡 is in it), PCs copy the link
{const _c=copyLink;copyLink=function(){if(isTouch()&&navigator.share)navigator.share({title:"꾹꾹 놀이터",text:"꾹꾹 놀이터에서 같이 놀자!",url:location.href}).catch(e=>{if(!e||e.name!=="AbortError")_c()});else _c()}}

// ---- touch buttons: picture + small word (the word still comes from btnlbl.js / topdown.js) ----
{const IC={점프:"⬆️",잡기:"✊",밀치기:"👊",채팅:"💬",슛:"⚽",집기:"🏀","잡아 던지기":"✊",던지기:"✊",대시:"💨",숨기:"🙈",나오기:"🚪",열기:"🔍",드리프트:"🌀",외치기:"📢",아이템:"🎁",공격:"⚔️",때리기:"🔨",변신:"🪑"},pad=$("tpad");
 const dress=b=>{if(b.matches(".lt,.rt")||b.querySelector(".pi"))return;const t=b.textContent.trim();if(!t)return;if(b.matches(".ch")){b.replaceChildren(el("span",{class:"pi",text:"💬"}));b.setAttribute("aria-label","채팅");return}const m=/^((?:\p{Extended_Pictographic}|\p{Emoji_Presentation})\uFE0F?)\s*(.*)$/u.exec(t),ic=m?m[1]:IC[t]||"✨",w=(m?m[2]:t).replace("잡아 던지기","던지기");b.replaceChildren(el("span",{class:"pi",text:ic}),w?el("span",{class:"pt",text:w}):"")};
 new MutationObserver(L=>{const S=new Set();for(const r of L){const b=r.target.closest&&r.target.closest("#tpad button");if(b)S.add(b)}S.forEach(dress)}).observe(pad,{childList:true,subtree:true});pad.querySelectorAll("button").forEach(dress)}

// ---- chat: one-tap phrases ----
{const f=$("chatForm"),q=el("div",{class:"qc"});EMOTES.forEach((t,i)=>q.append(el("button",{type:"button",onclick:()=>{emote(i);closeChat()}},t)));q.addEventListener("pointerdown",e=>e.preventDefault());f.prepend(q)}

// ---- title: friends on both sides of the logo ----
{const deco=()=>{const lg=document.querySelector("#title .logo");if(!lg||lg.querySelector("canvas"))return;const duo=(a,b)=>{const c=el("canvas",{width:224,height:152,"aria-hidden":"true"}),g=c.getContext("2d");g.scale(2,2);for(const[i,x,o]of[[a,4,{}],[b,56,{og:0,vy:-100}]])drawChar(g,Object.assign({x,y:22-(o.vy?6:0),f:1,s:"ok",color:ANI[i].c,hat:i*1e8,eye:0,noLabel:true,name:"a"},o),1.3);return c};lg.prepend(duo(3,15));lg.append(duo(4,10))};
 const _b=buildTitle;buildTitle=function(){_b();deco()};if(!entered)buildTitle()}
document.head.append(el("style",{text:`:root{color-scheme:light}
.kc.slot,button.kc{min-height:44px;min-width:52px;border:3px solid var(--line);border-radius:var(--w2);font-size:16px}.rooms-h .btn,.rf-step .btn{min-width:48px;min-height:46px}
.bind{border:3px solid var(--line);border-radius:var(--w2)}
.bar .tools #btnPanel,.bar .tools #btnPanel .bl{color:var(--ink-l)}.touch.in .bar .tools #btnPanel{background:var(--sun)}
html:not(.in) .tpad{display:none!important}
.optrow>span{min-width:0}#panel .pr-s .optrow>span{min-width:100%}.ppeople .optrow{margin-top:14px;gap:10px}
.crew-t{min-width:0}.mode em,.touch .mode em{left:-4px;right:auto;top:-5px;font:normal 12px Jua,sans-serif;line-height:1.25;background:#fff;color:var(--ink-l);border:2px solid var(--line);border-radius:9px;padding:1px 6px}.mode.on .nw{display:none}
.rs-head h2,.rform h4{font-family:var(--f-disp);font-weight:400;font-size:26px;color:var(--ink-l)}.rform h4{font-size:20px}.rform,.room-row{color:var(--ink-l)}.rooms-h,.rf-l{font-size:17px}.room-card .muted{font-size:17px;text-align:center;padding:10px 0}.rmeta{font-size:15px}.rmeta .rown{font-weight:400}.rs-big .btn small{font-size:15px}
.ctabs{gap:5px}.ctabs button,.touch .ctabs button{padding:4px 9px}
#results .fbrate button{font-size:30px!important}#results .fbrate span{font-size:15px;margin:0}#results .fbrate button .em{margin:0}
.fbcats button,.fbchips button{min-height:46px}.crew{flex-wrap:nowrap;gap:8px}.crew-t{white-space:nowrap;margin-left:2px}.crew .btn.crew-b{padding:4px 9px}
.touch #settings [data-tab="keys"]{display:none}
@media (max-height:520px){.touch #more .sheet{height:auto}.touch #title .title-card{max-height:100%}.touch #title .title-card .btn.sm,.touch .ed-l .btn{min-height:44px;font-size:16px;padding:4px 12px}
 .touch #title .title-card{padding:4px 14px 6px;gap:3px}.touch #title .preview{width:104px;height:104px}.touch #title .picks.big,.touch #title .swatches{max-height:122px}.touch #title .join{gap:2px}.touch #title .join .btn.big.primary{min-height:50px}
 .touch .ctabs button{padding:2px 7px}.touch .crew .btn.crew-b:last-child{display:none}}
`}));
// the strip says just how many are here (봇 count is on the 사람 tab)
{const _r=renderPanel;renderPanel=function(){_r();const t=$("panelBody").querySelector(".crew-t");if(t)t.textContent=`${allPeers().length}명`}}
// tiles are read by their picture now: no two games share one
{const set=(m,i)=>{if(MODES[m])MODES[m].icon=i};set("race","⛰️");set("race2","🦘");if(!entered)buildTitle()}
document.head.append(el("style",{text:`.rotate{background:#cfe4b0;color:var(--ink-l)}.rotate b{color:var(--ink-l)}.rotate small{color:#5b6b48}
@media (max-height:520px){.touch .ctabs{flex-wrap:nowrap;overflow-x:auto;padding:0 2px 5px 0;scrollbar-width:none}.touch .ctabs button{flex:none}
 .touch #title .join{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center}.touch #title .join .btn.big.primary{flex:1 1 55%;width:auto}.touch #title .join .row.center{flex:none}.touch #title .join .row.center .btn.ghost{min-height:48px;font-size:16px;padding:4px 14px}.touch #title .join .row.center:empty{display:none}.touch #title .privacy-note,.touch #title .join .warn{flex:0 0 100%}}
`}));

// ---------- full-bleed stage (2026-12-30): the game fills the window, buttons float in the corners ----------
// Everyone still sees the same 16:9 view (fair for hide & seek); a wider or taller screen gets a blurred copy of the picture around it.
// Lobby: all buttons. During a round: only ☰, beside the picture when there is room, else in the corner with the HUD moved over (HUDR).
document.head.append(el("style",{text:`
body{padding:0;--sl:env(safe-area-inset-left,0px);--sr:env(safe-area-inset-right,0px);--st:env(safe-area-inset-top,0px);--sb:env(safe-area-inset-bottom,0px)}
.wrap,.touch .wrap,.touch.in .wrap{padding:0;display:block;max-width:none}
.stage{position:fixed;inset:0;overflow:hidden}
#cvb{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:blur(16px) brightness(.93);transform:scale(1.08);pointer-events:none}#cvb[hidden]{display:none}
canvas#cv,.touch canvas#cv{position:relative;max-width:none;max-height:none;border:0;border-radius:0;box-shadow:0 0 0 4px var(--line)}
.bar,.touch.in .bar{position:fixed;z-index:9;top:calc(10px + var(--st));left:calc(12px + var(--sl));right:calc(12px + var(--sr));width:auto;min-height:0;padding:0;display:flex;flex-direction:row;flex-wrap:nowrap;align-items:flex-start;gap:8px;pointer-events:none}
.bar>*{pointer-events:auto}.bar h1{display:none}
.tools,.touch.in .bar .tools{margin-left:auto;display:flex;flex-direction:row;gap:8px;order:9}
.tools .ib,.touch.in .bar .tools .ib{width:54px;min-width:54px;height:54px;font-size:27px}
.tools #btnPanel,.touch.in .bar .tools #btnPanel{order:0;width:auto;height:54px;padding:0 18px 0 12px;display:inline-flex;align-items:center;gap:6px;font-size:28px}
.bar .tools #btnPanel{border-radius:var(--w2)!important}
#btnPanel .bl,.touch #btnPanel .bl{display:block;font-size:20px}
.chip,.status{min-height:46px}.touch.in #roomChip{display:block;max-width:190px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:16px;padding:6px 12px}
.touch.in .status{width:auto;flex-direction:row;padding:5px 12px;font-size:16px;gap:7px}
.playing .bar .tools .ib:not(#btnMore),.playing #roomChip,.playing #stat{display:none!important}
.playing #btnMore{opacity:.9}
.log,.touch .log{left:calc(12px + var(--sl))}.log{bottom:calc(14px + var(--sb))}.touch .log{bottom:calc(var(--b,96px) + 30px + var(--sb))}
.toasts{top:calc(74px + var(--st))}
.tpad .lt{left:calc(14px + var(--sl))}.tpad .rt{left:calc(26px + var(--sl) + var(--b))}.tpad .jp{right:calc(14px + var(--sr))}.tpad .gb{right:calc(26px + var(--sr) + var(--b)*1.18)}.tpad .sv{right:calc(14px + var(--sr) + var(--b)*.2)}.tpad .ch{right:calc(26px + var(--sr) + var(--b)*1.3)}
.touch .log{--b:clamp(76px,23vmin,150px)}
.coach{top:calc(76px + var(--st))}
@media (max-height:520px){.tools .ib,.touch.in .bar .tools .ib{width:50px;min-width:50px;height:50px;font-size:25px}.tools #btnPanel,.touch.in .bar .tools #btnPanel{height:50px;padding:0 14px 0 9px;font-size:26px}#btnPanel .bl,.touch #btnPanel .bl{font-size:18px}
 .touch.in .bar{top:calc(7px + var(--st))}.touch .coach{top:calc(62px + var(--st))}.toasts{top:calc(64px + var(--st))}.playing .toasts{top:calc(50px + var(--st))}}
@media (max-width:700px){.touch.in #roomChip{max-width:120px}}
@media (max-height:520px){.mtiles{grid-template-columns:repeat(5,1fr)!important;gap:8px!important}}
`}));
{const st=document.querySelector(".stage"),bg=el("canvas",{id:"cvb",width:320,height:180,"aria-hidden":"true",hidden:true}),bc=bg.getContext("2d"),R=document.documentElement;st.prepend(bg);let gap=0;
 const fit=()=>{const w=innerWidth,h=innerHeight,z=Math.min(w,h*16/9),sx=(w-z)/2,sy=(h-z*9/16)/2;gap=Math.max(sx,sy);bg.hidden=gap<5;
   const b=$("btnMore").offsetWidth||54,cs=getComputedStyle($("tools").parentNode),r=parseFloat(cs.right)||12,t=parseFloat(cs.top)||10;
   HUDR=sx>=b+r+2||sy>=b+t+2?0:Math.ceil(Math.max(0,b+r+8-sx)/(z/W))};
 // the surround: a small copy of the picture, a few times a second is plenty behind the blur
 let last=0;const _r=render;render=function(t,now){_r(t,now);if(gap>=5&&now-last>120){last=now;bc.drawImage(cv,0,0,320,180)}};
 const mode=()=>{const p=G.ph!=="free"&&entered;if(R.classList.contains("playing")!==p){R.classList.toggle("playing",p);fit()}};
 setInterval(mode,200);addEventListener("resize",fit);if(typeof ResizeObserver==="function")new ResizeObserver(fit).observe(st);const _e=enterRoom;enterRoom=function(c){_e(c);setTimeout(fit,50);setTimeout(fit,600)};fit()}
// everything is dressed now: lift the loading cover
requestAnimationFrame(()=>requestAnimationFrame(()=>window.kkBoot&&kkBoot()));
