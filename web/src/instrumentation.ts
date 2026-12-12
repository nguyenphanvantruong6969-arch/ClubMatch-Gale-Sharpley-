// C6: Next gọi onRequestError cho lỗi ở trang, route handler, Server Action và proxy.
import type { Instrumentation } from "next";

export function register() {}

export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { baoLoiMayChu } = await import("@/lib/phan_tich/loi_may_chu");
  await baoLoiMayChu(err, request, context);
};
