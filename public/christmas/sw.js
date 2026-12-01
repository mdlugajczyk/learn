const VERSION = 'b5ef59cb6875';
const CACHE = `elf-workshop-${VERSION}`;
self.addEventListener('install',event=>event.waitUntil((async()=>{const response=await fetch('./offline-pack.json',{cache:'no-store'});if(!response.ok)throw new Error('Offline pack unavailable');const pack=await response.json();if(pack.version!==VERSION)throw new Error('Offline pack version mismatch');const cache=await caches.open(CACHE);try{await cache.addAll(['./',...pack.assets.map(asset=>`./${asset.path}`)]);}catch(error){await caches.delete(CACHE);throw error;}await self.skipWaiting();})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith('elf-workshop-')&&key!==CACHE)await caches.delete(key);await self.clients.claim();})()));
self.addEventListener('message',event=>{if(event.data==='CHECK'&&event.ports[0])event.ports[0].postMessage({ready:true});});
self.addEventListener('fetch',event=>{if(event.request.method!=='GET'||new URL(event.request.url).origin!==self.location.origin)return;event.respondWith((async()=>{const cache=await caches.open(CACHE);return await cache.match(event.request)||fetch(event.request);})());});
