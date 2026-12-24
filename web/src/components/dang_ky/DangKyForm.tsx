"use client";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { luuDangKy } from "@/app/[locale]/s/[org]/actions";
import { nhacVangTuyenChon, type Loai, type Medal, type TrangThaiNgay } from "@/lib/hoc_ky/huy_chuong";
import {
  CHU_KY_DEM_CHO_GIAY, TOI_DA_NGUYEN_VONG, THU_TU_HUY_CHUONG, boKhoiDanhSach, capNhatThuTu, chiSoTha, clbNhanHuyChuong, conLai,
  datHuyChuongVaoO, dichChuyen, dua, giuHuyChuong, kiemTraNop, mucCho, themVaoDanhSach, thanhPayload, type ClbDangKy, type NgayDangKy, type Phieu,
} from "@/lib/hoc_ky/phieu_dang_ky";
import type { Loi } from "@/lib/db/rest";
import Button from "@/components/ui/Button";
import ChiTietClb from "./ChiTietClb";
import { ghiSuKien } from "@/lib/phan_tich/su_kien";
import { Link } from "@/i18n/navigation";
import { ngayGioVn } from "@/lib/dang_ky/chi_tiet";
import { buoiCanDuPhong } from "@/lib/dang_ky/goi_y";
import { khoangHoiTiep, phanLoaiTraLoi } from "@/lib/dang_ky/hoi_cho";

type Cho = Record<string, { chosen: number; capacity: number | null }>;
type Buoc = { kieu: "chon" | "xep"; ngay: number } | { kieu: "xem" };
const DEBOUNCE_MS = 1500;

/**
 * Đăng ký của học sinh. Mỗi buổi: (1) chọn CLB, (2) xếp hạng + huy chương; cuối cùng xem lại và nộp.
 * - Lưu nháp tự động (sau 1,5 giây yên tĩnh) cho tới khi nộp; đã nộp thì chỉ lưu khi bấm "Nộp lại" (không để phiếu thiếu buổi nằm ở trạng thái đã nộp).
 * - Bộ đếm chỗ: gọi `/api/dang-ky/<term>/cho` mỗi 15 giây khi tab đang hiện. không có kết nối thời gian thực ở gói này.
 * - Quyền ghi do RLS quyết (hàm SQL `luu_dang_ky` chạy bằng quyền của chính học sinh).
 */
