"use strict";
// ---------- 🗺 dungeon-style map generator for the top-down modes ----------
// Rooms on a tile grid, joined by a spanning tree of corridors plus a few loops, then dressed by a theme:
// floors, wall colours, props that block movement/sight, hiding spots and (for some themes) lights in the dark.
const MG_T=48,MG_W=44,MG_H=28;
const MG_THEMES={
  school:{name:"🏫 학교",top:"#d8cfbc",side:"#8a7c66",edge:"#5a4e3e",cor:["#b8b0a0","#aea694"],void:"#0c0a14",
    floors:[["#c8a878","#bc9c6c","p"],["#9ab0c0","#90a6b6","t"],["#d0c0a0","#c4b494","p"]],spots:["locker","locker","box"],props:"school"},
  hospital:{name:"🏥 병원",top:"#eef2f6",side:"#9aa8b8",edge:"#6a7888",cor:["#cfd8de","#c6d0d6"],void:"#0a0c12",
    floors:[["#dfe8ee","#d4dee6","t"],["#c8e0d8","#bcd6ce","t"],["#e4dcea","#dad2e0","t"]],spots:["bed","bed","cab"],props:"hospital"},
  dungeon:{name:"🏰 던전",top:"#7a7488",side:"#3e3850",edge:"#24202e",cor:["#3a3646","#36323f"],void:"#05040a",
    floors:[["#4a4458","#443e52","t"],["#3e4a44","#38443e","t"],["#504436","#4a3f32","t"]],spots:["barrel","coffin","barrel"],props:"dungeon",torches:true},
  mart:{name:"🛒 마트",top:"#e4dccc",side:"#94886e",edge:"#5e5440",cor:["#d8d4c8","#d0ccc0"],void:"#0c0b10",
    floors:[["#e8e4d8","#dedad0","t"],["#d4e4dc","#cadad2","t"]],spots:["box","box","cab"],props:"mart"},
  ship:{name:"🚀 우주선",top:"#8494aa",side:"#3e4a5e",edge:"#20283a",cor:["#3c4458","#373f52"],void:"#03040a",
    floors:[["#4a5468","#454f62","t"],["#3e5060","#3a4a5a","t"]],spots:["pod","pod","box"],props:"ship",strips:true},
  house:{name:"🏠 집",top:"#b8a4d8",side:"#5a4878",edge:"#382a52",cor:["#5a4a3a","#544434"],void:"#0a0716",
    floors:[["#6a4a30","#5a3c26","p"],["#3a5a7a","#34506e","t"],["#7a6a40","#6a5a34","p"],["#5a3a5a","#4e324e","t"]],spots:["cab","pot","pot"],props:"house"},
};
function genMap(R,themeId,big){
  const th=MG_THEMES[themeId]||MG_THEMES.dungeon,T=MG_T,ms=mapS()*(big?1.35:1),GW=Math.round(MG_W*ms),GH=Math.round(MG_H*ms),N=GW*GH,NR=Math.round(13*ms*ms);
  const g=new Uint8Array(N),rid=new Int16Array(N).fill(-1),at=(x,y)=>x<0||y<0||x>=GW||y>=GH?0:g[y*GW+x];
  const rooms=[];
  for(let tr=0;tr<600&&rooms.length<NR;tr++){const w=6+Math.floor(R()*7),h=5+Math.floor(R()*5),x=1+Math.floor(R()*(GW-w-2)),y=1+Math.floor(R()*(GH-h-2));
    if(rooms.some(r=>x<r.x+r.w+2&&x+w+2>r.x&&y<r.y+r.h+2&&y+h+2>r.y))continue;rooms.push({x,y,w,h,f:th.floors[Math.floor(R()*th.floors.length)]})}
  rooms.forEach((r,i)=>{for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++){g[y*GW+x]=1;rid[y*GW+x]=i}});
  const ctr=r=>[Math.floor(r.x+r.w/2),Math.floor(r.y+r.h/2)];
  const carve=(x,y)=>{for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++){const X=x+dx,Y=y+dy;if(X>0&&Y>0&&X<GW-1&&Y<GH-1&&!g[Y*GW+X]){g[Y*GW+X]=1;rid[Y*GW+X]=-2}}};
  const link=(a,b)=>{const [ax,ay]=ctr(a),[bx,by]=ctr(b);if(R()<.5){for(let x=Math.min(ax,bx);x<=Math.max(ax,bx);x++)carve(x,ay);for(let y=Math.min(ay,by);y<=Math.max(ay,by);y++)carve(bx,y)}
    else{for(let y=Math.min(ay,by);y<=Math.max(ay,by);y++)carve(ax,y);for(let x=Math.min(ax,bx);x<=Math.max(ax,bx);x++)carve(x,by)}};
  // spanning tree (Prim) + a few extra links so there are loops to run around
  const inT=[0],out=rooms.map((_,i)=>i).slice(1),d2=(a,b)=>{const [ax,ay]=ctr(a),[bx,by]=ctr(b);return(ax-bx)**2+(ay-by)**2};
  while(out.length){let best=null,bd=1e9;for(const i of inT)for(const j of out){const d=d2(rooms[i],rooms[j]);if(d<bd){bd=d;best=[i,j]}}link(rooms[best[0]],rooms[best[1]]);inT.push(best[1]);out.splice(out.indexOf(best[1]),1)}
  // every room also links to its two nearest neighbours, so most rooms have 2-4 ways in and out
  const done=new Set();for(const a of rooms){const near=rooms.filter(r=>r!==a).sort((x,y)=>d2(a,x)-d2(a,y)).slice(0,2);
    for(const b of near){const key=[rooms.indexOf(a),rooms.indexOf(b)].sort().join();if(done.has(key))continue;done.add(key);link(a,b)}}
  // plus a few long shortcuts across the map
  for(let k=0;k<2;k++){const a=rooms[Math.floor(R()*rooms.length)],b=rooms[Math.floor(R()*rooms.length)];if(a!==b)link(a,b)}
  // walls: row runs of wall tiles, split where the tile above/below changes between wall and floor (so faces are drawn only where you can see them)
  const walls=[],fl=(x,y)=>at(x,y)===1;
  for(let y=0;y<GH;y++){let x=0;while(x<GW){if(g[y*GW+x]){x++;continue}const below=fl(x,y+1),above=fl(x,y-1);let e=x;
    while(e<GW&&!g[y*GW+e]&&fl(e,y+1)===below&&fl(e,y-1)===above)e++;
    walls.push({x:x*T,y:y*T,w:(e-x)*T,h:T,z:44,gen:1,front:below,ab:above,le:fl(x-1,y),re:fl(e,y),top:th.top,side:th.side,edge:th.edge});x=e}}
  const M={id:"gen-"+themeId,theme:th.name,w:GW*T,h:GH*T,walls,rocks:[],spots:[],lights:[],void:th.void,grid:null,rooms};
  dressRooms(M,R,th,rooms,g,rid,GW,GH,T,big);
  M.floor=()=>{const x0=Math.floor(camX/T)-1,x1=Math.ceil((camX+W)/T)+1,y0=Math.floor(camY/T)-1,y1=Math.ceil((camY+H)/T)+2;
    for(let y=Math.max(0,y0);y<Math.min(GH,y1);y++)for(let x=Math.max(0,x0);x<Math.min(GW,x1);x++){const i=y*GW+x;if(!g[i])continue;const r=rid[i];
      let c;if(r>=0){const f=rooms[r].f;c=f[2]==="p"?(y%2?f[0]:f[1]):((x+y)%2?f[0]:f[1])}else c=(x+y)%2?th.cor[0]:th.cor[1];
      ctx.fillStyle=c;ctx.fillRect(x*T,y*T,T,T);if(r>=0&&rooms[r].f[2]==="p"){ctx.fillStyle="rgba(0,0,0,.12)";ctx.fillRect(x*T,y*T,T,2);if((x+y*3)%4===0)ctx.fillRect(x*T,y*T,2,T)}}
    for(const d of M.rugs||[])if(d.x<camX+W&&d.x+d.w>camX&&d.y<camY+H&&d.y+d.h>camY){ctx.fillStyle=d.c;ctx.fillRect(d.x,d.y,d.w,d.h);ctx.strokeStyle="rgba(255,255,255,.25)";ctx.lineWidth=3;ctx.strokeRect(d.x+6,d.y+6,d.w-12,d.h-12)}};
  M.top=t=>{for(const L of M.lights){if(L.x<camX-60||L.x>camX+W+60||L.y<camY-80||L.y>camY+H+60)continue;
      if(L.k==="torch"){const fx=L.x,fy=L.y-30;ctx.fillStyle="#3a2a1a";ctx.fillRect(fx-3,fy,6,16);const s=1+Math.sin(t*14+L.x)*.15;
        ctx.fillStyle="#ff8a2a";ctx.beginPath();ctx.ellipse(fx,fy-4,6*s,10*s,0,0,7);ctx.fill();ctx.fillStyle="#ffe07a";ctx.beginPath();ctx.ellipse(fx,fy-2,3*s,5*s,0,0,7);ctx.fill()}
      else{const on=Math.sin(t*3+L.x*.01)>-.6;ctx.fillStyle=on?"#7af0ff":"#2a4a5a";ctx.fillRect(L.x-22,L.y-36,44,5)}}};
  return addSpots(M);
}
// props, hiding spots and lights per room
function dressRooms(M,R,th,rooms,g,rid,GW,GH,T,big){
  const isRoom=(x,y,i)=>x>=0&&y>=0&&x<GW&&y<GH&&rid[y*GW+x]===i;
  M.rugs=[];
  rooms.forEach((r,i)=>{const X=r.x*T,Y=r.y*T,RW=r.w*T,RH=r.h*T,put=[];
    const free=(x,y,w,h,pad)=>{pad=pad??30;if(put.some(q=>x<q.x+q.w+pad&&x+w+pad>q.x&&y<q.y+q.h+pad&&y+h+pad>q.y))return false;
      for(let ty=Math.floor(y/T);ty<=Math.floor((y+h-1)/T);ty++)for(let tx=Math.floor(x/T);tx<=Math.floor((x+w-1)/T);tx++)if(!isRoom(tx,ty,i))return false;return true};
    // doors: keep a tile of room clear in front of every corridor opening
    for(let ty=r.y-1;ty<=r.y+r.h;ty++)for(let tx=r.x-1;tx<=r.x+r.w;tx++){const o=rid[ty*GW+tx];if(ty<0||tx<0||ty>=GH||tx>=GW||o!==-2)continue;put.push({x:tx*T-T,y:ty*T-T,w:T*3,h:T*3})}
    const wall=(x,y,w,h,z,top,side,low,deco,extra)=>{const q=Object.assign({x,y,w,h,z,top,side,low,deco},extra||{});M.walls.push(q);put.push({x,y,w,h});return q};
    const spot=kind=>{for(let tr=0;tr<30;tr++){
      if(kind==="locker"||kind==="cab"){const w=kind==="locker"?46:78,h=30,x=X+20+R()*(RW-40-w),y=Y+2;if(!free(x,y,w,h+60,10))continue;
        const q=wall(x,y,w,h,kind==="locker"?92:86,kind==="locker"?"#4a6aa8":"#8a5a3a",kind==="locker"?"#5a7cc0":"#a0683e",false,kind==="locker"?lockerDeco:cabinetDeco);put.push({x,y,w,h:h+60});
        M.spots.push({kind,x:x+w/2,y:y+h+26,ix:x+w/2,iy:y+h+22,r:56,ref:q});return}
      if(kind==="bed"||kind==="coffin"){const w=kind==="bed"?64:44,h=kind==="bed"?96:84,x=X+24+R()*(RW-48-w),y=Y+2+(kind==="coffin"?R()*(RH-h-60):0);if(!free(x,y,w,h+60,14))continue;
        const q=wall(x,y,w,h,kind==="bed"?24:26,kind==="bed"?"#f4f4f8":"#5a3a28",kind==="bed"?"#b0b8c4":"#3a2418",true,kind==="bed"?bedDeco:coffinDeco);put.push({x,y,w,h:h+60});
        M.spots.push({kind,x:x+w/2,y:y+h+26,ix:x+w/2,iy:y+h+16,r:60,ref:q});return}
      if(kind==="box"){const w=60,h=44,x=X+40+R()*(RW-80-w),y=Y+40+R()*(RH-110-h);if(!free(x,y,w,h+60))continue;
        const q=wall(x,y,w,h,52,"#c8a070","#a07c50",false,boxDeco);put.push({x,y,w,h:h+60});M.spots.push({kind,x:x+w/2,y:y+h+26,ix:x+w/2,iy:y+h+22,r:56,ref:q});return}
      // round ones: pot, barrel, pod
      const rr=kind==="pod"?24:22,x=X+50+R()*(RW-100),y=Y+50+R()*(RH-120);if(!free(x-rr,y-rr,rr*2,rr*2+60))continue;
      const k={x,y,r:rr,[kind]:1};if(kind==="pot")k.pot=1;M.rocks.push(k);put.push({x:x-rr,y:y-rr,w:rr*2,h:rr*2+60});
      M.spots.push({kind,x,y:y+rr+22,ix:x,iy:y+10,r:64,ref:k});return}};
    const nSpots=big?(R()<.5?3:2):(R()<.45?2:1);for(let k=0;k<nSpots;k++)spot(th.spots[Math.floor(R()*th.spots.length)]);
    // furniture per theme
    const P=th.props;
    if(P==="school"&&r.w>=7&&r.h>=6){for(let y=Y+110;y<Y+RH-70;y+=78)for(let x=X+50;x<X+RW-90;x+=96)if(free(x,y,56,30,8))wall(x,y,56,30,18,"#c89a5a","#8a6a3a",true,null);
      if(free(X+RW/2-60,Y+50,120,34,10))wall(X+RW/2-60,Y+50,120,34,22,"#7a5a3a","#5a4028",true,null)}
    else if(P==="mart"){for(let y=Y+70;y<Y+RH-90;y+=124){const w=Math.min(RW-140,300);if(free(X+70,y,w,30,12))wall(X+70,y,w,30,64,"#d8d0bc","#8a7a5e",false,shelfDeco)}}
    else if(P==="hospital"){if(R()<.6&&free(X+RW-110,Y+RH-90,80,40,12))wall(X+RW-110,Y+RH-90,80,40,22,"#d8e4ec","#9aaabb",true,null)}
    else if(P==="dungeon"){for(let k=0;k<2+Math.floor(R()*3);k++){const x=X+60+R()*(RW-120),y=Y+60+R()*(RH-120);if(free(x-22,y-22,44,44,20)){M.rocks.push({x,y,r:20,pillar:1});put.push({x:x-22,y:y-22,w:44,h:44})}}}
    else if(P==="ship"){for(let k=0;k<1+Math.floor(R()*2);k++){const w=70,h=34,x=X+50+R()*(RW-100-w),y=Y+50+R()*(RH-110);if(free(x,y,w,h,16))wall(x,y,w,h,26,"#5a6a80","#2e3a4c",true,consoleDeco)}}
    else if(P==="house"){if(R()<.7){const w=RW*.4,h=RH*.35;M.rugs.push({x:X+RW/2-w/2,y:Y+RH/2-h/2,w,h,c:["#8a3a4a","#3a5a8a","#5a7a3a"][Math.floor(R()*3)]})}
      for(let k=0;k<1+Math.floor(R()*2);k++){const w=60+R()*90,h=36+R()*40,x=X+60+R()*(RW-120-w),y=Y+70+R()*(RH-140-h);if(free(x,y,w,h,40))wall(x,y,w,h,R()<.5?16:42,"#a0522d","#6a3418",R()<.5,null)}}
    // hide-and-seek gets extra clutter in every room: more things to break line of sight and sneak around
    if(big){const CL=[["#a0522d","#6a3418"],["#4a6aa0","#2e4a7a"],["#808890","#50585e"],["#6a8a4a","#46602e"],["#c09060","#8a6438"]];
      for(let k=0,n=3+Math.floor(R()*3);k<n;k++)for(let tr=0;tr<20;tr++){const w=40+R()*70,h=30+R()*44,x=X+40+R()*(RW-80-w),y=Y+50+R()*(RH-110-h);if(!free(x,y,w,h,34))continue;
        const c=CL[Math.floor(R()*CL.length)],low=R()<.45;wall(x,y,w,h,low?18:44,c[0],c[1],low,null);break}}
    // lights: torches on the north wall of dungeon rooms, strip lights on the ship
    if(th.torches)for(let x=X+70;x<X+RW-40;x+=180)M.lights.push({k:"torch",x,y:Y,r:170});
    if(th.strips&&R()<.7)M.lights.push({k:"strip",x:X+RW/2,y:Y,r:150});
  });
}
function lockerDeco(q,z){const op=spotOpen(q.sk),fy=q.y+q.h-z;if(op){ctx.fillStyle="#0e1220";ctx.fillRect(q.x+4,fy+4,q.w-8,z-6);ctx.fillStyle=q.side;ctx.fillRect(q.x+q.w,fy+2,12,z-4);return}
  ctx.fillStyle="rgba(0,0,0,.35)";for(let i=0;i<4;i++)ctx.fillRect(q.x+10,fy+12+i*6,q.w-20,2);ctx.fillStyle="#e8e8f0";ctx.fillRect(q.x+q.w-12,fy+z/2-6,4,12);ctx.strokeStyle="rgba(0,0,0,.4)";ctx.lineWidth=2;ctx.strokeRect(q.x+4,fy+4,q.w-8,z-8)}
