"use strict";
// ================= 🍪 pictures for 몰래 냠냠 (rules live in yum.js) =================
const YM_TOPS=["#f7d6a0","#f2cf9a","#f9dcae"],YM_BOOK=["#ff9a8a","#8fc4ff","#9ed67f","#ffd35c","#c9a8f5","#86dcc4"];
// a pupil's desk: something different on each one
function ymDesk(w,z){const i=w.di|0,x=w.x+w.w/2,y=w.y-z+w.h/2+1,c=YM_BOOK[i%6],k=i%5;inkL(SI,3.2,[w.x+9,w.y+w.h+1,w.x+9,w.y+w.h+9],[w.x+w.w-9,w.y+w.h+1,w.x+w.w-9,w.y+w.h+9]);
  tdArt(x,y,g=>{if(k===0){SP(g,"M-34 -8L-3 -9L-3 9L-34 8Z",c,2.8);SP(g,"M-3 -9L28 -8L28 8L-3 9Z","#fffdf8",2.8);SL(g,"M3 -3L22 -3M3 3L18 3","#c3c7d2",2)}
    else if(k===1){SP(g,"M-36 -9L-8 -9L-8 9L-36 9Z",c,2.8);SL(g,"M-30 -9L-30 9",SI,2);SP(g,"M4 -3L32 -7L33 -2L5 3Z","#ffd35c",2.4);SF(g,"M32 -7L38 -5L33 -2Z",SI)}
    else if(k===2){SP(g,"M-34 -6C-36 -11 -4 -11 -6 -6L-6 6C-4 11 -36 11 -34 6Z",c,2.8);SL(g,"M-32 0L-9 0","#fffdf8",2.4);SP(g,SE(18,0,9,8),"#ff7a70",2.8);SL(g,"M18 -7C18 -11 21 -12 23 -12",SI,2.4)}
    else if(k===3){SP(g,"M-30 -9L4 -9L4 9L-30 9Z","#fffdf8",2.8);SL(g,"M-24 3L-16 -4L-10 2L-4 -4L0 1","#8fc4ff",2.6);SP(g,"M14 -8L30 -8L28 8L16 8Z",c,2.8);SL(g,"M18 -8L17 -15M23 -8L23 -17M27 -8L29 -14",SI,2.6)}
    else{for(let n=0;n<3;n++)SP(g,`M${-32+n} ${6-n*6}L${2-n} ${6-n*6}L${2-n} ${11-n*6}L${-32+n} ${11-n*6}Z`,YM_BOOK[(i+n)%6],2.4);SP(g,SE(22,2,8,7),"#9ed67f",2.8)}})}
function ymTeacherDesk(w,z){const x=w.x,y=w.y-z,f=w.y+w.h-z;inkR(x+10,f+8,48,18,4,"#b57f4c",2.6);inkR(x+w.w-58,f+8,48,18,4,"#b57f4c",2.6);for(const k of[34,w.w-34])inkC(x+k,f+17,3,"#ffd35c",2);
  tdArt(x+22,y+10,g=>{SP(g,SE(0,0,10,9),"#ff7a70",3);SL(g,"M0 -8C0 -13 4 -14 6 -14",SI,2.6);SF(g,"M3 -11C8 -16 13 -13 13 -10C9 -8 5 -8 3 -11Z","#9ed67f")});
  tdArt(x+w.w-26,y+9,g=>{for(let n=0;n<3;n++)SP(g,`M-17 ${5-n*6}L15 ${5-n*6}L15 ${10-n*6}L-17 ${10-n*6}Z`,YM_BOOK[n+1],2.4)})}
function ymCabinet(w,z){const x=w.x,y=w.y+w.h-z,n=3,cw=(w.w-14)/n;for(let i=0;i<n;i++){inkR(x+7+i*cw+2,y+6,cw-4,z-12,5,"#7fb8e8",2.6);inkC(x+7+i*cw+cw-10,y+z/2,2.6,"#ffd35c",1.8);inkL("rgba(35,34,45,.5)",2,[x+13+i*cw,y+13,x+7+i*cw+cw-14,y+13])}
  tdArt(x+22,w.y-z+4,g=>{SP(g,"M-9 0L9 0L7 11L-7 11Z","#ffa95c",2.8);SP(g,"M0 0C-14 -4 -13 -17 -5 -18C-3 -11 0 -8 0 0C1 -10 4 -16 11 -16C14 -7 8 -2 0 0Z","#9ed67f",2.8)});
  tdArt(x+w.w-24,w.y-z+4,g=>{SP(g,SE(0,0,11,11),"#fffdf8",2.8);SF(g,SPENT,"#4a4657")})}
