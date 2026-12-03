"use strict";
// ---------- DOM: title screen, room menu, settings, toasts, chat, touch pad ----------
const $=id=>document.getElementById(id);
function el(tag,props,...kids){const e=document.createElement(tag);if(props)for(const k in props){if(k==="class")e.className=props[k];else if(k==="text")e.textContent=props[k];else if(k.startsWith("on"))e.addEventListener(k.slice(2),props[k]);else if(props[k]!==false&&props[k]!=null)e.setAttribute(k,props[k]===true?"":props[k])}for(const c of kids)if(c!=null)e.append(c);return e}

// ---- status line / toasts / chat log ----
function uiStatus(){
  const dot=$("dot"),st=$("statusText");if(!dot)return;
  dot.classList.toggle("on",connected);
  if(!entered){st.textContent="입장 전";return}
  const ping=room&&room.ping?room.ping():0;
  const mode=G.m==="lobby"?"대기실":`${MODES[G.m].icon} ${MODES[G.m].name}`;
  st.textContent=!room?"연결 실패 — 새로고침해봐":!connected?"연결 중…":`${others.size+1}명 · ${mode}`+(ping?` · 핑 ${ping}ms`:"");
}
function toast(msg){
  const box=$("toasts");if(!box)return;
  const t=el("div",{class:"toast",text:msg});box.append(t);
  setTimeout(()=>t.classList.add("bye"),2600);setTimeout(()=>t.remove(),3000);
  while(box.children.length>4)box.firstChild.remove();
}
function addLog(name,color,text){
  const log=$("log");const b=el("b",{text:name});b.style.color=color;
  log.append(el("li",null,b," "+text));while(log.children.length>6)log.firstChild.remove();
}
function openChat(){const f=$("chatForm");f.hidden=false;keys.left=keys.right=keys.jump=false;const i=$("chatIn");i.value="";i.focus()}
function closeChat(){$("chatForm").hidden=true;$("chatIn").blur();cv.focus()}

// ---- modals ----
function uiModalOpen(){return !$("panel").hidden||!$("settings").hidden}
function closeModals(){$("panel").hidden=true;$("settings").hidden=true;keyCapture=null;cv.focus()}
function uiEscape(){
  if(!$("chatForm").hidden){closeChat();return true}
  if(uiModalOpen()){closeModals();return true}
  if(entered){openSettings();return true}
  return false;
}
function uiTogglePanel(){if(!$("panel").hidden){closeModals();return}closeModals();$("panel").hidden=false;panelKey="";renderPanel()}
function openSettings(tab){closeModals();$("settings").hidden=false;renderSettings(tab||setTab)}

// ---- character editor (title screen + settings) ----
function charEditor(){
  const pv=el("canvas",{width:160,height:150,class:"preview","aria-label":"캐릭터 미리보기"});
  const name=el("input",{class:"name-in",maxlength:10,autocomplete:"off",spellcheck:"false","aria-label":"닉네임",value:me.name});
  name.addEventListener("input",()=>{me.name=clean(name.value)||"익명";store("kk-name",me.name);pushPresence(true);uiDirty()});
  name.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();name.blur()}});
  const sw=el("div",{class:"swatches",role:"group","aria-label":"몸 색"});
  COLORS.forEach(c=>{const b=el("button",{class:"swatch","aria-label":"색 "+c,"aria-pressed":String(c===me.color),onclick:()=>{me.color=c;store("kk-color",c);[...sw.children].forEach(x=>x.setAttribute("aria-pressed",String(x===b)));pushPresence(true)}});b.style.background=c;sw.append(b)});
  const picker=(label,list,get,set)=>{
    const v=el("span",{class:"pick-v",text:list[get()]});
    const step=d=>{set((get()+d+list.length)%list.length);v.textContent=list[get()];pushPresence(true)};
    return el("div",{class:"pick"},el("span",{class:"pick-l",text:label}),el("button",{class:"btn sm",onclick:()=>step(-1),"aria-label":label+" 이전"},"◀"),v,el("button",{class:"btn sm",onclick:()=>step(1),"aria-label":label+" 다음"},"▶"));
  };
  const hat=picker("모자",HATS,()=>me.hat,v=>{me.hat=v;store("kk-hat",v)});
  const eye=picker("눈",EYES,()=>me.eye,v=>{me.eye=v;store("kk-eye",v)});
  const g=pv.getContext("2d");
  let started=false;
  (function loop(){if(!pv.isConnected){if(started)return;requestAnimationFrame(loop);return}started=true;const t=performance.now()/1000;g.clearRect(0,0,160,150);
    g.save();g.translate(80-PW/2*1.6,138-PH*1.6);g.scale(1.6,1.6);
    drawChar(g,{x:0,y:Math.sin(t*3)*2,f:Math.sin(t*.8)>0?1:-1,s:"ok",color:me.color,hat:me.hat,eye:me.eye,name:"",noLabel:true,moving:false},t);g.restore();requestAnimationFrame(loop)})();
  return el("div",{class:"editor"},pv,el("div",{class:"editor-r"},el("label",{class:"lbl",text:"닉네임"}),name,el("label",{class:"lbl",text:"몸 색"}),sw,hat,eye));
}

