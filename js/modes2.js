"use strict";
// ---------- new modes: 경찰과 도둑, 물풍선, 무궁화꽃, 프롭헌트 (top-down) · 유리다리, 차오르는 용암, 왕의 언덕 (platformer) ----------
Object.assign(XOPT,{ct:60});G.opt=Object.assign({},XOPT,G.opt);
XKEYS.push("cr","wb","mg","pp","gs","lv","kh");XTOPICS.push("ccatch","clever","wbp","wbi","mg","mtag","pdg","phit","gbr","gok","gfin");
const nowMs=()=>Date.now();
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const sfx2=(n,v)=>{if(typeof sfx==="function")sfx(n,v)};
const ffeet=id=>{const q=posOf(id);return q?feet(q.x,q.y):null};
const GEN_THEMES=["school","hospital","mart","ship","house","dungeon"];

// ================= 👮 경찰과 도둑 =================
function makeCops(R){
  const M=genMap(R,GEN_THEMES[Math.floor(R()*GEN_THEMES.length)],true); // big map: room to run
  // jail = a cage in the room closest to the middle that is big enough
  const T=MG_T,big=M.rooms.filter(r=>r.w>=7&&r.h>=6),rooms=big.length?big:M.rooms;
  const room=rooms.slice().sort((a,b)=>Math.hypot((a.x+a.w/2)*T-M.w/2,(a.y+a.h/2)*T-M.h/2)-Math.hypot((b.x+b.w/2)*T-M.w/2,(b.y+b.h/2)*T-M.h/2))[0];
  const cx=(room.x+room.w/2)*T,cy=(room.y+room.h/2)*T-20,cw=210,ch=140,cage={x:cx-cw/2,y:cy-ch/2,w:cw,h:ch};
  const pad=70,hit=q=>q.x<cage.x+cage.w+pad&&q.x+(q.w||0)>cage.x-pad&&q.y<cage.y+cage.h+pad+60&&q.y+(q.h||0)>cage.y-pad;
  M.walls=M.walls.filter(w=>w.gen||!hit(w));M.rocks=M.rocks.filter(r=>!hit({x:r.x-r.r,y:r.y-r.r,w:r.r*2,h:r.r*2}));M.spots=[];
  const t=10,bar={top:"#9aa4b4",side:"#5a6474",deco:jailDeco,jail:1};
  M.walls.push(Object.assign({x:cage.x,y:cage.y,w:cage.w,h:t,z:56},bar),Object.assign({x:cage.x,y:cage.y+cage.h-t,w:cage.w,h:t,z:56},bar),
    Object.assign({x:cage.x,y:cage.y,w:t,h:cage.h,z:56},bar),Object.assign({x:cage.x+cage.w-t,y:cage.y,w:t,h:cage.h,z:56},bar));
  M.cage=cage;M.lever={x:cx,y:cage.y+cage.h+64};M.grid=null;M.noDark=1;return M}
function jailDeco(q,z){ctx.fillStyle="rgba(0,0,0,.45)";if(q.w>q.h)for(let x=q.x+6;x<q.x+q.w;x+=16)ctx.fillRect(x,q.y-z,4,q.h+z);else for(let y=q.y-z+6;y<q.y+q.h;y+=16)ctx.fillRect(q.x,y,q.w,4)}
const inCage=(M,f)=>M.cage&&f.x>M.cage.x+8&&f.x<M.cage.x+M.cage.w-8&&f.y>M.cage.y+8&&f.y<M.cage.y+M.cage.h-4;
const isCop=p=>!!(G.cr&&G.cr.cp.includes(p)),jailed=p=>!!(G.cr&&G.cr.jail.includes(p));
function copsOver(s,copsWin){const ps=allPeers(),cops=s.cp.filter(p=>ps.includes(p)),th=ps.filter(p=>!s.cp.includes(p));
  const C=cops.sort((a,b)=>(s.n[b]|0)-(s.n[a]|0)).map(p=>({n:peerName(p),v:`👮 ${s.n[p]|0}명 체포`})),
    Tf=th.filter(p=>!s.jail.includes(p)).map(p=>({n:peerName(p),v:`🏃 탈출 성공${s.rs[p]?` · 구출 ${s.rs[p]}번`:""}`})),Tj=th.filter(p=>s.jail.includes(p)).map(p=>({n:peerName(p),v:"⛓ 수감"}));
  hostEnd(copsWin?[...C,...Tj,...Tf]:[...Tf,...Tj,...C],copsWin?"👮 경찰 승리! 전원 체포":`🏃 도둑 승리! (${Tf.length}명 탈출)`)}
addMode("cops",{name:"경찰과 도둑",icon:"👮",desc:"잡히면 감옥, 동료가 레버로 구출 (탑다운)",min:2,
  opts:[{k:"ct",label:"시간",vals:[45,60,90],fmt:v=>v+"초"}],keys:["👮 경찰은 몸으로 터치 · 🏃 도둑은 레버로 동료 구출 · ",{k:"grab"}," 대시"]},{key:"cr",td:true,
  cfg:{dcd:()=>isCop(myPeer)?3000:1500},
  make:makeCops,arena(){return tdMap()},
  start(){const ps=shuffled(allPeers()),k=Math.max(1,Math.round(ps.length/3.4));const imm={};for(const p of ps.slice(k))imm[p]=G.st+4500;G.cr={cp:ps.slice(0,k),jail:[],imm,lv:0,n:{},rs:{},end:G.st+([45,60,90].includes(G.opt.ct)?G.opt.ct:60)*1000,ev:null}},
  host(){const s=G.cr;if(!s||nowMs()<G.st)return;const ps=allPeers();s.jail=s.jail.filter(p=>ps.includes(p));
    if(!s.cp.some(p=>ps.includes(p))){const th=ps.filter(p=>!s.cp.includes(p));if(th.length)s.cp.push(th[0])}
    const th=ps.filter(p=>!s.cp.includes(p));if(th.length&&th.every(p=>s.jail.includes(p)))return copsOver(s,true);if(nowMs()>=s.end)copsOver(s,false)},
  on(topic,from,d){const s=G.cr,now=nowMs();if(!s||now<G.st)return;
    if(topic==="ccatch"){const t=String(d.t||"");if(!s.cp.includes(from)||s.cp.includes(t)||s.jail.includes(t)||!allPeers().includes(t)||now<(s.imm[t]||0))return;
      s.jail.push(t);s.n[from]=(s.n[from]|0)+1;s.ev={k:"c",t,by:from,at:now}}
    if(topic==="clever"){if(s.cp.includes(from)||s.jail.includes(from)||!s.jail.length||now<s.lv)return;for(const p of s.jail)s.imm[p]=now+3000;s.rs[from]=(s.rs[from]|0)+s.jail.length;s.jail=[];s.lv=now+6000+500*Math.max(0,allPeers().length-s.cp.length-2);s.ev={k:"r",by:from,at:now}}},
  round(){const M=tdMap(),s=G.cr;if(s&&s.cp.includes(myPeer))return placeMe(tdNear(M,M.lever.x,M.lever.y+60));let q=tdSpawn(M);for(let i=0;i<60;i++){const c=tdSpawn(M);if(Math.hypot(c.x+PW/2-M.lever.x,c.y+PH-M.lever.y)>520){q=c;break}}placeMe(q)},
  speed(){if(!isCop(myPeer))return 1;const s=G.cr,n=allPeers().length,k=s?s.cp.length:1,r=(n-k)/Math.max(1,k);return clamp(.95+.02*(r-1),.95,1)},
  lock(){return isCop(myPeer)&&nowMs()<G.st+3000},
  above(c){if(isCop(c.peer)){const x=c.x+PW/2,y=c.y-6;ctx.fillStyle="#000";roundRect(ctx,x-19,y-11,38,13,5);ctx.fill();ctx.fillStyle="#2a4aa8";roundRect(ctx,x-17,y-9,34,10,4);ctx.fill();ctx.fillStyle="#ffcf3d";ctx.fillRect(x-3,y-8,6,6)}
    else if(G.cr&&nowMs()<(G.cr.imm[c.peer]||0)){ctx.globalAlpha=.6;ctx.strokeStyle="#5ef0c0";ctx.lineWidth=3;ctx.beginPath();ctx.arc(c.x+PW/2,c.y+PH/2,34,0,7);ctx.stroke();ctx.globalAlpha=1}},
  tick(dt,now){const s=G.cr;if(!s)return;const M=tdMap(),f=feet(me.x,me.y);
    if(s.ev&&s.ev.at!==xtL.ev){xtL.ev=s.ev.at;if(s.ev.k==="c"){const q=posOf(s.ev.t);if(q)popup(q.x+PW/2,q.y-20,"체포!","#6ea8ff");sfx2("tag")}else{popup(M.lever.x,M.lever.y-60,"구출!","#5ef0c0");confetti(M.lever.x,M.lever.y-20);sfx2("power")}}
    if(!playing())return;
    if(jailed(myPeer)){if(!inCage(M,f)){placeMe({x:M.cage.x+M.cage.w/2-PW/2+(Math.random()-.5)*80,y:M.cage.y+M.cage.h/2-PH+8})}return}
    if(inCage(M,f)){placeMe(tdNear(M,M.lever.x+(Math.random()-.5)*60,M.lever.y+50));return}
    if(now-xtReq<200)return;
    if(isCop(myPeer)&&nowMs()>=G.st+3000){for(const [p,o] of others){if(isCop(p)||jailed(p)||nowMs()<(s.imm[p]||0))continue;const g=feet(o.dx,o.dy);if(Math.hypot(f.x-g.x,f.y-g.y)<FR*2+12){xtReq=now;toHost("ccatch",{t:p});break}}}
    else if(s.jail.length&&nowMs()>=s.lv&&dist(f,M.lever)<46){me._lvh=(me._lvh||0)+dt;if(me._lvh>=.6){me._lvh=0;xtReq=now;toHost("clever",{})}}else me._lvh=0},
  deco(t){const s=G.cr,M=tdMap();if(!M.lever)return;const L=M.lever,ready=s&&nowMs()>=s.lv&&s.jail.length;
    ctx.fillStyle="rgba(0,0,0,.3)";ctx.beginPath();ctx.ellipse(L.x,L.y+6,30,9,0,0,7);ctx.fill();
    ctx.fillStyle="#000";roundRect(ctx,L.x-22,L.y-12,44,20,6);ctx.fill();ctx.fillStyle="#5a6474";roundRect(ctx,L.x-20,L.y-10,40,16,5);ctx.fill();
    const a=ready?-.6:.6;ctx.save();ctx.translate(L.x,L.y-6);ctx.rotate(a);ctx.fillStyle="#000";ctx.fillRect(-4,-40,8,40);ctx.fillStyle="#c8ccd8";ctx.fillRect(-2,-38,4,36);
    ctx.fillStyle=ready?"#5ef0c0":"#ff5a6e";ctx.beginPath();ctx.arc(0,-40,8,0,7);ctx.fill();ctx.restore();
    if(ready){ctx.strokeStyle=`rgba(94,240,192,${.4+Math.sin(t*6)*.3})`;ctx.lineWidth=4;ctx.beginPath();ctx.arc(L.x,L.y,46,0,7);ctx.stroke()}
    if(ready&&!isCop(myPeer)){ctx.setLineDash([8,8]);ctx.strokeStyle="rgba(255,255,255,.6)";ctx.lineWidth=3;ctx.beginPath();ctx.arc(L.x,L.y,46,0,7);ctx.stroke();ctx.setLineDash([])}
    if(me._lvh>0){const k=Math.min(1,me._lvh/.6);ctx.strokeStyle="#000";ctx.lineWidth=14;ctx.beginPath();ctx.arc(L.x,L.y,58,0,7);ctx.stroke();ctx.strokeStyle="#ffcf3d";ctx.lineWidth=9;ctx.beginPath();ctx.arc(L.x,L.y,58,-Math.PI/2,-Math.PI/2+k*Math.PI*2);ctx.stroke();
      ctx.textAlign="center";outlined(ctx,`구출 중 ${Math.round(k*100)}%`,L.x,L.y-82,"#ffcf3d",20,FONT_D,5)}
    else if(ready&&!isCop(myPeer)&&!jailed(myPeer)){ctx.textAlign="center";outlined(ctx,"여기 잠깐 서 있기!",L.x,L.y-82,"#5ef0c0",18,FONT_B,4)}
    ctx.textAlign="center";outlined(ctx,s&&!ready&&s.jail.length?`🔒 ${secs(s.lv-nowMs())}`:"레버",L.x,L.y+34,"#f4eefc",15,FONT_B,4);
    const c=M.cage;ctx.fillStyle="rgba(20,20,30,.35)";ctx.fillRect(c.x,c.y,c.w,c.h);outlined(ctx,"⛓ 감옥",c.x+c.w/2,c.y+c.h/2+6,"rgba(255,255,255,.5)",18,FONT_B,3)},
  overlay(){const s=G.cr;if(!s)return;timerText(s.end);const ps=allPeers(),th=ps.filter(p=>!s.cp.includes(p));
    ctx.textAlign="left";outlined(ctx,`⛓ 수감 ${s.jail.length}/${th.length}`,16,36,"#f4eefc",22);
    if(isCop(myPeer))hint(["👮 도둑 터치 = 체포 · 레버 방어 · ",{k:"grab"}," 대시"],"#6ea8ff");
    else if(jailed(myPeer))hint("⛓ 수감 중 · 구출 대기","#a99cc8");
    else hint(s.jail.length?"🔓 레버 원에서 게이지 채우기 = 전원 구출":["🏃 경찰 피해 도망! ",{k:"grab"}," 대시"])}
});

