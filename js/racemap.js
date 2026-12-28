"use strict";
// ---------- 🏁 빨리 오르기 maps: 0 sky (the original) · 1 iceberg (slippery) · 2 spring jungle · 3 factory (conveyors) ----------
// The course itself comes from genRace(seed,height,theme) in play.js; this file has the option and the backdrops.
const RACE_TH=[{i:"🌙",n:"밤하늘",top:"#5ef0c0"},{i:"🧊",n:"빙산",top:"#8fd0f5",gnd:["#5a8fb8","#e8f6ff"]},{i:"🌴",n:"용수철 정글",top:"#7be07a",gnd:["#4a3420","#6fd05a"]},{i:"🏭",n:"공장",top:"#c0a890",gnd:["#3a3640","#ffcf3d"]}];
Object.assign(XOPT,{rmp:"r"});G.opt=Object.assign({},XOPT,G.opt);
MODES.race.opts.push({k:"rmp",label:"맵",vals:["r",0,1,2,3],fmt:v=>RACE_TH[v]?RACE_TH[v].i+" "+RACE_TH[v].n:"🎲 랜덤"});
const raceTheme=()=>G.m==="tt"?(TT.th<4?TT.th:0):RACE_TH[G.opt.rmp]?+G.opt.rmp:Math.floor(rng((G.sd||1)*31+7)()*4);
{const _or=onRound;onRound=function(){_or();me.ri=null;me.rz=me.rs=0;me.hk=null;if(!BOT)RI.bn=[];if(G.m==="race"&&G.ph==="play"&&!BOT){const h=RACE_TH[raceTheme()];toast(h.i+" "+h.n)}}}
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

// ---------- one gimmick per map. All of them follow the course clock, so a time trial meets them the same way every try ----------
const BLINK={per:3.8,on:3};let RACE_H=[],RACE_B=[];
const rcT=()=>G.m==="tt"?TT.t:performance.now()/1000,rcH=()=>G.m==="tt"?TT.H||[]:RACE_H;
{const _g=genRace;genRace=function(seed,rh,th){const c=_g(seed,rh,th),H1=c.H=[];if(th===undefined)return c;const R=rng((seed||1)*13+91),M=c.P.filter(p=>!p.side&&!p.ground&&!p.finish),plain=p=>!p.mv&&!p.crumble&&!p.spring&&!p.cp;
  // evenly spread spots up the course
  const spots=(n,ok)=>{const o=[];for(let k=0;k<n;k++){const a=Math.floor((k+.35)*M.length/(n+.2));for(let i=a;i<Math.min(a+4,M.length-4);i++)if(ok(M[i],i)&&!o.includes(i)){o.push(i);break}}return o};
  if(th===0)for(const i of spots(3,(p,i)=>i>1&&plain(p)))M[i].bl=Math.round(R()*380)/100;
  if(th===1)for(const i of spots(5,(p,i)=>i>2)){const p=M[i];H1.push({k:"snow",x:Math.round(p.x+p.w/2+(R()-.5)*160),y0:p.y-560,y1:p.y+360,per:Math.round((3+R()*1.2)*100)/100,ph:Math.round(R()*400)/100})}
  if(th===2)for(const i of spots(3,p=>!p.mv&&!p.spring)){const p=M[i],q=M[i+3];const y0=q.y-30,y1=p.y+10,busy=x=>x<40||x>W-40||c.P.some(o=>!o.ground&&o.y>y0-10&&o.y<y1&&x>(o.mv?o.bx-o.ax:o.x)-46&&x<(o.mv?o.bx+o.ax:o.x)+o.w+46);
    // a vine never crosses a step (you couldn't land on it): try beside the first step, then further out
    const d=q.x+q.w/2>p.x+p.w/2?1:-1,x=[34,60,95,140,190].flatMap(e=>[d,-d].map(s=>Math.round(p.x+p.w/2+s*(p.w/2+e)))).find(x=>!busy(x));if(x!==undefined)H1.push({k:"vine",x,y0,y1})}
  if(th===3)for(const i of spots(4,p=>!p.mv&&!p.spring)){const p=M[i];H1.push({k:"wind",x:Math.round(clamp(p.x+p.w/2+(R()<.5?-1:1)*(p.w/2+70),70,W-70)),y0:p.y-430,y1:p.y+30,w:108,ph:Math.round(R()*420)/100})}
  return c}}
