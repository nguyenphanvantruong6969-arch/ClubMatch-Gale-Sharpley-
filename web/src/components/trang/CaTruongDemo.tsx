"use client";

import { useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import ChuHinh from "@/components/ChuHinh";
import { useTranslations } from "@/i18n/dich";
import { chayTruong, haiCach, SO_CHO, SO_CLB, SO_HS, taoTruong, themBan, viTriTheoVong } from "@/lib/demo/ca_truong";
import { BUOC, duongHat, keHoachVong, type Hat, type Hinh, type KeHoach } from "@/lib/demo/cat_roi";
import { lyDoCuoi } from "@/lib/demo/duong_di";
import { docPhieu, theoPhieu, type PhieuBan } from "@/lib/demo/phieu_ban";
import "./MoPhong.css";

/** Các hoạt cảnh của vòng đang chạy. `chu` dài đúng bằng cả vòng; `phu` là vòng khoanh, chấm «Bạn» và vệt, dựng lại khi chọn bạn khác. */
type DangRoi = { ke: KeHoach; chu: Animation; hat: Animation[]; phu: Animation[] };
const tatCa = (d: DangRoi) => [d.chu, ...d.hat, ...d.phu];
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
const hinhCua = (rong: boolean) => {
  // Màn rộng: mỗi câu lạc bộ rộng bốn chấm; màn hẹp: hai chấm, xếp cao hơn.
  const moiHang = rong ? 4 : 2;
  const ngang = SO_CLB * moiHang;
  const khe = (c: number) => c * (rong ? 6 : 3);
  const W = ngang * 10 + khe(SO_CLB - 1);
  const day = Math.ceil(SO_CHO / moiHang) * 10;
  const H = Math.ceil(SO_HS / ngang) * 10 + 24 + day;
  const cho = (c: number, o: number): [number, number] => [c * moiHang * 10 + khe(c) + (o % moiHang) * 10 + 5, H - Math.floor(o / moiHang) * 10 - 5];
  const nha = (i: number): [number, number] => [(i % ngang) * (W / ngang) + W / ngang / 2, Math.floor(i / ngang) * 10 + 5];
  return { moiHang, khe, W, day, H, cho, nha };
};
const dat = ([x, y]: readonly [number, number]) => `translate(${x}px, ${y}px)`;
/** Khung hình của một hạt cho Web Animations; `them` thêm thuộc tính cho từng điểm. */
const chuyen = (h: Hat, them?: (k: number) => Keyframe): Keyframe[] => h.diem.map((d, k) => ({ offset: d.t / h.keo, transform: dat([d.x, d.y]), ...them?.(k) }));
const veDuong = (diem: { x: number; y: number }[]) => "M" + diem.map((d) => `${d.x.toFixed(1)} ${d.y.toFixed(1)}`).join("L");
const useMedia = (q: string) => useSyncExternalStore(useMemo(() => theo(q), [q]), () => window.matchMedia(q).matches, () => false);

/** PX12, PX16: cả trường trong một lần. Tám trăm chấm, hai mươi câu lạc bộ; dữ liệu mô phỏng, kết quả do `runDemo` tính ngay trên máy người xem. */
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
  // Bật "giảm chuyển động" giữa chừng: tới thẳng kết quả.
  if (giam && chay) { setChay(false); setVong(cuoi); }
  if (phieu !== phieuCu) { setPhieuCu(phieu); setVong(0); setChay(false); setChon(ban); }
  const dangChay = chay && vong < cuoi;

  const g = useMemo(() => hinhCua(rong), [rong]);
  const { moiHang, khe, W, day, H } = g;
  const hinh = useMemo<Hinh>(() => ({ nha: g.nha, cho: (club, o) => g.cho(truong.clubs.findIndex((x) => x.id === club), o), mieng: g.H - g.day }), [g, truong]);
  // Tên câu lạc bộ dưới mỗi cột: màn rộng viết nghiêng, màn hẹp viết dọc.
  const nhan = rong ? 78 : 112;
  const xy = (i: number) => {
    const v = khung[vong][truong.students[i].id];
    return v ? hinh.cho(v.club, v.o) : hinh.nha(i);
  };

  const svg = useRef<SVGSVGElement>(null);
  const hatRef = useRef<Array<SVGCircleElement | null>>([]);
  const vongRef = useRef<SVGCircleElement>(null);
  const banRef = useRef<SVGGElement>(null);
  const vetRef = useRef<SVGPathElement>(null);
  const roiRef = useRef<DangRoi | null>(null);

  // PX16: một vòng cát rơi. React giữ vị trí đầu vòng cho tới khi hạt cuối cùng nằm yên, rồi mới sang vòng sau.
  useLayoutEffect(() => {
    if (!roiRef.current) {
      if (!dangChay || !svg.current) return;
      const ke = keHoachVong(vong + 1, truong.students, khung, kq.events, hinh, truong.students[chon].id);
      const chu = svg.current.animate([], { duration: ke.tong });
      chu.playbackRate = ke.tocDo;
      chu.onfinish = () => setVong(vong + 1);
      const hat = truong.students.flatMap((x, i) => {
        const h = ke.hat.get(x.id);
        const el = hatRef.current[i];
        if (!h || !el) return [];
        // Có chỗ thì đổi màu lúc chạm đáy; mất chỗ thì đổi ngay khi bật lên.
        const a = el.animate(chuyen(h, (k) => ({ fill: (h.vao ? k >= BUOC : k === 0 && khung[vong][x.id]) ? "var(--cham-xep)" : "var(--text-3)" })), { delay: h.tre, duration: h.keo, endDelay: ke.tong - h.tre - h.keo, fill: "both" });
        a.playbackRate = ke.tocDo;
        return [a];
      });
      roiRef.current = { ke, chu, hat, phu: [] };
    }
    const d = roiRef.current;
    d.phu.forEach((a) => a.cancel());
    const gan = (el: Element | null, i: number, khungHinh: (h: Hat) => Keyframe[]) => {
      const h = d.ke.hat.get(truong.students[i].id);
      if (!h || !el) return [];
      const a = el.animate(khungHinh(h), { delay: h.tre, duration: h.keo, endDelay: d.ke.tong - h.tre - h.keo, fill: "both" });
      a.playbackRate = d.ke.tocDo;
      a.currentTime = d.chu.currentTime;
      return [a];
    };
    // Vệt dài ra theo hạt: phần đã đi tính theo chiều dài thật của đường.
    const vet = (h: Hat): Keyframe[] => {
      let dai = 0;
      const di = h.diem.map((p, k) => (dai += k ? Math.hypot(p.x - h.diem[k - 1].x, p.y - h.diem[k - 1].y) : 0));
      return h.diem.map((p, k) => ({ offset: p.t / h.keo, strokeDashoffset: 1 - di[k] / dai }));
    };
    d.phu = [...gan(vongRef.current, chon, chuyen), ...gan(banRef.current, ban, chuyen), ...gan(vetRef.current, chon, vet)];
    for (const a of tatCa(d)) if (dangChay) a.play(); else a.pause();
  }, [dangChay, vong, khung, truong, kq, hinh, chon, ban]);
  // Sang vòng khác, đổi phiếu hoặc đổi cỡ màn hình: bỏ hoạt cảnh cũ, vị trí React vừa ghi là đúng.
  useLayoutEffect(() => () => { if (roiRef.current) tatCa(roiRef.current).forEach((a) => a.cancel()); roiRef.current = null; }, [vong, khung, hinh]);

  // Vệt của hạt đang theo dõi, mỗi vòng một đoạn; đoạn cuối là vòng đang chạy.
  const vetCu = useMemo(() => {
    const s = truong.students[chon];
    return khung.slice(1).map((k, v) => {
      const d = duongHat(chon, s.id, khung[v][s.id], k[s.id], kq.events.filter((e) => e.round === v + 1), hinh, 24);
      return d ? veDuong(d.diem) : "";
    });
  }, [truong, khung, kq, hinh, chon]);

  const xong = vong === cuoi;
  const s = truong.students[chon];
  const chua = Object.values(kq.choiceRank).filter((x) => x === null).length;
  const tenClb = (id: string, noi: { raw: (khoa: string) => unknown } = t) => (noi.raw("truong.clb") as string[])[truong.clubs.findIndex((c) => c.id === id)];
  const dangGiu = khung[vong][s.id]?.club ?? null;
  const loai = kq.events.flatMap((e) => (e.kind === "reject" && e.student === s.id && e.round <= vong ? [e] : []));
  // Lý do chỉ nói một lần, theo những bạn cuối cùng giữ chỗ, để không đổi giữa chừng.
  const lyDo = (club: string) => lyDoCuoi(truong.students, truong.students.filter((x) => kq.assignment[x.id] === club).map((x) => x.id), s.id, club);

  const cham = (e: React.MouseEvent<SVGSVGElement>) => {
    // Đo chỗ đang hiện trên màn hình, để bấm trúng cả hạt đang rơi.
    let gan = 0, d = Infinity;
    hatRef.current.forEach((el, i) => { if (!el) return; const r = el.getBoundingClientRect(); const k = (r.x + r.width / 2 - e.clientX) ** 2 + (r.y + r.height / 2 - e.clientY) ** 2; if (k < d) { d = k; gan = i; } });
    setChon(gan);
  };
  const vongHien = chay && !xong ? vong + 1 : vong;

  return (
    <div className="mp mp-truong" role="group" aria-label={t("truong.nhan")}>
      <p className="mp-loi" aria-live={dangChay ? "off" : "polite"}>
        {vongHien === 0 ? t.giu("truong.dau", { n: SO_HS, c: SO_CLB }) : xong ? t.giu("truong.xong", { b: (c) => <b>{c}</b>, doi: soSanh.nhanh.doi, khong: soSanh.clubmatch.doi }) : t.giu("truong.vong", { n: vongHien })}
      </p>
      <div className="mp-hang">
        <button type="button" className="btn btn-secondary" onClick={() => { if (dangChay) return setChay(false); if (giam) return setVong(xong ? 0 : cuoi); if (xong) setVong(0); setChay(true); }}>
          {t.giu(dangChay ? "truong.dung" : xong ? "truong.lai" : "truong.nut")}
        </button>
      </div>
      <svg ref={svg} viewBox={`0 0 ${W} ${H + nhan}`} style={{ aspectRatio: `${W} / ${H + nhan}` }} onClick={cham} aria-hidden="true">
        {truong.clubs.map((c, i) => <rect key={c.id} x={i * moiHang * 10 + khe(i)} y={H - day} width={moiHang * 10} height={day} data-chon={dangGiu === c.id || undefined} />)}
        {truong.clubs.map((c, i) => <ChuHinh key={c.id} transform={`translate(${i * moiHang * 10 + khe(i) + (rong ? 26 : 15.5)} ${H + (rong ? 14 : 8)}) rotate(${rong ? -40 : -90})`} textAnchor="end" data-chon={dangGiu === c.id || undefined} f={(l) => tenClb(c.id, t.o(l))} />)}
        {truong.students.map((x, i) => { return <circle key={x.id} ref={(el) => { hatRef.current[i] = el; }} r="3.4" data-co={khung[vong][x.id] ? "" : undefined} style={{ transform: dat(xy(i)) } as CSSProperties} />; })}
        {vetCu.slice(0, vong).map((d, v) => d && <path key={v} className="mp-vet" d={d} />)}
        {!xong && vetCu[vong] && <path key={`dang-${vong}`} ref={vetRef} className="mp-vet" data-dang="" pathLength={1} d={vetCu[vong]} />}
        <circle ref={vongRef} className="mp-vong" r="7" style={{ transform: dat(xy(chon)) } as CSSProperties} />
        {phieu && <g ref={banRef} className="mp-ban" style={{ transform: dat(xy(ban)) } as CSSProperties}><circle r="6" /><ChuHinh y="-12" textAnchor="middle" f={(l) => t.o(l)("hs.ban")} /></g>}
      </svg>
      <p className="mp-phu mp-chua">{t.giu(xong ? "truong.chuaCho" : "truong.cho", { chua })}</p>
      <div className="mp-hai-cach">
      <table className="mp-doi-chieu" data-cho={!xong || undefined}>
        <caption>{t.giu("truong.bang")}</caption>
        <thead><tr><td /><th scope="col">{t.giu("ss.cotNhanh")}</th><th scope="col">ClubMatch</th></tr></thead>
        <tbody>
          {(["doi", "oan", "dau"] as const).map((k) => (
            <tr key={k}><th scope="row">{t.giu(`truong.dong.${k}`)}</th><td className="num">{xong ? soSanh.nhanh[k] : "?"}</td><td className="num">{xong ? soSanh.clubmatch[k] : "?"}</td></tr>
          ))}
        </tbody>
      </table>
      <p className="mp-phu">{t.giu("truong.doiLai")}</p>
      </div>
      <div className="mp-tra-loi" aria-live="polite">
        <h3>{phieu && chon === ban ? t.ghep((t) => t(!dangGiu ? "truong.laBan" : xong ? "truong.laBanO" : "truong.laBanGiu", { club: dangGiu ? tenClb(dangGiu, t) : "" })) : dangGiu ? t.ghep((t) => t("truong.banO", { n: s.name, club: tenClb(dangGiu, t) })) : t.giu("truong.ban", { n: s.name })}</h3>
        <ol className="mp-lo-trinh">
            {s.prefs.map((p) => {
              const r = loai.find((x) => x.club === p.club);
              const tt = r ? "loai" : dangGiu === p.club ? (xong ? "duoc" : "giu") : xong ? "thua" : "chua";
              return (
                <li key={p.club} data-tt={tt}>
                  <span className="mp-clb">{t.ghep((t) => tenClb(p.club, t))}</span> <span className="mp-kq">{r && xong ? t.giu(`truong.vi.${lyDo(p.club)}`) : t.giu(`kq.${tt}`)}</span>
                </li>
              );
            })}
          </ol>
        <button type="button" className="link-btn" onClick={() => setChon((chon + 137) % SO_HS)}>{t.giu("truong.khac")}</button>
      </div>
    </div>
  );
}
