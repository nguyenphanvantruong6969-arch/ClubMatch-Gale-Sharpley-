import type { Kq } from "@/lib/db/rest";
import { chuanHoaMaMoi, type VaoTruong } from "./du_lieu";

/**
 * B9: dùng mã mời đã nhớ trong cookie (`cm_ma_moi`) ngay sau khi đăng nhập, kể cả khi người dùng đã có cổng riêng
 * (trước đây chỉ người chưa thuộc trường nào mới được xử lý, và cookie không bao giờ bị xoá nếu họ không bấm tiếp).
 * Cookie dùng một lần: xoá TRƯỚC khi gọi CSDL, nên lỗi hay ngắt giữa chừng cũng không lặp lại vòng chuyển trang.
 */
export type KetQuaDungMa =
  | { loai: "khong_co" }
  | { loai: "vao" }
  | { loai: "cho" }
  | { loai: "loi"; code: string; ma: string };

export interface PhuThuocDungMa {
  doc: () => string | undefined;
  xoa: () => void;
  thamGia: (ma: string) => Promise<Kq<{ vao: VaoTruong[] }>>;
}

export async function dungMaDaLuu(d: PhuThuocDungMa): Promise<KetQuaDungMa> {
  const tho = d.doc();
  if (tho === undefined) return { loai: "khong_co" };
  d.xoa();
  const ma = chuanHoaMaMoi(tho);
  if (!ma) return { loai: "loi", code: "ma_moi_sai", ma: "" };
  const r = await d.thamGia(ma);
  if (!r.ok) return { loai: "loi", code: r.errors[0]?.code ?? "loi_chung", ma };
  return r.data?.vao?.[0]?.status === "pending" ? { loai: "cho" } : { loai: "vao" };
}
