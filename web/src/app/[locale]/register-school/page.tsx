import { ngayGio } from "@/i18n/ngay_gio";
import HangGap from "@/components/cong_cu_clb/HangGap";
import LienKet from "@/components/LienKet";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
import FlashView from "@/components/hoc_ky/Flash";
import TrangCan from "@/components/hoc_ky/TrangCan";
import XoaCoXacNhan from "@/components/hoc_ky/XoaCoXacNhan";
import TinNhanKhach from "@/components/TinNhanKhach";
import DonTruongForm from "@/components/truong/DonTruongForm";
import { NS_TRANG } from "@/i18n/tin_nhan_khach";
import { redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/config";
import { layPhien } from "@/lib/auth/phien";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { docFlash, hrefCong, SLUG } from "@/lib/portal/dieu_huong";
import { privateMetadata } from "@/lib/seo";
import { docDonCuaToi, luotGui, type DonTruong } from "@/lib/truong/dang_ky";
import { guiDonAction, rutDonAction } from "./actions";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const locale = await getLocale();
  return privateMetadata(locale, "/register-school");
}

/** Ngày đầu tiên chắc chắn gửi lại được cả ngày (giờ Việt Nam): mở lại giữa ngày thì là hôm sau. */
const ngayGuiLai = (moLai: Date) => new Date(moLai.getTime() + 86_400_000 - 1);

const CHIP: Record<string, string> = { cho: "chip chip-can", duyet: "chip chip-ok", tu_choi: "chip", huy: "chip" };

/** D7: một thầy cô đăng ký trường của mình; quản trị nền tảng duyệt rồi người nộp thành quản trị của trường. */
export default async function Page({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const locale = await getLocale();
  const flash = docFlash(await searchParams);
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const t = await getTranslations({ locale, namespace: "dangKyTruong" });
  const hh = h.long;
  const p = await layPhien();
  if ("loi" in p) {
    if (p.loi === "canDangNhap") return redirect({ href: { pathname: "/sign-in", query: { tu: "truong" } }, locale: locale as Locale });
    return <TrangCan tieuDe={h.giu(`${p.loi}.title`)} noiDung={h.giu(`${p.loi}.body`)} />;
  }
  const r = await docDonCuaToi(p.rest);
  if (!r.ok || !r.data) return <TrangCan tieuDe={t.giu("tieuDe")} noiDung={h.ghep((hh) => moTaLoi(hh as never, r.errors[0] ?? { code: "loi_chung", params: {} }, (k) => h.has(k as never)))} />;
  const don = r.data;
  const cho = don.find((d) => d.trang_thai === "cho");
  const daDuyet = don.filter((d) => d.trang_thai === "duyet");
  const tuChoi = !cho && don[0]?.trang_thai === "tu_choi" ? don[0] : null;
  const cu = don.filter((d) => d !== cho && d !== tuChoi && d.trang_thai !== "duyet");
  const { con, moLai } = luotGui(don);
  const ngay = ngayGio(locale, { dateStyle: "medium", timeZone: "Asia/Ho_Chi_Minh" });
  const dong = (d: DonTruong) => (
    <>
      <p className="notice-text"><strong>{d.ten_truong}</strong> <span className={CHIP[d.trang_thai] ?? "chip"}>{t.giu(`trangThai.${d.trang_thai}` as never)}</span></p>
      <p className="muted">{t.ghep((t, l) => t("don.guiLuc", { ngay: ngay(d.created_at, l) }))}</p>
    </>
  );
  return (
    <div className="wrap page portal">
      <div className="page-head">
        <h1>{t.giu("tieuDe")}</h1>
        <p className="lede">{t.giu("lede")}</p>
      </div>
      <FlashView flash={flash} t={hh} coMa={(k) => h.has(k as never)} />
      {daDuyet.length > 0 && (
        <section className="section" aria-labelledby="don">
          <h2 id="don">{t.giu("don.tieuDe")}</h2>
          <ul className="notice-list">
            {daDuyet.map((d) => (
              <li key={d.id} className="notice-item">
                {dong(d)}
                {d.org_slug && SLUG.test(d.org_slug) && (
                  <p><LienKet className="btn btn-secondary" href={hrefCong(locale, `/a/${d.org_slug}`)}>{t.giu("don.vaoTruong")}</LienKet></p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
      {cho ? (
        <section className="section" aria-labelledby="cho">
          <h2 id="cho">{t.giu("don.tieuDe")}</h2>
          <ul className="notice-list">
            <li className="notice-item">
              {dong(cho)}
              <p>{t.giu("don.choGiaiThich")}</p>
              <div className="row-actions">
                <XoaCoXacNhan action={rutDonAction} an={{ locale, id: cho.id }}
                  nhan={{ xoa: t.giu("don.rut"), xacNhan: t.giu("don.rut"), huy: t.giu("don.giuDon"), cauHoi: t.giu("don.hoiRut") }} />
              </div>
            </li>
          </ul>
        </section>
      ) : con === 0 ? (
        <>
          {tuChoi && (
            <div className="notice">
              <p className="notice-td">{t.giu("tuChoi.tieuDe", { ten: tuChoi.ten_truong })}</p>
              {tuChoi.ly_do_tu_choi && <p>{t.giu("don.lyDo", { ly_do: tuChoi.ly_do_tu_choi })}</p>}
            </div>
          )}
          <p>{t.ghep((t, l) => t("gui.hetLuot", { ngay: ngay(ngayGuiLai(moLai!), l) }))}</p>
        </>
      ) : (
        <TinNhanKhach ns={NS_TRANG.donTruong}>
          <DonTruongForm locale={locale} action={guiDonAction} con={con}
            tuChoi={tuChoi ? { ten: tuChoi.ten_truong, lyDo: tuChoi.ly_do_tu_choi ?? "" } : null} />
        </TinNhanKhach>
      )}
      {cu.length > 0 && (
        <div className="hang-gap-ds">
          <HangGap nhom="don" ten={t.giu("don.truocDay")} tinhTrang={<span className="num">{cu.length}</span>}>
            <ul className="notice-list">
              {cu.map((d) => (
                <li key={d.id} className="notice-item">
                  {dong(d)}
                  {d.trang_thai === "tu_choi" && d.ly_do_tu_choi && <p>{t.giu("don.lyDo", { ly_do: d.ly_do_tu_choi })}</p>}
                </li>
              ))}
            </ul>
          </HangGap>
        </div>
      )}
    </div>
  );
}
