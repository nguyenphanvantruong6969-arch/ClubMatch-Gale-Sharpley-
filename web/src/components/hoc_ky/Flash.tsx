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
  return <ThongBao loai="err" tieuDe={t.ghep((t) => moTaLoi(t, flash.loi, coMa))} />;
}