// ---- title screen ----
function buildTitle(){
  const box=$("titleEditor");box.textContent="";box.append(charEditor());
  const j=$("joinBox");j.textContent="";
  let msg=null;try{msg=sessionStorage.getItem("kk-msg");sessionStorage.removeItem("kk-msg")}catch(e){}
  if(msg)j.append(el("p",{class:"warn",text:msg}));
  const code=roomCode(decodeURIComponent(location.hash.slice(1)));
  const go=c=>enterRoom(roomCode(c)||"main");
  if(code){
    j.append(el("button",{class:"btn big primary",onclick:()=>go(code)},`🚪 「${code}」 방 입장`));
    j.append(el("button",{class:"btn ghost",onclick:()=>{history.replaceState(null,"",location.pathname+location.search);buildTitle()}},"다른 방으로"));
  }else{
    j.append(el("button",{class:"btn big primary",onclick:()=>go("main")},"⚡ 빠른 입장 (기본방)"));
    j.append(el("button",{class:"btn big",onclick:()=>go(Math.random().toString(36).slice(2,7))},"✨ 새 방 만들기"));
    const inp=el("input",{class:"code-in",placeholder:"방 코드",maxlength:24,autocomplete:"off","aria-label":"방 코드"});
    inp.addEventListener("keydown",e=>{if(e.key==="Enter")go(inp.value)});
    j.append(el("div",{class:"row"},inp,el("button",{class:"btn",onclick:()=>go(inp.value)},"입장")));
  }
}
function enterRoom(code){
  ROOM=code;history.replaceState(null,"","#"+code);
  entered=true;$("title").hidden=true;$("roomCode").textContent=code;$("roomChip").hidden=false;$("tools").hidden=false;
  me.x=200+Math.random()*880;me.y=100;
  uiStatus();renderHelp();cv.focus();
  initRoom();
}

