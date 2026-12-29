"use client";

import { useLocale } from "next-intl";
import { useTranslations } from "@/i18n/dich";
import type { DemoClub, DemoStudent } from "@/lib/demo/engine";
import type { Chang } from "@/lib/demo/duong_di";
import { SCENARIOS } from "@/lib/demo/scenarios";
import { tenDemo } from "@/lib/demo/ten";
import "./MoPhong.css";

/** PX12: tình huống dùng chung cho mọi demo trên trang đầu và trang Cách hoạt động (tệp mẫu của kiosk). */
export const SC = SCENARIOS.find((s) => s.id === "co-ban") ?? SCENARIOS[0];

/** PX15: giữ cả cụm trên một dòng, để "(8 điểm)" không bị ngắt giữa ngoặc. */
const dinh = (x: string) => x.replace(/ /g, "\u00a0");

/** Các câu dùng chung: tên câu lạc bộ, danh sách có dấu phẩy, điểm hoặc số bốc thăm của một bạn ở một câu lạc bộ. */
export function useLoi(students: DemoStudent[]) {
  const t = useTranslations("px5");
  const td = useTranslations("demo");
  const locale = useLocale();
  const sv = (id: string) => students.find((s) => s.id === id)!;
  return {
    sv,
    ten: (id: string, l = locale) => tenDemo(sv(id).name, l),
    /** Tên đứng riêng trong một ô: giữ chỗ cho tên ở ngôn ngữ kia (NN2). */
    tenGiu: (id: string) => t.ghep((_, l) => tenDemo(sv(id).name, l)),
    clb: (id: string, l = locale) => td.o(l)(`clubs.${id}`),
    clbGiu: (id: string) => td.giu(`clubs.${id}`),
    ds: (x: string[], l = locale) => new Intl.ListFormat(l, { type: "conjunction" }).format(x),
    so: (id: string, club: string, l = locale) => {
      const d = sv(id).prefs.find((p) => p.club === club)?.score ?? null;
      return dinh(d === null ? t.o(l)("so", { n: sv(id).lottery }) : t.o(l)("diem", { n: d }));
    },
    choGiu: (c: DemoClub) => t.giu(c.selective ? "xetDiem" : "xetSo", { n: c.capacity }),
  };
}

/** Danh sách nguyện vọng của một bạn, kèm lý do ở câu lạc bộ không vào được. `khong`: câu lạc bộ không chọn, để danh sách luôn đủ hàng (mặc định không có). */
export function LoTrinh({ students, id, chang, khong = [] }: { students: DemoStudent[]; id: string; chang: Chang[]; khong?: string[] }) {
  const t = useTranslations("px5");
  const { sv, ten, clbGiu, ds, so } = useLoi(students);
  const diem = (x: string, club: string) => sv(x).prefs.find((p) => p.club === club)?.score ?? null;
  /** Những bạn giữ chỗ có cùng điểm với bạn này: khi đó số bốc thăm quyết định. */
  const bang = (c: Chang) => (diem(id, c.club) === null ? [] : (c.giu ?? []).filter((x) => diem(x, c.club) === diem(id, c.club)));
  return (
    <ol className="mp-lo-trinh">
      {chang.map((c) => (
        <li key={c.club} data-tt={c.tt}>
          <span className="mp-clb">{clbGiu(c.club)}</span> <span className="mp-kq">{t.giu(`kq.${c.tt}`)}</span>
          {c.tt === "duoc" && <p>{t.ghep((t, l) => t("vi.duoc", { ten: ten(id, l), so: so(id, c.club, l), n: SC.clubs.find((x) => x.id === c.club)!.capacity }))}</p>}
          {c.giu && (
            <p>{t.ghep((t, l) => t(c.reason === "score" ? "vi.diem" : bang(c).length > 0 ? "vi.bang" : "vi.so", {
              bang: ds(bang(c).map((x) => ten(x, l)), l),
              n: c.giu!.length,
              ds: ds(c.giu!.map((x) => dinh(`${ten(x, l)} (${so(x, c.club, l)})`)), l),
              ten: ten(id, l),
              so: so(id, c.club, l),
            }))}</p>
          )}
        </li>
      ))}
      {khong.map((club) => (
        <li key={club} data-tt="khong">
          <span className="mp-clb">{clbGiu(club)}</span> <span className="mp-kq">{t.giu("kq.khong")}</span>
        </li>
      ))}
    </ol>
  );
}
