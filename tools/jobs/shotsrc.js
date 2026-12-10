// 8-style round robin: where each tactic's shots and goals come from (the pass before the shot): every pair plays MATRIX_N matches (sides swapped every other match). N passed to simnode = 28*MATRIX_N
const MATRIX_N=20,MS=["점유","게겐프레스","카운터","피보","롱볼","버스","중립","대인HP"],MP=[];for(let a=0;a<8;a++)for(let c=a+1;c<8;c++)MP.push([MS[a],MS[c]]);
function mST(){const N1={tempo:1,pas:1,chan:1,runs:1,cross:1,shoot:1,press:1,line:1,width:1,mark:0,trans:1,combo:1,screen:0,dbl:1};return{
  "점유":{shape:"박스 2-2-1-1",tac:Object.assign({},CPHIL.carousel,{thru:1,shoot:1})},"게겐프레스":{shape:"2-1-2-1",tac:Object.assign({},CPHIL.pulse)},
  "카운터":{shape:"3-2-1",tac:Object.assign({},CPHIL.counter)},"피보":{shape:"다이아 2-1-1-2",tac:Object.assign({},CPHIL.pivo)},
  "롱볼":{shape:"2-2-2",tac:Object.assign({},CTAC_DEF,{tempo:2,pas:2,chan:2,runs:2,cross:2,shoot:1,press:1,line:1,width:2,mark:0,trans:2,combo:0,screen:0,dbl:1,rest:2,setp:2,pivot:1,cpress:1,compact:1})},
  "중립":{shape:"2-2-2",tac:Object.assign({},CTAC_DEF,N1)},"대인HP":{shape:"2-1-2-1",tac:Object.assign({},CTAC_DEF,{tempo:2,pas:1,chan:1,runs:1,cross:1,shoot:1,press:2,line:2,width:1,mark:2,trans:2,combo:1,screen:0,dbl:0,cpress:2,rest:1,compact:1,foul:1})},
  "버스":{shape:"3-2-1",pi:[{},{},{},{},{},{tb:1}],tac:Object.assign({},CTAC_DEF,{tempo:1,pas:2,chan:1,runs:1,cross:1,shoot:1,press:0,line:0,width:1,mark:1,trans:2,combo:0,screen:0,dbl:2,rest:2,cpress:0,compact:0,foul:1,state:1,setp:2})}}}

function perMatch(idx){const [a,c]=MP[Math.floor(idx/MATRIX_N)],i=idx%MATRIX_N,ST=mST(),mk=(k,col)=>({name:k,color:col,phil:"pulse",tac:ST[k].tac,shape:CSHAPES[ST[k].shape],pi:ST[k].pi,lv:75,flat:75});
  const sw=i%2,A=mk(a,"#fff"),B=mk(c,"#000");const m=runMatch({seed:1200+i*17,rec:true,me:null,teams:sw?[B,A]:[A,B]});
  const S=[0,1].map(t=>({tac:m.teams[t].name,src:{},gsrc:{},xsrc:{},la:0,lok:0,lint:0,lwon:0,ldist:0,ca:0,cok:0,lAer:0,lAerW:0}));const L=m.log;let lastK=[null,null],lastWin=[-99,-99];
  for(let j=0;j<L.length;j++){const e=L[j];const s=S[e.tm];
    if(e.type==="recov"&&s)lastWin[e.tm]=e.t;
    if(e.type==="kick"&&s&&e.k!=="s"){lastK[e.tm]={...e};if(e.k==="l"&&!e.rs){s.la++;if(e.res==="ok")s.lok++;else if(e.res==="int")s.lint++;s.ldist+=Math.hypot(e.tx-e.x,e.ty-e.y)/40}if(e.k==="c"&&!e.rs){s.ca++;if(e.res==="ok")s.cok++}}
    if(e.type==="aerial"&&s){const k=lastK[0]&&lastK[0].t<=e.t?null:null}
    if(e.type==="kick"&&e.k==="s"&&s){const k=lastK[e.tm];let src="드리블/세컨볼";if(k&&e.t-k.t<4){src=k.rs?"세트피스":({g:"땅볼패스",t:"스루",l:"롱볼",c:"크로스",x:"헤더떨구기/루즈"})[k.k]||k.k;if(k.k==="g"&&k.x!=null&&Math.abs(cGX(e.tm)-k.x)<CFD.BOXD+60&&Math.abs(k.y-CFD.GC)>CFD.BOXH*.5)src="컷백"}
      if(e.t-lastWin[e.tm]<10)src+="·역습";s.src[src]=(s.src[src]||0)+1;s.xsrc[src]=(s.xsrc[src]||0)+(e.xg||0);
      if(e.res==="goal")s.gsrc[src]=(s.gsrc[src]||0)+1}}
  return S}
function reduce(R){const T={};for(const pair of R)for(const s of pair){const a=T[s.tac]||(T[s.tac]={n:0,src:{},gsrc:{},xsrc:{}});a.n++;for(const k of ["la","lok","lint","ldist","ca","cok"])a[k]=(a[k]||0)+s[k];for(const k of ["src","gsrc","xsrc"])for(const kk in s[k])a[k][kk]=(a[k][kk]||0)+s[k][kk]}
  let out="";for(const t of ["롱볼","중립","대인HP","점유"]){const a=T[t];if(!a)continue;const n=a.n;let g=0;for(const k in a.gsrc)g+=a.gsrc[k];
    out+=`\n[${t}] 골 ${(g/n).toFixed(2)} | 롱볼 ${(a.la/n).toFixed(1)}개 성공 ${Math.round(a.lok/a.la*100)}% 끊김 ${Math.round(a.lint/a.la*100)}% 평균 ${(a.ldist/a.la).toFixed(0)}m | 크로스 ${(a.ca/n).toFixed(1)} 성공 ${Math.round(a.cok/Math.max(1,a.ca)*100)}%\n`;
    for(const [k,v] of Object.entries(a.src).sort((x,y)=>y[1]-x[1]).slice(0,10))out+=`  ${k.padEnd(14)} 슛 ${(v/n).toFixed(2)}  골 ${((a.gsrc[k]||0)/n).toFixed(2)}  xG/슛 ${(a.xsrc[k]/v).toFixed(2)}\n`}
  return out}
