import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import DemoClient from "../src/components/demo/DemoClient";
import en from "../messages/en.json";
import vi from "../messages/vi.json";

const ve = (locale: "vi" | "en", m: unknown) =>
  renderToStaticMarkup(createElement(NextIntlClientProvider, { locale, messages: m as never } as never, createElement(DemoClient)));

describe("UI9: an empty score box in the demo says what empty means", () => {
  it("score boxes show a visible 'no test' placeholder and the hint explains it", () => {
    const h = ve("vi", vi);
    expect(h).toContain(`placeholder="${vi.demo.edit.scoreEmpty}"`);
    expect(vi.demo.edit.hint).toContain(vi.demo.edit.scoreEmpty);
    expect(ve("en", en)).toContain(`placeholder="${en.demo.edit.scoreEmpty}"`);
  });
});
