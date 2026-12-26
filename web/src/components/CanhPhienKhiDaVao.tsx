// AV1 (ASVS 14.3.1): chỉ canh phiên khi máy chủ vẽ trang CÓ phiên. Trang "cần đăng nhập" mà cũng canh thì sẽ tự tải lại mãi.
import { layPhien } from "@/lib/auth/phien";
import CanhPhien from "./CanhPhien";

/** `layPhien` dùng lại token đã lấy trong cùng yêu cầu (React `cache`), không thêm lời gọi nào. */
export default async function CanhPhienKhiDaVao() {
  return "loi" in (await layPhien()) ? null : <CanhPhien />;
}
