/**
 * Điều khiển Chrome headless qua Chrome DevTools Protocol, không cần thư viện ngoài.
 * Dùng WebSocket và fetch có sẵn trong Node ≥ 22.
 */
'use strict';

const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function findChrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const candidates = [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser'
  ];
  const found = candidates.find((p) => fs.existsSync(p));
  if (!found) throw new Error('Không tìm thấy Chrome. Đặt biến môi trường CHROME_PATH trỏ tới chrome.exe');
  return found;
}

class Browser {
  constructor() {
    this.seq = 0;
    this.pending = new Map();
    this.problems = [];
    this.label = '';
    this.baseUrl = '';
    // Lỗi tải tài nguyên bên ngoài (ảnh Unsplash, font, VietQR) không tính là lỗi của trang
    this.ignoreUrl = /unsplash|fonts\.g|vietqr/;
    this.expectedFailures = [];
    this.dialogs = [];
  }

  async launch({ width = 1440, height = 900 } = {}) {
    this.profile = fs.mkdtempSync(path.join(os.tmpdir(), 'doca-e2e-'));
    const port = 9300 + Math.floor(Math.random() * 600);
    this.proc = spawn(findChrome(), ['--headless=new', `--remote-debugging-port=${port}`, '--no-first-run',
      '--no-default-browser-check', `--user-data-dir=${this.profile}`, `--window-size=${width},${height}`, 'about:blank'],
    { stdio: 'ignore' });

    let wsUrl;
    for (let i = 0; i < 60 && !wsUrl; i++) {
      try { wsUrl = (await (await fetch(`http://127.0.0.1:${port}/json/version`)).json()).webSocketDebuggerUrl; } catch { await sleep(250); }
    }
    if (!wsUrl) throw new Error('Chrome không mở cổng điều khiển');

    this.ws = new WebSocket(wsUrl);
    await new Promise((r) => this.ws.addEventListener('open', r));
    this.ws.addEventListener('message', (ev) => this._onMessage(JSON.parse(ev.data)));

    const { targetId } = await this._raw('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await this._raw('Target.attachToTarget', { targetId, flatten: true });
    this.session = sessionId;
    await this.send('Page.enable');
    await this.send('Runtime.enable');
    await this.send('Log.enable');
    await this.viewport(width, height);
    // Mặc định giả lập máy bật "giảm chuyển động": trang đứng yên, ảnh chụp và đo đạc ổn định.
    // Bước kiểm thử hiệu ứng tự bật lại bằng b.motion(true).
    await this.motion(false);
  }

  async motion(on) {
    await this.send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-motion', value: on ? 'no-preference' : 'reduce' }]
    });
  }

  _onMessage(m) {
    if (m.id && this.pending.has(m.id)) {
      const p = this.pending.get(m.id);
      this.pending.delete(m.id);
      if (m.error) p.rej(new Error(`${p.method}: ${m.error.message}`)); else p.res(m.result);
      return;
    }
    if (m.method === 'Page.javascriptDialogOpening') {
      // alert/confirm chặn mọi lệnh khác: tự đóng và ghi lại để người đọc kết quả biết
      this.dialogs.push(`[${this.label}] ${m.params.type}: ${m.params.message}`);
      this.send('Page.handleJavaScriptDialog', { accept: true }).catch(() => {});
      return;
    }
    if (m.method === 'Runtime.exceptionThrown') {
      const d = m.params.exceptionDetails;
      this.problems.push(`[${this.label}] Lỗi JS: ${d.exception ? d.exception.description : d.text}`);
    } else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
      this.problems.push(`[${this.label}] console.error: ${m.params.args.map((a) => a.value || a.description).join(' ')}`);
    } else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') {
      const e = m.params.entry;
      const url = e.url || '';
      if (this.ignoreUrl.test(url)) return;
      if (this.expectedFailures.some((re) => re.test(url))) return;
      this.problems.push(`[${this.label}] ${e.source}: ${e.text} ${url}`);
    }
  }

  _raw(method, params = {}) {
    const id = ++this.seq;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((res, rej) => this.pending.set(id, { res, rej, method }));
  }

  send(method, params = {}, timeout = 15000) {
    const id = ++this.seq;
    this.ws.send(JSON.stringify({ id, method, params, sessionId: this.session }));
    return new Promise((res, rej) => {
      const timer = setTimeout(() => { this.pending.delete(id); rej(new Error(`${method}: quá ${timeout / 1000}s không phản hồi`)); }, timeout);
      this.pending.set(id, { res: (v) => { clearTimeout(timer); res(v); }, rej: (e) => { clearTimeout(timer); rej(e); }, method });
    });
  }

  async evaluate(expr) {
    const r = await this.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) {
      const d = r.exceptionDetails;
      throw new Error('evaluate: ' + ((d.exception && d.exception.description) || d.text));
    }
    return r.result.value;
  }

  async waitFor(expr, timeout = 8000) {
    const t0 = Date.now();
    let lastErr;
    while (Date.now() - t0 < timeout) {
      try { if (await this.evaluate(expr)) return true; } catch (e) { lastErr = e; }
      await sleep(120);
    }
    throw new Error('Hết thời gian chờ: ' + expr + (lastErr ? ` (${lastErr.message})` : ''));
  }

  async go(url, label) {
    this.label = label || url;
    await this.send('Page.navigate', { url: this.baseUrl + url });
    await sleep(300);
    await this.waitFor('document.readyState === "complete"');
  }

  async viewport(width, height, mobile = false) {
    await this.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
  }

  async shot(file, { fullPage = false } = {}) {
    const params = { format: 'png' };
    if (fullPage) {
      const { cssContentSize } = await this.send('Page.getLayoutMetrics');
      params.clip = { x: 0, y: 0, width: cssContentSize.width, height: Math.min(cssContentSize.height, 12000), scale: 1 };
      params.captureBeyondViewport = true;
    }
    const r = await this.send('Page.captureScreenshot', params);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, Buffer.from(r.data, 'base64'));
  }

  async close() {
    try { this.ws.close(); } catch { /* đã đóng */ }
    if (this.proc) this.proc.kill();
    await sleep(300);
    try { fs.rmSync(this.profile, { recursive: true, force: true }); } catch { /* Chrome còn giữ file, bỏ qua */ }
  }
}

module.exports = { Browser, sleep };
