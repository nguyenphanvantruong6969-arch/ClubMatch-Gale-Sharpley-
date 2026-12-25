// GL6: 50 học sinh mở trang đăng ký rồi nộp phiếu, trên `next start` THẬT. Dữ liệu MÔ PHỎNG.
//   bash scripts/tai/chay.sh            (dựng Postgres + PostgREST, build rồi đo)
// Mỗi em: GET trang đăng ký, rồi gọi đúng server action `luuDangKy` mà nút Nộp gọi.
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { moMay } from "./may.mjs";

const WEB = fileURLToPath(new URL("../..", import.meta.url));
const CONG = 3200, GOC = `http://localhost:${CONG}`;
const TERM = "00000000-0000-4000-9000-000000000002";
const id = (nhom, i) => `00000000-0000-4000-9000-0000000${nhom}${String(i).padStart(2, "0")}`;
const SO = Number(process.env.SO_HS ?? 50);
const TRONG_GIAY = Number(process.env.TRONG_GIAY ?? 60);
const TRE = Number(process.env.TRE_MS ?? 0);

const may = await moMay({ postgrest: process.env.POSTGREST ?? "http://127.0.0.1:55433", tre: TRE });
const app = spawn(process.execPath, [join(WEB, "node_modules/next/dist/bin/next"), "start", "-p", String(CONG)], { cwd: WEB, env: { ...process.env, ...may.env } });
let nhatKy = "";
for (const o of [app.stdout, app.stderr]) o.on("data", (d) => { nhatKy += d; });

const ds = JSON.parse(readFileSync(join(WEB, ".next/server/server-reference-manifest.json"), "utf8"));
const ma = Object.entries(ds.node).find(([, v]) => v.exportedName === "luuDangKy")?.[0];
if (!ma) throw new Error("không thấy server action luuDangKy trong bản dựng");

const cookie = (n) => `__Secure-neon-auth.session_token=${n}`;
const phieu = (n) => [1, 2].map((d) => {
  const clubs = [];
  for (let c = 1; c <= 20; c++) if (1 + (c % 2) === d) clubs.push(id("002", c));
  const bon = clubs.map((c, i) => [c, (i * 7 + n) % clubs.length]).sort((a, b) => a[1] - b[1]).slice(0, 4).map((x) => x[0]);
  return { day_id: id("001", d), clubs: bon, medals: {}, is_default: true };
});

async function moTrang(n) {
  const t = performance.now();
  const r = await fetch(`${GOC}/s/tai`, { headers: { cookie: cookie(n) }, redirect: "manual" });
  const chu = await r.text();
  return { ms: performance.now() - t, ok: r.status === 200 && chu.includes("CLB 3"), ghi: `mã ${r.status}` };
}
async function nop(n) {
  const t = performance.now();
  const r = await fetch(`${GOC}/s/tai`, {
    method: "POST", redirect: "manual",
    headers: { cookie: cookie(n), "next-action": ma, "content-type": "text/plain;charset=UTF-8", accept: "text/x-component", origin: GOC },
    body: JSON.stringify([TERM, phieu(n), true]),
  });
  const chu = await r.text();
  return { ms: performance.now() - t, ok: r.status === 200 && chu.includes('"status":"submitted"'), ghi: `mã ${r.status} ${chu.slice(0, 300)}` };
}

const phanVi = (xs, p) => xs[Math.min(xs.length - 1, Math.ceil((p / 100) * xs.length) - 1)];
function tom(ten, kq) {
  const ms = kq.map((k) => k.ms).sort((a, b) => a - b);
  const loi = kq.filter((k) => !k.ok);
  console.log(`${ten}: n=${kq.length} lỗi=${loi.length} p50=${Math.round(phanVi(ms, 50))}ms p95=${Math.round(phanVi(ms, 95))}ms lớn nhất=${Math.round(ms.at(-1))}ms`);
  if (loi.length) console.log("  lỗi đầu tiên:", loi[0].ghi);
}

try {
  for (let i = 0; i < 60; i++) { try { await fetch(`${GOC}/robots.txt`); break; } catch { await new Promise((r) => setTimeout(r, 500)); } }
  await moTrang(801 - 1); // làm nóng bằng một em đã nộp
  const truoc = may.dem.rest;
  await moTrang(100);
  const motTrang = may.dem.rest - truoc;
  console.log(`Data API cho một lần mở trang: ${motTrang} lời gọi; độ trễ cộng thêm mỗi lời gọi: ${TRE} ms`);

  // Đều trong TRONG_GIAY giây: mỗi em mở trang rồi nộp.
  const kq = await Promise.all(Array.from({ length: SO }, async (_, i) => {
    await new Promise((r) => setTimeout(r, (i * TRONG_GIAY * 1000) / SO));
    return [await moTrang(i + 1), await nop(i + 1)];
  }));
  tom(`Mở trang (${SO} em trong ${TRONG_GIAY}s)`, kq.map((k) => k[0]));
  tom(`Nộp phiếu (${SO} em trong ${TRONG_GIAY}s)`, kq.map((k) => k[1]));
  // Xấu nhất: cả SO em bấm cùng một lúc.
  tom(`Mở trang (${SO} em cùng lúc)`, await Promise.all(Array.from({ length: SO }, (_, i) => moTrang(i + 1))));
  tom(`Nộp phiếu (${SO} em cùng lúc)`, await Promise.all(Array.from({ length: SO }, (_, i) => nop(i + 1))));
  const loiMayChu = nhatKy.split("\n").filter((d) => d.includes("⨯"));
  console.log(`Lỗi máy chủ trong nhật ký Next: ${loiMayChu.length}`, loiMayChu.slice(0, 3));
} finally {
  app.kill();
  may.dong();
}
