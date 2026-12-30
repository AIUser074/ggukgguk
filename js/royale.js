"use strict";
// ---------- 🏆 배틀로얄: 탑다운(생성기 맵, 줄어드는 원) + 플랫포머(양옆에서 좁혀오는 폭풍) — HP 3, 아이템 줍고 마지막 1명 ----------
XKEYS.push("br","bp2");XTOPICS.push("bri","brm","brs","brh","brb","brz","brd");
const BRC={HP:5,IV:600};
const BR_ICON={fist:"👊",sword:"🗡️",ham:"🔨",sling:"🏹",shot:"💦",boom:"🪃",bomb:"💣",gun:"🔫",heart:"❤️",shield:"🛡️",shoe:"👟",wing:"🪽"};
const BR_NAME={fist:"주먹",sword:"검",ham:"망치",sling:"활",shot:"물샷건",boom:"부메랑",bomb:"물폭탄",gun:"물총",heart:"하트",shield:"방패",shoe:"신발",wing:"날개"};
// one line that says how each weapon plays (HUD + pickup popup)
const BR_TIP={fist:"코앞 한 명",sword:"앞쪽 부채꼴 전부 베기",ham:"느리지만 멀리 날려버림",sling:"멀리 한 발",shot:"가까이서 3발 퍼짐",boom:"던지면 돌아옴 · 오가며 맞힘",bomb:"던져서 범위 폭발",gun:"빠른 연사"};
const BR_AMMO={sword:6,ham:4,sling:6,shot:4,boom:3,bomb:2};
const brS=()=>G.br||G.bp2;
const brInv=p=>{const s=brS();return(s&&s.inv[p])||{w:"fist",a:0,sh:0,sp:0}};
const brHp=p=>{const s=brS();return s?(s.hp[p]??BRC.HP):BRC.HP};
function brDmg(s,p,n,by,now){if(G.out.includes(p)||now<(s.iv[p]||0)||now<(s.gr||0))return;const inv=s.inv[p];
  if(inv&&inv.sh){inv.sh=0;s.iv[p]=now+BRC.IV;s.ev={k:"blk",t:p,at:now};return}
  s.hp[p]=(s.hp[p]??BRC.HP)-n;s.iv[p]=now+BRC.IV;s.ev={k:"hit",t:p,at:now};
  if(s.hp[p]<=0){s.hp[p]=0;G.out.push(p);G.ot[p]=now-G.st;G.ex={p,at:now,k:"hit"};if(by&&by!==p)s.kl[by]=(s.kl[by]|0)+1;
    s.kf=(s.kf||[]).concat([{a:by&&by!==p?by:"",b:p,w:by&&s.inv[by]?s.inv[by].w:"",at:now}]).slice(-4);
    if(s===G.br){const f=ffeet(p);if(f){const iv=s.inv[p];if(iv&&iv.w!=="fist"&&iv.a>0)s.it.push({i:s.nid++,k:iv.w,x:f.x-22,y:f.y});if(iv&&iv.sh)s.it.push({i:s.nid++,k:"shield",x:f.x,y:f.y+20});s.it.push({i:s.nid++,k:"heart",x:f.x+22,y:f.y})} // loot pinata
      if(by&&by!==p&&!G.out.includes(by))s.hp[by]=Math.min(BRC.HP,(s.hp[by]??BRC.HP)+1)}}} // a kill heals the killer
function brOver(s,icon){const al=sqAlive(),out=G.out.slice().reverse();
  hostEnd([...al.sort((a,b)=>brHp(b)-brHp(a)).map(p=>({n:peerName(p),v:`🏆 생존 · ${s.kl[p]|0}킬`})),...out.map((p,i)=>({n:peerName(p),v:`${al.length+i+1}등 · ${s.kl[p]|0}킬`}))],al.length===1?`${icon} ${peerName(al[0])} 최후의 1인!`:`${icon} ${al.length}명 생존`)}
function brPickup(s,from,id){const k=s.it.findIndex(x=>x.i===id);if(k<0)return;const it=s.it[k],q=ffeet(from)||posOf(from);
  const inv=s.inv[from]||(s.inv[from]={w:"fist",a:0,sh:0,sp:0});
  if(it.k==="heart"){if((s.hp[from]??BRC.HP)>=BRC.HP)return;s.hp[from]=(s.hp[from]??BRC.HP)+1}
  else if(it.k==="shield"){if(inv.sh)return;inv.sh=1}else if(it.k==="shoe"){if(inv.sp>=2)return;inv.sp++}else if(it.k==="wing"){inv.wg=(inv.wg|0)+1}
  else{inv.w=it.k;inv.a=it.k==="gun"?(G.br?12:5):BR_AMMO[it.k]||0}
  s.it.splice(k,1);s.ev={k:"pick",t:from,w:it.k,at:nowMs()}}
// shared HUD: hearts + what you hold
function brHud(){const inv=brInv(myPeer),hp=brHp(myPeer),y=H-96,x0=isTouch()?16:W-206;ctx.textAlign="left"; // bottom right (the chat log owns the bottom left); touch screens keep it left, clear of the buttons
  for(let i=0;i<BRC.HP;i++){ctx.font=`30px ${FONT_D}`;ctx.globalAlpha=i<hp?1:.25;ctx.fillText("❤️",x0+2+i*36,y+30);ctx.globalAlpha=1}
  ctx.fillStyle="rgba(18,13,34,.85)";roundRect(ctx,x0,y+40,190,40,12);ctx.fill();ctx.font=`26px ${FONT_D}`;ctx.fillText(BR_ICON[inv.w],x0+10,y+70);
  outlined(ctx,`${BR_NAME[inv.w]}${inv.w!=="fist"?` ×${inv.a}`:""}${inv.sh?" 🛡️":""}${inv.sp?" 👟".repeat(inv.sp):""}`,x0+48,y+68,"#fff",17,FONT_B,3);
  if(G.br&&BR_TIP[inv.w])outlined(ctx,BR_TIP[inv.w],x0+4,y+98,"#ffcf3d",14,FONT_B,3)}
function brAbove(c){const s=brS();if(!s||c.ghost)return;const hp=brHp(c.peer),x=c.gx+PW/2,y=c.gy-c.z-30;for(let i=0;i<BRC.HP;i++){ctx.fillStyle="#000";ctx.fillRect(x-25+i*17,y-1,15,8);ctx.fillStyle=i<hp?"#ff4a6a":"#3a3048";ctx.fillRect(x-24+i*17,y,13,6)}
  const inv=s.inv[c.peer];if(inv&&inv.sh){ctx.strokeStyle="rgba(110,200,255,.7)";ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,c.gy-c.z+PH/2,30,0,7);ctx.stroke()}
  if(nowMs()<(s.iv[c.peer]||0)&&Math.floor(nowMs()/60)%2){ctx.fillStyle="rgba(255,255,255,.4)";ctx.beginPath();ctx.arc(x,c.gy-c.z+PH/2,24,0,7);ctx.fill()}}
