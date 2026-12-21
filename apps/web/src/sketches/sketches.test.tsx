import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ScreenSketches, SKETCHES } from "../routes/sketches";
import { axeViolations } from "../test/axe";
import { DepositSketch } from "./deposit";
import { LeaseQuestionsSketch } from "./lease-questions";
import { OnboardingSketch } from "./onboarding";
import { PlanSketch } from "./plan";
import { SKETCH_STATES } from "./states";
import { TodaySketch } from "./today";

describe("every screen sketch", () => {
  const cases = SKETCHES.flatMap((s) => SKETCH_STATES.map((state) => [s.name, state] as const));

  it.each(cases)("%s, %s state, passes the accessibility check", async (name, state) => {
    const Sketch = SKETCHES.find((s) => s.name === name)!.component;
    const { container } = render(<Sketch state={state} />);
    expect(await axeViolations(container)).toEqual([]);
  });

  it.each(SKETCHES.map((s) => s.name))("%s says what's wrong in the error state", (name) => {
    const Sketch = SKETCHES.find((s) => s.name === name)!.component;
    render(<Sketch state="error" />);
    expect(screen.getByRole("alert").textContent).toMatch(/couldn't/i);
  });

  it.each(SKETCHES.map((s) => s.name))("%s says it's offline in the offline state", (name) => {
    const Sketch = SKETCHES.find((s) => s.name === name)!.component;
    render(<Sketch state="offline" />);
    expect(screen.getByText(/you're offline/i)).toBeTruthy();
  });
});

describe("sketch gallery", () => {
  it("shows the chosen screen and state at phone and desktop widths", async () => {
    const user = userEvent.setup();
    render(<ScreenSketches />);
    await user.click(screen.getByRole("radio", { name: "Plan" }));
    await user.click(screen.getByRole("radio", { name: "Empty" }));

    for (const frame of ["Phone, 390 px", "Desktop, 1024 px"]) {
      const region = screen.getByRole("region", { name: frame });
      expect(within(region).getByRole("heading", { name: "Your plan" })).toBeTruthy();
      expect(within(region).getByRole("button", { name: "Set up my move" })).toBeTruthy();
    }
  });

  it("passes the accessibility check in the dark theme", async () => {
    const user = userEvent.setup();
    const { container } = render(<ScreenSketches />);
    await user.click(screen.getByRole("radio", { name: "Dark" }));
    expect(container.firstElementChild?.getAttribute("data-theme")).toBe("dark");
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("Today sketch", () => {
  it("shows the countdown, the overdue task and the next three", () => {
    render(<TodaySketch state="ready" />);
    expect(screen.getByText("26 days until Moving Day")).toBeTruthy();
    expect(screen.getByText("Phase 2 of 5: Packing")).toBeTruthy();

    const overdue = screen.getByRole("region", { name: "Overdue" });
    expect(within(overdue).getAllByRole("checkbox")).toHaveLength(1);
    expect(within(overdue).getByText(/overdue by 4 days/i)).toBeTruthy();
    const next = screen.getByRole("region", { name: "Next up" });
    expect(within(next).getAllByRole("checkbox")).toHaveLength(3);
  });

  it("moves the next task up when one is checked off", async () => {
    const user = userEvent.setup();
    render(<TodaySketch state="ready" />);
    const next = screen.getByRole("region", { name: "Next up" });
    const first = within(next).getAllByRole("checkbox")[0]!;
    const firstName = first.closest("div")?.textContent ?? "";

    await user.click(first);

    expect(within(next).getAllByRole("checkbox")).toHaveLength(3);
    expect(next.textContent).not.toContain(firstName);
  });

  it("offers to set up a move when there is none", () => {
    render(<TodaySketch state="empty" />);
    expect(screen.getByRole("button", { name: "Set up my move" })).toBeTruthy();
  });

  it("announces that it's loading", () => {
    render(<TodaySketch state="loading" />);
    expect(screen.getByRole("status").textContent).toMatch(/loading today's tasks/i);
  });
});

describe("Plan sketch", () => {
  it("gives every task a why line, linked to its checkbox", () => {
    render(<PlanSketch state="ready" />);
    const boxes = screen.getAllByRole("checkbox");
    expect(boxes.length).toBeGreaterThan(5);
    for (const box of boxes) {
      const [whyId] = (box.getAttribute("aria-describedby") ?? "").split(" ");
      expect(document.getElementById(whyId!)?.textContent?.trim()).not.toBe("");
    }
  });

  it("names the Phase of every week next to its heading", () => {
    render(<PlanSketch state="ready" />);
    const week = screen.getByRole("region", { name: "Moving week" });
    expect(within(week).getByText("Moving week", { selector: "span" })).toBeTruthy();
    const early = screen.getByRole("region", { name: "3 weeks before Moving Day" });
    expect(within(early).getByText("Packing")).toBeTruthy();
  });

  it("filters by where tasks came from", async () => {
    const user = userEvent.setup();
    render(<PlanSketch state="ready" />);
    const yourOwn = screen.getByRole("button", { name: "Your own" });

    await user.click(yourOwn);

    expect(yourOwn.getAttribute("aria-pressed")).toBe("true");
    expect(screen.getAllByRole("checkbox")).toHaveLength(1);
    expect(
      screen.getByRole("checkbox", { name: "Return the parking fob to the office" }),
    ).toBeTruthy();
  });

  it("skips a task and undoes the skip", async () => {
    const user = userEvent.setup();
    render(<PlanSketch state="ready" />);

    await user.click(screen.getByRole("button", { name: "Skip Book movers or a truck" }));
    expect(screen.getByRole("button", { name: "Undo skip Book movers or a truck" })).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Undo skip Book movers or a truck" }));
    expect(screen.getByRole("button", { name: "Skip Book movers or a truck" })).toBeTruthy();
  });

  it("snoozes an overdue task to a few days from today", async () => {
    const user = userEvent.setup();
    render(<PlanSketch state="ready" />);
    const name = "Confirm your new home's pet rules and fees";
    expect(screen.getByText(/overdue by 4 days/i)).toBeTruthy();

    await user.click(screen.getByRole("button", { name: `Snooze 3 days ${name}` }));

    expect(screen.queryByText(/overdue by/i)).toBeNull();
    expect(screen.getAllByText("Due Sat, Jun 5").length).toBeGreaterThan(0);
  });

  it("adds a task from the library", async () => {
    const user = userEvent.setup();
    render(<PlanSketch state="ready" />);
    const before = screen.getAllByRole("checkbox").length;

    await user.click(screen.getByRole("button", { name: "Add from library" }));
    await user.click(screen.getByRole("button", { name: "Add Set a moving budget" }));

    expect(screen.getByRole("button", { name: "Added Set a moving budget" })).toHaveProperty(
      "disabled",
      true,
    );
    expect(screen.getAllByRole("checkbox")).toHaveLength(before + 1);
  });

  it("shows the updated task banner until it's dismissed", async () => {
    const user = userEvent.setup();
    render(<PlanSketch state="ready" />);
    expect(screen.getByText(/1 updated task/)).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Got it" }));

    expect(screen.queryByText(/1 updated task/)).toBeNull();
  });
});

describe("Deposit sketch", () => {
  it("counts down to the return deadline", () => {
    render(<DepositSketch state="ready" />);
    expect(screen.getByText("$1,200.00")).toBeTruthy();
    expect(screen.getByText("18 days left.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Write my demand letter" })).toBeNull();
  });

  it("offers the demand letter after a partial return", async () => {
    const user = userEvent.setup();
    render(<DepositSketch state="ready" />);

    await user.click(screen.getByRole("radio", { name: "Part of it, or none" }));

    expect(screen.getByText(/kept \$350\.00/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Write my demand letter" })).toBeTruthy();
  });

  it("asks for a real amount when the one typed isn't", async () => {
    const user = userEvent.setup();
    render(<DepositSketch state="ready" />);
    await user.click(screen.getByRole("radio", { name: "Part of it, or none" }));
    const field = screen.getByLabelText("Amount you got back, in dollars");

    await user.clear(field);
    await user.type(field, "12OO");

    expect(field.getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByText("Enter an amount, for example 850.")).toBeTruthy();
  });

  it("explains the clock before the keys go back", () => {
    render(<DepositSketch state="empty" />);
    expect(
      screen.getByRole("heading", { name: /starts when you hand back the keys/ }),
    ).toBeTruthy();
  });
});

describe("Onboarding sketch", () => {
  it("walks through three steps and ends with the lease questions or skip", async () => {
    const user = userEvent.setup();
    render(<OnboardingSketch state="empty" />);
    const current = () =>
      screen.getByRole("list", { name: "Steps" }).querySelector("[aria-current]");

    expect(current()?.textContent).toMatch(/Old home/);
    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(current()?.textContent).toMatch(/Moving Day/);
    expect(screen.getByLabelText(/Moving Day/)).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(current()?.textContent).toMatch(/New home/);
    expect(screen.getByRole("button", { name: "Answer lease questions" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Skip for now" })).toBeTruthy();
  });

  it("goes back a step without losing what was typed", async () => {
    const user = userEvent.setup();
    render(<OnboardingSketch state="empty" />);
    await user.type(screen.getByLabelText("City"), "Austin");
    await user.click(screen.getByRole("button", { name: "Continue" }));
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByLabelText("City")).toHaveProperty("value", "Austin");
  });

  it("disables the buttons while saving", () => {
    render(<OnboardingSketch state="loading" />);
    expect(screen.getByRole("button", { name: "Saving..." })).toHaveProperty("disabled", true);
    expect(screen.getByRole("status").textContent).toBe("Saving your move");
  });
});

describe("Lease questions sketch", () => {
  it("shows the Lease Finder's top three sentences under the first question", () => {
    render(<LeaseQuestionsSketch state="ready" />);
    const toggles = screen.getAllByRole("button", { name: "Find it in my lease" });
    expect(toggles[0]!.getAttribute("aria-expanded")).toBe("true");

    const panel = document.getElementById(toggles[0]!.getAttribute("aria-controls")!);
    expect(within(panel!).getAllByRole("listitem")).toHaveLength(3);
    expect(panel!.querySelectorAll("mark").length).toBeGreaterThan(0);
  });

  it("opens the finder for another question", async () => {
    const user = userEvent.setup();
    render(<LeaseQuestionsSketch state="ready" />);
    const toggle = screen.getAllByRole("button", { name: "Find it in my lease" })[3]!;

    await user.click(toggle);

    expect(toggle.getAttribute("aria-expanded")).toBe("true");
  });

  it("turns off the answer and counts the question when the lease doesn't say", async () => {
    const user = userEvent.setup();
    render(<LeaseQuestionsSketch state="empty" />);
    expect(screen.getByText("0 of 6 answered")).toBeTruthy();

    await user.click(screen.getAllByRole("checkbox", { name: "My lease doesn't say" })[0]!);

    expect(screen.getByLabelText("Lease end date")).toHaveProperty("disabled", true);
    expect(screen.getByText("1 of 6 answered")).toBeTruthy();
  });
});
