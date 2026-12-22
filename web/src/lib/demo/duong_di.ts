import { runDemo, type DemoClub, type DemoStudent, type RejectReason } from "./engine";
import { dungKhung } from "./khung";

export interface Chang {
  club: string;
  tt: "loai" | "duoc" | "thua";
  /** Chỉ có khi `tt` là "loai": vì điểm hay vì số bốc thăm, và những bạn cuối cùng giữ chỗ ở đó. */
  reason?: RejectReason;
  giu?: string[];
}

/** Lý do nói theo kết quả cuối: có bạn giữ chỗ nào bằng điểm (hoặc cùng không có điểm) thì do bốc thăm, không thì do điểm. */
export function lyDoCuoi(students: DemoStudent[], giu: string[], id: string, club: string): RejectReason {
  const diem = (x: string) => students.find((s) => s.id === x)!.prefs.find((p) => p.club === club)?.score ?? null;
  return giu.some((g) => diem(g) === diem(id)) ? "lottery" : "score";
}

/** PX12: đường đi của một học sinh qua danh sách nguyện vọng, đọc từ sự kiện của `runDemo`. Không tự ghép. */
export function duongDi(clubs: DemoClub[], students: DemoStudent[], id: string): Chang[] {
  const { events, assignment } = runDemo(clubs, students);
  const cuoi = dungKhung(events, clubs, students).at(-1)!.cot;
  return students.find((s) => s.id === id)!.prefs.map(({ club }) => {
    const r = events.find((e) => e.kind === "reject" && e.student === id && e.club === club);
    if (r) return { club, tt: "loai", reason: lyDoCuoi(students, cuoi[club].giu, id, club), giu: cuoi[club].giu };
    return { club, tt: assignment[id] === club ? "duoc" : "thua" };
  });
}
