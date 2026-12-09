import type { Caption } from "@remotion/captions";
import rawWords from "../../../videos/url-shortener-reel/audio/words_tight.json";

export const REEL_FPS = 30;
export const REEL_DURATION_FRAMES = 2535; // 84.5s (audio ends at 83.75s)

export const WORDS: Caption[] = rawWords;

export const msToFrame = (ms: number): number => Math.round((ms / 1000) * REEL_FPS);

/** Exact beat boundaries derived from words_tight.json word onsets. */
export const BEATS = {
  hookStart: 0,
  hookBillions: msToFrame(1750),
  writeStart: msToFrame(4099),
  writeLB: msToFrame(8200),
  writeSpread: msToFrame(10130),
  base62Start: msToFrame(15531),
  base62Count: msToFrame(19869),
  base62Power: msToFrame(21202),
  md5Start: msToFrame(25117),
  md5Collide: msToFrame(29500),
  counterStart: msToFrame(32515),
  counterEncode: msToFrame(35800),
  counterZero: msToFrame(37418),
  dbStart: msToFrame(39692),
  dbWarmRedis: msToFrame(44500),
  ratioStart: msToFrame(46741),
  ratioHundred: msToFrame(50029),
  readStart: msToFrame(51979),
  readHit: msToFrame(57370),
  readMiss: msToFrame(62294),
  redirectStart: msToFrame(65981),
  redirect301: msToFrame(68532),
  redirect302: msToFrame(72164),
  summaryStart: msToFrame(75459),
  summaryBase62: msToFrame(76717),
  summaryRedis: msToFrame(78594),
  summary302: msToFrame(79993),
  summaryCta: msToFrame(81478),
} as const;
