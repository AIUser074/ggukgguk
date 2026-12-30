// 꾹꾹 놀이터 기록 — 대시보드 탭.
// Counts only the kids: drops my connections (📍 mark or my nicknames, and everything those connections logged),
// games I was in, test rooms (zz…), and everything before REAL_FROM (all of that was my own testing).
(function(){
const REAL_FROM=new Date("2026-12-14T00:00:00+09:00").getTime();
const MN={"octo":"🐙 왕문어 대작전","yum":"🍪 몰래 냠냠","tt":"⏱ 기록 도전","soccer":"⚽ 2D 축구","race":"🏁 빨리 오르기","bomb":"💣 폭탄 돌리기","crown":"👑 왕관 쟁탈","hoops":"🏀 농구","sumo":"🥊 밀어내기","dodge":"💩 똥피하기","tag":"🏃 술래잡기","gems":"💎 보석 쟁탈전","race2":"🏎️ 폴짝폴짝 달리기","hex":"🟨 사라지는 발판","ox":"⭕ OX 퀴즈","catch":"🎨 그림 퀴즈","liar":"🤥 라이어 게임","liar2":"🖌️ 라이어 그림","tail":"🦊 꼬리잡기","rope":"🪢 줄넘기","meteor":"☄️ 운석 생존","party":"🎉 파티 모드","hide":"🔦 숨바꼭질","bumper":"🚗 범퍼카","zombie":"🧟 좀비 술래","paint":"🎨 땅따먹기","cops":"👮 경찰과 도둑","bomber":"💧 물풍선","rlgl":"🌸 무궁화꽃","props":"🪑 변신 숨바꼭질","glass":"🥛 유리다리 (옛 버전)","lava":"🌋 차오르는 용암","koth":"💺 왕좌 지키기","sqtug":"🪢 줄다리기","sqmingle":"💃 몇 명 모여라","sqglass":"🥛 유리다리","sqduel":"🦑 오징어 밀치기","sqs":"🦑 오징어게임","tank":"🛡 탱크 결투","west":"🤠 서부 결투","lms":"🕵 가짜 시민 찾기","maze":"🧭 미로 탈출","brt":"🏆 배틀로얄","bp":"🪂 점프 서바이벌","trs":"👑 왕관 쟁탈","bus":"🚌 돈 벌고 버스 타기","obby":"🏁 우당탕 장애물 달리기","chicken":"🐔 함정 설치 레이스","kart":"🏎️ 꾹꾹 카트","tsoc":"🥅 3D 축구","mole":"🔨 두더지 밟기","frz":"🧊 얼음땡","snap":"📸 사진 속에 쏙","bal":"🎈 풍선 지키기","curl":"🥌 꾹꾹 컬링","memo":"🧠 색깔 기억 발판","train":"🐥 병아리 기차","mine":"⛏ 보물 광산","wall":"🧱 다가오는 벽","disas":"🌪 재난 생존","relay":"🏃 팀 릴레이","dball":"🏐 피구","dark":"🏚️ 괴물 집 탈출","lobby":"대기실"};
const mname=m=>MN[m]||m;window.kkMN=MN;
const PAL=["#6b4cff","#ff7a59","#21b38a","#f4b400","#e2477f","#3a9bdc","#8d6e63","#9c5de0","#56a83a","#ff9f1c","#2ec4b6","#c44536"];
const hash=s=>{let h=7;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;return h};
let KC={};const col=s=>KC[s]||PAL[hash(s)%PAL.length];
const KPAL=["#6b4cff","#ff7a59","#3a9bdc","#e2477f","#f4b400","#21b38a","#9c5de0","#8d6e63","#56a83a","#c44536","#2ec4b6","#ff9f1c"];
const $=id=>document.getElementById(id),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const hm=ts=>{const d=new Date(ts);return String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")};
const dkey=ts=>{const d=new Date(ts);return `${d.getMonth()+1}/${d.getDate()}`};
const dlabel=k=>{const [m,d]=k.split("/").map(Number),y=new Date().getFullYear();const w="일월화수목금토"[new Date(y,m-1,d).getDay()];return `${k} (${w})`};
// bots never connect, so joins/leaves are always people. In game results a bot is tagged b:1 (new logs);
// older results have no tag, so an entry with no connection in that room during the game counts as a bot.
const rBot=r=>!!(r&&r.bot);
const fmtMin=s=>s>=3600?`${Math.floor(s/3600)}시간 ${Math.round(s%3600/60)}분`:`${Math.round(s/60)}분`;
let sel={day:null,mode:null,kid:null,adj:true},charts={},lastRows=[];

// ---------- data ----------
function prep(rows){
  const mine=window.kkMyNames?window.kkMyNames():new Set();
  const meWho=new Set(rows.filter(x=>x.data&&(x.data.me||(x.data.n&&mine.has(x.data.n)))).map(x=>x.who));
  const roomF=$("room").value;
  let R=rows.filter(x=>x.ts>=REAL_FROM&&!/^zz/.test(x.room)&&!meWho.has(x.who)&&(!roomF||x.room===roomF)).sort((a,b)=>a.ts-b.ts);
  // games: pair each start with the end that follows it in the same room
  const games=[],open={};
  for(const x of R){const d=x.data||{};
    if(x.kind==="start"){if(open[x.room])open[x.room].next=x.ts;const g={room:x.room,m:d.m,t0:x.ts,t1:null,sec:null,ended:false,res:[],players:d.players||0,title:"",pt:d.pt||null};games.push(g);open[x.room]=g}
    else if(x.kind==="end"&&d.pt==="fin"){continue}
    else if(x.kind==="end"){const g=open[x.room];if(g&&g.m===d.m&&!g.ended&&!g.next){g.ended=true;g.t1=x.ts;g.sec=d.sec;g.res=d.res||[];g.title=d.title||"";open[x.room]=null}}}
  for(const g of games){if(!g.t1)g.t1=Math.min(g.next||Infinity,g.t0+90e3,Date.now())}
  // games with me in the results are mine, not the kids'
  const G=games.filter(g=>!g.res.some(r=>mine.has(r.n)));
  // replay: after a finished game, the next game in that room within 3 min is the same mode
  const byRoom={};for(const g of G)(byRoom[g.room]||(byRoom[g.room]=[])).push(g);
  for(const l of Object.values(byRoom))for(let i=0;i<l.length;i++){const g=l[i],n=l[i+1];g.replay=g.ended&&n&&n.t0-g.t1<180e3?n.m===g.m:null}
  // sessions: join → its leave (same connection); still-open joins run to now
  const S=[],openJ={};
  for(const x of R){if(x.kind==="join")openJ[x.who+"|"+x.room]=x;
    if(x.kind==="leave"){const j=openJ[x.who+"|"+x.room];const sec=(x.data&&x.data.sec)||0;S.push({n:(x.data&&x.data.n)||(j&&j.data.n)||"?",room:x.room,t0:j?j.ts:x.ts-sec*1e3,t1:x.ts});delete openJ[x.who+"|"+x.room]}}
  const now=Date.now();for(const j of Object.values(openJ))if(now-j.ts<3*3600e3)S.push({n:j.data.n,room:j.room,t0:j.ts,t1:now,live:true});
  for(const g of G){const hum=new Set(S.filter(s=>s.room===g.room&&s.t0<=g.t1+5e3&&s.t1>=g.t0-5e3).map(s=>s.n));
    for(const r of g.res)r.bot=r.b===1||(r.b==null&&!!r.n&&r.n!=="누군가"&&!hum.has(r.n));
    const k=new Set(S.filter(s=>s.room===g.room&&s.t0<=g.t0+5e3&&s.t1>=g.t0).map(s=>s.n));for(const r of g.res)if(r.n&&r.n!=="누군가"&&!r.bot&&!mine.has(r.n))k.add(r.n);g.kids=[...k];
    const w=g.res[0];g.winner=w?w.n:null;g.winBot=rBot(w);g.kidWin=w?!g.winBot&&!/팀/.test(g.title):null;if(/팀 우승/.test(g.title))g.kidWin=null}
  const chats=R.filter(x=>x.kind==="chat");
  const FB=R.filter(x=>x.kind==="fb"&&x.data).map(x=>({ts:x.ts,room:x.room,...x.data}));
  // one vote per kid per game round (a reconnect lets the same kid vote again; keep the latest)
  const rtm=new Map();for(const x of R)if(x.kind==="rate"&&x.data&&x.data.m)rtm.set(`${x.room}|${x.data.n}|${x.data.m}|${x.data.r}`,{ts:x.ts,...x.data});
  const RT=[...rtm.values()];
  return {R,G,S,chats,FB,RT};
}
// replay rate where every kid counts the same: each kid's own rate, then the mean
function kidAvg(games){const per={};for(const g of games)for(const k of (g.kids.length?g.kids:["?"])){const p=per[k]||(per[k]=[0,0]);p[1]++;if(g.replay)p[0]++}const r=Object.values(per);return r.length?Math.round(r.reduce((a,p)=>a+p[0]/p[1],0)/r.length*100):0}
const inDay=(t0,t1,k)=>{if(!k)return true;return dkey(t0)===k||dkey(t1)===k};

// ---------- layout ----------
function shell(){
  const el=$("dash");if(el.dataset.ready)return;el.dataset.ready=1;nowTick();setInterval(nowTick,10e3);
  el.innerHTML=`<div class="card live"><h3 id="hNow">지금</h3><div id="now" class="now"><span class="mut">불러오는 중</span></div></div><div id="dfil" class="dfil"></div><div id="dkpi" class="kpi"></div>
  <div class="grid">
   <div class="card wide"><h3 id="hFb">피드백</h3><div id="fbf" class="dfil" style="margin:0 0 8px"></div><div id="fbl" class="fbl"></div></div>
   <div class="card wide"><h3>일별 <small>막대: 아이 · 선: 판 · 클릭: 그날만 보기</small></h3><div class="cv" style="height:220px"><canvas id="cDay"></canvas></div></div>
   <div class="card wide"><h3 id="hLive">동시 접속</h3><div class="cv" style="height:200px"><canvas id="cLive"></canvas></div></div>
   <div class="card wide"><h3 id="hGantt">누가 언제 · 어느 방</h3><div id="gantt" class="gantt"></div></div>
   <div class="card wide"><h3 id="hGs">게임 성적표</h3><div id="gsf" class="dfil" style="margin:0 0 8px"></div><div id="gs" class="gs"></div></div>
   <div class="card"><h3 id="hPop">게임 인기</h3><div class="cv" id="popWrap"><canvas id="cPop"></canvas></div></div>
   <div class="card"><h3 id="hFun">재미 지도</h3><div class="cv" style="height:340px"><canvas id="cFun"></canvas></div></div>
   <div class="card wide" id="mdet" hidden></div>
   <div class="card"><h3>요일 × 시간 <small>놀이 시간(분)</small></h3><div id="heat" class="heat"></div></div>
   <div class="card"><h3>게임 평가 <small>판 끝 결과 화면 · 클릭: 게임 상세</small></h3><div class="cv" id="rateWrap"><canvas id="cRate"></canvas></div></div>
   <div class="card"><h3>한 번 들어와서 머문 시간</h3><div class="cv" style="height:220px"><canvas id="cStay"></canvas></div></div>
   <div class="card"><h3>아이별 놀이 시간 <small>클릭: 그 아이만 강조</small></h3><div class="cv" id="kidWrap"><canvas id="cKid"></canvas></div></div>
   <div class="card"><h3>우승 · 아이 vs 봇</h3><div class="cv" style="height:240px"><canvas id="cWin"></canvas></div></div>
   <div class="card"><h3>새로 온 아이 vs 다시 온 아이</h3><div class="cv" style="height:220px"><canvas id="cNew"></canvas></div></div>
   <div class="card"><h3>판 시작 → 끝까지</h3><div class="cv" style="height:220px"><canvas id="cEnd"></canvas></div></div>
  </div><p class="mut" style="font-size:12px;margin-top:14px">제외: 내 접속(📍 표시·내 닉네임)·내가 낀 판·테스트 방(zz…)·12/14 이전(내 테스트) · 봇은 아이 수에서 빠짐</p>`;
}
function mk(id,cfg){if(charts[id])charts[id].destroy();const c=$(id);if(!c)return;charts[id]=new Chart(c,cfg);return charts[id]}
function chips(){
  const f=[];if(sel.day)f.push(`<span class="chip">📅 ${esc(dlabel(sel.day))} <b data-x="day">×</b></span>`);if(sel.mode)f.push(`<span class="chip">🎮 ${esc(mname(sel.mode))} <b data-x="mode">×</b></span>`);if(sel.kid)f.push(`<span class="chip">🙂 ${esc(sel.kid)} <b data-x="kid">×</b></span>`);
  $("dfil").innerHTML=`<span class="seg"><button data-a="1" class="${sel.adj?"on":""}" title="한 아이가 같은 게임을 여러 번 하면 √로 줄여서 셈 · 여러 아이가 한 게임 우대">⚖ 보정</button><button data-a="0" class="${sel.adj?"":"on"}">원래 판 수</button></span>`+(f.length?f.join("")+`<span class="mut" style="font-size:12px">칩 × : 필터 해제</span>`:`<span class="mut" style="font-size:12px">전체 기간 · 그래프 클릭으로 좁혀 보기</span>`);
  $("dfil").querySelectorAll("[data-a]").forEach(b=>b.onclick=()=>{sel.adj=b.dataset.a==="1";draw()});
  $("dfil").querySelectorAll("[data-x]").forEach(b=>b.onclick=()=>{sel[b.dataset.x]=null;draw()});
}

// ---------- draw ----------
function draw(){
  if(typeof Chart==="undefined"){$("dash").innerHTML='<p class="msg">그래프 라이브러리 로딩 실패</p>';return}
  shell();chips();
  const P=prep(lastRows),{G:allG,S:allS}=P;
  const G=allG.filter(g=>inDay(g.t0,g.t1,sel.day)),S=allS.filter(s=>inDay(s.t0,s.t1,sel.day));
  const kidS=S;
  {const t={};for(const s of allS)t[s.n]=(t[s.n]||0)+(s.t1-s.t0);for(const g of allG)for(const k of g.kids)if(!(k in t))t[k]=0;KC={};Object.keys(t).sort((a,b)=>t[b]-t[a]).forEach((k,i)=>KC[k]=KPAL[i%KPAL.length])}
  const kids=new Set(kidS.map(s=>s.n)),playSec=kidS.reduce((a,s)=>a+(s.t1-s.t0)/1e3,0),fin=G.filter(g=>g.ended).length;
  const rp=G.filter(g=>g.replay!=null),rpRate=sel.adj?kidAvg(rp):rp.length?Math.round(rp.filter(g=>g.replay).length/rp.length*100):0;
  // peak concurrency (whole range of S)
  const ev=[];for(const s of kidS){ev.push([s.t0,1]);ev.push([s.t1,-1])}ev.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);let cur=0,peak=0;for(const e of ev){cur+=e[1];peak=Math.max(peak,cur)}
  const stays=kidS.map(s=>(s.t1-s.t0)/1e3).sort((a,b)=>a-b),med=stays.length?stays[stays.length>>1]:0;
  const live=allS.filter(s=>s.live);
  $("dkpi").innerHTML=[
    [kids.size,"아이"],[fmtMin(playSec),"총 놀이 시간"],[G.length,"판"],[G.length?Math.round(fin/G.length*100)+"%":"-","완주율"],[rpRate+"%","바로 다시 하기"],[peak,"최대 동시 접속"],[fmtMin(med),"머문 시간 (중간값)"],[`<span id="kLive">${live.length}</span>`,"지금 접속 중"],[P.FB.filter(f=>inDay(f.ts,f.ts,sel.day)).length,"피드백"]
  ].map(([v,l])=>`<div><b>${v}</b><small>${l}</small></div>`).join("");

  // live count from the open-room list (logs can miss a leave), names from the open sessions
  fetch((window.SERVER||"https://ggukgguk-relay.jungmin4425.workers.dev")+"/rooms").then(r=>r.json()).then(l=>{const n=l.reduce((a,r)=>a+(r.n||0),0),e=$("kLive");if(!e)return;e.innerHTML=n?`<span style="color:#21b38a">● ${n}</span>`:"0";e.parentElement.title=l.map(r=>`${r.name||r.room} ${r.n}명`).join(" · ")+(n&&live.length?" — "+live.map(s=>s.n).join(", "):"")}).catch(()=>{});
  // 1) daily
  const days={};for(const s of allS){const k=dkey(s.t0);(days[k]||(days[k]={kids:new Set(),g:0,sec:0})).kids.add(s.n);days[k].sec+=(s.t1-s.t0)/1e3}
  for(const g of allG){const k=dkey(g.t0);(days[k]||(days[k]={kids:new Set(),g:0,sec:0})).g++}
  const dk=Object.keys(days).sort((a,b)=>{const [m1,d1]=a.split("/").map(Number),[m2,d2]=b.split("/").map(Number);return m1-m2||d1-d2});
  mk("cDay",{type:"bar",data:{labels:dk.map(dlabel),datasets:[
    {type:"bar",label:"아이",data:dk.map(k=>days[k].kids.size),backgroundColor:dk.map(k=>!sel.day||sel.day===k?"#6b4cff":"#d9d1ff"),borderRadius:6,maxBarThickness:56,yAxisID:"y",order:2},
    {type:"line",label:"판",data:dk.map(k=>days[k].g),borderColor:"#ff7a59",backgroundColor:"#ff7a59",tension:.3,yAxisID:"y2",pointRadius:5,order:1}]},
    options:{responsive:true,maintainAspectRatio:false,onClick:(e,a)=>{if(a.length){const k=dk[a[0].index];sel.day=sel.day===k?null:k;draw()}},
      plugins:{tooltip:{callbacks:{afterBody:it=>{const k=dk[it[0].dataIndex];return `놀이 시간: ${fmtMin(days[k].sec)}\n아이: ${[...days[k].kids].join(", ")}`}}}},
      scales:{y:{beginAtZero:true,ticks:{precision:0},title:{display:true,text:"아이"}},y2:{beginAtZero:true,position:"right",grid:{display:false},ticks:{precision:0},title:{display:true,text:"판"}}}}});

  // 2) live concurrency for one day (selected, else latest)
  const ld=sel.day||dk[dk.length-1];$("hLive").innerHTML=`동시 접속 <small>${ld?esc(dlabel(ld)):""} · 방별 색</small>`;
  const dS=allS.filter(s=>inDay(s.t0,s.t1,ld));
  if(dS.length){
    const lo=Math.floor(Math.min(...dS.map(s=>s.t0))/60e3)*60e3-10*60e3,hi=Math.max(...dS.map(s=>s.t1))+10*60e3,step=60e3;
    const rooms=[...new Set(dS.map(s=>s.room))],xs=[];for(let t=lo;t<=hi;t+=step)xs.push(t);
    mk("cLive",{type:"line",data:{labels:xs.map(hm),datasets:rooms.map(r=>({label:r==="main"?"main (기본방)":"방 "+r,data:xs.map(t=>dS.filter(s=>s.room===r&&s.t0<=t&&s.t1>t).length),borderColor:col(r),backgroundColor:col(r)+"55",fill:true,stepped:true,pointRadius:0,borderWidth:1.5}))},
      options:{responsive:true,maintainAspectRatio:false,interaction:{mode:"index",intersect:false},
        plugins:{tooltip:{callbacks:{footer:it=>{const t=xs[it[0].dataIndex];const who=dS.filter(s=>s.t0<=t&&s.t1>t).map(s=>s.n);return who.length?"접속: "+[...new Set(who)].join(", "):""}}}},
        scales:{x:{ticks:{maxTicksLimit:14,autoSkip:true}},y:{stacked:true,beginAtZero:true,ticks:{precision:0}}}}});
  } else mk("cLive",{type:"line",data:{labels:[],datasets:[]}});

  // 3) gantt: rooms' game strips + each kid's sessions for that day
  gantt(ld,allG,allS);

  // 3b) scorecard: always the whole loaded period (one day is too little to judge a game)
  scoreCard(allG,P.RT);

  // 4) popularity — 보정: each kid's games in a mode count as √n, so one kid replaying 14 times ≈ 3.7, four kids once each = 4
  const M={};for(const g of G){const v=M[g.m]||(M[g.m]={n:0,e:0,sec:0,rp:0,rpn:0,pl:0,kw:0,bw:0,kc:{},games:[]});v.n++;v.games.push(g);if(g.pt)v.pty=(v.pty||0)+1;if(g.ended){v.e++;v.sec+=g.sec||0}v.pl+=g.players;if(g.replay!=null){v.rpn++;if(g.replay)v.rp++}if(g.kidWin===true)v.kw++;if(g.kidWin===false)v.bw++;for(const k of g.kids)v.kc[k]=(v.kc[k]||0)+1}
  for(const v of Object.values(M)){const c=Object.values(v.kc);v.kids=c.length;v.score=c.reduce((a,n)=>a+Math.sqrt(n),0);const tot=c.reduce((a,n)=>a+n,0);v.top=tot?Math.max(...c)/tot:0;v.topKid=Object.keys(v.kc).sort((a,b)=>v.kc[b]-v.kc[a])[0];v.arp=v.rpn?kidAvg(v.games.filter(g=>g.replay!=null)):null}
  const A=sel.adj,val=m=>A?M[m].score:M[m].n;
  const mk_=Object.keys(M).sort((a,b)=>val(b)-val(a)||M[b].n-M[a].n);
  const tipMode=m=>{const v=M[m];return [`판 ${v.n} · 아이 ${v.kids}명${v.pty?` · 파티 ${v.pty}판`:""}`,`완주율 ${Math.round(v.e/v.n*100)}% · 평균 ${v.e?Math.round(v.sec/v.e)+"초":"-"}`,`바로 다시 ${v.rpn?(A?v.arp:Math.round(v.rp/v.rpn*100))+"%":"-"}`,v.kids>1||v.top<1?`최다: ${v.topKid||"-"} ${Math.round(v.top*100)}%`:`혼자: ${v.topKid||"-"}`].join("\n")};
  $("popWrap").style.height=Math.max(160,mk_.length*24+(A?70:40))+"px";
  const popClick=(e,a)=>{if(a.length){const m=mk_[a[0].index];sel.mode=sel.mode===m?null:m;draw()}};
  if(A){const ks=[...new Set(mk_.flatMap(m=>Object.keys(M[m].kc)))].sort((a,b)=>mk_.reduce((s,m)=>s+(M[m].kc[b]||0),0)-mk_.reduce((s,m)=>s+(M[m].kc[a]||0),0));
    mk("cPop",{type:"bar",data:{labels:mk_.map(mname),datasets:ks.map(k=>({label:k,data:mk_.map(m=>M[m].kc[k]?+Math.sqrt(M[m].kc[k]).toFixed(2):0),backgroundColor:mk_.map(m=>(!sel.mode||sel.mode===m)&&(!sel.kid||sel.kid===k)?col(k):col(k)+"40"),borderColor:"#fffaf2",borderWidth:1,borderRadius:3}))},
      options:{indexAxis:"y",responsive:true,maintainAspectRatio:false,onClick:popClick,plugins:{legend:{labels:{boxWidth:12,font:{size:11}}},tooltip:{mode:"index",filter:c=>c.raw>0,callbacks:{title:it=>`${it[0].label} · 점수 ${M[mk_[it[0].dataIndex]].score.toFixed(1)}`,label:c=>`${c.dataset.label}: ${M[mk_[c.dataIndex]].kc[c.dataset.label]}판`,afterBody:it=>tipMode(mk_[it[0].dataIndex])}}},
        scales:{x:{stacked:true,title:{display:true,text:"보정 점수 (아이마다 √판 수)"}},y:{stacked:true}}}});}
  else mk("cPop",{type:"bar",data:{labels:mk_.map(mname),datasets:[
    {label:"끝까지",data:mk_.map(m=>M[m].e),backgroundColor:mk_.map(m=>!sel.mode||sel.mode===m?"#6b4cff":"#d9d1ff"),borderRadius:4},
    {label:"중간에 끊김",data:mk_.map(m=>M[m].n-M[m].e),backgroundColor:"#ffcbb8",borderRadius:4}]},
    options:{indexAxis:"y",responsive:true,maintainAspectRatio:false,onClick:popClick,
      plugins:{tooltip:{callbacks:{afterBody:it=>tipMode(mk_[it[0].dataIndex])}}},
      scales:{x:{stacked:true,ticks:{precision:0}},y:{stacked:true}}}});
  $("hPop").innerHTML=A?'게임 인기 <small>색: 아이별 몫 · 한 아이 몰아치기 보정</small>':'게임 인기 <small>판 수 그대로</small>';

  // 5) fun map
  const fm=mk_.filter(m=>M[m].rpn>0);
  const fy=m=>A?M[m].arp:Math.round(M[m].rp/M[m].rpn*100);
  $("hFun").innerHTML=A?'재미 지도 <small>오른쪽 위: 여러 아이가 또 한 게임 · 원 크기: 아이 수</small>':'재미 지도 <small>오른쪽 위일수록 인기 · 원 크기: 평균 인원</small>';
  mk("cFun",{type:"bubble",data:{datasets:fm.map(m=>({label:mname(m),data:[{x:+val(m).toFixed(2),y:fy(m),r:A?4+Math.min(18,M[m].kids*3.2):5+Math.min(18,(M[m].pl/M[m].n)*2.2),m}],backgroundColor:col(m)+"aa",borderColor:col(m)}))},
    options:{responsive:true,maintainAspectRatio:false,onClick:(e,a)=>{if(a.length){const m=fm[a[0].datasetIndex];sel.mode=sel.mode===m?null:m;draw()}},
      plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>`${mname(fm[c.datasetIndex])} · 바로 다시 ${c.raw.y}%`,afterLabel:c=>tipMode(fm[c.datasetIndex])}}},
      scales:{x:{beginAtZero:true,suggestedMax:Math.max(4,...fm.map(val))*1.15+1,title:{display:true,text:A?"보정 점수":"판 수"},ticks:{precision:0}},y:{min:-12,max:112,title:{display:true,text:A?"바로 다시 하기 % (아이 평균)":"바로 다시 하기 %"},ticks:{callback:v=>v>=0&&v<=100?v+"%":""}}}},
    plugins:[{id:"lbl",afterDatasetsDraw(c){const x=c.ctx,box=[],ca=c.chartArea;x.save();x.font="11px system-ui";x.fillStyle="#2b1f4f";
      const ord=c.data.datasets.map((d,i)=>i).sort((a,b)=>c.data.datasets[b].data[0].x-c.data.datasets[a].data[0].x);
      for(const i of ord){const p=c.getDatasetMeta(i).data[0];if(!p)continue;const t=c.data.datasets[i].label.replace(/^\S+\s/,""),w=x.measureText(t).width,r=p.options.radius;
        for(const [lx,ly] of [[p.x+r+3,p.y+4],[p.x-r-3-w,p.y+4],[p.x-w/2,p.y-r-4],[p.x-w/2,p.y+r+12]]){const b=[lx,ly-10,lx+w,ly+2];if(lx<ca.left||lx+w>ca.right)continue;if(box.some(o=>b[0]<o[2]&&b[2]>o[0]&&b[1]<o[3]&&b[3]>o[1]))continue;box.push(b);x.fillText(t,lx,ly);break}}
      x.restore()}}]});

  const RT=P.RT.filter(r=>inDay(r.ts,r.ts,sel.day)&&(!sel.kid||r.n===sel.kid));
  const RM={};for(const r of RT){const v=RM[r.m]||(RM[r.m]={1:0,2:0,3:0,4:0,n:0,s:0,kids:new Set()});v[r.v]++;v.n++;v.s+=r.v;v.kids.add(r.n)}
  window.kkRM=RM;
  // 6) mode detail
  modeDetail(G,M);

  // 7) heatmap weekday × hour (whole range)
  heat(allS);

  // 8) stay distribution
  const bins=[[0,60,"1분 미만"],[60,300,"1~5분"],[300,900,"5~15분"],[900,1800,"15~30분"],[1800,3600,"30~60분"],[3600,1e9,"1시간+"]];
  mk("cStay",{type:"bar",data:{labels:bins.map(b=>b[2]),datasets:[{label:"접속",data:bins.map(b=>stays.filter(s=>s>=b[0]&&s<b[1]).length),backgroundColor:["#ffcbb8","#ffb199","#c9bcff","#a593ff","#7d66ff","#6b4cff"],borderRadius:6}]},
    options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{y:{beginAtZero:true,ticks:{precision:0}}}}});

  // 9) per kid
  const K={};for(const s of kidS){const v=K[s.n]||(K[s.n]={sec:0,rooms:new Set()});v.sec+=(s.t1-s.t0)/1e3;v.rooms.add(s.room)}
  const kw={};for(const g of G)if(g.winner&&!g.winBot)kw[g.winner]=(kw[g.winner]||0)+1;
  const kn=Object.keys(K).sort((a,b)=>K[b].sec-K[a].sec);
  $("kidWrap").style.height=Math.max(140,kn.length*30+40)+"px";
  mk("cKid",{type:"bar",data:{labels:kn,datasets:[{label:"놀이 시간(분)",data:kn.map(n=>Math.round(K[n].sec/60)),backgroundColor:kn.map(n=>!sel.kid||sel.kid===n?col(n):"#e4dccd"),borderRadius:6}]},
    options:{indexAxis:"y",responsive:true,maintainAspectRatio:false,onClick:(e,a)=>{if(a.length){const n=kn[a[0].index];sel.kid=sel.kid===n?null:n;draw()}},
      plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>`${c.raw}분`,afterLabel:c=>{const n=kn[c.dataIndex];return `우승 ${kw[n]||0}번 · 방 ${K[n].rooms.size}곳`}}}},scales:{x:{beginAtZero:true,title:{display:true,text:"분"}}}}});

  // 10) wins kid vs bot vs team
  const kidW=G.filter(g=>g.kidWin===true).length,botW=G.filter(g=>g.kidWin===false).length,teamW=G.filter(g=>g.ended&&g.kidWin===null).length;
  mk("cWin",{type:"doughnut",data:{labels:["아이 우승","봇 우승","팀전·기타"],datasets:[{data:[kidW,botW,teamW],backgroundColor:["#6b4cff","#ffb199","#e4dccd"],borderWidth:2,borderColor:"#fffaf2"}]},
    options:{responsive:true,maintainAspectRatio:false,cutout:"58%",plugins:{legend:{position:"right"}}}});

  // 11) new vs returning per day
  const seen=new Set(),nr=dk.map(k=>{const ks=[...days[k].kids];const n=ks.filter(x=>!seen.has(x));ks.forEach(x=>seen.add(x));return {n:n.length,r:ks.length-n.length,names:n}});
  mk("cNew",{type:"bar",data:{labels:dk.map(dlabel),datasets:[{label:"처음",data:nr.map(v=>v.n),backgroundColor:"#21b38a",borderRadius:4,maxBarThickness:56},{label:"다시 옴",data:nr.map(v=>v.r),backgroundColor:"#6b4cff",borderRadius:4,maxBarThickness:56}]},
    options:{responsive:true,maintainAspectRatio:false,plugins:{tooltip:{callbacks:{afterBody:it=>{const v=nr[it[0].dataIndex];return v.names.length?"처음: "+v.names.join(", "):""}}}},scales:{x:{stacked:true},y:{stacked:true,beginAtZero:true,ticks:{precision:0}}}}});

  // 12b) feedback list + ratings
  const {FB:allFB}=P;
  const FB=allFB.filter(f=>inDay(f.ts,f.ts,sel.day)&&(!sel.mode||f.m===sel.mode)&&(!sel.kid||f.n===sel.kid));
  fbList(FB);
  const rk=Object.keys(RM).sort((a,b)=>RM[b].s/RM[b].n-RM[a].s/RM[a].n||RM[b].n-RM[a].n);
  $("rateWrap").style.height=Math.max(120,rk.length*24+60)+"px";
  const RC=[[4,"😍","#6b4cff"],[3,"👍","#a593ff"],[2,"😐","#e4dccd"],[1,"👎","#ff9f80"]];
  mk("cRate",{type:"bar",data:{labels:rk.map(mname),datasets:RC.map(([v,e,c])=>({label:e,data:rk.map(m=>RM[m][v]),backgroundColor:rk.map(m=>!sel.mode||sel.mode===m?c:c+"55"),borderRadius:3}))},
    options:{indexAxis:"y",responsive:true,maintainAspectRatio:false,onClick:(e,a)=>{if(a.length){const m=rk[a[0].index];sel.mode=sel.mode===m?null:m;draw()}},
      plugins:{legend:{labels:{boxWidth:12}},tooltip:{callbacks:{afterBody:it=>{const v=RM[rk[it[0].dataIndex]];return `평균 ${(v.s/v.n).toFixed(1)} / 4 · ${v.n}표 · 아이 ${v.kids.size}명`}}}},
      scales:{x:{stacked:true,ticks:{precision:0},title:{display:true,text:"표"}},y:{stacked:true}}}});

  // 12) completion funnel by hour of day
  const hrs=[...Array(24).keys()].filter(h=>G.some(g=>new Date(g.t0).getHours()===h));
  mk("cEnd",{type:"bar",data:{labels:hrs.map(h=>h+"시"),datasets:[{label:"끝까지",data:hrs.map(h=>G.filter(g=>g.ended&&new Date(g.t0).getHours()===h).length),backgroundColor:"#6b4cff",borderRadius:4},{label:"중간에 끊김",data:hrs.map(h=>G.filter(g=>!g.ended&&new Date(g.t0).getHours()===h).length),backgroundColor:"#ffcbb8",borderRadius:4}]},
    options:{responsive:true,maintainAspectRatio:false,scales:{x:{stacked:true},y:{stacked:true,beginAtZero:true,ticks:{precision:0}}}}});
}

