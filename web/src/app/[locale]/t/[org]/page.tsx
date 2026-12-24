import { getTranslations, setRequestLocale } from "next-intl/server";
import FlashView from "@/components/hoc_ky/Flash";
import PhieuThietLapForm, { type NhanPhieu } from "@/components/hoc_ky/PhieuThietLapForm";
import TangCho from "@/components/hoc_ky/TangCho";
import ThongBao from "@/components/hoc_ky/ThongBao";
import TrangCan from "@/components/hoc_ky/TrangCan";
import PortalTabs from "@/components/PortalTabs";
import { layPhien } from "@/lib/auth/phien";
import { docOrg, type Clb, type HocKy } from "@/lib/hoc_ky/du_lieu";
import { docNhuCau } from "@/lib/hoc_ky/nhu_cau";
import { loaiBiKhoa } from "@/lib/hoc_ky/loai_clb";
import { docFlash, hrefCong, SLUG } from "@/lib/portal/dieu_huong";
import { tabGiaoVien } from "@/lib/portal/tab_cong";
import { luuGioiThieu, luuPhieu, tangChoAction } from "./actions";
import GioiThieuForm, { type NhanGioiThieu } from "@/components/xem_truoc/GioiThieuForm";
import type { GioiThieu } from "@/lib/xem_truoc/du_lieu";

export const dynamic = "force-dynamic";

