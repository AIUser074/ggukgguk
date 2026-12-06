"use strict";
// ---------- 🐔 함정 설치 레이스 (Ultimate Chicken Horse style, top-down) ----------
// Every round: pick one of 3 random pieces → place it anywhere on the course (E place, Q turn) → everybody races to the flag.
// Traps stay for the rest of the game, so the course gets nastier every round. Points only count when SOME make it and
// SOME don't: everyone finishing = "too easy", nobody finishing = "too hard" → nobody scores (except the solo bonus logic below).
// Finish +10, first +5, alone +5, every kill by your trap +3. First to 50 (or best after 10 rounds) wins.
XKEYS.push("ch");XTOPICS.push("chp","chl","chf","chd");
const CH={PICK:8000,PLACE:15000,RACE:35000,SCORE:5500,GO:2200,WIN:50,ROUNDS:10,W:3400,H:1200};
const CH_ITEMS={
  saw:{i:"🪚",n:"톱날",d:"왔다갔다 · 닿으면 아웃",w:24,kill:1},
  laser:{i:"⚡",n:"레이저 문",d:"켜졌다 꺼졌다 · 점프로 넘기",w:30,kill:1},
  fire:{i:"🔥",n:"화염 분사기",d:"주기적으로 불 뿜기 · 아웃",w:30,kill:1},
  hole:{i:"🕳️",n:"구멍",d:"바닥에 구멍 뚫기",w:60,kill:1},
  cannon:{i:"💥",n:"대포",d:"포탄 발사 · 맞으면 날아감",w:28},
  bar:{i:"🌀",n:"회전 막대",d:"빙글빙글 · 맞으면 날아감",w:28},
  bumper:{i:"🔴",n:"범퍼",d:"닿으면 팅겨냄",w:26},
  wall:{i:"🧱",n:"벽",d:"길 막기",w:26},
  belt:{i:"➡️",n:"컨베이어",d:"한쪽으로 밀기",w:24},
  fan:{i:"🌪️",n:"선풍기",d:"바람으로 밀어내기",w:22},
  ice:{i:"🧊",n:"빙판",d:"미끄러짐",w:18},
  banana:{i:"🍌",n:"바나나",d:"밟으면 꽈당",w:20},
  plank:{i:"🌉",n:"발판",d:"틈·구멍 메우기 (도움)",w:16},
  bomb:{i:"💣",n:"철거 폭탄",d:"근처 함정 다 지우기",w:14}};
const chT=()=>{const s=G.ch;return s&&s.rt?(Date.now()-s.rt)/1000:0};
const chDir=a=>({x:Math.cos(a),y:Math.sin(a)});
const chLocal=(f,it)=>{const dx=f.x-it.x,dy=f.y-it.y,c=Math.cos(it.a||0),s=Math.sin(it.a||0);return{x:dx*c+dy*s,y:-dx*s+dy*c}};
const chInRect=(f,it,w,h)=>{const l=chLocal(f,it);return Math.abs(l.x)<w/2&&Math.abs(l.y)<h/2};
const CH_SIZE={hole:[120,120],plank:[230,110],wall:[160,36],belt:[190,120],ice:[190,190]};

// ---------- the base course: start island → a chain of bridges, islands, gaps and forks → goal island ----------
function chMap(R){const fl=[],path=[],W=CH.W,H=CH.H;let x=560,y=600;
  fl.push({x:100,y:380,w:460,h:440,th:"base"});path.push({x:330,y:600});
  const ys=()=>clamp(y+(R()-.5)*360,300,900);
  while(x<2800){const k=R();
    if(k<.3){const L=240+R()*220,ny=ys();fl.push({x,y:y-75,w:L,h:150,th:"conv"});if(Math.abs(ny-y)>40){fl.push({x:x+L-150,y:Math.min(y,ny)-75,w:150,h:Math.abs(ny-y)+150,th:"conv"});path.push({x:x+L-75,y});y=ny}x+=L;path.push({x:x-75,y})}
    else if(k<.55){const s=220+R()*140;fl.push({x,y:y-s/2,w:s,h:s,th:"sweep"});x+=s;path.push({x:x-s/2,y})}
    else if(k<.75&&x>700){const g=90+R()*30;x+=g;const s=200+R()*80;fl.push({x,y:y-s/2,w:s,h:s,th:"jumps"});x+=s;path.push({x:x-s/2,y})}
    else{ // fork: two bridges around a hole, joined by pads at both ends
      const L=380+R()*120;fl.push({x,y:y-170,w:120,h:340,th:"doors"},{x:x+120,y:y-170,w:L,h:110,th:"doors"},{x:x+120,y:y+60,w:L,h:110,th:"doors"},{x:x+120+L,y:y-170,w:120,h:340,th:"doors"});
      path.push({x:x+60,y},{x:x+120+L/2,y:y+(R()<.5?-115:115)},{x:x+180+L,y});x+=L+240}}
  const gy=y;fl.push({x,y:gy-75,w:2900-x>0?2900-x:40,h:150,th:"conv"});fl.push({x:2900,y:gy-220,w:420,h:440,th:"base"});path.push({x:3110,y:gy});
  const M={id:"chicken",w:W,h:H,open:true,walls:[],rocks:[],bush:[],spots:[],noDark:1,void:"#ff5fae",ch:{fl,path,start:{x:100,y:380,w:460,h:440},goal:{x:2900,y:gy-220,w:420,h:440}},
    spawn(){return chSpawn(M)},floor(t){obSlime(t);for(const q of fl){if(q.y+q.h<camY-60||q.y>camY+H+60||q.x+q.w<camX-60||q.x>camX+1400)continue;obDrawFloor(q,t)}chDrawStatic(M,t)}};
  return M}
function chSpawn(M){const s=M.ch.start;for(let t=0;t<30;t++){const x=s.x+60+Math.random()*(s.w-120),y=s.y+60+Math.random()*(s.h-120);if(tdFree(M,x,y,FR+6))return{x:x-PW/2,y:y-PH+8}}return{x:s.x+s.w/2-PW/2,y:s.y+s.h/2-PH+8}}
// ground under this point? placed planks cover holes and gaps, placed holes punch through (newest wins)
function chFloorAt(f){const M=tdMap(),s=G.ch;if(!M.ch)return true;const its=s?s.items:[];for(let i=its.length-1;i>=0;i--){const it=its[i];
    if(it.k==="hole"&&chInRect(f,it,120,120))return false;if(it.k==="plank"&&chInRect(f,it,230,110))return true}
  for(const q of M.ch.fl)if(obIn(f,q,6))return true;return false}
