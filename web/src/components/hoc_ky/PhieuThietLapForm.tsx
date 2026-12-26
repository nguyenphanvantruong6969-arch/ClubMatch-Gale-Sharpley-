"use client";
import NutGui from "@/components/ui/NutGui";
import { useState, type ReactNode } from "react";
import { phanLoai, type LoaiThuThach, type PhieuThietLap } from "@/lib/hoc_ky/loai_clb";

export interface NhanPhieu {
  lich: ReactNode; lichViDu: string; moNhom: ReactNode; co: ReactNode; khong: ReactNode; choToiDa: ReactNode; lyDo: ReactNode; lyDoHint: ReactNode; phong: ReactNode; thanhVien: ReactNode; kyNang: ReactNode;
  thuThach: ReactNode; thuThachTen: Record<LoaiThuThach, ReactNode>; diemSan: ReactNode; diemSanHint: ReactNode; loaiTuDong: ReactNode; luu: ReactNode; canDuyet: ReactNode;
  loaiTen: Record<string, ReactNode>; lyDoLoai: Record<string, ReactNode>; loi: Record<string, string>;
}

/** Phiếu 5 câu hỏi. Loại CLB hiện NGAY khi điền (cùng hàm `phanLoai` với phía máy chủ) kèm lý do; máy chủ tính lại khi lưu. */
export default function PhieuThietLapForm({ action, clubId, locale, org, khoi, nhan, bd }: {
  action: (f: FormData) => void | Promise<void>; clubId: string; locale: string; org: string; khoi: boolean; nhan: NhanPhieu; bd: Partial<PhieuThietLap>;
}) {
  const [moNhom, setMoNhom] = useState(bd.moNhom ?? false);
  const [canKyNang, setCanKyNang] = useState(bd.canKyNang ?? false);
  const [cho, setCho] = useState(String(bd.sucChuaToiDa ?? ""));
  const [lyDo, setLyDo] = useState(bd.lyDoGioiHan ?? "");
  const [phong, setPhong] = useState(String(bd.sucChuaPhong ?? ""));
  const [thanhVien, setThanhVien] = useState(String(bd.soThanhVienToiThieu ?? ""));
  const [thuThach, setThuThach] = useState<LoaiThuThach | "">(bd.loaiThuThach ?? "");
  const [diemSan, setDiemSan] = useState(String(bd.diemSan ?? ""));
  const [daSua, setDaSua] = useState(false);
  const so = (v: string) => (v.trim() === "" ? null : Number(v));
  const kq = phanLoai({
    lichSinhHoat: "", moNhom, sucChuaToiDa: so(cho), lyDoGioiHan: lyDo, sucChuaPhong: so(phong), soThanhVienToiThieu: Number(thanhVien),
    canKyNang, loaiThuThach: thuThach || undefined, diemSan: diemSan.trim() === "" ? undefined : Number(diemSan),
  });
  const dis = khoi;
  return (
    <form action={action} className="form-grid" onChange={() => setDaSua(true)}>
      <input type="hidden" name="clubId" value={clubId} />
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="org" value={org} />
      <div className="field">
        <label htmlFor={`lich-${clubId}`}>{nhan.lich}</label>
        <input id={`lich-${clubId}`} name="lich" type="text" className="be-vua" placeholder={nhan.lichViDu} defaultValue={bd.lichSinhHoat ?? ""} disabled={dis} required maxLength={200} />
      </div>
      <fieldset className="field">
        <legend>{nhan.moNhom}</legend>
        <div className="radio-row">
          <label><input type="radio" name="moNhom" value="co" checked={moNhom} onChange={() => setMoNhom(true)} disabled={dis} />{nhan.co}</label>
          <label><input type="radio" name="moNhom" value="khong" checked={!moNhom} onChange={() => setMoNhom(false)} disabled={dis} />{nhan.khong}</label>
        </div>
      </fieldset>
      {moNhom ? (
        <div className="field">
          <label htmlFor={`phong-${clubId}`}>{nhan.phong}</label>
          <input id={`phong-${clubId}`} name="phong" type="number" className="be-so" min={1} step={1} inputMode="numeric" value={phong} onChange={(e) => setPhong(e.target.value)} disabled={dis} required />
        </div>
      ) : (
        <>
          <div className="field">
            <label htmlFor={`cho-${clubId}`}>{nhan.choToiDa}</label>
            <input id={`cho-${clubId}`} name="cho" type="number" className="be-so" min={1} step={1} inputMode="numeric" value={cho} onChange={(e) => setCho(e.target.value)} disabled={dis} required />
          </div>
          <div className="field">
            <label htmlFor={`lydo-${clubId}`}>{nhan.lyDo}</label>
            <input id={`lydo-${clubId}`} name="lyDo" type="text" value={lyDo} onChange={(e) => setLyDo(e.target.value)} disabled={dis} required maxLength={200} />
            <span className="hint">{nhan.lyDoHint}</span>
          </div>
        </>
      )}
      <div className="field">
        <label htmlFor={`tv-${clubId}`}>{nhan.thanhVien}</label>
        <input id={`tv-${clubId}`} name="thanhVien" type="number" className="be-so" min={1} step={1} inputMode="numeric" value={thanhVien} onChange={(e) => setThanhVien(e.target.value)} disabled={dis} required />
      </div>
      {!moNhom && (
        <fieldset className="field">
          <legend>{nhan.kyNang}</legend>
          <div className="radio-row">
            <label><input type="radio" name="kyNang" value="co" checked={canKyNang} onChange={() => setCanKyNang(true)} disabled={dis} />{nhan.co}</label>
            <label><input type="radio" name="kyNang" value="khong" checked={!canKyNang} onChange={() => setCanKyNang(false)} disabled={dis} />{nhan.khong}</label>
          </div>
        </fieldset>
      )}
      {!moNhom && canKyNang && (
        <>
          <div className="field">
            <label htmlFor={`tt-${clubId}`}>{nhan.thuThach}</label>
            <select id={`tt-${clubId}`} name="thuThach" value={thuThach} onChange={(e) => setThuThach(e.target.value as LoaiThuThach | "")} disabled={dis} required>
              <option value="" />
              {(Object.keys(nhan.thuThachTen) as LoaiThuThach[]).map((k) => (<option key={k} value={k}>{nhan.thuThachTen[k]}</option>))}
            </select>
          </div>
          <div className="field">
            <label htmlFor={`ds-${clubId}`}>{nhan.diemSan}</label>
            <input id={`ds-${clubId}`} name="diemSan" type="number" className="be-so" min={0} max={10} step={1} inputMode="numeric" value={diemSan} onChange={(e) => setDiemSan(e.target.value)} disabled={dis} required />
            <span className="hint">{nhan.diemSanHint}</span>
          </div>
        </>
      )}
      <div className="type-reason" aria-live="polite">
        <strong>{nhan.loaiTuDong}: {kq.loai ? nhan.loaiTen[kq.loai] : "…"}</strong>
        {kq.lyDo && <span>{nhan.lyDoLoai[kq.lyDo]}</span>}
        {kq.canDuyet && <span>{nhan.canDuyet}</span>}
        {daSua && kq.loi.length > 0 && <ul>{kq.loi.map((l) => (<li key={l.code}>{nhan.loi[l.code] ?? nhan.loi.loi_chung}</li>))}</ul>}
      </div>
      {!dis && <div className="row-actions"><NutGui className="btn btn-primary">{nhan.luu}</NutGui></div>}
    </form>
  );
}
