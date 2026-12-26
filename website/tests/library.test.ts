/**
 * Learning Library tests: MIME/size validation rules and the IndexedDB
 * persistence round-trip (via fake-indexeddb, torn down in setup.ts).
 */
import { beforeEach, describe, expect, it } from "vitest";
import {
  createLibraryStore,
  exportLibraryManifest,
  newItem,
  parseLibraryManifest,
  validateFile,
} from "../src/lib/library";

describe("validateFile", () => {
  it("accepts allowed types with a kind classification", () => {
    expect(validateFile({ type: "application/pdf", name: "book.pdf", size: 1000 }).ok).toBe(true);
    const v = validateFile({ type: "video/mp4", name: "intro.mp4", size: 500 });
    expect(v.ok).toBe(true);
    expect(v.kind).toBe("video");
    expect(validateFile({ type: "text/markdown", name: "notes.md", size: 200 }).kind).toBe("doc");
    expect(validateFile({ type: "image/png", name: "fig.png", size: 200 }).kind).toBe("image");
  });

  it("rejects oversized and empty files", () => {
    const big = validateFile({ type: "application/pdf", name: "huge.pdf", size: 26 * 1024 * 1024 });
    expect(big.ok).toBe(false);
    expect(big.error).toContain("limit");
    expect(validateFile({ type: "application/pdf", name: "empty.pdf", size: 0 }).ok).toBe(false);
  });

  it("rejects unsupported types", () => {
    const v = validateFile({ type: "application/x-msdownload", name: "virus.exe", size: 10 });
    expect(v.ok).toBe(false);
    expect(v.error).toContain("Unsupported");
  });

  it("allows extension fallback when MIME is empty", () => {
    expect(validateFile({ type: "", name: "slides.pptx", size: 999 }).ok).toBe(true);
    expect(validateFile({ type: "", name: "mystery.xyz", size: 999 }).ok).toBe(false);
  });
});

describe("library store", () => {
  let idbAvailable = true;
  beforeEach(() => { idbAvailable = typeof indexedDB !== "undefined"; });

  it("round-trips items through IndexedDB", async () => {
    const store = await createLibraryStore();
    expect(store.mode()).toBe(idbAvailable ? "idb" : "memory");
    await store.add(newItem({ name: "a.pdf", type: "application/pdf", size: 12 }, "doc"), new Blob(["a"]));
    await store.add(newItem({ name: "b.mp4", type: "video/mp4", size: 34 }, "video"), new Blob(["b"]));
    const items = await store.list();
    expect(items.length).toBe(2);
    expect(items.map((i) => i.kind).sort()).toEqual(["doc", "video"]);
    const victim = items[0];
    await store.remove(victim.id);
    expect((await store.list()).length).toBe(1);
    await store.clear();
    expect(await store.list()).toEqual([]);
  });

  it("exports and re-imports a manifest", async () => {
    const store = await createLibraryStore();
    await store.add(newItem({ name: "g.pdf", type: "application/pdf", size: 7 }, "doc"), new Blob());
    const items = await store.list();
    const json = exportLibraryManifest(items);
    const parsed = parseLibraryManifest(json);
    expect(parsed.length).toBe(1);
    expect(parsed[0].name).toBe("g.pdf");
    expect(() => parseLibraryManifest('{"format":"nope"}')).toThrow();
  });
});