function chGround(f){if(chFloorAt(f))return true;let n=0;for(let k=0;k<8;k++){const a=k*Math.PI/4;if(chFloorAt({x:f.x+Math.cos(a)*15,y:f.y+Math.sin(a)*11})&&++n>=2)return true}return false}

// ---------- what each piece does to you (pure functions of the shared race clock) ----------
const chSaw=(it,tt)=>{const u=chDir(it.a),o=Math.sin(tt*1.7+it.ph)*125;return{x:it.x+u.x*o,y:it.y+u.y*o}};
const chLaserOn=(it,tt)=>((tt+it.ph)%2.8+2.8)%2.8<1.4;
const chFire=(it,tt)=>{const u=((tt+it.ph)%3+3)%3;return u>=2?"on":u>=1.4?"warn":"off"};
const chBar=(it,tt)=>{const A=[];for(let k=0;k<2;k++){const a=it.ph*3+(it.a%(Math.PI)<.1?1:-1)*1.6*tt+k*Math.PI;A.push({a,x2:it.x+Math.cos(a)*150,y2:it.y+Math.sin(a)*150})}return A};
const chBalls=(it,tt)=>{const out=[],u=chDir(it.a),k0=Math.floor((tt-it.ph)/2.2);for(let k=k0-2;k<=k0;k++){const age=tt-(k*2.2+it.ph);if(age<0||age>1.4)continue;const d=34+age*520;out.push({x:it.x+u.x*d,y:it.y+u.y*d,u})}return out};
// returns {kill:true} or a knock {vx,vy,t}, or a push {px,py}, or null
function chHazard(f,z,tt,skipKill){let push=null;const s=G.ch;if(!s)return null;
  for(const it of s.items){const dx=f.x-it.x,dy=f.y-it.y;if(dx*dx+dy*dy>420*420)continue;
    switch(it.k){
      case"saw":{const p=chSaw(it,tt);if(z<20&&Math.hypot(f.x-p.x,f.y-p.y)<24+FR-6)return{kill:1,by:it.o,how:"🪚 썰렸다!"};break}
      case"laser":{if(z>=16||!chLaserOn(it,tt))break;const n=chDir(it.a+Math.PI/2),c=obSeg(f.x,f.y,it.x-n.x*110,it.y-n.y*110,it.x+n.x*110,it.y+n.y*110);if(Math.hypot(f.x-c.x,f.y-c.y)<9)return{kill:1,by:it.o,how:"⚡ 지졌다!"};break}
      case"fire":{if(chFire(it,tt)!=="on")break;const l=chLocal(f,it);if(l.x>18&&l.x<240&&Math.abs(l.y)<40)return{kill:1,by:it.o,how:"🔥 탔다!"};break}
      case"bar":{if(z>22)break;for(const A of chBar(it,tt)){const c=obSeg(f.x,f.y,it.x,it.y,A.x2,A.y2),d=Math.hypot(f.x-c.x,f.y-c.y);if(d<FR+11){const nx=(f.x-c.x)/(d||1),ny=(f.y-c.y)/(d||1);return{vx:nx*520-Math.sin(A.a)*300,vy:ny*520+Math.cos(A.a)*300,t:480,by:it.o}}}break}
      case"bumper":{const d=Math.hypot(dx,dy);if(z<26&&d<30+FR){return{vx:dx/(d||1)*820,vy:dy/(d||1)*820,t:380,by:it.o,bump:it.i}}break}
      case"cannon":{if(z>20)break;for(const b of chBalls(it,tt))if(Math.hypot(f.x-b.x,f.y-b.y)<20+FR-4)return{vx:b.u.x*720,vy:b.u.y*720,t:560,by:it.o};break}
      case"banana":{if(z<8&&Math.hypot(dx,dy)<22)return{vx:0,vy:0,t:900,by:it.o,spin:1};break}
      case"belt":{if(z<=0&&chInRect(f,it,190,120)){const u=chDir(it.a);push={px:u.x*240,py:u.y*240}}break}
      case"fan":{const l=chLocal(f,it);if(z<=0&&l.x>10&&l.x<340&&Math.abs(l.y)<75){const u=chDir(it.a),k=280*(1-l.x/380);push={px:u.x*k,py:u.y*k}}break}}}
  return push}
function chOnIce(f){const s=G.ch;return!!(s&&s.items.some(it=>it.k==="ice"&&chInRect(f,it,190,190)))}

