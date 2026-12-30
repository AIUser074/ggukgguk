// UI를 실제로 눌러 보는 테스트(PC 마우스 · 폰 탭): 게임 고르기→시작→결과→한 판 더/다른 게임, 메뉴, 캐릭터, 채팅 문구, 손님 화면. BASE/SRV로 라이브도 가능
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();let bad=0;const ok=(n,c,x)=>{if(!c)bad++;console.log(c?'✅':'❌',n,c||x===undefined?'':JSON.stringify(x))};
 for(const [d,o] of [['PC',{viewport:{width:1280,height:720}}],['폰',{viewport:{width:844,height:390},isMobile:true,hasTouch:true}]]){
  const U=(process.env.BASE||'http://127.0.0.1:8766/')+'?test=1'+(process.env.SRV===''?'':'&server='+(process.env.SRV||'ws://127.0.0.1:8799'))+'#zzuf'+Date.now()%1e7;
  const mk=async()=>{const p=await (await b.newContext(o)).newPage();p.setDefaultTimeout(6000);p.on('pageerror',e=>ok(d+' 에러',0,(e.stack||e.message).slice(0,200)));await p.addInitScript(()=>localStorage.setItem('kk-tut','1'));await p.goto(U);await p.waitForTimeout(1800);await hit(p,'#joinBox .btn.primary');await p.waitForTimeout(1500);return p};
  const hit=(p,s)=>d==='PC'?p.click(s):p.tap(s);
  const A=await mk(),B=await mk();
  await A.evaluate(()=>{for(let i=0;i<4;i++)hostAddBot()});await A.waitForTimeout(700);
  await hit(A,'#btnPanel');await A.waitForTimeout(300);await hit(A,'.gtabs button:has-text("싸움")');await hit(A,'.mode:visible:has-text("밀치기 섬"), .mode:visible >> nth=0');const sel=await A.evaluate(()=>G.sel);ok(d+' 게임 타일 선택',!!sel&&await A.evaluate(()=>!!document.querySelector('.mode.on')),sel);
  const vis=await A.evaluate(()=>{const r=document.querySelector('.pgo .btn.primary').getBoundingClientRect();return r.bottom<=innerHeight&&r.height>=48});ok(d+' 시작 버튼 항상 보임',vis);
  await hit(A,'.adv');await A.waitForTimeout(300);ok(d+' 설정 펼쳐도 시작 보임',await A.evaluate(()=>document.querySelector('.pgo .btn.primary').getBoundingClientRect().bottom<=innerHeight));
  await hit(A,'.pgo .btn.primary');await A.waitForTimeout(500);ok(d+' 시작됨·창 닫힘',await A.evaluate(()=>G.ph==='play'&&document.getElementById('panel').hidden));
  const end=()=>A.evaluate(()=>hostEnd(allPeers().map((q,i)=>({n:peerName(q),v:i+'초'})),'끝'));await A.waitForTimeout(3500);await end();await A.waitForTimeout(700);
  ok(d+' 시상대 3명',await A.evaluate(()=>document.querySelectorAll('.podium canvas').length===3));ok(d+' 손님은 버튼 없음·평가 있음',await B.evaluate(()=>document.querySelector('.resgo').hidden&&!document.querySelector('.fbrate').hidden));
  const r0=await A.evaluate(()=>[G.m,G.r]);await hit(A,'.resgo .btn >> nth=0');await A.waitForTimeout(500);ok(d+' 한 판 더',await A.evaluate(([m,r])=>G.m===m&&G.r>r&&G.ph==='play',r0));
  await A.waitForTimeout(3300);await end();await A.waitForTimeout(500);await hit(A,'.resgo .btn >> nth=1');await A.waitForTimeout(500);ok(d+' 다른 게임 → 고르기 창',await A.evaluate(()=>G.ph==='free'&&!document.getElementById('panel').hidden));
  await A.evaluate(()=>{hostSelect('soccer');hostStart();hostToLobby();uiDirty()});await A.waitForTimeout(500);await hit(A,'.gtabs button:has-text("최근")');ok(d+' 최근 탭',await A.evaluate(()=>[...document.querySelectorAll('#panel .modes')].filter(x=>x.offsetParent).length===1&&[...document.querySelectorAll('#panel .mode')].filter(x=>x.offsetParent).length>=2));
  await hit(A,'.gtabs button:has-text("모두")');const all=()=>A.evaluate(()=>[...document.querySelectorAll('#panel .mode')].filter(x=>x.offsetParent).length);const na=await all();ok(d+' 모두 탭 = 전체 게임',na>=55&&na===await A.evaluate(()=>new Set(MODE_GROUPS.flatMap(g=>g[1])).size),na);await A.locator('.mode:visible:has-text("피구")').scrollIntoViewIfNeeded();await hit(A,'.mode:visible:has-text("피구")');await A.waitForTimeout(400);ok(d+' 모두에서 골라도 자리 유지',await all()===na&&await A.evaluate(()=>G.sel==='dball'&&[...document.querySelectorAll('#panel .modes')].find(x=>x.offsetParent).scrollTop>0));await A.screenshot({path:`/tmp/shots/all_${d==='PC'?'pc':'ph'}.png`});
  await hit(A,'.gtabs button:has-text("싸움")');ok(d+' 다른 칸으로 돌아감',await all()<20);ok(d+' 고른 칸에만 표시',await A.evaluate(()=>[...document.querySelectorAll('.gtabs [aria-pressed="true"]')].map(b=>b.textContent).join('|')).then(x=>/^\S*\s*싸움\d*$/.test(x.trim())));await hit(A,'.gtabs button:has-text("모두")');
  await hit(A,'.pgo .dice');await A.waitForTimeout(500);ok(d+' 랜덤',await A.evaluate(()=>G.ph==='play'));await A.evaluate(()=>hostToLobby());
  await hit(B,'#btnPanel');await B.waitForTimeout(300);ok(d+' 손님 창: 시작 버튼 없음',await B.evaluate(()=>!document.querySelector('.pgo')&&!!document.querySelector('.mode')));await hit(B,'#panel .x');
  await hit(A,'#btnMe');await A.waitForTimeout(300);await hit(A,'#setBody .pk[title="펭귄"]');ok(d+' 캐릭터 바로 변경',await A.evaluate(()=>lookDec(me.hat).ani===12));await hit(A,'#settings .x');
  await hit(A,'#btnMore');ok(d+' 메뉴 타일',await A.evaluate(()=>document.querySelectorAll('.mtiles button').length>=7));await hit(A,'.mtiles button:has-text("소리 크기")');await A.waitForTimeout(200);ok(d+' 소리 설정',await A.evaluate(()=>document.querySelectorAll('#setBody input[type=range]').length>=3));await hit(A,'#settings .x');
  await A.evaluate(()=>openChat());await A.waitForTimeout(200);await hit(A,'.qc button >> nth=0');await A.waitForTimeout(700);ok(d+' 문구 채팅 전달',await B.evaluate(()=>/ㅋㅋ/.test(document.getElementById('log').textContent)));
  if(d==='PC'){await A.keyboard.press('Escape');ok('Esc = 메뉴',await A.evaluate(()=>!document.getElementById('more').hidden));await A.keyboard.press('Escape');ok('Esc 다시 = 닫힘',await A.evaluate(()=>!uiModalOpen()))}
  else ok('폰 버튼 그림',await A.evaluate(()=>[...document.querySelectorAll('#tpad .jp .pi,#tpad .gb .pi,#tpad .sv .pi')].length===3));
  await A.close();await B.close()}
 console.log(bad?'실패 '+bad:'전부 통과');await b.close();process.exit(bad?1:0)})()
