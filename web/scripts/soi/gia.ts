/**
 * Trạng thái giả dùng chung cho các cảnh soi giao diện (không đụng Neon): ngôn ngữ đang dựng, đường dẫn đang xem và `rest` giả.
 * Để trên `globalThis` vì tệp mock (thiet_lap.ts) và tệp cảnh có thể nạp mô-đun này hai lần.
 */
import en from "../../messages/en.json";
import vi from "../../messages/vi.json";
import { KIA } from "../../src/i18n/giu_cho";
import type { Rest } from "../../src/lib/db/rest";

/** Bản dịch kèm chữ của ngôn ngữ kia, như src/i18n/request.ts. */
export const boTinNhan = (lang: string) => (lang === "en" ? { ...en, [KIA]: vi } : { ...vi, [KIA]: en });

/** Mỗi tên bảng hoặc hàm: dữ liệu trả về, hoặc một hàm nhận query/args. `loi(ma)` cho lời gọi trả lỗi. */
export type BangGia = { select?: Record<string, unknown>; rpc?: Record<string, unknown> };
export const loi = (code = "loi_chung") => ({ __loi: code });

type Kho = { lang: string; duong: string; rest: Rest; thieu: Set<string> };
const g = globalThis as unknown as { __soi?: Kho };
export const kho = (): Kho => (g.__soi ??= { lang: "vi", duong: "/", rest: restGiaLap({}), thieu: new Set() });

function restGiaLap(bang: BangGia): Rest {
  const goi = (loai: "select" | "rpc", ten: string, doi: unknown) => {
    const co = bang[loai] ?? {};
    let v = co[ten];
    if (!(ten in co)) {
      // In ra để biết còn thiếu dữ liệu giả, không âm thầm trả rỗng.
      const khoa = `${loai} ${ten}`;
      if (!kho().thieu.has(khoa)) process.stderr.write(`[soi] thiếu dữ liệu giả: ${khoa} ${typeof doi === "string" ? doi : JSON.stringify(doi ?? {})}\n`);
      kho().thieu.add(khoa);
      v = loai === "select" ? [] : null;
    }
    if (typeof v === "function") v = (v as (x: unknown) => unknown)(doi);
    const ma = (v as { __loi?: string } | null)?.__loi;
    return Promise.resolve(ma ? { ok: false, data: null, errors: [{ code: ma, params: {} }] } : { ok: true, data: v, errors: [] });
  };
  return {
    select: (ten: string, query?: string) => goi("select", ten, query),
    rpc: (ten: string, args?: unknown) => goi("rpc", ten, args),
    // QM3: rest giả không trả số đếm, nên trang đọc danh sách như cũ.
    dem: () => Promise.resolve({ ok: false, data: null, errors: [{ code: "loi_chung", params: {} }] }),
  } as unknown as Rest;
}

/** Đặt dữ liệu cho các trang dựng sau đó: bảng giả, hoặc một `Rest` có sẵn (vd. `restGia` của tests/fixtures/th1). */
export function datRest(d: BangGia | Rest): void {
  kho().rest = typeof (d as Rest).select === "function" ? (d as Rest) : restGiaLap(d as BangGia);
}

/** Đường dẫn mà `usePathname` trả về (mục đang chọn ở thanh điều hướng phía client). */
export function datDuong(duong: string): void {
  kho().duong = duong;
}
