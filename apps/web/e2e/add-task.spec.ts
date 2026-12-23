import { expect, test } from "@playwright/test";
import { seriousAxeViolations } from "./axe";

// Each viewport adds different Tasks, since both runs share one seeded database.
const TASKS_FOR_PROJECT: Record<string, { library: string; own: string }> = {
  phone: { library: "Set a moving budget", own: "Drop off the spare key" },
  desktop: { library: "Update your voter registration", own: "Cancel the gym membership" },
};

test("the seeded Renter adds a Library Task and one of their own, then edits and deletes theirs", async ({
  page,
}, testInfo) => {
  const { library, own } = TASKS_FOR_PROJECT[testInfo.project.name]!;

  await page.goto("/plan");
  await page.getByRole("button", { name: "Sign in as the test Renter" }).click();
  await page.getByRole("link", { name: "Add a task" }).click();

  await expect(page.getByRole("heading", { name: "From the library" })).toBeVisible();
  expect(await seriousAxeViolations(page)).toEqual([]);

  await page.getByRole("button", { name: `Add ${library}` }).click();
  const item = page.getByRole("listitem", { name: library });
  await expect(item.getByText("In your plan")).toBeVisible();

  const form = page.locator("form").filter({ has: page.getByLabel("Task", { exact: true }) });
  await form.getByLabel("Task", { exact: true }).fill(own);
  // The seed puts Moving Day 45 days out, so a date a week away is always ahead of today.
  const weekAway = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  await form.getByLabel("Due date").fill(weekAway);
  await form.getByLabel("Notes (optional)").fill("Store on 5th St");
  await form.getByRole("button", { name: "Add task" }).click();

  await expect(page).toHaveURL(/\/plan$/);
  await expect(page.getByRole("checkbox", { name: library })).toBeVisible();
  await expect(page.getByRole("checkbox", { name: own })).toBeVisible();

  await page.getByRole("button", { name: `Edit: ${own}` }).click();
  const editDialog = page.getByRole("dialog", { name: "Edit task" });
  await editDialog.getByLabel("Task").fill(`${own} today`);
  await editDialog.getByRole("button", { name: "Save task" }).click();
  await expect(page.getByRole("checkbox", { name: `${own} today` })).toBeVisible();

  await page.reload();
  await page.getByRole("button", { name: `Delete: ${own} today` }).click();
  await page.getByRole("button", { name: "Delete task" }).click();
  await expect(page.getByRole("checkbox", { name: `${own} today` })).toHaveCount(0);
  await expect(page.getByRole("checkbox", { name: library })).toBeVisible();
});
