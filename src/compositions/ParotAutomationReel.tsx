import React from "react";
import { Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { BrandCanvas } from "../components/BrandCanvas";
import { KineticCaption } from "../components/KineticCaption";
import { BRAND } from "../brand/tokens";
import {
  SceneDominoConcept,
  SceneHookChaos,
  SceneManualLoop,
} from "./parotAutomation/ScenesIntro";
import {
  SceneBeforeAfter,
  SceneFollowCTA,
  SceneLivePipeline,
  SceneParotPlug,
} from "./parotAutomation/ScenesWorkflow";
import { BEATS, REEL_DURATION_FRAMES, SFX_CUES, WORDS } from "./parotAutomation/timing";

const BEAT_LABELS = ["HOOK", "PAIN", "CONCEPT", "PIPELINE", "IMPACT", "PAROT", "FOLLOW"] as const;

const getBeatIndex = (frame: number): number => {
  if (frame < BEATS.painStart) return 0;
  if (frame < BEATS.revealStart) return 1;
  if (frame < BEATS.pipelineStart) return 2;
  if (frame < BEATS.payoffStart) return 3;
  if (frame < BEATS.plugStart) return 4;
  if (frame < BEATS.ctaStart) return 5;
  return 6;
};

export const ParotAutomationReel: React.FC = () => {
  const frame = useCurrentFrame();
  const activeIdx = getBeatIndex(frame);

  return (
    <BrandCanvas>
      {/* Expressive multi-beat voiceover with preserved dramatic gaps */}
      <Audio src={staticFile("audio/parotdevs-automation-reel.mp3")} volume={1.0} />

      {/* Timeline-synced Openverse SFX cues */}
      {SFX_CUES.map((cue) => (
        <Sequence
          key={cue.id}
          from={cue.from}
          durationInFrames={cue.durationInFrames ?? 30}
        >
          <Audio src={staticFile(cue.src)} volume={cue.volume} />
        </Sequence>
      ))}

      {/* Minimal-graphics inspired top beat progress bar */}
      <div
        style={{
          position: "absolute",
          top: 76,
          left: 64,
          right: 64,
          display: "flex",
          flexDirection: "column",
          gap: 10,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span
            style={{
              fontFamily: BRAND.fonts.mono,
              fontSize: 20,
              fontWeight: 700,
              color: BRAND.text,
            }}
          >
            @parotdevs · AUTOMATION 101
          </span>
          <span
            style={{
              fontFamily: BRAND.fonts.mono,
              fontSize: 19,
              fontWeight: 600,
              color: BRAND.accent,
            }}
          >
            0{activeIdx + 1} / 07 · {BEAT_LABELS[activeIdx]}
          </span>
        </div>
        <div style={{ display: "flex", gap: 8, width: "100%" }}>
          {BEAT_LABELS.map((label, i) => (
            <div
              key={label}
              style={{
                flex: 1,
                height: 6,
                borderRadius: 999,
                backgroundColor:
                  i < activeIdx
                    ? BRAND.accent2
                    : i === activeIdx
                      ? BRAND.accent
                      : `${BRAND.text}18`,
              }}
            />
          ))}
        </div>
      </div>

      {/* Beat scenes synchronized to beats_timing.json */}
      <Sequence from={BEATS.hookStart} durationInFrames={BEATS.painStart - BEATS.hookStart}>
        <SceneHookChaos />
      </Sequence>

      <Sequence from={BEATS.painStart} durationInFrames={BEATS.revealStart - BEATS.painStart}>
        <SceneManualLoop />
      </Sequence>

      <Sequence from={BEATS.revealStart} durationInFrames={BEATS.pipelineStart - BEATS.revealStart}>
        <SceneDominoConcept />
      </Sequence>

      <Sequence from={BEATS.pipelineStart} durationInFrames={BEATS.payoffStart - BEATS.pipelineStart}>
        <SceneLivePipeline />
      </Sequence>

      <Sequence from={BEATS.payoffStart} durationInFrames={BEATS.plugStart - BEATS.payoffStart}>
        <SceneBeforeAfter />
      </Sequence>

      <Sequence from={BEATS.plugStart} durationInFrames={BEATS.ctaStart - BEATS.plugStart}>
        <SceneParotPlug />
      </Sequence>

      <Sequence from={BEATS.ctaStart} durationInFrames={REEL_DURATION_FRAMES - BEATS.ctaStart}>
        <SceneFollowCTA />
      </Sequence>

      {/* Safe-zone word-highlighted captions */}
      <KineticCaption captions={WORDS} variant="highlight" combineMs={620} />
    </BrandCanvas>
  );
};
