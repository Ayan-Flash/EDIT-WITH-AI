import React from "react";
import { Img, staticFile, useCurrentFrame } from "remotion";

export interface PixelFxSpriteProps {
  /** Sheet image path relative to public/, e.g. "pixelfx/confetti.png" */
  sheetSrc: string;
  frameWidth: number;
  frameHeight: number;
  columns: number;
  totalFrames: number;
  sheetWidth: number;
  sheetHeight: number;
  /** Render scale factor (pixel-crisp integer scaling recommended) */
  scale?: number;
  /** Optional playback speed factor (1 = 30fps native) */
  speed?: number;
  loop?: boolean;
  style?: React.CSSProperties;
}

/**
 * Deterministic frame-accurate PixelFX sprite-sheet player for Remotion.
 */
export const PixelFxSprite: React.FC<PixelFxSpriteProps> = ({
  sheetSrc,
  frameWidth,
  frameHeight,
  columns,
  totalFrames,
  sheetWidth,
  sheetHeight,
  scale = 3,
  speed = 1,
  loop = false,
  style,
}) => {
  const frame = useCurrentFrame();
  const rawIdx = Math.floor(Math.max(0, frame) * speed);
  if (!loop && rawIdx >= totalFrames) {
    return null;
  }
  const idx = loop ? rawIdx % totalFrames : rawIdx;
  const col = idx % columns;
  const row = Math.floor(idx / columns);

  return (
    <div
      style={{
        width: frameWidth * scale,
        height: frameHeight * scale,
        overflow: "hidden",
        position: "relative",
        pointerEvents: "none",
        ...style,
      }}
    >
      <Img
        src={staticFile(sheetSrc)}
        style={{
          position: "absolute",
          left: -col * frameWidth * scale,
          top: -row * frameHeight * scale,
          width: sheetWidth * scale,
          height: sheetHeight * scale,
          maxWidth: "none",
          imageRendering: "pixelated",
        }}
      />
    </div>
  );
};
