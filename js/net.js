// Conexión directa entre navegadores (WebRTC). El servidor público de PeerJS solo presenta a los dispositivos; la partida no pasa por él.
const PID=r=>'bingo90-'+r,popts=()=>({...window.EBINGO,...window.PEER_OPTS});
// Reserva el ID de una sala nueva. Devuelve la conexión ya abierta, 'taken' si otra sala lo está usando o null si no se ha podido comprobar
const reserve=room=>new Promise(ok=>{
 const p=new Peer(PID(room),popts()),end=x=>{clearTimeout(w);p.off('open');p.off('error');if(x!==p)p.destroy();ok(x)},w=setTimeout(()=>end(null),9000);
 p.on('open',()=>end(p));p.on('error',e=>end(e.type==='unavailable-id'?'taken':null));
});
// Administrador: atiende a los jugadores. onState('ok'|'wait'|'busy')
function hostNet(game,onState,first){
 let peer=null,retry=0;const conns=new Map(); // conexión → {token, at}
 // PeerJS no admite mensajes de más de 16 KB: los largos van en trozos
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
   // Tras recargar, el servidor tarda unos segundos en soltar el código de la sala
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
 // Solo a quien ya se ha identificado: antes, el administrador aún no sabe qué jugador es
 // Varios cambios seguidos se envían juntos
 let due=0;
 const all=()=>{due=due||setTimeout(()=>{due=0;for(const[c,k]of conns)if(k.hi)tell(c,{t:'state',d:game.view(k.token)})},30);onState()};
 setInterval(()=>{for(const[c,k]of conns)if(Date.now()-k.at>20000)drop(c);onState()},5000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)boot()});
 addEventListener('pagehide',e=>{if(!e.persisted&&peer)peer.destroy()});
 // Fin del juego: se avisa a todos antes de cerrar
 const end=()=>{for(const c of conns.keys())tell(c,{t:'end'});return new Promise(r=>setTimeout(r,600))};
 boot();return{all,end};
}
// Jugador: una conexión con el administrador que se rehace sola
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
  // Si ya hay conexión directa, un fallo del servidor de presentación no importa: no se corta
  p.on('error',e=>{if(p===peer&&!(conn&&conn.open))lost(e.type==='peer-unavailable'?'none':'')});
 }
 let timer=0;const lost=why=>{if(over)return;onState(why||'lost');fail();clearTimeout(timer);timer=setTimeout(boot,2000+Math.random()*1500)};
 setInterval(()=>{
  if(over)return;
  if(conn&&conn.open){try{conn.send({t:'ping'})}catch{}}
  if(Date.now()-at>(conn&&conn.open?14000:12000)){onState('lost');clearTimeout(timer);boot()}
 },4000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-at>9000&&Date.now()-began>5000){clearTimeout(timer);boot()}});
 // Al recargar o salir se cierra la conexión, para que el administrador no la cuente como viva
 addEventListener('pagehide',e=>{if(!e.persisted&&peer){const o=peer;peer=conn=null;o.destroy()}});
 boot();
 return(act,q)=>new Promise((ok,no)=>{
  if(!conn||!conn.open)return no(new Error('red'));
  const id=++seq;wait.set(id,{ok,no});conn.send({t:'req',id,act,q});
  setTimeout(()=>{if(wait.delete(id))no(new Error('red'))},8000);
 });
}
