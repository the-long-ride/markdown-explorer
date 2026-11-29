export const TOUCH_GUIDE_STORAGE_KEY = 'markdown-explorer.touch-guide.v1';
export const TOUCH_GUIDE_INACTIVITY_MS = 14 * 24 * 60 * 60 * 1000;

export interface TouchGuideRecord {
  seenAt: number;
  lastActiveAt: number;
}

function readTouchGuideRecord(storage: Pick<Storage, 'getItem'>): TouchGuideRecord | null {
  try {
    const raw = storage.getItem(TOUCH_GUIDE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<TouchGuideRecord>;
    if (
      typeof parsed?.seenAt === 'number'
      && Number.isFinite(parsed.seenAt)
      && typeof parsed?.lastActiveAt === 'number'
      && Number.isFinite(parsed.lastActiveAt)
    ) {
      return { seenAt: parsed.seenAt, lastActiveAt: parsed.lastActiveAt };
    }
  } catch {
    // Corrupt or restricted storage triggers guide safely
  }
  return null;
}

function writeTouchGuideRecord(
  storage: Pick<Storage, 'setItem'>,
  record: TouchGuideRecord,
): void {
  try {
    storage.setItem(TOUCH_GUIDE_STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Ignore quota or private browsing storage restrictions
  }
}

export function shouldShowTouchGuide(
  storage: Pick<Storage, 'getItem'>,
  now: number = Date.now(),
): boolean {
  const record = readTouchGuideRecord(storage);
  if (!record) return true;
  return now - record.lastActiveAt >= TOUCH_GUIDE_INACTIVITY_MS;
}

export function recordTouchGuideSeen(
  storage: Pick<Storage, 'getItem' | 'setItem'>,
  now: number = Date.now(),
): void {
  const existing = readTouchGuideRecord(storage);
  writeTouchGuideRecord(storage, {
    seenAt: existing?.seenAt ?? now,
    lastActiveAt: now,
  });
}

export function touchActivityHeartbeat(
  storage: Pick<Storage, 'getItem' | 'setItem'>,
  now: number = Date.now(),
): void {
  const existing = readTouchGuideRecord(storage);
  writeTouchGuideRecord(storage, {
    seenAt: existing?.seenAt ?? now,
    lastActiveAt: now,
  });
}
