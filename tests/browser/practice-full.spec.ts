import { expect, test } from "@playwright/test";

test("practice can ask a CTA question after the brief", async ({ page }) => {
  test.skip(!process.env.DUTY_FULL_E2E && !process.env.YOIL_FULL_E2E, "full playthrough");
  await page.goto("/");
  await page.getByLabel("이름").fill("민지");
  await page.getByRole("button", { name: "혼자 3분 연습" }).click();
  await page.getByRole("button", { name: "연습 시작" }).click();
  await expect(page.getByRole("button", { name: "질문" })).toBeVisible({ timeout: 12_000 });
  await page.getByRole("button", { name: "질문", exact: true }).click();
  await page.getByRole("button", { name: /1 덩어리/ }).click();
  await expect(page.getByText("네 덩어리")).toBeVisible();
});
