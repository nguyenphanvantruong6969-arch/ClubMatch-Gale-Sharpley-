import { getTranslations } from "next-intl/server";
import { luuDiemDanhAction, traChoDoVangAction } from "@/app/[locale]/t/[org]/diem-danh/actions";
import { canTraCho, macDinh, NGAY_ISO, NGUONG_VANG, SO_BUOI_XET, TRANG_THAI_DD, type DiemDanhClb } from "@/lib/phan_bo/diem_danh";
import { moChoGiaiDoan } from "@/lib/phan_bo/danh_sach_cho";
import { xoaBuoiHoAction } from "@/app/[locale]/cong-cu-clb/actions";
import KhoiBuoiNghi, { BuoiDaNghi } from "@/components/cong_cu_clb/KhoiBuoiNghi";
import { ngayDauTien } from "@/lib/lich/ics";
import { ngayToi as ngayKe } from "@/lib/hoc_sinh/trang_chu";
import NhatKyBuoi from "@/components/cong_cu_clb/NhatKyBuoi";
import { BUOI_MAX, type BanCanSu, type NhatKy } from "@/lib/phan_bo/cong_cu_clb";

const KY: Record<string, string> = { co_mat: "✓", vang: "V", vang_phep: "P" };

/**
 * D6: một CLB: chọn ngày, đánh dấu từng em (mặc định có mặt, nên chỉ cần chạm em vắng), lưu; bên dưới là 6 buổi gần nhất
 * và em nào vắng không phép từ 2 trong 3 buổi gần nhất thì có nút trả chỗ (cần đánh dấu xác nhận).
 */
