import { getTranslations, setRequestLocale } from "next-intl/server";
import QRCode from "qrcode";
import FlashView from "@/components/hoc_ky/Flash";
import ThongBao from "@/components/hoc_ky/ThongBao";
import TrangCan from "@/components/hoc_ky/TrangCan";
import { getPathname } from "@/i18n/navigation";
import { type Locale, SITE_URL } from "@/i18n/config";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { currentUser } from "@/lib/auth/session";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { docFlash, hrefCong, SLUG } from "@/lib/portal/dieu_huong";
import { danhSachChuNhiem } from "@/lib/chu_nhiem/du_lieu";
import MaDangNhap from "@/components/thanh_vien/MaDangNhap";
import { docTinhTrangMa } from "@/lib/ma_ca_nhan/du_lieu";
import { docPepper } from "@/lib/ma_ca_nhan/phat";
import { demDanhSach, docChoDuyet, docMaMoi, maHetHieuLuc, VAI_MOI } from "@/lib/thanh_vien/du_lieu";
import { duyetAction, luuLopChuNhiemAction, luuTenMienAction, taoMaAction, tuChoiAction, xoaMaAction } from "./actions";

export const dynamic = "force-dynamic";

type Org = { id: string; name: string; email_domain: string | null };

/** A7: thành viên của trường. Duyệt người chờ, phát mã mời (kèm QR), đặt tên miền email để tự duyệt, nhập danh sách học sinh. */
export default async function Page({ params, searchParams }: {
  params: Promise<{ locale: string; org: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale, org } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "thanhVien" });
  const th = await getTranslations({ locale, namespace: "hocKy" });
  const tt = (k: string, v?: Record<string, string | number>) => th(k as never, v as never);
  const coMa = (k: string) => th.has(k as never);
  const khong = <TrangCan tieuDe={th("khongTimThay.title")} noiDung={th("khongTimThay.body")} />;
  if (!SLUG.test(org)) return khong;
  await requirePortal(locale as Locale, "/a/[org]", org);
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={th(`${p.loi}.title`)} noiDung={th(`${p.loi}.body`)} />;
  const o = await p.rest.select<Org>("organization", `slug=eq.${org}&select=id,name,email_domain&limit=1`);
  const truong = o.ok ? o.data?.[0] : undefined;
  if (!truong) return khong;
  const [cho, ma, ds, gvcn, tinhTrangMa] = await Promise.all([docChoDuyet(p.rest, truong.id), docMaMoi(p.rest, truong.id), demDanhSach(p.rest, truong.id), danhSachChuNhiem(p.rest, truong.id), docTinhTrangMa(p.rest, truong.id)]);
  const tm = await getTranslations({ locale, namespace: "maDangNhap" });
  const laPa = (await currentUser())?.isPlatformAdmin === true;
  const flash = docFlash(await searchParams);
  const goc = SITE_URL.replace(/\/+$/, ""); // gốc của CHÍNH trang (môi trường), không lấy từ header Host
  const linkThamGia = (code: string) => `${goc}${getPathname({ href: "/join", locale: locale as Locale })}?ma=${code}`;
  const qr = await Promise.all((ma.data ?? []).map((m) => QRCode.toString(linkThamGia(m.code), { type: "svg", margin: 1, width: 132 })));
  const ngay = (s: string) => new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-GB", { dateStyle: "medium", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(s));
  const vai = (r: string) => t(`vai.${r}` as never);
  const an = (extra?: Record<string, string>) => (
    <>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="org" value={org} />
      <input type="hidden" name="orgId" value={truong.id} />
      {Object.entries(extra ?? {}).map(([k, v]) => (<input key={k} type="hidden" name={k} value={v} />))}
    </>
  );
  const danhSachCho = cho.ok ? cho.data ?? [] : [];
  const coCho = danhSachCho.length > 0;
  const dsMa = ma.data ?? [];
  const maDung = dsMa.filter((m) => !maHetHieuLuc(m)).length;
  const dsGv = gvcn.ok ? gvcn.data ?? [] : [];
  const thieuLop = dsGv.filter((g) => g.lop.length === 0).length;
  // Vừa làm việc ở hàng nào thì hàng đó mở sẵn để thấy kết quả.
  const vua = flash && "ok" in flash ? flash.ok : "";
  const hang = (ten: string, tinhTrang: string, mo: boolean, con: React.ReactNode) => (
    <details className="hang-gap" name="thanh-vien" open={mo || undefined}>
      <summary><span>{ten}</span><span className="hang-gap-tt">{tinhTrang}</span></summary>
      <div className="hang-gap-than">{con}</div>
    </details>
  );
  return (
    <div className="wrap page portal">
      <a className="crumb" href={hrefCong(locale, `/a/${org}`)}>← {t("quayLai")}</a>
      <div className="page-head">
        <p className="eyebrow">{truong.name}</p>
        <h1>{t("title")}</h1>
      </div>
      <FlashView flash={flash} t={tt} coMa={coMa} nhanGiaiDoan={(g) => th(`giaiDoan.${g}` as never)} />

      <div className="hai-cot">
        <div className="cot-chinh">
          {!cho.ok ? (
            <ThongBao loai="err" tieuDe={moTaLoi(tt, cho.errors[0], coMa)} />
          ) : !coCho ? (
            <p className="muted">{t("choRong")}</p>
          ) : (
            <section className="section" aria-labelledby="cho">
              <h2 id="cho">{t("choTitle", { n: danhSachCho.length })}</h2>
              <ul className="list-rows">
                {danhSachCho.map((c, i) => (
                  <li key={c.id} className="list-row">
                    <span><strong>{c.name || c.email}</strong><br /><span className="muted">{c.name ? `${c.email}, ` : ""}{vai(c.role)}, {ngay(c.created_at)}</span></span>
                    <span className="row-actions">
                      <form action={duyetAction}>{an({ id: c.id })}<button type="submit" className={`btn btn-small ${i === 0 ? "btn-primary" : "btn-secondary"}`}>{t("duyet")}</button></form>
                      <form action={tuChoiAction}>{an({ id: c.id })}<button type="submit" className="btn btn-secondary btn-small">{t("tuChoi")}</button></form>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="section" aria-labelledby="ds">
            <h2 id="ds">{t("dsTitle")}</h2>
            <p>{ds.ok && ds.data ? t("dsDem", { tong: ds.data.tong, vao: ds.data.daVao }) : t("dsChuaCo")}</p>
            <p className="muted">{t("dsMoTa")}</p>
            <p><a className={`btn ${coCho ? "btn-secondary" : "btn-primary"}`} href={hrefCong(locale, `/a/${org}/thanh-vien/nhap`)}>{t("dsNhapNut")}</a></p>
          </section>
        </div>

        <div className="cot-phu">
          {tinhTrangMa.ok && tinhTrangMa.data && docPepper() === null && <ThongBao loai="info" tieuDe={tm("chuaCauHinh")} />}
          <div className="hang-gap-ds">
            {tinhTrangMa.ok && tinhTrangMa.data && hang(tm("title"), tm("tinhTrang", { co: tinhTrangMa.data.coMa, tong: tinhTrangMa.data.tong }), false,
              <MaDangNhap t={(k, v) => tm(k as never, v as never)} an={an} tinhTrang={tinhTrangMa.data} daCauHinh={docPepper() !== null} />)}

            {hang(t("maTitle"), maDung > 0 ? t("maDangDung", { n: maDung }) : t("maChuaCo"), vua === "tvDaTaoMa" || vua === "tvDaXoaMa", (
              <>
                <p className="muted">{t("maMoTa")}</p>
                <form action={taoMaAction} className="form-row">
                  {an()}
                  <div className="field">
                    <label htmlFor="vai">{t("maVai")}</label>
                    <select id="vai" name="vai" defaultValue="student">
                      {VAI_MOI.map((r) => (<option key={r} value={r}>{vai(r)}</option>))}
                    </select>
                  </div>
                  <div className="field"><label htmlFor="luot">{t("maLuot")}</label><input id="luot" name="luot" type="number" min={1} max={100000} defaultValue={500} required /></div>
                  <div className="field"><label htmlFor="ngay">{t("maNgay")}</label><input id="ngay" name="ngay" type="number" min={0} max={365} defaultValue={30} /><span className="hint">{t("maNgayHint")}</span></div>
                  <button type="submit" className="btn btn-secondary">{t("maTao")}</button>
                </form>
                {dsMa.length > 0 && (
                  <ul className="invite-list">
                    {dsMa.map((m, i) => (
                      <li key={m.id} className="invite-card">
                        <span className="invite-body">
                          <span className="invite-code">{m.code}</span>
                          <span>{vai(m.role)}, {t("maDaDung", { dung: m.used, toiDa: m.max_uses })}{m.expires_at ? `, ${t("maHetHan", { ngay: ngay(m.expires_at) })}` : ""}{maHetHieuLuc(m) ? <strong>, {t("maHetHieuLuc")}</strong> : ""}</span>
                          <details className="gy-mo">
                            <summary>{t("maQr")}</summary>
                            <span className="invite-qr" aria-hidden="true" dangerouslySetInnerHTML={{ __html: qr[i] }} />
                            <p className="muted small invite-link">{linkThamGia(m.code)}</p>
                            <form action={xoaMaAction}>{an({ id: m.id })}<button type="submit" className="btn btn-secondary btn-small">{t("maXoa")}</button></form>
                          </details>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            ))}

            {!gvcn.ok ? (
              <ThongBao loai="err" tieuDe={moTaLoi(tt, gvcn.errors[0], coMa)} />
            ) : hang(t("cnTitle"), dsGv.length === 0 ? t("cnChuaCo") : `${t("cnSo", { n: dsGv.length })}${thieuLop > 0 ? `, ${t("cnThieuLop", { n: thieuLop })}` : ""}`, vua === "tvDaLuuLop", (
              dsGv.length === 0 ? <p className="muted">{t("cnRong")}</p> : (
                <>
                  <p className="muted">{t("cnMoTa")}</p>
                  <ul className="notice-list">
                    {dsGv.map((g) => (
                      <li key={g.user_id} className="notice-item">
                        <p className="notice-text"><strong>{g.ten || g.email}</strong><br /><span className="muted">{g.lop.length > 0 ? g.lop.join(", ") : t("cnChuaGan")}</span></p>
                        <details className="gy-mo">
                          <summary aria-label={`${t("cnDoi")}: ${g.ten || g.email}`}>{t("cnDoi")}</summary>
                          <p className="muted">{g.email}</p>
                          <form action={luuLopChuNhiemAction} className="form-row">
                            {an({ userId: g.user_id })}
                            <div className="field">
                              <label htmlFor={`lop-${g.user_id}`}>{t("cnLop")}</label>
                              <input id={`lop-${g.user_id}`} name="lop" type="text" maxLength={1400} defaultValue={g.lop.join(", ")} placeholder="10A1, 10A2" />
                            </div>
                            <button type="submit" className="btn btn-secondary">{th("chung.luu")}</button>
                          </form>
                        </details>
                      </li>
                    ))}
                  </ul>
                </>
              )
            ))}

            {hang(t("tmTitle"), truong.email_domain ?? t("tmChuaDat"), vua === "tvDaLuuTenMien", (
              <>
                <p className="muted">{t("tmMoTa")}</p>
                {laPa ? (
                  <form action={luuTenMienAction} className="form-row">
                    {an()}
                    <div className="field"><label htmlFor="ten_mien">{t("tmNhan")}</label><input id="ten_mien" name="ten_mien" type="text" maxLength={253} defaultValue={truong.email_domain ?? ""} placeholder="thpt-vidu.edu.vn" /></div>
                    <button type="submit" className="btn btn-secondary">{th("chung.luu")}</button>
                  </form>
                ) : (
                  <p className="muted">{t("tmChiPa")}</p>
                )}
              </>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
