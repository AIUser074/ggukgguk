"use strict";
// ---------- word & drawing games: 캐치마인드, 라이어 게임 (한마디 / 이어 그리기) ----------
// Shared pieces: a whiteboard in the middle of the screen, ink strokes sent live as small "ink" messages,
// chat answers routed to the host (say() is wrapped), and clickable vote cards.
XKEYS.push("cm","lr");XTOPICS.push("cguess","lhint","lvote","ldone","lguess");
Object.assign(XOPT,{cr:1,lrt:1,lrd:2});G.opt=Object.assign({},XOPT,G.opt);
const BX=190,BY=96,BW=900,BH=500;
const INKC=["#1b1530","#ff3b5c","#2f7bff","#2fb36a","#ffcf3d","#8a5a2b","#c45cff","#ff8a2a","#ffffff"];
const shuffled=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const norm=s=>String(s||"").replace(/\s+/g,"").toLowerCase();
const CHO="ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
const chosung=w=>[...w].map(ch=>{const c=ch.charCodeAt(0)-0xac00;return c>=0&&c<11172?CHO[Math.floor(c/588)]:ch}).join("");
const socialArena={id:"social",w:W,sky:["#241c48","#3a2a6a"],top:"#ffcf3d",gnd:["#1e1740","#a99cc8"],
  plats:[{x:0,y:680,w:W,h:40,ground:true}],
  spawn(){return{x:40+Math.random()*(W-120),y:680-PH}},
  bg(t){drawBoard()}};

// ---- ink: live strokes on the board ----
const ink={pg:"",s:new Map(),mine:null,n:0,ask:0};
function inkPage(){const h=XT[G.m];return h&&h.page&&G.ph!=="free"?h.page():""}
function inkSync(){const pg=inkPage();if(pg!==ink.pg){ink.pg=pg;ink.s.clear();ink.mine=null;ink.ask=pg&&!isHost?performance.now()+800:0}
  if(ink.ask&&performance.now()>ink.ask){ink.ask=0;if(!ink.s.size)send("inkreq",{pg:ink.pg})}}
let inkBound=false;
function inkBind(){if(inkBound||!room)return;inkBound=true;
  room.on("ink",m=>{const d=m.data||{};if(m.sameTab||d.pg!==ink.pg||!d.id)return;const id=String(d.id);let s=ink.s.get(id);
    if(!s||d.f){s={c:clamp(d.c|0,0,INKC.length-1),w:clamp(d.w|0,2,30),p:[]};ink.s.set(id,s)}
    const p=Array.isArray(d.p)?d.p:[];for(let i=0;i+1<p.length&&s.p.length<6000;i+=2)s.p.push(clamp(p[i]|0,0,BW),clamp(p[i+1]|0,0,BH))});
  room.on("inkclr",m=>{const d=m.data||{};if(!m.sameTab&&d.pg===ink.pg)ink.s.clear()});
  room.on("inkreq",m=>{const d=m.data||{};if(!isHost||m.sameTab||d.pg!==ink.pg)return; // someone joined late: the host replays the page
    for(const [id,s] of ink.s)for(let i=0;;i+=400){send("ink",{pg:ink.pg,id,c:s.c,w:s.w,p:s.p.slice(i,i+400),f:i===0?1:0});if(i+400>=s.p.length)break}});
}
function inkStart(x,y,c,w){const id=myPeer+":"+(++ink.n),s={c,w,p:[x,y]};ink.s.set(id,s);ink.mine={id,s,sent:0,first:true};inkFlush()}
function inkAdd(x,y){const m=ink.mine;if(!m)return 0;const p=m.s.p,d=Math.hypot(x-p[p.length-2],y-p[p.length-1]);if(d<3)return 0;p.push(x,y);return d}
function inkFlush(){const m=ink.mine;if(!m)return;const p=m.s.p;if(m.sent>=p.length)return;
  send("ink",{pg:ink.pg,id:m.id,c:m.s.c,w:m.s.w,p:p.slice(m.sent),f:m.first?1:0});m.first=false;m.sent=p.length}
