"use strict";
// ---------- word & drawing games: 캐치마인드, 라이어 게임 (한마디 / 이어 그리기) ----------
// Shared pieces: a whiteboard in the middle of the screen, ink strokes sent live as small "ink" messages,
// chat answers routed to the host (say() is wrapped), and clickable vote cards.
XKEYS.push("cm","lr");XTOPICS.push("cguess","cpick","lhint","lvote","ldone","lguess");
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
  ctx.fillStyle=SI;roundRect(ctx,BX-6,BY-6,BW+12,BH+18,17);ctx.fill();ctx.fillStyle="#c98d55";roundRect(ctx,BX-2.5,BY-2.5,BW+5,BH+11,14);ctx.fill();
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
function panel(x,y,w,h){ctx.fillStyle="rgba(18,13,34,.85)";roundRect(ctx,x,y,w,h,12);ctx.fill();ctx.strokeStyle=SI;ctx.lineWidth=3.4;ctx.stroke()}
function banner(text,color,sub){panel(BX,12,BW,74);ctx.textAlign="center";outlined(ctx,text,W/2,sub?46:58,color||"#fff",28,FONT_D,6);if(sub)outlined(ctx,sub,W/2,74,"#a99cc8",16,FONT_B,4)}
function timeBar(end,total){const f=clamp((end-Date.now())/total,0,1);ctx.fillStyle="#000";roundRect(ctx,BX,BY+BH+14,BW,12,6);ctx.fill();
  ctx.fillStyle=f<.25?"#ff5a6e":"#5ef0c0";roundRect(ctx,BX+2,BY+BH+16,(BW-4)*f,8,4);ctx.fill();
  ctx.textAlign="right";outlined(ctx,"⏱ "+secs(end-Date.now()),BX+BW,BY+BH+46,f<.25?"#ff5a6e":"#f4eefc",18,FONT_D,4)}
function flat(text,x,y,color,size){ctx.font=`${size}px ${FONT_B}`;ctx.fillStyle=color;ctx.fillText(text,x,y)} // plain text, no outline (for dark text on the white board)
function dot(p,x,y,r){ctx.fillStyle="#000";ctx.beginPath();ctx.arc(x,y,r+2,0,7);ctx.fill();ctx.fillStyle=peerColor(p);ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill()}
function wrapText(s,max){ctx.font=`20px ${FONT_B}`;if(ctx.measureText(s).width<=max)return s;while(s.length&&ctx.measureText(s+"…").width>max)s=s.slice(0,-1);return s+"…"}

