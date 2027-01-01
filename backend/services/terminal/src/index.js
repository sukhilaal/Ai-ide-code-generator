import 'dotenv/config';
import http from 'http';
import os from 'os';
import express from 'express';
import mongoose from 'mongoose';
import * as cookie from 'cookie';
import { Server } from 'socket.io';
import pty from 'node-pty';
import {
  connectDB,
  disconnectDB,
  getRedisClient,
  closeRedis,
  SESSION_COOKIE_NAME,
  getSession,
  internalFetch,
  createProjectModel,
} from '@ai-ide/shared';
import { getProjectWorkspaceDir, syncTreeToDisk } from './workspace.js';

const PORT = Number(process.env.PORT || 8005);
const FILE_SERVICE_URL = process.env.FILE_SERVICE_URL || 'http://localhost:8003';
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
const Project = createProjectModel();

const app = express();
app.get('/health', (_req, res) => {
  res.json({
    service: 'terminal',
    status: 'ok',
    platform: os.platform(),
    timestamp: new Date().toISOString(),
  });
});

const server = http.createServer(app);

const io = new Server(server, {
  path: '/api/terminal/socket.io',
  cors: {
    origin: CLIENT_ORIGIN.split(',').map((s) => s.trim()),
    credentials: true,
  },
});

// Authenticate every socket connection via session cookie stored in Redis
io.use(async (socket, next) => {
  try {
    const cookieHeader = socket.handshake.headers?.cookie || '';
    const parsed = cookie.parse(cookieHeader);
    const sid = parsed[SESSION_COOKIE_NAME];

    if (!sid) {
      return next(new Error('Unauthorized: missing session cookie'));
    }

    const session = await getSession(sid);
    if (!session) {
      return next(new Error('Unauthorized: invalid or expired session'));
    }

    socket.data.user = session;
    socket.data.userId = String(session.id || session._id);
    next();
  } catch (err) {
    next(new Error(`Authentication failed: ${err.message}`));
  }
});

function getDefaultShell() {
  if (os.platform() === 'win32') {
    return { shell: 'powershell.exe', args: ['-NoLogo'] };
  }
  return { shell: process.env.SHELL || 'bash', args: [] };
}

io.on('connection', (socket) => {
  let ptyProcess = null;

  const killPty = () => {
    if (ptyProcess) {
      try {
        ptyProcess.kill();
      } catch {
        // Ignore already-exited process errors
      }
      ptyProcess = null;
    }
  };

  socket.on('terminal:start', async ({ projectId, cols = 80, rows = 24 } = {}) => {
    try {
      if (!projectId || !mongoose.isValidObjectId(projectId)) {
        socket.emit('terminal:error', { error: 'Valid projectId is required' });
        return;
      }

      const project = await Project.findOne({
        _id: projectId,
        owner: socket.data.userId,
      }).lean();

      if (!project) {
        socket.emit('terminal:error', { error: 'Project not found or access denied' });
        return;
      }

      killPty();

      const workspaceDir = await getProjectWorkspaceDir(projectId);

      // Fetch full file tree with content from file service
      const treeData = await internalFetch(
        `${FILE_SERVICE_URL}/tree/${projectId}?includeContent=true`,
        {
          method: 'GET',
          userId: socket.data.userId,
        }
      );

      // Unwrap single root folder so files land cleanly inside workspaceDir
      const roots = treeData?.tree || [];
      if (roots.length === 1 && roots[0].type === 'folder') {
        await syncTreeToDisk(workspaceDir, roots[0].children || []);
      } else {
        await syncTreeToDisk(workspaceDir, roots);
      }

      const { shell, args } = getDefaultShell();
      ptyProcess = pty.spawn(shell, args, {
        name: 'xterm-256color',
        cols: Math.max(20, Number(cols) || 80),
        rows: Math.max(5, Number(rows) || 24),
        cwd: workspaceDir,
        env: {
          PATH: process.env.PATH,
          HOME: process.env.HOME || os.homedir(),
          USERPROFILE: process.env.USERPROFILE || os.homedir(),
          SystemRoot: process.env.SystemRoot,
          TEMP: os.tmpdir(),
          TMP: os.tmpdir(),
          TERM: 'xterm-256color',
        },
      });

      ptyProcess.onData((data) => {
        socket.emit('terminal:output', data);
      });

      ptyProcess.onExit(({ exitCode }) => {
        socket.emit('terminal:exit', { exitCode });
        ptyProcess = null;
      });

      socket.emit('terminal:ready', { workspaceDir, shell });
    } catch (err) {
      console.error('[terminal] start error:', err);
      socket.emit('terminal:error', { error: err.message || 'Failed to start terminal' });
    }
  });

  socket.on('terminal:input', (data) => {
    if (ptyProcess && typeof data === 'string') {
      ptyProcess.write(data);
    }
  });

  socket.on('terminal:resize', ({ cols, rows } = {}) => {
    if (ptyProcess && cols && rows) {
      try {
        ptyProcess.resize(Math.max(20, Number(cols)), Math.max(5, Number(rows)));
      } catch {
        // ignore resize race on exit
      }
    }
  });

  socket.on('disconnect', () => {
    killPty();
  });
});

async function start() {
  getRedisClient(process.env.REDIS_URL);
  await connectDB(process.env.MONGODB_URI, 'terminal');
  server.listen(PORT, () => {
    console.log(`[terminal] listening on http://localhost:${PORT}`);
    console.log(
      '[terminal] SECURITY NOTICE: Run user workspaces inside isolated containers in production. Keep local-only until containerized.'
    );
  });
}

start().catch((err) => {
  console.error('[terminal] fatal startup error:', err);
  process.exit(1);
});

async function shutdown() {
  server.close();
  await disconnectDB();
  await closeRedis();
  process.exit(0);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