function bedDeco(q,z){const op=spotOpen(q.sk);ctx.fillStyle="#fff";roundRect(ctx,q.x+8,q.y-z+6,q.w-16,22,8);ctx.fill();
  ctx.fillStyle=op?"#9ab8e0":"#7aa0d8";roundRect(ctx,q.x+2,q.y-z+(op?60:32),q.w-4,q.h-(op?64:36),6);ctx.fill();ctx.fillStyle="rgba(255,255,255,.25)";ctx.fillRect(q.x+6,q.y-z+(op?64:36),q.w-12,4)}
function coffinDeco(q,z){const op=spotOpen(q.sk);ctx.fillStyle=op?"#120a06":"#6a4430";ctx.fillRect(q.x+5,q.y-z+5,q.w-10,q.h-10);if(!op){ctx.fillStyle="#c8a060";ctx.fillRect(q.x+q.w/2-2,q.y-z+18,4,30);ctx.fillRect(q.x+q.w/2-10,q.y-z+26,20,4)}
  else{ctx.fillStyle="#6a4430";ctx.save();ctx.translate(q.x+q.w,q.y-z+8);ctx.rotate(.5);ctx.fillRect(0,0,q.w-8,q.h-12);ctx.restore()}}
function boxDeco(q,z){const op=spotOpen(q.sk);ctx.fillStyle="rgba(0,0,0,.18)";ctx.fillRect(q.x+q.w/2-3,q.y-z,6,q.h);ctx.fillStyle="#e8d8a8";ctx.fillRect(q.x+8,q.y+q.h-z+10,18,10);
  if(op){ctx.fillStyle="#2a1c10";ctx.fillRect(q.x+4,q.y-z+4,q.w-8,q.h-8);ctx.fillStyle=q.top;ctx.fillRect(q.x-10,q.y-z-12,q.w/2,10);ctx.fillRect(q.x+q.w/2+10,q.y-z-12,q.w/2,10)}}
