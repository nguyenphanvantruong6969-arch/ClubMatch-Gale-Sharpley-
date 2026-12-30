/**
 * B2: thư nhắc hạn gửi qua Brevo (API HTTP), chỉ từ route cron trên máy chủ. Hàm ở đây thuần (nhận `fetch` và cấu hình làm tham
 * số) để test được mà không cần mạng. Khoá Brevo không bao giờ ra trình duyệt (scripts/check-bundle-secrets.mjs canh).
 */
export type ThuCanGui = {
  id: string;
  kind: string;
  email: string;
  ten: string | null;
  term_name: string | null;
  closes_at: string | null;
  org_slug: string | null;
  org_name: string | null;
  /** Chỉ có ở thư `cach_dang_nhap_moi`: mã nhà cung cấp. */
  cach?: string | null;
};

export type CauHinhThu = { khoa: string; guiTu: string; tenGui: string; trangChu: string };

/** Brevo Free cho 300 thư/ngày, dùng chung với mã đăng nhập: thư thông báo tối đa 100/ngày, chừa 200 cho mã đăng nhập.
 *  Hàm SQL lay_thu_can_gui cũng chặn cứng ở 100, biến môi trường chỉ hạ được, không nâng được. */
export const TRAN_MAC_DINH = 100;
export const TRAN_TOI_DA = 100;

export function tranNgay(env: Record<string, string | undefined>): number {
  const raw = env.EMAIL_THONG_BAO_TOI_DA;
  const n = raw === undefined || raw.trim() === "" ? TRAN_MAC_DINH : Number(raw);
  if (!Number.isFinite(n)) return TRAN_MAC_DINH;
  return Math.max(0, Math.min(TRAN_TOI_DA, Math.trunc(n)));
}

const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;

/** Đủ cấu hình để gửi thư chưa; thiếu thì trả tên các biến còn thiếu (không bao giờ trả giá trị). */
export function cauHinhThu(env: Record<string, string | undefined>): { ok: true; cfg: CauHinhThu } | { ok: false; thieu: string[] } {
  const thieu: string[] = [];
  const khoa = (env.BREVO_API_KEY ?? "").trim();
  const guiTu = (env.EMAIL_GUI_TU ?? "").trim();
  if (!khoa) thieu.push("BREVO_API_KEY");
  if (!EMAIL.test(guiTu)) thieu.push("EMAIL_GUI_TU");
  if (thieu.length) return { ok: false, thieu };
  const trangChu = (env.NEXT_PUBLIC_SITE_URL ?? "https://clubmatch-mauve.vercel.app").replace(/\/+$/, "");
  return { ok: true, cfg: { khoa, guiTu, tenGui: (env.EMAIL_TEN_GUI ?? "ClubMatch").trim().slice(0, 60) || "ClubMatch", trangChu } };
}

/** So khớp bí mật của cron không lộ thời gian; thiếu bí mật thì luôn từ chối. */
export function dungBiMat(header: string | null, biMat: string | undefined): boolean {
  if (!biMat || biMat.length < 16 || !header) return false;
  const mong = `Bearer ${biMat}`;
  if (header.length !== mong.length) return false;
  let khac = 0;
  for (let i = 0; i < mong.length; i++) khac |= header.charCodeAt(i) ^ mong.charCodeAt(i);
  return khac === 0;
}

export function thoatHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

const SLUG = /^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/;

function gioHan(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Ho_Chi_Minh" }).format(d);
}

const CACH: Record<string, string> = { google: "Google", microsoft: "Microsoft", credential: "mật khẩu" };

/** AV1 (ASVS 1.3.3): tên do người dùng đặt vào tiêu đề và dòng chữ không được mang ký tự điều khiển. */
const motDong = (s: string | null | undefined, toiDa: number) => (s ?? "").replace(/[\u0000-\u001f\u007f]+/g, " ").slice(0, toiDa);

/** AV1 (ASVS 6.3.7): tài khoản vừa được thêm một cách đăng nhập. */
function thuCachMoi(t: ThuCanGui, trangChu: string): { tieuDe: string; van: string; html: string } {
  const lienKet = `${trangChu}/phien-dang-nhap`;
  const cach = (t.cach && CACH[t.cach]) || "một nhà cung cấp khác";
  const dong = [
    t.ten ? `Chào ${motDong(t.ten, 80)},` : "Xin chào,",
    "",
    `Tài khoản ClubMatch của địa chỉ này vừa được thêm cách đăng nhập: ${cach}.`,
    "Nếu chính chủ tài khoản đã làm thì không cần làm gì thêm. Nếu không, hãy đăng nhập và đóng các phiên khác ở trang dưới đây. Đóng phiên chưa gỡ được cách đăng nhập đó, nên hãy báo cho nhà trường.",
    `Phiên đang mở: ${lienKet}`,
    "",
    "A new way to sign in was added to your ClubMatch account. If this was not you, sign in and end the other sessions at the link above. Ending sessions does not remove the new sign-in method, so tell your school.",
  ];
  const html = dong
    .map((d) => (d === "" ? "<br>" : d.startsWith("Phiên đang mở: ") ? `<p>Phiên đang mở: <a href="${thoatHtml(lienKet)}">${thoatHtml(lienKet)}</a></p>` : `<p>${thoatHtml(d)}</p>`))
    .join("");
  return { tieuDe: "Tài khoản ClubMatch có thêm một cách đăng nhập", van: dong.join("\n"), html };
}

