import type { LeaseAnswersResponse } from "@clean-exit/shared";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axeViolations } from "../test/axe";
import { LeaseScreen } from "./lease-screen";

const ANSWERED_AT = "2027-02-01T15:00:00.000Z";
const SAVED: LeaseAnswersResponse = {
  answers: [{ question: "notice_days", notStated: false, value: 30, answeredAt: ANSWERED_AT }],
};

type Handler = (init: RequestInit | undefined) => Response | Promise<Response>;

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const movesOk = () =>
  json(200, { moves: [{ id: "move-1", movingDay: "2027-03-20", status: "planning" }] });
const leaseOk = () => json(200, SAVED);

/** Answers each "METHOD /path" from its handler, and records the bodies sent. */
function mockApi(handlers: Record<string, Handler>) {
  const sent: unknown[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const route = `${init?.method ?? "GET"} ${url}`;
      if (init?.body) sent.push(JSON.parse(String(init.body)));
      const handler = handlers[route];
      if (!handler) throw new Error(`No mock for ${route}`);
      return handler(init);
    }),
  );
  return sent;
}

/** Saves the answers it's sent, the way the API would, on top of SAVED. */
function saveOk(init: RequestInit | undefined) {
  const { answers } = JSON.parse(String(init?.body)) as { answers: { question: string }[] };
  const kept = SAVED.answers.filter((a) => !answers.some((b) => b.question === a.question));
  return json(200, {
    answers: [...kept, ...answers.map((a) => ({ ...a, answeredAt: ANSWERED_AT }))],
  });
}

/** Phone widths fail the desktop media query; jsdom has no matchMedia, which reads as desktop. */
function usePhoneWidth() {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

function renderScreen() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return { client, ...renderUi(client) };
}

