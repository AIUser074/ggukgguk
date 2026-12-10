// odd formations (3-0-3, 0-2-4 ...) with neutral tactics vs neutral 2-2-2
// formation only: neutral tactics in every formation against neutral 2-2-2, 40 matches each (same seeds), points + what changes
const D=(u,v)=>({pos:"df",u,v}),C=(u,v)=>({pos:"cm",u,v}),F=(u,v)=>({pos:"fw",u,v});
const XSH={"3-0-3":[D(.19,-.6),D(.17,0),D(.19,.6),F(.78,-.6),F(.8,0),F(.78,.6)],"4-0-2":[D(.18,-.75),D(.17,-.27),D(.17,.27),D(.18,.75),F(.78,-.32),F(.78,.32)],
 "0-2-4":[C(.42,-.38),C(.42,.38),F(.78,-.75),F(.8,-.27),F(.8,.27),F(.78,.75)],"2-0-4":[D(.2,-.42),D(.2,.42),F(.78,-.75),F(.8,-.27),F(.8,.27),F(.78,.75)],
 "1-1-4":[D(.18,0),Object.assign(C(.37,0),{ab:"DM"}),F(.78,-.75),F(.8,-.27),F(.8,.27),F(.78,.75)],"3-3-0":[D(.19,-.6),D(.17,0),D(.19,.6),C(.45,-.6),C(.47,0),C(.45,.6)],
 "4-2-0":[D(.18,-.75),D(.17,-.27),D(.17,.27),D(.18,.75),C(.42,-.38),C(.42,.38)],"5-0-1":[D(.2,-.85),D(.17,-.42),D(.16,0),D(.17,.42),D(.2,.85),F(.8,0)],
 "2-4-0":[D(.2,-.42),D(.2,.42),C(.42,-.75),C(.45,-.27),C(.45,.27),C(.42,.75)],"1-4-1":[D(.18,0),C(.4,-.75),C(.4,-.27),C(.4,.27),C(.4,.75),F(.8,0)],"2-2-2":null};
const FV=typeof FVAR!=="undefined"?FVAR:Object.keys(XSH).map(f=>[f,{},f]);const FN=FV.map(x=>x[2]),SH=f=>XSH[f]||CSHAPES[f],FB_N=40,N1=()=>Object.assign({},CTAC_DEF,{tempo:1,pas:1,chan:1,runs:1,cross:1,shoot:1,press:1,line:1,width:1,mark:0,trans:1,combo:1,screen:0,dbl:1});
function perMatch(idx){const fi=Math.floor(idx/FB_N),i=idx%FB_N,A={name:"F",color:"#fff",phil:"pulse",tac:Object.assign(N1(),FV[fi][1]),shape:SH(FV[fi][0]),pi:FV[fi][4],lv:75,flat:75},B={name:"N",color:"#000",phil:"pulse",tac:Object.assign(N1(),FV[fi][3]||{}),shape:CSHAPES["2-2-2"],lv:75,flat:75},sw=i%2;
  const m=runMatch({seed:1200+i*17,rec:true,me:null,teams:sw?[B,A]:[A,B]});const a=sw?1:0,o=1-a;const r={fi,pts:m.score[a]>m.score[o]?3:m.score[a]===m.score[o]?1:0,gf:m.score[a],ga:m.score[o],xg:0,oxg:0,sh:0,osh:0,own:0,tot:0,boxA:0,nA:0,behD:0,nD:0,rgH:0,rot:0,rot3:0,rdiag:0,rown:0};
  for(const e of m.log){if(e.type==="kick"&&e.k==="s"){if(e.tm===a){r.sh++;r.xg+=e.xg||0}else{r.osh++;r.oxg+=e.xg||0}}if(e.type==="recov"&&e.tm===a&&cU(a,e.x)>.5)r.rgH++;if(e.type==="rotate"&&e.tm===a){r.rot++;if(e.c>=0)r.rot3++;if(e.diag)r.rdiag++;if(e.own)r.rown++}}
  const I=[];m.ps.forEach((p,j)=>{if(p.t===a&&!p.gk)I.push(j)});const gxO=cGX(a);
  for(const row of m.smp){if(!row[5])continue;const ow=row[4]>=0?Math.floor(row[4]/10):-1;if(ow<0)continue;r.tot++;if(ow===a){r.own++;if(cU(a,row[1])>.6){r.nA++;r.boxA+=I.filter(j=>Math.abs(row[6+2*j]-gxO)<CFD.BOXD+60&&Math.abs(row[7+2*j]-CFD.GC)<CFD.BOXH).length}}
    else{if(cU(a,row[1])<.5){r.nD++;r.behD+=I.filter(j=>cU(a,row[6+2*j])<cU(a,row[1])).length}}}
  r.poss=r.own/Math.max(1,r.tot);r.boxA=r.nA?r.boxA/r.nA:0;r.behD=r.nD?r.behD/r.nD:0;return r}
function reduce(R){return FN.map((f,fi)=>{const a=R.filter(r=>r.fi===fi),n=a.length;if(!n)return "";const m=k=>a.reduce((s,r)=>s+r[k],0)/n;
  return `${f.padEnd(14)} 승점/경기 ${m("pts").toFixed(2)} 득 ${m("gf").toFixed(2)} 실 ${m("ga").toFixed(2)} | xG ${m("xg").toFixed(2)}:${m("oxg").toFixed(2)} 슛 ${m("sh").toFixed(1)}:${m("osh").toFixed(1)} | 점유 ${(m("poss")*100).toFixed(0)}% | 공격 시 박스 안 ${m("boxA").toFixed(2)}명 | 수비 시 공보다 뒤 ${m("behD").toFixed(2)}명 | 상대진영 탈환 ${m("rgH").toFixed(1)} | 로테이션 ${m("rot").toFixed(1)} (3명 ${(m("rot3")/Math.max(.01,m("rot"))*100).toFixed(0)}% 대각 ${(m("rdiag")/Math.max(.01,m("rot"))*100).toFixed(0)}% 우리진영 ${(m("rown")/Math.max(.01,m("rot"))*100).toFixed(0)}%)`}).filter(Boolean).join("\n")}
