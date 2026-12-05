"use strict";
// ---------- 🏁 우당탕 레이스: a top-down obstacle course (폴가이즈 style) ----------
// One long course climbing up the screen, built from random sections over pink slime: spinning bars, mystery doors,
// fake tiles, rolling balls, blinking tiles, conveyors with pistons, island hops with springs. Fall in → back to the
// section's checkpoint. Everything that moves runs on the shared round clock, so every screen sees the same thing.
// First one over the line starts a 25 s closing countdown. Space hops (over bars and balls too), E dives.
XKEYS.push("ob");XTOPICS.push("obd","obt","obf","obx","obh");
const OB={L:190,R:1090,PAD:120,TOP:80,START:400,FIN:340,CUT:25000};
const OB_TH={
  sweep:{top:"#fff5fb",edge:"#c46ae0",side:"#8a3aa8",tint:"rgba(196,106,224,.10)"},
  doors:{top:"#fffbea",edge:"#f0b030",side:"#b07a10",tint:"rgba(240,176,48,.10)"},
  tiptoe:{top:"#f2fbff",edge:"#4ab0e8",side:"#2a78b0",tint:"rgba(74,176,232,.10)"},
  balls:{top:"#f6fff2",edge:"#6ac85a",side:"#3a8a2e",tint:"rgba(106,200,90,.10)"},
  blink:{top:"#fff4f0",edge:"#ff7a5a",side:"#c04a2e",tint:"rgba(255,122,90,.10)"},
  conv:{top:"#f4f4ff",edge:"#7a7ae8",side:"#4a4aa8",tint:"rgba(122,122,232,.10)"},
  jumps:{top:"#fffdf0",edge:"#2ec4a0",side:"#1a8a70",tint:"rgba(46,196,160,.10)"},
  base:{top:"#ffffff",edge:"#ff6fb5",side:"#c0408a",tint:"rgba(255,111,181,.08)"}};
const OB_NAME={sweep:"🌀 빙글빙글 막대",doors:"🚪 진짜 문을 찾아라",tiptoe:"🫣 살금살금 발판",balls:"🎳 굴러오는 공",blink:"💡 깜빡깜빡 발판",conv:"⚙️ 컨베이어 & 펀치",jumps:"🦘 징검다리 점프"};
const obT=()=>G.st?(nowMs()-G.st)/1000:0;
const obIn=(f,q,m)=>{m=m||0;return q.cx!=null?Math.hypot(f.x-q.cx,f.y-q.cy)<q.r+m:f.x>q.x-m&&f.x<q.x+q.w+m&&f.y>q.y-m&&f.y<q.y+q.h+m};
// closest point on segment a-b to p
function obSeg(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy||1,u=clamp(((px-ax)*dx+(py-ay)*dy)/l2,0,1);return{x:ax+dx*u,y:ay+dy*u,u}}

