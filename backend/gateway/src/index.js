import 'dotenv/config';
import http from 'http';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import httpProxy from 'http-proxy';
import {
  SESSION_COOKIE_NAME,
  getSession,
  getRedisClient,
  closeRedis,
  errorHandler,
} from '@ai-ide/shared';

const PORT = Number(process.env.PORT || 8000);
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
const INTERNAL_SECRET = process.env.INTERNAL_SERVICE_SECRET || '';

const SERVICES = {
  auth: process.env.AUTH_SERVICE_URL || 'http://localhost:8001',
  project: process.env.PROJECT_SERVICE_URL || 'http://localhost:8002',
  file: process.env.FILE_SERVICE_URL || 'http://localhost:8003',
  ai: process.env.AI_SERVICE_URL || 'http://localhost:8004',
  terminal: process.env.TERMINAL_SERVICE_URL || 'http://localhost:8005',
  payment: process.env.PAYMENT_SERVICE_URL || 'http://localhost:8006',
};

if (!INTERNAL_SECRET) {
  console.warn('[gateway] WARNING: INTERNAL_SERVICE_SECRET is not set. Internal service calls will fail.');
}

// Initialize Redis connection early
getRedisClient(process.env.REDIS_URL);

const app = express();
const proxy = httpProxy.createProxyServer({
  ws: true,
  xfwd: true,
  changeOrigin: true,
});

proxy.on('error', (err, req, res) => {
  console.error('[gateway:proxy] error:', err.message);
  if (res && typeof res.writeHead === 'function' && !res.headersSent) {
    res.writeHead(502, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Bad gateway: upstream service unavailable' }));
  } else if (res && typeof res.destroy === 'function') {
    res.destroy();
  }
});

// Never trust client-supplied identity or internal secret headers
function sanitizeHeaders(req) {
  delete req.headers['x-user-id'];
  delete req.headers['x-internal-secret'];
}

function attachInternalHeaders(req, userId = null) {
  sanitizeHeaders(req);
  req.headers['x-internal-secret'] = INTERNAL_SECRET;
  if (userId) {
    req.headers['x-user-id'] = String(userId);
  }
}

async function resolveSession(req) {
  const sid = req.cookies?.[SESSION_COOKIE_NAME];
  if (!sid) return null;
  const session = await getSession(sid);
  return session ? { sessionId: sid, user: session } : null;
}

const allowedOrigins = CLIENT_ORIGIN.split(',').map((s) => s.trim()).filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
  })
);
app.use(cookieParser());

// Health endpoint for the gateway
app.get('/health', (_req, res) => {
  res.json({
    service: 'gateway',
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

// Diagnostic health endpoint checking all downstream microservices
app.get('/health/services', async (_req, res) => {
  const entries = await Promise.all(
    Object.entries(SERVICES).map(async ([name, url]) => {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 3000);
        const r = await fetch(`${url}/health`, { signal: controller.signal });
        clearTimeout(timer);
        return [name, { ok: r.ok, status: r.status }];
      } catch (err) {
        return [name, { ok: false, error: err.message }];
      }
    })
  );
  const services = Object.fromEntries(entries);
  const allOk = Object.values(services).every((s) => s.ok);
  res.status(allOk ? 200 : 503).json({
    gateway: 'ok',
    allOk,
    services,
    timestamp: new Date().toISOString(),
  });
});

// Rate limiters for sensitive routes
const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many AI requests, please slow down.' },
});

const paymentLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many payment requests, please try again shortly.' },
});

// Middleware: require authenticated session for protected routes
async function requireAuth(req, res, next) {
  try {
    const resolved = await resolveSession(req);
    if (!resolved) {
      return res.status(401).json({ error: 'Unauthorized: please sign in' });
    }
    req.user = resolved.user;
    req.sessionId = resolved.sessionId;
    next();
  } catch (err) {
    next(err);
  }
}

function forwardTo(target, { stripPrefix = '' } = {}) {
  return (req, res) => {
    attachInternalHeaders(req, req.user?.id || req.user?._id || null);
    if (stripPrefix && req.url.startsWith(stripPrefix)) {
      req.url = req.url.slice(stripPrefix.length) || '/';
    }
    proxy.web(req, res, { target });
  };
}

// Auth routes (login/logout/me handled by auth service)
app.use('/api/auth', async (req, res, next) => {
  try {
    const resolved = await resolveSession(req);
    attachInternalHeaders(req, resolved?.user?.id || resolved?.user?._id || null);
    proxy.web(req, res, { target: SERVICES.auth });
  } catch (err) {
    next(err);
  }
});

// Protected routes
app.use('/api/project', requireAuth, forwardTo(SERVICES.project));
app.use('/api/file', requireAuth, forwardTo(SERVICES.file));
app.use('/api/ai', aiLimiter, requireAuth, forwardTo(SERVICES.ai));
app.use('/api/payment', paymentLimiter, requireAuth, forwardTo(SERVICES.payment));

// Terminal HTTP / socket.io polling proxy (preserve full /api/terminal prefix for socket.io)
app.use('/api/terminal', requireAuth, (req, res) => {
  attachInternalHeaders(req, req.user?.id || req.user?._id || null);
  req.url = req.originalUrl;
  proxy.web(req, res, { target: SERVICES.terminal });
});

// Fallback for direct /socket.io polling if client uses default path
app.use('/socket.io', async (req, res, next) => {
  try {
    const resolved = await resolveSession(req);
    if (!resolved) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    attachInternalHeaders(req, resolved.user?.id || resolved.user?._id || null);
    proxy.web(req, res, { target: SERVICES.terminal });
  } catch (err) {
    next(err);
  }
});

app.use((req, res) => {
  res.status(404).json({ error: `Gateway route not found: ${req.method} ${req.originalUrl}` });
});

app.use(errorHandler);

const server = http.createServer(app);

// WebSocket upgrade handling for terminal socket.io
server.on('upgrade', async (req, socket, head) => {
  const url = req.url || '';
  if (!url.startsWith('/api/terminal') && !url.startsWith('/socket.io')) {
    socket.destroy();
    return;
  }

  try {
    const cookieHeader = req.headers.cookie || '';
    const cookies = Object.fromEntries(
      cookieHeader
        .split(';')
        .map((part) => part.trim())
        .filter(Boolean)
        .map((part) => {
          const idx = part.indexOf('=');
          return idx > -1 ? [part.slice(0, idx), decodeURIComponent(part.slice(idx + 1))] : [part, ''];
        })
    );

    const sid = cookies[SESSION_COOKIE_NAME];
    if (!sid) {
      socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
      socket.destroy();
      return;
    }

    const session = await getSession(sid);
    if (!session) {
      socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
      socket.destroy();
      return;
    }

    attachInternalHeaders(req, session.id || session._id);
    proxy.ws(req, socket, head, { target: SERVICES.terminal });
  } catch (err) {
    console.error('[gateway:ws] error:', err.message);
    socket.destroy();
  }
});

server.listen(PORT, () => {
  console.log(`[gateway] listening on http://localhost:${PORT}`);
});

async function shutdown() {
  console.log('[gateway] shutting down...');
  server.close();
  await closeRedis();
  process.exit(0);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
