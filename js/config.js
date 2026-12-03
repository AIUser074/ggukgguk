"use strict";
// ---------- constants, content tables, small helpers (shared by every other script) ----------
const W=1280,H=720,PW=46,PH=52;
const GRAV=2300,SPEED=400,JUMP=880,BOUNCE=760,SPRING=1520;
const BR=22,GOAL_TOP=470,GOAL_W=92;
const COLORS=["#ff6b8b","#ff9a4d","#ffcf3d","#b6e35a","#5ef0c0","#4fd2ff","#6ea8ff","#c78bff","#ff8ad8","#e9e4f5"];
const TEAM=["#ff5a6e","#4fa3ff"],TEAMNAME=["빨강","파랑"];
const HATS=["없음","리본","파티모자","뿔","캡모자","꽃","고양이귀","새싹"];
const EYES=["동글","졸림","반짝","화남"];
const EMOTES=["ㅋㅋㅋㅋ","약오르지?","살려줘!!","가만 안 둬"];
const NAMES=["말랑이","두부","찹쌀떡","젤리","콩떡","만두","호떡","쫀득이","식빵","단무지"];
const MODES={
  soccer:{name:"축구",icon:"⚽",desc:"팀 나눠서 공을 상대 골대에",min:1,
    opts:[{k:"win",label:"승리 점수",vals:[3,5,7],fmt:v=>v+"점"}]},
  race:{name:"빨리 오르기",icon:"🏁",desc:"랜덤 코스를 먼저 오르면 승리",min:1,
    opts:[{k:"len",label:"코스 길이",vals:[0,1,2],fmt:v=>["짧게","보통","길게"][v]}]},
  bomb:{name:"폭탄 돌리기",icon:"💣",desc:"몸으로 부딪쳐 넘겨! 터질 때 든 사람 탈락",min:2,
    opts:[{k:"fuse",label:"폭탄 시간",vals:[0,1,2],fmt:v=>["짧게","보통","길게"][v]}]},
  crown:{name:"왕관 쟁탈",icon:"👑",desc:"왕관을 오래 쓰면 승리. 밟아서 뺏어",min:2,
    opts:[{k:"goal",label:"목표 시간",vals:[30,45,60],fmt:v=>v+"초"}]},
  hoops:{name:"농구",icon:"🏀",desc:"우클릭으로 잡고 꾹 눌러 슛. 멀리서 넣으면 3점",min:1,team:true,
    opts:[{k:"pts",label:"승리 점수",vals:[7,11,15],fmt:v=>v+"점"}]},
  sumo:{name:"밀어내기",icon:"🥊",desc:"밀고 던져서 섬 밖으로! 섬은 점점 줄어",min:2,
    opts:[{k:"shr",label:"섬 줄어드는 속도",vals:[0,1,2],fmt:v=>["느리게","보통","빠르게"][v]}]},
  dodge:{name:"똥피하기",icon:"💩",desc:"떨어지는 똥을 피해! 마지막까지 버티면 승리",min:1,
    opts:[{k:"dd",label:"난이도",vals:[0,1,2],fmt:v=>["순한맛","보통","매운맛"][v]}]}
};
MODES.soccer.team=true;
const MODE_ORDER=["soccer","hoops","race","bomb","crown","sumo","dodge"];
const RACE_LEN=[2400,3600,5000];
const MAPS={
  lobby:[
    {x:0,y:680,w:1280,h:40,ground:true},
    {x:110,y:530,w:250,h:18},{x:920,y:530,w:250,h:18},
    {x:470,y:430,w:340,h:18},
    {x:180,y:320,w:200,h:18},{x:900,y:320,w:200,h:18},
    {x:540,y:210,w:200,h:18}
  ],
  soccer:[
    {x:0,y:680,w:1280,h:40,ground:true},
    {x:0,y:GOAL_TOP-14,w:GOAL_W+10,h:14,bar:true},{x:W-GOAL_W-10,y:GOAL_TOP-14,w:GOAL_W+10,h:14,bar:true},
    {x:550,y:560,w:180,h:18}
  ],
  arena:[
    {x:0,y:680,w:1280,h:40,ground:true},
    {x:80,y:545,w:230,h:18},{x:970,y:545,w:230,h:18},
    {x:430,y:470,w:420,h:18},
    {x:150,y:385,w:200,h:18},{x:930,y:385,w:200,h:18},
    {x:545,y:300,w:190,h:18},
    {x:40,y:250,w:160,h:18},{x:1080,y:250,w:160,h:18},
    {x:330,y:185,w:170,h:18},{x:780,y:185,w:170,h:18}
  ],
  court:[
    {x:0,y:680,w:1280,h:40,ground:true},
    {x:250,y:520,w:150,h:18},{x:880,y:520,w:150,h:18}
  ],
  island:[
    {x:240,y:560,w:800,h:26,island:true},
    {x:120,y:430,w:150,h:18},{x:1010,y:430,w:150,h:18},
    {x:520,y:400,w:240,h:18}
  ],
  race:[{x:0,y:3560,w:1280,h:40,ground:true}]
};
// basketball hoops: rim front/back points, backboard, scoring line
const HOOPS=[{side:0,rx:120,ry:300,bx:30},{side:1,rx:W-120,ry:300,bx:W-30}];
const RIM_R=6,RIM_HALF=38,THREE_DIST=430;
const DEFAULT_KEYS={left:["KeyA","ArrowLeft"],right:["KeyD","ArrowRight"],jump:["KeyW","Space"],grab:["KeyE","KeyJ"],shove:["KeyQ","KeyK"],
  chat:["Enter",""],panel:["Tab",""],e1:["Digit1",""],e2:["Digit2",""],e3:["Digit3",""],e4:["Digit4",""]};