// ================= 💧 물풍선 (봄버맨) =================
const WB={C:64,GW:15,GH:11,FUSE:2500,EXP:500};
const wbStatic=(x,y)=>x===0||y===0||x===WB.GW-1||y===WB.GH-1||(x%2===0&&y%2===0);
const wbSpawns=[[1,1],[13,9],[13,1],[1,9],[7,1],[7,9],[1,5],[13,5]];
function makeBomber(){const C=WB.C,walls=[];
  for(let y=0;y<WB.GH;y++)for(let x=0;x<WB.GW;x++)if(wbStatic(x,y))walls.push({x:x*C,y:y*C,w:C,h:C,z:40,top:"#8a8a9a",side:"#5a5a6a",stat:1});
  return{id:"bomber",w:WB.GW*C,h:WB.GH*C,walls,stat:walls.slice(),void:"#14201a",noDark:1,floor(){for(let y=0;y<WB.GH;y++)for(let x=0;x<WB.GW;x++){ctx.fillStyle=(x+y)%2?"#5aa04a":"#64aa52";ctx.fillRect(x*C,y*C,C,C)}}}}
const wbCell=f=>Math.floor(f.y/WB.C)*WB.GW+Math.floor(f.x/WB.C),wbXY=c=>({x:(c%WB.GW)*WB.C+WB.C/2,y:Math.floor(c/WB.GW)*WB.C+WB.C/2});
function wbBoxes(M,s){if(!s||M.bxk===s.bx)return;M.bxk=s.bx;M.walls=M.stat.slice();
  for(let i=0;i<s.bx.length;i++)if(s.bx[i]==="1"){const x=i%WB.GW,y=Math.floor(i/WB.GW);M.walls.push({x:x*WB.C+2,y:y*WB.C+2,w:WB.C-4,h:WB.C-4,z:36,top:"#c89050",side:"#8a5a2a",deco:crateDeco})}M.grid=null}
function crateDeco(q,z){ctx.strokeStyle="rgba(0,0,0,.35)";ctx.lineWidth=3;ctx.strokeRect(q.x+5,q.y-z+5,q.w-10,q.h-10);ctx.beginPath();ctx.moveTo(q.x+5,q.y-z+5);ctx.lineTo(q.x+q.w-5,q.y-z+q.h-5);ctx.stroke();
  ctx.fillStyle="rgba(0,0,0,.2)";for(let y=q.y+q.h-z+8;y<q.y+q.h-4;y+=10)ctx.fillRect(q.x+2,y,q.w-4,3)}
const wbPS=p=>(G.wb&&G.wb.ps[p])||{b:1,r:2,s:0};
function wbBlast(s,b){ // cells hit by bomb b, given the boxes now
  const out=[b.c],x0=b.c%WB.GW,y0=Math.floor(b.c/WB.GW);
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])for(let k=1;k<=b.r;k++){const x=x0+dx*k,y=y0+dy*k;if(wbStatic(x,y))break;const c=y*WB.GW+x;out.push(c);if(s.bx[c]==="1")break}
  return out}
