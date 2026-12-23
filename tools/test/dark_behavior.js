// 어둠 탈출 생존자 봇 행동 측정(빨리감기): 도망 3초 안 수리 시작 수·감옥 구출/탈락 수·탈출 비율. 예: S=4 K=1 SPDS="1.32" REPS=4 OUT=/tmp/beh.jsonl node tools/test/dark_behavior.js
// one browser, one room: S survivor bots + K killer bots, many games back to back in fast-forward
const {chromium}=require('playwright');const S=+process.env.S,K=+process.env.K||1,SPDS=(process.env.SPDS||"1").split(" ").map(Number),REPS=+process.env.REPS||4,OUT=process.env.OUT;
const fs=require('fs');
(async()=>{const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:640,height:360}})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.addInitScript(()=>{try{localStorage.setItem('kk-tut','1')}catch(e){}});
await pg.addInitScript(()=>{const rp=performance.now.bind(performance),rd=Date.now.bind(Date),rRAF=window.requestAnimationFrame.bind(window);let warp=false,vBase=0,dBase=0,q=[];window.__vt=0;
  performance.now=()=>warp?window.__vt:rp();Date.now=()=>warp?dBase+(window.__vt-vBase):rd();
  window.requestAnimationFrame=cb=>{if(warp){q.push(cb);return 1}return rRAF(cb)};
  window.__warpOn=()=>{if(warp)return;const P=CanvasRenderingContext2D.prototype,nop=function(){};for(const m of ['fill','stroke','fillRect','strokeRect','clearRect','drawImage','fillText','strokeText','putImageData'])P[m]=nop;
    vBase=rp();window.__vt=vBase;dBase=rd();warp=true;const mc=new MessageChannel();
    mc.port1.onmessage=()=>{for(let k=0;k<12;k++){window.__vt+=1000/60;const cbs=q;q=[];for(const c of cbs){try{c(window.__vt)}catch(e){console.error(e)}}}mc.port2.postMessage(0)};mc.port2.postMessage(0)}});
await pg.goto(`http://127.0.0.1:8766/?test=1&server=ws://127.0.0.1:8799#zzwk${S}${K}${Math.floor(Math.random()*1e5)}`);await pg.waitForTimeout(1500);await pg.click('#joinBox .btn.primary');await pg.waitForTimeout(2000);
await pg.evaluate(n=>{for(let i=0;i<n;i++)hostAddBot()},S+K);await pg.waitForTimeout(1200);
await pg.evaluate(n=>{window.__NEED=n;window.__beh={fleeFix:0,fixStarts:0,frees:0,outs:0};const lastFlee={},act={};
  setInterval(()=>{if(!G.dk||G.ph!=="play")return;const t=Date.now();for(const [id,b] of BOTS){const l=aiOf(b).lbl;if(l==="도망")lastFlee[id]=t;const a=b.xt&&b.xt.act&&b.xt.act.k==="fix";
    if(a&&!act[id]){__beh.fixStarts++;if(t-(lastFlee[id]||0)<3000)__beh.fleeFix++}act[id]=a}
    const e=G.dk.ev;if(e&&e.at!==window.__lastEv){window.__lastEv=e.at;if(e.k==="free")__beh.frees++;if(e.k==="out")__beh.outs++}},100);
  __warpOn()},+(process.env.NEED||0));
const jobs=[];for(let r=0;r<REPS;r++)for(const spd of SPDS)jobs.push(spd);
for(const SPD of jobs){const t0=Date.now();
  try{
  await pg.waitForFunction(()=>{if(G.ph!=="free"&&isHost)hostToLobby();return G.ph==="free"},null,{timeout:30000,polling:200});
  await pg.evaluate(()=>{hostSelect("dark");hostOpt("dkk","r");hostStart()});
  await pg.waitForFunction(()=>G.dk&&G.ph==="play",null,{timeout:30000,polling:50});
  const v0=await pg.evaluate(([K,SPD,S])=>{DK.KSPD=SPD;const bots=[...others.keys()].filter(k=>k.startsWith("~"));G.dk.k=bots.slice(0,K);if(!G.out.includes(myPeer))G.out.push(myPeer);
    {const need=+(window.__NEED||0)||(typeof DK_NEED!=="undefined"?DK_NEED[Math.min(S,DK_NEED.length-1)]:Math.min(5,Math.max(2,Math.ceil(S*.8)+1)));
    if(typeof dkPickGa==="function"){const M=tdMap();G.dk.ga=dkPickGa(M,Math.min((M.gensAll||M.gens).length,need+(typeof DK_SPARE!=="undefined"?DK_SPARE:2)));G.dk.g=G.dk.ga.map(()=>0);dkApplyGa(M)}
    G.dk.need=Math.min(G.dk.g.length,need)}return Date.now()},[K,SPD,S]);
  await pg.waitForFunction(()=>G.ph!=="play"||!G.dk,null,{timeout:240000,polling:250});
  const r=await pg.evaluate(()=>{const s=G.dk||{};const bh=Object.assign({},window.__beh);for(const k in window.__beh)window.__beh[k]=0;return{bh,ab:s.ab,ga:(s.ga||[]).length,esc:Object.keys(s.esc||{}).length,gens:(s.g||[]).filter(v=>v>=1).length,need:s.need,t:G.res&&G.res.t,v1:Date.now()}});
  fs.appendFileSync(OUT,JSON.stringify({S,K,SPD,need0:+(process.env.NEED||0),warp:true,real:Math.round((Date.now()-t0)/1000),sec:Math.round((r.v1-v0)/1000),bh:r.bh,ab:r.ab,frac:+(r.esc/S).toFixed(3),esc:r.esc,gens:r.gens,need:r.need,ga:r.ga,t:r.t,errs:errs.length})+"\n");
  }catch(e){fs.appendFileSync(OUT,JSON.stringify({S,K,SPD,fail:String(e).slice(0,100)})+"\n")}}
await b.close()})();
