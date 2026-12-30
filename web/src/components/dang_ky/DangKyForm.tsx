"use client";
import VachTab from "@/components/VachTab";
import { useRouter } from "next/navigation";
import { useTranslations } from "@/i18n/dich";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { luuDangKy } from "@/app/[locale]/s/[org]/actions";
import { nhacVangTuyenChon, type Loai, type Medal, type TrangThaiNgay } from "@/lib/hoc_ky/huy_chuong";
import {
  CHU_KY_DEM_CHO_GIAY, TOI_DA_NGUYEN_VONG, THU_TU_HUY_CHUONG, boKhoiDanhSach, capNhatThuTu, clbNhanHuyChuong,
  datHuyChuongVaoO, dichChuyen, dua, giuHuyChuong, khoaPhieu, kiemTraNop, mucCho, nhuongCho, themVaoDanhSach, thanhPayload,
  viTriKeo, type ClbDangKy, type KhungDong, type NgayDangKy, type Phieu,
} from "@/lib/hoc_ky/phieu_dang_ky";
import type { Loi } from "@/lib/db/rest";
import Button from "@/components/ui/Button";
import VachBuoc from "@/components/ui/VachBuoc";
import ChiTietClb from "./ChiTietClb";
import TrangThai from "@/components/ui/TrangThai";
import HanDangKy from "./HanDangKy";
import { ghiSuKien } from "@/lib/phan_tich/su_kien";
import { Link } from "@/i18n/navigation";
import { ngayGioVn } from "@/lib/dang_ky/chi_tiet";
import { buoiCanDuPhong } from "@/lib/dang_ky/goi_y";
import { khoangHoiTiep, phanLoaiTraLoi } from "@/lib/dang_ky/hoi_cho";
import { useCanhRoiTrang } from "@/lib/portal/canh_roi_trang";

type Cho = Record<string, { chosen: number; capacity: number | null }>;
/** LG11: hai bước (chọn, xếp) rồi nộp; "xem" là phiếu đã nộp, không phải một bước. `toi` = buổi cần nhìn tới (nút "Sửa buổi này"). */
type Buoc = { kieu: "chon" | "xep" | "xem"; toi?: string };
const THU_TU_BUOC = ["chon", "xep"] as const;
const DEBOUNCE_MS = 1500;

/**
 * Đăng ký của học sinh, hai bước cho mọi số buổi (LG11): (1) chọn CLB của các buổi, (2) xếp hạng + huy chương của các buổi rồi nộp
 * ngay ở đó. Nộp xong, hoặc mở lại phiếu đã nộp, thì thấy phiếu đã nộp.
 * - Lưu nháp tự động (sau 1,5 giây yên tĩnh) cho tới khi nộp; đã nộp thì chỉ lưu khi bấm "Nộp lại" (không để phiếu thiếu buổi nằm ở trạng thái đã nộp).
 * - BT9: thứ đang hiện khác thứ máy chủ đã nhận thì hỏi lại trước khi rời trang; đã nộp thì còn thôi báo "đã nộp" và cho nộp lại ở mọi bước.
 * - Bộ đếm chỗ: gọi `/api/dang-ky/<term>/cho` mỗi 30 giây khi tab đang hiện. không có kết nối thời gian thực ở gói này.
 * - Quyền ghi do RLS quyết (hàm SQL `luu_dang_ky` chạy bằng quyền của chính học sinh).
 */
