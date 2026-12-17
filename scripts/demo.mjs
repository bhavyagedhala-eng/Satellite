import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const root = process.cwd();
const isWin = process.platform === 'win32';
const hindsightBin = path.join(
  root,
  '.venv-hindsight',
  isWin ? 'Scripts' : 'bin',
  isWin ? 'hindsight-api.exe' : 'hindsight-api'
);

const children = [];

function spawnService(name, cmd, args, extraEnv = {}) {
  const proc = spawn(cmd, args, {
    cwd: root,
    stdio: 'inherit',
    shell: isWin && !cmd.endsWith('.exe'),
    env: { ...process.env, ...extraEnv },
  });
  proc.on('exit', (code) => {
    if (code !== null && code !== 0) {
      console.error(`[${name}] exited with code ${code}`);
    }
  });
  children.push(proc);
  return proc;
}

async function waitForHealth(url, timeoutMs = 45000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return true;
    } catch {
      // waiting
    }
    await new Promise((r) => setTimeout(r, 1200));
  }
  return false;
}

async function main() {
  console.log('=== STORM MEMORY — Local Zero-Budget Demo Launcher ===');

  const alreadyRunning = await waitForHealth('http://127.0.0.1:8888/version', 2000);
  if (alreadyRunning) {
    console.log('[hindsight] Self-hosted Hindsight already running on http://127.0.0.1:8888');
  } else if (fs.existsSync(hindsightBin)) {
    console.log('[hindsight] Starting self-hosted Hindsight (pg0 + onnx + rrf)...');
    spawnService('hindsight', hindsightBin, ['--host', '127.0.0.1', '--port', '8888']);
    const ready = await waitForHealth('http://127.0.0.1:8888/version', 60000);
    if (!ready) {
      console.warn('[hindsight] Timed out waiting for Hindsight /version; backend will report exact unavailability.');
    } else {
      console.log('[hindsight] Ready on http://127.0.0.1:8888');
    }
  } else {
    console.warn(
      `[hindsight] ${hindsightBin} not found. Start self-hosted Hindsight separately on port 8888 (see docs/HINDSIGHT_USAGE.md).`
    );
  }

  console.log('[api] Starting Fastify backend on http://127.0.0.1:3001...');
  spawnService('api', 'npx', ['tsx', 'server/index.ts']);

  console.log('[web] Starting Vite frontend on http://localhost:5173...');
  spawnService('web', 'npx', ['vite', '--port', '5173']);

  const shutdown = () => {
    for (const c of children) {
      if (!c.killed) c.kill();
    }
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main();
