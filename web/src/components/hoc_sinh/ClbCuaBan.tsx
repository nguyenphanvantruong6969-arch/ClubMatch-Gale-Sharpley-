import { ngayGio } from "@/i18n/ngay_gio";
import HanLon from "@/components/ui/HanLon";
import LienKet from "@/components/LienKet";
import { getTranslations } from "@/i18n/dich_may_chu";
import LienKetHocSinh from "@/components/cong_cu_clb/LienKetHocSinh";
import ThongBao from "@/components/hoc_ky/ThongBao";
import ViecKhaoSat from "@/components/viec_can_lam/ViecKhaoSat";
import type { Rest } from "@/lib/db/rest";
import type { GiaiDoan } from "@/lib/hoc_ky/giai_doan";
import { bayGioVN, docBuoiToi, gomBuoi, sauNgay, xepBuoi, type DongBuoi } from "@/lib/hoc_sinh/trang_chu";
import { docLichCuaToi } from "@/lib/lich/ics";
import { docKetQuaCuaToi } from "@/lib/phan_bo/cua_toi";
import { conHieuLuc, docChoCuaToi } from "@/lib/phan_bo/danh_sach_cho";
import type { KhaoSatCuaToi } from "@/lib/phan_bo/khao_sat";
import { docVong2CuaToi } from "@/lib/phan_bo/vong2";
import { hrefCong } from "@/lib/portal/dieu_huong";
import { chuaXem, docCuaToi as docThongBaoClb } from "@/lib/thong_bao_clb/du_lieu";
import { mucKhaoSat } from "@/lib/viec_can_lam/khao_sat";

type Props = {
  locale: string;
  org: string;
  orgId: string;
  rest: Rest;
  termId: string;
  phase: GiaiDoan;
  khaoSat: KhaoSatCuaToi | null;
  bay?: Date;
};

/**
 * TH1: phần thân trang chủ học sinh sau công bố. Thứ tự: việc đang chờ em trả lời, câu lạc bộ, thông báo chưa đọc, đường dẫn phụ.
 * Một lần đọc hỏng chỉ làm mất phần của nó. KHÔNG đánh dấu thông báo là đã xem (trang kết quả làm việc đó).
 */
