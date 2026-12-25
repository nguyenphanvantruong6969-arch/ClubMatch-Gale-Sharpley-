import NutGui from "@/components/ui/NutGui";
import LienKet from "@/components/LienKet";
import { phanTramChu } from "@/lib/phan_bo/cong_bang";
import { getTranslations, setRequestLocale } from "next-intl/server";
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
import { chotQuaHan, docBangDiem, docPhanTich, laAdminHocKy, type DongBangDiem } from "@/lib/thu_thach/cham_diem";
import { docThuThach } from "@/lib/thu_thach/du_lieu";
import { moTaLoiThuThach } from "@/lib/thu_thach/loi";
import { huyCauAction, phanCongChamAction } from "../../cham-actions";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return privateMetadata(locale, "/t/[org]");
}

const MA_CSV = ["ma_hoc_sinh_khong_ton_tai", "clb_khong_ton_tai", "clb_khong_co_thu_thach", "khong_liet_ke_clb", "diem_khong_hop_le", "trung_dong",
  "khong_du_quyen", "csv_khong_hop_le", "csv_co_loi", "het_giai_doan_cham", "khong_dang_nhap", "khong_ket_noi", "loi_chung"];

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
  const coMa = (k: string) => h.has(k as never);
  if (!SLUG.test(org) || !UUID.test(club)) return <TrangCan tieuDe={h("khongTimThay.title")} noiDung={h("khongTimThay.body")} />;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={h(`${p.loi}.title`)} noiDung={h(`${p.loi}.body`)} />;
  const o = await docOrg(p.rest, org);
  if (!o.ok || !o.data) return <TrangCan tieuDe={h("khongTimThay.title")} noiDung={h("khongTimThay.body")} />;
  const c = await p.rest.select<Clb>("club", `id=eq.${club}&select=id,term_id,day_id,name,description,type,capacity,room_capacity,min_members,max_groups,approved,setup_answers&limit=1`);
  const clb = c.data?.[0];
  const hk = clb ? await p.rest.select<HocKy>("term", `id=eq.${clb.term_id}&org_id=eq.${o.data.id}&select=id,org_id,name,phase,opens_at,closes_at,copied_from&limit=1`) : null;
  const hocKy = hk?.data?.[0];
  const tc = clb && hocKy ? await docThuThach(p.rest, clb.id) : null;
  const thuThach = tc?.data;
  if (!clb || !hocKy || !thuThach) return <TrangCan tieuDe={h("khongTimThay.title")} noiDung={h("khongTimThay.body")} />;

  await chotQuaHan(p.rest, thuThach.id);       // chốt các lượt quá hạn chưa nộp (chấm từ bài đã lưu); lỗi quyền thì bảng điểm dưới đây cũng từ chối
  const [bang, pt, admin] = await Promise.all([docBangDiem(p.rest, thuThach.id), docPhanTich(p.rest, thuThach.id), laAdminHocKy(p.rest, hocKy.id)]);
  if (!bang.ok) return <TrangCan tieuDe={h("khongTimThay.title")} noiDung={h("khongTimThay.body")} />;
  const flash = docFlash(await searchParams);
  const dong: DongBangDiem[] = bang.data ?? [];
  const dem = (s: string) => dong.filter((x) => x.status === s).length;
  const choCham = hocKy.phase === "OPEN" || hocKy.phase === "CLOSED" || hocKy.phase === "DEMAND_REVIEW";
  const phanTich = pt.ok ? pt.data : null;
  const canXem = phanTich?.items.filter((m) => m.flags.length > 0 && !m.voided).length ?? 0;
  // Chữ cho thành phần phía trình duyệt: chuỗi thô (không truyền được hàm từ máy chủ sang).
  const chuCsv = Object.fromEntries(["tep", "dinhDang", "xemTruoc", "daGhi", "dong", "ghi"].map((k) => [k, t.raw(`csv.${k}` as never) as string]));
  const bangMa = Object.fromEntries(MA_CSV.map((k) => [k, h.has(`loi.${k}` as never) ? (h.raw(`loi.${k}` as never) as string) : hh("loi.loi_chung")]));

  return (
    <div className="wrap page portal">
      <LienKet className="crumb" href={hrefCong(locale, `/t/${org}/thu-thach/${clb.id}`)}>← {t("kq.veSoan")}</LienKet>
      <div className="page-head">
        <h1>{t("kq.title", { clb: clb.name })}</h1>
        <p className="lede">{t("kq.lede", { diem: thuThach.pass_mark })}</p>
        {thuThach.kind === "MEDIA" && <p><LienKet className="cham" href={hrefCong(locale, `/t/${org}/thu-thach/${clb.id}/cham`)}>{t("kq.denHangDoi")}</LienKet></p>}
      </div>
      {flash && "ok" in flash && t.has(`ok.${flash.ok}` as never) && <ThongBao loai="ok" tieuDe={tt(`ok.${flash.ok}`, flash.params)} />}
      {flash && "loi" in flash && <ThongBao loai="err" tieuDe={moTaLoiThuThach(hh, tt, flash.loi, coMa)} />}
      {!choCham && <ThongBao loai="info" tieuDe={t("kq.khoaGiaiDoan")} />}
      {thuThach.kind === "MEDIA" && !admin && dong.some((x) => x.student_code === null) && <ThongBao loai="info" tieuDe={t("kq.anDanh")} />}

      {phanTich?.grader_gap?.warning && <ThongBao loai="err" tieuDe={t("kq.canhBaoLech")} />}

      <section className="section" aria-labelledby="s-bang">
        <h2 id="s-bang">{t("kq.bang")}</h2>
        <p>{(["GRADED", "BELOW_PASS", "NOT_ATTEMPTED", "IN_PROGRESS", "PENDING"] as const).map((s) => `${t(`trangThai.${s}`)} ${dem(s)}`).join(", ")}</p>
        <div className="table-wrap">
          <table>
            <thead><tr><th>{t("kq.ma")}</th><th>{t("kq.ten")}</th><th>{t("kq.lop")}</th><th className="cot-so">{t("kq.diem")}</th><th>{t("kq.trangThai")}</th></tr></thead>
            <tbody>
              {dong.map((x, i) => (
                <tr key={x.membership_id ?? i}>
                  <td>{x.student_code ?? ""}</td><td>{x.full_name}</td><td>{x.class_name ?? ""}</td>
                  <td className="cot-so">{x.final_score ?? "–"}{x.source === "import" ? ` (${t("kq.nhapTay")})` : ""}</td>
                  <td>{t(`trangThai.${x.status}`)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted">{t("kq.ghiChuSoNhap")}</p>
      </section>

      <div className="hang-gap-ds ds-rong">
        {thuThach.kind === "QUIZ" && phanTich && (
          <HangGap nhom="kq" ten={t("kq.phanTich")} tinhTrang={canXem > 0 ? t("kq.canXemCau", { n: canXem }) : t("kq.soCauPt", { n: phanTich.items.length })}>
            <p className="muted">{t("kq.phanTichHint", { n: phanTich.min_n_flag, m: phanTich.min_n_discrimination })}</p>
            <div className="table-wrap">
              <table>
                <thead><tr><th>{t("kq.cau")}</th><th className="cot-so">{t("kq.soLuot")}</th><th className="cot-so">{t("kq.phanTramDung")}</th><th className="cot-so">{t("kq.doPhanBiet")}</th><th>{t("kq.co")}</th>{admin && <th />}</tr></thead>
                <tbody>
                  {phanTich.items.map((m) => (
                    <tr key={m.question_id}>
                      <td>{(m.stem ?? "").slice(0, 80)}{m.voided ? ` (${t("kq.daHuy")})` : ""}</td>
                      <td className="cot-so">{m.n_seen}</td>
                      <td className="cot-so">{m.pct_correct === null ? "–" : `${Math.round(m.pct_correct * 100)}%`}</td>
                      <td className="cot-so">{m.discrimination === null ? "–" : m.discrimination.toFixed(2)}</td>
                      <td>{m.flags.map((f) => t(`co.${f}`, { pt: phanTramChu(locale, f === "too_easy" ? 90 : 20) })).join("; ")}</td>
                      {admin && (
                        <td>
                          <details className="gy-mo">
                            <summary>{m.voided ? t("kq.khoiPhuc") : t("kq.boCau")}</summary>
                            <form action={huyCauAction} className="form-grid">
                              <input type="hidden" name="clubId" value={clb.id} /><input type="hidden" name="locale" value={locale} /><input type="hidden" name="org" value={org} />
                              <input type="hidden" name="questionId" value={m.question_id} /><input type="hidden" name="huy" value={m.voided ? "0" : "1"} />
                              <label className="visually-hidden" htmlFor={`ly-${m.question_id}`}>{t("kq.lyDo")}</label>
                              <input id={`ly-${m.question_id}`} name="lyDo" type="text" maxLength={500} placeholder={t("kq.lyDo")} />
                              <NutGui className="link-btn" disabled={!choCham}>{m.voided ? t("kq.khoiPhuc") : t("kq.huyCau")}</NutGui>
                            </form>
                          </details>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {admin && <p className="muted">{t("kq.huyHint")}</p>}
          </HangGap>
        )}

        {thuThach.kind === "MEDIA" && (
          <HangGap nhom="kq" ten={t("kq.chamMedia")} tinhTrang={phanTich?.grader_gap ? t("kq.conThieu", { n: phanTich.grader_gap.n_pending }) : undefined}>
            {phanTich?.grader_gap && <p>{t("kq.lechTb", { lech: phanTich.grader_gap.avg_gap ?? 0, cap: phanTich.grader_gap.n_pairs, cho: phanTich.grader_gap.n_pending })}</p>}
            <form action={phanCongChamAction}>
              <input type="hidden" name="clubId" value={clb.id} /><input type="hidden" name="locale" value={locale} /><input type="hidden" name="org" value={org} />
              <input type="hidden" name="challengeId" value={thuThach.id} />
              <NutGui className="btn btn-secondary" disabled={!choCham}>{t("kq.phanCong")}</NutGui>
            </form>
          </HangGap>
        )}

        {choCham && (
          <HangGap nhom="kq" ten={t("csv.title")}>
            <p className="muted">{t("csv.hint")}</p>
            <NhapCsv chu={chuCsv} termId={hocKy.id} moTaLoi={bangMa} />
          </HangGap>
        )}
      </div>
    </div>
  );
}
