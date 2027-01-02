// Servidor propio de EBingo: sirve la web y presenta a los dispositivos entre sí (PeerServer en /peerjs).
// La partida no pasa por aquí ni se guarda: va directa entre los navegadores.
const path=require('path'),express=require('express'),{ExpressPeerServer}=require('peer');
const root=path.join(__dirname,'..'),port=+process.env.PORT||8080;
// Servidores STUN/TURN propios, en JSON. Sin ellos se usan los que trae PeerJS
let ice=null;if(process.env.ICE_SERVERS)try{ice=JSON.parse(process.env.ICE_SERVERS)}catch{console.error('ICE_SERVERS no es un JSON válido');process.exit(1)}
const app=express();app.disable('x-powered-by');app.set('trust proxy',true);
app.get('/config.js',(q,r)=>r.type('js').set('Cache-Control','no-cache').send(
`window.EBINGO={host:location.hostname,port:+location.port||(location.protocol==='https:'?443:80),path:'/peerjs',secure:location.protocol==='https:'${ice?`,config:${JSON.stringify({iceServers:ice}).replace(/</g,'\\u003c')}`:''}};`));
app.get('/salud',(q,r)=>r.send('ok'));
// Solo los archivos de la web: ni pruebas, ni esta carpeta, ni .git
const fresh={index:false,setHeaders:r=>r.set('Cache-Control','no-cache')};
for(const d of['js','vendor'])app.use('/'+d,express.static(path.join(root,d),fresh));
for(const f of['index.html','style.css','sw.js','manifest.webmanifest','icon-192.png','icon-512.png','LICENSE'])app.get('/'+f,(q,r)=>r.set('Cache-Control','no-cache').sendFile(path.join(root,f)));
app.get('/',(q,r)=>r.set('Cache-Control','no-cache').sendFile(path.join(root,'index.html')));
const server=app.listen(port,()=>console.log(`EBingo en http://localhost:${port}`));
app.use('/peerjs',ExpressPeerServer(server,{path:'/',proxied:true,allow_discovery:false}));
for(const s of['SIGTERM','SIGINT'])process.on(s,()=>process.exit(0));
