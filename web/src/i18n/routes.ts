/**
 * One table for every public page. The key is the internal route (the folder under src/app/[locale]);
 * the value is the URL a visitor sees per language. vi is the default language and has no prefix: `/cach-hoat-dong`;
 * en is `/en/how-it-works`. Nav, sitemap and tests all read this table, so a URL cannot drift.
 */
export const PATHNAMES = {
  "/": "/",
  "/how-it-works": { vi: "/cach-hoat-dong", en: "/how-it-works" },
  "/demo": "/demo",
  "/research": { vi: "/nghien-cuu", en: "/research" },
  "/faq": { vi: "/hoi-dap", en: "/faq" },
  // BT5: ba trang giới thiệu sản phẩm (cho trường, cho học sinh, dữ liệu và bảo mật).
  "/for-schools": { vi: "/cho-truong", en: "/for-schools" },
  "/for-students": { vi: "/cho-hoc-sinh", en: "/for-students" },
  "/security": { vi: "/du-lieu-va-bao-mat", en: "/security" },
  "/privacy": { vi: "/quyen-rieng-tu", en: "/privacy" },
  "/terms": { vi: "/dieu-khoan", en: "/terms" },
  "/contact": { vi: "/lien-he", en: "/contact" },
  // Accounts (W2). Private: not in the sitemap, `noindex`.
  "/sign-in": { vi: "/dang-nhap", en: "/sign-in" },
  "/sign-out": { vi: "/dang-xuat", en: "/sign-out" },
  // PK1: passkey của cán bộ (chỉ khi biến chung bật).
  "/passkeys": { vi: "/passkey", en: "/passkeys" },
  // PK1: phiên chưa qua bước hai của trường đã bật được đưa tới đây (không phụ thuộc biến chung).
  "/confirm": { vi: "/xac-nhan", en: "/confirm" },
  // AV1: các phiên đang mở của tài khoản.
  "/sessions": { vi: "/phien-dang-nhap", en: "/sessions" },
  "/consent": { vi: "/dong-y", en: "/consent" },
  "/join": { vi: "/tham-gia", en: "/join" },
  "/notifications": { vi: "/thong-bao", en: "/notifications" },
  // D5: phụ huynh nhập mã của con và xem kết quả của con (chỉ đọc).
  "/parent": { vi: "/phu-huynh", en: "/parent" },
  // D7: một thầy cô đăng ký trường mới; quản trị nền tảng duyệt.
  "/register-school": { vi: "/dang-ky-truong", en: "/register-school" },
  // MD4: vào bằng mã cá nhân trên phiếu (QR trỏ tới đây, mã nằm sau `#ma=`).
  "/vao": "/vao",
  "/s/[org]": "/s/[org]",
  "/t/[org]": "/t/[org]",
  "/a/[org]": "/a/[org]",
  "/super": "/super",
  // BM4: tự kiểm kết quả bốc thăm của một học kỳ (công khai theo đường dẫn, không vào sitemap).
  "/self-check/[term]": { vi: "/tu-kiem/[term]", en: "/self-check/[term]" },
} as const;

export type AppPathname = keyof typeof PATHNAMES;
/** Routes without a `[param]`: linkable with a plain string href. */
export type StaticPathname = Exclude<AppPathname, `${string}[${string}`>;

/** Pages in the main navigation, in order. Home is the logo; privacy/terms/contact live in the footer. */
export const NAV_PAGES = ["/how-it-works", "/demo", "/faq"] as const satisfies readonly AppPathname[];
/** BT4: chân trang chia cột có tên (V6). Thứ tự là thứ tự hiện trên trang. */
export const FOOTER_COT = [
  ["timHieu", ["/how-it-works", "/for-schools", "/for-students", "/demo", "/faq"]],
  ["vao", ["/sign-in", "/vao", "/parent", "/register-school"]],
  ["duAn", ["/research", "/contact"]],
  ["phapLy", ["/security", "/privacy", "/terms"]],
] as const satisfies ReadonlyArray<readonly [string, readonly AppPathname[]]>;
export const FOOTER_PAGES = FOOTER_COT.flatMap(([, trang]) => trang);

/** Routes behind sign-in: excluded from the sitemap and marked `noindex`. */
export const PRIVATE_PAGES = ["/sign-in", "/sign-out", "/passkeys", "/confirm", "/sessions", "/consent", "/join", "/notifications", "/parent", "/register-school", "/vao", "/s/[org]", "/t/[org]", "/a/[org]", "/super", "/self-check/[term]"] as const satisfies readonly AppPathname[];
