// BM6: Content-Security-Policy có nonce cho mọi trang HTML (proxy đặt), cùng HSTS (next.config.ts).
// Thuần, không đụng `next/server`, để vitest gọi thẳng.
//
// Nguồn được phép, đúng những gì ứng dụng đang dùng:
//  - script: chỉ script mang nonce của yêu cầu này + script do chúng nạp ('strict-dynamic': next/script nạp Turnstile,
//    posthog-js nạp phần mở rộng của nó). Không 'unsafe-inline', không 'unsafe-eval' (trừ chế độ dev của React).
//  - khung: Cloudflare Turnstile.
//  - kết nối: chính trang, Turnstile, máy chủ PostHog (NEXT_PUBLIC_POSTHOG_HOST + máy tài sản của nó),
//    Vercel Blob (trình duyệt tải bài MEDIA lên https://vercel.com/api/blob bằng token ngắn hạn).
//  - ảnh / video: chính trang (tệp MEDIA đi qua máy chủ), data: (icon), blob: (xem trước bài trước khi nộp).

export const TURNSTILE = "https://challenges.cloudflare.com";
export const VERCEL_BLOB_API = "https://vercel.com";
const MAY_CHU_HOP_LE = /^https:\/\/[a-z0-9.-]+(:\d+)?$/;

/** 2 năm, cả tên miền con. Không thêm `preload`: cần chủ tên miền tự đăng ký vào danh sách của trình duyệt. */
export const HSTS = "max-age=63072000; includeSubDomains";

/** Nonce 128 bit, base64. Mỗi yêu cầu một nonce mới. */
export function taoNonce(ngauNhien: (b: Uint8Array) => Uint8Array = (b) => crypto.getRandomValues(b)): string {
  const b = ngauNhien(new Uint8Array(16));
  let s = "";
  for (const x of b) s += String.fromCharCode(x);
  return btoa(s);
}

/** Máy chủ PostHog đã kiểm (cùng luật với `cauHinhPostHog`) và máy tài sản đi kèm của bản đám mây (us/eu). */
export function nguonPostHog(mayChu?: string): string[] {
  if (!mayChu) return [];
  const host = mayChu.replace(/\/+$/, "");
  if (!MAY_CHU_HOP_LE.test(host)) return [];
  const m = /^https:\/\/(us|eu)\.i\.posthog\.com$/.exec(host);
  return m ? [host, `https://${m[1]}-assets.i.posthog.com`] : [host];
}

export interface TuyChonCsp {
  nonce: string;
  /** `next dev`: React cần eval để hiện ngăn xếp lỗi; bản build không bao giờ có. */
  dev?: boolean;
  posthogHost?: string;
}

/** Chuỗi CSP cho một yêu cầu. */
export function dungCsp({ nonce, dev = false, posthogHost }: TuyChonCsp): string {
  if (!/^[A-Za-z0-9+/=]{16,}$/.test(nonce)) throw new Error("nonce không hợp lệ");
  const ph = nguonPostHog(posthogHost);
  const chiThi: [string, string[]][] = [
    ["default-src", ["'self'"]],
    ["script-src", ["'self'", `'nonce-${nonce}'`, "'strict-dynamic'", ...(dev ? ["'unsafe-eval'"] : [])]],
    // Thuộc tính style="" (React) và <style> của next/font không mang được nonce.
    ["style-src", ["'self'", "'unsafe-inline'"]],
    ["img-src", ["'self'", "data:", "blob:"]],
    ["media-src", ["'self'", "blob:"]],
    ["font-src", ["'self'"]],
    ["connect-src", ["'self'", TURNSTILE, VERCEL_BLOB_API, ...ph]],
    ["frame-src", [TURNSTILE]],
    ["worker-src", ["'self'"]],
    ["manifest-src", ["'self'"]],
    ["object-src", ["'none'"]],
    ["base-uri", ["'none'"]],
    ["form-action", ["'self'"]],
    ["frame-ancestors", ["'none'"]],
    ["report-uri", ["/api/csp-bao-cao"]],
  ];
  // Không thêm upgrade-insecure-requests: HSTS đã buộc https, còn chỉ thị đó làm hỏng `next start` trên http://localhost.
  return chiThi.map(([k, v]) => `${k} ${v.join(" ")}`).join("; ");
}

/**
 * Đưa thêm header vào YÊU CẦU mà trang sẽ thấy (Next đọc nonce từ header `content-security-policy` của yêu cầu),
 * giữ nguyên các header khác mà middleware trước (next-intl) đã đè. Đây là cơ chế của `NextResponse.next({ request })`:
 * `x-middleware-override-headers` liệt kê MỌI header của yêu cầu mới, mỗi header một `x-middleware-request-<tên>`.
 * Không làm gì với chuyển hướng (không có trang nào được vẽ).
 */
export function ganVaoYeuCau(
  res: { status: number; headers: Headers },
  yeuCau: Headers,
  them: Record<string, string>,
): void {
  if (res.status >= 300 && res.status < 400) return;
  const OVERRIDE = "x-middleware-override-headers";
  const daCo = res.headers.get(OVERRIDE);
  const ten = new Set<string>();
  if (daCo === null) {
    // Chưa ai đè: yêu cầu mới = yêu cầu gốc + header của ta.
    yeuCau.forEach((v, k) => {
      ten.add(k);
      res.headers.set(`x-middleware-request-${k}`, v);
    });
  } else {
    for (const k of daCo.split(",")) if (k.trim()) ten.add(k.trim());
  }
  for (const [k, v] of Object.entries(them)) {
    const kt = k.toLowerCase();
    ten.add(kt);
    res.headers.set(`x-middleware-request-${kt}`, v);
  }
  res.headers.set(OVERRIDE, [...ten].join(","));
}
