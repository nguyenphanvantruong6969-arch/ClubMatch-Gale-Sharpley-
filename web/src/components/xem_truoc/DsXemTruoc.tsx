"use client";
/**
 * XT1: danh sách câu lạc bộ để đọc trước, nhóm theo buổi. Mỗi hàng một nút đánh dấu riêng tư.
 * Không có số đăng ký, ước lượng cơ hội hay gợi ý; thứ tự giữ như máy chủ trả.
 */
import { useTranslations } from "@/i18n/dich";
import { useState } from "react";
import { danhDauClb } from "@/app/[locale]/s/[org]/actions";
import ChiTietClb from "@/components/dang_ky/ChiTietClb";
import { coHinhChuDe, dongSoCho, nhomTheoBuoi, type XemTruoc } from "@/lib/xem_truoc/du_lieu";
import HinhChuDe from "./HinhChuDe";

export default function DsXemTruoc({ d }: { d: XemTruoc }) {
  const t = useTranslations("xemTruoc");
  const tl = useTranslations("hocKy");
  const [dau, setDau] = useState(() => new Set(d.clb.filter((c) => c.quan_tam).map((c) => c.id)));
  const [chi, setChi] = useState(false);
  const [dang, setDang] = useState<ReadonlySet<string>>(new Set());
  const [loi, setLoi] = useState<string | null>(null);

  const dat = (id: string, bat: boolean) => setDau((s) => {
    const m = new Set(s);
    if (bat) m.add(id);
    else m.delete(id);
    return m;
  });
  const bam = async (id: string) => {
    if (dang.has(id)) return;
    const moi = !dau.has(id);
    setDang((s) => new Set(s).add(id));
    setLoi((l) => (l === id ? null : l));
    dat(id, moi);
    const kq = await danhDauClb(id, moi).catch(() => null);
    setDang((s) => new Set([...s].filter((x) => x !== id)));
    if (!kq?.ok) {
      dat(id, !moi);
      setLoi(id);
    }
  };

  const coHinh = coHinhChuDe(d.clb.map((c) => c.chu_de));
  const nhom = nhomTheoBuoi(d, chi ? dau : null);
  return (
    <>
      <p className="muted">{t.giu("rieng")}</p>
      <label className="check xt-loc">
        <input type="checkbox" checked={chi} onChange={(e) => setChi(e.target.checked)} />
        <span>{t.giu("chiDanhDau")}</span>
      </label>
      {chi && nhom.length === 0 && <p className="muted">{t.giu("chuaDanhDau")}</p>}
      {nhom.map((b) => (
        <section key={b.id} className="section" aria-labelledby={`b-${b.id}`}>
          <h2 id={`b-${b.id}`}>{b.label}</h2>
          <ul className="club-rows xt-ds">
            {b.clb.map((c) => (
              <li key={c.id} className="club-row xt-row">
                <div className={coHinh ? "xt-chu co-hinh" : "xt-chu"}>
                  {coHinh && <HinhChuDe chuDe={c.chu_de} />}
                  <span className="club-row-name">{c.name}</span>
                  <span className="muted">{tl.giu(`loai.${c.type}` as never)}</span>
                  {c.description && <span className="xt-mo">{c.description}</span>}
                  {loi === c.id && <span className="notice notice-err" role="alert">{t.giu("chuaLuu")}</span>}
                </div>
                <div className="xt-viec">
                  <ChiTietClb
                    clb={{ ...c, chuDe: c.chu_de, gioiThieu: { buoi_thuong_lam: c.buoi_thuong_lam, can_chuan_bi: c.can_chuan_bi, nguoi_phu_trach: c.nguoi_phu_trach } }}
                    xemTruoc={{ soCho: dongSoCho(c) }}
                  />
                  <button
                    type="button" className="link-btn xt-nut" aria-pressed={dau.has(c.id)}
                    aria-disabled={dang.has(c.id)} onClick={() => void bam(c.id)}
                  >
                    {dau.has(c.id) ? t.giu("daDanhDau") : t.giu("danhDau")}
                    <span className="visually-hidden"> {c.name}</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
