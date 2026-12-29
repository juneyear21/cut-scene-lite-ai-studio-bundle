// What a written language changes in the caption. None of it is taste: it is how the script is set.
// reel.json "lang" is a BCP 47 tag ("es-MX", "ja-JP"); unset, or any English, means the engine exactly as it was.
export const langBase = (lang?: string) => (lang ?? "en").toLowerCase().split("-")[0];
export const english = (lang?: string) => langBase(lang) === "en";

/** written without spaces: caption.txt puts a space between the units that appear one by one, the screen shows none */
export const unspaced = (lang?: string) => ["ja", "zh", "yue", "th", "lo", "km", "my"].includes(langBase(lang));
export const rtl = (lang?: string) => ["ar", "he", "fa", "ur"].includes(langBase(lang));
/** in a right-to-left line, neighbouring Latin words ("Ken Kocienda", "Core i5") read left to right: the runs of 2 or more */
export const latinRuns = (words: string[]): number[][] => {
  const latin = (w: string) => /[A-Za-z0-9]/.test(w) && !/[\u0590-\u08ff\ufb1d-\ufefc]/.test(w);
  const runs: number[][] = [];
  words.forEach((w, i) => {
    if (latin(w) && i > 0 && latin(words[i - 1]) && !/[,.;:!?\u060c\u061b\u061f]$/.test(words[i - 1])) runs[runs.length - 1].push(i);
    else runs.push([i]);
  });
  return runs;
};
/** letters that join, or marks that stack: any letter-spacing pulls them apart */
export const joined = (lang?: string) => ["ar", "fa", "ur", "hi", "mr", "ne", "bn", "th", "lo", "km", "my"].includes(langBase(lang));
