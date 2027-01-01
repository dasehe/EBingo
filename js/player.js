function player(){
const room=location.hash.slice(1).toLowerCase(),TK='bingo-online-'+room;
const store={get:k=>{try{return localStorage.getItem(k)}catch{return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch{}}};
let token=store.get(TK)||'',S=null,marks={},sel=[],edit=false,note='',peek=0,pending=0,saving=false,timer=0;
const has=(c,n)=>(marks[c]||[]).includes(n);
const send=playerNet(room,()=>token,d=>{
 const before=S;S=d;setDeck(d.deck||0);const swapped=!!before&&(before.deck||0)!==(d.deck||0);
 // Solo se recuerda como «mi sala» aquella en la que ya se ha entrado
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
 autoMark();draw();
},st=>{net=st;if(st==='end'){forget(room);sayHome(t('El operador ha finalizado el juego.'));return}$('off').hidden=st==='ok';if(st!=='ok')offText()});
let cmsg='',net='';
function offText(){$('off').textContent=net==='none'?t('El operador no está conectado o el código no es correcto. Reintentando…'):net?t('Sin conexión con el operador. Reintentando…'):t('Conectando con el operador… Puede tardar unos segundos.')}
function react(a,b){
 if(b.game!==a.game||b.drawn.length!==a.drawn.length)cmsg='';
 if(b.game===a.game&&b.drawn.length>a.drawn.length){if($('voice').checked)speak(ballText(b.drawn[b.drawn.length-1]))}
 if((b.deck||0)!==(a.deck||0)){cmsg=tm`El operador ha generado cartones nuevos: mantienes tus números de cartón.`;note=tm`El operador ha generado cartones nuevos.`;buzz(200)}
 if(b.me.note&&b.me.note.k!==(a.me.note?a.me.note.k:0)){cmsg=b.me.note.text;buzz(200)}
 if(b.line&&!a.line){buzz(200);if($('voice').checked)speak(t`Han cantado línea. ${who(b.line.who)}`)}
 if(b.bingo&&!a.bingo){buzz([200,100,200,100,400]);party();if($('voice').checked)speak(t`Han cantado bingo. ${who(b.bingo.who)}`)}
}
function draw(){
 if(!S)return;const me=S.me,picking=me&&(edit||!me.cards.length);
 $('who').textContent=me?me.name:'';$('join').hidden=!!me;$('pick').hidden=!picking;$('play').hidden=!me||picking;
 if(picking){
  $('ptext').textContent=S.open?t('Elige de 1 a 6 cartones libres y pulsa Confirmar.'):t('La partida ya ha empezado. Podrás elegir cartones en la siguiente, o pide al operador que te asigne uno.');
  $('tiles').hidden=$('bar').hidden=!S.open;
  paintTiles($('tiles'),S.taken,sel,true);
  $('sum').textContent=note?tr(note):sel.length?t`${sel.length} de ${MAX}: ${sel.join(', ')}`:t('Ningún cartón elegido');
  $('ok').disabled=!sel.length;
  $('peek').replaceChildren(...(peek?[make('p',t`Cartón ${peek}`),grid(peek,n=>make('span',n))]:[]));
  return;
 }
 if(!me)return;
 const d=S.drawn,k=d.length;
 $('balls').replaceChildren(...(k?d.slice(-5).reverse().map((n,i)=>{const b=ball(n);if(!i)b.style.cssText+=';width:72px;height:72px;font-size:32px';return b}):[]),make('p',k?t`Bola ${k} de 90`:t('Esperando la primera bola')));
 const w=[S.line&&t`Línea: ${who(S.line.who)}, cartón ${who(S.line.card)}.`,S.bingo&&t`¡Bingo! ${who(S.bingo.who)}, cartón ${who(S.bingo.card)}.`].filter(Boolean).join(' ');
 $('news').hidden=!w;if($('news').textContent!==w)$('news').textContent=w;
 $('change').hidden=!S.open;
 $('calls').hidden=!k;
 for(const[id,kind,label]of[['cl','line',t('¡Línea!')],['cb','bingo',t('¡Bingo!')]]){$(id).disabled=!!me.call||!!(S[kind]&&S[kind].n!==k);$(id).textContent=me.call===kind?t('Comprobando…'):label}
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
  a.querySelector('p').textContent=full===3?t(t('¡Bingo!')):full===2?t`¡Dos líneas! · ${m} de 15`:full?t`¡Línea! · ${m} de 15`:t`${m} de 15`;
  a.classList.toggle('win',full===3);
  for(const b of a.querySelectorAll('[data-n]'))b.setAttribute('aria-pressed',has(c,+b.dataset.n));
 }
}
// Marcado automático: en cada cartón, justo los números que han salido
function autoMark(){
 if(!S||!S.me||!$('auto').checked)return;
 const m=Object.fromEntries(S.me.cards.map(c=>[c,CARDS[c-1].flat().filter(n=>S.drawn.includes(n))]));
 if(S.me.cards.every(c=>m[c].length===(marks[c]||[]).length&&m[c].every(n=>has(c,n))))return;
 marks=m;pending++;clearTimeout(timer);timer=setTimeout(push,250);
}
function mark(c,n){
 if($('auto').checked)return;
 const on=!has(c,n);
 for(const x of $('all').checked?S.me.cards:[c]){if(!CARDS[x-1].flat().includes(n))continue;const m=(marks[x]||[]).filter(v=>v!==n);marks={...marks,[x]:on?[...m,n]:m}}
 pending++;draw();clearTimeout(timer);timer=setTimeout(push,250);
}
async function push(){
 if(saving||!pending||!S.me)return;saving=true;const p=pending;
 try{await send('marks',{deck,game:S.game,marks});pending=Math.max(0,pending-p)}catch(e){if(e.known)pending=0}
 saving=false;if(pending)timer=setTimeout(push,1500);
}
tiles($('tiles'),c=>{note='';peek=c;if(sel.includes(c))sel=sel.filter(x=>x!==c);else if(sel.length<MAX)sel=[...sel,c].sort((a,b)=>a-b);else note=tm`Ya tienes 6, el máximo.`;draw()});
$('join').onsubmit=async e=>{e.preventDefault();try{const r=await send('join',{name:$('name').value});token=r.token;store.set(TK,token);store.set('bingo-online-name',$('name').value);$('jmsg').textContent=''}catch(x){$('jmsg').textContent=tr(errText(x))}};
$('ok').onclick=async()=>{try{await send('cards',{cards:sel});edit=false;note='';S.me.cards=sel.slice();draw();scrollTo(0,0)}catch(x){note=errText(x);draw()}};
$('quit').onclick=()=>confirmBox(t('¿Abandonar la sala?'),t('Tus cartones quedan libres y se pierden tus marcas.'),t('Abandonar sala'),async()=>{
 $('quit').disabled=true;clearTimeout(timer);pending=0;
 if(token)await Promise.race([send('leave',{}).catch(()=>{}),new Promise(r=>setTimeout(r,3000))]);
 forget(room);sayHome(t('Has abandonado la sala.'));
});
$('home').onclick=async()=>{clearTimeout(timer);await Promise.race([push(),new Promise(r=>setTimeout(r,800))]);goHome()};
$('change').onclick=()=>{edit=true;sel=S.me.cards.slice();peek=0;draw();scrollTo(0,0)};
for(const k of['all','auto','voice']){$(k).checked=store.get('bingo-online-'+k)==='1';$(k).onchange=()=>{store.set('bingo-online-'+k,$(k).checked?'1':'0');autoMark();if(k==='voice'&&$(k).checked)speak(t('Voz activada'));draw()}}
const call=kind=>async()=>{try{await send('call',{kind});cmsg=''}catch(x){cmsg=errText(x)}draw()};
$('cl').onclick=call('line');$('cb').onclick=call('bingo');
langHooks.push(()=>{if(net!=='ok')offText();draw()});
$('name').value=store.get('bingo-online-name')||'';
screenTools();
}
