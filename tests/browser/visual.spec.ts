import { expect, test } from "@playwright/test";

const themes = {
  duty: { canvas: "#12151c", text: "#eee8d8" },
  paper: { canvas: "#f7f6f3", text: "#37352f" },
  "high-contrast": { canvas: "#ffffff", text: "#000000" },
} as const;

test("home title stays on two lines", async ({ page }) => {
  await page.goto("/");
  const title = page.getByRole("heading", { level: 1 });
  await expect(title.locator("span")).toHaveCount(2);
});

for (const [theme, expected] of Object.entries(themes)) {
  for (const viewport of [{ name: "mobile", width: 320, height: 700 }, { name: "desktop", width: 1280, height: 900 }]) {
    test(`/ renders ${theme} without overflow on ${viewport.name}`, async ({ page }, testInfo) => {
      await page.setViewportSize(viewport);
      await page.goto("/");
      await page.evaluate((selectedTheme) => { document.documentElement.dataset.theme = selectedTheme; }, theme);
      const result = await page.evaluate(() => {
        const root = getComputedStyle(document.documentElement);
        const primaryControl = document.querySelector("button");
        return {
          fits: document.documentElement.scrollWidth <= document.documentElement.clientWidth,
          canvas: root.getPropertyValue("--ui-canvas").trim(),
          text: root.getPropertyValue("--ui-text").trim(),
          controlHeight: primaryControl?.getBoundingClientRect().height ?? 0,
        };
      });
      expect(result).toMatchObject({ fits: true, canvas: expected.canvas, text: expected.text });
      expect(result.controlHeight).toBeGreaterThanOrEqual(48);
      await page.screenshot({ path: testInfo.outputPath(`home-${theme}-${viewport.name}.png`), fullPage: true });
    });
  }
}
