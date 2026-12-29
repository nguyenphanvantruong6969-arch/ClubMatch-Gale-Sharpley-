/** SK1: mỗi trang có khung chờ đi cùng cảnh thật tiêu biểu của nó (tên tệp trong scripts/soi/out). `scripts/so-khung-cho.mjs` đo hai bên. */
export const CANH: Record<string, string> = {
  s: "dk_chon", "s/ket-qua": "kq_theo_doi", "s/vong-2": "hs_vong2", "s/cau-lac-bo": "hs_clb", "s/thu-thach": "hs_thu_thach", "s/thu-thach/*": "hs_lam_bai",
  "s/su-kien": "hs_su_kien", "s/ho-so": "hs_ho_so", "s/ban-can-su": "hs_ban", "s/khao-sat": "hs_khao_sat", "s/phu-huynh": "ph_hs", "s/phieu": "kc_that_phieu",
  t: "c_home_chay", "t/lop": "c_lop", "t/danh-sach": "c_ds_clb", "t/phieu": "c_phieu", "t/diem-danh": "c_dd_ds", "t/diem-danh/*": "dd_hom_nay",
  "t/ho-so-clb/*": "c_hoso", "t/su-kien": "c_sk_ds", "t/su-kien/*": "c_sk_homnay", "t/thong-bao-clb": "c_tb_ds", "t/thong-bao-clb/*": "c_tb_clb",
  "t/thu-thach": "c_tt_ds", "t/thu-thach/*": "c_tt_soan", "t/thu-thach/*/cham": "c_tt_cham", "t/thu-thach/*/ket-qua": "c_tt_kq", "t/thu-thach/*/xem-thu": "c_tt_xem",
  a: "a_chu_open", "a/hoc-ky": "a_ds", "a/nhat-ky": "b_nhat_ky", "a/thanh-vien": "b_tv_day_du", "a/thanh-vien/nhap": "b_tv_nhap", "a/thoa-thuan-du-lieu": "b_thoa_thuan",
  "a/xoa-du-lieu": "b_xoa", "a/passkey": "pk_truong", "a/so-sanh": "kc_that_so_sanh", "a/hoc-ky/*": "a_hk_open", "a/hoc-ky/*/tien-do": "a_td_open", "a/hoc-ky/*/phan-bo": "a_pb_allocated",
  "a/hoc-ky/*/cong-bang": "b_cb", "a/hoc-ky/*/danh-sach": "c_a_ds", "a/hoc-ky/*/danh-sach-cho": "b_cho", "a/hoc-ky/*/bao-cao": "b_bc", "a/hoc-ky/*/bien-ban": "b_bb",
  "a/hoc-ky/*/phieu": "c_a_phieu", "a/hoc-ky/*/lich": "a_lich", "a/hoc-ky/*/tinh-hinh-clb": "b_th", "a/hoc-ky/*/goi-y-chi-tieu": "b_gy", "a/hoc-ky/*/khieu-nai": "b_kn",
  "a/hoc-ky/*/doi-cho": "b_doi", "a/hoc-ky/*/vong-2": "b_v2_mo", "a/hoc-ky/*/diem-danh": "c_a_dd", "a/hoc-ky/*/diem-danh/*": "dd_quan_tri", "a/hoc-ky/*/ho-so-clb/*": "c_a_hoso",
  "a/hoc-ky/*/su-kien": "c_a_sk_ds", "a/hoc-ky/*/su-kien/*": "c_a_sk_tongket", "a/hoc-ky/*/thong-bao-clb": "c_a_tb_ds", "a/hoc-ky/*/thong-bao-clb/*": "c_a_tb_clb",
  super: "b_super", parent: "ph_con", notifications: "tb", "self-check": "tu_kiem",
};
/** Không rút hình: nhiều trang công khai dùng chung một khoá, chữ có sẵn trong bản dựng nên hầu như không phải chờ. */
export const CHUA_CO_CANH = ["cong-khai"];
/** `a/hoc-ky/*` + `/phan-bo` → `kc_a-hoc-ky-_-phan-bo`. */
export const tenTep = (khoa: string) => `kc_${khoa.replaceAll("/", "-").replaceAll("*", "_")}`;
