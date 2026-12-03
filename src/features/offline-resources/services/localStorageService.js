/**
 * Lightweight localStorage wrapper for queued practice attempts and download status metadata.
 * IMPORTANT: Never store large binary PDF files in localStorage.
 */

const ATTEMPTS_KEY = 'anvikshya_pending_practice_attempts';
const DOWNLOADED_KEY = 'anvikshya_downloaded_resource_ids';

export function generateClientAttemptId() {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return `local-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function getPendingAttempts() {
  try {
    const raw = window.localStorage.getItem(ATTEMPTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function savePendingAttempt(attempt) {
  const current = getPendingAttempts();
  const clientAttemptId = attempt.clientAttemptId || generateClientAttemptId();
  const updated = [
    ...current,
    {
      ...attempt,
      clientAttemptId,
      savedAt: attempt.savedAt || new Date().toISOString(),
    },
  ];
  window.localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(updated));
  return updated;
}

export function removePendingAttempt(clientAttemptId) {
  const current = getPendingAttempts();
  const updated = current.filter((item) => item.clientAttemptId !== clientAttemptId);
  window.localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(updated));
  return updated;
}

export function clearPendingAttempts() {
  window.localStorage.removeItem(ATTEMPTS_KEY);
}

export function getDownloadedResourceIds() {
  try {
    const raw = window.localStorage.getItem(DOWNLOADED_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function markResourceDownloaded(resourceId) {
  const current = getDownloadedResourceIds();
  if (current.includes(resourceId)) return current;
  const updated = [...current, resourceId];
  window.localStorage.setItem(DOWNLOADED_KEY, JSON.stringify(updated));
  return updated;
}
