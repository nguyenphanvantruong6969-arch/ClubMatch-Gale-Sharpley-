import { ChonLoai, ChonThu } from "@/components/bieu_mau/DienNhanh";
import NutGui from "@/components/ui/NutGui";
import LienKet from "@/components/LienKet";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
import FlashView from "@/components/hoc_ky/Flash";
import TangCho from "@/components/hoc_ky/TangCho";
import PhaseBar from "@/components/hoc_ky/PhaseBar";
import ThongBao from "@/components/hoc_ky/ThongBao";
import XoaCoXacNhan from "@/components/hoc_ky/XoaCoXacNhan";
import TrangCan from "@/components/hoc_ky/TrangCan";
import HangLienKet from "@/components/hoc_ky/HangLienKet";
import HangGap from "@/components/cong_cu_clb/HangGap";
import PortalTabs from "@/components/PortalTabs";
import { layPhien } from "@/lib/auth/phien";
import { buocTiep, docChiTiet, docHocKy, docOrg, kiemTraChuyen, tinhTrangNhom } from "@/lib/hoc_ky/du_lieu";
import { GIAI_DOAN, type GiaiDoan } from "@/lib/hoc_ky/giai_doan";
import { docNhuCau } from "@/lib/hoc_ky/nhu_cau";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { soChuaGioiThieu, type GioiThieu } from "@/lib/xem_truoc/du_lieu";
import { cauHoiXoaBuoi } from "@/lib/hoc_ky/xoa_buoi";
import ChonChuDe from "@/components/xem_truoc/ChonChuDe";
import { CHU_DE, docChuDe, goiYChuDe } from "@/lib/xem_truoc/chu_de";
import { docFlash, hrefCong, SLUG, UUID } from "@/lib/portal/dieu_huong";
import { tabQuanTri } from "@/lib/portal/tab_cong";
import {
  chuyenGiaiDoanAction, datHanDong, datXemTruocAction, duyetClb, ganGiaoVien, goGiaoVien, themBuoi, themClb, themVaoNhom, tangChoAction, taoNhomDuTru, datClbNhom, boKhoiNhom, luuChuDeClb, xoaBuoi,
} from "../actions";
import { chanChuaDongY } from "@/lib/dong_y/chan";
import type { Locale } from "@/i18n/config";

import { hanRaO } from "@/lib/hoc_ky/han_dong";
export const dynamic = "force-dynamic";

/** Thứ trong tuần theo ISO: 1 là Thứ Hai, 7 là Chủ nhật. */
const THU = [1, 2, 3, 4, 5, 6, 7];