const windOn=h=>(rcT()+h.ph)%4.2<2.7,snowY=h=>{const d=((rcT()+h.ph)%h.per)*430;return d<h.y1-h.y0?h.y0+d:null};
function raceGimmicks(now,dt){const cx=me.x+PW/2,cy=me.y+PH/2;if(me.s==="held")return;
  for(const h of rcH()){if(cy<h.y0-60||cy>h.y1+60)continue;
    if(h.k==="wind"){if(Math.abs(cx-h.x)<h.w/2&&cy<h.y1&&windOn(h)){me.vy=Math.max(-640,me.vy-6400*dt);me.onGround=false;if(me.s==="tumble")me.s="ok"}}
    else if(h.k==="vine"){if(me.s!=="ok"||me.onGround||now<(me.vnI||0)||Math.abs(cx-h.x)>28||cy<h.y0||cy>h.y1)continue;if(cy<h.y0+24){me.vy=-JUMP*.86;me.vnI=now+900}else if(me.vy>-330){me.vy=-330;me.jumping=false;if(!keys.left&&!keys.right)me.x+=(h.x-cx)*Math.min(1,dt*14)}}
    else if(h.k==="snow"){const y=snowY(h);if(y===null||now<(me.snI||0)||Math.hypot(cx-h.x,cy-y)>24+26)continue;me.snI=now+1100;if(G.m==="race"&&riBlock())continue;me.s="tumble";me.until=now+420;me.vx=(cx>=h.x?1:-1)*250;me.vy=-190;me.onGround=false;if(!BOT){popup(cx,me.y-16,"퍽!","#bfe8ff");if(typeof sfx==="function")sfx("stomp",.6)}}}}
function raceGimDraw(t){for(const h of rcH()){if(h.y1<camY-60||h.y0>camY+H+60)continue;
  if(h.k==="vine"){ctx.lineWidth=11;ctx.strokeStyle="#000";const path=()=>{ctx.beginPath();for(let y=h.y0;y<=h.y1;y+=14)ctx.lineTo(h.x+Math.sin(y/38+t*1.3)*5,y);ctx.stroke()};path();ctx.lineWidth=6;ctx.strokeStyle="#4fb040";path();
    for(let y=h.y0+16,i=0;y<h.y1;y+=38,i++){const d=i%2?1:-1,x=h.x+Math.sin(y/38+t*1.3)*5;ctx.fillStyle="#000";ctx.beginPath();ctx.ellipse(x+d*14,y,14,8,d*.5,0,7);ctx.fill();ctx.fillStyle="#8ae070";ctx.beginPath();ctx.ellipse(x+d*14,y,11,5.5,d*.5,0,7);ctx.fill()}}
  else if(h.k==="wind"){const on=windOn(h);ctx.fillStyle="#000";roundRect(ctx,h.x-h.w/2-4,h.y1-4,h.w+8,26,8);ctx.fill();ctx.fillStyle=on?"#ffcf3d":"#77707f";roundRect(ctx,h.x-h.w/2,h.y1,h.w,18,6);ctx.fill();ctx.fillStyle="#1b1530";for(let i=0;i<5;i++)ctx.fillRect(h.x-h.w/2+12+i*19,h.y1+5,9,8);
    if(on){const g=ctx.createLinearGradient(0,h.y0,0,h.y1);g.addColorStop(0,"rgba(255,255,255,0)");g.addColorStop(1,"rgba(255,255,255,.22)");ctx.fillStyle=g;ctx.fillRect(h.x-h.w/2,h.y0,h.w,h.y1-h.y0);ctx.strokeStyle="rgba(255,255,255,.75)";ctx.lineWidth=5;ctx.lineCap="round";
      for(let i=0;i<7;i++){const L=h.y1-h.y0-40,y=h.y1-20-((t*520+i*L/7)%L),x=h.x-h.w/2+18+(i*37)%(h.w-34);ctx.beginPath();ctx.moveTo(x,y+26);ctx.lineTo(x,y);ctx.stroke()}ctx.lineCap="butt"}}
  else if(h.k==="snow"){const y=snowY(h);if(y===null)continue;ctx.fillStyle="#000";ctx.beginPath();ctx.arc(h.x,y,29,0,7);ctx.fill();ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(h.x,y,26,0,7);ctx.fill();ctx.save();ctx.translate(h.x,y);ctx.rotate(t*7);ctx.fillStyle="#cfe6f5";for(const [a,r,s] of [[0,13,6],[2,15,5],[4.1,11,7]]){ctx.beginPath();ctx.arc(Math.cos(a)*r,Math.sin(a)*r,s,0,7);ctx.fill()}ctx.restore()}}
  if(G.m==="race")riDraw(t)}

