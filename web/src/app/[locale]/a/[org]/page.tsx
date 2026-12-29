import { ngayGio } from "@/i18n/ngay_gio";
import LienKet from "@/components/LienKet";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
import type { Locale } from "@/i18n/config";
import { GIAI_DOAN, type GiaiDoan } from "@/lib/hoc_ky/giai_doan";
import HangGap from "@/components/cong_cu_clb/HangGap";
import HangLienKet from "@/components/hoc_ky/HangLienKet";
import LoiVaoHocKy from "@/components/hoc_ky/LoiVaoHocKy";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { buocTiep, docDanhSachHocKy, docOrg, docTienDo, kiemTraChuyen } from "@/lib/hoc_ky/du_lieu";
import {
  buocThuatSi, chonHocKyHienTai, congTienDo, coTienDo, phanTramBuoc, phanTramTheoLop, type BuocThuatSi, type MaBuoc,
  type PhanTramLop, type TongTienDo, viecTiepTheo, type Viec,
} from "@/lib/trang_chu_admin/viec_tiep";
import { passkeyBat } from "@/lib/passkey/cau_hinh";
import { hrefCong } from "@/lib/portal/dieu_huong";
import type { MoKhoa } from "@/lib/che_do/mo_khoa";
import { privateMetadata } from "@/lib/seo";

export async function generateMetadata() {
  const locale = await getLocale();
  return privateMetadata(locale, "/a/[org]");
}

/**
 * Trang chủ quản trị (UI2 + F2/A2 + UX1): thuật sĩ 5 bước có thanh tiến độ (Tạo trường → Nhập danh sách → Phát mã → Mở/đóng cổng →
 * Xếp và công bố), việc tiếp theo của học kỳ đang chạy nằm trong bước đang làm, bảng % đã nộp theo lớp khi cổng đang mở; lối vào
 * Học kỳ, Tiến độ và Nhật ký. Chỉ đọc.
 */
