import "server-only";
import type { Loi } from "@/lib/db/rest";
import { ghiSuKien } from "@/lib/bao_mat/nhat_ky_bao_mat";
import { phienHienTai } from "./phien_dich_vu";
import { PHUT_THAO_TAC, vuaDangNhap } from "./phien_mo";

/**
 * AV2 (ASVS 7.5.1, 7.5.3): thao tác rất nhạy cảm (danh sách ở docs/bao_mat/PHAN_QUYEN.md) chỉ chạy khi phiên đang dùng còn mới.
 * Hỏi thẳng dịch vụ đăng nhập, không dùng cookie đệm. Không đọc được phiên thì cũng từ chối. `null` = được làm.
 */
export async function chanPhienCu(duong: string, phut = PHUT_THAO_TAC): Promise<Loi | null> {
  const s = await phienHienTai();
  if (s && vuaDangNhap(s.createdAt, new Date(), phut)) return null;
  ghiSuKien("xac_thuc_lai", "tu_choi", { duong, lyDo: s ? "phien_cu" : "khong_doc_duoc_phien" });
  return s ? { code: "can_dang_nhap_lai", params: { phut } } : { code: "khong_ket_noi", params: {} };
}
