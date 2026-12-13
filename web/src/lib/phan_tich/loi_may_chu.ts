import "server-only";

// C6: gửi lỗi MÁY CHỦ (trang, route, Server Action) sang PostHog Error tracking. Gọi từ instrumentation.ts.
// Không có hồ sơ người, không IP/vị trí, không thông điệp lỗi (có thể chứa dữ liệu học sinh), không chuỗi truy vấn.
import { PostHog } from "posthog-node";
import { KHOA_HOP_LE, boTruyVan } from "@/lib/phan_tich/cau_hinh";

export type MoiTruongPH = Record<string, string | undefined>;
type Gui = { captureExceptionImmediate: (e: unknown, o: { distinctId: string; properties: Record<string, unknown> }) => Promise<unknown> };

let daTao: { khoa: string; host: string; ph: Gui } | null = null;

function khachHang(env: MoiTruongPH): Gui | null {
  const khoa = env.NEXT_PUBLIC_POSTHOG_KEY;
  const host = (env.NEXT_PUBLIC_POSTHOG_HOST ?? "").replace(/\/+$/, "");
  if (!khoa || !KHOA_HOP_LE.test(khoa) || !/^https:\/\/[a-z0-9.-]+(:\d+)?$/.test(host)) return null;
  if (daTao && daTao.khoa === khoa && daTao.host === host) return daTao.ph;
  const ph = new PostHog(khoa, { host, flushAt: 1, flushInterval: 0, disableGeoip: true });
  daTao = { khoa, host, ph };
  return ph;
}

/** Bản sao lỗi chỉ giữ TÊN lỗi và khung ngăn xếp; bỏ thông điệp. */
export function anDanhLoi(loi: unknown): Error {
  const ten = loi instanceof Error && /^[A-Za-z]{1,40}$/.test(loi.name) ? loi.name : "Error";
  const e = new Error("");
  e.name = ten;
  const stack = loi instanceof Error && typeof loi.stack === "string" ? loi.stack : "";
  const khung = stack.split("\n").filter((d) => /^\s+at\s/.test(d)).slice(0, 30);
  e.stack = [ten, ...khung].join("\n");
  return e;
}

export type NguCanh = { routerKind?: string; routePath?: string; routeType?: string; renderSource?: string };

/** Không bao giờ ném: báo lỗi hỏng thì bỏ qua, để không che lỗi gốc. */
export async function baoLoiMayChu(
  loi: unknown,
  yeuCau: { path?: string; method?: string },
  nguCanh: NguCanh,
  env: MoiTruongPH = process.env,
  tao: (env: MoiTruongPH) => Gui | null = khachHang,
): Promise<void> {
  try {
    const ph = tao(env);
    if (!ph) return;
    const digest = loi && typeof loi === "object" && "digest" in loi ? String((loi as { digest: unknown }).digest).slice(0, 40) : undefined;
    await ph.captureExceptionImmediate(anDanhLoi(loi), {
      distinctId: "may-chu",
      properties: {
        $process_person_profile: false,
        environment: env.VERCEL_ENV || "development",
        nguon: "next",
        route: nguCanh.routePath,
        router_kind: nguCanh.routerKind,
        route_type: nguCanh.routeType,
        render_source: nguCanh.renderSource,
        method: yeuCau.method,
        path: boTruyVan(yeuCau.path),
        digest,
      },
    });
  } catch {
    // bỏ qua
  }
}
