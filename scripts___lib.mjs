// Shared by py.mjs. Run every command from this folder's root.
import { existsSync } from "node:fs";
import { delimiter, join } from "node:path";
import { spawnSync } from "node:child_process";

export const P = (...parts) => join(process.cwd(), ...parts);
// The Node and ffmpeg that bootstrap put inside this folder come first.
for (const dir of [P(".keyframes", "node"), P(".keyframes", "node", "bin"), P(".keyframes", "bin")]) {
  const key = Object.keys(process.env).find((k) => k.toUpperCase() === "PATH") ?? "PATH";
  if (existsSync(dir)) process.env[key] = [dir, process.env[key]].filter(Boolean).join(delimiter);
}
export function fail(message) { console.error(`error: ${message}`); process.exit(1); }
export function which(bin) {
  const find = process.platform === "win32" ? "where" : "which", r = spawnSync(find, [bin], { encoding: "utf8" });
  return r.status === 0 ? r.stdout.split(/\r?\n/).map((l) => l.trim()).find(Boolean) ?? null : null;
}
export function ffbin(name) {
  const own = P(".keyframes", "bin", process.platform === "win32" ? `${name}.exe` : name);
  return existsSync(own) ? own : which(name);
}
