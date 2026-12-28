"use client";
import NutGui from "@/components/ui/NutGui";
import { useTranslations } from "@/i18n/dich";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  apDungKetQuaLuu, cauHienTai, conLaiCauGiay, conLaiGiay, gioVn, idLuotHienTai, kiemTraTep, laLoiKetThuc, laLoiTamThoi, LOI_MANG, loaiMedia, manHinhTuDe, moTaConLai,
  thanTraLoi, tienDo, tinhLech, type CauLamBai, type DeThi, type DuLieuLuu,
} from "@/lib/lam_bai/trang_thai";
import type { Loi } from "@/lib/db/rest";

export interface ThuThachHs {
  id: string; kind: "QUIZ" | "MEDIA"; title: string; durationSec: number; perQuestionSec: number | null; firstSessionCheck: boolean; closesAt: string;
}
export interface LuotHs { id: string; attemptNo: number; submitted: boolean; retakeOffered: boolean }

type Man = "gioiThieu" | "dangTai" | "dangLam" | "xacNhan" | "daNop";
type Kq<T = unknown> = { ok: boolean; data: T | null; errors: Loi[] };
type Media = { path: string; media: "video" | "photo"; duration_s?: number };
type Tep = { s: "yen" | "tai" | "xong" | "loi"; ten?: string; media?: Media; loi?: Loi };

