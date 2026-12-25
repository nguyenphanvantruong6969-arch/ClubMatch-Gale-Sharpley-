// NN2 (Truong, 2026-12-25): «các element hay object nên được đồng bộ vị trí cho dù bất cứ ngôn ngữ nào đi nữa».
// Mỗi ô chữ chừa sẵn chỗ cho bản DÀI HƠN trong hai ngôn ngữ, nên đổi VI / EN thì nút, hàng và khối đứng yên, chỉ chữ thay.
//
//   <chu-n data-en="Sign in"><chu-t>Đăng nhập</chu-t></chu-n>      (trang tiếng Anh: data-vi="Đăng nhập")
//
// `::before` của `chu-n` (giu_cho.css) vẽ chữ kia vào CÙNG ô lưới, ẩn hẳn: ô luôn cao và rộng bằng bản dài hơn, ở mọi cỡ màn hình và mọi mức phóng chữ, không cần script.
// NN3: tên thuộc tính nói chữ kia là ngôn ngữ nào, nên bấm EN thì chỉ cần `<html data-xem="en">` là mọi ô hiện ngay chữ đã có sẵn, không đợi máy chủ.
// Chữ kia chỉ là một thuộc tính: trình đọc màn hình không đọc, Ctrl+F và máy tìm kiếm không thấy, chép chữ không dính.
// Mặc định `chu-n` không ảnh hưởng gì (display: contents); giu_cho.css nói ở đâu nó giữ chỗ.
//
// Cách dùng (t lấy từ "@/i18n/dich" hoặc "@/i18n/dich_may_chu"):
//   {t.giu("khoa", { n })}                                  một câu trong messages
//   {t.ghep((t) => `${t("nhap")}: ${n}, ${t("chua")}`)}     chữ ghép; hàm chạy một lần cho mỗi ngôn ngữ
//   {t.ghep((t, l) => t("han", { luc: ngay(luc, l) }))}     có ngày giờ viết theo ngôn ngữ
//   <label>{t.giu("lop")}{t.chon((t) => [t("moiLop")])}</label><select>…   ô chọn không co giãn theo ngôn ngữ
//   {t.doan((t) => <>{t("moTa")} <Link …>{t("xem")}</Link></>)}   đoạn văn có liên kết hoặc chữ đậm ở giữa
import { createElement, type ReactNode } from "react";
import { createTranslator } from "next-intl";

/** Nhóm chứa chữ của ngôn ngữ kia trong `messages` (request.ts và tin_nhan_khach.ts đưa vào). */
export const KIA = "_kia";
export const ngonNguKia = (l: string) => (l === "vi" ? "en" : "vi");

const sanCo = new WeakMap<object, Map<string, unknown>>();
/** Hàm dịch của ngôn ngữ kia, với luật số nhiều của chính nó («1 session», không phải «1 sessions»). Không có chữ của ngôn ngữ kia thì null. */
export function banDichKia(tin: unknown, l: string, namespace = ""): unknown {
  const messages = (tin as Record<string, object> | undefined)?.[KIA];
  if (!messages) return null;
  const kho = sanCo.get(messages) ?? new Map<string, unknown>(), khoa = `${l} ${namespace}`;
  sanCo.set(messages, kho);
  if (!kho.has(khoa)) kho.set(khoa, createTranslator({ locale: ngonNguKia(l), messages, namespace: namespace || undefined, onError: () => {} } as never));
  return kho.get(khoa);
}

/** Hai bản chữ của cùng một ô: `chu` của ngôn ngữ đang xem `l`, `kia` của ngôn ngữ còn lại. Giống nhau thì trả luôn chữ, không thêm gì. */
export function giuChu(chu: ReactNode, kia: string | null | undefined, l: string): ReactNode {
  if (!kia || kia === chu) return chu;
  return createElement("chu-n", { [`data-${ngonNguKia(l)}`]: kia }, createElement("chu-t", null, chu));
}

/** Đoạn văn vẽ cả hai bản, bản kia ẩn (`chu-b`: không đọc, không focus, không bấm được). */
function giuDoan(chu: ReactNode, kia: ReactNode, l: string): ReactNode {
  return createElement("chu-n", { "data-b": ngonNguKia(l) }, createElement("chu-t", null, chu), createElement("chu-b", { "aria-hidden": "true", inert: true }, kia));
}

