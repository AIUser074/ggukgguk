"use strict";
// ---------- 그림 이펙트: 게임들이 popup(x,y,"꽈당!",색)으로 부르면 글자 대신 그림이 뜬다 ----------
// FX_MAP: 말 → 이펙트. 점수(+3, -20원)는 숫자만 남기고, 한글은 화면에 안 나온다. 새 말을 쓰면 여기에 줄을 추가(없으면 먼지 퐁).
const FX_MAP=[
 [/신기록/,"icon","1f3c6"],[/얼음|꽁꽁|얼어/,"frost"],[/왕관 떨어짐/,"icon","1f451","drop"],[/왕관 착용/,"icon","1f451","no"],[/획득/,"icon","1f451"],
 [/체크포인트|복귀/,"flag"],[/도착|통과|완료|몰래/,"check"],[/치료/,"heal"],[/구출|탈출/,"icon","1f513"],[/감옥|체포/,"icon","26d3-fe0f"],
 [/와장창/,"glass"],[/찌릿|지지직|감전|번개/,"zap"],[/뜨거/,"fire"],[/막음|막았|보호막|선방/,"shield"],
 [/찾았|걸렸|성급/,"alert"],[/기절|어지러/,"dizzy"],[/꽈당|삐끗|미끌|미끄러짐|으앗/,"slip"],[/끈적|거미줄/,"icon","1f578-fe0f"],[/롤러/,"icon","1f58c-fe0f"],
 [/꾹/,"squish"],[/으적/,"bite"],[/퍽|뻑|쾅|아야|발사|탕/,"pow"],[/펑/,"blast"],[/뿅|퐁/,"plop"],[/꼬르륵/,"splash"],
 [/슛/,"kick"],[/슝|질주|부스트|제치기|대시|더블점프|스루/,"whoosh"],[/덥석|잡았|캐치|줍기|뺏었/,"grab"],[/뺏|떨굼|아웃|탈락|잡혔|가짜|사망/,"cross"],
 [/교대/,"icon","1f504"],[/패스 줘/,"icon","1f64b"],[/변신/,"plop"],[/으아|으악|다시 떨어/,"scared"],[/땡/,"ring"],[/장전/,"icon","23f3"],[/휙|헛방|텅|부족|소품/,"miss"]];
const FX_HANGUL=/[가-힣ㄱ-ㅎ]/;
function fxPop(x,y,text,color){text=String(text);const num=/[+\-−]\s?\d+/.exec(text),base={x,y,vx:0,vy:-46,t:0,life:.8,color,rot:Math.random()*.5-.25};
  if(num){const won=/원/.test(text),ch=/🐥/.test(text);fx.push(Object.assign(base,{kind:"num",vy:-60,life:.9,text:num[0].replace(/\s/g,""),ic:won?"1fa99":ch?"1f425":null}));return}
  for(const[re,name,ic,mod]of FX_MAP)if(re.test(text)){if(FX_ACT[name]){fx.push({kind:"act",name,x,y:y+50,vx:0,vy:0,t:0,life:FX_ACT[name]});return}fx.push(Object.assign(base,{kind:"art",name,ic,mod},FX_LIFE[name]?{life:FX_LIFE[name],vy:0}:null));return}
  const em=typeof emSplit==="function"&&emSplit(text),k=em&&em.find(p=>p.k);if(k){fx.push(Object.assign(base,{kind:"art",name:"icon",ic:k.k}));return}
  if(!FX_HANGUL.test(text)){fx.push(Object.assign(base,{kind:"num",text,life:.9,vy:-60}));return}
  fx.push(Object.assign(base,{kind:"art",name:"miss"}))}
