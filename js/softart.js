"use strict";
// ---------- 말랑 그림체: SVG 패스 + 손그림 느낌의 굵은 선, 그라데이션 없이 납작한 색 ----------
// Everything is authored as SVG path strings facing right; rp() roughens a path once and caches it (a still, slightly uneven hand line).
const SI="#23222d",SNS="http://www.w3.org/2000/svg",_sp=document.createElementNS(SNS,"path"),_spc=new Map();

function rp(d,amp){const key=(amp||"")+d;let p=_spc.get(key);if(p)return p;if(_spc.size>4000)_spc.clear();
  p=new Path2D();let sd=7;for(let i=0;i<d.length;i++)sd=(sd*31+d.charCodeAt(i))|0;const R=()=>{sd=(sd*1103515245+12345)&0x7fffffff;return sd/0x7fffffff};
  for(const sub of d.split(/(?=M)/)){if(!sub.trim())continue;_sp.setAttribute("d",sub);const L=_sp.getTotalLength(),cl=/z\s*$/i.test(sub),n=Math.max(6,Math.ceil(L/2.6)),A=Math.min(amp||.24,L/160);
    // a few uneven waves (whole numbers of cycles so closed shapes meet) read as a hand, one even wave reads as a cookie cutter
    const w=[],N=L<30?1:3;for(let k=0;k<N;k++)w.push([Math.max(1,Math.round(L/(k<1?26:k<3?7+R()*7:3+R()*2.5))),R()*6.28,R()*6.28,(k<1?1:k<3?.75:.5)*(.6+R()*.8)]);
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

const S_BODY0="M0 -27C15.5 -27 24.5 -12 24.5 4C24.5 18.5 15 26 0 26C-15 26 -24.5 18.5 -24.5 4C-24.5 -12 -15.5 -27 0 -27Z";
const S_ARM="M-3 -3.8C1 -5.4 7.4 -5.2 9.2 -1.8C10.8 1.8 7.6 4.6 3.8 4.6C1 4.8 -1 4.6 -3.4 3.4";
const S_REACH=k=>`M-4 -3.8C2 -4.4 ${8+k*7} -5.4 ${12+k*8} -4.8C${17+k*8} -4 ${17+k*8} 4 ${12+k*8} 4.8C${8+k*7} 5.4 2 4.4 -4 3.6`;
// ---- 동물·특별 캐릭터 ----
// c: natural colour · C/D: derived fur/marking colours · tail(live, wags) · back(behind the body) · mark(clipped inside) · front(over the hat)
// m: mouth "beak"|"nose"|"snout"|"plain" · eyes: own default eyes (eye 0) · body: own outline · up: extra room under the name tag
const SW="#fff6e6",S2=[-1,1],S_OR="#ffb347",S_PK="#f9b9b4";
const sEar=(g,s,d,di,C,I)=>{SP(g,d,C);if(di)SF(g,di,I||S_PK)};
const roundEars=(g,C,I,x,y,r)=>{for(const s of S2){SP(g,SE(s*x,y,r),C);if(I)SF(g,SE(s*x,y+.6,r*.52),I)}};
const triEars=(g,C,I)=>{for(const s of S2)sEar(g,s,`M${s*3} -25.5C${s*8} -31 ${s*13} -38 ${s*18.5} -39C${s*22} -33 ${s*22} -23 ${s*20} -13Z`,`M${s*9} -26C${s*12} -30 ${s*15} -33 ${s*17.5} -34C${s*19} -29 ${s*18.5} -23 ${s*17} -19Z`,C,I)};
const muzzle=(g,rx,ry,c)=>SF(g,SE(3,4,rx||9,ry||6.4),c||SW);
const belly=(g,c)=>SF(g,"M-13 28C-15 14 -8 10 1 10C10 10 17 14 15 28Z",c);
const wag=(g,x,y,t,fn)=>{g.save();g.translate(x,y);g.rotate(Math.sin(t*3)*.11);fn();g.restore()};
const ANI=[null,
 {n:"부엉이",c:"#b8783a",m:"beak",bk:"#ffc24a",back(g,C){for(const s of S2)SP(g,`M${s*5} -24C${s*11} -28 ${s*17} -33 ${s*20.5} -35C${s*22.5} -28 ${s*22} -20 ${s*20} -12Z`,C)},mark(g,C,D){sOwl(g,1,C,D)},up:6},
 {n:"올빼미",c:"#e0a55a",m:"beak",bk:"#f2a79a",mark(g,C,D){sOwl(g,2,C,D)}},
 {n:"너구리",c:"#8f8a8a",m:"nose",ny:1,back(g,C){for(const s of S2)sEar(g,s,`M${s*4} -24C${s*8} -33 ${s*17} -37 ${s*20.5} -33C${s*24} -28 ${s*22} -20 ${s*19} -13Z`,`M${s*10} -24C${s*12} -29 ${s*17} -31 ${s*18.5} -29C${s*20} -26 ${s*19} -21 ${s*17} -18Z`,C)},
  tail(g,C,D,t){wag(g,-18,17,t,()=>{const d="M3 6C-8 9 -19 5 -20 -4C-20 -11 -12 -13 -8 -8C-5 -4 0 -4 4 -5";SP(g,d+"Z",C);SL(g,"M-13.5 -10.5C-12 -7 -13.5 -4 -17.5 -2.5M-8 -7C-7 -3 -9 3 -12 5.5",D,4);SL(g,d,SI,2.9)})},
  mark(g,C,D){belly(g,sMix(C,"#ffffff",.75));SF(g,"M3 -13C-6 -17 -22 -14 -27 0C-20 7 -7 7 -2 2L8 2C13 7 26 7 30 0C27 -14 12 -17 3 -13Z",D);for(const x of[-6,12])SF(g,SE(x,-3,6),"#ffffff");SF(g,SE(3,3.5,8,6.5),"#ffffff")},up:6},
 {n:"수달",c:"#94552f",m:"nose",wh:1,back(g,C){roundEars(g,C,0,17.5,-18,5.2)},tail(g,C,D,t){wag(g,-17,19,t,()=>SP(g,"M4 5C-6 8 -17 5 -23 -3C-16 -5 -8 -8 4 -7Z",D))},
  mark(g,C){SF(g,"M-21 4C-18 -7 -6 -5 3 -7C12 -5 23 -7 26 4C24 13 12 11 13 15C17 19 17 24 15 29L-11 29C-13 24 -12 19 -8 15C-6 11 -20 13 -21 4Z",sMix(C,SW,.76))}},
 {n:"고슴도치",c:"#8a5a3a",m:"nose",C:b=>sMix(b,"#ffecd0",.88),D:b=>sMix(b,"#4a3440",.12),
  back(g,C,D){SP(g,"M-20 22L-31 21L-25.5 15L-34 9L-26.5 5.5L-33 -3L-25 -4L-28 -14L-19.5 -13L-20 -24L-11.5 -21L-8 -32L-1.5 -26L6 -33L9 -24L18 -26L17.5 -17L26 -15L23 -7L31 -3L26 3L33 9L26.5 13L31 20L20 22Z",D)},
  mark(g,C,D){SF(g,"M-26 -10C-20 -19 -12 -19 -9 -14C-5 -19 1 -19 4 -14C8 -19 14 -18 17 -13L26 -8L26 -40L-26 -40Z",D)},up:4},
 {n:"고양이",c:"#e0a55a",m:"nose",wh:1,back(g,C){triEars(g,C)},tail(g,C,D,t){wag(g,-19,17,t,()=>{const d="M2 2C-12 6 -19 -3 -15 -13C-13 -18 -9 -18 -8 -15";SL(g,d,SI,9.6);SL(g,d,C,4.6)})},
  mark(g,C,D){belly(g,sMix(C,SW,.75));muzzle(g);SL(g,"M3 -26L3 -16M-4 -25L-3 -17.5M10 -25L9 -17.5",D,3);SL(g,"M-26 7L-19 8M-26 13L-19 13M26 7L22 8",D,2.8)},up:8},
 {n:"강아지",c:"#c98d55",m:"nose",tongue:1,tail(g,C,D,t){g.save();g.translate(-20,13);g.rotate(Math.sin(t*9)*.3);SP(g,"M3 5C-5 5 -13 -1 -13 -9C-12 -13 -8 -13 -6 -9C-4 -5 0 -4 4 -3Z",C);g.restore()},
  mark(g,C,D){belly(g,sMix(C,SW,.8));SF(g,"M3 -27C-1 -14 -9 -2 -7 5C-5 13 11 13 13 5C15 -2 7 -14 3 -27Z",sMix(C,SW,.8));SF(g,SE(12,-4,7.6,8.4),sMix(C,D,.55))},
  front(g,C,D){for(const s of S2)SP(g,`M${s*13} -21C${s*22} -25 ${s*29} -15 ${s*28} -4C${s*27.5} 3 ${s*20.5} 3 ${s*19.5} -4C${s*19} -10 ${s*17} -15 ${s*13} -21Z`,D)}},
 {n:"토끼",c:"#ffffff",m:"nose",back(g,C){for(const s of S2)sEar(g,s,`M${s*3} -23C${s*2} -40 ${s*5} -55 ${s*11} -55C${s*17} -54 ${s*17} -37 ${s*14} -20Z`,`M${s*7.5} -26C${s*7} -38 ${s*8.5} -48 ${s*11} -48C${s*13.5} -47 ${s*13} -36 ${s*11.5} -25Z`,C)},
  tail(g,C){SP(g,SE(-22,17,6.4),sMix(C,"#ffffff",.6))},mark(g,C){belly(g,sMix(C,"#ffffff",.7))},up:26},
 {n:"곰",c:"#8a5a3a",m:"nose",back(g,C){roundEars(g,C,"#eebd9c",16,-22,7.8)},mark(g,C){belly(g,sMix(C,SW,.6));muzzle(g,9.5,7.2,sMix(C,SW,.8))}},
 {n:"판다",c:"#2a2a3a",m:"nose",C:()=>"#fffdf8",D:(b,l)=>l>.8?sMix(b,"#4a3440",.45):b,limb:"D",back(g,C,D){roundEars(g,D,0,16.5,-21.5,7.8)},
  mark(g,C,D){SF(g,"M-30 6C-14 10 14 10 30 6L30 14C14 18 -14 18 -30 14Z",D);for(const s of S2)SF(g,SE(3+s*9.6,-2,5.8,7.2,s*-.5),D)},eyeW:1},
 {n:"여우",c:"#ff9a4d",m:"nose",back(g,C){triEars(g,C,"#5a4048")},tail(g,C,D,t){wag(g,-17,18,t,()=>{SP(g,"M4 5C-8 9 -24 3 -25 -12C-25 -19 -20 -20 -17 -14C-13 -8 -4 -6 4 -5Z",C);SF(g,"M-23.6 -11C-23.6 -17 -20 -18 -18 -13.5C-16.5 -11 -15 -9.5 -13 -8.5L-18 -4C-21 -6 -23 -8 -23.6 -11Z",SW)})},
  mark(g,C){belly(g,sMix(C,SW,.85));SF(g,"M3 3C-3 -3 -14 -5 -26 0C-24 11 -8 14 3 11.5C14 14 28 11 30 0C20 -5 9 -3 3 3Z",SW)},up:8},
 {n:"펭귄",c:"#6ea8ff",m:"beak",bk:S_OR,foot:S_OR,mark(g,C){SF(g,"M3 -9C-2 -17 -18 -16 -18 -3C-18 4 -15 6 -16 12C-17 20 -14 28 -8 30L14 30C20 28 23 20 22 12C21 6 24 4 24 -3C24 -16 8 -17 3 -9Z","#fffdf8")},front(g,C){SP(g,"M-1 -26C-3 -32 1 -36 5 -35C3 -32 4 -29 4 -26Z",C,2.4)}},
 {n:"병아리",c:"#ffcf3d",m:"beak",bk:"#ff9a4d",foot:"#ff9a4d",front(g,C){SL(g,"M0 -26C-2 -31 -6 -33 -8 -31M1 -26C1 -33 3 -36 6 -34",SI,3)},mark(g,C){belly(g,sMix(C,"#ffffff",.5))},up:4},
 {n:"돼지",c:"#ff8ad8",m:"snout",back(g,C){},tail(g,C){for(const[c,w]of[[SI,7],[C,2.6]])SL(g,"M-21 14C-28 18 -36 15 -34 9C-32 4 -26 6 -28 11C-29 14 -34 14 -38 11",c,w)},mark(g,C){belly(g,sMix(C,"#ffffff",.4))},
  front(g,C,D){for(const s of S2)SP(g,`M${s*7} -24.5C${s*10} -33 ${s*19} -35 ${s*24} -30C${s*24} -24 ${s*21} -19 ${s*17} -17C${s*15} -21 ${s*11} -24 ${s*7} -24.5Z`,sMix(C,D,.35))},up:2},
 {n:"개구리",c:"#b6e35a",m:"plain",wide:1,ey:-20.5,mark(g,C){belly(g,sMix(C,SW,.75))},front(g,C){for(const s of S2){SP(g,SE(3+s*10.4,-24,8.4),C);SF(g,SE(3+s*9.6,-21,7.2),C)}},up:8},
 {n:"햄스터",c:"#ffb38a",m:"nose",back(g,C){roundEars(g,C,S_PK,15.5,-22,6.6)},mark(g,C){SF(g,"M3 -8C-4 -4 -9 -4 -15 -2C-27 1 -28 14 -20 18C-16 24 -12 30 -8 32L14 32C18 30 22 24 25 18C32 14 32 1 21 -2C15 -4 10 -4 3 -8Z","#fffaf0")}},
 {n:"코알라",c:"#a7b0c0",m:"none",back(g,C){roundEars(g,C,"#fbe3e3",21,-16,10.5)},mark(g,C){belly(g,sMix(C,"#ffffff",.75))},face(g,k){SP(g,"M3 -4C7.4 -4 8.2 1 7.4 4C6.6 7 -.6 7 -1.4 4C-2.2 1 -1.4 -4 3 -4Z","#4a4657",1.8);SF(g,SE(1.6,-1.4,1.3,1.7),"#8b859c");k?SF(g,SE(3,10,2.6,2),"#ef7f72"):SL(g,"M.4 9.4C1.6 11 4.4 11 5.6 9.4",SI,1.9)}},
 {n:"호랑이",c:"#ffb03d",m:"nose",wh:1,back(g,C){roundEars(g,C,SW,16,-22,7)},tail(g,C,D,t){wag(g,-19,17,t,()=>{const d="M2 2C-12 6 -19 -3 -15 -14";SL(g,d,SI,9.6);SL(g,d,C,4.6);SL(g,"M-13.5 -2.5L-17.5 -1M-6 3.4L-7 -.4M-15 -13.5L-15 -14.5",SI,3.6)})},
  mark(g,C){belly(g,SW);muzzle(g,10,7);SL(g,"M3 -26L3 -17M-4.5 -25L-2.5 -19M10.5 -25L8.5 -19",SI,2.8);SL(g,"M-27 -4L-20 -2.5M-27 3L-21 3.5M-27 16L-19 14.5M27 -4L24 -3M27 16L20 14.5M-25 22L-18 20M25 22L19 20",SI,2.8)}},
 {n:"양",c:"#e9e4f5",m:"nose",C:()=>"#f7dcc4",D:b=>sMix(b,"#ffffff",.55),
  back(g,C,D){let d="";for(let i=0;i<13;i++){const a=i/13*6.283-1.57,b=(i+1)/13*6.283-1.57,P=q=>[Math.cos(q)*26.5,1+Math.sin(q)*27];const p=P(a),q=P(b);d+=(i?"":`M${p[0].toFixed(1)} ${p[1].toFixed(1)}`)+`A7.4 7.4 0 0 1 ${q[0].toFixed(1)} ${q[1].toFixed(1)}`}SP(g,d+"Z",D)},
  mark(g,C,D){SF(g,"M-30 10C-22 6 -18 14 -12 11C-6 15 0 12 4 14C10 11 14 15 19 11C24 13 27 8 31 10L31 32L-30 32Z",D)},
  front(g,C,D){for(const s of S2)SP(g,`M${s*18} -13C${s*25} -17 ${s*32} -13 ${s*33} -7C${s*28} -3 ${s*21} -4 ${s*18} -8Z`,C,2.6);SP(g,"M-17 -15C-23 -18 -20 -27 -13 -26C-12 -33 -2 -35 1 -30C6 -35 15 -32 14 -26C22 -27 24 -17 18 -14C14 -10 10 -13 8 -13C4 -9 -3 -9 -6 -13C-10 -10 -15 -11 -17 -15Z",D)},up:6},
 {n:"공룡",c:"#7ad8a0",m:"plain",back(g,C){const o="#ffb347";SP(g,"M-8 -23L-14 -36L1 -30L6 -39L13 -24Z",o);SP(g,"M-17 -17L-28 -21L-24 -9L-35 -5L-26 3L-33 11L-22 14Z",o)},tail(g,C,D,t){wag(g,-17,20,t,()=>SP(g,"M4 5C-7 8 -18 5 -25 -4C-16 -4 -9 -8 4 -8Z",C))},
  mark(g,C,D){belly(g,sMix(C,SW,.75));SL(g,"M-10 17.5C-4 19 7 19 12 17.5M-11 23C-4 24.5 7 24.5 13 23",sMix(C,SW,.35),2);for(const[x,y]of[[-17,-10],[-12,-16],[19,-12]])SF(g,SE(x,y,2.2),D)},face(g){SF(g,SE(1,-.4,.9),SI);SF(g,SE(5,-.4,.9),SI)},teeth:1,up:8},
 {n:"상어",c:"#8fa9c4",m:"plain",back(g,C){SP(g,"M-9 -22C-8 -34 -2 -42 7 -44C6 -36 8 -29 12 -22Z",C)},tail(g,C,D,t){wag(g,-20,15,t,()=>SP(g,"M4 5C-3 5 -8 4 -12 9C-17 12 -18 8 -15 2C-20 -3 -21 -11 -15 -9C-11 -7 -6 -5 4 -5Z",C))},
  mark(g,C,D){SF(g,"M-28 5C-14 1 -4 6 3 1C10 6 20 1 30 5L30 32L-28 32Z","#fffdf8");SL(g,"M-20 -3L-18.5 2M-16.6 -3.6L-15 1.4",D,1.9)},teeth:2,up:10},
 {n:"다람쥐",c:"#d9813f",m:"nose",back(g,C){for(const s of S2)SP(g,`M${s*8} -24C${s*10} -31 ${s*14} -36 ${s*18} -38C${s*21} -31 ${s*20} -22 ${s*17} -17Z`,C)},
  tail(g,C,D,t){wag(g,-16,20,t,()=>{SP(g,"M5 4C-10 8 -24 0 -22 -16C-21 -29 -31 -29 -29 -36C-25 -45 -7 -43 -6 -28C-5 -18 -3 -10 5 -8Z",D);SL(g,"M-9 0C-17 -4 -16 -14 -15 -22C-14 -29 -17 -33 -20 -34",sMix(D,SW,.5),4)})},
  mark(g,C,D){belly(g,sMix(C,SW,.85));muzzle(g,10,6.6);SL(g,"M-7 -26C-8 -21 -8 -18 -7 -15M13 -26C14 -21 14 -18 13 -15",sMix(C,SW,.75),3)},up:8},
 {n:"유니콘",c:"#c78bff",m:"nose",nn:1,C:()=>"#fffdf8",D:b=>b,back(g,C,D){for(const s of S2)sEar(g,s,`M${s*8} -23C${s*10} -31 ${s*15} -35 ${s*19} -35C${s*21} -28 ${s*20} -21 ${s*17} -17Z`,0,C)},
  tail(g,C,D,t){wag(g,-18,17,t,()=>{SP(g,"M4 5C-6 11 -20 9 -22 -2C-22 -9 -16 -10 -13 -5C-10 -3 -3 -4 4 -5Z",D);SL(g,"M-2 1C-9 4 -15 2 -17 -3",sMix(D,"#ffffff",.55),2.4)})},mark(g,C,D){muzzle(g,9.5,6.4,"#fde3e0")},
  front(g,C,D){SP(g,"M-1 -25L5.5 -47L10 -24Z","#ffdf7a");SL(g,"M2 -32L8.6 -30M4 -38.4L7.6 -37","#e0a83c",1.9);SP(g,"M-2 -29C-11 -34 -21 -27 -24 -16C-27 -8 -30 -5 -28 1C-23 0 -21 -4 -19 -8C-15 -10 -13 -14 -11 -17C-4 -16 1 -20 3 -25C2 -27 0 -28 -2 -29Z",D);SL(g,"M-5 -25C-13 -25 -19 -18 -22 -8",sMix(D,"#ffffff",.55),2.4)},up:16},
 // ---- 특별 ----
 {n:"좀비",c:"#6ea8ff",sp:1,m:"none",C:()=>"#a9cf8c",D:b=>b,mark(g,C,D){sZomMark(g,C,D)},eyes(g){sZomEyes(g)},face(g,k){sZomMouth(g,k)},front(g){sZomTop(g)},up:4},
 {n:"유령",c:"#e9e4f5",sp:1,m:"plain",C:b=>sMix(b,"#ffffff",.62),float:1,nofeet:1,tr:.88,body:"M0 -28C15.5 -28 24 -13 24 4C24 14 25 21 27 27C21 28 19 23 14 23C9 23 9 29 3 29C-3 29 -3 23 -8 23C-13 23 -14 29 -19 28C-24 27 -24 14 -24 4C-24 -13 -15.5 -28 0 -28Z"},
 {n:"로봇",c:"#4fd2ff",sp:1,m:"none",limb:"L",body:"M-13 -25C-5 -26.5 5 -26.5 13 -25C20 -24 23 -20 23.5 -12C24.5 -2 24.5 8 23.5 16C23 23 20 25 13 25.6C5 26.4 -5 26.4 -13 25.6C-20 25 -23 23 -23.5 16C-24.5 8 -24.5 -2 -23.5 -12C-23 -20 -20 -24 -13 -25Z",
  back(g,C,D){SL(g,"M0 -25L0 -36",SI,4);SP(g,SE(0,-38,4.6),"#ff8073");for(const s of S2)SP(g,`M${s*22} -9L${s*28} -8L${s*28} 3L${s*22} 4Z`,D)},
  mark(g,C,D){SF(g,"M-30 14L30 14L30 30L-30 30Z",sMix(C,"#ffffff",.45));for(const s of S2)SF(g,SE(s*17,19.5,1.7),D);SF(g,SHEART(0,19.5,3),"#ff8073")},
  face0(g){SP(g,"M-14 -15C-4 -16 10 -16 20 -15C22 -14 22.4 -11 22.4 -4C22.4 3 22 7 20 8.6C10 9.6 -4 9.6 -14 8.6C-16 7 -16.4 3 -16.4 -4C-16.4 -11 -16 -14 -14 -15Z","#34344a",2.4)},ink:"#8ff3e0",face(g,k){k?SF(g,"M-.5 2C1 2.6 5 2.6 6.5 2C6.5 7 -.5 7 -.5 2Z","#8ff3e0"):SL(g,"M-1 3C1 5 5 5 7 3","#8ff3e0",2.2)},noch:1,up:14},
 {n:"외계인",c:"#5ef0c0",sp:1,m:"plain",back(g,C){for(const s of S2){SL(g,`M${s*7} -24C${s*9} -31 ${s*12} -34 ${s*15} -37`,SI,3.2);SP(g,SE(s*16,-39,4.4),"#ffd35c")}},mark(g,C,D){belly(g,sMix(C,"#ffffff",.5));for(const[x,y,r]of[[-17,-12,2.6],[-12,-19,1.8],[18,14,2.4]])SF(g,SE(x,y,r),D)},
  eyes(g){for(const s of S2){SF(g,SE(3+s*9,-3.5,5,7.6,s*-.42),SI);SF(g,SE(3+s*9+1.2,-6.6,1.7,2.1),"#ffffff")}},my:3,up:16},
 {n:"호박",c:"#ff9a4d",sp:1,m:"none",back(g){SP(g,"M-3 -23C-3 -30 -6 -34 -3 -37C1 -38 5 -37 5 -34C4 -31 5 -27 5 -23Z","#7fae62")},
  mark(g,C,D){SL(g,"M0 -28C-16 -16 -16 16 0 28M3 -28C19 -16 19 16 3 28M1.5 -28L1.5 -15",sMix(C,D,.6),2.6)},eyes(g){for(const s of S2)SP(g,`M${3+s*9} -9L${3+s*9+5.4} .6L${3+s*9-5.4} .6Z`,"#ffe27a",2.2)},
  face(g){SP(g,"M-9 5C-4 7.4 10 7.4 15 5C14 13 9 16 6 16L5 12.4L1 12.4L0 16C-3 16 -8 13 -9 5Z","#ffe27a",2.2)},noch:1,front(g){SP(g,"M4 -28C9 -35 18 -34 20 -29C16 -24 9 -23 4 -28Z","#a4cf80",2.4)},up:8},
 {n:"미라",c:"#ffcf3d",sp:1,m:"none",C:b=>sMix(b,"#fff8ea",.8),tail(g,C,D,t){g.save();g.translate(-20,4);g.rotate(Math.sin(t*2.4)*.14);SP(g,"M3 -4C-6 -3 -10 2 -16 0C-18 4 -17 7 -15 8C-9 9 -5 4 3 4Z",C);g.restore()},
  mark(g,C,D){SF(g,"M-30 -10C-12 -6 14 -6 32 -11L32 2C14 6 -12 6 -30 2Z","#4a4152");SL(g,"M-28 -21C-10 -13 12 -17 28 -24M-20 -28C-8 -20 4 -21 14 -28M-28 9C-10 14 12 10 28 6M-28 17C-8 20 10 17 28 14M-26 24C-8 27 8 24 26 22M-28 13C-14 10 -4 14 4 19",sMix(C,D,.42),2);},ink:"#ffe27a",noch:1},
 {n:"눈사람",c:"#ff4a4a",sp:1,m:"none",C:()=>"#fffdfb",D:b=>b,limb:"T",mark(g){for(const y of[17.5,23])SF(g,SE(2,y,1.9),SI)},
  face(g){for(let i=0;i<5;i++)SF(g,SE(3-6.4+i*3.2,6.2+[0,1.6,2.2,1.6,0][i],1),SI);SP(g,"M1.4 -2C7 -2 14 .6 18 3C12 4.6 6 5 1.6 3.4C-.4 2 -.4 -1 1.4 -2Z","#ff9a4d",2.1)},fit0(g,C,D){SP(g,"M-14 13C-17 18 -18 23 -17 28L-9 29C-9 24 -8 19 -6 15Z",D,2.3);SP(g,"M-27 7C-14 13.5 14 13.5 27 7L27 13.5C14 20 -14 20 -27 13.5Z",D,2.3)}},
 {n:"도깨비",c:"#ff6b8b",sp:1,m:"none",mark(g,C,D){SF(g,"M-28 14C-12 17 12 17 28 14L28 32L-28 32Z","#ffd35c");SL(g,"M-28 14C-12 17 12 17 28 14",SI,2.4);SL(g,"M-19 19L-14 22M-6 20L-3 25M6 21L10 18.8M15 24L20 20",SI,2.8)},
  front(g){SP(g,"M-19 -14C-25 -17 -24 -25 -18 -25C-18 -32 -9 -34 -5 -30C-1 -35 8 -34 10 -29C17 -32 23 -26 20 -21C24 -18 22 -13 18 -12C14 -16 10 -13 7 -17C2 -13 -4 -13 -7 -17C-11 -12 -15 -12 -19 -14Z","#5a4660");for(const s of S2)SP(g,`M${1+s*5} -28C${1+s*6} -35 ${1+s*9} -39 ${1+s*12} -42C${1+s*15} -36 ${1+s*15} -30 ${1+s*13} -26Z`,"#ffdf7a")},
  face(g,k){SP(g,"M-3.4 3C0 4.6 6 4.6 9.4 3C9.4 10 -3.4 10 -3.4 3Z","#8a3a4a",2);for(const s of S2)SP(g,`M${3+s*2.6} 4.6L${3+s*5} 4L${3+s*4.2} 7.8Z`,"#fff",1.2)},up:14},
];
const N_ANI=23,ANIMALS=["없음",...ANI.slice(1,N_ANI+1).map(a=>a.n)],SPECIALS=["없음",...ANI.slice(N_ANI+1).map(a=>a.n)],Z_ANI=N_ANI+1;
// 괴물 집 탈출 술래: a shaggy one-eyed house monster; only the mode can put this on
const S_BOSS={n:"술래",m:"none",one:1,limb:"D",foot:"#4a3a74",C:()=>"#8a74c4",D:()=>"#5c4a90",noch:1,
  body:"M-9 -31L-5 -36L-2 -31L3 -37L6 -31L11 -34L13 -28C18 -26 22 -21 24 -15L31 -14L27 -7L33 -3L28 3L34 9L28 13L32 20L25 21C23 25 18 27 13 27L9 24L4 28L0 25L-5 28L-9 24L-14 27C-19 27 -23 25 -25 21L-32 20L-28 13L-34 9L-28 3L-33 -3L-27 -7L-31 -14L-24 -15C-22 -21 -17 -27 -9 -31Z",
  back(g){for(const s of S2){SP(g,`M${s*8} -26C${s*12} -30 ${s*14} -36 ${s*13} -44C${s*24} -41 ${s*28} -30 ${s*22} -18Z`,"#fff0cf");SL(g,`M${s*14} -34L${s*21.5} -36.5M${s*15} -28.5L${s*24} -30`,"#d8b98a",2)}},
  mark(g,C,D){for(const s of S2)SF(g,`M${s*36} -18L${s*20} -12L${s*27} -7L${s*18} -2L${s*27} 4L${s*19} 9L${s*36} 14Z`,D);SF(g,"M-15 30L-13 21L-8 24L-4 20L1 23L6 20L10 24L15 21L17 30Z",sMix(C,SW,.4))},
  eyes(g,st,blink){const out=st==="tumble"||st==="squash";SP(g,SE(3,-10,12.4,11.6),blink?"#5c4a90":"#ffe27a",2.8);if(blink){SL(g,"M-6 -8C-1 -4 7 -4 12 -8",SI,2.6);return}
    if(out){SL(g,"M-2 -15L8 -5M8 -15L-2 -5",SI,3.4);return}
    SF(g,SE(4.4,-8.6,6.6,7.4),"#ff7a4a");SF(g,SE(4.8,-8.6,2.7,6.2),SI);SF(g,SE(7.4,-12,1.9),"#fffdf8");SP(g,"M-11.5 -13C-8 -25 14 -25 17.5 -13C12 -17.6 5 -14.4 3 -13.6C1 -14.4 -6 -17.6 -11.5 -13Z","#5c4a90",2.6)},
  face(g,k){const h=k===2?21:18.6;SP(g,`M-15 5C-7 8.6 13 8.6 21 5C22 ${h-4} 14 ${h} 3 ${h}C-8 ${h} -16 ${h-4} -15 5Z`,"#3a1c3e",2.6);SF(g,`M-5 ${h-1.8}C-3 ${h-6} 9 ${h-6} 11 ${h-1.8}C7 ${h-.8} -1 ${h-.8} -5 ${h-1.8}Z`,"#ff8fa0");
    SF(g,"M-13 6.4L-6.6 7.7L-9.4 13.4ZM-5 8L1.6 8.3L-1.6 12.4ZM4.4 8.3L11 8L7.6 12.4ZM12.6 7.7L19 6.4L15.6 13.4Z","#fffdf8")},up:24};
function sOwl(g,a,C,D){const m=a===1?"M3 -11C-1 -19 -17 -18 -18 -5C-18 6 -8 10 3 7C14 10 24 6 24 -5C23 -18 7 -19 3 -11Z":"M3 -15C-3 -22 -20 -18 -20 -4C-20 9 -7 13 3 13C13 13 26 9 26 -4C26 -18 9 -22 3 -15Z";
  SF(g,"M-19 28C-19 12 -8 8 2 8C12 8 21 12 21 28Z",sMix(C,SW,a===1?.62:.85));SF(g,m,SW);if(a===2)SL(g,m,D,1.8);
  for(const[x,y]of[[-7,15],[2,16.5],[11,15],[-2.5,20.5],[6.5,20.5]])SL(g,`M${x-2.6} ${y-1.2}Q${x} ${y+2.2} ${x+2.6} ${y-1.2}`,a===1?C:sMix(C,SW,.3),2)}
// 좀비: sick green skin, ripped shirt in the wearer's colour, stitches, one eye popping
function sZomMark(g,C,D){for(const[x,y,a,b]of[[-17,-3,4.4,5.4],[17,-14,4,3],[19,4,3,3.6]])SF(g,SE(x,y,a,b),"#86b06c");
  SP(g,"M-30 10L-22 13.6L-17 9.8L-11 14.4L-4 11L3 15L9 11L15 14.6L21 10L30 13L30 21.5L24 26L19 21.4L13 27L6 22L0 27.4L-7 22.4L-13 27L-19 21.6L-25 26L-30 21Z",sMix(D,"#6f6a78",.25),2.3);SF(g,SE(7,18.4,3.6,2.4),"#a9cf8c")}
function sZomEyes(g){SP(g,SE(-6.4,-4,6.4),"#fffbe8",2.2);SF(g,SE(-5.4,-3.4,1.7),SI);SP(g,SE(12,-3,4),"#fffbe8",2.2);SF(g,SE(12.6,-3.8,1.3),SI);SL(g,"M-13.4 3.8C-10 6 -5 6 -2 4.4","#7da063",2)}
function sZomMouth(g,k){SP(g,"M-5 7.4C-1 5.8 7 5.8 11 7.6C11.4 14.6 -4.4 15.4 -5 7.4Z","#5a3440",2.1);SF(g,"M-2.6 7.4L.6 7L.4 10L-2 10.2ZM6 7L8.8 7.4L8.2 10Z","#fffbe8");if(!k)SP(g,"M1.6 11.6C3.6 10.6 6.6 11 7 13C7 17 6.4 19.6 4.2 19.6C2 19.6 1.6 15 1.6 11.6Z","#ef8f8a",1.8)}
function sZomTop(g){SL(g,"M7 -21.5L17.5 -14.5M10.4 -23L8 -18.4M14 -20.6L11.6 -16.2M17.4 -18L15 -13.8",SI,2);SL(g,"M-4 -26C-6 -31 -10 -32 -12 -30M-1 -26.6C-1 -32 1 -35 4 -34M3 -26.4C5 -30 8 -31 10 -30",SI,2.7)}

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
function sMouth(g,k,x,a,ink){const R="#ef7f72",m=a?a.m:"plain"; // k: 0 smile 1 open 2 oh
  if(m==="none")return;
  if(m==="beak"){SP(g,k?`M${x-4} 1C${x-2} -1.5 ${x+2} -1.5 ${x+4} 1C${x+3} 4 ${x+1.5} 8 ${x} 9.5C${x-1.5} 8 ${x-3} 4 ${x-4} 1Z`:`M${x-3.8} 1C${x-2} -1.4 ${x+2} -1.4 ${x+3.8} 1C${x+2.6} 3.6 ${x+1} 5.6 ${x} 6.2C${x-1} 5.6 ${x-2.6} 3.6 ${x-3.8} 1Z`,a.bk,2);if(k)SF(g,SE(x,5,1.5,2),R);return}
  if(m==="snout"){SP(g,SE(x,2.4,6.6,4.8),"#ffc4dc",2.1);for(const s of S2)SF(g,SE(x+s*2.3,2.4,1.1,1.6),"#b0587a");if(k)SP(g,`M${x-3} 8.4C${x-1} 9 ${x+1} 9 ${x+3} 8.4C${x+3} 13 ${x-3} 13 ${x-3} 8.4Z`,R,1.8);else SL(g,`M${x-2.8} 9.4C${x-1.4} 11 ${x+1.4} 11 ${x+2.8} 9.4`,ink,1.9);return}
  const nose=m==="nose",y=nose?4.5:2+(a&&a.my||0)+(a&&a.wide?1:0);if(nose&&!a.nn)SF(g,SE(x,a.ny||.6,2.9,2),SI);if(nose&&a.nn)for(const s of S2)SF(g,SE(x+s*2.4,1.6,1),"#c98a90");
  if(a&&a.wide){k?SP(g,`M${x-7} ${y}C${x-3} ${y+1.4} ${x+3} ${y+1.4} ${x+7} ${y}C${x+6.6} ${y+8} ${x-6.6} ${y+8} ${x-7} ${y}Z`,R,2):SL(g,`M${x-8} ${y-1}C${x-4} ${y+3.4} ${x+4} ${y+3.4} ${x+8} ${y-1}`,ink,2.2);return}
  if(a&&a.teeth===2){SP(g,`M${x-7} ${y+.4}C${x-3} ${y+2} ${x+3} ${y+2} ${x+7} ${y+.4}C${x+6} ${y+(k?9:7)} ${x-6} ${y+(k?9:7)} ${x-7} ${y+.4}Z`,R,2);SF(g,`M${x-5} ${y+1.8}L${x-2.4} ${y+2.2}L${x-3.6} ${y+4.4}ZM${x-1.4} ${y+2.2}L${x+1.4} ${y+2.2}L${x} ${y+4.6}ZM${x+2.4} ${y+2.2}L${x+5} ${y+1.8}L${x+3.6} ${y+4.4}Z`,"#fff");return}
  if(k===1)SP(g,`M${x-3.6} ${y}C${x-1} ${y+1} ${x+1} ${y+1} ${x+3.6} ${y}C${x+3.6} ${y+6.4} ${x-3.6} ${y+6.4} ${x-3.6} ${y}Z`,R,2);
  else if(k===2)SP(g,SE(x,y+2.4,2.3,2.9),R,2);
  else if(nose&&!a.nn){SL(g,`M${x-4} ${y-.4}C${x-3.4} ${y+2} ${x-.6} ${y+2} ${x} ${y-.6}C${x+.6} ${y+2} ${x+3.4} ${y+2} ${x+4} ${y-.4}`,ink,1.9);if(a.tongue)SP(g,`M${x-1.6} ${y+1.4}L${x+1.8} ${y+1.4}C${x+2.4} ${y+6} ${x-2.2} ${y+6} ${x-1.6} ${y+1.4}Z`,R,1.6)}
  else SL(g,`M${x-3.4} ${y}C${x-1.8} ${y+2.8} ${x+1.8} ${y+2.8} ${x+3.4} ${y}`,ink,2.2);
  if(a&&a.teeth===1&&k!==2)SF(g,`M${x+1} ${y+1.6}L${x+3} ${y+1}L${x+2.4} ${y+4}Z`,"#fff")}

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
const S_EARS=new Set([6,14,15]);const S_UNDER=new Set([3,6,14,15]); // ears & horns grow from behind the head
const _dc0=drawChar;
// The still parts (ears, body, markings, clothes, face, hat) are painted once per look + expression and reused as a picture;
// only feet, arms, tails, wings, the sprout and the halo are drawn live. LRU, so old looks fall out.
const _spr=new Map(),S_BOX=[-44,-70,88,106];
function sSprite(g,key,paint){const m=g.getTransform(),q=clamp(Math.ceil(Math.hypot(m.a,m.b)*2)/2,1,4);key+="|"+q;let k=_spr.get(key);
  if(k){_spr.delete(key);_spr.set(key,k)}
  else{k=document.createElement("canvas");k.width=S_BOX[2]*q;k.height=S_BOX[3]*q;const h=k.getContext("2d");h.scale(q,q);h.translate(-S_BOX[0],-S_BOX[1]);paint(h);_spr.set(key,k);if(_spr.size>110)_spr.delete(_spr.keys().next().value)}
  g.drawImage(k,S_BOX[0],S_BOX[1],S_BOX[2],S_BOX[3])}
function drawCharSoft(g,c,t){
  if(!c.color)c.color="#e9e4f5";
  if((c.team===undefined||c.team===null)&&G.m==="sqtug"&&c.peer&&typeof twTeam==="function"){const k=twTeam(c.peer);if(k>=0)c.team=k}
  const team=c.team!==undefined&&c.team!==null,own=c.color;if(team&&G.ph==="play"&&!c.ghost)c=Object.assign({},c,{color:TEAM[c.team]});
  const LK=lookDec(c.hat);let ai=c.boss?-1:ANI[LK.ani]?LK.ani:0;
  if(ai===Z_ANI&&G.m==="zombie"&&!c.zom)ai=0; // a zombie costume would lie about who's infected
  const A=ai<0?S_BOSS:ai?ANI[ai]:null,zom=!!c.zom&&ai!==Z_ANI;
  const lum=sLum(c.color),base=sSoft(c.color),dark=lum<.3,C=zom?"#a9cf8c":A&&A.C?A.C(base):base,D=zom?"#7da063":A&&A.D?A.D(base,lum):dark?sMix(base,"#ffffff",.2):sMix(base,"#4a3440",.34);
  const cx=c.x+PW/2,by=c.y+PH,f=(c.f||1)<0?-1:1,seed=nameSeed(c.name),ok=c.s==="ok";
  g.save();const ga=(c.ghost?.35:c.im&&c.s!=="squash"&&Math.floor(t*10)%2?.4:1)*(A&&A.tr||1);g.globalAlpha=ga;
  g.translate(cx,by+(c.ghost?Math.sin(t*3+cx)*4-6:0));
  const air=ok&&c.og===0,vy=c.vy||0,run=c.moving&&ok&&!air,ph=t*15+seed*6,step=Math.sin(ph),sp=c.sp>=0&&c.sp<260?c.sp:-1,held=c.s==="held",flat=c.s==="squash";
  let sx=1,sy=1,rot=0,lift=0,sk=0;
  if(flat){sx=1.45;sy=.42}else if(c.s==="tumble")rot=t*14*f;else if(held)rot=Math.sin(t*20)*.22;
  else if(air){if(vy<-150){sx=.92;sy=1.1}else if(vy>250){sx=.96;sy=1.05}}
  else if(run){const b=Math.abs(step);lift=b*4.5;sy=.95+b*.08;sx=1.04-b*.06;sk=.16+step*.05}
  else{sy=1+Math.sin(t*2.6+seed*9)*.024;sx=2-sy}
  if(A&&A.float&&!flat){lift=5+Math.sin(t*2.8+seed*9)*2.4;sy=1;sx=1}
  if(c.zom&&ok)rot+=Math.sin(t*2.2+seed*5)*.09;
  let pk=0;if(sp>=0){pk=sp<30?.85+.15*sp/30:sp<130?1:1-(sp-130)/130;sk+=.22*pk;sx*=1+.08*Math.max(0,pk);sy*=1-.05*Math.max(0,pk)}
  const hk=c.peer||(c.isMe?myPeer:null),fl=hk&&HITT.has(hk)?1-(performance.now()-HITT.get(hk))/260:0;if(fl>0){sx*=1+.26*fl;sy*=1-.22*fl;rot+=Math.sin(performance.now()*.09)*.22*fl}
  if(!c.ghost&&!c.noSh){g.fillStyle="rgba(20,20,40,.2)";g.beginPath();g.ellipse(0,0,PW*.56*sx*(air?.8:1-lift*.03),5.4,0,0,7);g.fill()}
  const limb=A&&!zom?A.limb==="D"?D:A.limb==="L"?sMix(C,"#ffffff",.45):C:C;
  if(!flat&&!(A&&A.nofeet)){const sw=run?step*7:0;for(const k of S2){const x=k*8.5+(run?(k<0?sw:-sw):0),y=-2.4+(air?-4:0)-(run&&((k<0)===(step>0))?Math.abs(step)*4:0)+(held?Math.sin(t*30)*4*k:0);g.save();g.translate(x+f*1.5,y);SP(g,SE(0,0,5.6,3.4),A&&A.foot&&!zom?A.foot:limb,2.7);g.restore()}}
  g.translate(0,-26*sy-lift-(flat?0:2.5));g.rotate(rot);g.scale(sx*f,sy);if(sk)g.transform(1,0,-sk*.9,1,sk*8,0);
  const bd=(!zom&&A&&A.body)||S_BODY0;
  if(ai>=0)sBack(g,LK.back,C,D,t);if(A&&A.tail)A.tail(g,C,D,t);
  const happy=air&&vy<120||c.crown&&!run,blink=ok&&((t*.31+seed*3)%1)<.035,mk=held||sp>=0&&sp<170||c.s==="tumble"?2:run||happy?1:0,xx=flat||c.s==="tumble"?1:0,hat=c.crown||ai<0||A&&S_EARS.has(LK.hat)?0:LK.hat; // an animal keeps its own ears
  const st={g:0,C,D,A,ai,zom,LK,hat,eye:c.eye|0,st:c.s,happy,blink,mk,dark,band:c.band||(team?TEAM[c.team]:null),bd,own:sSoft(own),held};
  sSprite(g,`${ai}|${hat}|${LK.face}|${LK.fit}|${LK.back===4}|${c.eye|0}|${c.color}|${zom?own:""}|${st.band||""}|${xx}${happy?1:0}${blink?1:0}${mk}`,h=>sPaint(h,st));
  if(fl>0){g.fillStyle=`rgba(255,255,255,${.85*fl})`;g.fill(rp(bd))}
  if(hat===7||hat===20)sHat(g,hat,C,t);
  if(!flat){const tw=A&&A.limb==="T"&&!zom,arm=(s,a,len)=>{g.save();g.translate(s*18.5,8);g.scale(s,1);g.rotate(a);if(tw&&!len)SL(g,"M0 0L13 -2M8.5 -1.4L12 -6M8.5 -1.4L12.6 2.6","#6b4a3a",3);else SP(g,len?S_REACH(len):S_ARM,limb,2.8);g.restore()};
    const idle=Math.sin(t*2.6+seed*9)*.06;let l=.42+idle,r=.42-idle;
    if(run){l=step*.55;r=-step*.55}if(air){l=-.85+Math.sin(t*18)*.12;r=-.75-Math.sin(t*18)*.12}if(held){l=-.7+Math.sin(t*25)*.6;r=-.7-Math.sin(t*25)*.6}if(c.zom&&ok){r=-.2+Math.sin(t*3+seed*7)*.08;l=.2}
    arm(-1,l);if(pk>0){ // out on the very frame it lands, as far as it really reaches (sh2 = [angle, tip distance])
      const[a,R]=c.sh2||[f>0?0:Math.PI,50],ux=Math.cos(a)*f/sx,uy=Math.sin(a)/sy,X0=ux*19+(1-Math.min(1,Math.abs(ux)))*13,Y0=10+uy*3,X1=ux*(R-6)*pk+(1-Math.min(1,Math.abs(ux)))*8,Y1=7+uy*(R-6)*pk,L=Math.hypot(X1-X0,Y1-Y0);
      if(L<9||pk<.45)arm(1,r-.2);else{const n=Math.max(4,Math.round(L/4)*4);if(ux<.35)arm(1,r);g.save();g.translate(X0,Y0);g.rotate(Math.atan2(Y1-Y0,X1-X0));
        SP(g,`M-3 -3.4L${n-3} -3.6L${n-3} 3.6L-3 3.2`,limb,2.7);SP(g,SE(n,0,6.4,6),limb,2.8);if(pk>.8)SL(g,`M${n+9} -7L${n+13} -10M${n+10} 0L${n+15} 0M${n+9} 7L${n+13} 10`,"#fff",2.4);g.restore()}}else arm(1,r,c.zom&&ok?1:0)}
  g.restore();
  if(c.crown){g.save();g.globalAlpha=ga;g.translate(cx,c.y+24+(flat?PH*.55:0));sHat(g,8,C,t);g.restore()}
  g.globalAlpha=1;
  if(flat)for(let i=0;i<3;i++){const a=t*5+i*2.1;g.save();g.translate(cx+Math.cos(a)*24,c.y+PH-38+Math.sin(a)*6);SP(g,SSTAR(0,0,6,.52),"#ffd35c",2.2);g.restore()}
  if(c.noLabel)return;
  sLabel(g,c,t,cx,LK,A,team)}
function sPaint(g,o){const{C,D,A,zom,LK,hat,bd,st}=o,X=3,ink=!zom&&A&&A.ink||SI,z=zom||o.ai===Z_ANI,H=h=>{const u=h===9||h===17?-3.5:0;g.save();g.translate(0,u);sHat(g,h,C,0);g.restore()};
  if(A&&A.back)A.back(g,C,D);if(S_UNDER.has(hat))H(hat);
  const bp=rp(bd);g.fillStyle=C;g.fill(bp);g.save();g.clip(bp);
  if(A&&!zom&&A.mark)A.mark(g,C,D);if(zom)sZomMark(g,C,o.own);
  if(LK.fit&&o.ai>=0)sFit(g,LK.fit,C,D);else if(A&&A.fit0&&!zom)A.fit0(g,C,D);
  if(o.dark&&!A&&!zom)SF(g,"M3 -10C-3 -16 -18 -14 -18 -2C-18 8 -7 10 3 10C13 10 24 8 24 -2C24 -14 9 -16 3 -10Z",SW);
  if(o.band){SL(g,"M-28 9C-12 14.5 12 14.5 28 9",SI,8.4);SL(g,"M-28 9C-12 14.5 12 14.5 28 9",o.band,4.6)}
  g.restore();g.strokeStyle=SI;g.lineWidth=3.1;g.lineJoin="round";g.stroke(bp);
  if(LK.back===4&&o.ai>=0)SL(g,"M-15 -14C-10 -8 -11 0 -19 9","#c98d55",3);
  if(A&&A.face0&&!zom)A.face0(g);
  if((st==="ok"||o.held)&&!z&&!(A&&A.noch)&&LK.face!==5)for(const k of S2)SF(g,SE(X+k*14.5,3,4,2.5),"#f9b5ab");
  const eyes=()=>{const ey=!zom&&A&&A.ey||0;g.save();g.translate(ey?0:0,ey);
    if(LK.face===2&&!z){}else if(z&&!(st==="squash"||st==="tumble"))sZomEyes(g);
    else if(A&&A.eyes&&!zom&&(A.one||o.eye===0&&!o.blink&&!(st==="squash"||st==="tumble")))A.eyes(g,st,o.blink);
    else sEyes(g,o.eye,X,st,o.happy,o.blink,A,A&&A.eyeW&&!zom?"#fffdf8":ink);
    if(ey&&[1,2,7,10].includes(LK.face)&&o.ai>=0)sFace(g,LK.face,X);g.restore();return ey};
  const late=!zom&&A&&A.ey;if(!late)eyes();
  if(z)sZomMouth(g,o.mk);else if(LK.face!==6||o.ai<0){if(A&&A.face)A.face(g,o.mk);sMouth(g,o.mk,X,A,ink)}
  if(A&&A.wh&&!zom)for(const k of S2)SL(g,`M${X+k*18} 3L${X+k*25} 1.6M${X+k*18} 6L${X+k*25} 7`,SI,1.6);
  if(LK.face&&o.ai>=0&&!(late&&[1,2,7,10].includes(LK.face)))sFace(g,LK.face,X);
  if(zom)sZomTop(g);
  if(A&&A.front&&!late)A.front(g,C,D);if(hat&&!S_UNDER.has(hat)&&hat!==7&&hat!==20)H(hat);
  if(late){A.front(g,C,D);eyes()}}
function sLabel(g,c,t,cx,LK,A,team){
  g.textAlign="center";const label=(c.host?"👑 ":"")+c.name+(c.isMe?" (나)":"");
  const ny=c.y-(c.s==="squash"?-PH*.4:14)-(c.crown?18:Math.max(LK.hat?(HAT_TALL.has(LK.hat)?26:14):0,A&&A.up||0))-(c.lo||0);
  g.globalAlpha=c.ghost?.5:1;outlined(g,label,cx,ny,team&&G.ph==="play"?(c.team?"#9cc8ff":"#ffa0ac"):c.isMe?"#ffcf3d":"#f4eefc",17,FONT_B,4);g.globalAlpha=1;
  if(c.s==="held")outlined(g,"연타해서 탈출!",cx,ny-20,"#ff5a7a",15,FONT_B,4);if(c.bomb)drawBomb(g,cx,ny-34,t,G.bomb.fz);
  if(c.emo&&Date.now()-c.emoT<Math.max(2600,c.emo.length*220)){g.font=`20px ${FONT_B}`;const w=g.measureText(c.emo).width+22,bx=cx-w/2,byy=ny-56-(c.bomb?30:0);
    g.fillStyle=SI;roundRect(g,bx-2.5,byy-2.5,w+5,37,14);g.fill();g.fillStyle="#fff";roundRect(g,bx,byy,w,32,12);g.fill();g.beginPath();g.moveTo(cx-6,byy+31);g.lineTo(cx,byy+42);g.lineTo(cx+6,byy+31);g.fill();g.fillStyle=SI;g.textAlign="center";g.fillText(c.emo,cx,byy+23)}}
drawChar=drawCharSoft;
