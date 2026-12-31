import LienKet from "@/components/LienKet";
import HangLienKet from "@/components/hoc_ky/HangLienKet";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
import LienKetHocSinh from "@/components/cong_cu_clb/LienKetHocSinh";
import FlashView from "@/components/hoc_ky/Flash";
import ThongBao from "@/components/hoc_ky/ThongBao";
import DanhSachCho from "@/components/ket_qua/DanhSachCho";
import ThongBaoClbCuaEm from "@/components/thong_bao_clb/ThongBaoClbCuaEm";
import DiemDanhCuaEm, { NhacVang } from "@/components/ket_qua/DiemDanhCuaEm";
import HangGap from "@/components/cong_cu_clb/HangGap";
import KhieuNai from "@/components/ket_qua/KhieuNai";
import ViSaoClb from "@/components/ket_qua/ViSaoClb";
import PhanHoi from "@/components/ket_qua/PhanHoi";
import TrangCan from "@/components/hoc_ky/TrangCan";
import type { Locale } from "@/i18n/config";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { docOrg } from "@/lib/hoc_ky/du_lieu";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { docKetQuaCuaToi } from "@/lib/phan_bo/cua_toi";
import { choHienTai, conHieuLuc, docChoCuaToi, moChoGiaiDoan } from "@/lib/phan_bo/danh_sach_cho";
import { chuaXem, danhDauDaXem, docCuaToi as docThongBaoClb } from "@/lib/thong_bao_clb/du_lieu";
import { docDiemDanhCuaToi } from "@/lib/phan_bo/diem_danh";
import { docKhieuNaiCuaToi } from "@/lib/phan_bo/khieu_nai";
import { cauLyDo, lyDoCaoHon, trangThaiDong } from "@/lib/phan_bo/ly_do";
import { docTraLoi, GIAI_DOAN_PHAN_HOI } from "@/lib/phan_bo/phan_hoi";
import { docKetQuaVong2CuaToi, docVong2CuaToi } from "@/lib/phan_bo/vong2";
import { docFlash, hrefCong, SLUG } from "@/lib/portal/dieu_huong";
import { privateMetadata } from "@/lib/seo";
import { hrefTuKiem } from "@/lib/phan_bo/tu_kiem";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const locale = await getLocale();
  return privateMetadata(locale, "/s/[org]");
}

const CHIP: Record<string, string> = { vao: "chip chip-ok", tuDo: "chip", cho: "chip chip-draw", chuaVao: "chip", khongMo: "chip" };

/** Số bốc thăm có quyết định gì ở thẻ của buổi này không (dòng đã nhận hoặc một nguyện vọng cao hơn). */
function dungBocTham(x: { club_id: string | null; lines: readonly { club_id: string; outcome: string; reason: string }[] }): boolean {
  const chinh = x.lines.find((l) => l.club_id === x.club_id && (l.outcome === "ACCEPTED" || l.outcome === "FALLBACK"));
  return chinh?.reason === "LOTTERY" || (lyDoCaoHon(x as never) as unknown as { reason: string }[]).some((l) => l.reason === "LOTTERY");
}

/**
 * C2/UX2: kết quả câu lạc bộ của chính học sinh, mỗi buổi MỘT thẻ lớn: "Bạn vào CLB X", nguyện vọng mấy, lý do bằng lời, rồi một
 * câu cho mỗi nguyện vọng CAO HƠN vì sao chưa vào (vị trí danh sách chờ nếu có); phiếu bốc thăm khi bốc thăm quyết định. Kết quả đọc
 * bằng một truy vấn vào bảng dựng sẵn lúc công bố. Chỉ đọc.
 */