export default function DangKyForm({ termId, ngay, clb, ban, trangThaiDau, choDau, hanDong, nopLuc = null }: {
  termId: string; ngay: NgayDangKy[]; clb: ClbDangKy[]; ban: Phieu; trangThaiDau: "none" | "draft" | "submitted"; choDau: Cho; hanDong: string | null; nopLuc?: string | null;
}) {
  const t = useTranslations("dangKy");
  const tl = useTranslations("hocKy");
  const tp = useTranslations("px1");
  const [phieu, setPhieu] = useState<Phieu>(ban);
  const [buoc, setBuoc] = useState<Buoc>(ngay.length ? { kieu: "chon", ngay: 0 } : { kieu: "xem" });
  const [trangThai, setTrangThai] = useState(trangThaiDau);
  const [cho, setCho] = useState<Cho>(choDau);
  const [luu, setLuu] = useState<{ s: "yen" | "dang" | "xong" | "loi"; luc?: string; loi?: Loi }>({ s: "yen" });
  const [loiNop, setLoiNop] = useState<Loi[]>([]);
  const [nhac, setNhac] = useState("");
  const [dangNop, setDangNop] = useState(false);
  const [vuaNop, setVuaNop] = useState(false);
  const [luc, setLuc] = useState(nopLuc);
  const [daSua, setDaSua] = useState(false);

  // MD4: phễu "vào bằng mã -> mở phiếu -> nộp phiếu" (không thuộc tính nào).
  useEffect(() => {
    const h = setTimeout(() => ghiSuKien("mo_phieu"), 1500);
    return () => clearTimeout(h);
  }, []);

  const loaiMap = useMemo(() => new Map(clb.map((c) => [c.id, c.type])), [clb]);
  const loaiCua = useCallback((id: string): Loai => loaiMap.get(id) ?? "LIMITED", [loaiMap]);
  const ten = useCallback((id: string) => clb.find((c) => c.id === id)?.name ?? "", [clb]);
  const moTaLoi = (l: Loi) => (tl.has(`loi.${l.code}` as never) ? tl(`loi.${l.code}` as never, l.params as never) : tl("loi.loi_chung"));

  const capNhat = (idNgay: string, f: (x: TrangThaiNgay) => TrangThaiNgay) => {
    setDaSua(true);
    setVuaNop(false);
    setLoiNop([]);
    setPhieu((p) => ({ ...p, [idNgay]: f(p[idNgay]) }));
  };

  // ---- lưu nháp tự động (chưa nộp)
  const luuNhap = useCallback(async () => {
    setLuu({ s: "dang" });
    const kq = await luuDangKy(termId, thanhPayload(phieu, ngay), false);
    if (kq.ok) {
      setTrangThai((s) => (s === "none" ? "draft" : s));
      setLuu({ s: "xong", luc: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) });
    } else setLuu({ s: "loi", loi: kq.errors[0] });
  }, [termId, ngay, phieu]);
  useEffect(() => {
    if (!daSua || trangThai === "submitted") return;
    const h = setTimeout(() => void luuNhap(), DEBOUNCE_MS);
    return () => clearTimeout(h);
  }, [daSua, trangThai, luuNhap]);

  // ---- bộ đếm chỗ: tra khoảng 15 giây (rải đều, lùi dần khi máy chủ bận: UI11), chỉ khi tab hiện và đang ở bước chọn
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
    if (loi.length) return;
    setDangNop(true);
    setVuaNop(false);
    const kq = await luuDangKy(termId, thanhPayload(phieu, ngay), true);
    setDangNop(false);
    if (kq.ok) { setTrangThai("submitted"); setVuaNop(true); setLuc(new Date().toISOString()); setLoiNop([]); setDaSua(false); setLuu({ s: "yen" }); ghiSuKien("nop_phieu"); router.refresh(); /* DT5: «Việc cần làm» do máy chủ dựng */ }
    else setLoiNop(kq.errors);
  };

  const han = conLai(hanDong, new Date());
  // PX31 (luật L19, L20): nói đúng phiếu này nộp lúc nào và còn sửa được đến khi nào.
  const daNop = luc && hanDong ? t("daNop", { luc: ngayGioVn(luc), han: ngayGioVn(hanDong) }) : t("daNopGon");
  const hanChu = han ? t("han", { ngay: han.ngay, gio: han.gio }) : null;
  const thuTuBuoc: Buoc[] = [...ngay.flatMap((_, i) => [{ kieu: "chon", ngay: i } as Buoc, { kieu: "xep", ngay: i } as Buoc]), { kieu: "xem" }];
  const viTriBuoc = thuTuBuoc.findIndex((b) => JSON.stringify(b) === JSON.stringify(buoc));
  const truoc = viTriBuoc > 0 ? thuTuBuoc[viTriBuoc - 1] : null;
  const sau = viTriBuoc < thuTuBuoc.length - 1 ? thuTuBuoc[viTriBuoc + 1] : null;

  return (
    <div className="reg">
      <div className="reg-top">
        {trangThai === "submitted" && <p className="notice notice-ok" role="status">✓ {daNop}</p>}
        {hanChu && <p className="muted">{hanChu}{trangThai !== "submitted" && ` ${t("chuaNop")}`}</p>}
        <p className="muted" role="status" aria-live="polite">
          {luu.s === "dang" ? t("dangLuu") : luu.s === "xong" ? t("daLuuNhap", { luc: luu.luc ?? "" }) : luu.s === "loi" && luu.loi ? moTaLoi(luu.loi) : ""}
        </p>
      </div>

      {buoc.kieu === "chon" && (() => {
        const d = ngay[buoc.ngay];
        const dsClb = clb.filter((c) => c.day_id === d.id);
        const t0 = phieu[d.id];
        return (
          <section aria-labelledby="buoc-tieu-de" className="reg-step">
            <h2 id="buoc-tieu-de">{t("chon.tieuDe")}</h2>
            <p className="muted">{t("buoiThu", { ten: d.label, i: buoc.ngay + 1, n: ngay.length })}</p>
            <p className="muted">{t("chon.goiY", { toiDa: TOI_DA_NGUYEN_VONG })}</p>
            {dsClb.length === 0 && <p className="muted">{t("chon.khongCo")}</p>}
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
                      <span className="tile-mark" aria-hidden="true">{c.name.trim().charAt(0).toUpperCase()}</span>
                      <span className="tile-body">
                        <span className="tile-name">{c.name}</span>
                        <span className="tile-meta">
                          <span className={`chip chip-${c.type.toLowerCase()}`}>{tl(`loai.${c.type}` as never)}</span>
                          {c.type === "FREE" && <span className="tile-desc">{t("cho.tuDo")}</span>}
                        </span>
                        {c.description && <span className="tile-desc gon">{c.description}</span>}
                        {m.coChiTieu && (
                          <span className="seat" aria-label={t("cho.nhan", { n: cho[c.id]?.chosen ?? 0, cho: cho[c.id]?.capacity ?? 0 })}>
                            <span className="seat-text">{t("cho.dem", { n: cho[c.id]?.chosen ?? 0, cho: cho[c.id]?.capacity ?? 0 })}{m.dong ? ` · ${t("cho.dong")}` : ""}</span>
                            <span className="seat-bar" aria-hidden="true"><span className={`seat-fill${m.dong ? " seat-over" : ""}`} style={{ width: `${Math.round(m.tyLe * 100)}%` }} /></span>
                          </span>
                        )}
                        {c.quanTam && <span className="tile-desc">{t("chon.daDanhDau")}</span>}
                      </span>
                      <span className="tile-state">{chon ? `✓ ${t("chon.daChon")}` : t("chon.chon")}</span>
                    </button>
                    <ChiTietClb clb={c} />
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })()}

      {buoc.kieu === "xep" && (
        <BuocXep
          ngay={ngay[buoc.ngay]} i={buoc.ngay} n={ngay.length} t0={phieu[ngay[buoc.ngay].id]} loaiCua={loaiCua} ten={ten}
          capNhat={(f) => capNhat(ngay[buoc.ngay].id, f)} nhac={nhac} datNhac={setNhac}
        />
      )}

      {buoc.kieu === "xem" && (
        <section aria-labelledby="xem-tieu-de" className="reg-step">
          <h2 id="xem-tieu-de">{t("xem.tieuDe")}</h2>
          {(() => {
            const can = buoiCanDuPhong(ngay, phieu, clb, cho);
            return can.length > 0 && (
              <div className="notice notice-info" role="note">
                <p>{t("goiY.duPhong", { buoi: can.map((d) => d.label).join(", "), n: can.length })}</p>
              </div>
            );
          })()}
          <div className="reg-xem">
          {ngay.map((d, i) => (
            <div key={d.id} className="reg-review">
              <h3>{d.label}</h3>
              {phieu[d.id].thuTu.length === 0 ? <p className="muted">{t("xem.chuaChon")}</p> : (
                <ol className="review-list">
                  {phieu[d.id].thuTu.map((id) => (
                    <li key={id}>
                      <span>{ten(id)}</span>
                      {phieu[d.id].huyChuong[id] && <span className="medal-tag">{t(`huyChuong.${phieu[d.id].huyChuong[id]}` as never)}</span>}
                    </li>
                  ))}
                </ol>
              )}
              <button type="button" className="link-btn" onClick={() => setBuoc({ kieu: "chon", ngay: i })}>{t("xem.sua")}</button>
            </div>
          ))}
          </div>
          {trangThai === "submitted" && <p className="muted">{t("xem.suaSauNop")}</p>}
        </section>
      )}

      <div className="action-bar">
        {/* PX30: báo xong hoặc lỗi ngay trên nút vừa bấm, nơi mắt đang nhìn (đầu trang có thể đã trôi khỏi màn hình). */}
        <div className="bar-bao">
          <div role="status">{vuaNop && buoc.kieu === "xem" && <p className="is-ok">✓ {daNop}</p>}</div>
          <div role="alert">{buoc.kieu === "xem" && loiNop.map((l, i) => <p key={i} className="is-loi">{moTaLoi(l)}</p>)}</div>
        </div>
        <button type="button" className="link-btn" disabled={!truoc} onClick={() => truoc && setBuoc(truoc)}>{t("quayLai")}</button>
        {sau ? (
          <Button onClick={() => setBuoc(sau)}>{t("tiep")}</Button>
        ) : (
          <Button pending={dangNop} nhanDangXuLy={tp("pending")} onClick={() => void nop()}>{trangThai === "submitted" ? t("nopLai") : t("nop")}</Button>
        )}
      </div>
    </div>
  );
}

