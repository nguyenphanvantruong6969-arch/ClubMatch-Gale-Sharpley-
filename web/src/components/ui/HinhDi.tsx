import { HINH_DI, HINH_DI_DAM, type TenHinh } from "@/lib/giao_dien/hinh_di";

/** BT2: hình của một nơi đi tới. Luôn đứng cạnh chữ (luật V1) nên trình đọc màn hình bỏ qua; `dam` = mục đang xem. */
export default function HinhDi({ ten, dam = false }: { ten: TenHinh; dam?: boolean }) {
  return (
    <svg className="hinh-di" viewBox="0 0 256 256" width="20" height="20" fill="currentColor" aria-hidden="true" focusable="false">
      <path d={(dam && HINH_DI_DAM[ten]) || HINH_DI[ten]} />
    </svg>
  );
}
