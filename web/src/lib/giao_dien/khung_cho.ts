/**
 * PX29 (luật L18): trang nào hiện khung chờ hình gì, và tên trang nào đã biết trước khi có dữ liệu.
 * Khoá là đường dẫn trong cổng, bỏ ngôn ngữ và tên trường, mã học kỳ / câu lạc bộ thành `*` (xem `khoaTrang`).
 * Hình chi tiết rút từ trang thật nằm ở `hinh_trang.ts` (SK1); `hinh` ở đây chỉ dùng khi trang chưa có hình trong bảng đó.
 * `ten` là khoá bản dịch của đúng <h1> trên trang; bỏ trống khi tên chỉ biết sau khi có dữ liệu (tên câu lạc bộ, học kỳ).
 * `tests/px29_khung_cho.test.ts` bắt mọi trang trong cổng có một dòng ở đây và tên khớp với trang.
 */
export type HinhKhung = "chon" | "ketQua" | "hang" | "diemDanh" | "bang" | "haiCot" | "chu" | "thongBao";
export type Khung = { hinh: HinhKhung; ten?: string; tab?: "dangKy" | "thuThach" | "clb" | "diemDanh" | "hocKy" | "tienDo"; ve?: true };

export const KHUNG: Record<string, Khung> = {
  s: { hinh: "chon", tab: "dangKy" },
  "s/ket-qua": { hinh: "ketQua", ten: "ketQua.tieuDe", ve: true },
  "s/vong-2": { hinh: "ketQua", ve: true },
  "s/cau-lac-bo": { hinh: "hang", ten: "xemTruoc.title", tab: "dangKy", ve: true },
  "s/thu-thach": { hinh: "hang", ten: "lamBai.ds.title", tab: "thuThach" },
  "s/thu-thach/*": { hinh: "chu" },
  "s/su-kien": { hinh: "hang", ten: "hocKy.suKien.tieuDe", ve: true },
  "s/ho-so": { hinh: "hang", ten: "hocKy.thamGia.trangTieuDe", ve: true },
  "s/ban-can-su": { hinh: "diemDanh", ve: true },
  "s/khao-sat": { hinh: "chu", ten: "bs1.tieuDe", ve: true },
  "s/phu-huynh": { hinh: "chu", ten: "phuHuynhEm.tieuDe", ve: true },
  "s/phieu": { hinh: "hang", ten: "bs3.phieu.tieuDe", ve: true },

  t: { hinh: "hang", ten: "hocKy.giaoVien.title", tab: "clb" },
  "t/lop": { hinh: "bang", ten: "chuNhiem.title", ve: true },
  "t/danh-sach": { hinh: "bang", ten: "danhSach.tieuDe", ve: true },
  "t/phieu": { hinh: "hang", ten: "bs3.phieu.tieuDe", ve: true },
  "t/diem-danh": { hinh: "bang", ten: "diemDanh.tieuDe", tab: "diemDanh" },
  "t/diem-danh/*": { hinh: "diemDanh", tab: "diemDanh", ve: true },
  "t/ho-so-clb/*": { hinh: "hang", ve: true },
  "t/su-kien": { hinh: "hang", ten: "hocKy.suKien.tieuDe", ve: true },
  "t/su-kien/*": { hinh: "diemDanh", ve: true },
  "t/thong-bao-clb": { hinh: "hang", ten: "thongBaoClb.tieuDe", ve: true },
  "t/thong-bao-clb/*": { hinh: "chu", ve: true },
  "t/thu-thach": { hinh: "hang", ten: "thuThach.ds.title", tab: "thuThach" },
  "t/thu-thach/*": { hinh: "hang", ve: true },
  "t/thu-thach/*/cham": { hinh: "chu", ve: true },
  "t/thu-thach/*/ket-qua": { hinh: "bang", ve: true },
  "t/thu-thach/*/xem-thu": { hinh: "hang", ten: "thuThach.xem.title", ve: true },

  a: { hinh: "haiCot", ten: "portal.admin.title" },
  "a/hoc-ky": { hinh: "hang", ten: "hocKy.admin.title" },
  "a/nhat-ky": { hinh: "hang", ten: "nhatKy.title" },
  "a/thanh-vien": { hinh: "hang", ten: "thanhVien.title", ve: true },
  "a/thanh-vien/nhap": { hinh: "chu", ten: "thanhVien.nhap.title", ve: true },
  "a/thoa-thuan-du-lieu": { hinh: "chu", ten: "thoaThuan.title", ve: true },
  "a/xoa-du-lieu": { hinh: "hang", ten: "xoaDuLieu.tieuDe", ve: true },
  "a/passkey": { hinh: "hang", ten: "passkey.truong.tieuDe", ve: true },
  "a/so-sanh": { hinh: "bang", ten: "bs4.tieuDe", ve: true },
  "a/hoc-ky/*": { hinh: "haiCot", tab: "hocKy", ve: true },
  "a/hoc-ky/*/tien-do": { hinh: "bang", ten: "hocKy.tienDo.tieuDe", tab: "tienDo", ve: true },
  "a/hoc-ky/*/phan-bo": { hinh: "haiCot", ten: "hocKy.phanBo.tieuDe", ve: true },
  "a/hoc-ky/*/cong-bang": { hinh: "bang", ten: "hocKy.congBang.tieuDe", ve: true },
  "a/hoc-ky/*/danh-sach": { hinh: "bang", ten: "danhSach.tieuDe", ve: true },
  "a/hoc-ky/*/danh-sach-cho": { hinh: "bang", ten: "hocKy.cho.tieuDe", ve: true },
  "a/hoc-ky/*/bao-cao": { hinh: "bang", ten: "bs3.baoCao.tieuDe", ve: true },
  "a/hoc-ky/*/bien-ban": { hinh: "bang", ten: "bs3.bienBan.tieuDe", ve: true },
  "a/hoc-ky/*/phieu": { hinh: "hang", ten: "bs3.phieu.tieuDe", ve: true },
  "a/hoc-ky/*/lich": { hinh: "hang", ten: "hocKy.lich.tieuDe", ve: true },
  "a/hoc-ky/*/tinh-hinh-clb": { hinh: "bang", ten: "hocKy.tinhHinh.tieuDe", ve: true },
  "a/hoc-ky/*/goi-y-chi-tieu": { hinh: "bang", ten: "hocKy.goiYChiTieu.tieuDe", ve: true },
  "a/hoc-ky/*/khieu-nai": { hinh: "hang", ten: "hocKy.khieuNai.tieuDe", ve: true },
  "a/hoc-ky/*/doi-cho": { hinh: "chu", ten: "hocKy.doiTay.tieuDe", ve: true },
  "a/hoc-ky/*/vong-2": { hinh: "haiCot", ve: true },
  "a/hoc-ky/*/diem-danh": { hinh: "bang", ten: "diemDanh.tieuDe", ve: true },
  "a/hoc-ky/*/diem-danh/*": { hinh: "diemDanh", ve: true },
  "a/hoc-ky/*/ho-so-clb/*": { hinh: "hang", ve: true },
  "a/hoc-ky/*/su-kien": { hinh: "hang", ten: "hocKy.suKien.tieuDe", ve: true },
  "a/hoc-ky/*/su-kien/*": { hinh: "diemDanh", ve: true },
  "a/hoc-ky/*/thong-bao-clb": { hinh: "hang", ten: "thongBaoClb.tieuDe", ve: true },
  "a/hoc-ky/*/thong-bao-clb/*": { hinh: "chu", ve: true },

  super: { hinh: "chu", ten: "portal.super.title" },
  parent: { hinh: "bang", ten: "phuHuynh.tieuDe" },
  notifications: { hinh: "thongBao", ten: "thongBao.tieuDe" },
  "self-check": { hinh: "chu", ten: "tuKiem.tieuDe", ve: true },
  // Trang công khai: chữ có sẵn, khung chờ chỉ thấy khi chuyển trang trên mạng chậm.
  "cong-khai": { hinh: "chu" },
};

const MA = /^[0-9a-f]{8}-[0-9a-f-]{27}$/i;

/** `/en/a/truong-a/hoc-ky/<mã>/phan-bo` → `a/hoc-ky/*` + `/phan-bo`. Không thuộc ba cổng thì trả rỗng. */
export function khoaTrang(duong: string): string {
  const k = duong.split(/[?#]/)[0].split("/").filter(Boolean);
  if (k[0]?.length === 2 && ["vi", "en"].includes(k[0])) k.shift();
  if (!["s", "t", "a"].includes(k[0] ?? "")) return "";
  return [k[0], ...k.slice(2).map((x) => (MA.test(x) ? "*" : x))].join("/");
}

/** Hình cho một đường dẫn. Trang lạ (gõ sai địa chỉ) nhận hình chữ, không có tên. */
export const khungCua = (khoa: string): Khung => KHUNG[khoa] ?? { hinh: "chu" };
