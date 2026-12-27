import type { Dich } from "@/i18n/giu_cho";
import NutIn from "@/components/chu_nhiem/NutIn";
import ThongBao from "@/components/hoc_ky/ThongBao";
import BangDoi from "@/components/phan_bo/BangDoi";
import MoKhiIn from "@/components/phan_bo/MoKhiIn";
import HaiThanh from "@/components/phan_bo/HaiThanh";
import ThuThayDoi, { type KqThu } from "@/components/phan_bo/ThuThayDoi";
import { dongDoi } from "@/lib/phan_bo/dong_doi";
import { clbTheoBuoi, coDau, csv, tomTat, xepTheoThieu, type BuocGoiY, type ClbGoiY, type GoiYChiTieu as Du } from "@/lib/phan_bo/goi_y_chi_tieu";

/** Như màn kiosk: hiện 5 bước, phần còn lại gập; vẽ tối đa 64 ô. */
const BUOC_HIEN = 5;
const O_TOI_DA = 64;

type Goi = (khoa: string, v?: Record<string, string | number>) => string;
const kieu = (c: ClbGoiY) => (c.cho_moi > c.cho ? "tang" : c.cho_moi < c.cho ? "giam" : "giu") as "tang" | "giam" | "giu";

/**
 * CT2: màn "Gợi ý chỉ tiêu" chép từ kiosk (`js/20_xem_xet_chi_tieu.js`, CT1), cùng năm khung và cùng thứ tự đọc: khuyến nghị,
 * từng bước, tự thử, thiếu / thừa chỗ, bảng số chỗ. Màu chỉ mang nghĩa tăng / giảm và luôn kèm chữ. Không có nút áp dụng.
 */
