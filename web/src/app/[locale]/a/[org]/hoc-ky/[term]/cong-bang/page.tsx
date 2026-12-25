import { ngayGio } from "@/i18n/ngay_gio";
import LienKet from "@/components/LienKet";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
import HangGap from "@/components/cong_cu_clb/HangGap";
import ThongBao from "@/components/hoc_ky/ThongBao";
import TrangCan from "@/components/hoc_ky/TrangCan";
import { layPhien } from "@/lib/auth/phien";
import { docHocKy, docOrg } from "@/lib/hoc_ky/du_lieu";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { docCongBang, lanTuUrl, NGUONG_LOP, nvSau, phanTramChu, tiLe, type DemNhom } from "@/lib/phan_bo/cong_bang";
import { hrefCong, SLUG, UUID } from "@/lib/portal/dieu_huong";
import { chanChuaDongY } from "@/lib/dong_y/chan";
import type { Locale } from "@/i18n/config";

export const dynamic = "force-dynamic";

type Lan = { id: string; created_at: string; chosen_at: string | null };

/**
 * D1: bảng công bằng. Bao nhiêu em vào nguyện vọng 1, bao nhiêu kết quả có bốc thăm chạm tới, chia theo hạng nguyện vọng,
 * theo buổi, theo lớp. Mặc định là lần xếp đã chọn (số thật); chọn một lần xếp thử thì trang ghi rõ là số mô phỏng.
 */
