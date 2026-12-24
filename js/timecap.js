"use strict";
// ---------- ⏰ every game ends: a hard time cap so no game can run forever (stalemates, a player who hides in a corner…) ----------
// Modes with their own clock end well before this; the cap only catches the ones that would otherwise go on.
// A mode can give its own ending with hooks.timeup(); otherwise survivors win together (team games: the leading team).
const HARD_CAP={dark:260,sumo:120,catch:900,liar:900,liar2:900,ox:300,tank:240,west:240,brt:240,bp:240,sqmingle:240,race:210,race2:210,maze:210,cops:200,hide:200,props:200};
const capSec=m=>HARD_CAP[m]||180;
const capAt=()=>(G.st||0)+capSec(G.m)*1000;
function capEndGeneric(){const ps=allPeers(),def=MODES[G.m]||{};
  if(def.team&&Array.isArray(G.sc)&&G.tm){const [a,b]=G.sc;if(a===b){G.win=2;hostEnd([{n:"무승부!",v:`${a} : ${b}`}],"⏰ 시간 초과! 무승부");return}
    const t=a>b?0:1;G.win=t;hostEnd([{n:`${TEAMNAME[t]}팀 승리!`,v:`${a} : ${b}`}],`⏰ 시간 초과! ${TEAMNAME[t]}팀 승리!`);return}
  const out=(G.out||[]).filter(p=>ps.includes(p)),alive=ps.filter(p=>!out.includes(p));
  const res=[...alive.map(p=>({n:peerName(p),v:"⏰ 끝까지 생존"})),...out.slice().reverse().map(p=>({n:peerName(p),v:"탈락"}))];
  hostEnd(res,alive.length===1?`⏰ 시간 초과! ${peerName(alive[0])} 승리`:alive.length?`⏰ 시간 초과! 생존자 ${alive.length}명 공동 우승`:"⏰ 시간 초과!")}
setInterval(()=>{if(!isHost||G.ph!=="play"||!G.st||Date.now()<capAt())return;
  const h=XT[G.m];if(h&&h.timeup){try{h.timeup()}catch(e){}if(G.ph!=="play")return}
  capEndGeneric()},500);
// everyone sees it coming: a countdown in the last 15 s
const _capOv=xtOverlay;
xtOverlay=function(){_capOv();if(G.ph!=="play")return;const left=capAt()-Date.now();if(left<=0||left>15000)return;
  // a pill above the bottom hint, clear of the modes' own top-centre HUD
  const s=Math.ceil(left/1000),pulse=1+.06*Math.max(0,1-(left%1000)/250),c=s<=5?"#ff5a6e":"#ffcf3d",txt=`⏰ 시간 초과까지 ${s}초`;
  ctx.save();ctx.translate(W/2,H-104);ctx.scale(pulse,pulse);ctx.font=`22px ${FONT_D}`;const w=ctx.measureText(txt).width+36;
  ctx.fillStyle="rgba(22,16,40,.9)";roundRect(ctx,-w/2,-24,w,40,14);ctx.fill();ctx.strokeStyle=c;ctx.lineWidth=3;roundRect(ctx,-w/2,-24,w,40,14);ctx.stroke();
  ctx.textAlign="center";outlined(ctx,txt,0,4,c,22,FONT_D,5);ctx.restore()};
