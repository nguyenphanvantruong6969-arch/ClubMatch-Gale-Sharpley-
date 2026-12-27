/**
 * AV1 (ASVS 14.2.8): gỡ siêu dữ liệu (vị trí GPS, tên máy, XMP, ghi chú) khỏi ảnh và video TRƯỚC KHI tải lên.
 * Hàm thuần, chạy được ở trình duyệt và máy chủ. Trả lại CHÍNH mảng đầu vào khi không có gì để gỡ, nên máy chủ gọi
 * lại hàm này trên phần đầu tệp để biết tệp đã sạch chưa (`xac-nhan-tep`). Không giải nén, không nén lại: chất lượng giữ nguyên.
 *
 * JPEG, PNG, WebP: bỏ hẳn các khối siêu dữ liệu. HEIC, MP4, MOV, WebM: vị trí các phần trong tệp được ghi bằng số byte
 * tuyệt đối, nên ghi đè bằng số 0 tại chỗ và giữ nguyên độ dài.
 */
type B = Uint8Array;
const be = (d: B, i: number, n: number) => { let a = 0; for (let k = 0; k < n; k++) a = a * 256 + (d[i + k] ?? 0); return a; };
const le = (d: B, i: number, n: number) => { let a = 0; for (let k = n - 1; k >= 0; k--) a = a * 256 + (d[i + k] ?? 0); return a; };
const chu = (d: B, i: number, n = 4) => String.fromCharCode(...d.subarray(i, i + n));
const noi = (ds: B[]): B => {
  const r = new Uint8Array(ds.reduce((a, x) => a + x.length, 0));
  let o = 0;
  for (const x of ds) { r.set(x, o); o += x.length; }
  return r;
};

// ------------------------------------------------------------------ JPEG
/** EXIF tối thiểu: chỉ còn hướng xoay (thiếu nó thì ảnh chụp dọc bị nằm ngang). */
const tiffHuong = (huong: number) => [0x4d, 0x4d, 0, 0x2a, 0, 0, 0, 8, 0, 1, 1, 0x12, 0, 3, 0, 0, 0, 1, 0, huong, 0, 0, 0, 0, 0, 0];
const exifHuong = (huong: number): B => new Uint8Array([0xff, 0xe1, 0, 34, 0x45, 0x78, 0x69, 0x66, 0, 0, ...tiffHuong(huong)]);
const giong = (a: B, b: B) => a.length === b.length && a.every((x, k) => x === b[k]);

function docHuong(d: B, tiff: number, het: number): number {
  const doc = chu(d, tiff, 2) === "II" ? le : be;
  const ifd = tiff + doc(d, tiff + 4, 4);
  if (ifd + 2 > het) return 1;
  const so = doc(d, ifd, 2);
  for (let k = 0; k < so && ifd + 2 + (k + 1) * 12 <= het; k++) {
    const o = ifd + 2 + k * 12;
    if (doc(d, o, 2) === 0x0112) return doc(d, o + 8, 2);
  }
  return 1;
}

function jpeg(d: B): B {
  if (d[0] !== 0xff || d[1] !== 0xd8) return d;
  const giu: B[] = [d.subarray(0, 2)];
  let doi = false;
  let i = 2;
  while (i + 4 <= d.length) {
    if (d[i] !== 0xff) break;                                    // không còn là đoạn: giữ nguyên phần sau
    const m = d[i + 1];
    if (m === 0xff) { giu.push(d.subarray(i, i + 1)); i += 1; continue; }
    if (m === 0x01 || (m >= 0xd0 && m <= 0xd7)) { giu.push(d.subarray(i, i + 2)); i += 2; continue; }
    if (m === 0xd9) {                                            // hết ảnh; phần dính sau (ảnh động, bản xem trước) có thể mang vị trí
      giu.push(d.subarray(i, i + 2));
      return doi || i + 2 < d.length ? noi(giu) : d;
    }
    const den = Math.min(i + 2 + be(d, i + 2, 2), d.length);
    const doan = d.subarray(i, den);
    if (m === 0xe1 && chu(d, i + 4) === "Exif") {
      const huong = docHuong(d, i + 10, den);
      const nho = huong >= 2 && huong <= 8 ? exifHuong(huong) : null;
      if (nho && giong(nho, doan)) giu.push(doan);
      else { doi = true; if (nho) giu.push(nho); }
    } else if (m === 0xe0 || m === 0xee || (m === 0xe2 && chu(d, i + 4, 11) === "ICC_PROFILE") || (m >= 0xc0 && m <= 0xdf) || m === 0xf0) {
      giu.push(doan);                                            // JFIF, Adobe, bảng màu ICC và các đoạn cần để giải mã
    } else doi = true;                                           // XMP, IPTC, MPF, ghi chú, đoạn riêng của hãng máy
    i = den;
    if (m === 0xda) {                                            // dữ liệu ảnh: đi tới dấu kế tiếp (0xFF 0x00 và RST là dữ liệu)
      let j = i;
      while (j + 1 < d.length && !(d[j] === 0xff && d[j + 1] !== 0 && d[j + 1] !== 0xff && !(d[j + 1] >= 0xd0 && d[j + 1] <= 0xd7))) j++;
      if (j + 1 >= d.length) j = d.length;
      giu.push(d.subarray(i, j));
      i = j;
    }
  }
  if (!doi) return d;
  giu.push(d.subarray(i));
  return noi(giu);
}

