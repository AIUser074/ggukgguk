"use strict";
// ---------- sound: 8-bit chiptune effects, generated theme music, volume settings ----------
let AC=null,busM=null,busS=null,busB=null;
const VOL=Object.assign({m:.8,s:.8,b:.45,mute:0},loadJSON("kk-vol",{}));
function saveVol(){store("kk-vol",JSON.stringify(VOL))}
function applyVol(){if(!AC)return;const t=AC.currentTime;busM.gain.setTargetAtTime(VOL.mute?0:VOL.m,t,.05);busS.gain.setTargetAtTime(VOL.s,t,.05);busB.gain.setTargetAtTime(VOL.b*1.3,t,.05)}
function audioInit(){
  if(AC){if(AC.state==="suspended")AC.resume();return}
  const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
  AC=new C();busM=AC.createGain();busS=AC.createGain();busB=AC.createGain();
  const comp=AC.createDynamicsCompressor();comp.threshold.value=-10;comp.ratio.value=4;
  busS.connect(busM);busB.connect(busM);busM.connect(comp);comp.connect(AC.destination);applyVol();
  setInterval(musicPump,25);
}
for(const ev of ["pointerdown","keydown","touchstart"])addEventListener(ev,audioInit,{capture:true,passive:true});
document.addEventListener("visibilitychange",()=>{if(!AC)return;if(document.hidden)AC.suspend();else AC.resume()});

