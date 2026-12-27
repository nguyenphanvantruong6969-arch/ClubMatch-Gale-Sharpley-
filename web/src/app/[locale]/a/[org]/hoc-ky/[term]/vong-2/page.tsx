import { ngayGio } from "@/i18n/ngay_gio";
import { xepTheoThu } from "@/lib/hoc_ky/thu_tu_buoi";
import { hoacDich } from "@/i18n/giu_cho";
import DongCho from "@/components/ui/DongCho";
import NutGui from "@/components/ui/NutGui";
import LienKet from "@/components/LienKet";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
import FlashView from "@/components/hoc_ky/Flash";
import ThongBao from "@/components/hoc_ky/ThongBao";
import HangGap from "@/components/cong_cu_clb/HangGap";
import AdminDoiClb from "@/components/vong2/AdminDoiClb";
import TrangCan from "@/components/hoc_ky/TrangCan";
import { layPhien } from "@/lib/auth/phien";
import { docHocKy, docOrg } from "@/lib/hoc_ky/du_lieu";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { docTongQuanVong2, GIAI_DOAN_VONG2, type PhamViVong2 } from "@/lib/phan_bo/vong2";
import { docFlash, hrefCong, SLUG, UUID } from "@/lib/portal/dieu_huong";
import { congBoVong2Action, dongVong2Action, moVong2Action, xepVong2Action } from "./actions";
import { chanChuaDongY } from "@/lib/dong_y/chan";
import type { Locale } from "@/i18n/config";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type DongKq = { membership_id: string; day_id: string; club_id: string | null; rank: number | null };
type Lan = { id: string; created_at: string; stats: { so_dong: number; da_xep: number; chua_xep: number } };

/**
 * BS2: mở/đóng vòng 2, xếp thử trên chỗ còn lại, xem trước, công bố. Chỗ vòng 1 không bao giờ đổi.
 * T1-5: bộ chọn phạm vi (`?pv=doi_clb`) mở phần "Cơ hội thứ hai" (đổi CLB trên chỗ dư, pha MONITORING) trên cùng trang.
 */
