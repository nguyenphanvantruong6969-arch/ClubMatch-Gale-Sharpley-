/**
 * A7: đọc danh sách học sinh từ CSV (xuất từ Excel hoặc Google Sheets). Hàm thuần, chạy được ở trình duyệt và máy chủ.
 * Nhận dấu phẩy, chấm phẩy hoặc tab (Excel tiếng Việt hay xuất dấu chấm phẩy); ngoặc kép theo RFC 4180; bỏ BOM.
 * Hàng đầu là tiêu đề. Cột nhận nhiều tên (có dấu hoặc không): email, họ tên, lớp, mã học sinh. Chỉ email là bắt buộc.
 * Kiểm ở đây chỉ để xem trước nhanh; hàm SQL `nhap_danh_sach` kiểm lại tất cả (kể cả mã trùng với dữ liệu đã có).
 */

export interface DongNhap {
  email: string;
  full_name: string;
  class_name: string;
  student_code: string;
}

export interface LoiDong {
  /** Dòng dữ liệu, đếm từ 1 (dòng tiêu đề không tính), khớp với `dong` của hàm SQL. */
  dong: number;
  code: string;
  /** Mã học sinh liên quan (cho câu chữ `ma_hoc_sinh_sai`, `trung_ma_trong_tep`). */
  ma?: string;
}

export interface KetQuaDoc {
  rows: DongNhap[];
  loi: LoiDong[];
  /** Lỗi cả tệp (không đọc được tiêu đề, thiếu cột email, quá dài). */
  loiTep: string | null;
  /** Tên cột gốc trong tệp -> trường được hiểu, để hiển thị cho người dùng. */
  cot: Partial<Record<keyof DongNhap, string>>;
}

export const TOI_DA_DONG = 5000;
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const MA = /^[A-Za-z0-9._-]{1,64}$/;

const TEN_COT: Record<keyof DongNhap, string[]> = {
  email: ["email", "e_mail", "mail", "dia_chi_email", "email_truong", "thu_dien_tu"],
  full_name: ["ho_ten", "ho_va_ten", "ten", "full_name", "name", "hoc_sinh", "ten_hoc_sinh"],
  class_name: ["lop", "class", "class_name", "lop_hoc"],
  student_code: ["ma_hoc_sinh", "ma_hs", "ma", "student_code", "student_id", "code", "id"],
};

/** "Mã học sinh" -> "ma_hoc_sinh". */
export function chuanHoaTenCot(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function doanDauPhan(dong: string): string {
  const dem = (c: string) => dong.split(c).length - 1;
  const ung = [",", ";", "\t"].map((c) => [c, dem(c)] as const).sort((a, b) => b[1] - a[1]);
  return ung[0][1] > 0 ? ung[0][0] : ",";
}

/** Tách văn bản CSV thành các hàng ô (RFC 4180: ngoặc kép, "" trong ngoặc, xuống dòng trong ngoặc). */
export function tachCsv(van: string, dau: string): string[][] {
  const hang: string[][] = [];
  let o = "";
  let dong: string[] = [];
  let trongNgoac = false;
  for (let i = 0; i < van.length; i++) {
    const c = van[i];
    if (trongNgoac) {
      if (c === '"') {
        if (van[i + 1] === '"') { o += '"'; i++; } else trongNgoac = false;
      } else o += c;
      continue;
    }
    if (c === '"' && o === "") trongNgoac = true;
    else if (c === dau) { dong.push(o); o = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && van[i + 1] === "\n") i++;
      dong.push(o); hang.push(dong); dong = []; o = "";
    } else o += c;
  }
  if (o !== "" || dong.length > 0) { dong.push(o); hang.push(dong); }
  return hang.filter((h) => h.some((x) => x.trim() !== ""));
}

export function docDanhSach(van: string): KetQuaDoc {
  const sach = van.replace(/^﻿/, "");
  const dongDau = sach.split(/\r?\n/, 1)[0] ?? "";
  const hang = tachCsv(sach, doanDauPhan(dongDau));
  const rong: KetQuaDoc = { rows: [], loi: [], loiTep: null, cot: {} };
  if (hang.length === 0) return { ...rong, loiTep: "tep_trong" };
  const tieuDe = hang[0].map(chuanHoaTenCot);
  const viTri: Partial<Record<keyof DongNhap, number>> = {};
  const cot: KetQuaDoc["cot"] = {};
  for (const k of Object.keys(TEN_COT) as (keyof DongNhap)[]) {
    const i = tieuDe.findIndex((t) => TEN_COT[k].includes(t));
    if (i >= 0) { viTri[k] = i; cot[k] = hang[0][i].trim(); }
  }
  if (viTri.email === undefined) return { ...rong, loiTep: "thieu_cot_email", cot };
  const du = hang.slice(1);
  if (du.length === 0) return { ...rong, loiTep: "tep_trong", cot };
  if (du.length > TOI_DA_DONG) return { ...rong, loiTep: "danh_sach_qua_dai", cot };
  const lay = (h: string[], k: keyof DongNhap) => (viTri[k] === undefined ? "" : (h[viTri[k] as number] ?? "").trim());
  const rows: DongNhap[] = [];
  const loi: LoiDong[] = [];
  const thayEmail = new Set<string>();
  const thayMa = new Set<string>();
  du.forEach((h, j) => {
    const dong = j + 1;
    const r: DongNhap = {
      email: lay(h, "email").toLowerCase(),
      full_name: lay(h, "full_name"),
      class_name: lay(h, "class_name"),
      student_code: lay(h, "student_code"),
    };
    rows.push(r);
    if (r.email.length < 3 || r.email.length > 254 || !EMAIL.test(r.email)) loi.push({ dong, code: "email_sai" });
    else if (thayEmail.has(r.email)) loi.push({ dong, code: "trung_email_trong_tep" });
    thayEmail.add(r.email);
    if (r.full_name.length > 200) loi.push({ dong, code: "ten_qua_dai" });
    if (r.class_name.length > 64) loi.push({ dong, code: "lop_sai" });
    if (r.student_code) {
      if (!MA.test(r.student_code)) loi.push({ dong, code: "ma_hoc_sinh_sai", ma: r.student_code.slice(0, 64) });
      else if (thayMa.has(r.student_code)) loi.push({ dong, code: "trung_ma_trong_tep", ma: r.student_code });
      thayMa.add(r.student_code);
    }
  });
  return { rows, loi, loiTep: null, cot };
}
