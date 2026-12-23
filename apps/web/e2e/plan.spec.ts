import { expect, test } from "@playwright/test";
import { seriousAxeViolations } from "./axe";

// Each viewport checks off a different Task, since both runs share one seeded database.
const TASK_FOR_PROJECT: Record<string, string> = {
  phone: "Forward your mail",
  desktop: "Photograph every room",
};

test("the seeded Renter checks off a Task, and it stays checked after a reload", async ({
  page,
}, testInfo) => {
  const title = TASK_FOR_PROJECT[testInfo.project.name]!;

  await page.goto("/plan");
  await page.getByRole("button", { name: "Sign in as the test Renter" }).click();

  await expect(page.getByRole("region", { name: "Overdue" })).toBeVisible();
  await expect(page.getByText("Sell or donate what you won't move")).toBeVisible();
  expect(await seriousAxeViolations(page)).toEqual([]);

  const checkbox = page.getByRole("checkbox", { name: title });
  await expect(checkbox).not.toBeChecked();
  await checkbox.check();
  await expect(checkbox).toBeChecked();
  await expect(checkbox).toBeEnabled();

  await page.reload();
  await expect(page.getByRole("checkbox", { name: title })).toBeChecked();
});
