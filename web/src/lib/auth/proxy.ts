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
    // Neon Auth không trả lời: giữ nguyên trang; lần sau sẽ làm mới.
  }
  return response;
}
