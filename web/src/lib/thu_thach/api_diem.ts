/**
 * Cầu nối nhập CSV điểm cho trình duyệt giáo viên: xem trước (`commit: false`) rồi ghi (`commit: true`) bằng MỘT hàm SQL
 * (`nhap_diem_csv`, một giao dịch) với token của chính người gọi. Hàm thuần: nhận thân yêu cầu dạng chữ, trả `{status, body}`.
 */
import { UUID } from "../portal/dieu_huong";
import { Rest, type CauHinhRest, type Loi } from "../db/rest";
import { nhapDiemCsv } from "./cham_diem";
import { TOI_DA_DONG_CSV, type DongCsv } from "./diem";
import { goiCoNhatKy } from "../bao_mat/goi_co_nhat_ky";

export const TOI_DA_THAN_CSV = 1_200_000;
interface Kq { status: number; body: { ok: boolean; data: unknown; errors: Loi[] } }
const loi = (status: number, code: string, params: Loi["params"] = {}): Kq => ({ status, body: { ok: false, data: null, errors: [{ code, params }] } });
const chuoi = (x: unknown, max: number) => (typeof x === "string" && x.length <= max ? x : null);

export async function xuLyNhapDiem(than: string, cfg: CauHinhRest, token: string, goi: typeof fetch = fetch): Promise<Kq> {
  if (than.length > TOI_DA_THAN_CSV) return loi(413, "csv_khong_hop_le", { ly_do: "qua_lon" });
  let b: { term?: unknown; commit?: unknown; rows?: unknown };
  try {
    b = JSON.parse(than);
  } catch {
    return loi(400, "csv_khong_hop_le");
  }
  if (typeof b !== "object" || b === null || typeof b.term !== "string" || !UUID.test(b.term) || typeof b.commit !== "boolean"
    || !Array.isArray(b.rows) || b.rows.length === 0 || b.rows.length > TOI_DA_DONG_CSV) return loi(400, "csv_khong_hop_le");
  const rows: DongCsv[] = [];
  for (const x of b.rows as Record<string, unknown>[]) {
    const code = chuoi(x?.student_code, 64);
    const club = chuoi(x?.club, 200);
    const score = chuoi(x?.score, 16);
    const line = x?.line;
    if (code === null || club === null || score === null || typeof line !== "number" || !Number.isInteger(line) || line < 0) return loi(400, "csv_khong_hop_le");
    rows.push({ line, student_code: code, club, score });
  }
  const r = await nhapDiemCsv(new Rest(cfg, token, goiCoNhatKy(goi)), b.term, rows, b.commit);
  const ma = r.errors[0]?.code;
  if (ma === "khong_dang_nhap") return { status: 401, body: { ok: false, data: r.data, errors: r.errors } };
  if (ma === "khong_ket_noi") return { status: 503, body: { ok: false, data: r.data, errors: r.errors } };
  return { status: 200, body: { ok: r.ok, data: r.data, errors: r.errors } };
}
