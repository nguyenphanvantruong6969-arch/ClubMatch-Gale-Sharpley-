#!/usr/bin/env node
// MD4a (thử nghiệm, KHÔNG phải tính năng): người dùng Neon Auth "bóng" đăng nhập bằng mã cá nhân có được không?
//
// Chỉ chạy với một NHÁNH THỬ của Neon (không bao giờ nhánh chính). Mọi giá trị lấy từ biến môi trường:
//   MD4A_AUTH_BASE   URL Neon Auth của nhánh thử   (…neonauth…/neondb/auth)
//   MD4A_REST_URL    URL Data API của nhánh thử    (…apirest…/neondb/rest/v1)
//   MD4A_ORIGIN      một origin Neon Auth tin cậy  (mặc định http://localhost:3000, nhánh thử cho phép localhost)
//   MD4A_SQL_EMAIL / MD4A_SQL_MA  (tùy chọn) người dùng bóng tạo bằng SQL + có membership sẵn, để kiểm RLS
//
// In ra: mã HTTP, claim của JWT (không in chữ ký, không in mã). Thoát 1 nếu một khẳng định chính sai.

import { randomBytes, randomUUID } from "node:crypto";

const AUTH = (process.env.MD4A_AUTH_BASE ?? "").replace(/\/+$/, "");
const REST = (process.env.MD4A_REST_URL ?? "").replace(/\/+$/, "");
const ORIGIN = process.env.MD4A_ORIGIN ?? "http://localhost:3000";
if (!AUTH.startsWith("https://") || !REST.startsWith("https://")) {
  console.error("Thiếu MD4A_AUTH_BASE / MD4A_REST_URL (https).");
  process.exit(2);
}

const CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const maNgauNhien = () => Array.from(randomBytes(16), (b) => CROCKFORD[b & 31]).join("");

let sai = 0;
function khang(ten, dk, chiTiet = "") {
  console.log(`${dk ? "ĐẠT " : "SAI "} ${ten}${chiTiet ? ` — ${chiTiet}` : ""}`);
  if (!dk) sai++;
}

/** Gom Set-Cookie thành header Cookie (chỉ tên=giá trị). */
const cookieTu = (res) =>
  res.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");

async function goi(path, body, cookie) {
  const t0 = performance.now();
  const res = await fetch(`${AUTH}${path}`, {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json", Origin: ORIGIN, ...(cookie ? { Cookie: cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const ms = Math.round(performance.now() - t0);
  let json = null;
  try {
    json = await res.json();
  } catch {
    /* thân rỗng */
  }
  return { res, json, ms };
}

const claims = (jwt) => JSON.parse(Buffer.from(jwt.split(".")[1], "base64url").toString("utf8"));
const header = (jwt) => JSON.parse(Buffer.from(jwt.split(".")[0], "base64url").toString("utf8"));

async function dangNhap(email, ma) {
  const r = await goi("/sign-in/email", { email, password: ma });
  return { ...r, cookie: cookieTu(r.res) };
}

async function layJwt(cookie) {
  const r = await goi("/token", null, cookie);
  return typeof r.json?.token === "string" ? r.json.token : null;
}

async function rest(path, jwt, init = {}) {
  const res = await fetch(`${REST}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${jwt}`, "Content-Type": "application/json", ...(init.headers ?? {}) },
  });
  let json = null;
  try {
    json = await res.json();
  } catch {
    /* rỗng */
  }
  return { status: res.status, json };
}

// ---- 1. Tạo người dùng bóng qua API đăng ký email/mật khẩu (đường MD3 sẽ dùng) ----
const uid1 = randomUUID();
const email1 = `${uid1}@ma.clubmatch.invalid`;
const ma1 = maNgauNhien();
const dk = await goi("/sign-up/email", { email: email1, password: ma1, name: "Hoc sinh bong (API)" });
khang("1. đăng ký email tổng hợp .invalid", dk.res.ok, `HTTP ${dk.res.status}, ${dk.ms} ms`);
if (!dk.res.ok) console.log("   thân:", JSON.stringify(dk.json));
const user1 = dk.json?.user ?? null;
console.log("   user.id =", user1?.id, "emailVerified =", user1?.emailVerified);

