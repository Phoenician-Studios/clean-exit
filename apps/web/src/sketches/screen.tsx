import { useState, type ReactNode } from "react";
import { SAMPLE_PLAN } from "./fixtures";
import type { SketchTask, TaskStatus } from "./model";

/**
 * The frame of every sketched screen. It's a size container, so layouts switch at
 * the width of the screen they're in (the @3xl: classes), not the browser window.
 * That lets the gallery show the phone and desktop layouts side by side.
 */
export function Screen({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="@container">
      <div className="space-y-6 p-4 @3xl:p-8">
        <header>
          <h2 className="text-2xl font-semibold @3xl:text-3xl">{title}</h2>
          {intro && <div className="mt-1 text-ink-muted">{intro}</div>}
        </header>
        {children}
      </div>
    </div>
  );
}

/** The sample plan, held in state so the sketches respond to checking things off. */
export function useSamplePlan() {
  const [tasks, setTasks] = useState<SketchTask[]>(() => [...SAMPLE_PLAN]);
  function update(id: string, change: Partial<SketchTask>) {
    setTasks((all) => all.map((t) => (t.id === id ? { ...t, ...change } : t)));
  }
  return {
    tasks,
    setStatus: (id: string, status: TaskStatus) => update(id, { status }),
    update,
    add: (task: SketchTask) => setTasks((all) => [...all, task]),
  };
}
