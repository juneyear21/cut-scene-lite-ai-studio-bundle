// The progress line, on a reel whose reel.json says "progress": true: 3 px flush with the bottom edge, a
// faint track filling left to right at a steady speed in the caption's key-word yellow, full on the last frame. The
// reel's own rider (scenes map key "__rider": a small flat drawing of its main object, about 20 px tall, with its own
// gentle motion) sits on the line with its front at the tip, always inside the frame. On a light scene the track goes
// faint black and the fill the darker yellow, cross-fading with the ground.
import React from "react";
import { interpolateColors, useCurrentFrame, useVideoConfig } from "remotion";
import { useLightness } from "./Ground";
import { useReel } from "./context";
import { W, H } from "../theme";

export const LINE = 3;
const TRACK = ["rgba(255,255,255,0.22)", "rgba(0,0,0,0.22)"];
const FILL = ["#FFD60A", "#C98700"];
const GLOW = ["rgba(255,214,10,0.45)", "rgba(201,135,0,0.35)"];

// a ground counts as light by its colour, not its name: a reel may repaint "dark" light (chenab-light-test)
const isLight = (hex: string) => {
  const n = parseInt(hex.replace("#", "").slice(0, 6), 16);
  return 0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255) > 128 ? 1 : 0;
};

/** a rider is a component; set `Rider.width` (px) so its front lands on the tip */
export type Rider = React.FC & { width?: number };

export const Progress: React.FC<{ rider?: Rider }> = ({ rider: R }) => {
  const f = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const { grounds } = useReel().theme;
  const m = useLightness();
  const k = isLight(grounds.dark.bg) * (1 - m) + isLight(grounds.light.bg) * m;
  const c = (pair: string[]) => interpolateColors(k, [0, 1], pair);
  const tip = W * Math.min(1, f / Math.max(1, durationInFrames - 1));
  const rw = R?.width ?? 20;
  return (
    <>
      <div style={{ position: "absolute", left: 0, top: H - LINE, width: W, height: LINE, background: c(TRACK) }} />
      <div style={{ position: "absolute", left: 0, top: H - LINE, width: tip, height: LINE, background: c(FILL), boxShadow: `0 0 6px ${c(GLOW)}` }} />
      {R && (
        <div style={{ position: "absolute", left: Math.max(0, Math.min(W - rw, tip - rw)), bottom: LINE, width: rw, display: "flex", alignItems: "flex-end" }}>
          <R />
        </div>
      )}
    </>
  );
};
