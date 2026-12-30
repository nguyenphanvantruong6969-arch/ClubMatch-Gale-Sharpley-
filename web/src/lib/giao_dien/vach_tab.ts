/** NM13: khung hình của vạch tab. Mép đi đầu chạy ngay, mép đuôi đi sau một nhịp rồi bắt kịp, nên vạch giãn ra rồi co lại. */
export type Mep = [trai: number, phai: number];

export const TONG_MS = 340;
const TRE_DUOI = 0.28; // phần thời gian đuôi đứng chờ
const DAI_DAU = 0.66; // phần thời gian đầu chạy xong
const SO_KHUNG = 20;

const em = (t: number) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

export function khungTruot(tu: Mep, den: Mep): Mep[] {
  const sangPhai = den[0] + den[1] >= tu[0] + tu[1];
  return Array.from({ length: SO_KHUNG + 1 }, (_, i) => {
    const t = i / SO_KHUNG;
    const dau = em(t / DAI_DAU), duoi = em((t - TRE_DUOI) / (1 - TRE_DUOI));
    const chay = (k: 0 | 1, p: number) => Math.round((tu[k] + (den[k] - tu[k]) * p) * 100) / 100;
    return [chay(0, sangPhai ? duoi : dau), chay(1, sangPhai ? dau : duoi)];
  });
}
