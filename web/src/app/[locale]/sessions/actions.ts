"use server";
// AV1 (ASVS 7.5.2): đóng phiên. Máy chủ tự kiểm lại "vừa đăng nhập"; token không bao giờ xuống trình duyệt.
import { redirect } from "next/navigation";
import type { Locale } from "@/i18n/config";
import { getPathname } from "@/i18n/navigation";
import { neonAuth } from "@/lib/auth/neon";
import { vuaDangNhap } from "@/lib/auth/phien_mo";
import { ghiSuKien } from "@/lib/bao_mat/nhat_ky_bao_mat";
import { boBuocHai } from "@/lib/passkey/dong_phien";

const noi = (f: FormData) => {
  const locale = (f.get("locale") === "en" ? "en" : "vi") as Locale;
  return getPathname({ href: "/sessions", locale });
};

async function duocDong() {
  const auth = neonAuth();
  if (!auth) return null;
  const { data } = await auth.getSession();
  return data?.session && vuaDangNhap(data.session.createdAt, new Date()) ? { auth, hienTai: data.session.id, uid: data.user?.id } : null;
}

export async function dongPhienAction(f: FormData) {
  const trang = noi(f);
  const p = await duocDong();
  if (!p) {
    ghiSuKien("dong_phien", "tu_choi", { duong: "/sessions" });
    return redirect(trang);
  }
  const { data } = await p.auth.listSessions();
  const s = (data ?? []).find((x) => x.id === f.get("id") && x.id !== p.hienTai);
  const ok = s ? !(await p.auth.revokeSession({ token: s.token })).error : false;
  ghiSuKien("dong_phien", ok ? "thanh_cong" : "that_bai", { cach: "mot_phien", duong: "/sessions", uid: p.uid });
  if (s && ok) await boBuocHai(s.token);
  redirect(`${trang}?kq=${ok ? "xong" : "loi"}`);
}

export async function dongPhienKhacAction(f: FormData) {
  const trang = noi(f);
  const p = await duocDong();
  if (!p) {
    ghiSuKien("dong_phien", "tu_choi", { duong: "/sessions" });
    return redirect(trang);
  }
  const { error } = await p.auth.revokeOtherSessions();
  ghiSuKien("dong_phien", error ? "that_bai" : "thanh_cong", { cach: "phien_khac", duong: "/sessions", uid: p.uid });
  if (!error) await boBuocHai();
  redirect(`${trang}?kq=${error ? "loi" : "xong"}`);
}