addMode("bomber",{name:"물풍선",icon:"💧",desc:"물풍선 배틀 · 최후의 1인 승리 (탑다운)",min:1,elim:true,opts:[],
  keys:["💧 ",{k:"grab"}," 물풍선 · 십자 폭발 · 🎈💧👟 아이템"]},{key:"wb",td:true,
  cfg:{spd:.62},
  make:makeBomber,arena(){return tdMap()},
  start(){const R=rng((G.sd||1)*13+5),safe=new Set();for(const [x,y] of wbSpawns)for(const [dx,dy] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]])safe.add((y+dy)*WB.GW+x+dx);
    let bx="";for(let i=0;i<WB.GW*WB.GH;i++){const x=i%WB.GW,y=Math.floor(i/WB.GW);bx+=!wbStatic(x,y)&&!safe.has(i)&&R()<.62?"1":"0"}
    G.wb={bx,bm:[],ex:[],it:{},ps:{},nid:1,end:G.st+tmo("bomber",90)*1000}},
  host(){const s=G.wb,now=nowMs();if(!s||now<G.st)return;
    // explode due bombs (and chains)
    const due=s.bm.filter(b=>now>=b.t+WB.FUSE);if(due.length){const q=due.slice(),gone=new Set(),cells=new Set();const R=Math.random;
      while(q.length){const b=q.shift();if(gone.has(b.i))continue;gone.add(b.i);for(const c of wbBlast(s,b)){cells.add(c);for(const o of s.bm)if(!gone.has(o.i)&&o.c===c)q.push(o)}}
      const a=s.bx.split("");for(const c of cells){if(a[c]==="1"){a[c]="0";const r=R();if(r<.36)s.it[c]=r<.13?"b":r<.26?"r":"s"}else if(s.it[c])delete s.it[c]}
      s.bx=a.join("");s.bm=s.bm.filter(b=>!gone.has(b.i));s.ex.push({c:[...cells],t:now})}
    s.ex=s.ex.filter(e=>now-e.t<900);
    const alive=allPeers().filter(p=>!G.out.includes(p));if(G.n0>=2?alive.length<=1:alive.length===0)elimOver(alive,"💧");else if(now>=s.end)elimOver(alive,"💧")},
  on(topic,from,d){const s=G.wb,now=nowMs();if(!s||now<G.st||G.out.includes(from))return;
    if(topic==="wbp"){const c=d.c|0;if(c<0||c>=s.bx.length||s.bx[c]==="1"||wbStatic(c%WB.GW,Math.floor(c/WB.GW))||s.bm.some(b=>b.c===c))return;
      const ps=wbPS(from);if(s.bm.filter(b=>b.o===from).length>=ps.b)return;s.bm.push({i:s.nid++,c,o:from,t:now,r:ps.r})}
    if(topic==="wbi"){const c=d.c|0,k=s.it[c];if(!k)return;delete s.it[c];const ps=Object.assign({},wbPS(from));if(k==="b")ps.b=Math.min(6,ps.b+1);if(k==="r")ps.r=Math.min(7,ps.r+1);if(k==="s")ps.s=Math.min(4,ps.s+1);s.ps[from]=ps}},
  round(){const ps=allPeers().sort(),i=Math.max(0,ps.indexOf(myPeer))%wbSpawns.length,[x,y]=wbSpawns[i];placeMe({x:x*WB.C+WB.C/2-PW/2,y:y*WB.C+WB.C/2-PH+8});xtL.hit=0;me._wbSeen=new Set();me._wbPass=new Set()},
  speed(){return 1+.13*wbPS(myPeer).s},
  // balloons are solid. The one you're standing on when it appears lets you walk off it, but once you're off you can't step back on.
  solids(fx,fy,R){const s=G.wb;if(!s||!s.bm.length)return null;const C=WB.C,seen=me._wbSeen||(me._wbSeen=new Set()),pass=me._wbPass||(me._wbPass=new Set()),out=[];
    for(const b of s.bm){const p=wbXY(b.c),w={x:p.x-C/2+6,y:p.y-C/2+6,w:C-12,h:C-12};
      const over=Math.hypot(fx-clamp(fx,w.x,w.x+w.w),fy-clamp(fy,w.y,w.y+w.h))<R;
      if(!seen.has(b.i)){seen.add(b.i);if(over)pass.add(b.i)}else if(pass.has(b.i)&&!over)pass.delete(b.i);
      if(!pass.has(b.i))out.push(w)}
    return out},
  act(now){const s=G.wb;if(!s||!playing()||isOut(myPeer))return true;const c=wbCell(feet(me.x,me.y));if(!s.bm.some(b=>b.c===c)&&now-(xtL.lp||0)>200){xtL.lp=now;toHost("wbp",{c});sfx2("grab",.4)}return true},
  btn(){return"풍선"},
  tick(dt,now){const s=G.wb,M=tdMap();if(!s)return;wbBoxes(M,s);
    const n=s.ex.length?s.ex[s.ex.length-1].t:0;if(n&&n!==xtL.exn){xtL.exn=n;sfx2("boom",.5)}
    if(!playing()||isOut(myPeer))return;const f=feet(me.x,me.y),c=wbCell(f),t=nowMs();
    for(const e of s.ex)if(t-e.t<WB.EXP&&e.c.includes(c)&&!xtL.hit){xtL.hit=1;toHost("fall",{});popup(f.x,f.y-50,"퐁!","#6ea8ff");boom(f.x,f.y-20);return}
    if(s.it[c]&&now-(xtL.ip||0)>300){xtL.ip=now;toHost("wbi",{c})}},
  deco(t){const s=G.wb;if(!s)return;const C=WB.C,now=nowMs();
    for(const c in s.it){const p=wbXY(+c),k=s.it[c];ctx.fillStyle="rgba(255,255,255,.35)";ctx.beginPath();ctx.arc(p.x,p.y,22+Math.sin(t*5)*2,0,7);ctx.fill();
      ctx.textAlign="center";ctx.font=`28px ${FONT_D}`;ctx.fillText(k==="b"?"🎈":k==="r"?"💧":"👟",p.x,p.y+10)}
    for(const b of s.bm){const p=wbXY(b.c),e=(now-b.t)/WB.FUSE,sc=1+Math.sin(t*(8+e*16))*.08*(1+e);
      ctx.fillStyle="rgba(0,0,0,.25)";ctx.beginPath();ctx.ellipse(p.x,p.y+20,22,7,0,0,7);ctx.fill();
      ctx.fillStyle="#000";ctx.beginPath();ctx.arc(p.x,p.y-4,25*sc,0,7);ctx.fill();const g=ctx.createRadialGradient(p.x-8,p.y-14,4,p.x,p.y-4,23*sc);g.addColorStop(0,"#d8f4ff");g.addColorStop(1,e>.75&&Math.floor(t*12)%2?"#ff7a8a":"#3a9ae8");
      ctx.fillStyle=g;ctx.beginPath();ctx.arc(p.x,p.y-4,22*sc,0,7);ctx.fill();ctx.fillStyle="rgba(255,255,255,.7)";ctx.beginPath();ctx.ellipse(p.x-8,p.y-14,6,4,-.6,0,7);ctx.fill()}
    for(const e of s.ex){const a=1-(now-e.t)/900;if(a<=0)continue;for(const c of e.c){const p=wbXY(c);ctx.globalAlpha=Math.min(1,a*1.6);
      ctx.fillStyle="#3a9ae8";ctx.fillRect(p.x-C/2+4,p.y-C/2+4,C-8,C-8);ctx.fillStyle="#bfeaff";ctx.fillRect(p.x-C/2+14,p.y-C/2+14,C-28,C-28);ctx.globalAlpha=1}}},
  overlay(){const s=G.wb;if(!s)return;timerText(s.end);const ps=wbPS(myPeer);ctx.textAlign="left";outlined(ctx,`🎈${ps.b}  💧${ps.r}  👟${ps.s}`,16,36,"#f4eefc",22);
    const alive=allPeers().filter(p=>!isOut(p)).length;outlined(ctx,`생존 ${alive}명`,16,64,"#a99cc8",18);
    if(isOut(myPeer))hint("💦 갇힘 · 관전 중","#a99cc8");else hint([{k:"grab"}," 물풍선 · 상자 = 아이템 · 자기 풍선 주의"])}
});

// ================= 🌸 무궁화꽃이 피었습니다 =================
// MG_GRACE: hearing the last syllable, letting go of the key and the network each take time; only movement after that counts
const MG_GRACE=500;
const MG_SYL="무궁화꽃이피었습니다".split(""),MG_COST=12,MG_REGEN=24,MG_IDLE=2200,MG_TOP={x:640,y:170};
function makeField(R){const w=1280,h=2600,rocks=[];
  for(let k=0;k<16;k++){const x=120+R()*(w-240),y=520+R()*(h-900);if(rocks.some(r=>Math.hypot(r.x-x,r.y-y)<200))continue;rocks.push({x,y,r:24,tree:1})}
  return{id:"field",w,h,rocks,walls:[],void:"#1a2a14",noDark:1,floor(){floorTiles(0,0,w,h,80,"#7ab85a","#72b054");
    ctx.fillStyle="rgba(255,255,255,.6)";ctx.fillRect(0,300,w,6);ctx.fillRect(0,h-260,w,6);ctx.textAlign="center";outlined(ctx,"출발",w/2,h-220,"rgba(255,255,255,.7)",30,FONT_D,5);
    ctx.fillStyle="#c8a070";ctx.beginPath();ctx.ellipse(MG_TOP.x,MG_TOP.y+10,90,40,0,0,7);ctx.fill();ctx.fillStyle="#3a7a2a";for(let i=0;i<5;i++){ctx.beginPath();ctx.arc(MG_TOP.x-180+i*90,90,40,0,7);ctx.fill()}}}}
const mgGauge=s=>Math.min(100,s.ga+MG_REGEN*(nowMs()-s.gt)/1000);
function mgOver(s,winner){if(s.it==="doll"){const pz=s.pz.filter(p=>allPeers().includes(p)),out=G.out.filter(p=>!(G.sq&&G.sq.dead.includes(p))).reverse();
    hostEnd([...pz.map((p,i)=>({n:peerName(p),v:`${i+1}번째 통과`})),...out.map(p=>({n:peerName(p),v:s.to&&s.to.includes(p)?"시간 초과":"걸림"}))],pz.length?`🌸 ${pz.length}명 통과!`:"🌸 통과자 없음");return}
  const ps=allPeers(),run=ps.filter(p=>p!==s.it),al=run.filter(p=>!G.out.includes(p)),out=G.out.filter(p=>run.includes(p)).reverse();
  if(winner){hostEnd([{n:peerName(winner),v:"🙌 땡! 터치 성공"},...al.filter(p=>p!==winner).map(p=>({n:peerName(p),v:"생존"})),...out.map(p=>({n:peerName(p),v:"걸림"})),{n:peerName(s.it),v:"🌸 술래"}],`🙌 ${peerName(winner)} 땡!`)}
  else hostEnd([{n:peerName(s.it),v:`🌸 술래 · ${out.length}명 잡음`},...al.map(p=>({n:peerName(p),v:"생존"})),...out.map(p=>({n:peerName(p),v:"걸림"}))],"🌸 술래 승리!")}