// ------------------------------------------------------------------ PNG, WebP
const PNG_BO = ["eXIf", "tEXt", "zTXt", "iTXt", "tIME"];
function png(d: B): B {
  const giu: B[] = [d.subarray(0, 8)];
  let doi = false;
  let i = 8;
  while (i + 8 <= d.length) {
    const den = Math.min(i + 12 + be(d, i, 4), d.length);
    const loai = chu(d, i + 4);
    if (PNG_BO.includes(loai)) doi = true;
    else giu.push(d.subarray(i, den));
    i = den;
    if (loai === "IEND") {
      if (i < d.length) doi = true;                              // dữ liệu dính sau ảnh
      return doi ? noi(giu) : d;
    }
  }
  if (!doi) return d;
  giu.push(d.subarray(i));
  return noi(giu);
}

function webp(d: B): B {
  const het = Math.min(8 + le(d, 4, 4), d.length);
  const khoi: { loai: string; tu: number; den: number }[] = [];
  for (let i = 12; i + 8 <= het;) {
    const co = le(d, i + 4, 4);
    const den = Math.min(i + 8 + co + (co % 2), het);
    khoi.push({ loai: chu(d, i), tu: i, den });
    i = den;
  }
  // Giữ hướng xoay như với JPEG.
  const exif = khoi.find((k) => k.loai === "EXIF");
  const tiff = exif ? exif.tu + 8 + (chu(d, exif.tu + 8) === "Exif" ? 6 : 0) : 0;
  const huong = exif ? docHuong(d, tiff, exif.den) : 1;
  const nho = huong >= 2 && huong <= 8 ? new Uint8Array([0x45, 0x58, 0x49, 0x46, 26, 0, 0, 0, ...tiffHuong(huong)]) : null;
  const co = nho ? 0x08 : 0;
  let doi = het < d.length;
  const giu: B[] = [d.slice(0, 12)];
  for (const k of khoi) {
    const doan = d.subarray(k.tu, k.den);
    if (k.loai === "XMP ") doi = true;
    else if (k.loai === "EXIF") {
      if (nho && k === exif) giu.push(nho);
      const thieu = k.tu + 8 + le(d, k.tu + 4, 4) > d.length;    // phần đầu tệp cắt ngang khối này: chưa kết luận được
      doi ||= !thieu && (!nho || k !== exif || !giong(nho, doan));
    } else if (k.loai === "VP8X" && (doan[8] & 0x0c) !== co) {
      const x = doan.slice();
      x[8] = (x[8] & ~0x0c) | co;                                // cờ "có EXIF", "có XMP"
      giu.push(x);
      // Phần đầu của tệp đã sạch: khối EXIF nằm ở cuối nên chưa thấy; chỉ sửa cờ khi thật sự có khối phải bỏ.
      doi ||= k.den - k.tu >= 18 && het === 8 + le(d, 4, 4);
    } else giu.push(doan);
  }
  if (!doi) return d;
  const r = noi(giu);
  new DataView(r.buffer).setUint32(4, r.length - 8, true);
  return r;
}

// ------------------------------------------------------------------ HEIC, MP4, MOV (cùng dạng hộp ISO)
interface Hop { loai: string; tu: number; than: number; den: number }
function hop(d: B, tu: number, het: number): Hop[] {
  const ra: Hop[] = [];
  let i = tu;
  while (i + 8 <= het) {
    let co = be(d, i, 4);
    let than = i + 8;
    if (co === 1) { co = be(d, i + 8, 8); than = i + 16; }
    else if (co === 0) co = het - i;
    if (co < than - i) break;
    ra.push({ loai: chu(d, i + 4), tu: i, than, den: Math.min(i + co, het) });
    i += co;
  }
  return ra;
}

