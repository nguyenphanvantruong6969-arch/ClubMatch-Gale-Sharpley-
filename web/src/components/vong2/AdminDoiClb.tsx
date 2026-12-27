import { ngayGio } from "@/i18n/ngay_gio";
import NutGui from "@/components/ui/NutGui";
import { getTranslations } from "@/i18n/dich_may_chu";
import { congBoVong2Action, dongVong2Action, moVong2Action, xepVong2Action } from "@/app/[locale]/a/[org]/hoc-ky/[term]/vong-2/actions";
import HangGap from "@/components/cong_cu_clb/HangGap";
import ThongBao from "@/components/hoc_ky/ThongBao";
import type { Rest } from "@/lib/db/rest";
import { GIAI_DOAN_DOI_CLB, TRAN_ROI_MAC_DINH, type TongQuanVong2 } from "@/lib/phan_bo/vong2";

type DongKq = { membership_id: string; day_id: string; club_id: string | null; rank: number | null };
type ThongKeDoi = { so_dong: number; so_xin?: number; da_xep: number; chua_xep: number; bi_chan?: number };
type Lan = { id: string; created_at: string; stats: ThongKeDoi };

/**
 * T1-5 "Cơ hội thứ hai" (doi_clb), phần admin của trang vòng 2: mốc cửa sổ (ngày 14-18 sau công bố), chỗ dư từng CLB (CLB còn người chờ
 * thì đóng), mở với `cho_vang` và trần rời CLB, đóng, xếp thử, xem trước có nhãn ổn định (hoặc cảnh báo khi bước chặn đã chặn ai), công bố.
 */