addMode("rlgl",{name:"무궁화꽃",icon:"🌸",desc:"술래가 볼 때 움직이면 탈락 (탑다운)",min:2,elim:true,opts:[],
  keys:["🌸 술래: Space(또는 ",{k:"grab"},") 한 글자씩 외치기 · W/S로 화면 위아래 · 러너: ",{k:"grab"}," 밀치기 (술래가 볼 때 밀면 상대 탈락)"]},{key:"mg",td:true,
  cfg:{spd:.3,dcd:()=>3000},
  act(now){const s=G.mg;if(!s||!playing())return true;if(s.it===myPeer)toHost("mg",{});else if(!isOut(myPeer))tdShove(now);return true},
  btn(){return G.mg&&G.mg.it===myPeer?"외치기":"밀치기"},
  make:makeField,arena(){return tdMap()},
  start(){const doll=!!(G.sq&&G.sq.on)||allPeers().length<2,ps=shuffled(allPeers());G.mg={it:doll?"doll":ps[0],idx:0,ph:"c",ls:0,le:0,ga:100,gt:G.st,end:G.st+(tmo("rlgl",35)+(doll?5:0))*1000,ev:null,seq:0,pz:[],dn:G.st+800}},
  host(){const s=G.mg,now=nowMs();if(!s||now<G.st)return;const ps=allPeers(),doll=s.it==="doll";if(!doll&&!ps.includes(s.it))return mgOver(s,null);
    if(doll&&s.ph==="c"&&now>=s.dn){s.idx++;s.ev={k:"s",i:s.idx,at:now};const left=MG_SYL.length-s.idx;
      if(!left){s.ph="l";s.ls=now;s.le=now+1500+Math.random()*1200;s.rush=0}else{if(!s.rush&&left<=5&&Math.random()<.22)s.rush=1;s.dn=now+(s.rush?75:Math.random()<.25?110+Math.random()*120:280+Math.random()*560)}}
    // a stalling it gets nudged: no chant for 2.2 s and the next syllable comes out by itself
    if(!doll&&s.ph==="c"&&now-(s.lc||G.st)>MG_IDLE){s.lc=now;s.idx++;s.ev={k:"s",i:s.idx,at:now};if(s.idx>=MG_SYL.length){s.ph="l";s.ls=now;s.le=now+1500+Math.random()*1100}}
    const run=ps.filter(p=>p!==s.it&&!G.out.includes(p)&&!s.pz.includes(p));
    if(s.ph==="l"){if(now>s.ls+MG_GRACE){for(const p of run){const v=p===myPeer?Math.hypot(me.vx,me.vy):(o=>o?Math.hypot(+o.p.vx||0,+o.p.vy||0):0)(others.get(p));
        if(v>28){G.out.push(p);G.ot[p]=now-G.st;G.ex={p,at:now,k:"fall"};s.ev={k:"o",t:p,at:now}}}}
      if(now>=s.le){s.ph="c";s.idx=0;s.seq++;s.lc=now;s.dn=now+500+Math.random()*700}}
    if(doll&&now>=s.end&&run.length){s.to=run.slice();for(const p of run){G.out.push(p);G.ot[p]=now-G.st}}
    if(!run.length||now>=s.end)mgOver(s,null)},
  on(topic,from,d){const s=G.mg,now=nowMs();if(!s||now<G.st)return;
    if(topic==="mg"){if(from!==s.it||s.ph!=="c")return;const g=mgGauge(s);if(g<MG_COST)return;s.ga=g-MG_COST;s.gt=now;s.lc=now;s.idx++;s.ev={k:"s",i:s.idx,at:now};if(s.idx>=MG_SYL.length){s.ph="l";s.ls=now;s.le=now+1500+Math.random()*1100}}
    if(topic==="mtag"){if(from===s.it||G.out.includes(from))return;if(s.it==="doll"){const a=ffeet(from);if(a&&a.y<330&&!s.pz.includes(from)){s.pz.push(from);s.ev={k:"p",t:from,at:now}}return}const a=ffeet(from);if(a&&dist(a,{x:MG_TOP.x,y:MG_TOP.y+30})<110)mgOver(s,from)}},
  round(){const s=G.mg,M=tdMap();if(s&&s.it===myPeer)placeMe({x:MG_TOP.x-PW/2,y:MG_TOP.y-PH+8});else{const ps=allPeers().sort(),i=Math.max(0,ps.indexOf(myPeer));placeMe({x:140+((i*173)%1000)-PW/2,y:M.h-140-PH})}},
  lock(){const s=G.mg;return!!s&&(s.it===myPeer)},
  cam(dt,M){const s=G.mg;if(!s||s.it!==myPeer||BOT)return null;if(me._mcr!==G.r){me._mcr=G.r;me._cy=MG_TOP.y+H/2-80}
    const v=(tdK.down?1:0)-(tdK.up?1:0)+(tdJoy?tdJoy.y:0);me._cy=clamp(me._cy+v*1100*dt,H/2,M.h-H/2+20);return{x:MG_TOP.x,y:me._cy}},
  tick(dt,now){const s=G.mg;if(!s)return;
    if(s.ev&&s.ev.at!==xtL.ev){xtL.ev=s.ev.at;if(s.ev.k==="s"){sfx2(s.ev.i>=MG_SYL.length?"whistle":"land",.6)}else if(s.ev.k==="p"){const q=posOf(s.ev.t);if(q){popup(q.x+PW/2,q.y-20,"통과!","#5ef0c0");confetti(q.x+PW/2,q.y)}sfx2("power",.5)}else if(s.ev.k==="o"){const q=posOf(s.ev.t);if(q)popup(q.x+PW/2,q.y-20,"걸렸다!","#ff5a6e");sfx2("wrong")}}
    if(s.it===myPeer){me.x=MG_TOP.x-PW/2;me.y=MG_TOP.y-PH+8;if(playing()&&jumpQueued){jumpQueued=false;toHost("mg",{})}return}
    if(!playing()||isOut(myPeer))return;const f=feet(me.x,me.y);
    if(s.it==="doll"){if(f.y<300&&!s.pz.includes(myPeer)&&now-xtReq>300){xtReq=now;toHost("mtag",{})}return}
    if(dist(f,{x:MG_TOP.x,y:MG_TOP.y+30})<80&&now-xtReq>300){xtReq=now;toHost("mtag",{})}},
  deco(t){const s=G.mg;if(!s||s.it!=="doll")return;const x=MG_TOP.x,y=MG_TOP.y+20,look=s.ph==="l";
    ctx.fillStyle="rgba(0,0,0,.3)";ctx.beginPath();ctx.ellipse(x,y+4,46,14,0,0,7);ctx.fill();
    ctx.fillStyle="#000";roundRect(ctx,x-40,y-92,80,96,28);ctx.fill();ctx.fillStyle="#ff8a2a";roundRect(ctx,x-36,y-88,72,88,24);ctx.fill();
    ctx.fillStyle="#ffd84a";roundRect(ctx,x-28,y-96,56,30,12);ctx.fill();
    ctx.fillStyle="#000";ctx.beginPath();ctx.arc(x,y-128,40,0,7);ctx.fill();ctx.fillStyle="#f2c8a0";ctx.beginPath();ctx.arc(x,y-128,36,0,7);ctx.fill();
    ctx.fillStyle="#1a1418";if(look){ctx.beginPath();ctx.arc(x,y-136,37,Math.PI*1.05,Math.PI*1.95);ctx.fill();ctx.fillRect(x-37,y-140,10,30);ctx.fillRect(x+27,y-140,10,30);
      ctx.fillStyle="#000";ctx.beginPath();ctx.arc(x-12,y-124,4.5,0,7);ctx.arc(x+12,y-124,4.5,0,7);ctx.fill();ctx.fillStyle="#d04060";ctx.fillRect(x-6,y-108,12,3);
      ctx.fillStyle="rgba(255,60,60,.8)";ctx.beginPath();ctx.arc(x-12,y-124,2,0,7);ctx.arc(x+12,y-124,2,0,7);ctx.fill()}
    else{ctx.beginPath();ctx.arc(x,y-128,37,0,7);ctx.fill();ctx.fillStyle="#2a2228";ctx.fillRect(x-30,y-112,60,8)}
    ctx.textAlign="center";outlined(ctx,"영희",x,y+34,"#ffcf3d",16,FONT_B,4)},
  above(c){const s=G.mg;if(!s||c.peer!==s.it)return;ctx.textAlign="center";ctx.font=`34px ${FONT_D}`;ctx.fillText(s.ph==="l"?"👀":"🙈",c.x+PW/2,c.y-34)},
  post(){const s=G.mg;if(!s||G.ph!=="play"||nowMs()<G.st)return;
    if(s.ph==="l"){const a=.35+Math.sin(performance.now()/90)*.15;ctx.strokeStyle=`rgba(255,40,60,${a})`;ctx.lineWidth=30;ctx.strokeRect(0,0,W,H)}},
  overlay(){const s=G.mg;if(!s)return;const now=nowMs();timerText(s.end);
    const bw=58,x0=W/2-bw*MG_SYL.length/2;for(let i=0;i<MG_SYL.length;i++){const on=i<s.idx||s.ph==="l",x=x0+i*bw;
      ctx.fillStyle="rgba(0,0,0,.6)";roundRect(ctx,x+3,64,bw-6,54,10);ctx.fill();if(on){ctx.fillStyle=s.ph==="l"?"#ff5a6e":"#ff9ad0";roundRect(ctx,x+5,66,bw-10,50,9);ctx.fill()}
      ctx.textAlign="center";outlined(ctx,MG_SYL[i],x+bw/2,104,on?"#fff":"rgba(255,255,255,.35)",30,FONT_D,on?5:0)}
    if(s.ph==="l"){ctx.textAlign="center";outlined(ctx,"👀 움직이면 탈락!",W/2,H-130,"#ff5a6e",40,FONT_D,8)}
    if(s.it===myPeer){const g=mgGauge(s);ctx.fillStyle="#000";roundRect(ctx,W/2-152,H-92,304,22,10);ctx.fill();ctx.fillStyle=g>=MG_COST?"#ffcf3d":"#ff5a6e";roundRect(ctx,W/2-149,H-89,298*g/100,16,8);ctx.fill();
      for(let k=MG_COST;k<100;k+=MG_COST){ctx.fillStyle="rgba(0,0,0,.4)";ctx.fillRect(W/2-149+298*k/100,H-89,2,16)}
      hint(s.ph==="l"?"👀 움직이는 사람 잡는 중...":["Space / ",{k:"grab"}," 한 글자씩 · W/S 화면 이동"],"#ffcf3d");
      if(s.ph==="c"){const k=clamp((nowMs()-(s.lc||G.st))/MG_IDLE,0,1);if(k>.35){ctx.fillStyle="#000";roundRect(ctx,W/2-102,H-118,204,14,7);ctx.fill();ctx.fillStyle=k>.8?"#ff5a6e":"#ffcf3d";roundRect(ctx,W/2-100,H-116,200*k,10,5);ctx.fill();
        ctx.textAlign="center";outlined(ctx,"⏳ 미입력 시 자동 한 글자",W/2,H-126,"#fff",15,FONT_B,4)}}
      // runner map: where everyone is on the field
      const M=tdMap(),mx=W-40,my0=150,mh=H-300;ctx.fillStyle="rgba(0,0,0,.55)";roundRect(ctx,mx-14,my0-10,28,mh+20,12);ctx.fill();
      ctx.fillStyle="rgba(255,255,255,.25)";const vy0=my0+mh*(camY/M.h),vh=mh*(H/M.h);roundRect(ctx,mx-12,vy0,24,vh,8);ctx.fill();
      ctx.fillStyle="#ffcf3d";ctx.beginPath();ctx.arc(mx,my0+mh*(MG_TOP.y/M.h),6,0,7);ctx.fill();
      for(const p of allPeers()){if(p===s.it||isOut(p))continue;const f=ffeet(p);if(!f)continue;ctx.fillStyle=peerColor(p);ctx.strokeStyle="#000";ctx.lineWidth=2;ctx.beginPath();ctx.arc(mx,my0+mh*(f.y/M.h),5,0,7);ctx.fill();ctx.stroke()}}
    else if(isOut(myPeer))hint("😵 탈락 · 관전 중","#a99cc8");else if(s.it==="doll"){ctx.textAlign="left";outlined(ctx,`🌸 통과 ${s.pz.length} · 남은 사람 ${allPeers().filter(p=>!G.out.includes(p)&&!s.pz.includes(p)).length}`,16,36,"#f4eefc",22);
      hint(s.pz.includes(myPeer)?"🎉 통과 · 관전 중":s.ph==="l"?["🛑 멈춰!! 옆 사람 ",{k:"grab"}," 밀면 걔가 걸려"]:["🏃 흰 선 넘어가기! 영희 돌아보면 멈춰 · ",{k:"grab"}," 밀치기"],s.pz.includes(myPeer)?"#5ef0c0":s.ph==="l"?"#ff5a6e":undefined)}
    else hint(s.ph==="l"?["🛑 멈춰!! 옆 사람 ",{k:"grab"}," 밀면 걔가 걸려"]:["🏃 술래 터치하면 땡! · ",{k:"grab"}," 밀치기"],s.ph==="l"?"#ff5a6e":undefined)}
});

