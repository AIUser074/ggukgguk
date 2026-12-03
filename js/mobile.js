"use strict";
// ---------- phones & tablets: touch detection, fullscreen, orientation ----------
const fsEl=()=>document.fullscreenElement||document.webkitFullscreenElement;
const canFs=()=>!!(document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen);
function goFullscreen(auto){
  if(fsEl())return;
  if(!canFs()){ // iPhone Safari has no fullscreen API: the home-screen app is the way
    if(!auto||!store("kk-ioshint")){store("kk-ioshint","1");toast("📲 공유 → 홈 화면에 추가 하면 전체화면")}
    return;
  }
  const d=document.documentElement,req=d.requestFullscreen||d.webkitRequestFullscreen;
  Promise.resolve(req.call(d,{navigationUI:"hide"})).then(()=>{try{screen.orientation.lock("landscape").catch(()=>{})}catch(e){}}).catch(()=>{});
}
function toggleFullscreen(){
  if(fsEl()){(document.exitFullscreen||document.webkitExitFullscreen).call(document);return}
  goFullscreen(false);
}
function onFsChange(){const b=$("btnFull");if(b){b.textContent=fsEl()?"🗗":"⛶";b.title=fsEl()?"전체화면 끄기":"전체화면"}setTimeout(fitCanvas,100)}
document.addEventListener("fullscreenchange",onFsChange);document.addEventListener("webkitfullscreenchange",onFsChange);
// starting a game on a phone/tablet goes fullscreen right away (the start tap counts as the gesture)
const _enterRoom=enterRoom;
enterRoom=function(code){_enterRoom(code);document.documentElement.classList.add("in");if(isTouch())goFullscreen(true)};
// touchscreen laptops keep the keyboard/mouse UI; only touch-first devices get the touch pad
const _initTouch=initTouch;
initTouch=function(){_initTouch();const r=document.documentElement.classList;
  if(!matchMedia("(pointer:coarse)").matches&&matchMedia("(any-pointer:fine)").matches)r.remove("touch")};
$("btnFull").addEventListener("click",toggleFullscreen);
if(navigator.standalone||matchMedia("(display-mode:fullscreen)").matches||matchMedia("(display-mode:standalone)").matches)$("btnFull").hidden=true;
addEventListener("orientationchange",()=>setTimeout(fitCanvas,300));
// chat: the 채팅 button toggles it, and it closes when the keyboard goes away or you tap the game
const _openChat=openChat;
openChat=function(){if(!$("chatForm").hidden){closeChat();return}_openChat()};
function hideChat(){const f=$("chatForm");if(f.hidden)return;f.hidden=true;$("chatIn").blur()}
$("chatIn").addEventListener("blur",()=>setTimeout(()=>{if(document.activeElement!==$("chatIn"))hideChat()},200));
cv.addEventListener("pointerdown",hideChat);
if(window.visualViewport){let full=visualViewport.height,shrunk=false; // Android back button hides the keyboard without blurring the box
  visualViewport.addEventListener("resize",()=>{const h=visualViewport.height,open=!$("chatForm").hidden;
    if(!open){full=Math.max(full,h);shrunk=false;return}
    if(h<full*.8)shrunk=true;else if(shrunk&&h>full*.92){shrunk=false;hideChat()}});
  addEventListener("orientationchange",()=>setTimeout(()=>{full=visualViewport.height},400))}
