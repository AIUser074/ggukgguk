// Room network. Preferred: our own Cloudflare relay (one server per room, close to players).
// Fallback while that isn't set up: a public MQTT relay. Both expose the same small room API to the game.
window.KK_SERVER = window.KK_SERVER || "wss://ggukgguk-relay.jungmin4425.workers.dev";
window.createNetRoom = function(code){
  const qs=new URLSearchParams(location.search);
  const qServer=qs.get("server"),qBroker=qs.get("broker");
  const server=qServer&&/^wss?:\/\//.test(qServer)?qServer:window.KK_SERVER;
  const table=new Map(); // id -> {p, t}
  let uid="me", myPres={}, dirty=true, lastSent=0, isConnected=false, ping=0;
  const topicH=new Map(), peersH=[], connH=[];
  const setConn=c=>{if(c!==isConnected){isConnected=c;connH.forEach(f=>{try{f(c)}catch(e){}})}};
  function snapshot(){
    const out=[{peer:uid,sameTab:true,isMe:true,kind:"viewer",guest:false,presence:myPres}];
    for(const [id,v] of table) out.push({peer:id,sameTab:false,isMe:false,kind:"viewer",guest:false,presence:v.p||{}});
    return out;
  }
  function firePeers(){const ps=snapshot();peersH.forEach(f=>{try{f({peers:ps,joined:[],left:[],updated:[]})}catch(e){}})}
  function dispatch(topic,data,from){const me=from===uid;(topicH.get(topic)||[]).forEach(f=>{try{f({topic,data,peer:from,sameTab:me,isMe:me,kind:"viewer",guest:false,by:null})}catch(e){}})}
  const gotPresence=(id,p)=>{if(id===uid||!p||typeof p!=="object")return;table.set(id,{p,t:Date.now()});firePeers()};
  const gotLeave=id=>{if(table.delete(id))firePeers()};
  let sendPresence=()=>{},sendEvent=()=>{};

  if(server){
    // ---- own relay over a plain WebSocket ----
    let ws=null,retry=500,denied=false;
    // a password room: the password typed on the title screen rides along (and re-locks the room if we come back to it empty)
    let pw="",mk=null;try{const k=sessionStorage.getItem("kk-pw");if(k){const o=JSON.parse(k);if(o&&o.room===code)pw=String(o.pw||"")}
      const n=sessionStorage.getItem("kk-new");if(n){const o=JSON.parse(n);if(o&&o.room===code){mk=o;pw=String(o.pw||"")}}}catch(e){}
    // the room's settings (name, head count, 🔒, who owns it) come with "hi" and again whenever they change
    const setCfg=c=>{if(!c)return;window.kkRoomCfg=c;try{window.dispatchEvent(new CustomEvent("kkcfg",{detail:c}))}catch(e){}};
    const open=()=>{
      if(denied)return;
      const qs2=new URLSearchParams();if(pw)qs2.set("pw",pw);if(mk){qs2.set("new","1");if(mk.name)qs2.set("name",mk.name);if(mk.max)qs2.set("max",mk.max)}else if(pw)qs2.set("new","1");try{if(localStorage.getItem("kk-me")==="1")qs2.set("me","1")}catch(e){}
      try{if(/[?&]test=1\b/.test(location.search)||sessionStorage.getItem("kk-test")==="1"){qs2.set("t","1");sessionStorage.setItem("kk-test","1")}}catch(e){}
      const qp=qs2.toString()?"?"+qs2:"";
      try{ws=new WebSocket(server.replace(/\/$/,"")+"/room/"+encodeURIComponent(code)+qp)}catch(e){setTimeout(open,retry);return}
      ws.onmessage=ev=>{
        let d;try{d=JSON.parse(ev.data)}catch(e){return}
        if(!d)return;
        if(d.t==="fbok"){if(typeof window.kkFbOk==="function")window.kkFbOk();return}
        if(d.t==="denied"){denied=true;try{ws.close()}catch(e){}if(typeof window.kkDenied==="function")window.kkDenied(d.why);return}
        if(d.t==="cfg"){setCfg(d.cfg);return}
        if(d.t==="hi"){setCfg(d.cfg);uid=String(d.id);table.clear();for(const [id,p] of d.peers||[])table.set(String(id),{p,t:Date.now()});retry=500;dirty=true;setConn(true);firePeers()}
        else if(d.t==="p")gotPresence(String(d.id),d.p);
        else if(d.t==="x")gotLeave(String(d.id));
        else if(d.t==="e")dispatch(String(d.topic),d.data,String(d.from||""));
        else if(d.t==="pong"&&d.ts){const r=performance.now()-d.ts;ping=Math.round(ping?ping*.7+r*.3:r)}
      };
      ws.onclose=ev=>{setConn(false);table.clear();firePeers();if(denied||ev.code===4003){denied=true;return}setTimeout(open,retry);retry=Math.min(retry*2,5000)};
      ws.onerror=()=>{};
    };
    open();
    const tx=o=>{if(ws&&ws.readyState===1)ws.send(JSON.stringify(o))};
    sendPresence=p=>tx({t:"p",p});
    sendEvent=(topic,data)=>tx({t:"e",topic,data});
    window.kkSendRaw=o=>{if(ws&&ws.readyState===1){ws.send(JSON.stringify(o));return true}return false};
    window.kkSendCfg=c=>{tx({t:"cfg",cfg:c});if(c&&typeof c.pw==="string"){pw=c.pw;try{sessionStorage.setItem("kk-pw",JSON.stringify({room:code,pw}))}catch(e){}}};
    setInterval(()=>tx({t:"ping",ts:performance.now()}),2000);
    // the relay keeps everyone's latest presence, so no heartbeat is needed: silence just means standing still
    // fewer updates per second the fuller the room: every message is billed by the relay
    setInterval(()=>{const n=Date.now(),iv=table.size<3?33:table.size<7?50:70;if(isConnected&&dirty&&n-lastSent>=iv){dirty=false;lastSent=n;sendPresence(Object.assign({},myPres,{t:n}))}},16);
  }else{
    // ---- fallback: public MQTT relay ----
    if(!window.mqtt)return Promise.resolve(null);
    const BROKER=qBroker&&/^wss?:\/\//.test(qBroker)?qBroker:"wss://broker.emqx.io:8084/mqtt";
    const base="ggukgguk/v2/"+code+"/";
    uid=Math.random().toString(36).slice(2,10)+Math.random().toString(36).slice(2,6);
    const client=mqtt.connect(BROKER,{clientId:"kk_"+uid,clean:true,keepalive:20,reconnectPeriod:2000,connectTimeout:8000,
      will:{topic:base+"x/"+uid,payload:"1",qos:0,retain:false}});
    client.on("connect",()=>{client.subscribe(base+"#",{qos:0});dirty=true;setConn(true)});
    client.on("close",()=>setConn(false));
    client.on("offline",()=>setConn(false));
    client.on("error",()=>{});
    client.on("message",(topic,buf)=>{
      if(!topic.startsWith(base))return;
      const rest=topic.slice(base.length);
      if(rest.startsWith("x/")){gotLeave(rest.slice(2));return}
      let d;try{d=JSON.parse(buf.toString())}catch(e){return}
      if(!d||typeof d!=="object")return;
      if(rest.startsWith("p/")){const id=rest.slice(2,24);if(id===uid){if(d.t)ping=Math.round(ping?ping*.8+(Date.now()-d.t)*.2:Date.now()-d.t);return}gotPresence(id,d)}
      else if(rest==="e"){dispatch(String(d.topic),d.data,String(d.from||""))}
    });
    sendEvent=(topic,data)=>client.publish(base+"e",JSON.stringify({topic,data,from:uid}),{qos:0});
    setInterval(()=>{
      const n=Date.now();
      if(isConnected&&(dirty&&n-lastSent>=33||n-lastSent>1000)){dirty=false;lastSent=n;client.publish(base+"p/"+uid,JSON.stringify(Object.assign({},myPres,{t:n})),{qos:0})}
      let gone=false;for(const [id,v] of table)if(n-v.t>4000){table.delete(id);gone=true}
      if(gone)firePeers();
    },25);
    addEventListener("pagehide",()=>{try{client.publish(base+"x/"+uid,"1");client.end(true)}catch(e){}});
  }
  const api={
    onConnection(f){connH.push(f);setTimeout(()=>f(isConnected),0);return()=>{}},
    onPeers(f){peersH.push(f);setTimeout(()=>f({peers:snapshot(),joined:[],left:[],updated:[]}),0);return()=>{}},
    on(topic,f){if(!topicH.has(topic))topicH.set(topic,[]);topicH.get(topic).push(f);return()=>{}},
    emit(topic,data){if(isConnected)sendEvent(topic,data);return Promise.resolve()},
    presence(p){myPres=Object.assign({},myPres,p);for(const k in p)if(p[k]===null)delete myPres[k];dirty=true;return Promise.resolve()},
    connected(){return isConnected},
    ping(){return ping}
  };
  return Promise.resolve(api);
};
