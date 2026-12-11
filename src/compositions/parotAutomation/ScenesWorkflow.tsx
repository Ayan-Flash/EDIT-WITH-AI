import React from "react";
import {
  CheckCircle2,
  Clock,
  Cpu,
  Database,
  Mail,
  MessageSquare,
  Rocket,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Workflow,
  XCircle,
  Zap,
} from "lucide-react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { BRAND, EASE, SPRING } from "../../brand/tokens";
import { PixelFxSprite } from "./PixelFxSprite";
import { PointerCursor, StaggerHeadline, TimerRoll } from "./ShotcraftMotion";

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

/** Beat 4 (611..1009f): Live 4-node workflow execution trace + <2s speed badge. */
export const SceneLivePipeline: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Local timings aligned cleanly with pipeline narration ("client submits form... validates... database... welcome email... Slack... under 2 seconds")
  const nodes = [
    { id: "trigger", label: "Client Submits Form", meta: "WEBHOOK TRIGGER", icon: UserPlus, at: 55, color: BRAND.accent },
    { id: "db", label: "Validate & Save to DB", meta: "POSTGRES · SCHEMA OK", icon: Database, at: 145, color: "#818CF8" },
    { id: "email", label: "Send Welcome Email", meta: "TEMPLATE · PERSONALIZED", icon: Mail, at: 235, color: BRAND.accent2 },
    { id: "slack", label: "Alert #sales on Slack", meta: "NOTIFY · ZERO DELAY", icon: MessageSquare, at: 278, color: "#10B981" },
  ];

  const completed = frame >= 325;
  const enter = spring({ frame, fps, config: SPRING.crisp });

  return (
    <div style={STAGE_WRAP}>
      <EyebrowPill label="LIVE WORKFLOW EXAMPLE" />
      <StaggerHeadline
        words={[
          { text: "One" },
          { text: "Trigger.", accent: true },
          { text: "Four" },
          { text: "Actions.", teal: true },
        ]}
        startFrame={2}
        stepFrames={4}
        fontSize={72}
      />

      <div
        style={{
          marginTop: 30,
          width: "100%",
          borderRadius: 30,
          backgroundColor: BRAND.text,
          border: `3px solid ${completed ? BRAND.accent2 : BRAND.accent}`,
          padding: "30px 32px",
          boxShadow: "0 22px 48px rgba(30,25,46,0.22)",
          position: "relative",
          transform: `scale(${0.96 + 0.04 * enter})`,
          opacity: enter,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          {nodes.map((n, i) => {
            const Icon = n.icon;
            const active = frame >= n.at;
            const pulse = spring({ frame: Math.max(0, frame - n.at), fps, config: SPRING.crisp });
            const nextAt = i < nodes.length - 1 ? nodes[i + 1].at : 9999;
            const pipeProgress = interpolate(frame, [n.at + 8, nextAt], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            });

            return (
              <div key={n.id} style={{ position: "relative" }}>
                <div
                  style={{
                    padding: "20px 24px",
                    borderRadius: 20,
                    backgroundColor: active ? "#2B2244" : "#231C36",
                    border: `2.5px solid ${active ? n.color : "rgba(244,242,236,0.14)"}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    transform: `scale(${active ? 1 + (1 - pulse) * 0.04 : 0.98})`,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
                    <div
                      style={{
                        width: 52,
                        height: 52,
                        borderRadius: 14,
                        backgroundColor: active ? n.color : "rgba(255,255,255,0.07)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Icon size={26} color="#FFFFFF" strokeWidth={2.3} />
                    </div>
                    <div>
                      <div style={{ fontFamily: BRAND.fonts.mono, fontSize: 16, color: active ? "#A78BFA" : "#7E779A" }}>
                        {n.meta}
                      </div>
                      <div style={{ fontFamily: BRAND.fonts.title, fontSize: 30, fontWeight: 700, color: "#FFFFFF" }}>
                        {n.label}
                      </div>
                    </div>
                  </div>
                  <div
                    style={{
                      fontFamily: BRAND.fonts.mono,
                      fontSize: 18,
                      fontWeight: 700,
                      padding: "7px 14px",
                      borderRadius: 10,
                      backgroundColor: active ? `${BRAND.accent2}33` : "rgba(255,255,255,0.06)",
                      color: active ? "#5EEAD4" : "#7E779A",
                    }}
                  >
                    {active ? "DONE ✓" : "WAITING"}
                  </div>
                </div>

                {i < nodes.length - 1 && (
                  <div
                    style={{
                      width: 6,
                      height: 22,
                      marginLeft: 48,
                      backgroundColor: "rgba(255,255,255,0.12)",
                      position: "relative",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: "100%",
                        height: `${pipeProgress * 100}%`,
                        backgroundColor: BRAND.accent2,
                      }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Bottom Speed Rollup */}
        <div
          style={{
            marginTop: 28,
            paddingTop: 22,
            borderTop: "2px solid rgba(255,255,255,0.12)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div>
            <div style={{ fontFamily: BRAND.fonts.mono, fontSize: 18, color: "#A78BFA" }}>TOTAL EXECUTION TIME</div>
            <TimerRoll
              fromValue={0}
              toValue={1.42}
              startFrame={55}
              durationFrames={275}
              decimals={2}
              suffix="s"
              color={completed ? "#5EEAD4" : "#FFFFFF"}
              fontSize={52}
            />
          </div>
          <div
            style={{
              fontFamily: BRAND.fonts.mono,
              fontSize: 21,
              fontWeight: 700,
              padding: "12px 22px",
              borderRadius: 14,
              backgroundColor: completed ? BRAND.accent2 : "rgba(255,255,255,0.08)",
              color: "#FFFFFF",
            }}
          >
            {completed ? "< 2 SEC COMPLETE ⚡" : "RUNNING PIPELINE..."}
          </div>
        </div>

        {completed && (
          <div style={{ position: "absolute", right: 10, bottom: 80 }}>
            <PixelFxSprite
              sheetSrc="pixelfx/mana-burst.png"
              frameWidth={208}
              frameHeight={150}
              columns={7}
              totalFrames={55}
              sheetWidth={1456}
              sheetHeight={1200}
              scale={1.4}
            />
          </div>
        )}
      </div>
    </div>
  );
};

/** Beat 5 (1009..1244f): Split Before/After business impact card. */
export const SceneBeforeAfter: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const beforeEnter = spring({ frame, fps, config: SPRING.crisp });
  const afterEnter = spring({ frame: Math.max(0, frame - 26), fps, config: SPRING.crisp });
  const strikeW = interpolate(frame, [28, 60], [0, 100], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE.land,
  });

  return (
    <div style={STAGE_WRAP}>
      <EyebrowPill label="WHY TEAMS SWITCH" color={BRAND.accent2} />
      <StaggerHeadline
        words={[
          { text: "Build" },
          { text: "Once." },
          { text: "Run" },
          { text: "24/7.", teal: true },
        ]}
        startFrame={2}
        stepFrames={5}
        fontSize={78}
      />

      {/* Manual Before Card */}
      <div
        style={{
          marginTop: 42,
          width: "100%",
          padding: "32px 34px",
          borderRadius: 26,
          backgroundColor: "#FFFFFF",
          border: `3px solid ${BRAND.text}33`,
          opacity: beforeEnter * 0.78,
          transform: `translateY(${(1 - beforeEnter) * 24}px)`,
          position: "relative",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
          <span style={{ fontFamily: BRAND.fonts.mono, fontSize: 22, fontWeight: 700, color: "#DC2626" }}>
            MANUAL OPS
          </span>
          <XCircle size={32} color="#DC2626" />
        </div>
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
          {["45 min / task", "Human Typos", "Midnight Spreadsheets"].map((tag) => (
            <div
              key={tag}
              style={{
                fontFamily: BRAND.fonts.body,
                fontSize: 28,
                fontWeight: 700,
                color: `${BRAND.text}AA`,
                padding: "10px 18px",
                borderRadius: 12,
                backgroundColor: "#F3F4F6",
              }}
            >
              {tag}
            </div>
          ))}
        </div>
        {/* Animated Red Strike-through */}
        <div
          style={{
            position: "absolute",
            left: 28,
            top: "66%",
            height: 5,
            width: `${strikeW * 0.9}%`,
            backgroundColor: "#DC2626",
            borderRadius: 4,
          }}
        />
      </div>

      {/* Automated After Card */}
      <div
        style={{
          marginTop: 32,
          width: "100%",
          padding: "38px 34px",
          borderRadius: 28,
          backgroundColor: BRAND.text,
          border: `4px solid ${BRAND.accent2}`,
          boxShadow: "0 22px 50px rgba(13, 148, 136, 0.25)",
          opacity: afterEnter,
          transform: `translateY(${(1 - afterEnter) * 32}px) scale(${0.95 + 0.05 * afterEnter})`,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 22 }}>
          <span style={{ fontFamily: BRAND.fonts.mono, fontSize: 24, fontWeight: 700, color: "#5EEAD4" }}>
            AUTOMATED SYSTEM
          </span>
          <ShieldCheck size={38} color="#5EEAD4" />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {[
            { icon: Zap, label: "1.42s Trigger-to-Done", at: 40 },
            { icon: CheckCircle2, label: "Zero Copy-Paste Typos", at: 62 },
            { icon: Clock, label: "Runs Reliably While You Sleep", at: 155 },
          ].map((row) => {
            const Icon = row.icon;
            const rEnter = spring({ frame: Math.max(0, frame - row.at), fps, config: SPRING.crisp });
            return (
              <div
                key={row.label}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 18,
                  padding: "16px 20px",
                  borderRadius: 16,
                  backgroundColor: "rgba(255,255,255,0.07)",
                  opacity: rEnter,
                  transform: `translateX(${(1 - rEnter) * 24}px)`,
                }}
              >
                <Icon size={28} color="#5EEAD4" strokeWidth={2.5} />
                <span style={{ fontFamily: BRAND.fonts.title, fontSize: 33, fontWeight: 700, color: "#FFFFFF" }}>
                  {row.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/** Beat 6 (1244..1426f): Parot Devs business plug card. */
export const SceneParotPlug: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: SPRING.crisp });

  const services = [
    { label: "AI Workflows", icon: Cpu, at: 58 },
    { label: "API Pipelines", icon: Workflow, at: 80 },
    { label: "Business Ops", icon: Rocket, at: 102 },
  ];

  return (
    <div style={STAGE_WRAP}>
      <EyebrowPill label="PAROT DEVS STUDIO" />

      <div
        style={{
          marginTop: 18,
          width: "100%",
          padding: "46px 38px",
          borderRadius: 34,
          backgroundColor: BRAND.text,
          border: `4px solid ${BRAND.accent}`,
          boxShadow: "0 26px 60px rgba(109, 40, 217, 0.25)",
          transform: `translateY(${(1 - enter) * 32}px) scale(${0.94 + 0.06 * enter})`,
          opacity: enter,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
        }}
      >
        {/* Crisp custom geometric Parot crest icon */}
        <div
          style={{
            width: 96,
            height: 96,
            borderRadius: 28,
            background: `linear-gradient(135deg, ${BRAND.accent}, ${BRAND.accent2})`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 24,
            boxShadow: "0 12px 30px rgba(109, 40, 217, 0.45)",
          }}
        >
          <Sparkles size={48} color="#FFFFFF" strokeWidth={2.3} />
        </div>

        <div
          style={{
            fontFamily: BRAND.fonts.mono,
            fontSize: 22,
            fontWeight: 700,
            color: "#5EEAD4",
            letterSpacing: "0.08em",
            marginBottom: 14,
          }}
        >
          NEED THIS FOR YOUR BUSINESS?
        </div>

        <div
          style={{
            fontFamily: BRAND.fonts.title,
            fontSize: 66,
            fontWeight: 800,
            lineHeight: 1.07,
            color: "#FFFFFF",
            letterSpacing: "-0.02em",
          }}
        >
          We at <span style={{ color: "#C4B5FD" }}>Parot</span> Build
          <br />
          & Ship It For You.
        </div>

        <div
          style={{
            marginTop: 34,
            width: "100%",
            display: "flex",
            flexDirection: "column",
            gap: 16,
          }}
        >
          {services.map((s) => {
            const Icon = s.icon;
            const p = spring({ frame: Math.max(0, frame - s.at), fps, config: SPRING.crisp });
            return (
              <div
                key={s.label}
                style={{
                  padding: "20px 26px",
                  borderRadius: 18,
                  backgroundColor: "rgba(255,255,255,0.08)",
                  border: "2px solid rgba(196, 181, 253, 0.25)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  opacity: p,
                  transform: `translateY(${(1 - p) * 20}px)`,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                  <Icon size={28} color="#5EEAD4" />
                  <span style={{ fontFamily: BRAND.fonts.title, fontSize: 32, fontWeight: 700, color: "#FFFFFF" }}>
                    {s.label}
                  </span>
                </div>
                <span style={{ fontFamily: BRAND.fonts.mono, fontSize: 20, color: "#C4B5FD" }}>
                  CUSTOM BUILT
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/** Beat 7 (1426..1580f): Instagram Follow @parotdevs interaction + PixelFX Confetti. */
export const SceneFollowCTA: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const cardEnter = spring({ frame, fps, config: SPRING.crisp });
  const clickFrame = 15; // Global ~1440 -> synced with click.wav + "parotdevs"
  const clicked = frame >= clickFrame;
  const pressed = frame >= clickFrame - 3 && frame <= clickFrame + 4;
  const btnPop = spring({ frame: Math.max(0, frame - clickFrame), fps, config: SPRING.crisp });

  const curX = interpolate(frame, [0, clickFrame], [730, 520], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE.land,
  });
  const curY = interpolate(frame, [0, clickFrame], [540, 392], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE.land,
  });

  return (
    <div style={STAGE_WRAP}>
      <EyebrowPill label="INSTAGRAM · @PAROTDEVS" />

      <div
        style={{
          marginTop: 48,
          width: "100%",
          padding: "56px 40px",
          borderRadius: 36,
          backgroundColor: "#FFFFFF",
          border: `4px solid ${BRAND.text}`,
          boxShadow: "0 28px 60px rgba(30,25,46,0.16)",
          position: "relative",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
          transform: `scale(${0.92 + 0.08 * cardEnter})`,
          opacity: cardEnter,
        }}
      >
        <div
          style={{
            width: 112,
            height: 112,
            borderRadius: 999,
            background: `linear-gradient(135deg, ${BRAND.accent}, ${BRAND.accent2})`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: BRAND.fonts.title,
            fontSize: 54,
            fontWeight: 800,
            color: "#FFFFFF",
            marginBottom: 22,
          }}
        >
          P
        </div>

        <div
          style={{
            fontFamily: BRAND.fonts.title,
            fontSize: 64,
            fontWeight: 800,
            color: BRAND.text,
            letterSpacing: "-0.03em",
          }}
        >
          @parotdevs
        </div>

        <div
          style={{
            fontFamily: BRAND.fonts.body,
            fontSize: 30,
            color: `${BRAND.text}AA`,
            marginTop: 10,
            marginBottom: 38,
          }}
        >
          Automation · Dev Workflows · Clean Systems
        </div>

        <div
          style={{
            padding: "22px 66px",
            borderRadius: 999,
            backgroundColor: clicked ? BRAND.accent2 : BRAND.accent,
            color: "#FFFFFF",
            fontFamily: BRAND.fonts.title,
            fontSize: 38,
            fontWeight: 800,
            display: "flex",
            alignItems: "center",
            gap: 14,
            boxShadow: clicked
              ? "0 16px 34px rgba(13, 148, 136, 0.35)"
              : "0 16px 34px rgba(109, 40, 217, 0.35)",
            transform: `scale(${clicked ? 1 + (1 - btnPop) * 0.14 : 1})`,
          }}
        >
          {clicked ? (
            <>
              <CheckCircle2 size={36} color="#FFFFFF" strokeWidth={2.8} />
              Following
            </>
          ) : (
            "Follow"
          )}
        </div>

        <div
          style={{
            marginTop: 28,
            fontFamily: BRAND.fonts.mono,
            fontSize: 22,
            color: BRAND.accent,
            fontWeight: 600,
          }}
        >
          DM "AUTOMATE" OR CHECK BIO FOR CUSTOM BUILDS
        </div>

        {clicked && (
          <div style={{ position: "absolute", top: -210, left: "50%", transform: "translateX(-50%)" }}>
            <PixelFxSprite
              sheetSrc="pixelfx/confetti.png"
              frameWidth={200}
              frameHeight={140}
              columns={9}
              totalFrames={103}
              sheetWidth={1800}
              sheetHeight={1680}
              scale={3.0}
            />
          </div>
        )}

        <PointerCursor x={curX} y={curY} pressed={pressed} />
      </div>
    </div>
  );
};
