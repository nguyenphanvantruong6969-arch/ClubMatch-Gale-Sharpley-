/**
 * Điểm thử thách (W4-L4): phần THUẦN (không mạng, không đáp án) để cả trang giáo viên, thành phần nhập CSV và đường xuất Sổ nhập dùng chung.
 *  - `banDoDiem`: bảng `score` -> bản đồ `${membership_id}:${club_id}` -> điểm, đúng thứ `ghepDauVaoXuat` (W3) cần (`NguonXuat.diem`).
 *    Quy ước với kiosk: CÓ điểm = đã thi (kể cả điểm DƯỚI mốc: kiosk tự áp `diem_san`), KHÔNG có điểm = không thi.
 *  - `trangThaiDiem`: BELOW_PASS / NOT_ATTEMPTED ... (cùng luật với SQL `bang_diem_thu_thach`).
 *  - `docCsvDiem`: đọc tệp CSV `student_code, club, score` thành các dòng gửi cho `nhap_diem_csv`.
 * Bất biến 2: không có gì ở đây đọc hạng nguyện vọng hay kết quả phiên trước.
 */
import type { Loi } from "../supabase/rest";

export type TrangThaiDiem = "GRADED" | "BELOW_PASS" | "NOT_ATTEMPTED" | "IN_PROGRESS" | "PENDING";

export interface HangDiem { challenge_id: string; membership_id: string; final_score: number }
export interface ThuThachClb { id: string; club_id: string }

/** `${membership_id}:${club_id}` -> điểm nguyên 0..10 (mỗi học sinh một điểm cho mỗi CLB). */
export function banDoDiem(thuThach: ThuThachClb[], diem: HangDiem[]): Map<string, number> {
  const clbCua = new Map(thuThach.map((t) => [t.id, t.club_id]));
  const ra = new Map<string, number>();
  for (const d of diem) {
    const clb = clbCua.get(d.challenge_id);
    if (clb && Number.isInteger(d.final_score) && d.final_score >= 0 && d.final_score <= 10) ra.set(`${d.membership_id}:${clb}`, d.final_score);
  }
  return ra;
}

/** Cùng luật với SQL: có điểm thì so với mốc; không có điểm thì xét lượt làm. */
export function trangThaiDiem(diem: number | null, passMark: number, coLuot: boolean, daNop: boolean): TrangThaiDiem {
  if (diem !== null) return diem < passMark ? "BELOW_PASS" : "GRADED";
  if (!coLuot) return "NOT_ATTEMPTED";
  return daNop ? "PENDING" : "IN_PROGRESS";
}

// ------------------------------------------------------------------ CSV
export interface DongCsv { line: number; student_code: string; club: string; score: string }
export const TOI_DA_DONG_CSV = 5000;
export const TOI_DA_BYTE_CSV = 1_000_000;

const BI_DANH: Record<string, "student_code" | "club" | "score"> = {
  student_code: "student_code", ma_hoc_sinh: "student_code", mahocsinh: "student_code", ma: "student_code",
  club: "club", clb: "club", cau_lac_bo: "club", ten_clb: "club",
  score: "score", diem: "score",
};

function tachDong(dong: string, ngan: string): string[] {
  const o: string[] = [];
  let cur = "";
  let trongNhay = false;
  for (let i = 0; i < dong.length; i++) {
    const c = dong[i];
    if (trongNhay) {
      if (c === '"' && dong[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') trongNhay = false;
      else cur += c;
    } else if (c === '"') trongNhay = true;
    else if (c === ngan) { o.push(cur); cur = ""; }
    else cur += c;
  }
  o.push(cur);
  return o.map((x) => x.trim());
}

const loi = (code: string, params: Loi["params"] = {}): Loi => ({ code, params });
const chuanHoaTen = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");

/** Đọc CSV: dấu phân cách `,` `;` hoặc tab (đoán theo dòng tiêu đề), có dấu nháy kép, BOM; tiêu đề tiếng Anh hoặc tiếng Việt. */
export function docCsvDiem(van: string): { ok: true; rows: DongCsv[] } | { ok: false; loi: Loi } {
  if (van.length > TOI_DA_BYTE_CSV) return { ok: false, loi: loi("csv_khong_hop_le", { ly_do: "qua_lon" }) };
  const dong = van.replace(/^\uFEFF/, "").split(/\r\n|\n|\r/);
  let dau = 0;
  while (dau < dong.length && dong[dau].trim() === "") dau++;
  if (dau >= dong.length) return { ok: false, loi: loi("csv_khong_hop_le", { ly_do: "rong" }) };
  const tieuDe = dong[dau];
  const ngan = [",", ";", "\t"].map((c) => [c, tieuDe.split(c).length] as const).sort((a, b) => b[1] - a[1])[0][0];
  const cot = tachDong(tieuDe, ngan).map((x) => BI_DANH[chuanHoaTen(x)]);
  const vi = { student_code: cot.indexOf("student_code"), club: cot.indexOf("club"), score: cot.indexOf("score") };
  if (vi.student_code < 0 || vi.club < 0 || vi.score < 0) return { ok: false, loi: loi("csv_khong_hop_le", { ly_do: "thieu_cot" }) };
  const rows: DongCsv[] = [];
  for (let i = dau + 1; i < dong.length; i++) {
    if (dong[i].trim() === "") continue;
    const o = tachDong(dong[i], ngan);
    rows.push({ line: i + 1, student_code: o[vi.student_code] ?? "", club: o[vi.club] ?? "", score: o[vi.score] ?? "" });
    if (rows.length > TOI_DA_DONG_CSV) return { ok: false, loi: loi("csv_khong_hop_le", { ly_do: "qua_nhieu_dong", toi_da: TOI_DA_DONG_CSV }) };
  }
  if (rows.length === 0) return { ok: false, loi: loi("csv_khong_hop_le", { ly_do: "khong_co_dong" }) };
  return { ok: true, rows };
}
