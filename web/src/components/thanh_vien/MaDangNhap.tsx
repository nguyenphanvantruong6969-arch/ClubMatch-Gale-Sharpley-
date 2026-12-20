import ThongBao from "@/components/hoc_ky/ThongBao";
import type { TinhTrangMa } from "@/lib/ma_ca_nhan/du_lieu";

/** MD3: phát mã đăng nhập cá nhân và cấp lại. Mỗi nút gửi form tới route PDF; phiếu tải về ngay, trang giữ nguyên. */
export default function MaDangNhap({ t, an, tinhTrang, daCauHinh }: {
  t: (k: string, v?: Record<string, string | number>) => string;
  an: (extra?: Record<string, string>) => React.ReactNode;
  tinhTrang: TinhTrangMa;
  daCauHinh: boolean;
}) {
  const chua = tinhTrang.tong - tinhTrang.coMa;
  const URL_PHAT = "/api/ma-dang-nhap/phat";
  return (
    <section className="section" aria-labelledby="ma-ca-nhan">
      <h2 id="ma-ca-nhan">{t("title")}</h2>
      <p className="muted">{t("moTa")}</p>
      {!daCauHinh && <ThongBao loai="info" tieuDe={t("chuaCauHinh")} />}
      <p>{t("dem", { co: tinhTrang.coMa, tong: tinhTrang.tong })}</p>
      {chua > 0 ? (
        <form method="post" action={URL_PHAT}>
          {an({ che_do: "moi" })}
          <button type="submit" className="btn btn-primary" disabled={!daCauHinh}>{t("nutPhat", { n: chua })}</button>
        </form>
      ) : (
        tinhTrang.tong > 0 && <p className="muted">{t("daDuHet")}</p>
      )}
      {tinhTrang.coMa > 0 && (
        <>
          <h3>{t("capLaiTitle")}</h3>
          <p className="muted">{t("capLaiMoTa")}</p>
          {tinhTrang.lop.length > 0 && (
            <form method="post" action={URL_PHAT} className="form-row">
              {an({ che_do: "lop" })}
              <div className="field">
                <label htmlFor="md-lop">{t("chonLop")}</label>
                <select id="md-lop" name="lop" required defaultValue="">
                  <option value="" disabled />
                  {tinhTrang.lop.map((l) => (<option key={l} value={l}>{l}</option>))}
                </select>
              </div>
              <button type="submit" className="btn btn-secondary" disabled={!daCauHinh}>{t("nutCapLaiLop")}</button>
            </form>
          )}
          <form method="post" action={URL_PHAT} className="form-row">
            {an({ che_do: "nguoi" })}
            <div className="field">
              <label htmlFor="md-ma-hs">{t("maHs")}</label>
              <input id="md-ma-hs" name="ma_hs" type="text" required maxLength={64} pattern="[A-Za-z0-9._\-]{1,64}" autoComplete="off" />
            </div>
            <button type="submit" className="btn btn-secondary" disabled={!daCauHinh}>{t("nutCapLaiNguoi")}</button>
          </form>
        </>
      )}
    </section>
  );
}
