"use strict";
// ---------- 👑 왕관 쟁탈 (old crown + fox-tail games merged): a few crowns, wear one as long as you can.
// Get stomped, hit (shoved) or thrown and your crown pops off for anyone to grab. ----------
XKEYS.push("tr");XTOPICS.push("trp","trd");
const TR_POP=650;
const trHeld=p=>{const s=G.tr;return!!(s&&s.it.some(c=>c.hd===p))};
// where a knocked-off crown comes to rest: on the platform below, never hanging in the air
function trLand(x,y){let b=null;for(const p of curMap()){if(p.broken||p.y<y||p.y>=H)continue;const l=p.cx??p.x;if(x<l+6||x>l+p.w-6)continue;if(!b||p.y<b.y)b=p}return b?{x:Math.round(x),y:b.y-46}:null}
function trSpot(){const L=curMap().filter(p=>!p.broken&&p.w>=80&&p.y<H);const p=L[Math.floor(Math.random()*L.length)]||{x:W/2-50,y:400,w:100};return{x:(p.cx??p.x)+20+Math.random()*(p.w-40),y:p.y-46}}
addMode("trs",{name:"왕관 쟁탈",icon:"👑",desc:"왕관 오래 쓰기 · 맞으면 떨어짐",min:2,maps:true,
  opts:[{k:"goal",label:"목표 시간",vals:[15,20,30],fmt:v=>v+"초"}],keys:["👑 왕관 줍기 · 쓴 사람을 밟거나 ",{k:"shove"}," 때리거나 ",{k:"grab"}," 던지면 왕관이 튕겨 나가"]},{key:"tr",
  start(){const n=allPeers().length,k=n<=4?1:n<=8?2:3,it=[];for(let i=0;i<k;i++){const q=trSpot();it.push({i,hd:null,x:q.x,y:q.y,cd:0,nb:null,nbT:0,pop:null})}
    G.tr={it,sc:{},end:G.st+60000,ev:null}},
  host(){const s=G.tr,now=Date.now();if(!s||now<G.st)return;const ps=allPeers(),goal=([15,20,30].includes(G.opt.goal)?G.opt.goal:20)*1000;
    for(const c of s.it){if(c.hd&&!ps.includes(c.hd)){c.hd=null;const q=trSpot();c.x=q.x;c.y=q.y}if(c.hd){s.sc[c.hd]=(s.sc[c.hd]||0)+lastDt*1000;c.lt=now}else if(now-(c.lt||(c.lt=now))>8000){const q=trSpot();c.x=q.x;c.y=q.y;c.lt=now}}
    const top=ps.slice().sort((a,b)=>(s.sc[b]||0)-(s.sc[a]||0));
    if((s.sc[top[0]]||0)>=goal||now>=s.end)hostEnd(top.map(p=>({n:peerName(p),v:((s.sc[p]||0)/1000).toFixed(1)+"초"+(trHeld(p)?" 👑":"")})),`👑 ${peerName(top[0])} 승리!`)},
  on(topic,from,d){const s=G.tr,now=Date.now();if(!s||now<G.st)return;
    if(topic==="trp"){const c=s.it[d.i|0];if(!c||c.hd||now<c.cd||trHeld(from)||(c.nb===from&&now<c.nbT))return;const q=posOf(from);if(!q||Math.abs(q.x+PW/2-c.x)>90||Math.abs(q.y+PH/2-c.y)>110)return;
      c.hd=from;c.cd=now+500;s.ev={k:"p",t:from,at:now}}
    if(topic==="trd"){const c=s.it.find(c=>c.hd===from);if(!c)return;const q=posOf(from)||{x:+d.x||W/2,y:+d.y||300},sx=q.x+PW/2,sy=q.y;
      const dir=d.dir||(Math.random()<.5?-1:1);c.hd=null;c.x=clamp(sx+dir*(60+Math.random()*90),30,worldW()-30);{const g=trLand(c.x,sy-40)||trLand(sx,sy-40),q=g?null:trSpot();if(g){c.x=g.x;c.y=g.y}else{c.x=q.x;c.y=q.y}}
      c.cd=now+TR_POP;c.nb=from;c.nbT=now+1200;c.pop={x:sx,y:sy-10,at:now};s.ev={k:"d",t:from,by:String(d.by||""),at:now}}},
  round(){placeMe(spawnPoint())},
  tick(dt,now){const s=G.tr;if(!s)return;
    if(s.ev&&s.ev.at!==xtL.ev){xtL.ev=s.ev.at;const q=posOf(s.ev.t);
      if(s.ev.k==="d"){if(q){popup(q.x+PW/2,q.y-30,"왕관 떨어짐","#ffcf3d");stars(q.x+PW/2,q.y)}if(typeof sfx==="function")sfx("stomp",.5);if(s.ev.t===myPeer)toast("😱 왕관 뺏김")}
      else{if(q)popup(q.x+PW/2,q.y-30,"👑 획득!","#ffcf3d");if(typeof sfx==="function")sfx(s.ev.t===myPeer?"power":"coin",.5)}}
    if(!playing()||isOut(myPeer)||trHeld(myPeer)||me.s!=="ok"||now-xtReq<250)return;const t=Date.now();
    for(const c of s.it){if(c.hd||t<c.cd||(c.nb===myPeer&&t<c.nbT))continue;if(Math.abs(me.x+PW/2-c.x)<PW/2+20&&Math.abs(me.y+PH/2-c.y)<PH/2+26){xtReq=now;toHost("trp",{i:c.i});break}}},
  deco(t){const s=G.tr;if(!s||G.ph!=="play")return;const now=Date.now();
    for(const c of s.it){if(c.hd)continue;let x=c.x,y=c.y+Math.sin(t*3+c.i)*6;
      if(c.pop&&now-c.pop.at<TR_POP){const u=(now-c.pop.at)/TR_POP;x=c.pop.x+(c.x-c.pop.x)*u;y=c.pop.y+(c.y-c.pop.y)*u-Math.sin(u*Math.PI)*90}
      else{ctx.fillStyle="rgba(255,220,130,.3)";ctx.beginPath();ctx.arc(x,y,30+Math.sin(t*5)*4,0,7);ctx.fill()}
      drawCrownShape(ctx,x,y,1.5)}},
  overlay(){const s=G.tr;if(!s)return;timerText(s.end);const sc={};for(const p of allPeers())sc[p]=s.sc[p]||0;board(sc,v=>(v/1000).toFixed(1)+"초",70);
    hint(trHeld(myPeer)?"👑 맞으면 왕관 떨어짐":["👑 왕관 주워! 쓴 사람은 밟기 · ",{k:"shove"}," · ",{k:"grab"}," 던지기로 떨어뜨려"],trHeld(myPeer)?"#ffcf3d":undefined)}
});
// getting stomped, shoved or thrown knocks my crown off
const _trRecv=receive;receive=function(kind,from,d){_trRecv(kind,from,d);
  if(G.m==="trs"&&playing()&&trHeld(myPeer)&&(kind==="stomp"||kind==="shove"||kind==="throw")){const t=performance.now();if(t-(me._trd||0)<300)return;me._trd=t;
    const q=posOf(from);toHost("trd",{x:Math.round(me.x+PW/2),y:Math.round(me.y),by:from,dir:q?(q.x<me.x?1:-1):0})}};
