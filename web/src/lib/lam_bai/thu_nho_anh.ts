/**
 * QM5: thu nhỏ ảnh bài nộp trên máy học sinh trước khi tải lên, để bớt dung lượng mạng, kho tệp và lượt tải lại của người chấm.
 * Chỉ JPEG và WebP (PNG thường là ảnh chụp màn hình nên giữ nguyên; HEIC nhiều trình duyệt không giải mã được; video không đụng).
 * Mọi trường hợp không chắc (không giải mã được, bản mới không nhỏ hơn hoặc khác kiểu) đều trả về CHÍNH tệp gốc.
 */
export const CANH_DAI_TOI_DA = 2560;
const CHAT_LUONG = 0.85;
const KIEU_THU_NHO = ["image/jpeg", "image/webp"];

type Anh = { width: number; height: number; close(): void };

export interface MayVe {
  doc(tep: Blob): Promise<Anh>;
  nen(anh: Anh, rong: number, cao: number, kieu: string): Promise<Blob | null>;
}

/** Kích thước mới giữ tỉ lệ, hoặc null khi ảnh đã đủ nhỏ. */
export function kichThuocThuNho(rong: number, cao: number): { rong: number; cao: number } | null {
  const dai = Math.max(rong, cao);
  if (dai <= CANH_DAI_TOI_DA) return null;
  const tiLe = CANH_DAI_TOI_DA / dai;
  return { rong: Math.max(1, Math.round(rong * tiLe)), cao: Math.max(1, Math.round(cao * tiLe)) };
}

const trinhDuyet: MayVe = {
  // "from-image": xoay theo EXIF ngay khi giải mã, vì bản vẽ lại không còn EXIF.
  doc: (tep) => createImageBitmap(tep, { imageOrientation: "from-image" }),
  nen(anh, rong, cao, kieu) {
    const khung = document.createElement("canvas");
    khung.width = rong;
    khung.height = cao;
    const ve = khung.getContext("2d");
    if (!ve) return Promise.resolve(null);
    ve.imageSmoothingQuality = "high";
    ve.drawImage(anh as ImageBitmap, 0, 0, rong, cao);
    return new Promise((xong) => khung.toBlob(xong, kieu, CHAT_LUONG));
  },
};

export async function thuNhoAnh(tep: Blob, may: MayVe = trinhDuyet): Promise<Blob> {
  if (!KIEU_THU_NHO.includes(tep.type)) return tep;
  try {
    const anh = await may.doc(tep);
    try {
      const moi = kichThuocThuNho(anh.width, anh.height);
      if (!moi) return tep;
      const ra = await may.nen(anh, moi.rong, moi.cao, tep.type);
      return ra && ra.type === tep.type && ra.size > 0 && ra.size < tep.size ? ra : tep;
    } finally {
      anh.close();
    }
  } catch {
    return tep;
  }
}
