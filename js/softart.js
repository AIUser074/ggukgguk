"use strict";
// ---------- 말랑 그림체: SVG 패스 + 손그림처럼 살짝 떨리는 굵은 선, 그라데이션 없이 납작한 색 ----------
// Everything is authored as SVG path strings facing right; rp() roughens a path once and caches it (3 wobbles → "boiling" line).
const SI="#23222d",SNS="http://www.w3.org/2000/svg",_sp=document.createElementNS(SNS,"path"),_spc=new Map();
let sV=0;
function rp(d,amp){const key=sV+(amp||"")+d;let p=_spc.get(key);if(p)return p;if(_spc.size>4000)_spc.clear();
  p=new Path2D();let sd=sV*977+7;for(let i=0;i<d.length;i++)sd=(sd*31+d.charCodeAt(i))|0;const R=()=>{sd=(sd*1103515245+12345)&0x7fffffff;return sd/0x7fffffff};
  for(const sub of d.split(/(?=M)/)){if(!sub.trim())continue;_sp.setAttribute("d",sub);const L=_sp.getTotalLength(),cl=/z\s*$/i.test(sub),n=Math.max(6,Math.ceil(L/2.6)),A=Math.min(amp||.36,L/110);
    // a few uneven waves (whole numbers of cycles so closed shapes meet) read as a hand, one even wave reads as a cookie cutter
    const w=[],N=L<30?2:5;for(let k=0;k<N;k++)w.push([Math.max(1,Math.round(L/(k<1?26:k<3?7+R()*7:3+R()*2.5))),R()*6.28,R()*6.28,(k<1?1:k<3?.75:.5)*(.6+R()*.8)]);
    const P=[];for(let i=0;i<(cl?n:n+1);i++){const q=_sp.getPointAtLength(L*i/n),a=i/n*6.2832;let x=q.x,y=q.y;for(const[f,p1,p2,m]of w){x+=A*m*Math.sin(a*f+p1);y+=A*m*Math.sin(a*f+p2)}P.push([x,y])}
    // through the midpoints, so few points still give a smooth line
    const m=P.length,M=(u,v)=>[(u[0]+v[0])/2,(u[1]+v[1])/2];if(cl){const s=M(P[m-1],P[0]);p.moveTo(s[0],s[1]);for(let i=0;i<m;i++){const q=M(P[i],P[(i+1)%m]);p.quadraticCurveTo(P[i][0],P[i][1],q[0],q[1])}}
    else{p.moveTo(P[0][0],P[0][1]);for(let i=1;i<m-1;i++){const q=M(P[i],P[i+1]);p.quadraticCurveTo(P[i][0],P[i][1],q[0],q[1])}p.lineTo(P[m-1][0],P[m-1][1])}
    if(cl)p.closePath()}
  _spc.set(key,p);return p}
