import { layToken } from "@/lib/auth/phien";
import { khoMedia } from "@/lib/media/kho";
import { phucVuMedia } from "@/lib/media/phuc_vu";
import { cauHinhTuMoiTruong } from "@/lib/supabase/rest";

export const dynamic = "force-dynamic";

/** Xem tệp MEDIA riêng tư: kiểm quyền bằng token của chính người xem (media_read_ok), rồi máy chủ đọc từ Vercel Blob. */
export async function GET(req: Request, ctx: { params: Promise<{ duong: string[] }> }) {
  const { duong } = await ctx.params;
  return phucVuMedia(duong, cauHinhTuMoiTruong(), await layToken(), khoMedia(), fetch, req.headers.get("range"));
}
