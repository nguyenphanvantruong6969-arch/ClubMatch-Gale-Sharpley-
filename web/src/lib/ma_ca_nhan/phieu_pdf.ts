import "server-only";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import QRCode from "qrcode";
import type { Phieu } from "./phat";

/**
 * MD3: PDF phiếu mã đăng nhập theo lớp, tạo hoàn toàn trong bộ nhớ (không Blob, không tệp tạm, không nhật ký).
 * A4, 8 phiếu mỗi trang (2 × 4), đường cắt nét đứt; mỗi lớp bắt đầu trang mới. QR vẽ bằng hình vector (không ảnh) để
 * 800 phiếu vẫn nhanh và nét khi in.
 */
export interface NhanPhieu {
  tieuDe: string;          // "Mã đăng nhập ClubMatch"
  lop: string;             // "Lớp"
  maHs: string;            // "Mã HS"
  giaoVien: string;        // "Giáo viên"
  khongLop: string;        // "Chưa có lớp"
  huongDan: string;        // "Vào {url}, gõ mã hoặc quét QR."
  giuKin: string;          // "Giữ kín mã này. Mất mã: báo thầy cô quản trị để cấp lại."
  trang: string;           // "Trang {n}"
}

export interface TuyChonPdf {
  tenTruong: string;
  /** Đường vào, không có mã, vd. https://clubmatch…/vao. Mã nằm sau `#ma=` nên không bao giờ tới máy chủ qua URL. */
  urlVao: string;
  nhan: NhanPhieu;
  phongThuong: Uint8Array;
  phongDam: Uint8Array;
}

const A4: [number, number] = [595.28, 841.89];
const LE = 24;
const COT = 2;
const HANG = 4;
const MUC = rgb(0.11, 0.11, 0.13);
const NHAT = rgb(0.42, 0.42, 0.45);

/** Mỗi hàng module tối gom thành dải ngang: ít lệnh vẽ hơn nhiều so với từng ô. */
export function duongQr(noiDung: string): { canh: number; path: string } {
  const qr = QRCode.create(noiDung, { errorCorrectionLevel: "M" });
  const n = qr.modules.size;
  const d = qr.modules.data;
  let path = "";
  for (let y = 0; y < n; y++) {
    let x = 0;
    while (x < n) {
      if (!d[y * n + x]) { x++; continue; }
      const dau = x;
      while (x < n && d[y * n + x]) x++;
      path += `M${dau} ${y}h${x - dau}v1h${dau - x}z`;
    }
  }
  return { canh: n, path };
}

/** Cắt chữ cho vừa bề rộng (thêm "…"). */
function vua(f: PDFFont, tho: string, co: number, rong: number): string {
  // AV1 (ASVS 1.3.3): một ô là một dòng; ký tự điều khiển trong tên không được vào PDF.
  const s = tho.replace(/[\u0000-\u001f\u007f]+/g, " ");
  if (f.widthOfTextAtSize(s, co) <= rong) return s;
  let t = s;
  while (t.length > 1 && f.widthOfTextAtSize(t + "…", co) > rong) t = t.slice(0, -1);
  return t + "…";
}

function netDut(page: PDFPage, x: number, y: number, w: number, h: number) {
  const opts = { thickness: 0.5, color: NHAT, dashArray: [3, 3] };
  page.drawLine({ start: { x, y }, end: { x: x + w, y }, ...opts });
  page.drawLine({ start: { x, y: y + h }, end: { x: x + w, y: y + h }, ...opts });
  page.drawLine({ start: { x, y }, end: { x, y: y + h }, ...opts });
  page.drawLine({ start: { x: x + w, y }, end: { x: x + w, y: y + h }, ...opts });
}

