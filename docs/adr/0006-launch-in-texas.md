# Launch in Texas only

Status: proposed. Waiting for Clement's sign-off (CE-7).

Clean Exit launches with rules for Texas only. A deadline that a Renter trusts and that turns out to be wrong is the worst failure this product can have, so every state needs its own researched, tested rules. One state keeps that work small enough to do properly before launch. Texas has a large renter population, and its deposit rules are short and clear in the Texas Property Code.

Renters in any other state can still use Clean Exit. They get the core plan, the Lease Questions and the Lease Finder, because those come from their own lease. Tasks and dates that depend on state law say "We don't have the rules for your state yet" and link to that state's official renter guidance, instead of guessing. More states come in CE-51.

## What Texas law gives the plan

Each fact comes from the Texas Property Code. These were read from the Texas State Law Library's guide and published copies of the code, not yet from the official text. CE-19 checks every value against statutes.capitol.texas.gov and records the date checked before any of it reaches a Renter.

| Fact the plan needs        | Texas rule                                                                                                                                                                               | Section           |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| Deposit return deadline    | On or before the 30th day after the Renter surrenders the home                                                                                                                           | 92.103(a)         |
| Forwarding address         | The landlord doesn't have to return the deposit or itemize deductions until the Renter gives a written forwarding address. The Renter doesn't lose the right to the deposit without one. | 92.107            |
| Itemized deductions        | A written, itemized list of deductions is required, except when the Renter owes rent and the amount isn't disputed                                                                       | 92.104            |
| Normal wear and tear       | Can't be deducted. Defined as deterioration from normal use, including from age, but not from negligence, carelessness, accident or abuse                                                | 92.104, 92.001(4) |
| Bad-faith penalty          | $100, three times the amount wrongfully withheld, and attorney's fees. Missing the 30-day deadline is presumed to be bad faith.                                                          | 92.109            |
| Advance notice of move-out | A lease can make advance notice a condition of the refund only if that clause is underlined or in conspicuous bold print                                                                 | 92.103(b)         |
| Default notice period      | For a month-to-month tenancy, at least one month, or one rent period if rent is paid more often. A signed written agreement can set something else.                                      | 91.001            |
| Last month's rent          | A Renter can't withhold the last month's rent on the grounds that the deposit covers it. To confirm in CE-19.                                                                            | 92.108            |

Two things in the code today need correcting once CE-19 lands:

- The placeholder Texas rule in `packages/shared/src/plan/state-rules.ts` uses 30 days of notice. The statute says one month, which is 28 to 31 days depending on the month.
- The key return task in `core-tasks.ts` says the forwarding address "starts the deposit clock". The 30 days run from move-out; the address is what obliges the landlord to refund and itemize. The same task says "email counts if your lease allows it", which still needs checking against the statute. Both lines get fixed in CE-19.

## Consequences

- CE-19 researches Texas only. The state rule table holds one state at launch.
- Renters outside Texas see state-based tasks marked as not covered yet, with a link to official guidance. The deposit tracker still works, but without a legal deadline or the bad-faith wording in the demand letter.
- Marketing, store listings and legal pages say "for Texas renters" at launch.

## Order for the next states (CE-51)

Add states with the most renters first, as long as the rules can be researched to the same standard: California, Florida and New York are the likely next three. Pick the order in CE-51 by checking renter numbers and how different each state's deposit rules are from Texas, since a state with similar rules costs less to add.

## Considered options

- **Texas plus one or two large states, such as California and Florida.** A bigger audience at launch, but two to three times the research and test cases before anyone can use it.
- **All states, general advice, no deadlines.** Anyone can use it, but it loses the main value: the exact deposit deadline and a demand letter that cites the law.
