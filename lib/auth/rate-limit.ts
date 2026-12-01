// In-memory rate limiter for auth endpoints (login & forgot-password)
const attemptStore = new Map<string, { count: number; firstAttempt: number }>();

export function checkRateLimit(
  namespace: string,
  key: string,
  maxAttempts = 5,
  windowMs = 5 * 60 * 1000
): { allowed: boolean; remainingSeconds: number } {
  const storeKey = `${namespace}:${key.toLowerCase().trim()}`;
  const record = attemptStore.get(storeKey);
  const now = Date.now();

  if (!record) {
    return { allowed: true, remainingSeconds: 0 };
  }

  if (now - record.firstAttempt >= windowMs) {
    attemptStore.delete(storeKey);
    return { allowed: true, remainingSeconds: 0 };
  }

  if (record.count >= maxAttempts) {
    const remainingSeconds = Math.ceil((windowMs - (now - record.firstAttempt)) / 1000);
    return { allowed: false, remainingSeconds };
  }

  return { allowed: true, remainingSeconds: 0 };
}

export function recordFailedAttempt(
  namespace: string,
  key: string,
  maxAttempts = 5,
  windowMs = 5 * 60 * 1000
): { count: number; remaining: number } {
  const storeKey = `${namespace}:${key.toLowerCase().trim()}`;
  const prev = attemptStore.get(storeKey);
  const now = Date.now();

  if (!prev || now - prev.firstAttempt >= windowMs) {
    attemptStore.set(storeKey, { count: 1, firstAttempt: now });
    return { count: 1, remaining: Math.max(0, maxAttempts - 1) };
  }

  const nextCount = prev.count + 1;
  attemptStore.set(storeKey, { count: nextCount, firstAttempt: prev.firstAttempt });
  return { count: nextCount, remaining: Math.max(0, maxAttempts - nextCount) };
}

export function clearRateLimit(namespace: string, ...keys: (string | undefined)[]): void {
  for (const key of keys) {
    if (!key) continue;
    attemptStore.delete(`${namespace}:${key.toLowerCase().trim()}`);
  }
}
