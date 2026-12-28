// Thử quá sức: dựng máy giả + `next start` như do_tai.mjs rồi cho Locust tăng dần số người. CHỈ máy cục bộ.
//   pip install -r scripts/tai/requirements-locust.txt
//   KICH_BAN=do_locust bash scripts/tai/chay.sh     (BAC=50,100,200 GIAY=60 LOCUST=đường/dẫn/locust)
import { execFile, spawn } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { moMay } from "./may.mjs";

const WEB = fileURLToPath(new URL("../..", import.meta.url));
const CONG = 3200, GOC = `http://localhost:${CONG}`;
const BAC = (process.env.BAC ?? "25,50,100,200,400,800").split(",").map(Number);
const GIAY = Number(process.env.GIAY ?? 60);

const may = await moMay({ postgrest: process.env.POSTGREST ?? "http://127.0.0.1:55433", tre: Number(process.env.TRE_MS ?? 0) });
const app = spawn(process.execPath, [join(WEB, "node_modules/next/dist/bin/next"), "start", "-p", String(CONG)], { cwd: WEB, env: { ...process.env, ...may.env } });
app.stdout.resume();
app.stderr.resume();

const ds = JSON.parse(readFileSync(join(WEB, ".next/server/server-reference-manifest.json"), "utf8"));
const ma = Object.entries(ds.node).find(([, v]) => v.exportedName === "luuDangKy")?.[0];
if (!ma) throw new Error("không thấy server action luuDangKy trong bản dựng");

const ra = mkdtempSync(join(tmpdir(), "locust-"));
try {
  for (let i = 0; i < 60; i++) { try { await fetch(`${GOC}/robots.txt`); break; } catch { await new Promise((r) => setTimeout(r, 500)); } }
  console.log("| Người cùng dùng | Yêu cầu/giây | Lỗi | p50 | p95 mở trang | p95 nộp | p95 hỏi chỗ |");
  console.log("|---|---|---|---|---|---|---|");
  for (const so of BAC) {
    const goc = join(ra, `bac${so}`);
    await promisify(execFile)(process.env.LOCUST ?? "locust", ["-f", join(WEB, "scripts/tai/locustfile.py"), "--headless",
      "-u", String(so), "-r", String(Math.max(1, Math.ceil(so / 10))), "-t", `${GIAY}s`, "--stop-timeout", "30",
      "--host", GOC, "--csv", goc, "--only-summary", "--exit-code-on-error", "0"],
    { env: { ...process.env, MA_HANH_DONG: ma }, maxBuffer: 64 * 1024 * 1024 });
    const [dau, ...dong] = readFileSync(`${goc}_stats.csv`, "utf8").trim().split("\n").map((d) => d.split(","));
    const lay = (ten, cot) => dong.find((d) => d[dau.indexOf("Name")] === ten)?.[dau.indexOf(cot)] ?? "?";
    console.log(`| ${so} | ${Number(lay("Aggregated", "Requests/s")).toFixed(1)} | ${lay("Aggregated", "Failure Count")}/${lay("Aggregated", "Request Count")} | ${lay("Aggregated", "50%")} ms | ${lay("mo trang", "95%")} ms | ${lay("nop phieu", "95%")} ms | ${lay("hoi so cho", "95%")} ms |`);
    if (Number(lay("Aggregated", "Failure Count")) > 0) console.log(readFileSync(`${goc}_failures.csv`, "utf8").split("\n").slice(0, 4).join("\n"));
  }
} finally {
  app.kill();
  may.dong();
}
