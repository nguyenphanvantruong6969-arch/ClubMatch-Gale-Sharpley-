import { getTranslations } from "next-intl/server";
import LienKetHocSinh from "@/components/cong_cu_clb/LienKetHocSinh";
import ThongBao from "@/components/hoc_ky/ThongBao";
import ViecKhaoSat from "@/components/viec_can_lam/ViecKhaoSat";
import type { Rest } from "@/lib/db/rest";
import type { GiaiDoan } from "@/lib/hoc_ky/giai_doan";
import { docBuoiToi, gomBuoi, type DongBuoi } from "@/lib/hoc_sinh/trang_chu";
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
  const lienKet = <LienKetHocSinh locale={locale} org={org} orgId={orgId} rest={rest} truoc={[{ href: hrefKq, nhan: t("ketQua"), loiKetQua: true }]} />;
  if (phase === "ARCHIVED") {
    return (
      <>
        <p className="muted">{t("luuTru")}</p>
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
  const loiMoi = cho.ok && cho.data ? cho.data.loiMoi.filter((o) => conHieuLuc(o, bay)) : [];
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
  // Câu lạc bộ được chuyển tới sau công bố không có tên trong bảng kết quả dựng sẵn.
  const thieu = dong.flatMap((x) => (x.club && !x.club.ten ? [x.club.id] : []));
  if (thieu.length > 0) {
    const r = await rest.select<{ id: string; name: string }>("club", `id=in.(${thieu.join(",")})&select=id,name`);
    const ten = new Map((r.ok ? r.data ?? [] : []).map((c) => [c.id, c.name]));
    for (const x of dong) if (x.club && !x.club.ten) x.club.ten = ten.get(x.club.id) ?? null;
  }
  const soMoi = tbc.ok ? chuaXem(tbc.data ?? []).length : 0;
  const en = locale === "en";
  const thu = new Intl.DateTimeFormat(en ? "en-GB" : "vi-VN", { weekday: "long", timeZone: "UTC" });
  const ngayDai = new Intl.DateTimeFormat(en ? "en-GB" : "vi-VN", { day: "numeric", month: en ? "short" : "numeric", timeZone: "UTC" });
  const tenThu = (n: number) => thu.format(new Date(Date.UTC(2024, 0, n))); // 2024-01-01 là thứ Hai
  const khiNao = (x: DongBuoi) => {
    if (x.thu === null) return x.nhan;
    return x.bat_dau && x.ket_thuc ? `${tenThu(x.thu)} ${x.bat_dau}–${x.ket_thuc}` : tenThu(x.thu);
  };
  const daHet = dong.some((x) => x.toi.loai === "het");
  return (
    <>
      {loiMoi.length > 0 && (
        <div>
          <ThongBao loai="info" tieuDe={t("loiMoi")} />
          <p><a className="btn btn-primary btn-small" href={`${hrefKq}#danh-sach-cho`}>{t("traLoiLoiMoi")}</a></p>
        </div>
      )}
      {vong2 && phamVi === "chua_co_cho" && (
        <div>
          <ThongBao loai="info" tieuDe={t(chuaNop ? "vong2Mo" : "vong2DaNop")} />
          <p>
            <a className={chuaNop && loiMoi.length === 0 ? "btn btn-primary btn-small" : "cham"} href={hrefVong2}>{t(chuaNop ? "vong2Nop" : "vong2Xem")}</a>
          </p>
        </div>
      )}
      {vong2 && phamVi === "doi_clb" && <p><a className="cham" href={hrefVong2}>{t("doiClb")}</a></p>}
      <ViecKhaoSat muc={mucKhaoSat(khaoSat)} href={hrefCong(locale, `/s/${org}/khao-sat`)} tx={(k, v) => tk(k as never, v as never)} />
      {!kq.ok ? (
        <ThongBao loai="err" tieuDe={t("loiDoc")} />
      ) : dong.length === 0 ? (
        <ThongBao loai="info" tieuDe={t("chuaCoKetQua")} />
      ) : (
        <div>
          {!cho.ok && !lich.ok && <p className="muted">{t("chuaCapNhat")}</p>}
          {daHet && <p className="muted">{t("daHet")}</p>}
          <ul className="hang-ds">
            {dong.map((x) => (
              <li key={x.day_id} className="hang">
                <h2 className="hang-ten">{x.club ? x.club.ten ?? t("clbKhongRo") : t("chuaCoClb")}</h2>
                <p className="hang-phu hang-cot hang-buoi num">
                  <span>{khiNao(x)}</span>
                  <span>{x.toi.loai === "ngay" ? t("buoiToi", { ngay: ngayDai.format(new Date(`${x.toi.ngay}T00:00:00Z`)) }) : ""}</span>
                  <span>{x.phong ?? ""}</span>
                </p>
                {!x.club && (
                  <p className="hang-them">
                    {loiMoi.some((o) => o.day_id === x.day_id) ? (
                      <a className="cham" href={`${hrefKq}#danh-sach-cho`}>{t("traLoiLoiMoi")}</a>
                    ) : vong2?.ngay.some((n) => n.day_id === x.day_id) ? (
                      <a className="cham" href={hrefVong2}>{t("chonBoSung")}</a>
                    ) : (
                      <a className="cham" href={hrefKq}>{t("xemLyDo")}</a>
                    )}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      {soMoi > 0 && <p><a className="cham" href={`${hrefKq}#thong-bao-clb`}>{t("thongBaoMoi", { n: soMoi })}</a></p>}
      {lienKet}
    </>
  );
}