setInterval(inkFlush,50);
function inkEnd(){inkFlush();ink.mine=null}
function inkClear(){ink.s.clear();ink.mine=null;send("inkclr",{pg:ink.pg})}
const toBoard=(x,y)=>[Math.round(clamp(x-BX,0,BW)),Math.round(clamp(y-BY,0,BH))];
const inBoard=(x,y)=>x>=BX&&x<=BX+BW&&y>=BY&&y<=BY+BH;
function drawBoard(){
  ctx.fillStyle="#000";roundRect(ctx,BX-5,BY-5,BW+10,BH+16,16);ctx.fill();
  ctx.fillStyle="#fffdf6";roundRect(ctx,BX,BY,BW,BH,12);ctx.fill();
  ctx.save();ctx.beginPath();ctx.rect(BX,BY,BW,BH);ctx.clip();ctx.lineCap="round";ctx.lineJoin="round";
  for(const s of ink.s.values()){const p=s.p;if(p.length<2)continue;ctx.strokeStyle=INKC[s.c]||"#000";ctx.lineWidth=s.w;ctx.beginPath();ctx.moveTo(BX+p[0],BY+p[1]);
    if(p.length===2)ctx.lineTo(BX+p[0]+.1,BY+p[1]);for(let i=2;i<p.length;i+=2)ctx.lineTo(BX+p[i],BY+p[i+1]);ctx.stroke()}
  ctx.restore();
}

// ---- pointer: drawing / clicking on the board (runs before the game's own click = shove) ----
const pen={on:false};
cv.addEventListener("pointerdown",e=>{const h=XT[G.m];if(!h||!h.social||G.ph!=="play"||!entered||uiModalOpen()||Date.now()<G.st)return;
  if(e.pointerType==="mouse"&&e.button!==0)return;
  const q=canvasPoint(e),r=h.press&&h.press(q.x,q.y);if(!r)return;
  e.preventDefault();e.stopImmediatePropagation();
  if(r==="draw"){pen.on=true;try{cv.setPointerCapture(e.pointerId)}catch(_){}}
},{capture:true});
cv.addEventListener("pointermove",e=>{if(!pen.on)return;const h=XT[G.m],q=canvasPoint(e);if(h&&h.drag)h.drag(q.x,q.y);else pen.on=false},{capture:true});
const penUp=()=>{if(!pen.on)return;pen.on=false;const h=XT[G.m];if(h&&h.lift)h.lift()};
cv.addEventListener("pointerup",penUp,{capture:true});cv.addEventListener("pointercancel",penUp,{capture:true});
// chat answers: during these games some lines go to the host instead of the chat bubbles
const _say=say;
say=function(text){const h=XT[G.m],t=clean(String(text||""),30).trim();if(t&&h&&h.social&&G.ph==="play"&&h.say&&h.say(t))return;_say(text)};

// ---- small drawing helpers (screen space; these games never scroll) ----
function panel(x,y,w,h){ctx.fillStyle="rgba(18,13,34,.85)";roundRect(ctx,x,y,w,h,12);ctx.fill();ctx.strokeStyle="#000";ctx.lineWidth=3;ctx.stroke()}
function banner(text,color,sub){panel(BX,12,BW,74);ctx.textAlign="center";outlined(ctx,text,W/2,sub?46:58,color||"#fff",28,FONT_D,6);if(sub)outlined(ctx,sub,W/2,74,"#a99cc8",16,FONT_B,4)}
function timeBar(end,total){const f=clamp((end-Date.now())/total,0,1);ctx.fillStyle="#000";roundRect(ctx,BX,BY+BH+14,BW,12,6);ctx.fill();
  ctx.fillStyle=f<.25?"#ff5a6e":"#5ef0c0";roundRect(ctx,BX+2,BY+BH+16,(BW-4)*f,8,4);ctx.fill();
  ctx.textAlign="right";outlined(ctx,"⏱ "+secs(end-Date.now()),BX+BW,BY+BH+46,f<.25?"#ff5a6e":"#f4eefc",18,FONT_D,4)}
function flat(text,x,y,color,size){ctx.font=`${size}px ${FONT_B}`;ctx.fillStyle=color;ctx.fillText(text,x,y)} // plain text, no outline (for dark text on the white board)
function dot(p,x,y,r){ctx.fillStyle="#000";ctx.beginPath();ctx.arc(x,y,r+2,0,7);ctx.fill();ctx.fillStyle=peerColor(p);ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill()}
function wrapText(s,max){ctx.font=`20px ${FONT_B}`;if(ctx.measureText(s).width<=max)return s;while(s.length&&ctx.measureText(s+"…").width>max)s=s.slice(0,-1);return s+"…"}

