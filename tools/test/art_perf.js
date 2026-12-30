// 캐릭터 10명 그리는 시간(ms/프레임, 화면 배율 1·1.5). 로컬 서버(8766) 필요.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch(),p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
 await p.goto((process.env.BASE||'http://127.0.0.1:8766/')+'?test=1');await p.waitForTimeout(1500);
 for(const z of [1,1.5])console.log('배율',z,await p.evaluate(z=>{const c=document.createElement('canvas');c.width=1280*z;c.height=720*z;const g=c.getContext('2d');g.scale(z,z);
  const run=()=>{const t0=performance.now();for(let k=0;k<400;k++){for(let i=0;i<10;i++)drawChar(g,{x:60+i*110,y:300,f:1,s:'ok',moving:i%2,color:COLORS[i],hat:i+1+100*i+(i%2?1e4*3:0)+1e6*(i%6)+1e8*(i*3),eye:i%9,name:'a'+i,noLabel:true},k/60)}g.getImageData(0,0,1,1);return +((performance.now()-t0)/400).toFixed(2)};run();return run()},z));
 await b.close()})()
