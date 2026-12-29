import HangLienKet from "@/components/hoc_ky/HangLienKet";
import { getTranslations } from "@/i18n/dich_may_chu";
import { hrefCong } from "@/lib/portal/dieu_huong";

/**
 * LB4: lối vào mọi trang việc của một học kỳ, chỉ gồm trang mở được ở giai đoạn này. Trang xếp câu lạc bộ dùng, và sau công bố
 * trang chủ quản trị cũng dùng, nên từ trang chủ tới mỗi việc chỉ còn một lần bấm.
 */
export default async function LoiVaoHocKy({ locale, org, term, daCongBo, daChon, coLan }: {
  locale: string; org: string; term: string; daCongBo: boolean;
  /** Đã chọn một lần xếp để công bố. */
  daChon: boolean;
  /** Có ít nhất một lần xếp. */
  coLan: boolean;
}) {
  const t = await getTranslations({ locale, namespace: "hocKy" });
  const lk = await getTranslations({ locale, namespace: "bs3.lienKet" });
  const b2 = await getTranslations({ locale, namespace: "bs2" });
  const tc = await getTranslations({ locale, namespace: "thongBaoClb" });
  const trang = (duong: string) => hrefCong(locale, `/a/${org}/hoc-ky/${term}/${duong}`);
  return (
    <>
      {/* BT2: nhiều hơn sáu trang thì đứng dưới tên nhóm (V6): chỗ trong câu lạc bộ, rồi hoạt động hằng tuần. */}
      {daCongBo ? (
        <>
          <section className="section" aria-labelledby="nhom-cho">
            <h2 id="nhom-cho">{t.giu("phanBo.nhomCho")}</h2>
            <div className="hang-gap-ds">
              <HangLienKet hinh="danhSachCho" href={trang("danh-sach-cho")} ten={t.giu("cho.tieuDe")} />
              <HangLienKet hinh="baoSai" href={trang("khieu-nai")} ten={t.giu("khieuNai.tieuDe")} tinhTrang={t.giu("khieuNai.tt")} />
              <HangLienKet hinh="doiCho" href={trang("doi-cho")} ten={t.giu("doiTay.tieuDe")} />
              {daChon && (
                <>
                  <HangLienKet hinh="vong2" href={trang("vong-2")} ten={b2.giu("admin.moTrang")} />
                  <HangLienKet hinh="doiClb" href={`${trang("vong-2")}?pv=doi_clb`} ten={b2.giu("admin.doiClb.moTrang")} />
                </>
              )}
              <HangLienKet hinh="goiY" href={trang("goi-y-chi-tieu")} ten={t.giu("goiYChiTieu.tieuDe")} />
            </div>
          </section>
          <section className="section" aria-labelledby="nhom-hd">
            <h2 id="nhom-hd">{t.giu("phanBo.nhomHoatDong")}</h2>
            <div className="hang-gap-ds">
              <HangLienKet hinh="diemDanh" href={trang("diem-danh")} ten={t.giu("diemDanh.tieuDe")} tinhTrang={t.giu("diemDanh.tt")} />
              <HangLienKet hinh="tinhHinh" href={trang("tinh-hinh-clb")} ten={t.giu("tinhHinh.tieuDe")} />
              <HangLienKet hinh="suKien" href={trang("su-kien")} ten={t.giu("suKien.tieuDe")} />
              <HangLienKet hinh="thongBaoClb" href={trang("thong-bao-clb")} ten={tc.giu("tieuDe")} />
              <HangLienKet hinh="lich" href={trang("lich")} ten={t.giu("lich.tieuDe")} />
            </div>
          </section>
        </>
      ) : (
        <section className="section" aria-labelledby="viec-pb">
          <h2 id="viec-pb">{t.giu("phanBo.chuanBi")}</h2>
          <div className="hang-gap-ds">
            <HangLienKet hinh="lich" href={trang("lich")} ten={t.giu("lich.tieuDe")} />
          </div>
        </section>
      )}
      {coLan && (
        <section className="section" aria-labelledby="tai-lieu">
          <h2 id="tai-lieu">{t.giu("phanBo.taiLieu")}</h2>
          <div className="hang-gap-ds">
            {daChon && (
              <>
                <HangLienKet hinh="danhSach" href={trang("danh-sach")} ten={t.giu("phanBo.moDanhSach")} />
                <HangLienKet hinh="bienBan" href={trang("bien-ban")} ten={lk.giu("bienBan")} />
                <HangLienKet hinh="phieu" href={trang("phieu")} ten={lk.giu("phieu")} />
                <HangLienKet hinh="baoCao" href={trang("bao-cao")} ten={lk.giu("baoCao")} />
              </>
            )}
            <HangLienKet hinh="congBang" href={trang("cong-bang")} ten={t.giu("congBang.tieuDe")} />
          </div>
        </section>
      )}
    </>
  );
}
