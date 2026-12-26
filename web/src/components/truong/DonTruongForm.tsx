"use client";

import { useActionState, useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import type { KetQuaDon } from "@/app/[locale]/register-school/actions";
import ThongBao from "@/components/hoc_ky/ThongBao";
import NutGui from "@/components/ui/NutGui";
import { useTranslations } from "@/i18n/dich";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { goiYSlug, kiemDon } from "@/lib/truong/dang_ky";

type Props = {
  locale: string;
  action: (truoc: KetQuaDon, f: FormData) => Promise<KetQuaDon>;
  /** Số lần còn gửi được trong 30 ngày, ít nhất 1 (hết lượt thì trang không dựng biểu mẫu). */
  con: number;
  /** Đơn mới nhất chưa được duyệt: lý do đứng trước ô đầu tiên. */
  tuChoi: { ten: string; lyDo: string } | null;
};

const TOM = ["ten", "slug", "tinh", "soHs", "chucVu", "ghiChu"] as const;
type Tom = Record<(typeof TOM)[number], string>;

const khongNghe = () => () => {};
const laLoiDuongDan = (ma: string) => ma === "slug_sai" || ma === "slug_da_dung";

/**
 * SP2 lô B: đơn đăng ký trường đi hai bước. Bước một kiểm và hiện lại ở cột bên; bước hai mới gửi.
 * Khi script chưa chạy, nút là "Gửi đơn" và gửi một bước như trước.
 */
export default function DonTruongForm({ locale, action, con, tuChoi }: Props) {
  const t = useTranslations("dangKyTruong");
  const h = useTranslations("hocKy");
  const [kq, gui] = useActionState(action, null);
  const coScript = useSyncExternalStore(khongNghe, () => true, () => false);
  const [tom, datTom] = useState<Tom | null>(null);
  const [thieu, datThieu] = useState<"slug_sai" | "du_lieu_sai" | null>(null);
  const [truoc, datTruoc] = useState(kq);
  // Máy chủ vừa trả lỗi: về bước một, lỗi mới thay lỗi cũ.
  if (truoc !== kq) {
    datTruoc(kq);
    datTom(null);
    datThieu(null);
  }
  const bieuMau = useRef<HTMLFormElement>(null);
  const tieuDe = useRef<HTMLHeadingElement>(null);
  const nut = useRef<HTMLDivElement>(null);
  const oLoi = useRef<HTMLDivElement>(null);
  const lucMo = useRef(0);
  // Lỗi máy chủ đã được sửa: không nhắc lại nữa.
  const [daSua, datDaSua] = useState<KetQuaDon>(null);

  useEffect(() => {
    if (!tom) return;
    tieuDe.current?.focus({ preventScroll: true });
    nut.current?.scrollIntoView({ block: "nearest" });
  }, [tom]);

  const o = (ten: string) => bieuMau.current!.elements.namedItem(ten) as HTMLInputElement;

  // Luật L2: câu lỗi phải nằm trong màn hình và giữ con trỏ. Lỗi đường dẫn ở ô đường dẫn, lỗi khác ở trên nút.
  useEffect(() => {
    if (!kq) return;
    if (laLoiDuongDan(kq.loi.code)) {
      o("slug").focus({ preventScroll: true });
      o("slug").closest(".field")!.scrollIntoView({ block: "center" });
    } else oLoi.current?.focus();
  }, [kq]);

  useEffect(() => {
    if (thieu === "du_lieu_sai") oLoi.current?.focus();
  }, [thieu]);

  function kiem() {
    const f = bieuMau.current!;
    if (!f.reportValidity()) return;
    const gia = (ten: string) => o(ten).value.trim();
    const slug = gia("slug").toLowerCase() || goiYSlug(gia("ten"));
    const d = { ten: gia("ten"), slug, tinh: gia("tinh"), chucVu: gia("chuc_vu"), soHs: Number(gia("so_hs")), ghiChu: gia("ghi_chu") };
    const ma = kiemDon(d);
    datThieu(ma);
    if (ma) {
      datTom(null);
      if (ma === "slug_sai") o("slug").focus();
      return;
    }
    lucMo.current = performance.now();
    datTom({ ten: d.ten, slug, tinh: d.tinh, soHs: String(d.soHs), chucVu: d.chucVu, ghiChu: d.ghiChu });
  }

  function nopThu(e: FormEvent) {
    if (tom) return;
    e.preventDefault();
    kiem();
  }

  const loi = thieu ? { code: thieu, params: {} } : daSua === kq ? undefined : kq?.loi;
  const loiSlug = loi && laLoiDuongDan(loi.code) ? loi : null;
  const cauLoi = (l: NonNullable<typeof loi>) => h.ghep((h) => moTaLoi(h as never, l, (k) => h.has(k as never)));
  const loiChung = loi && !loiSlug ? <div ref={oLoi} tabIndex={-1}><ThongBao loai="err" tieuDe={cauLoi(loi)} /></div> : null;
  const gia = kq?.gia;

  return (
    <form
      ref={bieuMau}
      action={gui}
      className="hai-cot don-truong"
      onSubmit={nopThu}
      onChange={(e) => {
        datTom(null);
        datThieu(null);
        // Lỗi đường dẫn chỉ mất khi sửa đường dẫn hoặc tên (tên sinh ra đường dẫn); lỗi khác mất khi sửa bất kỳ ô nào.
        if (kq && (!laLoiDuongDan(kq.loi.code) || ["slug", "ten"].includes((e.target as unknown as HTMLInputElement).name))) datDaSua(kq);
      }}
      onKeyDown={(e) => {
        // Enter trong một ô không bao giờ gửi thẳng: luôn qua bước kiểm tra.
        if (coScript && e.key === "Enter" && e.target instanceof HTMLInputElement && !e.nativeEvent.isComposing) {
          e.preventDefault();
          kiem();
        }
      }}
    >
      <input type="hidden" name="locale" value={locale} />
      {tuChoi && (
        <div className="notice bao-don">
          <p className="notice-td">{t.giu("tuChoi.tieuDe", { ten: tuChoi.ten })}</p>
          {tuChoi.lyDo && <p>{t.giu("don.lyDo", { ly_do: tuChoi.lyDo })}</p>}
          <p>{t.giu("tuChoi.tiep")}</p>
        </div>
      )}
      <div className="cot-chinh">
        <fieldset className="form-grid">
          <legend><h2>{t.giu("nhom.truong")}</h2></legend>
          <div className="field">
            <label htmlFor="ten">{t.giu("form.ten")}</label>
            <input id="ten" name="ten" type="text" required minLength={3} maxLength={200} autoComplete="organization"
              placeholder={t("viDu.ten")} defaultValue={gia?.ten} />
          </div>
          <div className="field">
            <label htmlFor="slug">{t.giu("form.slug")}</label>
            <input id="slug" name="slug" type="text" minLength={2} maxLength={63} pattern="[a-z0-9][a-z0-9\-]{1,62}"
              autoCapitalize="none" spellCheck={false} placeholder={t("viDu.slug")} defaultValue={gia?.slug}
              aria-invalid={loiSlug ? true : undefined} aria-describedby={loiSlug ? "slug-goi-y slug-loi" : "slug-goi-y"} />
            <span className="hint" id="slug-goi-y">{t.giu("form.slugHint")}</span>
            {loiSlug && <p className="field-error" id="slug-loi" role="alert">{cauLoi(loiSlug)}</p>}
          </div>
          <div className="field">
            <label htmlFor="tinh">{t.giu("form.tinh")}</label>
            <input id="tinh" name="tinh" type="text" required minLength={2} maxLength={80} autoComplete="address-level1"
              className="be-vua" placeholder={t("viDu.tinh")} defaultValue={gia?.tinh} />
          </div>
          <div className="field">
            <label htmlFor="so_hs">{t.giu("form.soHs")}</label>
            <input id="so_hs" name="so_hs" type="number" required min={1} max={20000} inputMode="numeric"
              className="be-so" placeholder={t("viDu.soHs")} defaultValue={gia?.so_hs} />
          </div>
        </fieldset>
        <fieldset className="form-grid">
          <legend><h2>{t.giu("nhom.nguoi")}</h2></legend>
          <div className="field">
            <label htmlFor="chuc_vu">{t.giu("form.chucVu")}</label>
            <input id="chuc_vu" name="chuc_vu" type="text" required minLength={2} maxLength={80} autoComplete="organization-title"
              className="be-vua" placeholder={t("viDu.chucVu")} defaultValue={gia?.chuc_vu} />
          </div>
          <div className="field">
            <label htmlFor="ghi_chu">{t.giu("form.ghiChu")}</label>
            <textarea id="ghi_chu" name="ghi_chu" maxLength={1000} rows={3} placeholder={t("viDu.ghiChu")} defaultValue={gia?.ghi_chu} />
            <span className="hint">{t.giu("form.ghiChuHint")}</span>
          </div>
        </fieldset>
      </div>
      <div className="cot-phu gui-don">
        {tom ? (
          <>
            <h2 ref={tieuDe} tabIndex={-1}>{t.giu("gui.kiemTraTieuDe")}</h2>
            <dl className="tom-tat tom-don">
              {TOM.map((k) => (
                <div key={k}>
                  <dt>{t.giu(`tom.${k}`)}</dt>
                  <dd>{tom[k] || t.giu("gui.khongCo")}</dd>
                </div>
              ))}
            </dl>
            <p className="muted">{t.giu("gui.sau", { n: con - 1 })}</p>
            {loiChung}
            <div className="gui-don-nut" ref={nut}>
              {/* Bấm đúp hay chạm hai lần ở "Kiểm tra đơn" không được rơi xuống nút này: trong nửa giây đầu nút chưa nhận chuột. */}
              <NutGui key="gui" className="btn btn-primary btn-block"
                onClick={(e) => { if (e.detail > 1 || (e.detail === 1 && performance.now() - lucMo.current < 500)) e.preventDefault(); }}>
                {t.giu("form.nut")}
              </NutGui>
              <button type="button" className="link-btn" onClick={() => { datTom(null); o("ten").focus(); }}>{t.giu("gui.suaLai")}</button>
            </div>
          </>
        ) : (
          <>
            <h2>{t.giu("gui.tieuDe")}</h2>
            <p className="muted">{t.giu("gui.con", { n: con })}</p>
            {loiChung}
            <NutGui key="kiem" className="btn btn-primary btn-block">{coScript ? t.giu("gui.kiemTra") : t.giu("form.nut")}</NutGui>
          </>
        )}
      </div>
    </form>
  );
}
