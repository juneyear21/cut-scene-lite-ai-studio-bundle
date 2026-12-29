#!/bin/sh
# bootstrap.sh [--force]
# Contract: installs what this folder needs on macOS or Linux, from nothing, with no password, no admin rights and
#   nothing to type. Run it from anywhere: sh scripts/bootstrap.sh. Each step is skipped when it is already done, so
#   running it again is safe; --force reinstalls the packages.
#   1. Node: a Node 22.12 or newer already on the PATH is used as it is. Otherwise the official portable build of the
#      current Node 24 LTS comes from nodejs.org/dist, is checked against that release's SHASUMS256.txt and is unpacked
#      into .keyframes/node/.
#   2. The packages: npm ci with that Node, against the lock file the build audited.
#   3. ffmpeg and ffprobe: the full static build (ffmpeg 6.0, the release ffmpeg-static 5.3.0 installs), checked
#      against the hashes below, into .keyframes/bin/.
#   .keyframes/bin/ then holds node, npm, npx, ffmpeg and ffprobe; the session hook puts it first on the PATH.
#   Prints one line per step, then "ready" with the PATH line for this session. Exits 1 with the reason on failure.
#
#   Why this exists: a creator's Mac has no Node and no Homebrew, and Homebrew needs an administrator password typed
#   in a terminal plus Apple's developer tools, which an agent can neither type nor wait out. Everything here lands
#   inside this folder instead, so nothing on the machine changes and deleting the folder removes all of it.
#   Why not the ffmpeg Remotion ships: it is trimmed for rendering. On 2026-10-31, 35 of the 57 ffmpeg commands the
#   formats run failed with it (no fps, overlay, tile, select, afade, signalstats, no raw audio output), every core
#   step among them. The static build passed all 57, and its ffprobe answered every query the scripts make.
set -eu

force=""
for a in "$@"; do [ "$a" = "--force" ] && force=1; done

root=$(cd "$(dirname "$0")/.." && pwd)
cd "$root"
kf="$root/.keyframes"
bin="$kf/bin"
mkdir -p "$bin"
started=$(date +%s)

say() { printf '%s\n' "$*"; }
die() { printf 'bootstrap failed: %s\n' "$*" >&2; exit 1; }
sha() { if command -v shasum >/dev/null 2>&1; then shasum -a 256 "$1" | awk '{print $1}'; else sha256sum "$1" | awk '{print $1}'; fi; }

command -v curl >/dev/null 2>&1 || die "curl is missing on this machine"
command -v tar >/dev/null 2>&1 || die "tar is missing on this machine"

case "$(uname -s)" in
  Darwin) os=darwin ;;
  Linux) os=linux ;;
  *) die "this is not macOS or Linux; on Windows run: powershell -ExecutionPolicy Bypass -File scripts/bootstrap.ps1" ;;
esac
case "$(uname -m)" in
  arm64|aarch64) cpu=arm64 ;;
  x86_64|amd64) cpu=x64 ;;
  *) die "this processor ($(uname -m)) has no portable Node or ffmpeg build" ;;
esac
# A shell started under Rosetta says x86_64 on Apple silicon. The native build is the right one there.
if [ "$os" = darwin ] && [ "$cpu" = x64 ] && [ "$(sysctl -n hw.optional.arm64 2>/dev/null || echo 0)" = 1 ]; then cpu=arm64; fi

# 1. Node
good_node() { [ -x "$1" ] && "$1" -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a>22||a===22&&b>=12?0:1)' >/dev/null 2>&1; }
node=""
if good_node "$kf/node/bin/node"; then
  node="$kf/node/bin/node"; say "Node: ready ($("$node" -v), in this folder)"
