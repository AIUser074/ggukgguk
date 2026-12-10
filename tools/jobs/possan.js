// 8-style round robin: how each team loses the ball, what its bad passes look like, how good its through balls and runs are: every pair plays MATRIX_N matches (sides swapped every other match). N passed to simnode = 28*MATRIX_N
const MATRIX_N=20,MS=["점유","게겐프레스","카운터","피보","롱볼","버스","중립222","중립2121"],MP=[];for(let a=0;a<8;a++)for(let c=a+1;c<8;c++)MP.push([MS[a],MS[c]]);
function mST(){const N1={tempo:1,pas:1,chan:1,runs:1,cross:1,shoot:1,press:1,line:1,width:1,mark:0,trans:1,combo:1,screen:0,dbl:1};return{
  "점유":{shape:"박스 2-2-1-1",tac:Object.assign({},CPHIL.carousel)},"게겐프레스":{shape:"2-1-2-1",tac:Object.assign({},CPHIL.pulse)},
  "카운터":{shape:"3-2-1",tac:Object.assign({},CPHIL.counter)},"피보":{shape:"다이아 2-1-1-2",tac:Object.assign({},CPHIL.pivo)},
  "롱볼":{shape:"2-2-2",tac:Object.assign({},CTAC_DEF,{tempo:2,pas:2,chan:2,runs:2,cross:2,shoot:1,press:1,line:1,width:2,mark:0,trans:2,combo:0,screen:0,dbl:1,rest:2,setp:2,pivot:1,cpress:1,compact:1})},
  "중립222":{shape:"2-2-2",tac:Object.assign({},CTAC_DEF,N1)},"중립2121":{shape:"2-1-2-1",tac:Object.assign({},CTAC_DEF,N1)},
  "버스":{shape:"3-2-1",tac:Object.assign({},CTAC_DEF,{tempo:1,pas:2,chan:1,runs:1,cross:1,shoot:1,press:0,line:0,width:1,mark:1,trans:2,combo:0,screen:0,dbl:2,rest:2,cpress:0,compact:0,foul:1,state:1,setp:2})}}}

