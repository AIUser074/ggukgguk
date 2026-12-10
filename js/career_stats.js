// ===== match stats & player ratings (all 14 players), built from the match log =====
// rating: starts at 6.0 and every action moves it, weighted the way the rating sites do it —
// goals and assists most, then chance creation (key passes, xA), ball progression, duels won, defensive actions;
// errors that lead to shots/goals, cards and lost possession pull it down; keepers are judged on saves against xG.

const CST_GROUP=p=>p.gk?"GK":p.pos==="df"?"DF":p.pos==="fw"||p.pos==="wg"?"FW":"MF";

function cmMatchStats(M){
  const L=M.log||[],sg=t=>t===0?1:-1,S={},P={};
  for(const p of M.ps){P[p.id]=p;S[p.id]={min:Math.round(((p.redT??M.clock)/Math.max(1,M.clock))*100),
    touch:0,pass:0,passOk:0,prog:0,key:0,bcc:0,ast:0,xa:0,cross:0,crossOk:0,thru:0,thruOk:0,long:0,longOk:0,
    shot:0,onT:0,blkd:0,goal:0,xg:0,big:0,bigMiss:0,og:0,
    drb:0,drbOk:0,lost:0,past:0,gdW:0,gdL:0,tk:0,tkOk:0,int:0,blk:0,clr:0,aer:0,aerOk:0,fouls:0,fouled:0,off:0,yc:0,rc:0,
    errShot:0,errGoal:0,save:0,xgFaced:0,xgot:0,ga:0,claim:0,sweep:0,boxSave:0,punch:0,catch:0,pkSave:0,
    post:0,pkWon:0,pkTk:0,pkGoal:0,pkMiss:0,pkCon:0,boxT:0,ohPass:0,ftPass:0,recov:0,glc:0,lmt:0,disp:0,
    carry:Math.round((p.carD||0)/40),carryF:Math.round((p.carF||0)/40),
    dist:Math.round((p.dist||0)/40),sprint:Math.round((p.sdist||0)/40),top:+((p.vmax||0)/40*3.6).toFixed(1)}}
  const inPlay=(p,t)=>!p.redT||p.redT>t;
  const oppBox=(t,x,y)=>x!=null&&Math.abs(x-cGX(t))<CFD.BOXD&&Math.abs(y-CFD.GC)<CFD.BOXH,ft=(t,x)=>cU(t,x)>2/3;
  // xGOT: the same chance is worth more once it's struck toward the corner (from where it was aimed at the goal line)
  const xgot=(e,xg)=>{const gx=cGX(e.tm),a=e.ang??0,dx=gx-e.x;if(Math.abs(Math.cos(a))<.05)return xg;const yl=e.y+Math.tan(a)*dx,pl=clamp(Math.abs(yl-CFD.GC)/(CFD.GH/2),0,1);return clamp(xg*(.7+.9*pl*pl)+.04*pl,.02,.98)};
  const lastPass=[null,null],losses=[],won={};
  const loss=(id,e)=>{const s=S[id];if(!s)return;s.lost++;const p=P[id];losses.push({id,t:e.t,tm:p.t,own:((e.x??p.x)-(p.t===0?CFD.X0:CFD.X1))*sg(p.t)<(CFD.X1-CFD.X0)/2,used:0})};
  for(const e of L){const s=S[e.p];
    if(e.type==="kick"){
      if(e.k==="s"){if(!s)continue;s.shot++;s.touch++;if(oppBox(e.tm,e.x,e.y))s.boxT++;
        if(e.rs==="pk"){s.pkTk++;if(e.res==="goal")s.pkGoal++;else s.pkMiss++;if((e.res==="save"||e.res==="catch")&&S[e.rp])S[e.rp].pkSave++}const xg=e.xg||.05;s.xg+=xg;const bc=e.bc!=null?e.bc:xg>=.3;if(bc)s.big++;
        const on=e.res==="goal"||e.res==="save"||e.res==="catch";if(on)s.onT++;if(e.res==="block")s.blkd++;if(bc&&e.res!=="goal")s.bigMiss++;
        const xo=on?xgot(e,xg):0;if((e.res==="save"||e.res==="catch")&&S[e.rp]){const k=S[e.rp];k.save++;k.xgFaced+=xg;k.xgot+=xo;if(oppBox(e.tm,e.x,e.y))k.boxSave++;if(e.res==="catch")k.catch++;else k.punch++}
        if(e.res==="goal"){const K=M.teams[1-e.tm].gk;if(K&&S[K.id]){S[K.id].xgFaced+=xg;S[K.id].xgot+=xo}}
        const lp=lastPass[e.tm];if(lp&&lp.res==="ok"&&lp.rp===e.p&&e.t-lp.t<5&&S[lp.p]&&lp.p!==e.p){S[lp.p].key++;S[lp.p].xa+=xg;if(bc)S[lp.p].bcc++;if(e.res==="goal")S[lp.p].ast++}
        lastPass[e.tm]=null;
        // a shot the other side got from our mistake
        for(let i=losses.length-1;i>=0;i--){const l=losses[i];if(e.t-l.t>6)break;if(l.tm!==e.tm&&l.own&&!l.used){l.used=1;S[l.id].errShot++;if(e.res==="goal")S[l.id].errGoal++;break}}
        continue}
      if(e.k==="x"||!s)continue;
      if(e.rs==="ko")continue;
      s.pass++;s.touch++;if(oppBox(e.tm,e.x,e.y))s.boxT++;const len=e.tx!=null?Math.hypot(e.tx-e.x,e.ty-e.y):0;
      if(e.k==="c")s.cross++;if(e.k==="t")s.thru++;if(e.k==="l"||len>760)s.long++;
      if(e.res==="ok"){s.passOk++;if(e.k==="c")s.crossOk++;if(e.k==="t")s.thruOk++;if(e.k==="l"||len>760)s.longOk++;
        if(e.tx!=null&&(e.tx-e.x)*sg(e.tm)>400&&cU(e.tm,e.tx)>.5)s.prog++;if(cU(e.tm,e.x)>.5)s.ohPass++;if(e.tx!=null&&ft(e.tm,e.tx))s.ftPass++;
        if(S[e.rp]){S[e.rp].touch++;if(oppBox(e.tm,e.rx,e.ry))S[e.rp].boxT++}lastPass[e.tm]=e}
      else if(e.res==="int"||e.res==="blocked"||e.res==="out"){loss(e.p,e);
        if(e.res==="int"&&S[e.rp]){if(P[e.rp].gk)S[e.rp].claim++;else S[e.rp].int++}
        if(e.res==="blocked"&&S[e.rp])S[e.rp].blk++}
      continue}
    if(e.type==="goal"){const sc=P[e.p];if(sc&&sc.t===e.tm)S[e.p].goal++;else if(sc)S[e.p].og++;
      for(const p of M.ps)if(p.t!==e.tm&&inPlay(p,e.t))S[p.id].ga++;continue}
    if(!s)continue;
    switch(e.type){
      case"skill":s.drb++;s.touch++;if(oppBox(e.tm,e.x,e.y))s.boxT++;{const v=S[e.vs];if(e.ok){s.drbOk++;if(v&&e.kind!=="knock"){s.gdW++;v.past++;v.gdL++}}else{loss(e.p,e);s.gdL++;if(v)v.gdW++}}break;
      case"turn":s.drb++;s.touch++;if(e.ok){s.drbOk++;s.gdW++;for(const id of e.vs||[])if(S[id]){S[id].past++;S[id].gdL++}}else s.gdL++;break;
      case"tackle":case"slide":if(e.res==="whiff"||e.res==="miss"||e.res==="pending")break;s.tk++;{const v=S[e.vs];if(e.res==="won"||e.res==="ball"){won[e.p]=e.t;s.tkOk++;s.gdW++;if(e.lm)s.lmt++;if(v){loss(e.vs,e);v.gdL++;v.disp++}}else if(e.res!=="foul"){s.gdL++;if(v){v.gdW++}}}break;
      case"poke":s.tk++;if(e.ok){won[e.p]=e.t;s.tkOk++;s.gdW++;if(S[e.vs]){loss(e.vs,e);S[e.vs].gdL++;S[e.vs].disp++}}break;
      case"block":s.blk++;if(e.gl)s.glc++;break;
      case"post":s.post++;break;
      case"recov":if(e.t-(won[e.p]??-9)>.4){s.recov++;s.touch++}break;
      case"clear":s.clr++;s.touch++;if(e.how==="sweep")s.sweep++;break;
      case"aerial":s.aer++;s.aerOk++;for(const v of e.vs||[])if(S[v]){S[v].aer++}break;
      case"foul":s.fouls++;if(S[e.vs])S[e.vs].fouled++;if(e.pk){s.pkCon++;if(S[e.vs])S[e.vs].pkWon++}if(e.card==="y")s.yc++;if(e.card==="r"||e.card==="r2")s.rc++;break;
      case"offside":s.off++;break;
      case"miscontrol":loss(e.p,e);break}}
  // ratings
  const out=[];const avgD=[0,1].map(t=>{const a=M.ps.filter(p=>p.t===t&&!p.gk);return a.reduce((x,p)=>x+S[p.id].dist,0)/Math.max(1,a.length)});
  for(const p of M.ps){const s=S[p.id],g=CST_GROUP(p),gf=M.score[p.t],ga=M.score[1-p.t],res=gf>ga?1:gf<ga?-1:0;let r=5.75+(g==="FW"?-.45:g==="MF"?.1:0);
    for(let i=0;i<s.goal;i++)r+=1.0+(1-Math.min(.9,s.xg/Math.max(1,s.goal)))*.25;
    r+=s.ast*.7+(s.key-s.ast)*.12+s.xa*.4+s.bcc*.12;
    r+=s.onT*.06-(s.shot-s.onT-s.blkd)*.04-s.bigMiss*.22;
    const pf=s.pass-s.passOk;r+=s.passOk*.012-pf*.035+s.prog*.04+s.crossOk*.08+s.thruOk*.08+s.longOk*.02;
    r+=s.drbOk*.1-(s.drb-s.drbOk)*.05-Math.max(0,s.lost-pf-(s.drb-s.drbOk))*.05;
    r+=-s.past*(g==="DF"?.15:.1)+(s.gdW-s.gdL)*.03;
    r+=s.tkOk*.13-(s.tk-s.tkOk)*.04+s.int*.13+s.blk*.12+s.clr*(g==="DF"?.06:.04)+s.aerOk*.06-(s.aer-s.aerOk)*.03;
    r+=s.recov*.05+s.glc*.5+s.lmt*.3+s.post*.05+s.pkWon*.3-s.pkMiss*.45-s.pkCon*.5+s.ftPass*.008+s.boxT*.01+Math.min(s.carryF,60)/10*.02;
    r+=s.fouled*.03-s.fouls*.06-s.yc*.25-s.rc*1.4-s.off*.04-s.errShot*.35-s.errGoal*.85-s.og*.8;
    if(g==="GK"){r+=.25+s.save*.2+s.boxSave*.08+(s.xgot-s.ga)*.7+s.pkSave*.8+s.claim*.05+s.sweep*.06+(s.ga===0?.5:0)}
    else if(g==="DF"){r+=.25-s.ga*.12;if(s.ga===0)r+=.3}else if(g==="MF"&&p.ab==="DM"){r-=s.ga*.07;if(s.ga===0)r+=.15}
    r+=res*.2;if(!p.gk&&!p.red)r+=clamp((s.dist/Math.max(1,avgD[p.t])-1)*.6,-.15,.15);
    // like the rating sites, the scale gets harder to climb near the top and softer to fall near the bottom
    if(r>7)r=7+(r-7)*.62;else if(r<6)r=6-(6-r)*.85;
    s.xg=+s.xg.toFixed(2);s.xa=+s.xa.toFixed(2);s.xgFaced=+s.xgFaced.toFixed(2);s.xgot=+s.xgot.toFixed(2);
    out.push({id:p.id,t:p.t,name:p.name,pos:p.gk?"gk":p.pos,ab:p.gk?"GK":p.ab||CPOS[p.pos].ab,me:p===M.me,r:Math.round(clamp(r,3,10)*10)/10,s})}
  const best=out.slice().sort((a,b)=>b.r-a.r)[0];if(best)best.potm=1;
  return out}