export default async function Page({ params, searchParams }: {
  params: Promise<{ org: string; term: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { org, term } = await params;
  const locale = await getLocale();
  await chanChuaDongY(locale as Locale); // PX29: chưa đồng ý thì không đọc và không gửi dữ liệu
  const t = await getTranslations({ locale, namespace: "hocKy" });
  const coMa = (k: string) => t.has(k as never);
  const khong = <TrangCan tieuDe={t.giu("khongTimThay.title")} noiDung={t.giu("khongTimThay.body")} />;
  if (!SLUG.test(org) || !UUID.test(term)) return khong;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={t.giu(`${p.loi}.title`)} noiDung={t.giu(`${p.loi}.body`)} />;
  const [o, h] = await Promise.all([docOrg(p.rest, org), docHocKy(p.rest, term)]);
  if (!o.ok || !o.data || !h.ok || !h.data || h.data.org_id !== o.data.id) return khong;
  const lanChon = lanTuUrl((await searchParams).lan, UUID);
  const [kq, lan] = await Promise.all([
    docCongBang(p.rest, term, lanChon),
    p.rest.select<Lan>("allocation_run", `term_id=eq.${term}&vong=eq.1&select=id,created_at,chosen_at&order=created_at.desc&limit=10`),
  ]);
  const runs = lan.ok ? lan.data ?? [] : [];
  const fmt = ngayGio(locale, { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
  const veXep = hrefCong(locale, `/a/${org}/hoc-ky/${term}/phan-bo`);
  const goc = hrefCong(locale, `/a/${org}/hoc-ky/${term}/cong-bang`);
  const ptChu = (n: number, tong: number, l = locale) => t("congBang.phanTram", { n, pt: phanTramChu(l, tiLe(n, tong)) });
  const pt = (n: number, tong: number) => t.ghep((_, l) => ptChu(n, tong, l));

  const dangXemLan = kq.ok ? runs.find((r) => r.id === kq.data?.run.id) : undefined;
  const dsLan = (
    <nav aria-label={t("congBang.chonLan")}>
      <ul className="notice-list">
        {runs.map((r) => {
          const dangXem = kq.ok && kq.data?.run.id === r.id;
          const href = r.chosen_at ? goc : `${goc}?lan=${r.id}`;
          return (
            <li key={r.id} className="notice-item">
              <span className="notice-text">
                {dangXem ? <strong aria-current="page">{fmt.giu(r.created_at)}</strong> : <LienKet href={href}>{fmt.giu(r.created_at)}</LienKet>}
                {" "}<span className={r.chosen_at ? "chip chip-ok" : "chip"}>{r.chosen_at ? t.giu("congBang.daChon") : t.giu("congBang.lanThu")}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </nav>
  );
  const chonLan = runs.length > 0 && (
    <div className="hang-gap-ds" style={{ maxInlineSize: "none" }}>
      <HangGap nhom="cb" ten={t.giu("congBang.chonLan")} tinhTrang={dangXemLan ? t.ghep((t, l) => `${fmt(dangXemLan.created_at, l)}, ${dangXemLan.chosen_at ? t("congBang.daChon") : t("congBang.lanThu")}`) : undefined}>
        {dsLan}
      </HangGap>
    </div>
  );

  if (!kq.ok || !kq.data) {
    const loi = kq.errors[0];
    return (
      <div className="wrap page portal">
        <LienKet className="crumb" href={veXep}>← {h.data.name}</LienKet>
        <div className="page-head">
          <h1>{t.giu("congBang.tieuDe")}</h1>
        </div>
        <ThongBao loai="info" tieuDe={loi?.code === "chua_chon_lan_xep" ? t.giu("congBang.chuaChon") : t.ghep((tt) => moTaLoi(tt as never, loi, coMa))} />
        {runs.length > 0 && (
          <section className="section" aria-labelledby="cb-chon">
            <h2 id="cb-chon">{t.giu("congBang.chonLan")}</h2>
            {dsLan}
          </section>
        )}
      </div>
    );
  }
  const d = kq.data;
  const tong = d.tong;
  const cot = (x: DemNhom) => (
    <>
      <td className="cot-so">{pt(x.nv1, x.n)}</td>
      <td className="cot-so">{pt(nvSau(x), x.n)}</td>
      <td className="cot-so">{pt(x.tu_do, x.n)}</td>
      <td className="cot-so">{x.chua_co}</td>
      <td className="cot-so">{pt(x.cham_boc_tham, x.n)}</td>
    </>
  );
  const dauCot = (dau: React.ReactNode) => (
    <thead>
      <tr>
        <th scope="col">{dau}</th><th scope="col" className="cot-so">{t.giu("congBang.cot.n")}</th><th scope="col" className="cot-so">{t.giu("congBang.cot.nv1")}</th>
        <th scope="col" className="cot-so">{t.giu("congBang.cot.nvSau")}</th><th scope="col" className="cot-so">{t.giu("congBang.cot.tuDo")}</th>
        <th scope="col" className="cot-so">{t.giu("congBang.cot.chuaCo")}</th><th scope="col" className="cot-so">{t.giu("congBang.cot.bocTham")}</th>
      </tr>
    </thead>
  );
  return (
    <div className="wrap page portal">
      <LienKet className="crumb" href={veXep}>← {h.data.name}</LienKet>
      <div className="page-head">
        <h1>{t.giu("congBang.tieuDe")}</h1>
      </div>
      {d.run.chosen
        ? <ThongBao loai="info" tieuDe={t.ghep((t, l) => t("congBang.soThat", { luc: fmt(d.run.created_at, l) }))} />
        : <ThongBao loai="info" tieuDe={t.ghep((t, l) => t("congBang.moPhong", { luc: fmt(d.run.created_at, l) }))} />}
      {chonLan}

      <div className="gy-hai-cot">
      <section className="section" aria-labelledby="cb-tong">
        <h2 id="cb-tong">{t.giu("congBang.tongQuan")}</h2>
        <p className="muted">{t.giu("congBang.donVi", { n: tong.n, em: tong.so_em })}</p>
        <ul className="notice-list">
          <li className="notice-item"><span className="notice-text">{t.ghep((t, l) => t("congBang.tong.nv1", { v: ptChu(tong.nv1, tong.n, l) }))}</span></li>
          <li className="notice-item"><span className="notice-text">{t.ghep((t, l) => t("congBang.tong.nvSau", { v: ptChu(nvSau(tong), tong.n, l) }))}</span></li>
          <li className="notice-item"><span className="notice-text">{t.ghep((t, l) => t("congBang.tong.tuDo", { v: ptChu(tong.tu_do, tong.n, l) }))}</span></li>
          <li className="notice-item"><span className="notice-text">{t.giu("congBang.tong.chuaCo", { n: tong.chua_co })}</span></li>
          <li className="notice-item"><span className="notice-text">{t.ghep((t, l) => t("congBang.tong.bocTham", { v: ptChu(tong.cham_boc_tham, tong.n, l) }))}</span></li>
          <li className="notice-item"><span className="notice-text">{t.ghep((t, l) => t("congBang.tong.nhoBocTham", { v: ptChu(tong.vao_nho_boc_tham, tong.n, l) }))}</span></li>
        </ul>
        <p className="hint">{t.giu("congBang.giaiThichBocTham")}</p>
      </section>

      {d.theo_hang.length > 0 && (
        <section className="section" aria-labelledby="cb-hang">
          <h2 id="cb-hang">{t.giu("congBang.theoHang")}</h2>
          <div className="table-wrap" tabIndex={0}>
            <table className="progress-table">
              <caption className="visually-hidden">{t.giu("congBang.theoHang")}</caption>
              <thead><tr><th scope="col">{t.giu("congBang.cot.hang")}</th><th scope="col" className="cot-so">{t.giu("congBang.cot.n")}</th></tr></thead>
              <tbody>
                {d.theo_hang.map((r) => (
                  <tr key={r.rank}><th scope="row">{t.giu("congBang.nguyenVong", { n: r.rank })}</th><td className="cot-so">{pt(r.n, tong.n)}</td></tr>
                ))}
                {tong.tu_do > 0 && <tr><th scope="row">{t.giu("congBang.cot.tuDo")}</th><td className="cot-so">{pt(tong.tu_do, tong.n)}</td></tr>}
                {tong.chua_co > 0 && <tr><th scope="row">{t.giu("congBang.cot.chuaCo")}</th><td className="cot-so">{pt(tong.chua_co, tong.n)}</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      )}
      </div>

      {d.theo_buoi.length > 0 && (
        <section className="section" aria-labelledby="cb-buoi">
          <h2 id="cb-buoi">{t.giu("congBang.theoBuoi")}</h2>
          <div className="table-wrap" tabIndex={0}>
            <table className="progress-table">
              <caption className="visually-hidden">{t.giu("congBang.theoBuoi")}</caption>
              {dauCot(t.giu("congBang.cot.buoi"))}
              <tbody>
                {d.theo_buoi.map((b) => <tr key={b.label}><th scope="row">{b.label}</th><td className="cot-so">{b.n}</td>{cot(b)}</tr>)}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {d.theo_lop.length > 0 && (
        <section className="section" aria-labelledby="cb-lop">
          <h2 id="cb-lop">{t.giu("congBang.theoLop")}</h2>
          <p className="muted">{t.giu("congBang.lopNho", { n: NGUONG_LOP })}</p>
          <div className="table-wrap" tabIndex={0}>
            <table className="progress-table">
              <caption className="visually-hidden">{t.giu("congBang.theoLop")}</caption>
              {dauCot(t.giu("congBang.cot.lop"))}
              <tbody>
                {d.theo_lop.map((l) => (
                  <tr key={l.lop || "-"}>
                    <th scope="row">{l.lop || t.giu("congBang.khongLop")}</th>
                    <td className="cot-so">{l.n}</td>
                    {l.an ? <td colSpan={5} className="muted">{t.giu("congBang.an")}</td> : cot(l)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
