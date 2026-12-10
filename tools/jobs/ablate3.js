// does each old tactic setting change what it claims to? neutral team with one setting changed vs plain neutral, 40 matches each,
// same seeds for every variant (common random numbers), style metrics + z-scores against the unchanged baseline
const AB_N=40,N1=()=>Object.assign({},CTAC_DEF,{tempo:1,pas:1,chan:1,runs:1,cross:1,shoot:1,press:1,line:1,width:1,mark:0,trans:1,combo:1,screen:0,dbl:1});
const AB_SKIP={state:1,mark:1,crt:1,crp:1,side:1,fin:1,xdef:1,tkl:1,crea:1,gkd:1};
const VARS=(()=>{const b=N1(),out=[["base",-1]];for(const k in CTAC_KEYS){if(AB_SKIP[k])continue;const n=CTAC_KEYS[k][1].length;for(let v=0;v<n;v++)if(v!==(b[k]??0))out.push([k,v])}return out})();
function perMatch(idx){const [k,v]=VARS[Math.floor(idx/AB_N)],i=idx%AB_N,ta=N1();if(k!=="base")ta[k]=v;
  const A={name:"V",color:"#fff",phil:"pulse",tac:ta,shape:CSHAPES["2-2-2"],lv:75,flat:75},B={name:"N",color:"#000",phil:"pulse",tac:N1(),shape:CSHAPES["2-2-2"],lv:75,flat:75},sw=i%2;
  const m=runMatch({seed:1200+i*17,rec:true,me:null,teams:sw?[B,A]:[A,B]});const a=sw?1:0,o=1-a;
  const r={k,v,gf:m.score[a],ga:m.score[o],pts:m.score[a]>m.score[o]?3:m.score[a]===m.score[o]?1:0,xg:0,oxg:0,sh:0,osh:0,g:0,t:0,l:0,c:0,ok:0,np:0,rcH:0,rc:0,tk:0,fl:0,poss:0,bu:0,hi:0,lo:0,wid:0};
  for(const e of m.log){if(e.type==="kick"&&e.tm===a){if(e.k==="s"){r.sh++;r.xg+=e.xg||0}else{r.np++;if(e.k==="g")r.g++;else if(e.k==="t")r.t++;else if(e.k==="l")r.l++;else if(e.k==="c")r.c++;if(e.res==="ok")r.ok++}}
    if(e.type==="kick"&&e.tm===o&&e.k==="s"){r.osh++;r.oxg+=e.xg||0}
    if(e.type==="recov"&&e.tm===a){r.rc++;if(cU(a,e.x)>.5)r.rcH++}if(e.type==="tackle"&&e.tm===a)r.tk++;if(e.type==="foul"&&e.tm===a)r.fl++}
  const I=[];m.ps.forEach((p,j)=>{if(p.t===a&&!p.gk)I.push(j)});let own=0,tot=0,nd=0,na=0,bu=0,hi=0,lo=0,wid=0;
  for(const row of m.smp){if(!row[5])continue;bu+=cU(a,row[1]);tot++;const ow=row[4]>=0?Math.floor(row[4]/10):-1;if(ow===a)own++;
    const us=I.map(j=>cU(a,row[6+2*j])),ys=I.map(j=>row[7+2*j]);
    if(ow===o){nd++;lo+=Math.min(...us);hi+=us.reduce((s,x)=>s+x,0)/us.length}
    if(ow===a){na++;const my=ys.reduce((s,x)=>s+x,0)/ys.length;wid+=Math.sqrt(ys.reduce((s,y)=>s+(y-my)*(y-my),0)/ys.length)/40}}
  const ownO=m.smp.filter(row=>row[5]&&row[4]>=0&&Math.floor(row[4]/10)===o).length;
  r.poss=own/Math.max(1,own+ownO);r.bu=bu/Math.max(1,tot);r.hi=hi/Math.max(1,nd);r.lo=lo/Math.max(1,nd);r.wid=wid/Math.max(1,na);r.cmp=r.np?r.ok/r.np:0;return r}
const AB_M=[["pts","승점",0],["gf","득",2],["ga","실",2],["xg","xG",2],["oxg","상대xG",2],["sh","슛",1],["osh","상대슛",1],["poss","점유",2,1],["bu","공위치",2],["hi","수비시 팀높이",2],["lo","수비라인",2],["wid","공격 폭(m)",1],["g","짧은패스",0],["t","스루",1],["l","롱",1],["c","크로스",1],["cmp","패스성공",2,1],["rcH","상대진영 탈취",1],["rc","탈취",1],["tk","태클",1],["fl","파울",2]];
function reduce(R){const st=(a,k)=>{const n=a.length,mu=a.reduce((s,x)=>s+x[k],0)/n,vr=a.reduce((s,x)=>s+(x[k]-mu)**2,0)/Math.max(1,n-1);return [mu,vr,n]};
  const base=R.filter(r=>r.k==="base"),keys=[...new Set(R.filter(r=>r.k!=="base").map(r=>r.k+"="+r.v))],out=[];
  out.push("기준: "+AB_M.map(([k,n,d,p])=>`${n} ${p?(st(base,k)[0]*100).toFixed(0)+"%":st(base,k)[0].toFixed(d)}`).join(" · "));
  for(const kv of keys){const [k,v]=kv.split("="),a=R.filter(r=>r.k===k&&r.v==+v);if(!a.length)continue;const parts=[];let mx=0;
    for(const [mk,n,d,p] of AB_M){const [m1,v1,n1]=st(a,mk),[m0,v0,n0]=st(base,mk),z=(m1-m0)/Math.sqrt(v1/n1+v0/n0+1e-9);if(Math.abs(z)>=2.5){parts.push(`${n} ${p?((m1-m0)*100>0?"+":"")+((m1-m0)*100).toFixed(0)+"%p":((m1-m0)>0?"+":"")+(m1-m0).toFixed(d)}${Math.abs(z)>=4?"!":""}`);mx=Math.max(mx,Math.abs(z))}}
    out.push(`${(CTAC_KEYS[k][0]+": "+CTAC_KEYS[k][1][+v]).padEnd(26)} [${a.length}] ${parts.length?parts.join(", "):"— 유의미한 변화 없음"}`)}
  return out.join("\n")}