export default async function Page({ params, searchParams }: {
  params: Promise<{ org: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { org } = await params;
  const locale = await getLocale();
  const flash = docFlash(await searchParams);
  await requirePortal(locale as Locale, "/s/[org]", org);
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const t = await getTranslations({ locale, namespace: "ketQua" });
  const lk = await getTranslations({ locale, namespace: "bs3.lienKet" });
  const hh = h.long;
  if (!SLUG.test(org)) return <TrangCan tieuDe={h.giu("khongTimThay.title")} noiDung={h.giu("khongTimThay.body")} />;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={h.giu(`${p.loi}.title`)} noiDung={h.giu(`${p.loi}.body`)} />;
  const o = await docOrg(p.rest, org);
  if (!o.ok || !o.data) return <TrangCan tieuDe={h.giu("khongTimThay.title")} noiDung={h.giu("khongTimThay.body")} />;
  const r = await docKetQuaCuaToi(p.rest, o.data.id);
  if (!r.ok) return <TrangCan tieuDe={t.giu("tieuDe")} noiDung={h.ghep((hh) => moTaLoi(hh as never, r.errors[0], (k) => h.has(k as never)))} />;
  const ve = <LienKet className="crumb" href={hrefCong(locale, `/s/${org}`)}>← {t.giu("veCong")}</LienKet>;
  const hangPhuHuynh = <HangLienKet hinh="phuHuynh" href={hrefCong(locale, `/s/${org}/phu-huynh`)} ten={t.giu("phuHuynh.tieuDe")} />;
  if (!r.data) {
    return (
      <div className="wrap page portal">
        {ve}
        <div className="page-head">
          <h1>{t.giu("tieuDe")}</h1>
        </div>
        <ThongBao loai="info" tieuDe={t.giu("chuaCo")} />
        <div className="hang-gap-ds">{hangPhuHuynh}</div>
      </div>
    );
  }
  const d = r.data;
  const moPhanHoi = GIAI_DOAN_PHAN_HOI.includes(d.hocKy.phase);
  const [traLoi, kn, cho, dd, v2, kq2, vdc, tbc] = await Promise.all([
    moPhanHoi ? docTraLoi(p.rest, d.hocKy.id) : Promise.resolve(null),
    docKhieuNaiCuaToi(p.rest, d.hocKy.id),
    docChoCuaToi(p.rest, d.hocKy.id),
    docDiemDanhCuaToi(p.rest, d.hocKy.id),
    docVong2CuaToi(p.rest, d.hocKy.id),
    docKetQuaVong2CuaToi(p.rest, d.hocKy.id),
    docVong2CuaToi(p.rest, d.hocKy.id, "doi_clb"),
    docThongBaoClb(p.rest, d.hocKy.id),
  ]);
  const thongBaoClb = tbc.ok ? tbc.data ?? [] : [];
  // NF2: em đã mở trang thì các thông báo hiện ở đây được tính là đã xem (lỗi đánh dấu không chặn trang).
  if (chuaXem(thongBaoClb).length > 0) await danhDauDaXem(p.rest, chuaXem(thongBaoClb));
  const ketQua2 = kq2.ok ? kq2.data ?? [] : [];
  const b2 = await getTranslations({ locale, namespace: "bs2" });
  const coVong2 = v2.ok && !!v2.data && v2.data.dang_mo && v2.data.ngay.length > 0;
  // T1-5: "Cơ hội thứ hai" đang mở và em thuộc diện (đang có chỗ, chưa đổi trong học kỳ).
  const coDoiClb = vdc.ok && !!vdc.data && vdc.data.dang_mo && vdc.data.ngay.length > 0;
  const doi = cho.ok && cho.data ? cho.data.doi : [];
  const hienTai = choHienTai(d.dong, doi);
  const ten = (id: string | null) => (id && d.clb[id]?.name) || t("clbKhongRo");
  const tpx = await getTranslations({ locale, namespace: "px6" });
  const coLoiMoi = cho.ok && !!cho.data && moChoGiaiDoan(d.hocKy.phase) && cho.data.loiMoi.some((o2) => conHieuLuc(o2));
  const diemDanh = dd.ok && dd.data ? dd.data : [];
  const danhSachCho = cho.ok && cho.data
    ? { locale, org, termId: d.hocKy.id, phase: d.hocKy.phase, ngay: d.ngay, tenClb: ten, hienTai, loiMoi: cho.data.loiMoi, doi }
    : null;
  const boc = d.dong.find((x) => x.lottery_no !== null)?.lottery_no ?? null;
  // LG4: số đã nằm trên thẻ kết quả thì hàng "Số bốc thăm" không nhắc lại.
  const coTheBocTham = d.dong.some((x) => dungBocTham(x));
  return (
    <div className="wrap page portal">
      {ve}
      <div className="page-head">
        <h1>{t.giu("tieuDe")}</h1>
      </div>
      <FlashView flash={flash} t={hh} coMa={(k) => h.has(k as never)} />
      <div className="hai-cot">
        <div className="cot-chinh">
          {danhSachCho && coLoiMoi && <DanhSachCho {...danhSachCho} phan="loiMoi" />}
          {(coVong2 || coDoiClb) && (
            <ul className="list-rows">
              {coVong2 && (
                <li className="list-row">
                  <span>{b2.giu("tieuDe")}</span>
                  <LienKet className={coLoiMoi ? "btn btn-secondary" : "btn btn-primary"} href={hrefCong(locale, `/s/${org}/vong-2`)}>{b2.giu("moTrang")}</LienKet>
                </li>
              )}
              {coDoiClb && (
                <li className="list-row">
                  <span>{b2.giu("doiClb.dangMo")}</span>
                  <LienKet className="link-btn" href={hrefCong(locale, `/s/${org}/vong-2`)}>{b2.giu("doiClb.xem")}</LienKet>
                </li>
              )}
            </ul>
          )}
          <NhacVang locale={locale} dong={diemDanh} tenClb={ten} />
        {d.ngay.map((n) => {
          const x = d.dong.find((y) => y.day_id === n.id);
          if (!x) return null;
          const chinh = x.lines.find((l) => l.club_id === x.club_id && (l.outcome === "ACCEPTED" || l.outcome === "FALLBACK"));
          const cao = lyDoCaoHon(x);
          const daDoi = doi.some((c) => c.day_id === n.id);
        const nay = hienTai.get(n.id) ?? null;
        const coBocTham = boc !== null && dungBocTham(x);
          return (
            <section key={n.id} className="section" aria-labelledby={`buoi-${n.id}`}>
              <h2 id={`buoi-${n.id}`}>{n.label}</h2>
              <figure className="result-block ket-qua-the">
                {daDoi ? (
                  <>
                    <h3 className="result-club">{nay ? ten(nay) : t.giu("cho.hienTaiKhong")}</h3>
                    {nay && <p><strong>{t.giu("choHienTai")}</strong></p>}
                    <p className="muted">{t.ghep((t) => `${t("lucCongBo")}: ${x.club_id ? ten(x.club_id) : t("chuaCoCho")}${x.club_id && x.rank && chinh?.outcome !== "FALLBACK" ? `, ${t("nguyenVong", { nv: x.rank })}` : ""}`)}</p>
                    {chinh && <p className="muted">{t.ghep((t) => cauLyDo(t as never, chinh, ten(chinh.club_id)))}</p>}
                    {!x.club_id && !nay && <p>{t.giu("chuaCoChoGiaiThich")}</p>}
                  </>
                ) : x.club_id ? (
                  <>
                    <h3 className="result-club">{ten(x.club_id)}</h3>
                    <p className={CHIP[chinh ? trangThaiDong(chinh) : "vao"]}>
                      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                        <path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2" />
                      </svg>
                      {chinh?.outcome === "FALLBACK" ? t.giu("chip.tuDo") : x.rank ? t.giu("nguyenVong", { nv: x.rank }) : t.giu("chip.vao")}
                    </p>
                    {chinh && <p>{t.ghep((t) => cauLyDo(t as never, chinh, ten(chinh.club_id)))}</p>}
                  </>
                ) : (
                  <>
                    <h3 className="result-club">{t.giu("chuaCoCho")}</h3>
                    <p>{t.giu("chuaCoChoGiaiThich")}</p>
                  </>
                )}
                {cao.length > 0 && (
                  <>
                    <p className="muted">{daDoi ? t.giu("viSaoLucCongBo") : x.club_id ? t.giu("viSaoCaoHon") : t.giu("viSaoChuaVao")}</p>
                    <ul className="ly-do-cao">
                      {cao.map((l) => (
                        <li key={`${l.club_id}-${l.rank ?? "x"}`}>
                          <span className="rank-n">{l.rank}</span>
                          <span>
                            {t.ghep((t) => cauLyDo(t as never, l, ten(l.club_id)))}
                            {!daDoi && l.waitlist_pos && l.reason !== "LOTTERY" ? (
                              <> <span className="stub"><span>{t.giu("chip.cho", { vt: l.waitlist_pos })}</span></span></>
                            ) : null}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                {coBocTham && (
                  <p className="stub-row">
                    <span className="stub"><span>{t.giu("bocTham.nhan")}</span> <span className="stub-num num">{boc}</span></span>
                  </p>
                )}
              </figure>
              {x.lines.length > 0 && (
                <div className="hang-gap-ds">
                  <HangGap nhom="kq-vi-sao" ten={tpx.giu(x.club_id ? "tieuDe" : "tieuDeChuaCho")}><ViSaoClb dong={x} tenClb={ten} khongTieuDe /></HangGap>
                </div>
              )}
              {ketQua2.filter((k) => k.day_id === n.id).map((k) => (
                <div key={k.day_id} className="notice-item">
                  <p className="notice-text">
                    <span className="chip chip-ok">{b2.giu("ketQua.nhan")}</span>{" "}
                    {k.club_id ? <strong>{ten(k.club_id)}</strong> : <strong>{b2.giu("ketQua.chuaCoCho")}</strong>}
                  </p>
                  <p>{k.club_id ? k.reason || b2.giu("ketQua.daXep", { nv: k.rank ?? 0 }) : b2.giu("ketQua.chuaCoChoGiaiThich")}</p>
                </div>
              ))}
            </section>
          );
        })}
          <ThongBaoClbCuaEm locale={locale} ds={thongBaoClb} />
        </div>
        <div className="cot-phu">
          <div className="hang-gap-ds">
            <HangGap nhom="kq" ten={t.giu("bocTham.tieuDe")} tinhTrang={boc === null ? t.giu("bocTham.khongDung") : coTheBocTham ? undefined : String(boc)}>
              {boc === null && <p>{t.giu("bocTham.khong")}</p>}
              <p className="muted">{t.giu("bocTham.giaiThich")}</p>
              <p><LienKet href={hrefTuKiem(locale, d.hocKy.id)}>{t.giu("bocTham.tuKiem")}</LienKet></p>
            </HangGap>
            {kn.ok && kn.data && d.hocKy.phase !== "ARCHIVED" && (
              <KhieuNai locale={locale} org={org} termId={d.hocKy.id} ngay={d.ngay} cuaSo={kn.data.cuaSo} don={kn.data.don} />
            )}
            {danhSachCho && <DanhSachCho {...danhSachCho} phan="conLai" />}
            <DiemDanhCuaEm locale={locale} dong={diemDanh} tenClb={ten} />
            {traLoi && <PhanHoi locale={locale} org={org} termId={d.hocKy.id} traLoi={traLoi} />}
            <HangGap nhom="kq" ten={t.giu("lich.tieuDe")}>
              <p className="muted">{t.giu("lich.moTa")}</p>
              <p><a className="link-btn" href={`/api/lich/${d.hocKy.id}?lang=${locale === "en" ? "en" : "vi"}`} download>{t.giu("lich.tai")}</a></p>
            </HangGap>
          </div>
          <div className="hang-gap-ds no-print">
            <HangLienKet hinh="phieu" href={hrefCong(locale, `/s/${org}/phieu`)} ten={lk.giu("phieu")} />
            <LienKetHocSinh locale={locale} org={org} orgId={o.data.id} rest={p.rest} hang />
          </div>
        </div>
      </div>
    </div>
  );
}