function renderUi(client: QueryClient) {
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <LeaseScreen />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const group = (name: string) => screen.getByRole("group", { name });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Lease Questions screen", () => {
  it("shows a loading state while the answers load", async () => {
    mockApi({ "GET /api/v1/moves": () => new Promise<Response>(() => {}) });
    const { container } = renderScreen();
    expect(screen.getByRole("status").textContent).toContain("Loading your lease questions");
    expect(await axeViolations(container)).toEqual([]);
  });

  it("says when the answers couldn't load, and tries again", async () => {
    let fail = true;
    mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-1/lease": () => (fail ? json(500, { error: "internal" }) : leaseOk()),
    });
    const { container } = renderScreen();
    expect((await screen.findByRole("alert")).textContent).toContain("couldn't load");
    expect(await axeViolations(container)).toEqual([]);

    fail = false;
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("group", { name: "When does your lease end?" })).toBeTruthy();
  });

  it("asks a signed-out Renter to sign in", async () => {
    mockApi({ "GET /api/v1/moves": () => json(401, { error: "unauthorized" }) });
    const { container } = renderScreen();
    expect(await screen.findByText("Sign in to see your lease questions")).toBeTruthy();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("asks for move setup first when there is no Move", async () => {
    mockApi({ "GET /api/v1/moves": () => json(200, { moves: [] }) });
    const { container } = renderScreen();
    expect(await screen.findByText("Set up your move first")).toBeTruthy();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("shows all six questions on a desktop, with saved answers filled in", async () => {
    mockApi({ "GET /api/v1/moves": movesOk, "GET /api/v1/moves/move-1/lease": leaseOk });
    const { container } = renderScreen();
    await screen.findByRole("group", { name: "When does your lease end?" });
    expect(screen.getAllByRole("group", { name: /\?$/ })).toHaveLength(6);
    const notice = group("How many days' notice do you have to give before you leave?");
    expect(within(notice).getByLabelText<HTMLInputElement>("Number of days").value).toBe("30");
    expect(screen.getByRole("link", { name: "lease finder" }).getAttribute("href")).toBe(
      "/lease-finder",
    );
    expect(await axeViolations(container)).toEqual([]);
  });

  it("saves the answered questions together, including 'my lease doesn't say'", async () => {
    const sent = mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-1/lease": leaseOk,
      "PUT /api/v1/moves/move-1/lease": saveOk,
    });
    const { container } = renderScreen();
    const deposit = await screen.findByRole("group", { name: "How much is your deposit?" });
    await userEvent.type(within(deposit).getByRole("textbox"), "1,250");
    const walkthrough = group("Does your lease require a move-out walkthrough with your landlord?");
    await userEvent.click(within(walkthrough).getByLabelText("My lease doesn't say"));
    await userEvent.click(screen.getByRole("button", { name: "Save answers" }));

    expect(
      await screen.findByText("Saved. Your plan will update to match your lease."),
    ).toBeTruthy();
    expect(sent).toEqual([
      {
        answers: [
          { question: "notice_days", notStated: false, value: 30 },
          { question: "deposit", notStated: false, value: 125000 },
          { question: "walkthrough", notStated: true, value: null },
        ],
      },
    ]);
    expect(screen.getByRole("link", { name: "Go to your plan" })).toBeTruthy();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("marks invalid answers and saves nothing until they're fixed", async () => {
    const sent = mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-1/lease": leaseOk,
    });
    const { container } = renderScreen();
    const deposit = await screen.findByRole("group", { name: "How much is your deposit?" });
    await userEvent.type(within(deposit).getByRole("textbox"), "a lot");
    await userEvent.click(screen.getByRole("button", { name: "Save answers" }));

    expect(within(deposit).getByText("Enter an amount in dollars, like 1,250.")).toBeTruthy();
    expect(screen.getByText("Some answers need fixing. They're marked above.")).toBeTruthy();
    expect(sent).toEqual([]);
    expect(await axeViolations(container)).toEqual([]);
  });

  it("says when saving failed, and locks the button while a save runs", async () => {
    let finish: (res: Response) => void = () => {};
    mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-1/lease": leaseOk,
      "PUT /api/v1/moves/move-1/lease": () => new Promise<Response>((r) => (finish = r)),
    });
    const { container } = renderScreen();
    await screen.findByRole("group", { name: "How much is your deposit?" });
    await userEvent.click(screen.getByRole("button", { name: "Save answers" }));

    const saving = await screen.findByRole("button", { name: "Saving..." });
    expect(saving.hasAttribute("disabled")).toBe(true);
    finish(json(500, { error: "internal" }));
    expect(await screen.findByText(/We couldn't save your answers/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Save answers" }).hasAttribute("disabled")).toBe(
      false,
    );
    expect(await axeViolations(container)).toEqual([]);
  });

  it("stops saying Saved once an answer changes again", async () => {
    mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-1/lease": leaseOk,
      "PUT /api/v1/moves/move-1/lease": saveOk,
    });
    renderScreen();
    const deposit = await screen.findByRole("group", { name: "How much is your deposit?" });
    await userEvent.type(within(deposit).getByRole("textbox"), "900");
    await userEvent.click(screen.getByRole("button", { name: "Save answers" }));
    await screen.findByText("Saved. Your plan will update to match your lease.");

    await userEvent.type(within(deposit).getByRole("textbox"), "0");
    expect(screen.queryByText("Saved. Your plan will update to match your lease.")).toBeNull();
    expect(screen.getByRole("link", { name: "Skip for now" })).toBeTruthy();
  });

  it("locks the answers while a save runs", async () => {
    mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-1/lease": leaseOk,
      "PUT /api/v1/moves/move-1/lease": () => new Promise<Response>(() => {}),
    });
    renderScreen();
    const deposit = await screen.findByRole("group", { name: "How much is your deposit?" });
    await userEvent.click(screen.getByRole("button", { name: "Save answers" }));
    await screen.findByRole("button", { name: "Saving..." });
    expect(within(deposit).getByRole<HTMLInputElement>("textbox").matches(":disabled")).toBe(true);
  });

  it("shows fresher saved answers in the questions the Renter hasn't touched", async () => {
    let answers = SAVED.answers;
    mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-1/lease": () => json(200, { answers }),
    });
    const { client } = renderScreen();
    const deposit = await screen.findByRole("group", { name: "How much is your deposit?" });
    await userEvent.type(within(deposit).getByRole("textbox"), "900");

    // Another device changes the notice period and the deposit.
    answers = [
      { question: "notice_days", notStated: false, value: 45, answeredAt: ANSWERED_AT },
      { question: "deposit", notStated: false, value: 100000, answeredAt: ANSWERED_AT },
    ];
    await act(() => client.invalidateQueries({ queryKey: ["lease", "move-1"] }));

    const notice = group("How many days' notice do you have to give before you leave?");
    await waitFor(() =>
      expect(within(notice).getByLabelText<HTMLInputElement>("Number of days").value).toBe("45"),
    );
    expect(within(deposit).getByRole<HTMLInputElement>("textbox").value).toBe("900");
  });

  it("asks for an answer instead of quietly keeping one the Renter emptied", async () => {
    const sent = mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-1/lease": leaseOk,
    });
    renderScreen();
    const notice = await screen.findByRole("group", { name: /How many days' notice/ });
    await userEvent.clear(within(notice).getByLabelText("Number of days"));
    await userEvent.click(screen.getByRole("button", { name: "Save answers" }));
    expect(within(notice).getByText("Enter an answer, or tick My lease doesn't say.")).toBeTruthy();
    expect(sent).toEqual([]);
  });

  it("keeps unsaved edits on screen when a refresh fails", async () => {
    let fail = false;
    mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-1/lease": () => (fail ? json(500, { error: "internal" }) : leaseOk()),
    });
    const { client, container } = renderScreen();
    const deposit = await screen.findByRole("group", { name: "How much is your deposit?" });
    await userEvent.type(within(deposit).getByRole("textbox"), "900");

    fail = true;
    await act(() => client.invalidateQueries({ queryKey: ["lease", "move-1"] }));
    expect(await screen.findByText(/We couldn't check for changes/)).toBeTruthy();
    expect(within(deposit).getByRole<HTMLInputElement>("textbox").value).toBe("900");
    expect(await axeViolations(container)).toEqual([]);
  });

  it("keeps a saved answer when an older refresh finishes after the save", async () => {
    let finishRefresh: (res: Response) => void = () => {};
    let refreshing = false;
    mockApi({
      "GET /api/v1/moves": movesOk,
      "GET /api/v1/moves/move-1/lease": () =>
        refreshing ? new Promise<Response>((r) => (finishRefresh = r)) : leaseOk(),
      "PUT /api/v1/moves/move-1/lease": saveOk,
    });
    const { client } = renderScreen();
    const deposit = await screen.findByRole("group", { name: "How much is your deposit?" });

    // A refresh starts, reading the answers as they are before the save.
    refreshing = true;
    void client.invalidateQueries({ queryKey: ["lease", "move-1"] });
    await userEvent.type(within(deposit).getByRole("textbox"), "900");
    await userEvent.click(screen.getByRole("button", { name: "Save answers" }));
    await screen.findByText("Saved. Your plan will update to match your lease.");

    await act(async () => {
      finishRefresh(leaseOk());
      // Give the stale response time to reach the cache, if it's going to.
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    expect(within(deposit).getByRole<HTMLInputElement>("textbox").value).toBe("900");
  });

  describe("on a phone", () => {
    it("asks one question at a time, saving each answer on Next", async () => {
      usePhoneWidth();
      const sent = mockApi({
        "GET /api/v1/moves": movesOk,
        "GET /api/v1/moves/move-1/lease": leaseOk,
        "PUT /api/v1/moves/move-1/lease": saveOk,
      });
      const { container } = renderScreen();
      expect(await screen.findByText("Question 1 of 6")).toBeTruthy();
      expect(screen.getAllByRole("group", { name: /\?$/ })).toHaveLength(1);
      expect(await axeViolations(container)).toEqual([]);

      // A blank question moves on without saving.
      await userEvent.click(screen.getByRole("button", { name: "Next" }));
      expect(document.activeElement).toBe(screen.getByText("Question 2 of 6"));
      await userEvent.click(screen.getByRole("button", { name: "Next" }));

      const method = await screen.findByRole("group", {
        name: "How does your lease say notice must be given?",
      });
      await userEvent.click(within(method).getByLabelText("Certified mail"));
      await userEvent.click(screen.getByRole("button", { name: "Next" }));
      await screen.findByText("Question 4 of 6");
      expect(sent).toEqual([
        { answers: [{ question: "notice_days", notStated: false, value: 30 }] },
        { answers: [{ question: "notice_method", notStated: false, value: "certified_mail" }] },
      ]);

      await userEvent.click(screen.getByRole("button", { name: "Back" }));
      expect(
        within(
          await screen.findByRole("group", { name: /notice must be given/ }),
        ).getByLabelText<HTMLInputElement>("Certified mail").checked,
      ).toBe(true);
    });

    it("keeps an invalid answer on screen, and finishes after the last question", async () => {
      usePhoneWidth();
      mockApi({
        "GET /api/v1/moves": movesOk,
        "GET /api/v1/moves/move-1/lease": () => json(200, { answers: [] }),
        "PUT /api/v1/moves/move-1/lease": saveOk,
      });
      const { container } = renderScreen();
      const end = await screen.findByRole("group", { name: "When does your lease end?" });
      await userEvent.click(within(end).getByLabelText("My lease doesn't say"));
      await userEvent.click(screen.getByRole("button", { name: "Next" }));

      const notice = await screen.findByRole("group", { name: /How many days' notice/ });
      await userEvent.type(within(notice).getByLabelText("Number of days"), "400");
      await userEvent.click(screen.getByRole("button", { name: "Next" }));
      expect(within(notice).getByText("Enter a whole number of days, from 0 to 365.")).toBeTruthy();
      expect(screen.getByText("Question 2 of 6")).toBeTruthy();

      await userEvent.clear(within(notice).getByLabelText("Number of days"));
      await userEvent.type(within(notice).getByLabelText("Number of days"), "60");
      for (let step = 2; step < 6; step++) {
        await userEvent.click(screen.getByRole("button", { name: "Next" }));
        await screen.findByText(`Question ${step + 1} of 6`);
      }
      await userEvent.click(screen.getByRole("button", { name: "Finish" }));
      await waitFor(() =>
        expect(document.activeElement).toBe(screen.getByRole("heading", { name: "All done" })),
      );
      expect(screen.getByRole("link", { name: "Go to your plan" }).getAttribute("href")).toBe(
        "/plan",
      );
      expect(await axeViolations(container)).toEqual([]);
    });
  });
});
