// option-specific checks: each setting against its own mechanism (give-and-gos, screens, double-teams, keeper position, pivot use,
// set-piece shots, team spread) plus the general ones; same seeds as ablate3
const AB_N=40,N1=()=>Object.assign({},CTAC_DEF,{tempo:1,pas:1,chan:1,runs:1,cross:1,shoot:1,press:1,line:1,width:1,mark:0,trans:1,combo:1,screen:0,dbl:1});
const VARS=typeof AB4V!=="undefined"?AB4V:[["base",-1],["width",0],["width",2],["shoot",0],["shoot",2],["cross",0],["cross",2],["combo",0],["combo",2],["screen",1],["screen",2],["dbl",0],["dbl",2],["gkplay",1],["gkplay",2],["pivot",1],["setp",0],["setp",2],["compact",0],["compact",2]];
function perMatch(idx){const [k,v]=VARS[Math.floor(idx/AB_N)],i=idx%AB_N,ta=N1();if(k!=="base")ta[k]=v;
  const A={name:"V",color:"#fff",phil:"pulse",tac:ta,shape:CSHAPES["2-2-2"],lv:75,flat:75},B={name:"N",color:"#000",phil:"pulse",tac:N1(),shape:CSHAPES["2-2-2"],lv:75,flat:75},sw=i%2;
  const m=runMatch({seed:1200+i*17,rec:true,me:null,teams:sw?[B,A]:[A,B]});const a=sw?1:0,o=1-a;
  const r={k,v,pts:m.score[a]>m.score[o]?3:m.score[a]===m.score[o]?1:0,gf:m.score[a],ga:m.score[o],xg:0,oxg:0,sh:0,shD:0,c:0,give:0,scr:0,dbl:0,dblW:0,pvR:0,spSh:0,sp:0,kd:0,kdA:0,spr:0,wid:0};
  const fw=new Set(m.ps.filter(p=>p.t===a&&(p.pos==="fw"||p.pos==="am")).sort((x,y)=>y.bu-x.bu||Math.abs(x.bv)-Math.abs(y.bv)).slice(0,1).map(p=>p.id));let spT=[];
  for(const e of m.log){if(e.type==="kick"&&e.tm===a){if(e.k==="s"){r.sh++;r.xg+=e.xg||0;r.shD+=Math.hypot(e.x-cGX(a),e.y-CFD.GC)/40}else if(e.k==="c")r.c++;if(e.k!=="s"&&fw.has(e.to))r.pvR++}
    if(e.type==="kick"&&e.tm===o&&e.k==="s")r.oxg+=e.xg||0;
    if(e.type==="combo"&&e.kind==="give"&&e.tm===a)r.give++;if(e.type==="combo"&&e.kind==="screen"&&e.tm===a)r.scr++;if(e.type==="combo"&&e.kind==="double"&&e.tm===a){r.dbl++;if(e.res==="won"||e.res==="ok")r.dblW++}
    if(e.type==="restart"&&e.tm===a&&(e.rs==="ck"||e.rs==="fk"||e.rs==="ki")&&cU(a,e.x)>.62){r.sp++;spT.push(e.t)}}
  for(const t0 of spT)if(m.log.some(e=>e.type==="kick"&&e.k==="s"&&e.tm===a&&e.t>t0&&e.t<t0+7))r.spSh++;
  const gi=m.ps.findIndex(p=>p.t===a&&p.gk),I=[];m.ps.forEach((p,j)=>{if(p.t===a&&!p.gk)I.push(j)});let n=0,nd=0,na=0;
  for(const row of m.smp){if(!row[5])continue;n++;const kx=row[6+2*gi];r.kd+=Math.abs(kx-cOX(a))/40;const ow=row[4]>=0?Math.floor(row[4]/10):-1;if(ow===a)r.kdA+=Math.abs(kx-cOX(a))/40,na++;
    const P=I.map(j=>[row[6+2*j],row[7+2*j]]);if(ow===o){nd++;let s=0,c=0;for(let x=0;x<P.length;x++)for(let y=x+1;y<P.length;y++){s+=Math.hypot(P[x][0]-P[y][0],P[x][1]-P[y][1])/40;c++}r.spr+=s/c}
    if(ow===a){const my=P.reduce((s,q)=>s+q[1],0)/P.length;r.wid+=Math.sqrt(P.reduce((s,q)=>s+(q[1]-my)**2,0)/P.length)/40}}
  r.kd/=Math.max(1,n);r.kdA/=Math.max(1,na);r.spr/=Math.max(1,nd);r.wid/=Math.max(1,na);r.shD=r.sh?r.shD/r.sh:0;r.spSh=r.sp?r.spSh/r.sp:0;return r}
const AB_M=[["pts","승점",2],["gf","득",2],["ga","실",2],["xg","xG",2],["oxg","상대xG",2],["sh","슛",1],["shD","슛거리m",1],["c","크로스",1],["wid","공격폭m",2],["give","2대1",1],["scr","스크린",2],["dbl","협력수비",1],["dblW","협력성공",1],["kd","키퍼전진m",1],["kdA","공격시 키퍼m",1],["pvR","피보(FW1) 패스받기",1],["sp","공격세트피스",1],["spSh","세트피스→슛",2,1],["spr","수비 간격m",2]];
function reduce(R){const st=(a,k)=>{const n=a.length,mu=a.reduce((s,x)=>s+x[k],0)/n,vr=a.reduce((s,x)=>s+(x[k]-mu)**2,0)/Math.max(1,n-1);return [mu,vr,n]};
  const base=R.filter(r=>r.k==="base"),out=["기준: "+AB_M.map(([k,n,d,p])=>`${n} ${p?(st(base,k)[0]*100).toFixed(0)+"%":st(base,k)[0].toFixed(d)}`).join(" · ")];
  for(const [k,v] of VARS.slice(1)){const a=R.filter(r=>r.k===k&&r.v===v);if(!a.length)continue;const parts=[];
    for(const [mk,n,d,p] of AB_M){const [m1,v1,n1]=st(a,mk),[m0,v0,n0]=st(base,mk),z=(m1-m0)/Math.sqrt(v1/n1+v0/n0+1e-9);if(Math.abs(z)>=2.5)parts.push(`${n} ${p?((m1-m0)*100>0?"+":"")+((m1-m0)*100).toFixed(0)+"%p":((m1-m0)>0?"+":"")+(m1-m0).toFixed(d)}${Math.abs(z)>=4?"!":""}`)}
    out.push(`${(CTAC_KEYS[k][0]+": "+CTAC_KEYS[k][1][v]).padEnd(24)} ${parts.length?parts.join(", "):"— 변화 없음"}`)}return out.join("\n")}
