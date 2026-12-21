import { getTranslations, setRequestLocale } from "next-intl/server";
import TrangCan from "@/components/hoc_ky/TrangCan";
import KiemCamKet from "@/components/tu_kiem/KiemCamKet";
import { layToken } from "@/lib/auth/phien";
import { UUID } from "@/lib/portal/dieu_huong";
import { docTuKiem } from "@/lib/phan_bo/tu_kiem_doc";
import { privateMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return privateMetadata(locale, "/self-check/[term]");
}

/**
 * BM4: "Tự kiểm kết quả" của một học kỳ. Ai có đường dẫn cũng xem được (không cần đăng nhập): cam kết hạt giống công bố lúc mở cổng;
 * sau khi công bố thêm hạt giống, muối, trình duyệt tự kiểm cam kết, và cách chạy lại động cơ trên gói ẩn danh (thành viên trường tải).
 */
export default async function Page({ params }: { params: Promise<{ locale: string; term: string }> }) {
  const { locale, term } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "tuKiem" });
  const khong = <TrangCan tieuDe={t("khongTimThay.title")} noiDung={t("khongTimThay.body")} />;
  if (!UUID.test(term)) return khong;
  const r = await docTuKiem(term);
  if (!r.ok || !r.data) return khong;
  const d = r.data;
  const daDangNhap = !!(await layToken());
  const fmt = new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-GB", { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
  const giaiDoan = t.has(`giaiDoan.${d.giai_doan}` as never) ? t(`giaiDoan.${d.giai_doan}` as never) : d.giai_doan;
  return (
    <div className="wrap page">
      <div className="page-head">
        <p className="eyebrow">{d.truong ? `${d.truong} · ${d.hoc_ky}` : d.hoc_ky}</p>
        <h1>{t("tieuDe")}</h1>
        <p className="lede">{t("lede")}</p>
        <p className="muted">{t("giaiDoanNay", { gd: giaiDoan })}</p>
      </div>

      <section className="section" aria-labelledby="cam-ket">
        <h2 id="cam-ket">{t("camKet.tieuDe")}</h2>
        {d.cam_ket ? (
          <>
            <p>{t("camKet.moTa", { luc: d.cam_ket_luc ? fmt.format(new Date(d.cam_ket_luc)) : "" })}</p>
            <p><code className="ma-dai">{d.cam_ket}</code></p>
            <p className="muted">{t("camKet.congThuc")}</p>
          </>
        ) : (
          <p className="muted">{t("camKet.khongCo")}</p>
        )}
      </section>

      <section className="section" aria-labelledby="hat-giong">
        <h2 id="hat-giong">{t("hatGiong.tieuDe")}</h2>
        {d.da_cong_bo && d.hat_giong !== null ? (
          <>
            <p>{t("hatGiong.so", { so: d.hat_giong })}</p>
            {d.muoi && <p>{t("hatGiong.muoi")} <code className="ma-dai">{d.muoi}</code></p>}
            {d.cam_ket && d.muoi ? (
              <KiemCamKet hatGiong={d.hat_giong} termId={term} muoi={d.muoi} camKet={d.cam_ket}
                nhan={{ dangTinh: t("hatGiong.dangTinh"), khop: t("hatGiong.khop"), lech: t("hatGiong.lech"),
                  khongTinhDuoc: t("hatGiong.khongTinhDuoc") }} />
            ) : null}
          </>
        ) : (
          <p className="muted">{t("hatGiong.chuaCongBo")}</p>
        )}
      </section>

      <section className="section" aria-labelledby="chay-lai">
        <h2 id="chay-lai">{t("chayLai.tieuDe")}</h2>
        {d.co_goi ? (
          <>
            <p>{t("chayLai.moTa")}</p>
            {daDangNhap ? (
              <p><a className="btn btn-secondary" href={`/api/tu-kiem/${term}`} download>{t("chayLai.tai")}</a></p>
            ) : (
              <p className="muted">{t("chayLai.canDangNhap")}</p>
            )}
            <ol>
              <li>{t("chayLai.b1")}</li>
              <li>{t("chayLai.b2")}</li>
              <li>{t("chayLai.b3")} <code>python scripts/tu_kiem_ket_qua.py tu-kiem-{term}.json</code></li>
            </ol>
            {d.bam_ket_qua && <p className="muted">{t("chayLai.bam")} <code className="ma-dai">{d.bam_ket_qua}</code></p>}
          </>
        ) : (
          <p className="muted">{d.da_cong_bo ? t("chayLai.khongCoGoi") : t("chayLai.chuaCongBo")}</p>
        )}
      </section>
    </div>
  );
}