// ================= 🎨 캐치마인드 =================
const CM_CATS=[
  ["동물","카멜레온 아르마딜로 오리너구리 나무늘보 미어캣 해마 불가사리 가오리 홍학 공작새 딱따구리 두더지 고슴도치 너구리 스컹크 캥거루 코알라 판다 하이에나 바다코끼리 해파리 오징어 랍스터 소라게 반딧불이 사마귀 무당벌레 잠자리 매미 지렁이 낙타 얼룩말 하마 코뿔소 치타 독수리 올빼미 앵무새 펠리컨 비버 수달 알파카 북극곰 바다표범 장수풍뎅이 쇠똥구리 전기뱀장어 복어 아귀 개미핥기 청설모 다람쥐 물개 범고래 상어지느러미 도마뱀 이구아나 산호 성게 굼벵이 고릴라 침팬지 오랑우탄 원숭이 여우 늑대 사자 호랑이 표범 재규어 퓨마 스라소니 곰 반달가슴곰 너구리 족제비 페럿 햄스터 기니피그 친칠라 토끼 사슴 순록 무스 들소 버팔로 멧돼지 하이에나 기린 펭귄 갈매기 백조 두루미 황새 까마귀 까치 참새 비둘기 제비 벌새 키위새 타조 에뮤 도도새 카피바라 웜뱃 쿼카 레서판다 북극여우 눈표범 해달 매너티 듀공 일각고래 향유고래 망치상어 고래상어 개복치 니모 흰동가리 해삼 말미잘 전갈 지네 바퀴벌레 모기 파리 꿀벌 말벌 개미 나방 애벌레 올챙이 도롱뇽 악어 코모도왕도마뱀 아나콘다 코브라 방울뱀 거북 자라 미꾸라지 메기 연어 참치 고등어 꽁치 오징어 낙지 주꾸미 꽃게 대게 새우 가재 조개 전복 굴"],
  ["음식","떡볶이 붕어빵 호떡 탕후루 마라탕 짜장면 짬뽕 탕수육 삼겹살 곱창 족발 보쌈 부대찌개 김치찌개 비빔밥 냉면 칼국수 수제비 잡채 감자탕 닭갈비 핫도그 타코 초밥 라멘 쌀국수 팥빙수 마카롱 와플 크로플 소금빵 츄러스 솜사탕 팝콘 컵라면 삼각김밥 계란말이 오므라이스 돈가스 샌드위치 버블티 아메리카노 제로콜라 육회 회오리감자 군고구마 호빵 떡꼬치 어묵 두바이쫀득쿠키 약과 인절미 송편 식혜 치즈돈가스 엽기떡볶이 로제떡볶이 붕어싸만코 메로나 바나나우유 짜파구리 불닭볶음면 부먹 찍먹 민트초코 하와이안피자 김치볶음밥 제육볶음 불고기 갈비찜 닭볶음탕 찜닭 양념치킨 후라이드치킨 반반치킨 순살치킨 족발 막국수 쫄면 라볶이 김말이 오뎅탕 순두부찌개 된장찌개 청국장 미역국 설렁탕 갈비탕 삼계탕 추어탕 해장국 북엇국 육개장 콩나물국밥 돼지국밥 순대국 닭강정 깐풍기 양장피 마파두부 훠궈 양꼬치 딤섬 샤오롱바오 월남쌈 팟타이 똠얌꿍 커리 난 케밥 나초 부리또 퀘사디아 파스타 까르보나라 리조또 라자냐 스테이크 감자튀김 어니언링 치즈스틱 핫바 콘도그 크림빵 단팥빵 소보로빵 크루아상 베이글 도넛 에그타르트 티라미수 치즈케이크 롤케이크 슈크림 푸딩 젤리 마시멜로 초콜릿 아이스크림콘 빙수 팥죽 호박죽 누룽지 숭늉 막걸리 소주 맥주 와인 칵테일 레모네이드 밀크티 녹차 매실차 유자차 핫초코 에스프레소 카페라테 바닐라라테 프라푸치노 스무디 요구르트 치즈 버터 꿀 잼 케첩 마요네즈 와사비 고추장 쌈장 김치 깍두기 단무지 계란후라이 삶은계란 메추리알 떡국 만둣국 동그랑땡 전 파전 김치전 빈대떡 잡곡밥 주먹밥 유부초밥 김밥천국 도시락 급식 편의점도시락"],
  ["물건","에어팟 셀카봉 보조배터리 키보드 노트북 태블릿 스마트워치 드론 로봇청소기 에어프라이어 전자레인지 가습기 선풍기 에어컨 리모컨 멀티탭 체온계 줄자 스테이플러 형광펜 포스트잇 돋보기 나침반 모래시계 오르골 저금통 효자손 빨래집게 옷걸이 고데기 드라이기 면도기 립스틱 향수 우비 장화 슬리퍼 캐리어 텀블러 병따개 국자 뒤집개 도마 밥솥 쓰레기통 소화기 신호등 횡단보도 자판기 인형뽑기 붕대 파스 마이크 헤드셋 게임기 조이스틱 이어폰 안마의자 전동킥보드 블랙박스 내비게이션 하이패스 택배상자 에어캡 테이프 냉장고 세탁기 건조기 식기세척기 정수기 커피머신 토스터 믹서기 전기밥솥 인덕션 가스레인지 환풍기 온풍기 전기장판 손난로 핫팩 우산 양산 선글라스 마스크팩 손거울 빗 머리끈 머리핀 귀걸이 목걸이 팔찌 반지 시계 지갑 명함 신분증 여권 티켓 영수증 동전 지폐 카드 열쇠고리 자물쇠 도어락 초인종 인터폰 CCTV 소화전 비상벨 확성기 메가폰 마이크스탠드 스피커 라디오 카세트 레코드판 축음기 확대경 현미경 망원경 계산기 주판 칠판 분필 지우개 필통 책가방 실내화 체육복 교복 넥타이 나비넥타이 멜빵 벨트 운동화 하이힐 구두 부츠 샌들 쪼리 털모자 귀마개 목도리 장갑 마스크 앞치마 고무장갑 수세미 행주 걸레 빗자루 쓰레받기 대걸레 양동이 호스 물뿌리개 삽 곡괭이 망치 드라이버 스패너 펜치 톱 도끼 사다리 손전등 랜턴 양초 성냥 라이터 부채 선풍기 모기장 모기향 파리채 쥐덫 새장 어항 수조 화분 꽃병 액자 시계추 뻐꾸기시계 알람시계 모래시계 지구본 깃발 트로피 메달 상장 왕관 지팡이 휠체어 목발 링거 청진기 체중계 줄넘기 훌라후프 아령 덤벨 요가매트 탁구채 셔틀콕 야구글러브 골프채 볼링공 다트 주사위 트럼프카드 화투패 윷놀이 팽이 요요 딱지 구슬 연 풍선 비눗방울 물총 장난감총 레고블록 퍼즐조각 곰인형 인형탈 가면 망토 요술봉 마법지팡이 보물상자 해적지도"],
  ["장소","놀이공원 롤러코스터 회전목마 동물원 수족관 박물관 도서관 편의점 찜질방 PC방 코인노래방 볼링장 수영장 헬스장 캠핑장 공항 지하철 버스정류장 주유소 세차장 결혼식장 법원 교도소 경찰서 소방서 우체국 은행 전통시장 백화점 카페 빵집 미용실 치과 약국 응급실 기숙사 고시원 독서실 교무실 엘리베이터 에스컬레이터 옥상 지하주차장 무인도 정글 동굴 우주정거장 스키장 해수욕장 온천 사우나 오락실 방탈출카페 만화카페 키즈카페 무인사진관 다이소 이케아 군대 훈련소 롯데월드 에버랜드 디즈니랜드 남산 한강공원 여의도 홍대 강남역 명동 이태원 인사동 북촌한옥마을 부산 해운대 광안리 경주 전주한옥마을 강릉 속초 춘천 가평 여수 밤바다 통영 남해 거제도 울릉도 제주공항 인천공항 서울역 고속터미널 휴게소 졸음쉼터 톨게이트 터널 고속도로 육교 지하도 공중화장실 놀이터 모래사장 등산로 약수터 정자 절 교회 성당 모스크 신전 궁전 성곽 감옥 지하감옥 비밀기지 연구소 실험실 공장 발전소 원자력발전소 댐 등대 항구 선착장 어시장 수산시장 농장 목장 양봉장 과수원 비닐하우스 논 밭 허수아비 축사 마구간 동물병원 펫샵 애견카페 고양이카페 서점 문구점 꽃집 철물점 세탁소 사진관 안경점 정육점 떡집 반찬가게 포장마차 야시장 푸드트럭 뷔페 패밀리레스토랑 패스트푸드점 술집 클럽 콘서트장 영화관 극장 오페라하우스 미술관 갤러리 전시회 경기장 야구장 축구장 올림픽경기장 경마장 카지노 리조트 호텔 모텔 펜션 글램핑 게스트하우스 민박 유스호스텔 우주 화성 달 블랙홀 심해 사막오아시스 열대우림 툰드라 빙하 화산 협곡 폭포 계곡 호수 늪 갯벌 염전"],
  ["직업·인물","우주비행사 바리스타 마술사 피에로 탐정 판사 변호사 기자 아나운서 유튜버 스트리머 아이돌 래퍼 개그맨 성우 웹툰작가 프로게이머 택배기사 배달기사 경비원 사육사 수의사 간호사 약사 미용사 네일아티스트 제빵사 파일럿 승무원 선장 해녀 농부 어부 광부 목수 배관공 대통령 여왕 기사 닌자 사무라이 카우보이 마녀 뱀파이어 좀비 미라 늑대인간 산타클로스 이순신 세종대왕 신데렐라 피노키오 슈퍼맨 스파이더맨 아이언맨 해리포터 셜록홈즈 백종원 손흥민 김연아 요리사 셰프 소믈리에 바텐더 웨이터 알바생 편의점알바 사장님 회장님 부장님 과장님 대리 인턴 신입사원 면접관 교수 선생님 교장선생님 학생 수험생 재수생 유치원생 아기 할머니 할아버지 엄마 아빠 형 누나 언니 오빠 동생 쌍둥이 이웃 집주인 세입자 택시기사 버스기사 기관사 선원 등대지기 경비행기조종사 레이서 스턴트맨 배우 감독 작가 화가 조각가 사진작가 패션디자이너 모델 댄서 안무가 가수 작곡가 지휘자 바이올리니스트 피아니스트 드러머 디제이 마술사 서커스단원 곡예사 광대 복화술사 점쟁이 무당 스님 신부님 목사님 수녀 천사 악마 요정 인어 거인 난쟁이 도깨비 구미호 저승사자 염라대왕 용왕 선녀 나무꾼 흥부 놀부 심청이 춘향이 홍길동 콩쥐 팥쥐 견우 직녀 해님달님 단군 웅녀 장영실 유관순 안중근 김구 신사임당 허준 김정호 정약용 광개토대왕 을지문덕 강감찬 아인슈타인 에디슨 뉴턴 다빈치 모차르트 베토벤 피카소 고흐 나폴레옹 클레오파트라 링컨 셰익스피어 콜럼버스 마리퀴리 찰리채플린 마이클잭슨 엘비스프레슬리 메시 호날두 마이클조던 우사인볼트 박지성 류현진 오타니 페이커 BTS 블랙핑크 뉴진스 아이유 유재석 강호동"],
  ["행동·상황","줄넘기 팔씨름 가위바위보 숨바꼭질 술래잡기 얼음땡 무궁화꽃이피었습니다 팔굽혀펴기 물구나무서기 다이어트 야근 지각 낮잠 코골이 잠꼬대 하품 재채기 딸꾹질 기지개 소개팅 프러포즈 이사 대청소 빨래 설거지 장보기 주차 등산 산책 조깅 줄서기 새치기 소매치기 벌서기 하이파이브 포옹 윙크 눈싸움 베개싸움 물싸움 김장 세배 성묘 불꽃놀이 캠프파이어 바비큐 피크닉 수학여행 졸업식 입학식 결혼식 돌잔치 집들이 생일파티 몰래카메라 복불복 밸런스게임 눈치게임 마피아게임 이어달리기 단체줄넘기 손님찾기 출근 퇴근 출장 회식 야유회 워크숍 체육대회 운동회 학예회 소풍 현장학습 시험 수능 면접 발표 조별과제 벼락치기 컨닝 낙서 졸기 지각변명 결석 조퇴 반성문 생활기록부 방학숙제 일기쓰기 독서감상문 받아쓰기 구구단 줄넘기급수 피아노학원 태권도학원 수영강습 운전면허 주차연습 고속도로정체 교통사고 접촉사고 견인 과속카메라 음주단속 신호위반 무단횡단 길잃기 길찾기 짐싸기 짐풀기 해외여행 비행기멀미 시차적응 환전 면세점쇼핑 기념품 엽서쓰기 셀카봉 단체사진 단체줄넘기 장기자랑 노래자랑 막춤 댄스배틀 랩배틀 팔굽혀펴기 플랭크 스쿼트 버피테스트 스트레칭 마사지 지압 침맞기 링거맞기 건강검진 독감주사 치과치료 사랑니뽑기 깁스 목발짚기 응급처치 심폐소생술 인공호흡 구조요청 SOS 숨참기 잠수 수영 개헤엄 배영 다이빙 썬탠 모래찜질 수박깨기 조개줍기 갯벌체험 고기잡이 투망 낚시대회 김장하기 송편빚기 떡메치기 윷놀이 연날리기 쥐불놀이 강강술래 널뛰기 그네뛰기 제기차기 팽이치기 비석치기 사방치기 고무줄놀이 공기놀이 딱지치기 구슬치기 땅따먹기 닭싸움 기마전 줄다리기 박터트리기 이인삼각 보물찾기 수건돌리기 꼬리잡기 동대문놀이 시장놀이 소꿉놀이 병원놀이 인형놀이 블록쌓기 도미노 젠가 손뼉치기 쎄쎄쎄 묵찌빠 참참참 눈치싸움 끝말잇기 스무고개 몸으로말해요 이구동성"],
  ["스포츠·취미","번지점프 스카이다이빙 서핑 스노보드 스케이트보드 볼링 당구 탁구 배드민턴 테니스 골프 야구 농구 배구 피구 씨름 태권도 유도 복싱 레슬링 펜싱 양궁 사격 역도 체조 마라톤 클라이밍 패러글라이딩 요가 필라테스 크로스핏 발레 탭댄스 비보잉 뜨개질 퍼즐 레고 보드게임 체스 바둑 장기 루빅스큐브 화투 캠핑 차박 스쿠버다이빙 수상스키 래프팅 승마 컬링 봅슬레이 아이스하키 피겨스케이팅 이스포츠 풋살 축구 승부차기 홈런 덩크슛 오버헤드킥 월드컵 올림픽 패럴림픽 아시안게임 슈퍼볼 윔블던 투르드프랑스 F1 레이싱 카트 드리프트 오토바이 모터크로스 산악자전거 BMX 인라인스케이트 롤러스케이트 킥보드 줄타기 외줄타기 트램펄린 평균대 철봉 평행봉 뜀틀 장대높이뛰기 높이뛰기 멀리뛰기 세단뛰기 허들 계주 창던지기 원반던지기 해머던지기 포환던지기 근대5종 트라이애슬론 수구 싱크로나이즈드스위밍 다이빙대 하이다이빙 카약 요트 조정 윈드서핑 카이트서핑 웨이크보드 제트스키 스노클링 프리다이빙 빙벽등반 암벽등반 볼더링 트레킹 백패킹 글램핑 오토캠핑 바베큐파티 사냥 활쏘기 국궁 검도 합기도 주짓수 무에타이 킥복싱 이종격투기 UFC 스모 프로레슬링 팔씨름대회 줄넘기대회 바둑대회 퀴즈쇼 골든벨 체스판 테트리스 슈퍼마리오 팩맨 마인크래프트 배틀그라운드 리그오브레전드 스타크래프트 오버워치 포트나이트 로블록스 동물의숲 카트라이더 메이플스토리 크레이지아케이드 젤다의전설 포켓몬고 앵그리버드 쿠키런 애니팡 캔디크러시 플래피버드 닌텐도스위치 플레이스테이션 엑스박스 게임보이 오락실게임 펌프 DDR 인형뽑기 코인노래방 방탈출 보드게임카페 할리갈리 루미큐브 젠가 부루마불 모노폴리 마피아 우노 스플렌더 카탄 다빈치코드 체커 오목 알까기 공기 뜨개질 십자수 프랑스자수 도자기 캘리그라피 수채화 유화 크로키 웹툰그리기 사진촬영 필름카메라 브이로그촬영 홈베이킹 홈카페 가드닝 다육이키우기 수경재배 테라리움 열대어키우기 레고조립 프라모델 피규어수집 우표수집 동전수집"],
  ["영화·드라마·애니","기생충 오징어게임 겨울왕국 타이타닉 어벤져스 토이스토리 니모를찾아서 슈렉 라이온킹 쥬라기공원 반지의제왕 센과치히로의행방불명 이웃집토토로 명탐정코난 짱구는못말려 포켓몬스터 원피스 슬램덩크 귀멸의칼날 진격의거인 도라에몽 신과함께 부산행 극한직업 범죄도시 해운대 괴물 아바타 인사이드아웃 미니언즈 알라딘 인어공주 백설공주 미녀와야수 헐크 배트맨 터미네이터 매트릭스 킹콩 고질라 나홀로집에 미션임파서블 응답하라1988 무한도전 런닝맨 나는솔로 흑백요리사 더글로리 이상한변호사우영우 눈물의여왕 케이팝데몬헌터스 해리포터 스타워즈 캐리비안의해적 트랜스포머 쿵푸팬더 주토피아 엘리멘탈 업 코코 몬스터주식회사 올드보이 살인의추억 왕의남자 태극기휘날리며 국제시장 명량 베테랑 암살 도둑들 관상 광해 택시운전사 1987 서울의봄 파묘 범죄도시 엑시트 헤어질결심 아가씨 곡성 추격자 써니 과속스캔들 7번방의선물 늑대소년 건축학개론 클래식 엽기적인그녀 친구 말아톤 웰컴투동막골 실미도 왕의남자 하울의움직이는성 원령공주 마녀배달부키키 붉은돼지 천공의성라퓨타 벼랑위의포뇨 너의이름은 날씨의아이 스즈메의문단속 짱구 크레용신짱 둘리 뽀로로 타요 핑크퐁 아기상어 로보카폴리 또봇 헬로카봇 신비아파트 캐치티니핑 안녕자두야 검정고무신 달려라하니 날아라슈퍼보드 머털도사 영심이 피구왕통키 디지몬어드벤처 드래곤볼 나루토 블리치 원펀맨 주술회전 체인소맨 스파이패밀리 하이큐 에반게리온 건담 세일러문 카드캡터체리 꼬마마법사레미 은혼 강철의연금술사 데스노트 너의췌장을먹고싶어 토토로 미야자키하야오 픽사 디즈니 마블 DC 스타트렉 인디아나존스 백투더퓨처 ET 죠스 록키 람보 다이하드 나홀로집에 해리포터와마법사의돌 반지원정대 호빗 나니아연대기 찰리와초콜릿공장 가위손 크루엘라 말레피센트 라푼젤 모아나 엔칸토 빅히어로 월E 라따뚜이 인크레더블 카 벅스라이프 쿵푸팬더 마다가스카 슈렉포에버 드래곤길들이기 아이스에이지 앨빈과슈퍼밴드 정글북 피터팬 101마리달마시안 레이디와트램프 덤보 밤비 곰돌이푸 스누피 톰과제리 루니툰 벅스버니 핑크팬더 미스터빈 스폰지밥 심슨가족 패밀리가이 어드벤처타임 위베어베어스 겨울왕국2 오징어게임2 킹덤 스위트홈 지금우리학교는 더킹 도깨비 태양의후예 사랑의불시착 별에서온그대 꽃보다남자 궁 대장금 주몽 허준 야인시대 무한상사 1박2일 놀면뭐하니 나혼자산다 삼시세끼 신서유기 지구오락실 꽃보다할배 윤식당 복면가왕 히든싱어 쇼미더머니 프로듀스101 슈퍼스타K 개그콘서트 SNL 전국노래자랑 아침마당 동물농장 그것이알고싶다 생활의달인 정글의법칙 스트릿우먼파이터 피지컬100 솔로지옥 환승연애"],
  ["속담·사자성어","고래싸움에새우등터진다 소잃고외양간고친다 개구리올챙이적생각못한다 원숭이도나무에서떨어진다 빈수레가요란하다 등잔밑이어둡다 벼는익을수록고개를숙인다 누워서떡먹기 그림의떡 우물안개구리 하늘의별따기 닭쫓던개지붕쳐다보듯 바늘도둑이소도둑된다 낮말은새가듣고밤말은쥐가듣는다 돌다리도두들겨보고건너라 세살버릇여든까지간다 사공이많으면배가산으로간다 백지장도맞들면낫다 꿩먹고알먹고 일석이조 오리무중 동문서답 자화자찬 금상첨화 설상가상 어부지리 구사일생 수박겉핥기 식은죽먹기 발없는말이천리간다 티끌모아태산 호랑이도제말하면온다 개천에서용난다 작은고추가맵다 하룻강아지범무서운줄모른다 열번찍어안넘어가는나무없다 소귀에경읽기 우이독경 다된밥에재뿌리기 금강산도식후경 물에빠진생쥐 눈엣가시 그림자도안보인다 계란으로바위치기 꿀먹은벙어리 도토리키재기 마른하늘에날벼락 비온뒤에땅이굳는다 산넘어산 엎친데덮친격 가는날이장날 가는말이고와야오는말이곱다 같은값이면다홍치마 개똥도약에쓰려면없다 고생끝에낙이온다 공든탑이무너지랴 구슬이서말이라도꿰어야보배 굴러온돌이박힌돌뺀다 귀에걸면귀걸이코에걸면코걸이 금강산도식후경 꼬리가길면밟힌다 낫놓고기역자도모른다 내코가석자 누워서침뱉기 달면삼키고쓰면뱉는다 도둑이제발저린다 될성부른나무는떡잎부터알아본다 등잔밑이어둡다 떡줄사람은생각도않는데김칫국부터마신다 똥묻은개가겨묻은개나무란다 말한마디로천냥빚을갚는다 믿는도끼에발등찍힌다 밑빠진독에물붓기 배보다배꼽이더크다 백문이불여일견 뱁새가황새따라가다가랑이찢어진다 병주고약준다 보기좋은떡이먹기도좋다 불난집에부채질 비싼값을한다 사촌이땅을사면배가아프다 산에가야범을잡지 서당개삼년이면풍월을읊는다 소문난잔치에먹을것없다 쇠뿔도단김에빼라 시작이반이다 아니땐굴뚝에연기날까 약방에감초 얌전한고양이부뚜막에먼저올라간다 오르지못할나무는쳐다보지도마라 우물에가서숭늉찾는다 윗물이맑아야아랫물이맑다 인생은한방 장님코끼리만지기 제눈에안경 종로에서뺨맞고한강에서눈흘긴다 지렁이도밟으면꿈틀한다 찬물도위아래가있다 천리길도한걸음부터 친구따라강남간다 콩심은데콩나고팥심은데팥난다 하늘이무너져도솟아날구멍이있다 형만한아우없다 호랑이굴에가야호랑이새끼를잡는다 개과천선 견물생심 고진감래 과유불급 군계일학 권선징악 기사회생 노심초사 대기만성 동고동락 두문불출 막상막하 명불허전 백발백중 부전자전 사면초가 산전수전 십중팔구 안하무인 애지중지 약육강식 역지사지 오비이락 온고지신 용두사미 유비무환 이심전심 일편단심 일취월장 자업자득 작심삼일 전화위복 조삼모사 죽마고우 천고마비 천생연분 청출어람 칠전팔기 타산지석 토사구팽 파죽지세 학수고대 형설지공 호시탐탐 화룡점정 횡설수설"],
  ["나라·랜드마크","자유의여신상 만리장성 피사의사탑 스핑크스 피라미드 타지마할 남산타워 경복궁 첨성대 석굴암 콜로세움 빅벤 오페라하우스 모아이석상 마추픽추 금문교 롯데타워 광안대교 제주도 독도 하와이 남극 북극 아마존 그랜드캐니언 나이아가라폭포 에베레스트 사하라사막 베네치아 크렘린궁 앙코르와트 후지산 개선문 루브르박물관 스톤헨지 에펠탑 디즈니랜드 라스베이거스 할리우드 브로드웨이 오로라 빙하 화산섬 성산일출봉 한라산 백두산 해운대 숭례문 청와대 63빌딩 미국 중국 일본 영국 프랑스 독일 이탈리아 스페인 러시아 브라질 아르헨티나 멕시코 캐나다 호주 뉴질랜드 인도 이집트 그리스 터키 네덜란드 스위스 노르웨이 핀란드 아이슬란드 태국 베트남 필리핀 몽골 케냐 남아프리카공화국 북한 하와이 괌 사이판 발리 몰디브 칸쿤 알래스카 시베리아 히말라야 알프스 킬리만자로 아마존강 나일강 갠지스강 미시시피강 한강 낙동강 백두대간 지리산 설악산 북한산 남이섬 순천만 보성녹차밭 안동하회마을 수원화성 창덕궁 덕수궁 광화문 이순신동상 세종대왕동상 청계천 동대문디자인플라자 잠실롯데타워 코엑스 63빌딩 부산타워 감천문화마을 자갈치시장 해동용궁사 불국사 다보탑 석가탑 첨성대 안압지 대왕암 독립기념관 판문점 DMZ 피사 밀라노 로마 바티칸 베르사유궁전 몽생미셸 노트르담대성당 사그라다파밀리아 알함브라궁전 산토리니 아크로폴리스 파르테논신전 이스탄불 두바이 부르즈칼리파 페트라 앙코르와트 보로부두르 만리장성 자금성 천안문 동방명주 홍콩야경 오사카성 도쿄타워 스카이트리 후시미이나리 금각사 하와이와이키키 할리우드사인 타임스스퀘어 센트럴파크 백악관 러시모어산 옐로스톤 그랜드캐니언 금문교 마이애미비치 나이아가라 시드니하버브리지 울루루 그레이트배리어리프 갈라파고스 이스터섬 우유니소금사막 이과수폭포 리우예수상 빅토리아폭포 세렝게티 사하라 오로라 북극곰 남극기지"],
  ["감정·추상","짝사랑 첫사랑 질투 배신 후회 자존심 우정 이별 고백 행운 불면증 소름 사춘기 향수병 데자뷔 콩깍지 눈치 거짓말 비밀 중력 메아리 그림자 무중력 인생 운명 텔레파시 희망 외로움 권태기 짜증 설렘 긴장 부끄러움 자신감 질풍노도 동상이몽 기억상실 타임머신 평행우주 블랙홀 빅뱅 진화 광합성 무지개다리 꿈속의꿈 시간여행 첫눈 첫키스 사랑 미움 기쁨 슬픔 분노 공포 놀람 혐오 지루함 피곤함 배고픔 목마름 졸림 귀찮음 뿌듯함 억울함 서운함 그리움 부러움 감동 감사 미안함 쑥스러움 당황 황당 멘붕 현타 허무 공허 자유 평화 전쟁 정의 용기 끈기 인내 열정 노력 성공 실패 도전 행복 불행 건강 젊음 늙음 탄생 죽음 영원 순간 과거 현재 미래 기억 추억 상상 착각 환상 악몽 길몽 태몽 예지몽 직감 육감 촉 운 징크스 미신 저주 축복 기적 마법 초능력 투명인간 순간이동 분신술 시간정지 투시 염력 텔레파시 독심술 최면 데칼코마니 착시 그라데이션 무한 제로 대칭 균형 혼돈 질서 진실 거짓 정답 오답 비밀번호 암호 수수께끼 미스터리 반전 클라이맥스 해피엔딩 새드엔딩 열린결말 클리셰 스포일러 떡밥 복선"],
  ["브랜드·제품","스타벅스 맥도날드 버거킹 롯데리아 맘스터치 KFC 서브웨이 배스킨라빈스 던킨도너츠 파리바게뜨 뚜레쥬르 이디야 메가커피 빽다방 교촌치킨 BBQ 굽네치킨 도미노피자 피자헛 김밥천국 이마트 홈플러스 코스트코 올리브영 다이소 무신사 쿠팡 배달의민족 요기요 당근마켓 네이버 카카오톡 카카오택시 토스 유튜브 인스타그램 페이스북 틱톡 넷플릭스 디즈니플러스 멜론 지니 구글 애플 아이폰 갤럭시 아이패드 맥북 에어팟맥스 애플워치 갤럭시워치 닌텐도 플스 테슬라 현대자동차 기아 벤츠 BMW 람보르기니 페라리 포르쉐 롤스로이스 나이키 아디다스 뉴발란스 구찌 샤넬 루이비통 에르메스 롤렉스 레고 바비인형 코카콜라 펩시 칠성사이다 포카리스웨트 게토레이 박카스 비타500 레드불 신라면 진라면 너구리 짜파게티 불닭볶음면 초코파이 빼빼로 새우깡 포카칩 허니버터칩 꼬북칩 홈런볼 오레오 칸쵸 메로나 월드콘 붕어싸만코 비비빅 바나나맛우유 야쿠르트 요플레 스팸 참치캔 햇반 비비고만두 오뚜기카레 케첩병 하리보 츄파춥스 마이쮸 새콤달콤 자일리톨 박하사탕 홍삼정 대일밴드 후시딘 판피린 타이레놀 3M 포스트잇 모나미볼펜 지우개똥 다이슨 쿠쿠밥솥 위니아딤채 삼성 LG SK 롯데 신세계 대한항공 아시아나 KTX 티머니 교통카드 하이패스카드"],
  ["캐릭터","피카츄 꼬부기 파이리 이상해씨 잠만보 푸린 고라파덕 이브이 뮤츠 마리오 루이지 쿠파 요시 피치공주 소닉 커비 링크 팩맨 스티브 크리퍼 앵그리버드 쿠키런 뽀로로 크롱 루피 포비 에디 패티 펭수 라이언 어피치 춘식이 무지 프로도 네오 튜브 브라운 코니 샐리 헬로키티 마이멜로디 쿠로미 시나모롤 폼폼푸린 케로피 스누피 찰리브라운 미키마우스 미니마우스 도널드덕 구피 곰돌이푸 티거 이요르 피글렛 스티치 심바 품바 티몬 니모 도리 버즈 우디 렉스 미스터포테이토 슈렉 동키 장화신은고양이 미니언 그루 올라프 엘사 안나 라푼젤 모아나 마우이 알라딘 지니 자스민 뮬란 벨 야수 애리얼 신데렐라 백설공주 일곱난쟁이 피터팬 팅커벨 후크선장 앨리스 체셔고양이 모자장수 오즈의마법사 양철나무꾼 허수아비 겁쟁이사자 도로시 빨간망토 늑대 아기돼지삼형제 헨젤과그레텔 잭과콩나무 엄지공주 인어공주 미운오리새끼 성냥팔이소녀 벌거벗은임금님 걸리버 로빈후드 셜록 루팡 홍길동 손오공 저팔계 사오정 삼장법사 짱구 흰둥이 철수 훈이 맹구 유리 둘리 고길동 도우너 또치 희동이 마이콜 하니 영심이 까치 통키 코난 괴도키드 도라에몽 노진구 진격의거인 탄지로 네즈코 루피 조로 나루토 사스케 손오공 베지터 아톰 태권브이 마징가 건담 에반게리온 울트라맨 가면라이더 파워레인저 슈퍼맨 배트맨 원더우먼 아쿠아맨 플래시 조커 할리퀸 아이언맨 캡틴아메리카 토르 헐크 블랙위도우 스파이더맨 닥터스트레인지 블랙팬서 앤트맨 데드풀 울버린 타노스 그루트 로켓 베놈 스폰지밥 뚱이 징징이 집게사장 플랑크톤 톰 제리 벅스버니 트위티 핑크팬더 바트심슨 호머심슨 가필드 오디 텔레토비 보라돌이 뚜비 나나 뽀 바니 아기상어 핑크퐁 호기 티니핑 하츄핑 로보카폴리 타요 라바 몰랑이 마시마로 뿌까 가나디 망그러진곰 최고심 빵빵이 잔망루피 춘배 이상한나라의앨리스"],
  ["과학·우주","태양계 수성 금성 지구 화성 목성 토성 천왕성 해왕성 명왕성 은하수 안드로메다 성운 초신성 혜성 유성우 별똥별 운석 소행성 인공위성 국제우주정거장 우주복 우주선 착륙선 탐사로버 망원경 허블망원경 일식 월식 보름달 초승달 반달 개기일식 북극성 북두칠성 오리온자리 별자리 십이지 황도십이궁 DNA 세포 미생물 바이러스 박테리아 백신 항생제 현미경관찰 시험관 비커 플라스크 알코올램프 실험복 고글 화학반응 폭발 원자 분자 전자 양성자 핵분열 방사능 자석 N극S극 전기회로 건전지 전구발명 발전기 풍력발전 태양광패널 수력발전 지진 쓰나미 태풍 토네이도 번개 천둥 우박 황사 미세먼지 오존층 온실효과 지구온난화 빙하기 공룡멸종 화석 삼엽충 암모나이트 매머드 티라노사우루스 트리케라톱스 브라키오사우루스 스테고사우루스 벨로키랍토르 프테라노돈 진화론 자연선택 먹이사슬 광합성 증발 응결 물의순환 무지개원리 프리즘 반사 굴절 렌즈 볼록렌즈 오목렌즈 돋보기실험 중력가속도 사과떨어지는뉴턴 상대성이론 양자역학 슈뢰딩거의고양이 인공지능 로봇팔 자율주행 메타버스 가상현실 VR AR 홀로그램 3D프린터 드론배송 블록체인 비트코인 클라우드 와이파이 블루투스 QR코드 바코드 USB 인터넷 이메일 해킹 컴퓨터바이러스 백업 로딩중 에러 블루스크린 버퍼링 무한로딩"],
  ["어려운 단어","인플레이션 디플레이션 민주주의 자본주의 사회주의 삼권분립 탄핵 국민청원 여론조사 출구조사 정상회담 비무장지대 유엔 헌법 공소시효 알리바이 미란다원칙 배심원 증인보호 탄소중립 지구온난화 재활용 분리수거 업사이클링 제로웨이스트 비건 공정무역 확증편향 가스라이팅 플라시보효과 노시보효과 나비효과 도미노효과 기회비용 매몰비용 죄수의딜레마 파레토법칙 머피의법칙 샐리의법칙 피터팬증후군 리플리증후군 스톡홀름증후군 파랑새증후군 가면증후군 고슴도치딜레마 번아웃증후군 메타인지 인지부조화 밴드왜건효과 낙수효과 풍선효과 칵테일파티효과 피그말리온효과 골디락스 미적분 피타고라스정리 원주율 소수 무한대 평행선 삼각함수 벡터 행렬 확률 통계 엔트로피 관성 마찰력 원심력 구심력 부력 표면장력 삼투압 광속 음속 초음파 도플러효과 반감기 연쇄반응 임계점 특이점 웜홀 다중우주 암흑물질 사건의지평선 빅데이터 딥러닝 챗봇 알고리즘 사물인터넷 디지털디톡스 구독경제 공유경제 긱이코노미 인플루언서 크라우드펀딩 스타트업 유니콘기업 주식시장 환율 금리인상 부동산 청약 연말정산 국민연금 최저임금 재택근무 유연근무 워케이션 저출산 고령화 인구절벽 젠트리피케이션 님비 르네상스 산업혁명 프랑스혁명 냉전 대공황 실크로드 대항해시대 십자군전쟁 마녀사냥 흑사병 인상주의 큐비즘 초현실주의 팝아트 바로크 고딕양식 미니멀리즘 그래피티 오마주 패러디 아이러니 패러독스 딜레마 노스탤지어 카타르시스 데우스엑스마키나 맥거핀 제4의벽 플래시백 몽타주 슬로모션 롱테이크 카메오 엔딩크레딧 쿠키영상 블록버스터 저예산영화 독립영화 칸영화제 아카데미시상식 레드카펫 그래미 빌보드차트 음원차트 역주행 표절 저작권 오픈소스 버전관리 백엔드 프론트엔드 무한루프 컴파일에러 디버깅 핫픽스 야근 데드라인 갑질 을의반란 낙하산 인사고과 연봉협상 이직 퇴사 사직서 권고사직 정년퇴직 은퇴 귀농 귀촌 노후준비 버킷리스트 미라클모닝 자기계발 동기부여 슬럼프 매너리즘 내로남불 역지사지 조삼모사 사필귀정 인과응보 새옹지마 일장춘몽 호접지몽 와신상담 각골난망 결초보은 계륵 백골난망 고육지책 누란지위 전전긍긍 면종복배 표리부동 구밀복검 경국지색 천의무봉 청천벽력 혼비백산 아비규환"],
  ["쉬운 단어","사과 바나나 포도 수박 딸기 당근 고양이 강아지 토끼 기린 코끼리 펭귄 물고기 상어 고래 문어 거북이 나비 거미 달팽이 해바라기 장미 나무 선인장 버섯 구름 무지개 번개 눈사람 태양 달 별 화산 섬 집 학교 병원 성 다리 등대 자동차 버스 기차 비행기 배 자전거 로켓 헬리콥터 우산 안경 모자 신발 양말 장갑 시계 가위 연필 책 컴퓨터 휴대폰 텔레비전 카메라 기타 피아노 드럼 축구공 텐트 침대 의자 소파 냉장고 세탁기 전구 열쇠 왕관 반지 선물 케이크 피자 햄버거 라면 아이스크림 도넛 김밥 치킨 계란 빵 우유 커피 사탕 바다 산 폭포 사막 피라미드 에펠탑 로봇 외계인 유령 해골 마녀 공주 해적 경찰 소방관 의사 요리사 눈물 하트 수영 스키 낚시 생일 크리스마스 산타 루돌프 똥 방귀 코 귀 이빨 손 발 용 공룡 상어 부엉이 돼지 소 말 닭 오리 개구리 뱀 거울 칫솔 시소 미끄럼틀 그네 연 풍선 촛불 화분 편지 돈 지도 망원경 현미경 주사기 마스크 청소기 다리미 젓가락 숟가락 포크 컵 주전자 냄비 프라이팬"]];