function brEvents(s){if(!s.ev||s.ev.at===me._brev)return;me._brev=s.ev.at;const e=s.ev,q=posOf(e.t);
  if(e.k==="hit"){if(q){hitMark(e.t,e.t===myPeer&&!BOT);popup(q.x+PW/2,q.y-30,e.t===myPeer?"아야!":"퍽!","#ff5a6e")}sfx2("stomp",.4)}
  else if(e.k==="blk"){if(q)popup(q.x+PW/2,q.y-30,"막았다!","#6ec8ff");sfx2("land",.5)}
  else if(e.k==="pick"&&e.t===myPeer){popup(me.x+PW/2,me.y-30,`${BR_ICON[e.w]} ${BR_NAME[e.w]}!${BR_TIP[e.w]&&G.br?" "+BR_TIP[e.w]:""}`,"#ffcf3d");sfx2("coin",.5);if(e.w==="wing")me.feather=(me.feather|0)+3}
  else if(e.k==="boom"){boom(e.x,e.y);sfx2("boom",.6)}
  else if(e.k==="drp"){sfx2("power",.6);toast("📦 보급 상자 투하 · 노란 표시")}
  else if(e.k==="f2")sfx2("power",.9)}

// ================= 🏆 배틀로얄 (탑다운) =================
const BRT={SW:{r:74,cd:650,k:620,arc:1.1},SG:{v:720,cd:800,life:340,n:3,spr:.26},BO:{v:640,cd:950,life:1200},T:130000,Z0:15000,Z1:85000,ZMIN:170,GUN:{v:820,cd:240,life:650},DROP:{first:28000,every:26000,fall:6000},FIST:{r:46,cd:900,k:420},HAM:{r:66,cd:700,k:950},SL:{v:680,cd:600,life:1100},BOMB:{d:230,fuse:650,r:100}};
function brtZone(){const s=G.br;if(!s)return null;const t=nowMs()-G.st,u=clamp((t-BRT.Z0)/(BRT.Z1-BRT.Z0),0,1);return{x:s.zc.x,y:s.zc.y,r:s.z0+(BRT.ZMIN-s.z0)*u}}
function brtRay(M,x,y,vx,vy,maxT){const st=.01;let t=0;for(;t<maxT;t+=st){const px=x+vx*t,py=y+vy*t;if(px<0||py<0||px>M.w||py>M.h)break;let hit=false;for(const w of M.walls)if(!w.low&&px>w.x&&px<w.x+w.w&&py>w.y&&py<w.y+w.h){hit=true;break}if(hit)break}return t}
// projectile position: straight, except the boomerang which flies out and comes back along the same line
function brShPos(sh,u){if(sh.k==="boom"){const h=sh.half/1000,uu=u<=h?u:Math.max(0,2*h-u);return{x:sh.x+sh.vx*uu,y:sh.y+sh.vy*uu}}return{x:sh.x+sh.vx*u,y:sh.y+sh.vy*u}}
function brSwing(s,p,a,w,now){s.sw=(s.sw||[]).filter(x=>now-x.t<500).concat([{p,a:Math.round(a*100)/100,w,t:now}]).slice(-10)}
const brMelee=w=>w==="ham"?BRT.HAM:w==="sword"?BRT.SW:BRT.FIST;
addMode("brt",{name:"배틀로얄",icon:"🏆",desc:"아이템 배틀로얄 · 최후의 1인 승리 (탑다운)",min:2,elim:true,opts:[],
  keys:["🏆 무기 위로 걸어가면 줍기 · ",{k:"grab"}," 공격 · ",{k:"shove"}," 밀치기 · 보라 폭풍 = 피해"]},{key:"br",td:true,
  cfg:{spd:.72},
  make(R){const M=genMap(R,GEN_THEMES[Math.floor(R()*GEN_THEMES.length)]);M.noDark=1;M.spots=[];return M},
  arena(){return tdMap()},
  start(){const M=tdMap(),R=rng((G.sd|0)*41+9),it=[];let id=1;const K=["sword","sword","ham","sling","sling","shot","boom","bomb","heart","heart","shield","shoe"];
    for(const r of M.rooms){const n=1+(R()<.6?1:0);for(let k=0;k<n;k++)for(let tr=0;tr<15;tr++){const x=(r.x+.8+R()*(r.w-1.6))*MG_T,y=(r.y+.9+R()*(r.h-1.8))*MG_T;if(!tdFree(M,x,y,26))continue;it.push({i:id++,k:K[Math.floor(R()*K.length)],x,y});break}}
    const rm=M.rooms[Math.floor(R()*M.rooms.length)],zc={x:(rm.x+rm.w/2)*MG_T,y:(rm.y+rm.h/2)*MG_T},z0=Math.hypot(Math.max(zc.x,M.w-zc.x),Math.max(zc.y,M.h-zc.y))+60;
    const hp={};for(const p of sqAlive())hp[p]=BRC.HP;G.br={hp,inv:{},iv:{},kl:{},it,nid:id,sh:[],bm:[],zc,z0,ev:null,cd:{},end:G.st+BRT.T,sp:G.st+25000,gr:G.st+15000,ds:G.st+BRT.DROP.first,dr:null,kf:[],f2:0}},
  host(){const s=G.br,now=nowMs();if(!s||now<G.st)return;const M=tdMap(),al=sqAlive();
    if((G.n0>=2?al.length<=1:al.length===0)||now>=s.end)return brOver(s,"🏆");
    s.sh=s.sh.filter(x=>now<x.t+x.life);
    // 📦 supply drop: announced, falls for 6 s inside the circle, lands with a water gun + a shield — everyone runs there
    if(!s.dr&&now>=s.ds){s.ds=now+BRT.DROP.every;const z=brtZone();for(let tr=0;tr<40;tr++){const a=Math.random()*Math.PI*2,r=Math.random()*z.r*.55,x=z.x+Math.cos(a)*r,y=z.y+Math.sin(a)*r;if(!tdFree(M,x,y,30))continue;s.dr={x:Math.round(x),y:Math.round(y),land:now+BRT.DROP.fall};s.ev={k:"drp",at:now};break}}
    if(s.dr&&now>=s.dr.land){const d=s.dr;s.dr=null;s.it.push({i:s.nid++,k:"gun",x:d.x-20,y:d.y},{i:s.nid++,k:Math.random()<.5?"shield":"heart",x:d.x+22,y:d.y});s.ev={k:"boom",x:d.x,y:d.y,at:now}}
    if(al.length===2&&G.n0>2&&!s.f2){s.f2=now;s.ev={k:"f2",at:now}}
    for(const b of s.bm.slice())if(now>=b.t+BRT.BOMB.fuse){s.bm.splice(s.bm.indexOf(b),1);for(const p of al){const f=ffeet(p);if(f&&dist(f,b)<BRT.BOMB.r)brDmg(s,p,2,b.o,now)}s.ev={k:"boom",x:b.x,y:b.y,at:now}}
    if(now>=s.sp&&s.it.length<10){s.sp=now+9000;const z=brtZone();for(let k=0;k<3;k++)for(let tr=0;tr<20;tr++){const a=Math.random()*Math.PI*2,r=Math.random()*z.r*.8,x=z.x+Math.cos(a)*r,y=z.y+Math.sin(a)*r;if(!tdFree(M,x,y,26))continue;
      s.it.push({i:s.nid++,k:["sword","ham","sling","shot","boom","bomb","heart","shield"][Math.floor(Math.random()*8)],x,y});break}}},
  on(topic,from,d){const s=G.br,now=nowMs();if(!s||now<G.st||G.out.includes(from))return;const a=ffeet(from);if(!a)return;const inv=s.inv[from]||(s.inv[from]={w:"fist",a:0,sh:0,sp:0});
    if(topic==="bri"){const it=s.it.find(x=>x.i===(d.i|0));if(it&&dist(it,a)<70)brPickup(s,from,it.i)}
    if(topic==="brm"){if(now<(s.cd[from]||0))return;const W2=brMelee(inv.w),ts=(Array.isArray(d.ts)?d.ts:d.t?[d.t]:[]).slice(0,inv.w==="sword"?4:1).map(String);
      s.cd[from]=now+W2.cd-80;for(const t of ts){const b=ffeet(t);if(!b||G.out.includes(t)||t===from||dist(a,b)>W2.r+40)continue;brDmg(s,t,1,from,now)}
      brSwing(s,from,+d.a||0,inv.w,now);if((inv.w==="ham"||inv.w==="sword")&&--inv.a<=0){inv.w="fist";inv.a=0}}
    if(topic==="brs"){const w=inv.w;if(!["sling","gun","shot","boom"].includes(w)||inv.a<=0||now<(s.cd[from]||0))return;
      const Wp=w==="gun"?BRT.GUN:w==="shot"?BRT.SG:w==="boom"?BRT.BO:BRT.SL,g0=+d.a||0,x=a.x,y=a.y-14,M=tdMap();s.cd[from]=now+Wp.cd-60;inv.a--;if(!inv.a)inv.w="fist";
      const shoot=g=>{const vx=Math.cos(g)*Wp.v,vy=Math.sin(g)*Wp.v;
        if(w==="boom"){const half=Math.min(Wp.life/2,brtRay(M,x,y,vx,vy,Wp.life/2000)*1000);s.sh.push({i:s.nid++,o:from,x,y,vx,vy,t:now,k:w,half,life:half*2})}
        else s.sh.push({i:s.nid++,o:from,x,y,vx,vy,t:now,k:w,g:w==="gun"?1:0,life:Math.min(Wp.life,brtRay(M,x,y,vx,vy,Wp.life/1000)*1000)})};
      if(w==="shot")for(let k=0;k<Wp.n;k++)shoot(g0+(k-(Wp.n-1)/2)*Wp.spr);else shoot(g0+(w==="gun"?(Math.random()-.5)*.12:0));brSwing(s,from,g0,w,now)}
    if(topic==="brb"){if(inv.w!=="bomb"||inv.a<=0)return;inv.a--;if(!inv.a)inv.w="fist";s.bm.push({i:s.nid++,o:from,x:+d.x||a.x,y:+d.y||a.y,sx:a.x,sy:a.y,t:now});brSwing(s,from,Math.atan2((+d.y||a.y)-a.y,(+d.x||a.x)-a.x),"bomb",now)}
    if(topic==="brh"){const k=s.sh.findIndex(x=>x.i===(d.i|0));if(k<0)return;const sh=s.sh[k];if(sh.o===from)return;s.sh.splice(k,1);brDmg(s,from,1,sh.o,now)}
    if(topic==="brz"){const z=brtZone();if(z&&dist(a,z)>z.r)brDmg(s,from,1,null,now-BRC.IV)}},
  round(){const M=tdMap();placeMe(tdSpawn(M));me._brz=0},
  speed(){return 1+.18*brInv(myPeer).sp},
  act(now){const s=G.br;if(!s||!playing()||isOut(myPeer))return true;const inv=brInv(myPeer),f=feet(me.x,me.y),d=me.dir||{x:me.f||1,y:0},M=tdMap();
    if(now<(me._brcd||0))return true;
    if(["sling","gun","shot","boom"].includes(inv.w)){me._brcd=now+(inv.w==="gun"?BRT.GUN:inv.w==="shot"?BRT.SG:inv.w==="boom"?BRT.BO:BRT.SL).cd;toHost("brs",{a:Math.atan2(d.y,d.x)});me.shoveT=now;sfx2("throw",inv.w==="gun"?.3:inv.w==="shot"?.7:.5);return true}
    if(inv.w==="bomb"){me._brcd=now+600;const T=brtRay(M,f.x,f.y-14,d.x*BRT.BOMB.d,d.y*BRT.BOMB.d,1),L=Math.min(1,T)*BRT.BOMB.d-10;toHost("brb",{x:Math.round(f.x+d.x*L),y:Math.round(f.y+d.y*L)});me.shoveT=now;sfx2("throw",.6);return true}
    const W2=brMelee(inv.w),ang=Math.atan2(d.y,d.x);me._brcd=now+W2.cd;me.shoveT=now;let hits=[];
    if(inv.w==="sword"){ // a wide slash: everyone in front within reach
      for(const p of sqAlive()){if(p===myPeer)continue;const g=ffeet(p);if(!g)continue;const dd=dist(g,f);if(dd>W2.r+14)continue;let da=Math.abs(Math.atan2(g.y-f.y,g.x-f.x)-ang);if(da>Math.PI)da=2*Math.PI-da;if(da<=W2.arc||dd<26)hits.push({p,g})}}
    else{const aim={x:f.x+d.x*W2.r*.6,y:f.y+d.y*W2.r*.6};let best=null,bd=W2.r;for(const p of sqAlive()){if(p===myPeer)continue;const g=ffeet(p);if(!g)continue;const dd=dist(aim,g);if(dd<bd){bd=dd;best={p,g}}}if(best)hits=[best]}
    shoveAim(inv.w==="sword"?W2.r+14:W2.r*1.6,hits[0]?hits[0].g.x-f.x:d.x,hits[0]?hits[0].g.y-f.y:d.y,!!hits[0]);toHost("brm",{ts:hits.map(h=>h.p),a:Math.round(ang*100)/100});
    for(const h of hits){send("shove",{t:h.p,vx:Math.round(d.x*W2.k),vy:Math.round(d.y*W2.k)});hitFx("shove",h.p);impact(h.g.x,h.g.y-30)}
    sfx2(hits.length?(inv.w==="ham"?"stomp":"shove"):"throw",hits.length?.7:.3);return true},
  btn(){const w=brInv(myPeer).w;return BR_ICON[w]+" 공격"},
  tick(dt,now){const s=G.br;if(!s)return;brEvents(s);if(!playing()||isOut(myPeer))return;const f=feet(me.x,me.y),t=nowMs();
    for(const it of s.it)if(dist(it,f)<34&&now-(me._brp||0)>300){me._brp=now;toHost("bri",{i:it.i});break}
    for(const sh of s.sh){if(sh.o===myPeer||t-sh.t<30)continue;const u=(t-sh.t)/1000;if(u*1000>sh.life)continue;const q=brShPos(sh,u);if(Math.hypot(q.x-f.x,q.y-(f.y-14))<(sh.k==="boom"?28:22)&&me._brh!==sh.i){me._brh=sh.i;toHost("brh",{i:sh.i});break}}
    const z=brtZone();if(z&&dist(f,z)>z.r&&now>(me._brz||0)){me._brz=now+2500;toHost("brz",{})}},
  deco(t){const s=G.br;if(!s)return;const now=nowMs();
    for(const it of s.it){const b=Math.sin(t*4+it.i)*3;ctx.fillStyle="rgba(0,0,0,.3)";ctx.beginPath();ctx.ellipse(it.x,it.y+4,18,6,0,0,7);ctx.fill();ctx.fillStyle="rgba(255,230,140,.35)";ctx.beginPath();ctx.arc(it.x,it.y-16+b,22,0,7);ctx.fill();
      ctx.textAlign="center";ctx.font=`28px ${FONT_D}`;ctx.fillText(BR_ICON[it.k],it.x,it.y-6+b);
      // close enough to grab: say what it is
      if(!isOut(myPeer)){const f=feet(me.x,me.y);if(dist(it,f)<150)outlined(ctx,BR_NAME[it.k]+(BR_TIP[it.k]?" · "+BR_TIP[it.k]:""),it.x,it.y-44+b,"#fff",13,FONT_B,3)}}
    for(const sh of s.sh){const u=(now-sh.t)/1000;if(u*1000>sh.life)continue;brDrawShot(sh,u,t)}
    brDrawSwings(s,now);brAimGuide(s,t);
    // the falling crate: a shadow that grows on the landing spot, the crate under its parachute coming down
    if(s.dr){const u=clamp(1-(s.dr.land-now)/BRT.DROP.fall,0,1),x=s.dr.x,y=s.dr.y;ctx.fillStyle=`rgba(255,207,61,${.15+.25*u})`;ctx.beginPath();ctx.ellipse(x,y,30+40*(1-u),12+14*(1-u),0,0,7);ctx.fill();
      ctx.strokeStyle="rgba(255,207,61,.8)";ctx.lineWidth=3;ctx.setLineDash([8,6]);ctx.beginPath();ctx.arc(x,y,46,0,7);ctx.stroke();ctx.setLineDash([]);
      const cy=y-30-(1-u)*520;ctx.textAlign="center";ctx.font=`40px ${FONT_D}`;ctx.fillText("🪂",x,cy-34);ctx.font=`34px ${FONT_D}`;ctx.fillText("📦",x,cy)}
    for(const b of s.bm){const u=clamp((now-b.t)/BRT.BOMB.fuse,0,1),x=b.sx+(b.x-b.sx)*u,y=b.sy+(b.y-b.sy)*u-Math.sin(u*Math.PI)*90;
      ctx.strokeStyle=`rgba(255,90,110,${.3+u*.5})`;ctx.lineWidth=3;ctx.beginPath();ctx.arc(b.x,b.y,BRT.BOMB.r*u,0,7);ctx.stroke();ctx.fillStyle="#000";ctx.beginPath();ctx.arc(x,y-14,13,0,7);ctx.fill();ctx.fillStyle="#3a9ae8";ctx.beginPath();ctx.arc(x,y-14,10,0,7);ctx.fill()}},
  above(c){brAbove(c);brHand(c)},
  post(){const z=brtZone();if(!z||G.ph!=="play")return;const x=z.x-camX,y=z.y-camY;ctx.save();ctx.beginPath();ctx.rect(0,0,W,H);ctx.arc(x,y,z.r,0,Math.PI*2,true);ctx.fillStyle="rgba(120,40,200,.32)";ctx.fill("evenodd");
    ctx.strokeStyle="rgba(200,120,255,.9)";ctx.lineWidth=5;ctx.beginPath();ctx.arc(x,y,z.r,0,7);ctx.stroke();ctx.restore()},
  overlay(){const s=G.br;if(!s)return;timerText(s.end);brtFeed(s);ctx.textAlign="left";outlined(ctx,`🏆 생존 ${sqAlive().length}명`,16,36,"#f4eefc",22);if(nowMs()<s.gr){ctx.textAlign="center";outlined(ctx,`🛡 파밍 시간 ${secs(s.gr-nowMs())} · 아직 안 아파!`,W/2,80,"#5ef0c0",28,FONT_D,6)}if(!isOut(myPeer))brHud();
    const e=nowMs()-G.st;if(e>BRT.Z0-3000&&e<BRT.Z0+2000){ctx.textAlign="center";outlined(ctx,"⚠ 폭풍 축소",W/2,110,Math.floor(e/200)%2?"#c87aff":"#fff",34,FONT_D,7)}
    const z=brtZone(),f=feet(me.x,me.y);if(isOut(myPeer))hint("💀 탈락! 구경 중","#a99cc8");else if(z&&dist(f,z)>z.r){hint("⚡ 폭풍 속 · 원 안으로","#c87aff");
      const a=Math.atan2(z.y-f.y,z.x-f.x),px=W/2+Math.cos(a)*120,py=H/2+Math.sin(a)*120;ctx.save();ctx.translate(px,py);ctx.rotate(a);ctx.fillStyle="#c87aff";ctx.beginPath();ctx.moveTo(22,0);ctx.lineTo(-10,-14);ctx.lineTo(-10,14);ctx.fill();ctx.restore()}
    else hint(["무기 위로 걸어가서 줍기 · ",{k:"grab"}," 공격 · ",{k:"shove"}," 밀치기"])}
});
// ---------- weapon visuals ----------
function brDrawShot(sh,u,t){const q=brShPos(sh,u),a=Math.atan2(sh.vy,sh.vx);
  if(sh.k==="boom"){ctx.save();ctx.translate(q.x,q.y);ctx.fillStyle="rgba(0,0,0,.2)";ctx.beginPath();ctx.ellipse(0,26,14,5,0,0,7);ctx.fill();ctx.rotate(u*16);ctx.textAlign="center";ctx.font=`30px ${FONT_D}`;ctx.fillText("🪃",0,10);ctx.restore();return}
  if(sh.k==="sling"){ctx.save();ctx.translate(q.x,q.y);ctx.rotate(a);ctx.strokeStyle="rgba(255,255,255,.35)";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-46,0);ctx.lineTo(-18,0);ctx.stroke(); // an arrow with a speed streak
    ctx.strokeStyle="#000";ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(-18,0);ctx.lineTo(10,0);ctx.stroke();ctx.strokeStyle="#c8964e";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-18,0);ctx.lineTo(10,0);ctx.stroke();
    ctx.fillStyle="#e8e8f0";ctx.strokeStyle="#000";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(18,0);ctx.lineTo(8,-6);ctx.lineTo(8,6);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle="#ff5a6e";ctx.fillRect(-20,-5,6,10);ctx.restore();return}
  // water: gun drops and shotgun pellets with a short trail
  const r=sh.k==="shot"?6:5;for(let k=3;k>=1;k--){ctx.fillStyle=`rgba(120,200,255,${.12*k})`;ctx.beginPath();ctx.arc(q.x-Math.cos(a)*k*9,q.y-Math.sin(a)*k*9,r-k+2,0,7);ctx.fill()}
  ctx.fillStyle="#000";ctx.beginPath();ctx.arc(q.x,q.y,r+1.5,0,7);ctx.fill();ctx.fillStyle="#5ec8ff";ctx.beginPath();ctx.arc(q.x,q.y,r,0,7);ctx.fill();ctx.fillStyle="#e0f6ff";ctx.beginPath();ctx.arc(q.x-2,q.y-2,r*.35,0,7);ctx.fill()}
