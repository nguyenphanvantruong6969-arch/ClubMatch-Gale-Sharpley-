import { getTranslations, setRequestLocale } from "next-intl/server";
import FlashView from "@/components/hoc_ky/Flash";
import TrangCan from "@/components/hoc_ky/TrangCan";
import { redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/config";
import { layPhien } from "@/lib/auth/phien";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { docCon, trangThaiBuoi } from "@/lib/phu_huynh/du_lieu";
import { docFlash } from "@/lib/portal/dieu_huong";
import { privateMetadata } from "@/lib/seo";
import { conCoTheXoa, soNgayCon } from "@/lib/luu_giu/yeu_cau_xoa";
import { boLienKetAction, huyXoaConAction, lienKetAction, xoaConAction } from "./actions";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return privateMetadata(locale, "/parent");
}

/**
 * D5: trang của phụ huynh. Nhập mã con tạo (kèm đồng ý), rồi xem chỉ đọc: con vào CLB nào mỗi buổi, nguyện vọng mấy,
 * số buổi có mặt và vắng. Phụ huynh không sửa được gì của con.
 */
export default async function Page({ params, searchParams }: {
  params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  const sp = await searchParams;
  const flash = docFlash(sp);
  setRequestLocale(locale);
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const t = await getTranslations({ locale, namespace: "phuHuynh" });
  const nhap = await getTranslations({ locale, namespace: "draft" });
  const hh = (k: string, v?: Record<string, string | number>) => h(k as never, v as never);
  const p = await layPhien();
  if ("loi" in p) {
    if (p.loi === "canDangNhap") return redirect({ href: { pathname: "/sign-in", query: { tu: "phu-huynh" } }, locale: locale as Locale });
    return <TrangCan tieuDe={h(`${p.loi}.title`)} noiDung={h(`${p.loi}.body`)} />;
  }
  const r = await docCon(p.rest);
  if (!r.ok || !r.data) return <TrangCan tieuDe={t("tieuDe")} noiDung={moTaLoi(hh, r.errors[0] ?? { code: "loi_chung", params: {} }, (k) => h.has(k as never))} />;
  const con = r.data;
  const nhieuTruong = new Set((con ?? []).map((c) => c.org.slug)).size > 1;
  // LT2: con đã liên kết (đã xác minh) mà phụ huynh có thể yêu cầu xoá dữ liệu.
  const cx = await conCoTheXoa(p.rest);
  const conXoa = cx.ok ? cx.data ?? [] : [];
  const tx = await getTranslations({ locale, namespace: "xoaDuLieu" });
  const an = (ten: string, v: string) => <input type="hidden" name={ten} value={v} />;
  return (
    <div className="wrap page portal">
      <div className="page-head">
        <h1>{t("tieuDe")}</h1>
        <p className="lede">{t("lede")}</p>
      </div>
      <FlashView flash={flash} t={hh} coMa={(k) => h.has(k as never)} nhanGiaiDoan={(g) => hh(`giaiDoan.${g}`)} />
      {con.map((c) => (
        <section key={`${c.student_user_id}-${c.org.slug}`} className="section" aria-labelledby={`con-${c.student_user_id}`}>
          <h2 id={`con-${c.student_user_id}`}>
            {c.ten || t("conKhongTen")}
            {(c.lop || nhieuTruong) && <span className="muted">, {[c.lop ? t("lop", { lop: c.lop }) : "", nhieuTruong ? c.org.name : ""].filter(Boolean).join(", ")}</span>}
          </h2>
          {!c.hoc_ky ? (
            <p className="muted">{t("chuaCongBo")}</p>
          ) : (
            <>
              <p>{c.hoc_ky.name}</p>
              {c.hoc_ky.buoi.length === 0 ? (
                <p className="muted">{t("khongCoBuoi")}</p>
              ) : (
                <div className="table-wrap bang-ph">
                  <table className="progress-table">
                    <thead>
                      <tr>
                        <th scope="col">{t("cot.buoi")}</th>
                        <th scope="col">{t("cot.clb")}</th>
                        <th scope="col" className="cot-so nowrap">{t("cot.coMat")}</th>
                        <th scope="col" className="cot-so">{t("cot.vang")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {c.hoc_ky.buoi.map((b, i) => {
                        const tt = trangThaiBuoi(b);
                        return (
                          <tr key={i}>
                            <th scope="row" className="nowrap">{b.label}</th>
                            <td className="cot-ten">
                              {b.club_name ?? t("chuaCoCho")}
                              {tt.loai === "nv" && <span className="muted">, {t("nguyenVong", { nv: tt.nv })}</span>}
                              {tt.loai === "tuDo" && <span className="muted">, {t("tuDo")}</span>}
                            </td>
                            <td className="cot-so">{b.co_mat}</td>
                            <td className="cot-so">{b.vang_phep > 0 ? t("vangCoPhep", { vang: b.vang, phep: b.vang_phep }) : b.vang}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
          <form action={boLienKetAction} className="row-actions">
            {an("locale", locale)}{an("hoc_sinh", c.student_user_id)}
            <button type="submit" className="btn btn-secondary btn-small">{t("thoiTheoDoi")}</button>
          </form>
        </section>
      ))}
      <div className="hang-gap-ds">
      {/* Đã liên kết con thì nhập thêm mã là việc hiếm; mở sẵn khi chưa có con, khi đang điền mã từ liên kết hoặc vừa gặp lỗi. */}
      <details className="hang-gap" open={con.length === 0 || !!sp.ma || (!!flash && !("ok" in flash))}>
        <summary><span>{con.length ? t("nhap.themCon") : t("nhap.tieuDe")}</span></summary>
        <div className="hang-gap-than">
        <p className="muted">{t("nhap.moTa")}</p>
        <form action={lienKetAction} className="consent-form">
          {an("locale", locale)}
          <div className="field">
            <label htmlFor="ma">{t("nhap.ma")}</label>
            <input id="ma" name="ma" type="text" required minLength={8} maxLength={11} autoComplete="off" autoCapitalize="characters"
              spellCheck={false} className="invite-code" defaultValue={typeof sp.ma === "string" ? sp.ma.slice(0, 11) : ""} />
            <span className="hint">{t("nhap.maHint")}</span>
          </div>
          <div className="field">
            <label>
              <input type="checkbox" name="dong_y" value="1" required /> {t("nhap.dongY")}
            </label>
            <span className="hint">{t("nhap.dongYChiTiet")} {nhap("banner")}</span>
          </div>
          <button type="submit" className="btn btn-primary">{t("nhap.nut")}</button>
        </form>
        </div>
      </details>
      </div>
      {conXoa.length > 0 && (
        <div className="hang-gap-ds">
        <details className="hang-gap" open={conXoa.some((c) => c.yeu_cau)}>
          <summary><span>{tx("phTieuDe")}</span></summary>
          <div className="hang-gap-than">
          <p className="muted">{tx("phMoTa")}</p>
          <ul className="list-rows">
            {conXoa.map((c) => (
              <li key={c.membership_id} className="list-row">
                <span><strong>{c.ten || t("conKhongTen")}</strong> <span className="muted">{c.org_name}</span>
                  {c.yeu_cau && <><br /><span className="muted">{tx("phDaYeuCau", { n: soNgayCon(c.yeu_cau.xoa_luc) })}</span></>}
                </span>
                {c.yeu_cau ? (
                  <form action={huyXoaConAction} className="row-actions">
                    {an("locale", locale)}{an("id", c.yeu_cau.id)}
                    <button type="submit" className="btn btn-secondary btn-small">{tx("huy")}</button>
                  </form>
                ) : (
                  <form action={xoaConAction} className="row-actions">
                    {an("locale", locale)}{an("membership", c.membership_id)}
                    <label><input type="checkbox" name="hieu" value="1" required /> {tx("phHieu")}</label>
                    <button type="submit" className="btn btn-secondary btn-small">{tx("phGui")}</button>
                  </form>
                )}
              </li>
            ))}
          </ul>
          </div>
        </details>
        </div>
      )}
    </div>
  );
}