// ================= 🪑 프롭헌트 =================
const PROP_KINDS=["crate","barrel","pot","bin"],PP_LEAD=12000,PP_PING=15000;
function makeProps(R){const M=genMap(R,GEN_THEMES[Math.floor(R()*GEN_THEMES.length)]);M.noDark=1;M.spots=[];
  for(const r of M.rooms){const n=4+Math.floor(R()*4);for(let k=0;k<n;k++)for(let tr=0;tr<12;tr++){const x=(r.x+.8+R()*(r.w-1.6))*MG_T,y=(r.y+.9+R()*(r.h-1.8))*MG_T;
    if(!tdFree(M,x,y,40))continue;const kind=PROP_KINDS[Math.floor(R()*PROP_KINDS.length)];M.rocks.push({x,y,r:18,prop:kind,[kind]:1});break}}
  M.grid=null;return M}
function drawProp(kind,x,y){const k={x,y,r:18,[kind]:1};if(kind==="crate"){ctx.fillStyle="#000";ctx.fillRect(x-22,y-40,44,44);ctx.fillStyle="#c89050";ctx.fillRect(x-19,y-37,38,38);
    ctx.strokeStyle="rgba(0,0,0,.35)";ctx.lineWidth=3;ctx.strokeRect(x-14,y-32,28,28);ctx.beginPath();ctx.moveTo(x-14,y-32);ctx.lineTo(x+14,y-4);ctx.stroke();return}
  drawSpotRock(k)}
const _drawRockP=drawRock;drawRock=function(k){if(k.crate)return drawProp("crate",k.x,k.y);return _drawRockP(k)};
const isHunter=p=>!!(G.pp&&G.pp.hn.includes(p)),dgOf=p=>G.pp&&G.pp.dg[p];
function ppOver(s,hWin){const ps=allPeers(),hn=s.hn.filter(p=>ps.includes(p)),hd=ps.filter(p=>!s.hn.includes(p)),al=hd.filter(p=>!G.out.includes(p)),out=G.out.filter(p=>hd.includes(p)).reverse();
  const H2=hn.map(p=>({n:peerName(p),v:`🔨 ${s.n[p]|0}명 찾음`})),A=al.map(p=>({n:peerName(p),v:"🪑 끝까지 숨음"})),O=out.map(p=>({n:peerName(p),v:"들킴"}));
  hostEnd(hWin?[...H2,...O]:[...A,...O,...H2],hWin?"🔨 술래 승리!":`🪑 숨은 쪽 승리! (${al.length}명)`)}
addMode("props",{name:"프롭헌트",icon:"🪑",desc:"소품 변신 숨바꼭질 (탑다운)",min:2,elim:true,opts:[],
  keys:["🪑 소품 앞에서 ",{k:"grab"}," 변신 · 🔨 술래는 ",{k:"grab"}," 때리기"]},{key:"pp",td:true,
  make:makeProps,arena(){return tdMap()},
  start(){const ps=shuffled(allPeers()),k=ps.length>=6?2:1,he=G.st+PP_LEAD;G.pp={hn:ps.slice(0,k),he,end:he+tmo("props",60)*1000,dg:{},n:{},ev:null}},
  host(){const s=G.pp,now=nowMs();if(!s||now<G.st)return;const ps=allPeers(),hd=ps.filter(p=>!s.hn.includes(p)),al=hd.filter(p=>!G.out.includes(p));
    if(!s.hn.some(p=>ps.includes(p))||!al.length)return ppOver(s,!!s.hn.some(p=>ps.includes(p)));if(now>=s.end)ppOver(s,false)},
  on(topic,from,d){const s=G.pp,now=nowMs();if(!s||now<G.st)return;
    if(topic==="pdg"){if(s.hn.includes(from)||G.out.includes(from)||!PROP_KINDS.includes(d.k))return;s.dg[from]=d.k}
    if(topic==="phit"){const t=String(d.t||"");if(!s.hn.includes(from)||now<s.he||s.hn.includes(t)||G.out.includes(t)||!allPeers().includes(t))return;
      const a=ffeet(from),b=ffeet(t);if(a&&b&&dist(a,b)>140)return;G.out.push(t);G.ot[t]=now-G.st;G.ex={p:t,at:now,k:"fall"};s.n[from]=(s.n[from]|0)+1;s.ev={t,at:now}}},
  round(){const M=tdMap(),s=G.pp;placeMe(s&&s.hn.includes(myPeer)?tdNear(M,M.w/2,M.h/2):tdSpawn(M));xtL.miss=0},
  lock(){const s=G.pp;if(!s)return false;return(isHunter(myPeer)&&nowMs()<s.he)||nowMs()<(xtL.stun||0)},
  cfg:{spd:.72},
  speed(){return isHunter(myPeer)?1.18:dgOf(myPeer)?.55:.95},
  btn(){return isHunter(myPeer)?"때리기":"변신"},
  act(now){const s=G.pp;if(!s||!playing()||isOut(myPeer))return true;const f=feet(me.x,me.y),M=tdMap();
    if(!isHunter(myPeer)){let best=null,bd=80;for(const r of M.rocks)if(r.prop){const d=dist(f,r);if(d<bd){bd=d;best=r}}
      if(best){toHost("pdg",{k:best.prop});popup(f.x,f.y-60,"변신!","#5ef0c0");sfx2("power",.5)}else popup(f.x,f.y-60,"소품 앞에서!","#a99cc8");return true}
    if(nowMs()<s.he||now<(xtL.hc||0))return true;xtL.hc=now+450;me.shoveT=now;
    const d=me.dir||{x:me.f||1,y:0},aim={x:f.x+d.x*44,y:f.y+d.y*44};let best=null,bd=70;
    for(const p of allPeers()){if(p===myPeer||isHunter(p)||isOut(p))continue;const g=ffeet(p);if(!g)continue;const dd=dist(aim,g);if(dd<bd){bd=dd;best={p}}}
    for(const r of M.rocks)if(r.prop){const dd=dist(aim,r);if(dd<bd){bd=dd;best={r}}}
    {const q=best&&(best.p?ffeet(best.p):best.r);shoveAim(104,q?q.x-f.x:d.x,q?q.y-f.y:d.y,!!q)}
    if(best&&best.p){toHost("phit",{t:best.p});hitMark(best.p,true);impact(aim.x,aim.y-20)}
    else{popup(aim.x,aim.y-50,best?"헛방!":"휙","#a99cc8");if(best){xtL.miss=(xtL.miss|0)+1;impact(aim.x,aim.y-20);if(xtL.miss>=3){xtL.miss=0;xtL.stun=nowMs()+2000;popup(f.x,f.y-70,"어지러워...","#ff5a6e")}}}
    return true},
  drawAs(c,t){const k=dgOf(c.peer);if(!k||isOut(c.peer))return false;drawProp(k,c.gx+PW/2,c.gy+PH-4);
    if(c.peer===myPeer){ctx.textAlign="center";outlined(ctx,"나",c.gx+PW/2,c.gy-6,"#ffcf3d",15,FONT_B,4)}return true},
  tick(dt,now){const s=G.pp;if(!s)return;if(s.ev&&s.ev.at!==xtL.ev){xtL.ev=s.ev.at;const q=posOf(s.ev.t);if(q)popup(q.x+PW/2,q.y-30,"찾았다!","#ffcf3d");sfx2("tag")}
    const pg=s.he&&nowMs()>s.he+PP_PING&&(nowMs()-s.he)%PP_PING<1400;if(pg&&!xtL.pg)sfx2("whistle",.4);xtL.pg=pg},
  post(){const s=G.pp;if(!s||G.ph!=="play")return;const e=nowMs()-s.he;
    if(e>PP_PING&&e%PP_PING<1400&&(isHunter(myPeer)||isOut(myPeer))){const k=(e%PP_PING)/1400;for(const p of allPeers()){if(isHunter(p)||isOut(p))continue;const q=posOf(p);if(!q)continue;
      const x=q.x+PW/2-camX,y=q.y+PH-camY-20;ctx.strokeStyle=`rgba(255,207,61,${1-k})`;ctx.lineWidth=5;ctx.beginPath();ctx.arc(x,y,20+k*110,0,7);ctx.stroke()}}},
  overlay(){const s=G.pp;if(!s)return;const now=nowMs(),hn=isHunter(myPeer),left=allPeers().filter(p=>!s.hn.includes(p)&&!G.out.includes(p)).length;
    if(now<s.he){if(hn){ctx.fillStyle="#05030c";ctx.fillRect(0,0,W,H);ctx.textAlign="center";outlined(ctx,"🔨 숨는 중... 기다려",W/2,H/2-30,"#f4eefc",40,FONT_D,8);outlined(ctx,String(secs(s.he-now)),W/2,H/2+60,"#ffcf3d",80,FONT_D,10)}
      else{ctx.textAlign="center";outlined(ctx,`🪑 변신 · 숨기 ${secs(s.he-now)}`,W/2,52,"#5ef0c0",32,FONT_D,7);hint(dgOf(myPeer)?"변신 완료! 비슷한 소품들 사이에 가만히":["소품 앞에서 ",{k:"grab"}," 눌러 변신"])}return}
    timerText(s.end);ctx.textAlign="left";outlined(ctx,`🪑 남은 사람 ${left}명`,16,36,"#f4eefc",22);
    if(isOut(myPeer))hint("👻 발각 · 관전 중","#a99cc8");else if(hn)hint(["🔨 수상한 소품 앞에서 ",{k:"grab"}," 때리기 · 헛방 3번이면 기절"],"#ffcf3d");
    else hint(dgOf(myPeer)?`🤫 움직이면 티 나! ${secs(PP_PING-((now-s.he)%PP_PING))}초 뒤 삐빅`:["소품 앞에서 ",{k:"grab"}," 변신!"])}
});