const SPENT="M0 -5L5 -1L3 5L-3 5L-5 -1Z";

// ---------- the room ----------
function ymDrawRoom(t){const s=G.ym,look=s&&s.te&&s.te.p==="l";
  // floor boards, laid the other way every row
  ctx.fillStyle="#f3d9ae";ctx.fillRect(0,96,W,H);ctx.fillStyle="#e9c994";for(let r=0;r<9;r++)for(let c=(r%2);c<15;c+=2)ctx.fillRect(c*88-20,96+r*72,88,72);
  ctx.strokeStyle="rgba(180,132,80,.38)";ctx.lineWidth=2;ctx.beginPath();for(let r=0;r<9;r++)for(let c=0;c<15;c++){const x=c*88-20,y=96+r*72;if((r+c)%2)for(let i=1;i<4;i++){ctx.moveTo(x+i*22,y);ctx.lineTo(x+i*22,y+72)}else for(let i=1;i<4;i++){ctx.moveTo(x,y+i*18);ctx.lineTo(x+88,y+i*18)}}ctx.stroke();
  // light from the windows
  ctx.fillStyle="rgba(255,250,214,.4)";for(const x of[1006,1092]){ctx.beginPath();ctx.moveTo(x,104);ctx.lineTo(x+66,104);ctx.lineTo(x-70,430);ctx.lineTo(x-166,430);ctx.closePath();ctx.fill()}
  // wall, skirting, the teacher's platform
  ctx.fillStyle="#fff3da";ctx.fillRect(0,-20,W,118);ctx.fillStyle="#b9e0cf";ctx.fillRect(0,70,W,28);ctx.fillStyle=SI;ctx.fillRect(0,68,W,3);ctx.fillRect(0,95,W,4);
  inkR(400,98,480,112,10,"#d9a56d",3.6);ctx.fillStyle="#c98d55";ctx.fillRect(404,196,472,11);inkL("rgba(120,78,44,.5)",2,[404,128,876,128],[404,160,876,160]);
  // blackboard
  inkR(322,4,636,86,8,"#b57f4c",4.4);inkR(334,14,612,66,5,"#3f7a62",3);ctx.fillStyle="rgba(255,255,255,.07)";ctx.beginPath();ctx.moveTo(420,16);ctx.lineTo(520,16);ctx.lineTo(470,78);ctx.lineTo(370,78);ctx.closePath();ctx.fill();inkR(380,84,520,9,3,"#d9a56d",2.6);for(const [x,c] of [[420,"#fffdf8"],[448,"#ffd35c"],[820,"#ff9fb4"],[846,"#fffdf8"]])inkR(x,81,18,6,3,c,1.8);
  const D=s&&s.te?s.te.n%3:0;ctx.textAlign="left";ctx.fillStyle="#f4fff6";ctx.font=`25px ${FONT_D}`;ctx.fillText(["2 + 3 = 냠","오늘 급식: ?","간식 금지!"][D],358,56);
  tdArt(560,46,g=>{const w="#f4fff6";if(D===0){SL(g,SE(0,0,17,17),w,3);SL(g,"M-6 -4L-6 -3M6 -4L6 -3M-7 5C-3 10 3 10 7 5M-25 -12L-33 -18M25 -12L33 -18M-28 0L-38 0M28 0L38 0","#ffd35c",3)}else if(D===1){SL(g,"M-24 14C-24 -8 24 -8 24 14ZM-32 14L32 14M-8 -12C-12 -18 -4 -20 -8 -26M8 -12C4 -18 12 -20 8 -26",w,3)}else{SL(g,SE(0,0,20,20),"#ff9fb4",3.4);SL(g,"M-14 -14L14 14","#ff9fb4",3.4);SL(g,"M-8 7L0 -11L8 7Z",w,2.8)}});
  tdArt(880,46,g=>{SL(g,"M-20 16L-20 -8L-10 -18L0 -8L10 -18L20 -8L20 16ZM-8 0L-8 1M8 0L8 1M-4 8L0 11L4 8","#f4fff6",3)});
  // windows, curtain, clouds
  for(const x of[1000,1086]){inkR(x,8,78,58,6,"#fffdf8",3.6);ctx.save();roundRect(ctx,x+6,14,66,46,3);ctx.clip();ctx.fillStyle="#a9dcff";ctx.fillRect(x,8,80,60);const cx=x+((t*5+x)%130)-30;ctx.fillStyle="#fffdf8";ctx.beginPath();ctx.ellipse(cx,32,15,7,0,0,7);ctx.ellipse(cx+13,29,11,8,0,0,7);ctx.fill();ctx.fillStyle="#9ed67f";ctx.beginPath();ctx.ellipse(x+18,64,34,14,0,0,7);ctx.ellipse(x+66,66,30,12,0,0,7);ctx.fill();ctx.restore();inkL(SI,3,[x+39,14,x+39,60])}
  for(const [x,k] of [[990,1],[1174,-1]])tdArt(x,4,g=>SP(g,"M-8 0L22 0C20 24 12 40 -2 60L-8 60Z","#ffb3a0",3.2),k,1);
  // notice board on the left, and the clock that shows the time left
  inkR(18,10,92,54,5,"#d9a56d",3.4);for(const [x,y,c] of [[28,18,"#fffdf8"],[56,20,"#ffd9a0"],[82,17,"#cfeaff"]])inkR(x,y,22,30,3,c,2.2);tdArt(39,33,g=>SF(g,SHEART(0,0,7),"#ff9a8a"));tdArt(67,35,g=>SF(g,SSTAR(0,0,8,.5),"#ffa95c"));tdArt(93,32,g=>SF(g,SE(0,0,6,6),"#9ed67f"));
  inkR(134,8,136,56,14,"#fffdf8",4);
  // the corner to stand in
  inkR(972,128,262,92,14,"#ffd0c8",3.2);ctx.setLineDash([11,8]);ctx.strokeStyle="#ff7a70";ctx.lineWidth=3;roundRect(ctx,981,137,244,74,9);ctx.stroke();ctx.setLineDash([]);
  if(look){ctx.fillStyle="rgba(255,84,96,.16)";ctx.beginPath();ctx.moveTo(640,96);ctx.lineTo(W+260,H+10);ctx.lineTo(-260,H+10);ctx.closePath();ctx.fill()}}
