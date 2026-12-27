import { ngayGio } from "@/i18n/ngay_gio";
import NutGui from "@/components/ui/NutGui";
import LienKet from "@/components/LienKet";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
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
import { chiaNhom, tachCau } from "@/lib/thong_bao/nhom";
import { bayGio } from "@/lib/lam_bai/du_lieu";
import EmptyState from "@/components/ui/EmptyState";

import { ngayGon } from "@/lib/lich/ngay_nghi";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const locale = await getLocale();
  return privateMetadata(locale, "/notifications");
}

/** B2: hộp thông báo trong ứng dụng (biên nhận, nhắc hạn, lời nhắc của trường). Đọc trong ứng dụng thì không nhận thư nhắc. */
export default async function Page({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const locale = await getLocale();
  const tho = await searchParams;
  const sp = { loi: typeof tho.loi === "string" ? tho.loi : undefined };
  const t = await getTranslations({ locale, namespace: "thongBao" });
  const th = await getTranslations({ locale, namespace: "hocKy" });
  const tk = await getTranslations({ locale, namespace: "bs1" });
  const p = await layPhien();
  if ("loi" in p) {
    if (p.loi === "canDangNhap") return redirect({ href: "/sign-in", locale: locale as Locale });
    return <TrangCan tieuDe={th.giu(`${p.loi}.title`)} noiDung={th.giu(`${p.loi}.body`)} />;
  }
  const r = await docThongBao(p.rest);
  if (!r.ok || !r.data) return <TrangCan tieuDe={t.giu("tieuDe")} noiDung={th.giu("loi.loi_chung")} />;
  const { chua_doc, muc } = r.data;
  const nhom = chiaNhom(muc, bayGio());
  // Tên trường chỉ giúp phân biệt khi hộp thư có thông báo của nhiều trường.
  const nhieuTruong = new Set(muc.map((m) => m.org_slug).filter(Boolean)).size > 1;
  const ngay = ngayGio(locale, { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
  const loi = sp.loi && /^[a-z_]{1,60}$/.test(sp.loi) ? th.giu(th.has(`loi.${sp.loi}` as never) ? `loi.${sp.loi}` as never : "loi.loi_chung") : null;
  // NC1: «ngày 5/1» hoặc «từ 5/1 đến 18/1», viết theo từng ngôn ngữ.
  const khoangNghi = (t: (k: never, p: never) => string, n: { tu: string; den: string }, l: string) =>
    t((n.tu === n.den ? "motNgay" : "khoang") as never, { tu: ngayGon(n.tu, l), den: ngayGon(n.den, l) } as never);
  return (
    <div className="wrap page portal">
      <div className="page-head tb-dau">
        <div>
          <h1>{t.giu("tieuDe")}</h1>
          {muc.length > 0 && <p className="lede">{chua_doc ? t.giu("chuaDoc", { so: chua_doc }) : t.giu("daDocHet")}</p>}
        </div>
        {chua_doc > 0 && (
          <form action={daDocAction}>
            <input type="hidden" name="locale" value={locale} />
            <NutGui className="btn btn-secondary">{t.giu("docHet")}</NutGui>
          </form>
        )}
      </div>
      {loi && <ThongBao loai="err" tieuDe={loi} />}
      {/* PM3: cài đặt đứng trước danh sách; ở cuối 50 thông báo thì không ai thấy. */}
      <TinNhanKhach ns={NS_TRANG.thongBaoDay}><BatThongBaoDay /></TinNhanKhach>
      {muc.length === 0 && <EmptyState tieuDe={t.giu("rong")} moTa={t.giu("rongMoTa")} />}
      {nhom.map((g) => (
        <section key={g.nhom} className="tb-nhom">
          <h2 className={nhom.length > 1 || g.nhom === "quanTrong" ? undefined : "visually-hidden"}>{t.giu(`nhom.${g.nhom}`)}</h2>
          <ul className="notice-list d-hang">
            {g.muc.map((m) => {
              const k = khoaNoiDung(m.kind);
              const ts = thamSoNoiDung(m);
              const toi = m.org_slug && SLUG.test(m.org_slug) && k !== "khac";
              return (
                <li key={m.id} className={m.read_at ? "notice-item" : "notice-item is-unread"}>
                  <p className="notice-text">{t.doan((t, l) => {
                    const khoa = k === "ngay_nghi_huy" && m.payload?.mot_phan === true ? "ngay_nghi_huy_mot_phan" : k;
                    const c = tachCau((hocKy, ten) => t(`loai.${khoa}` as never, { hocKy, lan: ts.lan, ...(ts.nghi && { ten, khoang: khoangNghi(t, ts.nghi, l) }) } as never), ts.hocKy || t("hocKyNay"), ts.nghi?.ten);
                    return <>{!m.read_at && <span className="visually-hidden">{t("moi")} </span>}<span className="tb-ten">{c.dau}</span>{c.sau && <> <span className="tb-sau">{c.sau}</span></>}</>;
                  })}</p>
                  <p className="notice-meta muted">
                    <time dateTime={m.created_at}>{ngay.giu(m.created_at)}</time>
                    {nhieuTruong && m.org_name ? <>, {m.org_name}</> : null}
                  </p>
                  <div className="notice-actions">
                    {toi && ["ket_qua_cong_bo", "khieu_nai_tra_loi", "moi_vao_clb", "loi_moi_huy", "vang_canh_bao", "tra_cho_vang", "vong_2_ket_qua", "co_hoi_2_ket_qua", "doi_cho_tay", "thong_bao_clb"].includes(k) && <LienKet href={hrefCong(locale, `/s/${m.org_slug}/ket-qua`)} className="cham">{t.giu("xemKetQua")}</LienKet>}
                    {toi && (k === "vong_2_mo" || k === "co_hoi_2_mo") && <LienKet href={hrefCong(locale, `/s/${m.org_slug}/vong-2`)} className="cham">{t.giu("xemVong2")}</LienKet>}
                    {toi && k === "khao_sat_tuan3" && <LienKet href={hrefCong(locale, `/s/${m.org_slug}/khao-sat`)} className="cham">{tk.giu("chuong.nut")}</LienKet>}
                    {toi && k === "khieu_nai_moi" && typeof m.payload?.term_id === "string" && UUID.test(m.payload.term_id) && (
                      <LienKet href={hrefCong(locale, `/a/${m.org_slug}/hoc-ky/${m.payload.term_id}/khieu-nai`)} className="cham">{t.giu("xemKhieuNai")}</LienKet>
                    )}
                    {toi && k === "danh_sach_san_sang" && typeof m.payload?.term_id === "string" && UUID.test(m.payload.term_id) && (
                      <LienKet href={`${hrefCong(locale, `/t/${m.org_slug}/danh-sach`)}?hk=${m.payload.term_id}`} className="cham">{t.giu("xemDanhSach")}</LienKet>
                    )}
                    {k === "truong_dang_ky_moi" && <LienKet href={hrefCong(locale, "/super")} className="cham">{t.giu("xemDonTruong")}</LienKet>}
                    {k === "truong_bi_tu_choi" && <Link href="/register-school" className="cham">{t.giu("xemDonCuaToi")}</Link>}
                    {toi && k === "truong_duoc_duyet" && <LienKet href={hrefCong(locale, `/a/${m.org_slug}`)} className="cham">{t.giu("vaoTruong")}</LienKet>}
                    {toi && k === "phu_huynh_lien_ket" && <LienKet href={hrefCong(locale, `/s/${m.org_slug}/phu-huynh`)} className="cham">{t.giu("xemPhuHuynh")}</LienKet>}
                    {toi && !["ket_qua_cong_bo", "khieu_nai_tra_loi", "khieu_nai_moi", "danh_sach_san_sang", "moi_vao_clb", "loi_moi_huy", "vang_canh_bao", "tra_cho_vang", "phu_huynh_lien_ket", "phu_huynh_bo_lien_ket", "truong_duoc_duyet", "vong_2_mo", "vong_2_ket_qua", "khao_sat_tuan3", "co_hoi_2_mo", "co_hoi_2_ket_qua", "co_hoi_2_roi_clb", "co_hoi_2_vao_clb", "co_hoi_2_con", "doi_cho_tay", "thong_bao_clb", "dang_nhap_thiet_bi_moi", "ban_can_su", "nhap_thong_bao_clb", "su_kien_de_xuat", "su_kien_duyet", "su_kien_moi", "su_kien_huy", "ngay_nghi", "ngay_nghi_huy"].includes(k) && <Link href={{ pathname: "/s/[org]", params: { org: m.org_slug as string } }} className="cham">{t.giu("moDangKy")}</Link>}
                    {toi && (k === "ngay_nghi" || k === "ngay_nghi_huy") && (m.payload?.vai === "giao_vien"
                      ? <LienKet href={hrefCong(locale, `/t/${m.org_slug}`)} className="cham">{t.giu("xemClbPhuTrach")}</LienKet>
                      : <Link href={{ pathname: "/s/[org]", params: { org: m.org_slug as string } }} className="cham">{t.giu("xemBuoiToi")}</Link>)}
                    {toi && k === "ban_can_su" && <LienKet href={hrefCong(locale, `/s/${m.org_slug}/ban-can-su`)} className="cham">{t.giu("xemBanCanSu")}</LienKet>}
                    {toi && (k === "su_kien_moi" || k === "su_kien_huy") && <LienKet href={hrefCong(locale, `/s/${m.org_slug}/su-kien`)} className="cham">{t.giu("xemSuKien")}</LienKet>}
                    {toi && k === "su_kien_de_xuat" && typeof m.payload?.term_id === "string" && UUID.test(m.payload.term_id) && (
                      <LienKet href={hrefCong(locale, `/a/${m.org_slug}/hoc-ky/${m.payload.term_id}/su-kien`)} className="cham">{t.giu("xemSuKien")}</LienKet>
                    )}
                    {toi && k === "su_kien_duyet" && typeof m.payload?.event_id === "string" && UUID.test(m.payload.event_id) && (
                      <LienKet href={hrefCong(locale, m.payload.quan_tri === true && typeof m.payload.term_id === "string" && UUID.test(m.payload.term_id)
                        ? `/a/${m.org_slug}/hoc-ky/${m.payload.term_id}/su-kien/${m.payload.event_id}` : `/t/${m.org_slug}/su-kien/${m.payload.event_id}`)} className="cham">{t.giu("xemSuKien")}</LienKet>
                    )}
                    {toi && k === "nhap_thong_bao_clb" && typeof m.payload?.club_id === "string" && UUID.test(m.payload.club_id) && (
                      <LienKet href={hrefCong(locale, `/t/${m.org_slug}/thong-bao-clb/${m.payload.club_id}`)} className="cham">{t.giu("xemNhap")}</LienKet>
                    )}
                    {!m.read_at && (
                      <form action={daDocAction}>
                        <input type="hidden" name="locale" value={locale} />
                        <input type="hidden" name="id" value={m.id} />
                        <NutGui className="link-btn">{t.giu("danhDau")}</NutGui>
                      </form>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
