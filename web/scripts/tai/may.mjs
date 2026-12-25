// GL6: máy đứng thay Neon Auth và Data API cho đo tải. Data API là PostgREST THẬT trên Postgres cục bộ (RLS, hàm SQL thật);
// chỉ phần đăng nhập là giả: cookie phiên `<số học sinh>` đổi thành JWT HS256 mà PostgREST kiểm chữ ký.
// `TRE_MS` cộng độ trễ vào mỗi lời gọi Data API để gần với Vercel tới Neon hơn.
import { execFileSync } from "node:child_process";
import { createHmac } from "node:crypto";
import { mkdtempSync, readFileSync } from "node:fs";
import http from "node:http";
import https from "node:https";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const BI_MAT = "bi-mat-jwt-chi-dung-khi-do-tai-0123456789";
export const uid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
export function jwt(n) {
  const than = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: uid(n), email: `u${n}@tai.test`, role: "authenticated", exp: Math.floor(Date.now() / 1000) + 900 })}`;
  return `${than}.${createHmac("sha256", BI_MAT).update(than).digest("base64url")}`;
}

export async function moMay({ postgrest, tre = 0 }) {
  const thu = mkdtempSync(join(tmpdir(), "tai-"));
  const [khoa, chung] = [join(thu, "khoa.pem"), join(thu, "chung.pem")];
  execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "2", "-subj", "/CN=localhost", "-addext", "subjectAltName=DNS:localhost", "-keyout", khoa, "-out", chung], { stdio: "ignore" });
  const agent = new http.Agent({ keepAlive: true });
  const dich = new URL(postgrest);
  const dem = { rest: 0 };
  const may = https.createServer({ key: readFileSync(khoa), cert: readFileSync(chung) }, async (req, res) => {
    const url = new URL(req.url, "https://localhost");
    if (url.pathname.includes("/auth/")) {
      const n = /neon-auth\.session_token=(\d+)/.exec(req.headers.cookie ?? "")?.[1];
      const tra = (v, ma = 200) => res.writeHead(ma, { "Content-Type": "application/json" }).end(JSON.stringify(v));
      if (n === undefined) return tra(null, 401);
      if (url.pathname.endsWith("/token")) return tra({ token: jwt(Number(n)) });
      const het = new Date(Date.now() + 86_400_000).toISOString();
      return tra({ session: { id: uid(n), userId: uid(n), token: n, expiresAt: het }, user: { id: uid(n), email: `u${n}@tai.test`, name: "Mô phỏng" } });
    }
    dem.rest++;
    if (process.env.GHI_GOI) { const t = performance.now(); res.on("finish", () => console.log(`goi ${(performance.now() - t).toFixed(1)}ms ${req.method} ${url.pathname.slice(15)} ${url.search.slice(0, 90)}`)); }
    if (tre) await new Promise((r) => setTimeout(r, tre));
    // Máy đích CỐ ĐỊNH là PostgREST cục bộ; từ yêu cầu chỉ lấy tên bảng hoặc hàm (không để đường dẫn `//máy-khác` đổi đích).
    const ten = /^\/neondb\/rest\/v1\/((?:rpc\/)?[a-z0-9_]+)$/.exec(url.pathname)?.[1];
    if (!ten) return res.writeHead(404).end();
    const qua = http.request({ hostname: dich.hostname, port: dich.port, path: `/${ten}${url.search}`, method: req.method, headers: { ...req.headers, host: dich.host }, agent }, (r) => {
      res.writeHead(r.statusCode, r.headers);
      r.pipe(res);
    });
    qua.on("error", () => res.writeHead(502).end());
    req.pipe(qua);
  });
  await new Promise((r) => may.listen(0, "127.0.0.1", r));
  const goc = `https://localhost:${may.address().port}/neondb`;
  return {
    dem,
    dong: () => { may.closeAllConnections(); may.close(); agent.destroy(); },
    env: { NEON_AUTH_BASE_URL: `${goc}/auth`, NEON_AUTH_COOKIE_SECRET: "khoa-gia-chi-dung-khi-do-tai-0123456789", NEON_DATA_API_URL: `${goc}/rest/v1`, NODE_EXTRA_CA_CERTS: chung },
  };
}