// ================= 🎨 캐치마인드 =================
const CM_WORDS=("사과 바나나 포도 수박 딸기 당근 고양이 강아지 토끼 기린 코끼리 펭귄 물고기 상어 고래 문어 거북이 나비 거미 달팽이 해바라기 장미 나무 선인장 버섯 구름 무지개 번개 눈사람 태양 "+
  "달 별 화산 섬 집 학교 병원 성 다리 등대 자동차 버스 기차 비행기 배 자전거 로켓 헬리콥터 우산 안경 모자 신발 양말 장갑 시계 가위 연필 책 컴퓨터 휴대폰 텔레비전 카메라 기타 피아노 "+
  "드럼 축구공 텐트 침대 의자 소파 냉장고 세탁기 전구 열쇠 왕관 반지 선물 케이크 피자 햄버거 라면 아이스크림 도넛 김밥 치킨 계란 빵 우유 커피 사탕 바다 산 폭포 사막 피라미드 에펠탑 "+
  "로봇 외계인 유령 해골 마녀 공주 해적 경찰 소방관 의사 요리사 눈물 하트 수영 스키 낚시 생일 크리스마스 산타 루돌프 똥 방귀 코 귀 이빨 손 발 용 공룡 상어 부엉이 돼지 소 말 닭 "+
  "오리 개구리 뱀 거울 칫솔 시소 미끄럼틀 그네 연 풍선 촛불 화분 편지 돈 지도 망원경 현미경 주사기 마스크 청소기 다리미 젓가락 숟가락 포크 컵 주전자 냄비 프라이팬").split(" ");
