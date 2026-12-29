# bootstrap.ps1 [-Force]
# Contract: the Windows twin of bootstrap.sh. Installs what this folder needs from nothing, with no admin rights and
#   nothing to type: powershell -ExecutionPolicy Bypass -File scripts\bootstrap.ps1. Each step is skipped when done.
#   1. Node: a Node 22.12 or newer on the PATH is used as it is; otherwise the official portable Node 24 LTS zip from
#      nodejs.org/dist, checked against SHASUMS256.txt, unpacked into .keyframes\node\.
#   2. The packages: npm ci with that Node.
#   3. ffmpeg.exe and ffprobe.exe: the full static build (ffmpeg 6.0, release b6.1.1 of ffmpeg-static), checked against
#      the hashes below, into .keyframes\bin\. Remotion's own copy lacks filters the formats use.
#   Put .keyframes\bin and .keyframes\node first on the PATH afterwards. Prints one line per step, then "ready".
#   Untested on a Windows machine as of 2026-10-31; bootstrap.sh is the tested path. Same steps, same checks.
param([switch]$Force)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
$kf = Join-Path $root '.keyframes'
$bin = Join-Path $kf 'bin'
$nodeDir = Join-Path $kf 'node'
New-Item -ItemType Directory -Force -Path $bin | Out-Null
$started = Get-Date

function Say($m) { Write-Output $m }
function Fail($m) { Write-Output "bootstrap failed: $m"; exit 1 }
function Sha($p) { (Get-FileHash -Algorithm SHA256 -Path $p).Hash.ToLower() }
function GoodNode($exe) {
  if (-not $exe -or -not (Test-Path $exe)) { return $false }
  & $exe -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit(a>22||a===22&&b>=12?0:1)" 2>$null | Out-Null
  return $LASTEXITCODE -eq 0
}

# 1. Node
$node = $null
$local = Join-Path $nodeDir 'node.exe'
if (GoodNode $local) { $node = $local; Say "Node: ready ($(& $node -v), in this folder)" }
else {
  $sys = (Get-Command node -ErrorAction SilentlyContinue | Select-Object -First 1).Source
  if ($sys -and (GoodNode $sys)) { $node = $sys; Say "Node: ready ($(& $node -v), already on this machine)" }
}
if (-not $node) {
  $base = 'https://nodejs.org/dist/latest-v24.x'
  $tmp = Join-Path ([IO.Path]::GetTempPath()) ('keyframes-node-' + [Guid]::NewGuid())
  New-Item -ItemType Directory -Force -Path $tmp | Out-Null
  try { $sums = (Invoke-WebRequest -UseBasicParsing "$base/SHASUMS256.txt").Content } catch { Fail 'could not reach nodejs.org; check the network and run this again' }
  $line = ($sums -split "`n" | Where-Object { $_ -match '\s(node-v[0-9.]+-win-x64\.zip)\s*$' } | Select-Object -First 1)
  if (-not $line) { Fail 'nodejs.org lists no Windows Node' }
  $hash, $name = ($line.Trim() -split '\s+')
  Say "Node: downloading $name"
  $zip = Join-Path $tmp $name
  try { Invoke-WebRequest -UseBasicParsing "$base/$name" -OutFile $zip } catch { Fail 'the Node download stopped; run this again' }
  if ((Sha $zip) -ne $hash.ToLower()) { Fail 'the Node download does not match the checksum nodejs.org publishes' }
  Expand-Archive -Path $zip -DestinationPath $tmp -Force
  if (Test-Path $nodeDir) { Remove-Item -Recurse -Force $nodeDir }
  Move-Item (Join-Path $tmp ($name -replace '\.zip$', '')) $nodeDir
  Remove-Item -Recurse -Force $tmp
  $node = $local
  if (-not (GoodNode $node)) { Fail 'the downloaded Node does not run on this machine' }
  Say "Node: ready ($(& $node -v), in this folder)"
}
$env:Path = "$bin;$(Split-Path -Parent $node);$env:Path"

# 2. The packages
$npm = Join-Path (Split-Path -Parent $node) 'npm.cmd'
if (-not (Test-Path $npm)) { $npm = 'npm.cmd' }
$installed = Join-Path $root 'node_modules\.package-lock.json'
$lock = Join-Path $root 'package-lock.json'
if (-not $Force -and (Test-Path $installed) -and (Test-Path $lock) -and ((Get-Item $lock).LastWriteTime -le (Get-Item $installed).LastWriteTime)) { Say 'packages: ready' }
else {
  Say 'packages: installing, a minute or two'
  & $npm ci --no-audit --no-fund --no-update-notifier --loglevel=error
  if ($LASTEXITCODE -ne 0) { Fail 'npm ci failed; run this again' }
  Say 'packages: ready'
}

# 3. ffmpeg and ffprobe. Windows on ARM runs the x64 build.
$release = 'https://github.com/eugeneware/ffmpeg-static/releases/download/b6.1.1'
$pinned = @{ ffmpeg = '04e1307997530f9cf2fe35cba2ca7e8875ca91da02f89d6c7243df819c94ad00'; ffprobe = '3a7e2dc003dc2cd1472827e4c7c4f056ae1ae0ae7c5bbc580c99b49827351ba4' }
foreach ($tool in 'ffmpeg', 'ffprobe') {
  $dest = Join-Path $bin "$tool.exe"
  if ((Test-Path $dest) -and ((Sha $dest) -eq $pinned[$tool])) { Say "${tool}: ready"; continue }
  $pkg = Join-Path $root "node_modules\ffmpeg-static\$tool.exe"
  if ((Test-Path $pkg) -and ((Sha $pkg) -eq $pinned[$tool])) { Copy-Item $pkg $dest -Force; Say "${tool}: ready"; continue }
  Say "${tool}: downloading the full build"
  $gz = "$dest.gz"
  try { Invoke-WebRequest -UseBasicParsing "$release/$tool-win32-x64.gz" -OutFile $gz } catch { Fail "the $tool download stopped; run this again" }
  $in = [IO.File]::OpenRead($gz); $out = [IO.File]::Create("$dest.part")
  $unzip = New-Object IO.Compression.GzipStream($in, [IO.Compression.CompressionMode]::Decompress)
  $unzip.CopyTo($out); $unzip.Close(); $out.Close(); $in.Close()
  Remove-Item $gz
  if ((Sha "$dest.part") -ne $pinned[$tool]) { Remove-Item "$dest.part"; Fail "the $tool download does not match its checksum" }
  Move-Item -Force "$dest.part" $dest
  Say "${tool}: ready"
}
& (Join-Path $bin 'ffprobe.exe') -hide_banner -version | Out-Null
if ($LASTEXITCODE -ne 0) { Fail 'ffprobe does not run on this machine' }

$secs = [int]((Get-Date) - $started).TotalSeconds
Say "ready in $secs s. For this session: `$env:Path = `"$bin;$(Split-Path -Parent $node);`$env:Path`""
