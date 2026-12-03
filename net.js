// Tiny PeerJS star-network that mimics the room API the game uses.
// The first browser to claim the room's host id relays everything; if it leaves, someone else claims it.
window.createNetRoom = function(code){
  if(!window.Peer) return Promise.resolve(null);
  const HOST="ggukgguk-v1-"+code;
  const uid=Math.random().toString(36).slice(2,10)+Math.random().toString(36).slice(2,6);
  const table=new Map(); // uid -> presence
  let myPres={};
  const topicH=new Map(), peersH=[], connH=[];
  let mode="none", hostPeer=null, clientPeer=null, conn=null, clients=new Map(), isConnected=false, dirty=false;
  const setConn=c=>{if(c!==isConnected){isConnected=c;connH.forEach(f=>{try{f(c)}catch(e){}})}};
  function snapshot(){
    const out=[{peer:uid,sameTab:true,isMe:true,kind:"viewer",guest:false,presence:myPres}];
    for(const [id,p] of table) if(id!==uid) out.push({peer:id,sameTab:false,isMe:false,kind:"viewer",guest:false,presence:p||{}});
    return out;
  }
  function firePeers(){const ps=snapshot();peersH.forEach(f=>{try{f({peers:ps,joined:[],left:[],updated:[]})}catch(e){}})}
  function dispatch(topic,data,from){const hs=topicH.get(topic)||[];hs.forEach(f=>{try{f({topic,data,peer:from,sameTab:from===uid,isMe:from===uid,kind:"viewer",guest:false,by:null})}catch(e){}})}
  function bcast(msg,except){for(const [id,c] of clients){if(id!==except&&c.open){try{c.send(msg)}catch(e){}}}}
  // ---- host ----
  function tryHost(){
    mode="trying";
    const hp=new Peer(HOST,{debug:0});
    hp.on("open",()=>{
      hostPeer=hp;mode="host";clients=new Map();
      for(const k of [...table.keys()]) if(k!==uid) table.delete(k);
      table.set(uid,myPres);setConn(true);firePeers();
      if(clientPeer){try{clientPeer.destroy()}catch(e){}clientPeer=null}
    });
    hp.on("connection",c=>{
      c.on("data",d=>{
        if(!d||typeof d!=="object")return;
        if(d.t==="hello"){c.uid=String(d.uid).slice(0,20);clients.set(c.uid,c);table.set(c.uid,d.p||{});
          try{c.send({t:"all",list:[...table.entries()]})}catch(e){}
          bcast({t:"p",id:c.uid,p:d.p||{}},c.uid);firePeers();}
        else if(d.t==="p"&&c.uid){table.set(c.uid,d.p||{});bcast({t:"p",id:c.uid,p:d.p||{}},c.uid);firePeers()}
        else if(d.t==="e"&&c.uid){bcast({t:"e",topic:d.topic,data:d.data,from:c.uid});dispatch(d.topic,d.data,c.uid)}
      });
      const gone=()=>{if(c.uid&&clients.get(c.uid)===c){clients.delete(c.uid);table.delete(c.uid);bcast({t:"x",id:c.uid});firePeers()}};
      c.on("close",gone);c.on("error",gone);
    });
    hp.on("error",e=>{
      if(e.type==="unavailable-id"){try{hp.destroy()}catch(_){}joinAsClient()}
      else if(mode!=="host"){try{hp.destroy()}catch(_){}setTimeout(tryHost,1500+Math.random()*1500)}
    });
    hp.on("disconnected",()=>{try{hp.reconnect()}catch(e){}});
  }
  // ---- client ----
  function joinAsClient(){
    mode="client";
    const go=()=>{
      conn=clientPeer.connect(HOST,{reliable:true});
      const myConn=conn;
      conn.on("open",()=>{myConn.send({t:"hello",uid,p:myPres});setConn(true)});
      conn.on("data",d=>{
        if(!d||typeof d!=="object")return;
        if(d.t==="all"){table.clear();for(const [id,p] of d.list||[])table.set(String(id),p);table.set(uid,myPres);firePeers()}
        else if(d.t==="p"){table.set(String(d.id),d.p||{});firePeers()}
        else if(d.t==="x"){table.delete(String(d.id));firePeers()}
        else if(d.t==="e"){dispatch(d.topic,d.data,String(d.from))}
      });
      const lost=()=>{if(conn!==myConn)return;conn=null;setConn(false);table.clear();firePeers();setTimeout(tryHost,300+Math.random()*1500)};
      conn.on("close",lost);conn.on("error",lost);
    };
    if(clientPeer&&!clientPeer.destroyed&&clientPeer.open)go();
    else{clientPeer=new Peer({debug:0});clientPeer.on("open",go);
      clientPeer.on("error",e=>{if(e.type==="peer-unavailable"){setConn(false);setTimeout(tryHost,300+Math.random()*1200)}});}
  }
  // throttle presence to ~20/s
  setInterval(()=>{if(!dirty)return;dirty=false;
    if(mode==="host"){table.set(uid,myPres);bcast({t:"p",id:uid,p:myPres})}
    else if(conn&&conn.open){try{conn.send({t:"p",p:myPres})}catch(e){}}
  },50);
  const api={
    onConnection(f){connH.push(f);setTimeout(()=>f(isConnected),0);return()=>{}},
    onPeers(f){peersH.push(f);setTimeout(()=>f({peers:snapshot(),joined:[],left:[],updated:[]}),0);return()=>{}},
    on(topic,f){if(!topicH.has(topic))topicH.set(topic,[]);topicH.get(topic).push(f);return()=>{}},
    emit(topic,data){
      if(mode==="host"){bcast({t:"e",topic,data,from:uid});dispatch(topic,data,uid)}
      else if(conn&&conn.open){try{conn.send({t:"e",topic,data})}catch(e){}}
      return Promise.resolve();
    },
    presence(p){myPres=Object.assign({},myPres,p);for(const k in p)if(p[k]===null)delete myPres[k];dirty=true;return Promise.resolve()},
    connected(){return isConnected}
  };
  tryHost();
  return Promise.resolve(api);
};