// ---------- drawing ----------
function chDrawStatic(M,t){const s=G.ch;if(!s)return;
  for(const it of s.items){if(it.k==="hole"){ctx.save();ctx.translate(it.x,it.y);ctx.rotate(it.a);ctx.fillStyle="#ff5fae";roundRect(ctx,-60,-60,120,120,18);ctx.fill();ctx.strokeStyle="#5a2a3a";ctx.lineWidth=5;ctx.stroke();ctx.fillStyle="rgba(255,255,255,.15)";ctx.fillRect(-44,-6,88,8);ctx.restore()}
    if(it.k==="plank"){ctx.save();ctx.translate(it.x,it.y);ctx.rotate(it.a);ctx.fillStyle="rgba(0,0,0,.2)";ctx.fillRect(-112,-50,230,110);ctx.fillStyle="#c89a5a";ctx.fillRect(-115,-55,230,110);ctx.fillStyle="#a87a3a";for(let x=-115;x<115;x+=29)ctx.fillRect(x,-55,4,110);ctx.restore()}
    if(it.k==="ice"){ctx.save();ctx.translate(it.x,it.y);ctx.rotate(it.a);ctx.fillStyle="rgba(190,235,255,.85)";roundRect(ctx,-95,-95,190,190,20);ctx.fill();ctx.strokeStyle="#fff";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-50,-30);ctx.lineTo(20,-50);ctx.moveTo(-30,30);ctx.lineTo(50,10);ctx.stroke();ctx.restore()}
    if(it.k==="belt"){ctx.save();ctx.translate(it.x,it.y);ctx.rotate(it.a);ctx.fillStyle="#3a3a4a";ctx.fillRect(-95,-60,190,120);ctx.save();ctx.beginPath();ctx.rect(-95,-60,190,120);ctx.clip();ctx.fillStyle="#ffcf3d";const o=(t*240)%50;
      for(let x=-120+o;x<110;x+=50){ctx.beginPath();ctx.moveTo(x,-40);ctx.lineTo(x+20,0);ctx.lineTo(x,40);ctx.lineTo(x-10,40);ctx.lineTo(x+10,0);ctx.lineTo(x-10,-40);ctx.closePath();ctx.fill()}ctx.restore();ctx.restore()}}
  // start / goal
  const st=M.ch.start,gl=M.ch.goal;ctx.textAlign="center";ctx.globalAlpha=.25;outlined(ctx,"START",st.x+st.w/2,st.y+st.h/2+20,"#ff6fb5",64,FONT_D,0);ctx.globalAlpha=1;
  for(let k=0;k<12;k++)for(let r=0;r<2;r++){ctx.fillStyle=(k+r)%2?"#222":"#fff";ctx.fillRect(gl.x+r*20,gl.y+k*(gl.h/12),20,gl.h/12)}
  const fx=gl.x+gl.w/2,fy=gl.y+gl.h/2;ctx.fillStyle="rgba(0,0,0,.25)";ctx.beginPath();ctx.ellipse(fx,fy+6,28,10,0,0,7);ctx.fill();ctx.fillStyle="#5a4a3a";ctx.fillRect(fx-4,fy-110,8,116);
  ctx.fillStyle="#ffcf3d";ctx.beginPath();ctx.moveTo(fx+4,fy-110);ctx.lineTo(fx+70+Math.sin(t*5)*6,fy-92);ctx.lineTo(fx+4,fy-74);ctx.closePath();ctx.fill();outlined(ctx,"🏁",fx+34,fy-84,"#fff",22,FONT_D,3)}
function chDrawItem(it,t,tt,ghost){ctx.save();if(ghost)ctx.globalAlpha=.55;const u=chDir(it.a);
  switch(it.k){
    case"saw":{const p=ghost?{x:it.x,y:it.y}:chSaw(it,tt);ctx.strokeStyle="rgba(60,60,70,.6)";ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(it.x-u.x*125,it.y-u.y*125);ctx.lineTo(it.x+u.x*125,it.y+u.y*125);ctx.stroke();
      ctx.save();ctx.translate(p.x,p.y-6);ctx.rotate(t*14);ctx.fillStyle="#c8ccd8";ctx.beginPath();for(let k=0;k<16;k++){const a=k/16*Math.PI*2,r=k%2?18:27;ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r)}ctx.closePath();ctx.fill();ctx.fillStyle="#5a5a6a";ctx.beginPath();ctx.arc(0,0,7,0,7);ctx.fill();ctx.restore();break}
    case"laser":{const n=chDir(it.a+Math.PI/2),on=ghost||chLaserOn(it,tt),warn=!on&&((tt+it.ph)%2.8+2.8)%2.8>2.3;for(const k of [-1,1]){ctx.fillStyle="#3a3a4a";ctx.beginPath();ctx.arc(it.x+n.x*110*k,it.y+n.y*110*k,12,0,7);ctx.fill();ctx.fillStyle=on?"#ff3a5a":warn?"#ffcf3d":"#6a6a7a";ctx.beginPath();ctx.arc(it.x+n.x*110*k,it.y+n.y*110*k,6,0,7);ctx.fill()}
      if(on){ctx.strokeStyle="rgba(255,60,90,.3)";ctx.lineWidth=14;ctx.beginPath();ctx.moveTo(it.x-n.x*100,it.y-n.y*100);ctx.lineTo(it.x+n.x*100,it.y+n.y*100);ctx.stroke();ctx.strokeStyle="#ff3a5a";ctx.lineWidth=4;ctx.stroke()}
      else if(warn){ctx.strokeStyle="rgba(255,200,60,.5)";ctx.setLineDash([8,8]);ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(it.x-n.x*100,it.y-n.y*100);ctx.lineTo(it.x+n.x*100,it.y+n.y*100);ctx.stroke();ctx.setLineDash([])}break}
    case"fire":{const st=ghost?"on":chFire(it,tt);ctx.translate(it.x,it.y);ctx.rotate(it.a);ctx.fillStyle="#4a4a5a";roundRect(ctx,-22,-22,44,44,8);ctx.fill();ctx.fillStyle="#2a2a36";ctx.fillRect(14,-12,14,24);
      if(st==="on"){for(let k=0;k<3;k++){ctx.fillStyle=["rgba(255,90,40,.75)","rgba(255,170,40,.8)","rgba(255,240,140,.9)"][k];ctx.beginPath();ctx.moveTo(24,-12+k*4);ctx.quadraticCurveTo(140,-34+k*10+Math.sin(t*30)*6,240-k*40,0);ctx.quadraticCurveTo(140,34-k*10,24,12-k*4);ctx.closePath();ctx.fill()}}
      else if(st==="warn"){ctx.fillStyle="rgba(255,150,60,.6)";for(let k=0;k<3;k++){ctx.beginPath();ctx.arc(34+k*10+Math.random()*6,(Math.random()-.5)*10,4,0,7);ctx.fill()}}break}
    case"bar":{const A=ghost?[{a:it.a,x2:it.x+u.x*150,y2:it.y+u.y*150},{a:it.a+Math.PI,x2:it.x-u.x*150,y2:it.y-u.y*150}]:chBar(it,tt);for(const B of A){ctx.strokeStyle="#3a1030";ctx.lineWidth=20;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(it.x,it.y);ctx.lineTo(B.x2,B.y2);ctx.stroke();ctx.strokeStyle="#ff3a5a";ctx.lineWidth=14;ctx.stroke()}
      ctx.fillStyle="#ffcf3d";ctx.beginPath();ctx.arc(it.x,it.y,16,0,7);ctx.fill();break}
    case"bumper":{const fl=performance.now()-(it._hit||0)<150;ctx.fillStyle="rgba(0,0,0,.2)";ctx.beginPath();ctx.ellipse(it.x+4,it.y+10,30,10,0,0,7);ctx.fill();ctx.fillStyle="#7a1020";ctx.beginPath();ctx.arc(it.x,it.y-6,32,0,7);ctx.fill();ctx.fillStyle=fl?"#fff":"#ff3a4a";ctx.beginPath();ctx.arc(it.x,it.y-9,27,0,7);ctx.fill();ctx.fillStyle="#ffcf3d";ctx.beginPath();ctx.arc(it.x,it.y-9,12,0,7);ctx.fill();break}
    case"cannon":{ctx.save();ctx.translate(it.x,it.y);ctx.rotate(it.a);ctx.fillStyle="#2a2a36";ctx.beginPath();ctx.arc(0,0,24,0,7);ctx.fill();ctx.fillStyle="#3a3a4a";roundRect(ctx,0,-13,40,26,6);ctx.fill();ctx.restore();
      if(!ghost)for(const b of chBalls(it,tt)){ctx.fillStyle="rgba(0,0,0,.2)";ctx.beginPath();ctx.ellipse(b.x,b.y+10,16,6,0,0,7);ctx.fill();ctx.fillStyle="#1a1a24";ctx.beginPath();ctx.arc(b.x,b.y-4,18,0,7);ctx.fill();ctx.fillStyle="rgba(255,255,255,.35)";ctx.beginPath();ctx.arc(b.x-6,b.y-10,5,0,7);ctx.fill()}break}
    case"banana":ctx.textAlign="center";ctx.font=`32px ${FONT_D}`;ctx.fillText("🍌",it.x,it.y+10);break;
    case"fan":{ctx.save();ctx.translate(it.x,it.y);ctx.rotate(it.a);ctx.fillStyle="#3a4a5a";roundRect(ctx,-24,-30,30,60,8);ctx.fill();ctx.strokeStyle="rgba(255,255,255,.5)";ctx.lineWidth=3;
      for(let k=0;k<5;k++){const x=((t*300+k*70)%320)+14,y=(k-2)*26;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+40,y);ctx.stroke()}ctx.fillStyle="#9ab0c0";ctx.save();ctx.translate(-8,0);ctx.rotate(t*20);for(let k=0;k<3;k++){ctx.rotate(2.09);ctx.fillRect(0,-4,18,8)}ctx.restore();ctx.restore();break}
    case"wall":{ctx.save();ctx.translate(it.x,it.y);ctx.rotate(it.a);ctx.fillStyle="rgba(0,0,0,.25)";ctx.fillRect(-78,-10,160,36);ctx.fillStyle="#b0563a";ctx.fillRect(-80,-18,160,36);ctx.fillStyle="#8a3a24";for(let x=-80;x<80;x+=32)ctx.fillRect(x,-18,3,36);ctx.fillRect(-80,-1,160,3);ctx.restore();break}
    case"hole":case"plank":case"ice":case"belt":if(ghost){ctx.save();ctx.translate(it.x,it.y);ctx.rotate(it.a);const [w,h]=CH_SIZE[it.k];ctx.strokeStyle="#fff";ctx.lineWidth=3;ctx.setLineDash([10,8]);ctx.strokeRect(-w/2,-h/2,w,h);ctx.setLineDash([]);ctx.restore();ctx.textAlign="center";ctx.font=`34px ${FONT_D}`;ctx.fillText(CH_ITEMS[it.k].i,it.x,it.y+12)}break;
    case"bomb":ctx.strokeStyle="rgba(255,90,60,.8)";ctx.lineWidth=3;ctx.setLineDash([10,8]);ctx.beginPath();ctx.arc(it.x,it.y,140,0,7);ctx.stroke();ctx.setLineDash([]);ctx.textAlign="center";ctx.font=`34px ${FONT_D}`;ctx.fillText("💣",it.x,it.y+12);break}
  ctx.restore()}

