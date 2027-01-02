// Versión publicada. Debe coincidir con los ?v= de index.html y con CHANGELOG.md (lo comprueba test/i18n.test.js)
const VERSION='0.2.0';
const MAX=5,$=i=>document.getElementById(i);
const COL=['#d9143a','#c2540b','#8a6a00','#3b7d23','#0b7f86','#1763c6','#4a3fc4','#8b2fb3','#c2187f'];
const col=n=>Math.min(8,Math.floor(n/10));
const make=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
const ball=n=>{const b=make('div',null,'ball');b.style.setProperty('--c',n?COL[col(n)]:COL[0]);b.append(make('span',n||'–','n'));return b};
// Rejilla de un cartón; cell(n) devuelve el elemento de cada número
function grid(c,cell){
 const g=make('div',null,'grid');
 for(const r of CARDS[c-1])for(let k=0;k<9;k++){const n=r.find(v=>col(v)===k);g.append(n?cell(n):make('i'))}
 return g;
}
const tiles=(el,fn)=>{for(let c=1;c<=TOTAL;c++){const b=make('button',c);b.dataset.c=c;b.append(make('small',''));b.onclick=()=>fn(c);el.append(b)}};
function paintTiles(el,who,on,lock){
 for(const b of el.children){
  const c=+b.dataset.c,a=who[c]||'';
  b.setAttribute('aria-pressed',on.includes(c));b.classList.toggle('own',!!a);b.disabled=!!(lock&&a&&!on.includes(c));
  b.lastChild.textContent=a;b.setAttribute('aria-label',a?t`Cartón ${c}, de ${a}`:t`Cartón ${c}, libre`);
 }
}
const errText=e=>e.known?e.msg:tm`No hay conexión con el administrador del juego. Prueba otra vez.`;
const ballText=n=>n>9?n+'. '+[...String(n)].join(', '):''+n;
function speak(t){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang=LOCALE();u.rate=.9;speechSynthesis.speak(u)}catch{}}
const buzz=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch{}};
function party(){
 if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
 const b=make('div',null,'party');b.setAttribute('aria-hidden','true');
 for(let i=0;i<60;i++){const e=make('i');e.style.cssText=`left:${Math.random()*100}%;background:${COL[i%9]};animation-delay:${Math.random()*.8}s`;b.append(e)}
 document.body.append(b);setTimeout(()=>b.remove(),4000);
}
// Mensaje de un formulario. Con error sale en rojo, justo debajo del campo que falla, y el campo queda señalado
function formMsg(id,text,err,field){
 const e=$(id),form=e.closest('form'),fresh=err&&text&&(e.textContent!==text||!e.classList.contains('err'));
 for(const x of form?form.querySelectorAll('[aria-invalid]'):[])x.removeAttribute('aria-invalid');
 if(err&&text&&field){$(field).after(e);$(field).setAttribute('aria-invalid','true')}else if(form){const r=form.querySelector('.row');if(r)r.before(e)}
 e.textContent=text;e.classList.toggle('err',!!(err&&text));
 if(fresh){e.style.animation='none';e.offsetWidth;e.style.animation='';buzz(80);if(e.offsetParent)e.scrollIntoView({block:'nearest'})}
}
// Al corregir, el aviso se quita
document.addEventListener('input',e=>{const f=e.target.closest('form');e.target.removeAttribute('aria-invalid');if(f)for(const x of f.querySelectorAll('.err')){x.textContent='';x.classList.remove('err')}});
// Botón de pantalla completa de la cabecera
function fullButton(){
 const root=document.documentElement,f=$('full'),ask=root.requestFullscreen||root.webkitRequestFullscreen,out=document.exitFullscreen||document.webkitExitFullscreen;
 const on=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
 const paint=()=>{
  const d=on()?'M9 3v6H3M15 3v6h6M9 21v-6H3M15 21v-6h6':'M3 9V3h6M21 9V3h-6M3 15v6h6M21 15v6h-6';
  f.innerHTML=`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="${d}"/></svg>`;
  f.title=on()?t('Salir de pantalla completa'):t('Pantalla completa');f.setAttribute('aria-label',f.title);
 };
 // En iPhone la web no puede pedirla: allí se consigue añadiéndola a la pantalla de inicio
 f.hidden=!ask||!(document.fullscreenEnabled||document.webkitFullscreenEnabled);
 f.onclick=async()=>{try{await(on()?out.call(document):ask.call(root,{navigationUI:'hide'}))}catch{}paint()};
 document.onfullscreenchange=document.onwebkitfullscreenchange=paint;
 langHooks.push(paint);paint();
}
// Pantalla siempre encendida, para administrador y jugadores
function screenTools(){
 $('fullT').hidden=!$('full').hidden||matchMedia('(display-mode:standalone)').matches||!!navigator.standalone;
 let lock=null,busy=false;
 let awakeOk=false;const say=ok=>{awakeOk=ok;$('awake').textContent=ok?t('La pantalla no se apagará mientras esta página esté a la vista.'):navigator.wakeLock?t('La pantalla puede apagarse. Toca la página para evitarlo; si no cambia, desactiva el ahorro de batería.'):t('Este navegador no permite mantener la pantalla encendida: alarga el tiempo de apagado en los ajustes del dispositivo.')};
 const awake=async()=>{
  if(document.hidden||busy||lock&&!lock.released)return;
  if(!navigator.wakeLock)return say(false);
  busy=true;try{const l=lock=await navigator.wakeLock.request('screen');say(true);l.addEventListener('release',()=>{if(l===lock&&!document.hidden){say(false);setTimeout(awake,1000)}})}catch{say(false)}busy=false;
 };
 langHooks.push(()=>say(awakeOk));
 awake();document.addEventListener('visibilitychange',awake);document.addEventListener('pointerdown',awake);
}
// Créditos: siempre en centésimas. cents lee lo que se escribe («2», «2,5», «2.50»); NaN si no vale
const cents=v=>{const m=/^(\d{1,6})(?:[.,](\d{1,2}))?$/.exec(String(v).trim());return m?m[1]*100+ +(m[2]||'0').padEnd(2,'0'):NaN};
const cred=c=>c===100?t('1 crédito'):t`${plain(c)} créditos`;
const plain=c=>(c%100?(c/100).toFixed(2).replace(/0$/,''):''+c/100).replace('.',LANG==='es'?',':'.');
// Premios en juego, tachados los ya concedidos
function paintPrize(m,line,bingo){
 if(!$('toasts'))$('prize').hidden=!m||!m.pot;if(!m)return;const x=(text,won)=>make(won?'s':'span',text);
 $('prize').replaceChildren(x(t`Línea: ${cred(m.line)}`,line),' · ',x(t`Bingo: ${cred(m.bingo)}`,bingo));
}
