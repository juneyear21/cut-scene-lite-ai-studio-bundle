// The caption engine: the one layer every reel shares unchanged.
// One word per spoken word. A word that has not been said does not exist. The active word is bold and full ink,
// said words go regular and grey in one frame, the line re-centres in one frame, the new word resolves from blur in
// place. One key word per block stays bold and yellow (theme.marker).
import React, { useMemo } from "react";
import { Easing, interpolateColors, useCurrentFrame } from "remotion";
import { measureText } from "@remotion/layout-utils";
import { useReel } from "./context";
import { useLightness } from "./Ground";
import { prog, ease } from "./moves";
import type { Block, Timeline } from "./timeline";
import type { Theme } from "../theme";
import { english, joined, latinRuns, rtl, unspaced } from "./lang";

// cut: a word wider than the line, its seam marked with a hyphen in caption.txt, ends line one at `at` and opens line two
type Laid = { lines: number[][]; space: number; cut?: { i: number; at: number } };
const EMOJI_W = 1.34; // emoji box + its gap, in ems
const KEY_PAD = 10; // a key word keeps clear of its neighbours so the box never touches them
// with marker.pillPad set, the pill reaches pillPad past the word and the word keeps pillPad + PILL_GAP clear
const PILL_GAP = 8;
const keyPad = (mk: { style: string; pillPad?: number }, lang?: string) => (mk.style === "color" ? 0 : mk.style === "pill" && mk.pillPad != null ? mk.pillPad + PILL_GAP : unspaced(lang) ? KEY_PAD + 10 : KEY_PAD);

function layout(block: Block, tl: Timeline, t: Theme, lang?: string): Laid {
  // English measures as it always did; another language measures with the whole font list, its own face included
  const m = (text: string) =>
    english(lang)
      ? measureText({ text, fontFamily: t.font.caption.split(",")[0], fontSize: t.caption.size, fontWeight: "700", validateFontIsLoaded: true }).width
      : measureText({ text, fontFamily: t.font.caption, fontSize: t.caption.size, fontWeight: "700" }).width;
  const space = unspaced(lang) ? 0 : m("a a") - m("aa");
  const widths = block.words.map((i) => m(tl.words[i].w) * (tl.words[i].key ? t.marker.keyScale ?? 1 : 1) + (tl.words[i].emoji ? t.caption.size * EMOJI_W : 0) + (tl.words[i].key ? 2 * keyPad(t.marker, lang) : 0));
  const span = (a: number, b: number) => widths.slice(a, b).reduce((s, w) => s + w, 0) + space * Math.max(0, b - a - 1);
  const n = widths.length;
  let lines: number[][] = [block.words];
  if (block.br !== undefined) {
    const k = block.words.indexOf(block.br);
    lines = [block.words.slice(0, k), block.words.slice(k)];
    if (Math.max(span(0, k), span(k, n)) > t.caption.wrap) lines.push([]); // an authored line that does not fit is an error too
  } else if (span(0, n) > t.caption.wrap) {
    // two balanced lines, like text-wrap: balance: the break that keeps the wider line narrowest
    let best = -1;
    for (let k = 1; k < n; k++) {
      const wide = Math.max(span(0, k), span(k, n));
      if (wide <= t.caption.wrap && (best < 0 || wide < Math.max(span(0, best), span(best, n)))) best = k;
    }
    lines = best < 0 ? [block.words, [], []] : [block.words.slice(0, best), block.words.slice(best)];
  }
  if (lines.length > t.caption.maxLines && !english(lang) && block.br === undefined) {
    // another language: a word wider than the line breaks after a hyphen the writer put in it ("Schwerkraft-Batterie"),
    // its box on both parts; the hyphen that keeps the wider line narrowest
    let best = { k: -1, at: 0, wide: Infinity };
    for (let k = 0; k < n; k++) {
      const w = tl.words[block.words[k]];
      if (widths[k] <= t.caption.wrap) continue;
      const extra = widths[k] - m(w.w), emoji = w.emoji ? t.caption.size * EMOJI_W : 0; // key padding (+ emoji, line one only)
      for (let at = w.w.indexOf("-") + 1; at > 0 && at < w.w.length; at = w.w.indexOf("-", at) + 1) {
        const wide = Math.max(span(0, k) + (k ? space : 0) + m(w.w.slice(0, at)) + extra, m(w.w.slice(at)) + extra - emoji + (k + 1 < n ? space : 0) + span(k + 1, n));
        if (wide <= t.caption.wrap && wide < best.wide) best = { k, at, wide };
      }
    }
    if (best.k >= 0) return { lines: [block.words.slice(0, best.k + 1), block.words.slice(best.k)], space, cut: { i: block.words[best.k], at: best.at } };
  }
  if (lines.length > t.caption.maxLines) {
    const text = block.words.map((i) => tl.words[i].w).join(" ");
    throw new Error(`caption block ${block.index} needs ${lines.length} lines ("${text}"). Break it in caption.txt: two lines is the limit.`);
  }
  return { lines, space };
}

