const MATRIX_NN=60;
const MATRIX_N=(typeof MATRIX_NN!=="undefined"?MATRIX_NN:20),MS=["점유","게겐프레스","카운터","피보","롱볼","버스","중립","대인HP"],MP=[];for(let a=0;a<8;a++)for(let c=a+1;c<8;c++)MP.push([MS[a],MS[c]]);
function mST(){const N1={tempo:1,pas:1,chan:1,runs:1,cross:1,shoot:1,press:1,line:1,width:1,mark:0,trans:1,combo:1,screen:0,dbl:1};return{
  "점유":{shape:"박스 2-2-1-1",tac:Object.assign({},CPHIL.carousel,{thru:1,shoot:1})},"게겐프레스":{shape:"2-1-2-1",tac:Object.assign({},CPHIL.pulse)},
  "카운터":{shape:"3-2-1",tac:Object.assign({},CPHIL.counter)},"피보":{shape:"다이아 2-1-1-2",tac:Object.assign({},CPHIL.pivo)},
  "롱볼":{shape:"2-2-2",tac:Object.assign({},CTAC_DEF,{tempo:2,pas:2,chan:2,runs:2,cross:2,shoot:1,press:1,line:1,width:2,mark:0,trans:2,combo:0,screen:0,dbl:1,rest:2,setp:2,pivot:1,cpress:1,compact:1})},
  "중립":{shape:"2-2-2",tac:Object.assign({},CTAC_DEF,N1)},"대인HP":{shape:"2-1-2-1",tac:Object.assign({},CTAC_DEF,{tempo:2,pas:1,chan:1,runs:1,cross:1,shoot:1,press:2,line:2,width:1,mark:2,trans:2,combo:1,screen:0,dbl:0,cpress:2,rest:1,compact:1,foul:1})},
  "버스":{shape:"3-2-1",pi:[{},{},{},{},{},{tb:1}],tac:Object.assign({},CTAC_DEF,{tempo:1,pas:2,chan:1,runs:1,cross:1,shoot:1,press:0,line:0,width:1,mark:1,trans:2,combo:0,screen:0,dbl:2,rest:2,cpress:0,compact:0,foul:1,state:1,setp:2})}}}

// every tactic in every formation against neutral 2-2-2: which shape suits which way of playing
const TF_S=["카운터","게겐프레스","점유","롱볼","버스","피보"],TF_F=Object.keys(CSHAPES),TF_N=30;
const N0=()=>Object.assign({},CTAC_DEF,{tempo:1,pas:1,chan:1,runs:1,cross:1,shoot:1,press:1,line:1,width:1,mark:0,trans:1,combo:1,screen:0,dbl:1});
function perMatch(idx){const per=TF_F.length*TF_N,si=Math.floor(idx/per),fi=Math.floor((idx%per)/TF_N),i=idx%TF_N,ST=mST(),st=ST[TF_S[si]];
  const A={name:"X",color:"#fff",phil:"pulse",tac:Object.assign({},st.tac),shape:CSHAPES[TF_F[fi]],lv:75,flat:75},B={name:"N",color:"#000",phil:"pulse",tac:N0(),shape:CSHAPES["2-2-2"],lv:75,flat:75},sw=i%2;
  const m=runMatch({seed:1200+i*17,rec:true,me:null,teams:sw?[B,A]:[A,B]});const a=sw?1:0,o=1-a;const r={si,fi,pts:m.score[a]>m.score[o]?3:m.score[a]===m.score[o]?1:0,gf:m.score[a],ga:m.score[o],xg:0,oxg:0};
  for(const e of m.log)if(e.type==="kick"&&e.k==="s"){if(e.tm===a)r.xg+=e.xg||0;else r.oxg+=e.xg||0}return r}
function reduce(R){const out=[];for(let si=0;si<TF_S.length;si++){const rows=[];for(let fi=0;fi<TF_F.length;fi++){const a=R.filter(r=>r.si===si&&r.fi===fi),n=a.length;if(!n)continue;const m=k=>a.reduce((s,r)=>s+r[k],0)/n;rows.push({f:TF_F[fi],p:m("pts"),gf:m("gf"),ga:m("ga"),d:m("xg")-m("oxg"),xg:m("xg"),oxg:m("oxg"),n})}
  rows.sort((x,y)=>y.d-x.d);out.push(`[${TF_S[si]}] (xG 차이 순)\n`+rows.map((r,k)=>`  ${k+1}. ${r.f.padEnd(13)} xG ${r.xg.toFixed(2)}:${r.oxg.toFixed(2)} (${r.d>=0?"+":""}${r.d.toFixed(2)}) 승점/경기 ${r.p.toFixed(2)} 득실 ${r.gf.toFixed(2)}:${r.ga.toFixed(2)}`).join("\n"))}return out.join("\n")}
