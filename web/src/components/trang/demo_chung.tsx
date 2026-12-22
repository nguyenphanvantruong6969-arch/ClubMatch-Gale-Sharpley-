"use client";

import { useLocale, useTranslations } from "next-intl";
import type { DemoClub, DemoStudent } from "@/lib/demo/engine";
import type { Chang } from "@/lib/demo/duong_di";
import { SCENARIOS } from "@/lib/demo/scenarios";
import "./MoPhong.css";

/** PX12: tình huống dùng chung cho mọi demo trên trang đầu và trang Cách hoạt động (tệp mẫu của kiosk). */
export const SC = SCENARIOS.find((s) => s.id === "co-ban") ?? SCENARIOS[0];

/** Các câu dùng chung: tên câu lạc bộ, danh sách có dấu phẩy, điểm hoặc số bốc thăm của một bạn ở một câu lạc bộ. */
export function useLoi(students: DemoStudent[]) {
  const t = useTranslations("px5");
  const td = useTranslations("demo");
  const locale = useLocale();
  const sv = (id: string) => students.find((s) => s.id === id)!;
  return {
    sv,
    clb: (id: string) => td(`clubs.${id}`),
    ds: (x: string[]) => new Intl.ListFormat(locale, { type: "conjunction" }).format(x),
    so: (id: string, club: string) => {
      const d = sv(id).prefs.find((p) => p.club === club)?.score ?? null;
      return d === null ? t("so", { n: sv(id).lottery }) : t("diem", { n: d });
    },
    cho: (c: DemoClub) => t(c.selective ? "xetDiem" : "xetSo", { n: c.capacity }),
  };
}

/** Danh sách nguyện vọng của một bạn, kèm lý do ở câu lạc bộ không vào được. */
export function LoTrinh({ students, id, chang }: { students: DemoStudent[]; id: string; chang: Chang[] }) {
  const t = useTranslations("px5");
  const { sv, clb, ds, so } = useLoi(students);
  const diem = (x: string, club: string) => sv(x).prefs.find((p) => p.club === club)?.score ?? null;
  /** Những bạn giữ chỗ có cùng điểm với bạn này: khi đó số bốc thăm quyết định. */
  const bang = (c: Chang) => (diem(id, c.club) === null ? [] : (c.giu ?? []).filter((x) => diem(x, c.club) === diem(id, c.club)));
  return (
    <ol className="mp-lo-trinh">
      {chang.map((c) => (
        <li key={c.club} data-tt={c.tt}>
          <span className="mp-clb">{clb(c.club)}</span> <span className="mp-kq">{t(`kq.${c.tt}`)}</span>
          {c.tt === "duoc" && <p>{t("vi.duoc", { ten: sv(id).name, so: so(id, c.club), n: SC.clubs.find((x) => x.id === c.club)!.capacity })}</p>}
          {c.giu && (
            <p>{t(c.reason === "score" ? "vi.diem" : bang(c).length > 0 ? "vi.bang" : "vi.so", {
              bang: ds(bang(c).map((x) => sv(x).name)),
              n: c.giu.length,
              ds: ds(c.giu.map((x) => `${sv(x).name} (${so(x, c.club)})`)),
              ten: sv(id).name,
              so: so(id, c.club),
            })}</p>
          )}
        </li>
      ))}
    </ol>
  );
}