export default async function Page({ params, searchParams }: {
  params: Promise<{ locale: string; org: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale, org } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "hocKy" });
  const tt = (k: string, v?: Record<string, string | number>) => t(k as never, v as never);
  const tc = await getTranslations({ locale, namespace: "congTab" });
  if (!SLUG.test(org)) return <TrangCan tieuDe={t("khongTimThay.title")} noiDung={t("khongTimThay.body")} />;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={t(`${p.loi}.title`)} noiDung={t(`${p.loi}.body`)} />;
  const o = await docOrg(p.rest, org);
  if (!o.ok || !o.data) return <TrangCan tieuDe={t("khongTimThay.title")} noiDung={t("khongTimThay.body")} />;
  const [gan, chuNhiem] = await Promise.all([
    p.rest.select<{ club_id: string }>("club_staff", `user_id=eq.${p.uid}&select=club_id`),
    p.rest.select<{ class_name: string }>("homeroom_class", `org_id=eq.${o.data.id}&user_id=eq.${p.uid}&select=class_name&limit=1`),
  ]);
  const ids = (gan.data ?? []).map((g) => g.club_id);
  const clbs = ids.length ? await p.rest.select<Clb>("club", `id=in.(${ids.join(",")})&select=id,term_id,day_id,name,description,type,capacity,room_capacity,min_members,max_groups,approved,setup_answers&order=name`) : { ok: true, data: [] as Clb[], errors: [] };
  const termIds = [...new Set((clbs.data ?? []).map((c) => c.term_id))];
  const hk = termIds.length ? await p.rest.select<HocKy>("term", `id=in.(${termIds.join(",")})&org_id=eq.${o.data.id}&select=id,org_id,name,phase,opens_at,closes_at,copied_from`) : { ok: true, data: [] as HocKy[], errors: [] };
  const hocKy = new Map((hk.data ?? []).map((h) => [h.id, h]));
  const nhuCau = new Map((await Promise.all((hk.data ?? []).filter((h) => h.phase === "DEMAND_REVIEW").map((h) => docNhuCau(p.rest, h.id)))).flatMap((m) => [...m]));
  // XT1: đọc lỗi (chưa chạy migration) thì không hiện form, trang như trước
  const gtKq = ids.length ? await p.rest.select<GioiThieu & { club_id: string }>("club_gioi_thieu", `club_id=in.(${ids.join(",")})&select=club_id,buoi_thuong_lam,can_chuan_bi,nguoi_phu_trach`) : null;
  const gt = new Map((gtKq?.data ?? []).map((g) => [g.club_id, g]));
  const nhanGt = Object.fromEntries((["tieuDe", "luuY", "moTa", "buoi_thuong_lam", "can_chuan_bi", "nguoi_phu_trach", "luu"] as const).map((k) => [k, t(`giaoVien.gioiThieu.${k}`)])) as NhanGioiThieu;
  const flash = docFlash(await searchParams);
  const nhan: NhanPhieu = {
    lich: t("giaoVien.lichLabel"), moNhom: t("giaoVien.moNhomLabel"), co: t("chung.co"), khong: t("chung.khong"), choToiDa: t("giaoVien.choToiDaLabel"),
    lyDo: t("giaoVien.lyDoLabel"), lyDoHint: t("giaoVien.lyDoHint"), phong: t("giaoVien.phongLabel"), thanhVien: t("giaoVien.thanhVienLabel"), kyNang: t("giaoVien.kyNangLabel"),
    thuThach: t("giaoVien.thuThachLabel"), thuThachTen: { TRAC_NGHIEM: t("giaoVien.thuThach.TRAC_NGHIEM"), VIDEO: t("giaoVien.thuThach.VIDEO"), ANH: t("giaoVien.thuThach.ANH") },
    diemSan: t("giaoVien.diemSanLabel"), diemSanHint: t("giaoVien.diemSanHint"), loaiTuDong: t("giaoVien.loaiTuDong"), luu: t("giaoVien.luuNut"), canDuyet: t("giaoVien.canDuyet"),
    loaiTen: { FREE: t("loai.FREE"), LIMITED: t("loai.LIMITED"), SELECTIVE: t("loai.SELECTIVE") },
    lyDoLoai: { mo_nhom_duoc: t("lyDoLoai.mo_nhom_duoc"), co_gioi_han_khong_ky_nang: t("lyDoLoai.co_gioi_han_khong_ky_nang"), co_gioi_han_can_ky_nang: t("lyDoLoai.co_gioi_han_can_ky_nang") },
    loi: Object.fromEntries(["thanh_vien_toi_thieu_sai", "thieu_suc_chua_phong", "thieu_so_cho", "thieu_ly_do_gioi_han", "thieu_loai_thu_thach", "diem_san_sai", "loi_chung"].map((k) => [k, t(`loi.${k}` as never)])),
  };
  const sa = (c: Clb) => c.setup_answers as Record<string, unknown>;
  return (
    <div className="wrap page portal">
      <PortalTabs nhanVung={tc("label")} muc={tabGiaoVien(locale, org, "clb", (k) => tc(k as never))} />
      <div className="page-head">
        <p className="eyebrow">{o.data.name}</p>
        <h1>{t("giaoVien.title")}</h1>
        <p className="lede">{t("giaoVien.lede")}</p>
        {(chuNhiem.data ?? []).length > 0 && <a className="btn btn-primary" href={hrefCong(locale, `/t/${org}/lop`)}>{t("giaoVien.lopChuNhiemLink")}</a>}
      </div>
      {flash && "ok" in flash && flash.ok === "ketQuaLuu"
        ? <ThongBao loai="ok" tieuDe={t("giaoVien.daLuu", { loai: typeof flash.params.loai === "string" && ["FREE", "LIMITED", "SELECTIVE"].includes(flash.params.loai) ? t(`loai.${flash.params.loai}` as never) : "" })} />
        : <FlashView flash={flash} t={tt} coMa={(k) => t.has(k as never)} nhanGiaiDoan={(g) => t(`giaiDoan.${g}` as never)} />}
      {(clbs.data ?? []).length === 0 && <p className="muted">{t("giaoVien.chuaCo")}</p>}
      {(clbs.data ?? []).filter((c) => hocKy.has(c.term_id)).map((c) => {
        const h = hocKy.get(c.term_id)!;
        const khoi = loaiBiKhoa(h.phase) || (h.phase !== "SETUP" && h.phase !== "PRECHECK");
        return (
          <section key={c.id} className="section" aria-labelledby={`c-${c.id}`}>
            <h2 id={`c-${c.id}`}>{c.name}</h2>
            <p className="muted">{h.name} · {t(`giaiDoan.${h.phase}` as never)} · {t(`loai.${c.type}` as never)}</p>
            {h.phase === "DEMAND_REVIEW" && c.capacity !== null && (
              <>
                <p className="muted">{t("nhuCau.moTa")}</p>
                <TangCho locale={locale} action={tangChoAction} an={{ locale, org }} id={c.id} ten={c.name} cho={c.capacity} nhuCau={nhuCau.get(c.id)} />
              </>
            )}
            {khoi && <ThongBao loai="info" tieuDe={t(loaiBiKhoa(h.phase) ? "giaoVien.khoa" : "giaoVien.chuaCoQuyen")} />}
            <PhieuThietLapForm
              action={luuPhieu} clubId={c.id} locale={locale} org={org} khoi={khoi} nhan={nhan}
              bd={{
                lichSinhHoat: String(sa(c).lich_sinh_hoat ?? ""), moNhom: c.type === "FREE", sucChuaToiDa: c.capacity, lyDoGioiHan: String(sa(c).ly_do_gioi_han ?? ""),
                sucChuaPhong: c.room_capacity, soThanhVienToiThieu: c.min_members ?? undefined, canKyNang: c.type === "SELECTIVE",
                loaiThuThach: (sa(c).loai_thu_thach as never) ?? undefined, diemSan: typeof sa(c).diem_san === "number" ? (sa(c).diem_san as number) : undefined,
              }}
            />
            {gtKq?.ok && h.phase !== "ARCHIVED" && (
              <GioiThieuForm action={luuGioiThieu} clubId={c.id} locale={locale} org={org} moTa={c.description ?? ""} gt={gt.get(c.id)} nhan={nhanGt} />
            )}
          </section>
        );
      })}
    </div>
  );
}
