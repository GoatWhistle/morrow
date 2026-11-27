import { expect, test } from "@playwright/test"
import home from "../src/shared/i18n/locales/en/home.json" with { type: "json" }

test.use({ locale: "en-US", viewport: { width: 1440, height: 900 } })

test("resize the chat beside the store and restore its width on reopening", async ({ page }) => {
  await page.goto("/")
  const rail = page.getByRole("complementary", { name: home.chat.brand })
  const divider = rail.getByRole("separator", { name: home.chat.resize })
  const message = rail.getByRole("textbox", { name: home.chat.message })
  const width = () => rail.evaluate((element: HTMLElement) => element.offsetWidth)
  await message.fill("Which licence fits our team?")
  await divider.hover({ trial: true })
  const initial = await width()
  const grip = await divider.evaluate((element) => {
    const rect = element.getBoundingClientRect()
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
  })
  await page.mouse.move(grip.x, grip.y)
  await page.mouse.down()
  await page.mouse.move(grip.x - 120, grip.y + 50, { steps: 6 })
  await page.mouse.up()
  await expect.poll(width).toBe(initial + 120)
  await divider.press("ArrowRight")
  const chosen = initial + 120 - 24
  await expect.poll(width).toBe(chosen)
  await rail.getByRole("button", { name: home.chat.close }).click()
  await page.getByRole("button", { name: home.chat.open }).click()
  await expect.poll(width).toBe(chosen)
  await expect(message).toHaveValue("Which licence fits our team?")
  await page.reload()
  await expect.poll(width).toBe(chosen)
  await divider.press("End")
  await expect.poll(width).toBe(Number(await divider.getAttribute("aria-valuemax")))
  await page.setViewportSize({ width: 1120, height: 800 })
  await expect.poll(width).toBeLessThanOrEqual(560)
  await divider.press("Home")
  await expect.poll(width).toBe(Number(await divider.getAttribute("aria-valuemin")))
})
