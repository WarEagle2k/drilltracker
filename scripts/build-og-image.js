#!/usr/bin/env node
/* Regenerates og-image.png (1200x630 social preview card) from the live app using headless Chrome.
   Captures the current dark-theme KPI strip + world map, then composites it into the CSI brand card.

     node scripts/build-og-image.js */
const fs = require('fs');
const http = require('http');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'og-image.png');
const sleep = ms => new Promise(r => setTimeout(r, ms));

const CHROME = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => p && fs.existsSync(p));
if (!CHROME) { console.error('Chrome not found. Set CHROME_PATH.'); process.exit(1); }

const TOUR_VERSION = fs.readFileSync(path.join(ROOT, 'tour.js'), 'utf8').match(/TOUR_VERSION = '([^']+)'/)[1];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml' };

const server = http.createServer(function (req, res) {
  let rel;
  try { rel = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html'; }
  catch (e) { res.writeHead(400); res.end(); return; }
  const file = path.resolve(ROOT, rel);
  if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

async function withChrome(fn) {
  const port = 9300 + Math.floor(Math.random() * 500);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'og-chrome-'));
  const proc = spawn(CHROME, ['--headless=new', '--no-sandbox', '--disable-gpu', '--remote-debugging-port=' + port,
    '--user-data-dir=' + dir, '--window-size=1200,630', 'about:blank'], { stdio: 'ignore' });
  let ws = null;
  try {
    let target;
    for (let i = 0; i < 200 && !target; i++) {
      await sleep(100);
      try { target = (await (await fetch('http://127.0.0.1:' + port + '/json')).json()).find(t => t.type === 'page'); } catch (e) {}
    }
    if (!target) throw new Error('Chrome did not start');
    ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', rej); });
    let id = 0; const pending = new Map();
    ws.addEventListener('message', function (e) {
      const m = JSON.parse(e.data);
      if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    });
    const send = (method, params) => new Promise(res => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params: params || {} })); });
    const evaluate = async expr => {
      const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
      if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || 'evaluate failed');
      return r.result.result.value;
    };
    return await fn(send, evaluate);
  } finally {
    if (ws) try { ws.close(); } catch (e) {}
    proc.kill();
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) {}
  }
}

function cardHtml(shotBase64) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1200px; height: 630px; overflow: hidden;
    background: #3A3939; color: #FFFFFF;
    font-family: -apple-system, BlinkMacSystemFont, "Inter", "Helvetica Neue", Arial, sans-serif;
    position: relative;
  }
  .stripe { position: absolute; left: 0; top: 0; bottom: 0; width: 10px; background: #FDCD07; }
  .copy { position: absolute; left: 64px; top: 64px; width: 470px; }
  .logo { display: flex; align-items: center; gap: 14px; margin-bottom: 42px; }
  .logo-text { font-size: 34px; font-weight: 700; letter-spacing: -0.025em; }
  .logo-text span { color: #FDCD07; }
  h1 { font-size: 56px; font-weight: 700; line-height: 1.07; letter-spacing: -0.03em; margin-bottom: 24px; }
  p { font-size: 22px; line-height: 1.42; color: #D4D2D3; max-width: 430px; }
  .pills { position: absolute; left: 64px; bottom: 56px; display: flex; gap: 12px; }
  .pill {
    padding: 9px 22px; border-radius: 999px; font-size: 18px; font-weight: 600;
    border: 1.5px solid #6D6B6B; color: #F2F1F1;
  }
  .pill.on { background: #FDCD07; border-color: #FDCD07; color: #272626; }
  .shot {
    position: absolute; left: 576px; top: 68px; width: 676px; height: 610px;
    border-radius: 14px; overflow: hidden;
    border: 1.5px solid #595757; box-shadow: 0 24px 60px rgba(0,0,0,0.45);
    background: #1E1D1D;
  }
  .shot img { display: block; width: 100%; height: 100%; object-fit: cover; object-position: left top; }
</style></head><body>
  <div class="stripe"></div>
  <div class="copy">
    <div class="logo">
      <svg width="42" height="42" viewBox="0 0 32 32" fill="none">
        <rect x="2" y="24" width="28" height="4" rx="1" fill="#FDCD07" opacity="0.35"/>
        <rect x="14" y="4" width="4" height="22" rx="1" fill="#FDCD07"/>
        <rect x="10" y="8" width="12" height="3" rx="0.5" fill="#e8ecf4" opacity="0.9"/>
        <rect x="12" y="13" width="8" height="2" rx="0.5" fill="#e8ecf4" opacity="0.6"/>
        <rect x="8" y="2" width="16" height="3" rx="1" fill="#FDCD07" opacity="0.75"/>
        <circle cx="16" cy="19" r="2" fill="#FDCD07"/>
      </svg>
      <div class="logo-text">Drill<span>Tracker</span></div>
    </div>
    <h1>Offshore drilling rigs, contracts and day rates</h1>
    <p>Who is working, who comes free and when, compiled from public disclosures.</p>
  </div>
  <div class="pills">
    <span class="pill on">Map</span>
    <span class="pill">List</span>
    <span class="pill">Insights</span>
    <span class="pill">History</span>
  </div>
  <div class="shot"><img src="data:image/png;base64,${shotBase64}" alt=""></div>
</body></html>`;
}

async function main() {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  await withChrome(async function (send, evaluate) {
    await send('Page.enable');
    // 1. Capture the app's KPI strip + map in dark mode with sidebar and legend collapsed
    await send('Emulation.setDeviceMetricsOverride', { width: 1120, height: 760, deviceScaleFactor: 2, mobile: false });
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }, { name: 'prefers-color-scheme', value: 'dark' }] });
    await send('Page.navigate', { url: base });
    await sleep(400);
    await evaluate("localStorage.setItem('drilltracker-theme', 'dark'); localStorage.setItem('drilltracker-tour', '" + TOUR_VERSION + "');");
    await send('Page.navigate', { url: base + '?og=1' });
    for (let i = 0; i < 40; i++) {
      await sleep(100);
      if (await evaluate("location.search === '?og=1' && document.readyState === 'complete' && typeof map !== 'undefined' && map && document.getElementById('kpiRigs').textContent !== '0'")) break;
    }
    // hide header & footer, fold sidebar and legend, and frame Atlantic/Americas/Europe/Africa nicely
    await evaluate(`(function () {
      if (sidebarOpen) toggleSidebar();
      if (!document.getElementById('mapLegend').classList.contains('collapsed')) toggleLegend();
      document.querySelector('.header').style.display = 'none';
      document.querySelector('.footer').style.display = 'none';
      document.getElementById('mapLegend').style.display = 'none';
      map.invalidateSize(false);
      map.setView([24, -14], 2.45, { animate: false });
    })()`);
    await sleep(800);
    const shot = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: 780, height: 700, scale: 2 } });

    // 2. Render the 1200x630 social card with the live screenshot embedded
    await send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
    await send('Page.setDocumentContent', { frameId: (await send('Page.getFrameTree')).result.frameTree.frame.id, html: cardHtml(shot.result.data) });
    await sleep(400);
    const card = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: 1200, height: 630, scale: 1 } });
    fs.writeFileSync(OUT, Buffer.from(card.result.data, 'base64'));
    console.log('Wrote ' + OUT + ' (1200x630)');
  });
  server.close();
}

main().catch(function (e) { console.error(e); server.close(); process.exit(1); });
