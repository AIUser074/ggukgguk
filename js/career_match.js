"use strict";
// ================= ⚽ 커리어: 7대7 경기 엔진 =================
// Everything about one match lives in CM (no lobby state, no network): a fixed-step sim the career screen
// drives, 14 players (2 AI keepers), a referee (kick-ins, corners, goal kicks, offside in the final third,
// fouls), team AI that reads shape + instructions, and my player on FIFA-style keys.
const CFD={X0:120,X1:2320,Y0:120,Y1:1600,GH:260,GD:70,BR:11,R:13,S:.76,WW:2440,WH:1720,BOXD:300,BOXH:330,DUR:240};
CFD.L=CFD.X1-CFD.X0;CFD.GC=(CFD.Y0+CFD.Y1)/2;CFD.GY0=CFD.GC-CFD.GH/2;CFD.GY1=CFD.GC+CFD.GH/2;CFD.MX=(CFD.X0+CFD.X1)/2;CFD.HH=(CFD.Y1-CFD.Y0)/2;

// ---------- positions, stats ----------
const CPOS={
  df:{n:"수비수",d:"픽소",ab:"DF",vars:[{k:"sweep",n:"스위퍼",d:"뒤 공간을 지키는 최후방"},{k:"build",n:"빌더",d:"드리블로 직접 전진하는 수비수"}]},
  wg:{n:"윙어",d:"알라",ab:"WG",vars:[{k:"rail",n:"레일",d:"측면을 타고 크로스·킥인"},{k:"cut",n:"컷인",d:"안으로 파고들어 슛"}]},
  cm:{n:"중앙 미드필더",d:"허브",ab:"CM",vars:[{k:"metro",n:"메트로놈",d:"점유와 템포 조절"},{k:"pulse",n:"펄서",d:"압박의 선봉"}]},
  am:{n:"공격형 미드필더",d:"플로터",ab:"AM",vars:[{k:"shadow",n:"섀도우",d:"2선에서 침투"},{k:"over",n:"오버로더",d:"공 쪽에 붙어 수적 우위"}]},
  fw:{n:"공격수",d:"피보",ab:"FW",vars:[{k:"wall",n:"벽",d:"등지고 받아 연결"},{k:"hunt",n:"헌터",d:"수비 뒤로 침투"}]}};
const CSTATS=[["pac","속도"],["acc","가속"],["sta","체력"],["str","몸싸움"],["ctl","볼 컨트롤"],["dri","드리블"],["spa","짧은 패스"],["lpa","긴 패스"],["sho","슈팅"],["com","침착성"],["hea","헤딩"],["tac","태클"],["int","가로채기"],["vis","시야"]];
const CGROUPS=[["속도",["pac","acc"]],["슈팅",["sho","com"]],["패스",["spa","lpa","vis"]],["드리블",["dri","ctl"]],["수비",["tac","int","str"]],["피지컬",["sta","str","hea"]]];
const CW={df:{tac:2.5,int:2.5,str:2,spa:2,vis:1.5,lpa:1,hea:1.5,pac:1,com:1},wg:{pac:3,acc:2,dri:2.5,lpa:1.5,sho:1,sta:1.5,ctl:1},cm:{spa:3,vis:2.5,ctl:2,sta:2,tac:1,int:1.5,lpa:1.5,com:1},
  am:{dri:2.5,vis:2,spa:2,sho:2,ctl:2,acc:1.5,com:1},fw:{sho:3,com:2,str:1.5,ctl:2,hea:1.5,acc:1.5,pac:1}};
const CVAR={sweep:{int:3,pac:2},build:{dri:3,spa:2},rail:{lpa:3,sta:2},cut:{sho:3,dri:2},metro:{spa:3,vis:2,int:1},pulse:{sta:3,tac:2},shadow:{acc:3,sho:2},over:{ctl:3,dri:2},wall:{str:3,hea:2},hunt:{pac:3,acc:2}};
function cOVR(st,pos){const w=CW[pos]||CW.cm;let a=0,b=0;for(const k in w){a+=w[k]*(st[k]||40);b+=w[k]}return Math.round(a/b)}
function cGroup(st,keys){return Math.round(keys.reduce((s,k)=>s+(st[k]||0),0)/keys.length)}
// stats for a player of a position at about `lv` overall
function cGen(pos,vr,lv,rnd){const w=CW[pos],v=CVAR[vr]||{},st={};for(const [k] of CSTATS){const e=(w[k]||0)+(v[k]||0)*.7;st[k]=Math.round(clamp(lv-9+e*3.2+(rnd()-.5)*8,25,95))}
  let o=cOVR(st,pos);for(let i=0;i<8&&Math.abs(o-lv)>1;i++){const d=lv-o;for(const k in st)st[k]=Math.round(clamp(st[k]+d,25,95));o=cOVR(st,pos)}return st}
function cRng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}

// shape "다이아": slot → base anchor (u = 0 own goal … 1 their goal, v = −1 … 1 across)
// 2-1-2-1: two centre-backs, a holding midfielder screening them, two wide men, a striker
const CSHAPE=[{pos:"df",u:.2,v:-.42},{pos:"df",u:.2,v:.42},{pos:"cm",u:.37,v:0,ab:"DM"},{pos:"wg",u:.56,v:-.74},{pos:"wg",u:.56,v:.74},{pos:"fw",u:.8,v:0}];
// diamond 2-1-1-2 for a side built around a no.10
const CSHAPE_AM=[{pos:"df",u:.2,v:-.42},{pos:"df",u:.2,v:.42},{pos:"cm",u:.37,v:0,ab:"DM"},{pos:"am",u:.6,v:0},{pos:"fw",u:.8,v:-.3},{pos:"fw",u:.8,v:.3}];
// the formation book (6 outfielders): name → slots
const CSHAPES={
  "2-1-2-1":CSHAPE,
  "다이아 2-1-1-2":CSHAPE_AM,
  "3-2-1":[{pos:"df",u:.19,v:-.62},{pos:"df",u:.17,v:0},{pos:"df",u:.19,v:.62},{pos:"cm",u:.45,v:-.36},{pos:"cm",u:.45,v:.36},{pos:"fw",u:.8,v:0}],
  "3-1-2":[{pos:"df",u:.19,v:-.62},{pos:"df",u:.17,v:0},{pos:"df",u:.19,v:.62},{pos:"cm",u:.4,v:0,ab:"DM"},{pos:"fw",u:.78,v:-.32},{pos:"fw",u:.78,v:.32}],
  "2-2-2":[{pos:"df",u:.2,v:-.42},{pos:"df",u:.2,v:.42},{pos:"cm",u:.42,v:-.38},{pos:"cm",u:.42,v:.38},{pos:"fw",u:.78,v:-.32},{pos:"fw",u:.78,v:.32}],
  "박스 2-2-1-1":[{pos:"df",u:.2,v:-.42},{pos:"df",u:.2,v:.42},{pos:"cm",u:.38,v:-.3,ab:"DM"},{pos:"cm",u:.4,v:.3},{pos:"am",u:.6,v:0},{pos:"fw",u:.8,v:0}],
  "제로톱 2-1-3":[{pos:"df",u:.2,v:-.42},{pos:"df",u:.2,v:.42},{pos:"cm",u:.37,v:0,ab:"DM"},{pos:"wg",u:.62,v:-.7},{pos:"am",u:.68,v:0},{pos:"wg",u:.62,v:.7}],
  "1-2-2-1":[{pos:"df",u:.18,v:0},{pos:"cm",u:.36,v:-.4,ab:"DM"},{pos:"cm",u:.36,v:.4},{pos:"wg",u:.58,v:-.74},{pos:"wg",u:.58,v:.74},{pos:"fw",u:.8,v:0}]};
// where each slot goes when we have the ball (the "in possession" shape). wingers go high and wide to pin their full-backs, a back three's
// outside men step up and out, midfielders push on: the defensive slots alone left one-striker shapes with nobody up there in attack
{const A={"2-1-2-1":[[.26,-.5],[.26,.5],[.42,0],[.72,-.6],[.72,.6],[.8,0]],"다이아 2-1-1-2":[[.26,-.5],[.26,.5],[.42,0],[.66,0],[.8,-.28],[.8,.28]],
  "3-2-1":[[.3,-.72],[.2,0],[.3,.72],[.58,-.42],[.58,.42],[.8,0]],"3-1-2":[[.3,-.72],[.2,0],[.3,.72],[.45,0],[.8,-.3],[.8,.3]],
  "2-2-2":[[.26,-.48],[.26,.48],[.48,-.4],[.48,.4],[.8,-.3],[.8,.3]],"박스 2-2-1-1":[[.26,-.5],[.26,.5],[.42,-.3],[.5,.32],[.68,0],[.8,0]],
  "제로톱 2-1-3":[[.26,-.5],[.26,.5],[.42,0],[.74,-.58],[.7,0],[.74,.58]],"1-2-2-1":[[.22,0],[.45,-.42],[.45,.42],[.72,-.6],[.72,.6],[.8,0]]};
  for(const k in A)if(CSHAPES[k])CSHAPES[k].forEach((sl,i)=>{sl.au=A[k][i][0];sl.av=A[k][i][1]});CSHAPE.forEach((sl,i)=>{sl.au=A["2-1-2-1"][i][0];sl.av=A["2-1-2-1"][i][1]})}
// team instructions: philosophy presets fill these, a manager (or the analysis tool) can override any of them
const CTAC_KEYS={tempo:["템포",["느리게","보통","빠르게"]],pas:["빌드업",["짧게","섞어서","직선적"]],chan:["공격 방향",["중앙","균형","측면"]],runs:["침투",["적게","보통","자주"]],cross:["크로스",["적게","보통","자주"]],shoot:["슈팅",["신중","보통","적극"]],
  press:["압박",["내려서","중간","전방"]],line:["수비 라인",["낮게","중간"]],width:["폭",["좁게","보통","넓게"]],mark:["수비 방식",["지역","대인","대인 하이프레스 (커버 1명)","지역 (위치 고수)"]],trans:["공 뺏은 직후",["재정비","보통","즉시 전진"]],combo:["2대1 패스 (주고 들어가기)",["적게","보통","자주"]],screen:["스크린 플레이",["안 함","막아주고 침투","막아주고 빠져서 받기"]],dbl:["협력 수비",["1대1 맡기기","상황별","적극 협력"]],
  cpress:["공 잃은 직후",["바로 물러서기","보통","즉시 재압박"]],rest:["후방 잔류",["1명","2명","3명"]],trap:["오프사이드 트랩",["안 함","함"]],
  gkplay:["골키퍼 운영",["골문 지키기","스위퍼 키퍼","빌드업 가담"]],state:["경기 운영",["점수 무관","리드 시 잠그기 (시간 끌기 포함)","지면 총공세","리드 시 잠그기 + 지면 총공세"]],foul:["전술적 파울",["안 함","역습 끊기"]],
  pivot:["피보 플레이",["안 씀","피보에게 붙이기"]],overload:["측면 과부하",["안 함","공 쪽 몰기 후 전환"]],setp:["세트피스",["짧게 이어가기","섞어서","박스로 띄우기"]],rotate:["포지션 로테이션",["고정","로테이션 (패스하고 올라가기)"]],thru:["스루 패스",["신중하게","보통","과감하게"]],
  crt:["크로스 종류",["낮게 깔아서","섞어서","높게 띄워서"]],crp:["크로스 지점",["보통","바이라인까지 파고들기"]],side:["공격 쪽",["균형","왼쪽 위주","오른쪽 위주"]],fin:["상대 몰기",["기본 (측면으로)","안쪽으로"]],xdef:["크로스 수비",["보통","허용 (박스 지키기)"]],tkl:["팀 태클",["신중하게","보통","거칠게"]],crea:["창의성",["규율","보통","자유"]],gkd:["골키퍼 배급",["보통","빠르게 (역습 시작)"]]};
// per-player instructions (team spec .pi[slot]): cr = break forward in support when we win it back
const CPI_KEYS={cr:["역습 지원 침투",["안 함","뜀"]],th:["스루 패스",["팀 따름","신중하게","보통","과감하게"]],ps:["패스 길이",["팀 따름","짧게","섞어서","길게"]],sh:["슈팅",["팀 따름","신중","보통","적극"]],
  dr:["드리블",["팀 따름","줄이기","보통","자주"]],ru:["뒷공간 침투",["팀 따름","적게","보통","자주"]],cx:["크로스",["팀 따름","적게","보통","자주"]],tk:["태클",["팀 따름","신중하게","보통","과감하게"]],
  tb:["수비 가담",["팀 따름","최소 (역습 대기)","보통","적극"]],fr:["위치",["팀 따름","위치 지키기","보통","자유롭게 (프리롤)"]],fd:["볼 관여도",["보통","적게 (피하기)","많이","에이스"]],
  wd:["위치 폭",["팀 따름","안쪽으로 좁히기","넓게 서기"]],ci:["공 잡으면",["팀 따름","안쪽으로 파고들기","측면으로 돌파"]],ov:["측면 지원",["팀 따름","오버래핑","언더래핑"]],hu:["등지고 버티기 (타겟맨)",["안 함","함"]],
  cd:["개인 압박",["팀 따름","적게","많이"]],mk:["전담 마크",["없음","상대 에이스","상대 최전방","상대 플레이메이커"]],rk:["패스 위험도",["팀 따름","안전하게","과감하게"]],gp:["공 잃은 직후",["팀 따름","즉시 재압박","물러서기"]]};
// per-player value: 0 in the spec = follow the team, 1..3 = the player's own setting (0..2)
const cPI=(p,k,tv)=>p.pi&&p.pi[k]?p.pi[k]-1:tv;
// ball involvement instruction: team-mates look for the ace first and "more" men next, and steer clear of a man set to "less"
const cFeed=q=>[0,-.35,.35,.7][(q.pi&&q.pi.fd)|0]||0;
// a player's own instruction wins over the team's; th is stored as 0 = follow the team, 1..3 = 신중/보통/과감
const cThru=p=>p.pth?p.pth-1:(CM.teams[p.t].tac.thru??1);
// instructions a preset doesn't mention
const CTAC_DEF={cpress:1,rest:1,trap:0,gkplay:0,state:0,foul:0,pivot:0,overload:0,setp:1,rotate:0,thru:1,crt:1,crp:0,side:0,fin:0,xdef:0,tkl:1,crea:1,gkd:0};
const CPHIL={pulse:{n:"펄스 프레스",thru:2,tempo:2,press:2,line:1,width:1,pas:1,chan:1,runs:2,cross:1,shoot:1,mark:0,trans:2,combo:1,screen:1,dbl:2,cpress:2,rest:1,trap:1,gkplay:1,state:2,foul:1,pivot:0,overload:0,setp:1,rotate:0},carousel:{n:"회전목마",thru:0,tempo:0,press:1,line:1,width:1,pas:0,chan:0,runs:1,cross:0,shoot:0,mark:0,trans:0,combo:2,screen:2,dbl:1,cpress:2,rest:1,trap:0,gkplay:2,state:1,foul:0,pivot:0,overload:1,setp:0,rotate:1},
  counter:{n:"카운터 레일",thru:2,tempo:2,press:0,line:0,width:2,pas:2,chan:2,runs:2,cross:2,shoot:1,mark:0,trans:2,combo:0,screen:0,dbl:1,cpress:0,rest:2,trap:0,gkplay:0,state:1,foul:1,pivot:0,overload:0,setp:2,rotate:0},pivo:{n:"피보 게임",thru:1,tempo:1,press:1,line:1,width:2,pas:2,chan:0,runs:1,cross:1,shoot:1,mark:1,trans:1,combo:2,screen:2,dbl:0,cpress:1,rest:1,trap:0,gkplay:0,state:0,foul:0,pivot:1,overload:0,setp:1,rotate:0}};
// individual roles: where they stand, what they look for, how they defend
// appetite for the killer ball in behind (Gerrard→Torres): playmakers gamble, destroyers don't
const CRISK={metro:.95,over:.8,shadow:.65,cut:.55,build:.5,wall:.45,rail:.4,pulse:.3,hunt:.25,sweep:.1};
const CROLE={sweep:{n:"스위퍼",d:"맨 뒤 커버, 공격 가담 X",depth:-.06,width:.9,drift:.1,run:0,box:0,cross:.1,shoot:-.4,drib:-.3,press:-.6,drop:0,maxU:.45},
  build:{n:"빌더",d:"공 들고 전진, 첫 패스",depth:.02,width:.9,drift:.15,run:.1,box:0,cross:.3,shoot:-.1,drib:.4,press:0,drop:0,maxU:.62},
  rail:{n:"레일",d:"터치라인 타고 크로스",depth:.03,width:1.22,drift:0,run:.5,box:.15,cross:1,shoot:-.1,drib:.1,press:0,drop:0,maxU:.92},
  cut:{n:"컷인",d:"안쪽으로 파고들어 슛",depth:.04,width:.85,drift:.1,run:.8,box:.7,cross:.15,shoot:.45,drib:.35,press:0,drop:0,maxU:.92,invert:1},
  metro:{n:"메트로놈",d:"내려와 받고 템포 조절",depth:-.05,width:1,drift:.2,run:0,box:0,cross:.3,shoot:-.1,drib:-.1,press:0,drop:1,maxU:.7},
  pulse:{n:"펄서",d:"압박 선봉, 박스 투 박스",depth:.03,width:1,drift:.25,run:.3,box:.35,cross:.2,shoot:.1,drib:.1,press:.6,drop:0,maxU:.85},
  shadow:{n:"섀도우",d:"2선에서 늦게 박스 침투",depth:.02,width:.9,drift:.15,run:.9,box:1,cross:.1,shoot:.35,drib:.1,press:.1,drop:0,maxU:.93},
  over:{n:"오버로더",d:"공 쪽으로 붙어 수적 우위",depth:0,width:.7,drift:.4,run:.2,box:.45,cross:.3,shoot:.1,drib:.35,press:.2,drop:0,maxU:.9},
  wall:{n:"벽",d:"등지고 받아 연결",depth:-.03,width:.8,drift:.1,run:.2,box:1.1,cross:0,shoot:.25,drib:-.1,press:.1,drop:.6,maxU:.93,hold:1},
  hunt:{n:"헌터",d:"수비 뒤 공간 침투",depth:.05,width:1,drift:0,run:1.3,box:1.2,cross:0,shoot:.35,drib:.1,press:.2,drop:0,maxU:.95}};
const cRole=p=>CROLE[p.var]||CROLE.metro;

// ---------- match state ----------
let CM=null;
const C_LINECOL={gk:"#e6a400",df:"#2f6fe0",cm:"#1fa65a",am:"#1fa65a",wg:"#e53950",fw:"#e53950"};
// ---------- recorder (analysis tool): events + 5 Hz samples, only when M.rec ----------
function cmLog(type,o){const M=CM;if(!M||!M.rec)return null;const e=Object.assign({type,t:Math.round(M.clock*100)/100},o);M.log.push(e);return e}
function cmResolve(res,by){const M=CM;if(!M||!M.open)return;const e=M.open,B=M.ball;e.res=res;e.rx=Math.round(B.x);e.ry=Math.round(B.y);if(by)e.rp=by.id;e.dur=Math.round((M.clock-e.t)*100)/100;M.open=null}
function cmSample(){const M=CM;if(!M.rec)return;const B=M.ball;if(M.clock<(M.smpT||0))return;M.smpT=M.clock+.2;
  const row=[Math.round(M.clock*10)/10,Math.round(B.x),Math.round(B.y),Math.round(B.z),B.own?B.own.id:B.held?B.held.id:-1,M.phase==="play"?1:0];for(const p of M.ps)row.push(Math.round(p.x),Math.round(p.y));M.smp.push(row)}
const cFlat=v=>{const st={};for(const [k] of CSTATS)st[k]=v;return st};
// colours: how far apart two kits look (weighted RGB), a contrasting headband, keepers unlike both teams
function cHex(c){const h=c.replace("#","");return[0,2,4].map(i=>parseInt(h.substr(i,2),16))}
function cColDist(a,b){const x=cHex(a),y=cHex(b),r=(x[0]+y[0])/2,dr=x[0]-y[0],dg=x[1]-y[1],db=x[2]-y[2];return Math.sqrt((2+r/256)*dr*dr+4*dg*dg+(2+(255-r)/256)*db*db)}
function cTxt(c){const [r,g,b]=cHex(c);return(r*.3+g*.59+b*.11)<70?"#c9c9da":c}
function cBand(c){const [r,g,b]=cHex(c);return(r*.3+g*.59+b*.11)>200?"#2b2240":"#ffffff"}
const C_GK=["#2b2b3a","#2ce0c0","#ff8c1a","#f4f4f8","#9aa0b4","#c8f03c"];
function cGkCol(teams,t){const used=teams.map(x=>x.color);const sc=c=>Math.min(...used.map(u=>cColDist(c,u)),cColDist(c,"#4fb15a"));const order=C_GK.slice().sort((a,b)=>sc(b)-sc(a));return order[t]}
const cU=(t,x)=>t===0?(x-CFD.X0)/CFD.L:(CFD.X1-x)/CFD.L,cX=(t,u)=>t===0?CFD.X0+u*CFD.L:CFD.X1-u*CFD.L;
const cSg=t=>t===0?1:-1,cGX=t=>t===0?CFD.X1:CFD.X0,cOX=t=>t===0?CFD.X0:CFD.X1; // attack direction, goal I attack, goal I defend
const cDist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function cmNew(o){const rnd=cRng(o.seed||Date.now());
  const M={rec:!!o.rec,log:[],smp:[],open:null,rnd,clock:0,score:[0,0],phase:"ko",rs:null,ps:[],t:0,half:1,msg:null,ev:[],
    ball:{x:CFD.MX,y:CFD.GC,z:0,vx:0,vy:0,vz:0,own:null,last:null,lastT:-1,rk:false,spin:0},
    teams:o.teams.map((tm,i)=>({i,name:tm.name,color:tm.color,band:cBand(tm.color),phil:tm.phil,tac:cTacFix(Object.assign({},CTAC_DEF,CPHIL[tm.phil]||CPHIL.pulse,tm.tac||{})),gk:null})),
    me:null,stats:{pass:0,passOk:0,shot:0,onT:0,goal:0,ast:0,key:0,tkl:0,int:0,drb:0,lost:0,foul:0,inZone:0,zoneN:0,touch:0},pend:null,stealT:-9,koT:1};
const cLook=(r,color)=>{const hat=r()<.7?1+Math.floor(r()*20):0,face=r()<.3?1+Math.floor(r()*11):0,back=r()<.08?1+Math.floor(r()*6):0;return{color,hat:typeof lookEnc==="function"?lookEnc({hat,face,fit:0,back}):hat%8,eye:Math.floor(r()*(typeof EYES!=="undefined"?EYES.length:4))}};
  const names=["두부","만두","호떡","콩떡","식빵","젤리","쫀득","찹쌀","단무지","말랑","보리","감자","고구마","떡볶","순대","라면","김밥","우동","꿀떡","치즈","모찌","호빵","깨비","도토리","마루","몽실","뭉치","별이","쿠키","팥빙"];let ni=Math.floor(rnd()*names.length);
  for(let t=0;t<2;t++){const T=M.teams[t],lv=o.teams[t].lv||52;
    const gk={id:t*10,t,gk:true,pos:"gk",x:cOX(t)+cSg(t)*30,y:CFD.GC,vx:0,vy:0,dir:{x:cSg(t),y:0},st:o.teams[t].roster?Object.assign({},o.teams[t].roster.gk.st):o.teams[t].flat?cFlat(o.teams[t].flat):cGen("cm","metro",lv,rnd),dist:0,sta:1,s:"ok",until:0,human:false,look:cLook(rnd,cGkCol(o.teams,t)),name:o.teams[t].roster?o.teams[t].roster.gk.name:names[(ni++)%names.length],kst:0,kdv:0,kuntil:0,krt:0,ksv:0,kerr:0,br:{}};
    T.gk=gk;M.ps.push(gk);
    (o.teams[t].shape||(t===0&&o.me&&o.me.pos==="am"?CSHAPE_AM:CSHAPE)).forEach((sl,i)=>{const mine=t===0&&o.me&&!M.me&&o.me.pos===sl.pos;const RS=o.teams[t].roster&&o.teams[t].roster.slots[i],vr=mine?o.me.var:RS?RS.var:CPOS[sl.pos].vars[Math.floor(rnd()*2)].k;
      const SA=o.teams[t].shapeA&&o.teams[t].shapeA[i],p={id:t*10+i+1,t,gk:false,pos:sl.pos,ab:sl.ab,var:vr,slot:i,bu:sl.u,bv:sl.v,au:SA?SA.u:sl.au??sl.u,av:SA?SA.v:sl.av??sl.v,x:0,y:0,vx:0,vy:0,dir:{x:cSg(t),y:0},st:mine?Object.assign({},o.me.stats):RS?Object.assign({},RS.st):o.teams[t].flat?cFlat(o.teams[t].flat):cGen(sl.pos,vr,lv+(rnd()-.5)*6,rnd),dist:0,
        sta:1,s:"ok",until:0,human:!!mine,look:mine?o.me.look:cLook(rnd,o.teams[t].color),name:mine?o.me.name:RS?RS.name:names[(ni++)%names.length],br:{},clCd:0,kickCd:0,skCd:0,tkCd:0,imm:0,offs:false,ix:0,iy:0,spr:false,cr:!!(o.teams[t].pi&&o.teams[t].pi[i]&&o.teams[t].pi[i].cr),pth:(o.teams[t].pi&&o.teams[t].pi[i]&&o.teams[t].pi[i].th)|0,pi:Object.assign({},o.teams[t].pi&&o.teams[t].pi[i]||{})};
      {/* the old per-player hybrid instructions are just a second slot: turn them into one */const sd=p.bv?Math.sign(p.bv):(p.id%2?1:-1),ah=p.pi.ah|0,dh=p.pi.dh|0;if(ah===1){p.au=.42;p.av=p.bv*.5}else if(ah===2){p.au=.64;p.av=sd*.42}else if(ah===3){p.au=.62;p.av=sd*.8}if(dh===1){p.bu=.19;p.bv=sd*.42}delete p.pi.ah;delete p.pi.dh}
      if(mine)M.me=p;M.ps.push(p)})}
  for(const p of M.ps)if(p.st.int==null)p.st.int=Math.round(p.st.tac*.6+(p.st.vis??p.st.tac)*.4);
  CM=M;cmKickoff(0);return M}
// where the loose ball really goes: same physics as cmBallStep (air drag, bounce, ground drag), cached per frame
function cmBallPath(){const M=CM,B=M.ball;let cu=B.curl||0;const sk=B.sk;const K0=M.bpK;if(M.bp&&K0&&K0.c===M.clock&&K0.vx===B.vx&&K0.vy===B.vy&&K0.vz===B.vz&&K0.x===B.x&&K0.cu===(B.curl||0))return M.bp;const key={c:M.clock,vx:B.vx,vy:B.vy,vz:B.vz,x:B.x,cu:B.curl||0};const P=[];let x=B.x,y=B.y,z=B.z,vx=B.vx,vy=B.vy,vz=B.vz,bn=B.bnc,land=null;const dt=1/30;
  for(let i=0;i<=75;i++){const t=i*dt;if(i%2===0)P.push({t,x,y,z});const air=z>0;const fr=Math.pow(air?.8:sk&&Math.hypot(vx,vy)>350?.62:CFR,dt);vx*=fr;vy*=fr;if(cu){const a=cu*dt,c=Math.cos(a),s2=Math.sin(a),nx=vx*c-vy*s2;vy=vx*s2+vy*c;vx=nx;cu*=Math.pow(.2,dt)}x+=vx*dt;y+=vy*dt;
    if(air||vz>0){vz-=1500*dt;z+=vz*dt;if(z<=0){z=0;if(!land)land={x,y,t};if(vz<-200){vz=-vz*.3;z=.01;if(!bn){vx*=.5;vy*=.5}bn=1}else vz=0}}if(x<CFD.X0-60||x>CFD.X1+60||y<CFD.Y0-30||y>CFD.Y1+30)break}
  M.bpK=key;M.bp=P;P.land=land||P[P.length-1];return P}
// the spot the defence should read: where a loose ball will come down / stop
function cmBallSpot(){const B=CM.ball;if(B.own||B.held||Math.hypot(B.vx,B.vy)<60)return B;const P=cmBallPath();return B.z>20||B.vz>0?P.land:P[Math.min(P.length-1,12)]}
// a long ball only works if my man gets to where it drops before theirs do: positive = seconds to spare
function cmLongEdge(t,q,tg){const l=cDist(CM.ball,tg),T=.55+l/1600,re=Math.max(0,cDist(q,tg)-20)/cmSpeed(q);let de=9;for(const o of CM.ps){if(o.t===t||o.red)continue;if(o.gk&&!(Math.abs(tg.x-cOX(o.t))<CFD.BOXD&&Math.abs(tg.y-CFD.GC)<CFD.BOXH))continue;de=Math.min(de,Math.max(0,cDist(o,tg)-30)/(o.gk?380:cmSpeed(o))+.25)}return Math.min(de,T+.4)-Math.max(re,T*.5)}
// football brain = average of all attributes (all-99 -> near-perfect reading of the game)
// stat scale: 30 = university bench, 99 = Messi/Ronaldo
function cS(v){return clamp(((v??50)-30)/69,-.2,1)}
function cRamp(v,lo,hi){return clamp((v-lo)/(hi-lo),0,1)}
// game reading split by domain, each from the stats that belong to it (0.3..0.99):
// a = attacking reads (pass choice, vision, runs), c = on-ball choices (dribble/hold/shoot), d = defensive reads (line, runners, shifting), r = reaction
function cIQx(p,k){const S=p.st,v=k==="a"?S.vis*.45+S.spa*.25+S.lpa*.1+S.com*.2:k==="c"?S.dri*.35+S.ctl*.35+S.com*.3:k==="d"?(S.int??S.tac)*.35+S.tac*.15+S.com*.2+S.vis*.15+S.hea*.15:S.com*.65+S.vis*.35;return clamp(v/100,.3,.99)}
function cIQ(p){if(p.iq==null){let s=0,n=0;for(const [k] of CSTATS){s+=p.st[k]||50;n++}p.iq=clamp(s/n/100,.3,.99)}return p.iq}
// is the human actually doing the job the bots would hand him? (bots must not wait on a player who isn't coming)
function cmHumanOn(h,tg,rad){if(!h.human)return true;if(cDist(h,tg)<rad)return true;const sp=Math.hypot(h.vx,h.vy);if(sp<120)return false;return((tg.x-h.x)*h.vx+(tg.y-h.y)*h.vy)/(sp*(cDist(h,tg)||1))>.6}
// the referee lets a live attack finish before blowing for half/full time (up to a few seconds)
// where a defender thinks a man is: he watches the ball, so a man running off his blind side (behind his shoulder)
// is only picked up on the next shoulder check; better defenders check more often
function cmSeen(p,q,dt){const B=CM.ball,br=p.br,S=br.seen||(br.seen={});let m=S[q.id];if(!m||CM.clock-m.t>.5)m=S[q.id]={x:q.x,y:q.y,t:CM.clock};
  const fx=B.x-p.x,fy=B.y-p.y,fl=Math.hypot(fx,fy)||1,dx=q.x-p.x,dy=q.y-p.y,dl=Math.hypot(dx,dy)||1,vis=(fx*dx+fy*dy)/(fl*dl)>-.3||dl<45;
  const k=1-Math.exp(-dt*(vis?14:(1.1+3.2*cIQx(p,"d"))*(1-cFat(p)*.5)));/* a tired man checks his shoulder less */m.x+=(q.x-m.x)*k;m.y+=(q.y-m.y)*k;m.t=CM.clock;return m}
// how much of the goal mouth you can see from a spot (radians): the real measure of a chance, more than distance
function cGoalAng(t,q){const gx=cGX(t),a1=Math.atan2(CFD.GY0-q.y,gx-q.x),a2=Math.atan2(CFD.GY1-q.y,gx-q.x);return Math.abs(Math.atan2(Math.sin(a1-a2),Math.cos(a1-a2)))}
// where to run to meet a moving man: where he will be by the time I get there (a cut-off angle, not his heels).
// reading it well is a defending skill: a poor reader leads him less and ends up chasing
function cmCutoff(p,car){const vq=cmSpeed(p)*1.15,lead=.45+.55*cIQx(p,"d");let P={x:car.x,y:car.y};for(let i=0;i<4;i++){const t=Math.min(1.2,cDist(p,P)/vq)*lead;P={x:car.x+car.vx*t,y:car.y+car.vy*t}}return cIn(P.x,P.y)}
// expected goals for a shot from where it's struck: how much goal you can see and how far, then bodies in the way,
// the keeper's position, a header, pressure. calibrated to the usual xG shape (6m central ≈ .4, 10m ≈ .15, 15m ≈ .06)
// the part of the goal the keeper doesn't cover from here (radians): his body and reach take a slice out of the mouth, a bigger one the closer he is
function cOpenAng(t,q){const gx=cGX(t),a1=Math.atan2(CFD.GY0-q.y,gx-q.x),a2=Math.atan2(CFD.GY1-q.y,gx-q.x),lo=Math.min(a1,a2),hi=Math.max(a1,a2),K=CM.teams[1-t].gk;if(!K||K.red)return hi-lo;
  const kd=Math.max(20,cDist(K,q));if((K.x-q.x)*cSg(t)<-10)return hi-lo;const ka=Math.atan2(K.y-q.y,K.x-q.x),w=Math.atan((40+cS(K.st.com)*8)/kd),kl=Math.max(lo,ka-w),kh=Math.min(hi,ka+w);
  return Math.max(0,(hi-lo)-Math.max(0,kh-kl)*.85)}
function cXG(p){const M=CM,B=M.ball,t=p.t,gx=cGX(t),d=Math.hypot(gx-B.x,CFD.GC-B.y)/40,a=cGoalAng(t,B);if(M.phase==="restart"&&M.rs&&M.rs.type==="pk")return .76;
  let x=-2.55+2.8*a-.07*d;const head=B.z>26;if(head)x-=.75;let xg=1/(1+Math.exp(-x));/* the keeper's position: the share of the mouth he leaves open */if(!head&&a>.01)xg*=Math.pow(clamp(cOpenAng(t,B)/a,.12,1),.8);
  const a1=Math.atan2(CFD.GY0-B.y,gx-B.x),a2=Math.atan2(CFD.GY1-B.y,gx-B.x),lo=Math.min(a1,a2)-.05,hi=Math.max(a1,a2)+.05;let blk=0,prs=0;
  for(const o of M.ps){if(o.t===t||o.red)continue;const od=Math.hypot(o.x-B.x,o.y-B.y);if(!o.gk&&od<60)prs++;if(o.gk)continue;const oa=Math.atan2(o.y-B.y,o.x-B.x);if((o.x-B.x)*cSg(t)>0&&oa>lo&&oa<hi&&od<d*40)blk++}
  xg*=Math.pow(.72,Math.min(blk,3))*(prs?.82:1);const K=M.teams[1-t].gk,kOff=Math.hypot(K.x-gx,K.y-CFD.GC);if(kOff>200&&!head)xg=xg+(1-xg)*clamp((kOff-200)/300,0,.75);
  // through on goal: nobody left between him and the keeper — the one-on-one is the classic big chance
  const left=M.ps.filter(o=>o.t!==t&&!o.gk&&!o.red&&(o.x-B.x)*cSg(t)>0).length;if(!left&&!head)xg=xg+(1-xg)*.38*clamp((17-d)/10,0,1);M._xgOne=!left;
  return Math.round(clamp(xg,.01,.97)*1000)/1000}
function cmLiveAttack(){const M=CM,B=M.ball;if(B.held)return false;const tm=B.own?B.own.t:B.lastT;if(tm==null||tm<0)return false;if(B.own&&B.own.gk)return false;if(!B.own&&Math.hypot(B.vx,B.vy)<60&&B.z<5)return false;const u=cU(tm,B.x);if(u>=.58)return true;
  // a break still going forward with few of them back: a referee lets it run even from the middle
  const fv=(B.own?B.own.vx:B.vx)*cSg(tm),back=M.ps.filter(q=>q.t!==tm&&!q.gk&&!q.red&&cU(tm,q.x)>u).length;return u>=.3&&fv>110&&back<=3}
// acceleration time constant: v(t)=v_top*(1-e^(-t/tau))
// rolling ball: fraction of its speed a ground ball keeps after one second (rolling resistance + air drag, lumped exponential).
// 0.36 made a 20 m/s pass lose ~20 m/s^2 - about four times real grass - so a through ball died before it reached the space behind
const CFR=.55,CFK=-Math.log(CFR);
const cFat=p=>clamp((.7-(p.sta??1))/.7,0,1),cTau=p=>(.52-cS(p.st.acc)*.2)*(1+cFat(p)*.4);
// how far a player gets in t seconds along a direction, starting from his current speed (va) toward top speed vq
const cReach=(p,vq,va,t)=>{const tau=cTau(p),tt=Math.max(0,t-.08);return vq*tt-(vq-Math.min(va,vq))*tau*(1-Math.exp(-tt/tau))};
// extra time a player loses getting up to speed toward a spot (momentum already in that direction counts)
const cLag=(o,T,s)=>{const d=cDist(o,T)||1,va=Math.max(0,(o.vx*(T.x-o.x)+o.vy*(T.y-o.y))/d),deep=cU(o.t,T.x)<.3?.5:1;return cTau(o)*.85*deep*(1-Math.min(va,s)/s)};
// an opponent racing for a spot, modelled like our own runners: he first has to see it (reaction), then accelerate from
// the speed he already has toward it. (before, defenders were assumed at top speed at once, which killed every through ball)
const cReact=o=>o.gk?.22:.14+(1-cIQx(o,"d"))*.12;
function cOppTime(o,T,pad){const d=Math.max(0,cDist(o,T)-pad);if(d<=0)return cReact(o)*.5;const vq=o.gk?380:cmSpeed(o)*1.2,dl=cDist(o,T)||1,va=Math.max(0,(o.vx*(T.x-o.x)+o.vy*(T.y-o.y))/dl);
  let lo=0,hi=4;for(let k=0;k<14;k++){const mid=(lo+hi)/2;if(cReach(o,vq,va,mid)>=d)hi=mid;else lo=mid}return cReact(o)+hi+cTurnT(o,T)}
// body orientation: a man facing the ball has to turn before he can sprint for space behind him (a full about-turn ~0.25-0.4 s);
// one already running that way loses nothing (a man running the other way has to stop and turn, which costs about the same)
// the channel between two men on their back line (full-back / centre-back) closest to yref
function cmGapY(t,line,yref){const ln=CM.ps.filter(q=>q.t!==t&&!q.gk&&!q.red&&cU(t,q.x)>line-.12).map(q=>q.y).concat([CFD.Y0+60,CFD.Y1-60]).sort((a,c)=>a-c);let gy=yref,gb=-1e9;
  for(let k=0;k+1<ln.length;k++){const w=ln[k+1]-ln[k],my=(ln[k]+ln[k+1])/2,sc=w-Math.abs(my-yref)*.9-(Math.abs(my-CFD.GC)>CFD.HH*.75?120:0);if(sc>gb){gb=sc;gy=my}}return gy}
// how far off his man a marker stands: tight when the man is near the ball or our goal, up to ~4.5 m off (and shifted toward the
// ball, guarding the lane and the space) when he's far from play - close enough to get there while a pass travels
function cmMarkSpot(d,m,G0,base){const B=CM.ball,db=cDist(m,B),dg=cDist(m,G0),loose=clamp((db-220)/600,0,1)*clamp((dg-260)/500,0,1),off=base+loose*140,ml=Math.max(1,dg),bl=Math.max(1,db);
  return{x:m.x+(G0.x-m.x)/ml*off*.7+(B.x-m.x)/bl*off*.5,y:m.y+(G0.y-m.y)/ml*off*.7+(B.y-m.y)/bl*off*.5}}
// 대인 하이프레스: every outfield man takes one opponent for the whole pitch, the deepest stays spare as cover, and their least
// dangerous man (the deepest) is left free. kept between frames; two men swap only when crossing makes it clearly better,
// and the swap costs a moment (the man handed over is seen late)
function cmManAssign(t){const M=CM,c=M._mm||(M._mm={}),D=cmField(t),A=cmField(1-t),key=D.map(d=>d.id).join()+"|"+A.map(a=>a.id).join();let S=c[t];
  if(!S||S.key!==key||M.clock>S.t+6){const cover=D.slice().sort((a,b)=>cU(t,a.x)-cU(t,b.x))[0],att=A.slice().sort((a,b)=>cU(t,b.x)-cU(t,a.x)),free=att.length>=D.length?att[att.length-1]:null;
    const map={},taken=new Set();for(const a of att){if(a===free)continue;let best=null,bd=1e9;for(const d of D){if(d===cover||taken.has(d.id))continue;const dd=cDist(d,a);if(dd<bd){bd=dd;best=d}}if(best){map[best.id]=a.id;taken.add(best.id)}}
    S=c[t]={key,t:M.clock,map,cover:cover.id,swapT:0};return S}
  if(M.clock>S.swapT+.8){const ids=Object.keys(S.map);for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){const d1=M.ps.find(q=>q.id==ids[i]),d2=M.ps.find(q=>q.id==ids[j]),a1=M.ps.find(q=>q.id===S.map[ids[i]]),a2=M.ps.find(q=>q.id===S.map[ids[j]]);if(!d1||!d2||!a1||!a2)continue;
      if(cDist(d1,a2)+cDist(d2,a1)<cDist(d1,a1)+cDist(d2,a2)-160){S.map[ids[i]]=a2.id;S.map[ids[j]]=a1.id;S.swapT=M.clock;d1.br.mmLapse=M.clock+.3;d2.br.mmLapse=M.clock+.3;if(M.rec)cmLog("swap",{tm:t,a:d1.id,b:d2.id})}}}
  return S}
const cTurnT=(o,T)=>{if(o.gk)return 0;const sp=Math.hypot(o.vx,o.vy),fx=sp>160?o.vx/sp:o.dir.x,fy=sp>160?o.vy/sp:o.dir.y,dl=cDist(o,T)||1,c=((T.x-o.x)*fx+(T.y-o.y)*fy)/dl;return (1-c)/2*(.4-cS(o.st.acc)*.18)}
const cOppReach=(o,P,tb)=>{const dl=cDist(o,P)||1,va=Math.max(0,(o.vx*(P.x-o.x)+o.vy*(P.y-o.y))/dl);return cReach(o,o.gk?300:cmSpeed(o)*1.2,va,Math.max(0,tb-cReact(o)))}
// find the launch angle so a curled shot still arrives at y=ty on the goal line (short forward sim, 3 corrections)
function cAimCurl(B,a,v,c,gx,ty){const sim=a0=>{let x=B.x,y=B.y,vx=Math.cos(a0)*v,vy=Math.sin(a0)*v,cu=c;const dt=1/60;for(let i=0;i<120;i++){const fr=Math.pow(.8,dt);vx*=fr;vy*=fr;const r=cu*dt,co=Math.cos(r),si=Math.sin(r),nx=vx*co-vy*si;vy=vx*si+vy*co;vx=nx;cu*=Math.pow(.2,dt);const px=x;x+=vx*dt;y+=vy*dt;if((px-gx)*(x-gx)<=0)return y}return y};
  const L=Math.abs(gx-B.x)||1;for(let k=0;k<4;k++){const yh=sim(a);a+=(ty-yh)/L*.9*Math.sign(Math.cos(a))}return a}
// curl: total turn of a ball with initial spin c (rad/s) after t seconds (spin decays e^(-1.609 t))
const cCurlTurn=(c,t)=>c/1.609*(1-Math.exp(-1.609*t));
// launch angle for a bent ground pass so it is at T after tau seconds (forward sim + corrections)
function cmCurveAim(f,T,v0,c,tau){let a=Math.atan2(T.y-f.y,T.x-f.x)-cCurlTurn(c,tau)/2;const L=Math.hypot(T.x-f.x,T.y-f.y)||1;
  for(let k=0;k<4;k++){let x=f.x,y=f.y,vx=Math.cos(a)*v0,vy=Math.sin(a)*v0,cu=c;const dt=1/30;for(let i=0;i<Math.round(tau/dt);i++){const fr=Math.pow(CFR,dt);vx*=fr;vy*=fr;const r=cu*dt,co=Math.cos(r),si=Math.sin(r),nx=vx*co-vy*si;vy=vx*si+vy*co;vx=nx;cu*=Math.pow(.2,dt);x+=vx*dt;y+=vy*dt}
    const ux=(T.x-f.x)/L,uy=(T.y-f.y)/L,lat=(T.x-x)*-uy+(T.y-y)*ux;a+=lat/L*.95}return a}
// a bent ground pass: sample its path (ground drag + curl) to check no defender can step into it
function cmCurveSafe(t,f,ang,v0,c,tau){const M=CM;let x=f.x,y=f.y,vx=Math.cos(ang)*v0,vy=Math.sin(ang)*v0,cu=c,tt=0;const dt=1/30;let worst=9;
  for(let i=0;i<Math.ceil(tau/dt);i++){const fr=Math.pow(CFR,dt);vx*=fr;vy*=fr;const a=cu*dt,co=Math.cos(a),si=Math.sin(a),nx=vx*co-vy*si;vy=vx*si+vy*co;vx=nx;cu*=Math.pow(.2,dt);x+=vx*dt;y+=vy*dt;tt+=dt;
    if(i%2||tt<.15)continue;for(const o of M.ps){if(o.t===t||o.gk||o.red)continue;const d=Math.hypot(o.x-x,o.y-y);const s=cmSpeed(o)*1.25,re=Math.max(0,d-30)/s+.06+cLag(o,{x,y},s)*.6;worst=Math.min(worst,re-tt)}}
  return{x,y,worst}}
const cmField=t=>CM.ps.filter(p=>p.t===t&&!p.gk&&!p.red);
// clean through on goal: nobody but the keeper between the carrier and the goal, no chaser at his heels
function cm1v1(p){const M=CM;if(!p||p.gk)return false;const t=p.t,sg=cSg(t),gx=cGX(t);if(cU(t,p.x)<.6)return false;const vx=gx-p.x,vy=CFD.GC-p.y,L2=vx*vx+vy*vy;if(L2>900*900)return false;
  for(const q of M.ps){if(q.t===t||q.gk||q.red)continue;const d=cDist(q,p);if(d<50)return false;if((q.x-p.x)*sg<-10)continue;const s2=clamp(((q.x-p.x)*vx+(q.y-p.y)*vy)/L2,0,1);if(Math.hypot(q.x-(p.x+vx*s2),q.y-(p.y+vy*s2))<150)return false}
  return true}
// kick-off: everybody home in their half, the taker on the spot
function cmKickoff(t){const M=CM,B=M.ball;Object.assign(B,{x:CFD.MX,y:CFD.GC,z:0,vx:0,vy:0,vz:0,own:null,held:null,to:null,plan:null,curl:0,sk:false,rk:false});M.kick=null;M.open=null;
  for(const p of M.ps){p.vx=p.vy=0;p.s="ok";p.offs=false;if(p.gk){p.x=cOX(p.t)+cSg(p.t)*30;p.y=CFD.GC;p.kst=0;p.hold0=0;p.kuntil=0;p.ksv=null;continue}
    const u=Math.min(.44,p.bu*.55),pos={x:cX(p.t,u),y:CFD.GC+p.bv*CFD.HH*.75};p.x=pos.x;p.y=pos.y;p.dir={x:cSg(p.t),y:0}}
  const tk=cmField(t).find(p=>p.pos==="fw")||cmField(t)[0];tk.x=CFD.MX-cSg(t)*26;tk.y=CFD.GC;
  const hm=M.me&&!M.me.red&&M.me.t===t&&M.me.pos!=="df"?M.me:null;if(hm&&hm!==tk){hm.x=CFD.MX-cSg(t)*26;hm.y=CFD.GC+60}
  cmRestart("ko",t,CFD.MX,CFD.GC,hm||tk,true)}

// ---------- restarts ----------
const RS_NAME={ki:"킥인",ck:"코너킥",gk:"골킥",fk:"프리킥",pk:"페널티킥",ko:"킥오프"};
function cmRestart(type,t,x,y,taker,instant){const M=CM,B=M.ball;M.dbl=null;M.phase="restart";Object.assign(B,{x,y,z:0,vx:0,vy:0,vz:0,own:null,held:null,plan:null,curl:0,sk:false,rk:false});for(const g of M.ps)if(g.gk){g.kst=0;g.hold0=0}
  if(!taker){if(type==="gk")taker=M.teams[t].gk;else{const me=M.me&&!M.me.red&&M.me.t===t&&cDist(M.me,{x,y})<320?M.me:null;
    taker=me||cmField(t).slice().sort((a,c)=>cDist(a,{x,y})-cDist(c,{x,y}))[0];
    if(type==="pk"||type==="ck"){const best=cmField(t).slice().sort((a,c)=>(c.st.sho+c.st.com)-(a.st.sho+a.st.com))[0];taker=M.me&&!M.me.red&&M.me.t===t&&M.me===best?M.me:me||best}}}
  M.rs={type,t,x,y,taker,ready:false,t0:M.clock,readyT:0};if(M.open)cmResolve(type==="ki"||type==="gk"||type==="ck"?"out":"stop");cmLog("restart",{rs:type,tm:t,x:Math.round(x),y:Math.round(y)});for(const p of M.ps)p.offs=false;
  if(instant||type==="gk"){taker.x=x-cSg(t)*22*(type==="gk"?-1:1);taker.y=y}
  if(type==="pk"){for(const p of M.ps){if(p.gk||p===taker)continue;const bx=cGX(t)-cSg(t)*(CFD.BOXD+40);if((p.x-bx)*cSg(t)>0)p.x=bx-cSg(t)*(20+Math.random()*60)}}
  M.msg={text:RS_NAME[type],t:M.clock}}
function cmRestartTick(dt){const M=CM,rs=M.rs,B=M.ball,tk=rs.taker;
  // the taker walks to the ball (keeper: is already there)
  const back={x:rs.x-cSg(rs.t)*24,y:rs.y};if(rs.type==="ki")back.y=rs.y+(rs.y<CFD.GC?-22:22);if(rs.type==="ck")back.x=rs.x+(rs.x<CFD.MX?-18:18);
  if(!rs.ready){const d=cDist(tk,back);if(d<8||rs.type==="gk"||(tk.human&&M.clock-rs.t0>.35)||M.clock-rs.t0>(rs.type==="ko"?4:1.6)){rs.ready=true;rs.readyT=M.clock;B.own=tk;tk.x=back.x;tk.y=back.y;tk.vx=tk.vy=0;
      const tg=rs.type==="ki"||rs.type==="ck"?{x:CFD.MX+(rs.x<CFD.MX?300:-300),y:CFD.GC}:{x:cGX(rs.t),y:CFD.GC};const dx=tg.x-rs.x,dy=tg.y-rs.y,l=Math.hypot(dx,dy)||1;tk.dir={x:dx/l,y:dy/l}}
    else if(!tk.human||rs.type==="ko"){const dx=back.x-tk.x,dy=back.y-tk.y;tk.ix=dx/(d||1);tk.iy=dy/(d||1);tk.spr=d>200}}
  if(rs.ready){B.x=rs.x;B.y=rs.y;B.vx=B.vy=0;tk.x=back.x;tk.y=back.y;tk.vx=tk.vy=0;
    // opponents give 80 px of room
    for(const p of M.ps){if(p.t===rs.t||p.gk)continue;const d=cDist(p,B);if(d<90){p.x=B.x+(p.x-B.x)/(d||1)*90;p.y=B.y+(p.y-B.y)/(d||1)*90}}
    const wait=M.clock-rs.readyT,ws=rs.type!=="pk"&&rs.type!=="ko"&&cWaste(rs.t);let lim=rs.type==="ko"?.6:.45+M.rnd()*.35;if(rs.type==="gk"&&(M.teams[rs.t].tac.gkd|0)===1)lim=.2;if(ws){lim=Math.max(lim,3+(rs.t0%1)*1.2);if(!rs.wb&&wait>3.6){rs.wb=1;if(M_r()<.2&&!tk.gk)cmBook(tk,"시간 지연")}}
    if(!tk.human&&wait>lim)cmAIRestart(tk,rs);else if(tk.human&&wait>3.5)cmAIRestart(tk,rs)}}
function cmAIRestart(p,rs){const t=p.t;
  if(rs.type==="pk"){const side=M_r()<.5?-1:1;cmShoot(p,cmNorm({x:cGX(t)-p.x,y:CFD.GC+side*110-p.y}),.85+M_r()*.15,M_r()<.35);return}
  const SP=CM.teams[t].tac.setp??1,box=()=>cmField(t).filter(q=>q!==p&&Math.abs(q.x-cGX(t))<CFD.BOXD+60&&Math.abs(q.y-CFD.GC)<CFD.BOXH+40).sort((a,c)=>c.st.hea-a.st.hea);
  if(rs.type==="ck"){const bx=box();if(bx.length&&M_r()<[.15,.7,1][SP]){const q=bx[0];cmPassTo(p,q.x,q.y,"l",q);return}}
  // long throw / free kick swung into the box (setp "박스로 띄우기"); "짧게" plays it short at once
  if((rs.type==="ki"||rs.type==="fk")&&!p.gk&&cU(t,rs.x)>.62&&SP===2&&!(rs.type==="fk"&&Math.abs(rs.x-cGX(t))<520&&Math.abs(rs.y-CFD.GC)<320)){const bx=box();if(bx.length&&CM.clock-(rs.readyT||0)>.8){const q=bx[0];cmPassTo(p,q.x,q.y,"l",q);return}if(CM.clock-(rs.readyT||0)<2.5)return}
  if(rs.type==="fk"&&Math.abs(rs.x-cGX(t))<520&&Math.abs(rs.y-CFD.GC)<320&&M_r()<.6){cmShoot(p,cmNorm({x:cGX(t)-p.x,y:CFD.GC+(M_r()<.5?-1:1)*100-p.y}),.8,false);return}
  if(p.gk&&cmKeeperOut(p,true))return;
  const o=cmBestPass(p,true);
  // throw-ins / free kicks: don't just give it away; wait (up to ~3s) for a team-mate to get free
  if((rs.type==="ki"||rs.type==="fk")&&!p.gk&&CM.clock-(rs.readyT||0)<(SP===0?.6:3)){const good=o&&(o.k==="g"?cmOpen(t,o.q)>125&&cmSafe(t,CM.ball,o,o.k==="g"?900:1100)>70:o.k==="l"?cmLongEdge(t,o.q,o)>.3:true);if(!good)return}
  if(o)cmPassTo(p,o.x,o.y,o.k,o.q);else{const q=cmField(t).filter(q=>q!==p&&!q.red).sort((a,c)=>cDist(a,p)-cDist(c,p))[0];if(q)cmPassTo(p,q.x,q.y,"g");else{const tg=cIn(cX(t,Math.min(.9,cU(t,p.x)+.3)),CFD.GC);cmPassTo(p,tg.x,tg.y,"l")}}}
const M_r=()=>CM.rnd(),cmNorm=v=>{const l=Math.hypot(v.x,v.y)||1;return{x:v.x/l,y:v.y/l}};

// ---------- actions (shared by AI and me) ----------
function cmSpeed(p){let v=(205+cS(p.st.pac)*50)*(.85+.15*Math.min(1,p.sta/.8));return v}
function cmRelease(p,vx,vy,vz,kind){const M=CM,B=M.ball;B.bnc=0;B.kickId=(B.kickId||0)+1;B.plan=null;B.curl=0;B.sk=kind==="s";B.own=null;B.last=p;B.lastT=p.t;B.vx=vx;B.vy=vy;B.vz=vz||0;B.z=Math.max(B.z,vz>0?1:0);B.rk=kind==="s";
  p.kLock=B.kickId;p.kLockT=M.clock+(kind==="x"?.28:.6);M.kick={by:p,kind,t:M.clock,x0:p.x,y0:p.y};if(M.rec){if(M.open)cmResolve("lost");const e=cmLog("kick",{k:kind,p:p.id,tm:p.t,x:Math.round(B.x),y:Math.round(B.y),v:Math.round(Math.hypot(vx,vy)),vz:Math.round(vz||0),rs:M.phase==="restart"?M.rs.type:null,to:B.to&&kind!=="s"?B.to.id:null});if(e&&kind==="s"){e.xg=cXG(p);e.hd=B.z>26?1:0;{const d=Math.hypot(cGX(p.t)-B.x,CFD.GC-B.y)/40;e.bc=e.xg>=.3||M._xgOne&&d<15&&!e.hd||M.phase==="restart"&&M.rs&&M.rs.type==="pk"?1:0}const K=M.teams[1-p.t].gk;e.kx=Math.round(K.x);e.ky=Math.round(K.y);e.kst=K.kst;e.ang=Math.round(Math.atan2(vy,vx)*100)/100}if(kind!=="x")M.open=e}
  if(M.phase==="restart"){const rt=M.rs.type;if(rt==="ko")M.koKick=M.clock;M.phase="play";M.rs=null;if(rt!=="ki"&&rt!=="ck"&&rt!=="gk"&&kind!=="s")cmMarkOffside(p)}
  else if(kind!=="s")cmMarkOffside(p);
  if(p===M.me&&kind!=="s"){M.stats.pass++;M.pend={by:p,t:M.clock}}
  M.lastPass=kind!=="s"?{by:p,t:M.clock}:M.lastPass;if(typeof sfx==="function")sfx(kind==="s"?"throw":"shove",kind==="s"?.8:.5)}
// defenders read the pass: a man near the lane who was watching the passer, when the pass goes where the passer's body was
// pointing, has already set off for it as the ball is struck (a good passer's no-look/disguise takes that away)
function cmReadPass(p,pdir,tx,ty){const M=CM,B=M.ball,dx=tx-B.x,dy=ty-B.y,L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L,pred=Math.max(0,pdir.x*ux+pdir.y*uy)*(1-cS(p.st.vis)*.35);if(pred<.3)return;
  for(const d of M.ps){if(d.t===p.t||d.gk||d.red||d.human||d.s!=="ok")continue;const rx=d.x-B.x,ry=d.y-B.y,s0=clamp((rx*ux+ry*uy)/L,.15,.95),px=B.x+dx*s0,py=B.y+dy*s0,dd=Math.hypot(d.x-px,d.y-py);if(dd>180)continue;
    const fl=Math.hypot(rx,ry)||1;if((-(rx)*d.dir.x-(ry)*d.dir.y)/fl<.3)continue;// has to be looking at the passer
    if(M_r()<pred*.75*(1-dd/180)*clamp(.45+(cIQx(d,"d")*.5+cS(d.st.int)*.5)-(cIQx(p,"a")*.5+cS(p.st.vis)*.5)*.8,.08,1)){d.br.read={x:px,y:py,until:M.clock+.6};const sp=cmSpeed(d),ux2=(px-d.x)/(dd||1),uy2=(py-d.y)/(dd||1);d.vx=ux2*sp;d.vy=uy2*sp;if(M.rec)cmLog("read",{p:d.id,tm:d.t,vs:p.id})}}}
// pass to a point: ground pass arrives soft, through ball runs on, lob flies over
// how hard a player can strike a ground pass and still keep it on line: a technique thing (the long-pass stat counts more the longer it is)
const cPassStat=(p,l)=>{const w=clamp((l-480)/520,0,1);return p.st.spa*(1-w)+p.st.lpa*w},cPassVmax=(p,l,thru)=>p.human?1150:(thru?600:560)+cS(cPassStat(p,l))*(thru?700:620);/* a good passer can zip it through a tighter gap */
function cmPassTo(p,tx,ty,k,to,v0,lob,curl){const B=CM.ball;if(CM.possTeam===p.t&&(k==="g"||k==="t"))cmRotPass(p,to,tx);B.to=to||null;const dx=tx-B.x,dy=ty-B.y,l=Math.hypot(dx,dy)||1,wl=k==="l"?1:clamp((l-480)/520,0,1),st=p.st.spa*(1-wl)+p.st.lpa*wl;
  const press=cPressure(p),sq=cS(st);B.pq=clamp(sq-press*.3-cFat(p)*.2,0,1);/* how well it is struck (pace, weight, onto the right foot): the receiver feels it */const err=(.01+(1-sq)*.32+.014*press)*(1+press*(2-sq*.9))*(1+cFat(p)*.35)*(M_r()+M_r()-1);
  /* played first time: no touch to set it, so the pass carries the incoming ball's pace and angle (worst at a right angle off a fast ball) and the body shape it was met with (facing away from where it goes is hardest), eased by technique */
  let oe=0,ot=false;if(p.br&&CM.clock-(p.br.got??-9)<.22&&(p.br.inV||0)>120){ot=true;const c=clamp(dx/l*p.br.inx+dy/l*p.br.iny,-1,1),bf=clamp(dx/l*p.dir.x+dy/l*p.dir.y,-1,1),dif=.25+.5*Math.sqrt(1-c*c)+.45*(1-bf)/2,q=clamp(p.br.inV/700,.3,1.6);oe=(.03+.08*dif*q)*(1.3-cS((p.st.ctl+st)/2))*(M_r()+M_r()-1);B.pq=clamp(B.pq-.2*dif*(1-cS(p.st.ctl)),0,1)}
  const a=Math.atan2(dy,dx)+err+oe;
  if(k==="l"){const df=.6+l/1100,T=lob?.8+l/1300:.55+l/1600,kf=.223,vxy=l*kf/(1-Math.exp(-kf*T))*(1+(M_r()-.5)*(.1+.42*(1-sq))*df*(1+press*.5)),al=a+(M_r()+M_r()-1)*(.02+(1-sq)*.12)*df*(1+press*1.1)*(1+cFat(p)*.3);cmRelease(p,Math.cos(al)*vxy,Math.sin(al)*vxy,750*T,"l")}
  else{const v=(v0?Math.min(v0,p.human?9999:cPassVmax(p,l,true)):Math.min(clamp(l*(k==="t"?CFK+.43:CFK+.68),560,1150),Math.max(560,cPassVmax(p,l,k==="t"))))*(1+(M_r()-.5)*(.04+.18*(1-sq))*(1+press*.9));let a2=a;if(curl){const e=1-l*CFK/v,tau=e>.02?-Math.log(e)/CFK:1.5;a2=cmCurveAim({x:B.x,y:B.y},{x:tx,y:ty},v,curl,tau)+(a-Math.atan2(dy,dx))}const pdir={x:p.dir.x,y:p.dir.y};cmRelease(p,Math.cos(a2)*v,Math.sin(a2)*v,0,k);cmReadPass(p,pdir,tx,ty);if(curl){B.curl=curl;if(CM.rec){const e=CM.log[CM.log.length-1];if(e&&e.type==="kick")e.curl=1}}}
  if(CM.rec){const e=CM.log[CM.log.length-1];if(e&&e.type==="kick"&&e.p===p.id){e.tx=Math.round(tx);e.ty=Math.round(ty);if(ot)e.ot=1}}
  {const B=CM.ball,sp=Math.hypot(B.vx,B.vy);if(sp>50&&(k==="g"||k==="t")){const ux=B.vx/sp,uy=B.vy/sp,tech=cS(k==="l"?p.st.lpa:p.st.spa);
    for(const o of CM.ps){if(o.t===p.t||o.gk||o.red||o.s!=="ok")continue;const dx=o.x-p.x,dy=o.y-p.y,d=Math.hypot(dx,dy),al=(dx*ux+dy*uy);if(d>72||al<8)continue;const ang=Math.acos(clamp(al/d,-1,1));if(ang>.6)continue;
      if(M_r()<.55*(1-ang/.6)*(1.15-tech*.7)*(.6+cS(o.st.int)*.5)){const dv=180+M_r()*150,a2=Math.atan2(dy,dx)+(M_r()-.5)*2.4;B.vx=Math.cos(a2)*dv;B.vy=Math.sin(a2)*dv;B.vz=0;B.last=o;B.lastT=o.t;B.plan=null;B.curl=0;B.to=null;
        if(CM.rec){const e=CM.log[CM.log.length-1];if(e&&e.type==="kick"&&e.p===p.id){e.res="blocked";e.rp=o.id}}popup(o.x,o.y-84,"막았다!","#fff");break}}}}
  if(k==="t"||lob){for(const o of CM.ps){if(o.t===p.t||o.gk||o.red||o.human)continue;const d=cDist(o,{x:tx,y:ty});if(d>520)continue;if(M_r()<cIQx(o,"d")-.38){const v=cmSpeed(o)*1.05,ux=(tx-o.x)/(d||1),uy=(ty-o.y)/(d||1);o.vx=ux*v;o.vy=uy*v;o.br.read=CM.clock}}}
  // a ball played into space: remember where/when it was meant to be met, so the runner can time his run onto it
  if(to&&!to.human&&(lob||k==="t"&&v0)){let tau;if(lob)tau=.8+l/1300+.15;else{const e=1-l*CFK/v0;tau=e>.02?-Math.log(e)/CFK:2}B.plan={x:tx,y:ty,t:CM.clock+tau,to}}}
// shot with the corner pull from 탑다운 축구; a perfect-timing release removes the error and adds pace
// 0 = free … ~1.3 = tight and in front of you
function cPressure(p){let s=0;for(const q of CM.ps){if(q.t===p.t||q.gk)continue;const d=cDist(q,p);if(d>110)continue;const fr=((q.x-p.x)*p.dir.x+(q.y-p.y)*p.dir.y)/(d||1);s+=(110-d)/110*(fr>.3?1.3:fr>-.3?1:.5)}return Math.min(1.5,s)}
function cmShotTarget(p,d,pw,perfect){const t=p.t,gx=cGX(t),sg=cSg(t),B=CM.ball,tx=gx-B.x,ty=CFD.GC-B.y,dist=Math.hypot(tx,ty);
  const off=Math.atan2(Math.sin(Math.atan2(d.y,d.x)-Math.atan2(ty,tx)),Math.cos(Math.atan2(d.y,d.x)-Math.atan2(ty,tx)));
  /* close in he can open his body and still aim at the goal even facing along the line (it costs accuracy, below) */const lim=dist<520?1.75:1.05;if(Math.abs(off)>lim||(dist>=520&&d.x*sg<.05)||dist>1400)return null;
  const raw=clamp(B.y+d.y*(tx/(Math.abs(d.x)<.05?.05*sg:d.x)),CFD.GY0-90,CFD.GY1+90),side=Math.abs(raw-CFD.GC)<6?(off>=0?1:-1):Math.sign(raw-CFD.GC),corner=CFD.GC+side*(CFD.GH/2-34);
  const w=clamp(.25+.55*pw*(.6+p.st.sho/250),0,.9)*(1-clamp((dist-700)/700,0,1)*.6),tw=Math.max(0,Math.abs(off)-1.05);if(tw>0){const ty=CFD.GC+side*(CFD.GH/2-34)*.3+(M_r()-.5)*tw*170;return{x:gx+sg*30,y:ty}}return{x:gx+sg*30,y:raw+(corner-raw)*w}}
function cmShoot(p,d,pw,perfect,exact){const M=CM,B=M.ball;if(M.phase==="restart"&&M.rs&&M.rs.type==="pk"){const k=M.teams[1-p.t].gk,r=M_r();M.pkg={k,by:p,t:M.clock,side:r<.12?0:r<.56?-1:1,done:false}}
  // bots use the same gauge as the player: they 'hold' toward the sweet spot with a timing error that depends on composure
  if(!p.human){const g=cmGreen(p),c=(g[0]+g[1])/2;pw=clamp(c+(M_r()+M_r()-1)*(.08+(1-p.st.com/100)*.3),.3,1);perfect=pw>=g[0]&&pw<=g[1]}
  const tg=exact?null:cmShotTarget(p,d,pw,perfect);let dx=d.x,dy=d.y;if(tg){dx=tg.x-B.x;dy=tg.y-B.y}
  const press=1+cPressure(p)*(.45+(1-p.st.com/100)),err=(.04+(1-cS(p.st.sho))*.25)*press*(.4+Math.hypot(cGX(p.t)-B.x,CFD.GC-B.y)/600)*(M_r()+M_r()-1)*(.6+pw*.6)*(perfect?.7:1+Math.min(.8,Math.abs(pw-(cmGreen(p)[0]+cmGreen(p)[1])/2)*2.2))*(1.15-.15*clamp(p.sta,0,1));
  /* a first-time finish: struck off the incoming ball with no touch to set it — the angle it's turned through and its pace make it harder, technique makes it cleaner */
  let ote=0;if(!exact&&p.br&&M.clock-(p.br.got??-9)<.22&&(p.br.inV||0)>120){const l0=Math.hypot(dx,dy)||1,c=clamp(dx/l0*p.br.inx+dy/l0*p.br.iny,-1,1),bf=clamp(dx/l0*p.dir.x+dy/l0*p.dir.y,-1,1),dif=.25+.5*Math.sqrt(1-c*c)+.45*(1-bf)/2,q=clamp(p.br.inV/700,.3,1.6);ote=(.025+.07*dif*q)*(1.3-cS((p.st.sho+p.st.ctl)/2))*(M_r()+M_r()-1);if(M.rec)M._ots=1}
  let a=Math.atan2(dy,dx)+err+ote;const v=(540+pw*780)*(.86+cS(p.st.sho)*.26)*(perfect?1.04:1);let curl=0;
  {const sd0=Math.hypot(cGX(p.t)-B.x,CFD.GC-B.y),fin=(p.st.sho+p.st.ctl)/2;if(sd0>300&&sd0<690&&Math.abs(Math.cos(a))>.5&&M_r()<(perfect?.8*cRamp(fin,35,90):.24*Math.pow(cRamp(fin,40,99),1.4))){const ty=B.y+Math.sin(a)*(Math.abs(cGX(p.t)-B.x)/Math.max(.2,Math.abs(Math.cos(a))));const side=Math.sign(ty-CFD.GC)||1,dirS=Math.sign(Math.cos(a))||1;
    // bend it from outside the post back in: spin sign so the ball turns toward the goal centre
    curl=-side*dirS*(.9+fin/250);const a2=cAimCurl(B,a,v,curl,cGX(p.t),ty),dv=Math.atan2(Math.sin(a2-a),Math.cos(a2-a));if(Math.abs(dv)<.7)a=a2;else curl=0}}// a bend the solver can't find from a tight angle is just struck straight
  // driven shots from range are struck through the air (less roll drag); aim height: perfect = under the bar, else it can fly over
  const sd=Math.hypot(cGX(p.t)-B.x,CFD.GC-B.y);let vz=pw*260+(perfect?0:M_r()*80);if(sd>360){const q=1-sd*.223/v,T=q>.05?-Math.log(q)/.223:sd/v,h=18+pw*20+(M_r()-.5)*44*(1.25-p.st.sho/100)*(perfect?.5:1);vz=(h+750*T*T)/T}
  cmRelease(p,Math.cos(a)*v,Math.sin(a)*v,vz,"s");if(curl){B.curl=curl;if(M.rec){const e=M.log[M.log.length-1];if(e&&e.type==="kick")e.curl=1}}
  if(p===M.me){M.stats.shot++;M.lastShotBy=p}M.lastShot={by:p,t:M.clock,team:p.t};
  if(M.lastPass&&M.lastPass.by===M.me&&M.lastPass.by!==p&&M.lastPass.by.t===p.t&&M.clock-M.lastPass.t<4)M.stats.key++;
  popup(p.x,p.y-70,perfect?"좋은 슛!":pw>.85?"슛!!":"슛!",perfect?"#7be07a":"#ffcf3d")}
// skills: Q + direction relative to where I face
// how committed a defender is to me right now: running at me, lunging/just tackled, or sold by a feint (0..1)
// a move only beats a man who has committed; a set defender sitting off reads it
function cmCommitted(q,o){const M=CM;if(M.clock<(q.bite||0)||q.s==="slide"||q.s==="slow"||M.clock-(q.tkAnim??-9)<.35)return 1;const d=cDist(q,o)||1,cl=((o.x-q.x)*q.vx+(o.y-q.y)*q.vy)/d;return clamp((cl-80)/150,0,1)}
// a beaten defender: wrong-footed for a moment, can't get a foot in on this carrier
function cmBeaten(q,o,t){const M=CM;q.bt=M.clock+t;q.btBy=o.id;q.s="slow";q.until=M.clock+t*.7;q.fooled=0}
function cmImm(o,q){const M=CM;return M.clock<(o.imm||0)||(q&&M.clock<(q.bt||0)&&q.btBy===o.id)}
// ONE dribble move: a touch past the man in the direction you choose. It works when he has committed (diving in, sold by a
// change of pace), dies against a set defender sitting in front of you. Back → drag it away from a lunge; open grass ahead → knock and race.
function cmSkill(p,dirIn){const M=CM,B=M.ball;if(B.own!==p||M.clock<p.skCd||p.s!=="ok")return;
  const d=cmNorm(dirIn||p.dir),G={x:cGX(p.t)-p.x,y:CFD.GC-p.y},gl=Math.hypot(G.x,G.y)||1,fwd=(d.x*G.x+d.y*G.y)/gl;
  p.skCd=M.clock+1+(1-p.st.dri/100)*.8;p.sta=Math.max(0,p.sta-.012);
  const opp=M.ps.filter(q=>q.t!==p.t&&!q.gk&&!q.red&&cDist(q,p)<150&&((q.x-p.x)*G.x+(q.y-p.y)*G.y)/gl>-25).sort((a,c)=>cDist(a,p)-cDist(c,p))[0];
  const od=opp?cDist(opp,p):999,cm=opp?cmCommitted(opp,p):0,dri=p.st.dri/100,ctl=p.st.ctl/100,inW=opp&&od<115;
  const back=(d.x*p.dir.x+d.y*p.dir.y)<-.45&&fwd<.1;let res="ok",kind=back?"back":"cut";
  if(back){p.dir=d;p.vx=p.vy=0; // drag it back: safe, and a man lunging at it overruns
    if(inW&&cm>.45&&M_r()<.4+dri*.35+cm*.15){res="beat";cmBeaten(opp,p,.45)}else if(inW&&od<44&&M_r()>.55+ctl*.35)res="lost"}
  else if(inW){const to=cmNorm({x:opp.x-p.x,y:opp.y-p.y}),into=d.x*to.x+d.y*to.y,win=od<40?-.22:0;
    const cov=M.ps.filter(o=>o!==opp&&o.t!==p.t&&!o.gk&&!o.red&&cDist(o,{x:p.x+d.x*90,y:p.y+d.y*90})<110).length,ch=clamp(.06+dri*.15+(p.st.dri-opp.st.tac)/90+cm*(.32+.28*dri)+win-(into>.85?.18:0)+(into<.5?.06:0)-cov*(.3-dri*.12),.02,.94);
    p.vx=d.x*cmSpeed(p)*1.18;p.vy=d.y*cmSpeed(p)*1.18;p.dir=d;p.dash=M.clock+.16;
    if(M_r()<ch){res="beat";cmBeaten(opp,p,.5+cm*.15)}else{res="read";opp.rd={id:p.id,until:M.clock+.55};opp.bt=0;{const ax=p.x+d.x*70-opp.x,ay=p.y+d.y*70-opp.y,al=Math.hypot(ax,ay)||1,v=cmSpeed(opp)*1.5;opp.vx=ax/al*v;opp.vy=ay/al*v;opp.dash=M.clock+.18}if(opp.s==="slow"&&!(M.clock<(opp.until||0)-.2))opp.s="ok";p.skCd+=.3}}
  else if(fwd>.3){kind="knock"; // nobody close in front: push it into the space and race for it — the ball is loose, anyone may get there first
    const v=200+(1-ctl)*140+p.st.pac*.6+(M_r()-.5)*50;B.own=null;B.last=p;B.lastT=p.t;B.kickId=(B.kickId||0)+1;B.plan=null;B.curl=0;B.sk=false;B.vx=d.x*v;B.vy=d.y*v;B.vz=0;B.to=p;
    p.clCd=M.clock+.14;p.dir=d;p.vx=d.x*cmSpeed(p)*1.1;p.vy=d.y*cmSpeed(p)*1.1;p.dash=M.clock+.16;p.spr=true;p.sta=Math.max(0,p.sta-.01);res="knock"}
  else{p.dir=d;const v=Math.hypot(p.vx,p.vy);p.vx=d.x*v*1.1;p.vy=d.y*v*1.1}
  cmLog("skill",{p:p.id,tm:p.t,kind,res,ok:res==="beat"||res==="ok"||res==="knock",cm:Math.round(cm*100)/100,od:Math.round(od),x:Math.round(p.x),y:Math.round(p.y),vs:opp?opp.id:null});
  if(res==="beat"&&p===M.me)M.stats.drb++;
  const POP={beat:back?"드래그백!":"제쳤다!",lost:"읽혔다!"};if(POP[res])popup(p.x,p.y-88,POP[res],res==="lost"?"#ff8a80":res==="blocked"?"#ccc":"#fff");
  if(res==="lost"){p.vx*=.25;p.vy*=.25;p.dash=0;const tx=opp.x-p.x,ty=opp.y-p.y,tl=Math.hypot(tx,ty)||1;cmRelease(p,tx/tl*170+(M_r()-.5)*90,ty/tl*170+(M_r()-.5)*90,0,"x");p.clCd=M.clock+.5;if(p===M.me)M.stats.lost++}
  else if(res==="blocked"){p.vx*=.2;p.vy*=.2}
  if(typeof sfx==="function")sfx("throw",.4)}
// change of pace / direction in front of a defender baits him: a poor reader steps in (commits) — that's the moment to go past
// 탈압박 턴: shield it and spin away from the men closing in (control + strength + dribbling vs their tackling)
function cmTurnOut(p){const M=CM,B=M.ball;if(B.own!==p||M.clock<(p.turnCd||0))return false;const pr=M.ps.filter(o=>o.t!==p.t&&!o.gk&&!o.red&&cDist(o,p)<110);if(pr.length<1)return false;
  p.turnCd=M.clock+1.6;let cx=0,cy=0;for(const o of pr){cx+=o.x;cy+=o.y}cx/=pr.length;cy/=pr.length;let d=cmNorm({x:p.x-cx,y:p.y-cy});const G=cmNorm({x:cGX(p.t)-p.x,y:CFD.GC-p.y});if(d.x*G.x+d.y*G.y<-.7)d=cmNorm({x:d.x+G.y*.6*Math.sign(d.y||1),y:d.y});
  const def=pr.reduce((s,o)=>s+cS(o.st.tac),0)/pr.length,ch=clamp(.12+cS(p.st.ctl)*.34+cS(p.st.str)*.16+cS(p.st.dri)*.22+cS(p.st.com)*.1-def*.3-(pr.length-1)*.1,.03,.9),ok=M_r()<ch;
  p.dir=d;p.vx=d.x*cmSpeed(p)*(ok?1.12:.85);p.vy=d.y*cmSpeed(p)*(ok?1.12:.85);p.dash=M.clock+.16;if(ok)for(const o of pr.sort((a,c)=>cDist(a,p)-cDist(c,p)).slice(0,2))cmBeaten(o,p,.32);
  cmLog("turn",{p:p.id,tm:p.t,ok,n:pr.length,x:Math.round(p.x),y:Math.round(p.y),vs:pr.sort((a,c)=>cDist(a,p)-cDist(c,p)).slice(0,2).map(o=>o.id)});if(ok&&p===M.me)popup(p.x,p.y-88,"탈압박!","#fff");return true}
// when to go flat out: only the moments that decide something. Everything else is a jog into position.
function cmSprintRule(p){const M=CM,B=M.ball,t=p.t,o=B.own,br=p.br,u=cU(t,p.x),bu=cU(t,B.x),fresh=M.clock-(M.possT0||0)<4;let urg=false;
  if(o===p){// carrying: open grass ahead → push it and run
    const ahead=M.ps.some(q=>q.t!==t&&!q.gk&&!q.red&&cU(t,q.x)>u-.01&&cDist(q,p)<320);const fwd=p.vx*cSg(t)>40;urg=!ahead&&fwd&&p.sta>.2;p.sprK="carry"}
  else if(!o){if(B.to===p){const sp=cmBallSpot();urg=cDist(p,sp)>90||!!B.plan;p.sprK="receive"}// chasing a ball played into space (not one played to feet)
    else{const md=cDist(p,B);if(md<600){const rk=M.clock+"|"+t+"|"+B.x+","+B.y,RC=M._raceC||(M._raceC={});if(!RC[t]||RC[t].k!==rk){const mine=M.ps.filter(q=>q.t===t&&!q.gk&&!q.red);RC[t]={k:rk,me:mine.reduce((a,q)=>cDist(q,B)<cDist(a,B)?q:a,mine[0]),od:Math.min(...M.ps.filter(q=>q.t!==t&&!q.gk&&!q.red).map(q=>cDist(q,B)))}}const me=RC[t].me,od=RC[t].od;if(me===p&&od<md+220){urg=true;p.sprK="race"}}}}// a race for it
  else if(o.t===t){if(br.run){urg=true;p.sprK="run"}else if(fresh&&!cmRest(t).has(p)){// counter: the two furthest forward break, and one man from behind the ball goes with them
      // only a real counter: few of them goal-side of the ball. the whole point is to get there before they're back, so you race the defender rather than wait for grass
      const back=M.ps.filter(q=>q.t!==t&&!q.gk&&!q.red&&cU(t,q.x)>bu).length,space=!M.ps.some(q=>q.t!==t&&!q.gk&&!q.red&&cU(t,q.x)>u&&cDist(q,p)<110&&cU(t,q.x)-u>.04);
      const pool=cmField(t).filter(q=>!q.red&&q!==o&&!cmRest(t).has(q)),front=pool.filter(q=>cU(t,q.x)>bu-.02).sort((a,c)=>cU(t,c.x)-cU(t,a.x)).slice(0,2);
      const sup=pool.filter(q=>q.cr&&!front.includes(q)&&cDist(q,o)<(q.pos==="wg"?420:330)).sort((a,c)=>cDist(a,o)-cDist(c,o))[0]||null;
      if(front.includes(p)||p===sup){p.sprK="counter";urg=back<=3&&(space||p===sup)}}}
  else{p.sprK="def";if(br.mode==="track")urg=true;
    else if((/^press/.test(br.mode||"")||br.mode==="double"||br.mode==="contain"||br.mode==="trap")&&cDist(p,o)>110)urg=true;// closing down
    else if((/^press/.test(br.mode||"")||br.mode==="double")&&((p.x-o.x)*o.vx+(p.y-o.y)*o.vy)<0&&Math.hypot(o.vx,o.vy)>90&&cDist(p,o)<160)urg=true;// he's getting away from me: get back on terms with him
    else if(M.possTeam!==t&&M.clock-(M.possT0||0)<5&&u>bu-.02&&(p.goL||0)>(cPI(p,"tb",1)===2?60:120)&&!(cPI(p,"tb",1)===0&&p.pos!=="df"))urg=true}// caught upfield after losing it: get back
  // non-urgent: only sprint when badly out of position
  const far=!urg&&p.spr&&(p.goL||0)>(M.possTeam===t?620:420);p.spr=urg||far;p.sprWhy=p.spr?(far?"far":p.sprK||"?"):null}
function cmBaitTick(dt){const M=CM,o=M.ball.own;if(!o||o.gk||o.red){return}const sp=Math.hypot(o.vx,o.vy),pv=o.bpv??sp,pd=o.bpd||o.dir;o.bpv=sp*.2+pv*.8;
  const turn=sp>120?(o.vx*pd.x+o.vy*pd.y)/sp:1;o.bpd=sp>60?{x:o.vx/sp,y:o.vy/sp}:pd;
  const jolt=(pv-sp>110&&pv>170)||(turn<.35&&sp>150);if(!jolt||M.clock<(o.baitCd||0))return;o.baitCd=M.clock+.6;
  const G={x:cOX(o.t===0?1:0),y:CFD.GC};
  for(const q of M.ps){if(q.t===o.t||q.gk||q.red||q.human||q.s!=="ok"||M.clock<(q.baitCd||0))continue;const d=cDist(q,o);if(d<55||d>160)continue;
    if(((q.x-o.x)*(cGX(o.t)-o.x)+(q.y-o.y)*(CFD.GC-o.y))<0)continue;q.baitCd=M.clock+1.2;
    const ch=clamp(.62-cIQx(q,"d")*.6+(o.st.dri-60)/220+(pv-sp>200?.1:0),.04,.7);
    if(M_r()<ch){q.bite=M.clock+.55;const l=d||1;q.vx+=(o.x-q.x)/l*150;q.vy+=(o.y-q.y)/l*150;cmLog("bait",{p:o.id,vs:q.id,tm:o.t,x:Math.round(o.x),y:Math.round(o.y)})}break}}
// standing tackle: wins it more often from the front, and on a heavy touch; from behind it's a foul
// a standing tackle is a lunge with a short wind-up: you can see him go in (that's the moment to take him on), then the foot arrives
function cmTackle(p){const M=CM,B=M.ball,o=B.own;if(M.clock<p.tkCd||p.s!=="ok"||p.tkW)return;const pre=o&&o.t!==p.t?cmCommitted(p,o):1;p.tkCd=M.clock+.9;p.sta=Math.max(0,p.sta-.03);p.tkAnim=M.clock;p.tkDir=cmNorm({x:M.ball.x-p.x,y:M.ball.y-p.y});{const v=cmSpeed(p)*1.55;p.vx=p.tkDir.x*v;p.vy=p.tkDir.y*v;p.dir=p.tkDir;p.dash=M.clock+.13}
  p.tkW={t:M.clock+.3-cIQx(p,"d")*.1,pre}}
function cmTackleTick(){const M=CM;for(const p of M.ps){if(!p.tkW||M.clock<p.tkW.t)continue;const pre=p.tkW.pre;p.tkW=null;if(p.s!=="ok"&&p.s!=="slow")continue;cmTackleHit(p,pre)}}
function cmTackleHit(p,pre){const M=CM,B=M.ball,o=B.own;
  if(!o||o.t===p.t||cDist(p,o)>66){cmLog("tackle",{p:p.id,tm:p.t,vs:o&&o.t!==p.t?o.id:null,x:Math.round(p.x),y:Math.round(p.y),d:o?Math.round(cDist(p,o)):null,res:"whiff",ang:"-"});return}
  {const ox=p.x-o.x,oy=p.y-o.y,l=Math.hypot(ox,oy)||1,dt2=(ox*o.dir.x+oy*o.dir.y)/l;cmLog("tackle",{p:p.id,tm:p.t,vs:o.id,x:Math.round(o.x),y:Math.round(o.y),d:Math.round(l),ang:dt2>.35?"front":dt2<-.35?"behind":"side",res:cmImm(o,p)?"dodged":"try"})}if(cmImm(o,p)){popup(p.x,p.y-80,"헛발!","#ccc");return}
  const ox=p.x-o.x,oy=p.y-o.y,l=Math.hypot(ox,oy)||1,dot=(ox*o.dir.x+oy*o.dir.y)/l,far=cDist(B,o)>44;
  if(dot<-.35&&!p.human&&M_r()<.55+cIQx(p,"d")*.43){if(M.rec)M.log[M.log.length-1].res="whiff";return}// ended up behind him: a defender with any sense pulls out
  if(dot<-.35&&M_r()<.55){if(M.rec)M.log[M.log.length-1].res="foul";cmFoul(p,o,"뒤에서 태클");return}
  const sur=M.ps.filter(q=>q.t===p.t&&q!==p&&!q.gk&&!q.red&&cDist(q,o)<75).length*Math.max(.2,1.45-cS(o.st.ctl)*.6-cS(o.st.str)*.45),rd=p.rd&&p.rd.id===o.id&&M.clock<p.rd.until,ch=sur*.08+.3+(cS(p.st.tac)-cS(o.st.ctl))*.5+(far?.35:0)+(dot<-.35?-.2:0)+(dot>.4?.24*(1-pre)-.08*pre:0)+(rd?.45:0);
  if(M.rec)M.log[M.log.length-1].res="pending";if(M_r()<ch){if(M.rec){const e=M.log[M.log.length-1];e.res="won";if(!M.ps.some(q=>q.t===p.t&&q!==p&&!q.gk&&!q.red&&(q.x-o.x)*cSg(o.t)>0))e.lm=1}p.br.won=M.clock;cmRelease(o,(p.x-o.x)*1.5+(M_r()-.5)*80,(p.y-o.y)*1.5+(M_r()-.5)*80,0,"x");B.last=p;B.lastT=p.t;o.clCd=M.clock+.6;if(p===M.me)M.stats.tkl++;if(o===M.me)M.stats.lost++;popup(p.x,p.y-80,rd?"읽었다!":"태클!",rd?"#ff8a80":"#fff");p.rd=null}
  else{if(M.rec)M.log[M.log.length-1].res="lost";p.until=M.clock+[.28,.34,.5][CM.teams[p.t].tac.press|0];p.s="slow"}}
// one tackle button: close → a quick foot tackle, running at it from a bit further → slide in toward the ball
function cmTackleAuto(p){const M=CM,B=M.ball,o=B.own;if(M.clock<p.tkCd||p.s!=="ok")return;const d=o&&o.t!==p.t?cDist(p,o):cDist(p,B);
  if(!p.human&&o&&o.t!==p.t){// judge the angle where the foot will actually arrive (after the wind-up), not where he stands now: a defender who will end up behind the ball carrier doesn't go in at all, he stays on him
    const W=.3-cIQx(p,"d")*.1,fx=o.x+o.vx*W,fy=o.y+o.vy*W,px=p.x+p.vx*W*.5,py=p.y+p.vy*W*.5,fd=Math.hypot(px-fx,py-fy)||1,bh=((px-fx)*o.dir.x+(py-fy)*o.dir.y)/fd<-.35||((p.x-o.x)*o.dir.x+(p.y-o.y)*o.dir.y)/(d||1)<-.35;
    if(bh&&M_r()<(.55+cIQx(p,"d")*.43)*(cmDogso(o,p)?1.05:1)){p.tkCd=M.clock+.35;return}}
  if(o&&o.t!==p.t&&!p.human&&cmDogso(o,p)){// the last man knows a foul here is a red: he only goes in when he can get the ball, never from behind or chasing
    const dl=d||1,ang=((p.x-o.x)*o.dir.x+(p.y-o.y)*o.dir.y)/dl;if(ang<-.15&&M_r()<.85+cIQx(p,"d")*.15){p.tkCd=M.clock+.3;return}}
  if(o&&o.t!==p.t&&d<=66){cmTackle(p);return}
  if(d<175&&Math.hypot(p.vx,p.vy)>110){if(!p.human){// a slide only if I'm getting to the ball first; arriving after a man who is through on goal is a red
      const q=M.ps.filter(z=>z.t!==p.t&&!z.gk&&!z.red).sort((a,c)=>cDist(a,B)-cDist(c,B))[0];if(q&&cDist(q,B)<cDist(p,B)*.9&&cmDogso(q,p)&&M_r()<.8+cIQx(p,"d")*.2){p.tkCd=M.clock+.3;return}}
    p.dir=cmNorm({x:B.x+B.vx*.12-p.x,y:B.y+B.vy*.12-p.y});cmSlide(p);return}
  cmTackle(p)}
function cmSlide(p){const M=CM;if(M.clock<p.tkCd||p.s!=="ok")return;p.tkCd=M.clock+1.6;p.sta=Math.max(0,p.sta-.06);p.s="slide";p.until=M.clock+.42;const v=cmSpeed(p)*2.1;p.vx=p.dir.x*v;p.vy=p.dir.y*v;p.slHit=false;const o=M.ball.own;p.slEv=cmLog("slide",{p:p.id,tm:p.t,x:Math.round(p.x),y:Math.round(p.y),d:Math.round(o&&o.t!==p.t?cDist(p,o):cDist(p,M.ball)),vs:o&&o.t!==p.t?o.id:null,res:"miss"})}
// a booking without a foul (time wasting): second yellow sends him off and someone else takes it
function cmBook(by,cw){const M=CM;by.yc=(by.yc||0)+1;const card=by.yc>=2?"r2":"y";cmLog("book",{p:by.id,tm:by.t,card,cw});if(by===M.me){if(card==="y")M.stats.yc=(M.stats.yc||0)+1;else M.stats.rc=1}
  M.cards=M.cards||[];M.cards.push({p:by.id,t:by.t,c:card==="y"?"y":"r",why:cw,clock:M.clock});M.msg={text:cw,t:M.clock,sub:(card==="y"?"🟨 경고 · ":"🟥 퇴장 · ")+by.name+(card==="y"?"":" (경고 누적)")};
  if(card!=="y"){cmSendOff(by);const rs=M.rs;if(rs&&rs.taker===by){const q=cmField(by.t).filter(z=>!z.red).sort((x,y)=>cDist(x,rs)-cDist(y,rs))[0];if(q){rs.taker=q;rs.ready=false;rs.t0=M.clock;M.ball.own=null}}}}
// was the fouled player through on goal? (nobody but the fouler and the keeper could have stopped him)
function cmDogso(vic,by){const M=CM,t=vic.t,sg=cSg(t),gx=cGX(t),vx=gx-vic.x,vy=CFD.GC-vic.y,L2=vx*vx+vy*vy;if(L2>820*820||cU(t,vic.x)<.58)return false;if(vic.vx*sg<40&&!(M.ball.own===vic||cDist(M.ball,vic)<60))return false;
  for(const q of M.ps){if(q.t===t||q.gk||q===by||q.red)continue;if((q.x-vic.x)*sg<-20)continue;const s2=clamp(((q.x-vic.x)*vx+(q.y-vic.y)*vy)/L2,0,1);if(Math.hypot(q.x-(vic.x+vx*s2),q.y-(vic.y+vy*s2))<170)return false}return true}
function cmSendOff(p){const M=CM,B=M.ball;p.red=1;p.redT=M.clock;if(B.own===p)B.own=null;p.x=CFD.MX+(p.t?60:-60)*(1+p.id%3);p.y=CFD.WH+260;p.vx=p.vy=0;p.br={};if(p===M.me){p.human=false;M.meOff=1}}
function cmFoul(by,vic,why){const M=CM,t=vic.t,sg=cSg(t),inBox=Math.abs(vic.x-cGX(t))<CFD.BOXD&&Math.abs(vic.y-CFD.GC)<CFD.BOXH;why=why||"파울";
  // how bad was it? the referee reads the situation, not just the contact
  const sp=Math.hypot(vic.vx,vic.vy),fwd=vic.vx*sg>80,dogso=cmDogso(vic,by),hard=/뒤에서/.test(why)&&(sp>220||/슬라이딩/.test(why))&&M_r()<.7,prom=cU(t,vic.x)>.55&&fwd&&sp>200;
  let card=null,cw="";if(dogso){card=inBox?"y":"r";cw="명백한 득점 기회 저지"}else if(why==="전술적 파울"){card="y";cw="역습 저지"}else if(hard){card="y";cw="위험한 "+why}else if(/슬라이딩/.test(why)&&sp>230&&M_r()<.5){card="y";cw="무모한 슬라이딩"}else if(prom&&M_r()<.4){card="y";cw="유망한 공격 저지"}
  if(card==="y"){by.yc=(by.yc||0)+1;if(by.yc>=2){card="r2";cw="경고 누적"}}
  cmLog("foul",{p:by.id,tm:by.t,vs:vic.id,x:Math.round(vic.x),y:Math.round(vic.y),why,card,cw,pk:inBox?1:0});if(by===M.me)M.stats.foul++;vic.s="tumble";vic.until=M.clock+.6;
  if(typeof sfx==="function")sfx("whistle",.7);
  if(inBox)cmRestart("pk",t,cGX(t)-cSg(t)*200,CFD.GC,null);else cmRestart("fk",t,clamp(vic.x,CFD.X0+40,CFD.X1-40),clamp(vic.y,CFD.Y0+20,CFD.Y1-20),null);
  M.msg={text:(inBox?"페널티킥!":"프리킥")+" · "+why,t:M.clock,sub:card?(card==="y"?"🟨 경고 · ":"🟥 퇴장 · ")+by.name+" ("+cw+")":null};
  if(card&&by===M.me){if(card==="y")M.stats.yc=(M.stats.yc||0)+1;else M.stats.rc=1}if(card){M.cards=M.cards||[];M.cards.push({p:by.id,t:by.t,c:card==="y"?"y":"r",why:cw,clock:M.clock});if(card!=="y")cmSendOff(by)}}
// offside: receivers beyond the second-to-last defender inside the final third when the pass is played
function cmMarkOffside(p){const M=CM,t=p.t,B=M.ball;for(const q of M.ps)q.offs=false;
  const defs=M.ps.filter(q=>q.t!==t).map(q=>cU(t,q.x)).sort((a,c)=>c-a),line=Math.max(defs[1]||0,cU(t,B.x));
  for(const q of M.ps)if(q.t===t&&q!==p&&!q.gk){const u=cU(t,q.x);if(u>2/3&&u>line+.004)q.offs=true}}

// ---------- the sim ----------
// 경기 운영: lead late → lock it (keep the ball, drop the block, no risks); behind late → everything forward (keeper too at the death)
// options that were removed or shortened: old saves and custom specs fall back to the nearest one left
function cTacFix(o){if(o.line>1)o.line=1;return o}
// time wasting is part of shutting the game down ("리드 시 잠그기")
const cWaste=t=>CM.teams[t].mode==="lock";
const CTAC_LOCK={tempo:0,pas:0,press:0,line:0,cpress:0,rest:2,shoot:0,runs:0,trans:0},CTAC_CHASE={tempo:2,runs:2,press:2,line:1,cpress:2,rest:0,shoot:2,trans:2,cross:2};
function cmTacState(){const M=CM;for(const T of M.teams){if(!T.tac0)T.tac0=T.tac;const b=T.tac0,st=b.state|0,gd=M.score[T.i]-M.score[1-T.i],f=M.clock/CFD.DUR;
  let mode=null;if((st===1||st===3)&&gd>0&&f>.6)mode="lock";else if((st===2||st===3)&&gd<0&&f>.62)mode=f>.88?"allin":"chase";
  if(mode!==T.mode){T.mode=mode;T.tac=mode?Object.assign({},b,mode==="lock"?CTAC_LOCK:CTAC_CHASE,mode==="allin"?{gkplay:2}:{}):b;if(M.rec)cmLog("tacmode",{tm:T.i,mode:mode||"base"})}}}
// futsal rotation: pass and go. The passer bursts into the next slot up on his side, the man there drops into the one he left,
// so somebody is always arriving up top and their markers keep having to pass men on. Nothing on a timer any more
function cmRotTick(){}
// a rotation's new spots hold for the rest of that spell on the ball (the next turn starts from where they now are); lose it and everyone
// goes back to his own defensive spot
const cRotOn=p=>!!(p.rot&&CM.possTeam===p.t&&CM.possT0===p.rot.pt);
function cmRotPass(a,q,tx){const M=CM,t=a.t,T=M.teams[t];if(!T.tac.rotate||a.gk||a.human||M.clock<(T.rotT||0))return;const RS=cmRest(t);if(RS.has(a)||cPI(a,"fr",1)===0)return;
  // one turn at a time: the next one starts once everyone from the last has got where he was going
  if(M.clock<(T.rotBusy||0))return;
  // it is the man who plays it forward or square and then goes: a front man laying it back is the wall, not the start of a rotation
  if(tx!=null&&(tx-a.x)*cSg(t)<-40)return;if((a.au??a.bu)>=.7)return;
  // their half only: turning three men over in our own half (tried, even only against a high press) leaves the shape tangled when we lose it
  if(cU(t,a.x)<.45)return;
  const pv=T.tac.pivot?cmPivot(t):null;// with a pivot it is 3-1: he stays the fixed point and the others turn around him
  const eu=p=>cRotOn(p)?p.rot.bu:p.au,ev=p=>cRotOn(p)?p.rot.bv:p.av,ua=eu(a),va=ev(a);
  const C=cmField(t).filter(z=>z!==a&&z!==q&&z!==pv&&!z.red&&!z.human&&!RS.has(z)&&cPI(z,"fr",1)!==0),dist=(z,u,v)=>Math.abs(ev(z)-v)+Math.abs(eu(z)-u)*.5;
  // A (the passer) goes into the next slot up on his side, or into an empty front; B, who was there, moves on to C's slot; C drops into A's.
  // one pass turns three men round a slot each, the next pass turns the next three: the whole team circulates and every slot stays filled
  let b=C.filter(z=>eu(z)>ua+.12).sort((x,y)=>dist(x,ua,va)-dist(y,ua,va))[0],ub;if(b)ub=eu(b);else{const ff=cmFrontFill(t);b=C.filter(z=>ff.has(z)||Math.abs(eu(z)-ua)<.1).sort((x,y)=>dist(x,ua,va)-dist(y,ua,va))[0];if(!b)return;ub=.76}
  const vb=ev(b),c=C.filter(z=>z!==b).sort((x,y)=>dist(x,ua,va)-dist(y,ua,va))[0],until=M.clock+3.2,pt=M.possT0;T.rotBusy=until;
  if(c&&dist(c,ua,va)<.9){const uc=eu(c),vc=ev(c);a.rot={bu:ub,bv:vb,until,pt,up:1};b.rot={bu:uc,bv:vc,until,pt};c.rot={bu:ua,bv:va,until,pt};c.br.spotT=0}else{a.rot={bu:ub,bv:vb,until,pt,up:1};b.rot={bu:ua,bv:va,until,pt}}
  a.br.spotT=0;b.br.spotT=0;T.rotT=M.clock+.6;if(q)q.br.rotNext={a,until:M.clock+2.8};/* rehearsed: the man it goes to is already looking for the runner */
  // his run: straight up his side, or diagonally into the middle behind them if that is where the grass is
  const sy=clamp(CFD.GC+vb*CFD.HH,CFD.Y0+90,CFD.Y1-90),su=Math.min(.8,ub+.02),dx=cX(t,Math.min(.82,ub+.06)),dy=CFD.GC+vb*CFD.HH*.25;
  const free=(x,y)=>Math.min(...M.ps.filter(o=>o.t!==t&&!o.red).map(o=>Math.hypot(o.x-x,o.y-y)));const diag=free(dx,dy)>free(cX(t,su),sy)+40&&free(dx,dy)>150;
  a.br.run=diag?{x:dx,y:dy,until:M.clock+2.6}:{x:cX(t,su),y:sy,until:M.clock+2.6};
  // the other two go all the way to their new spots too (B makes room, C fills behind) instead of drifting about near them
  const go2=(z,r)=>{z.br.run={x:cX(t,r.bu),y:clamp(CFD.GC+r.bv*CFD.HH,CFD.Y0+90,CFD.Y1-90),until:M.clock+2.6}};go2(b,b.rot);if(c&&c.rot&&c.rot.until===until)go2(c,c.rot);if(M.rec)cmLog("rotate",{tm:t,a:a.id,b:b.id,c:c?c.id:-1,diag:diag?1:0,own:cU(t,a.x)<.45?1:0})}
function cmStep(dt){const M=CM;if(!M||M.phase==="end")return;M.t+=dt;if(M.phase==="play"||M.phase==="restart")cmTacState();if(M.phase==="play")cmRotTick();
  if(M.phase==="goal"){if(M.clock-M.goalT>2.4){if(M.clock>=CFD.DUR){cmEnd();return}cmKickoff(M.goalTeam===0?1:0)}M.clock+=dt;cmMove(dt);cmBallStep(dt);return}
  if(M.phase==="half"){if(M.t-M.halfT>2.2){M.half=2;M.graceT=null;for(const q of M.ps)q.sta=Math.min(1,(q.sta??1)+.15);/* a breather at half-time */cmKickoff(1)}return}
  M.clock+=dt;const grace=(T0)=>{if(M.clock>=T0+8)return false;if(M.graceT!=null)return M.possTeam===M.graceT&&!M.ball.held&&!(M.ball.own&&M.ball.own.gk);if(cmLiveAttack()){M.graceT=M.ball.own?M.ball.own.t:M.ball.lastT;return true}return false};// once the referee lets a break run, it runs until that attack is over
  if(M.half===1&&M.clock>=CFD.DUR/2&&M.phase==="play"&&!grace(CFD.DUR/2)){M.phase="half";M.halfT=M.t;M.msg={text:"하프타임",t:M.clock};if(typeof sfx==="function")sfx("whistle");return}
  if(M.clock>=CFD.DUR&&M.phase==="play"&&!grace(CFD.DUR)){cmEnd();return}
 if(M.phase==="play")cmCombos(dt);else M.screen=null;
  for(const p of M.ps)if(!p.red&&(!p.human||(M.phase==="restart"&&M.rs.taker!==p&&p.human))){if(p.human&&M.phase!=="restart")continue;if(p.gk)cmKeeper(p,dt);else{p.goL=0;cmBrain(p,dt);if(M.phase==="play")cmSprintRule(p)}}
  if(M.me&&M.me.human&&!M.me.red)cmHuman(M.me,dt);
  if(M.phase==="restart")cmRestartTick(dt);
  cmMove(dt);cmBallStep(dt);if(M.phase==="play")cmContact(dt);if(M.phase==="play"){cmAerial();if(M.phase==="play")cmClaims();if(M.phase==="play")cmReferee()}if(M.rec)cmSample();if(M.me)cmRateTick();
  // tactic adherence for my rating
  const me=M.me;if(me&&M.ball.own!==me&&M.phase==="play"){M.stats.zoneN++;const a=cmAnchor(me);if(cDist(me,a)<240)M.stats.inZone++}}
// shoulder to shoulder: running alongside the carrier, the stronger man slows the other down and can muscle him off the ball
function cmDblTick(){const M=CM,D=M.dbl;if(!D)return;const B=M.ball,o=B.own;let res=null;if(o&&o.t===D.tm)res="won";else if(o&&o!==D.car)res="passed";else if(!o&&B.last===D.car&&M.clock-D.t0>.1)res="passed";else if(o===D.car&&M.ps.filter(q=>q.t===D.tm&&cDist(q,o)<110).length===0)res="beaten";else if(M.clock-D.t0>3)res="held";
  if(res){cmLog("combo",{kind:"double",res,tm:D.tm,vs:D.car.id,x:Math.round(B.x),y:Math.round(B.y)});M.dbl=null}}
function cmContact(dt){const M=CM,B=M.ball,o=B.own;cmDblTick();cmBaitTick(dt);cmTackleTick();if(!o||o.gk||o.red)return;
  for(const q of M.ps){if(q.rd&&q.rd.id===o.id&&M.clock<q.rd.until&&!q.human&&q.s==="ok"&&!q.tkW&&cDist(q,o)<66){q.tkCd=M.clock+.9;q.tkAnim=M.clock;q.tkDir=cmNorm({x:o.x-q.x,y:o.y-q.y});cmTackleHit(q,0)}}const sp=Math.hypot(o.vx,o.vy);
  for(const q of M.ps){if(q.t===o.t||q.gk||q.red||q.s!=="ok")continue;const d=cDist(q,o);if(d>CFD.R*2+10)continue;
    const fr=((q.x-o.x)*o.dir.x+(q.y-o.y)*o.dir.y)/(d||1);if(fr>.65||fr<-.75)continue;// beside him, not in front/behind
    const ds=(q.st.str-o.st.str)/100;o.cs=clamp(.12+ds*.45,.02,.4);o.csT=M.clock+.12;q.cs=clamp(.06-ds*.4,0,.3);q.csT=M.clock+.12;
    if(M.clock<(q.tkCd||0)||cmImm(o,q)||sp<60)continue;
    const rate=clamp(.35+ds*1.4+(q.st.tac-o.st.ctl)/300,.04,1.6)*(o.st.str<q.st.str?1:.7);
    if(M_r()<rate*dt){q.tkCd=M.clock+.9;q.br.won=M.clock;cmLog("tackle",{p:q.id,tm:q.t,vs:o.id,x:Math.round(o.x),y:Math.round(o.y),d:Math.round(d),ang:"shoulder",res:"won"});
      B.own=null;B.last=q;B.lastT=q.t;const dx=o.x-q.x,dy=o.y-q.y,l=Math.hypot(dx,dy)||1;B.vx=o.vx*.6+dx/l*120;B.vy=o.vy*.6+dy/l*120;B.vz=0;o.clCd=M.clock+.45;
      if(typeof popup==="function")popup(q.x,q.y-90,"몸싸움!","#7be07a");return}}}
function cmMove(dt){const M=CM;
  for(const p of M.ps){if(p.gk)continue;if(p.red){p.vx=p.vy=0;p.x=CFD.MX+(p.t?60:-60)*(1+p.id%3);p.y=CFD.WH+260;continue}
    if(p.s!=="ok"&&M.clock>p.until)p.s="ok";
    const own=M.ball.own===p;let sp=cmSpeed(p)*(own?(.78+cS(p.st.dri)*.12):1)*(M.clock<(p.csT||0)?1-p.cs:1),spr=p.spr&&p.sta>.05&&p.s==="ok";
    if(spr)sp*=own?1.25:1.3;
    {const v0=205+cS(p.st.pac)*50,f=Math.hypot(p.vx,p.vy)/v0,acc=Math.hypot(p.vx-(p.pvx||0),p.vy-(p.pvy||0))/Math.max(dt,1e-3),ss=cS(p.st.sta);p.pvx=p.vx;p.pvy=p.vy;
      const drain=((spr?.008:0)+.012*Math.pow(Math.max(0,f-.4),1.3)+.000004*Math.max(0,acc-250))*(1.4-ss*.65)*.65,/* most men can still run at the end; the fit ones still have more */rec=f<.4?(.01*(1-f/.4)+.002)*(.75+ss*.5):0;
      p.sta=clamp(p.sta+(rec-drain)*dt,0,1)}
    if(p.s==="slow")sp*=.5;
    if(p.s==="slide"){const k=Math.pow(.2,dt);p.vx*=k;p.vy*=k;if(M.clock>p.until){p.s="down";p.until=M.clock+.45}}
    else if(p.s==="down"||p.s==="tumble"){p.vx*=Math.pow(.05,dt);p.vy*=Math.pow(.05,dt)}
    else if(M.clock<(p.dash||0)){}
    else{const l=Math.hypot(p.ix,p.iy);let ix=p.ix,iy=p.iy;if(l>1){ix/=l;iy/=l}
      if(M.clock<(p.fooled||0)){if(p.human){ix*=.25;iy*=.25}else{ix=-ix*.6;iy=-iy*.6}}
      // limited force: getting up to speed takes a moment, braking and turning are quicker but never instant
      const dvx=ix*sp-p.vx,dvy=iy*sp-p.vy,dl=Math.hypot(dvx,dvy);if(dl>.01){const cur=Math.hypot(p.vx,p.vy),along=cur>1?(dvx*p.vx+dvy*p.vy)/(cur*dl):1;
        // momentum: speed builds up quickly at first and tapers toward top speed (~1s to 90% at acc 99); braking/cutting back is quicker
        const tau=cTau(p)*(own?1.15:1)*(along<-.2?.42:1),m=Math.min(dl,Math.max(dl*(1-Math.exp(-dt/tau)),(along<-.2?520:70)*dt));p.vx+=dvx/dl*m;p.vy+=dvy/dl*m}
      const vv=Math.hypot(p.vx,p.vy),il=Math.hypot(ix,iy);if(vv>45)p.dir={x:p.vx/vv,y:p.vy/vv};else if(il>.15)p.dir={x:ix/il,y:iy/il}}
    {const sp=Math.hypot(p.vx,p.vy);p.dist+=sp*dt;if(own){p.carD=(p.carD||0)+sp*dt;p.carF=(p.carF||0)+Math.max(0,p.vx*cSg(p.t))*dt}if(sp>cmSpeed(p)*.85)p.sdist=(p.sdist||0)+sp*dt;if(sp>(p.vmax||0))p.vmax=sp}p.x+=p.vx*dt;p.y+=p.vy*dt;p.x=clamp(p.x,CFD.X0-60,CFD.X1+60);p.y=clamp(p.y,CFD.Y0-50,CFD.Y1+50);
    if(M.phase==="restart"&&M.rs&&M.rs.type==="ko"&&!M.rs.ready||M.phase==="restart"&&M.rs&&M.rs.type==="ko"){if((p.x-CFD.MX)*cSg(p.t)>0&&p!==M.rs.taker)p.x=CFD.MX-cSg(p.t)*4}}
  // bodies don't overlap (that's what makes a screen work)
  const fs=M.ps.filter(q=>!q.red);for(let i=0;i<fs.length;i++)for(let j=i+1;j<fs.length;j++){const a=fs[i],b=fs[j];const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),m=CFD.R*2;
    if(d<m&&d>.01){const k=(m-d)/2,nx=dx/d,ny=dy/d,wa=a.gk?.15:a===M.ball.own?(.75-a.st.str/400):.5,wb=b.gk?.15:b===M.ball.own?(.75-b.st.str/400):.5;a.x-=nx*k*wa*2;a.y-=ny*k*wa*2;b.x+=nx*k*wb*2;b.y+=ny*k*wb*2}}
  // a slide that reaches the ball knocks it; one that reaches the man first is a foul
  for(const p of fs){if(p.s!=="slide"||p.slHit)continue;const B=M.ball,o=B.own;
    if(cDist(p,B)<CFD.R+CFD.BR+10&&B.z<20){p.slHit=true;if(p.slEv){p.slEv.res=o&&o.t!==p.t?(!cmImm(o,p)?"won":"dodged"):"ball";p.slEv.hx=Math.round(p.x);p.slEv.hy=Math.round(p.y)}if(o&&o.t!==p.t&&!cmImm(o,p)){p.br.won=M.clock;cmRelease(o,p.vx*.3+(M_r()-.5)*80,p.vy*.3+(M_r()-.5)*80,0,"x");B.last=p;B.lastT=p.t;o.clCd=M.clock+.6;if(p===M.me)M.stats.tkl++;if(o===M.me)M.stats.lost++;popup(p.x,p.y-80,"슬라이딩!","#fff")}
      else if(!o){const mate=B.last&&B.last.t===p.t&&M.clock-(B.last.br&&B.last.br.won||-9)<1;const k=mate?.15:.4;B.vx=B.vx*.3+p.vx*k;B.vy=B.vy*.3+p.vy*k;B.last=p;B.lastT=p.t}}
    else if(o&&o.t!==p.t&&cDist(p,o)<CFD.R*2+2){p.slHit=true;if(p.slEv)p.slEv.res="foul";const bh=((p.x-o.x)*o.dir.x+(p.y-o.y)*o.dir.y)/(cDist(p,o)||1)<-.35;cmFoul(p,o,bh?"뒤에서 슬라이딩":"늦은 슬라이딩");return}}}
function cmBallStep(dt){const M=CM,B=M.ball,o=B.own;
  if(o){B.sk=false;B.curl=0;const knock=o.spr&&o.sta>.05,r=CFD.R+CFD.BR+4+(knock?44*(1.25-o.st.dri/100):0);
      // shielding: with a man closing in, keep the ball on the far foot — the better your touch, the more you hide it behind your body
      let bx=o.dir.x,by=o.dir.y,rr=r;if(!knock&&!o.gk){let dm=null,dd=95;for(const q of M.ps){if(q.t===o.t||q.gk||q.red)continue;const d=cDist(q,o);if(d<dd){dd=d;dm=q}}
        if(dm){const ax=o.x-dm.x,ay=o.y-dm.y,al=Math.hypot(ax,ay)||1,sp0=Math.hypot(o.vx,o.vy),at=Math.max(0,-(o.vx*ax+o.vy*ay)/al),sh=(.3+cS(o.st.ctl)*.45)*clamp((95-dd)/45,0,1)*clamp(1-at/(cmSpeed(o)*.55),0,1)*clamp(1.3-sp0/cmSpeed(o),.25,1);/* you can't hide the ball while running at him or at full pace: shielding means slowing and turning side-on */bx=bx*(1-sh)+ax/al*sh;by=by*(1-sh)+ay/al*sh;const bl=Math.hypot(bx,by)||1;bx/=bl;by/=bl;rr=r*.92}}
      const tx=o.x+bx*rr,ty=o.y+by*rr,k=Math.min(1,dt*(knock?9:18));
    B.x+=(tx-B.x)*k;B.y+=(ty-B.y)*k;B.vx=o.vx;B.vy=o.vy;B.z=0;B.vz=0;B.spin+=Math.hypot(o.vx,o.vy)*dt/CFD.BR;return}
  const air=B.z>0;const sp0=Math.hypot(B.vx,B.vy),fr=Math.pow(air?.8:B.sk&&sp0>350?.62:CFR,dt);B.vx*=fr;B.vy*=fr;const sp=Math.hypot(B.vx,B.vy);
  // curl: spin bends the path (finesse shots, passes bent around a defender); fades as the ball slows
  if(B.curl&&sp>60){if(!M.trail||M.trail.ball!==B.kickId)M.trail=Object.assign([],{ball:B.kickId});M.trail.push({x:B.x,y:B.y});M.trail.t=M.clock;if(M.trail.length>60)M.trail.shift();const a=B.curl*dt,c=Math.cos(a),s2=Math.sin(a),vx=B.vx*c-B.vy*s2;B.vy=B.vx*s2+B.vy*c;B.vx=vx;B.curl*=Math.pow(.2,dt)}else B.curl=0;if(sp<900)B.rk=false;if(!air&&sp<10)B.vx=B.vy=0;
  B.px=B.x;B.py=B.y;B.x+=B.vx*dt;B.y+=B.vy*dt;B.spin+=sp*dt/CFD.BR;
  if(air||B.vz>0){B.vz-=1500*dt;B.z+=B.vz*dt;if(B.z<=0){B.z=0;if(B.vz<-200){B.vz=-B.vz*.3;B.z=.01;if(!B.bnc){B.vx*=.5;B.vy*=.5}B.bnc=1}else B.vz=0}}
  // posts and nets
  for(const [gx,sg] of [[CFD.X0,-1],[CFD.X1,1]]){for(const py of [CFD.GY0,CFD.GY1]){const dx=B.x-gx,dy=B.y-py,d=Math.hypot(dx,dy),m=CFD.BR+7;if(d<m&&d>.01&&B.z<80){const nx=dx/d,ny=dy/d,vn=B.vx*nx+B.vy*ny;B.x=gx+nx*m;B.y=py+ny*m;if(vn<0){B.vx-=1.7*vn*nx;B.vy-=1.7*vn*ny}popup(B.x,B.y-50,"땡!","#fff");if(B.last&&B.postK!==B.kickId&&M.kick&&M.kick.kind==="s"){B.postK=B.kickId;cmLog("post",{p:B.last.id,tm:B.last.t})}}}
    if((sg<0?B.x<gx:B.x>gx)&&B.y>CFD.GY0&&B.y<CFD.GY1&&B.z<80){const back=gx+sg*CFD.GD;if(sg<0?B.x<back+CFD.BR:B.x>back-CFD.BR){B.x=back-sg*CFD.BR;B.vx*=-.2}
      if(B.y<CFD.GY0+CFD.BR){B.y=CFD.GY0+CFD.BR;B.vy=Math.abs(B.vy)*.3}if(B.y>CFD.GY1-CFD.BR){B.y=CFD.GY1-CFD.BR;B.vy=-Math.abs(B.vy)*.3}}}
  // keepers
  for(const T of M.teams){const k=T.gk;if(k.kst===3)continue;if(M.kick&&M.kick.by===k&&M.clock-M.kick.t<.6)continue;const dive=k.kst===1||k.kst===2,rx=(dive?20:22)+CFD.BR,ry=(dive?34+cS(k.st.pac)*16:((k.mv||0)<150?30:20)+cS(k.st.com)*8)+CFD.BR-Math.max(0,B.z-45)*.6;/* a set keeper (not still running) spreads: a leg or an arm out covers about a metre either side without diving */
    let dx=B.x-k.x,dy=B.y-(k.y-6);if(B.px!=null){let best=(dx/rx)**2+(dy/ry)**2;for(let f=.25;f<1;f+=.25){const qx=B.px+(B.x-B.px)*f-k.x,qy=B.py+(B.y-B.py)*f-(k.y-6),v=(qx/rx)**2+(qy/ry)**2;if(v<best){best=v;dx=qx;dy=qy}}}const cr=M.kick&&M.kick.kind==="c"&&M.kick.by.t!==k.t;if(cr&&!M.kick.gkMiss&&B.z<160&&(dx/(rx+22))**2+(dy/(ry+22))**2<1){if(M_r()<.45+k.st.ctl/300){B.z=0;B.vz=0;M.kick.kind="c_done"}else{M.kick.gkMiss=1;continue}}else if(B.z>95||(dx/rx)**2+(dy/ry)**2>=1)continue;const out=cSg(k.t),spd=Math.hypot(B.vx,B.vy);
    {const back=B.lastT===k.t&&!B.rk&&M.kick&&M.kick.by!==k&&M.kick.kind!=="s",hands=cmGkHands(k)&&!back;
      if(!hands){if(B.z<40&&spd<(back?1200:760)){cmGkFeet(k);continue}if(B.z>=40)continue}}
    const central=Math.abs(dy)<ry*.55,catchV=dive?380+k.st.ctl*2.5:560+k.st.ctl*5;
    if(spd<catchV&&(central||spd<420)){if(B.z>45&&M.clock-(k.jmp??-9)>.6){k.jmp=M.clock-.2;k.jmpH=Math.min(55,B.z*.45)}if(M.open)cmResolve(M.open.tm===k.t?"ok":M.open.k==="s"?(cmOnFrame(k)?"catch":"catch_wide"):"int",k);B.vx=B.vy=B.vz=0;B.z=0;k.kst=3;k.kuntil=M.clock+.9;B.own=null;B.held=k;B.last=k;B.lastT=k.t;for(const p of M.ps)p.offs=false}
    else{if(M.open)cmResolve(M.open.tm===k.t?"ok":M.open.k==="s"?(cmOnFrame(k)?"save":"save_wide"):"int",k);k.kst=k.kst===1?1:2;k.kuntil=Math.max(k.kuntil,M.clock+.35);const side=Math.abs(B.y-CFD.GC)>8?Math.sign(B.y-CFD.GC):(dy>=0?1:-1),pv=260+spd*.16;B.vx=-out*(70+M_r()*90);B.vy=side*pv;B.x=k.x+out*(rx*.6);B.y=k.y-6+side*(ry+2);B.vz=300;B.z=1;B.last=k;B.lastT=k.t;B.rk=false;popup(k.x,k.y-90,"선방!","#7be07a")}}
  if(B.held){const k=B.held;B.x=k.x+cSg(k.t)*16;B.y=k.y+4;B.vx=B.vy=0;if(k.kst!==3)B.held=null}}
// whoever reaches a ground ball takes it; against a carrier it's a poke the shield can stop
// a struck shot is too quick to control, but a body in its path still stops it: it hits him and ricochets.
// a defender squared up to the shooter fills more of the lane (leg out, body turned into it)
// a ball struck at a man: does he get anything on it, and if he does, does he kill it or does it come off him?
// off = how far from the middle of him it passes (0 centre .. 1 edge of his reach), tr = time it took to get to him (no time = no reaction),
// f = his facing toward where it came from (1 square on .. -1 back to it), z = height (a bouncing ball is harder)
function cmTouchP(p,sp,off,tr,f,z){let pt=.97-.42*Math.pow(off,1.5),pen=1;if(tr<.35)pen*=.55+tr*1.3;pen*=f<-.3?.7:f<.3?.88:1;if(z>8)pen*=.85;pt*=1-(1-pen)*(.3+.7*off);// the middle of him gets hit whether he reacts or not; reaching for it is what takes time and the right stance
  pt=clamp(pt*(.9+cS(p.st.int)*.12),.08,.99);
  const pc=clamp(1.25-sp/1100,.06,.97)*(f>.3?1:.82)*(.85+cS(p.st.ctl)*.2)*(1-off*.3);return [pt,pc]}
// it came off him: a glance off the edge carries on, slower and bent; one off the middle of him bounces back the way it came
function cmDeflect(p,sp,ux,uy,off){const B=CM.ball,M=CM,edge=off>.5&&M_r()<.75,a=edge?Math.atan2(uy,ux)+(M_r()-.5)*1.8:Math.atan2(-uy,-ux)+(M_r()-.5)*2.6,v=sp*(edge?.45+M_r()*.3:.18+M_r()*.3);
  B.vx=Math.cos(a)*v;B.vy=Math.sin(a)*v;B.vz=M_r()<.3?100+M_r()*200:0;B.rk=false;B.sk=false;B.plan=null;B.curl=0;B.to=null;B.last=p;B.lastT=p.t;p.mk=B.kickId;p.mkT=CM.clock;M.kick={by:p,kind:"x",t:M.clock}}
function cmBodyBlock(){const M=CM,B=M.ball;if(!B.rk||B.own||B.held||B.z>50)return false;const sp=Math.hypot(B.vx,B.vy),sh=M.kick&&M.kick.by;if(sp<=950||!sh||M.clock-M.kick.t<.03)return false;
  const dt=1/60,px=B.x-B.vx*dt,py=B.y-B.vy*dt,sx=B.x-px,sy=B.y-py,L2=sx*sx+sy*sy||1,ux=B.vx/sp,uy=B.vy/sp;
  for(const p of M.ps){if(p===sh||p.gk||p.red||p.s==="down"||p.s==="tumble")continue;const u=clamp(((p.x-px)*sx+(p.y-py)*sy)/L2,0,1),d=Math.hypot(p.x-(px+sx*u),p.y-(py+sy*u));
    const sq=p.t!==sh.t&&-(p.dir.x*ux+p.dir.y*uy)>.3,R=CFD.R+CFD.BR-3+(sq?3+cS(p.st.int)*6:0);if(d>R)continue;
    if(p.mk===B.kickId&&CM.clock-(p.mkT||0)<.35)continue;const off=clamp(d/R,0,1),[pt]=cmTouchP(p,sp,off,M.clock-M.kick.t,-(p.dir.x*ux+p.dir.y*uy),B.z);
    if(M_r()>pt){p.mk=B.kickId;p.mkT=CM.clock;if(off<.4)popup(p.x,p.y-84,"다리 사이로!","#ffd54f");if(M.rec)cmLog("slip",{p:p.id,tm:p.t,k:"s",x:Math.round(B.x),y:Math.round(B.y)});continue}// past him: through the legs / off the edge without touching
    cmDeflect(p,sp,ux,uy,off);
    if(M.open)cmResolve(p.t===sh.t?"deflect":"block",p);{const gx=cOX(p.t),yl=B.y+uy*((gx-B.x)/(ux||1e-6)),gl=p.t!==sh.t&&Math.abs(B.x-gx)<110&&(gx-B.x)*ux>0&&yl>CFD.GY0&&yl<CFD.GY1?1:0;cmLog("block",{p:p.id,tm:p.t,x:Math.round(B.x),y:Math.round(B.y),gl})}popup(p.x,p.y-84,"막았다!","#fff");return true}
  return false}
function cmClaims(){const M=CM,B=M.ball;if(cmBodyBlock())return;if(B.held||B.z>24)return;const o=B.own;
  for(const p of M.ps){if(p.gk||p.red||p===o||p.s==="down"||p.s==="tumble"||M.clock<p.clCd||M.clock<p.kLockT&&p.kLock===B.kickId)continue;const d=cDist(p,B);
    // a ball going past just out of reach: he stretches a leg / goes to ground for it, and either takes it or knocks it away
    if(!o&&!p.human&&B.last&&B.last.t!==p.t&&B.z<12&&p.lgK!==B.kickId&&d>CFD.R+CFD.BR+6&&M.kick&&M.kick.kind!=="x"&&M.kick.by!==p&&M.clock-M.kick.t>=.1){const sp=Math.hypot(B.vx,B.vy),rch=16+cS(p.st.int)*22+(p.s==="ok"?0:-10);
      // at the moment it is closest (it has stopped coming toward him)
      if(d<CFD.R+CFD.BR+6+rch&&sp>60&&sp<1000&&((p.x-B.x)*B.vx+(p.y-B.y)*B.vy)<=0){p.lgK=B.kickId;
        const x=(d-CFD.R-CFD.BR-6)/rch,ch=(1-x)*(1-sp/1150)*(.45+cS(p.st.int)*.45)*(B.rk?.4:1);
        if(M_r()<ch){p.tkAnim=M.clock;p.vx*=.3;p.vy*=.3;p.s="slow";p.until=M.clock+.35;
          if(sp<480&&x<.45&&!B.rk){B.own=p;cmTouch(p);popup(p.x,p.y-84,"끊었다!","#fff");return}
          const dir=cSg(p.t),v=Math.min(220+M_r()*200,sp*.7+60),ang=Math.atan2(B.vy,B.vx)+(M_r()-.5)*1.6;B.vx=Math.cos(ang)*v*.5+dir*v*.6;B.vy=Math.sin(ang)*v*.6;B.rk=false;B.plan=null;B.curl=0;B.to=null;B.last=p;B.lastT=p.t;if(M.open)cmResolve(M.open.k==="s"?"block":"int",p);cmLog("stretch",{p:p.id,tm:p.t,x:Math.round(B.x),y:Math.round(B.y)});popup(p.x,p.y-84,"걷어냈다!","#ccc");return}}
      continue}
    if(d>CFD.R+CFD.BR+6+(!o&&(B.to===p||p.human&&M.kick&&M.kick.by.t===p.t)?16:0))continue;
    if(!o){if(B.rk&&Math.hypot(B.vx,B.vy)>950)continue;if(M.kick&&M.kick.by.t!==p.t&&M.kick.kind!=="x"&&M.clock-M.kick.t<.07)continue;
      if(p.offs){p.offs=false;cmLog("offside",{p:p.id,tm:p.t,x:Math.round(p.x),y:Math.round(p.y)});M.msg={text:"오프사이드!",t:M.clock};if(typeof sfx==="function")sfx("whistle",.6);cmRestart("fk",p.t===0?1:0,clamp(p.x,CFD.X0+40,CFD.X1-40),clamp(p.y,CFD.Y0+20,CFD.Y1-20),null);return}
      const spd=Math.hypot(B.vx,B.vy);
      if(M.kick&&M.kick.kind!=="x"&&M.kick.by!==p&&(M.kick.by.t!==p.t||M.kick.kind==="s")&&spd>140&&B.to!==p){if(p.mk===B.kickId&&CM.clock-(p.mkT||0)<.35)continue;
        const ux=B.vx/spd,uy=B.vy/spd,off=clamp(Math.abs((p.x-B.x)*uy-(p.y-B.y)*ux)/(CFD.R+CFD.BR+6),0,1),[pt,pc]=cmTouchP(p,spd,off,M.clock-M.kick.t,-(p.dir.x*ux+p.dir.y*uy),B.z);
        if(M_r()>pt){p.mk=B.kickId;p.mkT=CM.clock;if(off<.4)popup(p.x,p.y-84,"다리 사이로!","#ffd54f");if(M.rec)cmLog("slip",{p:p.id,tm:p.t,k:M.kick.kind,x:Math.round(B.x),y:Math.round(B.y)});continue}
        if(M_r()>pc){const k0=M.kick.kind;cmDeflect(p,spd,ux,uy,off);p.clCd=M.clock+.2;if(M.open)cmResolve(k0==="s"?(p.t===M.open.tm?"deflect":"block"):"defl",p);popup(p.x,p.y-84,"굴절","#ccc");if(M.rec)cmLog("deflect",{p:p.id,tm:p.t,k:k0,x:Math.round(B.x),y:Math.round(B.y)});return}}
      // one-touch: I pressed just before it arrived
      if(p.human&&p.queue&&M.clock-p.queue.t<.2){const q=p.queue;p.queue=null;B.own=p;cmTouch(p);cmHumanAct(p,q.a,q.hold||0,true);return}
      const mthr=470+cS(p.st.ctl)*380,mate=M.kick&&M.kick.by.t===p.t&&M.kick.by!==p&&(M.kick.kind==="g"||M.kick.kind==="t")&&M.clock-M.kick.t<3,tight=M.ps.some(o=>o.t!==p.t&&!o.gk&&!o.red&&cDist(o,p)<70);if((spd>mthr&&M_r()<(spd-mthr)/800*(1.15-cS(p.st.ctl)))||(mate&&!p.human&&M_r()<((1-cS(p.st.ctl))*.07+(tight?.07:0)+(1-(B.pq??.65))*.1*(tight?1.5:1))*clamp(spd/550,.4,1.6))){cmLog("miscontrol",{p:p.id,tm:p.t,x:Math.round(p.x),y:Math.round(p.y),v:Math.round(spd)});B.vx*=-.35+(M_r()-.5)*.6;B.vy*=(M_r()-.5)*.8;B.last=p;B.lastT=p.t;p.clCd=M.clock+.3;if(p===M.me)popup(p.x,p.y-80,"터치 실수","#ccc");continue}
      if(M.kick&&(M.kick.kind==="l"||M.kick.kind==="l_done")&&M.kick.by.t===p.t&&M.clock-M.kick.t<3&&M_r()<(B.z>3?1:B.z>0||B.vz>0?.7:.35)*(.6+Math.hypot(spd,B.vz)/900)*((1-cS(p.st.ctl))*.45+.06)+(M.ps.some(o=>o.t!==p.t&&!o.gk&&cDist(o,p)<60)?.18:M.ps.some(o=>o.t!==p.t&&!o.gk&&cDist(o,p)<100)?.07:0)){cmLog("miscontrol",{p:p.id,tm:p.t,x:Math.round(p.x),y:Math.round(p.y),v:Math.round(spd),lob:1});B.vx=(M_r()-.5)*320;B.vy=(M_r()-.5)*320;B.last=p;B.lastT=p.t;p.clCd=M.clock+.3;M.kick={by:M.kick.by,kind:"x",t:M.kick.t};if(p===M.me)popup(p.x,p.y-80,"터치 실수","#ccc");continue}
      B.own=p;cmTouch(p);return}
    if(o.t===p.t||M.clock-M.stealT<.9||cmImm(o,p))continue;if(!p.human&&!(p.br.jk&&M.clock>=p.br.jk)&&!(cU(p.t,o.x)<.33)&&!(((p.x-o.x)*o.dir.x+(p.y-o.y)*o.dir.y)>0))continue;
    p.clCd=M.clock+.6;const ox=p.x-o.x,oy=p.y-o.y,l=Math.hypot(ox,oy)||1,dot=(ox*o.dir.x+oy*o.dir.y)/l,far=cDist(B,o)>44;
    let ch=M.ps.filter(q=>q.t===p.t&&q!==p&&!q.gk&&!q.red&&cDist(q,o)<75).length*.11*Math.max(.15,1.3-cS(o.st.ctl)*.6-cS(o.st.str)*.4)+(dot<-.3?.04:dot<.3?.14:(Math.hypot(o.vx,o.vy)<120&&!o.br.fast&&M_r()<.35+cS(o.st.ctl)*.45+cS(o.st.str)*.15?.16:.3))+(dot>.3?clamp(Math.hypot(o.vx,o.vy)/250,0,1)*.25+.08:0)+(cS(p.st.tac)-cS(o.st.str))*.25-(cS(o.st.ctl)-.3)*.2+(far?.3:0);cmLog("poke",{p:p.id,tm:p.t,vs:o.id,x:Math.round(o.x),y:Math.round(o.y),ok:false});if(M_r()<ch){if(M.rec)M.log[M.log.length-1].ok=true;M.stealT=M.clock;p.br.won=M.clock;if(o===M.me)M.stats.lost++;if(p===M.me)M.stats.tkl++;B.own=p;cmTouch(p);popup(p.x,p.y-90,"뺏었다!","#fff");return}}}
function cmTouch(p){const M=CM,B=M.ball;B.to=null;if(M.rec&&M.possTeam!==p.t&&!(M.open&&M.open.tm!==p.t)&&M.phase==="play")cmLog("recov",{p:p.id,tm:p.t,x:Math.round(B.x),y:Math.round(B.y)});if(M.open){const e=M.open,shot=e.k==="s";cmResolve(e.tm===p.t?(e.p===p.id?"self":shot?"deflect":"ok"):(shot?"block":"int"),p)}B.last=p;B.lastT=p.t;B.rk=false;for(const q of M.ps)q.offs=false;if(p===M.me)M.stats.touch++;p.br.got=M.clock;{const sp=Math.hypot(B.vx,B.vy);p.br.inV=sp;p.br.inx=sp>1?B.vx/sp:0;p.br.iny=sp>1?B.vy/sp:0}p.br.from=M.kick&&M.kick.by.t===p.t&&M.kick.by!==p&&M.clock-M.kick.t<4?M.kick.by.id:null;if(p.br.from!=null){p.br.fx=M.kick.x0??M.kick.by.x;p.br.fy=M.kick.y0??M.kick.by.y}if(M.possTeam!==p.t){M.possTeam=p.t;M.possT0=M.clock}
  const pd=M.pend;if(pd){if(pd.by.t===p.t&&pd.by!==p&&M.clock-pd.t<4)M.stats.passOk++;else if(pd.by===M.me&&p.t!==pd.by.t)M.stats.lost++;M.pend=null}
  if(p===M.me&&M.kick&&M.kick.by.t!==p.t&&M.clock-M.kick.t<2)M.stats.int++;const TT=M.teams[p.t].tac;p.br.dc=M.clock+(M.ps.some(o=>o.t!==p.t&&!o.gk&&!o.red&&cDist(o,p)<130)?.06+(1-cIQx(p,"r"))*.12:[.4,.16,.05][TT.tempo|0]);
  // first time, or a touch first? playing it first time saves the touch, but only good technique makes it reliable (a fast ball, or one turned through a right angle, is the hardest);
  // a player who knows he can't do it cleanly takes the touch, and pressure is what makes it worth gambling on
  if(!p.human&&!p.gk&&p.br.dc-M.clock<.22){const tech=cS((p.st.ctl+p.st.spa)/2),q=clamp(p.br.inV/700,.3,1.6),pr=M.ps.some(o=>o.t!==p.t&&!o.gk&&!o.red&&cDist(o,p)<90),pOne=clamp(.1+tech*.75+(pr?.15:0)-q*.15,.03,.95);if(M_r()>pOne)p.br.dc=M.clock+.36+(1-cS(p.st.ctl))*.24}
  // a give-and-go coming back to the runner, or a wall pass to return: play it first time
  if(p.br.give&&M.kick&&M.kick.by.id===p.br.give.mate&&(M.kick.kind==="g"||M.kick.kind==="t")&&M.clock<p.br.give.until){cmLog("combo",{kind:"give",res:"ok",p:p.id,mate:p.br.give.mate,tm:p.t,x:Math.round(p.x),y:Math.round(p.y)});p.br.give=null;p.br.run=null}
  if(M.ps.some(r=>r.t===p.t&&r.br&&(r.br.give&&r.br.give.mate===p.id&&M.clock<r.br.give.until||r.br.third&&r.br.third.mate===p.id&&M.clock<r.br.third.until)))p.br.dc=M.clock+.04;
  if(M.screen&&M.screen.s===p.id&&M.screen.ph==="after"){cmLog("combo",{kind:"screen",res:"ok",style:M.screen.style,p:p.id,mate:M.screen.car,tm:p.t,x:Math.round(p.x),y:Math.round(p.y)});M.screen=null}}
function cmReferee(){const M=CM,B=M.ball;if(B.held)return;
  if(B.y<CFD.Y0-CFD.BR||B.y>CFD.Y1+CFD.BR){const t=B.lastT===0?1:0;cmRestart("ki",t,clamp(B.x,CFD.X0+30,CFD.X1-30),B.y<CFD.GC?CFD.Y0:CFD.Y1,null);return}
  for(const [gx,sg,att] of [[CFD.X0,-1,1],[CFD.X1,1,0]]){if(sg<0?B.x<gx-CFD.BR:B.x>gx+CFD.BR){
    if(B.y>CFD.GY0&&B.y<CFD.GY1&&B.z<80){cmGoal(att);return}
    const def=att?0:1;if(B.lastT===att)cmRestart("gk",def,gx-sg*80,CFD.GC,null);else cmRestart("ck",att,gx-sg*8,B.y<CFD.GC?CFD.Y0+8:CFD.Y1-8,null);return}}}
function cmGoal(t){const M=CM,B=M.ball;if(M.open)cmResolve(M.open.tm===t?"goal":"own",null);cmLog("goal",{tm:t,p:B.last?B.last.id:null,x:Math.round(B.x),y:Math.round(B.y)});M.score[t]++;M.phase="goal";M.goalT=M.clock;M.goalTeam=t;B.own=null;
  const sc=B.last&&B.last.t===t?B.last:null;M.goalBy=sc;M.ev.push({t:M.clock,team:t,by:sc?sc.name:"자책골"});
  if(sc===M.me)M.stats.goal++;if(sc&&M.lastPass&&M.lastPass.by===M.me&&M.me!==sc&&M.me.t===t&&M.clock-M.lastPass.t<5)M.stats.ast++;
  if(typeof sfx==="function")sfx("whistle");if(typeof confetti==="function")confetti(B.x,B.y-40);shakeUntil=performance.now()+300}
function cmEnd(){const M=CM;M.phase="end";if(typeof sfx==="function")sfx("whistle");M.rating=cmRating();if(typeof cmMatchStats==="function"){try{M.pstats=cmMatchStats(M);const mine=M.me&&M.pstats.find(x=>x.id===M.me.id);if(mine)M.rating=mine.r}catch(e){console.error(e)}}if(typeof careerOnEnd==="function")careerOnEnd(M)}
const C_RLAB={goal:"⚽ 골",ast:"🅰 도움",key:"🔑 키패스",shot:"슈팅",passOk:"패스 성공",lost:"공 뺏김",tkl:"태클·뺏기",int:"가로채기",drb:"돌파 성공",foul:"파울",yc:"🟨 경고",rc:"🟥 퇴장"};
// the live rating is the same one the result screen shows (career_stats), worked out from the log so far
function cmLiveRating(){const M=CM;if(M.me&&typeof cmMatchStats==="function"){try{const m=cmMatchStats(M).find(x=>x.id===M.me.id);if(m)return m.r}catch(e){}}return cmRating()}
function cmRateTick(){const M=CM,s=M.stats;if(!M.rs0){M.rs0=Object.assign({},s);M.rNow=cmLiveRating();M.rfeed=[];return}
  const keys=Object.keys(C_RLAB).filter(k=>s[k]!==M.rs0[k]);
  if(keys.length){const r=cmLiveRating(),d=r-M.rNow;M.rNow=r;M.rs0=Object.assign({},s);if(Math.abs(d)>=.05)M.rfeed.push({t:M.clock,d,l:keys.map(k=>C_RLAB[k]).join(" · ")});if(M.rfeed.length>4)M.rfeed.shift()}
  else if(M.clock-(M.rT||0)>1){M.rT=M.clock;M.rNow=cmLiveRating()}}
function cmRating(){const s=CM.stats,acc=s.pass?s.passOk/s.pass:.75,zone=s.zoneN?s.inZone/s.zoneN:.6;
  const r=5.9+s.goal*.9+s.ast*.6+s.key*.25+s.tkl*.12+s.int*.1+s.drb*.1+(acc-.7)*2-s.lost*.12-s.foul*.2-(s.yc||0)*.4-(s.rc||0)*1.8+(zone-.55)*1.2+(s.shot?.1:0);return Math.round(clamp(r,3,10)*10)/10}

// ---------- keepers (from 탑다운 축구, per team) ----------
// was this shot going in? (for honest on-target stats when the keeper gets a hand to it)
function cmOnFrame(k){const B=CM.ball,gx=cOX(k.t);if(Math.abs(B.vx)<1)return false;const tt=(gx-B.x)/B.vx;if(tt<0)return true;const y=B.y+B.vy*tt;return y>CFD.GY0-2&&y<CFD.GY1+2&&B.z<80}
function cmKeeperOut(k,forced){const M=CM,t=k.t,sg=cSg(t),T=M.teams[t].tac;let best=null;
  // quick release: only worth it while they are still caught upfield; find the free man with the fewest of them goal-side and launch the break
  const fast=(T.gkd|0)===1&&M.clock-(k.hold0||M.clock)<1.6&&!cWaste(t)&&M.ps.filter(o=>o.t!==t&&!o.gk&&!o.red&&cU(t,o.x)<.5).length>=3;
  if(fast){let fb=null;for(const q of cmField(t)){const u=cU(t,q.x);if(u<.22||cmIsOff(q))continue;const op=cmOpen(t,q);if(op<110)continue;const tg=cIn(q.x+sg*70,q.y),l=cDist(k,tg),kd=l<650?"g":"l";if(kd==="g"&&cmLane(t,k,tg)<50)continue;if(kd==="l"&&cmLongEdge(t,q,tg)<0)continue;
      const bh=M.ps.filter(o=>o.t!==t&&!o.gk&&!o.red&&cU(t,o.x)>u-.02).length,sc=1+(3-bh)*.35+u*.5+Math.min(op,300)/600;if(bh<=2&&(!fb||sc>fb.sc))fb={x:tg.x,y:tg.y,k:kd,q,sc}}
    if(fb){if(M.rec)cmLog("gkfast",{tm:t,p:fb.q.id});cmPassTo(k,fb.x,fb.y,fb.k,fb.q);return true}}const o=cmBestPass(k,true);if(o&&o.sc>[.25,.6,.95][T.pas|0])best=o;
  for(const q of cmField(t)){const u=cU(t,q.x);if(u<.4||cmIsOff(q))continue;const op=cmOpen(t,q);if(op<230)continue;const edge=cmLongEdge(t,q,cIn(q.x,q.y));if(edge<-.1)continue;const sc=.3+Math.min(op,320)/320*.5+u*.3+edge*.3;if(!best||sc>best.sc){const tg=cIn(q.x,q.y);best={x:tg.x,y:tg.y,k:"l",sc,q}}}
  if(!best&&forced){const q=cmField(t).slice().sort((a,c)=>(cmOpen(t,c)+cU(t,c.x)*300)-(cmOpen(t,a)+cU(t,a.x)*300))[0];best={x:q.x,y:q.y,k:"l",q}}
  if(!best)return false;cmPassTo(k,best.x,best.y,best.k,best.q,best.v0);return true}
// the keeper may only handle it in his own box, and never from a team-mate's pass: anywhere else he is a field player — he takes it on his feet,
// has to look up and play it (a moment in which he can be pressed and tackled like anyone)
function cmGkHands(k){const B=CM.ball;return Math.abs(B.x-cOX(k.t))<CFD.BOXD&&Math.abs(B.y-CFD.GC)<CFD.BOXH}
function cmGkFeet(k){const M=CM,B=M.ball;B.held=null;B.own=k;B.z=0;B.vz=0;k.kst=0;cmTouch(k);k.br.dc=M.clock+.3+(1-cS(k.st.com))*.35}
function cmKeeper(k,dt){if(k._lx!=null){const dd=Math.hypot(k.x-k._lx,k.y-k._ly);if(dd<60){k.dist=(k.dist||0)+dd;const sp=dd/dt;if(sp>(k.vmax||0))k.vmax=sp}}k._lx=k.x;k._ly=k.y;const M=CM,B=M.ball,t=k.t,TK=M.teams[k.t].tac,gx=cOX(t),out=cSg(t),home=gx+out*30,react=.38-cS(k.st.com)*.22,dspd=240+cS(k.st.pac)*150,err=34-cS(k.st.ctl)*28;
  if(M.phase==="restart"&&M.rs.taker!==k){k.kst=0;const tx=home,ty=CFD.GC+(B.y-CFD.GC)*.4;k.x+=(tx-k.x)*Math.min(1,dt*6);k.y+=(ty-k.y)*Math.min(1,dt*6);return}
  if(M.phase==="restart")return;
  if(k.kst===3){const ws=cWaste(t);if(!k.hold0){k.hold0=M.clock;if(ws)k.kuntil=Math.max(k.kuntil,M.clock+4.2);else if((TK.gkd|0)===1)k.kuntil=Math.min(k.kuntil,M.clock+.3)}if(M.clock>k.kuntil){k.kuntil=M.clock+.25;B.own=k;B.held=null;const ok=cmKeeperOut(k,M.clock-k.hold0>(ws?5.2:3));if(ok){k.kst=0;k.hold0=0;k.kuntil=M.clock+.6}else{B.own=null;B.held=k}}return}
  if(k.kst===1){k.x+=k.vx*dt;if(k.dty!=null){const dy=k.dty-k.y,m=Math.min(Math.abs(dy),Math.abs(k.vy)*dt);k.y+=Math.sign(dy)*m}else k.y+=k.vy*dt;k.y=clamp(k.y,CFD.GY0-30,CFD.GY1+30);if(M.clock>k.kuntil){k.kst=2;k.kuntil=M.clock+.55;k.vx=k.vy=0}return}
  if(k.kst===2){const sp2=Math.hypot(B.vx,B.vy);if(M.clock>k.kuntil||(!B.own&&B.vx*cSg(t)<-40&&sp2<800&&M.clock>k.kuntil-.4))k.kst=0;else return}
  if(B.own===k){if(M.clock<(k.br.dc||0))return;cmKeeperOut(k,true);return}
  // penalty: he picks a side as it's struck; guessing right gives him a chance (his reflexes vs the placement), guessing wrong none
  if(M.pkg&&M.pkg.k===k&&!M.pkg.done&&!B.own&&Math.abs(B.vx)>50){M.pkg.done=true;const out=cSg(t),yl=B.y+B.vy*((gx-B.x)/B.vx),sd=M.pkg.side,bs=Math.sign(yl-CFD.GC),sh=M.pkg.by||{st:{sho:60,com:60}};
    const right=sd===0?Math.abs(yl-CFD.GC)<50:sd===bs,saveP=clamp(.6+(k.st.com+k.st.pac)/200*.25-(sh.st.sho+sh.st.com)/200*.38,.25,.75),reach=right&&M_r()<saveP;
    k.ksv=1;k.krt=M.clock+9;if(sd){const ty=reach?yl:right?yl-sd*85:CFD.GC+sd*Math.max(40,Math.abs(yl-CFD.GC)*.7);k.kst=1;k.kdv=sd;k.dty=ty;k.vy=sd*Math.max(260,Math.abs(ty-k.y)/.32);k.vx=out*40;k.kuntil=M.clock+.5}return}
  if(M.pkg&&M.clock-M.pkg.t>2)M.pkg=null;
  const toward=B.vx*out<-150&&!B.own,tl=toward?(B.x-gx)/(-B.vx):9;let yl=B.y+B.vy*tl;for(let i=0;i<3;i++){if(yl<CFD.Y0)yl=2*CFD.Y0-yl;if(yl>CFD.Y1)yl=2*CFD.Y1-yl}if(B.curl&&!B.own){const P=cmBallPath();for(let i=1;i<P.length;i++){if((P[i-1].x-gx)*(P[i].x-gx)<=0){yl=P[i].y;break}}}
  const spd=Math.hypot(B.vx,B.vy),mine=B.last&&B.last.t===t&&!B.rk,rolls=!B.rk&&B.z<8&&spd/CFK<Math.abs(B.x-gx)/Math.max(.2,Math.abs(B.vx)/(spd||1))-10,
    shot=toward&&tl<1.6&&yl>CFD.GY0-12&&yl<CFD.GY1+12&&spd>200&&!mine&&!rolls;// our own pass back, or a ball that dies before the line, is not a shot to dive at
  if(shot&&!k.ksv){k.ksv=1;k.krt=M.clock+(react+clamp((spd-1150)/7000,0,.07))*(.85+M_r()*.35);k.kerr=(M_r()-.5)*2*err}if(!toward||spd<200)k.ksv=0;
  const bd=Math.hypot(B.x-gx,B.y-CFD.GC),thr=B.own&&B.own.t!==t;let o=30+(bd<560?clamp((560-bd)*.18,0,70):0)+(TK.gkplay===1&&bd>700?40+(TK.line??1)*25:0);if(thr&&bd<230&&Math.abs(B.y-CFD.GC)<CFD.GH)o=Math.max(30,Math.abs(B.x-gx)*.45);
  /* the angle: from wide and close he takes the near post on his line (nothing goes in at the near post), the far post is what the shooter has to find past him */
  {const ax0=Math.abs(B.x-gx),oy0=Math.abs(B.y-CFD.GC),tight=oy0>CFD.GH/2?clamp(1-ax0/(oy0-CFD.GH/2+260),0,1):0;if(tight>0)o=Math.min(o,30+ax0*(.45-.3*tight))}
  let tx=gx+out*o,ty;{const ax=Math.max(Math.abs(B.x-gx),o+20),oy=B.y-CFD.GC,sd=Math.sign(oy)||1,dn=Math.hypot(ax,Math.abs(oy)-CFD.GH/2),df=Math.hypot(ax,Math.abs(oy)+CFD.GH/2),py=sd*(CFD.GH/2-CFD.GH*dn/(dn+df)),near=sd*clamp(Math.abs(oy)*.05,0,16)*(ax<900?1:0),lim=CFD.GH*(.4+.08*clamp((Math.abs(oy)-CFD.GH/2)/200,0,1)*clamp(1-ax/500,0,1));ty=CFD.GC+clamp(py+near+(oy-py)*o/ax,-lim,lim)}if(bd>900)ty=CFD.GC+(B.y-CFD.GC)*.12;
  if(shot){if(M.clock<k.krt){tx=k.x;ty=k.y}else{const tk=Math.max(0,(B.x-k.x)/(-B.vx||1));ty=(B.curl?yl:Math.abs(B.x-k.x)>8?B.y+B.vy*tk:yl)+k.kerr;tx=home;const need=Math.abs(ty-k.y);if(need>30&&spd>450&&tl<.65&&(B.rk||spd>700||need>90)){k.kst=1;k.kdv=Math.sign(ty-k.y);const T=Math.min(.5,need/dspd+.16);{const tz=Math.max(0,Math.min(tk,1));k.dz=clamp(B.z+B.vz*tz-750*tz*tz,0,140);k.dt0=M.clock;k.dT=T}k.dty=ty;k.vy=k.kdv*dspd;k.vx=out*60;k.kuntil=M.clock+T;return}}}
  ty=clamp(ty,CFD.GY0+8,CFD.GY1-8);
  let rushV=0;if(!shot&&TK.gkplay===2&&B.own&&B.own.t===t&&B.own!==k&&cU(t,B.x)<.62){tx=cX(t,clamp(cU(t,B.x)-.13,.05,.25));ty=CFD.GC+(B.y-CFD.GC)*.3;rushV=270}
  if(thr&&!shot&&cm1v1(B.own)){const car=B.own,cd=Math.hypot(car.x-gx,car.y-CFD.GC)||1,brave=40+k.st.com*1.3+(k.st.pac-50)*.8,rush=clamp(cd*.45,30,brave);tx=gx+(car.x-gx)*rush/cd;ty=CFD.GC+(car.y-CFD.GC)*rush/cd;if(cDist(k,car)<120+k.st.com*.55){tx=B.x;ty=B.y}rushV=230+k.st.pac*1.3;k.rushing=1;
    if(cDist(k,car)<78&&M.clock>(k.smCd||0)){k.smCd=M.clock+1.6;const loose=cDist(B,car)>24,ch=.18+(k.st.com+k.st.pac)/700-(car.st.dri-50)/260+(loose?.25:0);cmLog("tackle",{p:k.id,tm:t,vs:car.id,x:Math.round(car.x),y:Math.round(car.y),d:Math.round(cDist(k,car)),ang:"gk",res:"pending"});
      if(M.clock>=(car.imm||0)&&M_r()<ch){if(M.rec)M.log[M.log.length-1].res="won";if(!cmGkHands(k)){cmGkFeet(k);popup(k.x,k.y-90,"키퍼 태클!","#7be07a");return}B.vx=B.vy=B.vz=0;B.z=0;B.own=null;B.held=k;B.last=k;B.lastT=k.t;k.kst=3;k.kuntil=M.clock+.9;for(const p of M.ps)p.offs=false;popup(k.x,k.y-90,"키퍼 선방!","#7be07a");return}
      if(M.rec)M.log[M.log.length-1].res="lost";if(M_r()<.15-k.st.com/1500){cmFoul(k,car,"키퍼 충돌");return}k.kst=2;k.kuntil=M.clock+.6;return}}else k.rushing=0;
  // a pass meant for the keeper: go and meet it instead of watching it roll out
  if(!B.own&&!B.held&&B.to===k&&B.lastT===t){const P=cmBallPath();let tg=P[P.length-1];for(const b of P){if(b.z<40&&cDist(k,b)<=320*b.t+24){tg=b;break}}tx=tg.x;ty=tg.y;rushV=340;if(cDist(k,B)<30&&B.z<40&&spd<800){cmGkFeet(k);return}}
  // sweeper: a ball played into the box that the keeper reaches first is his
  if(!shot&&!B.own&&!B.held&&B.z<60&&spd>80&&B.last&&B.last.t!==t){const P={x:B.x+B.vx*.3,y:B.y+B.vy*.3};if(Math.abs(P.x-gx)<CFD.BOXD+20&&Math.abs(P.y-CFD.GC)<CFD.BOXH){const ke=cDist(k,P)/(300+k.st.pac*.8);let ae=9;for(const q of M.ps)if(q.t!==t&&!q.gk&&!q.red)ae=Math.min(ae,cDist(q,P)/cmSpeed(q));if(ke<ae-.08+k.st.com/1000+(TK.gkplay===1?.1:0)){tx=P.x;ty=P.y;rushV=300+k.st.pac*.8;if(cDist(k,B)<32&&spd<620&&!cmGkHands(k)){cmGkFeet(k);return}if(cDist(k,B)<32&&spd<620){B.vx=B.vy=0;k.kst=3;k.kuntil=M.clock+.8;if(M.open)cmResolve(M.open.tm===k.t?"ok":"int",k);B.held=k;B.last=k;B.lastT=k.t;for(const p of M.ps)p.offs=false;return}}}
    // sweeper-keeper: a ball over the top just outside the box that he reaches first gets hoofed clear
    else if(Math.abs(P.x-gx)<CFD.BOXD+300&&Math.abs(P.y-CFD.GC)<CFD.HH*.8){const ke=cDist(k,P)/(320+k.st.pac*.9);let ae=9;for(const q of M.ps)if(q.t!==t&&!q.gk&&!q.red)ae=Math.min(ae,cDist(q,P)/(cmSpeed(q)*1.3)+cLag(q,P,cmSpeed(q)*1.3));if(ke<ae-.15+k.st.com/1200+(TK.gkplay===1?.12:0)){tx=P.x;ty=P.y;rushV=320+k.st.pac*.9;k.sweeping=M.clock;
      if(cDist(k,B)<34&&B.z<40){const sd=Math.sign(B.y-CFD.GC)||1;cmLog("clear",{p:k.id,tm:t,x:Math.round(B.x),y:Math.round(B.y),how:"sweep"});if(M.open)cmResolve("int",k);cmRelease(k,out*(620+M_r()*260),sd*(260+M_r()*260),380,"x");k.clCd=M.clock+.6;if(typeof popup==="function")popup(k.x,k.y-90,"스위퍼!","#7be07a");return}}}}
  // reading a ball over the top: from its flight he picks the first spot he can get to; if he gets there before any attacker can, it's his — claimed in the box, cleared just outside
  if(!shot&&!B.own&&!B.held&&B.last&&B.last.t!==t&&(B.z>20||B.vz>0)&&spd>80&&M.kick&&M.kick.kind!=="s"){let R=k.rd;if(!R||R.kid!==B.kickId||M.clock>R.ck){const og=R&&R.kid===B.kickId?R.go:null;R=k.rd={kid:B.kickId,ck:M.clock+.15,go:og};if(M.clock-M.kick.t>=react*.7){const P=cmBallPath(),ks=300+k.st.pac*.8;let aMin=9;
      for(const b of P){if(b.z>60)continue;for(const q of M.ps)if(q.t!==t&&!q.gk&&!q.red){const s=cmSpeed(q)*1.25;aMin=Math.min(aMin,Math.max(b.t,Math.max(0,cDist(q,b)-24)/s+cLag(q,b,s)))}}
      R.go=null;for(const b of P){if(b.t<.05)continue;const inB=Math.abs(b.x-gx)<CFD.BOXD-12&&Math.abs(b.y-CFD.GC)<CFD.BOXH-12;if(!(Math.abs(b.x-gx)<CFD.BOXD+300&&Math.abs(b.y-CFD.GC)<CFD.HH*.8))continue;if(b.z>(inB?95:40))continue;if(Math.max(0,cDist(k,b)-20)/ks>b.t+.05)continue;
        if(b.t+(inB?0:.12)<aMin-.08+k.st.com/1200+(TK.gkplay===1?.1:0))R.go={x:b.x,y:b.y,box:inB};break}}}
    if(R.go){tx=R.go.x;ty=R.go.y;rushV=320+k.st.pac*.9;k.sweeping=M.clock;const inB=Math.abs(B.x-gx)<CFD.BOXD&&Math.abs(B.y-CFD.GC)<CFD.BOXH;
      if(cDist(k,B)<36&&B.z<(inB?95:40)){const crowd=M.ps.some(q=>q.t!==t&&!q.gk&&cDist(q,B)<50);
        if(inB&&(!crowd||M_r()<.55+cS(k.st.com)*.35)){cmLog("clear",{p:k.id,tm:t,x:Math.round(B.x),y:Math.round(B.y),how:"claim"});B.vx=B.vy=B.vz=0;B.z=0;k.kst=3;k.kuntil=M.clock+.8;if(M.open)cmResolve("int",k);B.own=null;B.held=k;B.last=k;B.lastT=k.t;for(const p of M.ps)p.offs=false;k.rd=null;if(typeof popup==="function")popup(k.x,k.y-90,B.z>40?"공중볼 처리!":"키퍼 처리!","#7be07a");return}
        const sd=Math.sign(B.y-CFD.GC)||1;cmLog("clear",{p:k.id,tm:t,x:Math.round(B.x),y:Math.round(B.y),how:inB?"punch":"sweep"});if(M.open)cmResolve("int",k);cmRelease(k,out*(560+M_r()*260),sd*(240+M_r()*260),inB?300:380,"x");k.clCd=M.clock+.6;k.rd=null;if(typeof popup==="function")popup(k.x,k.y-90,inB?"펀칭!":"스위퍼!","#7be07a");return}}}
  if(!shot&&!B.own&&spd<320&&Math.abs(B.x-gx)<230&&Math.abs(B.y-CFD.GC)<CFD.BOXH&&B.z<40){tx=B.x;ty=B.y;if(cDist(k,B)<30&&(B.lastT===t||!cmGkHands(k))){cmGkFeet(k);return}if(cDist(k,B)<30){B.vx=B.vy=0;k.kst=3;k.kuntil=M.clock+.8;if(M.open)cmResolve(M.open.tm===k.t?"ok":"int",k);B.held=k;B.last=k;B.lastT=k.t;for(const p of M.ps)p.offs=false}}
  const dx=tx-k.x,dy=ty-k.y,l=Math.hypot(dx,dy),v=shot?360:rushV||(TK.gkplay===2&&!(B.own&&B.own.t===t)&&Math.abs(k.x-gx)>90?340:250);if(l>2){const m=Math.min(l,v*dt);k.x+=dx/l*m;k.y+=dy/l*m;k.mv=v}else k.mv=0}

// ---------- team AI ----------
// where my slot wants me: base anchor stretched toward the ball, pushed up in attack, dropped in defence
// rest defence: the N deepest slots of a side stay home while it attacks (cached per frame)
function cmRest(t){const M=CM,T=M.teams[t].tac;if(M.restK&&M.restK[t]===M.clock)return M.restS[t];M.restK=M.restK||[];M.restS=M.restS||[];
  const n=(T.rest??1)+1,S=new Set(cmField(t).filter(q=>!q.red).sort((a,c)=>{const g=q=>q.pi&&q.pi.ov?1:0;/* overlappers are not the ones who stay back; nor is anyone whose attacking slot is up the pitch */return (g(a)-g(c))||(a.au-c.au)||(Math.abs(a.bv)-Math.abs(c.bv))||(a.id-c.id)}).slice(0,n));M.restK[t]=M.clock;M.restS[t]=S;return S}
function cmAnchor(p,phase){const M=CM,B=M.ball,BS=cmBallSpot(),t=p.t,koS=M.koKick!=null?M.clock-M.koKick:9,T=M.teams[t].tac,Rl=cRole(p),bu=cU(t,BS.x),bv=(BS.y-CFD.GC)/CFD.HH,own=B.own?B.own.t:-1;
  const atk=phase?phase==="atk":own===t,rot=atk&&cRotOn(p)?p.rot:null;let bu0=(rot?rot.bu:atk?p.au:p.bu)+Rl.depth,bv0=(rot?rot.bv:atk?p.av:p.bv)*Rl.width;
  if(atk&&Rl.invert)bv0*=.45;{const fr=cPI(p,"fr",1),dr=fr===0?Rl.drift*.3:fr===2?Math.min(.7,Rl.drift+.25):Rl.drift;bv0=bv0*(1-dr)+bv*dr}
  const fade=clamp((bu-.3)/.4,0,1),line=T.line??1,press=T.press??1,cmp=1,wid=T.width??1;
  // the block: line height and pressing height move the whole team; compactness squeezes it across
  let u=atk?bu0*.72+bu*.28+.06:bu0*.62+bu*.38-.1+((line-1)*.1+[-.1,0,.12][press])*fade,
    v=atk?bv0*1.12*[.68,1,1.3][wid]+bv*.15:bv0*.95*[.6,.8,1][cmp]+bv*[.34,.22,.1][cmp];
  // a low block: once they come into our half the whole unit sinks and squeezes in front of the box (the space between the lines and
  // in behind is what it takes away; the price is the ball and shots from distance)
  if(!atk&&press===0&&!p.gk){const deep=clamp((.5-bu)/.25,0,1);v=v*(1-.32*deep);u=Math.min(u,.3-.07*deep+(p.pos==="fw"?.25:0))}
  {const wd=((p.pi&&p.pi.wd)|0),ov=((p.pi&&p.pi.ov)|0);if(atk&&wd)v=v*[1,.6,1.3][wd]+(wd===2?Math.sign(v||p.bv||1)*.1:0);if(atk&&ov&&!cmRest(t).has(p)){u+=.07;v=ov===1?v*1.15+Math.sign(v||p.bv||1)*.08:v*.55}}
  if(atk){const RS=cmRest(t);if(RS.has(p)){const k=[...RS].indexOf(p),rest=T.rest??1;u=Math.min(u,[.44,.42,.38][rest]+k*.035);v=v*.5+bv*.1}
    else if(p.pos==="df"){u=Math.min(u,.66);v=((p.pi&&p.pi.ov)===2)?Math.sign(v||p.bv||1)*Math.min(Math.abs(v),.38):Math.sign(v||p.bv||1)*Math.max(Math.abs(v),.72)}// overlap outside the winger, or underlap inside him// the spare defender overlaps
    if(p.ab==="DM"&&!RS.has(p))u=Math.min(u,.62)}
  else{if(p.ab==="DM"){v=v*.55+bv*.15;u=Math.min(u,bu-.05)}
    if(p.pos==="df"){// back line: low sits in, mid holds the offside line (1/3), high squeezes up — and leaves grass behind it
      // offside only exists in the final third, so a line above 1/3 just hands them onside grass: high = sit right on the offside line and squeeze
      let L=[Math.min(.1+.25*bu,.29),.1+.38*bu,.1+.5*bu][line];if(line===1&&bu>.42)L=Math.min(Math.max(L,1/3+.002),.345);if(line===2){if(bu>.38)L=Math.max(L,1/3+.01);L=Math.min(L,.375)}u=Math.min(L+(p.bu-.2)*.4,bu-.06);if(M.clock<(p.br.trapT||0))u=Math.max(u,p.br.trapU)}}
  if(atk&&Rl.drop&&bu<.45)u-=.09*Rl.drop*(T.pas===0?1.4:1);if(atk&&T.chan===2)v*=Math.abs(p.bv)>.4?1.15:1.05;if(atk&&T.chan===0)v*=Math.abs(p.bv)>.6?1:p.pos==="df"?.95:.86;if(atk&&T.pas===2&&p.pos!=="df")u+=.04;if(!atk&&press===0&&bu<.6){v=v*.85+bv*.06;u-=.02}
  // overload: crowd the ball side, park one man wide on the far side for the switch
  if(atk&&T.overload&&Math.abs(bv)>.2&&!cmRest(t).has(p)){const sd=Math.sign(bv),far=cmField(t).filter(q=>!q.red&&!cmRest(t).has(q)).sort((a,c)=>a.bv*sd-c.bv*sd)[0];if(far===p)v=-sd*.86;else if(p!==cmPivot(t))v=v*.75+sd*.22}
  // pivot: the striker pins the centre-backs, back to goal, a target to play into
  if(atk&&T.pivot&&p===cmPivot(t)){u=Math.min(u,.74);v=v*.35+bv*.1}
  if(!atk&&p.pos==="df"&&B.own&&B.own.t!==t&&!M.ps.some(q=>q.t===t&&!q.gk&&cDist(q,B.own)<130)){const lu=cU(t,B.own.x);if(lu>.3){const fl=line===0?.27:1/3+.012,w=clamp((lu-.3)/.22,0,1);u=Math.min(u,u*(1-w)+Math.max(fl,Math.min(u,lu-.3))*w)}}
  u=clamp(u,.05,atk?Math.max(Rl.maxU,p.pos==="df"&&!cmRest(t).has(p)?.66:0):.93);if(!atk&&bu<.55){const striker=p.pos==="fw";u=Math.min(u,striker?Math.max(bu+(press===0?.4:.3),press===0?.5:.42):bu-(p.pos==="df"?.06:.01))}if(koS<5)u=Math.min(u,.42+koS*.035);
  if(atk&&p!==B.own&&cmFrontFill(t).has(p))u=Math.max(u,.76);// nobody up top: the nearest man steps into the empty front line
  // free role: in possession he ignores his slot and goes looking for the best pocket in their half; out of it he doesn't come all the way back
  if(cPI(p,"fr",1)===2&&!(rot)){if(atk&&p!==B.own){const fs=cmFreeSpot(p);const fm=p.au>=.65;u=fm?Math.max(fs.u,p.au-.04):fs.u;v=fm?fs.v*.5+p.av*.5:fs.v}/* a front man with the role still lives up front: he roams across it rather than dropping out of it */else if(!atk)u=Math.max(u,.45)}// nobody up top: the nearest man steps into the empty front line
  if(atk&&p!==B.own){const defs=M.ps.filter(q=>q.t!==t).map(q=>cU(t,q.x)).sort((a,c)=>c-a),cap=Math.max(defs[1]||0,2/3)-.012;u=Math.min(u,cap)}
  if(!atk&&!(p.pi&&p.pi.tb)&&(T.trans|0)===2&&p===cmPivot(t))u=Math.max(u,.5);
  if(!atk&&p.pi&&p.pi.tb){const tb=p.pi.tb-1;if(tb===0&&p.pos!=="df")u=Math.max(u,.5);else if(tb===2)u=Math.max(.05,u-.05)}// stays up as an outlet / gets back in numbers
  return{x:cX(t,u),y:clamp(CFD.GC+v*CFD.HH*.92,CFD.Y0+40,CFD.Y1-40)}}
function cmPivot(t){return cmField(t).filter(q=>!q.red&&(q.pos==="fw"||q.pos==="am")).sort((a,c)=>(c.pos==="fw")-(a.pos==="fw")||c.bu-a.bu||Math.abs(a.bv)-Math.abs(c.bv))[0]||null}
// crosses: where to aim in the box, who gets there first
// empty front line: real players fill it without being told; how many we want up there depends on the team's freedom
// (규율 = hold your own slot even if nobody is ahead, 보통 = one, 자유 = two). "위치 지키기" players never leave their slot for it
function cmFrontFill(t){const M=CM,c=M.ffC||(M.ffC=[{},{}]),k=M.clock;if(c[t].k===k)return c[t].s;const T=M.teams[t].tac,need=[0,1,2][T.crea??1],s=new Set();
  if(need&&M.possTeam===t&&cU(t,M.ball.x)>.3){const RS=cmRest(t),F=cmField(t).filter(q=>!q.red);const eu=q=>cRotOn(q)?q.rot.bu:q.au;let miss=need-F.filter(q=>eu(q)>=.65).length;
    if(miss>0)for(const q of F.filter(q=>eu(q)<.65&&q.pos!=="df"&&!RS.has(q)&&q!==M.ball.own&&!q.human&&cPI(q,"fr",1)!==0&&!(cRotOn(q))).sort((a,b)=>eu(b)-eu(a))){if(miss<=0)break;s.add(q);miss--}}
  c[t]={k,s};return s}
function cmFreeSpot(p){const M=CM,t=p.t;if(p.frS&&M.clock<p.frS.k)return p.frS;const O=M.ps.filter(q=>q.t!==t&&!q.gk&&!q.red),ou=O.map(q=>cU(t,q.x)).sort((a,c)=>c-a),line=Math.max(ou[0]||.7,.6),bvB=(cmBallSpot().y-CFD.GC)/CFD.HH;
  const mid=O.length>2?ou[2]:line-.15;let best=null;
  for(let u=.5;u<=line-.03;u+=.05)for(let v=-.8;v<=.81;v+=.2){const x=cX(t,u),y=CFD.GC+v*CFD.HH;let dm=1e9;for(const q of O)dm=Math.min(dm,Math.hypot(q.x-x,q.y-y));
    const sc=Math.min(dm,260)/260+(u>mid&&u<line-.04?.3:0)+(Math.abs(v)>.25&&Math.abs(v)<.6?.15:0)-Math.abs(v-bvB)*.25-Math.hypot(p.x-x,p.y-y)/1600+u*.3;if(!best||sc>best.sc)best={u,v,sc}}
  p.frS={u:best?best.u:.6,v:best?best.v:0,k:M.clock+.4};return p.frS}
function cmBoxSpots(t,y){const sd=Math.sign(y-CFD.GC)||1,gx=cGX(t),sg=cSg(t),defs=CM.ps.filter(q=>q.t!==t).map(q=>cU(t,q.x)).sort((a,c)=>c-a),capX=cX(t,Math.max(defs[1]||0,2/3)-.006);
  const cap=x=>sg>0?Math.min(x,capX):Math.max(x,capX);
  return[{x:cap(gx-sg*110),y:CFD.GC+sd*60,n:"near"},{x:cap(gx-sg*150),y:CFD.GC-sd*85,n:"far"},{x:cap(gx-sg*240),y:CFD.GC+sd*10,n:"spot"}]}
const cInCrossZone=(t,x,y)=>{const T=CM.teams[t].tac;return cU(t,x)>(T.crp===1?.84:T.cross===2?.62:.7)&&Math.abs(y-CFD.GC)>CFD.BOXH*(T.cross===2?.6:.7)};
// a cross is aimed at a spot, not a man: near post, far post, the penalty spot, or across the six-yard box. it's on if one of ours
// can get there as the ball does and theirs (who have to see it first) can't get there before him
function cmCrossPlan(p){const M=CM,t=p.t,sg=cSg(t),gx=cGX(t),B=M.ball;let best=null;const sd=Math.sign(B.y-CFD.GC)||1;
  const spots=cmBoxSpots(t,B.y).concat([{x:gx-sg*80,y:CFD.GC-sd*70},{x:gx-sg*95,y:CFD.GC+sd*35}]);
  const mine=cmField(t).filter(q=>q!==p&&!q.red&&!cmIsOff(q)&&cU(t,q.x)>.55);
  const cand=spots.slice();for(const q of mine){const l0=cDist(B,q),T=.5+l0/2400,sp=Math.min(1,cmSpeed(q)*1.1/(Math.hypot(q.vx,q.vy)||1));cand.push(cIn(q.x+q.vx*sp*T*.85,q.y+q.vy*sp*T*.85))}
  for(const tg of cand){if(Math.abs(tg.x-gx)<50||Math.abs(tg.x-gx)>CFD.BOXD+60||Math.abs(tg.y-CFD.GC)>CFD.BOXH)continue;const T=.5+cDist(B,tg)/2400;
    let q=null,aq=9;for(const m of mine){const d=Math.max(0,cDist(m,tg)-40),vq=cmSpeed(m)*1.2,dl=cDist(m,tg)||1,va=Math.max(0,(m.vx*(tg.x-m.x)+m.vy*(tg.y-m.y))/dl);let lo=0,hi=3;for(let k=0;k<12;k++){const mid=(lo+hi)/2;if(cReach(m,vq,va,mid)>=d)hi=mid;else lo=mid}if(hi<aq){aq=hi;q=m}}
    if(!q||aq>T+[.25,.3,.45][CM.teams[t].tac.cross|0])continue;let de=9;for(const o of M.ps){if(o.t===t||o.red)continue;de=Math.min(de,cOppTime(o,tg,46)+(o.gk?.1:0))}
    const mg=de-Math.max(T,aq);if(mg<[-.1,-.2,-.4][CM.teams[t].tac.cross|0])continue;const sc=clamp(mg,-.6,.6)+(cRole(q).box>.6?.1:0)+q.st.hea/500+(cGoalAng(t,tg)-.5)*.4;
    if(!best||sc>best.sc)best={x:tg.x,y:tg.y,q,sc}}
  return best}
function cmCross(p,tx,ty,q){const B=CM.ball;B.to=q||null;const dx=tx-B.x,dy=ty-B.y,l=Math.hypot(dx,dy)||1,st=p.st.lpa,err=(.03+(1-cS(st))*.17)*(1+cPressure(p)*1.2)*(1+cFat(p)*.35)*(.7+l/1400)*(M_r()+M_r()-1),a=Math.atan2(dy,dx)+err;
  let ct=CM.teams[p.t].tac.crt??1;if(ct===1){const dh=Math.max(0,...CM.ps.filter(o=>o.t!==p.t&&!o.gk&&!o.red&&Math.hypot(o.x-tx,o.y-ty)<170).map(o=>o.st.hea));ct=q&&q.st.hea+5>=dh?2:0}const T=(.5+l/2400)*[.72,1,1.12][ct],kf=.223,vxy=l*kf/(1-Math.exp(-kf*T))*(1+(M_r()-.5)*.12*(1-st/100));cmRelease(p,Math.cos(a)*vxy,Math.sin(a)*vxy,750*T*1.18*[.38,1,1.08][ct],"c");popup(p.x,p.y-90,"크로스!","#fff")}
// a cross reaching someone: attackers finish first time (header/volley), defenders clear
function cmAerial(){const M=CM,B=M.ball,K=M.kick;if(!K)return;const lob=K.kind==="l";if((K.kind!=="c"&&!lob)||B.own||B.held||M.clock-K.t<.2||B.z>115)return;if(B.z<4&&M.clock-K.t>.9){M.kick={by:K.by,kind:lob?"l_done":"c_done",t:K.t};return}
  if(lob&&(B.z<26||!M.ps.some(o=>o.t!==K.by.t&&!o.gk&&!o.red&&cDist(o,B)<62)))return;// an uncontested long ball is just controlled
  {const P=cmBallPath();if(P&&B.vz<0&&B.z>30)for(const q of M.ps){if(q.gk||q.red||q.s!=="ok"||q===K.by||M.clock-(q.jmp??-9)<.7)continue;const rz=55+cS(q.st.hea)*42+cS(q.st.str)*8;
    // take off so the top of the jump meets the ball where it comes down into my reach
    for(const pt of P){if(pt.t>.5)break;if(pt.z<=rz&&pt.z>20&&Math.hypot(pt.x-q.x,pt.y-q.y)<70){if(pt.t<.3){q.jmp=M.clock-Math.max(0,.27-pt.t);q.jmpH=26+cS(q.st.hea)*30+cS(q.st.str)*6}break}}}}
  // an aerial duel: everyone near the drop contests it — position, heading, strength; defenders face the ball, attackers attack it blind-side
  let best=null,bs=-1e9,near=0;for(const p of M.ps){if(p.gk||p.red||p.s!=="ok"||p===K.by)continue;const d=cDist(p,B);if(d<46)near++;if(d>62)continue;const air=B.z>26;if(air&&B.z>55+cS(p.st.hea)*42+cS(p.st.str)*8)continue;
    const sc=-d/26+(air?cS(p.st.hea)*1.1+cS(p.st.str)*.5:cS(p.st.ctl)*.6)+(p.t!==K.by.t?.55:0)+(M_r()-.5)*.9;if(sc>bs){bs=sc;best=p}}
  if(!best||!near)return;const p=best;M.kick={by:K.by,kind:lob?"l_done":"c_done",t:K.t};if(B.z>26)cmLog("aerial",{p:p.id,tm:p.t,vs:M.ps.filter(q=>q.t!==p.t&&!q.gk&&!q.red&&cDist(q,B)<70).map(q=>q.id)});{const k=.45;p.x+=(B.x-p.x)*k;p.y+=(B.y-p.y)*k}if(B.z>26&&M.clock-(p.jmp??-9)>.3){p.jmp=M.clock-.2;p.jmpH=26+cS(p.st.hea)*30}if(B.z>26)for(const q of M.ps){if(q.gk||q.red||q.s!=="ok"||cDist(q,B)>70)continue;if(M.clock-(q.jmp??-9)>.6){q.jmp=M.clock-.15;q.jmpH=26+cS(q.st.hea)*30+cS(q.st.str)*6}}
  if(lob&&p.t===K.by.t&&!(Math.abs(p.x-cGX(p.t))<CFD.BOXD&&Math.abs(p.y-CFD.GC)<CFD.BOXH)&&!p.offs){const d=p.dir;cmRelease(p,d.x*170+(M_r()-.5)*120,d.y*170+(M_r()-.5)*120,0,"x");B.to=p;popup(p.x,p.y-90,"헤더 떨구기","#fff");return}
  if(p.t===K.by.t){if(p.offs){p.offs=false;cmLog("offside",{p:p.id,tm:p.t,x:Math.round(p.x),y:Math.round(p.y)});M.msg={text:"오프사이드!",t:M.clock};cmRestart("fk",1-p.t,clamp(p.x,CFD.X0+40,CFD.X1-40),clamp(p.y,CFD.Y0+20,CFD.Y1-20),null);return}
    const head=B.z>26,st=head?p.st.hea:p.st.sho,Kp=M.teams[1-p.t].gk,side=Kp.y>CFD.GC?-1:1,ay=CFD.GC+side*(CFD.GH/2-28);cmTouch(p);
    const d=cmNorm({x:cGX(p.t)-B.x,y:ay-B.y}),press=M.ps.some(o=>o.t!==p.t&&!o.gk&&cDist(o,p)<60)?1.4:1,err=(.05+(1-cS(st))*.3)*press*(M_r()+M_r()-1),a=Math.atan2(d.y,d.x)+err,v=(head?800:1080)*(.85+cS(st)*.25);
    cmRelease(p,Math.cos(a)*v,Math.sin(a)*v,head?-60:50,"s");if(M.open)M.open.how=head?"header":"volley";if(p===M.me){M.stats.shot++}M.lastShot={by:p,t:M.clock,team:p.t};
    if(K.by===M.me)M.stats.key++;popup(p.x,p.y-90,head?"헤더!":"발리!","#ffcf3d")}
  else{cmTouch(p);cmLog("clear",{p:p.id,tm:p.t,x:Math.round(p.x),y:Math.round(p.y),how:B.z>26?"header":"foot"});const out=cSg(p.t),sd=Math.sign(B.y-CFD.GC)||1;cmRelease(p,out*(420+M_r()*320),sd*(180+M_r()*320),360,"x");popup(p.x,p.y-90,"걷어내기!","#fff")}}
function cmIsOff(q){const t=q.t,u=cU(t,q.x);if(u<=2/3)return false;const defs=CM.ps.filter(o=>o.t!==t).map(o=>cU(t,o.x)).sort((a,c)=>c-a);return u>Math.max(defs[1]||0,cU(t,CM.ball.x))+.004}
function cmSafe(t,f,g,v0){let m=1e9;const vx=g.x-f.x,vy=g.y-f.y,L=Math.hypot(vx,vy)||1;for(const q of CM.ps){if(q.t===t)continue;const qd=cDist(q,f);if(qd<50&&((q.x-f.x)*vx+(q.y-f.y)*vy)/(L*qd||1)>-.5)return -1;const u=((q.x-f.x)*vx+(q.y-f.y)*vy)/(L*L);if(u<-.03||u>1.25)continue;
  const s=Math.min(u,1)*L,px=f.x+vx*Math.min(u,1),py=f.y+vy*Math.min(u,1),a=1-s*CFK/v0,tb=a<=.05?3:-Math.log(a)/CFK,d=Math.hypot(px-q.x,py-q.y),reach=cOppReach(q,{x:px,y:py},tb)+40;m=Math.min(m,d-reach)}return m}
// how free the receiver really is when the ball gets there: a defender running at the spot closes in while the ball travels,
// one stood between the ball and the receiver is worse than one tucked behind him (he takes it on the far foot and holds it)
function cmOpenAt(t,f,g,v0){const l=Math.hypot(g.x-f.x,g.y-f.y)||1,e=1-l*CFK/v0,T=e>.05?-Math.log(e)/CFK:1.6,ux=(g.x-f.x)/l,uy=(g.y-f.y)/l;let o=1e9;
  for(const q of CM.ps){if(q.t===t||q.red)continue;const dx=g.x-q.x,dy=g.y-q.y,d=Math.hypot(dx,dy)||1;if(d>520)continue;
    const cv=Math.max(0,(q.vx*dx+q.vy*dy)/d),close=Math.min(d*.8,cv*T*.7+cmSpeed(q)*Math.max(0,T-.35)*.3);
    const along=((q.x-g.x)*ux+(q.y-g.y)*uy);let side=along<-12?-18:along>18?22:0;o=Math.min(o,d-close+side)}return o}
function cmOpen(t,g){let o=1e9;for(const q of CM.ps)if(q.t!==t)o=Math.min(o,cDist(q,g));return o}
function cmLane(t,f,g){let lane=1e9;const vx=g.x-f.x,vy=g.y-f.y,L2=vx*vx+vy*vy||1;for(const q of CM.ps){if(q.t===t)continue;const u=((q.x-f.x)*vx+(q.y-f.y)*vy)/L2;if(u>.05&&u<.97)lane=Math.min(lane,Math.hypot(f.x+vx*u-q.x,f.y+vy*u-q.y))}return lane}
const cLead=(p,s)=>({x:p.x+p.vx*s,y:p.y+p.vy*s}),cIn=(x,y)=>({x:clamp(x,CFD.X0+30,CFD.X1-30),y:clamp(y,CFD.Y0+30,CFD.Y1-30)});
// the best pass on: feet, through ball, or a lob/cross
// through ball into space: a point on the runner's path he reaches before any defender, ball paced to arrive with him
function cmThroughFor(p,q){const M=CM,t=p.t,sg=cSg(t),B=M.ball,f={x:B.x,y:B.y};if(q.gk||q.t!==t||q===p||cmIsOff(q))return null;if(q.human&&!p.human&&!(M.run&&M.run.p===q&&M.clock-M.run.t<1.8)&&!(Math.hypot(q.vx,q.vy)>150&&q.vx*sg>60))return null;
  const run=q.br&&q.br.run&&M.clock<q.br.run.until?q.br.run:null,wide=Math.abs(q.y-CFD.GC)>CFD.HH*.42;let d0=run?cmNorm({x:run.x-q.x,y:run.y-q.y}):cmNorm({x:sg*1+q.vx/600,y:q.vy/600+(wide?0:(CFD.GC-q.y)/CFD.HH*.25)});if(d0.x*sg<.25)d0=cmNorm({x:sg*.6,y:d0.y});
  const risk=(CRISK[p.var]||.3)*clamp((p.st.vis+p.st.lpa+p.st.spa)/270,0,1.1),dl2=M.ps.filter(o=>o.t!==t&&!o.red).map(o=>cU(t,o.x)).sort((a,c)=>c-a)[1]||1,fu=cU(t,f.x),central=Math.abs(f.y-CFD.GC)<CFD.HH*.6,qRun=run||(q.vx*sg>120),vq=cmSpeed(q)*1.22,vis=(p.st.vis+p.st.spa)/200,lp=p.st.lpa,angs=vis>.8?[0,-.3,.3,-.55,.55]:vis>.6?[0,-.3,.3]:[0];let best=null;
  // a pass that splits the defence: every outfield defender it takes out of the game is worth something, more for a player who sees it
  const vmax=p.human?1300+Math.max(0,lp-60)*8:cPassVmax(p,700,true),taus=vis>.75&&lp>70?[.7,.9,1.1,1.3,1.5,1.7,1.95,2.2]:[.7,.9,1.1,1.3,1.5,1.7],byp=T=>{let n=0;for(const o of M.ps)if(o.t!==t&&!o.gk&&!o.red&&(o.x-f.x)*sg>0&&(o.x-T.x)*sg<0)n++;return n};
  for(const da of angs){const ca=Math.cos(da),sa=Math.sin(da),d={x:d0.x*ca-d0.y*sa,y:d0.x*sa+d0.y*ca};if(d.x*sg<.2)continue;
  const reach=tau=>cReach(q,vq,Math.max(0,q.vx*d.x+q.vy*d.y),tau-.04);
  for(const tau of taus){const rq=reach(tau),T={x:q.x+d.x*rq,y:q.y+d.y*rq};if(T.y<CFD.Y0+40||T.y>CFD.Y1-40)continue;if((T.x-f.x)*sg<-100)continue;if((T.x-cGX(t))*sg>-50)continue;
    const l=cDist(f,T);if(l<200)continue;const v0=l*CFK/(1-Math.exp(-CFK*tau));if(v0<450||v0>vmax)continue;if(l>1000&&M_r()>lp/110)continue;
    let dm=9;for(const o of M.ps){if(o.t===t)continue;const s=o.gk?380:cmSpeed(o)*1.2,inBox=Math.abs(T.x-cGX(t))<CFD.BOXD&&Math.abs(T.y-CFD.GC)<CFD.BOXH;if(o.gk&&!inBox)continue;const chase=!o.gk&&((o.x-q.x)*d.x+(o.y-q.y)*d.y)<-10?.18:0;dm=Math.min(dm,cOppTime(o,T,34)+(o.gk?0:cLag(o,T,s)*.6)+chase-tau)}
    {const vt=v0*Math.exp(-CFK*tau)/CFK,ux=(T.x-f.x)/l,uy=(T.y-f.y)/l,SX=T.x+ux*vt,SY=T.y+uy*vt;if((SY<CFD.Y0||SY>CFD.Y1||(SX-cGX(t))*sg>0)&&(dm<.4||q.human))continue;if(q.human&&!p.human&&(SY<CFD.Y0+70||SY>CFD.Y1-70||tau>1.2||Math.abs(T.y-CFD.GC)>CFD.HH*.78))continue}
    dm+=(M_r()-.5)*(1-cIQx(p,"a"))*.9;const killer=risk>.35&&qRun&&fu>.28&&fu<.68&&central&&cU(t,T.x)>dl2+.01&&(T.x-f.x)*sg>500;const thr=[.14,0,-.1][cThru(p)]+[0,.12,-.08][((p.pi&&p.pi.rk)|0)],need=(killer?.2-risk*.3:Math.abs(T.x-cGX(t))<CFD.BOXD+40&&Math.abs(T.y-CFD.GC)<CFD.BOXH+40?.36:.22)+thr;let thrPen=0;
    // a brave passer sometimes plays it into a race that's close rather than clearly won
    if(dm<need){if(p.human||dm<need-.25||!(M_r()<(.1+.2*cThru(p))*(.6+cIQx(p,"a")*.6)*(1-(need-dm)/.25)))continue;thrPen=(need-dm)*1.5}let lane=cmSafe(t,f,T,v0),curl=0;const vq=cRamp((p.st.spa+p.st.vis)/2,50,92);if(killer&&lane>=12&&vq>0&&l>600){const base=Math.atan2(T.y-f.y,T.x-f.x),sd=Math.sign(CFD.GC-T.y)||1;for(const c of [1.2*sd*sg,-1.2*sd*sg]){const cp=cmCurveSafe(t,f,cmCurveAim(f,T,v0*1.03,c,tau),v0*1.03,c,tau);if(Math.hypot(cp.x-T.x,cp.y-T.y)<45&&cp.worst>-.04*risk+(1-vq)*.35){curl=c;break}}}
    if(lane<12){if(l<300||M_r()>.38*Math.pow(vq,1.2))continue;const base=Math.atan2(T.y-f.y,T.x-f.x);let ok=false;
      for(const c of [1.2,-1.2]){const cp=cmCurveSafe(t,f,cmCurveAim(f,T,v0*1.03,c,tau),v0*1.03,c,tau);if(Math.hypot(cp.x-T.x,cp.y-T.y)<45&&cp.worst>.3){curl=c;lane=40;ok=true;break}}if(!ok)continue}
    const prog=(T.x-f.x)*sg/450,pS0=clamp(.55+dm*1.6,.1,.97)*clamp(.3+lane/75,.2,1),pS=(pS0>.7?.7+(pS0-.7)*.6:pS0)*(.85+.15*cS(cPassStat(p,l))),/* and a worse passer strikes it worse than the plan *//* checked against what actually happens: the sure-looking ones come off less often than the time margin says */lossC=cU(t,f.x)<.4?.9:cU(t,f.x)<.65?.55:.3,sc=(qRun?.55:.33)-thrPen-(1-pS)*lossC*2+clamp(prog,0,1.6)*.65+Math.min(dm,.8)*.6+(run?.35:0)+(Math.abs(T.x-cGX(t))<CFD.BOXD+120?.3:0)-Math.abs(da)*.45+(wide&&q.pos==="wg"&&Math.hypot(q.vx,q.vy)>150?.2:0)+Math.min(byp(T),4)*.13*vis-(l>1000?.15:0)+(cU(t,f.x)<.58&&cU(t,T.x)>.72&&l>800&&run?.4*vis:0)+(killer?.25+.45*risk+(Math.abs(T.y-CFD.GC)<CFD.HH*.35&&q.pos==="fw"?.3:0)+(curl?.1:0):0)-Math.max(0,(360-v0*Math.exp(-CFK*tau))/360)*.8;
    if(!best||sc>best.sc)best={x:T.x,y:T.y,k:"t",sc:sc-(curl&&!killer?.22:0),q,v0:curl?v0*1.03:v0,curl,killer,ps:pS,dg:{ln:Math.round(lane),dm:+dm.toFixed(2),pg:+prog.toFixed(2),by:byp(T),da:+Math.abs(da).toFixed(2),cv:curl?1:0}}}
  // lofted through ball over the line into the space behind (needs vision + long passing)
  if(vis>.7&&lp>65&&!(q.human&&!p.human))for(const tau of [1.1,1.35,1.6,1.85,2.1]){const rq=reach(tau),L={x:q.x+d.x*rq,y:q.y+d.y*rq};if((L.x-f.x)*sg<0)continue;if(L.y<CFD.Y0+50||L.y>CFD.Y1-50)continue;if((L.x-cGX(t))*sg>-120)continue;
    const l=cDist(f,L);if(l<500||l>1500)continue;const Tf=.8+l/1300;if(Tf>tau+.1)continue;const nb=byp(L);if(nb<2)continue;
    {const vxy=l*.223/(1-Math.exp(-.223*Tf)),roll=vxy*Math.exp(-.223*Tf)*.5/CFK,ux=(L.x-f.x)/l,uy=(L.y-f.y)/l,E={x:L.x+ux*roll,y:L.y+uy*roll};if(E.y<CFD.Y0+20||E.y>CFD.Y1-20||(E.x-cGX(t))*sg>-30)continue}
    /* the race for a ball in the air: it hangs long enough for every defender to read it and turn (full turn lag), and a sweeping keeper comes for anything dropping in his zone */let dm=9;for(const o of M.ps){if(o.t===t||o.red)continue;const swz=Math.abs(L.x-cGX(t))<CFD.BOXD+300&&Math.abs(L.y-CFD.GC)<CFD.HH*.8;if(o.gk&&!swz)continue;const s=o.gk?320+o.st.pac*.9:cmSpeed(o)*1.2;dm=Math.min(dm,(o.gk?Math.max(0,cDist(o,L)-30)/s+.25:cOppTime(o,L,40)+cLag(o,L,s))-.05-tau)}
    if(dm<.22+[.14,0,-.1][cThru(p)])continue;const prog=(L.x-f.x)*sg/450,pS=clamp(.2+dm*.9,.1,.8)*(.8+.2*cS(p.st.lpa)),sc=.15-(1-pS)*(cU(t,f.x)<.4?.9:cU(t,f.x)<.65?.55:.3)*2+clamp(prog,0,1.8)*.65+Math.min(dm,.8)*.5+(run?.35:0)+Math.min(nb,4)*.15*vis+(Math.abs(L.x-cGX(t))<CFD.BOXD+120?.25:0)-Math.abs(da)*.4-(1-lp/100)*.8;
    if(!best||sc>best.sc)best={x:L.x,y:L.y,k:"l",lob:1,sc,q,dg:{dm:+dm.toFixed(2),lob:1,tau},ps:pS}}}
  return best}
// the passer only sees what's in front of him: men behind his shoulder are where he last checked (a scan ago), so a defender who has
// stepped into a lane behind his back since then is missed. better vision = more frequent scans = a fresher picture
function cmBestPass(p,safe){if(p.human||p.gk)return _cmBestPass(p,safe);const M=CM,lag=.1+(1-cS(p.st.vis))*.9,hid=[];
  /* both sides: a team-mate running off behind him is where he was when he last looked, too */
  for(const o of M.ps){if(o===p||o.red)continue;const dx=o.x-p.x,dy=o.y-p.y,dl=Math.hypot(dx,dy)||1;if((dx*p.dir.x+dy*p.dir.y)/dl<-.15){hid.push([o,o.x,o.y]);o.x-=o.vx*lag;o.y-=o.vy*lag}}
  try{return _cmBestPass(p,safe)}finally{for(const [o,x,y] of hid){o.x=x;o.y=y}}}
const TQ=t=>{const M=CM,c=M._tq||(M._tq={});if(c[t]==null){const f=M.ps.filter(q=>q.t===t&&!q.gk);c[t]=f.reduce((a,q)=>a+(q.st.dri+q.st.sho+q.st.pac+q.st.vis)/4,0)/Math.max(1,f.length)}return c[t]};
function _cmBestPass(p,safe){const M=CM,t=p.t,sg=cSg(t),T=M.teams[t].tac,f={x:M.ball.x,y:M.ball.y},prs=p.human||p.gk?0:cPressure(p)*(1.3-cS(p.st.com)),np2=p.human?0:M.ps.filter(o=>o.t!==t&&!o.gk&&!o.red&&cDist(o,p)<100).length>=2,iqA=cIQx(p,"a"),PS=cPI(p,"ps",T.pas);let best=null;
  for(const q of M.ps){if(q.t!==t||q===p||q.red)continue;if(q.gk&&!(M.teams[t].tac.gkplay===2&&cU(t,q.x)>.07&&cU(t,p.x)<.6&&!p.gk))continue;if(!p.human&&cDist(p,q)>300&&M_r()>cIQx(p,"a")+.06)continue;const call=M.call&&M.call.p===q&&M.clock-M.call.t<1.8?.8:0,run=M.run&&M.run.p===q&&M.clock-M.run.t<1.8?.6:0;
    for(const k of ["g","t","l"]){let tg;if(k==="g"){let ld=.35;for(let it=0;it<2;it++){const P=cLead(q,ld),l1=cDist(f,P),v1=Math.min(clamp(l1*(CFK+.68),560,1150),Math.max(560,cPassVmax(p,l1))),e1=1-l1*CFK/v1;ld=clamp((e1>.05?-Math.log(e1)/CFK:1.2)*.9,.15,1.1)}tg=cIn(cLead(q,ld).x,cLead(q,ld).y)}else if(k==="t"){const ld=cLead(q,1);tg=cIn(ld.x+(Math.hypot(q.vx,q.vy)<120?sg*190:0),ld.y)}else{// a lofted ball to a man on the move goes where he will be when it comes down (up to where his run is taking him)
        const tau=.95+cDist(f,q)/1300,sp=Math.hypot(q.vx,q.vy);let P=sp>90?cLead(q,tau):{x:q.x,y:q.y};const rn=q.br&&q.br.run&&M.clock<q.br.run.until?q.br.run:null;
        if(rn&&sp>90){const lr=cDist(q,rn),lp=cDist(q,P);if(lp>lr)P={x:rn.x,y:rn.y}}tg=cIn(P.x,P.y)}
      const l=cDist(f,tg);if(l<110||l>(k==="l"?1300:k==="t"?900:820))continue;if(cmIsOff(q))continue;if(k==="t")continue;
      const v0=Math.min(clamp(l*(k==="t"?CFK+.43:CFK+.68),560,1150),Math.max(560,cPassVmax(p,l,k==="t"))),mis=p.human?0:(1-cIQx(p,"a"))*(M_r()-.5)*70+(M_r()-.5)*prs*80,lane=(k==="l"?60:cmSafe(t,f,tg,v0))+mis,open=(k==="l"?cmOpen(t,tg):cmOpenAt(t,f,tg,v0))+mis*.8;
      // a man standing in the lane is plain to see, so a blocked pass is rarely misread (small perception error above). but a forward
      // pass with real reward can be played on purpose into a tight lane: how often depends on how brave the passer/plan is
      let risky=0;if(lane<30-(call?20:0)||open<(k==="l"?160:45)){if(p.human||k==="l"||lane-mis<6||open-mis*.8<15)continue;const prog0=((tg.x-f.x)*sg)/450,app=(.08+.14*cThru(p)+(PS===2?.08:0))*(.6+cIQx(p,"a")*.6)*(cU(t,f.x)>.5?1.3:.5)*[.5,1,1.5][T.crea??1]*[1,.4,1.7][((p.pi&&p.pi.rk)|0)];
        if(!(prog0>.3&&cU(t,tg.x)>.45&&M_r()<app))continue;risky=1-clamp((lane+15)/45,0,1)*clamp(open/45,0,1)}const prog=clamp(((tg.x-f.x)*sg)/450,-.8,1.2);
      if(k==="l"&&(cDist(f,tg)<480||cmLongEdge(t,q,tg)+(M_r()-.5)*(1-cIQx(p,"a"))*1.1<0))continue;if(k==="l"&&!p.gk&&!(PS===2&&cU(t,p.x)<.55&&cU(t,q.x)>.55&&open>=150)&&!(T.press===0&&M.possTeam===t&&M.clock-(M.possT0||0)<3&&cU(t,p.x)<.5&&cU(t,q.x)>.5&&open>=140))continue;if((k==="t"||k==="l")&&prog<.25&&!(k==="l"&&Math.abs(q.x-cGX(t))<CFD.BOXD+60))continue;if(safe&&k==="t")continue;
      const box=Math.abs(tg.x-cGX(t))<CFD.BOXD+40&&Math.abs(tg.y-CFD.GC)<CFD.BOXH;
      const qs=Math.hypot(q.vx,q.vy),rcv=qs>150?((q.vx*(tg.x-f.x)+q.vy*(tg.y-f.y))/(qs*(l||1))):1,rcvPen=k==='l'?0:clamp((qs-150)/250,0,1)*(1-rcv)*.18*(1.2-cS(q.st.ctl)*.5);
      const xgT=k==="g"&&box&&cU(t,tg.x)>.82?(()=>{const d=Math.hypot(cGX(t)-tg.x,CFD.GC-tg.y)/40,an=cGoalAng(t,tg);return 1/(1+Math.exp(-(-2.55+2.8*an-.07*d)))*clamp(open/70,.25,1)})():0;/* a pass into the box is worth the chance it gives the man receiving it */
      let sc=xgT*2.2-rcvPen-risky*.55*(cU(t,f.x)<.5?1.6:1)+.2+Math.min(Math.max(open,0),260)/260*.55+Math.min(lane,120)/120*.45+prog*(k==="g"?.6:.65)-(l>650?.25:0)+call+(k==="t"?run:0)+(p.br.rotNext&&p.br.rotNext.a===q&&M.clock<p.br.rotNext.until?.5:0)-(k==="t"?(run?.3:.7):0)-(k==="l"?(box?.45:.75):0)+(k==="l"&&box?.35*(q.st.hea/70):0)-(cU(t,f.x)>.72&&(tg.x-f.x)*sg<-480?.9:0);
      if(p.br.from===q.id&&M.clock-(p.br.got??-9)<1.5&&!(q.br&&q.br.give&&q.br.give.mate===p.id&&q.vx*sg>80)){const mv=Math.hypot(q.x-(p.br.fx??q.x),q.y-(p.br.fy??q.y));sc-=clamp(.45-mv/250,0,.45)}
      {const qa=(q.st.dri+q.st.sho+q.st.pac+q.st.vis)/4,ta=TQ(t);sc+=clamp((qa-ta)/25,-.3,.35)*(cU(t,tg.x)>.45?1:.4)}// get it to your best player
      sc+=cFeed(q)*(cU(t,tg.x)>.4?1:.5);
      if(((q.pi&&q.pi.hu)|0)&&k==="g"&&cU(t,tg.x)>.45&&cU(t,tg.x)<.85)sc+=.2;if(((p.pi&&p.pi.hu)|0)&&k==="g"&&prog<.1&&l<320&&q.vx*sg>40)sc+=.18;
      if(PS===0&&k==="g"&&prog>-.08)sc+=.2;
      // patience, then the final pass: the longer we keep it in their half, the more the play leans forward (the defence has been moved)
      {const held=M.possTeam===t?M.clock-(M.possT0||0):0;if(held>6&&cU(t,f.x)>.5&&prog>.2)sc+=Math.min(.45,(held-6)/14)*(.5+cIQx(p,"a")*.6)}if(PS===2&&k!=="g")sc+=.15;if(q.human)sc+=.08;if(safe&&prog<0)sc+=.1;
      const cbk=(k==="g"||k==="t")&&cU(t,f.x)>.72?clamp(cGoalAng(t,tg)-cGoalAng(t,f),0,.9)*(Math.abs(tg.x-cGX(t))<CFD.BOXD+140?1.4:.6):0;sc+=cbk;
      if(!p.gk&&(tg.x-f.x)*sg<-60&&cbk<.25){const pr=M.ps.some(o=>o.t!==t&&!o.gk&&cDist(o,p)<110),calm=T.trans===0&&M.possTeam===t&&M.clock-(M.possT0||0)<4?.2:1;sc-=calm*((pr?.06:.16)+(PS===2?.12:0)+(T.tempo===2?.06:0)-(cRole(p).hold&&l<320?.25:0)-(cRole(q).drop?.08:0))}
      {const wide=Math.abs(tg.y-CFD.GC)>CFD.HH*.45;if(T.chan===2)sc+=wide?.3:-.1;if(T.chan===0&&!wide&&prog>.1&&cU(t,tg.x)>.5)sc+=.15+(k==="t"?.2:0);
        const fresh=M.possTeam===t&&M.clock-(M.possT0||0)<4;if(fresh&&T.trans===2){sc+=prog>.3?.55:prog<0?-.4:0;if(q.br&&q.br.run&&cU(t,tg.x)<.55&&!p.gk&&M.clock-(M.possT0||0)<2&&!M.ps.some(o=>o.t!==t&&!o.gk&&!o.red&&cDist(o,p)<140))sc-=.55}if(fresh&&T.trans===0)sc+=(prog<.15&&lane>50?.4:0)-(prog>.4?.4:0);
        const own2=cU(t,p.x)<.6;if(PS===0)sc+=(l<380?(prog>-.08||prs>.5?.35:.08):0)-(l>520?.55:0);if(PS===2&&own2)sc+=prog*.5-(prog<.1?.15:0)+(l>550&&prog>.5&&lane>60?.4:0)-(l<300?.1:0);
        const gv=q.br&&q.br.give&&q.br.give.mate===p.id&&M.clock<q.br.give.until&&q.vx*sg>80;if(gv)sc+=[.3,.6,.95][T.combo|0];if(q.br&&q.br.third&&q.br.third.mate===p.id&&M.clock<q.br.third.until&&q.vx*sg>60)sc+=.45+cIQx(p,"a")*.3;
        if(M.screen&&M.screen.ph==="after"&&M.screen.s===q.id&&M.screen.car===p.id&&open>110&&lane>60)sc+=.45;
        // pivot: feed the target man's feet, and he lays it off to whoever is running past him
        if(T.pivot){const pv=cmPivot(t);if(q===pv&&k==="g"&&cU(t,tg.x)>.5&&cU(t,tg.x)<.82)sc+=.45;if(p===pv&&k!=="l"&&(q.vx*sg>110||prog<0&&l<300))sc+=.2}
        // overload: drag them over, then switch to the man left alone on the far side
        if(T.side){const onL=(tg.y-CFD.GC)*sg<0,want=T.side===1;if(Math.abs(tg.y-CFD.GC)>CFD.HH*.25)sc+=onL===want?.15:-.08}
        // isolate a winger: switch it to a wide man with only one defender anywhere near him and room to run at that one
        if(k==="g"&&Math.abs(tg.y-CFD.GC)>CFD.HH*.45&&Math.abs(tg.y-f.y)>CFD.HH*.6&&cU(t,tg.x)>.5){let n=0;for(const o of M.ps)if(o.t!==t&&!o.gk&&!o.red&&cDist(o,tg)<260)n++;if(n<=1)sc+=.2+cS(q.st.dri)*.3}
        if(T.overload){const bs=Math.sign(f.y-CFD.GC)||1;if(Math.sign(tg.y-CFD.GC)!==bs&&Math.abs(tg.y-CFD.GC)>CFD.HH*.4&&Math.abs(f.y-CFD.GC)>CFD.HH*.2&&open>170)sc+=.45}}
      if(k==="l"){const crowd=M.ps.filter(o=>o.t!==t&&!o.red&&cDist(o,tg)<140).length;sc-=Math.max(0,crowd-1)*.3}
      if(np2){if(prog<.05&&open>110)sc+=.2+.3*iqA;else if(prog>.3)sc-=.3*(1.25-iqA)}
      if(!best||sc>best.sc)best={x:tg.x,y:tg.y,k,sc,q,dg:{ln:Math.round(lane-mis),op:Math.round(open-mis*.8),pg:+prog.toFixed(2)}}}
    if(!safe&&!q.gk){const th=cmThroughFor(p,q);if(th){if(PS===2)th.sc+=.2;th.sc+=[-.25,0,.2][cThru(p)];th.sc+=(p.br.rotNext&&p.br.rotNext.a===q&&M.clock<p.br.rotNext.until?.5:0)+(cPI(q,"ru",T.runs)-1)*.25+(M.possTeam===t&&M.clock-(M.possT0||0)<3?(T.trans===2?(cU(t,th.x)<.55&&M.clock-(M.possT0||0)<2&&!M.ps.some(o=>o.t!==t&&!o.gk&&!o.red&&cDist(o,p)<140)?-.1:.45):T.trans===0?-.3:0):0)+(q.br&&q.br.give&&q.br.give.mate===p.id&&M.clock<q.br.give.until?[.3,.6,.95][T.combo|0]:0);if(q.human)th.sc+=.08;th.sc+=cFeed(q);if(!best||th.sc>best.sc)best=th}}}
  return best}
// ---------- combination play ----------
// give-and-go: pass, then sprint past your marker for the return ball
// third man: the ball goes into someone with his back to goal; a team-mate who sees it coming runs beyond him for the lay-off
function cmMaybeThird(p,q,k){const M=CM,t=p.t,sg=cSg(t);if(!q||q.gk||k!=="g"||q.human)return;const qu=cU(t,q.x);if(qu<.4||qu>.85)return;const back=q.dir.x*sg<-.1||Math.hypot(q.vx,q.vy)<80&&(p.x-q.x)*sg>0;if(!back)return;
  const c=cmField(t).filter(r=>r!==p&&r!==q&&!r.human&&!r.br.run&&!cmIsOff(r)&&cDist(r,q)<380&&cU(t,r.x)<qu+.05&&!cmRest(t).has(r)).sort((a,b)=>cDist(a,q)-cDist(b,q))[0];if(!c)return;
  if(M_r()>(.35+cIQx(c,"a")*.4)*[.6,1,1.3][M.teams[t].tac.combo|0])return;const side=Math.sign(c.y-q.y)||1,ty=clamp(q.y+side*140,CFD.Y0+80,CFD.Y1-80);
  c.br.run={x:cX(t,Math.min(.92,qu+.16)),y:ty,until:M.clock+1.6};c.br.third={mate:q.id,until:M.clock+1.8};cmLog("run",{p:c.id,tm:t,kind:"third",x:Math.round(c.x),y:Math.round(c.y)});M.run={p:c,t:M.clock}}
function cmMaybeGive(p,q,k,pressed){const M=CM,t=p.t,T=M.teams[t].tac,sg=cSg(t);if(!q||q.gk||k==="l"||k==="c")return;const u=cU(t,p.x);if(u<.3||u>.88||cDist(p,q)>420)return;
  if(p.human){p.br.give={mate:q.id,until:M.clock+2.2};return}
  if(p.br.from===q.id&&M.clock-(p.br.got??-9)<2)return;
  if(M_r()>Math.min(.92,[.12,.4,.75][T.combo|0]*(pressed?1.3:1)*(T.pivot&&q===cmPivot(t)?1.6:1)))return;const defs=M.ps.filter(o=>o.t!==t).map(o=>cU(t,o.x)).sort((a,c)=>c-a),line=defs[1]||0;
  const tu=Math.min(.93,Math.max(u+.13,Math.min(line+.1,u+.2))),ty=clamp(p.y+(CFD.GC-p.y)*.25+(q.y>p.y?-1:1)*40,CFD.Y0+70,CFD.Y1-70);
  p.br.give={mate:q.id,until:M.clock+2.2};p.br.run={x:cX(t,tu),y:ty,until:M.clock+1.8};p.br.runCd=0;cmLog("combo",{kind:"give",res:"try",p:p.id,mate:q.id,tm:t,x:Math.round(p.x),y:Math.round(p.y)})}
// screens (pick-and-roll / pick-and-pop): a team-mate plants himself beside the carrier's marker, the carrier rubs off it, the screener rolls to goal or pops into space
function cmCombos(dt){const M=CM,B=M.ball,o=B.own;
  if(M.screen){const S=M.screen,sP=M.ps.find(q=>q.id===S.s),c=M.ps.find(q=>q.id===S.car),d=M.ps.find(q=>q.id===S.d),age=M.clock-S.t0;
    const ours=o?o.t===c.t:!!(M.kick&&M.kick.by.t===c.t&&M.clock-M.kick.t<1.6);if(age>4.2||!ours||(S.ph!=="after"&&o!==c&&!(S.ph==="use"&&!o))){cmLog("dbg",{kind:"screen_end",ph:S.ph,why:age>4.2?"time":o===null?"loose":o.t!==c.t?"lost":"passed"});M.screen=null;M.screenCd=M.clock+2;return}
    const sd=(S.side||1),cd=cmNorm({x:d.x-c.x,y:d.y-c.y}),perp={x:-cd.y*sd,y:cd.x*sd};S.px=d.x+perp.x*36-cd.x*6;S.py=d.y+perp.y*36-cd.y*6;
    if((S.ph==="use"||(S.ph==="after"&&M.clock-S.ta<.6))&&d&&sP&&cDist(d,sP)<CFD.R*2+16){const f=1-Math.min(1,dt*10);d.vx*=f;d.vy*=f;d.tkCd=Math.max(d.tkCd||0,M.clock+.25);if(!S.hit){S.hit=1;if(M.rec)cmLog("combo",{kind:"pick",res:"hit",p:sP.id,vs:d.id,tm:sP.t,x:Math.round(d.x),y:Math.round(d.y)})}}
    if(S.ph==="set"&&(cDist(sP,{x:S.px,y:S.py})<26||age>.8)){S.ph="use";S.tu=M.clock;c.imm=Math.max(c.imm||0,M.clock+.6)}
    if(S.ph==="use"){const sg=cSg(c.t);if(!c.human){c.br.dir=cmNorm({x:S.px+sg*110-c.x+perp.x*30,y:S.py-c.y+perp.y*30});c.br.fast=true}
      const past=(c.x-d.x)*sg>25||cDist(c,d)>170;if(M.clock-S.tu>.8||past){S.ph="after";S.ta=M.clock;if(past)cmLog("combo",{kind:"screen",res:"beat",style:S.style,p:S.s,mate:S.car,tm:c.t,x:Math.round(c.x),y:Math.round(c.y)});if(!c.human)c.br.dc=M.clock+.05}}
    return}
  if(!o||o.gk||M.clock<(M.screenCd||0))return;const t=o.t,T=M.teams[t].tac;if(!T.screen)return;const u=cU(t,o.x);if(u<.3||u>.85)return;
  const sg0=cSg(t),d=M.ps.filter(q=>q.t!==t&&!q.gk&&cDist(q,o)<130&&(q.x-o.x)*sg0>-10).sort((a,c)=>cDist(a,o)-cDist(c,o))[0];if(!d)return;if(M.ps.filter(q=>q.t!==t&&!q.gk&&cDist(q,o)<190).length>2)return;
  const sc=cmField(t).filter(q=>q!==o&&!q.human&&q.pos!=="df"&&!(q.br&&q.br.run)&&cDist(q,o)<240).sort((a,c)=>cDist(a,d)-cDist(c,d))[0];if(!sc)return;
  if(M_r()>dt*.9)return;const cd={x:d.x-o.x,y:d.y-o.y},side=Math.sign(cd.x*(sc.y-o.y)-cd.y*(sc.x-o.x))||1;
  M.screen={s:sc.id,car:o.id,d:d.id,t0:M.clock,ph:"set",style:T.screen===2?"pop":"roll",side};cmLog("combo",{kind:"screen",res:"try",style:M.screen.style,p:sc.id,mate:o.id,tm:t,x:Math.round(sc.x),y:Math.round(sc.y)})}
function cmScreener(p){const M=CM,S=M.screen,B=M.ball,t=p.t,sg=cSg(t),go=(x,y,run)=>{const q=cIn(x,y),dx=q.x-p.x,dy=q.y-p.y,l=Math.hypot(dx,dy);if(l<8){p.ix=p.iy=0}else{p.ix=dx/l;p.iy=dy/l}p.spr=!!run&&l>120};
  if(S.ph==="set")go(S.px,S.py,true);else if(S.ph==="use"){p.ix=p.iy=0;p.vx*=.5;p.vy*=.5}
  else{if(S.style==="roll"){const gx=cGX(t);if(!S.rt)S.rt={x:gx-sg*230,y:clamp(p.y+(CFD.GC-p.y)*.6,CFD.Y0+80,CFD.Y1-80)};const defs=M.ps.filter(o=>o.t!==t).map(o=>cU(t,o.x)).sort((a,c)=>c-a),cap=cX(t,Math.max(defs[1]||0,2/3)-.01);
      go(sg>0?Math.min(S.rt.x,cap):Math.max(S.rt.x,cap),S.rt.y,true)}
    else{if(!S.pt){const d=M.ps.find(q=>q.id===S.d),aw=cmNorm({x:p.x-d.x,y:p.y-d.y});S.pt=cIn(p.x+aw.x*200-sg*40,p.y+aw.y*200)}go(S.pt.x,S.pt.y,false)}}
  p.dir=cmNorm({x:B.x-p.x,y:B.y-p.y})}
// dead-ball movement. the side taking it: the nearest two come short to show for it (into a pocket away from their man),
// and on a ball into the box the others attack spots as it's about to be struck. the other side: pick up whoever is showing,
// goal-side and between him and the ball, and mark the box runners.
function cmRsMove(p,dt,go){const M=CM,rs=M.rs,B=M.ball,t=p.t,br=p.br;if(!rs||rs.type==="ko"||rs.type==="pk")return false;
  const face=()=>{if(Math.hypot(p.ix,p.iy)<.1)p.dir=cmNorm({x:B.x-p.x,y:B.y-p.y})},at=rs.t,T=M.teams[at].tac,u0=cU(at,rs.x);
  const boxPlay=rs.type==="ck"||(rs.type==="fk"||rs.type==="ki")&&u0>.62&&(T.setp|0)===2&&!(rs.type==="fk"&&Math.abs(rs.x-cGX(at))<520&&Math.abs(rs.y-CFD.GC)<320);
  const sh=cmField(at).filter(q=>q!==rs.taker&&!q.red).sort((a,c)=>cDist(a,B)-cDist(c,B)).slice(0,boxPlay?1:2);
  if(t===at){const i=sh.indexOf(p);
    if(i>=0){if(!br.rsS||M.clock>br.rsS.until||cDist(br.rsS,B)>360){let best=null,bs=-1e9;const own=cU(at,p.x);
        for(let k=0;k<12;k++){const ang=M_r()*Math.PI*2,r=150+M_r()*170,c=cIn(B.x+Math.cos(ang)*r,B.y+Math.sin(ang)*r);if(Math.abs(c.y-B.y)<40&&rs.type==="ki")continue;
          const open=Math.min(260,cmOpen(at,c)),lane=cmLane(at,B,c),fw=(c.x-B.x)*cSg(at)/300;const sc=open*.01+Math.min(lane,120)*.006+(i===0?-.2*Math.abs(fw):fw*.3)-cDist(c,p)/600-(cU(at,c.x)>.95?1:0);if(sc>bs){bs=sc;best=c}}
        if(!best)best={x:p.x,y:p.y};br.rsS={x:best.x,y:best.y,until:M.clock+.9+M_r()*.8}}
      // check away then come short: a little burst once the taker is ready
      go(br.rsS.x,br.rsS.y,12,rs.ready&&cDist(p,br.rsS)>60,1);face();return true}
    if(boxPlay&&Math.abs(p.x-cGX(at))<CFD.BOXD+260){const bx=cmField(at).filter(q=>q!==rs.taker&&!q.red&&!sh.includes(q)&&Math.abs(q.x-cGX(at))<CFD.BOXD+260).sort((a,c)=>a.id-c.id),j=bx.indexOf(p),SP=cmBoxSpots(at,rs.y);
      if(j>=0&&j<3){const sp=SP[j],wait=rs.ready?M.clock-rs.readyT:-1;// hold a starting spot just off the target, then attack it as the kick comes
        const st={x:sp.x-cSg(at)*70,y:sp.y+(j===1?-1:1)*Math.sign(sp.y-CFD.GC||1)*50};if(wait<.25)go(st.x,st.y,10);else go(sp.x,sp.y,6,true,1);face();return true}}
    return false}
  // defending side: mark who is showing (goal-side, a step toward the ball so the pass can be cut), then the box
  const G0={x:cOX(t),y:CFD.GC},cand=[...sh,...(boxPlay?cmField(at).filter(q=>!q.red&&q!==rs.taker&&!sh.includes(q)&&Math.abs(q.x-cGX(at))<CFD.BOXD+200):[])];
  const mine=cmField(t).filter(q=>!q.red),asg=M.rsAsg&&M.rsAsg.t0===rs.t0?M.rsAsg:(M.rsAsg={t0:rs.t0,m:{}});
  if(!asg.done){asg.done=1;const free=mine.slice();for(const c of cand){free.sort((a,b)=>cDist(a,c)-cDist(b,c));const d=free.shift();if(d)asg.m[d.id]=c.id}}
  const mid=asg.m[p.id];if(mid==null)return false;const q=M.ps.find(z=>z.id===mid);if(!q||q.red)return false;
  const gl=cDist(q,G0)||1,bl=cDist(q,B)||1,w=sh.includes(q)?.45:.2;let tx=q.x+(G0.x-q.x)/gl*38*(1-w)+(B.x-q.x)/bl*38*w,ty=q.y+(G0.y-q.y)/gl*38*(1-w)+(B.y-q.y)/bl*38*w;
  const db=Math.hypot(tx-B.x,ty-B.y);if(db<95){tx=B.x+(tx-B.x)/(db||1)*95;ty=B.y+(ty-B.y)/(db||1)*95}
  go(tx,ty,8,cDist(p,{x:tx,y:ty})>120,1);face();return true}
function cmBrain(p,dt){const M=CM,B=M.ball,t=p.t,sg=cSg(t),T=M.teams[t].tac,br=p.br,f=p;p.spr=false;
  const go=(x,y,near,run,pace)=>{const q=cIn(x,y),dx=q.x-f.x,dy=q.y-f.y,l=Math.hypot(dx,dy);p.goL=l;p.goX=q.x;p.goY=q.y;if(l<(near||14)){p.ix=p.iy=0}else{const k=pace?1:clamp(l/260,.4,1);p.ix=dx/l*k;p.iy=dy/l*k}p.spr=!!run&&l>140};
  const face=(x,y)=>{const d=cmNorm({x:x-f.x,y:y-f.y});if(Math.hypot(p.ix,p.iy)<.1)p.dir=d};
  if(M.phase==="restart"){if(M.rs.taker===p)return;if(cmRsMove(p,dt,go))return;const a=cmAnchor(p,M.rs.t===t?"atk":"def");go(a.x,a.y,20);face(B.x,B.y);return}
  if(M.phase!=="play")return;
  const own=B.own,ownT=own?own.t:-1;
  // ===== carrier =====
  if(own===p){const GA={x:cGX(t),y:CFD.GC},opp=M.ps.filter(q=>q.t!==t&&!q.gk),pres=opp.filter(q=>cDist(q,p)<110),front=pres.filter(q=>((q.x-p.x)*sg)>-10);
    if(!br.dir)br.dir={x:sg,y:0};
    const inScr=M.screen&&M.screen.car===p.id&&M.screen.ph==="use"&&M.clock-M.screen.tu<.35;if(M.screen&&M.screen.car===p.id&&M.screen.ph==="set"){br.hold=M.clock+.2;br.fast=false}
    if(M.clock>(br.dc||0)&&!inScr){br.dc=M.clock+(M.ps.some(q=>q.t!==t&&!q.gk&&cDist(q,p)<130)?[.3,.22,.14]:[.95,.55,.28])[T.tempo|0]+M_r()*.14;const iq=cIQx(p,"a")*.55+cIQx(p,"c")*.45,noise=()=>(M_r()-.5)*(.05+(1-iq)*1.1+(1-p.st.vis/100)*.12)*[.6,1,1.45][T.crea??1],opts=[];br.dc+=(1-cIQx(p,"r"))*.4+cFat(p)*.2+(1-cS(p.st.vis))*.25;/* the one who looked around before it arrived already knows what to do with it */const OO=cm1v1(p);
      if(OO){br.dc=M.clock+.08;const K=M.teams[1-t].gk,dg=cDist(p,GA),dk=cDist(p,K),chase=opp.some(q=>cDist(q,p)<60&&(q.x-p.x)*sg>-30),sd=K.y>p.y?-1:1,mg=14+(1-p.st.sho/100)*30,ay=CFD.GC+sd*(CFD.GH/2-mg);
        if(dg<290||dk<135||chase)opts.push({oo:1,sc:4+noise(),go:()=>{cmLog("dbg",{kind:"1v1",act:"shot",p:p.id,tm:t});cmShoot(p,cmNorm({x:cGX(t)-p.x,y:ay-p.y}),clamp(.75+M_r()*.25,0,1),M_r()<(p.st.sho+p.st.com)/250,true)}});
        if(dk<170&&dk>60&&M_r()<p.st.dri/180)opts.push({oo:1,sc:4.3+noise(),go:()=>{const kd=cmNorm({x:K.x-p.x,y:K.y-p.y}),sd2=(K.y-p.y)>0?-1:1;br.dir=cmNorm({x:kd.x*.55-kd.y*sd2*.85,y:kd.y*.55+kd.x*sd2*.85});br.fast=true;br.oo=M.clock;cmLog("dbg",{kind:"1v1",act:"round",p:p.id,tm:t})}});
        opts.push({oo:1,sc:3.5+noise(),go:()=>{br.dir=cmNorm({x:GA.x-p.x,y:CFD.GC-sd*20-p.y});br.fast=true;br.oo=M.clock}})}
      const dg=cDist(p,GA),Ke=M.teams[1-t].gk,kOff=Math.hypot(Ke.x-cGX(t),Ke.y-CFD.GC);const shI=cPI(p,"sh",T.shoot)|0;if(dg<820+[-180,0,160][shI]+(kOff>220?600:0)){const K=M.teams[1-t].gk,side=K.y>CFD.GC?-1:1,ay=CFD.GC+side*(CFD.GH/2-(dg<320?26:dg<560?14:22)),blk=cmLane(t,p,{x:cGX(t),y:ay});
        const Rl=cRole(p),frs=M.possTeam===t&&M.clock-(M.possT0||0)<4;opts.push({sc:1.9-dg/400*[1.2,1,.72][shI]+(frs?[-.25,0,.3][T.trans|0]:0)+[-.45,0,.35][shI]+Rl.shoot*.25+(dg<340?.45:0)+(M.possTeam===t?clamp((M.clock-M.possT0-5)/8,0,1)*.3:0)-(blk<40?.6:blk<80?.25:0)+clamp((cOpenAng(t,p)-.38)*2.6,-1.5,.3)+(cS(p.st.sho)-.55)*.12+(1-cIQx(p,"a"))*.3+clamp((kOff-200)/220,0,1.2)+noise(),go:()=>cmShoot(p,cmNorm({x:cGX(t)-p.x,y:ay-p.y}),clamp(.5+M_r()*.4,0,1),M_r()<p.st.com/600,true)})}
      if(cInCrossZone(t,p.x,p.y)){const cr=cmCrossPlan(p);if(cr)opts.push({sc:.7+(T.crp===1&&cU(t,p.x)<.84?-.6:0)+[-.5,0,.6][cPI(p,"cx",T.cross)|0]+cRole(p).cross*.3+cr.sc+noise(),go:()=>cmCross(p,cr.x,cr.y,cr.q)})}
      const bp=cmBestPass(p,false);if(bp)opts.push({bp,sc:bp.sc-((bp.x-p.x)*sg<-40&&cU(t,p.x)>.68&&!front.length&&cmOpen(t,cIn(p.x+sg*200,p.y+(CFD.GC-p.y)*.3))>150?.6:0)+(pres.length?.35:[-.1,0,.15][T.tempo|0])+(M.possTeam===t&&M.clock-M.possT0>6&&(bp.x-p.x)*sg<0?-.35:0)+noise(),go:()=>{face(bp.x,bp.y);cmPassTo(p,bp.x,bp.y,bp.k,bp.q,bp.v0,bp.lob,bp.curl);if(M.rec){const e=M.log[M.log.length-1];if(e&&e.type==="kick"&&e.p===p.id){if(bp.killer)e.killer=1;if(bp.dg)e.dg=bp.dg;if(bp.ps!=null)e.ps=+bp.ps.toFixed(2);e.np=pres.length;e.alt=opts.length}}if(bp.lob&&M.rec){const e=M.log[M.log.length-1];if(e&&e.type==="kick")e.lob=1}cmMaybeGive(p,bp.q,bp.k,pres.length);cmMaybeThird(p,bp.q,bp.k)}});
      let bd=null,bc=-1e9;for(let a=-80;a<=80;a+=20){const base=Math.atan2(GA.y-p.y,GA.x-p.x)+a*Math.PI/180,d={x:Math.cos(base),y:Math.sin(base)},pt=cIn(p.x+d.x*150,p.y+d.y*150);
        let cl=260;for(const q of opp)cl=Math.min(cl,cDist(q,pt));const ci=((p.pi&&p.pi.ci)|0),inw=Math.abs(pt.y-CFD.GC)<Math.abs(p.y-CFD.GC)-20,outw=Math.abs(pt.y-CFD.GC)>Math.abs(p.y-CFD.GC)+20;const sc=(ci===1?(inw?.25:-.1):ci===2?(outw?.25:-.1):0)+Math.cos(a*Math.PI/180)*.55+cl/260*.75-(pt.x!==p.x+d.x*150||pt.y!==p.y+d.y*150?.4:0)+(T.chan===2?(Math.abs(pt.y-CFD.GC)-Math.abs(p.y-CFD.GC))/300:T.chan===0&&cU(p.t,p.x)>.62&&cl>150?(Math.abs(p.y-CFD.GC)-Math.abs(pt.y-CFD.GC))/500:0);if(sc>bc){bc=sc;bd=d}}
      const urg=M.possTeam===t?clamp((M.clock-M.possT0-5)/8,0,1):0,carry=M.clock-(br.got||M.clock),deep=cmOpen(t,cIn(p.x+bd.x*320,p.y+bd.y*320));br.hold=0;
      opts.push({sc:.15+bc*.45+Math.min(deep,300)/300*.35-(front.length?.4:0)+(p.var==="build"||p.var==="cut"||p.pos==="wg"?.1:0)+(pres.length?0:deep>200?.45:.1)+urg*.35+cRole(p).drib*.25+(pres.length?0:[.15,0,-.1][T.tempo|0])+(M.possTeam===t&&M.clock-(M.possT0||0)<4?(T.trans===2&&deep>180?.45:T.trans===0?-.35:0):0)-Math.max(0,carry-1.4)*.2+noise(),go:()=>{br.dir=bd;br.fast=deep>(p.pos==="wg"||Math.abs(p.y-CFD.GC)>CFD.HH*.45?150:230)&&!front.length}});
      const uu=cU(t,p.x);
      {const near=opp.filter(q=>cDist(q,p)<330);if(uu>.55&&near.length===1&&Math.abs(p.y-CFD.GC)>CFD.HH*.35&&((near[0].x-p.x)*sg)>0&&cDist(near[0],p)>70){const d1=near[0],gd=cmNorm({x:cGX(t)-p.x,y:CFD.GC-p.y});opts.push({sc:.45+cS(p.st.dri)*.55+cRole(p).drib*.2+[-.3,0,.25][cPI(p,"dr",1)]+noise(),go:()=>{br.dir=cmNorm({x:gd.x*.8+(d1.y>p.y?0:0),y:gd.y*.8});br.fast=false;br.hold=0}})}}
      if(!pres.length&&M.run&&M.run.p!==p&&M.run.p.t===t&&M.run.lv&&M.clock<M.run.lv-.05&&M.run.p.br&&M.run.p.br.run&&!cmIsOff(M.run.p))opts.push({sc:.55+cIQx(p,"a")*.4+noise(),go:()=>{br.hold=M.clock+.15;br.fast=false;br.dc=Math.min(br.dc,M.run.lv-.02)}});
      if(pres.length&&uu>.33){const nr=pres.slice().sort((a,c)=>cDist(a,p)-cDist(c,p))[0];let aw=cmNorm({x:p.x-nr.x,y:p.y-nr.y});if(aw.x*sg<-.15)aw=cmNorm({x:sg*-.15,y:Math.sign(aw.y||(CFD.GC-p.y))||1});opts.push({sc:.35+(((p.pi&&p.pi.hu)|0)?.3:0)+(front.length?.3:0)-carry*.06-(uu<.45?.2:0)-(bp&&bp.dg&&bp.dg.op>110&&bp.dg.ln>40?.3:0)+noise(),go:()=>{br.dir=aw;br.hold=M.clock+.45;br.fast=false}})}
      if(uu<.4&&front.length){let fw=null,fs=-9,ft=null;for(const q of cmField(t)){if(q===p||cmIsOff(q)||cU(t,q.x)<.45)continue;for(const [ox,oy] of [[0,0],[sg*70,0],[sg*40,(q.y<CFD.GC?-1:1)*70]]){const tg=cIn(q.x+ox,q.y+oy),op=cmOpen(t,tg);if(cDist(p,tg)<520||(tg.x-p.x)*sg<300)continue;const edge=cmLongEdge(t,q,tg)+(M_r()-.5)*(1-cIQx(p,"a"))*1.1;if(op<130||edge<.12)continue;const sc=op/260+cU(t,q.x)*.6+edge*.5;if(sc>fs){fs=sc;fw=q;ft=tg}}}if(fw)opts.push({cl:1,sc:.05+(front.length?.2:0)+(bp?0:.5)+(uu<.2&&front.length?.15:0)+Math.min(fs,1.4)*.2+noise(),go:()=>cmPassTo(p,ft.x,ft.y,"l",fw)})}
      {const np=M.ps.filter(o=>o.t!==t&&!o.gk&&!o.red&&cDist(o,p)<100).length;if(np>=2&&M.clock>(p.turnCd||0)){const q=(cS(p.st.ctl)+cS(p.st.str)*.5+cS(p.st.dri)*.6)/2.1;opts.push({sc:.35+q*.9+noise(),go:()=>cmTurnOut(p)})}}
      if(front.length&&M.clock>p.skCd){// one move, used when it can work: go past a man who has committed; bait a set one with a change of pace; knock past a square last man
        const q0=front.slice().sort((a,c)=>cDist(a,p)-cDist(c,p))[0],od=cDist(q0,p),cm=cmCommitted(q0,p),dr=(1+cRole(p).drib)*cIQx(p,"c"),u0=cU(t,p.x),gd=cmNorm({x:cGX(t)-p.x,y:CFD.GC-p.y}),away=Math.sign((p.x-q0.x)*-gd.y+(p.y-q0.y)*gd.x)||1;
        if(od>40&&od<112&&cm>.45&&M_r()<(.35+dr*.5)*[.7,1,1.3][T.crea??1])opts.push({sc:.8+cm*.5+(p.st.dri-q0.st.tac)/120+[-.5,0,.3][cPI(p,"dr",1)]+noise(),go:()=>cmSkill(p,{x:gd.x*.6-gd.y*away*.8,y:gd.y*.6+gd.x*away*.8})});
        else if(od>60&&od<150&&cm<.3&&Math.hypot(p.vx,p.vy)>170&&M_r()<.06+dr*.14)opts.push({sc:.5+(p.st.dri-60)/150+noise(),go:()=>{br.hold=M.clock+.35;br.dir=gd;br.fast=false}});
        const last=!M.ps.some(z=>z.t!==t&&!z.gk&&!z.red&&z!==q0&&cU(t,z.x)>cU(t,q0.x)-.02),room=cDist(q0,{x:cGX(t),y:CFD.GC})>480;
        if(last&&room&&od>115&&od<190&&u0>.4&&p.st.pac>=q0.st.pac-3&&Math.abs(q0.y-p.y)>30&&M_r()<.3+dr*.3)opts.push({sc:.7+(p.st.pac-q0.st.pac)/40+[-.5,0,.3][cPI(p,"dr",1)]+noise(),go:()=>{const sd=Math.sign(p.y-q0.y)||1;cmSkill(p,{x:gd.x,y:gd.y+sd*.35})}})}
      if(OO){for(let i=opts.length-1;i>=0;i--){const o=opts[i];if(o.oo)continue;const q=o.bp&&o.bp.q;if(q&&o.bp.k!=="l"&&cDist(q,GA)<cDist(p,GA)-90&&cmOpen(t,q)>140&&cm1v1(q)){o.sc+=2.4;continue}opts.splice(i,1)}}
      if(M.clock-(br.won??-9)<1.6&&M.clock-(br.got??-9)<.9&&!(cU(t,p.x)<.2&&pres.length)){for(const o of opts){const k=o.bp&&o.bp.k;if(o.cl)o.sc-=1.1;else if((k==="t"||k==="l")&&!o.bp.killer)o.sc-=1.2}}
       if(M.clock-(br.won??-9)<.12+(1-cIQx(p,"r"))*.2&&!(cU(t,p.x)<.2&&pres.length)){br.dc=M.clock+.05}else{opts.sort((a,c)=>c.sc-a.sc);opts[0].go();if(B.own!==p)return}}
    let ax=br.dir.x,ay=br.dir.y;for(const q of pres){const dx=q.x-p.x,dy=q.y-p.y,dd=Math.hypot(dx,dy);if((dx*ax+dy*ay)/dd>.3){const sd=(dx*ay-dy*ax)>0?1:-1;const nx=ax+ay*sd*.7,ny=ay-ax*sd*.7;ax=nx;ay=ny}}
    let n=cmNorm({x:ax,y:ay});if(cU(t,p.x)<.45&&n.x*sg<-.1)n=cmNorm({x:sg*.1,y:Math.sign(n.y||(CFD.GC-p.y))||1});go(p.x+n.x*120,p.y+n.y*120,2,!!br.fast&&(cU(t,p.x)<.8||M.clock-(br.oo||-9)<.6),1);if(M.clock<(br.hold||0)){p.ix*=.35;p.iy*=.35;const nr=pres[0];if(nr)p.dir=cmNorm({x:p.x-nr.x,y:p.y-nr.y})}else if(!br.fast){p.ix*=.9;p.iy*=.9}return}
  const V=cmSpeed(p),mates=cmField(t),opp=cmField(1-t);
  // ===== loose ball: first one there =====
  const BP=cmBallPath(),eta=(q,s)=>{const zc=50+cRamp(q.st.hea,35,85)*22,tau=cTau(q);for(const b of BP){if(b.z>zc)continue;const dd=Math.hypot(b.x-q.x,b.y-q.y);if(dd<=28)return b.t;const tt=Math.max(0,b.t-.08);if(dd>s*tt+28)continue;const va=Math.max(0,(q.vx*(b.x-q.x)+q.vy*(b.y-q.y))/dd);if(dd<=s*tt-(s-Math.min(va,s))*tau*(1-Math.exp(-tt/tau))+28)return b.t}const L=BP[BP.length-1];return L.t+.1+cDist(q,L)/s},bpAt=k=>{let b=BP[0];for(const c of BP){if(c.t>k)break;b=c}return b};
  let first=null,fe=1e9,oe=1e9,fr=1e9;if(!own&&!B.held){
    // who gets there first is the same answer for every player of a team in this frame: work it out once per team
    const ck=M.clock+"|"+B.kickId+"|"+t,EC=M._etaC||(M._etaC={});let hit=EC[t];if(!hit||hit.k!==ck){first=null;fe=1e9;oe=1e9;fr=1e9;
    for(const q of mates){let e=eta(q,cmSpeed(q));const e0=e;if(q.human)e=cmHumanOn(q,B,70)?e*.9:e+.6;if(q===B.to)e*=.6;if(M.kick&&M.kick.by===q&&M.kick.kind!=="x"&&M.clock-M.kick.t<.9)e+=5;if(e<fe-.02||(Math.abs(e-fe)<=.02&&q.id<first.id)){fe=e;first=q;fr=e0}}for(const q of opp)oe=Math.min(oe,eta(q,cmSpeed(q)));
    hit=EC[t]={k:ck,first,fe,fr,oe}}else{first=hit.first;fe=hit.fe;fr=hit.fr;oe=hit.oe}
    if(first===p){br.mode="chase";if(M.kick&&M.kick.by.t!==t&&M.kick.kind==="l"&&M.clock-M.kick.t<cReact(p)+.04){face(B.x,B.y);p.ix=p.iy=0;return}const P=B.plan;if(P&&P.to===p&&cIQx(p,"a")>.5+.35*(P.rr??(P.rr=M_r()))&&cDist(p,B)>70){br.mode="run-on";
        // run onto it: the furthest point on the ball's path he can still reach in time at full speed, before any defender can
        const full=cmSpeed(p)*1.3;let tg=null,tta=0;for(const b of BP){if(b.z>40||b.t<.1)continue;if((b.x-p.x)*sg<-12)continue;const ta=cDist(p,b)/full+.1;if(ta>b.t+.04)continue;tg=b;tta=ta;break}
        if(tg){const dx=tg.x-p.x,dy=tg.y-p.y,dl=Math.hypot(dx,dy)||1,rem=Math.max(.05,tg.t-M.clock*0),k2=dl<30?.6:clamp(tta/Math.max(.1,tg.t)+.25,.55,1);p.ix=dx/dl*k2;p.iy=dy/dl*k2;p.spr=k2>.8;face(B.x,B.y);return}}
      const b=bpAt(Math.min(fr,2.4));go(b.x,b.y,2,fr>.4,1);face(B.x,B.y);return}}
  if(br.read&&M.clock<br.read.until&&!own&&!B.held&&M.kick&&M.kick.by.t!==t){go(br.read.x,br.read.y,4,true,1);face(B.x,B.y);return}
  // a cross in the air: once a defender has picked it up he stops just marking and attacks the spot where it drops into heading range
  if(!own&&!B.held&&M.kick&&M.kick.kind==="c"&&M.kick.by.t!==t&&M.clock-M.kick.t>cReact(p)&&B.z>0){const rz=55+cS(p.st.hea)*42+cS(p.st.str)*8;let drop=null,pz=1e9;
    for(const b of BP){if(b.t>.1&&b.z<pz&&b.z<=rz){drop=b;break}pz=b.z}
    if(drop&&cDist(p,drop)<300){const near=mates.filter(q=>cDist(q,drop)<300).sort((a,c)=>cDist(a,drop)-cDist(c,drop)),ix=near.indexOf(p);if(ix>-1&&ix<2){br.mode="cross-d";go(drop.x,drop.y,6,true,1);face(B.x,B.y);return}}}
  const attack=B.held?B.held.t===t:own?ownT===t:(fe<oe-.3&&cU(t,B.x)>.45)||(M.possTeam===t&&fe<oe&&M.clock-(M.possT0||0)>.5);
  if(attack){br.mode="support";
    // ===== support: open space near my slot, a clear lane from the ball =====
    const car=own||B;
    if(br.run&&(M.clock>br.run.until||(own?own.t!==t:!(M.kick&&M.kick.by.t===t&&M.clock-M.kick.t<1.6)))){br.run=null;br.runCd=M.clock+1.5}
    const koS=M.koKick!=null?M.clock-M.koKick:9;
    // attack the box: a team-mate on the ball wide near their byline — who goes in is each man's own call: his role's appetite for the box,
    // his run instruction and the team's, whether he can get there in time, how tired he is, the score; the rest-defence men never go.
    // Those who go fill the near post, the cut-back spot and the far post (in that order); one more on the edge picks up the second ball
    if(own&&own.t===t&&own!==p&&!own.gk&&M.phase==="play"){const gx=cGX(t),ax=Math.abs(own.x-gx),ay=Math.abs(own.y-CFD.GC);
      if(ax<CFD.BOXD+320&&ay>CFD.GH*.55){const BX=M.boxC||(M.boxC={}),key=M.clock+"|"+t;let A=BX[t];
        if(!A||A.k!==key){const sd=Math.sign(own.y-CFD.GC)||1,sg2=cSg(t),RS=cmRest(t),gd=M.score[t]-M.score[1-t],late=clamp((M.clock-CFD.DUR*.6)/(CFD.DUR*.4),0,1),
            S=[{x:gx-sg2*60,y:CFD.GC+sd*CFD.GH*.3},{x:gx-sg2*230,y:CFD.GC+sd*CFD.GH*.05},{x:gx-sg2*90,y:CFD.GC-sd*CFD.GH*.55}],E={x:gx-sg2*(CFD.BOXD+90),y:CFD.GC-sd*50},go2=[],edge=[];
          for(const q of mates){if(q===own||q.red||q.gk||q.human||RS.has(q)||cU(t,q.x)<.45)continue;
            const Rl=cRole(q),base={fw:.95,am:.75,wg:.6,cm:.35}[q.pos]??.1,ru=[0,-.3,0,.3][(q.pi&&q.pi.ru)|0],far=Math.sign(q.y-CFD.GC)===-sd&&q.pos==="wg"?.25:0,
              eta=Math.min(...S.map(z=>cDist(q,z)))/cmSpeed(q),hs=((q.id*7919+Math.floor((M.possT0||0)*10))%97)/97-.5,
              a=base+Rl.box*.3+[-.2,0,.2][T.runs??1]+ru+far+(gd<0?.25*late:gd>0?-.2*late:0)-cFat(q)*.5-Math.max(0,eta-1.5)*.35+hs*.3;
            if(a>.6)go2.push([q,a]);else if(a>.3)edge.push([q,a])}
          const as={};for(const sp of S){let bq=null,bd=1e9;for(const [q] of go2){if(as[q.id])continue;const d=cDist(q,sp);if(d<bd){bd=d;bq=q}}if(bq)as[bq.id]=sp}
          if(ax<CFD.BOXD+60){const e=edge.concat(go2.filter(([q])=>!as[q.id])).sort((x,y)=>cDist(x[0],E)-cDist(y[0],E))[0];if(e)as[e[0].id]=E}
          A=BX[t]={k:key,as}}
        const sp=A.as[p.id];if(sp){br.mode="box";const lead=cDist(p,sp)>140;go(sp.x,sp.y,10,lead,1);face(own.x,own.y);return}}}
    // counter support: the nearest man behind the ball breaks past it into the other channel, so the carrier isn't alone when he gets there
    // counter: the moment we win it in our half with "즉시 전진", the two furthest-forward men break for the grass behind their line at once
    if(!br.run&&koS>5&&own&&own.t===t&&own!==p&&!own.gk&&(T.trans|0)===2&&M.possTeam===t&&M.clock-(M.possT0||0)<1.2&&cU(t,own.x)<.6&&!cmRest(t).has(p)&&!cmIsOff(p)){
      const bk=M.brkC||(M.brkC={});if(bk.k!==M.possT0+"|"+t){bk.k=M.possT0+"|"+t;bk.ids=mates.filter(q=>q!==own&&!q.red&&!cmRest(t).has(q)).sort((x,y)=>cU(t,y.x)-cU(t,x.x)).slice(0,2).map(q=>q.id)}
      if(bk.ids.includes(p.id)){const line=M.ps.filter(q=>q.t!==t&&!q.red).map(q=>cU(t,q.x)).sort((x,y)=>y-x)[1]||.7,tu=clamp(Math.max(line+.05,cU(t,p.x)+.18),.45,.88),wide=Math.abs(p.y-CFD.GC)>CFD.HH*.45;
        const ty=wide?clamp(CFD.GC+Math.sign(p.y-CFD.GC)*CFD.HH*.6,CFD.Y0+90,CFD.Y1-90):clamp(cmGapY(t,line,p.y),CFD.Y0+90,CFD.Y1-90);br.run={x:cX(t,tu),y:ty,until:M.clock+2.6};if(M.rec)cmLog("run",{p:p.id,tm:t,kind:"break",x:Math.round(p.x),y:Math.round(p.y)});M.run={p,t:M.clock}}}
    if(!br.run&&koS>5&&own&&own.t===t&&own!==p&&!own.gk&&p.cr&&M.possTeam===t&&M.clock-(M.possT0||0)<2.5&&!cmRest(t).has(p)&&cU(t,p.x)<cU(t,own.x)+(p.pos==="wg"?.15:.03)&&cU(t,own.x)<.7&&cDist(p,own)<(p.pos==="wg"?420:330)){
      const bu=cU(t,own.x),back=M.ps.filter(q=>q.t!==t&&!q.gk&&!q.red&&cU(t,q.x)>bu).length,beh=mates.filter(q=>q!==own&&q.cr&&!cmRest(t).has(q)&&cU(t,q.x)<bu+(q.pos==="wg"?.15:.03)&&cDist(q,own)<(q.pos==="wg"?420:330)).sort((a,c)=>cDist(a,own)-cDist(c,own))[0];
      if(beh===p&&back<=3&&M_r()<dt*3*[.6,1,1.4][T.trans|0]*(.5+cRole(p).run)*(.6+cIQx(p,"a")*.6)){const sd=Math.sign(own.y-CFD.GC)||1,ty=p.pos==="wg"?clamp(CFD.GC+(Math.sign(p.y-CFD.GC)||-sd)*CFD.HH*.62,CFD.Y0+90,CFD.Y1-90):clamp(own.y-sd*280,CFD.Y0+90,CFD.Y1-90);br.run={x:cX(t,Math.min(.86,bu+.22)),y:ty,until:M.clock+2.2};cmLog("run",{p:p.id,tm:t,kind:"support",x:Math.round(p.x),y:Math.round(p.y)});M.run={p,t:M.clock}}}
    if(!br.run&&koS>5&&own&&own!==p&&p.ab!=="DM"&&!cmRest(t).has(p)&&M.clock>(br.runCd||0)&&cRole(p).run>.05&&cDist(p,own)<1000&&!cmIsOff(p)){
      const defs=M.ps.filter(q=>q.t!==t).map(q=>cU(t,q.x)).sort((a,c)=>c-a),line=defs[1]||0,u=cU(t,p.x),fresh=M.possTeam===t&&M.clock-(M.possT0||0)<3,quarter=(p.pos==="fw"||p.pos==="wg"||p.pos==="am")&&cU(t,own.x)<.62&&(own.st.vis+own.st.lpa)/2>50&&!M.ps.some(q=>q.t!==t&&!q.gk&&cDist(q,own)<150),eager=(quarter?1+1.2*cRamp((own.st.vis+own.st.lpa)/2,50,88):1)*(.3+cRole(p).run)*[.3,1,1.7][cPI(p,"ru",T.runs)|0]*(1+T.tempo*.15)*(fresh?(T.trans===2?3:T.trans===0?0:1):1);
      // the run goes when the passer can actually play it: he has time on the ball and is facing forward (a run made while he's
      // hunted down or facing his own goal just takes the runner out of the game). and it starts onside.
      const ready=!M.ps.some(q=>q.t!==t&&!q.gk&&!q.red&&cDist(q,own)<130)&&(own.dir.x*sg>.2||Math.hypot(own.vx,own.vy)<60)?1.8:.45,onside=u<=line+.004;
      if(onside&&line-u<.1&&line<.9&&M_r()<dt*.55*eager*ready){
        // aim at the channel between two men on their line (full-back / centre-back): wide men come inside on a diagonal, a striker
        // goes straight when the ball is wide and across when it's central
        const gy=cmGapY(t,line,p.y);
        const ty=clamp(p.pos==="wg"&&p.var!=="cut"?p.y+(gy-p.y)*.6:gy,CFD.Y0+80,CFD.Y1-80);br.run={x:cX(t,Math.min(.93,line+.17)),y:ty,until:M.clock+1.5};cmLog("run",{p:p.id,tm:t,kind:fresh?"trans":"line",x:Math.round(p.x),y:Math.round(p.y)});M.run={p,t:M.clock,lv:M.clock+Math.max(0,(line-u)*CFD.L-15)/(cmSpeed(p)*1.1)};if(own.br&&!own.human)own.br.dc=Math.min(own.br.dc||0,M.clock+clamp((M.run.lv-M.clock)*.85,.08,.7))}}
    if(M.screen&&M.screen.s===p.id){cmScreener(p);return}
    if(br.run){go(br.run.x,br.run.y,10,true,1);return}
    if(own&&own!==p&&cU(t,own.x)>.64&&Math.abs(own.y-CFD.GC)>CFD.BOXH*.6&&cRole(p).box>0){const rk=mates.filter(q=>q!==own&&cRole(q).box>0&&!cmRest(t).has(q)).sort((a,c)=>(cRole(c).box-cRole(a).box)||(a.id-c.id)),i=rk.indexOf(p);
      if(i>=0&&i<[1,2,3][T.cross|0]){const sp=cmBoxSpots(t,own.y)[i];/* how many attack the box when it goes wide: the crossing instruction */go(sp.x,sp.y,12,cDist(p,sp)>100);face(B.x,B.y);return}}
    // somebody has to stretch them: our furthest-forward striker lives on the last defender's shoulder (just onside) in a channel,
    // which pins their line back and keeps a run in behind always one step away
    const upTop=q=>cRotOn(q)?q.rot.bu>=.7:(q.pos==="fw"||cmFrontFill(t).has(q));
    if(own&&own.t===t&&!own.gk&&koS>5&&upTop(p)&&cU(t,own.x)>.3&&cU(t,own.x)<.8){const pvX=T.pivot?cmPivot(t):null,fw1=mates.filter(q=>upTop(q)&&q!==own&&q!==pvX).sort((a,c)=>cU(t,c.x)-cU(t,a.x))[0];
      if(fw1===p){const line=M.ps.filter(q=>q.t!==t&&!q.red).map(q=>cU(t,q.x)).sort((a,c)=>c-a)[1]||1;if(line<.93){const sx=cX(t,line-.025),sy=clamp(cmGapY(t,line,p.y),CFD.Y0+90,CFD.Y1-90);go(sx,sy,16,cDist(p,{x:sx,y:sy})>300);face(B.x,B.y);return}}}
    // between their lines in a half-space: the defender can't step out without leaving a hole, the midfielder is behind him
    const fdW=[0,-.3,.5,1][(p.pi&&p.pi.fd)|0]||0;// how hard he works to get on the ball (ace shows for it, a 'less' man stays out of the way)
    const hsB=(()=>{if(!(p.pos==="cm"||p.pos==="am"))return()=>0;const us=opp.map(q=>cU(t,q.x)).sort((a,c)=>c-a),dl=us[0]||1,ml=us.length>3?us[3]:dl-.2;if(dl-ml<.06)return()=>0;
      return c=>{const u=cU(t,c.x),ay=Math.abs(c.y-CFD.GC);return u>ml+.02&&u<dl-.03&&ay>CFD.HH*.18&&ay<CFD.HH*.6?.2*(.6+cIQx(p,"a")*.6):0}})();
    if(!br.spot||M.clock>(br.spotT||0)){br.spotT=M.clock+.9+M_r()*.5;const a=cmAnchor(p,"atk"),others=mates.filter(q=>q!==p&&q!==own);let bs=-1e9,best=a;
      for(let i=0;i<14;i++){const c=i?cIn(a.x+(M_r()-.5)*420,a.y+(M_r()-.5)*420):a;const lane=cmLane(t,car,c),open=cmOpen(t,c),dc=cDist(c,car);let sp=420;for(const o2 of others)sp=Math.min(sp,cDist(o2,c));
        const sc=Math.min(open,260)/260*.8+Math.min(lane,130)/130*.6+clamp(((c.x-car.x)*sg)/400,-.5,1)*.75+(sp<340?-(340-sp)/340*1.1:0)+Math.min(sp,440)/440*.3-cDist(c,a)/420*.6-(dc<260?.8:0)-(dc>700?.5:0)+(T.chan===2?Math.abs(c.y-CFD.GC)/CFD.HH*.45:T.chan===0&&cU(t,c.x)>.55?(1-Math.abs(c.y-CFD.GC)/CFD.HH)*.3:0)+(T.pas===0&&dc<380?.2:0)+((T.width??1)===2?Math.abs(c.y-CFD.GC)/CFD.HH*.75:(T.width??1)===0?-Math.abs(c.y-CFD.GC)/CFD.HH*.4:0)+hsB(c)+(fdW?(Math.min(lane,130)/130*.45+Math.min(open,260)/260*.35-(dc>520?.3:0))*fdW:0);
        if(sc>bs){bs=sc;best=c}}if(koS<5){const cap=.42+koS*.035;if(cU(t,best.x)>cap)best={x:cX(t,cap),y:best.y}}br.spot=best}
    go(br.spot.x,br.spot.y,22,cDist(p,br.spot)>260);face(B.x,B.y);return}
  // ===== defend: one presses goal-side, the rest mark goal-side / hold the zone =====
  const car=own||B,G0={x:cOX(t),y:CFD.GC};
  // the pressing order is one list for the whole team this frame
  const ok2=M.clock+"|"+t+"|"+(own?own.id:"b"+B.x+","+B.y),OC=M._ordC||(M._ordC={});let ord;if(OC[t]&&OC[t].k===ok2)ord=OC[t].v;else{
  ord=mates.filter(q=>cmHumanOn(q,car,110)).map(q=>({q,d:cDist(q,car)-(((q.x-car.x)*-sg)>0?50:0)-cRole(q).press*70-[0,-90,90][((q.pi&&q.pi.cd)|0)]+(q.pos==="df"&&cU(t,car.x)>(q.var==="sweep"?.4:.5)?400:0)})).sort((a,c)=>a.d-c.d).map(x=>x.q);{let dfs=0;const main=[],tail=[];for(const q of ord){if(q.pos==="df"){if(dfs++>=1){tail.push(q);continue}}main.push(q)}ord.length=0;ord.push(...main,...tail)}
  OC[t]={k:ok2,v:ord}}
  const MM=T.mark===2&&M.possTeam!==t?cmManAssign(t):null;if(MM&&own){const mk=+Object.keys(MM.map).find(k=>MM.map[k]===own.id);const q=mates.find(x=>x.id===mk);if(q){ord=[q].concat(ord.filter(x=>x!==q))}}
  // just lost it? counter-press (swarm the ball for ~3 s) or drop straight back into shape
  const lostT=M.possTeam!==t?M.clock-(M.possT0||0):9,cp=((p.pi&&p.pi.gp)|0)?(((p.pi&&p.pi.gp)|0)===1?2:0):(T.cpress??1),gp=lostT<3&&cp===2,retreat=lostT<3.5&&cp===0;br.retreat=retreat;
  const cu0=cU(t,car.x),dbl=T.dbl==null?1:T.dbl,wideC=Math.abs(car.y-CFD.GC)>CFD.HH*.68,pressN=gp?2:dbl===0?1:dbl===2?(cu0<.62||wideC||T.press===2?2:1):(T.press===2||cu0<.33?2:1),rank=ord.indexOf(p),cu=cu0,
    pressOn=own&&cu0<.3&&wideC&&T.xdef===1&&!(G0&&cDist(car,G0)<CFD.BOXD)?false:MM?true:retreat?cu<.33:gp||cu<[.45,.68,1.01][T.press|0]||(T.press>0&&M.possTeam!==t&&M.clock-(M.possT0||0)>6&&cu<.8);br.gp=gp;
  // 전술적 파울: a counter is on and we're outnumbered — the nearest chaser drags him down (yellow, unless it's a clear chance)
  if(T.foul&&own&&!p.yc&&lostT<5&&cu0>.3&&cu0<.68&&M.clock>(T.tfoulCd||0)&&cDist(p,own)<62&&p===mates.filter(q=>!q.gk).sort((a,c)=>cDist(a,own)-cDist(c,own))[0]){const ov=Math.hypot(own.vx,own.vy),tg=-(own.vx*sg)>60;
    if(ov>170&&tg){const ahead=opp.filter(q=>q!==own&&cU(t,q.x)<cu0+.04).length,back=mates.filter(q=>!q.gk&&cU(t,q.x)<cu0-.02).length;if(back<=ahead&&M_r()<dt*4){T.tfoulCd=M.clock+25;cmFoul(p,own,"전술적 파울");return}}}
  // offside trap: the moment they play it backwards, the back line steps out together (a poor reader misses the cue)
  if(T.trap&&p.pos==="df"&&M.kick&&M.kick.by.t!==t&&M.clock-M.kick.t<.2&&B.vx*sg>80&&br.trapK!==M.kick.t){br.trapK=M.kick.t;if(M_r()<.3+cIQx(p,"d")*.7){br.trapT=M.clock+.9;br.trapU=Math.min(1/3+.04,cU(t,p.x)+.09)}}
    if(rank===2&&(T.press===2||gp)&&own&&pressOn&&cu>.4){br.mode="trap";const near=opp.filter(q=>q!==own).sort((a,c)=>cDist(a,car)-cDist(c,car))[1];if(near){go(car.x+(near.x-car.x)*.45,car.y+(near.y-car.y)*.45,10,true,1);face(B.x,B.y);return}}
  if(rank===0&&pressOn||(rank===1&&(pressN===2||(dbl>0&&T.press===0&&cu0<.4))&&own&&pressOn)){br.mode="press"+rank;
    // 협력 수비 (aggressive): the second man closes the escape side while the first engages, and both go for the ball
    if(rank===1&&dbl===2){const p0=ord[0],eng=p0&&cDist(p0,car)<95;const gl=cDist(car,G0)||1,gx=(G0.x-car.x)/gl,gy=(G0.y-car.y)/gl;let sd=p0?-(Math.sign((p0.x-car.x)*-gy+(p0.y-car.y)*gx)||1):1;if(wideC)sd=Math.sign(car.y-CFD.GC)*Math.sign(gx||1)*-1||sd;
      const tx=car.x+gx*(eng?20:50)-gy*sd*(eng?38:60),ty=car.y+gy*(eng?20:50)+gx*sd*(eng?38:60);br.mode="double";go(tx,ty,6,true,1);face(B.x,B.y);
      if(eng&&cDist(p,car)<100){if(!M.dbl||M.dbl.car!==car){M.dbl={car,tm:t,t0:M.clock,a:p0.id,b:p.id};cmLog("combo",{kind:"double",res:"try",p:p.id,with:p0.id,vs:car.id,tm:t,x:Math.round(car.x),y:Math.round(car.y)});if(typeof popup==="function")popup(p.x,p.y-90,"협력 수비","#6fb7ff")}
        if(cDist(p,car)<72&&M.clock>(br.tk||0)&&M_r()<dt*2.4){br.tk=M.clock+.7;cmTackleAuto(p)}}return}
    if(rank===1&&cu<.4){const gl=cDist(car,G0)||1,gx=(G0.x-car.x)/gl,gy=(G0.y-car.y)/gl,sd=Math.sign((p.x-car.x)*-gy+(p.y-car.y)*gx)||1,cq=cmCutoff(p,car);go(cq.x+gx*55-gy*sd*45,cq.y+gy*55+gx*sd*45,8,true,1);face(B.x,B.y);{const p0=ord[0];if(p0&&cDist(p0,car)<95&&cDist(p,car)<110){br.mode="double";if(!M.dbl||M.dbl.car!==car){M.dbl={car,tm:t,t0:M.clock};cmLog("combo",{kind:"double",res:"try",p:p.id,with:p0.id,vs:car.id,tm:t,x:Math.round(car.x),y:Math.round(car.y)});if(typeof popup==="function")popup(p.x,p.y-90,"협력 수비","#6fb7ff")}}}if(cDist(p,car)<72&&M.clock>(br.tk||0)&&M_r()<dt*2.2){br.tk=M.clock+.7;cmTackleAuto(p)}return}
    if(rank===1){const near=opp.filter(q=>q!==own).sort((a,c)=>cDist(a,car)-cDist(c,car))[0];if(near){go(car.x+(near.x-car.x)*.5,car.y+(near.y-car.y)*.5,10,true);face(B.x,B.y);return}}
    const gl=cDist(car,G0)||1,gs={x:(G0.x-car.x)/gl,y:(G0.y-car.y)/gl},cp=cDist(p,car)>90?cmCutoff(p,car):car,fo=(T.fin===1?-30:0)*(Math.sign(CFD.GC-car.y)||1),side={x:cp.x+gs.x*50,y:cp.y+gs.y*50+fo},dd=cDist(p,car);
    // contain: a dribbler running at us gets a cushion and a backpedal (match his speed, show him wide), not a flat-footed lunge;
    // if he's already past me, recover goal-side instead of chasing his heels
    if(own&&rank===0){const cv=Math.hypot(car.vx,car.vy),toward=cv>1?(car.vx*gs.x+car.vy*gs.y)/cv:0,goalSide=((p.x-car.x)*gs.x+(p.y-car.y)*gs.y)>-10,inBox=gl<CFD.BOXD+60,cover=mates.some(q=>q!==p&&((q.x-car.x)*gs.x+(q.y-car.y)*gs.y)>0&&cDist(q,car)<170);
      if(!goalSide&&cv>120){br.mode="recover";const k=Math.min(gl-20,140+cv*.35);go(car.x+gs.x*k,car.y+gs.y*k,6,true,1);p.spr=true;face(car.x,car.y);
        {const bh=((p.x-own.x)*own.dir.x+(p.y-own.y)*own.dir.y)/(dd||1)<-.35;if(dd<70&&!bh&&M.clock>(br.tk||0)&&M_r()<dt*[.55,1,1.6][cPI(p,"tk",CM.teams[p.t].tac.tkl??1)]*(1.6+p.st.tac/80)){br.tk=M.clock+.8;cmTackleAuto(p)}}return}
      if(cv>170&&toward>.35&&!inBox&&!cover&&gl>CFD.BOXD+160){br.mode="contain";const c=clamp(70+cv*.22,75,150),wy=Math.sign(car.y-CFD.GC)||1,tx=car.x+gs.x*c+car.vx*.3-gs.y*0,ty=car.y+gs.y*c+car.vy*.3+wy*12+fo;go(tx,ty,4,true,1);p.spr=cv>230;face(car.x,car.y);
        if(M.clock-(br.ctL??-9)>.3)br.ctT=M.clock;br.ctL=M.clock;// how long I've been backing off this run
        if(dd<78&&M.clock>(br.tk||0)&&(cv<cmSpeed(car)*.9||M.ball.own===car&&cDist(M.ball,car)>22||M.clock-br.ctT>1.1||gl<CFD.BOXD+320)&&M_r()<dt*[.55,1,1.6][cPI(p,"tk",CM.teams[p.t].tac.tkl??1)]*(2.5+p.st.tac/50)*(cDist(M.ball,car)>40?1.5:1.05-cIQx(p,"d")*.8)){br.tk=M.clock+.7;cmTackleAuto(p)}return}}
    if(dd>120||!own){br.jk=0;go(side.x,side.y,6,dd>110,1);face(car.x,car.y);return}
    if(!br.jk)br.jk=M.clock+[1.5,1,.6][cPI(p,"tk",CM.teams[p.t].tac.tkl??1)]*(own&&Math.hypot(own.vx,own.vy)>220&&cu<.6?.05:1)*(.75-p.st.tac/400)*(.6+M_r()*.8)*(cU(t,car.x)<.33?.4:1)*[1.4,1,.6][T.press|0]*(br.gp?.45:1)*(own&&own.br&&M.clock-(own.br.got??-9)<.4?.15:1);/* he is still taking his touch: that is the moment to go in, not to jockey */
    {const cd=own.dir,rx=p.x-own.x,ry=p.y-own.y,lon=rx*cd.x+ry*cd.y,lat=-rx*cd.y+ry*cd.x;// stuck on his back: come round to his shoulder (that's where you can get a foot in), don't trail him
      if(lon<-8&&dd<110){const sd=Math.sign(lat)||1;go(own.x+cd.x*22-cd.y*sd*30,own.y+cd.y*22+cd.x*sd*30,4,true,1);p.spr=true;face(B.x,B.y)}
      else if(M.clock<br.jk){go(side.x,side.y,6);face(B.x,B.y)}else{go(B.x,B.y,1,false,1);face(B.x,B.y);if(M.clock-br.jk>1.6)br.jk=0}}
    const behind=((p.x-own.x)*own.dir.x+(p.y-own.y)*own.dir.y)/(dd||1)<-.35,loose=cDist(B,own)>40,pat=loose?1.5:1.05-cIQx(p,"d")*.8;if(dd<72&&!behind&&M.clock>=br.jk&&M.clock>(br.tk||0)&&M_r()<dt*[.55,1,1.6][cPI(p,"tk",CM.teams[p.t].tac.tkl??1)]*(2+p.st.tac/60)*pat*(own.br&&M.clock-(own.br.got??-9)<.45?2.2:1)*[.7,1,1.15][T.press|0]*(cu<.33?1.8:1)){br.tk=M.clock+[1.1,.8,.5][T.press|0]+M_r()*.6;cmTackleAuto(p)}
    else if(!behind&&dd>85&&dd<160&&M.clock>(br.tk||0)&&Math.hypot(p.vx,p.vy)>150&&!(Math.abs(p.x-cOX(t))<CFD.BOXD&&Math.abs(p.y-CFD.GC)<CFD.BOXH)&&M_r()<dt*(.15+p.st.tac/400)*cRamp(p.st.tac,25,70)){br.tk=M.clock+1.6;cmTackleAuto(p)}
    return}
  if(((p.pi&&p.pi.mk)|0)&&M.possTeam!==t){const mk0=((p.pi&&p.pi.mk)|0),os=opp.filter(q=>!q.red);let tg0=null;if(mk0===1)tg0=os.find(q=>q.pi&&q.pi.fd===3)||os.slice().sort((a,c)=>(c.st.dri+c.st.sho+c.st.pac+c.st.vis)-(a.st.dri+a.st.sho+a.st.pac+a.st.vis))[0];else if(mk0===2)tg0=os.slice().sort((a,c)=>cU(t,a.x)-cU(t,c.x))[0];else tg0=os.filter(q=>q.pos==="cm"||q.pos==="am").sort((a,c)=>c.st.vis+c.st.spa-a.st.vis-a.st.spa)[0];
    if(tg0&&tg0!==own&&cU(t,tg0.x)<.72){br.mode="mark";const ms=cmSeen(p,tg0,dt),ld=Math.hypot(ms.x-tg0.x,ms.y-tg0.y)<20?.32:.12,tg=cmMarkSpot(p,{x:ms.x+tg0.vx*ld,y:ms.y+tg0.vy*ld},G0,36);go(tg.x,tg.y,6,cDist(p,tg)>80,1);face(B.x,B.y);return}}
  if(MM){if(MM.cover===p.id){br.mode="cover";const deep=Math.min(...mates.filter(q=>q!==p).map(q=>cU(t,q.x))),loose=opp.filter(q=>q!==own&&!Object.values(MM.map).includes(q.id)&&cU(t,q.x)<deep+.02).sort((a,c)=>cDist(a,G0)-cDist(c,G0))[0];
      if(loose){const ls=cmSeen(p,loose,dt);go(ls.x+(G0.x-ls.x)/(cDist(ls,G0)||1)*50,ls.y+(G0.y-ls.y)/(cDist(ls,G0)||1)*50,8,true,1)}else{const cx=cX(t,clamp(deep-.08,.06,.5));go(cx,CFD.GC+(car.y-CFD.GC)*.4,14,cDist(p,{x:cx,y:p.y})>200)}face(B.x,B.y);return}
    const man=M.ps.find(q=>q.id===MM.map[p.id]);if(man&&!man.red){br.mode="man";const ms=M.clock<(br.mmLapse||0)?{x:man.x-man.vx*.3,y:man.y-man.vy*.3}:cmSeen(p,man,dt),ld=Math.hypot(ms.x-man.x,ms.y-man.y)<20?.32:.12,ml=cDist(ms,G0)||1,bl=cDist(ms,B)||1,tg={x:ms.x+man.vx*ld+(G0.x-ms.x)/ml*30+(B.x-ms.x)/bl*16,y:ms.y+man.vy*ld+(G0.y-ms.y)/ml*30+(B.y-ms.y)/bl*16};go(tg.x,tg.y,6,cDist(p,tg)>60,1);face(B.x,B.y);return}}
  br.mode="zone";const a=cmAnchor(p,"def");let tgt=a;
  if(br.gp&&own&&cDist(p,B)<450){const tk=M.gpT||(M.gpT={});if(tk.c!==M.clock+"|"+t){tk.c=M.clock+"|"+t;tk.m={}}const q=opp.filter(o=>o!==own&&!o.gk&&cDist(o,B)<520&&!tk.m[o.id]).sort((x,y)=>cDist(x,p)-cDist(y,p))[0];
    if(q&&cDist(q,p)<300){tk.m[q.id]=1;br.mode="gp";const bl=cDist(q,B)||1,tx=q.x+(B.x-q.x)/bl*34,ty=q.y+(B.y-q.y)/bl*34;go(tx,ty,8,cDist(p,{x:tx,y:ty})>60,1);face(B.x,B.y);return}}
  // 대인 (in our half): the same one-man-each assignment as the full press (unique, a spare man behind as cover, their deepest left
  // free) - it just lets go of a man once he drifts back into his own half and holds the zone instead
  if(T.mark===1&&M.possTeam!==t){const S=cmManAssign(t);if(S.cover!==p.id){const mk=M.ps.find(q=>q.id===S.map[p.id]);if(mk&&!mk.red&&mk!==own&&cU(t,mk.x)<((T.press??1)===0?.32:T.line===0?.5:T.line===2?.7:.62)){br.mode="mark";const ms=M.clock<(br.mmLapse||0)?{x:mk.x-mk.vx*.3,y:mk.y-mk.vy*.3}:cmSeen(p,mk,dt),lead=Math.hypot(ms.x-mk.x,ms.y-mk.y)<20?.32:.12;tgt=cmMarkSpot(p,{x:ms.x+mk.vx*lead,y:ms.y+mk.vy*lead},G0,42);go(tgt.x,tgt.y,8,cDist(p,tgt)>110,1);face(B.x,B.y);return}}}
  {const dq0=cIQx(p,"d");if(M_r()<dt*Math.pow(1-dq0,1.5)*1.6*(1+cFat(p)*2))br.watch=M.clock+.5+.8*(1-dq0)}const watch=M.clock<(br.watch||0);// ball-watching: a lapse where he forgets his man
  const bU=cU(t,B.x),zc=M.zc||(M.zc={}),zh=T.mark===3,thr=watch?null:opp.filter(q=>{if(q===own||cDist(q,a)>=(zh?150:260)||(bU<.5&&cU(t,q.x)>bU+.04))return false;const c=zc[q.id];return!(c&&c.p!==p&&c.p.t===t&&M.clock-c.t<.25&&c.d<cDist(p,q)-15)}).sort((x,y)=>cDist(x,G0)-cDist(y,G0))[0];if(thr)zc[thr.id]={p,t:M.clock,d:cDist(p,thr)};
  if(thr){const ml=cDist(thr,G0)||1;tgt=cmMarkSpot(p,thr,G0,60);tgt.x+=((car.x+(thr.x-car.x)*.6)-tgt.x)*.15;tgt.y+=((car.y+(thr.y-car.y)*.6)-tgt.y)*.15;if(zh){/* holding the zone: he blocks the man in it but never leaves his spot in the shape for him */const ox=tgt.x-a.x,oy=tgt.y-a.y,ol=Math.hypot(ox,oy);if(ol>90){tgt={x:a.x+ox/ol*90,y:a.y+oy/ol*90}}}}
  // the ball is driven to our byline: the men in the box turn to face it and backpedal toward the goal and near post to protect the
  // six-yard box - the space at the penalty spot and the edge they leave behind them is where the cut-back goes
  if(own&&own.t!==t&&cU(own.t,own.x)>.84&&Math.abs(own.y-CFD.GC)>CFD.BOXH*.35&&Math.abs(p.x-G0.x)<CFD.BOXD+60&&Math.abs(p.y-CFD.GC)<CFD.BOXH+40){const np={x:G0.x+(own.x-G0.x)*.3,y:CFD.GC+(own.y-CFD.GC)*.45},k=.35+(1-cIQx(p,"d"))*.25;tgt={x:tgt.x+(np.x-tgt.x)*k,y:tgt.y+(np.y-tgt.y)*k*.6}}
  // track a runner: an opponent sprinting at our goal near me gets matched stride for stride (momentum matters), not watched from the line
  const dq=cIQx(p,"d");if(!watch&&(p.pos==="df"||p.ab==="DM")&&opp.length){const pu=cU(t,p.x);let rn=null,rs=0;for(const q of opp){if(q===own||q.red)continue;const tv=-(q.vx*sg),sp=Math.hypot(q.vx,q.vy);if(sp<190||tv<140||cDist(q,p)>280*(.55+.45*dq)||cU(t,q.x)>pu+.14)continue;if(br.trk!==q.id){if(M_r()>dt*(1+30*dq*dq*dq))continue}const c=zc[q.id];if(c&&c.p!==p&&c.p.t===t&&M.clock-c.t<.25&&c.d<cDist(p,q)-15)continue;const sc=tv-cDist(q,p)*.5;if(sc>rs){rs=sc;rn=q}}
    if(rn){br.trk=rn.id;zc[rn.id]={p,t:M.clock,d:cDist(p,rn)};br.mode="track";const rsn=cmSeen(p,rn,dt),lag=Math.hypot(rsn.x-rn.x,rsn.y-rn.y)<20?1:.4,gl=cDist(rsn,G0)||1,tx=rsn.x+rn.vx*.35*lag+(G0.x-rsn.x)/gl*45,ty=rsn.y+rn.vy*.35*lag+(G0.y-rsn.y)/gl*45;go(tx,ty,6,true,1);p.spr=true;face(B.x,B.y);return}}
  if(p.pos==="df"&&own&&!B.plan){if(!br.le||M.clock>br.le.t)br.le={t:M.clock+2+M_r()*2,v:(M_r()-.5)*(1-dq)*.15};const fl=(T.line===0?.27:1/3+.012)+br.le.v;if(bU>fl+.05&&cU(t,tgt.x)<fl){tgt.x=cX(t,fl);br.mode="line"}}
  {if(!br.zt||M.clock-br.ztT>.15)br.zt={x:p.x,y:p.y};br.ztT=M.clock;const zt=br.zt,kz=1-Math.exp(-dt*(1.5+14*dq*dq)*(1-cFat(p)*.45));zt.x+=(tgt.x-zt.x)*kz;zt.y+=(tgt.y-zt.y)*kz;tgt={x:zt.x,y:zt.y}}
  const behindBall=bU<.6&&cU(t,p.x)>bU-.03,danger=own&&Math.hypot(own.vx,own.vy)>150&&((own.x-p.x)*-sg>0||cDist(p,own)<400);
  go(tgt.x,tgt.y,12,cDist(p,tgt)>300||behindBall&&cDist(p,tgt)>60||danger&&cDist(p,tgt)>90||br.retreat&&cDist(p,tgt)>70,behindBall||danger||br.retreat?1:0);face(B.x,B.y)}

// ---------- my player ----------
const CK={up:false,down:false,left:false,right:false,spr:false,hold:{},q:false};
function cmHuman(p,dt){const M=CM;if(M.phase==="restart"&&M.rs.taker===p&&M.rs.ready){p.ix=p.iy=0;const ax=(CK.right?1:0)-(CK.left?1:0),ay=(CK.down?1:0)-(CK.up?1:0);if(ax||ay)p.dir=cmNorm({x:ax,y:ay});return}
  if(M.phase!=="play"&&!(M.phase==="restart"))return;
  let ix=(CK.right?1:0)-(CK.left?1:0)+(CK.jx||0),iy=(CK.down?1:0)-(CK.up?1:0)+(CK.jy||0);
  // contain: A held while they have the ball → shadow them goal-side at a step's distance
  const B=M.ball,o=B.own;if(CK.hold.a&&o&&o.t!==p.t){const G0={x:cOX(p.t),y:CFD.GC},gl=cDist(o,G0)||1,tx=o.x+(G0.x-o.x)/gl*58,ty=o.y+(G0.y-o.y)/gl*58,dx=tx-p.x,dy=ty-p.y,l=Math.hypot(dx,dy);if(l>6){ix=dx/l;iy=dy/l}else ix=iy=0;p.fooled=0;p.dir=cmNorm({x:o.x-p.x,y:o.y-p.y})}
  // receiving assist: a ball played to me (or rolling right past me) pulls me onto its line, unless I'm clearly running away from it
  if(!o&&!B.held&&B.z<40&&M.phase==="play"){const sp=Math.hypot(B.vx,B.vy);if(sp>60){const ux=B.vx/sp,uy=B.vy/sp,rx=p.x-B.x,ry=p.y-B.y,along=rx*ux+ry*uy;
      if(along>-10){const cx=B.x+ux*along,cy=B.y+uy*along,off=Math.hypot(p.x-cx,p.y-cy),mine=B.to===p||(M.kick&&M.kick.by.t===p.t&&M.kick.by!==p&&off<110);
        if((mine&&off<200)||off<70){const tx=cx-p.x+ux*-10,ty=cy-p.y+uy*-10,tl=Math.hypot(tx,ty);const il=Math.hypot(ix,iy),dotIn=il>.1?(ix*tx+iy*ty)/(il*(tl||1)):0;
          const withBall=il>.1&&(ix*ux+iy*uy)/il>.5;if(withBall&&mine&&along<420){const k=clamp(along/420,.25,.7);ix*=k;iy*=k;ix+=tx/(tl||1)*.3;iy+=ty/(tl||1)*.3}
          else if(tl>6&&dotIn>-.5){const w=il<.1?1:clamp(.85-dotIn*.3,.5,.9);ix=ix*(1-w)+tx/tl*w;iy=iy*(1-w)+ty/tl*w}else if(tl<=6&&il<.1){ix=iy=0}}}}}
  p.ix=ix;p.iy=iy;p.spr=CK.spr||(CK.jm||0)>.95}
// what my aim is: the way I'm moving / facing
const cmAim=p=>{const l=Math.hypot(p.ix||0,p.iy||0);return p.human&&l>.15?{x:p.ix/l,y:p.iy/l}:p.dir};
function cmHumanTarget(p,cone){const M=CM,d=cmAim(p);let best=null,bs=-1e9;for(const q of M.ps){if(q.t!==p.t||q===p||q.gk)continue;const dx=q.x-p.x,dy=q.y-p.y,l=Math.hypot(dx,dy);if(l<60||l>1300)continue;const c=(dx*d.x+dy*d.y)/l;if(c<(cone||.3))continue;
  const sc=c*1.4-l/1500+Math.min(cmLane(p.t,p,q),140)/350+Math.min(cmOpen(p.t,q),240)/600;if(sc>bs){bs=sc;best=q}}return best}
// through-ball for the human: every runner in the aim cone, pick the best lane (wingers bursting down the line count)
function cmHumanThrough(p){const M=CM,d=cmAim(p);let best=null,bs=-1e9;for(const q of M.ps){if(q.t!==p.t||q===p||q.gk||q.red)continue;const dx=q.x-p.x,dy=q.y-p.y,l=Math.hypot(dx,dy);if(l<60||l>1300)continue;if((dx*d.x+dy*d.y)/l<.05)continue;
  const th=cmThroughFor(p,q);if(!th)continue;const tx=th.x-p.x,ty=th.y-p.y,tl=Math.hypot(tx,ty)||1,al=(tx*d.x+ty*d.y)/tl;if(al<.35)continue;const sc=th.sc+al*1.5+(Math.hypot(q.vx,q.vy)>160?.25:0);if(sc>bs){bs=sc;best=th}}return best}
// human through ball with a gauge: direction + power pick the route; the pass snaps onto a run only if your vision/passing sees it
function cmThroughCands(p){const M=CM,vis=(p.st.vis+p.st.spa)/200,C=[];for(const q of M.ps){if(q.t!==p.t||q===p||q.gk||q.red)continue;const th=cmThroughFor(p,q);if(th)C.push(th)}C.sort((a,c)=>c.sc-a.sc);return C.slice(0,1+Math.round(vis*4))}
function cmThroughPlan(p,pw,dir){const M=CM,B=M.ball,d=dir||cmAim(p);
  // the gauge only chooses WHICH of the computed through-ball routes to play (short → near runner, full → furthest); it never invents its own pass
  if(!M.thC||M.thC.p!==p||M.clock-M.thC.t>.25)M.thC={p,t:M.clock,c:cmThroughCands(p)};
  const C=M.thC.c.map(c=>{const dx=c.x-B.x,dy=c.y-B.y,L=Math.hypot(dx,dy)||1;return{c,L,ang:Math.acos(clamp((dx*d.x+dy*d.y)/L,-1,1))}});
  let pool=C.filter(o=>o.ang<.75);if(!pool.length)pool=C.filter(o=>o.ang<1.4);
  if(pool.length){pool.sort((a,b)=>a.L-b.L);const k=Math.min(pool.length-1,Math.floor(clamp(pw,0,.999)*pool.length));return Object.assign({snap:1},pool[k].c)}
  // nothing computed toward that side: fall back to the normal through ball to the team-mate in the aim cone
  const q=cmHumanTarget(p),th=q&&cmThroughFor(p,q);if(th)return Object.assign({snap:1},th);
  const D=200+pw*400;const tg=cIn(B.x+d.x*D,B.y+d.y*D);return{x:tg.x,y:tg.y,k:"t",v0:clamp(cDist(B,tg)*1.45,560,1700),q:null,snap:0}}
const cThPow=h=>clamp(h/1,.06,1);
// a button press, in context (ball / defending / teammate on the ball / loose)
function cmHumanAct(p,a,hold,oneTouch){const M=CM,B=M.ball,sg=cSg(p.t);if(p.red)return;
  if(M.phase!=="play"&&!(M.phase==="restart"&&M.rs.taker===p&&M.rs.ready))return;
  const restart=M.phase==="restart"?M.rs.type:null;
  if(B.own===p){if(a==="s"||a==="w"){const q=cmHumanTarget(p);if(q){if(a==="w"&&hold>0&&!oneTouch){const pl=cmThroughPlan(p,cThPow(hold));M.thC=null;if(CK.lob||CK.hold.a){cmPassTo(p,pl.x,pl.y,"l",pl.snap?pl.q:null,undefined,true);if(M.rec){const e=M.log[M.log.length-1];if(e&&e.type==="kick")e.lob=1}pl.snap=0;popup(p.x,p.y-90,"로빙 스루!","#6fb7ff")}else cmPassTo(p,pl.x,pl.y,pl.k,pl.q,pl.v0,pl.lob,pl.curl);if(pl.lob&&M.rec){const e=M.log[M.log.length-1];if(e&&e.type==="kick")e.lob=1}if(pl.snap)popup(p.x,p.y-90,pl.lob?"로빙 스루!":"스루!","#7be07a")}else if(a==="w"){const th=cmHumanThrough(p)||cmThroughFor(p,q);if(th){cmPassTo(p,th.x,th.y,th.k,q,th.v0,th.lob,th.curl);if(th.lob&&M.rec){const e=M.log[M.log.length-1];if(e&&e.type==="kick")e.lob=1}}else{const ld=cLead(q,1),tg=cIn(ld.x+(Math.hypot(q.vx,q.vy)<120?sg*190:0),ld.y);cmPassTo(p,tg.x,tg.y,"t",q)}}else{const tg=cIn(cLead(q,.35).x,cLead(q,.35).y);cmPassTo(p,tg.x,tg.y,"g",q);cmMaybeGive(p,q,"g",0)}}
      else if(a==="w"&&hold>0&&!oneTouch){const pl=cmThroughPlan(p,cThPow(hold));M.thC=null;if(CK.lob||CK.hold.a){cmPassTo(p,pl.x,pl.y,"l",pl.snap?pl.q:null,undefined,true);if(M.rec){const e=M.log[M.log.length-1];if(e&&e.type==="kick")e.lob=1}popup(p.x,p.y-90,"로빙 스루!","#6fb7ff")}else{cmPassTo(p,pl.x,pl.y,pl.k,pl.q,pl.v0,pl.lob,pl.curl);if(pl.snap)popup(p.x,p.y-90,"스루!","#7be07a")}}
      else{const d=cmAim(p),r=a==="w"?560:380;const tg=cIn(B.x+d.x*r,B.y+d.y*r);cmPassTo(p,tg.x,tg.y,a==="w"?"t":"g")}if(oneTouch)popup(p.x,p.y-90,"원터치!","#7be07a");return}
    if(a==="a"&&cInCrossZone(p.t,p.x,p.y)){const cr=cmCrossPlan(p);if(cr){cmCross(p,cr.x,cr.y,cr.q);return}const sp=cmBoxSpots(p.t,p.y)[2];cmCross(p,sp.x,sp.y,null);return}
    if(a==="a"){const q=cmHumanTarget(p,.2);if(q){let tg={x:q.x,y:q.y};for(let i=0;i<3;i++){const T=.55+cDist(B,tg)/1600+.12;tg=cIn(q.x+q.vx*T*.9,q.y+q.vy*T*.9)}cmPassTo(p,tg.x,tg.y,"l",q)}else{const d=cmAim(p);const tg=cIn(B.x+d.x*480,B.y+d.y*480);cmPassTo(p,tg.x,tg.y,"l")}return}
    if(a==="d"){if(restart==="ki"||restart==="ck"||restart==="gk")return;const pw=oneTouch?.75:clamp(hold/.9,.12,1),perfect=!oneTouch&&pw>=cmGreen(p)[0]&&pw<=cmGreen(p)[1];cmShoot(p,cmAim(p),pw,perfect);if(oneTouch)popup(p.x,p.y-90,"원터치!","#7be07a");return}
    return}
  // header: ball in the air right next to me
  if(!B.own&&B.z>20&&B.z<90&&cDist(p,B)<44&&(a==="s"||a==="d")){if(B.z>30){p.jmp=M.clock-.15;p.jmpH=26+cS(p.st.hea)*30}const d=a==="d"?cmNorm({x:cGX(p.t)-B.x,y:CFD.GC+(M_r()-.5)*200-B.y}):cmAim(p),v=(a==="d"?900:600)*(.7+p.st.hea/300);B.own=null;cmRelease(p,d.x*v,d.y*v,60,a==="d"?"s":"g");popup(p.x,p.y-90,"헤딩!","#fff");return}
  if(!B.own||B.held){if(!B.held){if(!(M.clock-(p.tkAnim??-9)<.6||p.s==="slide"||M.clock-(p.br.won??-9)<.4))p.queue={a,t:M.clock,hold}}return}
  if(B.own.t!==p.t){if(a==="s"||a==="d")cmTackleAuto(p);return}
  if(a==="s"){M.call={p,t:M.clock};popup(p.x,p.y-90,"패스 줘!","#fff")}else if(a==="w"){M.run={p,t:M.clock};popup(p.x,p.y-90,"침투!","#fff")}}
// the sweet spot of the shot gauge: where it sits depends on distance (closer = place it, further = hit it), how wide it is on
// composure/shooting, and it shrinks under pressure and when tired. Hitting it only *helps* (tighter error, a bit more pace).
const cmGreen=p=>{const B=CM.ball,d=Math.hypot(cGX(p.t)-B.x,CFD.GC-B.y),c=clamp(.6+d/1700*.32,.6,.9),w=Math.max(.015,.015+p.st.com/4000+p.st.sho/6000-cPressure(p)*.022-(1-clamp(p.sta,0,1))*.04);return[c-w,c+w]};
function cmSkillKey(){const M=CM,p=M&&M.me;if(!p||M.ball.own!==p||M.phase!=="play")return;
  const ax=(CK.right?1:0)-(CK.left?1:0)+(CK.jx||0),ay=(CK.down?1:0)-(CK.up?1:0)+(CK.jy||0);
  // two men on you and you push away from them → the same turn-out the bots use
  const pr=M.ps.filter(o=>o.t!==p.t&&!o.gk&&!o.red&&cDist(o,p)<110);if(pr.length>=2&&(ax||ay)){let cx=0,cy=0;for(const o of pr){cx+=o.x-p.x;cy+=o.y-p.y}if(ax*cx+ay*cy<0&&cmTurnOut(p))return}
  cmSkill(p,ax||ay?{x:ax,y:ay}:p.dir)}

// ---------- drawing ----------
function cmDrawPitch(){const {X0,X1,Y0,Y1,GY0,GY1,GD,GC,MX}=CFD;ctx.fillStyle="#2f7a3a";ctx.fillRect(-200,-200,CFD.WW+400,CFD.WH+400);
  const n=16,bw=(X1-X0)/n;for(let i=0;i<n;i++){ctx.fillStyle=i%2?"#4fb15a":"#47a653";ctx.fillRect(X0+i*bw,Y0,bw+1,Y1-Y0)}
  for(const [gx,sg] of [[X0,-1],[X1,1]]){const x=sg<0?gx-GD:gx;ctx.fillStyle="rgba(20,30,40,.45)";ctx.fillRect(x,GY0,GD,GY1-GY0);ctx.strokeStyle="rgba(255,255,255,.35)";ctx.lineWidth=1.5;ctx.beginPath();for(let yy=GY0;yy<=GY1;yy+=16){ctx.moveTo(x,yy);ctx.lineTo(x+GD,yy)}for(let xx=x;xx<=x+GD;xx+=16){ctx.moveTo(xx,GY0);ctx.lineTo(xx,GY1)}ctx.stroke()}
  ctx.strokeStyle="rgba(255,255,255,.9)";ctx.lineWidth=5;ctx.strokeRect(X0,Y0,X1-X0,Y1-Y0);ctx.beginPath();ctx.moveTo(MX,Y0);ctx.lineTo(MX,Y1);ctx.stroke();ctx.beginPath();ctx.arc(MX,GC,130,0,7);ctx.stroke();
  ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(MX,GC,7,0,7);ctx.fill();
  for(const [gx,sg] of [[X0,1],[X1,-1]]){ctx.strokeRect(sg>0?gx:gx-CFD.BOXD,GC-CFD.BOXH,CFD.BOXD,CFD.BOXH*2);ctx.strokeRect(sg>0?gx:gx-100,GC-190,100,380);ctx.beginPath();ctx.arc(gx+sg*200,GC,6,0,7);ctx.fill()}
  // the offside zone lines: final thirds
  ctx.save();ctx.setLineDash([18,14]);ctx.strokeStyle="rgba(255,214,102,.55)";ctx.lineWidth=4;for(const x of [X0+CFD.L/3,X1-CFD.L/3]){ctx.beginPath();ctx.moveTo(x,Y0);ctx.lineTo(x,Y1);ctx.stroke()}ctx.restore()}
function cmDrawGoalsTop(){for(const [gx,sg] of [[CFD.X0,-1],[CFD.X1,1]]){ctx.fillStyle="rgba(255,255,255,.16)";ctx.fillRect(sg<0?gx-CFD.GD:gx,CFD.GY0-42,CFD.GD,CFD.GH);ctx.fillStyle="#000";ctx.fillRect(gx-5,CFD.GY0-46,10,CFD.GH+8);ctx.fillStyle="#f4f4f8";ctx.fillRect(gx-3,CFD.GY0-44,6,CFD.GH+4)}}
function cmDrawBall(B){const x=B.x,y=B.y,h=B.z||0,R=CFD.BR;ctx.fillStyle="rgba(0,0,0,.3)";ctx.beginPath();ctx.ellipse(x,y+3,R*(1-Math.min(.5,h/200)),R*.42,0,0,7);ctx.fill();
  const cy=y-R-h+4;ctx.fillStyle="#000";ctx.beginPath();ctx.arc(x,cy,R+3,0,7);ctx.fill();ctx.fillStyle="#fbfbfb";ctx.beginPath();ctx.arc(x,cy,R,0,7);ctx.fill();
  ctx.save();ctx.beginPath();ctx.arc(x,cy,R,0,7);ctx.clip();ctx.fillStyle="#1b1b24";const a=B.spin||0;for(let i=0;i<5;i++){const t=a+i*1.2566;ctx.beginPath();ctx.arc(x+Math.cos(t)*R*.95,cy+Math.sin(t*1.3)*R*.6,R*.32,0,7);ctx.fill()}ctx.restore()}
function cmDrawPlayer(p,t){const M=CM,col=p.gk?p.look.color:M.teams[p.t].color,me=p===M.me,own=M.ball.own===p;
  if(own){ctx.save();ctx.translate(p.x,p.y);ctx.scale(1,.45);ctx.strokeStyle="#000";ctx.lineWidth=9;ctx.beginPath();ctx.arc(0,0,31,0,7);ctx.stroke();ctx.strokeStyle=col;ctx.lineWidth=5;ctx.stroke();ctx.restore()}
  if(me){ctx.save();ctx.translate(p.x,p.y);ctx.scale(1,.45);ctx.strokeStyle="#ffcf3d";ctx.lineWidth=4;ctx.setLineDash([8,6]);ctx.beginPath();ctx.arc(0,0,38,t*2,t*2+6.28);ctx.stroke();ctx.restore()}
  {const o=M.ball.own;if(o&&o.t!==p.t&&!p.gk&&M.clock>=(p.bt||0)&&cDist(p,o)<170&&cmCommitted(p,o)>.6){// he's diving in — the moment to go past him
    const a=Math.atan2(o.y-p.y,o.x-p.x),k=.8+.2*Math.sin(t*18);ctx.save();ctx.translate(p.x,p.y);ctx.scale(1,.45);ctx.lineCap="round";
    ctx.strokeStyle="rgba(0,0,0,.45)";ctx.lineWidth=12;ctx.beginPath();ctx.arc(0,0,40,a-1,a+1);ctx.stroke();ctx.strokeStyle="rgba(255,106,43,"+k+")";ctx.lineWidth=7;ctx.stroke();
    ctx.fillStyle="rgba(255,106,43,"+k+")";ctx.strokeStyle="rgba(0,0,0,.45)";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(Math.cos(a)*68,Math.sin(a)*68);ctx.lineTo(Math.cos(a-.3)*46,Math.sin(a-.3)*46);ctx.lineTo(Math.cos(a+.3)*46,Math.sin(a+.3)*46);ctx.closePath();ctx.stroke();ctx.fill();ctx.restore();}}
  const lay=p.gk&&(p.kst===1||p.kst===2);const c={x:p.x-PW/2,y:p.y-PH+8,f:p.dir.x>=0?1:-1,s:p.s==="tumble"||p.s==="down"?"tumble":"ok",color:col,hat:p.look.hat||0,eye:p.look.eye||0,name:"",isMe:me,
    moving:Math.hypot(p.vx,p.vy)>30||(p.gk&&p.mv>0),og:1,sp:-1,band:p.gk?undefined:M.teams[p.t].band,noLabel:true,noSh:false,peer:"c"+p.id};
  {const jt=M.clock-(p.jmp??-9);if(jt<.55){const off=Math.sin(Math.PI*jt/.55)*(p.jmpH||40);c.y-=off;c.noSh=true;ctx.save();ctx.fillStyle="rgba(0,0,0,.28)";ctx.beginPath();ctx.ellipse(p.x,p.y+2,20-off*.15,7-off*.05,0,0,7);ctx.fill();ctx.restore()}}
  ctx.save();ctx.translate(p.x,p.y);ctx.scale(CFD.S,CFD.S);ctx.translate(-p.x,-p.y);if(lay&&p.dz>35){const pr=clamp((M.clock-(p.dt0||0))/Math.max(.2,(p.dT||.4)+.15),0,1),off=Math.sin(Math.PI*pr)*Math.min(60,p.dz*.5);ctx.translate(0,-off)}if(lay){ctx.translate(p.x,p.y-PH/2);ctx.rotate((p.kdv||1)*cSg(p.t)*1.2);ctx.translate(-p.x,-(p.y-PH/2))}if(p.s==="slide"){ctx.translate(p.x,p.y-10);ctx.rotate(p.dir.x>=0?1.1:-1.1);ctx.translate(-p.x,-(p.y-10))}
  drawChar(ctx,c,t);ctx.restore();
  if(p.gk){for(const s of [-1,1]){ctx.fillStyle="#000";ctx.beginPath();ctx.arc(p.x+s*PW*.62*CFD.S,p.y-PH*.45*CFD.S,8,0,7);ctx.fill();ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(p.x+s*PW*.62*CFD.S,p.y-PH*.45*CFD.S,6,0,7);ctx.fill()}}
  if(p.offs&&p.t===M.me?.t){ctx.textAlign="center";outlined(ctx,"오프사이드",p.x,p.y-PH*CFD.S-24,"#ffb3b3",14,FONT_B,4)}}
function cmDrawLeg(p){const M=CM,ta=M.clock-(p.tkAnim||-9);if(ta>=.32)return;const d=p.tkDir||p.dir,k=1-ta/.32,px=-d.y,py=d.x;
  ctx.save();ctx.lineCap="round";ctx.strokeStyle=`rgba(255,255,255,${.75*k})`;ctx.lineWidth=4;
  for(const o of [-14,0,14]){const bx=p.x-d.x*(26+Math.abs(o)*.6)+px*o,by=p.y-18-d.y*(26+Math.abs(o)*.6)*.6+py*o*.5;ctx.beginPath();ctx.moveTo(bx,by);ctx.lineTo(bx-d.x*28*k,by-d.y*18*k);ctx.stroke()}
  ctx.fillStyle=`rgba(230,220,200,${.55*k})`;for(let i2=0;i2<3;i2++){ctx.beginPath();ctx.arc(p.x-d.x*(18+i2*10)+(i2-1)*8,p.y+2-i2*2,5+ta*20,0,7);ctx.fill()}ctx.restore()}
// name tags: text is costly to draw (glyph rasterising, worst while the camera zooms and every size is new), so each tag is drawn once
// into its own little canvas at the on-screen resolution and stamped from then on
const CM_LBL=new Map();
function cmDrawLabel(p){const M=CM,kz=1/Math.max(M.zoom||1,.7),yb=p.y-PH*CFD.S-6,me=p===M.me,tr=ctx.getTransform(),q=clamp(Math.ceil(Math.hypot(tr.a,tr.b)*kz*4)/4,1,4),
    fr=document.fonts&&document.fonts.status==="loaded"?1:0,key=(p.gk?"GK":p.ab||"")+"|"+p.pos+"|"+p.name+"|"+(me?1:0)+"|"+(p.yc?1:0)+"|"+q+"|"+fr;
  let c=CM_LBL.get(key);if(!c){if(CM_LBL.size>300)CM_LBL.clear();const W=240,H=30,oc=document.createElement("canvas");oc.width=Math.ceil(W*q);oc.height=Math.ceil(H*q);const g=oc.getContext("2d");g.scale(q,q);
    cmDrawLabel0({x:W/2,y:24+PH*CFD.S+6,gk:p.gk,ab:p.ab,pos:p.pos,name:p.name,yc:p.yc},g,me);c={cv:oc,W,H};CM_LBL.set(key,c)}
  ctx.save();ctx.translate(p.x,yb);ctx.scale(kz,kz);ctx.drawImage(c.cv,-c.W/2,-24,c.W,c.H);ctx.restore()}
function cmDrawLabel0(p,g,me){const M=CM,ab=p.gk?"GK":p.ab||CPOS[p.pos].ab,lc=C_LINECOL[p.gk?"gk":p.pos],y=p.y-PH*CFD.S-12;g.font=`14px ${FONT_D}`;const aw=g.measureText(ab).width+10;g.font=`11px ${FONT_B}`;const nm=me?p.name+" (나)":p.name,nw=g.measureText(nm).width;
    const w=aw+4+nw,x0=p.x-w/2;g.fillStyle="#000";roundRect(g,x0-1.5,y-12.5,aw+3,19,6);g.fill();g.fillStyle=lc;roundRect(g,x0,y-11,aw,16,5);g.fill();
    g.textAlign="center";g.fillStyle="#fff";g.font=`14px ${FONT_D}`;g.fillText(ab,x0+aw/2,y+2);
    g.textAlign="left";outlined(g,nm,x0+aw+4,y+2,me?"#ffcf3d":"#f4eefc",11,FONT_B,3);if(p.yc){g.fillStyle="#ffd23f";g.strokeStyle="#000";g.lineWidth=1.5;g.fillRect(x0-11,y-9,7,10);g.strokeRect(x0-11,y-9,7,10)}}
function cmRender(t){const M=CM;if(!M)return;const me=M.me,B=M.ball;
  const live=me&&!me.red,dx=live?Math.abs(me.x-B.x):0,dy=live?Math.abs(me.y-B.y):0,zT=clamp(Math.min(W/(dx+520),H/(dy+380)),.55,1),wB=live?clamp(.35+(1-zT)*.6,.35,.5):1;
  M.zoom=M.zoom||1;M.zoom+=(zT-M.zoom)*(zT<M.zoom?.08:.04);const z=M.zoom,vw=W/z,vh=H/z;
  const focus=me?{x:me.x*(1-wB)+B.x*wB,y:me.y*(1-wB)+B.y*wB}:B;M.cam=M.cam||{x:focus.x,y:focus.y};M.cam.x+=(focus.x-M.cam.x)*.12;M.cam.y+=(focus.y-M.cam.y)*.12;
  const cx=vw>=CFD.WW+120?CFD.WW/2-vw/2:clamp(M.cam.x-vw/2,-60,CFD.WW-vw+60),cy=vh>=CFD.WH+120?CFD.WH/2-vh/2:clamp(M.cam.y-vh/2,-60,CFD.WH-vh+60);
  ctx.save();ctx.fillStyle="#22602c";ctx.fillRect(0,0,W,H);ctx.scale(z,z);ctx.translate(-cx,-cy);cmDrawPitch();{const T=M.trail;if(T&&T.length>2&&M.clock-T.t<1.2){ctx.save();ctx.lineCap="round";for(let i=1;i<T.length;i++){const a=i/T.length;ctx.strokeStyle=`rgba(255,255,255,${(a*.55*(1-Math.max(0,M.clock-T.t-.6)/.6)).toFixed(3)})`;ctx.lineWidth=2+a*5;ctx.beginPath();ctx.moveTo(T[i-1].x,T[i-1].y);ctx.lineTo(T[i].x,T[i].y);ctx.stroke()}ctx.restore()}}
  // my role guide + offside line when I'm attacking in the final third
  if(me&&M.phase==="play"&&B.own!==me){const a=cmAnchor(me);ctx.save();ctx.translate(a.x,a.y);ctx.scale(1,.45);ctx.strokeStyle="rgba(255,255,255,.35)";ctx.lineWidth=3;ctx.setLineDash([6,8]);ctx.beginPath();ctx.arc(0,0,60,0,7);ctx.stroke();ctx.restore()}
  if(me&&cU(me.t,me.x)>.6){const defs=M.ps.filter(q=>q.t!==me.t).map(q=>cU(me.t,q.x)).sort((a,c)=>c-a),u=Math.max(defs[1]||0,2/3),x=cX(me.t,u);ctx.save();ctx.strokeStyle="rgba(255,90,110,.75)";ctx.lineWidth=3;ctx.setLineDash([10,8]);ctx.beginPath();ctx.moveTo(x,CFD.Y0);ctx.lineTo(x,CFD.Y1);ctx.stroke();ctx.restore()}
  const list=M.ps.filter(p=>!p.red).map(p=>({k:p.y,p}));list.push({k:B.y+(B.own&&B.own.dir.y>-.35?12:0),b:1});list.sort((a,c)=>a.k-c.k);
  for(const it of list){if(it.b)cmDrawBall(B);else cmDrawPlayer(it.p,t)}
  for(const p of M.ps)if(!p.red)cmDrawLeg(p);
  for(const p of M.ps)if(!p.red)cmDrawLabel(p);
  cmDrawGoalsTop();
  // charge ring + where the shot goes
  if(me&&CK.hold.d&&B.own===me){const pw=clamp((performance.now()-CK.hold.d)/900,0,1),g=cmGreen(me);ctx.lineWidth=8;ctx.strokeStyle="#000";ctx.beginPath();ctx.arc(me.x,me.y-24,40,-Math.PI/2,Math.PI*1.5);ctx.stroke();
    ctx.lineWidth=6;ctx.strokeStyle="rgba(123,224,122,.9)";ctx.beginPath();ctx.arc(me.x,me.y-24,40,-Math.PI/2+g[0]*Math.PI*2,-Math.PI/2+g[1]*Math.PI*2);ctx.stroke();
    ctx.lineWidth=4;ctx.strokeStyle=pw>=g[0]&&pw<=g[1]?"#7be07a":"#ffcf3d";ctx.beginPath();ctx.arc(me.x,me.y-24,40,-Math.PI/2,-Math.PI/2+pw*Math.PI*2);ctx.stroke();
    const tg=cmShotTarget(me,cmAim(me),pw);if(tg){ctx.fillStyle="#000";ctx.beginPath();ctx.arc(tg.x,tg.y,12,0,7);ctx.fill();ctx.fillStyle="#ffcf3d";ctx.beginPath();ctx.arc(tg.x,tg.y,8,0,7);ctx.fill()}}
  if(me&&CK.hold.w&&B.own===me){const pw=cThPow((performance.now()-CK.hold.w)/1000),pl=Object.assign({},cmThroughPlan(me,pw));if(CK.lob||CK.hold.a)pl.lob=1;const col=pl.lob?"#6fb7ff":pl.snap?"#7be07a":"#ffcf3d";
    ctx.lineWidth=8;ctx.strokeStyle="#000";ctx.beginPath();ctx.arc(me.x,me.y-24,40,-Math.PI/2,Math.PI*1.5);ctx.stroke();ctx.lineWidth=5;ctx.strokeStyle="#6fb7ff";ctx.beginPath();ctx.arc(me.x,me.y-24,40,-Math.PI/2,-Math.PI/2+pw*Math.PI*2);ctx.stroke();
    ctx.save();ctx.setLineDash([10,9]);ctx.lineWidth=4;ctx.strokeStyle="rgba(0,0,0,.6)";const mx=(B.x+pl.x)/2,my=(B.y+pl.y)/2-(pl.lob?cDist(B,pl)*.35:0);ctx.beginPath();ctx.moveTo(B.x,B.y);ctx.quadraticCurveTo(mx,my,pl.x,pl.y);ctx.stroke();ctx.lineWidth=2.5;ctx.strokeStyle=col;ctx.stroke();ctx.restore();
    ctx.fillStyle="#000";ctx.beginPath();ctx.arc(pl.x,pl.y,11,0,7);ctx.fill();ctx.fillStyle=col;ctx.beginPath();ctx.arc(pl.x,pl.y,7,0,7);ctx.fill();
    if(pl.snap&&pl.q){ctx.save();ctx.translate(pl.q.x,pl.q.y);ctx.scale(1,.45);ctx.strokeStyle=col;ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,0,36,0,7);ctx.stroke();ctx.restore();ctx.save();ctx.setLineDash([4,6]);ctx.strokeStyle="rgba(123,224,122,.7)";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(pl.q.x,pl.q.y);ctx.lineTo(pl.x,pl.y);ctx.stroke();ctx.restore()}}
  if(me&&B.own===me&&!CK.hold.d&&!CK.hold.w){const q=cmHumanTarget(me);if(q){ctx.save();ctx.translate(q.x,q.y);ctx.scale(1,.45);ctx.strokeStyle="rgba(255,255,255,.85)";ctx.lineWidth=3;ctx.setLineDash([6,8]);ctx.beginPath();ctx.arc(0,0,34,0,7);ctx.stroke();ctx.restore()}}
  for(const f of fx){ctx.globalAlpha=Math.max(0,1-f.t/f.life);if(f.kind==="text"){ctx.textAlign="center";outlined(ctx,f.text,f.x,f.y,f.color,26,FONT_D,5)}else{ctx.fillStyle=f.color;ctx.fillRect(f.x-3,f.y-3,6,6)}}ctx.globalAlpha=1;
  ctx.restore();cmHUD(t)}
function cmHUD(t){const M=CM,me=M.me;ctx.textAlign="center";
  const T0=M.teams[0],T1=M.teams[1],y=44;ctx.fillStyle="rgba(18,13,34,.88)";roundRect(ctx,W/2-210,y-32,420,52,18);ctx.fill();ctx.strokeStyle="#000";ctx.lineWidth=3;ctx.stroke();
  outlined(ctx,T0.name,W/2-120,y+2,cTxt(T0.color),18,FONT_B,4);outlined(ctx,`${M.score[0]} : ${M.score[1]}`,W/2,y+6,"#fff",32,FONT_D,6);outlined(ctx,T1.name,W/2+120,y+2,cTxt(T1.color),18,FONT_B,4);
  const s=Math.max(0,Math.floor(Math.min(M.clock,CFD.DUR)));outlined(ctx,`${M.half}H  ${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`,W/2,y+42,"#f4eefc",18,FONT_D,5);
  if(me){ctx.textAlign="left";ctx.fillStyle="rgba(18,13,34,.85)";roundRect(ctx,16,16,260,62,14);ctx.fill();outlined(ctx,`${me.name}  ${CPOS[me.pos].n}`,30,42,"#ffcf3d",17,FONT_B,4);
    {const r=M.rNow||6,rc=r>=7.5?"#3fd16a":r>=6.5?"#b5e05a":r>=5.5?"#ffcf3d":"#ff5a6e";ctx.fillStyle="#000";roundRect(ctx,218,22,50,26,8);ctx.fill();ctx.fillStyle=rc;roundRect(ctx,220,24,46,22,6);ctx.fill();ctx.textAlign="center";ctx.fillStyle="#1b1530";ctx.font=`17px ${FONT_D}`;ctx.fillText(r.toFixed(1),243,41);ctx.textAlign="left";
      let yy=36;for(const f of (M.rfeed||[]).slice(-3)){const age=M.clock-f.t;if(age>3.2)continue;ctx.globalAlpha=clamp(1.6-age/2,0,1);ctx.fillStyle="rgba(18,13,34,.75)";ctx.font=`13px ${FONT_B}`;const tx=`${f.d>0?"+":""}${f.d.toFixed(1)}  ${f.l}`,tw=ctx.measureText(tx).width;roundRect(ctx,284,yy-15,tw+18,21,7);ctx.fill();ctx.fillStyle=f.d>0?"#7be07a":"#ff8a9a";ctx.fillText(tx,293,yy);yy+=24;ctx.globalAlpha=1}}
    ctx.fillStyle="#000";roundRect(ctx,30,54,232,12,6);ctx.fill();ctx.fillStyle=me.sta>.35?"#7be07a":me.sta>.15?"#ffcf3d":"#ff5a6e";roundRect(ctx,32,56,228*me.sta,8,4);ctx.fill()}
  cmMini();
  ctx.textAlign="center";
  if(M.msg&&M.clock-M.msg.t<(M.msg.sub?2.6:1.6)){bigText(M.msg.text,H/2-80,"#fff",Math.min(52,W*1.6/Math.max(6,M.msg.text.length)));if(M.msg.sub)bigText(M.msg.sub,H/2-28,M.msg.sub.startsWith("🟥")?"#ff6b6b":"#ffd23f",Math.min(30,W*1.5/M.msg.sub.length))}
  if(M.phase==="goal"){bigText(`⚽ 골!! ${M.goalBy?M.goalBy.name:"자책골"}`,H/2-30,M.teams[M.goalTeam].color,58)}
  if(M.phase==="restart"&&M.rs.taker===me&&M.rs.ready){const left=Math.max(0,3.5-(M.clock-M.rs.readyT));outlined(ctx,`${RS_NAME[M.rs.type]} · S 패스  W 스루  A 띄우기${M.rs.type==="fk"||M.rs.type==="pk"?"  D 슛":""}  (${left.toFixed(1)})`,W/2,H-90,"#fff",22,FONT_B,5)}
  const hint=!me?"":M.ball.own===me?"S 패스 · W 꾹 스루(+A 로빙) · A 띄우기 · D 꾹 슛 · Q+방향 제치기 · E 질주":M.ball.own&&M.ball.own.t!==me.t?"S 태클 (가까우면 발 태클 · 달리며 멀면 슬라이딩) · A 꾹 따라붙기 · E 질주":M.ball.own?"S 패스 요청 · W 침투 요청 · E 질주":"공에 닿으면 내 공 · 도착 직전 S/D = 원터치";
  if(!CAR_TOUCH){ctx.fillStyle="rgba(18,13,34,.8)";ctx.font=`16px ${FONT_B}`;const w=ctx.measureText(hint).width+36;roundRect(ctx,W/2-w/2,H-44,w,32,12);ctx.fill();ctx.fillStyle="#f4eefc";ctx.fillText(hint,W/2,H-22)}}
function cmMini(){const M=CM,mw=220,s=mw/CFD.WW,mh=CFD.WH*s,x0=W-mw-16,y0=16;ctx.fillStyle="#000";roundRect(ctx,x0-4,y0-4,mw+8,mh+8,10);ctx.fill();ctx.fillStyle="#3f9a4b";roundRect(ctx,x0,y0,mw,mh,7);ctx.fill();
  ctx.strokeStyle="rgba(255,255,255,.7)";ctx.lineWidth=1.5;ctx.strokeRect(x0+CFD.X0*s,y0+CFD.Y0*s,CFD.L*s,(CFD.Y1-CFD.Y0)*s);ctx.beginPath();ctx.moveTo(x0+CFD.MX*s,y0+CFD.Y0*s);ctx.lineTo(x0+CFD.MX*s,y0+CFD.Y1*s);ctx.stroke();
  for(const p of M.ps){ctx.fillStyle="#000";ctx.beginPath();ctx.arc(x0+p.x*s,y0+p.y*s,p===M.me?5.5:4,0,7);ctx.fill();ctx.fillStyle=p===M.me?"#ffcf3d":p.gk?p.look.color:M.teams[p.t].color;ctx.beginPath();ctx.arc(x0+p.x*s,y0+p.y*s,p===M.me?4:2.8,0,7);ctx.fill()}
  ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(x0+M.ball.x*s,y0+M.ball.y*s,3,0,7);ctx.fill()}

// ---------- keys (FIFA-style) ----------
const CMAP={ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right",KeyE:"spr",ShiftLeft:"spr",ShiftRight:"spr",KeyS:"s",KeyW:"w",KeyA:"a",KeyD:"d",KeyQ:"q"};
function cmKey(code,down){const a=CMAP[code];if(!a||!CM||CM.phase==="end")return false;const M=CM,p=M.me;
  if(a==="up"||a==="down"||a==="left"||a==="right"||a==="spr"){CK[a]=down;return true}
  if(a==="q"){if(down)cmSkillKey();return true}
  if(down){if(!CK.hold[a]){CK.hold[a]=performance.now();if(p&&a!=="d"&&a!=="a"&&!(a==="w"&&M.ball.own===p))cmHumanAct(p,a,0);if(p&&a==="a"&&M.ball.own===p){if(CK.hold.w)CK.lob=true;else cmHumanAct(p,"a",0)}if(p&&a==="d"&&M.ball.own!==p)cmHumanAct(p,"d",0)}}
  else{const h=CK.hold[a];CK.hold[a]=0;if(p&&a==="d"&&h&&M.ball.own===p)cmHumanAct(p,"d",(performance.now()-h)/1000);if(p&&a==="w"&&h&&M.ball.own===p)cmHumanAct(p,"w",Math.max(.01,(performance.now()-h)/1000));if(a==="w")CK.lob=false}
  return true}
let CAR_TOUCH=false;
