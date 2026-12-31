import { ngayGio } from "@/i18n/ngay_gio";
import HanLon from "@/components/ui/HanLon";
import NutGui from "@/components/ui/NutGui";
import { getTranslations } from "@/i18n/dich_may_chu";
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
  const tt = t.long;
  const fmt = ngayGio(locale, { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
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
        <h2 id="danh-sach-cho" className="visually-hidden">{t.giu("cho.tieuDe")}</h2>
        <ul className="notice-list">
          {dangMo.map((o) => {
            const cu = hienTai.get(o.day_id) ?? null;
            return (
              <li key={o.id} className="notice-item loi-moi">
                <div className="moi-cho">
                  <h3>{t.giu("cho.coCho", { clb: tenClb(o.club_id), buoi: tenBuoi.get(o.day_id) ?? "" })}</h3>
                  {o.rank ? <p className="muted">{t.giu("nguyenVong", { nv: o.rank })}</p> : null}
                </div>
                <HanLon nhan={t.giu("cho.han")} gio={t.ghep((_, l) => fmt(o.het_luc, l))}>
                  <p className="muted">{t.giu("cho.quaHan")}</p>
                </HanLon>
                <form action={traLoiLoiMoiAction} className="moi-viec">
                  <p>{cu ? t.giu("cho.roiChoCu", { clb: tenClb(cu) }) : t.giu("cho.chuaCoChoCu")}</p>
                  {an("locale", locale)}{an("org", org)}{an("id", o.id)}{an("nhan", "1")}
                  <NutGui className="btn btn-primary">{t.giu("cho.nhan")}</NutGui>
                </form>
                <form action={traLoiLoiMoiAction} className="moi-viec">
                  <p>{t.giu("cho.tuChoiHeQua")}</p>
                  {an("locale", locale)}{an("org", org)}{an("id", o.id)}{an("nhan", "0")}
                  <NutGui className="btn btn-secondary">{t.giu("cho.tuChoi")}</NutGui>
                </form>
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
      <HangGap nhom="kq" ten={t.giu("cho.tieuDe")} tinhTrang={mo && dangMo.length === 0 ? t.giu("cho.chuaCoLoiMoi") : undefined}>
      <p className="muted">{t.giu("cho.moTa")}</p>
      {mo && coCho.length > 0 && (
        <>
          <h3>{t.giu("cho.traChoTieuDe")}</h3>
          <p>{t.giu("cho.traChoMoTa")}</p>
          {coCho.map((n) => (
            <form key={n.id} action={traChoAction} className="form-row">
              {an("locale", locale)}{an("org", org)}{an("term", termId)}{an("buoi", n.id)}
              <label>
                <input type="checkbox" name="xac_nhan" value="1" required />{" "}
                {t.giu("cho.traChoXacNhan", { clb: tenClb(hienTai.get(n.id) ?? null), buoi: n.label })}
              </label>
              <NutGui className="btn btn-secondary">{t.giu("cho.traCho")}</NutGui>
            </form>
          ))}
        </>
      )}
      {(daQua.length > 0 || doi.length > 0) && (
        <>
          <h3>{t.giu("cho.lichSu")}</h3>
          <ul className="notice-list">
            {doi.map((d) => (
              <li key={`d-${d.id}`} className="notice-item">
                <p className="notice-text">{t.doan((t, l) => <>{d.ly_do === "admin_doi"
                    ? (d.club_id
                      ? t("cho.nhaTruongChuyen", { clb: tenClb(d.club_id), buoi: tenBuoi.get(d.day_id) ?? "" })
                      : t("cho.nhaTruongBo", { buoi: tenBuoi.get(d.day_id) ?? "" }))
                    : d.ly_do === "tra_cho"
                    ? t("cho.daTra", { buoi: tenBuoi.get(d.day_id) ?? "" })
                    : d.ly_do === "co_hoi_2"
                      ? t("cho.daDoiCoHoi2", { clb: tenClb(d.club_id), buoi: tenBuoi.get(d.day_id) ?? "" })
                      : t("cho.daVao", { clb: tenClb(d.club_id), buoi: tenBuoi.get(d.day_id) ?? "" })}
                  <span className="muted"> · {fmt(d.at, l)}</span></>)}</p>
              </li>
            ))}
            {daQua.filter((o) => o.trang_thai !== "nhan").map((o) => {
              const tt2 = trangThaiHien(o);
              return (
                <li key={o.id} className="notice-item">
                  <p className="notice-text">
                    {t.giu("cho.loiMoiVao", { clb: tenClb(o.club_id), buoi: tenBuoi.get(o.day_id) ?? "" })}{" "}
                    <span className={CHIP[tt2]}>{tt.giu(`cho.trangThai.${tt2}`)}</span>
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
