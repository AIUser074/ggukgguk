"use strict";
// ---------- sound: earshot effects (sfxdata.js), generated theme music, volume settings ----------
let AC=null,busM=null,busS=null,busB=null;const SFXB={};
const VOL=Object.assign({m:.8,s:.8,b:.45,mute:0},loadJSON("kk-vol",{}));
function saveVol(){store("kk-vol",JSON.stringify(VOL))}
function applyVol(){if(!AC)return;const t=AC.currentTime;busM.gain.setTargetAtTime(VOL.mute?0:VOL.m,t,.05);busS.gain.setTargetAtTime(VOL.s,t,.05);busB.gain.setTargetAtTime(VOL.b*1.3,t,.05)}
function audioInit(){
  if(AC){if(AC.state==="suspended")AC.resume();return}
  const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
  AC=new C();busM=AC.createGain();busS=AC.createGain();busB=AC.createGain();
  const comp=AC.createDynamicsCompressor();comp.threshold.value=-10;comp.ratio.value=4;
  busS.connect(busM);busB.connect(busM);busM.connect(comp);comp.connect(AC.destination);applyVol();
  for(const k in SFX_DATA){try{const bin=atob(SFX_DATA[k]),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
    AC.decodeAudioData(u.buffer,b=>{SFXB[k]=b},()=>{})}catch(e){}}
  setInterval(musicPump,25);
}
for(const ev of ["pointerdown","keydown","touchstart"])addEventListener(ev,audioInit,{capture:true,passive:true});
document.addEventListener("visibilitychange",()=>{if(!AC)return;if(document.hidden)AC.suspend();else AC.resume()});

// ---- effects ----
const lastSfx={};
function sfx(name,v){
  if(!AC||VOL.mute||VOL.s<=0)return;const t=AC.currentTime;if(lastSfx[name]>t-.05)return;lastSfx[name]=t;
  const g=AC.createGain();g.gain.value=v??1;g.connect(busS);
  const b=SFXB[name];
  if(b){const s=AC.createBufferSource();s.buffer=b;s.playbackRate.value=1+(Math.random()-.5)*.08;s.connect(g);s.start();return}
  blip(name,g); // no decoded file (old browser): a tiny synth stand-in
}
// short synth jingles for sounds without a recording: [wave, [freq, start s, length s]...], "~" = glide
const BLIPS={beep:["square",[[880,0,.1]]],go:["square",[[1320,0,.35]]],click:["triangle",[[1800,0,.03]]],
  coin:["square",[[988,0,.07],[1319,.07,.18]]],gem:["square",[[1319,0,.06],[1976,.06,.16]]],power:["square",[[523,0,.08],[659,.08,.08],[784,.16,.08],[1047,.24,.2]]],
  check:["triangle",[[784,0,.1],[1175,.1,.25]]],correct:["triangle",[[523,0,.1],[659,.1,.1],[784,.2,.1],[1047,.3,.35]]],
  wrong:["sawtooth",[[140,0,.35]]],lose:["triangle",[[392,0,.18],[330,.18,.18],[262,.36,.4]]],win:["square",[[523,0,.1],[659,.1,.1],[784,.2,.1],[1047,.3,.12],[784,.42,.08],[1047,.5,.45]]],
  whistle:["sine",[[2600,0,.35]]],tag:["square",["~",440,1320,0,.18]],fall:["triangle",["~",880,220,0,.45]],
  jump:["square",["~",300,700,0,.12]],spring:["sine",["~",200,900,0,.3]],stomp:["square",["~",300,80,0,.12]],shove:["sawtooth",["~",200,60,0,.12]],
  throw:["triangle",["~",900,300,0,.15]],grab:["square",[[330,0,.05],[440,.05,.06]]],boom:["sawtooth",["~",120,30,0,.5]]};
function blip(name,out){
  const [type,seq]=BLIPS[name]||BLIPS.beep,t=AC.currentTime,vol=type==="sine"||type==="triangle"?.2:.1;
  const notes=seq[0]==="~"?[[seq[1],seq[3],seq[4],seq[2]]]:seq;
  for(const [f,st,d,f2] of notes){const o=AC.createOscillator(),e=AC.createGain();o.type=type;o.connect(e);e.connect(out);
    o.frequency.setValueAtTime(f,t+st);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+st+d);if(name==="whistle"){const l=AC.createOscillator(),lg=AC.createGain();l.frequency.value=28;lg.gain.value=90;l.connect(lg);lg.connect(o.frequency);l.start(t);l.stop(t+d)}
    e.gain.setValueAtTime(0,t+st);e.gain.linearRampToValueAtTime(vol,t+st+.008);e.gain.exponentialRampToValueAtTime(.001,t+st+d);o.start(t+st);o.stop(t+st+d+.02)}
}