// ---------- rounds ----------
function chNewRound(s,now){s.r++;s.ph="pick";s.t0=now;s.of={};s.pk={};s.pl={};s.fin=[];s.dead={};s.gain={};s.rt=0;s.msg="";
  const keys=Object.keys(CH_ITEMS),wsum=keys.reduce((a,k)=>a+CH_ITEMS[k].w,0),roll=()=>{let t=Math.random()*wsum;for(const k of keys){if((t-=CH_ITEMS[k].w)<0)return k}return"saw"};
  for(const p of allPeers()){const o=[];while(o.length<3){const k=roll();if(!o.includes(k))o.push(k)}s.of[p]=o}}
function chScore(s,now){const ps=allPeers(),F=s.fin.filter(p=>ps.includes(p)),n=ps.length,ok=F.length>0&&F.length<n;s.gain={};
  for(const p of ps)s.gain[p]={fin:0,first:0,solo:0,kill:0};
  if(ok){for(const p of F)s.gain[p].fin=10;s.gain[F[0]].first=5;if(F.length===1&&n>2)s.gain[F[0]].solo=5;
    for(const [v,by] of Object.entries(s.dead))if(by&&by!==v&&s.gain[by])s.gain[by].kill+=3}
  for(const p of ps){const g=s.gain[p];s.sc[p]=(s.sc[p]||0)+g.fin+g.first+g.solo+g.kill}
  s.msg=!F.length?"😵 아무도 못 갔다! 너무 어려움 → 0점":F.length===n?"😴 다 통과! 너무 쉬움 → 0점":"";s.ph="score";s.t0=now}
function chOver(s){const ps=allPeers().slice().sort((a,b)=>(s.sc[b]||0)-(s.sc[a]||0));hostEnd(ps.map(p=>({n:peerName(p),v:`${s.sc[p]||0}점`})),`🐔 ${peerName(ps[0])} 우승! (${s.sc[ps[0]]||0}점)`)}

