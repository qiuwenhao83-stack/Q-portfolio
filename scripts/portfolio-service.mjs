import { spawn } from 'node:child_process';
import { mkdirSync, appendFileSync, existsSync, statSync, renameSync, writeFileSync } from 'node:fs';
import { get } from 'node:http';
import { createConnection } from 'node:net';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const logDir = resolve(root, '.portfolio-logs');
mkdirSync(logDir, { recursive: true });
const logPath = resolve(logDir, 'service.log');
const vitePath = resolve(root, 'node_modules/vite/bin/vite.js');
let child = null;
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

function log(message) {
  if (existsSync(logPath) && statSync(logPath).size > 2 * 1024 * 1024) {
    renameSync(logPath, resolve(logDir, 'service-previous.log'));
  }
  appendFileSync(logPath, `[${new Date().toISOString()}] ${message}\n`);
}

function writeState() {
  writeFileSync(resolve(logDir, 'service-state.json'), JSON.stringify({
    supervisorPid: process.pid, serverPid: child?.pid ?? null,
    projectRoot: root, url: 'http://127.0.0.1:5173/',
  }, null, 2));
}

function siteReady() {
  return new Promise((done) => {
    const request = get({ hostname: '127.0.0.1', port: 5173, path: '/', agent: false }, (response) => {
      response.resume();
      done(response.statusCode === 200 && response.headers['x-portfolio-id'] === 'qiu-wenhao-portfolio');
    });
    request.setTimeout(1500, () => request.destroy());
    request.on('error', () => done(false));
  });
}

function portOccupied() {
  return new Promise((done) => {
    const socket = createConnection({ host: '127.0.0.1', port: 5173 });
    const finish = (occupied) => { socket.destroy(); done(occupied); };
    socket.once('connect', () => finish(true));
    socket.once('error', () => finish(false));
    socket.setTimeout(1000, () => finish(true));
  });
}

function runServer() {
  return new Promise((done) => {
    child = spawn(process.execPath, [vitePath, '--host', '127.0.0.1', '--port', '5173', '--strictPort'], {
      cwd: root, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, NO_COLOR: '1' },
    });
    writeState();
    log(`Starting Vite; pid=${child.pid}`);
    child.stdout.on('data', (data) => log(data.toString().trimEnd()));
    child.stderr.on('data', (data) => log(data.toString().trimEnd()));
    child.once('error', (error) => log(`Server error: ${error.message}`));
    child.once('close', (code, signal) => {
      log(`Vite stopped; code=${code}; signal=${signal}. Retrying in 2 seconds.`);
      child = null;
      writeState();
      done();
    });
  });
}

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => { child?.kill(); process.exit(0); });
}

log(`Supervisor started; pid=${process.pid}; root=${root}`);
writeState();
let lastStatus = '';
while (true) {
  if (await siteReady()) {
    if (lastStatus !== 'ready') log('Portfolio is ready on http://127.0.0.1:5173/');
    lastStatus = 'ready';
    await sleep(5000);
  } else if (await portOccupied()) {
    if (lastStatus !== 'conflict') log('Port 5173 is occupied by another service. No process was stopped and no other port will be used.');
    lastStatus = 'conflict';
    await sleep(5000);
  } else {
    lastStatus = 'starting';
    await runServer();
    await sleep(2000);
  }
}
