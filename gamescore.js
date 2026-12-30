// 게임 성적표 계산 — 대시보드(logdash.js)와 명령줄(tools/review/score.js)이 같이 씀. 기준 설명은 docs/game-review.md
// games: logdash prep()의 G, ids: 메뉴에 있는 모드 목록. 화면·파일에 아이 이름은 안 나감.
(function(root){
const RULE={minPlays:10,minKids:5,finish:60,keep:55,drop:40};
const GAP=30*60e3; // 30분 넘게 떨어져 다시 한 판 = 다시 찾아온 것
function gameScore(games,ids,rule){const R=Object.assign({},RULE,rule||{}),by={},last={};
  for(const g of games)for(const k of g.kids)last[k]=Math.max(last[k]||0,g.t0);
  for(const g of games)if(g.kids.length)(by[g.m]||(by[g.m]=[])).push(g);
  const out=[...new Set([...(ids||[]),...Object.keys(by)])].map(m=>{const L=(by[m]||[]).sort((a,b)=>a.t0-b.t0),per={};
    for(const g of L)for(const k of g.kids)(per[k]||(per[k]=[])).push(g.t0);
    const ks=Object.keys(per),D=L.filter(g=>!g.pt),pc={};for(const g of D)for(const k of g.kids)pc[k]=(pc[k]||0)+1;
    const pop=Object.values(pc).reduce((a,n)=>a+Math.sqrt(n),0);
    // of the kids who came back to the site 30+ min after first trying it, how many picked this game again
    const could=ks.filter(k=>last[k]-per[k][0]>GAP),ret=could.filter(k=>per[k].some(t=>t-per[k][0]>GAP));
    const rp=L.filter(g=>g.replay!=null),rk={};for(const g of rp)for(const k of g.kids){const q=rk[k]||(rk[k]=[0,0]);q[1]++;if(g.replay)q[0]++}const rr=Object.values(rk);
    const fin=L.filter(g=>g.ended).length;
    return{m,n:L.length,party:L.length-D.length,kids:ks.length,pop,could:could.length,ret:could.length?ret.length/could.length*100:null,again:rr.length?rr.reduce((a,q)=>a+q[0]/q[1],0)/rr.length*100:null,
      fin:L.length?fin/L.length*100:null,sw:L.filter(g=>!g.ended&&g.next).length,quit:L.filter(g=>!g.ended&&!g.next).length,sec:fin?L.reduce((a,g)=>a+(g.ended&&g.sec||0),0)/fin:null,first:L.length?L[0].t0:null}});
  const pops=out.map(x=>x.pop).sort((a,b)=>a-b),pct=v=>pops.length>1?pops.filter(p=>p<v).length/(pops.length-1):0;
  for(const x of out){x.score=x.n?Math.round(40*pct(x.pop)+30*Math.min(1,(x.ret||0)/50)+15*Math.min(1,(x.again||0)/30)+15*(x.fin||0)/100):0;
    x.verdict=x.n<R.minPlays||x.kids<R.minKids?"hold":x.fin<R.finish?"fix":x.score>=R.keep?"keep":x.score<R.drop?"drop":"fix"}
  const ord={drop:0,fix:1,hold:2,keep:3};return out.sort((a,b)=>ord[a.verdict]-ord[b.verdict]||a.score-b.score)}
root.gameScore=gameScore;root.GS_RULE=RULE;if(typeof module!=="undefined")module.exports={gameScore,RULE};
})(typeof window!=="undefined"?window:globalThis);
