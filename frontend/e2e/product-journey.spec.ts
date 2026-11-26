import { expect, type Locator, test } from "@playwright/test"
import en from "../src/shared/i18n/locales/en/common.json" with { type: "json" }
import health from "../src/shared/i18n/locales/en/health.json" with { type: "json" }
import home from "../src/shared/i18n/locales/en/home.json" with { type: "json" }
import ru from "../src/shared/i18n/locales/ru/common.json" with { type: "json" }

test.use({ locale: "en-US" })

async function activate(control: Locator, touch: boolean) {
  if (touch) await control.tap()
  else await control.click()
}

test("recover a failed API check through the running backend", async ({ page, hasTouch }) => {
  const endpoint = "/api/v1/health"
  const healthRequests = `**${endpoint}`
  await page.route(healthRequests, (route) => route.abort("failed"))
  await page.goto("/")
  const retry = page.getByRole("alert").getByRole("button", { name: en.action.retry })
  await expect(retry).toBeVisible()
  await page.unroute(healthRequests)
  const [response] = await Promise.all([
    page.waitForResponse((res) => new URL(res.url()).pathname === endpoint && res.ok()),
    activate(retry, hasTouch),
  ])
  expect(await response.json()).toMatchObject({ status: "ok" })
  await expect(page.getByText(health.ok, { exact: true })).toBeVisible()
  await expect(page.getByRole("button", { name: health.recheck })).toBeEnabled()
  await expect(retry).toHaveCount(0)
})

test("navigate home from a missing route and keep display preferences", async ({
  page,
  hasTouch,
}) => {
  await page.goto("/missing-page")
  await expect(page.getByRole("heading", { name: en.notFound.title })).toBeVisible()
  if (!hasTouch) {
    await page.keyboard.press("Tab")
    await expect(page.getByRole("link", { name: en.shell.skip })).toBeFocused()
    await page.keyboard.press("Enter")
    await expect(page.getByRole("main")).toBeFocused()
  }
  await activate(page.getByRole("radio", { name: en.theme.dark }), hasTouch)
  await activate(page.getByRole("radio", { name: en.language.ru }), hasTouch)
  await page.reload()
  await expect(page.locator("html")).toHaveAttribute("lang", "ru")
  await expect(page.getByRole("radio", { name: ru.theme.dark })).toBeChecked()
  await activate(page.getByRole("link", { name: ru.action.home }), hasTouch)
  await expect(page).toHaveURL(/\/$/)
  await activate(page.getByRole("radio", { name: ru.language.en }), hasTouch)
  await expect(page.getByRole("heading", { name: home.title })).toBeVisible()
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark")
})
