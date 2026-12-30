import { ngayGio } from "@/i18n/ngay_gio";
import EmptyState from "@/components/ui/EmptyState";
import LienKet from "@/components/LienKet";
import HinhDi from "@/components/ui/HinhDi";
import ChangHocKy from "@/components/hoc_ky/ChangHocKy";
import type { ReactNode } from "react";
import type { Dich } from "@/i18n/giu_cho";
import type { Clb, HocKy } from "@/lib/hoc_ky/du_lieu";
import { hrefCong } from "@/lib/portal/dieu_huong";
import type { NhomHocKy, XepTrang } from "@/lib/portal/trang_giao_vien";

const ngayNghi = ngayGio("vi", (l) => ({ day: "numeric", month: l === "en" ? "short" : "numeric", timeZone: "UTC" }));

export type SoLieuClb = { so_em: number; so_buoi: number; can_xem: number };
export type DuLieuTrang = {
  locale: string;
  org: string;
  xep: XepTrang;
  terms: HocKy[];
  chuNhiem: boolean;
  /** day_id → tên buổi sinh hoạt. */
  buoi: Map<string, string>;
  /** `null` hoặc thiếu = không đọc được số liệu; không bao giờ hiện 0 thay cho nó. */
  soLieu: Map<string, SoLieuClb | null>;
  /** BN1, NC1: buổi nghỉ sắp tới theo câu lạc bộ; `ngay` là YYYY-MM-DD, `chung` là nhà trường cho nghỉ. */
  nghi?: Map<string, { ngay: string; chung: boolean }>;
  /** Học kỳ mà trang Sự kiện mở; chỉ hàng của học kỳ đó có liên kết sự kiện. */
  hkSuKien?: string;
  /** Chữ trong namespace `hocKy`. */
  nhan: Dich;
  /** Phiếu thiết lập sửa được (SETUP, PRECHECK). */
  phieu?: (c: Clb) => ReactNode;
  /** XT1: giới thiệu với học sinh; thiếu khi không đọc được. `gon` = sau kiểm tra trước (gấp, chữ nhẹ). */
  gioiThieu?: (c: Clb, gon: boolean) => ReactNode;
  /** Nhu cầu và ô tăng chỗ (DEMAND_REVIEW). */
  tangCho?: (c: Clb) => ReactNode;
};

