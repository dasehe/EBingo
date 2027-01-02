function operator(money,room,peer,guided,solo){
let saved=null;try{saved=JSON.parse(localStorage.getItem('bingo-online-sala'))}catch{}
const game=new Game(saved,()=>{store();net.all()},money,room,guided,solo);
game.onBall=n=>say(ballText(n));game.onSave=()=>store();
let ackT=0;game.onAck=()=>{ackT=ackT||setTimeout(()=>{ackT=0;draw()},60)};
setInterval(()=>game.tick(),250);
let unsaved=false,lastTap=0;
const store=()=>{try{localStorage.setItem('bingo-online-sala',JSON.stringify(game.s));unsaved=false}catch{unsaved=true}};
const op=async(act,x)=>game.op(act,x);
let S=game.s,tab=game.started()||S.solo&&!S.money?'play':S.solo?'prizes':S.players.length?'people':'link',timer=0,busy=false,edId=0,pref={speed:5,voice:true};
try{pref={...pref,...JSON.parse(localStorage.getItem('bingo-online-pref'))}}catch{}
// A new room starts with the last theme used
if(!saved)game.s.theme=cleanTheme(pref.theme);
const paintTheme=themeEditor(()=>cleanTheme(game.s.theme),x=>{run('theme',x);pref.theme=game.s.theme;keep()});let themeKey='';
const keep=()=>{try{localStorage.setItem('bingo-online-pref',JSON.stringify(pref))}catch{}draw()};
let st='wait';
const url=location.href.split('#')[0]+'#'+game.s.room;
const status=x=>{if(x)st=x;if(x==='ok'&&!game.s.up){game.s.up=true;store()}$('off').hidden=st==='ok'&&!unsaved;$('off').classList.toggle('err',unsaved);if(!$('off').hidden)$('off').textContent=st==='ok'?t('Este navegador no deja guardar: no recargues la página o se perderá la partida.'):st==='busy'&&!game.s.up?t`El nombre «${game.s.room}» ya lo usa otra sala, o se está liberando. Reintentando… Si no cambia, crea la sala con otro nombre.`:st==='busy'?t('La sala está abierta en otra pestaña o se está liberando tras recargar. Reintentando…'):t('Conectando la sala… Todavía no pueden entrar jugadores nuevos.');draw()};
function fail(e){$('off').hidden=false;$('off').classList.add('err');$('off').textContent=e.known?tr(e.msg):t('No se ha podido hacer.')}
const run=(a,x)=>op(a,x).catch(fail);
function say(t){if(pref.voice)speak(t)}
function paintVoice(){
 const b=$('voice'),l=pref.voice?t('Voz activada'):t('Voz apagada');if(b.title===l)return;b.title=l;b.setAttribute('aria-label',l);b.classList.toggle('on',pref.voice);
 b.innerHTML=`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path fill="currentColor" d="M4 9h4l5-4v14l-5-4H4z"/><path d="${pref.voice?'M16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11':'M3 3l18 18'}"/></svg>`;
}
async function next(){
 if(busy||!S||S.pend||S.calls.length)return;if(S.drawn.length>89)return stop();busy=true;
 try{await op('draw')}catch(e){stop();fail(e)}busy=false;
}
// Manual: the big button draws. Automatic: it pauses and resumes. The mode is saved with the game; after a pause it waits for «Continuar»
function paintDraw(){
 const d=S.drawn.length,b=$('draw'),end=d>89||game.over()||S.pays.some(x=>!x.done);
 $('auto').disabled=end;b.disabled=end||!!S.pend&&!timer;$('auto').classList.toggle('on',!!S.auto);$('auto').setAttribute('aria-pressed',!!S.auto);
 b.textContent=d>89?t('No quedan bolas'):!game.started()?t('Empezar juego'):!S.auto?t('Sacar bola'):timer?t('Parar'):t('Continuar');
}
function stop(){clearInterval(timer);timer=0;draw()}
function start(){clearInterval(timer);timer=setInterval(next,pref.speed*1000);draw()}
const owner=c=>S.players.find(p=>p.cards.includes(c));
let qrFor='';
// Only what changes is rebuilt: otherwise a tap in the middle of a change is lost
const seen={};const redo=(id,key,fn)=>{key=LANG+JSON.stringify(key);if(seen[id]!==key){seen[id]=key;$(id).replaceChildren(...fn())}};
function draw(){
 S=game.s;const d=S.drawn,n=d[d.length-1],tk=LANG+JSON.stringify(S.theme);if(tk!==themeKey){themeKey=tk;applyTheme(S.theme);paintTheme()}
 for(const b of document.querySelectorAll('[data-tab]')){b.setAttribute('aria-selected',b.dataset.tab===tab);$(b.dataset.tab).hidden=b.dataset.tab!==tab}
 for(const id of['people','link'])document.querySelector(`[data-tab=${id}]`).hidden=!!S.solo;$('chkD').hidden=$('mPriceB').hidden=$('thT').hidden=!!S.solo;$('hand').hidden=!S.solo;
 $('who').textContent=S.solo?t('Solo el bombo'):t`Sala ${game.s.room}`;$('tp').textContent=t`Jugadores (${S.players.length})`;
 if($('big').dataset.n!==''+n){$('big').dataset.n=''+n;const b=ball(n);b.classList.add('big');$('big').replaceChildren(b)}
 $('big').classList.toggle('wait',!!S.pend);
 const live=S.players.filter(p=>p.cards.length&&game.online(p)),miss=game.missing(),over=game.over(),owed=S.pays.filter(x=>!x.done),z=game.prizes(),started=game.started();
 $('recv').textContent=!started||!live.length?'':miss.length?t`Esperando a: ${miss.map(p=>p.name).join(', ')}`:t`Bola recibida por ${live.length} de ${live.length}`;
 if(S.solo)paintHand();paintPrize(z,S.line,S.bingo);paintPays(owed);$('over').hidden=!over;if(timer&&(over||owed.length)){clearInterval(timer);timer=0}
 $('count').textContent=d.length?t`${d.length} de 90 bolas`:t('Bombo lleno: 90 bolas');$('last').replaceChildren(...d.slice(-5,-1).reverse().map(ball));
 redo('board',d,()=>Array.from({length:90},(_,i)=>{const e=make('div',i+1,'n'+(d.includes(i+1)?' hit':'')+(i+1===n?' now':''));e.style.setProperty('--c',COL[col(i+1)]);return e}));
 paintDraw();
 $('auto').textContent=t('Automático');$('speed').value=pref.speed;paintVoice();
 $('fresh').disabled=!!owed.length||!!S.pend||!!S.money&&!started;paintMoney(z,started);
 $('won').textContent=[[t('Línea'),S.line],[t('Bingo'),S.bingo]].filter(x=>x[1]).map(([k,w])=>t`${k}: ${who(w.who)}, cartón ${who(w.card)}, en la bola número ${w.n}.`).join(' ');
 $('solo').hidden=!!S.solo||S.players.length>1||started;
 if(qrFor!==url){qrFor=url;$('rid').textContent=game.s.room;$('url').textContent=url.replace(/^https?:\/\//,'');const q=qrcode(0,'M');q.addData(url);q.make();$('qr').innerHTML=q.createSvgTag({cellSize:4,margin:0,scalable:true})}
 $('shuf').disabled=$('add').disabled=$('edC').disabled=started;$('shufT').textContent=started?t('Con la partida empezada no se pueden añadir jugadores ni cambiar cartones.'):tr(shufMsg);
 const cs=S.players.reduce((x,p)=>x+p.cards.length,0);
 $('pn').textContent=cs===1?t`${S.players.length} de ${MAXP} jugadores, 1 cartón`:t`${S.players.length} de ${MAXP} jugadores, ${cs} cartones`;$('none').hidden=!!S.players.length;
 redo('list',S.players.map(p=>[p.id,p.name,p.cards,game.online(p),p.put,S.money&&S.money.price,started]),()=>S.players.map(p=>{
  const li=make('li'),box=make('div'),r=make('div',null,'row'),e=make('button',t('Editar')),q=make('button',t('Quitar'));
  box.append(make('strong',p.name),make('p',(p.cards.length?t`Cartones ${p.cards.join(', ')}`:t('Eligiendo cartones'))+' · '+(game.online(p)?t('conectado'):t('sin conexión'))));
  if(S.money&&p.cards.length){box.append(make('p',p.put?t`Pagado: ${cred(p.put)}`:t`Debe ${cred(p.cards.length*S.money.price)}`,p.put?'':'owe'));if(!started){const b=make('button',p.put?t('Anular pago'):t('Confirmar pago'),p.put?'':'red');b.onclick=()=>run('paid',{id:p.id,on:!p.put});r.append(b)}}
  e.onclick=()=>openEd(p);q.onclick=()=>ask(t`¿Quitar a ${p.name}?`,t('Sus cartones quedan libres y sus marcas se borran.')+(p.put&&!started?' '+t`Ha pagado ${cred(p.put)}: devuélveselo.`:''),t('Quitar'),()=>run('kick',{id:p.id}));r.append(e,q);li.append(box,r);return li}));
 // A call stops automatic drawing and closes the help, so it is checked before another ball is drawn
 if(S.calls.length){if(timer){clearInterval(timer);timer=0;paintDraw()}if($('info').open)$('info').close()}
 if(S.calls.length&&!S.pend&&!document.querySelector('dialog[open]')){const c=S.calls[0],p=S.players.find(x=>x.id===c.pid);if(p&&p.cards.includes(c.card)){buzz([200,100,200]);say(c.kind==='bingo'?t`${p.name} canta bingo`:t`${p.name} canta línea`);check(c.card,c)}else queueMicrotask(()=>run('reject',{id:c.pid}))}
 const sc=game.score();$('scoreBox').hidden=!sc.length;$('score').replaceChildren(...sc.map(x=>make('li',`${x.name}: ${x.bingo===1?t`1 bingo`:t`${x.bingo} bingos`}, ${x.line===1?t`1 línea`:t`${x.line} líneas`}`)));
 $('hnone').hidden=!!S.hist.length;$('wipe').hidden=!S.hist.length;
 const w=(k,x,no)=>x?!x.who?t`${k}: en la bola número ${x.n}`:t`${k}: ${who(x.who)}, en la bola número ${x.n}`:no;
 redo('hist',[S.game,S.hist.length],()=>S.hist.map(h=>{const li=make('li'),box=make('div');box.append(make('strong',new Date(h.at).toLocaleString(LOCALE(),{dateStyle:'medium',timeStyle:'short'})),make('p',`${t`${h.drawn.length} bolas`} · ${w(t('Línea'),h.line,t('sin línea'))} · ${w(t('Bingo'),h.bingo,t('sin bingo'))}`),...h.pays?[make('p',[t`Bolsa: ${cred(h.pot)}`,...h.pays.map(x=>x.name?`${x.name}, ${cred(x.amount)}`:x.kind==='bingo'?t`Bingo: ${cred(x.amount)}`:t`Línea: ${cred(x.amount)}`)].join(' · '))]:[],make('p',h.drawn.join(', ')));li.append(box);return li}));
}
function ask(title,p,y,fn,alt,altFn){stop();$('askT').textContent=title;$('askP').textContent=p;$('yes').textContent=y;$('yes').onclick=()=>{$('ask').close();fn()};$('alt').hidden=!alt;$('alt').textContent=alt||'';$('alt').onclick=()=>{$('ask').close();altFn()};$('ask').showModal()}
let shown=null,shufMsg='';
function check(c,call){
 clearInterval(timer);timer=0;shown=call||null;const d=S.drawn,p=owner(c),at=r=>Math.max(...r.map(n=>d.indexOf(n)+1)),rows=CARDS[c-1].filter(r=>r.every(n=>d.includes(n))),miss=CARDS[c-1].flat().filter(n=>!d.includes(n)).sort((a,b)=>a-b);
 const bingo=!miss.length,line=rows.length>0,when=bingo?at(CARDS[c-1].flat()):line?Math.min(...rows.map(at)):0;
 $('resT').textContent=bingo?t('Bingo correcto'):line?t('Línea correcta'):t('No hay línea ni bingo');
 if(call){const good=call.kind==='bingo'?bingo:line;$('resT').textContent=call.kind==='bingo'?good?t`${p.name} canta bingo: correcto`:t`${p.name} canta bingo: no lo tiene`:good?t`${p.name} canta línea: correcto`:t`${p.name} canta línea: no lo tiene`}
 $('resX').textContent=call?t('No dar premio'):t('Cerrar');
 $('resP').textContent=[p?t`Cartón ${c}, de ${p.name}.`:t`Cartón ${c}, sin asignar.`,(bingo||line)&&(when<d.length?t`Completado en la bola número ${when} (el ${d[when-1]}), hace ${d.length-when}.`:t`Completado en la bola número ${when} (el ${d[when-1]}), la última.`),!bingo&&(miss.length===1?t`Para bingo falta ${miss[0]}.`:t`Para bingo faltan ${miss.join(', ')}.`)].filter(Boolean).join(' ');
 $('resG').replaceChildren(grid(c,n=>make('span',n,d.includes(n)?'hit':'')));
 const free=k=>game.free(k)&&!game.over()&&!S.pend;$('giveL').hidden=!line||!p||!free('line')||!!(call&&call.kind==='bingo');$('giveB').hidden=!bingo||!p||!free('bingo')||!!(call&&call.kind==='line');
 const give=(k,text)=>()=>{shown=null;$('res').close();run(k,{card:c});if(k==='bingo')party();say(text())};
 $('giveL').onclick=give('line',()=>t`Han cantado línea. ${p.name}, en la bola número ${d.length}`);$('giveB').onclick=give('bingo',()=>t`Han cantado bingo. ${p.name}, en la bola número ${d.length}`);$('res').showModal();hold(call,c);queueMicrotask(draw);
}
// Who else calls or could call on this ball. The buttons wait 5 s from the first call, so nobody loses for being slower
let holdT=0;
function hold(call,c){
 clearInterval(holdT);
 const paint=()=>{
  if(!$('res').open)return clearInterval(holdT);
  const d=S.drawn,kind=call?call.kind:wins(c,d).bingo?'bingo':'line',more=S.calls.filter(x=>x!==call&&S.players.some(p=>p.id===x.pid)).map(x=>S.players.find(p=>p.id===x.pid).name),o=owner(c);
  const quiet=game.free(kind)&&wins(c,d)[kind]?S.players.filter(p=>p!==o&&!(S[kind]&&S[kind].ids.includes(p.id))&&!S.calls.some(x=>x.pid===p.id)&&p.cards.some(x=>wins(x,d)[kind])).map(p=>p.name):[];
  $('resO').textContent=[more.length&&t`También cantan: ${more.join(', ')}.`,quiet.length&&t`También lo tienen y no lo han cantado: ${quiet.join(', ')}.`].filter(Boolean).join(' ');
  const rest=call&&S.players.filter(p=>p.cards.length&&game.online(p)).length>1?Math.min(5,Math.ceil(((popts().win??5000)-(Date.now()-S.callAt))/1000)):0;
  for(const[id,x]of[['giveL',t('Dar línea')],['giveB',t('Dar bingo')]]){$(id).disabled=rest>0;$(id).textContent=rest>0?`${x} (${rest})`:x}
  if(!call&&!quiet.length)clearInterval(holdT);
 };
 holdT=setInterval(paint,250);paint();
}
// Ball draw only: award or undo each prize by hand
function paintHand(){
 for(const[id,k]of[['hLine','line'],['hBingo','bingo']]){const w=S[k],b=$(id);b.textContent=k==='line'?w?t('Anular línea'):t('Dar línea'):w?t('Anular bingo'):t('Dar bingo');b.disabled=!S.drawn.length||S.pays.some(x=>x.kind===k&&x.done)}
 $('handW').textContent=[[t('Línea'),S.line],[t('Bingo'),S.bingo]].filter(x=>x[1]).map(([k,w])=>w.who?t`${k}: ${who(w.who)}, en la bola número ${w.n}`:t`${k}: en la bola número ${w.n}`).join(' · ');
}
let winK='';
const byHand=k=>{
 if(S[k])return ask(k==='line'?t('¿Anular la línea?'):t('¿Anular el bingo?'),t('El premio vuelve a estar en juego.'),t('Anular'),()=>run('undo',{kind:k}));
 stop();winK=k;const z=game.prizes();$('winT').textContent=$('winOk').textContent=k==='line'?t('Dar línea'):t('Dar bingo');$('winP').textContent=z?t`Premio: ${cred(z[k])}`:'';$('winP').hidden=!z;$('winN').value='';$('win').showModal();
};
$('hLine').onclick=()=>byHand('line');$('hBingo').onclick=()=>byHand('bingo');$('winX').onclick=()=>$('win').close();
$('winF').onsubmit=e=>{
 e.preventDefault();const k=winK,names=$('winN').value;$('win').close();
 op('award',{kind:k,who:names}).then(()=>{if(k==='bingo')party();const{n:b,who:w}=S[k],n=who(w);say(k==='bingo'?n?t`Han cantado bingo. ${n}, en la bola número ${b}`:t`Han cantado bingo en la bola número ${b}`:n?t`Han cantado línea. ${n}, en la bola número ${b}`:t`Han cantado línea en la bola número ${b}`)}).catch(fail);
};
// Prizes to hand over: the game cannot go on until they are marked
function paintPays(owed){
 $('pays').hidden=!owed.length;
 redo('pays',owed,()=>owed.map(x=>{const r=make('div',null,'pay'),b=make('button',t('Marcar como entregado'),'red');r.append(make('p',!x.name?x.kind==='bingo'?t`Entrega ${cred(x.amount)} por el bingo.`:t`Entrega ${cred(x.amount)} por la línea.`:x.kind==='bingo'?t`Entrega ${cred(x.amount)} a ${x.name} por el bingo.`:t`Entrega ${cred(x.amount)} a ${x.name} por la línea.`),b);b.onclick=()=>run('pay',{id:x.id,kind:x.kind});return r}));
}
// Pot and split. The field being typed in is left alone; the other prize is calculated
function paintMoney(z,begun){
 const m=S.money,started=S.solo?!!(S.line||S.bingo):begun;$('tz').hidden=!m;if(!m)return; // ball draw only: open until the first prize
 const put=(id,v)=>{if(document.activeElement!==$(id))$(id).value=v;$(id).disabled=started},pct=m.mode==='pct',n=v=>plain(Math.round(v*100));
 $('bag').textContent=t`Bolsa: ${cred(z.pot)}`+(started||S.solo?'':' · '+t`Pagado por los jugadores: ${cred(game.bag())}`);
 put('mPrice',plain(m.price));$('bagB').disabled=started;if(game.bag())$('mPrice').disabled=true;
 $('mMode').value=m.mode;$('mMode').disabled=started;
 const own=pct?n(m.val):plain(m.val),rest=pct?n(100-m.val):plain(Math.max(0,z.pot-m.val));
 put('mLine',m.fix==='line'?own:rest);put('mBingo',m.fix==='line'?rest:own);
 $('mSum').textContent=t`Línea: ${cred(z.line)}`+' · '+t`Bingo: ${cred(z.bingo)}`;
 formMsg('mMsg',mErr?tr(mErr):z.ok?m.carry&&!begun?t`Incluye ${cred(m.carry)} de la partida anterior.`:'':t('El premio no puede superar la bolsa.'),!!mErr||!z.ok);
}
let mErr='';
const setMoney=q=>{try{mErr='';game.op('money',q)}catch(e){mErr=e.known?e.msg:tm`Escribe una cantidad válida.`;draw()}};
const prizeVal=v=>S.money.mode==='pct'?cents(v)/100:cents(v);
$('mPrice').oninput=e=>setMoney({price:cents(e.target.value)});
// Dialog to add or remove. What players have put in, now or in the previous game, is not touched
const paintBag=()=>{const m=S.money;$('bagT').textContent=t`Bolsa: ${cred(game.prizes().pot)}`;$('bagP').hidden=!!S.solo;$('bagP').textContent=t`Aportado por los jugadores: ${cred(game.bag()+m.carry)}. Esa parte no se puede quitar.`};
function moveBag(sign){
 const n=cents($('bagN').value),m=S.money,max=S.solo?m.extra:m.extra-m.carry;let err='';
 if(!(n>0))err=t('Escribe una cantidad válida.');
 else if(sign<0&&n>max)err=max?t`Puedes quitar como máximo ${cred(max)}.`:S.solo?t('La bolsa ya está vacía.'):t('No hay nada que puedas quitar: toda la bolsa es de los jugadores.');
 else try{game.op('money',{extra:m.extra+sign*n});$('bagD').close()}catch(e){err=tr(errText(e))}
 formMsg('bagM',err,true,'bagN');
}
$('bagB').onclick=()=>{$('bagN').value='';formMsg('bagM','');paintBag();$('bagD').showModal()};$('bagX').onclick=()=>$('bagD').close();
$('bagF').onsubmit=e=>{e.preventDefault();moveBag(1)};$('bagQ').onclick=()=>moveBag(-1);
$('mLine').oninput=e=>setMoney({fix:'line',val:prizeVal(e.target.value)});$('mBingo').oninput=e=>setMoney({fix:'bingo',val:prizeVal(e.target.value)});
// Switching between % and credits keeps the split
$('mMode').onchange=e=>{const z=game.prizes(),m=S.money,mode=e.target.value,now=m.fix==='line'?z.line:z.bingo;setMoney({mode,val:mode==='pct'?z.pot?Math.round(now/z.pot*1e4)/100:20:now})};
for(const id of['mPrice','mLine','mBingo'])$(id).onblur=()=>{mErr='';setTimeout(draw)};
function openEd(p){edId=p?p.id:0;$('edT').textContent=p?t('Editar jugador'):t('Añadir jugador');$('edN').value=p?p.name:'';$('edC').value=p?p.cards.join(', '):'';formMsg('edM','');$('ed').showModal()}
$('edF').onsubmit=async e=>{e.preventDefault();const v=$('edC').value.trim(),cards=v?v.split(/[\s,;.]+/).filter(Boolean).map(Number):[];try{await op('set',{id:edId,name:$('edN').value,cards});$('ed').close()}catch(x){const m=errText(x);formMsg('edM',tr(m),true,/nombre|llamado/.test(m[0])?'edN':/cart|ya es de/i.test(m[0])?'edC':'')}};
$('edX').onclick=()=>$('ed').close();$('resX').onclick=()=>{const c=shown;shown=null;$('res').close();if(c)run('reject',{id:c.pid})};$('res').oncancel=e=>{if(shown)e.preventDefault()};$('no').onclick=()=>$('ask').close();$('add').onclick=()=>openEd();
document.querySelector('nav').onclick=e=>{if(e.target.dataset.tab){tab=e.target.dataset.tab;draw()}};
$('chk').onsubmit=e=>{e.preventDefault();const c=+$('cnum').value;if(!S)return;if(Number.isInteger(c)&&c>0&&c<=TOTAL){$('cnum').value='';$('cnum').removeAttribute('aria-invalid');$('cnum').blur();check(c)}else{$('cnum').value='';$('cnum').placeholder=t`Del 1 al ${TOTAL}`;$('cnum').setAttribute('aria-invalid','true')}};
// The first ball starts the game: it is confirmed first, also with automatic drawing
function begin(go){
 if(S.drawn.length)return go();
 if(S.solo&&(!S.money||game.prizes().ok)){
  const z=game.prizes();return ask(t('¿Empezar el juego?'),[t('Sale la primera bola.'),z&&(z.pot?t`Bolsa de ${cred(z.pot)}: ${cred(z.line)} para la línea y ${cred(z.bingo)} para el bingo.`:t('La bolsa está vacía. Puedes añadir créditos en «Premios», también durante la partida.'))].filter(Boolean).join(' '),t('Empezar juego'),go);
 }
 if(S.money){
  const u=game.unpaid(),z=game.prizes(),go2=()=>{tab=u.length?'people':'prizes';draw()};
  if(u.length||!z.ok||!z.pot)return ask(t('Todavía no se puede empezar'),u.length?t`Falta confirmar el pago de: ${u.map(p=>p.name).join(', ')}.`:z.ok?t('La bolsa está vacía: todavía no ha pagado nadie.'):t('El premio no puede superar la bolsa.'),u.length?t('Ver jugadores'):t('Ver premios'),go2);
 }
 const names=l=>l.map(p=>p.name).join(', '),none=S.players.filter(p=>!p.cards.length),off=S.players.filter(p=>p.cards.length&&!game.online(p)),n=S.players.length;
 const some=none.length||off.length,head=!n?t('Todavía no ha entrado ningún jugador.'):n===1?some?t('Hay 1 jugador.'):t('Hay 1 jugador, con cartón y conectado.'):some?t`Hay ${n} jugadores.`:t`Hay ${n} jugadores, todos con cartón y conectados.`;
 ask(t('¿Están listos todos los jugadores?'),[head,none.length&&t`Sin cartón: ${names(none)}.`,off.length&&t`Sin conexión: ${names(off)}.`,t('Al empezar sale la primera bola y los jugadores ya no pueden cambiar sus cartones.'),S.money&&t`Bolsa de ${cred(game.prizes().pot)}: ${cred(game.prizes().line)} para la línea y ${cred(game.prizes().bingo)} para el bingo.`].filter(Boolean).join(' '),t('Empezar juego'),go);
}
// An accidental double tap does not draw two balls
$('draw').onclick=()=>{const now=Date.now();if(now-lastTap<(popts().tap??350))return;lastTap=now;if(timer)return stop();begin(()=>{if(S.auto)start();next()})};
// Before the first ball it only chooses the mode; during the game it also starts or stops drawing
$('auto').onclick=()=>{game.s.auto=!S.auto;store();if(!S.auto)return stop();if(game.started()){start();next()}else draw()};
$('speed').onchange=e=>{pref.speed=+e.target.value;keep();if(timer)start()};$('voice').onclick=()=>{pref.voice=!pref.voice;if(!pref.voice)try{speechSynthesis.cancel()}catch{}keep()};
$('share').hidden=!navigator.share;$('share').onclick=()=>navigator.share({title:'EBingo',text:t`Entra a la partida de bingo. Sala: ${game.s.room}`,url}).catch(()=>{});
// Leaving deletes nothing: the room stays saved and is resumed from the home page
$('quit').onclick=()=>ask(t('¿Eliminar la sala y finalizar el juego?'),S.solo?t('Se borran la partida y el historial. No se puede deshacer.'):t('Se borran la partida, los jugadores, el historial y el marcador, y los jugadores salen de la sala. No se puede deshacer.'),t('Eliminar sala'),async()=>{
 $('quit').disabled=true;await net.end();dropRoom();sayHome(t('Juego finalizado. La sala se ha eliminado.'));
});
$('home').onclick=()=>{const n=S.players.filter(p=>game.online(p)).length;if(n)ask(t('¿Volver al inicio?'),(n===1?t('Hay 1 jugador conectado.'):t`Hay ${n} jugadores conectados.`)+' '+t('La partida queda en pausa y no se pierde nada: sigue cuando vuelvas a entrar como administrador del juego.'),t('Volver al inicio'),()=>goHome());else goHome()};
$('shuf').onclick=()=>ask(t('¿Generar cartones aleatorios?'),t('Se cambian los números de todos los cartones. Los jugadores conservan sus números de cartón, pero con un contenido nuevo.'),t('Generar cartones'),async()=>{try{await op('shuffle');shufMsg=tm`Cartones nuevos generados.`}catch(e){fail(e)}draw()});
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(url);$('copy').textContent=t('Enlace copiado')}catch{$('copy').textContent=t('Cópialo a mano')}};
// With credits left to award, ask first what to do with them
$('again').onclick=()=>$('fresh').click();
$('fresh').onclick=()=>{const x=game.left();if(x)ask(t`Quedan ${cred(x)} sin repartir`,t('Pueden pasar a la bolsa de la siguiente partida, o los devuelves tú a los jugadores.'),t('Pasar a la siguiente'),()=>again(false),t('Devolver'),()=>again(true));else again(false)};
const again=back=>S.solo?ask(t('¿Nueva partida?'),t('Las 90 bolas vuelven al bombo.'),t('Nueva partida'),()=>run('new',{back})):ask(t('¿Nueva partida?'),t('Las 90 bolas vuelven al bombo y se borran las marcas de todos. Puedes mantener los cartones de cada jugador o dejarlos libres para que elijan otra vez.')+(S.money?' '+t('Cada jugador tendrá que volver a pagar sus cartones.'):''),t('Mantener cartones'),()=>run('new',{drop:false,back}),t('Liberar cartones'),()=>run('new',{drop:true,back}));
$('wipe').onclick=()=>ask(t('¿Borrar el historial?'),t('No se puede deshacer.'),t('Borrar'),()=>run('wipe'));
for(const id of['ask','ed','bagD','win'])$(id).addEventListener('close',()=>draw());
infoFor(S.solo?'solo':'op',!!S.money);screenTools();langHooks.push(()=>status());
store();const net=S.solo?{all:()=>status(),end:async()=>{}}:hostNet(game,status,peer);status(S.solo?'ok':'');
}
