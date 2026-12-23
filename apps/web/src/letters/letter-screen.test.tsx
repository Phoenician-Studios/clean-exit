import { LETTER_BODY_MAX_LENGTH, LETTER_TEMPLATES, type LettersResponse } from "@clean-exit/shared";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axeViolations } from "../test/axe";
import { downloadFile } from "./download";
import { LetterScreen } from "./letter-screen";

vi.mock("./download", () => ({ downloadFile: vi.fn() }));

// Noon on 23 December in the Renter's time zone. Only Date is faked, so timers still run.
const NOW = new Date("2026-12-23T18:00:00Z");

const LETTERS: LettersResponse = {
  templates: [...LETTER_TEMPLATES],
  details: {
    renterName: "Test Renter",
    oldAddress: "1200 Example St, Apt 4B, Austin, TX 78701",
    newAddress: "800 Sample Ave, Dallas, TX 75201",
    moveOutDate: "2027-02-06",
    timeZone: "America/Chicago",
  },
  sent: [],
};

type Handler = (init: RequestInit | undefined) => Response | Promise<Response>;

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const movesOk = () =>
  json(200, { moves: [{ id: "move-1", movingDay: "2027-02-06", status: "planning" }] });
const lettersOk = () => json(200, LETTERS);

function mockApi(handlers: Record<string, Handler>) {
  const calls: { route: string; body: unknown }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const route = `${init?.method ?? "GET"} ${url}`;
      calls.push({ route, body: init?.body ? JSON.parse(String(init.body)) : undefined });
      const handler = handlers[route];
      if (!handler) throw new Error(`No mock for ${route}`);
      return handler(init);
    }),
  );
  return calls;
}

function renderScreen(kind = "notice") {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[`/letters/${kind}`]}>
        <Routes>
          <Route path="/letters/:kind" element={<LetterScreen />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const letterBox = () => screen.getByLabelText("Your letter") as HTMLTextAreaElement;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.mocked(downloadFile).mockClear();
});

