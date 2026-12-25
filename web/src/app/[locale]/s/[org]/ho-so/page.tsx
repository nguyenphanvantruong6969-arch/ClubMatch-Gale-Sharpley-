import LienKet from "@/components/LienKet";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
import NutIn from "@/components/chu_nhiem/NutIn";
import TrangCan from "@/components/hoc_ky/TrangCan";
import type { Locale } from "@/i18n/config";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { docOrg } from "@/lib/hoc_ky/du_lieu";
import { docSuKienCuaToi, docThamGiaCuaToi, ngayHien, soGio } from "@/lib/phan_bo/cong_cu_clb";
import { hrefCong, SLUG } from "@/lib/portal/dieu_huong";
import { privateMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const locale = await getLocale();
  return privateMetadata(locale, "/s/[org]");
}

/** QL5: hồ sơ tham gia của chính học sinh. Bản in chỉ gồm phần giáo viên đã xác nhận (và sự kiện đã tổng kết). */
export default async function Page({ params }: { params: Promise<{ org: string }> }) {
  const { org } = await params;
  const locale = await getLocale();
  await requirePortal(locale as Locale, "/s/[org]", org);
  const t = await getTranslations({ locale, namespace: "hocKy.thamGia" });
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const khong = <TrangCan tieuDe={h.giu("khongTimThay.title")} noiDung={h.giu("khongTimThay.body")} />;
  if (!SLUG.test(org)) return khong;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={h.giu(`${p.loi}.title`)} noiDung={h.giu(`${p.loi}.body`)} />;
  const o = await docOrg(p.rest, org);
  if (!o.ok || !o.data) return khong;
  const [r, sk] = await Promise.all([docThamGiaCuaToi(p.rest, o.data.id), docSuKienCuaToi(p.rest, o.data.id)]);
  if (!r.ok || !r.data) return khong;
  const d = r.data;
  const suKien = sk.ok ? sk.data?.da_tham_gia ?? [] : [];
  return (
    <div className="wrap page portal">
      <LienKet className="crumb no-print" href={hrefCong(locale, `/s/${org}`)}>← {t.giu("veCong")}</LienKet>
      <div className="page-head">
        <p className="chi-in">{o.data.name}</p>
        <h1>{t.giu("trangTieuDe")}</h1>
        {d.ho_ten && <p className="lede">{d.ho_ten}</p>}
      </div>
      <div className={suKien.length > 0 || d.chua_xac_nhan.length > 0 ? "hai-cot" : undefined}>
      <div className="cot-chinh">
      {d.xac_nhan.length === 0 ? <p>{t.giu("chuaCoXacNhan")}</p> : (
        <>
          <ul className="notice-list">
            {d.xac_nhan.map((x) => (
              <li key={x.id} className="notice-item">
                <p className="notice-text"><strong>{x.club_name}</strong>, {x.term_name}</p>
                <p>{t.ghep((t, l) => t("dong", { co: x.so_buoi_co_mat, tong: x.so_buoi_tong, gio: soGio(x.so_phut, l), vai: t(`vaiTro.${x.vai_tro}`) }))}</p>
                <p className="muted">{t.ghep((t, l) => t("khoang", { tu: ngayHien(x.tu, l), den: ngayHien(x.den, l) }))}</p>
                {x.so_buoi_co_gio < x.so_buoi_co_mat && <p className="muted">{t.giu("thieuGio", { n: x.so_buoi_co_mat - x.so_buoi_co_gio })}</p>}
                <p className="muted">{t.ghep((t, l) => t("xacNhanBoi", { ten: x.nguoi_xac_nhan || o.data!.name, ngay: ngayHien(x.xac_nhan_luc, l) }))}</p>
              </li>
            ))}
          </ul>
          <div className="row-actions"><NutIn nhan={t.giu("in")} /></div>
        </>
      )}
      </div>
      {(suKien.length > 0 || d.chua_xac_nhan.length > 0) && (
      <div className="cot-phu">
      {suKien.length > 0 && (
        <section className="section" aria-labelledby="su-kien">
          <h2 id="su-kien">{t.giu("suKien")}</h2>
          <ul className="notice-list">
            {suKien.map((s) => (
              <li key={s.id} className="notice-item">
                <p className="notice-text"><strong>{s.ten}</strong></p>
                <p className="muted">{t.ghep((_, l) => [ngayHien(s.ngay, l), s.club_name].join(", "))}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
      {d.chua_xac_nhan.length > 0 && (
        <section className="section no-print" aria-labelledby="tam">
          <h2 id="tam">{t.giu("tamTinh")}</h2>
          <p className="muted">{t.giu("tamTinhMoTa")}</p>
          <ul className="notice-list">
            {d.chua_xac_nhan.map((x) => (
              <li key={`${x.club_name}-${x.term_name}`} className="notice-item">
                <p className="notice-text"><strong>{x.club_name}</strong>, {x.term_name}</p>
                <p>{t.ghep((t, l) => t("dong", { co: x.so_buoi_co_mat, tong: x.so_buoi_tong, gio: soGio(x.so_phut, l), vai: t(`vaiTro.${x.vai_tro}`) }))}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
      </div>
      )}
      </div>
    </div>
  );
}
