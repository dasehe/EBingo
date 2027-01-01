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
// Una sola pestaña lleva la sala: dos a la vez se pisarían la partida guardada. Al recargar, la anterior tarda un instante en soltarla
let mineRoom=false;
function takeRoom(){
 if(mineRoom||!navigator.locks)return Promise.resolve(true);
 return new Promise(ok=>{
  const a=new AbortController(),w=setTimeout(()=>a.abort(),1500);
  navigator.locks.request('bingo-online-sala',{signal:a.signal},()=>{clearTimeout(w);mineRoom=true;ok(true);return new Promise(()=>{})}).catch(e=>ok(e.name!=='AbortError'));
 });
}
const TAKEN=()=>t('La sala ya está abierta en otra pestaña de este navegador. Sigue en ella o ciérrala.');
const BADCODE=()=>t('Ese código no es válido: tiene 8 letras y números. También puedes pegar el enlace entero.');
// Código de sala, también si se pega el enlace entero
const roomOf=v=>{const m=/^[a-z0-9]{8}(?![a-z0-9])/.exec(String(v).trim().toLowerCase().split('#').pop());return m?m[0]:''};
function startOp(money){mem.set('bingo-online-rol','op');document.body.className='op';show('tOp');operator(money);scrollTo(0,0)}
addEventListener('hashchange',()=>location.reload());
const sala=mem.get('bingo-online-sala');
if(roomOf(location.hash)){show('tPlayer');player()}
else if(location.hash.length>1)home(BADCODE());
else if(sala&&mem.get('bingo-online-rol')!=='')takeRoom().then(ok=>ok?startOp():home(TAKEN()));
else home();
function home(warn){
 show('tHome');const tell=x=>{$('msg').hidden=false;$('msg').textContent=x;scrollTo(0,0)};if(warn)tell(warn);
 try{const text=sessionStorage.getItem('bingo-online-aviso');if(text){sessionStorage.removeItem('bingo-online-aviso');$('msg').hidden=false;$('msg').textContent=text}}catch{}
 // Operador. «busy» evita que un doble toque abra la sala dos veces
 let busy=false;const take=async fn=>{if(busy)return;busy=true;if(await takeRoom())fn();else{busy=false;tell(TAKEN())}};
 const open=money=>{langHooks.length=0;document.querySelectorAll('body>header,body>main,body>dialog').forEach(e=>e.remove());startOp(money)};
 $('cont').disabled=!sala;$('cont').onclick=()=>take(()=>open());
 const fresh=money=>take(()=>{dropRoom();open(money)});
 $('cash').onchange=()=>{$('cashB').hidden=!$('cash').checked;if($('cash').checked)$('price').focus()};$('newX').onclick=()=>$('new').close();
 $('newF').onsubmit=e=>{
  e.preventDefault();const p=cents($('price').value);
  if($('cash').checked&&!(p>0)){$('newM').textContent=t('Escribe el precio del cartón, por ejemplo 2 o 0,50.');return}
  $('new').close();fresh($('cash').checked?{price:p,extra:0,carry:0,mode:'pct',fix:'line',val:20}:null);
 };
 $('mk').onclick=()=>{$('newP').hidden=!sala;$('newM').textContent='';$('new').showModal()};
 $('del').disabled=!sala;$('del').onclick=()=>confirmBox(t('¿Eliminar la sala?'),t('Se borran la partida, los jugadores, el historial y el marcador. No se puede deshacer.'),t('Eliminar sala'),()=>take(()=>{dropRoom();sayHome(t('La sala se ha eliminado.'))}));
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
 $('go').onsubmit=e=>{e.preventDefault();const c=roomOf($('rc').value);if(c)location.hash=c;else tell(BADCODE())};
}
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
