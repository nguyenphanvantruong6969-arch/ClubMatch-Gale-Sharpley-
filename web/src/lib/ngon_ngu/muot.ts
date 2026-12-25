// NN2: đổi VI / EN thì chữ tan ra rồi chữ mới hiện lên, khối nào phải dời chỗ thì trượt tới chỗ mới. Chỉ gọi trong trình duyệt.
//   1. Bấm: vệt chọn trượt sang ngay (globals.css), chữ đang đọc còn nguyên trong lúc lấy chữ mới, dù mạng chậm.
//   2. Chữ mới đã về nhưng chưa hiện: `cuaChu` giữ lại TAN ms cho chữ cũ mờ đi rồi mới cho React thay chữ.
//   3. Vừa thay xong, trước khi trình duyệt vẽ: `hienChu` cho chữ mới hiện lên thành một làn sóng lan ra từ nút VI / EN (cùng ý với giao diện
//      sáng / đêm lan ra từ nút của nó), và khối bị xê dịch trượt từ chỗ cũ tới chỗ mới.
// Chỉ `opacity`, `translate` (và `color` cho chữ nằm trong nút, để nền nút không nhấp nháy).
// Người chọn giảm chuyển động: không gì dịch chuyển, không sóng; chữ chỉ tan và hiện tại chỗ, mỗi nửa không quá 150 ms (DESIGN.md L16, mục 7).

export const TAN = 110;
export const HIEN = 240;
export const TRUOT = 240;
/** Chữ ở xa nút nhất bắt đầu hiện sau chữ ở cạnh nút chừng này. */
export const SONG = 180;
export const GIAM = { tan: 90, hien: 150 };
/** Chữ mới nhô lên từ dưới chừng này (px). */
const NHO = 8;
const TOI_DA = 600;

type Cho = { y: number; boc: boolean };
/**
 * Chỗ đứng cũ của các khối đang thấy; `boc` = không dịch chính nó mà dịch từng phần bên trong: vì bên trong có phần tử `fixed` (sẽ bị kéo theo), hoặc vì nó cao hơn
 * màn hình (cả trang thành một tấm hình lớn, nặng cho điện thoại).
 */
export type ChoDung = Map<Element, Cho>;

const giamChuyenDong = () => typeof matchMedia !== "function" || matchMedia("(prefers-reduced-motion: reduce)").matches;
const chayDuoc = () => typeof Element.prototype.animate === "function" && !document.hidden;
const VUNG = () => [document.getElementById("main"), document.querySelector(".site-footer")].filter((e): e is HTMLElement => e !== null);
const trongKhung = (r: DOMRect) => r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight;
const mangChu = (e: Element) => [...e.childNodes].some((n) => n.nodeType === 3 && /\p{L}/u.test(n.textContent ?? ""));

let mauChu: Animation[] = [], dichKhoi: Animation[] = [];
const dungChu = () => { for (const a of mauChu) a.cancel(); mauChu = []; };
const dungHet = () => { dungChu(); for (const a of dichKhoi) a.cancel(); dichKhoi = []; };

/**
 * Những chữ đang thấy: phần tử ngoài cùng mang chữ. Nút, nhãn, thẻ có nền hoặc viền thì chỉ chữ của nó mờ (`nen: true`), phần nền đứng yên.
 */
export function chuDangThay(): { el: Element; nen: boolean }[] {
  const ra: { el: Element; nen: boolean }[] = [];
  const di = (e: Element) => {
    if (ra.length >= TOI_DA || e.matches(".chu-bong, .lang-switch, .brand, script, style, option, [hidden]")) return;
    if (e instanceof SVGElement) { if (mangChu(e)) ra.push({ el: e, nen: false }); else for (const c of e.children) di(c); return; }
    const r = e.getBoundingClientRect();
    if (r.height > 0 && !trongKhung(r)) return;
    if (mangChu(e)) {
      const s = getComputedStyle(e);
      const nen = e.matches("a.btn, button, label, summary") || !/^(rgba\(.*, 0\)|transparent)$/.test(s.backgroundColor) || parseFloat(s.borderTopWidth) + parseFloat(s.borderBottomWidth) > 0;
      ra.push({ el: e, nen });
      if (!nen) return;
    }
    for (const c of e.children) di(c);
  };
  for (const v of [document.querySelector(".site-header"), document.querySelector(".menu-pop:popover-open"), ...VUNG(), document.querySelector(".cookie-bar")]) if (v) di(v);
  return ra;
}

