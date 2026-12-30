"use strict";
// ---------- theme music: every kind of game gets its own genre, instruments and a hand-written tune ----------
// A theme = tempo, key, scale, chord loop, lead instrument, bass style, chord style, drum kit, swing, and two
// 2-bar melodies (A and B). Melody notation: "degree/length" in 16th steps, "r" = rest, "|" = bar line (ignored).
// The song loops A B A B, then 4 bars without the lead so it doesn't wear you out.
const THEMES={
  lobby:{bpm:92,key:65,sc:"major",prog:[0,5,1,4],inst:"epiano",bass:"bossa",comp:"pad",dr:"bossa",sw:0,
    A:"4/3 4/1 2/2 0/2 2/4 1/4 | 0/2 1/2 2/2 4/2 5/8",B:"7/3 7/1 6/2 4/2 5/4 4/4 | 2/2 1/2 0/2 1/2 0/8"},
  chase:{bpm:152,key:62,sc:"major",prog:[0,3,4,0],inst:"brass",bass:"oct",comp:"stab",dr:"ska",sw:0,
    A:"0/1 r/1 2/1 r/1 4/2 4/2 5/1 r/1 4/1 r/1 2/4 | 3/1 r/1 3/1 r/1 1/2 1/2 2/1 r/1 1/1 r/1 -1/4",B:"4/1 5/1 6/1 7/1 7/2 6/2 5/2 4/2 2/4 | 3/2 2/2 1/2 0/2 1/4 r/4"},
  race:{bpm:164,key:64,sc:"minor",prog:[5,6,0,0],inst:"lead",bass:"oct",comp:"arp",dr:"euro",sw:0,
    A:"7/2 6/2 7/2 4/2 7/2 6/2 7/4 | 9/2 7/2 6/2 4/2 6/4 r/4",B:"4/2 5/2 6/2 7/2 9/4 7/4 | 6/2 5/2 4/2 2/2 4/8"},
  kart:{bpm:150,key:67,sc:"mixo",prog:[0,6,3,0],inst:"synbrass",bass:"slap",comp:"stab",dr:"break",sw:.08,
    A:"0/2 0/1 2/1 4/2 0/2 6/2 4/2 2/4 | 3/2 3/1 4/1 5/2 4/2 2/2 0/2 1/4",B:"7/3 7/1 6/2 7/2 9/4 7/4 | 6/2 4/2 6/2 7/2 4/8"},
  spooky:{bpm:96,key:57,sc:"harm",prog:[0,0,5,4],inst:"box",bass:"drone",comp:"trem",dr:"heart",sw:0,
    A:"7/2 6/2 4/2 6/2 7/4 r/4 | 5/2 4/2 3/2 2/2 1/4 -1/4",B:"9/4 8/4 7/4 6/4 | 7/2 4/2 5/2 6/2 7/8"},
  battle:{bpm:124,key:62,sc:"minor",prog:[0,5,6,0],inst:"brass",bass:"oct",comp:"pad",dr:"war",sw:0,
    A:"0/4 4/2 3/2 2/4 0/4 | 1/2 2/2 3/2 4/2 5/4 4/4",B:"7/4 6/2 5/2 4/4 2/4 | 3/2 4/2 5/2 3/2 4/8"},
  west:{bpm:108,key:62,sc:"harm",prog:[0,0,6,4],inst:"whistle",bass:"gallop",comp:"none",dr:"gallop",sw:0,
    A:"0/2 4/2 7/8 r/4 | 6/2 4/2 5/2 4/2 2/8",B:"7/2 9/2 10/6 9/2 7/4 | 6/2 5/2 4/2 2/2 0/8"},
  squid:{bpm:112,key:64,sc:"minor",prog:[0,3,0,4],inst:"recorder",bass:"root",comp:"none",dr:"tick",sw:0,
    A:"4/2 4/2 2/2 4/2 7/4 4/4 | 5/2 5/2 4/2 2/2 4/8",B:"7/2 7/2 5/2 7/2 9/4 7/4 | 5/2 4/2 2/2 1/2 0/8"},
  bus:{bpm:112,key:65,sc:"major",prog:[3,2,1,0],inst:"epiano",bass:"slap",comp:"stab",dr:"four",sw:.1,
    A:"4/2 5/2 6/2 7/4 6/2 4/4 | 5/2 4/2 2/2 4/6 r/4",B:"9/3 8/1 7/2 6/2 7/4 4/4 | 5/2 6/2 7/2 9/2 7/8"},
  tropical:{bpm:118,key:67,sc:"major",prog:[0,3,4,0],inst:"steel",bass:"bossa",comp:"stab",dr:"shuffle",sw:.12,
    A:"0/1 2/1 4/2 4/2 2/2 4/2 5/2 4/4 | 2/1 1/1 0/2 1/2 2/2 4/4 r/4",B:"7/2 7/1 7/1 6/2 4/2 5/4 4/4 | 2/2 4/2 2/2 1/2 0/8"},
  obby:{bpm:140,key:65,sc:"major",prog:[0,3,4,0],inst:"marimba",bass:"tuba",comp:"oompah",dr:"bouncy",sw:0,
    A:"0/2 0/1 r/1 4/2 2/2 3/2 3/1 r/1 1/4 | 2/2 2/1 r/1 4/2 7/2 6/2 4/2 5/4",B:"7/2 6/2 5/2 4/2 5/2 4/2 2/4 | 3/2 2/2 1/2 0/2 1/2 4/2 0/4"},
  heist:{bpm:132,key:64,sc:"minor",prog:[0,0,5,4],inst:"pluck",bass:"walk",comp:"none",dr:"break",sw:.15,
    A:"0/2 0/1 1/1 2/2 0/2 4/4 3/2 2/2 | 0/2 0/1 1/1 2/2 0/2 -1/8",B:"7/2 6/2 5/2 4/2 3/2 2/2 1/4 | 2/2 3/2 4/2 6/2 7/8"},
  sports:{bpm:128,key:62,sc:"major",prog:[0,4,5,3],inst:"brass",bass:"oct",comp:"pad",dr:"rock",sw:0,
    A:"0/4 0/2 4/2 4/4 2/4 | 5/4 4/2 2/2 1/8",B:"7/4 7/2 9/2 7/4 4/4 | 5/2 4/2 2/2 4/2 0/8"},
  quiz:{bpm:112,key:60,sc:"major",prog:[0,5,3,4],inst:"pluck",bass:"walk",comp:"arp",dr:"soft",sw:.1,
    A:"4/2 2/2 4/2 7/2 6/4 4/4 | 5/2 4/2 2/2 1/2 2/8",B:"0/2 2/2 4/2 5/2 7/4 9/4 | 7/2 5/2 4/2 2/2 4/8"},
  arcade:{bpm:156,key:60,sc:"minor",prog:[0,5,3,4],inst:"chip",bass:"oct",comp:"arp",dr:"chip",sw:0,
    A:"0/2 2/2 4/2 7/2 6/2 4/2 2/4 | 3/2 4/2 3/2 2/2 -1/8",B:"7/2 7/2 9/2 7/2 6/4 4/4 | 5/2 4/2 2/2 1/2 0/8"},
  // the shared arena maps (tag / tail / crown use these)
  map_playground:{bpm:126,key:62,sc:"major",prog:[0,3,4,3],inst:"chip",bass:"oct",comp:"arp",dr:"rock",sw:0,
    A:"0/2 2/2 4/2 2/2 5/4 4/4 | 2/2 4/2 2/2 1/2 0/8",B:"4/2 5/2 7/2 5/2 4/4 2/4 | 3/2 2/2 1/2 2/2 4/8"},
  map_clouds:{bpm:84,key:65,sc:"lyd",prog:[0,4,5,3],inst:"epiano",bass:"root",comp:"arp",dr:"none",sw:0,
    A:"4/4 5/4 7/8 | 6/4 5/4 4/8",B:"7/4 8/4 9/8 | 7/4 5/4 4/8"},
  map_ice:{bpm:92,key:62,sc:"minor",prog:[0,5,3,4],inst:"box",bass:"root",comp:"arp",dr:"soft",sw:0,
    A:"7/2 4/2 2/2 4/2 7/4 9/4 | 7/2 6/2 4/2 2/2 4/8",B:"0/2 2/2 4/2 5/2 4/4 2/4 | 1/2 2/2 4/2 2/2 0/8"},
  map_factory:{bpm:128,key:57,sc:"dorian",prog:[0,0,3,4],inst:"pluck",bass:"slap",comp:"stab",dr:"four",sw:0,
    A:"0/2 0/2 3/2 0/2 4/2 3/2 0/4 | 0/2 0/2 3/2 5/2 4/4 r/4",B:"7/2 5/2 4/2 3/2 4/4 0/4 | 3/2 4/2 5/2 4/2 3/8"},
  map_tree:{bpm:102,key:67,sc:"major",prog:[0,4,5,3],inst:"marimba",bass:"bossa",comp:"oompah",dr:"shuffle",sw:.12,
    A:"4/2 2/2 0/2 2/2 4/4 4/4 | 5/2 4/2 2/2 4/2 2/8",B:"7/2 5/2 4/2 5/2 7/4 9/4 | 7/2 5/2 4/2 2/2 0/8"},
  map_beach:{bpm:112,key:64,sc:"mixo",prog:[0,6,3,0],inst:"steel",bass:"bossa",comp:"stab",dr:"shuffle",sw:.12,
    A:"0/2 2/2 4/2 4/2 6/2 4/2 2/4 | 3/2 4/2 3/2 2/2 0/8",B:"7/2 6/2 4/2 6/2 7/4 4/4 | 6/2 4/2 3/2 2/2 0/8"},
  map_city:{bpm:100,key:57,sc:"minor",prog:[0,5,2,6],inst:"epiano",bass:"walk",comp:"stab",dr:"brush",sw:.18,
    A:"4/3 3/1 2/2 0/2 2/4 r/4 | 4/2 5/2 6/2 7/2 6/8",B:"7/2 6/2 4/2 2/2 3/4 4/4 | 2/2 0/2 -1/2 0/2 2/8"},
  map_space:{bpm:80,key:62,sc:"minor",prog:[0,5,3,6],inst:"glass",bass:"drone",comp:"arp",dr:"none",sw:0,
    A:"7/6 6/2 4/8 | 5/6 4/2 2/8",B:"9/6 7/2 6/8 | 4/4 5/4 4/8"},
  map_castle:{bpm:112,key:59,sc:"harm",prog:[0,5,3,4],inst:"harpsi",bass:"oct",comp:"arp",dr:"march",sw:0,
    A:"0/2 2/2 4/2 7/2 6/2 4/2 6/4 | 7/2 4/2 2/2 4/2 0/8",B:"9/2 7/2 6/2 7/2 4/4 2/4 | 3/2 4/2 6/2 4/2 7/8"},
};
// which theme each game uses
const MUS_OF={lobby:"lobby",soccer:"sports",hoops:"sports",race:"race",race2:"race",lava:"race",obby:"obby",kart:"kart",
  bomb:"chase",crown:"chase",catch:"chase",tail:"chase",trs:"heist",cops:"heist",props:"heist",
  hide:"spooky",zombie:"spooky",lms:"spooky",maze:"spooky",
  sumo:"battle",koth:"battle",bumper:"battle",tank:"battle",brt:"battle",bp:"battle",sqduel:"squid",
  west:"west",rlgl:"squid",sqtug:"squid",sqmingle:"squid",sqglass:"squid",glass:"squid",
  paint:"tropical",bomber:"tropical",bus:"bus",ox:"quiz",gems:"quiz",rope:"quiz",dodge:"arcade",meteor:"arcade",hex:"arcade"};