const SP=(g,d,fill,lw)=>{const p=rp(d);if(fill){g.fillStyle=fill;g.fill(p)}g.strokeStyle=SI;g.lineWidth=lw||2.9;g.lineJoin=g.lineCap="round";g.stroke(p)};
const SF=(g,d,fill)=>{g.fillStyle=fill;g.fill(rp(d,.2))};
const SL=(g,d,col,lw)=>{g.strokeStyle=col||SI;g.lineWidth=lw||2.4;g.lineJoin=g.lineCap="round";g.stroke(rp(d,.25))};
const _sec=new Map();const SE=(x,y,rx,ry,r)=>{const k=x*1e3+y*7.31+rx*.0913+(ry||0)*.00717+(r||0)*3.1e-5;let v=_sec.get(k);if(!v){if(_sec.size>3000)_sec.clear();_sec.set(k,v=SE0(x,y,rx,ry,r))}return v};
const SE0=(x,y,rx,ry,r)=>{ry=ry===undefined?rx:ry;const a=r||0,dx=rx*Math.cos(a),dy=rx*Math.sin(a),k=v=>Math.round(v*100)/100,q=k(a*57.3);return`M${k(x-dx)} ${k(y-dy)}A${rx} ${ry} ${q} 1 1 ${k(x+dx)} ${k(y+dy)}A${rx} ${ry} ${q} 1 1 ${k(x-dx)} ${k(y-dy)}Z`};
const SSTAR=(x,y,r,k)=>{let d="";for(let i=0;i<10;i++){const a=i*Math.PI/5-1.571,q=i%2?r*(k||.5):r;d+=(i?"L":"M")+(x+Math.cos(a)*q).toFixed(1)+" "+(y+Math.sin(a)*q).toFixed(1)}return d+"Z"};
const SHEART=(x,y,s)=>`M${x} ${y+s}C${x-s*1.7} ${y-s*.1} ${x-s} ${y-s*1.2} ${x} ${y-s*.45}C${x+s} ${y-s*1.2} ${x+s*1.7} ${y-s*.1} ${x} ${y+s}Z`;
const _mc=new Map();
function sMix(a,b,k){const key=a+b+k;let v=_mc.get(key);if(v)return v;const P=s=>{const m=/^rgb\((\d+),(\d+),(\d+)/.exec(s);if(m)return[+m[1],+m[2],+m[3]];const n=parseInt(String(s).slice(1,7),16)||0;return[n>>16&255,n>>8&255,n&255]};
  const A=P(a),B=P(b);v="rgb("+A.map((x,i)=>Math.round(x+(B[i]-x)*k)).join(",")+")";_mc.set(key,v);return v}
const sLum=c=>{const n=parseInt(String(c).slice(1,7),16);return isNaN(n)?1:((n>>16&255)*.3+(n>>8&255)*.59+(n&255)*.11)/255};
const sSoft=c=>c==="#ffffff"?c:sMix(c,"#fff3e4",sLum(c)<.3?.14:.24);

const S_BODY="M0 -27C15.5 -27 24.5 -12 24.5 4C24.5 18.5 15 26 0 26C-15 26 -24.5 18.5 -24.5 4C-24.5 -12 -15.5 -27 0 -27Z";
const S_ARM="M-3 -3.8C1 -5.4 7.4 -5.2 9.2 -1.8C10.8 1.8 7.6 4.6 3.8 4.6C1 4.8 -1 4.6 -3.4 3.4";
const S_REACH=k=>`M-4 -3.8C2 -4.4 ${8+k*7} -5.4 ${12+k*8} -4.8C${17+k*8} -4 ${17+k*8} 4 ${12+k*8} 4.8C${8+k*7} 5.4 2 4.4 -4 3.6`;
const ANIMALS=["없음","부엉이","올빼미","너구리","수달","고슴도치"];

// ---- animals: ears/tail behind the body, markings clipped inside it ----
function sAniBack(g,a,C,D,t){
  if(a===1)for(const s of[-1,1])SP(g,`M${s*5} -24C${s*11} -28 ${s*17} -33 ${s*20.5} -35C${s*22.5} -28 ${s*22} -20 ${s*20} -12Z`,C);
  else if(a===3){for(const s of[-1,1]){SP(g,`M${s*4} -24C${s*8} -33 ${s*17} -37 ${s*20.5} -33C${s*24} -28 ${s*22} -20 ${s*19} -13Z`,C);SF(g,`M${s*10} -24C${s*12} -29 ${s*17} -31 ${s*18.5} -29C${s*20} -26 ${s*19} -21 ${s*17} -18Z`,"#f6bcbc")}
    const w=Math.sin(t*3)*.1;g.save();g.translate(-18,17);g.rotate(w);SP(g,"M3 6C-8 9 -19 5 -20 -4C-20 -11 -12 -13 -8 -8C-5 -4 0 -4 4 -5Z",C);SL(g,"M-13.5 -10.5C-12 -7 -13.5 -4 -17.5 -2.5M-8 -7C-7 -3 -9 3 -12 5.5",D,4);SL(g,"M3 6C-8 9 -19 5 -20 -4C-20 -11 -12 -13 -8 -8C-5 -4 0 -4 4 -5",SI,2.9);g.restore()}
  else if(a===4){for(const s of[-1,1])SP(g,SE(s*17.5,-18,5.2),C);g.save();g.translate(-17,19);g.rotate(Math.sin(t*3)*.1);SP(g,"M4 5C-6 8 -17 5 -23 -3C-16 -5 -8 -8 4 -7Z",D);g.restore()}
  else if(a===5){let d="M-20 22L-31 21L-25.5 15L-34 9L-26.5 5.5L-33 -3L-25 -4L-28 -14L-19.5 -13L-20 -24L-11.5 -21L-8 -32L-1.5 -26L6 -33L9 -24L18 -26L17.5 -17L26 -15L23 -7L31 -3L26 3L33 9L26.5 13L31 20L20 22Z";SP(g,d,D)}}
function sAniMark(g,a,C,D){const W="#fff6e6";
  if(a===1||a===2){const m=a===1?"M3 -11C-1 -19 -17 -18 -18 -5C-18 6 -8 10 3 7C14 10 24 6 24 -5C23 -18 7 -19 3 -11Z":"M3 -15C-3 -22 -20 -18 -20 -4C-20 9 -7 13 3 13C13 13 26 9 26 -4C26 -18 9 -22 3 -15Z";
    SF(g,"M-19 28C-19 12 -8 8 2 8C12 8 21 12 21 28Z",sMix(C,W,a===1?.62:.85));SF(g,m,W);if(a===2)SL(g,m,D,1.8);
    for(const[x,y]of[[-7,15],[2,16.5],[11,15],[-2.5,20.5],[6.5,20.5]])SL(g,`M${x-2.6} ${y-1.2}Q${x} ${y+2.2} ${x+2.6} ${y-1.2}`,a===1?C:sMix(C,W,.3),2)}
  else if(a===3){SF(g,"M-14 28C-15 13 -7 10 2 10C11 10 17 13 16 28Z",sMix(C,"#ffffff",.75));SF(g,"M3 -13C-6 -17 -22 -14 -27 0C-20 7 -7 7 -2 2L8 2C13 7 26 7 30 0C27 -14 12 -17 3 -13Z",D);
    for(const x of[-6,12])SF(g,SE(x,-3,6),"#ffffff");SF(g,SE(3,3.5,8,6.5),"#ffffff")}
  else if(a===4){SF(g,"M-21 4C-18 -7 -6 -5 3 -7C12 -5 23 -7 26 4C24 13 12 11 13 15C17 19 17 24 15 29L-11 29C-13 24 -12 19 -8 15C-6 11 -20 13 -21 4Z",sMix(C,W,.76))}
  else if(a===5){SF(g,"M-26 -10C-20 -19 -12 -19 -9 -14C-5 -19 1 -19 4 -14C8 -19 14 -18 17 -13L26 -8L26 -40L-26 -40Z",D)}}

// ---- hats ----
function sHat(g,h,C,t){const cap="M-20.5 -13C-20 -36 20 -36 20.5 -13C10 -9.5 -10 -9.5 -20.5 -13Z";
  if(h===1){for(const s of[-1,1])SP(g,`M-8 -25C${-8+s*4} -35 ${-8+s*17} -37 ${-8+s*16} -27C${-8+s*17} -17 ${-8+s*5} -17 -8 -25Z`,"#ff8fa3");for(const s of[-1,1])SL(g,`M${-8+s*5} -26L${-8+s*10} -28`,"#d95570",2);SP(g,SE(-8,-25.5,4,4.4),"#ff6f8b")}
  else if(h===2){SP(g,"M-12 -22L3 -53L14 -23C6 -18.5 -4 -18.5 -12 -22Z","#8cc4ff");SL(g,"M-6.5 -31C-1 -28.5 5 -29 10 -32M-2 -40.5C1 -39 4 -39 7 -41","#fff6e6",3.6);SL(g,"M-12 -22L3 -53L14 -23");SP(g,SE(3,-54,4.8),"#ffd35c")}
  else if(h===3){for(const s of[-1,1]){SP(g,`M${s*7} -24C${s*10} -31 ${s*15} -35 ${s*20} -40C${s*23} -30 ${s*21} -21 ${s*17} -17Z`,"#f2766b");SL(g,`M${s*13} -26L${s*17.5} -30`,"#ffc0b4",2)}}
  else if(h===4){SP(g,cap,"#ff8073");SL(g,"M0 -30C-4 -24 -5 -18 -4 -12","#d8584f",2);SP(g,"M4 -14.5C14 -18 30 -17 33 -11.5C28 -7.5 13 -8 4 -10.5Z","#e8645a");SF(g,SSTAR(8,-20.5,5.2),"#fff6e6");SP(g,SE(0,-30.5,2.4,1.8),"#e8645a",2.2)}
  else if(h===5){for(let i=0;i<5;i++){const a=i*1.2566-1.57;SP(g,SE(-11+Math.cos(a)*6,-22+Math.sin(a)*6,4.8),"#ffb0d0",2.6)}for(let i=0;i<5;i++){const a=i*1.2566-1.57;SF(g,SE(-11+Math.cos(a)*5,-22+Math.sin(a)*5,4.4),"#ffb0d0")}SP(g,SE(-11,-22,3.2),"#ffd35c",2.2)}
  else if(h===6){for(const s of[-1,1]){SP(g,`M${s*3} -25.5C${s*8} -31 ${s*13} -38 ${s*18.5} -39C${s*22} -33 ${s*22} -23 ${s*20} -13`,C);SF(g,`M${s*9} -26C${s*12} -30 ${s*15} -33 ${s*17.5} -34C${s*19} -29 ${s*18.5} -23 ${s*17} -19Z`,"#f9b9b4")}}
  else if(h===7){const w=Math.sin(t*2.6)*.09;g.save();g.translate(0,-26);g.rotate(w);SL(g,"M0 1C.8 -4 .5 -8 0 -11",SI,4);SP(g,"M0 -11C-3 -20 -13 -22 -17.5 -17C-15 -9.5 -6 -7.5 0 -11Z","#8fcf87");SP(g,"M0 -11C2 -20 12 -23 18 -18C16.5 -10 7 -7.5 0 -11Z","#a6dc97");SL(g,"M-4 -12.5L-10 -15.5M4 -12.8L10.5 -16","#5f9f5e",1.7);g.restore()}
  else if(h===8){SP(g,"M-13 -22L-15.5 -38L-7 -31L.5 -41L8 -31L16.5 -37.5L13.5 -21.5C5 -18 -5 -18.5 -13 -22Z","#ffd35c");SF(g,SE(.5,-26,2.8),"#ff8073");for(const x of[-7.5,8.5])SF(g,SE(x,-25.5,1.9),"#fff6e6")}
  else if(h===9){SP(g,SE(0,-36,6),"#fff6e6");SP(g,"M-20.5 -14C-20 -37 20 -37 20.5 -14Z","#7fd6c2");for(const x of[-11,-4,4,11])SL(g,`M${x} ${-29+Math.abs(x)*.25}L${x*1.1} -19`,"#4fae9b",2);SP(g,"M-22 -18C-10 -14.5 10 -14.5 22 -18C24.5 -13 23.5 -9.5 22 -8C10 -4.5 -10 -4.5 -22 -8C-23.5 -9.5 -24.5 -13 -22 -18Z","#fff6e6")}
  else if(h===10){SP(g,SE(0,-16.5,33,7.5),"#f6d98f");SP(g,"M-16 -18C-16 -36 16 -36 16 -18C8 -14 -8 -14 -16 -18Z","#fbe6a8");SL(g,"M-15.5 -20.5C-7 -17 7 -17 15.5 -20.5","#ff8073",4.2);SL(g,"M-26 -15C-18 -12 -10 -11.5 -5 -11.5","#cfa850",1.8)}
  else if(h===11){SP(g,SE(0,-17,29,7),"#8a6fc4");SP(g,"M-15.5 -18.5C-11 -34 -3 -50 9 -54C17 -56 24 -50 22 -44C17 -47 13 -43 13 -36C13 -29 14 -23 15.5 -18.5C7 -14.5 -7 -14.5 -15.5 -18.5Z","#a98be0");SF(g,SSTAR(-3,-25,4.2),"#ffd35c");SF(g,SSTAR(6,-38,3.4),"#ffd35c")}
  else if(h===12){SP(g,SE(0,-18.5,24,5.6),"#4a4657");SP(g,"M-13.5 -20L-15 -47C-7 -50 7 -50 15 -47L13.5 -20C6 -17 -6 -17 -13.5 -20Z","#5d586c");SL(g,"M-13 -24.5C-6 -21.5 6 -21.5 13 -24.5","#ff8073",4.4);SL(g,"M-9.5 -43L-8.7 -32","#8b859c",2.6)}
  else if(h===13){SL(g,"M-23 -6C-25 -42 25 -42 23 -6",SI,8);SL(g,"M-23 -6C-25 -42 25 -42 23 -6","#fff6e6",3.4);for(const s of[-1,1]){SP(g,SE(s*23.5,-4,5.6,8.6),"#ff8fa3")}SF(g,SE(24.5,-6.5,1.6,3),"#ffd0d8")}
  else if(h===14){SP(g,"M-15 -20C-21 -40 -17 -56 -10 -56C-3 -56 -2 -38 -3 -25Z","#fffaf2");SF(g,"M-12 -26C-15 -39 -13 -50 -10 -50C-7 -50 -6 -38 -6.5 -27Z","#f9b9c0");SP(g,"M4 -25C4 -40 10 -53 18 -52C28 -51 32 -42 31 -35C24 -41 18 -34 15.5 -20Z","#fffaf2");SF(g,"M8 -27C9 -38 13 -47 18.5 -46C22 -45.5 24 -43 25 -41C18 -40 14 -34 12.5 -25Z","#f9b9c0")}
  else if(h===15){for(const s of[-1,1]){SP(g,SE(s*15.5,-23,7.6),C);SF(g,SE(s*15.5,-22.6,3.9),"#f9cdb8")}}
  else if(h===16){SP(g,"M-14 -19L-14.5 -30C-24 -34 -20 -48 -10.5 -45.5C-7 -54 8 -54 11 -45.5C21 -48 24 -34 14.5 -30L14 -19C6 -15.5 -6 -15.5 -14 -19Z","#fffdf8");SL(g,"M-14 -26C-6 -23 6 -23 14 -26","#d9d3cc",2.2);SL(g,"M-5 -31L-5.5 -37M5 -31L5.5 -37","#d9d3cc",2)}
  else if(h===17){SP(g,cap,"#ffd35c");SP(g,"M-4.5 -31.5C-3 -34 3 -34 4.5 -31.5L5 -12L-5 -12Z","#ffe08a",2.4);SP(g,"M-25 -14C-10 -9.5 12 -9.5 30 -14.5C31 -9 26 -7 20 -6.5C6 -4.5 -10 -4.5 -21 -7C-25.5 -8 -26.5 -11 -25 -14Z","#f5bd3f")}
  else if(h===18){for(const s of[-1,1]){SP(g,SE(s*10.5,-32,7.6),"#a4dc86");}SP(g,cap,"#a4dc86");for(const s of[-1,1]){SF(g,SE(s*10.5,-32,6),"#a4dc86");SF(g,SE(s*10.5+1,-32.5,2.3),SI)}SL(g,"M-5 -21C-2 -17.5 5 -17.5 8 -21",SI,2);for(const s of[-1,1])SF(g,SE(1.5+s*11,-19,2.6,1.6),"#f9b9b0")}
  else if(h===19){for(const s of[-1,1])SP(g,`M${s*15} -20C${s*26} -19 ${s*30} -28 ${s*28} -41C${s*22} -37 ${s*21} -30 ${s*13} -29Z`,"#fff3d8");SP(g,cap,"#b9c2cf");SP(g,"M-21 -17C-9 -13 9 -13 21 -17L21.5 -11C10 -7 -10 -7 -21.5 -11Z","#d9a55c");for(const x of[-13,0,13])SF(g,SE(x,-11.6-Math.abs(x)*.09,1.5),"#fff3d8");SL(g,"M-9 -26C-6 -28.5 -3 -29 0 -29","#e6ebf2",2.4)}
  else if(h===20){const b=Math.sin(t*3)*1.6;g.save();g.translate(0,b);SL(g,SE(0,-36,13.5,4.4),SI,7);SL(g,SE(0,-36,13.5,4.4),"#ffdf7a",2.8);g.restore()}}

// ---- eyes & mouth. x = face centre ----
function sEyes(g,e,x,st,happy,blink,ani,ink){const O=[-9,9],y=-3;
  if(st==="squash"||st==="tumble"){for(const o of O)SL(g,`M${x+o-3} ${y-3}L${x+o+3} ${y+3}M${x+o+3} ${y-3}L${x+o-3} ${y+3}`,ink,2.5);return}
  if(blink&&e!==5){for(const o of O)SL(g,`M${x+o-3} ${y}L${x+o+3} ${y}`,ink,2.2);return}
  if(e===5||happy&&(e===0||e===6||e===2||e===8)){for(const o of O)SL(g,`M${x+o-3.6} ${y+1.5}C${x+o-2} ${y-3.4} ${x+o+2} ${y-3.4} ${x+o+3.6} ${y+1.5}`,ink,2.4);if(e!==8)return}
  if(e===0)for(const o of O)SF(g,SE(x+o,y,2.5,2.8),ink);
  else if(e===1)for(const o of O)SL(g,`M${x+o-3.6} ${y}C${x+o-2} ${y+2.6} ${x+o+2} ${y+2.6} ${x+o+3.6} ${y}`,ink,2.4);
  else if(e===2)for(const o of O){SF(g,SE(x+o,y,4,4.6),ink);SF(g,SE(x+o+1.2,y-1.6,1.5),"#fff");SF(g,SE(x+o-1.4,y+1.8,.8),"#fff")}
  else if(e===3){for(const s of[-1,1]){SF(g,SE(x+s*9,y+1,2.5,2.7),ink);SL(g,`M${x+s*13} ${y-6.5}L${x+s*5.5} ${y-3.4}`,ink,2.5)}}
  else if(e===4)for(const o of O)SF(g,SHEART(x+o,y,4.6),"#ff6f8b");
  else if(e===6)for(const o of O)SF(g,SE(x+o,y,1.7),ink);
  else if(e===7)for(const o of O){SP(g,SSTAR(x+o,y,5.6,.52),"#ffd35c",2)}
  else if(e===8)for(const s of[-1,1]){if(!happy)SF(g,SE(x+s*9,y,2.6,3),ink);SL(g,`M${x+s*11} ${y-2}L${x+s*14.4} ${y-4.4}M${x+s*10} ${y-3}L${x+s*12} ${y-6.2}`,ink,1.7)}}
function sMouth(g,k,x,a,ink){const R="#ef7f72"; // k: 0 smile 1 open 2 oh
  if(a===1||a===2){SP(g,k?`M${x-4} 1C${x-2} -1.5 ${x+2} -1.5 ${x+4} 1C${x+3} 4 ${x+1.5} 8 ${x} 9.5C${x-1.5} 8 ${x-3} 4 ${x-4} 1Z`:`M${x-3.8} 1C${x-2} -1.4 ${x+2} -1.4 ${x+3.8} 1C${x+2.6} 3.6 ${x+1} 5.6 ${x} 6.2C${x-1} 5.6 ${x-2.6} 3.6 ${x-3.8} 1Z`,a===1?"#ffc24a":"#f2a79a",2);if(k)SF(g,SE(x,5,1.5,2),R);return}
  const y=a>=3?4.5:2;if(a>=3){SF(g,SE(x,a===3?1:.6,2.9,2),SI)}
  if(k===1)SP(g,`M${x-3.6} ${y}C${x-1} ${y+1} ${x+1} ${y+1} ${x+3.6} ${y}C${x+3.6} ${y+6.4} ${x-3.6} ${y+6.4} ${x-3.6} ${y}Z`,R,2);
  else if(k===2)SP(g,SE(x,y+2.4,2.3,2.9),R,2);
  else if(a>=3)SL(g,`M${x-4} ${y-.4}C${x-3.4} ${y+2} ${x-.6} ${y+2} ${x} ${y-.6}C${x+.6} ${y+2} ${x+3.4} ${y+2} ${x+4} ${y-.4}`,ink,1.9);
  else SL(g,`M${x-3.4} ${y}C${x-1.8} ${y+2.8} ${x+1.8} ${y+2.8} ${x+3.4} ${y}`,ink,2.2)}

function sFace(g,i,x){
  if(i===1){for(const o of[-9,9])SP(g,SE(x+o,-3,7),"rgba(210,236,255,.35)",2.3);SL(g,`M${x-2} -4C${x-1} -5.4 ${x+1} -5.4 ${x+2} -4M${x-16} -4L${x-21} -5.5`,SI,2.2)}
  else if(i===2){for(const o of[-9,9])SP(g,`M${x+o-7.6} -8L${x+o+7.6} -8C${x+o+8} 1 ${x+o+4} 3.5 ${x+o} 3.5C${x+o-4} 3.5 ${x+o-8} 1 ${x+o-7.6} -8Z`,"#3b3848",2.3);SL(g,`M${x-3} -7.6L${x+3} -7.6`,SI,3);for(const o of[-9,9])SL(g,`M${x+o-4} -4L${x+o-1.5} -1.4`,"#a7a2bb",2)}
  else if(i===3)SP(g,`M${x} 1.5C${x-4} -1.5 ${x-9} .5 ${x-13.5} 4.5C${x-9} 8 ${x-3} 7 ${x} 4C${x+3} 7 ${x+9} 8 ${x+13.5} 4.5C${x+9} .5 ${x+4} -1.5 ${x} 1.5Z`,"#8a5f49",2.2);
  else if(i===4){g.save();g.translate(x-14,4);g.rotate(-.5);SP(g,"M-6 -3.2C-2 -3.6 2 -3.6 6 -3.2C8 -1.5 8 1.5 6 3.2C2 3.6 -2 3.6 -6 3.2C-8 1.5 -8 -1.5 -6 -3.2Z","#fbd9a8",2.1);SF(g,"M-2 -2.4L2 -2.4L2 2.4L-2 2.4Z","#eab87c");g.restore()}
  else if(i===5)for(const k of[-1,1])SF(g,SHEART(x+k*15,4,4.2),"#ff8fa3");
  else if(i===6){SL(g,`M${x-12} 2L${x-21} -3M${x+12} 2L${x+19} -3`,SI,1.8);SP(g,`M${x-12.5} 1C${x-5} -2 ${x+5} -2 ${x+12.5} 1C${x+13.5} 8 ${x+9} 13 ${x} 13.5C${x-9} 13 ${x-13.5} 8 ${x-12.5} 1Z`,"#fdfaf4",2.3);SL(g,`M${x-7} 4.5C${x-3} 5.4 ${x+3} 5.4 ${x+7} 4.5M${x-6} 8.6C${x-3} 9.4 ${x+3} 9.4 ${x+6} 8.6`,"#cfc8c0",1.7)}
  else if(i===7){SL(g,`M${x+15} 1C${x+17} 8 ${x+14} 13 ${x+15} 18`,"#d9a53c",1.8);SP(g,SE(x+9,-3,7.4),"rgba(210,236,255,.35)",3.6);SL(g,SE(x+9,-3,7.4),"#ffd35c",1.5)}
  else if(i===8)SP(g,SSTAR(x+15,3,5.4,.52),"#ffd35c",2);
  else if(i===9)for(const k of[-1,1])SL(g,`M${x+k*13} 2.4L${x+k*22} .4M${x+k*13} 5L${x+k*22} 5.4`,SI,1.7);
  else if(i===10){SL(g,"M-23 -10C-8 -17 10 -16 22 -9",SI,2.3);SP(g,`M${x+2} -8.5C${x+6} -10.5 ${x+13} -10 ${x+16} -7.5C${x+16.5} 0 ${x+12} 3.5 ${x+9} 3.5C${x+5} 3.5 ${x+1.5} 0 ${x+2} -8.5Z`,"#3b3848",2.2)}
  else if(i===11)for(const k of[-1,1])for(const[a,b]of[[-3,0],[0,2.6],[3,0]])SF(g,SE(x+k*14.5+a,2+b,1),"#c07a58")}

function sFit(g,i,C,D){const x=3; // clipped to the body
  if(i===1){SP(g,`M${x-3.5} 11L${x+3.5} 11L${x+2.4} 15.4L${x-2.4} 15.4Z`,"#6f9be8",2.2);SP(g,`M${x-2.4} 15.4L${x+2.4} 15.4L${x+4.6} 22L${x} 25.5L${x-4.6} 22Z`,"#8cb4f5",2.2)}
  else if(i===2){for(const s of[-1,1])SP(g,`M${x} 14C${x+s*3} 9 ${x+s*9.5} 8 ${x+s*9.5} 14C${x+s*9.5} 20 ${x+s*3} 19 ${x} 14Z`,"#ff8073",2.2);SP(g,SE(x,14,2.5),"#ff9d90",2.1)}
  else if(i===3){SP(g,"M-10 14C-13 19 -14 23 -14 28L-5 29C-4 24 -3 20 -2 15Z","#ff8073",2.3);SP(g,"M-27 7C-14 13.5 14 13.5 27 7L27 13.5C14 20 -14 20 -27 13.5Z","#ff8073",2.3);for(const a of[-17,-6,6,17])SL(g,`M${a} ${11.6-Math.abs(a)*.07}L${a-.8} ${17-Math.abs(a)*.09}`,"#fff6e6",3)}
  else if(i===4)SF(g,SE(2,19,14.5,11.5),sMix(C,"#fffaf0",.72));
  else if(i===5)for(const[a,b,r]of[[-13,-15,3.4],[9,-19,2.6],[-18,8,3.2],[17,13,3.6],[2,19,3],[-8,20,2.2],[19,-6,2.4]])SF(g,SE(a,b,r),D);
  else if(i===6){for(const y of[-19,11,19])SL(g,`M-27 ${y-2}C-12 ${y+2.5} 12 ${y+2.5} 27 ${y-2}`,D,3.6)}
  else if(i===7){for(const s of[-1,1])SL(g,`M${s*19} 2C${s*17} 7 ${s*13} 11 ${s*12} 16`,SI,7);for(const s of[-1,1])SL(g,`M${s*19} 2C${s*17} 7 ${s*13} 11 ${s*12} 17`,"#7ea6ee",3.2);SP(g,"M-28 15C-12 18 12 18 28 15L28 30L-28 30Z","#7ea6ee",2.3);for(const s of[-1,1])SF(g,SE(s*11.5,18,2),"#ffd35c");SL(g,"M-4 21C-4 25 8 25 8 21","#5b80c4",1.8)}
  else if(i===8){SL(g,"M-20 8C-10 17 14 17 22 8","#fff6e6",2);for(const[a,b]of[[-13,12.2],[-6,14.6],[10,14.6],[17,12]])SP(g,SE(a,b,2),"#fffaf2",1.7);SP(g,SHEART(2,17,3.8),"#ff8fa3",1.8)}
  else if(i===9)SP(g,SHEART(2,16,6.2),"#ff8fa3",2.3)}

function sBack(g,i,C,D,t){
  if(i===1){const w=Math.sin(t*4)*.05;g.save();g.transform(1,0,w,1,0,0);SP(g,"M-17 -17C-31 -9 -36 8 -38 22C-32 20 -28 26 -21 24C-10 30 -4 26 0 28C6 30 12 25 21 24C28 26 32 20 38 22C36 8 31 -9 17 -17Z","#ff8073");SL(g,"M-29 3C-31 9 -32 14 -32 18M29 3C31 9 32 14 32 18","#d8584f",2);g.restore()}
  else if(i===2||i===3){const r=Math.sin(t*(i===2?5:7))*.12;for(const s of[-1,1]){g.save();g.translate(s*19,0);g.scale(s,1);g.rotate(-.12-r);
    if(i===2){SP(g,"M-2 5C0 -10 12 -20 22 -19C28 -17 26 -12 23 -10C28 -9 26 -3 22 -3C25 0 21 5 16 4C14 9 4 10 -2 8Z","#fffdf8");SL(g,"M10 -7L20 -10M10 -1L18 -3","#cfd6e6",1.9)}
    else{SP(g,"M-2 6C2 -6 7 -14 12 -20C18 -16 25 -15 30 -17C28 -11 27 -6 28 0C23 -2 19 0 18 6C13 3 7 4 -2 9Z","#8d76b8");SL(g,"M12 -17C13 -9 15 -2 17 3","#6a5594",1.9)}g.restore()}}
  else if(i===4){SP(g,"M-19 -11C-30 -14 -37 -9 -37 1C-37 12 -35 19 -28 19L-15 19Z","#e0a56b");SP(g,"M-20 4L-35.5 5C-37.5 10 -36 16 -33 17L-20 17Z","#f0bf88",2.3);SL(g,"M-25 -13C-30 -20 -34 -18 -31 -12",SI,2.6)}
  else if(i===5){g.save();g.translate(-19,17);g.rotate(Math.sin(t*3)*.14);SL(g,"M2 2C-14 6 -20 -4 -16 -15C-15 -19 -11 -21 -9 -19",SI,9.6);SL(g,"M2 2C-14 6 -20 -4 -16 -15C-15 -19 -11 -21 -9 -19",C,4.6);SL(g,"M-14.5 -17C-13 -19.5 -11 -20 -9 -19",D,4.4);g.restore()}
  else if(i===6){g.save();g.translate(-24,10);g.rotate(Math.sin(t*2)*.07);SL(g,"M0 0C-3 -12 -11 -20 -9 -33",SI,1.7);SP(g,"M-9 -60C1 -60 4 -51 2 -45C0 -38 -5 -34 -9 -34C-13 -34 -18 -38 -20 -45C-22 -51 -19 -60 -9 -60Z","#ff8fa3");SP(g,"M-11.5 -31L-6.5 -31L-9 -35Z","#ff8fa3",2);SL(g,"M-15 -52C-14 -54 -13 -55 -11 -55.5","#ffd8de",2.4);g.restore()}}

// ---- the whole character ----
const S_UNDER=new Set([3,6,14,15]); // ears & horns grow from behind the head
const _dc0=drawChar;
function drawCharSoft(g,c,t){
  if(!c.color)c.color="#e9e4f5";
  if((c.team===undefined||c.team===null)&&G.m==="sqtug"&&c.peer&&typeof twTeam==="function"){const k=twTeam(c.peer);if(k>=0)c.team=k}
  const team=c.team!==undefined&&c.team!==null;if(team&&G.ph==="play"&&!c.ghost)c=Object.assign({},c,{color:TEAM[c.team]});
  const LK=lookDec(c.hat),A=LK.ani|0,base=sSoft(c.color),dark=sLum(c.color)<.3,C=A===5?sMix(base,"#ffecd0",.88):base,D=dark?sMix(base,"#ffffff",.2):sMix(base,"#4a3440",A===5?.12:.34);
  const cx=c.x+PW/2,by=c.y+PH,f=(c.f||1)<0?-1:1,seed=nameSeed(c.name),ok=c.s==="ok";sV=(Math.floor(t*4.5+seed*3)%3+3)%3;
  g.save();const ga=c.ghost?.35:c.im&&c.s!=="squash"&&Math.floor(t*10)%2?.4:1;g.globalAlpha=ga;
  g.translate(cx,by+(c.ghost?Math.sin(t*3+cx)*4-6:0));
  const air=ok&&c.og===0,vy=c.vy||0,run=c.moving&&ok&&!air,ph=t*15+seed*6,step=Math.sin(ph),sp=c.sp>=0&&c.sp<260?c.sp:-1,held=c.s==="held";
  let sx=1,sy=1,rot=0,lift=0,sk=0;
  if(c.s==="squash"){sx=1.45;sy=.42}else if(c.s==="tumble")rot=t*14*f;else if(held)rot=Math.sin(t*20)*.22;
  else if(air){if(vy<-150){sx=.92;sy=1.1}else if(vy>250){sx=.96;sy=1.05}}
  else if(run){const b=Math.abs(step);lift=b*4.5;sy=.95+b*.08;sx=1.04-b*.06;sk=.16+step*.05}
  else{sy=1+Math.sin(t*2.6+seed*9)*.024;sx=2-sy}
  if(c.zom&&ok)rot+=Math.sin(t*2.2+seed*5)*.09;
  let pk=0;if(sp>=0){pk=sp<70?-sp/70:sp<170?1:1-(sp-170)/90;sk+=.22*pk;sx*=1+.08*Math.max(0,pk);sy*=1-.05*Math.max(0,pk)}
  const hk=c.peer||(c.isMe?myPeer:null),fl=hk&&HITT.has(hk)?1-(performance.now()-HITT.get(hk))/260:0;if(fl>0){sx*=1+.26*fl;sy*=1-.22*fl;rot+=Math.sin(performance.now()*.09)*.22*fl}
  if(!c.ghost&&!c.noSh){g.fillStyle="rgba(20,20,40,.2)";g.beginPath();g.ellipse(0,0,PW*.56*sx*(air?.8:1-lift*.03),5.4,0,0,7);g.fill()}
  // little feet
  if(c.s!=="squash"){const sw=run?step*7:0;for(const k of[-1,1]){const x=k*8.5+(run?(k<0?sw:-sw):0),y=-2.4+(air?-4:0)-(run&&((k<0)===(step>0))?Math.abs(step)*4:0)+(held?Math.sin(t*30)*4*k:0);g.save();g.translate(x+f*1.5,y);SP(g,SE(0,0,5.6,3.4),C,2.7);g.restore()}}
  g.translate(0,-26*sy-lift-(c.s==="squash"?0:2.5));g.rotate(rot);g.scale(sx*f,sy);if(sk)g.transform(1,0,-sk*.9,1,sk*8,0);
  const X=3; // face looks a touch toward where I'm heading
  sBack(g,LK.back,C,D,t);if(A)sAniBack(g,A,C,D,t);if(c.zom&&0)return;
  if(!c.crown&&S_UNDER.has(LK.hat))sHat(g,LK.hat,C,t);
  const bp=rp(S_BODY);g.fillStyle=C;g.fill(bp);
  g.save();g.clip(bp);if(A)sAniMark(g,A,C,D);
  if(LK.fit)sFit(g,LK.fit,C,D);
  const mask=dark&&A!==1&&A!==2&&A!==3&&A!==4;if(mask)SF(g,"M3 -10C-3 -16 -18 -14 -18 -2C-18 8 -7 10 3 10C13 10 24 8 24 -2C24 -14 9 -16 3 -10Z","#fff6e6");
  if(c.band||team){SL(g,"M-28 9C-12 14.5 12 14.5 28 9",SI,8.4);SL(g,"M-28 9C-12 14.5 12 14.5 28 9",c.band||TEAM[c.team],4.6)}
  if(c.zom)for(const[x,y,a,b]of[[-13,12,6,4.6],[8,19,4,3],[-6,-18,4,3]])SF(g,SE(x,y,a,b),"rgba(70,110,60,.4)");
  if(fl>0){g.fillStyle=`rgba(255,255,255,${.85*fl})`;g.fillRect(-40,-40,80,80)}
  g.restore();g.strokeStyle=SI;g.lineWidth=3.1;g.lineJoin="round";g.stroke(bp);
  if(LK.back===4)SL(g,"M-15 -14C-10 -8 -11 0 -19 9","#c98d55",3);
  if((ok||held)&&!c.zom&&LK.face!==5)for(const k of[-1,1])SF(g,SE(X+k*14.5,3,4,2.5),"#f9b5ab");
  const happy=air&&vy<120||c.crown&&!run,blink=ok&&((t*.31+seed*3)%1)<.035;
  if(c.zom){SF(g,SE(X-9,-3,5),"#fffbe8");SL(g,SE(X-9,-3,5),SI,2);SF(g,SE(X-9+Math.round(Math.sin(t*1.3+seed)),-3,1.7),SI);SL(g,`M${X+6} -6L${X+12} 0M${X+12} -6L${X+6} 0`,SI,2.4);SL(g,`M${X-16} -15L${X-4} -17M${X-13} -18L${X-12} -13M${X-8} -19L${X-7} -14`,SI,1.8);
    if(!held)SP(g,`M${X-6} 5L${X-3} 7L${X} 5L${X+3} 7L${X+6} 5C${X+6} 13 ${X-6} 13 ${X-6} 5Z`,"#5a3a4a",2)}
  else{sEyes(g,LK.face===2?9:c.eye|0,X,c.s,happy,blink,A,SI);if(LK.face!==6)sMouth(g,held||sp>=0&&sp<170||c.s==="tumble"?2:run||happy?1:0,X,A,SI);
    if(A===4)for(const k of[-1,1])SL(g,`M${X+k*18} 3L${X+k*25} 1.6M${X+k*18} 6L${X+k*25} 7`,SI,1.6)}
  if(LK.face)sFace(g,LK.face,X);
  if(!c.crown&&LK.hat&&!S_UNDER.has(LK.hat)){const u=LK.hat===9||LK.hat===17?-3.5:0;if(u)g.translate(0,u);sHat(g,LK.hat,C,t);if(u)g.translate(0,-u)}
  // stubby arms on top of the body
  if(c.s!=="squash"){const arm=(s,a,len)=>{g.save();g.translate(s*18.5,8);g.scale(s,1);g.rotate(a);SP(g,len?S_REACH(len):S_ARM,C,2.8);g.restore()};
    const idle=Math.sin(t*2.6+seed*9)*.06;let l=.42+idle,r=.42-idle;
    if(run){l=step*.55;r=-step*.55}if(air){l=-.85+Math.sin(t*18)*.12;r=-.75-Math.sin(t*18)*.12}if(held){l=-.7+Math.sin(t*25)*.6;r=-.7-Math.sin(t*25)*.6}if(c.zom&&ok){r=-.25;l=.2}
    arm(-1,l);if(pk>0){const n=Math.max(1,Math.round(pk*3));arm(1,-.1,n);if(pk>.5){const hx=36+n*8;SL(g,`M${Math.round(hx)+3} -2L${Math.round(hx)+8} -5M${Math.round(hx)+4} 5L${Math.round(hx)+10} 5M${Math.round(hx)+3} 12L${Math.round(hx)+8} 15`,"#fff",2.4)}}else arm(1,pk<0?.7:r,c.zom&&ok?1:0)}
  g.restore();g.globalAlpha=ga;
  if(c.crown){g.save();g.translate(cx,c.y+24+(c.s==="squash"?PH*.55:0));sV=0;sHat(g,8,C,t);g.restore()}
  g.globalAlpha=1;
  if(c.s==="squash")for(let i=0;i<3;i++){const a=t*5+i*2.1;g.save();g.translate(cx+Math.cos(a)*24,c.y+PH-38+Math.sin(a)*6);SP(g,SSTAR(0,0,6,.52),"#ffd35c",2.2);g.restore()}
  if(c.noLabel)return;
  sLabel(g,c,t,cx,LK,A,team)}
function sLabel(g,c,t,cx,LK,A,team){
  g.textAlign="center";const label=(c.host?"👑 ":"")+c.name+(c.isMe?" (나)":"");
  const ny=c.y-(c.s==="squash"?-PH*.4:14)-(c.crown?18:LK.hat?(HAT_TALL.has(LK.hat)?26:14):A?6:0)-(c.lo||0);
  g.globalAlpha=c.ghost?.5:1;outlined(g,label,cx,ny,team&&G.ph==="play"?(c.team?"#9cc8ff":"#ffa0ac"):c.isMe?"#ffcf3d":"#f4eefc",17,FONT_B,4);g.globalAlpha=1;
  if(c.s==="held")outlined(g,"연타해서 탈출!",cx,ny-20,"#ff5a7a",15,FONT_B,4);if(c.bomb)drawBomb(g,cx,ny-34,t,G.bomb.fz);
  if(c.emo&&Date.now()-c.emoT<Math.max(2600,c.emo.length*220)){g.font=`20px ${FONT_B}`;const w=g.measureText(c.emo).width+22,bx=cx-w/2,byy=ny-56-(c.bomb?30:0);
    g.fillStyle=SI;roundRect(g,bx-2.5,byy-2.5,w+5,37,14);g.fill();g.fillStyle="#fff";roundRect(g,bx,byy,w,32,12);g.fill();g.beginPath();g.moveTo(cx-6,byy+31);g.lineTo(cx,byy+42);g.lineTo(cx+6,byy+31);g.fill();g.fillStyle=SI;g.textAlign="center";g.fillText(c.emo,cx,byy+23)}}
drawChar=drawCharSoft;
