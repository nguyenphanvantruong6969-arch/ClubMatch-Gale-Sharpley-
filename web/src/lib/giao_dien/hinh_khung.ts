/**
 * SK1: đọc hình khung chờ do scripts/rut-khung-cho.mjs rút từ trang thật (hinh_trang.ts).
 * Một nút: thẻ.lớp.lớp{style}'số chữ'~rộngxcao(con+con)*lần. Rộng và cao tính bằng rem, bỏ trống rộng là hết chỗ chứa. `@` là thanh mục thật; nút chỉ có 'số chữ' là chữ đứng trần, 'số chữ!' là chữ không xuống dòng.
 */
export type Nut = { the: string; lop: string; kieu?: Record<string, string>; chu?: number; motDong?: boolean; con: Nut[] };

const NUT = /([a-z][\w-]*|@)?((?:\.[\w-]+)*)(?:\{([^{}]*)\})?(?:'(\d+)(!?)')?(?:~([\d.]*)x([\d.]+))?/y;

const docKieu = (s: string) => Object.fromEntries(s.split(";").map((x) => { const i = x.indexOf(":"); return [x.slice(0, i).replace(/-([a-z])/g, (_, c: string) => c.toUpperCase()), x.slice(i + 1)]; }));

export function docHinh(s: string): Nut {
  let i = 0;
  const loi = () => new Error(`hình khung chờ sai ở ${i}: ${s.slice(i, i + 20)}`);
  const day = (): Nut[] => {
    const ra: Nut[] = [];
    for (;;) {
      NUT.lastIndex = i;
      const m = NUT.exec(s);
      if (!m || !m[0]) throw loi();
      i = NUT.lastIndex;
      const n: Nut = { the: m[1] ?? "", lop: m[2].slice(1).replaceAll(".", " "), con: [] };
      if (m[3]) n.kieu = docKieu(m[3]);
      if (m[4]) { n.chu = Number(m[4]); if (m[5]) n.motDong = true; }
      if (m[7]) n.kieu = { ...n.kieu, inlineSize: m[6] ? `min(${m[6]}rem, 100vw - 2 * var(--s-md))` : "100%", blockSize: `${m[7]}rem` };
      if (s[i] === "(") { i++; n.con = day(); if (s[i++] !== ")") throw loi(); }
      const lan = /^\*(\d+)/.exec(s.slice(i, i + 4));
      if (lan) i += lan[0].length;
      for (let k = Number(lan?.[1] ?? 1); k > 0; k--) ra.push(n);
      if (s[i] !== "+") return ra;
      i++;
    }
  };
  const [goc] = day();
  if (i !== s.length) throw loi();
  return goc;
}

const MAU = "thong bao truong hoc sinh tham gia cau lac bo ";
/** Chữ giả đủ `n` ký tự: vẽ trong suốt để vạch dài và xuống dòng như câu thật. */
export const chuGia = (n: number) => MAU.repeat(Math.ceil(n / MAU.length)).slice(0, n).trim() || "n";
/** Nút này hoặc con của nó là phần thật (tên trang, thanh mục)? */
export const coThat = (n: Nut): boolean => n.the === "@" || n.the === "h1" || n.con.some(coThat);
