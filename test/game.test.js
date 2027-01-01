// node test/game.test.js
const fs=require('fs'),vm=require('vm'),assert=require('assert'),d=__dirname+'/../js/';
const {Game,CARDS}=vm.runInNewContext(fs.readFileSync(d+'cards.js','utf8')+';const MAX=6;'+fs.readFileSync(d+'game.js','utf8')+';({Game,CARDS})',{crypto:globalThis.crypto,Date,Map});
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
g.op('line',{card:1});assert.equal(g.s.calls.length,1);g.op('line',{card:2});assert.equal(g.s.line.who,'Ana y Luis');assert.equal(g.s.calls.length,0);
no(()=>g.op('bingo',{card:1}),/no lo tiene/);
g.player('call',{token:a,kind:'bingo'});g.op('reject',{id:1});assert.match(g.view(a).me.note.text,/no tiene bingo/);
g.op('draw');no(()=>g.op('line',{card:1}),/ya está dado/);no(()=>g.player('call',{token:a,kind:'line'}),/ya está dada/);
const s=g.op('undo');assert(g.s.line);g.op('undo');assert.equal(g.s.line,null);
while(g.s.drawn.length<90)g.op('draw');no(()=>g.op('draw'),/No quedan/);assert.equal(new Set(g.s.drawn).size,90);
g.op('bingo',{card:1});g.op('new',{});assert.equal(g.score()[0].bingo,1);assert.equal(g.s.players[0].cards.length,1);
for(let i=0;i<8;i++)j('J'+i);no(()=>j('Once'),/completa/);
const n=g.s.players.length;g.player('leave',{token:b});assert.equal(g.s.players.length,n-1);assert(!g.owner(2));
g.op('kick',{id:1});no(()=>g.player('marks',{token:a}),/te ha quitado/);
console.log('ok');
