import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import cookieParser from 'cookie-parser';
import {
  connectDB,
  disconnectDB,
  getRedisClient,
  closeRedis,
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  setSession,
  getSession,
  deleteSession,
  refreshUserSession,
  requireInternalAuth,
  asyncHandler,
  errorHandler,
  notFoundHandler,
  createUserModel,
} from '@ai-ide/shared';
import { getFirebaseAuth } from './firebaseAdmin.js';

const PORT = Number(process.env.PORT || 8001);
const IS_PROD = process.env.NODE_ENV === 'production';
const User = createUserModel();

function buildCookieOptions() {
  return {
    httpOnly: true,
    secure: IS_PROD,
    sameSite: IS_PROD ? 'none' : 'strict',
    maxAge: SESSION_TTL_SECONDS * 1000,
    path: '/',
  };
}

function serializeUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    avatar: user.avatar || '',
    credits: user.credits,
    createdAt: user.createdAt,
  };
}

const app = express();
app.use(express.json());
app.use(cookieParser());

// Health check
app.get('/health', (_req, res) => {
  res.json({ service: 'auth', status: 'ok', timestamp: new Date().toISOString() });
});

// Protect all non-health routes so only gateway/internal services can call them
app.use(requireInternalAuth);

// POST /login - verify Firebase ID token, find/create user, set Redis session cookie
app.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { idToken } = req.body || {};
    if (!idToken || typeof idToken !== 'string') {
      return res.status(400).json({ error: 'idToken is required' });
    }

    const decoded = await getFirebaseAuth().verifyIdToken(idToken);
    const { uid, email, name, picture } = decoded;

    if (!email) {
      return res.status(400).json({ error: 'Firebase account must include an email address' });
    }

    let user = await User.findOne({ $or: [{ firebaseUid: uid }, { email: email.toLowerCase() }] });

    if (!user) {
      user = await User.create({
        firebaseUid: uid,
        name: name || email.split('@')[0],
        email: email.toLowerCase(),
        avatar: picture || '',
        credits: 100,
      });
    } else {
      let dirty = false;
      if (!user.firebaseUid) {
        user.firebaseUid = uid;
        dirty = true;
      }
      if (picture && user.avatar !== picture) {
        user.avatar = picture;
        dirty = true;
      }
      if (name && !user.name) {
        user.name = name;
        dirty = true;
      }
      if (dirty) await user.save();
    }

    const sessionId = crypto.randomBytes(32).toString('hex');
    const userData = serializeUser(user);
    await setSession(sessionId, userData, SESSION_TTL_SECONDS);

    res.cookie(SESSION_COOKIE_NAME, sessionId, buildCookieOptions());
    res.json({ user: userData });
  })
);

// GET /me - return current authenticated user (refreshed from DB if needed)
app.get(
  '/me',
  asyncHandler(async (req, res) => {
    const sid = req.cookies?.[SESSION_COOKIE_NAME];
    if (!sid) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const session = await getSession(sid);
    if (!session) {
      return res.status(401).json({ error: 'Session expired' });
    }

    const user = await User.findById(session.id).lean();
    if (!user) {
      await deleteSession(sid, session.id);
      return res.status(401).json({ error: 'User not found' });
    }

    const fresh = serializeUser(user);
    await setSession(sid, fresh, SESSION_TTL_SECONDS);
    res.json({ user: fresh });
  })
);

// POST /logout - clear Redis session and cookie
app.post(
  '/logout',
  asyncHandler(async (req, res) => {
    const sid = req.cookies?.[SESSION_COOKIE_NAME];
    const userId = req.headers['x-user-id'] || null;
    if (sid || userId) {
      await deleteSession(sid, userId);
    }

    res.clearCookie(SESSION_COOKIE_NAME, {
      httpOnly: true,
      secure: IS_PROD,
      sameSite: IS_PROD ? 'none' : 'strict',
      path: '/',
    });

    res.json({ ok: true });
  })
);

// Internal helper: POST /internal/refresh-session (called by ai/payment services after credit changes)
app.post(
  '/internal/refresh-session',
  asyncHandler(async (req, res) => {
    const { userId } = req.body || {};
    if (!userId) {
      return res.status(400).json({ error: 'userId is required' });
    }

    const user = await User.findById(userId).lean();
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const fresh = serializeUser(user);
    await refreshUserSession(userId, fresh);
    res.json({ user: fresh });
  })
);

app.use(notFoundHandler);
app.use(errorHandler);

async function start() {
  getRedisClient(process.env.REDIS_URL);
  await connectDB(process.env.MONGODB_URI, 'auth');
  app.listen(PORT, () => {
    console.log(`[auth] listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('[auth] fatal startup error:', err);
  process.exit(1);
});

async function shutdown() {
  await disconnectDB();
  await closeRedis();
  process.exit(0);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
