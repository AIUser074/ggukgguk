"use strict";
// ---------- one emoji look on every device: our own drawings (tools/art/icons, baked by tools/art/build.js) ----------
// Every emoji the game uses (plus common chat faces) ships as a small webp in img/e/<codepoints>.webp.
// DOM: emoji in text become <span class="em"> with the picture as background; the character stays inside
//      (transparent), so textContent, copy/paste and screen readers are unchanged.
// Canvas: fillText is wrapped; emoji segments are drawn as images at the glyph's own measured width, so
//      anything laid out with measureText still lines up. Until a picture loads, the system glyph is used.
const EM_V="d2"; // bump when the pictures change (the service worker keeps img/ forever)
const EM_KEYS=new Set("1f419 1f3da-fe0f 1f4ba 1f4fa 1f532 1f300 1f303 1f308 1f309 1f30a 1f30b 1f319 1f31f 1f327-fe0f 1f329-fe0f 1f32a 1f32c-fe0f 1f333 1f334 1f338 1f344 1f34c 1f36a 1f36d 1f381 1f388 1f389 1f38a 1f392 1f393 1f3a8 1f3a9 1f3ab 1f3ae 1f3af 1f3b0 1f3b1 1f3b2 1f3b3 1f3b5 1f3c0 1f3c1 1f3c3 1f3c6 1f3ce-fe0f 1f3d0 1f3d6-fe0f 1f3d9-fe0f 1f3dc-fe0f 1f3e0 1f3e5 1f3eb 1f3ed 1f3f0 1f3f9 1f402 1f414 1f41e 1f422 1f425 1f43e 1f440 1f441 1f442 1f44a 1f44b 1f44c 1f44d 1f44e 1f44f 1f450 1f451 1f454 1f45f 1f464 1f465 1f46e 1f479 1f47b 1f480 1f483 1f48e 1f493 1f494 1f495 1f496 1f497 1f498 1f499 1f49a 1f49b 1f49c 1f49d 1f49e 1f49f 1f4a1 1f4a2 1f4a3 1f4a4 1f4a5 1f4a6 1f4a7 1f4a8 1f4a9 1f4ab 1f4ac 1f4af 1f4b0 1f4b5 1f4b8 1f4bf 1f4c5 1f4ca 1f4cb 1f4cc 1f4cd 1f4e1 1f4e2 1f4e6 1f4f1 1f4f2 1f4f7 1f4f8 1f500 1f504 1f507 1f50a 1f50d 1f512 1f513 1f514 1f517 1f525 1f526 1f527 1f528 1f52a 1f52b 1f534 1f535 1f573-fe0f 1f575-fe0f 1f578-fe0f 1f579-fe0f 1f58b-fe0f 1f58c-fe0f 1f5b1-fe0f 1f5d1-fe0f 1f5e1-fe0f 1f5e3-fe0f 1f5f3-fe0f 1f5fa-fe0f 1f600 1f601 1f602 1f603 1f604 1f605 1f606 1f607 1f608 1f609 1f60a 1f60b 1f60c 1f60d 1f60e 1f60f 1f610 1f611 1f612 1f613 1f614 1f615 1f616 1f617 1f618 1f619 1f61a 1f61b 1f61c 1f61d 1f61e 1f61f 1f620 1f621 1f622 1f623 1f624 1f625 1f626 1f627 1f628 1f629 1f62a 1f62b 1f62c 1f62d 1f62e 1f62f 1f630 1f631 1f632 1f633 1f634 1f635 1f636 1f637 1f638 1f639 1f63a 1f63b 1f63c 1f63d 1f63e 1f63f 1f640 1f641 1f642 1f643 1f644 1f645 1f646 1f647 1f648 1f649 1f64a 1f64b 1f64c 1f64d 1f64e 1f64f 1f680 1f68c 1f697 1f6a8 1f6aa 1f6ab 1f6d1 1f6d2 1f6dd 1f6e0 1f6e1-fe0f 1f6f8 1f7e2 1f7e8 1f90d 1f90e 1f910 1f911 1f912 1f913 1f914 1f915 1f916 1f917 1f918 1f919 1f91a 1f91b 1f91c 1f91d 1f91e 1f91f 1f920 1f921 1f922 1f923 1f924 1f925 1f926 1f927 1f928 1f929 1f92a 1f92b 1f92c 1f92d 1f92e 1f92f 1f938 1f93c 1f945 1f947 1f948 1f949 1f94a 1f94c 1f95b 1f970 1f971 1f972 1f973 1f974 1f975 1f976 1f977 1f978 1f979 1f97a 1f98a 1f991 1f998 1f9b6 1f9b8 1f9ca 1f9df 1f9e0 1f9e1 1f9ed 1f9f1 1f9f8 1fa78 1fa79 1fa82 1fa83 1fa91 1fa93 1fa99 1fa9a 1fa9d 1fa9f 1faa2 1faa6 1fab5 1fabd 1fae3 2194-fe0f 231b 2328-fe0f 23ed-fe0f 23f0 23f1-fe0f 23f3 23f8 23f9-fe0f 2601-fe0f 2604-fe0f 2694-fe0f 2696 2699-fe0f 26a0-fe0f 26a1 26bd 26cf 26d3-fe0f 26d4 26f0-fe0f 2705 270a 270f 2728 2744-fe0f 274c 2753 2757 2764-fe0f 27a1-fe0f 2b06 2b1c 2b50 2b55".split(" "));
const EM_PICT=/[⚙⏭⌨⛰⚔⚠⏱⛓⏹⏸⛏✏⬆⚖]|\u{1f6e0}|\u{1f441}|\u{1f327}|\u{1f32a}|\u{1f329}|\u{1f579}|\u{1f5b1}|\u{1f6e1}|\u{1f575}|\u{1f5fa}|\u{1f5d1}|\u{1f5f3}|\u{1f5e3}|\u{1f58b}|\u{1f58c}/u;
const EM_ANY=/\p{Extended_Pictographic}|\p{Regional_Indicator}/u;
const emSeg=typeof Intl!=="undefined"&&Intl.Segmenter?new Intl.Segmenter("ko",{granularity:"grapheme"}):null;
function emKey(g){if(!(/\p{Emoji_Presentation}|️/u.test(g)||EM_PICT.test(g)))return null;
  const k=[...g].map(c=>c.codePointAt(0).toString(16)).join("-");if(EM_KEYS.has(k))return k;
  const k2=k.split("-").filter(x=>x!=="fe0f").join("-");if(EM_KEYS.has(k2))return k2;if(EM_KEYS.has(k2+"-fe0f"))return k2+"-fe0f";return null}
