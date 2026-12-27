import { ngayGio } from "@/i18n/ngay_gio";
import { xepTheoThu } from "@/lib/hoc_ky/thu_tu_buoi";
import DongCho from "@/components/ui/DongCho";
import NutGui from "@/components/ui/NutGui";
import LienKet from "@/components/LienKet";
import { Fragment } from "react";
import { phanTramChu, tiLe } from "@/lib/phan_bo/cong_bang";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
import FlashView from "@/components/hoc_ky/Flash";
import ThongBao from "@/components/hoc_ky/ThongBao";
import TrangCan from "@/components/hoc_ky/TrangCan";
import HangLienKet from "@/components/hoc_ky/HangLienKet";
import HangGap from "@/components/cong_cu_clb/HangGap";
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
import { chanChuaDongY } from "@/lib/dong_y/chan";
import type { Locale } from "@/i18n/config";

export const dynamic = "force-dynamic";
/** Động cơ có thể chạy tới một phút với trường lớn. */
export const maxDuration = 60;

type DongKq = { membership_id: string; day_id: string; club_id: string | null };
const TOI_DA_DONG = 20000;

/** C1: xếp thử, so sánh các lần (% nguyện vọng 1, số chưa có chỗ, số đổi chỗ), chọn một lần để công bố. */
export default async function Page({ params, searchParams }: {
  params: Promise<{ org: string; term: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { org, term } = await params;
  const locale = await getLocale();
  await chanChuaDongY(locale as Locale); // PX29: chưa đồng ý thì không đọc và không gửi dữ liệu
  const t = await getTranslations({ locale, namespace: "hocKy" });
  const lk = await getTranslations({ locale, namespace: "bs3.lienKet" });
  const tt = t.long;
  const b2 = await getTranslations({ locale, namespace: "bs2" });
  const tc = await getTranslations({ locale, namespace: "thongBaoClb" });
  const coMa = (k: string) => t.has(k as never);
  const khong = <TrangCan tieuDe={t.giu("khongTimThay.title")} noiDung={t.giu("khongTimThay.body")} />;
  if (!SLUG.test(org) || !UUID.test(term)) return khong;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={t.giu(`${p.loi}.title`)} noiDung={t.giu(`${p.loi}.body`)} />;
  const [o, h] = await Promise.all([docOrg(p.rest, org), docHocKy(p.rest, term)]);
  if (!o.ok || !o.data || !h.ok || !h.data || h.data.org_id !== o.data.id) return khong;
  const [lan, hat, buoi, clb] = await Promise.all([
    p.rest.select<LanXep>("allocation_run", `term_id=eq.${term}&vong=eq.1&select=id,seed,input_hash,result_hash,stats,created_at,chosen_at&order=created_at.desc&limit=10`),
    p.rest.select<{ seed: number }>("term_lottery", `term_id=eq.${term}&select=seed&limit=1`),
    p.rest.select<Buoi>("session_day", `term_id=eq.${term}&select=id,term_id,label,weekday&order=label`).then((r) => (r.ok && r.data ? { ...r, data: xepTheoThu(r.data) } : r)),
    p.rest.select<Clb>("club", `term_id=eq.${term}&select=id,term_id,day_id,name,type,capacity&order=name`),
  ]);
  if (!lan.ok) return <TrangCan tieuDe={t.giu("chung.loi")} noiDung={t.ghep((tt) => moTaLoi(tt as never, lan.errors[0], coMa))} />;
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
  const fmt = ngayGio(locale, { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
  const hidden = (
    <>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="org" value={org} />
      <input type="hidden" name="term" value={term} />
    </>
  );
  const daChon = runs.some((r) => r.chosen_at);
  const trang = (duong: string) => hrefCong(locale, `/a/${org}/hoc-ky/${term}/${duong}`);
  const pt = (n: number, tong: number, l = locale) => t("phanBo.phanTram", { n, pt: phanTramChu(l, tiLe(n, tong)) });
  const ptGiu = (n: number, tong: number) => t.ghep((_, l) => pt(n, tong, l));
  const bangClb = (
          <div className="table-wrap bang-gon bang-ten" tabIndex={0}>
              <table className="progress-table">
                <caption className="visually-hidden">{t.giu("phanBo.theoClb")}</caption>
                <thead>
                  <tr><th scope="col" className="an-hep">{t.giu("phanBo.cotBuoi")}</th><th scope="col">{t.giu("phanBo.cotClb")}</th><th scope="col" className="cot-so an-hep">{t.giu("phanBo.cotCho")}</th><th scope="col" className="cot-so">{t.giu("phanBo.cotDaXep")}</th></tr>
                </thead>
                <tbody>
                  {[...(clb.data ?? [])]
                    .sort((a, b) => (tenBuoi.get(a.day_id) ?? "").localeCompare(tenBuoi.get(b.day_id) ?? "") || a.name.localeCompare(b.name))
                    .map((c) => {
                      const n = daXep.get(c.id) ?? 0;
                      const cho = c.type === "FREE" ? null : c.capacity;
                      return (
                        <tr key={c.id}>
                          <td className="nowrap an-hep">{tenBuoi.get(c.day_id) ?? ""}</td>
                          <th scope="row">{c.name}<span className="ten-phu chi-hep">{t.ghep((t) => `${tenBuoi.get(c.day_id) ?? ""}, ${t("phanBo.cotCho")}: ${cho ?? t("phanBo.khongGioiHan")}`)}</span></th>
                          <td className="cot-so an-hep">{cho ?? t.giu("phanBo.khongGioiHan")}</td>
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
  );
  return (
    <div className="wrap page portal">
      <LienKet className="crumb" href={hrefCong(locale, `/a/${org}/hoc-ky/${term}`)}>← {h.data.name}</LienKet>
      <div className="page-head">
        <h1>{t.giu("phanBo.tieuDe")}</h1>
        <p className="lede">{t.giu("phanBo.moTa")}</p>
      </div>
      <FlashView flash={flash} t={tt} coMa={coMa} />
      {daCongBo ? <ThongBao loai="info" tieuDe={t.giu("phanBo.daCongBo")} /> : !xepDuoc && <ThongBao loai="info" tieuDe={t.giu("phanBo.chuaDenLuc")} />}

      <div className="hai-cot">
        <div className="cot-chinh">
          <div>
            <p className="muted">{hat.ok && hat.data?.[0] ? t.giu("phanBo.hatGiong", { seed: hat.data[0].seed }) : t.giu("phanBo.hatGiongChua")}</p>
            <p><LienKet className="link-btn" href={hrefTuKiem(locale, term)}>{t.giu("phanBo.tuKiem")}</LienKet></p>
          </div>
          {xepDuoc && (
            <form action={xepThuAction} className="row-actions">
              {hidden}
              <NutGui className="btn btn-primary">{t.giu("phanBo.xepNut")}</NutGui>
              <DongCho viec={t("phanBo.dangXep")}>{t.giu("phanBo.xepGhiChu")}</DongCho>
            </form>
          )}
          <section className="section" aria-labelledby="lan-xep">
            <h2 id="lan-xep">{t.giu("phanBo.lanXep")}</h2>
            {runs.length === 0 ? <p className="muted">{t.giu("phanBo.chuaCo")}</p> : (
              <div className="table-wrap bang-gon" tabIndex={0}>
                <table className="progress-table">
                  <caption className="visually-hidden">{t.giu("phanBo.lanXep")}</caption>
                  <thead>
                    <tr>
                      <th scope="col">{t.giu("phanBo.cotLuc")}</th><th scope="col" className="cot-so">{t.giu("phanBo.cotNv1")}</th><th scope="col" className="cot-so an-hep">{t.giu("phanBo.cotNv23")}</th>
                      <th scope="col" className="cot-so an-hep">{t.giu("phanBo.cotTuDo")}</th><th scope="col" className="cot-so">{t.giu("phanBo.cotChuaXep")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {runs.map((r, i) => {
                      const s = r.stats;
                      const truoc = runs[i + 1];
                      return (
                        <Fragment key={r.id}>
                        <tr className="co-phu">
                          <th scope="row" className="nowrap">{fmt.giu(r.created_at)}</th>
                          <td className="cot-so">{ptGiu(s.nv1, s.so_dong)}</td>
                          <td className="cot-so an-hep">{ptGiu(s.nv2_3, s.so_dong)}</td>
                          <td className="cot-so an-hep">{s.tu_do_thay}</td>
                          <td className="cot-so">{s.chua_xep}</td>
                        </tr>
                        <tr className="dong-phu">
                          <td colSpan={5}>
                            {r.chosen_at && <span className="chip">{t.giu("phanBo.daChon")}</span>}
                            {i === 0 && !r.chosen_at && <span className="chip">{t.giu("phanBo.moiNhat")}</span>}
                            <span className="chi-hep">{t.ghep((t, l) => `${t("phanBo.cotNv23")}: ${pt(s.nv2_3, s.so_dong, l)}, ${t("phanBo.cotTuDo")}: ${s.tu_do_thay}`)}</span>
                            <span>{t.giu("phanBo.soDong", { n: s.so_dong })}</span>
                            {i === 0 && doi !== null && <span>{t.giu("phanBo.doiLan", { n: doi })}</span>}
                            {truoc && truoc.input_hash !== r.input_hash && <strong>{t.giu("phanBo.duLieuDoi")}</strong>}
                            {i === 0 && xepDuoc && !r.chosen_at && (
                              <form action={chonLanXepAction} className="row-actions">
                                {hidden}
                                <input type="hidden" name="run" value={r.id} />
                                <NutGui className="btn btn-secondary">{t.giu("phanBo.chonNut")}</NutGui>
                              </form>
                            )}
                          </td>
                        </tr>
                        </Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            {runs.length > 0 && xepDuoc && <p className="muted">{t.giu("phanBo.chonGhiChu")}</p>}
          </section>
          {moi.length > 0 && (daCongBo ? (
            <div className="hang-gap-ds">
              <HangGap nhom="pb" ten={t.giu("phanBo.theoClb")} tinhTrang={t.giu("phanBo.theoClbTt", { n: clb.data?.length ?? 0 })}>
                {bangClb}
              </HangGap>
            </div>
          ) : (
            <section className="section" aria-labelledby="theo-clb">
              <h2 id="theo-clb">{t.giu("phanBo.theoClb")}</h2>
              {bangClb}
            </section>
          ))}
          {daCongBo && (
            <div className="hang-gap-ds">
              <TongHopPhanHoi locale={locale} termId={term} />
              <TongHopKhaoSat locale={locale} termId={term} />
            </div>
          )}
        </div>

        <div className="cot-phu">
          {/* BT2: nhiều hơn sáu trang thì đứng dưới tên nhóm (V6): chỗ trong câu lạc bộ, rồi hoạt động hằng tuần. */}
          {daCongBo ? (
            <>
              <section className="section" aria-labelledby="nhom-cho">
                <h2 id="nhom-cho">{t.giu("phanBo.nhomCho")}</h2>
                <div className="hang-gap-ds">
                  <HangLienKet hinh="danhSachCho" href={trang("danh-sach-cho")} ten={t.giu("cho.tieuDe")} />
                  <HangLienKet hinh="baoSai" href={trang("khieu-nai")} ten={t.giu("khieuNai.tieuDe")} tinhTrang={t.giu("khieuNai.tt")} />
                  <HangLienKet hinh="doiCho" href={trang("doi-cho")} ten={t.giu("doiTay.tieuDe")} />
                  {daChon && (
                    <>
                      <HangLienKet hinh="vong2" href={trang("vong-2")} ten={b2.giu("admin.moTrang")} />
                      <HangLienKet hinh="doiClb" href={`${trang("vong-2")}?pv=doi_clb`} ten={b2.giu("admin.doiClb.moTrang")} />
                    </>
                  )}
                  <HangLienKet hinh="goiY" href={trang("goi-y-chi-tieu")} ten={t.giu("goiYChiTieu.tieuDe")} />
                </div>
              </section>
              <section className="section" aria-labelledby="nhom-hd">
                <h2 id="nhom-hd">{t.giu("phanBo.nhomHoatDong")}</h2>
                <div className="hang-gap-ds">
                  <HangLienKet hinh="diemDanh" href={trang("diem-danh")} ten={t.giu("diemDanh.tieuDe")} tinhTrang={t.giu("diemDanh.tt")} />
                  <HangLienKet hinh="tinhHinh" href={trang("tinh-hinh-clb")} ten={t.giu("tinhHinh.tieuDe")} />
                  <HangLienKet hinh="suKien" href={trang("su-kien")} ten={t.giu("suKien.tieuDe")} />
                  <HangLienKet hinh="thongBaoClb" href={trang("thong-bao-clb")} ten={tc.giu("tieuDe")} />
                  <HangLienKet hinh="lich" href={trang("lich")} ten={t.giu("lich.tieuDe")} />
                </div>
              </section>
            </>
          ) : (
            <section className="section" aria-labelledby="viec-pb">
              <h2 id="viec-pb">{t.giu("phanBo.chuanBi")}</h2>
              <div className="hang-gap-ds">
                <HangLienKet hinh="lich" href={trang("lich")} ten={t.giu("lich.tieuDe")} />
              </div>
            </section>
          )}
          {runs.length > 0 && (
            <section className="section" aria-labelledby="tai-lieu">
              <h2 id="tai-lieu">{t.giu("phanBo.taiLieu")}</h2>
              <div className="hang-gap-ds">
                {daChon && (
                  <>
                    <HangLienKet hinh="danhSach" href={trang("danh-sach")} ten={t.giu("phanBo.moDanhSach")} />
                    <HangLienKet hinh="bienBan" href={trang("bien-ban")} ten={lk.giu("bienBan")} />
                    <HangLienKet hinh="phieu" href={trang("phieu")} ten={lk.giu("phieu")} />
                    <HangLienKet hinh="baoCao" href={trang("bao-cao")} ten={lk.giu("baoCao")} />
                  </>
                )}
                <HangLienKet hinh="congBang" href={trang("cong-bang")} ten={t.giu("congBang.tieuDe")} />
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