export default async function DiemDanhClbView({ locale, org, ve, d, ngay, nhatKy = null, ban = null }: {
  locale: string; org: string; ve: "a" | "t"; d: DiemDanhClb; ngay: string;
  /** QL3 / QL4: nhật ký buổi và ban cán sự; không có thì màn hình như cũ. */
  nhatKy?: NhatKy | null; ban?: BanCanSu | null;
}) {
  const t = await getTranslations({ locale, namespace: "diemDanh" });
  const tt = (k: string, v?: Record<string, string | number>) => t(k as never, v as never);
  const mo = moChoGiaiDoan(d.term.phase);
  // QL3: có nhật ký thì chọn được ngày tới để soạn kế hoạch (chỉ kế hoạch, chưa điểm danh).
  const toiDa = nhatKy ? new Date(Date.parse(`${d.hom_nay}T00:00:00Z`) + BUOI_MAX.ngayToi * 86400000).toISOString().slice(0, 10) : d.hom_nay;
  const ngayChon = NGAY_ISO.test(ngay) && ngay <= toiDa ? ngay : d.hom_nay;
  const ngayToi = ngayChon > d.hom_nay;
  const fmt = new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-GB", { dateStyle: "short", timeZone: "UTC" });
  const ngayHien = (s: string) => fmt.format(new Date(`${s}T00:00:00Z`));
  const thuFmt = new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-GB", { weekday: "long", day: "numeric", month: "numeric", timeZone: "UTC" });
  const ngayThu = (s: string) => thuFmt.format(new Date(`${s}T00:00:00Z`));
  const an = (name: string, value: string) => <input type="hidden" name={name} value={value} />;
  const chung = <>{an("locale", locale)}{an("org", org)}{an("term", d.term.id)}{an("club", d.clb.id)}{an("ve", ve)}</>;
  const daCo = d.buoi_gan_day.some((b) => b.ngay === ngayChon);
  const canXem = d.hoc_sinh.filter((h) => canTraCho(h.vang_gan_day));
  // BN1: chỉ khi cơ sở dữ liệu đã có `nghi` (chưa chạy migration thì trang như cũ).
  const dsNghi = nhatKy?.nghi;
  const nghi = dsNghi?.find((x) => x.ngay === ngayChon);
  const ke = nhatKy?.lich ? ngayKe(nhatKy.lich, new Date()) : null;
  const l = nhatKy?.lich;
  const ngoaiLich = !!l && (ngayChon < l.tu || ngayChon > l.den || ngayDauTien(ngayChon, l.thu) !== ngayChon);
  const buoiKe = dsNghi && ke?.loai === "ngay" && ke.ngay !== ngayChon && ke.ngay <= toiDa ? ke.ngay : null;
  return (
    <>
      {d.hoc_sinh.length === 0 ? <p>{t("khongCoEm")}</p> : mo ? (
        <section className="section" aria-labelledby="ghi">
          <h2 id="ghi">{t("ghiTieuDe")}</h2>
          <form method="get" className="form-row">
            <label htmlFor="dd-ngay-xem">{t("ngay")}</label>
            <input id="dd-ngay-xem" type="date" name="ngay" defaultValue={ngayChon} max={toiDa} />
            <button className="btn btn-secondary btn-small" type="submit">{t("chonNgay")}</button>
          </form>
          {buoiKe && (
            <p><a className="cham" href={`?ngay=${buoiKe}`}>{t(dsNghi?.some((x) => x.ngay === buoiKe) ? "buoiKeNghi" : "buoiKe", { ngay: ngayThu(buoiKe) })}</a></p>
          )}
          {nghi ? (
            <BuoiDaNghi locale={locale} nghi={nghi} clb={d.clb.name} homNay={d.hom_nay}
              an={<>{chung}{an("ngay", ngayChon)}{an("trang", "buoi")}</>} />
          ) : (
          <>
          {dsNghi && ngayChon >= d.hom_nay && (
            <KhoiBuoiNghi locale={locale} key={ngayChon} ngay={ngayChon} clb={d.clb.name} soNhan={nhatKy?.so_nhan ?? d.hoc_sinh.length}
              daDiemDanh={daCo} ngoaiLich={ngoaiLich} phong={nhatKy?.buoi.find((x) => x.ngay === ngayChon)?.dia_diem ?? ""}
              an={<>{chung}{an("ngay", ngayChon)}{an("trang", "buoi")}</>} />
          )}
          {nhatKy && <NhatKyBuoi locale={locale} d={nhatKy} ngay={ngayChon}
            an={<>{chung}{an("ngay", ngayChon)}{an("trang", "buoi")}</>} />}
          {ngayToi ? <p className="muted">{t("ngayToi", { ngay: ngayHien(ngayChon) })}</p> : (
          <>
          <p className="muted">{daCo ? t("daCoBuoi", { ngay: ngayHien(ngayChon) }) : t("moiBuoi", { ngay: ngayHien(ngayChon) })}</p>
          {ban?.buoi_ho.includes(ngayChon) && (
            <form action={xoaBuoiHoAction} className="row-actions">
              {chung}{an("ngay", ngayChon)}{an("trang", "buoi")}
              <span className="muted">{t("banGhi")}</span>
              <button className="btn btn-secondary btn-small" type="submit">{t("xoaBuoi")}</button>
            </form>
          )}
          <form action={luuDiemDanhAction}>
            {chung}{an("ngay", ngayChon)}
            <div className="table-wrap bang-du">
              <table className="progress-table">
                <caption className="visually-hidden">{t("ghiTieuDe")}</caption>
                <thead>
                  <tr>
                    <th scope="col">{t("cot.ten")}</th>
                    <th scope="col">{t("cot.lop")}</th>
                    {TRANG_THAI_DD.map((s) => <th key={s} scope="col">{tt(`trangThai.${s}`)}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {d.hoc_sinh.map((h) => {
                    const md = macDinh(d, ngayChon, h.membership_id);
                    return (
                      <tr key={h.membership_id}>
                        <th scope="row">{h.ten || t("khongTen")}{h.ma ? <span className="muted"> {h.ma}</span> : null}</th>
                        <td>{h.lop}</td>
                        {TRANG_THAI_DD.map((s) => (
                          <td key={s}>
                            <label className="o-chon">
                              <input type="radio" name={`tt_${h.membership_id}`} value={s} defaultChecked={md === s}
                                aria-label={`${h.ten || t("khongTen")}: ${tt(`trangThai.${s}`)}`} />
                            </label>
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="row-actions"><button className="btn btn-primary" type="submit">{t("luu")}</button></div>
          </form>
          </>
          )}
          </>
          )}
        </section>
      ) : <p>{t("ngoaiGiaiDoan")}</p>}
      {d.buoi_gan_day.length > 0 && (
        <section className="section" aria-labelledby="lich-su">
          <h2 id="lich-su">{t("lichSu")}</h2>
          <p className="muted">{t("chuThich", { so: SO_BUOI_XET, nguong: NGUONG_VANG })}</p>
          <div className="table-wrap bang-du">
            <table className="progress-table">
              <thead>
                <tr>
                  <th scope="col">{t("cot.ten")}</th>
                  {[...d.buoi_gan_day].reverse().map((b) => <th key={b.id} scope="col">{ngayHien(b.ngay)}</th>)}
                  <th scope="col" className="cot-so">{t("cot.vangGanDay", { so: SO_BUOI_XET })}</th>
                </tr>
              </thead>
              <tbody>
                {d.hoc_sinh.map((h) => (
                  <tr key={h.membership_id}>
                    <th scope="row">{h.ten || t("khongTen")}</th>
                    {[...d.buoi_gan_day].reverse().map((b) => {
                      const s = b.diem[h.membership_id];
                      return <td key={b.id}>{s ? <abbr title={tt(`trangThai.${s}`)}>{KY[s]}</abbr> : <span className="muted">-</span>}</td>;
                    })}
                    <td className="cot-so">{canTraCho(h.vang_gan_day) ? <span className="chip chip-can">{h.vang_gan_day}</span> : h.vang_gan_day}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {mo && canXem.length > 0 && (
        <section className="section" aria-labelledby="tra-cho">
          <h2 id="tra-cho">{t("traChoTieuDe")}</h2>
          <p className="muted">{t("traChoMoTa", { nguong: NGUONG_VANG, so: SO_BUOI_XET })}</p>
          <ul className="notice-list">
            {canXem.map((h) => (
              <li key={h.membership_id} className="notice-item">
                <form action={traChoDoVangAction} className="form-row">
                  {chung}{an("ms", h.membership_id)}
                  <label>
                    <input type="checkbox" name="xac_nhan" value="1" required />{" "}
                    {t("traChoXacNhan", { ten: h.ten || t("khongTen"), vang: h.vang_gan_day, so: SO_BUOI_XET })}
                  </label>
                  <button className="btn btn-secondary btn-small" type="submit">{t("traCho")}</button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
