import { getTranslations, setRequestLocale } from "next-intl/server";
import FlashView from "@/components/hoc_ky/Flash";
import ThongBao from "@/components/hoc_ky/ThongBao";
import TrangCan from "@/components/hoc_ky/TrangCan";
import FormVong2 from "@/components/vong2/FormVong2";
import type { Locale } from "@/i18n/config";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { docOrg } from "@/lib/hoc_ky/du_lieu";
import { docKetQuaCuaToi } from "@/lib/phan_bo/cua_toi";
import { docVong2CuaToi } from "@/lib/phan_bo/vong2";
import { docFlash, hrefCong, SLUG } from "@/lib/portal/dieu_huong";
import { privateMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return privateMetadata(locale, "/s/[org]");
}

/** BS2: học sinh chưa có CLB nộp danh sách vòng 2 (chỉ CLB còn chỗ). Chỉ hiện khi trường đã mở vòng 2 và em thuộc diện. */
export default async function Page({ params, searchParams }: {
  params: Promise<{ locale: string; org: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale, org } = await params;
  const flash = docFlash(await searchParams);
  setRequestLocale(locale);
  await requirePortal(locale as Locale, "/s/[org]", org);
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const b = await getTranslations({ locale, namespace: "bs2" });
  // Thông báo: khoá của bs2 trước, rồi tới hocKy (mã lỗi chung như khong_du_quyen).
  const dich = (k: string, v?: Record<string, string | number>) => (b.has(k as never) ? b(k as never, v as never) : h(k as never, v as never));
  const coMa = (k: string) => b.has(k as never) || h.has(k as never);
  if (!SLUG.test(org)) return <TrangCan tieuDe={h("khongTimThay.title")} noiDung={h("khongTimThay.body")} />;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={h(`${p.loi}.title`)} noiDung={h(`${p.loi}.body`)} />;
  const o = await docOrg(p.rest, org);
  if (!o.ok || !o.data) return <TrangCan tieuDe={h("khongTimThay.title")} noiDung={h("khongTimThay.body")} />;
  const kq = await docKetQuaCuaToi(p.rest, o.data.id);
  const ve = <a className="btn btn-secondary" href={hrefCong(locale, `/s/${org}/ket-qua`)}>{b("veKetQua")}</a>;
  const khong = (
    <div className="wrap page portal">
      <div className="page-head"><p className="eyebrow">{o.data.name}</p><h1>{b("tieuDe")}</h1></div>
      <ThongBao loai="info" tieuDe={b("khongCo")} />
      <p>{ve}</p>
    </div>
  );
  if (!kq.ok || !kq.data) return khong;
  const termId = kq.data.hocKy.id;
  const v = await docVong2CuaToi(p.rest, termId);
  if (!v.ok || !v.data) return khong;
  const d = v.data;
  return (
    <div className="wrap page portal">
      <div className="page-head">
        <p className="eyebrow">{o.data.name} · {kq.data.hocKy.name}</p>
        <h1>{b("tieuDe")}</h1>
        <p className="lede">{b("lede")}</p>
      </div>
      <FlashView flash={flash} t={dich} coMa={coMa} nhanGiaiDoan={(g) => h(`giaiDoan.${g}` as never)} />
      {d.trang_thai === "cong_bo" ? <ThongBao loai="info" tieuDe={b("daCongBo")} />
        : !d.dang_mo ? <ThongBao loai="info" tieuDe={b("daDong")} />
        : d.het_han ? <p className="muted">{b("hanNop", { han: d.het_han.slice(0, 16).replace("T", " ") })}</p> : null}
      {d.ngay.length === 0 ? <ThongBao loai="info" tieuDe={b("khongCo")} /> : (
        d.ngay.map((n) => (
          <FormVong2 key={n.day_id} locale={locale} org={org} termId={termId} ngay={n} toiDa={d.toi_da} dangMo={d.dang_mo && d.trang_thai === "mo"} />
        ))
      )}
      <p className="muted">{b("luuY")}</p>
      <p>{ve}</p>
    </div>
  );
}
