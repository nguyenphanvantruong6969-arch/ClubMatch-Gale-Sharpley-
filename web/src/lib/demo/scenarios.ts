import type { DemoClub, DemoStudent } from "./engine";
import coBan from "../../../tests/fixtures/demo_co-ban.json";
import bangDiem from "../../../tests/fixtures/demo_bang-diem.json";
import dayChuyen from "../../../tests/fixtures/demo_day-chuyen.json";

export interface Scenario {
  id: string;
  clubs: DemoClub[];
  students: DemoStudent[];
  expected: { assignment: Record<string, string | null>; choiceRank: Record<string, number | null> };
}

/** The three presets ARE the kiosk fixtures (web/scripts/tao_mau_demo.py): inputs, lottery numbers and the kiosk's answer. */
export const SCENARIOS: Scenario[] = [coBan, bangDiem, dayChuyen] as Scenario[];
