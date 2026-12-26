"use server";
// AV1 (ASVS 3.7.5): người dùng đã đọc lời nhắc trình duyệt cũ; nhớ 30 ngày. Biểu mẫu chạy được cả khi chưa có script.
import { cookies, headers } from "next/headers";
import { tenCookie } from "@/lib/bao_mat/ten_cookie";
import { COOKIE_TRINH_DUYET } from "./trinh_duyet";

export async function daDocNhacTrinhDuyet(): Promise<void> {
  const https = (await headers()).get("x-forwarded-proto") === "https";
  (await cookies()).set(tenCookie(COOKIE_TRINH_DUYET, https), "1", { httpOnly: true, secure: https, sameSite: "lax", path: "/", maxAge: 30 * 86_400 });
}
