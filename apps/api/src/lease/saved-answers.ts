import { eq } from "drizzle-orm";
import { SavedLeaseAnswer, type LeaseAnswersResponse } from "@clean-exit/shared";
import type { Database } from "../db/client";
import { leaseAnswer } from "../db/schema";

/** A Move's saved Lease Answers. */
export async function savedAnswers(db: Database, moveId: string): Promise<LeaseAnswersResponse> {
  const rows = await db
    .select({
      question: leaseAnswer.question,
      notStated: leaseAnswer.notStated,
      value: leaseAnswer.value,
      answeredAt: leaseAnswer.answeredAt,
    })
    .from(leaseAnswer)
    .where(eq(leaseAnswer.moveId, moveId));
  // Parsed with the shared schema, so a row that no longer fits fails loudly instead of
  // reaching the screen.
  return { answers: rows.map((row) => SavedLeaseAnswer.parse(row)) };
}