/** GV1: phần thân trang đầu của giáo viên, theo giai đoạn của từng học kỳ. */
export default function TrangGiaoVienView({ d }: { d: DuLieuTrang }) {
  const { locale, org, xep, nhan } = d;
  const cong = (duong: string) => hrefCong(locale, `/t/${org}${duong}`);
  const coClb = xep.hienTai.length + xep.luuTru.length > 0;
  const lop = d.chuNhiem && (
    <p className="gv-lk">
      <LienKet className={coClb ? "cham" : "btn btn-primary"} href={cong("/lop")}>{nhan.giu("giaoVien.lopChuNhiemLink")}</LienKet>
    </p>
  );
  // Một nút chính mỗi màn hình: nhiều câu lạc bộ thì các hàng ngang nhau.
  const mot = xep.hienTai.filter((g) => g.nhom === "dangChay").reduce((n, g) => n + g.clb.length, 0) === 1;

  const phieuDoc = (c: Clb) => {
    const sa = c.setup_answers as Record<string, unknown>;
    const moNhom = c.type === "FREE";
    const dong: [string, unknown][] = [
      ["lich", sa.lich_sinh_hoat],
      ["loai", nhan.giu(`loai.${c.type}`)],
      ["moNhom", nhan.giu(moNhom ? "chung.co" : "chung.khong")],
      ...(moNhom ? [["phong", c.room_capacity] as [string, unknown]] : [["cho", c.capacity], ["lyDo", sa.ly_do_gioi_han]] as [string, unknown][]),
      ["thanhVien", c.min_members],
      ...(c.type === "SELECTIVE"
        ? [["thuThach", sa.loai_thu_thach ? nhan.giu(`giaoVien.thuThach.${sa.loai_thu_thach}`) : ""], ["diemSan", sa.diem_san]] as [string, unknown][]
        : []),
    ];
    return (
      <details className="gy-mo gv-yen">
        <summary>{nhan.giu("giaoVien.phieu.tieuDe")}<span className="visually-hidden"> {c.name}</span></summary>
        <dl className="gv-phieu">
          {dong.map(([k, v]) => (
            <div key={k}>
              <dt>{nhan.giu(`giaoVien.phieu.${k}`)}</dt>
              <dd>{v === null || v === undefined || v === "" ? nhan.giu("giaoVien.phieu.trong") : v as ReactNode}</dd>
            </div>
          ))}
        </dl>
      </details>
    );
  };

  const hangDangChay = (g: NhomHocKy, c: Clb) => {
    const so = d.soLieu.get(c.id);
    return (
      <li key={c.id} className="gv-hang">
        <div className="gv-dau">
          <h3>{c.name}</h3>
          <p className="nhan-manh">{d.buoi.get(c.day_id) ?? nhan.giu("giaoVien.phieu.trong")}</p>
          {d.nghi?.has(c.id) && <p className="nhan-manh">{nhan.ghep((t, l) => t(d.nghi!.get(c.id)!.chung ? "giaoVien.truongNghiBuoi" : "giaoVien.nghiBuoi", { ngay: ngayNghi(`${d.nghi!.get(c.id)!.ngay}T00:00:00Z`, l) }))}</p>}
        </div>
        <LienKet className={mot ? "btn btn-primary btn-hang gv-chinh" : "link-btn gv-chinh"} href={cong(`/diem-danh/${c.id}`)}>
          {nhan.giu("giaoVien.diemDanh")}<span className="visually-hidden"> {c.name}</span>
        </LienKet>
        {so && (
          <p className="gv-so">
            <span>{nhan.giu("giaoVien.tomTat", { em: so.so_em, buoi: so.so_buoi })}</span>
            <span className={so.can_xem > 0 ? "gv-can" : undefined}>{so.can_xem > 0 ? nhan.giu("giaoVien.canXem", { n: so.can_xem }) : nhan.giu("giaoVien.khongAiVang")}</span>
          </p>
        )}
        <div className="gv-cuoi">
          <p className="gv-lk gv-loi">
            <LienKet className="cham" href={`${cong("/danh-sach")}?hk=${g.hk.id}`}><HinhDi ten="danhSach" />{nhan.giu("giaoVien.lienKet.danhSach")}</LienKet>
            <LienKet className="cham" href={cong(`/thong-bao-clb/${c.id}`)}><HinhDi ten="thongBaoClb" />{nhan.giu("giaoVien.lienKet.thongBao")}</LienKet>
            {g.hk.id === d.hkSuKien && <LienKet className="cham" href={cong("/su-kien")}><HinhDi ten="suKien" />{nhan.giu("giaoVien.lienKet.suKien")}</LienKet>}
            <LienKet className="cham" href={cong(`/ho-so-clb/${c.id}`)}><HinhDi ten="hoSo" />{nhan.giu("giaoVien.lienKet.hoSo")}</LienKet>
          </p>
          {phieuDoc(c)}
          {d.gioiThieu?.(c, true)}
        </div>
      </li>
    );
  };

  // Nhiều câu lạc bộ cần phiếu: chỉ phiếu đầu tiên chưa điền mở sẵn, để trang có một nút «Lưu phiếu».
  const daDien = (c: Clb) => !!(c.setup_answers as Record<string, unknown>).lich_sinh_hoat;
  const thietLap = (g: NhomHocKy, c: Clb) => {
    const noiDung = (
      <>
        {d.phieu?.(c)}
        {d.gioiThieu?.(c, false)}
      </>
    );
    if (g.clb.length < 2) return noiDung;
    return (
      <details className="hang-gap gv-gap" open={c.id === g.clb.find((x) => !daDien(x))?.id}>
        <summary><span>{nhan.giu("giaoVien.phieu.tieuDe")}<span className="visually-hidden"> {c.name}</span></span><span className="hang-gap-tt">{nhan.giu(daDien(c) ? "giaoVien.phieu.daDien" : "giaoVien.phieu.trong")}</span></summary>
        <div className="hang-gap-than">{noiDung}</div>
      </details>
    );
  };

  const hang = (g: NhomHocKy, c: Clb) => (
    <li key={c.id} className="gv-hang">
      <h3>{c.name}</h3>
      {g.nhom === "nhuCau" && d.tangCho?.(c)}
      {g.nhom === "thietLap" ? (
        <>
          <p className="muted">{nhan.giu(`loai.${c.type}`)}</p>
          {thietLap(g, c)}
        </>
      ) : (
        <>
          {g.nhom === "cho" && c.type === "SELECTIVE" && (
            <p className="gv-lk"><LienKet className="cham" href={cong(`/thu-thach/${c.id}`)}>{nhan.giu("giaoVien.lienKet.thuThach")}</LienKet></p>
          )}
          <div className="gv-cuoi">
            {phieuDoc(c)}
            {d.gioiThieu?.(c, true)}
          </div>
        </>
      )}
    </li>
  );

  return (
    <>
      {!coClb && <EmptyState tieuDe={nhan.giu("giaoVien.chuaCo")} moTa={nhan.giu("giaoVien.chuaCoMoTa")} />}
      {!coClb && lop}
      {xep.hienTai.map((g) => (
        <section key={g.hk.id} className="section" aria-labelledby={`hk-${g.hk.id}`}>
          <h2 id={`hk-${g.hk.id}`}>{g.hk.name}</h2>
          <ChangHocKy phase={g.hk.phase} t={nhan} vai="giaoVien" lop="tt-ngang" />
          <p className="muted">{nhan.giu(`giaoVien.cho.${g.hk.phase}`)}</p>
          {g.nhom === "nhuCau" && g.clb.some((c) => c.capacity !== null) && <p className="muted">{nhan.giu("nhuCau.moTa")}</p>}
          {g.nhom === "dangChay" && g.clb.some((c) => !d.soLieu.get(c.id)) && <p>{nhan.giu("giaoVien.chuaTaiSo")}</p>}
          <ul className="gv-ds">{g.clb.map((c) => (g.nhom === "dangChay" ? hangDangChay(g, c) : hang(g, c)))}</ul>
        </section>
      ))}
      {xep.luuTru.length > 0 && (
        <details className="gy-mo gv-truoc">
          <summary>{nhan.giu("giaoVien.hocKyTruoc")}</summary>
          <ul className="gv-ds">
            {xep.luuTru.flatMap((g) => g.clb.map((c) => (
              <li key={c.id} className="gv-hang">
                <p className="gv-lk">
                  <LienKet className="cham" href={cong(`/ho-so-clb/${c.id}`)}>{nhan.giu("giaoVien.hoSoCu", { clb: c.name, hk: g.hk.name })}</LienKet>
                </p>
              </li>
            )))}
          </ul>
        </details>
      )}
      {coClb && lop}
    </>
  );
}