// swings and shots everyone can see: a slash crescent, a hammer shockwave, a muzzle splash
function brDrawSwings(s,now){for(const w of s.sw||[]){const e=(now-w.t)/1000;const g=w.p===myPeer&&!isOut(myPeer)?feet(me.x,me.y):ffeet(w.p);if(!g)continue;const cx=g.x,cy=g.y-14,a=w.a;ctx.save();
  if(w.w==="sword"&&e<.22){const u=e/.22,r=BRT.SW.r,from=a-BRT.SW.arc,to=from+BRT.SW.arc*2*Math.min(1,u*1.6);ctx.globalAlpha=1-u*.8;
    ctx.strokeStyle="rgba(255,255,255,.95)";ctx.lineWidth=10*(1-u)+3;ctx.lineCap="round";ctx.beginPath();ctx.arc(cx,cy,r-8,from,to);ctx.stroke();ctx.strokeStyle="rgba(140,220,255,.8)";ctx.lineWidth=3;ctx.beginPath();ctx.arc(cx,cy,r+2,from,to);ctx.stroke()}
  else if(w.w==="ham"&&e<.35){const u=e/.35,x=cx+Math.cos(a)*40,y=cy+Math.sin(a)*40+14;ctx.globalAlpha=1-u;ctx.strokeStyle="#ffcf3d";ctx.lineWidth=6*(1-u)+2;ctx.beginPath();ctx.ellipse(x,y,20+60*u,8+22*u,0,0,7);ctx.stroke();
    ctx.fillStyle="rgba(255,207,61,.35)";for(let k=0;k<6;k++){const aa=k/6*Math.PI*2;ctx.beginPath();ctx.arc(x+Math.cos(aa)*(16+50*u),y+Math.sin(aa)*(6+18*u),4,0,7);ctx.fill()}}
  else if(w.w==="fist"&&e<.15){const u=e/.15;ctx.globalAlpha=1-u;ctx.strokeStyle="#fff";ctx.lineWidth=4;ctx.beginPath();ctx.arc(cx,cy,28+16*u,a-.5,a+.5);ctx.stroke()}
  else if((w.w==="shot"||w.w==="gun")&&e<.14){const u=e/.14,x=cx+Math.cos(a)*24,y=cy+Math.sin(a)*24;ctx.globalAlpha=1-u;ctx.fillStyle="#bfeaff";
    for(let k=-2;k<=2;k++){const aa=a+k*(w.w==="shot"?.22:.12);ctx.beginPath();ctx.arc(x+Math.cos(aa)*(10+22*u),y+Math.sin(aa)*(10+22*u),w.w==="shot"?5:3,0,7);ctx.fill()}}
  else if((w.w==="sling"||w.w==="boom"||w.w==="bomb")&&e<.12){ctx.globalAlpha=1-e/.12;ctx.strokeStyle="#fff";ctx.lineWidth=3;ctx.beginPath();ctx.arc(cx+Math.cos(a)*22,cy+Math.sin(a)*22,10+30*e,0,7);ctx.stroke()}
  ctx.restore()}}
