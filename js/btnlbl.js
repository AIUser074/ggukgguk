"use strict";
// ---------- touch buttons say what they do in this game ----------
// jump / grab / shove change meaning per mode (kart: jump = drift). A label of null hides a button that does nothing here.
// Top-down grab labels stay with the mode's btn() hook (topdown.js tdButton); modes without one get it from here.
const BTN_LBL={
  soccer:{grab:"슛"},
  hoops:{grab:()=>typeof holdingBall==="function"&&holdingBall()?"슛":"집기"},
  sumo:{grab:"잡아 던지기"},ox:{grab:"잡아 던지기"},trs:{grab:"던지기"},
  bp:{grab:"아이템"},
  kart:{jump:"드리프트",shove:null},
  sqtug:{jump:null},sqglass:{jump:null},
  west:{jump:null},yum:{jump:null},octo:{jump:null,shove:"때리기"},
  rlgl:{jump:()=>G.mg&&G.mg.it===myPeer?"외치기":"점프"},
  bus:{shove:()=>{if(typeof busAct!=="function"||!G.bus)return"밀치기";if(typeof busOn==="function"&&busOn(myPeer))return null;const a=busAct(myPeer),it=a.item&&a.n>0?BUS_ITEMS.find(x=>x.k===a.item):null;return it&&it.k!=="shld"?`${it.i} ${it.n}`:"밀치기"}},
  chicken:{jump:()=>{const p=G.ch&&G.ch.ph;return p==="place"||p==="pick"?null:"점프"},
    grab:()=>{const p=G.ch&&G.ch.ph;return p==="place"?"📍 설치":p==="pick"?null:"잡기"},
    shove:()=>{const s=G.ch,p=s&&s.ph;if(p==="pick")return null;if(p==="place"){const k=s.pk[myPeer];return k&&CH_ITEMS[k].q?"🔄 방향":null}return"밀치기"}}};
// top-down modes whose grab isn't a plain dash: give them a btn() so tdButton shows it
for(const [m,l] of [["bumper","💨 돌진"],["sqduel","💨 돌진"],["obby","🤸 다이브"]])if(XT[m]&&!XT[m].btn)XT[m].btn=()=>l;
let btnLast={};
function btnLabels(){const pad=$("tpad");if(!pad)return;const m=G.ph==="free"?"lobby":G.m,td=typeof tdOn==="function"&&tdOn(),L=G.ph==="play"?BTN_LBL[m]||{}:{};
  for(const k of ["jump","grab","shove"]){let v=k==="jump"?"점프":k==="shove"?"밀치기":td?"":"잡기",txt=!(k==="grab"&&td); // td grab text belongs to tdButton
    if(k in L){const f=L[k];v=typeof f==="function"?f():f;txt=true}
    const key=m+":"+td+":"+v;if(btnLast[k]===key)continue;btnLast[k]=key;const b=pad.querySelector(`[data-a="${k}"]`);if(!b)continue;
    b.style.display=v===null?"none":"";if(txt&&v!==null){b.textContent=v;if(k==="grab"&&typeof tdBtnTxt!=="undefined")tdBtnTxt=""}}}
setInterval(()=>{try{btnLabels()}catch(e){}},150);
