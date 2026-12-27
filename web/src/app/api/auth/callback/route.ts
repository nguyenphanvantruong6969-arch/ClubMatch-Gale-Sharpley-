import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/auth/safe-next";
import { dongPhienCu, tokenDatMoi } from "@/lib/auth/dong_phien_cu";
import { COOKIE_PHIEN, neonAuth } from "@/lib/auth/neon";
import { COOKIE_GAN_LOI, COOKIE_GOI_Y_GAN } from "@/lib/ma_ca_nhan/cookie";
import { ghiSuKien } from "@/lib/bao_mat/nhat_ky_bao_mat";

/** Sentinel: the Neon middleware "redirects to login" here when there is no session; we turn that into `auth_error`. */
const KHONG_PHIEN = "/__khong-phien";

/** DN1: nhà cung cấp trả email đã thuộc một cách đăng nhập khác. Chỉ hai mã này có câu riêng, không lộ gì thêm. */
const KHAC_CACH = ["account_not_linked", "unable_to_link_account"];

/**
 * Google comes back here (via Neon Auth) with a one-time verifier and a challenge cookie. The Neon middleware swaps
 * them for the session cookie and redirects back here without the verifier; the second visit checks the session with Neon Auth
 * and goes on to `next`. Only same-origin `next` paths are followed (no open redirect).
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  // Neon Auth nối `error=` vào địa chỉ quay về bằng `&`; bản cũ hơn nối bằng `?` nên nó nằm trong `next`.
  const [tho, loiTrongNext] = (searchParams.get("next") ?? "").split("?error=");
  const loi = searchParams.get("error") ?? loiTrongNext ?? "";
  const khacCach = KHAC_CACH.includes(loi);
  // Cách đăng nhập (ASVS 16.3.1) lấy từ địa chỉ quay về do máy chủ đặt; người dùng sửa được nên chỉ để ghi nhật ký.
  const c = searchParams.get("cach");
  const cach = c === "google" || c === "microsoft" ? c : undefined;
  const next = safeNextPath(searchParams.get("next") === null ? null : tho, "/");
  const auth = neonAuth();
  const back = new URL(next, origin);
  if (auth) {
    const res = await auth.middleware({ loginUrl: KHONG_PHIEN })(request);
    const loc = res.headers.get("location");
    if (loc && new URL(loc, origin).pathname !== KHONG_PHIEN) {
      // ASVS 7.2.4: lượt đổi mã dùng một lần lấy phiên mới thì đóng phiên trình duyệt đang cầm.
      await dongPhienCu(request.cookies.get(COOKIE_PHIEN)?.value ?? null, tokenDatMoi(res.headers));
      return res; // verifier swapped: come back once more
    }
    const { data } = await auth.getSession(); // checks with Neon Auth; cookies it refreshes go on this response
    if (data?.session) {
      ghiSuKien("dang_nhap_ngoai", loi ? "that_bai" : "thanh_cong", { duong: "/api/auth/callback", cach, uid: data.user?.id, ...(loi ? { lyDo: "gan_that_bai" } : {}) });
      const ve = NextResponse.redirect(back);
      const chung = { httpOnly: true, secure: true, sameSite: "lax", path: "/" } as const;
      // AV2 (ASVS 7.4.3): lượt này do nút "Gắn Google" mở (cookie đặt lúc đi) thì mời xem các phiên khác.
      if (!loi && request.cookies.get(COOKIE_GOI_Y_GAN)?.value === "cho") ve.cookies.set(COOKIE_GOI_Y_GAN, "xong", { ...chung, maxAge: 120 });
      if (loi) {
        // MD5: đang đăng nhập mà quay về kèm lỗi BẤT KỲ (vd. email không trùng) là gắn tài khoản không được: hiện lại
        // gợi ý kèm câu giải thích. Giá trị lỗi không được chép vào cookie hay địa chỉ.
        ve.cookies.set(COOKIE_GOI_Y_GAN, "1", { ...chung, maxAge: 3600 });
        ve.cookies.set(COOKIE_GAN_LOI, "gan_khong_khop", { ...chung, maxAge: 120 });
      }
      return ve;
    }
  }
  ghiSuKien("dang_nhap_ngoai", "that_bai", { duong: "/api/auth/callback", cach, lyDo: khacCach ? "khac_cach" : "khong_co_phien" });
  back.searchParams.set("auth_error", khacCach ? "khac_cach" : "1"); // the sign-in page shows `errors.auth.failed`
  return NextResponse.redirect(back);
}