// the weapon in hand, on the side the character faces
function brHand(c){const s=G.br;if(!s||c.ghost||G.ph!=="play")return;const inv=s.inv[c.peer];if(!inv||inv.w==="fist")return;const f=c.f||1;
  ctx.save();ctx.translate(c.gx+PW/2+f*30,c.gy-c.z+PH*.62);if(f<0)ctx.scale(-1,1);ctx.rotate(-.25);ctx.textAlign="center";ctx.font=`28px ${FONT_D}`;ctx.fillText(BR_ICON[inv.w],0,9);ctx.restore()}
// my own reach and aim, drawn faintly on the ground so every weapon reads at a glance
function brAimGuide(s,t){if(!playing()||isOut(myPeer))return;const inv=brInv(myPeer),f=feet(me.x,me.y),d=me.dir||{x:me.f||1,y:0},a=Math.atan2(d.y,d.x),M=tdMap();
  ctx.save();ctx.globalAlpha=.32;ctx.fillStyle="#fff";ctx.strokeStyle="#fff";ctx.lineWidth=2;
  if(inv.w==="sword"||inv.w==="ham"||inv.w==="fist"){const r=brMelee(inv.w).r,half=inv.w==="sword"?BRT.SW.arc:.45;ctx.globalAlpha=.16;ctx.beginPath();ctx.moveTo(f.x,f.y);ctx.arc(f.x,f.y,r,a-half,a+half);ctx.closePath();ctx.fill();ctx.globalAlpha=.4;ctx.beginPath();ctx.arc(f.x,f.y,r,a-half,a+half);ctx.stroke()}
  else if(inv.w==="bomb"){const T=brtRay(M,f.x,f.y-14,d.x*BRT.BOMB.d,d.y*BRT.BOMB.d,1),L=Math.min(1,T)*BRT.BOMB.d-10,x=f.x+d.x*L,y=f.y+d.y*L;ctx.setLineDash([6,6]);ctx.beginPath();ctx.arc(x,y,BRT.BOMB.r,0,7);ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=.12;ctx.beginPath();ctx.arc(x,y,BRT.BOMB.r,0,7);ctx.fill()}
  else{const Wp=inv.w==="gun"?BRT.GUN:inv.w==="shot"?BRT.SG:inv.w==="boom"?BRT.BO:BRT.SL,full=Wp.v*(inv.w==="boom"?Wp.life/2:Wp.life)/1000,ang=inv.w==="shot"?[-BRT.SG.spr,0,BRT.SG.spr]:[0];ctx.setLineDash([8,8]);ctx.lineDashOffset=-t*40;
    for(const k of ang){const aa=a+k,dx=Math.cos(aa),dy=Math.sin(aa),L=Math.min(full,brtRay(M,f.x,f.y-14,dx*Wp.v,dy*Wp.v,full/Wp.v)*Wp.v);ctx.beginPath();ctx.moveTo(f.x+dx*26,f.y-14+dy*26);ctx.lineTo(f.x+dx*L,f.y-14+dy*L);ctx.stroke()}ctx.setLineDash([])}
  ctx.restore()}