const emSplitCache=new Map();
function emSplit(s){let r=emSplitCache.get(s);if(r!==undefined)return r;r=null;
  if(EM_ANY.test(s)&&emSeg){const out=[];let buf="",hit=false;
    for(const {segment:g} of emSeg.segment(s)){const k=emKey(g);if(k){if(buf)out.push(buf);buf="";out.push({k,g});hit=true}else buf+=g}
    if(buf)out.push(buf);if(hit)r=out}
  if(emSplitCache.size>4000)emSplitCache.clear();emSplitCache.set(s,r);return r}
const emImgs=new Map();
function emImg(k){let im=emImgs.get(k);if(!im){im=new Image();im.decoding="async";im.src="img/e/"+k+".webp?v="+EM_V;emImgs.set(k,im)}return im.complete&&im.naturalWidth?im:null}

// ---- canvas ----
(function(){const P=CanvasRenderingContext2D.prototype,fill=P.fillText,stroke=P.strokeText,meas=P.measureText;
  const pxOf=f=>{const m=/(\d+(?:\.\d+)?)px/.exec(f);return m?+m[1]:10};
  function draw(ctx,txt,x,y,mw,isFill){
    const parts=emSplit(String(txt));if(!parts)return false;
    const px=pxOf(ctx.font),ws=parts.map(p=>meas.call(ctx,typeof p==="string"?p:p.g).width),tot=ws.reduce((a,b)=>a+b,0);
    const sc=mw!==undefined&&mw<tot?mw/tot:1;
    const al=ctx.textAlign,dir=ctx.direction==="rtl";let x0=x;
    if(al==="center")x0=x-tot*sc/2;else if(al==="right"||(al==="end"&&!dir)||(al==="start"&&dir))x0=x-tot*sc;
    const bl=ctx.textBaseline,s=px*1.12;let top;
    if(bl==="middle")top=y-s/2;else if(bl==="top"||bl==="hanging")top=y-px*.04;else if(bl==="bottom"||bl==="ideographic")top=y-s;else top=y-px*.9;
    ctx.save();ctx.textAlign="left";
    if(sc!==1){ctx.translate(x0,0);ctx.scale(sc,1);ctx.translate(-x0,0)}
    let cx=x0;parts.forEach((p,i)=>{const w=ws[i];
      if(typeof p==="string"){(isFill?fill:stroke).call(ctx,p,cx,y)}
      else if(isFill){const im=emImg(p.k);if(im){const c=Math.max(w,s*.98),d=c*1.164;ctx.drawImage(im,cx+(w-d)/2,top+(c-d)/2,d,d)}else fill.call(ctx,p.g,cx,y)}
      cx+=w});
    ctx.restore();return true}
  P.fillText=function(t,x,y,mw){if(!draw(this,t,x,y,mw,true))mw===undefined?fill.call(this,t,x,y):fill.call(this,t,x,y,mw)};
  P.strokeText=function(t,x,y,mw){if(!draw(this,t,x,y,mw,false))mw===undefined?stroke.call(this,t,x,y):stroke.call(this,t,x,y,mw)};
})();