const fxBurst=(n,r1,r2,tw)=>{let d="";for(let i=0;i<n*2;i++){const a=i*Math.PI/n+(tw||0),r=(i%2?r2:r1)*(i%4===0?1.12:1);d+=(i?"L":"M")+(Math.cos(a)*r).toFixed(1)+" "+(Math.sin(a)*r).toFixed(1)}return d+"Z"};
const fxCloud=(n,r,b)=>{let d="";for(let i=0;i<n;i++){const a=i/n*6.2832,c=(i+1)/n*6.2832;d+=(i?"":`M${(Math.cos(a)*r).toFixed(1)} ${(Math.sin(a)*r).toFixed(1)}`)+`A${b} ${b} 0 0 1 ${(Math.cos(c)*r).toFixed(1)} ${(Math.sin(c)*r).toFixed(1)}`}return d+"Z"};
const FXD={b9:fxBurst(9,30,17,.2),b9i:fxBurst(9,18,10,.45),b7:fxBurst(7,24,13,.1),cl:fxCloud(8,20,9),cl2:fxCloud(6,10,5.6),puff:fxCloud(5,8.5,5.1)};
// n things flying out from the middle: i-th at angle a, distance grows with u
const fxOut=(g,n,r0,r1,u,a0,fn)=>{const e=1-(1-u)*(1-u);for(let i=0;i<n;i++){const a=a0+i/n*6.2832,r=r0+(r1-r0)*e;g.save();g.translate(Math.cos(a)*r,Math.sin(a)*r);g.rotate(a);fn(i,a);g.restore()}};
// a hit: the star flashes for about 0.1 s, then breaks into shards that fly off and shrink away
const FX_SHARD=["M-9 5L10 0L-7 -6Z","M-7 6L8 3L-3 -7Z","M-6 -5L9 -2L-4 6Z"];
const fxShatter=(g,u,out,inn,c1,c2,R)=>{if(u<.3){SP(g,out,c1,3.4);if(inn)SF(g,inn,c2);else SF(g,SE(0,0,8,8),c2);return}
  const v=(u-.3)/.7,e=1-(1-v)*(1-v),k=1-v*v;for(let i=0;i<8;i++){const a=i*.7854+.2,q=R*(i%2?1:.72),d=10+q*e;g.save();g.translate(Math.cos(a)*d,Math.sin(a)*d+v*v*10);g.rotate(a+v*(i%2?2.4:-2));g.scale(k*(i%2?.85:1.05),k*(i%2?.85:1.05));SP(g,FX_SHARD[i%3],i%2?c2:c1,2.6);g.restore()}};
