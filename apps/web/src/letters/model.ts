import {
  LETTER_BODY_MAX_LENGTH,
  type LetterDetails,
  type LetterKind,
  type LetterValues,
  type SentLetter,
} from "@clean-exit/shared";

/**
 * The rules behind the letter screens: what fills a letter in, the mail link and what's been
 * sent. Plain functions, so the screens only wire them to the page.
 */

const LONG_DATE = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

/** A date as it's written in a letter, for example "February 6, 2027". */
export function letterDate(isoDate: string): string {
  return LONG_DATE.format(new Date(`${isoDate}T00:00:00Z`));
}

/** What the Move tells us, ready to fill a template, with today's date on the letter. */
export function letterValues(details: LetterDetails, today: string): LetterValues {
  return {
    letterDate: letterDate(today),
    renterName: details.renterName,
    oldAddress: details.oldAddress,
    newAddress: details.newAddress,
    moveOutDate: letterDate(details.moveOutDate),
  };
}

/** A link that opens the Renter's mail app with the letter ready to address and send. */
export function mailtoLink(subject: string, body: string): string {
  const query = new URLSearchParams({ subject, body }).toString().replaceAll("+", "%20");
  return `mailto:?${query}`;
}

/** The most recent time this kind of letter was sent, if it has been. */
export function lastSent(sent: readonly SentLetter[], kind: LetterKind): SentLetter | undefined {
  return sent
    .filter((letter) => letter.kind === kind)
    .reduce<SentLetter | undefined>(
      (latest, letter) => (!latest || letter.sentOn > latest.sentOn ? letter : latest),
      undefined,
    );
}

/**
 * Why a letter can't be marked as sent as it stands, or null if it can. The limits are the
 * API's, so the Renter hears about them here instead of from a failed save.
 */
export function letterBodyProblem(body: string): string | null {
  const length = body.trim().length;
  if (length === 0) return "Write your letter before you mark it as sent.";
  if (length > LETTER_BODY_MAX_LENGTH) {
    const count = (n: number) => n.toLocaleString("en-US");
    return `Your letter is ${count(length)} characters. We can save up to ${count(LETTER_BODY_MAX_LENGTH)}, so shorten it before you mark it as sent.`;
  }
  return null;
}
