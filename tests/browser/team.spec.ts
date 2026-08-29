import { expect, test, type Page } from "@playwright/test";

async function join(page: Page, name: string, code?: string) {
  await page.goto(code ? `/?code=${code}` : "/");
  await page.getByLabel("이름").fill(name);
  if (code) await page.getByRole("button", { name: "코드로 입장" }).click();
  else await page.getByRole("button", { name: "방 만들기" }).click();
}

test("two phones get different roles in one room", async ({ browser }) => {
  const hostContext = await browser.newContext();
  const guestContext = await browser.newContext();
  const host = await hostContext.newPage();
  const guest = await guestContext.newPage();
  await join(host, "민지");
  const code = (await host.locator(".duty-code").innerText()).trim();
  expect(code).toHaveLength(4);
  await join(guest, "하준", code);
  await expect(host.getByText("하준")).toBeVisible();
  await expect(host.getByRole("listitem").filter({ hasText: "민지" })).toContainText("현장");
  await expect(guest.getByRole("listitem").filter({ hasText: "하준" })).toContainText("질문");
  await hostContext.close();
  await guestContext.close();
});
