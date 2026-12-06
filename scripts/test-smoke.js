#!/usr/bin/env node
/* End-to-end behavioral smoke tests in headless Chrome: verifies live search, filters,
   Changes filter, Detail Panel stepping & runway cross-highlighting, Insights cross-filtering,
   and History timeline scroll & keyboard controls.

     node scripts/test-smoke.js */
const fs = require('fs');
const http = require('http');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');

const ROOT = path.join(__dirname, '..');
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
  const port = 9400 + Math.floor(Math.random() * 500);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'smoke-chrome-'));
  const proc = spawn(CHROME, ['--headless=new', '--no-sandbox', '--disable-gpu', '--remote-debugging-port=' + port,
    '--user-data-dir=' + dir, '--window-size=1440,900', 'about:blank'], { stdio: 'ignore' });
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
    let id = 0; const pending = new Map(); const errors = [];
    ws.addEventListener('message', function (e) {
      const m = JSON.parse(e.data);
      if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
      if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    });
    const send = (method, params) => new Promise(res => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params: params || {} })); });
    const evaluate = async expr => {
      const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
      if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || 'evaluate failed');
      return r.result.result.value;
    };
    return await fn(send, evaluate, errors);
  } finally {
    if (ws) try { ws.close(); } catch (e) {}
    proc.kill();
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) {}
  }
}