const FX_LIFE={pow:.4,kick:.36};
const FXA={ // g at the spot, u 0→1 over its life
 pow(g,u){fxShatter(g,u,FXD.b9,FXD.b9i,"#ff7a70","#ffe27a",54)},
 squish(g,u){for(const s of[-1,1])SL(g,`M${s*20} -10C${s*31} -4 ${s*31} 6 ${s*20} 11`,"#ffd35c",4.4);fxOut(g,3,12,40,u,-2.6,()=>{});for(let i=0;i<3;i++){const e=1-(1-u)*(1-u),a=-2.35+i*.78;g.save();g.translate(Math.cos(a)*(14+26*e),Math.sin(a)*(12+20*e));g.rotate(u*4+i);SP(g,SSTAR(0,0,8,.52),"#ffd35c",2.6);g.restore()}SL(g,"M-9 -4L0 5L9 -4M-9 4L0 13L9 4",SI,8);SL(g,"M-9 -4L0 5L9 -4M-9 4L0 13L9 4","#fff6e6",3.6)},
 slip(g,u){g.save();g.scale(1,.55);g.rotate(u*3);SL(g,"M-26 0A26 26 0 0 1 18 -19M26 0A26 26 0 0 1 -18 19",SI,8);SL(g,"M-26 0A26 26 0 0 1 18 -19M26 0A26 26 0 0 1 -18 19","#9fd6ff",4);g.restore();for(let i=0;i<3;i++){const a=u*7+i*2.094;g.save();g.translate(Math.cos(a)*24,Math.sin(a)*10-12);SP(g,SSTAR(0,0,8.5,.52),"#ffd35c",2.7);g.restore()}},
 dizzy(g,u){g.save();g.rotate(u*7);const d="M0 0C5 -5 11 1 7 7C1 14 -11 9 -11 -1C-11 -13 3 -18 13 -11C23 -3 20 13 9 19";SL(g,d,SI,7.6);SL(g,d,"#d3b4ff",3.4);g.restore();for(const s of[-1,1]){g.save();g.translate(s*25,-10+Math.sin(u*9+s)*3);SP(g,SSTAR(0,0,7,.52),"#ffd35c",2.6);g.restore()}},
 scared(g,u){for(let i=0;i<5;i++){const a=-2.6+i*.52,r=16+u*22;g.save();g.translate(Math.cos(a)*r,Math.sin(a)*r+4);g.rotate(a+1.57);SP(g,"M0 -8C5 -1 5.5 3 0 6C-5.5 3 -5 -1 0 -8Z","#9fd6ff",2.7);g.restore()}SL(g,"M-15 9C-11 3 -7 15 -3 9C1 3 5 15 9 9C12 5 14 7 16 10",SI,7);SL(g,"M-15 9C-11 3 -7 15 -3 9C1 3 5 15 9 9C12 5 14 7 16 10","#fffdf8",3)},
 blast(g,u){const e=1+u*.5;g.save();g.scale(e,e);SP(g,FXD.b9,"#ff8a5c",3.2);SP(g,FXD.cl2,"#ffe27a",2.6);g.restore();fxOut(g,6,22,50,u,.3,()=>{g.scale(1-u*.6,1-u*.6);SP(g,FXD.puff,"#fff1dc",3)})},
 plop(g,u,f){const c=/6ea8ff/.test(f.color||"")?"#9fd6ff":"#fff6e6";g.save();const e=.6+u*.9;g.scale(e,e);SL(g,SE(0,0,20,20),SI,(6.4)/e);SL(g,SE(0,0,20,20),c,3/e);g.restore();fxOut(g,6,14,38,u,.2,()=>{g.scale(1-u*.5,1-u*.5);SP(g,SE(0,0,4.6,4.6),c,2.6)})},
 splash(g,u){for(let i=0;i<5;i++){const a=-2.5+i*.47,r=12+u*24;g.save();g.translate(Math.cos(a)*r,Math.sin(a)*r+6);g.rotate(a+1.57);SP(g,"M0 -9C6 -1 6 4 0 7C-6 4 -6 -1 0 -9Z","#7eaef5",2.7);g.restore()}g.save();g.translate(0,12);g.scale(.8+u*.6,1);SP(g,SE(0,0,20,5.5),"#9fd6ff",3);g.restore()},
 glass(g,u){for(let i=0;i<7;i++){const a=i*.9+.3,r=8+u*36,d=["M-7 5L1 -9L8 4Z","M-6 -5L7 -7L2 8Z","M-8 0L3 -7L6 6Z"][i%3];g.save();g.translate(Math.cos(a)*r,Math.sin(a)*r+u*u*16);g.rotate(a+u*4);SP(g,d,i%2?"#d8f1ff":"#a9ddff",2.6);g.restore()}},
 frost(g,u){g.save();g.rotate(u*.7);const d="M0 -22L0 22M-19 -11L19 11M-19 11L19 -11M-5 -20L0 -14L5 -20M-5 20L0 14L5 20M-20 -5L-13 -7.5L-15 -15M20 5L13 7.5L15 15M-20 5L-13 7.5L-15 15M20 -5L13 -7.5L15 -15";SL(g,d,SI,8);SL(g,d,"#c9efff",3.8);g.restore()},
 zap(g,u){const j=Math.floor(u*14)%2*3;g.translate(j-1.5,0);SP(g,"M6 -27L-15 3L-3 4L-9 26L15 -6L3 -7L14 -25Z","#ffe27a",3.4);for(const s of[-1,1])SL(g,`M${s*22} -13L${s*30} -8L${s*24} -3L${s*32} 3`,"#fff6e6",3.2)},
 fire(g,u){g.translate(0,8);g.scale(1+Math.sin(u*26)*.07,1+Math.cos(u*22)*.08);SP(g,"M0 18C-20 18 -21 -1 -11 -11C-10 -5 -6 -4 -5 -8C-6 -18 0 -25 6 -29C4 -19 18 -14 18 2C18 12 11 18 0 18Z","#ff8a5c",3.3);SF(g,"M0 15C-10 15 -11 5 -4 -2C-3 3 2 1 3 -6C10 0 12 15 0 15Z","#ffe27a")},
 shield(g,u){SP(g,"M0 -24C7 -18 15 -16 21 -17C23 4 15 18 0 25C-15 18 -23 4 -21 -17C-15 -16 -7 -18 0 -24Z","#9fd6ff",3.5);SF(g,"M0 -18C-5 -13 -11 -11 -15 -11C-16 4 -11 14 0 19Z","#d8f1ff");fxOut(g,6,28,42,u,.5,()=>SL(g,"M0 0L7 0","#fff6e6",3.6))},
 check(g,u){SP(g,SE(0,0,21,21),"#9ed67f",3.4);SL(g,"M-10 0L-3 8L11 -8",SI,9.4);SL(g,"M-10 0L-3 8L11 -8","#fffdf8",4.8);fxOut(g,6,26,40,u,.4,()=>SF(g,SE(0,0,3,3),"#c9f0b0"))},
 cross(g){SL(g,"M-14 -14L14 14M14 -14L-14 14",SI,13.5);SL(g,"M-14 -14L14 14M14 -14L-14 14","#ff7a70",7)},
 flag(g,u){SL(g,"M-11 24L-11 -25",SI,7);SL(g,"M-11 24L-11 -25","#fff6e6",2.6);g.save();g.translate(-10,-23);g.transform(1,Math.sin(u*12)*.09,0,1,0,0);SP(g,"M0 0C9 -4 18 5 31 0L27 10L31 20C18 25 9 16 0 20Z","#86dcc4",3.2);g.restore()},
 heal(g,u){SP(g,SHEART(0,0,19),"#ff9fb4",3.4);SL(g,"M0 -8L0 9M-8.5 .5L8.5 .5","#fffdf8",5.6);for(const s of[-1,1]){g.save();g.translate(s*25,-6-u*18);SL(g,"M0 -5L0 5M-5 0L5 0",SI,6.6);SL(g,"M0 -5L0 5M-5 0L5 0","#ffc4d0",3);g.restore()}},
 alert(g,u){SP(g,FXD.b9,"#ffd35c",3.4);SL(g,"M0 -11L0 2M0 9.6L0 10",SI,7.4)},
 ring(g,u,f){const c=/5ef0c0/.test(f.color||"")?"#a6f0dc":"#fff6e6";for(const s of[-1,1])SL(g,`M${s*13} -11C${s*20} -5 ${s*20} 5 ${s*13} 11M${s*22} -17C${s*33} -8 ${s*33} 8 ${s*22} 17`,SI,7.6);for(const s of[-1,1])SL(g,`M${s*13} -11C${s*20} -5 ${s*20} 5 ${s*13} 11M${s*22} -17C${s*33} -8 ${s*33} 8 ${s*22} 17`,c,3.6);SP(g,SSTAR(0,0,11,.5),"#ffd35c",3)},
 bite(g,u){const o=Math.abs(Math.cos(Math.min(1,u*2.4)*3.1416))*12;for(const s of[-1,1]){g.save();g.translate(0,s*(o+1));g.scale(1,s);SP(g,"M-24 6C-20 20 20 20 24 6Z","#ff7a70",3.2);SP(g,"M-21 9L-15 -4L-9 9ZM-7 10L0 -5L7 10ZM9 9L15 -4L21 9Z","#fffdf8",2.6);g.restore()}},
 kick(g,u){fxShatter(g,u,FXD.b7,null,"#ffd35c","#fffdf8",44)},
 miss(g,u){for(const[x,y,s]of[[-13,4,.8],[3,-3,1.15],[16,5,.7]]){g.save();g.translate(x+x*u*.8,y-u*8);g.scale(s*(1-u*.35),s*(1-u*.35));SP(g,FXD.puff,"#e6e2f0",3);g.restore()}},
 icon(g,u,f){const im=typeof emImg==="function"&&emImg(f.ic);if(f.mod!=="no"&&f.mod!=="drop")fxOut(g,7,26,42,u,.2,()=>SL(g,"M0 0L8 0","#ffe27a",3.8));if(f.mod==="drop"){g.translate(0,u*26);g.rotate(u*2.4)}if(im)g.drawImage(im,-25,-25,50,50);if(f.mod==="no"){SL(g,"M-17 17L17 -17",SI,10);SL(g,"M-17 17L17 -17","#ff7a70",5)}}};
