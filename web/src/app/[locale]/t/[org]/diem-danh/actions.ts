"use server";
import { redirect } from "next/navigation";
import { layPhien } from "@/lib/auth/phien";
import { bayGioVN } from "@/lib/hoc_sinh/trang_chu";
import { docForm, NGAY_ISO } from "@/lib/phan_bo/diem_danh";
import { hrefCong, SLUG, UUID, urlVoiFlash } from "@/lib/portal/dieu_huong";
import { loiDauVao, veTrangDau } from "@/lib/bao_mat/loi_dau_vao";

const DUONG = "/t/[org]/diem-danh";

const chuoi = (f: FormData, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string).trim() : "");

/** Trang quay về: cổng giáo viên hoặc trang học kỳ của admin. */
function goc(f: FormData): { goc: string } | null {
  const locale = chuoi(f, "locale");
  const org = chuoi(f, "org");
  const term = chuoi(f, "term");
  const club = chuoi(f, "club");
  if (!/^[a-z]{2}$/.test(locale) || !SLUG.test(org) || !UUID.test(term) || !UUID.test(club)) return null;
  return { goc: chuoi(f, "ve") === "a" ? hrefCong(locale, `/a/${org}/hoc-ky/${term}/diem-danh/${club}`) : hrefCong(locale, `/t/${org}/diem-danh/${club}`) };
}

/** D6: lưu một buổi điểm danh (ghi đè nếu ngày đó đã có). Hàm SQL kiểm quyền, giai đoạn, ngày và em đang giữ chỗ. */
export async function luuDiemDanhAction(f: FormData) {
  const g = goc(f);
  if (!g) redirect(veTrangDau(DUONG));
  const ngay = chuoi(f, "ngay");
  const marks = docForm(f.entries());
  if (!NGAY_ISO.test(ngay) || !marks) redirect(urlVoiFlash(g.goc, { loi: loiDauVao(DUONG, "du_lieu_sai") }));
  const p = await layPhien();
  if ("loi" in p) redirect(urlVoiFlash(g.goc, { loi: { code: p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh", params: {} } }));
  const r = await p.rest.rpc<{ so_em: number }>("diem_danh", { p_club: chuoi(f, "club"), p_ngay: ngay, p_marks: marks });
  // LG11: đang ghi một buổi khác hôm nay thì lưu xong vẫn ở buổi đó.
  const o = ngay === bayGioVN(new Date()).ngay ? "" : `&ngay=${ngay}`;
  redirect(r.ok ? urlVoiFlash(g.goc, { ok: "daLuuDiemDanh", params: { n: r.data?.so_em ?? 0 } }) + o
    : urlVoiFlash(g.goc, { loi: r.errors[0] ?? { code: "loi_chung", params: {} } }) + o);
}

/** D6: trả chỗ của một em vắng không phép 2 trong 3 buổi gần nhất; em kế tiếp trong danh sách chờ được mời (C6). */
export async function traChoDoVangAction(f: FormData) {
  const g = goc(f);
  if (!g) redirect(veTrangDau(DUONG));
  const ms = chuoi(f, "ms");
  if (!UUID.test(ms) || chuoi(f, "xac_nhan") !== "1") redirect(urlVoiFlash(g.goc, { loi: loiDauVao(DUONG, "du_lieu_sai") }));
  const p = await layPhien();
  if ("loi" in p) redirect(urlVoiFlash(g.goc, { loi: { code: p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh", params: {} } }));
  const r = await p.rest.rpc("tra_cho_do_vang", { p_club: chuoi(f, "club"), p_ms: ms });
  redirect(r.ok ? urlVoiFlash(g.goc, { ok: "daTraChoDoVang" }) : urlVoiFlash(g.goc, { loi: r.errors[0] ?? { code: "loi_chung", params: {} } }));
}
