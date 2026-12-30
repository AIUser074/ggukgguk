// 직접 그린 아이콘 굽기. node tools/art/build.js [그룹 ...]  (로컬 서버 8766 필요 — softart.js의 그리기 도구를 그대로 씀)
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),D=__dirname,root=path.join(D,'../..');(async()=>{
 const gs=process.argv.slice(2).length?process.argv.slice(2):fs.readdirSync(D+'/icons').map(f=>f.replace('.js','')).sort((a,b)=>(a==='sample'?-1:b==='sample'?1:a<b?-1:1));
 const b=await chromium.launch(),p=await b.newPage();await p.goto('http://127.0.0.1:8766/?test=1');await p.waitForTimeout(1200);let n=0;
 for(const gr of gs){const src=fs.readFileSync(D+'/kit.js','utf8')+fs.readFileSync(`${D}/icons/${gr}.js`,'utf8');
  const r=await p.evaluate(src=>{const out={},err=[];const I=new Function(src+';return I')();for(const k in I){const c=document.createElement('canvas');c.width=c.height=160;const g=c.getContext('2d');g.scale(1.6,1.6);try{I[k](g);out[k]=c.toDataURL('image/webp',.92)}catch(e){err.push(k+' '+e.message)}}return{out,err}},src);
  for(const k in r.out){fs.writeFileSync(`${root}/img/e/${k}.webp`,Buffer.from(r.out[k].split(',')[1],'base64'));n++}if(r.err.length)console.log('에러',r.err);
  const u=await p.evaluate(async o=>{const ks=Object.keys(o),C=12,c=document.createElement('canvas');c.width=C*104;c.height=Math.ceil(ks.length/C)*124;const g=c.getContext('2d');g.fillStyle='#fffaf0';g.fillRect(0,0,c.width/2,c.height);g.fillStyle='#3a2a7a';g.fillRect(c.width/2,0,c.width/2,c.height);
   for(let i=0;i<ks.length;i++){const im=new Image();im.src=o[ks[i]];await im.decode();const x=i%C*104,y=(i/C|0)*124;g.drawImage(im,x+4,y,96,96);g.drawImage(im,x+2,y+98,22,22);g.font='11px sans-serif';g.fillStyle=i%C<C/2?'#000':'#fff';g.fillText(ks[i],x+28,y+113)}return c.toDataURL()},r.out);
  fs.mkdirSync('/tmp/shots',{recursive:true});fs.writeFileSync(`/tmp/shots/icons_${gr}.png`,Buffer.from(u.split(',')[1],'base64'))}
 console.log('아이콘',n);await b.close()})()
