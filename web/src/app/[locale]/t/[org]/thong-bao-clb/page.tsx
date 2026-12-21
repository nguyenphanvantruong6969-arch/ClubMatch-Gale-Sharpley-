import { getTranslations, setRequestLocale } from "next-intl/server";
import ThongBao from "@/components/hoc_ky/ThongBao";
import TrangCan from "@/components/hoc_ky/TrangCan";
import type { Locale } from "@/i18n/config";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { docDanhSachHocKy, docOrg } from "@/lib/hoc_ky/du_lieu";
import { moChoGiaiDoan } from "@/lib/phan_bo/danh_sach_cho";
import { docClbDiemDanh } from "@/lib/phan_bo/diem_danh";
import { hrefCong, SLUG } from "@/lib/portal/dieu_huong";

export const dynamic = "force-dynamic";

/** NF2: giáo viên chọn CLB mình phụ trách để gửi thông báo cho các em (học kỳ đã công bố, chưa lưu trữ). */
export default async function Page({ params }: { params: Promise<{ locale: string; org: string }> }) {
  const { locale, org } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "thongBaoClb" });
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const khong = <TrangCan tieuDe={h("khongTimThay.title")} noiDung={h("khongTimThay.body")} />;
  if (!SLUG.test(org)) return khong;
  await requirePortal(locale as Locale, "/t/[org]", org);
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={h(`${p.loi}.title`)} noiDung={h(`${p.loi}.body`)} />;
  const o = await docOrg(p.rest, org);
  if (!o.ok || !o.data) return khong;
  const ds = await docDanhSachHocKy(p.rest, o.data.id);
  const hk = (ds.data ?? []).find((x) => moChoGiaiDoan(x.phase));
  const r = hk ? await docClbDiemDanh(p.rest, hk.id) : null;
  const clb = r?.ok && r.data ? r.data.clb : [];
  return (
    <div className="wrap page portal">
      <a className="crumb" href={hrefCong(locale, `/t/${org}`)}>← {t("veCong")}</a>
      <div className="page-head">
        <p className="eyebrow">{o.data.name}{hk ? ` · ${hk.name}` : ""}</p>
        <h1>{t("tieuDe")}</h1>
        <p className="lede">{t("lede")}</p>
      </div>
      {!hk || !r ? <ThongBao loai="info" tieuDe={t("chuaMo")} />
        : clb.length === 0 ? <p>{t("khongCoClb")}</p> : (
          <ul className="notice-list">
            {clb.map((c) => (
              <li key={c.id} className="notice-item">
                <a href={hrefCong(locale, `/t/${org}/thong-bao-clb/${c.id}`)}><strong>{c.name}</strong></a>
                <span className="muted"> · {t("soEm", { n: c.so_em })}</span>
              </li>
            ))}
          </ul>
        )}
    </div>
  );
}
