import type { Kq, Rest } from "@/lib/db/rest";
import { tiLe } from "@/lib/phan_bo/cong_bang";

/**
 * BS4: so sánh giữa các học kỳ. Khớp hàm SQL `public.so_sanh_hoc_ky(p_org, p_gom_thu)`; chỉ đọc.
 * Mỗi học kỳ một dòng (lần xếp đã chọn). Học kỳ chưa công bố chỉ xuất hiện khi gom_thu = true và mang nhãn «mô phỏng».
 */
export type KyTho = {
  term_id: string; ten: string; phase: string; mo_phong: boolean; run_id: string; chon_luc: string;
  tong: { n: number; so_em: number; nv1: number; top2: number; tu_do: number; chua_co: number; cham_boc_tham: number };
  phan_hoi: { tra_loi: number; diem_tb: number | null };
  khieu_nai: number;
  theo_clb: { ten: string; nhu_cau: number; cho: number | null }[]; // cho null: CLB tự do, không giới hạn chỗ
};
export type SoSanh = { toi_thieu: number; ky: KyTho[] };

export function docSoSanh(rest: Rest, orgId: string, gomThu = false): Promise<Kq<SoSanh>> {
  return rest.rpc<SoSanh>("so_sanh_hoc_ky", gomThu ? { p_org: orgId, p_gom_thu: true } : { p_org: orgId });
}

export type DongKy = {
  term_id: string; ten: string; moPhong: boolean; n: number; soEm: number;
  nv1: number; top2: number; chuaCo: number; bocTham: number; // phần trăm trên số lượt (một em ở một buổi)
  hailong: number | null; // điểm trung bình 1..3, null khi dưới ngưỡng
  traLoi: number; khieuNai: number;
};

/** Gom số thô thành phần trăm. Chia cho 0 cho ra 0, không NaN. Thứ tự giữ nguyên như máy chủ trả về (theo thời gian). */
export function dongKy(ky: readonly KyTho[]): DongKy[] {
  return ky.map((k) => ({
    term_id: k.term_id, ten: k.ten, moPhong: k.mo_phong, n: k.tong.n, soEm: k.tong.so_em,
    nv1: tiLe(k.tong.nv1, k.tong.n), top2: tiLe(k.tong.top2, k.tong.n),
    chuaCo: tiLe(k.tong.chua_co, k.tong.n), bocTham: tiLe(k.tong.cham_boc_tham, k.tong.n),
    hailong: k.phan_hoi.diem_tb, traLoi: k.phan_hoi.tra_loi, khieuNai: k.khieu_nai,
  }));
}

export type XuHuongClb = { ten: string; diem: ({ nhuCau: number; cho: number; tiSo: number | null } | null)[] };

const chuanTen = (s: string) => s.normalize("NFC").trim().toLowerCase().replace(/\s+/g, " ");

/**
 * Nhu cầu từng CLB qua các kỳ, ghép theo tên (không phân biệt hoa thường). Mỗi CLB một mảng đúng bằng số kỳ;
 * kỳ không có CLB đó là null. tiSo = nhu cầu / chỗ (null khi chỗ = 0). CLB sắp theo tổng nhu cầu giảm dần, rồi theo tên.
 */
export function xuHuongClb(ky: readonly KyTho[]): XuHuongClb[] {
  const m = new Map<string, { ten: string; diem: XuHuongClb["diem"]; tong: number }>();
  ky.forEach((k, i) => {
    for (const c of k.theo_clb) {
      const kh = chuanTen(c.ten);
      let e = m.get(kh);
      if (!e) { e = { ten: c.ten.trim(), diem: ky.map(() => null), tong: 0 }; m.set(kh, e); }
      const cu = e.diem[i];
      const nhuCau = (cu?.nhuCau ?? 0) + c.nhu_cau;
      const cho = (cu?.cho ?? 0) + (c.cho ?? 0);
      e.diem[i] = { nhuCau, cho, tiSo: cho > 0 ? Math.round((nhuCau / cho) * 100) / 100 : null };
      e.tong += c.nhu_cau;
    }
  });
  return [...m.values()].sort((a, b) => b.tong - a.tong || a.ten.localeCompare(b.ten, "vi")).map(({ ten, diem }) => ({ ten, diem }));
}

/** Hướng thay đổi giữa hai kỳ cuối có số liệu: "tang" | "giam" | "dung" | null (chưa đủ hai kỳ). Ngưỡng 0,5 điểm phần trăm. */
export function huongDoi(chuoi: readonly (number | null)[], nguong = 0.5): "tang" | "giam" | "dung" | null {
  const co = chuoi.filter((v): v is number => v !== null);
  if (co.length < 2) return null;
  const d = co[co.length - 1] - co[co.length - 2];
  return Math.abs(d) < nguong ? "dung" : d > 0 ? "tang" : "giam";
}

/** Hàng cho tệp Excel/CSV: dòng đầu là tiêu đề. `nhan` là chữ gắn sau tên kỳ mô phỏng, ví dụ «mô phỏng». */
export function hangXuat(
  ky: readonly KyTho[], tieuDe: readonly string[], nhan: string,
): (string | number | null)[][] {
  return [
    [...tieuDe],
    ...dongKy(ky).map((d) => [
      d.moPhong ? `${d.ten} (${nhan})` : d.ten, d.soEm, d.n, d.nv1, d.top2, d.chuaCo, d.bocTham, d.hailong, d.traLoi, d.khieuNai,
    ]),
  ];
}

/** Trang tính cho Excel: trang 1 so sánh kỳ, trang 2 nhu cầu từng CLB (cột là kỳ, ô là "nhu cầu / chỗ"). */
export function trangXlsxSoSanh(
  ky: readonly KyTho[],
  nhan: { tieuDe: readonly string[]; moPhong: string; khongCo: string; trangTong: string; trangClb: string; cotClb: string },
): { ten: string; dong: (string | number | null)[][] }[] {
  const hang = hangXuat(ky, nhan.tieuDe, nhan.moPhong);
  const clb = xuHuongClb(ky);
  const dauClb = [nhan.cotClb, ...ky.map((k) => (k.mo_phong ? `${k.ten} (${nhan.moPhong})` : k.ten))];
  const dongClb = clb.map((c) => [c.ten, ...c.diem.map((d) => (d ? `${d.nhuCau} / ${d.cho}` : nhan.khongCo))]);
  return [{ ten: nhan.trangTong, dong: hang }, { ten: nhan.trangClb, dong: [dauClb, ...dongClb] }];
}
