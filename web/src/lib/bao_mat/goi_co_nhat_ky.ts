// AV1 (ASVS 16.3.2, 16.3.3): `fetch` bọc ngoài cho các lời gọi Data API từ máy chủ Next; ghi một sự kiện khi bị từ chối.
// Chỉ ghi mã lý do, id người gọi và đường không kèm chuỗi truy vấn; không đổi yêu cầu hay phản hồi.
// Nơi gọi: `new Rest(cfg, token, goiCoNhatKy())`. Không thấy: hàm Python và lời gọi thẳng từ trình duyệt.
import { ghiSuKien } from "./nhat_ky_bao_mat";

/** Hàm chạy thử: `ok:false` là danh sách điều kiện còn thiếu, trang gọi mỗi lần mở. */
const CHAY_THU = "/rpc/kiem_tra_chuyen";
/** Mã là trạng thái bình thường của trang (chưa có gì để xem), không phải lần bị từ chối. */
const CHUA_CO = new Set(["chua_cong_bo", "chua_chon_lan_xep", "chua_gan_lop"]);
/** Kết quả `{ok:false}` của hàm SQL: jsonb luôn in khoá `ok` trước, nên khỏi phân tích phản hồi thành công. */
const TU_CHOI = /^\s*\{\s*"ok"\s*:\s*false\b/;

/** Trần số dòng mỗi người mỗi giờ (trong một tiến trình máy chủ), để gọi sai liên tục không làm ngập nhật ký. */
export const TRAN_MOI_GIO = 30;
let gio = 0;
const dem = new Map<string, number>();

/** true nếu còn được ghi. Dòng cuối trước khi im mang mã `bo_bot`. */
function conDuoc(ai: string): "ghi" | "bo_bot" | "thoi" {
  const bayGio = Math.floor(Date.now() / 3_600_000);
  if (bayGio !== gio) {
    gio = bayGio;
    dem.clear();
  }
  const n = (dem.get(ai) ?? 0) + 1;
  dem.set(ai, n);
  return n <= TRAN_MOI_GIO ? "ghi" : n === TRAN_MOI_GIO + 1 ? "bo_bot" : "thoi";
}

/** `sub` của token trong header (chỉ để ghi ai gọi; `ghiSuKien` bỏ giá trị không phải uuid). */
function nguoiGoi(headers: HeadersInit | undefined): string | undefined {
  const token = new Headers(headers).get("authorization")?.split(" ")[1];
  const phan = token?.split(".")[1];
  if (!phan) return undefined;
  const p = JSON.parse(Buffer.from(phan, "base64url").toString("utf-8")) as { sub?: unknown } | null;
  return typeof p?.sub === "string" ? p.sub : undefined;
}

async function xet(url: string, method: string, res: Response, headers: HeadersInit | undefined): Promise<void> {
  const duong = new URL(url).pathname;
  const ghi = (su: "phan_quyen" | "tu_choi_du_lieu", lyDo: string) => {
    let uid: string | undefined;
    try {
      uid = nguoiGoi(headers);
    } catch {
      // Token sai dạng: vẫn ghi sự kiện, không có người gọi.
    }
    const duocGhi = conDuoc(uid ?? "");
    if (duocGhi !== "thoi") ghiSuKien(su, "tu_choi", { uid, duong, lyDo: duocGhi === "bo_bot" ? "bo_bot" : lyDo });
  };
  if (res.status === 401 || res.status === 403) return ghi("phan_quyen", res.status === 401 ? "khong_dang_nhap" : "khong_du_quyen");
  if (res.status === 400 || res.status === 409 || res.status === 422) return ghi("tu_choi_du_lieu", "du_lieu_sai");
  if (!res.ok) return;
  const laRpc = duong.includes("/rpc/");
  if (laRpc ? duong.endsWith(CHAY_THU) : method !== "PATCH" && method !== "DELETE") return;
  const chu = await res.clone().text();
  // RLS lọc im lặng khi sửa hay xoá: không dòng nào trúng thì `Rest` coi là không có quyền.
  if (!laRpc) return chu.trim() === "[]" ? ghi("phan_quyen", "khong_du_quyen") : undefined;
  if (!TU_CHOI.test(chu)) return;
  const kq = JSON.parse(chu) as { errors?: { code?: unknown }[] };
  const ma = String(kq.errors?.[0]?.code ?? "loi_chung");
  if (CHUA_CO.has(ma)) return;
  ghi(ma === "khong_du_quyen" || ma === "khong_dang_nhap" ? "phan_quyen" : "tu_choi_du_lieu", ma);
}

export function goiCoNhatKy(goi: typeof fetch = fetch): typeof fetch {
  return async (input, init) => {
    const res = await goi(input, init);
    try {
      await xet(String(input), init?.method ?? "GET", res, init?.headers);
    } catch {
      // Ghi nhật ký không được làm hỏng lời gọi.
    }
    return res;
  };
}