// ================= 🥛 유리다리 =================
const GL={X0:400,DX:150,N:12,TW:96,UP:470,LO:600};
function glassArena(){if(xtL.ga&&xtL.gas===G.sd)return xtL.ga;const R=rng((G.sd||1)*17+3),P=[{x:0,y:600,w:330,h:40,ground:true,start:1}];
  for(let i=0;i<GL.N;i++){const real=R()<.5?0:1;for(const lane of [0,1])P.push({x:GL.X0+i*GL.DX,y:lane?GL.LO:GL.UP,w:GL.TW,h:14,col:i,lane,fake:lane!==real,gi:P.length})}
  const end=GL.X0+GL.N*GL.DX;P.push({x:end,y:600,w:340,h:40,ground:true,fin:1});
  xtL.ga={id:"glass",w:end+340,plats:P,pit:1,sky:["#0e1026","#2a2050"],spawn(){return{x:60+Math.random()*200,y:600-PH}},
    plat(p,x,y,t){if(p.col===undefined)return false;if(p.broken)return true;ctx.fillStyle="#000";roundRect(ctx,x-2,y-2,p.w+4,p.h+4,4);ctx.fill();
      ctx.fillStyle="rgba(170,220,255,.55)";roundRect(ctx,x,y,p.w,p.h,3);ctx.fill();ctx.fillStyle="rgba(255,255,255,.75)";ctx.fillRect(x+8,y+3,p.w*.4,3);
      if(G.gs&&G.gs.ok.includes(p.gi)){ctx.fillStyle="#5ef0c0";ctx.fillRect(x+p.w/2-4,y+p.h+4,8,8)}return true},
    bg(t){ctx.fillStyle="rgba(255,255,255,.4)";for(let i=0;i<50;i++)ctx.fillRect((i*197-camX*.2)%W,(i*83)%H,2,2);
      ctx.fillStyle="#05040e";ctx.fillRect(0,H-40,W,40)}};xtL.gas=G.sd;return xtL.ga}
addMode("glass",{name:"유리다리",icon:"🥛",desc:"가짜 유리 피해 건너기 · 선착순 3명 (플랫포머)",min:1,opts:[],keys:["🥛 위·아래 중 하나는 가짜 · 깨진 칸 유지"]},{key:"gs",
  arena(){return glassArena()},
  start(){G.gs={b:[],ok:[],fin:[],end:G.st+60000}},
  host(){const s=G.gs,now=nowMs();if(!s||now<G.st)return;const ps=allPeers(),need=Math.min(3,ps.length);
    if(s.fin.length>=need||now>=s.end){const rest=ps.filter(p=>!s.fin.includes(p)).sort((a,b)=>((posOf(b)||{x:0}).x)-((posOf(a)||{x:0}).x));
      hostEnd([...s.fin.map((p,i)=>({n:peerName(p),v:`${i+1}등 도착`})),...rest.map(p=>({n:peerName(p),v:"못 건넘"}))],s.fin.length?`🥛 ${peerName(s.fin[0])} 1등!`:"🥛 통과자 없음")}},
  on(topic,from,d){const s=G.gs;if(!s)return;const i=d.i|0;
    if(topic==="gbr"){const p=glassArena().plats[i];if(p&&p.fake&&!s.b.includes(i))s.b.push(i)}
    if(topic==="gok"){const p=glassArena().plats[i];if(p&&p.col!==undefined&&!p.fake&&!s.ok.includes(i))s.ok.push(i)}
    if(topic==="gfin"&&!s.fin.includes(from)){const q=posOf(from);if(q&&q.x>GL.X0+GL.N*GL.DX-40)s.fin.push(from)}},
  round(){const a=glassArena();for(const p of a.plats)p.broken=false;placeMe(a.spawn());xtL.done=0},
  tick(dt,now){const s=G.gs,a=glassArena();if(!s)return;for(const i of s.b)if(a.plats[i])a.plats[i].broken=true;
    if(!playing()||xtL.done)return;
    if(me.onGround&&me.plat&&me.plat.col!==undefined){const p=me.plat;
      if(p.fake&&!p.broken){p.broken=true;toHost("gbr",{i:p.gi});popup(me.x+PW/2,me.y-10,"와장창!","#bfeaff");stars(me.x+PW/2,p.y);sfx2("boom",.4)}
      else if(!p.fake&&!s.ok.includes(p.gi)&&now-(xtL.ok||0)>300){xtL.ok=now;toHost("gok",{i:p.gi})}}
    if(me.y>H+30){placeMe(a.spawn());popup(me.x+PW/2,me.y-20,"으아아~ 처음부터","#a99cc8")}
    if(me.onGround&&me.plat&&me.plat.fin&&now-xtReq>500){xtReq=now;xtL.done=1;toHost("gfin",{});confetti(me.x+PW/2,me.y)}},
  overlay(){const s=G.gs;if(!s)return;timerText(s.end);ctx.textAlign="left";outlined(ctx,`🏁 도착 ${s.fin.length}/${Math.min(3,allPeers().length)}`,16,36,"#f4eefc",22);
    hint(xtL.done?"도착 · 관전 중":"🥛 위·아래 중 하나는 가짜 · 초록 점 = 확인된 진짜")}
});

// ================= 🌋 차오르는 용암 =================
const LV_H=2400;
function lavaArena(){if(xtL.la&&xtL.las===G.sd)return xtL.la;const c=genRace((G.sd||1)*29+1,LV_H),P=c.P;const top=P[P.length-1];top.finish=false;top.top=1;
  xtL.la={id:"lava",w:W,h:LV_H,plats:P,sky:["#1a0a10","#4a1418"],spawn(){return{x:80+Math.random()*(W-200),y:LV_H-40-PH}},top,
    plat(p,x,y,t){if(!p.top)return false;ctx.fillStyle="#000";roundRect(ctx,x-2,y-2,p.w+4,p.h+6,8);ctx.fill();ctx.fillStyle="#ffcf3d";roundRect(ctx,x,y,p.w,p.h,7);ctx.fill();
      ctx.textAlign="center";outlined(ctx,"꼭대기",x+p.w/2,y-14,"#ffcf3d",22,FONT_D,5);return true}};xtL.las=G.sd;return xtL.la}
const lavaY=()=>{const t=Math.max(0,(nowMs()-G.st)/1000-4);return LV_H+40-(24*t+1.5*t*t)};
function lavaDraw(y,t){if(y>camY+H+40)return;const g=ctx.createLinearGradient(0,y,0,y+200);g.addColorStop(0,"#ffb03a");g.addColorStop(.3,"#ff5a1a");g.addColorStop(1,"#8a1008");ctx.fillStyle=g;
    ctx.beginPath();ctx.moveTo(0,y+400);for(let x=0;x<=W;x+=20)ctx.lineTo(x,y+Math.sin(x*.03+t*3)*7);ctx.lineTo(W,y+800);ctx.lineTo(0,y+800);ctx.fill();
    ctx.fillStyle="rgba(255,220,120,.8)";for(let i=0;i<14;i++){const x=(i*97+t*40)%W,bob=Math.sin(t*4+i)*6;ctx.beginPath();ctx.arc(x,y+18+bob,4,0,7);ctx.fill()}}
