// 평가단용 상세 기록: 봇끼리 빨리감기 + 0.25초마다 위치·상태, 사건(맞음·잡힘·탈락·게임 신호·화면 효과)을 남기고 숫자로 요약. mode_ff.js와 같은 방식.
// 요약 OUT(jsonl), 첫 두 판은 읽을 수 있는 타임라인 /tmp/ev/log_<모드>_<인원>.txt. 진짜 게임엔 안 들어감(시험용).
// 로컬 서버(8766)·릴레이(8799) 필요. 방장(나)은 판에서 뺌.
// 예: M=zombie NS="4 8" REPS=10 OUT=/tmp/z.jsonl PRE='Z_X=1' node tools/test/mode_ff.js   (PRE = 판 전에 페이지에서 실행할 코드, SHA = 다른 서버 주소 BASE)
const {chromium}=require('playwright'),fs=require('fs');const E=process.env,M=E.M,NS=(E.NS||"4").split(" ").map(Number),REPS=+E.REPS||6,OUT=E.OUT||"/tmp/ev/play.jsonl",BASE=E.BASE||"http://127.0.0.1:8766/";

const REC=()=>{const L=window.__L={ev:[],s:null,on:false};const nm=p=>{const b=(G.bots||[]).find(x=>x.id===p);return b?b.n.replace("봇 ",""):p===myPeer?"방장":String(p||"").slice(0,6)};
 const T=()=>Math.round((Date.now()-G.st)/100)/10,add=(k,who,x)=>{if(L.on&&L.ev.length<4000)L.ev.push([T(),k,who,x||""])};
 const near=(x,y)=>{let b="",d=140;for(const p of L.ps||[]){const q=posOf(p);if(!q)continue;const e=Math.hypot(q.x+23-x,q.y+26-y);if(e<d){d=e;b=nm(p)}}return b};
 const _p=popup;popup=function(x,y,t){if(!BOT)add("효과",near(x,y),String(t).slice(0,16));return _p.apply(this,arguments)};const _t=toast;toast=function(t){if(!BOT)add("알림","",String(t).slice(0,50));return _t.apply(this,arguments)};
 const J=d=>{try{return JSON.stringify(d||{}).slice(0,60)}catch(e){return""}};for(const m in XT){const h=XT[m];if(h&&h.on){const o=h.on;h.on=function(tp,from,d){if(m===G.m)add("신호",nm(from),tp+" "+J(d));return o.apply(this,arguments)}}}
 // the host only lends the machine: out of the map, and nothing it does counts
 const real=myPeer,_h=hostHandle;hostHandle=function(t,f,d){if(f===real)return;return _h(t,f,d)};
 const _u=update;let nx=0;update=function(dt,now){if(G.ph==="play"&&Date.now()>=G.st){me.x=-6000;me.y=-3000;me.vx=me.vy=0}_u(dt,now);const play=G.ph==="play"&&Date.now()>=G.st;if(!play){return}if(!L.on){L.on=true;L.ev=[];L.ps=allPeers();L.s={};for(const p of L.ps)L.s[p]={st:"ok",out:null,idle:0,alive:0,n:0,x:null,y:null,down:0,dist:0};nx=0;L.t0=Date.now()}
  if(Date.now()<nx)return;nx=Date.now()+250;for(const p of L.ps){const q=posOf(p),o=others.get(p),z=L.s[p];if(!q||!z)continue;const st=o&&o.p&&o.p.s||"ok";if(st!==z.st){if(st!=="ok")add("상태",nm(p),st);z.st=st}let ot=false;try{ot=!!isOut(p)}catch(e){}if(ot&&z.out===null){z.out=T();add("탈락",nm(p))}if(!ot&&z.out!==null){z.out=null;add("복귀",nm(p))}
   z.n++;if(!ot){z.alive++;if(z.x!==null){const d=Math.hypot(q.x-z.x,q.y-z.y);z.dist+=d;if(d<4&&st==="ok")z.idle++}if(st!=="ok")z.down++}z.x=q.x;z.y=q.y}};
 window.__sum=()=>{L.on=false;const D=Math.max(.1,(Date.now()-G.st)/1000),S=Object.values(L.s||{}),n=S.length||1,outs=S.map(z=>z.out).filter(v=>v!==null).sort((a,b)=>a-b),mean=f=>Math.round(S.reduce((a,z)=>a+f(z),0)/n*100)/100;const c={};for(const e of L.ev){const k=e[1]==="신호"?"신호:"+e[3].split(" ")[0]:e[1];c[k]=(c[k]||0)+1}
  let gap=0,ga=0,pr=0;for(const e of L.ev.filter(e=>e[1]!=="알림").concat([[D]])){if(e[0]-pr>gap){gap=e[0]-pr;ga=pr}pr=Math.max(pr,e[0])}
  return{firstOut:outs[0]??null,halfOut:outs[Math.ceil(n/2)-1]??null,watch:mean(z=>1-z.alive/Math.max(1,z.n)),idle:mean(z=>z.idle/Math.max(1,z.alive)),down:mean(z=>z.down/Math.max(1,z.alive)),gap:Math.round(gap*10)/10,gapAt:Math.round(ga*10)/10,ev:c,log:L.ev.map(e=>e[0].toFixed(1).padStart(6)+"초 "+e[1]+" "+e[2]+" "+e[3]).join("\n")}}};
