import { useTranslations } from "@/i18n/dich";
import { getLocale } from "next-intl/server";
import DemoClient from "@/components/demo/DemoClient";
import TinNhanKhach from "@/components/TinNhanKhach";
import HinhChuDe from "@/components/xem_truoc/HinhChuDe";
import { CaTruongLazy, HocSinhLazy, ThayCoLazy } from "@/components/trang/MoPhongLazy";
import { Link } from "@/i18n/navigation";
import { NS_TRANG } from "@/i18n/tin_nhan_khach";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata() {
  const locale = await getLocale();
  return pageMetadata(locale, "/demo");
}

/** BT1 (V1, V2): hình chủ đề của ba câu lạc bộ trong phần thử làm học sinh, cùng bộ hình với thẻ đăng ký thật. */
const HINH = { robot: <HinhChuDe chuDe="robot" />, drama: <HinhChuDe chuDe="san_khau" />, chess: <HinhChuDe chuDe="co_vua" /> };

/** TD3: mọi phần tự thử nằm ở đây, không còn ở trang đầu. */
export default function Page() {
  const t = useTranslations("demo");
  const m = useTranslations("meta");
  const h = useTranslations("home");
  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>{m.giu("/demo.title")}</h1>
        <p className="lede">{t.giu("lede")}</p>
      </div>
      <TinNhanKhach ns={NS_TRANG.demo}>
        <DemoClient />
      </TinNhanKhach>
      <section className="aud" aria-labelledby="thu-h">
        <div className="aud-grid is-demo">
          <div>
            <h2 id="thu-h">{h.giu("thu.title")}</h2>
            <p>{h.giu("thu.body")}</p>
          </div>
          <TinNhanKhach ns={NS_TRANG.moPhong}>
            <HocSinhLazy hinh={HINH} />
          </TinNhanKhach>
        </div>
      </section>

      <section className="aud" aria-labelledby="truong-h">
        <div className="truong-grid">
          <h2 id="truong-h">{h.giu("truong.title")}</h2>
          <p>{h.giu("truong.body")}</p>
          <TinNhanKhach ns={NS_TRANG.moPhong}>
            <CaTruongLazy />
          </TinNhanKhach>
          <p className="row-actions">
            <Link href="/how-it-works">{h.giu("truong.how")}</Link>
          </p>
        </div>
      </section>

      <section className="aud" aria-labelledby="phone-h">
        <div className="aud-grid is-demo">
          <div>
            <h2 id="phone-h">{h.giu("phone.title")}</h2>
            <p>{h.giu("phone.body")}</p>
          </div>
          <TinNhanKhach ns={NS_TRANG.moPhong}>
            <ThayCoLazy />
          </TinNhanKhach>
        </div>
      </section>
    </div>
  );
}
