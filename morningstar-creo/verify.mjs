/**
 * Headless verification — loads the site and checks initialization.
 */
import { spawn } from 'child_process';
import http from 'http';
import { readFileSync } from 'fs';
import { join, extname } from 'path';
import { fileURLToPath } from 'url';

const PORT = 8766;
const ROOT = fileURLToPath(new URL('.', import.meta.url));
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const MIME = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
};

let server;

function startServer() {
  return new Promise((resolve, reject) => {
    server = http.createServer((req, res) => {
      try {
        const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
        let filePath = join(ROOT, decodeURIComponent(url.pathname));
        if (url.pathname === '/' || url.pathname === '') filePath = join(ROOT, 'index.html');
        const data = readFileSync(filePath);
        const ext = extname(filePath);
        res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
        res.end(data);
      } catch {
        res.writeHead(404);
        res.end('Not found');
      }
    });
    server.on('error', reject);
    server.listen(PORT, '127.0.0.1', () => resolve());
  });
}

function dumpDom(url, virtualTimeMs = 30000) {
  return new Promise((resolve) => {
    const chrome = spawn(CHROME, [
      '--headless=new', '--disable-gpu', '--no-sandbox',
      '--disable-dev-shm-usage',
      `--user-data-dir=${join(ROOT, '.chrome-tmp')}`,
      `--virtual-time-budget=${virtualTimeMs}`,
      '--run-all-compositor-stages-before-draw',
      '--dump-dom',
      url,
    ]);
    let out = '';
    chrome.stdout.on('data', (d) => (out += d));
    chrome.stderr.on('data', () => {});
    chrome.on('close', () => resolve(out));
    setTimeout(() => chrome.kill(), virtualTimeMs + 8000);
  });
}

async function main() {
  console.log('Starting verification server on port', PORT);
  await startServer();

  const scrollCtrl = readFileSync(join(ROOT, 'js/core/ScrollController.js'), 'utf8');
  if (!scrollCtrl.includes('window.gsap')) {
    console.error('FAIL: ScrollController missing global GSAP setup');
    server.close();
    process.exit(1);
  }
  console.log('ScrollController: OK');

  console.log('\n--- Full site init ---');
  const dom = await dumpDom(`http://127.0.0.1:${PORT}/`, 45000);

  const preloaderHidden = dom.includes('preloader hidden');
  const progressed = /FORGING|ASSEMBLING|COOLING|ENTERING|READY/.test(dom);
  const hasError = /LOAD ERROR|FONT LOAD FAILED/.test(dom);
  const labelMatch = dom.match(/id="preloader-label"[^>]*>([^<]+)</);
  const label = labelMatch ? labelMatch[1].trim() : 'unknown';

  const errMatch = dom.match(/data-last-error="([^"]*)"/);
  const lastError = errMatch ? errMatch[1].replace(/&quot;/g, '"') : null;

  console.log('Preloader label:', label);
  console.log('Preloader hidden:', preloaderHidden);
  console.log('Preloader progressed:', progressed);
  if (lastError) console.log('Last error:', lastError);

  if (hasError) {
    console.error('FAIL: error state in page');
    server.close();
    process.exit(1);
  }

  const initFailed = /INIT FAILED|ERROR — SEE CONSOLE|LOAD ERROR/.test(dom);
  if (initFailed) {
    console.error('FAIL: initialization error state detected');
    server.close();
    process.exit(1);
  }

  if (!preloaderHidden && !progressed) {
    console.error('FAIL: stuck on INITIALIZING');
    server.close();
    process.exit(1);
  }

  const sections = ['section-hero', 'section-software', 'section-static', 'section-deepfake', 'section-contact'];
  for (const id of sections) {
    if (!dom.includes(id)) {
      console.error(`FAIL: missing ${id}`);
      server.close();
      process.exit(1);
    }
    console.log(`OK: ${id}`);
  }

  console.log('\nPASS: Site initializes and all sections load.');
  server.close();
  process.exit(0);
}

main().catch((e) => {
  console.error('Verification crashed:', e);
  if (server) server.close();
  process.exit(1);
});
