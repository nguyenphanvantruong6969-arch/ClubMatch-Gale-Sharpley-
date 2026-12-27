"use server";
import { getTranslations } from "@/i18n/dich_may_chu";
import type { KqThu } from "@/components/phan_bo/ThuThayDoi";
import { layPhien } from "@/lib/auth/phien";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { tinhGoiY } from "@/lib/phan_bo/chay_goi_y";
import { dongDoi } from "@/lib/phan_bo/dong_doi";
import { docBuocThu } from "@/lib/phan_bo/goi_y_chi_tieu";
import { gocHamPython } from "@/lib/phan_bo/goc";
import { UUID } from "@/lib/portal/dieu_huong";
import { loiDauVao } from "@/lib/bao_mat/loi_dau_vao";

const DUONG = "/a/[org]/hoc-ky/[term]/goi-y-chi-tieu";

/** CT2: xếp lại với một thay đổi người dùng chọn. Chỉ đọc; hàm Python tự kiểm quyền quản trị của học kỳ. */
export async function thuThayDoi(_truoc: KqThu | null, f: FormData): Promise<KqThu> {
  const locale = f.get("locale") === "en" ? "en" : "vi";
  const t = await getTranslations({ locale, namespace: "hocKy" });
  const g = (k: string, v?: Record<string, string | number>) => t(`goiYChiTieu.${k}` as never, v as never);
  const loi = (code: string, params: Record<string, string | number> = {}): KqThu =>
    ({ loi: moTaLoi((k, v) => t(k as never, v as never), { code, params }, (k) => t.has(k as never)) });
  const term = f.get("term");
  if (typeof term !== "string" || !UUID.test(term)) return loi(loiDauVao(DUONG, "khong_tim_thay").code);
  const buoc = docBuocThu(f.get("tu"), f.get("den"), f.get("k"));
  if (!buoc) return loi(loiDauVao(DUONG, "ct1_buoc_khong_hop_le").code);
  const p = await layPhien();
  if ("loi" in p) return loi(p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh");
  const goc = gocHamPython();
  if (!goc) return loi("chua_cau_hinh");
  const r = await tinhGoiY(p, term, goc, buoc);
  if (!r.ok || !r.data) return loi(r.errors[0]?.code ?? "loi_chung", (r.errors[0]?.params ?? {}) as Record<string, string | number>);
  const d = r.data;
  const k = d.buoc[0]?.ket_qua;
  const ten = new Map(d.clb.map((c) => [c.ma, c.ten]));
  const dv = g(d.so_buoi > 1 ? "luot" : "hocSinh");
  return {
    cau: g("thuKq", {
      k: buoc.k, tu: ten.get(buoc.tu) ?? buoc.tu, den: ten.get(buoc.den) ?? buoc.den, a: d.truoc.nv1, b: d.sau.nv1, c: d.truoc.ngoai, d: d.sau.ngoai,
      u: d.so_tot_hon, v: d.so_kem_hon, dv,
    }),
    dong: k ? dongDoi(k.doi, ten, g) : [],
    cot: { truoc: g("doiCot.truoc"), sau: g("doiCot.sau"), thayDoi: g("doiCot.thayDoi"), so: g("doiCot.so", { dv }) },
  };
}
