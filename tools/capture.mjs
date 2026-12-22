// capture.mjs (Node 22+, standard library only): serves game/ on a free local port, drives a
// headless Chrome over the DevTools protocol, and either saves the screenshots listed in
// shots.json or plays the whole room through with real mouse and keyboard events.
// Console errors and uncaught exceptions are printed, so every run is also a smoke test.
//
//   node tools/capture.mjs --shots shots.json --out screenshots
//   node tools/capture.mjs --play --out <dir>     (plays from title to escape, saving a frame per step)

import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const GAME = resolve(fileURLToPath(new URL('../game', import.meta.url)));
const CHROME = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find((p) => {
  try {
    return p && statSync(p).isFile();
  } catch {
    return false;
  }
});
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png' };

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  return i === -1 ? fallback : args[i + 1];
};
const outDir = resolve(opt('--out', 'screenshots'));
const quality = Number(opt('--quality', '84'));

function serve() {
  const server = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const file = resolve(join(GAME, path.endsWith('/') ? `${path}index.html` : path));
    if (!file.startsWith(GAME + sep) && file !== GAME) return res.writeHead(403).end();
    try {
      const body = readFileSync(file);
      res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok(server)));
}

function launchChrome() {
  const profile = mkdtempSync(join(tmpdir(), 'still-hour-'));
  const proc = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars', '--force-device-scale-factor=1', '--window-size=1280,800', '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  return new Promise((ok, fail) => {
    let err = '';
    proc.stderr.on('data', (d) => {
      err += d;
      const m = err.match(/DevTools listening on (ws:\/\/\S+)/);
      if (m) ok({ proc, ws: m[1], profile });
    });
    proc.on('exit', () => fail(new Error(`chrome exited: ${err}`)));
  });
}

function connect(url) {
  const ws = new WebSocket(url);
  let id = 0;
  const pending = new Map();
  const listeners = [];
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { ok, fail } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) fail(new Error(msg.error.message));
      else ok(msg.result);
    } else for (const l of listeners) l(msg);
  });
  const send = (method, params = {}, sessionId) =>
    new Promise((ok, fail) => {
      pending.set(++id, { ok, fail });
      ws.send(JSON.stringify({ id, method, params, sessionId }));
    });
  return new Promise((ok) => ws.addEventListener('open', () => ok({ send, on: (l) => listeners.push(l), close: () => ws.close() })));
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function openPage(cdp, url, errors) {
  const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
  const s = (m, p) => cdp.send(m, p, sessionId);
  cdp.on((msg) => {
    if (msg.sessionId !== sessionId) return;
    if (msg.method === 'Runtime.exceptionThrown') errors.push(`exception: ${msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text}`);
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') errors.push(`console.error: ${msg.params.args.map((a) => a.value ?? a.description).join(' ')}`);
    if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') errors.push(`log: ${msg.params.entry.text} ${msg.params.entry.url ?? ''}`);
  });
  await s('Runtime.enable');
  await s('Log.enable');
  await s('Page.enable');
  await s('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await s('Page.navigate', { url });
  return { s, targetId };
}

async function evaluate(s, expression) {
  const r = await s('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  return r.result.value;
}

async function waitFor(s, expression, ms = 8000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await evaluate(s, expression)) return true;
    await sleep(60);
  }
  throw new Error(`timed out waiting for ${expression}`);
}

async function snap(s, file) {
  const { data } = await s('Page.captureScreenshot', { format: 'jpeg', quality, clip: { x: 0, y: 0, width: 1280, height: 800, scale: 1 } });
  writeFileSync(file, Buffer.from(data, 'base64'));
  console.log(`saved ${file} (${Math.round(Buffer.from(data, 'base64').length / 1024)} KiB)`);
}

async function click(s, x, y, button = 'left') {
  await s('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  await s('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button, clickCount: 1 });
  await s('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button, clickCount: 1 });
  await sleep(120);
}

const KEYCODES = { Enter: 13, Escape: 27, ArrowLeft: 37, ArrowRight: 39, Backspace: 8 };
async function press(s, key) {
  const code = KEYCODES[key] ?? key.toUpperCase().charCodeAt(0);
  const text = key.length === 1 ? key : key === 'Enter' ? '\r' : undefined;
  await s('Input.dispatchKeyEvent', { type: 'keyDown', key, windowsVirtualKeyCode: code, text });
  await s('Input.dispatchKeyEvent', { type: 'keyUp', key, windowsVirtualKeyCode: code });
  await sleep(70);
}

