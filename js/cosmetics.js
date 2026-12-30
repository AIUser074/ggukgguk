"use strict";
// ---------- 꾸미기: hats, face things, outfits, back items, more eyes and colours ----------
// One number carries the whole look so it rides in the existing "hat" field everywhere:
// hat + 100*face + 10000*outfit + 1000000*back + 1e8*animal (past 32 bits: never |0 a look)
HATS.length=0;HATS.push("없음","리본","파티모자","악마뿔","캡모자","꽃핀","고양이귀","새싹","왕관","비니","밀짚모자","마법사모자","실크햇","헤드폰","토끼귀","곰귀","요리사모자","안전모","개구리모자","바이킹","천사링");
EYES.length=0;EYES.push("동글","졸림","반짝","화남","하트","웃음","점눈","별눈","속눈썹");
const FACES=["없음","동그란안경","선글라스","콧수염","반창고","하트볼","마스크","모노클","별스티커","고양이수염","해적안대","주근깨"];
const OUTFITS=["없음","넥타이","나비넥타이","목도리","흰 배","점박이","줄무늬","멜빵","목걸이","하트"];
const BACKS=["없음","망토","천사날개","악마날개","배낭","꼬리","풍선"];
COLORS.push("#ff4a4a","#8a5a3a","#2a2a3a","#ffffff","#7ad8a0","#ffb38a","#b8783a","#e0a55a","#8f8a8a","#94552f","#c98d55","#a7b0c0","#ffb03d","#8fa9c4","#d9813f");
const lookDec=v=>{v=Math.max(0,Math.min(99e8,Math.floor(+v||0)));return{hat:v%100,face:(v/100|0)%100,fit:(v/1e4|0)%100,back:(v/1e6|0)%100,ani:Math.floor(v/1e8)%100}};
const lookEnc=l=>(l.hat|0)+100*(l.face|0)+1e4*(l.fit|0)+1e6*(l.back|0)+1e8*(l.ani|0);
(function(){const l=loadJSON("kk-look",null);if(l)me.hat=lookEnc({hat:clamp(l.hat|0,0,HATS.length-1),face:clamp(l.face|0,0,FACES.length-1),fit:clamp(l.fit|0,0,OUTFITS.length-1),back:clamp(l.back|0,0,BACKS.length-1),ani:clamp(l.ani|0,0,31)});
  const e=parseInt(store("kk-eye"));if(e>=0&&e<EYES.length)me.eye=e})();
function saveLook(){store("kk-look",JSON.stringify(lookDec(me.hat)));store("kk-eye",me.eye);pushPresence(true)}

// drawing helpers: every piece gets the same ink outline and a soft top light, like the body
const CP=(g,path,fill,lw)=>{g.lineJoin="round";g.lineCap="round";g.beginPath();path();g.strokeStyle=INK;g.lineWidth=lw||5;g.stroke();g.fillStyle=fill==="__body__"?shade(_lookCol,.95):fill;g.fill()};
const CF=(g,path,fill)=>{g.beginPath();path();g.fillStyle=fill;g.fill()};
const CS=(g,path,col,lw)=>{g.beginPath();path();g.strokeStyle=col;g.lineWidth=lw||2;g.lineCap="round";g.stroke()};
const grad=(g,y0,y1,a,b)=>{const q=g.createLinearGradient(0,y0,0,y1);q.addColorStop(0,a);q.addColorStop(1,b);return q};
const TOP=-PH/2;

