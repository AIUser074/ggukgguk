// 게임 성적표를 터미널에서: LOG_KEY=... node tools/review/score.js [일수=30]   (로그 사이트와 같은 계산, 아이 이름은 안 나옴)
// 이미 받은 기록으로: FILE=/tmp/logs.json node tools/review/score.js
const fs=require('fs'),path=require('path'),ROOT=path.join(__dirname,'../..'),src=fs.readFileSync(path.join(ROOT,'logdash.js'),'utf8');
const {gameScore}=require(path.join(ROOT,'gamescore.js')),cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
globalThis.window={kkMyNames:()=>new Set((process.env.ME||'민,민이').split(','))};
const D=new Function('$',cut('const REAL_FROM','const PAL=')+cut('const rBot=','\n')+'\n'+cut('function prep(','const inDay=')+cut('const MENU=','const VD=')+';return{prep,MN,MENU}')(()=>({value:''}));
(async()=>{const days=+process.argv[2]||30,since=Date.now()-days*864e5;let rows;
  if(process.env.FILE)rows=JSON.parse(fs.readFileSync(process.env.FILE));
  else{if(!process.env.LOG_KEY)throw new Error('LOG_KEY 필요');const r=await fetch(`https://ggukgguk-relay.jungmin4425.workers.dev/logs?key=${encodeURIComponent(process.env.LOG_KEY)}&since=${since}&limit=100000`);if(!r.ok)throw new Error('기록 서버 '+r.status);rows=await r.json()}
  rows=rows.map(x=>({...x,ts:+x.ts,data:typeof x.data==='string'?JSON.parse(x.data):x.data||{}})).filter(x=>x.ts>=since);
  const P=D.prep(rows),V={drop:'제거 검토',fix:'개선',hold:'자료 부족',keep:'유지'},p=v=>v==null?'-':Math.round(v)+'%';
  console.log(`${days}일 · 판 ${P.G.length}`);for(const x of gameScore(P.G,D.MENU.filter(m=>m!=='party'&&m!=='sqs')))if(x.m!=='glass')console.log([V[x.verdict],x.score,x.m,D.MN[x.m]||'','아이 '+x.kids,'판 '+x.n,'다시찾음 '+p(x.ret)+'/'+x.could,'바로다시 '+p(x.again),'완주 '+p(x.fin)].join('\t'))})().catch(e=>{console.error(e.message);process.exit(1)});