/** Nhóm theo lớp (giáo viên một nhóm riêng), giữ thứ tự đã xếp. */
export function nhomTheoLop(p: Phieu[], nhan: Pick<NhanPhieu, "giaoVien" | "khongLop">): Array<{ ten: string; phieu: Phieu[] }> {
  const nhom: Array<{ ten: string; phieu: Phieu[] }> = [];
  for (const x of p) {
    const ten = x.vai === "teacher" ? nhan.giaoVien : x.lop ?? nhan.khongLop;
    const cuoi = nhom[nhom.length - 1];
    if (cuoi && cuoi.ten === ten) cuoi.phieu.push(x);
    else nhom.push({ ten, phieu: [x] });
  }
  return nhom;
}

export async function taoPhieuPdf(phieu: Phieu[], o: TuyChonPdf): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  doc.setTitle(`${o.nhan.tieuDe} — ${o.tenTruong}`);
  doc.setProducer("ClubMatch");
  doc.setCreator("ClubMatch");
  const thuong = await doc.embedFont(o.phongThuong, { subset: true });
  const dam = await doc.embedFont(o.phongDam, { subset: true });
  const W = (A4[0] - 2 * LE) / COT;
  const H = (A4[1] - 2 * LE - 18) / HANG;
  const huongDan = o.nhan.huongDan.replace("{url}", o.urlVao.replace(/^https?:\/\//, ""));
  let soTrang = 0;

  for (const g of nhomTheoLop(phieu, o.nhan)) {
    for (let i = 0; i < g.phieu.length; i += COT * HANG) {
      const page = doc.addPage(A4);
      soTrang++;
      page.drawText(vua(dam, `${o.tenTruong} · ${g.ten}`, 9, A4[0] - 2 * LE - 60), { x: LE, y: A4[1] - LE - 4, size: 9, font: dam, color: NHAT });
      const tr = o.nhan.trang.replace("{n}", String(soTrang));
      page.drawText(tr, { x: A4[0] - LE - thuong.widthOfTextAtSize(tr, 9), y: A4[1] - LE - 4, size: 9, font: thuong, color: NHAT });
      g.phieu.slice(i, i + COT * HANG).forEach((p, k) => {
        const x = LE + (k % COT) * W;
        const y = A4[1] - LE - 18 - (Math.floor(k / COT) + 1) * H;
        netDut(page, x, y, W, H);
        const pad = 14;
        const qrCo = 84;
        const rongChu = W - 3 * pad - qrCo;
        const rongDu = W - 2 * pad;
        const tren = y + H - pad;
        page.drawText(vua(thuong, o.nhan.tieuDe, 8, rongChu), { x: x + pad, y: tren - 8, size: 8, font: thuong, color: NHAT });
        page.drawText(vua(dam, p.ten || "—", 13, rongChu), { x: x + pad, y: tren - 28, size: 13, font: dam, color: MUC });
        const phu = p.vai === "teacher"
          ? [o.nhan.giaoVien, p.ma_hs ? `${o.nhan.maHs} ${p.ma_hs}` : ""]
          : [`${o.nhan.lop} ${p.lop ?? "—"}`, p.ma_hs ? `${o.nhan.maHs} ${p.ma_hs}` : ""];
        page.drawText(vua(thuong, phu.filter(Boolean).join(" · "), 9, rongChu), { x: x + pad, y: tren - 44, size: 9, font: thuong, color: MUC });
        const qr = duongQr(`${o.urlVao}#ma=${p.ma}`);
        // drawSvgPath: (x, y) là góc trên trái của hình, trục y của đường đi hướng xuống.
        page.drawSvgPath(qr.path, { x: x + W - pad - qrCo, y: tren, scale: qrCo / qr.canh, color: MUC, borderWidth: 0 });
        page.drawText(p.ma, { x: x + pad, y: y + 52, size: 16, font: dam, color: MUC });
        page.drawText(vua(thuong, huongDan, 7.5, rongDu), { x: x + pad, y: y + 30, size: 7.5, font: thuong, color: MUC });
        page.drawText(vua(thuong, o.nhan.giuKin, 7.5, rongDu), { x: x + pad, y: y + 18, size: 7.5, font: thuong, color: NHAT });
      });
    }
  }
  if (soTrang === 0) doc.addPage(A4);
  return doc.save({ useObjectStreams: true });
}