function ymDrawChair(q,st){const c=st==="me"?["#8fe3c8","#5fbf9f"]:st==="tk"?["#e3cdb0","#bfa486"]:["#ffb08f","#e0835f"];inkL(SI,4,[q.x-19,q.y+12,q.x-19,q.y+27],[q.x+19,q.y+12,q.x+19,q.y+27]);inkR(q.x-24,q.y-14,48,32,9,c[0],3.4);ctx.fillStyle="rgba(255,255,255,.35)";ctx.fillRect(q.x-16,q.y-9,32,4);if(st==="me"){ctx.strokeStyle="#5ef0c0";ctx.lineWidth=3.4;ctx.beginPath();ctx.ellipse(q.x,q.y+6,40,26,0,0,7);ctx.stroke()}}
// the back of the chair is nearer to us than whoever sits on it
function ymChairBack(k){const s=G.ym;if(s&&s.off.includes(k.si))return;const mine=s&&s.se[k.si]===myPeer,tk=s&&s.se[k.si],c=mine?"#5fbf9f":tk?"#bfa486":"#e0835f",x=k.x,y=k.y;inkR(x-25,y-14,50,11,5,c,3.2);inkL(SI,5.4,[x-21,y-5,x-21,y+5],[x+21,y-5,x+21,y+5])}
function ymDrawSnack(q,t){const k=q[1],x=q[2],y=q[3],b=Math.sin(t*3+q[0])*2.5;
  if(k===2){ctx.fillStyle="rgba(35,34,45,.2)";ctx.beginPath();ctx.ellipse(x,y+12,34,9,0,0,7);ctx.fill();inkC(x,y+6,33,"#fffdf8",3.2,11);ctx.fillStyle="#d7ecff";ctx.beginPath();ctx.ellipse(x,y+5,24,7,0,0,7);ctx.fill()}
  else if(k===1){ctx.fillStyle="rgba(35,34,45,.2)";ctx.beginPath();ctx.ellipse(x,y+13,30,9,0,0,7);ctx.fill();tdArt(x,y+4,g=>{SP(g,"M-28 -7L28 -7L22 13L-22 13Z","#c98d55",3.4);SL(g,"M-25 3L25 3M-11 -6L-9 12M11 -6L9 12","#94623c",2.6)})}
  else{ctx.fillStyle="rgba(35,34,45,.2)";ctx.beginPath();ctx.ellipse(x,y+9,16,6,0,0,7);ctx.fill()}
  ctx.fillStyle="#000";ctx.textAlign="center";ctx.font=`${[38,42,52][k]}px ${FONT_D}`;ctx.fillText(YM.K[k].i,x,y+(k===2?4:k===1?4:10)+(k===0?b:b*.4));
  if(k===2)for(let i=0;i<2;i++){const u=(t*.7+i*.5)%1;tdArt(x+(i?27:-27),y-20-u*12,g=>SF(g,SSTAR(0,0,7,.4),"#ffd35c"),1-u)}}

