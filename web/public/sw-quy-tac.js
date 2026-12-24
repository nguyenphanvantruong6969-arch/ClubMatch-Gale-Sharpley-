/*
 * BS5: quy tắc định tuyến của service worker, tách riêng để kiểm thử bằng vitest (không cần trình duyệt).
 * `sw.js` nạp tệp này bằng importScripts; test nạp bằng require.
 *
 * QUYỀN RIÊNG TƯ (mặc định, máy dùng chung ở trường): KHÔNG BAO GIỜ lưu HTML đã đăng nhập hay phản hồi API.
 *  - Chỉ lưu "cache-first": /_next/static/* (tệp băm theo nội dung, công khai) và biểu tượng.
 *  - Điều hướng (mở trang): luôn đi mạng trước; chỉ khi mạng đứt mới trả trang /offline.html đã lưu sẵn (tĩnh, công khai).
 *  - Mọi yêu cầu khác (API, RSC, ảnh động, POST...) service worker không đụng tới.
 * Đổi PHIEN_BAN khi đổi danh sách tải trước hoặc trang offline; lần kích hoạt sau sẽ xoá cache cũ.
 */
(function (goc) {
  var PHIEN_BAN = "v3";
  var TIEN_TO = "clubmatch-";
  var CACHE_VO = TIEN_TO + "vo-" + PHIEN_BAN; // tải trước lúc cài: trang offline + biểu tượng
  var CACHE_TINH = TIEN_TO + "tinh-" + PHIEN_BAN; // lưu dần: /_next/static/*
  var TRANG_OFFLINE = "/offline.html";
  var BIEU_TUONG = ["/icon-192.png", "/icon-512.png", "/icon-maskable-512.png", "/logo.svg"];
  var TAI_TRUOC = [TRANG_OFFLINE].concat(BIEU_TUONG);
  var GIOI_HAN_TINH = 150; // số tệp tối đa trong CACHE_TINH; vượt thì xoá tệp cũ nhất (mỗi lần triển khai sinh tệp băm mới)

  /** "tinh" = cache-first; "dieu_huong" = mạng trước, đứt thì trang offline; "bo_qua" = không can thiệp. */
  function phanLoai(yeuCau, goc_) {
    if (!yeuCau || yeuCau.method !== "GET") return "bo_qua";
    var u;
    try {
      u = new URL(yeuCau.url);
    } catch {
      return "bo_qua";
    }
    if (u.origin !== goc_) return "bo_qua";
    var p = u.pathname;
    if (p.indexOf("/_next/static/") === 0) return "tinh";
    if (BIEU_TUONG.indexOf(p) !== -1) return "tinh";
    if (yeuCau.mode === "navigate") return "dieu_huong";
    return "bo_qua";
  }

  /** Chỉ lưu phản hồi thành công, cùng nguồn, và máy chủ không cấm lưu (no-store / private). */
  function duocLuu(phanHoi) {
    if (!phanHoi || !phanHoi.ok || phanHoi.redirected || phanHoi.type === "opaque" || phanHoi.type === "opaqueredirect" || phanHoi.type === "error") return false;
    var cc = (phanHoi.headers && phanHoi.headers.get && phanHoi.headers.get("Cache-Control")) || "";
    return !/no-store|private/i.test(cc) && !(phanHoi.headers.has && phanHoi.headers.has("Set-Cookie"));
  }

  /** Máy chủ/cổng trả lỗi hoặc trang chắn của wifi công cộng khi mở trang: coi như mất mạng. */
  function nenDungTrangOffline(phanHoi) {
    return !phanHoi || phanHoi.status === 502 || phanHoi.status === 503 || phanHoi.status === 504;
  }

  /** Cache nào còn giữ khi kích hoạt: chỉ hai cache của phiên bản hiện tại; cache "clubmatch-*" khác bị xoá. */
  function cacheCanXoa(tenCacheDangCo) {
    return tenCacheDangCo.filter(function (ten) {
      return ten.indexOf(TIEN_TO) === 0 && ten !== CACHE_VO && ten !== CACHE_TINH;
    });
  }

  /**
   * NF3: dữ liệu của một tin đẩy -> nội dung hiện lên. Chỉ nhận chuỗi; đường dẫn phải là đường dẫn trong cùng trang ("/..." nhưng
   * không phải "//..."), nếu không thì mở trang thông báo. Dữ liệu hỏng vẫn hiện một câu chung, không bao giờ ném lỗi.
   */
  function docTinDay(chu) {
    var mac = { title: "ClubMatch", body: "", url: "/thong-bao", tag: "clubmatch" };
    var d;
    try {
      d = JSON.parse(chu || "{}");
    } catch {
      return mac;
    }
    if (!d || typeof d !== "object") return mac;
    var chuoi = function (v, toiDa, macDinh) { return typeof v === "string" && v.length > 0 ? v.slice(0, toiDa) : macDinh; };
    var url = mac.url;
    if (typeof d.url === "string" && d.url.charAt(0) === "/" && !/[\s\\]/.test(d.url)) {
      try {
        var goc_ = "https://clubmatch.invalid";
        var u = new URL(d.url, goc_);
        if (u.origin === goc_) url = u.pathname + u.search + u.hash;
      } catch {
        url = mac.url;
      }
    }
    return { title: chuoi(d.title, 80, mac.title), body: chuoi(d.body, 240, mac.body), url: url, tag: chuoi(d.tag, 64, mac.tag) };
  }

  var xuat = {
    PHIEN_BAN: PHIEN_BAN,
    TIEN_TO: TIEN_TO,
    CACHE_VO: CACHE_VO,
    CACHE_TINH: CACHE_TINH,
    TRANG_OFFLINE: TRANG_OFFLINE,
    TAI_TRUOC: TAI_TRUOC,
    phanLoai: phanLoai,
    duocLuu: duocLuu,
    cacheCanXoa: cacheCanXoa,
    GIOI_HAN_TINH: GIOI_HAN_TINH,
    nenDungTrangOffline: nenDungTrangOffline,
    docTinDay: docTinDay,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = xuat;
  else goc.ClubMatchSW = xuat;
})(typeof self !== "undefined" ? self : this);