// kill feed (top right), the supply-drop pointer and the "final two" moment
function brtFeed(s){const now=nowMs();let y=G.pt||G.sq?96:64;ctx.textAlign="right";
  for(const k of (s.kf||[]).filter(k=>now-k.at<5500)){const a=now-k.at>4800?(5500-(now-k.at))/700:1;ctx.globalAlpha=a;const txt=k.a?`${peerName(k.a)} ${BR_ICON[k.w]||"👊"} ${peerName(k.b)}`:`⚡ ${peerName(k.b)}`;
    ctx.font=`16px ${FONT_B}`;const w=ctx.measureText(txt).width+22;ctx.fillStyle=k.a===myPeer?"rgba(255,207,61,.85)":k.b===myPeer?"rgba(255,90,110,.85)":"rgba(18,13,34,.8)";roundRect(ctx,W-16-w,y-18,w,26,9);ctx.fill();
    outlined(ctx,txt,W-27,y,"#fff",16,FONT_B,3);ctx.globalAlpha=1;y+=31}
  if(s.dr&&!isOut(myPeer)){const f=feet(me.x,me.y),left=secs(s.dr.land-now);const sx=s.dr.x-camX,sy=s.dr.y-camY;
    if(sx<40||sy<40||sx>W-40||sy>H-40){const a=Math.atan2(s.dr.y-f.y,s.dr.x-f.x),px=clamp(W/2+Math.cos(a)*300,50,W-50),py=clamp(H/2+Math.sin(a)*250,80,H-120);
      ctx.save();ctx.translate(px,py);ctx.font=`30px ${FONT_D}`;ctx.textAlign="center";ctx.fillText("📦",0,10);ctx.rotate(a);ctx.fillStyle="#ffcf3d";ctx.beginPath();ctx.moveTo(42,0);ctx.lineTo(26,-10);ctx.lineTo(26,10);ctx.fill();ctx.restore()}
    ctx.textAlign="left";outlined(ctx,`📦 보급 상자 ${left} 뒤 착륙 · 물총!`,16,66,"#ffcf3d",19,FONT_D,5)}
  if(s.f2&&now-s.f2<2600){const u=(now-s.f2)/2600;ctx.save();ctx.globalAlpha=u>.8?(1-u)/.2:1;ctx.textAlign="center";outlined(ctx,"⚔ 최후의 2인!",W/2,H/2-60,"#ff5a6e",64,FONT_D,10);ctx.restore()}}

