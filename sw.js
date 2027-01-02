// Primero la red, para tener siempre la última versión; sin red, la copia guardada
const C='ebingo',F=['./', 'style.css', 'vendor/lilita.woff2', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'vendor/peerjs.min.js', 'vendor/qr.js', 'config.js', 'js/i18n.js', 'js/cards.js', 'js/ui.js', 'js/theme.js', 'js/game.js', 'js/net.js', 'js/player.js', 'js/operator.js', 'js/main.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'no-cache'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 // Lo del servidor de conexión no se guarda nunca
 const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.includes('/peerjs/'))return;
 e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const k=r.clone();e.waitUntil(caches.open(C).then(c=>c.delete(e.request,{ignoreSearch:true}).then(()=>c.put(e.request,k))))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||(e.request.mode==='navigate'?caches.match('./'):0)||Response.error())));
});
