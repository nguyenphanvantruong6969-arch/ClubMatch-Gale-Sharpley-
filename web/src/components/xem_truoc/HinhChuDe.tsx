import { laChuDe } from "@/lib/xem_truoc/chu_de";
import { HINH_CHU_DE } from "@/lib/xem_truoc/hinh_chu_de";

/** BT1: hình của chủ đề. Luôn đứng cạnh tên câu lạc bộ nên trình đọc màn hình bỏ qua; chưa có chủ đề thì hình trung tính. */
export default function HinhChuDe({ chuDe }: { chuDe?: string | null }) {
  const [mang, net] = HINH_CHU_DE[laChuDe(chuDe) ? chuDe : "khac"];
  return (
    <svg className="hinh-cd" viewBox="0 0 256 256" width="32" height="32" fill="currentColor" aria-hidden="true">
      <path d={mang} opacity="0.2" />
      <path d={net} />
    </svg>
  );
}
