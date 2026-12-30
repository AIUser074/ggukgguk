"use strict";
// ---------- 🦑 오징어게임 시리즈 (top-down): 줄다리기, 짝짓기, 유리다리, 오징어 결투 + a series mode where eliminations carry over ----------
XKEYS.push("tw","sm","sg","sd2");XTOPICS.push("twp","sgb","sgo","sgf","sdh");
const sqAlive=()=>allPeers().filter(p=>!G.out.includes(p));
const inSeries=()=>!!(G.sq&&G.sq.on&&!G.sq.fin);
function sqFall(f,msg){const t=performance.now();if(t-xtReq<400)return;xtReq=t;toHost("fall",{});popup(f.x,f.y-50,msg||"으아아악~","#bfeaff");sfx2("fall")}

// ================= 🪢 줄다리기: press on the beat (Space / E). Teams pull, the losing team drops into the pit =================
const TW={LIM:130,FRONT:200,GAP:56,PIT:72,Y:420,K:24};
const twTeam=p=>{const s=G.tw;return s?(s.t[0].includes(p)?0:s.t[1].includes(p)?1:-1):-1};
function twSlot(p){const s=G.tw,k=twTeam(p);if(k<0)return null;const i=s.t[k].indexOf(p),dir=k?1:-1;
  return{x:640+dir*(TW.FRONT+i*TW.GAP)+s.off,y:TW.Y+(i%2?14:-10)}}
// skill check (like Dead by Daylight): a needle sweeps the dial, press while it is inside the zone. Later: faster, smaller, sometimes backwards
const twDiff=()=>clamp((nowMs()-G.st)/30000,0,1);
function twNewCheck(now){const d=twDiff(),gw=(72-42*d)*Math.PI/180,zs=(.4+Math.random()*1.15)*Math.PI;me._sk={t0:now+260+Math.random()*320,dur:(1.3-.6*d)*1000,dir:d>.35&&Math.random()<.45*d?-1:1,zs,gw,grw:gw*.32}}
function twNeedle(k,now){const u=(now-k.t0)/k.dur;return{u,a:u*Math.PI*2}} // a: angle travelled from the top, in the check's direction
function twResolve(p,lbl,col){toHost("twp",{p});me._twj={lbl,col,at:performance.now()};if(p>0){me.shoveT=performance.now();sfx2("grab",.4)}else sfx2("wrong",.4);twNewCheck(nowMs())}
function twPull(){const s=G.tw;if(!s||!playing()||s.fin||isOut(myPeer)||twTeam(myPeer)<0)return;const now=nowMs(),k=me._sk;
  if(!k||now<k.t0)return; // between checks: ignore (a late press right after a miss must not count as a second miss)
  const a=twNeedle(k,now).a;if(a>=k.zs-.09&&a<=k.zs+k.gw+.09)twResolve(1,"영차!","#5ef0c0");else twResolve(-.4,"삐끗!","#ff5a6e")}
function twCheckTick(){const s=G.tw;if(!s||!playing()||s.fin||isOut(myPeer)||twTeam(myPeer)<0)return;const now=nowMs();if(!me._sk||me._skr!==G.r){me._skr=G.r;twNewCheck(now);return}
  const k=me._sk;if(now>=k.t0&&twNeedle(k,now).a>k.zs+k.gw+.12)twResolve(-.5,"놓쳤다!","#ff5a6e")}
