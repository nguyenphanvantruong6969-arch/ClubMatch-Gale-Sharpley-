import { moTaLoi, type Dich } from "@/lib/hoc_ky/loi";
import type { Flash as F } from "@/lib/portal/dieu_huong";
import ThongBao from "./ThongBao";

/** `?ok=` / `?loi=` -> thông báo bằng chữ. `ok` dùng khoá `chiTiet.<ok>`; lỗi qua `moTaLoi`. */
export default function FlashView({ flash, t, coMa, nhanGiaiDoan }: {
  flash: F; t: Dich; coMa: (k: string) => boolean; nhanGiaiDoan: (g: string) => string;
}) {
  if (!flash) return null;
  if ("ok" in flash) {
    const p = { ...flash.params };
    if (typeof p.giaiDoan === "string") p.giaiDoan = nhanGiaiDoan(p.giaiDoan);
    return <ThongBao loai="ok" tieuDe={t(`chiTiet.${flash.ok}`, p)} />;
  }
  return <ThongBao loai="err" tieuDe={moTaLoi(t, flash.loi, coMa)} />;
}
