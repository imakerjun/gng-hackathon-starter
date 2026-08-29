import { expect, test } from "@playwright/test";

test("home teaches the rules without a facilitator", async ({ page }) => {
  await page.goto("/");
  const heading = page.getByRole("heading", { name: "당직실 퇴근한 전문가" });
  await expect(heading).toBeVisible();
  await expect(page.getByText("자기 화면만 본다")).toBeVisible();
  await expect(page.getByText("덩어리 → 선택 → 검색")).toBeVisible();
  const create = page.getByRole("button", { name: "방 만들기" });
  await expect(create).toBeVisible();
  const box = await create.boundingBox();
  expect(box?.height).toBeGreaterThanOrEqual(48);
});

test("a named host can open a room and see a join code", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("이름").fill("민지");
  await page.getByRole("button", { name: "방 만들기" }).click();
  await expect(page.getByText("방 코드")).toBeVisible();
  await expect(page.getByText("현장", { exact: true })).toBeVisible();
  const start = page.getByRole("button", { name: "당직 시작" });
  await expect(start).toBeDisabled();
});
