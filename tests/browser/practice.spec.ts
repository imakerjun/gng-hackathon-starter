import { expect, test } from "@playwright/test";

test("solo play starts a 12-round comparison", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "12판 시작" }).click();
  await expect(page.getByText("둘 중 더")).toBeVisible();
  await expect(page.getByRole("button", { name: "1" })).toBeVisible();
  await expect(page.getByRole("button", { name: "2" })).toBeVisible();
});
