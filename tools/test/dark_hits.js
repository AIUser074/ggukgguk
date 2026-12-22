// 어둠 탈출: 술래가 때린 순간마다 맞은 생존자 상황(행동·작업 중·막힘·직전 2초 이동)을 기록. 예: S=3 SPD=0.8 REPS=8 OUT=/tmp/hits.jsonl node tools/test/dark_hits.js
// why do survivors get hit by a slower 술래? one browser, fast-forward, logs context at every strike
const {chromium}=require('playwright');const S=+process.env.S,SPD=+process.env.SPD||.8,REPS=+process.env.REPS||6,OUT=process.env.OUT;const fs=require('fs');
(async()=>{const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:640,height:360}})).newPage();
await pg.addInitScript(()=>{try{localStorage.setItem('kk-tut','1')}catch(e){}});
await pg.addInitScript(()=>{const rp=performance.now.bind(performance),rd=Date.now.bind(Date),rRAF=window.requestAnimationFrame.bind(window);let warp=false,vBase=0,dBase=0,q=[];window.__vt=0;
  performance.now=()=>warp?window.__vt:rp();Date.now=()=>warp?dBase+(window.__vt-vBase):rd();
  window.requestAnimationFrame=cb=>{if(warp){q.push(cb);return 1}return rRAF(cb)};
  window.__warpOn=()=>{if(warp)return;const P=CanvasRenderingContext2D.prototype,nop=function(){};for(const m of ['fill','stroke','fillRect','strokeRect','clearRect','drawImage','fillText','strokeText','putImageData'])P[m]=nop;
    vBase=rp();window.__vt=vBase;dBase=rd();warp=true;const mc=new MessageChannel();
    mc.port1.onmessage=()=>{for(let k=0;k<12;k++){window.__vt+=1000/60;const cbs=q;q=[];for(const c of cbs){try{c(window.__vt)}catch(e){console.error(e)}}}mc.port2.postMessage(0)};mc.port2.postMessage(0)}});
await pg.goto(`http://127.0.0.1:8766/?test=1&server=ws://127.0.0.1:8799#zzht${S}${Math.floor(Math.random()*1e5)}`);await pg.waitForTimeout(1500);await pg.click('#joinBox .btn.primary');await pg.waitForTimeout(2000);
await pg.evaluate(n=>{for(let i=0;i<n;i++)hostAddBot()},S+1);await pg.waitForTimeout(1200);
await pg.evaluate(()=>{window.__hits=[];window.__tr={};
  // per-bot 3 s position/label history
  setInterval(()=>{if(!G.dk||G.ph!=="play")return;const t=Date.now();for(const [id,b] of BOTS){const g=fOf(id);if(!g)continue;const a=(window.__tr[id]=window.__tr[id]||[]);a.push({t,x:g.x,y:g.y,l:aiOf(b).lbl,act:!!(b.xt&&b.xt.act),blk:!!b.br.blk});while(a.length&&t-a[0].t>4000)a.shift()}},100);
  const orig=dkStrike;window.dkStrike=dkStrike=function(t,from,now,g,grab){try{const B=BOTS.get(t),K=fOf(from),tr=window.__tr[t]||[],kt=window.__tr[from]||[];
    let L=0;for(let i=1;i<tr.length;i++)if(tr[i].t>now-2000)L+=Math.hypot(tr[i].x-tr[i-1].x,tr[i].y-tr[i-1].y);
    const lbls={};for(const r of tr)if(r.t>now-2000)lbls[r.l]=(lbls[r.l]||0)+1;
    // when did the 술래 first come within 300 in the last 4 s
    let first=null;for(const r of kt){const v=tr.find(q=>Math.abs(q.t-r.t)<60);if(v&&Math.hypot(v.x-r.x,v.y-r.y)<300){first=now-r.t;break}}
    const blk=tr.filter(r=>r.t>now-2000&&r.blk).length;const actN=tr.filter(r=>r.t>now-2000&&r.act).length;
    window.__hits.push({grab:!!grab,lbl:B?aiOf(B).lbl:"?",lbls,moved2s:Math.round(L),blk2s:blk,act2s:actN,near300ms:first,hurt:!!G.dk.hu[t],kd0:tr.length?Math.round(Math.hypot(tr[0].x-(kt[0]||{}).x,tr[0].y-(kt[0]||{}).y)):null})}catch(e){}
    return orig.apply(this,arguments)}});
await pg.evaluate(()=>__warpOn());
for(let r=0;r<REPS;r++){try{
  await pg.waitForFunction(()=>{if(G.ph!=="free"&&isHost)hostToLobby();return G.ph==="free"},null,{timeout:30000,polling:200});
  await pg.evaluate(()=>{hostSelect("dark");hostOpt("dkk","r");hostStart()});
  await pg.waitForFunction(()=>G.dk&&G.ph==="play",null,{timeout:30000,polling:50});
  await pg.evaluate(([SPD,S])=>{DK.KSPD=SPD;const bots=[...others.keys()].filter(k=>k.startsWith("~"));G.dk.k=bots.slice(0,1);if(!G.out.includes(myPeer))G.out.push(myPeer);G.dk.need=Math.min(G.dk.g.length,Math.min(5,Math.max(2,Math.ceil(S*.8)+1)))},[SPD,S]);
  await pg.waitForFunction(()=>G.ph!=="play"||!G.dk,null,{timeout:240000,polling:250});
  const h=await pg.evaluate(()=>{const x=window.__hits;window.__hits=[];return x});for(const x of h)fs.appendFileSync(OUT,JSON.stringify(Object.assign({S,SPD},x))+"\n");
}catch(e){fs.appendFileSync(OUT,JSON.stringify({S,fail:String(e).slice(0,80)})+"\n")}}
await b.close()})();
