// league with squads suited to each style (equal total ability), see SQ
const SQ={"점유":[["spa","ctl","vis","com"],["pac","str","hea","lpa"]],"게겐프레스":[["sta","acc","tac","int"],["com","lpa","hea","vis"]],"카운터":[["pac","acc","dri","sho"],["spa","ctl","hea","com"]],
 "피보":[["str","ctl","spa","sho"],["pac","acc","lpa","tac"]],"롱볼":[["lpa","hea","str","sho"],["spa","dri","ctl","vis"]],"버스":[["tac","int","str","hea"],["dri","vis","pac","spa"]],
 "대인HP":[["sta","pac","tac","str"],["vis","com","ctl","lpa"]],"중립":null};
// 8-style round robin, with a full per-team breakdown of where the points come from (rec on): every pair plays MATRIX_N matches (sides swapped every other match). N passed to simnode = 28*MATRIX_N
const MATRIX_NN=60;
const MATRIX_N=(typeof MATRIX_NN!=="undefined"?MATRIX_NN:20),MS=["점유","게겐프레스","카운터","피보","롱볼","버스","중립","대인HP"],MP=[];for(let a=0;a<8;a++)for(let c=a+1;c<8;c++)MP.push([MS[a],MS[c]]);
function mST(){const N1={tempo:1,pas:1,chan:1,runs:1,cross:1,shoot:1,press:1,line:1,width:1,mark:0,trans:1,combo:1,screen:0,dbl:1};return{
  "점유":{shape:"박스 2-2-1-1",tac:Object.assign({},CPHIL.carousel,{thru:1,shoot:1})},"게겐프레스":{shape:"2-1-2-1",tac:Object.assign({},CPHIL.pulse)},
  "카운터":{shape:"3-2-1",tac:Object.assign({},CPHIL.counter)},"피보":{shape:"다이아 2-1-1-2",tac:Object.assign({},CPHIL.pivo)},
  "롱볼":{shape:"2-2-2",tac:Object.assign({},CTAC_DEF,{tempo:2,pas:2,chan:2,runs:2,cross:2,shoot:1,press:1,line:1,width:2,mark:0,trans:2,combo:0,screen:0,dbl:1,rest:2,setp:2,pivot:1,cpress:1,compact:1})},
  "중립":{shape:"2-2-2",tac:Object.assign({},CTAC_DEF,N1)},"대인HP":{shape:"2-1-2-1",tac:Object.assign({},CTAC_DEF,{tempo:2,pas:1,chan:1,runs:1,cross:1,shoot:1,press:2,line:2,width:1,mark:2,trans:2,combo:1,screen:0,dbl:0,cpress:2,rest:1,compact:1,foul:1})},
  "버스":{shape:"3-2-1",pi:[{},{},{},{},{},{tb:1}],tac:Object.assign({},CTAC_DEF,{tempo:1,pas:2,chan:1,runs:1,cross:1,shoot:1,press:0,line:0,width:1,mark:1,trans:2,combo:0,screen:0,dbl:2,rest:2,cpress:0,compact:0,foul:1,state:1,setp:2})}}}

function perMatch(idx){const [a,c]=MP[Math.floor(idx/MATRIX_N)],i=idx%MATRIX_N,ST=mST(),mk=(k,col)=>({name:k,color:col,phil:"pulse",tac:ST[k].tac,shape:CSHAPES[ST[k].shape],pi:ST[k].pi,lv:75,flat:75});
  const sw=i%2,A=mk(a,"#fff"),B=mk(c,"#000");const m=cmNew({seed:1200+i*17,rec:true,me:null,teams:sw?[B,A]:[A,B]});
  // squads built for the way they play: same total ability, four key attributes +12 and four less useful ones -12 (keepers untouched)
  for(const p of m.ps){if(p.gk)continue;const pr=SQ[m.teams[p.t].name];if(!pr)continue;for(const k of pr[0])p.st[k]+=12;for(const k of pr[1])p.st[k]-=12;p.iq=null}m._tq=null;
  {let n=0;while(m.phase!=="end"&&n<40000){cmStep(1/60);n++}}
  const tm=id=>Math.floor(id/10),S=[0,1].map(t=>({tac:m.teams[t].name,gf:m.score[t],ga:m.score[1-t],own:0,smp:0,pa:0,po:0,ta:0,tok:0,la:0,lok:0,ca:0,cok:0,sh:0,sot:0,xg:0,bc:0,
    lossD:0,lossM:0,lossA:0,winD:0,winM:0,winA:0,tkW:0,tkT:0,foul:0,card:0,turn:0,turnOk:0,skill:0,skillOk:0,
    gSrc:{set:0,fast:0,mid:0,slow:0},gWin:{D:0,M:0,A:0,set:0},gT:[0,0,0,0],xgT:[0,0,0,0],shDist:0,dist:0,sta:0,hiRecShot:0}));
  const L=m.log,u=(t,x)=>cU(t,x);let poss=-1;const lastWin=[{t:-99,z:"set"},{t:-99,z:"set"}];
  for(const r of m.smp){if(!r[5]||r[4]<0)continue;for(const t of [0,1])S[t].smp++;S[tm(r[4])].own++}
  for(const e of L){const s=S[e.tm];
    if(e.type==="restart"&&e.rs!=="ko"){lastWin[e.tm]={t:e.t,z:"set",set:1}}
    if(e.type==="kick"&&!e.rs&&s){if(e.k==="g"){s.pa++;if(e.res==="ok")s.po++}if(e.k==="t"){s.ta++;if(e.res==="ok")s.tok++}if(e.k==="l"){s.la++;if(e.res==="ok")s.lok++}if(e.k==="c"){s.ca++;if(e.res==="ok")s.cok++}}
    if(e.type==="kick"&&e.k==="s"&&s){s.sh++;s.xg+=e.xg||0;if(e.bc)s.bc++;if(e.res==="save"||e.res==="goal")s.sot++;s.shDist+=Math.hypot(e.x-cGX(e.tm),e.y-CFD.GC)/40;const q=Math.min(3,Math.floor(e.t/60));s.xgT[q]+=e.xg||0;if(e.t-lastWin[e.tm].t<8&&lastWin[e.tm].z==="A")s.hiRecShot++}
    if(e.type==="recov"&&s){const z=u(e.tm,e.x),Z=z<1/3?"D":z<2/3?"M":"A";s["win"+Z]++;const o=S[1-e.tm];o["loss"+(Z==="D"?"A":Z==="A"?"D":"M")]++;lastWin[e.tm]={t:e.t,z:Z}}
    if(e.type==="tackle"&&s){s.tkT++;if(e.res==="won")s.tkW++}
    if(e.type==="foul"&&s){s.foul++;if(e.card)s.card++}
    if(e.type==="turn"&&s){s.turn++;if(e.ok)s.turnOk++}
    if(e.type==="skill"&&s){s.skill++;if(e.ok)s.skillOk++}
    if(e.type==="goal"&&s){const w=lastWin[e.tm],dt=e.t-w.t;s.gT[Math.min(3,Math.floor(e.t/60))]++;if(w.set&&dt<12)s.gSrc.set++;else if(dt<10)s.gSrc.fast++;else if(dt<25)s.gSrc.mid++;else s.gSrc.slow++;s.gWin[w.set&&dt<12?"set":w.z]++}}
  for(const p of m.ps){const s=S[p.t];s.dist+=(p.dist||0)/40/1000;s.sta+=p.sta/7}
  return S}
