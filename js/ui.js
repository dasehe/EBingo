const MAX=6,$=i=>document.getElementById(i);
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
const tiles=(el,fn)=>{for(let c=1;c<=100;c++){const b=make('button',c);b.dataset.c=c;b.append(make('small',''));b.onclick=()=>fn(c);el.append(b)}};
function paintTiles(el,who,on,lock){
 for(const b of el.children){
  const c=+b.dataset.c,a=who[c]||'';
  b.setAttribute('aria-pressed',on.includes(c));b.classList.toggle('own',!!a);b.disabled=!!(lock&&a&&!on.includes(c));
  b.lastChild.textContent=a;b.setAttribute('aria-label',a?t`Cartón ${c}, de ${a}`:t`Cartón ${c}, libre`);
 }
}
const errText=e=>e.known?e.msg:tm`No hay conexión con el operador. Prueba otra vez.`;
const ballText=n=>n>9?n+'. '+[...String(n)].join(', '):''+n;
function speak(t){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang=LOCALE();u.rate=.9;speechSynthesis.speak(u)}catch{}}
const buzz=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch{}};
function party(){
 if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
 const b=make('div',null,'party');b.setAttribute('aria-hidden','true');
 for(let i=0;i<60;i++){const e=make('i');e.style.cssText=`left:${Math.random()*100}%;background:${COL[i%9]};animation-delay:${Math.random()*.8}s`;b.append(e)}
 document.body.append(b);setTimeout(()=>b.remove(),4000);
}
// Pantalla completa y pantalla siempre encendida, para operador y jugadores
function screenTools(){
 const root=document.documentElement,f=$('full'),ask=root.requestFullscreen||root.webkitRequestFullscreen,out=document.exitFullscreen||document.webkitExitFullscreen;
 const on=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
 const paint=()=>{f.textContent=on()?t('Salir de pantalla completa'):t('Pantalla completa')};
 // En iPhone la web no puede pedirla: allí se consigue añadiéndola a la pantalla de inicio
 f.hidden=!ask||!(document.fullscreenEnabled||document.webkitFullscreenEnabled);
 $('fullT').hidden=!f.hidden||matchMedia('(display-mode:standalone)').matches||!!navigator.standalone;
 f.onclick=async()=>{try{await(on()?out.call(document):ask.call(root,{navigationUI:'hide'}))}catch{}paint()};
 for(const e of['fullscreenchange','webkitfullscreenchange'])document.addEventListener(e,paint);
 paint();
 let lock=null,busy=false;
 let awakeOk=false;const say=ok=>{awakeOk=ok;$('awake').textContent=ok?t('La pantalla no se apagará mientras esta página esté a la vista.'):navigator.wakeLock?t('La pantalla puede apagarse. Toca la página para evitarlo; si no cambia, desactiva el ahorro de batería.'):t('Este navegador no permite mantener la pantalla encendida: alarga el tiempo de apagado en los ajustes del móvil.')};
 const awake=async()=>{
  if(document.hidden||busy||lock&&!lock.released)return;
  if(!navigator.wakeLock)return say(false);
  busy=true;try{const l=lock=await navigator.wakeLock.request('screen');say(true);l.addEventListener('release',()=>{if(l===lock&&!document.hidden){say(false);setTimeout(awake,1000)}})}catch{say(false)}busy=false;
 };
 langHooks.push(()=>{paint();say(awakeOk)});
 awake();document.addEventListener('visibilitychange',awake);document.addEventListener('pointerdown',awake);
}