const CM_WORDS=[],CM_CAT=[];CM_CATS.forEach(([n,w],ci)=>{for(const x of w.split(" "))if(x&&!CM_WORDS.includes(x)){CM_WORDS.push(x);CM_CAT.push(ci+1)}});
const CM_EASY=CM_CATS.length; // "쉬운 단어" is only used when picked on purpose
// difficulty for the 3-word choice: 0 쉬움 / 1 보통 / 2 어려움 (harder words pay more)
const CM_HARDCATS=["속담·사자성어","감정·추상","과학·우주","어려운 단어"].map(n=>CM_CATS.findIndex(c=>c[0]===n)+1);
const CM_DIFF=CM_WORDS.map((w,i)=>{const n=[...w].length,c=CM_CAT[i];return c===CM_EASY?0:CM_HARDCATS.includes(c)||n>=7?2:n<=2?0:1});
const CM_DN=["쉬움","보통","어려움"],CM_DC=["#5ef0c0","#ffcf3d","#ff5a6e"],CM_PICK=12000;
function cmCats(){const m=(G.opt.ctm|0)&CM_ALLM||CM_DEFM,out=[];for(let c=1;c<=CM_CATS.length;c++)if(m&(1<<(c-1)))out.push(c);return out}
// 3 options, one per difficulty if possible; topics drawn evenly from the picked set and never the same topic twice in a row
function cmOpts(used,lastCat){const cats=cmCats(),pool=[];for(let i=0;i<CM_WORDS.length;i++)if(cats.includes(CM_CAT[i])&&!used.includes(i))pool.push(i);
  const out=[],usedCat=[];const pickCat=d=>{let cs=cats.filter(c=>!usedCat.includes(c)&&c!==lastCat&&pool.some(i=>CM_CAT[i]===c&&CM_DIFF[i]===d));if(!cs.length)cs=cats.filter(c=>pool.some(i=>CM_CAT[i]===c&&CM_DIFF[i]===d));return cs[Math.floor(Math.random()*cs.length)]};
  for(const d of [0,1,2]){const c=pickCat(d);if(c==null)continue;usedCat.push(c);const p=pool.filter(i=>CM_CAT[i]===c&&CM_DIFF[i]===d&&!out.includes(i));if(p.length)out.push(p[Math.floor(Math.random()*p.length)])}
  while(out.length<3&&pool.length>out.length){const i=pool[Math.floor(Math.random()*pool.length)];if(!out.includes(i))out.push(i)}
  return out.sort((a,b)=>CM_DIFF[a]-CM_DIFF[b])}
