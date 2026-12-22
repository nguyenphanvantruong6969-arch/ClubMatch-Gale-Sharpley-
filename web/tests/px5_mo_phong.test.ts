import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import vi from "../messages/vi.json";
import { chayTruong, SO_CLB, SO_HS, taoTruong, viTriTheoVong } from "../src/lib/demo/ca_truong";
import { duongDi, lyDoCuoi } from "../src/lib/demo/duong_di";
import { order, runDemo } from "../src/lib/demo/engine";
import { aiNhanhThiDuoc, THU_TU } from "../src/lib/demo/nhanh_tay";
import { SCENARIOS } from "../src/lib/demo/scenarios";
import { dungKhung } from "../src/lib/demo/khung";
import { viewAt } from "../src/lib/demo/view";
import { groupByRound } from "../src/lib/demo/vong";

const read = (p: string) => readFileSync(join(__dirname, "..", p), "utf-8");

describe("PX5 groupByRound", () => {
  for (const sc of SCENARIOS) {
    it(`${sc.id}: keeps every engine event, in order, grouped by ascending round`, () => {
      const { events, rounds } = runDemo(sc.clubs, sc.students);
      const groups = groupByRound(events);
      expect(groups.flatMap((g) => g.events)).toEqual(events);
      const nums = groups.map((g) => g.round);
      expect(nums).toEqual([...nums].sort((a, b) => a - b));
      expect(new Set(nums).size).toBe(nums.length);
      expect(nums[nums.length - 1]).toBe(rounds);
      for (const g of groups) for (const e of g.events) expect(e.round).toBe(g.round);
    });
  }
  it("empty input gives no groups", () => expect(groupByRound([])).toEqual([]));
});

