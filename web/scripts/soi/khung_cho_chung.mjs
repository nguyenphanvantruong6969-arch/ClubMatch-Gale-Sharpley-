/** SK1: mở một cảnh của scripts/soi để rút hình (rut-khung-cho.mjs) hoặc đo khung chờ (so-khung-cho.mjs). Hai bên phải thấy cùng một trang. */
import { existsSync } from "node:fs";
import { join } from "node:path";

/** Cảnh soi cố ý dùng tên câu lạc bộ thật dài để thử tràn chữ. Khung chờ thì vẽ theo tên cỡ thường gặp. */
const TEN_DAI = "Câu lạc bộ Nghiên cứu khoa học[^.,:;()\\n]*?(?:Trung học|11 và 12|12)";
function tenThuong(mau) {
  const r = new RegExp(mau, "gi"), di = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = di.nextNode(); n; n = di.nextNode()) n.data = n.data.replace(r, "Nghiên cứu khoa học");
  for (const e of document.querySelectorAll("[data-en], [data-vi]")) for (const k of ["en", "vi"]) if (e.dataset[k]) e.dataset[k] = e.dataset[k].replace(r, "Nghiên cứu khoa học");
}

export async function moCanh(p, goc, tep) {
  await p.goto(`file://${join(goc, `${tep}_vi.html`)}`);
  // Phần tới sau (Suspense) do một script nhỏ của React ghép vào: đợi ghép xong, nếu không mỗi lần đo một khác.
  await p.waitForFunction(() => !document.querySelector('template[id^="B:"]'), null, { timeout: 5000 });
  await p.addStyleTag({ content: "*, *::before, *::after { animation: none !important; }" });
  await p.evaluate(tenThuong, TEN_DAI);
  await p.evaluate(() => document.fonts.ready);
}

/** Chromium có sẵn trên máy phiên đám mây, nếu không thì bản của Playwright. */
export function trinhDuyet() {
  const may = process.env.CHROMIUM ?? (existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined);
  return may ? { executablePath: may } : {};
}