// ---------- 🎁 items (빨리 오르기 only): boxes on the way up, one in hand, grab button to use. The further behind, the better the draw ----------
const RI_T={hook:{i:"🪝",n:"갈고리"},ban:{i:"🍌",n:"바나나"},ice:{i:"❄️",n:"얼리기"},sh:{i:"🛡️",n:"보호막"}},RI={bn:[],id:1,on:false};
function raceSetup(c){RACE_H=c.H||[];RACE_B=[];const M=c.P.filter(p=>!p.side&&!p.ground&&!p.finish);for(let i=2;i<M.length-1;i+=4){let p=M[i];if(p.spring)p=M[i+1];if(!p||p.spring||p.finish)continue;RACE_B.push({p,bk:{}})}}
const riXY=b=>({x:pxOf(b.p)+b.p.w/2+b.p.w*.28,y:b.p.y-40});
function riRank(){let up=0,n=0;const done=G.fin.map(f=>f[2]);for(const [p,o] of others){if(peerStale(p))continue;n++;if(done.includes(p)||o.dy<me.y-20)up++}return n?up/n:-1} // 0 = leading … 1 = last, -1 = alone
function riRoll(){const r=riRank();if(r<0)return"hook";const w={hook:1+5*r,ice:r>0?1+4*r:0,ban:5-4*r,sh:3.5-2.5*r};let s=0;for(const k in w)s+=w[k];s*=Math.random();for(const k in w)if((s-=w[k])<0)return k;return"hook"}
const riBlock=()=>{if(performance.now()>=(me.rs||0))return false;me.rs=0;if(!BOT){popup(me.x+PW/2,me.y-24,"막음!","#5ef0c0");if(typeof sfx==="function")sfx("coin",.7)}return true};
const riIdx=p=>MAPS.race.indexOf(p),riBx=b=>{const p=MAPS.race[b.pi];return p?{x:pxOf(p)+b.off,y:p.y,p}:null};
function riStep(now){
  if(room&&!RI.on){RI.on=true;HITS.push("ri");room.on("ri",m=>onHit("ri",m));room.on("rbn",m=>{const d=m.data||{};if(!m.sameTab&&G.m==="race"&&RI.bn.length<40)RI.bn.push({i:String(d.i),pi:d.pi|0,off:+d.off||0,o:String(m.peer),at:performance.now()})});room.on("rbx",m=>{const d=m.data||{};if(!m.sameTab)RI.bn=RI.bn.filter(b=>b.i!==String(d.i))})}
  if(me.hk){const h=me.hk,u=(now-h.t)/300,p=h.p,tx=pxOf(p)+clamp(h.off,20,p.w-20)-PW/2,ty=p.y-PH-3;me.vx=me.vy=0;if(u>=1||p.broken){me.x=u>=1?tx:me.x;me.y=u>=1?ty:me.y;me.hk=null}else{const e=u*(2-u);me.x=h.x+(tx-h.x)*e;me.y=h.y+(ty-h.y)*e;return}}
  if(!playing()||me.finished||me.s==="held")return;const cx=me.x+PW/2;
  if(!me.ri)for(const b of RACE_B){if(now<(b.bk[myPeer]||0))continue;const q=riXY(b);if(Math.abs(cx-q.x)<38&&Math.abs(me.y+PH/2-q.y)<48){b.bk[myPeer]=now+12000;me.ri=riRoll();me.riT=now;if(!BOT){popup(q.x,q.y-20,RI_T[me.ri].i+" "+RI_T[me.ri].n,"#ffcf3d");if(typeof sfx==="function")sfx("coin",.7)}break}}
  if(me.onGround&&me.s==="ok")for(const b of RI.bn){if(b.o===myPeer&&now-b.at<60000)continue;const q=riBx(b);if(!q||me.plat!==q.p||Math.abs(cx-q.x)>28)continue;RI.bn=RI.bn.filter(x=>x!==b);send("rbx",{i:b.i});if(riBlock())break;me.s="tumble";me.until=now+700;me.vx=me.f*520;me.vy=-260;me.onGround=false;if(!BOT){popup(cx,me.y-16,"꽈당!","#ffcf3d");if(typeof sfx==="function")sfx("stomp",.6)}break}}
