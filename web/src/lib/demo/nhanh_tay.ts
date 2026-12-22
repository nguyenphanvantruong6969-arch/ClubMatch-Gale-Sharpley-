import type { DemoClub, DemoStudent } from "./engine";

/** PX12: cách "ai nhanh thì được" để so sánh. Từng bạn theo giờ nộp lấy câu lạc bộ đầu tiên trong danh sách còn chỗ. Không nhìn điểm hay số bốc thăm. */
export function aiNhanhThiDuoc(clubs: DemoClub[], students: DemoStudent[], thuTu: readonly string[]): Record<string, string | null> {
  const con = new Map(clubs.map((c) => [c.id, c.capacity]));
  const ra: Record<string, string | null> = {};
  for (const id of thuTu) {
    const club = students.find((s) => s.id === id)!.prefs.find((p) => (con.get(p.club) ?? 0) > 0)?.club ?? null;
    if (club) con.set(club, con.get(club)! - 1);
    ra[id] = club;
  }
  return ra;
}

/** Bốn thứ tự nộp soạn sẵn (không ngẫu nhiên), lần lượt mỗi lần bấm. */
export const THU_TU = [
  ["S05", "S08", "S03", "S06", "S01", "S04", "S07", "S02"],
  ["S07", "S02", "S08", "S04", "S06", "S05", "S01", "S03"],
  ["S03", "S05", "S07", "S01", "S08", "S02", "S04", "S06"],
  ["S06", "S01", "S04", "S05", "S02", "S03", "S08", "S07"],
] as const;