// ---------- the sections. Each builds itself between b-h (top) and b (bottom) of its middle part ----------
const OB_SECS={
  // a round platform with a long bar spinning over it: hop over the bar or get swept into the slime
  sweep:{h:700,build(b,R){const cx=640,cy=b-410,r=290,n=R()<.4?3:2,w=(R()<.5?-1:1)*(n===3?.95:1.25),len=278,a0=R()*7;
    return{fl:[{x:cx-130,y:b-170,w:260,h:170},{cx,cy,r},{x:cx-130,y:b-700,w:260,h:130}],rocks:[{x:cx,y:cy,r:34,hub:1}],
      arms(tt){const A=[];for(let i=0;i<n;i++){const a=a0+w*tt+i*Math.PI*2/n;A.push({a,x1:cx+Math.cos(a)*36,y1:cy+Math.sin(a)*36,x2:cx+Math.cos(a)*len,y2:cy+Math.sin(a)*len})}return A},
      hz(f,tt,z){if(z>24)return null;for(const A of this.arms(tt)){const c=obSeg(f.x,f.y,A.x1,A.y1,A.x2,A.y2),d=Math.hypot(f.x-c.x,f.y-c.y);if(d>FR+13)continue;
          const nx=(f.x-c.x)/(d||1),ny=(f.y-c.y)/(d||1),sp=Math.abs(w)*len*c.u,tx=-Math.sin(A.a)*Math.sign(w),ty=Math.cos(A.a)*Math.sign(w);
          return{vx:tx*(260+sp*1.1)+nx*240,vy:ty*(260+sp*1.1)+ny*240,t:460,px:c.x+nx*(FR+14),py:c.y+ny*(FR+14)}}return null},
      draw(t,tt){for(const A of this.arms(tt)){ctx.save();ctx.translate(cx,cy);ctx.rotate(A.a);
          ctx.fillStyle="rgba(0,0,0,.18)";roundRect(ctx,30,6,len-24,22,11);ctx.fill();
          ctx.fillStyle="#3a1030";roundRect(ctx,28,-13,len-22,26,13);ctx.fill();
          const g=ctx.createLinearGradient(0,-11,0,11);g.addColorStop(0,"#ff8a9a");g.addColorStop(.5,"#ff3a5a");g.addColorStop(1,"#c0203a");ctx.fillStyle=g;roundRect(ctx,30,-11,len-26,22,11);ctx.fill();
          ctx.fillStyle="#fff";for(let x=54;x<len-20;x+=44){ctx.beginPath();ctx.moveTo(x,-11);ctx.lineTo(x+16,-11);ctx.lineTo(x+6,11);ctx.lineTo(x-10,11);ctx.closePath();ctx.fill()}
          ctx.fillStyle="rgba(255,255,255,.45)";roundRect(ctx,34,-9,len-34,5,3);ctx.fill();ctx.restore()}
        ctx.fillStyle="#3a1030";ctx.beginPath();ctx.arc(cx,cy-10,30,0,7);ctx.fill();ctx.fillStyle="#ffcf3d";ctx.beginPath();ctx.arc(cx,cy-12,26,0,7);ctx.fill();
        ctx.fillStyle="#fff3b0";ctx.beginPath();ctx.arc(cx-7,cy-19,8,0,7);ctx.fill()},
      bot(f){return{x:cx+(f.x<cx?-60:60),y:b-720}}}}},
  // three walls of doors: some are painted on (solid), the real ones burst open when you run into them
  doors:{h:820,build(b,R){const rows=[],walls=[],doors=[];let id=0;
    for(let r=0;r<3;r++){const y=b-210-r*240,real=new Set();const nr=r===0?3:2;while(real.size<nr)real.add(Math.floor(R()*5));
      for(let i=0;i<5;i++){const x=OB.L+i*186,d={i:id++,r,x,y,w:156,h:34,real:real.has(i)};doors.push(d);if(!d.real)walls.push({x,y,w:156,h:34,z:72,top:"#ffd85a",side:"#e0a020",deco:obDoorDeco,door:d})
        if(i<4)walls.push({x:x+156,y:y-4,w:30,h:42,z:84,top:"#6a4a8a",side:"#4a2e66",post:1})}rows.push(y)}
    return{fl:[{x:OB.L,y:b-820,w:900,h:820}],walls,doors,rows,
      solids(fx,fy){const br=obBroken();return this.doors.filter(d=>d.real&&!br.has(d.i)&&Math.abs(fy-d.y)<120).map(d=>({x:d.x,y:d.y,w:d.w,h:d.h}))},
      draw(t){const br=obBroken();for(const d of this.doors){if(!d.real)continue;if(br.has(d.i)){ // smashed: splinters on the floor
            ctx.fillStyle="rgba(0,0,0,.12)";ctx.fillRect(d.x,d.y,d.w,d.h);ctx.fillStyle="#e0a020";for(let k=0;k<6;k++){const x=d.x+12+k*24,y=d.y-14+((k*37)%30);ctx.save();ctx.translate(x,y);ctx.rotate(k*1.3);ctx.fillRect(-10,-3,20,6);ctx.restore()}
            continue}
          const fake={x:d.x,y:d.y,w:d.w,h:d.h,z:72,top:"#ffd85a",side:"#e0a020",deco:obDoorDeco,door:d};drawWall(fake)}},
      bot(f,ai){const br=obBroken(),row=this.rows.find(y=>y<f.y-8&&y>f.y-260);if(row==null)return{x:f.x,y:b-840};
        const cand=this.doors.filter(d=>d.y===row),open=cand.filter(d=>br.has(d.i));ai.fk=ai.fk||{};
        let d=open.length?open.sort((a,c)=>Math.abs(a.x+78-f.x)-Math.abs(c.x+78-f.x))[0]:null;
        if(!d){const k="d"+row;if(ai[k]==null||ai.fk[ai[k]]){const ok=cand.filter(q=>!ai.fk[q.i]);const pick=ok.sort((a,c)=>Math.abs(a.x+78-f.x)-Math.abs(c.x+78-f.x)+(Math.random()-.5)*300)[0]||cand[0];ai[k]=pick.i}d=cand.find(q=>q.i===ai[k])}
        const dx=d.x+78;if(!d.real&&Math.abs(f.x-dx)<50&&f.y-(d.y+d.h)<FR+8)ai.fk[d.i]=1;
        return f.y>d.y+d.h+26&&Math.abs(f.x-dx)>24?{x:dx,y:d.y+d.h+30}:{x:dx,y:d.y-50}}}}},
  // a grid of tiles over the slime: some are fake and drop the moment you step on them
  tiptoe:{h:600,build(b,R){const C=6,RW=5,tw=150,th=120,top=b-600,fake=[];for(let r=0;r<RW;r++){fake.push(Array(C).fill(true))}
    // the true path: straight up, with sideways shuffles inside a row (never diagonal)
    let c=Math.floor(R()*C);for(let r=0;r<RW;r++){fake[r][c]=false;if(r<RW-1&&R()<.6){const d=R()<.5?-1:1,n=1+Math.floor(R()*2);for(let k=0;k<n;k++){const c2=clamp(c+d,0,C-1);fake[r][c2]=false;c=c2}}}
    for(let r=0;r<RW;r++)for(let k=0;k<C;k++)if(fake[r][k]&&R()<.16)fake[r][k]=false;
    const tiles=[];for(let r=0;r<RW;r++)for(let k=0;k<C;k++)tiles.push({i:r*C+k,r,c:k,x:OB.L+k*tw,y:b-(r+1)*th,w:tw,h:th,fake:fake[r][k]});
    return{fl:[],tiles,top,
      floorAt(f){if(f.y<this.top||f.y>b||f.x<OB.L||f.x>OB.R)return undefined;const t=this.tiles.find(q=>obIn(f,q));return!!t&&!obGone(t)},
      draw(t){const ok=new Set(G.ob&&G.ob.ok||[]);for(const q of this.tiles){if(obGone(q))continue;const cr=me._obCr&&me._obCr.i===q.i&&q.fake;
          const sh=cr?(Math.random()-.5)*6:0;ctx.save();ctx.translate(sh,0);obSlab(q.x+5,q.y+5,q.w-10,q.h-10,ok.has(q.i)?"#c8f0ff":"#eaf7ff","#2a78b0","#4ab0e8");
          if(ok.has(q.i)){ctx.fillStyle="rgba(74,176,232,.35)";for(const [dx,dy] of [[-18,10],[14,-12]]){ctx.beginPath();ctx.ellipse(q.x+q.w/2+dx,q.y+q.h/2+dy,8,12,.3,0,7);ctx.fill()}}
          if(cr){ctx.strokeStyle="#2a3a4a";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(q.x+20,q.y+30);ctx.lineTo(q.x+70,q.y+60);ctx.lineTo(q.x+60,q.y+90);ctx.moveTo(q.x+70,q.y+60);ctx.lineTo(q.x+120,q.y+40);ctx.stroke()}
          ctx.restore()}},
      bot(f,ai,k){const cur=this.tiles.find(q=>obIn(f,q)),ok=new Set(G.ob&&G.ob.ok||[]);
        if(f.y>b-4){ // on the pad: pick a first-row tile (one somebody already stood on, if any)
          const row=this.tiles.filter(q=>q.r===0&&!obGone(q));if(ai.t0==null||!this.tiles.find(q=>q.i===ai.t0)||obGone(this.tiles.find(q=>q.i===ai.t0))){const safe=row.filter(q=>ok.has(q.i)),know=row.filter(q=>!q.fake);
            const pk=safe.length?safe[Math.floor(Math.random()*safe.length)]:Math.random()<.4+.45*k.s&&know.length?know[Math.floor(Math.random()*know.length)]:row[Math.floor(Math.random()*row.length)];ai.t0=pk?pk.i:null}
          const q=this.tiles.find(q=>q.i===ai.t0);if(!q)return{x:f.x,y:b-60};return Math.abs(f.x-(q.x+75))>40?{x:q.x+75,y:b+30}:{x:q.x+75,y:q.y+60}}
        if(!cur)return{x:f.x,y:f.y-80};if(cur.r===4)return{x:cur.x+75,y:b-650};
        // only straight moves: up, or sideways along the row (diagonals would cross another tile's corner)
        ai.dead=ai.dead||{};const T=(r,c)=>this.tiles.find(q=>q.r===r&&q.c===c&&!obGone(q)&&!ai.dead[q.i]),smart=.4+.45*k.s;ai.vis=ai.vis||{};ai.vis[cur.i]=1;
        if(ai.go!=null&&(!this.tiles.find(q=>q.i===ai.go)||obGone(this.tiles.find(q=>q.i===ai.go))))ai.at=null;
        if(ai.at!==cur.i||performance.now()>(ai.atT||0)){ai.at=cur.i;ai.atT=performance.now()+3000;const up=T(cur.r+1,cur.c),sides=[T(cur.r,cur.c-1),T(cur.r,cur.c+1)].filter(q=>q&&!ai.vis[q.i]);
          let go=null;if(up&&(ok.has(up.i)||(!up.fake&&Math.random()<smart)))go=up;else if(up&&up.fake&&Math.random()<smart&&sides.length)go=sides[Math.floor(Math.random()*sides.length)];
          else go=up&&(Math.random()<.5||!sides.length)?up:sides.length?sides[Math.floor(Math.random()*sides.length)]:up||T(cur.r,cur.c-1)||T(cur.r,cur.c+1);if(!go){const back=[T(cur.r,cur.c-1),T(cur.r,cur.c+1)].filter(q=>q)[0];ai.dead[cur.i]=1;ai.vis={};go=back||T(cur.r-1,cur.c)||null;if(!go&&cur.r===0){ai.go=null;ai.at=null;return{x:cur.x+75,y:b+40}}}ai.go=go?go.i:null}
        const q=ai.go!=null&&this.tiles.find(q=>q.i===ai.go);return q&&!obGone(q)?{x:q.x+75,y:q.y+60}:{x:cur.x+75,y:cur.y+60}}}}},
  // big balls roll down the lanes; hop over them or hide behind the bumpers
  balls:{h:860,build(b,R){const lanes=[],rocks=[];for(let i=0;i<5;i++)lanes.push({x:OB.L+90+i*180,V:280+R()*130,D:560+R()*260,ph:R()*900,r:42+R()*8,c:["#ff5a8a","#5ab0ff","#ffb03a","#7ad05a","#b07aff"][i]});
    for(let i=1;i<5;i++){const y=b-160-R()*560;rocks.push({x:OB.L+i*180,y,r:30,bump:1})}
    return{fl:[{x:OB.L,y:b-860,w:900,h:860}],rocks,lanes,
      balls(tt){const out=[];for(const L of this.lanes){const y0=b-940+((tt*L.V+L.ph)%L.D);for(let y=y0;y<b+70;y+=L.D)out.push({x:L.x,y,r:L.r,c:L.c,a:y/L.r,V:L.V})}return out},
      hz(f,tt,z){if(z>38)return null;for(const q of this.balls(tt)){const d=Math.hypot(f.x-q.x,f.y-q.y);if(d>q.r+FR-6)continue;const nx=(f.x-q.x)/(d||1),ny=(f.y-q.y)/(d||1);
          return{vx:nx*520,vy:ny*300+q.V*1.3,t:560,px:q.x+nx*(q.r+FR-4),py:q.y+ny*(q.r+FR-4)}}return null},
      draw(t,tt){for(const q of this.balls(tt)){if(q.y<camY-80||q.y>camY+H+80)continue;const fade=clamp((b+70-q.y)/50,0,1);ctx.globalAlpha=fade;
          ctx.fillStyle="rgba(0,0,0,.2)";ctx.beginPath();ctx.ellipse(q.x+6,q.y+q.r*.75,q.r*.95,q.r*.35,0,0,7);ctx.fill();
          ctx.fillStyle="#2a1030";ctx.beginPath();ctx.arc(q.x,q.y-q.r*.2,q.r+3,0,7);ctx.fill();
          const g=ctx.createRadialGradient(q.x-q.r*.35,q.y-q.r*.6,4,q.x,q.y-q.r*.2,q.r);g.addColorStop(0,"#fff");g.addColorStop(.25,q.c);g.addColorStop(1,"#3a1a3a");ctx.fillStyle=g;ctx.beginPath();ctx.arc(q.x,q.y-q.r*.2,q.r,0,7);ctx.fill();
          ctx.save();ctx.beginPath();ctx.arc(q.x,q.y-q.r*.2,q.r,0,7);ctx.clip();ctx.strokeStyle="rgba(255,255,255,.75)";ctx.lineWidth=7;const sy=q.y-q.r*.2+Math.sin(q.a)*q.r;
          ctx.beginPath();ctx.ellipse(q.x,sy,q.r,q.r*.28*Math.abs(Math.cos(q.a))+2,0,0,7);ctx.stroke();ctx.restore();ctx.globalAlpha=1}},
      bot(f,ai,k,tt){if(ai.lx==null||Math.random()<.01){let best=null,bs=-1;for(const L of this.lanes){const bl=this.balls(tt).filter(q=>q.x===L.x&&q.y<f.y&&q.y>f.y-320);const s=(bl.length?Math.min(...bl.map(q=>f.y-q.y)):400)-Math.abs(L.x-f.x)*.4;if(s>bs){bs=s;best=L}}ai.lx=best.x}
        return{x:ai.lx,y:b-880}}}}},
  // checkerboard tiles taking turns: pink, then blue, then pink…
  blink:{h:560,build(b,R){const tiles=[],ph=R()*4.8;for(let r=0;r<4;r++)for(let c=0;c<6;c++)tiles.push({r,c,x:OB.L+c*150,y:b-(r+1)*140,w:150,h:140,g:(r+c)%2});
    const on=(g,tt)=>{const u=((tt+ph)%4.8+4.8)%4.8;return g===0?u<3.2:(u>=2.4||u<.8)},left=(g,tt)=>{const u=((tt+ph)%4.8+4.8)%4.8;return g===0?3.2-u:(u>=2.4?4.8-u+.8:.8-u)};
    return{fl:[],tiles,on,left,
      floorAt(f,tt){if(f.y<b-560||f.y>b||f.x<OB.L||f.x>OB.R)return undefined;const q=this.tiles.find(q=>obIn(f,q));return!!q&&on(q.g,tt)},
      draw(t,tt){for(const q of this.tiles){const o=on(q.g,tt),l=left(q.g,tt),col=q.g?["#5ad0ff","#2a8ac0","#bff0ff"]:["#ff7ab0","#c0407a","#ffd0e6"];
          if(o){const bl=l<.8&&Math.floor(t*12)%2;ctx.globalAlpha=bl?.45:1;obSlab(q.x+5,q.y+5,q.w-10,q.h-10,col[2],col[1],col[0]);ctx.globalAlpha=1}
          else{ctx.strokeStyle=q.g?"rgba(90,208,255,.6)":"rgba(255,122,176,.6)";ctx.lineWidth=3;ctx.setLineDash([10,8]);ctx.strokeRect(q.x+10,q.y+10,q.w-20,q.h-20);ctx.setLineDash([])}}},
      // neighbours are always the other colour: step across only while both are lit
      bot(f,ai,k,tt){const T=(r,c)=>this.tiles.find(q=>q.r===r&&q.c===c),cur=this.tiles.find(q=>obIn(f,q)),wait=.35+(1-k.s)*.25;
        if(!cur){if(f.y>b-6){const c=clamp(Math.round((f.x-OB.L-75)/150),0,5),t=T(0,c);return on(t.g,tt)&&left(t.g,tt)>wait+.1?{x:t.x+75,y:t.y+70}:{x:t.x+75,y:b+34}}return{x:f.x,y:f.y-60}}
        if(cur.r===3)return{x:cur.x+75,y:b-620};const nx=T(cur.r+1,cur.c);
        return on(nx.g,tt)&&left(nx.g,tt)>wait?{x:nx.x+75,y:nx.y+70}:{x:cur.x+75,y:cur.y+70}}}}},
  // belts drag you sideways toward the edge; boxing gloves punch out of the sides
  conv:{h:760,build(b,R){const belts=[],pist=[];for(let i=0;i<5;i++){belts.push({y:b-(i+1)*152,h:152,d:(i%2?1:-1)*(R()<.5?1:-1),v:150+R()*60})}
    for(const i of [1,3])pist.push({y:b-(i+1)*152+26,h:100,side:R()<.5?-1:1,ph:R()*2.6});
    if(R()<.6)pist.push({y:b-5*152+26,h:100,side:R()<.5?-1:1,ph:R()*2.6});
    const ext=(p,tt)=>{const u=((tt+p.ph)%2.6+2.6)%2.6;return u<1.2?0:u<1.42?(u-1.2)/.22:u<2?1:1-(u-2)/.6};
    const rect=(p,tt)=>{const e=ext(p,tt)*340;return p.side<0?{x:OB.L-20,y:p.y,w:20+e,h:p.h}:{x:OB.R-e,y:p.y,w:e+20,h:p.h}};
    return{fl:[{x:OB.L,y:b-760,w:900,h:760}],belts,pist,
      drift(f){if(f.y<b-760||f.y>b)return 0;const q=this.belts.find(q=>f.y>=q.y&&f.y<q.y+q.h);return q?q.d*q.v:0},
      solids(fx,fy,tt){return this.pist.filter(p=>Math.abs(fy-p.y)<160).map(p=>rect(p,tt)).filter(r=>r.w>24)},
      hz(f,tt,z){for(const p of this.pist){const u=((tt+p.ph)%2.6+2.6)%2.6;if(u<1.2||u>1.5)continue;const r=rect(p,tt);if(obIn(f,r,FR))return{vx:-p.side*820,vy:(Math.random()-.5)*200,t:520}}return null},
      draw(t,tt){for(const q of this.belts){if(q.y>camY+H+40||q.y+q.h<camY-40)continue;ctx.fillStyle="#d8d8f4";ctx.fillRect(OB.L,q.y+8,900,q.h-16);ctx.fillStyle="#b8b8e8";
          const off=((tt*q.v*q.d)%60+60)%60;ctx.save();ctx.beginPath();ctx.rect(OB.L,q.y+8,900,q.h-16);ctx.clip();
          for(let x=OB.L-60+off;x<OB.R+60;x+=60){ctx.beginPath();const a=q.d>0?1:-1;ctx.moveTo(x-12*a,q.y+26);ctx.lineTo(x+12*a,q.y+q.h/2);ctx.lineTo(x-12*a,q.y+q.h-26);ctx.lineTo(x-24*a,q.y+q.h-26);ctx.lineTo(x,q.y+q.h/2);ctx.lineTo(x-24*a,q.y+26);ctx.closePath();ctx.fill()}ctx.restore();
          ctx.fillStyle="#4a4aa8";ctx.fillRect(OB.L,q.y+4,900,4);ctx.fillRect(OB.L,q.y+q.h-8,900,4)}
        for(const p of this.pist){const r=rect(p,tt),x0=p.side<0?OB.L-60:OB.R+10;ctx.fillStyle="#4a4a5a";roundRect(ctx,x0,p.y-10,50,p.h+20,10);ctx.fill();ctx.fillStyle="#ffcf3d";
          for(let k=0;k<4;k++)ctx.fillRect(x0+6,p.y+k*30,38,12);
          if(r.w>24){const ax=p.side<0?OB.L-10:OB.R+10,ex=p.side<0?r.x+r.w:r.x;ctx.fillStyle="#9a9aaa";ctx.fillRect(Math.min(ax,ex),p.y+p.h/2-10,Math.abs(ex-ax),20);
            const gx=p.side<0?ex-20:ex+20;ctx.fillStyle="#3a0a14";ctx.beginPath();ctx.ellipse(gx,p.y+p.h/2-14,36,46,0,0,7);ctx.fill();ctx.fillStyle="#ff3a4a";ctx.beginPath();ctx.ellipse(gx,p.y+p.h/2-16,32,42,0,0,7);ctx.fill();
            ctx.fillStyle="rgba(255,255,255,.5)";ctx.beginPath();ctx.ellipse(gx-10,p.y+p.h/2-34,10,14,0,0,7);ctx.fill()}}},
      bot(f){const d=this.drift(f);return{x:640-Math.sign(d)*70,y:b-790}}}}},
  // islands over the slime: hop the gaps, or ride a spring over the last big one (a thin plank is the slow way)
  jumps:{h:760,build(b,R){const fl=[],spr=[],path=[];let off=R()*120;const rows=[[b-180,b-90],[b-360,b-270],[b-540,b-450]];
    rows.forEach(([y0,y1],r)=>{off=clamp(off+(R()-.5)*240,0,120);const xs=[];for(let i=0;i<3;i++){const x=OB.L+off+i*310+10;fl.push({x,y:y0,w:190,h:y1-y0});xs.push(x+95)}path.push({y:(y0+y1)/2,xs});
      if(r===2)for(const x of xs)spr.push({x,y:(y0+y1)/2,r:30})});
    const pk=path[2].xs[Math.floor(R()*3)];fl.push({x:pk-23,y:b-760,w:46,h:230,plank:1});
    return{fl,spr,path,land:b-800,
      draw(t,tt){for(const s of this.spr){const sq=1+Math.sin(t*6+s.x)*.06;ctx.fillStyle="#2a1a3a";ctx.beginPath();ctx.ellipse(s.x,s.y+4,s.r+3,s.r*.6+3,0,0,7);ctx.fill();
          ctx.fillStyle="#9aa0b0";for(let k=0;k<3;k++){ctx.fillRect(s.x-s.r+6,s.y-4-k*6,s.r*2-12,3)}ctx.fillStyle="#ff4a8a";ctx.beginPath();ctx.ellipse(s.x,s.y-18*sq,s.r,s.r*.55,0,0,7);ctx.fill();
          ctx.fillStyle="#ffd0e4";ctx.beginPath();ctx.ellipse(s.x-6,s.y-22*sq,s.r*.5,s.r*.22,0,0,7);ctx.fill();outlined(ctx,"⬆",s.x,s.y-12,"#fff",16,FONT_D,3)}},
      bot(f,ai){const r=this.path.findIndex(p=>Math.abs(f.y-p.y)<50);if(r===2){const x=this.path[2].xs.sort((a,c)=>Math.abs(a-f.x)-Math.abs(c-f.x))[0];return{x,y:this.path[2].y}}
        const nxt=this.path.filter(p=>p.y<f.y-50).sort((a,c)=>c.y-a.y)[0];if(!nxt)return{x:f.x,y:b-820};const x=nxt.xs.sort((a,c)=>Math.abs(a-f.x)-Math.abs(c-f.x))[0];return{x,y:nxt.y}}}}}};

