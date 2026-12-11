'use strict';
// Version identifies the reviewed asset tree. Bump whenever cached content changes.
const CACHE = 'psychkarma-overload-phase2-archive03-r2';
const URLS = [
  "./",
  "./edition02/",
  "./edition03/",
  "./edition03/index.html",
  "./edition03/archive.css",
  "./edition03/archive.js",
  "./edition03/archive.svg",
  "./edition03/workstation/",
  "./edition03/workstation/index.html",
  "./edition03/workstation/desktop.css",
  "./edition03/workstation/desktop.js",
  "./volume00/",
  "./app.js",
  "./assets/arcade.svg",
  "./assets/archive.svg",
  "./assets/avatar.png",
  "./assets/avatar.svg",
  "./assets/banner.svg",
  "./assets/lab.svg",
  "./assets/masks.svg",
  "./assets/overload/arcade.gif",
  "./assets/overload/arcade.png",
  "./assets/overload/archive.gif",
  "./assets/overload/archive.png",
  "./assets/overload/dialup-disco.mp3",
  "./assets/overload/eclipse.gif",
  "./assets/overload/eclipse.png",
  "./assets/overload/foundry.gif",
  "./assets/overload/foundry.png",
  "./assets/overload/icon-192.png",
  "./assets/overload/icon-512.png",
  "./assets/overload/noir.gif",
  "./assets/overload/noir.png",
  "./assets/overload/oracle.gif",
  "./assets/overload/oracle.png",
  "./assets/overload/profile-banner.gif",
  "./assets/overload/red-eclipse.mp3",
  "./assets/overload/signal.gif",
  "./assets/overload/signal.png",
  "./assets/overload/the-last-machine.mp3",
  "./assets/overload/velvet-static.mp3",
  "./assets/radio.svg",
  "./assets/toolbox.svg",
  "./classic01.html",
  "./edition02/assets/alchemist.svg",
  "./edition02/assets/architect.svg",
  "./edition02/assets/beautiful-bugs.mp3",
  "./edition02/assets/beautiful-bugs.mp4",
  "./edition02/assets/city.svg",
  "./edition02/assets/comic-01.svg",
  "./edition02/assets/comic-02.svg",
  "./edition02/assets/comic-03.svg",
  "./edition02/assets/comic-04.svg",
  "./edition02/assets/comic-05.svg",
  "./edition02/assets/comic-06.svg",
  "./edition02/assets/comic-07.svg",
  "./edition02/assets/comic-08.svg",
  "./edition02/assets/comic-09.svg",
  "./edition02/assets/comic-10.svg",
  "./edition02/assets/comic-11.svg",
  "./edition02/assets/comic-12.svg",
  "./edition02/assets/cover.svg",
  "./edition02/assets/last-train.mp3",
  "./edition02/assets/last-train.mp4",
  "./edition02/assets/mentalist.svg",
  "./edition02/assets/negotiator.svg",
  "./edition02/assets/rebel.svg",
  "./edition02/assets/signal-kit.py",
  "./edition02/assets/tracks.json",
  "./edition02/assets/trickster.svg",
  "./edition02/assets/wildcard.svg",
  "./edition02/district.css",
  "./edition02/district.js",
  "./edition02/index.html",
  "./index.html",
  "./manifest.webmanifest",
  "./style.css",
  "./volume00/app.js",
  "./volume00/assets/arcade.svg",
  "./volume00/assets/archive.svg",
  "./volume00/assets/avatar.png",
  "./volume00/assets/avatar.svg",
  "./volume00/assets/banner.svg",
  "./volume00/assets/lab.svg",
  "./volume00/assets/masks.svg",
  "./volume00/assets/radio.svg",
  "./volume00/assets/toolbox.svg",
  "./volume00/index.html",
  "./volume00/style.css"
];
const KNOWN = new Set(URLS.map(path => new URL(path, self.registration.scope).href));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(URLS.map(path => new Request(new URL(path, self.registration.scope), {cache: 'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('psychkarma-overload-') && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
async function offlineRange(response, header) {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(header.trim());
  const blob = await response.blob(), size = blob.size;
  const invalid = () => new Response(null, {status:416,headers:{'Content-Range':`bytes */${size}`,'Accept-Ranges':'bytes'}});
  if (!match || (!match[1] && !match[2]) || size === 0) return invalid();
  let start, end;
  if (!match[1]) {
    const count = Number(match[2]);
    if (!Number.isSafeInteger(count) || count <= 0) return invalid();
    start = Math.max(0,size-count); end = size-1;
  } else {
    start = Number(match[1]);
    const requestedEnd = match[2] ? Number(match[2]) : size-1;
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(requestedEnd)) return invalid();
    end = Math.min(requestedEnd,size-1);
  }
  if (start<0 || start>=size || end<start) return invalid();
  return new Response(blob.slice(start,end+1),{status:206,headers:{
    'Content-Type':response.headers.get('Content-Type')||'application/octet-stream',
    'Content-Range':`bytes ${start}-${end}/${size}`,
    'Content-Length':String(end-start+1),'Accept-Ranges':'bytes'
  }});
}
self.addEventListener('fetch',event=>{
  const request=event.request;
  if (request.method!=='GET'||!KNOWN.has(request.url)) return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE), saved=await cache.match(request.url);
    if(!saved)return fetch(request);
    const range=request.headers.get('Range');
    return range===null?saved:offlineRange(saved,range);
  })());
});