// ---------- the teacher ----------
function ymDrawTeacher(s,t){const T=s.te,look=T.p==="l",w=T.p==="w",bx=640+Math.sin(t*1.1)*118;if(T.p==="b")xtL.tx=bx;else{const k=xtL.tx??640;xtL.tx=k+(640-k)*Math.min(1,lastDt*(look?9:2))}
  const x=xtL.tx,y=140,sh=w?Math.sin(t*64)*2.4:0,wr=T.p==="b"?Math.sin(t*11)*5:0,pop=look?1.16+.1*Math.max(0,1-(Date.now()-T.t)/220):1.08;
  tdArt(x+sh,y,g=>{
    if(look){ // glasses on, stick in hand
      SL(g,"M34 -16L70 -60",SI,7);SL(g,"M34 -16L70 -60","#c98d55",3.4);
      SP(g,"M-34 16C-38 -26 -20 -42 0 -42C20 -42 38 -26 34 16Z","#7fbf9f",4);SP(g,"M-12 -41L0 -20L12 -41C6 -46 -6 -46 -12 -41Z","#fffdf8",3);SP(g,"M-4 -24L4 -24L6 -6L0 0L-6 -6Z","#ff7a70",2.6);SP(g,"M20 -30C34 -30 42 -20 38 -10C30 -8 22 -14 18 -20Z","#7fbf9f",3.6);SP(g,SE(36,-13,7,7),"#ffe0c8",3);
      SP(g,SE(0,-68,30,28),"#ffe0c8",4);SP(g,"M-32 -66C-36 -104 36 -104 32 -66C26 -82 12 -86 0 -84C-14 -84 -26 -80 -32 -66Z","#6a4636",3.8);SP(g,SE(0,-101,13,11),"#6a4636",3.6);SP(g,SE(0,-93,11,4),"#ff9fb4",2.6);
      for(const k of[-1,1]){SP(g,SE(k*12,-65,11,10.5),"#fffdf8",3.4);SF(g,SE(k*10,-63,4,5.4),SI)}SL(g,"M-2 -66L2 -66",SI,3);SL(g,"M-23 -83L-4 -75M23 -83L4 -75",SI,4.4);SL(g,"M-8 -46C-4 -52 4 -52 8 -46",SI,3.6);SF(g,SE(-21,-53,5,3.4),"#ff9a8a");SF(g,SE(21,-53,5,3.4),"#ff9a8a")}
    else{SP(g,"M-34 16C-38 -26 -20 -42 0 -42C20 -42 38 -26 34 16Z","#7fbf9f",4);SF(g,"M-3 -40L3 -40L3 14L-3 14Z","#6aa98a");SP(g,"M-12 -42L12 -42L8 -34L-8 -34Z","#fffdf8",2.8);
      SP(g,SE(0,-68,30,28),"#6a4636",4);SF(g,"M-20 -78C-12 -90 6 -92 14 -86C4 -84 -10 -80 -20 -78Z","#8a6250");SP(g,SE(0,-98,14,12),"#6a4636",3.8);SP(g,SE(0,-89,12,4.4),"#ff9fb4",2.8);SP(g,SE(-30,-64,5,7),"#ffe0c8",3);SP(g,SE(30,-64,5,7),"#ffe0c8",3)}},pop);
  if(!look){const hx=x+54+wr*.6,hy=y-86+wr;ctx.strokeStyle=SI;ctx.lineCap="round";ctx.lineWidth=17;ctx.beginPath();ctx.moveTo(x+26,y-24);ctx.lineTo(hx,hy);ctx.stroke();ctx.strokeStyle="#7fbf9f";ctx.lineWidth=10;ctx.stroke();inkC(hx,hy,7.5,"#ffe0c8",3);inkL(SI,6,[hx+3,hy-7,hx+7,hy-14]);inkL("#fffdf8",3,[hx+3,hy-7,hx+7,hy-14]);ctx.lineCap="butt";
    if(T.p==="b")for(let i=0;i<3;i++){const u=(t*2+i/3)%1;ctx.globalAlpha=1-u;ctx.fillStyle="#f4fff6";ctx.beginPath();ctx.arc(hx+6+Math.sin(i*5)*7,hy-10+u*22,2.2,0,7);ctx.fill();ctx.globalAlpha=1}}
  if(w){const b=1+Math.sin(t*22)*.08;tdArt(x+58,y-94,g=>{SP(g,"M-15 -34L15 -34L9 6L-9 6Z",T.loud?"#ff5a6e":"#ffcf3d",5);SP(g,SE(0,22,10,10),T.loud?"#ff5a6e":"#ffcf3d",5)},b)}
  if(look)for(const k of[-1,1])for(let i=0;i<2;i++){const u=(t*1.5+i*.5)%1;ctx.globalAlpha=1-u;inkC(x+k*(42+u*20),y-94-u*18,5+u*7,"#fffdf8",2.4);ctx.globalAlpha=1}}
