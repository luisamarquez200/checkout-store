import type { z } from 'zod';

export interface SafeStorage {
  read<T>(key: string, schema: z.ZodType<T>): T | null;
  write(key: string, value: unknown): void;
  remove(key: string): void;
}

const resolveStorage = (): Storage | null => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

/**
 * localStorage that never throws (private mode, quota, disabled storage) and validates what it
 * reads: stored data may be stale or tampered with. Callers must only store non-sensitive data.
 */
export const createSafeStorage = (storage: Storage | null = resolveStorage()): SafeStorage => ({
  read: (key, schema) => {
    try {
      const raw = storage?.getItem(key);
      if (!raw) return null;
      const parsed = schema.safeParse(JSON.parse(raw));
      return parsed.success ? parsed.data : null;
    } catch {
      return null;
    }
  },
  write: (key, value) => {
    try {
      storage?.setItem(key, JSON.stringify(value));
    } catch {
      // Persistence is best effort: the flow keeps working in memory.
    }
  },
  remove: (key) => {
    try {
      storage?.removeItem(key);
    } catch {
      // Same as write: nothing to recover.
    }
  },
});
