import { getLocale } from "next-intl/server";
import { xepTheoThu } from "@/lib/hoc_ky/thu_tu_buoi";
import { getTranslations } from "@/i18n/dich_may_chu";
import TrangGiaoVienView, { type SoLieuClb } from "@/components/giao_vien/TrangGiaoVienView";
import FlashView from "@/components/hoc_ky/Flash";
import PhieuThietLapForm, { type NhanPhieu } from "@/components/hoc_ky/PhieuThietLapForm";
import TangCho from "@/components/hoc_ky/TangCho";
import ThongBao from "@/components/hoc_ky/ThongBao";
import TrangCan from "@/components/hoc_ky/TrangCan";
import PortalTabs from "@/components/PortalTabs";
import { layPhien } from "@/lib/auth/phien";
import { docDanhSachHocKy, docOrg, type Clb } from "@/lib/hoc_ky/du_lieu";
import { docNhuCau } from "@/lib/hoc_ky/nhu_cau";
import { moChoGiaiDoan } from "@/lib/phan_bo/danh_sach_cho";
import { docClbDiemDanh } from "@/lib/phan_bo/diem_danh";
import { ngayToiBoNghi } from "@/lib/hoc_sinh/trang_chu";
import { docLichCuaToi } from "@/lib/lich/ics";
import { docFlash, SLUG } from "@/lib/portal/dieu_huong";
import { tabGiaoVien } from "@/lib/portal/tab_cong";
import { coClbDangChay, xepTrang } from "@/lib/portal/trang_giao_vien";
import { luuGioiThieu, luuPhieu, tangChoAction } from "./actions";
import GioiThieuForm, { type NhanGioiThieu } from "@/components/xem_truoc/GioiThieuForm";
import type { GioiThieu } from "@/lib/xem_truoc/du_lieu";
import ChonChuDe from "@/components/xem_truoc/ChonChuDe";
import { CHU_DE, docChuDe, goiYChuDe } from "@/lib/xem_truoc/chu_de";
import { chanChuaDongY } from "@/lib/dong_y/chan";
import type { Locale } from "@/i18n/config";

export const dynamic = "force-dynamic";

