/* Rolling Christmas service worker — caches the game shell
   (page + local assets) so the installed PWA loads offline. The page
   itself is network-first (so updates reach players); local assets are
   cache-first. No external resources exist — three.js is vendored.
   v1: first publish. v2: shadow-hole fix (normalBias + contact blob),
   40px top-bar shift, version stamp on the initial page. v3: candles and
   decor rollable, weighted items, simplified top bar, patterned layouts +
   big set pieces + animatronic elves, bottom-menu clearance, top-bar
   progress back, per-biome starting views + 2.3s fly-through, coiled
   garlands unfurling to max 6 drapes, tree-only lighting effects,
   topper pick from a ring of 10 with cinematic fly-up, toy-train
   roll-up fix, decluttered topper selection. v4: Bubu Car gyro steering
   ported to the ball (persisted Settings toggle, off by default),
   gear-icon Settings entry in the hamburger menu, Sound moved into
   Settings. v5: performance pass (shadow map 1024, indexed geometry,
   InstancedMesh ball items, glitter 150, adaptive DPR 0.75 s window,
   particle-buffer fix), arrow-on-carpet z-order fix, fake blob shadows
   under floor items (footprint-matched, opacity 1.0), garlands cut to
   ~20% and doubled in size, under-table roll-under for legged tops.
   v6: signature movers (workshop train runs its loop, garden reindeer
   and sleigh split into two objects at 0.8 m/s, kitchen mouse and cats
   chase), decoration camera clamped to the front 180 degrees with
   bounce at the edges, mover-path clip fixes (chase route moved west,
   sleigh loop shifted), type-aware spawn clearance around mover
   routes. */
var CACHE = "rolling-christmas-v6";
var SHELL = [
  "./",
  "./index.html",
  "./assets/apple-touch-icon.png",
  "./assets/favicon-32.png",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/icon-maskable-512.png",
  "./assets/manifest.webmanifest",
  "./assets/sw.js",
  "./assets/three.min.js"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) { return cache.addAll(SHELL); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  if (event.request.method !== "GET") return;
  var url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return; // external: network only
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request).then(function (resp) {
        var copy = resp.clone();
        caches.open(CACHE).then(function (cache) { cache.put("./index.html", copy); });
        return resp;
      }).catch(function () { return caches.match("./index.html"); })
    );
    return;
  }
  event.respondWith(
    caches.match(event.request).then(function (hit) {
      if (hit) return hit;
      return fetch(event.request).then(function (resp) {
        if (resp && resp.ok) {
          var copy = resp.clone();
          caches.open(CACHE).then(function (cache) { cache.put(event.request, copy); });
        }
        return resp;
      });
    })
  );
});
