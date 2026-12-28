import { spawn } from 'child_process';
import http from 'http';

const VITE_PORT = 5173;
const API_PORT = 43123;
const VITE_URL = `http://localhost:${VITE_PORT}`;

function waitForServer(url, timeoutMs = 30000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const check = () => {
      const req = http.get(url, (res) => {
        res.resume();
        resolve();
      });
      req.on('error', () => {
        if (Date.now() - start > timeoutMs) {
          reject(new Error(`Timed out waiting for ${url}`));
          return;
        }
        setTimeout(check, 250);
      });
    };
    check();
  });
}

const isWindows = process.platform === 'win32';
const npxBin = isWindows ? 'npx.cmd' : 'npx';

const vite = spawn(npxBin, ['vite', '--port', String(VITE_PORT)], {
  stdio: 'inherit',
  shell: isWindows,
  env: { ...process.env, API_PORT: String(API_PORT) },
});

let electronProc = null;
let shuttingDown = false;

function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  if (electronProc && !electronProc.killed) electronProc.kill();
  if (vite && !vite.killed) vite.kill();
  process.exit(code);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

vite.on('exit', (code) => shutdown(code ?? 0));

waitForServer(VITE_URL)
  .then(() => {
    if (shuttingDown) return;
    electronProc = spawn(npxBin, ['electron', '.'], {
      stdio: 'inherit',
      shell: isWindows,
      env: {
        ...process.env,
        VITE_DEV_SERVER_URL: VITE_URL,
        API_PORT: String(API_PORT),
      },
    });

    electronProc.on('exit', (code) => shutdown(code ?? 0));
  })
  .catch((err) => {
    console.error(err);
    shutdown(1);
  });
