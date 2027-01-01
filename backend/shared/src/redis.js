import Redis from 'ioredis';

export const SESSION_COOKIE_NAME = 'ai_ide_session';
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

let redisClient = null;

export function getRedisClient(url = process.env.REDIS_URL || 'redis://localhost:6379') {
  if (redisClient) return redisClient;

  redisClient = new Redis(url, {
    maxRetriesPerRequest: 3,
    enableReadyCheck: true,
    retryStrategy(times) {
      return Math.min(times * 200, 3000);
    },
  });

  redisClient.on('connect', () => {
    console.log('[redis] connected');
  });

  redisClient.on('error', (err) => {
    console.error('[redis] error:', err.message);
  });

  return redisClient;
}

export async function closeRedis() {
  if (redisClient) {
    await redisClient.quit();
    redisClient = null;
  }
}

export const sessionKey = (sessionId) => `session:${sessionId}`;
export const userSessionKey = (userId) => `user:session:${userId}`;

export async function setSession(sessionId, userData, ttlSeconds = SESSION_TTL_SECONDS) {
  const redis = getRedisClient();
  const payload = JSON.stringify(userData);
  const pipeline = redis.pipeline();
  pipeline.set(sessionKey(sessionId), payload, 'EX', ttlSeconds);
  if (userData?.id || userData?._id) {
    const uid = String(userData.id || userData._id);
    pipeline.set(userSessionKey(uid), sessionId, 'EX', ttlSeconds);
  }
  await pipeline.exec();
}

export async function getSession(sessionId) {
  if (!sessionId) return null;
  const redis = getRedisClient();
  const raw = await redis.get(sessionKey(sessionId));
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function getSessionIdByUserId(userId) {
  if (!userId) return null;
  const redis = getRedisClient();
  return redis.get(userSessionKey(String(userId)));
}

export async function refreshUserSession(userId, updaterOrData) {
  const sessionId = await getSessionIdByUserId(userId);
  if (!sessionId) return null;

  const existing = await getSession(sessionId);
  if (!existing) return null;

  const next =
    typeof updaterOrData === 'function'
      ? updaterOrData(existing)
      : { ...existing, ...updaterOrData };

  const redis = getRedisClient();
  const ttl = await redis.ttl(sessionKey(sessionId));
  await setSession(sessionId, next, ttl > 0 ? ttl : SESSION_TTL_SECONDS);
  return next;
}

export async function deleteSession(sessionId, userId = null) {
  const redis = getRedisClient();
  let uid = userId;
  if (!uid && sessionId) {
    const existing = await getSession(sessionId);
    uid = existing?.id || existing?._id || null;
  }

  const pipeline = redis.pipeline();
  if (sessionId) pipeline.del(sessionKey(sessionId));
  if (uid) pipeline.del(userSessionKey(String(uid)));
  await pipeline.exec();
}

export async function invalidateCachePattern(pattern) {
  const redis = getRedisClient();
  let cursor = '0';
  do {
    const [nextCursor, keys] = await redis.scan(cursor, 'MATCH', pattern, 'COUNT', 100);
    cursor = nextCursor;
    if (keys.length > 0) {
      await redis.del(...keys);
    }
  } while (cursor !== '0');
}
