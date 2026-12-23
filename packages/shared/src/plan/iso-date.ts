import { z } from "zod";

/** A real calendar date written as YYYY-MM-DD, such as 2027-03-01. */
export const IsoDate = z.iso.date();
export type IsoDate = z.infer<typeof IsoDate>;
