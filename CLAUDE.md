# 꾹꾹 대기실 — 작업 안내

친구들(지금은 주로 초등학생들)이 링크로 들어와 노는 2D 멀티플레이 미니게임 대기실. 라이브: https://aiuser074.github.io/ggukgguk/

7대7 축구 커리어는 2026-12-11에 별도 저장소 **말랑 FC**(AIUser074/mallang-fc, https://aiuser074.github.io/mallang-fc/)로 옮겼다. 이 저장소에는 축구 커리어 코드가 없다.

## 사용자와 일하는 방식
- 답은 항상 한국어 반말. 끝에 역질문 붙이지 말 것.
- 고친 건 직접 실행·확인(스크린샷, 테스트)한 다음에 보고. 작업 중에는 지금 뭘 하는지 중간중간 짧게 보고.
- 테스트·시뮬은 시작할 때 예상 시간, 중간에 진행 막대(▓▓░░ 40%)로 보고.
- 디자인은 "AI 티 안 나게", PC와 모바일 둘 다 확인.
- **UI 문구는 짧은 명사형**(예: `승리 조건: 3점`, `인원 초과`, `탈락 · 관전 중`). 반말·존댓말 문장, 긴 설명 금지. 효과 외침(꽈당!·슛!)과 봇 채팅 대사는 예외.

## 구조
- `index.html` — 페이지 전체. 스크립트는 `?v=N`으로 캐시를 깬다(배포 때 bump.sh가 올림). 끝에 새 버전 감지 스크립트(`BUILD`).
- PWA: `manifest.json`(가로·전체화면), `sw.js`(페이지·version.txt는 항상 네트워크, `?v=` 파일·이모지·아이콘은 캐시), `js/pwa.js`(시작 화면 '앱으로 설치' 버튼, 앱 실행 시 가로 잠금), `icons/`(drawChar로 그린 캐릭터).
- `net.js` — 방 통신. 기본은 자체 릴레이(`wss://ggukgguk-relay.jungmin4425.workers.dev`), 없으면 공개 MQTT. `?server=ws://...`로 바꿀 수 있음.
- `js/` — `config`(모드 목록 MODES 등) · `core`(방·호스트·판 진행 G) · `play`(조작) · `draw`(캐릭터 그리기) · `ui`(시작 화면·방 화면·패널) · `uix`(디자인 v2, 방 메뉴 탭) · `bots`/`botai`/`botmind`(봇) · 모드별 파일들 · `cosmetics`(꾸미기) · `audio`/`sfxdata`/`music` · `mobile` · `main`(프레임 루프).
  - 방장: 게임 상태(G)를 내보내는 사람. 멈춘 접속(폰 백그라운드·화면 꺼짐 — 연결은 살아 있음)은 `peerStale`로 방장 후보·`allPeers`에서 빠지고 1초마다 재선출. 같이 놀던 사람은 20초 무신호부터(가만히 서 있는 건 3초 하트비트라 해당 없음, 10초 앱 전환은 괜찮음), 내가 들어왔을 때 이미 멈춰 있던 유령은 3.5초 만에. 같이 방장을 주장하면 가장 최근에 방장이 된 쪽(`G.hs`)이 이김 → 깨어난 옛 방장은 물러남. 넘겨받은 판은 이어가되, 방장 마지막 신호가 30초 넘게 지난 판이면 버리고 대기실로. 멈춘 접속은 화면(캐릭터·미니맵)·충돌·👥 인원 수에서도 빠짐(2026-12-18, 양소 사랑해 버그 리포트).
  - `light.js` — 가벼운 파티 게임(파티 로테이션 포함): 두더지 밟기(mole) · 얼음땡(frz) · 찰칵(snap) · 풍선 지키기(bal) · 꾹꾹 컬링(curl) · 색깔 기억 발판(memo, 탑다운).
  - `timeopt.js` — 설정 없던 게임 34개에 ⏱ 시간 설정(`tm_<모드>`). `dur`=판 길이(모드가 `tmo(모드,기본)`로 읽음), `cap`=제한 시간(timecap의 HARD_CAP). 새 게임에 고정 시간이 있으면 `tmo()`로 읽고 여기 TOPT에 추가.
  - `feedback.js` — 상단 💬 버튼 → 피드백 시트(종류 재밌음·버그·바꿔줘·새 게임·기타 → 게임 → 칩 → 100자 글), 결과 화면 평가 😍👍😐👎(판마다 한 번). 릴레이로 `{t:"fb"}`·`{t:"rate"}`(net.js `kkSendRaw`) → 기록 `fb`·`rate`. 릴레이가 글의 숫자열(전화번호)·욕설 가림, 접속당 피드백 12개·8초 간격. 버그엔 기기·버전·마지막 JS 에러 자동 첨부.
  - `medium.js` — 중간 게임: 꾹꾹 기차(train) · 보물 광산(mine) · 다가오는 벽(wall) · 재난 생존(disas) · 팀 릴레이(relay) · 피구(dball).
- `relay/` — Cloudflare Worker (`src/index.js`, `wrangler.toml`).
  - `Room`(방마다 Durable Object): 위치·이벤트 중계, 방 설정(이름·최대 인원 2~24·비밀번호 해시), 방장(가장 오래 있던 사람)만 설정 변경, 방이 비면 설정 초기화. 기본방 `main`은 이름·비번 변경 불가.
  - `RoomList`: 열린 방 목록(`GET /rooms`). 45초 소식 없는 방은 빠짐.
  - `LogStore`: 놀이 기록(입장·퇴장·채팅·판 시작/끝) 30일 보관. `GET /logs?key=LOG_KEY&since=ms&limit=n`.
  - 테스트 접속: 페이지 주소에 `?test=1`이면 릴레이에 `t=1`로 붙고 기록에 안 남음. 테스트 스크립트는 전부 붙임 — 새 테스트도 꼭 붙일 것.
  - `GET /purge?key=LOG_KEY&room=a&room=b` (그 방들) / `&before=ms` (그 전 전부) — 기록 삭제.
  - `GET /mark?key=...` — 그 네트워크를 '나'로 등록(IP의 솔트 해시만 저장). 접속 URL에 `?me=1`이면 '나'.
  - 접속: `/room/<code>?pw=&new=1&name=&max=&me=1` (new=1은 빈 방일 때만 설정 적용).
- `logs.html` — 기록 보는 페이지(키 필요). 탭 2개: 📊 대시보드(`logdash.js`, Chart.js CDN — 맨 위 "지금"(/rooms 10초 갱신: 열린 방·진행/결과/대기·경과 시간·안에 있는 아이(최근 3시간 기록, 인원수까지만)) · 일별·동시 접속·누가 언제 어느 방·게임 인기·재미 지도·요일×시간·머문 시간·아이별·우승·신규/재방문, 클릭으로 날짜·게임·아이 필터, ⚖ 보정(기본: 아이마다 √판 수로 합산·다시 하기는 아이 평균 → 한 아이 몰아치기 보정, 여러 아이 우대) ↔ 원래 판 수, 내 접속·내가 낀 판·zz 방·12/14 이전 항상 제외) / 📋 표·타임라인(모드별 완주율, 날짜별, 타임라인, JSON, '나' 표시·제외, 내 닉네임 목록 기본 `민,민이`). 새 모드 넣으면 logdash.js의 `MN` 이름표에도 추가.
  - 봇 구분은 이름이 아니라 태그: 판 결과(`G.res.l`)에서 봇은 `b:1`(core `hostEnd`가 붙이고 릴레이가 기록에 남김). 태그 없는 옛 기록은 '그 판 동안 그 방 접속 기록이 없는 이름 = 봇'. 입장·퇴장 기록은 전부 사람(봇은 접속을 안 함). 봇은 방에 있는 사람 이름과 겹치는 이름을 안 받음.
  - 파티 모드: 안에서 뜬 게임은 그 게임 이름으로 기록되고 `pt:"2/5"`(몇 번째/총 판)가 붙음. 파티 최종 우승은 `end`에 `pt:"fin"`(2026-12-15부터, 그 전 기록엔 파티 표시 없음). 대시보드 게임 상세에 '직접 고름 · 파티'.
  - 대시보드 피드백 칸(종류 필터, 게임 누르면 상세) · 게임 평가 그래프 · 게임 상세에 평균 평가.

## 개인정보 원칙 (아이들이 씀)
- 다른 사람 IP는 저장하지 않는다. 기록은 30일, 시작 화면에 저장 안내 문구가 있다.
- 방 이름은 16자, 욕설 필터(서버 `clean()`).
- 채팅·닉네임·피드백 욕설 필터는 `js/censor.js`(걸린 말은 '사랑해' 같은 말로 바꿔치기). 2026-12-17 강화: 성적인 말·패드립(니엄·느금·니미·애미…)·죽으라는 말·초성(ㅈㄲ ㅅㅅ ㄴㄱㅁ)·영어(sex 등)·말장난(bottle신). 2026-12-18 변형 강화(느금 모음 바꿔치기·니엄 계열·c발/G랄/보G·띠발·시펄·좇·줫·꼬추·야동·엠생 등). 고칠 땐 변형 276개·멀쩡한 말 130개 코퍼스(`/tmp`에 없으면 다시 만들 것)와 실제 채팅 전체에 돌려 새로 걸리는 말이 없는지 확인. 일부러 안 막는 것: ㅇㄷ(어디)·ㅈㅈ·ㅅㄱ·고추·씹어(먹다). ㄴㅁ은 '너무' 줄임말과 겹치지만 사용자 요청으로 막음.
- 채팅 금지(`js/chatguard.js`): 필터에 걸리면 경고 1회, 3분 안에 3회면 채팅 금지 1분→3분→10분→30분(다시 걸릴수록), localStorage `kk-mute`라 새로고침해도 유지, 하루 깨끗하면 초기화. 이모트·소셜 게임 힌트는 금지 중에도 됨. 테스트: `kkMute.state()` / `kkMute.reset()`.

## 배포
1. `sh tools/bump.sh` (index.html의 ?v=, BUILD, version.txt를 +1)
2. 커밋 메시지 끝에:
   ```
   Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
   ```
   (세션 링크 줄은 그 세션 것으로)
3. `git -c push.negotiate=true push -q origin HEAD:main`
4. `curl -s https://aiuser074.github.io/ggukgguk/version.txt`가 로컬 version.txt와 같아질 때까지 확인.
- GitHub Pages는 최대 10분 캐시. 사용자가 "적용 안 됨"이라 하면 먼저 강력 새로고침(Cmd+Shift+R) 안내.

### 릴레이 배포
- Cloudflare 토큰이 필요하다. **사용자에게 그때그때 받고, 파일·메모리에 저장하거나 다시 출력하지 말 것.**
- `cd relay && CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... npx --yes wrangler@3 deploy`
- 새 Durable Object 클래스는 무료 플랜이라 `new_sqlite_classes` 마이그레이션으로만 추가 가능.
- 배포하면 그 순간 접속자는 잠깐 끊겼다 자동 재접속.
- `LOG_KEY`는 Worker 시크릿(`wrangler secret put LOG_KEY`). 사용자가 알고 있다.
- Cloudflare 접속 통계(시간대별 동시 접속 등)는 GraphQL API로 볼 수 있다(토큰 필요, `durableObjectsPeriodicGroups`). 통계의 접속 수는 '연결 수'라 탭·방 이동이 중복으로 세진다.

## 테스트
- `bash tools/test/serve.sh` — 로컬 서버(8766)
- 로컬 릴레이: `cd relay && echo LOG_KEY=localtest > .dev.vars && npx --yes wrangler@3 dev --local --port 8799`
- `node tools/test/smoke.js` — 방 입장 스모크(PC·모바일, 에러 0 확인)
- `MODES=mole,frz BOTS=3 node tools/test/modes_auto.js` — 봇이랑 한 판씩 끝까지 자동 플레이(끝나는지·에러·결과, 스크린샷 /tmp/shots/auto_<모드>.png). 로컬 릴레이 필요. 새 게임 넣으면 꼭 돌릴 것.
- `node tools/test/rooms_e2e.js` — 방 만들기·목록·비번 틀림/맞음·링크 입장·인원 초과·방장 설정 변경·방장 승계 (로컬 릴레이 필요). 라이브로 돌릴 땐 `BASE=https://aiuser074.github.io/ggukgguk/ SRV= API=https://ggukgguk-relay.jungmin4425.workers.dev`
- Playwright·Chromium은 클라우드 세션에 설치돼 있음(`require('playwright')`).

## 기록 분석할 때
- 사용자 닉네임: `민` (그 외엔 logs.html에 '나'로 등록한 접속).
- 2026-12-14에 Claude 테스트 방(zzlogtest·zzlogtest2·0z7sl·o1uq2·zzping·zzsmoke) 기록은 삭제함. 그 전 나머지 기록(main·w7wi8 등 12/11~12/13)은 사용자 테스트.
- 이번 주 Cloudflare 통계(12/4~12/11): 평일 학교 시간(10시·13시)에 몰림, 주말 거의 없음, 12/4가 최대(한 방 12명 동시).
- 할 일: 며칠 쌓이면 모드별 인기·완주율·이탈 시점·채팅 속 요청을 정리해 업데이트 후보 뽑기.
