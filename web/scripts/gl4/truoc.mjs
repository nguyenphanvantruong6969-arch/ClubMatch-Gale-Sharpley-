// GL4: nạp trước `next start` (NODE_OPTIONS=--import=…). Lời gọi ra ngoài của máy chủ đi về máy nền cục bộ (may_that.py):
// cầu SQL (`*.gl4.test/sql`), hàm Python cùng triển khai (`gl4.test`) và kiểm Turnstile. Chỉ dùng khi chạy thử.
const MAY = "https://localhost:4443";
const goc = globalThis.fetch;
globalThis.fetch = (dau, tuy) => {
  const u = new URL(typeof dau === "string" || dau instanceof URL ? dau : dau.url);
  if (u.hostname === "challenges.cloudflare.com") return Promise.resolve(Response.json({ success: true }));
  if (u.hostname === "gl4.test" || u.hostname.endsWith(".gl4.test")) {
    return goc(MAY + u.pathname + u.search, typeof dau === "object" && "method" in dau ? new Request(dau) : tuy);
  }
  return goc(dau, tuy);
};