// ================= 🏆 배틀로얄 (플랫포머): wide arena, crates fall in, the storm closes from both sides =================
const BRP={W:2560,T:120000,Z0:20000,Z1:100000,ZMIN:520,GUN:{v:900,life:1300},BOMB:{fuse:1000,r:115,g:1400}};
const BRP_PL=(()=>{const P=[[0,640,560],[700,640,520],[1340,640,520],[1980,640,580],[180,500,240],[560,470,200],[900,510,260],[1300,470,200],[1620,510,260],[2000,470,200],[2260,500,240],
  [60,350,200],[420,330,180],[760,360,200],[1180,320,200],[1560,360,200],[1900,330,180],[2280,350,200],[300,210,180],[960,200,200],[1400,200,200],[2080,210,180]];
  return P.map(([x,y,w])=>({x,y,w,h:y===640?40:20,ground:y===640}))})();
function brpZone(){const t=nowMs()-G.st,u=clamp((t-BRP.Z0)/(BRP.Z1-BRP.Z0),0,1),half=BRP.W/2+40+(BRP.ZMIN/2-BRP.W/2-40)*u;return{l:BRP.W/2-half,r:BRP.W/2+half}}
const brpArena={id:"brp",w:BRP.W,plats:BRP_PL,pit:1,sky:["#1a1230","#4a2a6a"],top:"#8a7aa8",gnd:["#3a2a5a","#b8a0e0"],
  spawn(){const z=brpZone(),ok=BRP_PL.filter(p=>p.x+p.w>z.l+40&&p.x<z.r-40&&p.w>=160),p=ok[Math.floor(Math.random()*ok.length)]||BRP_PL[0];return{x:clamp(p.x+30+Math.random()*(p.w-60-PW),Math.max(p.x,z.l),Math.min(p.x+p.w,z.r)-PW),y:p.y-PH}},
  bg(t){ctx.fillStyle="rgba(255,255,255,.3)";for(let i=0;i<60;i++)ctx.fillRect(((i*211-camX*.3)%W+W)%W,(i*97)%(H-120),2,2);
    ctx.fillStyle="#120a20";ctx.fillRect(0,H-30,W,30)}};
function brpPlatUnder(x,y){let best=null;for(const p of BRP_PL)if(x>=p.x&&x<=p.x+p.w&&p.y>=y-4&&(!best||p.y<best.y))best=p;return best}
function brpUse(){const s=G.bp2;if(!s||!playing()||isOut(myPeer)||me.s!=="ok")return false;const inv=brInv(myPeer),now=performance.now();
  if(inv.w==="gun"){if(now<(me._brcd||0))return true;me._brcd=now+330;me.shoveT=now;toHost("brs",{x:Math.round(me.x+PW/2+me.f*20),y:Math.round(me.y+PH/2-6),f:me.f});sfx2("throw",.5);return true}
  if(inv.w==="bomb"){me._brcd=now+600;toHost("brb",{x:Math.round(me.x+PW/2),y:Math.round(me.y+10),vx:me.f*540+me.vx*.4,vy:-560});me.shoveT=now;sfx2("throw",.6);return true}
  return false}
function brpSmash(){const s=G.bp2;if(!s||!playing()||isOut(myPeer)||me.s!=="ok"||brInv(myPeer).w!=="ham")return false;const now=performance.now();if(now<(me.shoveCd||0))return true;
  me.shoveT=now;me.shoveCd=now+900;let best=null,bd=90;for(const p of sqAlive()){if(p===myPeer)continue;const q=posOf(p);if(!q)continue;const dx=q.x-me.x;if(Math.sign(dx)!==me.f&&Math.abs(dx)>14)continue;const d=Math.hypot(dx,q.y-me.y);if(d<bd){bd=d;best=p}}
  {const q=best&&posOf(best);shoveAim(90,q?q.x-me.x:me.f,q?q.y-me.y:0,!!q)}
  if(best){send("shove",{t:best,vx:me.f*1350});toHost("brm",{t:best});hitFx("shove",best);sfx2("stomp",.8);const q=posOf(best);if(q)impact(q.x+PW/2,q.y+PH/2)}return true}
