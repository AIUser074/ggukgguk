// Plays whole rounds of the given modes with bots and reports whether each one ends cleanly.
// usage: MODES=mole,frz node tools/test/modes_auto.js   (BOTS=3, LIMIT=200 seconds, SHOT=8 seconds into play, PAR=6 at once)
// needs the local server (serve.sh) and the local relay (wrangler dev --port 8799)
const {chromium}=require('playwright');
const MODES=(process.env.MODES||"").split(",").filter(Boolean),BOTS=+(process.env.BOTS||3),LIMIT=+(process.env.LIMIT||200),SHOT=+(process.env.SHOT||8),PAR=+(process.env.PAR||6);
const BASE=process.env.BASE||"http://localhost:8766/",SRV=process.env.SRV??"ws://127.0.0.1:8799";
(async()=>{const b=await chromium.launch();const out=[];let i=0;
  async function one(m){const ctx=await b.newContext({viewport:{width:1280,height:720}});const pg=await ctx.newPage();const errs=[];
    pg.on('pageerror',e=>errs.push(e.message));pg.on('console',c=>{if(c.type()==="error"&&!/WebSocket|net::|favicon|Failed to load/.test(c.text()))errs.push("console: "+c.text())});
    await pg.addInitScript(()=>{localStorage.setItem('kk-tut','1');localStorage.setItem('kk-name','테스트')});
    const room="zza"+m.slice(0,4)+Math.floor(Math.random()*1e4);
    await pg.goto(`${BASE}?test=1&server=${SRV}#${room}`);await pg.waitForTimeout(1500);await pg.click('#joinBox .btn.primary');await pg.waitForTimeout(2500);
    await pg.evaluate(n=>{for(let k=0;k<n;k++)hostAddBot()},BOTS);await pg.waitForTimeout(800);
    const ok=await pg.evaluate(m=>{if(!MODES[m])return "no mode";hostSelect(m);hostStart();return G.m},m);
    const t0=Date.now();let shot=false,res=null,ph="";
    while(Date.now()-t0<LIMIT*1000){await pg.waitForTimeout(1000);
      const st=await pg.evaluate(()=>({ph:G.ph,m:G.m,el:G.st?(Date.now()-G.st)/1000:0,res:G.res}));ph=st.ph;
      if(!shot&&st.ph==="play"&&st.el>=SHOT){shot=true;await pg.screenshot({path:`/tmp/shots/auto_${m}.png`})}
      if(st.ph==="end"){res=st.res;break}}
    const dur=((Date.now()-t0)/1000).toFixed(0);
    const r={m,start:ok,ended:!!res,sec:+dur,title:res&&res.t,top:res&&res.l&&res.l.slice(0,4).map(x=>x.n+":"+x.v).join(" / "),errs:[...new Set(errs)].slice(0,5)};
    console.log(JSON.stringify(r));out.push(r);await ctx.close()}
  const q=MODES.slice();await Promise.all(Array.from({length:Math.min(PAR,q.length)},async()=>{while(q.length)await one(q.shift())}));
  const bad=out.filter(r=>!r.ended||r.errs.length);console.log(`\n${out.length-bad.length}/${out.length} ok`);await b.close();process.exit(bad.length?1:0)})();
