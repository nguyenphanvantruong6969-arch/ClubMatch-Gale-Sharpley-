import NutGui from "@/components/ui/NutGui";
import LienKet from "@/components/LienKet";
import { getTranslations, setRequestLocale } from "next-intl/server";
import CaiDatForm from "@/components/thu_thach/CaiDatForm";
import CauHoiForm from "@/components/thu_thach/CauHoiForm";
import HangGap from "@/components/cong_cu_clb/HangGap";
import ThongBao from "@/components/hoc_ky/ThongBao";
import TrangCan from "@/components/hoc_ky/TrangCan";
import type { Locale } from "@/i18n/config";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { privateMetadata } from "@/lib/seo";
import { docOrg, type Clb, type HocKy } from "@/lib/hoc_ky/du_lieu";
import { moTaLoiThuThach } from "@/lib/thu_thach/loi";
import { docFlash, hrefCong, SLUG, UUID } from "@/lib/portal/dieu_huong";
import { docCauHoi, docThuThach, ganDapAn, laNguoiQuanLy, suaDuoc } from "@/lib/thu_thach/du_lieu";
import { docDapAn, khachDichVu } from "@/lib/thu_thach/dich_vu";
import { DO_KHO, kiemTraNganHang, type CauHoi } from "@/lib/thu_thach/ngan_hang";
import { luuCaiDat, luuCauHoi, nhapNganHang, xoaCauHoi, xoaThuThachAction } from "../actions";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return privateMetadata(locale, "/t/[org]");
}