drawHat=function(g,v,f){const h=lookDec(v).hat,T=TOP;if(!h)return;g.save();
  if(h===1){ // ribbon bow on the back side of the head
    const x=-f*8,y=T+3;for(const s of [-1,1])CP(g,()=>{g.moveTo(x,y);g.bezierCurveTo(x+s*6,y-12,x+s*20,y-12,x+s*18,y+1);g.bezierCurveTo(x+s*16,y+9,x+s*6,y+6,x,y)},grad(g,y-12,y+8,"#ff8aa8","#e0365e"));
    for(const s of [-1,1])CS(g,()=>{g.moveTo(x+s*5,y-1);g.quadraticCurveTo(x+s*11,y-6,x+s*14,y-2)},"rgba(140,20,50,.55)",2);
    for(const s of [-1,1])CP(g,()=>{g.moveTo(x-3,y+3);g.lineTo(x+s*7,y+14);g.lineTo(x+s*3,y+15);g.lineTo(x+3*s*-1,y+4)},"#e0365e",4);
    CP(g,()=>g.ellipse(x,y+1,4.5,5,0,0,7),"#ff6a8e",4)}
  else if(h===2){ // striped party cone with a pompom
    const ax=f*4,ay=T-30;g.save();g.beginPath();g.moveTo(-12,T+4);g.lineTo(ax,ay);g.lineTo(12,T+4);g.closePath();g.strokeStyle=INK;g.lineWidth=5;g.lineJoin="round";g.stroke();g.clip();
    g.fillStyle="#6ea8ff";g.fillRect(-20,ay-4,40,40);g.fillStyle="#ffffff";for(let k=-3;k<4;k++){g.beginPath();g.moveTo(-20,T+k*9);g.lineTo(20,T+k*9-14);g.lineTo(20,T+k*9-9);g.lineTo(-20,T+k*9+5);g.fill()}
    g.fillStyle="rgba(0,0,0,.12)";g.fillRect(f>0?-20:2,ay-4,18,40);g.restore();
    CP(g,()=>g.arc(ax,ay,5.5,0,7),"#ffcf3d",4);CF(g,()=>g.arc(ax-1.5,ay-1.5,2,0,7),"rgba(255,255,255,.8)")}
  else if(h===3){ // little devil horns
    for(const s of [-1,1])CP(g,()=>{g.moveTo(s*9,T+6);g.quadraticCurveTo(s*13,T-6,s*20,T-14);g.quadraticCurveTo(s*21,T-2,s*17,T+7)},grad(g,T-14,T+6,"#ff6a5a","#b0202a"));
    for(const s of [-1,1])CS(g,()=>{g.moveTo(s*13,T+2);g.quadraticCurveTo(s*15,T-4,s*18,T-9)},"rgba(255,255,255,.45)",2)}
  else if(h===4){ // baseball cap, brim sticking out over the forehead on the side I face
    CP(g,()=>{g.moveTo(f*4,T+7);g.quadraticCurveTo(f*30,T+3,f*33,T+10);g.quadraticCurveTo(f*20,T+14,f*4,T+12);g.closePath()},"#a81e30",4);
    CP(g,()=>{g.moveTo(-23,T+10);g.bezierCurveTo(-23,T-14,23,T-14,23,T+10);g.closePath()},grad(g,T-12,T+10,"#ff6a6a","#c8283a"));
    CS(g,()=>{g.moveTo(-22,T+9);g.lineTo(22,T+9)},"rgba(0,0,0,.18)",3);
    g.fillStyle="#fff";g.beginPath();for(let k=0;k<10;k++){const a=k*Math.PI/5-1.57,r=k%2?2.2:5;g.lineTo(f*8+Math.cos(a)*r,T-1+Math.sin(a)*r)}g.fill();
    CS(g,()=>{g.moveTo(0,T-11);g.lineTo(-f*5,T+9)},"rgba(0,0,0,.18)",2);CP(g,()=>g.arc(0,T-10,2.5,0,7),"#a81e30",3);
    CS(g,()=>g.arc(-f*8,T+2,12,Math.PI*1.15,Math.PI*1.5),"rgba(255,255,255,.45)",3)}
  else if(h===5){ // flower hair clip
    const x=-f*12,y=T+4;for(let i=0;i<5;i++){const a=i*1.2566-1.57;CP(g,()=>g.ellipse(x+Math.cos(a)*6,y+Math.sin(a)*6,5,6.5,a+1.57,0,7),i%2?"#ff9ad0":"#ffb3dc",3.5)}
    CP(g,()=>g.arc(x,y,3.6,0,7),"#ffcf3d",3);CP(g,()=>g.ellipse(x+f*9,y+7,6,3,-.6*f,0,7),"#5ac060",3)}
  else if(h===6){ // cat ears, same fur as the body
    for(const s of [-1,1]){CP(g,()=>{g.moveTo(s*5,T+5);g.quadraticCurveTo(s*10,T-16,s*19,T-15);g.quadraticCurveTo(s*22,T-3,s*21,T+8)},"__body__");
      CF(g,()=>{g.moveTo(s*9,T+3);g.quadraticCurveTo(s*12,T-9,s*17,T-9);g.quadraticCurveTo(s*18,T-1,s*18,T+5)},"#ffb3c8")}}
  else if(h===7){ // sprout
    CS(g,()=>{g.moveTo(0,T+2);g.quadraticCurveTo(f*2,T-8,0,T-15)},INK,6);CS(g,()=>{g.moveTo(0,T+2);g.quadraticCurveTo(f*2,T-8,0,T-15)},"#5ac060",3);
    for(const s of [-1,1])CP(g,()=>{g.moveTo(0,T-14);g.bezierCurveTo(s*6,T-26,s*18,T-22,s*16,T-14);g.bezierCurveTo(s*12,T-8,s*4,T-10,0,T-14)},grad(g,T-24,T-10,"#9ae878","#4aa850"),4)}
  else if(h===8){ // small crown, tilted
    g.translate(f*3,T-2);g.rotate(f*.12);CP(g,()=>{g.moveTo(-13,4);g.lineTo(-15,-11);g.lineTo(-7,-4);g.lineTo(0,-15);g.lineTo(7,-4);g.lineTo(15,-11);g.lineTo(13,4);g.closePath()},grad(g,-15,4,"#ffe68a","#e8a820"));
    CF(g,()=>g.rect(-13,0,26,4),"rgba(160,90,0,.35)");for(const [x,c] of [[-7,"#ff5a7a"],[0,"#5ab0ff"],[7,"#5ef0c0"]])CP(g,()=>g.arc(x,-1,2.2,0,7),c,2)}
  else if(h===9){ // knit beanie with a pompom
    CP(g,()=>{g.moveTo(-24,T+13);g.bezierCurveTo(-24,T-16,24,T-16,24,T+13);g.closePath()},grad(g,T-14,T+12,"#5ad8c0","#2a9a88"));
    for(let x=-18;x<=18;x+=6)CS(g,()=>{g.moveTo(x,T-6+Math.abs(x)*.25);g.lineTo(x,T+5)},"rgba(0,60,50,.3)",2);
    CP(g,()=>g.roundRect?g.roundRect(-25,T+6,50,9,4):g.rect(-25,T+6,50,9),"#e8f8f4",4);for(let x=-21;x<=21;x+=5)CS(g,()=>{g.moveTo(x,T+8);g.lineTo(x,T+13)},"rgba(0,80,70,.25)",1.5);
    CP(g,()=>g.arc(f*2,T-15,6.5,0,7),"#f4fffc",4);CS(g,()=>g.arc(f*2-2,T-17,3,Math.PI,Math.PI*1.6),"rgba(0,0,0,.12)",2)}
  else if(h===10){ // straw hat
    CP(g,()=>g.ellipse(0,T+5,34,9,0,0,7),grad(g,T-2,T+14,"#f4d68a","#c8a050"));
    CP(g,()=>{g.moveTo(-17,T+5);g.bezierCurveTo(-17,T-16,17,T-16,17,T+5);g.closePath()},grad(g,T-12,T+5,"#f8e0a0","#d8b060"));
    CF(g,()=>g.rect(-17,T-1,34,5),"#e04a4a");CS(g,()=>g.ellipse(0,T+5,28,6,0,.2,Math.PI-.2),"rgba(140,90,30,.35)",1.5)}
  else if(h===11){ // wizard hat
    CP(g,()=>g.ellipse(0,T+5,30,8,0,0,7),"#4a2a8a");
    CP(g,()=>{g.moveTo(-16,T+5);g.quadraticCurveTo(-8,T-18,f*4,T-34);g.quadraticCurveTo(f*20,T-36,f*24,T-28);g.quadraticCurveTo(f*12,T-26,f*8,T-18);g.quadraticCurveTo(10,T-6,16,T+5);g.closePath()},grad(g,T-34,T+5,"#8a5ae0","#4a2a8a"));
    for(const [x,y,r] of [[-6,T-6,3],[f*2,T-18,2.4],[6,T-2,1.8]]){g.fillStyle="#ffcf3d";g.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-1.57,rr=i%2?r*.45:r;g.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr)}g.fill()}}
  else if(h===12){ // top hat
    CP(g,()=>g.ellipse(0,T+4,26,6.5,0,0,7),"#22202a");CP(g,()=>{g.rect(-15,T-26,30,30)},grad(g,T-26,T+4,"#3a3844","#1a1820"));
    CF(g,()=>g.rect(-15,T-6,30,6),"#d02a3a");CS(g,()=>{g.moveTo(-f*10,T-22);g.lineTo(-f*10,T-10)},"rgba(255,255,255,.22)",3)}
  else if(h===13){ // headphones
    CS(g,()=>g.arc(0,T+12,25,Math.PI*1.08,Math.PI*1.92),INK,9);CS(g,()=>g.arc(0,T+12,25,Math.PI*1.08,Math.PI*1.92),"#e8e4f0",5);
    for(const s of [-1,1]){CP(g,()=>g.ellipse(s*24,T+16,6,10,0,0,7),"#ff5a7a",4);CF(g,()=>g.ellipse(s*25,T+13,2,4,0,0,7),"rgba(255,255,255,.5)")}}
  else if(h===14){ // bunny ears, one flopped
    CP(g,()=>{g.moveTo(-12,T+6);g.bezierCurveTo(-18,T-26,-6,T-34,-4,T+4)},"#fbf6ff");CF(g,()=>{g.moveTo(-10,T+2);g.bezierCurveTo(-14,T-20,-8,T-26,-7,T+2)},"#ffb3c8");
    CP(g,()=>{g.moveTo(6,T+4);g.bezierCurveTo(8,T-16,26,T-22,30,T-12);g.bezierCurveTo(28,T-6,16,T-6,13,T+6)},"#fbf6ff");CF(g,()=>{g.moveTo(10,T+1);g.bezierCurveTo(12,T-12,22,T-15,26,T-11);g.bezierCurveTo(22,T-8,16,T-6,14,T+2)},"#ffb3c8")}
  else if(h===15){ // bear ears
    for(const s of [-1,1]){CP(g,()=>g.arc(s*16,T+1,9,0,7),"__body__");CF(g,()=>g.arc(s*16,T+2,4.5,0,7),"rgba(80,40,20,.35)")}}
  else if(h===16){ // chef hat
    CP(g,()=>{g.moveTo(-14,T+6);g.lineTo(-14,T-6);g.arc(-10,T-14,9,Math.PI*.8,Math.PI*1.7);g.arc(0,T-20,10,Math.PI*1.15,Math.PI*1.85);g.arc(10,T-14,9,Math.PI*1.3,Math.PI*.2);g.lineTo(14,T+6);g.closePath()},"#ffffff");
    CF(g,()=>g.rect(-14,T-2,28,8),"#ece8f4");CS(g,()=>{g.moveTo(-4,T-4);g.lineTo(-4,T-14);g.moveTo(5,T-4);g.lineTo(5,T-14)},"rgba(0,0,0,.08)",2)}
  else if(h===17){ // hard hat
    CP(g,()=>{g.moveTo(-22,T+8);g.bezierCurveTo(-22,T-16,22,T-16,22,T+8);g.closePath()},grad(g,T-14,T+8,"#ffe060","#f0a810"));
    CP(g,()=>g.ellipse(f*4,T+8,28,4.5,0,0,7),"#e8a010",4);CS(g,()=>{g.moveTo(0,T-12);g.lineTo(0,T+6)},"rgba(160,100,0,.4)",4);CS(g,()=>g.arc(-f*6,T+2,11,Math.PI*1.2,Math.PI*1.5),"rgba(255,255,255,.55)",3)}
  else if(h===18){ // frog hat
    CP(g,()=>{g.moveTo(-23,T+10);g.bezierCurveTo(-23,T-12,23,T-12,23,T+10);g.closePath()},grad(g,T-10,T+10,"#8ae070","#4aa040"));
    for(const s of [-1,1]){CP(g,()=>g.arc(s*10,T-8,8,0,7),"#8ae070",4);CF(g,()=>g.arc(s*10,T-8,5.5,0,7),"#fff");CF(g,()=>g.arc(s*10+f*1.5,T-8,3,0,7),INK)}
    CS(g,()=>g.arc(0,T+2,7,.3,Math.PI-.3),"rgba(20,60,20,.5)",2)}
  else if(h===19){ // viking helmet
    for(const s of [-1,1])CP(g,()=>{g.moveTo(s*16,T+4);g.quadraticCurveTo(s*30,T,s*30,T-18);g.quadraticCurveTo(s*24,T-6,s*14,T-4)},"#f8f0dc",4);
    CP(g,()=>{g.moveTo(-22,T+9);g.bezierCurveTo(-22,T-15,22,T-15,22,T+9);g.closePath()},grad(g,T-12,T+9,"#c8d0dc","#7a8290"));
    CF(g,()=>g.rect(-22,T+3,44,6),"#a07a3a");for(const x of [-14,-5,4,13])CF(g,()=>g.arc(x,T+6,1.6,0,7),"#f0d080");CF(g,()=>g.rect(-2,T-12,4,15),"rgba(255,255,255,.3)")}
  else if(h===20){ // halo
    const b=Math.sin(performance.now()/300)*2;CS(g,()=>g.ellipse(0,T-12+b,15,5,0,0,7),INK,7);CS(g,()=>g.ellipse(0,T-12+b,15,5,0,0,7),"#ffe060",3.5)}
  g.restore()};
