import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { BRAND, EASE, SPRING } from "../../brand/tokens";

/**
 * Damped oscillation helper adapted from video-shotcraft/assets/lib/helpers/motion.ts.
 */
export const dampedSettle = (t: number, freq: number, damping: number): number =>
  t <= 0 ? 0 : Math.exp(-damping * t) * Math.sin(2 * Math.PI * freq * t);

/**
 * Word-staggered kinetic headline fly-in (minimal editorial spin-free variant).
 */
export const StaggerHeadline: React.FC<{
  words: Array<{ text: string; accent?: boolean; teal?: boolean }>;
  startFrame?: number;
  stepFrames?: number;
  fontSize?: number;
}> = ({ words, startFrame = 0, stepFrames = 4, fontSize = 86 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <div
      style={{
        fontFamily: BRAND.fonts.title,
        fontWeight: 800,
        fontSize,
        lineHeight: 1.04,
        letterSpacing: "-0.03em",
        textAlign: "center",
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        gap: "8px 18px",
      }}
    >
      {words.map((item, idx) => {
        const local = Math.max(0, frame - (startFrame + idx * stepFrames));
        const p = spring({ frame: local, fps, config: SPRING.crisp });
        const y = (1 - p) * 34;
        const opacity = interpolate(local, [0, 5], [0, 1], { extrapolateRight: "clamp" });
        const color = item.accent ? BRAND.accent : item.teal ? BRAND.accent2 : BRAND.text;
        return (
          <span
            key={`${item.text}-${idx}`}
            style={{
              display: "inline-block",
              color,
              transform: `translateY(${y}px) scale(${0.92 + 0.08 * p})`,
              opacity,
            }}
          >
            {item.text}
          </span>
        );
      })}
    </div>
  );
};

/**
 * Rolling monospaced timer inspired by video-shotcraft DigitRoll.
 */
export const TimerRoll: React.FC<{
  fromValue: number;
  toValue: number;
  startFrame: number;
  durationFrames: number;
  decimals?: number;
  suffix?: string;
  color?: string;
  fontSize?: number;
}> = ({
  fromValue,
  toValue,
  startFrame,
  durationFrames,
  decimals = 2,
  suffix = "s",
  color = BRAND.accent2,
  fontSize = 54,
}) => {
  const frame = useCurrentFrame();
  const raw = interpolate(frame, [startFrame, startFrame + durationFrames], [fromValue, toValue], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE.land,
  });
  return (
    <span
      style={{
        fontFamily: BRAND.fonts.mono,
        fontWeight: 700,
        fontSize,
        color,
        fontVariantNumeric: "tabular-nums",
      }}
    >
      {raw.toFixed(decimals)}
      {suffix}
    </span>
  );
};

/** Animated crisp SVG cursor for UI interaction beats. */
export const PointerCursor: React.FC<{
  x: number;
  y: number;
  pressed?: boolean;
}> = ({ x, y, pressed = false }) => {
  const scale = pressed ? 0.84 : 1;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        transform: `translate(-4px, -4px) scale(${scale})`,
        transformOrigin: "4px 4px",
        pointerEvents: "none",
        filter: "drop-shadow(0 6px 12px rgba(30, 25, 46, 0.25))",
        zIndex: 30,
      }}
    >
      <svg width="38" height="44" viewBox="0 0 24 28" fill="none">
        <path
          d="M3 2L20 14.5L12.2 15.8L16 24L12.8 25.5L9 17.3L3.5 21.5L3 2Z"
          fill="#FFFFFF"
          stroke={BRAND.text}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};