export default async function ClbCuaBan({ locale, org, orgId, rest, termId, phase, khaoSat, bay = new Date() }: Props) {
  const t = await getTranslations({ locale, namespace: "hocKy.clbCuaBan" });
  const tk = await getTranslations({ locale, namespace: "bs1" });
  const hrefKq = hrefCong(locale, `/s/${org}/ket-qua`);
  const hrefVong2 = hrefCong(locale, `/s/${org}/vong-2`);
  const lienKet = <LienKetHocSinh locale={locale} org={org} orgId={orgId} rest={rest} truoc={[{ href: hrefKq, nhan: t.giu("ketQua"), loiKetQua: true }]} />;
  if (phase === "ARCHIVED") {
    return (
      <>
        <p className="muted">{t.giu("luuTru")}</p>
        {lienKet}
      </>
    );
  }
  const phamVi = phase === "MONITORING" ? ("doi_clb" as const) : ("chua_co_cho" as const);
  const [kq, cho, lich, phong, v2, tbc] = await Promise.all([
    docKetQuaCuaToi(rest, orgId),
    docChoCuaToi(rest, termId),
    docLichCuaToi(rest, termId),
    docBuoiToi(rest, termId),
    docVong2CuaToi(rest, termId, phamVi),
    docThongBaoClb(rest, termId),
  ]);
  const ketQua = kq.ok && kq.data?.hocKy.id === termId ? kq.data : null;
  const loiMoi = cho.ok && cho.data ? cho.data.loiMoi.filter((o) => conHieuLuc(o, bay)).sort((a, b) => Date.parse(a.het_luc) - Date.parse(b.het_luc)) : [];
  const vong2 = v2.ok && v2.data && v2.data.dang_mo && v2.data.ngay.length > 0 ? v2.data : null;
  const chuaNop = phamVi === "chua_co_cho" && vong2 !== null && vong2.ngay.some((n) => n.da_chon.length === 0);
  const dong: DongBuoi[] = kq.ok
    ? gomBuoi({
      ngay: ketQua?.ngay ?? [],
      dong: ketQua?.dong ?? [],
      clb: ketQua?.clb ?? {},
      doi: cho.ok && cho.data ? cho.data.doi : null,
      lich: lich.ok ? lich.data : null,
      phong: phong.ok ? phong.data ?? [] : [],
      bay,
    })
    : [];
  // Câu lạc bộ được chuyển tới hay đang mời không có tên trong bảng kết quả dựng sẵn.
  const tenBiet = new Map<string, string>(Object.entries(ketQua?.clb ?? {}).map(([id, c]) => [id, c.name]));
  for (const x of dong) if (x.club?.ten) tenBiet.set(x.club.id, x.club.ten);
  const thieu = [...new Set([...dong.flatMap((x) => (x.club ? [x.club.id] : [])), ...loiMoi.map((o) => o.club_id)])].filter((id) => !tenBiet.has(id));
  if (thieu.length > 0) {
    const r = await rest.select<{ id: string; name: string }>("club", `id=in.(${thieu.join(",")})&select=id,name`);
    for (const c of r.ok ? r.data ?? [] : []) tenBiet.set(c.id, c.name);
    for (const x of dong) if (x.club && !x.club.ten) x.club.ten = tenBiet.get(x.club.id) ?? null;
  }
  // Chỉ đọc buổi khi lịch không có (hoặc thiếu) một buổi: để xếp theo thứ trong tuần và gọi tên buổi của lời mời.
  const nhanBuoi = new Map(dong.map((x) => [x.day_id, x.nhan]));
  let thuTu = dong;
  if (dong.some((x) => x.thu === null) || loiMoi.some((o) => !nhanBuoi.get(o.day_id))) {
    const r = await rest.select<{ id: string; label: string; weekday: number | null }>("session_day", `term_id=eq.${termId}&select=id,label,weekday`);
    const buoi = r.ok ? r.data ?? [] : [];
    for (const b of buoi) if (!nhanBuoi.get(b.id)) nhanBuoi.set(b.id, b.label);
    thuTu = xepBuoi(dong, new Map(buoi.map((b) => [b.id, b.weekday])));
  }
  const soMoi = tbc.ok ? chuaXem(tbc.data ?? []).length : 0;
  const thu = ngayGio(locale, { weekday: "long", timeZone: "UTC" });
  const ngayDai = ngayGio(locale, (l) => ({ day: "numeric", month: l === "en" ? "short" : "numeric", timeZone: "UTC" }));
  const tenThu = (n: number, l?: string) => thu(new Date(Date.UTC(2024, 0, n)), l); // 2024-01-01 là thứ Hai
  const khiNao = (x: DongBuoi, l?: string) => {
    if (x.thu === null) return x.nhan;
    return x.bat_dau && x.ket_thuc ? `${tenThu(x.thu, l)} ${x.bat_dau}–${x.ket_thuc}` : tenThu(x.thu, l);
  };
  const hanGio = ngayGio(locale, { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
  const homNay = bayGioVN(bay).ngay;
  const khoaBuoiToi = (ngay: string) => (ngay === homNay ? "buoiHomNay" : ngay === sauNgay(homNay, 1) ? "buoiNgayMai" : "buoiToi");
  const daHet = dong.some((x) => x.toi.loai === "het" && x.nghi.length === 0);
  const ngayNgan = (iso: string, l?: string) => ngayDai(`${iso}T00:00:00Z`, l);
  // BN1: nhiều hơn 3 buổi thì gộp để dòng không dài.
  const chuNghi = (x: DongBuoi) => t.ghep((t, l) => x.nghi.length > 3 ? t("nghiNhieu", { n: x.nghi.length, ngay: ngayNgan(x.nghi[0].ngay, l) }) : t("nghi", { ngay: x.nghi.map((n) => ngayNgan(n.ngay, l)).join(", ") }));
  return (
    <>
      {loiMoi.length > 0 && (
        <div className="clb-cho">
          {loiMoi.map((o) => (
            <div key={o.id} className="loi-moi">
              <h2>{t.ghep((t) => t("loiMoi", { clb: tenBiet.get(o.club_id) ?? t("clbKhac"), buoi: nhanBuoi.get(o.day_id) ?? "" }))}</h2>
              <HanLon nhan={t.giu("loiMoiHan")} gio={t.ghep((_, l) => hanGio(o.het_luc, l))} />
            </div>
          ))}
          <p><LienKet className="btn btn-primary" href={`${hrefKq}#danh-sach-cho`}>{t.giu("traLoiLoiMoi")}</LienKet></p>
        </div>
      )}
      {vong2 && phamVi === "chua_co_cho" && (
        <div className="clb-cho">
          <ThongBao loai="info" tieuDe={t.giu(chuaNop ? "vong2Mo" : "vong2DaNop")} />
          <p>
            <LienKet className={chuaNop && loiMoi.length === 0 ? "btn btn-primary" : "cham"} href={hrefVong2}>{t.giu(chuaNop ? "vong2Nop" : "vong2Xem")}</LienKet>
          </p>
        </div>
      )}
      {vong2 && phamVi === "doi_clb" && <p><LienKet className="cham" href={hrefVong2}>{t.giu("doiClb")}</LienKet></p>}
      <ViecKhaoSat muc={mucKhaoSat(khaoSat)} href={hrefCong(locale, `/s/${org}/khao-sat`)} tx={tk.long} />
      {!kq.ok ? (
        <ThongBao loai="err" tieuDe={t.giu("loiDoc")} />
      ) : dong.length === 0 ? (
        <ThongBao loai="info" tieuDe={t.giu("chuaCoKetQua")} />
      ) : (
        <div>
          {!cho.ok && !lich.ok && <p className="muted">{t.giu("chuaCapNhat")}</p>}
          {daHet && <p className="muted">{t.giu("daHet")}</p>}
          <ul className="hang-ds">
            {thuTu.map((x) => (
              <li key={x.day_id} className="hang">
                <h2 className="hang-ten">{x.club ? x.club.ten ?? t.giu("clbKhongRo") : t.giu("chuaCoClb")}</h2>
                <p className="hang-phu hang-cot hang-buoi num">
                  <span>{t.ghep((_, l) => khiNao(x, l))}</span>
                  <span>{t.ghep((t, l) => x.toi.loai === "ngay" ? t(khoaBuoiToi(x.toi.ngay), { ngay: ngayNgan(x.toi.ngay, l) }) : x.nghi.length > 0 ? t("hetBuoi") : "")}</span>
                  <span>{x.phong ?? ""}</span>
                </p>
                {x.nghi.length > 0 && (
                  <p className="hang-them">
                    <span>{chuNghi(x)}</span>
                    {[...new Map(x.nghi.filter((n) => n.ly_do).map((n) => [`${n.chung ? 1 : 0} ${n.ly_do}`, n])).entries()].map(([k, n]) => (
                      <span key={k} className="muted giu-dong">{t.giu(n.chung ? "truongNghi" : "lyDoNghi", { ly_do: n.ly_do })}</span>
                    ))}
                  </p>
                )}
                {!x.club && !loiMoi.some((o) => o.day_id === x.day_id) && (
                  <p className="hang-them">
                    {vong2?.ngay.some((n) => n.day_id === x.day_id) ? (
                      <LienKet className="cham" href={hrefVong2}>{t.giu("chonBoSung")}</LienKet>
                    ) : (
                      <LienKet className="cham" href={hrefKq}>{t.giu("xemLyDo")}</LienKet>
                    )}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      {soMoi > 0 && <p><LienKet className="cham" href={`${hrefKq}#thong-bao-clb`}>{t.giu("thongBaoMoi", { n: soMoi })}</LienKet></p>}
      {lienKet}
    </>
  );
}
