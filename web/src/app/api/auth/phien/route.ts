import { cookies } from "next/headers";
import { phienConLai, trangThaiPhien } from "@/lib/auth/trang_thai_phien";

export const dynamic = "force-dynamic";

/** AV1: trang cổng hỏi khi được mở lại. Chỉ trả trạng thái và thời gian còn lại của phiên ở chính trình duyệt gọi, không email, không vai. */
export async function GET() {
  const c = (await cookies()).getAll();
  const [phien, conMs] = await Promise.all([trangThaiPhien(c), phienConLai(c)]);
  return Response.json({ phien, conMs: phien === "con" ? conMs : null }, { headers: { "Cache-Control": "private, no-store" } });
}
