import { getLocale } from "next-intl/server";
import { useTranslations } from "@/i18n/dich";
import { Link, redirect } from "@/i18n/navigation";
import NutGui from "@/components/ui/NutGui";
import { ngayGio } from "@/i18n/ngay_gio";
import { dsPhien, phienHienTai } from "@/lib/auth/phien_dich_vu";
import { tenThietBi, vuaDangNhap } from "@/lib/auth/phien_mo";
import { privateMetadata } from "@/lib/seo";
import type { Locale } from "@/i18n/config";
import { dongPhienAction, dongPhienKhacAction } from "./actions";

export async function generateMetadata() {
  const locale = await getLocale();
  return privateMetadata(locale, "/sessions");
}

type Dong = { id: string; thietBi: string | null; tu: string; nay: boolean };

/** AV1 (ASVS 7.5.2, 7.4.3): các phiên đang mở của tài khoản (chỉ đọc được khi mới đăng nhập). Chỉ mã phiên xuống trình duyệt, không bao giờ token. */
export default async function Page({ searchParams }: { searchParams: Promise<{ kq?: string }> }) {
  const locale = (await getLocale()) as Locale;
  const { kq } = await searchParams;
  const nay = await phienHienTai();
  if (!nay) return redirect({ href: "/sign-in", locale });
  // Dịch vụ chỉ cho liệt kê khi mới đăng nhập, và đóng phiên thì ta cũng đòi vậy: phiên cũ chỉ thấy lời nhắc.
  const duoc = vuaDangNhap(nay.createdAt, new Date());
  const data = duoc ? await dsPhien() : [];
  const ds: Dong[] = (data ?? [])
    .map((s) => ({ id: s.id, thietBi: tenThietBi(s.userAgent), tu: new Date(s.createdAt).toISOString(), nay: s.id === nay.id }))
    .sort((a, b) => Number(b.nay) - Number(a.nay) || b.tu.localeCompare(a.tu));
  return <Than ds={ds} locale={locale} duoc={duoc} hongDoc={!data} kq={kq ?? null} />;
}

function Than({ ds, locale, duoc, hongDoc, kq }: { ds: Dong[]; locale: Locale; duoc: boolean; hongDoc: boolean; kq: string | null }) {
  const t = useTranslations("phienMo");
  const fmt = ngayGio(locale, { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
  const coKhac = ds.some((d) => !d.nay);
  return (
    <div className="wrap page auth-page">
      <div className="page-head">
        <h1>{t.giu("tieuDe")}</h1>
        <p className="lede">{t.giu("moTa")}</p>
      </div>
      {kq === "xong" && <p className="note" role="status">{t.giu("daDong")}</p>}
      {kq === "loi" && <p className="field-error" role="alert">{t.giu("loi")}</p>}
      {hongDoc && <p className="field-error" role="alert">{t.giu("loiDoc")}</p>}
      {ds.length > 0 && <ul className="notice-list">
        {ds.map((d) => (
          <li key={d.id} className="notice-item">
            {/* Không nhận ra thiết bị thì chỉ có giờ đăng nhập: không in dòng "không rõ" ở mọi phiên. */}
            {d.thietBi && <p className="notice-text">{d.thietBi}</p>}
            <p className={d.thietBi ? "note" : "notice-text"}>{t.giu("tu", { luc: fmt(d.tu) })}</p>
            {/* Phiên đang dùng không có nút đóng; chữ đứng đúng chỗ của nút. */}
            {d.nay && <p><strong>{t.giu("phienNay")}</strong></p>}
            {!d.nay && (
              <form action={dongPhienAction}>
                <input type="hidden" name="locale" value={locale} />
                <input type="hidden" name="id" value={d.id} />
                <NutGui className="link-btn">{t.giu("dong")}</NutGui>
              </form>
            )}
          </li>
        ))}
      </ul>}
      {coKhac && (
        <form action={dongPhienKhacAction} className="auth-block">
          <input type="hidden" name="locale" value={locale} />
          <NutGui className="btn btn-primary">{t.giu("dongHet")}</NutGui>
        </form>
      )}
      {!duoc && (
        <p className="note">{t.giu("dangNhapLai")} <Link href="/sign-out" className="link-btn">{t.giu("toiDangXuat")}</Link></p>
      )}
    </div>
  );
}
