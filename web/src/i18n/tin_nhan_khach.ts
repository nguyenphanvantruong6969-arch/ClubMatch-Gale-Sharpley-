import { KIA } from "./giu_cho";

/**
 * UI11: chỉ gửi xuống trình duyệt những nhóm bản dịch mà thành phần client thật sự dùng.
 * Trước đây `<NextIntlClientProvider>` ở layout gửi CẢ tệp messages (~115 KB) vào mọi trang, kể cả trang tĩnh.
 * Thành phần server vẫn đọc đủ bản dịch qua `getTranslations` / `useTranslations` ở máy chủ, không bị ảnh hưởng.
 *
 * - `NS_CHUNG`: client có mặt ở mọi trang (đầu trang, menu, đổi ngôn ngữ, đăng nhập / xuất, trang lỗi).
 * - `NS_TRANG`: client chỉ có ở vài trang; trang đó bọc thành phần bằng `<TinNhanKhach ns={NS_TRANG.x}>`.
 * `web/tests/tin_nhan_khach.test.ts` quét mọi tệp "use client" để không quên nhóm nào.
 */
export const NS_CHUNG = ["nav", "lang", "auth", "errors", "a11y", "px1", "px2", "ck", "footer", "oNgay"] as const;

export const NS_TRANG = {
  dangKy: ["dangKy", "hocKy", "px1"],
  xemTruoc: ["xemTruoc", "dangKy", "hocKy"],
  lamBai: ["lamBai"],
  demo: ["demo"],
  thongBaoDay: ["thongBaoDay"],
  bangLenh: ["px7"],
  moPhong: ["px5", "demo"],
  vao: ["vao"],
  donTruong: ["dangKyTruong", "hocKy"],
  passkey: ["passkey"],
} as const;

type Messages = Record<string, unknown>;

/** Bản sao chỉ gồm các nhóm `ns` (nhóm không có thì bỏ qua), kèm đúng các nhóm đó của ngôn ngữ kia (NN2, `t.giu`). Không đổi `messages`. */
export function chonTinNhan(messages: Messages, ns: readonly string[]): Messages {
  const ra: Messages = {};
  for (const k of ns) if (k in messages) ra[k] = messages[k];
  if (messages[KIA]) ra[KIA] = chonTinNhan(messages[KIA] as Messages, ns);
  return ra;
}
