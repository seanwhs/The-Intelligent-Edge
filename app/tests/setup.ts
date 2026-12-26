/**
 * Vitest global setup: provide a deterministic fake IndexedDB in jsdom so the
 * storage adapter tests run the real IndexedDB code path everywhere.
 */
import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
import { afterEach } from "vitest";

afterEach(() => {
  // Deterministic teardown: every test starts from a fresh IndexedDB universe.
  indexedDB = new IDBFactory();
});
