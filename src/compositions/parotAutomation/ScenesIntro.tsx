import React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCopy,
  FileSpreadsheet,
  FileText,
  Mail,
  MessageSquare,
  Zap,
} from "lucide-react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { BRAND, EASE, SPRING } from "../../brand/tokens";
import { PixelFxSprite } from "./PixelFxSprite";
import { dampedSettle, PointerCursor, StaggerHeadline, TimerRoll } from "./ShotcraftMotion";

const STAGE_WRAP: React.CSSProperties = {
  position: "absolute",
  top: 165,
  left: 64,
  right: 64,
  height: 1030,
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "flex-start",
};

const EyebrowPill: React.FC<{ label: string; color?: string }> = ({
  label,
  color = BRAND.accent,
}) => (
  <div
    style={{
      fontFamily: BRAND.fonts.mono,
      fontSize: 22,
      fontWeight: 600,
      letterSpacing: "0.08em",
      color,
      backgroundColor: `${color}14`,
      border: `2px solid ${color}3A`,
      padding: "9px 22px",
      borderRadius: 999,
      marginBottom: 22,
    }}
  >
    {label}
  </div>
);

/** Beat 1 (0..175f): Hook + chaotic tab copy-pasting loop + PixelFX alert. */
export const SceneHookChaos: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const cardEnter = spring({ frame: Math.max(0, frame - 18), fps, config: SPRING.crisp });
  // Shake triggers right at error sound (~112f)
  const shake = frame >= 110 && frame <= 140 ? dampedSettle(frame - 110, 0.35, 0.14) * 18 : 0;

  // Cursor hops chaotically inside the 952x560 card between Inbox (275,205) and Sheet (655,235)
  const hopPhase = interpolate(frame, [30, 56, 82, 108], [0, 1, 0.15, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE.snap,
  });
  const curX = interpolate(hopPhase, [0, 1], [275, 655]);
  const curY = interpolate(hopPhase, [0, 1], [205, 240]);
  const pressed = (frame >= 43 && frame <= 49) || (frame >= 107 && frame <= 114);

  const tabs = [
    { label: "Inbox_Lead.eml", icon: Mail, color: BRAND.accent, rot: -4, x: -165, y: -70 },
    { label: "Leads_Master.csv", icon: FileSpreadsheet, color: BRAND.accent2, rot: 3.5, x: 170, y: -35 },
    { label: "#sales-alerts", icon: MessageSquare, color: "#D97706", rot: -2.5, x: -155, y: 120 },
    { label: "Invoice_049.pdf", icon: FileText, color: "#DC2626", rot: 4, x: 165, y: 145 },
  ];

  return (
    <div style={STAGE_WRAP}>
      <EyebrowPill label="WHY AUTOMATE?" />
      <StaggerHeadline
        words={[
          { text: "Stop" },
          { text: "Copy-Pasting", accent: true },
          { text: "Every" },
          { text: "Morning." },
        ]}
        startFrame={4}
        stepFrames={5}
        fontSize={82}
      />

      <div
        style={{
          marginTop: 52,
          width: "100%",
          height: 560,
          position: "relative",
          borderRadius: 32,
          backgroundColor: "#FFFFFF",
          border: `3px solid ${frame >= 110 && frame < 145 ? "#DC2626" : BRAND.text}`,
          boxShadow: "0 20px 44px rgba(30, 25, 46, 0.12)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          transform: `translateX(${shake}px) scale(${0.92 + 0.08 * cardEnter})`,
          opacity: cardEnter,
          overflow: "hidden",
        }}
      >
        {/* Subtle dashed chaos web between floating tabs */}
        <svg
          width="952"
          height="560"
          viewBox="0 0 952 560"
          style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
        >
          <path
            d="M 290 210 C 420 130, 560 290, 660 235"
            fill="none"
            stroke="#DC2626"
            strokeWidth="4"
            strokeDasharray="10 10"
            strokeDashoffset={-frame * 4}
            opacity={0.7}
          />
          <path
            d="M 650 250 C 520 350, 390 290, 300 390"
            fill="none"
            stroke={BRAND.accent}
            strokeWidth="4"
            strokeDasharray="10 10"
            strokeDashoffset={frame * 3}
            opacity={0.65}
          />
          <path
            d="M 310 405 C 460 450, 560 390, 645 415"
            fill="none"
            stroke="#DC2626"
            strokeWidth="4"
            strokeDasharray="10 10"
            strokeDashoffset={-frame * 5}
            opacity={0.7}
          />
        </svg>

        {tabs.map((tab, i) => {
          const Icon = tab.icon;
          const jitterY = Math.sin((frame + i * 17) * 0.14) * 7;
          const localShake = frame >= 110 ? Math.sin(frame * 1.4 + i) * 6 * Math.max(0, 1 - (frame - 110) / 30) : 0;
          return (
            <div
              key={tab.label}
              style={{
                position: "absolute",
                width: 345,
                padding: "20px 24px",
                borderRadius: 20,
                backgroundColor: BRAND.background,
                border: `2.5px solid ${BRAND.text}`,
                boxShadow: "0 10px 22px rgba(30,25,46,0.09)",
                transform: `translate(${tab.x + localShake}px, ${tab.y + jitterY}px) rotate(${tab.rot}deg)`,
                display: "flex",
                alignItems: "center",
                gap: 14,
              }}
            >
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 12,
                  backgroundColor: `${tab.color}1C`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <Icon size={26} color={tab.color} strokeWidth={2.3} />
              </div>
              <div>
                <div style={{ fontFamily: BRAND.fonts.mono, fontSize: 19, fontWeight: 600, color: BRAND.text }}>
                  {tab.label}
                </div>
                <div style={{ fontFamily: BRAND.fonts.mono, fontSize: 16, color: "#DC2626", marginTop: 2 }}>
                  {frame >= 46 && i === 1 ? "Ctrl+V... wait wrong row!" : "Manual Copy -> Paste"}
                </div>
              </div>
            </div>
          );
        })}

        {/* Dark badge housing crisp PixelFX Exclamation */}
        {frame >= 18 && (
          <div
            style={{
              position: "absolute",
              top: 20,
              right: 22,
              backgroundColor: BRAND.text,
              borderRadius: 18,
              padding: "6px 14px",
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <PixelFxSprite
              sheetSrc="pixelfx/exclamation.png"
              frameWidth={84}
              frameHeight={104}
              columns={8}
              totalFrames={43}
              sheetWidth={672}
              sheetHeight={624}
              scale={0.95}
              loop
            />
            <span style={{ fontFamily: BRAND.fonts.mono, fontSize: 18, fontWeight: 600, color: "#F4F2EC" }}>
              BUSYWORK
            </span>
          </div>
        )}

        <PointerCursor x={curX} y={curY} pressed={pressed} />
      </div>
    </div>
  );
};

/** Beat 2 (175..445f): Manual workflow checklist + wasted time counter. */
export const SceneManualLoop: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const steps = [
    { num: "01", text: "New Lead Emails You", tag: "READ", icon: Mail, at: 14 },
    { num: "02", text: "Open Spreadsheet", tag: "SWITCH TAB", icon: FileSpreadsheet, at: 72 },
    { num: "03", text: "Paste Details & Ping Slack", tag: "COPY / PASTE", icon: ClipboardCopy, at: 120 },
    { num: "04", text: "Build & Send Invoice", tag: "REPEAT", icon: FileText, at: 175 },
  ];

  const stampFrame = frame - 224; // Aligns cleanly with voice "all by hand" + hit.wav
  const stampSpring = spring({ frame: Math.max(0, stampFrame), fps, config: SPRING.crisp });
  const stampVisible = stampFrame >= 0;

  return (
    <div style={STAGE_WRAP}>
      <EyebrowPill label="THE MANUAL TAX" color="#DC2626" />
      <StaggerHeadline
        words={[{ text: "Every" }, { text: "Single", accent: true }, { text: "Lead..." }]}
        startFrame={2}
        stepFrames={4}
        fontSize={76}
      />

      <div style={{ width: "100%", marginTop: 34, display: "flex", flexDirection: "column", gap: 18 }}>
        {steps.map((s) => {
          const Icon = s.icon;
          const enter = spring({ frame: Math.max(0, frame - s.at), fps, config: SPRING.crisp });
          const active = frame >= s.at;
          return (
            <div
              key={s.num}
              style={{
                padding: "24px 28px",
                borderRadius: 22,
                backgroundColor: "#FFFFFF",
                border: `3px solid ${active ? BRAND.text : `${BRAND.text}25`}`,
                boxShadow: active ? "0 10px 24px rgba(30,25,46,0.08)" : "none",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                transform: `translateY(${(1 - enter) * 26}px) scale(${0.95 + 0.05 * enter})`,
                opacity: enter,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
                <div
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 14,
                    backgroundColor: `${BRAND.accent}15`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Icon size={26} color={BRAND.accent} strokeWidth={2.4} />
                </div>
                <div>
                  <div style={{ fontFamily: BRAND.fonts.mono, fontSize: 17, color: `${BRAND.text}88` }}>
                    STEP {s.num}
                  </div>
                  <div style={{ fontFamily: BRAND.fonts.title, fontSize: 33, fontWeight: 700, color: BRAND.text }}>
                    {s.text}
                  </div>
                </div>
              </div>
              <div
                style={{
                  fontFamily: BRAND.fonts.mono,
                  fontSize: 18,
                  fontWeight: 700,
                  padding: "8px 14px",
                  borderRadius: 10,
                  backgroundColor: "#FEE2E2",
                  color: "#B91C1C",
                }}
              >
                {s.tag}
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom meter + ALL BY HAND slam */}
      <div
        style={{
          width: "100%",
          marginTop: 28,
          padding: "24px 30px",
          borderRadius: 22,
          backgroundColor: BRAND.text,
          color: BRAND.background,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          position: "relative",
        }}
      >
        <div>
          <div style={{ fontFamily: BRAND.fonts.mono, fontSize: 18, color: "#A78BFA" }}>TIME DRAIN PER DAY</div>
          <TimerRoll
            fromValue={0}
            toValue={45}
            startFrame={18}
            durationFrames={190}
            decimals={0}
            suffix=" min wasted"
            color="#FFFFFF"
            fontSize={44}
          />
        </div>

        {stampVisible && (
          <div
            style={{
              padding: "12px 22px",
              borderRadius: 14,
              border: "3px solid #F87171",
              backgroundColor: "rgba(220, 38, 38, 0.2)",
              fontFamily: BRAND.fonts.mono,
              fontWeight: 700,
              fontSize: 26,
              color: "#FCA5A5",
              display: "flex",
              alignItems: "center",
              gap: 10,
              transform: `scale(${interpolate(stampSpring, [0, 1], [1.45, 1])}) rotate(-3deg)`,
            }}
          >
            <AlertTriangle size={24} color="#FCA5A5" />
            ALL BY HAND
          </div>
        )}
      </div>
    </div>
  );
};

/** Beat 3 (445..611f): Core explanation — 3D Perspective Digital Dominoes + PixelFX burst. */
export const SceneDominoConcept: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const dominoes = [
    { title: "TRIGGER", sub: "Form Submit", color: BRAND.accent, tipAt: 64 },
    { title: "RULE", sub: "Clean Data", color: "#4F46E5", tipAt: 78 },
    { title: "SYNC", sub: "Save DB", color: BRAND.accent2, tipAt: 92 },
    { title: "DONE", sub: "Email + Slack", color: "#059669", tipAt: 106 },
  ];

  const cardEnter = spring({ frame, fps, config: SPRING.crisp });

  return (
    <div style={STAGE_WRAP}>
      <EyebrowPill label="WHAT AUTOMATION ACTUALLY IS" color={BRAND.accent2} />
      <StaggerHeadline
        words={[
          { text: "Digital" },
          { text: "Dominoes.", teal: true },
        ]}
        startFrame={6}
        stepFrames={5}
        fontSize={86}
      />

      <div
        style={{
          marginTop: 48,
          width: "100%",
          height: 590,
          borderRadius: 32,
          backgroundColor: BRAND.text,
          border: `3px solid ${BRAND.accent}`,
          boxShadow: "0 24px 56px rgba(30, 25, 46, 0.25)",
          position: "relative",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          perspective: "1100px",
          opacity: cardEnter,
          overflow: "hidden",
        }}
      >
        <div style={{ display: "flex", alignItems: "flex-end", gap: 22, padding: "0 28px", marginRight: 42 }}>
          {dominoes.map((d, idx) => {
            const appear = spring({ frame: Math.max(0, frame - idx * 6), fps, config: SPRING.crisp });
            const tipped = interpolate(frame, [d.tipAt, d.tipAt + 14], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE.land,
            });
            const rotZ = tipped * (idx === dominoes.length - 1 ? 14 : 24);
            const lit = frame >= d.tipAt;

            return (
              <div
                key={d.title}
                style={{
                  width: 172,
                  height: 300,
                  borderRadius: 22,
                  backgroundColor: lit ? "#2D2446" : "#251E38",
                  border: `3px solid ${lit ? d.color : "rgba(244,242,236,0.22)"}`,
                  boxShadow: lit ? `0 0 32px ${d.color}55` : "0 14px 28px rgba(0,0,0,0.35)",
                  transformOrigin: "bottom right",
                  transform: `translateY(${(1 - appear) * 40}px) rotateY(-12deg) rotateZ(${rotZ}deg)`,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "24px 14px",
                  opacity: appear,
                }}
              >
                <div
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: 16,
                    backgroundColor: lit ? d.color : "rgba(255,255,255,0.08)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {lit ? <CheckCircle2 size={30} color="#FFFFFF" /> : <Zap size={28} color="#A78BFA" />}
                </div>
                <div style={{ textAlign: "center" }}>
                  <div
                    style={{
                      fontFamily: BRAND.fonts.mono,
                      fontSize: 22,
                      fontWeight: 700,
                      color: lit ? "#FFFFFF" : "#D4D0E5",
                    }}
                  >
                    {d.title}
                  </div>
                  <div
                    style={{
                      fontFamily: BRAND.fonts.body,
                      fontSize: 21,
                      color: lit ? "#5EEAD4" : "#9F98BA",
                      marginTop: 6,
                    }}
                  >
                    {d.sub}
                  </div>
                </div>
                <div
                  style={{
                    width: 44,
                    height: 6,
                    borderRadius: 99,
                    backgroundColor: lit ? d.color : "rgba(255,255,255,0.16)",
                  }}
                />
              </div>
            );
          })}
        </div>

        {/* PixelFX mana-burst pops when the last domino locks */}
        {frame >= 106 && (
          <div style={{ position: "absolute", right: 20, top: 20 }}>
            <PixelFxSprite
              sheetSrc="pixelfx/mana-burst.png"
              frameWidth={208}
              frameHeight={150}
              columns={7}
              totalFrames={55}
              sheetWidth={1456}
              sheetHeight={1200}
              scale={1.8}
            />
          </div>
        )}
      </div>
    </div>
  );
};
