// Adapt CPU work to message overhead and stop/job-change latency.
// Each worker tunes independently; all reservations remain disjoint.
export function nextCpuBatch(count, elapsedMs, targetMs = 100, cap = 64) {
  if (!Number.isFinite(elapsedMs) || elapsedMs <= 0) return count;
  if (elapsedMs > targetMs * 1.5) return Math.max(1, Math.floor(count / 2));
  if (elapsedMs < targetMs * 0.5) return Math.min(cap, count * 2);
  return count;
}
export function gpuBatchConfig(capacity, mobile = false) {
  return {initial: Math.min(capacity, mobile ? 16 : 64),
    floor: 1, ceiling: capacity, maxMs: mobile ? 350 : 600};
}
// Event-stream and HTTP snapshots share a gateway sequence.
// Ignore older responses that completed after a more recent job update.
export function isNewerSnapshot(current, next) {
  return Number.isSafeInteger(next?.revision) && next.revision > (current?.revision ?? -1);
}
