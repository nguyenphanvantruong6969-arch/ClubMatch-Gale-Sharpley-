"use server";
import { redirect } from "next/navigation";
import { GIAI_DOAN, type GiaiDoan, type LoaiClb } from "@/lib/hoc_ky/giai_doan";
import { chuyenGiaiDoan, docHocKy, nhacDangKy, saoChepHocKy, tachMaHocSinh } from "@/lib/hoc_ky/du_lieu";
import { tangCho } from "@/lib/hoc_ky/nhu_cau";
import { hanTuForm } from "@/lib/hoc_ky/han_dong";
import { layPhien } from "@/lib/auth/phien";
import { hrefCong, SLUG, UUID, urlVoiFlash } from "@/lib/portal/dieu_huong";
import { chonTheoDanhSach, type Kq, type Loi } from "@/lib/db/rest";
import { loiDauVao, veTrangDau } from "@/lib/bao_mat/loi_dau_vao";
import { docFormChuDe } from "@/lib/xem_truoc/chu_de";

const DUONG = "/a/[org]/hoc-ky";

type F = FormData;
const chuoi = (f: F, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string).trim() : "");

const kyMoi = (d: unknown) => { const id = (d as { term_id?: string } | null)?.term_id ?? ""; return UUID.test(id) ? { con: id } : {}; };

