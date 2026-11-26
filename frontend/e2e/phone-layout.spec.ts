import { expect, test } from "@playwright/test"
import common from "../src/shared/i18n/locales/en/common.json" with { type: "json" }
import health from "../src/shared/i18n/locales/en/health.json" with { type: "json" }

test.use({ locale: "en-US", reducedMotion: "reduce" })

test("keep the active task usable in portrait and landscape", async ({ page }, info) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await page.goto("/")
  await expect(page.getByText(health.ok, { exact: true })).toBeVisible()
  const refresh = page.getByRole("button", { name: health.recheck })
  await expect(refresh).toBeInViewport()
  await expect
    .poll(() => refresh.evaluate((el) => el.getBoundingClientRect().height))
    .toBeGreaterThanOrEqual(44)
  await page.getByRole("radio", { name: common.theme.dark }).tap()
  for (const viewport of [
    { width: 360, height: 640 },
    { width: 430, height: 932 },
    { width: 844, height: 390 },
  ]) {
    await page.setViewportSize(viewport)
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(viewport.width + 1)
    await expect(page.getByRole("radio", { name: common.theme.dark })).toBeChecked()
    const sample = page.getByRole("definition").first()
    const lines = await sample.evaluate((el) => {
      const range = document.createRange()
      range.selectNodeContents(el)
      return range.getClientRects().length
    })
    expect(lines).toBe(1)
    const [response] = await Promise.all([
      page.waitForResponse((res) => new URL(res.url()).pathname === "/api/v1/health" && res.ok()),
      refresh.tap(),
    ])
    expect(await response.json()).toMatchObject({ status: "ok" })
    await expect(refresh).toBeInViewport()
    await info.attach(`after-refresh-${viewport.width}`, {
      body: await page.screenshot(),
      contentType: "image/png",
    })
  }
})
