/** NM6: ô ngày tự viết theo ngày/tháng/năm, vì ô ngày của trình duyệt viết theo ngôn ngữ của máy (máy tiếng Anh Mỹ hiện 12/30/2026). */
const hai = (n: number | string) => String(n).padStart(2, "0");

/** "2026-12-30" → "30/12/2026"; "2026-12-30T17:00" → "30/12/2026 17:00". */
export function vietNgay(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}:\d{2}))?/.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1]}${m[4] ? ` ${m[4]}` : ""}` : "";
}

/** Đọc chữ người dùng gõ. Trả về dạng máy chủ nhận, hoặc null khi chưa thành một ngày có thật. Nhận cả "30122026" và "2026-12-30". */
export function docNgay(chu: string, gio: boolean): string | null {
  const s = chu.trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?$/.exec(s);
  const vn = iso ? null : /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})(?:[ ,]+(\d{1,2})[:h](\d{2}))?$/.exec(s) ?? /^(\d{2})(\d{2})(\d{4})(?: ?(\d{2}):?(\d{2}))?$/.exec(s);
  const p = iso ?? vn;
  if (!p) return null;
  const [nam, thang, ngay] = iso ? [p[1], p[2], p[3]] : [p[3], p[2], p[1]];
  const d = new Date(Date.UTC(+nam, +thang - 1, +ngay));
  if (d.getUTCFullYear() !== +nam || d.getUTCMonth() !== +thang - 1 || d.getUTCDate() !== +ngay) return null;
  const ra = `${nam}-${hai(thang)}-${hai(ngay)}`;
  if (!gio) return ra;
  if (p[4] === undefined || +p[4] > 23 || +p[5] > 59) return null;
  return `${ra}T${hai(p[4])}:${p[5]}`;
}

/** Tự thêm dấu khi gõ xuôi, vì bàn phím số trên điện thoại không có dấu gạch chéo. */
export function themDau(chu: string, gio: boolean): string {
  if (/^\d{2}$/.test(chu) || /^\d{2}\/\d{2}$/.test(chu)) return `${chu}/`;
  if (gio && /^\d{2}\/\d{2}\/\d{4}$/.test(chu)) return `${chu} `;
  if (gio && /^\d{2}\/\d{2}\/\d{4} \d{2}$/.test(chu)) return `${chu}:`;
  return chu;
}
