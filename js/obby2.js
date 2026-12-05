"use strict";
// ---------- 🏁 우당탕 레이스: more sections (each race picks 7 of all of them, so most races have something you haven't seen) ----------
Object.assign(OB_TH,{
  hammer:{top:"#fff8f0",edge:"#c87a3a",side:"#8a4a1a",tint:"rgba(200,122,58,.10)"},
  disc:{top:"#f6f0ff",edge:"#9a6aff",side:"#5a3aa8",tint:"rgba(154,106,255,.12)"},
  ice:{top:"#e6f7ff",edge:"#7ad0ff",side:"#3a90c0",tint:"rgba(255,255,255,.35)"},
  laser:{top:"#f0f0f6",edge:"#ff4a6a",side:"#902a3e",tint:"rgba(40,40,70,.06)"},
  hexfall:{top:"#fffaf0",edge:"#ffa02e",side:"#b0661a",tint:"rgba(255,160,46,.10)"},
  wind:{top:"#f2fff8",edge:"#3ac48a",side:"#1e8a5c",tint:"rgba(58,196,138,.10)"},
  ferry:{top:"#fff2f8",edge:"#ff6fb5",side:"#b03a7a",tint:"rgba(255,111,181,.10)"},
  bombs:{top:"#f8f4ee",edge:"#5a5a6a",side:"#2e2e3a",tint:"rgba(90,90,106,.08)"},
  pinball:{top:"#f2f6ff",edge:"#4a7aff",side:"#2a4aa8",tint:"rgba(74,122,255,.10)"},
  sway:{top:"#fffbe6",edge:"#e8c030",side:"#a0801a",tint:"rgba(232,192,48,.12)"}});
Object.assign(OB_NAME,{hammer:"🔨 망치 회랑",disc:"💿 빙글빙글 원판",ice:"🧊 꽁꽁 빙판",laser:"🔴 레이저 쓸기",hexfall:"🍪 부서지는 바닥",wind:"🌬️ 돌풍 다리",
  ferry:"🛸 움직이는 발판",bombs:"💣 폭탄 비",pinball:"🎱 핀볼 범퍼",sway:"🌉 흔들 다리"});
const obHash=(a,b)=>{const x=Math.sin(a*127.1+b*311.7)*43758.5453;return x-Math.floor(x)};
// a row of slime holes with a couple of gaps to get through
function obHoleRow(R,y,h,gapW,n){const gaps=[];for(let t=0;t<40&&gaps.length<n;t++){const g=OB.L+gapW/2+40+R()*(900-gapW-80);if(gaps.every(q=>Math.abs(q-g)>gapW+160))gaps.push(g)}gaps.sort((a,c)=>a-c);
  const holes=[];let x=OB.L;for(const g of gaps){if(g-gapW/2-x>40)holes.push({x,y,w:g-gapW/2-x,h});x=g+gapW/2}if(OB.R-x>40)holes.push({x,y,w:OB.R-x,h});return{y,h,gaps,holes}}
function obDrawHole(q,t,edge){ctx.fillStyle="#ff5fae";roundRect(ctx,q.x,q.y,q.w,q.h,14);ctx.fill();ctx.fillStyle="rgba(255,255,255,.14)";ctx.fillRect(q.x+10,q.y+q.h*.35+Math.sin(t*2+q.x)*4,q.w-20,6);
  ctx.strokeStyle=edge;ctx.lineWidth=5;roundRect(ctx,q.x,q.y,q.w,q.h,14);ctx.stroke();ctx.fillStyle="rgba(0,0,0,.18)";ctx.fillRect(q.x+6,q.y+4,q.w-12,10)}
// the gap of the next hole row above me
function obGapBot(rows,f,top){const row=rows.filter(r=>r.y+r.h<f.y+4&&r.y>f.y-320).sort((a,c)=>c.y-a.y)[0];if(!row)return{x:clamp(f.x,OB.L+150,OB.R-150),y:top};
  const g=row.gaps.slice().sort((a,c)=>Math.abs(a-f.x)-Math.abs(c-f.x))[0];return f.y>row.y+row.h+30&&Math.abs(f.x-g)>30?{x:g,y:row.y+row.h+34}:{x:g,y:row.y-50}}