addMode("sqtug",{name:"줄다리기",icon:"🪢",desc:"팀 줄다리기 (탑다운)",min:2,elim:true,opts:[],
  keys:["🪢 바늘이 하얀 칸에 들어왔을 때 Space(또는 ",{k:"grab"},") · 점점 가속"]},{key:"tw",td:true,
  make(){return{id:"tug",w:W,h:H,walls:[],rocks:[],noDark:1,void:"#0a0812",floor(t){
    ctx.fillStyle="#0a0812";ctx.fillRect(0,0,W,H);
    for(const side of [-1,1]){const x0=side<0?0:640+TW.PIT,w=640-TW.PIT;ctx.fillStyle="#000";ctx.fillRect(x0-(side<0?0:4),TW.Y-130,w+4,280);
      ctx.fillStyle="#7a6680";ctx.fillRect(x0,TW.Y+110,w,40);floorTiles(x0,TW.Y-126,w,236,64,"#c9b39c","#bfa890");ctx.fillStyle=SI;ctx.fillRect(x0,TW.Y+109,w,3)}
    ctx.fillStyle="#17131f";ctx.fillRect(640-TW.PIT,TW.Y-130,TW.PIT*2,280);
    ctx.strokeStyle="rgba(255,255,255,.06)";ctx.lineWidth=2;for(let i=0;i<6;i++){ctx.beginPath();ctx.moveTo(640-TW.PIT+8+i*4,TW.Y-120+i*30);ctx.lineTo(640+TW.PIT-8-i*4,TW.Y-120+i*30);ctx.stroke()}
    for(const s of [-1,1])inkR(640+s*TW.PIT-(s<0?8:0),TW.Y-126,8,236,3,"#ff8f85",2.6)}}},
  arena(){return tdMap()},
  cfg:{spd:.5},
  start(){const ps=shuffled(sqAlive()),t=[[],[]];ps.forEach((p,i)=>t[i%2].push(p));G.tw={t,off:0,end:G.st+tmo("sqtug",35)*1000,fin:null,n:{}}},
  host(){const s=G.tw,now=nowMs();if(!s||now<G.st)return;
    for(const k of [0,1])s.t[k]=s.t[k].filter(p=>allPeers().includes(p));
    if(s.fin){s.off+=(s.fin.lose?-1:1)*lastDt*420;if(now>s.fin.at+1700){const L=s.t[s.fin.lose],Wn=s.t[1-s.fin.lose];
        hostEnd([...Wn.map(p=>({n:peerName(p),v:`🪢 승리 · 영차 ${s.n[p]|0}번`})),...L.map(p=>({n:peerName(p),v:"낭떠러지"}))],`🪢 ${Wn.map(peerName).join(", ")} 승리!`)}return}
    let lose=-1;if(!s.t[0].length)lose=0;else if(!s.t[1].length)lose=1;else if(s.off<=-TW.LIM)lose=1;else if(s.off>=TW.LIM)lose=0;else if(now>=s.end)lose=s.off<0?1:s.off>0?0:(Math.random()<.5?0:1);
    if(lose>=0){s.fin={lose,at:now};for(const p of s.t[lose])if(!G.out.includes(p)){G.out.push(p);G.ot[p]=now-G.st}}},
  on(topic,from,d){const s=G.tw;if(topic!=="twp"||!s||s.fin||nowMs()<G.st)return;const k=twTeam(from);if(k<0)return;const p=clamp(+d.p||0,-.5,1.4);
    s.off+=(k?1:-1)*p*TW.K/Math.max(1,s.t[k].length);if(p>0)s.n[from]=(s.n[from]|0)+1},
  round(){me._sk=null;me._slip=0;me._ff=0;const q=twSlot(myPeer);if(q)placeMe({x:q.x-PW/2,y:q.y-PH+8})},
  lock(){return true},
  act(){twPull();return true},
  btn(){return"영차"},
  tick(dt,now){const s=G.tw;if(!s)return;if(jumpQueued){jumpQueued=false;twPull()}twCheckTick();
    const q=twSlot(myPeer);if(q){me.x=q.x-PW/2;me.y=q.y-PH+8;me.f=twTeam(myPeer)?1:-1;me.vx=me.vy=0}
    if(s.fin&&s.fin.at!==me._ff){me._ff=s.fin.at;sfx2(s.fin.lose===twTeam(myPeer)?"lose":"power");if(s.fin.lose===twTeam(myPeer))popup(me.x+PW/2,me.y-40,"으아아악~","#ff5a6e")}},
  deco(t){const s=G.tw;if(!s)return;const xs=[...s.t[0],...s.t[1]].map(twSlot).filter(Boolean).map(q=>q.x);if(!xs.length)return;
    const a=Math.min(...xs)-30,b=Math.max(...xs)+30,y=TW.Y-6;ctx.lineCap="round";ctx.strokeStyle=SI;ctx.lineWidth=12;ctx.beginPath();ctx.moveTo(a,y);ctx.lineTo(b,y);ctx.stroke();
    ctx.strokeStyle="#e6c08a";ctx.lineWidth=6.4;ctx.stroke();ctx.lineCap="butt";ctx.strokeStyle="#b57c4a";ctx.lineWidth=2.2;for(let x=a;x<b;x+=12){ctx.beginPath();ctx.moveTo(x,y-3);ctx.lineTo(x+6,y+3);ctx.stroke()}
    const m=640+s.off;tdArt(m,y,g=>{SP(g,"M-6 -4L6 -4L9 20L0 15L-9 20Z","#ff8073",3);SP(g,"M-7 -8L7 -8L7 6L-7 6Z","#ff9d90",3)});
    ctx.textAlign="center";for(const k of [0,1]){const x=640+(k?1:-1)*(TW.FRONT+120);outlined(ctx,k?"B팀":"A팀",x+(k?60:-60),TW.Y+92,k?"#6ea8ff":"#ff8a6e",22,FONT_D,5)}},
  under(c){const k=twTeam(c.peer);if(k<0)return;ctx.fillStyle=k?"#8cb8f8":"#ff9d85";ctx.fillRect(c.gx+6,c.gy+14-c.z,PW-12,6)},
  overlay(){const s=G.tw;if(!s)return;timerText(s.end);const now=nowMs(),k=twTeam(myPeer);
    // tug meter
    const mw=420,mx=W/2-mw/2,f=clamp(s.off/TW.LIM,-1,1);ctx.fillStyle="#000";roundRect(ctx,mx-4,70,mw+8,26,12);ctx.fill();
    ctx.fillStyle="#ff8a6e";roundRect(ctx,mx,74,mw/2,18,9);ctx.fill();ctx.fillStyle="#6ea8ff";roundRect(ctx,mx+mw/2,74,mw/2,18,9);ctx.fill();
    ctx.fillStyle="#fff";ctx.fillRect(W/2+f*mw/2-3,66,6,34);
    if(s.fin){ctx.textAlign="center";outlined(ctx,s.fin.lose===k?"💀 끌려간다!":k>=0?"🎉 승리":"승부 끝",W/2,H/2-120,s.fin.lose===k?"#ff5a6e":"#ffcf3d",52,FONT_D,9);return}
    if(isOut(myPeer)||k<0){hint("👀 구경 중","#a99cc8");return}
    // skill-check dial
    const K=me._sk,cx=W/2,cy=H-170,R=52;
    ctx.fillStyle="rgba(10,6,20,.75)";ctx.beginPath();ctx.arc(cx,cy,R+16,0,7);ctx.fill();ctx.strokeStyle="#000";ctx.lineWidth=12;ctx.beginPath();ctx.arc(cx,cy,R,0,7);ctx.stroke();ctx.strokeStyle="#5a5070";ctx.lineWidth=7;ctx.stroke();
    if(K){const on=now>=K.t0,top=-Math.PI/2,A=a=>top+K.dir*a;const z0=A(K.zs),z1=A(K.zs+K.gw);
      ctx.lineWidth=11;ctx.strokeStyle="#f4eefc";ctx.beginPath();K.dir>0?ctx.arc(cx,cy,R,z0,z1):ctx.arc(cx,cy,R,z1,z0);ctx.stroke();
      if(on){const a=A(twNeedle(K,now).a);ctx.strokeStyle="#000";ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+Math.cos(a)*(R+10),cy+Math.sin(a)*(R+10));ctx.stroke();
        ctx.strokeStyle="#ff3a4a";ctx.lineWidth=4;ctx.stroke();ctx.fillStyle="#ff3a4a";ctx.beginPath();ctx.arc(cx,cy,6,0,7);ctx.fill()}
      if(K.dir<0&&on){ctx.textAlign="center";outlined(ctx,"↺ 반대!",cx,cy-R-24,"#ff9ad0",18,FONT_D,4)}}
    ctx.textAlign="center";outlined(ctx,"SPACE",cx,cy+8,"rgba(255,255,255,.75)",16,FONT_D,4);
    const j=me._twj;if(j&&performance.now()-j.at<500){ctx.textAlign="center";outlined(ctx,j.lbl,W/2,H-262-(performance.now()-j.at)/12,j.col,34,FONT_D,7)}
    hint(["바늘이 하얀 칸일 때 Space / ",{k:"grab"},""],k?"#6ea8ff":"#ff8a6e")}
});

// ================= 💃 짝짓기: the carousel spins, a number is called, get into a room with exactly that many =================
const SM={RW:300,RD:240,DOOR:110,CX:750,R:250};
function makeMingle(){const w=SM.RW*5,h=1240,walls=[],T=16,wc={top:"#c86a8a",side:"#7a3a5a"};
  for(const top of [1,0]){const y0=top?0:h-SM.RD,fy=top?SM.RD-T:h-SM.RD;
    for(let k=1;k<5;k++)walls.push(Object.assign({x:k*SM.RW-T/2,y:y0,w:T,h:SM.RD,z:44},wc));
    for(let k=0;k<5;k++){const x0=k*SM.RW,dx=x0+SM.RW/2-SM.DOOR/2;walls.push(Object.assign({x:x0,y:fy,w:dx-x0,h:T,z:44},wc),Object.assign({x:dx+SM.DOOR,y:fy,w:x0+SM.RW-dx-SM.DOOR,h:T,z:44},wc))}}
  const M={id:"mingle",w,h,walls,base:walls.slice(),rocks:[],noDark:1,void:"#1a0a18",cy:h/2,
    floor(t){floorTiles(0,0,w,h,80,"#e8b8c8","#e0aec0");for(let k=0;k<10;k++){const r=smRoom(k);ctx.fillStyle=k%2?"#f8d8a0":"#f0c890";ctx.fillRect(r.x,r.y,r.w,r.h)}
      const a=(G.sm&&G.sm.ph==="spin")?(nowMs()-G.sm.ps)/1000*.9:0,cy=h/2;
      inkC(SM.CX,cy+12,SM.R,"#c97f98",8);
      for(let i=0;i<12;i++){ctx.fillStyle=i%2?"#ffa3bd":"#ffdf94";ctx.beginPath();ctx.moveTo(SM.CX,cy);ctx.arc(SM.CX,cy,SM.R,a+i*Math.PI/6,a+(i+1)*Math.PI/6);ctx.fill()}
      ctx.strokeStyle=SI;ctx.lineWidth=5;ctx.beginPath();ctx.arc(SM.CX,cy,SM.R,0,7);ctx.stroke();ctx.lineWidth=2.6;ctx.beginPath();for(let i=0;i<12;i++){const b=a+i*Math.PI/6;ctx.moveTo(SM.CX,cy);ctx.lineTo(SM.CX+Math.cos(b)*SM.R,cy+Math.sin(b)*SM.R)}ctx.stroke();
      for(let i=0;i<12;i++){const b=a+i*Math.PI/6;inkC(SM.CX+Math.cos(b)*(SM.R-12),cy+Math.sin(b)*(SM.R-12),6,i%2?"#fff2b8":"#fffdf8",2.4)}inkC(SM.CX,cy,58,"#fff6e6",5)}};
  return M}