export default async function Page({ params, searchParams }: {
  params: Promise<{ org: string; term: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { org, term } = await params;
  const locale = await getLocale();
  await chanChuaDongY(locale as Locale); // PX29: chưa đồng ý thì không đọc và không gửi dữ liệu
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const b = await getTranslations({ locale, namespace: "bs2" });
  const dich = hoacDich(b.long, h.long);
  const coMa = (k: string) => b.has(k as never) || h.has(k as never);
  const khong = <TrangCan tieuDe={h.giu("khongTimThay.title")} noiDung={h.giu("khongTimThay.body")} />;
  if (!SLUG.test(org) || !UUID.test(term)) return khong;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={h.giu(`${p.loi}.title`)} noiDung={h.giu(`${p.loi}.body`)} />;
  const [o, hk] = await Promise.all([docOrg(p.rest, org), docHocKy(p.rest, term)]);
  if (!o.ok || !o.data || !hk.ok || !hk.data || hk.data.org_id !== o.data.id) return khong;
  const sp = await searchParams;
  const phamVi: PhamViVong2 = sp.pv === "doi_clb" ? "doi_clb" : "chua_co_cho";
  const tq = await docTongQuanVong2(p.rest, term, phamVi);
  if (!tq.ok || !tq.data) return <TrangCan tieuDe={b.giu("admin.tieuDe")} noiDung={dich.ghep((dich) => moTaLoi(dich, tq.errors[0], coMa))} />;
  const d = tq.data;
  const phase = hk.data.phase;
  const duocPhep = (GIAI_DOAN_VONG2 as readonly string[]).includes(phase);
  const trangThai = d.cua?.trang_thai ?? null;
  const [lan, buoi, hs] = await Promise.all([
    p.rest.select<Lan>("allocation_run", `term_id=eq.${term}&vong=eq.2&or=(pham_vi.is.null,pham_vi.eq.chua_co_cho)&select=id,created_at,stats&order=created_at.desc&limit=5`),
    p.rest.select<{ id: string; label: string; weekday: number | null }>("session_day", `term_id=eq.${term}&select=id,label,weekday`).then((r) => (r.ok && r.data ? { ...r, data: xepTheoThu(r.data) } : r)),
    p.rest.select<{ id: string; student_code: string | null; class_name: string | null }>("membership", `org_id=eq.${o.data.id}&role=eq.student&select=id,student_code,class_name&limit=5000`),
  ]);
  const moi = lan.ok ? (lan.data ?? [])[0] : undefined;
  const xem = moi ? await p.rest.select<DongKq>("allocation_result", `run_id=eq.${moi.id}&select=membership_id,day_id,club_id,rank&limit=5000`) : null;
  const ten = new Map(d.clb.map((c) => [c.club_id, c.name]));
  const nhanBuoi = new Map((buoi.data ?? []).map((x) => [x.id, x.label]));
  const maHs = new Map((hs.data ?? []).map((x) => [x.id, `${x.student_code ?? x.id.slice(0, 8)}${x.class_name ? `, ${x.class_name}` : ""}`]));
  const fmt = ngayGio(locale, { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
  const hidden = (
    <>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="org" value={org} />
      <input type="hidden" name="term" value={term} />
    </>
  );
  const dongXem = xem && xem.ok ? xem.data ?? [] : [];
  const goc = hrefCong(locale, `/a/${org}/hoc-ky/${term}/vong-2`);
  const chonPhamVi = (
    <nav aria-label={b("admin.phamVi")} className="portal-tabs">
      <LienKet href={goc} aria-current={phamVi === "chua_co_cho" ? "page" : undefined}>{b.giu("admin.pvChuaCoCho")}</LienKet>
      <LienKet href={`${goc}?pv=doi_clb`} aria-current={phamVi === "doi_clb" ? "page" : undefined}>{b.giu("admin.pvDoiClb")}</LienKet>
    </nav>
  );
  if (phamVi === "doi_clb") {
    return (
      <div className="wrap page portal">
        <LienKet className="crumb" href={hrefCong(locale, `/a/${org}/hoc-ky/${term}/phan-bo`)}>← {hk.data.name}</LienKet>
        <div className="page-head">
          <h1>{b.giu("admin.doiClb.tieuDe")}</h1>
        </div>
        {chonPhamVi}
        <FlashView flash={docFlash(sp)} t={dich} coMa={coMa} />
        <AdminDoiClb locale={locale} org={org} term={term} phase={phase} rest={p.rest} d={d} maHs={maHs} nhanBuoi={nhanBuoi} />
      </div>
    );
  }
  const congBoDuoc = duocPhep && trangThai === "dong" && !!moi && d.cua?.run_id === moi.id;
  const coFormMo = duocPhep && (trangThai === null || trangThai === "dong");
  return (
    <div className="wrap page portal">
      <LienKet className="crumb" href={hrefCong(locale, `/a/${org}/hoc-ky/${term}/phan-bo`)}>← {hk.data.name}</LienKet>
      <div className="page-head">
        <h1>{b.giu("admin.tieuDe")}</h1>
        <p className="lede">{b.giu("admin.moTa")}</p>
      </div>
      {chonPhamVi}
      <FlashView flash={docFlash(sp)} t={dich} coMa={coMa} />
      <div className="hai-cot">
        <div className="cot-chinh">
          {!duocPhep && <ThongBao loai="info" tieuDe={b.giu("admin.sauCongBo")} />}
          <p>{b.doan((b, l) => <>{b("admin.trangThai")}: <strong>{trangThai ? b(`admin.tt.${trangThai}` as never) : b("admin.tt.chuaMo")}</strong>
            {d.cua?.het_han ? <span className="muted">, {b("hanNop", { han: fmt(d.cua.het_han, l) })}</span> : null}
            <br />{b("admin.demHocSinh", { n: d.hoc_sinh, nop: d.da_nop })}</>)}</p>

          {duocPhep && trangThai !== "cong_bo" && (
            <div className="form-grid">
              {(trangThai === null || trangThai === "dong") && (
                <form id="v2-mo" action={moVong2Action}>
                  {hidden}
                  <NutGui className={trangThai === "dong" ? "link-btn" : "btn btn-primary"}>{trangThai === "dong" ? b.giu("admin.moLai") : b.giu("admin.mo")}</NutGui>
                </form>
              )}
              {trangThai === "mo" && (
                <form action={dongVong2Action} className="row-actions">{hidden}<NutGui className="btn btn-primary">{b.giu("admin.dong")}</NutGui><span className="muted">{b.giu("admin.dongGhiChu")}</span></form>
              )}
              {trangThai === "dong" && (
                <form action={xepVong2Action} className="row-actions">{hidden}<NutGui className={`btn ${congBoDuoc ? "btn-secondary" : "btn-primary"}`}>{b.giu("admin.xep")}</NutGui><DongCho viec={b("admin.dangXep")}>{b.giu("admin.xepGhiChu")}</DongCho></form>
              )}
            </div>
          )}

          <section className="section" aria-labelledby="v2-xem">
            <h2 id="v2-xem">{b.giu("admin.xemTruoc")}</h2>
            {!moi ? <p className="muted">{b.giu("admin.chuaXep")}</p> : (
              <>
                <p>{b.ghep((b, l) => b("admin.lanMoi", { luc: fmt(moi.created_at, l), xep: moi.stats.da_xep, chua: moi.stats.chua_xep }))}</p>
                <div className="table-wrap" tabIndex={0}>
                  <table className="progress-table">
                    <caption className="visually-hidden">{b.giu("admin.xemTruoc")}</caption>
                    <thead><tr><th scope="col">{b.giu("admin.cotHocSinh")}</th><th scope="col">{b.giu("admin.cotBuoi")}</th><th scope="col">{b.giu("admin.cotKetQua")}</th></tr></thead>
                    <tbody>
                      {dongXem.map((r) => (
                        <tr key={`${r.membership_id}:${r.day_id}`}>
                          <th scope="row">{maHs.get(r.membership_id) ?? r.membership_id.slice(0, 8)}</th>
                          <td style={{ whiteSpace: "nowrap" }}>{nhanBuoi.get(r.day_id) ?? ""}</td>
                          <td>{b.ghep((b) => r.club_id ? `${ten.get(r.club_id) ?? ""} (${b("admin.nguyenVong", { so: r.rank ?? 0 })})` : b("admin.chuaCoCho"))}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {congBoDuoc && (
                  <form action={congBoVong2Action} className="row-actions">
                    {hidden}
                    <input type="hidden" name="run" value={moi!.id} />
                    <NutGui className="btn btn-primary">{b.giu("admin.congBo")}</NutGui>
                    <span className="muted">{b.giu("admin.congBoGhiChu")}</span>
                  </form>
                )}
              </>
            )}
          </section>
        </div>
        <div className="cot-phu">
          <div className="hang-gap-ds">
            {coFormMo && (
              <HangGap nhom="v2-han" ten={b.giu("admin.datHan")}>
                <p className="muted">{b.ghep((b) => b("admin.apDungKhiMo", { nut: trangThai === "dong" ? b("admin.moLai") : b("admin.mo") }))}</p>
                <p className="field"><label htmlFor="het_han">{b.giu("admin.hanTuChon")}</label><input id="het_han" name="het_han" type="datetime-local" form="v2-mo" /></p>
              </HangGap>
            )}
            <HangGap nhom="v2" ten={b.giu("admin.choConLai")} tinhTrang={d.clb.length === 0 ? b.giu("admin.khongClb") : b.giu("admin.tomTatCho", { clb: d.clb.length, n: d.clb.reduce((s, c) => s + (c.con_lai ?? 0), 0) })}>
              {d.clb.length === 0 ? <p className="muted">{b.giu("admin.khongClb")}</p> : (
                <ul className="list-rows">
                  {d.clb.map((c) => (
                    <li key={c.club_id} className="list-row">
                      <span><strong>{c.name}</strong> <span className="muted">{nhanBuoi.get(c.day_id) ?? ""}</span><br />
                        <span className="muted">{b.ghep((b) => `${b("admin.cotSucChua")} ${c.suc_chua}, ${b("admin.cotDangGiu")} ${c.dang_giu}, ${b("admin.cotLoiMoi")} ${c.loi_moi_mo}`)}</span></span>
                      <span>{b.doan((b) => <>{b("admin.cotConLai")} <strong>{c.con_lai}</strong></>)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </HangGap>
          </div>
        </div>
      </div>
    </div>
  );
}