// PX12 (Truong, 2026-12-22, chọn bảy ý tưởng demo): bảng ghế PX11 được thay bằng năm demo nhỏ, mỗi demo một việc.
const DEMO = ["HocSinhDemo", "SoSanhDemo", "ThayCoDemo", "ClbDemo", "CaTruongDemo"];
describe("PX12 landing wiring", () => {
  it("pages do not import the engine or fixtures directly, each demo is its own chunk", () => {
    for (const f of ["page.tsx", "how-it-works/page.tsx"]) {
      const page = read(`src/app/[locale]/${f}`);
      expect(page).toContain("MoPhongLazy");
      expect(page).not.toMatch(/lib\/demo\//);
    }
    const w = read("src/components/trang/MoPhongLazy.tsx");
    for (const d of DEMO) expect(w).toContain(`import("./${d}")`);
  });
  it("nothing autoplays; motion only without reduced motion; every demo is labelled as illustrative or simulated", () => {
    for (const d of DEMO) {
      const c = read(`src/components/trang/${d}.tsx`);
      expect(c).toContain(`useTranslations("px5")`);
      expect(c).toMatch(/t\("(label|truong\.moPhong)"\)/);
      expect(c).not.toContain("IntersectionObserver");
    }
    expect(read("src/components/trang/CaTruongDemo.tsx")).toMatch(/if \(giam\) return setVong/);
    const css = read("src/components/trang/MoPhong.css").replace(/\/\*[\s\S]*?\*\//g, "");
    const giam = css.indexOf("prefers-reduced-motion: no-preference");
    expect(giam).toBeGreaterThan(0);
    expect(css.slice(0, giam)).not.toMatch(/transition|animation/);
  });
  it("uses only the engine events (no own matching logic)", () => {
    for (const d of DEMO) expect(read(`src/components/trang/${d}.tsx`)).not.toMatch(/\.sort\(/);
    expect(read("src/lib/demo/duong_di.ts")).toContain("runDemo");
  });
});

const CO_BAN = SCENARIOS.find((s) => s.id === "co-ban")!;
describe("PX12 duongDi", () => {
  for (const sc of SCENARIOS) {
    it(`${sc.id}: khớp kết quả kiosk, và ai giữ chỗ đều được xét trước bạn bị từ chối`, () => {
      for (const s of sc.students) {
        const d = duongDi(sc.clubs, sc.students, s.id);
        expect(d.find((c) => c.tt === "duoc")?.club ?? null).toBe(sc.expected.assignment[s.id]);
        for (const c of d) if (c.tt === "loai") {
          const hang = order(sc.students, c.club);
          expect(c.giu).toHaveLength(sc.clubs.find((x) => x.id === c.club)!.capacity);
          for (const g of c.giu!) expect(hang.indexOf(g)).toBeLessThan(hang.indexOf(s.id));
        }
      }
    });
  }
  it("vai người xem (Chi): đổi thứ tự thích thì kết quả đổi theo", () => {
    const vao = (prefs: string[]) => runDemo(CO_BAN.clubs, CO_BAN.students.map((s) => (s.name !== "Chi" ? s : { ...s, prefs: prefs.map((club) => ({ club, score: club === "robot" ? 7 : null })) }))).assignment[CO_BAN.students.find((s) => s.name === "Chi")!.id];
    expect(vao(["robot", "drama", "chess"])).toBe("drama");
    expect(vao(["robot", "chess", "drama"])).toBe("chess");
    expect(vao(["robot"])).toBeNull();
  });
});

describe("PX12 so sánh giờ nộp", () => {
  const { clubs, students } = CO_BAN;
  it("ClubMatch cho cùng kết quả với mọi thứ tự nộp; ai nhanh thì được thì mỗi lần một khác", () => {
    const nhanh = THU_TU.map((o) => {
      expect([...o].sort()).toEqual(students.map((s) => s.id));
      expect(runDemo(clubs, o.map((id) => students.find((s) => s.id === id)!)).assignment).toEqual(CO_BAN.expected.assignment);
      const a = aiNhanhThiDuoc(clubs, students, o);
      for (const c of clubs) expect(Object.values(a).filter((x) => x === c.id).length).toBeLessThanOrEqual(c.capacity);
      return JSON.stringify(students.map((s) => a[s.id]));
    });
    expect(new Set(nhanh).size).toBe(THU_TU.length);
  });
  it("câu mở đầu đúng: An được 9 điểm, nộp chậm nên trượt, ClubMatch thì nhận", () => {
    const an = students.find((s) => s.name === "An")!;
    expect(an.prefs[0]).toEqual({ club: "robot", score: 9 });
    expect(aiNhanhThiDuoc(clubs, students, THU_TU[0])[an.id]).not.toBe("robot");
    expect(CO_BAN.expected.assignment[an.id]).toBe("robot");
  });
});

describe("PX12 cả trường (mô phỏng)", () => {
  it("cùng hạt giống cùng trường; không vượt chỗ; khung cuối đúng kết quả; ai còn giữ chỗ thì đứng yên", () => {
    const t = taoTruong();
    expect(taoTruong()).toEqual(t);
    expect([t.students.length, t.clubs.length]).toEqual([SO_HS, SO_CLB]);
    const kq = chayTruong(t);
    const khung = viTriTheoVong(t.clubs, t.students, kq);
    for (const s of t.students) expect(khung.at(-1)![s.id]?.club ?? null).toBe(kq.assignment[s.id]);
    khung.forEach((k, i) => {
      const o = Object.values(k).flatMap((v) => (v ? [`${v.club}:${v.o}`] : []));
      expect(new Set(o).size).toBe(o.length);
      if (i > 0) for (const s of t.students) { const a = khung[i - 1][s.id]; const b = k[s.id]; if (a && b && a.club === b.club) expect(b.o).toBe(a.o); }
    });
    // Lý do hiện khi xếp xong phải đúng với những bạn cuối cùng giữ chỗ, không phải với lúc bị từ chối.
    const diem = (id: string, club: string) => t.students.find((s) => s.id === id)!.prefs.find((p) => p.club === club)?.score ?? null;
    for (const e of kq.events) if (e.kind === "reject") {
      const giu = Object.keys(kq.assignment).filter((id) => kq.assignment[id] === e.club);
      const cao = giu.every((g) => (diem(g, e.club) ?? -1) > (diem(e.student, e.club) ?? -1));
      expect(lyDoCuoi(t.students, giu, e.student, e.club)).toBe(cao ? "score" : "lottery");
    }
    for (const m of [vi, en]) expect(new Set(m.px5.truong.clb).size).toBe(SO_CLB);
  });
});

describe("PX11 dungKhung", () => {
  for (const sc of SCENARIOS) {
    const { events, assignment, rounds } = runDemo(sc.clubs, sc.students);
    const khung = dungKhung(events, sc.clubs, sc.students);
    it(`${sc.id}: hai khung mỗi vòng, khung cuối đúng kết quả của engine và của kiosk`, () => {
      expect(khung).toHaveLength(rounds * 2);
      const cuoi = khung[khung.length - 1].cot;
      for (const s of sc.students) {
        const o = sc.clubs.find((c) => cuoi[c.id].giu.includes(s.id))?.id ?? null;
        expect(o).toBe(assignment[s.id]);
        expect(o).toBe(sc.expected.assignment[s.id]);
      }
    });
    it(`${sc.id}: sau mỗi lần xét khớp viewAt, không vượt số chỗ, mỗi bạn chỉ ở một cột`, () => {
      for (const k of khung) {
        const ids = sc.clubs.flatMap((c) => [...k.cot[c.id].giu, ...k.cot[c.id].xin, ...k.cot[c.id].loai]);
        expect(new Set(ids).size).toBe(ids.length);
        if (k.pha === "xin") continue;
        const v = viewAt(events, events.filter((e) => e.round <= k.round).length, sc.clubs, sc.students);
        for (const c of sc.clubs) {
          expect(k.cot[c.id].giu.length).toBeLessThanOrEqual(c.capacity);
          expect(k.cot[c.id].giu.length).toBe(v.heldCount[c.id]);
          for (const id of k.cot[c.id].giu) expect(v.students[id]).toEqual({ state: "held", club: c.id });
        }
        for (const r of k.tuChoi) expect(r.giu.length).toBe(sc.clubs.find((c) => c.id === r.club)!.capacity);
      }
    });
  }
});

describe("PX5 messages", () => {
  const keys = (o: unknown): string[] =>
    typeof o === "string" ? [""] : Object.entries(o as object).flatMap(([k, v]) => keys(v).map((s) => (s ? `${k}.${s}` : k)));
  it("px5 namespace exists with the same keys in vi and en", () => {
    const a = keys((vi as Record<string, unknown>).px5).sort();
    const b = keys((en as Record<string, unknown>).px5).sort();
    expect(a.length).toBeGreaterThan(8);
    expect(a).toEqual(b);
  });
});
