"use strict";
// ---------- DOM: title, game menu, settings, keyboard map, tutorial, toasts, chat, touch pad ----------
const $=id=>document.getElementById(id);
function el(tag,props,...kids){const e=document.createElement(tag);if(props)for(const k in props){if(k==="class")e.className=props[k];else if(k==="text")e.textContent=props[k];else if(k.startsWith("on"))e.addEventListener(k.slice(2),props[k]);else if(props[k]!==false&&props[k]!=null)e.setAttribute(k,props[k]===true?"":props[k])}for(const c of kids)if(c!=null)e.append(c);return e}
const isTouch=()=>document.documentElement.classList.contains("touch");

// ---- status chip / toasts / chat log ----
function uiStatus(){
  const st=$("statusText"),dot=$("dot");if(!st)return;
  if(!entered)return;
  const ping=room&&room.ping?room.ping():0;
  dot.className="dot "+(!connected?"bad":ping>160?"bad":ping>80?"mid":"ok");
  $("stat").title=connected?`연결됨 · 핑 ${ping||"?"}ms`:"연결 중…";
  st.textContent=!room?"연결 실패":!connected?"연결 중…":`👥 ${[...others.keys()].filter(id=>!peerStale(id)).length+1}`+(G.m!=="lobby"?`  ${MODES[G.m].icon}`:"");
}
function toast(msg){
  const box=$("toasts");if(!box)return;
  const t=el("div",{class:"toast",text:msg});box.append(t);
  setTimeout(()=>t.classList.add("bye"),2400);setTimeout(()=>t.remove(),2800);
  while(box.children.length>3)box.firstChild.remove();
}
function addLog(name,color,text){
  const log=$("log");const b=el("b",{text:name});b.style.color=color;
  const li=el("li",null,b," "+text);log.append(li);setTimeout(()=>li.classList.add("old"),7000);while(log.children.length>6)log.firstChild.remove();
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

// ---- keycaps, mouse icon, keyboard map ----
function kc(code){return el("kbd",{class:"kc",text:keyLabel(code)})}
function mouseIcon(btn){ // a little mouse with the left or right button lit
  return el("span",{class:"mi-mouse "+(btn==="L"?"l":"r"),title:btn==="L"?"마우스 왼쪽":"마우스 오른쪽"},el("i"),el("i"));
}
const KB_ROWS=[
  ["Escape","Digit1","Digit2","Digit3","Digit4","Digit5","Digit6","Digit7","Digit8","Digit9","Digit0"],
  ["Tab","KeyQ","KeyW","KeyE","KeyR","KeyT","KeyY","KeyU","KeyI","KeyO","KeyP"],
  ["KeyA","KeyS","KeyD","KeyF","KeyG","KeyH","KeyJ","KeyK","KeyL","Enter"],
  ["ShiftLeft","KeyZ","KeyX","KeyC","KeyV","KeyB","KeyN","KeyM"],
  ["Space"]];
const KB_ARROWS=[["","ArrowUp",""],["ArrowLeft","ArrowDown","ArrowRight"]];
function keyEl(code){
  const w=code==="Space"?"space":["Tab","Enter","ShiftLeft","Escape"].includes(code)?"wide":"";
  return el("span",{class:"kk"+(w?" "+w:""),"data-code":code},el("b",{text:keyLabel(code)}),el("i"));
}
function keyboardEl(compact){
  const main=el("div",{class:"kb-main"});
  for(const row of KB_ROWS){const r=el("div",{class:"kb-row"});for(const c of row)r.append(keyEl(c));main.append(r)}
  const arr=el("div",{class:"kb-arrows"});
  for(const row of KB_ARROWS){const r=el("div",{class:"kb-row"});for(const c of row)r.append(c?keyEl(c):el("span",{class:"kk gap"}));arr.append(r)}
  const mouse=el("div",{class:"kb-mouse"},el("span",{class:"mb","data-btn":"L"},el("i",{text:ACTION_ICONS.shove})),el("span",{class:"mb","data-btn":"R"},el("i",{text:ACTION_ICONS.grab})));
  const k=el("div",{class:"kb"+(compact?" compact":"")},main,el("div",{class:"kb-side"},arr,mouse));
  paintKeyboard(k);return k;
}
// colour every key by the action bound to it; `lit` = keys/mouse buttons to make glow (others dim)
function paintKeyboard(k,lit){
  for(const e of k.querySelectorAll(".kk[data-code]")){
    const a=e.dataset.code==="Escape"?"esc":actionFor(e.dataset.code);
    e.dataset.a=a||"";e.querySelector("i").textContent=a?ACTION_ICONS[a]:"";
    e.classList.toggle("glow",!!lit&&lit.has(e.dataset.code));e.classList.toggle("dim",!!lit&&!lit.has(e.dataset.code));
  }
  for(const b of k.querySelectorAll(".mb")){b.classList.toggle("glow",!!lit&&lit.has("Mouse"+b.dataset.btn));b.classList.toggle("dim",!!lit&&!lit.has("Mouse"+b.dataset.btn))}
}
// pressed keys light up on any keyboard map on screen
addEventListener("keydown",e=>{for(const k of document.querySelectorAll(`.kk[data-code="${e.code}"]`))k.classList.add("down")},true);
addEventListener("keyup",e=>{for(const k of document.querySelectorAll(`.kk[data-code="${e.code}"]`))k.classList.remove("down")},true);
addEventListener("pointerdown",e=>{if(e.pointerType==="mouse")for(const b of document.querySelectorAll(`.mb[data-btn="${e.button===2?"R":"L"}"]`))b.classList.add("down")},true);
addEventListener("pointerup",e=>{if(e.pointerType==="mouse")for(const b of document.querySelectorAll(".mb.down"))b.classList.remove("down")},true);

// ---- character editor: pick by looking, not by reading ----
function thumb(draw){const c=el("canvas",{width:56,height:56});draw(c.getContext("2d"));return c}
function charEditor(){
  const pv=el("canvas",{width:170,height:160,class:"preview","aria-label":"내 캐릭터"});
  const name=el("input",{class:"name-in",maxlength:10,autocomplete:"off",spellcheck:"false","aria-label":"닉네임",placeholder:"닉네임",value:me.name});
  name.addEventListener("input",()=>{me.name=clean(name.value)||"익명";store("kk-name",me.name);pushPresence(true);uiDirty()});
  name.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();name.blur()}});
  const sw=el("div",{class:"swatches",role:"group","aria-label":"색"});
  const hats=el("div",{class:"picks",role:"group","aria-label":"모자"}),eyes=el("div",{class:"picks",role:"group","aria-label":"눈"});
  const mini=(g,hat,eye)=>{g.clearRect(0,0,56,56);g.save();g.translate(28-PW/2*.82,54-PH*.82);g.scale(.82,.82);drawChar(g,{x:0,y:0,f:1,s:"ok",color:me.color,hat,eye,noLabel:true},1);g.restore()};
  const fill=()=>{
    hats.textContent="";HATS.forEach((h,i)=>hats.append(el("button",{class:"pk","aria-label":h,title:h,"aria-pressed":String(me.hat===i),onclick:()=>{me.hat=i;store("kk-hat",i);pushPresence(true);fill()}},thumb(g=>mini(g,i,me.eye)))));
    eyes.textContent="";EYES.forEach((n,i)=>eyes.append(el("button",{class:"pk","aria-label":n,title:n,"aria-pressed":String(me.eye===i),onclick:()=>{me.eye=i;store("kk-eye",i);pushPresence(true);fill()}},thumb(g=>{g.clearRect(0,0,56,56);g.save();g.translate(28-6*2.2,30);g.scale(2.2,2.2);g.fillStyle=me.color;roundRect(g,-14,-14,44,26,8);g.fill();drawEyes(g,i,1,"ok",0);g.restore()}))));
    sw.textContent="";COLORS.forEach(c=>{const b=el("button",{class:"swatch","aria-label":"색","aria-pressed":String(c===me.color),onclick:()=>{me.color=c;store("kk-color",c);pushPresence(true);fill()}});b.style.background=c;sw.append(b)});
  };
  fill();
  const g=pv.getContext("2d");let started=false;
  (function loop(){if(!pv.isConnected){if(started)return;requestAnimationFrame(loop);return}started=true;const t=performance.now()/1000;g.clearRect(0,0,170,160);
    g.save();g.translate(85-PW/2*1.7,150-PH*1.7);g.scale(1.7,1.7);
    drawChar(g,{x:0,y:Math.sin(t*3)*2,f:Math.sin(t*.8)>0?1:-1,s:"ok",color:me.color,hat:me.hat,eye:me.eye,noLabel:true},t);g.restore();requestAnimationFrame(loop)})();
  return el("div",{class:"editor"},el("div",{class:"ed-l"},pv,name),el("div",{class:"ed-r"},sw,hats,eyes));
}

