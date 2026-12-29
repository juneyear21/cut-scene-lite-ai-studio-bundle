// Fonts a theme may name. To use another face: load it here, then set theme.font in the reel's reel.json.
import { loadFont as figtree } from "@remotion/google-fonts/Figtree";
import { loadFont as inter } from "@remotion/google-fonts/Inter";
import { loadFont as jetbrains } from "@remotion/google-fonts/JetBrainsMono";
import { loadFont as poppins } from "@remotion/google-fonts/Poppins";
import type { Theme } from "./theme";
import { english, langBase } from "./engine/lang";

const opts = { subsets: ["latin" as const] };
export const fontsReady = Promise.all([
  figtree("normal", { weights: ["400", "700"], ...opts }).waitUntilDone(),
  inter("normal", { weights: ["400", "500", "600", "700"], ...opts }).waitUntilDone(),
  jetbrains("normal", { weights: ["400", "700"], ...opts }).waitUntilDone(),
  poppins("normal", { weights: ["400", "700"], subsets: ["latin", "latin-ext", "devanagari"], ignoreTooManyRequestsWarning: true }).waitUntilDone(), // the 2.5D caption
]);

// A reel in any language but English also loads Latin Extended (Turkish ş ğ İ, Polish, Czech). An English reel keeps
// exactly the faces it was made with: some draw signs from that range (₹ ₩ ł) and they must not change.
const ext = { subsets: ["latin-ext" as const], ignoreTooManyRequestsWarning: true };
const latinExt = () => Promise.all([
  figtree("normal", { weights: ["400", "700"], ...ext }).waitUntilDone(),
  inter("normal", { weights: ["400", "500", "600", "700"], ...ext }).waitUntilDone(),
  jetbrains("normal", { weights: ["400", "700"], ...ext }).waitUntilDone(),
]);

// Figtree has no letters outside Latin. A language that needs them loads one face, only when the reel is in it;
// Figtree stays first for the Latin brand names inside the line.
const w = { weights: ["400", "700"] as ("400" | "700")[], ignoreTooManyRequestsWarning: true };
const FACES: Record<string, { family: string; load: () => Promise<unknown> }> = {
  ar: { family: "Noto Sans Arabic", load: async () => (await import("@remotion/google-fonts/NotoSansArabic")).loadFont("normal", w).waitUntilDone() },
  ja: { family: "Noto Sans JP", load: async () => (await import("@remotion/google-fonts/NotoSansJP")).loadFont("normal", w).waitUntilDone() },
  hi: { family: "Noto Sans Devanagari", load: async () => (await import("@remotion/google-fonts/NotoSansDevanagari")).loadFont("normal", w).waitUntilDone() },
  ko: { family: "Noto Sans KR", load: async () => (await import("@remotion/google-fonts/NotoSansKR")).loadFont("normal", w).waitUntilDone() },
  zh: { family: "Noto Sans SC", load: async () => (await import("@remotion/google-fonts/NotoSansSC")).loadFont("normal", w).waitUntilDone() },
  th: { family: "Noto Sans Thai", load: async () => (await import("@remotion/google-fonts/NotoSansThai")).loadFont("normal", w).waitUntilDone() },
};
export const loadFor = (lang?: string): Promise<unknown> =>
  english(lang) ? Promise.resolve() : Promise.all([latinExt(), FACES[langBase(lang)]?.load()]);
export const captionFont = (t: Theme, lang?: string): Theme => {
  const face = FACES[langBase(lang)];
  // scripts that reach far above and below the Latin line (Arabic dots and descenders, Devanagari vowel signs, Thai
  // tone marks) need taller lines, or line one's marks touch line two's key-word box
  const tall = ["ar", "fa", "ur", "hi", "mr", "ne", "bn", "th"].includes(langBase(lang));
  const out = face ? { ...t, font: { ...t.font, caption: `Figtree, '${face.family}', sans-serif`, ui: `Inter, '${face.family}', sans-serif` } } : t;
  return tall ? { ...out, caption: { ...out.caption, lineHeight: 98 } } : out;
};
