"use strict";
// ---------- word & drawing games: 캐치마인드, 라이어 게임 (한마디 / 이어 그리기) ----------
// Shared pieces: a whiteboard in the middle of the screen, ink strokes sent live as small "ink" messages,
// chat answers routed to the host (say() is wrapped), and clickable vote cards.
XKEYS.push("cm","lr");XTOPICS.push("cguess","lhint","lvote","ldone","lguess");
Object.assign(XOPT,{cr:1,lrt:1,lrd:2});G.opt=Object.assign({},XOPT,G.opt);
const BX=190,BY=96,BW=900,BH=500;
const INKC=["#1b1530","#ff3b5c","#2f7bff","#2fb36a","#ffcf3d","#8a5a2b","#c45cff","#ff8a2a","#ffffff","#8a8a99","#ff9ec4","#ffd1a6","#9b1d2a","#1d3f8f","#7fd0ff","#0f6b3a","#a8e05f","#fff27a","#4e2c12","#d9a066"];
const shuffled=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const norm=s=>String(s||"").replace(/\s+/g,"").toLowerCase();
const CHO="ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
const chosung=w=>[...w].map(ch=>{const c=ch.charCodeAt(0)-0xac00;return c>=0&&c<11172?CHO[Math.floor(c/588)]:ch}).join("");
const socialArena={id:"social",w:W,sky:["#241c48","#3a2a6a"],top:"#ffcf3d",gnd:["#1e1740","#a99cc8"],
  plats:[{x:0,y:680,w:W,h:40,ground:true}],
  spawn(){return{x:40+Math.random()*(W-120),y:680-PH}},
  bg(t){drawBoard()}};

// ---- ink: live strokes on the board ----
const ink={pg:"",s:new Map(),mine:null,n:0,ask:0,my:[]};
function inkPage(){const h=XT[G.m];return h&&h.page&&G.ph!=="free"?h.page():""}
function inkSync(){const pg=inkPage();if(pg!==ink.pg){ink.pg=pg;ink.s.clear();ink.mine=null;ink.my=[];ink.ask=pg&&!isHost?performance.now()+800:0}
  if(ink.ask&&performance.now()>ink.ask){ink.ask=0;if(!ink.s.size)send("inkreq",{pg:ink.pg})}}
let inkBound=false;
function inkBind(){if(inkBound||!room)return;inkBound=true;
  room.on("ink",m=>{const d=m.data||{};if(m.sameTab||d.pg!==ink.pg||!d.id)return;const id=String(d.id);let s=ink.s.get(id);
    if(!s||d.f){s={c:clamp(d.c|0,0,INKC.length-1),w:clamp(d.w|0,2,30),p:[]};ink.s.set(id,s)}
    const p=Array.isArray(d.p)?d.p:[];for(let i=0;i+1<p.length&&s.p.length<6000;i+=2)s.p.push(clamp(p[i]|0,0,BW),clamp(p[i+1]|0,0,BH))});
  room.on("inkundo",m=>{const d=m.data||{};if(!m.sameTab&&d.pg===ink.pg&&d.id)ink.s.delete(String(d.id))});
  room.on("inkclr",m=>{const d=m.data||{};if(!m.sameTab&&d.pg===ink.pg)ink.s.clear()});
  room.on("inkreq",m=>{const d=m.data||{};if(!isHost||m.sameTab||d.pg!==ink.pg)return; // someone joined late: the host replays the page
    for(const [id,s] of ink.s)for(let i=0;;i+=400){send("ink",{pg:ink.pg,id,c:s.c,w:s.w,p:s.p.slice(i,i+400),f:i===0?1:0});if(i+400>=s.p.length)break}});
}
function inkStart(x,y,c,w){const id=myPeer+":"+(++ink.n),s={c,w,p:[x,y]};ink.s.set(id,s);ink.my.push(id);ink.mine={id,s,sent:0,first:true};inkFlush()}
function inkAdd(x,y){const m=ink.mine;if(!m)return 0;const p=m.s.p,d=Math.hypot(x-p[p.length-2],y-p[p.length-1]);if(d<3)return 0;p.push(x,y);return d}
function inkFlush(){const m=ink.mine;if(!m)return;const p=m.s.p;if(m.sent>=p.length)return;
  send("ink",{pg:ink.pg,id:m.id,c:m.s.c,w:m.s.w,p:p.slice(m.sent),f:m.first?1:0});m.first=false;m.sent=p.length}
