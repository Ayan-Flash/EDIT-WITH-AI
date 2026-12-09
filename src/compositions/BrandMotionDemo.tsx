import React from "react";
import { Audio, Sequence, staticFile, useVideoConfig } from "remotion";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { slide } from "@remotion/transitions/slide";
import type { Caption } from "@remotion/captions";
import { BrandCanvas } from "../components/BrandCanvas";
import { BigWordScreen } from "../components/BigWordScreen";
import { CodeWindow } from "../components/CodeWindow";
import { MetricBars } from "../components/MetricBars";
import { KineticCaption, CaptionVariant } from "../components/KineticCaption";

export interface BrandMotionDemoProps {
  audioFile?: string;
  captions?: Caption[];
  captionVariant?: CaptionVariant;
}

export const BrandMotionDemo: React.FC<BrandMotionDemoProps> = ({
  audioFile,
  captions = [],
  captionVariant = "highlight",
}) => {
  const { fps } = useVideoConfig();
  const s = (sec: number) => Math.round(sec * fps);

  return (
    <BrandCanvas>
      {audioFile && <Audio src={staticFile(audioFile)} />}

      <TransitionSeries>
        <TransitionSeries.Sequence durationInFrames={s(2.4)}>
          <BigWordScreen
            kicker="Code-First Edit Studio"
            lines={["Ship tighter", "code videos"]}
            highlightWord="tighter"
          />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={slide({ direction: "from-right" })}
          timing={linearTiming({ durationInFrames: 10 })}
        />

        <TransitionSeries.Sequence durationInFrames={s(3.0)}>
          <CodeWindow
            title="tools/voiceover.py"
            framesPerLine={10}
            lines={[
              { text: "python tools/voiceover.py \\" },
              { text: "  --provider elevenlabs \\", kind: "accent" },
              { text: "  --script videos/demo/script.txt \\" },
              { text: "  --out videos/demo/audio/voice.mp3", kind: "add" },
            ]}
          />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={slide({ direction: "from-bottom" })}
          timing={linearTiming({ durationInFrames: 10 })}
        />

        <TransitionSeries.Sequence durationInFrames={s(2.8)}>
          <MetricBars
            heading="WCAG Contrast on #F4F2EC"
            maxValue={16}
            items={[
              { label: "Deep Plum Ink (#1E192E)", value: 15.21, unit: ":1", series: "primary" },
              { label: "Hyper Violet (#6D28D9)", value: 6.35, unit: ":1", series: "primary" },
              { label: "Crisp Teal (#0D9488)", value: 3.34, unit: ":1", series: "secondary" },
            ]}
          />
        </TransitionSeries.Sequence>
      </TransitionSeries>

      {captions.length > 0 && (
        <Sequence from={0}>
          <KineticCaption captions={captions} variant={captionVariant} />
        </Sequence>
      )}
    </BrandCanvas>
  );
};