function smRoom(k){const top=k<5,i=k%5;return{x:i*SM.RW+(i?8:0),y:top?0:1240-SM.RD+16,w:SM.RW-(i?16:8),h:SM.RD-16,top,dx:i*SM.RW+SM.RW/2}}
function smRoomOf(f){for(let k=0;k<10;k++){const r=smRoom(k);if(f.x>r.x&&f.x<r.x+r.w&&f.y>r.y&&f.y<r.y+r.h)return k}return -1}
function smDoors(M,s){const key=s?(s.ph==="find"?"o"+s.open.join(","):"c"):"c";if(M.dk===key)return;M.dk=key;M.walls=M.base.slice();
  for(let k=0;k<10;k++){if(s&&s.ph==="find"&&s.open.includes(k))continue;const r=smRoom(k),y=r.top?SM.RD-16:1240-SM.RD;M.walls.push({x:r.dx-SM.DOOR/2,y,w:SM.DOOR,h:16,z:44,top:"#5a2a3a",side:"#3a1a2a",door:1,k})}M.grid=null}
function smPick(n){const c=[2,3,4,1].filter(N=>N<n);let N=c.find(x=>n%x)||c[0]||1;if(c.length>1&&Math.random()<.5){const alt=c.filter(x=>n%x);if(alt.length)N=alt[Math.floor(Math.random()*alt.length)]}
  const K=clamp(Math.floor((n-1)/N),1,10),ids=shuffled([0,1,2,3,4,5,6,7,8,9]).slice(0,K);return{N,open:ids}}
// too many in a room: whoever came in first keeps the place (shove them out and the queue moves up)
function smQueue(s,L){const t=p=>s.en&&s.en[p]?s.en[p].t:1e15;return L.slice().sort((a,b)=>t(a)-t(b)||(a<b?-1:1))}
function smOccupants(){const o={};for(const p of sqAlive()){const f=ffeet(p);if(!f)continue;const k=smRoomOf(f);if(k>=0)(o[k]||(o[k]=[])).push(p)}return o}
addMode("sqmingle",{name:"몇 명 모여라",icon:"💃",desc:"발표 인원수대로 방 들어가기 (탑다운)",min:2,elim:true,opts:[],
  keys:["💃 숫자만큼 모여서 방에 쏙! 넘치면 ",{k:"shove"}," 밀어내기 · ",{k:"grab"}," 대시"]},{key:"sm",td:true,
  make:makeMingle,arena(){return tdMap()},
  cfg:{spd:.78,dcd:()=>1500},
  start(){const now=G.st;G.sm={ph:"spin",ps:now,pe:now+6000,N:0,open:[],rd:1,ev:null,res:null}},
  host(){const s=G.sm,now=nowMs();if(!s||now<G.st)return;
    if(s.ph==="find"){const en=s.en;for(const p of sqAlive()){const f=ffeet(p),k=f?smRoomOf(f):-1;if(k<0)delete en[p];else if(!en[p]||en[p].k!==k)en[p]={k,t:now}}
      const oc=smOccupants();if(s.open.every(k=>(oc[k]||[]).length>=s.N)){if(!s.fu)s.fu=now;else if(now-s.fu>=2000)s.pe=now}else s.fu=0} // every room full: two more seconds to shove, then the doors shut
    if(s.ph==="spin"&&now>=s.pe){const al=sqAlive(),p=smPick(al.length);Object.assign(s,{ph:"find",en:{},fu:0,N:p.N,open:p.open,pe:now+(al.length>4?11000:9000)})}
    else if(s.ph==="find"&&now>=s.pe){s.ph="shut";s.pe=now+500}
    else if(s.ph==="shut"&&now>=s.pe){const occ=smOccupants(),safe=[];for(const k of s.open)if(occ[k]&&occ[k].length>=s.N)safe.push(...smQueue(s,occ[k]).slice(0,s.N));
      const dead=sqAlive().filter(p=>!safe.includes(p));for(const p of dead){G.out.push(p);G.ot[p]=now-G.st}
      s.res={safe,dead,at:now};s.ph="res";s.pe=now+2600}
    else if(s.ph==="res"&&now>=s.pe){const al=sqAlive();if(al.length<=1||s.rd>=2){const out=G.out.slice().reverse();
        hostEnd([...al.map(p=>({n:peerName(p),v:"💃 살아남음"})),...out.map(p=>({n:peerName(p),v:"탈락"}))],al.length?`💃 ${al.length}명 생존!`:"💃 전멸!");return}
      s.rd++;s.ph="spin";s.ps=now;s.pe=now+5000;s.res=null;s.N=0;s.open=[]}},
  round(){const a=Math.random()*Math.PI*2,r=60+Math.random()*150;placeMe({x:SM.CX+Math.cos(a)*r-PW/2,y:620+Math.sin(a)*r-PH+8})},
  tick(dt,now){const s=G.sm,M=tdMap();if(!s)return;smDoors(M,s);
    if(s.ph==="spin"&&me._sp!==s.ps){me._sp=s.ps;if(s.rd>1&&!isOut(myPeer)){const a=Math.random()*Math.PI*2,r=60+Math.random()*160;placeMe({x:SM.CX+Math.cos(a)*r-PW/2,y:M.cy+Math.sin(a)*r-PH+8})}sfx2("whistle",.4)}
    if(s.ph==="find"&&me._fd!==s.pe){me._fd=s.pe;sfx2("go")}
    if(s.res&&me._rs!==s.res.at){me._rs=s.res.at;if(s.res.dead.includes(myPeer)){popup(me.x+PW/2,me.y-40,"탈락...","#ff5a6e");sfx2("lose")}else if(s.res.safe.includes(myPeer)){confetti(me.x+PW/2,me.y);sfx2("power")}}
    if(s.ph==="spin"&&playing()&&!isOut(myPeer)){const f=feet(me.x,me.y),dx=f.x-SM.CX,dy=f.y-M.cy,d=Math.hypot(dx,dy);if(d<SM.R&&(me.z||0)<=0){const w=.9*dt;me.x+=-dy*w;me.y+=dx*w}}},
  deco(t){const s=G.sm;if(!s)return;const M=tdMap();
    for(let k=0;k<10;k++){const r=smRoom(k),op=s.ph==="find"&&s.open.includes(k),ly=r.top?SM.RD+14:1240-SM.RD-30;ctx.fillStyle="#fff6e6";ctx.beginPath();ctx.arc(r.dx,ly,13,0,7);ctx.fill();ctx.strokeStyle=SI;ctx.lineWidth=3;ctx.stroke();
      ctx.fillStyle=op?(Math.floor(t*6)%2?"#86efd2":"#5fc9a8"):s.ph==="find"?"#8a5a68":"#ff8073";ctx.beginPath();ctx.arc(r.dx,ly,8,0,7);ctx.fill();
      ctx.textAlign="center";outlined(ctx,String(k+1),r.x+r.w/2,r.top?r.y+44:r.y+r.h-20,"rgba(90,40,60,.5)",40,FONT_D,0);
      if(s.ph==="find"&&op){const n=(smOccupants()[k]||[]).length;outlined(ctx,`${n}/${s.N}`,r.dx,r.top?SM.RD+52:1240-SM.RD-50,n>=s.N?"#5ef0c0":"#fff",22,FONT_D,5)}}
    ctx.textAlign="center";const cy=M.cy;if(s.N&&s.ph!=="spin")outlined(ctx,String(s.N),SM.CX,cy+24,"#ff4a7a",70,FONT_D,8);else{ctx.font=`44px ${FONT_D}`;ctx.fillText("🎵",SM.CX,cy+16)}},
  overlay(){const s=G.sm;if(!s)return;const now=nowMs();ctx.textAlign="left";outlined(ctx,`💃 ${s.rd}라운드 · 생존 ${sqAlive().length}명`,16,36,"#f4eefc",22);
    ctx.textAlign="center";
    if(s.ph==="spin")outlined(ctx,`🎵 둥글게 둥글게~ ${secs(s.pe-now)}`,W/2,52,"#ffcf3d",32,FONT_D,7);
    else if(s.ph==="find"){outlined(ctx,`${s.N}명!!`,W/2,90,"#ff4a7a",72,FONT_D,10);{const l=s.fu?Math.min(s.pe,s.fu+2000)-now:s.pe-now;outlined(ctx,`⏱ ${secs(l)}`,W/2,140,s.fu?"#ff5a6e":"#fff",s.fu?38:30,FONT_D,6)}}
    else if(s.ph==="shut")outlined(ctx,"🚪 문 닫힘!",W/2,90,"#ff5a6e",56,FONT_D,9);
    else if(s.res)outlined(ctx,s.res.safe.includes(myPeer)?"살았다!":isOut(myPeer)?"탈락...":"",W/2,90,s.res.safe.includes(myPeer)?"#5ef0c0":"#ff5a6e",56,FONT_D,9);
    if(isOut(myPeer))hint("👻 구경 중","#a99cc8");
    else if(s.ph==="spin")hint("숫자 발표 후 초록 불 방으로");
    else if(s.ph==="find"){const k=smRoomOf(feet(me.x,me.y)),oc=k>=0?smOccupants()[k]||[]:[],n=oc.length,inQ=n>=s.N&&smQueue(s,oc).indexOf(myPeer)<s.N;hint(k<0?`초록 불 방에 딱 ${s.N}명!`:!s.open.includes(k)?"여긴 닫힌 방!":inQ?"자리 확보":n>=s.N?["정원 초과 · 먼저 온 사람 우선 · ",{k:"shove"}," 밀어내기"]:`${s.N-n}명 부족`,k>=0&&inQ?"#5ef0c0":"#ffcf3d")}}
});

