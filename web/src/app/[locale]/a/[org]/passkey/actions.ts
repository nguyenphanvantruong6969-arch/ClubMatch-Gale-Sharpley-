"use server";
// PK1 lô 3: quản trị bật bước hai cho trường, cấp mã đăng ký, đặt lại passkey cho đồng nghiệp. Mã cấp ra chỉ về đúng lời gọi
// này, không đi qua địa chỉ trang hay cookie. Quyền do hàm SQL kiểm: quản trị của trường và phiên đã xác nhận bằng passkey.
import { chanPhienCu } from "@/lib/auth/vua_dang_nhap";
import type { Kq } from "@/lib/db/rest";
import { nguCanhPasskey } from "@/lib/passkey/phien";
import * as pk from "@/lib/passkey/xu_ly";

async function voiQuanTri<T>(lam: (c: pk.NguCanh) => Promise<Kq<T>>): Promise<Kq<T>> {
  const c = await nguCanhPasskey();
  if (!c) return { ok: false, data: null, errors: [{ code: "khong_dang_nhap", params: {} }] };
  const cu = await chanPhienCu("/a/[org]/passkey");
  return cu ? { ok: false, data: null, errors: [cu] } : lam(c);
}

export async function doiMucAction(orgId: string, muc: string) {
  return voiQuanTri((c) => pk.batTruong(c, String(orgId), muc));
}
export async function capMaDangKyAction(orgId: string, nguoi: string, datLai: boolean) {
  return voiQuanTri((c) => pk.capMa(c, String(orgId), String(nguoi), datLai === true));
}
