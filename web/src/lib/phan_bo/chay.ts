import "server-only";
/**
 * C1: một lần "xếp thử" trên web.
 *  1. đọc học kỳ + dữ liệu đăng ký bằng token của CHÍNH người gọi (RLS) và hỏi `term_admin` (Neon kiểm chữ ký token);
 *  2. khoá/đọc hạt giống bốc thăm của học kỳ qua hàm chỉ-dịch-vụ `lay_hat_giong` (máy chủ sinh, admin không chọn);
 *  3. gửi JSON đăng ký + hạt giống sang hàm Python `/api/phan_bo/chay` (động cơ kiosk, tự kiểm lại quyền admin);
 *  4. nối kết quả về id web và ghi MỘT lần qua `ghi_lan_xep` (kiểm lại quyền, giai đoạn, hạt giống; một giao dịch).
 *  Dấu vân tay dữ liệu lấy ở bước 2, TRƯỚC khi đọc; `ghi_lan_xep` từ chối nếu dữ liệu đã đổi, `chon_lan_xep` cũng vậy.
 */
import { tieuDeBuocHai } from "../passkey/tieu_de";
import { sqlDichVu } from "../db/admin";
import type { Kq, Loi, Rest } from "../db/rest";
import { demBaiChuaCham, docHocKy, docNguonXuat, ghepDauVaoXuat, maClbXuat, type NguonXuat } from "../hoc_ky/du_lieu";
import { dungBanMau } from "../hoc_ky/xuat_so_nhap";
import { bamDauVao, banDoTuNguon, coTheXep, ghepKetQua, type KetQuaDongCo, type ThongKe } from "./ket_qua";
import { ghiSuKien } from "@/lib/bao_mat/nhat_ky_bao_mat";

const loi = (code: string, params: Loi["params"] = {}): Kq<never> => ({ ok: false, data: null, errors: [{ code, params }] });

/** DR1: động cơ nêu CLB bằng mã Sổ nhập (CLB001...); lỗi giữ chỗ hiện cho quản trị thì phải là tên CLB. */
export function tenClbTrongLoi(errors: Loi[], n: Pick<NguonXuat, "buoi" | "clb">): Loi[] {
  const ten = new Map(n.clb.map((c) => [c.id, c.name]));
  const theoMa = new Map([...maClbXuat(n)].map(([id, ma]) => [ma, ten.get(id) ?? ma]));
  return errors.map((e) => (e.code === "fa_giu_cho_vuot_suc_chua"
    ? { code: e.code, params: { ...e.params, clb: theoMa.get(String(e.params.club_id)) ?? String(e.params.club_id) } }
    : e));
}

/** Gọi một hàm Python cùng triển khai. `goc` = https://host của chính trang (không lấy từ dữ liệu người dùng). */
export async function goiPython<T>(goc: string, duong: string, token: string, body: unknown): Promise<Kq<T>> {
  const headers: Record<string, string> = { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...(await tieuDeBuocHai()) };
  const vuot = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
  if (vuot) headers["x-vercel-protection-bypass"] = vuot;
  let res: Response;
  try {
    res = await fetch(new URL(duong, goc), { method: "POST", headers, body: JSON.stringify(body), cache: "no-store", signal: AbortSignal.timeout(58_000) });
  } catch {
    return loi("khong_ket_noi");
  }
  const kq = (await res.json().catch(() => null)) as Kq<T> | null;
  if (!kq || typeof kq !== "object" || !("ok" in kq)) return loi(res.status === 401 ? "khong_dang_nhap" : "loi_chung");
  return kq;
}

