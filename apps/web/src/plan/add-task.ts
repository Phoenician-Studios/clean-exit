import {
  CustomTaskFields,
  type LibraryCategory,
  type LibraryOffer,
  type PlanTask,
} from "@clean-exit/shared";

export const CATEGORY_LABELS: Record<LibraryCategory, string> = {
  pets: "Pets",
  vehicles_and_id: "Cars and ID",
  money_and_insurance: "Money and insurance",
  home_services: "Home and services",
  family_and_school: "Family and school",
  health: "Health",
};

export interface OfferGroup {
  category: LibraryCategory;
  label: string;
  offers: LibraryOffer[];
}

/** Library Tasks grouped by category, keeping the order the API sent them in. */
export function groupOffers(offers: readonly LibraryOffer[]): OfferGroup[] {
  const groups = new Map<LibraryCategory, OfferGroup>();
  for (const offer of offers) {
    const group = groups.get(offer.category) ?? {
      category: offer.category,
      label: CATEGORY_LABELS[offer.category],
      offers: [],
    };
    group.offers.push(offer);
    groups.set(offer.category, group);
  }
  return [...groups.values()];
}

/** What the Renter has typed for their own Task, before it's checked. */
export interface TaskDraft {
  title: string;
  dueDate: string;
  notes: string;
}

export type TaskDraftErrors = Partial<Record<keyof TaskDraft, string>>;

/** The form a Custom Task opens with when it's edited. */
export function draftFromTask(task: Pick<PlanTask, "title" | "dueDate" | "howTo">): TaskDraft {
  return { title: task.title, dueDate: task.dueDate, notes: task.howTo };
}

/**
 * Checks a Custom Task with the shared schema the API uses, plus the API's rule that the date
 * isn't in the past. Empty notes are left out rather than saved as an empty string.
 */
export function checkTaskDraft(
  draft: TaskDraft,
  today: string,
): { ok: true; fields: CustomTaskFields } | { ok: false; errors: TaskDraftErrors } {
  const parsed = CustomTaskFields.safeParse({
    title: draft.title,
    dueDate: draft.dueDate,
    ...(draft.notes.trim() ? { notes: draft.notes } : {}),
  });
  const errors: TaskDraftErrors = {};
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const field = issue.path[0] as keyof TaskDraft;
      errors[field] ??= MESSAGES[field];
    }
  } else if (parsed.data.dueDate < today) {
    errors.dueDate = MESSAGES.dueDate;
  }
  return parsed.success && !errors.dueDate
    ? { ok: true, fields: parsed.data }
    : { ok: false, errors };
}

const MESSAGES: Record<keyof TaskDraft, string> = {
  title: "Give the task a name, up to 60 characters.",
  dueDate: "Pick today or a later date.",
  notes: "Keep notes to 600 characters.",
};

/** Tasks the Renter added can be deleted. Only the ones they wrote can be edited. */
export const canDelete = (task: Pick<PlanTask, "origin">) =>
  task.origin === "library" || task.origin === "custom";
export const canEdit = (task: Pick<PlanTask, "origin">) => task.origin === "custom";