async function main() {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  let passed = 0, failed = 0;
  function check(name, ok, detail) {
    if (ok) { passed++; console.log('ok   ' + name); }
    else { failed++; console.log('FAIL ' + name + (detail ? ' — ' + detail : '')); }
  }

  await withChrome(async function (send, evaluate, errors) {
    await send('Page.enable'); await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });

    async function load(page, hash) {
      await send('Page.navigate', { url: base + '?smoke' });
      await sleep(250);
      await evaluate("localStorage.setItem('drilltracker-tour', '" + TOUR_VERSION + "')");
      errors.length = 0;
      const tok = '?smoke=' + Date.now();
      await send('Page.navigate', { url: base + (page || '') + tok + (hash || '') });
      const ready = "location.search === '" + tok + "' && " + (page
        ? "document.readyState === 'complete' && !!document.querySelector('.hx-family, .hx-row')"
        : "document.readyState === 'complete' && typeof filteredRigs !== 'undefined' && filteredRigs.length > 0");
      for (let i = 0; i < 40; i++) { await sleep(100); if (await evaluate(ready)) break; }
      await sleep(300);
    }

    // 1. Main app: search, Environment/Customer filters, Changes filter
    await load('', '#view=map');
    const searchRes = await evaluate(`(function () {
      const inp = document.getElementById('searchInput');
      inp.value = 'var energi'; applyFilters();
      const varCount = filteredRigs.length;
      inp.value = 'drillship brazil'; applyFilters();
      const multiCount = filteredRigs.length;
      resetFilters();
      return { varCount, multiCount, allCount: filteredRigs.length };
    })()`);
    check('multi-word & accent-insensitive search', searchRes.varCount > 0 && searchRes.multiCount > 0 && searchRes.varCount < searchRes.allCount, JSON.stringify(searchRes));

    const filterRes = await evaluate(`(function () {
      document.querySelector('#environmentFilters input[value="Harsh"]').click();
      const harshN = filteredRigs.length;
      const hashHasEnv = location.hash.includes('environment=Harsh');
      resetFilters();
      document.querySelector('#classFilters input[value="7th Gen"]').click();
      const gen7N = filteredRigs.length;
      const hashHasClass = location.hash.includes('class=7th+Gen');
      resetFilters();
      document.querySelector('#customerFilters input[value="bp"]').click();
      const bpN = filteredRigs.length;
      const bpExact = filteredRigs.every(r => rigCustomers(r).includes('bp'));
      resetFilters();
      return { harshN, hashHasEnv, gen7N, hashHasClass, bpN, bpExact };
    })()`);
    check('Environment, Class & exact Customer filters',
      filterRes.harshN > 0 && filterRes.hashHasEnv && filterRes.gen7N > 0 && filterRes.hashHasClass && filterRes.bpN > 0 && filterRes.bpExact, JSON.stringify(filterRes));

    const changesRes = await evaluate(`(function () {
      document.getElementById('changesBtn').click();
      const btn = document.getElementById('changesFilterBtn');
      const visible = !btn.hidden;
      btn.click();
      const n = filteredRigs.length;
      const hasHash = location.hash.includes('changed=1');
      const hasChip = !!document.querySelector('[data-action="remove-changed"]');
      resetFilters();
      return { visible, n, hasHash, hasChip };
    })()`);
    check('Changes dialog filter-to-changed-rigs', changesRes.visible && changesRes.n > 0 && changesRes.hasHash && changesRes.hasChip, JSON.stringify(changesRes));

    // 2. Detail panel: Map stepping, option runway sub-label, runway cross-highlight
    const detailRes = await evaluate(`(function () {
      const optRig = RIG_DATA.find(r => r.derived.bookedWithOptionsLabel);
      openDetail(optRig);
      const hasOptSub = document.getElementById('detailBody').textContent.includes('with options:');
      const stepperVisible = !document.getElementById('detailFooter').hidden;
      const bar = document.querySelector('.runway-track [data-contract-idx]');
      let hiRow = false, previewed = false;
      if (bar) {
        bar.dispatchEvent(new PointerEvent('pointerover', { bubbles: true }));
        hiRow = !!document.querySelector('.contracts-table tr.is-runway-hi');
        previewed = document.querySelector('.runway-status').classList.contains('is-preview');
      }
      const beforeId = selectedRigId;
      document.dispatchEvent(new KeyboardEvent('keydown', { key: ']', bubbles: true }));
      const stepped = selectedRigId !== beforeId;
      const noMainScroll = document.querySelector('.main-content').scrollLeft === 0;
      return { hasOptSub, stepperVisible, hiRow, previewed, stepped, noMainScroll };
    })()`);
    check('Detail panel stepping, option runway & timeline cross-highlight',
      detailRes.hasOptSub && detailRes.stepperVisible && detailRes.hiRow && detailRes.previewed && detailRes.stepped && detailRes.noMainScroll, JSON.stringify(detailRes));
    check('no runtime page errors on main app', errors.length === 0, errors.join('; '));

    // 3. Insights view: trend line, cross-filtering, no $0k on Committed-only
    await load('', '#view=insights');
    const insRes = await evaluate(`(function () {
      const hasTrend = !!document.querySelector('#vizRates .viz-trend');
      const custBar = document.querySelector('#vizCustomers .viz-filter-mark');
      const custName = custBar && custBar.dataset.filterValue;
      custBar.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      const custFiltered = getCheckedValues('customerFilters').includes(custName);
      resetFilters();
      const conRow = document.querySelector('#vizRunway .viz-filter-mark');
      const conName = conRow && conRow.dataset.filterValue;
      conRow.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      const conFiltered = getCheckedValues('contractorFilters').includes(conName);
      resetFilters();
      document.querySelector('#statusFilters input[value="Committed"]').click();
      const committedNoZero = !document.getElementById('insightsScroll').textContent.includes('$0k');
      resetFilters();
      return { hasTrend, custFiltered, conFiltered, committedNoZero };
    })()`);
    check('Insights trend curve, cross-filtering & Committed $0k fix',
      insRes.hasTrend && insRes.custFiltered && insRes.conFiltered && insRes.committedNoZero, JSON.stringify(insRes));
    check('no runtime page errors on Insights', errors.length === 0, errors.join('; '));

    // 4. History page: scroll cue button (at 1024px where timeline overflows), consolidation keyboard nav, accent-insensitive search
    await send('Emulation.setDeviceMetricsOverride', { width: 1024, height: 900, deviceScaleFactor: 1, mobile: false });
    await load('history.html', '');
    const hxRes = await evaluate(`(function () {
      const scroller = document.getElementById('hxScroll');
      const overflows = scroller.scrollWidth > scroller.clientWidth + 24;
      const btn = document.getElementById('hxScrollEarlier');
      const btnVisible = !btn.hidden;
      const beforeLeft = scroller.scrollLeft;
      if (btnVisible) btn.click();
      const scrolled = !overflows || scroller.scrollLeft < beforeLeft;
      const consol = document.querySelector('.hx-consol-svg');
      const hasTab = consol && consol.getAttribute('tabindex') === '0';
      consol.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
      const tipShown = !document.getElementById('hxTip').hidden;
      const q = document.getElementById('hxSearch');
      q.value = 'queiroz galvao';
      q.dispatchEvent(new Event('input', { bubbles: true }));
      return { overflows, btnVisible, scrolled, hasTab, tipShown };
    })()`);
    await sleep(250);
    const hxSearchOk = await evaluate("document.getElementById('hxEmpty').hidden && document.querySelectorAll('.hx-family').length >= 1");
    check('History scroll cue, consolidation keyboard nav & diacritic search',
      (!hxRes.overflows || (hxRes.btnVisible && hxRes.scrolled)) && hxRes.hasTab && hxRes.tipShown && hxSearchOk, JSON.stringify(Object.assign({}, hxRes, { hxSearchOk })));
    check('no runtime page errors on History', errors.length === 0, errors.join('; '));
  });

  server.close();
  console.log(passed + ' passed, ' + failed + ' failed');
  process.exit(failed ? 1 : 0);
}

main().catch(function (e) { console.error(e); server.close(); process.exit(1); });