function shelfDeco(q,z){const fy=q.y+q.h-z,C=["#e85a5a","#5ab0e8","#f0c040","#6ad08a","#c07ae0"];for(let row=0;row<3;row++)for(let x=q.x+6;x<q.x+q.w-14;x+=16){ctx.fillStyle=C[(Math.floor(x/16)+row*2)%5];ctx.fillRect(x,fy+6+row*19,12,13)}
  ctx.fillStyle="rgba(0,0,0,.35)";for(let row=1;row<3;row++)ctx.fillRect(q.x,fy+row*19+3,q.w,3)}
function consoleDeco(q,z){const t=performance.now()/1000;for(let i=0;i<4;i++){ctx.fillStyle=Math.sin(t*4+i*1.7+q.x)>0?"#5ef0c0":"#ff5a6e";ctx.fillRect(q.x+10+i*14,q.y-z+10,8,6)}ctx.fillStyle="#1a2a3a";ctx.fillRect(q.x+8,q.y-z+20,q.w-16,8)}
// rocks for the generator's round spots
const _drawSpotRockG=drawSpotRock;
drawSpotRock=function(k){if(k.barrel){const sh=spotShake(k.sk),x=k.x+sh,y=k.y,op=spotOpen(k.sk);
    ctx.fillStyle="#000";roundRect(ctx,x-k.r-3,y-50,k.r*2+6,53,10);ctx.fill();ctx.fillStyle="#8a5a32";roundRect(ctx,x-k.r,y-47,k.r*2,47,8);ctx.fill();
    ctx.fillStyle="#3a3a44";ctx.fillRect(x-k.r,y-40,k.r*2,5);ctx.fillRect(x-k.r,y-14,k.r*2,5);ctx.fillStyle="rgba(255,255,255,.15)";ctx.fillRect(x-k.r+5,y-44,4,40);
    ctx.fillStyle=op?"#1a100a":"#a0703e";ctx.beginPath();ctx.ellipse(x,y-48+(op?-14:0),k.r-2,7,op?-.4:0,0,7);ctx.fill();return}
  if(k.pod){const sh=spotShake(k.sk),x=k.x+sh,y=k.y,op=spotOpen(k.sk);
    ctx.fillStyle="#000";ctx.beginPath();ctx.ellipse(x,y-26,k.r+4,30,0,0,7);ctx.fill();ctx.fillStyle="#b8c4d4";ctx.beginPath();ctx.ellipse(x,y-26,k.r,26,0,0,7);ctx.fill();
    ctx.fillStyle=op?"#0a1420":"rgba(120,220,255,.55)";ctx.beginPath();ctx.ellipse(x,y-34,k.r-6,14,0,0,7);ctx.fill();ctx.fillStyle="#5ef0c0";ctx.fillRect(x-4,y-10,8,4);return}
  return _drawSpotRockG(k)};
