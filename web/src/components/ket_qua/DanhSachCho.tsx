import { getTranslations } from "next-intl/server";
import HangGap from "@/components/cong_cu_clb/HangGap";
import { traChoAction, traLoiLoiMoiAction } from "@/app/[locale]/s/[org]/ket-qua/actions";
import { conHieuLuc, moChoGiaiDoan, trangThaiHien, type DoiCho, type LoiMoi } from "@/lib/phan_bo/danh_sach_cho";

const CHIP: Record<string, string> = { cho: "chip chip-draw", nhan: "chip chip-ok", tu_choi: "chip", het_han: "chip", huy: "chip" };

/**
 * C6: lời mời từ danh sách chờ (nhận / từ chối trong 48 giờ), trả chỗ của mình ở một buổi, và lịch sử đổi chỗ.
 * Lời mời đang mở lên đầu vì có hạn; trả chỗ cần đánh dấu xác nhận vì không lấy lại được.
 */
export default async function DanhSachCho({ locale, org, termId, phase, ngay, tenClb, hienTai, loiMoi, doi, phan }: {
  locale: string; org: string; termId: string; phase: string; ngay: { id: string; label: string }[];
  tenClb: (id: string | null) => string; hienTai: Map<string, string | null>; loiMoi: LoiMoi[]; doi: DoiCho[];
  /** `loiMoi`: lời mời đang chờ trả lời, luôn hiện ở cột chính. `conLai`: trả chỗ và lịch sử, một hàng gấp. */
  phan: "loiMoi" | "conLai";
}) {
  const t = await getTranslations({ locale, namespace: "ketQua" });
  const tt = (k: string, v?: Record<string, string | number>) => t(k as never, v as never);
  const fmt = new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-GB", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
  const tenBuoi = new Map(ngay.map((n) => [n.id, n.label]));
  const mo = moChoGiaiDoan(phase);
  const dangMo = mo ? loiMoi.filter((o) => conHieuLuc(o)) : [];
  const daQua = loiMoi.filter((o) => !dangMo.includes(o));
  const coCho = ngay.filter((n) => hienTai.get(n.id));
  if (!mo && loiMoi.length === 0 && doi.length === 0) return null;
  const an = (name: string, value: string) => <input type="hidden" name={name} value={value} />;
  if (phan === "loiMoi") {
    if (dangMo.length === 0) return null;
    return (
      <section className="section" aria-labelledby="danh-sach-cho">
        <h2 id="danh-sach-cho">{t("cho.tieuDe")}</h2>
        <ul className="notice-list">
          {dangMo.map((o) => {
            const cu = hienTai.get(o.day_id) ?? null;
            return (
              <li key={o.id} className="notice-item">
                <p className="notice-text">
                  <strong>{t("cho.coCho", { clb: tenClb(o.club_id), buoi: tenBuoi.get(o.day_id) ?? "" })}</strong>{" "}
                  {o.rank ? <span className="chip">{t("nguyenVong", { nv: o.rank })}</span> : null}
                </p>
                <p>{t("cho.han", { het: fmt.format(new Date(o.het_luc)) })}</p>
                <p className="muted">{cu ? t("cho.roiChoCu", { clb: tenClb(cu) }) : t("cho.chuaCoChoCu")}</p>
                <div className="row-actions">
                  <form action={traLoiLoiMoiAction}>
                    {an("locale", locale)}{an("org", org)}{an("id", o.id)}{an("nhan", "1")}
                    <button className="btn btn-primary" type="submit">{t("cho.nhan")}</button>
                  </form>
                  <form action={traLoiLoiMoiAction}>
                    {an("locale", locale)}{an("org", org)}{an("id", o.id)}{an("nhan", "0")}
                    <button className="btn btn-secondary" type="submit">{t("cho.tuChoi")}</button>
                  </form>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    );
  }
  const coHang = (mo && coCho.length > 0) || daQua.length > 0 || doi.length > 0 || (mo && dangMo.length === 0);
  if (!coHang) return null;
  return (
    <div id={dangMo.length === 0 ? "danh-sach-cho" : undefined}>
      <HangGap nhom="kq" ten={t("cho.tieuDe")} tinhTrang={mo && dangMo.length === 0 ? t("cho.chuaCoLoiMoi") : undefined}>
      <p className="muted">{t("cho.moTa")}</p>
      {mo && coCho.length > 0 && (
        <details>
          <summary>{t("cho.traChoTieuDe")}</summary>
          <p className="muted">{t("cho.traChoMoTa")}</p>
          {coCho.map((n) => (
            <form key={n.id} action={traChoAction} className="form-row">
              {an("locale", locale)}{an("org", org)}{an("term", termId)}{an("buoi", n.id)}
              <label>
                <input type="checkbox" name="xac_nhan" value="1" required />{" "}
                {t("cho.traChoXacNhan", { clb: tenClb(hienTai.get(n.id) ?? null), buoi: n.label })}
              </label>
              <button className="btn btn-secondary btn-small" type="submit">{t("cho.traCho")}</button>
            </form>
          ))}
        </details>
      )}
      {(daQua.length > 0 || doi.length > 0) && (
        <>
          <h3>{t("cho.lichSu")}</h3>
          <ul className="notice-list">
            {doi.map((d) => (
              <li key={`d-${d.id}`} className="notice-item">
                <p className="notice-text">
                  {d.ly_do === "admin_doi"
                    ? (d.club_id
                      ? t("cho.nhaTruongChuyen", { clb: tenClb(d.club_id), buoi: tenBuoi.get(d.day_id) ?? "" })
                      : t("cho.nhaTruongBo", { buoi: tenBuoi.get(d.day_id) ?? "" }))
                    : d.ly_do === "tra_cho"
                    ? t("cho.daTra", { buoi: tenBuoi.get(d.day_id) ?? "" })
                    : d.ly_do === "co_hoi_2"
                      ? t("cho.daDoiCoHoi2", { clb: tenClb(d.club_id), buoi: tenBuoi.get(d.day_id) ?? "" })
                      : t("cho.daVao", { clb: tenClb(d.club_id), buoi: tenBuoi.get(d.day_id) ?? "" })}
                  <span className="muted"> · {fmt.format(new Date(d.at))}</span>
                </p>
              </li>
            ))}
            {daQua.filter((o) => o.trang_thai !== "nhan").map((o) => {
              const tt2 = trangThaiHien(o);
              return (
                <li key={o.id} className="notice-item">
                  <p className="notice-text">
                    {t("cho.loiMoiVao", { clb: tenClb(o.club_id), buoi: tenBuoi.get(o.day_id) ?? "" })}{" "}
                    <span className={CHIP[tt2]}>{tt(`cho.trangThai.${tt2}`)}</span>
                  </p>
                </li>
              );
            })}
          </ul>
        </>
      )}
      </HangGap>
    </div>
  );
}
