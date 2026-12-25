"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "@/i18n/dich";
import Kbd from "@/components/ui/Kbd";
import { cheDoTiep, datCheDo, docCheDo } from "@/lib/giao_dien/che_do";
import { diChuyen, locMuc, type Muc } from "@/lib/bang_lenh/muc";

/** Phần nặng của bảng lệnh (nạp trễ lần đầu bấm Ctrl/⌘K). `<dialog>` gốc: Esc, bẫy focus, trả focus miễn phí. */
export default function BangLenh({ muc, onDong }: { muc: Muc[]; onDong: () => void }) {
  const t = useTranslations("px7");
  const router = useRouter();
  const dlg = useRef<HTMLDialogElement>(null);
  const idDs = useId();
  const [q, setQ] = useState("");
  const [chon, setChon] = useState(0);
  const ds = locMuc(muc, q);
  const viTri = ds.length ? Math.min(chon, ds.length - 1) : -1;

  const oNhap = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const el = dlg.current;
    if (el && !el.open) el.showModal();
    oNhap.current?.focus();
  }, []);

  useEffect(() => {
    if (viTri >= 0) document.getElementById(`${idDs}-${viTri}`)?.scrollIntoView?.({ block: "nearest" });
  }, [viTri, idDs]);

  function chay(m: Muc | undefined) {
    if (!m) return;
    dlg.current?.close();
    if (m.hanhDong === "doiGiaoDien") datCheDo(cheDoTiep(docCheDo(document.cookie)));
    else if (m.href) router.push(m.href);
  }

  function phim(e: React.KeyboardEvent) {
    if (["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) {
      e.preventDefault();
      setChon(diChuyen(viTri, e.key, ds.length));
    } else if (e.key === "Enter") {
      e.preventDefault();
      chay(ds[viTri]);
    }
  }

  return (
    <dialog ref={dlg} className="dlg bl" aria-label={t("tieuDe")} onClose={onDong} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
      <div className="bl-body">
        <input
          ref={oNhap}
          className="bl-input"
          type="text"
          role="combobox"
          aria-expanded={ds.length > 0}
          aria-controls={idDs}
          aria-activedescendant={viTri >= 0 ? `${idDs}-${viTri}` : undefined}
          aria-autocomplete="list"
          placeholder={t("go")}
          aria-label={t("go")}
          autoComplete="off"
          spellCheck={false}
          value={q}
          onChange={(e) => { setQ(e.target.value); setChon(0); }}
          onKeyDown={phim}
        />
        <ul id={idDs} role="listbox" className="bl-list" aria-label={t("tieuDe")}>
          {ds.map((m, i) => (
            <li key={m.id} id={`${idDs}-${i}`} role="option" aria-selected={i === viTri} className="bl-opt" onClick={() => chay(m)} onMouseMove={() => setChon(i)}>
              <span>{m.nhan}</span>
              <span className="bl-nhom">{t.giu(m.nhom)}</span>
            </li>
          ))}
        </ul>
        {ds.length === 0 ? <p className="muted bl-rong" role="status">{t.giu("khongThay")}</p> : null}
        <p className="muted bl-goiy">{t.doan((t) => <><Kbd>↑</Kbd> <Kbd>↓</Kbd> {t("chon")} · <Kbd>Enter</Kbd> {t("mo")} · <Kbd>Esc</Kbd> {t("dong")}</>)}</p>
      </div>
    </dialog>
  );
}
