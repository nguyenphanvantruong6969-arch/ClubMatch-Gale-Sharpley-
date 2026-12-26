// AV1 (ASVS 3.5): kiểm nguồn của yêu cầu dùng cookie, cho route handler (Server Action đã được Next kiểm Origin).

/** POST từ chính trang này. Trình duyệt hiện hành gửi `Sec-Fetch-Site`; không có thì so `Origin` với tên máy được gọi. */
export function cungNguon(req: Request): boolean {
  const site = req.headers.get("sec-fetch-site");
  if (site !== null) return site === "same-origin";
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try {
    const may = new URL(origin).host;
    return may === new URL(req.url).host || may === req.headers.get("host");
  } catch {
    return false;
  }
}