else
  sys=$(command -v node 2>/dev/null || true)
  case "$sys" in "$bin"/*) sys="" ;; esac
  if [ -n "$sys" ] && good_node "$sys"; then node="$sys"; say "Node: ready ($("$node" -v), already on this machine)"; fi
fi
if [ -z "$node" ]; then
  base="https://nodejs.org/dist/latest-v24.x"
  tmp=$(mktemp -d "${TMPDIR:-/tmp}/keyframes-node.XXXXXX")
  curl -fsSL "$base/SHASUMS256.txt" -o "$tmp/SHASUMS256.txt" || die "could not reach nodejs.org; check the network and run this again"
  line=$(awk -v want="-$os-$cpu.tar.gz" 'index($2, "node-v") == 1 && substr($2, length($2) - length(want) + 1) == want { print $1, $2; exit }' "$tmp/SHASUMS256.txt")
  [ -n "$line" ] || die "nodejs.org lists no Node for $os-$cpu"
  hash=${line%% *}; name=${line#* }
  say "Node: downloading $name"
  curl -fsSL "$base/$name" -o "$tmp/$name" || die "the Node download stopped; run this again"
  [ "$(sha "$tmp/$name")" = "$hash" ] || die "the Node download does not match the checksum nodejs.org publishes"
  rm -rf "$kf/node"; mkdir -p "$kf/node"
  tar -xzf "$tmp/$name" -C "$kf/node" --strip-components 1 || die "the Node download could not be unpacked"
  rm -rf "$tmp"
  node="$kf/node/bin/node"
  good_node "$node" || die "the downloaded Node does not run on this machine"
  say "Node: ready ($("$node" -v), in this folder)"
fi
if [ "$node" = "$kf/node/bin/node" ]; then
  for t in node npm npx; do ln -sf "../node/bin/$t" "$bin/$t"; done
fi
PATH="$bin:$(dirname "$node"):$PATH"
export PATH

# 2. The packages
if [ -z "$force" ] && [ -f node_modules/.package-lock.json ] && [ -f package-lock.json ] && [ ! package-lock.json -nt node_modules/.package-lock.json ]; then
  say "packages: ready"
else
  say "packages: installing, a minute or two"
  if [ -f package-lock.json ]; then npm ci --no-audit --no-fund --no-update-notifier --loglevel=error || die "npm ci failed; run this again"
  else npm install --no-audit --no-fund --no-update-notifier --loglevel=error || die "npm install failed; run this again"; fi
  say "packages: ready"
fi

# 3. ffmpeg and ffprobe, from the release ffmpeg-static 5.3.0 pins (tag b6.1.1, ffmpeg 6.0), hashes of the unpacked files.
release="https://github.com/eugeneware/ffmpeg-static/releases/download/b6.1.1"
pinned() {
  case "$1-$os-$cpu" in
    ffmpeg-darwin-arm64) echo a90e3db6a3fd35f6074b013f948b1aa45b31c6375489d39e572bea3f18336584 ;;
    ffmpeg-darwin-x64) echo ebdddc936f61e14049a2d4b549a412b8a40deeff6540e58a9f2a2da9e6b18894 ;;
    ffmpeg-linux-x64) echo e7e7fb30477f717e6f55f9180a70386c62677ef8a4d4d1a5d948f4098aa3eb99 ;;
    ffmpeg-linux-arm64) echo 6bb182d0d75d23028db82e9e4f723ca69b853d055698486e6984ddb2c06fb8ce ;;
    ffprobe-darwin-arm64) echo bb2db6f5d8cef919da12fbf592119a987202a8c060a886f3cab091f9cab90b64 ;;
    ffprobe-darwin-x64) echo fa3add0ce901f7241abe0dfc0155d958fc834aca3f8ce61f87cc712ae669c1e0 ;;
    ffprobe-linux-x64) echo 4f231a1960d83e403d08f7971e271707bec278a9ae18e21b8b5b03186668450d ;;
    ffprobe-linux-arm64) echo d17ae9b4c297d48e2521ba14e417bb0537c6ff77c584cdbcd6bb0d8d0307a2e8 ;;
    *) echo "" ;;
  esac
}
for tool in ffmpeg ffprobe; do
  want=$(pinned "$tool")
  [ -n "$want" ] || die "no $tool build for $os-$cpu"
  dest="$bin/$tool"
  if [ -f "$dest" ] && [ "$(sha "$dest")" = "$want" ]; then say "$tool: ready"; continue; fi
  # The packages may already have brought the same ffmpeg; the same bytes are linked, not downloaded twice.
  pkg="node_modules/ffmpeg-static/$tool"
  if [ -f "$pkg" ] && [ "$(sha "$pkg")" = "$want" ]; then
    rm -f "$dest"; ln "$pkg" "$dest" 2>/dev/null || cp "$pkg" "$dest"; chmod +x "$dest"; say "$tool: ready"; continue
  fi
  say "$tool: downloading the full build"
  curl -fsSL "$release/$tool-$os-$cpu.gz" -o "$dest.gz" || { rm -f "$dest.gz"; die "the $tool download stopped; run this again"; }
  gunzip -c "$dest.gz" > "$dest.part" || { rm -f "$dest.gz" "$dest.part"; die "the $tool download could not be unpacked"; }
  rm -f "$dest.gz"
  [ "$(sha "$dest.part")" = "$want" ] || { rm -f "$dest.part"; die "the $tool download does not match its checksum"; }
  chmod +x "$dest.part"; mv -f "$dest.part" "$dest"
  say "$tool: ready"
done
"$bin/ffmpeg" -hide_banner -filters 2>/dev/null | grep -q ' overlay ' || die "ffmpeg does not run on this machine"
"$bin/ffprobe" -hide_banner -version >/dev/null 2>&1 || die "ffprobe does not run on this machine"

say "ready in $(( $(date +%s) - started )) s. For this session: export PATH=\"$bin:\$PATH\""