// 동작 효과(잡기·던지기·빠져나오기): 아이템처럼 보이지 않게 테두리·물건 그림 없이, 떠오르지 않고 몸에 붙는 짧은 흰 선만
const FX_ACT={grab:.3,whoosh:.4,fly:.6,free:.32};
const fxBody=p=>{if(p==="__dummy")return dummy?{x:dummy.x+PW/2,y:dummy.y+PH/2}:null;if(p!==myPeer&&p===me.holding)return{x:me.x+PW/2,y:me.y-PH/2+6};const q=posOf(p);return q?{x:q.x+PW/2,y:q.y+PH/2}:null};
function fxAct(name,peer){if(BOT)return;const b=fxBody(peer);if(b)fx.push({kind:"act",name,on:peer,x:b.x,y:b.y,x0:b.x,y0:b.y,vx:0,vy:0,t:0,life:FX_ACT[name],tr:[]})}
// a stroke that starts thick at r0 and ends in a point at r1, seen from the middle of the body
const fxSpike=(g,a,r0,r1,w)=>{const c=Math.cos(a),s=Math.sin(a);g.beginPath();g.moveTo(c*r0-s*w,s*r0+c*w);g.lineTo(c*r1,s*r1);g.lineTo(c*r0+s*w,s*r0-c*w);g.closePath();g.fill()};
const fxPuffs=(g,u,x,y)=>{for(let i=0;i<5;i++){const a=i*1.2566+.4,r=8+30*(1-(1-u)*(1-u));g.beginPath();g.ellipse(x+Math.cos(a)*r,y+Math.sin(a)*r*.4,9*(1-u),7*(1-u),0,0,6.2832);g.fill()}};
function fxActDraw(g,f,u){const b=f.on&&fxBody(f.on);if(b&&f.name!=="free"){f.x=b.x;f.y=b.y}
  g.save();g.fillStyle="#fff";g.shadowColor="rgba(35,34,45,.55)";g.shadowBlur=5;const e=1-(1-u)*(1-u),A=g.globalAlpha;
  if(f.name==="grab"){g.globalAlpha=A*(1-u*u);g.translate(f.x,f.y);for(let i=0;i<8;i++)fxSpike(g,i*.7854+.39,58-22*e,58-22*e+24*(1-u),3.6)} // lines closing in: a squeeze
  else if(f.name==="free"){g.globalAlpha=A*(1-u*u);g.translate(f.x,f.y);for(let i=0;i<8;i++)fxSpike(g,i*.7854+.39,30+34*e,30+34*e-22*(1-u),3.6)} // lines bursting out
  else if(f.name==="whoosh"){g.globalAlpha=A*(1-u)*.9;fxPuffs(g,u,f.x,f.y+24)} // a kick of dust at the feet
  else{ // fly: speed streaks that follow the thrown body
    g.globalAlpha=A*(1-u);fxPuffs(g,Math.min(1,u*1.8),f.x0,f.y0+10);
    const T=f.tr,L=T[T.length-1];if(!L||f.t>L.t)T.push({x:f.x,y:f.y,t:f.t});while(T.length>2&&f.t-T[0].t>.17)T.shift();
    if(T.length>2){g.globalAlpha=A*(1-u*u)*.85;const n=T.length,d=Math.hypot(f.x-T[0].x,f.y-T[0].y);if(d>40)for(const[o,w,k]of[[-17,3.4,.3],[0,5,0],[17,3.4,.45]]){const lo=[],hi=[];
      for(let i=Math.floor(k*(n-2));i<n;i++){const q=T[i];if(Math.hypot(q.x-f.x,q.y-f.y)<26)continue;const z=T[Math.min(n-1,i+1)],y=T[Math.max(0,i-1)],l=Math.hypot(z.x-y.x,z.y-y.y)||1,nx=-(z.y-y.y)/l,ny=(z.x-y.x)/l,h=w*i/n;lo.push([q.x+nx*(o-h),q.y+ny*(o-h)]);hi.unshift([q.x+nx*(o+h),q.y+ny*(o+h)])}
      if(lo.length<2)continue;g.beginPath();for(const q of lo.concat(hi))g.lineTo(q[0],q[1]);g.closePath();g.fill()}}}
  g.restore()}
