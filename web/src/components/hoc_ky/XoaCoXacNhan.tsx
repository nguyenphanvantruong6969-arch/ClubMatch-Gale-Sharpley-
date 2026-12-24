"use client";

import NutGui from "@/components/ui/NutGui";
import { useState } from "react";

type Props = {
  action: (f: FormData) => void | Promise<void>;
  an: Record<string, string>;
  nhan: { xoa: string; xacNhan: string; huy: string; cauHoi: string };
};

/** Nút xóa hai bước: bấm "Xóa" chỉ mở câu hỏi; chỉ nút xác nhận mới gửi biểu mẫu. */
export default function XoaCoXacNhan({ action, an, nhan }: Props) {
  const [mo, setMo] = useState(false);
  if (!mo) {
    return (
      <button type="button" className="link-btn" aria-expanded="false" onClick={() => setMo(true)}>
        {nhan.xoa}
      </button>
    );
  }
  return (
    <form action={action} className="confirm-inline" role="group" aria-label={nhan.cauHoi}>
      {Object.entries(an).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <p className="confirm-inline-q">{nhan.cauHoi}</p>
      <div className="row">
        <NutGui className="btn btn-primary btn-hang" autoFocus>
          {nhan.xacNhan}
        </NutGui>
        <button type="button" className="link-btn" onClick={() => setMo(false)}>
          {nhan.huy}
        </button>
      </div>
    </form>
  );
}
