// 채팅 금지: every chat line the swear filter catches is a strike; 3 strikes inside 3 minutes mutes chat,
// 1 → 3 → 10 → 30 minutes for repeat offences. Kept in localStorage so a refresh doesn't clear it.
// Emote buttons (fixed phrases) still work while muted, and so do hints in the social games.
(function(){
const KEY="kk-mute",WIN=180e3,MAX=3,STEPS=[60e3,180e3,600e3,1800e3],FORGET=24*3600e3;
const load=()=>{try{const o=JSON.parse(localStorage.getItem(KEY)||"{}");return{lv:o.lv|0,until:+o.until||0,hits:Array.isArray(o.hits)?o.hits:[],last:+o.last||0}}catch(e){return{lv:0,until:0,hits:[],last:0}}};
const save=s=>{try{localStorage.setItem(KEY,JSON.stringify(s))}catch(e){}};
let S=load();if(Date.now()-S.last>FORGET){S={lv:0,until:0,hits:[],last:0};save(S)}   // a clean day wipes the record
const left=()=>Math.max(0,S.until-Date.now());
const mmss=ms=>{const s=Math.ceil(ms/1e3);return`${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`};
const EMO=new Set(typeof EMOTES!=="undefined"?Object.values(EMOTES):[]);
function strike(){
  const now=Date.now();S.hits=S.hits.filter(t=>now-t<WIN);S.hits.push(now);S.last=now;
  if(S.hits.length>=MAX){S.until=now+STEPS[Math.min(S.lv,STEPS.length-1)];S.lv++;S.hits=[];save(S);
    toast(`🔇 채팅 금지 ${mmss(left())}`);if(typeof closeChat==="function")closeChat();return}
  save(S);toast(`⚠ 욕설 경고 ${S.hits.length}/${MAX}`)}
const _say=say;
say=function(text){
  const t=String(text||"");
  const social=typeof XT!=="undefined"&&XT[G.m]&&XT[G.m].social&&G.ph==="play";
  if(left()>0&&!EMO.has(t)&&!social){toast(`🔇 채팅 금지 ${mmss(left())}`);return}
  if(!EMO.has(t)&&typeof CZ!=="undefined"&&CZ.hit(t))strike();
  return _say(text)};
const _open=openChat;
openChat=function(){if(left()>0){toast(`🔇 채팅 금지 ${mmss(left())}`);return}return _open()};
window.kkMute={state:()=>({...S,left:left()}),reset:()=>{S={lv:0,until:0,hits:[],last:0};save(S)}};
})();
