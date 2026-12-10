// Headless match runner: runs the career engine straight in Node (no browser), split across CPU cores.
// usage: node tools/simnode.js <job.js> [N=8] [S=9300] [--eng path/to/career_match.js] [--w workers] [--node]
//        [--from k] run match indices k..k+N-1 (to split one job across machines)   [--raw] print the results as JSON instead of reduce
//        node tools/simnode.js <job.js> --merge a.json b.json ...   -> reduce the concatenated raw results
// by default each worker runs the engine in headless Chromium (its newer V8 runs this engine ~1.4x faster than Node 22);
// --node runs it in plain Node instead (no browser needed). Tiny last-bit float differences between V8 versions mean the
// same seed can play out differently between the two, but each is deterministic on its own.
// a job file defines, in the engine's scope:
//   function perMatch(i, seed) -> JSON-able result for one match (build it with cmNew + cmStep, or use runMatch(cfg))
//   function reduce(results, N) -> string to print
"use strict";
const fs=require("fs"),path=require("path"),vm=require("vm"),os=require("os"),cp=require("child_process");
const ROOT=path.join(__dirname,"..");
function arg(k,d){const i=process.argv.indexOf(k);return i>0?process.argv[i+1]:d}
const pos=process.argv.slice(2).filter((a,i,arr)=>!a.startsWith("--")&&!(i>0&&arr[i-1].startsWith("--")));
const JOB=path.resolve(pos[0]),N=+(pos[1]||8),S=+(pos[2]||9300),FROM=+arg("--from",0),ENG=path.resolve(arg("--eng",path.join(ROOT,"js/career_match.js")));

// everything is compiled as one function scope: engine globals become closure locals, which V8 runs at full speed
// (a vm context makes every global lookup go through an interceptor — about 5x slower)
function source(){return ['const clamp=(v,a,b)=>v<a?a:v>b?b:v;let shakeUntil=0;const fx=[];function popup(){}',
    fs.readFileSync(ENG,"utf8"),fs.readFileSync(path.join(ROOT,"js/career_stats.js"),"utf8"),
    'function runMatch(cfg,maxSteps){const m=cmNew(cfg);let n=0;while(m.phase!=="end"&&n<(maxSteps||40000)){cmStep(1/60);n++}return m}',
    fs.readFileSync(JOB,"utf8"),'return {perMatch:typeof perMatch==="function"?perMatch:null,reduce:typeof reduce==="function"?reduce:null}'].join("\n;\n")}
function makeCtx(){return new Function("performance",source())({now:()=>Number(process.hrtime.bigint()/1000n)/1000})}

if(process.env.SIMNODE_WORKER){// worker: run its share of match indices
  const idx=JSON.parse(process.env.SIMNODE_WORKER);
  if(process.argv.includes("--node")){const ctx=makeCtx(),out=[];for(const i of idx){out.push([i,ctx.perMatch(i,S+i)]);process.send({prog:1})}process.send(out,()=>process.exit(0))}
  else (async()=>{const {chromium}=require(process.env.PW_PATH||"playwright");const b=await chromium.launch();const pg=await b.newPage();
    pg.on("pageerror",e=>console.error("page error:",e.message));
    await pg.evaluate(src=>{window.__ctx=new Function("performance",src)(performance)},source());const out=[];
    for(const i of idx){out.push([i,await pg.evaluate(([i,s])=>window.__ctx.perMatch(i,s),[i,S+i])]);process.send({prog:1})}
    await b.close();process.send(out,()=>process.exit(0))})().catch(e=>{console.error(e);process.exit(1)})}
else if(process.argv.includes("--merge")){const files=process.argv.slice(process.argv.indexOf("--merge")+1),R=[].concat(...files.map(f=>JSON.parse(fs.readFileSync(f,"utf8"))));console.log(makeCtx().reduce(R,R.length))}
else{
const W=Math.max(1,Math.min(+(arg("--w",os.cpus().length)),N)),parts=Array.from({length:W},()=>[]);
for(let i=FROM;i<FROM+N;i++)parts[i%W].push(i);
const t0=Date.now();let done=0,prog=0;const res=[];
for(const p of parts){const c=cp.fork(__filename,process.argv.slice(2),{env:{...process.env,SIMNODE_WORKER:JSON.stringify(p)}});
  c.on("message",m=>{if(m&&m.prog){prog++;if(process.env.SIMNODE_PROG)fs.writeFileSync(process.env.SIMNODE_PROG,`${prog}/${N} ${((Date.now()-t0)/1000).toFixed(0)}s`);return}for(const [i,r] of m)res[i]=r});
  c.on("exit",code=>{if(code)console.error("worker exited",code);if(++done===W){const R=res.filter(x=>x!==undefined);console.log(process.argv.includes("--raw")?JSON.stringify(R):makeCtx().reduce(R,R.length));if(process.env.SIMNODE_TIME)console.error(`(${N} matches, ${W} workers, ${((Date.now()-t0)/1000).toFixed(1)}s)`)}})}}
