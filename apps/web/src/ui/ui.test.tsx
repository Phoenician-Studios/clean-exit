import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Inbox } from "lucide-react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DesignGallery } from "../routes/design";
import { axeViolations } from "../test/axe";
import {
  Banner,
  Button,
  Checkbox,
  Dialog,
  Card,
  EmptyState,
  TaskRow,
  TextArea,
  TextField,
  TOAST_MS,
  ToastProvider,
  useToast,
} from ".";

afterEach(() => {
  vi.useRealTimers();
});

describe("component gallery", () => {
  it.each(["light", "dark"])("passes the accessibility check in the %s theme", async (theme) => {
    const user = userEvent.setup();
    const { container } = render(<DesignGallery />);
    await user.click(screen.getByRole("radio", { name: theme }));

    expect(container.firstElementChild?.getAttribute("data-theme")).toBe(theme);
    expect(await axeViolations(container)).toEqual([]);
  });

  it("shows every component at phone and desktop widths", () => {
    render(<DesignGallery />);
    for (const frame of ["Phone, 390 px", "Desktop"]) {
      const region = screen.getByRole("region", { name: frame });
      for (const name of [
        "Tones",
        "Buttons",
        "Text field",
        "Checkbox",
        "Task row",
        "Card",
        "Banners",
        "Empty state",
        "Dialog and toast",
      ]) {
        expect(within(region).getByRole("heading", { name })).toBeTruthy();
      }
    }
  });
});

describe("keyboard use", () => {
  it("reaches every interactive component in order with Tab, each with a focus style", async () => {
    const user = userEvent.setup();
    render(
      <>
        <TextField label="Moving day" />
        <Checkbox label="I have pets" />
        <TaskRow
          title="Book movers"
          why="Movers book up early."
          due="Due Mon"
          done={false}
          onDoneChange={() => {}}
        />
        <Button>Save</Button>
      </>,
    );

    const order = [
      screen.getByLabelText("Moving day"),
      screen.getByRole("checkbox", { name: "I have pets" }),
      screen.getByRole("checkbox", { name: "Book movers" }),
      screen.getByRole("button", { name: "Save" }),
    ];
    for (const element of order) {
      await user.tab();
      expect(document.activeElement).toBe(element);
      expect(element.className).toContain("focus-visible:outline-focus");
    }
  });

  it("activates a button with Enter and Space", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save</Button>);

    await user.tab();
    await user.keyboard("{Enter}");
    await user.keyboard(" ");
    expect(onClick).toHaveBeenCalledTimes(2);
  });
});

describe("Button", () => {
  it("never submits a form unless asked to", () => {
    render(<Button>Save</Button>);
    expect(screen.getByRole("button", { name: "Save" }).getAttribute("type")).toBe("button");
  });
});

describe("TextField", () => {
  it("links its hint and error to the input", () => {
    render(<TextField label="Deposit" hint="From your lease." error="Enter an amount." />);
    const input = screen.getByLabelText("Deposit");

    expect(input.getAttribute("aria-invalid")).toBe("true");
    const described = (input.getAttribute("aria-describedby") ?? "")
      .split(" ")
      .map((id) => document.getElementById(id)?.textContent);
    expect(described).toEqual(["From your lease.", "Enter an amount."]);
  });

  it("isn't marked invalid without an error", () => {
    render(<TextField label="Deposit" />);
    const input = screen.getByLabelText("Deposit");
    expect(input.getAttribute("aria-invalid")).toBeNull();
    expect(input.getAttribute("aria-describedby")).toBeNull();
  });
});

describe("TextArea", () => {
  it("links its hint and error to the text box, like TextField", () => {
    render(<TextArea label="Notes" hint="Only you see these." error="Keep notes shorter." />);
    const box = screen.getByLabelText("Notes");

    expect(box.tagName).toBe("TEXTAREA");
    expect(box.getAttribute("aria-invalid")).toBe("true");
    const described = (box.getAttribute("aria-describedby") ?? "")
      .split(" ")
      .map((id) => document.getElementById(id)?.textContent);
    expect(described).toEqual(["Only you see these.", "Keep notes shorter."]);
  });
});

