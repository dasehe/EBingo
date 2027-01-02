// The game, in the host's browser. Nothing here trusts what players send.
const MAXP=50;
// Notices travel untranslated (tm): each browser shows them in its own language
class Bad extends Error{constructor(m){super(tr(m));this.msg=m;this.known=true}}
const bad=m=>{throw new Bad(m)};
const rnd=n=>{const a=new Uint32Array(1),m=Math.floor(2**32/n)*n;do crypto.getRandomValues(a);while(a[0]>=m);return a[0]%n};
const code=n=>Array.from({length:n},()=>'abcdefghjkmnpqrstuvwxyz23456789'[rnd(31)]).join('');
// What a card has completed with the balls called
const wins=(c,drawn)=>{const r=CARDS[c-1].map(f=>f.every(n=>drawn.includes(n)));return{line:r.some(Boolean),bingo:r.every(Boolean)}};
class Game{
 // onBall(n): the ball is now shown to everyone. onAck(): someone has confirmed receiving it
 constructor(saved,onChange,money,room,guided,solo){
  // solo: ball draw only, for printed cards. No players join: the host awards the prizes and runs the pot by hand
  // pend: ball drawn but not shown yet. log: outcome of the calls on this ball. pays: prizes to hand over
  this.s={calls:[],log:[],pays:[],pend:null,callAt:0,money:money||null,guided:guided!==false,solo:!!solo,...saved||{room:room||code(8),game:1,next:1,at:0,drawn:[],line:null,bingo:null,hist:[],players:[]}};
  setDeck(this.s.deck||0);
  this.seen=new Map();this.acks=new Set();this.onChange=onChange;this.onBall=this.onAck=this.onSave=()=>{};
 }
 online(p){return Date.now()-(this.seen.get(p.id)||0)<15000}
 started(){return!!(this.s.drawn.length||this.s.pend)}
 // Who has yet to confirm the current ball. Only connected players with a card count
 missing(){return this.s.players.filter(p=>p.cards.length&&this.online(p)&&!this.acks.has(p.id))}
 // Shown to everyone at once when all have it; if someone does not answer within 6 s, stop waiting
 tick(){const p=this.s.pend;if(p&&(!this.missing().length||Date.now()-p.at>6000||Date.now()<p.at))this.reveal()}
 reveal(){const s=this.s,n=s.pend.n;s.pend=null;s.drawn.push(n);s.log=[];s.callAt=s.calls.length?Date.now():0;this.onChange();this.onBall(n)}
 // A prize accepts ties on its own ball until it is handed over
 free(k){const s=this.s;return!s[k]||s[k].n===s.drawn.length&&!s.pays.some(x=>x.kind===k&&x.done)}
 over(){const s=this.s;return!!(s.line&&s.bingo&&!s.calls.length&&!s.pays.some(x=>!x.done))}
 // Credits, always in hundredths. At the start, the pot and the prizes are frozen in money.fixed
 bag(){return this.s.players.reduce((x,p)=>x+(p.put||0),0)}
 prizes(){
  const m=this.s.money;if(!m)return null;if(m.fixed)return{...m.fixed,ok:true};
  const pot=this.bag()+m.extra,a=m.mode==='pct'?Math.round(pot*m.val/100):m.val,x=Math.min(a,pot);
  return{pot,line:m.fix==='line'?x:pot-x,bingo:m.fix==='line'?pot-x:x,ok:a<=pot};
 }
 left(){const m=this.s.money;return m&&m.fixed?m.fixed.pot-this.s.pays.reduce((x,p)=>x+(p.done?p.amount:0),0):0}
 unpaid(){return this.s.money?this.s.players.filter(p=>p.cards.length&&!p.put):[]}
 // Splits evenly between the winners; leftover hundredths go to the first ones
 split(k){
  const s=this.s,w=s[k];if(!s.money)return;
  const total=s.money.fixed[k],q=w.ids.length,names=w.who.split(AND);
  s.pays=[...s.pays.filter(x=>x.kind!==k),...w.ids.map((id,i)=>({id,kind:k,name:names[i],amount:Math.floor(total/q)+(i<total%q?1:0),done:false})).filter(x=>x.amount)];
 }
 note(name,kind,card,ok){this.s.log=[...this.s.log,{name,kind,card,ok}].slice(-12)}
 owner(c){return this.s.players.find(p=>p.cards.includes(c))}
 named(n){return this.s.players.find(p=>p.name.toLocaleLowerCase('es')===n.toLocaleLowerCase('es'))}
 name(v){const n=String(v??'').replace(/[\u0000-\u001f\s]+/g,' ').trim().slice(0,20);return n||bad(tm`Escribe un nombre.`)}
 add(name){
  if(this.s.players.length>=MAXP)bad(tm`La sala está completa: ${MAXP} jugadores.`);
  const p={id:this.s.next++,token:code(24),name,cards:[],marks:{}};this.s.players.push(p);return p;
 }
 cards(list,p,min){
  if(!Array.isArray(list))bad(tm`Faltan los cartones.`);
  const s=[...new Set(list.slice(0,TOTAL))];
  for(const c of s){
   if(!Number.isInteger(c)||c<1||c>TOTAL)bad(tm`Los cartones van del 1 al ${TOTAL}.`);
   const o=this.owner(c);if(o&&o!==p)bad(tm`El ${c} ya es de ${o.name}.`);
  }
  if(s.length<min||s.length>MAX)bad(tm`Elige de 1 a ${MAX} cartones.`);
  return s.sort((a,b)=>a-b);
 }
 setCards(p,cs){p.marks=Object.fromEntries(cs.filter(c=>p.marks[c]).map(c=>[c,p.marks[c]]));p.cards=cs}
 // Requests from a player
 player(act,q){
  const s=this.s;
  if(act==='join'){
   // If they had already joined (double tap or lost reply), they are still the same player
   const me=q.token&&s.players.find(x=>x.token===q.token);if(me)return{token:me.token};
   const n=this.name(q.name);let p=this.named(n);
   if(p&&this.online(p))bad(tm`Ya hay alguien conectado como ${p.name}. Elige otro nombre.`);
   p=p||this.add(n);this.seen.set(p.id,Date.now());this.onChange();return{token:p.token};
  }
  const p=s.players.find(x=>x.token===q.token)||bad(tm`El administrador del juego te ha quitado de la partida.`);
  this.seen.set(p.id,Date.now());
  // Already has the current ball. It does not change the game, so it is neither saved nor re-sent
  if(act==='got'){if(q.k===s.drawn.length+(s.pend?1:0)){this.acks.add(p.id);if(s.pend)this.tick();this.onAck()}return{ok:true}}
  // Leaving: their cards are released. If they have paid, they stay listed until the host removes them
  if(act==='leave'){if(p.put){this.seen.delete(p.id);this.onChange();return{ok:true}}this.op('kick',{id:p.id});return{ok:true}}
  if(act==='cards'){
   if(this.started())bad(tm`La partida ya ha empezado: no se pueden cambiar los cartones.`);
   if(p.put)bad(tm`Tu pago ya está confirmado. Para cambiar de cartones, pide al administrador del juego que lo anule.`);
   this.setCards(p,this.cards(q.cards,p,1));
  }else if(act==='marks'){
   if((q.deck||0)!==(s.deck||0))bad(tm`Los cartones han cambiado.`);
   if(q.game!==s.game)bad(tm`Ha empezado otra partida.`);
   const m={};
   for(const c of p.cards){const a=q.marks&&q.marks[c];if(Array.isArray(a))m[c]=CARDS[c-1].flat().filter(n=>a.includes(n))}
   // Marks only matter to that player: saved without re-sending the game to everyone
   p.marks=m;this.onSave();return{ok:true};
  }else if(act==='call'){
   const k=q.kind==='bingo'?'bingo':'line',n=s.drawn.length;
   if(!n||!p.cards.length)bad(tm`Todavía no se puede cantar.`);
   if(this.over())bad(tm`El juego ha terminado.`);
   if(!this.free(k))bad(k==='bingo'?tm`El bingo ya está dado.`:tm`La línea ya está dada.`);
   if(s[k]&&s[k].ids.includes(p.id)||s.calls.some(c=>c.pid===p.id))bad(tm`Ya lo has cantado.`);
   // A call made just as another ball comes out still counts: it is checked once that ball is shown
   // Their best card is submitted: the one with the prize or, failing that, the one with the most numbers
   const hit=c=>CARDS[c-1].flat().filter(v=>s.drawn.includes(v)).length;
   const card=p.cards.find(c=>wins(c,s.drawn)[k])||[...p.cards].sort((a,b)=>hit(b)-hit(a))[0];
   s.callAt=s.callAt||Date.now();s.calls.push({pid:p.id,kind:k,card});
  }else bad(tm`Acción desconocida.`);
  this.onChange();return{ok:true};
 }
 // Host commands: only called from the host's own screen
 op(act,q={}){
  const s=this.s,out={ok:true};
  if(act==='draw'){
   const left=[];for(let i=1;i<=90;i++)if(!s.drawn.includes(i))left.push(i);
   if(!left.length)bad(tm`No quedan bolas.`);
   if(s.pend)bad(tm`La bola anterior todavía está llegando a los jugadores.`);
   if(this.over())bad(tm`El juego ha terminado.`);
   if(s.calls.length)bad(tm`Hay un canto por revisar.`);
   if(s.pays.some(x=>!x.done))bad(tm`Antes de seguir, marca como entregado el premio.`);
   if(!s.drawn.length){
    if(s.money){
     const z=this.prizes();if(this.unpaid().length)bad(tm`Falta confirmar el pago de: ${this.unpaid().map(p=>p.name).join(', ')}.`);
     if(!z.ok)bad(tm`El premio no puede superar la bolsa.`);
     s.money.fixed={pot:z.pot,line:z.line,bingo:z.bingo};
    }
    s.at=Date.now();
   }
   s.pend={n:left[rnd(left.length)],at:Date.now()};this.acks.clear();
   if(!this.missing().length){this.reveal();return out}
  }
  else if(act==='line'||act==='bingo'){
   const o=this.owner(q.card)||bad(tm`Ese cartón no es de nadie.`),n=s.drawn.length,w=s[act];
   if(!wins(q.card,s.drawn)[act])bad(tm`Ese cartón no lo tiene completo.`);
   if(s.pend||!this.free(act)||this.over())bad(tm`Ese premio ya está dado.`);
   // Ties are possible on the same ball
   const had=w&&w.ids.includes(o.id);
   if(w){if(!had){w.ids.push(o.id);w.who+=AND+o.name;w.card+=AND+q.card}}
   else s[act]={n,card:''+q.card,who:o.name,ids:[o.id]};
   s.calls=s.calls.filter(c=>c.pid!==o.id||c.kind!==act);if(!had){this.note(o.name,act,q.card,true);this.split(act)}
  }else if(act==='reject'){
   const c=s.calls.find(x=>x.pid===q.id),p=s.players.find(x=>x.id===q.id);s.calls=s.calls.filter(x=>x!==c);
   if(c&&p)this.note(p.name,c.kind,c.card,false);
   if(c&&p)p.note={k:(p.note?p.note.k:0)+1,text:wins(c.card,s.drawn)[c.kind]?tm`El administrador del juego no ha dado el premio al cartón ${c.card}.`:c.kind==='bingo'?tm`El administrador del juego ha revisado el cartón ${c.card}: no tiene bingo.`:tm`El administrador del juego ha revisado el cartón ${c.card}: no tiene línea.`};
  }
  // The host confirms having collected a player's payment, or cancels it
  else if(act==='paid'){
   const p=s.players.find(x=>x.id===q.id)||bad(tm`Ese jugador ya no está.`);
   if(!s.money||this.started())bad(tm`Los pagos se confirman antes de empezar.`);
   if(q.on&&!p.cards.length)bad(tm`${p.name} todavía no tiene cartones.`);
   p.put=q.on?p.cards.length*s.money.price:0;
  }
  // Price, added credits and split. What was left from the previous game (carry) cannot be removed
  else if(act==='money'){
   const m=s.money,x={...m,...q},int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
   if(!m||this.started()&&!s.solo)bad(tm`La bolsa y los premios se deciden antes de empezar.`);
   if(!int(x.price,1,1e7)||!int(x.extra,0,1e8)||!(x.mode==='pct'?x.val>=0&&x.val<=100:int(x.val,0,1e9)))bad(tm`Escribe una cantidad válida.`);
   if(s.solo&&(s.line||s.bingo))bad(tm`Ya has dado un premio: la bolsa no se puede cambiar.`);
   if(x.price!==m.price&&this.bag())bad(tm`El precio no se puede cambiar con pagos confirmados.`);
   if(x.extra<m.carry&&!s.solo)bad(tm`No puedes quitar lo que ya han puesto los jugadores.`);
   s.money={price:x.price,extra:x.extra,carry:Math.min(m.carry,x.extra),mode:x.mode==='pct'?'pct':'amt',fix:x.fix==='bingo'?'bingo':'line',val:x.val};
   if(this.started()){const z=this.prizes();if(!z.ok){s.money=m;bad(tm`El premio no puede superar la bolsa.`)}s.money.fixed={pot:z.pot,line:z.line,bingo:z.bingo}}
  }
  // Ball draw only: the host checks the printed card and awards the prize. Names are optional
  else if(act==='award'){
   const k=q.kind==='bingo'?'bingo':'line',l=[...new Set(String(q.who||'').split(',').map(x=>x.replace(/[\u0000-\u001f\s]+/g,' ').trim().slice(0,20)).filter(Boolean))].slice(0,20);
   if(!s.solo||!s.drawn.length)bad(tm`La partida todavía no ha empezado.`);
   if(s[k])bad(tm`Ese premio ya está dado.`);
   const names=l.length?l:[''];s[k]={n:s.drawn.length,card:'',who:names.join(AND),ids:names.map((_,i)=>i+1)};this.split(k);
  }else if(act==='undo'){
   const k=q.kind==='bingo'?'bingo':'line';if(!s.solo||s.pays.some(x=>x.kind===k&&x.done))bad(tm`Ese premio ya está entregado.`);
   s[k]=null;s.pays=s.pays.filter(x=>x.kind!==k);
  }
  // Prize handed over in person
  else if(act==='pay'){const x=s.pays.find(y=>y.id===q.id&&y.kind===q.kind);if(x)x.done=true}
  else if(act==='new'){
   if(s.pend)bad(tm`La bola anterior todavía está llegando a los jugadores.`);
   if(s.pays.some(x=>!x.done))bad(tm`Antes de seguir, marca como entregado el premio.`);
   if(s.money&&!s.drawn.length)bad(tm`La partida todavía no ha empezado.`);
   if(s.drawn.length)s.hist=[{at:s.at,drawn:s.drawn,line:s.line,bingo:s.bingo,...s.money&&{pot:s.money.fixed.pot,pays:s.pays}},...s.hist].slice(0,50);
   // Whatever was not awarded goes to the next pot, unless it is refunded
   if(s.money){s.money.carry=s.money.extra=q.back?0:this.left();delete s.money.fixed;for(const p of s.players)p.put=0}
   s.pays=[];s.log=[];s.callAt=0;s.drawn=[];s.calls=[];s.line=s.bingo=null;s.game++;for(const p of s.players){p.marks={};delete p.note;if(q.drop)p.cards=[]}
  }else if(act==='set'){
   const n=this.name(q.name),same=this.named(n);let p=q.id?s.players.find(x=>x.id===q.id)||bad(tm`Ese jugador ya no está.`):null;
   if(same&&same!==p)bad(tm`Ya hay un jugador llamado ${same.name}.`);
   const cs=this.cards(q.cards,p,0);
   // Once the game has started nobody else gets in: only names can be corrected
   if(!p&&this.started())bad(tm`No se pueden añadir jugadores con la partida empezada.`);
   if(cs.join()!==(p?p.cards:[]).join()){
    if(this.started())bad(tm`Los cartones no se pueden cambiar con la partida empezada.`);
    if(p&&p.put)bad(tm`Anula antes el pago de ${p.name}.`);
   }
   p=p||this.add(n);p.name=n;this.setCards(p,cs);
  }else if(act==='kick'){s.players=s.players.filter(p=>p.id!==q.id);s.calls=s.calls.filter(c=>c.pid!==q.id)}
  else if(act==='wipe')s.hist=[];
  else if(act==='theme')s.theme=cleanTheme(q);
  else if(act==='shuffle'){
   if(this.started())bad(tm`La partida ya ha empezado: no se pueden cambiar los cartones.`);
   s.deck=rnd(2**31-1)+1;setDeck(s.deck);for(const p of s.players)p.marks={};
  }
  else bad(tm`Acción desconocida.`);
  this.onChange();return out;
 }
 // Wins per player, from past games and the current one
 score(){
  const m=new Map(),s=this.s;
  for(const g of[s,...s.hist])for(const k of['line','bingo'])for(const id of(g[k]&&g[k].ids)||[]){const x=m.get(id)||{line:0,bingo:0};x[k]++;m.set(id,x)}
  return s.players.filter(p=>m.has(p.id)).map(p=>({name:p.name,...m.get(p.id)})).sort((a,b)=>b.bingo-a.bingo||b.line-a.line);
 }
 view(token){
  const s=this.s;
  const p=token&&s.players.find(x=>x.token===token);
  const z=this.prizes(),name=id=>(s.players.find(x=>x.id===id)||{}).name||'';
  const th=cleanTheme(s.theme);
  return{guided:s.guided,theme:th.id==='propio'?th:{id:th.id},pend:s.pend?s.pend.n:0,got:!!p&&this.acks.has(p.id),over:this.over(),free:{line:this.free('line'),bingo:this.free('bingo')},
   calls:s.calls.map(c=>({name:name(c.pid),kind:c.kind,card:c.card})),log:s.log,pays:s.pays.map(({name,kind,amount,done})=>({name,kind,amount,done})),
   money:z&&{price:s.money.price,pot:z.pot,line:z.line,bingo:z.bingo},
   gone:!!token&&!p,deck:s.deck||0,game:s.game,drawn:s.drawn,line:s.line,bingo:s.bingo,n:s.players.length,own:s.players.filter(x=>x.cards.length).map(x=>[x.name,x.cards]),open:!this.started(),me:p?{name:p.name,put:p.put||0,cards:p.cards,marks:p.marks,note:p.note||null,call:(s.calls.find(c=>c.pid===p.id)||{}).kind||''}:null};
 }
}
