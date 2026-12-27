#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
BUILD_DIR="$PROJECT_DIR/dist"
WEB_DIR="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"

/usr/bin/time -p mkdir -p "$BUILD_DIR" "$WEB_DIR"

if [[ -f "$PROJECT_DIR/package.json" ]]; then
  if [[ ! -d "$PROJECT_DIR/node_modules" ]]; then
    if [[ -f "$PROJECT_DIR/package-lock.json" ]]; then
      /usr/bin/time -p npm ci --no-audit --no-fund
    else
      /usr/bin/time -p npm install --no-audit --no-fund
    fi
  fi

  HAS_BUILD="$(/usr/bin/time -p node -e 'const p=require(process.argv[1]); process.stdout.write(p.scripts?.build ? "yes" : "no")' "$PROJECT_DIR/package.json")"
  if [[ "$HAS_BUILD" == yes ]]; then
    /usr/bin/time -p npm run build
    if [[ ! -f "$BUILD_DIR/index.html" ]]; then
      echo "Build completed but did not produce $BUILD_DIR/index.html" >&2
      exit 1
    fi
  elif [[ -f "$PROJECT_DIR/index.html" ]]; then
    /usr/bin/time -p find "$BUILD_DIR" -mindepth 1 -maxdepth 1 -exec rm -rf -- {} +
    /usr/bin/time -p cp "$PROJECT_DIR/index.html" "$BUILD_DIR/index.html"
    for asset_dir in assets public; do
      if [[ -d "$PROJECT_DIR/$asset_dir" ]]; then
        /usr/bin/time -p cp -a "$PROJECT_DIR/$asset_dir" "$BUILD_DIR/$asset_dir"
      fi
    done
  fi
elif [[ -f "$PROJECT_DIR/index.html" ]]; then
  /usr/bin/time -p find "$BUILD_DIR" -mindepth 1 -maxdepth 1 -exec rm -rf -- {} +
  /usr/bin/time -p cp "$PROJECT_DIR/index.html" "$BUILD_DIR/index.html"
  for asset_dir in assets public; do
    if [[ -d "$PROJECT_DIR/$asset_dir" ]]; then
      /usr/bin/time -p cp -a "$PROJECT_DIR/$asset_dir" "$BUILD_DIR/$asset_dir"
    fi
  done
fi

