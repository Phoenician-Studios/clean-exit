import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { seriousAxeViolations } from "./axe";

const LETTERS = [
  { kind: "notice", title: "Notice that you're moving out" },
  { kind: "utility_shutoff", title: "Ask a utility company to stop service" },
  { kind: "forwarding_address", title: "Give your landlord your forwarding address" },
];

test("the seeded Renter fills in each letter and saves it as a PDF", async ({ page }) => {
  await page.goto("/letters");
  await page.getByRole("button", { name: "Sign in as the test Renter" }).click();
  await expect(page.getByRole("heading", { name: LETTERS[0]!.title })).toBeVisible();
  expect(await seriousAxeViolations(page)).toEqual([]);

  for (const { kind, title } of LETTERS) {
    await page.goto(`/letters/${kind}`);
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    await expect(page.getByText(/not legal advice/)).toBeVisible();
    const letter = page.getByLabel("Your letter");
    await expect(letter).toHaveValue(/1200 Example St, Apt 4B, Austin, TX 78701/);
    await expect(letter).toHaveValue(/Test Renter$/);
    expect(await seriousAxeViolations(page)).toEqual([]);

    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download a PDF" }).click();
    const file = await (await download).path();
    expect((await readFile(file)).subarray(0, 5).toString()).toBe("%PDF-");
  }
});

// Only one viewport marks a letter sent, since both share one seeded database.
test("marking the forwarding-address letter sent checks off its Task @phone", async ({ page }) => {
  const task = "Return your keys and give your forwarding address";
  await page.goto("/letters/forwarding_address");
  await page.getByRole("button", { name: "Sign in as the test Renter" }).click();

  const letter = page.getByLabel("Your letter");
  await letter.fill((await letter.inputValue()).replaceAll("[Your landlord's name]", "Ms. Lopez"));
  await expect(page.getByText(/Fill in the parts in brackets/)).toHaveCount(0);
  await page.getByRole("button", { name: "Mark as sent" }).click();
  await expect(page.getByText(/Its task in your plan is checked off/)).toBeVisible();

  await page.goto("/plan");
  await expect(page.getByRole("checkbox", { name: task })).toBeChecked();
  await page.goto("/letters");
  await expect(page.getByText(/^Sent on /)).toBeVisible();
});
