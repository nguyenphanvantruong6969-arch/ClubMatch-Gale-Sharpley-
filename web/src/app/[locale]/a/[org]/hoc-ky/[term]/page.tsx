import { getTranslations, setRequestLocale } from "next-intl/server";
import FlashView from "@/components/hoc_ky/Flash";
import TangCho from "@/components/hoc_ky/TangCho";
import PhaseBar from "@/components/hoc_ky/PhaseBar";
import ThongBao from "@/components/hoc_ky/ThongBao";
import XoaCoXacNhan from "@/components/hoc_ky/XoaCoXacNhan";
import TrangCan from "@/components/hoc_ky/TrangCan";
import PortalTabs from "@/components/PortalTabs";
import { layPhien } from "@/lib/auth/phien";
import { buocTiep, docChiTiet, docHocKy, docOrg, kiemTraChuyen, tinhTrangNhom } from "@/lib/hoc_ky/du_lieu";
import { GIAI_DOAN, type GiaiDoan } from "@/lib/hoc_ky/giai_doan";
import { docNhuCau } from "@/lib/hoc_ky/nhu_cau";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { soChuaGioiThieu, type GioiThieu } from "@/lib/xem_truoc/du_lieu";
import { cauHoiXoaBuoi } from "@/lib/hoc_ky/xoa_buoi";
import { docFlash, hrefCong, SLUG, UUID } from "@/lib/portal/dieu_huong";
import { tabQuanTri } from "@/lib/portal/tab_cong";
import {
  chuyenGiaiDoanAction, datXemTruocAction, duyetClb, ganGiaoVien, goGiaoVien, themBuoi, themClb, themVaoNhom, tangChoAction, taoNhomDuTru, datClbNhom, boKhoiNhom, xoaBuoi,
} from "../actions";

export const dynamic = "force-dynamic";

/** Thứ trong tuần theo ISO: 1 là Thứ Hai, 7 là Chủ nhật. */
const THU = [1, 2, 3, 4, 5, 6, 7];