const Marker: React.FC<{ at: number; ink: string }> = ({ at, ink }) => {
  const { theme } = useReel();
  const f = useCurrentFrame();
  const mk = theme.marker;
  const meas = theme.motion === "measured";
  const p = prog(f, at, mk.drawFrames, ease.linear);
  if (mk.style === "none" || mk.style === "color" || f < at) return null;
  const box: React.CSSProperties = meas
    ? { position: "absolute", left: -12, right: -12, top: 0, bottom: -2 }
    : { position: "absolute", left: -12, right: -12, top: 0, bottom: -2, opacity: p, transform: `scale(${0.94 + 0.06 * p})` };
  const fill = (color: string, opacity: number, radius = 0) => <span style={{ position: "absolute", inset: 0, background: color, opacity, borderRadius: radius }} />;
  if (mk.style === "pill") return <span style={{ ...box, opacity: p, left: -(mk.pillPad ?? 26), right: -(mk.pillPad ?? 26) }}>{fill(ink, 0.1, 999)}</span>;
  const dot = (pos: React.CSSProperties, k = 1) => (
    <span style={{ position: "absolute", width: mk.handle, height: mk.handle, borderRadius: 999, background: mk.color, border: "3px solid #fff", boxSizing: "border-box", transform: `scale(${k.toFixed(3)})`, ...pos }} />
  );
  const h = mk.handle / 2 + mk.stroke / 2;
  if (!meas) {
    return (
      <span style={{ ...box, border: `${mk.stroke}px solid ${mk.color}` }}>
        {fill(mk.color, mk.fill)}
        {dot({ left: -h, top: -h })}
        {dot({ right: -h, bottom: -h })}
      </span>
    );
  }
  // measured: four staged beats over 200 ms. Handles pop from 0.36, then the horizontal rules with a small
  // overshoot, then the verticals three frames later, then the fill ramps underneath. Drawing it reads as
  // selecting; the whole box appearing at once reads as a label.
  const hand = prog(f, at, 3, Easing.out(Easing.back(1.2)));
  const horiz = prog(f, at + 2, 5, ease.out);
  const vert = prog(f, at + 5, 5, ease.out);
  const wash = prog(f, at + 3, 11, ease.out);
  const rule = (o: React.CSSProperties, k: number, axis: "x" | "y") => (
    <span style={{ position: "absolute", background: mk.color, transform: axis === "x" ? `scaleX(${k.toFixed(3)})` : `scaleY(${k.toFixed(3)})`, ...o }} />
  );
  return (
    <span style={box}>
      {fill(mk.color, mk.fill * wash)}
      {rule({ left: 0, right: 0, top: 0, height: mk.stroke }, horiz, "x")}
      {rule({ left: 0, right: 0, bottom: 0, height: mk.stroke }, horiz, "x")}
      {rule({ top: 0, bottom: 0, left: 0, width: mk.stroke }, vert, "y")}
      {rule({ top: 0, bottom: 0, right: 0, width: mk.stroke }, vert, "y")}
      {dot({ left: -h, top: -h }, 0.36 + 0.64 * hand)}
      {dot({ right: -h, bottom: -h }, 0.36 + 0.64 * hand)}
    </span>
  );
};