setInterval(inkFlush,50);
function inkEnd(){inkFlush();ink.mine=null}
function inkUndo(){let id=null;while(ink.my.length){const k=ink.my.pop();if(ink.s.has(k)){id=k;break}}if(!id)return;ink.s.delete(id);if(ink.mine&&ink.mine.id===id)ink.mine=null;send("inkundo",{pg:ink.pg,id})}
function inkClear(){ink.my=[];ink.s.clear();ink.mine=null;send("inkclr",{pg:ink.pg})}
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
const CM_CATS=[
  ["동물","카멜레온 아르마딜로 오리너구리 나무늘보 미어캣 해마 불가사리 가오리 홍학 공작새 딱따구리 두더지 고슴도치 너구리 스컹크 캥거루 코알라 판다 하이에나 바다코끼리 해파리 오징어 랍스터 소라게 반딧불이 사마귀 무당벌레 잠자리 매미 지렁이 낙타 얼룩말 하마 코뿔소 치타 독수리 올빼미 앵무새 펠리컨 비버 수달 알파카 북극곰 바다표범 장수풍뎅이 쇠똥구리 전기뱀장어 복어 아귀 개미핥기 청설모 다람쥐 물개 범고래 상어지느러미 도마뱀 이구아나 산호 성게 굼벵이"],
  ["음식","떡볶이 붕어빵 호떡 탕후루 마라탕 짜장면 짬뽕 탕수육 삼겹살 곱창 족발 보쌈 부대찌개 김치찌개 비빔밥 냉면 칼국수 수제비 잡채 감자탕 닭갈비 핫도그 타코 초밥 라멘 쌀국수 팥빙수 마카롱 와플 크로플 소금빵 츄러스 솜사탕 팝콘 컵라면 삼각김밥 계란말이 오므라이스 돈가스 샌드위치 버블티 아메리카노 제로콜라 육회 회오리감자 군고구마 호빵 떡꼬치 어묵 두바이쫀득쿠키 약과 인절미 송편 식혜 치즈돈가스 엽기떡볶이 로제떡볶이 붕어싸만코 메로나 바나나우유 짜파구리 불닭볶음면 부먹 찍먹 민트초코 하와이안피자"],
  ["물건","에어팟 셀카봉 보조배터리 키보드 노트북 태블릿 스마트워치 드론 로봇청소기 에어프라이어 전자레인지 가습기 선풍기 에어컨 리모컨 멀티탭 체온계 줄자 스테이플러 형광펜 포스트잇 돋보기 나침반 모래시계 오르골 저금통 효자손 빨래집게 옷걸이 고데기 드라이기 면도기 립스틱 향수 우비 장화 슬리퍼 캐리어 텀블러 병따개 국자 뒤집개 도마 밥솥 쓰레기통 소화기 신호등 횡단보도 자판기 인형뽑기 붕대 파스 마이크 헤드셋 게임기 조이스틱 이어폰 안마의자 전동킥보드 블랙박스 내비게이션 하이패스 택배상자 에어캡 테이프"],
  ["장소","놀이공원 롤러코스터 회전목마 동물원 수족관 박물관 도서관 편의점 찜질방 PC방 코인노래방 볼링장 수영장 헬스장 캠핑장 공항 지하철 버스정류장 주유소 세차장 결혼식장 법원 교도소 경찰서 소방서 우체국 은행 전통시장 백화점 카페 빵집 미용실 치과 약국 응급실 기숙사 고시원 독서실 교무실 엘리베이터 에스컬레이터 옥상 지하주차장 무인도 정글 동굴 우주정거장 스키장 해수욕장 온천 사우나 오락실 방탈출카페 만화카페 키즈카페 무인사진관 다이소 이케아 군대 훈련소"],
  ["직업·인물","우주비행사 바리스타 마술사 피에로 탐정 판사 변호사 기자 아나운서 유튜버 스트리머 아이돌 래퍼 개그맨 성우 웹툰작가 프로게이머 택배기사 배달기사 경비원 사육사 수의사 간호사 약사 미용사 네일아티스트 제빵사 파일럿 승무원 선장 해녀 농부 어부 광부 목수 배관공 대통령 여왕 기사 닌자 사무라이 카우보이 마녀 뱀파이어 좀비 미라 늑대인간 산타클로스 이순신 세종대왕 신데렐라 피노키오 슈퍼맨 스파이더맨 아이언맨 해리포터 셜록홈즈 백종원 손흥민 김연아"],
  ["행동·상황","줄넘기 팔씨름 가위바위보 숨바꼭질 술래잡기 얼음땡 무궁화꽃이피었습니다 팔굽혀펴기 물구나무서기 다이어트 야근 지각 낮잠 코골이 잠꼬대 하품 재채기 딸꾹질 기지개 소개팅 프러포즈 이사 대청소 빨래 설거지 장보기 주차 등산 산책 조깅 줄서기 새치기 소매치기 벌서기 하이파이브 포옹 윙크 눈싸움 베개싸움 물싸움 김장 세배 성묘 불꽃놀이 캠프파이어 바비큐 피크닉 수학여행 졸업식 입학식 결혼식 돌잔치 집들이 생일파티 몰래카메라 복불복 밸런스게임 눈치게임 마피아게임 이어달리기 단체줄넘기 손님찾기"],
  ["스포츠·취미","번지점프 스카이다이빙 서핑 스노보드 스케이트보드 볼링 당구 탁구 배드민턴 테니스 골프 야구 농구 배구 피구 씨름 태권도 유도 복싱 레슬링 펜싱 양궁 사격 역도 체조 마라톤 클라이밍 패러글라이딩 요가 필라테스 크로스핏 발레 탭댄스 비보잉 뜨개질 퍼즐 레고 보드게임 체스 바둑 장기 루빅스큐브 화투 캠핑 차박 스쿠버다이빙 수상스키 래프팅 승마 컬링 봅슬레이 아이스하키 피겨스케이팅 이스포츠 풋살 축구 승부차기 홈런 덩크슛 오버헤드킥"],
  ["영화·드라마·애니","기생충 오징어게임 겨울왕국 타이타닉 어벤져스 토이스토리 니모를찾아서 슈렉 라이온킹 쥬라기공원 반지의제왕 센과치히로의행방불명 이웃집토토로 명탐정코난 짱구는못말려 포켓몬스터 원피스 슬램덩크 귀멸의칼날 진격의거인 도라에몽 신과함께 부산행 극한직업 범죄도시 해운대 괴물 아바타 인사이드아웃 미니언즈 알라딘 인어공주 백설공주 미녀와야수 헐크 배트맨 터미네이터 매트릭스 킹콩 고질라 나홀로집에 미션임파서블 응답하라1988 무한도전 런닝맨 나는솔로 흑백요리사 더글로리 이상한변호사우영우 눈물의여왕 케이팝데몬헌터스 해리포터 스타워즈 캐리비안의해적 트랜스포머 쿵푸팬더 주토피아 엘리멘탈 업 코코 몬스터주식회사"],
  ["속담·사자성어","고래싸움에새우등터진다 소잃고외양간고친다 개구리올챙이적생각못한다 원숭이도나무에서떨어진다 빈수레가요란하다 등잔밑이어둡다 벼는익을수록고개를숙인다 누워서떡먹기 그림의떡 우물안개구리 하늘의별따기 닭쫓던개지붕쳐다보듯 바늘도둑이소도둑된다 낮말은새가듣고밤말은쥐가듣는다 돌다리도두들겨보고건너라 세살버릇여든까지간다 사공이많으면배가산으로간다 백지장도맞들면낫다 꿩먹고알먹고 일석이조 오리무중 동문서답 자화자찬 금상첨화 설상가상 어부지리 구사일생 수박겉핥기 식은죽먹기 발없는말이천리간다 티끌모아태산 호랑이도제말하면온다 개천에서용난다 작은고추가맵다 하룻강아지범무서운줄모른다 열번찍어안넘어가는나무없다 소귀에경읽기 우이독경 다된밥에재뿌리기 금강산도식후경 물에빠진생쥐 눈엣가시 그림자도안보인다 계란으로바위치기 꿀먹은벙어리 도토리키재기 마른하늘에날벼락 비온뒤에땅이굳는다 산넘어산 엎친데덮친격"],
  ["나라·랜드마크","자유의여신상 만리장성 피사의사탑 스핑크스 피라미드 타지마할 남산타워 경복궁 첨성대 석굴암 콜로세움 빅벤 오페라하우스 모아이석상 마추픽추 금문교 롯데타워 광안대교 제주도 독도 하와이 남극 북극 아마존 그랜드캐니언 나이아가라폭포 에베레스트 사하라사막 베네치아 크렘린궁 앙코르와트 후지산 개선문 루브르박물관 스톤헨지 에펠탑 디즈니랜드 라스베이거스 할리우드 브로드웨이 오로라 빙하 화산섬 성산일출봉 한라산 백두산 해운대 숭례문 청와대 63빌딩"],
  ["감정·추상","짝사랑 첫사랑 질투 배신 후회 자존심 우정 이별 고백 행운 불면증 소름 사춘기 향수병 데자뷔 콩깍지 눈치 거짓말 비밀 중력 메아리 그림자 무중력 인생 운명 텔레파시 희망 외로움 권태기 짜증 설렘 긴장 부끄러움 자신감 질풍노도 동상이몽 기억상실 타임머신 평행우주 블랙홀 빅뱅 진화 광합성 무지개다리 꿈속의꿈 시간여행 첫눈 첫키스"],
  ["쉬운 단어","사과 바나나 포도 수박 딸기 당근 고양이 강아지 토끼 기린 코끼리 펭귄 물고기 상어 고래 문어 거북이 나비 거미 달팽이 해바라기 장미 나무 선인장 버섯 구름 무지개 번개 눈사람 태양 달 별 화산 섬 집 학교 병원 성 다리 등대 자동차 버스 기차 비행기 배 자전거 로켓 헬리콥터 우산 안경 모자 신발 양말 장갑 시계 가위 연필 책 컴퓨터 휴대폰 텔레비전 카메라 기타 피아노 드럼 축구공 텐트 침대 의자 소파 냉장고 세탁기 전구 열쇠 왕관 반지 선물 케이크 피자 햄버거 라면 아이스크림 도넛 김밥 치킨 계란 빵 우유 커피 사탕 바다 산 폭포 사막 피라미드 에펠탑 로봇 외계인 유령 해골 마녀 공주 해적 경찰 소방관 의사 요리사 눈물 하트 수영 스키 낚시 생일 크리스마스 산타 루돌프 똥 방귀 코 귀 이빨 손 발 용 공룡 상어 부엉이 돼지 소 말 닭 오리 개구리 뱀 거울 칫솔 시소 미끄럼틀 그네 연 풍선 촛불 화분 편지 돈 지도 망원경 현미경 주사기 마스크 청소기 다리미 젓가락 숟가락 포크 컵 주전자 냄비 프라이팬"]];
