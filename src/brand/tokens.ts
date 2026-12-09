import { Easing } from "remotion";
import "@fontsource/bricolage-grotesque/600.css";
import "@fontsource/bricolage-grotesque/700.css";
import "@fontsource/bricolage-grotesque/800.css";
import "@fontsource/dm-sans/400.css";
import "@fontsource/dm-sans/500.css";
import "@fontsource/dm-sans/700.css";
import "@fontsource/fira-code/400.css";
import "@fontsource/fira-code/500.css";
import "@fontsource/fira-code/600.css";
import designJson from "../../brand/design.json";

export const BRAND = {
  background: designJson.background,
  text: designJson.text,
  accent: designJson.accent,
  accent2: designJson.accent_2,
  captionSize: designJson.caption_size,
  captionPosition: designJson.caption_position,
  maxHoldSec: designJson.max_hold,
  fonts: {
    title: `"${designJson.font_title}", system-ui, sans-serif`,
    body: `"${designJson.font_body}", system-ui, sans-serif`,
    mono: `"${designJson.font_mono}", ui-monospace, monospace`,
  },
} as const;

export const EASE = {
  land: Easing.bezier(0.22, 1, 0.36, 1),
  snap: Easing.bezier(0.16, 1, 0.3, 1),
  exit: Easing.bezier(0.4, 0, 1, 1),
} as const;

export const SPRING = {
  crisp: { damping: 24, stiffness: 260, mass: 0.9 },
  heavy: { damping: 28, stiffness: 180, mass: 1.2 },
} as const;

/** Safe bottom inset keeping captions above the bottom 30% YouTube player zone. */
export const SAFE_CAPTION_BOTTOM_PCT = 31;
