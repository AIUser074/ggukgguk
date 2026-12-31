// "first-timer" bots for 왕문어, for measuring only (never loaded by the game). Usage: M=octo NS="3" PRE="$(cat tools/review/kidbot.js)" node tools/review/play_log.js
// They miss most warnings, rarely patch holes and wander about half the time. Set to match real rounds of 2026-12-31 (3 children: sunk after 75 s with 84-96% health left).
(()=>{const P=Object.assign({dodge:.3,patch:.12,busy:.45,sos:.4,punch:.35},window.KID),o=TB.octo,mem={};if(window.__kid)return;window.__kid=1;
TB.octo=function(b,dt,t){const s=G.oc;if(!s||s.ph===4)return o(b,dt,t);const now=Date.now(),m=mem[b.id]||(mem[b.id]={r:G.r,d:{},t:0});if(m.r!==G.r){m.r=G.r;m.d={}}
 const pick=(k,p)=>m.d[k]===undefined?(m.d[k]=Math.random()<p):m.d[k];
 if(now>m.t){m.on=Math.random()<P.busy;m.t=now+900+Math.random()*1600;m.a=Math.random()*6.28}
 const keep={},see={T:q=>now<q.a?pick(q.i,P.dodge):q.p?pick("p"+q.i,P.sos):pick("h"+q.i,P.punch),W:q=>pick(q.i,P.dodge),K:q=>pick(q.i,P.dodge),ho:q=>pick(q.i,P.patch)},sub={};
 for(const k in see){keep[k]=s[k];sub[k]=s[k]=s[k].filter(see[k])}const was={};for(const k in sub)was[k]=sub[k].slice();
 try{if(!m.on&&!s.T.some(q=>now<q.a)&&!s.W.length&&!s.K.some(q=>now<q.a)){tdJoy={x:Math.cos(m.a)*.7,y:Math.sin(m.a)*.7};xtL.fx=false}else o(b,dt,t)}
 finally{for(const k in see){if(s[k]!==sub[k])continue;const gone=was[k].filter(q=>!s[k].includes(q));s[k]=gone.length?keep[k].filter(q=>!gone.includes(q)):keep[k]}}}})()
