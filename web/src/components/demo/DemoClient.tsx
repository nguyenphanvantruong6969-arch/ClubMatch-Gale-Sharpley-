"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale } from "next-intl";
import ChuHinh from "@/components/ChuHinh";
import { useTranslations } from "@/i18n/dich";
import { runDemo, type DemoEvent, type DemoStudent } from "@/lib/demo/engine";
import { SCENARIOS } from "@/lib/demo/scenarios";
import { tenDemo } from "@/lib/demo/ten";
import { viewAt } from "@/lib/demo/view";

const SPEEDS = { slow: 1500, normal: 800, fast: 350 } as const;
type Speed = keyof typeof SPEEDS;

const PITCH = 28;
const DOT_X = 68;
const CLUB_X = 224; // chừa đủ chỗ cho "0 / 3 seats" ở màn hẹp
const CLUB_R = 26;

const clone = (s: DemoStudent[]): DemoStudent[] => s.map((x) => ({ ...x, prefs: x.prefs.map((p) => ({ ...p })) }));

export default function DemoClient() {
  const t = useTranslations("demo");
  const locale = useLocale();
  const [idx, setIdx] = useState(0);
  const preset = SCENARIOS[idx];
  const [students, setStudents] = useState<DemoStudent[]>(() => clone(SCENARIOS[0].students));
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>("normal");
  const [moved, setMoved] = useState("");
  const logRef = useRef<HTMLOListElement>(null);
  const controlsRef = useRef<HTMLDivElement>(null);
  const [controlsSeen, setControlsSeen] = useState(true);
  const [outOfRange, setOutOfRange] = useState<string | null>(null);

  // UX1: thanh dính chỉ hiện sau bước đầu và khi hàng nút chính đã khuất, để không lặp nút và không che phần đang đọc.
  useEffect(() => {
    const el = controlsRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setControlsSeen(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const clubs = preset.clubs;
  const result = useMemo(() => runDemo(clubs, students), [clubs, students]);
  const total = result.events.length;
  const view = useMemo(() => viewAt(result.events, step, clubs, students), [result, step, clubs, students]);
  const edited = useMemo(() => JSON.stringify(students) !== JSON.stringify(preset.students), [students, preset]);
  const done = step >= total;

  const running = playing && !done;
  useEffect(() => {
    if (!running) return;
    const id = window.setTimeout(() => setStep((s) => s + 1), SPEEDS[speed]);
    return () => window.clearTimeout(id);
  }, [running, step, speed]);

  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [step]);

  function pick(i: number) {
    setIdx(i);
    setStudents(clone(SCENARIOS[i].students));
    setStep(0);
    setPlaying(false);
    setMoved("");
  }
  function restart() {
    setStep(0);
    setPlaying(false);
  }
  function change(next: DemoStudent[]) {
    setStudents(next);
    restart();
  }
  function setScore(sid: string, club: string, raw: string) {
    const n = raw.trim() === "" ? null : Number(raw);
    if (n !== null && (!Number.isFinite(n) || n < 0 || n > 10)) {
      setOutOfRange(sid);
      return;
    }
    setOutOfRange(null);
    change(students.map((s) => (s.id === sid ? { ...s, prefs: s.prefs.map((p) => (p.club === club ? { ...p, score: n } : p)) } : s)));
  }
  function move(sid: string, from: number, by: -1 | 1) {
    const s = students.find((x) => x.id === sid)!;
    const to = from + by;
    if (to < 0 || to >= s.prefs.length) return;
    const prefs = s.prefs.map((p) => ({ ...p }));
    [prefs[from], prefs[to]] = [prefs[to], prefs[from]];
    change(students.map((x) => (x.id === sid ? { ...x, prefs } : x)));
    setMoved(t("edit.moved", { club: t(`clubs.${prefs[to].club}`), student: tenDemo(s.name, locale), pos: to + 1, total: prefs.length }));
  }

  const name = (sid: string, l: string) => tenDemo(students.find((s) => s.id === sid)!.name, l);
  const text = (e: DemoEvent, dich: (k: string, v?: Record<string, string | number>) => string, l: string): string => {
    const club = "club" in e ? dich(`clubs.${e.club}`) : "";
    switch (e.kind) {
      case "propose": return dich("events.propose", { round: e.round, student: name(e.student, l), club });
      case "hold": return dich("events.hold", { round: e.round, student: name(e.student, l), club });
      case "reject": return dich(e.bumped ? "events.bumped" : "events.reject", { round: e.round, student: name(e.student, l), club, reason: dich(`reason.${e.reason}`) });
      case "out": return dich("events.out", { round: e.round, student: name(e.student, l) });
    }
  };
  const now = t.ghep((t, l) => step === 0 ? t("now.start") : done ? `${text(result.events[step - 1], t, l)} ${t("now.done")}` : text(result.events[step - 1], t, l));

  const H = Math.max(students.length * PITCH + 16, clubs.length * 96);
  const yStudent = (i: number) => 16 + i * PITCH + PITCH / 2 - 6;
  const yClub = (i: number) => (H * (i + 0.5)) / clubs.length;
  const clubIdx = (id: string) => clubs.findIndex((c) => c.id === id);

  return (
    <div className="demo">
      <p className="demo-label">
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
          <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="M8 7v4M8 4.8v.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
        <strong>{t.giu("label")}</strong>
        <span>{t.giu("labelNote")}</span>
      </p>

      <div className="demo-main">
        {/* BT11: nút đứng trước sân khấu, để trên điện thoại thấy ngay mà không phải cuộn. Màn rộng vẫn ở đầu cột phải. */}
        <div ref={controlsRef} role="group" aria-label={t("controls.label")} className="demo-controls">
          <button type="button" className="btn btn-primary" onClick={() => setStep((s) => Math.min(total, s + 1))} disabled={done}>
            {t.giu("controls.step")}
          </button>
          <button type="button" className="link-btn" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
            {t.giu("controls.back")}
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => setPlaying((p) => !p)} disabled={done} aria-pressed={running}>
            {running ? t.giu("controls.pause") : t.giu("controls.play")}
          </button>
          <button type="button" className="link-btn" onClick={restart} disabled={step === 0}>
            {t.giu("controls.reset")}
          </button>
          <label className="demo-speed">
            <span>{t.giu("controls.speed")}</span>
            <span className="chon-giu">
              {t.chon((t) => (Object.keys(SPEEDS) as Speed[]).map((k) => t(`controls.${k}`)))}
              <select value={speed} onChange={(e) => setSpeed(e.target.value as Speed)}>
                {(Object.keys(SPEEDS) as Speed[]).map((k) => (
                  <option key={k} value={k}>
                    {t(`controls.${k}`)}
                  </option>
                ))}
              </select>
            </span>
          </label>
        </div>
        <div className="demo-stage">
          <svg viewBox={`0 0 360 ${H}`} role="img" aria-label={t("stageLabel")} aria-describedby="stage-desc">
            {students.map((s, i) => {
              const v = view.students[s.id];
              const y = yStudent(i);
              const line = v.state === "idle" || v.state === "out" ? null : v;
              const cy = line ? yClub(clubIdx(line.club)) : 0;
              return (
                <g key={s.id}>
                  {line && (
                    <line
                      key={`${v.state}-${line.club}`}
                      className={`dl dl-${v.state}`}
                      x1={DOT_X}
                      y1={y}
                      x2={CLUB_X - CLUB_R}
                      y2={cy}
                      pathLength={1}
                    />
                  )}
                  <circle className={`dd dd-${v.state}`} cx={DOT_X} cy={y} r={6} />
                  <text className="dn" x={DOT_X - 12} y={y + 5} textAnchor="end">
                    {tenDemo(s.name, locale)}
                  </text>
                </g>
              );
            })}
            {clubs.map((c, i) => (
              <g key={c.id}>
                <circle className="dc" cx={CLUB_X} cy={yClub(i)} r={CLUB_R} />
                <ChuHinh className="dcn" x={CLUB_X + CLUB_R + 8} y={yClub(i) - 2} f={(l) => t.o(l)(`clubs.${c.id}`)} />
                <ChuHinh className="dcs num" x={CLUB_X + CLUB_R + 8} y={yClub(i) + 17} f={(l) => t.o(l)("seats", { held: view.heldCount[c.id], capacity: c.capacity })} />
              </g>
            ))}
          </svg>
          <p id="stage-desc" className="demo-hint">
            {t.giu("stageSummary")}
          </p>
        </div>

        {/* BT11: chọn tình huống đứng sau nút và sân khấu, để trên điện thoại thấy hai thứ đó trước. */}
        <fieldset className="demo-scenarios">
          <legend>{t.giu("scenarioLabel")}</legend>
          {SCENARIOS.map((s, i) => (
            <label key={s.id} className="demo-scenario">
              <input type="radio" name="scenario" checked={idx === i} onChange={() => pick(i)} />
              <span>
                <strong>{t.giu(`scenarios.${s.id}.name`)}</strong>
                <span>{t.giu(`scenarios.${s.id}.desc`)}</span>
              </span>
            </label>
          ))}
        </fieldset>
        <div className="demo-side">
          <p className="demo-progress num">{t.giu("progress", { n: step, total })}</p>
          <p className="demo-now" aria-live="polite" aria-atomic="true">
            {now}
          </p>
          <h2 className="demo-h">{t.giu("logTitle")}</h2>
          <ol ref={logRef} className="demo-log" tabIndex={0} aria-label={t("logLabel")}>
            {result.events.slice(0, step).map((e, i) => (
              <li key={i} aria-current={i === step - 1 ? "step" : undefined} className={i === step - 1 ? "is-now" : undefined}>
                {t.ghep((t, l) => text(e, t, l))}
              </li>
            ))}
          </ol>
        </div>
        {/* Màn hẹp (UI6): thanh dính đáy giữ "Bước tiếp theo" trong tầm tay khi cuộn qua sân khấu. Màn rộng ẩn. */}
        <div role="group" aria-label={t("controls.dockLabel")} className="demo-dock" data-an={step === 0 || controlsSeen || undefined}>
          <button type="button" className="link-btn" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
            {t.giu("controls.back")}
          </button>
          <span className="demo-dock-mid">
            <span className="demo-progress num">{t.giu("progress", { n: step, total })}</span>
            <span className="demo-dock-now" aria-hidden="true">{now}</span>
          </span>
          <button type="button" className="btn btn-primary" onClick={() => setStep((s) => Math.min(total, s + 1))} disabled={done}>
            {t.giu("controls.step")}
          </button>
        </div>
      </div>

      {done && (
        <section className="demo-result" aria-labelledby="res-h">
          <h2 id="res-h" className="demo-h">
            {t.giu("result.title")}
          </h2>
          <p className={edited ? "demo-match" : "demo-match demo-match-ok"}>{edited ? t.giu("result.edited") : t.giu("result.matchKiosk")}</p>
          <ul className="demo-result-list">
            {students.map((s) => {
              const club = result.assignment[s.id];
              return (
                <li key={s.id}>
                  <span className="demo-r-name">{tenDemo(s.name, locale)}</span>
                  {club ? (
                    <>
                      <span>{t.giu(`clubs.${club}`)}</span>
                      <span className="chip chip-ok">{t.giu("result.choice", { n: result.choiceRank[s.id] ?? 0 })}</span>
                    </>
                  ) : (
                    <span className="chip">{t.giu("result.none")}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <details className="demo-edit">
        <summary>{t.giu("edit.title")}</summary>
        <p className="demo-hint">{t.giu("edit.hint")}</p>
        <p className="visually-hidden" aria-live="polite">
          {moved}
        </p>
        <ul className="demo-edit-list">
          {students.map((s) => (
            <li key={s.id} className="demo-edit-row">
              <div className="demo-edit-head">
                <strong>{tenDemo(s.name, locale)}</strong>
                <span className="stub">
                  <span>{t.giu("edit.lottery")}</span> <span className="stub-num num">{s.lottery}</span>
                </span>
              </div>
              <ol className="demo-prefs">
                {s.prefs.map((p, i) => {
                  const club = t(`clubs.${p.club}`);
                  const sel = clubs.find((c) => c.id === p.club)?.selective;
                  return (
                    <li key={p.club}>
                      <span className="demo-pref-n num">{i + 1}</span>
                      <span className="demo-pref-club">{t.giu(`clubs.${p.club}`)}</span>
                      {sel && (
                        <label className="demo-score">
                          <span className="visually-hidden">{t.giu("edit.score", { club })}</span>
                          <input
                            type="number"
                            inputMode="decimal"
                            min={0}
                            max={10}
                            step={0.5}
                            value={p.score ?? ""}
                            placeholder={t("edit.scoreEmpty")}
                            onChange={(e) => setScore(s.id, p.club, e.target.value)}
                            aria-label={t("edit.score", { club })}
                          />
                        </label>
                      )}
                      <button type="button" className="icon-btn" onClick={() => move(s.id, i, -1)} disabled={i === 0} aria-label={t("edit.up", { club, student: tenDemo(s.name, locale) })}>
                        <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" focusable="false">
                          <path d="M5 12l5-5 5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                        </svg>
                      </button>
                      <button type="button" className="icon-btn" onClick={() => move(s.id, i, 1)} disabled={i === s.prefs.length - 1} aria-label={t("edit.down", { club, student: tenDemo(s.name, locale) })}>
                        <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" focusable="false">
                          <path d="M5 8l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                        </svg>
                      </button>
                    </li>
                  );
                })}
              </ol>
              {outOfRange === s.id && (
                <p className="demo-hint" role="status">
                  {t.giu("edit.scoreRange")}
                </p>
              )}
            </li>
          ))}
        </ul>
        <button type="button" className="link-btn" onClick={() => pick(idx)} disabled={!edited}>
          {t.giu("edit.restore")}
        </button>
      </details>
    </div>
  );
}