# This repository currently has no application source. Keep a small, visible static
# fallback in the build output so the preview remains healthy until app source lands.
if [[ ! -f "$BUILD_DIR/index.html" ]]; then
  /usr/bin/time -p cat > "$BUILD_DIR/index.html" <<'HTML'
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#101114"><title>M DRIVE — Night Run</title>
<style>
:root{color-scheme:dark;--bg:#101114;--panel:#1a1b20;--muted:#a3a5ab;--line:#303137;--blue:#69c9ff;--lime:#d8ff52}*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 70% 8%,#273843 0,transparent 35%),var(--bg);color:#f5f6f7;font:15px/1.45 Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;min-height:100vh}main{max-width:1180px;margin:auto;padding:28px clamp(18px,4vw,48px) 42px}.top{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--line);padding-bottom:18px}.brand{font-weight:900;letter-spacing:.18em;font-size:13px}.brand b{color:var(--blue)}.status{color:var(--muted);font-size:12px;letter-spacing:.12em;text-transform:uppercase}.hero{padding:42px 0 24px;display:grid;grid-template-columns:1fr auto;align-items:end;gap:20px}.eyebrow{color:var(--lime);font-size:11px;font-weight:800;letter-spacing:.24em;text-transform:uppercase}.hero h1{font-size:clamp(38px,7vw,74px);line-height:.94;letter-spacing:-.06em;margin:12px 0}.hero p{color:var(--muted);margin:14px 0 0;max-width:520px}.pill{border:1px solid #44464b;border-radius:999px;padding:8px 13px;color:#d4d5d8;font-size:12px;white-space:nowrap}.stage{position:relative;min-height:310px;overflow:hidden;border:1px solid #35363c;border-radius:18px;background:linear-gradient(180deg,#26343c 0,#182126 44%,#141518 45%,#202126 100%);box-shadow:0 24px 70px #0007}.skyline{position:absolute;inset:auto 0 43% 0;height:36%;opacity:.5;background:linear-gradient(90deg,transparent 2%,#101418 2% 8%,transparent 8% 12%,#15191c 12% 21%,transparent 21% 24%,#111519 24% 31%,transparent 31% 37%,#161a1c 37% 46%,transparent 46% 52%,#111519 52% 62%,transparent 62% 66%,#15191c 66% 76%,transparent 76% 82%,#101418 82% 91%,transparent 91%);clip-path:polygon(0 45%,5% 45%,5% 5%,12% 5%,12% 56%,19% 56%,19% 0,29% 0,29% 48%,36% 48%,36% 23%,46% 23%,46% 62%,54% 62%,54% 8%,63% 8%,63% 43%,70% 43%,70% 16%,82% 16%,82% 53%,89% 53%,89% 30%,100% 30%,100% 100%,0 100%)}.road{position:absolute;inset:47% -5% -50%;background:repeating-linear-gradient(90deg,transparent 0 14%,#ffffff0d 14.2% 14.4%,transparent 14.6% 28%);transform:perspective(220px) rotateX(29deg);transform-origin:top;background-color:#202126}.road:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,transparent 49.6%,#d7e3df75 49.8% 50.2%,transparent 50.4%);mask:repeating-linear-gradient(180deg,#000 0 24px,transparent 24px 48px)}.glow{position:absolute;width:55%;height:28%;bottom:3%;left:22%;background:#61caff30;filter:blur(40px);border-radius:50%}.car{position:absolute;z-index:2;bottom:15%;left:50%;width:min(54%,520px);height:150px;transform:translateX(-50%);filter:drop-shadow(0 18px 20px #0009)}.bodycar{position:absolute;left:2%;right:2%;bottom:12%;height:48%;border-radius:40% 32% 17% 18% / 54% 56% 30% 34%;background:linear-gradient(180deg,#74d3ff,#2183bc 52%,#105079);border:1px solid #9de3ff;box-shadow:inset 0 -12px 12px #051d2e66}.roof{position:absolute;left:25%;right:24%;bottom:48%;height:43%;background:linear-gradient(145deg,#33424a,#12181e 65%);clip-path:polygon(19% 0,76% 0,100% 100%,0 100%);border-top:2px solid #a7e7ff}.window{position:absolute;left:35%;right:31%;bottom:55%;height:23%;background:#b4d9e633;clip-path:polygon(8% 0,75% 0,100% 100%,0 100%)}.wheel{position:absolute;z-index:3;bottom:3%;width:18%;height:44%;border-radius:50%;background:radial-gradient(circle,#4b5155 0 18%,#16191d 20% 46%,#070809 48% 70%,#65686b 72% 77%,#101114 79%);border:4px solid #0b0c0e}.wheel.left{left:16%}.wheel.right{right:15%}.light{position:absolute;z-index:4;bottom:38%;width:9%;height:8%;background:#c9f1ff;box-shadow:0 0 18px 7px #8bdcff88}.light.l{right:1%;border-radius:70% 25% 35% 20%}.light.r{left:1%;border-radius:25% 70% 20% 35%}.hud{position:absolute;z-index:4;left:22px;top:20px;font-variant-numeric:tabular-nums}.speed{font-size:35px;font-weight:800;letter-spacing:-.06em}.speed small{font-size:11px;letter-spacing:.13em;color:#c1c6c8}.hudlabel{font-size:10px;color:#c1c6c8;letter-spacing:.15em}.right-hud{position:absolute;z-index:4;right:22px;top:20px;text-align:right;color:#e3e7e8;font-size:11px;letter-spacing:.12em}.bottom{display:grid;grid-template-columns:1.2fr 1fr 1fr;gap:12px;margin-top:16px}.card{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:17px}.card h2{font-size:11px;letter-spacing:.17em;text-transform:uppercase;color:#b8bbc0;margin:0 0 12px}.carname{font-size:22px;font-weight:750;letter-spacing:-.03em}.sub{color:var(--muted);font-size:12px;margin-top:4px}.spec{display:flex;gap:14px;color:#e8e8ea;font-size:12px;margin-top:14px}.spec b{display:block;color:var(--blue);font-size:15px}.track{height:5px;border-radius:5px;background:#35363b;margin:10px 0 5px;overflow:hidden}.track i{display:block;height:100%;width:76%;background:linear-gradient(90deg,var(--blue),var(--lime))}.hint{color:var(--muted);font-size:12px}footer{margin-top:19px;color:#757980;font-size:11px;display:flex;justify-content:space-between;gap:10px}.kbd{color:#d2d3d5;border:1px solid #4a4b50;padding:3px 7px;border-radius:5px}@media(max-width:680px){main{padding-top:16px}.hero{grid-template-columns:1fr;padding-top:30px}.pill{justify-self:start}.stage{min-height:280px}.car{width:75%;height:120px}.bottom{grid-template-columns:1fr 1fr}.card:first-child{grid-column:span 2}.status{font-size:10px}.right-hud{font-size:9px}.speed{font-size:29px}footer{flex-direction:column}}
</style>
</head>
<body><main><header class="top"><div class="brand">M <b>DRIVE</b> <span style="color:#777">/</span> NIGHT RUN</div><div class="status">● &nbsp;Preview build</div></header><section class="hero"><div><div class="eyebrow">After dark · Open road</div><h1>OWN THE<br>NIGHT.</h1><p>Your next run starts here. Dial in the setup, find the racing line, and let the city lights blur.</p></div><div class="pill">GARAGE&nbsp; 01 &nbsp;·&nbsp; STREET SPEC</div></section><section class="stage" aria-label="Night drive preview"><div class="skyline"></div><div class="road"></div><div class="glow"></div><div class="hud"><div class="speed">086 <small>KM/H</small></div><div class="hudlabel">NIGHT RUN &nbsp; / &nbsp; 01:24</div></div><div class="right-hud">NORTH LOOP<br><span style="color:#a7dfff">●</span> &nbsp; CHECKPOINT 03 / 05</div><div class="car"><div class="roof"></div><div class="window"></div><div class="bodycar"></div><div class="wheel left"></div><div class="wheel right"></div><div class="light l"></div><div class="light r"></div></div></section><section class="bottom"><article class="card"><h2>Selected ride</h2><div class="carname">M4 COUPÉ <span style="color:var(--blue)">›</span></div><div class="sub">Twin-turbo inline-six · Rear wheel drive</div><div class="spec"><span><b>503</b>HP</span><span><b>3.8</b>0—100</span><span><b>8</b>GEARS</span></div></article><article class="card"><h2>Street setup</h2><div class="sub">Suspension · sport</div><div class="track"><i></i></div><div class="hint">Grip tuned for the night loop</div></article><article class="card"><h2>Controls</h2><div class="hint"><span class="kbd">W</span> accelerate &nbsp; <span class="kbd">A</span><span class="kbd">D</span> steer</div><div class="hint" style="margin-top:10px"><span class="kbd">SPACE</span> handbrake</div></article></section><footer><span>M DRIVE · NIGHT RUN PREVIEW</span><span>BUILT FOR THE LONG WAY HOME</span></footer></main></body></html>
HTML
fi

/usr/bin/time -p node - "$PROJECT_DIR" "$BUILD_DIR" "$WEB_DIR" <<'NODE'
const fs = require('node:fs');
const path = require('node:path');
const [project, directory, metadata] = process.argv.slice(2);
const resolvedProject = path.resolve(project);
const resolvedDirectory = path.resolve(directory);
if (!resolvedDirectory.startsWith(resolvedProject + path.sep)) throw new Error('Built static directory must be inside the project.');
fs.mkdirSync(metadata, { recursive: true });
fs.writeFileSync(path.join(metadata, 'deployment-output.json'), JSON.stringify({ project: resolvedProject, directory: resolvedDirectory }) + '\n');
NODE

/usr/bin/time -p node - "$BUILD_DIR" "$PORT" <<'NODE'
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const root = path.resolve(process.argv[2]);
const port = Number(process.argv[3]);
const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.json':'application/json', '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.webp':'image/webp', '.ico':'image/x-icon', '.woff2':'font/woff2' };
http.createServer((req, res) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); } catch { res.writeHead(400).end('Bad request'); return; }
  let file = path.resolve(root, '.' + pathname);
  if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403).end('Forbidden'); return; }
  try {
    if (fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!fs.existsSync(file) || !fs.statSync(file).isFile()) file = path.join(root, 'index.html');
    res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    fs.createReadStream(file).pipe(res);
  } catch { res.writeHead(404).end('Not found'); }
}).listen(port, '0.0.0.0', () => console.log(`Static preview serving ${root} on port ${port}`));
NODE
