import { ngayGio } from "@/i18n/ngay_gio";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
import TrangCan from "@/components/hoc_ky/TrangCan";
import HangGap from "@/components/cong_cu_clb/HangGap";
import KiemCamKet from "@/components/tu_kiem/KiemCamKet";
import { layToken } from "@/lib/auth/phien";
import { UUID } from "@/lib/portal/dieu_huong";
import { docTuKiem } from "@/lib/phan_bo/tu_kiem_doc";
import { privateMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const locale = await getLocale();
  return privateMetadata(locale, "/self-check/[term]");
}

/**
 * BM4: "Tự kiểm kết quả" của một học kỳ. Ai có đường dẫn cũng xem được (không cần đăng nhập): cam kết hạt giống công bố lúc mở cổng;
 * sau khi công bố thêm hạt giống, muối, trình duyệt tự kiểm cam kết, và cách chạy lại động cơ trên gói ẩn danh (thành viên trường tải).
 */
export default async function Page({ params }: { params: Promise<{ term: string }> }) {
  const { term } = await params;
  const locale = await getLocale();
  const t = await getTranslations({ locale, namespace: "tuKiem" });
  const khong = <TrangCan tieuDe={t.giu("khongTimThay.title")} noiDung={t.giu("khongTimThay.body")} />;
  if (!UUID.test(term)) return khong;
  const r = await docTuKiem(term);
  if (!r.ok || !r.data) return khong;
  const d = r.data;
  const daDangNhap = !!(await layToken());
  const fmt = ngayGio(locale, { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Ho_Chi_Minh" });
  const hatGiong = d.da_cong_bo ? d.hat_giong : null;
  const kiemDuoc = hatGiong !== null && !!d.cam_ket && !!d.muoi;
  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>{t.giu("tieuDe")}</h1>
        <p className="muted">{d.truong ? `${d.truong}, ${d.hoc_ky}` : d.hoc_ky}</p>
      </div>

      {/* AU3: câu trả lời đứng đầu; mã, muối và cách chạy lại nằm trong hàng gấp cho người muốn tự tính. */}
      <section className="section" aria-label={t("tieuDe")}>
        {kiemDuoc ? (
          <KiemCamKet hatGiong={hatGiong!} termId={term} muoi={d.muoi!} camKet={d.cam_ket!}
            nhan={{ dangTinh: t.giu("hatGiong.dangTinh"), khop: t.giu("hatGiong.khop"), lech: t.giu("hatGiong.lech"),
              khongTinhDuoc: t.giu("hatGiong.khongTinhDuoc") }} />
        ) : (
          <p className="so-chinh">{t.giu(d.cam_ket ? "hatGiong.chuaCongBo" : "camKet.khongCo")}</p>
        )}
        {d.cam_ket && d.cam_ket_luc ? <p>{t.ghep((t, l) => t("camKet.moTa", { luc: fmt(d.cam_ket_luc!, l) }))}</p> : null}
      </section>

      <div className="hang-gap-ds">
        {d.cam_ket ? (
          <HangGap nhom="kiem" ten={t.giu("chiTiet")}>
            <p>{t.doan((t) => <>{t("camKet.ma")} <code className="ma-dai">{d.cam_ket}</code></>)}</p>
            {hatGiong !== null && <p>{t.giu("hatGiong.so", { so: hatGiong })}</p>}
            {hatGiong !== null && d.muoi && <p>{t.doan((t) => <>{t("hatGiong.muoi")} <code className="ma-dai">{d.muoi}</code></>)}</p>}
            <p className="muted">{t.giu("camKet.congThuc")}</p>
          </HangGap>
        ) : null}
        <HangGap nhom="kiem" ten={t.giu("chayLai.tieuDe")}>
          {d.co_goi ? (
            <>
              <p>{t.giu("chayLai.moTa")}</p>
              {daDangNhap ? (
                <p><a className="link-btn" href={`/api/tu-kiem/${term}`} download>{t.giu("chayLai.tai")}</a></p>
              ) : (
                <p className="muted">{t.giu("chayLai.canDangNhap")}</p>
              )}
              <ol>
                <li>{t.giu("chayLai.b1")}</li>
                <li>{t.giu("chayLai.b2")}</li>
                <li>{t.doan((t) => <>{t("chayLai.b3")} <code>python scripts/tu_kiem_ket_qua.py tu-kiem-{term}.json</code></>)}</li>
              </ol>
              {d.bam_ket_qua && <p className="muted">{t.doan((t) => <>{t("chayLai.bam")} <code className="ma-dai">{d.bam_ket_qua}</code></>)}</p>}
            </>
          ) : (
            <p className="muted">{d.da_cong_bo ? t.giu("chayLai.khongCoGoi") : t.giu("chayLai.chuaCongBo")}</p>
          )}
        </HangGap>
      </div>
    </div>
  );
}
