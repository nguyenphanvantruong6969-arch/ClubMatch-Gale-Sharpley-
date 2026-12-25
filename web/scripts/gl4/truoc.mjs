// GL4: nạp trước `next start` (NODE_OPTIONS=--import). Trên Vercel, `req.url` của route /api/hoc-ky/[term]/so-nhap mang đúng
// tên miền công khai nên gọi được hàm Python cùng triển khai; `next start` cục bộ lại đưa http://localhost:3000. Đổi đúng lời gọi đó.
const goc = globalThis.fetch;
globalThis.fetch = (vao, ...con) => {
  const u = vao instanceof URL ? vao.href : typeof vao === "string" ? vao : null;
  return u && /^https?:\/\/localhost:3000\/api\/so_nhap\//.test(u)
    ? goc(u.replace(/^https?:\/\/localhost:3000/, "https://clubmatch.gl4.test"), ...con)
    : goc(vao, ...con);
};