/** Gọi cầu nối làm bài. Mất mạng hay phản hồi lạ -> lỗi `khong_ket_noi`, không bao giờ ném ra ngoài. */
async function goi<T = unknown>(hanhDong: string, than: object): Promise<Kq<T>> {
  try {
    const r = await fetch(`/api/lam-bai/${hanhDong}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(than), cache: "no-store" });
    const j = (await r.json()) as Kq<T>;
    if (typeof j?.ok !== "boolean" || !Array.isArray(j.errors)) return { ok: false, data: null, errors: [LOI_MANG] };
    return j;
  } catch {
    return { ok: false, data: null, errors: [LOI_MANG] };
  }
}

function docThoiLuong(f: File): Promise<number | null> {
  if (!f.type.startsWith("video/")) return Promise.resolve(null);
  return new Promise((xong) => {
    const v = document.createElement("video");
    /* Bọc tệp trong một Blob mới (không chép dữ liệu): thẻ video chỉ nhận nội dung tệp, không nhận gì từ tên tệp. */
    const u = URL.createObjectURL(new Blob([f], { type: f.type }));
    const ra = (x: number | null) => { URL.revokeObjectURL(u); xong(x); };
    /* Chỉ nạp địa chỉ blob: do chính trình duyệt cấp (CodeQL js/xss-through-dom). */
    if (!u.startsWith("blob:")) { ra(null); return; }
    v.preload = "metadata";
    v.onloadedmetadata = () => ra(Number.isFinite(v.duration) ? v.duration : null);
    v.onerror = () => ra(null);
    setTimeout(() => ra(null), 8000);
    v.src = u;
  });
}

/**
 * Làm bài của học sinh: một câu mỗi màn hình, đồng hồ theo giờ MÁY CHỦ, lưu sau mỗi câu, vào lại là làm tiếp.
 * Mọi quyết định (hạn, giới hạn câu, một lượt, làm lại) nằm ở SQL; trình duyệt chỉ hiển thị và nhắc.
 * Không có đáp án đúng nào ở phía này: máy chủ không bao giờ gửi.
 */
export default function LamBai({ thuThach, luot, clbTen, choBatDau }: { thuThach: ThuThachHs; luot: LuotHs | null; clbTen: string; choBatDau: boolean }) {
  const t = useTranslations("lamBai");
  const [man, setMan] = useState<Man>(luot ? (luot.submitted ? "daNop" : "dangTai") : "gioiThieu");
  const [de, setDe] = useState<DeThi | null>(null);
  const [lech, setLech] = useState(0);
  const [bay, setBay] = useState(() => Date.now());
  const [dang, setDang] = useState(false);
  const [loi, setLoi] = useState<Loi | null>(null);
  const [mat, setMat] = useState(false);
  const [nhacNhanh, setNhacNhanh] = useState(false);
  const [hetGioCau, setHetGioCau] = useState(false);
  const [lamLai, setLamLai] = useState(luot?.retakeOffered ?? false);
  const [choice, setChoice] = useState<number | null>(null);
  const [so, setSo] = useState("");
  // BT13 (L21): nút lưu luôn bấm được; bấm khi còn thiếu thì nói thiếu gì.
  const [bamThieu, setBamThieu] = useState(false);
  const [tep, setTep] = useState<Tep>({ s: "yen" });
  const [quaHan, setQuaHan] = useState(false);
  const deRef = useRef<DeThi | null>(null);
  const dangRef = useRef(false);
  const hidden = useRef({ dem: 0, daGui: 0 });
  const lanCuoi = useRef<{ loai: "tai"; hd: "bat-dau" | "lay-de" } | { loai: "nop" } | { loai: "luu"; cau: CauLamBai; response: unknown } | null>(null);
  useEffect(() => { deRef.current = de; }, [de]);

  const moTa = (l: Loi) => (t.has(`loi.${l.code}` as never) ? t(`loi.${l.code}` as never, l.params as never) : t("loi.loi_chung"));

  const datDe = useCallback((d: DeThi) => {
    deRef.current = d;
    setDe(d);
    setLech(tinhLech(d.server_now, Date.now()));
    setBay(Date.now());
    setMan(manHinhTuDe(d));
    setChoice(null);
    setSo("");
    setBamThieu(false);
    setTep({ s: "yen" });
    setLoi(null);
    setMat(false);
  }, []);

  const ketThuc = useCallback((l: Loi) => {
    setQuaHan(l.code !== "da_nop");
    setMan("daNop");
    setLoi(null);
  }, []);

  /** Vào bài: `bat-dau` (tạo hoặc tiếp tục) hoặc `lay-de` (tiếp tục lượt đã biết). Lỗi tạm thời giữ màn hình và cho thử lại. */
  const taiDe = useCallback(async (hd: "bat-dau" | "lay-de"): Promise<void> => {
    if (dangRef.current) return;
    lanCuoi.current = { loai: "tai", hd };
    dangRef.current = true;
    setDang(true);
    setMat(false);
    const r = hd === "bat-dau" ? await goi<DeThi>("bat-dau", { challenge: thuThach.id }) : await goi<DeThi>("lay-de", { attempt: idLuotHienTai(deRef.current, luot) });
    dangRef.current = false;
    setDang(false);
    if (r.ok && r.data) return datDe(r.data);
    const l = r.errors[0] ?? LOI_MANG;
    if (laLoiTamThoi(l)) { setMat(true); setMan((m) => (m === "gioiThieu" ? m : "dangTai")); setLoi(l); return; }
    if (hd === "lay-de" && laLoiKetThuc(l)) return ketThuc(l);
    setLoi(l);
    setMan((m) => (m === "dangTai" ? "daNop" : m));
  }, [datDe, ketThuc, luot, thuThach.id]);

  useEffect(() => { if (luot && !luot.submitted) void Promise.resolve().then(() => taiDe("lay-de")); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const nop = useCallback(async (): Promise<void> => {
    const d = deRef.current;
    if (!d || dangRef.current) return;
    lanCuoi.current = { loai: "nop" };
    dangRef.current = true;
    setDang(true);
    const r = await goi<{ retake_offered: boolean }>("nop-bai", { attempt: d.attempt_id });
    dangRef.current = false;
    setDang(false);
    if (r.ok) { setLamLai(Boolean(r.data?.retake_offered)); setMan("daNop"); setLoi(null); setMat(false); return; }
    const l = r.errors[0] ?? LOI_MANG;
    if (laLoiTamThoi(l)) { setMat(true); setLoi(l); return; }
    if (laLoiKetThuc(l)) return ketThuc(l);
    setLoi(l);
  }, [ketThuc]);

  const luuCau = useCallback(async (cau: CauLamBai, response: unknown): Promise<void> => {
    const d = deRef.current;
    if (!d || dangRef.current) return;
    lanCuoi.current = { loai: "luu", cau, response };
    dangRef.current = true;
    setDang(true);
    const r = await goi<DuLieuLuu>("luu-cau", { attempt: d.attempt_id, question: cau.id, response });
    dangRef.current = false;
    setDang(false);
    const dl = r.data;
    if (dl && (r.ok || r.errors[0]?.code === "het_gio_cau")) {
      const moi = apDungKetQuaLuu(d, cau.id, response, dl);
      deRef.current = moi;
      setNhacNhanh(dl.fast);
      setHetGioCau(dl.timed_out);
      setDe(moi);
      setLech(tinhLech(dl.server_now, Date.now()));
      setBay(Date.now());
      setMan(manHinhTuDe(moi));
      setChoice(null);
      setSo("");
      setTep({ s: "yen" });
      setLoi(null);
      setMat(false);
      return;
    }
    const l = r.errors[0] ?? LOI_MANG;
    if (laLoiTamThoi(l)) { setMat(true); setLoi(l); return; }          // giữ nguyên câu trả lời đang nhập, cho thử lại
    if (l.code === "het_gio" || l.code === "da_nop" || l.code === "qua_han_nop") return ketThuc(l);
    if (l.code === "sai_thu_tu" || l.code === "da_tra_loi") { setLoi(l); void taiDe("lay-de"); return; }   // lệch trạng thái: lấy lại từ máy chủ
    if (response === null && l.code === "dap_an_khong_hop_le") return;   // gửi bỏ trống hơi sớm so với đồng hồ máy chủ: nhịp sau gửi lại, không báo lỗi
    setLoi(l);
  }, [ketThuc, taiDe]);

  /** Thử lại việc vừa thất bại vì mất mạng (cùng câu trả lời đã nhập, không mất gì). */
  const thuLai = useCallback(() => {
    const l = lanCuoi.current;
    if (!l) return;
    if (l.loai === "tai") void taiDe(l.hd);
    else if (l.loai === "nop") void nop();
    else void luuCau(l.cau, l.response);
  }, [luuCau, nop, taiDe]);

  // Nhịp 1 giây: cập nhật hiển thị, tự nộp khi hết giờ, tự đánh dấu hết giờ câu.
  useEffect(() => {
    if (man !== "dangLam" && man !== "xacNhan") return;
    const h = setInterval(() => setBay(Date.now()), 1000);
    return () => clearInterval(h);
  }, [man]);
  const conLai = de ? conLaiGiay(de.deadline_at, lech, bay) : 0;
  const conCau = de && man === "dangLam" ? conLaiCauGiay(de, lech, bay) : null;
  const cau = de && man === "dangLam" ? cauHienTai(de) : null;
  useEffect(() => {
    if (de && (man === "dangLam" || man === "xacNhan") && conLai <= 0 && !dangRef.current && !mat) void nop();
  }, [conLai, de, man, mat, nop]);
  useEffect(() => {
    // Hết giờ một câu (cộng 1 giây dự phòng): gửi bỏ trống để máy chủ ghi hết giờ và chuyển câu. Máy chủ mới là bên quyết định.
    if (cau && conCau !== null && conCau < -1 && !dangRef.current && !mat) void luuCau(cau, null);
  }, [cau, conCau, luuCau, mat]);

  // Rời tab: chỉ đếm và báo, không bao giờ chặn.
  useEffect(() => {
    const h = () => {
      if (document.hidden) { hidden.current.dem += 1; return; }
      const d = deRef.current;
      if (d && hidden.current.dem > hidden.current.daGui && !d.submitted_at) {
        hidden.current.daGui = hidden.current.dem;
        void goi("bao-co", { attempt: d.attempt_id, tab_hidden: hidden.current.dem });
      }
    };
    document.addEventListener("visibilitychange", h);
    return () => document.removeEventListener("visibilitychange", h);
  }, []);

  // Có mạng lại: lấy bài từ máy chủ (đồng hồ vẫn chạy ở máy chủ trong lúc mất mạng).
  useEffect(() => {
    const h = () => { if (mat) thuLai(); };
    window.addEventListener("online", h);
    return () => window.removeEventListener("online", h);
  }, [mat, thuLai]);

  const chonTep = async (f: File | null) => {
    if (!f || !cau || !de) return;
    const gio = await docThoiLuong(f);
    const sai = kiemTraTep({ size: f.size, type: f.type, name: f.name }, gio);
    if (sai) return setTep({ s: "loi", ten: f.name, loi: sai });
    setTep({ s: "tai", ten: f.name });
    // AV1 (ASVS 14.2.8): gỡ vị trí, tên máy và siêu dữ liệu khác ngay trên máy học sinh; bản gốc không rời máy.
    let sach: Blob;
    try {
      const { goSieuDuLieu } = await import("@/lib/lam_bai/sieu_du_lieu");
      const { thuNhoAnh } = await import("@/lib/lam_bai/thu_nho_anh");
      const anh = await thuNhoAnh(f);   // QM5: ảnh lớn được thu nhỏ ngay trên máy, cùng kiểu tệp
      sach = new Blob([goSieuDuLieu(f.type, new Uint8Array(await anh.arrayBuffer())) as Uint8Array<ArrayBuffer>], { type: f.type });
    } catch {
      return setTep({ s: "loi", ten: f.name, loi: { code: "tai_len_loi", params: {} } });
    }
    const u = await goi<{ client_token: string; pathname: string; path: string }>("tai-len", { attempt: de.attempt_id, question: cau.id, type: f.type, size: sach.size });
    if (!u.ok || !u.data) return setTep({ s: "loi", ten: f.name, loi: u.errors[0] ?? LOI_MANG });
    try {
      // Tải thẳng lên kho riêng tư (Vercel Blob) bằng token ngắn hạn chỉ cho đúng đường dẫn này.
      const { put } = await import("@vercel/blob/client");   // chỉ tải thư viện khi có bài MEDIA
      await put(u.data.pathname, sach, { access: "private", token: u.data.client_token, contentType: f.type });
    } catch {
      return setTep({ s: "loi", ten: f.name, loi: { code: "tai_len_loi", params: {} } });
    }
    // Máy chủ xem tệp thật trên kho rồi ghi sổ; chỉ khi đó lưu câu mới nhận tệp.
    const x = await goi<{ path: string }>("xac-nhan-tep", { attempt: de.attempt_id, question: cau.id, path: u.data.path });
    if (!x.ok) return setTep({ s: "loi", ten: f.name, loi: x.errors[0] ?? LOI_MANG });
    setTep({ s: "xong", ten: f.name, media: { path: u.data.path, media: loaiMedia(f.type), ...(gio !== null ? { duration_s: Math.round(gio * 10) / 10 } : {}) } });
  };

  const phut = moTaConLai(conLai);
  const dongHo = man === "dangLam" || man === "xacNhan" ? (
    <p className="lb-gio" aria-live="off">{t.ghep((t) => `${phut.loai === "phut" ? t("lam.conLai", { phut: phut.phut }) : phut.loai === "duoi1" ? t("lam.conDuoi1") : t("lam.hetGio")} · ${t("lam.han", { gio: gioVn(de?.deadline_at ?? thuThach.closesAt) })}`)}</p>
  ) : null;
  const thongLoi = (mat || loi) && (
    <div className="notice notice-err" role="alert">
      <p>{mat ? t.giu("lam.matMang") : moTa(loi as Loi)}</p>
      {mat && <NutGui type="button" className="btn btn-secondary" dang={dang} onClick={thuLai}>{t.giu("lam.thuLai")}</NutGui>}
    </div>
  );

  // ---------------------------------------------------------------- màn hình
  if (man === "gioiThieu") {
    return (
      <div className="lam-bai">
        <div className="page-head">
          <h1>{thuThach.title || t.giu("gioiThieu.title")}</h1>
          <p className="muted">{clbTen}</p>
          <p className="lede">{t.giu("gioiThieu.quyetDinh")}</p>
        </div>
        <ul className="plain-list">
          <li>{thuThach.kind === "QUIZ" ? t.giu("gioiThieu.quiz") : t.giu("gioiThieu.media")}</li>
          <li>{t.ghep((t) => `${t("gioiThieu.thoiGian", { phut: Math.round(thuThach.durationSec / 60) })}${thuThach.perQuestionSec ? ` ${t("gioiThieu.moiCau", { giay: thuThach.perQuestionSec })}` : ""}`)}</li>
          <li>{t.giu("gioiThieu.motLan")}</li>
          <li>{t.giu("gioiThieu.matMang")}</li>
        </ul>
        {thuThach.firstSessionCheck && <div className="notice notice-info" role="status"><p>{t.giu("gioiThieu.buoiDau")}</p></div>}
        {thongLoi}
        {choBatDau
          ? <div className="row-actions"><NutGui type="button" className="btn btn-primary" dang={dang} onClick={() => void taiDe("bat-dau")}>{t.giu("gioiThieu.batDau")}</NutGui></div>
          : <div className="notice notice-info"><p>{t.giu("gioiThieu.chuaMo")}</p></div>}
      </div>
    );
  }
  if (man === "dangTai") {
    return <div className="lam-bai"><p role="status">{t.giu("lam.dangTai")}</p>{thongLoi}</div>;
  }
  if (man === "daNop") {
    return (
      <div className="lam-bai">
        <div className="page-head"><h1>{quaHan ? t.giu("daNop.hetGio") : t.giu("daNop.title")}</h1><p className="muted">{clbTen}</p></div>
        <div className="notice notice-ok" role="status"><p>{t.giu("daNop.body")}</p></div>
        {lamLai && (
          <div className="notice notice-info">
            <p><strong>{t.giu("daNop.lamLaiTitle")}</strong></p>
            <p>{t.giu("daNop.lamLaiBody")}</p>
            <div className="row-actions"><NutGui type="button" className="btn btn-secondary" dang={dang} onClick={() => { setLamLai(false); setNhacNhanh(false); setHetGioCau(false); void taiDe("bat-dau"); }}>{t.giu("daNop.lamLai")}</NutGui></div>
          </div>
        )}
        {thongLoi}
      </div>
    );
  }
  if (!de) return null;
  const td = tienDo(de);
  if (man === "xacNhan") {
    return (
      <div className="lam-bai">
        {dongHo}
        <div className="page-head"><h1>{t.giu("xacNhan.title")}</h1><p className="lede">{t.giu("xacNhan.body")}</p></div>
        {nhacNhanh && <div className="notice notice-info" role="status"><p>{t.giu("lam.nhacNhanh")}</p></div>}
        {hetGioCau && <div className="notice notice-info" role="status"><p>{t.giu("lam.hetGioCau", { giay: de.per_question_sec ?? 0 })}</p></div>}
        {thongLoi}
        <div className="row-actions"><NutGui type="button" className="btn btn-primary" dang={dang} onClick={() => void nop()}>{t.giu("xacNhan.nop")}</NutGui></div>
      </div>
    );
  }
  if (!cau) return null;
  const soCau = td.xong + 1;
  const cuoi = soCau === td.tong;
  const traLoi = thanTraLoi(cau, { choice, so, media: tep.media ?? null });
  const conThieu = tep.s === "tai" ? "dangTai" : traLoi !== null ? null : cau.kind === "mcq" ? "chon" : cau.kind === "numeric" ? "so" : "tep";
  const gui = (e: React.FormEvent) => { e.preventDefault(); setBamThieu(conThieu !== null); if (conThieu === null && traLoi !== null) void luuCau(cau, traLoi); };
  return (
    <div className="lam-bai">
      {dongHo}
      <p className="lb-tien-do">{t.giu("lam.cauSo", { so: soCau, tong: td.tong })}</p>
      {nhacNhanh && <div className="notice notice-info" role="status"><p>{t.giu("lam.nhacNhanh")}</p></div>}
      {hetGioCau && <div className="notice notice-info" role="status"><p>{t.giu("lam.hetGioCau", { giay: de.per_question_sec ?? 0 })}</p></div>}
      <form onSubmit={gui} className="lb-cau" aria-labelledby="lb-de">
        <p id="lb-de" className="lb-stem">{cau.body.stem}</p>
        {cau.kind === "mcq" && (
          <fieldset className="lb-lua-chon">
            <legend className="sr-only">{t.giu("lam.chonDapAn")}</legend>
            {(cau.body.options ?? []).map((o) => (
              <label key={o.id} className="lua-chon">
                <input type="radio" name="dapan" value={o.id} checked={choice === o.id} onChange={() => setChoice(o.id)} disabled={dang} />
                <span>{o.text}</span>
              </label>
            ))}
          </fieldset>
        )}
        {cau.kind === "numeric" && (
          <div className="field">
            <label htmlFor="lb-so">{t.giu("lam.dapSo")}</label>
            <input id="lb-so" type="text" inputMode="decimal" autoComplete="off" value={so} onChange={(e) => setSo(e.target.value)} disabled={dang} />
            <span className="hint">{t.giu("lam.dapSoHint")}</span>
          </div>
        )}
        {cau.kind === "upload" && (
          <div className="field">
            <label htmlFor="lb-tep">{t.giu("media.chon")}</label>
            <input id="lb-tep" type="file" accept="video/*,image/*" capture="environment" disabled={dang || tep.s === "tai"} onChange={(e) => void chonTep(e.target.files?.[0] ?? null)} />
            <span className="hint">{t.giu("media.hint")}</span>
            {tep.s === "tai" && <p role="status">{t.giu("media.dangTai")}</p>}
            {tep.s === "xong" && <p role="status">{t.giu("media.xong", { ten: tep.ten ?? "" })}</p>}
            {tep.s === "loi" && tep.loi && <p className="field-error" role="alert">{moTa(tep.loi)}</p>}
          </div>
        )}
        {conCau !== null && conCau <= 15 && <p className="lb-gio-cau" role="status">{conCau > 0 ? t.giu("lam.conCau", { giay: conCau }) : t.giu("lam.sapHetGioCau")}</p>}
        {cau.kind !== "upload" && de.per_question_sec && <p className="hint">{t.giu("lam.moiCau", { giay: de.per_question_sec })}</p>}
        {thongLoi}
        {bamThieu && conThieu && <p id="lb-thieu" className="field-error" role="alert">{t.giu(`thieu.${conThieu}`)}</p>}
        <div className="row-actions">
          <NutGui className="btn btn-primary" dang={dang} aria-describedby={bamThieu && conThieu ? "lb-thieu" : undefined}>{cuoi ? t.giu("lam.luuCuoi") : t.giu("lam.luuTiep")}</NutGui>
        </div>
      </form>
    </div>
  );
}