// ================= 🥛 유리다리 (탑다운): hop tile to tile; one of each pair may be fake; walk off the edge and you fall =================
const SG={TW:150,TH:110,SP:175,GX:60,BRIDGE:240};
const sgN=n=>clamp(Math.ceil(n*1.1)+1,4,12);
function sgGeo(N){const fin=SG.BRIDGE,startTop=fin+65+(N-1)*SG.SP+SG.TH+65,h=startTop+SG.BRIDGE;return{N,h,startTop,fin}}
function sgTile(g,i,side){const y=g.startTop-65-SG.TH-i*SG.SP,x=side?640+SG.GX/2:640-SG.GX/2-SG.TW;return{x,y,w:SG.TW,h:SG.TH}}
function sgSurf(f,s){const g=sgGeo(s.N),inR=r=>f.x>r.x-4&&f.x<r.x+r.w+4&&f.y>r.y-4&&f.y<r.y+r.h+4;
  if(f.y>=g.startTop-4&&f.x>340&&f.x<940)return{k:"start"};if(f.y<=g.fin+4&&f.x>340&&f.x<940)return{k:"fin"};
  for(let i=0;i<s.N;i++)for(const side of [0,1]){const id=i*2+side;if(s.b.includes(id))continue;if(inR(sgTile(g,i,side)))return{k:"tile",i,side,id}}return null}
// nobody strolls off an edge: walking stops at the rim (a shove still throws you off), and a landing just short of a tile is caught by the fingertips
const SG_GRIP=30;
function sgNear(f,s){const g=sgGeo(s.N),L=[{x:340,y:g.startTop,w:600,h:SG.BRIDGE},{x:340,y:0,w:600,h:g.fin}];for(let i=0;i<s.N;i++)for(const d of [0,1])if(!s.b.includes(i*2+d))L.push(sgTile(g,i,d));
  let b=null,bd=SG_GRIP;for(const r of L){const x=clamp(f.x,r.x+3,r.x+r.w-3),y=clamp(f.y,r.y+3,r.y+r.h-3),d=Math.hypot(x-f.x,y-f.y);if(d<bd){bd=d;b={x,y}}}return b}
