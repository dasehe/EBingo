function player(){
const room=roomOf(location.hash),TK=keyOf(room);
const store={get:k=>{try{return localStorage.getItem(k)}catch{return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch{}}};
let token=store.get(TK)||'',S=null,marks={},sel=[],edit=false,note='',peek=0,pending=0,saving=false,timer=0;
// Last theme of this room, to avoid showing other colours while connecting
let themeKey='';const dress=x=>{const k=JSON.stringify(x);if(k===themeKey)return;themeKey=k;applyTheme(x);store.set('bingo-online-vista',JSON.stringify({room,theme:x}))};
try{const v=JSON.parse(store.get('bingo-online-vista'));if(v&&v.room===room)dress(cleanTheme(v.theme))}catch{}
// Automatic marking: only if the room allows guided mode. The player's choice is kept for other rooms
const autoOn=()=>!!S&&S.guided!==false&&$('auto').checked;
const has=(c,n)=>(marks[c]||[]).includes(n);
const send=playerNet(room,()=>token,d=>{
 // If the host still has an older version open, these fields are missing
 const late=k=>!d[k]||d[k].n===d.drawn.length;d={calls:[],log:[],pays:[],free:{line:late('line'),bingo:late('bingo')},pend:0,got:true,...d};
 d.taken={};for(const[n,cs]of d.own||[])for(const c of cs)d.taken[c]=n;
 dress(cleanTheme(d.theme));const before=S;S=d;infoFor('player',!!d.money);setDeck(d.deck||0);const swapped=!!before&&(before.deck||0)!==(d.deck||0);
 // Only a room already joined is remembered as «my room»
 if(d.me)mem.set('bingo-online-ultima',room);else if(d.gone&&token){token='';forget(room)}
 if(!d.me){edit=false;sel=[];marks={};pending=0}
 else{
  if(!before||!before.me||before.game!==d.game||swapped){marks=d.me.marks;pending=0}
  else if(!pending)marks=d.me.marks;
  if(!before||!before.me)sel=d.me.cards.slice();
  const lost=sel.filter(c=>d.taken[c]&&!d.me.cards.includes(c));
  if(lost.length){sel=sel.filter(c=>!lost.includes(c));note=tm`El ${lost.join(', ')} lo acaba de coger otra persona.`}
  if(!d.open){edit=false;sel=d.me.cards.slice()}
 }
 if(before&&before.me&&d.me)react(before,d);
 if(before&&before.me&&d.calls.length>before.calls.length)buzz(120);
 // Tells the host that the current ball has arrived
 const k=d.drawn.length+(d.pend?1:0);
 if(d.pend&&!(before&&before.pend))setTimeout(draw,750);if(d.pend!==(before?before.pend:0))pendAt=Date.now();
 if(d.me&&d.me.cards.length&&k&&!d.got&&!acking){acking=true;send('got',{k}).catch(()=>{}).then(()=>{acking=false})}
 autoMark();draw();
},st=>{net=st;if(st==='end'){forget(room);sayHome(t('El administrador del juego ha finalizado el juego.'));return}$('off').hidden=st==='ok';if(st!=='ok')offText()});
let cmsg='',net='',acking=false,pendAt=0;
function offText(){$('off').textContent=net==='none'?t('El administrador del juego no está conectado o el ID no es correcto. Reintentando…'):net?t('Sin conexión con el administrador del juego. Reintentando…'):t('Conectando con el administrador del juego… Puede tardar unos segundos.')}
function react(a,b){
 if(b.game!==a.game||b.drawn.length!==a.drawn.length)cmsg='';
 if(b.game===a.game&&b.drawn.length>a.drawn.length){if($('voice').checked)speak(ballText(b.drawn[b.drawn.length-1]))}
 if((b.deck||0)!==(a.deck||0)){cmsg=tm`El administrador del juego ha generado cartones nuevos: mantienes tus números de cartón.`;note=tm`El administrador del juego ha generado cartones nuevos.`;buzz(200)}
 if(b.me.note&&b.me.note.k!==(a.me.note?a.me.note.k:0)){cmsg=b.me.note.text;buzz(200)}
 const calm=$('quiet').checked;
 if(b.line&&!a.line){if(!calm)buzz(200);if($('voice').checked)speak(t`Han cantado línea. ${who(b.line.who)}, en la bola número ${b.line.n}`)}
 if(b.bingo&&!a.bingo){if(!calm){buzz([200,100,200,100,400]);party()}if($('voice').checked)speak(t`Han cantado bingo. ${who(b.bingo.who)}, en la bola número ${b.bingo.n}`)}
}
function draw(){
 if(!S)return;for(const e of document.querySelectorAll('.guide'))e.hidden=S.guided===false;$('noGuide').hidden=S.guided!==false;
 // Automatic marking already covers every card, so the other option is not needed
 $('all').closest('label').hidden=autoOn();const me=S.me,picking=me&&(edit||!me.cards.length);
 $('who').textContent=me?me.name:'';$('join').hidden=!!me;$('pick').hidden=!picking;$('play').hidden=!me||picking;
 const on=!S.open,z=S.money;if(me)paintPrize(z,S.line,S.bingo);
 toast('prize',me&&z&&z.pot,[S.game,on,!!S.line,!!S.bingo]);
 if(!me||picking)for(const k of['purse','win','news'])toast(k,false);
 if(picking){
  $('ptext').textContent=S.open?t('Elige de 1 a 5 cartones libres y pulsa Confirmar.'):t('La partida ya ha empezado. Podrás elegir cartones en la siguiente.');
  placeToasts();
  $('tiles').hidden=$('bar').hidden=!S.open;
  paintTiles($('tiles'),S.taken,sel,true);
  $('sum').classList.toggle('err',!!note&&!/generado/.test(note[0]));$('sum').textContent=note?tr(note):sel.length?t`${sel.length} de ${MAX}: ${sel.join(', ')}`+(S.money?' · '+cred(sel.length*S.money.price):''):t('Ningún cartón elegido');
  $('ok').disabled=!sel.length;
  $('peek').replaceChildren(...(peek?[make('p',t`Cartón ${peek}`),grid(peek,n=>make('span',n))]:[]));
  return;
 }
 if(!me)return placeToasts();
 const d=S.drawn,k=d.length;
 $('balls').replaceChildren(...(k?d.slice(-5).reverse().map((n,i)=>{const b=ball(n);if(!i)b.style.cssText+=';width:72px;height:72px;font-size:32px';return b}):[]),make('p',S.pend&&Date.now()-pendAt>700?t`Llega la bola ${k+1}: se verá cuando la tengan todos`:k?t`Bola ${k} de 90`:t('Esperando la primera bola')));
 const w=[S.line&&t`Línea: ${who(S.line.who)}, cartón ${who(S.line.card)}, en la bola número ${S.line.n}.`,S.bingo&&t`¡Bingo! ${who(S.bingo.who)}, cartón ${who(S.bingo.card)}, en la bola número ${S.bingo.n}.`].filter(Boolean).join(' ');
 const pay=x=>x.done?x.kind==='bingo'?t`${x.name} ha recibido ${cred(x.amount)} por el bingo.`:t`${x.name} ha recibido ${cred(x.amount)} por la línea.`:x.kind==='bingo'?t`${x.name} debe recibir ${cred(x.amount)} por el bingo.`:t`${x.name} debe recibir ${cred(x.amount)} por la línea.`;
 const got=S.pays.filter(x=>x.done),owed=S.pays.filter(x=>!x.done);
 toast('win',w,[S.game,S.line,S.bingo,got],false,[w,...got.map(pay)]);
 // Calls under review, their outcomes and prizes to hand over: everyone sees them, even with notifications off
 const feed=[S.over&&t('Juego terminado: no quedan premios. Espera a que el administrador del juego prepare otra partida.'),
  ...S.calls.length>4?[t`Cantan ${S.calls.length} jugadores. El administrador del juego los está revisando.`]:S.calls.map(c=>c.kind==='bingo'?t`${c.name} canta bingo. El administrador del juego lo está revisando.`:t`${c.name} canta línea. El administrador del juego lo está revisando.`),
  S.calls.length&&!me.call&&t('Si tú también lo tienes, cántalo ahora.'),
  ...S.log.map(c=>c.kind==='bingo'?c.ok?t`Bingo de ${c.name}, cartón ${c.card}: correcto.`:t`Bingo de ${c.name}, cartón ${c.card}: no concedido.`:c.ok?t`Línea de ${c.name}, cartón ${c.card}: correcta.`:t`Línea de ${c.name}, cartón ${c.card}: no concedida.`),
  ...owed.map(pay)].filter(Boolean);
 toast('news',feed.length,[S.game,S.over,S.calls,S.log,owed],true,feed);
 const cost=S.money?me.put||me.cards.length*S.money.price:0;toast('purse',cost,[S.game,cost,!!me.put],!me.put);
 if(cost)$('purse').textContent=me.put?t`Tu bolsa: ${cred(cost)}. Pago confirmado.`:t`Tu bolsa: ${cred(cost)}. Págaselo al administrador del juego para poder empezar.`;
 placeToasts();
 $('change').hidden=!S.open||!!me.put;
 $('calls').hidden=!k||S.over;
 for(const[id,kind,label]of[['cl','line',t('¡Línea!')],['cb','bingo',t('¡Bingo!')]]){$(id).disabled=!!me.call||!S.free[kind];$(id).textContent=me.call===kind?t('Comprobando…'):label}
 const hot=paintHint();
 const cm=tr(cmsg);if($('cmsg').textContent!==cm)$('cmsg').textContent=cm;
 const key=LANG+deck+':'+me.cards.join();
 if($('cards').dataset.key!==key){
  $('cards').dataset.key=key;
  $('cards').replaceChildren(...me.cards.map(c=>{
   const a=make('article'),top=make('div',null,'bar');top.append(make('h2',t`Cartón ${c}`),make('p',''));
   a.dataset.c=c;a.append(top,grid(c,n=>{const b=make('button',n);b.dataset.n=n;b.onclick=()=>mark(c,n);return b}));return a}));
 }
 for(const a of $('cards').children){
  const c=+a.dataset.c,full=CARDS[c-1].filter(r=>r.every(n=>has(c,n))).length,m=(marks[c]||[]).length;
  a.querySelector('p').textContent=full===3?t('¡Bingo!'):full===2?t`¡Dos líneas! · ${m} de 15`:full?t`¡Línea! · ${m} de 15`:t`${m} de 15`;
  a.classList.toggle('win',full===3);a.classList.toggle('hot',hot.includes(c));
  for(const b of a.querySelectorAll('[data-n]'))b.setAttribute('aria-pressed',has(c,+b.dataset.n));
 }
}
// Guided mode: highlights the button when the player has the prize with the balls drawn, marked or not
let hinted='';
function paintHint(){
 const me=S.me,on=S.guided!==false&&$('hint').checked&&!S.over&&!me.call;
 const have=kind=>on&&S.free[kind]&&!(S[kind]&&S[kind].who.split(AND).includes(me.name))?me.cards.filter(c=>wins(c,S.drawn)[kind]):[];
 const line=have('line'),bingo=have('bingo'),key=S.game+':'+line.length+':'+bingo.length;
 $('cl').classList.toggle('hot',!!line.length);$('cb').classList.toggle('hot',!!bingo.length);
 const text=bingo.length?t`¡Tienes bingo en el cartón ${bingo.join(', ')}! Pulsa «¡Bingo!».`:line.length?t`¡Tienes línea en el cartón ${line.join(', ')}! Pulsa «¡Línea!».`:'';
 if($('hintM').textContent!==text)$('hintM').textContent=text;
 if(text&&key!==hinted)buzz([120,80,120]);hinted=text?key:'';
 return bingo.length?bingo:line;
}
// Notices closed with ✕. A closed one only returns if what it reports changes (key) or on tapping «Ver avisos»
const closed={},forced=new Set();
function toast(id,has,key,important,lines){
 const e=$('t-'+id);key=JSON.stringify(key);
 if(lines&&$(id).dataset.k!==lines.join('|')){$(id).dataset.k=lines.join('|');$(id).replaceChildren(...lines.map(x=>make('p',x)))}
 e.dataset.on=has?'1':'';e.hidden=!has||!forced.has(id)&&(closed[id]===key||$('quiet').checked&&!important);
 e.querySelector('.x').onclick=()=>{closed[id]=key;forced.delete(id);e.hidden=true;placeToasts()};
}
// Above the card selection bar, with room at the end of the page so that they cover nothing
function placeToasts(){
 const off=[...$('toasts').children].filter(e=>e.dataset.on&&e.hidden).length;
 $('notes').hidden=!off;$('notes').textContent=t`Ver avisos (${off})`;
 $('hideAll').hidden=document.querySelectorAll('.toast:not([hidden])').length<2;
 $('toasts').style.bottom=($('pick').hidden||$('bar').hidden?0:$('bar').offsetHeight)+'px';
 document.body.style.paddingBottom=$('toasts').offsetHeight+'px';
}
$('hideAll').onclick=()=>{for(const x of document.querySelectorAll('.toast:not([hidden]) .x'))x.click()};
$('notes').onclick=()=>{for(const e of $('toasts').children)if(e.dataset.on)forced.add(e.id.slice(2));draw()};
// Automatic marking: on each card, exactly the numbers drawn
function autoMark(){
 if(!S||!S.me||!autoOn())return;
 const m=Object.fromEntries(S.me.cards.map(c=>[c,CARDS[c-1].flat().filter(n=>S.drawn.includes(n))]));
 if(S.me.cards.every(c=>m[c].length===(marks[c]||[]).length&&m[c].every(n=>has(c,n))))return;
 marks=m;pending++;clearTimeout(timer);timer=setTimeout(push,250);
}
function mark(c,n){
 if(autoOn()||S.over)return;
 const on=!has(c,n);
 for(const x of $('all').checked?S.me.cards:[c]){if(!CARDS[x-1].flat().includes(n))continue;const m=(marks[x]||[]).filter(v=>v!==n);marks={...marks,[x]:on?[...m,n]:m}}
 pending++;draw();clearTimeout(timer);timer=setTimeout(push,250);
}
async function push(){
 if(saving||!pending||!S.me)return;saving=true;const p=pending;
 try{await send('marks',{deck,game:S.game,marks});pending=Math.max(0,pending-p)}catch(e){if(e.known)pending=0}
 saving=false;if(pending)timer=setTimeout(push,1500);
}
tiles($('tiles'),c=>{note='';peek=c;if(sel.includes(c))sel=sel.filter(x=>x!==c);else if(sel.length<MAX)sel=[...sel,c].sort((a,b)=>a-b);else note=tm`Ya tienes ${MAX}, el máximo.`;draw()});
$('join').onsubmit=async e=>{e.preventDefault();try{const r=await send('join',{name:$('name').value});token=r.token;store.set(TK,token);store.set('bingo-online-name',$('name').value);formMsg('jmsg','')}catch(x){formMsg('jmsg',tr(errText(x)),true,'name')}};
$('ok').onclick=async()=>{try{await send('cards',{cards:sel});edit=false;note='';S.me.cards=sel.slice();draw();scrollTo(0,0)}catch(x){note=errText(x);draw()}};
$('quit').onclick=()=>confirmBox(t('¿Abandonar la sala?'),S&&S.me&&S.me.put?t('Tu pago está confirmado: seguirás en la lista del administrador del juego hasta que te quite. Habla con él si te tiene que devolver los créditos.'):t('Tus cartones quedan libres y se pierden tus marcas.'),t('Abandonar sala'),async()=>{
 $('quit').disabled=true;clearTimeout(timer);pending=0;
 if(token)await Promise.race([send('leave',{}).catch(()=>{}),new Promise(r=>setTimeout(r,3000))]);
 forget(room);sayHome(t('Has abandonado la sala.'));
});
$('home').onclick=async()=>{clearTimeout(timer);await Promise.race([push(),new Promise(r=>setTimeout(r,800))]);goHome()};
$('change').onclick=()=>{edit=true;sel=S.me.cards.slice();peek=0;draw();scrollTo(0,0)};
for(const k of['all','auto','hint','voice','quiet']){$(k).checked=store.get('bingo-online-'+k)==='1';$(k).onchange=()=>{store.set('bingo-online-'+k,$(k).checked?'1':'0');if(k==='quiet')forced.clear();autoMark();if(k==='voice'&&$(k).checked)speak(t('Voz activada'));draw()}}
const call=kind=>async()=>{try{await send('call',{kind});cmsg=''}catch(x){cmsg=errText(x)}draw()};
$('cl').onclick=call('line');$('cb').onclick=call('bingo');
langHooks.push(()=>{if(net!=='ok')offText();draw()});
$('name').value=store.get('bingo-online-name')||'';
screenTools();
}
