import EmptyState from "@/components/ui/EmptyState";
import LienKet from "@/components/LienKet";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
import ThongBao from "@/components/hoc_ky/ThongBao";
import TrangCan from "@/components/hoc_ky/TrangCan";
import PortalTabs from "@/components/PortalTabs";
import type { Locale } from "@/i18n/config";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { privateMetadata } from "@/lib/seo";
import { docDanhSachHocKy, docOrg, type Clb } from "@/lib/hoc_ky/du_lieu";
import { moTaLoiThuThach } from "@/lib/thu_thach/loi";
import { docFlash, hrefCong, SLUG } from "@/lib/portal/dieu_huong";
import { tabGiaoVien } from "@/lib/portal/tab_cong";
import { coClbDangChay, xepTrang } from "@/lib/portal/trang_giao_vien";
import { docThuThachNhieuClb } from "@/lib/thu_thach/du_lieu";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const locale = await getLocale();
  return privateMetadata(locale, "/t/[org]");
}

export default async function Page({ params, searchParams }: {
  params: Promise<{ org: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { org } = await params;
  const locale = await getLocale();
  await requirePortal(locale as Locale, "/t/[org]", org);
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const t = await getTranslations({ locale, namespace: "thuThach" });
  const tt = t.long;
  const tTab = await getTranslations({ locale, namespace: "congTab" });
  if (!SLUG.test(org)) return <TrangCan tieuDe={h.giu("khongTimThay.title")} noiDung={h.giu("khongTimThay.body")} />;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={h.giu(`${p.loi}.title`)} noiDung={h.giu(`${p.loi}.body`)} />;
  const [o, gan] = await Promise.all([docOrg(p.rest, org), p.rest.select<{ club_id: string }>("club_staff", `user_id=eq.${p.uid}&select=club_id`)]);
  if (!o.ok || !o.data) return <TrangCan tieuDe={h.giu("khongTimThay.title")} noiDung={h.giu("khongTimThay.body")} />;
  const ids = (gan.data ?? []).map((g) => g.club_id);
  const [hk, clbs] = await Promise.all([docDanhSachHocKy(p.rest, o.data.id), ids.length
    ? p.rest.select<Clb>("club", `id=in.(${ids.join(",")})&select=id,term_id,day_id,name,description,type,capacity,room_capacity,min_members,max_groups,approved,setup_answers&order=name`)
    : Promise.resolve({ ok: true as const, data: [] as Clb[], errors: [] })]);
  const hocKy = new Map((hk.data ?? []).map((x) => [x.id, x]));
  // GV1: đọc mọi câu lạc bộ để biết có hiện tab Điểm danh; danh sách chỉ lấy loại tuyển chọn.
  const coDiemDanh = coClbDangChay(xepTrang(clbs.data ?? [], hk.data ?? []));
  const dsClb = (clbs.data ?? []).filter((c) => c.type === "SELECTIVE" && hocKy.has(c.term_id));
  const tc = await docThuThachNhieuClb(p.rest, dsClb.map((c) => c.id));
  const coThuThach = new Map((tc.data ?? []).map((x) => [x.club_id, x]));
  const flash = docFlash(await searchParams);
  return (
    <div className="wrap page portal">
      <PortalTabs nhanVung={tTab("label")} muc={tabGiaoVien(locale, org, "thuThach", (k) => tTab.giu(k), coDiemDanh)} />
      <div className="page-head">
        <h1>{t.giu("ds.title")}</h1>
      </div>
      {flash && "ok" in flash && t.has(`ok.${flash.ok}` as never) && <ThongBao loai="ok" tieuDe={tt.giu(`ok.${flash.ok}`, flash.params)} />}
      {flash && "loi" in flash && <ThongBao loai="err" tieuDe={h.ghep((hh, ng) => moTaLoiThuThach(hh as never, t.o(ng) as never, flash.loi, (k) => h.has(k as never)))} />}
      {!clbs.ok && <ThongBao loai="err" tieuDe={h.ghep((hh, ng) => moTaLoiThuThach(hh as never, t.o(ng) as never, clbs.errors[0], (k) => h.has(k as never)))} />}
      {dsClb.length === 0 && <EmptyState tieuDe={t.giu("ds.chuaCo")} moTa={t.giu("ds.chuaCoMoTa")} />}
      {dsClb.length > 0 && (
        <ul className="notice-list">
          {dsClb.map((c) => {
            const x = coThuThach.get(c.id);
            return (
              <li key={c.id} className="notice-item hang-viec hang-su-kien">
                <div>
                  <p className="notice-text"><strong>{c.name}</strong></p>
                  <p className="muted">{t.ghep((t) => `${hocKy.get(c.term_id)!.name}, ${x ? t(`loaiThuThach.${x.kind}`) : t("ds.chuaTao")}`)}</p>
                </div>
                <p className="gv-lk">
                  <LienKet className="cham" href={hrefCong(locale, `/t/${org}/thu-thach/${c.id}`)}>{x ? t.giu("ds.soan") : t.giu("ds.tao")}<span className="visually-hidden"> {c.name}</span></LienKet>
                  {x && <LienKet className="cham" href={hrefCong(locale, `/t/${org}/thu-thach/${c.id}/ket-qua`)}>{t.giu("soan.ketQua")}<span className="visually-hidden"> {c.name}</span></LienKet>}
                  {x?.kind === "MEDIA" && <LienKet className="cham" href={hrefCong(locale, `/t/${org}/thu-thach/${c.id}/cham`)}>{t.giu("kq.denHangDoi")}<span className="visually-hidden"> {c.name}</span></LienKet>}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
