import type { Dich } from "@/i18n/giu_cho";
import NutGui from "@/components/ui/NutGui";
import type { TinhTrangMa } from "@/lib/ma_ca_nhan/du_lieu";

/** MD3: phát mã đăng nhập cá nhân và cấp lại (nội dung của một hàng gấp ở trang Thành viên; cảnh báo thiếu khoá nằm ngoài hàng). Mỗi nút gửi form tới route PDF; phiếu tải về ngay, trang giữ nguyên. */
export default function MaDangNhap({ t, an, tinhTrang, daCauHinh }: {
  t: Dich;
  an: (extra?: Record<string, string>) => React.ReactNode;
  tinhTrang: TinhTrangMa;
  daCauHinh: boolean;
}) {
  const chua = tinhTrang.tong - tinhTrang.coMa;
  const URL_PHAT = "/api/ma-dang-nhap/phat";
  return (
    <>
      <p className="muted">{t.giu("moTa")}</p>
      {chua > 0 ? (
        <form method="post" action={URL_PHAT}>
          {an({ che_do: "moi" })}
          <NutGui className="btn btn-secondary" disabled={!daCauHinh}>{t.giu("nutPhat", { n: chua })}</NutGui>
        </form>
      ) : (
        tinhTrang.tong > 0 && <p className="muted">{t.giu("daDuHet")}</p>
      )}
      {tinhTrang.coMa > 0 && (
        <>
          <h3>{t.giu("capLaiTitle")}</h3>
          <p className="muted">{t.giu("capLaiMoTa")}</p>
          {tinhTrang.lop.length > 0 && (
            <form method="post" action={URL_PHAT} className="form-row">
              {an({ che_do: "lop" })}
              <div className="field">
                <label htmlFor="md-lop">{t.giu("chonLop")}</label>
                <select id="md-lop" name="lop" required defaultValue="">
                  <option value="" disabled />
                  {tinhTrang.lop.map((l) => (<option key={l} value={l}>{l}</option>))}
                </select>
              </div>
              <NutGui className="btn btn-secondary" disabled={!daCauHinh}>{t.giu("nutCapLaiLop")}</NutGui>
            </form>
          )}
          <form method="post" action={URL_PHAT} className="form-row">
            {an({ che_do: "nguoi" })}
            <div className="field">
              <label htmlFor="md-ma-hs">{t.giu("maHs")}</label>
              <input id="md-ma-hs" name="ma_hs" type="text" required maxLength={64} pattern="[A-Za-z0-9._\-]{1,64}" autoComplete="off" />
            </div>
            <NutGui className="btn btn-secondary" disabled={!daCauHinh}>{t.giu("nutCapLaiNguoi")}</NutGui>
          </form>
        </>
      )}
    </>
  );
}