/** AV1 (ASVS 6.3.7): nhà trường vừa cấp lại mã đăng nhập. */
function thuCapLaiMa(trangChu: string): { tieuDe: string; van: string; html: string } {
  const dong = [
    "Xin chào,",
    "",
    "Nhà trường vừa cấp lại mã đăng nhập cho tài khoản ClubMatch của địa chỉ này, nên mã cũ không còn dùng được. Nếu chủ tài khoản không yêu cầu việc đó, hãy hỏi nhà trường.",
    `Trang ClubMatch: ${trangChu}`,
    "",
    "The school issued a new sign-in code for the ClubMatch account of this address, so the old code no longer works. If you did not ask for it, contact the school.",
  ];
  const html = dong.map((d) => (d === "" ? "<br>" : d.startsWith("Trang ClubMatch: ") ? `<p>Trang ClubMatch: <a href="${thoatHtml(trangChu)}">${thoatHtml(trangChu)}</a></p>` : `<p>${thoatHtml(d)}</p>`)).join("");
  return { tieuDe: "Mã đăng nhập ClubMatch vừa được cấp lại", van: dong.join("\n"), html };
}

/** PK1 (ASVS 6.3.7): passkey của tài khoản vừa thay đổi. Mỗi loại một câu tiếng Việt, một câu tiếng Anh. */
const PASSKEY: Record<string, { tieuDe: string; vi: string; en: string }> = {
  passkey_them: {
    tieuDe: "Tài khoản ClubMatch vừa có thêm passkey",
    vi: "Tài khoản ClubMatch của địa chỉ này vừa được thêm một passkey. Nếu chủ tài khoản không làm việc đó, hãy báo ngay cho quản trị của trường.",
    en: "A passkey was just added to the ClubMatch account of this address. If the account owner did not do this, tell a school administrator right away.",
  },
  passkey_go: {
    tieuDe: "Một passkey vừa được gỡ khỏi tài khoản ClubMatch",
    vi: "Một passkey vừa được gỡ khỏi tài khoản ClubMatch của địa chỉ này. Nếu chủ tài khoản không làm việc đó, hãy báo ngay cho quản trị của trường.",
    en: "A passkey was just removed from the ClubMatch account of this address. If the account owner did not do this, tell a school administrator right away.",
  },
  passkey_ma: {
    tieuDe: "Một mã khôi phục của tài khoản ClubMatch vừa được dùng",
    vi: "Một mã khôi phục vừa được dùng để xác nhận tài khoản ClubMatch của địa chỉ này. Nếu chủ tài khoản không dùng mã, hãy báo ngay cho quản trị của trường.",
    en: "A recovery code was just used to confirm the ClubMatch account of this address. If the account owner did not use one, tell a school administrator right away.",
  },
  passkey_ma_dang_ky: {
    tieuDe: "Nhà trường vừa cấp mã đăng ký passkey",
    vi: "Nhà trường vừa cấp mã đăng ký passkey cho tài khoản ClubMatch của địa chỉ này. Nếu chủ tài khoản không yêu cầu mã, hãy hỏi quản trị của trường.",
    en: "The school just issued a passkey enrolment code for the ClubMatch account of this address. If the account owner did not ask for it, check with a school administrator.",
  },
  passkey_dat_lai: {
    tieuDe: "Passkey của tài khoản ClubMatch vừa được đặt lại",
    vi: "Passkey của tài khoản ClubMatch của địa chỉ này vừa được đặt lại, nên passkey và mã khôi phục cũ không còn dùng được. Nếu chủ tài khoản không yêu cầu việc đó, hãy báo ngay cho quản trị của trường.",
    en: "The passkeys of the ClubMatch account of this address were just reset, so the old passkeys and recovery codes no longer work. If the account owner did not ask for this, tell a school administrator right away.",
  },
};

