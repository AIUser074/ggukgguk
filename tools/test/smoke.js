const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();let errs=0;
for(const [m,o] of [["pc",{viewport:{width:1280,height:800}}],["mob",{viewport:{width:844,height:390},hasTouch:true,isMobile:true}]]){const pg=await (await b.newContext(o)).newPage();pg.on('pageerror',e=>{errs++;console.log("ERR",m,e.message)});
await pg.addInitScript(()=>{localStorage.setItem('kk-tut','1')});await pg.goto('http://localhost:8766/?test=1&server=ws://127.0.0.1:8799#zzsmoke');await pg.waitForTimeout(1500);await pg.click('#joinBox .btn.primary');await pg.waitForTimeout(2500);
console.log(m,"entered",await pg.evaluate(()=>entered),"career button",await pg.$('#btnCareer')!==null);await pg.screenshot({path:`/tmp/lobby_${m}.png`})}
console.log("errors",errs);await b.close()})();