addMode("chicken",{name:"함정 설치 레이스",icon:"🐔",desc:"매 판 함정 하나씩 깔고 다 같이 달리기! 나만 통과하면 점수, 다 통과하면 0점 (탑다운)",min:1,opts:[],
  keys:["🐔 고르기 1·2·3 → 설치 ",{k:"grab"}," (",{k:"shove"}," 회전) → 달리기 · Space 점프"]},{key:"ch",td:true,
  cfg:{spd:.8,get slide(){return!!me._chIce}},
  make(R){return chMap(R)},arena(){return tdMap()},
  start(){G.ch={r:0,ph:"pick",t0:Date.now(),items:[],sc:{},of:{},pk:{},pl:{},fin:[],dead:{},gain:{},rt:0,nid:1,msg:""};chNewRound(G.ch,Date.now())},
  host(){const s=G.ch;if(!s||Date.now()<G.st)return;const now=Date.now(),ps=allPeers(),el=now-s.t0;
    if(s.ph==="pick"){if(el>CH.PICK||ps.every(p=>s.pk[p])){for(const p of ps)if(!s.pk[p])s.pk[p]=s.of[p][Math.floor(Math.random()*3)];s.ph="place";s.t0=now}}
    else if(s.ph==="place"){if(el>CH.PLACE||ps.every(p=>s.pl[p])){s.ph="race";s.t0=now;s.rt=now+CH.GO}}
    else if(s.ph==="race"){const done=ps.every(p=>s.fin.includes(p)||s.dead[p]!==undefined);if(now>s.rt+CH.RACE||done){for(const p of ps)if(!s.fin.includes(p)&&s.dead[p]===undefined)s.dead[p]=null;chScore(s,now)}}
    else if(s.ph==="score"&&el>CH.SCORE){if(ps.some(p=>(s.sc[p]||0)>=CH.WIN)||s.r>=CH.ROUNDS)return chOver(s);chNewRound(s,now)}},
  timeup(){if(G.ch)chOver(G.ch)},
  on(topic,from,d){const s=G.ch,now=Date.now();if(!s)return;
    if(topic==="chp"&&s.ph==="pick"&&s.of[from]&&s.of[from].includes(d.k))s.pk[from]=d.k;
    if(topic==="chl"&&s.ph==="place"&&s.pk[from]&&!s.pl[from]){const M=tdMap(),x=clamp(+d.x||0,40,M.w-40),y=clamp(+d.y||0,40,M.h-40),k=s.pk[from];
      const inZone=q=>x>q.x-60&&x<q.x+q.w+60&&y>q.y-60&&y<q.y+q.h+60;if(k!=="bomb"&&(inZone(M.ch.start)||inZone(M.ch.goal)))return;
      s.pl[from]=true;if(k==="bomb"){s.items=s.items.filter(it=>Math.hypot(it.x-x,it.y-y)>140);s.fx={k:"boom",x,y,at:now};return}
      s.items.push({i:s.nid++,k,x:Math.round(x),y:Math.round(y),a:Math.round((+d.a||0)*100)/100,o:from,ph:Math.round(Math.random()*300)/100});if(s.items.length>60)s.items.shift()}
    if(topic==="chf"&&s.ph==="race"&&!s.fin.includes(from)&&s.dead[from]===undefined){const f=ffeet(from),g=tdMap().ch.goal;if(f&&f.x>g.x-30){s.fin.push(from);s.fx={k:"fin",t:from,n:s.fin.length,at:now}}}
    if(topic==="chd"&&s.ph==="race"&&s.dead[from]===undefined&&!s.fin.includes(from)){s.dead[from]=d.by&&allPeers().includes(d.by)?d.by:null;s.fx={k:"die",t:from,by:s.dead[from],at:now}}},
  lock(){const s=G.ch;if(!s)return true;if(s.ph!=="race")return true;return Date.now()<s.rt||s.fin.includes(myPeer)||s.dead[myPeer]!==undefined||!!me._chFall},
  solids(fx,fy){const s=G.ch;if(!s)return null;return s.items.filter(it=>it.k==="wall"&&Math.abs(it.x-fx)<200&&Math.abs(it.y-fy)<200).map(it=>{const v=Math.abs(Math.sin(it.a))>.5;return v?{x:it.x-18,y:it.y-80,w:36,h:160}:{x:it.x-80,y:it.y-18,w:160,h:36}})},
  act(){const s=G.ch;if(!s)return true;
    if(s.ph==="place"&&s.pk[myPeer]&&!s.pl[myPeer]){const f=feet(me.x,me.y);toHost("chl",{x:Math.round(f.x),y:Math.round(f.y),a:me._cha||0})}
    return true},
  btn(){const s=G.ch;return s&&s.ph==="place"?"📍 설치":"—"},
  tick(dt,now){const s=G.ch,M=tdMap();if(!s||!M.ch)return;chEvents(s);
    if(me._chR!==s.r+":"+s.ph){const was=me._chR;me._chR=s.r+":"+s.ph;
      if(s.ph==="place"){me._cha=0;me.s="ok";me.z=0;if(!was||!was.endsWith("place")){const st=M.ch.start;placeMe({x:st.x+st.w+170-PW/2,y:st.y+st.h/2-PH+8})}}
      if(s.ph==="race"){placeMe(chSpawn(M));me.vx=me.vy=0;me.z=me.vz=0;me.s="ok";me._chFall=0;me._chIce=false;me._chFq=0}}
    const pn=performance.now();
    // placing: you're a free-flying cursor; Q turns the piece
    if(s.ph==="place"){me.vx=me.vy=0;let jx=(keys.right?1:0)-(keys.left?1:0),jy=(tdK.down?1:0)-(tdK.up?1:0);if(tdJoy&&Math.hypot(tdJoy.x,tdJoy.y)>.2){jx=tdJoy.x;jy=tdJoy.y}
      if(BOT&&me._chGo){const dx=me._chGo.x-feet(me.x,me.y).x,dy=me._chGo.y-feet(me.x,me.y).y,l=Math.hypot(dx,dy);jx=l>8?dx/l:0;jy=l>8?dy/l:0}
      me.x=clamp(me.x+jx*560*dt,0,M.w-PW);me.y=clamp(me.y+jy*560*dt,0,M.h-PH);return}
    if(s.ph!=="race"||Date.now()<s.rt||s.fin.includes(myPeer)||s.dead[myPeer]!==undefined)return;
    if(me._chFall){if(pn-me._chFall>900){me._chFall=0}return}
    const tt=chT(),f=feet(me.x,me.y),z=me.z||0;me._chIce=chOnIce(f);
    const h=pn>(me._chInv||0)?chHazard(f,z,tt):null;
    if(h&&h.kill){toHost("chd",{by:h.by});me.fa=Date.now();me._chFall=pn;popup(f.x,f.y-50,h.how,"#fff");if(!BOT&&typeof sfx==="function")sfx("stomp",.7);return}
    if(h&&h.px!=null){me.x+=h.px*dt;me.y+=h.py*dt}
    else if(h&&me.s!=="tumble"){me.vx=h.vx;me.vy=h.vy;me.s="tumble";me.until=now+h.t;if(h.spin)popup(f.x,f.y-40,"🍌 꽈당!","#fff");if(h.bump){const it=s.items.find(q=>q.i===h.bump);if(it)it._hit=pn}if(!BOT&&typeof sfx==="function")sfx("stomp",.45)}
    const g=feet(me.x,me.y);if(z<=0&&!chGround(g)){toHost("chd",{by:chBlame(g)});me.fa=Date.now();me._chFall=pn;if(!BOT&&typeof sfx==="function")sfx("fall",.7);return}
    if(g.x>M.ch.goal.x+20&&pn-(me._chFq||0)>500){me._chFq=pn;toHost("chf",{})}},
  drawAs(c,t){const s=G.ch;if(!s||s.ph!=="race"||s.dead[c.peer]===undefined)return false;if(c.fa&&Date.now()-c.fa<1000)return false;
    ctx.globalAlpha=.45;ctx.textAlign="center";ctx.font=`30px ${FONT_D}`;ctx.fillText("👻",c.gx+PW/2,c.gy+PH-10+Math.sin(t*3)*4);ctx.globalAlpha=1;return true},
  above(c){const s=G.ch;if(!s)return;ctx.textAlign="center";
    if(s.ph==="place"){const k=s.pk[c.peer];if(k&&!s.pl[c.peer]){ctx.font=`30px ${FONT_D}`;ctx.fillText(CH_ITEMS[k].i,c.gx+PW/2,c.gy-c.z-58)}else if(s.pl[c.peer])outlined(ctx,"✓",c.gx+PW/2,c.gy-c.z-58,"#5ef0c0",22,FONT_D,4)}
    if(s.ph==="race"&&s.fin.includes(c.peer))outlined(ctx,s.fin[0]===c.peer?"🥇":"🏁",c.gx+PW/2,c.gy-c.z-36,"#ffcf3d",22,FONT_D,4)},
  deco(t){const s=G.ch;if(!s)return;const tt=s.ph==="race"&&Date.now()>=s.rt?chT():(Date.now()/1000);
    for(const it of s.items)if(!["hole","plank","ice","belt"].includes(it.k))chDrawItem(it,t,tt,false);
    // my piece, following my cursor
    if(s.ph==="place"&&s.pk[myPeer]&&!s.pl[myPeer]){const f=feet(me.x,me.y),it={k:s.pk[myPeer],x:f.x,y:f.y,a:me._cha||0,ph:0},M=tdMap(),bad=k=>{const q=M.ch[k];return f.x>q.x-60&&f.x<q.x+q.w+60&&f.y>q.y-60&&f.y<q.y+q.h+60};
      chDrawItem(it,t,0,true);if(it.k!=="bomb"&&(bad("start")||bad("goal"))){ctx.textAlign="center";outlined(ctx,"🚫 여긴 못 놓아",f.x,f.y+44,"#ff5a6e",18,FONT_D,4)}}
    const e=s.fx;if(e&&e.k==="boom"&&Date.now()-e.at<700){const u=(Date.now()-e.at)/700;ctx.fillStyle=`rgba(255,160,60,${1-u})`;ctx.beginPath();ctx.arc(e.x,e.y,60+u*120,0,7);ctx.fill()}},
  overlay(){const s=G.ch;if(!s)return;const now=Date.now(),ps=allPeers(),el=now-s.t0;
    // scoreboard
    const order=ps.slice().sort((a,b)=>(s.sc[b]||0)-(s.sc[a]||0));ctx.fillStyle="rgba(18,13,34,.78)";roundRect(ctx,14,14,250,40+order.length*24,12);ctx.fill();ctx.textAlign="left";
    outlined(ctx,`🐔 ${s.r}판 · ${CH.WIN}점 먼저`,26,40,"#ffcf3d",18,FONT_D,4);order.forEach((p,i)=>{const sc=s.sc[p]||0;ctx.fillStyle="rgba(255,255,255,.12)";ctx.fillRect(26,52+i*24,150,14);ctx.fillStyle=p===myPeer?"#ffcf3d":peerColor(p);ctx.fillRect(26,52+i*24,150*Math.min(1,sc/CH.WIN),14);
      outlined(ctx,`${peerName(p).slice(0,6)} ${sc}`,182,64+i*24,"#fff",14,FONT_B,3)});
    ctx.textAlign="center";const bar=(dur,col)=>{const u=clamp(1-el/dur,0,1);ctx.fillStyle="rgba(0,0,0,.4)";ctx.fillRect(W/2-160,62,320,8);ctx.fillStyle=col;ctx.fillRect(W/2-160,62,320*u,8)};
    if(s.ph==="pick"){ctx.fillStyle="rgba(14,8,28,.6)";ctx.fillRect(0,0,W,H);outlined(ctx,"🎁 함정 고르기!",W/2,44,"#fff",30,FONT_D,6);bar(CH.PICK,"#ffcf3d");const of=s.of[myPeer]||[],mine=s.pk[myPeer];
      const cw=190,ch2=200,x0=W/2-(cw*3+40)/2,y0=H/2-ch2/2;me._chCards=[];of.forEach((k,i)=>{const it=CH_ITEMS[k],x=x0+i*(cw+20),sel=mine===k;
        ctx.fillStyle=sel?"rgba(255,207,61,.95)":"rgba(18,13,34,.9)";roundRect(ctx,x,y0,cw,ch2,18);ctx.fill();ctx.strokeStyle=it.kill?"#ff5a6e":"#5ac8ff";ctx.lineWidth=4;roundRect(ctx,x,y0,cw,ch2,18);ctx.stroke();
        ctx.font=`58px ${FONT_D}`;ctx.fillText(it.i,x+cw/2,y0+82);outlined(ctx,it.n,x+cw/2,y0+124,sel?"#2a1a0a":"#fff",22,FONT_D,sel?0:4);ctx.fillStyle=sel?"#2a1a0a":"#c8c0dc";ctx.font=`14px ${FONT_B}`;ctx.fillText(it.d,x+cw/2,y0+152);
        outlined(ctx,`${i+1}`,x+22,y0+30,"#ffcf3d",20,FONT_D,4);me._chCards.push({x,y:y0,w:cw,h:ch2,k})});
      hint(mine?"✓ 골랐어! 다른 사람 기다리는 중":"숫자 1·2·3 또는 카드를 눌러서 골라")}
    if(s.ph==="place"){outlined(ctx,"📍 함정 설치!",W/2,44,"#fff",30,FONT_D,6);bar(CH.PLACE,"#5ac8ff");const k=s.pk[myPeer];
      chMini(s);hint(s.pl[myPeer]?"✓ 설치 완료! 기다리는 중":k?["방향키로 이동 · ",{k:"grab"},` ${CH_ITEMS[k].i} 설치 · `,{k:"shove"}," 회전"]:"…")}
    if(s.ph==="race"){if(now<s.rt){outlined(ctx,`${Math.ceil((s.rt-now)/1000)}`,W/2,H/2-80,"#fff",110,FONT_D,12);outlined(ctx,"🏁 깃발까지 달려!",W/2,H/2+10,"#ffcf3d",32,FONT_D,6)}
      else{const l=Math.max(0,s.rt+CH.RACE-now);outlined(ctx,`⏱ ${Math.ceil(l/1000)}`,W/2,44,l<8000?"#ff5a6e":"#fff",30,FONT_D,6);
        if(s.dead[myPeer]!==undefined)hint("👻 아웃! 다른 사람 구경 중");else if(s.fin.includes(myPeer))hint("🏁 골인!");else hint(["🏁 깃발까지! Space 점프 (톱날·레이저·막대 넘기)"])}}
    if(s.ph==="score"){ctx.fillStyle="rgba(18,13,34,.9)";const bw=660,bh=90+ps.length*40,bx=W/2-bw/2,by=H/2-bh/2;roundRect(ctx,bx,by,bw,bh,20);ctx.fill();
      outlined(ctx,s.msg||`🐔 ${s.r}판 결과`,W/2,by+46,s.msg?"#ff9a6e":"#ffcf3d",s.msg?24:28,FONT_D,5);
      order.forEach((p,i)=>{const g=s.gain[p]||{},y=by+86+i*40,sc=s.sc[p]||0,gain=(g.fin||0)+(g.first||0)+(g.solo||0)+(g.kill||0);ctx.textAlign="left";outlined(ctx,peerName(p).slice(0,8),bx+24,y+6,p===myPeer?"#ffcf3d":"#fff",18,FONT_B,4);
        const x0=bx+150,sw=280;ctx.fillStyle="rgba(255,255,255,.1)";ctx.fillRect(x0,y-10,sw,20);ctx.fillStyle=peerColor(p);ctx.fillRect(x0,y-10,sw*Math.min(1,(sc-gain)/CH.WIN),20);
        let cx=x0+sw*Math.min(1,(sc-gain)/CH.WIN);for(const [k,c] of [["fin","#5ef0c0"],["first","#ffcf3d"],["solo","#ff9a3d"],["kill","#ff5a6e"]]){const v=g[k]||0;if(!v)continue;const w=sw*v/CH.WIN;ctx.fillStyle=c;ctx.fillRect(cx,y-10,w,20);cx+=w}
        ctx.textAlign="left";outlined(ctx,`${sc}${gain?` (+${gain})`:""}`,x0+sw+10,y+6,"#fff",16,FONT_D,4);
        const tags=[g.fin?"🏁":"",g.first?"🥇":"",g.solo?"🦸":"",g.kill?`🔪x${g.kill/3}`:""].join("");if(tags){ctx.textAlign="right";outlined(ctx,tags,bx+bw-12,y+6,"#fff",14,FONT_D,3)}});
      ctx.textAlign="center"}}});