addMode("lava",{name:"차오르는 용암",icon:"🌋",desc:"차오르는 용암 피해 위로 (플랫포머)",min:1,elim:true,opts:[],keys:["🌋 위로 · 용암 닿으면 탈락"]},{key:"lv",
  arena(){return lavaArena()},
  start(){G.lv={s:1}},
  host(){const now=nowMs();if(now<G.st)return;const alive=allPeers().filter(p=>!G.out.includes(p));if(G.n0>=2?alive.length<=1:alive.length===0)elimOver(alive,"🌋");else if(now-G.st>tmo("lava",80)*1000)elimOver(alive,"🌋")},
  round(){const a=lavaArena();for(const p of a.plats){p.broken=false;p.cr=0}const ps=allPeers().sort(),i=Math.max(0,ps.indexOf(myPeer));placeMe({x:80+((i*157)%1080),y:LV_H-40-PH})},
  tick(dt,now){if(!playing()||isOut(myPeer))return;if(me.y+PH>lavaY()+8&&now-xtReq>400){xtReq=now;toHost("fall",{});boom(me.x+PW/2,me.y+PH);popup(me.x+PW/2,me.y-20,"앗뜨거!","#ff7a3a")}},
  deco(t){lavaDraw(lavaY(),t)},
  overlay(){const d=Math.max(0,Math.round((lavaY()-(me.y+PH))/10));const alive=allPeers().filter(p=>!isOut(p)).length;ctx.textAlign="left";
    outlined(ctx,`🌋 용암까지 ${d}m`,16,36,d<15?"#ff5a6e":"#f4eefc",24);outlined(ctx,`생존 ${alive}명`,16,64,"#a99cc8",18);
    if(isOut(myPeer))hint("🔥 탈락 · 관전 중","#a99cc8");else hint("🌋 위로 · 용암 점점 가속")}
});

// ================= ⛰ 왕의 언덕 =================
const KOTH=(()=>{const P=[{x:140,y:620,w:1000},{x:250,y:500,w:250},{x:780,y:500,w:250},{x:540,y:390,w:200},{x:575,y:270,w:130},
  {x:30,y:410,w:150},{x:1100,y:410,w:150},{x:150,y:290,w:130},{x:1000,y:290,w:130}].map(p=>Object.assign(p,{h:20}));
  return{id:"koth",w:W,plats:P,pit:1,sky:["#18243a","#3a5a7a"],spawn(){const p=P[0];return{x:p.x+40+Math.random()*(p.w-80),y:p.y-PH}},
    plat(p,x,y,t){const k=G.kh&&P[G.kh.k]===p;if(!k)return false;ctx.fillStyle="#000";roundRect(ctx,x-3,y-3,p.w+6,p.h+8,8);ctx.fill();
      ctx.fillStyle=Math.floor(t*3)%2?"#ffcf3d":"#ffe07a";roundRect(ctx,x,y,p.w,p.h,7);ctx.fill();return true}}})();
const KTH_ORDER=[4,3,1,2,7,8,5,6];
addMode("koth",{name:"왕의 언덕",icon:"⛰",desc:"왕좌 발판 점령전 (플랫포머)",min:1,opts:[],keys:["⛰ 노란 발판 단독 점령 = 점수"]},{key:"kh",
  arena(){return KOTH},
  start(){G.kh={sc:{},k:4,nx:G.st+15000,end:G.st+tmo("koth",45)*1000,o:0}},
  host(){const s=G.kh,now=nowMs();if(!s||now<G.st)return;if(now>=s.nx){s.o++;s.k=KTH_ORDER[s.o%KTH_ORDER.length];s.nx=now+15000}
    const th=KOTH.plats[s.k],on=allPeers().filter(p=>{const q=posOf(p);return q&&Math.abs(q.y+PH-th.y)<6&&q.x+PW>th.x+4&&q.x<th.x+th.w-4});
    if(on.length===1)s.sc[on[0]]=(s.sc[on[0]]||0)+lastDt*1000;s.on=on.length;
    if(now>=s.end){const ids=allPeers().sort((a,b)=>(s.sc[b]||0)-(s.sc[a]||0));hostEnd(ids.map(p=>({n:peerName(p),v:((s.sc[p]||0)/1000).toFixed(1)+"초"})),`⛰ ${peerName(ids[0])} 승리!`)}},
  round(){placeMe(KOTH.spawn())},
  tick(){if(me.y>H+30&&playing()){placeMe(KOTH.spawn());me.y=-60}},
  deco(t){const s=G.kh;if(!s||G.ph!=="play")return;const th=KOTH.plats[s.k];ctx.textAlign="center";ctx.font=`34px ${FONT_D}`;ctx.fillText("👑",th.x+th.w/2,th.y-60+Math.sin(t*4)*5);
    if(s.on>1)outlined(ctx,"다툼 중!",th.x+th.w/2,th.y-96,"#ff5a6e",18,FONT_B,4);const left=s.nx-nowMs();if(left<3000)outlined(ctx,`곧 이동! ${secs(left)}`,th.x+th.w/2,th.y-96,"#ffcf3d",18,FONT_B,4)},
  overlay(){const s=G.kh;if(!s)return;timerText(s.end);board(s.sc,v=>(v/1000).toFixed(1)+"초",70);hint("👑 노란 발판 단독 점령 = 점수 (2명 이상 0점)")}
});

// ---------- menu & party ----------
(function(){const g=MODE_GROUPS.find(x=>x[0].includes("탑다운"));if(g)g[1].push("cops","bomber","rlgl","props");
  const p=MODE_GROUPS.find(x=>x[0].includes("개인전"));if(p)p[1].push("glass","lava","koth");
  PARTY_MODES.push("glass","lava","koth","bomber","rlgl");
  if(typeof TRACKS!=="undefined"){TRACKS.cops=TRACKS.tag;TRACKS.bomber=TRACKS.gems;TRACKS.rlgl=TRACKS.tag;TRACKS.props=TRACKS.tag;TRACKS.glass=TRACKS.race2||TRACKS.race;TRACKS.lava=TRACKS.race;TRACKS.koth=TRACKS.crown||TRACKS.sumo}})();

// ================= bots for the new modes =================
function tdFlee(b,threats,f,M){const br=b.br;if(!br.fl||br.flT<=0){br.flT=.6;let best=null,bs=-1e9;for(let k=0;k<16;k++){const a=k/16*Math.PI*2,rr=170+Math.random()*170,x=f.x+Math.cos(a)*rr,y=f.y+Math.sin(a)*rr;
    if(!tdFree(M,x,y,FR+6))continue;let sc=0;for(const z of threats){const d=Math.hypot(z.x-x,z.y-y);sc+=Math.min(d,700)-(d<200?400:0)}if(sc>bs){bs=sc;best=[x,y]}}br.fl=best}else br.flT-=lastDt;
  if(br.fl)tdSteer(b,br.fl[0],br.fl[1])}
function tdWander(b,M){const br=b.br,f=feet(me.x,me.y);if(!br.wp||dist(br.wp,f)<40||br.blk||Math.random()<lastDt*.08){br.blk=0;const q=tdSpawn(M);br.wp=feet(q.x,q.y)}tdSteer(b,br.wp.x,br.wp.y,{near:20})}
PB.koth=b=>{const s=G.kh;if(!s)return idleBrain(b);const th=KOTH.plats[s.k];goTo(b,th.x+th.w/2,th.y,{plat:th,near:24});const t=nearestOf(aliveIds());if(t){shoveIfClose(t,70);stompIfClose(t)}};
PB.lava=b=>{const a=lavaArena();goTo(b,a.top.x+a.top.w/2,a.top.y,{plat:a.top})};
PB.glass=b=>{const s=G.gs,a=glassArena(),br=b.br;if(!s||xtL.done){br.want=0;return}const cx=cxOf(me);
  let n=me.onGround&&me.plat&&me.plat.col!==undefined?me.plat.col+1:cx<GL.X0?0:Math.min(GL.N,Math.floor((cx-GL.X0)/GL.DX)+1);
  if(n>=GL.N){const e=a.plats[a.plats.length-1];goTo(b,e.x+120,e.y,{plat:e});return}
  const pair=a.plats.filter(p=>p.col===n);br.lane=br.lane||{};let tile=pair.find(p=>!p.broken&&pair.some(q=>q!==p&&q.broken))||pair.find(p=>s.ok.includes(p.gi));
  if(!tile){if(br.lane[n]===undefined)br.lane[n]=Math.random()<.5?0:1;tile=pair.find(p=>p.lane===br.lane[n])}
  goTo(b,tile.x+tile.w/2,tile.y,{plat:tile,near:8});const t=nearestOf(aliveIds());if(t&&lvl()>0)shoveIfClose(t,60)};
