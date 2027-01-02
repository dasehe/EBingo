// node test/game.test.js
const fs=require('fs'),vm=require('vm'),assert=require('assert'),d=__dirname+'/../js/';
const {Game,wins,CARDS,makeDeck,current}=vm.runInNewContext(fs.readFileSync(d+'i18n.js','utf8')+fs.readFileSync(d+'cards.js','utf8')+';const MAX=5;'+fs.readFileSync(d+'theme.js','utf8')+fs.readFileSync(d+'game.js','utf8')+';({Game,wins,CARDS,makeDeck,current:()=>CARDS})',{crypto:globalThis.crypto,Date,Map});
const g=new Game(null,()=>{}),D=(x=g)=>{x.op('draw');if(x.s.pend)x.reveal()},j=n=>g.player('join',{name:n}).token,a=j('Ana'),b=j('Luis'),no=(f,r)=>assert.throws(f,e=>e.known&&r.test(e.message));
no(()=>j('ana'),/Ya hay alguien/);
g.player('cards',{token:a,cards:[1]});no(()=>g.player('cards',{token:b,cards:[1]}),/ya es de Ana/);
for(const c of[[],[0],[251],['2'],[2,3,4,5,6,7],null])assert.throws(()=>g.player('cards',{token:b,cards:c}),e=>e.known);
g.player('cards',{token:b,cards:[2]});
no(()=>g.player('call',{token:a,kind:'line'}),/Todavía/);
// Tie on the same ball: the first two rows completed
g.s.drawn=[...new Set([...CARDS[0][0],...CARDS[1][0]])];
no(()=>g.player('cards',{token:b,cards:[3]}),/ya ha empezado/);
g.player('call',{token:a,kind:'line'});g.player('call',{token:b,kind:'line'});no(()=>g.player('call',{token:b,kind:'bingo'}),/Ya lo has/);
g.op('line',{card:1});assert.equal(g.s.calls.length,1);g.op('line',{card:2});assert.equal(g.s.line.who,'Ana\u0001Luis');assert.equal(g.s.calls.length,0);
no(()=>g.op('bingo',{card:1}),/no lo tiene/);
g.player('call',{token:a,kind:'bingo'});g.op('reject',{id:1});assert.match(g.view(a).me.note.text[0],/no tiene bingo/);
D();no(()=>g.op('line',{card:1}),/ya está dado/);no(()=>g.player('call',{token:a,kind:'line'}),/ya está dada/);
while(g.s.drawn.length<90)D();no(()=>g.op('draw'),/No quedan/);assert.equal(new Set(g.s.drawn).size,90);
no(()=>g.op('shuffle'),/ya ha empezado/);
g.op('bingo',{card:1});g.op('new',{});
g.op('shuffle');assert.notDeepEqual(current(),CARDS);assert.deepEqual(makeDeck(g.s.deck),current());assert.equal(g.s.players[0].cards[0],1);
no(()=>g.player('marks',{token:a,game:g.s.game,marks:{}}),/han cambiado/);
// Generated decks: Spanish format, all different and numbers spread out
const col=n=>Math.min(8,Math.floor(n/10)),t0=Date.now();
for(let i=1;i<=60;i++){
 const D=makeDeck(i*35791394+i),f=Array(91).fill(0),L=new Set();assert.equal(D.length,250);
 for(const c of D){assert.equal(c.length,3);const all=c.flat();assert.equal(new Set(all).size,15);assert.equal(new Set(all.map(col)).size,9);
  for(const r of c){assert.equal(r.length,5);assert.equal(new Set(r.map(col)).size,5);assert(r.every((n,j)=>!j||n>r[j-1]));L.add(r.join())}
  for(let k=0;k<9;k++){const v=c.map(r=>r.find(n=>col(n)===k)).filter(Boolean);assert(v.every((n,j)=>!j||n>v[j-1]))}
  all.forEach(n=>f[n]++)}
 assert.equal(L.size,750);const u=f.slice(1);assert(Math.min(...u)>=30&&Math.max(...u)<=55,Math.min(...u)+'-'+Math.max(...u));
}
console.log('deck:',((Date.now()-t0)/60).toFixed(0),'ms');
assert.equal(g.score()[0].bingo,1);assert.equal(g.s.players[0].cards.length,1);
for(let i=0;i<48;i++)j('J'+i);no(()=>j('Once'),/completa/);
const n=g.s.players.length;g.player('leave',{token:b});assert.equal(g.s.players.length,n-1);assert(!g.owner(2));
g.op('kick',{id:1});no(()=>g.player('marks',{token:a}),/te ha quitado/);
// Tapping Join again returns the same player, and rejecting a valid line does not say it is missing
{const h=new Game(null,()=>{}),k=h.player('join',{name:'Eva'}).token;assert.equal(h.player('join',{name:'Eva',token:k}).token,k);
h.op('set',{id:1,name:'Eva',cards:[1]});while(!wins(1,h.s.drawn).line)D(h);h.player('call',{token:k,kind:'line'});h.op('reject',{id:1});assert(/no ha dado el premio/.test(h.s.players[0].note.text[0]))}
// The ball is not shown until every connected player with a card has it
{const h=new Game(null,()=>{}),[x,y]=['Ana','Luis'].map(n=>h.player('join',{name:n}).token);h.player('cards',{token:x,cards:[1]});h.player('cards',{token:y,cards:[2]});
h.op('draw');const v=h.view(x);assert(v.pend>0&&!v.drawn.length&&!v.open);no(()=>h.op('draw'),/todavía está llegando/);no(()=>h.player('cards',{token:x,cards:[3]}),/ya ha empezado/);
h.player('got',{token:x,k:1});assert(h.s.pend);assert(h.view(x).got);h.player('got',{token:y,k:7});assert(h.s.pend);h.player('got',{token:y,k:1});assert(!h.s.pend);assert.equal(h.s.drawn.length,1);
h.op('draw');h.player('call',{token:x,kind:'line'});assert.equal(h.s.calls.length,1);h.op('reject',{id:1});h.player('got',{token:x,k:2});h.tick();assert(h.s.pend);h.s.pend.at-=7000;h.tick();assert.equal(h.s.drawn.length,2)}
// Once started, the host cannot add players or change cards; names can be corrected, and it is all allowed again afterwards
{const h=new Game(null,()=>{});h.op('set',{name:'Ana',cards:[1]});h.op('set',{name:'Luis',cards:[]});h.op('draw');
const tr=()=>{no(()=>h.op('set',{name:'Leo',cards:[]}),/añadir jugadores/);no(()=>h.op('set',{id:2,name:'Luis',cards:[2]}),/partida empezada/)};tr();if(h.s.pend)h.reveal();tr();
h.op('set',{id:1,name:'Anabel',cards:[1]});assert.equal(h.s.players[0].name,'Anabel');h.op('new',{});h.op('set',{name:'Leo',cards:[9]});assert.equal(h.s.players.length,3)}
// Room theme: saved, sent to the players and limited to valid colours
{const h=new Game(null,()=>{}),v=()=>JSON.stringify(h.view('').theme),c={bg:'#000000',card:'#111111',soft:'#222222',main:'#ff0000',ink:'#ffffff',line:'#333333'};assert.equal(v(),'{"id":"azul"}');
h.op('theme',{id:'propio',c});assert.equal(v(),JSON.stringify({id:'propio',c}));h.op('theme',{id:'noche',c});assert.equal(v(),'{"id":"noche"}');assert.equal(new Game(JSON.parse(JSON.stringify(h.s)),()=>{}).s.theme.c.main,'#ff0000');
for(const x of[{id:'propio',c:{...c,bg:'url(x)'}},{id:'toString'},{id:'propio'},{}]){h.op('theme',x);assert.equal(v(),'{"id":"azul"}')}}
// Guided mode: allowed unless told otherwise; kept on reload and in older rooms
{const v=(...a)=>new Game(...a).view('').guided,f=()=>{};assert.equal(v(null,f),true);assert.equal(v(null,f,null,'sala',false),false);const h=new Game(null,f,null,'sala',false);assert.equal(v({...h.s},f),false);const{guided,...old}=h.s;assert.equal(v(old,f),true)}
// With credits
{const h=new Game(null,()=>{},{price:250,extra:0,carry:0,mode:'pct',fix:'line',val:20}),[x,y]=['Ana','Luis'].map(n=>h.player('join',{name:n}).token),m=q=>h.op('money',q),z=()=>{const p=h.prizes();return[p.pot,p.line,p.bingo].join()};
h.player('cards',{token:x,cards:[1,3]});h.player('cards',{token:y,cards:[2]});no(()=>h.op('draw'),/pago de: Ana, Luis/);
h.op('paid',{id:1,on:true});assert.equal(z(),'500,100,400');no(()=>h.player('cards',{token:x,cards:[1]}),/pago ya está confirmado/);no(()=>m({price:300}),/precio/);no(()=>h.op('set',{id:1,name:'Ana',cards:[1]}),/Anula antes/);
h.player('leave',{token:x});assert.equal(h.s.players.length,2);h.op('paid',{id:2,on:true});m({extra:251});assert.equal(z(),'1001,200,801');for(const q of[{extra:-1},{extra:1.5},{extra:NaN},{val:101}])no(()=>m(q),/válida/);
m({mode:'amt',fix:'bingo',val:800});assert.equal(z(),'1001,201,800');m({val:2000});no(()=>h.op('draw'),/superar la bolsa/);m({fix:'line',val:301});
h.op('draw');h.reveal();assert.equal(z(),'1001,301,700');no(()=>m({extra:0}),/antes de empezar/);no(()=>h.op('paid',{id:1,on:false}),/antes de empezar/);no(()=>h.op('set',{name:'Leo',cards:[9]}),/añadir jugadores/);
h.s.drawn=[...new Set([...CARDS[0][0],...CARDS[1][0]])];h.player('call',{token:x,kind:'line'});no(()=>h.op('draw'),/por revisar/);assert.equal(h.view(y).calls[0].name,'Ana');
h.op('line',{card:1});assert.equal(h.s.pays[0].amount,301);h.op('line',{card:2});assert.equal(h.s.pays.map(p=>p.amount).join(),'151,150');no(()=>h.op('draw'),/entregado/);
h.op('pay',{id:1,kind:'line'});no(()=>h.player('call',{token:y,kind:'line'}),/ya está dada/);h.op('pay',{id:2,kind:'line'});assert.equal(h.left(),700);assert(!h.over());
h.s.drawn=[...new Set([...h.s.drawn,...CARDS[0].flat()])];h.player('call',{token:x,kind:'bingo'});h.op('bingo',{card:1});assert(!h.over());no(()=>h.op('new'),/entregado/);h.op('pay',{id:1,kind:'bingo'});
assert(h.over());assert.equal(h.left(),0);no(()=>h.op('draw'),/terminado/);no(()=>h.player('call',{token:y,kind:'bingo'}),/terminado/);
h.op('new');assert.equal(z(),'0,0,0');assert.equal(h.unpaid().length,2);h.player('cards',{token:x,cards:[5]});
for(const id of[1,2])h.op('paid',{id,on:true});m({val:0});h.op('draw');h.reveal();h.op('new');assert.equal(h.s.money.extra,500);no(()=>m({extra:100}),/ya han puesto/);
for(const id of[1,2])h.op('paid',{id,on:true});h.op('draw');h.reveal();h.op('new',{back:true});assert.equal(z(),'0,0,0')}
// Ball draw only: prizes awarded by hand, and the pot stays open until the first one
{const h=new Game(null,()=>{},{price:100,extra:0,carry:0,mode:'pct',fix:'line',val:20},'sala',false,true),z=()=>{const p=h.prizes();return[p.pot,p.line,p.bingo].join()};
no(()=>h.op('award',{kind:'line'}),/todavía no ha empezado/);h.op('draw');assert.equal(h.s.drawn.length,1);assert.equal(z(),'0,0,0');h.op('money',{extra:1001});assert.equal(z(),'1001,200,801');
no(()=>h.op('money',{mode:'amt',val:2000}),/superar la bolsa/);assert.equal(z(),'1001,200,801');h.op('money',{extra:1000});
h.op('award',{kind:'line',who:' Ana , Luis,Ana, Eva'});assert.equal(h.s.line.who,'Ana\u0001Luis\u0001Eva');assert.equal(h.s.pays.map(p=>p.amount).join(),'67,67,66');no(()=>h.op('money',{extra:5}),/Ya has dado/);no(()=>h.op('draw'),/entregado/);no(()=>h.op('award',{kind:'line'}),/ya está dado/);
h.op('undo',{kind:'line'});assert(!h.s.line&&!h.s.pays.length);h.op('draw');h.op('award',{kind:'line'});assert.equal(h.s.pays[0].amount,200);h.op('pay',{id:1,kind:'line'});no(()=>h.op('undo',{kind:'line'}),/ya está entregado/);
h.op('draw');assert(new Game(JSON.parse(JSON.stringify(h.s)),()=>{}).s.solo);h.op('new',{back:false});assert.equal(h.s.money.extra,800);h.op('money',{extra:100});assert.equal(h.s.money.carry,100);
h.op('draw');for(const kind of['bingo','line'])h.op('award',{kind});for(const kind of['bingo','line'])h.op('pay',{id:1,kind});assert(h.over())}
no(()=>g.op('award',{kind:'line'}),/todavía no ha empezado/);
console.log('ok');
