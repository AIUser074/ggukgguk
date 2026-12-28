"use strict";
// ---------- 🏁 빨리 오르기 maps: 0 sky (the original) · 1 iceberg (slippery) · 2 spring jungle · 3 factory (conveyors) ----------
// The course itself comes from genRace(seed,height,theme) in play.js; this file has the option and the backdrops.
const RACE_TH=[{i:"🌙",n:"밤하늘",top:"#5ef0c0"},{i:"🧊",n:"빙산",top:"#8fd0f5",gnd:["#5a8fb8","#e8f6ff"]},{i:"🌴",n:"용수철 정글",top:"#7be07a",gnd:["#4a3420","#6fd05a"]},{i:"🏭",n:"공장",top:"#c0a890",gnd:["#3a3640","#ffcf3d"]}];
Object.assign(XOPT,{rmp:"r"});G.opt=Object.assign({},XOPT,G.opt);
MODES.race.opts.push({k:"rmp",label:"맵",vals:["r",0,1,2,3],fmt:v=>RACE_TH[v]?RACE_TH[v].i+" "+RACE_TH[v].n:"🎲 랜덤"});
const raceTheme=()=>G.m==="tt"?TT.th:RACE_TH[G.opt.rmp]?+G.opt.rmp:Math.floor(rng((G.sd||1)*31+7)()*4);
{const _or=onRound;onRound=function(){_or();if(G.m==="race"&&G.ph==="play"&&!BOT){const h=RACE_TH[raceTheme()];toast(h.i+" "+h.n)}}}
function raceBg(t){const th=raceTheme();if(!th&&G.m!=="tt")return false;
  const g=ctx.createLinearGradient(0,0,0,H),c=[["#2b2160","#3a2b6e"],["#5a9fd0","#cfeaf8"],["#1f5a4a","#8fc86a"],["#2c2a38","#6a4a44"]][th];g.addColorStop(0,c[0]);g.addColorStop(1,c[1]);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  const wrap=(y,p)=>((y-camY*p)%(H+300)+H+300)%(H+300)-150; // things on the far layer scroll slower and come round again
  if(!th){ctx.fillStyle="#fff";for(const s of bgStars){ctx.globalAlpha=.35+.35*Math.sin(t*1.5+s.p);ctx.beginPath();ctx.arc(s.x,((s.y-camY*.15)%H+H)%H,s.r,0,7);ctx.fill()}ctx.globalAlpha=1}
  if(th===1){for(let i=0;i<5;i++){const x=i*290-60,y=wrap(i*230,.25),s=130+i%3*40;ctx.fillStyle="rgba(255,255,255,.45)";ctx.beginPath();ctx.moveTo(x,y+s);ctx.lineTo(x+s*.55,y);ctx.lineTo(x+s*.8,y+s*.35);ctx.lineTo(x+s*1.4,y+s);ctx.fill();ctx.fillStyle="rgba(90,150,200,.25)";ctx.beginPath();ctx.moveTo(x+s*.55,y);ctx.lineTo(x+s*.8,y+s*.35);ctx.lineTo(x+s*1.4,y+s);ctx.lineTo(x+s*.7,y+s);ctx.fill()}
    ctx.fillStyle="#fff";for(const s of bgStars){const y=((s.y+t*(30+s.r*22)-camY*.4)%H+H)%H,x=s.x+Math.sin(t+s.p)*18;ctx.beginPath();ctx.arc(x,y,s.r+1,0,7);ctx.fill()}}
  if(th===2){ctx.fillStyle="rgba(18,60,44,.55)";for(const x of [70,390,860,1190]){ctx.fillRect(x,0,46,H);for(let k=0;k<4;k++){const y=wrap(k*270+x*.6,.35);for(const d of [-1,1]){ctx.beginPath();ctx.ellipse(x+23+d*62,y+(d>0?70:0),66,24,d*.45,0,7);ctx.fill()}}}
    ctx.lineWidth=5;ctx.strokeStyle="rgba(120,190,90,.5)";for(let i=0;i<4;i++){const x=220+i*290;ctx.beginPath();for(let y=0;y<=H;y+=30)ctx.lineTo(x+Math.sin((y+camY*.6)/90+i)*22,y);ctx.stroke()}}
  if(th===3){for(let i=0;i<6;i++){const x=110+i*215,y=wrap(i*310%900,.3),r=54+i%3*22;ctx.save();ctx.translate(x,y);ctx.rotate(t*(i%2?.4:-.4));ctx.fillStyle="rgba(20,18,30,.4)";ctx.beginPath();for(let k=0;k<32;k++){const a=k/32*Math.PI*2,q=k%4<2?r+13:r;ctx.lineTo(Math.cos(a)*q,Math.sin(a)*q)}ctx.fill();ctx.fillStyle=c[1];ctx.globalAlpha=.6;ctx.beginPath();ctx.arc(0,0,r*.38,0,7);ctx.fill();ctx.restore()}
    ctx.fillStyle="rgba(20,18,30,.35)";for(const x of [30,1220]){ctx.fillRect(x,0,30,H);for(let k=0;k<5;k++)ctx.fillRect(x-7,wrap(k*220,.35),44,18)}}
  return true}