function sgHold(p){me.x=p.x-PW/2;me.y=p.y-PH+8;me.vx=me.vy=0;return feet(me.x,me.y)}
function makeGlass(){const s=G.sg||{N:6},g=sgGeo(s.N);
  return{id:"glass2",w:W,h:g.h,walls:[],rocks:[],noDark:1,void:"#05040c",
    floor(t){const S=G.sg||s,gg=sgGeo(S.N);ctx.fillStyle="#141226";ctx.fillRect(0,0,W,gg.h);
      ctx.fillStyle="rgba(255,255,255,.35)";for(let i=0;i<80;i++)ctx.fillRect((i*197)%W,(i*131)%gg.h,2,2);
      for(const [y0,y1] of [[gg.startTop,gg.h],[0,gg.fin]]){ctx.fillStyle=SI;ctx.fillRect(336,y0-4,608,y1-y0+8);floorTiles(340,y0,600,y1-y0,60,"#8583a6","#7d7a9d")}
      ctx.textAlign="center";outlined(ctx,"출발",640,gg.startTop+60,"rgba(255,255,255,.4)",30,FONT_D,0);outlined(ctx,"도착",640,gg.fin-120,"#ffcf3d",36,FONT_D,6);
      ctx.strokeStyle="#6d6a8c";ctx.lineWidth=7;for(const x of [640-SG.GX/2-SG.TW-14,640+SG.GX/2+SG.TW+14]){ctx.beginPath();ctx.moveTo(x,gg.fin);ctx.lineTo(x,gg.startTop);ctx.stroke()}
      const late=S.end&&nowMs()>S.end-(S.end-G.st)*.3;
      for(let i=0;i<S.N;i++)for(const side of [0,1]){const id=i*2+side,r=sgTile(gg,i,side);
        if(S.b&&S.b.includes(id)){ctx.strokeStyle="rgba(170,220,255,.35)";ctx.lineWidth=3;ctx.strokeRect(r.x,r.y,r.w,r.h);
          ctx.fillStyle="rgba(170,220,255,.4)";for(let k=0;k<6;k++){const px=r.x+((k*37+id*13)%r.w),py=r.y+((k*53+id*7)%r.h);ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px+10,py+4);ctx.lineTo(px+3,py+12);ctx.fill()}continue}
                inkR(r.x,r.y,r.w,r.h,7,"rgba(159,214,255,.55)",4);inkL("rgba(255,255,255,.75)",5,[r.x+14,r.y+r.h*.42,r.x+r.w*.32,r.y+12],[r.x+r.w*.3,r.y+r.h*.42,r.x+r.w*.44,r.y+18]);
        if(S.ok&&S.ok.includes(id)){ctx.fillStyle="rgba(30,40,60,.45)";for(const [fx,fy] of [[.35,.4],[.62,.62],[.4,.78]]){ctx.beginPath();ctx.ellipse(r.x+r.w*fx,r.y+r.h*fy,7,10,.2,0,7);ctx.fill()}}
        if(late&&S.fk&&S.fk[i]===side){ctx.strokeStyle="rgba(255,255,255,.5)";ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(r.x+r.w*.2,r.y+r.h*.3);ctx.lineTo(r.x+r.w*.5,r.y+r.h*.55);ctx.lineTo(r.x+r.w*.42,r.y+r.h*.85);ctx.moveTo(r.x+r.w*.5,r.y+r.h*.55);ctx.lineTo(r.x+r.w*.85,r.y+r.h*.48);ctx.stroke()}}}}}
addMode("sqglass",{name:"유리다리",icon:"🥛",desc:"가짜 유리판 피해 건너기 (탑다운)",min:1,elim:true,opts:[],
  keys:["🥛 Space(또는 ",{k:"grab"},")로 점프해서 다음 칸 · 틈새로 걸어가면 추락! · ",{k:"shove"}," 밀치기"]},{key:"sg",td:true,
  make:makeGlass,arena(){return tdMap()},
  cfg:{spd:.62,r:11},
  start(){const n=sqAlive().length,N=sgN(n),R=rng((G.sd||1)*31+7),fk=[];for(let i=0;i<N;i++)fk.push(R()<.4?-1:R()<.5?0:1);
    xtL.M=null;G.sg={N,fk,b:[],ok:[],fin:[],end:G.st+(22+N*3.2)*1000}},
  host(){const s=G.sg,now=nowMs();if(!s||now<G.st)return;const al=sqAlive(),left=al.filter(p=>!s.fin.includes(p));
    if(now>=s.end)for(const p of left){G.out.push(p);G.ot[p]=now-G.st}
    if(!left.length||now>=s.end){const fin=s.fin.filter(p=>!G.out.includes(p)),out=G.out.slice().reverse();
      hostEnd([...fin.map((p,i)=>({n:peerName(p),v:`${i+1}번째로 건넘`})),...out.map(p=>({n:peerName(p),v:now>=s.end&&left.includes(p)?"시간 초과":"추락"}))],fin.length?`🥛 ${fin.length}명 통과`:"🥛 통과자 없음")}},
  on(topic,from,d){const s=G.sg;if(!s)return;const id=d.i|0,i=id>>1,side=id&1;if(i<0||i>=s.N)return;
    if(topic==="sgb"&&s.fk[i]===side&&!s.b.includes(id))s.b.push(id);
    if(topic==="sgo"&&s.fk[i]!==side&&!s.ok.includes(id))s.ok.push(id);
    if(topic==="sgf"&&!s.fin.includes(from)&&!G.out.includes(from))s.fin.push(from)},
  round(){me._sgP=null;me._sgA=0;const g=sgGeo(G.sg?G.sg.N:6),ps=sqAlive().sort(),i=Math.max(0,ps.indexOf(myPeer));xtL.M=null;placeMe({x:400+((i*97)%480)-PW/2,y:g.startTop+90+((i*53)%110)-PH+8})},
  act(){jumpQueued=true;return true},
  btn(){return"점프"},
  tick(dt,now){const s=G.sg;if(!s)return;const M=tdMap();if(M.h!==sgGeo(s.N).h){xtL.M=null;tdMap()}
    if(s.b.length!==xtL.nb){if(s.b.length>(xtL.nb|0))sfx2("boom",.35);xtL.nb=s.b.length}
    if(!playing()||isOut(myPeer)||s.fin.includes(myPeer))return;if((me.z||0)>1){me._sgA=1;return}let f=feet(me.x,me.y),u=sgSurf(f,s);
    if(!u&&me.s!=="tumble"){const q=me._sgA?sgNear(f,s):me._sgP;if(q){f=sgHold(q);u=sgSurf(f,s)}}
    if(!u){sqFall(f);return}me._sgA=0;me._sgP={x:f.x,y:f.y};
    if(u.k==="tile"){if(s.fk[u.i]===u.side){if(performance.now()-xtReq>400){toHost("sgb",{i:u.id});popup(f.x,f.y-60,"와장창!","#bfeaff");stars(f.x,f.y-10);sqFall(f,"으아아악~")}}
      else if(!s.ok.includes(u.id)&&me._okq!==u.id){me._okq=u.id;toHost("sgo",{i:u.id})}}
    if(u.k==="fin"&&now-(me._fq||0)>600){me._fq=now;toHost("sgf",{});confetti(f.x,f.y-20)}},
  overlay(){const s=G.sg;if(!s)return;timerText(s.end);const left=sqAlive().filter(p=>!s.fin.includes(p)).length;ctx.textAlign="left";
    outlined(ctx,`🥛 건넌 사람 ${s.fin.length} · 남은 사람 ${left}`,16,36,"#f4eefc",22);
    if(isOut(myPeer))hint("👻 추락 · 관전 중","#a99cc8");else if(s.fin.includes(myPeer))hint("🎉 통과 · 관전 중","#5ef0c0");
    else hint(["Space / ",{k:"grab"}," 점프로 다음 칸 · 발자국 = 누가 밟은 진짜 · ",{k:"shove"}," 로 등 떠밀기(?)"])}
});

