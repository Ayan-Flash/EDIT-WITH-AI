import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { BRAND, EASE, SPRING } from "../../brand/tokens";
import { ArchNode, PacketConnector, STAGE_BOX, usePopScale } from "./StagePrimitives";
import { BEATS } from "./timing";

/** Beat 1 (0..4.1s): 7-char hook + billions ticker. */
export const SceneHook: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: SPRING.crisp });
  const billionsShift = frame >= BEATS.hookBillions;
  const clickCount = billionsShift
    ? Math.min(
        2.4,
        interpolate(frame - BEATS.hookBillions, [0, 38], [0.1, 2.4], {
          extrapolateRight: "clamp",
          easing: EASE.land,
        }),
      ).toFixed(1)
    : "0.0";

  return (
    <div style={{ ...STAGE_BOX, gap: 36 }}>
      <div
        style={{
          fontFamily: BRAND.fonts.mono,
          fontSize: 26,
          fontWeight: 600,
          color: BRAND.accent,
          backgroundColor: `${BRAND.accent}14`,
          border: `2px solid ${BRAND.accent}44`,
          padding: "10px 24px",
          borderRadius: 999,
          transform: `translateY(${(1 - enter) * 16}px)`,
        }}
      >
        sho.rt/1L9zO9P
      </div>

      <div
        style={{
          fontFamily: BRAND.fonts.title,
          fontWeight: 800,
          fontSize: 94,
          lineHeight: 1.03,
          textAlign: "center",
          color: BRAND.text,
          letterSpacing: "-0.03em",
        }}
      >
        7 chars.
        <br />
        <span style={{ color: BRAND.accent }}>Billions</span> of clicks.
      </div>

      <div
        style={{
          width: "100%",
          padding: "26px 32px",
          borderRadius: 22,
          backgroundColor: "#FFFFFF",
          border: `3px solid ${BRAND.text}`,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div>
          <div
            style={{
              fontFamily: BRAND.fonts.mono,
              fontSize: 22,
              color: `${BRAND.text}88`,
            }}
          >
            THROUGHPUT
          </div>
          <div
            style={{
              fontFamily: BRAND.fonts.title,
              fontWeight: 800,
              fontSize: 48,
              color: billionsShift ? BRAND.accent : BRAND.text,
            }}
          >
            {clickCount}B+ redirects
          </div>
        </div>
        <div
          style={{
            fontFamily: BRAND.fonts.mono,
            fontSize: 24,
            fontWeight: 700,
            padding: "10px 18px",
            borderRadius: 12,
            backgroundColor: billionsShift ? `${BRAND.accent2}1F` : `${BRAND.text}10`,
            color: billionsShift ? BRAND.accent2 : BRAND.text,
          }}
        >
          {billionsShift ? "0 CRASHES" : "SYSTEM DESIGN"}
        </div>
      </div>
    </div>
  );
};

/** Beat 2 (4.1..15.5s): User URL -> Load Balancer -> 3 Stateless App Servers. */
export const SceneWriteLoadBalancer: React.FC = () => {
  const frame = useCurrentFrame();
  const abs = frame + BEATS.writeStart;

  const lbVisible = abs >= BEATS.writeLB - 20;
  const serversVisible = abs >= BEATS.writeSpread - 8;
  const p1 = interpolate(abs, [BEATS.writeStart + 25, BEATS.writeLB + 10], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const p2 = interpolate(abs, [BEATS.writeSpread, BEATS.writeSpread + 45], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const activeServerIdx = serversVisible
    ? Math.floor((abs - BEATS.writeSpread) / 22) % 3
    : -1;

  return (
    <div style={{ ...STAGE_BOX, gap: 0 }}>
      <ArchNode
        title="1. User (Write Request)"
        subtitle="shop.example.com/items?ref=summer&utm=ig..."
        accent="ink"
        scale={usePopScale(0)}
      />

      <PacketConnector
        active={lbVisible}
        progress={p1}
        label="POST /shorten (120 chars)"
        color={BRAND.accent}
        height={86}
      />

      <ArchNode
        title="2. Load Balancer"
        subtitle="Spreads traffic evenly · Zero single bottleneck"
        accent="violet"
        dimmed={!lbVisible}
      />

      <PacketConnector
        active={serversVisible}
        progress={p2}
        label="Round-robin / Least-conn"
        color={BRAND.accent2}
        height={86}
      />

      <div
        style={{
          width: "100%",
          display: "flex",
          gap: 16,
          opacity: serversVisible ? 1 : 0.25,
        }}
      >
        {["App Server 1", "App Server 2", "App Server 3"].map((srv, idx) => {
          const isHot = idx === activeServerIdx;
          return (
            <div
              key={srv}
              style={{
                flex: 1,
                padding: "20px 14px",
                borderRadius: 18,
                backgroundColor: isHot ? `${BRAND.accent}18` : "#FFFFFF",
                border: `3px solid ${isHot ? BRAND.accent : BRAND.text}`,
                textAlign: "center",
              }}
            >
              <div
                style={{
                  fontFamily: BRAND.fonts.title,
                  fontWeight: 800,
                  fontSize: 27,
                  color: BRAND.text,
                }}
              >
                {srv}
              </div>
              <div
                style={{
                  fontFamily: BRAND.fonts.mono,
                  fontSize: 20,
                  marginTop: 6,
                  color: isHot ? BRAND.accent : `${BRAND.text}77`,
                }}
              >
                Stateless
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** Beat 3 (15.5..25.1s): 0-9 + a-z + A-Z = 62 -> 62^7 = 3.52T links. */
export const SceneBase62Math: React.FC = () => {
  const frame = useCurrentFrame();
  const abs = frame + BEATS.base62Start;
  const show62 = abs >= BEATS.base62Count - 18;
  const showPow = abs >= BEATS.base62Power - 6;

  const groups = [
    { range: "0 – 9", count: "10", delay: 18 },
    { range: "a – z", count: "26", delay: 34 },
    { range: "A – Z", count: "26", delay: 50 },
  ];

  return (
    <div style={{ ...STAGE_BOX, gap: 28 }}>
      <div
        style={{
          fontFamily: BRAND.fonts.title,
          fontWeight: 800,
          fontSize: 56,
          color: BRAND.text,
          textAlign: "center",
        }}
      >
        Why 7 characters?
      </div>

      <div style={{ width: "100%", display: "flex", gap: 18 }}>
        {groups.map((g) => {
          const visible = frame >= g.delay;
          return (
            <div
              key={g.range}
              style={{
                flex: 1,
                padding: "24px 14px",
                borderRadius: 20,
                backgroundColor: "#FFFFFF",
                border: `3px solid ${visible ? BRAND.text : `${BRAND.text}22`}`,
                textAlign: "center",
                opacity: visible ? 1 : 0.25,
              }}
            >
              <div
                style={{
                  fontFamily: BRAND.fonts.mono,
                  fontSize: 34,
                  fontWeight: 600,
                  color: BRAND.accent,
                }}
              >
                {g.range}
              </div>
              <div
                style={{
                  fontFamily: BRAND.fonts.body,
                  fontSize: 26,
                  fontWeight: 700,
                  marginTop: 8,
                  color: BRAND.text,
                }}
              >
                {g.count} chars
              </div>
            </div>
          );
        })}
      </div>

      <div
        style={{
          width: "100%",
          padding: "26px 32px",
          borderRadius: 22,
          backgroundColor: show62 ? BRAND.text : `${BRAND.text}14`,
          color: show62 ? "#F4F2EC" : BRAND.text,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          opacity: show62 ? 1 : 0.3,
        }}
      >
        <span style={{ fontFamily: BRAND.fonts.mono, fontSize: 34 }}>
          10 + 26 + 26
        </span>
        <span
          style={{
            fontFamily: BRAND.fonts.title,
            fontWeight: 800,
            fontSize: 48,
            color: "#C4B5FD",
          }}
        >
          = 62 symbols
        </span>
      </div>

      <div
        style={{
          width: "100%",
          padding: "32px",
          borderRadius: 24,
          backgroundColor: showPow ? `${BRAND.accent}16` : "#FFFFFF",
          border: `3px solid ${showPow ? BRAND.accent : `${BRAND.text}25`}`,
          textAlign: "center",
          opacity: showPow ? 1 : 0.2,
        }}
      >
        <div
          style={{
            fontFamily: BRAND.fonts.mono,
            fontSize: 38,
            fontWeight: 600,
            color: BRAND.text,
          }}
        >
          62⁷ = 3,521,614,606,208
        </div>
        <div
          style={{
            fontFamily: BRAND.fonts.title,
            fontWeight: 800,
            fontSize: 58,
            color: BRAND.accent,
            marginTop: 10,
          }}
        >
          3.52 TRILLION LINKS
        </div>
      </div>
    </div>
  );
};

/** Beat 4 (25.1..32.5s): MD5 hash collision trap inside Fira Code window. */
export const SceneMd5Trap: React.FC = () => {
  const frame = useCurrentFrame();
  const collide = frame >= 65;

  const lines = [
    { text: "const hash = md5(longUrl);", err: false, at: 0 },
    { text: "const code = hash.slice(0, 7);", err: false, at: 24 },
    { text: "// as table grows -> collision!", err: true, at: 65 },
    { text: "ERR_KEY_EXISTS: retry DB read", err: true, at: 108 },
  ];

  return (
    <div style={{ ...STAGE_BOX, gap: 28 }}>
      <div
        style={{
          fontFamily: BRAND.fonts.title,
          fontWeight: 800,
          fontSize: 52,
          color: BRAND.text,
          textAlign: "center",
        }}
      >
        Why <span style={{ color: "#DC2626" }}>MD5 slicing</span> fails
      </div>

      <div
        style={{
          width: "100%",
          backgroundColor: BRAND.text,
          borderRadius: 24,
          border: `3px solid ${collide ? "#DC2626" : BRAND.text}`,
          overflow: "hidden",
          boxShadow: "0 20px 50px rgba(30, 25, 46, 0.18)",
        }}
      >
        <div
          style={{
            padding: "18px 26px",
            borderBottom: "1px solid rgba(244,242,236,0.14)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span style={{ fontFamily: BRAND.fonts.mono, fontSize: 22, color: "#F4F2ECAA" }}>
            shorten-naive.ts
          </span>
          <span
            style={{
              fontFamily: BRAND.fonts.mono,
              fontSize: 20,
              color: collide ? "#FCA5A5" : BRAND.accent2,
            }}
          >
            {collide ? "COLLISION DETECTED" : "RUNNING"}
          </span>
        </div>

        <div
          style={{
            padding: "30px 26px",
            display: "flex",
            flexDirection: "column",
            gap: 18,
            fontFamily: BRAND.fonts.mono,
            fontSize: 26,
          }}
        >
          {lines.map((l, idx) => {
            if (frame < l.at) return null;
            return (
              <div
                key={idx}
                style={{
                  padding: "12px 16px",
                  borderRadius: 12,
                  backgroundColor: l.err
                    ? "rgba(220, 38, 38, 0.25)"
                    : "rgba(255, 255, 255, 0.05)",
                  borderLeft: `4px solid ${l.err ? "#EF4444" : BRAND.accent}`,
                  color: l.err ? "#FECACA" : "#F4F2EC",
                }}
              >
                {l.text}
              </div>
            );
          })}
        </div>
      </div>

      {collide && (
        <div
          style={{
            fontFamily: BRAND.fonts.mono,
            fontSize: 28,
            fontWeight: 600,
            color: "#991B1B",
            backgroundColor: "#FEE2E2",
            border: "2px solid #DC2626",
            padding: "14px 28px",
            borderRadius: 16,
          }}
        >
          Extra DB lookup on every write!
        </div>
      )}
    </div>
  );
};