/** Bản sao chỉ được tạo khi thật sự có gì để ghi đè. */
class Ghi {
  ra: B;
  constructor(private goc: B) { this.ra = goc; }
  private sao() { if (this.ra === this.goc) this.ra = this.goc.slice(); }
  /** Ghi đè bằng số 0; `mau` là phần đầu muốn để lại (khi đủ chỗ). */
  xoa(tu: number, den: number, mau: number[] = []) {
    const a = Math.max(tu, 0);
    const b = Math.min(den, this.goc.length);
    const dau = b - a >= mau.length ? mau : [];
    if (a >= b || this.ra.subarray(a, b).every((x, k) => x === (dau[k] ?? 0))) return;
    this.sao();
    this.ra.fill(0, a, b);
    this.ra.set(dau, a);
  }
  /** Đổi hộp thành chỗ trống (`free`) cùng độ dài. */
  boHop(h: Hop) {
    this.sao();
    this.ra.set([0x66, 0x72, 0x65, 0x65], h.tu + 4);
    this.ra.fill(0, h.than, h.den);
  }
}

/** Khối EXIF rỗng nhưng đúng dạng (hướng xoay của HEIC nằm ở chỗ khác nên không cần giữ). */
const EXIF_RONG = [0, 0, 0, 0, 0x4d, 0x4d, 0, 0x2a, 0, 0, 0, 8, 0, 0, 0, 0, 0, 0];

function heif(d: B): B {
  const g = new Ghi(d);
  const meta = hop(d, 0, d.length).find((h) => h.loai === "meta");
  if (!meta) return d;
  const con = hop(d, meta.than + 4, meta.den);
  const iinf = con.find((h) => h.loai === "iinf");
  const iloc = con.find((h) => h.loai === "iloc");
  if (!iinf || !iloc) return d;
  const bo = new Map<number, number[]>();
  for (const h of hop(d, iinf.than + (d[iinf.than] === 0 ? 6 : 8), iinf.den)) {
    if (h.loai !== "infe" || d[h.than] < 2) continue;
    const dai = d[h.than] === 2 ? 2 : 4;
    const loai = chu(d, h.than + 4 + dai + 2);
    if (["Exif", "mime", "uri "].includes(loai)) bo.set(be(d, h.than + 4, dai), loai === "Exif" ? EXIF_RONG : []);
  }
  // iloc: bảng "phần nào nằm ở byte nào".
  const v = d[iloc.than];
  let o = iloc.than + 4;
  const coViTri = d[o] >> 4, coDai = d[o] & 15, coGoc = d[o + 1] >> 4, coChiSo = v > 0 ? d[o + 1] & 15 : 0;
  o += 2;
  const so = be(d, o, v < 2 ? 2 : 4);
  o += v < 2 ? 2 : 4;
  const idat = con.find((h) => h.loai === "idat");
  for (let k = 0; k < so && o < iloc.den; k++) {
    const id = be(d, o, v < 2 ? 2 : 4);
    o += v < 2 ? 2 : 4;
    let cach = 0;
    if (v > 0) { cach = d[o + 1] & 15; o += 2; }
    o += 2;
    const goc = be(d, o, coGoc);
    o += coGoc;
    const phan = be(d, o, 2);
    o += 2;
    for (let p = 0; p < phan && o < iloc.den; p++) {
      o += coChiSo;
      const tu = goc + be(d, o, coViTri) + (cach === 1 ? idat?.than ?? d.length : 0);
      o += coViTri;
      const dai = be(d, o, coDai);
      o += coDai;
      if (cach < 2 && tu + dai <= d.length) { const mau = bo.get(id); if (mau) g.xoa(tu, tu + dai, p === 0 ? mau : []); }
    }
  }
  return g.ra;
}