// door panel: a big "?" on the face
function obDoorDeco(q,z){const fy=q.y+q.h-z;ctx.fillStyle="#ffb020";ctx.fillRect(q.x+10,fy+8,q.w-20,z-16);ctx.fillStyle="#fff2c0";ctx.fillRect(q.x+14,fy+12,q.w-28,6);
  ctx.textAlign="center";outlined(ctx,"?",q.x+q.w/2,fy+z/2+12,"#fff",34,FONT_D,5);ctx.fillStyle="#a06a10";ctx.beginPath();ctx.arc(q.x+q.w-24,fy+z/2,5,0,7);ctx.fill()}
// a chunky tile with a side face
function obSlab(x,y,w,h,top,side,edge){ctx.fillStyle="rgba(0,0,0,.18)";roundRect(ctx,x+4,y+10,w,h+14,12);ctx.fill();ctx.fillStyle=side;roundRect(ctx,x,y+8,w,h+8,12);ctx.fill();
  ctx.fillStyle=top;roundRect(ctx,x,y,w,h,12);ctx.fill();ctx.strokeStyle=edge;ctx.lineWidth=4;roundRect(ctx,x+2,y+2,w-4,h-4,10);ctx.stroke()}
const obLocalBr=new Set(),obLocalTf=new Set();
function obBroken(){const s=G.ob,S=new Set(obLocalBr);if(s)for(const i of s.br)S.add(i);return S}
function obGone(q){const s=G.ob;return q.fake&&(obLocalTf.has(q.i)||(s&&s.tf.includes(q.i)))}