// minimap of the whole course while placing, so you can see where everyone else's traps went
function chMini(s){const M=tdMap();if(!M.ch)return;let y0=1e9,y1=-1e9;for(const q of M.ch.fl){y0=Math.min(y0,q.y);y1=Math.max(y1,q.y+q.h)}
  const sc=560/M.w,mw=560,mh=(y1-y0)*sc,mx=W/2-mw/2,my=86;ctx.fillStyle="rgba(18,13,34,.72)";roundRect(ctx,mx-10,my-10,mw+20,mh+20,12);ctx.fill();
  for(const q of M.ch.fl){ctx.fillStyle=q.th==="base"?"#ffd6ea":"#fff";ctx.fillRect(mx+q.x*sc,my+(q.y-y0)*sc,Math.max(2,q.w*sc),Math.max(2,q.h*sc))}
  ctx.font=`12px ${FONT_D}`;ctx.textAlign="center";for(const it of s.items)ctx.fillText(CH_ITEMS[it.k].i,mx+it.x*sc,my+(it.y-y0)*sc+4);
  ctx.strokeStyle="#ffcf3d";ctx.lineWidth=2;ctx.strokeRect(mx+camX*sc,my+(camY-y0)*sc,W*sc,H*sc);
  for(const p of allPeers()){const f=p===myPeer?feet(me.x,me.y):ffeet(p);if(!f)continue;ctx.fillStyle=p===myPeer?"#ffcf3d":peerColor(p);ctx.beginPath();ctx.arc(mx+f.x*sc,my+(f.y-y0)*sc,p===myPeer?5:3.5,0,7);ctx.fill()}}
