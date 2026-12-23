import { getTranslations, setRequestLocale } from "next-intl/server";
import FlashView from "@/components/hoc_ky/Flash";
import ThongBao from "@/components/hoc_ky/ThongBao";
import TrangCan from "@/components/hoc_ky/TrangCan";
import TongHopPhanHoi from "@/components/ket_qua/TongHopPhanHoi";
import TongHopKhaoSat from "@/components/khao_sat/TongHopKhaoSat";
import { layPhien } from "@/lib/auth/phien";
import type { Buoi, Clb } from "@/lib/hoc_ky/du_lieu";
import { docHocKy, docOrg } from "@/lib/hoc_ky/du_lieu";
import { GIAI_DOAN } from "@/lib/hoc_ky/giai_doan";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { coTheXep, soDoiCho, type LanXep } from "@/lib/phan_bo/ket_qua";
import { hrefTuKiem } from "@/lib/phan_bo/tu_kiem";
import { docFlash, hrefCong, SLUG, UUID } from "@/lib/portal/dieu_huong";
import { chonLanXepAction, xepThuAction } from "./actions";

export const dynamic = "force-dynamic";
/** Động cơ có thể chạy tới một phút với trường lớn. */
export const maxDuration = 60;

type DongKq = { membership_id: string; day_id: string; club_id: string | null };
const TOI_DA_DONG = 20000;