// ---------- the course ----------
// 5 parts, each one obstacle type built twice in a row (fresh layout the second time) so a part lasts a while
function obMap(R){const pool=Object.keys(OB_SECS),types=window.OB_FORCE?window.OB_FORCE.slice():[];while(types.length<5){const k=pool[Math.floor(R()*pool.length)];if(!types.includes(k))types.push(k)}
  const order=[],cont=[];for(const k of types.slice(0,5)){order.push(k,k);cont.push(0,1)}
  const PADS=cont.map(c=>c?50:OB.PAD),hs=order.map((k,i)=>PADS[i]+OB_SECS[k].h+OB.TOP),HT=OB.FIN+hs.reduce((a,c)=>a+c,0)+OB.START;
  const fl=[],walls=[],rocks=[],secs=[];let y=HT-OB.START;
  fl.push({x:OB.L,y,w:900,h:OB.START-30,th:"base",start:1});
  order.forEach((k,i)=>{const P=PADS[i],y1=y,b=y1-P,S=OB_SECS[k].build(b,R),top=b-OB_SECS[k].h;
    for(const q of [...(S.tiles||[]),...(S.doors||[])])q.i+=i*1000; // ids unique across the whole course
    fl.push({x:OB.L,y:b,w:900,h:P,th:k,pad:1});fl.push({x:OB.L,y:top-OB.TOP,w:900,h:OB.TOP,th:k,pad:1});
    for(const q of S.fl)fl.push(Object.assign({th:k},q));for(const w of S.walls||[])walls.push(w);for(const r of S.rocks||[])rocks.push(r);
    secs.push(Object.assign(S,{k,i,cont:cont[i],y0:top-OB.TOP,y1,cp:y1-P/2}));y=top-OB.TOP});
  const finY=y-OB.FIN;fl.push({x:OB.L,y:finY,w:900,h:OB.FIN,th:"base",fin:1});const line=finY+OB.FIN-110;
  walls.push({x:OB.L-6,y:line-8,w:40,h:24,z:150,top:"#ff6fb5",side:"#c0408a"},{x:OB.R-34,y:line-8,w:40,h:24,z:150,top:"#ff6fb5",side:"#c0408a"});
  const M={id:"obby",w:1280,h:HT,open:true,walls,rocks,bush:[],spots:[],noDark:1,void:"#ff5fae",ob:{fl,secs,line,startY:HT-OB.START,finY},
    spawn(){for(let t=0;t<40;t++){const x=OB.L+60+Math.random()*780,y=HT-OB.START+150+Math.random()*170;if(tdFree(M,x,y,FR+6))return{x:x-PW/2,y:y-PH+8}}return{x:640-PW/2,y:HT-200}},
    top(t){const tt=G.ph==="play"?obT():0;for(const sec of secs)if(sec.drawTop&&sec.y1>camY-200&&sec.y0<camY+H+200)sec.drawTop(t,tt)},
    floor(t){obSlime(t);for(const q of fl){if((q.cx!=null?q.cy+q.r:q.y+q.h)<camY-40||(q.cx!=null?q.cy-q.r:q.y)>camY+H+40)continue;obDrawFloor(q,t)}}};
  return M}
