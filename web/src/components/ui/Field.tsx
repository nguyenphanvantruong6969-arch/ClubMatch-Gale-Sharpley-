import type { ReactNode } from "react";
import { useId, type InputHTMLAttributes, type Ref, type TextareaHTMLAttributes } from "react";

type Chung = {
  label: ReactNode;
  hint?: ReactNode;
  /** Câu lỗi đã dịch. Có lỗi thì ô đánh dấu `aria-invalid` và đọc lỗi trước gợi ý. */
  error?: string | null;
  /** Đếm ký tự, ví dụ "3/10 ký tự". Vùng `aria-live="polite"` để trình đọc màn hình đọc khi đổi. */
  count?: string;
};
type PropsInput = Chung & Omit<InputHTMLAttributes<HTMLInputElement>, "className"> & { multiline?: false; ref?: Ref<HTMLInputElement> };
type PropsTextarea = Chung & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "className"> & { multiline: true; ref?: Ref<HTMLTextAreaElement> };

/** Nhãn + ô nhập + gợi ý + lỗi, nối `aria-describedby` đúng. Dùng lại lớp `.field` có sẵn nên không đổi giao diện. */
export default function Field(props: PropsInput | PropsTextarea) {
  const { label, hint, error, count, multiline, ref, id: idNgoai, ...rest } = props;
  const tuSinh = useId();
  const id = idNgoai ?? tuSinh;
  const ngoai = (rest as { "aria-describedby"?: string })["aria-describedby"];
  const idMota = [ngoai, error ? `${id}-loi` : hint ? `${id}-goiy` : null, count ? `${id}-dem` : null].filter(Boolean).join(" ") || undefined;
  const chung = { id, "aria-describedby": idMota, "aria-invalid": error ? true : undefined };
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {multiline ? (
        <textarea {...(rest as TextareaHTMLAttributes<HTMLTextAreaElement>)} {...chung} ref={ref as Ref<HTMLTextAreaElement>} />
      ) : (
        <input {...(rest as InputHTMLAttributes<HTMLInputElement>)} {...chung} ref={ref as Ref<HTMLInputElement>} />
      )}
      {error ? (
        <p className="field-error" id={`${id}-loi`} role="alert">{error}</p>
      ) : hint ? (
        <p className="hint" id={`${id}-goiy`}>{hint}</p>
      ) : null}
      {count ? <p className="hint field-count num" id={`${id}-dem`} aria-live="polite">{count}</p> : null}
    </div>
  );
}
