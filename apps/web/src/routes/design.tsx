import { Inbox, PiggyBank } from "lucide-react";
import { useState, type ReactNode } from "react";
import {
  Banner,
  Button,
  Card,
  Checkbox,
  Dialog,
  EmptyState,
  focusRing,
  TaskRow,
  TextArea,
  TextField,
  TONE_CLASSES,
  TONES,
  ToastProvider,
  useToast,
  type ThemeName,
} from "../ui";

/**
 * The component gallery: every shared component, in the chosen theme, at
 * phone and desktop widths. Open it at /design while building a screen.
 */
export function DesignGallery() {
  const [theme, setTheme] = useState<ThemeName>("light");

  return (
    // The theme sits above the ToastProvider, so toasts preview in the chosen theme too.
    <div data-theme={theme}>
      <ToastProvider>
        <main className="min-h-screen bg-canvas p-4 text-ink sm:p-6">
          <h1 className="text-2xl font-semibold sm:text-3xl">Clean Exit components</h1>
          <p className="mt-2 max-w-2xl text-ink-muted">
            Every shared component at phone and desktop widths. Colours come from the design tokens
            in src/ui/tokens.ts.
          </p>

          <fieldset className="mt-4 flex gap-4">
            <legend className="mb-1 text-sm font-medium">Theme</legend>
            {(["light", "dark"] as const).map((t) => (
              <label key={t} className="flex min-h-11 items-center gap-2 capitalize">
                <input
                  type="radio"
                  name="theme"
                  value={t}
                  checked={theme === t}
                  onChange={() => setTheme(t)}
                  className={`size-5 accent-accent ${focusRing}`}
                />
                {t}
              </label>
            ))}
          </fieldset>

          <div className="mt-6 grid gap-6 xl:grid-cols-[390px_1fr]">
            <Frame label="Phone, 390 px" className="w-full max-w-[390px]">
              <Examples />
            </Frame>
            <Frame label="Desktop" className="hidden min-w-0 xl:block">
              <Examples />
            </Frame>
          </div>
        </main>
      </ToastProvider>
    </div>
  );
}

function Frame({
  label,
  className,
  children,
}: {
  label: string;
  className: string;
  children: ReactNode;
}) {
  return (
    <section aria-label={label} className={className}>
      <h2 className="mb-2 text-sm font-medium text-ink-muted">{label}</h2>
      <div className="space-y-6 rounded-card border border-line p-4">{children}</div>
    </section>
  );
}

function Examples() {
  const [done, setDone] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const toast = useToast();

  return (
    <>
      <Example name="Tones">
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {TONES.map((tone) => (
            <li key={tone} className="overflow-hidden rounded-control border border-line">
              <span className={`block px-3 py-4 text-sm font-medium ${TONE_CLASSES[tone].solid}`}>
                {tone}
              </span>
              <span className={`block px-3 py-2 text-sm ${TONE_CLASSES[tone].soft}`}>
                {tone}-soft
              </span>
            </li>
          ))}
        </ul>
      </Example>

      <Example name="Buttons">
        <div className="flex flex-wrap gap-3">
          <Button>Send notice</Button>
          <Button variant="secondary">Snooze</Button>
          <Button variant="quiet">Skip</Button>
          <Button variant="danger">Delete move</Button>
          <Button disabled>Saving...</Button>
        </div>
      </Example>

      <Example name="Text field">
        <div className="space-y-4">
          <TextField
            label="Moving day"
            type="date"
            hint="The day your things leave the old home."
          />
          <TextField
            label="Deposit"
            inputMode="decimal"
            defaultValue="12OO"
            error="Enter an amount, for example 1200."
          />
          <TextArea label="Notes (optional)" hint="Only you see these." />
        </div>
      </Example>

      <Example name="Checkbox">
        <Checkbox label="I have pets" />
      </Example>

      <Example name="Task row">
        <TaskRow
          title="Send notice to your landlord"
          why="Your lease requires 60 days' notice, sent by certified mail."
          due="Due Fri, Mar 6"
          done={done}
          onDoneChange={setDone}
        />
      </Example>

      <Example name="Card">
        <div className="space-y-3">
          <Card title="Deposit" icon={PiggyBank} tone="sun">
            <p className="text-sm text-ink-muted">$1,200 due back by April 30.</p>
          </Card>
          <Card title="Notes">
            <p className="text-sm text-ink-muted">A card without an icon.</p>
          </Card>
        </div>
      </Example>

      <Example name="Banners">
        <div className="space-y-2">
          <Banner>1 task was updated because your moving day changed.</Banner>
          <Banner tone="success">Notice sent.</Banner>
          <Banner tone="warning">Your notice is due in 3 days.</Banner>
          <Banner tone="danger">We couldn't save your answers. Try again.</Banner>
        </div>
      </Example>

      <Example name="Empty state">
        <EmptyState
          icon={Inbox}
          title="No tasks this week"
          action={<Button variant="secondary">Add a task</Button>}
        >
          Enjoy the quiet. Next week starts with packing.
        </EmptyState>
      </Example>

      <Example name="Dialog and toast">
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => setDialogOpen(true)}>
            Open dialog
          </Button>
          <Button variant="secondary" onClick={() => toast("Task marked done")}>
            Show toast
          </Button>
        </div>
        <Dialog
          open={dialogOpen}
          onClose={() => setDialogOpen(false)}
          title="Skip this task?"
          actions={
            <>
              <Button variant="secondary" onClick={() => setDialogOpen(false)}>
                Keep it
              </Button>
              <Button onClick={() => setDialogOpen(false)}>Skip task</Button>
            </>
          }
        >
          You can bring it back from the plan at any time.
        </Dialog>
      </Example>
    </>
  );
}

function Example({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="mb-2 text-xs font-semibold tracking-wide text-ink-muted uppercase">{name}</h3>
      {children}
    </div>
  );
}