// pink slime with slow waves and bubbles
function obSlime(t){const x0=camX,y0=camY;ctx.fillStyle="#ff5fae";ctx.fillRect(x0-20,y0-20,W+40,H+40);
  ctx.fillStyle="rgba(255,255,255,.10)";for(let y=Math.floor(y0/70)*70;y<y0+H+70;y+=70){ctx.beginPath();for(let x=x0-40;x<=x0+W+40;x+=40){const yy=y+Math.sin(x*.012+t*1.6+y*.05)*10;x===x0-40?ctx.moveTo(x,yy):ctx.lineTo(x,yy)}ctx.lineTo(x0+W+40,y+26);ctx.lineTo(x0-40,y+26);ctx.closePath();ctx.fill()}
  for(let i=0;i<14;i++){const sx=((i*397+Math.floor(y0/700)*131)%W)+x0,ph=(t*.6+i*.37)%1,sy=y0+((i*251)%H),r=4+ph*10;ctx.strokeStyle=`rgba(255,220,240,${.7*(1-ph)})`;ctx.lineWidth=2;ctx.beginPath();ctx.arc(sx,sy,r,0,7);ctx.stroke()}}
function obDrawFloor(q,t){const T=OB_TH[q.th]||OB_TH.base;
  if(q.cx!=null){ctx.fillStyle="rgba(0,0,0,.16)";ctx.beginPath();ctx.ellipse(q.cx+6,q.cy+26,q.r,q.r,0,0,7);ctx.fill();ctx.fillStyle=T.side;ctx.beginPath();ctx.ellipse(q.cx,q.cy+18,q.r,q.r,0,0,7);ctx.fill();
    ctx.fillStyle=T.top;ctx.beginPath();ctx.arc(q.cx,q.cy,q.r,0,7);ctx.fill();ctx.strokeStyle=T.edge;ctx.lineWidth=8;ctx.beginPath();ctx.arc(q.cx,q.cy,q.r-4,0,7);ctx.stroke();
    ctx.strokeStyle=T.tint;ctx.lineWidth=26;for(let r=60;r<q.r-30;r+=70){ctx.beginPath();ctx.arc(q.cx,q.cy,r,0,7);ctx.stroke()}return}
  ctx.fillStyle="rgba(0,0,0,.16)";ctx.fillRect(q.x+6,q.y+q.h,q.w,26);ctx.fillStyle=T.side;ctx.fillRect(q.x,q.y+q.h-2,q.w,20);
  ctx.fillStyle=T.top;ctx.fillRect(q.x,q.y,q.w,q.h);ctx.fillStyle=T.tint;for(let yy=q.y;yy<q.y+q.h;yy+=60)for(let xx=q.x+((yy-q.y)/60%2)*60;xx<q.x+q.w;xx+=120)ctx.fillRect(xx,yy,Math.min(60,q.x+q.w-xx),Math.min(60,q.y+q.h-yy));
  ctx.fillStyle=T.edge;ctx.fillRect(q.x,q.y,6,q.h);ctx.fillRect(q.x+q.w-6,q.y,6,q.h);
  if(q.pad){ctx.fillStyle=T.tint.replace(/[\d.]+\)$/,".35)");for(let x=q.x+60;x<q.x+q.w-40;x+=150){ctx.beginPath();ctx.moveTo(x,q.y+q.h/2+14);ctx.lineTo(x+20,q.y+q.h/2-8);ctx.lineTo(x+40,q.y+q.h/2+14);ctx.lineTo(x+30,q.y+q.h/2+14);ctx.lineTo(x+20,q.y+q.h/2+2);ctx.lineTo(x+10,q.y+q.h/2+14);ctx.closePath();ctx.fill()}}
  if(q.plank){ctx.fillStyle="#c89a5a";ctx.fillRect(q.x,q.y,q.w,q.h);ctx.fillStyle="rgba(0,0,0,.15)";for(let yy=q.y;yy<q.y+q.h;yy+=28)ctx.fillRect(q.x,yy,q.w,3)}
  if(q.start){ctx.textAlign="center";ctx.globalAlpha=.18;outlined(ctx,"START",640,q.y+90,"#ff6fb5",80,FONT_D,0);ctx.globalAlpha=1}
  if(q.fin){const line=tdMap().ob.line;for(let x=OB.L;x<OB.R;x+=30)for(let k=0;k<2;k++){ctx.fillStyle=((x-OB.L)/30+k)%2?"#222":"#fff";ctx.fillRect(x,line+k*15,30,15)}}}