export default async function AdminDoiClb({ locale, org, term, phase, rest, d, maHs, nhanBuoi }: {
  locale: string; org: string; term: string; phase: string; rest: Rest; d: TongQuanVong2;
  maHs: Map<string, string>; nhanBuoi: Map<string, string>;
}) {
  const b = await getTranslations({ locale, namespace: "bs2" });
  const ngay = ngayGio(locale, { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
  const duocPhep = (GIAI_DOAN_DOI_CLB as readonly string[]).includes(phase);
  const trangThai = d.cua?.trang_thai ?? null;
  const lan = await rest.select<Lan>("allocation_run", `term_id=eq.${term}&vong=eq.2&pham_vi=eq.doi_clb&select=id,created_at,stats&order=created_at.desc&limit=1`);
  const moi = lan.ok ? (lan.data ?? [])[0] : undefined;
  const xem = moi ? await rest.select<DongKq>("allocation_result", `run_id=eq.${moi.id}&club_id=not.is.null&select=membership_id,day_id,club_id,rank&limit=5000`) : null;
  const dongXem = xem && xem.ok ? xem.data ?? [] : [];
  const ten = new Map(d.clb.map((c) => [c.club_id, c.name]));
  const biChan = moi?.stats.bi_chan ?? 0;
  const hidden = (
    <>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="org" value={org} />
      <input type="hidden" name="term" value={term} />
      <input type="hidden" name="pham_vi" value="doi_clb" />
    </>
  );
  const choDu = (c: TongQuanVong2["clb"][number]) =>
    c.loai === "FREE" ? b.giu("admin.doiClb.khongGioiHan") : c.co_nguoi_cho ? b.giu("admin.doiClb.dongVinhCho") : String(c.con_lai ?? 0);
  const congBoDuoc = duocPhep && trangThai === "dong" && !!moi && d.cua?.run_id === moi.id;
  const tranMacDinh = d.cua ? d.cua.tran_roi_clb ?? "" : TRAN_ROI_MAC_DINH;
  return (
    <>
      <p className="lede">{b.giu("admin.doiClb.moTa")}</p>
      <div className="hai-cot">
        <div className="cot-chinh">
          {!duocPhep && <ThongBao loai="info" tieuDe={b.giu("admin.doiClb.chiTheoDoi")} />}
          <p>{d.moc?.cong_bo ? b.ghep((b, l) => b("admin.doiClb.moc", { mo: ngay(d.moc!.mo, l), dong: ngay(d.moc!.dong, l), ks: ngay(d.moc!.khao_sat_mo, l) })) : b.giu("admin.doiClb.chuaCongBo")}</p>
          <p>{b.doan((b, l) => <>{b("admin.trangThai")}: <strong>{trangThai ? b(`admin.tt.${trangThai}` as never) : b("admin.tt.chuaMo")}</strong>
            {d.cua?.het_han ? <span className="muted">, {b("hanNop", { han: ngay(d.cua.het_han, l) })}</span> : null}
            <br />{b("admin.doiClb.demHocSinh", { n: d.hoc_sinh, nop: d.da_nop })}</>)}</p>
          {d.cua && (
            <p className="muted">{b.ghep((b) => b("admin.doiClb.thamSo", {
              vang: d.cua?.cho_vang ? b("admin.doiClb.co") : b("admin.doiClb.khong"),
              tran: d.cua?.tran_roi_clb ?? b("admin.doiClb.khongTran"),
            }))}</p>
          )}

          {duocPhep && trangThai !== "cong_bo" && (
            <div className="form-grid">
              {(trangThai === null || trangThai === "dong") && (
                <form id="dc-mo" action={moVong2Action}>
                  {hidden}
                  <NutGui className={trangThai === "dong" ? "link-btn" : "btn btn-primary"}>{trangThai === "dong" ? b.giu("admin.moLai") : b.giu("admin.doiClb.mo")}</NutGui>
                </form>
              )}
              {trangThai === "mo" && (
                <form action={dongVong2Action} className="row-actions">{hidden}<NutGui className="btn btn-primary">{b.giu("admin.dong")}</NutGui><span className="muted">{b.giu("admin.dongGhiChu")}</span></form>
              )}
              {trangThai === "dong" && (
                <form action={xepVong2Action} className="row-actions">{hidden}<NutGui className={`btn ${congBoDuoc ? "btn-secondary" : "btn-primary"}`}>{b.giu("admin.xep")}</NutGui><span className="muted">{b.giu("admin.xepGhiChu")}</span></form>
              )}
            </div>
          )}

          <section className="section" aria-labelledby="dc-xem">
            <h2 id="dc-xem">{b.giu("admin.xemTruoc")}</h2>
            {!moi ? <p className="muted">{b.giu("admin.chuaXep")}</p> : (
              <>
                <p>{b.ghep((b, l) => b("admin.doiClb.lanMoi", { luc: ngay(moi.created_at, l), xin: moi.stats.so_xin ?? 0, doi: moi.stats.da_xep }))}</p>
                {biChan === 0
                  ? <ThongBao loai="info" tieuDe={b.giu("admin.doiClb.nhanOnDinh")} />
                  : <ThongBao loai="info" tieuDe={b.giu("admin.doiClb.daChan", { n: biChan })} />}
                {dongXem.length === 0 ? <p className="muted">{b.giu("admin.doiClb.khongAiDoi")}</p> : (
                  <div className="table-wrap" tabIndex={0}>
                    <table className="progress-table">
                      <caption className="visually-hidden">{b.giu("admin.xemTruoc")}</caption>
                      <thead><tr><th scope="col">{b.giu("admin.cotHocSinh")}</th><th scope="col">{b.giu("admin.cotBuoi")}</th><th scope="col">{b.giu("admin.doiClb.cotClbMoi")}</th></tr></thead>
                      <tbody>
                        {dongXem.map((r) => (
                          <tr key={`${r.membership_id}:${r.day_id}`}>
                            <th scope="row">{maHs.get(r.membership_id) ?? r.membership_id.slice(0, 8)}</th>
                            <td style={{ whiteSpace: "nowrap" }}>{nhanBuoi.get(r.day_id) ?? ""}</td>
                            <td>{b.ghep((b) => `${ten.get(r.club_id ?? "") ?? ""} (${b("admin.nguyenVong", { so: r.rank ?? 0 })})`)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {congBoDuoc && (
                  <form action={congBoVong2Action} className="row-actions">
                    {hidden}
                    <input type="hidden" name="run" value={moi!.id} />
                    <NutGui className="btn btn-primary">{b.giu("admin.doiClb.congBo")}</NutGui>
                    <span className="muted">{b.giu("admin.doiClb.congBoGhiChu")}</span>
                  </form>
                )}
              </>
            )}
          </section>
        </div>
        <div className="cot-phu">
          <div className="hang-gap-ds">
            {duocPhep && (trangThai === null || trangThai === "dong") && (
              <HangGap nhom="dc-chon" ten={b.giu("admin.doiClb.tuyChon")} tinhTrang={b.ghep((b) => b("admin.doiClb.tuyChonTt", { vang: d.cua?.cho_vang ? b("admin.doiClb.co") : b("admin.doiClb.khong"), tran: tranMacDinh === "" ? b("admin.doiClb.khongTran") : tranMacDinh }))}>
                <p className="muted">{b.ghep((b) => b("admin.apDungKhiMo", { nut: trangThai === "dong" ? b("admin.moLai") : b("admin.doiClb.mo") }))}</p>
                <p className="field"><label htmlFor="dc-het-han">{b.giu("admin.doiClb.hanTuChon")}</label><input id="dc-het-han" name="het_han" type="datetime-local" form="dc-mo" /></p>
                <p className="check">
                  <input id="dc-cho-vang" name="cho_vang" type="checkbox" value="1" defaultChecked={!!d.cua?.cho_vang} form="dc-mo" />
                  <label htmlFor="dc-cho-vang">{b.giu("admin.doiClb.choVang")}</label>
                </p>
                <p className="field">
                  <label htmlFor="dc-tran">{b.giu("admin.doiClb.tranRoi")}</label>
                  <input id="dc-tran" name="tran_roi" type="number" className="be-so" min={1} max={999} inputMode="numeric" defaultValue={tranMacDinh} form="dc-mo" />
                  <span className="hint">{b.giu("admin.doiClb.tranGhiChu")}</span>
                </p>
              </HangGap>
            )}
            <HangGap nhom="dc" ten={b.giu("admin.doiClb.choDu")} tinhTrang={d.clb.length === 0 ? b.giu("admin.khongClb") : b.giu("admin.doiClb.tomTatCho", { n: d.clb.length })}>
              {d.clb.length === 0 ? <p className="muted">{b.giu("admin.khongClb")}</p> : (
                <ul className="list-rows">
                  {d.clb.map((c) => (
                    <li key={c.club_id} className="list-row">
                      <span><strong>{c.name}</strong> <span className="muted">{nhanBuoi.get(c.day_id) ?? ""}</span><br />
                        <span className="muted">{b.ghep((b) => `${b("admin.cotSucChua")} ${c.suc_chua ?? "—"}, ${b("admin.cotDangGiu")} ${c.dang_giu}, ${b("admin.cotLoiMoi")} ${c.loi_moi_mo}, ${b("admin.doiClb.cotToiThieu")} ${c.min_members ?? "—"}`)}</span></span>
                      <span>{b.doan((b) => <>{b("admin.doiClb.cotChoDu")} <strong>{choDu(c)}</strong></>)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </HangGap>
          </div>
        </div>
      </div>
    </>
  );
}