let hen: ReturnType<typeof setTimeout> | undefined;
/** Chữ cũ mờ đi, từ đúng độ đậm nó đang có (bấm tiếp khi chữ còn đang hiện thì không giật). Khối đang trượt thì cứ trượt tiếp. */
function tanChu() {
  const chu = chuDangThay().map((c) => { const s = getComputedStyle(c.el); return { ...c, dam: s.opacity, mau: s.color }; });
  dungChu();
  const o: KeyframeAnimationOptions = { duration: giamChuyenDong() ? GIAM.tan : TAN, easing: "ease-in", fill: "forwards" };
  mauChu = chu.map((c) => c.el.animate(c.nen ? { color: [c.mau, "transparent"] } : { opacity: [c.dam, "0"] }, o));
  // Chữ mới không hiện được vì lý do nào đó: trả chữ cũ lại, không để trang mờ mãi.
  clearTimeout(hen);
  hen = setTimeout(dungChu, 1500);
}

/** Độ trễ của làn sóng: 0 ở nút VI / EN đang thấy, SONG ở góc màn hình xa nút nhất. */
function lanSong(): (e: Element) => number {
  const nut = [...document.querySelectorAll(".lang-switch")].map((e) => e.getBoundingClientRect()).find((r) => r.width > 0);
  if (!nut || giamChuyenDong()) return () => 0;
  const [w, h] = [window.innerWidth, window.innerHeight];
  const [x, y] = [nut.left + nut.width / 2, nut.top + nut.height / 2];
  const xa = Math.hypot(Math.max(x, w - x), Math.max(y, h - y));
  return (e) => {
    const r = e.getBoundingClientRect();
    // Điểm gần nút nhất của dòng chữ đang thấy, để đoạn dài không phải đợi theo tâm của nó.
    const dx = Math.max(r.left - x, 0, x - r.right), dy = Math.max(Math.max(r.top, 0) - y, 0, y - r.bottom);
    return Math.round((SONG * Math.min(Math.hypot(dx, dy), xa)) / xa);
  };
}

/** Chỗ đứng của các khối đang thấy, đọc NGAY TRƯỚC khi chữ đổi. */
export function layChoDung(): ChoDung | null {
  if (!chayDuoc()) return null;
  if (giamChuyenDong()) return new Map();
  const ra: ChoDung = new Map();
  const di = (e: Element): boolean => {
    if (ra.size >= TOI_DA || e instanceof SVGElement && e.parentElement instanceof SVGElement) return false;
    const s = getComputedStyle(e);
    if (s.display === "none") return false;
    if (s.position === "fixed") return true;
    const r = e.getBoundingClientRect();
    if (r.height > 0 && (r.bottom < -window.innerHeight / 2 || r.top > window.innerHeight * 1.5)) return false;
    const cho: Cho = { y: r.top, boc: false };
    if (s.display !== "contents" && s.display !== "inline") ra.set(e, cho);
    let coDinh = false;
    for (const c of e.children) coDinh = di(c) || coDinh;
    cho.boc = coDinh || r.height > window.innerHeight * 1.2;
    return coDinh;
  };
  for (const v of VUNG()) di(v);
  return ra;
}

/** Ngay sau khi chữ đổi và vị trí cuộn đã bù: chữ mới đậm dần, khối trượt từ chỗ cũ tới chỗ mới. */
export function hienChu(cu: ChoDung | null) {
  clearTimeout(hen);
  dungHet();
  if (!cu) return;
  const giam = giamChuyenDong(), song = lanSong();
  const chu = chuDangThay().map((c) => ({ ...c, tre: song(c.el) }));
  const truot: [Element, number][] = [];
  // Mỗi khối chỉ trượt phần chênh so với khối bao nó, nên cả cụm đi cùng nhau. Chỉ trượt theo chiều dọc: dịch ngang làm khối thò ra ngoài
  // mép phải, và điện thoại sẽ nới cả trang ra theo (menu và đầu trang xê dịch).
  const di = (e: Element, dy: number) => {
    const c = cu.get(e);
    if (c) {
      const y = c.y - e.getBoundingClientRect().top;
      if (!c.boc && Math.abs(y - dy) >= 1 && Math.abs(y) < window.innerHeight) {
        truot.push([e, y - dy]);
        dy = y;
      }
    }
    for (const k of e.children) if (cu.has(k) || k.children.length) di(k, dy);
  };
  for (const v of VUNG()) di(v, 0);
  // Đọc xong hết mới bắt đầu ghi: chỉ một lần dàn trang.
  dichKhoi = truot.map(([e, y]) => e.animate({ translate: [`0px ${y}px`, "0px 0px"] }, { duration: TRUOT, easing: "cubic-bezier(0.3, 0, 0.2, 1)", composite: "add" }));
  const o = { duration: giam ? GIAM.hien : HIEN, fill: "backwards" as const };
  mauChu = chu.flatMap((c) => {
    const hien = c.el.animate(c.nen ? [{ color: "transparent" }, {}] : [{ opacity: 0 }, {}], { ...o, delay: c.tre, easing: "ease-out" });
    if (giam || c.nen || c.el instanceof SVGElement) return [hien];
    return [hien, c.el.animate({ translate: [`0px ${NHO}px`, "0px 0px"] }, { ...o, delay: c.tre, easing: "cubic-bezier(0.23, 1, 0.32, 1)", composite: "add" })];
  });
}