// is there ground under this point? (a little forgiving at the edges)
function obFloorAt(f,tt){const M=tdMap(),o=M.ob;if(!o)return true;for(const s of o.secs)if(s.voidAt&&s.voidAt(f,tt))return false;for(const s of o.secs)if(s.floorAt){const v=s.floorAt(f,tt);if(v!==undefined&&v)return true}
  for(const q of o.fl)if(obIn(f,q,7))return true;return false}
// still standing if the centre or a decent part of the foot circle has ground under it
function obGround(f,tt){if(obFloorAt(f,tt))return true;let n=0;for(let k=0;k<8;k++){const a=k*Math.PI/4;if(obFloorAt({x:f.x+Math.cos(a)*15,y:f.y+Math.sin(a)*11},tt)&&++n>=2)return true}return false}
function obSecAt(y){const o=tdMap().ob;return o&&o.secs.find(s=>y<=s.y1&&y>s.y0)}
function obProg(y){const o=tdMap().ob;return clamp((o.startY-y)/(o.startY-o.line),0,1)}
function obOver(s){const ps=allPeers(),fin=s.fin.filter(p=>ps.includes(p)),rest=ps.filter(p=>!fin.includes(p)).sort((a,c)=>(ffeet(a)?.y??1e9)-(ffeet(c)?.y??1e9));
  const L=[...fin.map((p,i)=>({n:peerName(p),v:`🏁 ${i+1}등 · ${(s.ft[p]/1000).toFixed(1)}초${s.fl[p]?` · 풍덩 ${s.fl[p]}`:""}`})),...rest.map(p=>({n:peerName(p),v:`${Math.round(obProg(ffeet(p)?.y??1e9)*100)}% 지점${s.fl[p]?` · 풍덩 ${s.fl[p]}`:""}`}))];
  hostEnd(L,fin.length?`🏁 ${peerName(fin[0])} 1등 골인!`:"🏁 아무도 골인 못 함!")}

