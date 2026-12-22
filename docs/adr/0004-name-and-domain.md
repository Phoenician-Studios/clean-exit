# The product is called Clean Exit, on cleanexit.app

Status: proposed. Waiting for Clement's sign-off on the name, and for the domain to be registered.

The working name, Clean Exit, replaced Move Out OS on 2026-12-20. This record checks that the name is free to use and picks the domain. The name says the outcome a Renter wants: leave on time and get the Deposit back. It's short, and it works as an app name and in a sentence ("I used Clean Exit when I moved").

## What was found (2026-12-21)

**Trademarks.** I searched US marks through Justia's copy of the USPTO records, not USPTO's own search tool, which this environment can't reach. No live mark covers software or online services (classes 9 and 42) for "Clean Exit" or anything close:

| Mark                                                                                | Classes | Goods                                            | Status                                                                |
| ----------------------------------------------------------------------------------- | ------- | ------------------------------------------------ | --------------------------------------------------------------------- |
| [CLEANEXIT](https://trademarks.justia.com/861/10/cleanexit-86110852.html), 86110852 | 9       | Software that wipes hard drives before resale    | Dead. Registered in 2015, cancelled in 2022 for no declaration of use |
| [CLEAN-EXIT](https://trademarks.justia.com/970/41/clean-97041605.html), 97041605    | 6       | Metal construction mats that clean vehicle tyres | Pending since 2021. Unrelated goods                                   |
| [CLEAN-EXIT](https://trademarks.justia.com/903/51/clean-90351834.html), 90351834    | 6, 20   | Construction mats                                | Dead, abandoned 2022                                                  |

None of these is a conflict for a renter app: the live one covers metal mats, and the software one is cancelled. This is a search, not legal clearance. A trademark attorney's knockout search is worth it before spending money on the brand.

**App stores.** An App Store search turned up no app called Clean Exit. The nearest names are SafeExit (a leaving-home checklist for locks and stoves) and Smooth Exit (replies for saying no). Neither is about moving out. Google Play wasn't searched directly, so check it when creating the store listing (CE-57).

**Other uses.** "Clean exit" is a common phrase, used in finance and software. That makes the name easy to remember but hard to own in search results. It also means the exact .com is probably taken.

**Domains.** Availability couldn't be checked from here, because the environment blocks registry lookups. Check these in the Cloudflare dashboard (Domain Registration, then Register Domains), in this order:

1. `cleanexit.app`. Easy to say aloud, with no hyphen to spell out. Every .app site must use HTTPS, which we want anyway.
2. `clean-exit.app`. Same, but the hyphen has to be spelled out when said aloud.
3. `getcleanexit.com`. A fallback if the .app names are gone.

The earlier brand mark, "Clean-Exit.io", is dropped. A hyphen is awkward to say, and .io usually costs more than .app with nothing gained. The brand is simply "Clean Exit".

## Decision

- The product name is Clean Exit.
- The domain is `cleanexit.app`, or the first free one in the list above, registered in the Studio Artemis Cloudflare account (ADR 0002).

## Consequences

- The production domain (CE-30) and the store listings (CE-57) use the name and domain above.
- The Jira project, Confluence space and repo already use Clean Exit. The design doc's title still says Move Out OS and needs renaming.
- Email for Reminders (CE-25) can send from the same domain.

## Considered Options

- **Clean Exit, styled Clean-Exit.io.** Same name, but the hyphen and the .io are harder to say and cost more.
- **Clean Slate.** Friendly, but not about moving out, and crowded in apps and finance.
- **Move Out OS.** The first working name. "OS" overpromises, and it doesn't say what the Renter gets.
