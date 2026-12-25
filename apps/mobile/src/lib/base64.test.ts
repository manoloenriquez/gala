import { describe, expect, it } from "vitest";
import { base64ToArrayBuffer } from "./base64";

describe("base64ToArrayBuffer", () => {
  it("decodes with and without padding", () => {
    const dec = (s: string) => new TextDecoder().decode(base64ToArrayBuffer(s));
    expect(dec("aGVsbG8=")).toBe("hello");
    expect(dec("aGVsbG8gd29ybGQ")).toBe("hello world");
    expect(dec("YQ==")).toBe("a");
    expect(base64ToArrayBuffer("/9j/").byteLength).toBe(3);
    expect(Array.from(new Uint8Array(base64ToArrayBuffer("/9j/")))).toEqual([0xff, 0xd8, 0xff]);
  });
});
