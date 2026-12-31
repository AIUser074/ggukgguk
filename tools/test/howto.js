// picture rules: shown until everybody in the room has played that game 3 times (counts live on each device). needs the local server + relay
// usage: RP=8799 node tools/test/howto.js
const {chromium}=require("playwright");const w=ms=>new Promise(r=>setTimeout(r,ms)),BASE=process.env.BASE||"http://localhost:8766/",SRV=process.env.SRV??"ws://127.0.0.1:"+(process.env.RP||8799);
(async()=>{const b=await chromium.launch(),room="zzhw"+(Math.random()*1e5|0),er=[];let bad=0;const ok=(n,v,x)=>{if(!v)bad++;console.log(v?"✅":"❌",n,x??"")};
const open=async(ctx,name)=>{const p=await ctx.newPage();p.on("pageerror",e=>er.push(e.message));await p.goto(`${BASE}?test=1${SRV?"&server="+encodeURIComponent(SRV):""}#${room}`);await p.waitForFunction(()=>typeof enterRoom==="function"||typeof entered!=="undefined");return p};
const J=async(ctx,name)=>{const p=await open(ctx,name);await w(700);await p.evaluate(n=>{me.name=n;const b=[...document.querySelectorAll("#title button")].find(x=>/시작|입장|들어가기/.test(x.textContent));b.click()},name);await p.waitForFunction(()=>entered);await w(900);await p.evaluate(()=>{window.__c=0;const f=howTo;howTo=function(c){if(G.ph==="play"&&Date.now()<G.st&&G.hw!==0)window.__c++;return f(c)}});return p};
const cA=await b.newContext({viewport:{width:1280,height:720}}),cB=await b.newContext({viewport:{width:1280,height:720}}),cC=await b.newContext({viewport:{width:1280,height:720}});
const A=await J(cA,"가가");await A.waitForFunction(()=>isHost,{timeout:15000});await w(300);await A.evaluate(()=>hostAddBot());await A.waitForFunction(()=>allPeers().length===2);
const round=async(m,ps)=>{await A.evaluate(m=>{hostToLobby();hostSelect(m);hostStart()},m);await w(350);const c=await A.evaluate(()=>(G.st-Date.now()+350)/1000);for(const p of ps)await p.evaluate(()=>{window.__c=0});await w(600);const s=[];for(const p of ps)s.push(await p.evaluate(()=>window.__c>0));await A.waitForFunction(()=>Date.now()>G.st+500,{timeout:12000});await w(300);return{c:Math.round(c),s}};
const f=async(n,m,ps,c,s)=>{const r=await round(m,ps);ok(n,(c===7?r.c>=6:r.c===c)&&r.s.every(x=>x===s),JSON.stringify(r))};
await f("혼자 1판째: 그림 · 긴 카운트","cops",[A],7,true);await f("2판째: 그림 · 3초","cops",[A],3,true);await f("3판째: 그림 · 3초","cops",[A],3,true);await f("4판째: 그림 없음","cops",[A],3,false);
await f("다른 게임은 따로 셈","gems",[A],7,true);
const B=await J(cB,"나나");await f("처음 온 친구가 있으면 둘 다 그림","cops",[A,B],7,true);await f("친구 2판째","cops",[A,B],3,true);
await B.reload();await w(900);await B.close();const B2=await J(cB,"나나");await w(500);ok("새로고침해도 횟수 유지",(await B2.evaluate(()=>howMine()))[5]==="2");
await f("친구 3판째","cops",[A,B2],3,true);await f("모두 3번 이상: 둘 다 그림 없음","cops",[A,B2],3,false);
await f("왕문어도 같은 규칙","octo",[A,B2],7,true);
// late: joins in the middle of a round
const C=await J(cC,"다다");ok("중간에 들어온 판은 안 셈",!(+((await C.evaluate(()=>howMine()))||"")[15]));
await f("새 친구 오면 다시 그림","cops",[A,B2,C],7,true);await C.close();await w(2500);await f("새 친구가 나가면 그림 없음","cops",[A,B2],3,false);
console.log(er.join()||"에러 없음",bad?bad+"개 실패":"전부 통과");await b.close()})()