/** C1: xếp thử, so sánh các lần (% nguyện vọng 1, số chưa có chỗ, số đổi chỗ), chọn một lần để công bố. */
export default async function Page({ params, searchParams }: {
  params: Promise<{ locale: string; org: string; term: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale, org, term } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "hocKy" });
  const lk = await getTranslations({ locale, namespace: "bs3.lienKet" });
  const tt = (k: string, v?: Record<string, string | number>) => t(k as never, v as never);
  const b2 = await getTranslations({ locale, namespace: "bs2" });
  const tc = await getTranslations({ locale, namespace: "thongBaoClb" });
  const coMa = (k: string) => t.has(k as never);
  const khong = <TrangCan tieuDe={t("khongTimThay.title")} noiDung={t("khongTimThay.body")} />;
  if (!SLUG.test(org) || !UUID.test(term)) return khong;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={t(`${p.loi}.title`)} noiDung={t(`${p.loi}.body`)} />;
  const [o, h] = await Promise.all([docOrg(p.rest, org), docHocKy(p.rest, term)]);
  if (!o.ok || !o.data || !h.ok || !h.data || h.data.org_id !== o.data.id) return khong;
  const [lan, hat, buoi, clb] = await Promise.all([
    p.rest.select<LanXep>("allocation_run", `term_id=eq.${term}&vong=eq.1&select=id,seed,input_hash,result_hash,stats,created_at,chosen_at&order=created_at.desc&limit=10`),
    p.rest.select<{ seed: number }>("term_lottery", `term_id=eq.${term}&select=seed&limit=1`),
    p.rest.select<Buoi>("session_day", `term_id=eq.${term}&select=id,term_id,label,weekday&order=label`),
    p.rest.select<Clb>("club", `term_id=eq.${term}&select=id,term_id,day_id,name,type,capacity&order=name`),
  ]);
  if (!lan.ok) return <TrangCan tieuDe={t("chung.loi")} noiDung={moTaLoi(tt, lan.errors[0], coMa)} />;
  const runs = lan.data ?? [];
  // Hai lần gần nhất: đếm số đổi chỗ, và tổng theo CLB của lần mới nhất.
  const kq = await Promise.all(runs.slice(0, 2).map((r) =>
    p.rest.select<DongKq>("allocation_result", `run_id=eq.${r.id}&select=membership_id,day_id,club_id&limit=${TOI_DA_DONG}`)));
  const moi = kq[0]?.ok ? kq[0].data ?? [] : [];
  const doi = kq.length === 2 && kq[1].ok ? soDoiCho(kq[1].data ?? [], moi) : null;
  const daXep = new Map<string, number>();
  for (const d of moi) if (d.club_id) daXep.set(d.club_id, (daXep.get(d.club_id) ?? 0) + 1);
  const tenBuoi = new Map((buoi.data ?? []).map((b) => [b.id, b.label]));
  const flash = docFlash(await searchParams);
  const phase = h.data.phase;
  const xepDuoc = coTheXep(phase);
  const daCongBo = GIAI_DOAN.indexOf(phase) >= GIAI_DOAN.indexOf("PUBLISHED");
  const fmt = new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-GB", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
  const hidden = (
    <>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="org" value={org} />
      <input type="hidden" name="term" value={term} />
    </>
  );
  const pt = (n: number, tong: number) => t("phanBo.phanTram", { n, pt: tong ? Math.round((n / tong) * 1000) / 10 : 0 });
  return (
    <div className="wrap page portal">
      <a className="crumb" href={hrefCong(locale, `/a/${org}/hoc-ky/${term}`)}>← {h.data.name}</a>
      <div className="page-head">
        <p className="eyebrow">{o.data.name}</p>
        <h1>{t("phanBo.tieuDe")}</h1>
        <p className="lede">{t("phanBo.moTa")}</p>
      </div>
      <FlashView flash={flash} t={tt} coMa={coMa} nhanGiaiDoan={(g) => t(`giaiDoan.${g}` as never)} />
      {daCongBo ? <ThongBao loai="info" tieuDe={t("phanBo.daCongBo")} /> : !xepDuoc && <ThongBao loai="info" tieuDe={t("phanBo.chuaDenLuc")} />}
      <p className="muted">{hat.ok && hat.data?.[0] ? t("phanBo.hatGiong", { seed: hat.data[0].seed }) : t("phanBo.hatGiongChua")}</p>
      <p><a href={hrefTuKiem(locale, term)}>{t("phanBo.tuKiem")}</a></p>
      {runs.some((r) => r.chosen_at) && (
        <p className="row-actions"><a className="btn btn-secondary" href={hrefCong(locale, `/a/${org}/hoc-ky/${term}/danh-sach`)}>{t("phanBo.moDanhSach")}</a>
          {" "}<a className="btn btn-secondary" href={hrefCong(locale, `/a/${org}/hoc-ky/${term}/bien-ban`)}>{lk("bienBan")}</a>
          {" "}<a className="btn btn-secondary" href={hrefCong(locale, `/a/${org}/hoc-ky/${term}/phieu`)}>{lk("phieu")}</a>
          {" "}<a className="btn btn-secondary" href={hrefCong(locale, `/a/${org}/hoc-ky/${term}/bao-cao`)}>{lk("baoCao")}</a></p>
      )}
      {daCongBo && runs.some((r) => r.chosen_at) && (
        <p className="row-actions"><a className="btn btn-secondary" href={hrefCong(locale, `/a/${org}/hoc-ky/${term}/vong-2`)}>{b2("admin.moTrang")}</a>
          <a className="btn btn-secondary" href={`${hrefCong(locale, `/a/${org}/hoc-ky/${term}/vong-2`)}?pv=doi_clb`}>{b2("admin.doiClb.moTrang")}</a></p>
      )}
      {xepDuoc && (
        <form action={xepThuAction} className="row-actions">
          {hidden}
          <button type="submit" className="btn btn-primary">{t("phanBo.xepNut")}</button>
          <span className="muted">{t("phanBo.xepGhiChu")}</span>
        </form>
      )}

      <section className="section" aria-labelledby="lan-xep">
        <h2 id="lan-xep">{t("phanBo.lanXep")}</h2>
        {runs.length === 0 ? <p className="muted">{t("phanBo.chuaCo")}</p> : (
          <div className="table-wrap">
            <table className="progress-table">
              <caption className="visually-hidden">{t("phanBo.lanXep")}</caption>
              <thead>
                <tr>
                  <th scope="col">{t("phanBo.cotLuc")}</th><th scope="col" className="cot-so">{t("phanBo.cotNv1")}</th><th scope="col" className="cot-so">{t("phanBo.cotNv23")}</th>
                  <th scope="col" className="cot-so">{t("phanBo.cotTuDo")}</th><th scope="col" className="cot-so">{t("phanBo.cotChuaXep")}</th><th scope="col">{t("phanBo.cotTrangThai")}</th>
                </tr>
              </thead>
              <tbody>
                {runs.map((r, i) => {
                  const s = r.stats;
                  const truoc = runs[i + 1];
                  return (
                    <tr key={r.id}>
                      <th scope="row">
                        {fmt.format(new Date(r.created_at))}
                        <span className="muted"> · {t("phanBo.soDong", { n: s.so_dong })}</span>
                        {i === 0 && doi !== null && <span className="muted"> · {t("phanBo.cotDoi")}: {doi}</span>}
                        {truoc && truoc.input_hash !== r.input_hash && <span className="muted"> · {t("phanBo.duLieuDoi")}</span>}
                      </th>
                      <td className="cot-so">{pt(s.nv1, s.so_dong)}</td>
                      <td className="cot-so">{pt(s.nv2_3, s.so_dong)}</td>
                      <td className="cot-so">{s.tu_do_thay}</td>
                      <td className="cot-so">{s.chua_xep}</td>
                      <td>
                        {r.chosen_at && <span className="chip">{t("phanBo.daChon")}</span>}
                        {i === 0 && !r.chosen_at && <span className="chip">{t("phanBo.moiNhat")}</span>}
                        {i === 0 && xepDuoc && !r.chosen_at && (
                          <form action={chonLanXepAction} className="row-actions">
                            {hidden}
                            <input type="hidden" name="run" value={r.id} />
                            <button type="submit" className="btn btn-secondary btn-small">{t("phanBo.chonNut")}</button>
                          </form>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {runs.length > 0 && xepDuoc && <p className="muted">{t("phanBo.chonGhiChu")}</p>}
      </section>

      <section className="section" aria-labelledby="lich">
        <h2 id="lich">{t("lich.tieuDe")}</h2>
        <p className="muted">{t("lich.lienKetMoTa")}</p>
        <p><a className="btn btn-secondary" href={hrefCong(locale, `/a/${org}/hoc-ky/${term}/lich`)}>{t("lich.moTrang")}</a></p>
      </section>
      {runs.length > 0 && (
        <section className="section" aria-labelledby="cong-bang">
          <h2 id="cong-bang">{t("congBang.tieuDe")}</h2>
          <p className="muted">{t("congBang.lienKetMoTa")}</p>
          <p><a className="btn btn-secondary" href={hrefCong(locale, `/a/${org}/hoc-ky/${term}/cong-bang`)}>{t("congBang.moTrang")}</a></p>
        </section>
      )}

      {moi.length > 0 && (
        <section className="section" aria-labelledby="theo-clb">
          <h2 id="theo-clb">{t("phanBo.theoClb")}</h2>
          <div className="table-wrap">
            <table className="progress-table">
              <caption className="visually-hidden">{t("phanBo.theoClb")}</caption>
              <thead>
                <tr><th scope="col">{t("phanBo.cotBuoi")}</th><th scope="col">{t("phanBo.cotClb")}</th><th scope="col" className="cot-so">{t("phanBo.cotCho")}</th><th scope="col" className="cot-so">{t("phanBo.cotDaXep")}</th></tr>
              </thead>
              <tbody>
                {[...(clb.data ?? [])]
                  .sort((a, b) => (tenBuoi.get(a.day_id) ?? "").localeCompare(tenBuoi.get(b.day_id) ?? "") || a.name.localeCompare(b.name))
                  .map((c) => {
                    const n = daXep.get(c.id) ?? 0;
                    const cho = c.type === "FREE" ? null : c.capacity;
                    return (
                      <tr key={c.id}>
                        <td>{tenBuoi.get(c.day_id) ?? ""}</td>
                        <th scope="row">{c.name}</th>
                        <td className="cot-so">{cho ?? t("phanBo.khongGioiHan")}</td>
                        <td className="cot-so">
                          {cho ? <span className="seat-bar" aria-hidden="true"><span className="seat-fill" style={{ width: `${Math.min(100, Math.round((n / cho) * 100))}%` }} /></span> : null}
                          <span>{n}</span>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {daCongBo && (
        <section className="section" aria-labelledby="kn">
          <h2 id="kn">{t("khieuNai.tieuDe")}</h2>
          <p className="muted">{t("khieuNai.lienKetMoTa")}</p>
          <p><a className="btn btn-secondary" href={hrefCong(locale, `/a/${org}/hoc-ky/${term}/khieu-nai`)}>{t("khieuNai.moTrang")}</a></p>
        </section>
      )}
      {daCongBo && (
        <section className="section" aria-labelledby="goi-y">
          <h2 id="goi-y">{t("goiYChiTieu.tieuDe")}</h2>
          <p className="muted">{t("goiYChiTieu.lienKetMoTa")}</p>
          <p><a className="btn btn-secondary" href={hrefCong(locale, `/a/${org}/hoc-ky/${term}/goi-y-chi-tieu`)}>{t("goiYChiTieu.moTrang")}</a></p>
        </section>
      )}
      {daCongBo && (
        <section className="section" aria-labelledby="cho">
          <h2 id="cho">{t("cho.tieuDe")}</h2>
          <p className="muted">{t("cho.lienKetMoTa")}</p>
          <p><a className="btn btn-secondary" href={hrefCong(locale, `/a/${org}/hoc-ky/${term}/danh-sach-cho`)}>{t("cho.moTrang")}</a></p>
        </section>
      )}
      {daCongBo && (
        <section className="section" aria-labelledby="doi-tay">
          <h2 id="doi-tay">{t("doiTay.tieuDe")}</h2>
          <p className="muted">{t("doiTay.lienKetMoTa")}</p>
          <p><a className="btn btn-secondary" href={hrefCong(locale, `/a/${org}/hoc-ky/${term}/doi-cho`)}>{t("doiTay.moTrang")}</a></p>
        </section>
      )}
      {daCongBo && (
        <section className="section" aria-labelledby="tb-clb">
          <h2 id="tb-clb">{tc("tieuDe")}</h2>
          <p className="muted">{tc("lienKetMoTa")}</p>
          <p><a className="btn btn-secondary" href={hrefCong(locale, `/a/${org}/hoc-ky/${term}/thong-bao-clb`)}>{tc("moTrang")}</a></p>
        </section>
      )}
      {daCongBo && (
        <section className="section" aria-labelledby="dd">
          <h2 id="dd">{t("diemDanh.tieuDe")}</h2>
          <p className="muted">{t("diemDanh.lienKetMoTa")}</p>
          <p className="row-actions">
            <a className="btn btn-secondary" href={hrefCong(locale, `/a/${org}/hoc-ky/${term}/diem-danh`)}>{t("diemDanh.moTrang")}</a>
            <a className="btn btn-secondary" href={hrefCong(locale, `/a/${org}/hoc-ky/${term}/tinh-hinh-clb`)}>{t("tinhHinh.moTrang")}</a>
            <a className="btn btn-secondary" href={hrefCong(locale, `/a/${org}/hoc-ky/${term}/su-kien`)}>{t("suKien.mo")}</a>
          </p>
        </section>
      )}
      {daCongBo && <TongHopPhanHoi locale={locale} termId={term} />}
      {daCongBo && <TongHopKhaoSat locale={locale} termId={term} />}
    </div>
  );
}
