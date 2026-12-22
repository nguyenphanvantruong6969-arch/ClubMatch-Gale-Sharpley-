"use client";

import { useEffect, useMemo, useState, useSyncExternalStore, type CSSProperties } from "react";
import { useLocale, useTranslations } from "next-intl";
import { runDemo, type DemoStudent } from "@/lib/demo/engine";
import { dungKhung } from "@/lib/demo/khung";
import { SCENARIOS } from "@/lib/demo/scenarios";

/**
 * PX11: Gale–Shapley như một bảng ghế. Mỗi cột là một câu lạc bộ có đúng số chỗ; mỗi vòng có hai khung: xin chỗ, rồi xét.
 * Bấm một bạn để xem vì sao bạn đó được hay không được nhận. Mọi khung dựng từ sự kiện của `runDemo`, ở đây không ghép gì.
 * Tự chạy một lần khi hiện ra; `prefers-reduced-motion: reduce` thì không tự chạy và không trượt, nút bấm vẫn dùng được.
 */
const SC = SCENARIOS.find((s) => s.id === "co-ban") ?? SCENARIOS[0];
const KHUNG_MS = 2400;
/** Bạn được chọn sẵn: xin Robot trước mà không vào được, nên có lý do để đọc. */
const MAC_DINH = (SC.students.find((s) => s.name === "Giang") ?? SC.students[0]).id;

const QUERY = "(prefers-reduced-motion: reduce)";
function useReducedMotion(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(QUERY);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}

type TrangThai = "xin" | "giu" | "loai";