// ---------- 게임 성적표: keep / fix / drop per game, rules in gamescore.js + docs/game-review.md ----------
const MENU="party,octo,yum,bus,dark,tt,race,race2,meteor,lava,hex,dodge,ox,maze,obby,chicken,kart,memo,mine,wall,disas,sumo,koth,trs,bomb,tag,bp,brt,mole,bal,snap,train,hide,zombie,props,cops,rlgl,lms,frz,tank,west,bumper,bomber,paint,curl,sqs,sqtug,sqmingle,sqglass,sqduel,soccer,tsoc,hoops,gems,relay,dball,catch,liar,liar2".split(",");
const VD={drop:"제거 검토",fix:"개선",hold:"자료 부족",keep:"유지"};let gsV=null,gsS=null;
function scoreCard(G,RT){if(!window.gameScore)return;
  const now=Date.now(),L=gameScore(G,MENU.filter(m=>m!=="party"&&m!=="sqs")).filter(x=>x.m!=="glass");
  for(const x of L){const r=RT.filter(q=>q.m===x.m);x.rn=r.length;x.rate=r.length?r.reduce((a,q)=>a+q.v,0)/r.length:null;x.isNew=x.first&&now-x.first<14*864e5}
  const days=G.length?Math.max(1,Math.round((now-Math.min(...G.map(g=>g.t0)))/864e5)):0;
  $("hGs").innerHTML=`게임 성적표 <small>불러온 기간 전체 · ${days}일 · ${G.length}판 · 줄 클릭: 상세</small>`;
  const cnt=v=>L.filter(x=>x.verdict===v).length;
  $("gsf").innerHTML=`<button class="chip fbc${gsV?"":" on"}" data-v="">전체 ${L.length}</button>`+Object.keys(VD).map(v=>`<button class="chip fbc${gsV===v?" on":""}" data-v="${v}">${VD[v]} ${cnt(v)}</button>`).join("")+`<button class="chip fbc" data-csv title="아이 이름 없이 숫자만 · 놀이 기록은 30일 뒤 삭제">표 저장 (CSV)</button>`;
  const C=[["판정",null],["게임",null],["점수","score"],["아이","kids"],["판","n"],["다시 찾음","ret","처음 한 뒤 30분 넘게 지나 사이트에 또 온 아이 중, 이 게임을 또 한 비율"],["바로 다시","again","끝나고 바로 같은 게임 (아이 평균)"],["완주","fin"],["길이","sec"],["평가","rate","결과 화면 1~4점"]];
  let V=L.filter(x=>!gsV||x.verdict===gsV);if(gsS)V=V.slice().sort((a,b)=>(b[gsS]??-1)-(a[gsS]??-1));
  const pc=v=>v==null?"-":Math.round(v)+"%";
  $("gs").innerHTML=`<table><thead><tr>${C.map(([t,k,h],i)=>`<th class="${i>1?"n":""}"${k?` data-s="${k}"`:""}${h?` title="${h}"`:""}>${t}${k&&gsS===k?" ▼":""}</th>`).join("")}</tr></thead><tbody>${V.map(x=>`<tr data-m="${x.m}"><td><span class="vd ${x.verdict}">${VD[x.verdict]}</span></td><td>${esc(mname(x.m))}</td><td class="n">${x.n?x.score:"-"}<span class="sb"><i style="width:${x.score}%"></i></span></td><td class="n">${x.kids}</td><td class="n">${x.n}</td><td class="n${x.could<5?" mut":""}" title="${x.could}명 중">${x.could?pc(x.ret):"-"}</td><td class="n">${pc(x.again)}</td><td class="n" title="중간에 다른 게임으로 ${x.sw} · 모두 나감 ${x.quit}">${pc(x.fin)}</td><td class="n">${x.sec?Math.round(x.sec)+"초":"-"}</td><td class="n${x.rn<5?" mut":""}">${x.rn?x.rate.toFixed(1)+" ("+x.rn+")":"-"}</td></tr>`).join("")}</tbody></table>`;
  $("gsf").querySelectorAll("[data-v]").forEach(b=>b.onclick=()=>{gsV=b.dataset.v||null;scoreCard(G,RT)});
  $("gs").querySelectorAll("[data-s]").forEach(b=>b.onclick=()=>{gsS=gsS===b.dataset.s?null:b.dataset.s;scoreCard(G,RT)});
  $("gs").querySelectorAll("tbody tr").forEach(b=>b.onclick=()=>{sel.mode=b.dataset.m;draw();if(!$("mdet").hidden)$("mdet").scrollIntoView({behavior:"smooth",block:"center"})});
  $("gsf").querySelector("[data-csv]").onclick=()=>{const q=v=>v==null?"":Math.round(v*10)/10,t="\ufeff판정,게임,점수,아이,판,파티판,다시찾음%,바로다시%,완주%,다른게임으로,모두나감,평균초,평가,평가수\n"+L.map(x=>[VD[x.verdict],mname(x.m).replace(/^\S+\s/,""),x.score,x.kids,x.n,x.party,q(x.ret),q(x.again),q(x.fin),x.sw,x.quit,q(x.sec),q(x.rate),x.rn].join(",")).join("\n");
    const a=document.createElement("a"),d=new Date();a.href=URL.createObjectURL(new Blob([t],{type:"text/csv"}));a.download=`ggukgguk-score-${d.getFullYear()}${String(d.getMonth()+1).padStart(2,"0")}${String(d.getDate()).padStart(2,"0")}.csv`;a.click()}}

