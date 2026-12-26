import { SITE_URL } from "@/i18n/config";

/** PK1: biến chung. Chưa đặt `PASSKEY_BAT=1` thì không trang, không liên kết, không lời gọi nào. */
export const passkeyBat = (env: Record<string, string | undefined> = process.env): boolean => env.PASSKEY_BAT === "1";

/** RP ID là tên miền đầy đủ của trang: đổi tên miền thì mọi khoá phải đăng ký lại. */
export function rpTuMoiTruong(env: Record<string, string | undefined> = process.env): { rpID: string; origin: string; ten: string } {
  const u = new URL(env.NEXT_PUBLIC_SITE_URL || SITE_URL);
  return { rpID: u.hostname, origin: u.origin, ten: "ClubMatch" };
}