const CM_CARD=k=>({x:BX+45+k*285,y:BY+150,w:255,h:190});
const CM_ALLM=(1<<CM_CATS.length)-1,CM_DEFM=CM_ALLM&~(1<<(CM_EASY-1));
Object.assign(XOPT,{ctm:CM_DEFM});G.opt=Object.assign({},XOPT,G.opt);
const CM_T=80000,CM_SHOW=4500;
// last 20 s: show about a third of the letters (never all, never the first and last together); same positions on every screen
function cmMask(w,hint){const ch=[...w],n=ch.length;if(!hint||n<2)return ch.map(()=>"○").join(" ");let h=7;for(const x of w)h=(h*31+x.charCodeAt(0))>>>0;
  const k=Math.max(1,Math.min(n-1,Math.round(n/3))),off=(h%1000)/1000,idx=[];for(let j=0;j<k;j++)idx.push(Math.min(n-1,Math.floor((j+off)*n/k)));
  return ch.map((x,i)=>idx.includes(i)?x:"○").join(" ")}
function cmWord(used){const cats=cmCats(),pool=[];for(let i=0;i<CM_WORDS.length;i++)if(cats.includes(CM_CAT[i]))pool.push(i);
  const free=pool.filter(i=>!used.includes(i));const src=free.length?free:pool;return src[Math.floor(Math.random()*src.length)]}
