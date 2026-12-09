import React from "react";
import { AbsoluteFill } from "remotion";
import { BRAND } from "../brand/tokens";

export interface BrandCanvasProps {
  children: React.ReactNode;
  showGrid?: boolean;
}

/** Warm Chalk Paper canvas with optional architectural dot grain. */
export const BrandCanvas: React.FC<BrandCanvasProps> = ({
  children,
  showGrid = true,
}) => {
  return (
    <AbsoluteFill
      style={{
        backgroundColor: BRAND.background,
        color: BRAND.text,
        fontFamily: BRAND.fonts.body,
        overflow: "hidden",
      }}
    >
      {showGrid && (
        <AbsoluteFill
          style={{
            backgroundImage: `radial-gradient(${BRAND.text}14 1.25px, transparent 1.25px)`,
            backgroundSize: "28px 28px",
            pointerEvents: "none",
          }}
        />
      )}
      {children}
    </AbsoluteFill>
  );
};
