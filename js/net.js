// Direct connection between browsers (WebRTC). The PeerJS server only introduces the devices; the game does not go through it.
const PID=r=>'bingo90-'+r,popts=()=>({...window.EBINGO,...window.PEER_OPTS,config:RTC});
// One certificate for the whole page. Otherwise Chromium creates one per connection and, when many players join at once,
// it sometimes answers before it is ready: that player gets no reply and only joins on the next attempt
const RTC={...peerjs.util.defaultConfig,...(window.EBINGO||{}).config,...(window.PEER_OPTS||{}).config};
try{RTCPeerConnection.generateCertificate({name:'ECDSA',namedCurve:'P-256',expires:31536e6}).then(c=>{RTC.certificates=[c]}).catch(()=>{})}catch{}
// Reserves the ID of a new room. Returns the open connection, 'taken' if another room is using it, or null if it could not be checked
const reserve=room=>new Promise(ok=>{
 const p=new Peer(PID(room),popts()),end=x=>{clearTimeout(w);p.off('open');p.off('error');if(x!==p)p.destroy();ok(x)},w=setTimeout(()=>end(null),9000);
 p.on('open',()=>end(p));p.on('error',e=>end(e.type==='unavailable-id'?'taken':null));
});
// Host: serves the players. onState('ok'|'wait'|'busy')
function hostNet(game,onState,first){
 let peer=null,retry=0;const conns=new Map(); // connection → {token, at}
 // PeerJS does not accept messages over 16 KB: long ones are sent in chunks
 const tell=(c,m)=>{try{if(!c.open)return;const s=JSON.stringify(m);if(s.length<5000)c.send(m);else for(let i=0;i<s.length;i+=4000)c.send({t:'part',i,s:s.slice(i,i+4000),n:s.length})}catch{}};
 const drop=c=>{conns.delete(c);try{c.close()}catch{}};
 const again=ms=>{clearTimeout(retry);retry=setTimeout(boot,ms)};
 function boot(){
  clearTimeout(retry);
  if(peer&&!peer.destroyed){if(!peer.disconnected)return;try{peer.reconnect();return}catch{}}
  const given=first,p=peer=given||new Peer(PID(game.s.room),popts());first=null;
  p.on('open',()=>onState('ok'));
  p.on('disconnected',()=>{if(p===peer&&!p.destroyed){onState('wait');again(3000)}});
  p.on('error',e=>{
   if(p!==peer||e.type==='peer-unavailable'||e.type==='webrtc')return;
   // After a reload, the server takes a few seconds to release the room code
   onState(e.type==='unavailable-id'?'busy':'wait');
   if(p.destroyed||e.type==='unavailable-id'){if(!p.destroyed){peer=null;p.destroy()}}
   again(4000);
  });
  p.on('connection',c=>{
   if(conns.size>=MAXP*6){c.on('open',()=>c.close());return}
   conns.set(c,{token:'',at:Date.now()});
   c.on('data',m=>{
    const k=conns.get(c);if(!k||!m||typeof m!=='object')return;k.at=Date.now();
    if(m.t==='hi'){k.hi=true;k.token=String(m.token||'');touch(k);tell(c,{t:'state',d:game.view(k.token)});all()}
    else if(m.t==='ping'){touch(k);tell(c,{t:'pong'})}
    else if(m.t==='req'){
     let r;try{const q=m.q&&typeof m.q==='object'?m.q:{};r=game.player(m.act,{...q,token:k.token});if(r.token)k.token=r.token}catch(e){r={error:e.known?e.msg:tm`Petición no válida.`}}
     tell(c,{t:'res',id:m.id,r});if(r.token)tell(c,{t:'state',d:game.view(k.token)});
    }
   });
   c.on('close',()=>{const k=conns.get(c);conns.delete(c);if(k&&![...conns.values()].some(x=>x.token===k.token)){const p=game.s.players.find(x=>x.token===k.token);if(p)game.seen.delete(p.id)}onState()});
   c.on('error',()=>drop(c));
  });
  if(given)given.open?queueMicrotask(()=>onState('ok')):again(0);
 }
 const touch=k=>{const p=k.token&&game.s.players.find(x=>x.token===k.token);if(p)game.seen.set(p.id,Date.now())};
 // Only to those already identified: before that, the host does not know which player it is
 // Several changes in a row are sent together
 let due=0;
 const all=()=>{due=due||setTimeout(()=>{due=0;for(const[c,k]of conns)if(k.hi)tell(c,{t:'state',d:game.view(k.token)})},30);onState()};
 setInterval(()=>{for(const[c,k]of conns)if(Date.now()-k.at>20000)drop(c);onState()},5000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)boot()});
 addEventListener('pagehide',e=>{if(!e.persisted&&peer)peer.destroy()});
 // End of the game: everyone is told before closing
 const end=()=>{for(const c of conns.keys())tell(c,{t:'end'});return new Promise(r=>setTimeout(r,600))};
 boot();return{all,end};
}
// Player: one connection to the host that restores itself
function playerNet(room,getToken,onData,onState){
 let over=false,peer=null,conn=null,at=0,began=0,seq=0;const wait=new Map();
 const fail=()=>{for(const w of wait.values())w.no(new Error('red'));wait.clear()};
 function boot(){
  if(over)return;began=at=Date.now();fail();conn=null;if(peer){const o=peer;peer=null;o.destroy()}
  const p=peer=new Peer(popts());
  p.on('open',()=>{
   if(p!==peer||conn)return;const c=conn=p.connect(PID(room),{reliable:true,serialization:'json'});
   c.on('open',()=>{if(c===conn){at=Date.now();c.send({t:'hi',token:getToken()})}});
   let parts='';
   c.on('data',m=>{
    if(c!==conn)return;at=Date.now();onState('ok');
    if(m.t==='part'){parts=(m.i?parts:'')+m.s;if(parts.length<m.n)return;m=JSON.parse(parts);parts=''}
    if(m.t==='end'){over=true;fail();onState('end');return}
    if(m.t==='state')onData(m.d);
    else if(m.t==='res'){const w=wait.get(m.id);wait.delete(m.id);if(w)m.r.error?w.no(Object.assign(new Error('aviso'),{known:true,msg:m.r.error})):w.ok(m.r)}
   });
   c.on('close',()=>{if(c===conn)lost()});c.on('error',()=>{if(c===conn)lost()});
  });
  // With a direct connection already in place, a failure of the introducing server does not matter: keep going
  p.on('error',e=>{if(p===peer&&!(conn&&conn.open))lost(e.type==='peer-unavailable'?'none':'')});
 }
 let timer=0;const lost=why=>{if(over)return;onState(why||'lost');fail();clearTimeout(timer);timer=setTimeout(boot,2000+Math.random()*1500)};
 setInterval(()=>{
  if(over)return;
  if(conn&&conn.open){try{conn.send({t:'ping'})}catch{}}
  if(Date.now()-at>(conn&&conn.open?14000:12000)){onState('lost');clearTimeout(timer);boot()}
 },4000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-at>9000&&Date.now()-began>5000){clearTimeout(timer);boot()}});
 // On reload or exit the connection is closed, so that the host does not count it as alive
 addEventListener('pagehide',e=>{if(!e.persisted&&peer){const o=peer;peer=conn=null;o.destroy()}});
 boot();
 return(act,q)=>new Promise((ok,no)=>{
  if(!conn||!conn.open)return no(new Error('red'));
  const id=++seq;wait.set(id,{ok,no});conn.send({t:'req',id,act,q});
  setTimeout(()=>{if(wait.delete(id))no(new Error('red'))},8000);
 });
}