const CM_T=80000,CM_SHOW=4500;
function cmWord(used){let w;for(let k=0;k<30;k++){w=Math.floor(Math.random()*CM_WORDS.length);if(!used.includes(w))break}return w}
const CM_SW=[[1110,120],[1160,120],[1210,120],[1110,170],[1160,170],[1210,170],[1110,220],[1160,220],[1210,220]]; // palette swatches (centre)
addMode("catch",{name:"캐치마인드",icon:"🎨",desc:"한 명이 그리고 나머지가 채팅으로 맞히기",min:2,
  opts:[{k:"cr",label:"라운드",vals:[1,2,3],fmt:v=>v+"바퀴"}],keys:["🎨 그리는 사람은 판에 그리기 · 나머지는 ",{k:"chat"}," 채팅으로 정답!"]},{key:"cm",social:true,
  arena(){return socialArena},
  page(){const c=G.cm;return c?G.r+":"+c.i:""},
  start(){const ps=allPeers(),ord=[];for(let k=0;k<([1,2,3].includes(G.opt.cr)?G.opt.cr:1);k++)ord.push(...shuffled(ps));
    const w=cmWord([]);G.cm={ord,i:0,w,ph:"draw",end:G.st+CM_T,sc:{},got:[],feed:[],used:[w]}},
  host(){const c=G.cm;if(!c)return;const now=Date.now();if(now<G.st)return;const ps=allPeers();
    if(c.ph==="draw"){const dr=c.ord[c.i],need=ps.filter(p=>p!==dr);
      if(!ps.includes(dr)||now>=c.end||(need.length&&need.every(p=>c.got.includes(p)))){c.ph="show";c.end=now+CM_SHOW;pushPresence(true)}return}
    if(now<c.end)return;
    let i=c.i+1;while(i<c.ord.length&&!ps.includes(c.ord[i]))i++;
    if(i>=c.ord.length){const ids=ps.slice().sort((a,b)=>(c.sc[b]|0)-(c.sc[a]|0));
      hostEnd(ids.map(p=>({n:peerName(p),v:(c.sc[p]|0)+"점"})),`🎨 ${peerName(ids[0])} 우승!`);return}
    c.i=i;c.w=cmWord(c.used);c.used.push(c.w);c.ph="draw";c.end=now+CM_T;c.got=[];c.feed=[];pushPresence(true)},
  on(topic,from,d){const c=G.cm;if(topic!=="cguess"||!c||c.ph!=="draw")return;const dr=c.ord[c.i];if(from===dr||c.got.includes(from))return;
    const t=clean(String(d.t||""),20).trim();if(!t)return;
    if(norm(t)===norm(CM_WORDS[c.w])){c.got.push(from);const left=Math.max(0,c.end-Date.now());
      c.sc[from]=(c.sc[from]|0)+Math.max(3,12-c.got.length*2)+Math.round(left/CM_T*8);c.sc[dr]=(c.sc[dr]|0)+4;c.feed.push([from,"",1])}
    else c.feed.push([from,t,0]);
    if(c.feed.length>8)c.feed.shift()},
  round(){placeMe(socialArena.spawn());xtL.pc=0;xtL.pw=6;inkBind()},
  tick(){const c=G.cm;if(!c)return;inkSync();const key=c.i+c.ph;
    if(xtL.k!==key){xtL.k=key;if(c.ph==="draw"){if(c.ord[c.i]===myPeer){toast("🎨 네 차례! 판에 그려줘");if(typeof sfx==="function")sfx("power")}xtL.gn=0}
      else if(typeof sfx==="function")sfx(c.got.length?"correct":"wrong")}
    if(c.got.length>(xtL.gn|0)){xtL.gn=c.got.length;const p=c.got[c.got.length-1];toast(p===myPeer?"🎉 정답!":`✅ ${peerName(p)} 정답!`);if(typeof sfx==="function")sfx("coin")}},
  press(x,y){const c=G.cm;if(!c||c.ph!=="draw"||c.ord[c.i]!==myPeer)return null;
    for(let k=0;k<CM_SW.length;k++){const [sx,sy]=CM_SW[k];if(Math.abs(x-sx)<22&&Math.abs(y-sy)<22){xtL.pc=k;return"ui"}}
    if(y>252&&y<292){if(x>1088&&x<1158){xtL.pw=5;return"ui"}if(x>1162&&x<1232){xtL.pw=16;return"ui"}}
    if(y>306&&y<346&&x>1088&&x<1262){inkClear();return"ui"}
    if(!inBoard(x,y))return null;const [bx,by]=toBoard(x,y);inkStart(bx,by,xtL.pc|0,xtL.pc===8?28:(xtL.pw||6));return"draw"},
  drag(x,y){const [bx,by]=toBoard(x,y);inkAdd(bx,by)},
  lift(){inkEnd()},
  say(t){const c=G.cm;if(!c||c.ph!=="draw")return false;const word=CM_WORDS[c.w];
    if(c.ord[c.i]===myPeer||c.got.includes(myPeer)){if(norm(t).includes(norm(word))){toast("🤐 정답은 말하면 안 돼!");return true}return false}
    toHost("cguess",{t});return true},
  overlay(){const c=G.cm;if(!c)return;const dr=c.ord[c.i],word=CM_WORDS[c.w]||"",me1=dr===myPeer,know=me1||c.got.includes(myPeer);
    if(c.ph==="show")banner(`정답: ${word}`,"#5ef0c0",c.got.length?`${c.got.length}명 맞힘`:"아무도 못 맞힘");
    else if(me1)banner(`🎨 그려줘: ${word}`,"#ffcf3d","글자 쓰면 안 돼!");
    else{const el=1-(c.end-Date.now())/CM_T,mask=el>.45?chosung(word):[...word].map(()=>"○").join(" ");
      banner(know?`✅ ${word}`:mask,know?"#5ef0c0":"#fff",`${peerName(dr)} 그리는 중 · ${[...word].length}글자${el>.45&&!know?" · 초성 힌트":""}`)}
    if(c.ph==="draw")timeBar(c.end,CM_T);
    // left: scores and the guess feed
    panel(8,BY,172,BH);ctx.textAlign="left";outlined(ctx,"🏆 점수",20,BY+28,"#ffcf3d",18,FONT_D,4);
    const ids=allPeers().sort((a,b)=>(c.sc[b]|0)-(c.sc[a]|0));let y=BY+56;
    for(const p of ids.slice(0,6)){dot(p,24,y-6,7);ctx.textAlign="left";outlined(ctx,wrapText(peerName(p),90),36,y,p===dr?"#ffcf3d":c.got.includes(p)?"#5ef0c0":"#fff",15,FONT_B,3);
      ctx.textAlign="right";outlined(ctx,String(c.sc[p]|0),172,y,"#fff",15,FONT_B,3);y+=24}
    y=Math.max(y+10,BY+220);ctx.textAlign="left";outlined(ctx,"💬 답",20,y,"#ffcf3d",16,FONT_D,4);y+=24;
    for(const [p,t,ok] of c.feed){ctx.textAlign="left";const s=ok?`${peerName(p)} 정답!`:`${peerName(p)}: ${t}`;ctx.font=`14px ${FONT_B}`;
      let line=s;while(line.length&&ctx.measureText(line).width>150)line=line.slice(0,-1);outlined(ctx,line,18,y,ok?"#5ef0c0":"#f4eefc",14,FONT_B,3);y+=22;if(y>BY+BH-8)break}
    // right: palette for the drawer
    if(me1&&c.ph==="draw"){panel(1088,BY,174,264);
      CM_SW.forEach(([sx,sy],k)=>{ctx.fillStyle="#000";roundRect(ctx,sx-20,sy-20,40,40,9);ctx.fill();ctx.fillStyle=INKC[k];roundRect(ctx,sx-17,sy-17,34,34,7);ctx.fill();
        if(k===8){ctx.textAlign="center";flat("지우개",sx,sy+5,"#1b1530",11)}
        if((xtL.pc|0)===k){ctx.strokeStyle="#ffcf3d";ctx.lineWidth=4;roundRect(ctx,sx-23,sy-23,46,46,10);ctx.stroke()}});
      for(const [x0,w,lab] of [[1090,5,"가늘게"],[1164,16,"굵게"]]){ctx.fillStyle=(xtL.pw||6)===w?"#ffcf3d":"#30265a";roundRect(ctx,x0,254,68,36,8);ctx.fill();ctx.textAlign="center";flat(lab,x0+34,278,(xtL.pw||6)===w?"#1b1530":"#fff",15)}
      ctx.fillStyle="#7a2333";roundRect(ctx,1090,308,170,36,8);ctx.fill();ctx.textAlign="center";outlined(ctx,"🗑 다 지우기",1175,332,"#fff",16,FONT_B,3)}
    else{panel(1088,BY,174,120);ctx.textAlign="center";outlined(ctx,know?"정답 맞힘! 🎉":"채팅으로",1175,BY+46,"#fff",17,FONT_D,4);if(!know)outlined(ctx,"정답 입력!",1175,BY+74,"#ffcf3d",17,FONT_D,4)}
    hint(me1&&c.ph==="draw"?"🎨 판에 그려! 오른쪽에서 색 고르기":know?"💬 다른 사람들 기다리는 중":["💬 ",{k:"chat"}," 눌러서 정답 입력"])}
});