// generated walls: block faces only where they meet floor
const _drawWallG=drawWall;
drawWall=function(w){if(!w.gen)return _drawWallG(w);const z=w.z;
  ctx.fillStyle=w.top;ctx.fillRect(w.x,w.y-z,w.w,w.h);ctx.fillStyle="rgba(0,0,0,.07)";for(let x=w.x;x<w.x+w.w;x+=MG_T)ctx.fillRect(x,w.y-z,2,w.h);ctx.fillRect(w.x,w.y-z+w.h/2-1,w.w,2);
  if(w.front){ctx.fillStyle=w.side;ctx.fillRect(w.x,w.y+w.h-z,w.w,z);ctx.fillStyle="rgba(0,0,0,.25)";ctx.fillRect(w.x,w.y+w.h-z,w.w,4);ctx.fillStyle=w.edge;ctx.fillRect(w.x,w.y+w.h-2,w.w,3)}
  ctx.fillStyle=w.edge;if(w.ab)ctx.fillRect(w.x,w.y-z-3,w.w,4);if(w.le)ctx.fillRect(w.x-3,w.y-z,4,w.h+(w.front?z:0));if(w.re)ctx.fillRect(w.x+w.w-1,w.y-z,4,w.h+(w.front?z:0))};
// lights punch holes in the darkness (no line of sight, just a glow)
const _tdDarkG=tdDark;
tdDark=function(M,vx,vy,R,alpha,cone){_tdDarkG(M,vx,vy,R,alpha,cone);if(!M.lights||!M.lights.length)return;
  ctx.save();ctx.globalCompositeOperation="lighter";const t=performance.now()/1000;
  for(const L of M.lights){const sx=L.x-camX,sy=L.y+30-camY;if(sx<-200||sx>W+200||sy<-200||sy>H+200)continue;const f=L.k==="torch"?.9+Math.sin(t*9+L.x)*.08:.8;
    const g=ctx.createRadialGradient(sx,sy,8,sx,sy,L.r*f);g.addColorStop(0,L.k==="torch"?"rgba(255,170,80,.42)":"rgba(120,220,255,.3)");g.addColorStop(1,"rgba(0,0,0,0)");ctx.fillStyle=g;ctx.fillRect(sx-L.r,sy-L.r,L.r*2,L.r*2)}
  ctx.restore()};
