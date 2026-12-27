// AV1 (ASVS 4.2.5): trần cho header do ứng dụng tự gửi đi, để một cookie hay token quá dài không làm mọi lời gọi hỏng.
import { ghiSuKien } from "./nhat_ky_bao_mat";

/** Byte tối đa của một header. Cookie phiên và token thật chỉ vài nghìn. */
export const TOI_DA_HEADER = 8_192;

export function headerVua(giaTri: string): boolean {
  if (Buffer.byteLength(giaTri) <= TOI_DA_HEADER) return true;
  ghiSuKien("loi_kiem_soat", "that_bai", { duong: "/dich-vu-ngoai", lyDo: "header_qua_dai" });
  return false;
}

/** Header `Cookie` chuyển tiếp tới Neon Auth (chỉ cookie của nó); null khi quá trần. */
export function cookieNeonAuth(ds: readonly { name: string; value: string }[]): string | null {
  const c = ds.filter((x) => x.name.includes("neon-auth")).map((x) => `${x.name}=${x.value}`).join("; ");
  return headerVua(c) ? c : null;
}
