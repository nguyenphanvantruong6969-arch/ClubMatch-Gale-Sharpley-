// AV1 (ASVS 3.4.7): nơi trình duyệt gửi báo cáo vi phạm CSP. Ai cũng gọi được, nên chỉ đọc ít và chỉ ghi phần vô hại.
import { ghiCsp } from "@/lib/bao_mat/nhat_ky_bao_mat";

export const dynamic = "force-dynamic";

const TOI_DA = 8192;
const xong = () => new Response(null, { status: 204 });

async function docItThoi(req: Request): Promise<string | null> {
  const doc = req.body?.getReader();
  if (!doc) return "";
  const phan: Uint8Array[] = [];
  let n = 0;
  for (;;) {
    const { done, value } = await doc.read();
    if (done) return Buffer.concat(phan).toString("utf-8");
    n += value.length;
    if (n > TOI_DA) {
      await doc.cancel();
      return null;
    }
    phan.push(value);
  }
}

export async function POST(req: Request) {
  try {
    const than = await docItThoi(req);
    const r = than ? (JSON.parse(than) as { "csp-report"?: Record<string, unknown> })["csp-report"] : null;
    if (!r) return xong();
    const chiThi = String(r["violated-directive"] ?? "").replace(/[^a-z-]+.*$/s, "").slice(0, 40);
    const chan = String(r["blocked-uri"] ?? "");
    let goc = /^[a-z-]{1,20}$/.test(chan) ? chan : "";
    if (!goc) goc = new URL(chan).origin.slice(0, 120);
    ghiCsp(chiThi, goc);
  } catch {
    // báo cáo hỏng: bỏ qua
  }
  return xong();
}
