// La partida, en el navegador del operador. Nada de aquí se fía de lo que mandan los jugadores.
const MAXP=10;
// Los avisos viajan sin traducir (tm): cada navegador los muestra en su idioma
class Bad extends Error{constructor(m){super(tr(m));this.msg=m;this.known=true}}
const bad=m=>{throw new Bad(m)};
const rnd=n=>{const a=new Uint32Array(1),m=Math.floor(2**32/n)*n;do crypto.getRandomValues(a);while(a[0]>=m);return a[0]%n};
const code=n=>Array.from({length:n},()=>'abcdefghjkmnpqrstuvwxyz23456789'[rnd(31)]).join('');
// Qué tiene completo un cartón con las bolas cantadas
const wins=(c,drawn)=>{const r=CARDS[c-1].map(f=>f.every(n=>drawn.includes(n)));return{line:r.some(Boolean),bingo:r.every(Boolean)}};
class Game{
 constructor(saved,onChange){
  this.s={calls:[],...saved||{room:code(8),game:1,next:1,at:0,drawn:[],line:null,bingo:null,hist:[],players:[]}};
  setDeck(this.s.deck||0);
  this.seen=new Map();this.onChange=onChange;
 }
 online(p){return Date.now()-(this.seen.get(p.id)||0)<15000}
 owner(c){return this.s.players.find(p=>p.cards.includes(c))}
 named(n){return this.s.players.find(p=>p.name.toLocaleLowerCase('es')===n.toLocaleLowerCase('es'))}
 name(v){const n=String(v??'').replace(/[\u0000-\u001f\s]+/g,' ').trim().slice(0,20);return n||bad(tm`Escribe un nombre.`)}
 add(name){
  if(this.s.players.length>=MAXP)bad(tm`La sala está completa: ${MAXP} jugadores.`);
  const p={id:this.s.next++,token:code(24),name,cards:[],marks:{}};this.s.players.push(p);return p;
 }
 cards(list,p,min){
  if(!Array.isArray(list))bad(tm`Faltan los cartones.`);
  const s=[...new Set(list.slice(0,100))];
  for(const c of s){
   if(!Number.isInteger(c)||c<1||c>100)bad(tm`Los cartones van del 1 al 100.`);
   const o=this.owner(c);if(o&&o!==p)bad(tm`El ${c} ya es de ${o.name}.`);
  }
  if(s.length<min||s.length>MAX)bad(tm`Elige de 1 a ${MAX} cartones.`);
  return s.sort((a,b)=>a-b);
 }
 setCards(p,cs){p.marks=Object.fromEntries(cs.filter(c=>p.marks[c]).map(c=>[c,p.marks[c]]));p.cards=cs}
 // Peticiones de un jugador
 player(act,q){
  const s=this.s;
  if(act==='join'){
   // Si ya había entrado (doble toque o respuesta perdida), sigue siendo él
   const me=q.token&&s.players.find(x=>x.token===q.token);if(me)return{token:me.token};
   const n=this.name(q.name);let p=this.named(n);
   if(p&&this.online(p))bad(tm`Ya hay alguien conectado como ${p.name}. Elige otro nombre.`);
   p=p||this.add(n);this.seen.set(p.id,Date.now());this.onChange();return{token:p.token};
  }
  const p=s.players.find(x=>x.token===q.token)||bad(tm`El operador te ha quitado de la partida.`);
  this.seen.set(p.id,Date.now());
  // Abandonar: sus cartones quedan libres
  if(act==='leave'){this.op('kick',{id:p.id});return{ok:true}}
  if(act==='cards'){
   if(s.drawn.length)bad(tm`La partida ya ha empezado: no se pueden cambiar los cartones.`);
   this.setCards(p,this.cards(q.cards,p,1));
  }else if(act==='marks'){
   if((q.deck||0)!==(s.deck||0))bad(tm`Los cartones han cambiado.`);
   if(q.game!==s.game)bad(tm`Ha empezado otra partida.`);
   const m={};
   for(const c of p.cards){const a=q.marks&&q.marks[c];if(Array.isArray(a))m[c]=CARDS[c-1].flat().filter(n=>a.includes(n))}
   p.marks=m;
  }else if(act==='call'){
   const k=q.kind==='bingo'?'bingo':'line',n=s.drawn.length;
   if(!n||!p.cards.length)bad(tm`Todavía no se puede cantar.`);
   if(s[k]&&s[k].n!==n)bad(k==='bingo'?tm`El bingo ya está dado.`:tm`La línea ya está dada.`);
   if(s[k]&&s[k].ids.includes(p.id)||s.calls.some(c=>c.pid===p.id))bad(tm`Ya lo has cantado.`);
   // Se presenta su mejor cartón: el que tiene el premio o, si no, el que lleva más números
   const hit=c=>CARDS[c-1].flat().filter(v=>s.drawn.includes(v)).length;
   const card=p.cards.find(c=>wins(c,s.drawn)[k])||[...p.cards].sort((a,b)=>hit(b)-hit(a))[0];
   s.calls.push({pid:p.id,kind:k,card});
  }else bad(tm`Acción desconocida.`);
  this.onChange();return{ok:true};
 }
 // Órdenes del operador: solo se llaman desde su propia pantalla
 op(act,q={}){
  const s=this.s,out={ok:true};
  if(act==='draw'){
   const left=[];for(let i=1;i<=90;i++)if(!s.drawn.includes(i))left.push(i);
   if(!left.length)bad(tm`No quedan bolas.`);
   if(!s.drawn.length)s.at=Date.now();
   out.n=left[rnd(left.length)];s.drawn.push(out.n);
  }else if(act==='undo'){s.drawn.pop();s.calls=[];for(const k of['line','bingo'])if(s[k]&&s[k].n>s.drawn.length)s[k]=null}
  else if(act==='line'||act==='bingo'){
   const o=this.owner(q.card)||bad(tm`Ese cartón no es de nadie.`),n=s.drawn.length,w=s[act];
   if(!wins(q.card,s.drawn)[act])bad(tm`Ese cartón no lo tiene completo.`);
   if(w&&w.n!==n)bad(tm`Ese premio ya está dado.`);
   // En la misma bola puede haber empate
   if(w){if(!w.ids.includes(o.id)){w.ids.push(o.id);w.who+=AND+o.name;w.card+=AND+q.card}}
   else s[act]={n,card:''+q.card,who:o.name,ids:[o.id]};
   s.calls=s.calls.filter(c=>c.pid!==o.id||c.kind!==act);
  }else if(act==='reject'){
   const c=s.calls.find(x=>x.pid===q.id),p=s.players.find(x=>x.id===q.id);s.calls=s.calls.filter(x=>x!==c);
   if(c&&p)p.note={k:(p.note?p.note.k:0)+1,text:wins(c.card,s.drawn)[c.kind]?tm`El operador no ha dado el premio al cartón ${c.card}.`:c.kind==='bingo'?tm`El operador ha revisado el cartón ${c.card}: no tiene bingo.`:tm`El operador ha revisado el cartón ${c.card}: no tiene línea.`};
  }
  else if(act==='new'){
   if(s.drawn.length)s.hist=[{at:s.at,drawn:s.drawn,line:s.line,bingo:s.bingo},...s.hist].slice(0,50);
   s.drawn=[];s.calls=[];s.line=s.bingo=null;s.game++;for(const p of s.players){p.marks={};delete p.note;if(q.drop)p.cards=[]}
  }else if(act==='set'){
   const n=this.name(q.name),same=this.named(n);let p=q.id?s.players.find(x=>x.id===q.id)||bad(tm`Ese jugador ya no está.`):null;
   if(same&&same!==p)bad(tm`Ya hay un jugador llamado ${same.name}.`);
   const cs=this.cards(q.cards,p,0);p=p||this.add(n);p.name=n;this.setCards(p,cs);
  }else if(act==='kick'){s.players=s.players.filter(p=>p.id!==q.id);s.calls=s.calls.filter(c=>c.pid!==q.id)}
  else if(act==='wipe')s.hist=[];
  else if(act==='shuffle'){
   if(s.drawn.length)bad(tm`La partida ya ha empezado: no se pueden cambiar los cartones.`);
   s.deck=rnd(2**31-1)+1;setDeck(s.deck);for(const p of s.players)p.marks={};
  }
  else bad(tm`Acción desconocida.`);
  this.onChange();return out;
 }
 // Victorias por jugador, de las partidas del historial y la actual
 score(){
  const m=new Map(),s=this.s;
  for(const g of[s,...s.hist])for(const k of['line','bingo'])for(const id of(g[k]&&g[k].ids)||[]){const x=m.get(id)||{line:0,bingo:0};x[k]++;m.set(id,x)}
  return s.players.filter(p=>m.has(p.id)).map(p=>({name:p.name,...m.get(p.id)})).sort((a,b)=>b.bingo-a.bingo||b.line-a.line);
 }
 view(token){
  const s=this.s,taken={};for(const p of s.players)for(const c of p.cards)taken[c]=p.name;
  const p=token&&s.players.find(x=>x.token===token);
  return{gone:!!token&&!p,deck:s.deck||0,game:s.game,drawn:s.drawn,line:s.line,bingo:s.bingo,taken,open:!s.drawn.length,me:p?{name:p.name,cards:p.cards,marks:p.marks,note:p.note||null,call:(s.calls.find(c=>c.pid===p.id)||{}).kind||''}:null};
 }
}
