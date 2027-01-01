function operator(){
let saved=null;try{saved=JSON.parse(localStorage.getItem('bingo-online-sala'))}catch{}
const game=new Game(saved,()=>{store();net.all()});
let unsaved=false,lastTap=0;
const store=()=>{try{localStorage.setItem('bingo-online-sala',JSON.stringify(game.s));unsaved=false}catch{unsaved=true}};
const op=async(act,x)=>game.op(act,x);
let S=game.s,tab='people',timer=0,busy=false,edId=0,pref={speed:5,voice:true};
try{pref={...pref,...JSON.parse(localStorage.getItem('bingo-online-pref'))}}catch{}
const keep=()=>{try{localStorage.setItem('bingo-online-pref',JSON.stringify(pref))}catch{}draw()};
let st='wait';
const url=location.href.split('#')[0]+'#'+game.s.room;
const status=x=>{if(x)st=x;$('off').hidden=st==='ok'&&!unsaved;if(!$('off').hidden)$('off').textContent=st==='ok'?t('Este navegador no deja guardar: no recargues la página o se perderá la partida.'):st==='busy'?t('La sala está abierta en otra pestaña o se está liberando tras recargar. Reintentando…'):t('Conectando la sala… Todavía no pueden entrar jugadores nuevos.');draw()};
function fail(e){$('off').hidden=false;$('off').textContent=e.known?tr(e.msg):t('No se ha podido hacer.')}
const run=(a,x)=>op(a,x).catch(fail);
function say(t){if(pref.voice)speak(t)}
async function next(){
 if(busy||!S||S.calls.length)return;if(S.drawn.length>89)return stop();busy=true;
 try{const{n}=await op('draw');say(ballText(n))}catch(e){stop();fail(e)}busy=false;
}
function stop(){clearInterval(timer);timer=0;draw()}
function start(){clearInterval(timer);timer=setInterval(next,pref.speed*1000);draw()}
const owner=c=>S.players.find(p=>p.cards.includes(c));
let qrFor='';
// Solo se rehace lo que cambia: si no, un toque a mitad del cambio se pierde
const seen={};const redo=(id,key,fn)=>{key=LANG+JSON.stringify(key);if(seen[id]!==key){seen[id]=key;$(id).replaceChildren(...fn())}};
function draw(){
 S=game.s;const d=S.drawn,n=d[d.length-1];
 for(const b of document.querySelectorAll('[data-tab]')){b.setAttribute('aria-selected',b.dataset.tab===tab);$(b.dataset.tab).hidden=b.dataset.tab!==tab}
 $('tp').textContent=t`Jugadores (${S.players.length})`;
 if($('big').dataset.n!==''+n){$('big').dataset.n=''+n;const b=ball(n);b.classList.add('big');$('big').replaceChildren(b)}
 $('count').textContent=d.length?t`${d.length} de 90 bolas`:t('Bombo lleno: 90 bolas');$('last').replaceChildren(...d.slice(-5,-1).reverse().map(ball));
 redo('board',d,()=>Array.from({length:90},(_,i)=>{const e=make('div',i+1,'n'+(d.includes(i+1)?' hit':'')+(i+1===n?' now':''));e.style.setProperty('--c',COL[col(i+1)]);return e}));
 $('draw').disabled=$('auto').disabled=d.length>89;$('draw').textContent=d.length>89?t('No quedan bolas'):d.length?t('Sacar bola'):t('Empezar juego');
 $('auto').textContent=timer?t('Parar automático'):t('Automático');$('auto').classList.toggle('on',!!timer);$('speed').value=pref.speed;$('voice').textContent=pref.voice?t('Voz activada'):t('Voz apagada');
 $('undo').disabled=!d.length;
 $('won').textContent=[[t('Línea'),S.line],[t('Bingo'),S.bingo]].filter(x=>x[1]).map(([k,w])=>t`${k}: ${who(w.who)}, cartón ${who(w.card)}, bola ${w.n}.`).join(' ');
 $('solo').hidden=S.players.length>1;
 if(qrFor!==url){qrFor=url;$('url').textContent=url.replace(/^https?:\/\//,'');const q=qrcode(0,'M');q.addData(url);q.make();$('qr').innerHTML=q.createSvgTag({cellSize:4,margin:0,scalable:true})}
 $('shuf').disabled=d.length>0;$('shufT').textContent=d.length?t('Los cartones no se pueden cambiar con la partida empezada.'):tr(shufMsg);
 const cs=S.players.reduce((x,p)=>x+p.cards.length,0);
 $('pn').textContent=cs===1?t`${S.players.length} de ${MAXP} jugadores, 1 cartón`:t`${S.players.length} de ${MAXP} jugadores, ${cs} cartones`;$('none').hidden=!!S.players.length;
 redo('list',S.players.map(p=>[p.id,p.name,p.cards,game.online(p)]),()=>S.players.map(p=>{
  const li=make('li'),box=make('div'),r=make('div',null,'row'),e=make('button',t('Editar')),q=make('button',t('Quitar'));
  box.append(make('strong',p.name),make('p',(p.cards.length?t`Cartones ${p.cards.join(', ')}`:t('Eligiendo cartones'))+' · '+(game.online(p)?t('conectado'):t('sin conexión'))));
  e.onclick=()=>openEd(p);q.onclick=()=>ask(t`¿Quitar a ${p.name}?`,t('Sus cartones quedan libres y sus marcas se borran.'),t('Quitar'),()=>run('kick',{id:p.id}));r.append(e,q);li.append(box,r);return li}));
 // Un canto para el automático y cierra la ayuda, para que se revise antes de sacar otra bola
 if(S.calls.length){if(timer){clearInterval(timer);timer=0;$('auto').textContent=t('Automático');$('auto').classList.remove('on')}if($('info').open)$('info').close()}
 if(S.calls.length&&!document.querySelector('dialog[open]')){const c=S.calls[0],p=S.players.find(x=>x.id===c.pid);if(p&&p.cards.includes(c.card)){buzz([200,100,200]);say(c.kind==='bingo'?t`${p.name} canta bingo`:t`${p.name} canta línea`);check(c.card,c)}else queueMicrotask(()=>run('reject',{id:c.pid}))}
 const sc=game.score();$('scoreBox').hidden=!sc.length;$('score').replaceChildren(...sc.map(x=>make('li',`${x.name}: ${x.bingo===1?t`1 bingo`:t`${x.bingo} bingos`}, ${x.line===1?t`1 línea`:t`${x.line} líneas`}`)));
 $('hnone').hidden=!!S.hist.length;$('wipe').hidden=!S.hist.length;
 const w=(k,x,no)=>x?t`${k}: ${who(x.who)}, bola ${x.n}`:no;
 redo('hist',[S.game,S.hist.length],()=>S.hist.map(h=>{const li=make('li'),box=make('div');box.append(make('strong',new Date(h.at).toLocaleString(LOCALE(),{dateStyle:'medium',timeStyle:'short'})),make('p',`${t`${h.drawn.length} bolas`} · ${w(t('Línea'),h.line,t('sin línea'))} · ${w(t('Bingo'),h.bingo,t('sin bingo'))}`),make('p',h.drawn.join(', ')));li.append(box);return li}));
}
function ask(title,p,y,fn,alt,altFn){stop();$('askT').textContent=title;$('askP').textContent=p;$('yes').textContent=y;$('yes').onclick=()=>{$('ask').close();fn()};$('alt').hidden=!alt;$('alt').textContent=alt||'';$('alt').onclick=()=>{$('ask').close();altFn()};$('ask').showModal()}
let shown=null,shufMsg='';
function check(c,call){
 clearInterval(timer);timer=0;shown=call||null;const d=S.drawn,p=owner(c),at=r=>Math.max(...r.map(n=>d.indexOf(n)+1)),rows=CARDS[c-1].filter(r=>r.every(n=>d.includes(n))),miss=CARDS[c-1].flat().filter(n=>!d.includes(n)).sort((a,b)=>a-b);
 const bingo=!miss.length,line=rows.length>0,when=bingo?at(CARDS[c-1].flat()):line?Math.min(...rows.map(at)):0;
 $('resT').textContent=bingo?t('Bingo correcto'):line?t('Línea correcta'):t('No hay línea ni bingo');
 if(call){const good=call.kind==='bingo'?bingo:line;$('resT').textContent=call.kind==='bingo'?good?t`${p.name} canta bingo: correcto`:t`${p.name} canta bingo: no lo tiene`:good?t`${p.name} canta línea: correcto`:t`${p.name} canta línea: no lo tiene`}
 $('resX').textContent=call?t('No dar premio'):t('Cerrar');
 $('resP').textContent=[p?t`Cartón ${c}, de ${p.name}.`:t`Cartón ${c}, sin asignar.`,(bingo||line)&&(when<d.length?t`Completado en la bola ${when} (el ${d[when-1]}), hace ${d.length-when}.`:t`Completado en la bola ${when} (el ${d[when-1]}), la última.`),!bingo&&(miss.length===1?t`Para bingo falta ${miss[0]}.`:t`Para bingo faltan ${miss.join(', ')}.`)].filter(Boolean).join(' ');
 $('resG').replaceChildren(grid(c,n=>make('span',n,d.includes(n)?'hit':'')));
 const free=k=>!S[k]||S[k].n===d.length;$('giveL').hidden=!line||!p||!free('line')||!!(call&&call.kind==='bingo');$('giveB').hidden=!bingo||!p||!free('bingo')||!!(call&&call.kind==='line');
 const give=(k,text)=>()=>{shown=null;$('res').close();run(k,{card:c});if(k==='bingo')party();say(text())};
 $('giveL').onclick=give('line',()=>t`Han cantado línea. ${p.name}`);$('giveB').onclick=give('bingo',()=>t`Han cantado bingo. ${p.name}`);$('res').showModal();queueMicrotask(draw);
}
function openEd(p){edId=p?p.id:0;$('edT').textContent=p?t('Editar jugador'):t('Añadir jugador');$('edN').value=p?p.name:'';$('edC').value=p?p.cards.join(', '):'';$('edM').textContent='';$('ed').showModal()}
$('edF').onsubmit=async e=>{e.preventDefault();const v=$('edC').value.trim(),cards=v?v.split(/[\s,;.]+/).filter(Boolean).map(Number):[];try{await op('set',{id:edId,name:$('edN').value,cards});$('ed').close()}catch(x){$('edM').textContent=tr(errText(x))}};
$('edX').onclick=()=>$('ed').close();$('resX').onclick=()=>{const c=shown;shown=null;$('res').close();if(c)run('reject',{id:c.pid})};$('res').oncancel=e=>{if(shown)e.preventDefault()};$('no').onclick=()=>$('ask').close();$('add').onclick=()=>openEd();
document.querySelector('nav').onclick=e=>{if(e.target.dataset.tab){tab=e.target.dataset.tab;draw()}};
$('chk').onsubmit=e=>{e.preventDefault();const c=+$('cnum').value;if(!S)return;if(Number.isInteger(c)&&c>0&&c<101){$('cnum').value='';$('cnum').blur();check(c)}else{$('cnum').value='';$('cnum').placeholder=t('Del 1 al 100')}};
// La primera bola empieza el juego: se confirma antes, también con el automático
function begin(go){
 if(S.drawn.length)return go();
 const names=l=>l.map(p=>p.name).join(', '),none=S.players.filter(p=>!p.cards.length),off=S.players.filter(p=>p.cards.length&&!game.online(p)),n=S.players.length;
 const some=none.length||off.length,head=!n?t('Todavía no ha entrado ningún jugador.'):n===1?some?t('Hay 1 jugador.'):t('Hay 1 jugador, con cartón y conectado.'):some?t`Hay ${n} jugadores.`:t`Hay ${n} jugadores, todos con cartón y conectados.`;
 ask(t('¿Están listos todos los jugadores?'),[head,none.length&&t`Sin cartón: ${names(none)}.`,off.length&&t`Sin conexión: ${names(off)}.`,t('Al empezar sale la primera bola y los jugadores ya no pueden cambiar sus cartones.')].filter(Boolean).join(' '),t('Empezar juego'),go);
}
// Un doble toque sin querer no saca dos bolas
$('draw').onclick=()=>{const now=Date.now();if(now-lastTap<(popts().tap??350))return;lastTap=now;begin(()=>{if(timer)start();next()})};$('auto').onclick=()=>{if(timer)stop();else begin(()=>{start();next()})};
$('speed').onchange=e=>{pref.speed=+e.target.value;keep();if(timer)start()};$('voice').onclick=()=>{pref.voice=!pref.voice;keep()};
$('undo').onclick=()=>{stop();run('undo')};
$('share').hidden=!navigator.share;$('share').onclick=()=>navigator.share({title:'Bingo online',text:t('Entra a la partida de bingo'),url}).catch(()=>{});
// Salir no borra nada: la sala sigue guardada y se retoma desde el inicio
$('quit').onclick=()=>ask(t('¿Eliminar la sala y finalizar el juego?'),t('Se borran la partida, los jugadores, el historial y el marcador, y los jugadores salen de la sala. No se puede deshacer.'),t('Eliminar sala'),async()=>{
 $('quit').disabled=true;await net.end();dropRoom();sayHome(t('Juego finalizado. La sala se ha eliminado.'));
});
$('home').onclick=()=>{const n=S.players.filter(p=>game.online(p)).length;if(n)ask(t('¿Volver al inicio?'),(n===1?t('Hay 1 jugador conectado.'):t`Hay ${n} jugadores conectados.`)+' '+t('La partida queda en pausa y no se pierde nada: sigue cuando vuelvas a entrar como operador.'),t('Volver al inicio'),()=>goHome());else goHome()};
$('shuf').onclick=()=>ask(t('¿Generar cartones aleatorios?'),t('Se cambian los números de los 100 cartones. Los jugadores conservan sus números de cartón, pero con un contenido nuevo.'),t('Generar cartones'),async()=>{try{await op('shuffle');shufMsg=tm`Cartones nuevos generados.`}catch(e){fail(e)}draw()});
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(url);$('copy').textContent=t('Enlace copiado')}catch{$('copy').textContent=t('Cópialo a mano')}};
$('fresh').onclick=()=>ask(t('¿Nueva partida?'),t('Las 90 bolas vuelven al bombo y se borran las marcas de todos. Puedes mantener los cartones de cada jugador o dejarlos libres para que elijan otra vez.'),t('Mantener cartones'),()=>run('new',{drop:false}),t('Liberar cartones'),()=>run('new',{drop:true}));
$('wipe').onclick=()=>ask(t('¿Borrar el historial?'),t('No se puede deshacer.'),t('Borrar'),()=>run('wipe'));
for(const id of['ask','ed'])$(id).addEventListener('close',()=>draw());
screenTools();langHooks.push(()=>status());
store();const net=hostNet(game,status);status();
}
