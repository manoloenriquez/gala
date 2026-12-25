/**
 * Key-value adapter that splits long values across several entries. iOS Keychain-backed
 * SecureStore warns above ~2 KB per value and a Supabase session is larger than that.
 * Pure logic lives here (testable); the backing store is injected.
 */
export interface KV {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

export const CHUNK_SIZE = 1800;
const safe = (key: string) => key.replace(/[^A-Za-z0-9._-]/g, "_");

export function createChunkedStore(kv: KV, chunkSize = CHUNK_SIZE) {
  const countKey = (key: string) => `${safe(key)}.n`;
  const partKey = (key: string, i: number) => `${safe(key)}.${i}`;

  async function removeItem(key: string) {
    const n = Number((await kv.getItem(countKey(key))) ?? 0);
    for (let i = 0; i < n; i++) await kv.removeItem(partKey(key, i));
    await kv.removeItem(countKey(key));
  }

  return {
    async getItem(key: string): Promise<string | null> {
      const raw = await kv.getItem(countKey(key));
      if (raw === null) return null;
      const n = Number(raw);
      const parts: string[] = [];
      for (let i = 0; i < n; i++) {
        const part = await kv.getItem(partKey(key, i));
        if (part === null) return null; // torn write — treat as signed out
        parts.push(part);
      }
      return parts.join("");
    },
    async setItem(key: string, value: string) {
      await removeItem(key);
      const n = Math.max(1, Math.ceil(value.length / chunkSize));
      for (let i = 0; i < n; i++) await kv.setItem(partKey(key, i), value.slice(i * chunkSize, (i + 1) * chunkSize));
      await kv.setItem(countKey(key), String(n));
    },
    removeItem,
  };
}
