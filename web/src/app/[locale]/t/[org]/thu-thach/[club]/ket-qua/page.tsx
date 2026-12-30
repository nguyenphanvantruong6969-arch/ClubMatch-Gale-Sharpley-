import NutGui from "@/components/ui/NutGui";
import LienKet from "@/components/LienKet";
import { phanTramChu } from "@/lib/phan_bo/cong_bang";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
import { ngonNguKia } from "@/i18n/giu_cho";
import HangGap from "@/components/cong_cu_clb/HangGap";
import NhapCsv from "@/components/thu_thach/NhapCsv";
import ThongBao from "@/components/hoc_ky/ThongBao";
import TrangCan from "@/components/hoc_ky/TrangCan";
import type { Locale } from "@/i18n/config";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { privateMetadata } from "@/lib/seo";
import { docOrg, type Clb, type HocKy } from "@/lib/hoc_ky/du_lieu";
import { docFlash, hrefCong, SLUG, UUID } from "@/lib/portal/dieu_huong";
import { chotQuaHan, docBangDiem, docPhanTich, khoaCham, laAdminHocKy, type DongBangDiem } from "@/lib/thu_thach/cham_diem";
import { docThuThach } from "@/lib/thu_thach/du_lieu";
import { moTaLoiThuThach } from "@/lib/thu_thach/loi";
import { huyCauAction, phanCongChamAction } from "../../cham-actions";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const locale = await getLocale();
  return privateMetadata(locale, "/t/[org]");
}

const MA_CSV = ["ma_hoc_sinh_khong_ton_tai", "clb_khong_ton_tai", "clb_khong_co_thu_thach", "khong_liet_ke_clb", "diem_khong_hop_le", "trung_dong",
  "khong_du_quyen", "can_buoc_hai", "csv_khong_hop_le", "csv_co_loi", "het_giai_doan_cham", "khong_dang_nhap", "khong_ket_noi", "loi_chung"];

