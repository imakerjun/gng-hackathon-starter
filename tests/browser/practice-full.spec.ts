import { expect, test } from "@playwright/test";

test("choosing a strip reveals local symmetries", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "12판 시작" }).click();
  await page.getByRole("button", { name: "1" }).click();
  await expect(page.getByText("국소 대칭").nth(0)).toBeVisible();
  await expect(page.getByRole("button", { name: /다음|결과 보기/ })).toBeVisible();
});
