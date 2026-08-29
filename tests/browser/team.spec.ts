import { expect, test } from "@playwright/test";

test("two cards are distinct choices in a round", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "12판 시작" }).click();
  const first = page.getByRole("button", { name: "1" });
  const second = page.getByRole("button", { name: "2" });
  await expect(first).toBeEnabled();
  await expect(second).toBeEnabled();
  await first.click();
  await expect(first).toBeDisabled();
  await expect(second).toBeDisabled();
  await expect(page.getByText(/맞혔다|빗나갔다/)).toBeVisible();
});
