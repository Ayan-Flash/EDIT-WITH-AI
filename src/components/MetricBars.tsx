import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { BRAND, EASE } from "../brand/tokens";

export interface BarDatum {
  label: string;
  value: number;
  unit?: string;
  series?: "primary" | "secondary";
}

export interface MetricBarsProps {
  heading: string;
  items: BarDatum[];
  maxValue?: number;
}

/** Comparative horizontal bar chart using only #6D28D9 and #0D9488 on Warm Chalk. */
export const MetricBars: React.FC<MetricBarsProps> = ({
  heading,
  items,
  maxValue,
}) => {
  const frame = useCurrentFrame();
  const ceiling = maxValue ?? Math.max(...items.map((d) => d.value), 1);

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: "80px 160px 260px",
        gap: 36,
      }}
    >
      <div
        style={{
          fontFamily: BRAND.fonts.title,
          fontWeight: 800,
          fontSize: 56,
          color: BRAND.text,
          letterSpacing: "-0.02em",
        }}
      >
        {heading}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
        {items.map((item, idx) => {
          const delay = idx * 5;
          const progress = interpolate(frame - delay, [0, 18], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE.land,
          });
          const pct = Math.max(4, (item.value / ceiling) * 100 * progress);
          const decimals = Number.isInteger(item.value) ? 0 : 2;
          const displayVal = (item.value * progress).toFixed(decimals);
          const color =
            item.series === "secondary" ? BRAND.accent2 : BRAND.accent;

          return (
            <div
              key={item.label}
              style={{ display: "flex", flexDirection: "column", gap: 10 }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontFamily: BRAND.fonts.body,
                  fontSize: 30,
                  fontWeight: 700,
                  color: BRAND.text,
                }}
              >
                <span>{item.label}</span>
                <span style={{ fontFamily: BRAND.fonts.mono, color }}>
                  {displayVal}
                  {item.unit ?? ""}
                </span>
              </div>
              <div
                style={{
                  width: "100%",
                  height: 30,
                  borderRadius: 10,
                  backgroundColor: `${BRAND.text}14`,
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: `${pct}%`,
                    height: "100%",
                    borderRadius: 10,
                    backgroundColor: color,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
