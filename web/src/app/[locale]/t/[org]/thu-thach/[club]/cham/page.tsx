import { getTranslations, setRequestLocale } from "next-intl/server";
import ThongBao from "@/components/hoc_ky/ThongBao";
import TrangCan from "@/components/hoc_ky/TrangCan";
import type { Locale } from "@/i18n/config";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { privateMetadata } from "@/lib/seo";
import { docOrg, type Clb } from "@/lib/hoc_ky/du_lieu";
import { docFlash, hrefCong, SLUG, UUID } from "@/lib/portal/dieu_huong";
import { cauHinhTuMoiTruong } from "@/lib/supabase/rest";
import { hangDoiCham, kyUrlMedia } from "@/lib/thu_thach/cham_diem";
import { docThuThach } from "@/lib/thu_thach/du_lieu";
import { moTaLoiThuThach } from "@/lib/thu_thach/loi";
import { chamBaiAction } from "../../cham-actions";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return privateMetadata(locale, "/t/[org]");
}

/**
 * Hàng đợi chấm ẨN DANH cho MEDIA: người chấm chỉ thấy bài được gán cho mình, mã bài (B001...) và video/ảnh.
 * Không tên, không mã học sinh, không lớp, không điểm của người chấm kia: SQL `hang_doi_cham` không trả những thứ đó.
 */
export default async function Page({ params, searchParams }: {
  params: Promise<{ locale: string; org: string; club: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale, org, club } = await params;
  setRequestLocale(locale);
  await requirePortal(locale as Locale, "/t/[org]", org);
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const t = await getTranslations({ locale, namespace: "thuThach" });
  const tt = (k: string, v?: Record<string, string | number>) => t(k as never, v as never);
  const hh = (k: string, v?: Record<string, string | number>) => h(k as never, v as never);
  if (!SLUG.test(org) || !UUID.test(club)) return <TrangCan tieuDe={h("khongTimThay.title")} noiDung={h("khongTimThay.body")} />;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={h(`${p.loi}.title`)} noiDung={h(`${p.loi}.body`)} />;
  const o = await docOrg(p.rest, org);
  if (!o.ok || !o.data) return <TrangCan tieuDe={h("khongTimThay.title")} noiDung={h("khongTimThay.body")} />;
  const c = await p.rest.select<Clb>("club", `id=eq.${club}&select=id,name&limit=1`);
  const clb = c.data?.[0];
  const tc = clb ? await docThuThach(p.rest, clb.id) : null;
  const thuThach = tc?.data;
  if (!clb || !thuThach || thuThach.kind !== "MEDIA") return <TrangCan tieuDe={h("khongTimThay.title")} noiDung={h("khongTimThay.body")} />;
  const hang = await hangDoiCham(p.rest, thuThach.id);
  const flash = docFlash(await searchParams);
  const cfg = cauHinhTuMoiTruong();
  const bai = hang.ok ? hang.data ?? [] : [];
  const urls = new Map<string, string | null>();
  if (cfg) for (const b of bai) for (const m of b.media) if (m.path) urls.set(m.path, await kyUrlMedia({ url: cfg.url, anonKey: cfg.anonKey }, p.token, m.path));

  return (
    <div className="wrap page portal">
      <div className="page-head">
        <p className="eyebrow">{o.data.name}</p>
        <h1>{t("cham.title", { clb: clb.name })}</h1>
        <p className="lede">{t("cham.lede")}</p>
        <a className="btn btn-secondary" href={hrefCong(locale, `/t/${org}/thu-thach/${clb.id}/ket-qua`)}>{t("cham.veKetQua")}</a>
      </div>
      {flash && "ok" in flash && t.has(`ok.${flash.ok}` as never) && <ThongBao loai="ok" tieuDe={tt(`ok.${flash.ok}`, flash.params)} />}
      {flash && "loi" in flash && <ThongBao loai="err" tieuDe={moTaLoiThuThach(hh, tt, flash.loi, (k) => h.has(k as never))} />}
      {!hang.ok && <ThongBao loai="err" tieuDe={moTaLoiThuThach(hh, tt, hang.errors[0], (k) => h.has(k as never))} />}
      {hang.ok && bai.length === 0 && <p className="muted">{t("cham.trong")}</p>}
      {bai.map((b) => (
        <section key={b.attempt_id} className="section" aria-labelledby={`b-${b.ma}`}>
          <h2 id={`b-${b.ma}`}>{t("cham.bai", { ma: b.ma })}</h2>
          {b.media.map((m) => {
            const u = m.path ? urls.get(m.path) : null;
            return (
              <div key={m.question_id}>
                {m.stem && <p>{m.stem}</p>}
                {u && m.media === "photo" && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={u} alt={t("cham.anhBai", { ma: b.ma })} style={{ maxWidth: "100%" }} />
                )}
                {u && m.media !== "photo" && <video src={u} controls preload="metadata" style={{ maxWidth: "100%" }} />}
                {!u && <p className="muted">{t("cham.khongMoDuoc")}</p>}
                {m.media === "video" && typeof m.duration_s === "number" && m.duration_s > 30 && <p className="muted">{t("cham.quaDai", { giay: Math.round(m.duration_s) })}</p>}
              </div>
            );
          })}
          <form action={chamBaiAction} className="form-grid">
            <input type="hidden" name="clubId" value={clb.id} /><input type="hidden" name="locale" value={locale} /><input type="hidden" name="org" value={org} />
            <input type="hidden" name="trang" value="cham" /><input type="hidden" name="attemptId" value={b.attempt_id} />
            <div className="field">
              <label htmlFor={`d-${b.ma}`}>{t("cham.diem")}</label>
              <input id={`d-${b.ma}`} name="diem" type="number" inputMode="numeric" min={0} max={10} step={1} required defaultValue={b.my_score ?? undefined} />
            </div>
            <div className="row-actions"><button className="btn btn-primary" type="submit">{b.my_score === null ? t("cham.luu") : t("cham.sua")}</button></div>
          </form>
        </section>
      ))}
    </div>
  );
}
