import { readStorage, writeStorage } from "./storage";

// UI tweaks: a design tool to try other text fonts and background colors on the live
// app. The overrides are inline custom properties on <html>, so they win over the
// tokens in styles.css. They are stored per browser and never reach the server.
//
// The tool shows in the dev server. In a build, open any page with ?tweaks to turn it
// on for this browser, and with ?tweaks=off to turn it off again.

export type ThemeName = "light" | "dark";

export const COLOR_TOKENS = ["background", "sidebar", "card"] as const;
export type ColorToken = (typeof COLOR_TOKENS)[number];
export type ColorOverrides = Partial<Record<ColorToken, string>>;

export interface Tweaks {
  /** A FONT_OPTIONS id. Null keeps the font in styles.css. */
  font: string | null;
  /** The family name for the "custom" font, which must be installed on this computer. */
  customFont: string;
  light: ColorOverrides;
  dark: ColorOverrides;
}

export interface FontOption {
  id: string;
  label: string;
  stack: string;
  /** Loads the font files. The bundled fonts load only when someone picks them. */
  load?: () => Promise<unknown>;
}

export const FONT_OPTIONS: FontOption[] = [
  { id: "geist", label: "Geist", stack: '"Geist Variable", system-ui, sans-serif' },
  {
    id: "inter",
    label: "Inter",
    stack: '"Inter Variable", system-ui, sans-serif',
    load: () => import("@fontsource-variable/inter"),
  },
  {
    id: "dm-sans",
    label: "DM Sans",
    stack: '"DM Sans Variable", system-ui, sans-serif',
    load: () => import("@fontsource-variable/dm-sans"),
  },
  {
    id: "manrope",
    label: "Manrope",
    stack: '"Manrope Variable", system-ui, sans-serif',
    load: () => import("@fontsource-variable/manrope"),
  },
  {
    id: "instrument-sans",
    label: "Instrument Sans",
    stack: '"Instrument Sans Variable", system-ui, sans-serif',
    load: () => import("@fontsource-variable/instrument-sans"),
  },
  {
    id: "ibm-plex-sans",
    label: "IBM Plex Sans",
    stack: '"IBM Plex Sans Variable", system-ui, sans-serif',
    load: () => import("@fontsource-variable/ibm-plex-sans"),
  },
  {
    id: "source-serif-4",
    label: "Source Serif 4",
    stack: '"Source Serif 4 Variable", Georgia, serif',
    load: () => import("@fontsource-variable/source-serif-4"),
  },
  { id: "system", label: "System UI", stack: "system-ui, -apple-system, sans-serif" },
];

export const CUSTOM_FONT_ID = "custom";

export interface BackgroundPreset {
  label: string;
  /** Empty means the colors in styles.css. */
  colors: ColorOverrides;
}

export const BACKGROUND_PRESETS: Record<ThemeName, BackgroundPreset[]> = {
  light: [
    { label: "Calm", colors: {} },
    { label: "Paper", colors: { background: "#fbfaf7", sidebar: "#f3f1ec", card: "#ffffff" } },
    { label: "Slate", colors: { background: "#f8fafc", sidebar: "#f1f5f9", card: "#ffffff" } },
    { label: "Gray", colors: { background: "#fafafa", sidebar: "#f4f4f5", card: "#ffffff" } },
  ],
  dark: [
    { label: "Calm", colors: {} },
    { label: "Ink", colors: { background: "#0f1115", sidebar: "#14171c", card: "#181b21" } },
    { label: "Graphite", colors: { background: "#18181b", sidebar: "#1c1c1f", card: "#232326" } },
    { label: "Umber", colors: { background: "#1a1714", sidebar: "#1f1b17", card: "#24201b" } },
  ],
};

export const EMPTY_TWEAKS: Tweaks = { font: null, customFont: "", light: {}, dark: {} };

const STORAGE_KEY = "envelopen.tweaks";
const ENABLED_KEY = "envelopen.tweaks.enabled";
const HEX_COLOR = /^#[0-9a-f]{6}$/i;

