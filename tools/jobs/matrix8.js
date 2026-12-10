// 8-style round robin: every pair plays MATRIX_N matches (sides swapped every other match). N passed to simnode = 28*MATRIX_N
const MATRIX_N=20,MS=["점유","게겐프레스","카운터","피보","롱볼","버스","중립","대인HP"],MP=[];for(let a=0;a<8;a++)for(let c=a+1;c<8;c++)MP.push([MS[a],MS[c]]);
function mST(){const N1={tempo:1,pas:1,chan:1,runs:1,cross:1,shoot:1,press:1,line:1,width:1,mark:0,trans:1,combo:1,screen:0,dbl:1};return{
  "점유":{shape:"박스 2-2-1-1",tac:Object.assign({},CPHIL.carousel,{thru:1,shoot:1})},"게겐프레스":{shape:"2-1-2-1",tac:Object.assign({},CPHIL.pulse)},
  "카운터":{shape:"3-2-1",tac:Object.assign({},CPHIL.counter)},"피보":{shape:"다이아 2-1-1-2",tac:Object.assign({},CPHIL.pivo)},
  "롱볼":{shape:"2-2-2",tac:Object.assign({},CTAC_DEF,{tempo:2,pas:2,chan:2,runs:2,cross:2,shoot:1,press:1,line:1,width:2,mark:0,trans:2,combo:0,screen:0,dbl:1,rest:2,setp:2,pivot:1,cpress:1,compact:1})},
  "중립":{shape:"2-2-2",tac:Object.assign({},CTAC_DEF,N1)},"대인HP":{shape:"2-1-2-1",tac:Object.assign({},CTAC_DEF,{tempo:2,pas:1,chan:1,runs:1,cross:1,shoot:1,press:2,line:2,width:1,mark:2,trans:2,combo:1,screen:0,dbl:0,cpress:2,rest:1,compact:1,foul:1})},
  "버스":{shape:"3-2-1",pi:[{},{},{},{},{},{tb:1}],tac:Object.assign({},CTAC_DEF,{tempo:1,pas:2,chan:1,runs:1,cross:1,shoot:1,press:0,line:0,width:1,mark:1,trans:2,combo:0,screen:0,dbl:2,rest:2,cpress:0,compact:0,foul:1,state:1,setp:2})}}}
function perMatch(idx){const [a,c]=MP[Math.floor(idx/MATRIX_N)],i=idx%MATRIX_N,ST=mST(),mk=(k,col)=>({name:k,color:col,phil:"pulse",tac:ST[k].tac,shape:CSHAPES[ST[k].shape],pi:ST[k].pi,lv:75,flat:75});
  const sw=i%2,A=mk(a,"#fff"),B=mk(c,"#000");const m=runMatch({seed:1200+i*17,rec:false,me:null,teams:sw?[B,A]:[A,B]});return {a,c,x:m.score[sw?1:0],y:m.score[sw?0:1]}}
function reduce(R){const T={};for(const s of MS)T[s]={w:0,d:0,l:0,gf:0,ga:0};const P={};
  for(const r of R){const k=r.a+"|"+r.c,p=P[k]||(P[k]={w:0,d:0,l:0});const add=(s,f,g)=>{const t=T[s];t.gf+=f;t.ga+=g;if(f>g)t.w++;else if(f<g)t.l++;else t.d++};add(r.a,r.x,r.y);add(r.c,r.y,r.x);if(r.x>r.y)p.w++;else if(r.x<r.y)p.l++;else p.d++}
  const pad=(s,n)=>{s=String(s);let w=0;for(const ch of s)w+=/[가-힣]/.test(ch)?2:1;return " ".repeat(Math.max(0,n-w))+s};
  let out=pad("",10)+MS.map(s=>pad(s,11)).join("")+"\n";for(const a of MS){out+=pad(a,10);for(const c of MS){if(a===c){out+=pad("-",11);continue}const p=P[a+"|"+c],q=P[c+"|"+a];out+=pad(p?`${p.w}-${p.d}-${p.l}`:q?`${q.l}-${q.d}-${q.w}`:"?",11)}out+="\n"}
  out+="\n"+MS.slice().sort((x,y)=>(T[y].w*3+T[y].d)-(T[x].w*3+T[x].d)).map(s=>{const t=T[s],n=t.w+t.d+t.l;return `${s} 승점 ${t.w*3+t.d}  ${t.w}승 ${t.d}무 ${t.l}패  득 ${(t.gf/n).toFixed(2)} 실 ${(t.ga/n).toFixed(2)}`}).join("\n");
  let g=0;for(const r of R)g+=r.x+r.y;return out+`\n경기당 총 골 ${(g/R.length).toFixed(2)}`}