// ---- title screen ----
// open rooms on the title screen: the relay keeps a list (people, what they're playing, 🔒 = needs a password)
const KK_HTTP=()=>{const q=new URLSearchParams(location.search).get("server");const s=q&&/^wss?:\/\//.test(q)?q:(window.KK_SERVER||"");return s.replace(/^ws/,"http").replace(/\/$/,"")};
let roomListT=0;
function setRoomPw(code,pw){try{if(pw)sessionStorage.setItem("kk-pw",JSON.stringify({room:code,pw}));else sessionStorage.removeItem("kk-pw")}catch(e){}}
window.kkDenied=why=>{try{sessionStorage.removeItem("kk-new");sessionStorage.setItem("kk-msg",why==="full"?"🚪 인원 초과":why==="need"?"🔒 비밀번호 필요":"🔒 비밀번호 틀림");sessionStorage.setItem("kk-needpw",ROOM||"")}catch(e){}setRoomPw(null);location.reload()};
// make a room, Among Us style: a name, how many can come in, an optional password. Used on the title screen and in the room menu.
function newRoomCode(){return Math.random().toString(36).slice(2,7)}
function roomForm(go,{compact}={}){
  let max=8;const nm=el("input",{class:"code-in",placeholder:`${(me&&me.name)||"우리"}의 방`,maxlength:16,autocomplete:"off","aria-label":"방 이름"});
  const cnt=el("b",{class:"rf-n",text:max+"명"}),step=d=>{max=Math.max(2,Math.min(24,max+d));cnt.textContent=max+"명"};
  const pw=el("input",{class:"code-in",type:"password",placeholder:"비밀번호 (비우면 누구나)",maxlength:32,autocomplete:"off","aria-label":"비밀번호"});
  const make=()=>{const code=newRoomCode(),name=(nm.value.trim()||nm.placeholder).slice(0,16),p=pw.value.trim();
    try{sessionStorage.setItem("kk-new",JSON.stringify({room:code,name,max,pw:p}));if(p)sessionStorage.setItem("kk-pw",JSON.stringify({room:code,pw:p}));else sessionStorage.removeItem("kk-pw")}catch(e){}go(code)};
  for(const i of [nm,pw])i.addEventListener("keydown",e=>{e.stopPropagation();if(e.key==="Enter")make()});
  return el("div",{class:"rform"+(compact?" compact":"")},
    el("label",{class:"rf-l"},el("span",{text:"방 이름"}),nm),
    el("div",{class:"rf-l"},el("span",{text:"인원"}),el("div",{class:"rf-step"},el("button",{class:"btn sm",onclick:()=>step(-1),"aria-label":"한 명 줄이기"},"−"),cnt,el("button",{class:"btn sm",onclick:()=>step(1),"aria-label":"한 명 늘리기"},"＋"))),
    el("label",{class:"rf-l"},el("span",{text:"🔒 비밀번호"}),pw),
    el("button",{class:"btn big primary",onclick:make},"방 만들기"))}
// the room's settings as the relay last told us (name, cap, 🔒, owner)
const roomCfg=()=>window.kkRoomCfg||{name:ROOM==="main"?"기본방":"",max:24,lock:false,owner:null};
const roomTitle=()=>{const c=roomCfg();return c.name||(ROOM==="main"?"기본방":ROOM)};
const humans=()=>allPeers().filter(p=>!(typeof isBot==="function"&&isBot(p))).length;
addEventListener("kkcfg",()=>{const rc=$("roomCode");if(rc)rc.textContent=(roomCfg().lock?"🔒 ":"")+roomTitle();if(typeof panelKey!=="undefined")panelKey="";if(typeof uiDirty==="function")uiDirty()});
function buildTitle(){
  const box=$("titleEditor");box.textContent="";box.append(charEditor());
  const j=$("joinBox");j.textContent="";
  // read once per page load: the title is rebuilt more than once and the note must survive that
  if(!window.__kkT){window.__kkT={msg:null,needPw:""};try{window.__kkT.msg=sessionStorage.getItem("kk-msg");sessionStorage.removeItem("kk-msg");window.__kkT.needPw=sessionStorage.getItem("kk-needpw")||"";sessionStorage.removeItem("kk-needpw")}catch(e){}}
  const msg=window.__kkT.msg,needPw=window.__kkT.needPw;
  if(msg)j.append(el("p",{class:"warn",text:msg}));
  const code=roomCode(decodeURIComponent(location.hash.slice(1)));
  // a shared link (#code) goes straight in (asking for the password first if that room has one); otherwise 시작 opens the room screen
  const linkPw=titlePw("비밀번호 (걸린 방이면)"),linkRow=el("div",{class:"row",hidden:!(code&&needPw===code)},linkPw);
  linkPw.addEventListener("keydown",e=>{if(e.key==="Enter")goRoom(code,linkPw.value)});
  if(code&&needPw!==code)fetch(KK_HTTP()+"/rooms",{cache:"no-store"}).then(r=>r.json()).then(R=>{const r=R.find(x=>x.room===code);if(r&&r.lock)linkRow.hidden=false}).catch(()=>{});
  j.append(el("button",{class:"btn big primary",onclick:()=>code?goRoom(code,linkPw.value):showRooms()},code?`▶ ${code} 방 들어가기`:"▶ 시작"),linkRow);
  if(code)j.append(el("div",{class:"row center"},el("button",{class:"btn ghost",onclick:()=>{history.replaceState(null,"",location.pathname+location.search);buildTitle()}},"다른 방 고르기")));
  if(typeof installBtn==="function")j.append(el("div",{class:"row center install-row"},installBtn()));
  j.append(el("p",{class:"privacy-note",style:"margin:10px 0 0;font-size:12px;opacity:.7;text-align:center",text:"채팅·놀이 기록(닉네임·판 결과) 30일 저장 · 게임 개선용 · 기록 도전 랭킹에 닉네임 표시"}));
}
const titlePw=ph=>el("input",{class:"code-in",type:"password",placeholder:ph||"비밀번호",maxlength:32,autocomplete:"off","aria-label":"비밀번호"});
function goRoom(c,pw){const k=roomCode(c)||"main";setRoomPw(k,k==="main"?"":(pw||""));clearInterval(roomListT);enterRoom(k)}
// the room screen (after 시작): quick start, make a room, the open-room list, or a code. Its own card, swapped in for the character card.
function showRooms(view){
  const T=$("title"),tc=T.querySelector(".title-card:not(.room-card)");let rc=$("roomCard");
  if(!rc){rc=el("div",{class:"card title-card room-card",id:"roomCard"});T.append(rc)}
  const back=()=>{rc.hidden=true;tc.hidden=false;clearInterval(roomListT)};
  tc.hidden=true;rc.hidden=false;rc.textContent="";clearInterval(roomListT);
  if(view==="make"){
    rc.append(el("div",{class:"rs-head"},el("button",{class:"btn ghost sm",onclick:()=>showRooms()},"← 방 목록"),el("h2",{text:"방 만들기"}),el("span")),
      roomForm(c=>{rc.hidden=true;goRoom(c,(()=>{try{return JSON.parse(sessionStorage.getItem("kk-new")).pw}catch(e){return""}})())}));
    rc.querySelector("input").focus();return}
  const list=el("div",{class:"rooms"},el("p",{class:"muted",text:"열린 방 불러오는 중…"})),qn=el("small",{text:""});
  const inp=el("input",{class:"code-in",placeholder:"방 코드",maxlength:24,autocomplete:"off","aria-label":"방 코드"}),cPw=titlePw("비밀번호 (있으면)");
  const gc=()=>goRoom(inp.value,cPw.value);for(const x of [inp,cPw])x.addEventListener("keydown",e=>{if(e.key==="Enter")gc()});
  const codeRow=el("div",{class:"row",hidden:true},inp,cPw,el("button",{class:"btn",onclick:gc},"→"));
  rc.append(el("div",{class:"rs-head"},el("button",{class:"btn ghost sm",onclick:back},"← 캐릭터"),el("h2",{text:"방 고르기"}),el("span")),
    el("div",{class:"rs-big"},
      el("button",{class:"btn big primary rs-quick",onclick:()=>goRoom("main")},el("span",{text:"⚡ 빠른 시작"}),qn),
      el("button",{class:"btn big rs-make",onclick:()=>showRooms("make")},el("span",{text:"＋ 방 만들기"}),el("small",{text:"이름 · 인원 · 🔒"}))),
    el("div",{class:"rooms-h"},el("span",{text:"열린 방"}),el("span",{},el("button",{class:"btn ghost sm",onclick:()=>{codeRow.hidden=!codeRow.hidden;if(!codeRow.hidden)inp.focus()}},"# 코드로 입장"),el("button",{class:"btn ghost sm",onclick:()=>load()},"↻"))),
    codeRow,list);
  let openPw=null;
  const row=r=>{const M=typeof MODES!=="undefined"&&MODES[r.mode],what=r.mode&&r.mode!=="lobby"?(M?`${M.icon} ${M.name}`:r.mode)+(r.ph==="end"?" 끝남":" 중"):"대기 중",cap=r.max||24,full=r.n>=cap;
    const b=el("button",{class:"room-row"+(full?" full":""),disabled:full,onclick:()=>{if(!r.lock){goRoom(r.room);return}if(openPw)openPw.remove();const p=titlePw(),ok=el("button",{class:"btn",onclick:()=>goRoom(r.room,p.value)},"들어가기");p.addEventListener("keydown",e=>{if(e.key==="Enter")goRoom(r.room,p.value)});openPw=el("div",{class:"row"},p,ok);b.after(openPw);p.focus()}},
      el("span",{class:"rn"},el("b",{text:(r.lock?"🔒 ":"")+(r.name||(r.room==="main"?"기본방":"방 "+r.room))}),el("small",{text:r.room==="main"?"누구나 · 기본":`#${r.room}`+(r.host?` · 방장 ${r.host}`:"")})),
      el("span",{class:"rw",text:what}),el("span",{class:"rc"+(full?" x":""),text:full?"꽉 참":`${r.n}/${cap}`}));return b};
  async function load(){if(rc.hidden)return;try{const R=await (await fetch(KK_HTTP()+"/rooms",{cache:"no-store"})).json();const m=R.find(r=>r.room==="main");qn.textContent=m?`기본방 · ${m.n}명`:"기본방으로 바로";
      if(openPw&&openPw.isConnected)return;list.textContent="";
      const others=R.filter(r=>r.room!=="main");if(!others.length)list.append(el("p",{class:"muted",text:"열린 방 없음"}));else for(const r of others)list.append(row(r))}
    catch(e){list.textContent="";list.append(el("p",{class:"muted",text:"방 목록 불러오기 실패"}))}}
  load();roomListT=setInterval(load,5000)}
function enterRoom(code){
  ROOM=code;history.replaceState(null,"","#"+code);
  entered=true;$("title").hidden=true;$("roomCode").textContent=code;
  for(const id of ["roomChip","stat","tools"])$(id).hidden=false;
  me.x=200+Math.random()*880;me.y=100;
  uiStatus();cv.focus();
  initRoom();
  if(!store("kk-tut"))setTimeout(startTutorial,600);
}

// ---- tutorial: one action at a time, the keys to press glow, doing it ticks it off ----
const TUT=[
  {id:"move",t:"이동",keys:()=>[KEYS.left[0],KEYS.right[0],KEYS.left[1],KEYS.right[1]],pad:["left","right"]},
  {id:"jump",t:"점프",keys:()=>[KEYS.jump[0],KEYS.jump[1]],pad:["jump"]},
  {id:"stomp",t:"머리 밟기",sub:"허수아비 위로 착지",keys:()=>[KEYS.jump[0]],pad:["jump"]},
  {id:"shove",t:"밀치기",keys:()=>[KEYS.shove[0]],mouse:"L",pad:["shove"]},
  {id:"grab",t:"잡기",sub:"가까이 가서",keys:()=>[KEYS.grab[0]],mouse:"R",pad:["grab"]},
  {id:"throw",t:"던지기",sub:"잡은 채로 한 번 더",keys:()=>[KEYS.grab[0]],mouse:"R",pad:["grab"]},
];
let tutStep=-1,tutMoved=0,tutBusy=false,tutPaused=-1;
function startTutorial(){if(!entered)return;closeModals();tutStep=0;tutMoved=0;renderTut()}
function endTutorial(done){
  tutStep=-1;tutPaused=-1;store("kk-tut","1");$("coach").hidden=true;
  document.querySelectorAll("#tpad .hl").forEach(b=>b.classList.remove("hl"));
  if(done){confetti(me.x+PW/2,me.y);toast("준비 완료 · 🎮 메뉴에서 게임 선택")}
}
function tutEvent(id,amount){
  if(tutStep<0)return;const s=TUT[tutStep];
  if(id==="move"){tutMoved+=amount;if(tutMoved<240)return}
  if(s.id!==id||tutBusy)return;tutBusy=true;
  $("coach").classList.add("ok");setTimeout(()=>{tutBusy=false;$("coach").classList.remove("ok");if(tutStep<0)return;tutStep++;if(tutStep>=TUT.length)endTutorial(true);else renderTut()},450);
}
// a game started mid-tutorial: step aside, pick up where we left off back in the lobby
function tutWatch(){
  if(tutStep>=0&&G.m!=="lobby"){tutPaused=tutStep;tutStep=-1;$("coach").hidden=true;document.querySelectorAll("#tpad .hl").forEach(b=>b.classList.remove("hl"))}
  else if(tutPaused>=0&&tutStep<0&&G.m==="lobby"&&G.ph==="free"){tutStep=tutPaused;tutPaused=-1;tutMoved=0;renderTut()}
}
function renderTut(){
  const box=$("coach");box.hidden=false;box.textContent="";
  const s=TUT[tutStep];
  const dots=el("div",{class:"dots"});TUT.forEach((_,i)=>dots.append(el("i",{class:i<tutStep?"done":i===tutStep?"now":""})));
  const head=el("div",{class:"coach-h"},el("b",{text:s.t}),s.sub?el("small",{text:s.sub}):null);
  box.append(dots,head);
  document.querySelectorAll("#tpad .hl").forEach(b=>b.classList.remove("hl"));
  if(isTouch()){for(const a of s.pad)document.querySelector(`#tpad [data-a="${a}"]`)?.classList.add("hl");box.append(el("p",{class:"muted",text:"반짝이는 버튼 누르기"}))}
  else{
    const lit=new Set(s.keys().filter(Boolean));if(s.mouse)lit.add("Mouse"+s.mouse);
    const kb=keyboardEl(true);paintKeyboard(kb,lit);box.append(kb);
  }
  box.append(el("button",{class:"btn ghost sm skip",onclick:()=>endTutorial(false)},"건너뛰기"));
}

// ---- game menu ----
let panelKey="",dirty=true,confirmKick=null,showAdv=false;
function uiDirty(){dirty=true}
function avatar(p){const c=el("canvas",{width:30,height:30,class:"av"});const g=c.getContext("2d");const o=p===myPeer?{c:me.color,hat:me.hat,eye:me.eye}:{c:peerColor(p),hat:others.get(p)?.p?.hat||0,eye:others.get(p)?.p?.eye|0};
  g.save();g.translate(15-PW/2*.42,28-PH*.42);g.scale(.42,.42);drawChar(g,{x:0,y:0,f:1,s:"ok",color:o.c,hat:o.hat,eye:o.eye,noLabel:true},1);g.restore();return c}
function renderPanel(){
  const body=$("panelBody");if($("panel").hidden)return;
  const key=JSON.stringify([isHost,hostPeer,G.m,G.ph,G.sel,G.opt,G.tm,G.lk,confirmKick,allPeers().map(p=>[p,peerName(p),peerColor(p)])]);
  if(key===panelKey)return;panelKey=key;
  body.textContent="";
  // game
  if(G.ph!=="free"){
    body.append(el("div",{class:"now"},el("span",{class:"big-ico",text:MODES[G.m].icon}),el("b",{text:MODES[G.m].name}),el("span",{class:"pill",text:G.ph==="end"?"결과":"진행 중"})));
    if(isHost)body.append(el("button",{class:"btn danger big",onclick:()=>{hostToLobby();closeModals()}},"⏹ 끝내기"));
  }else{
    const grid=el("div",{class:"modes"});
    for(const m of MODE_ORDER){const d=MODES[m];
      grid.append(el("button",{class:"mode"+(G.sel===m?" on":""),disabled:!isHost&&G.sel!==m,"aria-pressed":String(G.sel===m),onclick:()=>hostSelect(m),title:d.desc},
        el("span",{class:"mi",text:d.icon}),el("b",{text:d.name}),el("small",{text:d.desc}),d.min>1?el("em",{text:`${d.min}명+`}):null))}
    body.append(grid);
    const d=MODES[G.sel];
    // extra settings stay folded: sensible defaults (보통, 랜덤 맵) so nobody has to think about them
    const sum=d.opts.map(o=>o.multi?o.sum(G.opt[o.k]):o.fmt(G.opt[o.k])).concat(d.maps?[G.opt.map&&ARENAS[G.opt.map]?ARENAS[G.opt.map].icon+" "+ARENAS[G.opt.map].name:"🎲 랜덤 맵"]:[]).join(" · ");
    body.append(el("button",{class:"adv"+(showAdv?" open":""),"aria-expanded":String(showAdv),onclick:()=>{showAdv=!showAdv;panelKey="";renderPanel()}},
      el("span",{text:"⚙ 추가 설정"}),el("small",{text:sum}),el("b",{text:showAdv?"▲":"▼"})));
    if(showAdv){
      for(const o of d.opts){const seg=el("div",{class:"seg",role:"group","aria-label":o.label});
        if(o.multi){const cur=G.opt[o.k]|0;for(const v of o.vals)seg.append(el("button",{class:cur&v?"on":"","aria-pressed":String(!!(cur&v)),disabled:!isHost,onclick:()=>hostOpt(o.k,(G.opt[o.k]|0)^v)},o.fmt(v)));
          const all=o.vals.reduce((a,v)=>a|v,0);seg.append(el("button",{class:"allbtn",disabled:!isHost,onclick:()=>hostOpt(o.k,all)},"✅ 전체선택"),el("button",{class:"allbtn",disabled:!isHost,onclick:()=>hostOpt(o.k,0)},"⬜ 전체해제"))}
        else for(const v of o.vals)seg.append(el("button",{class:G.opt[o.k]===v?"on":"",disabled:!isHost,onclick:()=>hostOpt(o.k,v)},o.fmt(v)));
        body.append(el("div",{class:"optrow"},el("span",{text:o.label}),seg))}
      if(d.maps)body.append(mapPicker());
    }
    if(isHost){const n=allPeers().length,ok=n>=d.min;
      body.append(el("button",{class:"btn big primary",disabled:!ok,onclick:()=>{hostStart();closeModals()}},ok?`▶ ${d.name} 시작`:`👥 ${d.min}명부터 (지금 ${n}명)`))
      body.append(el("button",{class:"btn big",onclick:()=>{const pool=MODE_ORDER.filter(m=>MODES[m]&&!["party","sqs","tt"].includes(m)&&n>=MODES[m].min&&m!==G.m);
        if(!pool.length)return;const m=pool[Math.floor(Math.random()*pool.length)];hostSelect(m);hostStart();closeModals();toast(`🎲 ${MODES[m].icon} ${MODES[m].name}!`)}},"🎲 랜덤 게임 시작"))}
    else body.append(el("p",{class:"muted center",text:"👑 방장 선택"}));
  }
  // teams: only shown for team games
  if(MODES[G.ph!=="free"?G.m:G.sel]?.team){
  const teams=el("div",{class:"teams"});
  for(const t of [0,1]){
    const col=el("div",{class:"team t"+t,role:"group","aria-label":TEAMNAME[t]+"팀"});
    for(const p of allPeers())if(G.tm[p]===t){
      const chip=el("div",{class:"tp"},avatar(p),el("span",{text:peerName(p)}));
      if(isHost||p===myPeer&&!G.lk)chip.append(el("button",{class:"swap",title:"팀 바꾸기",onclick:()=>p===myPeer&&!isHost?requestTeam(1-t):hostSetTeam(p,1-t)},"⇄"));
      col.append(chip)}
    teams.append(col);
  }
  const teamSec=el("section",{class:"psec"},el("h3",{text:"팀"}),teams);
  if(isHost)teamSec.append(el("div",{class:"row"},el("button",{class:"btn sm",onclick:hostShuffle},"🔀 섞기"),el("button",{class:"btn sm"+(G.lk?" on":""),onclick:hostLock,title:"켜면 팀 변경 불가"},G.lk?"🔒 고정":"🔓 자유")));
  body.append(teamSec);
  }
  // people
  const ppl=el("section",{class:"psec"},el("h3",{text:`사람 ${allPeers().length}`}));
  for(const p of allPeers()){
    const row=el("div",{class:"pl"},avatar(p),el("span",{class:"pn",text:peerName(p)+(p===myPeer?" (나)":"")}),p===hostPeer?el("span",{class:"crown",title:"방장",text:"👑"}):null);
    if(isHost&&p!==myPeer)row.append(el("button",{class:"ib sm",title:"방장 넘기기",onclick:()=>hostGive(p)},"👑"),
      el("button",{class:"ib sm danger",title:"내보내기",onclick:()=>{if(confirmKick===p){hostKick(p);confirmKick=null}else{confirmKick=p;uiDirty()}}},confirmKick===p?"확인?":"🚫"));
    ppl.append(row);
  }
  body.append(ppl);
}

// ---- settings ----
let setTab="char";
function renderSettings(tab){
  setTab=tab;const body=$("setBody");body.textContent="";
  document.querySelectorAll("#settings .tabs button").forEach(b=>b.setAttribute("aria-selected",String(b.dataset.tab===tab)));
  if(tab==="char"){body.append(charEditor());return}
  if(tab==="keys"){
    const kb=keyboardEl(false);body.append(kb);
    const list=el("div",{class:"binds"});
    for(const a in DEFAULT_KEYS){
      const row=el("div",{class:"bind","data-a":a},el("span",{class:"bi",text:ACTION_ICONS[a]}),el("span",{class:"bn",text:ACTION_NAMES[a]}));
      for(const i of [0,1]){
        const b=el("button",{class:"kc slot",text:keyLabel(KEYS[a][i]),title:"눌러서 바꾸기"});
        b.addEventListener("click",()=>{
          document.querySelectorAll(".slot.wait").forEach(x=>{x.classList.remove("wait")});
          b.classList.add("wait");b.textContent="?";
          keyCapture=e=>{
            keyCapture=null;b.classList.remove("wait");
            if(e.key==="Escape"){b.textContent=keyLabel(KEYS[a][i]);return}
            const code=e.code==="Backspace"?"":e.code;
            if(code)for(const k in KEYS)KEYS[k]=KEYS[k].map(c=>c===code?"":c); // one key, one job
            KEYS[a][i]=code;saveKeys();renderSettings("keys");
          };
        });
        row.append(b);
      }
      if(a==="shove")row.append(mouseIcon("L"));
      if(a==="grab")row.append(mouseIcon("R"));
      list.append(row);
    }
    body.append(list,el("div",{class:"row"},el("button",{class:"btn sm",onclick:()=>{KEYS=JSON.parse(JSON.stringify(DEFAULT_KEYS));saveKeys();renderSettings("keys")}},"↺ 기본값"),el("span",{class:"muted",text:"칸 누르고 → 새 키 · ⌫ 지우기"})));
    return;
  }
  const op=el("input",{type:"range",min:"0.15",max:"0.9",step:"0.05",value:String(touchOpacity),"aria-label":"모바일 버튼 진하기"});
  op.addEventListener("input",()=>{touchOpacity=+op.value;store("kk-tpo",op.value);applyTouchOpacity()});
  body.append(el("label",{class:"optrow"},el("span",{text:"📱 버튼 진하기"}),op));
  body.append(el("div",{class:"row"},el("button",{class:"btn",onclick:()=>{closeModals();startTutorial()}},"🎓 조작 연습"),el("button",{class:"btn",onclick:copyLink},"🔗 링크 복사"),el("button",{class:"btn danger",onclick:()=>leaveRoom()},"🚪 나가기")));
}
function copyLink(){
  const url=location.href;
  (navigator.clipboard?navigator.clipboard.writeText(url):Promise.reject()).then(()=>toast("🔗 링크 복사됨"),()=>{prompt("링크",url)});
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
  $("resFoot").textContent=`⏳ ${Math.max(0,Math.ceil((G.end-Date.now())/1000))}`;
  const sk=$("resSkip");if(sk){sk.hidden=!isHost;if(!sk.onclick)sk.onclick=()=>{if(isHost&&G.ph==="end")hostToLobby()}}
}

// ---- touch pad ----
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
  initTouch();buildTitle();
  $("roomChip").addEventListener("click",copyLink);
  $("btnPanel").addEventListener("click",uiTogglePanel);
  $("btnSettings").addEventListener("click",()=>openSettings());
  $("btnHelp").addEventListener("click",startTutorial);
  document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",closeModals));
  document.querySelectorAll(".modal").forEach(m=>m.addEventListener("pointerdown",e=>{if(e.target===m)closeModals()}));
  document.querySelectorAll("#settings .tabs button").forEach(b=>b.addEventListener("click",()=>renderSettings(b.dataset.tab)));
  $("chatForm").addEventListener("submit",e=>{e.preventDefault();say($("chatIn").value);closeChat()});
  $("chatIn").addEventListener("keydown",e=>{if(e.key==="Escape"){e.preventDefault();e.stopPropagation();closeChat()}});
  setInterval(()=>{if(dirty){dirty=false;renderPanel()}renderResults();tutWatch()},200);
}
