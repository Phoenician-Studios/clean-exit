import {
  suggestedDueDate,
  type AnchorDates,
  type LibraryOffer,
  type LibraryTaskTemplate,
} from "@clean-exit/shared";

/**
 * Every Library Task as the Renter can add it: dated for their Move, and marked when it's
 * already in their Plan, whether they added it or a Rule did.
 */
export function libraryOffers(
  templates: readonly LibraryTaskTemplate[],
  anchors: AnchorDates,
  today: string,
  inPlan: ReadonlySet<string>,
): LibraryOffer[] {
  return templates.map((t) => ({
    templateId: t.id,
    category: t.category,
    title: t.title,
    why: t.why,
    howTo: t.howTo,
    suggestedDate: suggestedDueDate(t, anchors, today),
    inPlan: inPlan.has(t.id),
  }));
}