// ---- effects: 8-bit style, NES-like channels ----
// q = 12.5% pulse, h = 25% pulse, s = square, t = triangle, n = noise
// each note: [channel, freq, end freq (0 = none), start s, length s, volume 0..1]
const lastSfx={};
function sfx(name,v){
  if(!AC||VOL.mute||VOL.s<=0)return;const t=AC.currentTime;if(lastSfx[name]>t-.05)return;lastSfx[name]=t;
  const g=AC.createGain();g.gain.value=v??1;g.connect(busS);blip(name,g);
}
const arp=(ch,fs,step,vol,last)=>fs.map((f,i)=>[ch,f,0,i*step,i===fs.length-1?(last||step):step,vol??1]);
const BLIPS={
  beep:[["s",880,0,0,.09]],go:[["s",1760,0,0,.28],["t",880,0,0,.28]],click:[["q",2400,0,0,.025,.6]],
  jump:[["h",360,1150,0,.17]], // Mario-style "boing" up-sweep
  spring:[["s",160,0,0,.03],["h",220,1400,.03,.26],["t",110,440,.03,.26,.8]],
  stomp:[["s",600,150,0,.09],["n",9,2,0,.07,.8]],
  shove:[["n",14,3,0,.09],["s",170,70,0,.09,.8]],
  throw:[["h",1300,250,0,.16],["n",18,6,0,.08,.4]],
  grab:arp("s",[330,494],.045,.9,.07),
  boom:[["n",6,.6,0,.55],["t",110,28,0,.45]],
  coin:[["s",988,0,0,.07],["s",1319,0,.07,.26]],
  gem:arp("q",[1568,2093,2637,3136],.045,1,.12),
  power:arp("h",[523,659,784,1047,1319,1568],.045,1,.12),
  check:arp("s",[784,1047,1568],.07,1,.18),
  correct:[["h",1047,0,0,.09],["h",1319,0,.09,.3],["t",523,0,0,.39,.7]],
  wrong:[["q",185,0,0,.13],["q",139,0,.15,.3],["t",92,0,0,.45,.7]],
  lose:[...arp("t",[494,466,440],.16,1),["t",415,370,.48,.5]],
  win:[...arp("s",[523,659,784,1047],.09,1),["s",784,0,.38,.08],["s",1047,0,.48,.45],...arp("t",[131,165,196,262],.12,1,.6)],
  whistle:arp("s",[2093,2349,2093,2349,2093,2349,2093],.04,.7),
  tag:arp("s",[880,1175,880,1397],.05,1,.1),
  fall:[["h",900,130,0,.5]],
};
let waves=null,noiseBuf=null;
function chipWave(type){
  if(!waves){waves={};for(const [k,d] of [["q",.125],["h",.25]]){const n=32,re=new Float32Array(n),im=new Float32Array(n);
    for(let i=1;i<n;i++)re[i]=2*Math.sin(Math.PI*i*d)/(Math.PI*i);waves[k]=AC.createPeriodicWave(re,im)}}
  return waves[type];
}
function chipNoise(){ // crunchy 8-bit noise: a low sample rate, so it steps like the NES noise channel
  if(!noiseBuf){const r=11025;noiseBuf=AC.createBuffer(1,r,r);const d=noiseBuf.getChannelData(0);let x=1;
    for(let i=0;i<r;i++){const b=((x>>0)^(x>>1))&1;x=(x>>1)|(b<<14);d[i]=x&1?.9:-.9}}
  return noiseBuf;
}
function blip(name,out){
  const notes=BLIPS[name]||BLIPS.beep,t=AC.currentTime;
  for(const [ch,f,f2,st,d,v] of notes){
    const e=AC.createGain(),t0=t+st,lv=(v??1)*{t:.3,n:.22,s:.18,h:.2,q:.22}[ch];let src;
    if(ch==="n"){src=AC.createBufferSource();src.buffer=chipNoise();src.loop=true;src.playbackRate.setValueAtTime(f/10,t0);if(f2)src.playbackRate.exponentialRampToValueAtTime(f2/10,t0+d)}
    else{src=AC.createOscillator();if(ch==="t")src.type="triangle";else if(ch==="s")src.type="square";else src.setPeriodicWave(chipWave(ch));
      src.frequency.setValueAtTime(f,t0);if(f2)src.frequency.exponentialRampToValueAtTime(f2,t0+d)}
    src.connect(e);e.connect(out);
    e.gain.setValueAtTime(lv,t0);e.gain.setValueAtTime(lv,t0+d*.6);e.gain.linearRampToValueAtTime(0,t0+d); // hard on, short tail: no soft fade-in
    src.start(t0);src.stop(t0+d+.02)}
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
let mus={name:"",tr:null,g:null,step:0,next:0,mel:{}},drumBuf=null,musIn=null;
// music goes through a soft low-pass and a small echo so it sits in the background instead of buzzing
function musChain(){
  if(musIn)return musIn;musIn=AC.createBiquadFilter();musIn.type="lowpass";musIn.frequency.value=2300;musIn.Q.value=.4;musIn.connect(busB);
  const dl=AC.createDelay(1),fb=AC.createGain(),wet=AC.createGain();dl.delayTime.value=.3;fb.gain.value=.25;wet.gain.value=.16;
  musIn.connect(dl);dl.connect(fb);fb.connect(dl);dl.connect(wet);wet.connect(busB);return musIn;
}
const mtof=m=>440*Math.pow(2,(m-69)/12);
function degNote(tr,d,oct){const s=SC[tr.sc],n=s.length;const o=Math.floor(d/n);return tr.key+s[((d%n)+n)%n]+12*(o+(oct||0))}
function phrase(tr,idx){ // a 2-bar melody from the seed (same every time, so tunes stick); mostly small steps, easy to hum
  const key=tr.seed+":"+idx;if(mus.mel[key])return mus.mel[key];
  const R=rng(tr.seed*977+idx*131),notes=[];let d=7+Math.floor(R()*5),s=0;
  while(s<32){if(R()<tr.den){const len=1+Math.floor(R()*3);const strong=s%8===0;const chord=tr.prog[Math.floor(s/16+idx*2)%tr.prog.length];
      if(strong)d=chord+7+[0,2,4][Math.floor(R()*3)];else d+=[-1,-1,1,1,0,2,-2][Math.floor(R()*7)];d=clamp(d,3,12);notes.push({s,d,len:len*2});s+=len*2}else s+=2}
  return mus.mel[key]=notes;
}
function voice(type,freq,t,dur,vol,out){
  const o=AC.createOscillator(),e=AC.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);o.connect(e);e.connect(out);
  e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(vol,t+.01);e.gain.setTargetAtTime(vol*.6,t+.03,.05);e.gain.setTargetAtTime(0,t+dur*.9,.04);o.start(t);o.stop(t+dur+.3);
}
function drum(kind,t,out){
  if(kind==="k"||kind==="t"){const o=AC.createOscillator(),e=AC.createGain();o.frequency.setValueAtTime(kind==="k"?150:190,t);o.frequency.exponentialRampToValueAtTime(kind==="k"?42:90,t+.14);
    o.connect(e);e.connect(out);e.gain.setValueAtTime(kind==="k"?.36:.3,t);e.gain.exponentialRampToValueAtTime(.001,t+(kind==="k"?.18:.3));o.start(t);o.stop(t+.35);return}
  if(!drumBuf){drumBuf=AC.createBuffer(1,AC.sampleRate*.3,AC.sampleRate);const d=drumBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  const n=AC.createBufferSource(),f=AC.createBiquadFilter(),e=AC.createGain();n.buffer=drumBuf;f.type="highpass";f.frequency.value=kind==="s"?1200:7000;
  n.connect(f);f.connect(e);e.connect(out);const d=kind==="s"?.13:.035;e.gain.setValueAtTime(kind==="s"?.13:.035,t);e.gain.exponentialRampToValueAtTime(.001,t+d);n.start(t);n.stop(t+d+.02);
}
function playStep(tr,st,t,out){
  const sd=60/tr.bpm/4,b=st%16,bar=Math.floor(st/16),deg=tr.prog[bar%tr.prog.length],dr=DRUMS[tr.dr]||DRUMS.none;
  for(const k of ["k","s","h","t"])if((dr[k]||[]).includes(b))drum(k,t,out);
  if(b%4===0||(tr.dr==="rock"&&b===6)||(tr.dr==="four"&&b%4===2))voice("triangle",mtof(degNote(tr,deg,-2)),t,sd*(b%4===0?3:1.5),.22,out); // bass
  if(b===0){for(const k of [0,2,4])voice("sine",mtof(degNote(tr,deg+k,-1)),t,sd*15,.035,out)} // soft pad chord
  if(tr.arp&&b%2===0)voice("sine",mtof(degNote(tr,deg+[0,2,4,7][(b/2)%4],0)),t,sd*1.6,.032,out);
  const ph=phrase(tr,[0,1,0,2][Math.floor(bar/2)%4]),ps=st%32; // phrases A B A C
  for(const n of ph)if(n.s===ps){const w=tr.lead==="sawtooth"?"triangle":tr.lead,lv={square:.03,triangle:.1,sine:.11}[w];voice(w,mtof(degNote(tr,n.d,0)),t,sd*n.len,lv,out)}
}
function musicPump(){
  if(!AC||AC.state!=="running")return;
  const want=wantTrack();
  if(want!==mus.name){
    if(mus.g){const g=mus.g;g.gain.setTargetAtTime(0,AC.currentTime,.25);setTimeout(()=>g.disconnect(),1500)}
    mus={name:want,tr:TRACKS[want]||null,g:null,step:0,next:AC.currentTime+.1,mel:{}};
    if(mus.tr){mus.g=AC.createGain();mus.g.gain.value=0;mus.g.gain.setTargetAtTime(1,AC.currentTime,.3);mus.g.connect(musChain())}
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