// "__body__" fills use the wearer's colour: drawChar passes it through this global for the frame
let _lookCol="#e9e4f5";
const HAT_TALL=new Set([2,7,11,12,14,16,8]);

const _eyes0=drawEyes;
drawEyes=function(g,eye,f,state,t){const ex=f*6;if(state==="squash"||state==="tumble"||eye<4)return _eyes0(g,eye,f,state,t);
  if(eye===4){for(const o of[-9,9]){const x=ex+o,y=-6;CP(g,()=>{g.moveTo(x,y+5);g.bezierCurveTo(x-8,y-1,x-5,y-8,x,y-4);g.bezierCurveTo(x+5,y-8,x+8,y-1,x,y+5)},"#ff4a7a",2.5)}return}
  if(eye===5){for(const o of[-9,9])CS(g,()=>g.arc(ex+o,-3,5,Math.PI*1.15,Math.PI*1.85),INK,3);return}
  if(eye===6){for(const o of[-9,9])CF(g,()=>g.arc(ex+o+f,-5,2.6,0,7),INK);return}
  if(eye===7){for(const o of[-9,9]){const x=ex+o,y=-6;g.fillStyle=INK;g.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-1.57,r=i%2?3:7.5;g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}g.fill();
    g.fillStyle="#ffcf3d";g.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-1.57,r=i%2?1.8:5;g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}g.fill()}return}
  if(eye===8){_eyes0(g,2,f,state,t);for(const o of[-9,9])for(const k of [-1,0,1])CS(g,()=>{g.moveTo(ex+o+k*3,-12);g.lineTo(ex+o+k*4.5,-16)},INK,2);return}};

