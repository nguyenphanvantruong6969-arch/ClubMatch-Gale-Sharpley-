"use server";
// PK1: cửa duy nhất từ trình duyệt vào passkey. Next tự chặn yêu cầu khác gốc; mỗi lời gọi tự kiểm phiên lại.
import type { AuthenticationResponseJSON, RegistrationResponseJSON } from "@simplewebauthn/server";
import { PHUT_VUA_DANG_NHAP } from "@/lib/auth/phien_mo";
import { chanPhienCu } from "@/lib/auth/vua_dang_nhap";
import type { Kq } from "@/lib/db/rest";
import { nguCanhPasskey } from "@/lib/passkey/phien";
import * as pk from "@/lib/passkey/xu_ly";

async function voiNguoi<T>(lam: (c: pk.NguCanh) => Promise<Kq<T>>): Promise<Kq<T>> {
  const c = await nguCanhPasskey();
  return c ? lam(c) : { ok: false, data: null, errors: [{ code: "khong_dang_nhap", params: {} }] };
}

export async function batDauDangKyAction() {
  return voiNguoi(async (c) => {
    // AV2 (ASVS 7.5.1): khoá đầu tiên cần phiên vừa đăng nhập; từ khoá thứ hai thì phiên phải được xác nhận bằng khoá đã có.
    const t = await pk.docTrangThai(c);
    const cu = t.data?.khoa.length ? null : await chanPhienCu("/passkeys", PHUT_VUA_DANG_NHAP);
    return cu ? { ok: false, data: null, errors: [cu] } : pk.batDauDangKy(c);
  });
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
