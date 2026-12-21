import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ExtractResult } from "../lease-finder/extract";
import { SAMPLE_LEASES } from "../lease-finder/sample-leases";
import { axeViolations } from "../test/axe";
import { LeaseFinder } from "./lease-finder";

// PDF parsing is covered by the lease finder's unit tests with real PDFs. Here the
// extractor is replaced so each test controls what a file contains and when reading ends.
const extractPdfText = vi.hoisted(() => vi.fn<() => Promise<ExtractResult>>());
vi.mock("../lease-finder/extract", () => ({ extractPdfText }));
vi.mock("../lease-finder/pdfjs", () => ({ getDocument: vi.fn() }));

const lease = SAMPLE_LEASES[0]!;
const leaseText: ExtractResult = { kind: "text", pages: [lease.paragraphs.join("\n\n")] };

function pdf(name: string): File {
  return new File(["%PDF-1.7"], name, { type: "application/pdf" });
}

/** A promise the test resolves by hand, to finish reading a file at a chosen moment. */
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => (resolve = r));
  return { promise, resolve };
}

beforeEach(() => {
  extractPdfText.mockReset();
});

describe("Lease Finder screen", () => {
  it("shows the top matches for each question when a text PDF is chosen", async () => {
    extractPdfText.mockResolvedValue(leaseText);
    const user = userEvent.setup();
    render(<LeaseFinder />);

    await user.upload(screen.getByLabelText("Choose a PDF"), pdf("lease.pdf"));

    expect(await screen.findByRole("heading", { name: /when does your lease end/i })).toBeTruthy();
    const matches = screen.getAllByRole("button", { pressed: false });
    expect(matches.length).toBeGreaterThan(0);
    expect(screen.getAllByText(/page 1/i).length).toBeGreaterThan(0);
  });

  it("says when a PDF has no text, such as a scan", async () => {
    extractPdfText.mockResolvedValue({ kind: "no_text", pageCount: 3 });
    const user = userEvent.setup();
    render(<LeaseFinder />);

    await user.upload(screen.getByLabelText("Choose a PDF"), pdf("scan.pdf"));

    expect(await screen.findByText(/couldn't find any text in scan\.pdf/i)).toBeTruthy();
  });

  it("says when a file can't be opened", async () => {
    extractPdfText.mockRejectedValue(new Error("Invalid PDF structure"));
    const user = userEvent.setup();
    render(<LeaseFinder />);

    await user.upload(screen.getByLabelText("Choose a PDF"), pdf("broken.pdf"));

    expect(await screen.findByText(/couldn't open broken\.pdf/i)).toBeTruthy();
  });

  it("keeps the second pick when the first finishes reading later", async () => {
    const first = deferred<ExtractResult>();
    const second = deferred<ExtractResult>();
    extractPdfText.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    const user = userEvent.setup();
    render(<LeaseFinder />);
    const input = screen.getByLabelText("Choose a PDF");

    await user.upload(input, pdf("old-lease.pdf"));
    await user.upload(input, pdf("new-lease.pdf"));
    expect(await screen.findByText(/reading new-lease\.pdf/i)).toBeTruthy();

    // The second file finishes first: it has no text.
    second.resolve({ kind: "no_text", pageCount: 1 });
    expect(await screen.findByText(/couldn't find any text in new-lease\.pdf/i)).toBeTruthy();

    // The first file finishes afterwards with text. Its result must be dropped.
    first.resolve(leaseText);
    await first.promise;
    await new Promise((r) => setTimeout(r, 0));
    expect(screen.queryByText(/couldn't find any text in new-lease\.pdf/i)).toBeTruthy();
    expect(screen.queryByRole("heading", { name: /when does your lease end/i })).toBeNull();
  });

  it("passes the accessibility check before and after a file is read", async () => {
    extractPdfText.mockResolvedValue(leaseText);
    const user = userEvent.setup();
    const { container } = render(<LeaseFinder />);
    expect(await axeViolations(container)).toEqual([]);

    await user.upload(screen.getByLabelText("Choose a PDF"), pdf("lease.pdf"));
    await screen.findByRole("heading", { name: /when does your lease end/i });
    await user.click(screen.getAllByRole("button", { pressed: false })[0]!);

    expect(await axeViolations(container)).toEqual([]);
  });
});
