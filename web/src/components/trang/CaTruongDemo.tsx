"use client";

import { useEffect, useMemo, useState, useSyncExternalStore, type CSSProperties } from "react";
import { useTranslations } from "next-intl";
import { chayTruong, SO_CHO, SO_CLB, SO_HS, taoTruong, viTriTheoVong } from "@/lib/demo/ca_truong";
import { lyDoCuoi } from "@/lib/demo/duong_di";
import "./MoPhong.css";

const NHIP_MS = 420;
const theo = (q: string) => (cb: () => void) => { const m = window.matchMedia(q); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); };
const RONG = "(min-width: 48rem)";
const GIAM = "(prefers-reduced-motion: reduce)";
const useMedia = (q: string) => useSyncExternalStore(useMemo(() => theo(q), [q]), () => window.matchMedia(q).matches, () => false);

/** PX12: cả trường trong một lần. Tám trăm chấm, hai mươi câu lạc bộ; dữ liệu mô phỏng, kết quả do `runDemo` tính ngay trên máy người xem. */
export default function CaTruongDemo() {
  const t = useTranslations("px5");
  const rong = useMedia(RONG);
  const giam = useMedia(GIAM);
  const { truong, kq, khung } = useMemo(() => { const x = taoTruong(); const r = chayTruong(x); return { truong: x, kq: r, khung: viTriTheoVong(x.clubs, x.students, r) }; }, []);
  const cuoi = khung.length - 1;
  const [vong, setVong] = useState(0);
  const [chay, setChay] = useState(false);
  // Mở sẵn một bạn vào nguyện vọng thứ ba, để có lý do mà đọc.
  const [chon, setChon] = useState(() => Math.max(0, truong.students.findIndex((x) => kq.choiceRank[x.id] === 3)));
  const dangChay = chay && vong < cuoi;

  useEffect(() => {
    if (!dangChay) return;
    const id = window.setTimeout(() => setVong((v) => v + 1), NHIP_MS);
    return () => window.clearTimeout(id);
  }, [dangChay, vong]);

  // Màn rộng: mỗi câu lạc bộ rộng bốn chấm; màn hẹp: hai chấm, xếp cao hơn.
  const moiHang = rong ? 4 : 2;
  const ngang = SO_CLB * moiHang;
  const khe = (c: number) => c * (rong ? 6 : 3);
  const W = ngang * 10 + khe(SO_CLB - 1);
  const cao = Math.ceil(SO_HS / ngang) * 10;
  const day = Math.ceil(SO_CHO / moiHang) * 10;
  const H = cao + 24 + day;
  const xy = (i: number): [number, number] => {
    const v = khung[vong][truong.students[i].id];
    if (!v) return [(i % ngang) * (W / ngang) + W / ngang / 2, Math.floor(i / ngang) * 10 + 5];
    const c = truong.clubs.findIndex((x) => x.id === v.club);
    return [c * moiHang * 10 + khe(c) + (v.o % moiHang) * 10 + 5, H - Math.floor(v.o / moiHang) * 10 - 5];
  };

  const xong = vong === cuoi;
  const s = truong.students[chon];
  const dau = Object.values(kq.choiceRank).filter((x) => x === 1).length;
  const chua = Object.values(kq.choiceRank).filter((x) => x === null).length;
  const ten = t.raw("truong.clb") as string[];
  const tenClb = (id: string) => ten[truong.clubs.findIndex((c) => c.id === id)];
  const dangGiu = khung[vong][s.id]?.club ?? null;
  const loai = kq.events.flatMap((e) => (e.kind === "reject" && e.student === s.id && e.round <= vong ? [e] : []));
  // Đang chạy: lý do của vòng đó. Xếp xong: so với những bạn cuối cùng giữ chỗ.
  const lyDo = (club: string, luc: "score" | "lottery") => (xong ? lyDoCuoi(truong.students, truong.students.filter((x) => kq.assignment[x.id] === club).map((x) => x.id), s.id, club) : luc);

  const cham = (e: React.MouseEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const py = ((e.clientY - r.top) / r.height) * H;
    let gan = 0, d = Infinity;
    for (let i = 0; i < SO_HS; i++) { const [x, y] = xy(i); const k = (x - px) ** 2 + (y - py) ** 2; if (k < d) { d = k; gan = i; } }
    setChon(gan);
  };
  const [cx, cy] = xy(chon);

  return (
    <div className="mp mp-truong" role="group" aria-label={t("truong.nhan")}>
      <p className="mp-loi" aria-live={dangChay ? "off" : "polite"}>
        {vong === 0 ? t("truong.dau", { n: SO_HS, c: SO_CLB }) : xong ? t("truong.xong", { n: cuoi, dau, chua }) : t("truong.vong", { n: vong })}
      </p>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ aspectRatio: `${W} / ${H}` }} onClick={cham} aria-hidden="true">
        {truong.clubs.map((c, i) => <rect key={c.id} x={i * moiHang * 10 + khe(i)} y={H - day} width={moiHang * 10} height={day} data-chon={dangGiu === c.id || undefined} />)}
        {truong.students.map((x, i) => { const [a, b] = xy(i); return <circle key={x.id} r="3.4" data-co={khung[vong][x.id] ? "" : undefined} style={{ transform: `translate(${a}px, ${b}px)` } as CSSProperties} />; })}
        <circle className="mp-vong" r="7" style={{ transform: `translate(${cx}px, ${cy}px)` } as CSSProperties} />
      </svg>
      <div className="mp-hang">
        <button type="button" className="btn btn-secondary" onClick={() => { if (dangChay) return setChay(false); if (giam) return setVong(xong ? 0 : cuoi); if (xong) setVong(0); setChay(true); }}>
          {t(dangChay ? "truong.dung" : xong ? "truong.lai" : "truong.nut")}
        </button>
        <button type="button" className="btn btn-secondary" onClick={() => setChon((chon + 137) % SO_HS)}>{t("truong.khac")}</button>
      </div>
      <div className="mp-tra-loi" aria-live="polite">
        <h3>{dangGiu ? t("truong.banO", { n: s.name, club: tenClb(dangGiu) }) : t("truong.ban", { n: s.name })}</h3>
        <p className="mp-phu">{t("truong.cho")}</p>
        <ol className="mp-lo-trinh">
            {s.prefs.map((p) => {
              const r = loai.find((x) => x.club === p.club);
              const tt = r ? "loai" : dangGiu === p.club ? (xong ? "duoc" : "giu") : xong ? "thua" : "chua";
              return (
                <li key={p.club} data-tt={tt}>
                  <span className="mp-clb">{tenClb(p.club)}</span> <span className="mp-kq">{r ? t(`truong.vi.${lyDo(p.club, r.reason)}`) : t(`kq.${tt}`)}</span>
                </li>
              );
            })}
          </ol>
      </div>
      <p className="mp-mau"><strong>{t("truong.moPhong")}</strong> {t("truong.mau")}</p>
    </div>
  );
}
