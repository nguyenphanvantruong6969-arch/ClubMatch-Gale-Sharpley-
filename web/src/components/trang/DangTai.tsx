import { getTranslations } from "@/i18n/dich_may_chu";
import { KHUNG } from "@/lib/giao_dien/khung_cho";
import KhungCho from "./KhungCho";
import KhungChoTrang from "./KhungChoTrang";

const TAB: Record<string, string[]> = { s: ["label", "hs.dangKy", "hs.thuThach"], t: ["label", "gv.clb", "gv.thuThach", "gv.diemDanh"], a: ["label", "qt.hocKy", "qt.tienDo"] };

/**
 * UI12, PX29: khung chờ trong lúc trang lấy dữ liệu (`loading.tsx` và `KhungCong`). Máy chủ chỉ gửi kèm tên các trang của cổng này;
 * `KhungCho` chọn hình theo địa chỉ. `khoa` dùng cho trang nằm ngoài ba cổng.
 */
export default async function DangTai({ khoa, cong, ngoai }: { khoa?: string; cong?: "s" | "t" | "a"; ngoai?: boolean }) {
  const t = await getTranslations();
  const cua = Object.entries(KHUNG).filter(([k]) => (khoa ? k === khoa : cong && (k === cong || k.startsWith(`${cong}/`))));
  const ten = Object.fromEntries(cua.flatMap(([, v]) => (v.ten ? [[v.ten, t.giu(v.ten)]] : [])));
  const nhanTab = Object.fromEntries((cong ? TAB[cong] : []).map((k) => [k, k === "label" ? t(`congTab.${k}` as never) : t.giu(`congTab.${k}`)]));
  const Khung = khoa === "cong-khai" ? KhungCho : KhungChoTrang;
  return <Khung khoa={khoa} ten={ten} nhanTab={nhanTab} ngoai={ngoai} />;
}
