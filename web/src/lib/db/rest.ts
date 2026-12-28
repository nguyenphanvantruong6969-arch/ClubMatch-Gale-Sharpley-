/**
 * Máy khách PostgREST tối giản (Data API của Neon) bằng `fetch`, không thêm thư viện. Mọi lời gọi mang token của CHÍNH người dùng,
 * nên Row-Level Security (W2/W3 L2) quyết định ai thấy và ghi gì; mã ở đây không tự kiểm quyền.
 * Trả `{ok, data, errors}` với `errors = [{code, params}]` (bất biến 6); câu chữ nằm ở messages `hocKy.loi.*`.
 */
import { HAN_CHO_MS } from "../bao_mat/han_cho";
import { headerVua } from "../bao_mat/header_ra";
import { ghiSuKien } from "../bao_mat/nhat_ky_bao_mat";

export interface Loi {
  code: string;
  params: Record<string, string | number>;
}

export interface Kq<T> {
  ok: boolean;
  data: T | null;
  errors: Loi[];
}

export interface CauHinhRest {
  url: string;
}

/**
 * Data API của Neon (`NEON_DATA_API_URL`, dạng `https://…/neondb/rest/v1`, chỉ https). Không có hay sai dạng thì `null`
 * (gọi nơi dùng trả `chua_cau_hinh`). C8: bỏ Supabase, không còn anon key hay `apikey`.
 */
