self.addEventListener("install", e => {
  e.waitUntil(
    caches.open("tile-store").then(cache => {
      return cache.addAll([
        "/",
        "/index.html",
        "/style.css",
        "/script.js"
      ]);
    })
  );
});