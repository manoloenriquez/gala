import { describe, expect, it } from "vitest";
import { createChunkedStore, type KV } from "./chunked-store";

function memory(): KV & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: async (k) => map.get(k) ?? null,
    setItem: async (k, v) => void map.set(k, v),
    removeItem: async (k) => void map.delete(k),
  };
}

describe("chunked store", () => {
  it("round-trips values larger than one chunk and cleans up old chunks", async () => {
    const kv = memory();
    const store = createChunkedStore(kv, 10);
    const long = "x".repeat(45);
    await store.setItem("sb-auth:token", long);
    expect(await store.getItem("sb-auth:token")).toBe(long);
    expect(kv.map.size).toBe(6); // 5 parts + count
    await store.setItem("sb-auth:token", "short");
    expect(await store.getItem("sb-auth:token")).toBe("short");
    expect(kv.map.size).toBe(2);
    await store.removeItem("sb-auth:token");
    expect(kv.map.size).toBe(0);
    expect(await store.getItem("sb-auth:token")).toBeNull();
  });

  it("treats a torn write as missing", async () => {
    const kv = memory();
    const store = createChunkedStore(kv, 4);
    await store.setItem("k", "abcdefgh");
    kv.map.delete("k.1");
    expect(await store.getItem("k")).toBeNull();
  });
});