const WordSpan: React.FC<{ i: number; active: boolean; ink: string; keyInk: string; spoken: string; space: number; last: boolean; text?: string; tail?: boolean }> = ({ i, active, ink, keyInk, spoken, space, last, text, tail }) => {
  const { theme, tl, lang } = useReel();
  const f = useCurrentFrame();
  const w = tl.words[i];
  const c = theme.caption;
  const m = theme.motion === "measured";
  // measured: ease-out, not linear. The reference resolves 0.28 / 0.70 / 0.87 / 0.94 / 1.00 over five frames,
  // and the word drops the last 13 px into place rather than appearing at rest.
  const p = prog(f, w.f, c.blurInFrames + (m ? 1 : 0), m ? ease.out : ease.linear);
  const dy = m ? (1 - p) * 13 : 0;
  const strong = active || !!w.key;
  const e = prog(f, w.f, 5, ease.back); // the emoji opens the line as it grows
  return (
    <span data-word-id={(w as any).edit?.id} style={{ display: "inline-flex", alignItems: "center", marginInlineEnd: last ? 0 : space, ...(w as any).edit?.css }}>
      {w.emoji && !tail && (
        // measured: the advance width is reserved at layout, so a growing emoji never reflows the line
        <span style={{ display: "inline-block", width: c.size * EMOJI_W * (m ? 1 : Math.min(1, e)), fontSize: c.size * 1.1, transform: `scale(${e})`, transformOrigin: m ? "center" : "left center", lineHeight: 1, opacity: m ? Math.min(1, e) : 1 }}>
          {w.emoji}
        </span>
      )}
      <span style={{ position: "relative", display: "inline-block", margin: w.key ? `0 ${keyPad(theme.marker, lang)}px` : undefined, fontWeight: strong ? 700 : 400, fontSize: w.key && theme.marker.keyScale ? c.size * theme.marker.keyScale : undefined, color: (w as any).edit?.css?.color ?? (w.key ? keyInk : strong ? ink : spoken), opacity: p, filter: p < 1 ? `blur(${(1 - p) * c.blurPx}px)` : undefined, transform: dy ? `translateY(${dy.toFixed(2)}px)` : undefined }}>
        {w.key && <Marker at={w.f + theme.marker.delayFrames} ink={ink} />}
        <span style={{ position: "relative" }}>{text ?? w.w}</span>
      </span>
    </span>
  );
};

export const Caption: React.FC = () => {
  const { theme, tl, lang } = useReel();
  const f = useCurrentFrame();
  const k = useLightness();
  const laid = useMemo(() => tl.blocks.map((b) => layout(b, tl, theme, lang)), [tl, theme, lang]);
  const block = tl.blocks.find((b) => f >= b.from && f < b.to);
  if (!block) return null;
  const c = theme.caption;
  const { dark, light } = theme.grounds;
  const ink = interpolateColors(k, [0, 1], [dark.ink, light.ink]);
  const spoken = interpolateColors(k, [0, 1], [dark.spoken, light.spoken]);
  const keyInk = theme.marker.style === "color" ? interpolateColors(k, [0, 1], [theme.marker.color, theme.marker.colorLight]) : ink;
  const { lines, space, cut } = laid[block.index];
  const shown = block.words.filter((i) => f >= tl.words[i].f);
  const activeIdx = shown[shown.length - 1];
  // every block clears before the next one; the last one never does, so the final frame still reads
  const last = block.index === tl.blocks.length - 1;
  // measured: a block clears on opacity alone, ease-in, no blur and no travel, then one empty frame
  const meas = theme.motion === "measured";
  const out = last ? 0 : prog(f, block.to - c.clearFrames, c.clearFrames, meas ? ease.in : ease.linear);
  return (
    <div
      style={{
        position: "absolute", left: 0, width: 1080, top: block.slot === "top" ? c.top : c.bottom,
        fontFamily: theme.font.caption, fontSize: c.size, lineHeight: `${c.lineHeight}px`, letterSpacing: joined(lang) ? 0 : "-0.01em", direction: rtl(lang) ? "rtl" : undefined,
        textShadow: k < 0.5 ? c.shadow : undefined,
        opacity: 1 - out, filter: !meas && out > 0 ? `blur(${out * 8}px)` : undefined,
      }}
    >
      {lines.map((line, li) => {
        const vis = line.filter((i) => shown.includes(i));
        return (
          <div key={li} style={{ display: "flex", justifyContent: "center", height: c.lineHeight, whiteSpace: "nowrap" }}>
            {(rtl(lang) ? latinRuns(vis.map((i) => tl.words[i].w)) : vis.map((_, n) => [n])).map((run) => {
              const end = run[run.length - 1] === vis.length - 1;
              const word = (n: number, last: boolean) => {
                const i = vis[n];
                return (
                  <WordSpan key={i} i={i} active={i === activeIdx} ink={ink} keyInk={keyInk} spoken={spoken} space={space} last={last}
                    {...(cut?.i === i ? { text: li === 0 ? tl.words[i].w.slice(0, cut.at) : tl.words[i].w.slice(cut.at), tail: li > 0 } : {})} />
                );
              };
              if (run.length === 1) return word(run[0], end);
              return (
                <span key={vis[run[0]]} style={{ display: "inline-flex", marginInlineEnd: end ? 0 : space }}>
                  <span style={{ display: "inline-flex", direction: "ltr" }}>{run.map((n, k) => word(n, k === run.length - 1))}</span>
                </span>
              );
            })}
          </div>
        );
      })}
    </div>
  );
};