export function cauHinhTuMoiTruong(env: Record<string, string | undefined> = process.env): CauHinhRest | null {
  const neon = (env.NEON_DATA_API_URL ?? "").replace(/\/+$/, "");
  return /^https:\/\/[^/?#@\s]+\/[^?#\s]+\/rest\/v1$/.test(neon) ? { url: neon.replace(/\/rest\/v1$/, "") } : null;
}

/** ASVS 4.2.5: địa chỉ dài hơn mức này không gửi (Data API trả 431 khi địa chỉ cùng header quá khoảng 16 KB). */
const DIA_CHI_TOI_DA = 12_000;
/** ASVS 15.4.3: giao dịch bị huỷ vì bế tắc hay xung đột thì chưa ghi gì, nên thử lại đúng một lần. */
const THU_LAI = new Set(["40P01", "40001"]);

/** QM3: lời gọi từ mức này trở lên được ghi lại để biết chỗ nào chậm thật. */
const CHAM_MS = 500;

/** Số ký tự tối đa của một danh sách `in.(...)` trong một lời gọi. */
const DANH_SACH_TOI_DA = 6_000;

const loi = (code: string, params: Loi["params"] = {}): Loi => ({ code, params });
const that = <T = never>(code: string, params: Loi["params"] = {}): Kq<T> => ({ ok: false, data: null, errors: [loi(code, params)] });

/** Mã lỗi hiển thị cho một phản hồi lỗi của PostgREST. */
export function maLoiTuHttp(status: number, body: unknown): string {
  // PK1: app.uid() từ chối phiên chưa qua bước hai.
  if (typeof body === "object" && body !== null && (body as { message?: unknown }).message === "can_buoc_hai") return "can_buoc_hai";
  const pg = typeof body === "object" && body !== null ? String((body as { code?: unknown }).code ?? "") : "";
  if (status === 401) return "khong_dang_nhap";
  if (status === 403 || pg === "42501") return "khong_du_quyen";
  if (pg === "23505") return "da_ton_tai";
  if (pg === "25006") return "che_do_chi_doc";
  if (pg.startsWith("23") || pg === "22P02" || status === 400 || status === 422) return "du_lieu_sai";
  if (status === 404 || status === 406) return "khong_tim_thay";
  return "loi_chung";
}

export class Rest {
  constructor(
    private readonly cfg: CauHinhRest,
    private readonly token: string,
    private readonly goi: typeof fetch = fetch,
  ) {}

  private async chay<T>(duong: string, init: RequestInit, hopLe: (b: unknown) => boolean = () => true, lanDau = true, nhanHeader?: (h: Headers) => void): Promise<Kq<T>> {
    let res: Response;
    let text: string;
    const diaChi = `${this.cfg.url}/rest/v1/${duong}`;
    if (diaChi.length > DIA_CHI_TOI_DA) {
      ghiSuKien("loi_kiem_soat", "that_bai", { duong: "/data-api", lyDo: "dia_chi_qua_dai" });
      return that("du_lieu_sai");
    }
    if (!headerVua(`Bearer ${this.token}`)) return that("khong_dang_nhap");
    // PK1: chỉ nạp ở máy chủ (tệp này còn được thành phần client nhập kiểu); không có phiên thì không thêm gì.
    const buocHai = typeof window === "undefined"
      ? await import("../passkey/tieu_de").then((m) => m.tieuDeBuocHai(), (): Record<string, string> => ({}))
      : {};
    const batDau = performance.now();
    try {
      res = await this.goi(diaChi, {
        signal: AbortSignal.timeout(HAN_CHO_MS.duLieu),
        ...init,
        cache: "no-store",
        redirect: "error",
        headers: {
          Authorization: `Bearer ${this.token}`,
          "Content-Type": "application/json",
          ...buocHai,
          ...((init.headers as Record<string, string>) ?? {}),
        },
      });
      text = await res.text();
      const ms = Math.round(performance.now() - batDau);
      // Chỉ tên bảng hay hàm: phần sau dấu `?` chứa mã người dùng nên không bao giờ ghi.
      if (ms >= CHAM_MS) console.log(JSON.stringify({ loai: "cham", dich: duong.split("?")[0], ms }));
      nhanHeader?.(res.headers);
    } catch (e) {
      // ASVS 16.3.4: lỗi kết nối hay quá thời gian chờ; không ghi địa chỉ vì nó chứa mã dòng.
      ghiSuKien("loi_kiem_soat", "that_bai", { duong: "/data-api", lyDo: (e as Error)?.name === "TimeoutError" ? "data_api_cho" : "data_api" });
      return that("khong_ket_noi");
    }
    let body: unknown = null;
    if (text) {
      try {
        body = JSON.parse(text);
      } catch {
        return that("loi_chung");
      }
    }
    if (!res.ok) {
      const pg = String((body as { code?: unknown } | null)?.code ?? "");
      if (lanDau && THU_LAI.has(pg)) return this.chay<T>(duong, init, hopLe, false, nhanHeader);
      return that(maLoiTuHttp(res.status, body));
    }
    if (!hopLe(body)) return that("khong_du_quyen");
    return { ok: true, data: body as T, errors: [] };
  }

  /** `query` đã mã hóa, ví dụ `org_id=eq.<uuid>&select=id,name&order=name`. */
  select<T>(bang: string, query = ""): Promise<Kq<T[]>> {
    return this.chay<T[]>(`${bang}${query ? `?${query}` : ""}`, { method: "GET" });
  }

  /** QM3: số dòng khớp `query` (vẫn qua RLS) mà không tải dòng nào. Máy chủ không trả số thì `loi_chung`. */
  async dem(bang: string, query: string): Promise<Kq<number>> {
    let so = NaN;
    const r = await this.chay<unknown>(`${bang}?${query}&limit=0`, { method: "GET", headers: { Prefer: "count=exact" } }, () => true, true,
      (h) => { so = Number(/\/(\d+)$/.exec(h.get("content-range") ?? "")?.[1] ?? NaN); });
    if (!r.ok) return that<number>(r.errors[0].code, r.errors[0].params);
    return Number.isFinite(so) ? { ok: true, data: so, errors: [] } : that<number>("loi_chung");
  }

  insert<T>(bang: string, dong: object | object[]): Promise<Kq<T[]>> {
    return this.chay<T[]>(bang, { method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify(dong) },
      (b) => Array.isArray(b) && b.length > 0);
  }

  /**
   * Chèn mà KHÔNG xin trả dòng (DT1). Bắt buộc cho `term`: policy đọc `term_readable(id)` tra lại chính bảng `term`, mà dòng vừa chèn
   * chưa hiện trong cùng câu lệnh, nên `RETURNING` luôn bị 42501 dù người gọi có quyền. RLS vẫn chặn chèn trái quyền bằng 403.
   */
  insertKhongDoc(bang: string, dong: object | object[]): Promise<Kq<null>> {
    return this.chay<null>(bang, { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify(dong) });
  }

  /** RLS lọc im lặng: không dòng nào bị sửa nghĩa là không có quyền (hoặc không có dòng), nên coi là `khong_du_quyen`. */
  patch<T>(bang: string, query: string, thayDoi: object): Promise<Kq<T[]>> {
    return this.chay<T[]>(`${bang}?${query}`, { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify(thayDoi) },
      (b) => Array.isArray(b) && b.length > 0);
  }

  delete<T>(bang: string, query: string): Promise<Kq<T[]>> {
    return this.chay<T[]>(`${bang}?${query}`, { method: "DELETE", headers: { Prefer: "return=representation" } },
      (b) => Array.isArray(b) && b.length > 0);
  }

  /** Hàm SQL của chúng ta (`chuyen_giai_doan`, `kiem_tra_chuyen`, `sao_chep_hoc_ky`) đã trả sẵn `{ok, data, errors}`. */
  async rpc<T>(ham: string, tham: object): Promise<Kq<T>> {
    const r = await this.chay<unknown>(`rpc/${ham}`, { method: "POST", body: JSON.stringify(tham) });
    if (!r.ok) return that<T>(r.errors[0].code, r.errors[0].params);
    const b = r.data as { ok?: unknown; data?: unknown; errors?: unknown } | null;
    if (b && typeof b === "object" && typeof b.ok === "boolean" && Array.isArray(b.errors)) {
      return { ok: b.ok, data: (b.data ?? null) as T | null, errors: b.errors as Loi[] };
    }
    return { ok: true, data: r.data as T, errors: [] };
  }
}

/**
 * `cot=in.(ds)` chia thành nhiều lời gọi (GL5): Data API của Neon trả 431 khi địa chỉ cùng header quá khoảng 16 KB, tức từ khoảng
 * 400 uuid. Giá trị trong `ds` phải đã mã hoá cho URL. Một phần lỗi thì cả lần đọc lỗi, không bao giờ trả thiếu dòng.
 */
export async function chonTheoDanhSach<T>(rest: Pick<Rest, "select">, bang: string, cot: string, ds: readonly string[], query: string): Promise<Kq<T[]>> {
  const phan: string[] = [];
  let dang = "";
  for (const x of ds) {
    if (dang && dang.length + x.length + 1 > DANH_SACH_TOI_DA) {
      phan.push(dang);
      dang = "";
    }
    dang = dang ? `${dang},${x}` : x;
  }
  if (dang) phan.push(dang);
  const kq = await Promise.all(phan.map((p) => rest.select<T>(bang, `${cot}=in.(${p})&${query}`)));
  const hong = kq.find((r) => !r.ok);
  if (hong) return { ok: false, data: null, errors: hong.errors };
  return { ok: true, data: kq.flatMap((r) => r.data ?? []), errors: [] };
}
