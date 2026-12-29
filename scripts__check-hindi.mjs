#!/usr/bin/env node
// A 2.5D Hindi script, and its Roman caption.   node check-hindi.mjs <script.txt> [caption.txt]
// Prints one line per fault and exits 1; otherwise "ok". The rules are in the hindi-script skill.
import { readFileSync } from "node:fs";

// Zero times in twelve proven Hindi reels: how machine-written Hindi gives itself away.
const NEVER = ["दोस्तों", "आइए", "इस वीडियो", "क्या आप जानते हैं", "महत्वपूर्ण", "अद्भुत", "दिलचस्प", "वास्तव में", "परंतु",
  "किंतु", "अतः", "एवं", "तथा", "हालांकि", "उदाहरण", "प्रक्रिया", "उपयोग", "लगभग", "केवल"];
const ASKS = /फॉलो|सब्सक्राइब|कमेंट|follow|subscribe|comment/i;
const isWord = (t) => /[\p{L}\p{N}]/u.test(t);
const scriptWords = (t) => t.split(/\s+/).filter(isWord);
// caption.txt: scene lines (==), notes (#) and directives (@) are not spoken; * marks the key word, / breaks a line
const captionWords = (t) => t.split("\n").filter((l) => l.trim() && !"#=@".includes(l.trim()[0]))
  .flatMap((l) => l.split(/\s+/)).filter((w) => w !== "/" && isWord(w));

export function check(script, caption) {
  const bad = [];
  for (const w of NEVER) if (script.includes(w)) bad.push(`"${w}" reads as machine-written Hindi (the hindi-script skill)`);
  if (script.includes("—")) bad.push("an em dash: use a comma or a full stop");
  const ask = script.split("\n").find((l) => ASKS.test(l));
  if (ask) bad.push(`an ask in the script, 2.5D has none: "${ask.trim().slice(0, 60)}"`);
  if (caption != null) {
    const dev = caption.split("\n").find((l) => !"#=@".includes(l.trim()[0]) && /[\u0900-\u097f]/.test(l));
    if (dev) bad.push(`Devanagari in the caption, it is Hindi in English letters: "${dev.trim().slice(0, 60)}"`);
    const s = scriptWords(script).length, c = captionWords(caption).length;
    if (s !== c) bad.push(`the caption has ${c} words, the script ${s}: one Roman word for each spoken word, in order`);
  }
  return bad;
}

if (!process.argv[2]) { console.error("usage: check-hindi.mjs <script.txt> [caption.txt]"); process.exit(1); }
const bad = check(readFileSync(process.argv[2], "utf8"), process.argv[3] ? readFileSync(process.argv[3], "utf8") : null);
console.log(bad.length ? bad.join("\n") : "ok"); process.exit(bad.length ? 1 : 0);