const HOP_BO = ["udta", "meta", "uuid"];
/** Phần dữ liệu của rãnh siêu dữ liệu theo thời gian (vd. GPS của máy quay hành động) nằm trong `mdat`: tìm theo bảng của rãnh. */
function xoaMau(d: B, g: Ghi, stbl: Hop) {
  const b = Object.fromEntries(hop(d, stbl.than, stbl.den).map((h) => [h.loai, h.than + 4]));
  const viTri = b.stco ?? b.co64;
  if (!viTri || !b.stsc || !b.stsz) return;
  const w = b.stco ? 4 : 8;
  const deu = be(d, b.stsz, 4), soMau = be(d, b.stsz + 4, 4), soCum = be(d, viTri, 4), soDong = be(d, b.stsc, 4);
  let mau = 0, dong = 0;
  for (let c = 1; c <= soCum && mau < soMau && viTri + 4 + c * w <= stbl.den; c++) {
    while (dong + 1 < soDong && be(d, b.stsc + 4 + (dong + 1) * 12, 4) <= c) dong++;
    let o = be(d, viTri + 4 + (c - 1) * w, w);
    for (let k = be(d, b.stsc + 8 + dong * 12, 4); k > 0 && mau < soMau; k--, mau++) {
      const co = deu || be(d, b.stsz + 8 + mau * 4, 4);
      g.xoa(o, o + co);
      o += co;
    }
  }
}

/** Hộp chưa có đủ trong phần đã đọc (máy chủ chỉ đọc phần đầu tệp): chưa kết luận được. */
const biCat = (d: B, h: Hop) => { const co = be(d, h.tu, 4); return h.tu + (co === 1 ? be(d, h.tu + 8, 8) : co) > d.length; };

function mp4(d: B): B {
  const g = new Ghi(d);
  const bo = (ds: Hop[]) => { for (const h of ds) if (HOP_BO.includes(h.loai)) g.boHop(h); };
  const tren = hop(d, 0, d.length);
  bo(tren);
  for (const m of tren.filter((h) => h.loai === "moov" || h.loai === "moof")) {
    const trong = hop(d, m.than, m.den);
    bo(trong);
    for (const tr of trong.filter((h) => h.loai === "trak")) {
      const phan = hop(d, tr.than, tr.den);
      bo(phan);
      const mdia = phan.find((h) => h.loai === "mdia");
      const media = mdia ? hop(d, mdia.than, mdia.den) : [];
      const hdlr = media.find((h) => h.loai === "hdlr");
      if (!hdlr || biCat(d, m) || ["vide", "soun"].includes(chu(d, hdlr.than + 8))) continue;
      const minf = media.find((h) => h.loai === "minf");
      const stbl = minf && hop(d, minf.than, minf.den).find((h) => h.loai === "stbl");
      if (stbl) xoaMau(d, g, stbl);
      g.boHop(tr);                                               // rãnh không phải hình hay tiếng: bỏ
    }
  }
  return g.ra;
}

// ------------------------------------------------------------------ WebM
const SEGMENT = 0x18538067, TAGS = 0x1254c367, ATTACHMENTS = 0x1941a469;
function webm(d: B): B {
  const g = new Ghi(d);
  const vint = (i: number, giuDau: boolean): { so: number; dai: number; vo: boolean } | null => {
    const dai = Math.clz32(d[i] ?? 0) - 23;
    if (dai > 8 || i + dai > d.length) return null;
    const dau = giuDau ? d[i] : d[i] & (0xff >> dai);
    let so = dau;
    let vo = dau === 0xff >> dai;
    for (let k = 1; k < dai; k++) { so = so * 256 + d[i + k]; vo = vo && d[i + k] === 0xff; }
    return { so, dai, vo };
  };
  let i = 0;
  while (i < d.length) {
    const id = vint(i, true);
    const co = id && vint(i + id.dai, false);
    if (!id || !co) break;
    const than = i + id.dai + co.dai;
    if (id.so === SEGMENT) { i = than; continue; }
    if (co.vo) {                                                 // cụm chưa ghi độ dài (quay trực tiếp): đi vào trong
      i = than;
      continue;
    }
    const den = than + co.so;
    if (id.so === TAGS || id.so === ATTACHMENTS) {
      const rong = co.so - 9;                                    // phần tử Void phủ kín bên trong, để trình phát không báo lỗi
      const kich = [0, 0, 0, 0, 0, 0, 0].map((_, k) => Math.floor(rong / 256 ** (6 - k)) % 256);
      g.xoa(than, den, rong >= 0 ? [0xec, 0x01, ...kich] : []);
    }
    i = den;
  }
  return g.ra;
}

/** Trả tệp đã gỡ siêu dữ liệu; đúng mảng đầu vào khi không có gì để gỡ hoặc loại không nhận ra. */
export function goSieuDuLieu(mime: string, d: B): B {
  switch (mime) {
    case "image/jpeg": return jpeg(d);
    case "image/png": return png(d);
    case "image/webp": return webp(d);
    case "image/heic":
    case "image/heif": return heif(d);
    case "video/mp4":
    case "video/quicktime": return mp4(d);
    case "video/webm": return webm(d);
    default: return d;
  }
}