(async()=>{const b=await chromium.launch();for(const N of NS){const pg=await (await b.newContext({viewport:{width:640,height:360}})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await pg.addInitScript(()=>{try{localStorage.setItem('kk-tut','1')}catch(e){}
  const rp=performance.now.bind(performance),rd=Date.now.bind(Date),rRAF=window.requestAnimationFrame.bind(window);let warp=false,vB=0,dB=0,q=[];window.__vt=0;
  performance.now=()=>warp?window.__vt:rp();Date.now=()=>warp?dB+(window.__vt-vB):rd();window.requestAnimationFrame=cb=>{if(warp){q.push(cb);return 1}return rRAF(cb)};
  window.__warpOn=()=>{if(warp)return;const P=CanvasRenderingContext2D.prototype,nop=function(){};for(const m of ['fill','stroke','fillRect','strokeRect','clearRect','drawImage','fillText','strokeText','putImageData'])P[m]=nop;
    vB=rp();window.__vt=vB;dB=rd();warp=true;const mc=new MessageChannel();mc.port1.onmessage=()=>{for(let k=0;k<12;k++){window.__vt+=1000/60;const c0=q;q=[];for(const c of c0){try{c(window.__vt)}catch(e){console.error('프레임 멈춤: '+(e&&e.stack||e))}}}mc.port2.postMessage(0)};mc.port2.postMessage(0)}});
await pg.goto(`${BASE}?test=1&server=ws://127.0.0.1:8799#zzff${N}${Math.floor(Math.random()*1e6)}`);await pg.waitForTimeout(1500);await pg.click('#joinBox .btn.primary');await pg.waitForTimeout(1500);
await pg.evaluate(n=>{for(let i=0;i<n;i++)hostAddBot()},N);await pg.waitForTimeout(1200);
await pg.evaluate(pre=>{const real=myPeer,ap=allPeers;allPeers=function(){return ap().filter(p=>p!==real)};if(pre)(0,eval)(pre)},E.PRE||"");await pg.evaluate(REC);await pg.evaluate(()=>__warpOn());
for(let r=0;r<REPS;r++){try{
  await pg.waitForFunction(()=>{if(G.ph!=="free"&&isHost)hostToLobby();return G.ph==="free"},null,{timeout:20000,polling:100});
  await pg.evaluate(m=>{hostSelect(m);hostStart()},M);await pg.waitForFunction(m=>G.m===m&&G.ph==="play",M,{timeout:20000,polling:30});const v0=await pg.evaluate(()=>G.st);
  await pg.waitForFunction(()=>G.ph==="end",null,{timeout:120000,polling:100});
  const x=await pg.evaluate(()=>({t:G.res&&G.res.t,l:G.res&&G.res.l.map(q=>q.v),w:G.res&&G.res.l[0]&&G.res.l[0].n,v1:Date.now(),q:__sum()}));const {log,...q}=x.q;if(r<2)fs.appendFileSync(`/tmp/ev/log_${M}_${N}.txt`,`===== ${r+1}번째 판 · 봇 ${N}명 · ${Math.round((x.v1-v0)/1000)}초 · ${x.t}\n${log}\n`);fs.appendFileSync(OUT,JSON.stringify({M,N,sec:Math.round((x.v1-v0)/1000),t:x.t,w:x.w,l:x.l,...q,errs:errs.length,err:errs.filter(e=>e.startsWith('프레임'))[0]?.slice(0,500)})+"\n");
}catch(e){fs.appendFileSync(OUT,JSON.stringify({M,N,fail:String(e).slice(0,120),errs:errs.slice(0,2)})+"\n")}}
await pg.close()}await b.close()})();