// ---- music: a small step sequencer, one tune per mode / map theme ----
const SC={major:[0,2,4,5,7,9,11],minor:[0,2,3,5,7,8,10],dorian:[0,2,3,5,7,9,10],harm:[0,2,3,5,7,8,11],lyd:[0,2,4,6,7,9,11],mixo:[0,2,4,5,7,9,10]};
// bpm, key (midi), scale, chord degrees per bar, lead wave, drum style, melody density, arpeggio on/off, seed
const TRACKS={
  lobby:{bpm:96,key:60,sc:"major",prog:[0,5,3,4],lead:"triangle",dr:"soft",den:.4,arp:1,seed:3},
  soccer:{bpm:138,key:62,sc:"major",prog:[0,3,4,3],lead:"square",dr:"rock",den:.55,arp:0,seed:11},
  hoops:{bpm:100,key:57,sc:"dorian",prog:[0,3,0,4],lead:"square",dr:"shuffle",den:.5,arp:0,seed:21},
  race:{bpm:158,key:64,sc:"minor",prog:[5,3,0,4],lead:"square",dr:"four",den:.6,arp:1,seed:5},
  race2:{bpm:150,key:60,sc:"major",prog:[0,4,5,3],lead:"square",dr:"rock",den:.6,arp:1,seed:8},
  sumo:{bpm:92,key:55,sc:"minor",prog:[0,0,5,4],lead:"triangle",dr:"taiko",den:.35,arp:0,seed:31},
  tag:{bpm:144,key:65,sc:"major",prog:[0,3,4,0],lead:"square",dr:"rock",den:.55,arp:0,seed:17},
  gems:{bpm:118,key:65,sc:"lyd",prog:[0,1,0,4],lead:"sine",dr:"four",den:.45,arp:1,seed:41},
  hex:{bpm:130,key:61,sc:"minor",prog:[0,5,2,6],lead:"sawtooth",dr:"four",den:.5,arp:1,seed:51},
  ox:{bpm:106,key:60,sc:"major",prog:[0,3,4,0],lead:"triangle",dr:"soft",den:.4,arp:1,seed:61},
  map_playground:{bpm:124,key:62,sc:"major",prog:[0,3,4,3],lead:"square",dr:"rock",den:.5,arp:1,seed:71},
  map_clouds:{bpm:84,key:65,sc:"lyd",prog:[0,4,5,3],lead:"sine",dr:"none",den:.35,arp:1,seed:72},
  map_ice:{bpm:92,key:62,sc:"minor",prog:[0,5,3,4],lead:"sine",dr:"soft",den:.3,arp:1,seed:73},
  map_factory:{bpm:128,key:57,sc:"dorian",prog:[0,0,3,4],lead:"square",dr:"four",den:.45,arp:1,seed:74},
  map_tree:{bpm:102,key:67,sc:"major",prog:[0,4,5,3],lead:"triangle",dr:"shuffle",den:.45,arp:0,seed:75},
  map_beach:{bpm:110,key:64,sc:"mixo",prog:[0,6,3,0],lead:"triangle",dr:"shuffle",den:.5,arp:0,seed:76},
  map_city:{bpm:100,key:57,sc:"minor",prog:[0,5,2,6],lead:"sawtooth",dr:"four",den:.4,arp:1,seed:77},
  map_space:{bpm:80,key:62,sc:"minor",prog:[0,5,3,6],lead:"sine",dr:"none",den:.3,arp:1,seed:78},
  map_castle:{bpm:112,key:59,sc:"harm",prog:[0,5,3,4],lead:"square",dr:"march",den:.5,arp:0,seed:79},
};
const DRUMS={ // per 16 steps: k kick, s snare, h hat, t tom
  four:{k:[0,4,8,12],s:[4,12],h:[2,6,10,14]},rock:{k:[0,8,10],s:[4,12],h:[0,2,4,6,8,10,12,14]},soft:{k:[0,8],s:[],h:[4,12]},
  shuffle:{k:[0,10],s:[4,12],h:[0,3,4,7,8,11,12,15]},march:{k:[0,8],s:[4,6,7,12,14,15],h:[]},taiko:{t:[0,3,6,8,11,14],k:[0],s:[],h:[]},none:{k:[],s:[],h:[]}};
