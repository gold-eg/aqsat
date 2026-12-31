/* أقساطي — Service Worker
   بيخلي التطبيق يفتح من غير إنترنت، وبيجيب أي تحديث أول ما يكون فيه نت. */
var CACHE = "aqsati-v64";
var ASSETS = [
  "./app.html",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png",
  "./apple-touch-icon.png"
];

self.addEventListener("install", function(e){
  e.waitUntil(
    caches.open(CACHE).then(function(c){
      /* كل ملف لوحده، عشان لو واحد ناقص ما يفشلش التثبيت كله */
      return Promise.all(ASSETS.map(function(u){
        return c.add(new Request(u, { cache:"reload" })).catch(function(){});
      }));
    }).then(function(){ return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.map(function(k){ if(k !== CACHE) return caches.delete(k); }));
    }).then(function(){ return self.clients.claim(); })
  );
});

function cacheFirst(req){
  return caches.match(req).then(function(hit){
    if(hit) return hit;
    return fetch(req).then(function(res){
      if(res && res.status === 200 && res.type !== "opaque"){
        var copy = res.clone();
        caches.open(CACHE).then(function(c){ c.put(req, copy).catch(function(){}); });
      }
      return res;
    }).catch(function(){ return hit; });
  });
}

function networkFirst(req){
  return fetch(req).then(function(res){
    if(res && res.status === 200){
      var copy = res.clone();
      caches.open(CACHE).then(function(c){ c.put(req, copy).catch(function(){}); });
    }
    return res;
  }).catch(function(){
    return caches.match(req).then(function(hit){
      return hit || caches.match("./app.html");
    });
  });
}

self.addEventListener("fetch", function(e){
  var req = e.request;
  if(req.method !== "GET") return;
  var url;
  try{ url = new URL(req.url); }catch(err){ return; }

  /* خطوط جوجل: كاش أول مرة وبعدها من الكاش */
  if(url.host.indexOf("fonts.googleapis.com") !== -1 || url.host.indexOf("fonts.gstatic.com") !== -1){
    e.respondWith(cacheFirst(req));
    return;
  }
  if(url.origin !== location.origin) return;

  if(req.mode === "navigate"){
    e.respondWith(networkFirst(req));
    return;
  }
  e.respondWith(cacheFirst(req));
});