// ---------- UI pieces (career result, career history, analysis page) ----------
const CST_COL=r=>r>=9?"#1f6feb":r>=8?"#0f8a3a":r>=7?"#5aa02c":r>=6.5?"#b5a000":r>=6?"#d98a00":"#d33";
const CST_ESC=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const CST_ORDER={GK:0,DF:1,DM:2,CM:3,WG:4,AM:5,FW:6};
function cstRows(list){return list.slice().sort((a,b)=>(CST_ORDER[a.ab]??3)-(CST_ORDER[b.ab]??3)||b.r-a.r).map(x=>`<button class="pr${x.me?" me":""}" data-pid="${x.id}"><span class="ab">${CST_ESC(x.ab)}</span><span class="nm">${CST_ESC(x.name)}${x.potm?' <i class="potm">MOTM</i>':""}</span><span class="ga">${x.s.goal?"⚽".repeat(Math.min(3,x.s.goal)):""}${x.s.ast?"👟".repeat(Math.min(3,x.s.ast)):""}${x.s.rc?"🟥":x.s.yc?"🟨":""}</span><b class="rt" style="background:${CST_COL(x.r)}">${x.r.toFixed(1)}</b></button>`).join("")}
function cstTable(list,teams){return`<div class="prt">${[0,1].map(t=>`<div class="prc"><div class="prh"><i style="background:${CST_ESC(teams[t].color)}"></i>${CST_ESC(teams[t].name)}</div>${cstRows(list.filter(x=>x.t===t))}</div>`).join("")}</div>`}
function cstDetail(x){const s=x.s,pc=(a,b)=>b?Math.round(a/b*100)+"%":"-",row=(k,v)=>`<div><span>${k}</span><b>${v}</b></div>`;
  const sec=(h,rows)=>`<div class="dsec"><h4>${h}</h4>${rows.join("")}</div>`;
  return`<div class="pdet"><div class="pdh"><b class="rt big" style="background:${CST_COL(x.r)}">${x.r.toFixed(1)}</b><div><div class="pdn">${CST_ESC(x.name)} <small>${CST_ESC(x.ab)}</small>${x.potm?' <i class="potm">MOTM</i>':""}</div><small>출전 ${s.min}% · 터치 ${s.touch}</small></div></div>
  <div class="dgrid">${sec("공격",[row("골",s.goal),row("도움",s.ast),row("슈팅 (유효 / 블록당함)",`${s.shot} (${s.onT} / ${s.blkd})`),row("기대 득점 xG",s.xg.toFixed(2)),row("빅찬스 / 놓침",`${s.big} / ${s.bigMiss}`),row("키패스",s.key),row("빅찬스 생성",s.bcc),row("박스 안 터치",s.boxT??0),row("골대 맞춤",s.post??0),row("PK 얻음 / 성공 / 실축",`${s.pkWon??0} / ${s.pkGoal??0} / ${s.pkMiss??0}`),row("기대 도움 xA",s.xa.toFixed(2)),row("오프사이드",s.off)])}
  ${sec("패스",[row("패스 성공",`${s.passOk}/${s.pass} (${pc(s.passOk,s.pass)})`),row("전진 패스",s.prog),row("상대 진영 패스 성공",s.ohPass??0),row("파이널 서드 패스",s.ftPass??0),row("스루 패스",`${s.thruOk}/${s.thru}`),row("롱패스",`${s.longOk}/${s.long}`),row("크로스",`${s.crossOk}/${s.cross}`)])}
  ${sec("볼 운반",[row("드리블 성공",`${s.drbOk}/${s.drb}`),row("볼 운반 거리 (전진)",`${s.carry??0}m (${s.carryF??0}m)`),row("소유권 잃음",s.lost),row("빼앗김",s.disp??0),row("파울 얻음",s.fouled)])}
  ${sec("수비",[row("태클 성공",`${s.tkOk}/${s.tk}`),row("최후방 태클",s.lmt??0),row("볼 리커버리",s.recov??0),row("골라인 클리어",s.glc??0),row("PK 내줌",s.pkCon??0),row("드리블 돌파 허용",s.past),row("지상 경합 승/패",`${s.gdW} / ${s.gdL}`),row("가로채기",s.int),row("블록",s.blk),row("걷어내기",s.clr),row("공중볼 승리",`${s.aerOk}/${s.aer}`),row("파울",s.fouls),row("실점으로 이어진 실수",s.errGoal),row("슈팅으로 이어진 실수",s.errShot)])}
  ${x.pos==="gk"?sec("골키퍼",[row("선방 (박스 안)",`${s.save} (${s.boxSave??0})`),row("캐칭 / 펀칭",`${s.catch??0} / ${s.punch??0}`),row("PK 선방",s.pkSave??0),row("실점",s.ga),row("상대 유효슛 xG",s.xgFaced.toFixed(2)),row("유효슛 기대실점 xGOT",(s.xgot??0).toFixed(2)),row("실점 방어 (xGOT−실점)",((s.xgot??s.xgFaced)-s.ga).toFixed(2)),row("공중볼 처리",s.claim),row("스위핑",s.sweep)]):""}
  ${sec("활동량",[row("뛴 거리",s.dist+"m"),row("전력질주 거리",s.sprint+"m"),row("최고 속도",s.top+"km/h")])}</div></div>`}
