function operator(){
let saved=null;try{saved=JSON.parse(localStorage.getItem('bingo-online-sala'))}catch{}
const game=new Game(saved,()=>{store();net.all()});
const store=()=>{try{localStorage.setItem('bingo-online-sala',JSON.stringify(game.s))}catch{$('off').hidden=false;$('off').textContent='Este navegador no deja guardar: no recargues la página o se perderá la partida.'}};
const op=async(act,x)=>game.op(act,x);
let S=game.s,tab='people',timer=0,busy=false,edId=0,pref={speed:5,voice:true};
try{pref={...pref,...JSON.parse(localStorage.getItem('bingo-online-pref'))}}catch{}
const keep=()=>{try{localStorage.setItem('bingo-online-pref',JSON.stringify(pref))}catch{}draw()};
let st='wait';
const url=location.href.split('#')[0]+'#'+game.s.room;
const status=x=>{if(x)st=x;$('off').hidden=st==='ok';if(st!=='ok')$('off').textContent=st==='busy'?'La sala está abierta en otra pestaña o se está liberando tras recargar. Reintentando…':'Conectando la sala… Todavía no pueden entrar jugadores nuevos.';draw()};
function fail(e){$('off').hidden=false;$('off').textContent=e.known?e.message:'No se ha podido hacer.'}
const run=(a,x)=>op(a,x).catch(fail);
function say(t){if(pref.voice)speak(t)}
async function next(){
 if(busy||!S)return;if(S.drawn.length>89)return stop();busy=true;
 try{const{n}=await op('draw');say(ballText(n))}catch(e){stop();fail(e)}busy=false;
}
function stop(){clearInterval(timer);timer=0;draw()}
function start(){clearInterval(timer);timer=setInterval(next,pref.speed*1000);draw()}
const owner=c=>S.players.find(p=>p.cards.includes(c));
let qrFor='';
function draw(){
 S=game.s;const d=S.drawn,n=d[d.length-1];
 for(const b of document.querySelectorAll('[data-tab]')){b.setAttribute('aria-selected',b.dataset.tab===tab);$(b.dataset.tab).hidden=b.dataset.tab!==tab}
 $('tp').textContent=`Jugadores (${S.players.length})`;
 if($('big').dataset.n!==''+n){$('big').dataset.n=''+n;const b=ball(n);b.classList.add('big');$('big').replaceChildren(b)}
 $('count').textContent=d.length?`${d.length} de 90 bolas`:'Bombo lleno: 90 bolas';$('last').replaceChildren(...d.slice(-5,-1).reverse().map(ball));
 $('board').replaceChildren(...Array.from({length:90},(_,i)=>{const e=make('div',i+1,'n'+(d.includes(i+1)?' hit':'')+(i+1===n?' now':''));e.style.setProperty('--c',COL[col(i+1)]);return e}));
 $('draw').disabled=$('auto').disabled=d.length>89;$('draw').textContent=d.length>89?'No quedan bolas':d.length?'Sacar bola':'Empezar juego';
 $('auto').textContent=timer?'Parar automático':'Automático';$('auto').classList.toggle('on',!!timer);$('speed').value=pref.speed;$('voice').textContent=pref.voice?'Voz activada':'Voz apagada';
 $('undo').disabled=!d.length;
 $('won').textContent=[['Línea',S.line],['Bingo',S.bingo]].filter(x=>x[1]).map(([t,w])=>`${t}: ${w.who}, cartón ${w.card}, bola ${w.n}.`).join(' ');
 $('solo').hidden=S.players.length>1;
 if(qrFor!==url){qrFor=url;$('url').textContent=url.replace(/^https?:\/\//,'');const q=qrcode(0,'M');q.addData(url);q.make();$('qr').innerHTML=q.createSvgTag({cellSize:4,margin:0,scalable:true})}
 $('shuf').disabled=d.length>0;$('shufT').textContent=d.length?'Los cartones no se pueden cambiar con la partida empezada.':shufMsg;
 const cs=S.players.reduce((t,p)=>t+p.cards.length,0);
 $('pn').textContent=`${S.players.length} de ${MAXP} jugadores, ${cs} ${cs===1?'cartón':'cartones'}`;$('none').hidden=!!S.players.length;
 $('list').replaceChildren(...S.players.map(p=>{
  const li=make('li'),t=make('div'),r=make('div',null,'row'),e=make('button','Editar'),q=make('button','Quitar');
  t.append(make('strong',p.name),make('p',(p.cards.length?'Cartones '+p.cards.join(', '):'Eligiendo cartones')+(game.online(p)?' · conectado':' · sin conexión')));
  e.onclick=()=>openEd(p);q.onclick=()=>ask(`¿Quitar a ${p.name}?`,'Sus cartones quedan libres y sus marcas se borran.','Quitar',()=>run('kick',{id:p.id}));r.append(e,q);li.append(t,r);return li}));
 if(S.calls.length&&!document.querySelector('dialog[open]')){const c=S.calls[0],p=S.players.find(x=>x.id===c.pid);if(p&&p.cards.includes(c.card)){buzz([200,100,200]);say(`${p.name} canta ${c.kind==='bingo'?'bingo':'línea'}`);check(c.card,c)}else queueMicrotask(()=>run('reject',{id:c.pid}))}
 const sc=game.score();$('scoreBox').hidden=!sc.length;$('score').replaceChildren(...sc.map(x=>make('li',`${x.name}: ${x.bingo} ${x.bingo===1?'bingo':'bingos'}, ${x.line} ${x.line===1?'línea':'líneas'}`)));
 $('hnone').hidden=!!S.hist.length;$('wipe').hidden=!S.hist.length;
 const w=(t,x)=>x?`${t}: ${x.who}, bola ${x.n}`:`sin ${t.toLowerCase()}`;
 $('hist').replaceChildren(...S.hist.map(h=>{const li=make('li'),t=make('div');t.append(make('strong',new Date(h.at).toLocaleString('es-ES',{dateStyle:'medium',timeStyle:'short'})),make('p',`${h.drawn.length} bolas · ${w('Línea',h.line)} · ${w('Bingo',h.bingo)}`),make('p',h.drawn.join(', ')));li.append(t);return li}));
}
function ask(t,p,y,fn,alt,altFn){stop();$('askT').textContent=t;$('askP').textContent=p;$('yes').textContent=y;$('yes').onclick=()=>{$('ask').close();fn()};$('alt').hidden=!alt;$('alt').textContent=alt||'';$('alt').onclick=()=>{$('ask').close();altFn()};$('ask').showModal()}
let shown=null,shufMsg='';
function check(c,call){
 clearInterval(timer);timer=0;shown=call||null;const d=S.drawn,p=owner(c),at=r=>Math.max(...r.map(n=>d.indexOf(n)+1)),rows=CARDS[c-1].filter(r=>r.every(n=>d.includes(n))),miss=CARDS[c-1].flat().filter(n=>!d.includes(n)).sort((a,b)=>a-b);
 const bingo=!miss.length,line=rows.length>0,when=bingo?at(CARDS[c-1].flat()):line?Math.min(...rows.map(at)):0;
 $('resT').textContent=bingo?'Bingo correcto':line?'Línea correcta':'No hay línea ni bingo';
 if(call){const good=call.kind==='bingo'?bingo:line;$('resT').textContent=`${p.name} canta ${call.kind==='bingo'?'bingo':'línea'}: ${good?'correcto':'no lo tiene'}`}
 $('resX').textContent=call?'No dar premio':'Cerrar';
 $('resP').textContent=`Cartón ${c}, ${p?'de '+p.name:'sin asignar'}. `+(bingo||line?`Completado en la bola ${when} (el ${d[when-1]})${when<d.length?`, hace ${d.length-when}`:', la última'}. `:'')+(bingo?'':`Para bingo ${miss.length===1?'falta':'faltan'} ${miss.join(', ')}.`);
 $('resG').replaceChildren(grid(c,n=>make('span',n,d.includes(n)?'hit':'')));
 const free=k=>!S[k]||S[k].n===d.length;$('giveL').hidden=!line||!p||!free('line')||!!(call&&call.kind==='bingo');$('giveB').hidden=!bingo||!p||!free('bingo')||!!(call&&call.kind==='line');
 const give=(k,t)=>()=>{shown=null;$('res').close();run(k,{card:c});if(k==='bingo')party();say(`Han cantado ${t}. ${p.name}`)};
 $('giveL').onclick=give('line','línea');$('giveB').onclick=give('bingo','bingo');$('res').showModal();queueMicrotask(draw);
}
function openEd(p){edId=p?p.id:0;$('edT').textContent=p?'Editar jugador':'Añadir jugador';$('edN').value=p?p.name:'';$('edC').value=p?p.cards.join(', '):'';$('edM').textContent='';$('ed').showModal()}
$('edF').onsubmit=async e=>{e.preventDefault();const t=$('edC').value.trim(),cards=t?t.split(/[\s,;.]+/).filter(Boolean).map(Number):[];try{await op('set',{id:edId,name:$('edN').value,cards});$('ed').close()}catch(x){$('edM').textContent=errText(x)}};
$('edX').onclick=()=>$('ed').close();$('resX').onclick=()=>{const c=shown;shown=null;$('res').close();if(c)run('reject',{id:c.pid})};$('res').oncancel=e=>{if(shown)e.preventDefault()};$('no').onclick=()=>$('ask').close();$('add').onclick=()=>openEd();
document.querySelector('nav').onclick=e=>{if(e.target.dataset.tab){tab=e.target.dataset.tab;draw()}};
$('chk').onsubmit=e=>{e.preventDefault();const c=+$('cnum').value;if(!S)return;if(Number.isInteger(c)&&c>0&&c<101){$('cnum').value='';$('cnum').blur();check(c)}else{$('cnum').value='';$('cnum').placeholder='Del 1 al 100'}};
// La primera bola empieza el juego: se confirma antes, también con el automático
function begin(go){
 if(S.drawn.length)return go();
 const names=l=>l.map(p=>p.name).join(', '),none=S.players.filter(p=>!p.cards.length),off=S.players.filter(p=>p.cards.length&&!game.online(p)),n=S.players.length;
 const t=!n?'Todavía no ha entrado ningún jugador.':`${n===1?'Hay 1 jugador':`Hay ${n} jugadores`}${none.length||off.length?'.':n===1?', con cartón y conectado.':', todos con cartón y conectados.'}`;
 ask('¿Están listos todos los jugadores?',[t,none.length&&`Sin cartón: ${names(none)}.`,off.length&&`Sin conexión: ${names(off)}.`,'Al empezar sale la primera bola y los jugadores ya no pueden cambiar sus cartones.'].filter(Boolean).join(' '),'Empezar juego',go);
}
$('draw').onclick=()=>begin(()=>{if(timer)start();next()});$('auto').onclick=()=>{if(timer)stop();else begin(()=>{start();next()})};
$('speed').onchange=e=>{pref.speed=+e.target.value;keep();if(timer)start()};$('voice').onclick=()=>{pref.voice=!pref.voice;keep()};
$('undo').onclick=()=>{stop();run('undo')};
$('share').hidden=!navigator.share;$('share').onclick=()=>navigator.share({title:'Bingo online',text:'Entra a la partida de bingo',url}).catch(()=>{});
// Salir no borra nada: la sala sigue guardada y se retoma desde el inicio
$('quit').onclick=()=>ask('¿Eliminar la sala y finalizar el juego?','Se borran la partida, los jugadores, el historial y el marcador, y los jugadores salen de la sala. No se puede deshacer.','Eliminar sala',async()=>{
 $('quit').disabled=true;await net.end();dropRoom();sayHome('Juego finalizado. La sala se ha eliminado.');
});
$('home').onclick=()=>{const n=S.players.filter(p=>game.online(p)).length;if(n)ask('¿Volver al inicio?',`Hay ${n} ${n===1?'jugador conectado':'jugadores conectados'}. La partida queda en pausa y no se pierde nada: sigue cuando vuelvas a entrar como operador.`,'Volver al inicio',()=>goHome());else goHome()};
$('shuf').onclick=()=>ask('¿Generar cartones aleatorios?','Se cambian los números de los 100 cartones. Los jugadores conservan sus números de cartón, pero con un contenido nuevo.','Generar cartones',async()=>{try{await op('shuffle');shufMsg='Cartones nuevos generados.'}catch(e){fail(e)}draw()});
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(url);$('copy').textContent='Enlace copiado'}catch{$('copy').textContent='Cópialo a mano'}};
$('fresh').onclick=()=>ask('¿Nueva partida?','Las 90 bolas vuelven al bombo y se borran las marcas de todos. Puedes mantener los cartones de cada jugador o dejarlos libres para que elijan otra vez.','Mantener cartones',()=>run('new',{drop:false}),'Liberar cartones',()=>run('new',{drop:true}));
$('wipe').onclick=()=>ask('¿Borrar el historial?','No se puede deshacer.','Borrar',()=>run('wipe'));
// Pantalla encendida: si el navegador se duerme, se corta la sala
let lock=null;const awake=async()=>{try{if(!document.hidden&&navigator.wakeLock&&(!lock||lock.released))lock=await navigator.wakeLock.request('screen')}catch{}};
awake();document.addEventListener('visibilitychange',awake);document.addEventListener('pointerdown',awake);
store();const net=hostNet(game,status);status();
}
