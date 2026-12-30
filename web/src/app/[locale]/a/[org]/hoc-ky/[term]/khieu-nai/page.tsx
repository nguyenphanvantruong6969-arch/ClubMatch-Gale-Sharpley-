import { ngayGio } from "@/i18n/ngay_gio";
import NutGui from "@/components/ui/NutGui";
import LienKet from "@/components/LienKet";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
import HangGap from "@/components/cong_cu_clb/HangGap";
import FlashView from "@/components/hoc_ky/Flash";
import ThongBao from "@/components/hoc_ky/ThongBao";
import TrangCan from "@/components/hoc_ky/TrangCan";
import { layPhien } from "@/lib/auth/phien";
import { docHocKy, docOrg } from "@/lib/hoc_ky/du_lieu";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { cuaSo, docKhieuNaiAdmin, ND_MAX } from "@/lib/phan_bo/khieu_nai";
import { docFlash, hrefCong, SLUG, UUID } from "@/lib/portal/dieu_huong";
import { xuLyKhieuNaiAction } from "./actions";
import { chanChuaDongY } from "@/lib/dong_y/chan";
import type { Locale } from "@/i18n/config";

export const dynamic = "force-dynamic";

const CHIP: Record<string, string> = { cho: "chip chip-can", dang_xem: "chip", chap_nhan: "chip chip-ok", tu_choi: "chip" };

