"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { useTranslations } from "next-intl";
import { runDemo, type DemoEvent } from "@/lib/demo/engine";
import { SCENARIOS } from "@/lib/demo/scenarios";
import { groupByRound } from "@/lib/demo/vong";
import { viewAt } from "@/lib/demo/view";

/**
 * PX5: Gale–Shapley rounds as an SVG animation. Every frame is `viewAt(events, step)` over the events of `runDemo`
 * (src/lib/demo/engine.ts); nothing here matches students itself. Illustrative data, labelled as such.
 * With `prefers-reduced-motion: reduce` the animation is replaced by a static, round-by-round list.
 */
const SC = SCENARIOS.find((s) => s.id === "co-ban") ?? SCENARIOS[0];
const STEP_MS = 900;
const PITCH = 30;
const DOT_X = 62;
const CLUB_X = 250;
const CLUB_R = 26;

const QUERY = "(prefers-reduced-motion: reduce)";
function useReducedMotion(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(QUERY);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}

export default function GsMoPhong() {
  const t = useTranslations("px5");
  const td = useTranslations("demo");
  const reduced = useReducedMotion();
  const { clubs, students } = SC;
  const result = useMemo(() => runDemo(clubs, students), [clubs, students]);
  const total = result.events.length;
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const done = step >= total;
  const running = playing && !done && !reduced;
  const view = useMemo(() => viewAt(result.events, step, clubs, students), [result, step, clubs, students]);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!running) return;
    const id = window.setTimeout(() => setStep((s) => s + 1), STEP_MS);
    return () => window.clearTimeout(id);
  }, [running, step]);

  const name = (sid: string) => students.find((s) => s.id === sid)!.name;
  const text = (e: DemoEvent): string => {
    const club = "club" in e ? td(`clubs.${e.club}`) : "";
    switch (e.kind) {
      case "propose": return td("events.propose", { round: e.round, student: name(e.student), club });
      case "hold": return td("events.hold", { round: e.round, student: name(e.student), club });
      case "reject": return td(e.bumped ? "events.bumped" : "events.reject", { round: e.round, student: name(e.student), club, reason: td(`reason.${e.reason}`) });
      case "out": return td("events.out", { round: e.round, student: name(e.student) });
    }
  };

  const label = (
    <p className="px5-label">
      <strong>{t("label")}</strong> <span>{t("labelNote")}</span>
    </p>
  );

  if (reduced) {
    return (
      <div className="px5">
        {label}
        <ol className="px5-rounds">
          {groupByRound(result.events).map((g) => (
            <li key={g.round}>
              <h3>{t("round", { n: g.round })}</h3>
              <ul>
                {g.events.map((e, i) => (
                  <li key={i}>{text(e)}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
        <p className="px5-final">
          {students.map((s) => `${s.name}: ${result.assignment[s.id] ? td(`clubs.${result.assignment[s.id]}`) : td("result.none")}`).join(" · ")}
        </p>
      </div>
    );
  }

  const H = Math.max(students.length * PITCH + 16, clubs.length * 96);
  const yStudent = (i: number) => 16 + i * PITCH + PITCH / 2 - 6;
  const yClub = (i: number) => (H * (i + 0.5)) / clubs.length;
  const clubIdx = (id: string) => clubs.findIndex((c) => c.id === id);
  const now = step === 0 ? t("start") : text(result.events[step - 1]);

  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "ArrowRight") { e.preventDefault(); setStep((s) => Math.min(total, s + 1)); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); setStep((s) => Math.max(0, s - 1)); }
    else if (e.key === " " || e.key === "Enter") { e.preventDefault(); setPlaying((p) => !p); }
  }

  return (
    <div className="px5">
      {label}
      <div
        ref={stageRef}
        className="demo-stage px5-stage"
        tabIndex={0}
        role="group"
        aria-label={t("stageLabel")}
        aria-describedby="px5-keys"
        onKeyDown={onKey}
      >
        <svg viewBox={`0 0 360 ${H}`} role="img" aria-label={td("stageLabel")} aria-describedby="px5-desc">
          {students.map((s, i) => {
            const v = view.students[s.id];
            const y = yStudent(i);
            const line = v.state === "idle" || v.state === "out" ? null : v;
            return (
              <g key={s.id}>
                {line && (
                  <line key={`${v.state}-${line.club}`} className={`dl dl-${v.state}`} x1={DOT_X} y1={y} x2={CLUB_X - CLUB_R} y2={yClub(clubIdx(line.club))} pathLength={1} />
                )}
                <circle className={`dd dd-${v.state}`} cx={DOT_X} cy={y} r={6} />
                <text className="dn" x={DOT_X - 12} y={y + 5} textAnchor="end">{s.name}</text>
              </g>
            );
          })}
          {clubs.map((c, i) => (
            <g key={c.id}>
              <circle className="dc" cx={CLUB_X} cy={yClub(i)} r={CLUB_R} />
              <text className="dcn" x={CLUB_X + CLUB_R + 8} y={yClub(i) - 2}>{td(`clubs.${c.id}`)}</text>
              <text className="dcs num" x={CLUB_X + CLUB_R + 8} y={yClub(i) + 17}>{td("seats", { held: view.heldCount[c.id], capacity: c.capacity })}</text>
            </g>
          ))}
        </svg>
        <p id="px5-desc" className="demo-hint">{td("stageSummary")}</p>
        <p id="px5-keys" className="demo-hint">{t("keys")}</p>
      </div>
      <p className="px5-now" aria-live="polite" aria-atomic="true">{now}</p>
      <div role="group" aria-label={td("controls.label")} className="px5-controls">
        <button type="button" className="btn btn-secondary" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>{td("controls.back")}</button>
        <button type="button" className="btn btn-primary" onClick={() => setPlaying((p) => !p)} disabled={done} aria-pressed={running}>
          {running ? td("controls.pause") : td("controls.play")}
        </button>
        <button type="button" className="btn btn-secondary" onClick={() => setStep((s) => Math.min(total, s + 1))} disabled={done}>{td("controls.step")}</button>
        <button type="button" className="btn btn-secondary" onClick={() => { setStep(0); setPlaying(false); }} disabled={step === 0}>{td("controls.reset")}</button>
        <span className="px5-progress num">{td("progress", { n: step, total })}</span>
      </div>
    </div>
  );
}