export default async function Page({ params, searchParams }: {
  params: Promise<{ org: string; term: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { org, term } = await params;
  const locale = await getLocale();
  await chanChuaDongY(locale as Locale); // PX29: chưa đồng ý thì không đọc và không gửi dữ liệu
  const t = await getTranslations({ locale, namespace: "hocKy" });
  const tt = t.long;
  const coMa = (k: string) => t.has(k as never);
  const tc = await getTranslations({ locale, namespace: "congTab" });
    const khong = <TrangCan tieuDe={t.giu("khongTimThay.title")} noiDung={t.giu("khongTimThay.body")} />;
  if (!SLUG.test(org) || !UUID.test(term)) return khong;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={t.giu(`${p.loi}.title`)} noiDung={t.giu(`${p.loi}.body`)} />;
  const [o, h] = await Promise.all([docOrg(p.rest, org), docHocKy(p.rest, term)]);
  if (!o.ok || !o.data || !h.ok || !h.data || h.data.org_id !== o.data.id) return khong;
  const hocKy = h.data;
  const { tien, lui } = buocTiep(hocKy.phase);
  const sanSangSoanBuoi = hocKy.phase === "SETUP" || hocKy.phase === "PRECHECK";
  const [ct, thu, xtBat, nhuCau] = await Promise.all([
    docChiTiet(p.rest, hocKy),
    // Chạy thử điều kiện của bước tiếp theo bằng ĐÚNG hàm SQL mà nút bấm sẽ gọi (không có bản sao logic ở web).
    tien ? kiemTraChuyen(p.rest, term, tien) : null,
    // XT1: đọc lỗi (chưa chạy migration) thì không hiện mục này. Từ OPEN học sinh đọc được dù công tắc ra sao, nên chỉ hiện mục này trước đó.
    sanSangSoanBuoi ? p.rest.select<{ bat: boolean }>("term_xem_truoc", `term_id=eq.${term}&select=bat`) : null,
    hocKy.phase === "DEMAND_REVIEW" ? docNhuCau(p.rest, term) : null,
  ]);
  if (!ct.ok || !ct.data) return <TrangCan tieuDe={t.giu("chung.loi")} noiDung={t.ghep((tt) => moTaLoi(tt as never, ct.errors[0], coMa))} />;
  const d = ct.data;
  const flash = docFlash(await searchParams);
  // LG11: vừa thêm xong thì biểu mẫu vẫn mở, con trỏ ở ô tên, giữ buổi và loại vừa chọn: thêm nhiều câu lạc bộ liền một mạch.
  const vua = flash && "ok" in flash ? flash.ok : "";
  const vuaThem = flash && "ok" in flash && vua === "daThemClb" ? flash.params : null;
  const loaiMoi = (["LIMITED", "SELECTIVE"] as const).find((k) => k === vuaThem?.loai) ?? "FREE";
  // BT1: đọc cùng lúc với phần dưới; null = chưa đọc được (chưa chạy migration) thì không hiện mục chủ đề.
  const docCd = hocKy.phase === "ARCHIVED" ? null : docChuDe(p.rest, d.clb.map((c) => c.id));
  const loiThu = thu && !thu.ok ? thu.errors.map((e) => t.ghep((t) => moTaLoi(t as never, e, coMa))) : [];
  const nhomGhiDuoc = GIAI_DOAN.indexOf(hocKy.phase) <= GIAI_DOAN.indexOf("DEMAND_REVIEW");
  const [xtGt, chuDe] = await Promise.all([
    sanSangSoanBuoi
      ? d.clb.length
          ? p.rest.select<GioiThieu & { club_id: string }>("club_gioi_thieu", `club_id=in.(${d.clb.map((c) => c.id).join(",")})&select=club_id,buoi_thuong_lam,can_chuan_bi,nguoi_phu_trach`)
          : Promise.resolve({ ok: true as const, data: [] as (GioiThieu & { club_id: string })[], errors: [] })
      : null,
    docCd,
  ]);
  const soChuaChuDe = chuDe ? d.clb.filter((c) => !chuDe.has(c.id)).length : 0;
  const tenChuDe = CHU_DE.map((ma) => ({ ma, ten: t(`chuDe.ten.${ma}` as never) }));
  const dangBat = !!xtBat?.data?.[0]?.bat;
  const thieuGt = soChuaGioiThieu(d.clb, xtGt?.data ?? []);
  const nhan = Object.fromEntries(GIAI_DOAN.map((g) => [g, t.giu(`giaiDoan.${g}`)])) as Record<GiaiDoan, React.ReactNode>;
  const buoiTen = new Map(d.buoi.map((b) => [b.id, b.label]));
  const gvTen = new Map(d.giaoVien.map((g) => [g.user_id, g.name]));
  const tu = (g: GiaiDoan) => GIAI_DOAN.indexOf(hocKy.phase) >= GIAI_DOAN.indexOf(g);
  const ganCua = (id: string) => d.nhanSu.filter((s) => s.club_id === id);
  const soChoDuyet = d.clb.filter((c) => c.type === "SELECTIVE" && !c.approved).length;
  const soChuaGan = hocKy.phase === "ARCHIVED" ? 0 : d.clb.filter((c) => ganCua(c.id).length === 0).length;
  const thanhVien = Object.values(d.soThanhVienNhom).reduce((a, n) => a + n, 0);
  const trang = (duong: string) => hrefCong(locale, `/a/${org}/hoc-ky/${term}/${duong}`);
  // Chỉ trang dùng được ở giai đoạn này; trang của giai đoạn đang chạy đứng đầu.
  const lkTienDo = tu("OPEN") ? <HangLienKet key="td" hinh="tienDo" href={trang("tien-do")} ten={t.giu("tienDo.tieuDe")} /> : null;
  const lkPhanBo = tu("CLOSED") ? <HangLienKet key="pb" hinh="phanBo" href={trang("phan-bo")} ten={t.giu("phanBo.tieuDe")} /> : null;
  const lkXuat = tu("OPEN") ? (
    <div key="xuat">
      <HangLienKet hinh="taiVe" href={`/api/hoc-ky/${term}/so-nhap`} ten={t.giu("chiTiet.xuatNut")} tinhTrang={t.giu("chiTiet.xuatTt")} />
      {hocKy.phase === "OPEN" && <ThongBao loai="info" tieuDe={t.giu("chiTiet.xuatCanhBao")} />}
    </div>
  ) : null;
  const coXemTruoc = !!(xtBat?.ok && xtGt?.ok);
  const lienKet = hocKy.phase === "OPEN" ? [lkTienDo, lkXuat] : [lkPhanBo, lkTienDo, lkXuat];
  // DR1: chỉ CLB có chỉ tiêu mới giữ được chỗ.
  const clbGiuCho = d.clb.filter((c) => c.type !== "FREE");
  const chonClb = (id: string, macDinh: string, trong: string) => (
    <div className="field"><label htmlFor={id}>{t.giu("chiTiet.nhomClb")}</label>
      <select id={id} name="clb" defaultValue={macDinh}>
        <option value="">{trong}</option>
        {clbGiuCho.map((c) => (<option key={c.id} value={c.id}>{c.name} ({buoiTen.get(c.day_id)})</option>))}
      </select></div>
  );
  const nhomTt = d.nhom.map((g) => tinhTrangNhom(g, d.soThanhVienNhom[g.id] ?? 0, d.clb));
  const soNhomChuaGan = nhomTt.filter((x) => x.loai === "chua_gan").length;
  const hidden = (extra?: Record<string, string>) => (
    <>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="org" value={org} />
      <input type="hidden" name="term" value={term} />
      <input type="hidden" name="orgId" value={hocKy.org_id} />
      {Object.entries(extra ?? {}).map(([k, v]) => (<input key={k} type="hidden" name={k} value={v} />))}
    </>
  );
  const formBuoi = (
          <form action={themBuoi} className="form-grid" key={d.buoi.length}>
            {hidden()}
            <div className="field"><label htmlFor="bw">{t.giu("chiTiet.buoiThu")}</label>
              <ChonThu id="bw" name="thu" o="bt" autoFocus={vua === "daThemBuoiHk"}><option value="" />{THU.map((n) => (<option key={n} value={n}>{t(`chung.thu.t${n}` as never)}</option>))}</ChonThu></div>
            <div className="field"><label htmlFor="bt">{t.giu("chiTiet.buoiTen")}</label><input id="bt" name="ten" type="text" required maxLength={64} className="be-vua" placeholder={t("chiTiet.buoiViDu")} /></div>
            <div className="row-actions"><NutGui className="btn btn-secondary">{t.giu("chung.them")}</NutGui></div>
          </form>
  );
  return (
    <div className="wrap page portal">
      <LienKet className="crumb" href={hrefCong(locale, `/a/${org}/hoc-ky`)}>← {t.giu("chung.quayLai")}</LienKet>
      <PortalTabs rong nhanVung={tc("label")} muc={tabQuanTri(locale, org, term, "hocKy", (k) => tc.giu(k))} />
      <div className="page-head">
        <h1>{hocKy.name}</h1>
      </div>
      <FlashView flash={flash} t={tt} coMa={coMa} />

      <div className="hai-cot">
        <div className="cot-chinh">
          <section className="section" aria-labelledby="gd">
            <h2 id="gd">{t.giu(`giaiDoan.${hocKy.phase}`)}</h2>
            {hocKy.phase === "PRECHECK" && <p className="muted">{t.giu("chiTiet.hocSinhActive", { n: d.soHocSinhActive })}</p>}
            {tien && loiThu.length > 0 && (
              <>
                <ThongBao loai="info" tieuDe={t.ghep((t) => t("chiTiet.thieuDieuKien", { giaiDoan: t(`giaiDoanTrongCau.${tien}` as never), n: loiThu.length }))} muc={loiThu} />
                {thu?.errors.some((e) => e.code === "chua_ky_thoa_thuan_du_lieu") && (
                  <p><LienKet href={hrefCong(locale, `/a/${org}/thoa-thuan-du-lieu`)}>{t.giu("chiTiet.moThoaThuan")} →</LienKet></p>
                )}
              </>
            )}
            {["SETUP", "PRECHECK", "OPEN"].includes(hocKy.phase) && (
              <form action={datHanDong} className="form-grid">
                {hidden()}
                <div className="field">
                  <label htmlFor="han">{t.giu("chiTiet.hanDong")}</label>
                  <input id="han" name="han" type="datetime-local" defaultValue={hanRaO(hocKy.closes_at)} />
                  <span className="hint">{t.giu("chiTiet.hanDongHint")}</span>
                </div>
                <div className="row-actions"><NutGui className="btn btn-secondary">{t.giu("chiTiet.hanDongLuu")}</NutGui></div>
              </form>
            )}
            <div className="row-actions">
              {tien && (
                <form action={chuyenGiaiDoanAction}>
                  {hidden({ den: tien })}
                  <NutGui className="btn btn-primary" disabled={loiThu.length > 0}>{t.ghep((t) => t("chiTiet.chuyenNut", { giaiDoan: t(`giaiDoanTrongCau.${tien}` as never) }))}</NutGui>
                </form>
              )}
              {lui && (
                <form action={chuyenGiaiDoanAction}>
                  {hidden({ den: lui })}
                  <NutGui className="link-btn">{t.ghep((t) => t("chiTiet.quayVe", { giaiDoan: t(`giaiDoanTrongCau.${lui}` as never) }))}</NutGui>
                </form>
              )}
            </div>
          </section>
        </div>

        <div className="cot-phu">
          <section className="section" aria-labelledby="lo-trinh">
            <h2 id="lo-trinh">{t.giu("chiTiet.loTrinh")}</h2>
            <PhaseBar hienTai={hocKy.phase} nhan={nhan} nhanHienTai={t.giu("chiTiet.nhanHienTai")} nhanDaQua={t.giu("chiTiet.nhanDaQua")} />
          </section>
          {/* Chưa có buổi nào: thêm buổi là việc đang làm, không gấp. */}
          {d.buoi.length === 0 && sanSangSoanBuoi && (
            <section className="section" id="buoi" aria-labelledby="buoi-td">
              <h2 id="buoi-td">{t.giu("chiTiet.buoiThem")}</h2>
              {formBuoi}
            </section>
          )}
          {/* BT2: mỗi nhóm một tên (V6): nơi để xem và tải, rồi phần thiết lập. */}
          {tu("OPEN") && (
            <section className="section" aria-labelledby="theo-doi">
              <h2 id="theo-doi">{t.giu("chiTiet.nhomTheoDoi")}</h2>
              <div className="hang-gap-ds" id="xuat">
                {lienKet}
                {tu("ALLOCATED") && (
                  <HangGap nhom="hk" ten={t.giu("chiTiet.nghienCuuTieuDe")} tinhTrang={t.giu("chiTiet.nghienCuuTt")}>
                    <p className="muted">{t.giu("chiTiet.nghienCuuMoTa")}</p>
                    <div className="row-actions"><a className="link-btn" href={`/api/hoc-ky/${term}/nghien-cuu`}>{t.giu("chiTiet.nghienCuuNut")}</a></div>
                  </HangGap>
                )}
              </div>
            </section>
          )}
          <section className="section" aria-labelledby="thiet-lap">
            <h2 id="thiet-lap">{t.giu("chiTiet.nhomThietLap")}</h2>
            <div className="hang-gap-ds">
              {coXemTruoc && (
                <HangGap nhom="hk" ten={t.giu("chiTiet.xtTieuDe")}
                  tinhTrang={t.ghep((t) => `${t(dangBat ? "chiTiet.xtDangBat" : "chiTiet.xtDangTat")}${d.clb.length > 0 && thieuGt ? ` ${t("chiTiet.xtThieu", { n: thieuGt })}` : ""}`)}>
                  <p className="muted">{t.giu("chiTiet.xtMoTa")}</p>
                  <form action={datXemTruocAction} className="row-actions">
                    {hidden({ bat: dangBat ? "khong" : "co" })}
                    <NutGui className="link-btn">{t.giu(dangBat ? "chiTiet.xtTat" : "chiTiet.xtBat")}</NutGui>
                  </form>
                </HangGap>
              )}
            </div>
            {!(d.buoi.length === 0 && sanSangSoanBuoi) && (
            <div className="hang-gap-ds" id="buoi">
              <HangGap nhom="hk" mo={vua === "daThemBuoiHk"} ten={t.giu("chiTiet.buoiTieuDe")} tinhTrang={d.buoi.length === 0 ? t.giu("chiTiet.buoiChuaCo") : d.buoi.map((b) => b.label).join(", ")}>
                {d.buoi.length > 0 && (
                  <ul className="clb-ds">
                    {d.buoi.map((b) => (
                      <li key={b.id} className="club-row">
                        <div className="club-row-head">
                          <span className="club-row-name">{b.label}</span>
                          {/* Tên buổi trùng tên thứ thì không lặp lại, nhưng giữ chỗ vì ở ngôn ngữ kia hai tên khác nhau. */}
                          {b.weekday && THU.includes(b.weekday) ? <span className="chip" data-chi={(["vi", "en"] as const).find((l) => t.o(l === "vi" ? "en" : "vi")(`chung.thu.t${b.weekday}` as never) === b.label)}>{t.giu(`chung.thu.t${b.weekday}`)}</span> : null}
                          {sanSangSoanBuoi && (
                            <XoaCoXacNhan
                              action={xoaBuoi}
                              an={{ locale, org, term, orgId: hocKy.org_id, id: b.id }}
                              nhan={{
                                xoa: t.giu("chung.xoa"),
                                xacNhan: t.giu("chiTiet.xoaHan"),
                                huy: t.giu("chung.huy"),
                                cauHoi: t.ghep((t) => cauHoiXoaBuoi(
                                  { xoaBuoiHoi: t.raw("chiTiet.xoaBuoiHoi") as string, xoaBuoiHoiCoClb: t.raw("chiTiet.xoaBuoiHoiCoClb") as string },
                                  b.label,
                                  d.clb.filter((c) => c.day_id === b.id).length,
                                )),
                              }}
                            />
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                {/* BT13: chỉ một tầng gập (L25), nên biểu mẫu thêm buổi nằm ngay trong hàng đã mở. */}
                {sanSangSoanBuoi ? formBuoi : <p className="muted">{t.giu("chiTiet.buoiKhoa")}</p>}
              </HangGap>
            </div>
            )}
          {nhomTt.map((x, i) => x.loai !== "giu" && x.loai !== "chua_gan" && (
            <ThongBao key={d.nhom[i].id} loai="info" tieuDe={t.giu("chiTiet.nhomDongTd", { ten: d.nhom[i].name, clb: x.clb })} muc={[t.giu("chiTiet.nhomNhieuHonCho", { clb: x.clb, cho: x.cho })]} />
          ))}
          {/* BT13: nhóm dự trữ có biểu mẫu gập cho từng nhóm, nên cả mục không gập thêm một tầng nữa (L25). */}
          <div id="nhom" className="section">
              <h3>{t.giu("chiTiet.nhomTieuDe")}</h3>
              <p className="muted">{d.nhom.length === 0 ? t.giu("chiTiet.nhomChuaCo") : soNhomChuaGan > 0 && nhomGhiDuoc ? t.giu("chiTiet.nhomTtChuaGan", { n: soNhomChuaGan }) : t.giu("chiTiet.nhomTt", { n: d.nhom.length, m: thanhVien })}</p>
              <p className="muted">{t.giu("chiTiet.nhomMoTa")}</p>
              {d.nhom.length > 0 && (
                <ul className="clb-ds">
                  {d.nhom.map((g) => {
                    const so = d.soThanhVienNhom[g.id] ?? 0;
                    const tt2 = tinhTrangNhom(g, so, d.clb);
                    return (
                      <li key={g.id} className="club-row">
                        <div className="club-row-head">
                          <span className="club-row-name">{g.name}</span><span className="muted">{t.giu("chiTiet.nhomThanhVien", { n: so })}</span></div>
                        <p className={tt2.loai === "giu" ? "muted" : undefined}>
                          {tt2.loai === "chua_gan" ? t.giu(nhomGhiDuoc ? "chiTiet.nhomChuaGanHayChon" : "chiTiet.nhomChuaGan")
                            : tt2.loai === "giu" ? t.giu("chiTiet.nhomGiuO", { clb: tt2.clb, cho: tt2.cho })
                              : t.giu("chiTiet.nhomNhieuHonCho", { clb: tt2.clb, cho: tt2.cho })}</p>
                        {nhomGhiDuoc && clbGiuCho.length > 0 && (
                          <details className="gy-mo">
                            <summary>{t.giu(tt2.loai === "chua_gan" ? "chiTiet.nhomChonClb" : "chiTiet.nhomDoiClb")}<span className="visually-hidden"> {g.name}</span></summary>
                            <form action={datClbNhom} className="form-grid">
                              {hidden({ nhom: g.id })}
                              {chonClb(`clb-${g.id}`, g.club_id ?? "", t("chiTiet.nhomKhongGan"))}
                              <div className="row-actions"><NutGui className="btn btn-secondary">{t.giu("chiTiet.nhomLuuClb")}</NutGui></div>
                            </form>
                          </details>
                        )}
                        {nhomGhiDuoc && so > 0 && (
                          <details className="gy-mo">
                            <summary>{t.giu("chiTiet.nhomBot")}<span className="visually-hidden"> {g.name}</span></summary>
                            <form action={boKhoiNhom} className="form-grid">
                              {hidden({ nhom: g.id })}
                              <div className="field"><label htmlFor={`bot-${g.id}`}>{t.giu("chiTiet.nhomMa")}</label>
                                <select id={`bot-${g.id}`} name="ms" required>{(d.thanhVienNhom[g.id] ?? []).map((m) => (<option key={m.id} value={m.id}>{m.ma}</option>))}</select></div>
                              <div className="row-actions"><NutGui className="btn btn-secondary">{t.giu("chiTiet.nhomBotNut")}</NutGui></div>
                            </form>
                          </details>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
              {nhomGhiDuoc ? (
                <>
                  <details className="gy-mo">
                    <summary>{t.giu("chiTiet.nhomTaoNut")}</summary>
                    <form action={taoNhomDuTru} className="form-grid">
                      {hidden()}
                      <div className="field"><label htmlFor="nt">{t.giu("chiTiet.nhomTen")}</label><input id="nt" name="ten" type="text" required maxLength={200} className="be-vua" placeholder={t("chiTiet.nhomViDu")} /></div>
                      {clbGiuCho.length > 0 && chonClb("nc", "", t("chiTiet.nhomClbChonSau"))}
                      {clbGiuCho.length > 0 && <p className="hint">{t.giu("chiTiet.nhomLuat")}</p>}
                      <div className="row-actions"><NutGui className="btn btn-secondary">{t.giu("chiTiet.nhomTaoNut")}</NutGui></div>
                    </form>
                  </details>
                  {d.nhom.length > 0 && (
                    <details className="gy-mo">
                      <summary>{t.giu("chiTiet.nhomThemNut")}</summary>
                      <form action={themVaoNhom} className="form-grid">
                        {hidden()}
                        <div className="field"><label htmlFor="ng">{t.giu("chiTiet.nhomChon")}</label>
                          <select id="ng" name="nhom" required>{d.nhom.map((g) => (<option key={g.id} value={g.id}>{g.name}</option>))}</select></div>
                        <div className="field"><label htmlFor="nm">{t.giu("chiTiet.nhomMa")}</label><textarea id="nm" name="ma" required spellCheck={false} /><span className="hint">{t.giu("chiTiet.nhomDanHint")}</span></div>
                        <div className="row-actions"><NutGui className="btn btn-secondary">{t.giu("chiTiet.nhomThemNut")}</NutGui></div>
                      </form>
                    </details>
                  )}
                </>
              ) : <p className="muted">{t.giu("chiTiet.nhomKhoa")}</p>}
          </div>
          </section>
        </div>
        <div className="cot-duoi">
          <section className="section" aria-labelledby="clb">
            <h2 id="clb">{t.giu("chiTiet.clbTieuDe")}</h2>
            {soChoDuyet > 0 && (
              <p><strong>{t.giu("chiTiet.clbCanDuyet", { n: soChoDuyet })}</strong> {sanSangSoanBuoi && <span className="muted">{t.giu("chiTiet.duyetHint")}</span>}</p>
            )}
            {soChuaGan > 0 && d.clb.length > 0 && <p><strong>{t.giu("chiTiet.clbChuaGan", { n: soChuaGan })}</strong></p>}
            {nhuCau && <p className="muted">{t.giu("nhuCau.moTa")}</p>}
            {d.clb.length === 0 ? <p className="muted">{t.giu("chiTiet.clbChuaCo")}</p> : (
              <ul className="clb-ds">
                {d.clb.map((c) => {
                  const gan = ganCua(c.id);
                  const chuaGan = d.giaoVien.filter((g) => !gan.some((s) => s.user_id === g.user_id));
                  const canDuyet = c.type === "SELECTIVE" && !c.approved;
                  const tenGv = (u: string) => gvTen.get(u) ?? u.slice(0, 8);
                  return (
                    <li key={c.id} id={`clb-${c.id}`} className="clb-hang">
                      <div><span className="club-row-name">{c.name}</span><span className="chip">{t.giu(`loai.${c.type}` as never)}</span></div>
                      <div className="muted">{t.ghep((t) => `${buoiTen.get(c.day_id)}, ${c.capacity === null ? t("chung.chiTieuTuDo") : t("chiTiet.soCho", { n: c.capacity })}`)}</div>
                      <div>{gan.length === 0 ? <strong>{t.giu("chiTiet.chuaGan")}</strong> : <span>{gan.map((s) => tenGv(s.user_id)).join(", ")}</span>}</div>
                      <div>
                        {c.type === "SELECTIVE" && <span className={c.approved ? "chip chip-ok" : "chip"}>{t.ghep((t) => c.approved ? `✓ ${t("chung.daDuyet")}` : t("chung.chuaDuyet"))}</span>}
                        {canDuyet && sanSangSoanBuoi && (
                          <form action={duyetClb} className="inline-form">{hidden({ id: c.id })}
                            <NutGui className="link-btn">{t.giu("chiTiet.duyetNut")}<span className="visually-hidden"> {c.name}</span></NutGui></form>
                        )}
                      </div>
                      {(gan.length > 0 || chuaGan.length > 0) && (
                        <details className="gy-mo">
                          <summary>{t.giu("chiTiet.suaGv")}<span className="visually-hidden"> {c.name}</span></summary>
                          {gan.map((s) => (
                            <form key={s.user_id} action={goGiaoVien} className="form-row">{hidden({ clb: c.id, gv: s.user_id })}
                              <span>{tenGv(s.user_id)}</span><NutGui className="link-btn">{t.giu("chiTiet.goNut")}</NutGui></form>
                          ))}
                          {chuaGan.length > 0 && (
                            <form action={ganGiaoVien} className="inline-form">{hidden({ clb: c.id })}
                              <span className="chon-giu">{t.chon((t) => [t("chiTiet.ganChon")])}<select name="gv" aria-label={t("chiTiet.ganChon")} required><option value="">{t("chiTiet.ganChon")}</option>
                                {chuaGan.map((g) => (<option key={g.user_id} value={g.user_id}>{g.name}</option>))}</select></span>
                              <NutGui className="btn btn-secondary">{t.giu("chiTiet.ganNut")}</NutGui></form>
                          )}
                        </details>
                      )}
                      {nhuCau && c.capacity !== null && (
                        <TangCho gap locale={locale} action={tangChoAction} an={{ locale, org, term }} id={c.id} ten={c.name} cho={c.capacity} nhuCau={nhuCau.get(c.id)} />
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            {sanSangSoanBuoi && d.buoi.length > 0 && (
              <details className="gy-mo" id="them-clb" open={d.clb.length === 0 || !!vuaThem}>
                <summary>{t.giu("chiTiet.clbThemTieuDe")}</summary>
                <form action={themClb} className="form-grid" key={d.clb.length}>
                  {hidden()}
                  <div className="field"><label htmlFor="ct">{t.giu("chiTiet.clbTen")}</label><input id="ct" name="ten" autoFocus={!!vuaThem} type="text" required maxLength={200} className="be-vua" placeholder={t("chiTiet.clbViDu")} /></div>
                  <div className="field"><label htmlFor="cb">{t.giu("chung.buoi")}</label>
                    <select id="cb" name="buoi" required defaultValue={d.buoi.find((b) => b.id === vuaThem?.buoi)?.id}>{d.buoi.map((b) => (<option key={b.id} value={b.id}>{b.label}</option>))}</select></div>
                  <div className="field"><label htmlFor="cl">{t.giu("chiTiet.clbLoai")}</label>
                    <ChonLoai id="cl" name="loai" required o="cc" defaultValue={loaiMoi}>{(["FREE", "LIMITED", "SELECTIVE"] as const).map((k) => (<option key={k} value={k}>{t(`loai.${k}` as never)}</option>))}</ChonLoai>
                    <span className="hint">{t.giu("chiTiet.clbLoaiHint")}</span></div>
                  <div className="field"><label htmlFor="cc">{t.giu("chiTiet.clbChoToiDa")}</label><input id="cc" className="be-so" required={loaiMoi !== "FREE"} name="cho" type="number" min={1} step={1} inputMode="numeric" />
                    <span className="hint">{t.giu("chiTiet.clbChoHint")}</span></div>
                  <div className="row-actions"><NutGui className="btn btn-secondary">{t.giu("chung.them")}</NutGui></div>
                </form>
              </details>
            )}
          </section>
        </div>
      </div>

      {/* BT17: đứng riêng trên nền trang, mỗi câu lạc bộ một thẻ, nên nhìn ra hai lớp: nền rồi thẻ. */}
      {chuDe && d.clb.length > 0 && (
        <section className="section cd-khu" aria-labelledby="cd">
          <h2 id="cd">{t.giu("chuDe.tieuDe")}</h2>
          {soChuaChuDe > 0 && <p className="muted">{t.giu("chuDe.con", { n: soChuaChuDe })}</p>}
          <form action={luuChuDeClb}>
            {hidden()}
            <div className="cd-luoi">
              {d.clb.map((c) => (
                <ChonChuDe key={c.id} the id={`cd-${c.id}`} clubId={c.id} nhan={c.name} daLuu={chuDe.get(c.id) ?? ""} chuaLuu={t.giu("chuDe.chuaLuu")}
                  macDinh={chuDe.get(c.id) ?? goiYChuDe(c.name) ?? ""} chuaChon={t("chuDe.chuaChon")} tuyChon={tenChuDe} />
              ))}
            </div>
            <div className="row-actions"><NutGui className="btn btn-secondary">{t.giu("chuDe.luu")}</NutGui></div>
          </form>
        </section>
      )}
    </div>
  );
}
