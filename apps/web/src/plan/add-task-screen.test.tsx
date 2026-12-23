import type { LibraryResponse, PlanTask } from "@clean-exit/shared";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axeViolations } from "../test/axe";
import { AddTaskScreen } from "./add-task-screen";

// Noon on 1 March in the Renter's time zone. Only Date is faked, so timers still run.
const NOW = new Date("2027-03-01T18:00:00Z");

const LIBRARY: LibraryResponse = {
  timeZone: "America/Chicago",
  tasks: [
    {
      templateId: "pet_vet_records",
      category: "pets",
      title: "Get your pet's vet records",
      why: "A new vet will ask for them.",
      howTo: "",
      suggestedDate: "2027-03-06",
      inPlan: true,
    },
    {
      templateId: "pet_tag",
      category: "pets",
      title: "Update your pet's tag",
      why: "So a lost pet finds its way to your new home.",
      howTo: "Ask your vet to update the chip.",
      suggestedDate: "2027-03-18",
      inPlan: false,
    },
    {
      templateId: "car_registration",
      category: "vehicles_and_id",
      title: "Update your car registration",
      why: "Your state expects the new address.",
      howTo: "",
      suggestedDate: "2027-03-27",
      inPlan: false,
    },
  ],
};

const ADDED: PlanTask = {
  id: "new",
  origin: "custom",
  title: "Return the cable box",
  why: "",
  howTo: "",
  dueDate: "2027-03-10",
  optional: false,
  status: "open",
  skipReason: null,
  editedByRenter: true,
};

type Handler = (init: RequestInit | undefined) => Response | Promise<Response>;

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const movesOk = () =>
  json(200, { moves: [{ id: "move-1", movingDay: "2027-03-20", status: "planning" }] });
const libraryOk = () => json(200, LIBRARY);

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

/** The form for the Renter's own Task, apart from the library's date fields. */
async function ownTaskForm() {
  return (await screen.findByLabelText("Task")).closest("form")!;
}

function renderScreen() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={["/plan/add"]}>
        <Routes>
          <Route path="/plan/add" element={<AddTaskScreen />} />
          <Route path="/plan" element={<p>The Plan screen</p>} />
        </Routes>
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

