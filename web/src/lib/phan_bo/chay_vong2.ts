import "server-only";
/**
 * BS2: một lần xếp thử VÒNG 2 trên web, cùng động cơ kiosk (`/api/phan_bo/chay`) như C1.
 *  1. `vong2_dau_vao` (hàm chỉ-dịch-vụ, kiểm admin + giai đoạn + cửa đã đóng) trả MỘT lần: hạt giống ĐÃ KHOÁ của học kỳ, dấu vân tay,
 *     chỗ còn lại từng CLB, ai đủ điều kiện, danh sách vòng 2 và số bốc thăm vòng 1;
 *  2. dựng đầu vào: CÙNG tập học sinh (nên cùng bộ số bốc thăm khi cùng hạt giống), cùng điểm và huy chương, CLB giới hạn có sức chứa = chỗ còn lại,
 *     danh sách nguyện vọng = danh sách vòng 2 (học sinh không thuộc diện không có nguyện vọng nên không giành chỗ);
 *  3. kiểm số bốc thăm động cơ trả về TRÙNG số vòng 1 trước khi ghi; `ghi_vong_2` kiểm lại và ghi một giao dịch.
 * Không dùng kết quả vòng 1 hay hạng nguyện vọng làm độ ưu tiên: đầu vào ưu tiên chỉ có điểm, huy chương, số bốc thăm.
 */
import { sqlDichVu } from "../db/admin";
import type { Kq, Loi, Rest } from "../db/rest";
import { docHocKy, docNguonXuat, ghepDauVaoXuat } from "../hoc_ky/du_lieu";
import { dungBanMau } from "../hoc_ky/xuat_so_nhap";
import { goiPython } from "./chay";
import { bamDauVao, banDoTuNguon, ghepKetQua, type KetQuaDongCo, type ThongKe } from "./ket_qua";
import { chanDoiClb, chonDongGhi, dungNguonVong2, type DauVaoDoiClb, type DauVaoVong2 } from "./vong2_dau_vao";
import { GIAI_DOAN_DOI_CLB, GIAI_DOAN_VONG2, type PhamViVong2 } from "./vong2";
import { ghiSuKien } from "@/lib/bao_mat/nhat_ky_bao_mat";

const loi = (code: string, params: Loi["params"] = {}): Kq<never> => ({ ok: false, data: null, errors: [{ code, params }] });

export async function xepVong2(p: { rest: Rest; token: string; uid: string }, termId: string, goc: string,
  phamVi: PhamViVong2 = "chua_co_cho"): Promise<Kq<{ run_id: string; stats: ThongKe }>> {
  const h = await docHocKy(p.rest, termId);
  if (!h.ok) return { ok: false, data: null, errors: h.errors };
  if (!h.data) return loi("khong_tim_thay");
  const giaiDoan: readonly string[] = phamVi === "doi_clb" ? GIAI_DOAN_DOI_CLB : GIAI_DOAN_VONG2;
  if (!giaiDoan.includes(h.data.phase)) return loi("sai_giai_doan_vong_2", { giai_doan: h.data.phase });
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
  const dv = await goiSql<DauVaoVong2>("select public.vong2_dau_vao($1::uuid, $2::uuid, $3) as kq", [termId, p.uid, phamVi]);
  if (!dv.ok || !dv.data) return dv as Kq<never>;
  if (!dv.data.du_dieu_kien.length) return loi("vong_2_khong_co_hoc_sinh");
  const nguon = await docNguonXuat(p.rest, h.data);
  if (!nguon.ok || !nguon.data) return { ok: false, data: null, errors: nguon.errors.length ? nguon.errors : [{ code: "khong_du_quyen", params: {} }] };
  const nguonV2 = dungNguonVong2(nguon.data, dv.data);
  const duLieu = dungBanMau(ghepDauVaoXuat(nguonV2));
  const kq = await goiPython<KetQuaDongCo>(goc, "/api/phan_bo/chay", p.token, { term_id: termId, seed: dv.data.seed, du_lieu: duLieu });
  if (!kq.ok || !kq.data) return kq as Kq<never>;
  if (kq.data.seed !== dv.data.seed) return loi("hat_giong_da_khoa");
  const g = ghepKetQua(kq.data, banDoTuNguon(nguonV2));
  if (!g.ok) return loi(g.code);
  const ds = chonDongGhi(g.rows, dv.data);
  if (!ds.ok) return loi(ds.code);
  // T1-5: doi_clb chặn người vượt trần rời CLB / làm CLB cũ dưới min_members (SQL kiểm lại khi ghi và khi công bố).
  const ghi = phamVi === "doi_clb" ? chanDoiClb(ds.rows, dv.data as DauVaoDoiClb).rows : ds.rows;
  return goiSql("select public.ghi_vong_2($1::uuid, $2::uuid, $3::int, $4, $5, $6::jsonb, $7, $8) as kq",
    [termId, p.uid, dv.data.seed, bamDauVao(duLieu), kq.data.sha256, JSON.stringify(ghi), dv.data.dau_van_tay, phamVi]);
}
