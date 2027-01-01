/**
 * Performs an authenticated internal HTTP request between backend services.
 */
export async function internalFetch(url, { method = 'GET', userId = null, body = undefined, headers = {} } = {}) {
  const secret = process.env.INTERNAL_SERVICE_SECRET;
  const finalHeaders = {
    'x-internal-secret': secret || '',
    ...headers,
  };

  if (userId) {
    finalHeaders['x-user-id'] = String(userId);
  }

  let payload;
  if (body !== undefined) {
    finalHeaders['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  const res = await fetch(url, {
    method,
    headers: finalHeaders,
    body: payload,
  });

  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { raw: text };
  }

  if (!res.ok) {
    const err = new Error(data?.error || `Internal request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}
