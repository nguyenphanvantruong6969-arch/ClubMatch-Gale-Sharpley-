"use server";
import { redirect } from "next/navigation";
import { layPhien } from "@/lib/auth/phien";
import { hrefCong, SLUG, UUID, urlVoiFlash } from "@/lib/portal/dieu_huong";
import type { Loi } from "@/lib/db/rest";
import { docThuThach, luuCau, suaDuoc, suaThuThach, taoThuThach, xoaCau, xoaThuThach, docCauHoi } from "@/lib/thu_thach/du_lieu";
import { docCaiDat, docCauHoi as docCauTuForm } from "@/lib/thu_thach/form";
import { docJson, kiemTraCau, TOI_DA_CAU, TOI_DA_JSON } from "@/lib/thu_thach/ngan_hang";
import { loiDauVao, veTrangDau } from "@/lib/bao_mat/loi_dau_vao";

const DUONG = "/t/[org]/thu-thach";

const chuoi = (f: FormData, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string).trim() : "");

/** Mở phiên và kiểm các trường ẩn chung. Mọi hành động của file này trả về trang soạn (hoặc trang cổng khi lỗi nặng). */
async function batDau(f: FormData) {
  const locale = chuoi(f, "locale");
  const org = chuoi(f, "org");
  const clubId = chuoi(f, "clubId");
  if (!/^[a-z]{2}$/.test(locale) || !SLUG.test(org)) redirect(veTrangDau(DUONG));
  const duong = UUID.test(clubId) ? `/t/${org}/thu-thach/${clubId}` : `/t/${org}/thu-thach`;
  const ve = (x: { ok: string; params?: object } | { loi: Loi }) => redirect(urlVoiFlash(hrefCong(locale, duong), x));
  const p = await layPhien();
  if ("loi" in p) return ve({ loi: { code: p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh", params: {} } });
  if (!UUID.test(clubId)) return ve({ loi: loiDauVao(DUONG, "khong_tim_thay") });
  return { p, ve, locale, org, clubId };
}

const gioiHan = (n: number, max: number) => (n > max ? { code: "ngan_hang_qua_lon", params: { toi_da: max } } : null);

/** Tạo thử thách (chưa có) hoặc sửa cài đặt. Loại thử thách chỉ chọn lúc tạo. */
export async function luuCaiDat(f: FormData) {
  const { p, ve, clubId } = await batDau(f);
  const cu = await docThuThach(p.rest, clubId);
  if (!cu.ok) return ve({ loi: cu.errors[0] });
  const kq = docCaiDat(f, cu.data?.kind);
  if (!kq.ok || !kq.data) return ve({ loi: kq.loi[0] });
  const r = cu.data ? await suaThuThach(p.rest, cu.data.id, kq.data) : await taoThuThach(p.rest, clubId, kq.data);
  return ve(r.ok ? { ok: "thuThachDaLuu" } : { loi: r.errors[0] });
}

export async function luuCauHoi(f: FormData) {
  const { p, ve } = await batDau(f);
  const challengeId = chuoi(f, "challengeId");
  if (!UUID.test(challengeId)) return ve({ loi: loiDauVao(DUONG, "khong_tim_thay") });
  const cau = docCauTuForm(f);
  const sai = kiemTraCau(cau);
  if (sai.length) return ve({ loi: sai[0] });
  const r = await luuCau(p.rest, challengeId, cau);
  return ve(r.ok ? { ok: "cauDaLuu" } : { loi: r.errors[0] });
}

export async function xoaCauHoi(f: FormData) {
  const { p, ve } = await batDau(f);
  const challengeId = chuoi(f, "challengeId");
  const id = chuoi(f, "id");
  if (!UUID.test(challengeId) || !UUID.test(id)) return ve({ loi: loiDauVao(DUONG, "khong_tim_thay") });
  const r = await xoaCau(p.rest, challengeId, id);
  return ve(r.ok ? { ok: "cauDaXoa" } : { loi: r.errors[0] });
}

/** Nhập ngân hàng từ tệp JSON: kiểm TOÀN BỘ trước, chỉ ghi khi mọi câu hợp lệ và còn chỗ; ghi theo lô nhỏ song song. */
export async function nhapNganHang(f: FormData) {
  const { p, ve, clubId } = await batDau(f);
  const tep = f.get("tep");
  if (!(tep instanceof File) || tep.size === 0) return ve({ loi: loiDauVao(DUONG, "tep_khong_hop_le") });
  if (tep.size > TOI_DA_JSON) return ve({ loi: loiDauVao(DUONG, "tep_qua_lon") });
  const tc = await docThuThach(p.rest, clubId);
  if (!tc.ok) return ve({ loi: tc.errors[0] });
  if (!tc.data) return ve({ loi: loiDauVao(DUONG, "khong_tim_thay") });
  if (!(await suaDuoc(p.rest, tc.data.id))) return ve({ loi: loiDauVao(DUONG, "thu_thach_da_khoa") });
  const kq = docJson(await tep.text(), tc.data.kind);
  if (!kq.ok) return ve({ loi: kq.loi[0] });
  const dang = await docCauHoi(p.rest, tc.data.id);
  if (!dang.ok) return ve({ loi: dang.errors[0] });
  const qua = gioiHan((dang.data ?? []).length + kq.cau.length, TOI_DA_CAU);
  if (qua) return ve({ loi: qua });
  const dau = (dang.data ?? []).length;
  let n = 0;
  for (let i = 0; i < kq.cau.length; i += 10) {
    const lo = await Promise.all(kq.cau.slice(i, i + 10).map((c, j) => luuCau(p.rest, tc.data!.id, { ...c, sort: dau + i + j })));
    for (const r of lo) {
      if (!r.ok) return ve({ loi: { code: r.errors[0].code, params: { ...r.errors[0].params, da_nhap: n } } });
      n++;
    }
  }
  return ve({ ok: "daNhap", params: { n } });
}

export async function xoaThuThachAction(f: FormData) {
  const { p, ve, locale, org, clubId } = await batDau(f);
  const tc = await docThuThach(p.rest, clubId);
  if (!tc.ok || !tc.data) return ve({ loi: tc.errors[0] ?? { code: "khong_tim_thay", params: {} } });
  const r = await xoaThuThach(p.rest, tc.data.id);
  if (!r.ok) return ve({ loi: r.errors[0] });
  return redirect(urlVoiFlash(hrefCong(locale, `/t/${org}/thu-thach`), { ok: "thuThachDaXoa" }));
}
