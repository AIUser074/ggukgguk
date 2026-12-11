"use strict";
// ---------- install as an app (PWA): service worker, install button on the title screen, landscape lock ----------
const isApp=()=>navigator.standalone===true||matchMedia("(display-mode:fullscreen)").matches||matchMedia("(display-mode:standalone)").matches;
const isIOS=()=>/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
if("serviceWorker" in navigator&&location.protocol!=="file:")addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}));
let installEvt=null;
addEventListener("beforeinstallprompt",e=>{e.preventDefault();installEvt=e;syncInstallBtn()});
addEventListener("appinstalled",()=>{installEvt=null;syncInstallBtn();toast("📲 설치 완료")});
// iPad/iPhone Safari never fires the prompt, so there the button explains 공유 → 홈 화면에 추가 instead
function canInstall(){return !isApp()&&(!!installEvt||(isIOS()&&isTouch()))}
function syncInstallBtn(){const b=document.getElementById("btnInstall");if(b)b.hidden=!canInstall()}
function installBtn(){
  const b=el("button",{class:"btn ghost install-btn",id:"btnInstall",hidden:!canInstall(),onclick:async()=>{
    if(installEvt){const e=installEvt;installEvt=null;e.prompt();try{await e.userChoice}catch(_){}syncInstallBtn();return}
    const h=document.getElementById("installHint");if(h)h.hidden=!h.hidden;
  }},"📲 앱으로 설치");
  const hint=el("p",{class:"install-hint",id:"installHint",hidden:true},el("b",{},"공유"),"(□↑) → ",el("b",{},"홈 화면에 추가"));
  return el("div",{class:"install-wrap"},b,hint);
}
// opened from the home screen: keep it sideways
function lockLandscape(){try{const o=screen.orientation;if(o&&o.lock)o.lock("landscape").catch(()=>{})}catch(e){}}
if(isApp()){document.documentElement.classList.add("app");lockLandscape();
  addEventListener("pointerdown",lockLandscape,{once:true});
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)lockLandscape()})}
