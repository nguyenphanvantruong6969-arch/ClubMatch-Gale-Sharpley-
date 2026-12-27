import NutGui from "@/components/ui/NutGui";
import LienKet from "@/components/LienKet";
import { getTranslations } from "@/i18n/dich_may_chu";
import { luuDiemDanhAction, traChoDoVangAction } from "@/app/[locale]/t/[org]/diem-danh/actions";
import { canTraCho, macDinh, NGAY_ISO, SO_BUOI_XET, TRANG_THAI_DD, type DiemDanhClb } from "@/lib/phan_bo/diem_danh";
import { moChoGiaiDoan } from "@/lib/phan_bo/danh_sach_cho";
import { xoaBuoiHoAction } from "@/app/[locale]/cong-cu-clb/actions";
import KhoiBuoiNghi, { BuoiDaNghi } from "@/components/cong_cu_clb/KhoiBuoiNghi";
import { coBuoi } from "@/lib/phan_bo/buoi_nghi";
import { ngayToiBoNghi } from "@/lib/hoc_sinh/trang_chu";
import NhatKyBuoi from "@/components/cong_cu_clb/NhatKyBuoi";
import { BUOI_MAX, ngayThu, type BanCanSu, type NhatKy } from "@/lib/phan_bo/cong_cu_clb";

/**
 * D6, BN2: một buổi của một CLB. Tiêu đề là ngày của buổi; đánh dấu từng em (mặc định có mặt, nên chỉ cần chạm em vắng), lưu;
 * việc ít dùng của buổi là các hàng gấp. Em nào vắng không phép từ 2 trong 3 buổi gần nhất thì có nút trả chỗ (cần đánh dấu xác nhận).
 * Màn hình rộng chia hai cột (`.hai-cot`): bảng điểm danh bên trái; việc của buổi, trả chỗ và `children` (phần cả học kỳ) bên phải.
 * Ngày tới chưa có bảng nên việc của buổi nằm cột chính.
 */