const ACTION_NAMES={left:"왼쪽",right:"오른쪽",jump:"점프",grab:"잡기 · 던지기 · 슛",shove:"밀치기",chat:"채팅",panel:"방 메뉴",
  e1:"말풍선 "+EMOTES[0],e2:"말풍선 "+EMOTES[1],e3:"말풍선 "+EMOTES[2],e4:"말풍선 "+EMOTES[3]};

function store(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}}
function loadJSON(k,d){try{const v=JSON.parse(store(k)||"null");return v==null?d:v}catch(e){return d}}
const BAD=new RegExp("[\\u0000-\\u001f\\u007f-\\u009f\\u200b-\\u200f\\u2028-\\u202e\\u2060-\\u206f\\ufeff]","g");
const clean=(s,n=10)=>String(s||"").replace(BAD,"").slice(0,n);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const safeColor=c=>COLORS.includes(c)?c:"#bbbbbb";
const intIn=(v,a,b,d)=>{v=parseInt(v,10);return Number.isFinite(v)&&v>=a&&v<=b?v:d};
const roomCode=s=>String(s||"").replace(/[^a-zA-Z0-9_-]/g,"").slice(0,24);
function keyLabel(code){
  if(!code)return"—";
  const m={ArrowLeft:"←",ArrowRight:"→",ArrowUp:"↑",ArrowDown:"↓",Space:"Space",Enter:"Enter",Tab:"Tab",ShiftLeft:"왼Shift",ShiftRight:"오른Shift",
    ControlLeft:"왼Ctrl",ControlRight:"오른Ctrl",AltLeft:"왼Alt",AltRight:"오른Alt",Backquote:"`",Minus:"-",Equal:"=",Comma:",",Period:".",Slash:"/",Semicolon:";",Quote:"'",BracketLeft:"[",BracketRight:"]",Backslash:"\\"};
  if(m[code])return m[code];
  if(code.startsWith("Key"))return code.slice(3);
  if(code.startsWith("Digit"))return code.slice(5);
  if(code.startsWith("Numpad"))return"숫자패드 "+code.slice(6);
  return code;
}
