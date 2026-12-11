import type { Caption } from "@remotion/captions";
import rawWords from "../../../videos/parotdevs-automation-reel/audio/words.json";

export const REEL_FPS = 30;
export const REEL_DURATION_FRAMES = 1575; // 52.50s matching voice.mp3 (52.19s) + breath

export const WORDS: Caption[] = rawWords as Caption[];

/**
 * Scene timing derived directly from `videos/parotdevs-automation-reel/audio/beats_timing.json`.
 */
export const BEATS = {
  hookStart: 0,       // 0.00s
  painStart: 175,     // 5.82s (after 420ms pause)
  revealStart: 445,   // 14.83s (after 380ms pause)
  pipelineStart: 611, // 20.37s (after 360ms pause)
  payoffStart: 1009,  // 33.65s (after 400ms pause)
  plugStart: 1244,    // 41.48s (after 360ms pause)
  ctaStart: 1425,     // 47.50s (after 320ms pause)
} as const;

export interface SfxCue {
  id: string;
  from: number;
  src: string;
  volume: number;
  durationInFrames?: number;
}

/**
 * Centralized timeline SFX table with >= 11 frames (0.36s) spacing between hits
 * per brand/design.md and video-shotcraft/references/sound-design.md.
 */
export const SFX_CUES: SfxCue[] = [
  { id: "hook-enter", from: 2, src: "sfx/whoosh.wav", volume: 0.28, durationInFrames: 28 },
  { id: "hook-click-1", from: 44, src: "sfx/click.wav", volume: 0.34, durationInFrames: 14 },
  { id: "hook-error", from: 112, src: "sfx/error.wav", volume: 0.24, durationInFrames: 26 },
  { id: "pain-typing", from: 196, src: "sfx/typing.wav", volume: 0.20, durationInFrames: 56 },
  { id: "pain-pop", from: 290, src: "sfx/pop.wav", volume: 0.30, durationInFrames: 18 },
  { id: "pain-hit", from: 404, src: "sfx/hit.wav", volume: 0.34, durationInFrames: 26 },
  { id: "reveal-scratch", from: 446, src: "sfx/scratch.wav", volume: 0.26, durationInFrames: 24 },
  { id: "reveal-domino", from: 515, src: "sfx/click.wav", volume: 0.36, durationInFrames: 14 },
  { id: "reveal-ding", from: 572, src: "sfx/ding.wav", volume: 0.30, durationInFrames: 16 },
  { id: "pipe-node-1", from: 678, src: "sfx/pop.wav", volume: 0.30, durationInFrames: 18 },
  { id: "pipe-node-2", from: 765, src: "sfx/click.wav", volume: 0.32, durationInFrames: 14 },
  { id: "pipe-node-3", from: 852, src: "sfx/pop.wav", volume: 0.30, durationInFrames: 18 },
  { id: "pipe-sweep", from: 902, src: "sfx/whoosh.wav", volume: 0.26, durationInFrames: 26 },
  { id: "pipe-complete", from: 942, src: "sfx/ding.wav", volume: 0.36, durationInFrames: 18 },
  { id: "payoff-hit", from: 1014, src: "sfx/hit.wav", volume: 0.30, durationInFrames: 26 },
  { id: "payoff-pop", from: 1170, src: "sfx/pop.wav", volume: 0.30, durationInFrames: 18 },
  { id: "plug-whoosh", from: 1246, src: "sfx/whoosh.wav", volume: 0.26, durationInFrames: 26 },
  { id: "plug-pop", from: 1348, src: "sfx/pop.wav", volume: 0.30, durationInFrames: 18 },
  { id: "cta-click", from: 1440, src: "sfx/click.wav", volume: 0.38, durationInFrames: 14 },
  { id: "cta-ding", from: 1462, src: "sfx/ding.wav", volume: 0.36, durationInFrames: 20 },
];
