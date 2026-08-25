import { describe, expect, it } from "vitest";
import { showScaffoldPinyin, pinyinToggleable } from "./scaffold";

describe("showScaffoldPinyin (§7)", () => {
  it("always mode shows scaffolding pinyin", () => {
    expect(showScaffoldPinyin("always")).toBe(true);
    expect(showScaffoldPinyin("always", false)).toBe(true);
  });

  it("never mode removes scaffolding pinyin", () => {
    expect(showScaffoldPinyin("never")).toBe(false);
    expect(showScaffoldPinyin("never", true)).toBe(false);
  });

  it("on_request hides until revealed, then shows", () => {
    expect(showScaffoldPinyin("on_request", false)).toBe(false);
    expect(showScaffoldPinyin("on_request", true)).toBe(true);
  });
});

describe("pinyinToggleable", () => {
  it("only on_request offers a reveal toggle", () => {
    expect(pinyinToggleable("on_request")).toBe(true);
    expect(pinyinToggleable("always")).toBe(false);
    expect(pinyinToggleable("never")).toBe(false);
  });
});