// ================= 🤥 라이어 게임 (한마디 / 이어 그리기) =================
const LIAR_CATS={
  "음식":"김치찌개 떡볶이 짜장면 피자 햄버거 초밥 삼겹살 치킨 라면 비빔밥 냉면 김밥 돈까스 마라탕 붕어빵",
  "동물":"사자 호랑이 기린 코끼리 펭귄 판다 원숭이 고양이 강아지 토끼 하마 캥거루 독수리 상어 거북이",
  "장소":"학교 병원 도서관 놀이공원 영화관 공항 찜질방 PC방 노래방 편의점 수영장 지하철 캠핑장 박물관 동물원",
  "직업":"의사 경찰 소방관 요리사 선생님 가수 유튜버 프로게이머 택배기사 미용사 변호사 우주비행사 농부 군인 개발자",
  "물건":"우산 냉장고 휴대폰 안경 칫솔 의자 시계 가위 베개 거울 이어폰 지갑 리모컨 연필 전자레인지",
  "스포츠":"축구 야구 농구 배구 수영 스키 볼링 탁구 테니스 골프 태권도 복싱 마라톤 양궁 컬링"};
const LCK=Object.keys(LIAR_CATS),LTT=25000,LDT=20000,LINK=900;
const LCOL=[1,2,3,6,7,5,4,0]; // ink colour per player in the drawing version
const liarWord=s=>LIAR_CATS[LCK[s.c]].split(" ")[s.w];
function voteCards(){const ps=allPeers(),n=ps.length,cols=Math.min(4,n)||1,rows=Math.ceil(n/cols),cw=200,ch=104,gx=16,gy=18;
  const x0=BX+(BW-(cols*cw+(cols-1)*gx))/2,y0=BY+(BH-(rows*ch+(rows-1)*gy))/2+16;
  return ps.map((p,i)=>({p,x:x0+(i%cols)*(cw+gx),y:y0+Math.floor(i/cols)*(ch+gy),w:cw,h:ch}))}
