// one change at a time: a neutral team with exactly one tactic setting changed plays the plain neutral team (60 matches each, sides
// swapped every other match, same seeds). shows which settings cost more than they give
const ABL_N=60,N1=()=>Object.assign({},CTAC_DEF,{tempo:1,pas:1,chan:1,runs:1,cross:1,shoot:1,press:1,line:1,width:1,mark:0,trans:1,combo:1,screen:0,dbl:1});
const VARS=(()=>{const b=N1(),out=[];for(const k in CTAC_KEYS){if(k==="state")continue;const n=CTAC_KEYS[k][1].length;for(let v=0;v<n;v++)if(v!==(b[k]??0))out.push([k,v])}return out})();
function perMatch(idx){const [k,v]=VARS[Math.floor(idx/ABL_N)],i=idx%ABL_N,ta=N1();ta[k]=v;const A={name:"V",color:"#fff",phil:"pulse",tac:ta,shape:CSHAPES["2-2-2"],lv:75,flat:75},B={name:"N",color:"#000",phil:"pulse",tac:N1(),shape:CSHAPES["2-2-2"],lv:75,flat:75},sw=i%2;
  const m=runMatch({seed:1200+i*17,rec:false,me:null,teams:sw?[B,A]:[A,B]});const a=sw?1:0;return {k,v,gf:m.score[a],ga:m.score[1-a]}}
function reduce(R){const g={};for(const r of R){const key=r.k+"="+r.v;const x=g[key]||(g[key]={k:r.k,v:r.v,n:0,p:0,q:0,gf:0,ga:0});x.n++;x.gf+=r.gf;x.ga+=r.ga;x.p+=r.gf>r.ga?3:r.gf===r.ga?1:0;x.q+=r.ga>r.gf?3:r.gf===r.ga?1:0}
  return Object.values(g).sort((a,b)=>(b.p-b.q)-(a.p-a.q)).map(x=>`${CTAC_KEYS[x.k][0]}: ${CTAC_KEYS[x.k][1][x.v]}`.padEnd(28)+` 승점 ${x.p}:${x.q} (차 ${x.p-x.q>0?"+":""}${x.p-x.q})  득 ${(x.gf/x.n).toFixed(2)} 실 ${(x.ga/x.n).toFixed(2)}  (${x.n}경기)`).join("\n")}
