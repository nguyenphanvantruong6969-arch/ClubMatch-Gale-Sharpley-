import { getLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import ThongBao from "@/components/hoc_ky/ThongBao";
import TrangCan from "@/components/hoc_ky/TrangCan";
import LienKet from "@/components/LienKet";
import PasskeyTruong, { type NguoiHien } from "@/components/passkey/PasskeyTruong";
import XacNhan from "@/components/passkey/XacNhan";
import TinNhanKhach from "@/components/TinNhanKhach";
import type { Locale } from "@/i18n/config";
import { getTranslations } from "@/i18n/dich_may_chu";
import { Link } from "@/i18n/navigation";
import { NS_TRANG } from "@/i18n/tin_nhan_khach";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { docOrg } from "@/lib/hoc_ky/du_lieu";
import { passkeyBat } from "@/lib/passkey/cau_hinh";
import { nguCanhPasskey } from "@/lib/passkey/phien";
import { docTrangThai, docTruong } from "@/lib/passkey/xu_ly";
import { hrefCong, SLUG } from "@/lib/portal/dieu_huong";

export const dynamic = "force-dynamic";

/** PK1 lô 3: bật bước hai cho trường, cấp mã đăng ký và đặt lại passkey. Chỉ hiện khi biến chung bật. */
export default async function Page({ params }: { params: Promise<{ org: string }> }) {
  if (!passkeyBat()) notFound();
  const { org } = await params;
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations({ locale, namespace: "passkey" });
  const th = await getTranslations({ locale, namespace: "hocKy" });
  const khong = <TrangCan tieuDe={th.giu("khongTimThay.title")} noiDung={th.giu("khongTimThay.body")} />;
  if (!SLUG.test(org)) return khong;
  await requirePortal(locale, "/a/[org]", org);
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={th.giu(`${p.loi}.title`)} noiDung={th.giu(`${p.loi}.body`)} />;
  const o = await docOrg(p.rest, org);
  if (!o.ok || !o.data) return khong;
  const c = await nguCanhPasskey();
  const [r, tt] = c ? await Promise.all([docTruong(c, o.data.id), docTrangThai(c)]) : [null, null];
  const canXacNhan = r?.errors[0]?.code === "pk_can_xac_nhan";
  const soKhoa = tt?.data?.khoa.length ?? null;
  // Không đọc được thì không nói là thiếu.
  const duPhong = soKhoa === null || soKhoa >= 2 || (soKhoa === 1 && (tt?.data?.so_ma_con ?? 0) > 0);
  const toiPasskey = { pathname: "/passkeys", query: { truong: org } } as const;
  const nguoi: NguoiHien[] = (r?.data?.nguoi ?? []).map((n) => ({
    id: n.id, ten: n.ten || n.email, email: n.email, quanTri: n.quan_tri, toi: n.toi, soKhoa: n.so_khoa, maDen: n.ma_het_luc,
  }));
  return (
    <div className="wrap page portal">
      <LienKet className="crumb" href={hrefCong(locale, `/a/${org}`)}>← {t.giu("truong.quayLai")}</LienKet>
      <div className="page-head">
        <h1>{t.giu("truong.tieuDe")}</h1>
        <p className="lede">{t.giu("truong.moTa")}</p>
      </div>
      {r?.data ? (
        <TinNhanKhach ns={NS_TRANG.passkey}>
          <PasskeyTruong orgId={o.data.id} muc={r.data.bat ? r.data.pham_vi : "tat"} nguoi={nguoi} duPhong={duPhong} truong={org} />
        </TinNhanKhach>
      ) : canXacNhan ? (
        // Phiên chưa qua bước hai: nói rõ chưa lưu gì, còn những bước nào, và xác nhận NGAY TẠI ĐÂY (không phải đi vòng rồi quên lưu).
        <section className="section">
          <p><strong>{t.giu("truong.chuaDoi")}</strong></p>
          <ol>
            <li><strong>{t.giu(soKhoa === 0 ? "truong.buoc.them" : "truong.buoc.xacNhan")}</strong></li>
            <li>{t.giu("truong.buoc.chon")}</li>
            <li>{t.giu("truong.buoc.luu")}</li>
          </ol>
          {soKhoa === 0 ? (
            <p><Link href={toiPasskey} className="btn btn-primary">{t.giu("truong.toiPasskey")}</Link></p>
          ) : (
            <TinNhanKhach ns={NS_TRANG.passkey}>
              <XacNhan ve={hrefCong(locale, `/a/${org}/passkey`)} />
            </TinNhanKhach>
          )}
        </section>
      ) : (
        <ThongBao loai="err" tieuDe={t.giu("truong.loiDoc")} />
      )}
    </div>
  );
}
