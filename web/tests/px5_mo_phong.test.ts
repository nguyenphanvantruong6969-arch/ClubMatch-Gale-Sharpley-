import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import vi from "../messages/vi.json";
import { chayTruong, haiCach, matChoOan, SO_CLB, SO_HS, taoTruong, themBan, viTriTheoVong } from "../src/lib/demo/ca_truong";
import { BUOC, keHoachVong, type Hinh } from "../src/lib/demo/cat_roi";
import { duongDi, lyDoCuoi } from "../src/lib/demo/duong_di";
import { order, runDemo } from "../src/lib/demo/engine";
import { aiNhanhThiDuoc, THU_TU } from "../src/lib/demo/nhanh_tay";
import { SCENARIOS } from "../src/lib/demo/scenarios";
import { dungKhung } from "../src/lib/demo/khung";
import { tenDemo } from "../src/lib/demo/ten";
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
    for (const f of ["demo/page.tsx", "how-it-works/page.tsx"]) {
      const page = read(`src/app/[locale]/${f}`);
      expect(page).toContain("MoPhongLazy");
      expect(page).not.toMatch(/lib\/demo\//);
    }
    const w = read("src/components/trang/MoPhongLazy.tsx");
    for (const d of DEMO) expect(w).toContain(`import("./${d}")`);
  });
  it("nothing autoplays; motion only without reduced motion; the demo that shows numbers says it is a simulated school", () => {
    for (const d of DEMO) {
      const c = read(`src/components/trang/${d}.tsx`);
      expect(c).toContain(`useTranslations("px5")`);
      expect(c).not.toContain("IntersectionObserver");
    }
    // PX22 (Truong, 2026-12-23): bỏ các dòng «dữ liệu minh hoạ»; lời giới thiệu của phần nêu con số vẫn nói rõ là mô phỏng.
    expect(JSON.parse(read("messages/vi.json")).home.truong.body).toContain("trường mô phỏng");
    expect(JSON.parse(read("messages/en.json")).home.truong.body).toContain("simulated school");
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

describe("PX13 chấm Bạn trong hình cả trường", () => {
  it("chỉ thay đúng một học sinh; các câu trên trang vẫn đúng với mọi phiếu", () => {
    const t = taoTruong();
    for (const [clubs, score] of [[["robot"], 7], [["robot", "drama", "chess"], 9], [["chess"], 8], [["drama", "robot"], 8]] as const) {
      const m = themBan(t, 13, clubs.map((club) => ({ club, score: club === "robot" ? score : null })));
      expect(m.students.filter((s, i) => s !== t.students[i])).toHaveLength(1);
      expect(m.students[13].lottery).toBe(t.students[13].lottery);
      const kq = chayTruong(m);
      const h = haiCach(m, kq);
      expect(h.clubmatch).toMatchObject({ oan: 0, doi: 0 });
      expect(h.nhanh.dau).toBeGreaterThan(h.clubmatch.dau);
      expect(h.nhanh.doi).toBeGreaterThan(0);
    }
    // Ba câu lạc bộ của demo đầu trỏ đúng cột cùng tên.
    for (const m of [vi, en]) for (const [a, c] of [["robot", 0], ["drama", 11], ["chess", 15]] as const) expect(m.px5.truong.clb[c]).toBe(m.demo.clubs[a]);
  });
});

describe("PX13 vai người xem nộp sau cùng", () => {
  const chi = CO_BAN.students.find((s) => s.name === "Chi")!.id;
  const cuoi = THU_TU.find((o) => o.at(-1) === chi)!;
  const vai = (diem: number, prefs: string[]) => CO_BAN.students.map((s) => (s.id !== chi ? s : { ...s, prefs: prefs.map((club) => ({ club, score: club === "robot" ? diem : null })) }));
  it("chín điểm thì vào Robot dù nộp sau cùng; tám điểm bằng Bình nên thua vì số bốc thăm; bảy điểm thua vì điểm", () => {
    const mot = (d: number) => duongDi(CO_BAN.clubs, vai(d, ["robot", "drama", "chess"]), chi)[0];
    expect(mot(9).tt).toBe("duoc");
    expect(mot(8)).toMatchObject({ tt: "loai", reason: "lottery" });
    expect(mot(7)).toMatchObject({ tt: "loai", reason: "score" });
  });
  it("ai nhanh thì được: người nộp sau cùng chỉ còn chỗ ở Cờ vua", () => {
    for (const p of [["robot"], ["drama", "robot"], ["robot", "drama", "chess"], ["chess"]])
      expect(aiNhanhThiDuoc(CO_BAN.clubs, vai(9, p), cuoi)[chi]).toBe(p.includes("chess") ? "chess" : null);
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
    // PX13: bảng đối chiếu. ClubMatch không để ai mất chỗ cho người điểm thấp hơn và không phụ thuộc giờ nộp.
    const h = haiCach(t, kq);
    expect(h.clubmatch).toMatchObject({ oan: 0, doi: 0 });
    expect(h.nhanh.oan).toBeGreaterThan(0);
    expect(h.nhanh.doi).toBeGreaterThan(0);
    // Câu chú thích nói cách ai nhanh cho nhiều bạn vào nguyện vọng đầu hơn: phải đúng với chính dữ liệu này.
    expect(h.nhanh.dau).toBeGreaterThan(h.clubmatch.dau);
    expect(matChoOan(CO_BAN.students, CO_BAN.expected.assignment)).toBe(0);
    for (const m of [vi, en]) expect(new Set(m.px5.truong.clb).size).toBe(SO_CLB);
  });
});

describe("PX16 cát rơi", () => {
  const t = taoTruong();
  const kq = chayTruong(t);
  const khung = viTriTheoVong(t.clubs, t.students, kq);
  const DAY = 234, MIENG = 124;
  const hinh: Hinh = {
    nha: (i) => [(i % 80) * 11.4 + 5.7, Math.floor(i / 80) * 10 + 5],
    cho: (club, o) => [Number(club.slice(1)) * 46 + (o % 4) * 10 + 5, DAY - Math.floor(o / 4) * 10 - 5],
    mieng: MIENG,
  };
  const theo = t.students.find((s) => kq.choiceRank[s.id] === 3)!.id;
  const vong = Array.from({ length: kq.rounds }, (_, k) => keHoachVong(k + 1, t.students, khung, kq.events, hinh, theo));
  const cho = (v: number, i: number) => { const o = khung[v][t.students[i].id]; return o ? hinh.cho(o.club, o.o) : hinh.nha(i); };

  it("mỗi hạt đi từ đúng chỗ cũ tới đúng chỗ mới; hạt không có trong kế hoạch thì chỗ không đổi", () => {
    vong.forEach((k, v) => t.students.forEach((s, i) => {
      const h = k.hat.get(s.id);
      if (!h) return expect(cho(v + 1, i)).toEqual(cho(v, i));
      const [a, b] = [h.diem[0], h.diem.at(-1)!];
      [a.x, a.y].forEach((g, j) => expect(g).toBeCloseTo(cho(v, i)[j], 6));
      [b.x, b.y].forEach((g, j) => expect(g).toBeCloseTo(cho(v + 1, i)[j], 6));
      expect(h.tre).toBeGreaterThanOrEqual(0);
      expect(h.tre + h.keo).toBeLessThanOrEqual(k.tong + 1e-6);
      h.diem.forEach((d, j) => { if (j) expect(d.t).toBeGreaterThan(h.diem[j - 1].t); });
    }));
  });
  it("rơi nhanh dần, và ở trong cột thì không cắt sang cột bên cạnh", () => {
    for (const s of t.students) {
      const h = vong[0].hat.get(s.id)!;
      if (!h.vao) continue;
      const d = h.diem.slice(0, BUOC + 1);
      for (let j = 2; j < d.length; j++) expect(d[j].y - d[j - 1].y).toBeGreaterThan(d[j - 1].y - d[j - 2].y);
      for (const p of h.diem) if (p.y > MIENG) expect(p.x).toBeCloseTo(h.diem.at(-1)!.x, 6);
    }
  });
  it("cột đầy rồi hạt bị từ chối mới tới miệng cột, và không chui vào cột", () => {
    const xong = (id: string) => { const h = vong[0].hat.get(id)!; return h.tre + h.diem[BUOC].t; };
    for (const e of kq.events) if (e.round === 1 && e.kind === "reject") {
      const giu = Object.keys(khung[1]).filter((id) => khung[1][id]?.club === e.club);
      expect(giu).toHaveLength(42);
      expect(xong(e.student)).toBeGreaterThan(Math.max(...giu.map(xong)));
      for (const p of vong[0].hat.get(e.student)!.diem) expect(p.y).toBeLessThan(MIENG);
    }
  });
  it("hạt đang theo dõi vào chỗ sau cùng; cả lượt xếp dưới 14 giây", () => {
    const v = khung.findIndex((k) => k[theo]?.club === kq.assignment[theo]);
    const h = vong[v - 1].hat;
    const luc = (id: string) => h.get(id)!.tre + h.get(id)!.diem[BUOC].t;
    for (const [id, x] of h) if (x.vao && id !== theo) expect(luc(theo)).toBeGreaterThan(luc(id));
    expect(vong.reduce((s, k) => s + k.tong / k.tocDo, 0)).toBeLessThan(14000);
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

// TD1 (Truong, 2026-12-29): đổi sang tiếng Anh thì tên học sinh mẫu cũng là tên tiếng Anh.
describe("TD1 tên học sinh mẫu theo ngôn ngữ", () => {
  it("mọi học sinh trong ba tình huống có tên tiếng Anh riêng; tiếng Việt giữ nguyên", () => {
    for (const sc of SCENARIOS) {
      const en = sc.students.map((s) => tenDemo(s.name, "en"));
      expect(new Set(en).size).toBe(sc.students.length);
      for (const [i, s] of sc.students.entries()) {
        expect(en[i]).not.toBe(s.name);
        expect(tenDemo(s.name, "vi")).toBe(s.name);
      }
    }
    expect(SCENARIOS[0].students.map((s) => tenDemo(s.name, "en"))).toEqual(["Alex", "Ben", "Chloe", "Daniel", "Emma", "Finn", "Grace", "Henry"]);
    expect(tenDemo("You", "en")).toBe("You");
  });
});