// drawn on the head like the old crown
const _trDraw=drawChar;drawChar=function(g,c,t){if(G.m==="trs"&&G.tr&&c&&!c.crown&&G.ph==="play"){const p=c.peer!==undefined?c.peer:c.isMe?myPeer:null;if(p&&trHeld(p))c=Object.assign({},c,{crown:true})}return _trDraw(g,c,t)};
ROLE.trs=()=>trHeld(myPeer)?{t:"👑 왕관 주인",c:"#ffcf3d",d:"목표: 오래 쓰기"}:{t:"🏃 사냥꾼",c:"#5ef0c0",d:"목표: 왕관 뺏기"};
PB.trs=b=>{const s=G.tr;if(!s)return idleBrain(b);
  if(trHeld(myPeer)){const ts=aliveIds().map(posOf).filter(Boolean).map(q=>({x:q.x+PW/2,y:q.y+PH}));if(ts.length)fleeFrom(b,ts);else idleBrain(b);return}
  const cx=cxOf(me);let best=null,bs=1e9;for(const c of s.it){const q=c.hd?posOf(c.hd):{x:c.x-PW/2,y:c.y-PH/2};if(!q)continue;const d=Math.abs(q.x+PW/2-cx)+Math.abs(q.y-me.y)*1.3+(c.hd?120:0);if(d<bs){bs=d;best=c}}
  if(!best)return idleBrain(b);
  if(!best.hd)goTo(b,best.x,best.y+40,{near:4});else{chase(b,best.hd,{near:0});stompIfClose(best.hd);shoveIfClose(best.hd,66)}};

// ---------- the merged game replaces 왕관 쟁탈 + 꼬리잡기; the platformer glass bridge is retired ----------
(function(){const gone=["crown","tail","glass","rope"]; /* rope hidden 2026-12-31: few kids came back to it */for(const m of gone){const i=MODE_ORDER.indexOf(m);if(i>=0)MODE_ORDER.splice(i,1)}
  for(const g of MODE_GROUPS)g[1]=g[1].filter(m=>!gone.includes(m));const fight=MODE_GROUPS.find(g=>g[0].includes("싸움"));if(fight&&!fight[1].includes("trs"))fight[1].splice(2,0,"trs");
  for(const m of gone){const i=PARTY_MODES.indexOf(m);if(i>=0)PARTY_MODES.splice(i,1)}PARTY_MODES.push("trs");
  if(typeof TRACKS!=="undefined")TRACKS.trs=TRACKS.crown||TRACKS.tag;
  if(G.sel&&gone.includes(G.sel))G.sel="trs"})();
