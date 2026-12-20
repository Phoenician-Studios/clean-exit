# TypeScript everywhere, with the API on Cloudflare Workers

The web app and the API are both TypeScript in one pnpm workspace, sharing Zod schemas. The API is a Hono app on a Cloudflare Worker, which also runs the scheduled jobs. This removes the container host, the cold start and a second cloud account, and suits one developer with a few hours a week. The free plan's 10 ms CPU limit per request is the main constraint, so heavy work (reading PDFs) happens in the browser.

## Considered Options

- **Kotlin with Spring Boot, as in the MVP.** Dropped on 2026-12-20: needs a container host and a native-image build to start quickly on scale-to-zero hosting. The MVP stays as a reference only.
- **Go on Cloud Run.** Fast and light, but cannot run on Workers or share types with the frontend.
