// AV1 (ASVS 7.5.2): phần thuần của trang "Phiên đang mở".

/** Đóng phiên chỉ trong khoảng này sau lần đăng nhập của phiên đang dùng. */
export const PHUT_VUA_DANG_NHAP = 15;

export function vuaDangNhap(taoLuc: string | Date, bayGio: Date): boolean {
  const t = new Date(taoLuc).getTime();
  return Number.isFinite(t) && bayGio.getTime() - t <= PHUT_VUA_DANG_NHAP * 60_000;
}

const TRINH_DUYET: [RegExp, string][] = [[/Edg\//, "Edge"], [/OPR\//, "Opera"], [/Firefox\//, "Firefox"], [/Chrome\//, "Chrome"], [/Safari\//, "Safari"]];
const HE: [RegExp, string][] = [[/Android/, "Android"], [/iPhone|iPad/, "iOS"], [/Windows/, "Windows"], [/Mac OS X/, "macOS"], [/Linux/, "Linux"]];

/** "Chrome, Windows"; null khi không nhận ra (không in nguyên chuỗi do máy khách gửi lên). */
export function tenThietBi(ua: string | null | undefined): string | null {
  const tim = (ds: [RegExp, string][]) => ds.find(([m]) => m.test(ua ?? ""))?.[1];
  const ten = [tim(TRINH_DUYET), tim(HE)].filter(Boolean);
  return ten.length ? ten.join(", ") : null;
}
