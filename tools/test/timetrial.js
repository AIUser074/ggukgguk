// 기록 도전 e2e: 시작·타이머·완주·신기록·유령·재도전·맵 탭·두 명·랭킹 카드. 로컬 서버(8766)·릴레이(8799) 필요 (랭킹은 테스트 보드)
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch(),er=[];let bad=0;const ok=(n,c,x)=>{if(!c)bad++;console.log(c?'✅':'❌',n,c?'':JSON.stringify(x))};
 const U=(process.env.BASE||'http://127.0.0.1:8766/')+'?test=1'+(process.env.SRV===''?'':'&server='+(process.env.SRV||'ws://127.0.0.1:8799'))+'#zztt'+Date.now()%1e6;
 const mk=async(o)=>{const c=await b.newContext(o);const pg=await c.newPage();pg.on('pageerror',e=>er.push(e.message));await pg.addInitScript(()=>{try{localStorage.setItem('kk-tut','1')}catch(e){}});await pg.goto(U);await pg.waitForTimeout(1500);await pg.click('#joinBox .btn.primary');await pg.waitForTimeout(1500);return pg};
 const A=await mk({viewport:{width:1280,height:720}}),B=await mk({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
 await A.evaluate(()=>hostAddBot());await A.waitForTimeout(500);await A.evaluate(()=>{hostSelect('tt');hostStart()});
 for(const p of [A,B])await p.waitForFunction(()=>G.m==='tt'&&playing(),null,{timeout:15000});await A.waitForTimeout(500);
 // run the real course: teleport from step to step (a stand-in for a player), real clock, real finish
 const run=(pg,gap)=>pg.evaluate(async gap=>{const w=ms=>new Promise(r=>setTimeout(r,ms));keys.right=true;await w(120);keys.right=false;const L=TT.a.plats.filter(p=>!p.side);for(const p of L.slice(1)){me.x=(p.cx??p.x)+p.w/2-PW/2;me.y=p.y-PH-2;me.vx=me.vy=0;await w(gap)}await w(300);return{t:TT.t,done:TT.done,res:TT.res}},gap);
 const s0=await A.evaluate(()=>[TT.t,TT.on,TT.key]),k1=await B.evaluate(()=>TT.key);ok('움직이기 전 0초, 두 명 같은 코스',s0[0]===0&&!s0[1]&&s0[2]===k1,[s0,k1]);
 await A.screenshot({path:'/tmp/shots/tt_start_pc.png'});await B.screenshot({path:'/tmp/shots/tt_start_mo.png'});
 let r=await run(A,420);ok('완주·첫 기록',r.done&&r.res&&r.res.best&&r.res.ms>7000,r);await A.waitForTimeout(1500);
 ok('랭킹 카드·내 순위',await A.evaluate(()=>TT.card&&TT.brd[TT.key].me&&TT.brd[TT.key].me.ms===ttMine[TT.key].ms&&document.querySelectorAll('#ttC li').length>=1),await A.evaluate(()=>TT.brd[TT.key]));await A.screenshot({path:'/tmp/shots/tt_card_pc.png'});
 await A.keyboard.press('KeyR');await A.waitForTimeout(300);ok('R = 바로 재도전',await A.evaluate(()=>!TT.card&&TT.t===0&&!TT.on&&me.y>3000));
 const ph=await A.evaluate(()=>{const p=TT.a.plats.find(p=>p.mv);return p?Math.abs(p.cx-(p.bx+Math.sin(p.ph)*p.ax))<.01:true});ok('움직이는 발판도 처음 위치',ph);
 r=await run(A,520);ok('느린 판은 신기록 아님',r.done&&!r.res.best,r.res);await A.waitForTimeout(900);
 await B.evaluate(()=>ttLoad(true));await B.waitForTimeout(900);const g=B.evaluate(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));keys.left=true;await w(200);keys.left=false;const L=TT.a.plats.filter(p=>!p.side);for(const p of L.slice(1,8)){me.x=(p.cx??p.x)+p.w/2-PW/2;me.y=p.y-PH-2;me.vx=me.vy=0;await w(420)}});
 await B.waitForTimeout(2400);await B.screenshot({path:'/tmp/shots/tt_ghost_mo.png'});ok('B 화면에 1등 유령',await B.evaluate(()=>{const f=TT.top[TT.key];return !!(f&&f.gh&&!f.me&&ttAt(f.gh,TT.t))}));await g;
 await B.evaluate(()=>ttReset());r=await run(B,330);ok('B 완주',r.done&&r.res.best,r.res);await B.waitForTimeout(1500);await A.evaluate(()=>ttLoad(true));await A.waitForTimeout(800);ok('더 빠른 B가 A보다 위',await B.evaluate(()=>TT.brd[TT.key].me.r)<await A.evaluate(()=>TT.brd[TT.key].me.r),await B.evaluate(()=>TT.brd[TT.key]));await B.screenshot({path:'/tmp/shots/tt_card_mo.png'});
 // pads + tabs on the phone
 await B.locator('#ttC .ttg').tap();await B.waitForTimeout(300);ok('폰: 다시 버튼',await B.evaluate(()=>!TT.card&&TT.t===0));
 const box=await B.locator('#cv').boundingBox();await B.touchscreen.tap(box.x+(14+70*2+31)/1280*box.width,box.y+(14+31)/720*box.height);await B.waitForTimeout(500);ok('폰: 맵 탭 → 정글',await B.evaluate(()=>TT.th===2&&raceTheme()===2),await B.evaluate(()=>TT.th));ok('A는 자기 맵 그대로',await A.evaluate(()=>TT.th===0));
 await A.evaluate(()=>ttCard(false));await A.keyboard.press('Digit4');await A.waitForTimeout(400);ok('PC: 4번 = 공장',await A.evaluate(()=>TT.th===3));await A.screenshot({path:'/tmp/shots/tt_fac_pc.png'});
 const all=await A.evaluate(()=>[0,1,2,3,4,5].map(i=>{const c=ttCourse(i),L=c.a.plats;return[c.key,L.length,!!route(L[0],L[L.length-1],L)]}));ok('코스 6개 전부 길 있음',all.every(x=>x[2]),all);
 await A.reload();await A.waitForTimeout(1500);await A.click('#joinBox .btn.primary');await A.waitForTimeout(4000);ok('새로고침해도 내 기록 남음',await A.evaluate(()=>Object.keys(ttMine).length>=1));
 await B.evaluate(()=>{if(isHost)hostToLobby()});await A.evaluate(()=>{if(isHost)hostToLobby()});await A.waitForTimeout(1200);const h=await A.evaluate(()=>isHost)?A:B;await h.evaluate(()=>{hostSelect('race');hostStart()});await h.waitForTimeout(4500);ok('끝내고 빨리 오르기 정상',await h.evaluate(()=>G.m==='race'&&MAPS.race.length>10&&!TT.card&&ITEMS.length>0));
 ok('JS 에러 없음',!er.length,er);console.log(bad?'실패 '+bad:'전부 통과');await b.close();process.exit(bad?1:0)})()