describe("TaskRow", () => {
  it("describes a task with no why line by its date alone", () => {
    render(
      <TaskRow title="Return keys" due="Due Fri, Mar 6" done={false} onDoneChange={() => {}} />,
    );
    const checkbox = screen.getByRole("checkbox", { name: "Return keys" });
    const described = (checkbox.getAttribute("aria-describedby") ?? "")
      .split(" ")
      .map((id) => document.getElementById(id)?.textContent);
    expect(described).toEqual(["Due Fri, Mar 6"]);
  });

  it("names the checkbox by the task and describes it with the why line and date", async () => {
    const user = userEvent.setup();
    const onDoneChange = vi.fn();
    render(
      <TaskRow
        title="Send notice"
        why="Your lease requires 60 days' notice."
        due="Due Fri, Mar 6"
        done={false}
        onDoneChange={onDoneChange}
      />,
    );
    const checkbox = screen.getByRole("checkbox", { name: "Send notice" });

    const description = (checkbox.getAttribute("aria-describedby") ?? "")
      .split(" ")
      .map((id) => document.getElementById(id)?.textContent)
      .join(" ");
    expect(description).toBe("Your lease requires 60 days' notice. Due Fri, Mar 6");

    await user.click(checkbox);
    expect(onDoneChange).toHaveBeenCalledWith(true);
  });
  it("shows extra actions, such as Skip, after the why line", () => {
    render(
      <TaskRow
        title="Send notice"
        why="Your lease requires 60 days' notice."
        due="Due Fri, Mar 6"
        done={false}
        onDoneChange={() => {}}
        actions={<Button variant="quiet">Skip</Button>}
      />,
    );
    const why = screen.getByText("Your lease requires 60 days' notice.");
    const skip = screen.getByRole("button", { name: "Skip" });
    expect(why.compareDocumentPosition(skip) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});

describe("Banner", () => {
  it("states its tone in words as well as colour", () => {
    render(<Banner tone="danger">We couldn't save.</Banner>);
    expect(screen.getByText(/problem:/i)).toBeTruthy();
  });
});

describe("Card", () => {
  it("shows its icon as decoration beside the title", () => {
    const { container } = render(
      <Card title="Deposit" icon={Inbox} tone="sun">
        $1,200
      </Card>,
    );
    expect(screen.getByRole("heading", { name: "Deposit" })).toBeTruthy();
    const tile = container.querySelector("span[aria-hidden='true']");
    expect(tile?.className).toContain("bg-sun");
  });
});

describe("EmptyState", () => {
  it("shows its title, text and next step", () => {
    render(
      <EmptyState icon={Inbox} title="No tasks yet" action={<Button>Add a task</Button>}>
        Add your first task.
      </EmptyState>,
    );
    expect(screen.getByRole("heading", { name: "No tasks yet" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Add a task" })).toBeTruthy();
  });
});

describe("Dialog", () => {
  function Example({ onClose }: { onClose: () => void }) {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button onClick={() => setOpen(true)}>Skip</Button>
        <Dialog
          open={open}
          onClose={() => {
            setOpen(false);
            onClose();
          }}
          title="Skip this task?"
          actions={<Button onClick={() => setOpen(false)}>Keep it</Button>}
        >
          You can bring it back later.
        </Dialog>
      </>
    );
  }

  it("opens as a labelled dialog and closes from its own button", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Example onClose={onClose} />);

    await user.click(screen.getByRole("button", { name: "Skip" }));
    const dialog = screen.getByRole("dialog", { name: "Skip this task?" });
    expect((dialog as HTMLDialogElement).open).toBe(true);

    await user.click(within(dialog).getByRole("button", { name: "Keep it" }));
    expect((dialog as HTMLDialogElement).open).toBe(false);
    expect(onClose).toHaveBeenCalled();
  });
});

describe("Toast", () => {
  function ShowButton() {
    const toast = useToast();
    return <Button onClick={() => toast("Task marked done")}>Done</Button>;
  }

  it("announces a toast and dismisses it from its button", async () => {
    const user = userEvent.setup();
    render(
      <ToastProvider>
        <ShowButton />
      </ToastProvider>,
    );

    await user.click(screen.getByRole("button", { name: "Done" }));
    expect(within(screen.getByRole("status")).getByText("Task marked done")).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(screen.queryByText("Task marked done")).toBeNull();
  });

  it("shows in the gallery's chosen theme", async () => {
    const user = userEvent.setup();
    const { container } = render(<DesignGallery />);
    await user.click(screen.getByRole("radio", { name: "dark" }));
    await user.click(screen.getAllByRole("button", { name: "Show toast" })[0]!);

    const toast = within(screen.getByRole("status")).getByText("Task marked done");
    expect(toast.closest("[data-theme]")).toBe(container.firstElementChild);
    expect(container.firstElementChild?.getAttribute("data-theme")).toBe("dark");
  });

  it("goes away on its own after a few seconds", () => {
    vi.useFakeTimers();
    render(
      <ToastProvider>
        <ShowButton />
      </ToastProvider>,
    );

    act(() => screen.getByRole("button", { name: "Done" }).click());
    expect(screen.getByText("Task marked done")).toBeTruthy();

    act(() => vi.advanceTimersByTime(TOAST_MS));
    expect(screen.queryByText("Task marked done")).toBeNull();
  });

  it("can only be used inside a ToastProvider", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<ShowButton />)).toThrow(/ToastProvider/);
  });
});
