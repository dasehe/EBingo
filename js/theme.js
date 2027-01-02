// Tema de la sala: lo elige el administrador, se guarda con la partida y lo reciben los jugadores.
// Seis colores; el resto (texto sobre el acento, bordes de los campos…) se calcula para que se lea
const PARTS=['bg','card','soft','main','ink','line'];
const THEMES={
 azul:['#eef2f8','#ffffff','#dfe7f3','#1d4ed8','#14213d','#c3cede'],
 noche:['#0b0f19','#171d2b','#262f42','#6d4aff','#eef1f8','#3b4760'],
 esmeralda:['#eef6f2','#ffffff','#d5e9df','#0f766e','#12332b','#b5d3c6'],
 burdeos:['#f8f1f3','#ffffff','#f0dde2','#9f1239','#3b1020','#dfc0c9'],
 arena:['#f6f1e7','#fffdf8','#e9dfcb','#9a4b12','#33271a','#d6c7aa'],
};
const HEX=/^#[0-9a-f]{6}$/;
const themeOf=id=>Object.fromEntries(PARTS.map((k,i)=>[k,THEMES[id][i]]));
// Solo pasan colores válidos: también se usa con lo que llega por la red
function cleanTheme(x){
 x=x&&typeof x==='object'?x:{};const c=x.c&&PARTS.every(k=>HEX.test(x.c[k]))?Object.fromEntries(PARTS.map(k=>[k,x.c[k]])):null;
 const id=x.id==='propio'&&c||Object.hasOwn(THEMES,String(x.id))?x.id:'azul';return{id,c};
}
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const mixed=(a,b,k)=>{const x=rgb(a),y=rgb(b);return'#'+x.map((v,i)=>Math.round(v+(y[i]-v)*k).toString(16).padStart(2,'0')).join('')};
const lum=h=>{const[r,g,b]=rgb(h).map(v=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b};
const contrast=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
// «azul» es el aspecto de style.css, que sigue el modo claro u oscuro de cada dispositivo
function applyTheme(x){
 const{id,c:own}=cleanTheme(x),st=document.documentElement.style,c=id==='azul'?null:id==='propio'?own:themeOf(id);
 const v=c&&{...c,dim:mixed(c.ink,c.card,.3),edge:mixed(c.line,c.ink,.35),
  text:[0,.2,.4,.6,.8].map(k=>mixed(c.main,c.ink,k)).find(v=>Math.min(contrast(v,c.card),contrast(v,c.bg))>=4.5)||c.ink,onmain:contrast('#ffffff',c.main)>=contrast('#14213d',c.main)?'#ffffff':'#14213d'};
 for(const k of[...PARTS,'dim','edge','text','onmain'])if(v)st.setProperty('--'+k,v[k]);else st.removeProperty('--'+k);
 st.colorScheme=c?lum(c.bg)<.2?'dark':'light':'';
 for(const m of document.querySelectorAll('meta[name=theme-color]')){m.dataset.own=m.dataset.own||m.content;m.content=c?c.bg:m.dataset.own}
}
// Paleta del tema personalizado: una fila por luminosidad, grises y nueve tonos
const hsl=(h,s,l)=>'#'+[0,8,4].map(n=>{const k=(n+h/30)%12;return Math.round(255*(l-s*Math.min(l,1-l)*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0')}).join('');
const PALETTE=[.96,.86,.7,.5,.36,.24,.12].flatMap((l,i)=>[i?hsl(0,0,l):'#ffffff',...[0,25,45,95,160,190,217,260,325].map(h=>hsl(h,.72,l))]);
// Sección «Tema» del administrador. get(): tema de la sala; set(t): lo guarda y lo envía
function themeEditor(get,set){
 let part='main';const own=()=>{const x=get();return x.id==='propio'?x.c:x.id==='azul'?x.c||themeOf('azul'):themeOf(x.id)};
 const strip=c=>`linear-gradient(90deg,${c.bg} 0 25%,${c.card} 0 50%,${c.soft} 0 75%,${c.main} 0)`;
 const put=(v,live)=>{const c={...get().c,[part]:v};if(live)applyTheme({id:'propio',c});else set({id:'propio',c})};
 const cells=PALETTE.map(v=>{const b=make('button');b.type='button';b.style.background=v;b.dataset.v=v;b.setAttribute('aria-label',v);b.onclick=()=>put(v);return b});$('thC').append(...cells);
 for(const b of $('thS').children)b.onclick=()=>{const x=get(),id=b.dataset.id;set({id,c:id==='propio'?x.c||own():x.c})};
 for(const b of $('thP').children)b.onclick=()=>{part=b.dataset.k;paint()};
 $('thX').oninput=e=>put(e.target.value,true);$('thX').onchange=e=>put(e.target.value);
 const paint=()=>{
  const x=get();
  for(const b of $('thS').children){const id=b.dataset.id;b.setAttribute('aria-pressed',id===x.id);b.firstChild.style.background=id==='propio'?x.c?strip(x.c):'conic-gradient(red,#fc0,#0a0,#0bd,#22f,#d0c,red)':strip(themeOf(id))}
  $('thE').hidden=x.id!=='propio';if(x.id!=='propio')return;
  for(const b of $('thP').children){b.setAttribute('aria-pressed',b.dataset.k===part);b.firstChild.style.background=x.c[b.dataset.k]}
  for(const b of cells)b.setAttribute('aria-pressed',b.dataset.v===x.c[part]);$('thX').value=x.c[part];
  const low=['bg','card','soft'].filter(k=>contrast(x.c.ink,x.c[k])<4.5).map(k=>$('thP').querySelector(`[data-k=${k}]`).textContent.toLowerCase());
  $('thW').hidden=!low.length;$('thW').textContent=low.length?t`Las letras se leen mal sobre: ${low.join(', ')}. Elige colores con más contraste.`:'';
 };
 return paint;
}
