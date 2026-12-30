const MOT_NGAY = 24 * 60 * 60 * 1000;

/** NM15: lúc được nhắc lại, hoặc null nếu nhắc được ngay. Hàm SQL `nhac_dang_ky` cũng bỏ qua người đã được nhắc trong 24 giờ. */
export function nhacLaiSau(lucCuoi: string | null | undefined, bayGio: number): Date | null {
  const han = lucCuoi ? Date.parse(lucCuoi) + MOT_NGAY : NaN;
  return han > bayGio ? new Date(han) : null;
}
