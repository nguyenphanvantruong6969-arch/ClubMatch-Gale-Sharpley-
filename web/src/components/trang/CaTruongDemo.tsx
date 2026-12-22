"use client";

import { useEffect, useMemo, useState, useSyncExternalStore, type CSSProperties } from "react";
import { useTranslations } from "next-intl";
import { chayTruong, haiCach, SO_CHO, SO_CLB, SO_HS, taoTruong, themBan, viTriTheoVong } from "@/lib/demo/ca_truong";
import { lyDoCuoi } from "@/lib/demo/duong_di";
import { docPhieu, theoPhieu, type PhieuBan } from "@/lib/demo/phieu_ban";
import "./MoPhong.css";

const NHIP_MS = 420;
const dung = (phieu: PhieuBan | null) => {
  const goc = taoTruong();
  const r0 = chayTruong(goc);
  // Mở sẵn một bạn vào nguyện vọng thứ ba, để có lý do mà đọc. Người xem đã nộp phiếu thì thế vào đúng chấm đó.
  const ban = Math.max(0, goc.students.findIndex((x) => r0.choiceRank[x.id] === 3));
  const truong = phieu ? themBan(goc, ban, phieu) : goc;
  const kq = phieu ? chayTruong(truong) : r0;
  return { truong, kq, ban, soSanh: haiCach(truong, kq), khung: viTriTheoVong(truong.clubs, truong.students, kq) };
};
const theo = (q: string) => (cb: () => void) => { const m = window.matchMedia(q); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); };
const RONG = "(min-width: 48rem)";
const GIAM = "(prefers-reduced-motion: reduce)";
const useMedia = (q: string) => useSyncExternalStore(useMemo(() => theo(q), [q]), () => window.matchMedia(q).matches, () => false);

