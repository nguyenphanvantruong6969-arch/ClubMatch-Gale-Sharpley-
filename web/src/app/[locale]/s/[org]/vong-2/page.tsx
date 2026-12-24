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
import { docKetQuaVong2CuaToi, docVong2CuaToi } from "@/lib/phan_bo/vong2";
import { docFlash, hrefCong, SLUG } from "@/lib/portal/dieu_huong";
import { privateMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return privateMetadata(locale, "/s/[org]");
}

/**
 * BS2: học sinh chưa có CLB nộp danh sách vòng 2 (chỉ CLB còn chỗ). T1-5 "Cơ hội thứ hai" (doi_clb): học sinh đang có chỗ xin đổi CLB trên
 * phần chỗ dư; trang hiện CLB đang mở (không hiện số chỗ), một câu luật, danh sách có thứ tự, và nộp là ràng buộc.
 */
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
  const ve = <a className="crumb" href={hrefCong(locale, `/s/${org}/ket-qua`)}>← {b("veKetQua")}</a>;
  const khong = (
    <div className="wrap page portal">
      <div className="page-head"><p className="eyebrow">{o.data.name}</p><h1>{b("tieuDe")}</h1></div>
      <ThongBao loai="info" tieuDe={b("khongCo")} />
      {ve}
    </div>
  );
  if (!kq.ok || !kq.data) return khong;
  const termId = kq.data.hocKy.id;
  const [v, vd, kqd] = await Promise.all([
    docVong2CuaToi(p.rest, termId),
    docVong2CuaToi(p.rest, termId, "doi_clb"),
    docKetQuaVong2CuaToi(p.rest, termId, "doi_clb"),
  ]);
  const d = v.ok ? v.data : null;
  const dd = vd.ok ? vd.data : null;
  // T1-5: kết quả "Cơ hội thứ hai" của em (sau công bố) — đổi sang CLB nào, hay ở lại chỗ cũ.
  const ketQuaDoi = dd?.trang_thai === "cong_bo" && kqd.ok ? kqd.data ?? [] : [];
  if (!d && !dd) return khong;
  const gio = new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-GB", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
  const fmt = (x: string) => gio.format(new Date(x));
  return (
    <div className="wrap page portal">
      {ve}
      <div className="page-head">
        <p className="eyebrow">{o.data.name} · {kq.data.hocKy.name}</p>
        <h1>{d ? b("tieuDe") : b("doiClb.tieuDe")}</h1>
        <p className="lede">{d ? b("lede") : b("doiClb.lede")}</p>
      </div>
      <FlashView flash={flash} t={dich} coMa={coMa} nhanGiaiDoan={(g) => h(`giaiDoan.${g}` as never)} />
      {d && (
        <>
          {d.trang_thai === "cong_bo" ? <ThongBao loai="info" tieuDe={b("daCongBo")} />
            : !d.dang_mo ? <ThongBao loai="info" tieuDe={b("daDong")} />
            : d.het_han ? <p className="muted">{b("hanNop", { han: fmt(d.het_han) })}</p> : null}
          {d.ngay.length === 0 ? <ThongBao loai="info" tieuDe={b("khongCo")} /> : (
            <div className="d-luoi">
              {d.ngay.map((n, i) => (
                <FormVong2 key={n.day_id} locale={locale} org={org} termId={termId} ngay={n} toiDa={d.toi_da} dangMo={d.dang_mo && d.trang_thai === "mo"} chinh={i === 0} />
              ))}
            </div>
          )}
          <p className="muted">{b("luuY")}</p>
        </>
      )}
      {dd && (
        <section className="section" aria-labelledby="doi-clb">
          {d && <h2 id="doi-clb">{b("doiClb.tieuDe")}</h2>}
          {!d && <h2 id="doi-clb" className="visually-hidden">{b("doiClb.tieuDe")}</h2>}
          <p><strong>{b("doiClb.luat")}</strong></p>
          {dd.trang_thai === "cong_bo" ? (
            ketQuaDoi.length === 0 ? <ThongBao loai="info" tieuDe={b("doiClb.daCongBo")} /> : (
              <ul className="notice-list">
                {ketQuaDoi.map((x) => (
                  <li key={x.day_id} className="notice-item">
                    <p className="notice-text">{x.club_id ? b("doiClb.daDoi", { clb: x.club_name ?? b("doiClb.clbMoi") }) : b("doiClb.oLai")}</p>
                  </li>
                ))}
              </ul>
            )
          ) : !dd.dang_mo ? <ThongBao loai="info" tieuDe={b("doiClb.daDong")} />
            : dd.het_han ? <p className="muted">{b("hanNop", { han: fmt(dd.het_han) })}</p> : null}
          {dd.trang_thai !== "cong_bo" && (dd.ngay.length === 0
            ? <ThongBao loai="info" tieuDe={dd.da_doi ? b("doiClb.daDoiTrongKy") : b("doiClb.khongThuocDien")} />
            : <div className="d-luoi">{dd.ngay.map((n, i) => (
              <FormVong2 key={n.day_id} locale={locale} org={org} termId={termId} ngay={n} toiDa={null} phamVi="doi_clb"
                dangMo={dd.dang_mo && dd.trang_thai === "mo"} chinh={!d && i === 0} />
            ))}</div>)}
          <p className="muted">{b("doiClb.luuY")}</p>
        </section>
      )}
    </div>
  );
}