export async function xepThu(p: { rest: Rest; token: string; uid: string }, termId: string, goc: string): Promise<Kq<{ run_id: string; stats: ThongKe }>> {
  const h = await docHocKy(p.rest, termId);
  if (!h.ok) return { ok: false, data: null, errors: h.errors };
  if (!h.data) return loi("khong_tim_thay");
  if (!coTheXep(h.data.phase)) return loi("sai_giai_doan_xep", { giai_doan: h.data.phase });
  const quyen = await p.rest.rpc<boolean>("term_admin", { t: termId });
  if (!quyen.ok) return { ok: false, data: null, errors: quyen.errors };
  if (quyen.data !== true) {
    ghiSuKien("phan_quyen", "tu_choi", { uid: p.uid, duong: "/a/[org]/hoc-ky/[term]" });
    return loi("khong_du_quyen");
  }
  let sql: ReturnType<typeof sqlDichVu>;
  try {
    sql = sqlDichVu();
  } catch {
    return loi("chua_cau_hinh");
  }
  const goiSql = async <T>(text: string, params: unknown[]): Promise<Kq<T>> => {
    try {
      const [r] = await sql<{ kq: Kq<T> }>(text, params);
      return r?.kq ?? loi("loi_chung");
    } catch {
      return loi("khong_ket_noi");
    }
  };
  // Chốt bài thi quá hạn TRƯỚC khi lấy dấu vân tay dữ liệu, rồi mới đọc dữ liệu cho động cơ: ghi_lan_xep so dấu vân tay
  // lúc ghi với dấu vân tay này, dữ liệu đổi trong lúc xếp thì lần xếp bị từ chối (du_lieu_da_doi) thay vì lưu kết quả lệch.
  await p.rest.rpc("chot_qua_han_hoc_ky", { p_term: termId });
  const hat = await goiSql<{ seed: number; dau_van_tay: string }>("select public.lay_hat_giong($1::uuid, $2::uuid) as kq", [termId, p.uid]);
  if (!hat.ok || !hat.data) return hat as Kq<never>;
  const nguon = await docNguonXuat(p.rest, h.data);
  if (!nguon.ok || !nguon.data) return { ok: false, data: null, errors: nguon.errors.length ? nguon.errors : [{ code: "khong_du_quyen", params: {} }] };
  if (!nguon.data.hocSinh.length) return loi("khong_co_hoc_sinh");
  const chua = await demBaiChuaCham(p.rest, nguon.data);
  if (!chua.ok) return { ok: false, data: null, errors: chua.errors };
  if (chua.data) return loi("thieu_diem_cham", { n: chua.data });
  const duLieu = dungBanMau(ghepDauVaoXuat(nguon.data));
  const bd = banDoTuNguon(nguon.data);
  const kq = await goiPython<KetQuaDongCo>(goc, "/api/phan_bo/chay", p.token, { term_id: termId, seed: hat.data.seed, du_lieu: duLieu });
  if (!kq.ok || !kq.data) return { ok: false, data: null, errors: tenClbTrongLoi(kq.errors, nguon.data) };
  if (kq.data.seed !== hat.data.seed) return loi("hat_giong_da_khoa");
  const g = ghepKetQua(kq.data, bd);
  if (!g.ok) return loi(g.code);
  // SUA-F1 S7: đọc lại dữ liệu NGAY trước khi ghi; khác dữ liệu đã đưa cho động cơ thì từ chối (ghi_lan_xep còn so dấu vân tay SQL).
  const bamDaXep = bamDauVao(duLieu);
  const lai = await docNguonXuat(p.rest, h.data);
  if (!lai.ok || !lai.data) return { ok: false, data: null, errors: lai.errors.length ? lai.errors : [{ code: "khong_du_quyen", params: {} }] };
  if (bamDauVao(dungBanMau(ghepDauVaoXuat(lai.data))) !== bamDaXep) return loi("du_lieu_da_doi");
  // BM4: gói tự kiểm ghi CÙNG câu lệnh với lần xếp (một giao dịch): có lần xếp thì có gói, lỗi gói thì không có lần xếp.
  return goiSql("with k as (select public.ghi_lan_xep($1::uuid, $2::uuid, $3::int, $4, $5, $6::jsonb, $7) as kq) "
    + "select k.kq, public.ghi_goi_tu_kiem((k.kq -> 'data' ->> 'run_id')::uuid, $8::jsonb) as goi from k",
    [termId, p.uid, hat.data.seed, bamDaXep, kq.data.sha256, JSON.stringify(g.rows), hat.data.dau_van_tay,
      JSON.stringify(kq.data.goi_tu_kiem ?? null)]);
}
