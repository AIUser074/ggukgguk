// 아이콘 그림 틀. 아이콘 하나 = I["코드포인트"]=g=>{...}, 0~100 눈금(그림은 6~94 안), 게임 캐릭터와 같은 도구(softart.js)로 그림.
//   P(g,d,채움,선=6.2)  채움+굵은 선    F(g,d,채움)  채움만    L(g,d,색=잉크,선=5)  선만    E(x,y,rx,ry,회전rad) 타원 패스 문자열
//   ST(x,y,r,k) 별   HE(x,y,s) 하트   글자는 쓰지 말고 모양으로. 그라데이션·그림자 금지, 한 색 + 밝은 면/어두운 면 한 톤씩.
// 굽기: node tools/art/build.js [그룹]  → img/e/*.webp (160px) + 확인용 시트 /tmp/shots/icons_<그룹>.png
const I={},P=(g,d,c,w)=>SP(g,d,c,w||6.2),F=(g,d,c)=>SF(g,d,c),L=(g,d,c,w)=>SL(g,d,c||SI,w||5),E=SE,ST=SSTAR,HE=SHEART;
const K={red:"#ff7a70",red2:"#d9544f",pink:"#ff9fb4",pink2:"#e5748f",orange:"#ffa95c",orange2:"#e0813a",yellow:"#ffd35c",yellow2:"#eeb035",cream:"#fff6e6",white:"#fffdf8",
 green:"#9ed67f",green2:"#6fae62",mint:"#86dcc4",mint2:"#4fae9b",sky:"#9fd6ff",blue:"#7eaef5",blue2:"#5580cf",purple:"#b59ae8",purple2:"#8468c0",brown:"#c98d55",brown2:"#94623c",gray:"#c3c7d2",gray2:"#8f94a5",dark:"#4a4657",ink:SI,skin:"#ffd98a",skin2:"#efb455"};
