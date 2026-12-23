import type { PlanResponse, PlanTask } from "@clean-exit/shared";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axeViolations } from "../test/axe";
import { PlanScreen } from "./plan-screen";

// Noon on 1 March in the Renter's time zone. Only Date is faked, so timers still run.
const NOW = new Date("2027-03-01T18:00:00Z");

function task(overrides: Partial<PlanTask> & Pick<PlanTask, "id" | "title" | "dueDate">) {
  return {
    origin: "core",
    why: `Why ${overrides.title}`,
    howTo: `How to ${overrides.title}`,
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
      origin: "rule",
      status: "done",
    }),
    task({
      id: "declutter",
      title: "Sell or donate what you won't move",
      dueDate: "2027-02-25",
      origin: "library",
      optional: true,
    }),
    task({
      id: "vet",
      title: "Get your pet's vet records",
      dueDate: "2027-02-27",
      origin: "library",
      status: "dismissed",
      skipReason: "Vet emails them",
    }),
    task({ id: "movers", title: "Book movers or a truck", dueDate: "2027-03-05", origin: "rule" }),
    task({
      id: "utilities",
      title: "Switch over your utilities",
      dueDate: "2027-03-10",
      status: "snoozed",
      editedByRenter: true,
    }),
    task({ id: "mail", title: "Forward your mail", dueDate: "2027-03-13" }),
    task({ id: "cable", title: "Return the cable box", dueDate: "2027-03-17", origin: "custom" }),
  ],
};

type Handler = (init: RequestInit | undefined) => Response | Promise<Response>;

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const movesOk = () =>
  json(200, { moves: [{ id: "move-1", movingDay: PLAN.movingDay, status: "planning" }] });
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

/** A PATCH handler that applies the change the way the API would. */
function patchFor(id: string) {
  return (init: RequestInit | undefined) => {
    const change = JSON.parse(String(init?.body));
    const original = PLAN.tasks.find((t) => t.id === id)!;
    const saved: PlanTask = { ...original };
    if (change.action === "complete") Object.assign(saved, { status: "done", skipReason: null });
    if (change.action === "reopen") Object.assign(saved, { status: "open", skipReason: null });
    if (change.action === "skip")
      Object.assign(saved, { status: "dismissed", skipReason: change.reason || null });
    if (change.action === "snooze")
      Object.assign(saved, { status: "snoozed", dueDate: change.until, editedByRenter: true });
    if (change.action === "edit")
      Object.assign(saved, {
        title: change.title,
        dueDate: change.dueDate,
        howTo: change.notes ?? "",
        editedByRenter: true,
      });
    return json(200, saved);
  };
}

