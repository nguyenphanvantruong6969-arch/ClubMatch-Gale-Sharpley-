import LienKet from "@/components/LienKet";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
import { Suspense } from "react";
import ThongBao from "@/components/hoc_ky/ThongBao";
import TrangCan from "@/components/hoc_ky/TrangCan";
import GoiYChiTieu from "@/components/phan_bo/GoiYChiTieu";
import DongCho from "@/components/ui/DongCho";
import Skeleton from "@/components/ui/Skeleton";
import { layPhien } from "@/lib/auth/phien";
import type { Rest } from "@/lib/db/rest";
import { docHocKy, docOrg } from "@/lib/hoc_ky/du_lieu";
import { GIAI_DOAN } from "@/lib/hoc_ky/giai_doan";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { tinhGoiY } from "@/lib/phan_bo/chay_goi_y";
import { gocHamPython } from "@/lib/phan_bo/goc";
import { hrefCong, SLUG, UUID } from "@/lib/portal/dieu_huong";
import { thuThayDoi } from "./actions";
import { chanChuaDongY } from "@/lib/dong_y/chan";
import type { Locale } from "@/i18n/config";

export const dynamic = "force-dynamic";
/** Động cơ xếp lại cả trường sau từng bước, có thể tới gần một phút với trường lớn. */
export const maxDuration = 60;

/** CT2: gợi ý chuyển chỗ giữa các CLB cùng buổi cho kỳ sau. Khung trang hiện ngay, phần tính được gửi sau (Suspense). */
export default async function Page({ params }: { params: Promise<{ org: string; term: string }> }) {
  const { org, term } = await params;
  const locale = await getLocale();
  await chanChuaDongY(locale as Locale); // PX29: chưa đồng ý thì không đọc và không gửi dữ liệu
  const t = await getTranslations({ locale, namespace: "hocKy" });
  const g = await getTranslations({ locale, namespace: "hocKy.goiYChiTieu" });
  const khong = <TrangCan tieuDe={t.giu("khongTimThay.title")} noiDung={t.giu("khongTimThay.body")} />;
  if (!SLUG.test(org) || !UUID.test(term)) return khong;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={t.giu(`${p.loi}.title`)} noiDung={t.giu(`${p.loi}.body`)} />;
  const [o, h, quyen] = await Promise.all([docOrg(p.rest, org), docHocKy(p.rest, term), p.rest.rpc<boolean>("term_admin", { t: term })]);
  if (!o.ok || !o.data || !h.ok || !h.data || h.data.org_id !== o.data.id || quyen.data !== true) return khong;
  const daCongBo = GIAI_DOAN.indexOf(h.data.phase) >= GIAI_DOAN.indexOf("PUBLISHED");
  return (
    <div className="wrap page portal">
      <LienKet className="crumb" href={hrefCong(locale, `/a/${org}/hoc-ky/${term}/phan-bo`)}>← {h.data.name}</LienKet>
      <div className="page-head">
        <p className="chi-in">{o.data.name}, {h.data.name}</p>
        <h1>{g.giu("tieuDe")}</h1>
        <p className="lede">{g.giu("lede")}</p>
      </div>
      {!daCongBo ? <ThongBao loai="info" tieuDe={g.giu("chuaCongBo")} /> : (
        <Suspense fallback={<div className="gy"><p><DongCho dang viec={g("dangTinh")} /></p><Skeleton kieu="tieude" /><Skeleton kieu="the" dong={3} /></div>}>
          <KhoiGoiY rest={p.rest} token={p.token} locale={locale} term={term} />
        </Suspense>
      )}
    </div>
  );
}

async function KhoiGoiY({ rest, token, locale, term }: { rest: Rest; token: string; locale: string; term: string }) {
  const t = await getTranslations({ locale, namespace: "hocKy" });
  const g = (await getTranslations({ locale, namespace: "hocKy.goiYChiTieu" })).long;
  const goc = gocHamPython();
  const kq = goc ? await tinhGoiY({ rest, token }, term, goc, null) : null;
  if (kq?.ok && kq.data) return <GoiYChiTieu d={kq.data} g={g} thu={thuThayDoi} an={{ locale, term }} />;
  const l = kq ? kq.errors[0] ?? { code: "loi_chung", params: {} } : { code: "chua_cau_hinh", params: {} };
  return <ThongBao loai="err" tieuDe={l.code === "khong_tim_thay" ? t.giu("goiYChiTieu.khongCoGoi") : moTaLoi((k, v) => t(k as never, v as never), l, (k) => t.has(k as never))} />;
}
