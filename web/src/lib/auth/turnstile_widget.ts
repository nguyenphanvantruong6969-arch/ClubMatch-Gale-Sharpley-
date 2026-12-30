/**
 * C2-FIX1 — vẽ hộp Turnstile bằng tay (render=explicit).
 *
 * Chế độ tự quét (class "cf-turnstile") chỉ quét trang một lần khi api.js tải xong. Khi người dùng tới trang
 * đăng nhập bằng điều hướng phía khách (đổi ngôn ngữ, bấm liên kết), api.js đã tải từ trước nên hộp không bao giờ
 * được vẽ: không có "Verify you are human", không có mã, không gửi được mã email. Vì vậy ta tự gọi render
 * mỗi lần thành phần gắn vào trang, và gỡ hộp khi rời trang.
 */

export const TURNSTILE_SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

export type TurnstileApi = {
  render: (el: HTMLElement, opts: { sitekey: string; theme?: "light" | "dark" | "auto"; language?: string; size?: "flexible" }) => string | null | undefined;
  reset: (widget?: string) => void;
  remove: (widget: string) => void;
};

/** Vẽ hộp nếu api đã sẵn và chưa vẽ; trả id hộp (giữ id cũ nếu đã có). Không bao giờ vẽ hai lần. */
export function veTurnstile(
  api: TurnstileApi | undefined,
  el: HTMLElement | null,
  siteKey: string,
  idCu: string | null,
  trang: { theme: "light" | "dark"; language?: string } = { theme: "light" },
): string | null {
  if (idCu || !api || !el) return idCu;
  try {
    return api.render(el, { sitekey: siteKey, size: "flexible", ...trang }) ?? null;
  } catch {
    return null; // api.js ném lỗi (ví dụ khoá sai) thì để hộp trống, máy chủ vẫn đóng kín vì thiếu mã
  }
}

/** Gỡ hộp khi rời trang; bỏ qua lỗi (hộp có thể đã bị gỡ). */
export function goTurnstile(api: TurnstileApi | undefined, id: string | null): void {
  if (!api || !id) return;
  try {
    api.remove(id);
  } catch {
    /* đã gỡ */
  }
}

/** Lấy mã mới sau mỗi lần gửi: một mã Turnstile chỉ dùng được một lần. */
export function datLaiTurnstile(api: TurnstileApi | undefined, id: string | null): void {
  if (!api || !id) return;
  try {
    api.reset(id);
  } catch {
    /* hộp đã gỡ */
  }
}