// ---- 2. Đăng nhập email + mật khẩu (= mã) KHÔNG xác minh email ----
const dn = await dangNhap(email1, ma1);
khang("2. đăng nhập bằng mã, chưa xác minh email", dn.res.ok && dn.cookie.includes("session_token"), `HTTP ${dn.res.status}, ${dn.ms} ms`);
console.log("   tên cookie:", dn.cookie.split("; ").map((c) => c.split("=")[0]).join(", "));

// ---- 3. Đổi cookie lấy JWT (cách token.ts đang làm) ----
const jwt1 = dn.cookie ? await layJwt(dn.cookie) : null;
khang("3. /token trả JWT", !!jwt1);
if (jwt1) {
  const c = claims(jwt1);
  console.log("   header:", JSON.stringify(header(jwt1)));
  console.log("   claims:", JSON.stringify({ ...c, email: c.email }));
  khang("3b. sub = user.id", c.sub === user1?.id);
  khang("3c. role = authenticated", c.role === "authenticated", String(c.role));
}

// ---- 4. Mã sai bị từ chối ----
const sai1 = await dangNhap(email1, maNgauNhien());
khang("4. mã sai bị từ chối", !sai1.res.ok, `HTTP ${sai1.res.status}`);

// ---- 5. Data API chấp nhận JWT của người dùng bóng (không 401) ----
if (jwt1) {
  const pa = await rest("/rpc/is_platform_admin", jwt1, { method: "POST", body: "{}" });
  khang("5. Data API nhận JWT: rpc is_platform_admin", pa.status === 200 && pa.json === false, `HTTP ${pa.status} → ${JSON.stringify(pa.json)}`);
  const mem = await rest("/membership?select=user_id,role", jwt1);
  khang("5b. RLS: người mới không thấy membership nào", mem.status === 200 && Array.isArray(mem.json) && mem.json.length === 0, `HTTP ${mem.status} → ${JSON.stringify(mem.json)}`);
}

// ---- 6. Người dùng bóng tạo bằng SQL (băm scrypt kiểu Better Auth) + membership có sẵn → RLS đúng người ----
const email2 = process.env.MD4A_SQL_EMAIL;
const ma2 = process.env.MD4A_SQL_MA;
if (email2 && ma2) {
  const dn2 = await dangNhap(email2, ma2);
  khang("6. đăng nhập người dùng có mật khẩu đặt bằng SQL", dn2.res.ok, `HTTP ${dn2.res.status}, ${dn2.ms} ms`);
  const jwt2 = dn2.res.ok ? await layJwt(dn2.cookie) : null;
  if (jwt2) {
    const sub = claims(jwt2).sub;
    const mem = await rest("/membership?select=user_id,role,status,class_name", jwt2);
    const dong = Array.isArray(mem.json) ? mem.json : [];
    khang(
      "6b. app.uid() = sub: thấy đúng 1 membership của chính mình",
      mem.status === 200 && dong.length === 1 && dong[0].user_id === sub,
      `HTTP ${mem.status} → ${JSON.stringify(dong)}`,
    );
    const org = await rest("/organization?select=slug", jwt2);
    console.log("   organization thấy được:", org.status, JSON.stringify(org.json));
  }
} else {
  console.log("(bỏ qua bước 6: không có MD4A_SQL_EMAIL/MD4A_SQL_MA)");
}

// ---- 7. Độ trễ đăng nhập (scrypt phía Neon Auth) ----
const lan = [];
for (let i = 0; i < 5; i++) lan.push((await dangNhap(email1, ma1)).ms);
lan.sort((a, b) => a - b);
console.log(`7. độ trễ đăng nhập 5 lần (ms, từ máy chạy CI): ${lan.join(", ")}; trung vị ${lan[2]}`);

// ---- 8. Đăng ký trùng email bị từ chối (chống chiếm email tổng hợp) ----
const trung = await goi("/sign-up/email", { email: email1, password: maNgauNhien(), name: "x" });
khang("8. đăng ký lại cùng email bị từ chối", !trung.res.ok, `HTTP ${trung.res.status}`);

console.log(sai === 0 ? "\nKẾT LUẬN: mọi khẳng định ĐẠT" : `\nKẾT LUẬN: ${sai} khẳng định SAI`);
process.exit(sai === 0 ? 0 : 1);
