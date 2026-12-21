import "server-only";
import type { Kq, Loi } from "@/lib/db/rest";
import type { SqlDichVu } from "@/lib/db/admin";
import { bamMa, dinhDang, taoMa } from "./ma";

/**
 * MD3: phát mã đăng nhập cá nhân và cấp lại. Mã gốc chỉ sống trong bộ nhớ của yêu cầu này (để in phiếu); CSDL chỉ nhận
 * `bamMa(ma, pepper)` + 4 ký tự cuối. Không ghi mã vào nhật ký, không lưu tệp.
 */
export type CheDo = "moi" | "lop" | "nguoi";
export const CHE_DO: readonly CheDo[] = ["moi", "lop", "nguoi"];

export interface DongPhat { id: string; ten: string; lop: string | null; ma_hs: string | null; vai: "student" | "teacher" }
export interface Phieu { ten: string; lop: string | null; ma_hs: string | null; vai: "student" | "teacher"; ma: string }

const loi = (code: string): Loi => ({ code, params: {} });
const that = <T>(code: string): Kq<T> => ({ ok: false, data: null, errors: [loi(code)] });

/** Pepper từ môi trường: thiếu hoặc ngắn hơn 32 ký tự -> null (trả `chua_cau_hinh`, không phát gì). */
export function docPepper(env: Record<string, string | undefined> = process.env): { pepper: string; phienBan: number } | null {
  const pepper = env.MA_DANG_NHAP_PEPPER ?? "";
  const phienBan = Number(env.MA_DANG_NHAP_PEPPER_PHIEN_BAN ?? "1");
  if (pepper.length < 32 || !Number.isInteger(phienBan) || phienBan < 1 || phienBan > 32767) return null;
  return { pepper, phienBan };
}

/** Sinh một mã cho mỗi dòng (không trùng trong lô) và bản băm tương ứng. `sinh` chỉ để test truyền nguồn cố định. */
export function taoLo(ds: DongPhat[], pepper: string, sinh: () => string = () => taoMa()) {
  const thay = new Set<string>();
  const phieu: Phieu[] = [];
  const bam: string[] = [];
  const goiY: string[] = [];
  for (const d of ds) {
    let ma = sinh();
    for (let i = 0; thay.has(ma); i++) {
      if (i > 20) throw new Error("nguon_ngau_nhien_loi");
      ma = sinh();
    }
    thay.add(ma);
    phieu.push({ ten: d.ten, lop: d.lop, ma_hs: d.ma_hs, vai: d.vai, ma: dinhDang(ma) });
    bam.push(bamMa(ma, pepper)); // hex 64 ký tự; SQL đổi sang bytea
    goiY.push(ma.slice(-4));
  }
  return { phieu, bam, goiY };
}

/** Thứ tự in: giáo viên trước, rồi theo lớp, rồi theo tên (tiếng Việt). */
export function xepPhieu(p: Phieu[], locale = "vi"): Phieu[] {
  const so = new Intl.Collator(locale, { numeric: true, sensitivity: "base" });
  return [...p].sort((a, b) =>
    (a.vai === b.vai ? 0 : a.vai === "teacher" ? -1 : 1) ||
    so.compare(a.lop ?? "\uffff", b.lop ?? "\uffff") ||
    so.compare(a.ten, b.ten) ||
    so.compare(a.ma_hs ?? "", b.ma_hs ?? ""));
}

type JsonKq<T> = { ok: boolean; data: T | null; errors: Loi[] };
export interface DongCanMa extends DongPhat { ma_cu: string | null }
export interface LoChuanBi { dong: DongCanMa[]; phieu: Phieu[]; bam: string[]; goiY: string[]; phienBan: number }

/**
 * Bước 1: đọc ai cần mã và sinh mã trong bộ nhớ. CHƯA ghi gì: người gọi dựng PDF trước, chỉ ghi khi PDF đã sẵn sàng,
 * để PDF lỗi thì không có mã nào bị thu hồi hay phát mà không ai thấy.
 */
export async function chuanBiPhat(
  sql: SqlDichVu,
  a: { orgId: string; uid: string; cheDo: CheDo; lop?: string | null; maHs?: string | null },
  env: Record<string, string | undefined> = process.env,
  sinh?: () => string,
): Promise<Kq<LoChuanBi>> {
  const p = docPepper(env);
  if (!p) return that("chua_cau_hinh");
  if (!CHE_DO.includes(a.cheDo)) return that("du_lieu_sai");
  const [ds] = await sql<{ kq: JsonKq<DongCanMa[]> }>(
    "select app.md3_ds_phat($1, $2, $3, $4, $5) as kq",
    [a.orgId, a.uid, a.cheDo, a.lop ?? null, a.maHs ?? null],
  );
  if (!ds?.kq?.ok) return { ok: false, data: null, errors: ds?.kq?.errors?.length ? ds.kq.errors : [loi("loi_chung")] };
  const dong = ds.kq.data ?? [];
  if (dong.length === 0) return that("khong_co_ai_can_ma");
  const lo = taoLo(dong, p.pepper, sinh);
  return { ok: true, data: { dong, ...lo, phienBan: p.phienBan }, errors: [] };
}

/**
 * Bước 2: MỘT lệnh = một giao dịch (app.md3_ghi_ma): thu hồi đúng các mã cũ đã thấy ở bước 1, thêm mã mới, một dòng
 * audit_log tổng. Có ai đổi mã giữa hai bước (bấm hai lần, hai admin) -> `thu_lai`, không ghi gì.
 */
export async function ghiPhat(
  sql: SqlDichVu, a: { orgId: string; uid: string; cheDo: CheDo }, lo: LoChuanBi,
): Promise<Kq<{ soMa: number; thuHoi: number }>> {
  const [gh] = await sql<{ kq: JsonKq<{ so_ma: number; thu_hoi: number }> }>(
    "select app.md3_ghi_ma($1, $2, $3, $4::uuid[], array(select decode(h, 'hex') from unnest($5::text[]) with ordinality t (h, i) order by i), $6::text[], $7::uuid[], $8::smallint) as kq",
    [a.orgId, a.uid, a.cheDo, lo.dong.map((d) => d.id), lo.bam, lo.goiY, lo.dong.map((d) => d.ma_cu).filter((x): x is string => !!x), lo.phienBan],
  );
  if (!gh?.kq?.ok) return { ok: false, data: null, errors: gh?.kq?.errors?.length ? gh.kq.errors : [loi("loi_chung")] };
  return { ok: true, data: { soMa: gh.kq.data?.so_ma ?? 0, thuHoi: gh.kq.data?.thu_hoi ?? 0 }, errors: [] };
}
