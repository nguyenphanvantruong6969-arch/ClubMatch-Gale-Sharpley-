import NutGui from "@/components/ui/NutGui";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
import FlashView from "@/components/hoc_ky/Flash";
import DoiVai from "@/components/trang/DoiVai";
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

export async function generateMetadata() {
  const locale = await getLocale();
  return privateMetadata(locale, "/parent");
}

/**
 * D5: trang của phụ huynh. Nhập mã con tạo (kèm đồng ý), rồi xem chỉ đọc: con vào CLB nào mỗi buổi, nguyện vọng mấy,
 * số buổi có mặt và vắng. Phụ huynh không sửa được gì của con.
 */
export default async function Page({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const locale = await getLocale();
  const sp = await searchParams;
  const flash = docFlash(sp);
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const t = await getTranslations({ locale, namespace: "phuHuynh" });
  const nhap = await getTranslations({ locale, namespace: "draft" });
  const hh = h.long;
  const p = await layPhien();
  if ("loi" in p) {
    if (p.loi === "canDangNhap") return redirect({ href: { pathname: "/sign-in", query: { tu: "phu-huynh" } }, locale: locale as Locale });
    return <TrangCan tieuDe={h.giu(`${p.loi}.title`)} noiDung={h.giu(`${p.loi}.body`)} />;
  }
  const r = await docCon(p.rest);
  if (!r.ok || !r.data) return <TrangCan tieuDe={t.giu("tieuDe")} noiDung={h.ghep((hh) => moTaLoi(hh as never, r.errors[0] ?? { code: "loi_chung", params: {} }, (k) => h.has(k as never)))} />;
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
        <h1>{t.giu("tieuDe")}</h1>
      </div>
      <DoiVai locale={locale} />
      <FlashView flash={flash} t={hh} coMa={(k) => h.has(k as never)} />
      {con.map((c) => (
        <section key={`${c.student_user_id}-${c.org.slug}`} className="section" aria-labelledby={`con-${c.student_user_id}`}>
          <h2 id={`con-${c.student_user_id}`}>
            {c.ten || t.giu("conKhongTen")}
            {(c.lop || nhieuTruong) && <span className="muted">, {t.ghep((t) => `${[c.lop ? t("lop", { lop: c.lop }) : "", nhieuTruong ? c.org.name : ""].filter(Boolean).join(", ")}`)}</span>}
          </h2>
          {!c.hoc_ky ? (
            <p className="muted">{t.giu("chuaCongBo")}</p>
          ) : (
            <>
              <p>{c.hoc_ky.name}</p>
              {c.hoc_ky.buoi.length === 0 ? (
                <p className="muted">{t.giu("khongCoBuoi")}</p>
              ) : (
                <div className="table-wrap bang-ph" tabIndex={0}>
                  <table className="progress-table">
                    <thead>
                      <tr>
                        <th scope="col">{t.giu("cot.buoi")}</th>
                        <th scope="col">{t.giu("cot.clb")}</th>
                        <th scope="col" className="cot-so nowrap an-hep">{t.giu("cot.coMat")}</th>
                        <th scope="col" className="cot-so an-hep">{t.giu("cot.vang")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {c.hoc_ky.buoi.map((b, i) => {
                        const tt = trangThaiBuoi(b);
                        const vang = b.vang_phep > 0 ? t.giu("vangCoPhep", { vang: b.vang, phep: b.vang_phep }) : b.vang;
                        return (
                          <tr key={i}>
                            <th scope="row" className="nowrap">{b.label}</th>
                            <td className="cot-ten">{t.doan((t) => <>{b.club_name ?? t("chuaCoCho")}
                              {tt.loai === "nv" && <span className="muted">, {t("nguyenVong", { nv: tt.nv })}</span>}
                              {tt.loai === "tuDo" && <span className="muted">, {t("tuDo")}</span>}</>)}
                              <span className="ten-phu chi-hep">{t.ghep((t) => `${t("cot.coMat")}: ${b.co_mat}, ${t("cot.vang")}: ${b.vang_phep > 0 ? t("vangCoPhep", { vang: b.vang, phep: b.vang_phep }) : b.vang}`)}</span></td>
                            <td className="cot-so an-hep">{b.co_mat}</td>
                            <td className="cot-so an-hep">{vang}</td>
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
            <NutGui className="link-btn">{t.giu("thoiTheoDoi")}</NutGui>
          </form>
        </section>
      ))}
      <div className="hang-gap-ds">
      {/* Đã liên kết con thì nhập thêm mã là việc hiếm; mở sẵn khi chưa có con, khi đang điền mã từ liên kết hoặc vừa gặp lỗi. */}
      <details className="hang-gap" open={con.length === 0 || (!!flash && !("ok" in flash))}>
        <summary><span>{con.length ? t.giu("nhap.themCon") : t.giu("nhap.tieuDe")}</span></summary>
        <div className="hang-gap-than">
        <p className="muted">{t.giu("nhap.moTa")}</p>
        <form action={lienKetAction} className="consent-form">
          {an("locale", locale)}
          <div className="field">
            <label htmlFor="ma">{t.giu("nhap.ma")}</label>
            <input id="ma" name="ma" type="text" required minLength={8} maxLength={11} autoComplete="off" autoCapitalize="characters"
              spellCheck={false} className="invite-code" />
            <span className="hint">{t.giu("nhap.maHint")}</span>
          </div>
          <div className="field">
            <label>
              <input type="checkbox" name="dong_y" value="1" required /> {t.giu("nhap.dongY")}
            </label>
            <span className="hint">{t.ghep((t, l) => `${t("nhap.dongYChiTiet")} ${nhap.o(l)("banner")}`)}</span>
          </div>
          <NutGui className="btn btn-primary">{t.giu("nhap.nut")}</NutGui>
        </form>
        </div>
      </details>
      </div>
      {conXoa.length > 0 && (
        <div className="hang-gap-ds">
        <details className="hang-gap" open={conXoa.some((c) => c.yeu_cau)}>
          <summary><span>{tx.giu("phTieuDe")}</span></summary>
          <div className="hang-gap-than">
          <p className="muted">{tx.giu("phMoTa")}</p>
          <ul className="list-rows">
            {conXoa.map((c) => (
              <li key={c.membership_id} className="list-row">
                <span><strong>{c.ten || t.giu("conKhongTen")}</strong> <span className="muted">{c.org_name}</span>
                  {c.yeu_cau && <><br /><span className="muted">{tx.giu("phDaYeuCau", { n: soNgayCon(c.yeu_cau.xoa_luc) })}</span></>}
                </span>
                {c.yeu_cau ? (
                  <form action={huyXoaConAction} className="row-actions">
                    {an("locale", locale)}{an("id", c.yeu_cau.id)}
                    <NutGui className="link-btn">{tx.giu("huy")}</NutGui>
                  </form>
                ) : (
                  <form action={xoaConAction} className="row-actions">
                    {an("locale", locale)}{an("membership", c.membership_id)}
                    <label><input type="checkbox" name="hieu" value="1" required /> {tx.giu("phHieu")}</label>
                    <NutGui className="btn btn-secondary">{tx.giu("phGui")}</NutGui>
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