// who gets the credit when you fall: a hole you stood in, or whatever shoved you last
function chBlame(f){const s=G.ch;for(let i=s.items.length-1;i>=0;i--){const it=s.items[i];if(it.k==="hole"&&chInRect(f,it,150,150))return it.o;if(["bar","bumper","cannon","belt","fan","banana","ice"].includes(it.k)&&Math.hypot(it.x-f.x,it.y-f.y)<360)return it.o}return null}
function chEvents(s){const e=s.fx;if(!e||e.at===me._chfx)return;me._chfx=e.at;if(BOT)return;
  if(e.k==="fin"){toast(`🏁 ${peerName(e.t)} ${e.n===1?"1등 골인!":"골인!"}`);if(typeof sfx==="function")sfx("coin",.6)}
  else if(e.k==="die"&&e.by&&e.by!==e.t){toast(`🔪 ${peerName(e.by)}의 함정에 ${peerName(e.t)} 아웃!`)}
  else if(e.k==="boom"&&typeof sfx==="function")sfx("boom",.6)}
addEventListener("keydown",e=>{if(G.m!=="chicken"||!G.ch||G.ph!=="play"||isTyping(e.target))return;const s=G.ch;
  if(s.ph==="pick"){const m=/^Digit([1-3])$/.exec(e.code);if(m){const k=(s.of[myPeer]||[])[+m[1]-1];if(k)toHost("chp",{k})}}
  if(s.ph==="place"&&actionFor&&actionFor(e.code)==="shove"){me._cha=((me._cha||0)+Math.PI/2)%(Math.PI*2);e.preventDefault()}});
