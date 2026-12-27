// AV1 (ASVS 2.4.1): hỏi trước khi ghi để báo câu dễ hiểu; cơ sở dữ liệu (trigger) mới là chỗ chặn. Chưa chạy migration hay
// hỏi không được thì cho qua.
import type { Rest } from "../db/rest";

export type ViecCoNhip = "appeal" | "result_feedback" | "khao_sat_tuan3" | "club_event_signup";

export async function quaNhip(rest: Rest, viec: ViecCoNhip): Promise<boolean> {
  const r = await rest.rpc<boolean>("nhip_con", { p_viec: viec });
  return r.ok && r.data === false;
}