// ---- DOM ----
document.head.append(Object.assign(document.createElement("style"),{textContent:
  ".em{display:inline-block;width:1.4em;height:1.4em;margin:0 -.1em;vertical-align:-.34em;background:center/contain no-repeat;color:transparent;overflow:hidden;line-height:1.4em;text-align:center;white-space:nowrap;text-shadow:none;-webkit-text-stroke:0}"+
  ".em::selection{color:transparent}"}));
const EM_SKIP=new Set(["SCRIPT","STYLE","TEXTAREA","INPUT","OPTION","TITLE","NOSCRIPT","CANVAS","SVG"]);
function emText(n){const s=n.nodeValue;if(!s||!EM_ANY.test(s))return;const p=n.parentNode;if(!p||EM_SKIP.has(p.nodeName)||(p.classList&&p.classList.contains("em"))||p.isContentEditable)return;
  const parts=emSplit(s);if(!parts)return;const f=document.createDocumentFragment();
  for(const q of parts){if(typeof q==="string")f.append(q);else{const sp=document.createElement("span");sp.className="em";sp.textContent=q.g;sp.style.backgroundImage="url(img/e/"+q.k+".webp?v="+EM_V+")";f.append(sp)}}
  p.replaceChild(f,n)}
function emWalk(root){if(root.nodeType===3){emText(root);return}if(root.nodeType!==1||EM_SKIP.has(root.nodeName)||(root.classList&&root.classList.contains("em")))return;
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),list=[];let n;while((n=w.nextNode()))if(EM_ANY.test(n.nodeValue))list.push(n);for(const t of list)emText(t)}
let emQ=new Set(),emT=0;
const emFlush=()=>{emT=0;const q=[...emQ];emQ.clear();for(const n of q)if(n.isConnected)emWalk(n)};
new MutationObserver(ms=>{for(const m of ms){if(m.type==="characterData")emQ.add(m.target);else for(const a of m.addedNodes)emQ.add(a)}emFlush()})
  .observe(document.documentElement,{childList:true,subtree:true,characterData:true});
emWalk(document.body||document.documentElement);
