import type { DepositResponse, PlanResponse, PlanTask } from "@clean-exit/shared";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axeViolations } from "../test/axe";
import { TodayScreen } from "./today-screen";

// Noon on 1 March in the Renter's time zone. Only Date is faked, so timers still run.
const NOW = new Date("2027-03-01T18:00:00Z");

function task(overrides: Partial<PlanTask> & Pick<PlanTask, "id" | "title" | "dueDate">) {
  return {
    origin: "core",
    why: `Why ${overrides.title}`,
    howTo: "",
    optional: false,
    status: "open",
    skipReason: null,
    editedByRenter: false,
    ...overrides,
  } satisfies PlanTask;
}

const PLAN: PlanResponse = {
  moveId: "move-1",
  movingDay: "2027-03-20",
  timeZone: "America/Chicago",
  tasks: [
    task({
      id: "notice",
      title: "Give your landlord written notice",
      dueDate: "2027-01-15",
      status: "done",
    }),
    task({ id: "declutter", title: "Sell or donate what you won't move", dueDate: "2027-02-25" }),
    task({ id: "movers", title: "Book movers or a truck", dueDate: "2027-03-05" }),
    task({
      id: "utilities",
      title: "Switch over your utilities",
      dueDate: "2027-03-10",
      status: "snoozed",
    }),
    task({
      id: "vet",
      title: "Get your pet's vet records",
      dueDate: "2027-03-11",
      status: "dismissed",
    }),
    task({ id: "mail", title: "Forward your mail", dueDate: "2027-03-13" }),
    task({ id: "photos", title: "Photograph every room", dueDate: "2027-03-20" }),
  ],
};

const CLOSED_PLAN: PlanResponse = {
  ...PLAN,
  moveId: "move-old",
  movingDay: "2026-12-31",
  tasks: [],
};

const DEPOSIT: DepositResponse = {
  deposit: {
    amountCents: 120000,
    movedOutOn: "2026-12-31",
    dueBy: "2027-01-30",
    receivedCents: 90000,
    receivedOn: "2027-01-25",
    status: "received",
  },
};

type Handler = (init: RequestInit | undefined) => Response | Promise<Response>;

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const movesOk = () =>
  json(200, {
    moves: [
      { id: "move-old", movingDay: CLOSED_PLAN.movingDay, status: "closed" },
      { id: "move-1", movingDay: PLAN.movingDay, status: "planning" },
    ],
  });
const planOk = () => json(200, PLAN);

/** Answers each "METHOD /path" from its handler, and records what was sent. */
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

function renderScreen(path = "/") {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <TodayScreen />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return { client, ...view };
}

