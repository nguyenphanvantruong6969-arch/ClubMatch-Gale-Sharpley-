import { describe, expect, it } from "vitest";
import vi from "../messages/vi.json";
import en from "../messages/en.json";

type Doc = { lede: string; credit: string; sections: { title: string; body: string }[] };
const docs: [string, Doc][] = [
  ["vi privacy", vi.privacy as Doc], ["en privacy", en.privacy as Doc],
  ["vi terms", vi.terms as Doc], ["en terms", en.terms as Doc],
];
const text = (d: Doc) => JSON.stringify(d);

describe("PX4: điều khoản và quyền riêng tư", () => {
  it.each(docs)("%s có dòng ghi nguồn CC BY 4.0 và liên kết basecamp/policies", (_n, d) => {
    expect(d.credit).toContain("github.com/basecamp/policies");
    expect(d.credit).toContain("CC BY 4.0");
  });
  it.each(docs)("%s giữ chỗ trống cho đơn vị vận hành, email, địa chỉ", (_n, d) => {
    const s = text(d);
    expect(s).toMatch(/\[(TÊN ĐƠN VỊ VẬN HÀNH|OPERATOR NAME)\]/);
    expect(s).toMatch(/\[(EMAIL LIÊN HỆ|CONTACT EMAIL)\]/);
    expect(s).toMatch(/\[(ĐỊA CHỈ|ADDRESS)\]/);
  });
  it.each(docs)("%s nói rõ là bản nháp, không tự nhận luật sư duyệt", (_n, d) => {
    const s = text(d).toLowerCase();
    expect(s).toMatch(/chưa được luật sư rà soát|not yet reviewed by a lawyer/);
    expect(s).not.toMatch(/đã được luật sư (duyệt|rà soát)|lawyer-approved|approved by (a )?lawyer/);
  });
  it.each([["vi", vi.privacy], ["en", en.privacy]] as [string, Doc][])("%s privacy: không còn câu sai về bên thứ ba, có PostHog và đồng ý", (_n, d) => {
    const s = text(d);
    expect(s).not.toMatch(/không có công cụ theo dõi bên thứ ba|no third-party trackers/);
    expect(s).toContain("PostHog");
    for (const x of ["Neon", "Vercel", "Brevo", "Cloudflare Turnstile", "Singapore"]) expect(s).toContain(x);
    expect(s).toMatch(/sau khi bạn đồng ý|only after you agree/);
  });
  it("privacy chỉ dẫn các điều đã xác minh của Luật 91/2025/QH15", () => {
    const OK = new Set([2, 3, 4, 9, 10, 11, 14, 20, 23, 24]);
    for (const d of [vi.privacy, en.privacy] as Doc[]) {
      for (const m of text(d).matchAll(/Điều (\d+)|Article (\d+)/g)) expect(OK.has(Number(m[1] ?? m[2]))).toBe(true);
      expect(text(d)).toContain("91/2025/QH15");
    }
  });
  it("hai ngôn ngữ cùng số mục", () => {
    expect(vi.privacy.sections.length).toBe(en.privacy.sections.length);
    expect(vi.terms.sections.length).toBe(en.terms.sections.length);
  });
});