const CM_WORDS=[],CM_CAT=[];CM_CATS.forEach(([n,w],ci)=>{for(const x of w.split(" "))if(x&&!CM_WORDS.includes(x)){CM_WORDS.push(x);CM_CAT.push(ci+1)}});
const CM_EASY=CM_CATS.length; // "쉬운 단어" is only used when picked on purpose
Object.assign(XOPT,{ct:0});G.opt=Object.assign({},XOPT,G.opt);
const CM_T=80000,CM_SHOW=4500;
// last 20 s: show about a third of the letters (never all, never the first and last together); same positions on every screen
function cmMask(w,hint){const ch=[...w],n=ch.length;if(!hint||n<2)return ch.map(()=>"○").join(" ");let h=7;for(const x of w)h=(h*31+x.charCodeAt(0))>>>0;
  const k=Math.max(1,Math.min(n-1,Math.round(n/3))),off=(h%1000)/1000,idx=[];for(let j=0;j<k;j++)idx.push(Math.min(n-1,Math.floor((j+off)*n/k)));
  return ch.map((x,i)=>idx.includes(i)?x:"○").join(" ")}
function cmWord(used){const ct=(G.opt.ct|0)>=0&&(G.opt.ct|0)<=CM_CATS.length?G.opt.ct|0:0,pool=[];for(let i=0;i<CM_WORDS.length;i++)if(ct?CM_CAT[i]===ct:CM_CAT[i]!==CM_EASY)pool.push(i);
  const free=pool.filter(i=>!used.includes(i));const src=free.length?free:pool;return src[Math.floor(Math.random()*src.length)]}