export default async function Page({ params, searchParams }: {
  params: Promise<{ locale: string; org: string; club: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale, org, club } = await params;
  setRequestLocale(locale);
  await requirePortal(locale as Locale, "/t/[org]", org);
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const t = await getTranslations({ locale, namespace: "thuThach" });
  const tt = (k: string, v?: Record<string, string | number>) => t(k as never, v as never);
  const hh = (k: string, v?: Record<string, string | number>) => h(k as never, v as never);
  if (!SLUG.test(org) || !UUID.test(club)) return <TrangCan tieuDe={h("khongTimThay.title")} noiDung={h("khongTimThay.body")} />;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={h(`${p.loi}.title`)} noiDung={h(`${p.loi}.body`)} />;
  const o = await docOrg(p.rest, org);
  if (!o.ok || !o.data) return <TrangCan tieuDe={h("khongTimThay.title")} noiDung={h("khongTimThay.body")} />;
  const c = await p.rest.select<Clb>("club", `id=eq.${club}&select=id,term_id,day_id,name,description,type,capacity,room_capacity,min_members,max_groups,approved,setup_answers&limit=1`);
  const clb = c.data?.[0];
  const hk = clb ? await p.rest.select<HocKy>("term", `id=eq.${clb.term_id}&org_id=eq.${o.data.id}&select=id,org_id,name,phase,opens_at,closes_at,copied_from&limit=1`) : null;
  const hocKy = hk?.data?.[0];
  if (!clb || !hocKy || clb.type !== "SELECTIVE") return <TrangCan tieuDe={h("khongTimThay.title")} noiDung={h("khongTimThay.body")} />;

  const flash = docFlash(await searchParams);
  const co = { clubId: clb.id, locale, org };
  const diemSan = typeof (clb.setup_answers as { diem_san?: unknown }).diem_san === "number" ? ((clb.setup_answers as { diem_san: number }).diem_san) : undefined;
  const tc = await docThuThach(p.rest, clb.id);
  const baoLoi = (flash && "loi" in flash) ? moTaLoiThuThach(hh, tt, flash.loi, (k) => h.has(k as never)) : !tc.ok ? moTaLoiThuThach(hh, tt, tc.errors[0], (k) => h.has(k as never)) : null;
  const thongBao = (
    <>
      {flash && "ok" in flash && t.has(`ok.${flash.ok}` as never) && <ThongBao loai="ok" tieuDe={tt(`ok.${flash.ok}`, flash.params)} />}
      {baoLoi && <ThongBao loai="err" tieuDe={baoLoi} />}
    </>
  );
  const dau = (
    <>
      <LienKet className="crumb" href={hrefCong(locale, `/t/${org}/thu-thach`)}>← {t("soan.veDanhSach")}</LienKet>
      <div className="page-head">
        <h1>{t("soan.title", { clb: clb.name })}</h1>
      </div>
    </>
  );

  // Chưa có thử thách: chỉ có biểu mẫu tạo.
  if (!tc.data) {
    const khoaGd = hocKy.phase !== "SETUP" && hocKy.phase !== "PRECHECK" && hocKy.phase !== "OPEN";
    return (
      <div className="wrap page portal">
        {dau}
        {thongBao}
        {!clb.approved && <ThongBao loai="info" tieuDe={t("soan.chuaDuyet")} />}
        {khoaGd ? <ThongBao loai="info" tieuDe={t("soan.khoaGiaiDoan")} /> : <CaiDatForm t={tt} action={luuCaiDat} co={co} gia={null} khoa={false} diemDatGoiY={diemSan} />}
      </div>
    );
  }

  const thuThach = tc.data;
  const quanLy = await laNguoiQuanLy(p.rest, thuThach.id);
  if (!quanLy) return <TrangCan tieuDe={h("khongTimThay.title")} noiDung={h("khongTimThay.body")} />;
  const choSua = await suaDuoc(p.rest, thuThach.id);
  const khoa = !choSua;
  const cauTho = await docCauHoi(p.rest, thuThach.id);
  const svc = await khachDichVu();
  const dap = svc && cauTho.ok ? await docDapAn(svc, (cauTho.data ?? []).map((x) => x.id!).filter(Boolean)) : null;
  const cau: CauHoi[] = ganDapAn(cauTho.data ?? [], dap?.ok ? dap.data : new Map());
  // Khi chưa đọc được đáp án (thiếu khóa dịch vụ), tình trạng ngân hàng chỉ đếm câu, không phạt thiếu đáp án.
  const choDem: CauHoi[] = dap?.ok ? cau : cau.map((x) => ({ ...x, key: x.kind === "mcq" ? { choice: 0 } : x.kind === "numeric" ? { value: 0, tolerance: 0 } : null }));
  const tinhTrang = kiemTraNganHang(thuThach.kind, choDem, thuThach.mix);
  const theoDoKho = (d: (typeof DO_KHO)[number]) => cau.filter((x) => x.difficulty === d && x.kind !== "upload");
  const nhomCau = thuThach.kind === "QUIZ" ? DO_KHO.map((d) => ({ d, ds: theoDoKho(d) })) : [{ d: null, ds: cau }];
  // Ngân hàng chưa đủ câu là việc còn phải làm; chỉ câu hay cơ cấu sai mới là lỗi.
  const moTa = (l: (typeof tinhTrang.loi)[number]) => moTaLoiThuThach(hh, tt, l, (k) => h.has(k as never));
  const canThem = tinhTrang.loi.filter((l) => l.code === "ngan_hang_thieu").map(moTa);
  const cauSai = tinhTrang.loi.filter((l) => l.code !== "ngan_hang_thieu").map(moTa);

  const gio = new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
  const tomTat: [string, string][] = [
    [t("cd.loai"), t(`loaiThuThach.${thuThach.kind}`)],
    [t("soan.thoiGian"), t("soan.thoiGianGt", { phut: thuThach.duration_sec / 60, giay: thuThach.per_question_sec })],
    [t("cd.diemDat"), String(thuThach.pass_mark)],
    ...(thuThach.kind === "QUIZ" ? [[t("soan.soCauDe"), String(DO_KHO.reduce((n, d) => n + (thuThach.mix[d] ?? 0), 0))] as [string, string]] : []),
    [t("cd.mo"), gio.format(new Date(thuThach.opens_at))],
    [t("cd.dong"), gio.format(new Date(thuThach.closes_at))],
  ];
  const anChung = (
    <>
      <input type="hidden" name="clubId" value={clb.id} />
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="org" value={org} />
    </>
  );

  return (
    <div className="wrap page portal">
      {dau}
      {thongBao}
      {khoa && <ThongBao loai="info" tieuDe={t("soan.daKhoa")} />}
      {!svc && <ThongBao loai="info" tieuDe={t("soan.thieuKhoaDichVu")} />}

      <div className="hai-cot">
        <div className="cot-chinh">
          <section className="section" aria-labelledby="s-tinh-trang">
            <h2 id="s-tinh-trang">{t("soan.tinhTrang")}</h2>
            {tinhTrang.loi.length === 0 && <ThongBao loai="ok" tieuDe={t("soan.nganHangDu")} />}
            {cauSai.length > 0 && <ThongBao loai="err" tieuDe={t("soan.cauSai")} muc={cauSai} />}
            {canThem.length > 0 && <ThongBao loai="info" tieuDe={t("soan.canThem")} muc={canThem} />}
            <p className="gv-lk">
              <LienKet className="cham" href={hrefCong(locale, `/t/${org}/thu-thach/${clb.id}/xem-thu`)}>{t("soan.xemThu")}</LienKet>
              <LienKet className="cham" href={hrefCong(locale, `/t/${org}/thu-thach/${clb.id}/ket-qua`)}>{t("soan.ketQua")}</LienKet>
              <a className="cham" href={`/api/thu-thach/${clb.id}/ngan-hang`} download>{t("soan.xuat")}</a>
            </p>
          </section>

          <section className="section" aria-labelledby="s-cau-hoi">
            <h2 id="s-cau-hoi">{t("soan.nganHang", { n: cau.length })}</h2>
            {!khoa && (
              <div className="hang-gap-ds">
                <details className="hang-gap" open={cau.length === 0}>
                  <summary><span>{t("soan.themCau")}</span></summary>
                  <div className="hang-gap-than">
                    <CauHoiForm t={tt} action={luuCauHoi} co={co} challengeId={thuThach.id} loai={thuThach.kind} khoa={false} hau="moi" />
                  </div>
                </details>
              </div>
            )}
            {nhomCau.map(({ d, ds }) => ds.length > 0 && (
              <div key={d ?? "media"}>
                {d && <h3>{t(`doKho.${d}`)} ({ds.length})</h3>}
                <div className="hang-gap-ds">
                  {ds.map((x, i) => (
                    <details key={x.id} className="hang-gap hang-muc">
                      <summary><span>{`${i + 1}. ${x.stem.slice(0, 80)}`}</span></summary>
                      <div className="hang-gap-than">
                        <CauHoiForm t={tt} action={luuCauHoi} co={co} challengeId={thuThach.id} loai={thuThach.kind} cau={x} khoa={khoa} hau={x.id!} />
                        {!khoa && (
                          <form action={xoaCauHoi}>
                            {anChung}
                            <input type="hidden" name="challengeId" value={thuThach.id} />
                            <input type="hidden" name="id" value={x.id} />
                            <NutGui className="link-btn">{t("soan.xoaCau")}</NutGui>
                          </form>
                        )}
                      </div>
                    </details>
                  ))}
                </div>
              </div>
            ))}
          </section>
        </div>

        <div className="cot-phu">
          <section className="section" aria-labelledby="s-cai-dat">
            <h2 id="s-cai-dat">{t("soan.caiDat")}</h2>
            <dl className="tom-tat">
              {tomTat.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
            </dl>
            <div className="hang-gap-ds">
              <HangGap nhom="cai-dat" ten={t("soan.suaCaiDat")}>
                <CaiDatForm t={tt} action={luuCaiDat} co={co} gia={thuThach} khoa={khoa} />
              </HangGap>
              <HangGap nhom="cai-dat" ten={t("meo.title")}>
                <ul>
                  {["hoiCachHieu", "mucDo", "bienThe", "ngan"].map((k) => <li key={k}>{t(`meo.${k}`)}</li>)}
                </ul>
              </HangGap>
              {!khoa && (
                <HangGap nhom="cai-dat" ten={t("soan.nhap")}>
                  <p className="muted">{t("soan.nhapHint")}</p>
                  <form action={nhapNganHang} className="form-grid" encType="multipart/form-data">
                    {anChung}
                    <div className="field">
                      <label htmlFor="tep">{t("soan.tep")}</label>
                      <input id="tep" name="tep" type="file" accept="application/json,.json" required />
                    </div>
                    <div className="row-actions"><NutGui className="btn btn-secondary">{t("soan.nhapNut")}</NutGui></div>
                  </form>
                </HangGap>
              )}
              {!khoa && (
                <HangGap nhom="cai-dat" ten={t("soan.xoaThuThach")}>
                  <form action={xoaThuThachAction}>
                    {anChung}
                    <NutGui className="btn btn-secondary">{t("soan.xoaThuThach")}</NutGui>
                  </form>
                </HangGap>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
