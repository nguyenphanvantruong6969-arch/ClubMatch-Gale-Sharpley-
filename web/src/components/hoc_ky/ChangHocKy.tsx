import TienTrinh, { type Moc } from "@/components/ui/TienTrinh";
import type { Dich } from "@/i18n/giu_cho";
import { changCua } from "@/lib/hoc_ky/chang";
import type { GiaiDoan } from "@/lib/hoc_ky/giai_doan";

/**
 * NH6: chặng của một học kỳ trên một đường thẳng. Học sinh thấy bốn chặng (không có «Chuẩn bị») kèm việc cần làm,
 * giáo viên thấy đủ năm. `daNop` để trống khi trang không đọc phiếu: không đoán là đã nộp hay chưa.
 */
export default function ChangHocKy({ phase, t, vai, daNop, lop }: {
  phase: GiaiDoan; t: Dich; vai: "hocSinh" | "giaoVien"; daNop?: boolean; lop?: string;
}) {
  const chuaMo = phase === "SETUP" || phase === "PRECHECK";
  const moc: Moc[] = (vai === "hocSinh" ? changCua(phase).slice(1) : changCua(phase)).map((c) => ({
    ma: c.ma, ten: t.giu(`tienTrinh.chang.${c.ma}`), trangThai: c.trangThai,
  }));
  if (vai === "hocSinh") {
    const [dk, xep] = moc;
    if (chuaMo) Object.assign(dk, { trangThai: "current", phu: t.giu("tienTrinh.chuaMo") });
    else if (phase === "OPEN") dk.phu = t.giu(daNop ? "tienTrinh.daNop" : "tienTrinh.chonNop");
    else if (daNop === false) Object.assign(dk, { trangThai: "miss", phu: t.giu("tienTrinh.chuaNop") });
    if (xep.trangThai === "current") xep.phu = t.giu("tienTrinh.choKetQua");
  }
  for (const m of moc) m.nhan = m.trangThai === "done" ? t.giu("tienTrinh.xong") : m.trangThai === "current" ? t.giu("tienTrinh.dang") : undefined;
  return <TienTrinh moc={moc} lop={lop} ten={t("tienTrinh.ten")} />;
}