function drawFace(g,i,f){const x=f*6;if(!i)return;g.save();
  if(i===1){for(const o of[-9,9]){CS(g,()=>g.arc(x+o,-6,7.5,0,7),INK,3);CF(g,()=>g.arc(x+o,-6,7.5,0,7),"rgba(200,230,255,.22)")}CS(g,()=>{g.moveTo(x-2,-7);g.quadraticCurveTo(x,-9,x+2,-7)},INK,2.5);
    CS(g,()=>{g.moveTo(x-16.5,-7);g.lineTo(x-f*24-(f>0?0:0),-8)},INK,2)}
  else if(i===2){for(const o of[-9,9])CP(g,()=>{g.moveTo(x+o-8,-11);g.lineTo(x+o+8,-11);g.quadraticCurveTo(x+o+8,-1,x+o,-1);g.quadraticCurveTo(x+o-8,-1,x+o-8,-11)},"#1a1820",2.5);
    CS(g,()=>{g.moveTo(x-1,-10);g.lineTo(x+1,-10)},INK,3);for(const o of[-9,9])CS(g,()=>{g.moveTo(x+o-4,-8);g.lineTo(x+o-1,-5)},"rgba(255,255,255,.6)",2)}
  else if(i===3){CP(g,()=>{g.moveTo(x,2);g.bezierCurveTo(x-4,-1,x-10,0,x-13,4);g.bezierCurveTo(x-11,2,x-8,5,x-4,4);g.lineTo(x,4);g.lineTo(x+4,4);g.bezierCurveTo(x+8,5,x+11,2,x+13,4);g.bezierCurveTo(x+10,0,x+4,-1,x,2)},"#4a2a1a",2.5)}
  else if(i===4){g.translate(x-f*15,3);g.rotate(-.5*f);CP(g,()=>g.rect(-7,-3,14,6),"#f4d0a0",2.5);CF(g,()=>g.rect(-2.5,-3,5,6),"#e8b880");for(const [a,b] of [[-5,-1],[-5,1],[4,-1],[4,1]])CF(g,()=>g.arc(a,b,.8,0,7),"rgba(120,70,30,.5)")}
  else if(i===5){for(const k of [-1,1]){const cx=f*6+k*15,cy=3;CF(g,()=>{g.moveTo(cx,cy+3.5);g.bezierCurveTo(cx-5,cy,cx-3,cy-4.5,cx,cy-2);g.bezierCurveTo(cx+3,cy-4.5,cx+5,cy,cx,cy+3.5)},"#ff6a9a")}}
  else if(i===6){CP(g,()=>{g.moveTo(x-13,1);g.quadraticCurveTo(x,-1,x+13,1);g.lineTo(x+11,13);g.quadraticCurveTo(x,17,x-11,13);g.closePath()},"#f4f4fa",2.5);
    CS(g,()=>{g.moveTo(x-9,5);g.lineTo(x+9,5);g.moveTo(x-9,9);g.lineTo(x+9,9)},"rgba(0,0,0,.12)",1.5);CS(g,()=>{g.moveTo(x-13,2);g.lineTo(x-21,-4);g.moveTo(x+13,2);g.lineTo(x+21,-4)},"#d8d8e4",1.5)}
  else if(i===7){const o=f*9;CS(g,()=>g.arc(x+o,-6,8,0,7),INK,4);CS(g,()=>g.arc(x+o,-6,8,0,7),"#e8c040",2);CF(g,()=>g.arc(x+o,-6,6.5,0,7),"rgba(200,230,255,.25)");
    CS(g,()=>{g.moveTo(x+o+f*6,0);g.quadraticCurveTo(x+o+f*4,12,x+o-f*2,18)},"#e8c040",1.5)}
  else if(i===8){const cx=f*6+f*15,cy=1;g.fillStyle=INK;g.beginPath();for(let k=0;k<10;k++){const a=k*Math.PI/5-1.57,r=k%2?2.6:6;g.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r)}g.fill();
    g.fillStyle="#ffcf3d";g.beginPath();for(let k=0;k<10;k++){const a=k*Math.PI/5-1.57,r=k%2?1.5:4.2;g.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r)}g.fill()}
  else if(i===9){for(const k of [-1,1])for(const d of [-3,0,3])CS(g,()=>{g.moveTo(f*6+k*12,3+d*.6);g.lineTo(f*6+k*22,1+d*1.6)},INK,1.6)}
  else if(i===10){const o=f*9;CS(g,()=>{g.moveTo(-24,-14+f*2);g.lineTo(24,-12-f*2)},INK,2.5);CP(g,()=>g.ellipse(x+o,-6,7.5,7,0,0,7),"#1a1820",2.5)}
  else if(i===11){for(const k of [-1,1])for(const [a,b] of [[-3,2],[1,4],[4,1],[0,0]])CF(g,()=>g.arc(f*6+k*15+a,1+b,1.1,0,7),"rgba(150,80,40,.55)")}
  g.restore()}

