const mem={get:k=>{try{return localStorage.getItem(k)}catch{return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch{}}};
const show=id=>{
 document.body.append($(id).content.cloneNode(true),$('tInfo').content.cloneNode(true));localize();
 const info=$('info');$('infoB').onclick=()=>{info.showModal();info.scrollTop=0};$('infoX').onclick=()=>info.close();info.onclick=e=>{if(e.target===info)info.close()};
 $('lang').onclick=()=>setLang(LANG==='es'?'en':'es');fullButton();
};
// «bingo-online-rol»: op = al abrir la web se retoma la sala; vacío = se eligió volver al inicio
function goHome(){mem.set('bingo-online-rol','');if(location.hash.length>1)location.href=location.pathname+'#';else location.reload()}
function sayHome(text){try{sessionStorage.setItem('bingo-online-aviso',text)}catch{}goHome()}
// Olvidar una sala como jugador, o borrar la propia como operador
function forget(room){mem.set('bingo-online-'+room,'');if(mem.get('bingo-online-ultima')===room)mem.set('bingo-online-ultima','')}
function dropRoom(){try{localStorage.removeItem('bingo-online-sala')}catch{}}
function confirmBox(title,p,y,fn){$('askT').textContent=title;$('askP').textContent=p;$('yes').textContent=y;$('no').onclick=()=>$('ask').close();$('yes').onclick=()=>{$('ask').close();fn()};$('ask').showModal()}
function startOp(){mem.set('bingo-online-rol','op');document.body.className='op';show('tOp');operator();scrollTo(0,0)}
addEventListener('hashchange',()=>location.reload());
const sala=mem.get('bingo-online-sala');
if(location.hash.length>1){show('tPlayer');player()}
else if(sala&&mem.get('bingo-online-rol')!=='')startOp();
else{
 show('tHome');
 try{const text=sessionStorage.getItem('bingo-online-aviso');if(text){sessionStorage.removeItem('bingo-online-aviso');$('msg').hidden=false;$('msg').textContent=text}}catch{}
 // Operador
 const open=()=>{langHooks.length=0;document.querySelectorAll('body>header,body>main,body>dialog').forEach(e=>e.remove());startOp()};
 $('cont').disabled=!sala;$('cont').onclick=open;
 const fresh=()=>{dropRoom();open()};
 $('mk').onclick=()=>sala?confirmBox(t('¿Crear una sala nueva?'),t('Se borra la sala guardada: la partida, los jugadores, el historial y el marcador. El enlace será otro y habrá que volver a mandarlo.'),t('Crear sala nueva'),fresh):fresh();
 $('del').disabled=!sala;$('del').onclick=()=>confirmBox(t('¿Eliminar la sala?'),t('Se borran la partida, los jugadores, el historial y el marcador. No se puede deshacer.'),t('Eliminar sala'),()=>{dropRoom();sayHome(t('La sala se ha eliminado.'))});
 // Jugador
 const last=mem.get('bingo-online-ultima')||'',tk=last&&mem.get('bingo-online-'+last),mine=!!tk;
 $('back').disabled=$('leave').disabled=!mine;
 const backText=()=>{if(mine)$('back').textContent=t`Continuar en la sala ${last}`};backText();langHooks.push(backText);
 $('back').onclick=()=>{location.hash=last};
 $('leave').onclick=()=>confirmBox(t`¿Abandonar la sala ${last}?`,t('Tus cartones quedan libres y se pierden tus marcas.'),t('Abandonar sala'),async()=>{
  for(const b of document.querySelectorAll('button'))b.disabled=true;$('leave').textContent=t('Abandonando…');
  // Se avisa al operador para liberar los cartones; si no contesta, se sale igual
  await Promise.race([new Promise(ok=>{let sent=false;const send=playerNet(last,()=>tk,()=>{if(!sent){sent=true;send('leave',{}).then(ok,ok)}},()=>{})}),new Promise(ok=>setTimeout(ok,7000))]);
  forget(last);sayHome(t('Has abandonado la sala.'));
 });
 $('go').onsubmit=e=>{e.preventDefault();const c=$('rc').value.trim().toLowerCase();if(c)location.hash=c};
}
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
