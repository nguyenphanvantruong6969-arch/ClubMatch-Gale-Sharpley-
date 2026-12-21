/** MD3: đọc tình trạng mã của trường bằng token của admin (RLS: chỉ school_admin đọc; không bao giờ chọn cột bản băm). */
import type { Kq, Rest } from "@/lib/db/rest";

export interface TinhTrangMa { tong: number; coMa: number; lop: string[] }

export function tomTat(roster: Array<{ id: string; class_name: string | null }>, coMa: Array<{ roster_id: string }>): TinhTrangMa {
  const ids = new Set(roster.map((r) => r.id));
  const co = new Set(coMa.map((m) => m.roster_id).filter((x) => ids.has(x)));
  const so = new Intl.Collator("vi", { numeric: true, sensitivity: "base" });
  const lop = [...new Set(roster.map((r) => r.class_name).filter((x): x is string => !!x))].sort(so.compare);
  return { tong: ids.size, coMa: co.size, lop };
}

export async function docTinhTrangMa(rest: Rest, orgId: string): Promise<Kq<TinhTrangMa>> {
  const [r, m] = await Promise.all([
    rest.select<{ id: string; class_name: string | null }>("roster_entry", `org_id=eq.${orgId}&select=id,class_name&limit=10000`),
    rest.select<{ roster_id: string }>("ma_dang_nhap", `org_id=eq.${orgId}&trang_thai=eq.hieu_luc&select=roster_id&limit=10000`),
  ]);
  if (!r.ok) return { ok: false, data: null, errors: r.errors };
  if (!m.ok) return { ok: false, data: null, errors: m.errors };
  return { ok: true, data: tomTat(r.data ?? [], m.data ?? []), errors: [] };
}