function drawOutfit(g,i,f,col,w,h){if(!i)return;g.save();blobPath(g,w,h);g.clip();const x=f*6;
  if(i===1){CP(g,()=>{g.moveTo(x-4,12);g.lineTo(x+4,12);g.lineTo(x+3,16);g.lineTo(x-3,16);g.closePath()},"#2a4aa8",2.5);CP(g,()=>{g.moveTo(x-3,16);g.lineTo(x+3,16);g.lineTo(x+5,27);g.lineTo(x,31);g.lineTo(x-5,27);g.closePath()},"#3a6ad8",2.5);
    CS(g,()=>{g.moveTo(x-3,21);g.lineTo(x+4,19);g.moveTo(x-4,26);g.lineTo(x+5,24)},"rgba(255,255,255,.35)",2)}
  else if(i===2){for(const s of [-1,1])CP(g,()=>{g.moveTo(x,15);g.lineTo(x+s*9,10);g.lineTo(x+s*9,20);g.closePath()},"#e0365e",2.5);CP(g,()=>g.arc(x,15,3,0,7),"#ff5a7a",2.5)}
  else if(i===3){CP(g,()=>g.rect(-w/2-2,11,w+4,8),"#e04a4a",2.5);for(let k=-w/2;k<w/2;k+=8)CF(g,()=>g.rect(k,11,4,8),"rgba(255,255,255,.55)");
    CP(g,()=>{g.moveTo(-f*10,17);g.lineTo(-f*14,30);g.lineTo(-f*6,30);g.lineTo(-f*4,18)},"#e04a4a",2.5)}
  else if(i===4){CF(g,()=>g.ellipse(f*4,16,14,11,0,0,7),shade(col,1.45))}
  else if(i===5){const d=shade(col,.72);for(const [a,b,r] of [[-14,-14,4],[10,-17,3],[16,2,4.5],[-17,8,3.5],[2,20,3.5],[-6,-2,2.5],[18,18,3]])CF(g,()=>g.arc(a*f,b,r,0,7),d)}
  else if(i===6){const d=shade(col,.8);for(let y=-h/2+8;y<h/2;y+=9)CF(g,()=>g.rect(-w/2,y,w,4),d)}
  else if(i===7){CF(g,()=>g.rect(-w/2,17,w,h),"#3a6ad8");CF(g,()=>g.rect(-w/2,17,w,2.5),"rgba(0,0,0,.25)");for(const s of [-1,1]){CF(g,()=>g.rect(s*12-3,0,6,18),"#3a6ad8");CP(g,()=>g.arc(s*12,15,2.3,0,7),"#ffcf3d",2)}}
  else if(i===8){for(let k=0;k<9;k++){const a=Math.PI*.15+k*Math.PI*.7/8,bx=Math.cos(a)*18+x*.5,by=4+Math.sin(a)*10;CP(g,()=>g.arc(bx,by,2.4,0,7),k===4?"#ff5a7a":"#f4f0ff",1.8)}}
  else if(i===9){const cx=f*4,cy=17;CP(g,()=>{g.moveTo(cx,cy+6);g.bezierCurveTo(cx-9,cy,cx-6,cy-7,cx,cy-3);g.bezierCurveTo(cx+6,cy-7,cx+9,cy,cx,cy+6)},"#ff4a7a",2.5)}
  g.restore()}

