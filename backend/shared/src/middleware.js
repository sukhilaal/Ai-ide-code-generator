import crypto from 'crypto';

function timingSafeEqualStr(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Ensures requests to internal services come only from the API Gateway
 * or another trusted internal service carrying INTERNAL_SERVICE_SECRET.
 */
export function requireInternalAuth(req, res, next) {
  const expected = process.env.INTERNAL_SERVICE_SECRET;
  if (!expected) {
    return res.status(500).json({ error: 'INTERNAL_SERVICE_SECRET is not configured' });
  }
  const provided = req.headers['x-internal-secret'];
  if (!provided || !timingSafeEqualStr(String(provided), expected)) {
    return res.status(403).json({ error: 'Forbidden: direct internal access denied' });
  }
  next();
}

/**
 * Requires x-user-id forwarded by the gateway (must be paired with requireInternalAuth).
 */
export function requireUser(req, res, next) {
  const userId = req.headers['x-user-id'];
  if (!userId || typeof userId !== 'string') {
    return res.status(401).json({ error: 'Unauthorized: missing user identity' });
  }
  req.userId = userId;
  next();
}

export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function notFoundHandler(req, res) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  const status = err.status || err.statusCode || 500;
  const message = status >= 500 && process.env.NODE_ENV === 'production'
    ? 'Internal server error'
    : err.message || 'Internal server error';

  if (status >= 500) {
    console.error('[error]', err);
  }

  res.status(status).json({ error: message });
}
