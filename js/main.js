"use strict";
// ---------- boot + frame loop ----------
let last=performance.now();
function frame(now){
  requestAnimationFrame(frame); // first, so one bad frame can't freeze the whole game
  let dt=Math.min(.033,(now-last)/1000);last=now;const t=now/1000;
  if(now<hitStopUntil)dt*=.12; // hit-stop: the world freezes for a beat when I hit or get hit
  update(dt,now);
  render(t,now);
}
uiInit();
cv.tabIndex=0;
requestAnimationFrame(frame);
setInterval(()=>pushPresence(true),3000);