export default async function Page({ params, searchParams }: {
  params: Promise<{ org: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { org } = await params;
  const locale = await getLocale();
  await chanChuaDongY(locale as Locale); // PX29: chưa đồng ý thì không đọc và không gửi dữ liệu
  const t = await getTranslations({ locale, namespace: "hocKy" });
  const tt = t.long;
  const tc = await getTranslations({ locale, namespace: "congTab" });
  if (!SLUG.test(org)) return <TrangCan tieuDe={t.giu("khongTimThay.title")} noiDung={t.giu("khongTimThay.body")} />;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={t.giu(`${p.loi}.title`)} noiDung={t.giu(`${p.loi}.body`)} />;
  // LG12: đọc theo đợt, mỗi đợt chỉ chờ đúng thứ nó cần: (1) trường, câu lạc bộ được gán; (2) phần của trường, của câu lạc bộ; (3) phần của học kỳ.
  const [o, gan] = await Promise.all([docOrg(p.rest, org), p.rest.select<{ club_id: string }>("club_staff", `user_id=eq.${p.uid}&select=club_id`)]);
  if (!o.ok || !o.data) return <TrangCan tieuDe={t.giu("khongTimThay.title")} noiDung={t.giu("khongTimThay.body")} />;
  const ids = (gan.data ?? []).map((g) => g.club_id);
  const [chuNhiem, hk, clbs, gtKq, chuDe] = await Promise.all([
    p.rest.select<{ class_name: string }>("homeroom_class", `org_id=eq.${o.data.id}&user_id=eq.${p.uid}&select=class_name&limit=1`),
    docDanhSachHocKy(p.rest, o.data.id),
    ids.length ? p.rest.select<Clb>("club", `id=in.(${ids.join(",")})&select=id,term_id,day_id,name,description,type,capacity,room_capacity,min_members,max_groups,approved,setup_answers&order=name`) : Promise.resolve({ ok: true, data: [] as Clb[], errors: [] }),
    // XT1: đọc lỗi (chưa chạy migration) thì không hiện form, trang như trước
    ids.length ? p.rest.select<GioiThieu & { club_id: string }>("club_gioi_thieu", `club_id=in.(${ids.join(",")})&select=club_id,buoi_thuong_lam,can_chuan_bi,nguoi_phu_trach`) : null,
    docChuDe(p.rest, ids),
  ]);
  const terms = hk.data ?? [];
  const maHk = [...new Set((clbs.data ?? []).map((c) => c.term_id))];
  const docNgay = maHk.length ? p.rest.select<{ id: string; label: string; weekday: number | null }>("session_day", `term_id=in.(${maHk.join(",")})&select=id,label,weekday`) : null;
  const nhomHk = xepTrang(clbs.data ?? [], terms).hienTai; // chỉ để biết học kỳ nào cần đọc thêm
  const hkChay = nhomHk.filter((g) => g.nhom === "dangChay").map((g) => g.hk.id);
  // Đọc song song, mỗi học kỳ một lần (không theo từng câu lạc bộ).
  const [ngay, dem, nhuCau, lich] = await Promise.all([
    docNgay,
    Promise.all(hkChay.map((id) => docClbDiemDanh(p.rest, id))),
    Promise.all(nhomHk.filter((g) => g.nhom === "nhuCau").map((g) => docNhuCau(p.rest, g.hk.id))),
    Promise.all(hkChay.map((id) => docLichCuaToi(p.rest, id))), // BN1: buổi nghỉ sắp tới; lỗi thì không hiện gì
  ]);
  // Câu lạc bộ xếp theo thứ của buổi sinh hoạt (thứ Hai trước), cùng thứ thì theo tên.
  const viTri = new Map(xepTheoThu(ngay?.data ?? []).map((b, i) => [b.id, i]));
  const theoThu = [...(clbs.data ?? [])].sort((a, b) => (viTri.get(a.day_id) ?? 99) - (viTri.get(b.day_id) ?? 99) || a.name.localeCompare(b.name, "vi"));
  const xep = xepTrang(theoThu, terms);
  const dangChay = xep.hienTai.filter((g) => g.nhom === "dangChay");
  const bay = new Date();
  const nghi = new Map(lich.flatMap((r) => (r.ok && r.data ? r.data.muc.flatMap((m) => {
    if (m.vai !== "giao_vien" || !m.nghi?.length) return [];
    const x = ngayToiBoNghi({ tu: r.data!.tu, den: r.data!.den, thu: m.thu, ket_thuc: m.ket_thuc }, m.nghi, bay).nghi[0];
    return x ? [[m.club_id, { ngay: x.ngay, chung: !!x.chung }] as const] : [];
  }) : [])));
  const soTheoClb = new Map(dem.flatMap((r) => (r.ok && r.data ? r.data.clb.map((c) => [c.id, c] as const) : [])));
  const soLieu = new Map<string, SoLieuClb | null>(dangChay.flatMap((g) => g.clb).map((c) => [c.id, soTheoClb.get(c.id) ?? null]));
  const cau = new Map(nhuCau.flatMap((m) => [...m]));
  const tenChuDe = CHU_DE.map((ma) => ({ ma, ten: t(`chuDe.ten.${ma}` as never) }));
  const gt = new Map((gtKq?.data ?? []).map((g) => [g.club_id, g]));
  const nhanGt = Object.fromEntries((["tieuDe", "luuY", "moTa", "buoi_thuong_lam", "can_chuan_bi", "nguoi_phu_trach", "luu"] as const).map((k) => [k, t.giu(`giaoVien.gioiThieu.${k}`)])) as NhanGioiThieu;
  const flash = docFlash(await searchParams);
  const nhan: NhanPhieu = {
    lich: t.giu("giaoVien.lichLabel"), lichViDu: t("giaoVien.lichViDu"), moNhom: t.giu("giaoVien.moNhomLabel"), co: t.giu("chung.co"), khong: t.giu("chung.khong"), choToiDa: t.giu("giaoVien.choToiDaLabel"),
    lyDo: t.giu("giaoVien.lyDoLabel"), lyDoHint: t.giu("giaoVien.lyDoHint"), phong: t.giu("giaoVien.phongLabel"), thanhVien: t.giu("giaoVien.thanhVienLabel"), kyNang: t.giu("giaoVien.kyNangLabel"),
    thuThach: t.giu("giaoVien.thuThachLabel"), thuThachTen: { TRAC_NGHIEM: t.giu("giaoVien.thuThach.TRAC_NGHIEM"), VIDEO: t.giu("giaoVien.thuThach.VIDEO"), ANH: t.giu("giaoVien.thuThach.ANH") },
    diemSan: t.giu("giaoVien.diemSanLabel"), diemSanHint: t.giu("giaoVien.diemSanHint"), loaiTuDong: t.giu("giaoVien.loaiTuDong"), luu: t.giu("giaoVien.luuNut"), canDuyet: t.giu("giaoVien.canDuyet"),
    loaiTen: { FREE: t.giu("loai.FREE"), LIMITED: t.giu("loai.LIMITED"), SELECTIVE: t.giu("loai.SELECTIVE") },
    lyDoLoai: { mo_nhom_duoc: t.giu("lyDoLoai.mo_nhom_duoc"), co_gioi_han_khong_ky_nang: t.giu("lyDoLoai.co_gioi_han_khong_ky_nang"), co_gioi_han_can_ky_nang: t.giu("lyDoLoai.co_gioi_han_can_ky_nang") },
    loi: Object.fromEntries(["thanh_vien_toi_thieu_sai", "thieu_suc_chua_phong", "thieu_so_cho", "thieu_ly_do_gioi_han", "thieu_loai_thu_thach", "diem_san_sai", "loi_chung"].map((k) => [k, t(`loi.${k}` as never)])),
  };
  const sa = (c: Clb) => c.setup_answers as Record<string, unknown>;
  return (
    <div className="wrap page portal">
      <PortalTabs nhanVung={tc("label")} muc={tabGiaoVien(locale, org, "clb", (k) => tc.giu(k), coClbDangChay(xep))} />
      <div className="page-head">
        <h1>{t.giu("giaoVien.title")}</h1>
        {xep.hienTai.some((g) => g.nhom === "thietLap") && <p className="lede">{t.giu("giaoVien.lede")}</p>}
      </div>
      {flash && "ok" in flash && flash.ok === "ketQuaLuu"
        ? <ThongBao loai="ok" tieuDe={t.ghep((t) => t("giaoVien.daLuu", { loai: typeof flash.params.loai === "string" && ["FREE", "LIMITED", "SELECTIVE"].includes(flash.params.loai) ? t(`loai.${flash.params.loai}` as never) : "" }))} />
        : <FlashView flash={flash} t={tt} coMa={(k) => t.has(k as never)} />}
      {!gan.ok || !clbs.ok || !hk.ok ? <ThongBao loai="err" tieuDe={t.giu("giaoVien.chuaTaiDuoc")} /> : (
        <TrangGiaoVienView
          d={{
            locale, org, xep, terms, nhan: tt, soLieu, nghi,
            chuNhiem: (chuNhiem.data ?? []).length > 0,
            buoi: new Map((ngay?.data ?? []).map((b) => [b.id, b.label])),
            hkSuKien: terms.find((x) => moChoGiaiDoan(x.phase))?.id,
            tangCho: (c) => c.capacity !== null && <TangCho locale={locale} action={tangChoAction} an={{ locale, org }} id={c.id} ten={c.name} cho={c.capacity} nhuCau={cau.get(c.id)} />,
            gioiThieu: gtKq?.ok ? (c, gon) => (
              <GioiThieuForm action={luuGioiThieu} clubId={c.id} locale={locale} org={org} moTa={c.description ?? ""} gt={gt.get(c.id)}
                nhan={gon ? { ...nhanGt, tieuDe: t.giu("giaoVien.gioiThieu.ngan") } : nhanGt} gon={gon ? c.name : undefined}
                chuDe={chuDe && (
                  <ChonChuDe id={`cd-${c.id}`} nhan={t.giu("chuDe.nhan")} daLuu={chuDe.get(c.id) ?? ""} chuaLuu={t.giu("chuDe.chuaLuu")} macDinh={chuDe.get(c.id) ?? goiYChuDe(c.name) ?? ""} chuaChon={t("chuDe.chuaChon")} tuyChon={tenChuDe} />
                )} />
            ) : undefined,
            phieu: (c) => (
              <PhieuThietLapForm
                action={luuPhieu} clubId={c.id} locale={locale} org={org} khoi={false} nhan={nhan}
                bd={{
                  lichSinhHoat: String(sa(c).lich_sinh_hoat ?? ""), moNhom: c.type === "FREE", sucChuaToiDa: c.capacity, lyDoGioiHan: String(sa(c).ly_do_gioi_han ?? ""),
                  sucChuaPhong: c.room_capacity, soThanhVienToiThieu: c.min_members ?? undefined, canKyNang: c.type === "SELECTIVE",
                  loaiThuThach: (sa(c).loai_thu_thach as never) ?? undefined, diemSan: typeof sa(c).diem_san === "number" ? (sa(c).diem_san as number) : undefined,
                }}
              />
            ),
          }}
        />
      )}
    </div>
  );
}
