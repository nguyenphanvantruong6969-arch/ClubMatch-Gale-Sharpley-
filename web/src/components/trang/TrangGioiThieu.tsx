import { useTranslations } from "@/i18n/dich";
import { Link } from "@/i18n/navigation";
import type { StaticPathname } from "@/i18n/routes";

type Phan = { ten: string; ghiChu?: string; muc: Array<{ ten: string; noiDung: string }> };
export type Nut = { href: StaticPathname; nhan: string };

/**
 * BT5: khung chung của ba trang giới thiệu. Một câu, một nút chính (nếu có việc để làm), rồi các nhóm có tên; mỗi nhóm không quá
 * năm mục (V6). Nhóm số `buoc` là các bước nên đánh số. Chữ ở `gioiThieu.<trang>`, chỉ nói điều web làm được hôm nay.
 */
export default function TrangGioiThieu({ trang, route, chinh, phu, buoc }: { trang: "truong" | "hocSinh" | "anToan"; route: StaticPathname; chinh?: Nut; phu: Nut; buoc?: number }) {
  const t = useTranslations("gioiThieu"), m = useTranslations("meta"), chung = useTranslations();
  const ds = t.raw(`${trang}.phan`) as Phan[];
  return (
    <div className="wrap page trang-doc">
      <div className="page-head">
        <h1>{m.giu(`${route}.title`)}</h1>
        <p className="lede">{t.giu(`${trang}.lede`)}</p>
        <p className="gt-nut">
          {chinh && (
            <Link href={chinh.href} className="btn btn-primary">
              {chung.giu(chinh.nhan)}
            </Link>
          )}
          <Link href={phu.href}>{chung.giu(phu.nhan)}</Link>
        </p>
      </div>
      {ds.map((p, i) => {
        const Ds = i === buoc ? "ol" : "ul";
        return (
          <section key={i} className="section">
            <h2>{t.giu(`${trang}.phan.${i}.ten`)}</h2>
            <Ds className={i === buoc ? "gt-ds co-so" : "gt-ds"}>
              {p.muc.map((_, k) => (
                <li key={k}>
                  <h3>{t.giu(`${trang}.phan.${i}.muc.${k}.ten`)}</h3>
                  <p>{t.giu(`${trang}.phan.${i}.muc.${k}.noiDung`)}</p>
                </li>
              ))}
            </Ds>
            {p.ghiChu && <p className="muted">{t.giu(`${trang}.phan.${i}.ghiChu`)}</p>}
          </section>
        );
      })}
    </div>
  );
}
