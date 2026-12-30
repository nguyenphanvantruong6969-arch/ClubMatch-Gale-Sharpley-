"use client";

import NutGui from "@/components/ui/NutGui";
import { useTranslations } from "@/i18n/dich";
import { useActionState, useEffect, useId, useState } from "react";
import { vaoBangMa } from "@/app/[locale]/vao/actions";
import TurnstileWidget from "@/components/TurnstileWidget";
import { Link } from "@/i18n/navigation";
import { chuanHoa, DO_DAI, kiemMa } from "@/lib/ma_ca_nhan/ma_chung";
import { giaiMaMot } from "@/lib/bao_mat/giai_ma";

/** Chỉ giữ chữ / số, viết hoa, O->0, I/L->1 (như máy chủ); hiện lại theo nhóm 4 ký tự. */
export function nhomBon(s: string): string {
  return (chuanHoa(s).match(/.{1,4}/g) ?? []).join("-");
}

/**
 * MD4: một ô mã lớn (cách làm của ô mã mời UX16): gõ thường, có gạch, có cách đều được; đọc `#ma=` từ QR; báo "gõ sai"
 * ngay trên trình duyệt nhờ ký tự kiểm tra, trước khi gửi. Máy chủ kiểm lại tất cả.
 */
export default function VaoForm({ locale, siteKey, ve = null }: { locale: string; siteKey: string | null; ve?: string | null }) {
  const t = useTranslations("vao");
  const te = useTranslations("errors");
  const id = useId();
  const [kq, gui] = useActionState(vaoBangMa, null);
  const [ma, datMa] = useState("");
  // SP2 lô D: che khi mã đã đủ và người dùng rời ô. Không dùng ô mật khẩu: trình duyệt sẽ đề nghị lưu mã trên máy chung.
  const [che, datChe] = useState(false);
  const [cheDuoc, datCheDuoc] = useState(false);
  const [kqCu, datKqCu] = useState(kq);
  // BT13 (L21): nút Vào luôn bấm được và đi tới được bằng bàn phím; bấm khi mã chưa đủ thì nói còn thiếu gì.
  const [bamThieu, datBamThieu] = useState(false);

  useEffect(() => {
    // Chỉ trình duyệt biết có che được không; khi dựng trên máy chủ thì chưa che.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    datCheDuoc(typeof CSS !== "undefined" && CSS.supports("-webkit-text-security", "disc"));
    // QR mở /vao#ma=XXXX-…: lấy mã rồi xoá khỏi thanh địa chỉ (không để lại trong lịch sử trình duyệt).
    const m = window.location.hash.match(/ma=([^&]+)/i);
    if (m) {
      // Một lần lúc gắn: `#…` không tới máy chủ nên không thể là giá trị ban đầu khi dựng trên máy chủ.
      datMa(nhomBon(giaiMaMot(m[1])));
      datChe(true);
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    }
  }, []);

  const tho = chuanHoa(ma);
  const k = kiemMa(tho);
  const loiGo = !k.ok && (k.ly_do === "ky_tu_la" || k.ly_do === "thua" || k.ly_do === "go_sai");
  const thieuMa = bamThieu && !k.ok && (k.ly_do === "rong" || k.ly_do === "thieu");
  const bao = thieuMa ? t.giu("thieuMa", { n: tho.length, tong: DO_DAI }) : k.ok ? t.giu("du") : k.ly_do === "rong" ? "" : k.ly_do === "thieu" ? t.giu("dem", { n: tho.length, tong: DO_DAI })
    : k.ly_do === "go_sai" ? t.giu("goSai") : k.ly_do === "thua" ? t.giu("thua") : t.giu("kyTuLa");
  const canXacMinh = kq && !kq.ok && kq.errors.some((e) => e.code === "vao.can_xac_minh" || e.code === "vao.qua_nhieu_lan_thu");
  // Chỉ khi chính mã bị báo sai mới hiện lại để sửa; lỗi khác (máy chủ bận, thử quá nhiều) thì vẫn che.
  const maSai = !!kq && !kq.ok && kq.errors.some((e) => e.code === "vao.ma_sai" || e.code === "vao.ma_go_sai");
  if (kq !== kqCu) {
    datKqCu(kq);
    if (maSai) datChe(false);
  }
  const dangChe = cheDuoc && che && k.ok;
  // LG9: mã mời dài 10, mã phụ huynh dài 8. Chỉ gợi ý sau khi bấm Vào (khi đang gõ thì đó chỉ là mã cá nhân chưa đủ), không tự chuyển.
  const khac = thieuMa && (tho.length === 10 ? "moi" : tho.length === 8 ? "phuHuynh" : null);

  return (
    <form
      action={gui} className="auth-block vao-form"
      onSubmit={(e) => {
        if (k.ok) return;
        e.preventDefault();
        datBamThieu(true);
        e.currentTarget.querySelector<HTMLInputElement>('input[name="ma"]')?.focus();
      }}
    >
      <input type="hidden" name="locale" value={locale} />
      {ve && <input type="hidden" name="ve" value={ve} />}
      <div className="field">
        <div className="vao-nhan">
          <label htmlFor={`${id}-ma`}>{t.giu("nhan")}</label>
          {cheDuoc ? (
            <button
              type="button" className={k.ok ? "link-btn" : "link-btn vao-an-cho"}
              // Giữ con trỏ trong ô: bấm nút không được tính là rời ô.
              onMouseDown={(e) => e.preventDefault()} onClick={() => datChe(!che)}
            >
              {dangChe ? t.giu("hienMa") : t.giu("anMa")}
            </button>
          ) : null}
        </div>
        <input
          id={`${id}-ma`} name="ma" type="text" required autoComplete="off" autoCapitalize="characters" spellCheck={false}
          inputMode="text" enterKeyHint="go" className={dangChe ? "invite-code vao-ma vao-che" : "invite-code vao-ma"} value={ma} placeholder="XXXX-XXXX-XXXX-XXXX"
          aria-invalid={loiGo || undefined} aria-describedby={`${id}-goi-y ${id}-bao${kq && !kq.ok ? ` ${id}-loi` : ""}`}
          onChange={(e) => {
            const moi = nhomBon(e.target.value).slice(0, 40);
            // Phím không làm đổi mã (dấu cách, gạch nối) thì không hiện mã đang che.
            if (moi !== ma) datChe(false);
            datMa(moi);
          }}
          onBlur={() => { if (k.ok) datChe(true); }}
        />
        <span className="hint" id={`${id}-goi-y`}>{t.giu("goiY")}</span>
        <span className={loiGo || thieuMa ? "hint hint-loi" : "hint"} id={`${id}-bao`} aria-live="polite">{bao}</span>
        {khac === "moi" && <p className="hint"><Link href={{ pathname: "/join", hash: `ma=${tho}` }}>{t.giu("laMaMoi")}</Link></p>}
        {khac === "phuHuynh" && <p className="hint"><Link href="/parent">{t.giu("laMaPhuHuynh")}</Link></p>}
        {kq && !kq.ok ? (
          <p className="field-error" id={`${id}-loi`} role="alert">{te.ghep((te) => kq.errors.map((e) => te(e.code as never, e.params as never)).join(" "))}</p>
        ) : null}
      </div>
      {canXacMinh && siteKey ? <TurnstileWidget siteKey={siteKey} resetKey={kq} /> : null}
      <NutGui className="btn btn-primary btn-block" formNoValidate onClick={(e) => { if (!k.ok) { e.preventDefault(); datBamThieu(true); e.currentTarget.form?.querySelector<HTMLInputElement>('input[name="ma"]')?.focus(); } }}>{t.giu("nut")}</NutGui>
    </form>
  );
}
