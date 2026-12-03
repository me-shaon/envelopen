import { CheckIcon, CopyIcon, PaletteIcon, RotateCcwIcon, XIcon } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import {
  BACKGROUND_PRESETS,
  COLOR_TOKENS,
  type ColorToken,
  CUSTOM_FONT_ID,
  currentThemeName,
  EMPTY_TWEAKS,
  FONT_OPTIONS,
  getTweaks,
  setTweaks,
  subscribeTweaks,
  tweaksToCss,
} from "@/lib/ui-tweaks";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { NativeSelect } from "./ui/native-select";

const TOKEN_LABELS: Record<ColorToken, string> = {
  background: "Page",
  sidebar: "Sidebar",
  card: "Cards",
};

/** The value in styles.css, read while no override is set for the token. */
function stylesheetColor(token: ColorToken): string {
  const style = document.documentElement.style;
  const override = style.getPropertyValue(`--${token}`);
  style.removeProperty(`--${token}`);
  const value = getComputedStyle(document.documentElement).getPropertyValue(`--${token}`).trim();
  if (override) style.setProperty(`--${token}`, override);
  return value.toLowerCase();
}

/** A floating design tool to try text fonts and background colors. See lib/ui-tweaks.ts. */
export function UiTweaksPanel() {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const tweaks = useSyncExternalStore(subscribeTweaks, getTweaks);
  const theme = useSyncExternalStore(subscribeTweaks, currentThemeName);
  const colors = tweaks[theme];

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1500);
    return () => window.clearTimeout(timer);
  }, [copied]);

  if (!open) {
    return (
      <Button
        variant="outline"
        size="icon"
        onClick={() => setOpen(true)}
        aria-label="Open UI tweaks"
        title="UI tweaks"
        className="fixed right-4 bottom-4 z-[60] rounded-full shadow-[var(--shadow-popover)]"
      >
        <PaletteIcon className="size-4" aria-hidden="true" />
      </Button>
    );
  }

  const activePreset = BACKGROUND_PRESETS[theme].find((preset) =>
    COLOR_TOKENS.every((token) => preset.colors[token] === colors[token]),
  );

  return (
    <section
      aria-label="UI tweaks"
      className="fixed right-4 bottom-4 z-[60] flex max-h-[calc(100dvh-2rem)] w-[288px] max-w-[calc(100vw-2rem)] flex-col overflow-y-auto rounded-xl bg-popover text-popover-foreground shadow-[var(--shadow-popover)]"
    >
      <header className="flex items-center justify-between border-b border-hairline py-2 pr-2 pl-4">
        <h2 className="m-0 text-[13px] font-medium">UI tweaks</h2>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => setOpen(false)}
          aria-label="Close UI tweaks"
        >
          <XIcon className="size-4" aria-hidden="true" />
        </Button>
      </header>

      <div className="flex flex-col gap-2 px-4 pt-3 pb-4">
        <label htmlFor="tweak-font" className="text-[12px] font-medium text-muted-foreground">
          Text font
        </label>
        <NativeSelect
          id="tweak-font"
          value={tweaks.font ?? "geist"}
          onChange={(event) =>
            setTweaks({
              ...tweaks,
              font: event.target.value === "geist" ? null : event.target.value,
            })
          }
        >
          {FONT_OPTIONS.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
          <option value={CUSTOM_FONT_ID}>Installed font…</option>
        </NativeSelect>
        {tweaks.font === CUSTOM_FONT_ID && (
          <Input
            aria-label="Installed font name"
            placeholder="For example: Helvetica Neue"
            value={tweaks.customFont}
            onChange={(event) => setTweaks({ ...tweaks, customFont: event.target.value })}
          />
        )}
      </div>

      <div className="flex flex-col gap-3 border-t border-hairline px-4 pt-3 pb-4">
        <h3 className="m-0 text-[12px] font-medium text-muted-foreground">
          Backgrounds, {theme} mode
        </h3>
        <fieldset className="m-0 flex flex-wrap gap-1.5 border-0 p-0" aria-label="Background presets">
          {BACKGROUND_PRESETS[theme].map((preset) => (
            <button
              key={preset.label}
              type="button"
              aria-pressed={preset === activePreset}
              onClick={() => setTweaks({ ...tweaks, [theme]: { ...preset.colors } })}
              className={cn(
                "rounded-full border px-2.5 py-1 text-[12px] transition-colors duration-(--duration-press)",
                preset === activePreset
                  ? "border-transparent bg-primary text-primary-foreground"
                  : "border-input bg-card hover:bg-accent",
              )}
            >
              {preset.label}
            </button>
          ))}
        </fieldset>
        {COLOR_TOKENS.map((token) => {
          const value = colors[token] ?? stylesheetColor(token);
          return (
            <div key={token} className="flex items-center gap-2">
              <label htmlFor={`tweak-${token}`} className="flex-1 text-[13px]">
                {TOKEN_LABELS[token]}
              </label>
              <span className="figure text-[12px] text-muted-foreground">{value}</span>
              <input
                id={`tweak-${token}`}
                type="color"
                value={value}
                onChange={(event) =>
                  setTweaks({ ...tweaks, [theme]: { ...colors, [token]: event.target.value } })
                }
                className="size-7 cursor-pointer rounded-md border border-input bg-card p-0.5"
              />
            </div>
          );
        })}
      </div>

      <footer className="flex gap-2 border-t border-hairline px-4 py-3">
        <Button
          variant="outline"
          size="sm"
          className="flex-1"
          onClick={() => {
            void navigator.clipboard.writeText(tweaksToCss(tweaks)).then(() => setCopied(true));
          }}
        >
          {copied ? (
            <CheckIcon className="size-3.5" aria-hidden="true" />
          ) : (
            <CopyIcon className="size-3.5" aria-hidden="true" />
          )}
          {copied ? "Copied" : "Copy CSS"}
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setTweaks(EMPTY_TWEAKS)}>
          <RotateCcwIcon className="size-3.5" aria-hidden="true" />
          Reset
        </Button>
      </footer>
    </section>
  );
}
