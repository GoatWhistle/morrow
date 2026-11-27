import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"
import compare from "../src/shared/i18n/locales/en/compare.json" with { type: "json" }
import store from "../src/shared/i18n/locales/en/store.json" with { type: "json" }

test.use({ locale: "en-US" })

test("compare two real SKUs across searches and recover the previous results with Back", async ({
  page,
  request,
}) => {
  const ids = ["19579", "399155"]
  const response = await request.get(`/api/v1/catalog/offers?q=${ids[0]}`)
  test.skip(
    response.status() === 503 && !process.env.E2E_BASE_URL && !process.env.API_URL,
    "The isolated API has no catalogue storage",
  )
  expect(response.ok()).toBeTruthy()
  await page.goto(`/?q=${ids[0]}`)
  const input = page.getByRole("searchbox", { name: store.search.label })
  const card = page.getByRole("article").first()
  const toggle = card.locator("button[aria-pressed]")
  await toggle.click()
  await expect(toggle).toHaveAttribute("aria-pressed", "true")
  await input.fill(ids[1] ?? "")
  await input.press("Enter")
  await expect(page).toHaveURL(/q=399155$/)
  await expect(card).toContainText("PRO32")
  await toggle.click()
  await page.getByRole("button", { name: compare.open, exact: true }).click()
  const dialog = page.getByRole("dialog", { name: compare.title })
  await expect(dialog.getByRole("table")).toBeVisible()
  await expect(dialog.getByRole("columnheader").first()).toContainText("MDaemon")
  await expect(dialog.getByRole("columnheader").nth(1)).toContainText("PRO32")
  await expect(dialog).toContainText(compare.capacity)
  await expect(dialog.getByRole("link")).toHaveCount(2)
  const scan = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()
  expect(scan.violations.map((v) => ({ id: v.id, targets: v.nodes.map((n) => n.target) }))).toEqual(
    [],
  )
  await dialog.getByRole("button", { name: compare.close }).click()
  await page.goBack()
  await expect(input).toHaveValue("19579")
  await expect(toggle).toHaveAttribute("aria-pressed", "true")
  await page.getByRole("button", { name: compare.clear }).click()
  await expect(toggle).toHaveAttribute("aria-pressed", "false")
  await page.reload()
  await expect(card).toContainText("MDaemon")
})
