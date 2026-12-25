import LienKet from "@/components/LienKet";
import { getTranslations, setRequestLocale } from "next-intl/server";
import TrangCan from "@/components/hoc_ky/TrangCan";
import { layPhien } from "@/lib/auth/phien";
import { docHocKy, docOrg } from "@/lib/hoc_ky/du_lieu";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { docClbDiemDanh } from "@/lib/phan_bo/diem_danh";
import { hrefCong, SLUG, UUID } from "@/lib/portal/dieu_huong";
import { chanChuaDongY } from "@/lib/dong_y/chan";
import type { Locale } from "@/i18n/config";

export const dynamic = "force-dynamic";

/** NF2: admin chọn một CLB của học kỳ để xem hoặc gửi thông báo. */
export default async function Page({ params }: { params: Promise<{ locale: string; org: string; term: string }> }) {
  const { locale, org, term } = await params;
  setRequestLocale(locale);
  await chanChuaDongY(locale as Locale); // PX29: chưa đồng ý thì không đọc và không gửi dữ liệu
  const t = await getTranslations({ locale, namespace: "thongBaoClb" });
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const hh = (k: string, v?: Record<string, string | number>) => h(k as never, v as never);
  const khong = <TrangCan tieuDe={h("khongTimThay.title")} noiDung={h("khongTimThay.body")} />;
  if (!SLUG.test(org) || !UUID.test(term)) return khong;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={h(`${p.loi}.title`)} noiDung={h(`${p.loi}.body`)} />;
  const [o, hk, r] = await Promise.all([docOrg(p.rest, org), docHocKy(p.rest, term), docClbDiemDanh(p.rest, term)]);
  if (!o.ok || !o.data || !hk.ok || !hk.data || hk.data.org_id !== o.data.id) return khong;
  if (!r.ok || !r.data) return <TrangCan tieuDe={t("tieuDe")} noiDung={moTaLoi(hh, r.errors[0] ?? { code: "loi_chung", params: {} }, (k) => h.has(k as never))} />;
  return (
    <div className="wrap page portal">
      <LienKet className="crumb" href={hrefCong(locale, `/a/${org}/hoc-ky/${term}/phan-bo`)}>← {hk.data.name}</LienKet>
      <div className="page-head">
        <h1>{t("tieuDe")}</h1>
      </div>
      {r.data.clb.length === 0 ? <p>{t("khongCoClb")}</p> : (
        <ul className="notice-list">
          {r.data.clb.map((c) => (
            <li key={c.id} className="notice-item">
              <LienKet href={hrefCong(locale, `/a/${org}/hoc-ky/${term}/thong-bao-clb/${c.id}`)}><strong>{c.name}</strong></LienKet>
              <span className="muted">, {t("soEm", { n: c.so_em })}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