Object.assign(DRUMS,{
  euro:{k:[0,4,8,12],c:[4,12],o:[2,6,10,14],h:[1,3,5,7,9,11,13,15]},
  ska:{k:[0,8],s:[4,12],r:[2,6,10,14],h:[0,4,8,12]},
  break:{k:[0,7,10],s:[4,12,15],h:[0,2,4,6,8,10,12,14]},
  bossa:{k:[0,6,8,14],r:[0,3,6,10,12],h:[2,6,10,14]},
  war:{t:[0,2,3,8,10,11],k:[0,8],s:[12]},
  gallop:{k:[0,3,4,8,11,12],r:[6,14],s:[]},
  tick:{r:[0,4,8,12],k:[0,8]},
  bouncy:{k:[0,8],c:[4,12],r:[2,6,10,14,15]},
  heart:{k:[0,3],h:[]},
  chip:{k:[0,8],n:[4,12],h:[2,6,10,14]},
  brush:{k:[0,8],d:[0,4,6,8,12,14],s:[4,12]}});

const parseMel=s=>{const out=[];let st=0;for(const tok of s.split(/\s+/)){if(!tok||tok==="|")continue;const [d,l]=tok.split("/");const len=+l||2;if(d!=="r")out.push({s:st,d:+d,len});st+=len}return out};
for(const k in THEMES){const t=THEMES[k];t.seed=k.length*31;t.mA=parseMel(t.A);t.mB=parseMel(t.B);TRACKS[k]=t}
function addTheme(k,t){t.seed=k.length*31;t.mA=parseMel(t.A);t.mB=parseMel(t.B);THEMES[k]=TRACKS[k]=t;MUS_OF[k]=k}
const _wantTrack=wantTrack;
wantTrack=function(){if(!entered||G.ph==="free")return"lobby";const a=arena();if(MODES[G.m]&&MODES[G.m].maps&&a&&THEMES["map_"+a.id])return"map_"+a.id;
  const th=MUS_OF[G.m];return th&&THEMES[th]?th:_wantTrack()};

