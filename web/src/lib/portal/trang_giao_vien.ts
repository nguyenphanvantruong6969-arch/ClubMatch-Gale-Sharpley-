import type { Clb, HocKy } from "@/lib/hoc_ky/du_lieu";
import type { GiaiDoan } from "@/lib/hoc_ky/giai_doan";
import { moChoGiaiDoan } from "@/lib/phan_bo/danh_sach_cho";

/** GV1: giai đoạn của học kỳ quyết định trang đầu của giáo viên hiện gì trước. Thứ tự khai báo là thứ tự hiện. */
const THU_TU = ["dangChay", "thietLap", "nhuCau", "cho"] as const;
export type Nhom = (typeof THU_TU)[number] | "luuTru";
export type NhomHocKy = { nhom: Nhom; hk: HocKy; clb: Clb[] };
export type XepTrang = { hienTai: NhomHocKy[]; luuTru: NhomHocKy[] };

export function nhomCuaGiaiDoan(phase: GiaiDoan): Nhom {
  if (moChoGiaiDoan(phase)) return "dangChay";
  if (phase === "SETUP" || phase === "PRECHECK") return "thietLap";
  if (phase === "DEMAND_REVIEW") return "nhuCau";
  return phase === "ARCHIVED" ? "luuTru" : "cho";
}

/** `terms` mới nhất trước; câu lạc bộ không đọc được học kỳ thì bỏ. */
export function xepTrang(clbs: Clb[], terms: HocKy[]): XepTrang {
  const nhom = terms
    .map((hk) => ({ nhom: nhomCuaGiaiDoan(hk.phase), hk, clb: clbs.filter((c) => c.term_id === hk.id) }))
    .filter((g) => g.clb.length > 0);
  return {
    hienTai: THU_TU.flatMap((n) => nhom.filter((g) => g.nhom === n)),
    luuTru: nhom.filter((g) => g.nhom === "luuTru"),
  };
}

export const coClbDangChay = (x: XepTrang): boolean => x.hienTai.some((g) => g.nhom === "dangChay");
