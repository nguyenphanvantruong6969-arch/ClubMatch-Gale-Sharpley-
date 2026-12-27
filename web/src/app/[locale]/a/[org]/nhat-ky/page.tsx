import LienKet from "@/components/LienKet";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
import NhatKyBang from "@/components/nhat_ky/NhatKyBang";
import HangGap from "@/components/cong_cu_clb/HangGap";
import ThongBao from "@/components/hoc_ky/ThongBao";
import TrangCan from "@/components/hoc_ky/TrangCan";
import type { Locale } from "@/i18n/config";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { docOrg } from "@/lib/hoc_ky/du_lieu";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { docTen } from "@/lib/nhat_ky/de_doc";
import { docBoLoc, docNhatKy, hrefTrang, kiemChuoi } from "@/lib/nhat_ky/nhat_ky";
import { hrefCong, SLUG } from "@/lib/portal/dieu_huong";
import { privateMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const locale = await getLocale();
  return privateMetadata(locale, "/a/[org]");
}

/** Nhật ký thao tác của trường: chỉ đọc, mới nhất trước, 50 dòng một trang, lọc theo hành động và ngày. RLS chỉ cho quản trị trường xem. */
export default async function Page({ params, searchParams }: {
  params: Promise<{ org: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { org } = await params;
  const locale = await getLocale();
  await requirePortal(locale as Locale, "/a/[org]", org);
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const t = await getTranslations({ locale, namespace: "nhatKy" });
  if (!SLUG.test(org)) return <TrangCan tieuDe={h.giu("khongTimThay.title")} noiDung={h.giu("khongTimThay.body")} />;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={h.giu(`${p.loi}.title`)} noiDung={h.giu(`${p.loi}.body`)} />;
  const o = await docOrg(p.rest, org);
  if (!o.ok || !o.data) return <TrangCan tieuDe={h.giu("khongTimThay.title")} noiDung={h.giu("khongTimThay.body")} />;
  const sp = await searchParams;
  const loc = docBoLoc(sp);
  // BM5: kiểm chuỗi băm tính lại băm của MỌI dòng của trường, nên chỉ chạy khi admin bấm (?kiem=chuoi), không chạy mỗi lần mở trang.
  const coKiem = sp.kiem === "chuoi";
  const [r, chuoi] = await Promise.all([docNhatKy(p.rest, o.data.id, loc), coKiem ? kiemChuoi(p.rest, o.data.id) : Promise.resolve(null)]);
  const goc = hrefCong(locale, `/a/${org}/nhat-ky`);
  const ten = r.ok && r.data ? await docTen(p.rest, o.data.id, r.data.dong) : {};
  // Chưa kiểm: hàng "Kiểm tra nhật ký" đứng cùng dòng với bộ lọc; đã kiểm: kết quả hiện ở trên, không gấp.
  const nutKiem = !chuoi && (
    <div className="hang-gap-ds" id="chuoi-bam" style={{ flex: "1 1 16rem", marginBlockStart: "1.5rem" }}>
      <HangGap nhom="chuoi" ten={t.giu("kiemChuoi")} tinhTrang={t.giu("chuaKiem")}>
        <p className="muted">{t.giu("kiemChuoiMoTa")}</p>
        <p><LienKet className="link-btn" href={`${goc}?kiem=chuoi#chuoi-bam`}>{t.giu("kiemChuoi")}</LienKet></p>
      </HangGap>
    </div>
  );
  return (
    <div className="wrap page portal">
      <div className="page-head">
        <h1>{t.giu("title")}</h1>
        <p className="lede">{t.giu("lede")}</p>
      </div>
      {chuoi && (
        <div id="chuoi-bam">
          {!chuoi.ok || !chuoi.data ? (
          <ThongBao loai="err" tieuDe={t.giu("chuoiLoi")} />
        ) : (
          <>
            {chuoi.data.hop_le ? (
              <p><span className="chip chip-ok">{t.giu("chuoiHopLe", { n: chuoi.data.so_dong })}</span></p>
            ) : (
              <ThongBao loai="err" tieuDe={t.giu("chuoiDut", { so: chuoi.data.dut?.chuoi_so ?? 0,
                lyDo: t.has(`chuoiLyDo.${chuoi.data.dut?.ly_do}` as never) ? t(`chuoiLyDo.${chuoi.data.dut?.ly_do}` as never) : String(chuoi.data.dut?.ly_do ?? "") })} />
            )}
            {chuoi.data.dong_cu_chua_noi > 0 && <p className="muted">{t.giu("chuoiCu", { n: chuoi.data.dong_cu_chua_noi })}</p>}
            {chuoi.data.dong_cuoi && (
              <p className="muted">{t.doan((t) => <>{t("chuoiDau")} <code className="ma-dai">{chuoi.data?.dong_cuoi?.bam}</code></>)}</p>
            )}
          </>
        )}
        </div>
      )}
      {!r.ok || !r.data ? (
        <>
          <ThongBao loai="err" tieuDe={h.ghep((hh) => moTaLoi(hh as never, r.errors[0], (k) => h.has(k as never)))} />
          {nutKiem}
        </>
      ) : (
        <NhatKyBang
          canhLoc={nutKiem}
          dong={r.data.dong}
          loc={loc}
          coTrangSau={r.data.coTrangSau}
          hrefTruoc={loc.trang > 1 ? hrefTrang(goc, loc, loc.trang - 1) : null}
          hrefSau={hrefTrang(goc, loc, loc.trang + 1)}
          tx={t.long}
          coMa={(k) => t.has(k as never)}
          ten={ten}
        />
      )}
    </div>
  );
}
