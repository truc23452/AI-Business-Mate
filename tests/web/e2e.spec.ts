import { test, expect } from "@playwright/test";

test("home page renders dashboard title and report button", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Bus Mate")).toBeVisible();
  await expect(page.getByRole("button")).toBeVisible();
});
