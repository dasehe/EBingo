// #código = jugador; sin código, el operador que ya tiene sala la retoma
const show=t=>document.body.append($(t).content.cloneNode(true));
let host=false;try{host=!!localStorage.getItem('bingo-online-sala')}catch{}
addEventListener('hashchange',()=>location.reload());
if(location.hash.length>1){show('tPlayer');player()}
else if(host){document.body.className='op';show('tOp');operator()}
else{
 show('tHome');
 $('mk').onclick=()=>{document.querySelectorAll('body>header,body>main').forEach(e=>e.remove());document.body.className='op';show('tOp');operator()};
 $('go').onsubmit=e=>{e.preventDefault();const c=$('rc').value.trim().toLowerCase();if(c)location.hash=c};
}
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
