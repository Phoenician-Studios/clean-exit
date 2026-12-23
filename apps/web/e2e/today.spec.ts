import { expect, test } from "@playwright/test";
import { seriousAxeViolations } from "./axe";

// The seed puts Moving Day 45 days out. Each viewport checks off a different Task, since both
// runs share one seeded database.
const TASK_FOR_PROJECT: Record<string, string> = {
  phone: "Book movers or a truck",
  desktop: "Switch over your utilities and internet",
};

test("the seeded Renter sees the countdown and what's next, and checks a Task off", async ({
  page,
}, testInfo) => {
  const title = TASK_FOR_PROJECT[testInfo.project.name]!;

  await page.goto("/");
  await page.getByRole("button", { name: "Sign in as the test Renter" }).click();

  await expect(page.getByText("45 days until Moving Day")).toBeVisible();
  await expect(page.getByText("Phase 1 of 5: Planning")).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Overdue" }).getByText("Sell or donate what you won't move"),
  ).toBeVisible();
  await expect(page.getByRole("region", { name: "Next up" }).getByRole("checkbox")).toHaveCount(3);
  expect(await seriousAxeViolations(page)).toEqual([]);

  // Clicked rather than checked: a done Task leaves Today, so it can't be seen checked here.
  await page.getByRole("checkbox", { name: title }).click();
  await expect(page.getByRole("checkbox", { name: title })).toHaveCount(0);

  await page.getByRole("link", { name: "See your whole plan" }).click();
  await expect(page.getByRole("checkbox", { name: title })).toBeChecked();
});

test("the closed seeded Move shows its Deposit instead of Tasks", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Sign in as the test Renter" }).click();
  await page.getByRole("navigation", { name: "Your other moves" }).getByRole("link").click();

  await expect(page.getByText("Moved out 60 days ago")).toBeVisible();
  await expect(page.getByText("Deposit received")).toBeVisible();
  await expect(page.getByText(/You got back \$900\.00 of \$1,200\.00/)).toBeVisible();
  await expect(page.getByRole("checkbox")).toHaveCount(0);
  expect(await seriousAxeViolations(page)).toEqual([]);
});