let mus={name:"",tr:null,g:null,step:0,next:0,mel:{}},noiseBuf=null;
const mtof=m=>440*Math.pow(2,(m-69)/12);
function degNote(tr,d,oct){const s=SC[tr.sc],n=s.length;const o=Math.floor(d/n);return tr.key+s[((d%n)+n)%n]+12*(o+(oct||0))}
function phrase(tr,idx){ // a 2-bar melody, made the same way every time from the seed so tunes repeat and stick
  const key=tr.seed+":"+idx;if(mus.mel[key])return mus.mel[key];
  const R=rng(tr.seed*977+idx*131),notes=[];let d=7+Math.floor(R()*5),s=0;
  while(s<32){if(R()<tr.den){const len=1+Math.floor(R()*3);const strong=s%8===0;const chord=tr.prog[Math.floor(s/16+idx*2)%tr.prog.length];
      if(strong)d=chord+7+[0,2,4][Math.floor(R()*3)];else d+=Math.floor(R()*5)-2;d=clamp(d,3,12);notes.push({s,d,len:len*2});s+=len*2}else s+=2}
  return mus.mel[key]=notes;
}
function voice(type,freq,t,dur,vol,out){
  const o=AC.createOscillator(),e=AC.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);o.connect(e);e.connect(out);
  e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(vol,t+.01);e.gain.setTargetAtTime(vol*.6,t+.03,.05);e.gain.setTargetAtTime(0,t+dur*.9,.04);o.start(t);o.stop(t+dur+.3);
}
function drum(kind,t,out){
  if(kind==="k"||kind==="t"){const o=AC.createOscillator(),e=AC.createGain();o.frequency.setValueAtTime(kind==="k"?150:190,t);o.frequency.exponentialRampToValueAtTime(kind==="k"?42:90,t+.14);
    o.connect(e);e.connect(out);e.gain.setValueAtTime(kind==="k"?.5:.4,t);e.gain.exponentialRampToValueAtTime(.001,t+(kind==="k"?.18:.3));o.start(t);o.stop(t+.35);return}
  if(!noiseBuf){noiseBuf=AC.createBuffer(1,AC.sampleRate*.3,AC.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  const n=AC.createBufferSource(),f=AC.createBiquadFilter(),e=AC.createGain();n.buffer=noiseBuf;f.type="highpass";f.frequency.value=kind==="s"?1200:7000;
  n.connect(f);f.connect(e);e.connect(out);const d=kind==="s"?.13:.035;e.gain.setValueAtTime(kind==="s"?.22:.08,t);e.gain.exponentialRampToValueAtTime(.001,t+d);n.start(t);n.stop(t+d+.02);
}
function playStep(tr,st,t,out){
  const sd=60/tr.bpm/4,b=st%16,bar=Math.floor(st/16),deg=tr.prog[bar%tr.prog.length],dr=DRUMS[tr.dr]||DRUMS.none;
  for(const k of ["k","s","h","t"])if((dr[k]||[]).includes(b))drum(k,t,out);
  if(b%4===0||(tr.dr==="rock"&&b===6)||(tr.dr==="four"&&b%4===2))voice("triangle",mtof(degNote(tr,deg,-2)),t,sd*(b%4===0?3:1.5),.22,out); // bass
  if(b===0){for(const k of [0,2,4])voice("sine",mtof(degNote(tr,deg+k,-1)),t,sd*15,.035,out)} // soft pad chord
  if(tr.arp&&b%2===0)voice("sine",mtof(degNote(tr,deg+[0,2,4,7][(b/2)%4],0)),t,sd*1.6,.05,out);
  const ph=phrase(tr,[0,1,0,2][Math.floor(bar/2)%4]),ps=st%32; // phrases A B A C
  for(const n of ph)if(n.s===ps){const lv={square:.045,sawtooth:.04,triangle:.11,sine:.12}[tr.lead];voice(tr.lead,mtof(degNote(tr,n.d,0)),t,sd*n.len,lv,out)}
}
function musicPump(){
  if(!AC||AC.state!=="running")return;
  const want=wantTrack();
  if(want!==mus.name){
    if(mus.g){const g=mus.g;g.gain.setTargetAtTime(0,AC.currentTime,.25);setTimeout(()=>g.disconnect(),1500)}
    mus={name:want,tr:TRACKS[want]||null,g:null,step:0,next:AC.currentTime+.1,mel:{}};
    if(mus.tr){mus.g=AC.createGain();mus.g.gain.value=0;mus.g.gain.setTargetAtTime(1,AC.currentTime,.3);mus.g.connect(busB)}
  }
  if(!mus.tr||VOL.b<=0||VOL.mute){mus.next=AC.currentTime+.05;return}
  const sd=60/mus.tr.bpm/4;
  if(mus.next<AC.currentTime-.2)mus.next=AC.currentTime+.05;
  while(mus.next<AC.currentTime+.15){playStep(mus.tr,mus.step,mus.next,mus.g);mus.step++;mus.next+=sd}
}
function wantTrack(){
  if(!entered||G.ph==="free")return"lobby";
  const a=arena();if(MODES[G.m]&&MODES[G.m].maps&&a)return"map_"+a.id;
  return TRACKS[G.m]?G.m:"lobby";
}

// ---- hooking game events: popups, my own moves, round state ----
const POP_SFX={"꾹!":"stomp","퍽":"shove","덥석":"grab","슝~":"throw","뿅!":"spring","뻥!":"shove","슛":"throw","슛!!":"throw","펑!!":"boom",
  "체크포인트!":"check","체크포인트로 복귀":"check","더블점프!":"power","부스트!":"power","도착!":"win","탈출!":"spring","휙":"jump","다시 떨어지는 중~":"fall"};
const _popup=popup;
popup=function(x,y,text,color){_popup(x,y,text,color);const s=POP_SFX[text];if(s){const d=Math.hypot(x-(me.x+PW/2),y-(me.y+PH/2));sfx(s,clamp(1.1-d/1100,.3,1))}};
const _tutEvent=tutEvent;
tutEvent=function(id,amount){if(id==="jump")sfx("jump",.7);else if(id==="shove")sfx("throw",.45);_tutEvent(id,amount)};
const _toast=toast;
toast=function(msg){_toast(msg);if(/들어왔어/.test(msg))sfx("coin",.5);else if(/탈락/.test(msg)&&!/펑/.test(msg))sfx("fall",.8);else if(/왕관 뺏었다|폭탄 받았다/.test(msg))sfx(/폭탄/.test(msg)?"wrong":"power")};
let au={r:-1,beep:-1,go:-1,ph:"",gl:-1,crown:null,bomb:null,out:false};
setInterval(()=>{
  if(!AC||!entered)return;const now=Date.now();
  if(G.r!==au.r){au.r=G.r;au.beep=-1;au.go=-1}
  if(G.ph==="play"&&now<G.st){const s=Math.ceil((G.st-now)/1000);if(s<=3&&s!==au.beep){au.beep=s;blipOut("beep")}}
  else if(G.ph==="play"&&au.go!==G.r&&now-G.st<600){au.go=G.r;sfx("go")}
  if(G.ph==="end"&&au.ph!=="end"&&G.res){const l=G.res.l||[];const won=(G.m==="soccer"||G.m==="hoops")?G.win===G.tm[myPeer]:l[0]&&l[0].n===me.name;sfx(won?"win":"lose")}
  au.ph=G.ph;
  if((G.m==="soccer"||G.m==="hoops")&&G.gl!==au.gl){if(G.gl>=0)sfx("whistle");au.gl=G.gl}
  const ch=G.crown&&G.crown.hd;if(ch!==au.crown){if(ch===myPeer)sfx("power");au.crown=ch}
  const bh=G.bomb&&G.bomb.hd;if(bh!==au.bomb){if(bh)sfx("tag",.8);au.bomb=bh}
  const out=isOut(myPeer);if(out&&!au.out&&G.m!=="bomb")sfx("lose",.7);au.out=out;
},50);
function blipOut(n){if(!AC||VOL.mute||VOL.s<=0)return;const g=AC.createGain();g.connect(busS);blip(n,g)}
// little click on buttons
addEventListener("pointerdown",e=>{if(e.target.closest&&e.target.closest("button:not(#tpad button)"))setTimeout(()=>blipOut("click"),0)},true);

// ---- settings: volume sliders (기타 tab) and the 🔊 button ----
const _renderSettings=renderSettings;
renderSettings=function(tab){
  _renderSettings(tab);if(tab!=="etc")return;
  const box=el("div",{class:"vols"});
  for(const [k,label,test] of [["m","🔊 전체","coin"],["b","🎵 배경음",null],["s","💥 효과음","stomp"]]){
    const r=el("input",{type:"range",min:"0",max:"1",step:"0.05",value:String(VOL[k]),"aria-label":label});
    r.addEventListener("input",()=>{VOL[k]=+r.value;if(k==="m"&&VOL.mute){VOL.mute=0;muteIcon()}applyVol();saveVol()});
    if(test)r.addEventListener("change",()=>sfx(test));
    box.append(el("label",{class:"optrow"},el("span",{text:label}),r));
  }
  $("setBody").prepend(box);
};
function muteIcon(){const b=$("btnMute");if(b){b.textContent=VOL.mute?"🔇":"🔊";b.title=VOL.mute?"소리 켜기":"소리 끄기"}}
if($("btnMute")){$("btnMute").addEventListener("click",()=>{audioInit();VOL.mute=VOL.mute?0:1;applyVol();saveVol();muteIcon()});muteIcon()}
