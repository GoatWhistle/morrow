import { expect, test } from "@playwright/test"
import home from "../src/shared/i18n/locales/en/home.json" with { type: "json" }

test.use({ locale: "en-US", reducedMotion: "reduce" })

test("keep the chat draft when rotating the phone and returning to the store", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto("/")
  const launcher = page.getByRole("button", { name: home.chat.open })
  await expect(launcher).toBeInViewport()
  await launcher.tap()
  const chat = page.getByRole("dialog", { name: home.chat.brand })
  await expect(chat).toBeVisible()
  await expect(chat.getByRole("separator", { name: home.chat.resize })).toHaveCount(0)
  await chat.getByRole("button", { name: home.chat.knownProduct }).tap()
  const draft = chat.getByRole("textbox", { name: home.chat.message })
  await expect(draft).toHaveValue("")
  await expect(draft).toHaveAttribute("placeholder", home.chat.productPlaceholder)
  await expect(draft).toBeFocused()
  const question = "Do you have an MDaemon licence for 50 users?"
  await draft.fill(question)
  for (const viewport of [
    { width: 360, height: 640 },
    { width: 430, height: 932 },
    { width: 844, height: 390 },
  ]) {
    await page.setViewportSize(viewport)
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(viewport.width + 1)
    await expect(draft).toBeInViewport()
    await expect(chat.getByRole("button", { name: home.chat.send })).toBeEnabled()
    await info.attach(`chat-${viewport.width}`, {
      body: await page.screenshot(),
      contentType: "image/png",
    })
  }
  await chat.getByRole("button", { name: home.chat.close }).tap()
  await expect(chat).toHaveCount(0)
  await expect(launcher).toBeFocused()
  await launcher.tap()
  await expect(draft).toHaveValue(question)
})