export default function GoiYChiTieu({ d, g, thu, an }: {
  d: Du; g: Dich; thu: (truoc: KqThu | null, f: FormData) => Promise<KqThu>; an: Record<string, string>;
}) {
  const nhieuBuoi = d.so_buoi > 1;
  const donVi = (g: Goi) => g(nhieuBuoi ? "luot" : "hocSinh");
  const dv = donVi(g);
  /** Câu có đơn vị đếm («lượt», «học sinh»). */
  const cauDv = (khoa: string, v: Record<string, string | number>) => g.ghep((g) => g(khoa, { ...v, dv: donVi(g) }));
  const ten = new Map(d.clb.map((c) => [c.ma, c.ten]));
  const buoiCua = new Map(d.clb.map((c) => [c.ma, c.buoi]));
  const nhom = clbTheoBuoi(d.clb);
  const coGioiHan = nhom.flatMap((n) => n.clb);
  const tongCho = coGioiHan.reduce((s, c) => s + c.cho, 0);
  const lon = Math.max(1, ...coGioiHan.map((c) => Math.max(c.cho, c.nv1)));
  const coBuoc = d.buoc.length > 0;
  const tt = tomTat(d);
  const doi = (g: Goi, n: number) => (n > 0 ? g("them", { k: n }) : n < 0 ? g("bot", { k: -n }) : g("khongDoi"));
  const dNv = d.sau.nv1 - d.truoc.nv1;
  const dNg = d.sau.ngoai - d.truoc.ngoai;
  // Lượt đang vào được nguyện vọng nhưng sau các bước thì không: phần của "sau" không nằm trong các ô còn xám.
  const matMoi = d.sau.ngoai - d.o_ngoai.filter((x) => x === null).length;
  const mau = (n: number, tangLaTot: boolean) => (n === 0 ? undefined : n > 0 === tangLaTot ? "gy-tang" : "gy-giam");
  const tep = "data:text/csv;charset=utf-8," + encodeURIComponent(csv([
    ["clb", "buoi", "cho", "choMoi", "muonNhat", "chuaDap", "khongDat", "trong"].map((k) => g(`cot.${k}`)),
    ...coGioiHan.map((c) => [c.ten, c.buoi, c.cho, c.cho_moi, c.nv1, c.chua_dap, c.khong_dat, c.trong]),
  ]));
  const cu = (a: number, b: number) => (
    <><span className="visually-hidden">{g.giu("tu")} </span><span className="gy-cu">{a}</span> <span className="gy-mui" aria-hidden="true">→</span><span className="visually-hidden"> {g.giu("thanh")} </span> <span className="gy-moi">{b}</span></>
  );

  const motBuoc = (b: BuocGoiY) => {
    const k = b.ket_qua;
    const [tu, den] = [ten.get(b.tu) ?? b.tu, ten.get(b.den) ?? b.den];
    const soDoi = k ? k.doi.reduce((s, x) => s + x.n, 0) : 0;
    return (
      <li key={b.stt} className="gy-buoc">
        <span className="gy-so-buoc">{b.stt}</span>
        <div className="gy-buoc-than">
          <p className="gy-chips gy-ca-hang">
              <span className="gy-chip la-giam">{tu} {b.tu_con + b.k} → {b.tu_con}</span>
              <span aria-hidden="true">→</span>
              <span className="gy-chip la-tang">{den} {b.den_con - b.k} → {b.den_con}</span>
              {nhieuBuoi && <span className="gy-phu">{buoiCua.get(b.tu)}</span>}
          </p>
          {k && k.so_xuong > 0 && <p className="gy-luu-y gy-ca-hang">{cauDv("luuY", { d: k.so_xuong })}</p>}
          <details className="gy-mo gy-ca-hang">
            <summary>{g.giu("chiTietBuoc")}<span className="visually-hidden"> {b.stt}</span></summary>
            <div className="gy-buoc-than">
            <div className="gy-buoc-trai">
            <p className="gy-vi-sao">{g.ghep((g) => `${b.ly_do.tu_trong > 0 ? g("lyTrong", { a: tu, n: b.ly_do.tu_trong }) : g("lyHet", { a: tu, n: b.ly_do.tu_nv1 })}${b.ly_do.den_chua_dap > 0 ? ` ${g("lyNhan", { m: b.ly_do.den_chua_dap, b: den })}` : ""}`)}</p>
            </div>
          {k ? (
            <dl className="gy-cot">
              <div><dt>{g.giu("cotNv1")}</dt><dd>{k.nv1} <small className={mau(k.nv1_doi, true)}>{coDau(k.nv1_doi)}</small></dd></div>
              <div><dt>{g.giu("cotNgoai")}</dt><dd>{k.ngoai} <small className={mau(k.ngoai_doi, false)}>{coDau(k.ngoai_doi)}</small></dd></div>
              <div><dt>{g.giu("cotBuoc")}</dt><dd className="gy-chu">{cauDv("lenXuong", { u: k.so_len, d: k.so_xuong })}</dd></div>
            </dl>
          ) : <p className="gy-phu gy-cot">{g.giu("khongTinhRieng")}</p>}
            </div>
          </details>
          {/* BT16 (L25): danh sách học sinh đổi chỗ gập riêng, không nằm trong phần chi tiết. */}
        {k && soDoi > 0 && (
          <details className="gy-mo gy-ca-hang">
            <summary>{cauDv("xemDoi", { n: soDoi })}</summary>
            <BangDoi dong={dongDoi(k.doi, ten, g.giu)} ten={g("xemDoi", { n: soDoi, dv })}
              cot={{ truoc: g.giu("doiCot.truoc"), sau: g.giu("doiCot.sau"), thayDoi: g.giu("doiCot.thayDoi"), so: cauDv("doiCot.so", {}) }} />
          </details>
        )}
        </div>
      </li>
    );
  };

  return (
    <div className="gy">
      <MoKhiIn vung=".gy" />
      {d.khop === false && <ThongBao loai="info" tieuDe={g.giu("khongKhop")} />}

      <section className="gy-the" aria-labelledby="gy-kn">
        <h2 id="gy-kn" className="gy-kn">{coBuoc ? g.giu("knCo", tt) : g.giu("knKhong")}</h2>
        <p className="gy-phu">{g.ghep((g) => `${g("knGhiChu", { n: tongCho })}${nhieuBuoi ? ` ${g("luotGhiChu", { b: d.so_buoi })}` : ""}`)}</p>
        {coBuoc && (
          <dl className="gy-o-luoi">
            <div className="gy-o"><dt>{g.giu("oNv1")}</dt><dd className="gy-o-so">{cu(d.truoc.nv1, d.sau.nv1)}</dd><dd className={mau(dNv, true)}>{g.ghep((g) => g("oNv1Phu", { n: d.truoc.tong, dv: donVi(g), doi: doi(g, dNv) }))}</dd></div>
            <div className="gy-o"><dt>{g.giu("oNgoai")}</dt><dd className="gy-o-so">{cu(d.truoc.ngoai, d.sau.ngoai)}</dd><dd className={mau(dNg, false)}>{g.ghep((g) => doi(g, dNg))}</dd></div>
            <div className="gy-o"><dt>{g.giu("oTot")}</dt><dd className="gy-o-so"><span className="gy-moi">{d.so_tot_hon}</span> {g.ghep(donVi)}</dd><dd>{g.giu("oTotPhu")}</dd></div>
            <div className="gy-o"><dt>{g.giu("oKem")}</dt><dd className="gy-o-so"><span className="gy-moi">{d.so_kem_hon}</span> {g.ghep(donVi)}</dd><dd>{g.giu(d.so_kem_hon ? "oKemCo" : "oKemKhong")}</dd></div>
          </dl>
        )}
        <div className="row-actions no-print">
          <a className="btn btn-primary" href={tep} download={`${g("tenTep")}.csv`}>{g.giu("taiCsv")}</a>
          <NutIn nhan={g.giu("in")} />
        </div>
      </section>

      {coBuoc && (
        <section className="gy-the" aria-labelledby="gy-buoc">
          <h2 id="gy-buoc">{g.giu("buocTieuDe")}</h2>
          <p className="gy-phu">{g.giu("buocMoTa", { n: d.buoc.length })}</p>
          <details className="gy-mo">
          <summary>{g.giu("hinhXem")}</summary>
          <div className="gy-hai-cot">
            <figure className="gy-hinh">
              <figcaption>{g.giu("thanhTieuDe", { a: d.truoc.nv1, b: d.sau.nv1 })}</figcaption>
              <ThanhBuoc d={d} g={g} />
              <p className="gy-thanh-chu"><span>0</span><span>{g.giu("thanhChuThich")}</span><span>{d.truoc.tong}</span></p>
            </figure>
            {d.o_ngoai.length > 0 && (
              <figure className="gy-hinh">
                <figcaption>{g.giu("oTieuDe", { a: d.truoc.ngoai, b: d.sau.ngoai })}</figcaption>
                <div className="gy-o-vuong" role="img" aria-label={g("oMoTa", { a: d.truoc.ngoai, x: d.o_ngoai.filter((x) => x !== null).length, b: d.sau.ngoai, dv })}>
                  {d.o_ngoai.slice(0, O_TOI_DA).map((x, i) => <span key={i} className={x === null ? "gy-vuong" : "gy-vuong la-xep"}>{x ? g.giu("oB", { i: x }) : ""}</span>)}
                </div>
                <p className="gy-phu">{g.ghep((g) => `${d.o_ngoai.length > O_TOI_DA ? `${g("oConLai", { n: d.o_ngoai.length - O_TOI_DA })} ` : ""}${g("oChuThich", { dv: donVi(g) })}${matMoi > 0 ? ` ${g("oMatMoi", { n: matMoi, dv: donVi(g) })}` : ""}`)}</p>
              </figure>
            )}
          </div>
          </details>
          <ol className="gy-ds">{d.buoc.slice(0, BUOC_HIEN).map(motBuoc)}</ol>
          {d.buoc.length > BUOC_HIEN && (
            <details className="gy-mo gy-them">
              <summary>{g.giu("xemThem", { n: d.buoc.length - BUOC_HIEN })}</summary>
              <ol className="gy-ds" start={BUOC_HIEN + 1}>{d.buoc.slice(BUOC_HIEN).map(motBuoc)}</ol>
            </details>
          )}
          <p className="gy-ket">{cauDv("ket", { n: d.buoc.length, t: d.so_tot_hon, k: d.so_kem_hon })}</p>
          {d.so_kem_hon > d.so_tot_hon && <p className="gy-luu-y">{cauDv("kemNhieu", { k: d.so_kem_hon, t: d.so_tot_hon })}</p>}
        </section>
      )}

      <section className="gy-the no-print" aria-labelledby="gy-thu">
        <h2 id="gy-thu">{g.giu("thuTieuDe")}</h2>
        <p className="gy-phu">{g.giu("thuMoTa")}</p>
        <details className="gy-mo">
        <summary>{g.giu("thuMo")}</summary>
        <ThuThayDoi action={thu} an={an} nhom={nhom.map((n) => ({ buoi: n.buoi, clb: n.clb.map((c) => ({ ma: c.ma, ten: c.ten })) }))}
          nhan={{ tu: <>{g.giu("layTu")}{g.chon((g) => [g("chonClb")])}</>, den: <>{g.giu("chuyenCho")}{g.chon((g) => [g("chonClb")])}</>, k: g.giu("soCho"), chon: g("chonClb"), nut: g.giu("thuNut"), dang: g("dangXep"), ghiChu: g.giu("thuGhiChu") }} />
        </details>
      </section>

      <section className="gy-the" aria-labelledby="gy-thieu">
        <h2 id="gy-thieu">{g.giu("thieuTieuDe")}</h2>
        <details className="gy-mo">
        <summary>{g.giu("thieuTt", { n: coGioiHan.filter((c) => c.nv1 > c.cho).length, m: coGioiHan.length })}</summary>
        <ul className="gy-chu-giai">
          {(["cho", "tang", "giam", "giu"] as const).map((k) => <li key={k}>{g.doan((g) => <><span className={`gy-mau la-${k}`} aria-hidden="true" />{g(`cg.${k}`)}</>)}</li>)}
        </ul>
        <div className="gy-hai-cot">
          {nhom.map((n) => (
            <div key={n.buoi} className="gy-nhom">
              {nhieuBuoi && <h3>{n.buoi}</h3>}
              <ul className="gy-ds-thanh">
                {xepTheoThieu(n.clb).map((c) => (
                  <li key={c.ma}>
                    <span className="gy-ten">{c.ten}</span>
                    <HaiThanh cho={c.cho} nv1={c.nv1} lon={lon} kieu={kieu(c)} />
                    <span className="gy-ghi">{g.ghep((g) => `${g("dongThanh", { a: c.nv1, b: c.cho })} · ${g(kieu(c) === "tang" ? "theTang" : kieu(c) === "giam" ? "theGiam" : "theGiu", { k: Math.abs(c.cho_moi - c.cho) })}`)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        </details>
      </section>

      <section className="gy-the" aria-labelledby="gy-bang">
        <h2 id="gy-bang">{g.giu("bangTieuDe")}</h2>
        <details className="gy-mo">
        <summary>{g.giu("bangTt", { m: coGioiHan.length })}</summary>
        <div className="table-wrap gy-bang" tabIndex={0}>
          <table>
            <caption className="visually-hidden">{g.giu("bangTieuDe")}</caption>
            <thead><tr>
              <th scope="col">{g.giu("cot.clb")}</th>
              {nhieuBuoi && <th scope="col">{g.giu("cot.buoi")}</th>}
              <th scope="col" className="gy-so">{g.giu("cot.cho")}</th><th scope="col">{g.giu("cot.choMoi")}</th>
              {(["muonNhat", "chuaDap", "khongDat", "trong"] as const).map((k) => <th key={k} scope="col" className="gy-so">{g.giu(`cot.${k}`)}</th>)}
            </tr></thead>
            <tbody>
              {coGioiHan.map((c) => (
                <tr key={c.ma}>
                  <th scope="row">{c.ten}</th>
                  {nhieuBuoi && <td>{c.buoi}</td>}
                  <td className="gy-so">{c.cho}</td>
                  <td><span className={`gy-chip la-${kieu(c)}`}>{g.ghep((g) => `${c.cho_moi} (${c.cho_moi === c.cho ? g("theGiu") : coDau(c.cho_moi - c.cho)})`)}</span></td>
                  <td className="gy-so">{c.nv1}</td><td className="gy-so">{c.chua_dap}</td><td className="gy-so">{c.khong_dat}</td><td className="gy-so">{c.trong}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </details>
        <details className="gy-mo">
          <summary>{g.giu("cachTieuDe")}</summary>
          <ul className="gy-cach">{(["a", "b", "c", "d"] as const).map((k) => <li key={k}>{g.giu(`cach.${k}`)}</li>)}</ul>
        </details>
      </section>
    </div>
  );
}

/** Thanh nguyện vọng 1: phần hiện tại rồi từng bước. Có bước không xếp riêng thì chỉ vẽ một đoạn cho tổng thay đổi. */
function ThanhBuoc({ d, g }: { d: Du; g: Dich }) {
  const N = d.truoc.tong || 1;
  const rieng = d.buoc.map((b) => b.ket_qua?.nv1_doi);
  const doan = rieng.every((x) => x !== undefined) ? (rieng as number[]) : [d.sau.nv1 - d.truoc.nv1];
  // Đoạn bớt nằm trong phần đã có nên phần nền lùi lại đúng bằng tổng bớt: mép phải không vượt quá mức thật.
  const goc = d.truoc.nv1 + doan.filter((x) => x < 0).reduce((s, x) => s + x, 0);
  const rong = (n: number) => ({ inlineSize: `${((100 * Math.max(0, n)) / N).toFixed(2)}%` });
  return (
    <div className="gy-thanh" role="img" aria-label={g("thanhMoTa", { a: d.truoc.nv1, b: d.sau.nv1, n: d.truoc.tong })}>
      <span className="gy-doan la-goc" style={rong(goc)}>{g.giu("hienTai", { a: d.truoc.nv1 })}</span>
      {doan.map((x, i) => x !== 0 && <span key={i} className={`gy-doan ${x > 0 ? "la-tang" : "la-giam"}`} style={rong(Math.abs(x))} />)}
    </div>
  );
}
