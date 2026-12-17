"use strict";
// ---------- chat profanity filter ----------
// Applied when text is SHOWN (clean() runs it), so a modified client can't get around it either.
// Before matching, every trick gets undone: spaces/symbols between letters, look-alike digits (시1발, c8),
// typing with the keyboard in English mode (tlqkf), spelling with loose jamo (ㅅㅣㅂㅏㄹ, ㅅ발, 시ㅂ),
// stretched syllables (시이이발), tense/aspirated swaps (씨빨, 븅신), full-width and zero-width characters,
// and English leetspeak (f*ck, sh1t, fuuuck). Hits are masked token by token, so one word split over several
// spaces gets masked as a whole and the rest of the message survives.
const CZ=(()=>{
  const CHO="ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ",JUNG="ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ",JONG=["","ㄱ","ㄲ","ㄳ","ㄴ","ㄵ","ㄶ","ㄷ","ㄹ","ㄺ","ㄻ","ㄼ","ㄽ","ㄾ","ㄿ","ㅀ","ㅁ","ㅂ","ㅄ","ㅅ","ㅆ","ㅇ","ㅈ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];
  const VC={"ㅗㅏ":"ㅘ","ㅗㅐ":"ㅙ","ㅗㅣ":"ㅚ","ㅜㅓ":"ㅝ","ㅜㅔ":"ㅞ","ㅜㅣ":"ㅟ","ㅡㅣ":"ㅢ"},CC={"ㄱㅅ":"ㄳ","ㄴㅈ":"ㄵ","ㄴㅎ":"ㄶ","ㄹㄱ":"ㄺ","ㄹㅁ":"ㄻ","ㄹㅂ":"ㄼ","ㄹㅅ":"ㄽ","ㄹㅌ":"ㄾ","ㄹㅍ":"ㄿ","ㄹㅎ":"ㅀ","ㅂㅅ":"ㅄ"};
  const isV=c=>JUNG.includes(c),isC=c=>c>="ㄱ"&&c<="ㅎ",isS=c=>c>="가"&&c<="힣",isJ=c=>c>="ㄱ"&&c<="ㅣ";
  const mk=(c,v,j)=>String.fromCharCode(0xAC00+(CHO.indexOf(c)*21+JUNG.indexOf(v))*28+Math.max(0,JONG.indexOf(j)));
  const split=s=>{const n=s.charCodeAt(0)-0xAC00;return[CHO[Math.floor(n/588)],JUNG[Math.floor(n%588/28)],JONG[n%28]]};
  // loose jamo → syllables (ㅅㅣㅂㅏㄹ → 시발); syllables and everything else pass through
  function compose(a){let o="",i=0;const n=a.length;
    while(i<n){const c=a[i];
      if(isC(c)&&CHO.includes(c)&&i+1<n&&isV(a[i+1])){let v=a[i+1],j=i+2;if(j<n&&VC[v+a[j]]){v=VC[v+a[j]];j++}
        let jo="";if(j<n&&isC(a[j])&&JONG.includes(a[j])&&!(j+1<n&&isV(a[j+1]))){jo=a[j];j++;if(j<n&&CC[jo+a[j]]&&!(j+1<n&&isV(a[j+1]))){jo=CC[jo+a[j]];j++}}
        o+=mk(c,v,jo);i=j}
      else{o+=c;i++}}
    return o}
  // QWERTY typed while the IME was off → jamo
  const KB={q:"ㅂ",w:"ㅈ",e:"ㄷ",r:"ㄱ",t:"ㅅ",y:"ㅛ",u:"ㅕ",i:"ㅑ",o:"ㅐ",p:"ㅔ",a:"ㅁ",s:"ㄴ",d:"ㅇ",f:"ㄹ",g:"ㅎ",h:"ㅗ",j:"ㅓ",k:"ㅏ",l:"ㅣ",z:"ㅋ",x:"ㅌ",c:"ㅊ",v:"ㅍ",b:"ㅠ",n:"ㅜ",m:"ㅡ",Q:"ㅃ",W:"ㅉ",E:"ㄸ",R:"ㄲ",T:"ㅆ",O:"ㅒ",P:"ㅖ"};
  const kb=s=>{const m=s.match(/[a-zA-Z]{2,}/g);if(!m)return"";return m.map(w=>compose([...w].map(c=>KB[c]||KB[c.toLowerCase()]||"")))
    .join(" ")};
  // fuzzy form: tense → plain, vowels folded into families, so 씨빨/시발/싀발 all read the same
  const FC={"ㄲ":"ㄱ","ㄸ":"ㄷ","ㅃ":"ㅂ","ㅆ":"ㅅ","ㅉ":"ㅈ"},FV={"ㅑ":"ㅏ","ㅐ":"ㅔ","ㅒ":"ㅔ","ㅖ":"ㅔ","ㅕ":"ㅓ","ㅛ":"ㅗ","ㅠ":"ㅜ","ㅢ":"ㅣ","ㅟ":"ㅣ","ㅙ":"ㅚ","ㅞ":"ㅚ"},FJ={"ㄲ":"ㄱ","ㅆ":"ㅅ"};
  const fz=s=>{let o="";for(const ch of s){if(isS(ch)){const [c,v,j]=split(ch);o+=mk(FC[c]||c,FV[v]||v,FJ[j]||j)}else o+=FC[ch]||FV[ch]||ch}return o};
  // the words. Two-syllable ones also get their half-jamo spellings (ㅅ발, 시ㅂ) automatically.
  const WORDS=["시발","씨발","시바","씨바","십알","십할","시팔","씨팔","병신","븅신","빙신","병싄","지랄","존나","존내","존니","졸라","좆","좃","개새","개색","개섹","개년","개같","개좆","니애미","니앰","느금","니미럴","니기미","엠창","좆밥","개좆","개씹","느개비","니애비","애미뒤진","뒈져","디져라","뒤져라","엿먹어","앰창","염병","닥쳐","미친놈","미친년","쌍년","쌍놈","썅년","썅놈","섹스","시방새","등신"];
  // shape rules on raw jamo: catch whole families of respellings at once (시벌 시볼 씨봘 슈발 쓰벌, 븅신 빙신, 쉐끼 쌔끼 새꺄 …)
  const JRE=[/[ㅅㅆ][ㅣㅢㅟㅡㅠ][ㅂㅃ][ㅏㅑㅓㅕㅗㅛㅘㅝ]ㄹ(?![ㅏ-ㅣ])/,/[ㅅㅆ][ㅣㅟ][ㅂㅃ][ㅜㅡ]ㄹ[ㅏㅓ]ㄹ(?![ㅏ-ㅣ])/,/[ㅂㅃ][ㅕㅓㅣㅠㅡ]ㅇ?[ㅅㅆ][ㅣㅟㅢ]ㄴ(?![ㅏ-ㅣ])/,/[ㅅㅆ][ㅐㅔㅒㅖㅞㅙㅑ]ㄱ?[ㄲ][ㅣㅑ]/,
    /[ㅈㅉ]ㅣㄹ?ㄹ[ㅏㅑ]ㄹ(?![ㅏ-ㅣ])/,/[ㅈㅉ]ㅗㄴㄴ[ㅏㅑㅐㅔㅣ]/,/[ㄷㄸ]ㅏ[ㄱㄺ][ㅊㅉ][ㅕㅓ]/,/[ㅈㅉ]ㅗ[ㅈㅅㄷㅊ]?ㄲㅏ(?!ㅈㅣ)/,/[ㄴ][ㅣㅡ][ㄱ]?[ㅇ]?[ㅐㅔ]ㅁ[ㅣ]/,/ㄴ[ㅡ]ㄱ[ㅡㅏ]ㅁ/,/[ㅅㅆ][ㅑㅏ]ㅇ[ㄴ][ㅕㅓ]ㄴ/,/ㅇ[ㅕ]ㅅ[ㅁ][ㅓ][ㄱ]/,/[ㅁ][ㅣ][ㅊ][ㅣ]ㄴ[ㄴ][ㅗㅕ][ㅁㄴ]/,/ㄴ[ㅡㅓㅗㅜ]ㄱ?[ㄱㅇ][ㅡㅓㅜㅐ]ㅁ(?!ㅅㅐㄱ|ㅅㅏ)/,/ㄴ[ㅣㅢ]ㅇ[ㅓㅐㅔ]ㅁ(?!ㅊㅓㅇ|ㅈㅣ|ㅂㅡㄹ)/,/[ㅅㅆ][ㅣㅟ]ㅍ[ㅓㅏ]ㄹ(?![ㅏ-ㅣ])/,/ㄸㅣ[ㅂㅃ]ㅏ/,/[ㅈㅉ][ㅣㅢ]ㄹ?ㄹㅓㄹ(?![ㅏ-ㅣ])/,/[ㅅㅆ][ㅔㅐ][ㄱㄳ]ㅅ?[ㅅㅆ]ㅡ/];
  const dec=s=>{let o="";for(const ch of s){if(isS(ch)){const [c,v,j]=split(ch);o+=c+v+j}else o+=ch}return o};
  const OK=["새끼고양이","새끼강아지","강아지새끼","고양이새끼","오리새끼","시발점","시보리","시발역","시발택시","시바견","시바이누","지랄견","등신대","졸라서","졸라맨","졸랐"];
  const EXACT=/씹[새세섀쌔년놈창할질알치덕련럴]|조까(?!지)|틀딱|한남충|김치녀|맘충|급식충|짱깨|쪽바리|찐따|(?<!언)니미(?![션워안니])|좆까|좃까|쓔발|슈발|슈바|쓔바|씹[ㄱ-ㅣ]?[새년놈]|새퀴|섀키|쌔끼|쌔키|(?<!강아지|고양이|오리|곰)새끼(?!고양|강아|오리|곰)|색기|색히|새기야/; // 씹- words: folding ㅆ→ㅅ would turn 씹새 into 십세 (ten years old) // real words that contain a match
  // sexual words, "go die", family insults, 시발 euphemisms — each with the everyday words it would collide with let through
  // (보지 마 / 자지 마 = don't look / don't sleep, 게이지 = gauge, 디지털, 사발면, 야스오)
  const X2=/보지(?![마말않못도는요])|자지(?![마말않못도는요러])|잠지|딸딸이|자위(?!대)|떡치|섹(?![시션터])|^야스$|야스(?=[해하])|창녀|걸레|엄마없|부모없|애미없|애비없|엄마뒤|엄마죽|애미뒤|ㄴㄱ엄|시부[레랄럴]|씹(?![어었는고])|쓉|십[새쌔섀]|[빙병븅]딱|[병븅]쉬|새[기키](?![다고는던])|쉑|조낸|좇|젓같|줫|존맛|미[틴칀][놈년]|봊|잦이|야동|젖꼭|젖탱|꼬[추츄]|[ㅈㅂ]?ㅈ털|꺼[져지](?![다는고])|뒈[지져졌질]|죽었으면|죽으면좋|자살(?!골)|썅|쌍[년놈]|호모(?!사피)|한남(?![동대])|[엠앰]생|똥이나먹|똥먹어|개돼지|니엄(?![청지])|니에미|니어미|니애비|니아비|니부모|니미(?![션워안니])|느그(?=[엄애아어부모])|느금|애미|애비|에미(?![넴레])|엠창|앰창|엄창|뒤[져질]|디[져질]|죽어라|죽어버려|뒤져버려|자살해|빨리죽어|꺼져|애자(?!일)|야발|사발(?!면)|ㅈ까|ㅈ가|ㅈ같|좆|씨부|시부랄|ㅅㅂㄹ/;
  // 게이 as an insult, but not the 할게/돌릴게 ending followed by 이 (prev syllable ends in ㄹ), 게이지 or 게이머
  const gay=o=>{const re=/게이(?![머트지밍])/g;let m;while((m=re.exec(o))){const p=o[m.index-1];if(!(p&&isS(p)&&split(p)[2]==="ㄹ"))return true}return false};
  const pats=new Set();for(const w of WORDS){const f=fz(w);pats.add(f);const s=[...f];if(s.length===2&&s.every(isS)){pats.add(split(s[0])[0]+s[1]);pats.add(s[0]+split(s[1])[0])}}
  // one junk jamo between syllables is skipped (시ㅋ발)
  const esc=c=>c.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
  const HRE=new RegExp([...pats].sort((a,b)=>b.length-a.length).map(p=>[...p].map(esc).join("[ㄱ-ㅣ]?")).join("|"));
  const ABBR=/ㄷㅊ|ㄴㅇㅁ|ㄴㅇㅂ|ㄴㄱㅁ|ㄴㅁ[ㄹ]|ㅈㄲ|ㅉㄲ|[ㅅㅆ]{2}|ㅂㅈ|[ㅅㅆ][ㅂㅃ]|ㅂ[ㅅㅆ]|ㅄ|ㅈㄹ|ㅉㄹ|ㅈㄴ|ㅉㄴ|ㄲㅈ|ㅁㅊ|[ㅅㅆ]ㄹㄱ|ㄱㅅㄲ|ㅅㄲ|ㄴㄱㅁ|(^|[^ㅏ-ㅣ])ㅗ+($|[^ㅏ-ㅣ])/;
  const ENG_C=["fuk","fxck","fk","nieom","neugeum","neugum","eomchang","boji","jaji","bozi","jazi","jona","jiral","byeongsin","sekseu","sex","porn","penis","pussy","boob","dick","fuck","fck","fuq","fvck","phuck","shit","bitch","bich","btch","ashole","cunt","stfu","motherf","fag","sibal","shibal","sibar","ssibal","jotna","byungsin","bungsin"];
  const ENG_R=["nigger","nigga","dickhead"];
  const LEET={"1":"i","!":"i","|":"i","0":"o","3":"e","4":"a","@":"a","5":"s","$":"s","7":"t","+":"t","8":"b"};
  function hangulHit(t,kbMode){t=t.replace(/[cC](?=\s*[발바빨팔벌])/g,"시").replace(/[gG](?=\s*랄)/g,"지").replace(/(?<=[보자])\s*[gGzZ](?![a-zA-Z])/g,"지");const t0=t;
    t=t.replace(/(시|씨|ㅅ|ㅆ|c)\s*8/gi,"시발").replace(/18(?=\s*[놈년새세아])/g,"시발");
    t=t.replace(/(?<=[가-힣ㄱ-ㅣ]\s*)[1|!lI](?=\s*[가-힣ㄱ-ㅣ])/g,"ㅣ").replace(/(?<=[가-힣ㄱ-ㅣ]\s*)0(?=\s*[가-힣ㄱ-ㅣ])/g,"ㅇ");
    let s=[...t].filter(c=>isS(c)||isJ(c)).join("");if(!s)return false;
    s=compose([...s]);
    // stretched vowels: 시이이발 → 시발
    // …and 벼엉신 → 병신 (a stretched syllable with a final consonant hands it to the one before)
    const A=[];for(const ch of s){const L=A[A.length-1];if(isS(ch)&&L&&isS(L)){const [c,v,j]=split(ch),[pc,pv,pj]=split(L);if(c==="ㅇ"&&(FV[v]||v)===(FV[pv]||pv)){if(!j)continue;if(!pj&&JONG.includes(j)){A[A.length-1]=mk(pc,pv,j);continue}}}A.push(ch)}
    let o=A.join("");
    const raw=[...t0].filter(c=>isS(c)||isJ(c)).join("");
    if(!kbMode&&(ABBR.test(o)||ABBR.test(raw)))return true;if(EXACT.test(o)||X2.test(o)||gay(o)||X2.test(o.replace(/([가-힣])[ㄱ-ㅣ]+(?=[가-힣])/g,"$1")))return true;{const o2=o.replace(/([가-힣])[ㄱ-ㅣ]+(?=[가-힣])/g,"$1");let d1=dec(o),d2=dec(o2);for(const w of OK){d1=d1.split(dec(w)).join("·");d2=d2.split(dec(w)).join("·")}if(JRE.some(r=>r.test(d1)||r.test(d2)))return true}
    let f=fz(o);for(const w of OK)f=f.split(fz(w)).join("·");
    return HRE.test(f)}
  function engHit(t){const s=t.toLowerCase().replace(/[^a-z0-9!|@$+]/g,"");if(!s)return false;let r="";for(const c of s)r+=LEET[c]||c;r=r.replace(/[^a-z]/g,"");
    const c=r.replace(/(.)\1+/g,"$1");return ENG_C.some(w=>c.includes(w))||ENG_R.some(w=>r.includes(w))}
  const norm=t=>{t=t.normalize("NFC");let o="";for(const ch of t){const c=ch.charCodeAt(0);
      if(c>=0x1100&&c<=0x1112)o+=CHO[c-0x1100];else if(c>=0x1161&&c<=0x1175)o+=JUNG[c-0x1161];else if(c>=0x11A8&&c<=0x11C2)o+=JONG[c-0x11A8+1];
      else if(isS(ch)||isJ(ch))o+=ch;else o+=ch.normalize("NFKC")}return o};
  const MIX=/미친\s*[xX]|bottle\s*(신|sin)|bottle\s*god|병\s*sin|시\s*bal|씨\s*bal|ㅅ\s*bal/i;
  function hit(t){t=norm(t);if(MIX.test(t))return true;return hangulHit(t)||engHit(t)||(/[a-zA-Z]{2,}/.test(t)&&hangulHit(kb(t),true))}
  const NICE=["사랑해","야호","고마워","최고야","행복해","멋져","귀여워","반가워","힘내","짱이야","좋아해","응원해","잘했어","신난다","룰루랄라","방가방가","히히","감사합니다","오예","화이팅"];
  const cache=new Map();
  function censor(s){if(!s)return s;const c=cache.get(s);if(c!==undefined)return c;let out=s;
    if(hit(s)){const tk=s.split(/(\s+)/),words=[];tk.forEach((w,i)=>{if(!/^\s*$/.test(w))words.push(i)});const bad=new Set();
      for(let n=1;n<=Math.min(8,words.length);n++)for(let a=0;a+n<=words.length;a++){const idx=words.slice(a,a+n);if(idx.some(i=>bad.has(i)))continue;
        if(hit(idx.map(i=>tk[i]).join("")))idx.forEach(i=>bad.add(i))}
      // a leftover tail right after a caught word (개 새 끼 → 끼, 시 발 놈 → 놈) goes with it
      const TAIL=/^(끼|키|퀴|기|끼야|키야|놈|놈아|년|년아|새끼|새키|색기|같네|같은|같아|같다|아|야)$/;
      for(let k=0;k+1<words.length;k++){const i=words[k],j=words[k+1];if(bad.has(i)&&!bad.has(j)&&TAIL.test(tk[j])&&!/^(아|야)$/.test(tk[j]))bad.add(j)}
      // swears turn into something nice; a word split over several tokens becomes one nice word (same message → same word)
      let h=0;for(const ch of s)h=(h*31+ch.charCodeAt(0))>>>0;const nice=()=>NICE[(h=(h*1103515245+12345)>>>0)%NICE.length];
      if(!bad.size)out=nice();
      else{out="";let inBad=false;for(let i=0;i<tk.length;i++){const w=tk[i];
        if(bad.has(i)){if(!inBad)out+=nice();inBad=true}
        else if(/^\s+$/.test(w)&&inBad){let j=i+1;while(j<tk.length&&/^\s*$/.test(tk[j]))j++;if(bad.has(j))continue;out+=w;inBad=false}
        else{out+=w;inBad=false}}}}
    if(cache.size>800)cache.clear();cache.set(s,out);return out}
  return{censor,hit}})();
const censor=CZ.censor;
