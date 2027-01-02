// Self-hosted EBingo: serves the site and introduces the devices to each other (PeerServer at /peerjs).
// The game neither goes through here nor is stored: it travels directly between the browsers.
const path=require('path'),express=require('express'),{ExpressPeerServer}=require('peer');
const root=path.join(__dirname,'..'),port=+process.env.PORT||8080;
// Your own STUN/TURN servers, as JSON. Without them, the PeerJS defaults are used
let ice=null;if(process.env.ICE_SERVERS)try{ice=JSON.parse(process.env.ICE_SERVERS)}catch{console.error('ICE_SERVERS is not valid JSON');process.exit(1)}
const app=express();app.disable('x-powered-by');app.set('trust proxy',true);
app.get('/config.js',(q,r)=>r.type('js').set('Cache-Control','no-cache').send(
`window.EBINGO={host:location.hostname,port:+location.port||(location.protocol==='https:'?443:80),path:'/peerjs',secure:location.protocol==='https:'${ice?`,config:${JSON.stringify({iceServers:ice}).replace(/</g,'\\u003c')}`:''}};`));
app.get('/health',(q,r)=>r.send('ok'));
// Only the site files: no tests, no this folder, no .git
const fresh={index:false,setHeaders:r=>r.set('Cache-Control','no-cache')};
for(const d of['js','vendor'])app.use('/'+d,express.static(path.join(root,d),fresh));
for(const f of['index.html','style.css','sw.js','manifest.webmanifest','icon-192.png','icon-512.png','LICENSE'])app.get('/'+f,(q,r)=>r.set('Cache-Control','no-cache').sendFile(path.join(root,f)));
app.get('/',(q,r)=>r.set('Cache-Control','no-cache').sendFile(path.join(root,'index.html')));
const server=app.listen(port,()=>console.log(`EBingo at http://localhost:${port}`));
app.use('/peerjs',ExpressPeerServer(server,{path:'/',proxied:true,allow_discovery:false}));
for(const s of['SIGTERM','SIGINT'])process.on(s,()=>process.exit(0));
