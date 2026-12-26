// AV1 (ASVS 5.2.2): byte đầu của tệp tải lên phải khớp loại đã khai.
const chu = (d: Uint8Array, tu: number, den: number) => String.fromCharCode(...d.subarray(tu, den));
const batDau = (d: Uint8Array, ...x: number[]) => d.length >= x.length && x.every((v, i) => d[i] === v);
const HOP_ISO = ["ftyp", "moov", "mdat", "wide", "free", "skip"];
const NHAN_HEIF = ["heic", "heix", "heim", "heis", "hevc", "hevx", "mif1", "msf1"];

/** Số byte đầu cần đọc. */
export const SO_BYTE_DAU = 16;

export function kiemNoiDung(mime: string, d: Uint8Array): boolean {
  switch (mime) {
    case "image/jpeg": return batDau(d, 0xff, 0xd8, 0xff);
    case "image/png": return batDau(d, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
    case "image/webp": return chu(d, 0, 4) === "RIFF" && chu(d, 8, 12) === "WEBP";
    case "video/webm": return batDau(d, 0x1a, 0x45, 0xdf, 0xa3);
    // MP4 / MOV (ISO base media): hộp đầu tiên bắt đầu ở byte 4; MOV cũ có thể không có "ftyp".
    case "video/mp4":
    case "video/quicktime": return HOP_ISO.includes(chu(d, 4, 8));
    case "image/heic":
    case "image/heif": return chu(d, 4, 8) === "ftyp" && NHAN_HEIF.includes(chu(d, 8, 12));
    default: return false;
  }
}