function parseColors(value: unknown): ColorOverrides {
  const colors: ColorOverrides = {};
  if (typeof value !== "object" || value === null) return colors;
  for (const token of COLOR_TOKENS) {
    const color = (value as Record<string, unknown>)[token];
    if (typeof color === "string" && HEX_COLOR.test(color)) colors[token] = color.toLowerCase();
  }
  return colors;
}

/** Reads stored tweaks. Anything that is not valid falls back to the default. */
export function parseTweaks(raw: string | null): Tweaks {
  if (!raw) return EMPTY_TWEAKS;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return EMPTY_TWEAKS;
  }
  if (typeof data !== "object" || data === null) return EMPTY_TWEAKS;
  const record = data as Record<string, unknown>;
  const font =
    typeof record.font === "string" &&
    (record.font === CUSTOM_FONT_ID || FONT_OPTIONS.some((option) => option.id === record.font))
      ? record.font
      : null;
  const customFont = typeof record.customFont === "string" ? record.customFont : "";
  return { font, customFont, light: parseColors(record.light), dark: parseColors(record.dark) };
}

/** The font-family value for the chosen font, or null to keep the font in styles.css. */
export function fontStack(tweaks: Tweaks): string | null {
  if (tweaks.font === CUSTOM_FONT_ID) {
    const name = tweaks.customFont.replace(/["\\;{}]/g, "").trim();
    return name ? `"${name}", system-ui, sans-serif` : null;
  }
  return FONT_OPTIONS.find((option) => option.id === tweaks.font)?.stack ?? null;
}

/** The overrides as CSS, to paste into styles.css when a choice is final. */
export function tweaksToCss(tweaks: Tweaks): string {
  const blocks: string[] = [];
  const font = fontStack(tweaks);
  const light = [
    ...(font ? [`  --font-sans: ${font};`] : []),
    ...COLOR_TOKENS.filter((token) => tweaks.light[token]).map(
      (token) => `  --${token}: ${tweaks.light[token]};`,
    ),
  ];
  if (light.length > 0) blocks.push(`:root {\n${light.join("\n")}\n}`);
  const dark = COLOR_TOKENS.filter((token) => tweaks.dark[token]).map(
    (token) => `  --${token}: ${tweaks.dark[token]};`,
  );
  if (dark.length > 0) blocks.push(`.dark {\n${dark.join("\n")}\n}`);
  return blocks.length > 0
    ? blocks.join("\n\n")
    : "/* No tweaks. The tokens in styles.css apply. */";
}

export function tweaksEnabled(): boolean {
  const param = new URLSearchParams(window.location.search).get("tweaks");
  if (param !== null) writeStorage(ENABLED_KEY, param === "off" || param === "0" ? null : "1");
  return import.meta.env.DEV || readStorage(ENABLED_KEY) === "1";
}

export function currentThemeName(): ThemeName {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

let tweaks: Tweaks = EMPTY_TWEAKS;
const listeners = new Set<() => void>();

function apply() {
  const style = document.documentElement.style;
  const font = fontStack(tweaks);
  if (font) style.setProperty("--font-sans", font);
  else style.removeProperty("--font-sans");
  void FONT_OPTIONS.find((option) => option.id === tweaks.font)?.load?.();

  const colors = tweaks[currentThemeName()];
  for (const token of COLOR_TOKENS) {
    const color = colors[token];
    if (color) style.setProperty(`--${token}`, color);
    else style.removeProperty(`--${token}`);
  }
}

/** Applies the stored tweaks, and again each time the light or dark mode changes. */
export function initTweaks(): void {
  tweaks = parseTweaks(readStorage(STORAGE_KEY));
  apply();
  new MutationObserver(() => {
    apply();
    for (const listener of listeners) listener();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
}

export function getTweaks(): Tweaks {
  return tweaks;
}

export function setTweaks(next: Tweaks): void {
  tweaks = next;
  const empty =
    next.font === null && Object.keys(next.light).length + Object.keys(next.dark).length === 0;
  writeStorage(STORAGE_KEY, empty ? null : JSON.stringify(next));
  apply();
  for (const listener of listeners) listener();
}

export function subscribeTweaks(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