// noise bar: one ear by the teacher, one colour per level
function ymNoise(s){const w=122,x=746,y=170,u=s.nz/100,c=u>.75?"#ff7a5c":u>.45?"#ffd35c":"#8fe3c8",sh=u>.75?Math.sin(performance.now()*.05)*2:0;inkR(x+sh,y,w,24,12,"#fffdf8",3.6);if(u>.02)inkR(x+sh,y,Math.max(22,w*u),24,12,c,3.6);ctx.textAlign="center";ctx.fillStyle="#000";ctx.font=`34px ${FONT_D}`;ctx.fillText("👂",x-14+sh,y+25)}
function ymPic(){const g=(c,hat)=>({f:1,s:"ok",color:me.color,hat:me.hat,eye:me.eye,name:"",og:1,sp:-1e9,noSh:1});return g()}
function ymHowTo(t){const b=Math.sin(t*5)*3,kid=(x,y,k)=>{ctx.save();ctx.translate(x,y);ctx.scale(k,k);drawChar(ctx,Object.assign(ymPic(),{x:-PW/2,y:-PH/2}),t);ctx.restore()},em=(e,x,y,z)=>{ctx.fillStyle="#000";ctx.textAlign="center";ctx.font=`${z}px ${FONT_D}`;ctx.fillText(e,x,y)};
  const tch=(look,x,y,k)=>{ctx.save();ctx.translate(x,y);ctx.scale(k,k);const keep=xtL.tx;xtL.tx=640;ctx.translate(-640,-100);ymDrawTeacher({te:{p:look?"l":"x",t:0}},t);xtL.tx=keep;ctx.restore()};
  howTo([{t:"간식 줍기",bg:"#f6dcae",d(){em("🍬",-66,24+b,46);em("🍟",0,24-b,54);em("🍰",68,26+b,60)}},
    {t:"꾹 = 냠냠",bg:"#cfeaff",d(){kid(-22,8,1.35);em("🍰",38,30,44);for(let i=0;i<3;i++){const u=(t*1.6+i/3)%1;ctx.globalAlpha=1-u;outlined(ctx,"+3",60+i*8,-6-u*34,"#ffcf3d",22,FONT_D,5);ctx.globalAlpha=1}}},
    {t:"돌아보면 의자로",bg:"#ffd9d4",d(){tch(true,-48,16,.72);ymDrawChair({x:52,y:22},"me");kid(52,2,1.1);ymChairBack({x:52,y:44,si:-9})}},
    {t:"시끄러우면 들킴",bg:"#f6dcae",d(){em("👂",-66,16,46);inkR(-40,-12,122,24,12,"#fffdf8",3.6);inkR(-40,-12,122*(.55+.4*Math.abs(Math.sin(t*1.6))),24,12,"#ff7a5c",3.6);em("🍟",30,56,34)}}])}
