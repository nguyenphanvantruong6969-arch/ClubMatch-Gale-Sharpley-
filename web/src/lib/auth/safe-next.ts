const MAX_LEN = 512;

/**
 * Returns `raw` only when it is a same-origin path (`/x`, `/x?y=1#z`); otherwise `fallback`.
 * Blocks: absolute URLs, scheme-relative `//host`, `/\host`, backslashes, control characters, encoded variants
 * (`%2f%2f`, `%5c`) and anything that does not survive one round of decoding as a plain path.
 */
export function safeNextPath(raw: string | null | undefined, fallback = "/"): string {
  if (typeof raw !== "string" || raw.length === 0 || raw.length > MAX_LEN) return fallback;
  if (!isPlainPath(raw)) return fallback;
  let decoded: string;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    return fallback;
  }
  if (!isPlainPath(decoded)) return fallback;
  // Resolve against a dummy origin: the result must stay on it.
  try {
    const u = new URL(raw, "http://same-origin.invalid");
    if (u.origin !== "http://same-origin.invalid") return fallback;
  } catch {
    return fallback;
  }
  return raw;
}

function isPlainPath(p: string): boolean {
  if (!p.startsWith("/") || p.startsWith("//")) return false;
  if (p.includes("\\")) return false;
  // No dot segments: `/a/../b` is harmless on its own but a classic filter-evasion building block.
  if (p.split(/[?#]/)[0].split("/").some((seg) => seg === ".." || seg === ".")) return false;
  if (/[\u0000-\u001f\u007f\s]/.test(p)) return false;
  return true;
}
