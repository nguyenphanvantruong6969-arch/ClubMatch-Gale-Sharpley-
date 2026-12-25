import NutGui from "@/components/ui/NutGui";
import { getTranslations } from "next-intl/server";
import HangGap from "@/components/cong_cu_clb/HangGap";
import { guiKhieuNaiAction } from "@/app/[locale]/s/[org]/ket-qua/actions";
import { LOAI_KHIEU_NAI, ND_MAX, ND_MIN, TOI_DA, type CuaSo, type KhieuNai as Don } from "@/lib/phan_bo/khieu_nai";

const CHIP: Record<string, string> = { cho: "chip chip-can", dang_xem: "chip", chap_nhan: "chip chip-ok", tu_choi: "chip" };

/**
 * C4: học sinh báo một lỗi dữ liệu (điểm, huy chương, phiếu) trong 3 ngày sau khi mở khiếu nại. Một chỗ duy nhất thay cho
 * tin nhắn rời; em thấy trạng thái và câu trả lời của nhà trường ngay dưới form.
 */
export default async function KhieuNai({ locale, org, termId, ngay, cuaSo, don }: {
  locale: string; org: string; termId: string; ngay: { id: string; label: string }[]; cuaSo: CuaSo; don: Don[];
}) {
  const t = await getTranslations({ locale, namespace: "ketQua" });
  const tt = (k: string, v?: Record<string, string | number>) => t(k as never, v as never);
  const fmt = new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-GB", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
  const tenBuoi = new Map(ngay.map((n) => [n.id, n.label]));
  const conLuot = TOI_DA - don.length;
  const moDon = cuaSo.trangThai === "mo" && !!cuaSo.hetLuc && conLuot > 0;
  const moiNhat = don[don.length - 1];
  // Trạng thái đơn mới nhất và hạn gửi đọc được ngay trên hàng, không cần mở.
  const tinhTrang = [
    moiNhat ? tt(`khieuNai.trangThai.${moiNhat.trang_thai}`) : "",
    moDon ? t("khieuNai.den", { het: fmt.format(cuaSo.hetLuc!) }) : moiNhat ? "" : t(cuaSo.trangThai === "chua" ? "khieuNai.chuaMoNgan" : "khieuNai.daDongNgan"),
  ].filter(Boolean).join(", ");
  return (
    <HangGap nhom="kq" ten={t("khieuNai.tieuDe")} tinhTrang={tinhTrang}>
      <p className="muted">{t("khieuNai.moTa")}</p>
      {cuaSo.trangThai === "mo" && cuaSo.hetLuc ? (
        conLuot > 0 ? (
          <form action={guiKhieuNaiAction} className="form-grid">
            <input type="hidden" name="locale" value={locale} />
            <input type="hidden" name="org" value={org} />
            <input type="hidden" name="term" value={termId} />
            <p>{t("khieuNai.han", { het: fmt.format(cuaSo.hetLuc), con: conLuot })}</p>
            <div className="field">
              <label htmlFor="kn-loai">{t("khieuNai.loaiNhan")}</label>
              <select id="kn-loai" name="loai" required>
                {LOAI_KHIEU_NAI.map((l) => <option key={l} value={l}>{tt(`khieuNai.loai.${l}`)}</option>)}
              </select>
            </div>
            {ngay.length > 1 && (
              <div className="field">
                <label htmlFor="kn-buoi">{t("khieuNai.buoiNhan")}</label>
                <select id="kn-buoi" name="buoi">
                  <option value="">{t("khieuNai.moiBuoi")}</option>
                  {ngay.map((n) => <option key={n.id} value={n.id}>{n.label}</option>)}
                </select>
              </div>
            )}
            <div className="field">
              <label htmlFor="kn-nd">{t("khieuNai.noiDungNhan")}</label>
              <textarea id="kn-nd" name="noi_dung" required minLength={ND_MIN} maxLength={ND_MAX} />
              <span className="hint">{t("khieuNai.noiDungGoiY")}</span>
            </div>
            <div className="row-actions"><NutGui className="btn btn-secondary">{t("khieuNai.gui")}</NutGui></div>
          </form>
        ) : <p>{t("khieuNai.hetLuot", { toi_da: TOI_DA })}</p>
      ) : (
        <p>{cuaSo.trangThai === "chua" ? t("khieuNai.chuaMo") : t("khieuNai.daDong")}</p>
      )}
      {don.length > 0 && (
        <>
          <h3>{t("khieuNai.cuaEm")}</h3>
          <ul className="notice-list">
            {don.map((d) => (
              <li key={d.id} className="notice-item">
                <p className="notice-text">
                  <strong>{tt(`khieuNai.loai.${d.loai}`)}</strong>
                  {d.day_id && tenBuoi.get(d.day_id) ? <span className="muted"> · {tenBuoi.get(d.day_id)}</span> : null}{" "}
                  <span className={CHIP[d.trang_thai]}>{tt(`khieuNai.trangThai.${d.trang_thai}`)}</span>
                </p>
                <p>{d.noi_dung}</p>
                {d.tra_loi && <p><span className="muted">{t("khieuNai.traLoi")} </span>{d.tra_loi}</p>}
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="muted">{t("khieuNai.ghiChu")}</p>
    </HangGap>
  );
}