const FBC={fun:["😍","재밌음"],bug:["🐞","버그"],change:["🛠","바꿔줘"],idea:["💡","새 게임"],etc:["💬","기타"]};
let fbCat=null;
function fbList(FB){
  const cnt={};for(const f of FB)cnt[f.cat]=(cnt[f.cat]||0)+1;
  $("hFb").innerHTML=`피드백 <small>게임 안 💬 버튼 · ${FB.length}건${sel.mode?" · "+esc(mname(sel.mode)):""}</small>`;
  $("fbf").innerHTML=[`<button class="chip fbc${fbCat?"":" on"}" data-c="">전체 ${FB.length}</button>`].concat(Object.keys(FBC).filter(k=>cnt[k]).map(k=>`<button class="chip fbc${fbCat===k?" on":""}" data-c="${k}">${FBC[k][0]} ${FBC[k][1]} ${cnt[k]}</button>`)).join("");
  $("fbf").querySelectorAll("[data-c]").forEach(b=>b.onclick=()=>{fbCat=b.dataset.c||null;fbList(FB)});
  const L=FB.filter(f=>!fbCat||f.cat===fbCat).sort((a,b)=>b.ts-a.ts).slice(0,60);
  $("fbl").innerHTML=L.length?L.map(f=>{const c=FBC[f.cat]||["💬",f.cat],x=f.ctx||{};
    return `<div class="fbi ${esc(f.cat)}"><div class="fbh"><b>${c[0]} ${c[1]}</b>${f.m?`<span class="fbm" data-m="${esc(f.m)}">${esc(mname(f.m))}</span>`:""}<span class="mut">${esc(f.n||"?")} · ${dlabel(dkey(f.ts))} ${hm(f.ts)}</span></div>
      ${f.chips&&f.chips.length?`<div class="nppl">${f.chips.map(t=>`<span class="pp">${esc(t)}</span>`).join("")}</div>`:""}
      ${f.text?`<div class="fbt">${esc(f.text)}</div>`:""}
      ${f.cat==="bug"?`<div class="mut" style="font-size:11px">${esc([x.dev,x.v&&"v"+x.v,x.ph,x.err&&"에러: "+x.err].filter(Boolean).join(" · "))}</div>`:""}</div>`}).join(""):'<div class="mut">피드백 없음</div>';
  $("fbl").querySelectorAll(".fbm").forEach(e=>e.onclick=()=>{sel.mode=e.dataset.m;draw()});
}
function modeDetail(G,M){
  const el=$("mdet");if(!sel.mode||!M[sel.mode]){el.hidden=true;return}el.hidden=false;
  const m=sel.mode,v=M[m],L=G.filter(g=>g.m===m),E=L.filter(g=>g.ended);
  const wins={};const wb=new Set();for(const g of E)if(g.winner){const k=/팀 우승/.test(g.title)?g.title.replace(/^\S+\s/,"").replace(/!$/,""):g.winner+(g.winBot?" (봇)":"");if(g.winBot)wb.add(k);wins[k]=(wins[k]||0)+1}
  const wk=Object.keys(wins).sort((a,b)=>wins[b]-wins[a]).slice(0,8);
  el.innerHTML=`<h3>${esc(mname(m))} 상세 <small><b data-close style="cursor:pointer">닫기 ×</b></small></h3>
   <div class="kpi" style="margin-top:4px"><div><b>${v.n}</b><small>판</small></div><div><b>${Math.round(v.e/v.n*100)}%</b><small>완주율</small></div><div><b>${v.e?Math.round(v.sec/v.e)+"초":"-"}</b><small>평균 길이</small></div><div><b>${v.rpn?(sel.adj?v.arp:Math.round(v.rp/v.rpn*100))+"%":"-"}</b><small>바로 다시 하기${sel.adj?" (아이 평균)":""}</small></div><div><b>${v.kids}</b><small>해본 아이</small></div>${(window.kkRM||{})[m]?`<div><b>${(kkRM[m].s/kkRM[m].n).toFixed(1)}</b><small>평가 (${kkRM[m].n}표)</small></div>`:""}<div><b>${v.n-(v.pty||0)} · ${v.pty||0}</b><small>직접 고름 · 파티</small></div><div><b>${Math.round(v.top*100)}%</b><small>최다 한 아이 몫 (${esc(v.topKid||"-")})</small></div><div><b>${(v.pl/v.n).toFixed(1)}</b><small>평균 인원 (봇 포함)</small></div></div>
   <div class="grid" style="margin-top:8px"><div><div class="cv" style="height:200px"><canvas id="cMLen"></canvas></div></div><div><div class="cv" style="height:200px"><canvas id="cMWin"></canvas></div></div></div>
   <div class="mut" style="font-size:12px;margin-top:6px">${L.slice(-12).reverse().map(g=>`${hm(g.t0)} ${g.pt?"🎉 ":""}${g.ended?"■ "+esc(g.title):"<span style='color:#c44536'>끊김</span>"}`).join(" · ")}</div>`;
  el.querySelector("[data-close]").onclick=()=>{sel.mode=null;draw()};
  mk("cMLen",{type:"bar",data:{labels:E.map(g=>hm(g.t0)),datasets:[{label:"판 길이(초)",data:E.map(g=>g.sec),backgroundColor:E.map(g=>g.kidWin===false?"#ffb199":"#6b4cff"),borderRadius:4}]},
    options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},title:{display:true,text:"판마다 길이 (주황: 봇 우승)"},tooltip:{callbacks:{afterLabel:c=>E[c.dataIndex].title}}},scales:{y:{beginAtZero:true}}}});
  mk("cMWin",{type:"bar",data:{labels:wk,datasets:[{label:"우승",data:wk.map(k=>wins[k]),backgroundColor:wk.map(k=>wb.has(k)?"#ffb199":col(k)),borderRadius:4}]},
    options:{indexAxis:"y",responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},title:{display:true,text:"우승 횟수"}},scales:{x:{beginAtZero:true,ticks:{precision:0}}}}});
}

