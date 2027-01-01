// node test/game.test.js
const fs=require('fs'),vm=require('vm'),assert=require('assert'),d=__dirname+'/../js/';
const {Game,wins,CARDS,makeDeck,current}=vm.runInNewContext(fs.readFileSync(d+'i18n.js','utf8')+fs.readFileSync(d+'cards.js','utf8')+';const MAX=6;'+fs.readFileSync(d+'game.js','utf8')+';({Game,wins,CARDS,makeDeck,current:()=>CARDS})',{crypto:globalThis.crypto,Date,Map});
const g=new Game(null,()=>{}),j=n=>g.player('join',{name:n}).token,a=j('Ana'),b=j('Luis'),no=(f,r)=>assert.throws(f,e=>e.known&&r.test(e.message));
no(()=>j('ana'),/Ya hay alguien/);
g.player('cards',{token:a,cards:[1]});no(()=>g.player('cards',{token:b,cards:[1]}),/ya es de Ana/);
for(const c of[[],[0],[101],['2'],[2,3,4,5,6,7,8],null])assert.throws(()=>g.player('cards',{token:b,cards:c}),e=>e.known);
g.player('cards',{token:b,cards:[2]});
no(()=>g.player('call',{token:a,kind:'line'}),/Todavía/);
// Empate en la misma bola: las dos primeras filas completas
g.s.drawn=[...new Set([...CARDS[0][0],...CARDS[1][0]])];
no(()=>g.player('cards',{token:b,cards:[3]}),/ya ha empezado/);
g.player('call',{token:a,kind:'line'});g.player('call',{token:b,kind:'line'});no(()=>g.player('call',{token:b,kind:'bingo'}),/Ya lo has/);
g.op('line',{card:1});assert.equal(g.s.calls.length,1);g.op('line',{card:2});assert.equal(g.s.line.who,'Ana\u0001Luis');assert.equal(g.s.calls.length,0);
no(()=>g.op('bingo',{card:1}),/no lo tiene/);
g.player('call',{token:a,kind:'bingo'});g.op('reject',{id:1});assert.match(g.view(a).me.note.text[0],/no tiene bingo/);
g.op('draw');no(()=>g.op('line',{card:1}),/ya está dado/);no(()=>g.player('call',{token:a,kind:'line'}),/ya está dada/);
const s=g.op('undo');assert(g.s.line);g.op('undo');assert.equal(g.s.line,null);
while(g.s.drawn.length<90)g.op('draw');no(()=>g.op('draw'),/No quedan/);assert.equal(new Set(g.s.drawn).size,90);
no(()=>g.op('shuffle'),/ya ha empezado/);
g.op('bingo',{card:1});g.op('new',{});
g.op('shuffle');assert.notDeepEqual(current(),CARDS);assert.deepEqual(makeDeck(g.s.deck),current());assert.equal(g.s.players[0].cards[0],1);
no(()=>g.player('marks',{token:a,game:g.s.game,marks:{}}),/han cambiado/);
// Series generadas: formato español, 100 distintos y números repartidos
const col=n=>Math.min(8,Math.floor(n/10)),t0=Date.now();
for(let i=1;i<=60;i++){
 const D=makeDeck(i*35791394+i),f=Array(91).fill(0),L=new Set();assert.equal(D.length,100);
 for(const c of D){assert.equal(c.length,3);const all=c.flat();assert.equal(new Set(all).size,15);assert.equal(new Set(all.map(col)).size,9);
  for(const r of c){assert.equal(r.length,5);assert.equal(new Set(r.map(col)).size,5);assert(r.every((n,j)=>!j||n>r[j-1]));L.add(r.join())}
  for(let k=0;k<9;k++){const v=c.map(r=>r.find(n=>col(n)===k)).filter(Boolean);assert(v.every((n,j)=>!j||n>v[j-1]))}
  all.forEach(n=>f[n]++)}
 assert.equal(L.size,300);const u=f.slice(1);assert(Math.min(...u)>=10&&Math.max(...u)<=24,Math.min(...u)+'-'+Math.max(...u));
}
console.log('serie:',((Date.now()-t0)/60).toFixed(0),'ms');
assert.equal(g.score()[0].bingo,1);assert.equal(g.s.players[0].cards.length,1);
for(let i=0;i<8;i++)j('J'+i);no(()=>j('Once'),/completa/);
const n=g.s.players.length;g.player('leave',{token:b});assert.equal(g.s.players.length,n-1);assert(!g.owner(2));
g.op('kick',{id:1});no(()=>g.player('marks',{token:a}),/te ha quitado/);
// Volver a pulsar Entrar devuelve al mismo jugador, y rechazar una línea buena no dice que no la tiene
{const h=new Game(null,()=>{}),k=h.player('join',{name:'Eva'}).token;assert.equal(h.player('join',{name:'Eva',token:k}).token,k);
h.op('set',{id:1,name:'Eva',cards:[1]});while(!wins(1,h.s.drawn).line)h.op('draw');h.player('call',{token:k,kind:'line'});h.op('reject',{id:1});assert(/no ha dado el premio/.test(h.s.players[0].note.text[0]))}
console.log('ok');
