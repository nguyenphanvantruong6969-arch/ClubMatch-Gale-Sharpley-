// MD4: phễu "vào bằng mã -> mở phiếu -> nộp phiếu" trên PostHog. Chỉ tên sự kiện, KHÔNG thuộc tính nào (không mã, tên,
// lớp, trường). Chỉ PhanTich.tsx được nạp posthog-js (tests/auth/boundary.test.ts): ở đây chỉ phát một sự kiện DOM,
// PhanTich nghe và gửi đi (giữ hàng chờ tới khi PostHog tải xong; chưa cấu hình thì bỏ).
export const SU_KIEN_PHEU = ["vao_ma_thanh_cong", "mo_phieu", "nop_phieu"] as const;
export type SuKienPheu = (typeof SU_KIEN_PHEU)[number];
export const TEN_SU_KIEN_DOM = "clubmatch:su-kien";

export const laSuKienPheu = (x: unknown): x is SuKienPheu => typeof x === "string" && (SU_KIEN_PHEU as readonly string[]).includes(x);

export function ghiSuKien(ten: SuKienPheu): void {
  if (typeof window === "undefined" || !laSuKienPheu(ten)) return;
  window.dispatchEvent(new CustomEvent(TEN_SU_KIEN_DOM, { detail: ten }));
}
