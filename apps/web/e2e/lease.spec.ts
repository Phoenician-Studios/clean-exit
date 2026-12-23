import { expect, test, type Page } from "@playwright/test";
import { seriousAxeViolations } from "./axe";

async function openSignedIn(page: Page) {
  await page.goto("/lease");
  await page.getByRole("button", { name: "Sign in as the test Renter" }).click();
}

test(
  "on a desktop, the Renter answers all six questions and the answers stay after a reload",
  { tag: "@desktop" },
  async ({ page }) => {
    await openSignedIn(page);

    const deposit = page.getByRole("group", { name: "How much is your deposit?" });
    await expect(deposit.getByRole("textbox")).toHaveValue("1,500");
    await expect(page.getByRole("group", { name: /\?$/ })).toHaveCount(6);
    expect(await seriousAxeViolations(page)).toEqual([]);

    const group = (name: RegExp) => page.getByRole("group", { name });
    await group(/lease end/)
      .getByLabel("Date")
      .fill("2027-03-31");
    await group(/days' notice/)
      .getByLabel("Number of days")
      .fill("30");
    await group(/notice must be given/)
      .getByLabel("Email")
      .check();
    await deposit.getByRole("textbox").fill("1,800");
    await group(/cleaning/)
      .getByLabel("Repainting or touching up walls")
      .check();
    const walkthrough = group(/walkthrough/);
    await walkthrough.getByLabel("My lease doesn't say").uncheck();
    await walkthrough.getByLabel("No").check();
    await page.getByRole("button", { name: "Save answers" }).click();
    await expect(page.getByText("Saved. Your plan will update to match your lease.")).toBeVisible();

    await page.reload();
    await expect(group(/lease end/).getByLabel("Date")).toHaveValue("2027-03-31");
    await expect(group(/days' notice/).getByLabel("Number of days")).toHaveValue("30");
    await expect(group(/notice must be given/).getByLabel("Email")).toBeChecked();
    await expect(deposit.getByRole("textbox")).toHaveValue("1,800");
    await expect(group(/cleaning/).getByLabel("Repainting or touching up walls")).toBeChecked();
    await expect(group(/walkthrough/).getByLabel("No")).toBeChecked();
  },
);

test(
  "on a phone, the Renter steps through all six questions and finishes",
  { tag: "@phone" },
  async ({ page }) => {
    await openSignedIn(page);

    await expect(page.getByText("Question 1 of 6")).toBeVisible();
    expect(await seriousAxeViolations(page)).toEqual([]);
    for (let step = 1; step < 6; step++) {
      await page.getByRole("button", { name: "Next" }).click();
      await expect(page.getByText(`Question ${step + 1} of 6`)).toBeVisible();
    }

    const walkthrough = page.getByRole("group", { name: /move-out walkthrough/ });
    await walkthrough.getByLabel("My lease doesn't say").uncheck();
    await walkthrough.getByLabel("Yes").check();
    await page.getByRole("button", { name: "Finish" }).click();
    await expect(page.getByRole("heading", { name: "All done" })).toBeVisible();
    expect(await seriousAxeViolations(page)).toEqual([]);

    await page.getByRole("link", { name: "Go to your plan" }).click();
    await expect(page).toHaveURL(/\/plan$/);
  },
);