function thuPasskey(c: { tieuDe: string; vi: string; en: string }, trangChu: string): { tieuDe: string; van: string; html: string } {
  const lienKet = `${trangChu}/passkey`;
  const html = ["Xin chào,", c.vi].map((d) => `<p>${thoatHtml(d)}</p>`).join("")
    + `<p>Trang Passkey: <a href="${thoatHtml(lienKet)}">${thoatHtml(lienKet)}</a></p><br><p>${thoatHtml(c.en)}</p>`;
  return { tieuDe: c.tieuDe, van: ["Xin chào,", "", c.vi, `Trang Passkey: ${lienKet}`, "", c.en].join("\n"), html };
}

/** Nội dung thư (tiếng Việt, kèm một dòng tiếng Anh). Chỉ có tên học kỳ, tên trường, giờ đóng và liên kết về cổng học sinh. */
export function noiDungThu(t: ThuCanGui, trangChu: string): { tieuDe: string; van: string; html: string } {
  if (t.kind === "cach_dang_nhap_moi") return thuCachMoi(t, trangChu);
  if (t.kind === "cap_lai_ma") return thuCapLaiMa(trangChu);
  if (Object.hasOwn(PASSKEY, t.kind)) return thuPasskey(PASSKEY[t.kind], trangChu);
  const hocKy = motDong(t.term_name, 120) || "học kỳ này";
  const truong = motDong(t.org_name, 120);
  const han = gioHan(t.closes_at);
  const lienKet = t.org_slug && SLUG.test(t.org_slug) ? `${trangChu}/s/${t.org_slug}` : trangChu;
  const gap = t.kind === "nhac_han_6h";
  const tieuDe = gap ? `Còn dưới 6 giờ để nộp phiếu đăng ký câu lạc bộ cho ${hocKy}` : `Còn dưới 2 ngày để nộp phiếu đăng ký câu lạc bộ cho ${hocKy}`;
  const chao = t.ten ? `Chào ${motDong(t.ten, 80)},` : "Xin chào,";
  const dong = [
    chao,
    "",
    `Phiếu đăng ký câu lạc bộ cho ${hocKy}${truong ? ` tại ${truong}` : ""} chưa được nộp. ${han ? `Cổng đóng lúc ${han}, nên hãy nộp trước thời điểm đó.` : "Hãy nộp trước khi cổng đóng."}`,
    `Nộp phiếu tại: ${lienKet}`,
    "",
    "You have not submitted your club choices yet. Submit them at the link above before registration closes.",
    "",
    "Thư này được gửi vì địa chỉ email này có tài khoản học sinh trên ClubMatch. Khi thông báo trong ứng dụng đã được đọc, ClubMatch sẽ không gửi thư nhắc nữa.",
  ];
  const van = dong.join("\n");
  const html = dong
    .map((d) => (d === "" ? "<br>" : `<p>${d.startsWith("Nộp phiếu tại: ") ? `Nộp phiếu tại: <a href="${thoatHtml(lienKet)}">${thoatHtml(lienKet)}</a>` : thoatHtml(d)}</p>`))
    .join("");
  return { tieuDe, van, html };
}

/** Gửi một thư qua Brevo. Trả true khi Brevo nhận (2xx). Không ném lỗi. */
export async function guiQuaBrevo(fetchFn: typeof fetch, cfg: CauHinhThu, t: ThuCanGui): Promise<boolean> {
  if (t.email.length > 254 || !EMAIL.test(t.email)) return false;
  const nd = noiDungThu(t, cfg.trangChu);
  try {
    const r = await fetchFn("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": cfg.khoa, "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        sender: { email: cfg.guiTu, name: cfg.tenGui },
        to: [{ email: t.email, ...(t.ten ? { name: motDong(t.ten, 80) } : {}) }],
        subject: nd.tieuDe,
        textContent: nd.van,
        htmlContent: nd.html,
        tags: ["clubmatch", t.kind],
      }),
      signal: AbortSignal.timeout(10_000),
      redirect: "error",
    });
    return r.ok;
  } catch {
    return false;
  }
}

/** Gửi theo từng đợt nhỏ để không vượt thời gian của hàm; trả danh sách id gửi hỏng. */
export async function guiHangLoat(fetchFn: typeof fetch, cfg: CauHinhThu, thu: ThuCanGui[], moiDot = 8): Promise<{ daGui: number; hong: string[] }> {
  const hong: string[] = [];
  let daGui = 0;
  for (let i = 0; i < thu.length; i += moiDot) {
    const dot = thu.slice(i, i + moiDot);
    const kq = await Promise.all(dot.map((t) => guiQuaBrevo(fetchFn, cfg, t)));
    kq.forEach((ok, j) => (ok ? (daGui += 1) : hong.push(dot[j].id)));
  }
  return { daGui, hong };
}
