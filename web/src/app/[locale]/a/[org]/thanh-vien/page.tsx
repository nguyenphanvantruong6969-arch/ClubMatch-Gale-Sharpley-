import { ngayGio } from "@/i18n/ngay_gio";
import { ChonHet, NutDaChon } from "@/components/bieu_mau/DienNhanh";
import NutGui from "@/components/ui/NutGui";
import LienKet from "@/components/LienKet";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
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
import { duyetAction, luuLopChuNhiemAction, luuTenMienAction, dongPhienAction, taoMaAction, tuChoiAction, xoaMaAction } from "./actions";

export const dynamic = "force-dynamic";

type Org = { id: string; name: string; email_domain: string | null };

/** A7: thành viên của trường. Duyệt người chờ, phát mã mời (kèm QR), đặt tên miền email để tự duyệt, nhập danh sách học sinh. */
export default async function Page({ params, searchParams }: {
  params: Promise<{ org: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { org } = await params;
  const locale = await getLocale();
  const t = await getTranslations({ locale, namespace: "thanhVien" });
  const th = await getTranslations({ locale, namespace: "hocKy" });
  const tt = th.long;
  const coMa = (k: string) => th.has(k as never);
  const khong = <TrangCan tieuDe={th.giu("khongTimThay.title")} noiDung={th.giu("khongTimThay.body")} />;
  if (!SLUG.test(org)) return khong;
  await requirePortal(locale as Locale, "/a/[org]", org);
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={th.giu(`${p.loi}.title`)} noiDung={th.giu(`${p.loi}.body`)} />;
  const o = await p.rest.select<Org>("organization", `slug=eq.${org}&select=id,name,email_domain&limit=1`);
  const truong = o.ok ? o.data?.[0] : undefined;
  if (!truong) return khong;
  const [cho, ma, ds, gvcn, tinhTrangMa, dongDuoc] = await Promise.all([docChoDuyet(p.rest, truong.id), docMaMoi(p.rest, truong.id), demDanhSach(p.rest, truong.id), danhSachChuNhiem(p.rest, truong.id), docTinhTrangMa(p.rest, truong.id), p.rest.rpc<boolean>("phien_truong_co", { p_org: truong.id })]);
  const tm = await getTranslations({ locale, namespace: "maDangNhap" });
  const laPa = (await currentUser())?.isPlatformAdmin === true;
  const flash = docFlash(await searchParams);
  const goc = SITE_URL.replace(/\/+$/, ""); // gốc của CHÍNH trang (môi trường), không lấy từ header Host
  const linkThamGia = (code: string) => `${goc}${getPathname({ href: "/join", locale: locale as Locale })}#ma=${code}`;
  const qr = await Promise.all((ma.data ?? []).map((m) => QRCode.toString(linkThamGia(m.code), { type: "svg", margin: 1, width: 132 })));
  const ngay = ngayGio(locale, { dateStyle: "medium", timeZone: "Asia/Ho_Chi_Minh" });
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
  const hang = (ten: React.ReactNode, tinhTrang: React.ReactNode, mo: boolean, con: React.ReactNode) => (
    <details className="hang-gap" name="thanh-vien" open={mo || undefined}>
      <summary><span>{ten}</span><span className="hang-gap-tt">{tinhTrang}</span></summary>
      <div className="hang-gap-than">{con}</div>
    </details>
  );
  return (
    <div className="wrap page portal">
      <LienKet className="crumb" href={hrefCong(locale, `/a/${org}`)}>← {t.giu("quayLai")}</LienKet>
      <div className="page-head">
        <h1>{t.giu("title")}</h1>
      </div>
      <FlashView flash={flash} t={tt} coMa={coMa} />

      <div className="hai-cot">
        <div className="cot-chinh">
          {!cho.ok ? (
            <ThongBao loai="err" tieuDe={th.ghep((tt) => moTaLoi(tt as never, cho.errors[0], coMa))} />
          ) : !coCho ? (
            <p className="muted">{t.giu("choRong")}</p>
          ) : (
            <section className="section" aria-labelledby="cho">
              {/* LG11: đánh dấu rồi duyệt một lần; chỉ có một người chờ thì đã đánh dấu sẵn. Từ chối vẫn làm từng người. */}
              <div className="check cho-dau">
                {danhSachCho.length > 1 && <ChonHet form="duyet-cho" nhan="cho" />}
                <h2 id="cho">{t.giu("choTitle", { n: danhSachCho.length })}</h2>
              </div>
              <ul className="list-rows cho-ds">
                {danhSachCho.map((c) => (
                  <li key={c.id} className="list-row">
                    <label className="check">
                      <input type="checkbox" name="id" value={c.id} form="duyet-cho" defaultChecked={danhSachCho.length === 1} />
                      <span><strong>{c.name || c.email}</strong><br /><span className="muted">{t.ghep((t, l) => `${c.name ? `${c.email}, ` : ""}${t(`vai.${c.role}` as never)}, ${ngay(c.created_at, l)}`)}</span></span>
                    </label>
                    <span className="row-actions">
                      <form action={tuChoiAction}>{an({ id: c.id })}<NutGui className="link-btn">{t.giu("tuChoi")}<span className="visually-hidden"> {c.name || c.email}</span></NutGui></form>
                    </span>
                  </li>
                ))}
              </ul>
              <form action={duyetAction} id="duyet-cho" className="row-actions">{an()}<NutDaChon form="duyet-cho">{t.giu("duyet")}</NutDaChon></form>
            </section>
          )}

          <section className="section" aria-labelledby="ds">
            <h2 id="ds">{t.giu("dsTitle")}</h2>
            <p>{ds.ok && ds.data ? t.giu("dsDem", { tong: ds.data.tong, vao: ds.data.daVao }) : t.giu("dsChuaCo")}</p>
            <p><LienKet className={coCho ? "link-btn" : "btn btn-primary"} href={hrefCong(locale, `/a/${org}/thanh-vien/nhap`)}>{t.giu("dsNhapNut")}</LienKet></p>
          </section>
        </div>

        <div className="cot-phu">
          {tinhTrangMa.ok && tinhTrangMa.data && docPepper() === null && <ThongBao loai="info" tieuDe={tm.giu("chuaCauHinh")} />}
          <div className="hang-gap-ds">
            {tinhTrangMa.ok && tinhTrangMa.data && hang(tm.giu("title"), tm.giu("tinhTrang", { co: tinhTrangMa.data.coMa, tong: tinhTrangMa.data.tong }), false,
              <MaDangNhap t={tm.long} an={an} tinhTrang={tinhTrangMa.data} daCauHinh={docPepper() !== null} />)}

            {hang(t.giu("maTitle"), maDung > 0 ? t.giu("maDangDung", { n: maDung }) : t.giu("maChuaCo"), vua === "tvDaTaoMa" || vua === "tvDaXoaMa", (
              <>
                <p className="muted">{t.giu("maMoTa")}</p>
                <form action={taoMaAction} className="form-row">
                  {an()}
                  <div className="field">
                    <label htmlFor="vai">{t.giu("maVai")}{t.chon((t) => VAI_MOI.map((r) => t(`vai.${r}`)))}</label>
                    <select id="vai" name="vai" defaultValue="student">
                      {VAI_MOI.map((r) => (<option key={r} value={r}>{t(`vai.${r}`)}</option>))}
                    </select>
                  </div>
                  <div className="field"><label htmlFor="luot">{t.giu("maLuot")}</label><input id="luot" name="luot" type="number" className="be-so" min={1} max={100000} defaultValue={500} required /></div>
                  <div className="field"><label htmlFor="ngay">{t.giu("maNgay")}</label><input id="ngay" name="ngay" type="number" className="be-so" min={0} max={365} defaultValue={30} /><span className="hint">{t.giu("maNgayHint")}</span></div>
                  <NutGui className="btn btn-secondary">{t.giu("maTao")}</NutGui>
                </form>
                {dsMa.length > 0 && (
                  <ul className="invite-list">
                    {dsMa.map((m, i) => (
                      <li key={m.id} className="invite-card">
                        <span className="invite-body">
                          <span className="invite-code">{m.code}</span>
                          <span>{t.doan((t, l) => <>{t(`vai.${m.role}` as never)}, {t("maDaDung", { dung: m.used, toiDa: m.max_uses })}{m.expires_at ? `, ${t("maHetHan", { ngay: ngay(m.expires_at, l) })}` : ""}{maHetHieuLuc(m) ? <strong>, {t("maHetHieuLuc")}</strong> : ""}</>)}</span>
                          <details className="gy-mo">
                            <summary>{t.giu("maQr")}</summary>
                            <span className="invite-qr" aria-hidden="true" dangerouslySetInnerHTML={{ __html: qr[i] }} />
                            <p className="muted small invite-link">{linkThamGia(m.code)}</p>
                            <form action={xoaMaAction}>{an({ id: m.id })}<NutGui className="link-btn">{t.giu("maXoa")}</NutGui></form>
                          </details>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            ))}

            {!gvcn.ok ? (
              <ThongBao loai="err" tieuDe={th.ghep((tt) => moTaLoi(tt as never, gvcn.errors[0], coMa))} />
            ) : hang(t.giu("cnTitle"), t.ghep((t) => dsGv.length === 0 ? t("cnChuaCo") : `${t("cnSo", { n: dsGv.length })}${thieuLop > 0 ? `, ${t("cnThieuLop", { n: thieuLop })}` : ""}`), vua === "tvDaLuuLop", (
              dsGv.length === 0 ? <p className="muted">{t.giu("cnRong")}</p> : (
                <>
                  <p className="muted">{t.giu("cnMoTa")}</p>
                  <ul className="notice-list">
                    {dsGv.map((g) => (
                      <li key={g.user_id} className="notice-item">
                        <p className="notice-text"><strong>{g.ten || g.email}</strong><br /><span className="muted">{g.lop.length > 0 ? g.lop.join(", ") : t.giu("cnChuaGan")}</span></p>
                        <details className="gy-mo">
                          <summary aria-label={`${t("cnDoi")}: ${g.ten || g.email}`}>{t.giu("cnDoi")}</summary>
                          <p className="muted">{g.email}</p>
                          <form action={luuLopChuNhiemAction} className="form-row">
                            {an({ userId: g.user_id })}
                            <div className="field">
                              <label htmlFor={`lop-${g.user_id}`}>{t.giu("cnLop")}</label>
                              <input id={`lop-${g.user_id}`} name="lop" type="text" maxLength={1400} defaultValue={g.lop.join(", ")} placeholder="10A1, 10A2" />
                            </div>
                            <NutGui className="btn btn-secondary">{th.giu("chung.luu")}</NutGui>
                          </form>
                        </details>
                      </li>
                    ))}
                  </ul>
                </>
              )
            ))}

            {dongDuoc.ok && dongDuoc.data === true && hang(t.giu("phienTitle"), t.giu("phienTinhTrang"), vua === "daDongPhien", (
              <>
                <p className="muted">{t.giu("phienMoTa")}</p>
                <form action={dongPhienAction} className="form-row">
                  {an()}
                  <div className="field"><label htmlFor="phien_ai">{t.giu("phienAi")}</label><input id="phien_ai" name="ai" type="text" maxLength={254} required /></div>
                  <NutGui className="btn btn-secondary">{t.giu("phienMot")}</NutGui>
                </form>
                <p className="muted">{t.giu("phienCaMoTa")}</p>
                <form action={dongPhienAction} className="form-row">
                  {an({ ca_truong: "1" })}
                  <label className="check"><input type="checkbox" name="hieu" value="1" required />{t.giu("phienHieu")}</label>
                  <NutGui className="btn btn-secondary">{t.giu("phienCa")}</NutGui>
                </form>
              </>
            ))}

            {hang(t.giu("tmTitle"), truong.email_domain ?? t.giu("tmChuaDat"), vua === "tvDaLuuTenMien", (
              <>
                <p className="muted">{t.giu("tmMoTa")}</p>
                {laPa ? (
                  <form action={luuTenMienAction} className="form-row">
                    {an()}
                    <div className="field"><label htmlFor="ten_mien">{t.giu("tmNhan")}</label><input id="ten_mien" name="ten_mien" type="text" maxLength={253} defaultValue={truong.email_domain ?? ""} placeholder="thpt-vidu.edu.vn" /></div>
                    <NutGui className="btn btn-secondary">{th.giu("chung.luu")}</NutGui>
                  </form>
                ) : (
                  <p className="muted">{t.giu("tmChiPa")}</p>
                )}
              </>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
