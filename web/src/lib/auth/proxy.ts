import { ghiSuKien } from "../bao_mat/nhat_ky_bao_mat";
import type { NextRequest, NextResponse } from "next/server";
import { COOKIE_PHIEN, neonAuth } from "./neon";

const KHONG_PHIEN = "/__khong-phien";

/**
 * Làm mới phiên Neon Auth cho yêu cầu này và chép cookie mới (phiên được gia hạn, bộ đệm `session_data`) lên `response`.
 * Không chặn trang nào: bảo vệ trang vẫn do `requirePortal`. Không làm gì khi chưa cấu hình hoặc không có cookie phiên.
 */
export async function refreshSession(request: NextRequest, response: NextResponse): Promise<NextResponse> {
  const auth = neonAuth();
  if (!auth || !request.cookies.has(COOKIE_PHIEN)) return response;
  try {
    const res = await auth.middleware({ loginUrl: KHONG_PHIEN })(request);
    for (const c of res.headers.getSetCookie()) response.headers.append("Set-Cookie", c);
  } catch {
    ghiSuKien("loi_kiem_soat", "that_bai", { duong: "/dich-vu-dang-nhap", lyDo: "lam_moi_phien" }); // giữ nguyên trang; lần sau sẽ làm mới
  }
  return response;
}
