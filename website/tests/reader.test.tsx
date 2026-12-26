/**
 * Reader filter behaviour tests (component level, no network - fetch mocked).
 */
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ReaderPage } from "../src/pages/Reader";

const MANIFEST = {
  format: "edgesense-content-manifest",
  version: 1,
  docs: [
    { id: "main-ch-01", title: "Chapter 1 — From Sensor to Insight", category: "main", path: "content/books/main/ch-01.md", words: 100 },
    { id: "tutorials-part-00-introduction", title: "Part 0 — Introduction and Architecture", category: "tutorials", path: "content/tutorials/part-00-introduction.md", words: 80 },
    { id: "training-student-guide", title: "The Intelligent Edge — Student Guide", category: "training", path: "content/training/student-guide.md", words: 60 },
  ],
};

beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn((url: string) => {
      if (String(url).endsWith("manifest.json")) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve(MANIFEST) });
      }
      return Promise.resolve({ ok: true, text: () => Promise.resolve("# Doc\n\nHello reader.") });
    }),
  );
});

describe("Reader filters and rigor toggles", () => {
  it("lists documents and narrows by search", async () => {
    render(<MemoryRouter><ReaderPage /></MemoryRouter>);
    expect(await screen.findByText("Chapter 1 — From Sensor to Insight")).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText(/Search documents/), { target: { value: "part 0" } });
    expect(screen.queryByText("Chapter 1 — From Sensor to Insight")).not.toBeInTheDocument();
    expect(screen.getByText("Part 0 — Introduction and Architecture")).toBeInTheDocument();
  });

  it("filters by category chip", async () => {
    render(<MemoryRouter><ReaderPage /></MemoryRouter>);
    await screen.findByText("Chapter 1 — From Sensor to Insight");
    fireEvent.click(screen.getByRole("button", { name: "Training guides" }));
    expect(screen.getByText("The Intelligent Edge — Student Guide")).toBeInTheDocument();
    expect(screen.queryByText("Chapter 1 — From Sensor to Insight")).not.toBeInTheDocument();
  });

  it("persists the rigor toggle and applies hiding classes", async () => {
    render(<MemoryRouter><ReaderPage /></MemoryRouter>);
    await screen.findByText("Chapter 1 — From Sensor to Insight");
    fireEvent.click(screen.getByRole("radio", { name: "Applied" }));
    await waitFor(() => {
      expect(localStorage.getItem("edgesense-rigor-v1")).toBe("applied");
      expect(document.body.classList.contains("rigor-hide-analytical")).toBe(true);
    });
    fireEvent.click(screen.getByRole("radio", { name: "All" }));
    expect(document.body.classList.contains("rigor-hide-analytical")).toBe(false);
  });
});
