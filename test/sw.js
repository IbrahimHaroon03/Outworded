// Lets the installed app open without a connection. The page always comes from the network when it can, so updates
// arrive as normal; the saved copy is only used offline or on a very slow connection.
const C='outwordedtest-1',FONTS='https://fonts.googleapis.com/css2?family=Lilita+One&family=Rubik:wght@400;500;700&display=swap';
const slow=ms=>new Promise((_,no)=>setTimeout(no,ms));
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(C);await c.put('page',await fetch('./',{cache:'no-cache'}).then(r=>{if(!r.ok)throw r.status;return r}));
  try{const r=await fetch(FONTS);await c.put(FONTS,r.clone());const css=await r.text();
    await Promise.all(css.split('@font-face').filter(x=>x.includes('U+0000-00FF')).map(x=>x.match(/url\((https:[^)]+)\)/)?.[1]).filter(Boolean).map(async u=>c.put(u,await fetch(u))))}catch{}
  self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k!==C&&k.startsWith('outwordedtest-'))await caches.delete(k);await self.clients.claim()})()));
async function page(e){const c=await caches.open(C);
  const net=fetch(e.request).then(async r=>{if(r.ok)await c.put('page',r.clone());return r});e.waitUntil(net.catch(()=>{}));
  try{return await Promise.race([net,slow(6000)])}catch{return await c.match('page')||net}}
async function font(e){const c=await caches.open(C),hit=await c.match(e.request.url);if(hit)return hit;const r=await fetch(e.request);if(r.ok)e.waitUntil(c.put(e.request.url,r.clone()));return r}
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET')return;
  if(e.request.mode==='navigate'&&/\/(tv|email)\/?$/i.test(u.pathname))return;                      // the TV's short address and the page that emails open aren't the game's page
  if(e.request.mode==='navigate'&&u.origin===location.origin)e.respondWith(page(e));
  else if(u.origin===location.origin&&/\/(defs|pics)\//.test(u.pathname))e.respondWith(font(e));       // definitions and pictures already seen work offline
  else if(/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))e.respondWith(font(e))});

// Notifications (cloudflare/ sends them). Nothing shows if the app is already open in front of them, as it says so itself.
self.addEventListener('push',e=>e.waitUntil((async()=>{let m;try{m=e.data.json()}catch{return}
  const open=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  if(open.some(c=>c.visibilityState==='visible')&&!/iP(hone|ad)|Macintosh/.test(navigator.userAgent))return; // Apple stops sending if any are kept quiet
  await self.registration.showNotification(m.title,{body:m.body,tag:m.tag,renotify:true,icon:'icon-ow-192.png',badge:'badge-ow.png',data:{open:m.open,until:m.until}})})()));
self.addEventListener('notificationclick',e=>{e.notification.close();const{open,until}=e.notification.data||{},to=until&&Date.now()>until?'':String(open||'');
  e.waitUntil((async()=>{const c=(await self.clients.matchAll({type:'window',includeUncontrolled:true}))[0];
    if(c){await c.focus();c.postMessage({open:to})}else await self.clients.openWindow('./'+to)})())});
