import { getTranslations, setRequestLocale } from "next-intl/server";
import ThongBao from "@/components/hoc_ky/ThongBao";
import BatThongBaoDay from "@/components/thong_bao/BatThongBaoDay";
import TinNhanKhach from "@/components/TinNhanKhach";
import { NS_TRANG } from "@/i18n/tin_nhan_khach";
import TrangCan from "@/components/hoc_ky/TrangCan";
import { Link, redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/config";
import { layPhien } from "@/lib/auth/phien";
import { hrefCong, SLUG, UUID } from "@/lib/portal/dieu_huong";
import { privateMetadata } from "@/lib/seo";
import { docThongBao, khoaNoiDung, thamSoNoiDung } from "@/lib/thong_bao/du_lieu";
import { daDocAction } from "./actions";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import { lopNut } from "@/components/ui/Button";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return privateMetadata(locale, "/notifications");
}

/** B2: hộp thông báo trong ứng dụng (biên nhận, nhắc hạn, lời nhắc của trường). Đọc trong ứng dụng thì không nhận thư nhắc. */
export default async function Page({ params, searchParams }: {
  params: Promise<{ locale: string }>; searchParams: Promise<{ loi?: string }>;
}) {
  const { locale } = await params;
  const sp = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "thongBao" });
  const th = await getTranslations({ locale, namespace: "hocKy" });
  const tk = await getTranslations({ locale, namespace: "bs1" });
  const p = await layPhien();
  if ("loi" in p) {
    if (p.loi === "canDangNhap") return redirect({ href: "/sign-in", locale: locale as Locale });
    return <TrangCan tieuDe={th(`${p.loi}.title`)} noiDung={th(`${p.loi}.body`)} />;
  }
  const r = await docThongBao(p.rest);
  if (!r.ok || !r.data) return <TrangCan tieuDe={t("tieuDe")} noiDung={th("loi.loi_chung")} />;
  const { chua_doc, muc } = r.data;
  const ngay = (s: string) => new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(s));
  const loi = sp.loi && /^[a-z_]{1,60}$/.test(sp.loi) ? (th.has(`loi.${sp.loi}` as never) ? th(`loi.${sp.loi}` as never) : th("loi.loi_chung")) : null;
  return (
    <div className="wrap page portal">
      <div className="page-head">
        <h1>{t("tieuDe")}</h1>
        <p className="lede">{chua_doc ? t("chuaDoc", { so: chua_doc }) : t("daDocHet")}</p>
      </div>
      {loi && <ThongBao loai="err" tieuDe={loi} />}
      <TinNhanKhach ns={NS_TRANG.thongBaoDay}><BatThongBaoDay /></TinNhanKhach>
      {chua_doc > 0 && (
        <form action={daDocAction} className="section-head">
          <input type="hidden" name="locale" value={locale} />
          <Button type="submit" kieu="secondary">{t("docHet")}</Button>
        </form>
      )}
      {muc.length === 0 ? (
        <EmptyState tieuDe={t("rong")} />
      ) : (
        <ul className="notice-list">
          {muc.map((m) => {
            const k = khoaNoiDung(m.kind);
            const ts = thamSoNoiDung(m);
            const toi = m.org_slug && SLUG.test(m.org_slug) && k !== "khac";
            return (
              <li key={m.id} className={m.read_at ? "notice-item" : "notice-item is-unread"}>
                <p className="notice-text">
                  {!m.read_at && <span className="visually-hidden">{t("moi")} </span>}
                  {t(`loai.${k}` as never, { hocKy: ts.hocKy || t("hocKyNay"), lan: ts.lan } as never)}
                </p>
                <p className="notice-meta muted">
                  <time dateTime={m.created_at}>{ngay(m.created_at)}</time>
                  {m.org_name ? <> · {m.org_name}</> : null}
                </p>
                <div className="notice-actions">
                  {toi && ["ket_qua_cong_bo", "khieu_nai_tra_loi", "moi_vao_clb", "loi_moi_huy", "vang_canh_bao", "tra_cho_vang", "vong_2_ket_qua", "co_hoi_2_ket_qua", "doi_cho_tay", "thong_bao_clb"].includes(k) && <a href={hrefCong(locale, `/s/${m.org_slug}/ket-qua`)} className={lopNut("secondary", { nho: true })}>{t("xemKetQua")}</a>}
                  {toi && (k === "vong_2_mo" || k === "co_hoi_2_mo") && <a href={hrefCong(locale, `/s/${m.org_slug}/vong-2`)} className={lopNut("secondary", { nho: true })}>{t("xemVong2")}</a>}
                  {toi && k === "khao_sat_tuan3" && <a href={hrefCong(locale, `/s/${m.org_slug}/khao-sat`)} className={lopNut("secondary", { nho: true })}>{tk("chuong.nut")}</a>}
                  {toi && k === "khieu_nai_moi" && typeof m.payload?.term_id === "string" && UUID.test(m.payload.term_id) && (
                    <a href={hrefCong(locale, `/a/${m.org_slug}/hoc-ky/${m.payload.term_id}/khieu-nai`)} className={lopNut("secondary", { nho: true })}>{t("xemKhieuNai")}</a>
                  )}
                  {toi && k === "danh_sach_san_sang" && typeof m.payload?.term_id === "string" && UUID.test(m.payload.term_id) && (
                    <a href={`${hrefCong(locale, `/t/${m.org_slug}/danh-sach`)}?hk=${m.payload.term_id}`} className={lopNut("secondary", { nho: true })}>{t("xemDanhSach")}</a>
                  )}
                  {k === "truong_dang_ky_moi" && <a href={hrefCong(locale, "/super")} className={lopNut("secondary", { nho: true })}>{t("xemDonTruong")}</a>}
                  {k === "truong_bi_tu_choi" && <Link href="/register-school" className={lopNut("secondary", { nho: true })}>{t("xemDonCuaToi")}</Link>}
                  {toi && k === "truong_duoc_duyet" && <a href={hrefCong(locale, `/a/${m.org_slug}`)} className={lopNut("secondary", { nho: true })}>{t("vaoTruong")}</a>}
                  {toi && k === "phu_huynh_lien_ket" && <a href={hrefCong(locale, `/s/${m.org_slug}/phu-huynh`)} className={lopNut("secondary", { nho: true })}>{t("xemPhuHuynh")}</a>}
                  {toi && !["ket_qua_cong_bo", "khieu_nai_tra_loi", "khieu_nai_moi", "danh_sach_san_sang", "moi_vao_clb", "loi_moi_huy", "vang_canh_bao", "tra_cho_vang", "phu_huynh_lien_ket", "phu_huynh_bo_lien_ket", "truong_duoc_duyet", "vong_2_mo", "vong_2_ket_qua", "khao_sat_tuan3", "co_hoi_2_mo", "co_hoi_2_ket_qua", "co_hoi_2_roi_clb", "co_hoi_2_vao_clb", "co_hoi_2_con", "doi_cho_tay", "thong_bao_clb", "dang_nhap_thiet_bi_moi", "ban_can_su", "nhap_thong_bao_clb", "su_kien_de_xuat", "su_kien_duyet", "su_kien_moi", "su_kien_huy"].includes(k) && <Link href={{ pathname: "/s/[org]", params: { org: m.org_slug as string } }} className={lopNut("secondary", { nho: true })}>{t("moDangKy")}</Link>}
                  {toi && k === "ban_can_su" && <a href={hrefCong(locale, `/s/${m.org_slug}/ban-can-su`)} className={lopNut("secondary", { nho: true })}>{t("xemBanCanSu")}</a>}
                  {toi && (k === "su_kien_moi" || k === "su_kien_huy") && <a href={hrefCong(locale, `/s/${m.org_slug}/su-kien`)} className={lopNut("secondary", { nho: true })}>{t("xemSuKien")}</a>}
                  {toi && k === "su_kien_de_xuat" && typeof m.payload?.term_id === "string" && UUID.test(m.payload.term_id) && (
                    <a href={hrefCong(locale, `/a/${m.org_slug}/hoc-ky/${m.payload.term_id}/su-kien`)} className={lopNut("secondary", { nho: true })}>{t("xemSuKien")}</a>
                  )}
                  {toi && k === "su_kien_duyet" && typeof m.payload?.event_id === "string" && UUID.test(m.payload.event_id) && (
                    <a href={hrefCong(locale, m.payload.quan_tri === true && typeof m.payload.term_id === "string" && UUID.test(m.payload.term_id)
                      ? `/a/${m.org_slug}/hoc-ky/${m.payload.term_id}/su-kien/${m.payload.event_id}` : `/t/${m.org_slug}/su-kien/${m.payload.event_id}`)} className={lopNut("secondary", { nho: true })}>{t("xemSuKien")}</a>
                  )}
                  {toi && k === "nhap_thong_bao_clb" && typeof m.payload?.club_id === "string" && UUID.test(m.payload.club_id) && (
                    <a href={hrefCong(locale, `/t/${m.org_slug}/thong-bao-clb/${m.payload.club_id}`)} className={lopNut("secondary", { nho: true })}>{t("xemNhap")}</a>
                  )}
                  {!m.read_at && (
                    <form action={daDocAction}>
                      <input type="hidden" name="locale" value={locale} />
                      <input type="hidden" name="id" value={m.id} />
                      <button type="submit" className={lopNut("secondary", { nho: true })}>{t("danhDau")}</button>
                    </form>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