/** C4: mọi khiếu nại về dữ liệu của học kỳ ở một chỗ; đơn chưa xong lên trước, đơn đã trả lời gấp lại. Trả lời để báo cho học sinh. */
export default async function Page({ params, searchParams }: {
  params: Promise<{ org: string; term: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { org, term } = await params;
  const locale = await getLocale();
  await chanChuaDongY(locale as Locale); // PX29: chưa đồng ý thì không đọc và không gửi dữ liệu
  const t = await getTranslations({ locale, namespace: "hocKy" });
  const tt = t.long;
  const coMa = (k: string) => t.has(k as never);
  const khong = <TrangCan tieuDe={t.giu("khongTimThay.title")} noiDung={t.giu("khongTimThay.body")} />;
  if (!SLUG.test(org) || !UUID.test(term)) return khong;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={t.giu(`${p.loi}.title`)} noiDung={t.giu(`${p.loi}.body`)} />;
  const [o, h] = await Promise.all([docOrg(p.rest, org), docHocKy(p.rest, term)]);
  if (!o.ok || !o.data || !h.ok || !h.data || h.data.org_id !== o.data.id) return khong;
  const [ds, moc] = await Promise.all([
    docKhieuNaiAdmin(p.rest, term),
    p.rest.select<{ phase_changed_at: string | null }>("term", `id=eq.${term}&select=phase_changed_at&limit=1`),
  ]);
  if (!ds.ok) return <TrangCan tieuDe={t.giu("khieuNai.tieuDe")} noiDung={t.ghep((tt) => moTaLoi(tt as never, ds.errors[0], coMa))} />;
  const don = ds.data ?? [];
  const flash = docFlash(await searchParams);
  const hk = h.data;
  const cs = cuaSo(hk.phase, moc.ok ? moc.data?.[0]?.phase_changed_at ?? null : null);
  const fmt = ngayGio(locale, { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
  const luuTru = hk.phase === "ARCHIVED";
  const xongCua = (d: (typeof don)[number]) => d.trang_thai === "chap_nhan" || d.trang_thai === "tu_choi";
  const chuaXong = don.filter((d) => !xongCua(d));
  const daXong = don.filter(xongCua);
  const dong = (d: (typeof don)[number]) => (
    <li key={d.id} className="notice-item">
      <p className="notice-text dau-hang">
        <span><strong>{d.ten || t.giu("khieuNai.khongTen")}</strong>
        {d.ma_hs ? <span className="muted">, {d.ma_hs}</span> : null}</span>{" "}
        <span className={CHIP[d.trang_thai]}>{tt.giu(`khieuNai.trangThai.${d.trang_thai}`)}</span>
      </p>
      <p className="muted">{tt.ghep((tt, l) => `${tt(`khieuNai.loai.${d.loai}`)}${d.buoi ? `, ${d.buoi}` : ""}, ${fmt(d.created_at, l)}`)}</p>
      <p className="giu-dong">{d.noi_dung}</p>
      {d.tra_loi && <p>{t.doan((t) => <><span className="muted">{t("khieuNai.traLoiDaGui")} </span>{d.tra_loi}</>)}</p>}
      {(d.trang_thai === "dang_xem" || d.trang_thai === "chap_nhan") && !luuTru && (
        <p><LienKet href={hrefCong(locale, `/a/${org}/hoc-ky/${term}/doi-cho?don=${d.id}`)}>{t.giu("doiTay.tuDon")}</LienKet></p>
      )}
      {!xongCua(d) && !luuTru && (
        <details className="gy-mo" name="tra-loi">
          <summary aria-label={`${t("khieuNai.traLoi")}: ${d.ten || t("khieuNai.khongTen")}`}>{t.giu("khieuNai.traLoi")}</summary>
          <form action={xuLyKhieuNaiAction} className="form-grid">
            <input type="hidden" name="locale" value={locale} />
            <input type="hidden" name="org" value={org} />
            <input type="hidden" name="term" value={term} />
            <input type="hidden" name="id" value={d.id} />
            <div className="field">
              <label htmlFor={`tl-${d.id}`}>{t.giu("khieuNai.traLoiNhan")}</label>
              <textarea id={`tl-${d.id}`} name="tra_loi" maxLength={ND_MAX} />
              <span className="hint">{t.giu("khieuNai.traLoiGoiY")}</span>
            </div>
            <div className="row-actions">
              <NutGui className="btn btn-primary" name="trang_thai" value="chap_nhan">{t.giu("khieuNai.nut.chap_nhan")}</NutGui>
              <NutGui className="btn btn-secondary" name="trang_thai" value="tu_choi">{t.giu("khieuNai.nut.tu_choi")}</NutGui>
              {d.trang_thai === "cho" && (
                <NutGui className="link-btn" name="trang_thai" value="dang_xem" formNoValidate>{t.giu("khieuNai.nut.dang_xem")}</NutGui>
              )}
            </div>
          </form>
        </details>
      )}
    </li>
  );
  return (
    <div className="wrap page portal">
      <LienKet className="crumb" href={hrefCong(locale, `/a/${org}/hoc-ky/${term}/phan-bo`)}>← {hk.name}</LienKet>
      <div className="page-head">
        <h1>{t.giu("khieuNai.tieuDe")}</h1>
      </div>
      <FlashView flash={flash} t={tt} coMa={coMa} />
      {don.length === 0 ? (
        <>
          <ThongBao loai="info" tieuDe={cs.trangThai === "mo" && cs.hetLuc
            ? t.ghep((t, l) => t("khieuNai.dangMo", { het: fmt(cs.hetLuc!, l) }))
            : cs.trangThai === "chua" ? t.giu("khieuNai.chuaMo") : t.giu("khieuNai.daDong")} />
          <p>{t.giu("khieuNai.trong")}</p>
        </>
      ) : (
        <div className="hai-cot phu-truoc">
          <div className="cot-phu">
            <ThongBao loai="info" tieuDe={cs.trangThai === "mo" && cs.hetLuc
              ? t.ghep((t, l) => t("khieuNai.dangMo", { het: fmt(cs.hetLuc!, l) }))
              : cs.trangThai === "chua" ? t.giu("khieuNai.chuaMo") : t.giu("khieuNai.daDong")} />
            <p className="muted">{t.giu("khieuNai.ghiChu")}</p>
          </div>
          <div className="cot-chinh">
            <p><strong>{t.giu("khieuNai.conMo", { n: chuaXong.length, tong: don.length })}</strong></p>
            {chuaXong.length > 0 && <ul className="notice-list">{chuaXong.map(dong)}</ul>}
            {daXong.length > 0 && (
              <div className="hang-gap-ds">
                <HangGap nhom="kn" ten={t.giu("khieuNai.daXuLy")} tinhTrang={String(daXong.length)}>
                  <ul className="notice-list">{daXong.map(dong)}</ul>
                </HangGap>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