function liarNext(s,now){s.i++;while(s.i<s.ord.length&&!allPeers().includes(s.ord[s.i]))s.i++;
  if(s.i>=s.ord.length){s.ph="vote";s.end=now+25000}else s.end=now+(s.v?LDT:LTT);pushPresence(true)}
function liarFinish(s,liarWin,why){s.ph="done";const others=allPeers().filter(p=>p!==s.liar);
  const L={n:peerName(s.liar),v:"🤥 라이어"},C=others.map(p=>({n:peerName(p),v:"🕵 시민"}));
  hostEnd(liarWin?[L,...C]:[...C,L],`${liarWin?"🤥 라이어 승리":"🕵 시민 승리"}! ${why} · 제시어: ${liarWord(s)}`)}
function liarMode(id,v){
  addMode(id,{name:v?"라이어 그림":"라이어 게임",icon:v?"🖌️":"🤥",desc:v?"한 획씩 이어 그리고 라이어 찾기":"한마디씩 하고 라이어 찾기",min:3,
    opts:[{k:v?"lrd":"lrt",label:v?"그리기":"말하기",vals:[1,2],fmt:x=>x+"바퀴"}],
    keys:v?["🖌️ 내 차례에 한 획만 그리기 · 끝나면 라이어 투표"]:["🤥 내 차례에 ",{k:"chat"}," 한마디 · 끝나면 라이어 투표"]},{key:"lr",social:true,
    arena(){return socialArena},
    page(){return v&&G.lr?G.r+":lr":""},
    start(){let ps=shuffled(allPeers());const c=Math.floor(Math.random()*LCK.length),w=Math.floor(Math.random()*LIAR_CATS[LCK[c]].split(" ").length),liar=ps[Math.floor(Math.random()*ps.length)];
      if(ps[0]===liar&&ps.length>1)[ps[0],ps[1]]=[ps[1],ps[0]]; // the liar never goes first
      const n=[1,2].includes(G.opt[v?"lrd":"lrt"])?G.opt[v?"lrd":"lrt"]:(v?2:1),ord=[];for(let k=0;k<n;k++)ord.push(...ps);
      G.lr={v:v?1:0,c,w,liar,ord,col:ps,i:0,ph:"intro",end:G.st+7000,h:[],vt:{},acc:null}},
    host(){const s=G.lr;if(!s||s.ph==="done")return;const now=Date.now(),ps=allPeers();if(now<G.st)return;
      if(!ps.includes(s.liar)){liarFinish(s,false,"라이어가 나갔어");return}
      if(s.ph==="intro"){if(now>=s.end){s.ph="turn";s.i=-1;liarNext(s,now)}return}
      if(s.ph==="turn"){if(!ps.includes(s.ord[s.i])||now>=s.end)liarNext(s,now);return}
      if(s.ph==="vote"){if(now>=s.end||ps.every(p=>s.vt[p])&&now>=s.end-23000){const cnt={};for(const p of ps){const t=s.vt[p];if(t&&ps.includes(t))cnt[t]=(cnt[t]|0)+1}
          const top=Math.max(0,...Object.values(cnt)),who=Object.keys(cnt).filter(p=>cnt[p]===top);s.acc=top>0&&who.length===1?who[0]:null;s.ph="reveal";s.end=now+5000;pushPresence(true)}return}
      if(s.ph==="reveal"){if(now>=s.end){if(s.acc===s.liar){s.ph="guess";s.end=now+20000;pushPresence(true)}else liarFinish(s,true,s.acc?"엉뚱한 사람 지목":"투표 동점")}return}
      if(s.ph==="guess"&&now>=s.end)liarFinish(s,false,"라이어가 제시어 못 맞힘")},
    on(topic,from,d){const s=G.lr;if(!s)return;const now=Date.now();
      if(topic==="lhint"&&!s.v&&s.ph==="turn"&&s.ord[s.i]===from){const t=clean(String(d.t||""),24).trim();if(!t)return;s.h.push([from,t]);if(s.h.length>16)s.h.shift();liarNext(s,now)}
      else if(topic==="ldone"&&s.v&&s.ph==="turn"&&s.ord[s.i]===from)liarNext(s,now);
      else if(topic==="lvote"&&s.ph==="vote"){const t=String(d.t||"");if(t!==from&&allPeers().includes(t))s.vt[from]=t}
      else if(topic==="lguess"&&s.ph==="guess"&&from===s.liar){const t=clean(String(d.t||""),20).trim();if(!t)return;const ok=norm(t)===norm(liarWord(s));
        liarFinish(s,ok,ok?`라이어가 제시어 맞힘 (${t})`:`라이어 오답 (${t})`)}},
    round(){placeMe(socialArena.spawn());inkBind();xtL.drew=false;xtL.used=0},
    tick(){const s=G.lr;if(!s)return;inkSync();const key=s.ph+":"+s.i,cur=s.ord[s.i];
      if(xtL.k!==key){xtL.k=key;if(xtL.ac&&!$("chatForm").hidden)closeChat();xtL.ac=false; // close the chat box I opened for the last turn
        if(s.ph==="intro")toast(s.liar===myPeer?"🤫 너는 라이어! 들키지 마":"🕵 제시어 확인하고 라이어를 찾아");
        if(s.ph==="turn"&&cur===myPeer){xtL.drew=false;xtL.used=0;if(typeof sfx==="function")sfx("power");
          if(s.v)toast("🖌️ 네 차례! 한 획만 그려");else{toast("🤥 네 차례! 한마디 해");if($("chatForm").hidden){openChat();xtL.ac=true}}}
        if(s.ph==="vote"){toast("🗳 라이어라고 생각하는 사람을 눌러!");if(typeof sfx==="function")sfx("tag")}
        if(s.ph==="reveal"&&typeof sfx==="function")sfx(s.acc===s.liar?"correct":"wrong");
        if(s.ph==="guess"&&s.liar===myPeer){toast("🤫 들켰다! 제시어를 맞히면 역전");if($("chatForm").hidden){openChat();xtL.ac=true}}}},
    press(x,y){const s=G.lr;if(!s)return null;
      if(s.ph==="vote"){for(const c of voteCards())if(x>=c.x&&x<=c.x+c.w&&y>=c.y&&y<=c.y+c.h){if(c.p!==myPeer){xtL.myv=c.p;toHost("lvote",{t:c.p})}return"ui"}return null}
      if(!s.v||s.ph!=="turn"||s.ord[s.i]!==myPeer||xtL.drew||!inBoard(x,y))return null;
      const [bx,by]=toBoard(x,y);inkStart(bx,by,LCOL[Math.max(0,s.col.indexOf(myPeer))%LCOL.length],7);return"draw"},
    drag(x,y){if(!ink.mine)return;const [bx,by]=toBoard(x,y);xtL.used=(xtL.used||0)+inkAdd(bx,by);if(xtL.used>=LINK){pen.on=false;this.lift()}},
    lift(){if(!ink.mine)return;inkEnd();if(!xtL.drew){xtL.drew=true;toHost("ldone",{})}},
    say(t){const s=G.lr;if(!s)return false;
      if(!s.v&&s.ph==="turn"&&s.ord[s.i]===myPeer){toHost("lhint",{t});return true}
      if(s.ph==="guess"&&s.liar===myPeer){toHost("lguess",{t});return true}
      return false},
    overlay(){const s=G.lr;if(!s)return;const cur=s.ord[s.i],liar=s.liar===myPeer,cat=LCK[s.c];
      banner(liar?`🤫 너는 라이어! · 주제: ${cat}`:`주제: ${cat} · 제시어: ${liarWord(s)}`,liar?"#ff5a6e":"#ffcf3d",
        s.ph==="intro"?"곧 시작해":s.ph==="turn"?`${cur===myPeer?"내":peerName(cur)+"의"} 차례 (${s.i+1}/${s.ord.length})`:s.ph==="vote"?"🗳 투표 중":s.ph==="reveal"?"결과 공개":"라이어의 마지막 기회");
      if(s.ph==="turn"||s.ph==="vote"||s.ph==="guess")timeBar(s.end,s.ph==="turn"?(s.v?LDT:LTT):s.ph==="vote"?25000:20000);
      // left: the speaking / drawing order
      panel(8,BY,172,BH);ctx.textAlign="left";outlined(ctx,s.v?"🖌️ 순서":"🗣 순서",20,BY+28,"#ffcf3d",18,FONT_D,4);let y=BY+56;
      for(const p of s.col){if(s.v){ctx.fillStyle=INKC[LCOL[s.col.indexOf(p)%LCOL.length]];ctx.fillRect(16,y-12,12,12)}else dot(p,22,y-6,7);
        ctx.textAlign="left";outlined(ctx,wrapText(peerName(p)+(p===myPeer?" (나)":""),130),36,y,p===cur&&s.ph==="turn"?"#ffcf3d":"#fff",15,FONT_B,3);y+=26}
      // text version: the hints so far, written on the board
      if(!s.v&&(s.ph==="turn"||s.ph==="intro")){let hy=BY+44;for(const [p,t] of s.h){dot(p,BX+30,hy-7,9);ctx.textAlign="left";
          flat(`${peerName(p)}: ${t}`,BX+48,hy,"#1b1530",22);hy+=34;if(hy>BY+BH-40)break}
        if(s.ph==="turn")flat(cur===myPeer?"▶ 내 차례! 채팅으로 한마디":`▶ ${peerName(cur)} 생각 중...`,BX+30,BY+BH-22,"#8a7ab0",20)}
      if(s.v&&s.ph==="turn"&&cur===myPeer&&!xtL.drew){const f=1-clamp((xtL.used||0)/LINK,0,1);panel(1088,BY,174,80);ctx.textAlign="center";outlined(ctx,"🖋 남은 잉크",1175,BY+30,"#fff",16,FONT_D,4);
        ctx.fillStyle="#000";roundRect(ctx,1100,BY+44,150,16,8);ctx.fill();ctx.fillStyle=f<.25?"#ff5a6e":"#5ef0c0";roundRect(ctx,1102,BY+46,146*f,12,6);ctx.fill()}
      // vote cards
      if(s.ph==="vote"||s.ph==="reveal"||s.ph==="guess"){ctx.fillStyle="rgba(27,21,48,.55)";roundRect(ctx,BX,BY,BW,BH,12);ctx.fill();
        const cnt={};for(const p in s.vt)cnt[s.vt[p]]=(cnt[s.vt[p]]|0)+1;
        for(const c of voteCards()){const acc=s.ph!=="vote"&&c.p===s.acc,mine=xtL.myv===c.p&&s.ph==="vote";
          ctx.fillStyle="#000";roundRect(ctx,c.x-3,c.y-3,c.w+6,c.h+9,14);ctx.fill();ctx.fillStyle=acc?"#7a2333":"#30265a";roundRect(ctx,c.x,c.y,c.w,c.h,12);ctx.fill();
          if(mine||acc){ctx.strokeStyle=acc?"#ff5a6e":"#ffcf3d";ctx.lineWidth=5;roundRect(ctx,c.x,c.y,c.w,c.h,12);ctx.stroke()}
          dot(c.p,c.x+30,c.y+36,14);ctx.textAlign="left";outlined(ctx,wrapText(peerName(c.p),140),c.x+52,c.y+42,"#fff",20,FONT_D,4);
          if(c.p===myPeer)outlined(ctx,"나",c.x+16,c.y+86,"#a99cc8",14,FONT_B,3);
          if(s.ph!=="vote"){ctx.textAlign="right";outlined(ctx,`🗳 ${cnt[c.p]|0}`,c.x+c.w-14,c.y+88,"#ffcf3d",20,FONT_D,4)}}
        if(s.ph==="reveal"||s.ph==="guess"){ctx.textAlign="center";const hit=s.acc===s.liar;
          outlined(ctx,s.acc?`${peerName(s.acc)} 지목 → ${hit?"라이어 맞음! 🎯":"라이어 아님! 😱"}`:"동점! 아무도 지목 안 됨",W/2,BY+BH-28,hit?"#5ef0c0":"#ff5a6e",30,FONT_D,7)}
        if(s.ph==="guess"){ctx.textAlign="center";outlined(ctx,liar?"제시어를 채팅으로 맞혀! 맞히면 역전승":"라이어가 제시어를 맞히는 중...",W/2,BY+40,"#ffcf3d",24,FONT_D,6)}}
      hint(s.ph==="vote"?"🗳 라이어 같은 사람 카드를 눌러":s.ph==="turn"&&cur===myPeer?(s.v?"🖌️ 판에 한 획 그리기 (떼면 끝)":["💬 ",{k:"chat"}," 한마디 입력"]):"💬 채팅으로 자유롭게 떠들어도 돼")}
  });
}
liarMode("liar",false);liarMode("liar2",true);
