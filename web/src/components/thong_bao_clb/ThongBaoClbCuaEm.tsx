import { getTranslations } from "@/i18n/dich_may_chu";
import type { ThongBaoCuaEm } from "@/lib/thong_bao_clb/du_lieu";

/** NF2: thông báo của các CLB em đang giữ chỗ, mới nhất trước; thông báo em chưa xem có nhãn "Mới". */
export default async function ThongBaoClbCuaEm({ locale, ds }: { locale: string; ds: ThongBaoCuaEm[] }) {
  if (ds.length === 0) return null;
  const t = await getTranslations({ locale, namespace: "thongBaoClb" });
  const fmt = new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
  // GG1: thông báo chưa xem luôn hiện (mở trang là đã xem); đã xem thì chỉ 2 tin mới nhất, phần còn lại gấp.
  const daXem = ds.filter((x) => x.da_xem);
  const gap = new Set(daXem.slice(2).map((x) => x.id));
  const muc = (x: ThongBaoCuaEm) => (
    <li key={x.id} className={x.da_xem ? "notice-item" : "notice-item is-unread"}>
      <p className="notice-text">
        <strong>{x.tieu_de}</strong>{!x.da_xem && <> <span className="chip chip-can">{t.giu("moi")}</span></>}
      </p>
      <p className="giu-dong">{x.noi_dung}</p>
      <p className="notice-meta muted">{x.club_name} · <time dateTime={x.created_at}>{fmt.format(new Date(x.created_at))}</time></p>
    </li>
  );
  return (
    <section className="section" aria-labelledby="thong-bao-clb">
      <h2 id="thong-bao-clb">{t.giu("cuaEm")}</h2>
      <ul className="notice-list">{ds.filter((x) => !gap.has(x.id)).map(muc)}</ul>
      {gap.size > 0 && (
        <details className="gy-mo">
          <summary>{t.giu("cuHon", { n: gap.size })}</summary>
          <ul className="notice-list">{ds.filter((x) => gap.has(x.id)).map(muc)}</ul>
        </details>
      )}
    </section>
  );
}