Object.assign(OB_SECS,{
  // big mallets swing across a narrow walkway: time your dash between them
  hammer:{h:760,build(b,R){const bw=300,hs=[];for(let i=0;i<4;i++)hs.push({y:b-120-i*175,ph:R()*7,w:1.5+R()*.7,A:205});
    const head=(h,tt)=>({x:640+Math.sin(tt*h.w+h.ph)*h.A,y:h.y,v:Math.cos(tt*h.w+h.ph)*h.A*h.w});
    return{fl:[{x:640-bw/2,y:b-760,w:bw,h:760}],hs,noGap:1,
      hz(f,tt,z){if(z>46)return null;for(const h of this.hs){const p=head(h,tt),d=Math.hypot(f.x-p.x,f.y-p.y);if(d>FR+36)continue;const sg=Math.sign(p.v)||1;
          return{vx:sg*(650+Math.abs(p.v)*.9),vy:(f.y-p.y)*4,t:650,px:p.x+sg*(FR+38),py:f.y}}return null},
      draw(t,tt){for(const h of this.hs){const p=head(h,tt);ctx.fillStyle="rgba(0,0,0,.2)";ctx.beginPath();ctx.ellipse(p.x,p.y+14,46,14,0,0,7);ctx.fill()}},
      drawTop(t,tt){for(const h of this.hs){const p=head(h,tt);if(p.y<camY-200||p.y>camY+H+200)continue;
          ctx.strokeStyle="#5a3a1a";ctx.lineWidth=12;ctx.beginPath();ctx.moveTo(640,p.y-170);ctx.lineTo(p.x,p.y-46);ctx.stroke();ctx.fillStyle="#3a2a1a";ctx.beginPath();ctx.arc(640,p.y-170,12,0,7);ctx.fill();
          ctx.save();ctx.translate(p.x,p.y-34);ctx.rotate(-p.v/1400);ctx.fillStyle="#2a1a10";roundRect(ctx,-52,-34,104,68,14);ctx.fill();
          const g=ctx.createLinearGradient(0,-30,0,30);g.addColorStop(0,"#d8955a");g.addColorStop(1,"#8a5226");ctx.fillStyle=g;roundRect(ctx,-48,-30,96,60,12);ctx.fill();
          ctx.fillStyle="#c0c4d0";ctx.fillRect(-48,-30,14,60);ctx.fillRect(34,-30,14,60);ctx.fillStyle="rgba(255,255,255,.3)";ctx.fillRect(-30,-24,60,6);ctx.restore()}},
      bot(f,ai,k,tt){const h=this.hs.filter(h=>h.y<f.y-10&&h.y>f.y-210).sort((a,c)=>c.y-a.y)[0];if(!h)return{x:640,y:b-800};
        const p=head(h,tt+.45),p2=head(h,tt+.2);if(Math.abs(p.x-640)<140||Math.abs(p2.x-640)<120)return{x:640,y:Math.max(f.y,h.y+110)};return{x:640,y:h.y-90}}}}},
  // two big spinning discs that carry you round, with bumper pegs riding on them
  disc:{h:760,build(b,R){const sg=R()<.5?-1:1,D=[{cx:640,cy:b-200,r:190,w:1.15*sg},{cx:640,cy:b-570,r:190,w:-1.3*sg}],a0=R()*7;
    const pegs=(tt)=>{const P=[];for(const d of D)for(let i=0;i<3;i++){const a=a0+d.w*tt+i*Math.PI*2/3;P.push({x:d.cx+Math.cos(a)*118,y:d.cy+Math.sin(a)*118,d})}return P};
    return{fl:[{x:580,y:b-40,w:120,h:40},D[0],{x:580,y:b-410,w:120,h:60},D[1],{x:580,y:b-780,w:120,h:40}],D,pegs,
      spin(f,dt){for(const d of this.D){const dx=f.x-d.cx,dy=f.y-d.cy;if(Math.hypot(dx,dy)>d.r)continue;const a=d.w*dt,c=Math.cos(a),s=Math.sin(a);return{dx:dx*c-dy*s-dx,dy:dx*s+dy*c-dy}}return null},
      hz(f,tt,z){if(z>30)return null;for(const p of pegs(tt)){const d=Math.hypot(f.x-p.x,f.y-p.y);if(d>FR+22)continue;const nx=(f.x-p.x)/(d||1),ny=(f.y-p.y)/(d||1);return{vx:nx*700,vy:ny*700,t:420,px:p.x+nx*(FR+24),py:p.y+ny*(FR+24)}}return null},
      draw(t,tt){for(const d of this.D){ctx.save();ctx.translate(d.cx,d.cy);ctx.rotate(d.w*tt);for(let i=0;i<8;i++){ctx.fillStyle=i%2?"rgba(154,106,255,.16)":"rgba(255,255,255,0)";ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,d.r-8,i*Math.PI/4,(i+1)*Math.PI/4);ctx.closePath();ctx.fill()}
          ctx.fillStyle="#5a3aa8";ctx.beginPath();ctx.arc(0,0,22,0,7);ctx.fill();ctx.fillStyle="#ffcf3d";ctx.beginPath();ctx.arc(0,0,14,0,7);ctx.fill();ctx.restore()}
        for(const p of pegs(tt)){ctx.fillStyle="rgba(0,0,0,.2)";ctx.beginPath();ctx.ellipse(p.x+4,p.y+8,20,8,0,0,7);ctx.fill();ctx.fillStyle="#2a1040";ctx.beginPath();ctx.arc(p.x,p.y-10,21,0,7);ctx.fill();
          ctx.fillStyle="#ff4fa0";ctx.beginPath();ctx.arc(p.x,p.y-12,18,0,7);ctx.fill();ctx.fillStyle="#ffd0e8";ctx.beginPath();ctx.arc(p.x-5,p.y-17,6,0,7);ctx.fill()}},
      bot(f){const d=this.D.find(d=>Math.hypot(f.x-d.cx,f.y-d.cy)<d.r+6);if(d===this.D[0])return{x:640,y:b-395};if(d===this.D[1])return{x:640,y:b-790};return{x:640,y:f.y>b-200?b-150:b-520}}}}},
  // ice: you keep sliding. Rows of slime holes with only a couple of gaps
  ice:{h:720,build(b,R){const rows=[];for(let i=0;i<4;i++)rows.push(obHoleRow(R,b-150-i*165,70,170,2));
    return{fl:[{x:OB.L,y:b-720,w:900,h:720}],rows,ice:1,noGap:1,
      voidAt(f){if(f.y<b-720||f.y>b)return false;for(const r of this.rows)for(const q of r.holes)if(obIn(f,q))return true;return false},
      draw(t){ctx.strokeStyle="rgba(255,255,255,.7)";ctx.lineWidth=3;for(let i=0;i<14;i++){const x=OB.L+40+((i*173)%820),y=b-40-((i*269)%660);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+34,y-14);ctx.stroke()}
        for(const r of this.rows)for(const q of r.holes)obDrawHole(q,t,"#bfeaff")},
      bot(f){return obGapBot(this.rows,f,b-760)}}}},
  // red lasers sweep up and down (and one side to side): hop over them
  laser:{h:700,build(b,R){const hz=[];for(let i=0;i<3;i++)hz.push({w:.8+R()*.6,ph:R()*7});const v={w:.7+R()*.4,ph:R()*7};const top=b-700;
    const ly=(q,tt)=>top+40+(Math.sin(tt*q.w+q.ph)+1)/2*620,vy=(q,tt)=>Math.cos(tt*q.w+q.ph)*q.w*310,lx=tt=>640+Math.sin(tt*v.w+v.ph)*420;
    return{fl:[{x:OB.L,y:top,w:900,h:700}],
      hz(f,tt,z){if(z>18)return null;for(const q of hz){const y=ly(q,tt);if(Math.abs(f.y-y)<9)return{vx:(Math.random()-.5)*200,vy:Math.sign(vy(q,tt)||1)*560,t:480}}
        const x=lx(tt);if(Math.abs(f.x-x)<9&&f.y>top&&f.y<b)return{vx:Math.sign(Math.cos(tt*v.w+v.ph)||1)*560,vy:120,t:480};return null},
      draw(t,tt){const glow=(x1,y1,x2,y2)=>{ctx.strokeStyle="rgba(255,60,90,.25)";ctx.lineWidth=16;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.strokeStyle="#ff3a5a";ctx.lineWidth=5;ctx.stroke();ctx.strokeStyle="#fff";ctx.lineWidth=1.5;ctx.stroke()};
        for(const q of hz){const y=ly(q,tt);glow(OB.L,y,OB.R,y);for(const x of [OB.L-14,OB.R+2]){ctx.fillStyle="#3a3a4a";roundRect(ctx,x,y-14,12,28,4);ctx.fill();ctx.fillStyle="#ff3a5a";ctx.fillRect(x+3,y-3,6,6)}}
        const x=lx(tt);glow(x,top,x,b);for(const y of [top-14,b+2]){ctx.fillStyle="#3a3a4a";roundRect(ctx,x-14,y,28,12,4);ctx.fill()}},
      bot(f){return{x:clamp(f.x,OB.L+120,OB.R-120),y:top-60}}}}},
  // the floor cracks under your feet and drops a moment later; whoever goes first leaves holes behind
  hexfall:{h:600,build(b,R){const tiles=[];for(let r=0;r<6;r++)for(let c=0;c<9;c++)tiles.push({i:r*9+c,r,c,x:OB.L+c*100,y:b-(r+1)*100,w:100,h:100});const sent=new Set();
    const gone=(q)=>{const s=G.ob,h=s&&s.hx&&s.hx[q.i];return!!h&&Date.now()-h>750},hot=(q)=>{const s=G.ob,h=s&&s.hx&&s.hx[q.i];return h?Date.now()-h:-1};
    return{fl:[],tiles,gone,noGap:1,
      floorAt(f){if(f.y<b-600||f.y>b||f.x<OB.L||f.x>OB.R)return undefined;const q=this.tiles.find(q=>obIn(f,q));return!!q&&!gone(q)},
      step(f){const q=this.tiles.find(q=>obIn(f,q,-10));if(q&&!sent.has(q.i)&&!(G.ob.hx||{})[q.i]){sent.add(q.i);toHost("obh",{i:q.i})}},
      draw(t){for(const q of this.tiles){if(gone(q))continue;const h=hot(q),sh=h>=0?(Math.random()-.5)*h/90:0;ctx.save();ctx.translate(sh,0);
          obSlab(q.x+4,q.y+4,q.w-8,q.h-8,h>=0?(h>450?"#ffb070":"#ffd8a8"):"#fff2d8","#b0661a","#ffa02e");
          ctx.fillStyle="rgba(176,102,26,.25)";ctx.beginPath();for(let k=0;k<6;k++){const a=k/6*Math.PI*2,x=q.x+50+Math.cos(a)*24,y=q.y+48+Math.sin(a)*20;k?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.closePath();ctx.fill();
          if(h>=0){ctx.strokeStyle="#5a2a0a";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(q.x+20,q.y+20);ctx.lineTo(q.x+50,q.y+50);ctx.lineTo(q.x+80,q.y+30);ctx.moveTo(q.x+50,q.y+50);ctx.lineTo(q.x+40,q.y+86);ctx.stroke()}ctx.restore()}},
      bot(f,ai){const T=(r,c)=>this.tiles.find(q=>q.r===r&&q.c===c),cur=this.tiles.find(q=>obIn(f,q));
        if(!cur){const c=clamp(Math.round((f.x-OB.L-50)/100),0,8);const alt=[c,c-1,c+1,c-2,c+2].map(k=>T(0,k)).filter(q=>q&&hot(q)<0)[0]||T(0,c);return f.y>b?{x:alt.x+50,y:alt.y+50}:{x:f.x,y:f.y-60}}
        if(cur.r===5)return{x:cur.x+50,y:b-660};const up=T(cur.r+1,cur.c);if(up&&hot(up)<0)return{x:up.x+50,y:up.y+50};
        const side=[T(cur.r,cur.c-1),T(cur.r,cur.c+1)].filter(q=>q&&!gone(q)&&T(q.r+1,q.c)&&hot(T(q.r+1,q.c))<0)[0];if(side)return{x:side.x+50,y:side.y+50};return up&&!gone(up)?{x:up.x+50,y:up.y+50}:{x:cur.x+50,y:cur.y+50}}}}},
  // narrow zig-zag bridges; every few seconds a gust blows across (the flags warn you)
  wind:{h:760,build(b,R){const fl=R()<.5,X=x=>fl?1280-x:x,mk=(x,y,w,h)=>{const x2=fl?1280-x-w:x;return{x:x2,y,w,h}};
    const fl2=[mk(360,b-250,130,250),mk(360,b-380,560,130),mk(790,b-510,130,130),mk(360,b-640,560,130),mk(360,b-760,130,120)];
    const path=[{x:X(425),y:b-60},{x:X(425),y:b-315},{x:X(855),y:b-315},{x:X(855),y:b-575},{x:X(425),y:b-575},{x:X(425),y:b-800}];
    const gust=tt=>{const c=Math.floor(tt/4.2),u=tt-c*4.2,d=c%2?1:-1;return u<2?{st:0,d}:u<2.8?{st:1,d}:{st:2,d}};
    return{fl:fl2,path,gust,noGap:1,
      drift(f,tt){if(f.y<b-760||f.y>b)return 0;const g=gust(tt);return g.st===2?g.d*270:0},
      draw(t,tt){const g=gust(tt);for(const y of [b-120,b-440,b-700])for(const x of [OB.L-30,OB.R+30]){const sw=g.st?Math.sin(t*20)*6:Math.sin(t*3)*3;ctx.strokeStyle="#4a4a5a";ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y-60);ctx.stroke();
          ctx.fillStyle=g.st===2?"#ff5a6e":g.st===1?"#ffcf3d":"#3ac48a";ctx.beginPath();ctx.moveTo(x,y-60);ctx.lineTo(x+g.d*(36+sw),y-52+sw/2);ctx.lineTo(x,y-40);ctx.closePath();ctx.fill()}
        if(g.st===2){ctx.strokeStyle="rgba(255,255,255,.55)";ctx.lineWidth=3;for(let i=0;i<16;i++){const y=b-40-((i*97)%720),x=OB.L+((i*211+tt*900*g.d)%900+900)%900;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-g.d*70,y);ctx.stroke()}}
        if(g.st===1){ctx.textAlign="center";outlined(ctx,g.d>0?"💨 돌풍 → 온다!":"← 돌풍 💨 온다!",640,b-380+Math.sin(t*8)*3,"#ffcf3d",24,FONT_D,5)}},
      bot(f,ai,k,tt){let i=ai.wp??0;if(ai.wr!==b){ai.wr=b;i=0}const P=this.path;while(i<P.length-1&&Math.hypot(P[i].x-f.x,P[i].y-f.y)<40)i++;
        const back=P.findIndex((p,j)=>j<i&&Math.hypot(p.x-f.x,p.y-f.y)<60);if(f.y>P[0].y+40)i=0;ai.wp=i;const g=gust(tt);if(g.st===2&&f.y<b&&f.y>b-760)return{x:f.x,y:f.y,joy:{x:-g.d*.86,y:0}};if(g.st===1){const seg=this.fl.find(q=>obIn(f,q));if(seg)return{x:seg.x+seg.w/2,y:clamp(f.y,seg.y+20,seg.y+seg.h-20)}}return{x:P[i].x,y:P[i].y}}}}},
  // platforms slide back and forth over the slime: hop on when one passes
  ferry:{h:680,build(b,R){const rows=[];for(let k=0;k<3;k++){const y=b-200-k*200;rows.push({y,h:120,w:.65+R()*.45,ph:R()*7})}
    const px=(r,j,tt)=>640+Math.sin(tt*r.w+r.ph+j*Math.PI)*330,pv=(r,j,tt)=>Math.cos(tt*r.w+r.ph+j*Math.PI)*330*r.w;
    const on=(f,tt)=>{for(const r of rows)if(f.y>r.y&&f.y<r.y+r.h)for(let j=0;j<2;j++)if(Math.abs(f.x-px(r,j,tt))<98)return{r,j};return null};
    return{fl:[],rows,noGap:1,
      floorAt(f,tt){if(f.y<b-680||f.y>b)return undefined;return!!on(f,tt)},
      carry(f,tt){const o=on(f,tt);return o?pv(o.r,o.j,tt):0},
      draw(t,tt){for(const r of rows)for(let j=0;j<2;j++){const x=px(r,j,tt);obSlab(x-95,r.y,190,r.h,"#ffe6f2","#b03a7a","#ff6fb5");ctx.fillStyle="rgba(176,58,122,.25)";
          for(const dx of [-50,0,50]){ctx.beginPath();ctx.arc(x+dx,r.y+r.h/2,8,0,7);ctx.fill()}ctx.fillStyle="#ffcf3d";ctx.beginPath();ctx.arc(x-80,r.y+12,4,0,7);ctx.arc(x+80,r.y+12,4,0,7);ctx.fill()}},
      bot(f,ai,k,tt){const o=on(f,tt),cr=o?rows.indexOf(o.r):-1,nx=rows[cr+1],edge=o?o.r.y:b;
        if(!nx)return{x:f.x,y:b-740,j:f.y<edge+40};
        // wait near the edge; hop when a platform will be under the landing spot
        const land=.55+(1-k.s)*.08;let ok=false;for(let j=0;j<2;j++)if(Math.abs(px(nx,j,tt+land)-f.x)<45)ok=true;
        if(ok&&f.y<edge+44)return{x:f.x,y:nx.y+60,j:true};return{x:o?px(o.r,o.j,tt):f.x,y:edge+30}}}}},
  // bombs rain down: the red ring shows where, then BOOM
  bombs:{h:760,build(b,R){const sd=R()*1000,top=b-760,IV=.42,WARN=1.3;
    const list=tt=>{const out=[],k0=Math.floor(tt/IV);for(let k=k0-4;k<=k0;k++){if(k<0)continue;const t0=k*IV,u=(tt-t0)/WARN;if(u<0||u>1.3)continue;out.push({x:OB.L+60+obHash(k,sd)*780,y:top+50+obHash(k+.5,sd)*660,u})}return out};
    return{fl:[{x:OB.L,y:top,w:900,h:760}],list,
      hz(f,tt){for(const q of list(tt)){if(q.u<1||q.u>1.12)continue;const d=Math.hypot(f.x-q.x,f.y-q.y);if(d>92)continue;const nx=(f.x-q.x)/(d||1),ny=(f.y-q.y)/(d||1);return{vx:nx*820,vy:ny*820,t:650}}return null},
      draw(t,tt){for(const q of list(tt)){if(q.u<1){ctx.strokeStyle=`rgba(255,60,80,${.4+.5*q.u})`;ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(q.x,q.y,90*q.u+8,36*q.u+4,0,0,7);ctx.stroke();
            ctx.fillStyle=`rgba(255,60,80,${.12+.2*q.u})`;ctx.beginPath();ctx.ellipse(q.x,q.y,90,36,0,0,7);ctx.fill()}
          else{const v=(q.u-1)/.3;ctx.fillStyle=`rgba(255,180,60,${1-v})`;ctx.beginPath();ctx.ellipse(q.x,q.y-10,92*(.6+v*.6),60*(.6+v*.6),0,0,7);ctx.fill();ctx.fillStyle=`rgba(255,255,220,${1-v})`;ctx.beginPath();ctx.ellipse(q.x,q.y-10,50*(.6+v),34*(.6+v),0,0,7);ctx.fill()}}},
      drawTop(t,tt){for(const q of list(tt)){if(q.u>=1)continue;const y=q.y-260*(1-q.u)-20;ctx.fillStyle="#1a1a26";ctx.beginPath();ctx.arc(q.x,y,16,0,7);ctx.fill();ctx.fillStyle="#3a3a4a";ctx.beginPath();ctx.arc(q.x-5,y-5,6,0,7);ctx.fill();
          ctx.strokeStyle="#c89a5a";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(q.x+8,y-12);ctx.lineTo(q.x+14,y-22);ctx.stroke();ctx.fillStyle=Math.floor(t*20)%2?"#ffcf3d":"#ff5a3a";ctx.beginPath();ctx.arc(q.x+15,y-24,4,0,7);ctx.fill()}},
      bot(f,ai,k,tt){let ax=0,ay=0;for(const q of list(tt))if(q.u<1&&q.u>.25){const d=Math.hypot(f.x-q.x,f.y-q.y);if(d<120){ax+=(f.x-q.x)/(d||1);ay+=(f.y-q.y)/(d||1)}}
        if(ax||ay)return{x:clamp(f.x+ax*120,OB.L+40,OB.R-40),y:f.y+ay*120-30};return{x:clamp(f.x,OB.L+120,OB.R-120),y:top-60}}}}},
  // pinball: bumpers fling you away, slime holes wait in between
  pinball:{h:720,build(b,R){const rows=[obHoleRow(R,b-230,80,190,2),obHoleRow(R,b-520,80,190,2)],bumps=[];
    for(let t=0;t<60&&bumps.length<8;t++){const x=OB.L+70+R()*760,y=b-60-R()*640;if(rows.some(r=>y>r.y-50&&y<r.y+r.h+50))continue;if(bumps.some(q=>Math.hypot(q.x-x,q.y-y)<150))continue;bumps.push({x,y,r:30})}
    const hit={};
    return{fl:[{x:OB.L,y:b-720,w:900,h:720}],rows,bumps,
      voidAt(f){if(f.y<b-720||f.y>b)return false;for(const r of this.rows)for(const q of r.holes)if(obIn(f,q))return true;return false},
      hz(f,tt,z){if(z>30)return null;for(const q of this.bumps){const d=Math.hypot(f.x-q.x,f.y-q.y);if(d>q.r+FR+2)continue;const nx=(f.x-q.x)/(d||1),ny=(f.y-q.y)/(d||1);hit[q.x]=performance.now();
          return{vx:nx*900,vy:ny*900,t:380,px:q.x+nx*(q.r+FR+4),py:q.y+ny*(q.r+FR+4)}}return null},
      draw(t){for(const r of this.rows)for(const q of r.holes)obDrawHole(q,t,"#4a7aff");
        for(const q of this.bumps){const fl=performance.now()-(hit[q.x]||0)<160;ctx.fillStyle="rgba(0,0,0,.2)";ctx.beginPath();ctx.ellipse(q.x+5,q.y+10,q.r+2,12,0,0,7);ctx.fill();
          ctx.fillStyle="#1a2a6a";ctx.beginPath();ctx.arc(q.x,q.y-8,q.r+4,0,7);ctx.fill();ctx.fillStyle=fl?"#fff":"#4a7aff";ctx.beginPath();ctx.arc(q.x,q.y-10,q.r,0,7);ctx.fill();
          ctx.fillStyle=fl?"#ffcf3d":"#ffcf3d";ctx.beginPath();ctx.arc(q.x,q.y-10,q.r*.55,0,7);ctx.fill();ctx.fillStyle="rgba(255,255,255,.6)";ctx.beginPath();ctx.arc(q.x-8,q.y-18,6,0,7);ctx.fill()}},
      bot(f){return obGapBot(this.rows,f,b-760)}}}},
  // two long planks sway left and right over the slime; ride them up
  sway:{h:700,build(b,R){const S=[{y:b-320,h:320,w:.9+R()*.4,ph:R()*7},{y:b-700,h:320,w:1+R()*.4,ph:R()*7}];
    const sx=(s,tt)=>640+Math.sin(tt*s.w+s.ph)*250,sv=(s,tt)=>Math.cos(tt*s.w+s.ph)*250*s.w;
    const on=(f,tt)=>S.find(s=>f.y>s.y&&f.y<s.y+s.h&&Math.abs(f.x-sx(s,tt))<75);
    return{fl:[{x:OB.L,y:b-380,w:900,h:60}],S,noGap:1,
      floorAt(f,tt){if(f.y<b-700||f.y>b||(f.y>b-382&&f.y<b-318))return undefined;return!!on(f,tt)},
      carry(f,tt){const s=on(f,tt);return s?sv(s,tt):0},
      draw(t,tt){for(const s of S){const x=sx(s,tt);ctx.strokeStyle="#7a5a2a";ctx.lineWidth=4;for(const ex of [x-75,x+75]){ctx.beginPath();ctx.moveTo(ex,s.y-6);ctx.lineTo(ex,s.y+s.h+6);ctx.stroke()}
          ctx.fillStyle="rgba(0,0,0,.16)";ctx.fillRect(x-72,s.y+10,150,s.h);ctx.fillStyle="#d8a85a";ctx.fillRect(x-75,s.y,150,s.h);ctx.fillStyle="#b8883a";for(let y=s.y+8;y<s.y+s.h;y+=30)ctx.fillRect(x-75,y,150,6)}},
      bot(f,ai,k,tt){const s=on(f,tt)||S.find(s=>f.y>s.y&&f.y<s.y+s.h+60);if(f.y>b-4){const x=sx(S[0],tt+.3);return Math.abs(x-f.x)<50?{x,y:b-60}:{x,y:b+40}}
        if(f.y<b-318&&f.y>b-382){const x=sx(S[1],tt+.3);return Math.abs(x-f.x)<50?{x,y:b-420}:{x,y:b-350}}
        if(s)return{x:sx(s,tt+.15),y:s===S[0]?b-350:b-740};return{x:f.x,y:f.y-60}}}}}});