TB.cops=b=>{const s=G.cr,M=tdMap(),f=feet(me.x,me.y);if(!s||!M.lever)return;
  if(isCop(myPeer)){let tgt=null,bd=1e9;for(const p of allPeers()){if(isCop(p)||jailed(p)||nowMs()<(s.imm[p]||0))continue;const g=ffeet(p);if(!g)continue;let d=dist(g,f);if(s.jail.length&&dist(g,M.lever)<260)d*=.5;if(d<bd){bd=d;tgt=g}}
    if(tgt){tdSteer(b,tgt.x,tgt.y,{near:0});if(bd<140&&Math.random()<lastDt*(1+lvl())){me.dir={x:(tgt.x-f.x)/(bd||1),y:(tgt.y-f.y)/(bd||1)};grabQueued=true}}else tdSteer(b,M.lever.x,M.lever.y+90,{near:30});return}
  if(jailed(myPeer))return;const cops=s.cp.map(ffeet).filter(Boolean);let nd=1e9;for(const c of cops)nd=Math.min(nd,dist(c,f));
  if(s.jail.length&&nowMs()>=s.lv-1200&&nd>240){const ld=cops.reduce((m,c)=>Math.min(m,dist(c,M.lever)),1e9);if(ld>260||(lvl()===2&&ld>150&&dist(f,M.lever)<ld*.6)){tdSteer(b,M.lever.x,M.lever.y,{near:0});return}}
  if(nd<420){tdFlee(b,cops,f,M);if(nd<110&&Math.random()<lastDt*(2+lvl()))grabQueued=true}else tdWander(b,M)};
TB.bomber=b=>{const s=G.wb,br=b.br;if(!s||isOut(myPeer))return;const f=feet(me.x,me.y),c=wbCell(f),GW=WB.GW,N=GW*WB.GH,now=nowMs(),ps=wbPS(myPeer),step=WB.C/(SPEED*.62*(1+.13*ps.s))*1000;
  const walk=i=>i>=0&&i<N&&!wbStatic(i%GW,Math.floor(i/GW))&&s.bx[i]!=="1"&&(i===c||!s.bm.some(x=>x.c===i));
  const dz=new Float64Array(N).fill(Infinity),mark=(bm,dd)=>{for(const cc of wbBlast(s,bm))dd[cc]=Math.min(dd[cc],bm.t+WB.FUSE)};
  for(const bm of s.bm)mark(bm,dz);for(const e of s.ex)if(now-e.t<WB.EXP)for(const cc of e.c)dz[cc]=Math.min(dz[cc],now);
  const bfs=(goal,D,strict)=>{const prev=new Int32Array(N).fill(-2),dep=new Int32Array(N),q=[c];prev[c]=-1;
    while(q.length){const u=q.shift();if(u!==c&&goal(u)){const path=[];for(let k=u;k!==-1;k=prev[k])path.unshift(k);return path}
      for(const d of [1,-1,GW,-GW]){const v=u+d;if(prev[v]!==-2||!walk(v)||(strict&&D[v]<Infinity))continue;const ta=now+(dep[u]+1)*step;if(D[v]<ta+WB.EXP+150&&D[v]>ta-500-WB.EXP)continue;if(D[v]<=now+80&&D[v]>now-WB.EXP)continue;prev[v]=u;dep[v]=dep[u]+1;q.push(v)}}return null};
  const safe=D=>i=>D[i]===Infinity;
  const go=path=>{if(!path||path.length<2){const p=wbXY(c);const dx=p.x-f.x,dy=p.y-f.y,l=Math.hypot(dx,dy);tdJoy=l<6?{x:0,y:0}:{x:dx/l,y:dy/l};return}
    const p=wbXY(path[1]),cp=wbXY(c),off=Math.abs(path[1]-c)===1?Math.abs(f.y-cp.y):Math.abs(f.x-cp.x);let tx=p.x,ty=p.y;if(off>8){tx=cp.x;ty=cp.y} // line up before turning a corner
    const dx=tx-f.x,dy=ty-f.y,l=Math.hypot(dx,dy)||1;tdJoy={x:dx/l,y:dy/l}};
  if(dz[c]<Infinity){go(bfs(safe(dz),dz));return} // standing in a blast line: get out
  const enemies=allPeers().filter(p=>p!==myPeer&&!isOut(p)).map(p=>{const g=ffeet(p);return g?wbCell(g):-1}).filter(x=>x>=0);
  const mine=s.bm.filter(x=>x.o===myPeer).length;
  if(mine<ps.b&&now>(br.bc||0)){const tmp={c,r:ps.r,t:now},cells=wbBlast(s,tmp),hitsBox=cells.some(cc=>s.bx[cc]==="1"),hitsFoe=cells.some(cc=>enemies.includes(cc));
    if(hitsBox||hitsFoe){const D2=Float64Array.from(dz);mark(tmp,D2);if(bfs(safe(D2),D2)&&Math.random()<(lvl()===0?.4:1)){grabQueued=true;br.bc=now+400;return}}}
  const items=Object.keys(s.it).map(Number);let path=items.length?bfs(i=>items.includes(i),dz,1):null;
  if(!path)path=bfs(i=>[1,-1,GW,-GW].some(d=>s.bx[i+d]==="1"),dz,1);
  if(!path)path=bfs(i=>enemies.some(e=>Math.abs(e%GW-i%GW)+Math.abs(Math.floor(e/GW)-Math.floor(i/GW))<=2),dz,1);
  go(path)};
TB.rlgl=b=>{const s=G.mg,br=b.br;if(!s)return;const now=nowMs();
  if(s.it===myPeer){if(s.ph!=="c"||now<(br.nt||0))return;const g=mgGauge(s),left=MG_SYL.length-s.idx;if(g<MG_COST)return;
    // a sneaky finish: when the gauge can cover the rest, sometimes rattle it off all at once
    if(br.rush||(g>=left*MG_COST&&left<=6&&Math.random()<[.2,.35,.5][lvl()])){br.rush=left>1;toHost("mg",{});br.nt=now+70;return}
    toHost("mg",{});br.nt=now+(Math.random()<.3?90+Math.random()*120:300+Math.random()*900);return}
  if(isOut(myPeer)||(s.pz&&s.pz.includes(myPeer)))return;tdJoy={x:0,y:0};
  // dirty trick: shove a neighbour while the it is looking (or just before), so they get caught
  if(lvl()>0&&(s.ph==="l"||MG_SYL.length-s.idx<=1)){const f=feet(me.x,me.y);for(const p of allPeers()){if(p===myPeer||p===s.it||isOut(p)||(s.pz&&s.pz.includes(p)))continue;const g=ffeet(p);if(g&&dist(g,f)<64&&Math.random()<lastDt*2){me.dir={x:(g.x-f.x)/(dist(g,f)||1),y:(g.y-f.y)/(dist(g,f)||1)};shoveQueued=true;break}}}
  if(s.ph==="l")return;
  if(br.nerv===undefined)br.nerv=Math.random()<.3?1:0;const left=MG_SYL.length-s.idx;if(left<=[4,3,2][lvl()]+br.nerv)return;
  tdSteer(b,MG_TOP.x+(br.side??(br.side=(Math.random()-.5)*60)),MG_TOP.y+40,{near:0})};
TB.props=b=>{const s=G.pp,br=b.br,M=tdMap(),f=feet(me.x,me.y),now=nowMs();if(!s)return;
  if(!isHunter(myPeer)){if(!dgOf(myPeer)){let best=null,bd=1e9;for(const r of M.rocks)if(r.prop){const d=dist(f,r);if(d<bd){bd=d;best=r}}if(best){if(bd<55){grabQueued=true;return}tdSteer(b,best.x,best.y+30,{near:6})}return}
    const hs=s.hn.map(ffeet).filter(Boolean);let nd=1e9;for(const h of hs)nd=Math.min(nd,dist(h,f));if(nd<100&&lvl()>0)tdFlee(b,hs,f,M);return}
  if(now<s.he)return;br.mv=br.mv||{};br.lp=br.lp||{};
  for(const p of allPeers()){if(isHunter(p)||isOut(p))continue;const g=ffeet(p);if(!g)continue;const l=br.lp[p];if(l&&dist(l,g)>3)br.mv[p]=now;br.lp[p]={x:g.x,y:g.y}}
  let tgt=null,bd=1e9;for(const p of allPeers()){if(isHunter(p)||isOut(p))continue;const g=ffeet(p);if(!g)continue;const d=dist(g,f);
    const sus=!dgOf(p)||now-(br.mv[p]||0)<1800;if(sus&&d<380&&losClear(M,f.x,f.y-14,g.x,g.y-14)&&d<bd){bd=d;tgt={x:g.x,y:g.y,p}}}
  const e=now-s.he;if(!tgt&&e>PP_PING&&e%PP_PING<1400){const L=allPeers().filter(p=>!isHunter(p)&&!isOut(p)).map(ffeet).filter(Boolean);if(L.length)br.ping=L.sort((a,b2)=>dist(a,f)-dist(b2,f))[0]}
  if(!tgt&&br.ping){const near=[...M.rocks.filter(r=>r.prop&&dist(r,br.ping)<140)];const hid=allPeers().filter(p=>!isHunter(p)&&!isOut(p)).map(p=>({p,g:ffeet(p)})).filter(x=>x.g&&dist(x.g,br.ping)<140);
    if(!br.pick||br.pick.t<now){const real=hid.length&&Math.random()<[.25,.4,.55][lvl()]?hid[0].g:near[Math.floor(Math.random()*near.length)];br.pick=real?{x:real.x,y:real.y,t:now+2500}:null;if(!real)br.ping=null}
    if(br.pick)tgt=br.pick}
  if(!tgt){tdWander(b,M);return}const d=dist(tgt,f);tdSteer(b,tgt.x,tgt.y+20,{near:10});
  if(d<70){me.dir={x:(tgt.x-f.x)/(d||1),y:(tgt.y-f.y)/(d||1)};if(Math.random()<lastDt*4){grabQueued=true;if(br.pick&&!tgt.p){br.pick=null;br.ping=Math.random()<.5?br.ping:null}}}};
