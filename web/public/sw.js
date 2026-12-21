/* BS5: service worker để ứng dụng đã cài vẫn mở được khi mất mạng. Quy tắc nằm ở sw-quy-tac.js (có test). */
importScripts("/sw-quy-tac.js");

var Q = self.ClubMatchSW;

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches
      .open(Q.CACHE_VO)
      .then(function (cache) {
        // Trang offline là bắt buộc; biểu tượng chỉ là phụ (một tệp 404 không được làm hỏng việc cài).
        return cache.addAll([Q.TRANG_OFFLINE]).then(function () {
          return Promise.all(Q.TAI_TRUOC.slice(1).map(function (u) { return cache.add(u).catch(function () {}); }));
        });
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
            event.waitUntil(
              caches.open(Q.CACHE_TINH).then(function (cache) {
                return cache.put(yeuCau, ban).then(function () {
                  return cache.keys().then(function (ks) {
                    return Promise.all(ks.slice(0, Math.max(0, ks.length - Q.GIOI_HAN_TINH)).map(function (k) { return cache.delete(k); }));
                  });
                });
              }),
            );
          }
          return phanHoi;
        });
      }),
    );
    return;
  }

  // dieu_huong: phản hồi mạng trả thẳng, KHÔNG lưu. Chỉ khi fetch ném lỗi (mất mạng) mới dùng trang offline.
  function trangOffline() {
    return caches.match(Q.TRANG_OFFLINE, { cacheName: Q.CACHE_VO }).then(function (r) { return r || Response.error(); });
  }
  event.respondWith(
    fetch(yeuCau).then(
      function (phanHoi) { return Q.nenDungTrangOffline(phanHoi) ? trangOffline() : phanHoi; },
      trangOffline,
    ),
  );
});

// NF3: tin đẩy của ClubMatch (Web Push). Nội dung là câu chung của loại thông báo; bấm thì mở trang thông báo.
self.addEventListener("push", function (event) {
  var tin = Q.docTinDay(event.data ? event.data.text() : "");
  event.waitUntil(
    self.registration.showNotification(tin.title, {
      body: tin.body,
      tag: tin.tag,
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      data: { url: tin.url },
    }),
  );
});

self.addEventListener("notificationclick", function (event) {
  event.notification.close();
  var url = Q.docTinDay(JSON.stringify({ url: event.notification.data && event.notification.data.url })).url;
  // Có sẵn một tab ClubMatch đang ở đúng trang thì đưa lên; còn lại mở tab mới (không tải lại tab đang có bài làm dở).
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (cuaSo) {
      for (var i = 0; i < cuaSo.length; i++) {
        var u = new URL(cuaSo[i].url);
        if (u.origin === self.location.origin && (u.pathname === url || u.pathname === "/en" + url) && "focus" in cuaSo[i]) return cuaSo[i].focus();
      }
      return self.clients.openWindow(url);
    }),
  );
});
