import "fake-indexeddb/auto";
import "@testing-library/jest-dom/vitest";
import { IDBFactory } from "fake-indexeddb";
import { afterEach, vi } from "vitest";

afterEach(() => {
  indexedDB = new IDBFactory();
  localStorage.clear();
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});
