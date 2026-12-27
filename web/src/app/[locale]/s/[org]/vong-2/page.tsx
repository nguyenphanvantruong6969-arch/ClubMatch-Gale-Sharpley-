import { ngayGio } from "@/i18n/ngay_gio";
import { hoacDich } from "@/i18n/giu_cho";
import LienKet from "@/components/LienKet";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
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

export async function generateMetadata() {
  const locale = await getLocale();
  return privateMetadata(locale, "/s/[org]");
}

/**
 * BS2: học sinh chưa có CLB nộp danh sách vòng 2 (chỉ CLB còn chỗ). T1-5 "Cơ hội thứ hai" (doi_clb): học sinh đang có chỗ xin đổi CLB trên
 * phần chỗ dư; trang hiện CLB đang mở (không hiện số chỗ), một câu luật, danh sách có thứ tự, và nộp là ràng buộc.
 */
export default async function Page({ params, searchParams }: {
  params: Promise<{ org: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { org } = await params;
  const locale = await getLocale();
  const flash = docFlash(await searchParams);
  await requirePortal(locale as Locale, "/s/[org]", org);
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const b = await getTranslations({ locale, namespace: "bs2" });
  // Thông báo: khoá của bs2 trước, rồi tới hocKy (mã lỗi chung như khong_du_quyen).
  const dich = hoacDich(b.long, h.long);
  const coMa = (k: string) => b.has(k as never) || h.has(k as never);
  if (!SLUG.test(org)) return <TrangCan tieuDe={h.giu("khongTimThay.title")} noiDung={h.giu("khongTimThay.body")} />;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={h.giu(`${p.loi}.title`)} noiDung={h.giu(`${p.loi}.body`)} />;
  const o = await docOrg(p.rest, org);
  if (!o.ok || !o.data) return <TrangCan tieuDe={h.giu("khongTimThay.title")} noiDung={h.giu("khongTimThay.body")} />;
  const kq = await docKetQuaCuaToi(p.rest, o.data.id);
  const ve = <LienKet className="crumb" href={hrefCong(locale, `/s/${org}/ket-qua`)}>← {b.giu("veKetQua")}</LienKet>;
  const khong = (
    <div className="wrap page portal">
      <div className="page-head"><h1>{b.giu("tieuDe")}</h1></div>
      <ThongBao loai="info" tieuDe={b.giu("khongCo")} />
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
  const fmt = ngayGio(locale, { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
  return (
    <div className="wrap page portal">
      {ve}
      <div className="page-head">
        <h1>{d ? b.giu("tieuDe") : b.giu("doiClb.tieuDe")}</h1>
        <p className="lede">{d ? b.giu("lede") : b.giu("doiClb.lede")}</p>
      </div>
      <FlashView flash={flash} t={dich} coMa={coMa} />
      {d && (
        <>
          {d.trang_thai === "cong_bo" ? <ThongBao loai="info" tieuDe={b.giu("daCongBo")} />
            : !d.dang_mo ? <ThongBao loai="info" tieuDe={b.giu("daDong")} />
            : d.het_han ? <p className="han">{b.ghep((b, l) => b("hanNop", { han: fmt(d.het_han, l) }))}</p> : null}
          {d.ngay.length > 1 && d.dang_mo && d.trang_thai === "mo" && <p><strong>{b.giu("luuTungBuoi")}</strong></p>}
          {d.ngay.length === 0 ? <ThongBao loai="info" tieuDe={b.giu("khongCo")} /> : (
            <div className="d-luoi">
              {d.ngay.map((n, i) => (
                <FormVong2 key={n.day_id} locale={locale} org={org} termId={termId} ngay={n} toiDa={d.toi_da} dangMo={d.dang_mo && d.trang_thai === "mo"} chinh={i === 0} nhieuBuoi={d.ngay.length > 1} />
              ))}
            </div>
          )}
          <p className="muted">{b.giu("luuY")}</p>
        </>
      )}
      {dd && (
        <section className="section" aria-labelledby="doi-clb">
          {d && <h2 id="doi-clb">{b.giu("doiClb.tieuDe")}</h2>}
          {!d && <h2 id="doi-clb" className="visually-hidden">{b.giu("doiClb.tieuDe")}</h2>}
          <p><strong>{b.giu("doiClb.luat")}</strong></p>
          {dd.trang_thai === "cong_bo" ? (
            ketQuaDoi.length === 0 ? <ThongBao loai="info" tieuDe={b.giu("doiClb.daCongBo")} /> : (
              <ul className="notice-list">
                {ketQuaDoi.map((x) => (
                  <li key={x.day_id} className="notice-item">
                    <p className="notice-text">{b.ghep((b) => x.club_id ? b("doiClb.daDoi", { clb: x.club_name ?? b("doiClb.clbMoi") }) : b("doiClb.oLai"))}</p>
                  </li>
                ))}
              </ul>
            )
          ) : !dd.dang_mo ? <ThongBao loai="info" tieuDe={b.giu("doiClb.daDong")} />
            : dd.het_han ? <p className="han">{b.ghep((b, l) => b("hanNop", { han: fmt(dd.het_han, l) }))}</p> : null}
          {dd.ngay.length > 1 && dd.dang_mo && dd.trang_thai === "mo" && <p><strong>{b.giu("luuTungBuoi")}</strong></p>}
          {dd.trang_thai !== "cong_bo" && (dd.ngay.length === 0
            ? <ThongBao loai="info" tieuDe={dd.da_doi ? b.giu("doiClb.daDoiTrongKy") : b.giu("doiClb.khongThuocDien")} />
            : <div className="d-luoi">{dd.ngay.map((n, i) => (
              <FormVong2 key={n.day_id} locale={locale} org={org} termId={termId} ngay={n} toiDa={null} phamVi="doi_clb"
                dangMo={dd.dang_mo && dd.trang_thai === "mo"} chinh={!d && i === 0} nhieuBuoi={dd.ngay.length > 1} />
            ))}</div>)}
          <p className="muted">{b.giu("doiClb.luuY")}</p>
        </section>
      )}
    </div>
  );
}