function drawBack(g,i,f,col,t,front){if(!i)return;const b=-f;g.save();
  if(front){ // the bits that show on the front: cape ties, backpack straps
    if(i===4){CS(g,()=>{g.moveTo(b*21,-8);g.quadraticCurveTo(b*13,4,b*17,20)},INK,6);CS(g,()=>{g.moveTo(b*21,-8);g.quadraticCurveTo(b*13,4,b*17,20)},"#8a5a2a",3)}
    g.restore();return}
  if(i===1){const sw=Math.sin(t*4)*2;CP(g,()=>{g.moveTo(-17,-12);g.quadraticCurveTo(-30-sw,8,-32-sw,30);g.quadraticCurveTo(0,36,32+sw,30);g.quadraticCurveTo(30+sw,8,17,-12);g.closePath()},grad(g,-12,32,"#e8404a","#8a1420"));
    CS(g,()=>{g.moveTo(b*24,4);g.quadraticCurveTo(b*28,18,b*26,28)},"rgba(255,255,255,.18)",3)}
  else if(i===2||i===3){const fl=Math.sin(t*(i===2?5:7))*.12;for(const s of [-1,1]){g.save();g.translate(s*18,-10);g.scale(s,1);g.rotate(-.2-fl);
      if(i===2){CP(g,()=>{g.moveTo(0,4);g.bezierCurveTo(4,-18,24,-26,34,-20);g.bezierCurveTo(32,-14,36,-10,30,-6);g.bezierCurveTo(32,-2,28,4,22,4);g.bezierCurveTo(20,10,10,12,0,10)},"#fbf8ff",4);
        for(const [a,c] of [[[12,-4],[22,-12]],[[14,4],[26,-2]]])CS(g,()=>{g.moveTo(a[0],a[1]);g.lineTo(c[0],c[1])},"rgba(130,120,170,.45)",1.8)}
      else{CP(g,()=>{g.moveTo(0,6);g.lineTo(10,-16);g.lineTo(34,-22);g.quadraticCurveTo(28,-12,34,-6);g.quadraticCurveTo(24,-6,28,4);g.quadraticCurveTo(18,0,16,10);g.quadraticCurveTo(8,6,0,10)},"#5a2a7a",4);
        CS(g,()=>{g.moveTo(10,-14);g.lineTo(16,8);g.moveTo(10,-14);g.lineTo(28,0)},"rgba(0,0,0,.3)",1.8)}
      g.restore()}}
  else if(i===4){CP(g,()=>{g.roundRect?g.roundRect(b*26-12,-16,24,32,8):g.rect(b*26-12,-16,24,32)},grad(g,-16,16,"#d8964e","#8a5a2a"));
    CP(g,()=>{g.roundRect?g.roundRect(b*26-12,-16,24,12,7):g.rect(b*26-12,-16,24,12)},"#b07438",3);CP(g,()=>g.arc(b*26,-3,2.2,0,7),"#ffcf3d",2);CS(g,()=>{g.moveTo(b*26-7,6);g.lineTo(b*26+7,6)},"rgba(0,0,0,.25)",2)}
  else if(i===5){const sw=Math.sin(t*3)*4;CS(g,()=>{g.moveTo(b*18,16);g.quadraticCurveTo(b*36,14,b*34+sw,-6)},INK,10);CS(g,()=>{g.moveTo(b*18,16);g.quadraticCurveTo(b*36,14,b*34+sw,-6)},shade(col,.95),5.5);CF(g,()=>g.arc(b*34+sw,-6,3,0,7),shade(col,1.2))}
  else if(i===6){const sw=Math.sin(t*2)*4,bx=b*34+sw,by=-40;CS(g,()=>{g.moveTo(b*(PW/2-1),12);g.quadraticCurveTo(b*30,-10,bx,by+12)},"#f4eefc",1.5);CP(g,()=>g.ellipse(bx,by,11,13,0,0,7),grad(g,by-13,by+13,"#ff8aa8","#e0365e"),4);
    CF(g,()=>g.ellipse(bx-4,by-5,3,4.5,-.4,0,7),"rgba(255,255,255,.6)");CP(g,()=>{g.moveTo(bx-3,by+13);g.lineTo(bx+3,by+13);g.lineTo(bx,by+17);g.closePath()},"#e0365e",2)}
  g.restore()}

