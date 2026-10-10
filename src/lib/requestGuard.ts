const buckets = new Map<string, number[]>();

export function hitLimit(key: string, max: number, windowMs: number, now = Date.now()) {
  const recent = (buckets.get(key) ?? []).filter((time) => now - time < windowMs);
  if (recent.length >= max) {
    buckets.set(key, recent);
    const oldest = recent[0] ?? now;
    return {
      limited: true,
      retryAfterSec: Math.max(1, Math.ceil((oldest + windowMs - now) / 1000)),
    };
  }
  recent.push(now);
  buckets.set(key, recent);
  if (buckets.size > 10000) {
    const first = buckets.keys().next().value;
    if (first) buckets.delete(first);
  }
  return { limited: false, retryAfterSec: 0 };
}