export default function GsMoPhong({ thay }: { thay: boolean }) {
  const t = useTranslations("px5");
  const td = useTranslations("demo");
  const locale = useLocale();
  const reduced = useReducedMotion();
  const { clubs, students } = SC;
  const khung = useMemo(() => dungKhung(runDemo(clubs, students).events, clubs, students), [clubs, students]);
  const cuoi = khung.length - 1;
  const [i, setI] = useState(0);
  const [chon, setChon] = useState(MAC_DINH);
  // null = chưa ai chạm: tự chạy một lần. Sau đó theo người dùng.
  const [chay, setChay] = useState<boolean | null>(null);
  const xong = i >= cuoi;
  const dangChay = !xong && (chay ?? (thay && !reduced));

  useEffect(() => {
    if (!dangChay) return;
    const id = window.setTimeout(() => setI((x) => Math.min(cuoi, x + 1)), KHUNG_MS);
    return () => window.clearTimeout(id);
  }, [dangChay, i, cuoi]);

  const den = (x: number) => { setChay(false); setI(Math.max(0, Math.min(cuoi, x))); };

  const sv = (id: string) => students.find((s) => s.id === id)!;
  const ten = (id: string) => sv(id).name;
  const clb = (id: string) => td(`clubs.${id}`);
  const ds = (x: string[]) => new Intl.ListFormat(locale, { type: "conjunction" }).format(x);
  const diem = (s: DemoStudent, club: string) => s.prefs.find((p) => p.club === club)?.score ?? null;
  const so = (s: DemoStudent, club: string) => {
    const d = diem(s, club);
    return d === null ? t("so", { n: s.lottery }) : t("diem", { n: d });
  };

  const k = khung[i];
  const viTri: Record<string, { cot: number; hang: number; ngoai: boolean; tt: TrangThai; club: string }> = {};
  clubs.forEach((c, cot) => {
    const o = k.cot[c.id];
    ([["giu", o.giu], ["xin", o.xin], ["loai", o.loai]] as const).reduce((hang, [tt, ids]) => {
      ids.forEach((id, j) => { viTri[id] = { cot, hang: hang + j, ngoai: hang + j >= c.capacity, tt, club: c.id }; });
      return hang + ids.length;
    }, 0);
  });
  const soHang = Math.max(...khung.flatMap((x) => clubs.map((c) => { const o = x.cot[c.id]; return o.giu.length + o.xin.length + o.loai.length; })));

  const keChuyen = (n: number): string => {
    const x = khung[n];
    if (x.pha === "xin") return x.round === 1 ? t("ke.dau") : t("ke.xin", { so: clubs.flatMap((c) => x.cot[c.id].xin).length, ds: ds(clubs.flatMap((c) => x.cot[c.id].xin).map(ten)) });
    if (x.tuChoi.length === 0) return t("ke.xong");
    return clubs.flatMap((c) => {
      const y = x.tuChoi.filter((r) => r.club === c.id);
      if (y.length === 0) return [];
      return [t(y.some((r) => r.bumped) ? "ke.mat" : "ke.het", { club: clb(c.id), n: c.capacity, so: y.length, ds: ds(y.map((r) => ten(r.student))) })];
    }).join(" ");
  };

  const bo = khung.slice(0, i + 1).flatMap((x) => x.tuChoi).filter((r) => r.student === chon);
  const s = sv(chon);

  return (
    <div className="gs" role="group" aria-label={t("stageLabel")}>
      <h2 className="visually-hidden">{t("stageLabel")}</h2>
      <div className="gs-dau">
        <p className="gs-vong num">{t("round", { n: k.round })}</p>
        <p className="gs-ke" aria-live={dangChay ? "off" : "polite"} aria-atomic="true">{keChuyen(i)}</p>
      </div>

      <div className="gs-san" style={{ "--cot": clubs.length, "--hang": soHang } as CSSProperties}>
        {clubs.map((c, cot) => (
          <div key={c.id} className="gs-clb" style={{ "--c": cot, "--cho": c.capacity } as CSSProperties}>
            <h3>{clb(c.id)}</h3>
            <p>{t(c.selective ? "xetDiem" : "xetSo", { n: c.capacity })}</p>
            <div className="gs-ghe" aria-hidden="true">
              {Array.from({ length: c.capacity }, (_, j) => <span key={j} />)}
            </div>
            <p className="gs-het" data-hien={k.cot[c.id].giu.length >= c.capacity || undefined} aria-hidden="true">{t("hetCho")}</p>
          </div>
        ))}
        <ul className="gs-hs">
          {students.map((x) => {
            const v = viTri[x.id];
            if (!v) return null;
            return (
              <li key={x.id} style={{ "--c": v.cot, "--h": v.hang, "--n": v.ngoai ? 1 : 0 } as CSSProperties}>
                <button type="button" data-tt={v.tt} aria-pressed={x.id === chon} onClick={() => { setChay(false); setChon(x.id); }}
                  aria-label={t("nut", { ten: x.name, club: clb(v.club), tt: t(`tt.${v.tt}`), so: so(x, v.club) })}>
                  <span>{x.name}</span>
                  <span className={diem(x, v.club) === null ? "gs-so num is-boc" : "gs-so num"}>{diem(x, v.club) ?? x.lottery}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="gs-dk" role="group" aria-label={td("controls.label")}>
        <button type="button" className="btn btn-secondary gs-chay" onClick={() => { if (xong) setI(0); setChay(!dangChay); }}>
          {dangChay ? t("dung") : xong ? t("xemLai") : t("chay")}
        </button>
        <button type="button" className="btn btn-secondary gs-mui" onClick={() => den(i - 1)} aria-disabled={i === 0} aria-label={td("controls.back")}>
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4.5L7 10l5.5 5.5" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
        </button>
        <input type="range" min={0} max={cuoi} value={i} onChange={(e) => den(Number(e.target.value))} aria-label={t("thanh")} aria-valuetext={t("round", { n: k.round })} />
        <button type="button" className="btn btn-secondary gs-mui" onClick={() => den(i + 1)} aria-disabled={xong} aria-label={td("controls.step")}>
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M7.5 4.5L13 10l-5.5 5.5" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
        </button>
      </div>

      <div className="gs-hoi">
        <h3>{t(xong ? "hoi" : "theo", { ten: s.name })}</h3>
        <ol aria-live={dangChay ? "off" : "polite"}>
          {s.prefs.map((p) => {
            const r = bo.find((x) => x.club === p.club);
            const v = viTri[chon];
            const day = !r && v?.club === p.club;
            const tt = r ? "loai" : day ? (xong ? "duoc" : v.tt) : xong ? "thua" : "chua";
            return (
              <li key={p.club} data-tt={tt}>
                <span className="gs-clb-ten">{clb(p.club)}</span> <span className="gs-kq">{t(`kq.${tt}`)}</span>
                {r && (
                  <p>{t(r.reason === "score" ? "vi.diem" : "vi.so", {
                    n: r.giu.length,
                    ds: ds(r.giu.map((id) => `${ten(id)} (${so(sv(id), p.club)})`)),
                    ten: s.name,
                    so: so(s, p.club),
                  })}</p>
                )}
              </li>
            );
          })}
        </ol>
        <p className="gs-goi-y">{t("goiY")}</p>
      </div>

      <p className="gs-mau"><strong>{t("label")}</strong> {t("labelNote")}</p>
    </div>
  );
}