function perMatch(idx){const [a,c]=MP[Math.floor(idx/MATRIX_N)],i=idx%MATRIX_N,ST=mST(),mk=(k,col)=>({name:k,color:col,phil:"pulse",tac:ST[k].tac,shape:CSHAPES[ST[k].shape],lv:75,flat:75});
  const sw=i%2,A=mk(a,"#fff"),B=mk(c,"#000");const m=runMatch({seed:1200+i*17,rec:true,me:null,teams:sw?[B,A]:[A,B]});
  const S=[0,1].map(t=>({tac:m.teams[t].name,pk:[],loss:{},lossZ:{},ip:[],okp:[],th:[],runs:{},spell:{n:0,shot:0,loss:0,end:{}},thShot:0,thXg:0,gp:0,gpBad:0,gpBadInt:0,gpInt:0,back:0,side:0,fwd:0,backI:0,sideI:0,fwdI:0}));
  const L=m.log,poss={t:-1,t0:0,shot:false};const ids=m.ps.map(p=>p.id),smpAt=t=>{let lo=0,hi=m.smp.length-1;while(lo<hi){const mid=(lo+hi)>>1;if(m.smp[mid][0]<t)lo=mid+1;else hi=mid}return m.smp[lo]},posOf=(row,id)=>{const k=ids.indexOf(id);return{x:row[6+2*k],y:row[7+2*k]}};
  const gotAt={};for(const e of L){if(e.type==="kick"&&e.rp!=null&&e.res==="ok")gotAt[e.rp]=gotAt[e.rp]||[],gotAt[e.rp].push(e.t+(e.dur||0));if(e.type==="recov")(gotAt[e.p]=gotAt[e.p]||[]).push(e.t)}
  const endSpell=(why)=>{if(poss.t<0)return;const s=S[poss.t];if(L.__t-poss.t0>=15){s.spell.n++;if(poss.shot)s.spell.shot++;s.spell.end[why]=(s.spell.end[why]||0)+1}};
  for(let j=0;j<L.length;j++){const e=L[j];L.__t=e.t;const s=S[e.tm];
    if(e.type==="run"&&s)s.runs[e.kind]=(s.runs[e.kind]||0)+1;
    if(e.type==="kick"&&e.k==="s"&&s&&poss.t===e.tm)poss.shot=true;
    if(e.type==="kick"&&!e.rs&&s&&(e.k==="g"||e.k==="t")&&e.dg){const fw=(e.tx-e.x)*cSg(e.tm),dir=fw>60?"fwd":fw<-60?"back":"side",bad=e.k==="g"&&(e.dg.ln<30||e.dg.op<45),lost=e.res==="int"||e.res==="blocked";
      if(e.k==="g"){s.gp++;s[dir]++;if(lost){s.gpInt++;s[dir+"I"]++}if(bad){s.gpBad++;if(lost)s.gpBadInt++}}
      const row={u:+cU(e.tm,e.x).toFixed(2),l:Math.round(Math.hypot(e.tx-e.x,e.ty-e.y)/40),dir,np:e.np,alt:e.alt,...e.dg};if(row.ln!=null)row.ln=Math.min(row.ln,300);if(row.op!=null)row.op=Math.min(row.op,300);if(lost)s.ip.push(row);else if(e.res==="ok"&&s.okp.length<400)s.okp.push(row);
      if(e.k==="t"){const r={ok:e.res==="ok",by:e.dg.by,pg:e.dg.pg,dm:e.dg.dm,ru:e.rx!=null?+cU(e.tm,e.rx).toFixed(2):null,shot:0,xg:0};if(r.ok){for(let k=j+1;k<L.length&&L[k].t-e.t<4;k++){const f=L[k];if(f.type==="kick"&&f.k==="s"&&f.tm===e.tm){r.shot=1;r.xg=f.xg||0;break}if(f.type==="recov"&&f.tm!==e.tm)break}}s.th.push(r)}}
    if(e.type==="recov"&&s){const lt=1-e.tm,ls=S[lt];let why="기타";for(let k=j-1;k>=0&&e.t-L[k].t<3;k--){const f=L[k];
        if(f.type==="kick"&&f.tm===lt){why=f.k==="s"?"슛 후":f.k==="x"?"걷어냄/루즈볼":(f.res==="int"||f.res==="blocked")?(f.k==="t"?"스루 차단":f.k==="l"?"롱볼 뺏김":f.k==="c"?"크로스 뺏김":"땅볼패스 차단"):f.k==="l"?"롱볼 뺏김":f.k==="c"?"크로스 뺏김":"패스 후 뺏김";break}
        if(f.type==="tackle"&&f.tm===e.tm&&(f.res==="won"||f.res==="knock")){why="태클";break}if(f.type==="poke"&&f.tm===e.tm&&f.ok){why="발 끼워넣기";if(ls.pk.length<200){const row=smpAt(f.t),v=posOf(row,f.vs),oppN=m.ps.filter(q=>q.t===e.tm&&!q.gk).filter(q=>{const P=posOf(row,q.id);return Math.hypot(P.x-v.x,P.y-v.y)<110}).length,mates=m.ps.filter(q=>q.t===lt&&!q.gk&&q.id!==f.vs).filter(q=>{const P=posOf(row,q.id);if(Math.hypot(P.x-v.x,P.y-v.y)>450)return false;return m.ps.filter(o=>o.t===e.tm&&!o.gk).every(o=>{const O=posOf(row,o.id);return Math.hypot(O.x-P.x,O.y-P.y)>110})}).length,g=(gotAt[f.vs]||[]).filter(x=>x<=f.t),held=g.length?f.t-g[g.length-1]:null;ls.pk.push({oppN,mates,held,u:+cU(lt,v.x).toFixed(2)})}break}if(f.type==="slide"&&f.tm===e.tm){why="슬라이딩";break}
        if(f.type==="miscontrol"&&f.tm===lt){why="트래핑 실수";break}if(f.type==="turn"&&f.tm===lt&&!f.ok){why="탈압박 실패";break}if(f.type==="skill"&&f.tm===lt&&!f.ok){why="드리블 실패";break}if(f.type==="stretch"&&f.tm===e.tm){why="뻗어서 끊김";break}}
      ls.loss[why]=(ls.loss[why]||0)+1;const z=cU(lt,e.x);ls.lossZ[z<1/3?"수비":z<2/3?"중앙":"공격"]=(ls.lossZ[z<1/3?"수비":z<2/3?"중앙":"공격"]||0)+1;
      endSpell(why);poss.t=e.tm;poss.t0=e.t;poss.shot=false}
    if(e.type==="restart"){endSpell(e.rs==="ko"?"골":"아웃/세트");poss.t=e.tm;poss.t0=e.t;poss.shot=false}}
  for(const s of S){s.ip=s.ip.slice(0,300)}return S}
