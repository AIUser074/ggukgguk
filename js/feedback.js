// 피드백: 💬 button in the top bar opens a small sheet (kind → game → chips → short text),
// and the results card gets a one-tap rating row. Both go to the relay as {t:"fb"} / {t:"rate"} and are only logged.
(function(){
const VER=((document.currentScript&&document.currentScript.src.match(/[?&]v=(\d+)/))||[])[1]||"";
const CATS=[
  ["fun","😍","재밌음",["계속 하고 싶음","친구랑 하기 좋음","조작 재밌음","캐릭터 귀여움"],"좋은 점"],
  ["bug","🐞","버그",["멈춤 · 렉","캐릭터 끼임","점수 이상","화면 깨짐","튕김 · 끊김","조작 안 됨"],"어디서 · 어떻게"],
  ["change","🛠","바꿔줘",["너무 어려움","너무 쉬움","너무 김","너무 짧음","봇 너무 셈","규칙 헷갈림"],"바꿀 점"],
  ["idea","💡","새 게임",["레이싱","술래잡기","퀴즈","팀전","협동","탈출","보스전"],"게임 아이디어"],
  ["etc","💬","기타",[],"하고 싶은 말"]];
const RATE=[[4,"😍"],[3,"👍"],[2,"😐"],[1,"👎"]];
let lastErr="",st={cat:null,m:"",chips:new Set()},sendT=0,waitOk=null;
addEventListener("error",e=>{lastErr=String((e&&e.message)||"").slice(0,140)});
addEventListener("unhandledrejection",e=>{lastErr=String((e&&e.reason&&e.reason.message)||e.reason||"").slice(0,140)});
const mk=(t,a,...k)=>{const e=document.createElement(t);for(const [x,v] of Object.entries(a||{})){if(x==="text")e.textContent=v;else if(x.startsWith("on"))e[x]=v;else e.setAttribute(x,v)}for(const c of k)if(c!=null)e.append(c);return e};
const modeName=m=>m&&MODES[m]?(MODES[m].icon?MODES[m].icon+" ":"")+MODES[m].name:"";
let lastM="";
const curMode=()=>typeof G!=="undefined"&&G.m&&G.m!=="lobby"?G.m:lastM;
const dev=()=>`${typeof isTouch==="function"&&isTouch()?"터치":"PC"} ${innerWidth}×${innerHeight}`;

// ---------- sheet ----------
const css=mk("style",{},`
#fbm .sheet{max-width:560px}
#fbm .fbsec{margin:0 0 14px}#fbm .fbsec>h4{margin:0 0 7px;font-size:14px;color:var(--grape-d,#5b3fd1)}
#fbm .fbcats{display:grid;grid-template-columns:repeat(5,1fr);gap:7px}
#fbm .fbcats button{display:flex;flex-direction:column;align-items:center;gap:2px;padding:9px 4px;border:3px solid #000;border-radius:14px;background:#fff;box-shadow:0 3px 0 #000;font-size:13px;color:var(--ink);cursor:pointer}
#fbm .fbcats button b{font-size:24px;line-height:1}
#fbm .fbcats button[aria-pressed="true"]{background:var(--sun,#ffd84d)}
#fbm .fbchips{display:flex;flex-wrap:wrap;gap:6px}
#fbm .fbchips button{padding:5px 11px;border:2px solid #000;border-radius:99px;background:#fff;font-size:13px;color:var(--ink);cursor:pointer}
#fbm .fbchips button[aria-pressed="true"]{background:var(--grape,#7b5cff);color:#fff}
#fbm select,#fbm textarea{width:100%;box-sizing:border-box;border:3px solid #000;border-radius:12px;padding:8px 10px;font:inherit;font-size:15px;background:#fff;color:var(--ink)}
#fbm textarea{height:64px;resize:none}
#fbm .fbrow{display:flex;gap:8px;align-items:stretch}#fbm .fbrow textarea{flex:1}#fbm p.fbnote{margin:-6px 0 0}
#fbm .fbnote{font-size:12px;color:var(--dim,#777)}
#fbm .fbsend{padding:10px 22px;font-size:16px}
#fbm .fbsend:disabled{opacity:.45;cursor:default}
#btnFb{background:#cfeeff}#btnFb:hover{filter:brightness(1.04)}
#results .fbrate{display:flex;align-items:center;justify-content:center;gap:6px;margin-top:10px}
#results .fbrate span{font-size:13px;color:var(--dim-l,#666);margin-right:2px}
#results .fbrate button{font-size:24px;line-height:1;padding:5px 8px;border:3px solid #000;border-radius:12px;background:#fff;box-shadow:0 3px 0 #000;cursor:pointer}
#results .fbrate button:hover{transform:translateY(-1px)}
#results .fbrate.done button{opacity:.35;box-shadow:none}#results .fbrate.done button.on{opacity:1;background:var(--sun,#ffd84d)}
@media (max-height:520px){#fbm .fbcats button{flex-direction:row;justify-content:center;gap:4px;padding:5px 2px;font-size:12px}#fbm .fbcats button b{font-size:17px}#fbm .fbsec{margin-bottom:8px}#fbm .fbsec>h4{display:none}#fbm textarea{height:44px}#fbm select{padding:5px 8px}#fbm p.fbnote{display:none}}
`);
document.head.append(css);

const sheet=mk("div",{class:"modal",id:"fbm",hidden:""},mk("div",{class:"sheet",role:"dialog","aria-label":"피드백"},
  mk("header",{},mk("h2",{text:"💬 피드백"}),mk("button",{class:"x","aria-label":"닫기",text:"✕",onclick:()=>closeFb()})),
  mk("div",{class:"sheet-body",id:"fbBody"})));
document.body.append(sheet);
sheet.addEventListener("pointerdown",e=>{if(e.target===sheet)closeFb()});

function render(){
  const b=document.getElementById("fbBody");b.textContent="";
  const cats=mk("div",{class:"fbcats"});
  for(const [k,ic,l] of CATS)cats.append(mk("button",{"aria-pressed":String(st.cat===k),onclick:()=>{if(st.cat!==k){st.cat=k;st.chips.clear()}render()}},mk("b",{text:ic}),mk("span",{text:l})));
  b.append(mk("div",{class:"fbsec"},mk("h4",{text:"종류"}),cats));
  if(!st.cat){b.append(mk("p",{class:"fbnote",text:"버그 · 바꿀 점 · 새 게임 아이디어 · 재밌는 점"}));return}
  const C=CATS.find(c=>c[0]===st.cat);
  if(st.cat!=="idea"){
    const sel=mk("select",{"aria-label":"게임",onchange:e=>{st.m=e.target.value}});
    sel.append(mk("option",{value:"",text:"게임 전체 · 대기실"}));
    const ord=MODE_ORDER.filter((m,i,a)=>MODES[m]&&a.indexOf(m)===i);
    for(const m of ord)sel.append(mk("option",{value:m,text:modeName(m)}));
    sel.value=st.m&&MODES[st.m]?st.m:"";
    b.append(mk("div",{class:"fbsec"},mk("h4",{text:"게임"}),sel));
  }
  if(C[3].length){const ch=mk("div",{class:"fbchips"});
    for(const c of C[3])ch.append(mk("button",{"aria-pressed":String(st.chips.has(c)),onclick:e=>{st.chips.has(c)?st.chips.delete(c):st.chips.add(c);e.currentTarget.setAttribute("aria-pressed",String(st.chips.has(c)));sync()}},c));
    b.append(mk("div",{class:"fbsec"},mk("h4",{text:st.cat==="idea"?"장르 (여러 개)":"고르기 (여러 개)"}),ch))}
  const ta=mk("textarea",{maxlength:"100",placeholder:`${C[4]} (100자)`,id:"fbText",oninput:sync});
  ta.addEventListener("keydown",e=>e.stopPropagation());
  b.append(mk("div",{class:"fbsec fbrow"},ta,mk("button",{class:"btn primary fbsend",id:"fbSend",onclick:send,text:"보내기"})));
  b.append(mk("p",{class:"fbnote",text:"이름 · 학교 · 전화번호 금지"}));
  sync();
}
function sync(){const s=document.getElementById("fbSend");if(!s)return;const t=(document.getElementById("fbText")||{}).value||"";
  s.disabled=!st.cat||(st.cat!=="fun"&&!t.trim()&&!st.chips.size)||Date.now()-sendT<8000}
function send(){
  if(!st.cat||Date.now()-sendT<8000)return;
  let text=((document.getElementById("fbText")||{}).value||"").trim().slice(0,100);
  if(typeof CZ!=="undefined"&&CZ.hit(text))text=censor(text);
  const msg={t:"fb",fb:{cat:st.cat,m:st.cat==="idea"?null:(st.m||null),chips:[...st.chips],text,n:typeof me!=="undefined"?me.name:"",
    ctx:{ph:typeof G!=="undefined"?G.ph:null,r:typeof G!=="undefined"?G.r:null,v:VER,dev:dev(),err:st.cat==="bug"?lastErr:""}}};
  const ok=typeof window.kkSendRaw==="function"&&window.kkSendRaw(msg);
  if(!ok){toast("⚠ 전송 실패 · 연결 확인");return}
  sendT=Date.now();clearTimeout(waitOk);waitOk=setTimeout(()=>toast("⚠ 전송 실패 · 잠시 후 다시"),5000);
  const s=document.getElementById("fbSend");if(s){s.disabled=true;s.textContent="보내는 중"}
}
window.kkFbOk=()=>{clearTimeout(waitOk);toast("✓ 피드백 전송 · 고마워");st={cat:null,m:curMode(),chips:new Set()};closeFb()};
function openFb(cat){if(typeof closeModals==="function")closeModals();st={cat:cat||null,m:curMode(),chips:new Set()};sheet.hidden=false;render()}
function closeFb(){sheet.hidden=true;try{cv.focus()}catch(e){}}
window.openFeedback=openFb;

// the sheet counts as a modal: game keys stop, Esc closes it
const _open=uiModalOpen;uiModalOpen=function(){return !sheet.hidden||_open()};
const _close=closeModals;closeModals=function(){sheet.hidden=true;return _close()};

// top-bar button, next to ❓
const help=document.getElementById("btnHelp");
if(help){const bt=mk("button",{class:"ib",id:"btnFb",title:"피드백 · 버그 · 아이디어","aria-label":"피드백",text:"💬",onclick:()=>sheet.hidden?openFb():closeFb()});help.after(bt)}

// ---------- results: one-tap rating ----------
let rKey="";
const card=document.querySelector("#results .card");
const row=mk("div",{class:"fbrate",hidden:""},mk("span",{text:"평가"}));
const rb=RATE.map(([v,e])=>{const b=mk("button",{"aria-label":e,text:e,onclick:()=>rate(v,b)});row.append(b);return b});
if(card)card.insertBefore(row,document.getElementById("resFoot"));
function rate(v,btn){if(row.classList.contains("done")||!rKey)return;
  const [m,r]=rKey.split("|");if(!(typeof window.kkSendRaw==="function"&&window.kkSendRaw({t:"rate",m,r:+r,v,pt:G.pt&&G.pt.on?`${G.pt.i}/${G.pt.n}`:null})))return;
  row.classList.add("done");btn.classList.add("on");try{sessionStorage.setItem("kk-rated",rKey)}catch(e){}}
const _rr=renderResults;renderResults=function(){_rr();if(G.m&&G.m!=="lobby")lastM=G.m;
  const show=G.ph==="end"&&G.res&&G.m&&G.m!=="lobby"&&!(G.pt&&G.pt.fin)&&typeof window.kkSendRaw==="function";
  if(!show){row.hidden=true;return}
  const k=`${G.m}|${G.r}`;if(k!==rKey){rKey=k;let done=false;try{done=sessionStorage.getItem("kk-rated")===k}catch(e){}
    row.classList.toggle("done",done);rb.forEach(b=>b.classList.remove("on"))}
  row.hidden=false};
})();
