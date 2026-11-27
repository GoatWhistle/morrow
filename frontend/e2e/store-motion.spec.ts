import { expect, test } from "@playwright/test"
import store from "../src/shared/i18n/locales/en/store.json" with { type: "json" }

test.use({ locale: "en-US", reducedMotion: "no-preference" })

test("change promotion during a crossfade and follow the visible offer", async ({ page }) => {
  await page.goto("/")
  const banner = page.getByRole("region", { name: store.campaign.title })
  const next = banner.getByRole("button", { name: store.campaign.next })
  const previous = banner.getByRole("button", { name: store.campaign.previous })
  const activeFrame = banner.locator('[data-current="true"]')
  await banner.evaluate((element) => {
    element.addEventListener("transitionrun", (event) => {
      if (event instanceof TransitionEvent && event.propertyName === "opacity")
        element.setAttribute("data-observed-crossfade", "true")
    })
  })
  await next.click()
  await expect(banner).toHaveAttribute("data-observed-crossfade", "true")
  await previous.click()
  await expect(activeFrame).toHaveCSS("opacity", "1")
  await expect(banner.getByRole("link")).toHaveAttribute("href", /\/vkworkspace\/$/)
  await next.press("Enter")
  await expect(next).toBeFocused()
  await expect(banner).toContainText(store.campaign.desktop)
  await expect(activeFrame).toHaveCSS("opacity", "1")
  await expect(activeFrame).toHaveCSS("transition-duration", "0s")
  await expect(banner.getByRole("link")).toHaveAttribute("href", /udalennyi-rabocii-stol-s-gpt\/$/)
})