export default async function DiemDanhClbView({ locale, org, ve, d, ngay, nhatKy = null, ban = null, children }: {
  locale: string; org: string; ve: "a" | "t"; d: DiemDanhClb; ngay: string;
  /** QL3 / QL4: nhật ký buổi và ban cán sự; không có thì màn hình như cũ. */
  nhatKy?: NhatKy | null; ban?: BanCanSu | null; children?: React.ReactNode;
}) {
  const t = await getTranslations({ locale, namespace: "diemDanh" });
  const tt = t.long;
  const mo = moChoGiaiDoan(d.term.phase);
  // QL3: có nhật ký thì chọn được ngày tới để soạn kế hoạch (chỉ kế hoạch, chưa điểm danh).
  const toiDa = nhatKy ? new Date(Date.parse(`${d.hom_nay}T00:00:00Z`) + BUOI_MAX.ngayToi * 86400000).toISOString().slice(0, 10) : d.hom_nay;
  const ngayChon = NGAY_ISO.test(ngay) && ngay <= toiDa ? ngay : d.hom_nay;
  const ngayToi = ngayChon > d.hom_nay;
  const an = (name: string, value: string) => <input type="hidden" name={name} value={value} />;
  const chung = <>{an("locale", locale)}{an("org", org)}{an("term", d.term.id)}{an("club", d.clb.id)}{an("ve", ve)}</>;
  const daCo = d.buoi_gan_day.some((b) => b.ngay === ngayChon);
  // SV1: máy chủ chỉ trả 6 buổi đã ghi gần nhất. Ngày cũ hơn thì không biết đã lưu hay chưa, và bảng hiện «có mặt» cho mọi em.
  const cuNhat = d.buoi_gan_day.length >= 6 ? d.buoi_gan_day[d.buoi_gan_day.length - 1].ngay : null;
  const ngoaiGanDay = !daCo && !!cuNhat && ngayChon < cuNhat;
  const canXem = d.hoc_sinh.filter((h) => canTraCho(h.vang_gan_day));
  // BN1: chỉ khi cơ sở dữ liệu đã có `nghi` (chưa chạy migration thì trang như cũ).
  const dsNghi = nhatKy?.nghi;
  const nghi = dsNghi?.find((x) => x.ngay === ngayChon);
  // NC1: buổi tới bỏ qua ngày nhà trường cho nghỉ (buổi câu lạc bộ tự báo nghỉ vẫn giữ để còn mở lại).
  const ke = nhatKy?.lich ? ngayToiBoNghi(nhatKy.lich, (dsNghi ?? []).filter((x) => x.chung), new Date()).toi : null;
  const khongCoBuoi = !!dsNghi && !coBuoi(nhatKy!, ngayChon);
  const buoiKe = dsNghi && ke?.loai === "ngay" && ke.ngay !== ngayChon && ke.ngay <= toiDa ? ke.ngay : null;
  const lienKetKe = buoiKe && <LienKet className="cham" href={`?ngay=${buoiKe}`}>{t.ghep((t, l) => t(dsNghi?.some((x) => x.ngay === buoiKe) ? "buoiKeNghi" : "buoiKe", { ngay: ngayThu(buoiKe, l) }))}</LienKet>;
  const coNghi = !!dsNghi && !khongCoBuoi && ngayChon >= d.hom_nay;
  const soNhan = nhatKy?.so_nhan ?? d.hoc_sinh.length;
  const anBuoi = <>{chung}{an("ngay", ngayChon)}{an("trang", "buoi")}</>;
  // Không có em nào hoặc ngoài giai đoạn điểm danh: chỉ một câu, không chia cột.
  if (d.hoc_sinh.length === 0 || !mo) return <><p>{d.hoc_sinh.length === 0 ? t.giu("khongCoEm") : t.giu("ngoaiGiaiDoan")}</p>{children}</>;
  const viecBuoi = !nghi && (nhatKy || coNghi) && (
    <div className="hang-gap-ds" id="viec-buoi" key={ngayChon}>
      {nhatKy && <NhatKyBuoi locale={locale} d={nhatKy} ngay={ngayChon} an={anBuoi} />}
      {coNghi && (
        <KhoiBuoiNghi locale={locale} ngay={ngayChon} clb={d.clb.name} soNhan={soNhan}
          daDiemDanh={daCo} phong={nhatKy?.buoi.find((x) => x.ngay === ngayChon)?.dia_diem ?? ""} an={anBuoi} />
      )}
    </div>
  );
  return (
    <div className="hai-cot">
      <div className="cot-chinh">
        <section className="section" aria-labelledby="ghi">
          <div className="dau-buoi">
            <h2 id="ghi">{t.ghep((_, l) => ngayThu(ngayChon, l))}</h2>
            <details className="gy-mo">
              <summary>{t.giu("doiNgay")}</summary>
              <form method="get" className="form-row">
                <label htmlFor="dd-ngay-xem">{t.giu("ngay")}</label>
                <input id="dd-ngay-xem" type="date" name="ngay" defaultValue={ngayChon} max={toiDa} />
                <button className="link-btn" type="submit">{t.giu("chonNgay")}</button>
              </form>
            </details>
          </div>
          {((khongCoBuoi && !nghi) || (lienKetKe && !nghi?.chung)) && (
            <p>
              {khongCoBuoi && !nghi && <>{t.giu("khongCoBuoi")}{" "}</>}
              {lienKetKe}
            </p>
          )}
          {nghi ? (
            <>
              <BuoiDaNghi locale={locale} nghi={nghi} clb={d.clb.name} soNhan={soNhan} homNay={d.hom_nay} an={anBuoi} />
              {nghi.chung && lienKetKe && <p>{lienKetKe}</p>}
            </>
          ) : (
          <>
          {ngayToi ? <p className="muted">{t.giu("ngayToi")}</p> : (
          <>
          {daCo ? <p className="muted">✓ {t.giu("daCoBuoi")}</p> : <p><strong>{t.giu(ngoaiGanDay ? "cuHonGanDay" : "chuaLuu")}</strong></p>}
          {coNghi && <p className="lk-viec"><a className="cham" href="#viec-buoi">{t.giu(daCo ? "toiDoiPhong" : "toiNghi")}</a></p>}
          {ban?.buoi_ho.includes(ngayChon) && (
            <form action={xoaBuoiHoAction} className="row-actions">
              {chung}{an("ngay", ngayChon)}{an("trang", "buoi")}
              <span className="muted">{t.giu("banGhi")}</span>
              <NutGui className="btn btn-secondary">{t.giu("xoaBuoi")}</NutGui>
            </form>
          )}
          <form action={luuDiemDanhAction}>
            {chung}{an("ngay", ngayChon)}
            <div className="table-wrap bang-du bang-dd" tabIndex={0}>
              <table className="progress-table">
                <caption className="visually-hidden">{t.giu("ghiTieuDe")}</caption>
                <thead>
                  <tr>
                    <th scope="col">{t.giu("cot.ten")}</th>
                    {TRANG_THAI_DD.map((s) => <th key={s} scope="col">{tt.giu(`cotTrangThai.${s}`)}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {d.hoc_sinh.map((h) => {
                    const md = macDinh(d, ngayChon, h.membership_id);
                    return (
                      <tr key={h.membership_id}>
                        <th scope="row">{h.ten || t.giu("khongTen")}<span className="ten-phu">{[h.lop, h.ma].filter(Boolean).join(", ")}</span></th>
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
            <div className="row-actions"><NutGui className="btn btn-primary">{t.giu("luu")}</NutGui></div>
          </form>
          </>
          )}
          {ngayToi && viecBuoi}
          </>
          )}
        </section>
      </div>
      <div className="cot-phu">
      {!ngayToi && viecBuoi}
      {canXem.length > 0 && (
        <section className="section" aria-labelledby="tra-cho">
          <h2 id="tra-cho">{t.giu("traChoTieuDe")}</h2>
          <p className="muted">{t.giu("traChoMoTa")}</p>
          <ul className="notice-list">
            {canXem.map((h) => (
              <li key={h.membership_id} className="notice-item">
                <form action={traChoDoVangAction} className="form-row">
                  {chung}{an("ms", h.membership_id)}
                  <label>
                    <input type="checkbox" name="xac_nhan" value="1" required />{" "}
                    {t.ghep((t) => t("traChoXacNhan", { ten: h.ten || t("khongTen"), vang: h.vang_gan_day, so: SO_BUOI_XET }))}
                  </label>
                  <NutGui className="btn btn-secondary">{t.giu("traCho")}</NutGui>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}
      {children}
      </div>
    </div>
  );
}