// ================= 🦑 오징어 결투: ring-out on a squid-shaped court; or hold the head alone for 5 s =================
const SQ={C:{x:640,y:680},HEAD:{x:640,y:240,r:170},TRI:[[360,650],[920,650],[640,380]],BOX:{x:430,y:650,w:420,h:340},TAIL:{x:640,y:1090,r:150},HOLD:6000};
const sdScale=()=>{const t=(nowMs()-G.st)/1000;return Math.max(.62,1-Math.max(0,t-35)*.008)};
function sdOn(f,sc){sc=sc||sdScale();const x=SQ.C.x+(f.x-SQ.C.x)/sc,y=SQ.C.y+(f.y-SQ.C.y)/sc;
  if(Math.hypot(x-SQ.HEAD.x,y-SQ.HEAD.y)<SQ.HEAD.r||Math.hypot(x-SQ.TAIL.x,y-SQ.TAIL.y)<SQ.TAIL.r)return true;
  const B=SQ.BOX;if(x>B.x&&x<B.x+B.w&&y>B.y&&y<B.y+B.h)return true;
  const [a,b,c]=SQ.TRI,sg=(p,q,r)=>(p[0]-r[0])*(q[1]-r[1])-(q[0]-r[0])*(p[1]-r[1]),d1=sg([x,y],a,b),d2=sg([x,y],b,c),d3=sg([x,y],c,a);
  return!((d1<0||d2<0||d3<0)&&(d1>0||d2>0||d3>0))}
const sdInHead=f=>{const sc=sdScale(),x=SQ.C.x+(f.x-SQ.C.x)/sc,y=SQ.C.y+(f.y-SQ.C.y)/sc;return Math.hypot(x-SQ.HEAD.x,y-SQ.HEAD.y)<SQ.HEAD.r*.75};
function sdShape(){const B=SQ.BOX;ctx.beginPath();ctx.arc(SQ.HEAD.x,SQ.HEAD.y,SQ.HEAD.r,0,7);ctx.moveTo(...SQ.TRI[0]);ctx.lineTo(...SQ.TRI[2]);ctx.lineTo(...SQ.TRI[1]);ctx.closePath();
  ctx.rect(B.x,B.y,B.w,B.h);ctx.moveTo(SQ.TAIL.x+SQ.TAIL.r,SQ.TAIL.y);ctx.arc(SQ.TAIL.x,SQ.TAIL.y,SQ.TAIL.r,0,7)}
function sdOver(s,head){const al=sqAlive(),out=G.out.slice().reverse();
  if(head){hostEnd([{n:peerName(head),v:"🦑 머리 점령!"},...al.filter(p=>p!==head).map(p=>({n:peerName(p),v:"생존"})),...out.map(p=>({n:peerName(p),v:"추락"}))],`🦑 ${peerName(head)} 오징어 머리 점령!`);return}
  hostEnd([...al.map(p=>({n:peerName(p),v:"🦑 생존!"})),...out.map(p=>({n:peerName(p),v:"추락"}))],al.length===1?`🦑 ${peerName(al[0])} 최후의 1인!`:al.length?`🦑 ${al.length}명 생존`:"🦑 전멸!")}
addMode("sqduel",{name:"오징어 밀치기",icon:"🦑",desc:"밀어내기 · 머리 6초 점령 시 승리 (탑다운)",min:2,elim:true,opts:[],
  keys:["🦑 ",{k:"grab"}," 돌진 · ",{k:"shove"}," 밀치기 · Space 점프 · 머리(동그라미)에 혼자 6초면 승리"]},{key:"sd2",td:true,
  make(){return{id:"squid",w:W,h:1300,walls:[],rocks:[],noDark:1,void:"#0a0a14",floor(t){ctx.fillStyle="#0a0a14";ctx.fillRect(0,0,W,1300);
    ctx.fillStyle="rgba(255,255,255,.3)";for(let i=0;i<60;i++)ctx.fillRect((i*211)%W,(i*137)%1300,2,2);
    const sc=sdScale();ctx.save();ctx.translate(SQ.C.x,SQ.C.y);ctx.scale(sc,sc);ctx.translate(-SQ.C.x,-SQ.C.y);
    ctx.save();ctx.translate(0,18);sdShape();ctx.fillStyle="#9a7250";ctx.fill();ctx.strokeStyle=SI;ctx.lineWidth=14;ctx.stroke();ctx.restore();
    sdShape();ctx.strokeStyle=SI;ctx.lineWidth=15;ctx.stroke();ctx.fillStyle="#eccf9c";ctx.fill();sdShape();ctx.strokeStyle="#fffdf8";ctx.lineWidth=8;ctx.stroke();
    ctx.fillStyle="rgba(120,80,40,.12)";for(let i=0;i<90;i++){ctx.beginPath();ctx.arc(380+(i*53)%520,160+(i*97)%1060,2+(i%3),0,7);ctx.fill()}
    const s=G.sd2,hp=s&&s.hd?Math.min(1,(nowMs()-s.ht)/SQ.HOLD):0;ctx.strokeStyle="#ff4a7a";ctx.lineWidth=6;ctx.setLineDash([14,10]);ctx.beginPath();ctx.arc(SQ.HEAD.x,SQ.HEAD.y,SQ.HEAD.r*.75,0,7);ctx.stroke();ctx.setLineDash([]);
    if(hp>0){ctx.strokeStyle="#ffcf3d";ctx.lineWidth=12;ctx.beginPath();ctx.arc(SQ.HEAD.x,SQ.HEAD.y,SQ.HEAD.r*.75,-Math.PI/2,-Math.PI/2+hp*Math.PI*2);ctx.stroke()}
    ctx.restore()}}},
  arena(){return tdMap()},
  cfg:{spd:.72,bump:true,bk:.7,dcd:()=>1700},
  start(){G.sd2={hd:null,ht:0,end:G.st+tmo("sqduel",90)*1000}},
  host(){const s=G.sd2,now=nowMs();if(!s||now<G.st)return;const al=sqAlive();
    if(G.n0>=2?al.length<=1:al.length===0)return sdOver(s,null);if(now>=s.end)return sdOver(s,null);
    const inH=al.filter(p=>{const f=ffeet(p);return f&&sdInHead(f)});
    if(inH.length===1){if(s.hd!==inH[0]){s.hd=inH[0];s.ht=now}else if(now-s.ht>=SQ.HOLD)return sdOver(s,s.hd)}else{s.hd=null;s.ht=0}},
  round(){const ps=sqAlive().sort(),i=Math.max(0,ps.indexOf(myPeer)),S=[[640,1090],[500,720],[780,720],[500,930],[780,930],[640,480],[560,1150],[720,1150],[640,820],[470,620],[810,620],[640,1000]],q=S[i%S.length];placeMe({x:q[0]-PW/2,y:q[1]-PH+8})},
  lock(){return nowMs()<G.st+1500},
  tick(dt,now){if(!playing()||isOut(myPeer)||(me.z||0)>1)return;const f=feet(me.x,me.y);if(!sdOn(f))sqFall(f)},
  overlay(){const s=G.sd2;if(!s)return;timerText(s.end);ctx.textAlign="left";outlined(ctx,`🦑 생존 ${sqAlive().length}명`,16,36,"#f4eefc",22);
    if(s.hd){ctx.textAlign="center";outlined(ctx,`👑 ${peerName(s.hd)} 머리 점령 중 ${secs(SQ.HOLD-(nowMs()-s.ht))}`,W/2,80,"#ffcf3d",28,FONT_D,6)}
    const e=nowMs()-G.st;if(e<1500){ctx.textAlign="center";outlined(ctx,"준비...",W/2,H/2-80,"#fff",56,FONT_D,9)}if(e>33000&&e<37000){ctx.textAlign="center";outlined(ctx,"⚠ 코트 축소",W/2,120,Math.floor(e/200)%2?"#ff5a6e":"#fff",34,FONT_D,7)}
    if(isOut(myPeer))hint("👻 추락 · 관전 중","#a99cc8");else hint([{k:"grab"}," 돌진 · ",{k:"shove"}," 밀치기 · 머리 동그라미에 혼자 6초 버티면 승리"])}
});

