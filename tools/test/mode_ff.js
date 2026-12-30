// 아무 모드나 봇끼리 빨리감기로 여러 판 돌려 결과만 모음. 로컬 서버(8766)·릴레이(8799) 필요. 방장(나)은 판에서 뺌.
// 예: M=zombie NS="4 8" REPS=10 OUT=/tmp/z.jsonl PRE='Z_X=1' node tools/test/mode_ff.js   (PRE = 판 전에 페이지에서 실행할 코드, SHA = 다른 서버 주소 BASE)
const {chromium}=require('playwright'),fs=require('fs');const E=process.env,M=E.M,NS=(E.NS||"4").split(" ").map(Number),REPS=+E.REPS||6,OUT=E.OUT||"/tmp/ff.jsonl",BASE=E.BASE||"http://127.0.0.1:8766/";
(async()=>{const b=await chromium.launch();for(const N of NS){const pg=await (await b.newContext({viewport:{width:640,height:360}})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await pg.addInitScript(()=>{try{localStorage.setItem('kk-tut','1')}catch(e){}
  const rp=performance.now.bind(performance),rd=Date.now.bind(Date),rRAF=window.requestAnimationFrame.bind(window);let warp=false,vB=0,dB=0,q=[];window.__vt=0;
  performance.now=()=>warp?window.__vt:rp();Date.now=()=>warp?dB+(window.__vt-vB):rd();window.requestAnimationFrame=cb=>{if(warp){q.push(cb);return 1}return rRAF(cb)};
  window.__warpOn=()=>{if(warp)return;const P=CanvasRenderingContext2D.prototype,nop=function(){};for(const m of ['fill','stroke','fillRect','strokeRect','clearRect','drawImage','fillText','strokeText','putImageData'])P[m]=nop;
    vB=rp();window.__vt=vB;dB=rd();warp=true;const mc=new MessageChannel();mc.port1.onmessage=()=>{for(let k=0;k<12;k++){window.__vt+=1000/60;const c0=q;q=[];for(const c of c0){try{c(window.__vt)}catch(e){console.error('프레임 멈춤: '+(e&&e.stack||e))}}}mc.port2.postMessage(0)};mc.port2.postMessage(0)}});
await pg.goto(`${BASE}?test=1&server=ws://127.0.0.1:8799#zzff${N}${Math.floor(Math.random()*1e6)}`);await pg.waitForTimeout(1500);await pg.click('#joinBox .btn.primary');await pg.waitForTimeout(1500);
await pg.evaluate(n=>{for(let i=0;i<n;i++)hostAddBot()},N);await pg.waitForTimeout(1200);
await pg.evaluate(pre=>{const real=myPeer,ap=allPeers;allPeers=function(){return ap().filter(p=>p!==real)};if(pre)(0,eval)(pre);__warpOn()},E.PRE||"");
for(let r=0;r<REPS;r++){try{
  await pg.waitForFunction(()=>{if(G.ph!=="free"&&isHost)hostToLobby();return G.ph==="free"},null,{timeout:20000,polling:100});
  await pg.evaluate(m=>{hostSelect(m);hostStart()},M);await pg.waitForFunction(m=>G.m===m&&G.ph==="play",M,{timeout:20000,polling:30});const v0=await pg.evaluate(()=>G.st);
  await pg.waitForFunction(()=>G.ph==="end",null,{timeout:120000,polling:100});
  const x=await pg.evaluate(()=>({t:G.res&&G.res.t,l:G.res&&G.res.l.map(q=>q.v),v1:Date.now(),x:window.__x}));fs.appendFileSync(OUT,JSON.stringify({M,N,sec:Math.round((x.v1-v0)/1000),t:x.t,l:x.l,x:x.x,errs:errs.length,err:errs.filter(e=>e.startsWith('프레임'))[0]?.slice(0,500)})+"\n");
}catch(e){fs.appendFileSync(OUT,JSON.stringify({M,N,fail:String(e).slice(0,120),errs:errs.slice(0,2)})+"\n")}}
await pg.close()}await b.close()})();