// a free spot near a point (for spawning someone "in the middle")
function tdNear(M,x,y){for(let r=0;r<900;r+=24)for(let k=0;k<16;k++){const a=k/16*Math.PI*2,px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;if(tdFree(M,px,py,FR+10))return{x:px-PW/2,y:py-PH+8}}return tdSpawn(M)}
// which map a round gets: a theme by seed (some keep the hand-made house/town in the mix)
const HIDE_MAPS=["house0","house","school","hospital","dungeon","mart","ship"],ZOMBIE_MAPS=["town","school","hospital","dungeon","mart","ship"];
function pickMap(list,R,big){const id=list[Math.floor(R()*list.length)];return id==="house0"?makeHouse(R):id==="town"?makeTown(R):genMap(R,id,big)}
// one seeker can't cover a mansion: up to 4 players hide in the small version
XT.hide.make=R=>pickMap(HIDE_MAPS,R,mapS()>.9);XT.zombie.make=R=>pickMap(ZOMBIE_MAPS,R);
XT.hide.round=function(){const M=tdMap(),s=G.hd;const sk=s&&s.sk.includes(myPeer);placeMe(sk?tdNear(M,M.w/2,M.h/2):tdSpawn(M))};
// the map's theme name pops up at the start of the round
const _drawHudG=drawHud;
drawHud=function(t){_drawHudG(t);if(!tdOn())return;const M=tdMap();if(!M.theme)return;const e=Date.now()-G.st;if(e<-2600||e>2600)return;
  const a=e<2000?1:1-(e-2000)/600;ctx.globalAlpha=Math.max(0,a);ctx.textAlign="center";outlined(ctx,M.theme,W/2,e<0?300:150,"#f4eefc",44,FONT_D,8);ctx.globalAlpha=1};
// dungeon pillars
const _drawRockG=drawRock;
drawRock=function(k){if(!k.pillar)return _drawRockG(k);const x=k.x,y=k.y,r=k.r,h=70;
  ctx.fillStyle="#000";ctx.fillRect(x-r-3,y-h-3,r*2+6,h+6);ctx.fillStyle="#5a5468";ctx.fillRect(x-r,y-h+12,r*2,h-12);ctx.fillStyle="rgba(0,0,0,.25)";ctx.fillRect(x+r*.3,y-h+12,r*.7,h-12);
  ctx.fillStyle="#8a849a";ctx.fillRect(x-r-2,y-h,r*2+4,14);ctx.fillStyle="#6a6478";ctx.fillRect(x-r-2,y-12,r*2+4,12)};
