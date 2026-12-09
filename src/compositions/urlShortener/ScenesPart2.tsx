import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { BRAND, EASE, SPRING } from "../../brand/tokens";
import { ArchNode, PacketConnector, STAGE_BOX } from "./StagePrimitives";
import { BEATS } from "./timing";

/** Beat 5 (32.5..39.7s): Distributed Counter -> Base62 -> 1L9zO9P. */
export const SceneCounterBase62: React.FC = () => {
  const frame = useCurrentFrame();
  const abs = frame + BEATS.counterStart;
  const showEncode = abs >= BEATS.counterEncode - 12;
  const showZero = abs >= BEATS.counterZero;

  const p1 = interpolate(frame, [8, 60], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div style={{ ...STAGE_BOX, gap: 0 }}>
      <ArchNode
        title="Counter Service"
        subtitle="Next unique ID: 100,000,000,001"
        accent="violet"
      />

      <PacketConnector
        active
        progress={p1}
        label="base62Encode(id)"
        color={BRAND.accent2}
        height={94}
      />

      <ArchNode
        title="Short Code Output"
        subtitle="sho.rt/1L9zO9P (exact 7 chars)"
        accent="teal"
        dimmed={!showEncode}
      />

      <div
        style={{
          marginTop: 34,
          width: "100%",
          display: "flex",
          gap: 16,
          opacity: showZero ? 1 : 0.15,
        }}
      >
        <div
          style={{
            flex: 1,
            padding: "20px",
            borderRadius: 18,
            backgroundColor: `${BRAND.accent2}18`,
            border: `3px solid ${BRAND.accent2}`,
            textAlign: "center",
            fontFamily: BRAND.fonts.title,
            fontWeight: 800,
            fontSize: 32,
            color: BRAND.text,
          }}
        >
          0 Collisions
        </div>
        <div
          style={{
            flex: 1,
            padding: "20px",
            borderRadius: 18,
            backgroundColor: `${BRAND.accent2}18`,
            border: `3px solid ${BRAND.accent2}`,
            textAlign: "center",
            fontFamily: BRAND.fonts.title,
            fontWeight: 800,
            fontSize: 32,
            color: BRAND.text,
          }}
        >
          0 Retries
        </div>
      </div>
    </div>
  );
};

/** Beat 6 (39.7..46.7s): Save to Indexed Database + Warm Redis Cache. */
export const SceneDbAndWarmCache: React.FC = () => {
  const frame = useCurrentFrame();
  const abs = frame + BEATS.dbStart;
  const warmCache = abs >= BEATS.dbWarmRedis - 16;

  return (
    <div style={{ ...STAGE_BOX, gap: 28 }}>
      <ArchNode
        title="App Server"
        subtitle='mapping: "1L9zO9P" -> "https://shop..."'
        accent="ink"
      />

      <div style={{ width: "100%", display: "flex", gap: 20 }}>
        <div style={{ flex: 1 }}>
          <ArchNode
            title="Database"
            subtitle="Postgres / DynamoDB (Indexed)"
            accent="teal"
          />
        </div>
        <div style={{ flex: 1 }}>
          <ArchNode
            title="Redis Cache"
            subtitle="In-memory RAM · Warm on write"
            accent="violet"
            dimmed={!warmCache}
          />
        </div>
      </div>

      <div
        style={{
          width: "100%",
          padding: "22px 28px",
          borderRadius: 20,
          backgroundColor: BRAND.text,
          color: "#F4F2EC",
          fontFamily: BRAND.fonts.mono,
          fontSize: 25,
          display: "flex",
          flexDirection: "column",
          gap: 10,
        }}
      >
        <div style={{ color: "rgba(244,242,236,0.55)" }}>
          // indexed_urls table
        </div>
        <div>
          key: <span style={{ color: "#C4B5FD" }}>"1L9zO9P"</span> | status:{" "}
          <span style={{ color: "#5EEAD4" }}>
            {warmCache ? "DB + REDIS WARMED" : "DB SAVED"}
          </span>
        </div>
      </div>
    </div>
  );
};

