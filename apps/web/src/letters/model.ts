import type { LetterDetails, LetterKind, LetterValues, SentLetter } from "@clean-exit/shared";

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