export default async function Page({ params, searchParams }: {
  params: Promise<{ org: string; club: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { org, club } = await params;
  const locale = await getLocale();
  await requirePortal(locale as Locale, "/t/[org]", org);
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const t = await getTranslations({ locale, namespace: "thuThach" });
  const tt = t.long;
  const coMa = (k: string) => h.has(k as never);
  if (!SLUG.test(org) || !UUID.test(club)) return <TrangCan tieuDe={h.giu("khongTimThay.title")} noiDung={h.giu("khongTimThay.body")} />;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={h.giu(`${p.loi}.title`)} noiDung={h.giu(`${p.loi}.body`)} />;
  const o = await docOrg(p.rest, org);
  if (!o.ok || !o.data) return <TrangCan tieuDe={h.giu("khongTimThay.title")} noiDung={h.giu("khongTimThay.body")} />;
  const c = await p.rest.select<Clb>("club", `id=eq.${club}&select=id,term_id,day_id,name,description,type,capacity,room_capacity,min_members,max_groups,approved,setup_answers&limit=1`);
  const clb = c.data?.[0];
  const hk = clb ? await p.rest.select<HocKy>("term", `id=eq.${clb.term_id}&org_id=eq.${o.data.id}&select=id,org_id,name,phase,opens_at,closes_at,copied_from&limit=1`) : null;
  const hocKy = hk?.data?.[0];
  const tc = clb && hocKy ? await docThuThach(p.rest, clb.id) : null;
  const thuThach = tc?.data;
  if (!clb || !hocKy || !thuThach) return <TrangCan tieuDe={h.giu("khongTimThay.title")} noiDung={h.giu("khongTimThay.body")} />;

  await chotQuaHan(p.rest, thuThach.id);       // chốt các lượt quá hạn chưa nộp (chấm từ bài đã lưu); lỗi quyền thì bảng điểm dưới đây cũng từ chối
  const [bang, pt, admin] = await Promise.all([docBangDiem(p.rest, thuThach.id), docPhanTich(p.rest, thuThach.id), laAdminHocKy(p.rest, hocKy.id)]);
  if (!bang.ok) return <TrangCan tieuDe={h.giu("khongTimThay.title")} noiDung={h.giu("khongTimThay.body")} />;
  const flash = docFlash(await searchParams);
  const dong: DongBangDiem[] = bang.data ?? [];
  const dem = (s: string) => dong.filter((x) => x.status === s).length;
  const khoa = khoaCham(hocKy.phase);
  const choCham = khoa === null;
  const phanTich = pt.ok ? pt.data : null;
  const canXem = phanTich?.items.filter((m) => m.flags.length > 0 && !m.voided).length ?? 0;
  // Chữ cho thành phần phía trình duyệt: chuỗi thô (không truyền được hàm từ máy chủ sang).
  const chuCsv = (l: string) => {
    const [tl, hl] = [t.long.o(l), h.long.o(l)];
    return {
      mau: Object.fromEntries(["tep", "dinhDang", "xemTruoc", "daGhi", "dong", "ghi"].map((k) => [k, tl.raw(`csv.${k}`) as string])),
      loi: Object.fromEntries(MA_CSV.map((k) => [k, (hl.has(`loi.${k}`) ? hl.raw(`loi.${k}`) : hl.raw("loi.loi_chung")) as string])),
    };
  };

  return (
    <div className="wrap page portal">
      <LienKet className="crumb" href={hrefCong(locale, `/t/${org}/thu-thach/${clb.id}`)}>← {t.giu("kq.veSoan")}</LienKet>
      <div className="page-head">
        <h1>{t.giu("kq.title", { clb: clb.name })}</h1>
        <p className="lede">{t.giu("kq.lede", { diem: thuThach.pass_mark })}</p>
        {thuThach.kind === "MEDIA" && <p><LienKet className="cham" href={hrefCong(locale, `/t/${org}/thu-thach/${clb.id}/cham`)}>{t.giu("kq.denHangDoi")}</LienKet></p>}
      </div>
      {flash && "ok" in flash && t.has(`ok.${flash.ok}` as never) && <ThongBao loai="ok" tieuDe={tt.giu(`ok.${flash.ok}`, flash.params)} />}
      {flash && "loi" in flash && <ThongBao loai="err" tieuDe={h.ghep((hh, ng) => moTaLoiThuThach(hh as never, t.o(ng) as never, flash.loi, coMa))} />}
      {khoa && <ThongBao loai="info" tieuDe={t.giu(`kq.${khoa}`)} />}
      {thuThach.kind === "MEDIA" && !admin && dong.some((x) => x.student_code === null) && <ThongBao loai="info" tieuDe={t.giu("kq.anDanh")} />}

      {phanTich?.grader_gap?.warning && <ThongBao loai="err" tieuDe={t.giu("kq.canhBaoLech")} />}

      <section className="section" aria-labelledby="s-bang">
        <h2 id="s-bang">{t.giu("kq.bang")}</h2>
        <p>{t.ghep((t) => (["GRADED", "BELOW_PASS", "NOT_ATTEMPTED", "IN_PROGRESS", "PENDING"] as const).map((s) => `${t(`trangThai.${s}`)} ${dem(s)}`).join(", "))}</p>
        <div className="table-wrap" tabIndex={0}>
          <table>
            <thead><tr><th className="an-hep">{t.giu("kq.ma")}</th><th>{t.giu("kq.ten")}</th><th className="an-hep">{t.giu("kq.lop")}</th><th className="cot-so">{t.giu("kq.diem")}</th><th>{t.giu("kq.trangThai")}</th></tr></thead>
            <tbody>
              {dong.map((x, i) => (
                <tr key={x.membership_id ?? i}>
                  <td className="an-hep">{x.student_code ?? ""}</td><td>{x.full_name}<span className="ten-phu chi-hep">{[x.class_name, x.student_code].filter(Boolean).join(", ")}</span></td><td className="an-hep">{x.class_name ?? ""}</td>
                  <td className="cot-so">{t.ghep((t) => `${x.final_score ?? "–"}${x.source === "import" ? ` (${t("kq.nhapTay")})` : ""}`)}</td>
                  <td>{t.giu(`trangThai.${x.status}`)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted">{t.giu("kq.ghiChuSoNhap")}</p>
      </section>

      {/* BT16 (L25): mỗi hàng của bảng có ô gập riêng, nên cả phần phân tích không gập thêm một tầng nữa. */}
      {thuThach.kind === "QUIZ" && phanTich && (
        <section className="section" aria-labelledby="pt-h">
          <h2 id="pt-h">{t.giu("kq.phanTich")}</h2>
          <p><strong>{canXem > 0 ? t.giu("kq.canXemCau", { n: canXem }) : t.giu("kq.soCauPt", { n: phanTich.items.length })}</strong></p>
          <p className="muted">{t.giu("kq.phanTichHint", { n: phanTich.min_n_flag, m: phanTich.min_n_discrimination })}</p>
          <div className="table-wrap" tabIndex={0}>
            <table>
              <thead><tr><th>{t.giu("kq.cau")}</th><th className="cot-so">{t.giu("kq.soLuot")}</th><th className="cot-so">{t.giu("kq.phanTramDung")}</th><th className="cot-so">{t.giu("kq.doPhanBiet")}</th><th>{t.giu("kq.co")}</th>{admin && <th />}</tr></thead>
              <tbody>
                {phanTich.items.map((m) => (
                  <tr key={m.question_id}>
                    <td>{t.ghep((t) => `${(m.stem ?? "").slice(0, 80)}${m.voided ? ` (${t("kq.daHuy")})` : ""}`)}</td>
                    <td className="cot-so">{m.n_seen}</td>
                    <td className="cot-so">{m.pct_correct === null ? "–" : `${Math.round(m.pct_correct * 100)}%`}</td>
                    <td className="cot-so">{m.discrimination === null ? "–" : m.discrimination.toFixed(2)}</td>
                    <td>{t.ghep((t, l) => m.flags.map((f) => t(`co.${f}`, { pt: phanTramChu(l, f === "too_easy" ? 90 : 20) })).join("; "))}</td>
                    {admin && (
                      <td>
                        <details className="gy-mo">
                          <summary>{m.voided ? t.giu("kq.khoiPhuc") : t.giu("kq.boCau")}</summary>
                          <form action={huyCauAction} className="form-grid">
                            <input type="hidden" name="clubId" value={clb.id} /><input type="hidden" name="locale" value={locale} /><input type="hidden" name="org" value={org} />
                            <input type="hidden" name="questionId" value={m.question_id} /><input type="hidden" name="huy" value={m.voided ? "0" : "1"} />
                            <label className="visually-hidden" htmlFor={`ly-${m.question_id}`}>{t.giu("kq.lyDo")}</label>
                            <input id={`ly-${m.question_id}`} name="lyDo" type="text" maxLength={500} placeholder={t("kq.lyDo")} />
                            <NutGui className="link-btn" disabled={!choCham}>{m.voided ? t.giu("kq.khoiPhuc") : t.giu("kq.huyCau")}</NutGui>
                          </form>
                        </details>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {admin && <p className="muted">{t.giu("kq.huyHint")}</p>}
        </section>
      )}

      <div className="hang-gap-ds ds-rong">
        {thuThach.kind === "MEDIA" && (
          <HangGap nhom="kq" ten={t.giu("kq.chamMedia")} tinhTrang={phanTich?.grader_gap ? t.giu("kq.conThieu", { n: phanTich.grader_gap.n_pending }) : undefined}>
            {phanTich?.grader_gap && <p>{t.giu("kq.lechTb", { lech: phanTich.grader_gap.avg_gap ?? 0, cap: phanTich.grader_gap.n_pairs, cho: phanTich.grader_gap.n_pending })}</p>}
            <form action={phanCongChamAction}>
              <input type="hidden" name="clubId" value={clb.id} /><input type="hidden" name="locale" value={locale} /><input type="hidden" name="org" value={org} />
              <input type="hidden" name="challengeId" value={thuThach.id} />
              <NutGui className="btn btn-secondary" disabled={!choCham}>{t.giu("kq.phanCong")}</NutGui>
            </form>
          </HangGap>
        )}

      </div>
      {/* LB4: không gấp, để từ trang đầu tới lúc ghi điểm chỉ bốn lần bấm (kể cả chọn tệp). */}
      {choCham && (
        <section className="section" aria-labelledby="s-csv">
          <h2 id="s-csv">{t.giu("csv.title")}</h2>
          <p className="muted">{t.giu("csv.hint")}</p>
          <NhapCsv chu={{ nay: chuCsv(locale), kia: chuCsv(ngonNguKia(locale)) }} termId={hocKy.id} />
        </section>
      )}
    </div>
  );
}
