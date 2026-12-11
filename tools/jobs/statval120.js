const SVN=120;
// what is one attribute worth? whole outfield +12 in one stat vs a flat-75 side (same everything else), 40 matches each
const SV_N=typeof SVN!=="undefined"?SVN:40,N1=()=>Object.assign({},CTAC_DEF,{tempo:1,pas:1,chan:1,runs:1,cross:1,shoot:1,press:1,line:1,width:1,mark:0,trans:1,combo:1,screen:0,dbl:1});
const SVK=typeof SVKEYS!=="undefined"?SVKEYS:CSTATS.map(s=>s[0]),SVD=typeof SVDELTA!=="undefined"?SVDELTA:12;
function perMatch(idx){const k=SVK[Math.floor(idx/SV_N)],i=idx%SV_N,sh=CSHAPES["2-2-2"],sw=i%2,A={name:"S",color:"#fff",phil:"pulse",tac:N1(),shape:sh,lv:75,flat:75},B={name:"N",color:"#000",phil:"pulse",tac:N1(),shape:sh,lv:75,flat:75};
  const m=cmNew({seed:1200+i*17,rec:true,me:null,teams:sw?[B,A]:[A,B]});const a=sw?1:0,o=1-a;for(const p of m.ps)if(p.t===a&&!p.gk){p.st[k]+=SVD;p.iq=null}m._tq=null;
  let n=0;while(m.phase!=="end"&&n<40000){cmStep(1/60);n++}const r={k,pts:m.score[a]>m.score[o]?3:m.score[a]===m.score[o]?1:0,gf:m.score[a],ga:m.score[o],xg:0,oxg:0,pok:0,pn:0,own:0,tot:0};
  for(const e of m.log){if(e.type==="kick"){if(e.k==="s"){if(e.tm===a)r.xg+=e.xg||0;else r.oxg+=e.xg||0}else if(e.tm===a){r.pn++;if(e.res==="ok")r.pok++}}}
  for(const row of m.smp){if(!row[5]||row[4]<0)continue;r.tot++;if(Math.floor(row[4]/10)===a)r.own++}return r}
function reduce(R){const nm=Object.fromEntries(CSTATS);const rows=SVK.map(k=>{const a=R.filter(r=>r.k===k),n=a.length;if(!n)return null;const m=x=>a.reduce((s,r)=>s+r[x],0)/n;return {k,n,pts:m("pts"),d:m("xg")-m("oxg"),xg:m("xg"),oxg:m("oxg"),gd:m("gf")-m("ga"),own:a.reduce((s,r)=>s+r.own,0)/Math.max(1,a.reduce((s,r)=>s+r.tot,0)),pc:a.reduce((s,r)=>s+r.pok,0)/Math.max(1,a.reduce((s,r)=>s+r.pn,0))}}).filter(Boolean).sort((x,y)=>y.d-x.d);
  return `능력치 ${SVD>0?"+":""}${SVD} (필드 6명 전원) vs 전원 75, xG 차이 순\n`+rows.map((r,i)=>`${String(i+1).padStart(2)}. ${(nm[r.k]+"("+r.k+")").padEnd(12)} xG ${r.xg.toFixed(2)}:${r.oxg.toFixed(2)} (${r.d>=0?"+":""}${r.d.toFixed(2)}) 득실차 ${r.gd>=0?"+":""}${r.gd.toFixed(2)} 승점/경기 ${r.pts.toFixed(2)} 점유 ${(r.own*100).toFixed(0)}% 패스성공 ${(r.pc*100).toFixed(0)}%`).join("\n")}
