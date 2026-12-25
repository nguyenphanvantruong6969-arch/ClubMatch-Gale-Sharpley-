import LienKet from "@/components/LienKet";
import { getTranslations } from "@/i18n/dich_may_chu";
import AnTrenTrang from "@/components/ket_qua/AnTrenTrang";
import { layPhien } from "@/lib/auth/phien";
import { docOrg } from "@/lib/hoc_ky/du_lieu";
import { coKetQua } from "@/lib/phan_bo/cua_toi";
import { hrefCong, SLUG } from "@/lib/portal/dieu_huong";

/**
 * C2: dải báo trên cổng học sinh khi kết quả câu lạc bộ đã công bố, kèm đường tới trang kết quả. Không hiện trên chính trang
 * kết quả, và trên trang Phụ huynh (GL8: trang đó có nút chính riêng và đường về kết quả). Lỗi đọc thì không hiện gì để không chặn cổng.
 */
export default async function DaiKetQua({ locale, org }: { locale: string; org: string }) {
  if (!SLUG.test(org)) return null;
  const p = await layPhien();
  if ("loi" in p) return null;
  const o = await docOrg(p.rest, org);
  if (!o.ok || !o.data || !(await coKetQua(p.rest, o.data.id))) return null;
  const t = await getTranslations({ locale, namespace: "ketQua" });
  return (
    <AnTrenTrang duoi="/ket-qua">
    <AnTrenTrang duoi="/phu-huynh">
      <div className="wrap no-print dai-ket-qua">
        <div className="notice notice-info" role="status">
          <p>{t.doan((t) => <>{t("dai.coKetQua")}{" "}
            <LienKet className="btn btn-primary" href={hrefCong(locale, `/s/${org}/ket-qua`)}>{t("dai.xem")}</LienKet></>)}</p>
        </div>
      </div>
    </AnTrenTrang>
    </AnTrenTrang>
  );
}
