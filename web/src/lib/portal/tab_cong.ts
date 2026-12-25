import type { ReactNode } from "react";
import type { TabCong } from "@/components/PortalTabs";
import { hrefCong } from "./dieu_huong";

type Dich = (k: string) => ReactNode;

/** Mục của cổng học sinh: Câu lạc bộ | Thử thách. */
export function tabHocSinh(locale: string, org: string, hienTai: "dangKy" | "thuThach", t: Dich): TabCong[] {
  return [
    { href: hrefCong(locale, `/s/${org}`), nhan: t("hs.dangKy"), hienTai: hienTai === "dangKy" },
    { href: hrefCong(locale, `/s/${org}/thu-thach`), nhan: t("hs.thuThach"), hienTai: hienTai === "thuThach" },
  ];
}

/** Mục của cổng giáo viên: Câu lạc bộ | Thử thách, thêm Điểm danh (GV1) khi có câu lạc bộ đã công bố. */
export function tabGiaoVien(locale: string, org: string, hienTai: "clb" | "thuThach" | "diemDanh", t: Dich, coDiemDanh = false): TabCong[] {
  return [
    { href: hrefCong(locale, `/t/${org}`), nhan: t("gv.clb"), hienTai: hienTai === "clb" },
    { href: hrefCong(locale, `/t/${org}/thu-thach`), nhan: t("gv.thuThach"), hienTai: hienTai === "thuThach" },
    ...(coDiemDanh ? [{ href: hrefCong(locale, `/t/${org}/diem-danh`), nhan: t("gv.diemDanh"), hienTai: hienTai === "diemDanh" }] : []),
  ];
}

/** Mục trong một học kỳ của quản trị: Học kỳ | Tiến độ. */
export function tabQuanTri(locale: string, org: string, term: string, hienTai: "hocKy" | "tienDo", t: Dich): TabCong[] {
  return [
    { href: hrefCong(locale, `/a/${org}/hoc-ky/${term}`), nhan: t("qt.hocKy"), hienTai: hienTai === "hocKy" },
    { href: hrefCong(locale, `/a/${org}/hoc-ky/${term}/tien-do`), nhan: t("qt.tienDo"), hienTai: hienTai === "tienDo" },
  ];
}
