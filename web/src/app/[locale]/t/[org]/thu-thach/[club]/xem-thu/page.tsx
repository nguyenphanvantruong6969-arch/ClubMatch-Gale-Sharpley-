import LienKet from "@/components/LienKet";
import { getTranslations, setRequestLocale } from "next-intl/server";
import ThongBao from "@/components/hoc_ky/ThongBao";
import TrangCan from "@/components/hoc_ky/TrangCan";
import type { Locale } from "@/i18n/config";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { privateMetadata } from "@/lib/seo";
import { moTaLoiThuThach } from "@/lib/thu_thach/loi";
import { hrefCong, SLUG, UUID } from "@/lib/portal/dieu_huong";
import { docCauHoi, docThuThach, laNguoiQuanLy } from "@/lib/thu_thach/du_lieu";
import { mulberry32, rutBoXemThu, type CauHoi } from "@/lib/thu_thach/ngan_hang";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return privateMetadata(locale, "/t/[org]");
}

/**
 * Xem thử như học sinh: một bộ câu rút đúng cơ cấu, đã xáo. KHÔNG tạo lượt làm (không ghi dòng nào), KHÔNG đọc đáp án
 * (xem thử chỉ cần nội dung câu; đáp án đúng không hiện). `?mau=N` đổi bộ khác (N là hạt giống).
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
  const tc = await docThuThach(p.rest, club);
  if (!tc.ok || !tc.data || !(await laNguoiQuanLy(p.rest, tc.data.id))) return <TrangCan tieuDe={h("khongTimThay.title")} noiDung={h("khongTimThay.body")} />;
  const cauTho = await docCauHoi(p.rest, tc.data.id);
  const sp = await searchParams;
  const mau = Math.max(1, Math.min(999999, Number.parseInt(typeof sp.mau === "string" ? sp.mau : "1", 10) || 1));
  // Chỉ cần hình dạng câu để rút bộ: điền đáp án giả (không bao giờ hiển thị).
  const cau: CauHoi[] = (cauTho.data ?? []).map((x) => ({ ...x, key: x.kind === "mcq" ? { choice: 0 } : x.kind === "numeric" ? { value: 0, tolerance: 0 } : null }));
  const kq = rutBoXemThu(tc.data.kind, cau, tc.data.mix, mulberry32(mau));
  const goc = hrefCong(locale, `/t/${org}/thu-thach/${club}`);
  return (
    <div className="wrap page portal">
      <LienKet className="crumb" href={goc}>← {t("xem.quayLai")}</LienKet>
      <div className="page-head">
        <h1>{t("xem.title")}</h1>
        <p><LienKet className="cham" href={`${hrefCong(locale, `/t/${org}/thu-thach/${club}/xem-thu`)}?mau=${mau + 1}`}>{t("xem.boKhac")}</LienKet></p>
      </div>
      <ThongBao loai="info" tieuDe={t("xem.khongGhi")} />
      {kq.loi.length > 0 && <ThongBao loai="err" tieuDe={t("xem.nganHangChuaDu")} muc={kq.loi.map((l) => moTaLoiThuThach(hh, tt, l, (k) => h.has(k as never)))} />}
      {kq.bo.length > 0 && <p className="muted">{t("xem.dauBai")}</p>}
      <ol className="xem-thu">
        {kq.bo.map((c) => (
          <li key={c.index} className="section">
            <p><strong>{c.stem}</strong></p>
            {c.kind === "mcq" && <ul>{c.options.map((o) => <li key={o.id}>{o.text}</li>)}</ul>}
            {c.kind === "numeric" && <p className="muted">{t("xem.dienSo")}</p>}
            {c.kind === "upload" && <p className="muted">{t("xem.nopMedia")}</p>}
          </li>
        ))}
      </ol>
    </div>
  );
}