const _brpGrab=doGrab;doGrab=function(){if(G.m==="bp"&&brpUse())return;_brpGrab()};
const _brpShove=doShove;doShove=function(){if(G.m==="bp"&&brpSmash())return;_brpShove()};
const _brpRecv=receive;receive=function(kind,from,d){_brpRecv(kind,from,d);if(G.m==="bp"&&G.bp2&&playing()&&!isOut(myPeer)&&(kind==="stomp"||kind==="throw"))toHost("brd",{by:from})};
addMode("bp",{name:"배틀로얄 (플랫포머)",icon:"🪂",desc:"보급 상자 배틀 · 최후의 1인 승리",min:2,elim:true,opts:[],
  keys:["🪂 상자 줍기 · 🔫💣는 ",{k:"grab"}," 사용 · 🔨는 ",{k:"shove"}," · 밟기·던지기도 데미지!"]},{key:"bp2",
  arena(){return brpArena},
  start(){const hp={};for(const p of sqAlive())hp[p]=BRC.HP;G.bp2={hp,inv:{},iv:{},kl:{},it:[],nid:1,sh:[],bm:[],ev:null,cd:{},end:G.st+BRP.T,sp:G.st+1500,gr:G.st+7000}},
  host(){const s=G.bp2,now=nowMs();if(!s||now<G.st)return;const al=sqAlive();
    if((G.n0>=2?al.length<=1:al.length===0)||now>=s.end)return brOver(s,"🪂");
    s.sh=s.sh.filter(x=>now<x.t+BRP.GUN.life);
    for(const b of s.bm.slice())if(now>=b.t+BRP.BOMB.fuse){s.bm.splice(s.bm.indexOf(b),1);const u=BRP.BOMB.fuse/1000,x=b.x+b.vx*u,y=b.y+b.vy*u+.5*BRP.BOMB.g*u*u;
      for(const p of al){const q=posOf(p);if(q&&Math.hypot(q.x+PW/2-x,q.y+PH/2-y)<BRP.BOMB.r)brDmg(s,p,2,b.o,now)}s.ev={k:"boom",x,y,at:now}}
    if(now>=s.sp&&s.it.length<7){s.sp=now+(s.it.length<3?2500:5500);const z=brpZone(),ok=BRP_PL.filter(p=>p.x+p.w>z.l+60&&p.x<z.r-60);if(ok.length){const p=ok[Math.floor(Math.random()*ok.length)],x=clamp(p.x+30+Math.random()*(p.w-60),z.l+30,z.r-30);
      s.it.push({i:s.nid++,k:["gun","gun","bomb","ham","heart","shield","wing"][Math.floor(Math.random()*7)],x,y:p.y,t:now})}}},
  on(topic,from,d){const s=G.bp2,now=nowMs();if(!s||now<G.st||G.out.includes(from))return;const q=posOf(from);if(!q)return;const c={x:q.x+PW/2,y:q.y+PH/2};const inv=s.inv[from]||(s.inv[from]={w:"fist",a:0,sh:0,sp:0});
    if(topic==="bri"){const it=s.it.find(x=>x.i===(d.i|0));if(it&&now>it.t+600&&Math.hypot(it.x-c.x,it.y-c.y)<90)brPickup(s,from,it.i)}
    if(topic==="brs"){if(inv.w!=="gun"||inv.a<=0||now<(s.cd[from]||0))return;s.cd[from]=now+260;inv.a--;if(!inv.a)inv.w="fist";s.sh.push({i:s.nid++,o:from,x:+d.x||c.x,y:+d.y||c.y,vx:(d.f<0?-1:1)*BRP.GUN.v,t:now})}
    if(topic==="brb"){if(inv.w!=="bomb"||inv.a<=0)return;inv.a--;if(!inv.a)inv.w="fist";s.bm.push({i:s.nid++,o:from,x:+d.x||c.x,y:+d.y||c.y,vx:clamp(+d.vx||0,-900,900),vy:clamp(+d.vy||0,-900,0),t:now})}
    if(topic==="brm"){const t=String(d.t||""),b=posOf(t);if(inv.w!=="ham"||!b||Math.hypot(b.x-q.x,b.y-q.y)>140||now<(s.cd[from]||0))return;s.cd[from]=now+800;brDmg(s,t,1,from,now);if(--inv.a<=0){inv.w="fist";inv.a=0}}
    if(topic==="brh"){const k=s.sh.findIndex(x=>x.i===(d.i|0));if(k<0||s.sh[k].o===from)return;const sh=s.sh.splice(k,1)[0];brDmg(s,from,1,sh.o,now)}
    if(topic==="brd"){const by=String(d.by||"");if(!allPeers().includes(by))return;brDmg(s,from,1,by,now)}
    if(topic==="brz"){if(d.f){s.iv[from]=0;brDmg(s,from,1,null,now)}else{const z=brpZone();if(c.x<z.l||c.x>z.r)brDmg(s,from,1,null,now-BRC.IV)}}},
  round(){placeMe(brpArena.spawn());me.feather=0;me._brz=0},
  tick(dt,now){const s=G.bp2;if(!s)return;brEvents(s);if(!playing()||isOut(myPeer))return;const t=nowMs(),c={x:me.x+PW/2,y:me.y+PH/2};
    if(me.y>H+40&&now-xtReq>600){xtReq=now;toHost("brz",{f:1});popup(c.x,H-80,"으악! -1","#ff5a6e");placeMe(brpArena.spawn());me.y=-80;me.vy=0;return}
    for(const it of s.it)if(t>it.t+600&&Math.abs(it.x-c.x)<34&&Math.abs(it.y-(me.y+PH))<40&&now-(me._brp||0)>300){me._brp=now;toHost("bri",{i:it.i});break}
    for(const sh of s.sh){if(sh.o===myPeer)continue;const x=sh.x+sh.vx*(t-sh.t)/1000;if(Math.abs(x-c.x)<PW/2+4&&Math.abs(sh.y-c.y)<PH/2+4&&me._brh!==sh.i){me._brh=sh.i;toHost("brh",{i:sh.i});break}}
    const z=brpZone();if((c.x<z.l||c.x>z.r)&&now>(me._brz||0)){me._brz=now+2200;toHost("brz",{})}},
  deco(t){const s=G.bp2;if(!s)return;const now=nowMs(),z=brpZone();
    for(const it of s.it){const u=clamp((now-it.t)/600,0,1),y=it.y-(1-u)*500;if(u<1){ctx.strokeStyle="rgba(255,255,255,.5)";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(it.x-14,y-40);ctx.lineTo(it.x,y-22);ctx.lineTo(it.x+14,y-40);ctx.stroke();ctx.fillStyle="#f4eefc";ctx.beginPath();ctx.arc(it.x,y-44,18,Math.PI,0);ctx.fill()}
      ctx.fillStyle="#000";ctx.fillRect(it.x-17,y-34,34,34);ctx.fillStyle="#c89050";ctx.fillRect(it.x-14,y-31,28,28);ctx.textAlign="center";ctx.font=`22px ${FONT_D}`;ctx.fillText(BR_ICON[it.k],it.x,y-9)}
    for(const sh of s.sh){const x=sh.x+sh.vx*(now-sh.t)/1000;ctx.fillStyle="#000";roundRect(ctx,x-9,sh.y-5,18,10,5);ctx.fill();ctx.fillStyle="#6ec8ff";roundRect(ctx,x-7,sh.y-3,14,6,3);ctx.fill()}
    for(const b of s.bm){const u=(now-b.t)/1000,x=b.x+b.vx*u,y=b.y+b.vy*u+.5*BRP.BOMB.g*u*u;ctx.fillStyle="#000";ctx.beginPath();ctx.arc(x,y,13,0,7);ctx.fill();ctx.fillStyle=Math.floor(now/90)%2?"#ff5a6e":"#2a2238";ctx.beginPath();ctx.arc(x,y,10,0,7);ctx.fill()}
    for(const p of sqAlive()){const q=posOf(p);if(q)brAbove({peer:p,gx:q.x,gy:q.y-26,z:0})}
    // the storm walls
    for(const [x0,x1] of [[-200,z.l],[z.r,BRP.W+200]]){if(x1<=x0)continue;ctx.fillStyle="rgba(120,40,200,.35)";ctx.fillRect(x0,-100,x1-x0,H+200);ctx.fillStyle="rgba(200,120,255,.8)";ctx.fillRect(x0===-200?x1-4:x0,-100,4,H+200)}},
  overlay(){const s=G.bp2;if(!s)return;timerText(s.end);ctx.textAlign="left";outlined(ctx,`🪂 생존 ${sqAlive().length}명`,16,36,"#f4eefc",22);if(nowMs()<s.gr){ctx.textAlign="center";outlined(ctx,`🛡 파밍 시간 ${secs(s.gr-nowMs())}`,W/2,80,"#5ef0c0",28,FONT_D,6)}if(!isOut(myPeer))brHud();
    const z=brpZone(),cx=me.x+PW/2;if(isOut(myPeer))hint("💀 탈락! 구경 중","#a99cc8");else if(cx<z.l||cx>z.r)hint(cx<z.l?"⚡ 폭풍 속! 오른쪽으로 →":"⚡ 폭풍 속! ← 왼쪽으로","#c87aff");
    else{const w=brInv(myPeer).w;hint(w==="gun"||w==="bomb"?[{k:"grab"}," ",BR_ICON[w]," 사용 · 밟기·던지기도 데미지"]:w==="ham"?[{k:"shove"}," 🔨 내려치기!"]:"📦 상자 줍기 · 밟기·던지기도 데미지")}}
});

