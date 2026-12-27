import { Link } from "@/i18n/navigation";
import type { Dich } from "@/i18n/giu_cho";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import type { Flash as F } from "@/lib/portal/dieu_huong";
import ThongBao from "./ThongBao";

/** `?ok=` / `?loi=` -> thông báo bằng chữ. `ok` dùng khoá `chiTiet.<ok>`; lỗi qua `moTaLoi`. */
export default function FlashView({ flash, t, coMa }: {
  flash: F; t: Dich; coMa: (k: string) => boolean;
}) {
  if (!flash) return null;
  if ("ok" in flash) {
    const { ok, params: p } = flash, gd = p.giaiDoan;
    return <ThongBao loai="ok" tieuDe={t.ghep((t) => t(`chiTiet.${ok}`, typeof gd === "string" ? { ...p, giaiDoan: t(`giaiDoanTrongCau.${gd}`) } : p))} />;
  }
  const cau = t.ghep((t) => moTaLoi(t, flash.loi, coMa));
  // AV2 (ASVS 7.5.3): việc cần đăng nhập lại thì đưa luôn lối tới trang đăng xuất.
  const dangNhapLai = flash.loi.code === "can_dang_nhap_lai" && <> <Link href="/sign-out">{t.giu("toiDangXuat")}</Link></>;
  return <ThongBao loai="err" tieuDe={<>{cau}{dangNhapLai}</>} />;
}
