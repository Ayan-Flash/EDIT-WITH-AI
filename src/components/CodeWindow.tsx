import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { BRAND, EASE, SPRING } from "../brand/tokens";

export interface CodeLine {
  text: string;
  kind?: "normal" | "accent" | "add";
}

export interface CodeWindowProps {
  title: string;
  lines: CodeLine[];
  framesPerLine?: number;
}

/** Framed Fira Code editor/CLI card with sequential line reveal and diff accents. */
export const CodeWindow: React.FC<CodeWindowProps> = ({
  title,
  lines,
  framesPerLine = 8,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const cardEnter = spring({ frame, fps, config: SPRING.heavy });
  const scale = interpolate(cardEnter, [0, 1], [0.96, 1], {
    easing: EASE.land,
  });

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "70px 120px 260px",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 1220,
          backgroundColor: BRAND.text,
          color: "#F4F2EC",
          borderRadius: 20,
          border: `2px solid ${BRAND.text}`,
          boxShadow: "0 24px 60px rgba(30, 25, 46, 0.16)",
          overflow: "hidden",
          transform: `scale(${scale}) translateY(${(1 - cardEnter) * 24}px)`,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "16px 24px",
            borderBottom: "1px solid rgba(244, 242, 236, 0.14)",
            backgroundColor: "rgba(255, 255, 255, 0.04)",
          }}
        >
          <div style={{ display: "flex", gap: 10 }}>
            <span
              style={{
                width: 13,
                height: 13,
                borderRadius: 999,
                backgroundColor: "#EF4444",
              }}
            />
            <span
              style={{
                width: 13,
                height: 13,
                borderRadius: 999,
                backgroundColor: "#F59E0B",
              }}
            />
            <span
              style={{
                width: 13,
                height: 13,
                borderRadius: 999,
                backgroundColor: BRAND.accent2,
              }}
            />
          </div>
          <span
            style={{
              fontFamily: BRAND.fonts.mono,
              fontSize: 20,
              color: "rgba(244, 242, 236, 0.78)",
            }}
          >
            {title}
          </span>
          <span style={{ width: 54 }} />
        </div>

        <div
          style={{
            padding: "28px 34px",
            display: "flex",
            flexDirection: "column",
            gap: 12,
            fontFamily: BRAND.fonts.mono,
            fontSize: 27,
            lineHeight: 1.45,
          }}
        >
          {lines.map((line, i) => {
            const startFrame = 4 + i * framesPerLine;
            const visible = frame >= startFrame;
            if (!visible) return null;

            const isAccent = line.kind === "accent";
            const isAdd = line.kind === "add";

            return (
              <div
                key={i}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 20,
                  padding: "6px 14px",
                  borderRadius: 10,
                  backgroundColor: isAccent
                    ? "rgba(109, 40, 217, 0.28)"
                    : isAdd
                      ? "rgba(13, 148, 136, 0.22)"
                      : "transparent",
                  borderLeft: isAccent
                    ? `4px solid ${BRAND.accent}`
                    : isAdd
                      ? `4px solid ${BRAND.accent2}`
                      : "4px solid transparent",
                }}
              >
                <span
                  style={{
                    minWidth: 32,
                    color: "rgba(244, 242, 236, 0.35)",
                    userSelect: "none",
                  }}
                >
                  {i + 1}
                </span>
                <span style={{ color: "#F4F2EC" }}>{line.text}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
