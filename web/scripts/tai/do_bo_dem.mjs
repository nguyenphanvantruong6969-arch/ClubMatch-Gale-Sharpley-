// QM1-a: bộ đếm chỗ khi nhiều học sinh cùng mở phiếu, trên `next start` THẬT. Dữ liệu MÔ PHỎNG.
//   KICH_BAN=do_bo_dem bash scripts/tai/chay.sh
// N em hỏi mỗi CHU_KY giây thì máy chủ nhận đều N / CHU_KY yêu cầu mỗi giây: bắn đúng nhịp đó trong GIAY giây.
import { spawn } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { cpus } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { moMay } from "./may.mjs";

const WEB = fileURLToPath(new URL("../..", import.meta.url));
const CONG = 3200, GOC = `http://localhost:${CONG}`;
const DUONG = `${GOC}/api/dang-ky/00000000-0000-4000-9000-000000000002/cho`;
const SO_EM = (process.env.SO_EM ?? "50,200,800").split(",").map(Number);
const CHU_KY = (process.env.CHU_KY ?? "30,15").split(",").map(Number);
const GIAY = Number(process.env.GIAY ?? 45);
const TRE = Number(process.env.TRE_MS ?? 0);

const may = await moMay({ postgrest: process.env.POSTGREST ?? "http://127.0.0.1:55433", tre: TRE });
const app = spawn(process.execPath, [join(WEB, "node_modules/next/dist/bin/next"), "start", "-p", String(CONG)], { cwd: WEB, env: { ...process.env, ...may.env } });
app.stdout.resume();
app.stderr.resume();

async function hoi(n) {
  const t = performance.now();
  try {
    const r = await fetch(DUONG, { headers: { cookie: `__Secure-neon-auth.session_token=${n}` }, signal: AbortSignal.timeout(30_000) });
    const b = await r.json();
    return { ms: performance.now() - t, ok: r.status === 200 && b.ok === true && b.data.length === 20, ghi: `mã ${r.status} ${JSON.stringify(b).slice(0, 200)}` };
  } catch (e) {
    return { ms: performance.now() - t, ok: false, ghi: String(e) };
  }
}

/** Giây CPU mà mọi tiến trình Postgres đã dùng (Linux, /proc; 100 tích mỗi giây). */
function cpuPostgres() {
  let tich = 0;
  for (const p of readdirSync("/proc")) {
    if (!/^\d+$/.test(p)) continue;
    try {
      const s = readFileSync(`/proc/${p}/stat`, "utf8");
      if (!s.includes("(postgres)")) continue;
      const f = s.slice(s.lastIndexOf(")") + 2).split(" ");
      tich += Number(f[11]) + Number(f[12]);
    } catch { /* tiến trình vừa thoát */ }
  }
  return tich / 100;
}

const phanVi = (xs, p) => xs[Math.min(xs.length - 1, Math.ceil((p / 100) * xs.length) - 1)];

try {
  for (let i = 0; i < 60; i++) { try { await fetch(`${GOC}/robots.txt`); break; } catch { await new Promise((r) => setTimeout(r, 500)); } }
  for (let i = 1; i <= 20; i++) await hoi(i); // làm nóng
  const truoc = may.dem.rest;
  const thu = await hoi(1);
  if (!thu.ok) throw new Error(`bộ đếm không trả đúng: ${thu.ghi}`);
  console.log(`Máy đo ${cpus().length} nhân. Data API cho một lần hỏi: ${may.dem.rest - truoc} lời gọi; độ trễ cộng thêm: ${TRE} ms`);
  console.log("| Số em | Chu kỳ | Yêu cầu/giây | Lỗi | p50 | p95 | p99 | Nhân CSDL bận |");
  console.log("|---|---|---|---|---|---|---|---|");
  for (const chuKy of CHU_KY) {
    for (const so of SO_EM) {
      const nhip = so / chuKy, tong = Math.round(nhip * GIAY);
      const cpu0 = cpuPostgres(), t0 = performance.now();
      const kq = await Promise.all(Array.from({ length: tong }, async (_, i) => {
        await new Promise((r) => setTimeout(r, (i * 1000) / nhip));
        return hoi(1 + (i % so));
      }));
      const nhan = (cpuPostgres() - cpu0) / ((performance.now() - t0) / 1000);
      const ms = kq.map((k) => k.ms).sort((a, b) => a - b);
      const loi = kq.filter((k) => !k.ok);
      console.log(`| ${so} | ${chuKy} s | ${nhip.toFixed(1)} | ${loi.length}/${tong} | ${Math.round(phanVi(ms, 50))} ms | ${Math.round(phanVi(ms, 95))} ms | ${Math.round(phanVi(ms, 99))} ms | ${nhan.toFixed(2)} |`);
      if (loi.length) console.log("  lỗi đầu tiên:", loi[0].ghi);
    }
  }
} finally {
  app.kill();
  may.dong();
}
