import AxeBuilder from "@axe-core/playwright"
import { expect, type Locator, test } from "@playwright/test"
import enHome from "../src/shared/i18n/locales/en/home.json" with { type: "json" }
import enManager from "../src/shared/i18n/locales/en/manager.json" with { type: "json" }
import enStore from "../src/shared/i18n/locales/en/store.json" with { type: "json" }
import ruHome from "../src/shared/i18n/locales/ru/home.json" with { type: "json" }
import ruManager from "../src/shared/i18n/locales/ru/manager.json" with { type: "json" }
import ruStore from "../src/shared/i18n/locales/ru/store.json" with { type: "json" }

const russian = process.env.MORROW_MANAGER_LOCALE === "ru"
const home = russian ? ruHome : enHome
const manager = russian ? ruManager : enManager
const store = russian ? ruStore : enStore

test.use({ locale: russian ? "ru-RU" : "en-US", colorScheme: russian ? "light" : "dark" })
test.skip(!process.env.MORROW_MANAGER_E2E, "Needs the manager integration fixture with PostgreSQL")

async function activate(control: Locator, touch: boolean) {
  if (touch) await control.tap()
  else await control.click()
}

test("a manager joins after an unclear answer and replies in the original chat", async ({
  context,
  page,
  hasTouch,
}, testInfo) => {
  const request = `The task is still unclear ${crypto.randomUUID()}`
  const followup = "We have 12 teammates."
  const answer = "What tools does the team already use?"

  if (hasTouch) await page.setViewportSize({ width: 375, height: 812 })
  await page.goto("/")
  await activate(page.getByRole("button", { name: store.nav.demoLogin }), hasTouch)
  const signOut = page.getByRole("button", { name: store.nav.demoLogout })
  await expect(signOut).toBeVisible()
  if (hasTouch) await activate(page.getByRole("button", { name: home.chat.open }), true)
  await activate(page.getByRole("button", { name: home.chat.describeNeed }), hasTouch)
  const composer = page.getByRole("textbox", { name: home.chat.message })
  const send = page.getByRole("button", { name: home.chat.send })
  const log = page.getByRole("log", { name: home.chat.log })

  await composer.fill("I need software for a team.")
  const [clarification] = await Promise.all([
    page.waitForResponse((response) => response.url().endsWith("/api/v1/consultations/turns")),
    activate(send, hasTouch),
  ])
  expect(clarification.ok()).toBe(true)
  const question = await clarification.json()
  expect(question.kind).toBe("clarify")
  await expect(log.getByText(question.message, { exact: true })).toBeVisible()
  await composer.fill(request)
  await activate(send, hasTouch)
  await expect(log.getByText(home.handoff.waiting, { exact: true })).toBeVisible()
  await composer.fill(followup)
  await activate(send, hasTouch)
  await expect(log.getByText(followup, { exact: true })).toBeVisible()

  const desk = await context.newPage()
  if (hasTouch) await desk.setViewportSize({ width: 375, height: 812 })
  await desk.goto("/manager")
  await expect(desk.getByRole("banner").getByRole("heading", { name: manager.title })).toBeVisible()
  const access = desk.getByLabel(manager.access.key)
  await access.fill("invalid-manager-key")
  await activate(desk.getByRole("button", { name: manager.access.signIn }), hasTouch)
  await expect(desk.getByText(manager.access.rejected)).toBeVisible()
  await access.fill("morrow-integration-key")
  await activate(desk.getByRole("button", { name: manager.access.signIn }), hasTouch)
  const ticket = desk.getByRole("button", { name: new RegExp(request) })
  await expect(ticket.getByText(manager.priority.low)).toBeVisible()
  await activate(ticket, hasTouch)
  await expect(desk.getByRole("log").getByText(followup)).toBeVisible()
  const customer = desk.getByRole("complementary", { name: manager.customer.title })
  await expect(customer.getByText(manager.customer.signedIn)).toBeVisible()
  await expect(customer.getByRole("list", { name: manager.customer.purchases })).toContainText(
    "Kaspersky",
  )
  const conversation = await desk.getByRole("log").boundingBox()
  const sidebar = await customer.boundingBox()
  expect(conversation).not.toBeNull()
  expect(sidebar).not.toBeNull()
  if (conversation && sidebar) {
    if (hasTouch) expect(sidebar.y).toBeGreaterThan(conversation.y)
    else expect(sidebar.x).toBeGreaterThan(conversation.x + conversation.width)
  }
  await activate(desk.getByRole("button", { name: manager.thread.join }), hasTouch)
  await expect(log.getByText(home.handoff.active, { exact: true })).toBeVisible()

  await desk.getByLabel(manager.thread.reply).fill(answer)
  await activate(desk.getByRole("button", { name: manager.thread.send }), hasTouch)
  await expect(log.getByText(answer, { exact: true })).toBeVisible()
  const ticketHeader = desk.getByRole("article", { name: request })
  await desk.clock.setFixedTime(new Date(Date.now() + 16 * 60_000))
  await expect(ticketHeader.getByText(manager.priority.medium)).toBeVisible()
  await desk.clock.setFixedTime(new Date(Date.now() + 61 * 60_000))
  await expect(ticketHeader.getByText(manager.priority.high)).toBeVisible()
  await desk.clock.setFixedTime(new Date())
  const audit = await new AxeBuilder({ page: desk })
    .include("main")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze()
  expect(audit.violations.map(({ id }) => id)).toEqual([])
  await desk.screenshot({ path: testInfo.outputPath("manager-inbox.png"), fullPage: true })
  await page.screenshot({ path: testInfo.outputPath("buyer-chat.png") })
  await page.reload()
  await expect(signOut).toBeVisible()
  if (hasTouch) await activate(page.getByRole("button", { name: home.chat.open }), true)
  await expect(log.getByText(answer, { exact: true })).toBeVisible()
  await activate(desk.getByRole("button", { name: manager.thread.close }), hasTouch)
  await expect(log.getByText(home.handoff.closed, { exact: true })).toBeVisible()
  await expect(send).toBeDisabled()
  const transferHeader = {
    "X-Consultation-Session": question.session_id,
  }
  await page.request.delete("/api/v1/customer/session")
  const previousThread = await page.request.get("/api/v1/consultations/handoff", {
    headers: transferHeader,
  })
  expect(previousThread.status()).toBe(404)
  if (hasTouch) {
    await activate(desk.getByRole("button", { name: manager.queue.back }), true)
    await expect(
      desk.getByRole("heading", { name: manager.queue.title, exact: true }),
    ).toBeVisible()
  }
})
