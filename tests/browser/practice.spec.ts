import { expect, test } from "@playwright/test";

test("solo practice reaches the night desk without a second device", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("이름").fill("민지");
  await page.getByRole("button", { name: "혼자 3분 연습" }).click();
  await expect(page.getByRole("button", { name: "연습 시작" })).toBeVisible();
  const start = page.getByRole("button", { name: "연습 시작" });
  const box = await start.boundingBox();
  expect(box?.height).toBeGreaterThanOrEqual(48);
  await start.click();
  await expect(page.getByRole("heading", { name: "현장과 질문을 오갑니다" })).toBeVisible();
});
