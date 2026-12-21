import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/config";
import type { GiaiDoan } from "@/lib/hoc_ky/giai_doan";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { buocTiep, docDanhSachHocKy, docOrg, docTienDo, kiemTraChuyen } from "@/lib/hoc_ky/du_lieu";
import { chonHocKyHienTai, congTienDo, coTienDo, type TongTienDo, viecTiepTheo, type Viec } from "@/lib/trang_chu_admin/viec_tiep";
import { hrefCong } from "@/lib/portal/dieu_huong";
import type { MoKhoa } from "@/lib/che_do/mo_khoa";
import { privateMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return privateMetadata(locale, "/a/[org]");
}

/** Trang chủ quản trị (UI2 + F2/A2): việc tiếp theo của học kỳ đang chạy, lối vào Học kỳ, Tiến độ và Nhật ký. Chỉ đọc. */
export default async function Page({ params }: { params: Promise<{ locale: string; org: string }> }) {
  const { locale, org } = await params;
  setRequestLocale(locale);
  const user = await requirePortal(locale as Locale, "/a/[org]", org);
  const t = await getTranslations({ locale, namespace: "portal" });
  const tGd = await getTranslations({ locale, namespace: "hocKy.giaiDoan" });
  const tV = await getTranslations({ locale, namespace: "trangChuAdmin" });
  const tK = await getTranslations({ locale, namespace: "moKhoa.admin" });
  const luc = (s: string) => new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(s));
  const tX = await getTranslations({ locale, namespace: "xoaDuLieu" });

  // Đọc tên trường và học kỳ; đọc lỗi thì vẫn hiện trang với lối vào Học kỳ.
  let tenTruong: string | null = null;
  let dsHocKy: { id: string; name: string; phase: GiaiDoan }[] | null = null;
  let viec: Viec[] = [];
  let tienDo: TongTienDo | null = null;
  let moKhoa: MoKhoa[] = [];
  const p = await layPhien();
  if (!("loi" in p)) {
    const o = await docOrg(p.rest, org);
    if (o.ok && o.data) {
      tenTruong = o.data.name;
      const [ds, mk] = await Promise.all([
        docDanhSachHocKy(p.rest, o.data.id),
        // LT4: các lần quản trị nền tảng mở khoá khẩn trường này (minh bạch với admin trường).
        p.rest.select<MoKhoa>("mo_khoa_khan", `org_id=eq.${o.data.id}&select=id,org_id,ly_do,mo_luc,het_luc,dong_luc&order=mo_luc.desc&limit=5`),
      ]);
      if (ds.ok) dsHocKy = ds.data ?? [];
      if (mk.ok) moKhoa = mk.data ?? [];
    }
    // Việc tiếp theo: chạy thử điều kiện của bước kế bằng ĐÚNG hàm SQL nút chuyển sẽ gọi (như trang học kỳ); không ghi gì.
    const hk = chonHocKyHienTai(dsHocKy ?? []);
    if (hk) {
      const { tien } = buocTiep(hk.phase);
      const [thu, td] = await Promise.all([
        tien ? kiemTraChuyen(p.rest, hk.id, tien) : Promise.resolve(null),
        coTienDo(hk.phase) ? docTienDo(p.rest, hk.id) : Promise.resolve(null),
      ]);
      tienDo = td && td.ok && td.data ? congTienDo(td.data.lop) : null;
      viec = viecTiepTheo({ phase: hk.phase, soThieu: thu === null ? 0 : thu.ok ? 0 : thu.errors.length || null, tienDo });
    }
  }
  const hienTai = chonHocKyHienTai(dsHocKy ?? []);
  const nhanViec = (v: Viec) => tV(`viec.${v.ma}` as never, { ...v.tham, ...(v.tham.giaiDoan ? { giaiDoan: tGd(String(v.tham.giaiDoan) as never) } : {}) } as never);
  const denViec = (v: Viec) => hienTai ? hrefCong(locale, v.den === "tienDo" ? `/a/${org}/hoc-ky/${hienTai.id}/tien-do` : `/a/${org}/hoc-ky/${hienTai.id}`) : hrefCong(locale, `/a/${org}/hoc-ky`);
  const hocKy = hrefCong(locale, `/a/${org}/hoc-ky`);
  const ganDay = (dsHocKy ?? []).slice(0, 3);

  return (
    <div className="wrap page portal">
      <div className="page-head">
        <p className="eyebrow">{tenTruong ?? org}</p>
        <h1>{t("admin.title")}</h1>
        <p className="lede">{t("admin.lede")}</p>
      </div>
      {hienTai && (
        <section className="section" aria-labelledby="viec">
          <h2 id="viec">{tV("tieuDe")}</h2>
          <p className="muted">
            {tV("hocKyHienTai", { ten: hienTai.name })} <span className="chip">{tGd(hienTai.phase as never)}</span>
          </p>
          {tienDo && tienDo.tong > 0 && (
            <p className="figure-line">{tV("daNop", { nop: tienDo.nop, tong: tienDo.tong })}</p>
          )}
          <ul>
            {viec.map((v) => (
              <li key={v.ma}><a href={denViec(v)}>{nhanViec(v)}</a></li>
            ))}
          </ul>
        </section>
      )}
      <section className="section" aria-labelledby="hk">
        <h2 id="hk">{t("adminHome.hocKyTieuDe")}</h2>
        {dsHocKy === null ? (
          <p className="muted">{t("adminHome.loiDoc")}</p>
        ) : ganDay.length === 0 ? (
          <p className="muted">{t("adminHome.chuaCo")}</p>
        ) : (
          <ul className="term-list">
            {ganDay.map((h) => (
              <li key={h.id} className="term-item">
                <span className="term-name">{h.name}</span>
                <span className="chip">{tGd(h.phase as never)}</span>
                <span className="row-actions">
                  <a className="btn btn-secondary" href={hrefCong(locale, `/a/${org}/hoc-ky/${h.id}`)}>{t("adminHome.mo")}</a>
                  <a className="btn btn-line" href={hrefCong(locale, `/a/${org}/hoc-ky/${h.id}/tien-do`)}>{t("adminHome.tienDo")}</a>
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="row-actions">
          <a className="btn btn-primary" href={hocKy}>{dsHocKy && dsHocKy.length === 0 ? t("adminHome.taoDau") : t("adminHome.tatCa")}</a>
        </p>
      </section>
      <section className="section" aria-labelledby="nk">
        <h2 id="nk">{tV("nhatKy.tieuDe")}</h2>
        <p className="muted">{tV("nhatKy.moTa")}</p>
        <p className="row-actions"><a className="btn btn-line" href={hrefCong(locale, `/a/${org}/nhat-ky`)}>{tV("nhatKy.mo")}</a></p>
      </section>
      {moKhoa.length > 0 && (
        <section className="section" aria-labelledby="mk">
          <h2 id="mk">{tK("tieuDe")}</h2>
          <ul>
            {moKhoa.map((k) => (<li key={k.id} className="muted">{tK("dong", { luc: luc(k.mo_luc), ly_do: k.ly_do })}</li>))}
          </ul>
        </section>
      )}
      <section className="section" aria-labelledby="xdl">
        <h2 id="xdl">{tX("tieuDe")}</h2>
        <p className="muted">{tX("moTaNgan")}</p>
        <p className="row-actions"><a className="btn btn-line" href={hrefCong(locale, `/a/${org}/xoa-du-lieu`)}>{tX("mo")}</a></p>
      </section>
      <section className="section" aria-labelledby="tk">
        <h2 id="tk">{t("account")}</h2>
        <p className="muted">{user.email}</p>
      </section>
    </div>
  );
}
