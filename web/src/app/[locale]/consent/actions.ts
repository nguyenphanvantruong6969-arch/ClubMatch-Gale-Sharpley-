"use server";
import { redirect } from "next/navigation";
import { getPathname } from "@/i18n/navigation";
import { LOCALES, type Locale } from "@/i18n/config";
import { layPhien } from "@/lib/auth/phien";
import { CAN_DONG_Y, thieuDongY, truyVanDongY } from "@/lib/dong_y/phien_ban";
import { loiDauVao } from "@/lib/bao_mat/loi_dau_vao";

const DUONG = "/consent";

/**
 * A5: ghi đồng ý điều khoản và quyền riêng tư cho CHÍNH người dùng (RLS `consent_insert` buộc user_id = mình).
 * Chỉ ghi những văn bản còn thiếu ở phiên bản hiện tại; bảng `consent` chỉ thêm, không sửa, nên đây là bằng chứng.
 * Xong thì về trang đăng nhập: trang đó đưa người dùng vào đúng cổng của họ.
 */
export async function dongYAction(f: FormData) {
  const raw = f.get("locale");
  const locale = (LOCALES as readonly string[]).includes(String(raw)) ? (raw as Locale) : LOCALES[0];
  const signIn = getPathname({ href: "/sign-in", locale });
  const here = getPathname({ href: "/consent", locale });
  if (f.get("dong_y") !== "1") redirect(`${here}?loi=${loiDauVao(DUONG, "chua_tick").code}`);
  const p = await layPhien();
  if ("loi" in p) redirect(signIn);
  const co = await p.rest.select<{ kind: string; version: string }>("consent", truyVanDongY(p.uid));
  if (!co.ok) redirect(`${here}?loi=khong_luu_duoc`);
  const thieu = thieuDongY(co.data ?? []);
  if (thieu.length > 0) {
    const r = await p.rest.insert("consent", thieu.map((k) => ({ user_id: p.uid, kind: k, version: CAN_DONG_Y[k] })));
    if (!r.ok) redirect(`${here}?loi=khong_luu_duoc`);
  }
  redirect(signIn);
}