export default async function Page({ params }: { params: Promise<{ org: string }> }) {
  const { org } = await params;
  const locale = await getLocale();
  const user = await requirePortal(locale as Locale, "/a/[org]", org);
  const t = await getTranslations({ locale, namespace: "portal" });
  const tGd = await getTranslations({ locale, namespace: "hocKy.giaiDoan" });
  const tGdCau = await getTranslations({ locale, namespace: "hocKy.giaiDoanTrongCau" });
  const tV = await getTranslations({ locale, namespace: "trangChuAdmin" });
  const tW = await getTranslations({ locale, namespace: "trangChuAdmin.thuatSi" });
  const tK = await getTranslations({ locale, namespace: "moKhoa.admin" });
  const luc = ngayGio(locale, { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
  const tX = await getTranslations({ locale, namespace: "xoaDuLieu" });
  const tH = await getTranslations({ locale, namespace: "hocKy" });
  const tP = await getTranslations({ locale, namespace: "passkey" });
  const tM = await getTranslations({ locale, namespace: "thanhVien" });

  // Đọc tên trường và học kỳ; đọc lỗi thì vẫn hiện trang với lối vào Học kỳ.
  let dsHocKy: { id: string; name: string; phase: GiaiDoan }[] | null = null;
  let viec: Viec[] = [];
  let tienDo: TongTienDo | null = null;
  let theoLop: PhanTramLop[] = [];
  let coDanhSach: boolean | null = null;
  let coMa: boolean | null = null;
  let moKhoa: MoKhoa[] = [];
  const p = await layPhien();
  if (!("loi" in p)) {
    const o = await docOrg(p.rest, org);
    if (o.ok && o.data) {
      const id = o.data.id;
      // Ba lần đọc song song; hai lần sau chỉ hỏi "có ít nhất một dòng không" (limit=1).
      const [ds, ros, moi, mk] = await Promise.all([
        docDanhSachHocKy(p.rest, id),
        p.rest.select<{ id: string }>("roster_entry", `org_id=eq.${id}&select=id&limit=1`),
        p.rest.select<{ id: string }>("invite", `org_id=eq.${id}&role=eq.student&select=id&limit=1`),
        // LT4: các lần quản trị nền tảng mở khoá khẩn trường này (minh bạch với admin trường).
        p.rest.select<MoKhoa>("mo_khoa_khan", `org_id=eq.${id}&select=id,org_id,ly_do,mo_luc,het_luc,dong_luc&order=mo_luc.desc&limit=5`),
      ]);
      if (ds.ok) dsHocKy = ds.data ?? [];
      if (mk.ok) moKhoa = mk.data ?? [];
      coDanhSach = ros.ok ? (ros.data?.length ?? 0) > 0 : null;
      coMa = moi.ok ? (moi.data?.length ?? 0) > 0 : null;
      if (!coMa && coDanhSach) {
        // Em đã vào trường theo danh sách cũng là đã nhận mã.
        const vao = await p.rest.select<{ id: string }>("roster_entry", `org_id=eq.${id}&claimed_by=not.is.null&select=id&limit=1`);
        if (vao.ok && (vao.data?.length ?? 0) > 0) coMa = true;
      }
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
      theoLop = hk.phase === "OPEN" && td && td.ok && td.data ? phanTramTheoLop(td.data.lop) : [];
      viec = viecTiepTheo({ phase: hk.phase, soThieu: thu === null ? 0 : thu.ok ? 0 : thu.errors.length || null, tienDo });
    }
  }
  const hienTai = chonHocKyHienTai(dsHocKy ?? []);
  // LB4: sau công bố, mọi trang việc của học kỳ mở thẳng từ đây. Muốn công bố thì phải chọn một lần xếp, nên không cần đọc lại.
  const daCongBo = !!hienTai && GIAI_DOAN.indexOf(hienTai.phase) >= GIAI_DOAN.indexOf("PUBLISHED");
  const nhanViec = (v: Viec) => tV.ghep((tV, l) => tV(`viec.${v.ma}` as never, { ...v.tham, ...(v.tham.giaiDoan ? { giaiDoan: tGdCau.o(l)(String(v.tham.giaiDoan) as never) } : {}) } as never));
  const denViec = (v: Viec) => hienTai ? hrefCong(locale, v.den === "tienDo" ? `/a/${org}/hoc-ky/${hienTai.id}/tien-do` : `/a/${org}/hoc-ky/${hienTai.id}`) : hrefCong(locale, `/a/${org}/hoc-ky`);
  const hocKy = hrefCong(locale, `/a/${org}/hoc-ky`);
  const ganDay = (dsHocKy ?? []).slice(0, 3);
  const buoc: BuocThuatSi[] = buocThuatSi({ coDanhSach, coMa, phase: hienTai?.phase ?? null });
  const pt = phanTramBuoc(buoc);
  const soXong = buoc.filter((b) => b.trangThai === "xong").length;
  const denBuoc: Record<MaBuoc, string> = {
    taoTruong: hrefCong(locale, `/a/${org}/thanh-vien`),
    nhapDanhSach: hrefCong(locale, `/a/${org}/thanh-vien/nhap`),
    phatMa: hrefCong(locale, `/a/${org}/thanh-vien`),
    moDongCong: hienTai ? hrefCong(locale, `/a/${org}/hoc-ky/${hienTai.id}`) : hocKy,
    xepCongBo: hienTai ? hrefCong(locale, `/a/${org}/hoc-ky/${hienTai.id}/phan-bo`) : hocKy,
  };
  const nutBuoc = (ma: MaBuoc) => (ma === "moDongCong" && !hienTai ? tW.giu("taoHocKy") : tW.giu(`buoc.${ma}.nut`));

  // Việc tiếp theo nằm trong bước đang làm; năm bước đã xong thì đứng riêng ở đầu.
  const coBuocDang = buoc.some((b) => b.trangThai === "dang");
  const coDemNop = viec.some((v) => v.ma === "conChuaNop" || v.ma === "daNopHet");
  const dsViec = viec.length > 0 && (
    <>
      {!coDemNop && tienDo && tienDo.tong > 0 && <p>{tV.giu("daNop", { nop: tienDo.nop, tong: tienDo.tong })}</p>}
      <ul className="viec-ds">
        {viec.map((v) => (
          <li key={v.ma}><LienKet href={denViec(v)}>{nhanViec(v)}</LienKet></li>
        ))}
      </ul>
    </>
  );
  const bangLop = (ds: PhanTramLop[], chuThich: React.ReactNode) => (
    <div className="table-wrap bang-du bang-gon" tabIndex={0}>
      <table className="progress-table">
        <caption className={chuThich ? "muted" : "visually-hidden"}>{chuThich || tW.giu("lop.tieuDe")}</caption>
        <thead><tr><th scope="col">{tW.giu("lop.cotLop")}</th><th scope="col" className="cot-so">{tW.giu("lop.cotNop")}</th><th scope="col" className="cot-so">{tW.giu("lop.cotPhanTram")}</th></tr></thead>
        <tbody>
          {ds.map((l) => (
            <tr key={l.lop}>
              <th scope="row">{l.lop || tW.giu("lop.chuaXepLop")}</th>
              <td className="cot-so">{tW.giu("lop.nopTren", { nop: l.nop, tong: l.tong })}</td>
              <td className="cot-so">
                <span className="seat-bar" aria-hidden="true"><span className="seat-fill" style={{ width: `${l.pt}%` }} /></span>
                <span>{l.pt}%</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
  const LOP_HIEN = 6;

  return (
    <div className="wrap page portal">
      <div className="page-head">
        <h1>{t.giu("admin.title")}</h1>
      </div>
      <div className="hai-cot">
        <div className="cot-chinh">
          {!coBuocDang && hienTai && (
            <section className="section" aria-labelledby="viec">
              <h2 id="viec">{tV.giu("tieuDe")}</h2>
              {dsViec}
            </section>
          )}
          {daCongBo && hienTai && (
            <div className="luoi-nhom">
              <LoiVaoHocKy locale={locale} org={org} term={hienTai.id} daCongBo daChon coLan />
            </div>
          )}
          <section className="section" aria-labelledby="thuat-si">
            <h2 id="thuat-si">{tW.giu("tieuDe")}</h2>
            <p className="muted">
              {tW.giu("tienDo", { xong: soXong, tong: buoc.length })}
              {hienTai && <>. {tV.giu("hocKyHienTai", { ten: hienTai.name })} <span className="chip">{tGd.giu(hienTai.phase)}</span></>}
            </p>
            <span className="seat-bar thuat-si-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pt}
              aria-valuetext={tW("tienDo", { xong: soXong, tong: buoc.length })}
              aria-label={tW("tienDo", { xong: soXong, tong: buoc.length })}>
              <span className="seat-fill" style={{ width: `${pt}%` }} />
            </span>
            <ol className="thuat-si">
              {buoc.map((b, i) => (
                <li key={b.ma} data-trang-thai={b.trangThai} aria-current={b.trangThai === "dang" ? "step" : undefined}>
                  <span className="rank-n" aria-hidden="true">{i + 1}</span>
                  <div className="thuat-si-noi-dung">
                    <h3>
                      {tW.giu(`buoc.${b.ma}.ten` as never)}{" "}
                      <span className={b.trangThai === "xong" ? "chip chip-ok" : "chip"}>
                        {b.trangThai === "xong" && (
                          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                            <path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2" />
                          </svg>
                        )}
                        {tW.giu(`trangThai.${b.trangThai}`)}
                      </span>
                    </h3>
                    {b.trangThai === "dang" && (
                      <>
                        <p className="muted">{tW.giu(`buoc.${b.ma}.moTa` as never)}</p>
                        {dsViec}
                        <p className="row-actions"><LienKet className="btn btn-primary" href={denBuoc[b.ma]}>{nutBuoc(b.ma)}</LienKet></p>
                        {b.ma === "moDongCong" && theoLop.length > 0 && (
                          <>
                            {bangLop(theoLop.slice(0, LOP_HIEN), tW.giu("lop.tieuDe"))}
                            {theoLop.length > LOP_HIEN && (
                              <details className="gy-mo">
                                <summary>{tW.giu("lop.them", { n: theoLop.length - LOP_HIEN })}</summary>
                                {bangLop(theoLop.slice(LOP_HIEN), "")}
                              </details>
                            )}
                          </>
                        )}
                      </>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>
        <div className="cot-phu">
          <section className="section" aria-labelledby="hk">
            <h2 id="hk">{t.giu("adminHome.hocKyTieuDe")}</h2>
            {dsHocKy === null ? (
              <p className="muted">{t.giu("adminHome.loiDoc")}</p>
            ) : ganDay.length === 0 ? (
              <p className="muted">{t.giu("adminHome.chuaCo")}</p>
            ) : null}
            <div className="hang-gap-ds">
              {ganDay.map((h) => (
                <HangLienKet key={h.id} hinh="hocKy" href={hrefCong(locale, `/a/${org}/hoc-ky/${h.id}`)} ten={h.name} tinhTrang={tGd.giu(h.phase as never)} />
              ))}
              {/* Tiến độ của học kỳ cũ mở từ thẻ trong trang học kỳ đó. */}
              {ganDay[0] && <HangLienKet hinh="tienDo" href={hrefCong(locale, `/a/${org}/hoc-ky/${(hienTai ?? ganDay[0]).id}/tien-do`)} ten={t.giu("adminHome.tienDo")} />}
              {/* LB4: trước công bố, lịch buổi và ngày nghỉ cũng mở thẳng từ đây. */}
              {hienTai && !daCongBo && <HangLienKet hinh="lich" href={hrefCong(locale, `/a/${org}/hoc-ky/${hienTai.id}/lich`)} ten={tH.giu("lich.tieuDe")} />}
              <HangLienKet hinh="danhSach" href={hocKy} ten={dsHocKy && dsHocKy.length === 0 ? t.giu("adminHome.taoDau") : t.giu("adminHome.tatCa")} />
            </div>
          </section>
          {/* BT2: nhóm có tên (V6); thành viên mở được cả khi năm bước đã xong; việc xoá dữ liệu đứng cuối (S9). */}
          <section className="section" aria-labelledby="truong">
            <h2 id="truong">{tW.giu("nhomTruong")}</h2>
            <div className="hang-gap-ds">
              <HangLienKet hinh="thanhVien" coThanhBen href={hrefCong(locale, `/a/${org}/thanh-vien`)} ten={tM.giu("title")} />
              <HangLienKet hinh="nhatKy" coThanhBen href={hrefCong(locale, `/a/${org}/nhat-ky`)} ten={tV.giu("nhatKy.tieuDe")} />
              {passkeyBat() && <HangLienKet hinh="passkey" coThanhBen href={hrefCong(locale, `/a/${org}/passkey`)} ten={tP.giu("truong.tieuDe")} />}
              {moKhoa.length > 0 && (
                <HangGap nhom="qt" ten={tV.giu("moKhoaTen")} tinhTrang={tV.giu("moKhoaTt", { n: moKhoa.length })}>
                  <ul>
                    {moKhoa.map((k) => (<li key={k.id} className="muted">{tK.ghep((tK, l) => tK("dong", { luc: luc(k.mo_luc, l), ly_do: k.ly_do }))}</li>))}
                  </ul>
                </HangGap>
              )}
              <HangLienKet hinh="xoa" href={hrefCong(locale, `/a/${org}/xoa-du-lieu`)} ten={tX.giu("tieuDe")} tinhTrang={tV.giu("xoaTt")} />
            </div>
          </section>
          <p className="muted">{t.ghep((t) => `${t("account")}: ${user.email}`)}</p>
        </div>
      </div>
    </div>
  );
}