// ---- room menu ----
let panelKey="",dirty=true;
function uiDirty(){dirty=true}
function renderPanel(){
  const body=$("panelBody");if($("panel").hidden)return;
  const key=JSON.stringify([isHost,hostPeer,G.m,G.ph,G.sel,G.opt,G.tm,G.lk,allPeers().map(p=>[p,peerName(p),peerColor(p)])]);
  if(key===panelKey)return;panelKey=key;
  body.textContent="";
  // game
  const sec1=el("section",{class:"psec"},el("h3",{text:"게임"}));
  if(G.ph!=="free"){
    sec1.append(el("p",{class:"now",text:`지금: ${MODES[G.m].icon} ${MODES[G.m].name} ${G.ph==="end"?"결과 보는 중":"진행 중"}`}));
    if(isHost)sec1.append(el("button",{class:"btn danger",onclick:()=>{hostToLobby();closeModals()}},"⏹ 게임 끝내고 대기실로"));
    else sec1.append(el("p",{class:"muted",text:"방장이 게임을 끝낼 수 있어"}));
  }else{
    const grid=el("div",{class:"modes"});
    for(const m of MODE_ORDER){const d=MODES[m];
      grid.append(el("button",{class:"mode"+(G.sel===m?" on":""),disabled:!isHost,"aria-pressed":String(G.sel===m),onclick:()=>hostSelect(m)},
        el("span",{class:"mi",text:d.icon}),el("b",{text:d.name}),el("small",{text:d.desc}),d.min>1?el("em",{text:`${d.min}명 이상`}):null))}
    sec1.append(grid);
    const d=MODES[G.sel];
    for(const o of d.opts){const seg=el("div",{class:"seg",role:"group","aria-label":o.label});
      for(const v of o.vals)seg.append(el("button",{class:G.opt[o.k]===v?"on":"",disabled:!isHost,onclick:()=>hostOpt(o.k,v)},o.fmt(v)));
      sec1.append(el("div",{class:"optrow"},el("span",{text:o.label}),seg))}
    if(isHost){const n=allPeers().length;const ok=n>=d.min;
      sec1.append(el("button",{class:"btn big primary",disabled:!ok,onclick:()=>{hostStart();closeModals()}},ok?`▶ ${d.icon} ${d.name} 시작`:`${d.min}명 이상 있어야 해 (지금 ${n}명)`))}
    else sec1.append(el("p",{class:"muted",text:"종목이랑 시작은 방장이 정해"}));
  }
  body.append(sec1);
  // teams
  const sec2=el("section",{class:"psec"},el("h3",{text:"팀 "},el("small",{text:"축구·농구에서 써"})));
  const cols=el("div",{class:"teams"});
  for(const t of [0,1]){
    const col=el("div",{class:"team t"+t},el("b",{text:TEAMNAME[t]+"팀"}));
    for(const p of allPeers())if((G.tm[p]|0)===t&&G.tm[p]!==undefined){
      const row=el("div",{class:"tp"},el("i",{style:`background:${peerColor(p)}`}),el("span",{text:peerName(p)+(p===myPeer?" (나)":"")}));
      if(isHost&&p!==myPeer)row.append(el("button",{class:"btn xs",onclick:()=>hostSetTeam(p,1-t),title:"다른 팀으로"},"⇄"));
      col.append(row)}
    if((G.tm[myPeer]|0)!==t||G.tm[myPeer]===undefined)col.append(el("button",{class:"btn sm",disabled:!!G.lk&&!isHost,onclick:()=>isHost?hostSetTeam(myPeer,t):requestTeam(t)},`${TEAMNAME[t]}팀으로`));
    cols.append(col);
  }
  sec2.append(cols);
  if(isHost)sec2.append(el("div",{class:"row"},el("button",{class:"btn",onclick:hostShuffle},"🔀 팀 섞기"),el("button",{class:"btn"+(G.lk?" on":""),onclick:hostLock},G.lk?"🔒 팀 고정됨":"🔓 팀 자유")));
  else if(G.lk)sec2.append(el("p",{class:"muted",text:"🔒 방장이 팀을 고정했어"}));
  body.append(sec2);
  // players
  const sec3=el("section",{class:"psec"},el("h3",{text:`플레이어 ${allPeers().length}명`}));
  for(const p of allPeers()){
    const row=el("div",{class:"pl"},el("i",{style:`background:${peerColor(p)}`}),el("span",{class:"pn",text:(p===hostPeer?"👑 ":"")+peerName(p)+(p===myPeer?" (나)":"")}));
    if(isHost&&p!==myPeer)row.append(el("button",{class:"btn xs",onclick:()=>hostGive(p)},"방장 주기"),el("button",{class:"btn xs danger",onclick:()=>{if(confirmKick===p){hostKick(p);confirmKick=null}else{confirmKick=p;panelKey="";renderPanel()}}},confirmKick===p?"진짜 강퇴?":"강퇴"));
    sec3.append(row);
  }
  body.append(sec3);
}
let confirmKick=null;

// ---- settings ----
let setTab="char";
function renderSettings(tab){
  setTab=tab;const body=$("setBody");body.textContent="";
  document.querySelectorAll("#settings .tabs button").forEach(b=>b.setAttribute("aria-selected",String(b.dataset.tab===tab)));
  if(tab==="char"){body.append(charEditor());return}
  if(tab==="keys"){
    body.append(el("p",{class:"muted",text:"칸을 누르고 새 키를 눌러. Backspace는 지우기, Esc는 취소. 마우스: 좌클릭 밀치기 · 우클릭 잡기(농구는 꾹 눌러 슛)"}));
    const tbl=el("div",{class:"keys"});
    for(const a in DEFAULT_KEYS){
      const row=el("div",{class:"krow"},el("span",{text:ACTION_NAMES[a]}));
      for(const i of [0,1]){
        const b=el("button",{class:"key",text:keyLabel(KEYS[a][i])});
        b.addEventListener("click",()=>{
          document.querySelectorAll(".key.wait").forEach(x=>x.classList.remove("wait"));
          b.classList.add("wait");b.textContent="키 입력…";
          keyCapture=e=>{
            keyCapture=null;b.classList.remove("wait");
            if(e.key==="Escape"){b.textContent=keyLabel(KEYS[a][i]);return}
            const code=e.code==="Backspace"?"":e.code;
            if(code)for(const k in KEYS)KEYS[k]=KEYS[k].map(c=>c===code?"":c); // a key does one thing
            KEYS[a][i]=code;saveKeys();renderSettings("keys");renderHelp();
          };
        });
        row.append(b);
      }
      tbl.append(row);
    }
    body.append(tbl,el("button",{class:"btn",onclick:()=>{KEYS=JSON.parse(JSON.stringify(DEFAULT_KEYS));saveKeys();renderSettings("keys");renderHelp()}},"기본값으로"));
    return;
  }
  // etc
  const op=el("input",{type:"range",min:"0.15",max:"0.9",step:"0.05",value:String(touchOpacity)});
  op.addEventListener("input",()=>{touchOpacity=+op.value;store("kk-tpo",op.value);applyTouchOpacity()});
  body.append(el("label",{class:"optrow"},el("span",{text:"모바일 버튼 투명도"}),op));
  body.append(el("div",{class:"row"},el("button",{class:"btn",onclick:copyLink},"🔗 방 링크 복사"),el("button",{class:"btn danger",onclick:()=>leaveRoom()},"🚪 방 나가기")));
}
function copyLink(){
  const url=location.href;
  (navigator.clipboard?navigator.clipboard.writeText(url):Promise.reject()).then(()=>toast("링크 복사했어! 친구한테 보내"),()=>{prompt("이 링크를 복사해",url)});
}
function renderHelp(){
  const k=a=>keyLabel(KEYS[a][0])+(KEYS[a][1]?"/"+keyLabel(KEYS[a][1]):"");
  $("help").textContent=`${k("left")} ${k("right")} 이동 · ${k("jump")} 점프 · 좌클릭/${k("shove")} 밀치기 · 우클릭/${k("grab")} 잡기·던지기 · ${k("chat")} 채팅 · ${k("panel")} 방 메뉴 · Esc 설정 · 머리 위로 떨어지면 꾹!`;
}

