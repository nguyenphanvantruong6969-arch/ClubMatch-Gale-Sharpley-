/* js/dang_ky_nen.js — DK3-L3: nền của cổng đăng ký (dang_ky.html): dựng DOM an toàn, gọi API, đăng nhập, khởi tạo.
   Mọi chữ do người dùng nhập đi qua textContent (không innerHTML). Mỗi khung: tối đa MỘT nút vàng (D37). */
(function (global) {
  "use strict";
  const DK = global.DK = { S: { token: null, vai: null, ten: "", tt: null } };

  /* h("div.lop#id", {thuộc tính}, ...con) — con là chuỗi hoặc nút. */
  DK.h = function (tag, thuoc, ...con) {
    const m = String(tag).match(/^([a-z0-9]+)((?:[.#][\w-]+)*)$/i);
    const el = document.createElement(m ? m[1] : "div");
    (m && m[2] ? m[2].match(/[.#][\w-]+/g) : []).forEach((x) => {
      if (x[0] === ".") el.classList.add(x.slice(1)); else el.id = x.slice(1);
    });
    Object.entries(thuoc || {}).forEach(([k, v]) => {
      if (v === null || v === undefined || v === false) return;
      if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else if (k === "value") el.value = v;
      else el.setAttribute(k, v === true ? "" : v);
    });
    con.flat(Infinity).forEach((c) => { if (c !== null && c !== undefined && c !== false) el.append(c.nodeType ? c : String(c)); });
    if (thuoc && thuoc["data-hl"]) DK.capNhatHopLe(el);     // DK8-L5: ô có sẵn giá trị (sửa CLB) được chấm ngay
    return el;
  };
  const h = DK.h;

  DK.loiChu = function (errors) {
    return (errors || []).map((e) => {
      if (typeof e === "string") return e;
      const m = (global.I18N_ERROR_MESSAGES || {})[e.code];
      let t = m ? m.vi : e.code;
      Object.entries(e.params || {}).forEach(([k, v]) => { t = t.replace("{" + k + "}", v); });
      return t;
    }).join(" ");
  };

  DK.goi = async function (ten, ...tham) {
    const r = await global.RBDA.callApi(ten, ...tham);
    if (DK.S.token && !r.ok && r.errors && r.errors.some((e) => e && (e.code === "dk_het_phien_nghi" || e.code === "dk_can_dang_nhap"))) {   // đã đăng xuất (hết giờ) thì lời gọi còn bay không được ghi đè thông báo
      DK.dangXuatCuc(DK.loiChu(r.errors));
    }
    return r;
  };

  DK.thongBao = function (chu, loi) {
    const o = document.getElementById("dkThongBao");
    if (o) { o.textContent = chu || ""; o.className = "dk-thongbao" + (loi ? " la-loi" : chu ? " la-ok" : ""); }
  };

  DK.nutVang = (chu, lam, thuoc) => h("button.btn.btn-primary", Object.assign({ type: "button", onclick: lam }, thuoc), chu);
  DK.nut = (chu, lam, thuoc) => h("button.btn.btn-secondary", Object.assign({ type: "button", onclick: lam }, thuoc), chu);
  DK.nutNhe = (chu, lam, thuoc) => h("button.btn.btn-ghost", Object.assign({ type: "button", onclick: lam }, thuoc), chu);
  DK.truong = (nhan, ten, thuoc) => h("label.dk-truong", {}, h("span", {}, nhan), h("input.dk-nhap", Object.assign({ name: ten }, thuoc)));

  /* Chạy một thao tác của nút: khoá nút khi bận (chống bấm đúp), hiện lỗi/ok ở #dkThongBao; DK8-L5: nút báo đang lưu / xong / lỗi. */
  DK.chay = async function (nut, ham, okChu) {
    DK.thongBao("");                                  // VG2-L3: lỗi của lần trước không ở lại sau một lần lưu thành công
    if (nut) nut.disabled = true;
    try {
      const r = await DK.phanHoi(nut, ham);
      if (r && !r.ok) DK.thongBao(DK.loiChu(r.errors), true);
      else if (okChu) DK.thongBao(okChu);
      return r;
    } finally { if (nut) nut.disabled = false; }
  };

  /* ---------- DK8-L5: phản hồi tích cực (CHỈ cổng; giao diện chính không đổi) ----------
     (a) DK.phanHoi(nut, lam): `.is-luu` lúc đang chạy → `.is-xong` (ok:true) hoặc `.is-loi` (ok:false / ném lỗi) ~0,8 giây. CHỮ nút
         không đổi (dấu vẽ bằng ::after trong CSS); trình đọc màn hình nghe ở vùng riêng #dkPhanHoiLive (ngoài #dkApp nên DK.hien không xoá).
         Nút bị dựng lại ngay sau khi lưu (vẽ lại màn): dấu ✓ chuyển sang nút MỚI cùng id, hoặc cùng chữ nếu chữ ấy là duy nhất.
     (b) dấu hợp lệ theo ĐỊNH DẠNG ở các ô có `data-hl`: chỉ mã học sinh, PIN, tên bắt buộc. KHÔNG gắn cho nguyện vọng, huy chương, đáp án:
         phần mềm không được gợi ý điều em khai (bất biến 2). */
  const MS_DAU = 800;
  let vungDoc = null, henDoc = 0, vuaXong = null;
  const noiDoc = (chu) => {
    if (!vungDoc) { vungDoc = h("div#dkPhanHoiLive.sr-only", { role: "status", "aria-live": "polite" }); document.body.append(vungDoc); }
    vungDoc.textContent = chu;
    clearTimeout(henDoc);
    henDoc = setTimeout(() => { vungDoc.textContent = ""; }, 1500);
  };
  const goDau = (nut) => { clearTimeout(nut.__dkPh); nut.classList.remove("is-luu", "is-xong", "is-loi"); nut.removeAttribute("aria-busy"); };
  const datDau = (nut, lop) => { goDau(nut); nut.classList.add(lop); nut.__dkPh = setTimeout(() => nut.classList.remove(lop), MS_DAU); };
  function chuyenDau(d) {                                                  // d = nút vừa «xong»; trả true khi đã đặt dấu lên nút MỚI
    const app = document.getElementById("dkApp");
    let m = d.id ? app.querySelector("#" + CSS.escape(d.id)) : null;
    if (!m) { const ds = [...app.querySelectorAll("button.btn")].filter((b) => b.textContent.trim() === d.chu); if (ds.length === 1) m = ds[0]; }
    if (!m || m === d.nut) return false;
    datDau(m, "is-xong");
    return true;
  }
  /* Màn quản trị dựng hai pha (khung rỗng rồi mới đổ nội dung) nên chờ các lần đổi DOM trong ≤ 1,5 giây thay vì thử một lần. */
  let theoDoi = null;
  function choNutMoi(d) {
    vuaXong = d;
    if (!theoDoi) { theoDoi = new MutationObserver(() => { if (vuaXong && chuyenDau(vuaXong)) vuaXong = null; }); theoDoi.observe(document.getElementById("dkApp"), { childList: true, subtree: true }); }
    setTimeout(() => { if (vuaXong === d) vuaXong = null; }, 1500);
  }
  function ketThuc(nut, kq) {
    if (nut) { goDau(nut); if (kq) datDau(nut, kq === "xong" ? "is-xong" : "is-loi"); }
    if (!kq) return;
    noiDoc(kq === "xong" ? "Thao tác hoàn tất." : "Thao tác chưa thành công.");
    if (kq !== "xong" || !nut) return;
    const d = { id: nut.id, chu: nut.textContent.trim(), nut };
    if (nut.isConnected || !chuyenDau(d)) choNutMoi(d);
  }
  DK.phanHoi = function (nut, lam) {
    if (nut) { goDau(nut); nut.classList.add("is-luu"); nut.setAttribute("aria-busy", "true"); }
    let p;
    try { p = Promise.resolve(typeof lam === "function" ? lam() : lam); } catch (e) { p = Promise.reject(e); }
    return p.then((r) => { ketThuc(nut, r && r.ok === true ? "xong" : r && r.ok === false ? "loi" : null); return r; },
      (e) => { ketThuc(nut, "loi"); throw e; });
  };

  const QUY_HL = { ma_hs: (v) => v.trim() !== "", pin: (v) => /^\d{4}$/.test(v), ten: (v) => v.trim() !== "" };
  DK.capNhatHopLe = function (o) { const q = QUY_HL[o.getAttribute("data-hl")]; o.classList.toggle("is-hop-le", !!q && q(o.value)); };
  document.addEventListener("input", (e) => { const o = e.target; if (o && o.hasAttribute && o.hasAttribute("data-hl")) DK.capNhatHopLe(o); });

  /* DK8-L1: tên giai đoạn dùng chung (thanh trên, thanh sáu bước, chip ở trang đầu) và «còn N phút/giờ/ngày». */
  DK.TEN_GD = { chuan_bi: "Chuẩn bị", gv_dang_ky: "Giáo viên đăng ký", duyet: "Duyệt CLB", hs_dang_ky: "Học sinh đăng ký",
    nhap_diem: "Nhập điểm", xuat: "Xuất" };
  DK.THU_TU = Object.keys(DK.TEN_GD);
  DK.conLai = function (han) {
    const ms = new Date(han).getTime() - Date.now();
    if (isNaN(ms)) return "";
    if (ms <= 0) return "đã hết hạn";
    const ph = Math.round(ms / 60000);
    return ph < 60 ? "còn " + ph + " phút" : ph < 2880 ? "còn " + Math.floor(ph / 60) + " giờ " + (ph % 60) + " phút" : "còn " + Math.floor(ph / 1440) + " ngày";
  };

  /* DK8-L1: thanh trên dính (v8 `.top`): thương hiệu + chip «Giai đoạn k/6 · tên»; đã đăng nhập thì thêm vai trò, tên, lối về phần mềm
     xếp (chỉ quản trị, DK4-L5) và «Đăng xuất». Nằm ngoài #dkApp để dính ở mép trên; DK.hien đặt nó vào #dkTop. */
  DK.dauTren = function (vaiTro) {
    const tt = DK.S.tt, k = tt && tt.giai_doan ? DK.THU_TU.indexOf(tt.giai_doan) : -1;
    const quanTri = DK.S.vai === "quan_tri";       // VG3: màn quản trị đã có thanh sáu bước và tiêu đề giai đoạn nên thanh trên không nhắc lại
    return h("header.dk-dau", {}, h("div.dk-top-in", {}, h("img.dk-logo", { src: "logo.png", alt: "", width: "32", height: "32" }), h("span.dk-thuong-hieu", {}, "Cổng đăng ký CLB"),
      k >= 0 && !(vaiTro && quanTri) ? h("span.dk-chip" + (k === DK.THU_TU.length - 1 ? ".on" : ".wait"), {}, "Giai đoạn " + (k + 1) + "/" + DK.THU_TU.length + " · " + DK.TEN_GD[tt.giai_doan]) : null,
      vaiTro ? [h("span.dk-gian"), h("div.dk-top-vai", {}, (quanTri ? h("h1.dk-vai", { style: "font-size:inherit;margin:0" }, vaiTro) : h("strong.dk-vai", {}, vaiTro)), DK.S.ten && !vaiTro.startsWith(DK.S.ten) ? h("span.dk-phu", {}, DK.S.ten) : null,
        quanTri ? h("a.dk-ve-phan-mem#dkVePhanMem", { href: "index.html" + location.search }, "← Mở phần mềm xếp CLB") : null),
        DK.nutNhe("Đăng xuất", () => DK.dangXuatCuc())] : null));
  };

  DK.hien = function (...con) {
    const nut = con.flat().filter(Boolean);
    const dau = nut.find((x) => x.classList && x.classList.contains("dk-dau")) || DK.dauTren(null);
    document.getElementById("dkTop").replaceChildren(dau);
    document.getElementById("dkApp").replaceChildren(...nut.filter((x) => x !== dau), h("p#dkThongBao.dk-thongbao", { role: "status" }));
  };

  DK.khung = (tieuDe, ...con) => h("section.dk-khung", {}, tieuDe && tieuDe.nodeType ? tieuDe : h("h1.dk-tieude", {}, tieuDe), ...con);
  DK.theCon = (tieuDe, ...con) => h("section.dk-khung", {}, h("h3", {}, tieuDe), ...con);     // DK8-L2: thẻ nội dung (v8 `.panel`)
  DK.hep = (...con) => h("div.dk-hep", {}, ...con);                 // DK8-L1: cột hẹp giữa trang (≤ 480 px) cho đăng nhập / thiết lập
  const day = (nut) => { nut.classList.add("dk-day"); return nut; };   // nút vàng rộng hết thẻ
  DK.veTrangDau = () => DK.nutNhe("← Về trang chọn vai trò", () => DK.dauTrang());   // D38

  DK.dangXuatCuc = function (chu) {
    clearTimeout(DK.hen);
    if (DK.S.token) DK.goi("dk_dang_xuat", DK.S.token);
    DK.S.token = null; DK.S.vai = null;
    DK.dauTrang().then(() => { if (chu) DK.thongBao(chu, true); });   // sau khi trang đầu dựng xong, nếu không chữ bị xoá theo trang cũ
  };

  /* ---------- trang chọn vai trò, đăng nhập, khởi tạo ---------- */
  DK.dauTrang = async function () {
    DK.S = { token: null, vai: null, ten: "", tt: null };
    const r = await global.RBDA.callApi("dk_trang_thai");
    if (!r.ok) { DK.hien(DK.khung("Cổng đăng ký", h("p", {}, DK.loiChu(r.errors)))); return; }
    DK.S.tt = r.data;
    if (!r.data.khoi_tao) { DK.manKhoiTao(); return; }
    const t = r.data, dem = (n, chu) => (typeof n === "number" ? n + chu : "");
    DK.hien(h("div.dk-dau-trang", {}, h("h1.dk-tieude", {}, "Đăng ký câu lạc bộ"), h("p.dk-phu", {}, "Chọn vai trò.")),
      h("div.dk-cuas", {},
        DK.theVaiTro("Giáo viên", "Đăng ký mở CLB, chọn phòng", DK.chipVai("gv"), dem(t.so_gv, " giáo viên đã đăng ký tài khoản"), () => DK.manDangNhap("giao_vien")),
        DK.theVaiTro("Học sinh", "Chọn CLB theo từng buổi, đăng ký thi", DK.chipVai("hs"), dem(t.so_da_gui, " học sinh đã gửi"), () => DK.manDangNhap("hoc_sinh")),
        DK.theVaiTro("Quản trị", "Phòng, danh sách, duyệt CLB, nhập điểm, xuất sổ", h("span.dk-chip", {}, "Cần mật khẩu"), "", () => DK.manDangNhap("quan_tri"))));
  };

  /* DK8-L1: chip trạng thái của giai đoạn giáo viên / học sinh: «Chưa mở» · «Đang mở · còn N ngày» · «Đã đóng» (v8 `phaseChip`). */
  DK.chipVai = function (vai) {
    const tt = DK.S.tt || {}, i = DK.THU_TU.indexOf(tt.giai_doan), j = DK.THU_TU.indexOf(vai === "gv" ? "gv_dang_ky" : "hs_dang_ky");
    if (i === j) return h("span.dk-chip.on", {}, "Đang mở" + (tt.han_chot ? " · " + DK.conLai(tt.han_chot) : ""));
    return i < j ? h("span.dk-chip.wait", {}, "Chưa mở") : h("span.dk-chip.off", {}, "Đã đóng");
  };
  /* Thẻ vai trò: cả thẻ bấm được (nút ở tiêu đề phủ kín thẻ bằng ::after) nhưng nút vẫn tên đúng là tên vai trò (test và trình đọc màn hình). */
  DK.theVaiTro = (ten, mucDich, chip, dem, lam) => h("div.dk-cua" + (chip && chip.classList && chip.classList.contains("on") ? ".dk-cua-mo" : ""), {}, h("h2.dk-cua-vai", {}, h("button.dk-cua-nut", { type: "button", onclick: lam }, ten)),
    h("p.dk-cua-md", {}, mucDich), h("div.dk-cua-pie", {}, chip, h("span.dk-cua-vao", { "aria-hidden": "true" }, "Vào →")), h("p.dk-cua-dem", {}, dem || " "));   // DK8-L6: luôn có dòng đếm (có thể trống) để chip của ba thẻ nằm cùng một hàng

  DK.manKhoiTao = function () {
    const f = h("form.dk-form", { novalidate: true },
      h("p.dk-phu", {}, "Mật khẩu và mã trường: ít nhất 4 ký tự. Mật khẩu không khôi phục được trong ứng dụng (quên thì chạy QUEN_MAT_KHAU.bat). Giáo viên dùng mã trường để tự tạo tài khoản. «Buổi» là các buổi sinh hoạt CLB trong tuần; «Khối» là dải khối lớp (ví dụ 6 đến 12)."),
      DK.truong("Mật khẩu quản trị", "mk", { type: "password", autocomplete: "new-password", placeholder: "Ít nhất 4 ký tự" }),
      DK.truong("Mã trường (giáo viên dùng để tự đăng ký)", "ma", { placeholder: "Ví dụ: THPT-AN-LAC" }),
      DK.truong("Các buổi, cách nhau bằng dấu phẩy", "buoi", { value: "Thứ 2, Thứ 3, Thứ 4, Thứ 5, Thứ 6", placeholder: "Ví dụ: Thứ 2, Thứ 4" }),
      h("div.dk-hang-khoi", {},      // UX6-L3: hai khối cùng một hàng
        DK.truong("Khối thấp nhất", "k1", { type: "number", value: "6" }),
        DK.truong("Khối cao nhất", "k2", { type: "number", value: "12" })));
    const b = DK.nutVang("Thiết lập cổng", () => DK.chay(b, async () => {
      const v = (n) => f.elements[n].value;
      const r = await DK.goi("dk_khoi_tao", v("mk"), v("ma"), v("buoi").split(",").map((x) => x.trim()).filter(Boolean), [+v("k1"), +v("k2")]);
      if (r.ok) DK.dauTrang();
      return r;
    }));
    b.classList.add("dk-nut-lap");     // UX6-L3: nút không rộng hết thẻ
    DK.hien(DK.hep(DK.khung("Thiết lập lần đầu", f, b)));
  };

  DK.manDangNhap = function (vai) {
    const la = { hoc_sinh: ["Mã học sinh", "Mã PIN"], giao_vien: ["Tên giáo viên", "Mã PIN"], quan_tri: [null, "Mật khẩu"] }[vai];
    const f = h("form.dk-form", { novalidate: true, onsubmit: (e) => { e.preventDefault(); b.click(); } },
      la[0] ? DK.truong(la[0], "ten", { autocomplete: "off", "data-hl": vai === "hoc_sinh" ? "ma_hs" : "ten" }) : null,
      DK.truong(la[1], "ma", { type: "password", autocomplete: "off", "data-hl": vai === "quan_tri" ? null : "pin" }));
    const b = day(DK.nutVang("Đăng nhập", () => DK.chay(b, async () => {
      const r = await DK.goi("dk_dang_nhap", vai, la[0] ? f.elements.ten.value : "", f.elements.ma.value);
      if (r.ok) { DK.S.token = r.data.token; DK.S.vai = vai; DK.S.ten = r.data.ten; DK.S.ma = r.data.id; DK.S.khoi = r.data.khoi; DK.S.lop = r.data.lop; DK.vaoVai(); }
      return r;
    })));
    const tieuDe = { hoc_sinh: "Học sinh đăng nhập", giao_vien: "Giáo viên đăng nhập", quan_tri: "Quản trị đăng nhập" }[vai];
    const goiY = vai === "quan_tri" ? h("p.dk-phu#dkTuKhoa", {}, "Tự khoá sau " + DK.GIAY_NGHI_QUAN_TRI / 60 + " phút không thao tác.")
      : vai === "hoc_sinh" ? h("p.dk-phu", {}, "Không có tên trong danh sách hoặc quên PIN thì báo thầy cô quản lý. Máy tự thoát sau 60 giây không thao tác.") : null;
    DK.hien(DK.hep(DK.veTrangDau(),       // v8: «← Về trang chọn vai trò» nằm TRÊN thẻ; nút vàng rộng hết thẻ; dòng gợi ý dưới nút
      DK.khung(h("div.dk-hang-nut", {}, h("h1.dk-tieude.dk-gian", {}, tieuDe), vai === "quan_tri" ? null : DK.chipVai(vai === "giao_vien" ? "gv" : "hs")),
        f, b, goiY, vai === "giao_vien" ? DK.nut("Đăng ký tài khoản giáo viên", () => DK.manGvDangKy()) : null)));
  };

  DK.vaoVai = function () {
    if (DK.S.vai === "quan_tri") DK.quanTri();
    else if (DK.S.vai === "giao_vien") DK.giaoVien();
    else DK.hocSinh();
  };

  DK.manGvDangKy = function () {
    const f = h("form.dk-form", { novalidate: true },
      DK.truong("Mã trường", "ma"), DK.truong("Họ và tên giáo viên", "ten", { "data-hl": "ten" }),
      DK.truong("Mã PIN riêng (4 chữ số)", "pin", { type: "password", inputmode: "numeric", maxlength: "4", "data-hl": "pin" }));
    const b = day(DK.nutVang("Đăng ký", () => DK.chay(b, async () => {
      const r = await DK.goi("dk_gv_tu_dang_ky", f.elements.ma.value, f.elements.ten.value, f.elements.pin.value);
      if (r.ok) { DK.manDangNhap("giao_vien"); DK.thongBao("Đã đăng ký. Đăng nhập bằng tên và mã PIN vừa đặt."); }
      return r;
    })));
    DK.hien(DK.hep(DK.veTrangDau(), DK.khung("Giáo viên tự đăng ký", f, b)));
  };

  /* Thanh đầu trang sau khi đăng nhập: vai trò, tên, đăng xuất (DK8-L1: nằm trong thanh trên dính). */
  DK.thanhDau = (tieuDe) => DK.dauTren(tieuDe);

  /* Học sinh: tự đăng xuất sau 60 giây không thao tác (D25). Quản trị: máy chủ khoá sau 2 phút. */
  DK.GIAY_NGHI_QUAN_TRI = 120;                     // phải bằng GIAY_NGHI_QUAN_TRI trong api_dang_ky.py (đồng hồ khách bắt đầu trước khi máy chủ làm mới nên khoá trước)
  DK.henGio = function (giay, chu) {
    clearTimeout(DK.hen);
    DK.hen = setTimeout(() => DK.dangXuatCuc(chu || "Phiên đã kết thúc do để lâu không thao tác."), giay * 1000);
  };

  document.addEventListener("DOMContentLoaded", () => global.RBDA.choBackend(
    "dk_trang_thai", () => DK.dauTrang(), () => {}, (cau) => DK.hien(DK.khung("Cổng đăng ký", h("p", {}, cau)))));
})(window);
