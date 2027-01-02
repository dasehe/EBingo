// node test/i18n.test.js: todo texto usado tiene traducción y los huecos {n} coinciden
const fs=require('fs'),vm=require('vm'),assert=require('assert'),d=__dirname+'/../';
const src=['ui','theme','game','net','player','operator','main'].map(f=>fs.readFileSync(d+`js/${f}.js`,'utf8')).join('\n');
const {EN,t,tr,tm}=vm.runInNewContext(fs.readFileSync(d+'js/i18n.js','utf8')+";LANG='en';({EN,t,tr,tm})",{navigator:{language:'en-US'}});
const used=new Set();
for(const m of src.matchAll(/\bt\('([^']*)'\)/g))used.add(m[1]);
// Plantillas t`…` y tm`…`, contando llaves anidadas
for(const m of src.matchAll(/\btm?`/g)){let i=m.index+m[0].length,k='',n=0;while(src[i]!=='`'){if(src[i]==='$'&&src[i+1]==='{'){let z=1;i+=2;while(z){if(src[i]==='{')z++;if(src[i]==='}')z--;i++}k+=`{${n++}}`}else k+=src[i++]}used.add(k)}
const html=fs.readFileSync(d+'index.html','utf8').split('<template')
 .slice(1).join('<template').split('<script')[0];
for(const m of html.matchAll(/>([^<>]+)</g))if(/[a-z]/i.test(m[1].trim())&&!['EBingo','i','dasehe','dasehe.github.io/EBingo','github.com/dasehe/EBingo','GNU AGPL 3.0','PeerJS','qrcode-generator','jsQR','Lilita One','· © 2027','(MIT),','(Apache 2.0),','(OFL 1.1).'].includes(m[1].trim()))used.add(m[1].trim());
for(const m of html.matchAll(/(?:placeholder|aria-label)="([^"]*[a-z][^"]*)"/g))used.add(m[1]);
const miss=[...used].filter(k=>!Object.keys(EN).includes(k));assert.deepEqual(miss,[]);
const holes=s=>(s.match(/\{\d\}/g)||[]).sort().join();
for(const k in EN)assert.equal(holes(k),holes(EN[k]),k);
// Ningún literal con pinta de texto sin pasar por t
const loose=[...src.replace(/\/\/.*$/gm,'').matchAll(/(?<!\bt\()'([¿¡]?[A-ZÁÉÍÓÚa-z][^'\n]*[ áéíóúñ¿¡][^'\n]*)'/g)].map(m=>m[1]).filter(s=>/[áéíóúñ¿¡]|^[A-Z]\w+ /.test(s)&&!Object.keys(EN).includes(s));
console.log('sueltos:',loose);console.log('sin uso:',Object.keys(EN).filter(k=>!used.has(k)));
assert.equal(t`Bola ${3} de 90`,'Ball 3 of 90');assert.equal(tr(tm`El ${5} ya es de ${'{0}'}.`),'5 already belongs to {0}.');
console.log('ok',used.size);
// La versión es la misma en el código, en index.html (evita mezclar archivos viejos en caché) y en el registro de cambios
const V=/VERSION='(\d+\.\d+\.\d+)'/.exec(src)[1],page=fs.readFileSync(d+'index.html','utf8');
assert.deepEqual([...new Set([...page.matchAll(/\?v=([^"]+)"/g)].map(m=>m[1]))],[V]);assert.equal(page.match(/(?:src|href)="(?:js|vendor|style|config)[^"]*"/g).filter(x=>!x.includes('?v=')).length,0);
assert.equal(/^## v(\S+)/m.exec(fs.readFileSync(d+'CHANGELOG.md','utf8'))[1],V);console.log('versión',V);
