import { expect, test } from "@playwright/test"
import home from "../src/shared/i18n/locales/en/home.json" with { type: "json" }

test.use({ locale: "en-US" })

test("keep the sent bubble while thinking and reopen history without replaying the reply", async ({
  page,
  hasTouch,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" })
  const endpoint = "**/api/v1/consultations/turns"
  let release: () => void = () => {}
  const pending = new Promise<void>((resolve) => {
    release = resolve
  })
  const reply = "Which operating system do you use?"
  const source = { title: "Catalogue entry", url: "https://store.softline.ru/" }
  await page.route(endpoint, async (route) => {
    await pending
    await route.fulfill({
      json: {
        session_id: "e3271c98-966c-4a9e-83ab-38100d1c8f58",
        turn_id: route.request().postDataJSON().turn_id,
        kind: "clarify",
        message: reply,
        claims: [
          { text: "You can check the supported platforms in the catalogue.", sources: [source] },
        ],
        offer: null,
        question: null,
      },
    })
  })
  await page.goto("/")
  const launcher = page.getByRole("button", { name: home.chat.open })
  if (hasTouch) await launcher.tap()
  const question = "I need a licence for our office."
  await page.getByRole("textbox", { name: home.chat.message }).fill(question)
  await page.getByRole("button", { name: home.chat.send }).click()
  const log = page.getByRole("log")
  const thinking = log.getByRole("status")
  await expect(thinking).toHaveText(home.chat.pending)
  const dot = thinking.locator('[aria-hidden="true"] i').first()
  const sent = await log.getByText(question).elementHandle()
  try {
    await expect(dot).toHaveCSS("animation-name", "kf-thinking-dot")
    await page.emulateMedia({ reducedMotion: "reduce" })
    await expect(dot).toHaveCSS("animation-name", "none")
  } finally {
    release()
  }
  await expect(log.getByText(reply)).toBeVisible()
  await expect(log.getByRole("link", { name: source.title })).toHaveAttribute("href", source.url)
  expect(await sent?.evaluate((node) => node.isConnected)).toBe(true)
  await expect(thinking).toHaveCount(0)
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.getByRole("button", { name: home.chat.close }).click()
  await launcher.click()
  await expect(log.getByText(reply)).toBeVisible()
  await expect(log.locator("[data-enter]")).toHaveCount(0)
})