// ================= 🦑 시리즈: rlgl → 줄다리기 → 짝짓기 → 유리다리 → 오징어 결투, the dead stay dead =================
const SQ_LIST=["rlgl","sqtug","sqmingle","sqglass","sqduel"],SQ_NEED={sqtug:2,sqduel:2,sqmingle:2};
MODES.sqs={name:"오징어게임",icon:"🦑",desc:"5개 게임 연속 · 탈락 시 끝",min:1,opts:[]};
MODE_ORDER.push("sqs");MODE_KEYS.sqs=["🦑 5개 게임 연속! 탈락자는 끝까지 구경 · 최후의 생존자가 상금 독식"];
const sqWon=n=>{const v=456/Math.max(1,n);return v>=10?`${Math.round(v)}억`:`${v.toFixed(1)}억`};
function sqStartGame(m){const q=G.sq;q.cur=m;G.sel=m;_sqInner();G.sel="sqs";const dead=q.dead.filter(p=>allPeers().includes(p));G.out=dead.slice();G.ot={};for(const p of dead)G.ot[p]=0;G.n0=allPeers().length-dead.length;pushPresence(true)}
function sqNext(){const q=G.sq,al=allPeers().filter(p=>!q.dead.includes(p));
  while(q.i<SQ_LIST.length&&al.length<(SQ_NEED[SQ_LIST[q.i]]||1))q.i++;
  if((al.length<=1&&q.i>0)||q.i>=SQ_LIST.length){q.fin=1;G.res=null;const dead=q.dead.filter(p=>allPeers().includes(p)).reverse();
    hostEnd([...al.map(p=>({n:peerName(p),v:`🏆 생존 · 상금 ${sqWon(al.length)}`})),...dead.map(p=>({n:peerName(p),v:`탈락 · ${q.dg[p]||""}`}))],al.length===1?`🦑 최종 우승: ${peerName(al[0])}! 456억 독식`:al.length?`🦑 ${al.length}명 생존! 상금 나눠먹기`:"🦑 전원 탈락...");return}
  const m=SQ_LIST[q.i++];sqStartGame(m)}
const _sqInner=hostStart;
hostStart=function(){if(!isHost||G.ph!=="free")return;if(G.sel!=="sqs"){G.sq=null;return _sqInner()}
  G.sq={on:1,i:0,dead:[],dg:{},fin:0,cur:""};sqNext()};
const _sqEnd=hostEnd;
hostEnd=function(res,title){const q=G.sq;
  if(q&&q.on&&!q.fin&&G.ph==="play"){let out=G.out.filter(p=>!q.dead.includes(p));const al=allPeers().filter(p=>!G.out.includes(p));
    if(!al.length&&out.length){const last=out[out.length-1];out=out.slice(0,-1);title=`${title} · ${peerName(last)} 구사일생!`}
    for(const p of out){q.dead.push(p);q.dg[p]=(MODES[G.m]||{}).name||G.m}}
  _sqEnd(res,title)};
const _sqLobby=hostToLobby;
hostToLobby=function(){const q=G.sq;if(!isHost||!q||!q.on)return _sqLobby();if(G.ph==="play"||q.fin){G.sq=null;return _sqLobby()}
  _sqLobby();sqNext()};
const _sqHud=drawHud;
drawHud=function(t){_sqHud(t);const q=G.sq;if(!q||!q.on||G.ph==="free")return;const al=allPeers().filter(p=>!q.dead.includes(p)).length;
  ctx.textAlign="right";outlined(ctx,q.fin?"🦑 오징어게임 최종":`🦑 ${q.i}/${SQ_LIST.length} · 생존 ${al}/${allPeers().length} · 상금 ${sqWon(al)}`,W-16-HUDR,36,"#ff4a7a",20,FONT_D,5)};

// ---------- menu ----------
(function(){MODE_GROUPS.splice(1,0,["🦑 오징어게임 (탑다운)",["sqs","rlgl","sqtug","sqmingle","sqglass","sqduel"]]);
  const g=MODE_GROUPS.find(x=>x[0].includes("탑다운")&&!x[0].includes("오징어"));if(g)g[1]=g[1].filter(m=>m!=="rlgl");
  PARTY_MODES.push("sqtug","sqglass","sqduel");
  if(typeof TRACKS!=="undefined"){TRACKS.sqtug=TRACKS.tag;TRACKS.sqmingle=TRACKS.crown||TRACKS.tag;TRACKS.sqglass=TRACKS.race2||TRACKS.race;TRACKS.sqduel=TRACKS.sumo||TRACKS.tag}})();

// ================= bots =================
TB.sqtug=b=>{const s=G.tw,br=b.br;if(!s||s.fin||twTeam(myPeer)<0)return;const k=me._sk;if(!k)return;
  if(br.k!==k){br.k=k;const sd=[95,60,34][lvl()],aim=k.zs+k.gw*(lvl()===2?.5:.35);br.at=k.t0+k.dur*aim/(Math.PI*2)+(Math.random()+Math.random()-1)*sd*1.5}
  if(nowMs()>=br.at&&nowMs()>=k.t0){br.at=Infinity;twPull()}};