function riAbove(){const done=G.fin.map(f=>f[2]);let b=null,by=-1e9;for(const [p,o] of others){if(peerStale(p)||done.includes(p))continue;if(o.dy<me.y-20&&o.dy>by){by=o.dy;b=p}}return b}
function riUse(){const k=me.ri,now=performance.now(),cx=me.x+PW/2,fy=me.y+PH;if(!k||me.s!=="ok"||frozen()||me.hk||me.finished)return false;const say=(s,c)=>{if(!BOT)popup(cx,me.y-20,s,c||"#a99cc8")};
  if(k==="hook"){let q=null;for(const p of MAPS.race){const up=fy-p.y;if(p.broken||p.finish||p.spring||up<60||up>400||Math.abs(pxOf(p)+p.w/2-cx)>620)continue;if(!q||p.y<q.y)q=p}if(!q){say("위에 발판 없음");return false}me.hk={x:me.x,y:me.y,p:q,off:clamp(cx-pxOf(q),30,q.w-30),t:now};me.onGround=false;me.jumping=false}
  else if(k==="ban"){if(!me.onGround||!me.plat||me.plat.ground||riIdx(me.plat)<0){say("발판 위에서만");return false}const b={i:myPeer+"-"+RI.id++,pi:riIdx(me.plat),off:Math.round(cx-pxOf(me.plat)),o:myPeer,at:now};RI.bn.push(b);if(RI.bn.length>40)RI.bn.shift();send("rbn",{i:b.i,pi:b.pi,off:b.off})}
  else if(k==="ice"){const t=riAbove();if(!t){say("위에 상대 없음");return false}send("ri",{t,k:"ice"});say("❄️ "+peerName(t),"#9fdcff")}
  else me.rs=now+15000;
  me.ri=null;if(!BOT&&typeof sfx==="function")sfx(k==="ice"?"power":"throw",.7);pushPresence(true);return true}
{const _dg=doGrab;doGrab=function(){if(G.m==="race"&&me.ri&&!me.holding&&playing()){riUse();return}_dg()}}
{const _fz=frozen;frozen=function(){return _fz()||(G.m==="race"&&performance.now()<(me.rz||0))}}
{const _rc=receive;receive=function(kind,from,d){if(kind==="ri"){if(G.m!=="race"||!playing()||me.finished||performance.now()<(me.rz||0)+2500)return;if(riBlock())return;me.rz=performance.now()+1000;me.vx=0;me.hk=null;if(!BOT){popup(me.x+PW/2,me.y-24,"❄️ 꽁꽁!","#9fdcff");if(typeof sfx==="function")sfx("wrong",.6)}pushPresence(true);return}
  if(G.m==="race"&&(kind==="shove"||kind==="stomp")&&riBlock())return;_rc(kind,from,d)}}
