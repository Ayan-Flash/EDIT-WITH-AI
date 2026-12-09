import React, { useMemo } from "react";
import { createTikTokStyleCaptions, Caption } from "@remotion/captions";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { BRAND, SAFE_CAPTION_BOTTOM_PCT } from "../brand/tokens";

export type CaptionVariant = "highlight" | "pill";

export interface KineticCaptionProps {
  captions: Caption[];
  variant?: CaptionVariant;
  combineMs?: number;
}

/**
 * Branded caption renderer placed safely above the bottom 30% YouTube player zone.
 * - "highlight": 1-line with Hyper Violet (#6D28D9) active word highlight
 * - "pill": high-contrast #1E192E pill with crisp white DM Sans text
 */
export const KineticCaption: React.FC<KineticCaptionProps> = ({
  captions,
  variant = "highlight",
  combineMs = 1100,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentTimeMs = (frame / fps) * 1000;

  const { pages } = useMemo(
    () =>
      createTikTokStyleCaptions({
        captions,
        combineTokensWithinMilliseconds: combineMs,
      }),
    [captions, combineMs],
  );

  const activePage = pages.find(
    (page, idx) =>
      currentTimeMs >= page.startMs &&
      (idx === pages.length - 1
        ? currentTimeMs <= page.startMs + page.durationMs + 250
        : currentTimeMs < pages[idx + 1].startMs),
  );

  if (!activePage) {
    return null;
  }

  return (
    <div
      style={{
        position: "absolute",
        left: 80,
        right: 80,
        bottom: `${SAFE_CAPTION_BOTTOM_PCT}%`,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          maxWidth: 1400,
          padding: variant === "pill" ? "14px 28px" : "10px 22px",
          borderRadius: 16,
          backgroundColor:
            variant === "pill" ? BRAND.text : "rgba(244, 242, 236, 0.9)",
          border:
            variant === "pill" ? "none" : `2px solid ${BRAND.text}1A`,
          fontFamily: BRAND.fonts.body,
          fontWeight: 700,
          fontSize: BRAND.captionSize,
          lineHeight: 1.2,
          textAlign: "center",
          whiteSpace: "pre-wrap",
        }}
      >
        {activePage.tokens.map((token, idx) => {
          const isActive =
            currentTimeMs >= token.fromMs && currentTimeMs <= token.toMs;

          if (variant === "pill") {
            return (
              <span
                key={`${token.fromMs}-${idx}`}
                style={{
                  color: isActive ? "#C4B5FD" : "#FFFFFF",
                }}
              >
                {token.text}
              </span>
            );
          }

          return (
            <span
              key={`${token.fromMs}-${idx}`}
              style={{
                color: isActive ? BRAND.accent : BRAND.text,
              }}
            >
              {token.text}
            </span>
          );
        })}
      </div>
    </div>
  );
};
