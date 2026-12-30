import { getTranslations } from "@/i18n/dich_may_chu";
import HangGap from "@/components/cong_cu_clb/HangGap";
import TrangThai from "@/components/ui/TrangThai";
import { NGUONG_VANG, SO_BUOI_XET, tomTatCuaEm, type DongCuaEm } from "@/lib/phan_bo/diem_danh";

type Props = { locale: string; dong: DongCuaEm[]; tenClb: (id: string | null) => string };

/** D6: lời nhắc khi đã vắng không phép trong 3 buổi gần nhất. Là cảnh báo nên không bao giờ gấp lại. AU1: tới ngưỡng mất chỗ thì là khung đỏ có dấu chấm than. */
export async function NhacVang({ locale, dong, tenClb }: Props) {
  const nhac = tomTatCuaEm(dong).filter((x) => x.vang_gan_day > 0);
  if (nhac.length === 0) return null;
  const t = await getTranslations({ locale, namespace: "ketQua" });
  const nguy = nhac.some((x) => x.vang_gan_day >= NGUONG_VANG);
  const Dong = nguy ? "span" : "p";
  const cau = nhac.map((x) => (
    <Dong key={x.club_id} className={nguy ? "dong-vang" : undefined}>{t.doan((t) => <><strong>{tenClb(x.club_id)}:</strong> {t("diemDanh.nhac", { vang: x.vang_gan_day, so: SO_BUOI_XET, nguong: NGUONG_VANG })}</>)}</Dong>
  ));
  return (
    <div role="note" className={nguy ? "notice notice-canh" : "notice notice-info"}>
      {nguy ? <TrangThai kieu="canh">{cau}</TrangThai> : cau}
    </div>
  );
}

/** D6: em xem điểm danh của mình theo CLB, một hàng gấp; số có mặt và vắng đọc được ngay trên hàng. */
export default async function DiemDanhCuaEm({ locale, dong, tenClb }: Props) {
  if (dong.length === 0) return null;
  const t = await getTranslations({ locale, namespace: "ketQua" });
  const ds = tomTatCuaEm(dong);
  const tong = ds.reduce((a, x) => ({ co_mat: a.co_mat + x.co_mat, vang: a.vang + x.vang }), { co_mat: 0, vang: 0 });
  return (
    <HangGap nhom="kq" ten={t.giu("diemDanh.tieuDe")} tinhTrang={t.giu("diemDanh.tong", tong)}>
      <ul className="notice-list">
        {ds.map((x) => (
          <li key={x.club_id} className="notice-item">
            <p className="notice-text"><strong>{tenClb(x.club_id)}</strong></p>
            <p>{t.giu("diemDanh.dem", { co_mat: x.co_mat, vang: x.vang, vang_phep: x.vang_phep })}</p>
          </li>
        ))}
      </ul>
    </HangGap>
  );
}