addEventListener("pointerdown",e=>{if(G.m!=="chicken"||!G.ch||G.ph!=="play"||G.ch.ph!=="pick"||!me._chCards)return;const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*W,y=(e.clientY-r.top)/r.height*H;
  for(const c of me._chCards)if(x>c.x&&x<c.x+c.w&&y>c.y&&y<c.y+c.h)toHost("chp",{k:c.k})});
if(typeof HARD_CAP!=="undefined")HARD_CAP.chicken=900;
if(typeof MUS_OF!=="undefined")MUS_OF.chicken="obby";
(function(){const g=MODE_GROUPS.find(g=>g[1].includes("obby"));if(g&&!g[1].includes("chicken"))g[1].push("chicken")})();

// ---------- bots: pick something nasty, drop it on the racing line, then run the course carefully ----------
if(typeof botAI==="function")botAI("chicken",(b,k,dt,now)=>{const s=G.ch,M=tdMap();tdJoy={x:0,y:0};if(!s||!M.ch)return;const ai=aiOf(b),pn=performance.now();
  if(ai.r!==s.r){ai.r=s.r;ai.wp=0;ai.pT=pn+800+Math.random()*3000;ai.lT=0;me._chGo=null}
  if(s.ph==="pick"){if(!s.pk[myPeer]&&pn>ai.pT){const of=s.of[myPeer]||[];const pref=of.find(q=>CH_ITEMS[q].kill&&q!=="hole")||of[Math.floor(Math.random()*of.length)];if(pref)toHost("chp",{k:pref})}return}
  if(s.ph==="place"){if(s.pl[myPeer]||!s.pk[myPeer])return;const P=M.ch.path;
    if(!me._chGo){const i=1+Math.floor(Math.random()*(P.length-2)),a=P[i],c=P[Math.min(P.length-1,i+1)],u=Math.random();me._chGo={x:clamp(a.x+(c.x-a.x)*u+(Math.random()-.5)*60,M.ch.start.x+M.ch.start.w+90,M.ch.goal.x-90),y:a.y+(c.y-a.y)*u+(Math.random()-.5)*60};me._cha=Math.floor(Math.random()*4)*Math.PI/2;ai.lT=pn+1500+Math.random()*4000}
    const f=feet(me.x,me.y);if(Math.hypot(f.x-me._chGo.x,f.y-me._chGo.y)<14&&pn>ai.lT)toHost("chl",{x:Math.round(f.x),y:Math.round(f.y),a:me._cha});return}
  if(s.ph!=="race"||Date.now()<s.rt||s.fin.includes(myPeer)||s.dead[myPeer]!==undefined||me._chFall)return;
  if((me.z||0)>0){if(ai.aj)tdJoy=ai.aj;return}
  const P=M.ch.path,f=feet(me.x,me.y),tt=chT();let i=ai.wp||0;while(i<P.length-1&&(Math.hypot(P[i].x-f.x,P[i].y-f.y)<50||P[i].x<f.x-60))i++;ai.wp=i;
  // aim for the waypoint, shifted sideways if that spot has no floor or something static and deadly
  const W0=P[i],dirx=W0.x-f.x,diry=W0.y-f.y,L=Math.hypot(dirx,diry)||1,nx=-diry/L,ny=dirx/L;let best=null,bs=-1e9;
  for(const o of [0,-60,60,-110,110]){const q={x:W0.x+nx*o,y:W0.y+ny*o},mid={x:(f.x+q.x)/2,y:(f.y+q.y)/2};let sc=-Math.abs(o)*.5;if(!chFloorAt(q))sc-=500;if(!chFloorAt(mid))sc-=300;
    for(const it of s.items){if((it.k==="saw"||it.k==="fire"||it.k==="bumper"||it.k==="cannon"||it.k==="bar")&&Math.hypot(it.x-mid.x,it.y-mid.y)<120)sc-=60;if(it.k==="banana"&&Math.hypot(it.x-mid.x,it.y-mid.y)<40)sc-=80}if(sc>bs){bs=sc;best=q}}
  const dx=best.x-f.x,dy=best.y-f.y,l=Math.hypot(dx,dy)||1;tdJoy={x:dx/l,y:dy/l};
  // wait or hop when something deadly is about to sweep the spot just ahead; hop real gaps
  const ahead={x:f.x+tdJoy.x*40,y:f.y+tdJoy.y*40},look=.16+(1-k.s)*.1,d1=chHazard(ahead,0,tt+look),d2=chHazard(f,0,tt+look*.6);
  const gap=!chFloorAt(ahead)&&chFloorAt({x:f.x+tdJoy.x*170,y:f.y+tdJoy.y*170});
  if(gap||(d1&&d1.kill&&Math.random()<.5+.45*k.s)){const hopOK=s.items.some(it=>(it.k==="saw"||it.k==="laser"||it.k==="bar"||it.k==="cannon")&&Math.hypot(it.x-ahead.x,it.y-ahead.y)<160);
    if(gap||hopOK)jumpQueued=true;else tdJoy={x:-tdJoy.x*.3,y:-tdJoy.y*.3}}
  else if(d2&&d2.kill)jumpQueued=true;
  else if(!chFloorAt(ahead))tdJoy={x:tdJoy.x*.2,y:tdJoy.y*.2};
  ai.aj=tdJoy});
