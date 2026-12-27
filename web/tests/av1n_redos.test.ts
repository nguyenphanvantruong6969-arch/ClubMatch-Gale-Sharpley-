// AV1 (ASVS 1.3.12): mọi biểu thức chính quy của web (mã TS, Python, SQL) không được lùi quay theo cấp số nhân hay bậc cao.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { checkSync } from "recheck";
import { describe, expect, it } from "vitest";

const tep = (d: string, duoi: RegExp): string[] => readdirSync(d, { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? (e.name === "_dong_co" ? [] : tep(join(d, e.name), duoi)) : duoi.test(e.name) ? [join(d, e.name)] : []));

type Mau = { noi: string; mau: string; co: string };

function mauTs(p: string): Mau[] {
  const ra: Mau[] = [];
  const goc = ts.createSourceFile(p, readFileSync(p, "utf8"), ts.ScriptTarget.Latest, true);
  const duyet = (n: ts.Node) => {
    if (n.kind === ts.SyntaxKind.RegularExpressionLiteral) {
      const s = (n as ts.LiteralExpression).text;
      const i = s.lastIndexOf("/");
      ra.push({ noi: p, mau: s.slice(1, i), co: s.slice(i + 1) });
    }
    ts.forEachChild(n, duyet);
  };
  duyet(goc);
  return ra;
}
/** Chuỗi mẫu trong `re.xxx(r"...")` của Python và `~ '...'`, `regexp_*(x, '...')` của SQL. */
const theoMau = (p: string, tim: RegExp): Mau[] =>
  // `re.match` và `re.fullmatch` luôn neo ở đầu chuỗi, nên mẫu kiểm cũng neo.
  [...readFileSync(p, "utf8").matchAll(tim)].map((m) => ({ noi: p, mau: /re\.(full)?match/.test(m[0]) ? `^(?:${m[2]})` : m[2], co: "" }));

const GOC = "..";
const PY = [...tep("api", /\.py$/), ...["rbda_priority_pipeline", "phuong_an_xep", "fa_bien_ban", "ma_tra_cuu", "tai_khoan", "api_dang_ky", "api_xuat"]
  .map((m) => join(GOC, `${m}.py`))];

const MAU: Mau[] = [
  ...tep("src", /\.tsx?$/).flatMap(mauTs),
  ...PY.flatMap((p) => theoMau(p, /re\.(?:compile|match|search|fullmatch|sub|findall|split|finditer)\(\s*r?(["'])((?:\\.|(?!\1).)*)\1/g)),
  ...tep("neon/migrations", /\.sql$/).flatMap((p) => theoMau(p, /(?:!?~\*?\s*|regexp_(?:replace|matches|split_to_table|split_to_array|like)\([^,'()]+,\s*)(')((?:''|[^'])*)'/g)),
];

/** Mẫu bậc đa thức (không phải cấp số nhân) được giữ vì đầu vào đã bị chặn độ dài hoặc không do người dùng nhập. */
const CHAN_DAU_VAO: Record<string, string> = {
  "\\/+$": "địa chỉ trang do cấu hình đặt",
  "^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$": "normalizeEmail chặn 254 ký tự trước",
  "^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$": "kiemDanhSach chặn 254 ký tự trước",
  "^[^\\s@<>\"]+@[^\\s@<>\"]+\\.[^\\s@<>\"]+$": "email người nhận chặn 254 ký tự; địa chỉ gửi do cấu hình",
  "[\\s,.:;]+$": "chuỗi đã cắt còn tối đa vài trăm ký tự",
  "^'+|'+$": "tên trang tính đã cắt 200 ký tự",
};

describe("AV1: không biểu thức chính quy nào lùi quay bùng nổ (ASVS 1.3.12)", () => {
  it("đủ ba loại mã được quét", () => {
    for (const d of ["src", "neon/migrations", ".py"]) expect(MAU.some((m) => m.noi.includes(d)), d).toBe(true);
  });

  it("recheck: mọi mẫu đều an toàn (tuyến tính hoặc không tìm được chuỗi tấn công)", () => {
    const xau: string[] = [];
    const thay = new Set<string>();
    for (const m of MAU) {
      const khoa = `${m.mau}/${m.co}`;
      if (thay.has(khoa)) continue;
      thay.add(khoa);
      const r = checkSync(m.mau.replaceAll("(?P<", "(?<"), m.co.replace(/[^imsuy]/g, ""), { timeout: 20_000 });
      if (r.status === "vulnerable" && !(r.complexity.type === "polynomial" && m.mau in CHAN_DAU_VAO)) xau.push(`${m.noi}: /${khoa} ${r.complexity.type}`);
      else if (r.status === "unknown") xau.push(`${m.noi}: /${khoa} chưa kết luận: ${r.error.kind}`);
    }
    expect(xau).toEqual([]);
  }, 600_000);
});
