/* BS5: service worker để ứng dụng đã cài vẫn mở được khi mất mạng. Quy tắc nằm ở sw-quy-tac.js (có test). */
importScripts("/sw-quy-tac.js");

var Q = self.ClubMatchSW;

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches
      .open(Q.CACHE_VO)
      .then(function (cache) {
        return cache.addAll(Q.TAI_TRUOC);
      })
      .then(function () {
        return self.skipWaiting();
      }),
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches
      .keys()
      .then(function (tenCache) {
        return Promise.all(Q.cacheCanXoa(tenCache).map(function (ten) { return caches.delete(ten); }));
      })
      .then(function () {
        return self.clients.claim();
      }),
  );
});

self.addEventListener("fetch", function (event) {
  var yeuCau = event.request;
  var loai = Q.phanLoai(yeuCau, self.location.origin);
  if (loai === "bo_qua") return; // không respondWith: trình duyệt tự xử lý, không có gì được lưu.

  if (loai === "tinh") {
    event.respondWith(
      caches.match(yeuCau).then(function (da) {
        if (da) return da;
        return fetch(yeuCau).then(function (phanHoi) {
          if (Q.duocLuu(phanHoi)) {
            var ban = phanHoi.clone();
            event.waitUntil(caches.open(Q.CACHE_TINH).then(function (cache) { return cache.put(yeuCau, ban); }));
          }
          return phanHoi;
        });
      }),
    );
    return;
  }

  // dieu_huong: phản hồi mạng trả thẳng, KHÔNG lưu. Chỉ khi fetch ném lỗi (mất mạng) mới dùng trang offline.
  event.respondWith(
    fetch(yeuCau).catch(function () {
      return caches.match(Q.TRANG_OFFLINE, { cacheName: Q.CACHE_VO });
    }),
  );
});
