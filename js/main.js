"use strict";
// ---------- boot + frame loop ----------
let last=performance.now();
function frame(now){
  const dt=Math.min(.033,(now-last)/1000);last=now;const t=now/1000;
  update(dt,now);
  render(t,now);
  requestAnimationFrame(frame);
}
uiInit();
cv.tabIndex=0;
requestAnimationFrame(frame);
setInterval(()=>pushPresence(true),3000);