// ---- results ----
let resKey="";
function renderResults(){
  const show=G.ph==="end"&&G.res;const box=$("results");
  if(!show){box.hidden=true;resKey="";return}
  const key=JSON.stringify(G.res);
  if(key!==resKey){resKey=key;$("resTitle").textContent=clean(G.res.t,40);const ol=$("resList");ol.textContent="";
    (G.res.l||[]).slice(0,12).forEach((r,i)=>ol.append(el("li",{class:i===0?"first":""},el("span",{text:clean(r.n,14)}),el("b",{text:clean(r.v,16)}))));
    if(G.res.l&&G.res.l.length&&!G.res.l[0].n.includes("팀"))confetti(W/2,H/2)}
  box.hidden=false;
  $("resFoot").textContent=`${Math.max(0,Math.ceil((G.end-Date.now())/1000))}초 뒤 대기실로`;
}

// ---- touch pad: drives the same actions as the keyboard; slide between ◀ ▶ to switch ----
let touchOpacity=+(store("kk-tpo")||0.4);
function applyTouchOpacity(){document.documentElement.style.setProperty("--tpo",String(touchOpacity))}
function initTouch(){
  if(navigator.maxTouchPoints>0||matchMedia("(pointer:coarse)").matches)document.documentElement.classList.add("touch");
  applyTouchOpacity();
  const pad=$("tpad"),held=new Map();
  const down=b=>{b.classList.add("down");press(b.dataset.a,true)};
  const up=b=>{b.classList.remove("down");press(b.dataset.a,false)};
  pad.addEventListener("pointerdown",e=>{const b=e.target.closest("button");if(!b)return;e.preventDefault();held.set(e.pointerId,b);down(b)});
  pad.addEventListener("pointermove",e=>{
    const cur=held.get(e.pointerId);if(!cur||!cur.dataset.slide)return;
    const t=document.elementFromPoint(e.clientX,e.clientY),b=t&&t.closest?t.closest("#tpad button"):null;
    if(b&&b!==cur&&b.dataset.slide){up(cur);held.set(e.pointerId,b);down(b)}
  });
  const end=e=>{const b=held.get(e.pointerId);if(b){up(b);held.delete(e.pointerId)}};
  pad.addEventListener("pointerup",end);pad.addEventListener("pointercancel",end);
  pad.addEventListener("contextmenu",e=>e.preventDefault());
}

function uiInit(){
  buildTitle();renderHelp();initTouch();
  $("roomChip").addEventListener("click",copyLink);
  $("btnPanel").addEventListener("click",uiTogglePanel);
  $("btnSettings").addEventListener("click",()=>openSettings());
  document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",closeModals));
  document.querySelectorAll(".modal").forEach(m=>m.addEventListener("pointerdown",e=>{if(e.target===m)closeModals()}));
  document.querySelectorAll("#settings .tabs button").forEach(b=>b.addEventListener("click",()=>renderSettings(b.dataset.tab)));
  $("chatForm").addEventListener("submit",e=>{e.preventDefault();say($("chatIn").value);closeChat()});
  $("chatIn").addEventListener("keydown",e=>{if(e.key==="Escape"){e.preventDefault();e.stopPropagation();closeChat()}});
  setInterval(()=>{if(dirty){dirty=false;renderPanel()}renderResults()},200);
}
