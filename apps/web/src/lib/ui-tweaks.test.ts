import { describe, expect, it } from "vitest";
import { EMPTY_TWEAKS, fontStack, parseTweaks, tweaksToCss } from "./ui-tweaks";

describe("parseTweaks", () => {
  it("returns the defaults for missing or broken data", () => {
    expect(parseTweaks(null)).toEqual(EMPTY_TWEAKS);
    expect(parseTweaks("{not json")).toEqual(EMPTY_TWEAKS);
    expect(parseTweaks("42")).toEqual(EMPTY_TWEAKS);
  });

  it("keeps known fonts and six-digit hex colors only", () => {
    const tweaks = parseTweaks(
      JSON.stringify({
        font: "unknown",
        light: { background: "#ABCDEF", sidebar: "red", card: "#fff" },
        dark: { card: "#101010", other: "#000000" },
      }),
    );
    expect(tweaks.font).toBeNull();
    expect(tweaks.light).toEqual({ background: "#abcdef" });
    expect(tweaks.dark).toEqual({ card: "#101010" });
  });
});

describe("fontStack", () => {
  it("returns null for the default font", () => {
    expect(fontStack(EMPTY_TWEAKS)).toBeNull();
  });

  it("quotes an installed font and removes characters that end the declaration", () => {
    const stack = fontStack({ ...EMPTY_TWEAKS, font: "custom", customFont: 'Avenir";} x' });
    expect(stack).toBe('"Avenir x", system-ui, sans-serif');
  });
});

describe("tweaksToCss", () => {
  it("writes the font and light colors under :root and the dark colors under .dark", () => {
    const css = tweaksToCss({
      font: "inter",
      customFont: "",
      light: { background: "#fbfaf7" },
      dark: { sidebar: "#14171c" },
    });
    expect(css).toBe(
      ':root {\n  --font-sans: "Inter Variable", system-ui, sans-serif;\n  --background: #fbfaf7;\n}\n\n.dark {\n  --sidebar: #14171c;\n}',
    );
  });
});