/** Bước 2 của một buổi: danh sách xếp hạng (kéo bằng tay nắm + Lên/Xuống) và ô huy chương. */
function BuocXep({ ngay, i, n, t0, loaiCua, ten, capNhat, nhac, datNhac }: {
  ngay: NgayDangKy; i: number; n: number; t0: TrangThaiNgay; loaiCua: (id: string) => Loai; ten: (id: string) => string;
  capNhat: (f: (x: TrangThaiNgay) => TrangThaiNgay) => void; nhac: string; datNhac: (s: string) => void;
}) {
  const t = useTranslations("dangKy");
  const dong = useRef<(HTMLLIElement | null)[]>([]);
  const [keo, setKeo] = useState<{ tu: number; den: number } | null>(null);
  // FLIP: sau khi đổi thứ tự, mỗi dòng trượt từ chỗ cũ về chỗ mới (bỏ qua khi người dùng chọn giảm chuyển động).
  const topCu = useRef<Map<string, number>>(new Map());
  useLayoutEffect(() => {
    const giam = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const moi = new Map<string, number>();
    dong.current.forEach((el, i) => {
      const id = t0.thuTu[i];
      if (!el || !id) return;
      const top = el.getBoundingClientRect().top;
      moi.set(id, top);
      const cu = topCu.current.get(id);
      if (!giam && cu !== undefined && Math.abs(cu - top) > 1 && typeof el.animate === "function") {
        el.animate([{ transform: `translateY(${cu - top}px)` }, { transform: "none" }], { duration: 200, easing: "cubic-bezier(0.23, 1, 0.32, 1)" });
      }
    });
    topCu.current = moi;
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
    e.currentTarget.setPointerCapture(e.pointerId);
    setKeo({ tu: vt, den: vt });
  };
  const keoDen = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!keo) return;
    const tam = dong.current.filter(Boolean).map((el) => { const r = el!.getBoundingClientRect(); return r.top + r.height / 2; });
    setKeo({ tu: keo.tu, den: chiSoTha(tam, e.clientY) });
  };
  const tha = () => {
    if (keo && keo.den !== keo.tu) {
      const id = t0.thuTu[keo.tu];
      const moi = dua(t0.thuTu, keo.tu, keo.den);
      capNhat((x) => capNhatThuTu(x, moi, loaiCua));
      thongBao(id, keo.den, moi.length);
    }
    setKeo(null);
  };

  const nhan = clbNhanHuyChuong(t0, loaiCua);
  const oHuyChuong = THU_TU_HUY_CHUONG.slice(0, Math.min(3, nhan.length));
  return (
    <section aria-labelledby="xep-tieu-de" className="reg-step">
      <h2 id="xep-tieu-de">{t("xep.tieuDe")}</h2>
      <p className="muted">{t("buoiThu", { ten: ngay.label, i: i + 1, n })}</p>
      <p className="muted">{t("xep.goiY")}</p>
      <div className={oHuyChuong.length > 0 ? "reg-xep co-huy-chuong" : "reg-xep"}>
      <div>
      {/* F4/A4: lời của `dangKy.goiY.thatLong` đã được Truong duyệt (2026-12-24). Chỉ là lời khuyên, không đổi gì. */}
      {t0.thuTu.length > 1 && (
        <p className="notice notice-info">
          {t("goiY.thatLong")} <Link href="/how-it-works">{t("goiY.xemCach")}</Link>
        </p>
      )}
      {t0.thuTu.length === 0 && <p className="muted">{t("xep.rong")}</p>}
      <ol className="rank-list">
        {t0.thuTu.map((id, vt) => (
          <li
            key={id} ref={(el) => { dong.current[vt] = el; }} className="rank-row"
            data-dragging={keo?.tu === vt || undefined} data-over={keo && keo.den === vt && keo.tu !== vt ? (keo.den > keo.tu ? "sau" : "truoc") : undefined}
          >
            <span className="rank-n" aria-hidden="true">{vt + 1}</span>
            <span className="rank-name">{ten(id)}
              <span className={`chip chip-${loaiCua(id).toLowerCase()}`}>{t(`loai.${loaiCua(id)}` as never)}</span>
              {t0.huyChuong[id] && <span className="medal-tag">{t(`huyChuong.${t0.huyChuong[id]}` as never)}</span>}
            </span>
            <span className="rank-ctl">
              <button type="button" className="icon-btn" disabled={vt === 0} aria-label={t("xep.len", { ten: ten(id) })} onClick={() => di(vt, -1)}>↑ <span className="visually-hidden">{t("xep.lenChu")}</span></button>
              <button type="button" className="icon-btn" disabled={vt === t0.thuTu.length - 1} aria-label={t("xep.xuong", { ten: ten(id) })} onClick={() => di(vt, 1)}>↓ <span className="visually-hidden">{t("xep.xuongChu")}</span></button>
              <button
                type="button" className="icon-btn rank-handle" aria-label={t("xep.keo", { ten: ten(id) })}
                onPointerDown={(e) => batDau(e, vt)} onPointerMove={keoDen} onPointerUp={tha} onPointerCancel={() => setKeo(null)}
              >⠿</button>
            </span>
          </li>
        ))}
      </ol>
      <p className="visually-hidden" role="status" aria-live="polite">{nhac}</p>
      </div>

      {oHuyChuong.length > 0 && (
        <fieldset className="medals">
          <legend>{t("huyChuong.tieuDe")}</legend>
          <p className="muted">{t("huyChuong.goiY")}</p>
          {oHuyChuong.map((m: Medal) => (
            <div key={m} className="field">
              <label htmlFor={`hc-${m}`}>{t(`huyChuong.${m}` as never)}</label>
              <select
                id={`hc-${m}`} value={giuHuyChuong(t0, m) ?? ""}
                onChange={(e) => { capNhat((x) => datHuyChuongVaoO(x, m, e.target.value, loaiCua)); datNhac(t("huyChuong.daDoi", { m: t(`huyChuong.${m}` as never), ten: ten(e.target.value) })); }}
              >
                {!giuHuyChuong(t0, m) && <option value="">{t("huyChuong.chuaDat")}</option>}
                {nhan.map((id) => <option key={id} value={id}>{ten(id)}</option>)}
              </select>
            </div>
          ))}
          {nhacVangTuyenChon(t0, loaiCua) && <p className="notice notice-info">{t("huyChuong.nhacTuyenChon")}</p>}
          {!t0.laMacDinh && <p className="muted">{t("huyChuong.daChinhTay")}</p>}
        </fieldset>
      )}
      </div>
    </section>
  );
}