type ThamSo = Record<string, string | number | Date | ((c: ReactNode) => ReactNode)>;
export type CoGiu<T> = T & {
  /** Như `t(khoa, thamSo)` (có hàm trong `thamSo` thì như `t.rich`), kèm chỗ chừa cho ngôn ngữ kia. Dùng cho chữ hiện trên trang; thuộc tính, tiêu đề thẻ, dữ liệu thì vẫn `t`. */
  giu: (khoa: string, thamSo?: ThamSo) => ReactNode;
  /** Như `giu` cho một chuỗi lấy bằng `t.raw` (danh sách trong messages): không đọc cú pháp ICU. */
  giuRaw: (khoa: string) => ReactNode;
  /** Chữ ghép từ nhiều câu: `f(t, l)` chạy một lần cho mỗi ngôn ngữ, `l` là "vi" hoặc "en". */
  ghep: (f: (t: T, l: string) => string) => ReactNode;
  /** Đặt cạnh nhãn của một `<select>`: giữ bề rộng bằng lựa chọn dài nhất của cả hai ngôn ngữ (trình duyệt tự co `<select>` theo chữ bên trong). */
  chon: (f: (t: T) => string[]) => ReactNode;
  /** Như `ghep` nhưng trả về đoạn có phần tử ở giữa (liên kết, chữ đậm). */
  doan: (f: (t: T, l: string) => ReactNode) => ReactNode;
  /** Hàm dịch của ngôn ngữ `l`. */
  o: (l: string) => T;
  /** `t.raw` của ngôn ngữ kia, dùng với `giuChu`. */
  rawKia: (khoa: string) => unknown;
  /** Chính hàm này với kiểu rộng (nhận mọi khoá), để truyền cho thành phần hoặc hàm khác. */
  long: Dich;
};
/** Hàm dịch nhận mọi khoá. */
export type Dich = CoGiu<((khoa: string, thamSo?: Record<string, string | number>) => string) & { has: (khoa: string) => boolean; raw: (khoa: string) => unknown }>;

/* eslint-disable @typescript-eslint/no-explicit-any -- kiểu của next-intl đổi theo messages; ở đây chỉ chuyển tiếp */
type Goc = ((khoa: any, thamSo?: any, dinhDang?: any) => string) & { rich: any; markup: any; raw: any; has: any };

/** Gắn `giu`, `ghep`, `doan` vào một hàm dịch. `kia`: hàm dịch của ngôn ngữ kia; thiếu bản dịch nào thì ô đó không chừa thêm chỗ. */
export function coGiu<T>(t: T, kia: unknown = null, l = "vi"): CoGiu<T> {
  const goc = t as unknown as Goc, khac = kia as Goc | null;
  const co = (khoa: string) => { try { return Boolean(khac?.has?.(khoa)); } catch { return false; } };
  const bang = (f: (...a: any[]) => string, tu: Goc) => Object.assign((...a: any[]) => f(...a), { rich: tu.rich, markup: tu.markup, raw: tu.raw, has: tu.has }) as any;
  const banKia = khac ? bang((k, ...a) => (co(k) ? khac(k, ...a) : goc(k, ...a)), khac) : goc;
  const moi = bang(goc as never, goc) as CoGiu<T>;
  moi.long = moi as unknown as Dich;
  moi.o = (x) => (x === l ? moi : banKia);
  moi.ghep = (f) => giuChu(f(moi, l), khac ? f(banKia, ngonNguKia(l)) : null, l);
  moi.chon = (f) => createElement("chu-c", { "aria-hidden": "true", "data-chu": [...f(moi), ...f(banKia)].join("\n") });
  moi.doan = (f) => (khac ? giuDoan(f(moi, l), f(banKia, ngonNguKia(l)), l) : f(moi, l));
  moi.rawKia = (khoa) => (co(khoa) ? khac!.raw(khoa) : undefined);
  moi.giuRaw = (khoa) => giuChu(goc.raw(khoa) as string, co(khoa) ? String(khac!.raw(khoa)) : null, l);
  moi.giu = (khoa, thamSo) => {
    const coHam = Object.values(thamSo ?? {}).some((v) => typeof v === "function");
    const chu = coHam ? goc.rich(khoa, thamSo) : goc(khoa, thamSo);
    if (!co(khoa)) return chu;
    // Có thẻ trong câu (đậm, liên kết, xuống dòng): vẽ đủ cả bản kia, vì chữ đậm rộng hơn chữ thường.
    if (coHam) return giuDoan(chu, khac!.rich(khoa, thamSo), l);
    return giuChu(chu, khac!(khoa, thamSo), l);
  };
  return moi;
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/** Tìm khoá ở `a` trước, không có thì ở `b`. */
export function hoacDich(a: Dich, b: Dich): Dich {
  const chon = (k: string) => (a.has(k) ? a : b);
  const f = ((k: string, v?: Record<string, string | number>) => chon(k)(k, v)) as Dich;
  return Object.assign(f, {
    has: (k: string) => a.has(k) || b.has(k), rawKia: (k: string) => chon(k).rawKia(k), chon: () => null, raw: (k: string) => chon(k).raw(k), long: f, o: (l: string) => ((k: string, v?: Record<string, string | number>) => chon(k).o(l)(k, v)) as never,
    giu: ((k, v) => chon(k).giu(k, v)) as Dich["giu"], giuRaw: (k: string) => chon(k).giuRaw(k),
    ghep: ((g) => a.ghep((ta, l) => { let ra = ""; b.ghep((tb, lb) => { if (lb === l) ra = g(Object.assign(((k, v) => (a.has(k) ? ta : tb)(k, v)) as Dich, { has: f.has, raw: f.raw }), l); return ""; }); return ra; })) as Dich["ghep"],
    doan: ((g) => a.doan((ta, l) => { let ra: ReactNode = null; b.doan((tb, lb) => { if (lb === l) ra = g(Object.assign(((k, v) => (a.has(k) ? ta : tb)(k, v)) as Dich, { has: f.has, raw: f.raw }), l); return null; }); return ra; })) as Dich["doan"],
  });
}
