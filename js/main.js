const mem={get:k=>{try{return localStorage.getItem(k)}catch{return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch{}}};
const show=t=>document.body.append($(t).content.cloneNode(true));
// «bingo-online-rol»: op = al abrir la web se retoma la sala; vacío = se eligió volver al inicio
function goHome(){mem.set('bingo-online-rol','');if(location.hash.length>1)location.href=location.pathname+'#';else location.reload()}
function startOp(){mem.set('bingo-online-rol','op');document.body.className='op';show('tOp');operator();scrollTo(0,0)}
addEventListener('hashchange',()=>location.reload());
const sala=mem.get('bingo-online-sala');
if(location.hash.length>1){mem.set('bingo-online-ultima',location.hash.slice(1).toLowerCase());show('tPlayer');player()}
else if(sala&&mem.get('bingo-online-rol')!=='')startOp();
else{
 show('tHome');
 if(sala){$('mk').textContent='Continuar mi sala';$('hp').textContent='Tienes una sala guardada, con su partida y sus jugadores tal como los dejaste.'}
 const last=mem.get('bingo-online-ultima');
 if(last){$('back').hidden=false;$('back').textContent='Volver a la sala '+last;$('back').onclick=()=>{location.hash=last}}
 $('mk').onclick=()=>{document.querySelectorAll('body>header,body>main').forEach(e=>e.remove());startOp()};
 $('go').onsubmit=e=>{e.preventDefault();const c=$('rc').value.trim().toLowerCase();if(c)location.hash=c};
}
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
