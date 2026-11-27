import { expect, test } from "@playwright/test"
import manager from "../src/shared/i18n/locales/ru/manager.json" with { type: "json" }
import store from "../src/shared/i18n/locales/ru/store.json" with { type: "json" }

test.use({ locale: "ru-RU" })
test.skip(!process.env.MORROW_MANAGER_DEMO_E2E, "Needs a local stand in manager demo mode")

test("open the demo inbox without a key and return to the search in the same tab", async ({
  page,
  context,
}) => {
  await page.goto("/?q=19579")
  const actions = page.getByRole("navigation", { name: store.nav.demoActions })
  await actions.getByRole("button", { name: store.nav.demoLogin }).click()
  const signOut = actions.getByRole("button", { name: store.nav.demoLogout })
  await expect(signOut).toBeVisible()
  await actions.getByRole("link", { name: manager.title }).click()
  await expect(page).toHaveURL(/\/manager$/)
  await expect(page.getByRole("heading", { name: manager.queue.title, exact: true })).toBeVisible()
  await expect(page.getByLabel(manager.access.key)).toHaveCount(0)
  expect(context.pages()).toHaveLength(1)
  await page.getByRole("button", { name: manager.backToStore }).click()
  await expect(page).toHaveURL(/\/\?q=19579$/)
  await expect(signOut).toBeVisible()
  await signOut.click()
  await expect(actions.getByRole("button", { name: store.nav.demoLogin })).toBeVisible()

  const product = page.getByRole("link", { name: /MDaemon/ }).first()
  const remote = await product.getAttribute("href")
  expect(remote).toContain("store.softline.ru")
  await page.route("https://store.softline.ru/**", (route) =>
    route.fulfill({ body: "Product page", contentType: "text/html" }),
  )
  await product.click()
  await expect(page).toHaveURL(String(remote))
  expect(context.pages()).toHaveLength(1)
  await page.goBack()
  await expect(page).toHaveURL(/\/\?q=19579$/)
})