/** Beat 7 (46.7..52.0s): 100:1 Read-to-Write Ratio Bars. */
export const SceneReadRatio: React.FC = () => {
  const frame = useCurrentFrame();
  const abs = frame + BEATS.ratioStart;
  const hit100 = abs >= BEATS.ratioHundred - 15;
  const readPct = interpolate(
    frame,
    [15, Math.max(45, BEATS.ratioHundred - BEATS.ratioStart + 25)],
    [8, 100],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE.land },
  );

  return (
    <div style={{ ...STAGE_BOX, gap: 36, alignItems: "stretch" }}>
      <div
        style={{
          fontFamily: BRAND.fonts.title,
          fontWeight: 800,
          fontSize: 58,
          color: BRAND.text,
        }}
      >
        Read-Heavy Traffic
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontFamily: BRAND.fonts.body,
            fontSize: 34,
            fontWeight: 700,
          }}
        >
          <span>Writes (Shorten URL)</span>
          <span style={{ fontFamily: BRAND.fonts.mono, color: BRAND.accent2 }}>
            1x
          </span>
        </div>
        <div
          style={{
            width: "100%",
            height: 44,
            borderRadius: 14,
            backgroundColor: `${BRAND.text}14`,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: "6%",
              height: "100%",
              backgroundColor: BRAND.accent2,
              borderRadius: 14,
            }}
          />
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontFamily: BRAND.fonts.body,
            fontSize: 34,
            fontWeight: 700,
          }}
        >
          <span>Reads (User Clicks)</span>
          <span style={{ fontFamily: BRAND.fonts.mono, color: BRAND.accent }}>
            {Math.round(readPct)}x
          </span>
        </div>
        <div
          style={{
            width: "100%",
            height: 44,
            borderRadius: 14,
            backgroundColor: `${BRAND.text}14`,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: `${readPct}%`,
              height: "100%",
              backgroundColor: BRAND.accent,
              borderRadius: 14,
            }}
          />
        </div>
      </div>

      <div
        style={{
          padding: "24px 30px",
          borderRadius: 20,
          backgroundColor: hit100 ? `${BRAND.accent}18` : "#FFFFFF",
          border: `3px solid ${hit100 ? BRAND.accent : BRAND.text}`,
          fontFamily: BRAND.fonts.title,
          fontWeight: 800,
          fontSize: 42,
          textAlign: "center",
          color: hit100 ? BRAND.accent : BRAND.text,
        }}
      >
        100 : 1 Read-to-Write Ratio
      </div>
    </div>
  );
};

/** Beat 8 (52.0..66.0s): Full Read Path — User -> LB -> App Server -> Redis Hit vs DB Miss. */
export const SceneReadPath: React.FC = () => {
  const frame = useCurrentFrame();
  const abs = frame + BEATS.readStart;
  const isHitPhase = abs >= BEATS.readHit && abs < BEATS.readMiss;
  const isMissPhase = abs >= BEATS.readMiss;

  const topFlow = interpolate(frame, [0, 50], [0, 1], {
    extrapolateRight: "clamp",
  });
  const branchFlow = interpolate(frame, [60, 140], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div style={{ ...STAGE_BOX, gap: 0 }}>
      <ArchNode
        title="User Clicks sho.rt/1L9zO9P"
        subtitle="GET /1L9zO9P"
        accent="ink"
      />

      <PacketConnector
        active
        progress={topFlow}
        label="Route via Load Balancer"
        color={BRAND.accent}
        height={64}
      />

      <ArchNode
        title="Load Balancer → App Server"
        subtitle="Checks Redis memory first"
        accent="violet"
      />

      <PacketConnector
        active
        progress={branchFlow}
        label={isMissPhase ? "CACHE MISS -> Query DB" : "CACHE HIT -> < 1 ms"}
        color={isMissPhase ? "#D97706" : BRAND.accent2}
        height={72}
      />

      <div style={{ width: "100%", display: "flex", gap: 18 }}>
        <div style={{ flex: 1 }}>
          <ArchNode
            title="Redis Cache"
            subtitle={
              isMissPhase
                ? "Refilled from DB"
                : isHitPhase
                  ? "HIT · < 1 ms return!"
                  : "In-memory lookup"
            }
            accent="teal"
            dimmed={isMissPhase}
          />
        </div>
        <div style={{ flex: 1 }}>
          <ArchNode
            title="Database"
            subtitle={
              isMissPhase
                ? "Fallback read -> Refill"
                : isHitPhase
                  ? "Skipped (0 disk reads)"
                  : "Disk storage"
            }
            accent={isMissPhase ? "violet" : "ink"}
            dimmed={isHitPhase || !isMissPhase}
          />
        </div>
      </div>
    </div>
  );
};

