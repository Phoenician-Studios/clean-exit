# Hosted in the Studio Artemis Cloudflare account, as separate services

Clean Exit (formerly Move Out OS) is a personal project, but it is deployed in the Studio Artemis Cloudflare account so it can use a studio subdomain and the same tooling as Storybook Studio. Every piece is its own service (Pages project, backend, Access app, cron Worker, secrets) and shares nothing with Storybook Studio except the account and its DNS zone. Changes to the account and its bill are visible to everyone with access to it.

## Considered Options

- **Clement's own Cloudflare account and card, with a CNAME from the studio domain.** Rejected for now in favor of one account to manage; switching later means moving each service and its DNS record.
