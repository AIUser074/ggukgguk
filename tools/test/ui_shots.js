// UI 화면 전부 찍기(PC·폰) + 누르는 것 크기 검사. 로컬 서버·릴레이 필요. /tmp/shots/ui_<pc|mo>_<화면>.png
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
 for(const [d,o] of [['pc',{viewport:{width:1280,height:720}}],['mo',{viewport:{width:844,height:390},isMobile:true,hasTouch:true}]]){const p=await (await b.newContext(o)).newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>console.log('ERR',d,(e.stack||e.message).slice(0,200)));
  const small=async n=>{const r=await p.evaluate(min=>{const o={};for(const e of document.querySelectorAll('button,input,[role=tab],select')){const r=e.getBoundingClientRect();if(!r.width||getComputedStyle(e).visibility==='hidden')continue;const t=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);if(!t||!(e.contains(t)||t.contains(e)))continue;if((e.type==='range'?0:1)&&Math.min(r.width,r.height)<min){const k=(e.textContent||e.getAttribute('aria-label')||e.className).trim().slice(0,14)+' '+Math.round(r.width)+'x'+Math.round(r.height);o[k]=1}}return Object.keys(o)},d==='mo'?44:40);if(r.length)console.log(d,n,'작음:',r.slice(0,14).join(' | '))};
  const S=async(n,f)=>{try{if(f)await f();await p.waitForTimeout(450);await p.screenshot({path:`/tmp/shots/ui_${d}_${n}.png`});await small(n)}catch(e){console.log(d,n,'실패',e.message.split('\n')[0])}};
  await p.goto('http://127.0.0.1:8766/?test=1&server=ws://127.0.0.1:8799');await p.waitForTimeout(1600);await S('title');await S('rooms',()=>p.click('#joinBox .btn.primary'));
  await S('make',()=>p.evaluate(()=>showRooms('make')));
  await p.goto('http://127.0.0.1:8766/?test=1&server=ws://127.0.0.1:8799#zzui'+d+Date.now()%1e6);await p.reload();await p.waitForTimeout(1600);await p.click('#joinBox .btn.primary');await S('tut',()=>p.waitForTimeout(1200));await p.evaluate(()=>{endTutorial(false);for(let i=0;i<3;i++)hostAddBot()});await S('lobby',()=>p.waitForTimeout(800));
  await S('games',()=>p.evaluate(()=>uiTogglePanel()));await S('adv',()=>p.evaluate(()=>{showAdv=true;hostSelect('race');uiDirty();panelKey='';renderPanel()}));await S('people',()=>p.evaluate(()=>{showAdv=false;pSetTab('people')}));await S('room',()=>p.evaluate(()=>pSetTab('room')));
  await S('keys',()=>p.evaluate(()=>openSettings('keys')));await S('sound',()=>p.evaluate(()=>openSettings('etc')));await S('menu',()=>p.evaluate(()=>openMore()));
  await S('look',()=>p.evaluate(()=>openSettings('char')));
  await p.evaluate(()=>closeModals());await S('fb',()=>p.evaluate(()=>openFeedback()));await p.keyboard.press('Escape');
  await p.evaluate(()=>{closeModals();const x=document.querySelector('.fb-x,.modal:not([hidden]) .x');if(x)x.click();hostSelect('sumo');hostStart()});await S('play',()=>p.waitForTimeout(5200));
  await S('chat',()=>p.evaluate(()=>openChat()));await p.evaluate(()=>closeChat());
  await S('result',()=>p.evaluate(()=>{hostEnd(allPeers().map((q,i)=>({n:peerName(q),v:i?i+'초':'생존!'})),'🥊 '+peerName(allPeers()[0])+' 우승!')}));await p.close()}
 await b.close()})()
