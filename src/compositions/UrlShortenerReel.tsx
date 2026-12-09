import React from "react";
import { Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { BrandCanvas } from "../components/BrandCanvas";
import { KineticCaption } from "../components/KineticCaption";
import { TopStageBar } from "./urlShortener/StagePrimitives";
import {
  SceneBase62Math,
  SceneHook,
  SceneMd5Trap,
  SceneWriteLoadBalancer,
} from "./urlShortener/ScenesPart1";
import {
  SceneCounterBase62,
  SceneDbAndWarmCache,
  SceneReadPath,
  SceneReadRatio,
  SceneRedirectTrap,
  SceneSummary,
} from "./urlShortener/ScenesPart2";
import { BEATS, REEL_DURATION_FRAMES, WORDS } from "./urlShortener/timing";

const getActiveStage = (frame: number): number => {
  if (frame < BEATS.writeLB) return 0; // User
  if (frame < BEATS.base62Start) return 1; // LB
  if (frame < BEATS.dbStart) return 2; // Base62
  if (frame < BEATS.dbWarmRedis) return 3; // DB
  if (frame < BEATS.redirectStart) return 4; // Cache
  return 5; // 302
};

export const UrlShortenerReel: React.FC = () => {
  const frame = useCurrentFrame();
  const activeStage = getActiveStage(frame);

  return (
    <BrandCanvas>
      <Audio src={staticFile("audio/url-shortener-reel.mp3")} />

      <TopStageBar activeStage={activeStage} />

      <Sequence from={BEATS.hookStart} durationInFrames={BEATS.writeStart - BEATS.hookStart}>
        <SceneHook />
      </Sequence>

      <Sequence from={BEATS.writeStart} durationInFrames={BEATS.base62Start - BEATS.writeStart}>
        <SceneWriteLoadBalancer />
      </Sequence>

      <Sequence from={BEATS.base62Start} durationInFrames={BEATS.md5Start - BEATS.base62Start}>
        <SceneBase62Math />
      </Sequence>

      <Sequence from={BEATS.md5Start} durationInFrames={BEATS.counterStart - BEATS.md5Start}>
        <SceneMd5Trap />
      </Sequence>

      <Sequence from={BEATS.counterStart} durationInFrames={BEATS.dbStart - BEATS.counterStart}>
        <SceneCounterBase62 />
      </Sequence>

      <Sequence from={BEATS.dbStart} durationInFrames={BEATS.ratioStart - BEATS.dbStart}>
        <SceneDbAndWarmCache />
      </Sequence>

      <Sequence from={BEATS.ratioStart} durationInFrames={BEATS.readStart - BEATS.ratioStart}>
        <SceneReadRatio />
      </Sequence>

      <Sequence from={BEATS.readStart} durationInFrames={BEATS.redirectStart - BEATS.readStart}>
        <SceneReadPath />
      </Sequence>

      <Sequence from={BEATS.redirectStart} durationInFrames={BEATS.summaryStart - BEATS.redirectStart}>
        <SceneRedirectTrap />
      </Sequence>

      <Sequence
        from={BEATS.summaryStart}
        durationInFrames={REEL_DURATION_FRAMES - BEATS.summaryStart}
      >
        <SceneSummary />
      </Sequence>

      <KineticCaption captions={WORDS} variant="highlight" combineMs={650} />
    </BrandCanvas>
  );
};