function renderScreen(path = "/plan") {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <PlanScreen />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("Plan screen", () => {
  it("shows a loading state while the Plan loads", async () => {
    mockApi({ "GET /api/v1/moves": () => new Promise<Response>(() => {}) });
    const { container } = renderScreen();
    expect(screen.getByRole("status").textContent).toContain("Loading your plan");
    expect(await axeViolations(container)).toEqual([]);
  });

  it("says when the Plan couldn't load, and tries again", async () => {
    const user = userEvent.setup();
    let fail = true;
    mockApi({
      "GET /api/v1/moves": () =>
        fail ? json(500, { error: "internal_error", requestId: "r" }) : movesOk(),
      "GET /api/v1/moves/move-1/tasks": planOk,
    });
    const { container } = renderScreen();

    expect((await screen.findByRole("alert")).textContent).toMatch(/couldn't load your plan/i);
    expect(await axeViolations(container)).toEqual([]);

    fail = false;
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Forward your mail")).toBeTruthy();
  });

  it("asks a signed-out Renter to sign in, and can sign in as the test Renter locally", async () => {
    const user = userEvent.setup();
    let signedIn = false;
    mockApi({
      "GET /api/v1/moves": () =>
        signedIn ? movesOk() : json(401, { error: "unauthorized", requestId: "r" }),
      "POST /api/v1/test/sign-in": () => {
        signedIn = true;
        return json(200, { renterId: "seed-renter", expiresAt: "2027-03-08T00:00:00.000Z" });
      },
      "GET /api/v1/moves/move-1/tasks": planOk,
    });
    const { container } = renderScreen();

    expect(await screen.findByRole("heading", { name: "Sign in to see your plan" })).toBeTruthy();
    expect(await axeViolations(container)).toEqual([]);

    await user.click(screen.getByRole("button", { name: "Sign in as the test Renter" }));
    expect(await screen.findByText("Forward your mail")).toBeTruthy();
  });

  it("shows an empty state before a Move is set up", async () => {
    mockApi({ "GET /api/v1/moves": () => json(200, { moves: [] }) });
    const { container } = renderScreen();
    expect(
      await screen.findByRole("heading", { name: /appears once you set up your move/ }),
    ).toBeTruthy();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("shows an empty state for a Plan with no Tasks", async () => {
    mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-1/tasks": () => json(200, { ...PLAN, tasks: [] }),
    });
    renderScreen();
    expect(await screen.findByRole("heading", { name: "Your plan has no tasks yet" })).toBeTruthy();
  });

  it("shows overdue Tasks first, then every Task by week with its why line", async () => {
    mockApi({ "GET /api/v1/moves": movesOk, "GET /api/v1/moves/move-1/tasks": planOk });
    const { container } = renderScreen();

    const overdue = await screen.findByRole("region", { name: "Overdue" });
    expect(within(overdue).getByText("Sell or donate what you won't move")).toBeTruthy();
    expect(within(overdue).getByText("Overdue by 4 days")).toBeTruthy();
    expect(within(overdue).queryByText("Get your pet's vet records")).toBeNull();

    expect(screen.getByText("1 of 6 tasks done")).toBeTruthy();
    const weeks = screen
      .getAllByRole("region")
      .map((r) => r.getAttribute("aria-label") ?? "Overdue");
    expect(weeks).toEqual([
      "Overdue",
      "9 weeks before Moving Day",
      "3 weeks before Moving Day",
      "2 weeks before Moving Day",
      "1 week before Moving Day",
      "Moving week",
    ]);
    expect(screen.getByText("Why Book movers or a truck")).toBeTruthy();
    expect(screen.getByText("Optional. Why Sell or donate what you won't move")).toBeTruthy();
    expect(screen.getByText(/^Snoozed\. Due/)).toBeTruthy();
    expect(screen.getByText("Your reason: Vet emails them")).toBeTruthy();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("counts today in the Renter's time zone, not the device's", async () => {
    // 10 PM on 1 March in Chicago is already 2 March in UTC and further east.
    vi.setSystemTime(new Date("2027-03-02T04:00:00Z"));
    mockApi({ "GET /api/v1/moves": movesOk, "GET /api/v1/moves/move-1/tasks": planOk });
    renderScreen();
    const overdue = await screen.findByRole("region", { name: "Overdue" });
    expect(within(overdue).getByText("Overdue by 4 days")).toBeTruthy();
  });

  it("moves on to the next day when the screen stays open past midnight", async () => {
    mockApi({ "GET /api/v1/moves": movesOk, "GET /api/v1/moves/move-1/tasks": planOk });
    renderScreen();
    const overdue = await screen.findByRole("region", { name: "Overdue" });
    expect(within(overdue).getByText("Overdue by 4 days")).toBeTruthy();

    vi.setSystemTime(new Date("2027-03-02T06:30:00Z"));
    act(() => void fireEvent.focus(window));
    expect(within(overdue).getByText("Overdue by 5 days")).toBeTruthy();
  });

  it("checks a Task off and saves it", async () => {
    const user = userEvent.setup();
    const calls = mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-1/tasks": planOk,
      "PATCH /api/v1/tasks/mail": patchFor("mail"),
    });
    renderScreen();

    const checkbox = await screen.findByRole("checkbox", { name: "Forward your mail" });
    await user.click(checkbox);

    expect(calls.at(-1)).toEqual({
      route: "PATCH /api/v1/tasks/mail",
      body: { action: "complete" },
    });
    expect(
      await screen.findByRole("checkbox", { name: "Forward your mail", checked: true }),
    ).toBeTruthy();
  });

  it("skips a Task with a reason", async () => {
    const user = userEvent.setup();
    const calls = mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-1/tasks": planOk,
      "PATCH /api/v1/tasks/movers": patchFor("movers"),
    });
    renderScreen();

    await user.click(await screen.findByRole("button", { name: "Skip: Book movers or a truck" }));
    const dialog = screen.getByRole("dialog");
    await user.type(within(dialog).getByLabelText(/Reason/), "Friends are helping");
    await user.click(within(dialog).getByRole("button", { name: "Skip task" }));

    expect(calls.at(-1)).toEqual({
      route: "PATCH /api/v1/tasks/movers",
      body: { action: "skip", reason: "Friends are helping" },
    });
    expect(await screen.findByText("Your reason: Friends are helping")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Undo skip: Book movers or a truck" })).toBeTruthy();
  });

  it("snoozes a Task to a date the Renter picks, and refuses a date in the past", async () => {
    const user = userEvent.setup();
    const calls = mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-1/tasks": planOk,
      "PATCH /api/v1/tasks/movers": patchFor("movers"),
    });
    const { container } = renderScreen();

    await user.click(await screen.findByRole("button", { name: "Snooze: Book movers or a truck" }));
    const dialog = screen.getByRole("dialog");
    const date = within(dialog).getByLabelText("New due date") as HTMLInputElement;
    expect(date.value).toBe("2027-03-08");
    expect(await axeViolations(container)).toEqual([]);

    await user.clear(date);
    await user.type(date, "2027-02-01");
    await user.click(within(dialog).getByRole("button", { name: "Snooze" }));
    expect(within(dialog).getByText("Pick today or a later date.")).toBeTruthy();
    expect(calls.some((c) => c.route.startsWith("PATCH"))).toBe(false);

    await user.clear(date);
    await user.type(date, "2027-03-12");
    await user.click(within(dialog).getByRole("button", { name: "Snooze" }));
    expect(calls.at(-1)).toEqual({
      route: "PATCH /api/v1/tasks/movers",
      body: { action: "snooze", until: "2027-03-12" },
    });
    expect(await screen.findByText("Snoozed. Due Fri, Mar 12")).toBeTruthy();
  });

  it("opens a Task's how-to", async () => {
    const user = userEvent.setup();
    mockApi({ "GET /api/v1/moves": movesOk, "GET /api/v1/moves/move-1/tasks": planOk });
    renderScreen();

    const toggle = await screen.findByRole("button", { name: "How to: Forward your mail" });
    expect(screen.getByText("How to Forward your mail").hidden).toBe(true);
    await user.click(toggle);
    expect(screen.getByText("How to Forward your mail").hidden).toBe(false);
    expect(
      screen
        .getByRole("button", { name: "Hide how to: Forward your mail" })
        .getAttribute("aria-expanded"),
    ).toBe("true");
  });

  it("filters by where Tasks came from", async () => {
    const user = userEvent.setup();
    mockApi({ "GET /api/v1/moves": movesOk, "GET /api/v1/moves/move-1/tasks": planOk });
    renderScreen();

    await user.click(await screen.findByRole("button", { name: "Your own" }));
    expect(screen.getByText("Return the cable box")).toBeTruthy();
    expect(screen.queryByText("Forward your mail")).toBeNull();
    expect(screen.queryByRole("region", { name: "Overdue" })).toBeNull();
  });

  it("says when a change couldn't be saved and keeps the Task as it was", async () => {
    const user = userEvent.setup();
    mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-1/tasks": planOk,
      "PATCH /api/v1/tasks/mail": () => json(500, { error: "internal_error", requestId: "r" }),
    });
    const { container } = renderScreen();

    await user.click(await screen.findByRole("checkbox", { name: "Forward your mail" }));

    expect(await screen.findByText(/couldn't save that change/i)).toBeTruthy();
    expect(screen.getByRole("checkbox", { name: "Forward your mail" })).toHaveProperty(
      "checked",
      false,
    );
    expect(await axeViolations(container)).toEqual([]);
  });

  it("locks a Task while its change is saving", async () => {
    const user = userEvent.setup();
    let finish: (r: Response) => void = () => {};
    mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-1/tasks": planOk,
      "PATCH /api/v1/tasks/mail": () => new Promise<Response>((resolve) => (finish = resolve)),
    });
    renderScreen();

    await user.click(await screen.findByRole("checkbox", { name: "Forward your mail" }));
    expect(screen.getByRole("checkbox", { name: "Forward your mail" })).toHaveProperty(
      "disabled",
      true,
    );

    finish(await patchFor("mail")({ body: '{"action":"complete"}' }));
    expect(
      await screen.findByRole("checkbox", { name: "Forward your mail", checked: true }),
    ).toHaveProperty("disabled", false);
  });

  it("links to adding a Task, from the Plan and from an empty Plan", async () => {
    mockApi({ "GET /api/v1/moves": movesOk, "GET /api/v1/moves/move-1/tasks": planOk });
    const { unmount } = renderScreen();
    expect((await screen.findByRole("link", { name: "Add a task" })).getAttribute("href")).toBe(
      "/plan/add",
    );
    unmount();

    mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-1/tasks": () => json(200, { ...PLAN, tasks: [] }),
    });
    renderScreen();
    await screen.findByText("Your plan has no tasks yet");
    expect(screen.getAllByRole("link", { name: "Add a task" })).toHaveLength(1);
  });

  it("offers Edit only on the Renter's own Tasks and Delete on any Task they added", async () => {
    mockApi({ "GET /api/v1/moves": movesOk, "GET /api/v1/moves/move-1/tasks": planOk });
    renderScreen();
    await screen.findByRole("checkbox", { name: "Forward your mail" });

    const named = (prefix: string) =>
      screen
        .queryAllByRole("button", { name: new RegExp(`^${prefix}: `) })
        .map((b) => b.getAttribute("aria-label"));
    expect(named("Edit")).toEqual(["Edit: Return the cable box"]);
    expect(named("Delete").sort()).toEqual([
      "Delete: Get your pet's vet records",
      "Delete: Return the cable box",
      "Delete: Sell or donate what you won't move",
    ]);
    // The Renter's own Task shows its notes under "Notes" rather than "How to".
    expect(screen.getByRole("button", { name: "Notes: Return the cable box" })).toBeTruthy();
  });

  it("edits the Renter's own Task and refuses a date in the past", async () => {
    const user = userEvent.setup();
    const calls = mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-1/tasks": planOk,
      "PATCH /api/v1/tasks/cable": patchFor("cable"),
    });
    const { container } = renderScreen();

    await user.click(await screen.findByRole("button", { name: "Edit: Return the cable box" }));
    const dialog = screen.getByRole("dialog", { name: "Edit task" });
    const title = within(dialog).getByLabelText("Task");
    const date = within(dialog).getByLabelText("Due date");
    expect(title).toHaveProperty("value", "Return the cable box");

    fireEvent.change(date, { target: { value: "2027-02-20" } });
    await user.click(within(dialog).getByRole("button", { name: "Save task" }));
    expect(within(dialog).getByText("Pick today or a later date.")).toBeTruthy();
    expect(await axeViolations(container)).toEqual([]);

    await user.clear(title);
    await user.type(title, "Return the cable box and remote");
    fireEvent.change(date, { target: { value: "2027-03-18" } });
    const notes = within(dialog).getByLabelText("Notes (optional)");
    await user.clear(notes);
    await user.type(notes, "Store on 5th St");
    await user.click(within(dialog).getByRole("button", { name: "Save task" }));

    expect(calls.at(-1)).toEqual({
      route: "PATCH /api/v1/tasks/cable",
      body: {
        action: "edit",
        title: "Return the cable box and remote",
        dueDate: "2027-03-18",
        notes: "Store on 5th St",
      },
    });
    expect(
      await screen.findByRole("checkbox", { name: "Return the cable box and remote" }),
    ).toBeTruthy();
  });

  it("asks before deleting a Task, then takes it out of the Plan", async () => {
    const user = userEvent.setup();
    const calls = mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-1/tasks": planOk,
      "DELETE /api/v1/tasks/declutter": () => new Response(null, { status: 204 }),
    });
    const { container } = renderScreen();
    const deleteButton = await screen.findByRole("button", {
      name: "Delete: Sell or donate what you won't move",
    });

    await user.click(deleteButton);
    let dialog = screen.getByRole("dialog", { name: /Delete "Sell or donate/ });
    expect(await axeViolations(container)).toEqual([]);
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(calls.some((c) => c.route.startsWith("DELETE"))).toBe(false);

    await user.click(deleteButton);
    dialog = screen.getByRole("dialog", { name: /Delete "Sell or donate/ });
    await user.click(within(dialog).getByRole("button", { name: "Delete task" }));

    expect(calls.at(-1)?.route).toBe("DELETE /api/v1/tasks/declutter");
    await act(async () => {});
    expect(
      screen.queryByRole("checkbox", { name: "Sell or donate what you won't move" }),
    ).toBeNull();
  });

  it("keeps a Task and says so when deleting it fails", async () => {
    const user = userEvent.setup();
    mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-1/tasks": planOk,
      "DELETE /api/v1/tasks/cable": () => json(500, { error: "internal_error", requestId: "r" }),
    });
    renderScreen();

    await user.click(await screen.findByRole("button", { name: "Delete: Return the cable box" }));
    await user.click(screen.getByRole("button", { name: "Delete task" }));

    expect(await screen.findByText(/couldn't save that change/i)).toBeTruthy();
    expect(screen.getByRole("checkbox", { name: "Return the cable box" })).toBeTruthy();
  });

  it("opens the Move chosen with ?move=, and keeps it in its links", async () => {
    mockApi({
      "GET /api/v1/moves": () =>
        json(200, {
          moves: [
            { id: "move-1", movingDay: PLAN.movingDay, status: "planning" },
            { id: "move-2", movingDay: "2027-09-01", status: "planning" },
          ],
        }),
      "GET /api/v1/moves/move-2/tasks": () => json(200, { ...PLAN, moveId: "move-2" }),
    });
    renderScreen("/plan?move=move-2");

    expect((await screen.findByRole("link", { name: "Add a task" })).getAttribute("href")).toBe(
      "/plan/add?move=move-2",
    );
  });
});