const CM_PAL=[0,9,1,12, 7,4,17,11, 3,16,15,19, 2,14,13,6, 10,5,18,8]; // palette slots → INKC index (last = eraser)
const CM_SW=CM_PAL.map((_,k)=>[1108+(k%4)*42,122+Math.floor(k/4)*42]); // swatch centres
const CM_PW=[[1090,54,"가늘게",4],[1146,54,"보통",8],[1202,58,"굵게",18]];
addMode("catch",{name:"그림 퀴즈",icon:"🎨",desc:"그림 보고 채팅으로 정답 맞히기",min:2,
  opts:[{k:"cr",label:"라운드",vals:[1,2,3],fmt:v=>v+"바퀴"},{k:"ctm",label:"주제 (여러 개 선택)",multi:true,vals:CM_CATS.map((_,i)=>1<<i),fmt:v=>CM_CATS[Math.round(Math.log2(v))][0],sum:v=>{const n=cmCats().length;return((v|0)&CM_ALLM)===CM_ALLM?"주제 전부":`주제 ${n}개`}}],keys:["🎨 그리는 사람은 판에 그리기 · 나머지는 ",{k:"chat"}," 채팅으로 정답!"]},{key:"cm",social:true,
  arena(){return socialArena},
  page(){const c=G.cm;return c?G.r+":"+c.i:""},
  start(){const ps=allPeers(),ord=[];for(let k=0;k<([1,2,3].includes(G.opt.cr)?G.opt.cr:1);k++){let sh=shuffled(ps);if(ord.length&&sh.length>1&&sh[0]===ord[ord.length-1])sh.push(sh.shift());ord.push(...sh)}
    G.cm={ord,i:0,w:-1,opts:cmOpts([]),ph:"pick",end:G.st+CM_PICK,sc:{},got:[],feed:[],used:[]}},
  host(){const c=G.cm;if(!c)return;const now=Date.now();if(now<G.st)return;const ps=allPeers();
    if(c.ph==="pick"){const dr=c.ord[c.i];if(!ps.includes(dr)){c.end=now}if(c.pk==null&&now<c.end)return;
      const k=c.pk!=null?c.pk:Math.floor(Math.random()*c.opts.length);c.w=c.opts[k];c.used.push(c.w);c.pk=null;c.ph="draw";c.end=now+CM_T;pushPresence(true);return}
    if(c.ph==="draw"){const dr=c.ord[c.i],need=ps.filter(p=>p!==dr);
      if(!ps.includes(dr)||now>=c.end||(need.length&&need.every(p=>c.got.includes(p)))){c.ph="show";c.end=now+CM_SHOW;pushPresence(true)}return}
    if(now<c.end)return;
    let i=c.i+1;while(i<c.ord.length&&!ps.includes(c.ord[i]))i++;
    if(i>=c.ord.length){const ids=ps.slice().sort((a,b)=>(c.sc[b]|0)-(c.sc[a]|0));
      hostEnd(ids.map(p=>({n:peerName(p),v:(c.sc[p]|0)+"점"})),`🎨 ${peerName(ids[0])} 우승!`);return}
    const lc=CM_CAT[c.w];c.i=i;c.w=-1;c.opts=cmOpts(c.used,lc);c.pk=null;c.ph="pick";c.end=now+CM_PICK;c.got=[];c.gp={};c.feed=[];pushPresence(true)},
  on(topic,from,d){const c=G.cm;if(topic==="cpick"&&c&&c.ph==="pick"&&from===c.ord[c.i]){const k=d.i|0;if(k>=0&&k<c.opts.length)c.pk=k;return}if(topic!=="cguess"||!c||c.ph!=="draw")return;const dr=c.ord[c.i];if(from===dr||c.got.includes(from))return;
    const t=clean(String(d.t||""),40).trim();if(!t)return;
    if(norm(t)===norm(CM_WORDS[c.w])){c.got.push(from);const left=Math.max(0,c.end-Date.now());
      const df=CM_DIFF[c.w]|0,ord=c.got.length,pts=Math.round(100+300*left/CM_T)+([60,30,15][ord-1]||0)+df*40;c.sc[from]=(c.sc[from]|0)+pts;c.sc[dr]=(c.sc[dr]|0)+Math.round(pts*.3);c.feed.push([from,"+"+pts,1]);
      c.gp=c.gp||{};c.gp[from]=pts}
    else c.feed.push([from,t,0]);
    if(c.feed.length>8)c.feed.shift()},
  round(){placeMe(socialArena.spawn());xtL.pc=0;xtL.pw=8;inkBind()},
  tick(){const c=G.cm;if(!c)return;inkSync();const key=c.i+c.ph;
    if(xtL.k!==key){xtL.k=key;if(c.ph==="pick"){xtL.myPk=null;if(c.ord[c.i]===myPeer){toast("🎨 내 차례 · 단어 선택");if(typeof sfx==="function")sfx("power")}xtL.gn=0}else if(c.ph==="draw"){xtL.gn=0}
      else if(typeof sfx==="function")sfx(c.got.length?"correct":"wrong")}
    if(c.got.length>(xtL.gn|0)){xtL.gn=c.got.length;const p=c.got[c.got.length-1];toast(p===myPeer?`🎉 정답! +${(c.gp&&c.gp[p])|0}점`:`✅ ${peerName(p)} 정답! (${c.got.length}번째)`);if(typeof sfx==="function")sfx("coin")}},
  press(x,y){const c=G.cm;if(c&&c.ph==="pick"&&c.ord[c.i]===myPeer){for(let k=0;k<c.opts.length;k++){const r=CM_CARD(k);if(x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h){xtL.myPk=k;toHost("cpick",{i:k});if(typeof sfx==="function")sfx("coin",.4);return"ui"}}return null}
    if(!c||c.ph!=="draw"||c.ord[c.i]!==myPeer)return null;
    for(let k=0;k<CM_SW.length;k++){const [sx,sy]=CM_SW[k];if(Math.abs(x-sx)<20&&Math.abs(y-sy)<20){xtL.pc=CM_PAL[k];return"ui"}}
    if(y>314&&y<350)for(const [x0,w,,pw] of CM_PW)if(x>=x0&&x<=x0+w){xtL.pw=pw;return"ui"}
    if(y>358&&y<394&&x>1088&&x<1262){inkUndo();return"ui"}
    if(y>402&&y<438&&x>1088&&x<1262){inkClear();return"ui"}
    if(!inBoard(x,y))return null;const [bx,by]=toBoard(x,y);inkStart(bx,by,xtL.pc|0,xtL.pc===8?28:(xtL.pw||8));return"draw"},
  drag(x,y){const [bx,by]=toBoard(x,y);inkAdd(bx,by)},
  lift(){inkEnd()},
  say(t){const c=G.cm;if(!c||c.ph!=="draw"||c.w<0)return false;const word=CM_WORDS[c.w];
    if(c.ord[c.i]===myPeer||c.got.includes(myPeer)){if(norm(t).includes(norm(word))){toast("🤐 정답 입력 금지");return true}return false}
    toHost("cguess",{t});return true},
  overlay(){const c=G.cm;if(!c)return;
    if(c.ph==="pick"){const dr=c.ord[c.i],me1=dr===myPeer;timeBar(c.end,CM_PICK);
      if(me1){banner("🎨 단어 선택","#ffcf3d","어려울수록 점수가 더 커 · 시간 지나면 자동 선택");
        c.opts.forEach((wi,k)=>{const r=CM_CARD(k),w=CM_WORDS[wi]||"",d=CM_DIFF[wi]|0,on=xtL.myPk===k;ctx.fillStyle="#000";roundRect(ctx,r.x-4,r.y-4,r.w+8,r.h+12,20);ctx.fill();
          ctx.fillStyle=on?"#ffcf3d":"#2a2150";roundRect(ctx,r.x,r.y,r.w,r.h,16);ctx.fill();ctx.strokeStyle=CM_DC[d];ctx.lineWidth=5;roundRect(ctx,r.x,r.y,r.w,r.h,16);ctx.stroke();
          ctx.textAlign="center";outlined(ctx,CM_DN[d]+` +${d*3}`,r.x+r.w/2,r.y+38,CM_DC[d],20,FONT_D,5);
          let fs=[...w].length>9?22:[...w].length>6?28:36;ctx.font=`${fs}px ${FONT_D}`;while(fs>14&&ctx.measureText(w).width>r.w-24){fs-=2;ctx.font=`${fs}px ${FONT_D}`}
          outlined(ctx,w,r.x+r.w/2,r.y+r.h/2+18,"#fff",fs,FONT_D,6);ctx.textAlign="center";outlined(ctx,(CM_CATS[(CM_CAT[wi]||1)-1]||[""])[0],r.x+r.w/2,r.y+r.h-18,"#a99cc8",15,FONT_B,3)})}
      else{banner(`✏️ ${peerName(dr)} 단어 고르는 중…`,"#fff","잠깐만 기다려");}
      hint(me1?"🖱 카드를 눌러서 고르기":"⏳ 곧 그리기 시작");return}const dr=c.ord[c.i],word=CM_WORDS[c.w]||"",me1=dr===myPeer,know=me1||c.got.includes(myPeer),cat=(CM_CATS[(CM_CAT[c.w]||1)-1]||["?"])[0],showCat=false;
    if(c.ph==="show")banner(`정답: ${word}`,"#5ef0c0",c.got.length?`${c.got.length}명 맞힘`:"아무도 못 맞힘");
    else if(me1)banner(`🎨 그려줘: ${word}`,"#ffcf3d",`주제: ${cat} (나만 보임) · 글자 금지`);
    else{const left=c.end-Date.now(),hint=left<=20000,mask=cmMask(word,hint);
      banner(know?`✅ ${word}`:mask,know?"#5ef0c0":"#fff",`${showCat?"주제: "+cat+" · ":""}${peerName(dr)} 그리는 중 · ${[...word].length}글자${hint&&!know?" · 글자 힌트":""}`)}
    if(c.ph==="draw")timeBar(c.end,CM_T);
    // left: scores and the guess feed
    panel(8,BY,172,BH);ctx.textAlign="left";outlined(ctx,"🏆 점수",20,BY+28,"#ffcf3d",18,FONT_D,4);
    const ids=allPeers().sort((a,b)=>(c.sc[b]|0)-(c.sc[a]|0));let y=BY+56;
    for(const p of ids.slice(0,6)){dot(p,24,y-6,7);ctx.textAlign="left";outlined(ctx,wrapText(peerName(p),90),36,y,p===dr?"#ffcf3d":c.got.includes(p)?"#5ef0c0":"#fff",15,FONT_B,3);
      ctx.textAlign="right";outlined(ctx,String(c.sc[p]|0),172,y,"#fff",15,FONT_B,3);y+=24}
    y=Math.max(y+10,BY+220);ctx.textAlign="left";outlined(ctx,"💬 답",20,y,"#ffcf3d",16,FONT_D,4);y+=24;
    for(const [p,t,ok] of c.feed){ctx.textAlign="left";const s=ok?`${peerName(p)} 정답! ${t||""}`:`${peerName(p)}: ${t}`;ctx.font=`14px ${FONT_B}`;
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
    hint(me1&&c.ph==="draw"?"🎨 그리기 · 오른쪽에서 색 선택":know?"💬 다른 사람들 기다리는 중":["💬 ",{k:"chat"}," 눌러서 정답 입력"])}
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
      if(!ps.includes(s.liar)){liarFinish(s,false,"라이어 퇴장");return}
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
        if(s.ph==="intro")toast(s.liar===myPeer?"🤫 내 역할: 라이어":"🕵 제시어 확인 · 라이어 찾기");
        if(s.ph==="turn"&&cur===myPeer){xtL.drew=false;xtL.used=0;if(typeof sfx==="function")sfx("power");
          if(s.v)toast("🖌️ 내 차례 · 한 획");else{toast("🤥 내 차례 · 한마디");if($("chatForm").hidden){openChat();xtL.ac=true}}}
        if(s.ph==="vote"){toast("🗳 라이어 투표");if(typeof sfx==="function")sfx("tag")}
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
      banner(liar?`🤫 라이어 · 주제: ${cat}`:`주제: ${cat} · 제시어: ${liarWord(s)}`,liar?"#ff5a6e":"#ffcf3d",
        s.ph==="intro"?"곧 시작":s.ph==="turn"?`${cur===myPeer?"내":peerName(cur)+"의"} 차례 (${s.i+1}/${s.ord.length})`:s.ph==="vote"?"🗳 투표 중":s.ph==="reveal"?"결과 공개":"라이어의 마지막 기회");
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
          if(s.v){ctx.fillStyle="#000";roundRect(ctx,c.x+16,c.y+22,28,28,7);ctx.fill();ctx.fillStyle=INKC[LCOL[Math.max(0,s.col.indexOf(c.p))%LCOL.length]];roundRect(ctx,c.x+19,c.y+25,22,22,5);ctx.fill()}else dot(c.p,c.x+30,c.y+36,14);ctx.textAlign="left";outlined(ctx,wrapText(peerName(c.p),140),c.x+52,c.y+42,"#fff",20,FONT_D,4);
          if(c.p===myPeer)outlined(ctx,"나",c.x+16,c.y+86,"#a99cc8",14,FONT_B,3);
          if(s.ph!=="vote"){ctx.textAlign="right";outlined(ctx,`🗳 ${cnt[c.p]|0}`,c.x+c.w-14,c.y+88,"#ffcf3d",20,FONT_D,4)}}
        if(s.ph==="reveal"||s.ph==="guess"){ctx.textAlign="center";const hit=s.acc===s.liar;
          outlined(ctx,s.acc?`${peerName(s.acc)} 지목 → ${hit?"라이어 맞음! 🎯":"라이어 아님! 😱"}`:"동점! 아무도 지목 안 됨",W/2,BY+BH-28,hit?"#5ef0c0":"#ff5a6e",30,FONT_D,7)}
        if(s.ph==="guess"){ctx.textAlign="center";outlined(ctx,liar?"제시어를 채팅으로 맞혀! 맞히면 역전승":"라이어가 제시어를 맞히는 중...",W/2,BY+40,"#ffcf3d",24,FONT_D,6)}}
      hint(s.ph==="vote"?"🗳 라이어 투표":s.ph==="turn"&&cur===myPeer?(s.v?"🖌️ 판에 한 획 그리기 (떼면 끝)":["💬 ",{k:"chat"}," 한마디 입력"]):"💬 자유 채팅")}
  });
}
liarMode("liar",false);liarMode("liar2",true);
// long option lists (캐치마인드 주제) wrap instead of squeezing
(function(){const st=document.createElement("style");st.textContent=".optrow .seg{flex-wrap:wrap}.optrow .seg button{flex:1 0 auto}";document.head.appendChild(st)})();
// Z / Ctrl+Z: undo my last stroke while it's my turn to draw
addEventListener("keydown",e=>{if(e.code!=="KeyZ"||G.m!=="catch"||!G.cm||G.ph!=="play"||isTyping(e.target)||uiModalOpen())return;const c=G.cm;if(c.ph!=="draw"||c.ord[c.i]!==myPeer)return;e.preventDefault();e.stopImmediatePropagation();inkUndo()},true);