const FX_STAR=SSTAR(0,0,7,.5);
// every fx entry goes through here (platform view and top-down view); a = camera turn to undo so pictures stay upright
function fxDraw(g,f,a){const u=clamp(f.t/f.life,0,1);if(f.kind==="act"){fxActDraw(g,f,u);return}
  if(f.kind==="spark"){const s=(1-u*.7)*(f.color==="#fff"||f.color==="#ffffff"||f.color==="#ffcf3d"?1:.8);g.save();g.translate(f.x,f.y);g.scale(s,s);
    if(f.color==="#ffcf3d"){g.rotate(f.t*6+f.vx);SP(g,FX_STAR,"#ffd35c",2.2)}else{SF(g,SE(0,0,4.6,4.6),SI);SF(g,SE(0,0,2.9,2.9),f.color)}g.restore();return}
  const pop=f.t<.09?.5+f.t/.09*.7:f.t<.17?1.2-(f.t-.09)/.08*.2:1;g.save();g.globalAlpha*=u<.7?1:1-(u-.7)/.3;g.translate(f.x,f.y);if(a)g.rotate(a);g.scale(pop,pop);
  if(f.kind==="num"){g.textAlign="center";const im=f.ic&&emImg(f.ic);outlined(g,f.text,im?-13:0,10,f.color||"#fff",28,FONT_D,5);if(im){const w=g.measureText(f.text).width;g.drawImage(im,w/2-10,-16,32,32)}}
  else{if(!["flag","icon","shield","check","heal"].includes(f.name))g.rotate(f.rot||0);(FXA[f.name]||FXA.miss)(g,u,f)}
  g.restore()}
