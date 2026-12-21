import { getTranslations, setRequestLocale } from "next-intl/server";
import TrangCan from "@/components/hoc_ky/TrangCan";
import { layPhien } from "@/lib/auth/phien";
import { docHocKy, docOrg } from "@/lib/hoc_ky/du_lieu";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { docClbDiemDanh } from "@/lib/phan_bo/diem_danh";
import { hrefCong, SLUG, UUID } from "@/lib/portal/dieu_huong";

export const dynamic = "force-dynamic";

/** NF2: admin chọn một CLB của học kỳ để xem hoặc gửi thông báo. */
export default async function Page({ params }: { params: Promise<{ locale: string; org: string; term: string }> }) {
  const { locale, org, term } = await params;
  setRequestLocale(locale);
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
      <div className="page-head">
        <p className="eyebrow">{o.data.name} · {hk.data.name}</p>
        <h1>{t("tieuDe")}</h1>
        <p className="lede">{t("ledeAdmin")}</p>
      </div>
      {r.data.clb.length === 0 ? <p>{t("khongCoClb")}</p> : (
        <ul className="notice-list">
          {r.data.clb.map((c) => (
            <li key={c.id} className="notice-item">
              <a href={hrefCong(locale, `/a/${org}/hoc-ky/${term}/thong-bao-clb/${c.id}`)}><strong>{c.name}</strong></a>
              <span className="muted"> · {t("soEm", { n: c.so_em })}</span>
            </li>
          ))}
        </ul>
      )}
      <p><a className="btn btn-secondary" href={hrefCong(locale, `/a/${org}/hoc-ky/${term}/phan-bo`)}>{h("cho.veXep")}</a></p>
    </div>
  );
}
