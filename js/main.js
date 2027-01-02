const mem={get:k=>{try{return localStorage.getItem(k)}catch{return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch{}}};
const show=id=>{
 document.body.append($(id).content.cloneNode(true),$('tInfo').content.cloneNode(true));localize();
 const info=$('info');$('infoB').onclick=()=>{info.showModal();info.scrollTop=0};$('infoX').onclick=()=>info.close();info.onclick=e=>{if(e.target===info)info.close()};
 $('lang').onclick=()=>setLang(LANG==='es'?'en':'es');fullButton();infoFor(id==='tPlayer'?'player':id==='tOp'?'op':'home',true);
};
// The help shows only what applies: home (everything), op (host with players), solo (ball draw only) or player; cash: room with credits
function infoFor(mode,cash){for(const e of $('info').querySelectorAll('[data-for],[data-cash]'))e.hidden=!!(e.dataset.for&&!e.dataset.for.split(' ').includes(mode))||e.dataset.cash!==undefined&&!cash}
// «bingo-online-rol»: op = opening the site resumes the room; empty = the user chose to go back home
function goHome(){mem.set('bingo-online-rol','');if(location.hash.length>1)location.href=location.pathname+'#';else location.reload()}
function sayHome(text){try{sessionStorage.setItem('bingo-online-aviso',text)}catch{}goHome()}
// Forget a room as a player, or delete your own as the host
// Player's record for each room. Chosen names carry @ so they do not clash with the other keys
const keyOf=room=>'bingo-online-'+(/^[a-z0-9]{8}$/.test(room)?'':'@')+room;
function forget(room){mem.set(keyOf(room),'');if(mem.get('bingo-online-ultima')===room)mem.set('bingo-online-ultima','')}
function dropRoom(){try{localStorage.removeItem('bingo-online-sala')}catch{}}
function confirmBox(title,p,y,fn){$('askT').textContent=title;$('askP').textContent=p;$('yes').textContent=y;$('no').onclick=()=>$('ask').close();$('yes').onclick=()=>{$('ask').close();fn()};$('ask').showModal()}
// A single tab runs the room: two at once would overwrite the saved game. On reload, the old one takes a moment to let go
let mineRoom=false;
function takeRoom(){
 if(mineRoom||!navigator.locks)return Promise.resolve(true);
 return new Promise(ok=>{
  const a=new AbortController(),w=setTimeout(()=>a.abort(),1500);
  navigator.locks.request('bingo-online-sala',{signal:a.signal},()=>{clearTimeout(w);mineRoom=true;ok(true);return new Promise(()=>{})}).catch(e=>ok(e.name!=='AbortError'));
 });
}
const TAKEN=()=>t('La sala ya está abierta en otra pestaña de este navegador. Sigue en ella o ciérrala.');
const BADCODE=()=>t('Ese ID no es válido: tiene de 4 a 20 letras, números o guiones. También puedes pegar el enlace entero.');
// Room ID from typed text («Bingo Peña» → bingo-pena) or from a whole link; empty if invalid
const slug=v=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const roomOf=v=>{
 v=String(v).trim();const i=v.lastIndexOf('#');if(i<0&&v.includes('/'))return'';
 const r=slug(i<0?v:/^[a-z0-9-]*/i.exec(v.slice(i+1))[0]);return r.length>3&&r.length<21?r:'';
};
// Room this player is in, if any
const myRoom=()=>{const r=mem.get('bingo-online-ultima')||'';return r&&mem.get(keyOf(r))?r:''};
// Reads the QR with the camera: with the browser's reader if available or else with jsQR, which is only downloaded here.
// Only the room ID is used from what is read; the QR address is never opened
async function scanRoom(found){
 const box=$('cam'),video=$('camV'),say=(x,bad)=>{$('camM').textContent=x;$('camM').classList.toggle('err',!!bad)};let stream=null,done=false;
 const stop=()=>{done=true;if(stream)stream.getTracks().forEach(x=>x.stop());video.srcObject=null};
 box.onclose=stop;$('camX').onclick=()=>box.close();say(t('Abriendo la cámara…'));box.showModal();
 try{
  stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'},audio:false});if(done)return stop();
  video.srcObject=stream;await video.play();say(t('Apunta al código QR de la pantalla del administrador del juego.'));
  let native=null;try{if('BarcodeDetector'in window&&(await BarcodeDetector.getSupportedFormats()).includes('qr_code'))native=new BarcodeDetector({formats:['qr_code']})}catch{}
  const lib=()=>window.jsQR?Promise.resolve():new Promise((ok,no)=>{const e=make('script');e.src='vendor/jsqr.js';e.onload=ok;e.onerror=no;document.head.append(e)});
  if(!native)await lib();
  const c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true});
  while(!done){
   let text='';
   if(video.videoWidth){
    if(native)try{text=((await native.detect(video))[0]||{}).rawValue||''}catch{native=null;await lib()}
    else{const k=Math.min(1,720/Math.max(video.videoWidth,video.videoHeight));c.width=video.videoWidth*k;c.height=video.videoHeight*k;g.drawImage(video,0,0,c.width,c.height);const r=jsQR(g.getImageData(0,0,c.width,c.height).data,c.width,c.height);text=r?r.data:''}
   }
   if(done)return;
   if(text){const id=text.includes('#')?roomOf(text):'';if(id){box.close();return found(id)}say(t('Ese QR no es de una sala de EBingo.'),true)}
   await new Promise(r=>setTimeout(r,150));
  }
 }catch(e){if(done)return;stop();say(e.name==='NotAllowedError'?t('La cámara está bloqueada. Permítela en los ajustes del navegador o escribe el ID de la sala.'):t('No se ha podido usar la cámara. Escribe el ID de la sala.'),true)}
}
function startOp(money,room,peer,guided,solo){mem.set('bingo-online-rol','op');document.body.className='op';show('tOp');operator(money,room,peer,guided,solo);scrollTo(0,0)}
addEventListener('hashchange',()=>location.reload());
const sala=mem.get('bingo-online-sala');
let soloRoom=false;try{soloRoom=!!JSON.parse(sala).solo}catch{}
const asked=roomOf(location.hash);
if(asked&&(!myRoom()||myRoom()===asked)){show('tPlayer');player()}
else if(asked)home(t`Estás en la sala ${myRoom()}. Abandónala para poder entrar en la sala ${asked}.`,'P');
else if(location.hash.length>1)home(BADCODE(),'P');
else if(sala&&mem.get('bingo-online-rol')!=='')takeRoom().then(ok=>ok?startOp():home(TAKEN()));
else home();
function home(warn,at){
 if(location.hash.length>1)history.replaceState(null,'',location.pathname+location.search);
 show('tHome');const tell=x=>{$('msg').hidden=false;$('msg').textContent=x;$('msg').classList.add('err');scrollTo(0,0)};if(warn)tell(warn);
 try{const text=sessionStorage.getItem('bingo-online-aviso');if(text){sessionStorage.removeItem('bingo-online-aviso');$('msg').hidden=false;$('msg').textContent=text}}catch{}
 // Home: two buttons and, once one is chosen, its options. Kept in history so that «back» returns to the two buttons
 const role=v=>{if(!$('roles'))return;$('roles').hidden=!!v;$('roleX').hidden=!v;$('vA').hidden=v!=='A';$('vP').hidden=v!=='P'};
 const go=v=>{history.pushState({role:v},'');role(v);scrollTo(0,0);$('roleX').focus({preventScroll:true})};
 $('goA').onclick=()=>go('A');$('goP').onclick=()=>go('P');$('roleX').onclick=()=>history.back();
 onpopstate=e=>role(e.state&&e.state.role);
 if(at)history.pushState({role:at},'');role(at||history.state&&history.state.role);
 for(const e of document.querySelectorAll('.ver'))e.textContent='v'+VERSION;
 const about=$('about');$('aboutB').onclick=()=>{about.showModal();about.scrollTop=0};$('aboutX').onclick=()=>about.close();about.onclick=e=>{if(e.target===about)about.close()};
 const roleText=()=>{$('roleA').textContent=sala?t('Tienes una sala guardada'):t('Crear o continuar una sala');$('roleP').textContent=myRoom()?t`Estás en la sala ${myRoom()}`:t('Entrar con el QR o el ID')};roleText();langHooks.push(roleText);
 // Host. «busy» prevents a double tap from opening the room twice
 let busy=false;const take=async fn=>{if(busy)return;busy=true;if(await takeRoom())fn();else{busy=false;tell(TAKEN())}};
 const open=(money,room,peer,guided,solo)=>{langHooks.length=0;document.querySelectorAll('body>header,body>main,body>dialog').forEach(e=>e.remove());startOp(money,room,peer,guided,solo)};
 // One room at a time: to create another, the saved one must be deleted first
 $('mk').disabled=!!sala;$('mkN').hidden=!sala;$('cont').disabled=!sala;$('mk').classList.toggle('red',!sala);$('cont').classList.toggle('red',!!sala);$('cont').onclick=()=>take(()=>open());
 // Ball draw only: every other option is off, except credits, which then need no price per card
 const options=()=>{const solo=$('solo1').checked,cash=$('cash').checked;$('rname').disabled=$('guide').disabled=solo;$('netO').classList.toggle('dim',solo);if(solo)$('guide').checked=false;$('cashS').hidden=!solo;$('cashT').hidden=solo;$('cashB').hidden=solo||!cash};
 $('solo1').onchange=()=>{formMsg('newM','');options()};$('cash').onchange=()=>{options();if(!$('cashB').hidden)$('price').focus()};$('newX').onclick=()=>$('new').close();
 // The ID, typed or generated, is reserved before creating the room, so it cannot clash with another open one
 let tries=0;$('new').onclose=()=>{tries++;$('newOk').disabled=false};
 $('newF').onsubmit=async e=>{
  e.preventDefault();if($('newOk').disabled)return;const solo=$('solo1').checked,p=solo?100:cents($('price').value),name=solo?'':$('rname').value.trim(),room=slug(name)&&roomOf(slug(name));
  if(name&&!room){formMsg('newM',t('El nombre de la sala necesita de 4 a 20 letras o números.'),true,'rname');return}
  if($('cash').checked&&!(p>0)){formMsg('newM',t('Escribe el precio del cartón, por ejemplo 2 o 0,50.'),true,'price');return}
  const mine=++tries,money=$('cash').checked?{price:p,extra:0,carry:0,mode:'pct',fix:'line',val:20}:null,stop=(x,f)=>{formMsg('newM',x,true,f);$('newOk').disabled=false};
  $('newOk').disabled=true;if(!solo)formMsg('newM',t('Comprobando que el nombre esté libre…'));
  if(!await takeRoom()){if(mine===tries)stop(TAKEN());return}
  if(mem.get('bingo-online-sala'))return location.reload(); // created meanwhile in another tab
  if(solo){dropRoom();open(money,code(8),null,false,true);return}
  let id,peer;for(let i=0;i<5;i++){id=room||code(8);peer=await reserve(id);if(room||peer!=='taken'||mine!==tries)break}
  if(mine!==tries){if(peer&&peer.destroy)peer.destroy();return}
  if(peer==='taken')return stop(t`Ya hay una sala abierta con el nombre «${id}». Elige otro.`,'rname');
  if(!peer)return stop(t('No se ha podido comprobar el nombre. Mira tu conexión y prueba otra vez.'));
  dropRoom();open(money,id,peer,$('guide').checked);
 };
 $('mk').onclick=()=>{options();formMsg('newM','');$('new').showModal()};
 $('del').disabled=!sala;$('del').onclick=()=>confirmBox(t('¿Eliminar la sala?'),soloRoom?t('Se borran la partida y el historial. No se puede deshacer.'):t('Se borran la partida, los jugadores, el historial y el marcador. No se puede deshacer.'),t('Eliminar sala'),()=>take(()=>{dropRoom();sayHome(t('La sala se ha eliminado.'))}));
 // Player
 const last=myRoom(),tk=last&&mem.get(keyOf(last)),mine=!!tk;
 $('back').disabled=$('leave').disabled=!mine;$('back').classList.toggle('red',mine);$('goB').classList.toggle('red',!mine);
 // To join another room, the current one must be left first
 $('rc').disabled=$('goB').disabled=$('scan').disabled=mine;
 const backText=()=>{$('joinN').hidden=!mine;if(mine){$('back').textContent=t`Continuar en la sala ${last}`;$('joinN').textContent=t`Ya estás en la sala ${last}. Abandónala para unirte a otra.`}};backText();langHooks.push(backText);
 $('back').onclick=()=>{location.hash=last};
 $('leave').onclick=()=>confirmBox(t`¿Abandonar la sala ${last}?`,t('Tus cartones quedan libres y se pierden tus marcas.'),t('Abandonar sala'),async()=>{
  for(const b of document.querySelectorAll('button'))b.disabled=true;$('leave').textContent=t('Abandonando…');
  // The host is told so that the cards are released; if there is no answer, leave anyway
  await Promise.race([new Promise(ok=>{let sent=false;const send=playerNet(last,()=>tk,()=>{if(!sent){sent=true;send('leave',{}).then(ok,ok)}},()=>{})}),new Promise(ok=>setTimeout(ok,7000))]);
  forget(last);if(asked&&asked!==last)location.hash=asked;else sayHome(t('Has abandonado la sala.'));
 });
 $('scan').hidden=!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia);$('scan').onclick=()=>scanRoom(id=>{location.hash=id});
 $('go').onsubmit=e=>{e.preventDefault();const c=roomOf($('rc').value);if(c)location.hash=c;else{tell(BADCODE());$('rc').setAttribute('aria-invalid','true')}};
}
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
