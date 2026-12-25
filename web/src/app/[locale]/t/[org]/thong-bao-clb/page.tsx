import LienKet from "@/components/LienKet";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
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
export default async function Page({ params }: { params: Promise<{ org: string }> }) {
  const { org } = await params;
  const locale = await getLocale();
  const t = await getTranslations({ locale, namespace: "thongBaoClb" });
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const khong = <TrangCan tieuDe={h.giu("khongTimThay.title")} noiDung={h.giu("khongTimThay.body")} />;
  if (!SLUG.test(org)) return khong;
  await requirePortal(locale as Locale, "/t/[org]", org);
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={h.giu(`${p.loi}.title`)} noiDung={h.giu(`${p.loi}.body`)} />;
  const o = await docOrg(p.rest, org);
  if (!o.ok || !o.data) return khong;
  const ds = await docDanhSachHocKy(p.rest, o.data.id);
  const hk = (ds.data ?? []).find((x) => moChoGiaiDoan(x.phase));
  const r = hk ? await docClbDiemDanh(p.rest, hk.id) : null;
  const clb = r?.ok && r.data ? r.data.clb : [];
  return (
    <div className="wrap page portal">
      <LienKet className="crumb" href={hrefCong(locale, `/t/${org}`)}>← {t.giu("veCong")}</LienKet>
      <div className="page-head">
        <h1>{t.giu("tieuDe")}</h1>
        <p className="lede">{t.giu("lede")}</p>
      </div>
      {!hk || !r ? <ThongBao loai="info" tieuDe={t.giu("chuaMo")} />
        : clb.length === 0 ? <p>{t.giu("khongCoClb")}</p> : (
          <ul className="notice-list">
            {clb.map((c) => (
              <li key={c.id} className="notice-item">
                <LienKet href={hrefCong(locale, `/t/${org}/thong-bao-clb/${c.id}`)}><strong>{c.name}</strong></LienKet>
                <span className="muted">{t.ghep((t) => `, ${t("soEm", { n: c.so_em })}`)}</span>
              </li>
            ))}
          </ul>
        )}
    </div>
  );
}
