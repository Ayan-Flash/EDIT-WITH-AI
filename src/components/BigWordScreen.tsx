import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { BRAND, EASE, SPRING } from "../brand/tokens";

export interface BigWordScreenProps {
  kicker?: string;
  lines: string[];
  highlightWord: string;
}

/** High-contrast editorial headline with a single Hyper Violet focal word. */
export const BigWordScreen: React.FC<BigWordScreenProps> = ({
  kicker,
  lines,
  highlightWord,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({ frame, fps, config: SPRING.crisp });
  const tracking = interpolate(frame, [0, 12], [0.06, -0.025], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE.land,
  });

  const renderLine = (line: string, idx: number) => {
    const parts = line.split(new RegExp(`(${highlightWord})`, "gi"));
    return (
      <div
        key={idx}
        style={{
          fontFamily: BRAND.fonts.title,
          fontWeight: 800,
          fontSize: 96,
          lineHeight: 1.04,
          letterSpacing: `${tracking}em`,
          color: BRAND.text,
          textAlign: "center",
          transform: `translateY(${(1 - enter) * (18 + idx * 10)}px)`,
          opacity: frame < 2 ? 0 : 1,
        }}
      >
        {parts.map((part, pIdx) => {
          const isMatch = part.toLowerCase() === highlightWord.toLowerCase();
          return (
            <span
              key={pIdx}
              style={{
                color: isMatch ? BRAND.accent : BRAND.text,
              }}
            >
              {part}
            </span>
          );
        })}
      </div>
    );
  };

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "0 120px 180px",
        gap: 18,
      }}
    >
      {kicker && (
        <div
          style={{
            fontFamily: BRAND.fonts.mono,
            fontSize: 22,
            fontWeight: 600,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            color: BRAND.accent,
            border: `2px solid ${BRAND.accent}33`,
            backgroundColor: `${BRAND.accent}10`,
            padding: "8px 18px",
            borderRadius: 999,
          }}
        >
          {kicker}
        </div>
      )}
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {lines.map(renderLine)}
      </div>
    </div>
  );
};
