import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LOCALE, isLocale } from "@/i18n/config";
import { getPathname } from "@/i18n/navigation";
import { duocDungMaQuaGet } from "@/lib/bao_mat/nguon_goc";
import { layPhien } from "@/lib/auth/phien";
import { docMaNho, thamGia, xoaMaNho } from "@/lib/thanh_vien/du_lieu";
import { dungMaDaLuu } from "@/lib/thanh_vien/dung_ma";

export const dynamic = "force-dynamic";

/**
 * B9: sau khi đăng nhập, dùng mã mời đã nhớ trong cookie rồi xoá cookie, kể cả khi người dùng đã có cổng riêng.
 * Chỉ dùng mã trong cookie của chính trình duyệt này (kẻ khác không chọn được mã); xong thì về trang đăng nhập (đưa vào cổng)
 * hoặc trang tham gia kèm kết quả.
 */
export async function GET(request: NextRequest) {
  if (!duocDungMaQuaGet(request)) return new NextResponse(null, { status: 403 });
  const l = request.nextUrl.searchParams.get("locale") ?? undefined;
  const locale = isLocale(l) ? l : DEFAULT_LOCALE;
  const jar = await cookies();
  const kq = await dungMaDaLuu({
    doc: () => docMaNho(jar),
    xoa: () => xoaMaNho(jar),
    thamGia: async (ma) => {
      const p = await layPhien();
      if ("loi" in p) return { ok: false, data: null, errors: [{ code: p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh", params: {} }] };
      return thamGia(p.rest, ma);
    },
  });
  const join = getPathname({ href: "/join", locale });
  const dich =
    kq.loai === "cho" ? `${join}?trang_thai=cho`
    : kq.loai === "loi" ? `${join}?loi=${encodeURIComponent(kq.code)}${kq.ma ? `#ma=${kq.ma}` : ""}`
    : getPathname({ href: "/sign-in", locale });
  return NextResponse.redirect(new URL(dich, request.url), { headers: { "Cache-Control": "private, no-store" } });
}