describe("Letter screen", () => {
  it("shows a loading state", async () => {
    mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-1/letters": () => new Promise(() => {}),
    });
    const { container } = renderScreen();
    expect(await screen.findByText("Loading your letter")).toBeTruthy();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("says when the letter couldn't load", async () => {
    mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-1/letters": () =>
        json(500, { error: "internal_error", requestId: "r" }),
    });
    const { container } = renderScreen();
    expect(await screen.findByText(/couldn't load this letter/)).toBeTruthy();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("says when there's no such letter", async () => {
    mockApi({ "GET /api/v1/moves": movesOk, "GET /api/v1/moves/move-1/letters": lettersOk });
    const { container } = renderScreen("eviction");
    expect(await screen.findByRole("heading", { name: "We don't have that letter" })).toBeTruthy();
    expect(await axeViolations(container)).toEqual([]);
  });

  it.each(["notice", "utility_shutoff", "forwarding_address"])(
    "fills in the %s letter, with the not-legal-advice notice",
    async (kind) => {
      mockApi({ "GET /api/v1/moves": movesOk, "GET /api/v1/moves/move-1/letters": lettersOk });
      const { container } = renderScreen(kind);

      const template = LETTER_TEMPLATES.find((t) => t.kind === kind)!;
      expect(await screen.findByRole("heading", { level: 1, name: template.title })).toBeTruthy();
      expect(screen.getByText(/not legal advice/)).toBeTruthy();
      expect(letterBox().value).toMatch(/^December 23, 2026\n/);
      expect(letterBox().value).toContain("1200 Example St, Apt 4B, Austin, TX 78701");
      expect(letterBox().value).toContain("February 6, 2027");
      expect(letterBox().value).toMatch(/Test Renter$/);
      expect(screen.getByText(/Fill in the parts in brackets/)).toBeTruthy();
      expect(await axeViolations(container)).toEqual([]);
    },
  );

  it("sends the edited text to the mail link, the clipboard and the PDF", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    mockApi({ "GET /api/v1/moves": movesOk, "GET /api/v1/moves/move-1/letters": lettersOk });
    renderScreen();

    await screen.findByLabelText("Your letter");
    const edited = letterBox().value.replaceAll("[Your landlord's name]", "Ms. Lopez");
    fireEvent.change(letterBox(), { target: { value: edited } });
    expect(screen.queryByText(/Fill in the parts in brackets/)).toBeNull();

    const mail = screen.getByRole("link", { name: "Open in my mail app" }).getAttribute("href")!;
    expect(new URLSearchParams(mail.replace("mailto:?", "")).get("body")).toBe(edited);

    await user.click(screen.getByRole("button", { name: "Copy the text" }));
    expect(writeText).toHaveBeenCalledWith(edited);
    expect(await screen.findByText(/Copied/)).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Download a PDF" }));
    expect(await screen.findByText(/Your PDF is downloading/)).toBeTruthy();
    expect(vi.mocked(downloadFile)).toHaveBeenCalledWith(
      expect.any(Uint8Array),
      "notice.pdf",
      "application/pdf",
    );

    await user.click(screen.getByRole("button", { name: "Start over from the template" }));
    expect(letterBox().value).toContain("[Your landlord's name]");
  });

  it("says when copying isn't possible", async () => {
    const user = userEvent.setup();
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: vi.fn().mockRejectedValue(new Error("denied")) },
      configurable: true,
    });
    mockApi({ "GET /api/v1/moves": movesOk, "GET /api/v1/moves/move-1/letters": lettersOk });
    renderScreen();

    await user.click(await screen.findByRole("button", { name: "Copy the text" }));
    expect(await screen.findByText(/couldn't copy it/)).toBeTruthy();
  });

  it("marks the letter as sent with its text and date, once however often it's pressed", async () => {
    let finish: (r: Response) => void = () => {};
    const calls = mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-1/letters": lettersOk,
      "POST /api/v1/moves/move-1/letters": () =>
        new Promise<Response>((resolve) => (finish = resolve)),
      "GET /api/v1/moves/move-1/tasks": () => new Promise(() => {}),
    });
    const { container } = renderScreen();

    await screen.findByLabelText("Your letter");
    fireEvent.change(screen.getByLabelText("Sent on"), { target: { value: "2026-12-21" } });
    const button = screen.getByRole("button", { name: "Mark as sent" });
    fireEvent.click(button);
    fireEvent.click(button);

    const posts = calls.filter((c) => c.route.startsWith("POST"));
    expect(posts).toEqual([
      {
        route: "POST /api/v1/moves/move-1/letters",
        body: { kind: "notice", templateVersion: 1, body: letterBox().value, sentOn: "2026-12-21" },
      },
    ]);
    finish(
      json(201, {
        letter: { id: "l1", kind: "notice", body: letterBox().value, sentOn: "2026-12-21" },
        completedTaskId: "t1",
      }),
    );
    expect(
      await screen.findByText(
        /Saved as sent on Mon, Dec 21. Its task in your plan is checked off./,
      ),
    ).toBeTruthy();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("won't mark an overlong letter as sent, and says how to fix it", async () => {
    const calls = mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-1/letters": lettersOk,
    });
    const { container } = renderScreen();

    await screen.findByLabelText("Your letter");
    fireEvent.change(letterBox(), { target: { value: "x".repeat(LETTER_BODY_MAX_LENGTH + 1) } });
    expect(screen.getByText(/Your letter is 5,001 characters/)).toBeTruthy();
    expect(letterBox().getAttribute("aria-invalid")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Mark as sent" }));
    expect(calls.some((c) => c.route.startsWith("POST"))).toBe(false);
    expect(await axeViolations(container)).toEqual([]);
  });

  it("refuses a date in the future and says when saving fails", async () => {
    const user = userEvent.setup();
    const calls = mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-1/letters": lettersOk,
      "POST /api/v1/moves/move-1/letters": () =>
        json(500, { error: "internal_error", requestId: "r" }),
    });
    const { container } = renderScreen();

    await screen.findByLabelText("Your letter");
    fireEvent.change(screen.getByLabelText("Sent on"), { target: { value: "2026-12-24" } });
    await user.click(screen.getByRole("button", { name: "Mark as sent" }));
    expect(screen.getByText("Pick the day you sent it, today or earlier.")).toBeTruthy();
    expect(calls.some((c) => c.route.startsWith("POST"))).toBe(false);

    fireEvent.change(screen.getByLabelText("Sent on"), { target: { value: "2026-12-23" } });
    await user.click(screen.getByRole("button", { name: "Mark as sent" }));
    expect(await screen.findByText(/couldn't save that/)).toBeTruthy();
    expect(await axeViolations(container)).toEqual([]);
  });
});
