# Lease facts come from six questions, not an LLM

The plan needs about six facts from a lease (lease end, notice period and method, deposit, cleaning rules, walkthrough). The renter answers them as questions with hints. An optional finder reads the lease PDF in the browser with pdf.js and highlights likely sentences by keyword, so the file never leaves the device. Deterministic rules turn the answers into dated tasks. This is free, predictable and private, and the renter is the one who decides each answer.

## Considered Options

- **An LLM reads the uploaded lease once, the renter confirms, rules do the rest.** Dropped on 2026-12-20: it adds cost, file storage and retention rules, and the renter still has to confirm every term, which is the questions with extra steps. It may return later to pre-fill the same questions for scanned leases.
- **Pattern matching that extracts answers with code.** Rejected: lease wording varies too much, so it misfires and still needs confirmation.
