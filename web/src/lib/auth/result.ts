/** Contract of every Server Action (same shape as the kiosk: `{ok, data, errors}`). The message for a code lives in messages `errors.<code>`. */
export type ActionError = { code: string; params?: Record<string, string | number> };
export type ActionResult<T = null> =
  | { ok: true; data: T; errors: [] }
  | { ok: false; data: null; errors: ActionError[] };

export const ok = <T>(data: T): ActionResult<T> => ({ ok: true, data, errors: [] });

export const fail = (code: string, params?: ActionError["params"]): ActionResult<never> => ({
  ok: false,
  data: null,
  errors: [params ? { code, params } : { code }],
});
