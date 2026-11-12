import { describe, expect, it } from "vitest";
import {
  applyHexToOklchString,
  formatOklch,
  hexToOklch,
  oklchStringToHex,
  oklchToHex,
  parseOklch,
} from "@/lib/theme/color-utils.ts";

const HEX_COLOR_PATTERN = /^#[\da-f]{6}$/u;

describe("parseOklch", () => {
  it("parses lightness, chroma and hue", () => {
    expect(parseOklch("oklch(0.5 0.1 180)")).toEqual({
      alpha: undefined,
      chroma: 0.1,
      hue: 180,
      lightness: 0.5,
    });
  });

  it("parses decimal alpha and percentage alpha", () => {
    expect(parseOklch("oklch(0.5 0.1 180 / 0.25)")?.alpha).toBe(0.25);
    expect(parseOklch("oklch(0.5 0.1 180 / 40%)")?.alpha).toBe(0.4);
  });

  it("trims whitespace and rejects unsupported strings", () => {
    expect(parseOklch("  oklch(1 0 0)  ")?.lightness).toBe(1);
    expect(parseOklch("rgb(1 2 3)")).toBeNull();
    expect(parseOklch("")).toBeNull();
  });
});

describe("formatOklch", () => {
  it("rounds components to four decimals", () => {
    expect(
      formatOklch({ chroma: 0.123_456_7, hue: 12.345_678, lightness: 0.5 })
    ).toBe("oklch(0.5 0.1235 12.3457)");
  });

  it("renders alpha as a percentage", () => {
    expect(
      formatOklch({
        alpha: 0.1234,
        chroma: 0.1,
        hue: 180,
        lightness: 0.5,
      })
    ).toBe("oklch(0.5 0.1 180 / 12%)");
  });
});

describe("oklchToHex", () => {
  it("converts white and black", () => {
    expect(oklchToHex({ chroma: 0, hue: 0, lightness: 1 })).toBe("#ffffff");
    expect(oklchToHex({ chroma: 0, hue: 0, lightness: 0 })).toBe("#000000");
  });

  it("converts a saturated color and clamps out-of-gamut values", () => {
    expect(
      oklchToHex({ chroma: 0.257_683, hue: 29.2339, lightness: 0.627_955 })
    ).toBe("#ff0000");
    expect(oklchToHex({ chroma: 0.5, hue: 30, lightness: 0.5 })).toMatch(
      HEX_COLOR_PATTERN
    );
  });
});

describe("hexToOklch", () => {
  it("converts a six-digit hex color", () => {
    const color = hexToOklch("#ff0000");
    expect(color.lightness).toBeCloseTo(0.627_955, 4);
    expect(color.chroma).toBeCloseTo(0.257_683, 4);
    expect(color.hue).toBeCloseTo(29.2339, 2);
  });

  it("expands three-digit hex colors", () => {
    expect(hexToOklch("#fff")).toEqual(hexToOklch("#ffffff"));
  });

  it("falls back to black for invalid input", () => {
    expect(hexToOklch("not-a-color")).toEqual({
      chroma: 0,
      hue: 0,
      lightness: 0,
    });
    expect(hexToOklch("#ff00")).toEqual({ chroma: 0, hue: 0, lightness: 0 });
  });
});

describe("applyHexToOklchString", () => {
  it("keeps the existing alpha channel", () => {
    expect(applyHexToOklchString("#000000", "oklch(0.5 0.1 180 / 50%)")).toBe(
      "oklch(0 0 0 / 50%)"
    );
  });

  it("omits alpha when the existing value has none or is invalid", () => {
    expect(applyHexToOklchString("#000000", "oklch(0.5 0.1 180)")).toBe(
      "oklch(0 0 0)"
    );
    expect(applyHexToOklchString("#000000", "nope")).toBe("oklch(0 0 0)");
  });
});

describe("oklchStringToHex", () => {
  it("converts a valid oklch string", () => {
    expect(oklchStringToHex("oklch(1 0 0)")).toBe("#ffffff");
  });

  it("falls back to black for unparsable input", () => {
    expect(oklchStringToHex("red")).toBe("#000000");
  });
});
