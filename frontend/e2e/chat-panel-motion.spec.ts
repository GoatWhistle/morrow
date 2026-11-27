import { expect, test } from "@playwright/test"
import home from "../src/shared/i18n/locales/en/home.json" with { type: "json" }

test.use({ locale: "en-US", reducedMotion: "no-preference" })

test("animate the panel exit, return to the draft and start a fresh chat", async ({
  page,
  hasTouch,
}) => {
  await page.addInitScript(() => {
    document.addEventListener("transitionrun", (event) => {
      if (event.propertyName !== "clip-path" || !(event.target instanceof HTMLElement)) return
      if (event.target.matches("[data-chat-rail], dialog")) {
        document.documentElement.dataset.panelMotion = event.target.dataset.state
      }
    })
  })
  await page.goto("/")
  const launch = page.getByRole("button", { name: home.chat.open })
  const close = page.getByRole("button", { name: home.chat.close })
  const draft = page.getByRole("textbox", { name: home.chat.message })
  if (hasTouch) await launch.tap()
  await expect(page.getByText(home.chat.greeting, { exact: true })).toHaveCSS("font-size", "20px")
  await expect(close).toHaveCSS("min-block-size", "44px")
  await page.getByRole("button", { name: home.chat.describeNeed }).click()
  await draft.fill("A licence for a second office")
  if (!hasTouch) {
    await close.hover()
    await expect(close.locator("svg")).toHaveCSS("transform", "matrix(0, 1, -1, 0, 0, 0)")
  }
  await close.click()
  await expect(page.locator("html")).toHaveAttribute("data-panel-motion", "closed")
  await expect(page.locator("[data-chat-rail], dialog[open]")).toHaveCount(0)
  await expect(launch).toBeFocused()
  await launch.click()
  await expect(page.locator("html")).toHaveAttribute("data-panel-motion", "open")
  await expect(draft).toHaveValue("A licence for a second office")
  const restart = page.getByRole("button", { name: home.chat.restart })
  if (!hasTouch) {
    await restart.hover()
    await expect(restart.locator("svg")).toHaveCSS("transform", "matrix(-1, 0, 0, -1, 0, 0)")
  }
  await restart.click()
  await expect(draft).toHaveValue("")
  await expect(draft).toBeFocused()
  await expect(page.getByText(home.chat.greeting, { exact: true })).toBeVisible()
  await page.emulateMedia({ reducedMotion: "reduce" })
  await close.click()
  await launch.press("Enter")
  await expect(page.locator("[data-chat-rail], dialog[open]")).toHaveCSS(
    "transition-duration",
    "0s",
  )
})
