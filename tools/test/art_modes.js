// 모든 게임을 봇 5명과 몇 초씩 켜서 스크린샷 + 에러 확인. PART=0/2 처럼 나눠 돌리기, MODES=race,dark 로 고르기
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch(),[a,n]=(process.env.PART||'0/1').split('/').map(Number),er=[];let cur='';
 const p=await (await b.newContext({viewport:{width:960,height:540}})).newPage();p.on('pageerror',e=>{const s=cur+': '+(e.stack||e.message).slice(0,220);if(!er.includes(s))er.push(s)});
 await p.addInitScript(()=>{try{localStorage.setItem('kk-tut','1');localStorage.setItem('kk-look',JSON.stringify({hat:0,face:0,fit:0,back:0,ani:3}))}catch(e){}});
 await p.goto('http://127.0.0.1:8766/?test=1&server=ws://127.0.0.1:8799#zzart'+a+Date.now()%1e6);await p.waitForTimeout(1500);await p.click('#joinBox .btn.primary');await p.waitForTimeout(1500);
 await p.evaluate(()=>{for(let i=0;i<5;i++)hostAddBot()});await p.waitForTimeout(800);
 let ms=await p.evaluate(()=>Object.keys(MODES).filter(m=>m!=='party'&&m!=='random'));if(process.env.MODES)ms=process.env.MODES.split(',');ms=ms.filter((_,i)=>i%n===a);
 for(const m of ms){cur=m;try{await p.evaluate(m=>{hostToLobby();hostSelect(m);hostStart()},m);await p.waitForFunction(m=>G.m===m&&playing(),m,{timeout:12000});await p.waitForTimeout(+process.env.WAIT||5000);await p.screenshot({path:`/tmp/shots/am_${m}.png`})}catch(e){console.log(m,'못 켬',e.message.slice(0,60))}}
 console.log('게임',ms.length,'에러',er.length?er.join('\n'):0);await b.close()})()
