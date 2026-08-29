import { expect, test } from "@playwright/test";

test("home teaches the experiment without a facilitator", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "살아있는 네모" })).toBeVisible();
  await expect(page.getByText("국소 대칭이란")).toBeVisible();
  await expect(page.getByRole("button", { name: "12판 시작" })).toBeVisible();
  await expect(page.getByRole("button", { name: "35개 전부 보기" })).toBeVisible();
});

test("a player can open the full set of 35 strips", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "35개 전부 보기" }).click();
  await expect(page.getByRole("heading", { name: "35개 전부" })).toBeVisible();
  await expect(page.getByText("국소 대칭이 많은 순으로")).toBeVisible();
});