/** Mọi thao tác: kiểm đầu vào cơ bản, gọi Data API của Neon bằng token của người dùng (RLS quyết quyền), rồi quay lại trang kèm thông báo. */
async function chay(f: F, termTrang: boolean, lam: (p: { rest: import("@/lib/db/rest").Rest; uid: string }, termId: string, orgId: string) => Promise<Kq<unknown> | Loi>, ok: (d: unknown) => { ok: string; params?: object }, toi?: (d: unknown) => { con?: string; neo?: string }) {
  const locale = chuoi(f, "locale");
  const org = chuoi(f, "org");
  const term = chuoi(f, "term");
  if (!/^[a-z]{2}$/.test(locale) || !SLUG.test(org) || (termTrang && !UUID.test(term))) redirect(veTrangDau(DUONG));
  const goc = hrefCong(locale, `/a/${org}/hoc-ky${termTrang ? `/${term}` : ""}`);
  const p = await layPhien();
  if ("loi" in p) redirect(urlVoiFlash(goc, { loi: { code: p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh", params: {} } }));
  const r = await lam(p, term, chuoi(f, "orgId"));
  if ("code" in r) redirect(urlVoiFlash(goc, { loi: r }));
  // LG11: xong thì về đúng chỗ vừa làm (`neo`) hoặc vào thẳng thứ vừa tạo (`con`); lỗi thì về đầu trang, nơi có câu báo.
  const { con, neo } = (r.ok && toi?.(r.data)) || {};
  redirect(r.ok ? `${urlVoiFlash(con ? `${goc}/${con}` : goc, ok(r.data))}${neo ? `#${neo}` : ""}` : urlVoiFlash(goc, { loi: r.errors[0] ?? { code: "loi_chung", params: {} } }));
}

const tenHopLe = (s: string, toiDa: number) => s.length >= 1 && s.length <= toiDa;
const e = (code: string): Loi => loiDauVao(DUONG, code);

export async function taoHocKy(f: F) {
  await chay(f, false, async (p, _t, orgId) => {
    const ten = chuoi(f, "ten");
    if (!UUID.test(orgId) || !tenHopLe(ten, 200)) return e("ten_hoc_ky_sai");
    const r = await p.rest.insertKhongDoc("term", { org_id: orgId, name: ten });
    if (!r.ok) return r;
    // Chèn không trả dòng (DT1) nên đọc lại học kỳ vừa tạo; đọc hỏng thì về danh sách như cũ.
    const moi = await p.rest.select<{ id: string }>("term", `org_id=eq.${orgId}&name=eq.${encodeURIComponent(ten)}&select=id&order=created_at.desc&limit=1`);
    return { ok: true as const, data: { term_id: moi.data?.[0]?.id }, errors: [] };
  }, () => ({ ok: "ketQuaTao" }), kyMoi);
}

export async function saoChepHocKyAction(f: F) {
  await chay(f, false, async (p) => {
    const nguon = chuoi(f, "nguon");
    const ten = chuoi(f, "ten");
    if (!UUID.test(nguon)) return e("khong_tim_thay");
    if (!tenHopLe(ten, 200)) return e("ten_hoc_ky_sai");
    return saoChepHocKy(p.rest, nguon, ten);
  }, (d) => ({ ok: "ketQuaSaoChep", params: d as object }), kyMoi);
}

export async function chuyenGiaiDoanAction(f: F) {
  await chay(f, true, async (p, term) => {
    const den = chuoi(f, "den") as GiaiDoan;
    if (!GIAI_DOAN.includes(den)) return e("chuyen_khong_hop_le");
    return chuyenGiaiDoan(p.rest, term, den);
  }, (d) => ({ ok: "ketQuaChuyen", params: { giaiDoan: (d as { phase: string }).phase } }));
}

export async function themBuoi(f: F) {
  await chay(f, true, async (p, term) => {
    const ten = chuoi(f, "ten");
    const thu = Number(chuoi(f, "thu"));
    if (!tenHopLe(ten, 64)) return e("ten_buoi_sai");
    return p.rest.insert("session_day", { term_id: term, label: ten, ...(Number.isInteger(thu) && thu >= 1 && thu <= 7 ? { weekday: thu } : {}) });
  }, () => ({ ok: "daThemBuoiHk", params: { ten: chuoi(f, "ten") } }), () => ({ neo: "buoi" }));
}

export async function xoaBuoi(f: F) {
  await chay(f, true, async (p, term) => {
    const id = chuoi(f, "id");
    return UUID.test(id) ? p.rest.delete("session_day", `id=eq.${id}&term_id=eq.${term}`) : e("khong_tim_thay");
  }, () => ({ ok: "daXoaBuoiHk" }));
}

export async function themClb(f: F) {
  await chay(f, true, async (p, term) => {
    const ten = chuoi(f, "ten");
    const buoi = chuoi(f, "buoi");
    const loai = chuoi(f, "loai") as LoaiClb;
    const cho = Number(chuoi(f, "cho"));
    if (!tenHopLe(ten, 200)) return e("ten_clb_sai");
    if (!UUID.test(buoi) || !["FREE", "LIMITED", "SELECTIVE"].includes(loai)) return e("du_lieu_sai");
    if (loai !== "FREE" && !(Number.isInteger(cho) && cho > 0)) return e("thieu_so_cho");
    return p.rest.insert("club", { term_id: term, day_id: buoi, name: ten, type: loai, capacity: loai === "FREE" ? null : cho, created_by: p.uid });
  }, () => ({ ok: "daThemClb", params: { clb: chuoi(f, "ten"), buoi: chuoi(f, "buoi"), loai: chuoi(f, "loai") } }), () => ({ neo: "them-clb" }));
}

/** BT1: chủ đề của nhiều câu lạc bộ một lần. Hàm SQL kiểm quyền từng câu lạc bộ; một câu lạc bộ sai thì không lưu gì. */
export async function luuChuDeClb(f: F) {
  await chay(f, true, async (p) => {
    const o = docFormChuDe(f, UUID);
    return o ? p.rest.rpc("dat_chu_de_clb", o) : e("du_lieu_sai");
  }, () => ({ ok: "daLuuChuDe" }));
}

/**
 * LG1: hạn đóng đăng ký, giờ Việt Nam (ô datetime-local); để trống là bỏ hạn. Cổng phải mở ít nhất 120 giờ mới đóng được,
 * nên hạn sớm hơn mốc đó bị từ chối. Máy chủ từ chối phiếu nộp sau hạn (migration lg1).
 */
export async function datHanDong(f: F) {
  await chay(f, true, async (p, term) => {
    // Mốc 120 giờ tính từ lúc cổng mở: khi đang OPEN đó là lần chuyển giai đoạn gần nhất.
    const h = await p.rest.select<{ phase: string; phase_changed_at: string | null }>("term", `id=eq.${term}&select=phase,phase_changed_at&limit=1`);
    if (!h.ok || !h.data?.[0]) return e("khong_tim_thay");
    const han = hanTuForm(chuoi(f, "han"), h.data[0].phase === "OPEN" ? h.data[0].phase_changed_at : null, new Date());
    if (han !== null && "loi" in han) return e(han.loi);
    return p.rest.patch("term", `id=eq.${term}`, { closes_at: han === null ? null : han.iso });
  }, () => ({ ok: "daLuuHan" }));
}

/** Duyệt CLB Tuyển chọn: chỉ admin (trigger SQL kiểm lại) và chỉ trước khi mở đăng ký. */
export async function duyetClb(f: F) {
  await chay(f, true, async (p, term) => {
    const id = chuoi(f, "id");
    return UUID.test(id) ? p.rest.patch("club", `id=eq.${id}&term_id=eq.${term}`, { approved: true }) : e("khong_tim_thay");
  }, () => ({ ok: "daDuyetClb" }), () => ({ neo: `clb-${chuoi(f, "id")}` }));
}

export async function ganGiaoVien(f: F) {
  await chay(f, true, async (p) => {
    const clb = chuoi(f, "clb");
    const gv = chuoi(f, "gv");
    return UUID.test(clb) && UUID.test(gv) ? p.rest.insert("club_staff", { club_id: clb, user_id: gv }) : e("khong_tim_thay");
  }, () => ({ ok: "daGanGv" }), () => ({ neo: `clb-${chuoi(f, "clb")}` }));
}

export async function goGiaoVien(f: F) {
  await chay(f, true, async (p) => {
    const clb = chuoi(f, "clb");
    const gv = chuoi(f, "gv");
    return UUID.test(clb) && UUID.test(gv) ? p.rest.delete("club_staff", `club_id=eq.${clb}&user_id=eq.${gv}`) : e("khong_tim_thay");
  }, () => ({ ok: "daGoGv" }), () => ({ neo: `clb-${chuoi(f, "clb")}` }));
}

export async function taoNhomDuTru(f: F) {
  await chay(f, true, async (p, term) => {
    const ten = chuoi(f, "ten");
    const clb = chuoi(f, "clb");
    if (!tenHopLe(ten, 200)) return e("ten_nhom_sai");
    if (clb && !UUID.test(clb)) return e("khong_tim_thay");
    return p.rest.insert("reserve_group", { term_id: term, name: ten, ...(clb ? { club_id: clb } : {}) });
  }, () => ({ ok: "daTaoNhom", params: { ten: chuoi(f, "ten") } }));
}

/** DR1: chọn hoặc đổi CLB giữ chỗ của một nhóm ("" = bỏ gắn). RLS kiểm quyền và giai đoạn; trigger SQL chỉ nhận CLB cùng kỳ, không Tự do. */
export async function datClbNhom(f: F) {
  await chay(f, true, async (p, term) => {
    const nhom = chuoi(f, "nhom");
    const clb = chuoi(f, "clb");
    if (!UUID.test(nhom) || (clb && !UUID.test(clb))) return e("khong_tim_thay");
    return p.rest.patch("reserve_group", `id=eq.${nhom}&term_id=eq.${term}`, { club_id: clb || null });
  }, () => ({ ok: "daDatClbNhom" }));
}

/** Dán mã học sinh vào một nhóm dự trữ: mọi mã phải là học sinh đang học của trường, nếu không thì KHÔNG thêm mã nào. */
export async function themVaoNhom(f: F) {
  await chay(f, true, async (p, term, orgId) => {
    const nhom = chuoi(f, "nhom");
    if (!UUID.test(nhom) || !UUID.test(orgId)) return e("khong_tim_thay");
    const { ma, sai, qua } = tachMaHocSinh(chuoi(f, "ma"));
    if (sai.length) return { code: "ma_hoc_sinh_sai", params: { ma: sai.slice(0, 5).join(", ") } };
    if (qua || ma.length === 0) return e("du_lieu_sai");
    const hs = await chonTheoDanhSach<{ id: string; student_code: string }>(
      p.rest, "membership", "student_code", ma.map((x) => encodeURIComponent(x)), `org_id=eq.${orgId}&role=eq.student&status=eq.active&select=id,student_code`);
    if (!hs.ok) return hs;
    const co = new Set((hs.data ?? []).map((h) => h.student_code));
    const thieu = ma.filter((x) => !co.has(x));
    if (thieu.length) return { code: "ma_khong_tim_thay", params: { ma: thieu.slice(0, 5).join(", ") } };
    const gr = await docHocKy(p.rest, term);
    if (!gr.ok || !gr.data) return e("khong_tim_thay");
    return p.rest.insert("reserve_member", (hs.data ?? []).map((h) => ({ group_id: nhom, term_id: term, membership_id: h.id })));
  }, () => ({ ok: "daThemVaoNhom", params: { n: tachMaHocSinh(chuoi(f, "ma")).ma.length } }));
}

/** DR1: bớt một thành viên khỏi nhóm. RLS kiểm quyền quản trị và giai đoạn như khi thêm. */
export async function boKhoiNhom(f: F) {
  await chay(f, true, async (p, term) => {
    const nhom = chuoi(f, "nhom");
    const ms = chuoi(f, "ms");
    if (!UUID.test(nhom) || !UUID.test(ms)) return e("khong_tim_thay");
    return p.rest.delete("reserve_member", `group_id=eq.${nhom}&membership_id=eq.${ms}&term_id=eq.${term}`);
  }, () => ({ ok: "daBotKhoiNhom" }));
}

/** Nhắc các em chưa nộp (thông báo trong ứng dụng; hàm SQL kiểm quyền admin, giai đoạn OPEN và giới hạn 1 lần / 24 giờ / em). */
export async function nhacDangKyAction(f: F) {
  await chay(f, true, async (p, term) => nhacDangKy(p.rest, term), (d) => ({ ok: "ketQuaNhac", params: { n: (d as { da_nhac: number }).da_nhac } }));
}

/** CT2: tăng chỗ một CLB ở giai đoạn Xem nhu cầu. */
export async function tangChoAction(f: F) {
  await chay(f, true, async (p) => tangCho(p.rest, chuoi(f, "id"), chuoi(f, "cho")), (d) => ({ ok: "daTangCho", params: d as object }));
}

/** XT1: bật hoặc tắt xem trước câu lạc bộ của học kỳ (hàm SQL chỉ cho admin trường). */
export async function datXemTruocAction(f: F) {
  await chay(f, true, async (p, term) => p.rest.rpc("dat_xem_truoc", { p_term: term, p_bat: chuoi(f, "bat") === "co" }),
    (d) => ({ ok: (d as { bat: boolean }).bat ? "daBatXemTruoc" : "daTatXemTruoc" }));
}