// ---- instruments ----
function env(e,t,a,peak,dec,sus,dur){e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(peak,t+a);e.gain.setTargetAtTime(peak*sus,t+a,dec);e.gain.setTargetAtTime(0,t+Math.max(a,dur),.05)}
function osc(type,f,t,end,out,det){const o=AC.createOscillator();if(type.length===1)o.setPeriodicWave(chipWave(type));else o.type=type;o.frequency.setValueAtTime(f,t);if(det)o.detune.value=det;o.connect(out);o.start(t);o.stop(end);return o}
function inst(name,f,t,dur,vol,out){const end=t+dur+.5,e=AC.createGain();e.connect(out);
  switch(name){
    case"epiano":{env(e,t,.005,vol,.25,.35,dur);osc("sine",f,t,end,e);const h=AC.createGain();h.gain.value=.35;h.connect(e);osc("sine",f*2,t,end,h);const tr=AC.createGain();tr.gain.value=.25;tr.connect(e);osc("sine",f*3.01,t,t+.12,tr);break}
    case"brass":case"synbrass":{const lp=AC.createBiquadFilter();lp.type="lowpass";lp.Q.value=2;lp.frequency.setValueAtTime(500,t);lp.frequency.linearRampToValueAtTime(name==="brass"?2200:3200,t+.06);lp.frequency.setTargetAtTime(1300,t+.08,.12);lp.connect(e);
      env(e,t,.03,vol*.55,.2,.75,dur);osc("sawtooth",f,t,end,lp,-6);osc(name==="brass"?"sawtooth":"square",f,t,end,lp,7);break}
    case"lead":{const lp=AC.createBiquadFilter();lp.type="lowpass";lp.frequency.value=3200;lp.connect(e);env(e,t,.01,vol*.45,.3,.7,dur);osc("sawtooth",f,t,end,lp,-9);osc("sawtooth",f,t,end,lp,9);osc("square",f/2,t,end,lp);break}
    case"pluck":{const lp=AC.createBiquadFilter();lp.type="lowpass";lp.Q.value=4;lp.frequency.setValueAtTime(3600,t);lp.frequency.exponentialRampToValueAtTime(420,t+.18);lp.connect(e);env(e,t,.003,vol*.7,.12,.15,Math.min(dur,.3));osc("sawtooth",f,t,end,lp);break}
    case"whistle":{env(e,t,.06,vol*1.1,.4,.85,dur);const o=osc("sine",f*.97,t,end,e);o.frequency.exponentialRampToValueAtTime(f,t+.07);const l=AC.createOscillator(),lg=AC.createGain();l.frequency.value=5.5;lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(f*.012,t+.25);l.connect(lg);lg.connect(o.frequency);l.start(t);l.stop(end);break}
    case"box":{env(e,t,.002,vol,.35,0,dur+.6);osc("sine",f*2,t,end+.5,e);const b=AC.createGain();b.gain.setValueAtTime(.4,t);b.gain.exponentialRampToValueAtTime(.001,t+.25);b.connect(e);osc("sine",f*5.4,t,t+.3,b);break}
    case"glass":{env(e,t,.01,vol*.8,.8,.2,dur+.8);osc("sine",f*2,t,end+.8,e);const b=AC.createGain();b.gain.value=.25;b.connect(e);osc("sine",f*3,t,end+.8,b,4);break}
    case"steel":{env(e,t,.003,vol,.22,.1,dur);const o=osc("sine",f,t,end,e);o.frequency.setValueAtTime(f*1.02,t);o.frequency.exponentialRampToValueAtTime(f,t+.03);const b=AC.createGain();b.gain.value=.45;b.connect(e);osc("sine",f*2.76,t,end,b);const c=AC.createGain();c.gain.value=.15;c.connect(e);osc("sine",f*5.4,t,t+.2,c);break}
    case"marimba":{env(e,t,.002,vol*1.5,.16,0,Math.min(dur,.4));osc("sine",f,t,end,e);const b=AC.createGain();b.gain.setValueAtTime(.35,t);b.gain.exponentialRampToValueAtTime(.001,t+.06);b.connect(e);osc("sine",f*4,t,t+.1,b);break}
    case"recorder":{env(e,t,.05,vol*1.1,.3,.85,dur);const o=osc("triangle",f,t,end,e);const l=AC.createOscillator(),lg=AC.createGain();l.frequency.value=4.8;lg.gain.value=f*.006;l.connect(lg);lg.connect(o.frequency);l.start(t);l.stop(end);break}
    case"chip":{env(e,t,.002,vol*.35,.15,.6,dur);osc("h",f,t,end,e);break}
    case"harpsi":{env(e,t,.002,vol*.45,.18,.1,dur);osc("q",f,t,end,e);const b=AC.createGain();b.gain.value=.5;b.connect(e);osc("sawtooth",f*2,t,end,b);break}
    default:{env(e,t,.01,vol,.2,.6,dur);osc("triangle",f,t,end,e)}}}