/* ---------- Giữ cửa: chữ mới về ĐỦ rồi mới cho chữ cũ mờ đi ---------- */

let hien: string | null = null;
let layLuc = Infinity, layDuong = "", veXong = false;
let cua: { l: string; hua: Promise<void> } | null = null;

/** Gọi ngay trước `router.refresh()`. */
export function batDauLay() { layLuc = performance.now(); layDuong = window.location.pathname; veXong = false; cua = null; }
/** Gọi khi chữ của ngôn ngữ `l` đã nằm trên trang. */
export function daHien(l: string) { hien = l; cua = null; layLuc = Infinity; }

/**
 * Khung trang có thể về trước nội dung. Chờ tới khi tải xong cả gói, để chữ không mờ trong lúc phần còn lại chưa tới.
 * Nghe suốt từ lúc trang mở (`ngheTai`): danh sách có sẵn của trình duyệt chỉ giữ 250 mục nên nghe muộn có thể lỡ.
 * Quá 1,5 giây (hoặc trình duyệt không báo) thì thôi: chữ cũ vẫn đứng đó và chữ mới thay ngay khi có, không tan.
 */
let bao: (() => void) | null = null, nghe = false;
export function ngheTai(): () => void {
  if (typeof PerformanceObserver !== "function") return () => {};
  const o = new PerformanceObserver((l) => {
    veXong ||= l.getEntries().some((e) => e.startTime >= layLuc - 1 && /[?&]_rsc\b/.test(e.name) && new URL(e.name).pathname === layDuong);
    if (veXong) bao?.();
  });
  o.observe({ type: "resource" });
  nghe = true;
  return () => { nghe = false; o.disconnect(); };
}
function veDu(): Promise<boolean> {
  if (veXong) return Promise.resolve(true);
  return new Promise((xong) => {
    const ket = (k: boolean) => { clearTimeout(h); bao = null; xong(k); };
    const h = setTimeout(() => ket(false), 1500);
    bao = () => ket(true);
  });
}

/**
 * React đang dựng trang bằng ngôn ngữ `l`: trả về lời hứa phải đợi trước khi đưa lên màn hình, hoặc null khi không cần đợi.
 * Cùng một lượt luôn trả về cùng một lời hứa (React dựng lại nhiều lần).
 */
export function cuaChu(l: string): Promise<void> | null {
  if (typeof window === "undefined" || hien === null || l === hien || layLuc === Infinity || !nghe || !chayDuoc()) return cua?.l === l ? cua.hua : null;
  if (cua?.l !== l) {
    cua = { l, hua: veDu().then((du) => {
      if (!du || !chayDuoc()) return;
      tanChu();
      return new Promise<void>((xong) => setTimeout(xong, giamChuyenDong() ? GIAM.tan : TAN)); // đồng hồ, không đợi hiệu ứng: thẻ bị ẩn giữa chừng cũng không kẹt
    }) };
  }
  return cua.hua;
}

/**
 * Phông tách theo bộ chữ: trang tiếng Anh chưa tải bộ chữ Việt, nên lần đầu bấm VI chữ hiện bằng phông dự phòng rồi mới đổi phông (nháy).
 * Tải sẵn bộ La-tinh và bộ Việt của phông đang dùng khi máy rảnh. Người bật tiết kiệm dữ liệu thì đợi tới lúc bấm như trước.
 */
export function taiPhong() {
  if (!document.fonts || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
  const ten = (s: string) => s.split(",")[0].replace(/["']/g, "").trim();
  const chinh = ten(getComputedStyle(document.body).fontFamily);
  for (const f of document.fonts) if (f.status === "unloaded" && ten(f.family) === chinh && /U\+0+-|U\+0-|1EA0/i.test(f.unicodeRange)) f.load().catch(() => {});
}
