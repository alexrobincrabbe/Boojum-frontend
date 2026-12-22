const BLOCKED_USERS_KEY = 'boojum_blocked_users';
export const BLOCKED_USERS_CHANGED_EVENT = 'boojum-blocked-users-changed';

function notifyBlockedUsersChanged(): void {
  window.dispatchEvent(new Event(BLOCKED_USERS_CHANGED_EVENT));
}

export function getBlockedUsers(): string[] {
  try {
    const raw = localStorage.getItem(BLOCKED_USERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

export function isUserBlocked(username: string): boolean {
  const needle = username.trim().toLowerCase();
  return getBlockedUsers().some((item) => item.toLowerCase() === needle);
}

export function blockUser(username: string): void {
  const trimmed = username.trim();
  if (!trimmed) return;
  const next = Array.from(new Set([...getBlockedUsers(), trimmed]));
  localStorage.setItem(BLOCKED_USERS_KEY, JSON.stringify(next));
  notifyBlockedUsersChanged();
}

export function unblockUser(username: string): void {
  const needle = username.trim().toLowerCase();
  const next = getBlockedUsers().filter((item) => item.toLowerCase() !== needle);
  localStorage.setItem(BLOCKED_USERS_KEY, JSON.stringify(next));
  notifyBlockedUsersChanged();
}