// ---------- editor: tabs (색·모자·눈·얼굴·옷·등) + a random button ----------
document.head.append(el("style",{text:`.ctabs{display:flex;gap:4px;flex-wrap:wrap}.ctabs button{font:inherit;font-size:14px;padding:5px 10px;border-radius:999px;border:2px solid #000;background:var(--night-3);color:var(--ink);cursor:pointer}
.ctabs button[aria-pressed="true"]{background:var(--accent);color:#1b1530}.picks.big{max-height:190px;overflow:auto;padding:2px}`}));
let lookTab="ani";
charEditor=function(){
  const pv=el("canvas",{width:170,height:170,class:"preview","aria-label":"내 캐릭터"});
  const name=el("input",{class:"name-in",maxlength:10,autocomplete:"off",spellcheck:"false","aria-label":"닉네임",placeholder:"닉네임",value:me.name});
  name.addEventListener("input",()=>{me.name=clean(name.value)||"익명";store("kk-name",me.name);pushPresence(true);uiDirty()});
  name.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();name.blur()}});
  const tabs=el("div",{class:"ctabs",role:"tablist"}),box=el("div",{class:"picks big"});
  const T=[["ani","🐾 동물"],["sp","👻 특별"],["color","🎨 색"],["hat","🎩 모자"],["eye","👀 눈"],["face","🥸 얼굴"],["fit","👔 옷"],["back","🎒 등"]];
  const set=(k,i)=>{if(k==="eye")me.eye=i;else{const L=lookDec(me.hat);L[k]=i;me.hat=lookEnc(L)}saveLook();fill()};
  const mini=(L,eye,zoom,col)=>thumb(g=>{g.clearRect(0,0,56,56);g.save();const s=zoom?1.35:.74;g.translate(28-PW/2*s,(zoom?62:56)-PH*s+(L.hat&&!zoom?4:0));g.scale(s,s);
    drawChar(g,{x:0,y:0,f:1,s:"ok",color:col||me.color,hat:lookEnc(L),eye,noLabel:true},1.3);g.restore()});
  const fill=()=>{tabs.textContent="";for(const [k,n] of T)tabs.append(el("button",{"aria-pressed":String(lookTab===k),onclick:()=>{lookTab=k;fill()}},n));
    box.textContent="";const L=lookDec(me.hat);
    if(lookTab==="color"){box.className="swatches";for(const c of COLORS){const b=el("button",{class:"swatch","aria-label":"색","aria-pressed":String(c===me.color),onclick:()=>{me.color=c;store("kk-color",c);pushPresence(true);fill()}});b.style.background=c;box.append(b)}return}
    box.className="picks big";const off=lookTab==="sp"?N_ANI:0,list=lookTab==="sp"?SPECIALS:lookTab==="hat"?HATS:lookTab==="eye"?EYES:lookTab==="face"?FACES:lookTab==="fit"?OUTFITS:lookTab==="ani"?ANIMALS:BACKS;
    const key=lookTab==="sp"?"ani":lookTab;list.forEach((n,i0)=>{const i=i0?i0+off:0,on=lookTab==="eye"?me.eye===i:L[key]===i;const L2=Object.assign({},L);let eye=me.eye;if(lookTab==="eye")eye=i;else L2[key]=i;if(key==="ani")L2.hat=L2.face=L2.fit=L2.back=0;const nat=key==="ani"&&i?ANI[i].c:null;
      box.append(el("button",{class:"pk","aria-label":n,title:n,"aria-pressed":String(on),onclick:()=>{if(nat&&!(typeof takenColors==="function"&&takenColors().has(nat))){me.color=nat;store("kk-color",nat)}set(key,i)}},mini(L2,eye,lookTab==="eye"||lookTab==="face",nat)))})};
  const rnd=el("button",{class:"btn",onclick:()=>{const R=a=>Math.floor(Math.random()*a);me.hat=lookEnc({hat:R(HATS.length),face:Math.random()<.5?0:R(FACES.length),fit:Math.random()<.5?0:R(OUTFITS.length),back:Math.random()<.6?0:R(BACKS.length),ani:Math.random()<.5?0:R(ANI.length)});
    me.eye=R(EYES.length);me.color=COLORS[R(COLORS.length)];store("kk-color",me.color);saveLook();fill()}},"🎲 랜덤");
  fill();
  const g=pv.getContext("2d");let started=false;
  (function loop(){if(!pv.isConnected){if(started)return;requestAnimationFrame(loop);return}started=true;const t=performance.now()/1000;g.clearRect(0,0,170,170);
    g.save();g.translate(85-PW/2*1.6,156-PH*1.6);g.scale(1.6,1.6);
    drawChar(g,{x:0,y:Math.sin(t*3)*2,f:Math.sin(t*.8)>0?1:-1,s:"ok",color:me.color,hat:me.hat,eye:me.eye,noLabel:true},t);g.restore();requestAnimationFrame(loop)})();
  return el("div",{class:"editor"},el("div",{class:"ed-l"},pv,name,rnd),el("div",{class:"ed-r"},tabs,box))};
// bots get a random full look too
const _addBotL=hostAddBot;hostAddBot=function(){_addBotL();const b=G.bots&&G.bots[G.bots.length-1];if(!b||b._lk)return;b._lk=1;const R=a=>Math.floor(Math.random()*a);
  b.hat=lookEnc({hat:1+R(HATS.length-1),face:Math.random()<.4?R(FACES.length):0,fit:Math.random()<.4?R(OUTFITS.length):0,back:Math.random()<.3?R(BACKS.length):0,ani:Math.random()<.5?R(ANI.length):0});b.eye=R(EYES.length)};