const CST_CSS=`.prt{display:grid;grid-template-columns:1fr 1fr;gap:10px;text-align:left}.prc{min-width:0}.prh{font-weight:700;margin:4px 0 6px;display:flex;align-items:center;gap:6px}.prh i{width:12px;height:12px;border-radius:50%;border:2px solid #000;display:inline-block}
.pr{display:grid;grid-template-columns:30px 1fr auto 40px;align-items:center;gap:6px;width:100%;padding:6px 8px;margin:0 0 4px;border:2px solid #2b1f4f22;border-radius:10px;background:#fff;font:inherit;cursor:pointer;text-align:left;color:#2b1f4f}
.pr:hover{border-color:#2b1f4f66}.pr.me{border-color:#ffb800;background:#fff8e1}.pr.sel{outline:3px solid #6c4bd8}.pr .ab{font-size:11px;font-weight:800;opacity:.7}.pr .nm{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:600}.pr .ga{font-size:12px;white-space:nowrap}
.rt{display:inline-block;min-width:36px;text-align:center;color:#fff;border-radius:7px;padding:2px 0;font-weight:800;font-size:14px}.rt.big{font-size:26px;min-width:64px;padding:6px 0;border-radius:12px}
.potm{font-style:normal;font-size:10px;font-weight:800;background:#2b1f4f;color:#ffd23f;border-radius:5px;padding:1px 4px;vertical-align:1px}
.pdet{text-align:left;margin-top:12px;border:2px solid #2b1f4f22;border-radius:14px;padding:12px;background:#fff}.pdh{display:flex;gap:12px;align-items:center;margin-bottom:8px}.pdn{font-weight:800;font-size:18px}
.dgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px}.dsec h4{margin:4px 0 4px;font-size:13px;opacity:.7}.dsec>div{display:flex;justify-content:space-between;gap:8px;padding:3px 0;border-bottom:1px dashed #2b1f4f22;font-size:14px}.dsec b{white-space:nowrap}
@media(max-width:560px){.prt{grid-template-columns:1fr}}`;
function cstEnsureCSS(){if(document.getElementById("cst-css"))return;const st=document.createElement("style");st.id="cst-css";st.textContent=CST_CSS;document.head.appendChild(st)}
// wires a container: clicking a player row shows his detail below the table
function cstWire(root,list){root.addEventListener("click",e=>{const b=e.target.closest("[data-pid]");if(!b||!root.contains(b))return;const x=list.find(y=>String(y.id)===b.dataset.pid);if(!x)return;
  for(const q of root.querySelectorAll(".pr.sel"))q.classList.remove("sel");b.classList.add("sel");const box=root.querySelector("[data-pdet]");if(box)box.innerHTML=cstDetail(x)})}
// compact form kept in the career save for every match
const cstPack=list=>list.map(x=>({i:x.id,t:x.t,n:x.name,ab:x.ab,p:x.pos,me:x.me?1:0,r:x.r,m:x.potm?1:0,s:x.s}));
const cstUnpack=a=>(a||[]).map(x=>({id:x.i,t:x.t,name:x.n,ab:x.ab,pos:x.p,me:!!x.me,r:x.r,potm:x.m,s:x.s}));
