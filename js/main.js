const mem={get:k=>{try{return localStorage.getItem(k)}catch{return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch{}}};
const show=t=>document.body.append($(t).content.cloneNode(true));
// «bingo-online-rol»: op = al abrir la web se retoma la sala; vacío = se eligió volver al inicio
function goHome(){mem.set('bingo-online-rol','');if(location.hash.length>1)location.href=location.pathname+'#';else location.reload()}
function sayHome(t){try{sessionStorage.setItem('bingo-online-aviso',t)}catch{}goHome()}
// Olvidar una sala como jugador, o borrar la propia como operador
function forget(room){mem.set('bingo-online-'+room,'');if(mem.get('bingo-online-ultima')===room)mem.set('bingo-online-ultima','')}
function dropRoom(){try{localStorage.removeItem('bingo-online-sala')}catch{}}
function confirmBox(t,p,y,fn){$('askT').textContent=t;$('askP').textContent=p;$('yes').textContent=y;$('no').onclick=()=>$('ask').close();$('yes').onclick=()=>{$('ask').close();fn()};$('ask').showModal()}
function startOp(){mem.set('bingo-online-rol','op');document.body.className='op';show('tOp');operator();scrollTo(0,0)}
addEventListener('hashchange',()=>location.reload());
const sala=mem.get('bingo-online-sala');
if(location.hash.length>1){show('tPlayer');player()}
else if(sala&&mem.get('bingo-online-rol')!=='')startOp();
else{
 show('tHome');
 try{const t=sessionStorage.getItem('bingo-online-aviso');if(t){sessionStorage.removeItem('bingo-online-aviso');$('msg').hidden=false;$('msg').textContent=t}}catch{}
 // Operador
 const open=()=>{document.querySelectorAll('body>header,body>main,body>dialog').forEach(e=>e.remove());startOp()};
 $('cont').disabled=!sala;$('cont').onclick=open;
 const fresh=()=>{dropRoom();open()};
 $('mk').onclick=()=>sala?confirmBox('¿Crear una sala nueva?','Se borra la sala guardada: la partida, los jugadores, el historial y el marcador. El enlace será otro y habrá que volver a mandarlo.','Crear sala nueva',fresh):fresh();
 $('del').disabled=!sala;$('del').onclick=()=>confirmBox('¿Eliminar la sala?','Se borran la partida, los jugadores, el historial y el marcador. No se puede deshacer.','Eliminar sala',()=>{dropRoom();sayHome('La sala se ha eliminado.')});
 // Jugador
 const last=mem.get('bingo-online-ultima')||'',tk=last&&mem.get('bingo-online-'+last),mine=!!tk;
 $('back').disabled=$('leave').disabled=!mine;
 if(mine)$('back').textContent='Continuar en la sala '+last;
 $('back').onclick=()=>{location.hash=last};
 $('leave').onclick=()=>confirmBox(`¿Abandonar la sala ${last}?`,'Tus cartones quedan libres y se pierden tus marcas.','Abandonar sala',async()=>{
  for(const b of document.querySelectorAll('button'))b.disabled=true;$('leave').textContent='Abandonando…';
  // Se avisa al operador para liberar los cartones; si no contesta, se sale igual
  await Promise.race([new Promise(ok=>{let sent=false;const send=playerNet(last,()=>tk,()=>{if(!sent){sent=true;send('leave',{}).then(ok,ok)}},()=>{})}),new Promise(ok=>setTimeout(ok,7000))]);
  forget(last);sayHome('Has abandonado la sala.');
 });
 $('go').onsubmit=e=>{e.preventDefault();const c=$('rc').value.trim().toLowerCase();if(c)location.hash=c};
}
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
