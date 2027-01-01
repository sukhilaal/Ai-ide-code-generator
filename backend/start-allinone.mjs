import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const services = [
  { name: 'auth', cwd: path.join(__dirname, 'services/auth'), port: '8001' },
  { name: 'project', cwd: path.join(__dirname, 'services/project'), port: '8002' },
  { name: 'file', cwd: path.join(__dirname, 'services/file'), port: '8003' },
  { name: 'ai', cwd: path.join(__dirname, 'services/ai'), port: '8004' },
  { name: 'terminal', cwd: path.join(__dirname, 'services/terminal'), port: '8005' },
  { name: 'payment', cwd: path.join(__dirname, 'services/payment'), port: '8006' },
  { name: 'gateway', cwd: path.join(__dirname, 'gateway'), port: String(process.env.PORT || 8000) },
];

const sharedInternalEnv = {
  AUTH_SERVICE_URL: 'http://127.0.0.1:8001',
  PROJECT_SERVICE_URL: 'http://127.0.0.1:8002',
  FILE_SERVICE_URL: 'http://127.0.0.1:8003',
  AI_SERVICE_URL: 'http://127.0.0.1:8004',
  TERMINAL_SERVICE_URL: 'http://127.0.0.1:8005',
  PAYMENT_SERVICE_URL: 'http://127.0.0.1:8006',
};

const children = [];

for (const svc of services) {
  const child = spawn('node', ['src/index.js'], {
    cwd: svc.cwd,
    env: {
      ...process.env,
      ...sharedInternalEnv,
      PORT: svc.port,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  child.stdout.on('data', (chunk) => {
    process.stdout.write(`[${svc.name}] ${chunk}`);
  });
  child.stderr.on('data', (chunk) => {
    process.stderr.write(`[${svc.name}] ${chunk}`);
  });
  child.on('exit', (code) => {
    console.log(`[supervisor] ${svc.name} exited with code ${code}`);
    if (svc.name === 'gateway') {
      shutdown(code || 0);
    }
  });

  children.push(child);
}

let shuttingDown = false;
function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    try {
      child.kill('SIGTERM');
    } catch {
      // ignore
    }
  }
  setTimeout(() => process.exit(code), 1500);
}

process.on('SIGTERM', () => shutdown(0));
process.on('SIGINT', () => shutdown(0));
