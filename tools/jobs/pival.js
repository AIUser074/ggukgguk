// player instructions: set one instruction on one slot (2-1-2-1 shape: 0,1 df  2 DM  3,4 wg  5 fw) and measure that player against the
// same slot with no instruction, 40 matches each (same seeds)
const PV_N=40,N1=()=>Object.assign({},CTAC_DEF,{tempo:1,pas:1,chan:1,runs:1,cross:1,shoot:1,press:1,line:1,width:1,mark:0,trans:1,combo:1,screen:0,dbl:1});
const PVARS=[["none",0,0],["none",0,2],["none",0,3],["none",0,5],["wd",1,3],["wd",2,3],["ci",1,3],["ci",2,3],["ov",1,0],["ov",2,0],["hu",1,5],["cd",1,2],["cd",2,2],["mt",1,0],["mt",2,0],["mk",2,2],["rk",1,2],["rk",2,2],["gp",1,3],["gp",2,3]];
function perMatch(idx){const [k,v,slot]=PVARS[Math.floor(idx/PV_N)],i=idx%PV_N,pi=[{},{},{},{},{},{}];if(k!=="none")pi[slot]={[k]:v};
  const A={name:"V",color:"#fff",phil:"pulse",tac:N1(),shape:CSHAPES["2-1-2-1"],pi,lv:75,flat:75},B={name:"N",color:"#000",phil:"pulse",tac:N1(),shape:CSHAPES["2-1-2-1"],lv:75,flat:75},sw=i%2;
  const m=cmNew({seed:1200+i*17,rec:true,me:null,teams:sw?[B,A]:[A,B]});const a=sw?1:0,sg=cSg(a);const r={k,v,slot,gf:0,ga:0};const pl=()=>m.ps.find(p=>p.t===a&&p.slot===slot);
  let n=0,lostAt=-9;const acc=(key,val)=>{r[key]=(r[key]||0)+val;r[key+"_n"]=(r[key+"_n"]||0)+1};
  while(m.phase!=="end"&&n<40000){cmStep(1/60);n++;if(m.phase!=="play"||n%6)continue;const p=pl();if(!p)continue;const own=m.ball.own;
    if(own&&own.t===a){acc("absY",Math.abs(p.y-CFD.GC)/CFD.HH);acc("u",cU(a,p.x));if(own===p&&Math.hypot(p.vx,p.vy)>80){acc("inward",(Math.abs(p.y+p.vy*.1-CFD.GC)<Math.abs(p.y-CFD.GC))?1:0)}}
    if(own&&own.t!==a){const opp=m.ps.filter(q=>q.t!==a&&!q.gk);acc("nearOpp",Math.min(...opp.map(q=>cDist(q,p)))/40);const fw=opp.slice().sort((x,y)=>cU(a,x.x)-cU(a,y.x))[0];acc("dFw",cDist(fw,p)/40);acc("press",/^press|double|contain|recover/.test(p.br.mode||"")?1:0)}
    if(m.possTeam!==a&&m.clock-(m.possT0||0)<2.5)acc("dBallLost",cDist(p,m.ball)/40)}
  r.gf=m.score[a];r.ga=m.score[1-a];const p=pl();let rec=0,pi2=0,pint=0,th=0;for(const e of m.log){if(e.type==="kick"&&e.tm===a&&e.rp===p.id&&e.res==="ok")rec++;if(e.type==="kick"&&e.tm===a&&e.p===p.id&&(e.k==="g"||e.k==="t")&&!e.rs){pi2++;if(e.res==="int"||e.res==="blocked")pint++;if(e.k==="t")th++}}r.rec=rec;r.pp=pi2;r.pint=pint;r.th=th;return r}
function reduce(R){const g={};for(const r of R){const key=r.k+"="+r.v+"@"+r.slot;const x=g[key]||(g[key]={k:r.k,v:r.v,slot:r.slot,n:0});x.n++;for(const kk in r)if(typeof r[kk]==="number"&&!["v","slot"].includes(kk))x[kk]=(x[kk]||0)+r[kk]}
  const av=(x,k)=>x[k+"_n"]?(x[k]/x[k+"_n"]):NaN;const lab=x=>x.k==="none"?"지시 없음":`${CPI_KEYS[x.k][0]}: ${CPI_KEYS[x.k][1][x.v]}`;
  return Object.values(g).map(x=>`${(lab(x)+" (슬롯"+x.slot+")").padEnd(34)} 폭 ${av(x,"absY").toFixed(2)} 높이u ${av(x,"u").toFixed(2)} 드리블 안쪽비율 ${(av(x,"inward")*100).toFixed(0)}% | 받은패스 ${(x.rec/x.n).toFixed(1)} 패스 ${(x.pp/x.n).toFixed(0)} 끊김 ${(x.pint/Math.max(1,x.pp)*100).toFixed(0)}% 스루 ${(x.th/x.n).toFixed(1)} | 수비시: 압박비율 ${(av(x,"press")*100).toFixed(0)}% 가장가까운상대 ${av(x,"nearOpp").toFixed(1)}m 상대최전방거리 ${av(x,"dFw").toFixed(1)}m 잃은직후 공거리 ${av(x,"dBallLost").toFixed(1)}m | 팀 득 ${(x.gf/x.n).toFixed(2)} 실 ${(x.ga/x.n).toFixed(2)}`).join("\n")}