TB.sqglass=b=>{const s=G.sg,br=b.br,now=nowMs();if(!s||s.fin.includes(myPeer))return;const f=feet(me.x,me.y),g=sgGeo(s.N),u=sgSurf(f,s);
  if((me.z||0)>1){if(br.tgt)tdSteer(b,br.tgt.x,br.tgt.y,{near:0});return}
  if(!u)return;const row=u.k==="start"?-1:u.k==="fin"?s.N:u.i;
  if(row>=s.N){tdSteer(b,640,g.fin-120,{near:20});return}
  const nr=row+1;if(nr>=s.N){br.tgt={x:640,y:g.fin-80}}
  else if(!br.tgt||br.tr!==nr){br.tr=nr;const ids=[nr*2,nr*2+1],ok=ids.filter(i=>s.ok.includes(i)),br2=ids.filter(i=>s.b.includes(i));
    let side;if(ok.length)side=ok[0]&1;else if(br2.length)side=1-(br2[0]&1);
    else{const late=(now-G.st)/(s.end-G.st),others=sqAlive().filter(p=>p!==myPeer&&!s.fin.includes(p)),ahead=others.some(p=>{const q=ffeet(p);return q&&q.y<f.y-40});
      br.brave=br.brave??(Math.random()<.25);if(ahead&&!br.brave&&late<.6){br.tgt=null;br.tr=-9;const c=u.k==="tile"?sgTile(g,u.i,u.side):{x:600,y:g.startTop+40,w:80,h:40};tdSteer(b,c.x+c.w/2,c.y+c.h/2,{near:10});return}
      if(!br.brave&&late<.35&&Math.random()<.97){br.tr=-9;br.tgt=null;return}side=Math.random()<.5?0:1}
    const r=sgTile(g,nr,side);br.tgt={x:r.x+r.w/2,y:r.y+r.h/2}}
  if(!br.tgt)return;
  if(nr<s.N&&sqAlive().some(p=>{if(p===myPeer)return false;const q=ffeet(p);return q&&Math.abs(q.x-br.tgt.x)<SG.TW/2+10&&Math.abs(q.y-br.tgt.y)<SG.TH/2+10})){tdJoy={x:0,y:0};return}
  // walk to the edge of where I stand that is closest to the target, then hop straight at it
  const cur=u.k==="start"?{x:340,y:g.startTop,w:600,h:240}:u.k==="tile"?sgTile(g,u.i,u.side):null;
  if(!cur){tdSteer(b,br.tgt.x,br.tgt.y,{near:0});return}
  const st={x:clamp(br.tgt.x,cur.x+16,cur.x+cur.w-16),y:clamp(br.tgt.y,cur.y+16,cur.y+cur.h-16)},dd=dist(st,f);
  if(dd>14&&(u.k!=="start"||dist(f,br.tgt)>150)){tdSteer(b,st.x,st.y,{near:0});return}
  const dx=br.tgt.x-f.x,dy=br.tgt.y-f.y,l=Math.hypot(dx,dy)||1;tdJoy={x:dx/l,y:dy/l};if(Math.hypot(me.vx,me.vy)>120)jumpQueued=true};
TB.sqmingle=b=>{const s=G.sm,br=b.br,M=tdMap(),f=feet(me.x,me.y);if(!s)return;
  if(s.ph==="spin"){br.room=null;if(Math.hypot(f.x-SM.CX,f.y-M.cy)>SM.R-60||Math.random()<lastDt*.4)br.wp={x:SM.CX+(Math.random()-.5)*300,y:M.cy+(Math.random()-.5)*300};if(br.wp)tdSteer(b,br.wp.x,br.wp.y,{near:20});return}
  if(s.ph!=="find")return;const occ=smOccupants(),mine=smRoomOf(f);
  if(mine>=0&&s.open.includes(mine)){const n=(occ[mine]||[]).length;const r=smRoom(mine);
    if(n<=s.N){tdSteer(b,r.x+r.w/2,r.top?r.y+r.h*.35:r.y+r.h*.65,{near:20});return}
    // too many: shove the one closest to the door
    const door={x:r.dx,y:r.top?SM.RD:1240-SM.RD},o=occ[mine].filter(p=>p!==myPeer).map(p=>({p,g:ffeet(p)})).filter(x=>x.g).sort((a,c)=>dist(a.g,door)-dist(c.g,door))[0];
    if(o&&lvl()>0){tdSteer(b,o.g.x,o.g.y,{near:0});if(dist(o.g,f)<70){me.dir={x:(door.x-f.x)/(dist(door,f)||1),y:(door.y-f.y)/(dist(door,f)||1)};shoveQueued=true}}else if(dist(door,f)<200||Math.random()<lastDt*.5)br.room=null;return}
  const cl={};for(const [id,o] of BOTS)if(id!==myPeer&&o.br&&o.br.room!=null&&o.br.rd===s.pe){const g=ffeet(id);if(g&&smRoomOf(g)!==o.br.room)cl[o.br.room]=(cl[o.br.room]||0)+1}
  if(br.rd!==s.pe||br.room===null||br.room===undefined||!s.open.includes(br.room)||(occ[br.room]||[]).length+(cl[br.room]||0)>=s.N+(lvl()===0?1:0)||Math.random()<lastDt*.15){br.rd=s.pe;
    let best=null,bs=1e9;for(const k of s.open){const n=(occ[k]||[]).length+(cl[k]||0);if(n>=s.N)continue;const r=smRoom(k),d=Math.hypot(r.dx-f.x,(r.top?SM.RD:1240-SM.RD)-f.y);const sc=d-(s.N-n===1?150:0)+Math.random()*120*(2-lvl());if(sc<bs){bs=sc;best=k}}br.room=best}
  if(br.room!==null&&br.room!==undefined){const r=smRoom(br.room);tdSteer(b,r.x+r.w/2,r.top?r.y+r.h*.4:r.y+r.h*.6,{near:10})}};
TB.sqduel=b=>{const s=G.sd2,br=b.br,f=feet(me.x,me.y);if(!s)return;const sc=sdScale();
  const safe=(x,y)=>sdOn({x,y},sc)&&sdOn({x:x+28,y},sc)&&sdOn({x:x-28,y},sc)&&sdOn({x,y:y+28},sc)&&sdOn({x,y:y-28},sc);
  if(!safe(f.x,f.y)){tdSteer(b,SQ.C.x,SQ.C.y+60,{near:10});return}
  const head={x:SQ.C.x+(SQ.HEAD.x-SQ.C.x)*sc,y:SQ.C.y+(SQ.HEAD.y-SQ.C.y)*sc};
  const foes=sqAlive().filter(p=>p!==myPeer).map(p=>({p,g:ffeet(p)})).filter(x=>x.g);
  if(s.hd&&s.hd!==myPeer||(!s.hd&&Math.random()<lastDt*.2&&!foes.some(x=>dist(x.g,head)<120))){br.goHead=s.hd!==myPeer}
  let tgt=foes.sort((a,c)=>dist(a.g,f)-dist(c.g,f))[0];if(s.hd&&s.hd!==myPeer)tgt=foes.find(x=>x.p===s.hd)||tgt;
  if(s.hd===myPeer||(br.goHead&&!s.hd)){if(tgt&&dist(tgt.g,f)<110){me.dir={x:(tgt.g.x-f.x)/(dist(tgt.g,f)||1),y:(tgt.g.y-f.y)/(dist(tgt.g,f)||1)};if(Math.random()<lastDt*3)shoveQueued=true}tdSteer(b,head.x,head.y,{near:20});return}
  if(!tgt)return;const d=dist(tgt.g,f),dx=(tgt.g.x-f.x)/(d||1),dy=(tgt.g.y-f.y)/(d||1);
  // approach from the side facing the centre so the hit sends them outward
  const cx=SQ.C.x,cy=SQ.C.y+40,ox=tgt.g.x-cx,oy=tgt.g.y-cy,ol=Math.hypot(ox,oy)||1;tdSteer(b,tgt.g.x-ox/ol*60,tgt.g.y-oy/ol*60,{near:0});
  if(d<150){me.dir={x:dx,y:dy};const end={x:f.x+dx*200,y:f.y+dy*200};if(d<80&&Math.random()<lastDt*(2+lvl()*2))shoveQueued=true;else if(sdOn(end,sc)&&Math.random()<lastDt*(1+lvl()))grabQueued=true}
  const o=others.get(tgt.p);if(o&&lvl()>0){const v=(+o.p.vx||0)*(-dx)+(+o.p.vy||0)*(-dy);if(v>500&&d<140&&Math.random()<lastDt*5)jumpQueued=true}};