export default async function Page({ params, searchParams }: {
  params: Promise<{ locale: string; org: string; term: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale, org, term } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "hocKy" });
  const tt = (k: string, v?: Record<string, string | number>) => t(k as never, v as never);
  const coMa = (k: string) => t.has(k as never);
  const tc = await getTranslations({ locale, namespace: "congTab" });
  const gd = (g: string) => t(`giaiDoan.${g}` as never);
  const khong = <TrangCan tieuDe={t("khongTimThay.title")} noiDung={t("khongTimThay.body")} />;
  if (!SLUG.test(org) || !UUID.test(term)) return khong;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={t(`${p.loi}.title`)} noiDung={t(`${p.loi}.body`)} />;
  const [o, h] = await Promise.all([docOrg(p.rest, org), docHocKy(p.rest, term)]);
  if (!o.ok || !o.data || !h.ok || !h.data || h.data.org_id !== o.data.id) return khong;
  const hocKy = h.data;
  const ct = await docChiTiet(p.rest, hocKy);
  if (!ct.ok || !ct.data) return <TrangCan tieuDe={t("chung.loi")} noiDung={moTaLoi(tt, ct.errors[0], coMa)} />;
  const d = ct.data;
  const flash = docFlash(await searchParams);
  const { tien, lui } = buocTiep(hocKy.phase);
  // Chạy thử điều kiện của bước tiếp theo bằng ĐÚNG hàm SQL mà nút bấm sẽ gọi (không có bản sao logic ở web).
  const thu = tien ? await kiemTraChuyen(p.rest, term, tien) : null;
  const loiThu = thu && !thu.ok ? thu.errors.map((e) => moTaLoi(tt, e, coMa)) : [];
  const sanSangSoanBuoi = hocKy.phase === "SETUP" || hocKy.phase === "PRECHECK";
  const nhomGhiDuoc = GIAI_DOAN.indexOf(hocKy.phase) <= GIAI_DOAN.indexOf("DEMAND_REVIEW");
  const nhuCau = hocKy.phase === "DEMAND_REVIEW" ? await docNhuCau(p.rest, term) : null;
  // XT1: đọc lỗi (chưa chạy migration) thì không hiện mục này
  // Từ OPEN học sinh đọc được dù công tắc ra sao, nên chỉ hiện mục này trước đó.
  const [xtBat, xtGt] = sanSangSoanBuoi
    ? await Promise.all([
        p.rest.select<{ bat: boolean }>("term_xem_truoc", `term_id=eq.${term}&select=bat`),
        d.clb.length
          ? p.rest.select<GioiThieu & { club_id: string }>("club_gioi_thieu", `club_id=in.(${d.clb.map((c) => c.id).join(",")})&select=club_id,buoi_thuong_lam,can_chuan_bi,nguoi_phu_trach`)
          : Promise.resolve({ ok: true as const, data: [] as (GioiThieu & { club_id: string })[], errors: [] }),
      ])
    : [null, null];
  const dangBat = !!xtBat?.data?.[0]?.bat;
  const thieuGt = soChuaGioiThieu(d.clb, xtGt?.data ?? []);
  const nhan = Object.fromEntries(GIAI_DOAN.map((g) => [g, gd(g)])) as Record<GiaiDoan, string>;
  const buoiTen = new Map(d.buoi.map((b) => [b.id, b.label]));
  const gvTen = new Map(d.giaoVien.map((g) => [g.user_id, g.name]));
  // DR1: chỉ CLB có chỉ tiêu mới giữ được chỗ.
  const clbGiuCho = d.clb.filter((c) => c.type !== "FREE");
  const chonClb = (id: string, macDinh: string, trong: string) => (
    <div className="field"><label htmlFor={id}>{t("chiTiet.nhomClb")}</label>
      <select id={id} name="clb" defaultValue={macDinh}>
        <option value="">{trong}</option>
        {clbGiuCho.map((c) => (<option key={c.id} value={c.id}>{c.name} ({buoiTen.get(c.day_id)})</option>))}
      </select></div>
  );
  const hidden = (extra?: Record<string, string>) => (
    <>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="org" value={org} />
      <input type="hidden" name="term" value={term} />
      <input type="hidden" name="orgId" value={hocKy.org_id} />
      {Object.entries(extra ?? {}).map(([k, v]) => (<input key={k} type="hidden" name={k} value={v} />))}
    </>
  );
  return (
    <div className="wrap page portal">
      <a className="crumb" href={hrefCong(locale, `/a/${org}/hoc-ky`)}>← {t("chung.quayLai")}</a>
      <PortalTabs nhanVung={tc("label")} muc={tabQuanTri(locale, org, term, "hocKy", (k) => tc(k as never))} />
      <div className="page-head">
        <p className="eyebrow">{o.data.name}</p>
        <h1>{hocKy.name}</h1>
        <p className="lede">{t("chiTiet.hienTai", { giaiDoan: gd(hocKy.phase) })}</p>
      </div>
      <nav className="jump-nav" aria-label={t("chiTiet.nhay.label")}>
        <span className="jump-nav-label">{t("chiTiet.nhay.label")}</span>
        {(["gd", "buoi", "clb", "nhom", "xuat"] as const).map((id) => (
          <a key={id} href={`#${id}`}>{t(`chiTiet.nhay.${id}` as never)}</a>
        ))}
      </nav>
      <FlashView flash={flash} t={tt} coMa={coMa} nhanGiaiDoan={gd} />

      <section className="section" aria-labelledby="gd">
        <h2 id="gd">{t("chiTiet.giaiDoan")}</h2>
        <PhaseBar hienTai={hocKy.phase} nhan={nhan} nhanHienTai={t("chiTiet.nhanHienTai")} nhanDaQua={t("chiTiet.nhanDaQua")} />
        <h3 className="section-sub">{t("chiTiet.tiepTheo")}</h3>
        {hocKy.phase === "PRECHECK" && <p className="muted">{t("chiTiet.hocSinhActive", { n: d.soHocSinhActive })}</p>}
        {tien ? (
          loiThu.length === 0 ? (
            <ThongBao loai="ok" tieuDe={t("chiTiet.duDieuKien", { giaiDoan: gd(tien) })} />
          ) : (
            <>
              <ThongBao loai="info" tieuDe={t("chiTiet.thieuDieuKien", { giaiDoan: gd(tien), n: loiThu.length })} muc={loiThu} />
              {thu?.errors.some((e) => e.code === "chua_ky_thoa_thuan_du_lieu") && (
                <p><a href={hrefCong(locale, `/a/${org}/thoa-thuan-du-lieu`)}>{t("chiTiet.moThoaThuan")} →</a></p>
              )}
            </>
          )
        ) : (
          <p className="muted">{t("chiTiet.khongCoBuocTiep")}</p>
        )}
        <div className="row-actions">
          {tien && (
            <form action={chuyenGiaiDoanAction}>
              {hidden({ den: tien })}
              <button className="btn btn-primary" type="submit" disabled={loiThu.length > 0}>{t("chiTiet.chuyenNut", { giaiDoan: gd(tien) })}</button>
            </form>
          )}
          {lui && (
            <form action={chuyenGiaiDoanAction}>
              {hidden({ den: lui })}
              <button className="btn btn-secondary" type="submit">{t("chiTiet.quayVe", { giaiDoan: gd(lui) })}</button>
            </form>
          )}
        </div>
      </section>

      {xtBat?.ok && xtGt?.ok && (
        <section className="section" aria-labelledby="xem-truoc">
          <h2 id="xem-truoc">{t("chiTiet.xtTieuDe")}</h2>
          <p className="muted">{t("chiTiet.xtMoTa")}</p>
          <p>{t(dangBat ? "chiTiet.xtDangBat" : "chiTiet.xtDangTat")} {d.clb.length > 0 && (thieuGt ? t("chiTiet.xtThieu", { n: thieuGt }) : t("chiTiet.xtDu"))}</p>
          <form action={datXemTruocAction} className="row-actions">
            {hidden({ bat: dangBat ? "khong" : "co" })}
            <button className="btn btn-secondary" type="submit">{t(dangBat ? "chiTiet.xtTat" : "chiTiet.xtBat")}</button>
          </form>
        </section>
      )}

      <section className="section" aria-labelledby="buoi">
        <h2 id="buoi">{t("chiTiet.buoiTieuDe")}</h2>
        {d.buoi.length === 0 ? <p className="muted">{t("chiTiet.buoiChuaCo")}</p> : (
          <ul className="club-rows">
            {d.buoi.map((b) => (
              <li key={b.id} className="club-row">
                <div className="club-row-head">
                  <span className="club-row-name">{b.label}</span>
                  {b.weekday && THU.includes(b.weekday) ? <span className="chip">{t(`chung.thu.t${b.weekday}` as never)}</span> : null}
                  {sanSangSoanBuoi && (
                    <XoaCoXacNhan
                      action={xoaBuoi}
                      an={{ locale, org, term, orgId: hocKy.org_id, id: b.id }}
                      nhan={{
                        xoa: t("chung.xoa"),
                        xacNhan: t("chiTiet.xoaHan"),
                        huy: t("chung.huy"),
                        cauHoi: cauHoiXoaBuoi(
                          { xoaBuoiHoi: t.raw("chiTiet.xoaBuoiHoi") as string, xoaBuoiHoiCoClb: t.raw("chiTiet.xoaBuoiHoiCoClb") as string },
                          b.label,
                          d.clb.filter((c) => c.day_id === b.id).length,
                        ),
                      }}
                    />
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        {sanSangSoanBuoi ? (
          <form action={themBuoi} className="form-grid">
            {hidden()}
            <div className="field"><label htmlFor="bt">{t("chiTiet.buoiTen")}</label><input id="bt" name="ten" type="text" required maxLength={64} /></div>
            <div className="field"><label htmlFor="bw">{t("chiTiet.buoiThu")}</label>
              <select id="bw" name="thu"><option value="" />{THU.map((n) => (<option key={n} value={n}>{t(`chung.thu.t${n}` as never)}</option>))}</select></div>
            <div className="row-actions"><button className="btn btn-secondary" type="submit">{t("chung.them")}</button></div>
          </form>
        ) : <p className="muted">{t("chiTiet.buoiKhoa")}</p>}
      </section>

      <section className="section" aria-labelledby="clb">
        <h2 id="clb">{t("chiTiet.clbTieuDe")}</h2>
        {nhuCau && <p className="muted">{t("nhuCau.moTa")}</p>}
        {d.clb.length === 0 ? <p className="muted">{t("chiTiet.clbChuaCo")}</p> : (
          <ul className="club-rows">
            {d.clb.map((c) => {
              const gan = d.nhanSu.filter((s) => s.club_id === c.id);
              const chuaGan = d.giaoVien.filter((g) => !gan.some((s) => s.user_id === g.user_id));
              const canDuyet = c.type === "SELECTIVE" && !c.approved;
              return (
                <li key={c.id} className="club-row">
                  <div className="club-row-head">
                    <span className="club-row-name">{c.name}</span>
                    <span className="chip">{t(`loai.${c.type}` as never)}</span>
                    <span className="muted">{buoiTen.get(c.day_id)} · {t("chung.chiTieu")}: {c.capacity ?? t("chung.chiTieuTuDo")}</span>
                    {c.type === "SELECTIVE" && <span className={c.approved ? "chip chip-ok" : "chip"}>{c.approved ? `✓ ${t("chung.daDuyet")}` : t("chung.chuaDuyet")}</span>}
                  </div>
                  {nhuCau && c.capacity !== null && (
                    <TangCho locale={locale} action={tangChoAction} an={{ locale, org, term }} id={c.id} ten={c.name} cho={c.capacity} nhuCau={nhuCau.get(c.id)} />
                  )}
                  {canDuyet && sanSangSoanBuoi && (
                    <form action={duyetClb} className="inline-form">{hidden({ id: c.id })}
                      <button className="btn btn-secondary btn-sm" type="submit">{t("chiTiet.duyetNut")}</button><span className="muted">{t("chiTiet.duyetHint")}</span></form>
                  )}
                  <div className="club-row-head">
                    <span className="muted">{t("chiTiet.phuTrach")}:</span>
                    {gan.length === 0 && <span className="muted">{t("chiTiet.chuaGan")}</span>}
                    {gan.map((s) => (
                      <form key={s.user_id} action={goGiaoVien} className="inline-form">{hidden({ clb: c.id, gv: s.user_id })}
                        <span>{gvTen.get(s.user_id) ?? s.user_id.slice(0, 8)}</span><button className="btn btn-secondary btn-sm" type="submit">{t("chiTiet.goNut")}</button></form>
                    ))}
                    {chuaGan.length > 0 && (
                      <form action={ganGiaoVien} className="inline-form">{hidden({ clb: c.id })}
                        <select name="gv" aria-label={t("chiTiet.ganChon")} required><option value="">{t("chiTiet.ganChon")}</option>
                          {chuaGan.map((g) => (<option key={g.user_id} value={g.user_id}>{g.name}</option>))}</select>
                        <button className="btn btn-secondary btn-sm" type="submit">{t("chiTiet.ganNut")}</button></form>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {sanSangSoanBuoi && d.buoi.length > 0 && (
          <>
            <h2>{t("chiTiet.clbThemTieuDe")}</h2>
            <form action={themClb} className="form-grid">
              {hidden()}
              <div className="field"><label htmlFor="ct">{t("chiTiet.clbTen")}</label><input id="ct" name="ten" type="text" required maxLength={200} /></div>
              <div className="field"><label htmlFor="cb">{t("chung.buoi")}</label>
                <select id="cb" name="buoi" required>{d.buoi.map((b) => (<option key={b.id} value={b.id}>{b.label}</option>))}</select></div>
              <div className="field"><label htmlFor="cl">{t("chiTiet.clbLoai")}</label>
                <select id="cl" name="loai" required>{(["FREE", "LIMITED", "SELECTIVE"] as const).map((k) => (<option key={k} value={k}>{t(`loai.${k}` as never)}</option>))}</select>
                <span className="hint">{t("chiTiet.clbLoaiHint")}</span></div>
              <div className="field"><label htmlFor="cc">{t("chiTiet.clbChoToiDa")}</label><input id="cc" name="cho" type="number" min={1} step={1} inputMode="numeric" />
                <span className="hint">{t("chiTiet.clbChoHint")}</span></div>
              <div className="row-actions"><button className="btn btn-secondary" type="submit">{t("chung.them")}</button></div>
            </form>
          </>
        )}
      </section>

      <section className="section" aria-labelledby="nhom">
        <h2 id="nhom">{t("chiTiet.nhomTieuDe")}</h2>
        <p className="muted">{t("chiTiet.nhomMoTa")}</p>
        {d.nhom.length === 0 ? <p className="muted">{t("chiTiet.nhomChuaCo")}</p> : (
          <ul className="club-rows">
            {d.nhom.map((g) => {
              const so = d.soThanhVienNhom[g.id] ?? 0;
              const tt2 = tinhTrangNhom(g, so, d.clb);
              return (
                <li key={g.id} className="club-row">
                  <div className="club-row-head">
                    <span className="club-row-name">{g.name}</span><span className="muted">{t("chiTiet.nhomThanhVien", { n: so })}</span></div>
                  <p className={tt2.loai === "giu" ? "muted" : undefined}>
                    {tt2.loai === "chua_gan" ? t(nhomGhiDuoc ? "chiTiet.nhomChuaGanHayChon" : "chiTiet.nhomChuaGan")
                      : tt2.loai === "giu" ? t("chiTiet.nhomGiuO", { clb: tt2.clb, cho: tt2.cho })
                        : t("chiTiet.nhomNhieuHonCho", { clb: tt2.clb, cho: tt2.cho })}</p>
                  {nhomGhiDuoc && clbGiuCho.length > 0 && (
                    <details className="gy-mo">
                      <summary>{t(tt2.loai === "chua_gan" ? "chiTiet.nhomChonClb" : "chiTiet.nhomDoiClb")}<span className="visually-hidden"> {g.name}</span></summary>
                      <form action={datClbNhom} className="form-grid">
                        {hidden({ nhom: g.id })}
                        {chonClb(`clb-${g.id}`, g.club_id ?? "", t("chiTiet.nhomKhongGan"))}
                        <div className="row-actions"><button className="btn btn-secondary" type="submit">{t("chiTiet.nhomLuuClb")}</button></div>
                      </form>
                    </details>
                  )}
                  {nhomGhiDuoc && so > 0 && (
                    <details className="gy-mo">
                      <summary>{t("chiTiet.nhomBot")}<span className="visually-hidden"> {g.name}</span></summary>
                      <form action={boKhoiNhom} className="form-grid">
                        {hidden({ nhom: g.id })}
                        <div className="field"><label htmlFor={`bot-${g.id}`}>{t("chiTiet.nhomMa")}</label>
                          <select id={`bot-${g.id}`} name="ms" required>{(d.thanhVienNhom[g.id] ?? []).map((m) => (<option key={m.id} value={m.id}>{m.ma}</option>))}</select></div>
                        <div className="row-actions"><button className="btn btn-secondary" type="submit">{t("chiTiet.nhomBotNut")}</button></div>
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
            <form action={taoNhomDuTru} className="form-grid">
              {hidden()}
              <div className="field"><label htmlFor="nt">{t("chiTiet.nhomTen")}</label><input id="nt" name="ten" type="text" required maxLength={200} /></div>
              {clbGiuCho.length > 0 && chonClb("nc", "", t("chiTiet.nhomClbChonSau"))}
              {clbGiuCho.length > 0 && <p className="hint">{t("chiTiet.nhomLuat")}</p>}
              <div className="row-actions"><button className="btn btn-secondary" type="submit">{t("chiTiet.nhomTaoNut")}</button></div>
            </form>
            {d.nhom.length > 0 && (
              <form action={themVaoNhom} className="form-grid">
                {hidden()}
                <div className="field"><label htmlFor="ng">{t("chiTiet.nhomChon")}</label>
                  <select id="ng" name="nhom" required>{d.nhom.map((g) => (<option key={g.id} value={g.id}>{g.name}</option>))}</select></div>
                <div className="field"><label htmlFor="nm">{t("chiTiet.nhomMa")}</label><textarea id="nm" name="ma" required spellCheck={false} /><span className="hint">{t("chiTiet.nhomDanHint")}</span></div>
                <div className="row-actions"><button className="btn btn-secondary" type="submit">{t("chiTiet.nhomThemNut")}</button></div>
              </form>
            )}
          </>
        ) : <p className="muted">{t("chiTiet.nhomKhoa")}</p>}
      </section>

      {GIAI_DOAN.indexOf(hocKy.phase) >= GIAI_DOAN.indexOf("OPEN") && (
        <section className="section" aria-labelledby="tien-do">
          <h2 id="tien-do">{t("tienDo.tieuDe")}</h2>
          <p className="muted">{t("tienDo.moTa")}</p>
          <div className="row-actions"><a className="btn btn-secondary" href={hrefCong(locale, `/a/${org}/hoc-ky/${term}/tien-do`)}>{t("tienDo.moNut")}</a></div>
        </section>
      )}
      {GIAI_DOAN.indexOf(hocKy.phase) >= GIAI_DOAN.indexOf("CLOSED") && (
        <section className="section" aria-labelledby="phan-bo">
          <h2 id="phan-bo">{t("phanBo.tieuDe")}</h2>
          <p className="muted">{t("phanBo.moTa")}</p>
          <div className="row-actions"><a className="btn btn-secondary" href={hrefCong(locale, `/a/${org}/hoc-ky/${term}/phan-bo`)}>{t("phanBo.moNut")}</a></div>
        </section>
      )}
      <section className="section" aria-labelledby="xuat">
        <h2 id="xuat">{t("chiTiet.xuatTieuDe")}</h2>
        <p className="muted">{t("chiTiet.xuatMoTa")}</p>
        {GIAI_DOAN.indexOf(hocKy.phase) < GIAI_DOAN.indexOf("OPEN") ? <p className="muted">{t("chiTiet.xuatChuaMo")}</p> : (
          <>
            {hocKy.phase === "OPEN" && <ThongBao loai="info" tieuDe={t("chiTiet.xuatCanhBao")} />}
            <div className="row-actions"><a className="btn btn-secondary" href={`/api/hoc-ky/${term}/so-nhap`}>{t("chiTiet.xuatNut")}</a></div>
          </>
        )}
      </section>
      {GIAI_DOAN.indexOf(hocKy.phase) >= GIAI_DOAN.indexOf("ALLOCATED") && (
        <section className="section" aria-labelledby="nghien-cuu">
          <h2 id="nghien-cuu">{t("chiTiet.nghienCuuTieuDe")}</h2>
          <p className="muted">{t("chiTiet.nghienCuuMoTa")}</p>
          <div className="row-actions"><a className="btn btn-secondary" href={`/api/hoc-ky/${term}/nghien-cuu`}>{t("chiTiet.nghienCuuNut")}</a></div>
        </section>
      )}
    </div>
  );
}
