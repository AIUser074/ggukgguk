// 괴물 집 탈출 술래 그림: 상태별(서기·걷기·왼쪽·때리기·어지러움) + 게임 크기 + 일반 캐릭터 비교 → /tmp/shots/boss.png (로컬 서버 필요)
const {chromium}=require('playwright'),fs=require('fs');(async()=>{const b=await chromium.launch(),p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));await p.goto('http://127.0.0.1:8766/?test=1');await p.waitForTimeout(1500);
 const u=await p.evaluate(()=>{const c=document.createElement('canvas');c.width=1500;c.height=560;const g=c.getContext('2d');g.fillStyle='#cfc6dc';g.fillRect(0,0,1500,280);g.fillStyle='#2a2440';g.fillRect(0,280,1500,280);
  const base={x:0,y:0,f:1,s:'ok',color:'#7ad05a',hat:0,eye:0,name:'',og:1,sp:-1e9,boss:1,noLabel:1,noSh:1,peer:'x'};const V=[{},{moving:true},{f:-1},{sp:60,sh2:[0,60]},{s:'tumble'}];
  for(const r of[0,1])V.forEach((v,i)=>{g.save();g.translate(130+i*240,170+r*280);g.scale(3,3);drawChar(g,{...base,...v,x:-23,y:-26},1.3);g.restore()});
  for(const r of[0,1]){g.save();g.translate(1300,120+r*280);g.scale(1.45,1.45);drawChar(g,{...base,x:-23,y:-26},1.3);g.restore();g.save();g.translate(1400,130+r*280);drawChar(g,{...base,boss:0,x:-23,y:-26},1.3);g.restore()}return c.toDataURL()});
 fs.writeFileSync('/tmp/shots/boss.png',Buffer.from(u.split(',')[1],'base64'));await b.close()})()
