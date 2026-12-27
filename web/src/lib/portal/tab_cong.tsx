import type { ReactNode } from "react";
import HinhDi from "@/components/ui/HinhDi";
import type { TenHinh } from "@/lib/giao_dien/hinh_di";
import type { TabCong } from "@/components/PortalTabs";
import { hrefCong } from "./dieu_huong";

type Dich = (k: string) => ReactNode;

/** BT2: hình đứng trước chữ (luật V1); mục đang xem dùng nét đặc (V4). */
const muc = (href: string, hinh: TenHinh, nhan: ReactNode, hienTai: boolean): TabCong => ({ href, hinh: <HinhDi ten={hinh} dam={hienTai} />, nhan, hienTai });

/** Mục của cổng học sinh: Câu lạc bộ | Thử thách. */
export function tabHocSinh(locale: string, org: string, hienTai: "dangKy" | "thuThach", t: Dich): TabCong[] {
  return [
    muc(hrefCong(locale, `/s/${org}`), "clb", t("hs.dangKy"), hienTai === "dangKy"),
    muc(hrefCong(locale, `/s/${org}/thu-thach`), "thuThach", t("hs.thuThach"), hienTai === "thuThach"),
  ];
}

/** Mục của cổng giáo viên: Câu lạc bộ | Thử thách, thêm Điểm danh (GV1) khi có câu lạc bộ đã công bố. */
export function tabGiaoVien(locale: string, org: string, hienTai: "clb" | "thuThach" | "diemDanh", t: Dich, coDiemDanh = false): TabCong[] {
  return [
    muc(hrefCong(locale, `/t/${org}`), "clb", t("gv.clb"), hienTai === "clb"),
    muc(hrefCong(locale, `/t/${org}/thu-thach`), "thuThach", t("gv.thuThach"), hienTai === "thuThach"),
    ...(coDiemDanh ? [muc(hrefCong(locale, `/t/${org}/diem-danh`), "diemDanh", t("gv.diemDanh"), hienTai === "diemDanh")] : []),
  ];
}

/** Mục trong một học kỳ của quản trị: Học kỳ | Tiến độ. */
export function tabQuanTri(locale: string, org: string, term: string, hienTai: "hocKy" | "tienDo", t: Dich): TabCong[] {
  return [
    muc(hrefCong(locale, `/a/${org}/hoc-ky/${term}`), "hocKy", t("qt.hocKy"), hienTai === "hocKy"),
    muc(hrefCong(locale, `/a/${org}/hoc-ky/${term}/tien-do`), "tienDo", t("qt.tienDo"), hienTai === "tienDo"),
  ];
}