function reduce(R,N){const T={};for(const pr of R)for(const s of pr){const a=T[s.tac]||(T[s.tac]={n:0,pk:[],loss:{},lossZ:{},ip:[],okp:[],th:[],runs:{},spell:{n:0,shot:0,end:{}},gp:0,gpBad:0,gpBadInt:0,gpInt:0,back:0,side:0,fwd:0,backI:0,sideI:0,fwdI:0});a.n++;
  for(const k of ["loss","lossZ","runs"])for(const kk in s[k])a[k][kk]=(a[k][kk]||0)+s[k][kk];for(const k of ["ip","okp","th","pk"])a[k].push(...s[k]);a.spell.n+=s.spell.n;a.spell.shot+=s.spell.shot;for(const kk in s.spell.end)a.spell.end[kk]=(a.spell.end[kk]||0)+s.spell.end[kk];for(const k of ["gp","gpBad","gpBadInt","gpInt","back","side","fwd","backI","sideI","fwdI"])a[k]+=s[k]}
  const avg=(arr,k)=>{const v=arr.map(x=>x[k]).filter(x=>x!=null);return v.length?(v.reduce((a,b)=>a+b,0)/v.length):0},pc=(a,b)=>(a/Math.max(1,b)*100).toFixed(0)+"%";let out="";
  for(const t of ["점유","중립222","롱볼","게겐프레스"]){const a=T[t];if(!a)continue;const n=a.n;let L=0;for(const k in a.loss)L+=a.loss[k];
    out+=`\n===== ${t} (${n}경기) =====\n공 잃는 방식 (경기당 ${(L/n).toFixed(1)}회): `+Object.entries(a.loss).sort((x,y)=>y[1]-x[1]).map(([k,v])=>`${k} ${(v/n).toFixed(1)}`).join(", ")+"\n";
    out+=`잃은 위치: `+Object.entries(a.lossZ).map(([k,v])=>`${k} ${(v/n).toFixed(1)}`).join(", ")+"\n";
    out+=`땅볼패스 ${(a.gp/n).toFixed(0)}개 차단 ${pc(a.gpInt,a.gp)} | 전진 ${(a.fwd/n).toFixed(0)}(차단 ${pc(a.fwdI,a.fwd)}) 횡 ${(a.side/n).toFixed(0)}(차단 ${pc(a.sideI,a.side)}) 백 ${(a.back/n).toFixed(0)}(차단 ${pc(a.backI,a.back)})\n`;
    out+=`  '실제로 위험했던' 땅볼패스(통로<30 또는 받는 쪽 여유<45): ${(a.gpBad/n).toFixed(1)}개/경기 = 전체의 ${pc(a.gpBad,a.gp)}, 그중 차단 ${pc(a.gpBadInt,a.gpBad)} → 차단된 땅볼패스 중 ${pc(a.gpBadInt,a.gpInt)}\n`;
    const ip=a.ip.filter(x=>x.ln!=null&&x.op!=null),ok=a.okp.filter(x=>x.ln!=null&&x.op!=null);
    out+=`  차단된 패스 평균: 거리 ${avg(ip,"l").toFixed(1)}m 통로 ${avg(ip,"ln").toFixed(0)} 여유 ${avg(ip,"op").toFixed(0)} 전진도 ${avg(ip,"pg").toFixed(2)} 압박인원 ${avg(ip,"np").toFixed(2)} 선택지수 ${avg(ip,"alt").toFixed(1)} 위치u ${avg(ip,"u").toFixed(2)}\n`;
    out+=`  성공한 패스 평균: 거리 ${avg(ok,"l").toFixed(1)}m 통로 ${avg(ok,"ln").toFixed(0)} 여유 ${avg(ok,"op").toFixed(0)} 전진도 ${avg(ok,"pg").toFixed(2)} 압박인원 ${avg(ok,"np").toFixed(2)} 선택지수 ${avg(ok,"alt").toFixed(1)} 위치u ${avg(ok,"u").toFixed(2)}\n`;
    const th=a.th,tok=th.filter(x=>x.ok);out+=`스루 ${(th.length/n).toFixed(1)}개 성공 ${pc(tok.length,th.length)} | 제친 수비 평균 ${avg(th,"by").toFixed(2)}명 (2명+ ${pc(th.filter(x=>x.by>=2).length,th.length)}) 전진도 ${avg(th,"pg").toFixed(2)} 받은위치u ${avg(tok,"ru").toFixed(2)} | 성공 후 4초내 슛 ${pc(tok.filter(x=>x.shot).length,tok.length)} 그 슛 xG ${(tok.filter(x=>x.shot).reduce((s,x)=>s+x.xg,0)/Math.max(1,tok.filter(x=>x.shot).length)).toFixed(2)}\n`;
    {const pk=a.pk,h=pk.filter(x=>x.held!=null);out+=`발 끼워넣기로 뺏긴 순간: 붙은 상대 ${avg(pk,"oppN").toFixed(2)}명, 450px 안에 비어있는 동료 ${avg(pk,"mates").toFixed(2)}명 (1명+ ${pc(pk.filter(x=>x.mates>=1).length,pk.length)}), 받고 나서 뺏기기까지 ${avg(h,"held").toFixed(2)}초 (2초+ ${pc(h.filter(x=>x.held>=2).length,h.length)}), 위치u ${avg(pk,"u").toFixed(2)}\n`}
    out+=`침투(run) 경기당: `+Object.entries(a.runs).map(([k,v])=>`${k} ${(v/n).toFixed(1)}`).join(", ")+"\n";
    out+=`15초+ 점유 공격 ${(a.spell.n/n).toFixed(1)}회/경기, 슛까지 간 비율 ${pc(a.spell.shot,a.spell.n)} | 끝난 이유: `+Object.entries(a.spell.end).sort((x,y)=>y[1]-x[1]).slice(0,7).map(([k,v])=>`${k} ${pc(v,a.spell.n)}`).join(", ")+"\n"}
  return out}
