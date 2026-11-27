import { expect, test } from "@playwright/test"
import common from "../src/shared/i18n/locales/en/common.json" with { type: "json" }
import home from "../src/shared/i18n/locales/en/home.json" with { type: "json" }

test.use({ locale: "en-US" })
test.skip(!process.env.MORROW_VOICE_E2E, "Needs a local stand with voice input enabled")

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`recording feedback respects ${reducedMotion} and cancellation keeps the draft`, async ({
    page,
    hasTouch,
  }) => {
    await page.emulateMedia({ reducedMotion })
    await page.goto("/")
    await page.evaluate(() => {
      Object.defineProperty(MediaDevices.prototype, "getUserMedia", {
        configurable: true,
        value: async () => {
          const audio = new AudioContext()
          await audio.resume()
          const tone = audio.createOscillator()
          const volume = audio.createGain()
          volume.gain.value = 0.3
          const microphone = audio.createMediaStreamDestination()
          tone.connect(volume).connect(microphone)
          tone.start()
          return microphone.stream
        },
      })
    })
    if (hasTouch) await page.getByRole("button", { name: home.chat.open }).tap()
    const draft = page.getByRole("textbox", { name: home.chat.message })
    await draft.fill("Keep this draft.")
    const microphone = page.getByRole("button", { name: common.voice.start })
    if (hasTouch) await microphone.tap()
    else await microphone.click()
    const canvas = page.locator("form[data-recording] canvas")
    await expect(canvas).toBeVisible()
    await expect(draft).toBeHidden()
    const height = () =>
      canvas.evaluate((element: HTMLCanvasElement) => {
        const pen = element.getContext("2d")
        if (!pen) return 0
        const { width, height } = element
        const { data } = pen.getImageData(0, 0, width, height)
        const rows = new Set<number>()
        for (let offset = 3; offset < data.length; offset += 4) {
          if (data[offset]) rows.add(Math.floor(offset / (width * 4)))
        }
        return rows.size / height
      })
    if (reducedMotion === "no-preference") {
      await expect.poll(height).toBeGreaterThan(0.3)
    } else {
      await expect.poll(height).toBeGreaterThan(0)
      const rendered = await canvas.evaluate((element: HTMLCanvasElement) => element.toDataURL())
      await page.waitForTimeout(250)
      expect(await canvas.evaluate((element: HTMLCanvasElement) => element.toDataURL())).toBe(
        rendered,
      )
      expect(await height()).toBeLessThan(0.15)
    }
    const posts: string[] = []
    page.on("request", (request) => {
      if (request.url().endsWith("/speech/transcriptions")) posts.push(request.url())
    })
    await page.getByRole("button", { name: common.voice.cancel }).click()
    await expect(canvas).toHaveCount(0)
    await expect(draft).toHaveValue("Keep this draft.")
    await expect(microphone).toBeFocused()
    expect(posts).toEqual([])
  })
}
