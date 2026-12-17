const BASE=new URL(self.registration.scope).pathname;
const T={html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',js:'text/javascript; charset=utf-8',json:'application/json',svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',gif:'image/gif',ico:'image/x-icon',woff:'font/woff',woff2:'font/woff2',mp4:'video/mp4',txt:'text/plain; charset=utf-8',md:'text/plain; charset=utf-8'};
const db=()=>new Promise((y,n)=>{const r=indexedDB.open('prototype-lock',1);r.onupgradeneeded=()=>r.result.createObjectStore('k');r.onsuccess=()=>y(r.result);r.onerror=()=>n(r.error)});
const op=async(m,f)=>{const d=await db();return new Promise((y,n)=>{const r=f(d.transaction('k',m).objectStore('k'));r.onsuccess=()=>{d.close();y(r.result)};r.onerror=()=>n(r.error)})};
const open=async(k,r)=>{const b=new Uint8Array(await r.arrayBuffer());return crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},k,b.slice(12))};
let state=null;
async function load(){const s=await op('readonly',o=>o.get(BASE));if(!s||s.exp<Date.now())return null;
 const r=await fetch(BASE+'e/manifest.bin',{cache:'no-store'});if(!r.ok)throw Error('manifest');
 try{return{key:s.key,exp:s.exp,files:JSON.parse(new TextDecoder().decode(await open(s.key,r)))}}catch{await op('readwrite',o=>o.delete(BASE));return null}}
const get=()=>{state=state||load().catch(e=>{state=null;throw e});return state};
async function handle(req,url){
 let s=await get();if(s&&s.exp<Date.now()){state=null;s=null}if(!s){state=null;return fetch(req)}
 if(req.mode==='navigate'){state=null;s=await get();if(!s){state=null;return fetch(req)}}
 let p=decodeURIComponent(url.pathname.slice(BASE.length));if(p===''||p.endsWith('/'))p+='index.html';
 if(!s.files[p]&&s.files[p+'/index.html'])return Response.redirect(url.pathname+'/'+url.search,302);
 if(!s.files[p]&&s.files[p+'.html'])p+='.html';
 if(!s.files[p])return new Response('Not found',{status:404});
 const r=await fetch(BASE+'e/'+s.files[p]+'.bin');if(!r.ok)return new Response('Unavailable',{status:502});
 return new Response(await open(s.key,r),{headers:{'Content-Type':T[p.split('.').pop().toLowerCase()]||'application/octet-stream','Cache-Control':'no-store'}})}
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(u.origin!==location.origin||!u.pathname.startsWith(BASE)||e.request.method!=='GET'||u.pathname.startsWith(BASE+'e/')||u.pathname===BASE+'sw.js')return;e.respondWith(handle(e.request,u))});
