"use strict";
// ---------- ⏱ 시간 설정: every game that had no settings gets one ----------
// dur: the game's own length (the mode reads tmo(m,d));  cap: a time limit — when it runs out, survivors / the leader win (timecap.js)
const TOPT={
  dark:["dur",[90,120,150,180],150],
  frz:["dur",[30,45,60,90],45],snap:["dur",[30,40,60],40],bal:["dur",[45,60,90,120],60],curl:["dur",[30,40,60],40],
  train:["dur",[45,60,90],60],koth:["dur",[30,45,60,90],45],bomber:["dur",[60,90,120],90],props:["dur",[45,60,90],60],
  rlgl:["dur",[25,35,50],35],sqtug:["dur",[20,35,50],35],sqduel:["dur",[60,90,120],90],lms:["dur",[90,150,210],150],maze:["dur",[60,120,180],120],
  brt:["dur",[90,130,180],130],bp:["dur",[90,120,180],120],relay:["dur",[90,150,240],150],dball:["dur",[60,90,120,180],90],mine:["dur",[45,60,90],60],
  lava:["cap",[60,80,120],80],disas:["cap",[60,90,120,180],90],bumper:["cap",[60,90,150],150],
  hex:["cap",[60,120,180],180],rope:["cap",[60,120,180],180],meteor:["cap",[60,120,180],180],wall:["cap",[60,120,180],180],memo:["cap",[60,120,180],180],
  sqmingle:["cap",[120,180,240],240],sqglass:["cap",[60,120,180],180],west:["cap",[120,180,240],240],tank:["cap",[120,180,240],240],
  ox:["cap",[120,180,300],300],obby:["cap",[120,180,240],240],kart:["cap",[180,240,300],300],chicken:["cap",[150,180,300],180]};
const CAP_BASE={};
(function(){for(const m in TOPT){if(!MODES[m])continue;const [kind,vals,d]=TOPT[m],k="tm_"+m;XOPT[k]=d;if(G.opt[k]===undefined)G.opt[k]=d;
    MODES[m].opts=(MODES[m].opts||[]).filter(o=>o.k!==k).concat([{k,label:kind==="cap"?"제한 시간":"시간",vals,fmt:v=>v>=120&&v%60===0?v/60+"분":v+"초"}]);
    CAP_BASE[m]=HARD_CAP[m]||180}
  // descriptions that named a fixed length
  if(MODES.curl)MODES.curl.desc="종 칠 때 과녁 안에서 정지 (탑다운)"})();
// keep the hard cap in step with the setting (every client: the last-15-seconds countdown reads it too)
function topSync(){const m=G.m,o=TOPT[m];if(!o)return;const v=tmo(m,o[2]);HARD_CAP[m]=o[0]==="cap"?v:Math.max(CAP_BASE[m]||180,v+30)}
// 배틀로얄: the storm schedule is built from T, Z0, Z1 — stretch it with the setting
const BR_BASE=typeof BRT!=="undefined"?{T:BRT.T,Z0:BRT.Z0,Z1:BRT.Z1}:null,BP_BASE=typeof BRP!=="undefined"?{T:BRP.T,Z0:BRP.Z0,Z1:BRP.Z1}:null;
function brSync(){if(BR_BASE){const f=tmo("brt",130)*1000/BR_BASE.T;BRT.T=BR_BASE.T*f;BRT.Z0=BR_BASE.Z0*f;BRT.Z1=BR_BASE.Z1*f}
  if(BP_BASE){const f=tmo("bp",120)*1000/BP_BASE.T;BRP.T=BP_BASE.T*f;BRP.Z0=BP_BASE.Z0*f;BRP.Z1=BP_BASE.Z1*f}}
const _xtTickTO=xtTick;xtTick=function(dt){topSync();brSync();_xtTickTO(dt)};
