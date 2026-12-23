# Architecture decision records

One short record per decision that shapes the product: what was decided, why, and what else was considered. Records are numbered and never renumbered. To reverse a decision, add a new record that supersedes the old one and link the two.

| ADR                                                         | Decision                                                    |
| ----------------------------------------------------------- | ----------------------------------------------------------- |
| [0001](0001-lease-questions-not-an-llm.md)                  | Lease facts come from six questions, not an LLM             |
| [0002](0002-shared-cloudflare-account-separate-services.md) | Shared Studio Artemis Cloudflare account, separate services |
| [0003](0003-typescript-on-cloudflare-workers.md)            | TypeScript everywhere, with the API on Cloudflare Workers   |
| [0007](0007-database-cloudflare-d1.md)                      | The database is Cloudflare D1, not Neon Postgres            |
| [0008](0008-public-repo-real-product.md)                    | Public repo; built as a real product, launched small        |
| [0009](0009-staging-on-workers-builds.md)                   | Staging deploys through Workers Builds, as one Worker       |

Each spike ticket in Jira adds its own record when it closes (0004 name and domain, 0005 store apps, 0006 launch state, 0007 database, 0008 portfolio or product). The same decision is summarized on the Confluence Decision records page.