function heat(S){
  const H=Array.from({length:7},()=>Array(24).fill(0));
  for(const s of S){for(let t=s.t0;t<s.t1;){const d=new Date(t),nx=new Date(d.getFullYear(),d.getMonth(),d.getDate(),d.getHours()+1).getTime(),e=Math.min(nx,s.t1);H[(d.getDay()+6)%7][d.getHours()]+=(e-t)/60e3;t=e}}
  const mx=Math.max(1,...H.flat()),hs=[...Array(17).keys()].map(i=>i+7);
  let h=`<div class="hrow"><span></span>${hs.map(x=>`<span class="hh">${x%3===0?x:""}</span>`).join("")}</div>`;
  "월화수목금토일".split("").forEach((w,i)=>{h+=`<div class="hrow"><span class="hw">${w}</span>${hs.map(x=>{const v=H[i][x],a=v?(.15+.85*v/mx):0;return `<span class="hc" style="background:${v?`rgba(107,76,255,${a.toFixed(2)})`:"#f1ebe0"}" data-t="${w}요일 ${x}시 · ${Math.round(v)}분"></span>`}).join("")}</div>`});
  const el=$("heat");el.innerHTML=h+`<div id="htip" class="mut" style="font-size:12px;height:18px;margin-top:4px">칸 위에 올리면 시간</div>`;
  el.querySelectorAll(".hc").forEach(c=>{c.onmouseenter=c.onclick=()=>{$("htip").textContent=c.dataset.t}});
}

function gantt(day,G,S){
  $("hGantt").innerHTML=`누가 언제 · 어느 방 <small>${day?esc(dlabel(day)):""} · 위: 방마다 한 판씩 · 아래: 아이마다 접속</small>`;
  const el=$("gantt"),g=G.filter(x=>inDay(x.t0,x.t1,day)),s=S.filter(x=>inDay(x.t0,x.t1,day));
  if(!s.length&&!g.length){el.innerHTML='<p class="mut">기록 없음</p>';return}
  const lo=Math.min(...s.map(x=>x.t0),...g.map(x=>x.t0))-5*60e3,hi=Math.max(...s.map(x=>x.t1),...g.map(x=>x.t1))+5*60e3;
  const rooms=[...new Set(g.map(x=>x.room))],kids=[...new Set(s.map(x=>x.n))];
  const nar=(el.clientWidth||900)<600,LW=nar?86:118,W=Math.max(320,el.clientWidth||900),RH=22,top=22,rows=rooms.length+kids.length,H=top+rows*RH+(rooms.length?10:0)+6;
  const X=t=>LW+(t-lo)/(hi-lo)*(W-LW-8);
  let svg=`<svg width="${W}" height="${H}" style="display:block">`;
  // hour/half-hour ticks
  const step=(hi-lo)>4*3600e3?3600e3:(hi-lo)>90*60e3?30*60e3:10*60e3;
  for(let t=Math.ceil(lo/step)*step;t<hi;t+=step)svg+=`<line x1="${X(t)}" x2="${X(t)}" y1="${top-4}" y2="${H}" stroke="#eee5d6"/><text x="${X(t)}" y="12" font-size="10" text-anchor="middle" fill="#7a6f8f">${hm(t)}</text>`;
  let y=top;
  for(const r of rooms){svg+=`<text x="4" y="${y+15}" font-size="11" fill="${col(r)}" font-weight="600">${esc(r==="main"?"main 방":"방 "+r)}</text>`;
    for(const x of g.filter(q=>q.room===r)){const x0=X(x.t0),w=Math.max(2,X(x.t1)-x0);svg+=`<rect class="gt" x="${x0}" y="${y+3}" width="${w}" height="${RH-6}" rx="3" fill="${col(x.m)}" opacity="${x.ended?1:.35}" data-t="${esc(hm(x.t0)+" "+(x.pt?"🎉"+x.pt+" ":"")+mname(x.m)+(x.ended?" · "+x.sec+"초 · "+x.title:" · 끊김"))}" data-m="${esc(x.m)}"/>`}
    y+=RH}
  if(rooms.length){svg+=`<line x1="0" x2="${W}" y1="${y+5}" y2="${y+5}" stroke="#e4dccd"/>`;y+=10}
  for(const k of kids){const dim=sel.kid&&sel.kid!==k;svg+=`<text x="4" y="${y+15}" font-size="12" fill="${dim?"#c9bfae":"#2b1f4f"}">${esc(k.length>(nar?6:8)?k.slice(0,nar?6:8)+"…":k)}</text>`;
    for(const x of s.filter(q=>q.n===k)){const x0=X(x.t0),w=Math.max(3,X(x.t1)-x0);svg+=`<rect class="gt" x="${x0}" y="${y+4}" width="${w}" height="${RH-8}" rx="7" fill="${col(x.room)}" opacity="${dim?.18:.85}" data-t="${esc(k+" · "+(x.room==="main"?"main 방":"방 "+x.room)+" · "+hm(x.t0)+"~"+(x.live?"지금":hm(x.t1))+" · "+fmtMin((x.t1-x.t0)/1e3))}"/>`}
    y+=RH}
  svg+="</svg>";
  el.innerHTML=`<div style="overflow-x:auto">${svg}</div><div id="gtip" class="mut" style="font-size:12px;min-height:18px">막대 위에 올리면 내용 · 판 막대 클릭: 게임 상세</div>`;
  el.querySelectorAll(".gt").forEach(r=>{r.onmouseenter=()=>{$("gtip").textContent=r.dataset.t};r.onclick=()=>{$("gtip").textContent=r.dataset.t;if(r.dataset.m){sel.mode=r.dataset.m;draw();$("mdet").scrollIntoView({behavior:"smooth",block:"center"})}}});
}

// ---------- 지금: open rooms (relay list, every 10 s) + who's in them (last 3 h of logs) ----------
let nowBusy=false;
async function nowTick(){
  if(nowBusy||document.hidden)return;nowBusy=true;
  const SV=window.SERVER||"https://ggukgguk-relay.jungmin4425.workers.dev",key=(($("key")||{}).value||"").trim();
  try{
    const [list,logs]=await Promise.all([fetch(SV+"/rooms").then(r=>r.json()),key?fetch(`${SV}/logs?key=${encodeURIComponent(key)}&since=${Date.now()-3*3600e3}&limit=5000`).then(r=>r.ok?r.json():[]).catch(()=>[]):[]]);
    const L=logs.sort((a,b)=>a.ts-b.ts),open={},last={},mine=window.kkMyNames?window.kkMyNames():new Set();
    for(const x of L){const k=x.who+"|"+x.room,d=x.data||{};
      if(x.kind==="join")open[k]={n:d.n,ts:x.ts,me:!!d.me||mine.has(d.n),room:x.room};else if(x.kind==="leave")delete open[k];
      if(x.kind==="start")last[x.room]={m:d.m,t0:x.ts,players:d.players,end:null};
      if(x.kind==="end"&&last[x.room]&&last[x.room].m===d.m)last[x.room].end={t:x.ts,title:d.title,res:d.res||[],sec:d.sec}}
    const rooms=list.filter(r=>!/^zz/.test(r.room));
    const tot=rooms.reduce((a,r)=>a+r.n,0);
    $("hNow").innerHTML=`지금 <small>${tot?`<span class="dot"></span>`:""}열린 방 ${rooms.length} · 접속 ${tot} · 10초마다 갱신 · ${hm(Date.now())}:${String(new Date().getSeconds()).padStart(2,"0")}</small>`;
    if(!rooms.length){$("now").innerHTML='<div class="mut" style="padding:6px 0">열린 방 없음</div>';nowBusy=false;return}
    const fmtDur=ms=>{const s=Math.max(0,Math.round(ms/1e3));return s>=60?`${Math.floor(s/60)}분 ${s%60}초`:`${s}초`};
    $("now").innerHTML=rooms.map(r=>{
      // names: open joins in this room, newest first, at most the live count (a missed leave can't inflate it)
      const ppl=Object.values(open).filter(o=>o.room===r.room).sort((a,b)=>b.ts-a.ts).slice(0,r.n);
      const meIn=ppl.some(p=>p.me),lg=last[r.room];
      let st,cls;
      if(r.ph==="play"){st=`▶ 진행 · ${esc(mname(r.mode))}${lg&&lg.m===r.mode&&!lg.end?` · ${fmtDur(Date.now()-lg.t0)}`:""}`;cls="play"}
      else if(r.ph==="end"){st=`🏁 결과 · ${esc(mname(r.mode))}`;cls="end"}
      else{st="⏸ 대기";cls="wait"}
      const prev=lg&&lg.end?`<div class="mut nl">최근: ${esc(lg.end.title)} · ${hm(lg.end.t)}</div>`:lg&&r.ph!=="play"?`<div class="mut nl">최근: ${esc(mname(lg.m))} · ${hm(lg.t0)} 시작</div>`:"";
      const unknown=Math.max(0,r.n-ppl.length);
      return `<div class="nr ${cls}">
        <div class="nh"><b>${esc(r.name||(r.room==="main"?"기본방":"방 "+r.room))}</b>${r.lock?" 🔒":""}${meIn?' <span class="tagme">나</span>':""}<span class="mut nc">${esc(r.room)}</span></div>
        <div class="nst">${st}</div>
        <div class="nbar"><i style="width:${Math.min(100,r.n/(r.max||24)*100)}%"></i></div><div class="mut nl">${r.n} / ${r.max||24}명</div>
        <div class="nppl">${ppl.map(p=>`<span class="pp${p.me?" me":""}" title="${hm(p.ts)} 입장">${esc(p.n)}<small>${fmtMin((Date.now()-p.ts)/1e3)}</small></span>`).join("")}${unknown?`<span class="pp q">+${unknown}</span>`:""}</div>
        ${prev}</div>`}).join("");
  }catch(e){$("now").innerHTML='<div class="msg">방 목록 연결 실패</div>'}
  nowBusy=false;
}
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&$("now"))nowTick()});

window.kkDash={render(rows){lastRows=rows;if(!$("dash").hidden)draw()},show(){draw()}};
let rt,lw=innerWidth;addEventListener("resize",()=>{if(Math.abs(innerWidth-lw)<40)return;lw=innerWidth;clearTimeout(rt);rt=setTimeout(()=>{if(!$("dash").hidden&&lastRows.length)draw()},250)});
})();
