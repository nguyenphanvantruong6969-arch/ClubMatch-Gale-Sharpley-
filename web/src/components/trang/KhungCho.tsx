"use client";

import { useParams, usePathname } from "next/navigation";
import { useLocale } from "next-intl";
import { useTranslations } from "@/i18n/dich";
import { createElement, Fragment, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import PortalTabs, { type TabCong } from "@/components/PortalTabs";
import { chuGia, coThat, docHinh, type Nut } from "@/lib/giao_dien/hinh_khung";
import { khoaTrang, khungCua, type HinhKhung, type Khung } from "@/lib/giao_dien/khung_cho";
import { tabGiaoVien, tabHocSinh, tabQuanTri } from "@/lib/portal/tab_cong";
import "./KhungCho.css";

/** Một vạch thay cho một dòng chữ; `r` là bề rộng tính theo phần trăm chỗ chứa. */
const V = ({ r = 60, cao }: { r?: number; cao?: "to" | "nut" }) => <span className={`skel-v${cao ? ` is-${cao}` : ""}`} style={{ inlineSize: `${r}%` }} />;
const lap = (n: number, f: (i: number) => ReactNode) => Array.from({ length: n }, (_, i) => f(i));
const R = [62, 44, 70, 52, 58, 40, 66, 48];

const HANG = (n: number) => <div className="kc-ds">{lap(n, (i) => <div key={i} className="kc-hang"><span><V r={R[i % 8]} /><V r={R[(i + 3) % 8] - 18} /></span><V r={100} /></div>)}</div>;
const HINH: Record<HinhKhung, () => ReactNode> = {
  chon: () => <><V r={40} /><div className="kc-the">{lap(4, (i) => <div key={i} className="kc-o"><V r={R[i]} cao="to" /><V r={30} /><V r={85} /></div>)}</div></>,
  // Mọi kết quả cùng một hình: khung chờ không được hé lộ em có chỗ hay chưa.
  ketQua: () => <>{lap(2, (i) => <div key={i} className="kc-khoi"><V r={24} /><div className="kc-o"><V r={50} cao="to" /><V r={70} /></div></div>)}</>,
  hang: () => HANG(5),
  // PM3: số chưa đọc, nút đọc hết, hàng cài đặt, tiêu đề nhóm rồi mới tới thông báo đầu tiên.
  thongBao: () => <div className="kc-tb"><V r={34} /><span className="kc-hep"><V r={52} cao="nut" /></span><div className="kc-ds kc-cai"><V r={48} /></div><V r={24} cao="to" />{HANG(4)}</div>,
  diemDanh: () => <><V r={34} cao="to" /><div className="kc-ds">{lap(8, (i) => <div key={i} className="kc-hang is-cham"><span><V r={R[i]} /><V r={26} /></span><i /><i /><i /></div>)}</div></>,
  bang: () => <><V r={45} /><div className="kc-ds"><div className="kc-hang is-dau"><V r={40} /><V r={70} /><V r={70} /></div>{lap(6, (i) => <div key={i} className="kc-hang is-bang"><V r={R[i]} /><V r={50} /><V r={50} /></div>)}</div></>,
  haiCot: () => <><V r={38} cao="to" /><V r={70} /><V r={44} cao="nut" />{HANG(3)}</>,
  chu: () => <><V r={90} /><V r={82} /><V r={56} />{lap(3, (i) => <div key={i} className="kc-truong"><V r={24} /><V r={100} cao="nut" /></div>)}</>,
};

const HAI_COT = new Set<HinhKhung>(["haiCot", "ketQua", "diemDanh"]);

const CHU = (n: number, key: number, motDong = false) => <span key={key} className={`skel-chu${motDong ? " is-mot" : ""}`} data-c={chuGia(n)} />;
/**
 * SK1: vẽ một nút của hình rút từ trang thật, bằng đúng thẻ và lớp của trang đó nên CSS của trang tự đặt hàng, cột và khoảng cách.
 * Tên trang và thanh mục là phần thật; mọi phần khác `inert` (không đọc, không focus, không bấm được).
 */
function veNut(n: Nut, key: number, that: { ten: ReactNode; tab: ReactNode }, trongVach = false): ReactNode {
  if (n.the === "@") return <Fragment key={key}>{that.tab}</Fragment>;
  if (n.the === "h1" && that.ten) return <h1 key={key}>{that.ten}</h1>;
  if (!n.the) return CHU(n.chu ?? 1, key);
  const vach = !trongVach && (n.the === "h1" || !coThat(n));
  const con = n.con.map((c, i) => veNut(c, i, that, trongVach || vach));
  return createElement(n.the, {
    key, className: [n.lop, vach && "skel-nhom"].filter(Boolean).join(" ") || undefined,
    ...(vach ? { inert: true, "aria-hidden": true } : {}),
    ...(n.the === "button" ? { type: "button" } : {}),
    ...(n.kieu ? { style: n.kieu } : {}),
  }, ...(n.chu ? [CHU(n.chu, -1, n.motDong)] : []), ...con);
}

let lanCuoi = -1e9;
const khongDoi = () => () => {};

/** Phần chữ thật: thanh mục của cổng, tính được từ địa chỉ. */
function mucCong(khung: Khung, khoa: string, locale: string, org: string, term: string, nhan: Record<string, ReactNode>): TabCong[] | null {
  const t = (k: string) => nhan[k] ?? "";
  if (!khung.tab || !org) return null;
  if (khoa.startsWith("s")) return tabHocSinh(locale, org, khung.tab as "dangKy", t);
  if (khoa.startsWith("t")) return tabGiaoVien(locale, org, khung.tab as "clb", t, khung.tab === "diemDanh");
  return tabQuanTri(locale, org, term, khung.tab as "hocKy", t);
}

/**
 * PX29: khung chờ vẽ đúng hình của trang sắp hiện. Tên trang và thanh mục là chữ thật, chỉ dữ liệu là vạch.
 * `bang`: hình rút từ trang thật (SK1). Trang chưa có hình trong bảng thì dùng hình chung theo nhóm (`khung.hinh`).
 * `ngoai`: khung của cả cổng (trong lúc soát đồng ý điều khoản); khung bên trong tiếp ngay sau nó nên không mờ dần lại từ đầu.
 */
export default function KhungCho({ khoa: khoaSan, ten, nhanTab, bang, ngoai = false }: { khoa?: string; bang?: Record<string, string>; ten: Record<string, ReactNode>; nhanTab: Record<string, ReactNode>; ngoai?: boolean }) {
  const t = useTranslations("a11y");
  const ngonNgu = useLocale();
  const duong = usePathname();
  const p = useParams<{ org?: string; term?: string }>();
  const khoa = khoaSan ?? khoaTrang(duong ?? "");
  const khung = khungCua(khoa);
  const tuMayChu = useSyncExternalStore(khongDoi, () => false, () => true);
  const [ngay] = useState(tuMayChu && !ngoai);
  const goc = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (performance.now() - lanCuoi < 100) goc.current?.classList.add("la-ngay");
    return () => { lanCuoi = performance.now(); };
  }, []);

  const term = p?.term ?? "";
  const muc = mucCong(khung, khoa, ngonNgu, p?.org ?? "", term, nhanTab);
  const tenTrang = khung.ten ? ten[khung.ten] : undefined;
  const ve = khung.ve ? <div className="crumb kc-ve skel-nhom" aria-hidden="true"><V r={100} /></div> : null;
  const tab = muc ? <PortalTabs rong={khoa.startsWith("a")} nhanVung={String(nhanTab.label ?? "")} muc={muc} /> : null;
  // Trang của giáo viên và học sinh: thanh mục rồi tới lối về; trang quản trị thì ngược lại.
  const dau = khoa.startsWith("a") ? <>{ve}{tab}</> : <>{tab}{ve}</>;
  const hinh = bang?.[khoa];
  const nut = useMemo(() => (hinh ? docHinh(hinh) : null), [hinh]);
  const bao = (
    <div className="kc-bao no-print">
      <p role="status" className="visually-hidden">{t.giu("loading")}</p>
      <p className="kc-chu" aria-hidden="true">{t.giu("dangTai")}</p>
      {/* href rỗng = nạp lại đúng địa chỉ này, bấm được cả khi script chưa chạy. */}
      <p className="kc-lau">{t.doan((t) => <>{t("vanDangTai")} <a href="">{t("taiLai")}</a></>)}</p>
    </div>
  );
  if (nut) {
    return (
      <div ref={goc} className={`${nut.lop} khung-cho${ngay ? " la-ngay" : ""}`} aria-busy="true">
        {nut.con.map((n, i) => veNut(n, i, { ten: tenTrang, tab }))}
        {bao}
      </div>
    );
  }
  const than = <div className="skel-nhom kc-than" aria-hidden="true">{HINH[khung.hinh]()}</div>;
  return (
    <div ref={goc} className={`wrap page portal khung-cho${ngay ? " la-ngay" : ""}`} aria-busy="true">
      {dau}
      <div className={`page-head${khoa.endsWith("diem-danh/*") ? " dau-gon" : ""}`}>
        {tenTrang ? <h1>{tenTrang}</h1> : <div className="skel-nhom" aria-hidden="true"><V r={55} cao="to" /></div>}
      </div>
      {HAI_COT.has(khung.hinh) ? (
        <div className="hai-cot">
          <div className="cot-chinh">{than}</div>
          <div className="cot-phu skel-nhom" aria-hidden="true">{HANG(4)}</div>
        </div>
      ) : than}
      {bao}
    </div>
  );
}