/** PX12: cả trường trong một lần. Tám trăm chấm, hai mươi câu lạc bộ; dữ liệu mô phỏng, kết quả do `runDemo` tính ngay trên máy người xem. */
export default function CaTruongDemo() {
  const t = useTranslations("px5");
  const rong = useMedia(RONG);
  const giam = useMedia(GIAM);
  const phieu = useSyncExternalStore(theoPhieu, docPhieu, () => null);
  const { truong, kq, ban, soSanh, khung } = useMemo(() => dung(phieu), [phieu]);
  const cuoi = khung.length - 1;
  const [vong, setVong] = useState(0);
  const [chay, setChay] = useState(false);
  const [chon, setChon] = useState(ban);
  // Phiếu mới: xếp lại từ đầu và chọn sẵn chấm của người xem.
  const [phieuCu, setPhieuCu] = useState(phieu);
  if (phieu !== phieuCu) { setPhieuCu(phieu); setVong(0); setChay(false); setChon(ban); }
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
  // Tên câu lạc bộ dưới mỗi cột: màn rộng viết nghiêng, màn hẹp viết dọc.
  const nhan = rong ? 78 : 112;
  const xy = (i: number): [number, number] => {
    const v = khung[vong][truong.students[i].id];
    if (!v) return [(i % ngang) * (W / ngang) + W / ngang / 2, Math.floor(i / ngang) * 10 + 5];
    const c = truong.clubs.findIndex((x) => x.id === v.club);
    return [c * moiHang * 10 + khe(c) + (v.o % moiHang) * 10 + 5, H - Math.floor(v.o / moiHang) * 10 - 5];
  };

  const xong = vong === cuoi;
  const s = truong.students[chon];
  const chua = Object.values(kq.choiceRank).filter((x) => x === null).length;
  const ten = t.raw("truong.clb") as string[];
  const tenClb = (id: string) => ten[truong.clubs.findIndex((c) => c.id === id)];
  const dangGiu = khung[vong][s.id]?.club ?? null;
  const loai = kq.events.flatMap((e) => (e.kind === "reject" && e.student === s.id && e.round <= vong ? [e] : []));
  // Lý do chỉ nói một lần, theo những bạn cuối cùng giữ chỗ, để không đổi giữa chừng.
  const lyDo = (club: string) => lyDoCuoi(truong.students, truong.students.filter((x) => kq.assignment[x.id] === club).map((x) => x.id), s.id, club);

  const cham = (e: React.MouseEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const py = ((e.clientY - r.top) / r.height) * (H + nhan);
    let gan = 0, d = Infinity;
    for (let i = 0; i < SO_HS; i++) { const [x, y] = xy(i); const k = (x - px) ** 2 + (y - py) ** 2; if (k < d) { d = k; gan = i; } }
    setChon(gan);
  };
  const [cx, cy] = xy(chon);

  return (
    <div className="mp mp-truong" role="group" aria-label={t("truong.nhan")}>
      <p className="mp-loi" aria-live={dangChay ? "off" : "polite"}>
        {vong === 0 ? t("truong.dau", { n: SO_HS, c: SO_CLB }) : xong ? t.rich("truong.xong", { b: (c) => <b>{c}</b>, doi: soSanh.nhanh.doi, khong: soSanh.clubmatch.doi }) : t("truong.vong", { n: vong })}
      </p>
      <div className="mp-hang">
        <button type="button" className="btn btn-line" onClick={() => { if (dangChay) return setChay(false); if (giam) return setVong(xong ? 0 : cuoi); if (xong) setVong(0); setChay(true); }}>
          {t(dangChay ? "truong.dung" : xong ? "truong.lai" : "truong.nut")}
        </button>
      </div>
      <svg viewBox={`0 0 ${W} ${H + nhan}`} style={{ aspectRatio: `${W} / ${H + nhan}` }} onClick={cham} aria-hidden="true">
        {truong.clubs.map((c, i) => <rect key={c.id} x={i * moiHang * 10 + khe(i)} y={H - day} width={moiHang * 10} height={day} data-chon={dangGiu === c.id || undefined} />)}
        {truong.clubs.map((c, i) => <text key={c.id} transform={`translate(${i * moiHang * 10 + khe(i) + (rong ? 26 : 15.5)} ${H + (rong ? 14 : 8)}) rotate(${rong ? -40 : -90})`} textAnchor="end" data-chon={dangGiu === c.id || undefined}>{tenClb(c.id)}</text>)}
        {truong.students.map((x, i) => { const [a, b] = xy(i); return <circle key={x.id} r="3.4" data-co={khung[vong][x.id] ? "" : undefined} style={{ transform: `translate(${a}px, ${b}px)` } as CSSProperties} />; })}
        <circle className="mp-vong" r="7" style={{ transform: `translate(${cx}px, ${cy}px)` } as CSSProperties} />
        {phieu && <g className="mp-ban" style={{ transform: `translate(${xy(ban)[0]}px, ${xy(ban)[1]}px)` } as CSSProperties}><circle r="5" /><text y="-12" textAnchor="middle">{t("hs.ban")}</text></g>}
      </svg>
      <p className="mp-phu mp-chua">{t(xong ? "truong.chuaCho" : "truong.cho", { chua })}</p>
      <div className="mp-hai-cach">
      <table className="mp-doi-chieu" data-cho={!xong || undefined}>
        <caption>{t("truong.bang")}</caption>
        <thead><tr><td /><th scope="col">{t("ss.nhanh")}</th><th scope="col">ClubMatch</th></tr></thead>
        <tbody>
          {(["doi", "oan", "dau"] as const).map((k) => (
            <tr key={k}><th scope="row">{t(`truong.dong.${k}`)}</th><td className="num">{xong ? soSanh.nhanh[k] : "?"}</td><td className="num">{xong ? soSanh.clubmatch[k] : "?"}</td></tr>
          ))}
        </tbody>
      </table>
      <p className="mp-phu">{t("truong.doiLai")}</p>
      </div>
      <div className="mp-tra-loi" aria-live="polite">
        <h3>{phieu && chon === ban ? t(!dangGiu ? "truong.laBan" : xong ? "truong.laBanO" : "truong.laBanGiu", { club: dangGiu ? tenClb(dangGiu) : "" }) : dangGiu ? t("truong.banO", { n: s.name, club: tenClb(dangGiu) }) : t("truong.ban", { n: s.name })}</h3>
        <ol className="mp-lo-trinh">
            {s.prefs.map((p) => {
              const r = loai.find((x) => x.club === p.club);
              const tt = r ? "loai" : dangGiu === p.club ? (xong ? "duoc" : "giu") : xong ? "thua" : "chua";
              return (
                <li key={p.club} data-tt={tt}>
                  <span className="mp-clb">{tenClb(p.club)}</span> <span className="mp-kq">{r && xong ? t(`truong.vi.${lyDo(p.club)}`) : t(`kq.${tt}`)}</span>
                </li>
              );
            })}
          </ol>
        <button type="button" className="btn btn-secondary mp-nut" onClick={() => setChon((chon + 137) % SO_HS)}>{t("truong.khac")}</button>
      </div>
      <p className="mp-mau"><strong>{t("truong.moPhong")}</strong> {t("truong.phieuBan")}</p>
    </div>
  );
}
