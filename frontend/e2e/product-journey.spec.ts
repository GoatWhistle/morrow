import { expect, type Locator, test } from "@playwright/test"
import en from "../src/shared/i18n/locales/en/common.json" with { type: "json" }
import errors from "../src/shared/i18n/locales/en/errors.json" with { type: "json" }
import home from "../src/shared/i18n/locales/en/home.json" with { type: "json" }
import store from "../src/shared/i18n/locales/en/store.json" with { type: "json" }
import ru from "../src/shared/i18n/locales/ru/common.json" with { type: "json" }

test.use({ locale: "en-US" })

async function activate(control: Locator, touch: boolean) {
  if (touch) await control.tap()
  else await control.click()
}

test("retry the catalogue and ask about the exact licence found by ID", async ({
  page,
  hasTouch,
}) => {
  const endpoint = "/api/v1/catalog/offers"
  const catalogueRequests = `**${endpoint}*`
  await page.route(catalogueRequests, (route) => route.abort("failed"))
  await page.goto("/")
  const retry = page.getByRole("button", { name: en.action.retry })
  await expect(retry).toBeVisible()
  await page.unroute(catalogueRequests)
  const [response] = await Promise.all([
    page.waitForResponse((res) => new URL(res.url()).pathname === endpoint),
    activate(retry, hasTouch),
  ])
  if (!process.env.E2E_BASE_URL && !process.env.API_URL && response.status() === 503) {
    await expect(page.getByRole("alert")).toBeVisible()
    await expect(retry).toBeEnabled()
    return
  }
  expect(response.ok()).toBe(true)
  await expect(retry).toHaveCount(0)
  const search = page.getByRole("searchbox", { name: store.search.label })
  const id = "19579"
  await search.fill(id)
  const [match] = await Promise.all([
    page.waitForResponse((res) => new URL(res.url()).searchParams.get("q") === id),
    search.press("Enter"),
  ])
  expect(match.ok()).toBe(true)
  const { offers } = await match.json()
  expect(offers).toHaveLength(1)
  expect(offers[0].offer_id).toBe(id)
  await expect(page.getByRole("link", { name: offers[0].name, exact: true })).toBeVisible()
  await activate(page.getByRole("button", { name: store.offer.ask }).first(), hasTouch)
  await expect(page.getByText(home.chat.offerQuestion, { exact: true })).toBeVisible()
  await expect(page.getByText(home.chat.offerQuestionHint, { exact: true })).toBeVisible()
  const composer = page.getByRole("textbox", { name: home.chat.message })
  await expect(composer).toHaveValue(new RegExp(id))
  expect(await composer.inputValue()).toContain(offers[0].name)
})

test("keep a failed message editable and retry with the original turn ID", async ({
  page,
  hasTouch,
}) => {
  const turns = "**/api/v1/consultations/turns"
  await page.route(turns, (route) =>
    route.fulfill({
      status: 503,
      json: { code: "model_failure", message: "Model unavailable" },
    }),
  )
  await page.goto("/")
  if (hasTouch) await activate(page.getByRole("button", { name: home.chat.open }), true)
  await activate(page.getByRole("button", { name: home.chat.describeNeed }), hasTouch)
  const message = "Which licence covers 50 Windows devices?"
  const composer = page.getByRole("textbox", { name: home.chat.message })
  await expect(composer).toBeFocused()
  await expect(composer).toHaveValue("")
  await composer.fill(message)
  const send = page.getByRole("button", { name: home.chat.send })
  const [first] = await Promise.all([page.waitForRequest(turns), activate(send, hasTouch)])
  const log = page.getByRole("log")
  await expect(log.getByRole("alert")).toHaveText(errors.api.model_failure)
  const [second] = await Promise.all([
    page.waitForRequest(turns),
    activate(log.getByRole("button", { name: en.action.retry }), hasTouch),
  ])
  expect(second.postDataJSON()).toEqual(first.postDataJSON())
  await activate(log.getByRole("button", { name: home.chat.editMessage }), hasTouch)
  await expect(composer).toHaveValue(message)
  await expect(composer).toBeFocused()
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
  await activate(page.getByLabel(ru.shell.preferences), hasTouch)
  await activate(page.getByRole("radio", { name: ru.language.en }), hasTouch)
  await expect(page.getByRole("heading", { name: store.shelf.title })).toBeVisible()
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark")
})