addMode("obby",{name:"우당탕 레이스",icon:"🏁",desc:"빙글 막대·가짜 문·사라지는 발판! 장애물 코스 1등 하기 (탑다운)",min:1,opts:[],
  keys:["🏁 위로 달려 결승선까지! Space 점프 (막대·공도 넘어감) · ",{k:"grab"}," 다이브 · ",{k:"shove"}," 밀치기"]},{key:"ob",td:true,
  cfg:{spd:.82,get slide(){return!!me._obIce}},
  make(R){return obMap(R)},arena(){return tdMap()},
  start(){G.ob={fin:[],ft:{},br:[],tf:[],ok:[],hx:{},fl:{},cut:0,fx:null};obLocalBr.clear();obLocalTf.clear()},
  host(){const s=G.ob;if(!s||Date.now()<G.st)return;const now=Date.now(),ps=allPeers(),M=tdMap(),tt=obT();
    // tiles somebody stood on and didn't drop through get footprints
    for(const p of ps){const f=ffeet(p);if(!f)continue;const sec=obSecAt(f.y);if(sec&&sec.k==="tiptoe"){const q=sec.tiles.find(q=>obIn(f,q,-12));if(q&&!q.fake&&!s.ok.includes(q.i))s.ok.push(q.i)}}
    if(ps.length&&ps.every(p=>s.fin.includes(p)))return obOver(s);
    if(s.cut&&now>=s.cut)return obOver(s)},
  timeup(){if(G.ob)obOver(G.ob)},
  on(topic,from,d){const s=G.ob,now=Date.now();if(!s||now<G.st)return;
    if(topic==="obd"){const i=d.i|0;if(!s.br.includes(i)){s.br.push(i);s.fx={k:"door",i,at:now,t:from}}}
    if(topic==="obt"){const i=d.i|0;if(!s.tf.includes(i))s.tf.push(i)}
    if(topic==="obh"){const i=d.i|0;s.hx=s.hx||{};if(!s.hx[i])s.hx[i]=now}
    if(topic==="obx"){s.fl[from]=(s.fl[from]|0)+1;s.fx={k:"fall",x:d.x|0,y:d.y|0,at:now,t:from}}
    if(topic==="obf"){if(s.fin.includes(from))return;const f=ffeet(from);if(!f||f.y>tdMap().ob.line+40)return;s.fin.push(from);s.ft[from]=now-G.st;s.fx={k:"fin",t:from,n:s.fin.length,at:now};
      if(s.fin.length===1&&allPeers().length>1)s.cut=now+OB.CUT}},
  lock(now){const s=G.ob;return!!(s&&(s.fin.includes(myPeer)&&false||me._obFallT||me._obFly))},
  solids(fx,fy){const M=tdMap(),tt=obT(),out=[];for(const s of M.ob.secs)if(s.solids&&fy>s.y0-200&&fy<s.y1+200)out.push(...s.solids(fx,fy,tt));return out},
  tick(dt,now){const s=G.ob,M=tdMap();if(!s||!M.ob)return;obEvents(s);
    if(me._obR!==G.r){me._obR=G.r;me._obCp=null;me._obFallT=0;me._obFly=null;me._obInv=0;me._obSec=-1;me._obCr=null}
    if(!playing()||s.fin.includes(myPeer))return;
    const tt=obT(),pn=performance.now();let f=feet(me.x,me.y);
    // spring flight
    if(me._obFly){const F=me._obFly,u=clamp((pn-F.t0)/F.d,0,1);me.x=F.x-PW/2;me.y=F.y0+(F.y1-F.y0)*u-PH+8;me.z=Math.sin(u*Math.PI)*150;me.vz=0;me.vx=me.vy=0;if(u>=1){me._obFly=null;me.z=0;if(typeof sfx==="function")sfx("land",.6)}return}
    // falling: a short "whoa" then back to the checkpoint
    if(me._obFallT){me.vx*=.9;me.vy*=.9;if(pn-me._obFallT>820){me._obFallT=0;const cp=me._obCp??M.ob.startY+150,x=OB.L+90+Math.random()*720;me.x=x-PW/2;me.y=cp-PH+8;me.vx=me.vy=0;me.z=me.vz=0;me.s="ok";me._obInv=pn+1300;
        if(typeof sfx==="function")sfx("land",.5)}return}
    const sec=obSecAt(f.y);
    if(sec&&sec.i!==me._obSec&&f.y<sec.y1-10){me._obSec=sec.i;me._obCp=sec.cp;if(!BOT&&!sec.cont)me._obBan={n:OB_NAME[sec.k],at:pn}}
    // belts, wind, spinning discs, moving platforms
    me._obIce=!!(sec&&sec.ice&&f.y<sec.y1-OB.PAD&&f.y>sec.y0+OB.TOP);
    if(sec&&sec.drift&&(me.z||0)<=0){me.x+=sec.drift(f,tt)*dt}
    if(sec&&sec.carry&&(me.z||0)<=0){me.x+=sec.carry(f,tt)*dt}
    if(sec&&sec.spin&&(me.z||0)<=0){const g=sec.spin(f,dt);if(g){me.x+=g.dx;me.y+=g.dy}}
    if(sec&&sec.step&&(me.z||0)<=0)sec.step(f,tt);
    // hazards knock you about
    if(sec&&sec.hz&&pn>(me._obInv||0)&&me.s!=="tumble"){const k=sec.hz(f,tt,me.z||0);if(k){me.vx=clamp(k.vx,-1300,1300);me.vy=clamp(k.vy,-1300,1300);me.s="tumble";me.until=pn+k.t;me.dashEnd=0;
        if(k.px!=null){me.x=k.px-PW/2;me.y=k.py-PH+8}if(typeof sfx==="function")sfx("stomp",.55);if(Math.random()<.5)popup(f.x,f.y-50,["꽈당!","으앗!","퍽!"][Math.floor(Math.random()*3)],"#fff");pushPresence(true)}}
    f=feet(me.x,me.y);
    // springs
    if(sec&&sec.spr&&(me.z||0)<=0)for(const q of sec.spr)if(Math.hypot(f.x-q.x,f.y-q.y)<q.r){me._obFly={t0:pn,d:900,x:f.x,y0:f.y,y1:sec.land};if(typeof sfx==="function")sfx("power",.7);popup(f.x,f.y-50,"슝~!","#ff6fb5");break}
    // doors: run into a real one and it bursts
    if(sec&&sec.doors){const br=obBroken();for(const d of sec.doors){if(br.has(d.i))continue;if(f.x>d.x-4&&f.x<d.x+d.w+4&&f.y>d.y&&f.y<d.y+d.h+FR+6){
          if(d.real){obLocalBr.add(d.i);toHost("obd",{i:d.i});if(typeof sfx==="function")sfx("boom",.4);for(let k=0;k<14;k++)fx.push({kind:"spark",x:d.x+Math.random()*d.w,y:d.y,vx:(Math.random()-.5)*300,vy:-100-Math.random()*300,g:700,t:0,life:.7,color:"#ffb020"})}
          else if(me.vy<-40&&pn-(me._obBonk||0)>700){me._obBonk=pn;popup(f.x,f.y-50,"가짜 문!","#ff5a6e");if(typeof sfx==="function")sfx("stomp",.35)}}}}
    // fake tiles crack, then drop
    if(sec&&sec.tiles&&(me.z||0)<=0){const q=sec.tiles.find(q=>obIn(f,q));if(q&&q.fake&&!obGone(q)){if(!me._obCr||me._obCr.i!==q.i)me._obCr={i:q.i,at:pn};else if(pn-me._obCr.at>220){obLocalTf.add(q.i);toHost("obt",{i:q.i});me._obCr=null;if(typeof sfx==="function")sfx("stomp",.4)}}}
    // over the slime? whoops
    if((me.z||0)<=0&&!obGround(f,tt)){me._obFallT=pn;me.fa=Date.now();me.s="ok";me._obIce=false;toHost("obx",{x:f.x,y:f.y});if(typeof sfx==="function")sfx("fall",.7);popup(f.x,f.y-50,"으아아~","#fff");return}
    if(f.y<M.ob.line&&me._obSec===M.ob.secs.length-1&&pn-(me._obFq||0)>600){me._obFq=pn;toHost("obf",{})}},
  round(){const M=tdMap();if(M.ob)placeMe(M.spawn())},
  deco(t){const M=tdMap(),s=G.ob;if(!M.ob)return;const tt=G.ph==="play"?obT():0;
    for(const sec of M.ob.secs){if(sec.y1<camY-100||sec.y0>camY+H+100)continue;if(sec.draw)sec.draw(t,tt);if(sec.cont)continue;
      // the section's sign on its first pad
      const y=sec.y1-OB.PAD+18,T=OB_TH[sec.k];ctx.textAlign="center";ctx.font=`22px ${FONT_D}`;const w=ctx.measureText(OB_NAME[sec.k]).width+40;
      ctx.fillStyle=T.side;roundRect(ctx,640-w/2,y+4,w,40,14);ctx.fill();ctx.fillStyle=T.edge;roundRect(ctx,640-w/2,y,w,40,14);ctx.fill();outlined(ctx,OB_NAME[sec.k],640,y+28,"#fff",20,FONT_D,4)}
    // splashes
    const e=s&&s.fx;if(e&&e.k==="fall"&&Date.now()-e.at<900){const u=(Date.now()-e.at)/900;ctx.strokeStyle=`rgba(255,255,255,${1-u})`;ctx.lineWidth=5;for(const k of [1,.6]){ctx.beginPath();ctx.ellipse(e.x,e.y,20+u*70*k,8+u*26*k,0,0,7);ctx.stroke()}}
    // finish arch banner
    const line=M.ob.line;if(line>camY-200&&line<camY+H+200){ctx.fillStyle="#c0408a";roundRect(ctx,OB.L-6,line-200,OB.R-OB.L+12,52,16);ctx.fill();ctx.fillStyle="#ff6fb5";roundRect(ctx,OB.L-6,line-206,OB.R-OB.L+12,48,16);ctx.fill();
      ctx.textAlign="center";outlined(ctx,"🏁  FINISH  🏁",640,line-170,"#fff",30,FONT_D,6);for(let i=0;i<9;i++){const x=OB.L+40+i*105;ctx.fillStyle=["#ffcf3d","#5ad0ff","#7ad05a"][i%3];ctx.beginPath();ctx.moveTo(x,line-158);ctx.lineTo(x+30,line-158);ctx.lineTo(x+15,line-132);ctx.closePath();ctx.fill()}}},
  above(c){const s=G.ob;if(!s)return;const n=s.fin.indexOf(c.peer);if(n>=0){ctx.textAlign="center";outlined(ctx,n===0?"👑":`${n+1}등`,c.gx+PW/2,c.gy-c.z-40,"#ffcf3d",n===0?26:18,FONT_D,4)}
    if(c.peer===myPeer&&performance.now()<(me._obInv||0)&&Math.floor(performance.now()/90)%2){ctx.fillStyle="rgba(255,255,255,.5)";ctx.beginPath();ctx.ellipse(c.gx+PW/2,c.gy+PH-8,26,10,0,0,7);ctx.fill()}},
  overlay(){const s=G.ob,M=tdMap();if(!s||!M.ob)return;const now=Date.now(),ps=allPeers();
    // everyone's progress up the course
    const bx=W-34,y0=120,y1=H-120;ctx.fillStyle="rgba(18,13,34,.7)";roundRect(ctx,bx-10,y0-14,20,y1-y0+28,10);ctx.fill();
    for(const sec of M.ob.secs){if(sec.cont)continue;const u=obProg(sec.y1);ctx.fillStyle=OB_TH[sec.k].edge;ctx.fillRect(bx-6,y1-(y1-y0)*u-3,12,6)}
    ctx.textAlign="center";ctx.font=`18px ${FONT_D}`;ctx.fillText("🏁",bx,y0-20);
    const rows=ps.map(p=>({p,u:s.fin.includes(p)?1:obProg(ffeet(p)?.y??1e9)})).sort((a,c)=>a.u-c.u);
    for(const r of rows){const y=y1-(y1-y0)*r.u,mine=r.p===myPeer;ctx.fillStyle="#000";ctx.beginPath();ctx.arc(bx,y,mine?10:7,0,7);ctx.fill();ctx.fillStyle=mine?"#ffcf3d":peerColor(r.p);ctx.beginPath();ctx.arc(bx,y,mine?8:5.5,0,7);ctx.fill()}
    // my place
    const order=ps.slice().sort((a,c)=>{const fa=s.fin.indexOf(a),fc=s.fin.indexOf(c);if(fa>=0||fc>=0)return(fa<0?99:fa)-(fc<0?99:fc);return(ffeet(a)?.y??1e9)-(ffeet(c)?.y??1e9)}),place=order.indexOf(myPeer)+1,fin=s.fin.indexOf(myPeer);
    ctx.textAlign="left";outlined(ctx,fin>=0?`🏆 ${fin+1}등 골인!`:`${place}등 / ${ps.length}명`,20,40,fin>=0?"#ffcf3d":"#fff",fin>=0?28:26,FONT_D,6);
    outlined(ctx,`${Math.round((fin>=0?1:obProg(feet(me.x,me.y).y))*100)}% · 골인 ${s.fin.length}명`,20,68,"#f4eefc",16,FONT_B,4);
    if(s.cut){const l=Math.max(0,s.cut-now);ctx.textAlign="center";outlined(ctx,`⏱ 결승 마감 ${Math.ceil(l/1000)}초`,W/2,44,l<8000&&Math.floor(now/250)%2?"#ff5a6e":"#ffcf3d",28,FONT_D,6)}
    const bn=me._obBan,pn=performance.now();if(bn&&pn-bn.at<2200){const u=(pn-bn.at)/2200,a=u<.15?u/.15:u>.75?(1-u)/.25:1;ctx.globalAlpha=a;ctx.textAlign="center";outlined(ctx,bn.n,W/2,H/2-150,"#fff",42,FONT_D,8);ctx.globalAlpha=1}
    const fx2=me._obFin;if(fx2&&pn-fx2.at<2600){ctx.textAlign="center";outlined(ctx,fx2.n===1?"👑 1등 골인!!":`🏁 ${fx2.n}등 골인!`,W/2,H/2-60,"#ffcf3d",54,FONT_D,9)}
    if(fin>=0)hint("🎉 골인! 다른 사람들 구경하는 중");else hint(["🏁 위로! Space 점프 · ",{k:"grab"}," 다이브 · 떨어지면 체크포인트부터"])}});
