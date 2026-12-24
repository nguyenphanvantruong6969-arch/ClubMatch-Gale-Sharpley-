/** GG1: gợi ý chỉ tiêu MÔ PHỎNG nhiều bước (cảnh soi và test). */
import type { BuocGoiY, GoiYChiTieu } from "../../src/lib/phan_bo/goi_y_chi_tieu";

export function goiYMau(soClb = 14, soBuoc = 7): GoiYChiTieu {
  const clb = Array.from({ length: soClb }, (_, i) => ({
    ma: `CLB${i}`, ten: i === 4 ? "Câu lạc bộ Nghiên cứu khoa học và Ứng dụng công nghệ thông tin" : `Câu lạc bộ số ${i + 1}`, buoi: i % 2 ? "Thứ Năm" : "Thứ Ba",
    tu_do: false, da_nhan: 28, cho: 30, cho_moi: i < soBuoc ? (i % 2 ? 34 : 26) : 30, nv1: i % 3 === 0 ? 44 : 22, chua_dap: 4, khong_dat: 0, trong: 2,
  }));
  const buoc = Array.from({ length: soBuoc }, (_, i): BuocGoiY => ({
    stt: i + 1, tu: `CLB${i + 2}`, den: `CLB${i}`, k: 4, tu_con: 26, den_con: 34, ly_do: { tu_trong: 4, tu_nv1: 22, den_chua_dap: 12 },
    ket_qua: { nv1_doi: 3, ngoai_doi: -1, so_len: 5, so_xuong: i % 2, nv1: 610 + i * 3, ngoai: 40 - i, doi: [{ tu: null, den: `CLB${i}`, nv_truoc: null, nv_sau: 1, huong: "vao", n: 5 }] },
  }));
  return {
    che_do: "de_xuat", khop: true, so_buoi: 2, clb, buoc, truoc: { tong: 824, nv1: 610, ngoai: 40 }, sau: { tong: 824, nv1: 631, ngoai: 33 },
    so_tot_hon: 30, so_kem_hon: 4, o_ngoai: Array.from({ length: 40 }, (_, i) => (i < 7 ? i + 1 : null)),
  };
}
