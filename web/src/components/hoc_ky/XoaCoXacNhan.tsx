"use client";

import NutGui from "@/components/ui/NutGui";
import { useId, useState, type ReactNode } from "react";

type Props = {
  action: (f: FormData) => void | Promise<void>;
  an: Record<string, string>;
  nhan: Record<"xoa" | "xacNhan" | "huy" | "cauHoi", ReactNode>;
};

/** Nút xóa hai bước: bấm "Xóa" chỉ mở câu hỏi; chỉ nút xác nhận mới gửi biểu mẫu. */
export default function XoaCoXacNhan({ action, an, nhan }: Props) {
  const [mo, setMo] = useState(false);
  const id = useId();
  if (!mo) {
    return (
      <button type="button" className="link-btn" aria-expanded="false" onClick={() => setMo(true)}>
        {nhan.xoa}
      </button>
    );
  }
  return (
    <form action={action} className="confirm-inline" role="group" aria-labelledby={id}>
      {Object.entries(an).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <p className="confirm-inline-q" id={id}>{nhan.cauHoi}</p>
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
