import { getTranslations } from "next-intl/server";
import { NGUONG_VANG, SO_BUOI_XET, tomTatCuaEm, type DongCuaEm } from "@/lib/phan_bo/diem_danh";

/** D6: em xem điểm danh của mình theo CLB và được nhắc khi đã vắng không phép trong 3 buổi gần nhất. */
export default async function DiemDanhCuaEm({ locale, dong, tenClb }: { locale: string; dong: DongCuaEm[]; tenClb: (id: string | null) => string }) {
  if (dong.length === 0) return null;
  const t = await getTranslations({ locale, namespace: "ketQua" });
  return (
    <section className="section" aria-labelledby="diem-danh">
      <h2 id="diem-danh">{t("diemDanh.tieuDe")}</h2>
      <ul className="notice-list">
        {tomTatCuaEm(dong).map((x) => (
          <li key={x.club_id} className="notice-item">
            <p className="notice-text"><strong>{tenClb(x.club_id)}</strong></p>
            <p>{t("diemDanh.dem", { co_mat: x.co_mat, vang: x.vang, vang_phep: x.vang_phep })}</p>
            {x.vang_gan_day > 0 && (
              <p className="muted">{t("diemDanh.nhac", { vang: x.vang_gan_day, so: SO_BUOI_XET, nguong: NGUONG_VANG })}</p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