describe("Add a task screen", () => {
  it("shows a loading state while the library loads", async () => {
    mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-1/library": () => new Promise(() => {}),
    });
    const { container } = renderScreen();

    expect(await screen.findByText(/Loading the task library/i)).toBeTruthy();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("says when the library couldn't load, and tries again", async () => {
    const user = userEvent.setup();
    let fail = true;
    mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-1/library": () =>
        fail ? json(500, { error: "internal_error", requestId: "r" }) : libraryOk(),
    });
    const { container } = renderScreen();

    expect(await screen.findByText(/couldn't load the task library/i)).toBeTruthy();
    expect(await axeViolations(container)).toEqual([]);

    fail = false;
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("heading", { name: "From the library" })).toBeTruthy();
  });

  it("shows an empty state before a Move is set up", async () => {
    mockApi({ "GET /api/v1/moves": () => json(200, { moves: [] }) });
    const { container } = renderScreen();

    expect(await screen.findByText("Set up your move first")).toBeTruthy();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("lists the library by category with suggested dates, marking what's in the Plan", async () => {
    mockApi({ "GET /api/v1/moves": movesOk, "GET /api/v1/moves/move-1/library": libraryOk });
    const { container } = renderScreen();

    const pets = await screen.findByRole("region", { name: "Pets" });
    const vet = within(pets).getByRole("listitem", { name: "Get your pet's vet records" });
    expect(within(vet).getByText("In your plan")).toBeTruthy();
    expect(within(vet).queryByRole("button")).toBeNull();
    expect(screen.getByLabelText("Due date for Update your pet's tag")).toHaveProperty(
      "value",
      "2027-03-18",
    );
    const tag = within(pets).getByRole("listitem", { name: "Update your pet's tag" });
    expect(within(tag).getByText("How to")).toBeTruthy();
    expect(within(tag).getByText("Ask your vet to update the chip.")).toBeTruthy();
    expect(screen.getByRole("region", { name: "Cars and ID" })).toBeTruthy();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("adds a Library Task on the date the Renter picks", async () => {
    const user = userEvent.setup();
    const calls = mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-1/library": libraryOk,
      "POST /api/v1/moves/move-1/tasks": () => json(201, { ...ADDED, origin: "library" }),
    });
    renderScreen();

    const date = await screen.findByLabelText("Due date for Update your pet's tag");
    fireEvent.change(date, { target: { value: "2027-03-12" } });
    await user.click(screen.getByRole("button", { name: "Add Update your pet's tag" }));

    expect(calls.at(-1)).toEqual({
      route: "POST /api/v1/moves/move-1/tasks",
      body: { kind: "library", templateId: "pet_tag", dueDate: "2027-03-12" },
    });
    const item = screen.getByRole("listitem", { name: "Update your pet's tag" });
    expect(await within(item).findByText("In your plan")).toBeTruthy();
  });

  it("refuses a past date for a Library Task without sending it", async () => {
    const user = userEvent.setup();
    const calls = mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-1/library": libraryOk,
    });
    renderScreen();

    const date = await screen.findByLabelText("Due date for Update your pet's tag");
    fireEvent.change(date, { target: { value: "2027-02-27" } });
    await user.click(screen.getByRole("button", { name: "Add Update your pet's tag" }));

    expect(screen.getByText("Pick today or a later date.")).toBeTruthy();
    expect(calls.some((c) => c.route.startsWith("POST"))).toBe(false);
  });

  it("marks a Library Task as in the Plan when it was already added elsewhere", async () => {
    const user = userEvent.setup();
    mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-1/library": libraryOk,
      "POST /api/v1/moves/move-1/tasks": () =>
        json(409, { error: "already_in_plan", requestId: "r" }),
    });
    renderScreen();

    await user.click(await screen.findByRole("button", { name: "Add Update your pet's tag" }));

    const item = screen.getByRole("listitem", { name: "Update your pet's tag" });
    expect(await within(item).findByText("In your plan")).toBeTruthy();
    expect(within(item).queryByRole("alert")).toBeNull();
  });

  it("says when a Library Task couldn't be added, and adds it once however often it's pressed", async () => {
    const user = userEvent.setup();
    let finish: (r: Response) => void = () => {};
    const calls = mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-1/library": libraryOk,
      "POST /api/v1/moves/move-1/tasks": () =>
        new Promise<Response>((resolve) => (finish = resolve)),
    });
    const { container } = renderScreen();

    const add = await screen.findByRole("button", { name: "Add Update your pet's tag" });
    fireEvent.click(add);
    fireEvent.click(add);
    expect(calls.filter((c) => c.route.startsWith("POST"))).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Add Update your pet's tag" })).toHaveProperty(
      "disabled",
      true,
    );

    finish(json(500, { error: "internal_error", requestId: "r" }));
    const item = screen.getByRole("listitem", { name: "Update your pet's tag" });
    expect(await within(item).findByRole("alert")).toBeTruthy();
    expect(await axeViolations(container)).toEqual([]);
    await user.click(within(item).getByRole("button", { name: "Add Update your pet's tag" }));
    expect(calls.filter((c) => c.route.startsWith("POST"))).toHaveLength(2);
  });

  it("adds the Renter's own Task and goes back to the Plan", async () => {
    const user = userEvent.setup();
    const calls = mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-1/library": libraryOk,
      "POST /api/v1/moves/move-1/tasks": () => json(201, ADDED),
    });
    renderScreen();

    const form = await ownTaskForm();
    await user.type(within(form).getByLabelText("Task"), "Return the cable box");
    fireEvent.change(within(form).getByLabelText("Due date"), { target: { value: "2027-03-10" } });
    await user.type(screen.getByLabelText("Notes (optional)"), "Store on 5th St");
    await user.click(screen.getByRole("button", { name: "Add task" }));

    expect(calls.at(-1)).toEqual({
      route: "POST /api/v1/moves/move-1/tasks",
      body: {
        kind: "custom",
        title: "Return the cable box",
        dueDate: "2027-03-10",
        notes: "Store on 5th St",
      },
    });
    expect(await screen.findByText("The Plan screen")).toBeTruthy();
  });

  it("checks the Renter's own Task before sending it", async () => {
    const user = userEvent.setup();
    const calls = mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-1/library": libraryOk,
    });
    const { container } = renderScreen();

    await user.click(await screen.findByRole("button", { name: "Add task" }));

    expect(screen.getByText("Give the task a name, up to 60 characters.")).toBeTruthy();
    expect(screen.getAllByText("Pick today or a later date.")).toHaveLength(1);
    expect(calls.some((c) => c.route.startsWith("POST"))).toBe(false);
    expect(await axeViolations(container)).toEqual([]);
  });

  it("keeps what the Renter wrote and says so when adding their Task fails", async () => {
    const user = userEvent.setup();
    mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-1/library": libraryOk,
      "POST /api/v1/moves/move-1/tasks": () =>
        json(500, { error: "internal_error", requestId: "r" }),
    });
    renderScreen();

    const form = await ownTaskForm();
    await user.type(within(form).getByLabelText("Task"), "Return the cable box");
    fireEvent.change(within(form).getByLabelText("Due date"), { target: { value: "2027-03-10" } });
    await user.click(screen.getByRole("button", { name: "Add task" }));

    expect(await screen.findByText(/couldn't add your task/i)).toBeTruthy();
    expect(screen.getByLabelText("Task")).toHaveProperty("value", "Return the cable box");
  });
});