/** Beat 9 (66.0..75.5s): 301 Browser Cached vs 302 Analytics Logged. */
export const SceneRedirectTrap: React.FC = () => {
  const frame = useCurrentFrame();
  const abs = frame + BEATS.redirectStart;
  const show301 = abs >= BEATS.redirect301 - 12;
  const show302 = abs >= BEATS.redirect302 - 12;

  return (
    <div style={{ ...STAGE_BOX, gap: 28 }}>
      <div
        style={{
          fontFamily: BRAND.fonts.title,
          fontWeight: 800,
          fontSize: 54,
          color: BRAND.text,
          textAlign: "center",
        }}
      >
        Redirect Status Trap
      </div>

      <ArchNode
        title="HTTP 301 · Moved Permanently"
        subtitle="Browser caches forever · Analytics = 0"
        accent={show301 && !show302 ? "error" : "ink"}
        dimmed={!show301 || show302}
      />

      <ArchNode
        title="HTTP 302 · Found (Temporary)"
        subtitle="Hits Load Balancer every click · Metrics logged"
        accent="teal"
        dimmed={!show302}
      />

      {show302 && (
        <div
          style={{
            padding: "16px 28px",
            borderRadius: 16,
            backgroundColor: BRAND.accent,
            color: "#FFFFFF",
            fontFamily: BRAND.fonts.mono,
            fontSize: 26,
            fontWeight: 600,
          }}
        >
          Use 302 for real click analytics
        </div>
      )}
    </div>
  );
};

/** Beat 10 (75.5..84.5s): Full architecture checklist + CTA. */
export const SceneSummary: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const abs = frame + BEATS.summaryStart;

  const items = [
    { label: "1. User → Load Balancer", sub: "Even traffic split", at: BEATS.summaryStart },
    { label: "2. Base62 → Database", sub: "3.52T unique IDs", at: BEATS.summaryBase62 },
    { label: "3. Redis Cache", sub: "< 1 ms on 100:1 reads", at: BEATS.summaryRedis },
    { label: "4. HTTP 302 Redirect", sub: "Full click analytics", at: BEATS.summary302 },
  ];

  const ctaEnter = spring({
    frame: Math.max(0, abs - BEATS.summaryCta),
    fps,
    config: SPRING.crisp,
  });

  return (
    <div style={{ ...STAGE_BOX, gap: 20 }}>
      {items.map((item) => {
        const active = abs >= item.at;
        return (
          <div
            key={item.label}
            style={{
              width: "100%",
              padding: "20px 26px",
              borderRadius: 20,
              backgroundColor: active ? "#FFFFFF" : "rgba(255,255,255,0.45)",
              border: `3px solid ${active ? BRAND.accent : `${BRAND.text}22`}`,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              opacity: active ? 1 : 0.35,
            }}
          >
            <span
              style={{
                fontFamily: BRAND.fonts.title,
                fontWeight: 800,
                fontSize: 33,
                color: BRAND.text,
              }}
            >
              {item.label}
            </span>
            <span
              style={{
                fontFamily: BRAND.fonts.mono,
                fontSize: 22,
                fontWeight: 600,
                color: BRAND.accent2,
              }}
            >
              {item.sub}
            </span>
          </div>
        );
      })}

      <div
        style={{
          marginTop: 18,
          padding: "20px 36px",
          borderRadius: 999,
          backgroundColor: BRAND.accent,
          color: "#FFFFFF",
          fontFamily: BRAND.fonts.title,
          fontWeight: 800,
          fontSize: 36,
          opacity: abs >= BEATS.summaryCta ? 1 : 0,
          transform: `scale(${0.92 + 0.08 * ctaEnter})`,
        }}
      >
        Follow for more System Design
      </div>
    </div>
  );
};