function bassNote(f,t,dur,out,style){const e=AC.createGain();e.connect(out);const end=t+dur+.3;
  if(style==="slap"){const lp=AC.createBiquadFilter();lp.type="lowpass";lp.Q.value=3;lp.frequency.setValueAtTime(1300,t);lp.frequency.exponentialRampToValueAtTime(260,t+.12);lp.connect(e);env(e,t,.003,.26,.1,.35,dur);osc("sawtooth",f,t,end,lp);return}
  if(style==="tuba"){env(e,t,.02,.3,.15,.5,dur);const lp=AC.createBiquadFilter();lp.type="lowpass";lp.frequency.value=700;lp.connect(e);osc("sawtooth",f,t,end,lp);return}
  env(e,t,.008,.26,.25,.6,dur);osc("triangle",f,t,end,e);const s=AC.createGain();s.gain.value=.6;s.connect(e);osc("sine",f/2,t,end,s)}
function drum2(kind,t,out){
  if(kind==="c"){for(const dt of [0,.012,.024]){const n=AC.createBufferSource(),f=AC.createBiquadFilter(),e=AC.createGain();n.buffer=drumBuf||(drum("h",t,AC.createGain()),drumBuf);f.type="bandpass";f.frequency.value=1500;f.Q.value=1.2;n.connect(f);f.connect(e);e.connect(out);e.gain.setValueAtTime(.16,t+dt);e.gain.exponentialRampToValueAtTime(.001,t+dt+.09);n.start(t+dt);n.stop(t+dt+.1)}return}
  if(kind==="r"){const o=AC.createOscillator(),e=AC.createGain();o.frequency.value=1700;o.connect(e);e.connect(out);e.gain.setValueAtTime(.12,t);e.gain.exponentialRampToValueAtTime(.001,t+.05);o.start(t);o.stop(t+.06);return}
  if(kind==="o"||kind==="d"){if(!drumBuf)drum("h",t,AC.createGain());const n=AC.createBufferSource(),f=AC.createBiquadFilter(),e=AC.createGain();n.buffer=drumBuf;f.type="highpass";f.frequency.value=kind==="o"?6500:5000;n.connect(f);f.connect(e);e.connect(out);
    const v=kind==="o"?.05:.035,d=kind==="o"?.16:.22;e.gain.setValueAtTime(v,t);e.gain.exponentialRampToValueAtTime(.001,t+d);n.start(t);n.stop(t+d+.02);return}
  if(kind==="n"){const n=AC.createBufferSource(),e=AC.createGain();n.buffer=chipNoise();n.playbackRate.value=.9;n.connect(e);e.connect(out);e.gain.setValueAtTime(.12,t);e.gain.exponentialRampToValueAtTime(.001,t+.1);n.start(t);n.stop(t+.12);return}
  drum(kind,t,out)}
