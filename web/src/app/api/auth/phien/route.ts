import { cookies } from "next/headers";
import { trangThaiPhien } from "@/lib/auth/trang_thai_phien";

export const dynamic = "force-dynamic";

/** AV1: trang cổng hỏi khi được mở lại. Chỉ trả trạng thái của chính trình duyệt gọi, không email, không vai. */
export async function GET() {
  return Response.json({ phien: await trangThaiPhien((await cookies()).getAll()) }, { headers: { "Cache-Control": "private, no-store" } });
}
