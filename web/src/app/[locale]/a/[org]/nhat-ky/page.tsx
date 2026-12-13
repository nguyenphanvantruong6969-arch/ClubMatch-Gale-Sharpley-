import { getTranslations, setRequestLocale } from "next-intl/server";
import NhatKyBang from "@/components/nhat_ky/NhatKyBang";
import ThongBao from "@/components/hoc_ky/ThongBao";
import TrangCan from "@/components/hoc_ky/TrangCan";
import type { Locale } from "@/i18n/config";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { docOrg } from "@/lib/hoc_ky/du_lieu";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { docBoLoc, docNhatKy, hrefTrang } from "@/lib/nhat_ky/nhat_ky";
import { hrefCong, SLUG } from "@/lib/portal/dieu_huong";
import { privateMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return privateMetadata(locale, "/a/[org]");
}

/** Nhật ký thao tác của trường: chỉ đọc, mới nhất trước, 50 dòng một trang, lọc theo hành động và ngày. RLS chỉ cho quản trị trường xem. */
export default async function Page({ params, searchParams }: {
  params: Promise<{ locale: string; org: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale, org } = await params;
  setRequestLocale(locale);
  await requirePortal(locale as Locale, "/a/[org]", org);
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const t = await getTranslations({ locale, namespace: "nhatKy" });
  const hh = (k: string, v?: Record<string, string | number>) => h(k as never, v as never);
  if (!SLUG.test(org)) return <TrangCan tieuDe={h("khongTimThay.title")} noiDung={h("khongTimThay.body")} />;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={h(`${p.loi}.title`)} noiDung={h(`${p.loi}.body`)} />;
  const o = await docOrg(p.rest, org);
  if (!o.ok || !o.data) return <TrangCan tieuDe={h("khongTimThay.title")} noiDung={h("khongTimThay.body")} />;
  const loc = docBoLoc(await searchParams);
  const r = await docNhatKy(p.rest, o.data.id, loc);
  const goc = hrefCong(locale, `/a/${org}/nhat-ky`);
  return (
    <div className="wrap page portal">
      <div className="page-head">
        <p className="eyebrow">{o.data.name}</p>
        <h1>{t("title")}</h1>
        <p className="lede">{t("lede")}</p>
      </div>
      {!r.ok || !r.data ? (
        <ThongBao loai="err" tieuDe={moTaLoi(hh, r.errors[0], (k) => h.has(k as never))} />
      ) : (
        <NhatKyBang
          dong={r.data.dong}
          loc={loc}
          coTrangSau={r.data.coTrangSau}
          hrefTruoc={loc.trang > 1 ? hrefTrang(goc, loc, loc.trang - 1) : null}
          hrefSau={hrefTrang(goc, loc, loc.trang + 1)}
          tx={(k, v) => t(k as never, v as never)}
          coMa={(k) => t.has(k as never)}
        />
      )}
    </div>
  );
}
