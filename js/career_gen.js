// ===== player / team / league generator (career leagues + league simulations) =====
// archetypes skew a position's normal stat shape; every squad is a mix, so teams end up with different strengths
const CARCH={
  speed:{n:"스피드스터",pac:12,acc:10,str:-8,hea:-6},
  sniper:{n:"슈터",sho:12,com:8,lpa:3,tac:-6,int:-4},
  maestro:{n:"플레이메이커",vis:12,spa:10,lpa:8,str:-6,tac:-4,int:2},
  tank:{n:"탱크",str:12,hea:10,pac:-6,dri:-6},
  magic:{n:"드리블러",dri:12,ctl:10,acc:6,str:-6,hea:-6},
  engine:{n:"엔진",sta:12,tac:8,acc:4,sho:-6},
  stopper:{n:"수비 장인",tac:12,int:6,str:6,com:6,dri:-6,sho:-8},
  reader:{n:"길목 차단",int:12,vis:5,com:5,tac:2,pac:-4,dri:-5},
  allround:{n:"올라운더"}};
const CARCH_BY={df:["stopper","reader","tank","speed","maestro","allround"],cm:["maestro","engine","stopper","reader","magic","sniper","allround"],
  wg:["speed","magic","sniper","maestro","allround"],am:["magic","maestro","sniper","speed","allround"],fw:["sniper","tank","speed","magic","allround"]};
const CG_FIRST=["김","이","박","최","정","강","조","윤","장","임","한","오","서","신","권","황","안","송","류","홍"];
const CG_LAST=["두부","만두","호떡","콩떡","식빵","젤리","쫀득","찹쌀","단무지","말랑","보리","감자","고구마","떡볶","순대","라면","김밥","우동","꿀떡","치즈","모찌","호빵","깨비","도토리","마루","몽실","뭉치","별이","쿠키","팥빙","곰돌","냥냥","솜사탕","누룽지","약과","인절미","강냉이","붕어빵"];
const CG_TEAM=["꾹꾹","모래성","벽돌","번개","달팽이","파도","용광로","솔방울","북극성","호랑이","까치","고래","도깨비","무지개","불꽃","은하","다람쥐","바람","천둥","새싹","해일","얼음","노을","돌고래"];
const CG_SUF=["FC","유나이티드","시티","로버스","SC","원더러스"];
const CG_COL=["#ffd23f","#ff5d5d","#5d9bff","#7be07a","#c48bff","#ff9a3d","#3dd6d0","#ff7ac8","#f4eefc","#8a8f9c","#b8e04a","#ffb3b3"];
function cgName(rnd){return CG_FIRST[Math.floor(rnd()*CG_FIRST.length)]+CG_LAST[Math.floor(rnd()*CG_LAST.length)]}
// one outfielder of a position around overall `lv`
function cgPlayer(pos,lv,rnd,arch){const vr=CPOS[pos].vars[Math.floor(rnd()*2)].k;arch=arch||CARCH_BY[pos][Math.floor(rnd()*CARCH_BY[pos].length)];
  const st=cGen(pos,vr,lv,rnd),A=CARCH[arch];for(const [k] of CSTATS)st[k]=Math.round(clamp(st[k]+(A[k]||0)*(.7+rnd()*.6)+(rnd()-.5)*6,25,99));
  return{pos,var:vr,arch,st,name:cgName(rnd),ovr:cOVR(st,pos)}}
// keepers: reactions (침착성), dive (속도), handling (볼 컨트롤) and distribution (긴 패스) matter
function cgKeeper(lv,rnd){const st=cGen("cm","metro",lv,rnd);for(const k of ["com","pac","ctl","lpa"])st[k]=Math.round(clamp(lv+(rnd()-.4)*14,30,99));return{pos:"gk",st,name:cgName(rnd),ovr:Math.round((st.com+st.pac+st.ctl)/3)}}
// a club: formation, instructions (a philosophy with a few tweaks, or a manager's own mix) and a squad around `lv`
function cgTeam(rnd,lv,opt){opt=opt||{};const shapes=Object.keys(CSHAPES),shape=opt.shape||shapes[Math.floor(rnd()*shapes.length)];
  const phils=Object.keys(CPHIL);let phil=phils[Math.floor(rnd()*phils.length)],tac;
  if(opt.tac)tac=Object.assign({},opt.tac);else if(rnd()<.5){tac=Object.assign({},CPHIL[phil]);delete tac.n;for(let i=0;i<3;i++){const k=Object.keys(CTAC_KEYS)[Math.floor(rnd()*Object.keys(CTAC_KEYS).length)];tac[k]=Math.floor(rnd()*CTAC_KEYS[k][1].length)}}
  else{tac={};for(const k in CTAC_KEYS)tac[k]=Math.floor(rnd()*CTAC_KEYS[k][1].length);phil="custom"}
  const slots=CSHAPES[shape].map(sl=>cgPlayer(sl.pos,lv+(rnd()-.5)*10,rnd)),gk=cgKeeper(lv+(rnd()-.5)*10,rnd);
  const name=opt.name||CG_TEAM[Math.floor(rnd()*CG_TEAM.length)]+" "+CG_SUF[Math.floor(rnd()*CG_SUF.length)];
  return{name,color:opt.color||CG_COL[Math.floor(rnd()*CG_COL.length)],shapeName:shape,shape:CSHAPES[shape],phil,tac,lv,roster:{gk,slots},
    ovr:Math.round((slots.reduce((s,p)=>s+p.ovr,0)+gk.ovr)/(slots.length+1))}}
// a league: n clubs spread around a level, unique names, double round robin fixtures
function cgLeague(seed,n,lv,spread){const rnd=cRng(seed),teams=[],used=new Set();
  for(let i=0;i<n;i++){let t;do{t=cgTeam(rnd,lv+(rnd()-.5)*2*spread)}while(used.has(t.name));used.add(t.name);t.id=i;teams.push(t)}
  const fx=[];for(let a=0;a<n;a++)for(let b=0;b<n;b++)if(a!==b)fx.push([a,b]);for(let i=fx.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[fx[i],fx[j]]=[fx[j],fx[i]]}
  return{seed,teams,fixtures:fx}}
// cmNew team spec from a generated club
function cgSpec(T){return{name:T.name,color:T.color,phil:T.phil==="custom"?"pulse":T.phil,tac:T.tac,shape:T.shape,roster:T.roster,lv:T.lv}}
