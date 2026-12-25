// NN2: đổi VI / EN thì chữ cũ tan ra rồi chữ mới hiện lên; không nút, hàng hay khối nào dời chỗ (chỗ của chữ dài hơn đã chừa sẵn: i18n/giu_cho.ts).
// NN3: chữ mới KHÔNG đợi máy chủ. Mỗi ô đã mang sẵn chữ của ngôn ngữ kia, nên hiện nó ra ngay; phần của máy chủ về sau và thay vào bên dưới. Chỉ gọi trong trình duyệt.
//   1. Bấm: vệt chọn trượt sang (globals.css) và chữ cũ mờ đi trong TAN ms, cùng lúc trang đi lấy dữ liệu của ngôn ngữ mới.
//   2. `<html data-xem="en">`: giu_cho.css hiện chữ Anh có sẵn ở mọi ô còn mang chữ Việt. Chữ mới đậm dần trong HIEN ms.
//   3. Dữ liệu về: `cuaChu` đợi chữ hiện xong rồi mới cho React thay chữ thật vào. Cùng chữ, cùng chỗ, nên không thấy gì đổi.
// Chỉ `opacity` (và `color` cho chữ nằm trong nút, để nền nút không nhấp nháy). Giảm chuyển động thì không chạy gì cả, chữ thay ngay.
import { layNeo, traNeo } from "./neo_cuon";

export const TAN = 90;
export const HIEN = 200;
/** Không mờ hẳn về 0: máy chậm mất vài khung để thay chữ, trang trống trơn sẽ thành một cái chớp. */
const NEN = 0.1;
const TOI_DA = 600;

const giamChuyenDong = () => typeof matchMedia !== "function" || matchMedia("(prefers-reduced-motion: reduce)").matches;
const chayDuoc = () => typeof Element.prototype.animate === "function" && !document.hidden && !giamChuyenDong();
const VUNG = () => [document.getElementById("main"), document.querySelector(".site-footer")].filter((e): e is HTMLElement => e !== null);
const trongKhung = (r: DOMRect) => r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight;
const trong = (e: Element) => getComputedStyle(e).display === "contents";
/** Chữ nằm thẳng trong phần tử, hoặc trong một ô giữ chỗ đang tắt (chữ giữa câu: `chu-n`, `chu-t` không có khung nên không mờ được một mình). */
const mangChu = (e: Element): boolean => [...e.childNodes].some((n) => (n.nodeType === 3 ? /\p{L}/u.test(n.textContent ?? "") : n instanceof Element && /^chu-[nt]$/.test(n.localName) && trong(n) && mangChu(n)));

let mauChu: Animation[] = [];
const dungChu = () => { for (const a of mauChu) a.cancel(); mauChu = []; };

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
    // Ô giữ chỗ mờ cả ô, vì hai bản chữ nằm chồng trong đó.
    if ((e.localName === "chu-n" && !trong(e)) || e.classList.contains("chu-co-dinh")) { if (/\p{L}/u.test(e.textContent ?? "")) ra.push({ el: e, nen: false }); return; }
    if (mangChu(e) && !(/^chu-[nt]$/.test(e.localName) && trong(e))) {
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

const mo = (mau: string) => `color-mix(in srgb, ${mau} ${NEN * 100}%, transparent)`;
/** Chữ cũ mờ đi, từ đúng độ đậm nó đang có (bấm tiếp khi chữ còn đang hiện thì không giật). Trả về những chữ đó. */
function tanChu() {
  const chu = chuDangThay().map((c) => { const s = getComputedStyle(c.el); return { ...c, dam: s.opacity, mau: s.color }; });
  dungChu();
  const o: KeyframeAnimationOptions = { duration: TAN, easing: "ease-in", fill: "forwards" };
  mauChu = chu.map((c) => c.el.animate(c.nen ? { color: [c.mau, mo(c.mau)] } : { opacity: [c.dam, String(NEN)] }, o));
  return chu;
}
/** Chữ mới đậm dần, trên đúng những phần tử vừa mờ (không phải dò lại cả trang). */
function hienChu(chu: { el: Element; nen: boolean }[]) {
  dungChu();
  const con = chu.filter((c) => c.el.isConnected).map((c) => ({ ...c, mau: c.nen ? getComputedStyle(c.el).color : "" }));
  mauChu = con.map((c) => c.el.animate(c.nen ? [{ color: mo(c.mau) }, {}] : [{ opacity: NEN }, {}], { duration: HIEN, easing: "ease-out" }));
}

/* ---------- Chữ đang hiện cho mắt (`xem`) và chữ React đang giữ (`that`) ---------- */

let that: string | null = null, xem: string | null = null;
let hen: ReturnType<typeof setTimeout> | undefined;
let yen: Promise<void> | null = null, xongYen = () => {};

/** Đang chờ dữ liệu của ngôn ngữ mới: chữ đã đổi cho mắt nhưng liên kết, nhãn ẩn và ô chọn của trang còn là của ngôn ngữ cũ. */
export const dangDoi = (l: string) => that !== null && that !== l;
/** Gọi khi chữ của ngôn ngữ `l` đã nằm trên trang. */
export function daHien(l: string) { that = l; }

const bat = (l: string) => {
  // Chữ nằm lẫn trong câu có thể dài ngắn khác nhau: giữ chỗ đang đọc.
  const neo = layNeo();
  document.documentElement.dataset.xem = l;
  traNeo(neo);
};

/** Cho mắt thấy ngôn ngữ `l` ngay bằng chữ có sẵn trên trang. Gọi lại với cùng ngôn ngữ thì không làm gì. */
export function xemTruoc(l: string) {
  if ((xem ?? that ?? l) === l) return;
  xem = l;
  clearTimeout(hen);
  xongYen();
  if (!chayDuoc()) { dungChu(); bat(l); return; }
  const chu = tanChu();
  yen = new Promise((xong) => { xongYen = () => { yen = null; xongYen = () => {}; xong(); }; });
  // Đồng hồ, không đợi hiệu ứng: thẻ bị ẩn giữa chừng cũng không kẹt.
  hen = setTimeout(() => {
    bat(l);
    hienChu(chu);
    hen = setTimeout(() => xongYen(), HIEN);
  }, TAN);
}

/** React đã có trang bằng ngôn ngữ `l`: lời hứa phải đợi trước khi đưa lên màn hình (chữ đang mờ hoặc đang hiện), hoặc null khi không cần đợi. */
export const cuaChu = (l: string): Promise<void> | null => (typeof window === "undefined" || that === null || that === l ? null : yen);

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