(function(){MODE_GROUPS.splice(3,0,["🏆 배틀로얄",["brt","bp"]]);PARTY_MODES.push("bp");
  if(typeof TRACKS!=="undefined"){TRACKS.brt=TRACKS.zombie||TRACKS.tag;TRACKS.bp=TRACKS.sumo||TRACKS.tag}})();

// ================= bots =================
TB.brt=b=>{const s=G.br,br=b.br,M=tdMap(),now=nowMs();if(!s)return;const f=feet(me.x,me.y),inv=brInv(myPeer),hp=brHp(myPeer),z=brtZone();
  if(z&&dist(f,z)>z.r-40){tdSteer(b,z.x,z.y,{near:40});return}
  const foes=sqAlive().filter(p=>p!==myPeer).map(p=>({p,g:ffeet(p)})).filter(x=>x.g).sort((a,c)=>dist(a.g,f)-dist(c.g,f));const t=foes[0],td=t?dist(t.g,f):1e9;
  const want=s.it.filter(it=>(it.k==="heart"?hp<BRC.HP:it.k==="shield"?!inv.sh:it.k==="shoe"?inv.sp<2:inv.w==="fist"||(inv.a<=1))&&(!z||dist(it,z)<z.r)).sort((a,c)=>dist(a,f)-dist(c,f))[0];
  if(want&&(td>200||inv.w==="fist"&&dist(want,f)<td)){tdSteer(b,want.x,want.y,{near:0});return}
  if(!t){tdWander(b,M);return}const dir={x:(t.g.x-f.x)/(td||1),y:(t.g.y-f.y)/(td||1)};
  if(inv.w==="sling"||inv.w==="bomb"){const R=inv.w==="sling"?[180,360]:[150,240];if(td>R[1])tdSteer(b,t.g.x,t.g.y,{near:0});else if(td<R[0])tdFlee(b,[t.g],f,M);else tdJoy={x:-dir.y*.6,y:dir.x*.6};
    if(td<R[1]+40&&losClear(M,f.x,f.y-14,t.g.x,t.g.y-14)&&Math.random()<lastDt*[.6,1.2,2][lvl()]){const lead=lvl()*.12,o=others.get(t.p),vx=o?+o.p.vx||0:0,vy=o?+o.p.vy||0:0,ax=t.g.x+vx*lead*td/600-f.x,ay=t.g.y+vy*lead*td/600-f.y,l=Math.hypot(ax,ay)||1;me.dir={x:ax/l,y:ay/l};grabQueued=true}return}
  tdSteer(b,t.g.x,t.g.y,{near:0});const r=inv.w==="ham"?BRT.HAM.r:BRT.FIST.r;if(td<r+6&&Math.random()<lastDt*[2,4,7][lvl()]){me.dir=dir;grabQueued=true}
  if(hp===1&&td<120&&lvl()===2&&Math.random()<lastDt*.5)tdFlee(b,[t.g],f,M)};
PB.bp=b=>{const s=G.bp2,br=b.br;if(!s)return idleBrain(b);const z=brpZone(),cx=cxOf(me),inv=brInv(myPeer),hp=brHp(myPeer),now=nowMs();
  if(cx<z.l+50||cx>z.r-50){const p=brpPlatUnder((z.l+z.r)/2,0)||BRP_PL[1];goTo(b,(z.l+z.r)/2,p.y,{plat:p});return}
  const want=s.it.filter(it=>now>it.t+600&&it.x>z.l&&it.x<z.r&&(it.k==="heart"?hp<BRC.HP:it.k==="shield"?!inv.sh:inv.w==="fist"||it.k==="wing")).sort((a,c)=>Math.abs(a.x-cx)-Math.abs(c.x-cx))[0];
  const t=nearestOf(aliveIds()),q=t?posOf(t):null,td=q?Math.hypot(q.x-me.x,q.y-me.y):1e9;
  if(want&&(td>260||inv.w==="fist")){const p=brpPlatUnder(want.x,want.y-2);goTo(b,want.x,want.y,{plat:p||undefined,near:6});return}
  if(!t||!q){idleBrain(b);return}
  if(inv.w==="gun"&&Math.abs(q.y-me.y)<36&&td<700){me.f=Math.sign(q.x-me.x)||me.f;br.want=0;keys.left=keys.right=false;if(Math.random()<lastDt*[1.5,3,5][lvl()])grabQueued=true;return}
  if(inv.w==="bomb"&&td<380&&td>120&&me.onGround){me.f=Math.sign(q.x-me.x)||me.f;if(Math.random()<lastDt*2)grabQueued=true}
  goTo(b,q.x+PW/2,q.y+PH);shoveIfClose(t,inv.w==="ham"?84:66);stompIfClose(t)};