/** Plays the room start to finish as a player would, checking the state after each lock. */
async function playThrough(s, dir) {
  await waitFor(s, 'window.__stillHour !== undefined');
  const st = (expr) => evaluate(s, `(() => { const s = window.__stillHour; return ${expr}; })()`);
  const step = async (name) => snap(s, join(dir, `${name}.jpg`));
  await step('00-title');
  await click(s, 640, 400); // begin
  await click(s, 408, 300); // the coat: brass key
  if (!(await st('s.inventory.includes("key")'))) throw new Error('coat gave no key');
  await click(s, 1060, 473); // drawer with empty hands: locked
  if (await st('s.drawerOpen')) throw new Error('drawer opened without the key');
  await press(s, '1'); // pick the key
  await click(s, 1060, 473); // use it on the drawer
  if (!(await st('s.drawerOpen && s.inventory.includes("log")'))) throw new Error('key did not open the drawer');
  await sleep(1100);
  await step('01-log');
  await press(s, 'Escape');
  await click(s, 914, 196); // the clock
  await step('02-clock');
  await press(s, 'Escape');
  await click(s, 630, 610); // the chest dial
  if ((await st('s.closeup')) !== 'dial') throw new Error('dial close-up did not open');
  // a wrong try first: 1, 1, 1
  await press(s, 'ArrowRight');
  await press(s, 'Enter');
  await press(s, 'Enter');
  await press(s, 'Enter');
  if (await st('s.chestOpen')) throw new Error('wrong combination opened the chest');
  // the right one: 7, 2, 9 from wherever the dial now sits
  for (const target of [7, 2, 9]) {
    let n = await st('((s.dial.turns % 12) + 12) % 12 || 12');
    let guard = 0;
    while (n !== target && guard++ < 13) {
      await press(s, 'ArrowRight');
      n = await st('((s.dial.turns % 12) + 12) % 12 || 12');
    }
    if (target === 9) await step('03-dial');
    await press(s, 'Enter');
  }
  if (!(await st('s.chestOpen && s.inventory.includes("card")'))) throw new Error('7-2-9 did not open the chest');
  await sleep(1400);
  await step('04-chest-open');
  await press(s, '2'); // pick the card
  await click(s, 1100, 190); // lay it on the chart
  if (!(await st('s.cardLaid'))) throw new Error('card was not laid on the chart');
  await step('05-chart-card');
  await press(s, 'Escape');
  await click(s, 327, 337); // keypad
  for (const k of '1234') await press(s, k);
  await press(s, 'Enter');
  if (await st('s.doorOpen')) throw new Error('wrong code opened the door');
  for (const k of '4179') await press(s, k);
  await step('06-keypad');
  await press(s, 'Enter');
  if (!(await st('s.doorOpen'))) throw new Error('4179 did not open the door');
  await waitFor(s, 's => 1', 100).catch(() => {});
  await waitFor(s, 'window.__stillHour.phase === "escaped"', 6000);
  await sleep(2600);
  await step('07-escaped');
  console.log(`play-through ok: wrong tries ${await st('s.wrongTries')}, hints ${await st('s.hints.used')}`);
}

async function main() {
  if (!CHROME) throw new Error('no Chrome found; set CHROME_PATH');
  mkdirSync(outDir, { recursive: true });
  const server = await serve();
  const base = `http://127.0.0.1:${server.address().port}/`;
  const chrome = await launchChrome();
  const cdp = await connect(chrome.ws);
  const errors = [];
  try {
    if (args.includes('--play')) {
      const { s } = await openPage(cdp, `${base}index.html`, errors);
      await playThrough(s, outDir);
    } else {
      const shots = JSON.parse(readFileSync(resolve(opt('--shots', 'shots.json')), 'utf8'));
      for (const shot of shots) {
        const { s, targetId } = await openPage(cdp, `${base}index.html${shot.query}`, errors);
        await waitFor(s, 'window.__shotReady === true');
        await sleep(150);
        await snap(s, join(outDir, shot.name));
        await cdp.send('Target.closeTarget', { targetId });
      }
    }
  } finally {
    cdp.close();
    chrome.proc.kill();
    server.close();
    await sleep(300);
    try {
      rmSync(chrome.profile, { recursive: true, force: true });
    } catch {
      // Chrome may still hold the profile for a moment on Windows
    }
  }
  if (errors.length) {
    console.error(`page errors:\n  ${errors.join('\n  ')}`);
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