const CM_PAL=[0,9,1,12, 7,4,17,11, 3,16,15,19, 2,14,13,6, 10,5,18,8]; // palette slots → INKC index (last = eraser)
const CM_SW=CM_PAL.map((_,k)=>[1108+(k%4)*42,122+Math.floor(k/4)*42]); // swatch centres
const CM_PW=[[1090,54,"가늘게",4],[1146,54,"보통",8],[1202,58,"굵게",18]];
addMode("catch",{name:"캐치마인드",icon:"🎨",desc:"한 명이 그리고 나머지가 채팅으로 맞히기",min:2,
  opts:[{k:"cr",label:"라운드",vals:[1,2,3],fmt:v=>v+"바퀴"},{k:"ct",label:"주제",vals:[0,...CM_CATS.map((_,i)=>i+1)],fmt:v=>v?CM_CATS[v-1][0]:"🎲 전부 섞기"}],keys:["🎨 그리는 사람은 판에 그리기 · 나머지는 ",{k:"chat"}," 채팅으로 정답!"]},{key:"cm",social:true,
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
    const t=clean(String(d.t||""),40).trim();if(!t)return;
    if(norm(t)===norm(CM_WORDS[c.w])){c.got.push(from);const left=Math.max(0,c.end-Date.now());
      c.sc[from]=(c.sc[from]|0)+Math.max(3,12-c.got.length*2)+Math.round(left/CM_T*8);c.sc[dr]=(c.sc[dr]|0)+4;c.feed.push([from,"",1])}
    else c.feed.push([from,t,0]);
    if(c.feed.length>8)c.feed.shift()},
  round(){placeMe(socialArena.spawn());xtL.pc=0;xtL.pw=8;inkBind()},
  tick(){const c=G.cm;if(!c)return;inkSync();const key=c.i+c.ph;
    if(xtL.k!==key){xtL.k=key;if(c.ph==="draw"){if(c.ord[c.i]===myPeer){toast("🎨 네 차례! 판에 그려줘");if(typeof sfx==="function")sfx("power")}xtL.gn=0}
      else if(typeof sfx==="function")sfx(c.got.length?"correct":"wrong")}
    if(c.got.length>(xtL.gn|0)){xtL.gn=c.got.length;const p=c.got[c.got.length-1];toast(p===myPeer?"🎉 정답!":`✅ ${peerName(p)} 정답!`);if(typeof sfx==="function")sfx("coin")}},
  press(x,y){const c=G.cm;if(!c||c.ph!=="draw"||c.ord[c.i]!==myPeer)return null;
    for(let k=0;k<CM_SW.length;k++){const [sx,sy]=CM_SW[k];if(Math.abs(x-sx)<20&&Math.abs(y-sy)<20){xtL.pc=CM_PAL[k];return"ui"}}
    if(y>314&&y<350)for(const [x0,w,,pw] of CM_PW)if(x>=x0&&x<=x0+w){xtL.pw=pw;return"ui"}
    if(y>358&&y<394&&x>1088&&x<1262){inkUndo();return"ui"}
    if(y>402&&y<438&&x>1088&&x<1262){inkClear();return"ui"}
    if(!inBoard(x,y))return null;const [bx,by]=toBoard(x,y);inkStart(bx,by,xtL.pc|0,xtL.pc===8?28:(xtL.pw||8));return"draw"},
  drag(x,y){const [bx,by]=toBoard(x,y);inkAdd(bx,by)},
  lift(){inkEnd()},
  say(t){const c=G.cm;if(!c||c.ph!=="draw")return false;const word=CM_WORDS[c.w];
    if(c.ord[c.i]===myPeer||c.got.includes(myPeer)){if(norm(t).includes(norm(word))){toast("🤐 정답은 말하면 안 돼!");return true}return false}
    toHost("cguess",{t});return true},
  overlay(){const c=G.cm;if(!c)return;const dr=c.ord[c.i],word=CM_WORDS[c.w]||"",me1=dr===myPeer,know=me1||c.got.includes(myPeer),cat=(CM_CATS[(CM_CAT[c.w]||1)-1]||["?"])[0],showCat=false;
    if(c.ph==="show")banner(`정답: ${word}`,"#5ef0c0",c.got.length?`${c.got.length}명 맞힘`:"아무도 못 맞힘");
    else if(me1)banner(`🎨 그려줘: ${word}`,"#ffcf3d",`주제: ${cat} (나만 보여) · 글자 쓰면 안 돼!`);
    else{const left=c.end-Date.now(),hint=left<=20000,mask=cmMask(word,hint);
      banner(know?`✅ ${word}`:mask,know?"#5ef0c0":"#fff",`${showCat?"주제: "+cat+" · ":""}${peerName(dr)} 그리는 중 · ${[...word].length}글자${hint&&!know?" · 글자 힌트":""}`)}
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
    if(me1&&c.ph==="draw"){panel(1088,BY,174,350);
      CM_SW.forEach(([sx,sy],k)=>{const ci=CM_PAL[k];ctx.fillStyle="#000";roundRect(ctx,sx-18,sy-18,36,36,8);ctx.fill();ctx.fillStyle=INKC[ci];roundRect(ctx,sx-15,sy-15,30,30,6);ctx.fill();
        if(ci===8){ctx.textAlign="center";flat("지우개",sx,sy+4,"#1b1530",10)}
        if((xtL.pc|0)===ci){ctx.strokeStyle="#ffcf3d";ctx.lineWidth=4;roundRect(ctx,sx-21,sy-21,42,42,9);ctx.stroke()}});
      for(const [x0,w,lab,pw] of CM_PW){const on=(xtL.pw||8)===pw;ctx.fillStyle=on?"#ffcf3d":"#30265a";roundRect(ctx,x0,316,w,32,8);ctx.fill();ctx.fillStyle=on?"#1b1530":"#fff";ctx.beginPath();ctx.arc(x0+12,332,Math.max(2,pw/3),0,7);ctx.fill();ctx.textAlign="center";flat(lab,x0+w/2+7,338,on?"#1b1530":"#fff",13)}
      ctx.fillStyle="#30265a";roundRect(ctx,1090,360,170,32,8);ctx.fill();ctx.textAlign="center";outlined(ctx,"↶ 되돌리기 (Z)",1175,382,"#fff",15,FONT_B,3);
      ctx.fillStyle="#7a2333";roundRect(ctx,1090,404,170,32,8);ctx.fill();ctx.textAlign="center";outlined(ctx,"🗑 다 지우기",1175,426,"#fff",15,FONT_B,3)}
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
      else if(topic==="lguess"&&s.ph==="guess"&&from===s.liar){const t=clean(String(d.t||""),40).trim();if(!t)return;const ok=norm(t)===norm(liarWord(s));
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
// long option lists (캐치마인드 주제) wrap instead of squeezing
(function(){const st=document.createElement("style");st.textContent=".optrow .seg{flex-wrap:wrap}.optrow .seg button{flex:1 0 auto}";document.head.appendChild(st)})();
// Z / Ctrl+Z: undo my last stroke while it's my turn to draw
addEventListener("keydown",e=>{if(e.code!=="KeyZ"||G.m!=="catch"||!G.cm||G.ph!=="play"||isTyping(e.target)||uiModalOpen())return;const c=G.cm;if(c.ph!=="draw"||c.ord[c.i]!==myPeer)return;e.preventDefault();e.stopImmediatePropagation();inkUndo()},true);