function reduce(R){const T={};let n=0;
  for(const pair of R)for(const s of pair){n++;const a=T[s.tac]||(T[s.tac]={n:0});a.n++;for(const [k,v] of Object.entries(s)){if(k==="tac")continue;if(typeof v==="number")a[k]=(a[k]||0)+v;else{a[k]=a[k]||(Array.isArray(v)?v.map(()=>0):Object.fromEntries(Object.keys(v).map(x=>[x,0])));for(const kk in v)a[k][kk]+=v[kk]}}}
  const f=(x,d=1)=>x.toFixed(d),pc=(a,b)=>b?Math.round(a/b*100)+"%":"-";const rows=[];
  const order=MS.filter(s=>T[s]).sort((x,y)=>(T[y].gf-T[y].ga)/T[y].n-(T[x].gf-T[x].ga)/T[x].n);
  const line=(lab,fn)=>rows.push(lab.padEnd(16," ")+order.map(s=>String(fn(T[s],T[s].n)).padStart(9)).join(""));
  rows.push("".padEnd(16," ")+order.map(s=>s.padStart(9-s.replace(/[^가-힣]/g,"").length)).join(""));
  line("득점",(a,n)=>f(a.gf/n,2));line("실점",(a,n)=>f(a.ga/n,2));line("점유율",(a)=>pc(a.own,a.smp));
  line("땅볼패스",(a,n)=>f(a.pa/n,0));line("땅볼성공률",a=>pc(a.po,a.pa));line("스루",(a,n)=>f(a.ta/n,0));line("스루성공",a=>pc(a.tok,a.ta));line("롱볼",(a,n)=>f(a.la/n,1));line("롱볼성공",a=>pc(a.lok,a.la));line("크로스",(a,n)=>f(a.ca/n,1));
  line("슛",(a,n)=>f(a.sh/n));line("유효슛",(a,n)=>f(a.sot/n));line("xG",(a,n)=>f(a.xg/n,2));line("슛당xG",a=>f(a.xg/Math.max(1,a.sh),3));line("빅찬스",(a,n)=>f(a.bc/n));line("평균슛거리m",a=>f(a.shDist/Math.max(1,a.sh)));line("결정력(골/xG)",a=>f(a.gf/Math.max(.01,a.xg),2));
  line("뺏김-수비3rd",(a,n)=>f(a.lossD/n));line("뺏김-중앙",(a,n)=>f(a.lossM/n));line("뺏김-공격3rd",(a,n)=>f(a.lossA/n));line("탈환-공격3rd",(a,n)=>f(a.winA/n));line("탈환-중앙",(a,n)=>f(a.winM/n));line("탈환-수비3rd",(a,n)=>f(a.winD/n));line("높은탈환→8초내슛",(a,n)=>f(a.hiRecShot/n,2));
  line("태클성공률",a=>pc(a.tkW,a.tkT));line("반칙",(a,n)=>f(a.foul/n));line("탈압박턴성공",a=>pc(a.turnOk,a.turn));line("뛴거리km/팀",(a,n)=>f(a.dist/n,1));line("종료체력",(a,n)=>pc(a.sta,n));
  line("골:세트피스",a=>pc(a.gSrc.set,a.gf));line("골:탈환10초내",a=>pc(a.gSrc.fast,a.gf));line("골:10~25초",a=>pc(a.gSrc.mid,a.gf));line("골:25초+",a=>pc(a.gSrc.slow,a.gf));
  line("골:공격3rd탈환",a=>pc(a.gWin.A,a.gf));line("골:중앙탈환",a=>pc(a.gWin.M,a.gf));line("골:수비3rd탈환",a=>pc(a.gWin.D,a.gf));
  line("골 1분기",a=>pc(a.gT[0],a.gf));line("골 4분기",a=>pc(a.gT[3],a.gf));
  return rows.join("\n")+`\n(${n/2}경기, 득실차 순)`}
