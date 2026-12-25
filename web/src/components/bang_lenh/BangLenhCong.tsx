import { getTranslations } from "@/i18n/dich_may_chu";
import { mucTheoVaiTro } from "@/lib/bang_lenh/muc";
import TinNhanKhach from "@/components/TinNhanKhach";
import { NS_TRANG } from "@/i18n/tin_nhan_khach";
import BangLenhGoi from "./BangLenhGoi";

/** Bảng lệnh Ctrl/⌘K cho cổng quản trị (`a`) và giáo viên (`t`). Học sinh không có. */
export default async function BangLenhCong({ vaiTro, locale, org }: { vaiTro: "a" | "t"; locale: string; org: string }) {
  const t = await getTranslations({ locale, namespace: "px7" });
  const nhan = Object.fromEntries(Object.keys(t.raw("muc") as object).map((k) => [k, t(`muc.${k}`)]));
  return (
    <TinNhanKhach ns={NS_TRANG.bangLenh}>
      <BangLenhGoi muc={mucTheoVaiTro(vaiTro, locale, org, nhan)} />
    </TinNhanKhach>
  );
}
