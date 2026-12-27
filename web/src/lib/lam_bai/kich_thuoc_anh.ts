// AV1 (ASVS 5.2.6): đọc số điểm ảnh từ phần đầu tệp để từ chối ảnh quá lớn (nén nhỏ nhưng giải ra chiếm hết bộ nhớ).
/** Số byte đầu cần đọc: đủ để qua phần siêu dữ liệu đứng trước khung ảnh. */
export const SO_BYTE_DOC_ANH = 524_288;
/** 120 triệu điểm ảnh: trên mức ảnh điện thoại thường chụp (12 đến 108 triệu). */
export const TOI_DA_DIEM_ANH = 120_000_000;

const be = (d: Uint8Array, i: number, n: number) => d.subarray(i, i + n).reduce((a, x) => a * 256 + x, 0);
const le = (d: Uint8Array, i: number, n: number) => d.subarray(i, i + n).reduceRight((a, x) => a * 256 + x, 0);
const chu = (d: Uint8Array, i: number) => String.fromCharCode(...d.subarray(i, i + 4));

function jpeg(d: Uint8Array): number | null {
  let i = 2;
  while (i + 9 <= d.length) {
    if (d[i] !== 0xff) return null;
    const m = d[i + 1];
    if (m === 0xff) { i += 1; continue; }
    // SOF0..SOF15, trừ DHT, JPG, DAC.
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return be(d, i + 5, 2) * be(d, i + 7, 2);
    if (m === 0x01 || (m >= 0xd0 && m <= 0xd8)) { i += 2; continue; }
    if (m === 0xd9 || m === 0xda) return null;
    i += 2 + be(d, i + 2, 2);
  }
  return null;
}

/** HEIC/HEIF: mỗi ảnh (kể cả ảnh ghép và ảnh thu nhỏ) có một hộp `ispe`; lấy hộp lớn nhất. */
function heif(d: Uint8Array): number | null {
  let lon: number | null = null;
  for (let i = 4; i + 16 <= d.length; i++) {
    if (d[i] === 0x69 && chu(d, i) === "ispe") lon = Math.max(lon ?? 0, be(d, i + 8, 4) * be(d, i + 12, 4));
  }
  return lon;
}

/** Số điểm ảnh, hoặc null khi phần đã đọc không cho biết. */
export function soDiemAnh(mime: string, d: Uint8Array): number | null {
  if (mime === "image/jpeg") return jpeg(d);
  if (mime === "image/png") return d.length >= 24 && chu(d, 12) === "IHDR" ? be(d, 16, 4) * be(d, 20, 4) : null;
  if (mime === "image/webp" && d.length >= 30) {
    const loai = chu(d, 12);
    if (loai === "VP8X") return (le(d, 24, 3) + 1) * (le(d, 27, 3) + 1);
    if (loai === "VP8 ") return (le(d, 26, 2) & 0x3fff) * (le(d, 28, 2) & 0x3fff);
    if (loai === "VP8L") {
      const b = le(d, 21, 4);
      return ((b & 0x3fff) + 1) * (((b >>> 14) & 0x3fff) + 1);
    }
    return null;
  }
  return mime === "image/heic" || mime === "image/heif" ? heif(d) : null;
}

/** Ảnh quá lớn, hoặc tệp còn phần chưa đọc mà kích thước chưa thấy (có thể giấu ra sau). Video không xét. */
export function anhQuaLon(mime: string, dau: Uint8Array, coTep: number): boolean {
  if (!mime.startsWith("image/")) return false;
  const so = soDiemAnh(mime, dau);
  return so === null ? coTep > dau.length && dau.length >= SO_BYTE_DOC_ANH : so > TOI_DA_DIEM_ANH;
}