export default function DangKyForm({ termId, ngay, clb, ban, trangThaiDau, choDau, hanDong, bayDau, nopLuc = null, phieuIn = "" }: {
  termId: string; ngay: NgayDangKy[]; clb: ClbDangKy[]; ban: Phieu; trangThaiDau: "none" | "draft" | "submitted"; choDau: Cho; hanDong: string | null; bayDau: number; nopLuc?: string | null;
  /** BT12: tên học sinh và học kỳ, chỉ hiện trên bản in. */
  phieuIn?: string;
}) {
  const t = useTranslations("dangKy");
  const tl = useTranslations("hocKy");
  const tp = useTranslations("px1");
  const [phieu, setPhieu] = useState<Phieu>(ban);
  const [buoc, setBuoc] = useState<Buoc>({ kieu: trangThaiDau === "submitted" ? "xem" : "chon" });
  const [trangThai, setTrangThai] = useState(trangThaiDau);
  const [cho, setCho] = useState<Cho>(choDau);
  const [luu, setLuu] = useState<{ s: "yen" | "dang" | "xong" | "loi"; luc?: string; loi?: Loi }>({ s: "yen" });
  const [loiNop, setLoiNop] = useState<Loi[]>([]);
  const [nhac, setNhac] = useState("");
  const [dangNop, setDangNop] = useState(false);
  const [vuaNop, setVuaNop] = useState(false);
  const [luc, setLuc] = useState(nopLuc);
  const [daSua, setDaSua] = useState(false);
  // BT9: dấu của phiếu máy chủ đang giữ.
  const [daGui, setDaGui] = useState(() => khoaPhieu(ban, ngay));
  const chuaLuu = khoaPhieu(phieu, ngay) !== daGui;
  const chuaGui = trangThai === "submitted" && chuaLuu;
  // LG11: đổi tiếp trong lúc đang gửi thì chưa chuyển sang phiếu đã nộp.
  const khoaMoi = useRef("");
  useEffect(() => { khoaMoi.current = khoaPhieu(phieu, ngay); }, [phieu, ngay]);
  useCanhRoiTrang(chuaLuu, t(chuaGui ? "roiTrangDaNop" : "roiTrangNhap"));

  // MD4: phễu "vào bằng mã -> mở phiếu -> nộp phiếu" (không thuộc tính nào).
  useEffect(() => {
    const h = setTimeout(() => ghiSuKien("mo_phieu"), 1500);
    return () => clearTimeout(h);
  }, []);

  const loaiMap = useMemo(() => new Map(clb.map((c) => [c.id, c.type])), [clb]);
  const loaiCua = useCallback((id: string): Loai => loaiMap.get(id) ?? "LIMITED", [loaiMap]);
  const ten = useCallback((id: string) => clb.find((c) => c.id === id)?.name ?? "", [clb]);
  const moTaLoi = (l: Loi) => tl.giu((tl.has(`loi.${l.code}` as never) ? `loi.${l.code}` : "loi.loi_chung") as never, l.params as never);

  const capNhat = (idNgay: string, f: (x: TrangThaiNgay) => TrangThaiNgay) => {
    setDaSua(true);
    setVuaNop(false);
    setLoiNop([]);
    setPhieu((p) => ({ ...p, [idNgay]: f(p[idNgay]) }));
  };

  // ---- lưu nháp tự động (chưa nộp)
  const luuNhap = useCallback(async () => {
    setLuu({ s: "dang" });
    const gui = khoaPhieu(phieu, ngay);
    const kq = await luuDangKy(termId, thanhPayload(phieu, ngay), false);
    if (kq.ok) {
      setDaGui(gui);
      setTrangThai((s) => (s === "none" ? "draft" : s));
      setLuu({ s: "xong", luc: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) });
    } else setLuu({ s: "loi", loi: kq.errors[0] });
  }, [termId, ngay, phieu]);
  useEffect(() => {
    if (!daSua || trangThai === "submitted") return;
    const h = setTimeout(() => void luuNhap(), DEBOUNCE_MS);
    return () => clearTimeout(h);
  }, [daSua, trangThai, luuNhap]);

  // ---- bộ đếm chỗ: tra khoảng 30 giây (rải đều, lùi dần khi máy chủ bận: UI11), chỉ khi tab hiện và đang ở bước chọn
  useEffect(() => {
    if (buoc.kieu !== "chon") return;
    let dung = false;
    let hen: ReturnType<typeof setTimeout> | undefined;
    let loi = 0;
    const hoiSau = () => {
      if (!dung) hen = setTimeout(() => void tai(), khoangHoiTiep(CHU_KY_DEM_CHO_GIAY * 1000, loi, Math.random()));
    };
    const tai = async () => {
      if (document.visibilityState !== "visible") return hoiSau();
      let status: number | null = null;
      try {
        const r = await fetch(`/api/dang-ky/${termId}/cho`, { credentials: "same-origin" });
        status = r.status;
        if (r.ok) {
          const j = (await r.json()) as { ok: boolean; data: { club_id: string; chosen: number; capacity: number | null }[] | null };
          if (!dung && j.ok && j.data) setCho(Object.fromEntries(j.data.map((d) => [d.club_id, { chosen: d.chosen, capacity: d.capacity }])));
        }
      } catch {
        /* mất mạng: giữ số cũ, lùi dần */
      }
      const kq = phanLoaiTraLoi(status);
      if (kq === "dung") return; // chưa đăng nhập / yêu cầu sai: không gọi lại vô ích
      loi = kq === "ok" ? 0 : loi + 1;
      hoiSau();
    };
    hoiSau();
    return () => { dung = true; clearTimeout(hen); };
  }, [buoc.kieu, termId]);

  const router = useRouter();
  const nop = async () => {
    const loi = kiemTraNop(phieu, ngay);
    setLoiNop(loi);
    // BT9: nộp lại được từ mọi bước; lỗi hiện ở bước xếp thứ tự, nơi có nút nộp.
    const veXep = () => setBuoc((b) => (b.kieu === "xep" ? b : { kieu: "xep" }));
    if (loi.length) return veXep();
    setDangNop(true);
    setVuaNop(false);
    const gui = khoaPhieu(phieu, ngay);
    const kq = await luuDangKy(termId, thanhPayload(phieu, ngay), true);
    setDangNop(false);
    if (kq.ok && khoaMoi.current === gui) setBuoc({ kieu: "xem" });
    if (kq.ok) { setTrangThai("submitted"); setDaGui(gui); setVuaNop(true); setLuc(new Date().toISOString()); setLoiNop([]); setDaSua(false); setLuu({ s: "yen" }); ghiSuKien("nop_phieu"); router.refresh(); /* DT5: «Việc cần làm» do máy chủ dựng */ }
    else { setLoiNop(kq.errors); veXep(); }
  };

  const [ngayHan, gioHan] = hanDong ? ngayGioVn(hanDong).split(" ") : [];
  // PX31 (luật L19, L20): nói đúng phiếu này nộp lúc nào và còn sửa được đến khi nào.
  const daNop = luc && hanDong ? t.giu("daNop", { luc: ngayGioVn(luc), han: ngayGioVn(hanDong) }) : t.giu("daNopGon");
  const viTriBuoc = buoc.kieu === "xep" ? 1 : 0;
  // LG11: đang sửa phiếu đã nộp mà chưa đổi gì thì "Quay lại" về phiếu đã nộp.
  const truoc: Buoc["kieu"] | null = buoc.kieu === "xep" ? "chon" : trangThai === "submitted" && !chuaGui ? "xem" : null;
  const sau = THU_TU_BUOC[viTriBuoc + 1] ?? null;
  const soBuoc = { b: viTriBuoc + 1, tong: THU_TU_BUOC.length };
  // SL1: buổi có câu lạc bộ mà chưa chọn câu nào thì chưa đi tiếp được, và nói rõ vì sao. Buổi trống thì vẫn đi qua.
  const thieu = buoc.kieu === "xem" ? [] : ngay.filter((d) => phieu[d.id].thuTu.length === 0 && clb.some((c) => c.day_id === d.id));
  const canChon = thieu.length > 0;
  // LB4: đổi bước thì về đầu bước mới (hoặc buổi cần sửa); lần dựng đầu thì trang đứng yên.
  const khung = useRef<HTMLDivElement>(null);
  const buocCu = useRef(buoc);
  // NH3: nút ngày của buổi đang đọc được tô đậm (dải ngày dính dưới thanh đầu trang).
  const [dangXem, setDangXem] = useState(ngay[0]?.id);
  useEffect(() => {
    if (buoc.kieu !== "chon" || typeof IntersectionObserver === "undefined") return;
    const q = new IntersectionObserver((ds) => {
      for (const x of ds) if (x.isIntersecting) setDangXem((x.target as HTMLElement).dataset.ngay ?? "");
    }, { rootMargin: "-30% 0px -65% 0px" });
    khung.current?.querySelectorAll(".reg-buoi").forEach((el) => q.observe(el));
    return () => q.disconnect();
  }, [buoc.kieu]);
  const nhinToi = (id: string) => {
    const el = khung.current?.querySelector<HTMLElement>(`[data-buoi="${id}"]`);
    el?.scrollIntoView?.({ block: "start" });
    el?.focus({ preventScroll: true });
  };
  useEffect(() => {
    if (buocCu.current === buoc) return;
    buocCu.current = buoc;
    if (buoc.toi) return nhinToi(buoc.toi);
    khung.current?.querySelector(".reg-step")?.scrollIntoView?.({ block: "start" });
  }, [buoc]);

  return (
    <div className="reg" ref={khung}>
      {phieuIn && <p className="chi-in">{phieuIn}</p>}
      <div className="reg-top">
        {/* BT9: hai câu nằm chung một ô, câu kia ẩn, nên đổi trạng thái không đẩy phần bên dưới. */}
        {trangThai === "submitted" && (
          <div className="reg-tt">
            <p className={chuaGui ? "notice notice-canh notice-td" : "notice notice-ok"} role="status">{chuaGui ? <TrangThai kieu="canh">{t.giu("chuaNopLai")}</TrangThai> : <TrangThai kieu="dat">{daNop}</TrangThai>}</p>
            <p className={chuaGui ? "notice reg-tt-giu" : "notice notice-td reg-tt-giu"} aria-hidden="true">{chuaGui ? <TrangThai kieu="dat">{daNop}</TrangThai> : <TrangThai kieu="canh">{t.giu("chuaNopLai")}</TrangThai>}</p>
          </div>
        )}
        <HanDangKy han={hanDong} bayDau={bayDau}>
          <p className="han">{t.ghep((t) => `${t("han", { ngay: ngayHan, gio: gioHan })}`)}</p>
        </HanDangKy>
        {trangThai !== "submitted" && <p className="notice notice-canh notice-td tt-gon"><TrangThai kieu="canh">{t.giu("chuaNop")}</TrangThai></p>}
      </div>

      {buoc.kieu === "chon" && (
        <section aria-labelledby="buoc-tieu-de" className="reg-step">
          <h2 id="buoc-tieu-de" className="reg-td-chon">{t.giu("chon.tieuDe")}</h2>
          {/* BT12: lời dặn đứng cạnh số người chọn. NH6: số bước nằm ở thanh nút, để câu lạc bộ đầu tiên lên cao trên điện thoại. */}
          <p className="muted">{t.giu("chon.goiY")}</p>
          {ngay.length > 1 && (
            <nav className="reg-ngay" aria-label={t("chon.nhayBuoi")}>
              {ngay.map((d) => (
                <button key={d.id} type="button" aria-current={d.id === dangXem ? "true" : undefined} onClick={() => { setDangXem(d.id); nhinToi(d.id); }}>{d.label}</button>
              ))}
              <VachTab />
            </nav>
          )}
          {ngay.map((d) => {
            const dsClb = clb.filter((c) => c.day_id === d.id);
            const t0 = phieu[d.id];
            return (
              <section key={d.id} aria-labelledby={`buoi-${d.id}`} className="reg-buoi" data-ngay={d.id}>
                <div className="reg-buoi-dau">
                  <h3 id={`buoi-${d.id}`} data-buoi={d.id} tabIndex={-1}>{d.label}</h3>
                  <span className="muted">{t.giu("chon.toiDa", { toiDa: TOI_DA_NGUYEN_VONG })}</span>
                </div>
                {dsClb.length === 0 && <p className="muted">{t.giu("chon.khongCo")}</p>}
                <ul className="tiles">
                  {dsClb.map((c) => {
                    const chon = t0.thuTu.includes(c.id);
                    const m = mucCho(cho[c.id]?.chosen ?? 0, c.type === "FREE" ? null : cho[c.id]?.capacity ?? null);
                    return (
                      <li key={c.id} className="tile-item">
                        <button
                          type="button" className="tile" aria-pressed={chon}
                          onClick={() => capNhat(d.id, (x) => (chon ? boKhoiDanhSach(x, c.id, loaiCua) : themVaoDanhSach(x, c.id, loaiCua)))}
                        >
                          <span className="tile-state"><span className="visually-hidden">{t.ghep((t) => chon ? t("chon.daChon") : t("chon.chon"))}</span></span>
                          <span className="tile-body">
                            <span className="tile-name">{c.name}</span>
                            <span className="tile-meta">
                              <span>{tl.giu(`loai.${c.type}` as never)}{c.type === "FREE" ? "." : m.coChiTieu ? "," : ""}</span>
                              {c.type === "FREE" && <span>{t.giu("cho.tuDo")}</span>}
                              {m.coChiTieu && (
                                <span className="seat">
                                  <span className="seat-text">{t.ghep((t) => t("cho.soCho", { cho: cho[c.id]?.capacity ?? 0 }))}</span>
                                </span>
                              )}
                            </span>
                            {c.quanTam && <span className="tile-desc">{t.giu("chon.daDanhDau")}</span>}
                          </span>
                        </button>
                        <ChiTietClb clb={c} />
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </section>
      )}

      {buoc.kieu === "xep" && (
        <section aria-labelledby="xep-tieu-de" className="reg-step">
          <h2 id="xep-tieu-de">{t.giu("xep.tieuDe")}</h2>
          <p className="muted">{t.giu("xep.goiY")}</p>
          {(() => {
            const can = buoiCanDuPhong(ngay, phieu, clb, cho);
            return can.length > 0 && (
              <div className="notice notice-info" role="note">
                <p>{t.giu("goiY.duPhong", { buoi: can.map((d) => d.label).join(", "), n: can.length })}</p>
              </div>
            );
          })()}
          {/* F4/A4: lời của `dangKy.goiY.thatLong` đã được Truong duyệt (2026-12-24). Chỉ là lời khuyên, không đổi gì. */}
          {ngay.some((d) => phieu[d.id].thuTu.length > 1) && (
            <p className="notice notice-info">{t.doan((t) => <>{t("goiY.thatLong")} <Link href="/how-it-works">{t("goiY.xemCach")}</Link></>)}</p>
          )}
          {ngay.map((d) => (
            <XepBuoi key={d.id} ngay={d} t0={phieu[d.id]} loaiCua={loaiCua} ten={ten} capNhat={(f) => capNhat(d.id, f)} datNhac={setNhac}
              loiDan={d.id === ngay.find((x) => clbNhanHuyChuong(phieu[x.id], loaiCua).length > 0)?.id} />
          ))}
          <p className="visually-hidden" role="status" aria-live="polite">{nhac}</p>
        </section>
      )}

      {buoc.kieu === "xem" && (
        <section aria-labelledby="xem-tieu-de" className="reg-step">
          <h2 id="xem-tieu-de">{t.giu("xem.tieuDe")}</h2>
          <div className="reg-xem">
          {ngay.map((d) => (
            <div key={d.id} className="reg-review">
              <h3>{d.label}</h3>
              {phieu[d.id].thuTu.length === 0 ? <p className="muted">{t.giu("xem.chuaChon")}</p> : (
                <ol className="review-list">
                  {phieu[d.id].thuTu.map((id) => (
                    <li key={id}>
                      <span>{ten(id)}</span>
                      {phieu[d.id].huyChuong[id] && <span className="medal-tag">{t.giu(`huyChuong.${phieu[d.id].huyChuong[id]}` as never)}</span>}
                    </li>
                  ))}
                </ol>
              )}
              <button type="button" className="link-btn" onClick={() => setBuoc({ kieu: "chon", toi: d.id })}>{t.giu("xem.sua")}</button>
            </div>
          ))}
          </div>
          {/* BT12: học sinh giữ được bằng chứng đã nộp gì, lúc nào (in ra giấy hoặc lưu PDF). */}
          {!chuaGui && <button type="button" className="link-btn" onClick={() => window.print()}>{t.giu("xem.in")}</button>}
        </section>
      )}

      {/* BT12: dòng «đã lưu nháp» đứng dưới danh sách, gần thanh nút, để câu lạc bộ đầu tiên lên cao trên điện thoại. */}
      <p className="muted reg-luu" role="status" aria-live="polite">
        {luu.s === "dang" ? t.giu("dangLuu") : luu.s === "xong" ? t.giu("daLuuNhap", { luc: luu.luc ?? "" }) : luu.s === "loi" && luu.loi ? moTaLoi(luu.loi) : ""}
      </p>

      {/* LG11: phiếu đã nộp không còn nút nào ở thanh nút; thanh chỉ hiện để báo vừa nộp xong. */}
      <div hidden={buoc.kieu === "xem" && !vuaNop}>
      <div className="action-bar">
        {/* PX30: báo xong hoặc lỗi ngay trên nút vừa bấm, nơi mắt đang nhìn (đầu trang có thể đã trôi khỏi màn hình). */}
        <div className="bar-bao">
          <div role="status">{vuaNop && !chuaGui && buoc.kieu === "xem" && <p className="is-ok">✓ {daNop}</p>}</div>
          {chuaGui && (
            <div className="bar-chua-gui">
              <p>{t.giu("thayDoiChuaGuiGon")}</p>
              {sau && <Button kieu="secondary" pending={dangNop} nhanDangXuLy={tp("pending")} onClick={() => void nop()}>{t.giu("nopLai")}</Button>}
            </div>
          )}
          {canChon && <p id="can-chon">{ngay.length > 1 ? t.giu("chon.canChonBuoi", { buoi: thieu.map((d) => d.label).join(", ") }) : t.giu("chon.canChon")}</p>}
          <div role="alert">{buoc.kieu === "xep" && loiNop.map((l, i) => <p key={i} className="is-loi">{moTaLoi(l)}</p>)}</div>
        </div>
        {buoc.kieu !== "xem" && <>
        <button type="button" className="link-btn" disabled={!truoc} onClick={() => truoc && setBuoc({ kieu: truoc })}>{t.giu("quayLai")}</button>
        {/* NH6 (Truong, 2026-12-30): vạch bước đứng ngay chỗ bấm sang bước tiếp theo. LG11: bước cuối là bước có nút nộp. */}
        <p className="bar-buoc"><VachBuoc {...soBuoc} /><span>{t.giu("buocCuoi", soBuoc)}</span></p>
        {sau ? (
          <Button aria-disabled={canChon} aria-describedby={canChon ? "can-chon" : undefined} onClick={() => (canChon ? nhinToi(thieu[0].id) : setBuoc({ kieu: sau }))}>{t.giu("tiep")}</Button>
        ) : (
          <Button pending={dangNop} nhanDangXuLy={tp("pending")} onClick={() => void nop()}>{trangThai === "submitted" ? t.giu("nopLai") : t.giu("nop")}</Button>
        )}
        </>}
      </div>
      </div>
    </div>
  );
}

/** Bước 2, phần của một buổi: danh sách xếp hạng (kéo bằng tay nắm + Lên/Xuống) và ô huy chương. */
function XepBuoi({ ngay, t0, loaiCua, ten, capNhat, datNhac, loiDan }: {
  ngay: NgayDangKy; t0: TrangThaiNgay; loaiCua: (id: string) => Loai; ten: (id: string) => string;
  capNhat: (f: (x: TrangThaiNgay) => TrangThaiNgay) => void; datNhac: (s: string) => void;
  /** Lời giải thích huy chương chỉ đứng ở buổi đầu tiên có huy chương. */
  loiDan: boolean;
}) {
  const t = useTranslations("dangKy");
  const dong = useRef<(HTMLLIElement | null)[]>([]);
  const dsRef = useRef<HTMLOListElement>(null);
  const [keo, setKeo] = useState<{ tu: number; den: number } | null>(null);
  // Phần đổi theo từng pixel của ngón tay nằm ngoài state: ghi thẳng vào dòng, không vẽ lại cả danh sách.
  const tay = useRef<{ con: number; tu: number; den: number; y0: number; y: number; dy: number; khung: KhungDong[]; nhip: number } | null>(null);
  /** Chỗ của từng dòng so với danh sách. Không dính cuộn trang và không dính hiệu ứng đang chạy. */
  const doKhung = (): KhungDong[] => dong.current.slice(0, t0.thuTu.length).map((el) => ({ tren: (el?.offsetTop ?? 0) - (dsRef.current?.offsetTop ?? 0), cao: el?.offsetHeight ?? 0 }));
  /** Cho dòng trượt từ chỗ lệch `tu` px về đúng chỗ (bỏ qua khi người dùng chọn giảm chuyển động). */
  const truotVe = (el: HTMLElement, tu: number) => {
    if (Math.abs(tu) <= 1 || typeof el.animate !== "function" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.animate([{ translate: `0 ${tu}px`, zIndex: 1 }, { translate: "0 0", zIndex: 1 }], { duration: 200, easing: "cubic-bezier(0.23, 1, 0.32, 1)" });
  };
  // FLIP: sau khi đổi thứ tự, mỗi dòng trượt từ chỗ cũ về chỗ mới.
  const topCu = useRef<Map<string, number>>(new Map());
  useLayoutEffect(() => {
    const khung = doKhung();
    khung.forEach((k, i) => {
      const cu = topCu.current.get(t0.thuTu[i]);
      if (cu !== undefined && dong.current[i]) truotVe(dong.current[i], cu - k.tren);
    });
    topCu.current = new Map(khung.map((k, i) => [t0.thuTu[i], k.tren]));
  // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ chạy khi thứ tự đổi
  }, [t0.thuTu]);
  const thongBao = (id: string, vt: number, tong: number) => datNhac(t("vaoViTri", { ten: ten(id), vt: vt + 1, tong }));

  const di = (vt: number, h: -1 | 1) => {
    const moi = dichChuyen(t0.thuTu, vt, h);
    if (moi === t0.thuTu) return;
    const id = t0.thuTu[vt];
    capNhat((x) => capNhatThuTu(x, moi, loaiCua));
    thongBao(id, vt + h, moi.length);
  };
  const batDau = (e: React.PointerEvent<HTMLButtonElement>, vt: number) => {
    if (tay.current || e.button !== 0) return; // ngón thứ hai và chuột phải không chen vào lần kéo đang chạy
    e.currentTarget.setPointerCapture(e.pointerId);
    tay.current = { con: e.pointerId, tu: vt, den: vt, y0: e.clientY + scrollY, y: e.clientY, dy: 0, khung: doKhung(), nhip: 0 };
    setKeo({ tu: vt, den: vt });
  };
  const datCho = () => {
    const k = tay.current;
    if (!k) return;
    // Dòng chỉ đi trong phạm vi danh sách, thừa ra một chút ở hai đầu.
    const [dau, cuoi, minh] = [k.khung[0], k.khung[k.khung.length - 1], k.khung[k.tu]];
    k.dy = Math.max(dau.tren - minh.tren - 12, Math.min(cuoi.tren + cuoi.cao - minh.tren - minh.cao + 12, k.y + scrollY - k.y0));
    const den = viTriKeo(k.khung, k.tu, k.dy);
    dong.current.forEach((el, i) => { if (el) el.style.translate = `0 ${i === k.tu ? k.dy : nhuongCho(k.khung, k.tu, den, i)}px`; });
    if (den !== k.den) { k.den = den; setKeo({ tu: k.tu, den }); }
  };
  /** Danh sách dài hơn màn hình điện thoại: kéo tới sát mép trên hoặc thanh nút bên dưới thì trang cuộn theo. */
  const cuonTheo = () => {
    const k = tay.current;
    const ds = dsRef.current?.getBoundingClientRect();
    if (!k || !ds) return;
    const day = document.querySelector(".action-bar")?.getBoundingClientRect().top ?? innerHeight;
    const v = k.y > day - 56 && ds.bottom > day - 16 ? 8 : k.y < 120 && ds.top < 88 ? -8 : 0;
    k.nhip = v ? requestAnimationFrame(cuonTheo) : 0;
    if (v) { scrollBy({ top: v, behavior: "instant" }); datCho(); }
  };
  const keoDen = (e: React.PointerEvent<HTMLButtonElement>) => {
    const k = tay.current;
    if (!k || e.pointerId !== k.con) return;
    k.y = e.clientY;
    datCho();
    if (!k.nhip) cuonTheo();
  };
  /** Kết thúc kéo. `bo`: trình duyệt huỷ giữa chừng thì dòng về chỗ cũ. */
  const tha = (e: React.PointerEvent<HTMLButtonElement>, bo = false) => {
    const k = tay.current;
    if (!k || e.pointerId !== k.con) return;
    cancelAnimationFrame(k.nhip);
    tay.current = null;
    setKeo(null);
    dong.current.forEach((el) => { if (el) el.style.translate = ""; });
    const { tu, den } = k;
    if (bo || den === tu) return dong.current[tu] ? truotVe(dong.current[tu], k.dy) : undefined;
    const id = t0.thuTu[tu];
    const moi = dua(t0.thuTu, tu, den);
    // Các dòng khác đã nhường chỗ xong; ghi chỗ đang thấy để chỉ phần còn lệch mới trượt nốt.
    topCu.current = new Map(k.khung.map((d, i) => [t0.thuTu[i], d.tren + (i === tu ? k.dy : nhuongCho(k.khung, tu, den, i))]));
    capNhat((x) => capNhatThuTu(x, moi, loaiCua));
    thongBao(id, den, moi.length);
  };
  /** Số thứ tự hiện trên dòng: trong lúc kéo là số sẽ có nếu thả ngay bây giờ. */
  const soHien = (vt: number) => {
    if (!keo) return vt + 1;
    if (vt === keo.tu) return keo.den + 1;
    return vt + 1 + (vt > keo.tu && vt <= keo.den ? -1 : vt < keo.tu && vt >= keo.den ? 1 : 0);
  };

  const nhan = clbNhanHuyChuong(t0, loaiCua);
  const oHuyChuong = THU_TU_HUY_CHUONG.slice(0, Math.min(3, nhan.length));
  return (
    <section aria-labelledby={`xep-${ngay.id}`} className="reg-buoi">
      <h3 id={`xep-${ngay.id}`}>{ngay.label}</h3>
      <div className={oHuyChuong.length > 0 ? "reg-xep co-huy-chuong" : "reg-xep"}>
      <div>
      {t0.thuTu.length === 0 && <p className="muted">{t.giu("xep.rong")}</p>}
      <ol className="rank-list" ref={dsRef} data-keo={keo ? "" : undefined}>
        {t0.thuTu.map((id, vt) => (
          <li
            key={id} ref={(el) => { dong.current[vt] = el; }} className="rank-row"
            data-dragging={keo?.tu === vt || undefined}
          >
            <span className="rank-n" aria-hidden="true">{soHien(vt)}</span>
            <span className="rank-name">{ten(id)}
              <span className={`chip chip-${loaiCua(id).toLowerCase()}`}>{t.giu(`loai.${loaiCua(id)}` as never)}</span>
              {t0.huyChuong[id] && <span className="medal-tag">{t.giu(`huyChuong.${t0.huyChuong[id]}` as never)}</span>}
            </span>
            <span className="rank-ctl">
              <button type="button" className="icon-btn" disabled={vt === 0} aria-label={t("xep.len", { ten: ten(id) })} onClick={() => di(vt, -1)}>↑ <span className="visually-hidden">{t.giu("xep.lenChu")}</span></button>
              <button type="button" className="icon-btn" disabled={vt === t0.thuTu.length - 1} aria-label={t("xep.xuong", { ten: ten(id) })} onClick={() => di(vt, 1)}>↓ <span className="visually-hidden">{t.giu("xep.xuongChu")}</span></button>
              <button
                type="button" className="icon-btn rank-handle" aria-label={t("xep.keo", { ten: ten(id) })}
                onPointerDown={(e) => batDau(e, vt)} onPointerMove={keoDen} onPointerUp={tha} onPointerCancel={(e) => tha(e, true)}
              >⠿</button>
            </span>
          </li>
        ))}
      </ol>
      </div>

      {oHuyChuong.length > 0 && (
        <fieldset className="medals">
          <legend>{t.giu("huyChuong.tieuDe")}</legend>
          {loiDan && <p className="muted">{t.giu("huyChuong.goiY")}</p>}
          {oHuyChuong.map((m: Medal) => (
            <div key={m} className="field">
              <label htmlFor={`hc-${ngay.id}-${m}`}>{t.giu(`huyChuong.${m}` as never)}</label>
              <select
                id={`hc-${ngay.id}-${m}`} value={giuHuyChuong(t0, m) ?? ""}
                onChange={(e) => { capNhat((x) => datHuyChuongVaoO(x, m, e.target.value, loaiCua)); datNhac(t("huyChuong.daDoi", { m: t(`huyChuong.${m}` as never), ten: ten(e.target.value) })); }}
              >
                {!giuHuyChuong(t0, m) && <option value="">{t("huyChuong.chuaDat")}</option>}
                {nhan.map((id) => <option key={id} value={id}>{ten(id)}</option>)}
              </select>
            </div>
          ))}
          {nhacVangTuyenChon(t0, loaiCua) && <p className="notice notice-info">{t.giu("huyChuong.nhacTuyenChon")}</p>}
          {!t0.laMacDinh && <p className="muted">{t.giu("huyChuong.daChinhTay")}</p>}
        </fieldset>
      )}
      </div>
    </section>
  );
}
