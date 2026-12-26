"use server";
// PK1: cửa duy nhất từ trình duyệt vào passkey. Next tự chặn yêu cầu khác gốc; mỗi lời gọi tự kiểm phiên lại.
import type { AuthenticationResponseJSON, RegistrationResponseJSON } from "@simplewebauthn/server";
import type { Kq } from "@/lib/db/rest";
import { nguCanhPasskey } from "@/lib/passkey/phien";
import * as pk from "@/lib/passkey/xu_ly";

async function voiNguoi<T>(lam: (c: pk.NguCanh) => Promise<Kq<T>>): Promise<Kq<T>> {
  const c = await nguCanhPasskey();
  return c ? lam(c) : { ok: false, data: null, errors: [{ code: "khong_dang_nhap", params: {} }] };
}

export async function batDauDangKyAction() {
  return voiNguoi(pk.batDauDangKy);
}
export async function hoanTatDangKyAction(traLoi: RegistrationResponseJSON, ten: string) {
  return voiNguoi((c) => pk.hoanTatDangKy(c, traLoi, ten));
}
export async function batDauXacNhanAction() {
  return voiNguoi(pk.batDauXacNhan);
}
export async function hoanTatXacNhanAction(traLoi: AuthenticationResponseJSON) {
  return voiNguoi((c) => pk.hoanTatXacNhan(c, traLoi));
}
export async function doiTenAction(id: string, ten: string) {
  return voiNguoi((c) => pk.doiTen(c, String(id), ten));
}
export async function goKhoaAction(id: string) {
  return voiNguoi((c) => pk.goKhoa(c, String(id)));
}
export async function taoMaAction() {
  return voiNguoi(pk.taoMa);
}
export async function dungMaAction(ma: string) {
  return voiNguoi((c) => pk.dungMa(c, ma));
}
