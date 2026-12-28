// 주간 랭킹 API 확인. API=http://127.0.0.1:8799 node tools/test/board_api.js  (전부 t=1 테스트 보드라 진짜 랭킹에 안 섞임)
const A=process.env.API||"http://127.0.0.1:8799",wk=Math.floor((Date.now()/864e5+9/24+3)/7),K=`${wk}.0.z${Date.now().toString(36).slice(-6)}`;
const gh=ms=>"AbC1".repeat(Math.round(ms/100)),post=(o)=>fetch(A+"/score",{method:"POST",body:JSON.stringify({g:"race",k:K,t:1,c:"#ff0000",...o})}).then(async r=>[r.status,await r.json()]);
const dev=i=>"testdevice"+String(i).padStart(4,"0");let bad=0;const ok=(n,c,x)=>{if(!c)bad++;console.log(c?"✅":"❌",n,c?"":JSON.stringify(x))};
(async()=>{let r;
 r=await post({d:dev(1),n:"하나",ms:20000,gh:gh(20000)});ok("첫 기록 저장",r[0]===200&&r[1].best&&r[1].me.r===1,r);
 r=await post({d:dev(1),n:"하나",ms:25000,gh:gh(25000)});ok("느린 기록은 무시",!r[1].best&&r[1].me.ms===20000,r);
 r=await post({d:dev(1),n:"하나",ms:18000,gh:gh(18000)});ok("빨라지면 갱신, 한 줄만",r[1].best&&r[1].total===1&&r[1].top[0].ms===18000,r);
 for(let i=2;i<=12;i++)await post({d:dev(i),n:"친구"+i,ms:17000+i*100,gh:gh(17000+i*100)});
 r=await fetch(`${A}/board?g=race&k=${K}&t=1&d=${dev(12)}`).then(r=>r.json());ok("TOP 10·전체 수·순서",r.top.length===10&&r.total===12&&r.top.every((x,i,a)=>!i||a[i-1].ms<=x.ms),r);ok("10등 밖 내 순위",r.me&&r.me.r===12,r.me);ok("기기 번호 안 새어 나감",!JSON.stringify(r).includes("testdevice"));
 r=await fetch(`${A}/ghost?g=race&k=${K}&t=1`).then(r=>r.json());ok("1등 유령",r.ms===17200&&r.gh.length===172*4,r.ms);
 r=await fetch(`${A}/board?g=race&k=${K}`).then(r=>r.json());ok("테스트가 진짜 보드에 안 섞임",r.total===0,r);
 ok("너무 빠른 기록 거절",(await post({d:dev(20),n:"x",ms:3000,gh:gh(3000)}))[0]===400);ok("경로 길이 안 맞으면 거절",(await post({d:dev(20),n:"x",ms:15000,gh:gh(5000)}))[0]===400);
 ok("지난주 코스 거절",(await post({d:dev(20),k:`${wk-1}.0.abc`,n:"x",ms:15000,gh:gh(15000)}))[0]===409);ok("이상한 키 거절",(await post({d:dev(20),k:"'; DROP",n:"x",ms:15000,gh:gh(15000)}))[0]===400);
 r=await post({d:dev(21),n:"<b>씨발</b>아이디아이디아이디아이디",ms:16000,gh:gh(16000)});ok("이름 정리",r[0]===200&&!/[<>]/.test(r[1].top[0].n)&&r[1].top[0].n.length<=16&&!r[1].top[0].n.includes("씨발"),r[1].top&&r[1].top[0]);
 console.log(bad?`실패 ${bad}`:"전부 통과");process.exit(bad?1:0)})()