const checkboxNames = (region: HTMLElement) =>
  within(region)
    .queryAllByRole("checkbox")
    .map((c) => c.closest("li")?.querySelector("label")?.textContent);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("Today screen", () => {
  it("shows a loading state while the Plan loads", async () => {
    mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-1/tasks": () => new Promise(() => {}),
    });
    const { container } = renderScreen();
    expect(await screen.findByText("Loading today's tasks")).toBeTruthy();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("says when it couldn't load, and tries again", async () => {
    const user = userEvent.setup();
    let fail = true;
    mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-1/tasks": () =>
        fail ? json(500, { error: "internal_error", requestId: "r" }) : planOk(),
    });
    const { container } = renderScreen();

    expect(await screen.findByText(/couldn't load today's tasks/)).toBeTruthy();
    expect(await axeViolations(container)).toEqual([]);
    fail = false;
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("19 days until Moving Day")).toBeTruthy();
  });

  it("asks a signed-out Renter to sign in", async () => {
    mockApi({ "GET /api/v1/moves": () => json(401, { error: "unauthorized", requestId: "r" }) });
    const { container } = renderScreen();
    expect(
      await screen.findByRole("heading", { name: "Sign in to see today's tasks" }),
    ).toBeTruthy();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("shows an empty state before a Move is set up", async () => {
    mockApi({ "GET /api/v1/moves": () => json(200, { moves: [] }) });
    const { container } = renderScreen();
    expect(
      await screen.findByRole("heading", { name: "Set up your move to get your plan" }),
    ).toBeTruthy();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("shows the countdown, the Phase, overdue Tasks first and the next three", async () => {
    mockApi({ "GET /api/v1/moves": movesOk, "GET /api/v1/moves/move-1/tasks": planOk });
    const { container } = renderScreen();

    expect(await screen.findByText("19 days until Moving Day")).toBeTruthy();
    expect(screen.getByText("Mon, Mar 1")).toBeTruthy();
    expect(screen.getByText("Phase 2 of 5: Packing")).toBeTruthy();
    expect(checkboxNames(screen.getByRole("region", { name: "Overdue" }))).toEqual([
      "Sell or donate what you won't move",
    ]);
    // Snoozed counts as still to do; done and skipped Tasks are left out.
    expect(checkboxNames(screen.getByRole("region", { name: "Next up" }))).toEqual([
      "Book movers or a truck",
      "Switch over your utilities",
      "Forward your mail",
    ]);
    expect(screen.getByRole("link", { name: "See your whole plan" }).getAttribute("href")).toBe(
      "/plan",
    );
    expect(await axeViolations(container)).toEqual([]);
  });

  it("says when nothing else is due", async () => {
    mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-1/tasks": () =>
        json(200, { ...PLAN, tasks: PLAN.tasks.filter((t) => t.status === "done") }),
    });
    renderScreen();
    expect(await screen.findByText(/Nothing else is due before Moving Day/)).toBeTruthy();
    expect(screen.queryByRole("region", { name: "Overdue" })).toBeNull();
  });

  it("checks a Task off here and updates the Plan", async () => {
    const user = userEvent.setup();
    const calls = mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-1/tasks": planOk,
      "PATCH /api/v1/tasks/movers": () => json(200, { ...PLAN.tasks[2], status: "done" }),
    });
    const { client } = renderScreen();

    await user.click(await screen.findByRole("checkbox", { name: "Book movers or a truck" }));

    expect(calls.at(-1)).toEqual({
      route: "PATCH /api/v1/tasks/movers",
      body: { action: "complete" },
    });
    // Done Tasks leave Today, and the next one moves up.
    expect(await screen.findByRole("checkbox", { name: "Photograph every room" })).toBeTruthy();
    expect(screen.queryByRole("checkbox", { name: "Book movers or a truck" })).toBeNull();
    const cached = client.getQueryData<PlanResponse>(["plan", "move-1"]);
    expect(cached?.tasks.find((t) => t.id === "movers")?.status).toBe("done");
  });

  it("says when checking off fails and keeps the Task", async () => {
    const user = userEvent.setup();
    mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-1/tasks": planOk,
      "PATCH /api/v1/tasks/movers": () => json(500, { error: "internal_error", requestId: "r" }),
    });
    const { container } = renderScreen();

    await user.click(await screen.findByRole("checkbox", { name: "Book movers or a truck" }));

    expect(await screen.findByText(/couldn't save that change/)).toBeTruthy();
    expect(screen.getByRole("checkbox", { name: "Book movers or a truck" })).toHaveProperty(
      "checked",
      false,
    );
    expect(await axeViolations(container)).toEqual([]);
  });

  it("shows a closed Move's Deposit instead of Tasks, reached from the other Moves", async () => {
    const user = userEvent.setup();
    mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-1/tasks": planOk,
      "GET /api/v1/moves/move-old/tasks": () => json(200, CLOSED_PLAN),
      "GET /api/v1/moves/move-old/deposit": () => json(200, DEPOSIT),
    });
    const { container } = renderScreen();

    const others = await screen.findByRole("navigation", { name: "Your other moves" });
    await user.click(within(others).getByRole("link", { name: "Move on Thu, Dec 31" }));

    expect(await screen.findByText("Deposit received")).toBeTruthy();
    expect(screen.getByText(/You got back \$900\.00 of \$1,200\.00/)).toBeTruthy();
    expect(screen.getByText("Moved out 60 days ago")).toBeTruthy();
    expect(screen.queryByRole("checkbox")).toBeNull();
    // Links from here keep the chosen Move, so its Plan opens rather than the current one.
    expect(screen.getByRole("link", { name: "See your whole plan" }).getAttribute("href")).toBe(
      "/plan?move=move-old",
    );
    expect(screen.queryByRole("link", { name: "Answer the lease questions" })).toBeNull();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("says when a moved-out Move's Deposit isn't tracked yet, or couldn't load", async () => {
    mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-old/tasks": () => json(200, CLOSED_PLAN),
      "GET /api/v1/moves/move-old/deposit": () => json(200, { deposit: null }),
    });
    const { unmount } = renderScreen("/?move=move-old");
    expect(await screen.findByText(/Once you've handed back the keys/)).toBeTruthy();
    unmount();

    mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-old/tasks": () => json(200, CLOSED_PLAN),
      "GET /api/v1/moves/move-old/deposit": () =>
        json(500, { error: "internal_error", requestId: "r" }),
    });
    const { container } = renderScreen("/?move=move-old");
    expect(await screen.findByText(/couldn't load your Deposit/)).toBeTruthy();
    expect(await axeViolations(container)).toEqual([]);
  });
});
