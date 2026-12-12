import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("posthog-node", () => ({ PostHog: vi.fn() }));

import { boTruyVan, cauHinhPostHog, locSuKien } from "@/lib/phan_tich/cau_hinh";
import { anDanhLoi, baoLoiMayChu } from "@/lib/phan_tich/loi_may_chu";

const KHOA = "phc_" + "a".repeat(43);

describe("C6 PostHog in the browser", () => {
  it("stays off unless both the key and the host are set and well-formed", () => {
    expect(cauHinhPostHog(undefined, "https://eu.i.posthog.com")).toBeNull();
    expect(cauHinhPostHog(KHOA, undefined)).toBeNull();
    expect(cauHinhPostHog("not-a-key", "https://eu.i.posthog.com")).toBeNull();
    expect(cauHinhPostHog(KHOA, "http://eu.i.posthog.com")).toBeNull();
    expect(cauHinhPostHog(KHOA, "https://evil.example/x?y")).toBeNull();
    expect(cauHinhPostHog(KHOA, "https://eu.i.posthog.com/")?.tuyChon.api_host).toBe("https://eu.i.posthog.com");
  });
  it("uses the most private settings: no cookies, no profiles, no replay, no autocapture, masked text", () => {
    const t = cauHinhPostHog(KHOA, "https://eu.i.posthog.com", "preview")!.tuyChon;
    expect(t).toMatchObject({
      cookieless_mode: "always", persistence: "memory", disable_persistence: true, person_profiles: "never",
      autocapture: false, disable_session_recording: true, mask_all_text: true, mask_all_element_attributes: true,
      disable_surveys: true, advanced_disable_flags: true, save_referrer: false, capture_pageview: "history_change",
    });
    const reg = vi.fn();
    (t.loaded as (p: { register: typeof reg }) => void)({ register: reg });
    expect(reg).toHaveBeenCalledWith({ environment: "preview" });
  });
  it("labels an unknown environment as development", () => {
    const reg = vi.fn();
    (cauHinhPostHog(KHOA, "https://eu.i.posthog.com", "Prod!!")!.tuyChon.loaded as (p: { register: typeof reg }) => void)({ register: reg });
    expect(reg).toHaveBeenCalledWith({ environment: "development" });
  });
  it("strips query strings, fragments, referrers, UTM tags and error messages before sending", () => {
    expect(boTruyVan("https://x.vn/vi/s/abc?code=123#t")).toBe("https://x.vn/vi/s/abc");
    expect(boTruyVan(5)).toBe(5);
    const ra = locSuKien({
      event: "$exception",
      properties: {
        $current_url: "https://x.vn/vi/a?invite=SECRET", $referrer: "https://mail.example/?q=hs", $referring_domain: "mail.example",
        utm_source: "zalo", $initial_utm_source: "zalo", $el_text: "Nguyễn Văn A",
        $exception_list: [{ type: "TypeError", value: "cannot read hs Nguyễn Văn A" }], $exception_message: "x",
      },
    })!;
    expect(ra.properties).toEqual({
      $current_url: "https://x.vn/vi/a", $referrer: "https://mail.example/",
      $exception_list: [{ type: "TypeError", value: "" }],
    });
    expect(locSuKien(null)).toBeNull();
  });
});

describe("C6 PostHog on the server", () => {
  it("keeps only the error name and stack frames", () => {
    const loi = new RangeError("học sinh Nguyễn Văn A");
    const e = anDanhLoi(loi);
    expect(e.name).toBe("RangeError");
    expect(e.message).toBe("");
    expect(e.stack).not.toContain("Nguyễn");
    expect(e.stack!.split("\n")[0]).toBe("RangeError");
    expect(anDanhLoi("chuỗi").name).toBe("Error");
  });
  it("sends a profile-less event with the route but not the query string or message", async () => {
    const gui = vi.fn().mockResolvedValue(undefined);
    await baoLoiMayChu(
      Object.assign(new Error("bí mật"), { digest: "123" }),
      { path: "/vi/t/a/hoc-ky?ma=1", method: "POST" },
      { routerKind: "App Router", routePath: "/[locale]/t/[org]/hoc-ky", routeType: "action" },
      { VERCEL_ENV: "production" },
      () => ({ captureExceptionImmediate: gui }),
    );
    const [e, o] = gui.mock.calls[0];
    expect((e as Error).message).toBe("");
    expect(o.distinctId).toBe("may-chu");
    expect(o.properties).toMatchObject({
      $process_person_profile: false, environment: "production", path: "/vi/t/a/hoc-ky", method: "POST",
      route: "/[locale]/t/[org]/hoc-ky", route_type: "action", digest: "123",
    });
  });
  it("does nothing when unconfigured and never throws when sending fails", async () => {
    await expect(baoLoiMayChu(new Error("x"), {}, {}, {})).resolves.toBeUndefined();
    const hong = () => ({ captureExceptionImmediate: vi.fn().mockRejectedValue(new Error("mạng")) });
    await expect(baoLoiMayChu(new Error("x"), {}, {}, {}, hong)).resolves.toBeUndefined();
  });
});
