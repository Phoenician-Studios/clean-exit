# The repo is public, and Clean Exit is built as a real product, launched small

Status: the repo half was decided by Clement on 2026-12-20. The product half is proposed and waits for his sign-off.

The repo has been public since 2026-12-20, during Phase 0. Clement made it public so GitHub Actions runs free (private repos were blocked by the org's Actions billing) and so the work is visible as it happens, like Storybook Studio. Proposed: Clean Exit is built as a real product, launched small in one state, so launch work stays in scope. That covers the privacy policy and terms (CE-59) and the store listings (CE-57). A product people actually use says more in a portfolio than a demo.

There is no open-source licence. A public repo without one is all rights reserved by default: people can read the code but not reuse it. That fits a product. Add a licence later only if a part of it is meant for other developers to use.

## Consequences

- Every commit, pull request and ticket link is public from now on, so secrets never go in the repo. Local secrets live in `.dev.vars` and `.env` files, which are git-ignored, and deployed ones live in Cloudflare.
- The checklist below covers what a public repo needs.

## Making the repo public: checklist

- [x] Scan the whole history for keys, tokens and passwords before going public. None were found on 2026-12-20.
- [x] Make the repo public. Clement, 2026-12-20.
- [x] Keep local secret files out of git (`.dev.vars`, `.env*` in `.gitignore`).
- [ ] Turn on secret scanning and push protection (Settings, then Code security). Both are free on public repos.
- [ ] Turn on Dependabot alerts.
- [ ] Protect main: changes only through pull requests, with the "Type check, lint and test" check required.
- [x] README says what the project is and that it's in early development.

## Considered Options

- **Portfolio piece, repo public from day one.** The work is visible as it happens, but launch work becomes optional and the product never meets real renters.
- **Real product, repo public once Phase 0 is done.** This was the earlier leaning. It was overtaken when the Actions billing block made going public the simpler fix.
- **Real product, repo private until launch.** Least exposure, but nothing to show for months, and CI needs paid minutes.
