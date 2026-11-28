// PomBuddy: limpeza de caches legados e navegação sempre atualizada.
const VERSION='pombuddy-clean-2026-11-28';
self.addEventListener('install',event=>{event.waitUntil(self.skipWaiting())});
self.addEventListener('activate',event=>{event.waitUntil((async()=>{for(const key of await caches.keys()){if(key.startsWith('pombuddy-'))await caches.delete(key)}await self.clients.claim()})())});
self.addEventListener('fetch',event=>{if(event.request.mode==='navigate'&&event.request.method==='GET'){event.respondWith(fetch(event.request,{cache:'no-store'}))}});
