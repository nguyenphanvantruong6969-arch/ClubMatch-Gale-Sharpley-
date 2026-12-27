"use server";
import { redirect } from "next/navigation";
import { layPhien } from "@/lib/auth/phien";
import { hrefCong, SLUG, UUID, urlVoiFlash } from "@/lib/portal/dieu_huong";
import type { Loi } from "@/lib/db/rest";
import { chamBai, huyCauHoi, phanCongCham } from "@/lib/thu_thach/cham_diem";
import { loiDauVao, veTrangDau } from "@/lib/bao_mat/loi_dau_vao";

const DUONG = "/t/[org]/thu-thach";

const chuoi = (f: FormData, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string).trim() : "");

/** Mở phiên, kiểm các trường ẩn chung; mọi hành động quay về trang `ket-qua` hoặc `cham` của CLB kèm thông báo. */
async function batDau(f: FormData) {
  const locale = chuoi(f, "locale");
  const org = chuoi(f, "org");
  const clubId = chuoi(f, "clubId");
  const trang = chuoi(f, "trang") === "cham" ? "cham" : "ket-qua";
  if (!/^[a-z]{2}$/.test(locale) || !SLUG.test(org)) redirect(veTrangDau(DUONG));
  const duong = UUID.test(clubId) ? `/t/${org}/thu-thach/${clubId}/${trang}` : `/t/${org}/thu-thach`;
  const ve = (x: { ok: string; params?: object } | { loi: Loi }) => redirect(urlVoiFlash(hrefCong(locale, duong), x));
  const p = await layPhien();
  if ("loi" in p) return ve({ loi: { code: p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh", params: {} } });
  if (!UUID.test(clubId)) return ve({ loi: loiDauVao(DUONG, "khong_tim_thay") });
  return { p, ve };
}

export async function phanCongChamAction(f: FormData) {
  const { p, ve } = await batDau(f);
  const id = chuoi(f, "challengeId");
  if (!UUID.test(id)) return ve({ loi: loiDauVao(DUONG, "khong_tim_thay") });
  const r = await phanCongCham(p.rest, id);
  return ve(r.ok ? { ok: "daGanNguoiCham", params: { n: r.data?.da_gan ?? 0 } } : { loi: r.errors[0] });
}

/** Người chấm cho điểm nguyên 0..10 cho MỘT bài được gán; trang chỉ biết mã bài, không biết học sinh. */
export async function chamBaiAction(f: FormData) {
  const { p, ve } = await batDau(f);
  const id = chuoi(f, "attemptId");
  const diem = chuoi(f, "diem");
  if (!UUID.test(id)) return ve({ loi: loiDauVao(DUONG, "khong_tim_thay") });
  if (!/^(10|[0-9])$/.test(diem)) return ve({ loi: loiDauVao(DUONG, "diem_khong_hop_le") });
  const r = await chamBai(p.rest, id, Number(diem));
  return ve(r.ok ? { ok: "daChamBai" } : { loi: r.errors[0] });
}

/** Admin bỏ (hoặc khôi phục) một câu: SQL chấm lại cho mọi học sinh và ghi nhật ký. */
export async function huyCauAction(f: FormData) {
  const { p, ve } = await batDau(f);
  const id = chuoi(f, "questionId");
  if (!UUID.test(id)) return ve({ loi: loiDauVao(DUONG, "khong_tim_thay") });
  const huy = chuoi(f, "huy") !== "0";
  const r = await huyCauHoi(p.rest, id, huy, chuoi(f, "lyDo"));
  return ve(r.ok ? { ok: huy ? "cauDaHuy" : "cauDaKhoiPhuc", params: { n: r.data?.da_cham_lai ?? 0 } } : { loi: r.errors[0] });
}
