"use server";
import { redirect } from "next/navigation";
import { layPhien } from "@/lib/auth/phien";
import { docOrg } from "@/lib/hoc_ky/du_lieu";
import { boLienKet, huyMa, taoMa } from "@/lib/phu_huynh/du_lieu";
import { hrefCong, SLUG, UUID, urlVoiFlash } from "@/lib/portal/dieu_huong";
import { loiDauVao, veTrangDau } from "@/lib/bao_mat/loi_dau_vao";

const DUONG = "/s/[org]/phu-huynh";

const chuoi = (f: FormData, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string).trim() : "");

async function chuanBi(f: FormData) {
  const locale = chuoi(f, "locale");
  const org = chuoi(f, "org");
  if (!/^[a-z]{2}$/.test(locale) || !SLUG.test(org)) redirect(veTrangDau(DUONG));
  const goc = hrefCong(locale, `/s/${org}/phu-huynh`);
  const p = await layPhien();
  if ("loi" in p) redirect(urlVoiFlash(goc, { loi: { code: p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh", params: {} } }));
  return { goc, org, rest: p.rest };
}

/** D5: học sinh tạo một mã liên kết cho phụ huynh. Hàm SQL kiểm em là học sinh đang học, tối đa 5 mã còn hiệu lực. */
export async function taoMaAction(f: FormData) {
  const { goc, org, rest } = await chuanBi(f);
  const o = await docOrg(rest, org);
  if (!o.ok || !o.data) redirect(urlVoiFlash(goc, { loi: loiDauVao(DUONG, "khong_tim_thay") }));
  const r = await taoMa(rest, o.data.id);
  redirect(r.ok ? urlVoiFlash(goc, { ok: "daTaoMaPhuHuynh" }) : urlVoiFlash(goc, { loi: r.errors[0] ?? { code: "loi_chung", params: {} } }));
}

/** D5: huỷ một mã chưa dùng. */
export async function huyMaAction(f: FormData) {
  const { goc, rest } = await chuanBi(f);
  const id = chuoi(f, "id");
  if (!UUID.test(id)) redirect(urlVoiFlash(goc, { loi: loiDauVao(DUONG, "du_lieu_sai") }));
  const r = await huyMa(rest, id);
  redirect(r.ok ? urlVoiFlash(goc, { ok: "daHuyMaPhuHuynh" }) : urlVoiFlash(goc, { loi: r.errors[0] ?? { code: "loi_chung", params: {} } }));
}

/** D5: học sinh gỡ một phụ huynh đã liên kết. Hàm SQL chỉ cho một trong hai bên gỡ. */
export async function goPhuHuynhAction(f: FormData) {
  const { goc, rest } = await chuanBi(f);
  const ph = chuoi(f, "phu_huynh");
  const hs = chuoi(f, "hoc_sinh");
  if (!UUID.test(ph) || !UUID.test(hs)) redirect(urlVoiFlash(goc, { loi: loiDauVao(DUONG, "du_lieu_sai") }));
  const r = await boLienKet(rest, ph, hs);
  redirect(r.ok ? urlVoiFlash(goc, { ok: "daGoLienKet" }) : urlVoiFlash(goc, { loi: r.errors[0] ?? { code: "loi_chung", params: {} } }));
}
