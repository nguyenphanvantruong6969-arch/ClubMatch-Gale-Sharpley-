import { beforeEach, describe, expect, it, vi } from "vitest";

// C3: the RLS-bypassing path talks to Neon Postgres directly, always as `service_role`, always with parameters.
const calls: { text: string; params?: unknown[] }[] = [];
let rows: unknown[] = [];
vi.mock("server-only", () => ({}));
vi.mock("@neondatabase/serverless", () => ({
  neon: () => ({
    query: (text: string, params?: unknown[]) => ({ text, params }),
    transaction: async (qs: { text: string; params?: unknown[] }[]) => {
      calls.push(...qs);
      return qs.map((_, i) => (i === qs.length - 1 ? rows : []));
    },
  }),
}));

import { sqlDichVu } from "../src/lib/db/admin";
import { khachDichVu } from "../src/lib/thu_thach/dich_vu";

const URL = "postgresql://u:p@ep-x.ap-southeast-1.aws.neon.tech/neondb?sslmode=require";
const Q = "3f8e2a1c-9b4d-4e6f-8a2b-1c3d5e7f9a0b";

beforeEach(() => {
  calls.length = 0;
  rows = [];
  vi.unstubAllEnvs();
});

describe("sqlDichVu", () => {
  it("runs each query in its own transaction as service_role, with parameters", async () => {
    rows = [{ a: 1 }];
    const sql = sqlDichVu({ DATABASE_URL: URL });
    expect(await sql("select $1::int as a", [1])).toEqual([{ a: 1 }]);
    expect(calls).toEqual([{ text: "set local role service_role", params: undefined }, { text: "select $1::int as a", params: [1] }]);
  });
  it("refuses to start without a Postgres URL", () => {
    expect(() => sqlDichVu({})).toThrow(/not configured/);
    expect(() => sqlDichVu({ DATABASE_URL: "https://x" })).toThrow(/not configured/);
  });
});

describe("khachDichVu", () => {
  it("null when not configured, so the page still works", async () => {
    vi.stubEnv("DATABASE_URL", "");
    expect(await khachDichVu()).toBeNull();
  });
  it("reads question_key by uuid array only; junk ids never reach SQL", async () => {
    vi.stubEnv("DATABASE_URL", URL);
    rows = [{ question_id: Q, answer_key: { choice: 1 } }];
    const svc = (await khachDichVu())!;
    expect(await svc.docKhoa([Q, "1; drop table x"])).toEqual(rows);
    expect(calls[1].text).toContain("from public.question_key where question_id = any($1::uuid[])");
    expect(calls[1].params).toEqual([[Q]]);
  });
});