const _playStep=playStep;
playStep=function(tr,st,t,out){if(!tr.mA)return _playStep(tr,st,t,out);
  const sd=60/tr.bpm/4,b=st%16,bar=Math.floor(st/16),deg=tr.prog[bar%tr.prog.length],nx=tr.prog[(bar+1)%tr.prog.length],dr=DRUMS[tr.dr]||DRUMS.none;
  if(b%2===1&&tr.sw)t+=sd*tr.sw; // swing the off-16ths
  for(const k of ["k","s","h","t","c","r","o","d","n"])if((dr[k]||[]).includes(b))drum2(k,t,out);
  // bass
  const bn=(d,o)=>mtof(degNote(tr,d,o==null?-2:o)),bs=tr.bass;
  if(bs==="root"){if(b%4===0)bassNote(bn(deg),t,sd*3,out)}
  else if(bs==="oct"){if(b%2===0)bassNote(bn(deg,b%4===2?-1:-2),t,sd*1.5,out)}
  else if(bs==="walk"){if(b%4===0)bassNote(bn(b===12?nx-1:deg+[0,2,4,5][b/4]),t,sd*3.4,out)}
  else if(bs==="bossa"){const m={0:0,6:4,8:4,14:0};if(b in m)bassNote(bn(deg+m[b]),t,sd*(b===0?5:2),out)}
  else if(bs==="slap"){const m={0:[0,-2],3:[0,-1],6:[0,-2],8:[0,-2],10:[4,-2],11:[0,-1],14:[2,-2]};if(b in m)bassNote(bn(deg+m[b][0],m[b][1]),t,sd*1.2,out,"slap")}
  else if(bs==="tuba"){if(b%8===0)bassNote(bn(deg+(b===8?4:0)),t,sd*2.5,out,"tuba")}
  else if(bs==="drone"){if(b===0){bassNote(bn(deg),t,sd*15,out);bassNote(bn(deg+4),t,sd*15,out)}}
  else if(bs==="gallop"){if([0,3,4,8,11,12].includes(b))bassNote(bn(b>=8?deg+4:deg),t,sd*.9,out)}
  // chords
  const chord=(dur,vol,ins)=>{for(const k of [0,2,4])inst(ins||"default",mtof(degNote(tr,deg+k,-1)),t,dur,vol,out)};
  const cs=tr.comp;
  if(cs==="pad"&&b===0)for(const k of [0,2,4])voice("sine",mtof(degNote(tr,deg+k,-1)),t,sd*15,.04,out);
  if(cs==="stab"&&b%4===2)chord(sd*.8,.05,tr.inst==="steel"?"marimba":"pluck");
  if(cs==="oompah"&&(b===4||b===12))chord(sd*1.2,.06,"marimba");
  if(cs==="trem"&&b%2===0)for(const k of [0,2,4])voice("triangle",mtof(degNote(tr,deg+k,-1)),t,sd*.9,.018,out);
  if(cs==="arp"&&b%2===0)inst(tr.inst==="chip"?"chip":"glass",mtof(degNote(tr,deg+[0,2,4,7,9,7,4,2][(b/2)%8],0)),t,sd*1.4,.035,out);
  // lead: A B A B, then 4 bars resting
  const cyc=bar%12;if(cyc<8){const ph=Math.floor(cyc/2)%2?tr.mB:tr.mA,ps=st%32;for(const n of ph)if(n.s===ps)inst(tr.inst,mtof(degNote(tr,n.d,0)),t,sd*n.len*.95,.13,out)}
  else if(cs!=="arp"&&b%4===0)inst("glass",mtof(degNote(tr,deg+[0,2,4,2][b/4],0)),t,sd*3,.04,out)};
// brighter mix so the instruments sound like themselves
const _musChain=musChain;musChain=function(){const m=_musChain();if(m.frequency)m.frequency.value=4200;return m};