function riBot(b){const now=performance.now();if(!me.ri||now-(me.riT||0)<700+(b.br.riW??(b.br.riW=Math.random()*1800)))return;if(me.ri==="ban"&&riRank()>=1){if(now-me.riT>9000)me.ri=null;return}if(riUse()){b.br.riW=undefined}else if(now-me.riT>12000)me.ri=null}
function riDraw(t){for(const b of RACE_B){if(performance.now()<(b.bk[myPeer]||0))continue;const q=riXY(b),y=q.y+Math.sin(t*3+q.x)*5;if(y<camY-40||y>camY+H+40)continue;ctx.save();ctx.translate(q.x,y);ctx.rotate(Math.sin(t*2+q.x)*.12);ctx.fillStyle="#000";roundRect(ctx,-20,-20,40,40,10);ctx.fill();ctx.fillStyle="#ff7a93";roundRect(ctx,-17,-17,34,34,8);ctx.fill();ctx.textAlign="center";outlined(ctx,"?",0,10,"#fff",27,FONT_D,5);ctx.restore()}
  ctx.textAlign="center";for(const b of RI.bn){const q=riBx(b);if(!q||q.p.broken||q.y<camY-40||q.y>camY+H+40)continue;ctx.font=`26px ${FONT_D}`;ctx.fillText("🍌",q.x,q.y-2)}
  if(me.hk){const p=me.hk.p;ctx.strokeStyle="#000";ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(me.x+PW/2,me.y+8);ctx.lineTo(pxOf(p)+me.hk.off,p.y);ctx.stroke();ctx.strokeStyle="#d8d8e8";ctx.lineWidth=3;ctx.stroke()}}
function riMark(c,t){const o=c.isMe?null:others.get(c.peer),n=performance.now(),v=c.isMe?(n<(me.rz||0)?1:0)|(n<(me.rs||0)?2:0):(o&&o.p.ri|0);if(!v)return;const x=c.x+PW/2,y=c.y+PH/2;
  if(v&2){ctx.strokeStyle="#000";ctx.lineWidth=6;ctx.beginPath();ctx.arc(x,y,42+Math.sin(t*5)*2,0,7);ctx.stroke();ctx.strokeStyle="#5ef0c0";ctx.lineWidth=3;ctx.stroke();ctx.fillStyle="rgba(94,240,192,.16)";ctx.fill()}
  if(v&1){ctx.fillStyle="rgba(159,220,255,.6)";roundRect(ctx,x-31,y-35,62,70,10);ctx.fill();ctx.strokeStyle="#fff";ctx.lineWidth=3;ctx.stroke();ctx.fillStyle="rgba(255,255,255,.8)";ctx.fillRect(x-22,y-27,8,24)}}
function riHud(now){if(!me.ri||me.finished)return;const x=W/2,y=H-92,u=Math.min(1,(now-(me.riT||0))/250),s=1+.35*(1-u);ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.fillStyle="#000";roundRect(ctx,-39,-39,78,82,20);ctx.fill();ctx.fillStyle="#fff";roundRect(ctx,-35,-35,70,70,17);ctx.fill();ctx.textAlign="center";ctx.fillStyle="#1b1530";ctx.font=`42px ${FONT_D}`;ctx.fillText(RI_T[me.ri].i,0,15);ctx.restore();if(!touchMode())hintBar([{k:"grab"}," "+RI_T[me.ri].n],H-28)}