function obEvents(s){const e=s.fx;if(!e||e.at===me._obfx)return;me._obfx=e.at;if(BOT)return;
  if(e.k==="fin"){if(e.t===myPeer){me._obFin={n:e.n,at:performance.now()};const f=feet(me.x,me.y);for(let i=0;i<60;i++){const a=Math.random()*Math.PI*2,v=200+Math.random()*500;fx.push({kind:"spark",x:f.x,y:f.y-30,vx:Math.cos(a)*v,vy:Math.sin(a)*v-300,g:600,t:0,life:1.4,color:["#ffcf3d","#ff6fb5","#5ad0ff","#7ad05a","#fff"][i%5]})}if(typeof sfx==="function")sfx("coin",1)}
    else{toast(`🏁 ${peerName(e.t)} ${e.n}등 골인!`);if(typeof sfx==="function")sfx("coin",.4)}}
  else if(e.k==="door"&&typeof sfx==="function"&&e.t!==myPeer)sfx("boom",.2)}
if(typeof HARD_CAP!=="undefined")HARD_CAP.obby=240;
(function(){const g=MODE_GROUPS.find(g=>g[1].includes("maze"));if(g&&!g[1].includes("obby"))g[1].push("obby");if(typeof PARTY_MODES!=="undefined"&&!PARTY_MODES.includes("obby"))PARTY_MODES.push("obby")})();

// ---------- bots: follow each section's own route, hop over gaps and anything about to hit them ----------
if(typeof botAI==="function")botAI("obby",(b,k,dt,now)=>{const s=G.ob,M=tdMap();if(!s||!M.ob||!playing()||s.fin.includes(myPeer)||me._obFallT||me._obFly){tdJoy={x:0,y:0};return}
  if((me.z||0)>0){const a0=aiOf(b);if(a0.aj)tdJoy=a0.aj;return} // committed to the jump: keep the same direction in the air
  const ai=aiOf(b),f=feet(me.x,me.y),tt=obT(),sec=obSecAt(f.y);if(ai.r!==G.r){ai.r=G.r;for(const key of Object.keys(ai))if(/^(d\d|fk|tt|tr|lx|vis|at|go|t0|dead|atT)$/.test(key)||/^d\d/.test(key))delete ai[key]}
  let tg=sec&&sec.bot?sec.bot(f,ai,k,tt):{x:640,y:f.y-200};if(!sec&&f.y>M.ob.startY-10)tg={x:clamp(f.x,OB.L+120,OB.R-120),y:M.ob.startY-300};
  if(f.y<M.ob.line+200)tg={x:640,y:M.ob.line-60};
  // a little wobble so they don't all run the same line
  // on the section's top pad: done with it, keep climbing into the next one
  if(sec&&f.y<sec.y0+OB.TOP+4)tg={x:clamp(f.x,OB.L+150,OB.R-150),y:sec.y0-80};
  // reached the section's own target with nothing left to do: keep climbing into the next one
  if(Math.hypot(tg.x-f.x,tg.y-f.y)<26&&sec&&!tg.joy&&tg.y<sec.y0+OB.TOP+30)tg={x:clamp(f.x,OB.L+150,OB.R-150),y:Math.min(tg.y,sec.y0-80)};
  ai.lbl=`${sec?sec.k:'-'}→${Math.round(tg.x)},${Math.round(tg.y)}`;
  const wob=sec&&(sec.k==='tiptoe'||sec.k==='blink')?0:Math.sin(performance.now()/700+aiHash(b.id)%7)*18*(1.2-k.s);
  const dx=tg.x+wob-f.x,dy=tg.y-f.y,l=Math.hypot(dx,dy)||1;tdJoy=tg.joy?tg.joy:l<10?{x:0,y:0}:{x:dx/l,y:dy/l};
  ai.aj=tdJoy;if(me.s!=="ok"||(me.z||0)>0)return;
  // hop: the ground ends just ahead, or something is about to hit me
  const ahead={x:f.x+tdJoy.x*44,y:f.y+tdJoy.y*44},gap=!(sec&&(sec.k==='tiptoe'||sec.k==='blink'||sec.noGap))&&!obFloorAt(ahead,tt)&&obFloorAt({x:f.x+tdJoy.x*170,y:f.y+tdJoy.y*170},tt+.5);
  let danger=false;if(sec&&sec.hz&&Math.random()<.35+.6*k.s)danger=!!sec.hz(f,tt+.16,0)||!!sec.hz(ahead,tt+.12,0);
  if(gap||tg.j||(danger&&!(sec.k==="conv")))jumpQueued=true;
  if(!gap&&!tg.j&&!tg.joy&&!obFloorAt(ahead,tt)){tdJoy={x:tdJoy.x*.2,y:Math.sign(dy)*.2}} // don't walk off an edge with nothing to land on
  else if(sec&&sec.k==="conv"&&danger)tdJoy={x:(640-f.x)/Math.max(1,Math.abs(640-f.x)),y:-.3};
  ai.aj=tdJoy});
