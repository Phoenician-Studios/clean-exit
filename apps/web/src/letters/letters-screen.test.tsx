import { LETTER_TEMPLATES, type LettersResponse } from "@clean-exit/shared";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axeViolations } from "../test/axe";
import { LettersScreen } from "./letters-screen";

const LETTERS: LettersResponse = {
  templates: [...LETTER_TEMPLATES],
  details: {
    renterName: "Test Renter",
    oldAddress: "1200 Example St",
    newAddress: "800 Sample Ave",
    moveOutDate: "2027-02-06",
    timeZone: "America/Chicago",
  },
  sent: [{ id: "l1", kind: "notice", body: "My notice.", sentOn: "2026-12-20" }],
};

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const movesOk = () =>
  json(200, { moves: [{ id: "move-1", movingDay: "2027-02-06", status: "planning" }] });

function mockApi(handlers: Record<string, () => Response | Promise<Response>>) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const handler = handlers[`${init?.method ?? "GET"} ${url}`];
      if (!handler) throw new Error(`No mock for ${url}`);
      return handler();
    }),
  );
}

function renderScreen(path = "/letters") {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <LettersScreen />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

afterEach(() => vi.unstubAllGlobals());

describe("Letters screen", () => {
  it("shows a loading state", async () => {
    mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-1/letters": () => new Promise(() => {}),
    });
    const { container } = renderScreen();
    expect(await screen.findByText("Loading your letters")).toBeTruthy();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("says when the letters couldn't load, and tries again", async () => {
    const user = userEvent.setup();
    let fail = true;
    mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-1/letters": () =>
        fail ? json(500, { error: "internal_error", requestId: "r" }) : json(200, LETTERS),
    });
    const { container } = renderScreen();
    expect(await screen.findByText(/couldn't load your letters/)).toBeTruthy();
    expect(await axeViolations(container)).toEqual([]);
    fail = false;
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(
      await screen.findByRole("heading", { name: "Notice that you're moving out" }),
    ).toBeTruthy();
  });

  it("shows an empty state before a Move is set up", async () => {
    mockApi({ "GET /api/v1/moves": () => json(200, { moves: [] }) });
    const { container } = renderScreen();
    expect(await screen.findByRole("heading", { name: "Set up your move first" })).toBeTruthy();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("lists each letter with whether it's been sent", async () => {
    mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-1/letters": () => json(200, LETTERS),
    });
    const { container } = renderScreen();

    expect(await screen.findByText("Sent on Sun, Dec 20")).toBeTruthy();
    expect(screen.getAllByText("Not sent yet")).toHaveLength(2);
    expect(
      screen
        .getByRole("link", { name: "Write again: Notice that you're moving out" })
        .getAttribute("href"),
    ).toBe("/letters/notice");
    expect(
      screen
        .getByRole("link", { name: "Write: Give your landlord your forwarding address" })
        .getAttribute("href"),
    ).toBe("/letters/forwarding_address");
    expect(await axeViolations(container)).toEqual([]);
  });

  it("opens the Move chosen with ?move=, and keeps it in its links", async () => {
    mockApi({
      "GET /api/v1/moves": () =>
        json(200, {
          moves: [
            { id: "move-1", movingDay: "2027-02-06", status: "planning" },
            { id: "move-2", movingDay: "2027-09-01", status: "planning" },
          ],
        }),
      "GET /api/v1/moves/move-2/letters": () => json(200, { ...LETTERS, sent: [] }),
    });
    renderScreen("/letters?move=move-2");

    const link = await screen.findByRole("link", { name: "Write: Notice that you're moving out" });
    expect(link.getAttribute("href")).toBe("/letters/notice?move=move-2");
  });
});
